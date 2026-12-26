import AdminPage from "@/src/components/admin/access/AdminPage";
import BookingDetailView from "@/src/components/admin/bookings/BookingDetailView";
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
        action: "view",
      }}
    >
      <BookingDetailView id={id} />
    </AdminPage>
  );
}
