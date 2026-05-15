import { Document, Page, Text, View } from "@react-pdf/renderer";
import type { PdfEngagementBundle } from "@/lib/pdf/bundle";
import { formatPdfDateTime } from "@/lib/pdf/format";
import { baseStyles, MetaRow, PdfFooter, PdfHeader } from "@/lib/pdf/primitives";

export function DeclarationsPdfDocument({
  bundle,
  generatedAt,
}: {
  bundle: PdfEngagementBundle;
  generatedAt: Date;
}) {
  return (
    <Document title={`Declarations — ${bundle.engagement.engagementCode}`}>
      <Page size="A4" style={baseStyles.page} wrap>
        <PdfHeader subtitle="Mandatory Declaration Acceptance Record" />
        <Text style={baseStyles.docTitle}>Declaration Acceptance Record</Text>

        <MetaRow label="Client" value={bundle.client.name} />
        <MetaRow label="Client ID" value={bundle.client.clientCode} />
        <MetaRow label="Engagement ID" value={bundle.engagement.engagementCode} />

        {bundle.declarations.map((d, i) => (
          <View
            key={d.key}
            style={{
              marginTop: 12,
              padding: 10,
              borderWidth: 1,
              borderColor: "#E8E4DC",
              backgroundColor: "#FFFFFF",
            }}
          >
            <Text style={{ fontSize: 9, fontFamily: "Helvetica-Bold", color: "#1F4D3F" }}>
              {i + 1}. {d.accepted ? "Accepted" : "Not accepted"}
            </Text>
            <Text style={{ fontSize: 9, marginTop: 6, lineHeight: 1.45 }}>{d.text}</Text>
            <Text style={{ fontSize: 8, color: "#5C5C5C", marginTop: 6 }}>
              Accepted at: {formatPdfDateTime(d.acceptedAt)}
            </Text>
            <Text style={{ fontSize: 8, color: "#5C5C5C" }}>
              IP: {d.ipAddress ?? "—"} · User agent: {(d.userAgent ?? "—").slice(0, 80)}
            </Text>
          </View>
        ))}

        <PdfFooter generatedAt={generatedAt} />
      </Page>
    </Document>
  );
}
