// `npm run features:check`: verifies every `passing` feature in `docs/features.json`
// has existing, passing tests (RFC-0008 REQ-BLD-049; D40ff-008).
// CLI: node tools/features/src/features-check.ts [--root <dir>] [--help] (exit 0/1/2/3).

import { spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { performance } from 'node:perf_hooks';
import { parseArgs } from 'node:util';

export type FeatureEntry = { id: string; title?: string; requirements: string[]; status: 'passing' | 'failing'; tests: string[]; note?: string };
export type FeatureFinding = { req: 'REQ-BLD-049'; featureId?: string; path: string; message: string };
export type TestRunResult = { code: number; output: string; durationMs: number };
export type TestFileRunner = (absPath: string, root: string) => Promise<TestRunResult>;
export type CheckFeaturesOptions = { runTestFile?: TestFileRunner; concurrency?: number };
export type CheckFeaturesResult = {
  findings: FeatureFinding[];
  passingFeatures: number;
  skippedFailingFeatures: number;
  executedTests: string[];
  durationMs: number;
};
export type CliStreams = { stdout: (chunk: string) => void; stderr: (chunk: string) => void };
export type MainOptions = { cwd?: string; runTestFile?: TestFileRunner; streams?: CliStreams };

const FEATURES_REL = 'docs/features.json';
const MAX_OUTPUT_CHARS = 256 * 1024;
const USAGE = `Usage: node tools/features/src/features-check.ts [--root <dir>] [--help]

Verifies every passing feature in docs/features.json has existing, passing tests (RFC-0008 REQ-BLD-049).

Options:
  --root <dir>  Repository root containing docs/features.json (default: cwd)
  --help, -h    Print this help text

Exit codes: 0 clean, 1 findings, 2 usage error, 3 internal error.
`;
const CLI_OPTIONS = { root: { type: 'string' }, help: { type: 'boolean', short: 'h' } } as const;

const isPlainObject = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);
const errMsg = (err: unknown): string => (err instanceof Error ? err.message : String(err));
const makeFinding = (relPath: string, message: string, featureId?: string): FeatureFinding =>
  featureId === undefined ? { req: 'REQ-BLD-049', path: relPath, message } : { req: 'REQ-BLD-049', featureId, path: relPath, message };

function resolveSafeTestPath(resolvedRoot: string, raw: string, normalized: string): { absPath: string; relPosix: string } | undefined {
  if (raw.trim().length === 0 || path.isAbsolute(raw) || normalized.startsWith('/') || /^[a-zA-Z]:/.test(normalized)) return undefined;
  if (normalized.split('/').includes('..')) return undefined;
  const absPath = path.resolve(resolvedRoot, normalized);
  const rel = path.relative(resolvedRoot, absPath);
  if (rel.length === 0 || rel.startsWith('..') || path.isAbsolute(rel)) return undefined;
  return { absPath, relPosix: rel.split(path.sep).join('/') };
}

function statKind(target: string, kind: 'file' | 'dir'): boolean {
  try {
    const st = fs.statSync(target);
    return kind === 'file' ? st.isFile() : st.isDirectory();
  } catch (err) {
    const code = (err as NodeJS.ErrnoException).code;
    if (code === 'ENOENT' || code === 'ENOTDIR') return false;
    throw err;
  }
}

export function runNodeTestFile(absPath: string, root: string): Promise<TestRunResult> {
  return new Promise((resolve, reject) => {
    const start = performance.now();
    const env: NodeJS.ProcessEnv = { ...process.env };
    delete env.NODE_TEST_CONTEXT;
    const child = spawn(process.execPath, ['--test', absPath], { cwd: root, shell: false, env });
    let output = '';
    const append = (chunk: string): void => {
      if (output.length < MAX_OUTPUT_CHARS) output += chunk.slice(0, MAX_OUTPUT_CHARS - output.length);
    };
    child.stdout.setEncoding('utf8');
    child.stderr.setEncoding('utf8');
    child.stdout.on('data', append);
    child.stderr.on('data', append);
    child.on('error', reject);
    child.on('close', (code) => resolve({ code: code ?? 1, output, durationMs: Math.round(performance.now() - start) }));
  });
}

function loadFeaturesArray(resolvedRoot: string): { features: unknown[] } | { error: string } {
  let rawText: string;
  try {
    rawText = fs.readFileSync(path.join(resolvedRoot, 'docs', 'features.json'), 'utf8');
  } catch (err) {
    if ((err as NodeJS.ErrnoException).code === 'ENOENT') {
      return { error: `${FEATURES_REL} is missing. Action: restore or create ${FEATURES_REL} with a valid features array.` };
    }
    throw err;
  }
  let parsed: unknown;
  try {
    parsed = JSON.parse(rawText);
  } catch (err) {
    return { error: `${FEATURES_REL} is not valid JSON (${errMsg(err)}). Action: fix JSON syntax in ${FEATURES_REL}.` };
  }
  if (!isPlainObject(parsed) || !Array.isArray(parsed.features)) {
    return { error: `${FEATURES_REL} must be a JSON object with a "features" array. Action: restore the "features" array in ${FEATURES_REL}.` };
  }
  return { features: parsed.features };
}

export async function checkFeatures(root: string, options?: CheckFeaturesOptions): Promise<CheckFeaturesResult> {
  const start = performance.now();
  const resolvedRoot = path.resolve(root);
  const loaded = loadFeaturesArray(resolvedRoot);
  if ('error' in loaded) {
    return {
      findings: [makeFinding(FEATURES_REL, loaded.error)],
      passingFeatures: 0,
      skippedFailingFeatures: 0,
      executedTests: [],
      durationMs: Math.round(performance.now() - start),
    };
  }

  const findings: FeatureFinding[] = [];
  const add = (relPath: string, message: string, featureId?: string): void => {
    findings.push(makeFinding(relPath, message, featureId));
  };
  const seenIds = new Set<string>();
  const uniqueTests = new Map<string, { absPath: string; featureIds: string[] }>();
  let passingFeatures = 0;
  let skippedFailingFeatures = 0;

  for (let i = 0; i < loaded.features.length; i++) {
    const entry = loaded.features[i];
    if (!isPlainObject(entry) || typeof entry.id !== 'string' || entry.id.trim().length === 0) {
      add(FEATURES_REL, `features[${i}] must have a non-empty string "id". Action: fix features[${i}] in ${FEATURES_REL}.`);
      continue;
    }
    const id = entry.id;
    if (seenIds.has(id)) {
      add(FEATURES_REL, `duplicate feature ID "${id}". Action: remove or rename duplicate "${id}" in ${FEATURES_REL}.`, id);
      continue;
    }
    seenIds.add(id);

    let schemaOk = true;
    if (entry.status !== 'passing' && entry.status !== 'failing') {
      schemaOk = false;
      add(FEATURES_REL, `feature ${id} has unknown status ${JSON.stringify(entry.status)}. Action: set "passing" or "failing" in ${FEATURES_REL}.`, id);
    }
    if (!Array.isArray(entry.requirements) || !entry.requirements.every((r) => typeof r === 'string' && r.trim().length > 0)) {
      schemaOk = false;
      add(FEATURES_REL, `feature ${id} must have a string array "requirements". Action: fix requirements for ${id} in ${FEATURES_REL}.`, id);
    }
    if (!Array.isArray(entry.tests) || !entry.tests.every((t) => typeof t === 'string')) {
      schemaOk = false;
      add(FEATURES_REL, `feature ${id} must have a string array "tests". Action: fix tests for ${id} in ${FEATURES_REL}.`, id);
    }
    if (!schemaOk) continue;

    if (entry.status === 'failing') {
      skippedFailingFeatures++;
      continue;
    }
    passingFeatures++;
    const tests = entry.tests as string[];
    if (tests.length === 0) {
      add(FEATURES_REL, `passing feature ${id} lists no tests. Action: add test path(s) for ${id} or set status to "failing".`, id);
      continue;
    }
    for (const rawTest of tests) {
      const norm = rawTest.replaceAll('\\', '/');
      const safe = resolveSafeTestPath(resolvedRoot, rawTest, norm);
      if (safe === undefined) {
        const shown = norm || rawTest;
        add(shown, `passing feature ${id} has unsafe test path "${shown}". Action: use a repo-relative path in ${FEATURES_REL}.`, id);
        continue;
      }
      if (!statKind(safe.absPath, 'file')) {
        add(safe.relPosix, `passing feature ${id} references missing test ${safe.relPosix}. Action: restore it or set ${id} to "failing".`, id);
        continue;
      }
      const existing = uniqueTests.get(safe.relPosix);
      if (existing !== undefined) {
        if (!existing.featureIds.includes(id)) existing.featureIds.push(id);
      } else {
        uniqueTests.set(safe.relPosix, { absPath: safe.absPath, featureIds: [id] });
      }
    }
  }

  const testEntries = [...uniqueTests.entries()].sort(([a], [b]) => a.localeCompare(b));
  const runner = options?.runTestFile ?? runNodeTestFile;
  const limit = Math.max(1, Math.floor(options?.concurrency ?? Math.min(6, Math.max(1, os.availableParallelism()))));
  const results = new Map<string, TestRunResult>();
  let nextIdx = 0;
  await Promise.all(
    Array.from({ length: Math.min(limit, testEntries.length) }, async () => {
      while (nextIdx < testEntries.length) {
        const item = testEntries[nextIdx++];
        if (item === undefined) break;
        results.set(item[0], await runner(item[1].absPath, resolvedRoot));
      }
    }),
  );

  for (const [relPosix, entry] of testEntries) {
    const run = results.get(relPosix);
    if (run !== undefined && run.code !== 0) {
      for (const featureId of entry.featureIds) {
        add(
          relPosix,
          `passing feature ${featureId} test ${relPosix} failed (exit ${run.code}). Action: fix ${relPosix} or set ${featureId} to "failing".`,
          featureId,
        );
      }
    }
  }
  return {
    findings,
    passingFeatures,
    skippedFailingFeatures,
    executedTests: testEntries.map(([rel]) => rel),
    durationMs: Math.round(performance.now() - start),
  };
}

export async function main(argv: string[], options?: MainOptions): Promise<number> {
  const stdout = options?.streams?.stdout ?? ((s: string) => process.stdout.write(s));
  const stderr = options?.streams?.stderr ?? ((s: string) => process.stderr.write(s));
  let parsed: ReturnType<typeof parseArgs<{ options: typeof CLI_OPTIONS; allowPositionals: false; strict: true }>>;
  try {
    parsed = parseArgs({ args: argv, options: CLI_OPTIONS, allowPositionals: false, strict: true });
  } catch (err) {
    stderr(`features:check: ${errMsg(err)}. Action: run with --help to see valid options.\n\n${USAGE}`);
    return 2;
  }
  if (parsed.values.help === true) {
    stdout(USAGE);
    return 0;
  }
  const root = path.resolve(options?.cwd ?? process.cwd(), parsed.values.root ?? '.');
  if (!statKind(root, 'dir')) {
    stderr(`features:check: --root ${parsed.values.root ?? '.'} is not an existing directory. Action: pass a valid directory to --root.\n`);
    return 2;
  }
  let result: CheckFeaturesResult;
  try {
    result = await checkFeatures(root, { runTestFile: options?.runTestFile });
  } catch (err) {
    stderr(`features:check: internal error: ${errMsg(err)}. Action: check permissions and runtime, then re-run npm run features:check.\n`);
    return 3;
  }
  if (result.findings.length > 0) {
    for (const f of result.findings) stderr(`${f.req}${f.featureId !== undefined ? ` ${f.featureId}` : ''} ${f.path}: ${f.message}\n`);
    stderr(
      `features:check: ${result.findings.length} finding(s) across ${result.passingFeatures} passing feature(s) (${result.executedTests.length} test file(s) run in ${result.durationMs} ms)\n`,
    );
    return 1;
  }
  stdout(
    `features:check: ok (${result.passingFeatures} passing feature(s), ${result.skippedFailingFeatures} failing skipped, ${result.executedTests.length} test file(s) run in ${result.durationMs} ms)\n`,
  );
  return 0;
}

if (import.meta.main) {
  try {
    process.exitCode = await main(process.argv.slice(2));
  } catch (err) {
    process.stderr.write(`features:check: internal error: ${errMsg(err)}. Action: inspect the error and re-run npm run features:check.\n`);
    process.exitCode = 3;
  }
}
