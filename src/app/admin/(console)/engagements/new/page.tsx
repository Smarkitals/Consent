import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getActiveTemplate } from "@/lib/agreement-template/db";
import { NewEngagementForm } from "./new-engagement-form";

export const dynamic = "force-dynamic";

export default async function NewEngagementPage({ searchParams }: { searchParams: { clientId?: string } }) {
  const clientId = searchParams.clientId;
  if (!clientId) {
    return (
      <div className="space-y-4">
        <h1 className="font-serif text-2xl font-medium text-[var(--text-charcoal)]">New engagement</h1>
        <p className="text-sm text-[var(--text-muted)]">Open this page from a client record to attach the engagement.</p>
        <Link href="/admin/clients" className="text-sm font-medium text-[var(--accent-forest)] hover:underline">
          Go to clients
        </Link>
      </div>
    );
  }

  const [client, template] = await Promise.all([
    prisma.client.findUnique({ where: { id: clientId } }),
    getActiveTemplate("ITR_ENGAGEMENT"),
  ]);
  if (!client) notFound();
  if (!template) {
    return (
      <p className="text-sm text-red-600">
        No active ITR agreement template. Run database seed or create a template in the system.
      </p>
    );
  }

  return (
    <div className="space-y-8">
      <div>
        <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[var(--accent-forest)]">
          New agreement · {template.templateType.replace(/_/g, " ")}
        </p>
        <h1 className="mt-2 font-serif text-3xl font-medium text-[var(--text-charcoal)]">{client.name}</h1>
        <p className="mt-1 text-sm text-[var(--text-muted)]">{client.email}</p>
      </div>
      <NewEngagementForm
        clientId={client.id}
        client={{ name: client.name, email: client.email, phone: client.phone, pan: client.pan }}
        template={template}
      />
    </div>
  );
}
