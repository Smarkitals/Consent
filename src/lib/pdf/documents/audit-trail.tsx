import { Document, Page, Text, View } from "@react-pdf/renderer";
import type { PdfEngagementBundle } from "@/lib/pdf/bundle";
import { labelAuditAction } from "@/lib/pdf/audit-labels";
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

export function AuditTrailPdfDocument({
  bundle,
  generatedAt,
}: {
  bundle: PdfEngagementBundle;
  generatedAt: Date;
}) {
  const events = [
    {
      createdAt: bundle.engagement.createdAt,
      label: "Engagement created",
      ip: null as string | null,
      ua: null as string | null,
      actor: null as string | null,
    },
    ...bundle.auditLogs.map((l) => ({
      createdAt: l.createdAt,
      label: labelAuditAction(l.action),
      ip: l.ipAddress,
      ua: l.userAgent,
      actor: l.actorEmail,
    })),
  ].sort((a, b) => a.createdAt.getTime() - b.createdAt.getTime());

  return (
    <Document title={`Audit Trail — ${bundle.engagement.engagementCode}`}>
      <Page size="A4" style={pdfPageStyle()} wrap>
        <PdfPageContent>
          <PdfDocumentHeader title="Audit Trail" subtitle="Engagement activity timeline" />

          <PdfFirmDetailsBlock />
          <PdfClientEngagementMeta bundle={bundle} />

          <PageTransitionSeparator />

          <Text style={baseStyles.sectionTitle}>Chronological events</Text>

          {events.map((e, i) => (
            <NonBreakableSection
              key={i}
              sectionKey="auditEventRow"
              debugLabel={`audit-event-${i}`}
            >
              <View
                style={{
                  flexDirection: "row",
                  marginBottom: 8,
                  paddingBottom: 8,
                  paddingTop: 4,
                  borderBottomWidth: 1,
                  borderBottomColor: "#E8E4DC",
                }}
              >
                <Text style={{ width: 115, fontSize: 8, color: "#5C5C5C" }}>
                  {formatPdfDateTime(e.createdAt)}
                </Text>
                <View style={{ flex: 1 }}>
                  <Text style={{ fontSize: 9, fontFamily: "Helvetica-Bold" }}>{e.label}</Text>
                  {e.actor ? (
                    <Text style={{ fontSize: 8, color: "#5C5C5C", marginTop: 3 }}>Staff: {e.actor}</Text>
                  ) : null}
                  {e.ip ? (
                    <Text style={{ fontSize: 8, color: "#5C5C5C", marginTop: 2 }}>IP: {e.ip}</Text>
                  ) : null}
                  {e.ua ? (
                    <Text style={{ fontSize: 8, color: "#5C5C5C", marginTop: 2 }}>
                      User agent: {formatUserAgentSummary(e.ua)}
                    </Text>
                  ) : null}
                </View>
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
