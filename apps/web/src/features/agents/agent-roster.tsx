"use client";

import { ChevronRight } from "lucide-react";
import { useState } from "react";
import { Badge, Facts } from "@/components/ui/display";
import { Switch } from "@/components/ui/form";
import { Sheet } from "@/components/ui/overlay";
import { TOOL_LABEL } from "@/domain/tools";
import type { Agent, AgentRun } from "@/domain/types";
import { useCommand } from "@/hooks/use-data";
import { ago } from "@/lib/format";

/** Agent pendukung bekerja di dalam tugas agent lain, jadi dikenali dari tool yang dipakai. */
const involves = (agent: Agent) => (run: AgentRun) => run.agentId === agent.id || agent.id === "supervisor" || run.steps.some((step) => agent.tools.includes(step.tool));

export function AgentRoster({ agents, runs, stopped, canManage }: { agents: Agent[]; runs: AgentRun[]; stopped: boolean; canManage: boolean }) {
  const [open, setOpen] = useState<Agent | null>(null);
  const toggle = useCommand("agent.toggle", { success: (_, input) => (input.enabled ? "Agent diaktifkan" : "Agent dimatikan") });
  return (
    <>
      <p className="max-w-2xl px-4 py-5 text-sm text-body sm:px-6 lg:px-8">Hanya sebagian agent yang memakai model bahasa. Harga, stok, dan pembayaran dijaga aturan pasti supaya tidak pernah ditebak.</p>
      <ul className="divide-y border-y">
        {agents.map((agent) => {
          const last = runs.find(involves(agent));
          const active = agent.enabled && !(stopped && agent.id === "sales");
          return (
            <li key={agent.id} className="flex items-center gap-4 px-4 sm:px-6 lg:px-8">
              <button type="button" onClick={() => setOpen(agent)} className="group grid min-w-0 flex-1 items-center gap-x-6 gap-y-1 py-4 text-left -outline-offset-2 lg:grid-cols-[11.5rem_minmax(0,1fr)_7rem_7rem]">
                <span className="text-sm font-semibold group-hover:text-brand-strong">{agent.name}</span>
                <span className="text-sm text-body">{agent.goal}</span>
                <span className="text-sm text-muted">{agent.engine === "LLM" ? "Model bahasa" : agent.engine}</span>
                <span className="text-sm text-muted">{last ? ago(last.at) : <span className="max-lg:hidden">Belum berjalan</span>}</span>
              </button>
              <span className="flex shrink-0 items-center gap-3">
                <Badge tone={active ? "success" : "neutral"} className="max-sm:hidden">{active ? "Aktif" : "Mati"}</Badge>
                <Switch aria-label={`Aktifkan ${agent.name}`} checked={agent.enabled} disabled={agent.locked || !canManage} onCheckedChange={(enabled) => toggle.mutate({ id: agent.id, enabled })} />
                <ChevronRight className="size-4 text-control max-md:hidden" aria-hidden />
              </span>
            </li>
          );
        })}
      </ul>
      {open && (
        <Sheet open onOpenChange={(value) => !value && setOpen(null)} title={open.name} description={open.goal}>
          <div className="divide-y">
            <section className="p-5"><Facts items={[["Mesin", open.engine], ["Pemicu", open.trigger], ["Menerima", open.input], ["Menghasilkan", open.output], ["Hak akses", open.access], ["Bila gagal", open.onError]]} /></section>
            <section className="p-5">
              <h3 className="text-sm font-semibold">Tool yang dipakai</h3>
              {open.tools.length ? <ul className="mt-2 divide-y text-sm">{open.tools.map((tool) => <li key={tool} className="py-2.5"><span className="font-medium">{TOOL_LABEL[tool]?.name ?? tool}</span><span className="block text-muted">{TOOL_LABEL[tool]?.hint}</span></li>)}</ul> : <p className="mt-2 text-sm text-muted">Agent ini tidak memanggil tool.</p>}
            </section>
            <section className="p-5">
              <h3 className="text-sm font-semibold">Tugas terakhir</h3>
              <ul className="mt-2 divide-y text-sm">
                {runs.filter(involves(open)).slice(0, 6).map((run) => <li key={run.id} className="flex justify-between gap-4 py-2.5"><span>{run.summary}</span><span className="shrink-0 text-muted">{ago(run.at)}</span></li>)}
                {!runs.some(involves(open)) && <li className="py-2 text-muted">Belum ada tugas yang tercatat.</li>}
              </ul>
            </section>
          </div>
        </Sheet>
      )}
    </>
  );
}
