"use client";

import { useTranslations } from "next-intl";
import Panel from "@/src/components/admin/common/Panel";
import type { BookingItem } from "@/src/types/admin/bookings.types";

/** What the client will visit, tour by tour; on the booking and the voucher. */
export default function BookingPrograms({ items }: { items: BookingItem[] }) {
  const t = useTranslations("admin");
  const tours = items.filter((item) => item.program);
  if (!tours.length) return null;

  return (
    <Panel title={t("bookings.program")}>
      <div className="space-y-4">
        {tours.map((item) => (
          <div key={item.id} dir="auto">
            <p className="font-semibold text-gray-900">{item.title}</p>
            <p className="mt-1 whitespace-pre-line text-sm text-gray-700">
              {item.program}
            </p>
          </div>
        ))}
      </div>
    </Panel>
  );
}
