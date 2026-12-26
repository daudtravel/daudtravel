/** The same money colours on the booking page, in the lists and on paper. */
export const PRICE_TONE = "text-gray-900";
export const PAID_TONE = "text-green-600";

/** Still due in red; settled (or overpaid) in grey. */
export const balanceTone = (balanceDue: number) =>
  balanceDue > 0 ? "text-red-600" : "text-gray-400";
