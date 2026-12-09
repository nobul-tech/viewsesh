// Spike 7141-67 harness: seeded generator of transcript-like synthetic text
// (prose, shell commands, code, paths, error messages). Every word comes
// from the lists below; no real transcript text. Throwaway spike code.
//
//   makeText(seed, targetTokens, countTokens) -> string whose token count,
//     as countTokens measures it, is the largest not above targetTokens
//   makeTexts({ seed, count, targetTokens, countTokens }) -> string[]

export type CountTokens = (text: string) => number;

/** mulberry32: small, seedable, identical on every platform. */
export function rng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const NOUNS = ["parser", "session", "record", "index", "query", "worker", "cache", "manifest", "fixture", "branch", "commit", "token", "vector", "export", "library", "schema", "migration", "renderer", "window", "process", "socket", "buffer", "stream", "config", "release"];
const VERBS = ["reads", "writes", "checks", "parses", "rebuilds", "skips", "hashes", "renders", "loads", "drops", "merges", "splits", "verifies", "retries", "caches"];
const ADJS = ["empty", "stale", "nested", "missing", "duplicate", "large", "partial", "binary", "hostile", "synthetic", "pinned", "cold", "warm", "unknown"];
const WORDS = ["the", "a", "each", "every", "this", "that", "one", "no"];
const DIRS = ["src", "lib", "test", "fixtures", "packages/core", "apps/desktop", "tools/checks", "docs/research", "tmp", "build"];
const FILES = ["store.ts", "ingest.ts", "index.ts", "parser.test.ts", "schema.sql", "main.ts", "README.md", "config.json", "worker.ts", "export.ts"];
const CMDS = ["npm test", "npm run check", "git status", "git diff --stat", "node --test", "ls -la", "grep -rn", "git log --oneline -5", "npx tsc --noEmit", "sqlite3 lib.db .tables"];
const ERRS = ["TypeError: cannot read properties of undefined", "Error: ENOENT: no such file or directory", "SyntaxError: unexpected token", "AssertionError: expected 3 to equal 4", "RangeError: maximum call stack size exceeded", "Error: SQLITE_BUSY: database is locked", "ERR_ACCESS_DENIED: access to this API has been restricted"];
const IDENTS = ["recordId", "sessionHash", "lineCount", "byteOffset", "parseLine", "openStore", "writeBatch", "readManifest", "toVector", "scoreHits"];

function pick<T>(r: () => number, xs: readonly T[]): T {
  return xs[Math.floor(r() * xs.length)] as T;
}

function sentence(r: () => number): string {
  const s = `${pick(r, WORDS)} ${pick(r, ADJS)} ${pick(r, NOUNS)} ${pick(r, VERBS)} ${pick(r, WORDS)} ${pick(r, NOUNS)}`;
  return `${s.charAt(0).toUpperCase()}${s.slice(1)}.`;
}

function path(r: () => number): string {
  return `${pick(r, DIRS)}/${pick(r, DIRS).split("/").pop()}/${pick(r, FILES)}`;
}

function segment(r: () => number): string {
  const k = r();
  if (k < 0.4) return `${sentence(r)} ${sentence(r)}`;
  if (k < 0.55) return `$ ${pick(r, CMDS)} ${path(r)}`;
  if (k < 0.7) return `const ${pick(r, IDENTS)} = ${pick(r, IDENTS)}(${pick(r, IDENTS)}, ${Math.floor(r() * 1000)});`;
  if (k < 0.82) return `${pick(r, ERRS)}, open '${path(r)}'\n    at ${pick(r, IDENTS)} (${path(r)}:${1 + Math.floor(r() * 400)}:${1 + Math.floor(r() * 80)})`;
  if (k < 0.92) return `Edited ${path(r)} (+${Math.floor(r() * 40)} -${Math.floor(r() * 20)})`;
  return `{"${pick(r, IDENTS)}": ${Math.floor(r() * 10000)}, "path": "${path(r)}"}`;
}

/** Text with the largest token count not above targetTokens (at least one word). */
export function makeText(seed: number, targetTokens: number, countTokens: CountTokens): string {
  const r = rng(seed);
  const parts: string[] = [];
  let text = "";
  while (countTokens(text) < targetTokens) {
    parts.push(segment(r));
    text = parts.join("\n");
    if (parts.length > 100000) throw new Error("makeText: target not reachable");
  }
  // Trim whole whitespace-separated words from the end until it fits.
  const words = text.split(/(\s+)/);
  let lo = 1;
  let hi = words.length;
  while (lo < hi) {
    const mid = Math.ceil((lo + hi) / 2);
    if (countTokens(words.slice(0, mid).join("")) <= targetTokens) lo = mid;
    else hi = mid - 1;
  }
  return words.slice(0, lo).join("").trimEnd();
}

export function makeTexts(o: { seed: number; count: number; targetTokens: number; countTokens: CountTokens }): string[] {
  const out: string[] = [];
  for (let i = 0; i < o.count; i++) out.push(makeText(o.seed * 1000003 + i, o.targetTokens, o.countTokens));
  return out;
}

/** Whitespace word count: a tokenizer-free counter for fixed text sets. */
export const countWords: CountTokens = (text) => (text.trim() === "" ? 0 : text.trim().split(/\s+/).length);
