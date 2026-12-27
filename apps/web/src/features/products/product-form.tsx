"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { ImagePlus, Plus, Trash2 } from "lucide-react";
import { useState, type ChangeEvent } from "react";
import { useFieldArray, useForm, useWatch } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";
import { Button, IconButton } from "@/components/ui/button";
import { ProductThumb } from "@/components/ui/display";
import { Field, Input, Select, Textarea } from "@/components/ui/form";
import { Sheet } from "@/components/ui/overlay";
import type { Product, ProductKind } from "@/domain/types";
import { useCommand } from "@/hooks/use-data";
import { toDateInput } from "@/lib/format";

const KINDS: Record<ProductKind, string> = { gamis: "Gamis", tunik: "Tunik", hijab: "Hijab", mukena: "Mukena", celana: "Celana", outer: "Outer", koko: "Koko", ciput: "Ciput" };
const digits = (message: string) => z.string().regex(/^\d+$/, message);

const schema = z.object({
  name: z.string().trim().min(3, "Nama produk minimal 3 huruf."),
  category: z.string().trim().min(2, "Isi kategori."),
  kind: z.enum(Object.keys(KINDS) as [ProductKind, ...ProductKind[]]),
  description: z.string().max(600, "Deskripsi maksimal 600 huruf."),
  promoPercent: z.string().regex(/^\d*$/, "Isi angka saja.").refine((value) => !value || (Number(value) >= 1 && Number(value) <= 90), "Isi antara 1 dan 90."),
  promoUntil: z.string(),
  variants: z.array(z.object({
    id: z.string().optional(),
    sku: z.string().trim().min(2, "Isi SKU.").regex(/^[A-Za-z0-9-]+$/, "Huruf, angka, dan tanda hubung."),
    color: z.string().trim().min(2, "Isi warna."),
    hex: z.string(),
    size: z.string().trim(),
    price: digits("Isi harga.").refine((value) => Number(value) >= 500, "Minimal Rp500."),
    onHand: digits("Isi stok."),
    safety: z.number(),
    min: z.number(),
  })).min(1, "Tambahkan sedikitnya satu varian."),
}).refine((value) => !value.promoPercent || value.promoUntil, { path: ["promoUntil"], message: "Isi tanggal berakhirnya promo." });

type FormValues = z.infer<typeof schema>;
const emptyVariant: FormValues["variants"][number] = { sku: "", color: "", hex: "#9a9da3", size: "", price: "", onHand: "0", safety: 1, min: 3 };

export function ProductForm({ product, categories, onClose }: { product?: Product; categories: string[]; onClose: () => void }) {
  const [photo, setPhoto] = useState(product?.photo);
  const save = useCommand("product.save", { success: product ? "Produk disimpan" : "Produk ditambahkan", onSuccess: onClose });
  const { register, control, handleSubmit, formState: { errors } } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: product
      ? { name: product.name, category: product.category, kind: product.kind, description: product.description, promoPercent: product.promo ? String(product.promo.percent) : "", promoUntil: product.promo ? toDateInput(new Date(product.promo.until)) : "", variants: product.variants.map((variant) => ({ ...variant, price: String(variant.price), onHand: String(variant.onHand) })) }
      : { name: "", category: "", kind: "gamis", description: "", promoPercent: "", promoUntil: "", variants: [emptyVariant] },
  });
  const { fields, append, remove } = useFieldArray({ control, name: "variants", keyName: "key" });
  const kind = useWatch({ control, name: "kind" });
  const firstHex = useWatch({ control, name: "variants.0.hex" });

  const pickPhoto = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) return void toast.error("Pakai foto JPG, PNG, atau WebP.");
    if (file.size > 8_000_000) return void toast.error("Ukuran foto maksimal 8 MB.");
    void resizePhoto(file).then(setPhoto).catch(() => toast.error("Foto tidak bisa dibaca. Coba foto lain."));
  };

  const submit = handleSubmit((values) => save.mutate({
    id: product?.id, name: values.name, category: values.category, kind: values.kind, description: values.description.trim(), photo,
    promo: values.promoPercent ? { percent: Number(values.promoPercent), until: new Date(`${values.promoUntil}T23:59:59`).toISOString() } : undefined,
    variants: values.variants.map((variant) => ({ ...variant, price: Number(variant.price), onHand: Number(variant.onHand) })),
  }));

  return (
    <Sheet open onOpenChange={(open) => !open && onClose()} title={product ? `Ubah ${product.name}` : "Tambah produk"} className="sm:max-w-2xl"
      footer={<><Button onClick={onClose}>Batal</Button><Button type="submit" form="product-form" variant="primary" loading={save.isPending}>Simpan produk</Button></>}>
      <form id="product-form" onSubmit={submit} noValidate className="divide-y">
        <div className="space-y-5 p-5">
          <div className="flex items-center gap-4">
            <ProductThumb kind={kind} hex={firstHex ?? "#9a9da3"} photo={photo} name="Foto produk" className="size-20" />
            <div className="flex flex-wrap gap-2">
              <label className="inline-flex h-11 cursor-pointer items-center gap-2 rounded-control border border-line-strong px-4 text-sm font-medium hover:bg-canvas has-focus-visible:outline-2 has-focus-visible:outline-brand md:h-9">
                <ImagePlus className="size-4" aria-hidden />{photo ? "Ganti foto" : "Unggah foto"}
                <input type="file" accept="image/jpeg,image/png,image/webp" onChange={pickPhoto} className="sr-only" />
              </label>
              {photo && <Button variant="ghost" onClick={() => setPhoto(undefined)}>Hapus foto</Button>}
            </div>
          </div>
          <Field label="Nama produk" error={errors.name?.message}><Input {...register("name")} placeholder="Gamis Aira" /></Field>
          <div className="grid gap-5 sm:grid-cols-2">
            <Field label="Kategori" error={errors.category?.message}><Input {...register("category")} list="kategori" /></Field>
            <datalist id="kategori">{categories.map((name) => <option key={name} value={name} />)}</datalist>
            <Field label="Bentuk" hint="Untuk gambar saat foto belum ada"><Select {...register("kind")}>{Object.entries(KINDS).map(([value, label]) => <option key={value} value={value}>{label}</option>)}</Select></Field>
          </div>
          <Field label="Deskripsi" optional error={errors.description?.message} hint="Tulis bahan, ukuran, dan cara rawat. AI memakai ini untuk menjawab."><Textarea {...register("description")} rows={3} /></Field>
        </div>

        <fieldset className="p-5">
          <legend className="sr-only">Promo</legend>
          <div className="grid gap-5 sm:grid-cols-2">
            <Field label="Potongan promo (%)" optional error={errors.promoPercent?.message}><Input inputMode="numeric" {...register("promoPercent")} placeholder="0" /></Field>
            <Field label="Promo sampai" optional error={errors.promoUntil?.message}><Input type="date" min={toDateInput(new Date())} {...register("promoUntil")} /></Field>
          </div>
        </fieldset>

        <fieldset className="p-5">
          <legend className="sr-only">Varian</legend>
          <div className="flex items-center justify-between gap-3"><p className="font-semibold">Varian</p><Button size="sm" onClick={() => append(emptyVariant)}><Plus />Tambah varian</Button></div>
          {errors.variants?.message && <p role="alert" className="mt-2 text-xs text-danger-ink">{errors.variants.message}</p>}
          <ul className="mt-4 space-y-6">
            {fields.map((field, index) => {
              const error = errors.variants?.[index];
              const existing = Boolean(field.id);
              return (
                <li key={field.key} className="grid grid-cols-2 gap-x-3 gap-y-4 border-l-2 border-line-strong pl-4 sm:grid-cols-6">
                  <Field label="Warna" error={error?.color?.message} className="sm:col-span-2"><Input {...register(`variants.${index}.color`)} placeholder="Navy" /></Field>
                  <Field label="Contoh warna"><Input type="color" {...register(`variants.${index}.hex`)} className="p-1" /></Field>
                  <Field label="Ukuran" optional error={error?.size?.message}><Input {...register(`variants.${index}.size`)} placeholder="L" /></Field>
                  <Field label="SKU" error={error?.sku?.message} className="sm:col-span-2"><Input {...register(`variants.${index}.sku`)} placeholder="AIR-NV-L" autoCapitalize="characters" /></Field>
                  <Field label="Harga (Rp)" error={error?.price?.message} className="sm:col-span-2"><Input inputMode="numeric" {...register(`variants.${index}.price`)} placeholder="289000" /></Field>
                  <Field label={existing ? "Stok fisik" : "Stok awal"} error={error?.onHand?.message} className="sm:col-span-3" hint={existing ? "Diubah lewat halaman Stok" : undefined}><Input inputMode="numeric" {...register(`variants.${index}.onHand`)} readOnly={existing} className={existing ? "bg-sunken text-muted" : ""} /></Field>
                  <div className="self-start sm:pt-[1.625rem]"><IconButton label={`Hapus varian ${index + 1}`} disabled={fields.length === 1} onClick={() => remove(index)}><Trash2 /></IconButton></div>
                </li>
              );
            })}
          </ul>
        </fieldset>
      </form>
    </Sheet>
  );
}

/** Diperkecil di perangkat agar ringan disimpan dan metadata foto (termasuk lokasi) ikut terhapus. */
async function resizePhoto(file: File): Promise<string> {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, 480 / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  canvas.getContext("2d")!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  return canvas.toDataURL("image/jpeg", 0.82);
}
