import { Document, Page, Text, View } from "@react-pdf/renderer";
import type { PdfEngagementBundle } from "@/lib/pdf/bundle";
import {
  AGREEMENT_ACCEPTANCE_MODE,
  CLIENT_ACCEPTANCE_STATUS_PENDING,
  CLIENT_ACCEPTANCE_STATUS_SIGNED,
  DIGITAL_ISSUANCE_NOTE,
  getFirmSignatureBlockLines,
} from "@/lib/agreement-execution-appendix";
import { formatPdfDateTime } from "@/lib/pdf/format";
import {
  baseStyles,
  MetaRow,
  PdfBrandedLetterhead,
  PdfFooter,
} from "@/lib/pdf/primitives";

export function AgreementPdfDocument({
  bundle,
  generatedAt,
}: {
  bundle: PdfEngagementBundle;
  generatedAt: Date;
}) {
  const letter =
    bundle.engagement.renderedEngagementLetter?.trim() ||
    "No rendered agreement text is on file for this engagement.";
  const lines = letter.split("\n");
  const acceptedAt = bundle.engagement.approvedAt;
  const signed = Boolean(acceptedAt);

  const consentEmail =
    bundle.engagement.consentEmail?.trim() || bundle.client.email?.trim() || "—";
  const firmSigLines = getFirmSignatureBlockLines();

  return (
    <Document title={`${bundle.documentTitle} — ${bundle.engagement.engagementCode}`}>
      <Page size="A4" style={baseStyles.page} wrap>
        <PdfBrandedLetterhead />
        <Text
          style={{
            fontSize: 16,
            color: "#1F4D3F",
            fontFamily: "Helvetica-Bold",
            marginTop: 2,
            marginBottom: 8,
            textAlign: "center",
          }}
        >
          {bundle.documentTitle}
        </Text>

        <Text style={baseStyles.sectionTitle}>Agreement</Text>
        <View>
          {lines.map((line, i) => (
            <Text key={i} style={baseStyles.bodyText}>
              {line || " "}
            </Text>
          ))}
        </View>

        <Text style={baseStyles.sectionTitle}>Firm signature</Text>
        <View style={{ marginBottom: 8 }}>
          {firmSigLines.map((line, i) => (
            <Text key={i} style={{ ...baseStyles.bodyText, fontSize: 9 }}>
              {line}
            </Text>
          ))}
        </View>

        <Text
          style={{
            fontSize: 8,
            color: "#5C5C5C",
            marginBottom: 10,
            lineHeight: 1.45,
          }}
        >
          {DIGITAL_ISSUANCE_NOTE}
        </Text>

        <Text style={baseStyles.sectionTitle}>Client acceptance</Text>
        <View style={baseStyles.certificateBox}>
          <MetaRow
            label="Accepted by"
            value={`Accepted electronically by ${bundle.clientDisplayName}`}
          />
          <MetaRow label="Mode" value={AGREEMENT_ACCEPTANCE_MODE} />
          <MetaRow
            label="Status"
            value={signed ? CLIENT_ACCEPTANCE_STATUS_SIGNED : CLIENT_ACCEPTANCE_STATUS_PENDING}
          />
          <MetaRow
            label="Acceptance date and time"
            value={signed && acceptedAt ? formatPdfDateTime(acceptedAt) : "—"}
          />
          <MetaRow label="Client email" value={consentEmail} />
          <MetaRow label="IP address" value={bundle.approvalIpAddress ?? "—"} />
          <MetaRow label="Engagement ID" value={bundle.engagement.engagementCode} />
        </View>

        <Text style={baseStyles.digitalWatermark} fixed>
          Digitally issued by Smarkitals Strategist LLP
        </Text>

        <PdfFooter generatedAt={generatedAt} />
      </Page>
    </Document>
  );
}
