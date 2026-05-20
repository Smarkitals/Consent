import { Document, Page, Text, View } from "@react-pdf/renderer";
import type { PdfEngagementBundle } from "@/lib/pdf/bundle";
import { FIRM } from "@/lib/pdf/constants";
import { formatPdfDateTime } from "@/lib/pdf/format";
import {
  baseStyles,
  MetaRow,
  PdfBrandedLetterhead,
  PdfFooter,
} from "@/lib/pdf/primitives";

export function AcknowledgementPdfDocument({
  bundle,
  generatedAt,
}: {
  bundle: PdfEngagementBundle;
  generatedAt: Date;
}) {
  const acceptedCount = bundle.declarations.filter((d) => d.accepted).length;
  const verificationCode =
    bundle.engagement.publicVerificationCode ??
    bundle.engagement.approvalCertificateData?.verificationCode ??
    "—";

  return (
    <Document title={`Consent Certificate — ${bundle.engagement.engagementCode}`}>
      <Page size="A4" style={baseStyles.page}>
        <PdfBrandedLetterhead />
        <Text style={{ ...baseStyles.docTitle, marginTop: 4, textAlign: "center" }}>
          Consent Acknowledgement Certificate
        </Text>

        <Text style={{ fontSize: 9, marginBottom: 12, lineHeight: 1.5 }}>
          This certificate confirms that {bundle.client.name} has provided informed digital consent for
          {`professional services rendered by ${FIRM.name}, recorded through the firm's secure consent portal.`}
        </Text>

        <Text style={baseStyles.sectionTitle}>Firm</Text>
        <MetaRow label="Firm name" value={FIRM.name} />
        <MetaRow label="Contact" value={FIRM.email} />

        <Text style={baseStyles.sectionTitle}>Client & engagement</Text>
        <MetaRow label="Client name" value={bundle.client.name} />
        <MetaRow label="Client ID" value={bundle.client.clientCode} />
        <MetaRow label="Engagement ID" value={bundle.engagement.engagementCode} />
        <MetaRow label="Service" value={bundle.serviceName} />
        <MetaRow label="Engagement period" value={bundle.periodLabel} />
        {!bundle.isGst ? (
          <>
            <MetaRow label="Financial year" value={bundle.financialYear} />
            <MetaRow label="Assessment year" value={bundle.engagement.assessmentYear} />
            <MetaRow label="Tax regime" value={bundle.taxRegime} />
          </>
        ) : null}

        <Text style={baseStyles.sectionTitle}>Consent verification</Text>
        <MetaRow label="OTP verified at" value={formatPdfDateTime(bundle.otpVerifiedAt)} />
        <MetaRow label="Consent recorded at" value={formatPdfDateTime(bundle.engagement.approvedAt)} />
        <MetaRow label="Verification code" value={verificationCode} />
        <MetaRow
          label="Declarations"
          value={`${acceptedCount} of ${bundle.declarations.length} mandatory declarations accepted`}
        />

        <View style={{ marginTop: 16, padding: 12, borderWidth: 1, borderColor: "#1F4D3F" }}>
          <Text style={{ fontSize: 8, textAlign: "center", color: "#1F4D3F" }}>
            Unique reference: {verificationCode}
          </Text>
        </View>

        <PdfFooter generatedAt={generatedAt} />
      </Page>
    </Document>
  );
}
