"use client";

import { useLocale, useTranslations } from "next-intl";
import { BedDouble, Building2, Car, User } from "lucide-react";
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

  return (
    <>
      {item.hotel && (
        <p className="flex items-center gap-1">
          <Building2 className="h-3 w-3 text-gray-400" />
          {item.hotel.name}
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
      {item.serviceDate && <p>{formatDateOnly(item.serviceDate, locale)}</p>}
    </>
  );
}
