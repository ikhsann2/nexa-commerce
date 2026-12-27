"use client";

import { CircleCheck } from "lucide-react";
import { Button, ButtonLink } from "@/components/ui/button";
import { Badge } from "@/components/ui/display";
import { Confirm } from "@/components/ui/overlay";
import { EmptyState } from "@/components/ui/states";
import type { Approval } from "@/domain/types";
import { useCan, useCommand } from "@/hooks/use-data";
import { ago, dateTime, rupiah } from "@/lib/format";

const KIND: Record<Approval["kind"], { label: string; effect: string }> = {
  refund: { label: "Pengembalian dana", effect: "Pesanan ditandai dana dikembalikan. Pengiriman uangnya dilakukan lewat payment gateway." },
  discount: { label: "Diskon", effect: "Petugas boleh membuat pesanan dengan diskon ini." },
  broadcast: { label: "Pesan massal", effect: "Persetujuan dicatat. Pengiriman kampanye baru tersedia di Versi 1.0." },
  delete_customer: { label: "Penghapusan data", effect: "Identitas dan isi chat pelanggan dihapus permanen." },
};

export function ApprovalQueue({ approvals }: { approvals: Approval[] }) {
  const canDecide = useCan()("approvals", "manage");
  const decide = useCommand("approval.decide", { success: (_, input) => (input.approve ? "Permintaan disetujui" : "Permintaan ditolak") });
  const waiting = approvals.filter((approval) => approval.status === "waiting");
  const decided = approvals.filter((approval) => approval.status !== "waiting");
  return (
    <>
      {waiting.length === 0 ? (
        <EmptyState icon={CircleCheck} title="Tidak ada yang menunggu keputusan">Refund, diskon di atas batas, pesan massal, dan penghapusan data akan muncul di sini.</EmptyState>
      ) : (
        <ul className="divide-y border-b">
          {waiting.map((approval) => (
            <li key={approval.id} className="grid gap-x-8 gap-y-4 px-4 py-6 sm:px-6 lg:grid-cols-[minmax(0,1fr)_auto] lg:px-8">
              <div className="max-w-2xl">
                <p className="text-sm text-muted">{KIND[approval.kind].label}, diajukan {approval.requestedBy.name} {ago(approval.requestedAt).toLowerCase()}</p>
                <h2 className="mt-1 font-semibold">{approval.title}{approval.amount !== undefined && <span className="tnum">, {rupiah(approval.amount)}</span>}</h2>
                <p className="mt-1.5 text-sm text-body">{approval.reason}</p>
                <p className="mt-2 text-sm text-muted">Bila disetujui: {KIND[approval.kind].effect}</p>
              </div>
              <div className="flex flex-wrap items-start gap-2">
                {approval.orderId && <ButtonLink variant="ghost" href={`/orders?id=${approval.orderId}`}>Lihat pesanan</ButtonLink>}
                {canDecide && (
                  <>
                    <Button className="max-sm:flex-1" onClick={() => decide.mutate({ id: approval.id, approve: false })}>Tolak</Button>
                    <Confirm title="Setujui permintaan ini?" description={`${approval.title}. ${KIND[approval.kind].effect}`} action="Setujui" danger={approval.kind === "delete_customer"} onConfirm={() => decide.mutate({ id: approval.id, approve: true })} trigger={<Button variant="primary" className="max-sm:flex-1">Setujui</Button>} />
                  </>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}
      {decided.length > 0 && (
        <section className="px-4 py-6 sm:px-6 lg:px-8">
          <h2 className="font-semibold">Sudah diputuskan</h2>
          <ul className="mt-2 divide-y text-sm">
            {decided.map((approval) => <li key={approval.id} className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 py-3"><span>{approval.title}<span className="block text-xs text-muted">{approval.decidedBy}, {approval.decidedAt && dateTime(approval.decidedAt)}</span></span><Badge tone={approval.status === "approved" ? "success" : "neutral"}>{approval.status === "approved" ? "Disetujui" : "Ditolak"}</Badge></li>)}
          </ul>
        </section>
      )}
    </>
  );
}
