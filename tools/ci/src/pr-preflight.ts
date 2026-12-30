// npm run pr:preflight (RFC-0016 REQ-DLV-013, REQ-DLV-014; D65ce-020): runs
// the body- and title-reading pr.yml jobs locally over a synthetic
// pull_request event, and checks that PREFLIGHT_JOBS stays in step with
// .github/workflows/pr.yml. Until RFC-0016 lands, the specification is
// mission 65ce-12-2's shared contract, sections 6 and 9.6.
//
// Each job runs `node <script> <extra tokens> <job args>` exactly as its root
// package.json script names it (REQ-BLD-030), with no shell and no npm, so
// the same code CI runs runs here on every platform. The command never posts
// to GitHub: the event carries `number: null` and GH_TOKEN / GITHUB_TOKEN
// reach only dependency-gate, which runs only with --network.

import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import { createRequire } from 'node:module';
import os from 'node:os';
import path from 'node:path';
import { parseArgs } from 'node:util';
import { BODY_FILE_OPTIONS, bodyFileFromArgs } from './pr-body.ts';

const REPO_ROOT = path.resolve(import.meta.dirname, '..', '..', '..');

const USAGE = `Usage: npm run pr:preflight -- --body-file <file> --title <title> [options]
       npm run pr:preflight -- --check-parity [--root <dir>]

Runs the body- and title-reading jobs of .github/workflows/pr.yml locally, in
pr.yml order, over a synthetic pull_request event built from the body file,
the title and the range's SHAs (RFC-0016 REQ-DLV-013).

  --body-file <file>      PR body file (required unless --check-parity)
  --pr-body-file <file>   same as --body-file; when both are given they must name the same file
  --title <title>         PR title (required unless --check-parity)
  --base <branch>         base branch (default: main)
  --head <branch>         head branch: ends the default range and names the event's head ref
                          (default: HEAD and the current branch)
  --range <A...B|A..B>    commits to check (default: origin/<base>...<head>)
  --network                       also run dependency-gate, which reads GitHub advisories
  --ignore-local-model-mismatch   downgrade local session-file model mismatches to warnings (REQ-DLV-009)
  --root <dir>                    repository root (default: the repository holding this script)
  --check-parity          only check that PREFLIGHT_JOBS mirrors pr.yml (REQ-DLV-014)
  -h, --help              show this help

Exit codes: 0 pass, 1 findings, 2 usage error, 3 internal error (unknown ref,
missing npm script, spawn failure).
`;

/** One pr.yml job that pr:preflight runs: its root package.json script and args, with {BASE_SHA}, {HEAD_SHA} and {EVENT_PATH} placeholders. */
export type PreflightJob = { job: string; script: string; args: readonly string[]; advisory?: true; network?: true };

const RANGE2 = ['--range', '{BASE_SHA}..{HEAD_SHA}'] as const;
const RANGE3 = ['--range', '{BASE_SHA}...{HEAD_SHA}'] as const;
const EVENT = ['--base', '{BASE_SHA}', '--head', '{HEAD_SHA}', '--event-file', '{EVENT_PATH}'] as const;

/** The pr.yml jobs pr:preflight runs, in pr.yml order. */
export const PREFLIGHT_JOBS: readonly PreflightJob[] = [
  { job: 'pr-base', script: 'ci:pr-metadata', args: ['--base-only'] },
  { job: 'pr-title', script: 'ci:pr-title', args: [] },
  { job: 'pr-provenance', script: 'ci:pr-provenance', args: RANGE2 },
  { job: 'pr-metadata', script: 'ci:pr-metadata', args: RANGE2 },
  { job: 'pr-size', script: 'ci:pr-size', args: RANGE3, advisory: true },
  { job: 'red-first', script: 'ci:red-first', args: EVENT },
  { job: 'test-integrity', script: 'ci:test-integrity', args: EVENT },
  { job: 'features-diff', script: 'ci:features-diff', args: EVENT },
  { job: 'doc-review', script: 'ci:doc-review', args: RANGE3 },
  { job: 'dependency-gate', script: 'ci:dependency-gate', args: EVENT, network: true },
];

export type RunResult = { status: number; stdout: string; stderr: string };

export type Runner = (command: string, args: readonly string[], options: { cwd: string; env: NodeJS.ProcessEnv }) => RunResult;

export type PreflightOptions = {
  root: string;
  bodyFile: string;
  title: string;
  base: string;
  head?: string;
  range?: string;
  network: boolean;
  ignoreLocalModelMismatch?: boolean;
};

/** Injected dependencies; headRefOf reads the current branch name of a root and returns undefined when it cannot. */
export type PreflightDeps = {
  run?: Runner;
  revParse?: (root: string, ref: string) => string;
  headRefOf?: (root: string) => string | undefined;
  env?: NodeJS.ProcessEnv;
};

type Result = { code: number; stdout: string; stderr: string };

const FETCH_ACTION = 'run "git fetch origin" or pass --range';
const RANGE_USAGE = '--range must be <A>..<B> or <A>...<B>';
const UNREADABLE_BRANCH_WARNING =
  'pr:preflight: warning: could not read the current branch name; the event\'s head.ref is "HEAD". Pass --head <branch> to name it.';
/** Token variables only dependency-gate receives; matched whatever their letter case. */
const TOKEN_KEYS = new Set(['GH_TOKEN', 'GITHUB_TOKEN']);
const MAX_LOCAL_ATTEST_BYTES = 65_536;
const SAFE_LOCAL_ID_RE = /^[A-Za-z0-9][A-Za-z0-9._-]*$/;
const TRAILER_LINE_RE = /^[A-Za-z0-9][A-Za-z0-9-]*:\s+\S/;
const PATH_OR_EMAIL_RE = /(?:@|^[A-Za-z]:\\|^\/|^~\/|\\\\|\/(?:Users|home|var|tmp|etc|opt|private)\/)/;

function stripControlAndBidi(value: string): string {
  let out = '';
  for (let i = 0; i < value.length; i += 1) {
    const code = value.charCodeAt(i);
    if (
      code <= 0x1f ||
      code === 0x7f ||
      (code >= 0x200b && code <= 0x200f) ||
      (code >= 0x202a && code <= 0x202e) ||
      (code >= 0x2060 && code <= 0x2069) ||
      code === 0xfeff
    ) {
      continue;
    }
    out += value[i];
  }
  return out;
}

function sanitizeLocalDiag(value: string): string {
  const cleaned = stripControlAndBidi(value).trim();
  if (PATH_OR_EMAIL_RE.test(value) || PATH_OR_EMAIL_RE.test(cleaned)) return '[redacted per REQ-HRN-024]';
  return cleaned.length > 80 ? `${cleaned.slice(0, 80)}...` : cleaned;
}

function usableLocalModel(raw: unknown): string | undefined {
  if (typeof raw !== 'string') return undefined;
  const trimmed = raw.trim();
  return trimmed === '' || trimmed.toLowerCase() === 'auto' ? undefined : trimmed;
}

function parseAttestationMap(val: string): Map<string, string> {
  const pairs = new Map<string, string>();
  for (const seg of val.split(';')) {
    const eq = seg.indexOf('=');
    if (eq === -1) continue;
    const k = seg.slice(0, eq).trim();
    const v = seg.slice(eq + 1).trim();
    if (k !== '' && v !== '') pairs.set(k, v);
  }
  return pairs;
}

/**
 * Local-only REQ-DLV-009 cross-check outside PREFLIGHT_JOBS (`[local-attestation]`):
 * compares each commit's `Agent-Attestation` `model=` against the local session file
 * `<git-common-dir>/agent-attestation/<id>.json` when present and usable.
 */
function checkLocalAttestation(root: string, baseSha: string, headSha: string, ignoreMismatch: boolean): { errors: string[]; warnings: string[] } {
  const errors: string[] = [];
  const warnings: string[] = [];
  const env = gitEnv();

  const commonDirRes = spawnSync('git', ['-C', root, 'rev-parse', '--git-common-dir'], { encoding: 'utf8', env });
  if (commonDirRes.error !== undefined || commonDirRes.status !== 0) return { errors, warnings };
  const rawCommonDir = (commonDirRes.stdout ?? '').trim();
  if (rawCommonDir === '') return { errors, warnings };
  const attestDir = path.resolve(root, rawCommonDir, 'agent-attestation');

  const logRes = spawnSync('git', ['-C', root, 'log', '--format=%H%x1f%B%x1e', `${baseSha}..${headSha}`], {
    encoding: 'utf8',
    env,
    maxBuffer: 1 << 24,
  });
  if (logRes.error !== undefined || logRes.status !== 0) return { errors, warnings };

  for (const record of (logRes.stdout ?? '').split('\x1e')) {
    const sep = record.indexOf('\x1f');
    if (sep === -1) continue;
    const sha = record.slice(0, sep).trim();
    const shortSha = sha.slice(0, 12);
    const rawMsg = record
      .slice(sep + 1)
      .replace(/\r\n/g, '\n')
      .trim();
    const paras = rawMsg.split(/\n[ \t]*\n/).filter(Boolean);
    if (paras.length < 2) continue;
    const lastLines = (paras[paras.length - 1] ?? '')
      .split('\n')
      .map((l) => l.trim())
      .filter(Boolean);
    if (lastLines.length === 0 || !lastLines.every((l) => TRAILER_LINE_RE.test(l))) continue;

    const sessionIds: string[] = [];
    const attestations: Map<string, string>[] = [];
    for (const line of lastLines) {
      const idx = line.indexOf(':');
      const key = line.slice(0, idx).trim().toLowerCase();
      const val = line.slice(idx + 1).trim();
      if (key === 'agent-session' && val !== '') sessionIds.push(val);
      if (key === 'agent-attestation' && val !== '') attestations.push(parseAttestationMap(val));
    }

    for (const pairs of attestations) {
      const trailerModel = pairs.get('model');
      if (trailerModel === undefined || trailerModel === '') continue;
      const role = pairs.get('role');
      const agentId = pairs.get('agent');
      const candidateIds = role === 'subagent' && agentId !== undefined && agentId !== '' ? [agentId] : sessionIds;

      let invalidId = false;
      for (const id of candidateIds) {
        if (!SAFE_LOCAL_ID_RE.test(id) || id.includes('..')) {
          errors.push(
            `[local-attestation] commit ${shortSha}: REQ-DLV-009 invalid local attestation ID ${sanitizeLocalDiag(id)}; refusing to read local session file. Amend the commit with a valid single-segment ID and re-run npm run pr:preflight.`,
          );
          invalidId = true;
          break;
        }
      }
      if (invalidId) continue;

      for (const id of candidateIds) {
        const target = path.resolve(attestDir, `${id}.json`);
        const rel = path.relative(attestDir, target);
        if (rel.startsWith('..') || path.isAbsolute(rel) || rel !== `${id}.json`) {
          errors.push(
            `[local-attestation] commit ${shortSha}: REQ-DLV-009 path containment failed for ID ${sanitizeLocalDiag(id)}; refusing to read local session file.`,
          );
          break;
        }

        let st: fs.Stats;
        try {
          st = fs.lstatSync(target);
        } catch (err) {
          if ((err as { code?: unknown }).code === 'ENOENT') continue;
          errors.push(
            `[local-attestation] commit ${shortSha}: REQ-DLV-009 cannot stat <git-common-dir>/agent-attestation/${id}.json; check permissions and re-run npm run pr:preflight.`,
          );
          break;
        }

        if (st.isSymbolicLink() || !st.isFile()) {
          errors.push(
            `[local-attestation] commit ${shortSha}: REQ-DLV-009 refusing to read symlink or non-regular file <git-common-dir>/agent-attestation/${id}.json. Replace with a regular session file and re-run npm run pr:preflight.`,
          );
          break;
        }
        if (st.size > MAX_LOCAL_ATTEST_BYTES) {
          errors.push(
            `[local-attestation] commit ${shortSha}: REQ-DLV-009 refusing to read oversized (>64 KiB) file <git-common-dir>/agent-attestation/${id}.json. Start a fresh session or remove the oversized file and re-run npm run pr:preflight.`,
          );
          break;
        }

        let parsed: unknown;
        try {
          parsed = JSON.parse(fs.readFileSync(target, 'utf8'));
        } catch {
          warnings.push(
            `[local-attestation] warning: commit ${shortSha} skipping <git-common-dir>/agent-attestation/${id}.json (malformed JSON). Remove or repair the file or start a fresh session, then re-run npm run pr:preflight (REQ-DLV-009, REQ-HRN-071).`,
          );
          continue;
        }
        if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) {
          warnings.push(
            `[local-attestation] warning: commit ${shortSha} skipping <git-common-dir>/agent-attestation/${id}.json (non-object JSON value). Remove or repair the file or start a fresh session, then re-run npm run pr:preflight (REQ-DLV-009, REQ-HRN-071).`,
          );
          continue;
        }
        const obj = parsed as Record<string, unknown>;
        const localModel = usableLocalModel(obj.modelName) ?? usableLocalModel(obj.model);
        if (localModel === undefined) continue;

        if (trailerModel.toLowerCase() !== localModel.toLowerCase()) {
          const safeTrailer = sanitizeLocalDiag(trailerModel);
          const safeLocal = sanitizeLocalDiag(localModel);
          const literalFile = `<git-common-dir>/agent-attestation/${id}.json`;
          if (ignoreMismatch) {
            warnings.push(
              `[local-attestation] warning: commit ${shortSha} Agent-Attestation model=${safeTrailer} differs from ${literalFile} model=${safeLocal} (suppressed by --ignore-local-model-mismatch).`,
            );
          } else {
            errors.push(
              `[local-attestation] commit ${shortSha}: REQ-DLV-009 Agent-Attestation model=${safeTrailer} differs from ${literalFile} model=${safeLocal}. Amend inaccurate commits via commit-msg or npm run attest -- agy-trailers, or verify a legitimate mid-session model switch against the session transcript and re-run with --ignore-local-model-mismatch.`,
            );
          }
        }
        break;
      }
    }
  }

  return { errors, warnings };
}

/** The env without GIT_* variables (any letter case), so git and every job resolve refs in the given root, never in an outer repository (D65ce-043). */
function withoutGitVars(env: NodeJS.ProcessEnv): NodeJS.ProcessEnv {
  return Object.fromEntries(Object.entries(env).filter(([k]) => !k.toUpperCase().startsWith('GIT_')));
}

function gitEnv(): NodeJS.ProcessEnv {
  return withoutGitVars(process.env);
}

const defaultRun: Runner = (command, args, options) => {
  const r = spawnSync(command, [...args], { cwd: options.cwd, env: options.env, encoding: 'utf8', maxBuffer: 256 * 1024 * 1024 });
  if (r.error !== undefined) throw r.error;
  const signal = r.signal !== null ? `terminated by signal ${r.signal}\n` : '';
  return { status: r.status ?? 1, stdout: r.stdout ?? '', stderr: `${r.stderr ?? ''}${signal}` };
};

function defaultRevParse(root: string, ref: string): string {
  const r = spawnSync('git', ['-C', root, 'rev-parse', '--verify', '--quiet', `${ref}^{commit}`], { encoding: 'utf8', env: gitEnv() });
  const sha = (r.stdout ?? '').trim();
  if (r.error !== undefined) throw r.error;
  if (r.status !== 0 || sha === '') throw new Error(`git rev-parse could not resolve "${ref}" in ${root}`);
  return sha;
}

/** The current branch name of root (`HEAD` when detached), or undefined when git fails or prints nothing. */
function defaultHeadRefOf(root: string): string | undefined {
  const r = spawnSync('git', ['-C', root, 'rev-parse', '--abbrev-ref', 'HEAD'], { encoding: 'utf8', env: gitEnv() });
  if (r.error !== undefined || r.status !== 0) return undefined;
  const ref = (r.stdout ?? '').trim();
  return ref === '' ? undefined : ref;
}

/** The synthetic pull_request event the CI scripts read from GITHUB_EVENT_PATH. */
export function buildEvent(input: {
  title: string;
  body: string;
  baseRef: string;
  baseSha: string;
  headSha: string;
  headRef: string;
}): Record<string, unknown> {
  return {
    pull_request: {
      title: input.title,
      body: input.body,
      number: null,
      user: { login: 'pr-preflight' },
      base: { ref: input.baseRef, sha: input.baseSha },
      head: { ref: input.headRef, sha: input.headSha },
    },
  };
}

type ResolvedJob = { spec: PreflightJob; scriptPath: string; extra: string[] };

/** Resolves every job's npm script to `node <path> <tokens>`; returns an error message naming the script when one is missing or not of that form. */
function resolveJobs(root: string): ResolvedJob[] | string {
  let scripts: Record<string, unknown>;
  const pkgPath = path.join(root, 'package.json');
  try {
    const pkg = JSON.parse(fs.readFileSync(pkgPath, 'utf8')) as { scripts?: Record<string, unknown> };
    scripts = pkg.scripts ?? {};
  } catch (e) {
    return `cannot read ${pkgPath}: ${(e as Error).message}. Action: run pr:preflight from the repository root or pass --root.`;
  }
  const resolved: ResolvedJob[] = [];
  for (const spec of PREFLIGHT_JOBS) {
    const text = scripts[spec.script];
    if (typeof text !== 'string') {
      return `package.json has no script "${spec.script}" (job ${spec.job}). Action: restore "${spec.script}" in the root package.json or update PREFLIGHT_JOBS in tools/ci/src/pr-preflight.ts.`;
    }
    const m = /^node (\S+)(.*)$/.exec(text);
    if (m === null) {
      return `package.json script "${spec.script}" (job ${spec.job}) is "${text}", not "node <file> [args]". Action: make the script run node on one file, as REQ-BLD-030 requires.`;
    }
    resolved.push({ spec, scriptPath: path.resolve(root, m[1] ?? ''), extra: (m[2] ?? '').split(/\s+/).filter((t) => t !== '') });
  }
  return resolved;
}

/** Compare local jobs and their shared source and configuration with the requested revision before starting any job. */
function checkCheckout(root: string, sha: string, jobs: ResolvedJob[]): string | undefined {
  const inputs = new Set([
    'package.json',
    '.github/workflows/pr.yml',
    '.github/bot-authors.json',
    'agents/risk-tiers.json',
    '.gitattributes',
    'tools/ci/src/pr-body.ts',
    'tools/ci/src/governance-diff.ts',
    'tools/ci/src/pr-preflight.ts',
    'tools/md-lint/src/generated.ts',
    'tools/governance/src',
    'tools/repo-check/src/doc-refs.ts',
    'tools/repo-check/src/review-reports.ts',
    'tools/repo-check/src/macos-metadata.ts',
    'tools/repo-check/src/tool-pins.ts',
    'tools/repo-check/src/repo.ts',
    ...jobs.map(({ scriptPath }) => path.relative(root, scriptPath)),
  ]);
  const args = ['-C', root, 'diff', '--name-only', '--no-renames', '-z', sha, '--', ...inputs];
  const result = spawnSync('git', args, { encoding: 'utf8', env: gitEnv() });
  const action = `Check out ${sha} in a clean worktree and re-run npm run pr:preflight there.`;
  if (result.status !== 0) return `cannot compare CI scripts with ${sha}: ${result.error?.message ?? result.stderr.trim()}. ${action}`;
  const changed = result.stdout.split('\0').filter(Boolean);
  return changed.length === 0 ? undefined : `CI inputs differ from ${sha}: ${changed.join(', ')}. ${action}`;
}

/** Splits A...B or A..B into its two refs; undefined unless the range holds exactly one separator (`..` or `...`) with a ref on each side. */
function splitRange(range: string): [string, string] | undefined {
  const runs = [...range.matchAll(/\.{2,}/g)];
  const sep = runs.length === 1 ? runs[0] : undefined;
  if (sep === undefined || sep[0].length > 3) return undefined;
  const left = range.slice(0, sep.index);
  const right = range.slice(sep.index + sep[0].length);
  if (left === '' || right === '') return undefined;
  return [left, right];
}

function prefixed(job: string, ...texts: string[]): string[] {
  return texts
    .flatMap((t) => t.split(/\r?\n/))
    .filter((line) => line.trim() !== '')
    .map((line) => `[${job}] ${line}`);
}

function lines(out: string[]): string {
  return out.length === 0 ? '' : `${out.join('\n')}\n`;
}

/** Runs every PREFLIGHT_JOBS job (dependency-gate only with network) and reports the result. */
export function runPreflight(options: PreflightOptions, deps: PreflightDeps = {}): Result {
  const run = deps.run ?? defaultRun;
  const revParse = deps.revParse ?? defaultRevParse;
  const callerEnv = deps.env ?? process.env;
  const fail = (code: number, message: string): Result => ({ code, stdout: '', stderr: `pr:preflight: ${message}\n` });

  const jobs = resolveJobs(options.root);
  if (typeof jobs === 'string') return fail(3, jobs);

  let body: string;
  try {
    body = fs.readFileSync(options.bodyFile, 'utf8');
  } catch (e) {
    return fail(2, `cannot read the body file ${options.bodyFile}: ${(e as Error).message}. Action: pass an existing --body-file.`);
  }

  const range = options.range ?? `origin/${options.base}...${options.head ?? 'HEAD'}`;
  const refs = splitRange(range);
  if (refs === undefined) return fail(2, `${RANGE_USAGE} (got "${range}"). Action: pass --range <base>...<head>.`);
  let baseSha: string;
  let headSha: string;
  try {
    baseSha = revParse(options.root, refs[0]);
    headSha = revParse(options.root, refs[1]);
  } catch (e) {
    const detail = ((e as Error).message ?? '').split(/\r?\n/)[0];
    return fail(3, `cannot resolve the range "${range}" (${detail}). Action: ${FETCH_ACTION}.`);
  }

  if (deps.run === undefined) {
    const mismatch = checkCheckout(options.root, headSha, jobs);
    if (mismatch !== undefined) return fail(3, mismatch);
  }

  const errLines: string[] = [];
  let headRef = options.head;
  if (headRef === undefined) {
    headRef = (deps.headRefOf ?? defaultHeadRefOf)(options.root);
    if (headRef === undefined) {
      headRef = 'HEAD';
      errLines.push(UNREADABLE_BRANCH_WARNING);
    }
  }
  const event = buildEvent({ title: options.title, body, baseRef: options.base, baseSha, headSha, headRef });
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'viewsesh-pr-preflight-'));
  try {
    const eventPath = path.join(dir, 'event.json');
    fs.writeFileSync(eventPath, `${JSON.stringify(event, null, 2)}\n`, 'utf8');
    const summaryPath = path.join(dir, 'summary.md');
    const placeholders: Record<string, string> = { BASE_SHA: baseSha, HEAD_SHA: headSha, EVENT_PATH: eventPath };
    const fill = (arg: string): string => arg.replace(/\{(BASE_SHA|HEAD_SHA|EVENT_PATH)\}/g, (_m, name: string) => placeholders[name] ?? '');

    const ran: string[] = [];
    const skipped: string[] = [];
    const failed: string[] = [];
    for (const { spec, scriptPath, extra } of jobs) {
      if (spec.network === true && !options.network) {
        skipped.push(spec.job);
        continue;
      }
      const env: NodeJS.ProcessEnv = { ...withoutGitVars(callerEnv), GITHUB_EVENT_PATH: eventPath, GITHUB_STEP_SUMMARY: summaryPath };
      if (spec.network !== true) {
        for (const key of Object.keys(env)) if (TOKEN_KEYS.has(key.toUpperCase())) delete env[key];
      }
      const args = [scriptPath, ...extra, ...spec.args.map(fill)];
      let result: RunResult;
      try {
        result = run(process.execPath, args, { cwd: options.root, env });
      } catch (e) {
        return fail(3, `job ${spec.job} could not start node (${(e as Error).message}). Action: check the Node install and re-run npm run pr:preflight.`);
      }
      ran.push(spec.job);
      if (spec.advisory === true) {
        // An advisory job never fails the run; its exit status and output still reach the author.
        if (result.status !== 0) errLines.push(`[${spec.job}] advisory job exited ${result.status}`, ...prefixed(spec.job, result.stderr, result.stdout));
        else if (`${result.stdout}${result.stderr}`.includes('NON-BLOCKING')) errLines.push(...prefixed(spec.job, result.stderr, result.stdout));
      } else if (result.status !== 0) {
        failed.push(spec.job);
        errLines.push(...prefixed(spec.job, result.stderr, result.stdout));
      }
    }

    const localAttest = checkLocalAttestation(options.root, baseSha, headSha, options.ignoreLocalModelMismatch === true);
    errLines.push(...localAttest.warnings);
    if (localAttest.errors.length > 0) {
      failed.push('local-attestation');
      errLines.push(...localAttest.errors);
    }

    if (failed.length > 0) {
      errLines.push(`pr:preflight: ${failed.length} job(s) failed: ${failed.join(', ')}. Fix the PR body, title or branch and re-run npm run pr:preflight.`);
      return { code: 1, stdout: '', stderr: lines(errLines) };
    }
    const skip = skipped.length > 0 ? `; skipped: ${skipped.join(', ')} (pass --network to run it)` : '';
    return { code: 0, stdout: `pr:preflight: pass (${ran.join(', ')})${skip}\n`, stderr: lines(errLines) };
  } finally {
    fs.rmSync(dir, { recursive: true, force: true, maxRetries: 5 });
  }
}

/** Load the existing repo-check pin only for parity. The offline job runner needs no YAML installation. */
function workflowJobs(text: string): Map<string, unknown> | string {
  const { parseDocument } = createRequire(new URL('../../repo-check/package.json', import.meta.url))('yaml') as typeof import('yaml');
  try {
    const doc = parseDocument(text, { stringKeys: true, prettyErrors: false });
    const error = doc.errors[0] ?? doc.warnings[0];
    if (error) return `invalid YAML (${error.code} at offset ${error.pos[0]}); fix the workflow`;
    // Preserve order, resolve anchors with the parser's alias limit and avoid object property coercion.
    const workflow: unknown = doc.toJS({ mapAsMap: true });
    const jobs = workflow instanceof Map ? workflow.get('jobs') : undefined;
    if (!(jobs instanceof Map) || jobs.size === 0) return 'missing or invalid jobs; define a non-empty jobs mapping';
    return jobs;
  } catch {
    return 'cannot decode YAML; fix the workflow syntax and aliases';
  }
}

/** Compare one decoded run line with the script and literal argument list used locally. */
function commandFinding(job: string, line: string): string | undefined {
  const match = /^npm[ \t]+run[ \t]+([\w:./-]+)(?:[ \t]+--[ \t]+(.+))?$/.exec(line);
  const script = match?.[1];
  if (!script) return unparsedCommand(job, line);
  const args: string[] = [];
  const variable = /\$\{(\w+)\}|\$(\w+)/g;
  for (const token of match[2]?.split(/[ \t]+/) ?? []) {
    // Accept a quoted argument only as a whole word. A single-quoted variable is a literal.
    const arg = token.replace(/^"([^"]+)"$/, '$1').replace(/^'([\w./-]+)'$/, '$1');
    if (!/^[\w./-]+$/.test(arg.replace(variable, 'x'))) return unparsedCommand(job, line);
    args.push(arg.replace(variable, (_m, braced, plain) => `{${braced ?? plain}}`));
  }
  const mirror = PREFLIGHT_JOBS.find((j) => j.job === job);
  if (!mirror) {
    return `REQ-DLV-014: pr.yml job "${job}" runs "npm run ${script}" but pr:preflight does not; add it to PREFLIGHT_JOBS in tools/ci/src/pr-preflight.ts`;
  }
  if (mirror.script === script && mirror.args.length === args.length && mirror.args.every((a, i) => a === args[i])) return undefined;
  const yml = `npm run ${script}${args.length > 0 ? ` -- ${args.join(' ')}` : ''}`;
  const ours = [mirror.script, ...mirror.args].join(' ');
  return `REQ-DLV-014: pr.yml job "${job}" runs "${yml}" but pr:preflight runs "${ours}"; make PREFLIGHT_JOBS match pr.yml`;
}

function unparsedCommand(job: string, line: string): string {
  return `REQ-DLV-014: pr.yml job "${job}" runs "${line}", which pr:preflight cannot parse; write it as "npm run <script> -- <args>"`;
}

function parityReport(text: string): { findings: string[]; jobs: number } {
  const jobs = workflowJobs(text);
  if (typeof jobs === 'string') return { findings: [`REQ-DLV-014: pr.yml ${jobs}`], jobs: 0 };
  const findings: string[] = [];
  const checked = new Set<string>();
  for (const [job, spec] of jobs) {
    if (job === 'pr-ok') continue;
    const steps: unknown = spec instanceof Map ? spec.get('steps') : undefined;
    if (!Array.isArray(steps) || steps.length === 0) {
      findings.push(`REQ-DLV-014: pr.yml job "${job}" has missing or invalid steps; define a non-empty steps list`);
      continue;
    }
    for (const [index, step] of steps.entries()) {
      if (step instanceof Map && step.has('uses') && !step.has('run')) continue;
      const run: unknown = step instanceof Map ? step.get('run') : undefined;
      if (typeof run !== 'string' || !run.trim()) {
        findings.push(`REQ-DLV-014: pr.yml job "${job}" step ${index + 1} has an invalid run value; write a run command or use an action`);
        continue;
      }
      for (const line of run.replace(/\\\r?\n/g, '').split(/\r?\n/)) {
        if (!/\bnpm\b/.test(line) || !/\brun\b/.test(line)) continue;
        checked.add(job);
        const finding = commandFinding(job, line.trim());
        if (finding) findings.push(finding);
      }
    }
  }
  return { findings, jobs: checked.size };
}

function readWorkflow(root: string, workflowText?: string): string {
  return workflowText ?? fs.readFileSync(path.join(root, '.github', 'workflows', 'pr.yml'), 'utf8');
}

/** REQ-DLV-014 findings for missing, mismatched or unreadable workflow commands. */
export function checkParity(root: string, workflowText?: string): string[] {
  return parityReport(readWorkflow(root, workflowText)).findings;
}

function usageError(message: string): number {
  process.stderr.write(`pr:preflight: ${message}\n\n${USAGE}`);
  return 2;
}

/** The command line; returns the exit code (0 pass, 1 findings, 2 usage error, 3 internal error). */
export function main(argv: string[], deps: PreflightDeps = {}): number {
  const options = {
    ...BODY_FILE_OPTIONS,
    title: { type: 'string' },
    base: { type: 'string' },
    head: { type: 'string' },
    range: { type: 'string' },
    network: { type: 'boolean' },
    'ignore-local-model-mismatch': { type: 'boolean' },
    root: { type: 'string' },
    'check-parity': { type: 'boolean' },
    help: { type: 'boolean', short: 'h' },
  } as const;
  let values: ReturnType<typeof parseArgs<{ args: string[]; options: typeof options; strict: true; allowPositionals: false }>>['values'];
  let bodyFile: string | undefined;
  try {
    values = parseArgs({ args: argv, options, strict: true, allowPositionals: false }).values;
    bodyFile = bodyFileFromArgs(values);
  } catch (e) {
    return usageError((e as Error).message);
  }
  if (values.help === true) {
    process.stdout.write(USAGE);
    return 0;
  }
  if (values.root === '') return usageError('--root requires a non-empty value');
  const root = values.root !== undefined ? path.resolve(values.root) : REPO_ROOT;

  if (values['check-parity'] === true) {
    let findings: string[];
    let jobs: number;
    try {
      ({ findings, jobs } = parityReport(readWorkflow(root)));
    } catch (e) {
      process.stderr.write(
        `pr:preflight: cannot read .github/workflows/pr.yml under ${root}: ${(e as Error).message}. Action: pass --root <repository root>.\n`,
      );
      return 3;
    }
    if (findings.length > 0) {
      process.stderr.write(`${findings.join('\n')}\n`);
      return 1;
    }
    process.stdout.write(`pr:preflight: parity clean (${jobs} jobs)\n`);
    return 0;
  }

  if (bodyFile === undefined || bodyFile === '') return usageError('missing required option --body-file (or --pr-body-file)');
  if (values.title === undefined || values.title.trim() === '') return usageError('missing required option --title');
  const base = values.base ?? 'main';
  if (base === '' || base.startsWith('-')) return usageError('--base requires a branch name');
  if (values.head !== undefined && (values.head === '' || values.head.startsWith('-'))) return usageError('--head requires a branch name');
  if (values.range !== undefined && (values.range.startsWith('-') || splitRange(values.range) === undefined)) {
    return usageError(`${RANGE_USAGE} (got "${values.range}")`);
  }
  const bodyPath = path.resolve(bodyFile);
  if (!fs.existsSync(bodyPath)) return usageError(`body file does not exist: ${bodyPath}`);

  const preflight: PreflightOptions = {
    root,
    bodyFile: bodyPath,
    title: values.title,
    base,
    network: values.network === true,
    ignoreLocalModelMismatch: values['ignore-local-model-mismatch'] === true,
  };
  if (values.head !== undefined) preflight.head = values.head;
  if (values.range !== undefined) preflight.range = values.range;
  const result = runPreflight(preflight, deps);
  if (result.stdout !== '') process.stdout.write(result.stdout);
  if (result.stderr !== '') process.stderr.write(result.stderr);
  return result.code;
}

if (import.meta.main) {
  try {
    process.exitCode = main(process.argv.slice(2));
  } catch (e) {
    process.stderr.write(`pr:preflight: internal error: ${(e as Error).message}. Action: re-run with the same arguments and report the error if it repeats.\n`);
    process.exitCode = 3;
  }
}
