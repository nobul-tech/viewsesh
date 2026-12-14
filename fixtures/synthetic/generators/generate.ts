// Writes or checks every synthetic fixture and MANIFEST.json
// (fixtures/synthetic/README.md rules 1 and 2).
//
// Run with Node 26 (it strips the types):
//   node fixtures/synthetic/generators/generate.ts --help

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { isMacosMetadata } from '../../../tools/repo-check/src/macos-metadata.ts';
import { renderCase, type CaseSpec } from './lib/case.ts';
import { buildManifest } from './lib/manifest.ts';
import { cases as antigravity } from './antigravity.ts';
import { cases as claudeCode } from './claude-code.ts';
import { cases as codex } from './codex.ts';
import { cases as cursorCli } from './cursor-cli.ts';

/** Every case of every generator. Each harness module owns its own cases. */
export const ALL_CASES: CaseSpec[] = [...claudeCode, ...cursorCli, ...antigravity, ...codex];

/** Files under fixtures/synthetic/ that no generator makes. */
const NOT_GENERATED = new Set(['README.md', 'AGENTS.md', 'CLAUDE.md']);
const MANIFEST = 'MANIFEST.json';

export interface Output {
  /** Path under fixtures/synthetic/ to bytes. */
  files: Map<string, Buffer>;
  manifest: string;
}

export function collect(cases: CaseSpec[] = ALL_CASES): Output {
  const files = new Map<string, Buffer>();
  const keys = new Set<string>();
  for (const spec of cases) {
    const key = `${spec.harness}/${spec.name}`;
    if (keys.has(key)) throw new Error(`two cases are named ${key}`);
    keys.add(key);
    for (const [p, b] of renderCase(spec)) files.set(p, b);
  }
  return { files, manifest: buildManifest(cases) };
}

function listFiles(root: string, rel: string, out: string[]): void {
  const dir = path.join(root, ...rel.split('/').filter((s) => s !== ''));
  if (!fs.existsSync(dir)) return;
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const r = rel === '' ? e.name : `${rel}/${e.name}`;
    if (rel === '' && (e.name === 'generators' || NOT_GENERATED.has(e.name) || e.name === MANIFEST)) continue;
    // macOS metadata files are never stale fixtures (REQ-BLD-183, D65ce-036).
    if (isMacosMetadata(e.name)) continue;
    if (e.isDirectory()) listFiles(root, r, out);
    else out.push(r);
  }
}

/** Files under `root` that no generator makes (README.md, AGENTS.md, CLAUDE.md and generators/ excepted). */
export function staleFiles(root: string, out: Output): string[] {
  const found: string[] = [];
  listFiles(root, '', found);
  return found.filter((p) => !out.files.has(p)).sort();
}

/** Writes every fixture and MANIFEST.json under `root`; returns the stale files it leaves for a person to remove. */
export function writeTree(root: string, out: Output): string[] {
  for (const [p, b] of out.files) {
    const to = path.join(root, ...p.split('/'));
    fs.mkdirSync(path.dirname(to), { recursive: true });
    fs.writeFileSync(to, b);
  }
  fs.writeFileSync(path.join(root, MANIFEST), out.manifest);
  return staleFiles(root, out);
}

/** Compares `root` with the generators' output byte for byte; returns one line per problem. */
export function checkTree(root: string, out: Output): string[] {
  const problems: string[] = [];
  for (const [p, b] of [...out.files].sort((x, y) => (x[0] < y[0] ? -1 : 1))) {
    const at = path.join(root, ...p.split('/'));
    if (!fs.existsSync(at)) problems.push(`missing: ${p}`);
    else if (!fs.readFileSync(at).equals(b)) problems.push(`differs from its generator: ${p}`);
  }
  const m = path.join(root, MANIFEST);
  if (!fs.existsSync(m)) problems.push(`missing: ${MANIFEST}`);
  else if (fs.readFileSync(m, 'utf8') !== out.manifest) problems.push(`differs from its generator: ${MANIFEST}`);
  for (const p of staleFiles(root, out)) problems.push(`stale file not made by any generator: ${p}`);
  return problems;
}

const USAGE = `Usage: node fixtures/synthetic/generators/generate.ts [--check] [--root <dir>]

Writes every synthetic fixture and fixtures/synthetic/MANIFEST.json from the
seeded generators (fixtures/synthetic/README.md rules 1 and 2).

Options:
  --check        write nothing; compare the tree with the generators' output
                 byte for byte and list each difference
  --root <dir>   the fixtures directory (default: fixtures/synthetic beside
                 this script)
  --help         this text

Exit: 0 done or identical, 1 differences or stale files, 2 usage error.
Stale files (made by no generator) are listed, never deleted.
`;

export function main(argv: string[], write: (s: string) => void, writeErr: (s: string) => void): number {
  let check = false;
  let root = fileURLToPath(new URL('..', import.meta.url));
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--help' || a === '-h') {
      write(USAGE);
      return 0;
    } else if (a === '--check') check = true;
    else if (a === '--root' && argv[i + 1] !== undefined) root = path.resolve(argv[++i]);
    else {
      writeErr(`generate: unknown or incomplete argument: ${a}\n${USAGE}`);
      return 2;
    }
  }
  const out = collect();
  if (check) {
    const problems = checkTree(root, out);
    for (const p of problems) writeErr(`${p}\n`);
    write(problems.length === 0 ? `generate: ${out.files.size} fixtures and ${MANIFEST} match the generators\n` : '');
    return problems.length === 0 ? 0 : 1;
  }
  const stale = writeTree(root, out);
  write(`generate: wrote ${out.files.size} fixtures and ${MANIFEST} under ${root}\n`);
  for (const p of stale) writeErr(`stale file not made by any generator (remove it by hand): ${p}\n`);
  return stale.length === 0 ? 0 : 1;
}

if (import.meta.main) {
  process.exitCode = main(
    process.argv.slice(2),
    (s) => process.stdout.write(s),
    (s) => process.stderr.write(s),
  );
}
