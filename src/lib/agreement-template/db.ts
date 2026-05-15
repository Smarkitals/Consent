import { prisma } from "@/lib/prisma";
import type { AgreementTemplateType } from "./types";
import { buildPlaceholderFields, templateToRecord } from "./engine";
import type { AgreementTemplateRecord } from "./types";
import { ITR_ENGAGEMENT_TEMPLATE_BODY } from "./seed-bodies";
import { extractPlaceholderKeys } from "./engine";

/** Ensure default templates exist (idempotent). */
export async function ensureAgreementTemplatesSeeded() {
  const existing = await prisma.agreementTemplate.findFirst({
    where: { templateType: "ITR_ENGAGEMENT", isActive: true },
  });
  const fields = buildPlaceholderFields(ITR_ENGAGEMENT_TEMPLATE_BODY);

  if (existing) {
    await prisma.agreementTemplate.update({
      where: { id: existing.id },
      data: { templateBody: ITR_ENGAGEMENT_TEMPLATE_BODY, placeholders: fields },
    });
    return;
  }

  await prisma.agreementTemplate.create({
    data: {
      templateName: "Income Tax Return Filing Engagement Letter",
      templateType: "ITR_ENGAGEMENT",
      templateVersion: 1,
      templateBody: ITR_ENGAGEMENT_TEMPLATE_BODY,
      placeholders: fields,
      isActive: true,
    },
  });
}

export async function getActiveTemplate(
  templateType: AgreementTemplateType
): Promise<AgreementTemplateRecord | null> {
  await ensureAgreementTemplatesSeeded();
  const row = await prisma.agreementTemplate.findFirst({
    where: { templateType, isActive: true },
    orderBy: { templateVersion: "desc" },
  });
  if (!row) return null;
  return templateToRecord(row);
}

export async function getTemplateById(id: string): Promise<AgreementTemplateRecord | null> {
  const row = await prisma.agreementTemplate.findUnique({ where: { id } });
  if (!row) return null;
  return templateToRecord(row);
}

export async function syncTemplatePlaceholderConfigs(templateId: string) {
  const row = await prisma.agreementTemplate.findUnique({ where: { id: templateId } });
  if (!row) return;
  const keys = extractPlaceholderKeys(row.templateBody);
  const fields = buildPlaceholderFields(row.templateBody, row.placeholders as never);
  const filtered = fields.filter((f) => keys.includes(f.key));
  await prisma.agreementTemplate.update({
    where: { id: templateId },
    data: { placeholders: filtered },
  });
}
