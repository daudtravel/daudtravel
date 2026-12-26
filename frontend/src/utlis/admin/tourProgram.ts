interface TourText {
  description?: string | null;
  startLocation?: string | null;
  locations?: string[] | null;
}

/** Longest programme the API accepts. */
export const PROGRAM_MAX_LENGTH = 10000;

/** A tour description (the editor's JSON, or older plain text) as plain text. */
export function plainDescription(value: string | null | undefined): string {
  if (!value) return "";
  let lines: string[];
  try {
    const { blocks } = JSON.parse(value) as {
      blocks: { text: string; type?: string }[];
    };
    lines = blocks.map(({ text, type }) =>
      type?.endsWith("list-item") && text.trim() ? `• ${text}` : text
    );
  } catch {
    lines = value.split("\n");
  }
  return lines
    .map((line) => line.trimEnd())
    .join("\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

/** What a booking copies from its tour: the places in order, then the text. */
export function tourProgram(tour: TourText | null | undefined): string {
  if (!tour) return "";
  const places = [tour.startLocation, ...(tour.locations ?? [])]
    .map((place) => place?.trim())
    .filter((place): place is string => !!place)
    // The list often starts with the starting point again
    .filter((place, index, all) => index === 0 || place !== all[index - 1]);
  return [places.join(" – "), plainDescription(tour.description)]
    .filter(Boolean)
    .join("\n\n")
    .slice(0, PROGRAM_MAX_LENGTH);
}
