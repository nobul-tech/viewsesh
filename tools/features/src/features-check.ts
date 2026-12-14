// `npm run features:check`: verifies every `passing` feature in `docs/features.json`
// has existing, passing tests (RFC-0008 REQ-BLD-049) that prove each listed requirement
// as its RFC tags it (REQ-BLD-137 to 139, 200, 201; D65ce-027; D65ce-039; D40ff-008).
// CLI: node tools/features/src/features-check.ts [--root <dir>] [--help] (exit 0/1/2/3).

import { spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { performance } from 'node:perf_hooks';
import { parseArgs } from 'node:util';
import { type ProofKind, parseRfcs, type ReqDef, scanTestFile } from '../../trace/src/trace.ts';

export type FeatureEntry = { id: string; title?: string; requirements: string[]; status: 'passing' | 'failing'; tests: string[]; note?: string };
export type FeatureFinding = { req: 'REQ-BLD-049' | 'REQ-BLD-138' | 'REQ-BLD-139' | 'REQ-BLD-201'; featureId?: string; path: string; message: string };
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
const USAGE =
  'Usage: node tools/features/src/features-check.ts [--root <dir>] [--help]\n' +
  '  --root <dir>  Repository root containing docs/features.json (default: cwd)\n' +
  '  --help, -h    Print this help text\n' +
  'Exit codes: 0 clean, 1 findings, 2 usage error, 3 internal error.\n';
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
    for (const s of [child.stdout, child.stderr]) {
      s.setEncoding('utf8');
      s.on('data', append);
    }
    child.on('error', reject);
    child.on('close', (code) => resolve({ code: code ?? 1, output, durationMs: Math.round(performance.now() - start) }));
  });
}

type ProofTarget = { featureId: string; requirements: readonly string[]; files: ReadonlyArray<{ absPath: string; relPosix: string }> };

// A row's text outside inline code spans, where a proof tag is a mention, not a tag (RFC-0008 "Script contract").
const tagText = (def: ReqDef): string => def.text.replace(/`[^`]*`/g, '');

// A row's proof tag; [property] governs a row with both [property] and [example].
function proofTag(def: ReqDef): ProofKind | undefined {
  const text = tagText(def);
  if (text.includes('[property]')) return 'property';
  return text.includes('[example]') ? 'example' : undefined;
}

// REQ-BLD-201: [environment] sits beside a row's [example] or [property] tag.
const hasEnvironmentTag = (def: ReqDef): boolean => tagText(def).includes('[environment]');

// REQ-BLD-138, 139, 201: each requirement of a passing feature needs a test of its tags' kinds in the files the feature lists.
function checkProofs(resolvedRoot: string, targets: readonly ProofTarget[]): FeatureFinding[] {
  if (targets.length === 0) return [];
  const defsById = new Map<string, ReqDef[]>();
  if (statKind(path.join(resolvedRoot, 'rfcs'), 'dir')) {
    for (const def of parseRfcs(resolvedRoot).flatMap((r) => r.reqs)) defsById.set(def.id, [...(defsById.get(def.id) ?? []), def]);
  }
  const kindsByFile = new Map<string, Map<string, Set<ProofKind>>>();
  const kindsIn = (file: { absPath: string; relPosix: string }): Map<string, Set<ProofKind>> => {
    let kinds = kindsByFile.get(file.relPosix);
    if (kinds === undefined) {
      kinds = new Map();
      for (const m of scanTestFile(fs.readFileSync(file.absPath, 'utf8'), file.relPosix)) kinds.set(m.id, (kinds.get(m.id) ?? new Set()).add(m.kind));
      kindsByFile.set(file.relPosix, kinds);
    }
    return kinds;
  };
  const findings: FeatureFinding[] = [];
  for (const { featureId: fid, requirements, files } of targets) {
    const listed = files.length > 0 ? files.map((f) => f.relPosix).join(', ') : 'the files it lists';
    const setFailing = `or set ${fid} to "failing".`;
    const add = (req: 'REQ-BLD-138' | 'REQ-BLD-139' | 'REQ-BLD-201', message: string): void => {
      findings.push({ req, featureId: fid, path: FEATURES_REL, message });
    };
    for (const reqId of new Set(requirements)) {
      const defs = defsById.get(reqId) ?? [];
      const def = defs.find((d) => !d.superseded);
      if (def === undefined && defs.length > 0) continue;
      if (def === undefined) {
        const msg = `passing feature ${fid} lists ${reqId}, which no requirement table in rfcs/ defines.`;
        add('REQ-BLD-139', `${msg} Action: define ${reqId} with a proof tag in its RFC, ${setFailing}`);
        continue;
      }
      const tag = proofTag(def);
      const environment = hasEnvironmentTag(def);
      const where = `${def.file}:${def.line}`;
      const kinds = new Set<ProofKind>();
      for (const file of files) for (const kind of kindsIn(file).get(reqId) ?? []) kinds.add(kind);
      if (tag === undefined && environment) {
        const msg = `passing feature ${fid} lists ${reqId}, whose row at ${where} carries [environment] but no proof tag beside it.`;
        add('REQ-BLD-139', `${msg} Action: add [example] or [property] beside [environment] for ${reqId} in ${def.file}, ${setFailing}`);
      } else if (tag === undefined) {
        const msg = `passing feature ${fid} lists ${reqId}, whose row at ${where} carries no proof tag.`;
        add('REQ-BLD-139', `${msg} Action: tag ${reqId} [property] or [example] in ${def.file}, ${setFailing}`);
      } else if (tag === 'property' && !kinds.has('property')) {
        const msg = `passing feature ${fid} lists ${reqId}, tagged [property] at ${where}, and no test in ${listed} is a property test of it.`;
        add('REQ-BLD-138', `${msg} Action: add a test named "${reqId} property: ..." that runs over generated inputs to one of ${listed}, ${setFailing}`);
      } else if (tag === 'example' && kinds.size === 0) {
        const msg = `passing feature ${fid} lists ${reqId}, tagged [example] at ${where}, and no test in ${listed} is named with it.`;
        add('REQ-BLD-139', `${msg} Action: add a test named with ${reqId} to one of ${listed}, list the file that holds one, ${setFailing}`);
      }
      if (environment && !kinds.has('environment')) {
        const msg = `passing feature ${fid} lists ${reqId}, tagged [environment] at ${where}, and no test in ${listed} is an environment test of it.`;
        const fix = `add a test named "${reqId} environment: ..." that runs the code where it really runs (under launchd, as the real CLI binary, in a git hook's environment or as the packaged app) to one of ${listed}`;
        add('REQ-BLD-201', `${msg} Action: ${fix}, ${setFailing}`);
      }
    }
  }
  return findings;
}

function loadFeaturesArray(resolvedRoot: string): { features: unknown[] } | { error: string } {
  let rawText: string;
  try {
    rawText = fs.readFileSync(path.join(resolvedRoot, 'docs', 'features.json'), 'utf8');
  } catch (err) {
    if ((err as NodeJS.ErrnoException).code === 'ENOENT')
      return { error: `${FEATURES_REL} is missing. Action: restore ${FEATURES_REL} with a features array.` };
    throw err;
  }
  let parsed: unknown;
  try {
    parsed = JSON.parse(rawText);
  } catch (err) {
    return { error: `${FEATURES_REL} is not valid JSON (${errMsg(err)}). Action: fix JSON syntax in ${FEATURES_REL}.` };
  }
  if (!isPlainObject(parsed) || !Array.isArray(parsed.features))
    return { error: `${FEATURES_REL} must have a "features" array. Action: restore it in ${FEATURES_REL}.` };
  return { features: parsed.features };
}
export async function checkFeatures(root: string, options?: CheckFeaturesOptions): Promise<CheckFeaturesResult> {
  const start = performance.now();
  const resolvedRoot = path.resolve(root);
  const loaded = loadFeaturesArray(resolvedRoot);
  if ('error' in loaded) {
    const durationMs = Math.round(performance.now() - start);
    return { findings: [makeFinding(FEATURES_REL, loaded.error)], passingFeatures: 0, skippedFailingFeatures: 0, executedTests: [], durationMs };
  }
  const findings: FeatureFinding[] = [];
  const add = (relPath: string, message: string, featureId?: string): void => {
    findings.push(makeFinding(relPath, message, featureId));
  };
  const seenIds = new Set<string>();
  const uniqueTests = new Map<string, { absPath: string; featureIds: string[] }>();
  const proofTargets: ProofTarget[] = [];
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
    const failSchema = (cond: boolean, msg: string): void => {
      if (cond) {
        schemaOk = false;
        add(FEATURES_REL, msg, id);
      }
    };
    const badStatus = entry.status !== 'passing' && entry.status !== 'failing';
    failSchema(badStatus, `feature ${id} has unknown status ${JSON.stringify(entry.status)}. Action: set "passing" or "failing" in ${FEATURES_REL}.`);
    const badReqs = !Array.isArray(entry.requirements) || !entry.requirements.every((r) => typeof r === 'string' && r.trim().length > 0);
    failSchema(badReqs, `feature ${id} must have a string array "requirements". Action: fix requirements for ${id} in ${FEATURES_REL}.`);
    const badTests = !Array.isArray(entry.tests) || !entry.tests.every((t) => typeof t === 'string');
    failSchema(badTests, `feature ${id} must have a string array "tests". Action: fix tests for ${id} in ${FEATURES_REL}.`);
    if (!schemaOk) continue;

    if (entry.status === 'failing') {
      skippedFailingFeatures++;
      continue;
    }
    passingFeatures++;
    const tests = entry.tests as string[];
    const proofFiles: { absPath: string; relPosix: string }[] = [];
    proofTargets.push({ featureId: id, requirements: entry.requirements as string[], files: proofFiles });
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
      proofFiles.push(safe);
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
      for (const fid of entry.featureIds) {
        add(relPosix, `passing feature ${fid} test ${relPosix} failed (exit ${run.code}). Action: fix ${relPosix} or set ${fid} to "failing".`, fid);
      }
    }
  }
  findings.push(...checkProofs(resolvedRoot, proofTargets));
  const executedTests = testEntries.map(([rel]) => rel);
  return { findings, passingFeatures, skippedFailingFeatures, executedTests, durationMs: Math.round(performance.now() - start) };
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
  const summary = `${result.executedTests.length} test file(s) run in ${result.durationMs} ms`;
  if (result.findings.length > 0) {
    for (const f of result.findings) stderr(`${f.req}${f.featureId !== undefined ? ` ${f.featureId}` : ''} ${f.path}: ${f.message}\n`);
    stderr(`features:check: ${result.findings.length} finding(s) across ${result.passingFeatures} passing feature(s) (${summary})\n`);
    return 1;
  }
  stdout(`features:check: ok (${result.passingFeatures} passing feature(s), ${result.skippedFailingFeatures} failing skipped, ${summary})\n`);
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
