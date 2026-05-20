"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import type { Prisma } from "@prisma/client";
import { EngagementStatus } from "@/lib/engagement-status";
import { prisma } from "@/lib/prisma";
import { Permission } from "@/lib/auth/rbac";
import { requirePermission } from "@/lib/session";
import { writeAuditLog } from "@/lib/audit";
import { headers } from "next/headers";
import { requireEngagementUnlocked } from "@/lib/engagement-lock";
import { bumpEngagementDocumentVersion } from "@/lib/versioning";
import { getActiveTemplate, getTemplateById } from "@/lib/agreement-template/db";
import {
  buildDefaultPlaceholderValues,
  normalizePlaceholderValues,
  renderAgreement,
  stripFirmPlaceholderValues,
  validateRequiredFields,
} from "@/lib/agreement-template/engine";
import type { AgreementTemplateType, PlaceholderValues } from "@/lib/agreement-template/types";
import { formatEngagementReference } from "@/lib/engagement-reference";
import { allocateNextEngagementCode } from "@/lib/engagement-code";
import { normalizeEngagementEmail, validateEngagementEmail } from "@/lib/validation/email";
import {
  filterPlaceholderFieldsForKind,
  kindFromTemplateType,
  templateTypeForKind,
} from "@/lib/engagement-types";
import { AGREEMENT_ACCEPTANCE_MODE } from "@/lib/agreement-execution-appendix";

const createSchema = z.object({
  clientId: z.string().min(1),
  templateType: z.enum(["ITR_ENGAGEMENT", "GST_ENGAGEMENT", "BOOKKEEPING", "ROC", "CUSTOM"]),
  placeholderValues: z.record(z.string()),
});

function requestMeta() {
  const h = headers();
  return {
    ip: h.get("x-forwarded-for")?.split(",")[0]?.trim() ?? h.get("x-real-ip"),
    ua: h.get("user-agent"),
  };
}

function syncLegacyEngagementFields(
  values: PlaceholderValues,
  templateType: AgreementTemplateType
) {
  const clientEmail = values.CLIENT_EMAIL?.trim() || null;
  const kind = kindFromTemplateType(templateType);
  const shared = {
    consentEmail: clientEmail ? normalizeEngagementEmail(clientEmail) : null,
    clientCategory: values.CLIENT_CATEGORY?.trim() || null,
    jurisdictionCity: values.JURISDICTION_CITY?.trim() || null,
    modeOfAcceptance: AGREEMENT_ACCEPTANCE_MODE,
    place: values.PLACE?.trim() || null,
    paymentTerms: values.PAYMENT_TERMS?.trim() || values.BILLING_TERMS?.trim() || null,
    engagementKind: kind,
  };

  if (kind === "GST") {
    const fyEnd = values.FY_END_YEAR?.trim() || "";
    const fyLabel = fyEnd ? `FY ending 31 March ${fyEnd}` : "GST";
    const startMonth = values.ENGAGEMENT_START_MONTH?.trim() || null;
    const startYear = values.ENGAGEMENT_START_YEAR?.trim() || null;
    return {
      ...shared,
      storedTemplateType: "GST_ENGAGEMENT" as const,
      assessmentYear: fyLabel,
      financialYear: fyLabel,
      itrType: null,
      taxRegime: null,
      filingType: "GST Compliance & Return Filing",
      engagementStartDate: null,
      engagementStartMonth: startMonth,
      engagementStartYear: startYear,
      fyEndYear: fyEnd || null,
      contactPersonName: values.CONTACT_PERSON_NAME?.trim() || null,
      businessName: values.BUSINESS_NAME?.trim() || values.CLIENT_NAME?.trim() || null,
      constitutionOfBusiness: values.CONSTITUTION_OF_BUSINESS?.trim() || null,
      scopeOfEngagement: values.SCOPE_OF_ENGAGEMENT?.trim() || null,
      scopeExclusions: values.SCOPE_EXCLUSIONS?.trim() || null,
      feesAndExpenses: values.FEES_AND_EXPENSES?.trim() || null,
      outOfPocketExpenses: values.OUT_OF_POCKET_EXPENSES?.trim() || null,
    };
  }

  return {
    ...shared,
    storedTemplateType: "ITR_ENGAGEMENT" as const,
    assessmentYear: values.ASSESSMENT_YEAR?.trim() || "2025-26",
    financialYear: values.FINANCIAL_YEAR?.trim() || null,
    itrType: values.ITR_TYPE?.trim() || null,
    taxRegime: values.TAX_REGIME?.trim() || null,
    filingType: values.ITR_TYPE?.trim() || null,
    engagementStartDate: null,
    engagementStartMonth: null,
    engagementStartYear: null,
    fyEndYear: null,
    contactPersonName: null,
    businessName: null,
    constitutionOfBusiness: null,
    scopeOfEngagement: null,
    scopeExclusions: null,
    feesAndExpenses: null,
    outOfPocketExpenses: null,
  };
}

async function syncClientEmailFromEngagement(
  tx: Prisma.TransactionClient,
  clientId: string,
  consentEmail: string | null
) {
  if (!consentEmail || validateEngagementEmail(consentEmail)) return;
  await tx.client.update({
    where: { id: clientId },
    data: { email: consentEmail },
  });
}

async function syncFilingSummaryRegime(
  tx: Prisma.TransactionClient,
  engagementId: string,
  taxRegime: string | null
) {
  if (!taxRegime?.trim()) return;
  const fs = await tx.itrFilingSummary.findUnique({ where: { engagementId } });
  if (!fs) return;
  await tx.itrFilingSummary.update({
    where: { engagementId },
    data: { regime: taxRegime.trim() },
  });
}

export async function createEngagementAction(input: z.infer<typeof createSchema>) {
  const user = await requirePermission(Permission.engagementsCreate);
  const parsed = createSchema.safeParse(input);
  if (!parsed.success) return { ok: false as const, error: "Invalid engagement data" };

  const requestedType = parsed.data.templateType as AgreementTemplateType;
  const template = await getActiveTemplate(requestedType);
  if (!template) return { ok: false as const, error: "No active agreement template found." };
  if (template.templateType !== requestedType) {
    return {
      ok: false as const,
      error: "Template type mismatch. Ensure the correct agreement template is active in the system.",
    };
  }

  const client = await prisma.client.findUnique({
    where: { id: parsed.data.clientId },
    select: {
      id: true,
      clientCode: true,
      name: true,
      email: true,
      phone: true,
      pan: true,
      archivedAt: true,
    },
  });
  if (!client) return { ok: false as const, error: "Client not found" };
  if (client.archivedAt) {
    return { ok: false as const, error: "Cannot create engagements for an archived client." };
  }

  const editable: PlaceholderValues = stripFirmPlaceholderValues({
    ...buildDefaultPlaceholderValues(template.placeholders, client),
    ...parsed.data.placeholderValues,
    TEMPLATE_VERSION: String(template.templateVersion),
  });

  const kind = kindFromTemplateType(template.templateType);
  const fields = filterPlaceholderFieldsForKind(template.placeholders, kind);
  const validationError = validateRequiredFields(fields, editable);
  if (validationError) return { ok: false as const, error: validationError };

  const legacy = syncLegacyEngagementFields(editable, template.templateType);
  const { ip, ua } = requestMeta();

  const engagement = await prisma.$transaction(async (tx) => {
    const engagementCode = await allocateNextEngagementCode(tx, client.id, client.clientCode);
    const letterRendered = renderAgreement(template.templateBody, editable, {
      engagementCode,
      clientCode: client.clientCode,
      signed: false,
    });
    const created = await tx.itrEngagement.create({
      data: {
        clientId: parsed.data.clientId,
        engagementCode,
        agreementTemplateId: template.id,
        templateVersion: template.templateVersion,
        placeholderValues: editable,
        templatePlaceholders: editable,
        renderedEngagementLetter: letterRendered,
        engagementLetterText: letterRendered,
        status: EngagementStatus.DRAFT,
        acceptanceDate: null,
        createdById: user.id,
        ...legacy,
      },
    });

    await syncClientEmailFromEngagement(tx, parsed.data.clientId, legacy.consentEmail);

    const engagementReference = formatEngagementReference(created.id, legacy.assessmentYear);
    return tx.itrEngagement.update({
      where: { id: created.id },
      data: { engagementReference },
    });
  });

  await writeAuditLog(
    {
      entityType: "ItrEngagement",
      entityId: engagement.id,
      action: "ENGAGEMENT_CREATED",
      details: {
        templateType: template.templateType,
        templateVersion: template.templateVersion,
        assessmentYear: legacy.assessmentYear,
        engagementCode: engagement.engagementCode,
        clientCode: client.clientCode,
      },
    },
    { userId: user.id, ipAddress: ip, userAgent: ua }
  );

  revalidatePath("/admin/engagements");
  revalidatePath("/admin/dashboard");
  revalidatePath(`/admin/clients/${parsed.data.clientId}`);
  revalidatePath("/admin/dashboard");
  return { ok: true as const, id: engagement.id, engagementCode: engagement.engagementCode };
}

export async function updateEngagementAgreementAction(
  engagementId: string,
  placeholderValues: PlaceholderValues
) {
  const user = await requirePermission(Permission.engagementsUpdate);
  const lock = await requireEngagementUnlocked(engagementId);
  if (!lock.ok) return { ok: false as const, error: lock.error };

  const engagement = await prisma.itrEngagement.findUnique({
    where: { id: engagementId },
    include: { agreementTemplate: true, client: true },
  });
  if (!engagement) return { ok: false as const, error: "Engagement not found" };

  const kind =
    engagement.engagementKind === "GST"
      ? "GST"
      : engagement.engagementKind === "ITR"
        ? "ITR"
        : kindFromTemplateType(engagement.agreementTemplate?.templateType ?? "ITR_ENGAGEMENT");

  const template = engagement.agreementTemplate
    ? await getTemplateById(engagement.agreementTemplate.id)
    : await getActiveTemplate(templateTypeForKind(kind));
  if (!template) return { ok: false as const, error: "Agreement template not found." };

  const editable: PlaceholderValues = stripFirmPlaceholderValues({
    ...placeholderValues,
    TEMPLATE_VERSION: String(template.templateVersion),
  });
  const fields = filterPlaceholderFieldsForKind(template.placeholders, kind);
  const validationError = validateRequiredFields(fields, editable);
  if (validationError) return { ok: false as const, error: validationError };

  const rendered = renderAgreement(template.templateBody, editable, {
    engagementCode: engagement.engagementCode,
    clientCode: engagement.client.clientCode,
    acceptanceDate: engagement.acceptanceDate,
    otpVerifiedAt: engagement.acceptanceDate,
    ipAddress: null,
    signed: Boolean(engagement.acceptanceDate),
  });
  const legacy = syncLegacyEngagementFields(editable, template.templateType);
  const { ip, ua } = requestMeta();

  await prisma.$transaction(async (tx) => {
    const v = await bumpEngagementDocumentVersion(tx, engagementId);
    await tx.itrEngagement.update({
      where: { id: engagementId },
      data: {
        agreementTemplateId: template.id,
        templateVersion: template.templateVersion,
        placeholderValues: editable,
        templatePlaceholders: editable,
        renderedEngagementLetter: rendered,
        engagementLetterText: rendered,
        documentVersion: v,
        ...legacy,
        ...(engagement.acceptanceDate ? {} : { acceptanceDate: null }),
      },
    });
    await syncClientEmailFromEngagement(tx, engagement.clientId, legacy.consentEmail);
    await syncFilingSummaryRegime(tx, engagementId, legacy.taxRegime);
  });

  await writeAuditLog(
    {
      entityType: "ItrEngagement",
      entityId: engagementId,
      action: "ENGAGEMENT_AGREEMENT_UPDATED",
      details: { templateVersion: template.templateVersion },
    },
    { userId: user.id, ipAddress: ip, userAgent: ua }
  );

  revalidatePath(`/admin/engagements/${engagementId}`);
  revalidatePath("/admin/dashboard");
  return { ok: true as const, rendered };
}

export async function previewEngagementAgreementAction(
  templateId: string,
  placeholderValues: PlaceholderValues
) {
  await requirePermission(Permission.engagementsView);
  const template = await getTemplateById(templateId);
  if (!template) return { ok: false as const, error: "Template not found" };
  const values = stripFirmPlaceholderValues({
    ...placeholderValues,
    TEMPLATE_VERSION: String(template.templateVersion),
  });
  const err = validateRequiredFields(template.placeholders, values);
  if (err) return { ok: false as const, error: err };
  return {
    ok: true as const,
    rendered: renderAgreement(template.templateBody, values, { signed: false }),
  };
}

export async function getEngagementPlaceholderValuesAction(engagementId: string) {
  await requirePermission(Permission.engagementsView);
  const e = await prisma.itrEngagement.findUnique({
    where: { id: engagementId },
    include: { client: true, agreementTemplate: true },
  });
  if (!e) return { ok: false as const, error: "Not found" };

  const stored =
    normalizePlaceholderValues(e.placeholderValues) ??
    normalizePlaceholderValues(e.templatePlaceholders);

  const kind =
    e.engagementKind === "GST"
      ? "GST"
      : e.engagementKind === "ITR"
        ? "ITR"
        : kindFromTemplateType(e.agreementTemplate?.templateType ?? "ITR_ENGAGEMENT");

  const template = e.agreementTemplateId
    ? await getTemplateById(e.agreementTemplateId)
    : await getActiveTemplate(templateTypeForKind(kind));

  if (!template) return { ok: false as const, error: "Template not found" };

  if (stored) {
    return { ok: true as const, template, values: stored };
  }

  return {
    ok: true as const,
    template,
    values: buildDefaultPlaceholderValues(template.placeholders, e.client, {
      ASSESSMENT_YEAR: e.assessmentYear,
      TEMPLATE_VERSION: String(template.templateVersion),
    }),
  };
}

const declarationsSchema = z.object({
  riskDeclarationText: z.string().min(1),
  clientAuthorizationText: z.string().min(1),
});

export async function updateEngagementDeclarationsAction(
  engagementId: string,
  input: z.infer<typeof declarationsSchema>
) {
  const user = await requirePermission(Permission.engagementsUpdate);
  const lock = await requireEngagementUnlocked(engagementId);
  if (!lock.ok) return { ok: false as const, error: lock.error };

  const parsed = declarationsSchema.safeParse(input);
  if (!parsed.success) return { ok: false as const, error: "Declarations are required" };
  const { ip, ua } = requestMeta();

  await prisma.$transaction(async (tx) => {
    const v = await bumpEngagementDocumentVersion(tx, engagementId);
    await tx.itrEngagement.update({
      where: { id: engagementId },
      data: {
        riskDeclarationText: parsed.data.riskDeclarationText,
        clientAuthorizationText: parsed.data.clientAuthorizationText,
        documentVersion: v,
      },
    });
  });

  await writeAuditLog(
    { entityType: "ItrEngagement", entityId: engagementId, action: "DECLARATIONS_UPDATED" },
    { userId: user.id, ipAddress: ip, userAgent: ua }
  );

  revalidatePath(`/admin/engagements/${engagementId}`);
  return { ok: true as const };
}

/** @deprecated Use `markEngagementSentForConsentAction` */
export async function markEngagementAwaitingApprovalAction(engagementId: string) {
  return markEngagementSentForConsentAction(engagementId);
}

export async function markEngagementSentForConsentAction(engagementId: string) {
  const user = await requirePermission(Permission.engagementsSend);
  const lock = await requireEngagementUnlocked(engagementId);
  if (!lock.ok) return { ok: false as const, error: lock.error };

  const engagement = await prisma.itrEngagement.findUnique({
    where: { id: engagementId },
    include: { filingSummary: true },
  });
  if (!engagement?.filingSummary) {
    return { ok: false as const, error: "Filing summary is required before sending for approval." };
  }
  if (!engagement.renderedEngagementLetter?.trim()) {
    return {
      ok: false as const,
      error: "Rendered agreement is required. Complete the agreement template first.",
    };
  }

  const { ip, ua } = requestMeta();

  await prisma.itrEngagement.update({
    where: { id: engagementId },
    data: { status: EngagementStatus.SENT },
  });

  const engagementRow = await prisma.itrEngagement.findUnique({
    where: { id: engagementId },
    select: { clientId: true },
  });

  await writeAuditLog(
    {
      eventType: "ENGAGEMENT_SENT",
      entityType: "ItrEngagement",
      entityId: engagementId,
      clientId: engagementRow?.clientId,
      engagementId,
      metadata: { status: EngagementStatus.SENT },
    },
    { userId: user.id, ipAddress: ip, userAgent: ua }
  );

  revalidatePath(`/admin/engagements/${engagementId}`);
  revalidatePath("/admin/engagements");
  revalidatePath("/admin/dashboard");
  return { ok: true as const };
}
