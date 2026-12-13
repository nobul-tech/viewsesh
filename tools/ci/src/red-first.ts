// `npm run ci:red-first`: checks that every added requirement-named test fails
// by AssertionError at its first PR commit and passes at HEAD, or is listed
// under "Test changes" with a reason (RFC-0008 REQ-BLD-043, REQ-BLD-128; D40ff-008, D717a-016).

import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { parseArgs } from 'node:util';

const USAGE = `Usage: node tools/ci/src/red-first.ts --base <ref> [options]
  --base <ref>  base ref (required) | --head <ref>  head ref (default: HEAD) | --repo <dir>  repo dir (default: cwd)
  --pr-body-file <path>  PR body markdown | --event-file <path>  GitHub event JSON (pull_request.body)
  --summary-file <path>  summary output (else GITHUB_STEP_SUMMARY) | --comment-file <path>  PR comment output
  -h, --help  print this help | Exit codes: 0 pass, 1 violation, 2 usage, 3 git/internal error
`;

type Outcome = 'pass' | 'assertion-fail' | 'other-fail' | 'skipped' | 'missing';
type Exemption = 'none' | 'missing-reason' | 'with-reason';
type AddedTest = { id: string; name: string; file: string; firstCommit: string };
type Row = { test: AddedTest; red: string; green: string; status: 'pass' | 'exempt' | 'fail'; violation?: string };
type PrEvent = {
  repository?: { full_name?: unknown };
  pull_request?: {
    number?: unknown;
    body?: unknown;
    head?: { repo?: { full_name?: unknown; fork?: unknown } | null };
    base?: { repo?: { full_name?: unknown } | null };
  };
};

const OPTIONS = {
  base: { type: 'string' },
  head: { type: 'string' },
  repo: { type: 'string' },
  'pr-body-file': { type: 'string' },
  'event-file': { type: 'string' },
  'summary-file': { type: 'string' },
  'comment-file': { type: 'string' },
  help: { type: 'boolean', short: 'h' },
} as const;

const TEST_FILE_RE = /\.test\.[cm]?[jt]sx?$/i;
const CALL_RE = /\b(?:test|it)(?:\.(?:only|skip|todo))?\s*\(/g;
const PLACEHOLDER_RE = /^(?:none|n\/a|na|tbd|todo|-+)$/i;
const PUNCT = ' \t`\'"()[]:;,./—–-';

const REGEX_KW = new Set(['return', 'throw', 'case', 'in', 'of', 'typeof', 'void', 'delete', 'await', 'yield', 'else']);

function maskNonCode(src: string): string {
  const out: string[] = [];
  const tmpl: number[] = [];
  let [prev, ident, i] = ['', '', 0];
  const blank = (n: number): void => {
    for (let k = 0; k < n && i < src.length; k += 1, i += 1) out.push(src[i] === '\n' ? '\n' : ' ');
  };
  const scanTmpl = (): void => {
    while (i < src.length && src[i] !== '`') {
      if (src[i] === '\\') blank(2);
      else if (src[i] === '$' && src[i + 1] === '{') {
        out.push('$', '{');
        i += 2;
        tmpl.push(0);
        prev = '{';
        return;
      } else blank(1);
    }
    if (i < src.length) out.push(src[i++]);
    prev = '`';
  };
  while (i < src.length) {
    const [ch, nx] = [src[i], src[i + 1] ?? ''];
    if (ch === '/' && nx === '/') while (i < src.length && src[i] !== '\n') blank(1);
    else if (ch === '/' && nx === '*') {
      blank(2);
      while (i < src.length && !(src[i] === '*' && src[i + 1] === '/')) blank(1);
      blank(2);
    } else if (ch === "'" || ch === '"') {
      out.push(src[i++]);
      while (i < src.length && src[i] !== ch) blank(src[i] === '\\' ? 2 : 1);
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
        blank(src[i] === '\\' ? 2 : 1);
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

function git(repo: string, args: string[], env: NodeJS.ProcessEnv, allowFail = false): string {
  const r = spawnSync('git', ['-C', repo, ...args], { env, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 });
  if (r.error === undefined && r.status === 0) return r.stdout;
  if (allowFail) return '';
  throw new Error(`git ${args.join(' ')}: ${r.error?.message ?? ((r.stderr ?? '').trim() || `exit ${r.status ?? r.signal}`)}`);
}

function stripHtmlComments(text: string): string {
  let out = '';
  for (let i = 0; i < text.length; ) {
    const start = text.indexOf('<!--', i);
    if (start === -1) return out + text.slice(i);
    out += text.slice(i, start);
    const end = text.indexOf('-->', start + 4);
    if (end === -1) return out;
    i = end + 3;
  }
  return out;
}

function testChangesLines(body: string): string[] {
  const out: string[] = [];
  let sectionLevel = 0;
  for (const raw of stripHtmlComments(body).split(/\r?\n/)) {
    const line = raw.trim();
    const hm = /^(#{1,6})\s+(.*)$/.exec(line);
    if (hm !== null) {
      const level = (hm[1] ?? '#').length;
      const title = (hm[2] ?? '').trim();
      if (/^test changes:?$/i.test(title)) {
        sectionLevel = level;
        continue;
      }
      if (sectionLevel > 0 && level <= sectionLevel) break;
      continue;
    }
    if (sectionLevel > 0 && line.length > 0) out.push(line);
  }
  return out;
}

function checkExemption(section: string[], item: AddedTest): Exemption {
  let best: Exemption = 'none';
  for (const raw of section) {
    const line = raw.replace(/^(?:[-*+]|\d+[.)])\s+/, '').trim();
    if (!line.includes(item.id) && !line.includes(item.name) && !line.includes(item.file)) continue;
    const stripped = line.replaceAll(item.name, '').replaceAll(item.id, '').replaceAll(item.file, '');
    let [a, b] = [0, stripped.length];
    while (a < b && PUNCT.includes(stripped[a])) a++;
    while (b > a && PUNCT.includes(stripped[b - 1])) b--;
    const rest = stripped.slice(a, b);
    if (rest.length >= 5 && !PLACEHOLDER_RE.test(rest)) return 'with-reason';
    best = 'missing-reason';
  }
  return best;
}

function extractReqTests(source: string): Array<{ id: string; name: string }> {
  const clean = maskNonCode(source);
  const found = new Map<string, string>();
  for (const m of clean.matchAll(CALL_RE)) {
    const start = m.index ?? 0;
    if (start > 0 && clean[start - 1] === '.') continue;
    let pos = start + m[0].length;
    while (pos < source.length && /\s/.test(source[pos])) pos += 1;
    const q = source[pos];
    if (q !== "'" && q !== '"' && q !== '`') continue;
    let end = pos + 1;
    while (end < source.length && source[end] !== q && source[end] !== '\n') end += source[end] === '\\' ? 2 : 1;
    if (end >= source.length || source[end] !== q) continue;
    const raw = source.slice(pos + 1, end);
    if (q === '`' && raw.includes('${')) continue;
    const name = raw.replace(/\\(.)/g, '$1');
    const id = /^REQ-[A-Z]+-\d+/.exec(name)?.[0];
    if (id !== undefined && !found.has(name)) found.set(name, id);
  }
  return [...found].map(([name, id]) => ({ id, name }));
}

export function parseTapTitle(raw: string): { title: string; skipped: boolean } {
  let out = '';
  for (let i = 0; i < raw.length; i += 1) {
    if (raw[i] === '\\' && i + 1 < raw.length && (raw[i + 1] === '#' || raw[i + 1] === '\\')) {
      out += raw[i + 1];
      i += 1;
    } else if (raw[i] === '#' && /^#\s*(?:SKIP|TODO)\b/i.test(raw.slice(i))) {
      return { title: out.trim(), skipped: true };
    } else {
      out += raw[i];
    }
  }
  return { title: out.trim(), skipped: false };
}

function parseTap(output: string): Map<string, Outcome> {
  const results = new Map<string, Outcome>();
  const lines = output.split(/\r?\n/);
  for (let i = 0; i < lines.length; i++) {
    const m = /^( *)(ok|not ok) \d+ - (.+)$/.exec(lines[i]);
    if (m === null) continue;
    const [, indent, kind, raw] = m;
    const { title, skipped } = parseTapTitle(raw);
    let assertion = false;
    if (lines[i + 1] === `${indent}  ---`) {
      const pfx = `${indent}  `;
      for (i += 2; i < lines.length && lines[i] !== `${pfx}...`; i++) {
        if (lines[i] === `${pfx}code: 'ERR_ASSERTION'` || lines[i] === `${pfx}name: 'AssertionError'`) assertion = true;
      }
    }
    results.set(title, skipped ? 'skipped' : kind === 'ok' ? 'pass' : assertion ? 'assertion-fail' : 'other-fail');
  }
  return results;
}

function runAtCommit(repo: string, sha: string, files: string[], tempRoot: string, env: NodeJS.ProcessEnv): Map<string, Map<string, Outcome>> {
  const wtDir = path.join(tempRoot, `wt-${sha.slice(0, 12)}`);
  git(repo, ['worktree', 'add', '--detach', wtDir, sha], env);
  const [srcMods, dstMods] = [path.join(repo, 'node_modules'), path.join(wtDir, 'node_modules')];
  const linked = fs.existsSync(srcMods) && !fs.existsSync(dstMods);
  try {
    if (linked) fs.symlinkSync(srcMods, dstMods, process.platform === 'win32' ? 'junction' : 'dir');
    const results = new Map<string, Map<string, Outcome>>();
    for (const rel of files) {
      const abs = path.join(wtDir, ...rel.split('/'));
      const r = spawnSync(process.execPath, ['--test', '--test-reporter=tap', abs], { cwd: wtDir, env, encoding: 'utf8', timeout: 60_000 });
      results.set(rel, r.error !== undefined ? new Map() : parseTap(r.stdout ?? ''));
    }
    return results;
  } finally {
    if (linked && fs.lstatSync(dstMods, { throwIfNoEntry: false })?.isSymbolicLink()) fs.unlinkSync(dstMods);
    git(repo, ['worktree', 'remove', '--force', wtDir], env, true);
  }
}

function findAddedTests(repo: string, baseSha: string, headSha: string, commits: string[], env: NodeJS.ProcessEnv): AddedTest[] {
  const namesAt = (rev: string, rel: string) => extractReqTests(git(repo, ['show', `${rev}:${rel}`], env, true));
  const rawDiff = git(repo, ['diff', '--name-only', '--diff-filter=ACMR', baseSha, headSha], env);
  const files = rawDiff.split(/\r?\n/).filter((f) => f.length > 0 && TEST_FILE_RE.test(f));
  const tests: AddedTest[] = [];
  for (const file of files) {
    const baseSet = new Set(namesAt(baseSha, file).map((t) => t.name));
    const headList = namesAt(headSha, file).filter((t) => !baseSet.has(t.name));
    if (headList.length === 0) continue;
    const cache = new Map<string, Set<string>>();
    for (const item of headList) {
      const firstCommit =
        commits.find((sha) => {
          const set = cache.get(sha) ?? new Set(namesAt(sha, file).map((t) => t.name));
          cache.set(sha, set);
          return set.has(item.name);
        }) ?? headSha;
      tests.push({ ...item, file, firstCommit });
    }
  }
  return tests;
}

function evaluateRow(item: AddedTest, first: Outcome, atHead: Outcome, headSha: string, exemption: Exemption): Row {
  const isRed = first === 'assertion-fail';
  const isGreen = atHead === 'pass';
  if (isRed && isGreen) return { test: item, red: item.firstCommit, green: headSha, status: 'pass' };
  if (exemption === 'with-reason' && isGreen) return { test: item, red: 'exempt', green: headSha, status: 'exempt' };
  const why = !isGreen
    ? `failed at HEAD commit ${headSha} (outcome: ${atHead})`
    : first === 'pass'
      ? `passed at first commit ${item.firstCommit} (never failed by an assertion)`
      : `failed at first commit ${item.firstCommit} by a compile, import, or runner error instead of an assertion (outcome: ${first})`;
  const note = exemption === 'missing-reason' ? '; listed under "Test changes" without a substantive reason' : '';
  const fix = `Remediation: commit "${item.name}" failing by AssertionError before the fix so it passes at HEAD, or list "${item.id}: <reason>" under "## Test changes" in the PR body.`;
  const violation = `${item.name} (${item.file}): ${why}${note}.\n  ${fix}`;
  return { test: item, red: isRed ? item.firstCommit : 'none', green: isGreen ? headSha : 'none', status: 'fail', violation };
}

function writeOut(file: string, text: string, append: boolean): void {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  (append ? fs.appendFileSync : fs.writeFileSync)(file, text, 'utf8');
}

async function postPrCommentIfWritable(ev: PrEvent | undefined, md: string, env: NodeJS.ProcessEnv): Promise<void> {
  const token = (env.GH_TOKEN ?? env.GITHUB_TOKEN ?? '').trim();
  if (token === '' || ev?.pull_request === undefined) return;
  const prNumber = typeof ev.pull_request.number === 'number' ? ev.pull_request.number : undefined;
  const repoFullName =
    typeof ev.repository?.full_name === 'string' && ev.repository.full_name.trim() !== ''
      ? ev.repository.full_name.trim()
      : (env.GITHUB_REPOSITORY ?? '').trim();
  if (prNumber === undefined || repoFullName === '') return;

  const headRepo = ev.pull_request.head?.repo;
  const headFull = typeof headRepo?.full_name === 'string' ? headRepo.full_name.trim() : '';
  const baseFull = typeof ev.pull_request.base?.repo?.full_name === 'string' ? ev.pull_request.base.repo.full_name.trim() : repoFullName;
  const isFork = headRepo === null || headRepo === undefined || headRepo.fork === true || headFull === '' || headFull !== baseFull;
  if (isFork) {
    process.stdout.write('red-first: omitting PR comment for fork pull request (REQ-SEC-160)\n');
    return;
  }

  const apiBase = (env.GITHUB_API_URL ?? 'https://api.github.com').trim().replace(/\/+$/, '');
  const url = `${apiBase}/repos/${repoFullName}/issues/${prNumber}/comments`;
  try {
    const res = await fetch(url, {
      method: 'POST',
      headers: {
        authorization: `Bearer ${token}`,
        accept: 'application/vnd.github+json',
        'content-type': 'application/json',
        'user-agent': 'viewsesh-red-first',
        'x-github-api-version': '2022-11-28',
      },
      body: JSON.stringify({ body: md }),
    });
    if (!res.ok) {
      process.stderr.write(
        `red-first: warning: failed to post PR comment (API status ${res.status}); job summary preserved (REQ-BLD-128). Action: check pull-requests: write permission or GitHub API status.\n`,
      );
    }
  } catch (e) {
    process.stderr.write(
      `red-first: warning: failed to post PR comment (API status network error: ${(e as Error).message}); job summary preserved (REQ-BLD-128). Action: check network or GitHub API availability.\n`,
    );
  }
}

function usageErr(msg: string): number {
  process.stderr.write(`red-first: ${msg}\n\n${USAGE}`);
  return 2;
}

export async function main(argv: string[], cwd: string = process.cwd(), env: NodeJS.ProcessEnv = process.env): Promise<number> {
  const opts = { args: argv, options: OPTIONS, allowPositionals: false, strict: true } as const;
  let v: ReturnType<typeof parseArgs<typeof opts>>['values'];
  try {
    v = parseArgs(opts).values;
  } catch (e) {
    return usageErr((e as Error).message);
  }
  if (v.help === true) {
    process.stdout.write(USAGE);
    return 0;
  }
  if (!v.base) return usageErr('missing required option --base');
  const repo = path.resolve(cwd, v.repo ?? '.');
  if (!fs.existsSync(repo) || !fs.statSync(repo).isDirectory()) return usageErr(`--repo ${repo} is not a directory`);
  if (v['pr-body-file'] !== undefined && v['event-file'] !== undefined) {
    return usageErr('--pr-body-file and --event-file are mutually exclusive');
  }
  let body = '';
  let ev: PrEvent | undefined;
  try {
    if (v['pr-body-file'] !== undefined) body = fs.readFileSync(path.resolve(cwd, v['pr-body-file']), 'utf8');
    else if (v['event-file'] !== undefined) {
      ev = JSON.parse(fs.readFileSync(path.resolve(cwd, v['event-file']), 'utf8')) as PrEvent;
      body = typeof ev.pull_request?.body === 'string' ? ev.pull_request.body : '';
    } else if (env.GITHUB_EVENT_PATH && fs.existsSync(env.GITHUB_EVENT_PATH)) {
      ev = JSON.parse(fs.readFileSync(env.GITHUB_EVENT_PATH, 'utf8')) as PrEvent;
      body = typeof ev.pull_request?.body === 'string' ? ev.pull_request.body : '';
    }
  } catch (e) {
    return usageErr(`failed to read PR body: ${(e as Error).message}`);
  }
  const childEnv = Object.fromEntries(Object.entries(env).filter(([k]) => !k.startsWith('GIT_') && k !== 'NODE_TEST_CONTEXT'));
  const baseSha = git(repo, ['rev-parse', '--verify', `${v.base}^{commit}`], childEnv).trim();
  const headSha = git(repo, ['rev-parse', '--verify', `${v.head ?? 'HEAD'}^{commit}`], childEnv).trim();
  const mergeBase = git(repo, ['merge-base', baseSha, headSha], childEnv).trim();
  const revOut = git(repo, ['rev-list', '--reverse', '--first-parent', `${mergeBase}..${headSha}`], childEnv);
  const commits = revOut.split(/\r?\n/).filter(Boolean);
  const added = commits.length === 0 ? [] : findAddedTests(repo, mergeBase, headSha, commits, childEnv);
  const byCommit = new Map<string, Set<string>>();
  for (const { file, firstCommit } of added) {
    byCommit.set(firstCommit, (byCommit.get(firstCommit) ?? new Set<string>()).add(file));
    byCommit.set(headSha, (byCommit.get(headSha) ?? new Set<string>()).add(file));
  }
  const outcomes = new Map<string, Map<string, Map<string, Outcome>>>();
  const tempRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'viewsesh-red-first-'));
  try {
    for (const [sha, files] of byCommit) outcomes.set(sha, runAtCommit(repo, sha, [...files], tempRoot, childEnv));
  } finally {
    fs.rmSync(tempRoot, { recursive: true, force: true, maxRetries: 5 });
  }
  const section = testChangesLines(body);
  const getOutcome = (sha: string, item: AddedTest) => outcomes.get(sha)?.get(item.file)?.get(item.name) ?? 'missing';
  const rows = added.map((item) => evaluateRow(item, getOutcome(item.firstCommit, item), getOutcome(headSha, item), headSha, checkExemption(section, item)));
  const md =
    '<!-- viewsesh-red-first -->\n## Red-first check (REQ-BLD-043, REQ-BLD-128)\n\n' +
    (rows.length === 0
      ? `No new requirement tests added in \`${mergeBase}..${headSha}\`.\n`
      : `| Test | File | Red commit | Green commit | Status |\n|------|------|------------|--------------|--------|\n${rows.map((r) => `| ${r.test.name.replaceAll('|', '\\|')} | \`${r.test.file}\` | \`${r.red}\` | \`${r.green}\` | ${r.status} |`).join('\n')}\n`);
  if (v['summary-file'] !== undefined) writeOut(path.resolve(cwd, v['summary-file']), md, false);
  else if (env.GITHUB_STEP_SUMMARY) writeOut(env.GITHUB_STEP_SUMMARY, md, true);
  if (v['comment-file'] !== undefined) writeOut(path.resolve(cwd, v['comment-file']), md, false);
  await postPrCommentIfWritable(ev, md, env);
  for (const r of rows) {
    process.stdout.write(`red-first: ${r.status.toUpperCase()} ${r.test.name} (red=${r.red}, green=${r.green})\n`);
    if (r.violation !== undefined) process.stderr.write(`red-first: ${r.violation}\n`);
  }
  if (rows.length === 0) process.stdout.write(`red-first: no new requirement tests in ${mergeBase}..${headSha}\n`);
  return rows.some((r) => r.violation !== undefined) ? 1 : 0;
}

if (import.meta.main) {
  main(process.argv.slice(2))
    .then((code) => {
      process.exitCode = code;
    })
    .catch((e: unknown) => {
      process.stderr.write(
        `red-first: ${(e as Error).message}\nRemediation: verify git refs (--base/--head), repository state, and file permissions, then re-run the job.\n`,
      );
      process.exitCode = 3;
    });
}
