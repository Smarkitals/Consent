import { Document, Page, Text, View } from "@react-pdf/renderer";
import type { PdfEngagementBundle } from "@/lib/pdf/bundle";
import { ACCEPTANCE_METHOD } from "@/lib/pdf/constants";
import { formatPdfDateTime } from "@/lib/pdf/format";
import { baseStyles, MetaRow, PdfFooter, PdfHeader } from "@/lib/pdf/primitives";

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

  return (
    <Document title={`Signed Agreement — ${bundle.engagement.engagementCode}`}>
      <Page size="A4" style={baseStyles.page} wrap>
        <PdfHeader subtitle="Signed Engagement Agreement" />
        <Text style={baseStyles.docTitle}>Signed Engagement Agreement</Text>

        <View style={baseStyles.certificateBox}>
          <MetaRow label="Client name" value={bundle.client.name} />
          <MetaRow label="Client ID" value={bundle.client.clientCode} />
          <MetaRow label="Engagement ID" value={bundle.engagement.engagementCode} />
          <MetaRow label="Accepted at" value={formatPdfDateTime(acceptedAt)} />
          <MetaRow label="Acceptance method" value={ACCEPTANCE_METHOD} />
          <MetaRow label="Client email" value={bundle.maskedEmail} />
          <MetaRow label="IP address" value={bundle.approvalIpAddress ?? "—"} />
        </View>

        <Text style={{ fontSize: 8, color: "#5C5C5C", marginTop: 10, marginBottom: 8 }}>
          Digital acceptance note: The client verified identity using a one-time password sent to the
          registered email address. This record is immutably stored with the engagement consent audit trail.
        </Text>

        <Text style={baseStyles.sectionTitle}>Agreement text (version {bundle.engagement.approvedDocumentVersion ?? bundle.engagement.documentVersion})</Text>
        <View>
          {lines.map((line, i) => (
            <Text key={i} style={baseStyles.bodyText}>
              {line || " "}
            </Text>
          ))}
        </View>

        <PdfFooter generatedAt={generatedAt} />
      </Page>
    </Document>
  );
}
