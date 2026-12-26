"use client";

import { useMemo } from "react";
import { useLocale, useTranslations } from "next-intl";
import {
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  ClipboardList,
  Clock,
  Info,
  Percent,
} from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/src/components/ui/badge";
import { Button } from "@/src/components/ui/button";
import { useRouter } from "@/src/i18n/routing";
import PageHeader from "@/src/components/admin/common/PageHeader";
import PrintButton from "@/src/components/admin/common/PrintButton";
import StatCard from "@/src/components/admin/common/StatCard";
import DataTable, {
  type DataColumn,
} from "@/src/components/admin/list/DataTable";
import SelectFilter from "@/src/components/admin/list/SelectFilter";
import { useListQuery } from "@/src/components/admin/list/useListQuery";
import {
  bookingNumber,
  STATUS_TONE,
} from "@/src/components/admin/bookings/BookingDetailView";
import { useMyEarnings } from "@/src/hooks/admin/useEarnings";
import { balanceTone, PAID_TONE } from "@/src/utlis/admin/amountTone";
import {
  formatDate,
  formatDateOnly,
  formatNumber,
  toDateOnly,
} from "@/src/utlis/admin/format";
import { adminPaths } from "@/src/utlis/admin/paths";
import { CURRENCIES } from "@/src/types/admin/currency.types";
import type { EarningsBooking } from "@/src/types/admin/earnings.types";
import { cn } from "@/src/utlis/cn";

const FILTERS = ["month", "displayCurrency"] as const;

/** First day of `YYYY-MM`, or of this month when there is none. */
function monthStart(value: string): Date {
  const match = /^(\d{4})-(0[1-9]|1[0-2])$/.exec(value);
  const now = new Date();
  return match
    ? new Date(Number(match[1]), Number(match[2]) - 1, 1)
    : new Date(now.getFullYear(), now.getMonth(), 1);
}

/** The signed-in person's own bookings and commissions, month by month. */
export default function MyEarningsView() {
  const t = useTranslations("admin");
  const locale = useLocale();
  const router = useRouter();

  const list = useListQuery({ filters: FILTERS });
  const { month, displayCurrency } = list.values;
  const start = useMemo(() => monthStart(month), [month]);
  const params = useMemo(
    () => ({
      dateFrom: toDateOnly(start),
      dateTo: toDateOnly(
        new Date(start.getFullYear(), start.getMonth() + 1, 0)
      ),
      displayCurrency: displayCurrency || undefined,
    }),
    [start, displayCurrency]
  );
  const { data, isLoading, isError, refetch } = useMyEarnings(params);

  const shiftMonth = (by: number) =>
    list.setFilter(
      "month",
      toDateOnly(
        new Date(start.getFullYear(), start.getMonth() + by, 1)
      ).slice(0, 7)
    );

  const money = (amount: number, currency: string) =>
    `${formatNumber(amount, locale, {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })} ${currency}`;
  const total = (amount: number | undefined) =>
    data && amount !== undefined ? money(amount, data.displayCurrency) : "—";

  const monthLabel = formatDate(start, locale, {
    month: "long",
    year: "numeric",
  });

  const columns: DataColumn<EarningsBooking>[] = [
    {
      key: "booking",
      header: t("bookings.booking"),
      cell: (row) => (
        <div className="min-w-0">
          <p className="font-mono text-xs text-gray-500">
            {bookingNumber(row)}
          </p>
          <p className="truncate font-semibold text-gray-900">
            {row.touristName}
          </p>
          <p className="text-xs text-gray-500">
            {t(`bookings.types.${row.type}`)}
            {row.enteredByMe ? "" : ` · ${t("earnings.enteredByOther")}`}
          </p>
        </div>
      ),
    },
    {
      key: "dates",
      header: t("bookings.dates"),
      cell: (row) => (
        <span className="whitespace-nowrap text-sm text-gray-700">
          {formatDateOnly(row.startDate, locale)}
          {row.endDate ? ` → ${formatDateOnly(row.endDate, locale)}` : ""}
        </span>
      ),
    },
    {
      key: "status",
      header: t("common.status"),
      cell: (row) => (
        <Badge tone={STATUS_TONE[row.status]}>
          {t(`bookings.statuses.${row.status}`)}
        </Badge>
      ),
    },
    {
      key: "earned",
      header: t("earnings.earned"),
      align: "end",
      cell: (row) => (
        <span className="whitespace-nowrap font-semibold tabular-nums">
          {money(row.earned, row.currency)}
        </span>
      ),
    },
    {
      key: "paid",
      header: t("bookings.paidAmount"),
      align: "end",
      cell: (row) => (
        <span className={cn("whitespace-nowrap tabular-nums", PAID_TONE)}>
          {money(row.paid, row.currency)}
        </span>
      ),
    },
    {
      key: "unpaid",
      header: t("bookings.balanceDue"),
      align: "end",
      cell: (row) => (
        <span
          className={cn(
            "whitespace-nowrap tabular-nums",
            balanceTone(row.unpaid)
          )}
        >
          {money(row.unpaid, row.currency)}
        </span>
      ),
    },
  ];

  return (
    <div className="space-y-4">
      <PageHeader
        title={t("nav.myEarnings")}
        description={t("earnings.subtitle")}
        printFilters={monthLabel}
        actions={<PrintButton />}
      />

      <div className="flex flex-wrap items-center justify-between gap-3 print:hidden">
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="icon"
            aria-label={t("calendar.previousMonth")}
            onClick={() => shiftMonth(-1)}
          >
            <ChevronLeft className="rtl:rotate-180" />
          </Button>
          <h2 className="min-w-[10rem] text-center text-lg font-bold capitalize text-gray-900">
            {monthLabel}
          </h2>
          <Button
            variant="outline"
            size="icon"
            aria-label={t("calendar.nextMonth")}
            onClick={() => shiftMonth(1)}
          >
            <ChevronRight className="rtl:rotate-180" />
          </Button>
        </div>
        <SelectFilter
          label={t("finance.displayCurrency")}
          value={displayCurrency}
          onChange={(value) => list.setFilter("displayCurrency", value)}
          allLabel="GEL"
          options={CURRENCIES.filter((code) => code !== "GEL").map((code) => ({
            value: code,
            label: code,
          }))}
        />
      </div>

      {data && !data.partner && (
        <p className="flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">
          <Info className="mt-0.5 h-4 w-4 shrink-0" />
          {t("earnings.notLinked")}
        </p>
      )}

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label={t("nav.bookings")}
          value={data?.count ?? "—"}
          icon={ClipboardList}
          tone="blue"
        />
        <StatCard
          label={t("earnings.earned")}
          value={total(data?.earned)}
          icon={Percent}
        />
        <StatCard
          label={t("bookings.paidAmount")}
          value={total(data?.paid)}
          icon={CheckCircle2}
        />
        <StatCard
          label={t("bookings.balanceDue")}
          value={total(data?.unpaid)}
          hint={
            data
              ? t("earnings.unpaidTotal", { amount: total(data.unpaidTotal) })
              : undefined
          }
          icon={Clock}
          tone={data?.unpaid ? "red" : "neutral"}
        />
      </div>

      <DataTable
        columns={columns}
        rows={data?.bookings}
        rowKey={(row) => row.id}
        isLoading={isLoading}
        isError={isError}
        onRetry={() => void refetch()}
        onRowClick={(row) => {
          if (row.canOpen) router.push(adminPaths.booking(row.id));
          else toast.info(t("earnings.cannotOpen"));
        }}
        emptyTitle={t("earnings.empty")}
      />
    </div>
  );
}
