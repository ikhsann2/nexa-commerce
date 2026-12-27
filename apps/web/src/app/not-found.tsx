import type { Metadata } from "next";
import { SearchX } from "lucide-react";
import { ButtonLink } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/states";

export const metadata: Metadata = { title: "Halaman tidak ditemukan" };

export default function NotFound() {
  return <main className="grid min-h-dvh place-items-center"><EmptyState icon={SearchX} title="Halaman tidak ditemukan" action={<ButtonLink href="/" variant="primary">Ke beranda</ButtonLink>}>Alamatnya mungkin berubah atau salah ketik.</EmptyState></main>;
}
