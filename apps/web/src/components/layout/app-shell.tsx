"use client";

import { Bell, ChevronsUpDown, Ellipsis, FlaskConical, LogOut, PanelLeft, RotateCcw, Search, ShieldCheck, Unplug } from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import { useEffect, useState, type ReactNode } from "react";
import { toast } from "sonner";
import { Avatar } from "@/components/ui/display";
import { ButtonLink, IconButton } from "@/components/ui/button";
import { Menu, MenuItem, MenuLabel, MenuSeparator, Popover, Sheet } from "@/components/ui/overlay";
import { EmptyState } from "@/components/ui/states";
import { ROLE_LABEL, ROLES, can } from "@/domain/permissions";
import type { AttentionItem } from "@/domain/attention";
import type { Role } from "@/domain/types";
import { useAttention } from "@/hooks/use-attention";
import { useCommand, useResource } from "@/hooks/use-data";
import { cn } from "@/lib/cn";
import { ago } from "@/lib/format";
import { demoGateway } from "@/services";
import { CommandPalette } from "./command-palette";
import { Logo, LogoMark } from "./logo";
import { MOBILE_PRIORITY, NAV, NAV_ITEMS, type NavItem } from "./nav";

const isActive = (pathname: string, href: string) => pathname === href || pathname.startsWith(`${href}/`);
const countFor = (item: NavItem, attention: AttentionItem[] = []) => (item.badge ? attention.filter((entry) => item.badge!.includes(entry.kind)).length : 0);

export function AppShell({ children }: { children: ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const session = useResource("session").data;
  const settings = useResource("settings").data;
  const attention = useAttention();
  const [collapsed, setCollapsed] = useState(false);
  const [searching, setSearching] = useState(false);
  const [moreOpen, setMoreOpen] = useState(false);

  useEffect(() => {
    if (session && !session.signedIn) router.replace("/login");
  }, [router, session]);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key.toLowerCase() === "k" && (event.metaKey || event.ctrlKey)) {
        event.preventDefault();
        setSearching((open) => !open);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  if (!session?.signedIn) {
    return <div role="status" aria-label="Membuka ruang kerja" className="grid min-h-dvh place-items-center text-navy"><LogoMark className="size-9 animate-shimmer" /></div>;
  }

  const { role } = session;
  const current = NAV_ITEMS.find((item) => isActive(pathname, item.href));
  const allowed = !current || can(role, current.area);
  const permitted = NAV_ITEMS.filter((item) => can(role, item.area));
  const home = permitted[0]!;
  const bottom = MOBILE_PRIORITY.map((href) => permitted.find((item) => item.href === href)).filter((item) => item !== undefined).slice(0, 4);
  const moreBadge = permitted.filter((item) => !bottom.includes(item)).reduce((sum, item) => sum + countFor(item, attention), 0);
  const fullHeight = pathname === "/inbox";

  const navGroups = (compact: string, onNavigate?: () => void) =>
    NAV.map((group) => {
      const items = group.items.filter((item) => can(role, item.area));
      if (!items.length) return null;
      return (
        <div key={group.title}>
          <p className={cn("px-2.5 pb-1 text-xs text-muted", compact)}>{group.title}</p>
          <ul>
            {items.map((item) => {
              const active = isActive(pathname, item.href);
              const count = countFor(item, attention);
              return (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    onClick={onNavigate}
                    aria-current={active ? "page" : undefined}
                    title={item.label}
                    className={cn("relative flex h-11 items-center gap-2.5 rounded-control px-2.5 text-sm md:h-8.5", active ? "bg-white font-medium text-ink shadow-[0_0_0_1px_var(--color-line)]" : "text-body hover:bg-sunken hover:text-ink")}
                  >
                    <item.icon className={cn("size-4.5 shrink-0", active ? "text-brand" : "text-muted")} strokeWidth={1.75} aria-hidden />
                    <span className={cn("flex-1 truncate", compact)}>{item.label}</span>
                    {count > 0 && (
                      <>
                        <span className={cn("text-xs font-medium text-brand-strong tnum", compact)}>{count}<span className="sr-only"> perlu tindakan</span></span>
                        <span aria-hidden className={cn("absolute top-1.5 left-6 size-1.5 rounded-full bg-brand", collapsed ? "" : "lg:hidden", !compact && "hidden")} />
                      </>
                    )}
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      );
    });

  const compact = collapsed ? "sr-only" : "max-lg:sr-only";

  return (
    <div className="flex min-h-dvh bg-canvas">
      <a href="#konten" className="sr-only z-70 rounded-control bg-navy px-4 py-2 text-white focus:not-sr-only focus:fixed focus:top-3 focus:left-3">Langsung ke isi</a>

      <aside className={cn("no-print sticky top-0 hidden h-dvh shrink-0 flex-col border-r md:flex", collapsed ? "w-15" : "w-15 lg:w-58")}>
        <div className="flex h-14 items-center px-3.5">
          <Link href={home.href} aria-label="Nexa Commerce, halaman utama" className="rounded-control">
            {collapsed ? <LogoMark className="text-navy" /> : <><LogoMark className="text-navy lg:hidden" /><Logo className="max-lg:hidden" /></>}
          </Link>
        </div>
        <nav aria-label="Navigasi utama" className="flex-1 space-y-4 overflow-y-auto px-2.5 py-2">{navGroups(compact)}</nav>
        <div className="border-t p-2.5">
          <AccountMenu compact={compact} role={role} />
        </div>
      </aside>

      <div className={cn("flex min-w-0 flex-1 flex-col bg-white", fullHeight && "h-dvh")}>
        <header className="no-print sticky top-0 z-30 flex h-14 shrink-0 items-center gap-1 border-b bg-white px-2 sm:px-4 md:gap-2">
          <Link href={home.href} aria-label="Nexa Commerce, halaman utama" className="grid size-11 place-items-center rounded-control md:hidden"><LogoMark className="size-6 text-navy" /></Link>
          <IconButton label={collapsed ? "Lebarkan navigasi" : "Kecilkan navigasi"} onClick={() => setCollapsed(!collapsed)} className="max-lg:hidden"><PanelLeft /></IconButton>
          <p className="truncate text-sm font-semibold md:hidden">{settings?.storeName}</p>
          <button type="button" onClick={() => setSearching(true)} className="hidden h-9 w-full max-w-sm items-center gap-2 rounded-control border border-line-strong px-3 text-sm text-muted hover:border-control md:flex">
            <Search className="size-4" aria-hidden />
            Cari pesanan, pelanggan, produk
            <kbd className="ml-auto font-sans text-xs text-muted">Ctrl K</kbd>
          </button>
          <div className="ml-auto flex items-center gap-0.5 md:gap-1">
            <IconButton label="Cari" onClick={() => setSearching(true)} className="md:hidden"><Search /></IconButton>
            <DemoMenu />
            <Notifications items={attention} />
          </div>
        </header>
        <main id="konten" tabIndex={-1} className={cn("min-w-0 flex-1 outline-none", fullHeight ? "min-h-0 pb-16 md:pb-0" : "pb-24 md:pb-12")}>
          {allowed ? children : (
            <EmptyState icon={ShieldCheck} title="Halaman ini di luar akses peran Anda" action={<ButtonLink href={home.href} variant="primary">Buka {home.label}</ButtonLink>}>
              {ROLE_LABEL[role]} tidak dapat membuka {current?.label}. Minta Pemilik toko mengubah peran bila Anda memerlukannya.
            </EmptyState>
          )}
        </main>
      </div>

      <nav aria-label="Navigasi ponsel" className="no-print fixed inset-x-0 bottom-0 z-30 flex border-t bg-white safe-bottom md:hidden">
        {bottom.map((item) => {
          const active = isActive(pathname, item.href);
          const count = countFor(item, attention);
          return (
            <Link key={item.href} href={item.href} aria-current={active ? "page" : undefined} className={cn("relative flex h-16 min-w-0 flex-1 flex-col items-center justify-center gap-1 text-xs -outline-offset-2", active ? "font-medium text-brand-strong" : "text-body")}>
              <item.icon className="size-5.5" strokeWidth={1.75} aria-hidden />
              {item.label}
              {count > 0 && <span className="absolute top-2 left-1/2 ml-2 grid h-4 min-w-4 place-items-center rounded-full bg-brand px-1 text-[0.625rem] leading-none font-semibold text-white">{count}<span className="sr-only"> perlu tindakan</span></span>}
            </Link>
          );
        })}
        <button type="button" onClick={() => setMoreOpen(true)} className={cn("relative flex h-16 flex-1 flex-col items-center justify-center gap-1 text-xs -outline-offset-2", current && !bottom.includes(current) ? "font-medium text-brand-strong" : "text-body")}>
          <Ellipsis className="size-5.5" strokeWidth={1.75} aria-hidden />
          Lainnya
          {moreBadge > 0 && <span className="absolute top-2 left-1/2 ml-2 size-2 rounded-full bg-brand" aria-hidden />}
        </button>
      </nav>

      <Sheet open={moreOpen} onOpenChange={setMoreOpen} title="Semua halaman">
        <nav aria-label="Semua halaman" className="space-y-5 bg-canvas p-4">{navGroups("", () => setMoreOpen(false))}</nav>
        <div className="border-t p-4"><AccountMenu compact="" role={role} /></div>
      </Sheet>
      <CommandPalette open={searching} onOpenChange={setSearching} role={role} />
    </div>
  );
}

function AccountMenu({ compact, role }: { compact: string; role: Role }) {
  const router = useRouter();
  const settings = useResource("settings").data;
  const members = useResource("members").data;
  const changeRole = useCommand("session.role", { success: (_, input) => `Sekarang melihat sebagai ${ROLE_LABEL[input.role]}` });
  const signOut = useCommand("session.signOut", { onSuccess: () => router.push("/login") });
  const name = members?.find((member) => member.role === role)?.name ?? settings?.accountName ?? "";
  return (
    <Menu
      align="start"
      trigger={
        <button type="button" className="relative flex w-full items-center gap-2.5 rounded-control p-1 text-left hover:bg-sunken">
          <span className="sr-only">Akun {name}, </span>
          <Avatar name={name || "N"} className="size-8 bg-navy text-white" />
          <span className={cn("min-w-0 flex-1", compact)}>
            <span className="block truncate text-sm font-medium">{settings?.storeName}</span>
            <span className="block truncate text-xs text-muted">{ROLE_LABEL[role]}</span>
          </span>
          <ChevronsUpDown className={cn("size-4 text-muted", compact && "max-lg:hidden", compact === "sr-only" && "hidden")} aria-hidden />
        </button>
      }
    >
      <MenuLabel>Lihat demo sebagai</MenuLabel>
      {ROLES.map((option) => (
        <MenuItem key={option} onSelect={() => changeRole.mutate({ role: option })} disabled={option === role}>
          {ROLE_LABEL[option]}
          {option === role && <span className="ml-auto text-xs text-muted">Aktif</span>}
        </MenuItem>
      ))}
      <MenuSeparator />
      <MenuItem onSelect={() => signOut.mutate({})}><LogOut />Keluar</MenuItem>
    </Menu>
  );
}

function DemoMenu() {
  const client = useQueryClient();
  const [outage, setOutage] = useState(demoGateway.outage);
  return (
    <Menu
      className="w-72"
      trigger={
        <button type="button" className="inline-flex h-11 items-center gap-1.5 rounded-control px-2.5 text-sm font-medium text-warning-ink hover:bg-warning-soft md:h-9">
          <FlaskConical className="size-4" aria-hidden />
          <span className={outage ? "" : "max-[400px]:sr-only"}>{outage ? "Gangguan" : "Data demo"}</span>
        </button>
      }
    >
      <p className="px-2.5 pt-2 pb-1.5 text-sm text-body">Semua data di sini contoh dan tersimpan di browser ini saja. Belum ada WhatsApp atau Midtrans yang terhubung.</p>
      <MenuSeparator />
      <MenuItem onSelect={() => { demoGateway.reset(); void client.invalidateQueries(); toast.success("Data demo kembali seperti semula"); }}><RotateCcw />Kembalikan data awal</MenuItem>
      <MenuItem onSelect={() => { demoGateway.outage = !outage; setOutage(!outage); void client.resetQueries({ predicate: (query) => !["session", "settings"].includes(String(query.queryKey[0])) }); }}><Unplug />{outage ? "Akhiri simulasi gangguan" : "Simulasikan gangguan server"}</MenuItem>
    </Menu>
  );
}

function Notifications({ items }: { items?: AttentionItem[] }) {
  const [open, setOpen] = useState(false);
  const count = items?.length ?? 0;
  return (
    <Popover
      open={open}
      onOpenChange={setOpen}
      className="w-96"
      trigger={
        <IconButton label={count ? `Notifikasi, ${count} perlu tindakan` : "Notifikasi"} className="relative">
          <Bell />
          {count > 0 && <span aria-hidden className="absolute top-2 right-2 size-2 rounded-full bg-brand ring-2 ring-white" />}
        </IconButton>
      }
    >
      <p className="border-b px-4 py-3 text-sm font-semibold">Perlu tindakan</p>
      {count === 0 ? (
        <p className="px-4 py-8 text-center text-sm text-muted">Tidak ada yang menunggu Anda saat ini.</p>
      ) : (
        <ul className="max-h-96 divide-y overflow-y-auto">
          {items!.map((item) => (
            <li key={item.id}>
              <Link href={item.href} onClick={() => setOpen(false)} className="block px-4 py-3 -outline-offset-2 hover:bg-canvas">
                <span className="flex justify-between gap-3 text-sm">
                  <span className="font-medium">{item.title}</span>
                  {item.at && <span className="shrink-0 text-xs text-muted">{ago(item.at)}</span>}
                </span>
                <span className="mt-0.5 block text-sm text-muted">{item.detail}</span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </Popover>
  );
}
