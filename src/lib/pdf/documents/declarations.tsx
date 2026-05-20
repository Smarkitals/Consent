import { Document, Page, Text, View } from "@react-pdf/renderer";
import type { PdfEngagementBundle } from "@/lib/pdf/bundle";
import { formatPdfDateTime } from "@/lib/pdf/format";
import {
  NonBreakableSection,
  PageTransitionSeparator,
  PdfPageContent,
  pdfPageStyle,
} from "@/lib/pdf/layout";
import {
  baseStyles,
  MetaRow,
  MetaTable,
  PdfFooter,
  PdfHeader,
  SectionHeading,
} from "@/lib/pdf/primitives";

export function DeclarationsPdfDocument({
  bundle,
  generatedAt,
}: {
  bundle: PdfEngagementBundle;
  generatedAt: Date;
}) {
  return (
    <Document title={`Declarations — ${bundle.engagement.engagementCode}`}>
      <Page size="A4" style={pdfPageStyle()} wrap>
        <PdfPageContent>
          <PdfHeader subtitle="Mandatory Declaration Acceptance Record" />
          <Text style={baseStyles.docTitle}>Declaration Acceptance Record</Text>

          <NonBreakableSection sectionKey="metadataBlock" debugLabel="declarations-meta">
            <MetaTable sectionKey="metadataBlock">
              <MetaRow label="Client" value={bundle.client.name} />
              <MetaRow label="Client ID" value={bundle.client.clientCode} />
              <MetaRow label="Engagement ID" value={bundle.engagement.engagementCode} />
            </MetaTable>
          </NonBreakableSection>

          <PageTransitionSeparator />

          <SectionHeading>Declarations</SectionHeading>

          {bundle.declarations.map((d, i) => (
            <NonBreakableSection
              key={d.key}
              sectionKey="declaration"
              debugLabel={`declaration-${i + 1}`}
              extraMin={Math.min(40, Math.floor(d.text.length / 80) * 8)}
            >
              <View
                style={{
                  padding: 12,
                  borderWidth: 1,
                  borderColor: "#E8E4DC",
                  backgroundColor: "#FFFFFF",
                }}
              >
                <Text style={{ fontSize: 9, fontFamily: "Helvetica-Bold", color: "#1F4D3F" }}>
                  {i + 1}. {d.accepted ? "Accepted" : "Not accepted"}
                </Text>
                <Text style={{ fontSize: 9, marginTop: 8, lineHeight: 1.5 }}>{d.text}</Text>
                <Text style={{ fontSize: 8, color: "#5C5C5C", marginTop: 8 }}>
                  Accepted at: {formatPdfDateTime(d.acceptedAt)}
                </Text>
                <Text style={{ fontSize: 8, color: "#5C5C5C", marginTop: 4 }}>
                  IP: {d.ipAddress ?? "—"} · User agent: {(d.userAgent ?? "—").slice(0, 80)}
                </Text>
              </View>
            </NonBreakableSection>
          ))}
        </PdfPageContent>

        <PdfFooter generatedAt={generatedAt} />
      </Page>
    </Document>
  );
}
