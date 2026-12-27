"use client";

import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { useState, type ReactNode } from "react";
import { Toaster } from "sonner";

export function Providers({ children }: { children: ReactNode }) {
  const [client] = useState(() => new QueryClient({ defaultOptions: { queries: { retry: false, staleTime: 30_000, refetchOnWindowFocus: false } } }));
  return (
    <QueryClientProvider client={client}>
      {children}
      <Toaster
        position="bottom-right"
        offset={20}
        mobileOffset={{ bottom: 80, left: 12, right: 12 }}
        toastOptions={{ classNames: { toast: "!rounded-control !border-0 !bg-navy !text-white !shadow-float !font-sans !text-sm" } }}
      />
    </QueryClientProvider>
  );
}
