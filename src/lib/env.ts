/**
 * Central environment validation. Import from server entrypoints (instrumentation, Prisma).
 * Never log or expose secret values.
 */

import { isDev } from "@/lib/dev-log";

/** Required for production deploy and `next build`. */
export const REQUIRED_ENV_KEYS = [
  "DATABASE_URL",
  "DIRECT_URL",
  "NEXT_PUBLIC_SUPABASE_URL",
  "NEXT_PUBLIC_SUPABASE_ANON_KEY",
  "SUPABASE_SERVICE_ROLE_KEY",
  "RESEND_API_KEY",
  "NEXT_PUBLIC_SITE_URL",
] as const;

export type RequiredEnvKey = (typeof REQUIRED_ENV_KEYS)[number];

const PLACEHOLDER_PATTERNS: Partial<Record<RequiredEnvKey, RegExp[]>> = {
  NEXT_PUBLIC_SUPABASE_URL: [/YOUR_PROJECT_REF/i, /example\.com/i],
  NEXT_PUBLIC_SUPABASE_ANON_KEY: [/^your-anon-key$/i, /^replace-me$/i],
  SUPABASE_SERVICE_ROLE_KEY: [/^your-service-role-key$/i, /^replace-me$/i],
  RESEND_API_KEY: [/^re_replace_me$/i, /^$/],
  DATABASE_URL: [/localhost:5432\/consent_smarkitals/i],
  DIRECT_URL: [/localhost:5432/i],
};

function envValue(key: string): string | undefined {
  const raw = process.env[key];
  if (raw == null) return undefined;
  const trimmed = raw.trim();
  return trimmed.length > 0 ? trimmed : undefined;
}

function looksLikePlaceholder(key: RequiredEnvKey, value: string): boolean {
  const patterns = PLACEHOLDER_PATTERNS[key];
  if (!patterns?.length) return false;
  return patterns.some((p) => p.test(value));
}

export type EnvValidationResult = {
  ok: boolean;
  missing: RequiredEnvKey[];
  placeholder: RequiredEnvKey[];
};

export function validateRequiredEnv(): EnvValidationResult {
  const missing: RequiredEnvKey[] = [];
  const placeholder: RequiredEnvKey[] = [];

  for (const key of REQUIRED_ENV_KEYS) {
    const value = envValue(key);
    if (!value) {
      missing.push(key);
      continue;
    }
    if (!isDev && looksLikePlaceholder(key, value)) {
      placeholder.push(key);
    }
  }

  const ok = missing.length === 0 && placeholder.length === 0;
  return { ok, missing, placeholder };
}

function formatEnvError(result: EnvValidationResult): string {
  const lines: string[] = [
    "Application environment is not configured for production.",
    "Copy .env.example to .env and set real values (never commit .env).",
  ];
  if (result.missing.length > 0) {
    lines.push("", "Missing variables:", ...result.missing.map((k) => `  - ${k}`));
  }
  if (result.placeholder.length > 0) {
    lines.push("", "Placeholder or invalid values:", ...result.placeholder.map((k) => `  - ${k}`));
  }
  return lines.join("\n");
}

/**
 * Validates required env on server startup.
 * - Production / build: throws with a clear message.
 * - Development: logs a warning and continues (degraded features may apply).
 */
export function assertRequiredEnv(): void {
  const result = validateRequiredEnv();
  if (result.ok) return;

  const message = formatEnvError(result);

  if (!isDev) {
    throw new Error(message);
  }

  console.warn(`[env] ${message.replace(/\n/g, "\n[env] ")}`);
}

export function getRequiredEnv(key: RequiredEnvKey): string {
  const value = envValue(key);
  if (!value) {
    if (!isDev) {
      throw new Error(`Missing required environment variable: ${key}`);
    }
    return "";
  }
  return value;
}
