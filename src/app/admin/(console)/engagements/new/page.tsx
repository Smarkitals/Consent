import { prisma } from "@/lib/prisma";
import { getActiveTemplate } from "@/lib/agreement-template/db";
import { CreateEngagementWizard } from "@/components/admin/create-engagement-wizard";

export const dynamic = "force-dynamic";

export default async function NewEngagementPage({
  searchParams,
}: {
  searchParams: { clientId?: string };
}) {
  const [itrTemplate, gstTemplate] = await Promise.all([
    getActiveTemplate("ITR_ENGAGEMENT"),
    getActiveTemplate("GST_ENGAGEMENT"),
  ]);

  if (!itrTemplate || !gstTemplate) {
    return (
      <p className="text-sm text-red-600">
        Missing active agreement template(s). Run database seed:{" "}
        <code className="text-xs">npx tsx prisma/seed.ts</code>
      </p>
    );
  }

  let preselectedClientId = searchParams.clientId;
  if (preselectedClientId) {
    const exists = await prisma.client.findUnique({ where: { id: preselectedClientId }, select: { id: true } });
    if (!exists) preselectedClientId = undefined;
  }

  return (
    <div className="space-y-8">
      <header>
        <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[var(--accent-forest)]">
          New engagement
        </p>
        <h1 className="mt-2 font-serif text-3xl font-medium text-[var(--text-charcoal)]">Create engagement</h1>
        <p className="mt-2 text-sm text-[var(--text-muted)]">
          Select a client and engagement type, then complete the agreement fields.
        </p>
      </header>
      <CreateEngagementWizard
        itrTemplate={itrTemplate}
        gstTemplate={gstTemplate}
        preselectedClientId={preselectedClientId}
      />
    </div>
  );
}
