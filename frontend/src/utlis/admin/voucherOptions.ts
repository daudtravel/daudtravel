/**
 * What the office may add to a client's voucher. Costs, profit and commissions
 * are not options on purpose: they must never be on it.
 */
export const VOUCHER_OPTIONS = [
  "enteredBy",
  "fxRate",
  "referrer",
  "notes",
  "lineNotes",
] as const;
export type VoucherOption = (typeof VOUCHER_OPTIONS)[number];
export type VoucherOptions = Record<VoucherOption, boolean>;

export const VOUCHER_OPTIONS_KEY = "admin.voucherOptions";

/** Reads a stored choice. Anything not clearly switched on stays off. */
export function parseVoucherOptions(stored: string | null): VoucherOptions {
  let saved: unknown = null;
  try {
    saved = stored ? JSON.parse(stored) : null;
  } catch {
    // Not ours or damaged: everything off
  }
  const values = (
    saved && typeof saved === "object" ? saved : {}
  ) as Partial<Record<string, unknown>>;
  return Object.fromEntries(
    VOUCHER_OPTIONS.map((option) => [option, values[option] === true])
  ) as VoucherOptions;
}
