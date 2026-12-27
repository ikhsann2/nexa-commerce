"use client";

import { Menu as MenuIcon } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { ButtonLink, IconButton } from "@/components/ui/button";
import { Sheet } from "@/components/ui/overlay";
import { Logo } from "@/components/layout/logo";
import { cn } from "@/lib/cn";
import { container } from "./container";

const LINKS = [
  { href: "/features", label: "Fitur" },
  { href: "/pricing", label: "Harga" },
  { href: "/about", label: "Tentang" },
  { href: "/contact", label: "Kontak" },
];

export function SiteHeader() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  return (
    <header className="sticky top-0 z-40 border-b bg-white">
      <a href="#konten" className="sr-only z-70 rounded-control bg-navy px-4 py-2 text-white focus:not-sr-only focus:fixed focus:top-3 focus:left-3">Langsung ke isi</a>
      <div className={cn(container, "flex h-16 items-center gap-8")}>
        <Link href="/" className="rounded-control" aria-label="Nexa Commerce, beranda"><Logo /></Link>
        <nav aria-label="Navigasi situs" className="flex gap-1 max-md:hidden">
          {LINKS.map((link) => <Link key={link.href} href={link.href} aria-current={pathname === link.href ? "page" : undefined} className={cn("rounded-control px-3 py-2 text-sm hover:text-ink", pathname === link.href ? "font-medium text-ink" : "text-body")}>{link.label}</Link>)}
        </nav>
        <div className="ml-auto flex items-center gap-2">
          <ButtonLink href="/login" variant="ghost" className="max-md:hidden">Masuk</ButtonLink>
          <ButtonLink href="/register" variant="primary" className="max-[380px]:hidden">Coba demo</ButtonLink>
          <IconButton label="Buka menu" className="md:hidden" onClick={() => setOpen(true)}><MenuIcon className="!size-5" /></IconButton>
        </div>
      </div>
      <Sheet open={open} onOpenChange={setOpen} title="Menu" className="sm:max-w-sm">
        <nav aria-label="Menu situs" className="flex flex-col p-5">
          {[{ href: "/", label: "Beranda" }, ...LINKS].map((link) => <Link key={link.href} href={link.href} onClick={() => setOpen(false)} aria-current={pathname === link.href ? "page" : undefined} className="border-b py-4 text-lg font-medium aria-[current=page]:text-brand-strong">{link.label}</Link>)}
          <ButtonLink href="/register" variant="primary" size="lg" className="mt-6">Coba demo</ButtonLink>
          <ButtonLink href="/login" size="lg" className="mt-3">Masuk</ButtonLink>
        </nav>
      </Sheet>
    </header>
  );
}

export function SiteFooter() {
  const groups = [
    { title: "Produk", links: [["/features", "Fitur"], ["/pricing", "Harga"], ["/login", "Masuk"], ["/register", "Coba demo"]] },
    { title: "Perusahaan", links: [["/about", "Tentang"], ["/contact", "Kontak"]] },
    { title: "Ketentuan", links: [["/privacy", "Privasi"], ["/terms", "Syarat layanan"]] },
  ];
  return (
    <footer className="border-t">
      <div className={cn(container, "grid gap-10 py-12 md:grid-cols-[1.4fr_2fr]")}>
        <div><Logo /><p className="mt-4 max-w-xs text-sm text-muted">Dari chat pertama sampai pesanan selesai. Produk masih dalam pengembangan dan belum melayani pelanggan nyata.</p></div>
        <div className="grid grid-cols-2 gap-8 sm:grid-cols-3">
          {groups.map((group) => <nav key={group.title} aria-label={group.title}><h2 className="text-sm font-semibold">{group.title}</h2><ul className="mt-2">{group.links.map(([href, label]) => <li key={href}><Link href={href!} className="inline-block rounded-control py-1.5 text-sm text-body hover:text-ink hover:underline">{label}</Link></li>)}</ul></nav>)}
        </div>
      </div>
      <p className={cn(container, "border-t py-5 text-sm text-muted")}>© 2026 Nexa Commerce. WhatsApp, Instagram, dan Midtrans adalah merek milik pemiliknya masing-masing.</p>
    </footer>
  );
}
