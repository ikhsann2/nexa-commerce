"use client";

import { OctagonX, Play } from "lucide-react";
import { Button } from "@/components/ui/button";
import { FilterTabs } from "@/components/ui/data-table";
import { Notice, PageHeader } from "@/components/ui/display";
import { Confirm } from "@/components/ui/overlay";
import { Async } from "@/components/ui/states";
import type { Agent, AgentConfig, AgentRun, Approval } from "@/domain/types";
import { useCan, useCommand, useResource } from "@/hooks/use-data";
import { useQueryState } from "@/hooks/use-query-state";
import { AgentRoster } from "./agent-roster";
import { AgentSettings } from "./agent-settings";
import { ApprovalQueue } from "./approval-queue";
import { RunHistory } from "./run-history";
import { UsagePanel } from "./usage-panel";

type Tab = "agent" | "persetujuan" | "riwayat" | "aturan" | "pemakaian";

export function AgentsPage() {
  const agents = useResource("agents");
  const config = useResource("agentConfig");
  const runs = useResource("runs");
  const approvals = useResource("approvals");
  return <Async queries={[agents, config, runs, approvals]}>{(list, settings, runList, approvalList) => <AgentsView agents={list} config={settings} runs={runList} approvals={approvalList} />}</Async>;
}

function AgentsView({ agents, config, runs, approvals }: { agents: Agent[]; config: AgentConfig; runs: AgentRun[]; approvals: Approval[] }) {
  const [tab, setTab] = useQueryState("tab", "agent");
  const canManage = useCan()("agents", "manage");
  const stop = useCommand("agent.stop", { success: (_, input) => (input.stopped ? "Semua balasan AI dihentikan" : "AI kembali membalas") });
  const waiting = approvals.filter((approval) => approval.status === "waiting").length;
  return (
    <>
      <PageHeader
        title="AI Agent"
        description={config.mode === "auto" ? "AI membalas otomatis. Tindakan berisiko tetap menunggu keputusan manusia." : "AI menyiapkan saran. Petugas yang memeriksa dan mengirim."}
        actions={canManage && (config.stopped ? (
          <Button variant="primary" loading={stop.isPending} onClick={() => stop.mutate({ stopped: false })}><Play />Jalankan kembali</Button>
        ) : (
          <Confirm danger title="Hentikan semua balasan AI?" description="AI berhenti membalas di semua percakapan sampai dijalankan lagi. Pesan pelanggan tetap masuk ke inbox." action="Hentikan AI" onConfirm={() => stop.mutate({ stopped: true })} trigger={<Button variant="danger-outline"><OctagonX />Hentikan AI</Button>} />
        ))}
      />
      {config.stopped && <div className="px-4 pb-4 sm:px-6 lg:px-8"><Notice tone="danger" title="AI sedang dihentikan">Pelanggan tidak menerima balasan otomatis. Petugas perlu membalas dari inbox.</Notice></div>}
      <div className="border-b">
        <FilterTabs label="Bagian AI Agent" value={tab as Tab} onChange={setTab} options={[{ value: "agent", label: "Daftar agent" }, { value: "persetujuan", label: "Persetujuan", count: waiting }, { value: "riwayat", label: "Riwayat" }, { value: "aturan", label: "Aturan" }, { value: "pemakaian", label: "Pemakaian" }]} />
      </div>
      {tab === "agent" && <AgentRoster agents={agents} runs={runs} stopped={config.stopped} canManage={canManage} />}
      {tab === "persetujuan" && <ApprovalQueue approvals={approvals} />}
      {tab === "riwayat" && <RunHistory runs={runs} agents={agents} />}
      {tab === "aturan" && <AgentSettings key={config.version} config={config} canManage={canManage} />}
      {tab === "pemakaian" && <UsagePanel runs={runs} />}
    </>
  );
}
