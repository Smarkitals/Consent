import { NextResponse } from "next/server";
import { checkDbHealth } from "@/lib/db-health";
import { requireAdminSession } from "@/lib/pdf/auth";

export const dynamic = "force-dynamic";

/** Dev-only diagnostics; requires authenticated staff session. */
export async function GET() {
  const auth = await requireAdminSession();
  if (!auth.ok) {
    return NextResponse.json({ error: "Unauthorized" }, { status: auth.status });
  }

  const health = await checkDbHealth();
  return NextResponse.json(health);
}
