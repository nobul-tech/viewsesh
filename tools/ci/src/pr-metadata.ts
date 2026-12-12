// PR metadata & provenance gate (`ci:pr-metadata`, `ci:pr-title`, `ci:pr-provenance`):
// RFC-0015 REQ-PRC-001..004, RFC-0007 REQ-HRN-104, RFC-0008 REQ-BLD-052, REQ-BLD-055.

import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';

const REPO_ROOT = path.resolve(import.meta.dirname, '..', '..', '..');
const TITLE_RE = /^(feat|fix|docs|test|chore|build|ci|perf|refactor|revert|style)(\([A-Za-z0-9][A-Za-z0-9._/,-]*\))?!?: \S.*$/;
const SESSION_RE = /^[A-Za-z0-9._-]{8,}$/;
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const PROVENANCE_ID_RE = /^[A-Za-z0-9._-]{16,}$/;
const DEPENDS_ITEM_RE = /^#[1-9]\d*\s*\((merged|open|draft)\)$/i;
const PROVENANCE_DEPENDS_RE = /^#[1-9]\d*(?:\s*\([^)\r\n]+\))?(?:(?:\s*,\s*|\s+)#[1-9]\d*(?:\s*\([^)\r\n]+\))?)*$/;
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

function checkProvenanceRules(body: string, prov: { hasAgentAttestation: boolean; commitSessions: Set<string> }, findings: Finding[]): void {
  const add = (defect: string): void =>
    void findings.push({ req: 'REQ-HRN-104', defect, action: 'Edit the pull request body to add or fix the Depends on: and full Agent-Session: lines.' });
  const { depends, sessions } = parseBody(body);
  if (depends.length === 0) add('missing Depends on: line');
  for (const val of depends) {
    if (!val) add('empty Depends on: line');
    else if (!/^none$/i.test(val) && !PROVENANCE_DEPENDS_RE.test(val)) add(`malformed Depends on: value "${val}"`);
  }
  if (!prov.hasAgentAttestation) return;
  if (sessions.length === 0) add('missing Agent-Session: line');
  for (const val of sessions) {
    if (!val) {
      add('empty Agent-Session: line');
      continue;
    }
    const m = /^(\S+)(?:\s+(\([^)\r\n]+\)))?$/.exec(val);
    const tok = m?.[1];
    if (tok === undefined || (!UUID_RE.test(tok) && !PROVENANCE_ID_RE.test(tok))) {
      add(`Agent-Session: "${val}" must start with a UUID or >=16-char opaque session ID (with optional parenthetical note)`);
    } else if (prov.commitSessions.size > 0 && !prov.commitSessions.has(tok)) {
      add(`Agent-Session: "${tok}" matches no commit Agent-Session trailer`);
    }
  }
}

function checkBodyRules(body: string, prov: { hasAgentAttestation: boolean; commitSessions: Set<string> }, provenanceOnly: boolean, findings: Finding[]): void {
  if (provenanceOnly) {
    checkProvenanceRules(body, prov, findings);
    return;
  }
  const add = (req: string, defect: string, action: string): void => void findings.push({ req, defect, action });
  const { depends, sessions, sections } = parseBody(body);
  const depAct = 'Record "Depends on: none" or comma-separated "#<number> (merged|open|draft)" entries before merging.';
  if (depends.length === 0) add('REQ-PRC-001', 'missing Depends on: field', depAct);
  for (const val of depends) {
    if (!val) add('REQ-PRC-001', 'empty Depends on: field', depAct);
    else if (!/^none$/i.test(val) && val.split(',').some((p) => !DEPENDS_ITEM_RE.test(p.trim()))) {
      add('REQ-PRC-001', `malformed Depends on: value "${val}"`, depAct);
    }
  }
  if (prov.hasAgentAttestation) {
    const sessAct = 'Record "Agent-Session: <full-session-id>" (^[A-Za-z0-9._-]{8,}$ matching a commit trailer) in the PR body.';
    if (sessions.length === 0) add('REQ-PRC-002', 'missing Agent-Session: field', sessAct);
    for (const val of sessions) {
      if (!val) add('REQ-PRC-002', 'empty Agent-Session: field', sessAct);
      else if (val.length < 8) add('REQ-PRC-002', `Agent-Session: "${val}" is shorter than 8 characters`, sessAct);
      else if (!SESSION_RE.test(val)) add('REQ-PRC-002', `Agent-Session: "${val}" has disallowed characters or prose`, sessAct);
      else if (prov.commitSessions.size > 0 && !prov.commitSessions.has(val)) {
        add('REQ-PRC-002', `Agent-Session: "${val}" matches no commit Agent-Session trailer`, sessAct);
      }
    }
  }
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
