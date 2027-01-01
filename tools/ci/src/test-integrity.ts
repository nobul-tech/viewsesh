// `npm run ci:test-integrity`: RFC-0008 REQ-BLD-045 (passing test edits/removals),
// REQ-BLD-046 (assertion-count drops), REQ-BLD-047 (added .only/.skip/todo).
// The PR body is read through the shared parser in pr-body.ts (RFC-0016 REQ-DLV-010, 012); a listed file path or
// full test name counts only with a reason of at least five characters that is no placeholder (RFC-0016 REQ-DLV-002).
// A change that reached the branch only through a merge of the base branch is the base branch's (#264): it is skipped,
// and each skipped item is reported once on stdout with its reason and action (RFC-0005 REQ-HRN-071).
// A test file renamed to another test file is followed across the rename (#548): each revision is read under the path
// the file had there, items are reported once under the newest path, and "## Test changes" may list any of its paths.
// A different file that held the rename's target path earlier on the branch is followed through its own renames and
// compared on its own, as removed.
// Exit codes: 0 clean/help, 1 violations, 2 usage error, 3 git/internal error.

import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { parseArgs } from 'node:util';
import { BODY_FILE_OPTIONS, bodyFileFromArgs, declarationsByName, entryReason, isReason, parsePrBody, testChangesEntries } from './pr-body.ts';
import { parseTapTitle } from './red-first.ts';

const USAGE =
  'Usage: node tools/ci/src/test-integrity.ts --base <ref> [--head <ref>] [--repo <dir>] [--body-file <path> | --pr-body-file <path>] [--event-file <path>] [-h|--help]\n' +
  '--body-file and --pr-body-file have the same meaning; together they must name the same file.\n' +
  'Exit codes: 0 clean/help, 1 violations, 2 usage error, 3 git/internal error.\n';
const NO_TEST_CHANGES_RE = /^(?:none|n\/a|no test changes?)$/i;

const TEST_FILE_RE = /(?:^|\/)[^/]+\.(?:test|spec)\.[cm]?[jt]sx?$/i;
const ASSERT_RE = /\b(?:assert(?:\.[A-Za-z_$][\w$]*)?|expect)\s*\(/g;
const SKIP_RE =
  /\b(?:test|it|describe|suite)\s*\.\s*(?:only|skip|todo)\s*\(|\b(?:t|ctx|context)\s*\.\s*(?:skip|todo)\s*\(|\b(?:only|skip|todo)\s*:\s*(?:true|['"`])/g;
const REGEX_KW = new Set(['return', 'throw', 'case', 'in', 'of', 'typeof', 'void', 'delete', 'await', 'yield', 'else']);

const cleanEnv = (): Record<string, string | undefined> =>
  Object.fromEntries(Object.entries(process.env).filter(([k]) => !k.startsWith('GIT_') && k !== 'NODE_TEST_CONTEXT'));

function git(cwd: string, args: string[], mustPass = true): { status: number | null; stdout: string } {
  const r = spawnSync('git', args, { cwd, env: cleanEnv(), encoding: 'utf8' });
  if (mustPass && (r.error !== undefined || r.status !== 0)) throw new Error(`git ${args.join(' ')} failed: ${r.error?.message ?? (r.stderr ?? '').trim()}`);
  return { status: r.status, stdout: r.stdout ?? '' };
}

const gitLines = (cwd: string, args: string[]): string[] => git(cwd, args).stdout.split(/\r?\n/).filter(Boolean);

type Changes = { paths: string[]; renames: Map<string, string>; renamedFrom: Map<string, string> };

/**
 * The paths changed from `fromRev` to `toRev`, with renames as new path -> old path and old path -> new path.
 * Rename detection is requested explicitly (`-M`, git's default 50 % similarity) so user git config cannot turn it off.
 */
function changesBetween(cwd: string, fromRev: string, toRev: string): Changes {
  const out = git(cwd, ['diff', '-z', '--name-status', '--no-ext-diff', '--no-textconv', '-M', fromRev, toRev, '--']).stdout;
  const fields = out.split('\0');
  const changes: Changes = { paths: [], renames: new Map(), renamedFrom: new Map() };
  for (let i = 0; i < fields.length; ) {
    const status = fields[i++];
    if (status === '') continue;
    if (status.startsWith('R') || status.startsWith('C')) {
      const [from, to] = [fields[i++], fields[i++]];
      changes.paths.push(from, to);
      if (status.startsWith('R')) {
        changes.renames.set(to, from);
        changes.renamedFrom.set(from, to);
      }
    } else changes.paths.push(fields[i++]);
  }
  return changes;
}

/** REQ-DLV-010: the exact `## Test changes` section, trimmed; empty when absent or when it only says none, n/a or no test changes. */
export function extractTestChanges(body: string): string {
  const declared = (parsePrBody(body).sections.get('Test changes') ?? []).join('\n').trim();
  let text = declared;
  if (text.startsWith('-') || text.startsWith('*')) text = text.slice(1).trim();
  if (text.endsWith('.')) text = text.slice(0, -1).trim();
  return NO_TEST_CHANGES_RE.test(text) ? '' : declared;
}

/** Blanks comments, regexes and string/template text to spaces while keeping 1-to-1 indices and quotes. */
function stripNonCode(src: string): string {
  const out: string[] = [];
  const tmpl: number[] = [];
  let [prev, ident, i] = ['', '', 0];
  const skip = (n: number): void => {
    for (let k = 0; k < n && i < src.length; k += 1, i += 1) out.push(src[i] === '\n' ? '\n' : ' ');
  };
  const scanTmpl = (): void => {
    while (i < src.length && src[i] !== '`') {
      if (src[i] === '\\') skip(2);
      else if (src[i] === '$' && src[i + 1] === '{') {
        out.push('$', '{');
        i += 2;
        tmpl.push(0);
        prev = '{';
        return;
      } else skip(1);
    }
    if (i < src.length) out.push(src[i++]);
    prev = '`';
  };
  while (i < src.length) {
    const ch = src[i];
    const nx = src[i + 1] ?? '';
    if (ch === '/' && nx === '/') while (i < src.length && src[i] !== '\n') skip(1);
    else if (ch === '/' && nx === '*') {
      skip(2);
      while (i < src.length && !(src[i] === '*' && src[i + 1] === '/')) skip(1);
      skip(2);
    } else if (ch === "'" || ch === '"') {
      out.push(src[i++]);
      while (i < src.length && src[i] !== ch) skip(src[i] === '\\' ? 2 : 1);
      if (i < src.length) out.push(src[i++]);
      [prev, ident] = [ch, ''];
    } else if (ch === '`') {
      out.push(src[i++]);
      ident = '';
      scanTmpl();
    } else if (ch === '/' && (prev === '' || '([=,;:!&|?{}~^+-*%<>'.includes(prev) || REGEX_KW.has(ident))) {
      out.push(src[i++]);
      for (let cls = false; i < src.length && (cls || src[i] !== '/') && src[i] !== '\n'; ) {
        cls = src[i] === '\\' ? cls : src[i] === '[' ? true : src[i] === ']' ? false : cls;
        skip(src[i] === '\\' ? 2 : 1);
      }
      if (i < src.length && src[i] === '/') out.push(src[i++]);
      [prev, ident] = ['/', ''];
    } else if (tmpl.length > 0 && ch === '}' && tmpl[tmpl.length - 1] === 0) {
      tmpl.pop();
      out.push(src[i++]);
      scanTmpl();
    } else {
      if (tmpl.length > 0 && (ch === '{' || ch === '}')) tmpl[tmpl.length - 1] += ch === '{' ? 1 : -1;
      out.push(ch);
      if (/[A-Za-z0-9_$]/.test(ch)) {
        ident = /[A-Za-z0-9_$]/.test(src[i - 1] ?? '') ? ident + ch : ch;
        prev = ch;
      } else if (!/\s/.test(ch)) [prev, ident] = [ch, ''];
      i += 1;
    }
  }
  return out.join('');
}

function extractTestBlocks(src: string, clean: string): Map<string, string> {
  const blocks = new Map<string, string>();
  for (const m of clean.matchAll(/\b(?:test|it)(?:\s*\.\s*(?:only|skip|todo))?\s*\(/g)) {
    const start = m.index ?? 0;
    if (start > 0 && clean[start - 1] === '.') continue;
    let pos = start + m[0].length;
    while (pos < src.length && /\s/.test(src[pos])) pos += 1;
    const q = src[pos];
    if (q !== "'" && q !== '"' && q !== '`') continue;
    let litEnd = pos + 1;
    while (litEnd < src.length && src[litEnd] !== q) litEnd += src[litEnd] === '\\' ? 2 : 1;
    const rawLit = litEnd < src.length ? src.slice(pos, litEnd + 1) : '';
    if (rawLit.length < 2 || (q === '`' && rawLit.includes('${'))) continue;
    let depth = 1;
    let end = start + m[0].length;
    for (; end < clean.length && depth > 0; end += 1) depth += clean[end] === '(' ? 1 : clean[end] === ')' ? -1 : 0;
    if (depth === 0) blocks.set(rawLit.slice(1, -1).replace(/\\(.)/g, '$1'), src.slice(start, end).replace(/\r\n/g, '\n'));
  }
  return blocks;
}

/** REQ-DLV-002: the `## Test changes` entries that may declare a flagged item; none when the section only says none or n/a. */
function declaredEntries(body: string): string[] {
  return extractTestChanges(body) === '' ? [] : testChangesEntries(parsePrBody(body));
}

type Snap = { blocks: Map<string, string>; asserts: number; skips: RegExpMatchArray[] } | null;

function runIntegrity(repo: string, base: string, headRef: string, entries: readonly string[]): { violations: string[]; skipped: string[] } {
  const none = { violations: [], skipped: [] };
  const baseSha = git(repo, ['rev-parse', '--verify', `${base}^{commit}`]).stdout.trim();
  const headSha = git(repo, ['rev-parse', '--verify', `${headRef}^{commit}`]).stdout.trim();
  const mergeBase = git(repo, ['merge-base', baseSha, headSha]).stdout.trim();
  const commits = gitLines(repo, ['rev-list', '--reverse', '--first-parent', `${mergeBase}..${headSha}`]);
  if (commits.length === 0) return none;
  const timeline = [mergeBase, ...commits];
  // Each commit's changes against its first parent, as `git log --first-parent` shows them, with renames found.
  const steps = commits.map((c) => changesBetween(repo, `${c}^1`, c));
  const touched = new Set<string>();
  for (const step of steps) {
    for (const p of step.paths) if (TEST_FILE_RE.test(p)) touched.add(p);
    // A test file renamed to a test file continues under its new path, unless a later commit touches the old path again.
    for (const [to, from] of step.renames) if (TEST_FILE_RE.test(to) && TEST_FILE_RE.test(from)) touched.delete(from);
  }
  if (touched.size === 0) return none;
  const resolveCache = new Map<string, Map<string, string>>();
  /** The path at `toRev` of the file at `rel` in `fromRev`, following a rename between the two. */
  const pathAt = (rel: string, fromRev: string, toRev: string): string => {
    if (fromRev === toRev) return rel;
    const key = `${fromRev}..${toRev}`;
    const renames = resolveCache.get(key) ?? changesBetween(repo, fromRev, toRev).renamedFrom;
    resolveCache.set(key, renames);
    return renames.get(rel) ?? rel;
  };
  /**
   * The file's path at each timeline revision up to index `top`, walking renames back from `rel`, its path there;
   * null after `top`.
   */
  const lineage = (rel: string, top: number = steps.length): (string | null)[] => {
    const paths: (string | null)[] = timeline.map(() => null);
    let cur = rel;
    for (let k = top - 1; k >= 0; k -= 1) {
      paths[k + 1] = cur;
      const from = steps[k].renames.get(cur);
      if (from !== undefined && TEST_FILE_RE.test(from)) cur = from;
    }
    paths[0] = pathAt(cur, `${commits[0]}^1`, mergeBase);
    return paths;
  };
  // Each file to compare, reported under `rel`, with its path at each timeline revision (null where it is absent).
  const subjects: { rel: string; paths: (string | null)[] }[] = [...touched].sort().map((rel) => ({ rel, paths: lineage(rel) }));
  // A rename onto a path that held a different file earlier on the timeline replaces that file: compare the earlier
  // occupant, followed back through its own renames, up to the rename, against a head where it no longer exists.
  // Revisions where the moved file already had the occupant's path belong to the moved file.
  steps.forEach((step, k) => {
    for (const [to, from] of step.renames) {
      if (!TEST_FILE_RE.test(to) || !TEST_FILE_RE.test(from)) continue;
      const moved = subjects.find((s) => s.paths[k + 1] === to)?.paths;
      const paths = lineage(to, k).map((p, i) => (p !== null && moved?.[i] === p ? null : p));
      if (paths.some((p) => p !== null)) subjects.push({ rel: to, paths });
    }
  });

  const snapCache = new Map<string, Snap>();
  const snapAt = (rev: string, rel: string): Snap => {
    const key = `${rev}:${rel}`;
    if (snapCache.has(key)) return snapCache.get(key) ?? null;
    const r = git(repo, ['show', key], false);
    const clean = r.status === 0 ? stripNonCode(r.stdout) : '';
    const snap: Snap =
      r.status === 0
        ? { blocks: extractTestBlocks(r.stdout, clean), asserts: [...clean.matchAll(ASSERT_RE)].length, skips: [...clean.matchAll(SKIP_RE)] }
        : null;
    snapCache.set(key, snap);
    return snap;
  };
  // base(S): where commit S left the base branch. Without merge commits it is the merge base for every S.
  const baseCache = new Map<string, string>([[mergeBase, mergeBase]]);
  const baseOf = (rev: string): string => {
    const hit = baseCache.get(rev) ?? git(repo, ['merge-base', baseSha, rev]).stdout.trim();
    baseCache.set(rev, hit);
    return hit;
  };

  let wtDir: string | undefined;
  let wtRev: string | undefined;
  let nmLinked = false;
  const tapCache = new Map<string, Set<string>>();
  const passingAt = (rev: string, rel: string): Set<string> => {
    const hit = tapCache.get(`${rev}:${rel}`);
    if (hit !== undefined) return hit;
    if (wtDir === undefined) {
      wtDir = fs.mkdtempSync(path.join(os.tmpdir(), 'viewsesh-ti-wt-'));
      git(repo, ['worktree', 'add', '--detach', '--force', wtDir, rev]);
      const [srcNm, dstNm] = [path.join(repo, 'node_modules'), path.join(wtDir, 'node_modules')];
      if (fs.existsSync(srcNm) && !fs.existsSync(dstNm)) {
        fs.symlinkSync(srcNm, dstNm, 'junction');
        nmLinked = true;
      }
    } else if (wtRev !== rev) git(wtDir, ['checkout', '--detach', '--force', rev]);
    wtRev = rev;
    const args = ['--test', '--test-reporter=tap', path.join(wtDir, ...rel.split('/'))];
    const r = spawnSync(process.execPath, args, { cwd: wtDir, env: cleanEnv(), encoding: 'utf8' });
    const passed = new Set<string>();
    for (const line of (r.stdout ?? '').split(/\r?\n/)) {
      const m = /^\s*ok \d+ - (.+)$/.exec(line);
      if (m === null) continue;
      const { title, skipped } = parseTapTitle(m[1]);
      if (!skipped) passed.add(title);
    }
    tapCache.set(`${rev}:${rel}`, passed);
    return passed;
  };

  const flagged = new Map<string, { message: string; names: string[] }>();
  const flagKey = (req: string, file: string, testName?: string): string => `${req}:${file}:${testName ?? ''}`;
  // Every path the file had on the branch, so a `## Test changes` entry may name the old or the new path.
  let filePaths: string[] = [];
  const add = (req: string, file: string, msg: string, testName?: string): void => {
    const key = flagKey(req, file, testName);
    if (flagged.has(key)) return;
    const files = [file, ...filePaths.filter((p) => p !== file)];
    const names = testName ? [testName, ...files] : files;
    flagged.set(key, { message: `ci:test-integrity: ${req} ${file}: ${msg}`, names });
  };
  // Items left to the base branch, keyed like `flagged`; the first commit in walk order words the line.
  const skips = new Map<string, string>();
  const skip = (req: string, file: string, msg: string, testName?: string): void => {
    const key = flagKey(req, file, testName);
    if (!skips.has(key)) skips.set(key, `ci:test-integrity: skipped ${req} ${file}: ${msg}`);
  };
  const MERGED = 'only through a merge of the base branch';

  try {
    for (const { rel, paths } of subjects) {
      filePaths = [...new Set(paths.filter((p) => p !== null))];
      const snaps = timeline.map((rev, i) => {
        const at = paths[i];
        return at === null ? null : snapAt(rev, at);
      });
      const [baseSnap, headSnap] = [snaps[0], snaps[snaps.length - 1]];
      if (headSnap !== null) {
        let blockSkipAdded = false;
        for (const [name, body] of headSnap.blocks) {
          const headSkips = [...stripNonCode(body).matchAll(SKIP_RE)];
          const baseSkips = [...stripNonCode(baseSnap?.blocks.get(name) ?? '').matchAll(SKIP_RE)];
          if (headSkips.length > baseSkips.length) {
            blockSkipAdded = true;
            add('REQ-BLD-047', rel, `added skip/only/todo in "${name}" (${headSkips.map((m) => m[0].replace(/\s+/g, '')).join(', ')})`, name);
          }
        }
        if (!blockSkipAdded && headSnap.skips.length > (baseSnap?.skips.length ?? 0))
          add('REQ-BLD-047', rel, `added skip/only/todo (${headSnap.skips.map((m) => m[0].replace(/\s+/g, '')).join(', ')})`);
      }
      if (baseSnap !== null && headSnap !== null && headSnap.asserts < baseSnap.asserts)
        add('REQ-BLD-046', rel, `assertion count dropped from ${baseSnap.asserts} at base (${mergeBase.slice(0, 7)}) to ${headSnap.asserts}`);
      for (let i = 0; i < snaps.length - 1; i += 1) {
        const [snap, at] = [snaps[i], paths[i]];
        if (snap === null || at === null) continue;
        const rev = timeline[i];
        const differing = [...snap.blocks.entries()].filter(([n, b]) => headSnap?.blocks.get(n) !== b);
        const rawDrop = headSnap !== null && headSnap.asserts < snap.asserts;
        if (differing.length === 0 && !rawDrop) continue;
        // The branch made a change only if the commit differs from where it left the base branch, or the head differs
        // from the merge base. A missing file or test counts as a value: no block, zero assertions.
        const fork = baseOf(rev);
        const forkSnap = snapAt(fork, pathAt(at, rev, fork));
        const changed: string[] = [];
        for (const [n, b] of differing) {
          if (forkSnap?.blocks.get(n) === b && headSnap?.blocks.get(n) === baseSnap?.blocks.get(n))
            skip(
              'REQ-BLD-045',
              rel,
              `test "${n}" changed between ${rev.slice(0, 7)} and the head ${MERGED}, so the change is the base branch's, not this pull request's. Action: none; if this pull request changed the test, list it under "## Test changes".`,
              n,
            );
          else if (!flagged.has(flagKey('REQ-BLD-045', rel, n))) changed.push(n);
        }
        const lowered = rawDrop && headSnap.asserts - (baseSnap?.asserts ?? 0) < snap.asserts - (forkSnap?.asserts ?? 0);
        if (rawDrop && !lowered)
          skip(
            'REQ-BLD-046',
            rel,
            `assertion count dropped from ${snap.asserts} at ${rev.slice(0, 7)} to ${headSnap.asserts} ${MERGED}, so the drop is the base branch's, not this pull request's. Action: none; if this pull request lowered it, list it under "## Test changes".`,
          );
        const drop = lowered && !flagged.has(flagKey('REQ-BLD-046', rel));
        if (changed.length === 0 && !drop) continue;
        const passed = passingAt(rev, at);
        for (const name of changed) {
          if (!passed.has(name)) continue;
          const act = headSnap === null || !headSnap.blocks.has(name) ? 'removed' : 'modified';
          add('REQ-BLD-045', rel, `passing test "${name}" (passed at ${rev.slice(0, 7)}) was ${act}`, name);
        }
        if (drop && passed.size > 0)
          add('REQ-BLD-046', rel, `assertion count dropped from ${snap.asserts} (passed at ${rev.slice(0, 7)}) to ${headSnap.asserts}`);
      }
    }
  } finally {
    if (wtDir !== undefined) {
      const dstNm = path.join(wtDir, 'node_modules');
      if (nmLinked && fs.lstatSync(dstNm, { throwIfNoEntry: false })?.isSymbolicLink()) fs.unlinkSync(dstNm);
      git(repo, ['worktree', 'remove', '--force', wtDir], false);
      fs.rmSync(wtDir, { recursive: true, force: true, maxRetries: 5 });
    }
  }
  const violations: string[] = [];
  const declarations = declarationsByName(
    entries,
    [...flagged.values()].flatMap(({ names }) => names),
  );
  for (const { message, names } of flagged.values()) {
    if (names.some((name) => declarations.get(name)?.some((entry) => isReason(entryReason(entry, names))))) continue;
    const unreasoned = names.find((name) => declarations.has(name));
    const missing =
      unreasoned === undefined
        ? ''
        : `; ${unreasoned}: listed under "## Test changes" without a reason of at least five characters (REQ-DLV-002). Action: write "- ${unreasoned}: <reason>" under "## Test changes"`;
    violations.push(message + missing);
  }
  // An item the gate flagged is the pull request's own change, so it gets no skip line.
  const skipped = [...skips.entries()].filter(([key]) => !flagged.has(key)).map(([, line]) => line);
  return { violations, skipped };
}

const OPTIONS = {
  base: { type: 'string' },
  head: { type: 'string' },
  repo: { type: 'string' },
  ...BODY_FILE_OPTIONS,
  'event-file': { type: 'string' },
  help: { type: 'boolean', short: 'h' },
} as const;

export function main(argv: string[], cwd: string = process.cwd()): number {
  const err2 = (msg: string): number => {
    process.stderr.write(`ci:test-integrity: ${msg}\n\n${USAGE}`);
    return 2;
  };
  let values: ReturnType<typeof parseArgs<{ options: typeof OPTIONS; allowPositionals: false; strict: true }>>['values'];
  let prBody = '';
  try {
    values = parseArgs({ args: argv, options: OPTIONS, allowPositionals: false, strict: true }).values;
    if (values.help === true) {
      process.stdout.write(USAGE);
      return 0;
    }
    const bodyFile = bodyFileFromArgs(values);
    if (bodyFile !== undefined && values['event-file'] !== undefined) {
      return err2('--body-file (or --pr-body-file) and --event-file are mutually exclusive');
    }
    if (bodyFile !== undefined) prBody = fs.readFileSync(path.resolve(cwd, bodyFile), 'utf8');
    else if (values['event-file'] !== undefined) {
      const ev = JSON.parse(fs.readFileSync(path.resolve(cwd, values['event-file']), 'utf8')) as { pull_request?: { body?: unknown } };
      if (typeof ev.pull_request?.body === 'string') prBody = ev.pull_request.body;
    }
  } catch (e) {
    return err2((e as Error).message);
  }
  const base = values.base?.trim() ?? '';
  const repo = path.resolve(cwd, values.repo ?? '.');
  if (base.length === 0) return err2('--base <ref> is required');
  if (!fs.existsSync(repo) || !fs.statSync(repo).isDirectory()) return err2(`--repo ${repo} is not a directory`);
  try {
    const { violations, skipped } = runIntegrity(repo, base, values.head ?? 'HEAD', declaredEntries(prBody));
    if (skipped.length > 0) process.stdout.write(`${skipped.join('\n')}\n`);
    if (violations.length === 0) return 0;
    const fix = 'Remediation: revert the change, or list each intentional change and reason on its own line under "## Test changes" in the PR body.';
    process.stderr.write(`${violations.join('\n')}\n${fix}\n`);
    return 1;
  } catch (e) {
    process.stderr.write(`ci:test-integrity: ${(e as Error).message}\nRemediation: verify git refs (--base/--head) and repository state, then re-run.\n`);
    return 3;
  }
}

if (import.meta.main) process.exitCode = main(process.argv.slice(2));
