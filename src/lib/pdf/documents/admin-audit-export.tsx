import { Document, Page, Text, View } from "@react-pdf/renderer";
import type { AuditExportRow } from "@/lib/audit-export";
import { formatPdfDateTime } from "@/lib/pdf/format";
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
      <Page size="A4" style={baseStyles.page} wrap>
        <PdfHeader subtitle="Company-wide audit export" />
        <Text style={baseStyles.docTitle}>Audit Trail</Text>
        <Text style={{ fontSize: 9, color: "#5C5C5C", marginBottom: 12 }}>
          {rows.length} events · generated {formatPdfDateTime(generatedAt)}
        </Text>

        {rows.map((r, i) => (
          <View
            key={i}
            style={{
              marginBottom: 10,
              paddingBottom: 8,
              borderBottomWidth: 1,
              borderBottomColor: "#E8E4DC",
            }}
          >
            <Text style={{ fontSize: 8, color: "#5C5C5C" }}>{formatPdfDateTime(r.createdAt)}</Text>
            <Text style={{ fontSize: 9, fontFamily: "Helvetica-Bold", marginTop: 2 }}>
              {r.actionLabel || r.action}
            </Text>
            <Text style={{ fontSize: 8, marginTop: 2 }}>
              Client: {r.clientId || "—"} · Engagement: {r.engagementId || "—"}
            </Text>
            <Text style={{ fontSize: 8, marginTop: 1 }}>By: {r.performedBy}</Text>
            {r.ipAddress ? (
              <Text style={{ fontSize: 8, color: "#5C5C5C", marginTop: 1 }}>IP: {r.ipAddress}</Text>
            ) : null}
            {r.userAgent ? (
              <Text style={{ fontSize: 7, color: "#5C5C5C", marginTop: 1 }}>{r.userAgent}</Text>
            ) : null}
            {r.details ? (
              <Text style={{ fontSize: 8, marginTop: 3 }}>{r.details.slice(0, 500)}</Text>
            ) : null}
          </View>
        ))}

        <PdfFooter generatedAt={generatedAt} />
      </Page>
    </Document>
  );
}
