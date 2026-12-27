"use client";

import { ArrowLeft, Bot, ChevronDown, FlaskConical, Hand, Image as ImageIcon, Info, Send, Sparkles, UserRound, X } from "lucide-react";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { Button, IconButton } from "@/components/ui/button";
import { Avatar, ChannelTag } from "@/components/ui/display";
import { Textarea } from "@/components/ui/form";
import type { Conversation, Customer, Message, ToolCall } from "@/domain/types";
import { useCommand, useResource } from "@/hooks/use-data";
import { cn } from "@/lib/cn";
import { dateShort, time } from "@/lib/format";
import { TOOL_LABEL } from "@/domain/tools";

export function ChatPanel({ conversation, customer, onBack, onInfo }: { conversation: Conversation; customer: Customer; onBack: () => void; onInfo: () => void }) {
  const config = useResource("agentConfig").data;
  const members = useResource("members").data;
  const session = useResource("session").data;
  const me = members?.find((member) => member.role === session?.role)?.name;
  const takeOver = useCommand("conversation.takeOver", { success: "Percakapan diambil alih. AI berhenti membalas." });
  const release = useCommand("conversation.release", { success: "AI kembali membalas percakapan ini" });
  const { mutate: markRead } = useCommand("conversation.read");
  const simulate = useCommand("conversation.simulate");
  const scroller = useRef<HTMLDivElement>(null);
  const [simulating, setSimulating] = useState(false);

  const count = conversation.messages.length;
  useEffect(() => {
    scroller.current?.scrollTo({ top: scroller.current.scrollHeight });
  }, [count, simulate.isPending, conversation.suggestion]);
  useEffect(() => {
    if (conversation.unread > 0) markRead({ id: conversation.id });
  }, [conversation.id, conversation.unread, markRead]);

  const mine = conversation.state === "human" && conversation.assignee === me;
  const aiActive = conversation.state === "ai" && !config?.stopped;

  return (
    <section aria-label={`Percakapan dengan ${customer.name}`} className="flex min-w-0 flex-1 flex-col">
      <header className="flex items-center gap-2 border-b px-2 py-2 sm:px-4">
        <IconButton label="Kembali ke daftar" onClick={onBack} className="md:hidden"><ArrowLeft /></IconButton>
        <button type="button" onClick={onInfo} className="flex min-w-0 flex-1 items-center gap-3 rounded-control py-0.5 text-left xl:pointer-events-none">
          <Avatar name={customer.name} className="max-sm:hidden" />
          <span className="min-w-0">
            <span className="block truncate text-sm font-semibold">{customer.name}</span>
            <ChannelTag channel={conversation.channel} className="text-xs" />
          </span>
        </button>
        <IconButton label="Informasi pelanggan" onClick={onInfo} className="xl:hidden"><Info /></IconButton>
        {conversation.state === "human" ? (
          <Button onClick={() => release.mutate({ id: conversation.id })} loading={release.isPending}><Bot />Serahkan ke AI</Button>
        ) : (
          <Button variant={conversation.state === "needs_human" ? "primary" : "outline"} onClick={() => takeOver.mutate({ id: conversation.id })} loading={takeOver.isPending}><Hand />Ambil alih</Button>
        )}
      </header>

      <StateBar conversation={conversation} stopped={config?.stopped ?? false} mode={config?.mode ?? "auto"} />

      <div ref={scroller} tabIndex={0} role="log" aria-label="Isi percakapan" className="min-h-0 flex-1 space-y-4 overflow-y-auto bg-canvas px-3 py-5 -outline-offset-2 sm:px-6">
        {conversation.messages.map((message, index) => {
          const previous = conversation.messages[index - 1];
          const newDay = !previous || new Date(previous.at).toDateString() !== new Date(message.at).toDateString();
          return (
            <div key={message.id}>
              {newDay && <p className="mb-4 text-center text-xs text-muted">{dateShort(message.at)}</p>}
              <Bubble message={message} customer={customer.name} />
            </div>
          );
        })}
        {simulate.isPending && <p role="status" className="flex items-center gap-2 text-sm text-muted"><Sparkles className="size-4 animate-shimmer text-brand" aria-hidden />{aiActive ? "AI sedang menyiapkan balasan" : "Mengirim pesan pelanggan"}</p>}
      </div>

      {conversation.suggestion && <Suggestion key={conversation.suggestion.text} id={conversation.id} text={conversation.suggestion.text} tools={conversation.suggestion.tools} />}
      {!conversation.suggestion && !simulating && (
        conversation.state === "ai" ? (
          <div className="flex flex-wrap items-center justify-between gap-2 border-t px-4 py-3">
            <p className="text-sm text-muted">{config?.stopped ? "AI sedang dihentikan. Ambil alih untuk membalas." : "AI sedang menangani. Ambil alih untuk membalas sendiri."}</p>
            <SimulateButton onClick={() => setSimulating(true)} />
          </div>
        ) : (
          <Composer
            placeholder={conversation.state === "human" && !mine ? `Sedang ditangani ${conversation.assignee}` : `Balas ${customer.name.split(" ")[0]}`}
            disabled={conversation.state === "human" && !mine}
            id={conversation.id}
            extra={<SimulateButton onClick={() => setSimulating(true)} />}
          />
        )
      )}
      {simulating && !conversation.suggestion && (
        <SimulateForm pending={simulate.isPending} onClose={() => setSimulating(false)} onSend={(text) => simulate.mutate({ id: conversation.id, text })} hasDraft={conversation.state === "ai"} />
      )}
    </section>
  );
}

function StateBar({ conversation, stopped, mode }: { conversation: Conversation; stopped: boolean; mode: "suggest" | "auto" }) {
  const waiting = conversation.state === "needs_human";
  const human = conversation.state === "human";
  const text = waiting
    ? `Menunggu petugas. ${conversation.handoffReason ?? ""}`
    : human
      ? `Ditangani ${conversation.assignee}. AI tidak membalas.`
      : conversation.state === "closed"
        ? "Percakapan selesai"
        : stopped
          ? "AI dihentikan dari pengaturan toko"
          : conversation.suggestion ? "Saran AI siap. Periksa dulu sebelum dikirim." : mode === "auto" ? "AI membalas otomatis" : "AI menyiapkan saran, petugas yang mengirim";
  const Icon = human || waiting ? UserRound : Bot;
  return (
    <p className={cn("flex items-center gap-2 border-b px-4 py-2 text-sm", waiting ? "bg-warning-soft text-warning-ink" : human ? "bg-sunken text-body" : "bg-brand-soft text-brand-strong")}>
      <Icon className="size-4 shrink-0" aria-hidden />{text}
    </p>
  );
}

function Bubble({ message, customer }: { message: Message; customer: string }) {
  if (message.from === "system") return <p className="mx-auto max-w-md text-center text-xs text-muted">{message.text}</p>;
  const incoming = message.from === "customer";
  const author = incoming ? customer : message.from === "ai" ? "AI" : (message.author ?? "Petugas");
  return (
    <div className={cn("flex flex-col", incoming ? "items-start" : "items-end")}>
      <div className={cn("max-w-[86%] rounded-panel px-3.5 py-2.5 text-sm whitespace-pre-line sm:max-w-[72%]", incoming ? "rounded-tl-none border bg-white" : message.from === "ai" ? "rounded-tr-none bg-brand-soft" : "rounded-tr-none bg-navy text-white")}>
        {message.image === "proof" && (
          <span className="mb-2 flex items-center gap-2.5 rounded-control bg-sunken px-3 py-3 text-body">
            <ImageIcon className="size-5" strokeWidth={1.5} aria-hidden />
            <span>Foto bukti transfer<span className="block text-xs text-muted">Bukan konfirmasi pembayaran</span></span>
          </span>
        )}
        {message.text}
      </div>
      <p className="mt-1 text-xs text-muted"><span className="sr-only">Dari </span>{author}, {time(message.at)}</p>
      {message.tools && message.tools.length > 0 && <Tools tools={message.tools} align={incoming ? "start" : "end"} />}
    </div>
  );
}

/** Alasan di balik balasan AI: data apa yang dibaca dan tindakan apa yang ditolak. */
function Tools({ tools, align }: { tools: ToolCall[]; align: "start" | "end" }) {
  const denied = tools.filter((tool) => !tool.ok).length;
  return (
    <details className={cn("group mt-0.5 max-w-[86%] text-xs sm:max-w-[72%]", align === "end" && "text-right")}>
      <summary className="inline-flex min-h-8 cursor-pointer list-none items-center gap-1 rounded-control text-body hover:text-ink [&::-webkit-details-marker]:hidden">
        {tools.length} langkah{denied > 0 && `, ${denied} ditolak`}
        <ChevronDown className="size-3.5 transition-transform group-open:rotate-180" aria-hidden />
      </summary>
      <ul className="mt-1 divide-y rounded-control border bg-white text-left">
        {tools.map((tool, index) => (
          <li key={index} className="grid grid-cols-[1fr_auto] gap-x-4 px-3 py-2">
            <span className="font-medium">{TOOL_LABEL[tool.tool]?.name ?? tool.tool}</span>
            <span className={tool.ok ? "text-success-ink" : "text-danger-ink"}>{tool.ok ? "Selesai" : "Ditolak"}</span>
            <span className="col-span-2 text-muted">{tool.input}: {tool.output}</span>
          </li>
        ))}
      </ul>
    </details>
  );
}

function SimulateButton({ onClick }: { onClick: () => void }) {
  return <Button variant="ghost" onClick={onClick} className="text-warning-ink"><FlaskConical />Balas sebagai pelanggan</Button>;
}

function Suggestion({ id, text, tools }: { id: string; text: string; tools: ToolCall[] }) {
  const [draft, setDraft] = useState(text);
  const send = useCommand("conversation.send", { success: "Balasan terkirim" });
  const dismiss = useCommand("conversation.dismissSuggestion");
  return (
    <form
      onSubmit={(event) => { event.preventDefault(); send.mutate({ id, text: draft.trim() }); }}
      className="border-t border-brand/30 bg-white px-3 pt-3 pb-3 sm:px-4"
    >
      <p className="mb-2 flex items-center gap-2 text-sm font-medium"><Sparkles className="size-4 text-brand" aria-hidden />Saran AI<span className="font-normal text-muted">Ubah seperlunya sebelum dikirim</span></p>
      <Textarea value={draft} onChange={(event) => setDraft(event.target.value)} aria-label="Isi saran balasan" rows={4} />
      <div className="mt-2 flex flex-wrap items-center gap-2">
        <span className="mr-auto text-xs text-muted">Dari {tools.length} langkah pengecekan</span>
        <Button variant="ghost" onClick={() => dismiss.mutate({ id })}>Abaikan</Button>
        <Button type="submit" variant="primary" disabled={!draft.trim()} loading={send.isPending}><Send />Kirim</Button>
      </div>
    </form>
  );
}

function Composer({ id, placeholder, disabled, extra }: { id: string; placeholder: string; disabled: boolean; extra: React.ReactNode }) {
  const [text, setText] = useState("");
  const send = useCommand("conversation.send", { onSuccess: () => setText("") });
  const submit = (event?: FormEvent) => {
    event?.preventDefault();
    if (text.trim() && !send.isPending) send.mutate({ id, text: text.trim() });
  };
  return (
    <form onSubmit={submit} className="border-t bg-white px-3 py-3 sm:px-4">
      <Textarea
        value={text}
        disabled={disabled}
        rows={2}
        aria-label={placeholder}
        placeholder={placeholder}
        className="min-h-14"
        onChange={(event) => setText(event.target.value)}
        onKeyDown={(event) => { if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing && window.matchMedia("(min-width: 768px)").matches) submit(event); }}
      />
      <div className="mt-2 flex items-center justify-between gap-2">
        {extra}
        <Button type="submit" variant="primary" disabled={disabled || !text.trim()} loading={send.isPending}><Send />Kirim</Button>
      </div>
    </form>
  );
}

function SimulateForm({ pending, hasDraft, onSend, onClose }: { pending: boolean; hasDraft: boolean; onSend: (text: string) => void; onClose: () => void }) {
  const [text, setText] = useState("");
  const examples = hasDraft ? ["Setuju", "Hijab Voal Lila navy ada?", "Mau Kulot Hana hitam L 1", "Minta diskon 50%", "Mau bicara dengan admin"] : ["Terima kasih kak", "Kapan dikirim?"];
  const send = (value: string) => {
    if (!value.trim() || pending) return;
    onSend(value.trim());
    setText("");
  };
  return (
    <form onSubmit={(event) => { event.preventDefault(); send(text); }} className="border-t bg-warning-soft/60 px-3 py-3 sm:px-4">
      <div className="flex items-center justify-between gap-2 text-sm">
        <p className="flex items-center gap-2 font-medium text-warning-ink"><FlaskConical className="size-4" aria-hidden />Simulasi: menulis sebagai pelanggan</p>
        <IconButton label="Tutup simulasi" onClick={onClose} className="-my-2"><X /></IconButton>
      </div>
      <div className="-mx-3 mt-1 flex gap-2 overflow-x-auto px-3 pb-2 no-scrollbar sm:mx-0 sm:flex-wrap sm:px-0">
        {examples.map((example) => <Button key={example} size="sm" disabled={pending} onClick={() => send(example)}>{example}</Button>)}
      </div>
      <div className="flex items-end gap-2">
        <Textarea value={text} onChange={(event) => setText(event.target.value)} rows={1} aria-label="Pesan pelanggan" placeholder="Tulis pesan pelanggan" className="min-h-11 md:min-h-9" onKeyDown={(event) => { if (event.key === "Enter" && !event.shiftKey) { event.preventDefault(); send(text); } }} />
        <Button type="submit" variant="navy" disabled={!text.trim()} loading={pending}>Kirim</Button>
      </div>
      <p className="mt-2 text-xs text-warning-ink">Balasan dibuat dengan aturan sederhana, bukan model AI. Pesanan dan stok demo ikut berubah.</p>
    </form>
  );
}
