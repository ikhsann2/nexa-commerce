"use client";

import { Command } from "cmdk";
import { Search } from "lucide-react";
import { useRouter } from "next/navigation";
import { Dialog } from "radix-ui";
import { can } from "@/domain/permissions";
import { STATUS_LABEL } from "@/domain/orders";
import type { Role } from "@/domain/types";
import { useResource } from "@/hooks/use-data";
import { NAV_ITEMS } from "./nav";

const item = "flex min-h-11 cursor-pointer items-center gap-3 rounded-control px-3 text-sm data-[selected=true]:bg-sunken md:min-h-9 [&_svg]:size-4 [&_svg]:text-muted";
const group = "p-1.5 [&_[cmdk-group-heading]]:px-3 [&_[cmdk-group-heading]]:py-1.5 [&_[cmdk-group-heading]]:text-xs [&_[cmdk-group-heading]]:text-muted";

export function CommandPalette({ open, onOpenChange, role }: { open: boolean; onOpenChange: (open: boolean) => void; role: Role }) {
  const router = useRouter();
  const orders = useResource("orders").data ?? [];
  const customers = useResource("customers").data ?? [];
  const products = useResource("products").data ?? [];
  const go = (href: string) => {
    onOpenChange(false);
    router.push(href);
  };
  const nameOf = (id: string) => customers.find((customer) => customer.id === id)?.name ?? "Pelanggan";

  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 animate-fade bg-navy/45" />
        <Dialog.Content aria-describedby={undefined} className="fixed inset-x-3 top-3 z-50 mx-auto max-w-xl animate-pop overflow-hidden rounded-panel bg-white shadow-float sm:top-[14vh]">
          <Dialog.Title className="sr-only">Cari di Nexa Commerce</Dialog.Title>
          <Command label="Cari di Nexa Commerce" loop>
            <div className="flex items-center gap-3 border-b px-4">
              <Search className="size-4 shrink-0 text-muted" aria-hidden />
              <Command.Input autoFocus placeholder="Nomor pesanan, nama pelanggan, produk, atau halaman" className="h-13 w-full bg-transparent text-sm outline-none placeholder:text-muted" />
            </div>
            <Command.List className="max-h-[60dvh] overflow-y-auto">
              <Command.Empty className="px-4 py-10 text-center text-sm text-muted">Tidak ada yang cocok. Coba nomor pesanan seperti NX-2100.</Command.Empty>
              <Command.Group heading="Halaman" className={group}>
                {NAV_ITEMS.filter((entry) => can(role, entry.area)).map((entry) => (
                  <Command.Item key={entry.href} value={`halaman ${entry.label}`} onSelect={() => go(entry.href)} className={item}><entry.icon aria-hidden />{entry.label}</Command.Item>
                ))}
              </Command.Group>
              {can(role, "orders") && (
                <Command.Group heading="Pesanan" className={group}>
                  {orders.slice(0, 60).map((order) => (
                    <Command.Item key={order.id} value={`${order.number} ${nameOf(order.customerId)}`} onSelect={() => go(`/orders?id=${order.id}`)} className={item}>
                      <span className="w-20 font-medium tnum">{order.number}</span>
                      <span className="flex-1 truncate">{nameOf(order.customerId)}</span>
                      <span className="text-muted">{STATUS_LABEL[order.status]}</span>
                    </Command.Item>
                  ))}
                </Command.Group>
              )}
              {can(role, "customers") && (
                <Command.Group heading="Pelanggan" className={group}>
                  {customers.map((customer) => (
                    <Command.Item key={customer.id} value={`${customer.name} ${customer.phone}`} onSelect={() => go(`/customers?id=${customer.id}`)} className={item}><span className="flex-1">{customer.name}</span><span className="text-muted">{customer.city}</span></Command.Item>
                  ))}
                </Command.Group>
              )}
              {can(role, "products") && (
                <Command.Group heading="Produk" className={group}>
                  {products.map((product) => (
                    <Command.Item key={product.id} value={`${product.name} ${product.category}`} onSelect={() => go(`/products?id=${product.id}`)} className={item}><span className="flex-1">{product.name}</span><span className="text-muted">{product.category}</span></Command.Item>
                  ))}
                </Command.Group>
              )}
            </Command.List>
          </Command>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
