import type { ReactNode } from "react";
import { View } from "@react-pdf/renderer";
import { PDF_COLORS } from "@/lib/pdf/constants";
import { isDev } from "@/lib/dev-log";

/** A4 dimensions in PDF points */
export const A4_WIDTH_PT = 595.28;
export const A4_HEIGHT_PT = 841.89;

/** Consistent page margins (pt). */
export const PDF_PAGE_PADDING = {
  paddingTop: 40,
  paddingBottom: 50,
  paddingLeft: 40,
  paddingRight: 40,
} as const;

/** Space reserved above the footer so flowing content is not clipped. */
export const PDF_FOOTER_RESERVE_PT = 62;

/** Usable vertical space for `minPresenceAhead` heuristics. */
export const PDF_CONTENT_HEIGHT_PT =
  A4_HEIGHT_PT - PDF_PAGE_PADDING.paddingTop - PDF_PAGE_PADDING.paddingBottom - PDF_FOOTER_RESERVE_PT;

/** Estimated minimum heights (pt) for protected sections. */
export const SECTION_MIN_HEIGHTS = {
  firmSignature: 100,
  clientAcceptance: 280,
  verificationBlock: 200,
  otpTable: 170,
  acknowledgement: 400,
  metadataBlock: 130,
  declaration: 95,
  sectionHeading: 38,
  auditEventRow: 52,
  pageTransitionGap: 14,
} as const;

export type PdfSectionKey = keyof typeof SECTION_MIN_HEIGHTS;

/** Enable section border debugging: PDF_DEBUG_SECTIONS=1 */
export const PDF_QA_DEBUG =
  isDev && typeof process.env.PDF_DEBUG_SECTIONS === "string" && process.env.PDF_DEBUG_SECTIONS === "1";

export function getSectionMinHeight(key: PdfSectionKey): number {
  return SECTION_MIN_HEIGHTS[key];
}

/**
 * Props for a section that must not split across pages.
 * Uses `wrap={false}` plus `minPresenceAhead` to push the block to the next page when needed.
 */
export function nonBreakableSection(key: PdfSectionKey, extraMin = 0) {
  return {
    wrap: false as const,
    minPresenceAhead: getSectionMinHeight(key) + extraMin,
  };
}

/** Alias for layout helpers — minimum space required before rendering a section. */
export function ensureSectionFits(key: PdfSectionKey, extraMin = 0) {
  return nonBreakableSection(key, extraMin);
}

/** Forces the next content to begin on a new page. */
export function startNewPageIfNeeded() {
  return { break: true as const };
}

export function pdfPageStyle() {
  return {
    ...PDF_PAGE_PADDING,
    backgroundColor: PDF_COLORS.ivory,
    fontFamily: "Helvetica" as const,
    fontSize: 10,
    color: PDF_COLORS.charcoal,
    lineHeight: 1.45,
  };
}

export function pdfQaSectionStyle(label?: string) {
  if (!PDF_QA_DEBUG) return {};
  return {
    borderWidth: 0.5,
    borderColor: "#E11D48",
    borderStyle: "dashed" as const,
    padding: 4,
    ...(label ? { backgroundColor: "rgba(225, 29, 72, 0.04)" } : {}),
  };
}

export function logPdfSectionHeight(label: string, estimatedPt: number) {
  if (!PDF_QA_DEBUG) return;
  // eslint-disable-next-line no-console
  console.log(`[pdf:qa] ${label} — minPresenceAhead≈${estimatedPt}pt, contentHeight≈${PDF_CONTENT_HEIGHT_PT}pt`);
}

type NonBreakableSectionProps = {
  sectionKey: PdfSectionKey;
  children: ReactNode;
  debugLabel?: string;
  extraMin?: number;
  style?: object;
};

export function NonBreakableSection({
  sectionKey,
  children,
  debugLabel,
  extraMin = 0,
  style,
}: NonBreakableSectionProps) {
  const minH = getSectionMinHeight(sectionKey) + extraMin;
  logPdfSectionHeight(debugLabel ?? sectionKey, minH);

  return (
    <View
      {...nonBreakableSection(sectionKey, extraMin)}
      style={style ? [pdfQaSectionStyle(debugLabel), { marginTop: 10 }, style] : [pdfQaSectionStyle(debugLabel), { marginTop: 10 }]}
    >
      {children}
    </View>
  );
}

/** Visual rule before major page transitions (signature, acceptance, etc.). */
export function PageTransitionSeparator() {
  return (
    <View
      {...nonBreakableSection("pageTransitionGap")}
      style={{
        marginTop: 12,
        marginBottom: 10,
        paddingTop: 4,
        borderTopWidth: 1,
        borderTopColor: PDF_COLORS.border,
      }}
    />
  );
}

/** Forces content after this point onto a new page. */
export function PdfPageBreak() {
  return <View {...startNewPageIfNeeded()} />;
}

/** Flowing body wrapper — keeps content above the fixed footer. */
export function PdfPageContent({ children }: { children: ReactNode }) {
  return <View style={{ paddingBottom: PDF_FOOTER_RESERVE_PT }}>{children}</View>;
}

/** Split agreement letter into page-safe paragraphs. */
export function splitLetterParagraphs(letter: string): string[] {
  const trimmed = letter.trim();
  if (!trimmed) return ["No rendered agreement text is on file for this engagement."];

  const byBlank = trimmed.split(/\n\s*\n/).map((p) => p.trim()).filter(Boolean);
  if (byBlank.length > 1) return byBlank;

  return trimmed.split("\n").map((line) => line.trimEnd());
}
