"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { SectionHeader } from "@/components/ui/display";
import { Field, Input, Select } from "@/components/ui/form";
import { TOOL_LABEL } from "@/domain/tools";
import type { AgentConfig, ToolPermission } from "@/domain/types";
import { useCommand } from "@/hooks/use-data";
import { cn } from "@/lib/cn";

const MODES = [
  { value: "suggest", title: "Mode Saran", text: "AI menyiapkan balasan, petugas memeriksa lalu mengirim. Cocok untuk masa percobaan." },
  { value: "auto", title: "Mode Otomatis", text: "AI langsung membalas. Keluhan, refund, dan diskon besar tetap diserahkan ke petugas." },
] as const;

const TONES: Record<AgentConfig["tone"], { label: string; sample: string }> = {
  ramah: { label: "Ramah", sample: "Masih ada, Kak. Mau yang ukuran L atau XL?" },
  singkat: { label: "Singkat", sample: "Ada. Ukuran L atau XL?" },
  formal: { label: "Formal", sample: "Produk tersebut tersedia. Ukuran mana yang Anda perlukan?" },
};

export function AgentSettings({ config, canManage }: { config: AgentConfig; canManage: boolean }) {
  const [mode, setMode] = useState(config.mode);
  const [tone, setTone] = useState(config.tone);
  const [limit, setLimit] = useState(String(config.discountLimit));
  const [tools, setTools] = useState(config.tools);
  const save = useCommand("agent.config", { success: "Aturan AI disimpan sebagai versi baru" });
  const limitError = limit === "" || Number(limit) > 30 ? "Isi antara 0 dan 30." : undefined;
  const changed = mode !== config.mode || tone !== config.tone || Number(limit) !== config.discountLimit || JSON.stringify(tools) !== JSON.stringify(config.tools);

  return (
    <form onSubmit={(event) => { event.preventDefault(); if (!limitError) save.mutate({ mode, tone, discountLimit: Number(limit), tools }); }}>
      <fieldset disabled={!canManage} className="divide-y">
        <legend className="sr-only">Aturan AI</legend>
        <Row title="Cara kerja" description="Mulai dari Mode Saran sampai Anda yakin dengan jawabannya.">
          <div role="radiogroup" aria-label="Cara kerja AI" className="grid gap-3 sm:grid-cols-2">
            {MODES.map((option) => (
              <label key={option.value} className={cn("relative block rounded-control border p-4 has-focus-visible:outline-2 has-focus-visible:outline-brand", mode === option.value ? "border-brand bg-brand-soft" : "border-line-strong hover:border-control")}>
                <input type="radio" name="mode" value={option.value} checked={mode === option.value} onChange={() => setMode(option.value)} className="absolute top-4 right-4 size-4 accent-brand" />
                <span className="block pr-7 text-sm font-semibold">{option.title}</span>
                <span className="mt-1 block text-sm text-body">{option.text}</span>
              </label>
            ))}
          </div>
        </Row>
        <Row title="Gaya bahasa" description="Dipakai model bahasa setelah tersambung. Simulasi demo selalu memakai gaya Ramah.">
          <Field label="Gaya" className="max-w-xs"><Select value={tone} onChange={(event) => setTone(event.target.value as AgentConfig["tone"])}>{Object.entries(TONES).map(([value, item]) => <option key={value} value={value}>{item.label}</option>)}</Select></Field>
          <p className="mt-4 inline-block rounded-panel rounded-tl-none bg-brand-soft px-3.5 py-2.5 text-sm">{TONES[tone].sample}</p>
        </Row>
        <Row title="Batas diskon" description="Permintaan di atas batas selalu masuk antrean persetujuan.">
          <Field label="Diskon tertinggi tanpa persetujuan (%)" error={limitError} className="max-w-xs"><Input inputMode="numeric" value={limit} onChange={(event) => setLimit(event.target.value.replace(/\D/g, "").slice(0, 2))} /></Field>
        </Row>
        <Row title="Izin tool" description="Izin ditegakkan sistem, bukan lewat perintah ke AI. Tool yang ditolak tidak bisa dijalankan walau AI memintanya.">
          <ul className="divide-y border-y">
            {Object.entries(TOOL_LABEL).map(([tool, info]) => (
              <li key={tool} className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2 py-3 text-sm">
                <span className="min-w-0 flex-1 basis-52"><span className="block font-medium">{info.name}</span><span className="text-muted">{info.hint}</span></span>
                <Select aria-label={`Izin ${info.name}`} value={tools[tool]} onChange={(event) => setTools({ ...tools, [tool]: event.target.value as ToolPermission })} wrapperClassName="w-44" disabled={tool === "request_handoff"}>
                  <option value="allow">Diizinkan</option>
                  {info.write && <option value="approval">Perlu persetujuan</option>}
                  <option value="deny">Ditolak</option>
                </Select>
              </li>
            ))}
          </ul>
          <p className="mt-4 text-sm text-muted">AI tidak punya tool untuk menandai lunas, mengembalikan dana, mengubah harga, atau mengubah stok.</p>
        </Row>
      </fieldset>
      {canManage && (
        <div className="sticky bottom-16 flex flex-wrap items-center justify-end gap-3 border-t bg-white px-4 py-3 sm:px-6 md:bottom-0 lg:px-8">
          <p className="mr-auto text-sm text-muted">{changed ? "Ada perubahan yang belum disimpan" : `Versi ${config.version} sedang dipakai`}</p>
          <Button type="submit" variant="primary" disabled={!changed || Boolean(limitError)} loading={save.isPending}>Simpan aturan</Button>
        </div>
      )}
    </form>
  );
}

function Row({ title, description, children }: { title: string; description: string; children: React.ReactNode }) {
  return (
    <section className="grid gap-x-10 gap-y-5 px-4 py-7 sm:px-6 lg:grid-cols-[17rem_minmax(0,42rem)] lg:px-8">
      <SectionHeader title={title} description={description} />
      <div>{children}</div>
    </section>
  );
}
