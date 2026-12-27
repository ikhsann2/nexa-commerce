"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useCallback } from "react";

/** Keadaan layar yang tersimpan di alamat, sehingga bisa dibagikan dan tombol Kembali bekerja. */
export function useQueryState(key: string, fallback = ""): [string, (value: string) => void] {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const value = params.get(key) ?? fallback;
  const setValue = useCallback(
    (next: string) => {
      const updated = new URLSearchParams(window.location.search);
      if (!next || next === fallback) updated.delete(key);
      else updated.set(key, next);
      const query = updated.toString();
      const url = query ? `${pathname}?${query}` : pathname;
      // Membuka detail menambah riwayat; mengubah filter tidak.
      if (key === "id" && next) router.push(url, { scroll: false });
      else router.replace(url, { scroll: false });
    },
    [fallback, key, pathname, router],
  );
  return [value, setValue];
}
