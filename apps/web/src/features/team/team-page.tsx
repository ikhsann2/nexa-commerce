"use client";

import { Check, Plus, UserMinus } from "lucide-react";
import { useState, type FormEvent } from "react";
import { Button, IconButton } from "@/components/ui/button";
import { Avatar, Badge, PageHeader } from "@/components/ui/display";
import { Field, Input, Select } from "@/components/ui/form";
import { Confirm, Dialog } from "@/components/ui/overlay";
import { Async } from "@/components/ui/states";
import { AREA_LABEL, MATRIX, ROLE_LABEL, ROLES, type Access, type Area } from "@/domain/permissions";
import type { Member, Role } from "@/domain/types";
import { useCommand, useResource } from "@/hooks/use-data";
import { ago } from "@/lib/format";

const ACCESS: Record<Access, string> = { manage: "Kelola", request: "Ajukan", read: "Lihat", none: "–" };
const ROLE_HINT: Record<Role, string> = {
  owner: "Semua akses, termasuk langganan dan tim",
  supervisor: "Semua operasional dan persetujuan",
  sales: "Inbox, pesanan, dan pelanggan",
  cs: "Inbox dan pelanggan, dapat mengajukan refund",
  warehouse: "Stok dan pengiriman, tanpa pendapatan dan chat",
};

export function TeamPage() {
  const members = useResource("members");
  const [inviting, setInviting] = useState(false);
  return (
    <>
      <PageHeader title="Tim" description="Setiap orang hanya melihat yang diperlukan untuk pekerjaannya." actions={<Button variant="primary" onClick={() => setInviting(true)}><Plus />Undang anggota</Button>} />
      <Async queries={[members]}>{(list) => <Members members={list} />}</Async>
      <AccessMatrix />
      {inviting && <InviteDialog onClose={() => setInviting(false)} />}
    </>
  );
}

function Members({ members }: { members: Member[] }) {
  const setRole = useCommand("member.role", { success: (_, input) => `Peran diubah menjadi ${ROLE_LABEL[input.role]}` });
  const remove = useCommand("member.remove", { success: "Anggota dikeluarkan" });
  return (
    <ul className="divide-y border-y">
      {members.map((member) => (
        <li key={member.id} className="flex flex-wrap items-center gap-x-4 gap-y-3 px-4 py-4 sm:px-6 lg:px-8">
          <Avatar name={member.name} />
          <div className="min-w-0 flex-1 text-sm"><p className="font-medium">{member.name}</p><p className="truncate text-muted">{member.email}</p></div>
          <p className="w-32 text-sm text-muted max-md:hidden">{member.status === "invited" ? <Badge tone="warning">Menunggu</Badge> : member.lastSeen && ago(member.lastSeen)}</p>
          <div className="flex items-center gap-1 max-sm:w-full">
            <Select aria-label={`Peran ${member.name}`} value={member.role} onChange={(event) => setRole.mutate({ id: member.id, role: event.target.value as Role })} wrapperClassName="flex-1 sm:w-48">{ROLES.map((role) => <option key={role} value={role}>{ROLE_LABEL[role]}</option>)}</Select>
            <Confirm danger title={`Keluarkan ${member.name}?`} description="Aksesnya langsung berhenti. Riwayat pekerjaannya tetap tersimpan." action="Keluarkan" onConfirm={() => remove.mutate({ id: member.id })} trigger={<IconButton label={`Keluarkan ${member.name}`} disabled={member.role === "owner"}><UserMinus /></IconButton>} />
          </div>
        </li>
      ))}
    </ul>
  );
}

function AccessMatrix() {
  return (
    <section className="py-8">
      <div className="px-4 sm:px-6 lg:px-8"><h2 className="font-semibold">Hak akses tiap peran</h2><p className="mt-0.5 text-sm text-muted">Tidak ada yang bisa menyetujui permintaannya sendiri.</p></div>
      <div tabIndex={0} role="region" aria-label="Tabel hak akses" className="mt-4 relative overflow-x-auto border-y -outline-offset-2">
        <table className="w-full min-w-2xl text-sm">
          <thead><tr className="border-b bg-canvas text-left text-body"><th scope="col" className="sticky left-0 bg-canvas py-2.5 pr-3 pl-4 font-medium sm:pl-6 lg:pl-8">Area</th>{ROLES.map((role) => <th key={role} scope="col" className="px-3 py-2.5 font-medium">{ROLE_LABEL[role]}</th>)}</tr></thead>
          <tbody className="divide-y">{(Object.keys(MATRIX) as Area[]).map((area) => <tr key={area}><th scope="row" className="sticky left-0 bg-white py-2.5 pr-3 pl-4 text-left font-medium sm:pl-6 lg:pl-8">{AREA_LABEL[area]}</th>{ROLES.map((role) => { const access = MATRIX[area][role]; return <td key={role} className={`px-3 py-2.5 ${access === "none" ? "text-muted" : ""}`}>{access === "manage" && <Check className="mr-1.5 inline size-4 text-success" aria-hidden />}{ACCESS[access]}{access === "none" && <span className="sr-only">Tidak ada akses</span>}</td>; })}</tr>)}</tbody>
        </table>
      </div>
    </section>
  );
}

function InviteDialog({ onClose }: { onClose: () => void }) {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [role, setRole] = useState<Role>("sales");
  const [tried, setTried] = useState(false);
  const invite = useCommand("member.invite", { success: "Undangan dicatat. Email dikirim setelah layanan email terhubung.", onSuccess: onClose });
  const nameError = name.trim().length < 3 ? "Nama minimal 3 huruf." : undefined;
  const emailError = /^\S+@\S+\.\S+$/.test(email.trim()) ? undefined : "Tulis alamat email yang benar.";
  const submit = (event: FormEvent) => { event.preventDefault(); setTried(true); if (!nameError && !emailError) invite.mutate({ name: name.trim(), email: email.trim(), role }); };
  return (
    <Dialog open onOpenChange={(open) => !open && onClose()} title="Undang anggota" footer={<><Button onClick={onClose}>Batal</Button><Button type="submit" form="invite-form" variant="primary" loading={invite.isPending}>Undang</Button></>}>
      <form id="invite-form" onSubmit={submit} noValidate className="space-y-5">
        <Field label="Nama" error={tried ? nameError : undefined}><Input value={name} onChange={(event) => setName(event.target.value)} autoComplete="off" /></Field>
        <Field label="Email" error={tried ? emailError : undefined}><Input type="email" value={email} onChange={(event) => setEmail(event.target.value)} autoComplete="off" /></Field>
        <Field label="Peran" hint={ROLE_HINT[role]}><Select value={role} onChange={(event) => setRole(event.target.value as Role)}>{ROLES.map((value) => <option key={value} value={value}>{ROLE_LABEL[value]}</option>)}</Select></Field>
      </form>
    </Dialog>
  );
}
