"use client";

import { ChevronDown, Search, X } from "lucide-react";
import { Switch as SwitchPrimitive } from "radix-ui";
import { cloneElement, useId, type ComponentProps, type ReactElement } from "react";
import { cn } from "@/lib/cn";

const control =
  "w-full rounded-control border border-control bg-white text-sm text-ink placeholder:text-muted transition-colors hover:border-body focus-visible:border-brand focus-visible:outline-2 focus-visible:outline-offset-0 focus-visible:outline-brand/30 disabled:bg-sunken disabled:text-muted aria-invalid:border-danger";

export function Input({ className, ...props }: ComponentProps<"input">) {
  return <input className={cn(control, "h-11 px-3 md:h-9", className)} {...props} />;
}

export function Textarea({ className, ...props }: ComponentProps<"textarea">) {
  return <textarea rows={3} className={cn(control, "min-h-20 resize-y px-3 py-2", className)} {...props} />;
}

/** Select bawaan sengaja dipakai: di ponsel ia membuka pemilih sistem yang nyaman. */
export function Select({ className, wrapperClassName, children, ...props }: ComponentProps<"select"> & { wrapperClassName?: string }) {
  return (
    <span className={cn("relative block", wrapperClassName)}>
      <select className={cn(control, "h-11 appearance-none truncate pr-9 pl-3 md:h-9", className)} {...props}>
        {children}
      </select>
      <ChevronDown className="pointer-events-none absolute top-1/2 right-3 size-4 -translate-y-1/2 text-muted" aria-hidden />
    </span>
  );
}

interface FieldProps {
  label: string;
  hint?: string;
  error?: string;
  optional?: boolean;
  className?: string;
  children: ReactElement<{ id?: string; "aria-describedby"?: string; "aria-invalid"?: boolean }>;
}

/** Menghubungkan label, petunjuk, dan pesan salah dengan kolomnya. */
export function Field({ label, hint, error, optional, className, children }: FieldProps) {
  const auto = useId();
  const id = children.props.id ?? auto;
  const noteId = `${id}-note`;
  const note = error ?? hint;
  return (
    <div className={cn("min-w-0", className)}>
      <label htmlFor={id} className="mb-1.5 block text-sm font-medium text-ink">
        {label}
        {optional && <span className="font-normal text-muted"> (opsional)</span>}
      </label>
      {cloneElement(children, { id, "aria-describedby": note ? noteId : undefined, "aria-invalid": error ? true : undefined })}
      {note && (
        <p id={noteId} role={error ? "alert" : undefined} className={cn("mt-1.5 text-xs", error ? "text-danger-ink" : "text-muted")}>
          {note}
        </p>
      )}
    </div>
  );
}

export function SearchInput({ value, onChange, label, className }: { value: string; onChange: (value: string) => void; label: string; className?: string }) {
  return (
    <div className={cn("relative", className)}>
      <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted" aria-hidden />
      <Input type="search" value={value} onChange={(event) => onChange(event.target.value)} placeholder={label} aria-label={label} className="pr-9 pl-9 [&::-webkit-search-cancel-button]:hidden" />
      {value && (
        <button type="button" onClick={() => onChange("")} aria-label="Kosongkan pencarian" className="absolute top-1/2 right-1 grid size-8 -translate-y-1/2 place-items-center rounded-control text-muted hover:text-ink">
          <X className="size-4" />
        </button>
      )}
    </div>
  );
}

export function Switch({ className, ...props }: ComponentProps<typeof SwitchPrimitive.Root>) {
  return (
    <SwitchPrimitive.Root
      className={cn("relative inline-flex h-6 w-10 shrink-0 items-center rounded-full bg-control transition-colors before:absolute before:-inset-2.5 disabled:opacity-50 data-[state=checked]:bg-brand", className)}
      {...props}
    >
      <SwitchPrimitive.Thumb className="block size-5 translate-x-0.5 rounded-full bg-white shadow-sm transition-transform data-[state=checked]:translate-x-[1.125rem]" />
    </SwitchPrimitive.Root>
  );
}

export function SwitchRow({ label, hint, ...props }: { label: string; hint?: string } & ComponentProps<typeof Switch>) {
  const id = useId();
  return (
    <div className="flex items-start justify-between gap-6 py-3.5">
      <label htmlFor={id} className="min-w-0">
        <span className="block text-sm font-medium">{label}</span>
        {hint && <span className="mt-0.5 block text-sm text-muted">{hint}</span>}
      </label>
      <Switch id={id} {...props} />
    </div>
  );
}

/** Pilihan tunggal yang ringkas, dibangun dari radio agar panah keyboard bekerja. */
export function Segmented<T extends string>({ label, value, onChange, options, className }: { label: string; value: T; onChange: (value: T) => void; options: { value: T; label: string }[]; className?: string }) {
  const name = useId();
  return (
    <fieldset className={cn("inline-flex max-w-full overflow-x-auto rounded-control bg-sunken p-0.5 no-scrollbar", className)}>
      <legend className="sr-only">{label}</legend>
      {options.map((option) => (
        <label
          key={option.value}
          className="relative flex h-10 flex-1 items-center justify-center rounded-[0.3rem] px-3 text-sm whitespace-nowrap text-body has-checked:bg-white has-checked:font-medium has-checked:text-ink has-checked:shadow-sm has-focus-visible:outline-2 has-focus-visible:outline-brand md:h-8"
        >
          <input type="radio" name={name} value={option.value} checked={value === option.value} onChange={() => onChange(option.value)} className="absolute inset-0 cursor-pointer appearance-none opacity-0" />
          {option.label}
        </label>
      ))}
    </fieldset>
  );
}
