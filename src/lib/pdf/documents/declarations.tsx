import { Document, Page, Text, View } from "@react-pdf/renderer";
import type { PdfEngagementBundle } from "@/lib/pdf/bundle";
import { formatPdfDateTime, formatUserAgentSummary } from "@/lib/pdf/format";
import {
  NonBreakableSection,
  PageTransitionSeparator,
  PdfPageContent,
  pdfPageStyle,
} from "@/lib/pdf/layout";
import { baseStyles, PdfFooter } from "@/lib/pdf/primitives";
import {
  PdfClientEngagementMeta,
  PdfDocumentHeader,
  PdfFirmDetailsBlock,
  PdfVerificationReferenceBlock,
} from "@/lib/pdf/shared-blocks";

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
          <PdfDocumentHeader
            title="Declaration Acceptance Record"
            subtitle="Mandatory declarations — OTP consent"
          />

          <PdfFirmDetailsBlock />
          <PdfClientEngagementMeta bundle={bundle} />

          <PageTransitionSeparator />

          <Text style={baseStyles.sectionTitle}>Declarations</Text>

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
                  IP: {d.ipAddress ?? "—"}
                </Text>
                <Text style={{ fontSize: 8, color: "#5C5C5C", marginTop: 2 }}>
                  User agent: {formatUserAgentSummary(d.userAgent)}
                </Text>
              </View>
            </NonBreakableSection>
          ))}

          <PageTransitionSeparator />

          <PdfVerificationReferenceBlock bundle={bundle} />
        </PdfPageContent>

        <PdfFooter generatedAt={generatedAt} />
      </Page>
    </Document>
  );
}
