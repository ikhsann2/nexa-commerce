"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { ArrowLeft, Eye, EyeOff } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type ComponentProps } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { Notice } from "@/components/ui/display";
import { Field, Input, Select } from "@/components/ui/form";
import { useCommand } from "@/hooks/use-data";

const email = z.email("Tulis alamat email yang benar.");
const link = "rounded-control font-medium text-brand-strong underline underline-offset-4";

function PasswordInput(props: ComponentProps<typeof Input>) {
  const [visible, setVisible] = useState(false);
  return (
    <span className="relative block">
      <Input {...props} type={visible ? "text" : "password"} className="pr-12" />
      <button type="button" onClick={() => setVisible(!visible)} aria-label={visible ? "Sembunyikan kata sandi" : "Tampilkan kata sandi"} className="absolute inset-y-0 right-0 grid w-11 place-items-center rounded-control text-muted hover:text-ink">{visible ? <EyeOff className="size-4" /> : <Eye className="size-4" />}</button>
    </span>
  );
}

function Title({ title, children }: { title: string; children: React.ReactNode }) {
  return <div className="mb-8"><h1 className="text-2xl font-semibold tracking-tight">{title}</h1><p className="mt-2 text-body">{children}</p></div>;
}

const loginSchema = z.object({ email, password: z.string().min(8, "Kata sandi minimal 8 karakter.") });

export function LoginForm() {
  const router = useRouter();
  const signIn = useCommand("session.signIn", { onSuccess: () => router.push("/dashboard") });
  const { register, handleSubmit, formState: { errors } } = useForm<z.infer<typeof loginSchema>>({ resolver: zodResolver(loginSchema), defaultValues: { email: "", password: "" } });
  return (
    <>
      <Title title="Masuk">Belum punya akun? <Link href="/register" className={link}>Siapkan toko demo</Link></Title>
      <Button variant="primary" size="lg" className="w-full" loading={signIn.isPending} onClick={() => signIn.mutate({})}>Buka toko contoh</Button>
      <p className="mt-2 text-center text-sm text-muted">Langsung masuk ke Rumah Safa, toko busana fiktif</p>
      <div className="my-7 flex items-center gap-4 text-sm text-muted before:h-px before:flex-1 before:bg-line after:h-px after:flex-1 after:bg-line">atau dengan email</div>
      <form onSubmit={handleSubmit(() => signIn.mutate({}))} noValidate className="space-y-5">
        <Field label="Email" error={errors.email?.message}><Input type="email" autoComplete="email" {...register("email")} /></Field>
        <Field label="Kata sandi" error={errors.password?.message}><PasswordInput autoComplete="current-password" {...register("password")} /></Field>
        <div className="flex flex-wrap items-center justify-between gap-3"><Link href="/forgot-password" className={`${link} text-sm`}>Lupa kata sandi?</Link><Button type="submit" loading={signIn.isPending}>Masuk</Button></div>
        <p className="text-sm text-muted">Mode demo belum memeriksa akun, jadi email apa pun akan membuka toko contoh. Jangan pakai kata sandi asli.</p>
      </form>
    </>
  );
}

const registerSchema = z.object({
  name: z.string().trim().min(3, "Nama minimal 3 huruf."),
  email,
  password: z.string().min(10, "Pakai minimal 10 karakter."),
  store: z.string().trim().min(3, "Nama toko minimal 3 huruf."),
  category: z.string(),
});
type RegisterValues = z.infer<typeof registerSchema>;

export function RegisterForm() {
  const router = useRouter();
  const [step, setStep] = useState<1 | 2>(1);
  const create = useCommand("session.signIn", { success: (_, input) => `${input.storeName} siap dicoba`, onSuccess: () => router.push("/dashboard") });
  const { register, handleSubmit, trigger, formState: { errors } } = useForm<RegisterValues>({ resolver: zodResolver(registerSchema), defaultValues: { name: "", email: "", password: "", store: "", category: "Busana muslim" } });
  const next = async () => { if (await trigger(["name", "email", "password"], { shouldFocus: true })) setStep(2); };
  return (
    <>
      <Title title={step === 1 ? "Siapkan toko demo" : "Tentang toko Anda"}>{step === 1 ? <>Sudah punya akun? <Link href="/login" className={link}>Masuk</Link></> : "Produk dan pesanan contoh sudah disiapkan. Anda bisa mengubah semuanya."}</Title>
      <form noValidate onSubmit={step === 1 ? (event) => { event.preventDefault(); void next(); } : handleSubmit((values) => create.mutate({ storeName: values.store, accountName: values.name, accountEmail: values.email }))} className="space-y-5">
        <p className="text-sm text-muted">Langkah {step} dari 2</p>
        {step === 1 ? (
          <>
            <Field label="Nama lengkap" error={errors.name?.message}><Input autoComplete="name" {...register("name")} /></Field>
            <Field label="Email" error={errors.email?.message}><Input type="email" autoComplete="email" {...register("email")} /></Field>
            <Field label="Kata sandi" error={errors.password?.message} hint="Minimal 10 karakter. Di demo, kata sandi tidak disimpan."><PasswordInput autoComplete="new-password" {...register("password")} /></Field>
            <Button type="submit" variant="primary" size="lg" className="w-full">Lanjut</Button>
          </>
        ) : (
          <>
            <Field label="Nama toko" error={errors.store?.message}><Input autoFocus autoComplete="organization" {...register("store")} /></Field>
            <Field label="Jualan apa?"><Select {...register("category")}>{["Busana muslim", "Fashion", "Makanan dan minuman", "Kecantikan", "Rumah tangga", "Lainnya"].map((name) => <option key={name}>{name}</option>)}</Select></Field>
            <div className="flex gap-2"><Button size="lg" onClick={() => setStep(1)}><ArrowLeft />Kembali</Button><Button type="submit" variant="primary" size="lg" className="flex-1" loading={create.isPending}>Buka toko demo</Button></div>
          </>
        )}
      </form>
      <p className="mt-6 text-sm text-muted">Dengan melanjutkan, Anda memahami <Link href="/terms" className="underline underline-offset-4">syarat</Link> dan <Link href="/privacy" className="underline underline-offset-4">privasi</Link> versi demo.</p>
    </>
  );
}

const forgotSchema = z.object({ email });

export function ForgotForm() {
  const [done, setDone] = useState(false);
  const { register, handleSubmit, formState: { errors } } = useForm<z.infer<typeof forgotSchema>>({ resolver: zodResolver(forgotSchema), defaultValues: { email: "" } });
  return (
    <>
      <Title title="Atur ulang kata sandi">Masukkan email akun Anda untuk menerima tautan baru.</Title>
      {done ? (
        <div role="status"><Notice tone="warning" title="Email belum dikirim">Mode demo belum terhubung ke layanan email. Setelah aktif, tautan akan dikirim bila email itu terdaftar.</Notice><Button className="mt-5" onClick={() => setDone(false)}>Coba email lain</Button></div>
      ) : (
        <form noValidate onSubmit={handleSubmit(() => setDone(true))} className="space-y-5">
          <Field label="Email" error={errors.email?.message}><Input type="email" autoComplete="email" {...register("email")} /></Field>
          <Button type="submit" variant="primary" size="lg" className="w-full">Kirim tautan</Button>
        </form>
      )}
      <p className="mt-6 text-sm"><Link href="/login" className={link}>Kembali ke halaman masuk</Link></p>
    </>
  );
}
