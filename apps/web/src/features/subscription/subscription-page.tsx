"use client";

import { Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge, Notice, PageHeader } from "@/components/ui/display";
import { Confirm } from "@/components/ui/overlay";
import { Async } from "@/components/ui/states";
import { PLANS } from "@/domain/plans";
import { useCommand, useResource } from "@/hooks/use-data";
import { cn } from "@/lib/cn";
import { dateLong, number, rupiah } from "@/lib/format";

export function SubscriptionPage() {
  const plan = useResource("plan");
  const members = useResource("members");
  const products = useResource("products");
  const change = useCommand("plan.change", { success: "Paket diganti pada data demo" });
  return (
    <>
      <PageHeader title="Langganan" />
      <Async queries={[plan, members, products]}>
        {(current, memberList, productList) => {
          const active = PLANS.find((entry) => entry.id === current.id)!;
          const usage = [["Percakapan bulan ini", current.usage.conversations, active.conversations], ["Anggota tim", memberList.length, active.members], ["Produk", productList.length, active.products]] as const;
          return (
            <>
              <section className="grid gap-x-12 gap-y-8 border-t px-4 py-7 sm:px-6 lg:grid-cols-[17rem_minmax(0,1fr)] lg:px-8">
                <div>
                  <p className="text-sm text-muted">Paket sekarang</p>
                  <p className="mt-1 text-2xl font-semibold tracking-tight">{active.name}</p>
                  <p className="mt-1 text-sm text-body tnum">{rupiah(active.price)} per bulan</p>
                  <p className="mt-3 text-sm text-muted">Periode berjalan sampai {dateLong(current.renewsAt)}. Ini data demo dan tidak ada tagihan.</p>
                </div>
                <ul className="max-w-xl space-y-6">
                  {usage.map(([label, used, limit]) => {
                    const ratio = used / limit;
                    return (
                      <li key={label}>
                        <p className="flex justify-between gap-4 text-sm"><span className="font-medium">{label}</span><span className="text-body tnum">{number(used)} dari {number(limit)}</span></p>
                        <div role="meter" aria-label={label} aria-valuemin={0} aria-valuemax={limit} aria-valuenow={Math.min(used, limit)} className="mt-2 h-2 bg-sunken"><div className={cn("h-full rounded-r-[3px]", ratio >= 0.9 ? "bg-danger" : "bg-navy")} style={{ width: `${Math.min(100, ratio * 100)}%` }} /></div>
                        {ratio >= 0.9 && <p className="mt-1.5 text-sm text-danger-ink">{ratio >= 1 ? "Batas terlampaui. AI berhenti membalas, inbox manual tetap berjalan." : "Hampir mencapai batas paket."}</p>}
                      </li>
                    );
                  })}
                </ul>
              </section>
              <section className="border-t">
                <div className="px-4 pt-7 pb-5 sm:px-6 lg:px-8"><h2 className="font-semibold">Pilihan paket</h2><Notice tone="warning" className="mt-3 max-w-2xl">Harga ini masih rencana dan akan diuji bersama toko pilot. Biaya pesan WhatsApp dibayar terpisah ke Meta.</Notice></div>
                <div className="grid divide-y border-y md:grid-cols-3 md:divide-x md:divide-y-0">
                  {PLANS.map((entry) => {
                    const mine = entry.id === current.id;
                    return (
                      <div key={entry.id} className={cn("flex flex-col px-4 py-6 sm:px-6 lg:px-8", mine && "bg-canvas")}>
                        <h3 className="flex items-center gap-2 font-semibold">{entry.name}{mine && <Badge tone="brand">Paket Anda</Badge>}</h3>
                        <p className="mt-2 text-xl font-semibold tracking-tight tnum">{rupiah(entry.price)}<span className="text-sm font-normal text-muted"> per bulan</span></p>
                        <ul className="mt-4 mb-6 space-y-2 text-sm text-body">{[`${number(entry.conversations)} percakapan`, `${entry.members} anggota tim`, `${number(entry.products)} produk`, ...entry.extras].map((text) => <li key={text} className="flex gap-2"><Check className="mt-0.5 size-4 shrink-0 text-success" aria-hidden />{text}</li>)}</ul>
                        <div className="mt-auto">{mine ? <Button disabled className="w-full">Sedang dipakai</Button> : <Confirm title={`Pindah ke paket ${entry.name}?`} description={`Paket demo berubah menjadi ${rupiah(entry.price)} per bulan. Tidak ada pembayaran yang diproses.`} action={`Pindah ke ${entry.name}`} onConfirm={() => change.mutate({ id: entry.id })} trigger={<Button className="w-full">Pindah ke {entry.name}</Button>} />}</div>
                      </div>
                    );
                  })}
                </div>
              </section>
            </>
          );
        }}
      </Async>
    </>
  );
}
