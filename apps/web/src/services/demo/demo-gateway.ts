import type { CommandInput, CommandName, CommandResult, CommerceGateway, ResourceKey, Resources } from "../contracts";
import { execute } from "./commands";
import { createSeed, type Db } from "./seed";

const STORAGE_KEY = "nexa-demo-v3";
const MAX_AGE = 20 * 3_600_000;

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

/** Menjalankan seluruh aturan bisnis di browser dengan data contoh. Tidak ada jaringan yang dipakai. */
export class DemoGateway implements CommerceGateway {
  readonly mode = "demo";
  private db: Db | null = null;
  /** Dinyalakan dari menu demo untuk melihat tampilan gagal memuat. */
  outage = false;

  private load(): Db {
    if (this.db) return this.db;
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? "null") as { at: number; db: Db } | null;
      if (saved && Date.now() - saved.at < MAX_AGE) {
        this.db = saved.db;
        return saved.db;
      }
    } catch {
      // Penyimpanan rusak atau diblokir: mulai dari data awal.
    }
    this.db = createSeed();
    this.persist();
    return this.db;
  }

  private persist(): void {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({ at: Date.now(), db: this.db }));
    } catch {
      // Tanpa penyimpanan, demo tetap berjalan sampai halaman ditutup.
    }
  }

  async read<K extends ResourceKey>(key: K): Promise<Resources[K]> {
    const local = key === "session" || key === "settings";
    if (!local) await wait(this.db ? 60 : 320);
    if (this.outage && !local) throw new Error("Demo: server tidak merespons");
    return structuredClone(this.load()[key]);
  }

  async run<K extends CommandName>(name: K, input: CommandInput<K>): Promise<CommandResult<K>> {
    await wait(name === "conversation.simulate" ? 900 : 180);
    if (this.outage && !name.startsWith("session.")) throw new Error("Demo: server tidak merespons");
    // Perubahan dikerjakan pada salinan, jadi perintah yang gagal tidak meninggalkan jejak.
    const draft = structuredClone(this.load());
    const result = execute(draft, name, input);
    this.db = draft;
    this.persist();
    return result;
  }

  reset(): void {
    const session = this.load().session;
    this.db = { ...createSeed(), session };
    this.persist();
  }
}
