"use client";

import { usePOS } from "@/context/POSContext";
import Login from "./pages/Login";
import Dashboard from "./pages/Dashboard";
import AppLayout from "@/components/AppLayout";



export default function Page() {
  const { isLoggedIn } = usePOS();
  if (!isLoggedIn) return <Login />;
  return (
    <AppLayout>
      <Dashboard />
    </AppLayout>
  );
}
