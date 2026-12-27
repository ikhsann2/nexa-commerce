"use client";

import { useState } from "react";
import { RankBars } from "@/components/charts/charts";
import { Facts, SectionHeader } from "@/components/ui/display";
import { Field, Input } from "@/components/ui/form";
import type { AgentRun } from "@/domain/types";
import { useResource } from "@/hooks/use-data";
import { number } from "@/lib/format";

const usd = (value: number) => `USD ${value.toLocaleString("id-ID", { maximumFractionDigits: 2 })}`;

export function UsagePanel({ runs }: { runs: AgentRun[] }) {
  const usage = useResource("plan").data?.usage;
  const [bubbles, setBubbles] = useState("4");
  const [rate, setRate] = useState("0.025");
  const count = (outcome: AgentRun["outcome"]) => runs.filter((run) => run.outcome === outcome).length;
  const conversations = usage?.conversations ?? 0;
  const messages = conversations * (Number(bubbles) || 0);
  const billable = Math.max(0, messages - 1000);
  return (
    <div className="grid lg:grid-cols-2">
      <section className="px-4 py-7 sm:px-6 lg:border-r lg:px-8">
        <SectionHeader title="Hasil tugas AI" description={`${runs.length} tugas yang tercatat`} />
        <div className="mt-5"><RankBars items={[{ label: "Berhasil", value: count("success") }, { label: "Diserahkan ke petugas", value: count("handoff") }, { label: "Ditolak aturan", value: count("blocked") }, { label: "Gagal", value: count("error") }]} /></div>
        <Facts className="mt-7 border-t pt-5" items={[["Token contoh", number(runs.reduce((sum, run) => sum + run.tokens, 0))], ["Percakapan", `${number(conversations)} bulan ini`]]} />
      </section>
      <section className="px-4 py-7 max-lg:border-t sm:px-6 lg:px-8">
        <SectionHeader title="Perkiraan biaya WhatsApp" description="Sejak 1 Oktober 2026, balasan biasa juga berbayar setelah 1.000 pesan gratis per nomor setiap bulan." />
        <div className="mt-5 grid grid-cols-2 gap-4">
          <Field label="Balasan per percakapan"><Input inputMode="numeric" value={bubbles} onChange={(event) => setBubbles(event.target.value.replace(/\D/g, "").slice(0, 2))} /></Field>
          <Field label="Tarif per pesan (USD)"><Input inputMode="decimal" value={rate} onChange={(event) => setRate(event.target.value.replace(",", ".").replace(/[^\d.]/g, ""))} /></Field>
        </div>
        <Facts className="mt-5 border-t pt-5" items={[["Pesan terkirim", number(messages)], ["Gratis", number(Math.min(1000, messages))], ["Berbayar", number(billable)], ["Perkiraan", <span key="e" className="text-lg font-semibold">{usd(billable * (Number(rate) || 0))}</span>]]} />
        <p className="mt-4 text-sm text-muted">Tarif bawaan hanya asumsi. Cek rate card resmi Meta untuk angka terbaru. Tagihannya langsung dari Meta ke toko.</p>
      </section>
    </div>
  );
}
