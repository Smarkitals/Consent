import { z } from "zod";

const emailSchema = z.string().trim().email("Enter a valid email address.");

export function validateEngagementEmail(email: string | null | undefined): string | null {
  const parsed = emailSchema.safeParse(email ?? "");
  if (!parsed.success) {
    return parsed.error.issues[0]?.message ?? "Valid email is required.";
  }
  return null;
}

export function normalizeEngagementEmail(email: string): string {
  return email.trim().toLowerCase();
}
