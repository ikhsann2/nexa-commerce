"use client";

import { Activity } from "lucide-react";
import { useState } from "react";
import { ButtonLink } from "@/components/ui/button";
import { DataTable, Toolbar, type Column } from "@/components/ui/data-table";
import { Badge, Facts, type Tone } from "@/components/ui/display";
import { Select } from "@/components/ui/form";
import { Sheet } from "@/components/ui/overlay";
import { EmptyState } from "@/components/ui/states";
import { TOOL_LABEL } from "@/domain/tools";
import type { Agent, AgentRun } from "@/domain/types";
import { ago, dateTime, number } from "@/lib/format";

const OUTCOME: Record<AgentRun["outcome"], { label: string; tone: Tone }> = {
  success: { label: "Berhasil", tone: "success" },
  handoff: { label: "Ke petugas", tone: "warning" },
  blocked: { label: "Ditolak aturan", tone: "neutral" },
  error: { label: "Gagal", tone: "danger" },
};
const seconds = (ms: number) => `${(ms / 1000).toLocaleString("id-ID", { maximumFractionDigits: 1 })} dtk`;

export function RunHistory({ runs, agents }: { runs: AgentRun[]; agents: Agent[] }) {
  const [agentId, setAgentId] = useState("");
  const [outcome, setOutcome] = useState("");
  const [open, setOpen] = useState<AgentRun | null>(null);
  const nameOf = (id: string) => agents.find((agent) => agent.id === id)?.name ?? id;
  const visible = runs.filter((run) => (!agentId || run.agentId === agentId) && (!outcome || run.outcome === outcome));
  const columns: Column<AgentRun>[] = [
    { key: "summary", header: "Tugas", cell: (run) => <span className="font-medium">{run.summary}</span> },
    { key: "agent", header: "Agent", cell: (run) => <span className="text-body">{nameOf(run.agentId)}</span> },
    { key: "trigger", header: "Pemicu", className: "hidden lg:table-cell", cell: (run) => <span className="text-body">{run.trigger}</span> },
    { key: "outcome", header: "Hasil", cell: (run) => <Badge tone={OUTCOME[run.outcome].tone}>{OUTCOME[run.outcome].label}</Badge> },
    { key: "duration", header: "Lama", align: "right", sort: (run) => run.durationMs, className: "hidden lg:table-cell", cell: (run) => seconds(run.durationMs) },
    { key: "at", header: "Waktu", align: "right", sort: (run) => run.at, cell: (run) => <span className="text-body">{ago(run.at)}</span> },
  ];
  return (
    <>
      <Toolbar>
        <Select aria-label="Agent" value={agentId} onChange={(event) => setAgentId(event.target.value)} wrapperClassName="flex-1 sm:flex-none sm:w-52"><option value="">Semua agent</option>{agents.map((agent) => <option key={agent.id} value={agent.id}>{agent.name}</option>)}</Select>
        <Select aria-label="Hasil" value={outcome} onChange={(event) => setOutcome(event.target.value)} wrapperClassName="flex-1 sm:flex-none sm:w-44"><option value="">Semua hasil</option>{Object.entries(OUTCOME).map(([value, item]) => <option key={value} value={value}>{item.label}</option>)}</Select>
      </Toolbar>
      <DataTable key={`${agentId}-${outcome}`} label="Riwayat agent" rows={visible} columns={columns} rowKey={(run) => run.id} onOpen={setOpen}
        mobile={(run) => <span className="flex items-start justify-between gap-3 text-sm"><span><span className="block font-medium">{run.summary}</span><span className="block text-muted">{nameOf(run.agentId)}, {ago(run.at)}</span></span><Badge tone={OUTCOME[run.outcome].tone}>{OUTCOME[run.outcome].label}</Badge></span>}
        empty={<EmptyState icon={Activity} title="Tidak ada tugas yang cocok">Ubah saringan agent atau hasil.</EmptyState>} />
      {open && (
        <Sheet open onOpenChange={(value) => !value && setOpen(null)} title={open.summary} description={`${nameOf(open.agentId)}, ${dateTime(open.at)}`} footer={open.conversationId && <ButtonLink variant="primary" href={`/inbox?id=${open.conversationId}`}>Buka percakapan</ButtonLink>}>
          <div className="divide-y">
            <section className="p-5"><Facts items={[["Hasil", <Badge key="o" tone={OUTCOME[open.outcome].tone}>{OUTCOME[open.outcome].label}</Badge>], ["Pemicu", open.trigger], ["Lama", seconds(open.durationMs)], ["Token", open.tokens ? number(open.tokens) : "Tidak memakai model bahasa"], ["Versi aturan", String(open.configVersion)]]} /></section>
            <section className="p-5">
              <h3 className="text-sm font-semibold">Langkah yang dijalankan</h3>
              {open.steps.length ? (
                <ol className="mt-3 space-y-3">
                  {open.steps.map((step, index) => <li key={index} className="rounded-control border p-3.5 text-sm"><span className="flex justify-between gap-3"><span className="font-medium">{TOOL_LABEL[step.tool]?.name ?? step.tool}</span><Badge tone={step.ok ? "success" : "danger"}>{step.ok ? "Selesai" : "Ditolak"}</Badge></span><Facts className="mt-2.5 grid-cols-[4.5rem_1fr]" items={[["Meminta", step.input], ["Hasil", step.output], ["Lama", `${step.ms} ms`]]} /></li>)}
                </ol>
              ) : <p className="mt-2 text-sm text-muted">Dijawab tanpa memanggil tool.</p>}
            </section>
          </div>
        </Sheet>
      )}
    </>
  );
}
