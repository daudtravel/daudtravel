/**
 * Text typed into a money or percentage box → what it stands for.
 *
 * - `undefined`: not a number the box accepts, so the keystroke is ignored
 * - `null`: nothing entered yet ("" or a lone separator)
 *
 * A comma works like a point. At most 2 decimals, which is what the API
 * takes; this also stops "1,200" from silently becoming 1.2.
 */
export function parseDecimal(text: string): number | null | undefined {
  const normalized = text.replace(/\s/g, "").replace(",", ".");
  if (!/^\d*\.?\d{0,2}$/.test(normalized)) return undefined;
  if (normalized === "" || normalized === ".") return null;
  return Number(normalized);
}

/**
 * What the box shows: the text as typed while it still stands for the current
 * value ("12." or "12.50"), otherwise the value itself (changed from outside).
 */
export function decimalText(
  draft: string | null,
  value: number | null | undefined
): string {
  const current = value ?? null;
  if (draft !== null && parseDecimal(draft) === current) return draft;
  return current === null ? "" : String(current);
}
