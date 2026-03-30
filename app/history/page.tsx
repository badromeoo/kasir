"use client";

import { usePOS } from "@/context/POSContext";
import Login from "../pages/Login";
import OrderHistory from "../pages/OrderHistory";
import AppLayout from "@/components/AppLayout";

export default function HistoryRoutePage() {
  const { isLoggedIn } = usePOS();
  if (!isLoggedIn) return <Login />;
  return (
    <AppLayout>
      <OrderHistory />
    </AppLayout>
  );
}
