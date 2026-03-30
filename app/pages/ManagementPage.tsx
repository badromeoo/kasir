import { usePOS } from "@/context/POSContext";
import Login from "./Login";
import Management from "./Management";
import AppLayout from "@/components/AppLayout";

export default function ManagementPage() {
  const { isLoggedIn } = usePOS();
  if (!isLoggedIn) return <Login />;
  return <AppLayout><Management /></AppLayout>;
}
