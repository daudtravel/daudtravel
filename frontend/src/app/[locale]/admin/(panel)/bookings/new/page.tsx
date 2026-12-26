import AdminPage from "@/src/components/admin/access/AdminPage";
import BookingFormView from "@/src/components/admin/bookings/BookingFormView";
import { BOOKING_MODULES } from "@/src/types/admin/bookings.types";

export default function Page() {
  return (
    <AdminPage
      requires={{
        anyOf: BOOKING_MODULES,
        action: "create",
      }}
    >
      <BookingFormView />
    </AdminPage>
  );
}
