/**
 * Firm execution + client acceptance blocks appended to agreement body at render/PDF time.
 * Not stored in the database — single source of truth with firm profile.
 */

import {
  AUTHORIZED_SIGNATORY_DESIGNATION,
  AUTHORIZED_SIGNATORY_NAME,
  FIRM_NAME,
} from "@/lib/firm-profile";

export const AGREEMENT_ACCEPTANCE_MODE = "Email OTP Verification";

export const SIGNATORY_ROLE_LABEL = "Authorised Signatory";

export const DIGITAL_ISSUANCE_NOTE = `This document has been digitally issued by ${FIRM_NAME} through its consent portal and does not require a physical signature from the Firm unless specifically requested.`;

export const CLIENT_ACCEPTANCE_STATUS_PENDING = "Pending client acceptance";
export const CLIENT_ACCEPTANCE_STATUS_SIGNED = "Electronically accepted";

export function getFirmSignatureBlockLines(): string[] {
  return [
    `For ${FIRM_NAME}`,
    AUTHORIZED_SIGNATORY_NAME,
    AUTHORIZED_SIGNATORY_DESIGNATION,
    SIGNATORY_ROLE_LABEL,
  ];
}

export function formatAcceptanceDateTime(isoOrDate: Date | string): string {
  const d = typeof isoOrDate === "string" ? new Date(isoOrDate) : isoOrDate;
  return d.toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" });
}

export type ElectronicAcceptanceInput = {
  acceptedAt: Date | string;
  ipAddress: string | null;
  clientEmail: string | null;
};

export function buildAgreementExecutionAppendixPlain(input: {
  displayClientName: string;
  engagementCode: string;
  electronicAcceptance: ElectronicAcceptanceInput | null;
}): string {
  const lines: string[] = [
    "",
    "────────────────────────────────────────",
    "FIRM SIGNATURE",
    "",
    ...getFirmSignatureBlockLines(),
    "",
    DIGITAL_ISSUANCE_NOTE,
    "",
    "CLIENT ACCEPTANCE",
    "",
    `Accepted electronically by ${input.displayClientName.trim() || "—"}`,
    `Mode: ${AGREEMENT_ACCEPTANCE_MODE}`,
  ];

  if (input.electronicAcceptance) {
    lines.push(`Status: ${CLIENT_ACCEPTANCE_STATUS_SIGNED}`);
    lines.push(
      `Acceptance date and time: ${formatAcceptanceDateTime(input.electronicAcceptance.acceptedAt)}`
    );
    lines.push(`Client email: ${input.electronicAcceptance.clientEmail?.trim() || "—"}`);
    lines.push(`IP address: ${input.electronicAcceptance.ipAddress?.trim() || "—"}`);
  } else {
    lines.push(`Status: ${CLIENT_ACCEPTANCE_STATUS_PENDING}`);
    lines.push("Acceptance date: Pending client OTP acceptance");
    lines.push("Client email: —");
    lines.push("IP address: —");
  }

  lines.push(`Engagement ID: ${input.engagementCode}`);

  return lines.join("\n");
}

export function parseApprovalCertificateIp(raw: unknown): string | null {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return null;
  const ip = (raw as Record<string, unknown>).approvalIpAddress;
  return typeof ip === "string" ? ip : null;
}
