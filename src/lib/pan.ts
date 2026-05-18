/** Normalize PAN: trim, uppercase; blank → null. */
export function normalizePan(pan: string | null | undefined): string | null {
  const value = pan?.trim().toUpperCase() ?? "";
  return value.length > 0 ? value : null;
}

export const DUPLICATE_PAN_MESSAGE = "A client with this PAN already exists.";
