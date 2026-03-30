import { usePOS } from "@/context/POSContext";
import Login from "./Login";
import OrderHistory from "./OrderHistory";
import AppLayout from "@/components/AppLayout";

export default function HistoryPage() {
  const { isLoggedIn } = usePOS();
  if (!isLoggedIn) return <Login />;
  return <AppLayout><OrderHistory /></AppLayout>;
}
