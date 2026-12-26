"use client";

import { useLocale, useTranslations } from "next-intl";
import { BedDouble, Building2, Car, User } from "lucide-react";
import { useDurationLabel } from "@/src/hooks/admin/useDurationLabel";
import { useRoomTypeLabel } from "@/src/hooks/useRoomTypeLabel";
import { formatDateOnly, fullName } from "@/src/utlis/admin/format";
import type { BookingItem } from "@/src/types/admin/bookings.types";

/**
 * Hotel, room, dates, driver and car of one line. Shared by the booking page
 * and the client's voucher, so nothing internal (notes, costs) belongs here.
 */
export default function BookingItemDetails({ item }: { item: BookingItem }) {
  const t = useTranslations("admin");
  const locale = useLocale();
  const roomTypeLabel = useRoomTypeLabel();
  const duration = useDurationLabel();
  const nights = duration(item.checkIn, item.checkOut, "nights");
  // A tour has nights too; a car or an insurance is counted in days
  const serviceLength = duration(
    item.serviceDate,
    item.endDate,
    item.type === "TOUR" ? undefined : "days"
  );

  const hotelName = item.hotel?.name ?? item.hotelName;

  return (
    <>
      {hotelName && (
        <p className="flex items-center gap-1">
          <Building2 className="h-3 w-3 text-gray-400" />
          <span dir="auto">{hotelName}</span>
        </p>
      )}
      {/* Even without a hotel on file (none picked, or deleted) */}
      {(item.roomType || item.roomNumber) && (
        <p className="flex items-center gap-1">
          <BedDouble className="h-3 w-3 shrink-0 text-gray-400" />
          <span>
            {item.roomType && (
              <span dir="auto">{roomTypeLabel(item.roomType)}</span>
            )}
            {item.roomType && item.roomNumber ? " · " : null}
            {item.roomNumber
              ? `${t("bookings.roomNumber")} ${item.roomNumber}`
              : null}
          </span>
        </p>
      )}
      {(item.checkIn || item.checkOut) && (
        <p>
          {formatDateOnly(item.checkIn, locale)} →{" "}
          {formatDateOnly(item.checkOut, locale)}
          {nights && ` · ${nights}`}
        </p>
      )}
      {item.driver && (
        <p className="flex items-center gap-1">
          <User className="h-3 w-3 text-gray-400" />
          {fullName(item.driver)}
        </p>
      )}
      {item.vehicle && (
        <p className="flex items-center gap-1">
          <Car className="h-3 w-3 text-gray-400" />
          {item.vehicle.brand} {item.vehicle.model}
          {item.vehicle.year ? ` · ${item.vehicle.year}` : ""}
        </p>
      )}
      {(item.serviceDate || item.endDate) && (
        <p>
          {formatDateOnly(item.serviceDate, locale)}
          {item.endDate && ` → ${formatDateOnly(item.endDate, locale)}`}
          {item.endDate && serviceLength && ` · ${serviceLength}`}
        </p>
      )}
    </>
  );
}
