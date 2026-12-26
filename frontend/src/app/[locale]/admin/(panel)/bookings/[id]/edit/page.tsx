import AdminPage from "@/src/components/admin/access/AdminPage";
import BookingFormView from "@/src/components/admin/bookings/BookingFormView";
import { BOOKING_MODULES } from "@/src/types/admin/bookings.types";

export default async function Page({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return (
    <AdminPage
      requires={{
        anyOf: BOOKING_MODULES,
        action: "edit",
      }}
    >
      <BookingFormView id={id} />
    </AdminPage>
  );
}
