"use client";

import { useEffect, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { Mail, Phone, Printer, User } from "lucide-react";
import { Button } from "@/src/components/ui/button";
import { Badge } from "@/src/components/ui/badge";
import { Skeleton } from "@/src/components/ui/skeleton";
import { Link } from "@/src/i18n/routing";
import PageHeader from "@/src/components/admin/common/PageHeader";
import HomeScreenPrintHint from "@/src/components/admin/common/HomeScreenPrintHint";
import Panel from "@/src/components/admin/common/Panel";
import { useBooking } from "@/src/hooks/admin/useBookings";
import { useDurationLabel } from "@/src/hooks/admin/useDurationLabel";
import {
  balanceTone,
  PAID_TONE,
  PRICE_TONE,
} from "@/src/utlis/admin/amountTone";
import {
  formatDateOnly,
  formatNumber,
  fullName,
} from "@/src/utlis/admin/format";
import { adminPaths } from "@/src/utlis/admin/paths";
import {
  parseVoucherOptions,
  VOUCHER_OPTIONS,
  VOUCHER_OPTIONS_KEY,
  type VoucherOption,
} from "@/src/utlis/admin/voucherOptions";
import { cn } from "@/src/utlis/cn";
import BookingItemDetails from "./BookingItemDetails";
import BookingPrograms from "./BookingPrograms";
import BookingRentalPanel from "./BookingRentalPanel";
import { bookingNumber, STATUS_TONE } from "./BookingDetailView";

/**
 * The client's copy of a booking, on a page of its own.
 *
 * Phones may lay the page out again while the print sheet is open (changing
 * the scale does), so it can't be the booking page with parts hidden for a
 * moment. Costs, profit and commissions must never be rendered here, not even
 * hidden; staff and partner names, the rate and notes only when ticked.
 */
export default function BookingVoucherView({ id }: { id: string }) {
  const t = useTranslations("admin");
  const locale = useLocale();
  const { data: b, isLoading, isError } = useBooking(id);
  const duration = useDurationLabel();
  const [options, setOptions] = useState(() => parseVoucherOptions(null));

  // The last choice made in this browser
  useEffect(() => {
    try {
      setOptions(
        parseVoucherOptions(localStorage.getItem(VOUCHER_OPTIONS_KEY))
      );
    } catch {
      // No storage (private mode): everything stays off
    }
  }, []);

  const setOption = (option: VoucherOption, on: boolean) => {
    const next = { ...options, [option]: on };
    setOptions(next);
    try {
      localStorage.setItem(VOUCHER_OPTIONS_KEY, JSON.stringify(next));
    } catch {
      // Still applies to this printout
    }
  };

  if (isLoading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-9 w-56" />
        <Skeleton className="h-64 w-full rounded-2xl" />
      </div>
    );
  }

  if (isError || !b) {
    return (
      <Panel>
        <div className="py-10 text-center">
          <p className="font-semibold text-gray-800">{t("errors.NOT_FOUND")}</p>
          <Link
            href={adminPaths.bookings}
            className="mt-3 inline-block text-sm font-medium text-brand-green hover:underline"
          >
            {t("nav.bookings")}
          </Link>
        </div>
      </Panel>
    );
  }

  const money = (amount: number) =>
    `${formatNumber(amount, locale, {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })} ${b.currency}`;

  const stay = duration(b.startDate, b.endDate);

  // The client of a package is told one price, never one per hotel or car
  const pricePerLine = b.type !== "PACKAGE";

  const amounts = [
    { key: "totalPrice", amount: b.totalPrice, tone: PRICE_TONE },
    { key: "paidAmount", amount: b.paidAmount, tone: PAID_TONE },
    {
      key: "balanceDue",
      amount: b.balanceDue,
      tone: balanceTone(b.balanceDue),
    },
  ];

  const optionLabels: Record<VoucherOption, string> = {
    enteredBy: t("bookings.enteredBy"),
    fxRate: t("bookings.fxRate"),
    referrer: t("bookings.referrer"),
    notes: t("common.notes"),
    lineNotes: t("bookings.lineNotes"),
  };

  /** Ticked details that this booking actually has. */
  const extras = [
    options.enteredBy &&
      b.createdBy && { key: "enteredBy", value: fullName(b.createdBy) },
    options.referrer &&
      b.referrer && { key: "referrer", value: b.referrer.name },
    options.fxRate &&
      b.currency !== "GEL" && {
        key: "fxRate",
        value: `1 ${b.currency} = ${formatNumber(b.fxRate, locale, {
          maximumFractionDigits: 4,
        })} GEL`,
      },
  ].filter((extra) => !!extra);

  return (
    <div className="space-y-4">
      <PageHeader
        title={`${t("bookings.voucher")} · ${bookingNumber(b)}`}
        description={t("bookings.voucherHint")}
        backHref={adminPaths.booking(id)}
        backLabel={t("bookings.booking")}
        printTitle={`${bookingNumber(b)} — ${b.touristName}`}
        printAuthor={false}
        actions={
          <Button onClick={() => window.print()}>
            <Printer />
            {t("bookings.printVoucher")}
          </Button>
        }
      />

      <HomeScreenPrintHint />

      <Panel
        title={t("bookings.voucherOptions")}
        description={t("bookings.voucherOptionsHint")}
        className="print:hidden"
      >
        <div className="flex flex-wrap gap-x-6 gap-y-3">
          {VOUCHER_OPTIONS.map((option) => (
            <label
              key={option}
              className="flex cursor-pointer items-center gap-2 text-sm text-gray-700"
            >
              <input
                type="checkbox"
                checked={options[option]}
                onChange={(e) => setOption(option, e.target.checked)}
                className="h-4 w-4 accent-brand-green"
              />
              {optionLabels[option]}
            </label>
          ))}
        </div>
      </Panel>

      <Panel>
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-xl font-bold text-gray-900">
                {b.touristName}
              </h2>
              <Badge tone={STATUS_TONE[b.status]}>
                {t(`bookings.statuses.${b.status}`)}
              </Badge>
              <Badge tone="neutral">{t(`bookings.types.${b.type}`)}</Badge>
            </div>
            <div className="mt-2 flex flex-wrap gap-4 text-sm text-gray-700">
              {b.touristPhone && (
                <span className="flex items-center gap-1.5" dir="ltr">
                  <Phone className="h-3.5 w-3.5 text-gray-400" />
                  {b.touristPhone}
                </span>
              )}
              {b.touristEmail && (
                <span className="flex items-center gap-1.5" dir="ltr">
                  <Mail className="h-3.5 w-3.5 text-gray-400" />
                  {b.touristEmail}
                </span>
              )}
              <span className="flex items-center gap-1.5">
                <User className="h-3.5 w-3.5 text-gray-400" />
                {t("bookings.guests", {
                  adults: b.adults,
                  children: b.children,
                })}
              </span>
            </div>
            <p className="mt-1 text-sm text-gray-600">
              {formatDateOnly(b.startDate, locale)}
              {b.endDate ? ` — ${formatDateOnly(b.endDate, locale)}` : ""}
              {stay ? ` · ${stay}` : ""}
              {b.touristCountry ? ` · ${b.touristCountry}` : ""}
            </p>
            {b.paymentMethod && (
              <p className="mt-1 text-sm text-gray-600">
                {t("bookings.paymentMethod")}: {b.paymentMethod}
              </p>
            )}
            {extras.map((extra) => (
              <p key={extra.key} className="mt-1 text-sm text-gray-600">
                {t(`bookings.${extra.key}`)}: {extra.value}
              </p>
            ))}
          </div>

          <dl className="flex flex-wrap gap-x-6 gap-y-2">
            {amounts.map(({ key, amount, tone }) => (
              <div key={key}>
                <dt className="text-xs font-semibold uppercase tracking-wide text-gray-500">
                  {t(`bookings.${key}`)}
                </dt>
                <dd className={cn("text-lg font-bold tabular-nums", tone)}>
                  {money(amount)}
                </dd>
              </div>
            ))}
          </dl>
        </div>
      </Panel>

      <Panel title={t("bookings.items")} noPadding>
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-gray-100 text-xs font-semibold uppercase tracking-wide text-gray-500">
              <th className="px-3 py-3 text-start sm:px-5">
                {t("bookings.item")}
              </th>
              <th className="px-3 py-3 text-start sm:px-5">
                {t("bookings.details")}
              </th>
              {pricePerLine && (
                <th className="px-3 py-3 text-end sm:px-5">
                  {t("bookings.salePrice")}
                </th>
              )}
            </tr>
          </thead>
          <tbody>
            {b.items.map((item) => (
              <tr
                key={item.id}
                className="border-b border-gray-50 last:border-0"
              >
                <td className="px-3 py-3 sm:px-5">
                  <p className="font-semibold text-gray-900">{item.title}</p>
                  <p className="text-xs text-gray-500">
                    {t(`bookings.itemTypes.${item.type}`)}
                  </p>
                </td>
                <td className="px-3 py-3 text-xs text-gray-600 sm:px-5">
                  <BookingItemDetails item={item} />
                  {options.lineNotes && item.notes && (
                    <p className="italic">{item.notes}</p>
                  )}
                </td>
                {pricePerLine && (
                  <td className="px-3 py-3 text-end font-semibold tabular-nums sm:px-5">
                    {money(item.salePrice)}
                  </td>
                )}
              </tr>
            ))}
          </tbody>
          {pricePerLine && (
            <tfoot>
              <tr className="bg-gray-50 font-bold">
                <td className="px-3 py-3 sm:px-5" colSpan={2}>
                  {t("common.total")}
                </td>
                <td className="px-3 py-3 text-end tabular-nums sm:px-5">
                  {money(b.totalPrice)}
                </td>
              </tr>
            </tfoot>
          )}
        </table>
      </Panel>

      {b.rental && <BookingRentalPanel booking={b} />}

      <BookingPrograms items={b.items} />

      {options.notes && b.notes && (
        <Panel title={t("common.notes")}>
          <p className="whitespace-pre-line text-sm text-gray-700">{b.notes}</p>
        </Panel>
      )}
    </div>
  );
}
