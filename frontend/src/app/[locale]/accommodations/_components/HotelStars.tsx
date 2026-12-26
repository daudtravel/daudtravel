import { useTranslations } from "next-intl";
import { Star } from "lucide-react";

/** "★★★★" of a hotel; nothing when its stars aren't on file. */
export default function HotelStars({ stars }: { stars?: number | null }) {
  const t = useTranslations("accommodations");
  if (!stars) return null;

  return (
    <span
      role="img"
      aria-label={t("stars", { count: stars })}
      className="inline-flex shrink-0 items-center gap-0.5"
    >
      {Array.from({ length: stars }, (_, index) => (
        <Star
          key={index}
          aria-hidden
          className="h-4 w-4 fill-brand-yellow text-brand-yellow"
        />
      ))}
    </span>
  );
}
