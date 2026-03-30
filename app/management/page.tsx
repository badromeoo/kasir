"use client";

import { usePOS } from "@/context/POSContext";
import Login from "../pages/Login";
import Management from "../pages/Management";
import AppLayout from "@/components/AppLayout";

export default function ManagementRoutePage() {
  const { isLoggedIn } = usePOS();
  if (!isLoggedIn) return <Login />;
  return (
    <AppLayout>
      <Management />
    </AppLayout>
  );
}
