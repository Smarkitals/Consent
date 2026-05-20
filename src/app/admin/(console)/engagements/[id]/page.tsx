import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { ApprovalStatus } from "@prisma/client";
import { EngagementStatus, getEngagementStatusLabel } from "@/lib/engagement-status";
import { decryptInviteToken } from "@/lib/invite-cipher";
import { getSiteUrl } from "@/lib/site-url";
import { getActiveTemplate, getTemplateById } from "@/lib/agreement-template/db";
import {
  buildDefaultPlaceholderValues,
  normalizePlaceholderValues,
} from "@/lib/agreement-template/engine";
import { placeholderKeysForKind } from "@/lib/engagement-types";
import {
  engagementMetaFrom,
  getEngagementPeriodLabel,
  getEngagementShortLabel,
} from "@/lib/engagement-meta";
import { getDeclarationsForKind, resolveDeclarationKind } from "@/lib/mandatory-declarations";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { FilingSummaryForm, type FilingSummaryDraft } from "./filing-summary-form";
import { ApprovalLinkPanel } from "./approval-link-panel";
import { EngagementConsentPanel } from "@/components/admin/engagement-consent-panel";
import { ConsentEmailStatusBadge } from "@/components/admin/consent-email-status-badge";
import { EngagementTemplatePanel } from "./engagement-template-panel";
import { EngagementDownloadButtons } from "@/components/admin/engagement-download-buttons";
import { isConsentPublishReady } from "@/lib/consent-readiness";
import { CopyLinkButton } from "@/components/copy-link-button";
import {
  buildAgreementExecutionAppendixPlain,
  parseApprovalCertificateIp,
} from "@/lib/agreement-execution-appendix";
import { engagementStaffContentLocked, getEngagementChainRowsForDisplay } from "@/lib/engagement-lineage";
import { ReplaceEngagementButton } from "./replace-engagement-button";
import { RevokeEngagementControl } from "./revoke-engagement-control";
import { ArchivedBanner } from "@/components/admin/archived-banner";
import { ArchiveEngagementButton } from "@/components/admin/archive-engagement-button";
import { canArchiveEngagement, isRecordArchived } from "@/lib/record-protection";
import { canReplaceEngagement, canRevokeEngagement } from "@/lib/engagement-correction";
import { labelAuditAction } from "@/lib/pdf/audit-labels";
import { requireAuthUser } from "@/lib/auth/guards";
import { capabilitiesForRole } from "@/lib/auth/capabilities";

export const dynamic = "force-dynamic";

export default async function EngagementDetailPage({ params }: { params: { id: string } }) {
  const engagement = await prisma.itrEngagement.findUnique({
    where: { id: params.id },
    include: {
      client: true,
      agreementTemplate: { select: { templateType: true, templateName: true } },
      filingSummary: true,
      declarationAcceptances: true,
      approvalTokens: { orderBy: { createdAt: "desc" }, take: 3 },
      emailOtpLogs: { orderBy: { createdAt: "desc" }, take: 8 },
    },
  });
  if (!engagement) notFound();

  const auditLogs = await prisma.auditLog.findMany({
    where: { entityType: "ItrEngagement", entityId: engagement.id },
    orderBy: { createdAt: "desc" },
    take: 25,
    include: { user: { select: { email: true, name: true } } },
  });

  const successorForBanner = engagement.supersededById
    ? await prisma.itrEngagement.findUnique({
        where: { id: engagement.supersededById },
        select: { id: true, engagementCode: true },
      })
    : null;

  const versionChain = await getEngagementChainRowsForDisplay(engagement.id);

  const activeToken = engagement.approvalTokens.find(
    (t) => !t.revokedAt && !t.usedAt && t.expiresAt > new Date()
  );
  const raw = activeToken ? decryptInviteToken(activeToken.inviteCipherText) : null;
  const initialCopyUrl = raw ? `${getSiteUrl()}/approve/${raw}` : null;

  const archived = isRecordArchived(engagement);
  const archiveGate = canArchiveEngagement(engagement);
  const replaceGate = canReplaceEngagement(engagement);
  const revokeGate = canRevokeEngagement(engagement);
  const locked = engagementStaffContentLocked(engagement) || archived;
  const caps = capabilitiesForRole((await requireAuthUser()).role);
  const staffLocked = locked || !caps.engagementsUpdate;
  const sendLocked = locked || !caps.engagementsSend;

  const priorEngagement = engagement.supersedesId
    ? await prisma.itrEngagement.findUnique({
        where: { id: engagement.supersedesId },
        select: { id: true, engagementCode: true },
      })
    : null;
  const fs = engagement.filingSummary;
  const consentReady = isConsentPublishReady({
    renderedEngagementLetter: engagement.renderedEngagementLetter,
    engagementKind: engagement.engagementKind,
    storedTemplateType: engagement.storedTemplateType,
    agreementTemplate: engagement.agreementTemplate,
    filingSummary: fs,
  });
  const displayEmail = engagement.consentEmail ?? engagement.client.email;
  const displayClientName = engagement.businessName?.trim() || engagement.client.name;
  const initial: FilingSummaryDraft = {
    regime: fs?.regime ?? engagement.taxRegime ?? "",
    grossTotalIncome: fs?.grossTotalIncome?.toString() ?? "",
    totalDeductions: fs?.totalDeductions?.toString() ?? "",
    taxableIncome: fs?.taxableIncome?.toString() ?? "",
    taxPayable: fs?.taxPayable?.toString() ?? "",
    taxesPaid: fs?.taxesPaid?.toString() ?? "",
    refundDue: fs?.refundDue?.toString() ?? "",
    balancePayable: fs?.balancePayable?.toString() ?? "",
    notes: fs?.notes ?? "",
  };

  const defaultTemplateType =
    engagement.engagementKind === "GST" ? "GST_ENGAGEMENT" : "ITR_ENGAGEMENT";
  const template = engagement.agreementTemplateId
    ? await getTemplateById(engagement.agreementTemplateId)
    : await getActiveTemplate(defaultTemplateType);

  const placeholderValues =
    normalizePlaceholderValues(engagement.placeholderValues) ??
    normalizePlaceholderValues(engagement.templatePlaceholders) ??
    (template
      ? buildDefaultPlaceholderValues(template.placeholders, engagement.client, {
          ASSESSMENT_YEAR: engagement.assessmentYear,
          TEMPLATE_VERSION: String(template.templateVersion),
        })
      : {});

  const declKind = resolveDeclarationKind({
    engagementKind: engagement.engagementKind,
    templateType: engagement.agreementTemplate?.templateType,
  });
  const engagementMeta = engagementMetaFrom({
    engagementKind: engagement.engagementKind,
    storedTemplateType: engagement.storedTemplateType,
    agreementTemplateType: engagement.agreementTemplate?.templateType,
    assessmentYear: engagement.assessmentYear,
    financialYear: engagement.financialYear,
    fyEndYear: engagement.fyEndYear,
    engagementStartMonth: engagement.engagementStartMonth,
    engagementStartYear: engagement.engagementStartYear,
    placeholderValues: engagement.placeholderValues,
  });
  const declarationStatus = getDeclarationsForKind(declKind).map((d) => {
    const r = engagement.declarationAcceptances.find((x) => x.declarationKey === d.key);
    return {
      key: d.key,
      text: r?.declarationText ?? d.text,
      accepted: r?.accepted ?? false,
      acceptedAt: r?.acceptedAt,
    };
  });
  const allDeclarationsAccepted = declarationStatus.every((d) => d.accepted);

  const latestOtp = engagement.emailOtpLogs[0] ?? null;
  const renderedLetterRaw =
    engagement.renderedEngagementLetter?.trim() || engagement.engagementLetterText?.trim() || null;
  const executionAppendix = buildAgreementExecutionAppendixPlain({
    displayClientName,
    engagementCode: engagement.engagementCode,
    electronicAcceptance:
      engagement.approvalLocked &&
      engagement.approvalStatus === ApprovalStatus.APPROVED &&
      engagement.approvedAt
        ? {
            acceptedAt: engagement.approvedAt,
            ipAddress: parseApprovalCertificateIp(engagement.approvalCertificateData),
            clientEmail: displayEmail ?? null,
          }
        : null,
  });
  const renderedLetter = renderedLetterRaw ? `${renderedLetterRaw}\n${executionAppendix}` : null;

  const downloadsAvailable =
    engagement.approvalLocked &&
    engagement.approvalStatus === ApprovalStatus.APPROVED &&
    Boolean(engagement.approvedAt);

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <span className="inline-flex rounded-full border border-[var(--accent-forest)]/25 bg-[var(--accent-forest)]/8 px-3 py-1 text-[11px] font-semibold uppercase tracking-wide text-[var(--accent-forest)]">
            {getEngagementShortLabel(engagementMeta)}
          </span>
          <h1 className="mt-3 font-serif text-3xl font-medium text-[var(--text-charcoal)]">
            {engagement.businessName?.trim() || engagement.client.name}
          </h1>
          <p className="mt-1 text-sm text-[var(--text-muted)]">{getEngagementPeriodLabel(engagementMeta)}</p>
          <p className="mt-2 font-mono text-sm text-[var(--accent-forest)]">{engagement.engagementCode}</p>
          <p className="mt-1 font-mono text-xs text-[var(--text-muted)]">Client {engagement.client.clientCode}</p>
          <p className="mt-2 text-sm text-[var(--text-muted)]">
            <Link
              href={`/admin/clients/${engagement.clientId}`}
              className="font-medium text-[var(--text-charcoal)] hover:underline"
            >
              {engagement.client.name}
            </Link>
            {engagement.taxRegime ? ` · ${engagement.taxRegime}` : null}
          </p>
          <div className="mt-3 flex flex-wrap gap-2 text-xs">
            <span className="rounded-full border border-[var(--border-soft)] bg-white/80 px-3 py-1 font-medium">
              {getEngagementStatusLabel(engagement.status)}
            </span>
            <span className="rounded-full border border-[var(--border-soft)] bg-white/80 px-3 py-1 font-medium">
              Approval: {engagement.approvalStatus}
            </span>
            <span className="rounded-full border border-[var(--border-soft)] bg-white/80 px-3 py-1 font-medium">
              Lineage v{engagement.versionNumber}
            </span>
            <span className="rounded-full border border-[var(--border-soft)] bg-white/80 px-3 py-1 font-medium">
              Doc v{engagement.documentVersion} · Template v{engagement.templateVersion}
            </span>
            <ConsentEmailStatusBadge status={engagement.consentEmailStatus} />
            {locked ? (
              <span className="rounded-full bg-[var(--accent-forest)]/10 px-3 py-1 font-medium text-[var(--accent-forest)]">
                Locked
              </span>
            ) : null}
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {caps.documentsDownload ? (
            <EngagementDownloadButtons engagementId={engagement.id} approved={downloadsAvailable} />
          ) : null}
          {caps.engagementsArchive ? (
            <ArchiveEngagementButton
              engagementId={engagement.id}
              engagementCode={engagement.engagementCode}
              canArchive={archiveGate.allowed}
              blockReason={archiveGate.reason}
            />
          ) : null}
        </div>
      </div>

      {archived && engagement.archivedAt ? (
        <ArchivedBanner
          entityLabel="engagement"
          archivedAt={engagement.archivedAt}
          archiveReason={engagement.archiveReason}
        />
      ) : null}

      {priorEngagement && engagement.status === EngagementStatus.DRAFT ? (
        <div className="rounded-xl border border-[var(--accent-forest)]/25 bg-[var(--accent-forest)]/5 px-5 py-4 text-sm text-[var(--text-charcoal)]">
          <p className="font-medium">Replacement draft</p>
          <p className="mt-2 text-xs leading-relaxed text-[var(--text-muted)]">
            Replaces approved engagement{" "}
            <Link
              href={`/admin/engagements/${priorEngagement.id}`}
              className="font-mono font-medium text-[var(--accent-forest)] underline-offset-2 hover:underline"
            >
              {priorEngagement.engagementCode}
            </Link>
            {" "}
            (lineage v{engagement.versionNumber}). Edit this draft, then publish a new consent link.
          </p>
        </div>
      ) : null}

      {engagement.status === EngagementStatus.SUPERSEDED && successorForBanner ? (
        <div className="rounded-xl border border-amber-200/90 bg-amber-50/50 px-5 py-4 text-sm text-[var(--text-charcoal)]">
          <p className="font-medium">
            This engagement has been superseded by replacement engagement{" "}
            <Link
              href={`/admin/engagements/${successorForBanner.id}`}
              className="font-mono text-[var(--accent-forest)] underline-offset-2 hover:underline"
            >
              {successorForBanner.engagementCode}
            </Link>
            .
          </p>
          <p className="mt-2 text-xs text-[var(--text-slate)]">
            This record remains available for audit and PDF downloads. New consent flows use the successor engagement.
          </p>
        </div>
      ) : null}

      {engagement.status === EngagementStatus.REVOKED ? (
        <div className="rounded-xl border border-red-200 bg-red-50/50 px-5 py-4 text-sm text-red-950">
          <p className="font-medium">This engagement has been revoked.</p>
          {engagement.revokedAt ? (
            <p className="mt-1 text-xs text-red-900/85">Recorded {engagement.revokedAt.toLocaleString()}</p>
          ) : null}
          {engagement.revokedReason ? (
            <p className="mt-2 text-xs leading-relaxed text-red-900/90">Reason: {engagement.revokedReason}</p>
          ) : null}
        </div>
      ) : null}

      {!archived && (caps.engagementsReplace || caps.engagementsRevoke) ? (
        <Card className="border-[var(--border-soft)] bg-white/90 shadow-sm">
          <CardHeader>
            <CardTitle className="font-serif text-lg text-[var(--text-charcoal)]">Correction workflow</CardTitle>
            <CardDescription className="text-[var(--text-muted)]">
              Approved engagements are immutable. Replace to issue a corrected draft, or revoke in-flight consent
              before approval.
            </CardDescription>
          </CardHeader>
          <CardContent className="grid gap-8 lg:grid-cols-2">
            {caps.engagementsReplace ? (
              <ReplaceEngagementButton
                engagementId={engagement.id}
                engagementCode={engagement.engagementCode}
                disabled={!replaceGate.allowed}
                disabledReason={replaceGate.reason}
              />
            ) : null}
            {caps.engagementsRevoke ? (
              <RevokeEngagementControl
                engagementId={engagement.id}
                disabled={!revokeGate.allowed}
                disabledReason={revokeGate.reason}
              />
            ) : null}
          </CardContent>
        </Card>
      ) : null}

      <Card className="border-[var(--border-soft)] bg-white/90 shadow-sm">
        <CardHeader>
          <CardTitle className="font-serif text-lg text-[var(--text-charcoal)]">Engagement overview</CardTitle>
          <CardDescription>Master identifiers and client contact for this filing.</CardDescription>
        </CardHeader>
        <CardContent className="grid gap-4 text-sm sm:grid-cols-2 lg:grid-cols-3">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wide text-[var(--text-muted)]">Engagement ID</p>
            <p className="mt-1 font-mono text-[var(--accent-forest)]">{engagement.engagementCode}</p>
          </div>
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wide text-[var(--text-muted)]">Client ID</p>
            <p className="mt-1 font-mono text-[var(--text-charcoal)]">{engagement.client.clientCode}</p>
          </div>
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wide text-[var(--text-muted)]">Client name</p>
            <p className="mt-1 font-medium text-[var(--text-charcoal)]">{engagement.client.name}</p>
          </div>
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wide text-[var(--text-muted)]">PAN</p>
            <p className="mt-1 font-mono text-[var(--text-charcoal)]">{engagement.client.pan ?? "—"}</p>
          </div>
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wide text-[var(--text-muted)]">Email</p>
            <p className="mt-1 text-[var(--text-charcoal)]">{displayEmail}</p>
          </div>
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wide text-[var(--text-muted)]">Mobile</p>
            <p className="mt-1 text-[var(--text-charcoal)]">{engagement.client.phone ?? "—"}</p>
          </div>
          {declKind === "GST" ? (
            <>
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wide text-[var(--text-muted)]">
                  Engagement start
                </p>
                <p className="mt-1 text-[var(--text-charcoal)]">
                  {engagement.engagementStartDate
                    ? engagement.engagementStartDate.toLocaleDateString("en-IN")
                    : "—"}
                </p>
              </div>
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wide text-[var(--text-muted)]">
                  FY ending year
                </p>
                <p className="mt-1 text-[var(--text-charcoal)]">{engagement.fyEndYear ?? "—"}</p>
              </div>
            </>
          ) : (
            <>
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wide text-[var(--text-muted)]">
                  Assessment year
                </p>
                <p className="mt-1 text-[var(--text-charcoal)]">{engagement.assessmentYear}</p>
              </div>
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wide text-[var(--text-muted)]">
                  Financial year
                </p>
                <p className="mt-1 text-[var(--text-charcoal)]">{engagement.financialYear ?? "—"}</p>
              </div>
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wide text-[var(--text-muted)]">
                  Tax regime
                </p>
                <p className="mt-1 text-[var(--text-charcoal)]">
                  {engagement.taxRegime ?? engagement.filingSummary?.regime ?? "—"}
                </p>
              </div>
            </>
          )}
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wide text-[var(--text-muted)]">Email status</p>
            <div className="mt-1">
              <ConsentEmailStatusBadge status={engagement.consentEmailStatus} />
            </div>
            {engagement.consentEmailSentAt ? (
              <p className="mt-1 text-xs text-[var(--text-muted)]">
                Sent {engagement.consentEmailSentAt.toLocaleString()}
              </p>
            ) : null}
          </div>
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wide text-[var(--text-muted)]">
              Declaration status
            </p>
            <p className="mt-1 text-[var(--text-charcoal)]">
              {allDeclarationsAccepted ? (
                <span className="font-medium text-[var(--accent-forest)]">All accepted</span>
              ) : (
                `${declarationStatus.filter((d) => d.accepted).length} / ${declarationStatus.length} accepted`
              )}
            </p>
          </div>
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wide text-[var(--text-muted)]">
              Email verification
            </p>
            <p className="mt-1 text-[var(--text-charcoal)]">
              {latestOtp ? (
                <>
                  <span className="font-medium">{latestOtp.status}</span>
                  {latestOtp.verifiedAt ? (
                    <span className="text-xs text-[var(--text-muted)]">
                      {" "}
                      · verified {latestOtp.verifiedAt.toLocaleString()}
                    </span>
                  ) : null}
                </>
              ) : (
                "No OTP activity"
              )}
            </p>
          </div>
        </CardContent>
      </Card>

      {engagement.approvalLocked ? (
        <Card className="border-[var(--accent-forest)]/25 bg-[var(--accent-forest)]/5">
          <CardHeader>
            <CardTitle className="font-serif text-xl text-[var(--text-charcoal)]">Approved record</CardTitle>
            <CardDescription>
              Immutable after client OTP. Approved document version:{" "}
              {engagement.approvedDocumentVersion ?? engagement.documentVersion}.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-2 text-sm text-[var(--text-charcoal)]">
            {engagement.publicVerificationCode ? (
              <p>
                Verification code:{" "}
                <span className="font-mono font-semibold">{engagement.publicVerificationCode}</span>
              </p>
            ) : null}
            {engagement.approvedAt ? (
              <p className="text-[var(--text-muted)]">Approved at {engagement.approvedAt.toLocaleString()}</p>
            ) : null}
          </CardContent>
        </Card>
      ) : null}

      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="border-[var(--border-soft)] bg-white/90 shadow-sm lg:col-span-1">
          <CardHeader>
            <CardTitle className="font-serif text-lg text-[var(--text-charcoal)]">Consent link</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {initialCopyUrl ? (
              <>
                <CopyLinkButton url={initialCopyUrl} />
                <p className="text-xs text-[var(--text-muted)]">
                  Expires {activeToken?.expiresAt.toLocaleString()}
                </p>
              </>
            ) : (
              <p className="text-sm text-[var(--text-muted)]">No active link — publish from panel below.</p>
            )}
          </CardContent>
        </Card>

        <Card className="border-[var(--border-soft)] bg-white/90 shadow-sm lg:col-span-1">
          <CardHeader>
            <CardTitle className="font-serif text-lg text-[var(--text-charcoal)]">Mandatory declarations</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="mb-3 text-sm text-[var(--text-muted)]">
              {allDeclarationsAccepted ? (
                <span className="font-medium text-[var(--accent-forest)]">All accepted</span>
              ) : (
                <span>
                  {declarationStatus.filter((d) => d.accepted).length} / {declarationStatus.length} accepted
                </span>
              )}
            </p>
            <ul className="space-y-2 text-xs text-[var(--text-charcoal)]">
              {declarationStatus.map((d) => (
                <li key={d.key} className="flex gap-2">
                  <span className={d.accepted ? "text-[var(--accent-forest)]" : "text-[var(--text-muted)]"}>
                    {d.accepted ? "✓" : "○"}
                  </span>
                  <span className="line-clamp-2">{d.text}</span>
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>

        <Card className="border-[var(--border-soft)] bg-white/90 shadow-sm lg:col-span-1">
          <CardHeader>
            <CardTitle className="font-serif text-lg text-[var(--text-charcoal)]">Email OTP</CardTitle>
          </CardHeader>
          <CardContent className="text-sm text-[var(--text-charcoal)]">
            {latestOtp ? (
              <>
                <p>
                  Latest: <span className="font-medium">{latestOtp.status}</span>
                </p>
                <p className="mt-1 text-xs text-[var(--text-muted)]">To: {latestOtp.clientEmail}</p>
                {latestOtp.sentAt ? (
                  <p className="mt-1 text-xs text-[var(--text-muted)]">
                    Sent {latestOtp.sentAt.toLocaleString()}
                  </p>
                ) : null}
                {latestOtp.verifiedAt ? (
                  <p className="mt-1 text-xs text-[var(--text-muted)]">
                    Verified {latestOtp.verifiedAt.toLocaleString()}
                  </p>
                ) : null}
                <p className="mt-1 text-xs text-[var(--text-muted)]">
                  Attempts: {latestOtp.attemptCount} · Expires{" "}
                  {latestOtp.expiresAt.toLocaleString()}
                </p>
              </>
            ) : (
              <p className="text-[var(--text-muted)]">No email verification activity yet.</p>
            )}
          </CardContent>
        </Card>
      </div>

      {renderedLetter ? (
        <Card className="border-[var(--border-soft)] bg-white/90 shadow-sm">
          <CardHeader>
            <CardTitle className="font-serif text-lg text-[var(--text-charcoal)]">Rendered agreement preview</CardTitle>
            <CardDescription>Saved letter shown to the client on the consent portal.</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="max-h-[28rem] overflow-y-auto rounded-lg border border-[var(--border-soft)] bg-[var(--surface-muted)]/20 p-5">
              <pre className="whitespace-pre-wrap font-sans text-[0.8125rem] leading-[1.75] text-[var(--text-charcoal)]">
                {renderedLetter}
              </pre>
            </div>
          </CardContent>
        </Card>
      ) : null}

      {template ? (
        <div className="space-y-4">
          <div>
            <h2 className="font-serif text-xl font-medium text-[var(--text-charcoal)]">{template.templateName}</h2>
            <p className="mt-1 text-sm text-[var(--text-muted)]">
              Universal agreement engine · {template.templateType.replace(/_/g, " ")} · Template v
              {template.templateVersion}
            </p>
          </div>
          <EngagementTemplatePanel
            engagementId={engagement.id}
            engagementCode={engagement.engagementCode}
            displayClientName={displayClientName}
            template={template}
            client={engagement.client}
            initialValues={placeholderValues}
            allowedKeys={placeholderKeysForKind(declKind)}
            locked={staffLocked}
          />
        </div>
      ) : (
        <Card className="border-red-200 bg-red-50/50">
          <CardContent className="py-6 text-sm text-red-800">Agreement template not found for this engagement.</CardContent>
        </Card>
      )}

      {declKind === "ITR" ? (
        <Card className="border-[var(--border-soft)] bg-white/90 shadow-sm">
          <CardHeader>
            <CardTitle className="font-serif text-xl text-[var(--text-charcoal)]">Filing summary</CardTitle>
            <CardDescription>Presented to the client after the engagement letter.</CardDescription>
          </CardHeader>
          <CardContent>
            <FilingSummaryForm engagementId={engagement.id} locked={staffLocked} initial={initial} />
          </CardContent>
        </Card>
      ) : null}

      <Card className="border-[var(--border-soft)] bg-white/90 shadow-sm">
        <CardHeader>
          <CardTitle className="font-serif text-xl text-[var(--text-charcoal)]">Consent email</CardTitle>
          <CardDescription>
            Send the secure consent link to the client email on this engagement. Requires a rendered engagement letter.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <EngagementConsentPanel
            engagementId={engagement.id}
            locked={sendLocked}
            hasRenderedLetter={Boolean(engagement.renderedEngagementLetter?.trim())}
            consentEmail={displayEmail}
            consentEmailStatus={engagement.consentEmailStatus}
            consentEmailSentAt={engagement.consentEmailSentAt?.toISOString() ?? null}
            consentEmailError={engagement.consentEmailError}
            initialCopyUrl={initialCopyUrl}
          />
        </CardContent>
      </Card>

      <Card className="border-[var(--border-soft)] bg-white/90 shadow-sm">
        <CardHeader>
          <CardTitle className="font-serif text-xl text-[var(--text-charcoal)]">Publish client consent</CardTitle>
          <CardDescription>
            {declKind === "GST"
              ? "Requires a rendered GST engagement letter. Client flow: landing → agreement → declarations → OTP."
              : "Requires rendered engagement letter and filing summary. Client flow: landing → letter → summary → declarations → OTP."}
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <ApprovalLinkPanel
            engagementId={engagement.id}
            locked={sendLocked}
            requiresFilingSummary={consentReady.requiresFilingSummary}
            readyToPublish={consentReady.ready}
            status={engagement.status}
            initialCopyUrl={initialCopyUrl}
          />
        </CardContent>
      </Card>

      <Card className="border-[var(--border-soft)] bg-white/90 shadow-sm">
        <CardHeader>
          <CardTitle className="font-serif text-xl text-[var(--text-charcoal)]">Version history & lifecycle</CardTitle>
          <CardDescription>
            Replacement chain for this client engagement. Prior versions stay immutable and downloadable.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <ul className="space-y-3 text-sm">
            {versionChain.map((row) => (
              <li
                key={row.id}
                className="flex flex-wrap items-baseline justify-between gap-2 border-b border-[var(--border-soft)]/70 pb-3 last:border-0"
              >
                <div>
                  <Link
                    href={`/admin/engagements/${row.id}`}
                    className={`font-mono text-sm ${row.id === engagement.id ? "font-semibold text-[var(--accent-forest)]" : "text-[var(--text-charcoal)] hover:underline"}`}
                  >
                    {row.engagementCode}
                  </Link>
                  <span className="ml-2 text-xs text-[var(--text-muted)]">lineage v{row.versionNumber}</span>
                  <span className="ml-2 rounded-full border border-[var(--border-soft)] bg-white/80 px-2 py-0.5 text-[10px] font-medium uppercase tracking-wide">
                    {getEngagementStatusLabel(row.status)}
                  </span>
                </div>
                <div className="text-xs text-[var(--text-muted)]">
                  {row.approvedAt ? `Approved ${row.approvedAt.toLocaleDateString()}` : `Created ${row.createdAt.toLocaleDateString()}`}
                </div>
              </li>
            ))}
          </ul>
        </CardContent>
      </Card>

      <Card className="border-[var(--border-soft)] bg-white/90 shadow-sm">
        <CardHeader>
          <CardTitle className="font-serif text-xl text-[var(--text-charcoal)]">Audit timeline</CardTitle>
          <CardDescription className="text-[var(--text-muted)]">
            Primary consent and activity history for this engagement — declarations, emails, OTP, and staff actions.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <ul className="space-y-3 text-sm">
            {auditLogs.map((log) => (
              <li key={log.id} className="border-b border-[var(--border-soft)]/70 pb-3 last:border-0">
                <p className="font-medium text-[var(--text-charcoal)]">{labelAuditAction(log.action)}</p>
                <p className="text-xs text-[var(--text-muted)]">
                  {log.createdAt.toLocaleString()}
                  {log.user?.email ? ` · ${log.user.email}` : null}
                </p>
                {log.details != null && typeof log.details === "object" ? (
                  <pre className="mt-2 max-h-40 overflow-auto rounded-md border border-[var(--border-soft)]/60 bg-[var(--surface-muted)]/30 p-2 font-mono text-[10px] leading-snug text-[var(--text-slate)]">
                    {JSON.stringify(log.details, null, 2)}
                  </pre>
                ) : null}
              </li>
            ))}
            {auditLogs.length === 0 ? (
              <li className="text-[var(--text-muted)]">No audit events for this engagement.</li>
            ) : null}
          </ul>
          <Link href="/admin/audit" className="mt-4 inline-block text-sm font-medium text-[var(--accent-forest)] hover:underline">
            Full audit log
          </Link>
        </CardContent>
      </Card>
    </div>
  );
}
