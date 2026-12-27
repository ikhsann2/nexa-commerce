"use client";

import { MessagesSquare } from "lucide-react";
import { useMemo, useState } from "react";
import { FilterTabs } from "@/components/ui/data-table";
import { Avatar, CHANNEL } from "@/components/ui/display";
import { SearchInput } from "@/components/ui/form";
import { Sheet } from "@/components/ui/overlay";
import { Async, EmptyState } from "@/components/ui/states";
import type { Conversation, Customer } from "@/domain/types";
import { useResource } from "@/hooks/use-data";
import { useQueryState } from "@/hooks/use-query-state";
import { cn } from "@/lib/cn";
import { ago } from "@/lib/format";
import { ChatPanel } from "./chat-panel";
import { CustomerPanel } from "./customer-panel";

type Filter = "semua" | "petugas" | "ai" | "selesai";

const MATCH: Record<Filter, (conversation: Conversation) => boolean> = {
  semua: (conversation) => conversation.state !== "closed",
  petugas: (conversation) => conversation.state === "needs_human" || conversation.state === "human",
  ai: (conversation) => conversation.state === "ai",
  selesai: (conversation) => conversation.state === "closed",
};

const lastAt = (conversation: Conversation) => conversation.messages.at(-1)?.at ?? "";

export function InboxPage() {
  const conversations = useResource("conversations");
  const customers = useResource("customers");
  return (
    <Async queries={[conversations, customers]}>
      {(list, people) => <InboxView conversations={list} customers={people} />}
    </Async>
  );
}

function InboxView({ conversations, customers }: { conversations: Conversation[]; customers: Customer[] }) {
  const [selectedId, setSelectedId] = useQueryState("id");
  const [filter, setFilter] = useState<Filter>("semua");
  const [search, setSearch] = useState("");
  const [infoOpen, setInfoOpen] = useState(false);
  const byId = useMemo(() => new Map(customers.map((customer) => [customer.id, customer])), [customers]);

  const visible = conversations
    .filter(MATCH[filter])
    .filter((conversation) => {
      const text = `${byId.get(conversation.customerId)?.name} ${conversation.messages.map((message) => message.text).join(" ")}`;
      return text.toLowerCase().includes(search.trim().toLowerCase());
    })
    .sort((a, b) => Number(b.state === "needs_human") - Number(a.state === "needs_human") || lastAt(b).localeCompare(lastAt(a)));

  const selected = conversations.find((conversation) => conversation.id === selectedId);
  const customer = selected && byId.get(selected.customerId);

  return (
    <div className="flex h-full min-h-0">
      <h1 className="sr-only">Inbox</h1>
      <section aria-label="Daftar percakapan" className={cn("flex w-full min-w-0 flex-col md:w-72 md:shrink-0 md:border-r xl:w-80", selected && "max-md:hidden")}>
        <div className="p-3 sm:px-4">
          <SearchInput value={search} onChange={setSearch} label="Cari nama atau isi chat" />
        </div>
        <div className="border-b [&>div]:gap-4 [&>div]:px-4">
          <FilterTabs label="Saring percakapan" value={filter} onChange={setFilter} options={[
            { value: "semua", label: "Aktif", count: conversations.filter(MATCH.semua).length },
            { value: "petugas", label: "Petugas", count: conversations.filter(MATCH.petugas).length },
            { value: "ai", label: "AI", count: conversations.filter(MATCH.ai).length },
            { value: "selesai", label: "Selesai" },
          ]} />
        </div>
        {visible.length ? (
          <ul className="min-h-0 flex-1 divide-y overflow-y-auto">
            {visible.map((conversation) => {
              const person = byId.get(conversation.customerId);
              const last = conversation.messages.at(-1);
              const active = conversation.id === selectedId;
              return (
                <li key={conversation.id}>
                  <button type="button" onClick={() => setSelectedId(conversation.id)} aria-current={active || undefined} className={cn("flex w-full gap-3 px-4 py-3 text-left -outline-offset-2", active ? "bg-brand-soft" : "hover:bg-canvas")}>
                    <Avatar name={person?.name ?? "?"} />
                    <span className="min-w-0 flex-1">
                      <span className="flex items-baseline justify-between gap-2">
                        <span className={cn("truncate text-sm", conversation.unread ? "font-semibold" : "font-medium")}>{person?.name}</span>
                        <span className="shrink-0 text-xs text-muted">{last && ago(last.at)}</span>
                      </span>
                      <span className="mt-0.5 flex items-center gap-2">
                        <span className={cn("min-w-0 flex-1 truncate text-sm", conversation.unread ? "text-ink" : "text-muted")}>{last?.text}</span>
                        {conversation.unread > 0 && <span className="grid h-5 min-w-5 place-items-center rounded-full bg-brand px-1.5 text-xs font-semibold text-white tnum">{conversation.unread}<span className="sr-only"> belum dibaca</span></span>}
                      </span>
                      <span className="mt-1 flex items-center gap-1.5 text-xs text-muted">
                        <span aria-hidden className="size-1.5 rounded-full" style={{ background: CHANNEL[conversation.channel].color }} />
                        {CHANNEL[conversation.channel].label}
                        <span className={cn("ml-auto font-medium", conversation.state === "needs_human" ? "text-warning-ink" : "text-body")}>{stateLabel(conversation)}</span>
                      </span>
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        ) : (
          <EmptyState icon={MessagesSquare} title="Tidak ada percakapan">{search ? "Coba kata kunci lain." : "Percakapan baru akan muncul di sini."}</EmptyState>
        )}
      </section>

      {selected && customer ? (
        <>
          <ChatPanel key={selected.id} conversation={selected} customer={customer} onBack={() => setSelectedId("")} onInfo={() => setInfoOpen(true)} />
          <aside aria-label="Informasi pelanggan" className="hidden w-76 shrink-0 overflow-y-auto border-l xl:block"><CustomerPanel customer={customer} conversation={selected} /></aside>
          <Sheet open={infoOpen} onOpenChange={setInfoOpen} title={customer.name} className="sm:max-w-md"><CustomerPanel customer={customer} conversation={selected} /></Sheet>
        </>
      ) : (
        <div className="grid flex-1 place-items-center bg-canvas max-md:hidden">
          <EmptyState icon={MessagesSquare} title="Pilih percakapan">Percakapan yang menunggu petugas selalu berada paling atas.</EmptyState>
        </div>
      )}
    </div>
  );
}

function stateLabel(conversation: Conversation): string {
  if (conversation.state === "needs_human") return "Menunggu petugas";
  if (conversation.state === "human") return conversation.assignee?.split(" ")[0] ?? "Petugas";
  if (conversation.state === "closed") return "Selesai";
  return conversation.suggestion ? "Saran siap" : "AI";
}
