"use client";

import { useTranslations } from "next-intl";
import { Input } from "@/src/components/ui/input";
import { Switch } from "@/src/components/ui/switch";
import DecimalInput from "@/src/components/admin/form/DecimalInput";
import { adminInputClass } from "@/src/components/admin/form/FormFields";
import type { BookingRentalPayload } from "@/src/types/admin/bookings.types";
import { cn } from "@/src/utlis/cn";

export const EMPTY_RENTAL: BookingRentalPayload = {
  ownerName: null,
  ownerPhone: null,
  depositAmount: null,
  depositReturned: false,
  handoverDate: null,
  handoverTime: null,
  handoverPlace: null,
  handoverMileage: null,
  handoverFuel: null,
  handoverNotes: null,
  returnDate: null,
  returnTime: null,
  returnPlace: null,
  returnMileage: null,
  returnFuel: null,
  returnNotes: null,
};

type TextKey = {
  [K in keyof BookingRentalPayload]: BookingRentalPayload[K] extends
    string | null
    ? K
    : never;
}[keyof BookingRentalPayload];

/** Whose car, the deposit, and what is noted when it leaves and comes back. */
export default function BookingRentalField({
  value,
  onChange,
  carInList,
  currency,
  disabled,
}: {
  value: BookingRentalPayload;
  onChange: (value: BookingRentalPayload) => void;
  /** Our list already says whose car it is. */
  carInList: boolean;
  currency: string;
  disabled?: boolean;
}) {
  const t = useTranslations("admin");
  const showOwner = !carInList || !!value.ownerName || !!value.ownerPhone;
  const set = (patch: Partial<BookingRentalPayload>) =>
    onChange({ ...value, ...patch });

  const text = (
    key: TextKey,
    label: string,
    props: React.ComponentProps<typeof Input> = {}
  ) => (
    <label className={cn("block", props.className)}>
      <span className="mb-1 block text-sm font-semibold text-gray-700">
        {label}
      </span>
      <Input
        {...props}
        value={value[key] ?? ""}
        onChange={(e) => set({ [key]: e.target.value || null })}
        disabled={disabled}
        className={adminInputClass}
      />
    </label>
  );

  const step = (side: "handover" | "return") => (
    <fieldset className="rounded-xl border border-gray-200 bg-gray-50/50 p-3">
      <legend className="px-1 text-sm font-bold text-gray-900">
        {t(`rental.${side}`)}
      </legend>
      <div className="grid gap-3 sm:grid-cols-2">
        {text(`${side}Date`, t("rental.date"), {
          type: "date",
          min:
            side === "return" ? (value.handoverDate ?? undefined) : undefined,
        })}
        {text(`${side}Time`, t("rental.time"), { type: "time" })}
        {text(`${side}Place`, t("rental.place"), {
          maxLength: 200,
          className: "sm:col-span-2",
        })}
        <label className="block">
          <span className="mb-1 block text-sm font-semibold text-gray-700">
            {t("rental.mileage")} (km)
          </span>
          <Input
            value={value[`${side}Mileage`] ?? ""}
            onChange={(e) => {
              const digits = e.target.value.replace(/\D/g, "").slice(0, 7);
              set({ [`${side}Mileage`]: digits ? Number(digits) : null });
            }}
            inputMode="numeric"
            disabled={disabled}
            className={adminInputClass}
          />
        </label>
        {text(`${side}Fuel`, t("rental.fuel"), {
          maxLength: 40,
          placeholder: "3/4",
        })}
        {text(`${side}Notes`, t("rental.officeNotes"), {
          maxLength: 1000,
          className: "sm:col-span-2",
        })}
      </div>
    </fieldset>
  );

  return (
    <div className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {showOwner &&
          text("ownerName", t("rental.owner"), {
            maxLength: 160,
            placeholder: t("rental.ownerPlaceholder"),
          })}
        {showOwner &&
          text("ownerPhone", t("rental.ownerPhone"), {
            maxLength: 40,
            dir: "ltr",
          })}
        <label className="block">
          <span className="mb-1 block text-sm font-semibold text-gray-700">
            {t("rental.deposit")} ({currency})
          </span>
          <DecimalInput
            value={value.depositAmount}
            onChange={(amount) => set({ depositAmount: amount })}
            disabled={disabled}
            className={cn(adminInputClass, "text-end tabular-nums")}
          />
          <span className="mt-1 block text-xs text-gray-500">
            {t("rental.depositHint")}
          </span>
        </label>
        {!!value.depositAmount && (
          <label className="flex items-center gap-2 text-sm text-gray-700 sm:pt-7 lg:self-start">
            <Switch
              checked={value.depositReturned}
              onCheckedChange={(checked) => set({ depositReturned: checked })}
              disabled={disabled}
            />
            {t("rental.depositReturned")}
          </label>
        )}
      </div>
      <div className="grid gap-4 lg:grid-cols-2">
        {step("handover")}
        {step("return")}
      </div>
    </div>
  );
}
