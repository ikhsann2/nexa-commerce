import { Notice } from "@/components/ui/display";
import { cn } from "@/lib/cn";
import { container } from "./container";

export function LegalPage({ title, intro, sections }: { title: string; intro: string; sections: [string, string[]][] }) {
  return (
    <article className={cn(container, "py-14 sm:py-20")}>
      <div className="max-w-2xl">
        <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">{title}</h1>
        <p className="mt-4 text-lg text-body">{intro}</p>
        <Notice tone="warning" title="Masih rancangan" className="mt-8">Dokumen ini belum ditinjau penasihat hukum dan belum berlaku mengikat. Versi final terbit sebelum toko pilot pertama dilayani.</Notice>
        {sections.map(([heading, paragraphs]) => <section key={heading} className="mt-10"><h2 className="text-xl font-semibold tracking-tight">{heading}</h2>{paragraphs.map((text) => <p key={text} className="mt-3 text-body">{text}</p>)}</section>)}
      </div>
    </article>
  );
}
