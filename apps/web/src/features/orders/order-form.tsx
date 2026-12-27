"use client";

import { Minus, Plus, Trash2 } from "lucide-react";
import { useState } from "react";
import { Button, IconButton } from "@/components/ui/button";
import { ProductThumb } from "@/components/ui/display";
import { Field, Input, Select, Textarea } from "@/components/ui/form";
import { Sheet } from "@/components/ui/overlay";
import { available, findZone, sellPrice, variantLabel } from "@/domain/catalog";
import type { Channel, PaymentMethod } from "@/domain/types";
import { useCommand, useResource } from "@/hooks/use-data";
import { rupiah } from "@/lib/format";

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  customerId?: string;
  channel?: Channel;
  conversationId?: string;
  onCreated?: (id: string) => void;
}

export function OrderForm(props: Props) {
  return props.open ? <OrderFormSheet {...props} /> : null;
}

function OrderFormSheet({ open, onOpenChange, customerId = "", channel = "whatsapp", conversationId, onCreated }: Props) {
  const products = useResource("products").data ?? [];
  const customers = useResource("customers").data ?? [];
  const zones = useResource("zones").data ?? [];
  const config = useResource("agentConfig").data;
  const initial = customers.find((entry) => entry.id === customerId);
  const [customer, setCustomer] = useState(customerId);
  const [city, setCity] = useState(initial?.city ?? "");
  const [address, setAddress] = useState(initial?.address ?? "");
  const [payment, setPayment] = useState<PaymentMethod>("gateway");
  const [discount, setDiscount] = useState("");
  const [items, setItems] = useState<{ variantId: string; qty: number }[]>([]);
  const [tried, setTried] = useState(false);
  const create = useCommand("order.create", {
    success: (result) => `Draf ${result.number} dibuat`,
    onSuccess: (result) => { onOpenChange(false); onCreated?.(result.id); },
  });

  const options = products.filter((product) => product.status === "active").flatMap((product) => product.variants.map((variant) => ({ product, variant, price: sellPrice(product, variant), stock: available(variant) })));
  const lines = items.map((item) => ({ ...item, ...options.find((option) => option.variant.id === item.variantId)! })).filter((line) => line.variant);
  const amount = lines.reduce((sum, line) => sum + line.price * line.qty, 0);
  const cut = Number(discount) || 0;
  const zone = findZone(zones, city);
  const errors = {
    customer: customer ? undefined : "Pilih pelanggan.",
    items: items.length ? undefined : "Tambahkan sedikitnya satu produk.",
    city: zone ? undefined : city ? `Belum ada tarif ke ${city}.` : "Pilih kota tujuan.",
    address: address.trim().length >= 8 ? undefined : "Tulis alamat lengkap.",
    discount: cut > amount ? "Diskon melebihi harga barang." : undefined,
  };
  const show = (key: keyof typeof errors) => (tried ? errors[key] : undefined);

  const pickCustomer = (id: string) => {
    const next = customers.find((entry) => entry.id === id);
    setCustomer(id);
    setCity(next?.city ?? "");
    setAddress(next?.address ?? "");
  };
  const submit = () => {
    setTried(true);
    if (Object.values(errors).some(Boolean)) return;
    create.mutate({ customerId: customer, channel, items, city, address: address.trim(), discount: cut, paymentMethod: payment, conversationId });
  };

  return (
    <Sheet
      open={open}
      onOpenChange={onOpenChange}
      title="Buat pesanan"
      description="Stok baru ditahan setelah pelanggan setuju"
      footer={
        <>
          <p className="mr-auto self-center text-sm max-sm:basis-full">Total <span className="font-semibold tnum">{rupiah(Math.max(0, amount - cut) + (zone?.price ?? 0))}</span></p>
          <Button onClick={() => onOpenChange(false)}>Batal</Button>
          <Button variant="primary" onClick={submit} loading={create.isPending}>Buat draf</Button>
        </>
      }
    >
      <div className="space-y-5 p-5">
        <Field label="Pelanggan" error={show("customer")}>
          <Select value={customer} onChange={(event) => pickCustomer(event.target.value)} disabled={Boolean(customerId)}>
            <option value="">Pilih pelanggan</option>
            {customers.map((entry) => <option key={entry.id} value={entry.id}>{entry.name}, {entry.city}</option>)}
          </Select>
        </Field>

        <div>
          <Field label="Tambah produk" error={show("items")}>
            <Select value="" onChange={(event) => { const id = event.target.value; if (id && !items.some((item) => item.variantId === id)) setItems([...items, { variantId: id, qty: 1 }]); }}>
              <option value="">Pilih produk dan varian</option>
              {options.map(({ product, variant, price, stock }) => (
                <option key={variant.id} value={variant.id} disabled={stock === 0}>{product.name} {variantLabel(variant)}, {rupiah(price)} ({stock ? `sisa ${stock}` : "habis"})</option>
              ))}
            </Select>
          </Field>
          {lines.length > 0 && (
            <ul className="mt-3 divide-y border-y">
              {lines.map((line) => {
                const change = (qty: number) => setItems(items.map((item) => (item.variantId === line.variantId ? { ...item, qty } : item)));
                return (
                  <li key={line.variantId} className="flex flex-wrap items-center gap-3 py-3">
                    <ProductThumb kind={line.product.kind} hex={line.variant.hex} photo={line.product.photo} name={line.product.name} />
                    <span className="min-w-36 flex-1 text-sm"><span className="block font-medium">{line.product.name}</span><span className="text-muted">{variantLabel(line.variant)}, {rupiah(line.price)}</span></span>
                    <span className="flex items-center">
                      <IconButton label={`Kurangi ${line.product.name}`} disabled={line.qty <= 1} onClick={() => change(line.qty - 1)}><Minus /></IconButton>
                      <span className="w-7 text-center text-sm font-medium tnum">{line.qty}</span>
                      <IconButton label={`Tambah ${line.product.name}`} disabled={line.qty >= line.stock} onClick={() => change(line.qty + 1)}><Plus /></IconButton>
                      <IconButton label={`Hapus ${line.product.name}`} onClick={() => setItems(items.filter((item) => item.variantId !== line.variantId))}><Trash2 /></IconButton>
                    </span>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        <div className="grid gap-5 sm:grid-cols-2">
          <Field label="Kota tujuan" error={show("city")} hint={zone && `Ongkir ${rupiah(zone.price)}, ${zone.eta}`}>
            <Select value={city} onChange={(event) => setCity(event.target.value)}>
              <option value="">Pilih kota</option>
              {zones.map((entry) => <optgroup key={entry.id} label={entry.name}>{entry.cities.map((name) => <option key={name}>{name}</option>)}</optgroup>)}
            </Select>
          </Field>
          <Field label="Cara bayar">
            <Select value={payment} onChange={(event) => setPayment(event.target.value as PaymentMethod)}>
              <option value="gateway">Tautan pembayaran</option>
              <option value="transfer">Transfer manual</option>
            </Select>
          </Field>
        </div>
        <Field label="Alamat lengkap" error={show("address")}><Textarea value={address} onChange={(event) => setAddress(event.target.value)} /></Field>
        <Field label="Diskon" optional error={errors.discount} hint={`Di atas ${config?.discountLimit ?? 5}% hanya bisa diberikan Pemilik atau Supervisor`}>
          <Input inputMode="numeric" placeholder="0" value={discount} onChange={(event) => setDiscount(event.target.value.replace(/\D/g, ""))} />
        </Field>
      </div>
    </Sheet>
  );
}
