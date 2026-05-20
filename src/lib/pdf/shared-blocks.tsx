import { Text, View } from "@react-pdf/renderer";
import type { PdfEngagementBundle } from "@/lib/pdf/bundle";
import { AGREEMENT_ACCEPTANCE_MODE } from "@/lib/agreement-execution-appendix";
import { ACCEPTANCE_METHOD } from "@/lib/pdf/constants";
import { FIRM } from "@/lib/pdf/constants";
import { formatPdfDateTime, formatUserAgentSummary } from "@/lib/pdf/format";
import { NonBreakableSection } from "@/lib/pdf/layout";
import {
  MetaRow,
  MetaTable,
  PdfBrandedLetterhead,
  SectionHeading,
  baseStyles,
} from "@/lib/pdf/primitives";
import { buildPdfVerificationContext } from "@/lib/pdf/verification";

/** Visual QR placeholder when no QR library is installed. */
/** Decorative QR placeholder (install a QR library later to encode verificationUrl). */
export function PdfQrPlaceholder() {
  const cells = Array.from({ length: 49 }, (_, i) => (i + Math.floor(i / 7)) % 3 === 0);
  return (
    <View
      style={{
        width: 84,
        marginRight: 14,
        borderWidth: 1,
        borderColor: "#1F4D3F",
        backgroundColor: "#FFFFFF",
        padding: 4,
      }}
      wrap={false}
    >
      <View style={{ flexDirection: "row", flexWrap: "wrap", width: 76, height: 76 }}>
        {cells.map((filled, i) => (
          <View
            key={i}
            style={{
              width: 10,
              height: 10,
              margin: 0.5,
              backgroundColor: filled ? "#1F4D3F" : "#FFFFFF",
            }}
          />
        ))}
      </View>
      <Text style={{ fontSize: 6, color: "#5C5C5C", textAlign: "center", marginTop: 3 }}>QR placeholder</Text>
    </View>
  );
}

export function PdfDocumentHeader({
  title,
  subtitle,
}: {
  title: string;
  subtitle?: string;
}) {
  return (
    <NonBreakableSection sectionKey="acknowledgement" debugLabel="pdf-header">
      <PdfBrandedLetterhead documentSubtitle={subtitle} />
      <Text style={{ ...baseStyles.docTitle, marginTop: 4, textAlign: "center" }} wrap={false}>
        {title}
      </Text>
    </NonBreakableSection>
  );
}

export function PdfFirmDetailsBlock() {
  return (
    <NonBreakableSection sectionKey="metadataBlock" debugLabel="firm-details">
      <SectionHeading>Firm details</SectionHeading>
      <MetaTable sectionKey="metadataBlock">
        <MetaRow label="Firm name" value={FIRM.name} />
        <MetaRow label="Address" value={FIRM.address} />
        <MetaRow label="Email" value={FIRM.email} />
        <MetaRow label="Contact" value={FIRM.contact} />
        <MetaRow label="LLPIN" value={FIRM.llpin} />
        <MetaRow label="Website" value={FIRM.website} />
      </MetaTable>
    </NonBreakableSection>
  );
}

export function PdfClientEngagementMeta({ bundle }: { bundle: PdfEngagementBundle }) {
  return (
    <NonBreakableSection sectionKey="metadataBlock" debugLabel="client-engagement-meta">
      <SectionHeading>Client & engagement</SectionHeading>
      <MetaTable sectionKey="metadataBlock">
        <MetaRow label="Client name" value={bundle.clientDisplayName} />
        <MetaRow label="Client ID" value={bundle.client.clientCode} />
        {bundle.client.pan ? <MetaRow label="PAN" value={bundle.client.pan} /> : null}
        <MetaRow label="Engagement ID" value={bundle.engagement.engagementCode} />
        <MetaRow label="Engagement type" value={bundle.serviceName} />
        <MetaRow label="Engagement period" value={bundle.periodLabel} />
        {!bundle.isGst ? (
          <>
            <MetaRow label="Financial year" value={bundle.financialYear} />
            <MetaRow label="Assessment year" value={bundle.engagement.assessmentYear} />
            <MetaRow label="Tax regime" value={bundle.taxRegime} />
          </>
        ) : null}
        <MetaRow
          label="Document version"
          value={String(bundle.engagement.approvedDocumentVersion ?? bundle.engagement.documentVersion)}
        />
      </MetaTable>
    </NonBreakableSection>
  );
}

export function PdfElectronicAcceptanceBlock({ bundle }: { bundle: PdfEngagementBundle }) {
  const acceptedAt = bundle.engagement.approvedAt ?? bundle.otpVerifiedAt;

  return (
    <NonBreakableSection sectionKey="clientAcceptance" debugLabel="electronic-acceptance">
      <SectionHeading sectionKey="sectionHeading">Electronic acceptance</SectionHeading>
      <MetaTable sectionKey="clientAcceptance" box>
        <MetaRow
          label="Accepted by"
          value={`Accepted electronically by ${bundle.clientDisplayName}`}
        />
        <MetaRow label="Acceptance method" value={ACCEPTANCE_METHOD} />
        <MetaRow label="Mode" value={AGREEMENT_ACCEPTANCE_MODE} />
        <MetaRow label="Acceptance date & time" value={formatPdfDateTime(acceptedAt)} />
        <MetaRow label="Masked client email" value={bundle.maskedEmail} />
        <MetaRow label="IP address" value={bundle.approvalIpAddress ?? "—"} />
        <MetaRow
          label="User agent"
          value={formatUserAgentSummary(bundle.approvalUserAgent)}
        />
        <MetaRow label="Client ID" value={bundle.client.clientCode} />
        <MetaRow label="Engagement ID" value={bundle.engagement.engagementCode} />
        <MetaRow label="Engagement type" value={bundle.serviceName} />
      </MetaTable>
    </NonBreakableSection>
  );
}

export function PdfVerificationReferenceBlock({ bundle }: { bundle: PdfEngagementBundle }) {
  const { verificationCode, verificationUrl } = buildPdfVerificationContext(bundle);

  return (
    <NonBreakableSection sectionKey="verificationBlock" debugLabel="verification-reference">
      <SectionHeading>Document verification</SectionHeading>
      <View style={{ flexDirection: "row", marginTop: 4 }} wrap={false}>
        <PdfQrPlaceholder />
        <View style={{ flex: 1 }}>
          <MetaTable sectionKey="verificationBlock">
            <MetaRow label="Verification reference ID" value={verificationCode} />
            <MetaRow label="Verification URL" value={verificationUrl} />
          </MetaTable>
          <Text style={{ fontSize: 7, color: "#5C5C5C", marginTop: 8, lineHeight: 1.4 }}>
            Confirm authenticity at the verification URL above. QR encoding is optional; use the
            reference ID if scanning is unavailable.
          </Text>
        </View>
      </View>
    </NonBreakableSection>
  );
}
