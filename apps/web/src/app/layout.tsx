import type { Metadata, Viewport } from "next";
import { GeistSans } from "geist/font/sans";
import type { ReactNode } from "react";
import { Providers } from "./providers";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:4100"),
  title: { default: "Nexa Commerce: dari chat pertama sampai pesanan selesai", template: "%s | Nexa Commerce" },
  description: "Asisten penjualan AI untuk toko online. Menjawab chat dengan harga dan stok yang benar, membuat pesanan, dan memastikan pembayaran sudah masuk.",
  applicationName: "Nexa Commerce",
  openGraph: { type: "website", locale: "id_ID", siteName: "Nexa Commerce" },
};

export const viewport: Viewport = { width: "device-width", initialScale: 1, viewportFit: "cover", themeColor: "#ffffff" };

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="id" className={GeistSans.variable}>
      <body>
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
