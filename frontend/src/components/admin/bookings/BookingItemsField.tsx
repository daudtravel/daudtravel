"use client";

import { useRef, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { ChevronDown, ChevronUp, Plus, Trash2 } from "lucide-react";
import { Input } from "@/src/components/ui/input";
import { Button } from "@/src/components/ui/button";
import { Textarea } from "@/src/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectSeparator,
  SelectTrigger,
  SelectValue,
} from "@/src/components/ui/select";
import DecimalInput from "@/src/components/admin/form/DecimalInput";
import { adminInputClass } from "@/src/components/admin/form/FormFields";
import { useHotelOptions } from "@/src/hooks/admin/useHotels";
import { useDriverOptions } from "@/src/hooks/admin/useDrivers";
import type { VehicleOption } from "@/src/types/admin/drivers.types";
import { useVehicleOptions } from "@/src/hooks/admin/useVehicles";
import { useTourOptions } from "@/src/hooks/admin/useAdminLists";
import { useDurationLabel } from "@/src/hooks/admin/useDurationLabel";
import { useRoomTypeLabel } from "@/src/hooks/useRoomTypeLabel";
import { fullName, formatNumber } from "@/src/utlis/admin/format";
import { PROGRAM_MAX_LENGTH, tourProgram } from "@/src/utlis/admin/tourProgram";
import { pickLocalization } from "@/src/types/admin/website.types";
import {
  CUSTOM_ROOM_TYPE_MAX_LENGTH,
  ROOM_TYPES,
  cleanRoomTypeName,
  dedupeCustomRoomTypes,
  isRoomType,
  matchRoomType,
  sortRoomTypes,
  type RoomType,
} from "@/src/constants/roomTypes";
import type { HotelOption } from "@/src/types/admin/hotels.types";
import {
  ALLOWED_ITEM_TYPES,
  type BookingItemPayload,
  type BookingItemType,
  type BookingType,
} from "@/src/types/admin/bookings.types";
import { cn } from "@/src/utlis/cn";
import VehicleConflicts from "./VehicleConflicts";

export const emptyItem = (type: BookingItemType): BookingItemPayload => ({
  type,
  title: "",
  salePrice: null,
  costPrice: null,
});

/** The lines a new booking starts with, per type. */
export function presetItems(type: BookingType): BookingItemPayload[] {
  switch (type) {
    case "HOTEL":
      return [emptyItem("HOTEL")];
    case "TOUR":
      return [emptyItem("TOUR"), emptyItem("VEHICLE")];
    case "TRANSFER":
      return [emptyItem("TRANSFER")];
    case "PACKAGE":
      // The brief's package: hotel + car + the extras that come with it
      return [
        emptyItem("HOTEL"),
        emptyItem("VEHICLE"),
        emptyItem("INSURANCE"),
        emptyItem("SIM_CARD"),
      ];
    case "RENTAL":
      return [emptyItem("VEHICLE")];
    default:
      return [emptyItem("OTHER")];
  }
}

/** The room types a hotel offers (none while it isn't in the options list). */
const roomTypesOf = (hotel: HotelOption | undefined) => ({
  predefined: sortRoomTypes(hotel?.roomTypes),
  custom: dedupeCustomRoomTypes(hotel?.customRoomTypes),
});

/** What the room type select shows for a stored value. */
function roomTypeChoice(
  value: string | null | undefined,
  customAtHotel: readonly string[]
) {
  if (value === null || value === undefined) return "__none__";
  if (isRoomType(value)) return value;
  if (customAtHotel.includes(value)) return `custom:${value}`;
  // "" (the box was just opened), older free text, another hotel's names
  return "__custom__";
}

/**
 * Room type of a hotel line: the hotel's own types first, then the other
 * predefined ones, then "Something else…" with a text box. The value is a
 * code, a name typed by hand, null when not given, or "" while the box is
 * open but empty. What the select shows is derived from the value rather than
 * kept per row, because rows can be moved and removed.
 */
function RoomTypeField({
  value,
  hotel,
  onChange,
  disabled,
  className,
}: {
  value: string | null | undefined;
  /** The line's hotel, when the options list has it. */
  hotel: HotelOption | undefined;
  onChange: (roomType: string | null) => void;
  disabled?: boolean;
  className?: string;
}) {
  const t = useTranslations("admin");
  const label = useRoomTypeLabel();
  const inputRef = useRef<HTMLInputElement>(null);
  const focusInput = useRef(false);
  // The box stays open while it has focus, even when the text on its way to
  // "Villa with pool" passes through "Villa", one of the options
  const [typing, setTyping] = useState(false);

  const { predefined, custom } = roomTypesOf(hotel);
  const others = ROOM_TYPES.filter((type) => !predefined.includes(type));
  const choice = typing ? "__custom__" : roomTypeChoice(value, custom);

  const select = (next: string) => {
    if (next === "__none__") {
      onChange(null);
    } else if (next === "__custom__") {
      focusInput.current = true;
      onChange("");
    } else {
      onChange(
        next.startsWith("custom:") ? next.slice("custom:".length) : next
      );
    }
  };

  /** Typed text that names one of the options is stored as that option. */
  const tidy = (text: string) => {
    const name = cleanRoomTypeName(text);
    const lower = name.toLocaleLowerCase();
    return (
      matchRoomType(name, label) ??
      custom.find((item) => item.toLocaleLowerCase() === lower) ??
      name
    );
  };

  const option = (type: RoomType) => (
    <SelectItem key={type} value={type}>
      {label(type)}
    </SelectItem>
  );

  return (
    <div className={className}>
      <label className="block">
        <span className="mb-1 block text-xs font-semibold uppercase tracking-wide text-gray-500">
          {t("bookings.roomType")}
        </span>
        <Select
          value={choice}
          onValueChange={select}
          onOpenChange={(open) => {
            if (open) focusInput.current = false;
          }}
          disabled={disabled}
        >
          <SelectTrigger className="h-10 rounded-xl border-gray-200 bg-white">
            <SelectValue />
          </SelectTrigger>
          <SelectContent
            className="max-h-72"
            onCloseAutoFocus={(event) => {
              // After "Something else…" the cursor goes to the new box
              if (!focusInput.current) return;
              focusInput.current = false;
              event.preventDefault();
              inputRef.current?.focus();
            }}
          >
            <SelectItem value="__none__">
              {t("bookings.roomTypeNone")}
            </SelectItem>
            {predefined.length || custom.length ? (
              <>
                <SelectGroup>
                  <SelectLabel className="text-xs uppercase tracking-wide text-gray-500">
                    {t("bookings.roomTypeAtHotel")}
                  </SelectLabel>
                  {predefined.map(option)}
                  {custom.map((name) => (
                    <SelectItem key={`custom:${name}`} value={`custom:${name}`}>
                      <span dir="auto">{name}</span>
                    </SelectItem>
                  ))}
                </SelectGroup>
                {others.length > 0 && (
                  <SelectGroup>
                    <SelectLabel className="text-xs uppercase tracking-wide text-gray-500">
                      {t("bookings.roomTypeOther")}
                    </SelectLabel>
                    {others.map(option)}
                  </SelectGroup>
                )}
              </>
            ) : (
              ROOM_TYPES.map(option)
            )}
            <SelectSeparator />
            <SelectItem value="__custom__">
              {t("bookings.roomTypeCustom")}
            </SelectItem>
          </SelectContent>
        </Select>
      </label>
      {choice === "__custom__" && (
        <Input
          ref={inputRef}
          value={value ?? ""}
          onChange={(e) => onChange(e.target.value)}
          onFocus={() => setTyping(true)}
          onBlur={() => {
            setTyping(false);
            if (!value) return;
            const tidied = tidy(value);
            if (tidied !== value) onChange(tidied);
          }}
          placeholder={t("bookings.roomTypeCustomPlaceholder")}
          aria-label={t("bookings.roomType")}
          maxLength={CUSTOM_ROOM_TYPE_MAX_LENGTH}
          dir="auto"
          disabled={disabled}
          className={cn(adminInputClass, "mt-2 h-10 bg-white")}
        />
      )}
    </div>
  );
}

/**
 * The line's hotel: one from the directory, or "Not in the list…" with a text
 * box. `hotelName` is null unless the box is open ("" while it is empty).
 */
function HotelField({
  item,
  hotels,
  onSelect,
  onChange,
  disabled,
  className,
}: {
  item: BookingItemPayload;
  hotels: HotelOption[];
  onSelect: (hotelId: string) => void;
  onChange: (patch: Partial<BookingItemPayload>) => void;
  disabled?: boolean;
  className?: string;
}) {
  const t = useTranslations("admin");
  const inputRef = useRef<HTMLInputElement>(null);
  const focusInput = useRef(false);
  const typed = !item.hotelId && typeof item.hotelName === "string";

  return (
    <div className={className}>
      <label className="block">
        <span className="mb-1 block text-xs font-semibold uppercase tracking-wide text-gray-500">
          {t("nav.hotels")}
        </span>
        <Select
          value={item.hotelId ?? (typed ? "__custom__" : "__none__")}
          onValueChange={(next) => {
            if (next === "__custom__") {
              focusInput.current = true;
              onChange({ hotelId: null, hotelName: "" });
            } else {
              onSelect(next === "__none__" ? "" : next);
            }
          }}
          onOpenChange={(open) => {
            if (open) focusInput.current = false;
          }}
          disabled={disabled}
        >
          <SelectTrigger className="h-10 rounded-xl border-gray-200 bg-white">
            <SelectValue />
          </SelectTrigger>
          <SelectContent
            className="max-h-72"
            onCloseAutoFocus={(event) => {
              // After "Not in the list…" the cursor goes to the new box
              if (!focusInput.current) return;
              focusInput.current = false;
              event.preventDefault();
              inputRef.current?.focus();
            }}
          >
            <SelectItem value="__none__">{t("bookings.noHotel")}</SelectItem>
            <SelectItem value="__custom__">
              {t("bookings.hotelCustom")}
            </SelectItem>
            <SelectSeparator />
            {hotels.map((hotel) => (
              <SelectItem key={hotel.id} value={hotel.id}>
                {hotel.name} · {hotel.city}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </label>
      {typed && (
        <Input
          ref={inputRef}
          value={item.hotelName ?? ""}
          onChange={(e) => onChange({ hotelName: e.target.value })}
          onBlur={() => {
            const name = item.hotelName?.trim();
            if (name && !item.title.trim()) onChange({ title: name });
          }}
          placeholder={t("bookings.hotelCustomPlaceholder")}
          aria-label={t("bookings.hotelCustomPlaceholder")}
          maxLength={160}
          dir="auto"
          disabled={disabled}
          className={cn(adminInputClass, "mt-2 h-10 bg-white")}
        />
      )}
    </div>
  );
}

export default function BookingItemsField({
  bookingType,
  value,
  onChange,
  currency,
  disabled,
  bookingId,
  startDate,
  endDate,
}: {
  bookingType: BookingType;
  /** Of the booking: a rented car is out for all of it. */
  startDate: string;
  endDate: string;
  /** Once saved, so it isn't reported as clashing with itself. */
  bookingId?: string;
  value: BookingItemPayload[];
  onChange: (value: BookingItemPayload[]) => void;
  currency: string;
  disabled?: boolean;
}) {
  const t = useTranslations("admin");
  const locale = useLocale();
  const duration = useDurationLabel();

  const hotels = useHotelOptions();
  const drivers = useDriverOptions();
  const vehicles = useVehicleOptions();
  const tours = useTourOptions();

  const allowed = ALLOWED_ITEM_TYPES[bookingType];
  // A package has one price for everything, so its lines only have a cost
  const costsOnly = bookingType === "PACKAGE";
  // The car goes without a driver, on the dates of the booking
  const isRental = bookingType === "RENTAL";

  const update = (index: number, patch: Partial<BookingItemPayload>) =>
    onChange(value.map((row, i) => (i === index ? { ...row, ...patch } : row)));

  const remove = (index: number) =>
    onChange(value.filter((_, i) => i !== index));

  const move = (index: number, direction: -1 | 1) => {
    const target = index + direction;
    if (target < 0 || target >= value.length) return;
    const next = [...value];
    [next[index], next[target]] = [next[target], next[index]];
    onChange(next);
  };

  /**
   * Choosing a hotel fills the title, suggests our cost from its commission
   * and, if the line has no room type yet, its only room type.
   */
  const onHotelChange = (index: number, hotelId: string) => {
    const hotel = hotels.data?.find((h) => h.id === hotelId);
    const item = value[index];
    const patch: Partial<BookingItemPayload> = {
      hotelId: hotelId || null,
      hotelName: null,
    };
    if (hotel) {
      if (!item.title.trim()) patch.title = hotel.name;
      const sale = Number(item.salePrice ?? 0);
      if (
        hotel.commissionRate !== null &&
        sale > 0 &&
        (item.costPrice === null || item.costPrice === undefined)
      ) {
        patch.costPrice =
          Math.round(sale * (1 - hotel.commissionRate / 100) * 100) / 100;
      }
      // Offer the hotel's room type when it has only one
      const { predefined, custom } = roomTypesOf(hotel);
      const offered = [...predefined, ...custom];
      if (offered.length === 1 && !item.roomType?.trim()) {
        patch.roomType = offered[0];
      }
    }
    update(index, patch);
  };

  const onDriverChange = (index: number, driverId: string) => {
    const driver = drivers.data?.find((d) => d.id === driverId);
    const item = value[index];
    const patch: Partial<BookingItemPayload> = { driverId: driverId || null };
    // Offer the driver's own car when only one is on file
    if (driver?.vehicles.length === 1 && !item.vehicleId) {
      patch.vehicleId = driver.vehicles[0].id;
      if (!item.title.trim()) {
        patch.title = `${driver.vehicles[0].brand} ${driver.vehicles[0].model}`;
      }
    }
    update(index, patch);
  };

  /** Whose car it is, so our own and a driver's aren't mixed up. */
  const ownerOf = (vehicle: VehicleOption) => {
    const driver = drivers.data?.find((d) => d.id === vehicle.driverId);
    return vehicle.ownership === "DRIVER" && driver
      ? fullName(driver)
      : t(`vehicles.ownerships.${vehicle.ownership}`);
  };

  /** A rented car names its own line. */
  const onVehicleChange = (index: number, vehicleId: string | null) => {
    const vehicle = vehicles.data?.find((v) => v.id === vehicleId);
    const patch: Partial<BookingItemPayload> = { vehicleId };
    if (isRental && vehicle && !value[index].title.trim()) {
      patch.title = `${vehicle.brand} ${vehicle.model}`;
    }
    update(index, patch);
  };

  const tourText = (tourId: string | null | undefined) =>
    pickLocalization(
      tours.data?.find((tour) => tour.id === tourId)?.localizations,
      locale
    );

  /** Choosing a tour copies its programme, unless someone wrote their own. */
  const onTourChange = (index: number, tourId: string | null) => {
    const item = value[index];
    const tour = tourText(tourId);
    const patch: Partial<BookingItemPayload> = { tourId };
    if (tour?.name && !item.title.trim()) patch.title = tour.name;
    const written = item.program?.trim();
    if (!written || written === tourProgram(tourText(item.tourId))) {
      patch.program = tourProgram(tour) || null;
    }
    update(index, patch);
  };

  const numberInput = (
    index: number,
    field: "salePrice" | "costPrice" | "tipAmount",
    label: string
  ) => (
    <label className="block">
      <span className="mb-1 block text-xs font-semibold uppercase tracking-wide text-gray-500">
        {label} ({currency})
      </span>
      <DecimalInput
        value={value[index][field]}
        onChange={(amount) => update(index, { [field]: amount })}
        disabled={disabled}
        className={cn(adminInputClass, "h-10 text-end tabular-nums")}
      />
    </label>
  );

  /** First and last day of a line that isn't a hotel stay. */
  const serviceDates = (index: number) => {
    const item = value[index];
    const length = duration(
      item.serviceDate,
      item.endDate,
      item.type === "TOUR" ? undefined : "days"
    );
    return (
      <>
        <label className="block">
          <span className="mb-1 block text-xs font-semibold uppercase tracking-wide text-gray-500">
            {t("bookings.serviceDate")}
          </span>
          <Input
            type="date"
            value={item.serviceDate ?? ""}
            onChange={(e) =>
              update(index, { serviceDate: e.target.value || null })
            }
            disabled={disabled}
            className={cn(adminInputClass, "h-10 bg-white")}
          />
        </label>
        <label className="block">
          <span className="mb-1 block text-xs font-semibold uppercase tracking-wide text-gray-500">
            {t("bookings.endDate")}
          </span>
          <Input
            type="date"
            value={item.endDate ?? ""}
            min={item.serviceDate ?? undefined}
            onChange={(e) => update(index, { endDate: e.target.value || null })}
            disabled={disabled}
            className={cn(adminInputClass, "h-10 bg-white")}
          />
          {length && (
            <span className="mt-1 block text-xs text-gray-500">{length}</span>
          )}
        </label>
      </>
    );
  };

  return (
    <div className="space-y-3">
      {value.length === 0 && (
        <p className="rounded-xl border border-dashed border-gray-200 p-4 text-center text-sm text-gray-500">
          {t("bookings.noItems")}
        </p>
      )}

      {value.map((item, index) => {
        const profit =
          (Number(item.salePrice ?? 0) || 0) -
          (Number(item.costPrice ?? 0) || 0);
        return (
          <div
            key={index}
            className="rounded-xl border border-gray-200 bg-gray-50/50 p-3"
          >
            <div className="mb-2 flex flex-wrap items-center gap-2">
              <div className="flex shrink-0 flex-col">
                <button
                  type="button"
                  aria-label={t("hotels.moveUp")}
                  disabled={disabled || index === 0}
                  onClick={() => move(index, -1)}
                  className="text-gray-300 transition-colors hover:text-brand-green disabled:opacity-30"
                >
                  <ChevronUp className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  aria-label={t("hotels.moveDown")}
                  disabled={disabled || index === value.length - 1}
                  onClick={() => move(index, 1)}
                  className="text-gray-300 transition-colors hover:text-brand-green disabled:opacity-30"
                >
                  <ChevronDown className="h-4 w-4" />
                </button>
              </div>

              <Select
                value={item.type}
                onValueChange={(next) =>
                  update(index, { type: next as BookingItemType })
                }
                disabled={disabled}
              >
                <SelectTrigger className="h-10 w-44 rounded-xl border-gray-200 bg-white">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {allowed.map((type) => (
                    <SelectItem key={type} value={type}>
                      {t(`bookings.itemTypes.${type}`)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>

              <Input
                value={item.title}
                onChange={(e) => update(index, { title: e.target.value })}
                placeholder={t("bookings.itemTitle")}
                disabled={disabled}
                maxLength={200}
                className={cn(
                  adminInputClass,
                  "h-10 min-w-[12rem] flex-1 bg-white"
                )}
              />

              <Button
                type="button"
                variant="ghost"
                size="icon"
                disabled={disabled}
                onClick={() => remove(index)}
                aria-label={t("common.delete")}
                className="shrink-0 text-gray-400 hover:bg-red-50 hover:text-red-600"
              >
                <Trash2 />
              </Button>
            </div>

            {/* Fields that depend on what the line is */}
            {item.type === "HOTEL" && (
              <div className="mb-2 grid gap-2 sm:grid-cols-2 lg:grid-cols-6">
                <HotelField
                  item={item}
                  hotels={hotels.data ?? []}
                  onSelect={(hotelId) => onHotelChange(index, hotelId)}
                  onChange={(patch) => update(index, patch)}
                  disabled={disabled}
                  className="sm:col-span-2 lg:col-span-3"
                />
                <RoomTypeField
                  value={item.roomType}
                  hotel={hotels.data?.find((h) => h.id === item.hotelId)}
                  onChange={(roomType) => update(index, { roomType })}
                  disabled={disabled}
                  className="lg:col-span-2"
                />
                <label className="block">
                  <span className="mb-1 block text-xs font-semibold uppercase tracking-wide text-gray-500">
                    {t("bookings.roomNumber")}
                  </span>
                  <Input
                    value={item.roomNumber ?? ""}
                    onChange={(e) =>
                      update(index, { roomNumber: e.target.value })
                    }
                    disabled={disabled}
                    maxLength={40}
                    className={cn(adminInputClass, "h-10 bg-white")}
                  />
                </label>
                <label className="block lg:col-span-3">
                  <span className="mb-1 block text-xs font-semibold uppercase tracking-wide text-gray-500">
                    {t("bookings.checkIn")}
                  </span>
                  <Input
                    type="date"
                    value={item.checkIn ?? ""}
                    onChange={(e) =>
                      update(index, { checkIn: e.target.value || null })
                    }
                    disabled={disabled}
                    className={cn(adminInputClass, "h-10 bg-white")}
                  />
                </label>
                <label className="block lg:col-span-3">
                  <span className="mb-1 block text-xs font-semibold uppercase tracking-wide text-gray-500">
                    {t("bookings.checkOut")}
                  </span>
                  <Input
                    type="date"
                    value={item.checkOut ?? ""}
                    min={item.checkIn ?? undefined}
                    onChange={(e) =>
                      update(index, { checkOut: e.target.value || null })
                    }
                    disabled={disabled}
                    className={cn(adminInputClass, "h-10 bg-white")}
                  />
                  {item.checkOut && (
                    <span className="mt-1 block text-xs text-gray-500">
                      {duration(item.checkIn, item.checkOut, "nights")}
                    </span>
                  )}
                </label>
              </div>
            )}

            {(item.type === "VEHICLE" ||
              item.type === "TRANSFER" ||
              item.type === "TOUR" ||
              item.type === "GUIDE") && (
              <div className="mb-2 grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
                {!isRental && (
                  <label className="block">
                    <span className="mb-1 block text-xs font-semibold uppercase tracking-wide text-gray-500">
                      {t("vehicles.driver")}
                    </span>
                    <Select
                      value={item.driverId ?? "__none__"}
                      onValueChange={(next) =>
                        onDriverChange(index, next === "__none__" ? "" : next)
                      }
                      disabled={disabled}
                    >
                      <SelectTrigger className="h-10 rounded-xl border-gray-200 bg-white">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent className="max-h-72">
                        <SelectItem value="__none__">
                          {t("vehicles.noDriver")}
                        </SelectItem>
                        {(drivers.data ?? []).map((driver) => (
                          <SelectItem key={driver.id} value={driver.id}>
                            {fullName(driver)}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </label>
                )}
                <label className="block">
                  <span className="mb-1 block text-xs font-semibold uppercase tracking-wide text-gray-500">
                    {t("vehicles.vehicle")}
                  </span>
                  <Select
                    value={item.vehicleId ?? "__none__"}
                    onValueChange={(next) =>
                      onVehicleChange(index, next === "__none__" ? null : next)
                    }
                    disabled={disabled}
                  >
                    <SelectTrigger className="h-10 rounded-xl border-gray-200 bg-white">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent className="max-h-72">
                      <SelectItem value="__none__">
                        {t(
                          isRental ? "rental.notInList" : "bookings.noVehicle"
                        )}
                      </SelectItem>
                      {(vehicles.data ?? [])
                        .filter(
                          (vehicle) =>
                            isRental ||
                            !item.driverId ||
                            vehicle.driverId === item.driverId ||
                            // A company car has no driver of its own
                            !vehicle.driverId ||
                            vehicle.id === item.vehicleId
                        )
                        .map((vehicle) => (
                          <SelectItem key={vehicle.id} value={vehicle.id}>
                            {vehicle.brand} {vehicle.model}
                            {vehicle.year ? ` · ${vehicle.year}` : ""}
                            {isRental && ` · ${ownerOf(vehicle)}`}
                          </SelectItem>
                        ))}
                    </SelectContent>
                  </Select>
                </label>
                {item.type === "TOUR" && (
                  <label className="block">
                    <span className="mb-1 block text-xs font-semibold uppercase tracking-wide text-gray-500">
                      {t("nav.websiteTours")}
                    </span>
                    <Select
                      value={item.tourId ?? "__none__"}
                      onValueChange={(next) =>
                        onTourChange(index, next === "__none__" ? null : next)
                      }
                      disabled={disabled}
                    >
                      <SelectTrigger className="h-10 rounded-xl border-gray-200 bg-white">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent className="max-h-72">
                        <SelectItem value="__none__">
                          {t("bookings.noTour")}
                        </SelectItem>
                        {(tours.data ?? []).map((tour) => (
                          <SelectItem key={tour.id} value={tour.id}>
                            {pickLocalization(tour.localizations, locale)
                              ?.name ?? tour.id}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </label>
                )}
                {!isRental && serviceDates(index)}
                {!isRental && item.driverId && (
                  <div>
                    {numberInput(index, "tipAmount", t("bookings.tip"))}
                    <p className="mt-1 text-xs text-gray-500">
                      {t("bookings.tipHint")}
                    </p>
                  </div>
                )}
              </div>
            )}
            {item.vehicleId && (
              <div className="mb-2 empty:hidden">
                {/* A rental needs the car to itself; other trips can share it */}
                <VehicleConflicts
                  vehicleId={item.vehicleId}
                  from={isRental ? startDate : item.serviceDate || startDate}
                  to={
                    isRental
                      ? endDate
                      : item.endDate || (item.serviceDate ? null : endDate)
                  }
                  excludeId={bookingId}
                  type={isRental ? undefined : "RENTAL"}
                />
              </div>
            )}

            {/* Also on a line that was a tour before its type changed */}
            {(item.type === "TOUR" || item.program) && (
              <div className="mb-2">
                <div className="mb-1 flex flex-wrap items-center justify-between gap-2">
                  <label
                    htmlFor={`item-program-${index}`}
                    className="text-xs font-semibold uppercase tracking-wide text-gray-500"
                  >
                    {t("bookings.program")}
                  </label>
                  {item.tourId &&
                    tourProgram(tourText(item.tourId)) !==
                      (item.program?.trim() ?? "") && (
                      <button
                        type="button"
                        disabled={disabled || !tours.data}
                        onClick={() =>
                          update(index, {
                            program: tourProgram(tourText(item.tourId)) || null,
                          })
                        }
                        className="text-xs font-semibold text-brand-green hover:underline disabled:opacity-50"
                      >
                        {t("bookings.programFromTour")}
                      </button>
                    )}
                </div>
                <Textarea
                  id={`item-program-${index}`}
                  value={item.program ?? ""}
                  onChange={(e) => update(index, { program: e.target.value })}
                  placeholder={t("bookings.programHint")}
                  rows={item.program ? 6 : 2}
                  maxLength={PROGRAM_MAX_LENGTH}
                  dir="auto"
                  disabled={disabled}
                  className="rounded-xl border-gray-200 bg-white"
                />
              </div>
            )}

            {(item.type === "INSURANCE" ||
              item.type === "SIM_CARD" ||
              item.type === "OTHER") && (
              <div className="mb-2 grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
                {serviceDates(index)}
              </div>
            )}

            <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
              {!costsOnly &&
                numberInput(index, "salePrice", t("bookings.salePrice"))}
              {numberInput(index, "costPrice", t("bookings.costPrice"))}
              {!costsOnly && (
                <div className="flex items-end">
                  <p
                    className={cn(
                      "w-full rounded-xl border border-dashed px-3 py-2 text-end text-sm font-semibold tabular-nums",
                      profit < 0
                        ? "border-red-200 bg-red-50 text-red-600"
                        : "border-gray-200 text-gray-700"
                    )}
                  >
                    <span className="float-start text-xs font-normal uppercase tracking-wide text-gray-400">
                      {t("bookings.itemProfit")}
                    </span>
                    {formatNumber(profit, locale, {
                      minimumFractionDigits: 2,
                      maximumFractionDigits: 2,
                    })}
                  </p>
                </div>
              )}
              <label className={cn("block", costsOnly && "lg:col-span-3")}>
                <span className="mb-1 block text-xs font-semibold uppercase tracking-wide text-gray-500">
                  {t("common.notes")}
                </span>
                <Input
                  value={item.notes ?? ""}
                  onChange={(e) => update(index, { notes: e.target.value })}
                  disabled={disabled}
                  maxLength={1000}
                  className={cn(adminInputClass, "h-10 bg-white")}
                />
              </label>
            </div>
          </div>
        );
      })}

      <div className="flex flex-wrap gap-2">
        {allowed.map((type) => (
          <Button
            key={type}
            type="button"
            variant="outline"
            size="sm"
            disabled={disabled}
            onClick={() => onChange([...value, emptyItem(type)])}
          >
            <Plus />
            {t(`bookings.itemTypes.${type}`)}
          </Button>
        ))}
      </div>
    </div>
  );
}
