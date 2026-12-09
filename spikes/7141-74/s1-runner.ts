// Spike 7141-74 S1: run s1-probe.ts twice with this Node, once under
// --permission (read and write granted on one new scratch directory only)
// and once without (the control), each in its own new directory.
// Usage: node s1-runner.ts <work-dir>
// Throwaway, never merged.
import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync } from "node:fs";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const work = process.argv[2];
if (work === undefined || work === "--help") {
  process.stdout.write("Usage: node s1-runner.ts <work-dir>\n");
  process.exit(work === undefined ? 2 : 0);
}
mkdirSync(resolve(work), { recursive: true });
const probePath = fileURLToPath(new URL("./s1-probe.ts", import.meta.url));

let failed = false;
for (const mode of ["permission", "control"]) {
  const dir = mkdtempSync(join(resolve(work), `s1-${mode}-`));
  const flags =
    mode === "permission" ? ["--permission", `--allow-fs-read=${dir}`, `--allow-fs-write=${dir}`] : [];
  const argv = [...flags, probePath, dir, mode];
  process.stdout.write(`$ ${process.execPath} ${argv.join(" ")}\n`);
  const r = spawnSync(process.execPath, argv, { encoding: "utf8" });
  process.stdout.write(r.stdout);
  if (r.stderr !== "") process.stdout.write(`[stderr] ${r.stderr.trim().split("\n").join("\n[stderr] ")}\n`);
  process.stdout.write(`exit=${r.status} signal=${r.signal}\n`);
  if (r.status !== 0) failed = true;
}
process.exit(failed ? 1 : 0);
