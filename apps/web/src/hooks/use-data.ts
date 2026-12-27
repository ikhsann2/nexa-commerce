"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { can, type Access, type Area } from "@/domain/permissions";
import { DomainError, gateway, type CommandInput, type CommandName, type CommandResult, type ResourceKey } from "@/services";

export function useResource<K extends ResourceKey>(key: K) {
  return useQuery({ queryKey: [key], queryFn: () => gateway.read(key) });
}

interface CommandOptions<K extends CommandName> {
  success?: string | ((result: CommandResult<K>, input: CommandInput<K>) => string);
  onSuccess?: (result: CommandResult<K>, input: CommandInput<K>) => void;
}

/** Menjalankan perintah, menampilkan hasilnya, lalu menyegarkan data yang tampil. */
export function useCommand<K extends CommandName>(name: K, options: CommandOptions<K> = {}) {
  const client = useQueryClient();
  return useMutation<CommandResult<K>, Error, CommandInput<K>>({
    mutationFn: (input) => gateway.run(name, input),
    onSuccess: async (result, input) => {
      await client.invalidateQueries();
      if (options.success) toast.success(typeof options.success === "function" ? options.success(result, input) : options.success);
      options.onSuccess?.(result, input);
    },
    onError: (error) => {
      if (!(error instanceof DomainError)) console.error(`Perintah ${name} gagal`, error);
      toast.error(error instanceof DomainError ? error.message : "Perubahan belum tersimpan karena server tidak merespons. Coba lagi sebentar.");
    },
  });
}

export function useCan() {
  const { data } = useResource("session");
  return (area: Area, access: Access = "read") => (data ? can(data.role, area, access) : false);
}
