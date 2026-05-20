import { Document, Page, Text, View } from "@react-pdf/renderer";
import type { PdfEngagementBundle } from "@/lib/pdf/bundle";
import {
  DIGITAL_ISSUANCE_NOTE,
  getFirmSignatureBlockLines,
} from "@/lib/agreement-execution-appendix";
import {
  NonBreakableSection,
  PageTransitionSeparator,
  PdfPageContent,
  splitLetterParagraphs,
  pdfPageStyle,
} from "@/lib/pdf/layout";
import {
  baseStyles,
  PdfFooter,
  SectionHeading,
} from "@/lib/pdf/primitives";
import {
  PdfDocumentHeader,
  PdfElectronicAcceptanceBlock,
  PdfVerificationReferenceBlock,
} from "@/lib/pdf/shared-blocks";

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
  const paragraphs = splitLetterParagraphs(letter);
  const firmSigLines = getFirmSignatureBlockLines();

  return (
    <Document title={`${bundle.documentTitle} — ${bundle.engagement.engagementCode}`}>
      <Page size="A4" style={pdfPageStyle()} wrap>
        <PdfPageContent>
          <PdfDocumentHeader title={bundle.documentTitle} subtitle="Signed engagement agreement" />

          <SectionHeading>Agreement</SectionHeading>
          <View>
            {paragraphs.map((paragraph, i) => (
              <View key={i} style={{ marginBottom: 8 }} wrap>
                <Text style={baseStyles.bodyText}>{paragraph}</Text>
              </View>
            ))}
          </View>

          <PageTransitionSeparator />

          <NonBreakableSection sectionKey="firmSignature" debugLabel="firm-signature">
            <SectionHeading sectionKey="sectionHeading">Firm signature</SectionHeading>
            <View style={{ marginBottom: 10 }}>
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
                marginBottom: 4,
                lineHeight: 1.45,
              }}
            >
              {DIGITAL_ISSUANCE_NOTE}
            </Text>
          </NonBreakableSection>

          <PageTransitionSeparator />

          <PdfElectronicAcceptanceBlock bundle={bundle} />

          <PageTransitionSeparator />

          <PdfVerificationReferenceBlock bundle={bundle} />
        </PdfPageContent>

        <PdfFooter generatedAt={generatedAt} />
      </Page>
    </Document>
  );
}
