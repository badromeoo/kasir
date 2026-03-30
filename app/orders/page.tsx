"use client";

import { usePOS } from "@/context/POSContext";
import Login from "../pages/Login";
import ActiveOrders from "../pages/ActiveOrders";
import AppLayout from "@/components/AppLayout";

export default function OrdersRoutePage() {
  const { isLoggedIn } = usePOS();
  if (!isLoggedIn) return <Login />;
  return (
    <AppLayout>
      <ActiveOrders />
    </AppLayout>
  );
}
