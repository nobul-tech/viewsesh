// Spike 7141-67, S1: download the Electron 45.6.2 zip for this platform from
// GitHub Releases, check its SHA-256 against electron.json, and extract it.
// Usage: node fetch-electron.ts <dest-dir>   (prints the executable's path)
// Throwaway spike code, never merged.
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";

const pins = JSON.parse(readFileSync(new URL("./electron.json", import.meta.url), "utf8")) as {
  base: string;
  zips: Record<string, { file: string; sha256: string; exe: string }>;
};

export async function fetchElectron(dest: string): Promise<string> {
  const key = `${process.platform}-${process.arch}`;
  const pin = pins.zips[key];
  if (pin === undefined) throw new Error(`no pinned Electron zip for ${key}`);
  mkdirSync(dest, { recursive: true });
  const zip = join(dest, pin.file);
  const res = await fetch(pins.base + pin.file, { redirect: "follow" });
  if (!res.ok) throw new Error(`HTTP ${res.status} for ${pin.file}`);
  const bytes = Buffer.from(await res.arrayBuffer());
  const got = createHash("sha256").update(bytes).digest("hex");
  if (got !== pin.sha256) throw new Error(`SHA-256 mismatch for ${pin.file}: ${got} (want ${pin.sha256})`);
  writeFileSync(zip, bytes);
  const outDir = join(dest, "app");
  mkdirSync(outDir, { recursive: true });
  const cmd =
    process.platform === "darwin"
      ? ["ditto", ["-x", "-k", zip, outDir]]
      : process.platform === "win32"
        ? // Windows' own bsdtar reads zips; Git Bash's GNU tar may come first on PATH and does not.
          [join(process.env.SystemRoot ?? "C:\\Windows", "System32", "tar.exe"), ["-xf", zip, "-C", outDir]]
        : ["unzip", ["-q", "-o", zip, "-d", outDir]];
  const r = spawnSync(cmd[0] as string, cmd[1] as string[], { stdio: "inherit" });
  if (r.status !== 0) throw new Error(`extract failed: ${cmd[0]} exit ${r.status}`);
  const exe = join(outDir, pin.exe);
  if (!existsSync(exe)) throw new Error(`executable not found after extract: ${exe}`);
  process.stdout.write(`fetch-electron: ${pin.file} sha256 ${got} ok\n`);
  return exe;
}

if (process.argv[1] !== undefined && resolve(process.argv[1]).endsWith("fetch-electron.ts")) {
  const dest = process.argv[2];
  if (dest === undefined || dest === "--help") {
    process.stdout.write("Usage: node fetch-electron.ts <dest-dir>\n");
    process.exit(dest === undefined ? 2 : 0);
  }
  fetchElectron(resolve(dest)).then(
    (exe) => process.stdout.write(`${exe}\n`),
    (e: unknown) => {
      process.stderr.write(`fetch-electron FAILED ${String(e)}\n`);
      process.exit(1);
    },
  );
}
