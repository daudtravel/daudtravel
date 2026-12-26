import type { BookingStatus, BookingType } from "./bookings.types";
import type { CurrencyCode } from "./currency.types";

/** A booking the signed-in person entered or earns a commission on. */
export interface EarningsBooking {
  id: string;
  number: number;
  type: BookingType;
  status: BookingStatus;
  touristName: string;
  startDate: string;
  endDate: string | null;
  /** Currency of `earned`, `paid` and `unpaid` on this row. */
  currency: CurrencyCode;
  enteredByMe: boolean;
  /** Whether their role lets them open it. */
  canOpen: boolean;
  earned: number;
  paid: number;
  unpaid: number;
}

export interface MyEarnings {
  /** Null while nobody linked this person to a partner record. */
  partner: { id: string; name: string } | null;
  displayCurrency: CurrencyCode;
  count: number;
  earned: number;
  paid: number;
  unpaid: number;
  /** Still to be paid for every month. */
  unpaidTotal: number;
  bookings: EarningsBooking[];
}
