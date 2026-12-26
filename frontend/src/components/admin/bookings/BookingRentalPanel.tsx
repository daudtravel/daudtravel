"use client";

import { useLocale, useTranslations } from "next-intl";
import Panel from "@/src/components/admin/common/Panel";
import {
  formatDateOnly,
  formatNumber,
  fullName,
} from "@/src/utlis/admin/format";
import type { Booking, BookingRental } from "@/src/types/admin/bookings.types";

/**
 * Deposit, handover and return of a rented car. The voucher shows it too, so
 * whose car it is and the office's notes only appear when `internal`.
 */
export default function BookingRentalPanel({
  booking,
  internal = false,
}: {
  booking: Booking;
  internal?: boolean;
}) {
  const t = useTranslations("admin");
  const locale = useLocale();
  const rental = booking.rental;
  if (!rental) return null;

  const vehicle = booking.items.find((i) => i.type === "VEHICLE")?.vehicle;
  const km = (value: number | null) =>
    value === null ? null : `${formatNumber(value, locale)} km`;

  /** Someone else's car first, then the driver's or the company's own. */
  const owner = [
    rental.ownerName,
    rental.ownerPhone,
    !rental.ownerName &&
      vehicle &&
      (vehicle.ownership === "COMPANY"
        ? t("vehicles.ownerships.COMPANY")
        : vehicle.driver && fullName(vehicle.driver)),
  ]
    .filter(Boolean)
    .join(" · ");

  const step = (side: "handover" | "return") => {
    const get = <K extends "Date" | "Time" | "Place" | "Mileage" | "Fuel">(
      field: K
    ) => rental[`${side}${field}` as keyof BookingRental];
    const date = get("Date") as string | null;
    return [
      {
        label: t("rental.when"),
        value: [date && formatDateOnly(date, locale), get("Time")]
          .filter(Boolean)
          .join(" "),
      },
      { label: t("rental.place"), value: get("Place") as string | null },
      {
        label: t("rental.mileage"),
        value: km(get("Mileage") as number | null),
      },
      { label: t("rental.fuel"), value: get("Fuel") as string | null },
      ...(internal
        ? [
            {
              label: t("common.notes"),
              value: rental[`${side}Notes`],
            },
          ]
        : []),
    ].filter((row) => row.value);
  };

  const general = [
    { label: t("rental.plate"), value: vehicle?.plateNumber },
    ...(internal ? [{ label: t("rental.owner"), value: owner }] : []),
    {
      label: t("rental.deposit"),
      value:
        rental.depositAmount === null
          ? null
          : `${formatNumber(rental.depositAmount, locale, {
              minimumFractionDigits: 2,
              maximumFractionDigits: 2,
            })} ${booking.currency} · ${t(
              rental.depositReturned
                ? "rental.depositReturned"
                : "rental.depositHeld"
            )}`,
    },
  ].filter((row) => row.value);

  const groups = [
    { key: "general", title: null, rows: general },
    { key: "handover", title: t("rental.handover"), rows: step("handover") },
    { key: "return", title: t("rental.return"), rows: step("return") },
  ].filter((group) => group.rows.length);
  if (!groups.length) return null;

  return (
    <Panel title={t("rental.title")}>
      <div className="grid gap-5 sm:grid-cols-3">
        {groups.map((group) => (
          <div key={group.key} className="min-w-0">
            {group.title && (
              <p className="mb-2 text-sm font-bold text-gray-900">
                {group.title}
              </p>
            )}
            <dl className="space-y-1.5">
              {group.rows.map((row) => (
                <div key={row.label}>
                  <dt className="text-xs font-semibold uppercase tracking-wide text-gray-500">
                    {row.label}
                  </dt>
                  <dd className="whitespace-pre-line text-sm text-gray-800">
                    {row.value}
                  </dd>
                </div>
              ))}
            </dl>
          </div>
        ))}
      </div>
    </Panel>
  );
}
