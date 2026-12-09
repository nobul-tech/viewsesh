// Spike 7141-74 S6: download the Electron 45.6.2 release zip for this
// platform from GitHub Releases into a new empty directory, check its
// SHA-256 and extract it. The SHA-256 values are the release assets'
// digests, read with `gh api repos/electron/electron/releases/tags/v45.6.2`
// on 2026-12-09 (they match the pins of mission 7141-67's spike, taken from
// the release's SHASUMS256.txt). Approved: D7141-069, D7141-070, RFI 7141-90.
// Usage: node s6-fetch-electron.ts <new-empty-dir>   (last line: executable)
// Throwaway, never merged.
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readdirSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";

const BASE = "https://github.com/electron/electron/releases/download/v45.6.2/";
const PINS: Record<string, { file: string; sha256: string; exe: string }> = {
  "darwin-arm64": {
    file: "electron-v45.6.2-darwin-arm64.zip",
    sha256: "6b09fcc666a880fa5431730b71c7cf4c8149b02603c025c2e827bc6f8a54f50d",
    exe: "Electron.app/Contents/MacOS/Electron",
  },
  "linux-x64": {
    file: "electron-v45.6.2-linux-x64.zip",
    sha256: "4beccc1630912fadb849df005f950a19c521d2f4bac5be0627e3c70d665d0203",
    exe: "electron",
  },
  "win32-x64": {
    file: "electron-v45.6.2-win32-x64.zip",
    sha256: "0aa6bf239dec143cff672ff7e86ff8c1d4ff27b6539f604758d0607403905290",
    exe: "electron.exe",
  },
};

const dest = process.argv[2];
if (dest === undefined || dest === "--help") {
  process.stdout.write("Usage: node s6-fetch-electron.ts <new-empty-dir>\n");
  process.exit(dest === undefined ? 2 : 0);
}
const dir = resolve(dest);
mkdirSync(dir, { recursive: true });
if (readdirSync(dir).length !== 0) throw new Error(`not empty: ${dir}`);
const pin = PINS[`${process.platform}-${process.arch}`];
if (pin === undefined) throw new Error(`no pinned Electron zip for ${process.platform}-${process.arch}`);
const res = await fetch(BASE + pin.file, { redirect: "follow" });
if (!res.ok) throw new Error(`HTTP ${res.status} for ${pin.file}`);
const bytes = Buffer.from(await res.arrayBuffer());
const got = createHash("sha256").update(bytes).digest("hex");
if (got !== pin.sha256) throw new Error(`SHA-256 mismatch for ${pin.file}: ${got} (want ${pin.sha256})`);
const zip = join(dir, pin.file);
writeFileSync(zip, bytes);
const out = join(dir, "app");
mkdirSync(out);
const [cmd, args] =
  process.platform === "darwin"
    ? ["ditto", ["-x", "-k", zip, out]]
    : process.platform === "win32"
      ? [join(process.env.SystemRoot ?? "C:\\Windows", "System32", "tar.exe"), ["-xf", zip, "-C", out]]
      : ["unzip", ["-q", zip, "-d", out]];
const r = spawnSync(cmd, args, { stdio: "inherit" });
if (r.status !== 0) throw new Error(`extract failed: ${cmd} exit ${r.status}`);
const exe = join(out, pin.exe);
if (!existsSync(exe)) throw new Error(`executable not found: ${exe}`);
process.stdout.write(`@@S6F ${JSON.stringify({ url: BASE + pin.file, bytes: bytes.length, sha256: got, date: new Date().toISOString() })}\n`);
process.stdout.write(`${exe}\n`);
