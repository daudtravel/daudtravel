import { useTranslations } from "next-intl";
import { stayLength } from "@/src/utlis/admin/duration";

/**
 * "7 nights 8 days" between two dates; `only` picks one of the two. Null when
 * there is nothing to say (a date is missing, or no night was spent).
 */
export function useDurationLabel() {
  const t = useTranslations("admin");

  return (
    start: string | null | undefined,
    end: string | null | undefined,
    only?: "nights" | "days"
  ): string | null => {
    const length = stayLength(start, end);
    if (!length) return null;
    const nights =
      only !== "days" && length.nights > 0
        ? t("bookings.nightCount", { count: length.nights })
        : null;
    const days =
      only !== "nights" ? t("bookings.dayCount", { count: length.days }) : null;
    return [nights, days].filter(Boolean).join(" ") || null;
  };
}
