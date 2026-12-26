/**
 * Text typed into a money or percentage box → what it stands for.
 *
 * - `undefined`: not a number the box accepts, so the keystroke is ignored
 * - `null`: nothing entered yet ("" or a lone separator)
 *
 * A comma works like a point. There are at most 2 decimals (what the API
 * takes), so three digits after a separator can only be thousands: "1,200",
 * "1.200,50" and "1,200.50" mean what whoever typed them meant.
 */
export function parseDecimal(text: string): number | null | undefined {
  const compact = text.replace(/\s/g, "");
  const grouped =
    /^([1-9]\d{0,2}(?:([.,])\d{3})(?:\2\d{3})*)([.,]\d{0,2})?$/.exec(compact);
  if (grouped && grouped[3]?.[0] !== grouped[2]) {
    return Number(
      grouped[1].replace(/[.,]/g, "") + (grouped[3] ?? "").replace(",", ".")
    );
  }
  const normalized = compact.replace(",", ".");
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
  // An emptied box over a 0: typing next to the 0 would turn 321 into 3210
  if (draft === "" && current === 0) return "";
  return current === null ? "" : String(current);
}
