import Link from "next/link";
import type { ReactNode } from "react";
import { Logo } from "@/components/layout/logo";
import { TrailSteps } from "@/components/ui/order-trail";

export default function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <div className="grid min-h-dvh lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
      <div className="flex flex-col px-5 py-6 sm:px-10">
        <Link href="/" className="self-start rounded-control" aria-label="Nexa Commerce, beranda"><Logo /></Link>
        <main className="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center py-12">{children}</main>
      </div>
      <aside aria-label="Tentang Nexa" className="hidden flex-col justify-between bg-navy p-14 text-white lg:flex">
        <TrailSteps progress={3} inverse className="-mx-6" />
        <div className="max-w-md">
          <p className="text-3xl leading-tight font-semibold tracking-tight">Pesanan bergerak sendiri. Keputusan tetap di tangan Anda.</p>
          <p className="mt-4 text-line-strong">Coba balas chat sebagai pembeli, setujui pesanan, lalu lihat stok dan pendapatannya berubah.</p>
        </div>
      </aside>
    </div>
  );
}
