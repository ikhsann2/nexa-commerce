"use client";

import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { Field, Input, Select } from "@/components/ui/form";
import { Dialog } from "@/components/ui/overlay";
import type { Order } from "@/domain/types";
import { useCommand } from "@/hooks/use-data";

const COURIERS = ["JNE", "J&T Express", "SiCepat", "AnterAja", "Pos Indonesia", "Kurir toko"];

export function ShipDialog({ order, onClose }: { order: Order | null; onClose: () => void }) {
  return order ? <ShipForm key={order.id} order={order} onClose={onClose} /> : null;
}

function ShipForm({ order, onClose }: { order: Order; onClose: () => void }) {
  const [courier, setCourier] = useState(COURIERS[0]!);
  const [tracking, setTracking] = useState("");
  const [tried, setTried] = useState(false);
  const ship = useCommand("order.ship", { success: `${order.number} dikirim`, onSuccess: onClose });
  const valid = /^[A-Za-z0-9-]{6,}$/.test(tracking.trim());
  const submit = (event: FormEvent) => {
    event.preventDefault();
    setTried(true);
    if (valid) ship.mutate({ id: order.id, courier, tracking });
  };
  return (
    <Dialog open onOpenChange={(open) => !open && onClose()} title={`Kirim ${order.number}`} description={`${order.address}, ${order.city}`}
      footer={<><Button onClick={onClose}>Batal</Button><Button type="submit" form="ship-form" variant="primary" loading={ship.isPending}>Simpan resi</Button></>}>
      <form id="ship-form" onSubmit={submit} className="space-y-5" noValidate>
        <Field label="Kurir"><Select value={courier} onChange={(event) => setCourier(event.target.value)}>{COURIERS.map((name) => <option key={name}>{name}</option>)}</Select></Field>
        <Field label="Nomor resi" error={tried && !valid ? "Isi nomor resi, minimal 6 huruf atau angka." : undefined} hint="Stok fisik berkurang setelah resi disimpan">
          <Input value={tracking} onChange={(event) => setTracking(event.target.value)} autoComplete="off" autoCapitalize="characters" placeholder="Contoh: DEMO123456" />
        </Field>
      </form>
    </Dialog>
  );
}
