import { Document, Page, Text, View } from "@react-pdf/renderer";
import type { PdfEngagementBundle } from "@/lib/pdf/bundle";
import { labelAuditAction } from "@/lib/pdf/audit-labels";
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
      actor: null as string | null,
    },
    ...bundle.auditLogs.map((l) => ({
      createdAt: l.createdAt,
      label: labelAuditAction(l.action),
      ip: l.ipAddress,
      actor: l.actorEmail,
    })),
  ].sort((a, b) => a.createdAt.getTime() - b.createdAt.getTime());

  return (
    <Document title={`Audit Trail — ${bundle.engagement.engagementCode}`}>
      <Page size="A4" style={pdfPageStyle()} wrap>
        <PdfPageContent>
          <PdfHeader subtitle="Engagement Audit Timeline" />
          <Text style={baseStyles.docTitle}>Audit Trail</Text>

          <NonBreakableSection sectionKey="metadataBlock" debugLabel="audit-meta">
            <MetaTable sectionKey="metadataBlock">
              <MetaRow label="Client" value={bundle.client.name} />
              <MetaRow label="Engagement ID" value={bundle.engagement.engagementCode} />
            </MetaTable>
          </NonBreakableSection>

          <PageTransitionSeparator />

          <SectionHeading>Chronological events</SectionHeading>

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
                </View>
              </View>
            </NonBreakableSection>
          ))}
        </PdfPageContent>

        <PdfFooter generatedAt={generatedAt} />
      </Page>
    </Document>
  );
}
