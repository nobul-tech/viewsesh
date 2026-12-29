// PR metadata & provenance gate (`ci:pr-metadata`, `ci:pr-title`, `ci:pr-provenance`):
// RFC-0015 REQ-PRC-001..004, RFC-0007 REQ-HRN-104, RFC-0008 REQ-BLD-052, REQ-BLD-055,
// RFC-0016 REQ-DLV-008..012, REQ-DLV-065, RFC-0040 REQ-GOV-090..092.
// The PR body is read through the shared parser in pr-body.ts.

import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';
import {
  isAllowListedBotAtRef,
  isGovernanceOrBotListPath,
  listRawDiffEntries,
  parseGitRange,
  resolveRangeEndpoints,
  runGovernanceDiff,
  sanitizeText,
} from './governance-diff.ts';
import { aiAssistanceFields, BODY_FILE_OPTIONS, bodyFileFromArgs, type ParsedPrBody, parsePrBody, type SectionName, sectionContentDefects } from './pr-body.ts';

const REPO_ROOT = path.resolve(import.meta.dirname, '..', '..', '..');
const TITLE_RE = /^(feat|fix|docs|test|chore|build|ci|perf|refactor|revert|style)(\([A-Za-z0-9][A-Za-z0-9._/,-]*\))?!?: \S.*$/;
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const SESSION_TOKEN_CHARS_RE = /^[A-Za-z0-9._-]+$/;
const OPAQUE_SESSION_RE = /^[A-Za-z0-9._-]{16,}$/;
const TRAILER_RE = /^[A-Za-z0-9][A-Za-z0-9-]*:\s+\S/;
const STR_FLAGS = ['root', 'event', 'base', 'title', 'author', 'range', 'bot-authors'] as const;
const NONE_ALLOWED: ReadonlySet<SectionName> = new Set<SectionName>(['Test changes', 'Review after']);
const DLV_008_SECTIONS: ReadonlySet<SectionName> = new Set<SectionName>(['Requirements', 'Tests', 'AI assistance']);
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

function sanitizeDiag(value: string): string {
  const cleaned = stripControlAndBidi(value).trim();
  if (PATH_OR_EMAIL_RE.test(value) || PATH_OR_EMAIL_RE.test(cleaned)) return '[redacted per REQ-HRN-024]';
  return cleaned;
}

export type CommitProvenance = {
  hasAgentAttestation: boolean;
  commitSessions: Set<string>;
  commitHarnesses: Set<string>;
  commitModels: Set<string>;
};

export type Finding = { req: string; defect: string; action: string };

/** True when `login` matches `.github/bot-authors.json` (never reads GITHUB_ACTOR). */
export function isAllowListedBot(root: string, login: string | undefined, botAuthorsPath?: string): boolean {
  if (!login?.trim()) return false;
  const target = login.trim().toLowerCase();
  const abs = botAuthorsPath !== undefined ? path.resolve(botAuthorsPath) : path.join(root, '.github', 'bot-authors.json');
  if (!fs.existsSync(abs)) return false;
  const rel = path.relative(path.resolve(root), abs);
  const sourceLabel = rel !== '' && !rel.startsWith('..') && !path.isAbsolute(rel) ? rel.replaceAll('\\', '/') : '<external bot-authors file>';
  let parsed: unknown;
  try {
    parsed = JSON.parse(fs.readFileSync(abs, 'utf8'));
  } catch {
    throw new Error(`malformed bot allow-list in ${sourceLabel}: invalid JSON syntax. Action: repair the bot allow-list JSON and re-run npm run pr:preflight.`);
  }
  if (typeof parsed !== 'object' || parsed === null || !Array.isArray((parsed as { bots?: unknown }).bots)) {
    throw new Error(
      `malformed bot allow-list in ${sourceLabel}: expected object with "bots" array. Action: restore the "bots" array in the bot allow-list and re-run npm run pr:preflight.`,
    );
  }
  for (const b of (parsed as { bots: unknown[] }).bots) {
    if (typeof b === 'object' && b !== null && typeof (b as { login?: unknown }).login === 'string') {
      if ((b as { login: string }).login.trim().toLowerCase() === target) return true;
    }
  }
  return false;
}

/** Reads last-paragraph commit trailers in `range` (RFC-0007, RFC-0016 REQ-DLV-009). */
export function readCommitProvenance(root: string, range: string): CommitProvenance {
  const env = Object.fromEntries(Object.entries(process.env).filter(([k]) => !/^GIT_/i.test(k)));
  const r = spawnSync('git', ['-C', root, 'log', '--format=%B%x1e', range], { encoding: 'utf8', env, maxBuffer: 1 << 24, shell: false });
  if (r.status !== 0) throw new Error(`git log failed for range ${range}: ${(r.stderr ?? '').trim()}`);
  let hasAgentAttestation = false;
  const commitSessions = new Set<string>();
  const commitHarnesses = new Set<string>();
  const commitModels = new Set<string>();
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
      if (key === 'agent-attestation') {
        hasAgentAttestation = true;
        for (const seg of val.split(';')) {
          const eq = seg.indexOf('=');
          if (eq === -1) continue;
          const k = seg.slice(0, eq).trim();
          const v = seg.slice(eq + 1).trim();
          if (k === 'harness' && v !== '') commitHarnesses.add(v);
          if (k === 'model' && v !== '') commitModels.add(v);
        }
      }
      if (key === 'agent-session' && val !== '') commitSessions.add(val);
    }
  }
  return { hasAgentAttestation, commitSessions, commitHarnesses, commitModels };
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

/** REQ-PRC-003 / REQ-DLV-008 findings for the parsed body's section defects (REQ-DLV-002, REQ-DLV-008, REQ-DLV-011 messages). */
function sectionFindingsOf(parsed: ParsedPrBody): Finding[] {
  return sectionContentDefects(parsed).map(({ section, defect }) => {
    if (DLV_008_SECTIONS.has(section)) {
      return {
        req: 'REQ-DLV-008',
        defect,
        action: `Repair "## ${section}" in the pull request body and re-run npm run pr:preflight.`,
      };
    }
    return {
      req: 'REQ-PRC-003',
      defect,
      action: NONE_ALLOWED.has(section)
        ? `Populate "## ${section}" (or write "None") before merging.`
        : `Populate "## ${section}" with substantive text (not "None") before merging.`,
    };
  });
}

/** REQ-PRC-003 / REQ-DLV-008: section findings of a PR body, read through pr-body.ts. */
export function sectionFindings(body: string): Finding[] {
  return sectionFindingsOf(parsePrBody(body));
}

function harnessTokenMatches(tokenLower: string, commitHarnessLower: string): boolean {
  if (tokenLower === commitHarnessLower) return true;
  if (!tokenLower.includes('/')) {
    const slashIdx = commitHarnessLower.indexOf('/');
    const base = slashIdx === -1 ? commitHarnessLower : commitHarnessLower.slice(0, slashIdx);
    return tokenLower === base;
  }
  return false;
}

function checkAiAssistanceCrossCheck(parsed: ParsedPrBody, prov: CommitProvenance, hasRange: boolean, findings: Finding[]): void {
  const ai = aiAssistanceFields(parsed);
  if (ai.kind === 'none') {
    if (prov.hasAgentAttestation) {
      findings.push({
        req: 'REQ-DLV-008',
        defect: 'section "## AI assistance" cannot be "None" on a pull request with Agent-Attestation commit trailers',
        action: 'Record structured Harness:, Model:, and Scope: lines under "## AI assistance" and re-run npm run pr:preflight.',
      });
    }
    return;
  }
  if (!hasRange || !prov.hasAgentAttestation || ai.kind !== 'structured' || ai.defects.length > 0) return;

  const commitHarnesses = [...prov.commitHarnesses];
  const commitModels = [...prov.commitModels];

  if (commitHarnesses.length > 0) {
    const bodyLower = ai.harnesses.map((h) => h.toLowerCase());
    const commitLower = commitHarnesses.map((h) => h.toLowerCase());
    const allCommitsCovered = commitLower.every((c) => bodyLower.some((t) => harnessTokenMatches(t, c)));
    const allBodyMatched = bodyLower.every((t) => commitLower.some((c) => harnessTokenMatches(t, c)));
    if (!allCommitsCovered || !allBodyMatched) {
      findings.push({
        req: 'REQ-DLV-009',
        defect: `## AI assistance Harness: (${ai.harnesses.map(sanitizeDiag).join(', ')}) does not match commit Agent-Attestation harness values (${commitHarnesses.map(sanitizeDiag).join(', ')})`,
        action: 'Update "## AI assistance" Harness: (or amend inaccurate commit trailers) and re-run npm run pr:preflight.',
      });
    }
  }

  if (commitModels.length > 0) {
    const bodySet = new Set(ai.models.map((m) => m.toLowerCase()));
    const commitSet = new Set(commitModels.map((m) => m.toLowerCase()));
    const equal = bodySet.size === commitSet.size && [...commitSet].every((m) => bodySet.has(m));
    if (!equal) {
      findings.push({
        req: 'REQ-DLV-009',
        defect: `## AI assistance Model: (${ai.models.map(sanitizeDiag).join(', ')}) does not match commit Agent-Attestation model values (${commitModels.map(sanitizeDiag).join(', ')})`,
        action: 'Update "## AI assistance" Model: (or amend inaccurate commit trailers) and re-run npm run pr:preflight.',
      });
    }
  }
}

function checkBodyRules(body: string, prov: CommitProvenance, provenanceOnly: boolean, hasRange: boolean, findings: Finding[]): void {
  const parsed = parsePrBody(body);
  checkProvenanceFields(parsed.depends, parsed.sessions, prov, provenanceOnly, findings);
  if (provenanceOnly) return;
  findings.push(...sectionFindingsOf(parsed));
  checkAiAssistanceCrossCheck(parsed, prov, hasRange, findings);
}

const USAGE = `Usage: node tools/ci/src/pr-metadata.ts [options]
Options: --root <dir> --event <file> --base <branch> --title <title>
         --body-file <file> | --pr-body-file <file> (same meaning; pass one)
         --author <login> --range <base..head> --bot-authors <file>
         --base-only | --title-only | --provenance-only | --help (-h)
Exit codes: 0 clean, 1 findings, 2 usage error, 3 internal error.
`;

function writeOut(stream: NodeJS.WriteStream, text: string, code: number): number {
  stream.write(text);
  return code;
}

const usageError = (msg: string): number => writeOut(process.stderr, `${sanitizeText(msg)}\n\n${USAGE}`, 2);

function main(args: string[]): number {
  let values: Record<string, string | boolean | undefined>;
  const options: Record<string, { type: 'string' | 'boolean'; short?: string }> = {
    'base-only': { type: 'boolean' },
    'title-only': { type: 'boolean' },
    'provenance-only': { type: 'boolean' },
    help: { type: 'boolean', short: 'h' },
    ...BODY_FILE_OPTIONS,
  };
  for (const k of STR_FLAGS) options[k] = { type: 'string' };
  let bodyFileArg: string | undefined;
  try {
    values = parseArgs({ args, strict: true, allowPositionals: false, options }).values;
    bodyFileArg = bodyFileFromArgs(values);
  } catch (err) {
    return usageError(err instanceof Error ? err.message : String(err));
  }
  if (values.help === true) return writeOut(process.stdout, USAGE, 0);
  const str = (k: string): string | undefined => (typeof values[k] === 'string' ? (values[k] as string) : undefined);
  for (const k of [...STR_FLAGS, ...Object.keys(BODY_FILE_OPTIONS)]) if (values[k] === '') return usageError(`--${k} requires a non-empty value`);
  const bodyFlag = values['body-file'] !== undefined ? '--body-file' : '--pr-body-file';
  const [baseOnly, titleOnly, provOnly] = [values['base-only'] === true, values['title-only'] === true, values['provenance-only'] === true];
  if (Number(baseOnly) + Number(titleOnly) + Number(provOnly) > 1) return usageError('--base-only, --title-only, and --provenance-only are mutually exclusive');
  const range = str('range');
  if (range !== undefined && parseGitRange(range) === null) {
    return usageError('--range must be <base>..<head> or <base>...<head> with valid non-option git refs');
  }
  const res = (k: string): string | undefined => (str(k) !== undefined ? path.resolve(str(k) ?? '') : undefined);
  const [root, eventPath, botAuthors] = [res('root') ?? REPO_ROOT, res('event'), res('bot-authors')];
  const bodyFile = bodyFileArg !== undefined ? path.resolve(bodyFileArg) : undefined;
  const fileChecks: [string, string | undefined][] = [
    ['--event', eventPath],
    [bodyFlag, bodyFile],
    ['--bot-authors', botAuthors],
  ];
  for (const [f, p] of fileChecks) if (p !== undefined && !fs.existsSync(p)) return usageError(`${f} file does not exist: ${p}`);

  let [base, title, author, body] = [str('base'), str('title'), str('author'), undefined as string | undefined];
  let draft = false;
  const evPath = eventPath ?? process.env.GITHUB_EVENT_PATH;
  if (evPath && fs.existsSync(evPath)) {
    const pr = (JSON.parse(fs.readFileSync(evPath, 'utf8')) as { pull_request?: Record<string, unknown> }).pull_request;
    const baseRef = (pr?.base as { ref?: unknown } | undefined)?.ref;
    const userLogin = (pr?.user as { login?: unknown } | undefined)?.login;
    if (base === undefined && typeof baseRef === 'string') base = baseRef;
    if (title === undefined && typeof pr?.title === 'string') title = pr.title;
    if (pr !== undefined) body = typeof pr.body === 'string' ? pr.body : '';
    if (author === undefined && typeof userLogin === 'string') author = userLogin;
    if (typeof pr?.draft === 'boolean') draft = pr.draft;
  }
  if (bodyFile !== undefined) body = fs.readFileSync(bodyFile, 'utf8');

  const findings: Finding[] = [];
  const auditLines: string[] = [];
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
  if (!baseOnly && !titleOnly) {
    let resolvedRange: { baseSha: string; headSha: string; mergeBase: string } | undefined;
    let touchedGovOrBot = false;
    if (range !== undefined) {
      const resolved = resolveRangeEndpoints(root, range);
      if (!resolved.ok) {
        if (resolved.exitCode === 2) return usageError(resolved.message);
        return writeOut(process.stderr, `ci:pr-metadata: internal error: ${sanitizeText(resolved.message)}\n`, 3);
      }
      resolvedRange = resolved;
      const diffEntries = listRawDiffEntries(root, resolved.mergeBase, resolved.headSha);
      touchedGovOrBot = diffEntries.some((entry) => isGovernanceOrBotListPath(entry.path));
    }

    const allowListedBot =
      resolvedRange !== undefined ? isAllowListedBotAtRef(root, author, resolvedRange.mergeBase, botAuthors) : isAllowListedBot(root, author, botAuthors);
    const exemptBot = allowListedBot && !touchedGovOrBot;

    if (!exemptBot) {
      if (body === undefined) return usageError('missing PR body: pass --body-file (or --pr-body-file) or --event');
      const prov: CommitProvenance =
        resolvedRange !== undefined
          ? readCommitProvenance(root, `${resolvedRange.mergeBase}..${resolvedRange.headSha}`)
          : { hasAgentAttestation: true, commitSessions: new Set<string>(), commitHarnesses: new Set<string>(), commitModels: new Set<string>() };
      checkBodyRules(body, prov, provOnly, range !== undefined, findings);

      if (!provOnly && range !== undefined) {
        const govRes = runGovernanceDiff({ root, range, prBody: body, prAuthorLogin: author, botAuthorsPath: botAuthors, draft });
        if (govRes.exitCode === 2) return usageError(sanitizeText(govRes.stderr.trim()) || 'invalid governance-diff arguments');
        if (govRes.exitCode === 3) return writeOut(process.stderr, `ci:pr-metadata: internal error: ${sanitizeText(govRes.stderr.trim())}\n`, 3);
        for (const f of govRes.findings) {
          findings.push({
            req: sanitizeText(f.req),
            defect: `${sanitizeText(f.file)}: ${sanitizeText(f.defect)}`,
            action: sanitizeText(f.action),
          });
        }
        for (const notice of govRes.auditNotices) {
          auditLines.push(`ci:pr-metadata: audit notice (${sanitizeText(notice.req)}, ${sanitizeText(notice.file)}): ${sanitizeText(notice.message)}`);
        }
      }
    }
  }
  if (findings.length === 0) {
    const outText = auditLines.length > 0 ? `${auditLines.join('\n')}\nci:pr-metadata: clean\n` : 'ci:pr-metadata: clean\n';
    return writeOut(process.stdout, outText, 0);
  }
  return writeOut(
    process.stderr,
    `${findings.map((f) => `${sanitizeText(f.req)}: ${sanitizeText(f.defect)}. Action: ${sanitizeText(f.action)}`).join('\n')}\n`,
    1,
  );
}

if (import.meta.main || (process.argv[1] !== undefined && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url))) {
  try {
    process.exitCode = main(process.argv.slice(2));
  } catch (err) {
    process.stderr.write(`ci:pr-metadata: internal error: ${sanitizeText(err instanceof Error ? err.message : String(err))}\n`);
    process.exitCode = 3;
  }
}
