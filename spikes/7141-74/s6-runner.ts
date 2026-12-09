// Spike 7141-74 S6: launch Electron 45.6.2 on s6-app/main.ts with fresh
// HOME, APPDATA, LOCALAPPDATA, XDG_* and TMPDIR/TMP/TEMP under the job's
// workspace, once per run (r1, r2, r3; on Linux first r1 with Chromium's
// sandbox on), then list every file and directory created under the fresh
// roots with sizes, flag every path outside userData and sessionData, and
// list new or changed top-level entries in the real profile directories.
// Usage: node s6-runner.ts <electron-exe> <work-dir>
// Prints "@@S6 <json>" lines. Throwaway, never merged.
import { spawn } from "node:child_process";
import { existsSync, lstatSync, mkdirSync, readdirSync, statSync } from "node:fs";
import * as os from "node:os";
import { join, relative, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";

const [exeArg, workArg] = process.argv.slice(2);
if (exeArg === undefined || workArg === undefined || exeArg === "--help") {
  process.stdout.write("Usage: node s6-runner.ts <electron-exe> <work-dir>\n");
  process.exit(exeArg === "--help" ? 0 : 2);
}
const exe = resolve(exeArg);
const work = resolve(workArg);
const appDir = fileURLToPath(new URL("./s6-app/", import.meta.url));
const plat = process.platform;

function say(data: Record<string, unknown>): void {
  process.stdout.write(`@@S6 ${JSON.stringify(data)}\n`);
}

const realHome = os.homedir();
const realDirs: string[] =
  plat === "darwin"
    ? [
        realHome,
        ...["Application Support", "Caches", "Logs", "Preferences", "Saved Application State", "HTTPStorages", "WebKit"].map((d) =>
          join(realHome, "Library", d),
        ),
        os.tmpdir(),
        "/tmp",
      ]
    : plat === "win32"
      ? [
          realHome,
          process.env.APPDATA ?? "",
          process.env.LOCALAPPDATA ?? "",
          os.tmpdir(),
          join(process.env.LOCALAPPDATA ?? "", "CrashDumps"),
        ]
      : [realHome, ...[".config", ".local/share", ".local/state", ".cache", ".pki"].map((d) => join(realHome, d)), "/tmp", "/var/tmp", "/dev/shm"];

function snapshot(): Map<string, Map<string, number>> {
  const m = new Map<string, Map<string, number>>();
  for (const d of realDirs) {
    if (d === "" || !existsSync(d)) continue;
    const e = new Map<string, number>();
    for (const n of readdirSync(d)) {
      try {
        e.set(n, lstatSync(join(d, n)).mtimeMs);
      } catch {
        e.set(n, -1);
      }
    }
    m.set(d, e);
  }
  return m;
}

function diff(before: Map<string, Map<string, number>>, after: Map<string, Map<string, number>>): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const [d, a] of after) {
    const b = before.get(d) ?? new Map<string, number>();
    const added = [...a.keys()].filter((n) => !b.has(n));
    const changed = [...a.keys()].filter((n) => b.has(n) && b.get(n) !== a.get(n));
    if (added.length > 0 || changed.length > 0) out[d] = { added: added.slice(0, 30), changed: changed.slice(0, 30) };
  }
  return out;
}

type Entry = { path: string; type: string; size: number };
function walk(dir: string, list: Entry[]): void {
  let names: string[];
  try {
    names = readdirSync(dir);
  } catch {
    return;
  }
  for (const n of names) {
    const p = join(dir, n);
    let st;
    try {
      st = lstatSync(p);
    } catch {
      continue;
    }
    const type = st.isDirectory() ? "dir" : st.isSymbolicLink() ? "link" : st.isSocket() ? "socket" : "file";
    list.push({ path: p, type, size: type === "file" ? st.size : 0 });
    if (type === "dir") walk(p, list);
  }
}

const FLAG_NAMES = ["Crashpad", "logs", "electron_debug.log", "Local State", "SingletonLock", "SingletonSocket", "SingletonCookie", "lockfile"];

async function runOnce(run: string, mode: string, extraArgs: string[]): Promise<boolean> {
  const base = join(work, run);
  const roots: Record<string, string> = {
    HOME: join(base, "home"),
    APPDATA: join(base, "appdata"),
    LOCALAPPDATA: join(base, "localappdata"),
    XDG_CONFIG_HOME: join(base, "xdg-config"),
    XDG_DATA_HOME: join(base, "xdg-data"),
    XDG_STATE_HOME: join(base, "xdg-state"),
    XDG_CACHE_HOME: join(base, "xdg-cache"),
    TMPDIR: join(base, "tmp"),
  };
  for (const d of Object.values(roots)) mkdirSync(d, { recursive: true });
  const env: Record<string, string> = {};
  for (const [k, v] of Object.entries(process.env)) if (v !== undefined && !k.startsWith("ELECTRON_")) env[k] = v;
  Object.assign(env, roots, { TMP: roots.TMPDIR, TEMP: roots.TMPDIR, S6_MODE: mode });
  const userData =
    plat === "darwin"
      ? join(roots.HOME, "Library", "Application Support", "viewsesh")
      : plat === "win32"
        ? join(roots.LOCALAPPDATA, "nobul", "viewsesh")
        : join(roots.XDG_CONFIG_HOME, "viewsesh");
  const sessionData =
    plat === "darwin"
      ? join(roots.HOME, "Library", "Caches", "viewsesh", "chromium")
      : plat === "win32"
        ? join(userData, "cache", "chromium")
        : join(roots.XDG_CACHE_HOME, "viewsesh", "chromium");
  const before = snapshot();
  const args = [...extraArgs, appDir];
  say({ run, mode, exe, args, roots });
  const t0 = Date.now();
  const cp = spawn(exe, args, { env, stdio: ["ignore", "pipe", "pipe"] });
  let stdout = "";
  let stderr = "";
  cp.stdout.on("data", (d: Buffer) => {
    stdout += d.toString("utf8");
  });
  cp.stderr.on("data", (d: Buffer) => {
    stderr += d.toString("utf8");
  });
  const [code, signal] = await new Promise<[number | null, string | null]>((ok) => cp.on("exit", (c, s) => ok([c, s])));
  const ms = Date.now() - t0;
  // Helper processes (GPU, network, crashpad handler) may outlive the main
  // process by a moment.
  await new Promise((ok) => setTimeout(ok, 3000));
  for (const line of stdout.split("\n")) if (line.startsWith("@@S6E ")) process.stdout.write(`${line}\n`);
  const list: Entry[] = [];
  walk(base, list);
  const isUnder = (p: string, d: string): boolean => p === d || p.startsWith(d + sep);
  const isAncestor = (p: string, d: string): boolean => d.startsWith(p + sep);
  const entries = list.map((e) => {
    const where = isUnder(e.path, userData)
      ? isUnder(e.path, sessionData)
        ? "sessionData"
        : "userData"
      : isUnder(e.path, sessionData)
        ? "sessionData"
        : isAncestor(e.path, userData) || isAncestor(e.path, sessionData) || Object.values(roots).includes(e.path)
          ? "root-or-ancestor"
          : "OUTSIDE";
    return { rel: relative(base, e.path).split(sep).join("/"), type: e.type, size: e.size, where };
  });
  const flagged = entries.filter((e) => FLAG_NAMES.some((f) => e.rel.split("/").pop() === f) || e.where === "OUTSIDE");
  say({
    run,
    mode,
    exit: code,
    signal,
    ms,
    stderrHead: stderr.split("\n").filter((l) => l.trim() !== "").slice(0, 25),
    userData: relative(base, userData).split(sep).join("/"),
    sessionData: relative(base, sessionData).split(sep).join("/"),
    entryCount: entries.length,
    totalBytes: entries.reduce((s, e) => s + e.size, 0),
    flagged,
    realProfileChanges: diff(before, snapshot()),
  });
  // Full listing, one line per entry, for the record.
  for (const e of entries) process.stdout.write(`@@S6L ${run} ${e.where} ${e.type} ${e.size} ${e.rel}\n`);
  return code === 0;
}

mkdirSync(work, { recursive: true });
say({ realHome, realDirs, electronExe: exe, exeSize: statSync(exe).size });
let linuxArgs: string[] = [];
if (plat === "linux") {
  const ok = await runOnce("r1-sandbox", "r1", []);
  say({ linuxSandboxProbe: ok ? "r1 ran with the Chromium sandbox on" : "r1 failed with the sandbox on; r1 to r3 run with --no-sandbox" });
  if (!ok) linuxArgs = ["--no-sandbox"];
}
for (const mode of ["r1", "r2", "r3"]) await runOnce(mode, mode, linuxArgs);
