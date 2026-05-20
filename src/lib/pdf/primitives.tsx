import { Text, View, StyleSheet, Image } from "@react-pdf/renderer";
import { FIRM, PDF_COLORS } from "@/lib/pdf/constants";
import { formatPdfDateTime } from "@/lib/pdf/format";
import { getPdfLogoDataUri } from "@/lib/pdf/logo-data";

export const baseStyles = StyleSheet.create({
  page: {
    paddingTop: 48,
    paddingBottom: 56,
    paddingHorizontal: 48,
    backgroundColor: PDF_COLORS.ivory,
    fontFamily: "Helvetica",
    fontSize: 10,
    color: PDF_COLORS.charcoal,
    lineHeight: 1.45,
  },
  firmName: {
    fontSize: 13,
    color: PDF_COLORS.forest,
    fontFamily: "Helvetica-Bold",
  },
  firmTagline: {
    fontSize: 8,
    color: PDF_COLORS.muted,
    marginTop: 2,
  },
  docTitle: {
    fontSize: 16,
    color: PDF_COLORS.forest,
    fontFamily: "Helvetica-Bold",
    marginTop: 20,
    marginBottom: 8,
  },
  sectionTitle: {
    fontSize: 11,
    color: PDF_COLORS.forest,
    fontFamily: "Helvetica-Bold",
    marginTop: 14,
    marginBottom: 6,
    borderBottomWidth: 1,
    borderBottomColor: PDF_COLORS.border,
    paddingBottom: 4,
  },
  metaRow: {
    flexDirection: "row",
    marginBottom: 4,
  },
  metaLabel: {
    width: 130,
    color: PDF_COLORS.muted,
    fontSize: 9,
  },
  metaValue: {
    flex: 1,
    fontSize: 9,
  },
  bodyText: {
    fontSize: 9,
    marginBottom: 4,
  },
  footer: {
    position: "absolute",
    bottom: 28,
    left: 48,
    right: 48,
    fontSize: 7,
    color: PDF_COLORS.muted,
    borderTopWidth: 1,
    borderTopColor: PDF_COLORS.border,
    paddingTop: 8,
    textAlign: "center",
  },
  /** Subtle agreement watermark above footer */
  digitalWatermark: {
    position: "absolute",
    bottom: 44,
    left: 48,
    right: 48,
    fontSize: 7,
    color: "#B8B4A8",
    textAlign: "center",
  },
  certificateBox: {
    marginTop: 12,
    padding: 14,
    borderWidth: 1,
    borderColor: PDF_COLORS.forest,
    backgroundColor: "#FFFFFF",
  },
});

export function PdfHeader({ subtitle }: { subtitle?: string }) {
  return (
    <View>
      <Text style={baseStyles.firmName}>{FIRM.name}</Text>
      <Text style={baseStyles.firmTagline}>{FIRM.tagline}</Text>
      {subtitle ? (
        <Text style={{ fontSize: 8, color: PDF_COLORS.muted, marginTop: 4 }}>{subtitle}</Text>
      ) : null}
    </View>
  );
}

/** Centered logo, firm name, subsystem line, and optional document subtitle — for agreement & certificate PDFs. */
export function PdfBrandedLetterhead({ documentSubtitle }: { documentSubtitle?: string }) {
  const uri = getPdfLogoDataUri();

  return (
    <View style={{ alignItems: "center", width: "100%", marginBottom: 2 }}>
      {uri ? (
        // PDF output; @react-pdf Image has no alt prop (not HTML img).
        // eslint-disable-next-line jsx-a11y/alt-text -- react-pdf/Image
        <Image
          src={uri}
          style={{
            width: 180,
            maxHeight: 72,
            marginBottom: 16,
            objectFit: "contain",
          }}
        />
      ) : null}
      <Text
        style={{
          fontSize: 11,
          fontFamily: "Helvetica-Bold",
          color: PDF_COLORS.forest,
          textAlign: "center",
          marginBottom: 3,
        }}
      >
        {FIRM.name}
      </Text>
      <Text
        style={{
          fontSize: 8,
          color: PDF_COLORS.muted,
          textAlign: "center",
          marginBottom: documentSubtitle ? 6 : 8,
        }}
      >
        {FIRM.engagementSubsystem}
      </Text>
      {documentSubtitle ? (
        <Text
          style={{
            fontSize: 8,
            color: PDF_COLORS.muted,
            textAlign: "center",
            marginBottom: 8,
          }}
        >
          {documentSubtitle}
        </Text>
      ) : null}
      <View
        style={{
          width: "42%",
          borderBottomWidth: 1,
          borderBottomColor: PDF_COLORS.border,
          marginBottom: 14,
        }}
      />
    </View>
  );
}

export function PdfFooter({ generatedAt }: { generatedAt: Date }) {
  return (
    <Text style={baseStyles.footer} fixed>
      {FIRM.name} · Generated {formatPdfDateTime(generatedAt)} · {FIRM.email}
    </Text>
  );
}

export function MetaRow({ label, value }: { label: string; value: string }) {
  return (
    <View style={baseStyles.metaRow}>
      <Text style={baseStyles.metaLabel}>{label}</Text>
      <Text style={baseStyles.metaValue}>{value}</Text>
    </View>
  );
}
