/** Mask phone for consent UI (last 4 visible when possible). */
export function maskPhone(phone: string | null | undefined): string {
  if (!phone?.trim()) return "On file with Smarkitals Strategist LLP";
  const digits = phone.replace(/\D/g, "");
  if (digits.length < 4) return "•••• ••••";
  const last = digits.slice(-4);
  return `•••• •••• ${last}`;
}
