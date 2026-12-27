"use client";

import { ArrowDown, ArrowUp, FlaskConical, GitBranch, Pencil, Play, Plus, Trash2, Workflow as WorkflowIcon, Zap, type LucideIcon } from "lucide-react";
import { useState } from "react";
import { Button, IconButton } from "@/components/ui/button";
import { Badge, PageHeader } from "@/components/ui/display";
import { Field, Input, Select, Switch } from "@/components/ui/form";
import { Sheet } from "@/components/ui/overlay";
import { Async, EmptyState } from "@/components/ui/states";
import type { Workflow, WorkflowStep } from "@/domain/types";
import { useCan, useCommand, useResource } from "@/hooks/use-data";
import { useQueryState } from "@/hooks/use-query-state";
import { cn } from "@/lib/cn";
import { ago, dateTime } from "@/lib/format";

const STEP: Record<WorkflowStep["type"], { label: string; icon: LucideIcon; options: string[] }> = {
  trigger: { label: "Ketika", icon: Zap, options: ["Pelanggan mengirim pesan", "Pesanan dibayar", "Batas waktu bayar terlewati", "6 jam sebelum batas waktu bayar", "Stok berubah", "Paket diterima pelanggan"] },
  condition: { label: "Jika", icon: GitBranch, options: ["Produk tersedia", "Pelanggan menyetujui pesanan", "Pembayaran terverifikasi", "Pesanan belum dibayar", "Stok di bawah minimum", "Pelanggan mengizinkan promosi"] },
  action: { label: "Lakukan", icon: Play, options: ["Buat draf pesanan", "Kirim tautan pembayaran", "Kirim satu pengingat", "Batalkan pesanan dan lepas stok", "Kabari pelanggan", "Beri tahu petugas gudang", "Teruskan ke gudang", "Panggil petugas"] },
};

export function WorkflowsPage() {
  const workflows = useResource("workflows");
  return <Async queries={[workflows]}>{(list) => <WorkflowsView workflows={list} />}</Async>;
}

function WorkflowsView({ workflows }: { workflows: Workflow[] }) {
  const canManage = useCan()("agents", "manage");
  const [selectedId, setSelectedId] = useQueryState("id");
  const [editing, setEditing] = useState<Workflow | "new" | null>(null);
  const toggle = useCommand("workflow.toggle", { success: (_, input) => (input.enabled ? "Alur diaktifkan" : "Alur dimatikan") });
  const selected = workflows.find((workflow) => workflow.id === selectedId) ?? workflows[0];
  return (
    <>
      <PageHeader title="Alur kerja" description="Rangkaian langkah yang berjalan sendiri. Uji coba tidak pernah mengubah data." actions={canManage && <Button variant="primary" onClick={() => setEditing("new")}><Plus />Buat alur</Button>} />
      {workflows.length === 0 ? <EmptyState icon={WorkflowIcon} title="Belum ada alur" /> : (
        <div className="grid border-t lg:grid-cols-[22rem_minmax(0,1fr)]">
          <ul className="divide-y lg:border-r">
            {workflows.map((workflow) => (
              <li key={workflow.id} className={cn("flex items-start gap-3 px-4 py-4 sm:px-6", workflow.id === selected?.id && "bg-canvas shadow-[inset_2px_0_0_var(--color-navy)]")}>
                <button type="button" onClick={() => { setSelectedId(workflow.id); if (window.matchMedia("(max-width: 1023px)").matches) requestAnimationFrame(() => document.getElementById("detail-alur")?.scrollIntoView({ behavior: "smooth" })); }} aria-current={workflow.id === selected?.id || undefined} className="min-w-0 flex-1 rounded-control text-left">
                  <span className="block text-sm font-semibold">{workflow.name}</span>
                  <span className="mt-0.5 block text-sm text-muted">{workflow.description}</span>
                </button>
                <Switch aria-label={`Aktifkan ${workflow.name}`} checked={workflow.enabled} disabled={!canManage} onCheckedChange={(enabled) => toggle.mutate({ id: workflow.id, enabled })} />
              </li>
            ))}
          </ul>
          {selected && <WorkflowDetail key={selected.id} workflow={selected} canManage={canManage} onEdit={() => setEditing(selected)} />}
        </div>
      )}
      {editing && <WorkflowEditor workflow={editing === "new" ? undefined : editing} onClose={() => setEditing(null)} onSaved={setSelectedId} />}
    </>
  );
}

function StepList({ steps }: { steps: WorkflowStep[] }) {
  return (
    <ol>
      {steps.map((step, index) => {
        const { icon: Icon, label } = STEP[step.type];
        return (
          <li key={step.id} className="relative flex gap-4 pb-6 last:pb-0">
            {index < steps.length - 1 && <span aria-hidden className="absolute top-9 bottom-0 left-[1.09375rem] w-0.5 bg-line-strong" />}
            <span aria-hidden className={cn("grid size-9 shrink-0 place-items-center rounded-full", step.type === "trigger" ? "bg-navy text-white" : step.type === "action" ? "bg-brand-soft text-brand-strong" : "border-2 border-line-strong text-body")}><Icon className="size-4" strokeWidth={1.75} /></span>
            <span className="pt-0.5 text-sm"><span className="block text-xs text-muted">{label}</span><span className="font-medium">{step.label}</span></span>
          </li>
        );
      })}
    </ol>
  );
}

function WorkflowDetail({ workflow, canManage, onEdit }: { workflow: Workflow; canManage: boolean; onEdit: () => void }) {
  const test = useCommand("workflow.test", { success: (result) => `Uji coba selesai: ${result.detail}` });
  return (
    <section id="detail-alur" aria-label={workflow.name} className="scroll-mt-14 px-4 py-6 max-lg:border-t sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div><h2 className="text-lg font-semibold tracking-tight">{workflow.name}</h2><Badge tone={workflow.enabled ? "success" : "neutral"} className="mt-1.5">{workflow.enabled ? "Aktif" : "Mati"}</Badge></div>
        {canManage && <div className="flex gap-2"><Button onClick={() => test.mutate({ id: workflow.id })} loading={test.isPending}><FlaskConical />Uji coba</Button><Button onClick={onEdit}><Pencil />Ubah</Button></div>}
      </div>
      <div className="mt-7 grid gap-10 xl:grid-cols-2">
        <StepList steps={workflow.steps} />
        <div>
          <h3 className="text-sm font-semibold">Riwayat berjalan</h3>
          {workflow.executions.length ? (
            <ul className="mt-2 divide-y border-y">
              {workflow.executions.slice(0, 8).map((execution) => (
                <li key={execution.id}>
                  <details className="group py-3 text-sm">
                    <summary className="flex cursor-pointer list-none items-start justify-between gap-3 rounded-control [&::-webkit-details-marker]:hidden"><span>{execution.test ? "Uji coba" : "Berjalan otomatis"}<span className="block text-xs text-muted" title={dateTime(execution.at)}>{ago(execution.at)}, {execution.detail.toLowerCase()}</span></span><Badge tone="success">Berhasil</Badge></summary>
                    <ol className="mt-3 space-y-1.5 border-l-2 border-line-strong pl-3">{execution.steps.map((step, index) => <li key={index}>{step.label}<span className="block text-xs text-muted">{step.note}</span></li>)}</ol>
                  </details>
                </li>
              ))}
            </ul>
          ) : <p className="mt-2 text-sm text-muted">Belum pernah berjalan. Jalankan uji coba untuk memeriksa urutannya.</p>}
        </div>
      </div>
    </section>
  );
}

function WorkflowEditor({ workflow, onClose, onSaved }: { workflow?: Workflow; onClose: () => void; onSaved: (id: string) => void }) {
  const [name, setName] = useState(workflow?.name ?? "");
  const [description, setDescription] = useState(workflow?.description ?? "");
  const [steps, setSteps] = useState<WorkflowStep[]>(workflow?.steps ?? [{ id: "1", type: "trigger", label: STEP.trigger.options[0]! }, { id: "2", type: "action", label: STEP.action.options[7]! }]);
  const [next, setNext] = useState(100);
  const save = useCommand("workflow.save", { success: workflow ? "Alur disimpan" : "Alur dibuat dalam keadaan mati", onSuccess: (result) => { onSaved(result.id); onClose(); } });
  const problem = name.trim().length < 3 ? "Beri nama alur, minimal 3 huruf." : !steps.some((step) => step.type === "action") ? "Tambahkan sedikitnya satu tindakan." : null;
  const update = (index: number, label: string) => setSteps(steps.map((step, position) => (position === index ? { ...step, label } : step)));
  const swap = (index: number, target: number) => { const copy = [...steps]; [copy[index], copy[target]] = [copy[target]!, copy[index]!]; setSteps(copy); };
  const add = (type: "condition" | "action") => { setSteps([...steps, { id: `n${next}`, type, label: STEP[type].options[0]! }]); setNext(next + 1); };
  return (
    <Sheet open onOpenChange={(open) => !open && onClose()} title={workflow ? "Ubah alur" : "Buat alur"} description="Langkah berjalan berurutan dari atas ke bawah"
      footer={<>{problem && <p className="mr-auto self-center text-sm text-muted max-sm:basis-full">{problem}</p>}<Button onClick={onClose}>Batal</Button><Button variant="primary" disabled={Boolean(problem)} loading={save.isPending} onClick={() => save.mutate({ id: workflow?.id, name: name.trim(), description: description.trim() || "Alur buatan sendiri", steps })}>Simpan alur</Button></>}>
      <div className="space-y-5 p-5">
        <Field label="Nama alur"><Input value={name} onChange={(event) => setName(event.target.value)} placeholder="Misalnya: Sapa setelah paket diterima" /></Field>
        <Field label="Penjelasan" optional><Input value={description} onChange={(event) => setDescription(event.target.value)} /></Field>
        <ol className="space-y-3 border-t pt-5">
          {steps.map((step, index) => (
            <li key={step.id} className="flex items-end gap-1 rounded-control border p-3 max-sm:flex-wrap">
              <Field label={STEP[step.type].label} className="flex-1 max-sm:basis-full"><Select value={step.label} onChange={(event) => update(index, event.target.value)}>{STEP[step.type].options.map((option) => <option key={option}>{option}</option>)}</Select></Field>
              {index > 0 && (
                <span className="flex max-sm:ml-auto">
                  <IconButton label="Naikkan langkah" disabled={index <= 1} onClick={() => swap(index, index - 1)}><ArrowUp /></IconButton>
                  <IconButton label="Turunkan langkah" disabled={index === steps.length - 1} onClick={() => swap(index, index + 1)}><ArrowDown /></IconButton>
                  <IconButton label="Hapus langkah" onClick={() => setSteps(steps.filter((_, position) => position !== index))}><Trash2 /></IconButton>
                </span>
              )}
            </li>
          ))}
        </ol>
        <div className="flex flex-wrap gap-2"><Button onClick={() => add("condition")}><Plus />Tambah syarat</Button><Button onClick={() => add("action")}><Plus />Tambah tindakan</Button></div>
      </div>
    </Sheet>
  );
}
