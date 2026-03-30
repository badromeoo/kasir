import { usePOS } from "@/context/POSContext";
import Login from "./Login";
import ActiveOrders from "./ActiveOrders";
import AppLayout from "@/components/AppLayout";

export default function OrdersPage() {
  const { isLoggedIn } = usePOS();
  if (!isLoggedIn) return <Login />;
  return <AppLayout><ActiveOrders /></AppLayout>;
}
