import AdminPage from "@/src/components/admin/access/AdminPage";
import BookingsListView from "@/src/components/admin/bookings/BookingsListView";
import { BOOKING_MODULES } from "@/src/types/admin/bookings.types";

export default function Page() {
  return (
    <AdminPage
      requires={{
        anyOf: BOOKING_MODULES,
        action: "view",
      }}
    >
      <BookingsListView />
    </AdminPage>
  );
}
