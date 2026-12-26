const DAY_MS = 86_400_000;

const dayNumber = (value: string | null | undefined): number | null => {
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(value ?? "");
  if (!match) return null;
  const [, year, month, day] = match.map(Number);
  // UTC, so a daylight saving change never adds or removes a day
  return Date.UTC(year, month - 1, day) / DAY_MS;
};

/**
 * 1–8 January is 7 nights and 8 days. Null while a date is missing or the
 * end is before the start.
 */
export function stayLength(
  start: string | null | undefined,
  end: string | null | undefined
): { nights: number; days: number } | null {
  const from = dayNumber(start);
  const to = dayNumber(end);
  if (from === null || to === null || to < from) return null;
  return { nights: to - from, days: to - from + 1 };
}
