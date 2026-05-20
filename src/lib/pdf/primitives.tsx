import { Text, View, StyleSheet, Image } from "@react-pdf/renderer";
import type { ReactNode } from "react";
import { FIRM, PDF_COLORS } from "@/lib/pdf/constants";
import {
  PDF_PAGE_PADDING,
  PDF_QA_DEBUG,
  ensureSectionFits,
  pdfQaSectionStyle,
  logPdfSectionHeight,
  type PdfSectionKey,
} from "@/lib/pdf/layout";
import { formatPdfDateTime } from "@/lib/pdf/format";
import { getPdfLogoDataUri } from "@/lib/pdf/logo-data";

export const baseStyles = StyleSheet.create({
  page: {
    ...PDF_PAGE_PADDING,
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
    marginTop: 16,
    marginBottom: 10,
  },
  sectionTitle: {
    fontSize: 11,
    color: PDF_COLORS.forest,
    fontFamily: "Helvetica-Bold",
    marginTop: 16,
    marginBottom: 8,
    borderBottomWidth: 1,
    borderBottomColor: PDF_COLORS.border,
    paddingBottom: 5,
  },
  metaRow: {
    flexDirection: "row",
    marginBottom: 6,
    paddingVertical: 2,
  },
  metaLabel: {
    width: 130,
    color: PDF_COLORS.muted,
    fontSize: 9,
  },
  metaValue: {
    flex: 1,
    fontSize: 9,
    lineHeight: 1.4,
  },
  bodyText: {
    fontSize: 9,
    marginBottom: 6,
    lineHeight: 1.5,
  },
  footer: {
    position: "absolute",
    bottom: 14,
    left: PDF_PAGE_PADDING.paddingLeft,
    right: PDF_PAGE_PADDING.paddingRight,
    fontSize: 7,
    color: PDF_COLORS.muted,
    borderTopWidth: 1,
    borderTopColor: PDF_COLORS.border,
    paddingTop: 8,
    textAlign: "center",
    lineHeight: 1.35,
  },
  certificateBox: {
    marginTop: 6,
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

export function PdfBrandedLetterhead({ documentSubtitle }: { documentSubtitle?: string }) {
  const uri = getPdfLogoDataUri();

  return (
    <View style={{ alignItems: "center", width: "100%", marginBottom: 4 }} wrap={false}>
      {uri ? (
        // eslint-disable-next-line jsx-a11y/alt-text -- react-pdf/Image
        <Image
          src={uri}
          style={{
            width: 180,
            maxHeight: 72,
            marginBottom: 14,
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
          marginBottom: 12,
        }}
      />
    </View>
  );
}

export function PdfFooter({ generatedAt }: { generatedAt: Date }) {
  return (
    <Text style={baseStyles.footer} fixed>
      Digitally issued by {FIRM.name}
      {"\n"}
      {FIRM.name} · Generated {formatPdfDateTime(generatedAt)} · {FIRM.email}
    </Text>
  );
}

export function MetaRow({ label, value }: { label: string; value: string }) {
  return (
    <View style={baseStyles.metaRow} wrap={false}>
      <Text style={baseStyles.metaLabel}>{label}</Text>
      <Text style={baseStyles.metaValue}>{value}</Text>
    </View>
  );
}

/**
 * Section heading kept with the following block (orphan protection).
 */
export function SectionHeading({
  children,
  sectionKey = "sectionHeading",
}: {
  children: ReactNode;
  sectionKey?: PdfSectionKey;
}) {
  logPdfSectionHeight(`heading:${String(children)}`, ensureSectionFits(sectionKey).minPresenceAhead);

  return (
    <View {...ensureSectionFits(sectionKey)} style={pdfQaSectionStyle(PDF_QA_DEBUG ? `heading-${children}` : undefined)}>
      <Text style={baseStyles.sectionTitle}>{children}</Text>
    </View>
  );
}

/** Metadata / acceptance rows rendered as one non-breaking table. */
export function MetaTable({
  children,
  sectionKey = "metadataBlock",
  box = false,
}: {
  children: ReactNode;
  sectionKey?: PdfSectionKey;
  box?: boolean;
}) {
  return (
    <View
      {...ensureSectionFits(sectionKey)}
      style={[box ? baseStyles.certificateBox : { marginTop: 4 }, pdfQaSectionStyle(sectionKey)]}
      wrap={false}
    >
      {children}
    </View>
  );
}
