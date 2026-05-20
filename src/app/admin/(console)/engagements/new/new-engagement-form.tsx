"use client";

import { useRouter } from "next/navigation";
import { createEngagementAction } from "@/lib/actions/engagements";
import { UniversalAgreementForm } from "@/components/admin/universal-agreement-form";
import type { AgreementTemplateRecord } from "@/lib/agreement-template/types";
import type { PlaceholderValues } from "@/lib/agreement-template/types";

export function NewEngagementForm({
  clientId,
  client,
  template,
}: {
  clientId: string;
  client: {
    name: string;
    email: string;
    phone: string | null;
    pan: string | null;
    clientCode?: string;
  };
  template: AgreementTemplateRecord;
}) {
  const router = useRouter();

  return (
    <UniversalAgreementForm
      template={template}
      client={client}
      submitLabel="Create engagement"
      executionPreview={{
        engagementCode: "(Assigned when engagement is created)",
        displayClientName: client.name,
        clientCode: client.clientCode,
      }}
      onSubmit={async (values: PlaceholderValues) => {
        const res = await createEngagementAction({
          clientId,
          templateType: template.templateType,
          placeholderValues: values,
        });
        if (!res.ok) return { ok: false, error: res.error };
        router.push(`/admin/engagements/${res.id}`);
        router.refresh();
        return { ok: true };
      }}
    />
  );
}
