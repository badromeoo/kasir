"use client";

import { ReactNode } from "react";
import { POSProvider } from "@/context/POSContext";
import { Toaster } from "@/components/ui/toaster";
import { Toaster as SonnerToaster } from "sonner";
import { TooltipProvider } from "@/components/ui/tooltip";

export default function Providers({ children }: { children: ReactNode }) {
  return (
    <TooltipProvider>
      <POSProvider>
        <Toaster />
        <SonnerToaster />
        {children}
      </POSProvider>
    </TooltipProvider>
  );
}
