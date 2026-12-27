// Menyiapkan dan menjalankan Nexa Commerce di komputer sendiri.
// Dipanggil oleh jalankan.bat, atau langsung: node scripts/jalankan.mjs
import { spawn, spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { connect, createServer } from "node:net";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const web = join(dirname(fileURLToPath(import.meta.url)), "..", "apps", "web");
const windows = process.platform === "win32";
const openBrowser = !process.argv.includes("--tanpa-browser");
const say = (text = "") => console.log(text ? `  ${text}` : "");

function stop(...lines) {
  say();
  lines.forEach((line) => say(line));
  process.exit(1);
}

const [major, minor] = process.versions.node.split(".").map(Number);
if (major < 20 || (major === 20 && minor < 9)) {
  stop(`Node.js ${process.versions.node} terlalu lama. Perlu versi 20.9 atau lebih baru.`, "Unduh versi LTS di https://nodejs.org, pasang, lalu jalankan lagi.");
}

// Pemasangan hanya diulang bila daftar paket berubah.
const lock = createHash("sha256").update(readFileSync(join(web, "package-lock.json"))).digest("hex");
const marker = join(web, "node_modules", ".nexa-terpasang");
if (!existsSync(marker) || readFileSync(marker, "utf8") !== lock) {
  say("Memasang paket yang diperlukan. Ini hanya sekali dan butuh internet.");
  say();
  const install = spawnSync("npm ci --no-audit --no-fund", { cwd: web, stdio: "inherit", shell: true });
  if (install.status !== 0) stop("Pemasangan paket gagal.", "Periksa koneksi internet, tutup terminal Nexa lain yang masih terbuka, lalu coba lagi.");
  writeFileSync(marker, lock);
}

const FIRST_PORT = 4100;
const LAST_PORT = 4119;

// Di Windows, port bisa tampak kosong di satu alamat padahal dipakai di alamat lain. Karena itu keduanya diperiksa.
const answers = (port, host) =>
  new Promise((resolve) => {
    const socket = connect({ port, host, timeout: 400 });
    const finish = (used) => { socket.destroy(); resolve(used); };
    socket.once("connect", () => finish(true)).once("error", () => finish(false)).once("timeout", () => finish(false));
  });
const canListen = (port) =>
  new Promise((resolve) => {
    const probe = createServer();
    probe.once("error", () => resolve(false));
    probe.listen(port, "localhost", () => probe.close(() => resolve(true)));
  });
const isFree = async (port) => !(await answers(port, "127.0.0.1")) && !(await answers(port, "::1")) && (await canListen(port));

let port = FIRST_PORT;
while (port <= LAST_PORT && !(await isFree(port))) port += 1;
if (port > LAST_PORT) stop(`Port ${FIRST_PORT} sampai ${LAST_PORT} sedang dipakai.`, "Tutup program web lain, lalu coba lagi.");

const url = `http://localhost:${port}`;
say();
say(`Menyalakan Nexa Commerce di ${url}`);
say("Untuk berhenti, tekan Ctrl+C atau tutup jendela ini.");
say();

const next = join(web, "node_modules", "next", "dist", "bin", "next");
const server = spawn(process.execPath, [next, "dev", "-H", "localhost", "-p", String(port)], { cwd: web, stdio: "inherit" });
let running = true;
server.on("exit", (code) => {
  running = false;
  process.exit(code ?? 0);
});
for (const signal of ["SIGINT", "SIGTERM"]) process.on(signal, () => server.kill(signal));

while (running) {
  await new Promise((resolve) => setTimeout(resolve, 700));
  const ready = await fetch(url).then((response) => response.ok, () => false);
  if (!ready) continue;
  say();
  say(`Siap dipakai: ${url}`);
  if (openBrowser) {
    const [command, args] = windows ? ["cmd", ["/c", "start", "", url]] : [process.platform === "darwin" ? "open" : "xdg-open", [url]];
    spawn(command, args, { stdio: "ignore", detached: true }).on("error", () => say("Browser tidak terbuka sendiri. Buka alamat di atas."));
  }
  break;
}
