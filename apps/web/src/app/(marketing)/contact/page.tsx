import type { Metadata } from "next";
import { PageIntro } from "@/components/marketing/sections";
import { container } from "@/components/marketing/container";
import { ContactForm } from "@/features/contact/contact-form";
import { cn } from "@/lib/cn";

export const metadata: Metadata = { title: "Kontak", description: "Hubungi tim Nexa Commerce.", alternates: { canonical: "/contact" } };

export default function ContactPage() {
  return (
    <>
      <PageIntro title="Ceritakan cara toko Anda bekerja">Kami mencari beberapa toko pilot yang menerima pesanan lewat WhatsApp dan bersedia memberi masukan jujur.</PageIntro>
      <div className={cn(container, "grid gap-x-16 gap-y-12 border-t py-12 pb-20 lg:grid-cols-[1.7fr_1fr]")}>
        <ContactForm />
        <aside><h2 className="font-semibold">Toko pilot yang cocok</h2><ul className="mt-3 divide-y border-y text-sm text-body">{["Tim satu sampai lima orang", "Sebagian besar pesanan datang dari WhatsApp", "Punya 20 sampai 500 varian produk", "Mau memulai dari Mode Saran"].map((text) => <li key={text} className="py-3">{text}</li>)}</ul></aside>
      </div>
    </>
  );
}
