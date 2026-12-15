/**
 * Format an integer Rupiah amount into Indonesian currency notation (e.g. "Rp 28.450.000").
 */
export function formatRupiah(
  amount: number,
  options?: { sign?: "+" | "-" }
): string {
  const absFormatted = Math.abs(Math.trunc(amount)).toLocaleString("id-ID");
  const prefix = options?.sign ? `${options.sign}Rp ` : amount < 0 ? "-Rp " : "Rp ";
  return `${prefix}${absFormatted}`;
}

/**
 * Parse a user-typed Rupiah string into a non-negative integer.
 */
export function parseRupiahInput(raw: string): number {
  const digits = raw.replace(/\D+/g, "");
  if (!digits) return 0;
  const parsed = Number.parseInt(digits, 10);
  return Number.isFinite(parsed) ? parsed : 0;
}
