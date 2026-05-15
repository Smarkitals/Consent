import { createHash, randomBytes } from "crypto";

export function generateApprovalToken(): string {
  return randomBytes(32).toString("hex");
}

export function hashApprovalToken(rawToken: string): string {
  return createHash("sha256").update(rawToken, "utf8").digest("hex");
}
