import { Document, Page, Text, View } from "@react-pdf/renderer";
import type { AuditExportRow } from "@/lib/audit-export";
import { formatPdfDateTime } from "@/lib/pdf/format";
import {
  NonBreakableSection,
  PdfPageContent,
  pdfPageStyle,
} from "@/lib/pdf/layout";
import { baseStyles, PdfFooter, PdfHeader } from "@/lib/pdf/primitives";

export function AdminAuditExportPdfDocument({
  rows,
  generatedAt,
}: {
  rows: AuditExportRow[];
  generatedAt: Date;
}) {
  return (
    <Document title="Consent Audit Trail Export">
      <Page size="A4" style={pdfPageStyle()} wrap>
        <PdfPageContent>
          <PdfHeader subtitle="Company-wide audit export" />
          <Text style={baseStyles.docTitle}>Audit Trail</Text>
          <Text style={{ fontSize: 9, color: "#5C5C5C", marginBottom: 14 }}>
            {rows.length} events · generated {formatPdfDateTime(generatedAt)}
          </Text>

          {rows.map((r, i) => (
            <NonBreakableSection
              key={i}
              sectionKey="auditEventRow"
              debugLabel={`export-row-${i}`}
            >
              <View
                style={{
                  marginBottom: 10,
                  paddingBottom: 8,
                  paddingTop: 4,
                  borderBottomWidth: 1,
                  borderBottomColor: "#E8E4DC",
                }}
              >
                <Text style={{ fontSize: 8, color: "#5C5C5C" }}>{formatPdfDateTime(r.createdAt)}</Text>
                <Text style={{ fontSize: 9, fontFamily: "Helvetica-Bold", marginTop: 3 }}>
                  {r.eventLabel || r.eventType}
                </Text>
                <Text style={{ fontSize: 8, marginTop: 3 }}>
                  Client: {r.clientCode || r.clientId || "—"} · Engagement:{" "}
                  {r.engagementCode || r.engagementId || "—"}
                </Text>
                <Text style={{ fontSize: 8, marginTop: 2 }}>
                  By: {r.performedBy}
                  {r.performedByEmail ? ` (${r.performedByEmail})` : ""}
                </Text>
                {r.ipAddress ? (
                  <Text style={{ fontSize: 8, color: "#5C5C5C", marginTop: 2 }}>IP: {r.ipAddress}</Text>
                ) : null}
                {r.userAgent ? (
                  <Text style={{ fontSize: 7, color: "#5C5C5C", marginTop: 2 }}>{r.userAgent}</Text>
                ) : null}
                {r.metadata ? (
                  <Text style={{ fontSize: 8, marginTop: 4, lineHeight: 1.4 }}>{r.metadata.slice(0, 500)}</Text>
                ) : null}
              </View>
            </NonBreakableSection>
          ))}
        </PdfPageContent>

        <PdfFooter generatedAt={generatedAt} />
      </Page>
    </Document>
  );
}
