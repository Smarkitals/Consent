import {
  FIRM_ADDRESS,
  FIRM_CONTACT_NUMBER,
  FIRM_EMAIL,
  FIRM_LLPIN,
  FIRM_NAME,
} from "@/lib/firm-profile";

export const FIRM = {
  name: FIRM_NAME,
  tagline: "Income Tax & Compliance Advisory",
  /** Line below firm name on letter PDFs and agreement letterhead. */
  engagementSubsystem: "Secure Digital Engagement System",
  email: FIRM_EMAIL,
  contact: FIRM_CONTACT_NUMBER,
  address: FIRM_ADDRESS,
  llpin: FIRM_LLPIN,
  website: "www.smarkitals.in",
} as const;

/** Fixed footer line on all signed engagement PDFs. */
export const PDF_FOOTER_ISSUANCE =
  "System generated electronic engagement record issued by Smarkitals Strategist LLP.";

export const PDF_COLORS = {
  ivory: "#F8F6F2",
  charcoal: "#1E1E1E",
  forest: "#1F4D3F",
  muted: "#5C5C5C",
  border: "#E8E4DC",
} as const;

export const ACCEPTANCE_METHOD = "Email OTP Verification";
