import { usePOS } from "@/context/POSContext";
import Login from "./Login";
import Dashboard from "./Dashboard";
import AppLayout from "@/components/AppLayout";

export default function Index() {
  const { isLoggedIn } = usePOS();
  if (!isLoggedIn) return <Login />;
  return <AppLayout><Dashboard /></AppLayout>;
}
