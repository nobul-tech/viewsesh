// Spike 7141-74 S7, Windows (mission fef5-10-mapped-drive): what Node's
// real-path and statfs calls return for a loopback SMB share, the same share
// mapped as a drive letter, and a subst drive (the local control), so RFC-0013
// "Location checks" can say whether a mapped network drive's real path starts
// with \\ (Unresolved question 3).
// Usage: node s7-paths.ts <label>=<path> ...
// For each path: the nearest existing ancestor, fs.realpathSync.native,
// fs.realpathSync (the JavaScript one), fs.promises.realpath, every
// fs.statfsSync field, and whether the native real path starts with \\.
// Prints "@@S7 <json>" lines. Throwaway, never merged; synthetic data only.
import { existsSync, promises, realpathSync, statfsSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";

function say(data: Record<string, unknown>): void {
  process.stdout.write(`@@S7 ${JSON.stringify(data)}\n`);
}

function attempt<T>(fn: () => T): { ok: T } | { error: string } {
  try {
    return { ok: fn() };
  } catch (err) {
    const e = err as NodeJS.ErrnoException;
    return { error: `${e.code ?? "?"}: ${e.message}` };
  }
}

function nearestExisting(p: string): string {
  let cur = p;
  while (!existsSync(cur)) {
    const up = dirname(cur);
    if (up === cur) return cur;
    cur = up;
  }
  return cur;
}

const args = process.argv.slice(2);
if (args.length === 0 || args[0] === "--help") {
  process.stdout.write("Usage: node s7-paths.ts <label>=<path> ...\n");
  process.exit(args.length === 0 ? 2 : 0);
}

say({ node: process.version, platform: process.platform, arch: process.arch });
for (const arg of args) {
  const eq = arg.indexOf("=");
  const label = arg.slice(0, eq);
  const path = arg.slice(eq + 1);
  const anchor = nearestExisting(path);
  const native = attempt(() => realpathSync.native(anchor));
  const js = attempt(() => realpathSync(anchor));
  let promised: { ok: string } | { error: string };
  try {
    promised = { ok: await promises.realpath(anchor) };
  } catch (err) {
    const e = err as NodeJS.ErrnoException;
    promised = { error: `${e.code ?? "?"}: ${e.message}` };
  }
  const st = attempt(() => {
    const s = statfsSync(anchor);
    return {
      type: s.type,
      typeHex: `0x${s.type.toString(16)}`,
      bsize: s.bsize,
      blocks: s.blocks,
      bfree: s.bfree,
      bavail: s.bavail,
      files: s.files,
      ffree: s.ffree,
    };
  });
  const startsUnc = "ok" in native ? native.ok.startsWith("\\\\") : null;
  say({ label, path, anchor, realpathNative: native, realpathJs: js, realpathPromise: promised, statfs: st, nativeStartsWithBackslashes: startsUnc });
}

// A write through each path shows the share is usable, not only listed.
for (const arg of args) {
  const eq = arg.indexOf("=");
  const label = arg.slice(0, eq);
  const path = arg.slice(eq + 1);
  if (!existsSync(path)) continue;
  const file = join(path, `s7-${label}.txt`);
  const w = attempt(() => {
    writeFileSync(file, `synthetic s7 ${label}\n`);
    return realpathSync.native(file);
  });
  say({ label, write: file, result: w });
}
