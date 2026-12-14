// Progress-entry format check for docs/progress.md (RFC-0015, "Progress entry
// format", REQ-PRC-080 to 083, and Design "Progress entry format check";
// D65ce-016, D65ce-026, D40ff-008).

import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import type { CheckResult, Finding } from './types.ts';

export type CliIo = { stdout?: (text: string) => void; stderr?: (text: string) => void };
export type ProgressResult = CheckResult & { notices: string[] };

const FILE = 'docs/progress.md';
const PULL = 'https://github.com/nobul-tech/viewsesh/pull/';
const PULL_RE = PULL.replaceAll('.', '\\.').replaceAll('/', '\\/');
const REPO_ROOT = path.resolve(import.meta.dirname, '..', '..', '..');
const FORMAT = 'in the format docs/AGENTS.md states (D65ce-016)';
const USAGE =
  'Usage: node tools/repo-check/src/progress.ts [--root <dir>] [--help]\n' +
  '  Checks the newest entry of docs/progress.md (RFC-0015 REQ-PRC-080 to 083).\n' +
  '  --root <dir>  Repository root directory.\n' +
  '  --help        Show help.\n';

/** Ways a checked bullet may start; each captures the pull request number (REQ-PRC-080). */
const REF_RES = [new RegExp(`^\\[[^\\]]*\\]\\(${PULL_RE}(\\d+)\\)`), new RegExp(`^${PULL_RE}(\\d+)\\b`), /^(?:PR )?#(\d+)\b/];
const SHA_RE = /`([0-9a-f]{7,64})`/;
const NESTED_RE = /^\s*(?:[-*+]|\d+[.)])\s/;

type Bullet = { line: number; text: string; nestedLine?: number };

/** The newest entry's top-level `**Done:**` bullets, each joined to one line. */
function doneBullets(lines: string[], start: number, end: number): Bullet[] {
  const bullets: Bullet[] = [];
  let i = start;
  while (i < end && !/^- \*\*Done:?\*\*/.test(lines[i])) i += 1;
  for (i += 1; i < end; i += 1) {
    const raw = lines[i];
    if (raw.trim() === '') continue;
    if (!raw.startsWith(' ')) break;
    const top = /^ {2}[-*+] (.*)$/.exec(raw);
    if (top) bullets.push({ line: i + 1, text: top[1].trim() });
    else if (bullets.length > 0) {
      const b = bullets[bullets.length - 1];
      if (NESTED_RE.test(raw)) b.nestedLine ??= i + 1;
      if (b.nestedLine === undefined) b.text += ` ${raw.trim()}`;
    }
  }
  return bullets;
}

/** The index just past the parenthetical that opens at `open`, or -1 when it never closes. */
function closeParen(text: string, open: number): number {
  let depth = 0;
  for (let i = open; i < text.length; i += 1) {
    if (text[i] === '(') depth += 1;
    else if (text[i] === ')') {
      depth -= 1;
      if (depth === 0) return i + 1;
    }
  }
  return -1;
}

/** Sentences in an overview, leaving out inline code, link targets and e.g., i.e., etc., vs. (REQ-PRC-082). */
export function countSentences(overview: string): number {
  const s = overview
    .replace(/`[^`]*`/g, 'code')
    .replace(/\]\([^)]*\)/g, ']')
    .replace(/\b(?:e\.g|i\.e)\./gi, 'eg')
    .replace(/\b(?:etc|vs)\./gi, 'etc');
  const ends = [...s.matchAll(/[.!?]+(?=\s|$)/g)];
  const last = ends.length > 0 ? ends[ends.length - 1] : undefined;
  const tail = last === undefined ? s : s.slice((last.index ?? 0) + last[0].length);
  return ends.length + (/[A-Za-z0-9]/.test(tail) ? 1 : 0);
}

/** What REQ-PRC-083 needs of the history of HEAD. */
type History = {
  /** Each pull request's squash commit: the newest ancestor of HEAD whose subject ends `(#<n>)`. */
  squash: Map<number, string>;
  /** True when the change under check edits docs/progress.md (working copy, index, or its own commits). */
  edits: boolean;
  /** True when a squash commit precedes the last change to docs/progress.md. */
  stale: (sha: string) => boolean;
};

/** Runs git in `root` without the inherited GIT_* variables a git hook (lefthook) sets; status is null when git did not run. */
function runGit(root: string, args: string[]): { status: number | null; out: string } {
  const env = Object.fromEntries(Object.entries(process.env).filter(([k]) => !/^GIT_/i.test(k)));
  const r = spawnSync('git', ['-C', root, ...args], { encoding: 'utf8', env });
  return { status: r.error === undefined ? r.status : null, out: r.stdout ?? '' };
}

/** Whether the change under check edits docs/progress.md: beyond the working copy, the commits after the merge base with origin/main, or all of HEAD without one. */
function branchEdits(root: string, last: string): boolean {
  const origin = runGit(root, ['rev-parse', '--verify', '--quiet', 'refs/remotes/origin/main^{commit}']);
  if (origin.status !== 0) return last !== '';
  const base = runGit(root, ['merge-base', 'HEAD', origin.out.trim()]);
  if (base.status !== 0) return last !== '';
  return runGit(root, ['diff', '--quiet', base.out.trim(), 'HEAD', '--', FILE]).status === 1;
}

/** The history of HEAD across merge parents, or the notice to print when it cannot be read in full (REQ-PRC-083). */
function readHistory(root: string): History | string {
  const skipped = 'REQ-PRC-083 skipped';
  const ran = 'REQ-PRC-080 to 082 ran alone';
  const shallow = runGit(root, ['rev-parse', '--is-shallow-repository']);
  if (shallow.status !== 0)
    return `${skipped}: no git history at ${root} (not a git repository, or git is unavailable); ${ran}. Action: run the check in a git clone.`;
  if (shallow.out.trim() === 'true')
    return `${skipped}: shallow clone, so squash commits cannot be read; ${ran}. Action: run \`git fetch --unshallow\` and rerun to check squash SHAs.`;
  const log = runGit(root, ['log', '--format=%H%x09%s', 'HEAD']);
  const changed = runGit(root, ['log', '-1', '--format=%H', 'HEAD', '--', FILE]);
  const diff = runGit(root, ['diff', '--quiet', 'HEAD', '--', FILE]);
  if (log.status !== 0 || changed.status !== 0 || (diff.status !== 0 && diff.status !== 1))
    return `${skipped}: git could not read the history of HEAD at ${root}; ${ran}. Action: check that HEAD has a commit and rerun.`;
  const squash = new Map<number, string>();
  for (const row of log.out.split('\n').filter(Boolean)) {
    const [sha, subject = ''] = row.split('\t');
    const m = /\(#(\d+)\)\s*$/.exec(subject);
    if (m && !squash.has(Number(m[1]))) squash.set(Number(m[1]), sha);
  }
  const [last, dirty] = [changed.out.trim(), diff.status === 1];
  const stale = (sha: string): boolean => dirty || (last !== '' && sha !== last && runGit(root, ['merge-base', '--is-ancestor', sha, last]).status === 0);
  return { squash, edits: dirty || branchEdits(root, last), stale };
}

/** Checks the newest entry of docs/progress.md against RFC-0015 REQ-PRC-080 to 083. */
export function checkProgress(root: string): ProgressResult {
  const findings: Finding[] = [];
  const notices: string[] = [];
  const result = (): ProgressResult => ({ findings, checked: [FILE], notices });
  const add = (req: string, message: string): void => void findings.push({ req, path: FILE, message });
  let text: string;
  try {
    text = fs.readFileSync(path.join(root, ...FILE.split('/')), 'utf8');
  } catch (err) {
    if ((err as { code?: unknown }).code !== 'ENOENT') throw err;
    add('REQ-PRC-080', `${FILE} is missing; add it with the session's entry ${FORMAT}`);
    return result();
  }
  const lines = text.split('\n').map((l) => (l.endsWith('\r') ? l.slice(0, -1) : l));
  const start = lines.findIndex((l) => l.startsWith('## '));
  if (start === -1) {
    add('REQ-PRC-080', `${FILE} holds no level-two entry; add the session's entry as a "## " heading ${FORMAT}`);
    return result();
  }
  const next = lines.findIndex((l, i) => i > start && l.startsWith('## '));
  const end = next === -1 ? lines.length : next;
  const checked: Array<{ bullet: Bullet; pr: number; sha?: string }> = [];
  for (const bullet of doneBullets(lines, start + 1, end)) {
    const ref = REF_RES.map((re) => re.exec(bullet.text)).find((m) => m !== null);
    if (!ref) continue;
    const pr = Number(ref[1]);
    const at = `${FILE} line ${bullet.line}: #${pr}`;
    const expected = `[#${pr}](${PULL}${pr}) (\`<sha>\`, <mission>): <overview>`;
    const form = new RegExp(`^\\[#${pr}\\]\\(${PULL_RE}${pr}\\)\\s*\\(`).exec(bullet.text);
    const close = form ? closeParen(bullet.text, form[0].length - 1) : -1;
    const paren = close === -1 ? '' : bullet.text.slice(form?.[0].length ?? 0, close - 1);
    const sha = SHA_RE.exec(paren)?.[1];
    if (close === -1 || (sha === undefined && !/squash\s+SHA\s+once\s+merged/.test(paren))) {
      add(
        'REQ-PRC-081',
        `${at} lacks its link or squash SHA in the D65ce-016 form; rewrite the bullet to start ${expected}, with a 7- to 64-digit lowercase squash SHA in backticks or "squash SHA once merged" in the parenthetical`,
      );
      continue;
    }
    if (bullet.nestedLine !== undefined)
      add('REQ-PRC-082', `${at} holds a nested bullet at line ${bullet.nestedLine}; fold it into a one- or two-sentence overview and link to the detail`);
    const count = countSentences(bullet.text.slice(close).replace(/^\s*:\s*/, ''));
    if (count > 2)
      add('REQ-PRC-082', `${at} has an overview of ${count} sentences; rewrite it in the D65ce-016 format, one or two sentences that link to the detail`);
    checked.push({ bullet, pr, sha });
  }
  const history = checked.length > 0 ? readHistory(root) : undefined;
  if (typeof history === 'string') notices.push(history);
  else if (history !== undefined) {
    for (const { bullet, pr, sha } of checked) {
      const merged = history.squash.get(pr);
      if (merged === undefined) continue;
      const write = merged.slice(0, 7);
      const at = `${FILE} line ${bullet.line}: #${pr}`;
      let problem: string | undefined;
      if (sha !== undefined) {
        if (!merged.startsWith(sha)) problem = `${at} gives \`${sha}\`, which is not a prefix of its squash commit; write \`${write}\` in the parenthetical`;
      } else if (history.stale(merged)) problem = `${at} still reads "squash SHA once merged" after a later change to ${FILE}; write \`${write}\` in its place`;
      if (problem === undefined) continue;
      // Only a change that edits docs/progress.md fails on it; any other run notes it for the next edit (RFC-0015 REQ-PRC-083).
      if (history.edits) add('REQ-PRC-083', problem);
      else notices.push(`REQ-PRC-083 notice (this change leaves ${FILE} alone, so the next change to it fixes this): ${problem}`);
    }
  }
  return result();
}

/** CLI entry point supporting --root <dir> and --help; exits 1 on findings, 2 on a usage error, 3 on an internal error. */
export function runCli(argv: readonly string[], io?: CliIo): number {
  const out = io?.stdout ?? ((text: string) => process.stdout.write(text));
  const err = io?.stderr ?? ((text: string) => process.stderr.write(text));
  const done = (fn: (s: string) => void, msg: string, code: number): number => {
    fn(msg);
    return code;
  };
  let root = REPO_ROOT;
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === '--help' || arg === '-h') return done(out, USAGE, 0);
    if (arg === '--root') {
      const next = argv[i + 1];
      if (!next || next.startsWith('-')) return done(err, 'progress: --root requires a directory path.\n  Action: Pass `--root <dir>` or run `--help`.\n', 2);
      root = path.resolve(next);
      i += 1;
    } else return done(err, `progress: unknown argument ${arg}.\n  Action: Remove ${arg} or run \`--help\` for usage.\n`, 2);
  }
  try {
    const res = checkProgress(root);
    for (const n of res.notices) err(`progress: notice: ${n}\n`);
    if (res.findings.length === 0) return done(out, `progress: OK (${FILE} newest entry checked)\n`, 0);
    for (const f of res.findings) err(`${f.req} ${f.path}: ${f.message}\n`);
    return 1;
  } catch (e) {
    return done(err, `progress: internal error: ${e instanceof Error ? e.message : String(e)}\n  Action: Check that ${FILE} is readable under ${root}.\n`, 3);
  }
}

if (process.argv[1] !== undefined && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) process.exitCode = runCli(process.argv.slice(2));
