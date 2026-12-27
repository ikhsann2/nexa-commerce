"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { Notice } from "@/components/ui/display";
import { Field, Input, Select, Textarea } from "@/components/ui/form";

const schema = z.object({
  name: z.string().trim().min(3, "Nama minimal 3 huruf."),
  email: z.email("Tulis alamat email yang benar."),
  topic: z.string(),
  message: z.string().trim().min(20, "Ceritakan sedikit lebih lengkap, minimal 20 huruf."),
});
type Values = z.infer<typeof schema>;

export function ContactForm() {
  const [checked, setChecked] = useState<Values | null>(null);
  const [copied, setCopied] = useState(false);
  const { register, handleSubmit, formState: { errors } } = useForm<Values>({ resolver: zodResolver(schema), defaultValues: { name: "", email: "", topic: "Menjadi toko pilot", message: "" } });

  if (checked) {
    const text = `${checked.topic}\n\n${checked.message}\n\n${checked.name}, ${checked.email}`;
    return (
      <div role="status" className="space-y-5">
        <Notice tone="warning" title="Pesan belum terkirim">Isian Anda sudah benar, tetapi layanan email situs ini belum terhubung. Salin pesannya agar tidak perlu menulis ulang nanti.</Notice>
        <pre className="border-l-2 border-line-strong pl-4 font-sans text-sm whitespace-pre-wrap text-body">{text}</pre>
        <div className="flex flex-wrap gap-2"><Button variant="primary" onClick={() => void navigator.clipboard.writeText(text).then(() => setCopied(true))}>{copied ? "Tersalin" : "Salin pesan"}</Button><Button onClick={() => setChecked(null)}>Ubah pesan</Button></div>
      </div>
    );
  }
  return (
    <form onSubmit={handleSubmit(setChecked)} noValidate className="space-y-5">
      <div className="grid gap-5 sm:grid-cols-2">
        <Field label="Nama" error={errors.name?.message}><Input {...register("name")} autoComplete="name" /></Field>
        <Field label="Email" error={errors.email?.message}><Input type="email" {...register("email")} autoComplete="email" /></Field>
      </div>
      <Field label="Tentang apa?"><Select {...register("topic")}>{["Menjadi toko pilot", "Pertanyaan produk", "Kerja sama integrasi", "Data pribadi"].map((topic) => <option key={topic}>{topic}</option>)}</Select></Field>
      <Field label="Pesan" error={errors.message?.message}><Textarea rows={6} {...register("message")} placeholder="Jualan apa, lewat kanal mana, dan bagian mana yang paling merepotkan?" /></Field>
      <Button type="submit" variant="primary" size="lg">Periksa pesan</Button>
    </form>
  );
}
