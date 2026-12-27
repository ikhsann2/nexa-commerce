import type { UseQueryResult } from "@tanstack/react-query";
import { CloudOff, type LucideIcon } from "lucide-react";
import type { ReactNode } from "react";
import { cn } from "@/lib/cn";
import { Button } from "./button";

export function Skeleton({ className }: { className?: string }) {
  return <span aria-hidden className={cn("block h-4 rounded-control bg-line animate-shimmer", className)} />;
}

export function RowsSkeleton({ rows = 6 }: { rows?: number }) {
  return (
    <div role="status" aria-label="Memuat data" className="divide-y px-4 sm:px-6 lg:px-8">
      {Array.from({ length: rows }, (_, index) => (
        <div key={index} className="flex items-center gap-4 py-4">
          <Skeleton className="size-9 rounded-full" />
          <div className="flex-1 space-y-2">
            <Skeleton className="w-2/5" />
            <Skeleton className="h-3 w-1/4" />
          </div>
          <Skeleton className="w-20" />
        </div>
      ))}
    </div>
  );
}

export function EmptyState({ icon: Icon, title, children, action, className }: { icon: LucideIcon; title: string; children?: ReactNode; action?: ReactNode; className?: string }) {
  return (
    <div className={cn("flex flex-col items-center px-6 py-16 text-center", className)}>
      <Icon className="size-7 text-control" strokeWidth={1.5} aria-hidden />
      <p className="mt-4 font-medium">{title}</p>
      {children && <p className="mt-1 max-w-sm text-sm text-muted">{children}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

export function ErrorState({ onRetry }: { onRetry: () => void }) {
  return (
    <div role="alert">
      <EmptyState icon={CloudOff} title="Data belum bisa dimuat" action={<Button onClick={onRetry}>Muat ulang</Button>}>
        Server tidak merespons. Periksa koneksi internet, lalu muat ulang. Data Anda tidak berubah.
      </EmptyState>
    </div>
  );
}

type Results<T extends readonly unknown[]> = { [K in keyof T]: UseQueryResult<T[K]> };

/** Memilih tampilan memuat, gagal, atau berhasil untuk satu atau beberapa sumber data. */
export function Async<T extends readonly unknown[]>({ queries, skeleton, children }: { queries: readonly [...Results<T>]; skeleton?: ReactNode; children: (...data: T) => ReactNode }) {
  const list = queries as readonly UseQueryResult<unknown>[];
  if (list.some((query) => query.isError)) return <ErrorState onRetry={() => list.forEach((query) => void query.refetch())} />;
  if (list.some((query) => query.data === undefined)) return skeleton ?? <RowsSkeleton />;
  return children(...(list.map((query) => query.data) as unknown as T));
}
