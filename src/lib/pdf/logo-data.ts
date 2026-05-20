import { readFileSync } from "fs";
import { join } from "path";

let memo: string | null | undefined;

/**
 * Base64 data URI of `public/logo.png` for @react-pdf/renderer (works locally and on Vercel).
 * Returns null if the file is missing.
 */
export function getPdfLogoDataUri(): string | null {
  if (memo !== undefined) return memo;
  try {
    const buf = readFileSync(join(process.cwd(), "public", "logo.png"));
    memo = `data:image/png;base64,${buf.toString("base64")}`;
  } catch {
    memo = null;
  }
  return memo;
}
