// RFC-0003 conformance runner for transcript identity (REQ-ING-012; test plan
// row "Conformance suite over fixtures/synthetic/ ... one runner per
// adapter"). One test per adapter runs over every case under
// fixtures/synthetic/<harness>/, read from the directory and checked against
// MANIFEST.json: it materializes the case (materializeCase), ingests it with
// ingestDirectory and all four adapters, and compares the outcome of every
// regular file (its transcript identity, `no-identity`, `preserved` or
// `unclaimed`) with what the standard-library Python oracle
// test/oracles/transcript_identity.py derives from RFC-0003 Design
// "Identity" (RFC-0008 REQ-BLD-077, 078, 098). It then ingests a copy whose
// files and directories are renamed, keeping every claim pattern, and
// asserts the same outcomes, so identity comes from content, not names.
//
// Run: node --test packages/core/test/conformance/adapters.test.ts

import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { test } from 'node:test';
import type { TestContext } from 'node:test';

import { ALL_CASES } from '../../../../fixtures/synthetic/generators/generate.ts';
import { materializeCase } from '../../../../fixtures/synthetic/generators/lib/build.ts';
import { findPython, type Python, runOracle } from '../../../../tools/repo-check/src/oracle-runner.ts';
import {
  antigravityAdapter,
  claudeCodeAdapter,
  codexAdapter,
  type CustodyRuntimeContext,
  cursorCliAdapter,
  ingestDirectory,
  LibraryStore,
} from '../../src/index.ts';

const REPO = path.resolve(import.meta.dirname, '..', '..', '..', '..');
const FIXTURES = path.join(REPO, 'fixtures', 'synthetic');
const ORACLE = path.resolve(import.meta.dirname, '..', 'oracles', 'transcript_identity.py');
const ADAPTERS = [claudeCodeAdapter, codexAdapter, antigravityAdapter, cursorCliAdapter];
const CTX: CustodyRuntimeContext = { osUser: 'fixture-user', host: 'fixture-host', runtime: 'node', toolVersion: '0.1.0', buildHash: 'c'.repeat(64) };

type Outcomes = Record<string, string>;

let python: Python | undefined;
function oraclePython(): Python {
  python ??= findPython(path.join(REPO, '.python-version'));
  return python;
}

function tmpDir(t: TestContext, label: string): string {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), `viewsesh-conf-${label}-`));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true, maxRetries: 5 }));
  return dir;
}

/** The case names of a harness: its directories, which MANIFEST.json must list exactly. */
function caseNames(harness: string): string[] {
  const dirs = fs
    .readdirSync(path.join(FIXTURES, harness), { withFileTypes: true })
    .filter((e) => e.isDirectory())
    .map((e) => e.name)
    .sort();
  const manifest = JSON.parse(fs.readFileSync(path.join(FIXTURES, 'MANIFEST.json'), 'utf8')) as { files: { case: string }[] };
  const listed = [...new Set(manifest.files.map((f) => f.case).filter((c) => c.startsWith(`${harness}/`)))].map((c) => c.slice(harness.length + 1)).sort();
  assert.deepEqual(dirs, listed, `${harness}: the case directories and MANIFEST.json list the same cases`);
  return dirs;
}

function materialize(harness: string, name: string, root: string): void {
  const spec = ALL_CASES.find((c) => c.harness === harness && c.name === name);
  assert.ok(spec !== undefined, `${harness}/${name}: no generator case`);
  fs.mkdirSync(root, { recursive: true });
  materializeCase(path.join(FIXTURES, harness, name), root, spec.builtAtTest ?? []);
}

/** What the oracle derives for every regular file under `root`. */
function expected(root: string, where: string): Outcomes {
  const r = runOracle(oraclePython(), ORACLE, [root]);
  assert.equal(r.status, 0, `${where}: the oracle exits 0: ${r.stderr}`);
  return JSON.parse(r.stdout) as Outcomes;
}

/** What ingest recorded for every regular file under `root`, ingested into a new library. */
function actual(root: string, libDir: string): Outcomes {
  const store = LibraryStore.open(path.join(libDir, 'viewsesh.db'));
  try {
    ingestDirectory(store, root, { context: CTX, adapters: ADAPTERS });
    const md = store.listManifestData();
    const [byFile, bySet] = [new Map<bigint, string>(), new Map<bigint, string>()];
    for (const v of md.sessionVersions) {
      if (v.fileId !== null) byFile.set(v.fileId, v.identity);
      if (v.setId !== null) bySet.set(v.setId, v.identity);
    }
    const noId = new Set(store.listObservations({ kind: 'no-identity' }).flatMap((o) => o.fileIds));
    const setNoId = new Set(md.setMembers.filter((m) => noId.has(m.fileId)).map((m) => m.setId));
    const name = (id: string): string => (id.startsWith('preserved:') ? 'preserved' : id);
    const out: Outcomes = {};
    for (const o of store.listOccurrences()) {
      if (o.type !== 'file') continue;
      let outcome = 'unclaimed';
      if (o.setId !== null) {
        const id = bySet.get(o.setId);
        outcome = id !== undefined ? name(id) : setNoId.has(o.setId) ? 'no-identity' : `stored without an identity outcome (${o.outcome})`;
      } else if (o.fileId !== null) {
        const id = byFile.get(o.fileId);
        outcome = id !== undefined ? name(id) : noId.has(o.fileId) ? 'no-identity' : `stored without an identity outcome (${o.outcome})`;
      } else if (o.outcome === 'unreadable' || o.outcome === 'skipped') outcome = `not read (${o.outcome})`;
      out[o.path] = outcome;
    }
    return out;
  } finally {
    store.close();
  }
}

// Names a claim pattern depends on (RFC-0003 Design, "Claim rules"), kept by the renaming.
const KEPT = new Set(
  'subagents workflows tool-results brain .system_generated logs messages steps tasks annotations conversations conversations_precompact implicit meta.json prompt_history.json usage.json journal.jsonl overview.txt output.txt'.split(
    ' ',
  ),
);
const SET_NAMES = /^(store\.db|session\.sqlite)(-wal|-shm|-journal)?$/;
const SUFFIXES = [
  '.md.metadata.json',
  '.meta.json',
  '.jsonl.zst',
  '.jsonl',
  '.db-journal',
  '.db-wal',
  '.db-shm',
  '.db',
  '.pbtxt',
  '.pb',
  '.json',
  '.txt',
  '.log',
  '.md',
];
const short = (s: string): string => createHash('sha256').update(`rename:${s}`).digest('hex').slice(0, 10);

/** A new name for one path segment that keeps every claim pattern: kept names stay, others get a hashed stem. */
function renameSegment(seg: string, isFile: boolean): string {
  if (KEPT.has(seg) || SET_NAMES.test(seg) || seg.startsWith('.')) return seg;
  if (!isFile) return `d${short(seg)}`;
  const resolved = seg.indexOf('.md.resolved');
  const sfx = resolved > 0 ? seg.slice(resolved) : (SUFFIXES.find((s) => seg.endsWith(s) && seg.length > s.length) ?? '');
  const stem = seg.slice(0, seg.length - sfx.length);
  return `${stem.startsWith('rollout-') ? 'rollout-' : 'r'}${short(stem)}${sfx}`;
}

/** Copies `from` to `to` with every segment renamed; returns new path by old path. */
function renamedCopy(from: string, to: string): Map<string, string> {
  const map = new Map<string, string>();
  const walk = (rel: string, relNew: string): void => {
    for (const e of fs.readdirSync(path.join(from, rel), { withFileTypes: true })) {
      const [r, rn] = [rel ? `${rel}/${e.name}` : e.name, `${relNew ? `${relNew}/` : ''}${renameSegment(e.name, e.isFile())}`];
      if (e.isDirectory()) walk(r, rn);
      else if (e.isFile()) {
        fs.mkdirSync(path.dirname(path.join(to, rn)), { recursive: true });
        fs.copyFileSync(path.join(from, r), path.join(to, rn));
        map.set(r, rn);
      }
    }
  };
  walk('', '');
  assert.equal(new Set(map.values()).size, map.size, 'the renaming gives every file its own path');
  return map;
}

function runHarness(t: TestContext, harness: string): void {
  const names = caseNames(harness);
  assert.ok(names.length > 0, `${harness}: at least one case`);
  let [files, identities] = [0, 0];
  for (const name of names) {
    const where = `${harness}/${name}`;
    const dir = tmpDir(t, name);
    const [root, oracleRoot, renamedRoot] = [path.join(dir, 'in'), path.join(dir, 'oracle-in'), path.join(dir, 'renamed-in')];
    materialize(harness, name, root);
    materialize(harness, name, oracleRoot);
    const want = expected(oracleRoot, where);
    assert.deepEqual(actual(root, fs.mkdtempSync(path.join(dir, 'lib-'))), want, `${where}: every file's identity outcome matches RFC-0003 Design "Identity"`);
    const map = renamedCopy(root, renamedRoot);
    const got = actual(renamedRoot, fs.mkdtempSync(path.join(dir, 'lib-renamed-')));
    const back = Object.fromEntries([...map].map(([old, rn]) => [old, got[rn]]));
    assert.deepEqual(back, want, `${where}: renamed files and directories keep every identity outcome`);
    files += Object.keys(want).length;
    identities += Object.values(want).filter((v) => !['no-identity', 'preserved', 'unclaimed'].includes(v)).length;
  }
  t.diagnostic(`${harness}: ${names.length} cases, ${files} files, ${identities} with a transcript identity`);
}

test('REQ-ING-012, REQ-ING-013, REQ-ING-015 claude-code: every fixture case gets the identity RFC-0003 Design "Identity" gives, from content and not names', (t) => {
  runHarness(t, 'claude-code');
});

test('REQ-ING-012, REQ-ING-015, REQ-ING-024, REQ-ING-031 cursor-cli: every fixture case gets the identity RFC-0003 Design "Identity" gives, from content and not names', (t) => {
  runHarness(t, 'cursor-cli');
});

test('REQ-ING-012, REQ-ING-015, REQ-ING-024, REQ-ING-031 antigravity: every fixture case gets the identity RFC-0003 Design "Identity" gives, from content and not names', (t) => {
  runHarness(t, 'antigravity');
});

test('REQ-ING-012 codex: every fixture case gets the identity RFC-0003 Design "Identity" gives, from content and not names', (t) => {
  runHarness(t, 'codex');
});
