// Spike 7141-74 S2, parent: run s2-child.ts once per variant, each with a
// new empty directory X, and record which directory receives SQLite's
// temporary files during the child's sort. Evidence per directory: fs.watch
// events, a directory listing every 25 ms, and the child's open files
// (/proc/<pid>/fd on Linux, `lsof -p` on macOS).
// Usage: node s2-runner.ts <work-dir>
// Prints "@@S2 <json>" lines. Throwaway, never merged.
import { type ChildProcess, spawn, spawnSync } from "node:child_process";
import { existsSync, type FSWatcher, mkdirSync, mkdtempSync, readdirSync, readlinkSync, realpathSync, rmSync, watch } from "node:fs";
import * as os from "node:os";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const work = process.argv[2];
if (work === undefined || work === "--help") {
  process.stdout.write("Usage: node s2-runner.ts <work-dir>\n");
  process.exit(work === undefined ? 2 : 0);
}
const root = resolve(work);
mkdirSync(root, { recursive: true });
const child = fileURLToPath(new URL("./s2-child.ts", import.meta.url));
const win = process.platform === "win32";

type Variant = { name: string; env: (x: string) => Record<string, string | undefined>; arg?: boolean };
const keep = (): Record<string, string | undefined> => ({});
const variants: Variant[] = win
  ? [
      { name: "none", env: keep },
      { name: "tmp-temp", env: (x) => ({ TMP: x, TEMP: x }) },
      { name: "tmp-only", env: (x) => ({ TMP: x }) },
      { name: "temp-only", env: (x) => ({ TEMP: x }) },
      { name: "sqlite-tmpdir", env: (x) => ({ SQLITE_TMPDIR: x }) },
      { name: "pragma-dir", env: keep, arg: true },
      { name: "memory", env: keep },
    ]
  : [
      { name: "none", env: () => ({ SQLITE_TMPDIR: undefined }) },
      { name: "sqlite-tmpdir", env: (x) => ({ SQLITE_TMPDIR: x }) },
      { name: "tmpdir", env: (x) => ({ SQLITE_TMPDIR: undefined, TMPDIR: x }) },
      { name: "pragma-dir", env: () => ({ SQLITE_TMPDIR: undefined }), arg: true },
      { name: "memory", env: () => ({ SQLITE_TMPDIR: undefined }) },
    ];

function say(data: Record<string, unknown>): void {
  process.stdout.write(`@@S2 ${JSON.stringify(data)}\n`);
}

function real(p: string): string {
  try {
    return realpathSync(p);
  } catch {
    return p;
  }
}

async function runVariant(v: Variant): Promise<void> {
  const x = mkdtempSync(join(root, `s2-X-${v.name}-`));
  const dbDir = join(root, `s2-db-${v.name}`);
  const candidates = [x, os.tmpdir(), ...(win ? [process.env.TMP ?? "", process.env.TEMP ?? ""] : ["/tmp", "/var/tmp"])];
  const dirs = [...new Set(candidates.filter((d) => d !== "" && existsSync(d)).map(real))];
  const baseline = new Map(dirs.map((d) => [d, new Set(readdirSync(d))]));
  type Seen = { phase: string; source: string; name: string };
  const seen = new Map<string, Seen[]>(dirs.map((d) => [d, []]));
  const seenKey = new Set<string>();
  let phase = "build";
  const note = (d: string, source: string, name: string): void => {
    const k = `${d}|${source}|${name}|${phase}`;
    if (seenKey.has(k)) return;
    seenKey.add(k);
    const list = seen.get(d);
    if (list !== undefined && list.length < 40) list.push({ phase, source, name });
  };
  const watchers: FSWatcher[] = [];
  for (const d of dirs) {
    try {
      watchers.push(watch(d, (ev, name) => note(d, `watch:${ev}`, String(name))));
    } catch (e) {
      say({ variant: v.name, watchError: d, error: String(e) });
    }
  }
  const env: Record<string, string | undefined> = { ...process.env, ...v.env(x) };
  for (const k of Object.keys(env)) if (env[k] === undefined) delete env[k];
  const argv = [child, dbDir, v.name, ...(v.arg ? [x] : [])];
  say({ variant: v.name, X: x, watched: dirs, setEnv: v.env(x), argv: argv.slice(1) });
  const cp: ChildProcess = spawn(process.execPath, argv, { env: env as NodeJS.ProcessEnv, stdio: ["ignore", "pipe", "pipe"] });
  const pid = cp.pid ?? -1;
  const fdTargets = new Set<string>();
  const poll = setInterval(() => {
    for (const d of dirs) {
      try {
        for (const n of readdirSync(d)) if (!baseline.get(d)?.has(n)) note(d, "listing", n);
      } catch {
        // directory vanished; ignore during polling
      }
    }
    if (process.platform === "linux" && pid > 0) {
      try {
        for (const fd of readdirSync(`/proc/${pid}/fd`)) {
          try {
            const t = readlinkSync(`/proc/${pid}/fd/${fd}`);
            if (t.startsWith("/") && !t.startsWith("/dev/")) fdTargets.add(`${phase}: ${t}`);
          } catch {
            // fd closed between readdir and readlink
          }
        }
      } catch {
        // process gone
      }
    }
  }, 25);
  let lsofTimer: NodeJS.Timeout | undefined;
  if (process.platform === "darwin" && pid > 0) {
    lsofTimer = setInterval(() => {
      const r = spawnSync("lsof", ["-n", "-P", "-p", String(pid), "-Fn"], { encoding: "utf8" });
      for (const line of r.stdout.split("\n")) {
        if (line.startsWith("n/") && !line.startsWith("n/dev/") && !line.includes(".dylib") && !line.startsWith("n/System/") && !line.startsWith("n/usr/lib")) {
          fdTargets.add(`${phase}: ${line.slice(1)}`);
        }
      }
    }, 250);
  }
  let buf = "";
  const childLines: string[] = [];
  cp.stdout?.on("data", (d: Buffer) => {
    buf += d.toString("utf8");
    let i = buf.indexOf("\n");
    while (i >= 0) {
      const line = buf.slice(0, i);
      buf = buf.slice(i + 1);
      if (line === "@@S2C-SORT-START") phase = "sort";
      else if (line === "@@S2C-SORT-END") phase = "after-sort";
      childLines.push(line);
      process.stdout.write(`${line}\n`);
      i = buf.indexOf("\n");
    }
  });
  let stderr = "";
  cp.stderr?.on("data", (d: Buffer) => {
    stderr += d.toString("utf8");
  });
  const code = await new Promise<number | null>((ok) => cp.on("exit", (c) => ok(c)));
  clearInterval(poll);
  if (lsofTimer !== undefined) clearInterval(lsofTimer);
  for (const w of watchers) w.close();
  const xAfter = readdirSync(x);
  const etilqs: Record<string, number> = {};
  for (const [d, list] of seen) etilqs[d] = list.filter((s) => s.name.includes("etilqs")).length;
  say({
    variant: v.name,
    exit: code,
    stderr: stderr.trim().split("\n").filter((l) => l !== "" && !l.includes("ExperimentalWarning")).slice(0, 5),
    X: x,
    xEntriesAfterExit: xAfter,
    etilqsSightingsPerDir: etilqs,
    seenPerDir: Object.fromEntries(seen),
    childOpenFiles: [...fdTargets].filter((t) => !t.includes(`s2-db-${v.name}`) || t.includes("etilqs")).slice(0, 40),
    childOpenDbFiles: [...fdTargets].filter((t) => t.includes(`s2-db-${v.name}`)).slice(0, 10),
  });
  // The synthetic database is about 330 MB; remove it before the next variant.
  rmSync(dbDir, { recursive: true, force: true });
}

for (const v of variants) await runVariant(v);
