import AdminPage from "@/src/components/admin/access/AdminPage";
import MyEarningsView from "@/src/components/admin/earnings/MyEarningsView";

export default function Page() {
  return (
    <AdminPage requires="authenticated">
      <MyEarningsView />
    </AdminPage>
  );
}
