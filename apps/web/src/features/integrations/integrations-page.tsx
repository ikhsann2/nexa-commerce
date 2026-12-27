"use client";

import { AtSign, Globe, Landmark, Mail, MessageCircle, ShoppingBag, Truck, WalletCards, type LucideIcon } from "lucide-react";
import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { Badge, Facts, Notice, PageHeader } from "@/components/ui/display";
import { Field, Input } from "@/components/ui/form";
import { Confirm, Sheet } from "@/components/ui/overlay";
import { Async } from "@/components/ui/states";
import type { Integration } from "@/domain/types";
import { useCommand, useResource } from "@/hooks/use-data";
import { dateTime } from "@/lib/format";

const ICON: Record<string, LucideIcon> = { whatsapp: MessageCircle, midtrans: WalletCards, instagram: AtSign, webchat: Globe, xendit: Landmark, courier: Truck, email: Mail, marketplace: ShoppingBag };
const STATUS = { mock: { label: "Mode simulasi", tone: "warning" }, configured: { label: "Kredensial terisi", tone: "brand" }, planned: { label: "Direncanakan", tone: "neutral" } } as const;

export function IntegrationsPage() {
  const integrations = useResource("integrations");
  const [openId, setOpenId] = useState("");
  return (
    <>
      <PageHeader title="Integrasi" description="Semua koneksi memakai API resmi. Belum ada layanan luar yang benar-benar terhubung pada tahap ini." />
      <Async queries={[integrations]}>
        {(list) => {
          const open = list.find((integration) => integration.id === openId);
          return (
            <>
              {(["Kanal", "Pembayaran", "Pengiriman", "Lainnya"] as const).map((group) => (
                <section key={group} className="border-t">
                  <h2 className="px-4 pt-5 pb-1 text-sm font-semibold sm:px-6 lg:px-8">{group}</h2>
                  <ul className="divide-y">
                    {list.filter((integration) => integration.group === group).map((integration) => {
                      const Icon = ICON[integration.id] ?? Globe;
                      return (
                        <li key={integration.id} className="flex flex-wrap items-center gap-x-4 gap-y-3 px-4 py-4 sm:px-6 lg:px-8">
                          <Icon className="size-5 shrink-0 text-body" strokeWidth={1.75} aria-hidden />
                          <div className="min-w-0 flex-1 basis-52 text-sm"><p className="font-medium">{integration.name}</p><p className="text-muted">{integration.description}</p></div>
                          <Badge tone={STATUS[integration.status].tone}>{STATUS[integration.status].label}</Badge>
                          {integration.status === "planned" ? <span className="text-sm text-muted sm:w-22 sm:text-right">{integration.stage}</span> : <Button className="w-22" aria-label={`Atur ${integration.name}`} onClick={() => setOpenId(integration.id)}>Atur</Button>}
                        </li>
                      );
                    })}
                  </ul>
                </section>
              ))}
              {open && <IntegrationSheet key={`${open.id}-${open.status}`} integration={open} onClose={() => setOpenId("")} />}
            </>
          );
        }}
      </Async>
    </>
  );
}

function IntegrationSheet({ integration, onClose }: { integration: Integration; onClose: () => void }) {
  const [values, setValues] = useState<Record<string, string>>({});
  const [tried, setTried] = useState(false);
  const save = useCommand("integration.save", { success: "Kredensial dicatat. Nilai rahasia tidak disimpan di browser." });
  const test = useCommand("integration.test", { success: "Adapter simulasi merespons" });
  const disconnect = useCommand("integration.disconnect", { success: "Kredensial dihapus, kembali ke mode simulasi" });
  const configured = integration.status === "configured";
  const submit = (event: FormEvent) => {
    event.preventDefault();
    setTried(true);
    if (integration.fields.every((field) => values[field.key]?.trim())) save.mutate({ id: integration.id, values });
  };
  return (
    <Sheet open onOpenChange={(open) => !open && onClose()} title={integration.name} description={integration.description}>
      <div className="space-y-6 p-5">
        <Notice tone="warning" title="Jangan masukkan kunci asli dulu">Formulir ini untuk mencoba alurnya. Penyimpanan terenkripsi baru ada setelah backend dibuat, jadi pakai nilai contoh.</Notice>
        {configured ? (
          <>
            <Facts items={integration.fields.map((field) => [field.label, integration.saved[field.key]])} />
            <Confirm danger title={`Hapus kredensial ${integration.name}?`} description="Integrasi kembali ke mode simulasi." action="Hapus kredensial" onConfirm={() => disconnect.mutate({ id: integration.id })} trigger={<Button variant="danger-outline">Hapus kredensial</Button>} />
          </>
        ) : (
          <form onSubmit={submit} noValidate autoComplete="off" className="space-y-5">
            {integration.fields.map((field) => <Field key={field.key} label={field.label} error={tried && !values[field.key]?.trim() ? `${field.label} wajib diisi.` : undefined} hint={field.secret ? "Setelah disimpan, hanya empat karakter terakhir yang terlihat" : undefined}><Input type={field.secret ? "password" : "text"} autoComplete={field.secret ? "new-password" : "off"} value={values[field.key] ?? ""} onChange={(event) => setValues({ ...values, [field.key]: event.target.value })} /></Field>)}
            <Button type="submit" variant="primary" loading={save.isPending}>Simpan kredensial</Button>
          </form>
        )}
        <section className="border-t pt-5">
          <h3 className="text-sm font-semibold">Uji koneksi</h3>
          <p className="mt-1 text-sm text-muted">{integration.lastTest ? `${integration.lastTest.text} (${dateTime(integration.lastTest.at)})` : "Memeriksa apakah adapter simulasi merespons."}</p>
          <Button className="mt-3" onClick={() => test.mutate({ id: integration.id })} loading={test.isPending}>Uji koneksi</Button>
        </section>
      </div>
    </Sheet>
  );
}
