import { Document, Page, Text } from "@react-pdf/renderer";
import type { PdfEngagementBundle } from "@/lib/pdf/bundle";
import { FIRM } from "@/lib/pdf/constants";
import { formatPdfDateTime } from "@/lib/pdf/format";
import {
  NonBreakableSection,
  PageTransitionSeparator,
  PdfPageContent,
  pdfPageStyle,
} from "@/lib/pdf/layout";
import { MetaRow, MetaTable, PdfFooter, SectionHeading } from "@/lib/pdf/primitives";
import {
  PdfClientEngagementMeta,
  PdfDocumentHeader,
  PdfElectronicAcceptanceBlock,
  PdfFirmDetailsBlock,
  PdfVerificationReferenceBlock,
} from "@/lib/pdf/shared-blocks";

export function AcknowledgementPdfDocument({
  bundle,
  generatedAt,
}: {
  bundle: PdfEngagementBundle;
  generatedAt: Date;
}) {
  const acceptedCount = bundle.declarations.filter((d) => d.accepted).length;

  return (
    <Document title={`Consent Certificate — ${bundle.engagement.engagementCode}`}>
      <Page size="A4" style={pdfPageStyle()} wrap>
        <PdfPageContent>
          <PdfDocumentHeader
            title="Consent Acknowledgement Certificate"
            subtitle="Electronic consent record"
          />

          <Text style={{ fontSize: 9, marginBottom: 14, lineHeight: 1.5 }}>
            This certificate confirms that {bundle.clientDisplayName} has provided informed digital
            {`consent for professional services rendered by ${FIRM.name}, recorded through the firm's secure consent portal.`}
          </Text>

          <PdfFirmDetailsBlock />
          <PdfClientEngagementMeta bundle={bundle} />

          <PageTransitionSeparator />

          <NonBreakableSection sectionKey="otpTable" debugLabel="ack-consent-summary">
            <SectionHeading>Consent summary</SectionHeading>
            <MetaTable sectionKey="otpTable">
              <MetaRow label="OTP verified at" value={formatPdfDateTime(bundle.otpVerifiedAt)} />
              <MetaRow
                label="Consent recorded at"
                value={formatPdfDateTime(bundle.engagement.approvedAt)}
              />
              <MetaRow
                label="Declarations"
                value={`${acceptedCount} of ${bundle.declarations.length} mandatory declarations accepted`}
              />
            </MetaTable>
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
