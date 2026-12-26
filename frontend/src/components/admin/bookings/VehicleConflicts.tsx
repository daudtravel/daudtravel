"use client";

import { useLocale, useTranslations } from "next-intl";
import { useQuery } from "@tanstack/react-query";
import { AlertTriangle } from "lucide-react";
import { Link } from "@/src/i18n/routing";
import { bookingsApi } from "@/src/services/admin/bookings.service";
import { bookingKeys } from "@/src/hooks/admin/useBookings";
import { adminRetry } from "@/src/utlis/admin/errors";
import { formatDateOnly } from "@/src/utlis/admin/format";
import { adminPaths } from "@/src/utlis/admin/paths";
import type { BookingType } from "@/src/types/admin/bookings.types";

/**
 * Warns that a car is already used in these days. Never blocks saving: it may
 * come back in the morning and leave again in the afternoon.
 */
export default function VehicleConflicts({
  vehicleId,
  from,
  to,
  excludeId,
  type,
}: {
  vehicleId: string | null | undefined;
  from: string | null | undefined;
  /** A single day when empty. */
  to: string | null | undefined;
  /** The booking itself, once saved. */
  excludeId?: string;
  /** Only look at bookings of this type. */
  type?: BookingType;
}) {
  const t = useTranslations("admin");
  const locale = useLocale();
  const end = to || from;
  const params = {
    vehicleId: vehicleId ?? "",
    from: from ?? "",
    to: end ?? "",
    excludeId,
    type,
  };
  const { data } = useQuery({
    queryKey: [...bookingKeys.all, "vehicle-conflicts", params],
    queryFn: () => bookingsApi.vehicleConflicts(params),
    enabled: !!vehicleId && !!from && !!end && end >= from,
    retry: adminRetry,
  });

  if (!data?.length) return null;

  return (
    <div
      role="alert"
      className="flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900 print:hidden"
    >
      <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
      <div className="min-w-0">
        <p className="font-semibold">{t("rental.conflictTitle")}</p>
        <ul className="mt-0.5 space-y-0.5">
          {data.map((conflict, index) => (
            <li key={index}>
              {formatDateOnly(conflict.from, locale)}
              {conflict.to !== conflict.from &&
                ` → ${formatDateOnly(conflict.to, locale)}`}
              {" · "}
              {t(`bookings.types.${conflict.type}`)}
              {conflict.booking && (
                <>
                  {" · "}
                  <Link
                    href={adminPaths.booking(conflict.booking.id)}
                    target="_blank"
                    className="font-medium underline"
                  >
                    BK-{String(conflict.booking.number).padStart(6, "0")}{" "}
                    {conflict.booking.touristName}
                  </Link>
                </>
              )}
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
