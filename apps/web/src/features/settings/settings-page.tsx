"use client";

import { ScrollText } from "lucide-react";
import { useState, type FormEvent, type ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { DataTable, FilterTabs, Toolbar, type Column } from "@/components/ui/data-table";
import { PageHeader, SectionHeader } from "@/components/ui/display";
import { Field, Input, SearchInput, Select, SwitchRow, Textarea } from "@/components/ui/form";
import { Async, EmptyState } from "@/components/ui/states";
import type { AuditLog, Settings } from "@/domain/types";
import { useCan, useCommand, useResource } from "@/hooks/use-data";
import { useQueryState } from "@/hooks/use-query-state";
import { dateTime } from "@/lib/format";

type Tab = "toko" | "akun" | "notifikasi" | "audit";

export function SettingsPage() {
  const isAdmin = useCan()("admin", "manage");
  const [value, setTab] = useQueryState("tab", isAdmin ? "toko" : "audit");
  const tab = isAdmin ? (value as Tab) : "audit";
  const settings = useResource("settings");
  const audit = useResource("audit");
  const tabs: { value: Tab; label: string }[] = [{ value: "toko", label: "Toko" }, { value: "akun", label: "Akun" }, { value: "notifikasi", label: "Notifikasi" }, { value: "audit", label: "Catatan audit" }];
  return (
    <>
      <PageHeader title="Pengaturan" />
      <div className="border-b"><FilterTabs label="Bagian pengaturan" value={tab} onChange={setTab} options={isAdmin ? tabs : tabs.slice(3)} /></div>
      <Async queries={[settings, audit]}>
        {(data, log) => (
          <>
            {tab === "toko" && <StoreForm settings={data} />}
            {tab === "akun" && <AccountForm settings={data} />}
            {tab === "notifikasi" && <NotifyForm settings={data} />}
            {tab === "audit" && <AuditTable log={log} />}
          </>
        )}
      </Async>
    </>
  );
}

function Section({ title, description, children }: { title: string; description: string; children: ReactNode }) {
  return <section className="grid gap-x-10 gap-y-5 px-4 py-7 sm:px-6 lg:grid-cols-[17rem_minmax(0,36rem)] lg:px-8"><SectionHeader title={title} description={description} /><div>{children}</div></section>;
}

function StoreForm({ settings }: { settings: Settings }) {
  const [values, setValues] = useState(settings);
  const save = useCommand("settings.save", { success: "Profil toko disimpan" });
  const set = (key: "storeName" | "category" | "city" | "address" | "openFrom" | "openTo") => (event: { target: { value: string } }) => setValues({ ...values, [key]: event.target.value });
  const nameError = values.storeName.trim().length < 3 ? "Nama toko minimal 3 huruf." : undefined;
  const hoursError = values.openFrom >= values.openTo ? "Jam tutup harus setelah jam buka." : undefined;
  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (!nameError && !hoursError) save.mutate({ storeName: values.storeName.trim(), category: values.category, city: values.city, address: values.address, openFrom: values.openFrom, openTo: values.openTo });
  };
  return (
    <form onSubmit={submit} noValidate className="divide-y">
      <Section title="Profil toko" description="Tampil di invoice dan dipakai AI saat memperkenalkan toko.">
        <div className="space-y-5">
          <Field label="Nama toko" error={nameError}><Input value={values.storeName} onChange={set("storeName")} /></Field>
          <div className="grid gap-5 sm:grid-cols-2"><Field label="Kategori"><Input value={values.category} onChange={set("category")} /></Field><Field label="Kota asal kirim"><Input value={values.city} onChange={set("city")} /></Field></div>
          <Field label="Alamat"><Textarea value={values.address} onChange={set("address")} /></Field>
        </div>
      </Section>
      <Section title="Jam kerja petugas" description="Dipakai AI untuk memberi tahu kapan petugas membalas, setelah kanal asli terhubung.">
        <div className="grid grid-cols-2 gap-5"><Field label="Buka"><Input type="time" value={values.openFrom} onChange={set("openFrom")} /></Field><Field label="Tutup" error={hoursError}><Input type="time" value={values.openTo} onChange={set("openTo")} /></Field></div>
        <Button type="submit" variant="primary" className="mt-6" loading={save.isPending}>Simpan profil toko</Button>
      </Section>
    </form>
  );
}

function AccountForm({ settings }: { settings: Settings }) {
  const [name, setName] = useState(settings.accountName);
  const [email, setEmail] = useState(settings.accountEmail);
  const save = useCommand("settings.save", { success: "Akun disimpan" });
  const nameError = name.trim().length < 3 ? "Nama minimal 3 huruf." : undefined;
  const emailError = /^\S+@\S+\.\S+$/.test(email) ? undefined : "Tulis alamat email yang benar.";
  return (
    <form noValidate onSubmit={(event) => { event.preventDefault(); if (!nameError && !emailError) save.mutate({ accountName: name.trim(), accountEmail: email.trim() }); }}>
      <Section title="Akun pemilik" description="Kata sandi dan verifikasi dua langkah tersedia setelah server akun dibuat.">
        <div className="space-y-5">
          <Field label="Nama" error={nameError}><Input value={name} onChange={(event) => setName(event.target.value)} autoComplete="name" /></Field>
          <Field label="Email" error={emailError}><Input type="email" value={email} onChange={(event) => setEmail(event.target.value)} autoComplete="email" /></Field>
          <Button type="submit" variant="primary" loading={save.isPending}>Simpan akun</Button>
        </div>
      </Section>
    </form>
  );
}

const NOTIFY: Record<keyof Settings["notify"], [string, string]> = {
  handoff: ["Percakapan menunggu petugas", "Saat AI menyerahkan percakapan"],
  approval: ["Permintaan persetujuan", "Refund, diskon besar, dan penghapusan data"],
  payment: ["Pembayaran bermasalah", "Dana terlambat atau jumlah tidak sesuai"],
  stock: ["Stok menipis", "Sekali setiap varian turun ke batas minimum"],
  daily: ["Ringkasan harian", "Penjualan dan hal yang tertunda, setiap malam"],
};

function NotifyForm({ settings }: { settings: Settings }) {
  const save = useCommand("settings.save", { success: "Pengaturan notifikasi disimpan" });
  return (
    <Section title="Notifikasi" description="Peringatan keamanan akun selalu dikirim dan tidak bisa dimatikan.">
      <div className="divide-y border-y">{(Object.keys(NOTIFY) as (keyof Settings["notify"])[]).map((key) => <SwitchRow key={key} label={NOTIFY[key][0]} hint={NOTIFY[key][1]} checked={settings.notify[key]} onCheckedChange={(checked) => save.mutate({ notify: { ...settings.notify, [key]: checked } })} />)}</div>
    </Section>
  );
}

function AuditTable({ log }: { log: AuditLog[] }) {
  const [area, setArea] = useState("");
  const [search, setSearch] = useState("");
  const areas = [...new Set(log.map((entry) => entry.area))].sort();
  const visible = log.filter((entry) => (!area || entry.area === area) && `${entry.text} ${entry.actor.name}`.toLowerCase().includes(search.trim().toLowerCase()));
  const columns: Column<AuditLog>[] = [
    { key: "at", header: "Waktu", sort: (entry) => entry.at, cell: (entry) => <span className="whitespace-nowrap tnum">{dateTime(entry.at)}</span> },
    { key: "actor", header: "Pelaku", sort: (entry) => entry.actor.name, cell: (entry) => entry.actor.name },
    { key: "area", header: "Area", cell: (entry) => <span className="text-body">{entry.area}</span> },
    { key: "text", header: "Kejadian", cell: (entry) => entry.text },
  ];
  return (
    <>
      <Toolbar>
        <SearchInput value={search} onChange={setSearch} label="Cari kejadian atau nama" className="min-w-0 flex-1 max-sm:basis-full sm:max-w-xs" />
        <Select aria-label="Area" value={area} onChange={(event) => setArea(event.target.value)} wrapperClassName="max-sm:w-full sm:w-44"><option value="">Semua area</option>{areas.map((name) => <option key={name}>{name}</option>)}</Select>
      </Toolbar>
      <DataTable key={`${area}-${search}`} label="Catatan audit" rows={visible} columns={columns} rowKey={(entry) => entry.id} pageSize={15}
        mobile={(entry) => <div className="text-sm"><p>{entry.text}</p><p className="mt-0.5 text-xs text-muted">{entry.actor.name}, {dateTime(entry.at)}</p></div>}
        empty={<EmptyState icon={ScrollText} title="Tidak ada catatan yang cocok">Setiap perubahan uang, stok, izin, dan tindakan AI tercatat di sini.</EmptyState>} />
    </>
  );
}
