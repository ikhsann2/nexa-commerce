import type { ReactNode } from "react";
import { SiteFooter, SiteHeader } from "@/components/marketing/site-chrome";

export default function MarketingLayout({ children }: { children: ReactNode }) {
  return (
    <>
      <SiteHeader />
      <main id="konten" tabIndex={-1} className="outline-none">{children}</main>
      <SiteFooter />
    </>
  );
}
