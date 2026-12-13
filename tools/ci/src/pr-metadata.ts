// PR metadata & provenance gate (`ci:pr-metadata`, `ci:pr-title`, `ci:pr-provenance`):
// RFC-0015 REQ-PRC-001..004, RFC-0007 REQ-HRN-104, RFC-0008 REQ-BLD-052, REQ-BLD-055.

import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';

const REPO_ROOT = path.resolve(import.meta.dirname, '..', '..', '..');
const TITLE_RE = /^(feat|fix|docs|test|chore|build|ci|perf|refactor|revert|style)(\([A-Za-z0-9][A-Za-z0-9._/,-]*\))?!?: \S.*$/;
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const SESSION_TOKEN_CHARS_RE = /^[A-Za-z0-9._-]+$/;
const OPAQUE_SESSION_RE = /^[A-Za-z0-9._-]{16,}$/;
const TRAILER_RE = /^[A-Za-z0-9][A-Za-z0-9-]*:\s+\S/;
const HEADING_RE = /^(#{1,6})\s+(.+?)\s*#*$/;
const DEPENDS_LINE_RE = /^(?:\*\*)?Depends\s+on(?:\*\*)?\s*:(?:\*\*)?\s*(.*)$/i;
const SESSION_LINE_RE = /^(?:\*\*)?Agent-Session(?:\*\*)?\s*:(?:\*\*)?\s*(.*)$/i;
const NONE_RE = /^(?:[-*+]\s+)?(?:none|n\/a)\.?$/i;
const STR_FLAGS = ['root', 'event', 'base', 'title', 'body-file', 'author', 'range', 'bot-authors'] as const;

export type Finding = { req: string; defect: string; action: string };

/** Removes HTML comments iteratively via indexOf (CodeQL-safe). */
export function stripHtmlComments(text: string): string {
  let out = text;
  for (;;) {
    const open = out.indexOf('<!--');
    if (open === -1) return out;
    const close = out.indexOf('-->', open + 4);
    if (close === -1) return out.slice(0, open);
    out = `${out.slice(0, open)}${out.slice(close + 3)}`;
  }
}

/** True when `login` matches `.github/bot-authors.json` (never reads GITHUB_ACTOR). */
export function isAllowListedBot(root: string, login: string | undefined, botAuthorsPath?: string): boolean {
  if (!login?.trim()) return false;
  const target = login.trim().toLowerCase();
  const abs = botAuthorsPath !== undefined ? path.resolve(botAuthorsPath) : path.join(root, '.github', 'bot-authors.json');
  if (!fs.existsSync(abs)) return false;
  const parsed = JSON.parse(fs.readFileSync(abs, 'utf8')) as { bots?: unknown };
  if (typeof parsed !== 'object' || parsed === null || !Array.isArray(parsed.bots)) {
    throw new Error(`malformed bot allow-list in ${abs}: expected object with "bots" array`);
  }
  for (const b of parsed.bots) {
    if (typeof b === 'object' && b !== null && typeof (b as { login?: unknown }).login === 'string') {
      if ((b as { login: string }).login.trim().toLowerCase() === target) return true;
    }
  }
  return false;
}

/** Reads last-paragraph commit trailers in `range` (RFC-0007). */
export function readCommitProvenance(root: string, range: string): { hasAgentAttestation: boolean; commitSessions: Set<string> } {
  const r = spawnSync('git', ['-C', root, 'log', '--format=%B%x1e', range], { encoding: 'utf8', maxBuffer: 1 << 24 });
  if (r.status !== 0) throw new Error(`git log failed for range ${range}: ${(r.stderr ?? '').trim()}`);
  let hasAgentAttestation = false;
  const commitSessions = new Set<string>();
  for (const rawMsg of (r.stdout ?? '').split('\x1e')) {
    const norm = rawMsg.replace(/\r\n/g, '\n').trim();
    const paras = norm.split(/\n[ \t]*\n/).filter(Boolean);
    if (paras.length < 2) continue;
    const rawLines = (paras[paras.length - 1] ?? '').split('\n');
    const lines = rawLines.map((l) => l.trim()).filter(Boolean);
    if (lines.length === 0 || !lines.every((l) => TRAILER_RE.test(l))) continue;
    for (const line of lines) {
      const idx = line.indexOf(':');
      const key = line.slice(0, idx).trim().toLowerCase();
      const val = line.slice(idx + 1).trim();
      if (key === 'agent-attestation') hasAgentAttestation = true;
      if (key === 'agent-session' && val !== '') commitSessions.add(val);
    }
  }
  return { hasAgentAttestation, commitSessions };
}

const stripBullet = (line: string): string => line.trim().replace(/^[-*+]\s+/, '');

function parseBody(body: string): { depends: string[]; sessions: string[]; sections: Map<string, string[]> } {
  const depends: string[] = [];
  const sessions: string[] = [];
  const sections = new Map<string, string[]>();
  const wanted = new Set(['summary', 'test changes', 'review after', 'evidence']);
  let fence: { ch: string; len: number } | undefined;
  let cur: { key: string; level: number } | undefined;

  for (const raw of stripHtmlComments(body).replace(/\r\n/g, '\n').split('\n')) {
    const trimmed = raw.trim();
    const fm = /^(`{3,}|~{3,})/.exec(trimmed);
    if (fm !== null) {
      const mk = fm[1] ?? '';
      if (fence === undefined) fence = { ch: mk[0] ?? '`', len: mk.length };
      else if (mk[0] === fence.ch && mk.length >= fence.len) fence = undefined;
      if (cur !== undefined) sections.get(cur.key)?.push(raw);
      continue;
    }
    if (fence === undefined) {
      const hm = HEADING_RE.exec(trimmed);
      if (hm !== null) {
        const level = (hm[1] ?? '#').length;
        const title = (hm[2] ?? '').trim().toLowerCase();
        if (wanted.has(title)) {
          cur = { key: title, level };
          if (!sections.has(title)) sections.set(title, []);
          continue;
        }
        if (cur !== undefined && level <= cur.level) cur = undefined;
      } else {
        const cleaned = stripBullet(raw);
        const dm = DEPENDS_LINE_RE.exec(cleaned);
        if (dm !== null) depends.push((dm[1] ?? '').trim());
        const sm = SESSION_LINE_RE.exec(cleaned);
        if (sm !== null) sessions.push((sm[1] ?? '').trim());
      }
    }
    if (cur !== undefined) sections.get(cur.key)?.push(raw);
  }
  return { depends, sessions, sections };
}

const isSpace = (ch: string | undefined): boolean => ch === ' ' || ch === '\t';
const isDigit = (ch: string | undefined): boolean => ch !== undefined && ch >= '0' && ch <= '9';
const isNonZeroDigit = (ch: string | undefined): boolean => ch !== undefined && ch >= '1' && ch <= '9';

/** Validates a `Depends on:` value in O(n) linear time (RFC-0015 REQ-PRC-001, RFC-0007 REQ-HRN-104). */
function isValidDependsValue(val: string): boolean {
  if (/^none$/i.test(val)) return true;
  const n = val.length;
  let i = 0;
  let count = 0;
  while (i < n) {
    if (count > 0) {
      const sepStart = i;
      while (i < n && isSpace(val[i])) i += 1;
      if (i < n && val[i] === ',') {
        i += 1;
        while (i < n && isSpace(val[i])) i += 1;
      } else if (i === sepStart) {
        return false;
      }
      if (i >= n) return false;
    }
    if (val[i] !== '#') return false;
    i += 1;
    if (!isNonZeroDigit(val[i])) return false;
    while (i < n && isDigit(val[i])) i += 1;
    let j = i;
    while (j < n && isSpace(val[j])) j += 1;
    if (j < n && val[j] === '(') {
      const close = val.indexOf(')', j + 1);
      if (close === -1) return false;
      const note = val.slice(j + 1, close);
      if (note.includes('(') || note.includes('\r') || note.includes('\n') || note.trim().length === 0) return false;
      i = close + 1;
    }
    count += 1;
  }
  return count > 0;
}

function isValidParentheticalNote(text: string): boolean {
  if (!text.startsWith('(') || !text.endsWith(')')) return false;
  const inner = text.slice(1, -1);
  if (inner.includes('(') || inner.includes(')') || inner.includes('\r') || inner.includes('\n')) return false;
  return inner.trim().length > 0;
}

/** Validates an `Agent-Session:` value in O(n) linear time (RFC-0015 REQ-PRC-002, RFC-0007 REQ-HRN-104). */
function sessionDefect(val: string, commitSessions: Set<string>): string | undefined {
  if (!val) return 'empty Agent-Session: field';
  let sep = 0;
  while (sep < val.length && !/\s/.test(val[sep] ?? '')) sep += 1;
  const tok = val.slice(0, sep);
  const rest = val.slice(sep).trim();
  if (!SESSION_TOKEN_CHARS_RE.test(tok)) return `Agent-Session: "${val}" contains disallowed characters`;
  if (!UUID_RE.test(tok) && !OPAQUE_SESSION_RE.test(tok)) return `Agent-Session: "${tok}" is shorter than 16 characters`;
  if (rest.length > 0 && !isValidParentheticalNote(rest)) {
    return `Agent-Session: "${val}" has invalid trailing text (only an optional non-empty parenthetical note is allowed)`;
  }
  if (commitSessions.size > 0 && !commitSessions.has(tok)) return `Agent-Session: "${tok}" matches no commit Agent-Session trailer`;
  return undefined;
}

function checkProvenanceFields(
  depends: string[],
  sessions: string[],
  prov: { hasAgentAttestation: boolean; commitSessions: Set<string> },
  provenanceOnly: boolean,
  findings: Finding[],
): void {
  const depReq = provenanceOnly ? 'REQ-HRN-104' : 'REQ-PRC-001';
  const depAct = provenanceOnly
    ? 'Edit the pull request body to add or fix the Depends on: and full Agent-Session: lines.'
    : 'Record "Depends on: none" or properly formatted "#<number>" dependency entries (with optional parenthetical status notes such as "#55 (merged)") before merging.';
  if (depends.length === 0) findings.push({ req: depReq, defect: 'missing Depends on: field', action: depAct });
  for (const val of depends) {
    if (!val) findings.push({ req: depReq, defect: 'empty Depends on: field', action: depAct });
    else if (!isValidDependsValue(val)) findings.push({ req: depReq, defect: `malformed Depends on: value "${val}"`, action: depAct });
  }
  if (!prov.hasAgentAttestation) return;
  const sessReq = provenanceOnly ? 'REQ-HRN-104' : 'REQ-PRC-002';
  const sessAct = provenanceOnly
    ? 'Edit the pull request body to add or fix the Depends on: and full Agent-Session: lines.'
    : 'Record "Agent-Session: <full-session-id>" (standard UUID or ^[A-Za-z0-9._-]{16,}$ matching a commit Agent-Session trailer, with optional trailing parenthetical note) in the PR body.';
  if (sessions.length === 0) findings.push({ req: sessReq, defect: 'missing Agent-Session: field', action: sessAct });
  for (const val of sessions) {
    const defect = sessionDefect(val, prov.commitSessions);
    if (defect !== undefined) findings.push({ req: sessReq, defect, action: sessAct });
  }
}

function checkBodyRules(body: string, prov: { hasAgentAttestation: boolean; commitSessions: Set<string> }, provenanceOnly: boolean, findings: Finding[]): void {
  const { depends, sessions, sections } = parseBody(body);
  checkProvenanceFields(depends, sessions, prov, provenanceOnly, findings);
  if (provenanceOnly) return;
  const add = (req: string, defect: string, action: string): void => void findings.push({ req, defect, action });
  const specs: [string, string, boolean][] = [
    ['summary', 'Summary', false],
    ['test changes', 'Test changes', true],
    ['review after', 'Review after', true],
    ['evidence', 'Evidence', false],
  ];
  for (const [key, label, allowNone] of specs) {
    const act = allowNone
      ? `Populate "## ${label}" (or write "None") before merging.`
      : `Populate "## ${label}" with substantive text (not "None") before merging.`;
    const rawLines = sections.get(key);
    if (rawLines === undefined) {
      add('REQ-PRC-003', `missing required section "## ${label}"`, act);
      continue;
    }
    const trimmedLines = rawLines.map((l) => l.trim());
    const content = trimmedLines.filter(
      (l) => l !== '' && (key !== 'summary' || (!DEPENDS_LINE_RE.test(stripBullet(l)) && !SESSION_LINE_RE.test(stripBullet(l)))),
    );
    if (content.length === 0) add('REQ-PRC-003', `section "## ${label}" is empty`, act);
    else if (!allowNone && content.every((l) => NONE_RE.test(l))) add('REQ-PRC-003', `section "## ${label}" cannot be "None"`, act);
  }
}

const USAGE = `Usage: node tools/ci/src/pr-metadata.ts [options]
Options: --root <dir> --event <file> --base <branch> --title <title> --body-file <file>
         --author <login> --range <base..head> --bot-authors <file>
         --base-only | --title-only | --provenance-only | --help (-h)
Exit codes: 0 clean, 1 findings, 2 usage error, 3 internal error.
`;

function writeOut(stream: NodeJS.WriteStream, text: string, code: number): number {
  stream.write(text);
  return code;
}

const usageError = (msg: string): number => writeOut(process.stderr, `${msg}\n\n${USAGE}`, 2);

function main(args: string[]): number {
  let values: Record<string, string | boolean | undefined>;
  const options: Record<string, { type: 'string' | 'boolean'; short?: string }> = {
    'base-only': { type: 'boolean' },
    'title-only': { type: 'boolean' },
    'provenance-only': { type: 'boolean' },
    help: { type: 'boolean', short: 'h' },
  };
  for (const k of STR_FLAGS) options[k] = { type: 'string' };
  try {
    values = parseArgs({ args, strict: true, allowPositionals: false, options }).values;
  } catch (err) {
    return usageError(err instanceof Error ? err.message : String(err));
  }
  if (values.help === true) return writeOut(process.stdout, USAGE, 0);
  const str = (k: string): string | undefined => (typeof values[k] === 'string' ? (values[k] as string) : undefined);
  for (const k of STR_FLAGS) if (values[k] === '') return usageError(`--${k} requires a non-empty value`);
  const [baseOnly, titleOnly, provOnly] = [values['base-only'] === true, values['title-only'] === true, values['provenance-only'] === true];
  if (Number(baseOnly) + Number(titleOnly) + Number(provOnly) > 1) return usageError('--base-only, --title-only, and --provenance-only are mutually exclusive');
  const range = str('range');
  if (range?.startsWith('-')) return usageError('--range must not start with "-"');
  const res = (k: string): string | undefined => (str(k) !== undefined ? path.resolve(str(k) ?? '') : undefined);
  const [root, eventPath, bodyFile, botAuthors] = [res('root') ?? REPO_ROOT, res('event'), res('body-file'), res('bot-authors')];
  const fileChecks: [string, string | undefined][] = [
    ['--event', eventPath],
    ['--body-file', bodyFile],
    ['--bot-authors', botAuthors],
  ];
  for (const [f, p] of fileChecks) if (p !== undefined && !fs.existsSync(p)) return usageError(`${f} file does not exist: ${p}`);

  let [base, title, author, body] = [str('base'), str('title'), str('author'), undefined as string | undefined];
  const evPath = eventPath ?? process.env.GITHUB_EVENT_PATH;
  if (evPath && fs.existsSync(evPath)) {
    const pr = (JSON.parse(fs.readFileSync(evPath, 'utf8')) as { pull_request?: Record<string, unknown> }).pull_request;
    const baseRef = (pr?.base as { ref?: unknown } | undefined)?.ref;
    const userLogin = (pr?.user as { login?: unknown } | undefined)?.login;
    if (base === undefined && typeof baseRef === 'string') base = baseRef;
    if (title === undefined && typeof pr?.title === 'string') title = pr.title;
    if (pr !== undefined) body = typeof pr.body === 'string' ? pr.body : '';
    if (author === undefined && typeof userLogin === 'string') author = userLogin;
  }
  if (bodyFile !== undefined) body = fs.readFileSync(bodyFile, 'utf8');

  const findings: Finding[] = [];
  if (baseOnly || (!titleOnly && !provOnly && base !== undefined)) {
    if (base === undefined) return usageError('missing base branch: pass --base or --event');
    if (base !== 'main') {
      const act = 'Retarget the pull request to "main" and list any prerequisite pull request under "Depends on:".';
      findings.push({ req: 'REQ-PRC-004', defect: `pull request targets base branch "${base}" instead of "main"`, action: act });
    }
  }
  if (titleOnly || (!baseOnly && !provOnly && title !== undefined)) {
    if (title === undefined) return usageError('missing PR title: pass --title or --event');
    if (title.includes('\n') || title.includes('\r') || !TITLE_RE.test(title)) {
      const act = 'Update the PR title to a Conventional Commits subject (e.g. "feat(ci): add check").';
      findings.push({ req: 'REQ-BLD-052', defect: `pull request title "${title}" is not a Conventional Commits subject`, action: act });
    }
  }
  if (!baseOnly && !titleOnly && !isAllowListedBot(root, author, botAuthors)) {
    if (body === undefined) return usageError('missing PR body: pass --body-file or --event');
    const prov = range !== undefined ? readCommitProvenance(root, range) : { hasAgentAttestation: true, commitSessions: new Set<string>() };
    checkBodyRules(body, prov, provOnly, findings);
  }
  if (findings.length === 0) return writeOut(process.stdout, 'ci:pr-metadata: clean\n', 0);
  return writeOut(process.stderr, `${findings.map((f) => `${f.req}: ${f.defect}. Action: ${f.action}`).join('\n')}\n`, 1);
}

if (process.argv[1] !== undefined && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    process.exitCode = main(process.argv.slice(2));
  } catch (err) {
    process.stderr.write(`ci:pr-metadata: internal error: ${err instanceof Error ? err.message : String(err)}\n`);
    process.exitCode = 3;
  }
}
