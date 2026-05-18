import { NextResponse } from "next/server";
import { z } from "zod";
import { getSiteUrl } from "@/lib/site-url";
import { sendConsentEmail } from "@/lib/resend";

export const dynamic = "force-dynamic";

const bodySchema = z.object({
  to: z.string().email().optional(),
  clientName: z.string().min(1).optional(),
  serviceName: z.string().min(1).optional(),
  financialYear: z.string().min(1).optional(),
  taxRegime: z.string().min(1).optional(),
});

function isAuthorized(request: Request): boolean {
  if (process.env.NODE_ENV === "development") return true;

  const secret = process.env.TEST_EMAIL_SECRET?.trim();
  if (!secret) return false;

  const header = request.headers.get("x-test-email-secret")?.trim();
  const url = new URL(request.url);
  const query = url.searchParams.get("secret")?.trim();
  return header === secret || query === secret;
}

export async function GET(request: Request) {
  if (!isAuthorized(request)) {
    return NextResponse.json({ ok: false, error: "Unauthorized" }, { status: 401 });
  }

  return NextResponse.json({
    ok: true,
    hint: "POST JSON { to?, clientName?, serviceName?, financialYear?, taxRegime? } to send a test consent email.",
    resendConfigured: Boolean(process.env.RESEND_API_KEY?.trim()),
  });
}

export async function POST(request: Request) {
  if (!isAuthorized(request)) {
    return NextResponse.json({ ok: false, error: "Unauthorized" }, { status: 401 });
  }

  let json: unknown = {};
  try {
    const text = await request.text();
    if (text.trim()) json = JSON.parse(text);
  } catch {
    return NextResponse.json({ ok: false, error: "Invalid JSON body" }, { status: 400 });
  }

  const parsed = bodySchema.safeParse(json);
  if (!parsed.success) {
    return NextResponse.json(
      { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid request" },
      { status: 400 }
    );
  }

  const to = parsed.data.to?.trim() || process.env.TEST_EMAIL_TO?.trim();

  if (!to) {
    return NextResponse.json(
      {
        ok: false,
        error: 'Provide "to" in the body, or set TEST_EMAIL_TO in .env.',
      },
      { status: 400 }
    );
  }

  const base = getSiteUrl();
  const result = await sendConsentEmail({
    to,
    clientName: parsed.data.clientName ?? "Test Client",
    serviceName: parsed.data.serviceName ?? "GST Compliance & Return Filing",
    financialYear: parsed.data.financialYear ?? "2025-26",
    taxRegime: parsed.data.taxRegime ?? "New Regime",
    consentLink: `${base}/approve/test-token-preview`,
    employeeName: "Sanket Kulshrestha",
    employeeDesignation: "Managing Partner",
  });

  if (!result.ok) {
    return NextResponse.json({ ok: false, error: result.error }, { status: 502 });
  }

  if (result.testMode) {
    return NextResponse.json({
      ok: true,
      testMode: true,
      warning: result.reason,
      to,
    });
  }

  return NextResponse.json({
    ok: true,
    testMode: false,
    messageId: result.messageId,
    to,
  });
}
