"use client";

import { useRouter } from "next/navigation";
import { updateEngagementAgreementAction } from "@/lib/actions/engagements";
import { UniversalAgreementForm } from "@/components/admin/universal-agreement-form";
import type { AgreementTemplateRecord, PlaceholderValues } from "@/lib/agreement-template/types";

export function EngagementTemplatePanel({
  engagementId,
  engagementCode,
  displayClientName,
  template,
  client,
  initialValues,
  locked,
  allowedKeys,
}: {
  engagementId: string;
  engagementCode: string;
  displayClientName: string;
  template: AgreementTemplateRecord;
  client: {
    name: string;
    email: string;
    phone: string | null;
    pan: string | null;
    clientCode: string;
  };
  initialValues: PlaceholderValues;
  locked: boolean;
  allowedKeys?: Set<string>;
}) {
  const router = useRouter();

  return (
    <UniversalAgreementForm
      template={template}
      client={client}
      initialValues={initialValues}
      allowedKeys={allowedKeys}
      locked={locked}
      executionPreview={{
        engagementCode,
        displayClientName,
        clientCode: client.clientCode,
      }}
      submitLabel="Save rendered agreement"
      onSubmit={async (values) => {
        const res = await updateEngagementAgreementAction(engagementId, values);
        if (!res.ok) return { ok: false, error: res.error };
        router.refresh();
        return { ok: true };
      }}
    />
  );
}
