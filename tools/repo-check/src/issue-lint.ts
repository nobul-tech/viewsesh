// Shared zero-yaml offline GitHub issue linter
// (RFC-0041 REQ-ISS-003 to REQ-ISS-011, REQ-ISS-013; D2ffd-005, D2ffd-006, D1062-005).
//
// Loads REF-0041-02 (public web-form definitions) and REF-0041-05 (issueLintSchema)
// directly from docs/engineering/rfcs/0041-github-issue-governance-reference.md in
// plain Node (zero yaml dependency, zero cross-workspace hook imports).
// Executes Step 1 unconditional raw P11 scanning across all five profiles and
// Step 2 closed deterministic O(N) lexical scanning (R6-COR-01) emitting aligned
// commentStripped and codeSpanMasked views in a single left-to-right pass.

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { readFileBoundedStrict, readStdinBoundedStrict } from './bounded-read.ts';
import { redactP11, scanP11, stripAnsiAndT8 } from './p11.ts';
import { countSentences } from './sentences.ts';

const REPO_ROOT = path.resolve(import.meta.dirname, '..', '..', '..');
const REF_REL = 'docs/engineering/rfcs/0041-github-issue-governance-reference.md';
const SETTINGS_REL = '.github/settings.json';
const RFC_INDEX_REL = 'docs/engineering/rfc-index.json';
const RFCS_README_REL = 'rfcs/README.md';

const MAX_BODY_BYTES = 262_144; // 256 KiB
const MAX_EVENT_BYTES = 2_097_152; // 2 MiB

const TRUSTED_ASSOCS: ReadonlySet<string> = new Set(['OWNER', 'MEMBER', 'COLLABORATOR']);
const EXTERNAL_ASSOCS: ReadonlySet<string> = new Set(['NONE', 'FIRST_TIME_CONTRIBUTOR', 'FIRST_TIMER', 'CONTRIBUTOR', 'MANNEQUIN']);

const HARD_OFFLINE_LEGACY_RULES: ReadonlySet<string> = new Set(['ISS-SYN-001', 'ISS-WAV-001', 'ISS-DUE-001', 'ISS-UPD-001', 'ISS-DEP-001', 'ISS-ANTI-003']);

const DISALLOWED_CLI_FLAGS: ReadonlySet<string> = new Set(['--body', '-b', '--web', '-w', '--editor', '-e', '--template', '-T', '--recover', '--attach']);

const USAGE = `Usage: npm run check:issue -- [options]

Validates a GitHub issue against the RFC-0041 author-conditional schema.

Options:
  --mode <create|edit|edit-title|actions>  Validation mode (default: create)
  --body-file <path|->                     Issue body file (or '-' for bounded stdin)
  --prior-body-file <path>                 Prior body file for legacy diff ratchet
  --event-file <path>                      GitHub Actions webhook event JSON (actions mode)
  --issue-number <n>                       Issue number (for cutover & self-edge checks)
  --type <Task|Bug|Feature>                Issue type
  --milestone <v0.0|v0.1|v0.2>             Target milestone
  --title <text>                           Issue title
  --label <name>                           Issue label (repeatable)
  --blocked-by <n>                         Native blocked-by issue number (repeatable)
  --blocking <n>                           Native blocking issue number (repeatable)
  --parent <n>                             Native parent issue number
  --sub-issue <n>                          Native child sub-issue number (repeatable)
  --has-sub-issues                         Indicate this issue has native sub-issues
  --remove-milestone                       Indicate milestone removal on edit
  --remove-type                            Indicate issue type removal on edit
  --require-agent-session                  Require Agent-Session footer (except alerts)
  --strict                                 Fail (exit 1) on advisory warnings
  --json                                   Emit schemaVersion 1 JSON on stdout
  --root <dir>                             Repository root directory
  --help, -h                               Print this help text

Exit codes: 0 pass, 1 lint failure, 2 CLI usage/input error, 3 internal/schema error.
`;

export interface IssueLintFinding {
  ruleId: string;
  severity: 'error' | 'warning';
  line: number | null;
  found: string;
  fix: string;
  retest: string;
  issueNumber?: number;
}

export interface IssueLintResult {
  schemaVersion: 1;
  status: 'pass' | 'fail';
  exitCode: number;
  profile: 1 | 2 | 3 | 4 | 5;
  authorClass: 'internal' | 'external';
  findings: IssueLintFinding[];
  stderrNotices: string[];
}

export interface IssueLintInput {
  mode: 'create' | 'edit' | 'edit-title' | 'actions';
  root?: string;
  body?: string;
  priorBody?: string;
  title?: string;
  priorTitle?: string;
  type?: string | null;
  milestone?: string | null;
  milestoneDueOn?: string | null;
  labels?: readonly string[];
  blockedBy?: readonly number[];
  blocking?: readonly number[];
  parent?: number;
  subIssues?: readonly number[];
  hasSubIssues?: boolean;
  issueNumber?: number;
  authorAssociation?: string;
  authorLogin?: string;
  action?: string;
  changesBodyFrom?: string;
  changesTitleFrom?: string;
  removeMilestone?: boolean;
  removeType?: boolean;
  requireAgentSession?: boolean;
  strict?: boolean;
  eventNotices?: readonly string[];
}

export interface Ref004102BodyItem {
  type: string;
  id?: string;
  attributes: {
    label?: string;
    value?: string;
    options?: Array<{ label: string; required?: boolean } | string>;
  };
  validations?: {
    required?: boolean;
  };
}

export interface Ref004102Form {
  file: string;
  name: string;
  description: string;
  type: string;
  labels: string[];
  body: Ref004102BodyItem[];
}

export interface Ref004102Schema {
  schemaVersion: number;
  generatedHeader: string;
  config: {
    blank_issues_enabled: boolean;
    contact_links: Array<{ name: string; url: string; about: string }>;
  };
  forms: Ref004102Form[];
}

export interface OperationalProducer {
  id: string;
  label: string;
  titlePrefix: string;
  dueField: string | null;
  exemptSingletonTitle?: string;
}

export interface Ref004105Schema {
  schemaVersion: number;
  issueSchemaCutover: number;
  activeOperationalMilestone: string;
  issueTypes: string[];
  milestones: string[];
  githubDefaultLabels: string[];
  bannedLabels: string[];
  trustedBots: string[];
  placeholderDenylist: string[];
  taskHeadings: {
    ordered: Array<{ heading: string; required: boolean; conditionalOn?: string[]; allowH3?: boolean }>;
    banned: Record<string, string>;
    bannedHeadingPatterns: string[];
  };
  shorthandPatterns: string[];
  dodForkPatterns: string[];
  quarantinedArtifactPattern: string;
  quarantinedArtifactCaveatPattern: string;
  jsonFindingKeys: string[];
  waivableRules: string[];
  operationalProducers: OperationalProducer[];
  warnings: string[];
}

export interface LoadedIssueGovernanceSchemas {
  ref004102: Ref004102Schema;
  ref004105: Ref004105Schema;
  managedLabels: string[];
}

interface LexicalScanResult {
  commentStripped: string;
  codeSpanMasked: string;
  codeSpanTokenized: string;
  waivers: Set<string>;
  findings: IssueLintFinding[];
}

interface SectionBlock {
  heading: string;
  headingLower: string;
  line: number;
  startLineIdx: number;
  endLineIdx: number;
  text: string;
}

const isObj = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);
const isNonEmptyStr = (v: unknown): v is string => typeof v === 'string' && v.trim().length > 0;
const isStringArray = (v: unknown): v is string[] => Array.isArray(v) && v.every((x) => typeof x === 'string');

function makeFinding(
  ruleId: string,
  severity: 'error' | 'warning',
  line: number | null,
  found: string,
  fix: string,
  retest: string,
  issueNumber?: number,
): IssueLintFinding {
  return issueNumber !== undefined ? { ruleId, severity, line, found, fix, retest, issueNumber } : { ruleId, severity, line, found, fix, retest };
}

function extractRefJsonBlock(markdown: string, headingId: string): string {
  const lines = markdown.replace(/\r\n/g, '\n').split('\n');
  const headingRe = new RegExp(`^##[ \\t]+${headingId}\\s*$`);
  const startIdx = lines.findIndex((line) => headingRe.test(line));
  if (startIdx === -1) throw new Error(`Missing "## ${headingId}" heading in ${REF_REL}`);

  let endIdx = lines.length;
  for (let i = startIdx + 1; i < lines.length; i += 1) {
    if (/^##[ \t]+/.test(lines[i])) {
      endIdx = i;
      break;
    }
  }

  let openFence = -1;
  for (let i = startIdx + 1; i < endIdx; i += 1) {
    if (/^```json\s*$/.test(lines[i])) {
      openFence = i;
      break;
    }
  }
  if (openFence === -1) throw new Error(`Missing \`\`\`json code block under ${headingId} in ${REF_REL}`);

  let closeFence = -1;
  for (let i = openFence + 1; i < endIdx; i += 1) {
    if (/^```\s*$/.test(lines[i])) {
      closeFence = i;
      break;
    }
  }
  if (closeFence === -1) throw new Error(`Unclosed \`\`\`json code block under ${headingId} in ${REF_REL}`);

  return lines.slice(openFence + 1, closeFence).join('\n');
}

function validateRef004102(raw: unknown): Ref004102Schema {
  if (!isObj(raw)) throw new Error('REF-0041-02 JSON root must be an object');
  if (raw.schemaVersion !== 1) throw new Error('REF-0041-02 schemaVersion must be 1');
  if (!isNonEmptyStr(raw.generatedHeader)) throw new Error('REF-0041-02 missing generatedHeader');
  if (!isObj(raw.config) || raw.config.blank_issues_enabled !== false) throw new Error('REF-0041-02 config.blank_issues_enabled must be false');
  if (!Array.isArray(raw.forms) || raw.forms.length === 0) throw new Error('REF-0041-02 forms must be a non-empty array');
  for (const form of raw.forms) {
    if (!isObj(form) || !isNonEmptyStr(form.file) || !isNonEmptyStr(form.type) || !Array.isArray(form.body)) {
      throw new Error('REF-0041-02 form entry is malformed');
    }
  }
  return raw as unknown as Ref004102Schema;
}

function validateRef004105(raw: unknown): Ref004105Schema {
  if (!isObj(raw)) throw new Error('REF-0041-05 JSON root must be an object');
  if (raw.schemaVersion !== 1) throw new Error('REF-0041-05 schemaVersion must be 1');
  if (typeof raw.issueSchemaCutover !== 'number' || !Number.isInteger(raw.issueSchemaCutover) || raw.issueSchemaCutover < 0) {
    throw new Error('REF-0041-05 issueSchemaCutover must be a non-negative integer');
  }
  if (!isNonEmptyStr(raw.activeOperationalMilestone)) throw new Error('REF-0041-05 missing activeOperationalMilestone');

  const requiredStringArrays = [
    'issueTypes',
    'milestones',
    'githubDefaultLabels',
    'bannedLabels',
    'trustedBots',
    'placeholderDenylist',
    'shorthandPatterns',
    'dodForkPatterns',
    'jsonFindingKeys',
    'waivableRules',
    'warnings',
  ] as const;
  for (const key of requiredStringArrays) {
    if (!isStringArray(raw[key])) throw new Error(`REF-0041-05 ${key} must be a string array`);
  }

  if (!isObj(raw.taskHeadings)) throw new Error('REF-0041-05 taskHeadings must be an object');
  if (!Array.isArray(raw.taskHeadings.ordered) || !isObj(raw.taskHeadings.banned) || !isStringArray(raw.taskHeadings.bannedHeadingPatterns)) {
    throw new Error('REF-0041-05 taskHeadings is malformed');
  }
  if (!isNonEmptyStr(raw.quarantinedArtifactPattern) || !isNonEmptyStr(raw.quarantinedArtifactCaveatPattern)) {
    throw new Error('REF-0041-05 missing quarantinedArtifact patterns');
  }
  if (!Array.isArray(raw.operationalProducers) || raw.operationalProducers.length === 0) {
    throw new Error('REF-0041-05 operationalProducers must be a non-empty array');
  }
  for (const p of raw.operationalProducers) {
    if (!isObj(p) || !isNonEmptyStr(p.id) || !isNonEmptyStr(p.label) || !isNonEmptyStr(p.titlePrefix)) {
      throw new Error('REF-0041-05 operationalProducers entry is malformed');
    }
  }

  // Verify every configured regex compiles cleanly.
  for (const pat of raw.taskHeadings.bannedHeadingPatterns) new RegExp(pat);
  for (const pat of raw.shorthandPatterns as string[]) new RegExp(pat);
  for (const pat of raw.dodForkPatterns as string[]) new RegExp(pat, 'i');
  new RegExp(raw.quarantinedArtifactPattern, 'gi');
  new RegExp(raw.quarantinedArtifactCaveatPattern, 'i');

  return raw as unknown as Ref004105Schema;
}

interface CompiledSchemaCache {
  refKey: string;
  settingsKey: string;
  schemas: LoadedIssueGovernanceSchemas;
  bannedHeadingRes: readonly RegExp[];
  shorthandRes: readonly RegExp[];
  dodForkRes: readonly RegExp[];
  quarantinedRe: RegExp;
  caveatRe: RegExp;
}

interface RfcStatusLoadResult {
  map: Map<string, string>;
  notices: readonly string[];
}

interface RfcStatusCache {
  indexKey: string | null;
  readmeKey: string | null;
  map: Map<string, string>;
  notices: readonly string[];
}

const schemaCache = new Map<string, CompiledSchemaCache>();
const rfcStatusCache = new Map<string, RfcStatusCache>();

function fileStatKey(filePath: string): string {
  const st = fs.statSync(filePath);
  return `${st.ino}:${st.size}:${st.mtimeMs}:${st.ctimeMs}`;
}

function optionalFileStatKey(filePath: string): string | null {
  if (!fs.existsSync(filePath)) return null;
  try {
    return fileStatKey(filePath);
  } catch {
    return 'unreadable';
  }
}

function getCompiledSchemas(root: string): CompiledSchemaCache {
  const refPath = path.join(root, ...REF_REL.split('/'));
  const settingsPath = path.join(root, ...SETTINGS_REL.split('/'));
  const refKey = fileStatKey(refPath);
  const settingsKey = fileStatKey(settingsPath);
  const cached = schemaCache.get(root);
  if (cached !== undefined && cached.refKey === refKey && cached.settingsKey === settingsKey) {
    return cached;
  }

  const refText = fs.readFileSync(refPath, 'utf8');
  const raw02: unknown = JSON.parse(extractRefJsonBlock(refText, 'REF-0041-02'));
  const raw05: unknown = JSON.parse(extractRefJsonBlock(refText, 'REF-0041-05'));
  const ref004102 = validateRef004102(raw02);
  const ref004105 = validateRef004105(raw05);

  const settingsRaw: unknown = JSON.parse(fs.readFileSync(settingsPath, 'utf8'));
  if (!isObj(settingsRaw) || !Array.isArray(settingsRaw.labels)) {
    throw new Error(`${SETTINGS_REL} must contain a labels array`);
  }
  const managedLabels: string[] = [];
  for (let i = 0; i < settingsRaw.labels.length; i += 1) {
    const entry = settingsRaw.labels[i];
    if (!isObj(entry) || !isNonEmptyStr(entry.name)) {
      throw new Error(`${SETTINGS_REL} labels[${i}] must be an object with a non-empty string "name"`);
    }
    managedLabels.push(entry.name);
  }

  const entry: CompiledSchemaCache = {
    refKey,
    settingsKey,
    schemas: { ref004102, ref004105, managedLabels },
    bannedHeadingRes: ref004105.taskHeadings.bannedHeadingPatterns.map((p) => new RegExp(p)),
    shorthandRes: ref004105.shorthandPatterns.map((p) => new RegExp(p)),
    dodForkRes: ref004105.dodForkPatterns.map((p) => new RegExp(p, 'i')),
    quarantinedRe: new RegExp(ref004105.quarantinedArtifactPattern, 'gi'),
    caveatRe: new RegExp(ref004105.quarantinedArtifactCaveatPattern, 'i'),
  };
  schemaCache.set(root, entry);
  return entry;
}

/** Loads and validates REF-0041-02, REF-0041-05 and managed labels from .github/settings.json. */
export function loadIssueGovernanceSchemas(root: string): LoadedIssueGovernanceSchemas {
  return getCompiledSchemas(root).schemas;
}

function loadRfcStatusMap(root: string): RfcStatusLoadResult {
  const indexPath = path.join(root, ...RFC_INDEX_REL.split('/'));
  const readmePath = path.join(root, ...RFCS_README_REL.split('/'));
  const indexKey = optionalFileStatKey(indexPath);
  const readmeKey = optionalFileStatKey(readmePath);
  const cacheable = indexKey !== 'unreadable' && readmeKey !== 'unreadable';

  if (cacheable) {
    const cached = rfcStatusCache.get(root);
    if (cached !== undefined && cached.indexKey === indexKey && cached.readmeKey === readmeKey) {
      return { map: cached.map, notices: cached.notices };
    }
  }

  const map = new Map<string, string>();
  const notices: string[] = [];

  if (indexKey === null && readmeKey === null) {
    notices.push(
      `Fallback: neither ${RFC_INDEX_REL} nor ${RFCS_README_REL} exists; RFC status lookup defaulted to an empty map (REQ-HRN-071). ` +
        `Owner: repo-check maintainer. Fix: restore ${RFC_INDEX_REL} or ${RFCS_README_REL}. Retest: npm run check:issue.`,
    );
    rfcStatusCache.set(root, { indexKey, readmeKey, map, notices });
    return { map, notices };
  }

  if (indexKey !== null) {
    const fallbackDetail = readmeKey !== null ? `falling back to ${RFCS_README_REL}` : `${RFCS_README_REL} is absent; defaulting to an empty RFC status map`;
    try {
      const parsed: unknown = JSON.parse(fs.readFileSync(indexPath, 'utf8'));
      const list = Array.isArray(parsed) ? parsed : isObj(parsed) && Array.isArray(parsed.rfcs) ? parsed.rfcs : null;
      if (list === null) {
        notices.push(
          `Fallback: ${RFC_INDEX_REL} has an unexpected JSON root shape; ${fallbackDetail} (REQ-HRN-071). ` +
            `Owner: repo-check maintainer. Fix: ensure ${RFC_INDEX_REL} is an array or object with an "rfcs" array. Retest: npm run check:issue.`,
        );
      } else {
        let skippedCount = 0;
        for (const item of list) {
          if (!isObj(item)) {
            skippedCount += 1;
            continue;
          }
          const rawRfc = item.rfc ?? item.number ?? item.id;
          const status = item.status;
          if (typeof status !== 'string' || status.trim() === '') {
            skippedCount += 1;
            continue;
          }
          const m = /(\d{1,4})/.exec(String(rawRfc ?? ''));
          if (m === null) {
            skippedCount += 1;
            continue;
          }
          map.set(m[1].padStart(4, '0'), status.trim());
        }
        if (skippedCount > 0) {
          notices.push(
            `Warning: skipped ${skippedCount} malformed ${skippedCount === 1 ? 'entry' : 'entries'} in ${RFC_INDEX_REL} (REQ-HRN-071). ` +
              `Owner: repo-check maintainer. Fix: repair or remove malformed entries in ${RFC_INDEX_REL}. Retest: npm run check:issue.`,
          );
        }
        if (map.size > 0) {
          if (cacheable) rfcStatusCache.set(root, { indexKey, readmeKey, map, notices });
          return { map, notices };
        }
        notices.push(
          `Fallback: ${RFC_INDEX_REL} yielded 0 valid RFC status entries; ${fallbackDetail} (REQ-HRN-071). ` +
            `Owner: repo-check maintainer. Fix: populate valid RFC entries in ${RFC_INDEX_REL}. Retest: npm run check:issue.`,
        );
      }
    } catch (err) {
      const reason = err instanceof SyntaxError ? 'invalid JSON' : 'read error';
      notices.push(
        `Fallback: ${RFC_INDEX_REL} failed to load (${reason}); ${fallbackDetail} (REQ-HRN-071). ` +
          `Owner: repo-check maintainer. Fix: repair ${RFC_INDEX_REL} so it contains readable valid JSON. Retest: npm run check:issue.`,
      );
    }
  }

  if (readmeKey !== null) {
    try {
      const lines = normalizeLf(fs.readFileSync(readmePath, 'utf8')).split('\n');
      for (const line of lines) {
        const m = /^\|\s*\[(\d{4})\]\([^)]+\)\s*\|[^|]+\|\s*([A-Za-z]+)\s*\|/.exec(line);
        if (m !== null) map.set(m[1], m[2].trim());
      }
      if (map.size === 0) {
        notices.push(
          `Fallback: ${RFCS_README_REL} yielded 0 RFC status entries; RFC status lookup defaulted to an empty map (REQ-HRN-071). ` +
            `Owner: repo-check maintainer. Fix: verify the RFC status table in ${RFCS_README_REL}. Retest: npm run check:issue.`,
        );
      }
    } catch {
      notices.push(
        `Fallback: ${RFCS_README_REL} failed to load (read error); defaulting to an empty RFC status map (REQ-HRN-071). ` +
          `Owner: repo-check maintainer. Fix: restore readable ${RFCS_README_REL}. Retest: npm run check:issue.`,
      );
    }
  }

  if (cacheable) rfcStatusCache.set(root, { indexKey, readmeKey, map, notices });
  return { map, notices };
}

function normalizeLf(text: string): string {
  return text.includes('\r') ? text.replace(/\r\n/g, '\n') : text;
}

const OPEN_WRAPPER_CHARS = new Set([' ', '\t', '\n', '\r', '(', '[', '{', '"', "'", '`', '*', '_', '<', '-']);
const CLOSE_WRAPPER_CHARS = new Set([' ', '\t', '\n', '\r', ')', ']', '}', '"', "'", '`', '*', '_', '>', '.', ',', ':', ';', '!', '?', '-']);

function isPlaceholderToken(text: string, denylist: readonly string[]): boolean {
  const trimmed = text.trim();
  if (trimmed === '') return true;
  const lower = trimmed.toLowerCase();
  for (const ph of denylist) {
    if (lower === ph.toLowerCase()) return true;
  }

  let start = 0;
  let end = trimmed.length;
  while (start < end && OPEN_WRAPPER_CHARS.has(trimmed[start])) start += 1;
  while (end > start && CLOSE_WRAPPER_CHARS.has(trimmed[end - 1])) end -= 1;
  if (start >= end) return true;

  const unwrappedLen = end - start;
  // Fast exit: denylist tokens are short; avoid allocating lowercased huge strings.
  if (unwrappedLen > 64) return false;
  const unwrappedLower = trimmed.slice(start, end).toLowerCase();
  for (const ph of denylist) {
    if (unwrappedLower === ph.toLowerCase()) return true;
  }
  return false;
}

function isNoResponse(text: string): boolean {
  return /^_?no response_?$/i.test(text.trim());
}

// ------------------------------------------------------------------ Step 2: O(N) R6-COR-01 lexical scanner

const BLANK_LINE_RE = /^[ \t]*$/;
const BQ_BLANK_LINE_RE = /^[ ]{0,3}>[ \t]*$/;
const BQ_LINE_RE = /^[ ]{0,3}>/;
const ATX_HEADING_RE = /^[ ]{0,3}#{1,6}(?:[ \t]|$)/;
const THEMATIC_BREAK_RE = /^[ ]{0,3}(?:\*[ \t]*\*[ \t]*\*[* \t]*|-[ \t]*-[ \t]*-[- \t]*|_[ \t]*_[ \t]*_[_ \t]*)$/;
const LIST_ITEM_RE = /^[ ]{0,3}(?:[-+*]|\d{1,9}[.)])[ \t]/;
const BLOCK_COMMENT_START_RE = /^[ ]{0,3}<!--/;
const WAIVER_PREFIX_RE = /^\s*issue-lint-allow\b/i;
const WAIVER_STRICT_RE = /^\s*issue-lint-allow:\s*([A-Z0-9-]+)\s+reason="([^"\r\n]*)"\s*$/;

function matchOpeningFence(line: string): { char: '`' | '~'; len: number } | null {
  let p = 0;
  while (p < line.length && p < 3 && line.charCodeAt(p) === 32) p += 1;
  if (p >= line.length) return null;
  const ch = line.charCodeAt(p);
  if (ch !== 96 && ch !== 126) return null;
  let end = p + 1;
  while (end < line.length && line.charCodeAt(end) === ch) end += 1;
  const len = end - p;
  if (len < 3) return null;
  if (ch === 96) {
    // CommonMark: backtick fence info string cannot contain backticks.
    if (line.indexOf('`', end) !== -1) return null;
    return { char: '`', len };
  }
  return { char: '~', len };
}

function isClosingFence(line: string, fenceChar: '`' | '~', fenceLen: number): boolean {
  let p = 0;
  while (p < line.length && p < 3 && line.charCodeAt(p) === 32) p += 1;
  const expectedCode = fenceChar === '`' ? 96 : 126;
  let count = 0;
  while (p < line.length && line.charCodeAt(p) === expectedCode) {
    count += 1;
    p += 1;
  }
  if (count < fenceLen) return false;
  while (p < line.length) {
    const ch = line.charCodeAt(p);
    if (ch !== 32 && ch !== 9) return false;
    p += 1;
  }
  return true;
}

function stripFencedCodeBlocks(normalized: string, issueNumber: number | undefined, findings: IssueLintFinding[]): string {
  if (!normalized.includes('```') && !normalized.includes('~~~')) return normalized;
  const rawLines = normalized.split('\n');
  const outLines: string[] = new Array(rawLines.length);
  let fenceChar: '`' | '~' | null = null;
  let fenceLen = 0;
  let fenceOpenLine = 0;

  for (let i = 0; i < rawLines.length; i += 1) {
    const line = rawLines[i];
    if (fenceChar === null) {
      const opened = matchOpeningFence(line);
      if (opened !== null) {
        fenceChar = opened.char;
        fenceLen = opened.len;
        fenceOpenLine = i + 1;
        outLines[i] = '';
        continue;
      }
      outLines[i] = line;
    } else {
      outLines[i] = '';
      if (isClosingFence(line, fenceChar, fenceLen)) fenceChar = null;
    }
  }

  if (fenceChar !== null) {
    findings.push(
      makeFinding(
        'ISS-SYN-001',
        'error',
        fenceOpenLine,
        `Unclosed fenced code block opened at line ${fenceOpenLine}.`,
        'Owner: author. Fix: close the fenced code block with a matching fence delimiter.',
        'npm run check:issue',
        issueNumber,
      ),
    );
  }

  return outLines.join('\n');
}

function maskNonNewlinesWithSpaces(text: string): string {
  if (!text.includes('\n')) return ' '.repeat(text.length);
  return text
    .split('\n')
    .map((part) => ' '.repeat(part.length))
    .join('\n');
}

function countNewlines(text: string): number {
  let count = 0;
  for (let i = 0; i < text.length; i += 1) {
    if (text.charCodeAt(i) === 10) count += 1;
  }
  return count;
}

function takeFirstLines(text: string, lineCount: number): string[] {
  const out: string[] = [];
  let start = 0;
  for (let i = 0; i < lineCount; i += 1) {
    const nl = text.indexOf('\n', start);
    if (nl === -1) {
      out.push(text.slice(start));
      break;
    }
    out.push(text.slice(start, nl));
    start = nl + 1;
  }
  return out;
}

/**
 * Executes Step 2 closed O(N) R6-COR-01 lexical scanning over `rawBody`:
 * 1) replaces fenced code blocks with empty lines preserving 1-based line numbers;
 * 2) pre-indexes leaf-block segmentIds and maximal backtick-run length buckets;
 * 3) runs one single-pass left-to-right scan honoring CommonMark §2.4 escapes
 *    outside matched code spans, extracting waivers from HTML comments, and
 *    emitting 1-based line-aligned `commentStripped`, `codeSpanMasked`, and
 *    `codeSpanTokenized` views.
 */
function runStep2LexicalScan(rawBody: string, schema: Ref004105Schema, issueNumber: number | undefined): LexicalScanResult {
  const normalized = normalizeLf(rawBody);
  const findings: IssueLintFinding[] = [];
  const waivers = new Set<string>();
  const waivableSet = new Set(schema.waivableRules);

  // 1) Strip fenced code blocks (failing closed ISS-SYN-001 on unclosed fence).
  const noFences = stripFencedCodeBlocks(normalized, issueNumber, findings);

  // 2) Pre-index leaf-block segmentIds per line and maximal backtick runs into length buckets.
  const lines = noFences.split('\n');
  const lineSegmentIds = new Int32Array(lines.length);
  const buckets = new Map<number, Array<{ offset: number; segmentId: number }>>();

  let segmentId = 0;
  let inBlockquote = false;
  let lineOffset = 0;

  for (let i = 0; i < lines.length; i += 1) {
    const line = lines[i];
    const isBq = BQ_LINE_RE.test(line);
    if (isBq !== inBlockquote) {
      segmentId += 1;
      inBlockquote = isBq;
    }

    const isBeforeAndAfter = BLANK_LINE_RE.test(line) || BQ_BLANK_LINE_RE.test(line) || ATX_HEADING_RE.test(line) || THEMATIC_BREAK_RE.test(line);
    if (isBeforeAndAfter) {
      segmentId += 1;
      lineSegmentIds[i] = segmentId;
      segmentId += 1;
    } else {
      if (LIST_ITEM_RE.test(line) || BLOCK_COMMENT_START_RE.test(line)) {
        segmentId += 1;
      }
      lineSegmentIds[i] = segmentId;
    }

    const seg = lineSegmentIds[i];
    // Collect maximal backtick runs without skipping backslashes (fast skip when no backtick on line).
    if (line.includes('`')) {
      for (let j = line.indexOf('`'); j !== -1 && j < line.length; ) {
        let end = j + 1;
        while (end < line.length && line.charCodeAt(end) === 96) end += 1;
        const runLen = end - j;
        const arr = buckets.get(runLen);
        const entry = { offset: lineOffset + j, segmentId: seg };
        if (arr === undefined) buckets.set(runLen, [entry]);
        else arr.push(entry);
        j = line.indexOf('`', end);
      }
    }

    lineOffset += line.length + 1; // +1 for '\n'
  }

  // 3) Strictly O(N) single-pass left-to-right scan emitting aligned views simultaneously.
  const cursors = new Map<number, number>();
  const commentStrippedParts: string[] = [];
  const codeSpanMaskedParts: string[] = [];
  const codeSpanTokenizedParts: string[] = [];
  let hasMatchedCodeSpan = false;
  let hasTokenizedDiff = false;
  const n = noFences.length;
  let pos = 0;
  let lineNo = 1;

  while (pos < n) {
    const ch = noFences.charCodeAt(pos);

    // Backslash escapes (CommonMark §2.4) outside matched code spans: \\, \`, \<
    if (ch === 92) {
      if (pos + 1 < n) {
        const next = noFences.charCodeAt(pos + 1);
        if (next === 92 || next === 96 || next === 60) {
          const esc = noFences.slice(pos, pos + 2);
          commentStrippedParts.push(esc);
          codeSpanMaskedParts.push(esc);
          if (next === 96) {
            hasTokenizedDiff = true;
            // Neutral non-backtick, non-alnum, non-wrapper token keeps escaped backticks
            // out of countSentences' code-span matcher while preserving literal punctuation.
            codeSpanTokenizedParts.push('~');
          } else {
            codeSpanTokenizedParts.push(esc);
          }
          pos += 2;
          continue;
        }
      }
      commentStrippedParts.push('\\');
      codeSpanMaskedParts.push('\\');
      codeSpanTokenizedParts.push('\\');
      pos += 1;
      continue;
    }

    // Backtick run: match against length bucket with monotonic cursor inside same segmentId.
    if (ch === 96) {
      let runEnd = pos + 1;
      while (runEnd < n && noFences.charCodeAt(runEnd) === 96) runEnd += 1;
      const k = runEnd - pos;
      const openSeg = lineSegmentIds[lineNo - 1] ?? 0;
      const arr = buckets.get(k);

      if (arr !== undefined) {
        let c = cursors.get(k) ?? 0;
        while (c < arr.length && arr[c].offset < runEnd) c += 1;
        if (c < arr.length && arr[c].segmentId === openSeg) {
          const closeEnd = arr[c].offset + k;
          cursors.set(k, c + 1);
          const spanText = noFences.slice(pos, closeEnd);
          const nlCount = countNewlines(spanText);
          hasMatchedCodeSpan = true;
          hasTokenizedDiff = true;
          commentStrippedParts.push(spanText);
          codeSpanMaskedParts.push(maskNonNewlinesWithSpaces(spanText));
          codeSpanTokenizedParts.push(nlCount === 0 ? 'code' : `${'\n'.repeat(nlCount)}code`);
          lineNo += nlCount;
          pos = closeEnd;
          continue;
        }
        // Leave cursor at `c` so later segments can still use arr[c].
        cursors.set(k, c);
      }

      const rawRun = noFences.slice(pos, runEnd);
      hasTokenizedDiff = true;
      commentStrippedParts.push(rawRun);
      codeSpanMaskedParts.push(rawRun);
      codeSpanTokenizedParts.push('~'.repeat(k));
      pos = runEnd;
      continue;
    }

    // HTML comment outside matched code spans.
    if (ch === 60 && pos + 3 < n && noFences.charCodeAt(pos + 1) === 33 && noFences.charCodeAt(pos + 2) === 45 && noFences.charCodeAt(pos + 3) === 45) {
      // Closed empty comments <!--> and <!--->
      if (pos + 4 < n && noFences.charCodeAt(pos + 4) === 62) {
        pos += 5;
        continue;
      }
      if (pos + 5 < n && noFences.charCodeAt(pos + 4) === 45 && noFences.charCodeAt(pos + 5) === 62) {
        pos += 6;
        continue;
      }

      const closeIdx = noFences.indexOf('-->', pos + 4);
      if (closeIdx === -1) {
        findings.push(
          makeFinding(
            'ISS-SYN-001',
            'error',
            lineNo,
            `Unclosed HTML comment opened at line ${lineNo}.`,
            'Owner: author. Fix: close the HTML comment with "-->" or remove it.',
            'npm run check:issue',
            issueNumber,
          ),
        );
        const remNewlines = countNewlines(noFences.slice(pos));
        if (remNewlines > 0) {
          const nlStr = '\n'.repeat(remNewlines);
          commentStrippedParts.push(nlStr);
          codeSpanMaskedParts.push(nlStr);
          codeSpanTokenizedParts.push(nlStr);
          lineNo += remNewlines;
        }
        pos = n;
        break;
      }

      const commentStartLine = lineNo;
      const inner = noFences.slice(pos + 4, closeIdx);
      if (WAIVER_PREFIX_RE.test(inner)) {
        const m = WAIVER_STRICT_RE.exec(inner);
        if (m === null) {
          findings.push(
            makeFinding(
              'ISS-WAV-001',
              'error',
              commentStartLine,
              `Malformed issue-lint-allow directive at line ${commentStartLine}.`,
              'Owner: author. Fix: use `<!-- issue-lint-allow: <RULE-ID> reason="<>=5 chars>" -->` with a waivable rule.',
              'npm run check:issue',
              issueNumber,
            ),
          );
        } else {
          const ruleId = m[1];
          const reason = m[2].trim();
          if (!waivableSet.has(ruleId)) {
            findings.push(
              makeFinding(
                'ISS-WAV-001',
                'error',
                commentStartLine,
                `Rule ${ruleId} is not waivable (allowed: ${schema.waivableRules.join(', ')}).`,
                'Owner: author. Fix: remove the disallowed waiver and resolve the underlying violation.',
                'npm run check:issue',
                issueNumber,
              ),
            );
          } else if (reason.length < 5 || isPlaceholderToken(reason, schema.placeholderDenylist)) {
            findings.push(
              makeFinding(
                'ISS-WAV-001',
                'error',
                commentStartLine,
                `Waiver for ${ruleId} has an empty, short (< 5 chars), or placeholder reason.`,
                'Owner: author. Fix: supply a substantive non-placeholder reason of at least 5 characters.',
                'npm run check:issue',
                issueNumber,
              ),
            );
          } else {
            waivers.add(ruleId);
          }
        }
      }

      const nlCount = countNewlines(noFences.slice(pos, closeIdx + 3));
      if (nlCount > 0) {
        const nlStr = '\n'.repeat(nlCount);
        commentStrippedParts.push(nlStr);
        codeSpanMaskedParts.push(nlStr);
        codeSpanTokenizedParts.push(nlStr);
        lineNo += nlCount;
      }
      pos = closeIdx + 3;
      continue;
    }

    if (ch === 60) {
      commentStrippedParts.push('<');
      codeSpanMaskedParts.push('<');
      codeSpanTokenizedParts.push('<');
      pos += 1;
      continue;
    }

    // Fast chunk scan over ordinary text.
    let j = pos;
    while (j < n) {
      const c = noFences.charCodeAt(j);
      if (c === 96 || c === 92 || c === 60) break;
      if (c === 10) lineNo += 1;
      j += 1;
    }
    const slice = noFences.slice(pos, j);
    commentStrippedParts.push(slice);
    codeSpanMaskedParts.push(slice);
    codeSpanTokenizedParts.push(slice);
    pos = j;
  }

  const commentStripped = commentStrippedParts.join('');
  return {
    commentStripped,
    codeSpanMasked: hasMatchedCodeSpan ? codeSpanMaskedParts.join('') : commentStripped,
    codeSpanTokenized: hasTokenizedDiff ? codeSpanTokenizedParts.join('') : commentStripped,
    waivers,
    findings,
  };
}

// ------------------------------------------------------------------ Profile classification & helpers

function matchOperationalProducer(schema: Ref004105Schema, labels: readonly string[], title: string | undefined): OperationalProducer | undefined {
  if (title === undefined || title === '') return undefined;
  const labelSet = new Set(labels);
  for (const producer of schema.operationalProducers) {
    if (!labelSet.has(producer.label)) continue;
    if (producer.id === 'weekly-maintenance') {
      if (title === producer.titlePrefix) return producer;
    } else if (title.startsWith(producer.titlePrefix)) {
      return producer;
    }
  }
  return undefined;
}

function isWebFormBody(body: string | undefined): boolean {
  if (body === undefined) return false;
  // Fast check on leading bytes without allocating a full-body CRLF replacement.
  let i = 0;
  while (i < body.length && (body[i] === ' ' || body[i] === '\t' || body[i] === '\n' || body[i] === '\r')) i += 1;
  if (!body.startsWith('###', i)) return false;
  const lineEnd = body.indexOf('\n', i);
  const firstLine = (lineEnd === -1 ? body.slice(i) : body.slice(i, lineEnd)).replace(/\r$/, '');
  if (!/^###[ \t]+Synthetic data only\b/.test(firstLine)) return false;
  return !/^Agent-Session:/m.test(normalizeLf(body));
}

function classifyProfile(
  input: IssueLintInput,
  schema: Ref004105Schema,
  stderrNotices: string[],
): { profile: 1 | 2 | 3 | 4 | 5; authorClass: 'internal' | 'external'; producer?: OperationalProducer } {
  const trustedBots = new Set(schema.trustedBots);
  const assoc = input.authorAssociation;
  const login = input.authorLogin;
  const isTrustedBot = login !== undefined && trustedBots.has(login);
  const isTrustedAssoc = assoc !== undefined && TRUSTED_ASSOCS.has(assoc);

  if (input.mode === 'actions') {
    if (!isTrustedBot && !isTrustedAssoc) {
      if (assoc === undefined || !EXTERNAL_ASSOCS.has(assoc)) {
        stderrNotices.push(
          `Fallback: unrecognized or absent author_association (${assoc ?? 'absent'}) classified as Profile 1 external contributor (P10, REQ-PRC-097). ` +
            'Owner: session commander. Fix: inspect the webhook event payload. Retest: npm run check:issue.',
        );
      }
      return { profile: 1, authorClass: 'external' };
    }
  } else if (assoc !== undefined && !isTrustedAssoc && !isTrustedBot) {
    return { profile: 1, authorClass: 'external' };
  }

  const labels = input.labels ?? [];
  const webBody = isWebFormBody(input.body);
  const canMatchWebForm = input.type === 'Bug' || input.type === 'Feature' || (input.mode === 'edit' && input.type === undefined);

  // Precedence: Profile 5 (Alert) before Profile 3 (Task); Profile 2 (Maintainer Web) for web-form intake.
  const canMatchAlert = input.type === undefined || input.type === null || input.type === 'Task';
  if (canMatchAlert && !webBody) {
    const producer = matchOperationalProducer(schema, labels, input.title);
    if (producer !== undefined) {
      return { profile: 5, authorClass: 'internal', producer };
    }
  }

  if (canMatchWebForm && webBody) {
    return { profile: 2, authorClass: 'internal' };
  }

  if (input.type === 'Bug' || input.type === 'Feature') {
    return { profile: 4, authorClass: 'internal' };
  }

  return { profile: 3, authorClass: 'internal' };
}

function isCheckboxOnlyToggle(before: string, after: string): boolean {
  const b = before.replace(/\r\n/g, '\n');
  const a = after.replace(/\r\n/g, '\n');
  if (b === a) return false;
  const norm = (s: string): string => s.replace(/^([ \t]*[-+*][ \t]+\[)[ xX](\])/gm, '$1 $2');
  return norm(b) === norm(a);
}

function maskUrlsAndResearchPaths(line: string): string {
  let out = line;
  if (out.includes('http://') || out.includes('https://') || out.includes('HTTP://') || out.includes('HTTPS://')) {
    out = out.replace(/https?:\/\/[^\s)>`]+/gi, (m) => ' '.repeat(m.length));
  }
  if (out.includes('docs/research/')) {
    out = out.replace(/\bdocs\/research\/[^\s)>`]+/g, (m) => ' '.repeat(m.length));
  }
  return out;
}

function parseH2Sections(lines: readonly string[]): {
  sections: SectionBlock[];
  byLower: Map<string, SectionBlock>;
  h3List: Array<{ heading: string; line: number; parentH2: string | null; parentH2Lower: string | null }>;
} {
  const sections: SectionBlock[] = [];
  const byLower = new Map<string, SectionBlock>();
  const h3List: Array<{ heading: string; line: number; parentH2: string | null; parentH2Lower: string | null }> = [];
  let current: SectionBlock | null = null;

  for (let i = 0; i < lines.length; i += 1) {
    const line = lines[i];
    const h2 = /^##[ \t]+(\S.*)$/.exec(line);
    if (h2 !== null) {
      if (current !== null) {
        current.endLineIdx = i;
        current.text = lines.slice(current.startLineIdx + 1, i).join('\n');
      }
      const heading = `## ${h2[1].trim()}`;
      const headingLower = heading.toLowerCase();
      current = { heading, headingLower, line: i + 1, startLineIdx: i, endLineIdx: lines.length, text: '' };
      sections.push(current);
      if (!byLower.has(headingLower)) byLower.set(headingLower, current);
      continue;
    }
    const h3 = /^###[ \t]+(\S.*)$/.exec(line);
    if (h3 !== null) {
      h3List.push({
        heading: `### ${h3[1].trim()}`,
        line: i + 1,
        parentH2: current !== null ? current.heading : null,
        parentH2Lower: current !== null ? current.headingLower : null,
      });
    }
  }
  if (current !== null) {
    current.endLineIdx = lines.length;
    current.text = lines.slice(current.startLineIdx + 1).join('\n');
  }

  return { sections, byLower, h3List };
}

function parseH3WebSections(rawBody: string): Map<string, { line: number; content: string }> {
  const normalized = rawBody.replace(/\r\n/g, '\n');
  const lines = normalized.split('\n');
  const map = new Map<string, { line: number; content: string }>();
  let fenceChar: '`' | '~' | null = null;
  let fenceLen = 0;
  let currentKey: string | null = null;
  let currentLine = 0;
  let currentBuf: string[] = [];

  const flush = (): void => {
    if (currentKey !== null && !map.has(currentKey)) {
      map.set(currentKey, { line: currentLine, content: currentBuf.join('\n').trim() });
    }
  };

  for (let i = 0; i < lines.length; i += 1) {
    const line = lines[i];
    if (fenceChar === null) {
      const opened = matchOpeningFence(line);
      if (opened !== null) {
        fenceChar = opened.char;
        fenceLen = opened.len;
        if (currentKey !== null) currentBuf.push(line);
        continue;
      }
      const h3 = /^###[ \t]+(\S.*)$/.exec(line);
      if (h3 !== null) {
        flush();
        currentKey = h3[1].trim().toLowerCase();
        currentLine = i + 1;
        currentBuf = [];
        continue;
      }
      if (currentKey !== null) currentBuf.push(line);
    } else {
      if (currentKey !== null) currentBuf.push(line);
      if (isClosingFence(line, fenceChar, fenceLen)) fenceChar = null;
    }
  }
  flush();
  return map;
}

function checkWebFormBody(
  body: string,
  issueType: string | null | undefined,
  ref004102: Ref004102Schema,
  ref004105: Ref004105Schema,
  issueNumber: number | undefined,
  findings: IssueLintFinding[],
): void {
  const norm = body.replace(/\r\n/g, '\n');
  let selectedFile: string;
  if (issueType === 'Bug' || (issueType === undefined && /^###[ \t]+Steps to reproduce\s*$/m.test(norm))) {
    selectedFile = 'bug_report.yml';
  } else if (/^###[ \t]+Harness name\s*$/m.test(norm)) {
    selectedFile = 'harness_support.yml';
  } else {
    selectedFile = 'feature_request.yml';
  }

  const form = ref004102.forms.find((f) => f.file === selectedFile);
  if (form === undefined) {
    throw new Error(`REF-0041-02 is missing form definition "${selectedFile}"`);
  }

  const sections = parseH3WebSections(norm);
  for (const item of form.body) {
    if (item.type === 'markdown') continue;
    const label = item.attributes.label;
    if (label === undefined || label.trim() === '') continue;
    const key = label.trim().toLowerCase();

    if (item.type === 'checkboxes') {
      const opts = item.attributes.options ?? [];
      const anyRequired = opts.some((o) => isObj(o) && o.required === true);
      if (!anyRequired) continue;
      const sec = sections.get(key);
      if (sec === undefined || !/- \[[xX]\]/.test(sec.content)) {
        findings.push(
          makeFinding(
            'ISS-WEB-001',
            'error',
            sec !== undefined ? sec.line : 1,
            `Required web-form checkbox section "### ${label}" (${selectedFile}) is missing or unchecked.`,
            `Owner: author. Fix: check the required box under "### ${label}" in ${selectedFile}.`,
            'npm run check:issue',
            issueNumber,
          ),
        );
      }
      continue;
    }

    if (item.validations?.required !== true) continue;
    const sec = sections.get(key);
    if (sec === undefined || sec.content === '' || isNoResponse(sec.content) || isPlaceholderToken(sec.content, ref004105.placeholderDenylist)) {
      findings.push(
        makeFinding(
          'ISS-WEB-001',
          'error',
          sec !== undefined ? sec.line : 1,
          `Required web-form section "### ${label}" (${selectedFile}) is missing, "_No response_", or placeholder text.`,
          `Owner: author. Fix: fill in "### ${label}" with synthetic details matching ${selectedFile}.`,
          'npm run check:issue',
          issueNumber,
        ),
      );
    }
  }
}

function checkOperationalAlertBody(
  producer: OperationalProducer,
  title: string | undefined,
  commentStripped: string,
  issueNumber: number | undefined,
  findings: IssueLintFinding[],
): void {
  const ownerFix = (msg: string): string => `Owner: workflow maintainer. Fix: ${msg}`;

  if (producer.id === 'harness-eval-status') {
    if (producer.exemptSingletonTitle !== undefined && title === producer.exemptSingletonTitle) {
      if (commentStripped.trim() === '') {
        findings.push(
          makeFinding(
            'ISS-OPS-001',
            'error',
            1,
            'Singleton "Harness evaluation status" body is empty.',
            ownerFix('set body to "Automated status (REQ-HRN-241).".'),
            'npm run check:issue',
            issueNumber,
          ),
        );
      }
      return;
    }
    const isReviewSummary =
      /^Status issue:/m.test(commentStripped) && /^Open outcome and gate issues:/m.test(commentStripped) && /^Steps \(Harness review\):/m.test(commentStripped);
    if (isReviewSummary) return;

    const reqFields: Array<[string, RegExp]> = [
      ['Outcome:', /^Outcome:[ \t]+\S/m],
      ['Evidence:', /^Evidence:[ \t]+\S/m],
      ['Action:', /^Action:[ \t]+\S/m],
      ['Owner:', /^Owner:[ \t]+\S/m],
      ['Due date: YYYY-MM-DD', /^Due date:[ \t]+\d{4}-\d{2}-\d{2}\b/m],
    ];
    for (const [label, re] of reqFields) {
      if (!re.test(commentStripped)) {
        findings.push(
          makeFinding(
            'ISS-OPS-001',
            'error',
            1,
            `Harness alert body is missing required machine field "${label}".`,
            ownerFix(`include "${label}" per REF-0041-04 in tools/harness-eval/src/status.ts.`),
            'npm run check:issue',
            issueNumber,
          ),
        );
      }
    }
    return;
  }

  if (producer.id === 'agent-gates-review') {
    const reqFields: Array<[string, RegExp]> = [
      ['- **Count**:', /^- \*\*Count\*\*:[ \t]+\S/m],
      ['- **Since**:', /^- \*\*Since\*\*:[ \t]+\S/m],
      ['- **Action**:', /^- \*\*Action\*\*:[ \t]+\S/m],
      ['- **Owner**:', /^- \*\*Owner\*\*:[ \t]+\S/m],
      ['- **Due**: YYYY-MM-DD', /^- \*\*Due\*\*:[ \t]+\d{4}-\d{2}-\d{2}\b/m],
    ];
    for (const [label, re] of reqFields) {
      if (!re.test(commentStripped)) {
        findings.push(
          makeFinding(
            'ISS-OPS-001',
            'error',
            1,
            `Gate review alert body is missing required machine field "${label}".`,
            ownerFix(`include "${label}" per REF-0041-04 in tools/agent-gates/src/review.ts.`),
            'npm run check:issue',
            issueNumber,
          ),
        );
      }
    }
    return;
  }

  if (producer.id === 'platforms-failure') {
    const reqFields: Array<[string, RegExp]> = [
      ['Outcome: platform-failure', /^Outcome:[ \t]+platform-failure\b/m],
      ['Evidence:', /^Evidence:[ \t]+\S/m],
      ['Action:', /^Action:[ \t]+\S/m],
      ['Owner: session commander', /^Owner:[ \t]+session commander\b/m],
      ['Due date: YYYY-MM-DD', /^Due date:[ \t]+\d{4}-\d{2}-\d{2}\b/m],
    ];
    for (const [label, re] of reqFields) {
      if (!re.test(commentStripped)) {
        findings.push(
          makeFinding(
            'ISS-OPS-001',
            'error',
            1,
            `Platform failure alert body is missing required machine field "${label}".`,
            ownerFix(`include "${label}" per REF-0041-04 in .github/workflows/platforms.yml.`),
            'npm run check:issue',
            issueNumber,
          ),
        );
      }
    }
    return;
  }

  if (producer.id === 'weekly-maintenance') {
    const reqFields: Array<[string, RegExp]> = [
      ['Audit-Date: YYYY-MM-DD', /^Audit-Date:[ \t]+\d{4}-\d{2}-\d{2}\b/m],
      ['Findings-Count:', /^Findings-Count:[ \t]+\d+\b/m],
      ['Action:', /^Action:[ \t]+\S/m],
      ['Owner: session commander', /^Owner:[ \t]+session commander\b/m],
    ];
    for (const [label, re] of reqFields) {
      if (!re.test(commentStripped)) {
        findings.push(
          makeFinding(
            'ISS-OPS-001',
            'error',
            1,
            `Weekly maintenance alert body is missing required machine field "${label}".`,
            ownerFix(`include "${label}" per REF-0041-04 in tools/repo-check/src/audit-issues.ts.`),
            'npm run check:issue',
            issueNumber,
          ),
        );
      }
    }
    const dueMatch = /^(?:Due|Due date|Target date|Deadline|ETA):|^- \*\*Due\*\*:/im.exec(commentStripped);
    if (dueMatch !== null) {
      findings.push(
        makeFinding(
          'ISS-OPS-001',
          'error',
          countNewlines(commentStripped.slice(0, dueMatch.index)) + 1,
          'Weekly maintenance alert must carry zero due date (D65ce-048).',
          ownerFix('remove the due date line from the weekly maintenance alert body.'),
          'npm run check:issue',
          issueNumber,
        ),
      );
    }
  }
}

function checkMetadata(
  input: IssueLintInput,
  profile: 3 | 4 | 5,
  producer: OperationalProducer | undefined,
  schema: Ref004105Schema,
  managedLabels: readonly string[],
  isLegacy: boolean,
  findings: IssueLintFinding[],
): void {
  const issueNumber = input.issueNumber;
  const labels = input.labels ?? [];
  const validTypes = new Set(schema.issueTypes);
  const validMilestones = new Set(schema.milestones);
  const allowedLabels = new Set([...managedLabels, ...schema.githubDefaultLabels]);
  const bannedLabels = new Set(schema.bannedLabels);
  const shorthandRes = schema.shorthandPatterns.map((p) => new RegExp(p));

  // ISS-META-001: type, milestone, milestoneDueOn
  if (input.removeType === true) {
    findings.push(
      makeFinding(
        'ISS-META-001',
        'error',
        null,
        'Removing issue type (--remove-type) is disallowed.',
        'Owner: author. Fix: keep --type set to Task, Bug, or Feature.',
        'npm run check:issue',
        issueNumber,
      ),
    );
  }
  if (input.removeMilestone === true || input.action === 'demilestoned') {
    findings.push(
      makeFinding(
        'ISS-META-001',
        'error',
        null,
        'Removing milestone (--remove-milestone / demilestoned) is disallowed.',
        'Owner: author. Fix: set --milestone to v0.0, v0.1, or v0.2.',
        'npm run check:issue',
        issueNumber,
      ),
    );
  }

  const requireMeta = !isLegacy && (input.mode === 'create' || input.mode === 'actions');
  if (requireMeta) {
    if (input.type === undefined || input.type === null || !validTypes.has(input.type) || (profile === 5 && input.type !== 'Task')) {
      findings.push(
        makeFinding(
          'ISS-META-001',
          'error',
          null,
          `Missing or invalid issue type "${String(input.type ?? '(none)')}" (expected ${profile === 5 ? 'Task' : schema.issueTypes.join(', ')}).`,
          `Owner: author. Fix: set --type ${profile === 5 ? 'Task' : 'Task|Bug|Feature'}.`,
          'npm run check:issue',
          issueNumber,
        ),
      );
    }
    if (input.milestone === undefined || input.milestone === null || !validMilestones.has(input.milestone)) {
      findings.push(
        makeFinding(
          'ISS-META-001',
          'error',
          null,
          `Missing or invalid milestone "${String(input.milestone ?? '(none)')}" (expected ${schema.milestones.join(', ')}).`,
          'Owner: author. Fix: set --milestone to v0.0, v0.1, or v0.2.',
          'npm run check:issue',
          issueNumber,
        ),
      );
    }
  } else {
    if (input.type !== undefined && input.type !== null && (!validTypes.has(input.type) || (profile === 5 && input.type !== 'Task'))) {
      findings.push(
        makeFinding(
          'ISS-META-001',
          'error',
          null,
          `Invalid supplied issue type "${input.type}".`,
          `Owner: author. Fix: set --type ${profile === 5 ? 'Task' : 'Task|Bug|Feature'}.`,
          'npm run check:issue',
          issueNumber,
        ),
      );
    }
    if (input.milestone !== undefined && input.milestone !== null && !validMilestones.has(input.milestone)) {
      findings.push(
        makeFinding(
          'ISS-META-001',
          'error',
          null,
          `Invalid supplied milestone "${input.milestone}".`,
          'Owner: author. Fix: set --milestone to v0.0, v0.1, or v0.2.',
          'npm run check:issue',
          issueNumber,
        ),
      );
    }
  }

  if (input.milestoneDueOn !== undefined && input.milestoneDueOn !== null && input.milestoneDueOn !== '') {
    findings.push(
      makeFinding(
        'ISS-META-001',
        'error',
        null,
        `Milestone has non-null dueOn (${input.milestoneDueOn}); milestones carry no due dates (D65ce-048).`,
        'Owner: author. Fix: clear the milestone due date in repository settings.',
        'npm run check:issue',
        issueNumber,
      ),
    );
  }

  // ISS-META-002: title checks
  const shouldCheckTitle =
    input.mode === 'edit-title' ||
    input.mode === 'create' ||
    (input.mode === 'edit' && input.title !== undefined) ||
    (input.mode === 'actions' && (!isLegacy || input.changesTitleFrom !== undefined));

  if (shouldCheckTitle) {
    const title = input.title;
    if (title === undefined || title.trim() === '') {
      findings.push(
        makeFinding(
          'ISS-META-002',
          'error',
          null,
          'Issue title is empty.',
          'Owner: author. Fix: provide a concise title matching "<area>: <summary>" (<= 100 chars).',
          'npm run check:issue',
          issueNumber,
        ),
      );
    } else {
      const trimmedTitle = title.trim();
      if (trimmedTitle.length > 100) {
        findings.push(
          makeFinding(
            'ISS-META-002',
            'error',
            null,
            `Issue title exceeds 100 characters (${trimmedTitle.length} chars).`,
            'Owner: author. Fix: shorten the title to <= 100 characters.',
            'npm run check:issue',
            issueNumber,
          ),
        );
      }
      if (/\(v\d+\.\d+\)/i.test(trimmedTitle)) {
        findings.push(
          makeFinding(
            'ISS-META-002',
            'error',
            null,
            'Issue title contains a "(vX.Y)" milestone echo.',
            'Owner: author. Fix: remove the "(vX.Y)" echo from the title and use --milestone instead.',
            'npm run check:issue',
            issueNumber,
          ),
        );
      }
      const maskedTitle = maskUrlsAndResearchPaths(trimmedTitle);
      for (const re of shorthandRes) {
        if (re.test(maskedTitle)) {
          findings.push(
            makeFinding(
              'ISS-META-002',
              'error',
              null,
              'Issue title contains session-relative shorthand (D8326-024).',
              'Owner: author. Fix: replace session-relative labels with permanent IDs (#<n>, RFC-NNNN, D<sid4>-<nnn>).',
              'npm run check:issue',
              issueNumber,
            ),
          );
          break;
        }
      }
      if (profile === 5) {
        const expectedOk =
          producer !== undefined &&
          (producer.id === 'weekly-maintenance' ? trimmedTitle === producer.titlePrefix : trimmedTitle.startsWith(producer.titlePrefix));
        if (!expectedOk) {
          findings.push(
            makeFinding(
              'ISS-META-002',
              'error',
              null,
              'Operational alert title does not match its REF-0041-04 producer prefix.',
              'Owner: workflow maintainer. Fix: align the alert title prefix with REF-0041-04.',
              'npm run check:issue',
              issueNumber,
            ),
          );
        }
      } else if (!/^[a-z][a-z0-9-]+:\s+\S/.test(trimmedTitle)) {
        findings.push(
          makeFinding(
            'ISS-META-002',
            'error',
            null,
            'Issue title must match "^[a-z][a-z0-9-]+:\\s+\\S" (lowercase area prefix + colon + summary).',
            'Owner: author. Fix: rewrite the title as "<area>: <summary>".',
            'npm run check:issue',
            issueNumber,
          ),
        );
      }
    }
  }

  // ISS-META-003: labels
  for (const label of labels) {
    if (bannedLabels.has(label)) {
      findings.push(
        makeFinding(
          'ISS-META-003',
          'error',
          null,
          `Disallowed retired label "${label}" (D2ffd-006).`,
          'Owner: author. Fix: remove --label rfi and resolve open questions in session before filing.',
          'npm run check:issue',
          issueNumber,
        ),
      );
    } else if (!allowedLabels.has(label)) {
      findings.push(
        makeFinding(
          'ISS-META-003',
          'error',
          null,
          `Label "${label}" is not in .github/settings.json or the closed GitHub default label set.`,
          'Owner: author. Fix: use an approved managed or GitHub default label.',
          'npm run check:issue',
          issueNumber,
        ),
      );
    } else if (label === 'automated' && profile !== 5) {
      findings.push(
        makeFinding(
          'ISS-META-003',
          'error',
          null,
          'Label "automated" is reserved strictly for closed REF-0041-04 automated alert producers.',
          'Owner: author. Fix: remove --label automated from this non-producer issue.',
          'npm run check:issue',
          issueNumber,
        ),
      );
    }
  }
}

function checkDefinitionOfDone(
  dodSection: SectionBlock,
  input: IssueLintInput,
  schema: Ref004105Schema,
  isCheckboxToggle: boolean,
  findings: IssueLintFinding[],
): { itemCount: number } {
  const lines = dodSection.text.split('\n');
  let uncheckedCount = 0;
  let checkedCount = 0;
  const issueNumber = input.issueNumber;

  for (let i = 0; i < lines.length; i += 1) {
    const line = lines[i];
    const lineNo = dodSection.line + 1 + i;
    const un = /^[ \t]*[-+*][ \t]+\[ \][ \t]*(.*)$/.exec(line);
    if (un !== null) {
      const text = un[1].trim();
      if (text.length < 5 || isPlaceholderToken(text, schema.placeholderDenylist)) {
        findings.push(
          makeFinding(
            'ISS-SEC-003',
            'error',
            lineNo,
            'Definition of done checkbox item is shorter than 5 non-placeholder characters.',
            'Owner: author. Fix: state a concrete observable deliverable (>= 5 non-placeholder chars).',
            'npm run check:issue',
            issueNumber,
          ),
        );
      } else {
        uncheckedCount += 1;
      }
      continue;
    }

    const ch = /^[ \t]*[-+*][ \t]+\[[xX]\][ \t]*(.*)$/.exec(line);
    if (ch !== null) {
      const text = ch[1].trim();
      if (text.length < 5 || isPlaceholderToken(text, schema.placeholderDenylist)) {
        findings.push(
          makeFinding(
            'ISS-SEC-003',
            'error',
            lineNo,
            'Checked definition of done item is shorter than 5 non-placeholder characters.',
            'Owner: author. Fix: state the completed deliverable (>= 5 chars) and cite #<pr> or commit SHA.',
            'npm run check:issue',
            issueNumber,
          ),
        );
      } else {
        checkedCount += 1;
        if (!/#\d+\b|\b[0-9a-f]{7,64}\b/.test(text)) {
          if (isCheckboxToggle) {
            findings.push(
              makeFinding(
                'ISS-SEC-003',
                'warning',
                lineNo,
                'Checked definition of done item lacks a #<pr> or 7-64 hex commit SHA citation.',
                'Owner: author. Fix: add #<pr> or commit SHA on the next body edit or comment.',
                'npm run check:issue',
                issueNumber,
              ),
            );
          } else {
            findings.push(
              makeFinding(
                'ISS-SEC-003',
                'error',
                lineNo,
                'Checked `- [x]` definition of done item lacks a `#<pr>` or 7-64 hex commit SHA citation.',
                'Owner: author. Fix: cite the proving PR (`#<n>`) or commit SHA (`[0-9a-f]{7,64}`) on the checked item.',
                'npm run check:issue',
                issueNumber,
              ),
            );
          }
        }
      }
    }
  }

  const isCreate = input.mode === 'create' || (input.mode === 'actions' && input.action === 'opened');
  if (isCreate && uncheckedCount < 1) {
    findings.push(
      makeFinding(
        'ISS-SEC-003',
        'error',
        dodSection.line,
        '## Definition of done requires at least 1 unchecked `- [ ]` item on issue creation.',
        'Owner: author. Fix: add at least one `- [ ] <observable deliverable>` checkbox item.',
        'npm run check:issue',
        issueNumber,
      ),
    );
  } else if (!isCreate && uncheckedCount + checkedCount < 1) {
    findings.push(
      makeFinding(
        'ISS-SEC-003',
        'error',
        dodSection.line,
        '## Definition of done requires at least 1 `- [ ]` or `- [x]` checkbox item.',
        'Owner: author. Fix: add at least one checkbox item under ## Definition of done.',
        'npm run check:issue',
        issueNumber,
      ),
    );
  }

  return { itemCount: uncheckedCount + checkedCount };
}

interface Step2EvalResult {
  findings: IssueLintFinding[];
}

function evaluateStep2Body(
  body: string,
  profile: 3 | 4 | 5,
  producer: OperationalProducer | undefined,
  input: IssueLintInput,
  compiled: CompiledSchemaCache,
  rfcStatusMap: ReadonlyMap<string, string>,
  isCheckboxToggle: boolean,
): Step2EvalResult {
  const schema = compiled.schemas.ref004105;
  const issueNumber = input.issueNumber;
  const labels = input.labels ?? [];
  const scan = runStep2LexicalScan(body, schema, issueNumber);
  const findings: IssueLintFinding[] = [...scan.findings];
  const csLines = scan.commentStripped.split('\n');
  const cmLines = scan.codeSpanMasked === scan.commentStripped ? csLines : scan.codeSpanMasked.split('\n');

  const { bannedHeadingRes, shorthandRes, dodForkRes, quarantinedRe, caveatRe } = compiled;

  // ISS-UPD-001 (Profiles 3, 4, 5): chronological body headings + ## Changelog
  const { sections, byLower, h3List } = parseH2Sections(csLines);
  const updReportedLines = new Set<number>();
  for (const sec of sections) {
    const rawH2Line = csLines[sec.startLineIdx] ?? '';
    const isChronological = bannedHeadingRes.some((re) => {
      if (re.source.endsWith('update$') && !rawH2Line.endsWith('update')) return false;
      if (re.source.includes('Update') && !rawH2Line.includes('Update')) return false;
      return re.test(rawH2Line);
    });
    const isChangelog = sec.headingLower === '## changelog';
    if (isChronological || isChangelog) {
      updReportedLines.add(sec.line);
      findings.push(
        makeFinding(
          'ISS-UPD-001',
          'error',
          sec.line,
          `Chronological heading "${sec.heading}" is disallowed inside the issue body.`,
          'Owner: author. Fix: edit the issue body in place and log chronological status updates in comments.',
          'npm run check:issue',
          issueNumber,
        ),
      );
    }
  }

  // ISS-ANTI-003 (Profiles 3, 4, 5): session-relative shorthand outside URLs, docs/research/ and fences
  for (let i = 0; i < csLines.length; i += 1) {
    const rawLine = csLines[i];
    let maskedLine: string | undefined;
    for (const re of shorthandRes) {
      if (re.source === '\\bM[0-9a-f]{4}-\\d{3}\\b' && (!rawLine.includes('M') || !rawLine.includes('-'))) continue;
      if (re.source.includes('mission') && !rawLine.includes('mission')) continue;
      if (re.source.includes('RFI') && !rawLine.includes('RFI')) continue;
      if (re.source.includes('Session') && !rawLine.includes('Session')) continue;
      if (re.source.includes('note') && !rawLine.includes('note')) continue;
      if (re.source.includes('Wave') && !rawLine.includes('Wave')) continue;
      if (maskedLine === undefined) maskedLine = maskUrlsAndResearchPaths(rawLine);
      if (re.test(maskedLine)) {
        findings.push(
          makeFinding(
            'ISS-ANTI-003',
            'error',
            i + 1,
            'Body contains session-relative shorthand (D8326-024).',
            'Owner: author. Fix: replace session-relative labels with permanent IDs (#<n>, RFC-NNNN, D<sid4>-<nnn>).',
            'npm run check:issue',
            issueNumber,
          ),
        );
        break;
      }
    }
  }

  // Profile 5 (Operational Alert): validates producer fields and exits Step 2 early.
  if (profile === 5) {
    if (producer !== undefined) {
      checkOperationalAlertBody(producer, input.title, scan.commentStripped, issueNumber, findings);
    }
    return { findings };
  }

  // ---- Profiles 3 & 4 below ----

  // REQ-ISS-005: Condensed: paragraph on line 1
  let condensedEndIdx = 0;
  let condensedFailed = false;
  const firstLine = csLines[0] ?? '';
  if (!firstLine.startsWith('Condensed: ')) {
    condensedFailed = true;
    findings.push(
      makeFinding(
        'ISS-CND-001',
        'error',
        1,
        'Line 1 must open with "Condensed: " followed by a single summary paragraph.',
        'Owner: author. Fix: start line 1 with "Condensed: <1-3 crisp sentences, 15-360 chars>".',
        'npm run check:issue',
        issueNumber,
      ),
    );
  } else {
    let idx = 1;
    while (idx < csLines.length && !BLANK_LINE_RE.test(csLines[idx]) && !ATX_HEADING_RE.test(csLines[idx])) {
      idx += 1;
    }
    condensedEndIdx = idx;

    const tokLines = scan.codeSpanTokenized === scan.commentStripped ? csLines : takeFirstLines(scan.codeSpanTokenized, idx);
    const cndParts = [firstLine.slice('Condensed: '.length).trim()];
    const tokFirst = tokLines[0] ?? '';
    const cndTokParts = [tokFirst.startsWith('Condensed: ') ? tokFirst.slice('Condensed: '.length).trim() : tokFirst.trim()];
    for (let k = 1; k < idx; k += 1) {
      cndParts.push(csLines[k].trim());
      cndTokParts.push((tokLines[k] ?? '').trim());
    }
    const condensedText = cndParts.join(' ').trim();
    const condensedForSentences = cndTokParts.join(' ').trim();
    const sentences = countSentences(condensedForSentences);

    if (isPlaceholderToken(condensedText, schema.placeholderDenylist)) {
      condensedFailed = true;
      findings.push(
        makeFinding(
          'ISS-CND-001',
          'error',
          1,
          'Condensed: paragraph contains placeholder text.',
          'Owner: author. Fix: replace the placeholder with 1-3 concrete sentences (15-360 chars).',
          'npm run check:issue',
          issueNumber,
        ),
      );
    } else {
      if (condensedText.length < 15 || condensedText.length > 360) {
        condensedFailed = true;
        findings.push(
          makeFinding(
            'ISS-CND-001',
            'error',
            1,
            `Condensed: paragraph length is ${condensedText.length} chars (required 15-360 chars).`,
            'Owner: author. Fix: tighten or expand Condensed: to 15-360 characters (target <= 280).',
            'npm run check:issue',
            issueNumber,
          ),
        );
      }
      if (sentences === 0 || sentences > 3) {
        condensedFailed = true;
        findings.push(
          makeFinding(
            'ISS-CND-001',
            'error',
            1,
            `Condensed: paragraph has ${sentences} sentence(s) (required 1-3 sentences).`,
            'Owner: author. Fix: rewrite Condensed: as 1-3 clear sentences.',
            'npm run check:issue',
            issueNumber,
          ),
        );
      }
    }

    // Advisory ISS-W1
    if (!condensedFailed && condensedText.length >= 281 && condensedText.length <= 360) {
      findings.push(
        makeFinding(
          'ISS-W1',
          'warning',
          1,
          `Condensed: paragraph is ${condensedText.length} chars (target <= 280, hard cap 360).`,
          'Owner: author. Fix: tighten Condensed: to <= 280 characters.',
          'npm run check:issue',
          issueNumber,
        ),
      );
    }
    if (!condensedFailed && /Target\s+v\d+\.\d+\.?$/i.test(condensedText)) {
      findings.push(
        makeFinding(
          'ISS-W1',
          'warning',
          1,
          'Condensed: paragraph ends with a redundant "Target vX.Y" milestone echo.',
          'Owner: author. Fix: remove the trailing "Target vX.Y" echo; --milestone carries the target.',
          'npm run check:issue',
          issueNumber,
        ),
      );
    }
  }

  // Hold blockquote check (REQ-ISS-009 / ISS-SEC-002)
  const isQuarantined = labels.includes('quarantined');
  const isSuperseded = labels.includes('superseded');
  if (isQuarantined || isSuperseded) {
    let firstBlockIdx = condensedEndIdx;
    while (firstBlockIdx < csLines.length && BLANK_LINE_RE.test(csLines[firstBlockIdx])) firstBlockIdx += 1;
    const blockLines: string[] = [];
    for (let k = firstBlockIdx; k < csLines.length && csLines[k].trimStart().startsWith('>'); k += 1) {
      blockLines.push(csLines[k].replace(/^>[ \t]?/, '').trim());
    }
    const joinedQuote = blockLines.length > 0 ? `> ${blockLines.join(' ')}` : (csLines[firstBlockIdx] ?? '');
    const holdMatch = /^>[ \t]*\*\*Status:[ \t]+(Quarantined|Superseded)[ \t]+\(`?(D[0-9a-f]{4}-\d{3})`?\)\*\*[ \t]+—[ \t]+(.+)$/.exec(joinedQuote);
    const statusOk =
      holdMatch !== null &&
      ((isQuarantined && holdMatch[1] === 'Quarantined') || (isSuperseded && holdMatch[1] === 'Superseded')) &&
      /`?#\d+`?/.test(holdMatch[3]);
    if (!statusOk) {
      findings.push(
        makeFinding(
          'ISS-SEC-002',
          'error',
          firstBlockIdx + 1,
          'Quarantined/superseded issue lacks the mandatory hold blockquote as the first non-empty block after Condensed:.',
          'Owner: author. Fix: add `> **Status: <Quarantined|Superseded> (<D-ID>)** — Held open pending #<successor>; closes once <trigger>.` right after Condensed:.',
          'npm run check:issue',
          issueNumber,
        ),
      );
    }

    const hasBlockedBy = (input.blockedBy?.length ?? 0) > 0;
    if (!hasBlockedBy && (input.mode === 'create' || input.mode === 'edit' || input.blockedBy !== undefined)) {
      findings.push(
        makeFinding(
          'ISS-DEP-001',
          'error',
          null,
          'Quarantined or superseded hold requires at least one native --blocked-by <n> link.',
          'Owner: author. Fix: attach the successor via native `gh issue edit <n> --add-blocked-by <successor>`.',
          'npm run check:issue',
          issueNumber,
        ),
      );
    }
  }

  let dodItemCount = 0;

  if (profile === 3) {
    // REQ-ISS-006: Closed ordered H2 allow-list
    const orderedLower = schema.taskHeadings.ordered.map((h) => h.heading.toLowerCase());
    const bannedLowerMap = new Map<string, string>();
    for (const [k, v] of Object.entries(schema.taskHeadings.banned)) {
      bannedLowerMap.set(k.toLowerCase(), v);
    }

    const seenAllowed = new Set<string>();
    let lastOrderIdx = -1;

    for (const sec of sections) {
      if (updReportedLines.has(sec.line)) continue;
      const lower = sec.headingLower;
      const bannedHint = bannedLowerMap.get(lower);
      if (bannedHint !== undefined) {
        findings.push(
          makeFinding(
            'ISS-SEC-001',
            'error',
            sec.line,
            `Banned Task heading "${sec.heading}".`,
            `Owner: author. Fix: ${bannedHint}`,
            'npm run check:issue',
            issueNumber,
          ),
        );
        continue;
      }

      const ordIdx = orderedLower.indexOf(lower);
      if (ordIdx === -1) {
        findings.push(
          makeFinding(
            'ISS-SEC-001',
            'error',
            sec.line,
            `Disallowed Task H2 heading "${sec.heading}".`,
            'Owner: author. Fix: use only the closed ordered H2 set (## Problem, optional ## Scope, ## Specifications and features, ## Definition of done).',
            'npm run check:issue',
            issueNumber,
          ),
        );
        continue;
      }

      if (seenAllowed.has(lower)) {
        findings.push(
          makeFinding(
            'ISS-SEC-001',
            'error',
            sec.line,
            `Duplicate Task H2 heading "${sec.heading}".`,
            'Owner: author. Fix: consolidate content into a single section.',
            'npm run check:issue',
            issueNumber,
          ),
        );
      } else if (ordIdx < lastOrderIdx) {
        findings.push(
          makeFinding(
            'ISS-SEC-001',
            'error',
            sec.line,
            `Task H2 heading "${sec.heading}" is out of canonical order.`,
            'Owner: author. Fix: order H2s as ## Problem, [## Scope], ## Specifications and features, ## Definition of done.',
            'npm run check:issue',
            issueNumber,
          ),
        );
      }
      seenAllowed.add(lower);
      lastOrderIdx = Math.max(lastOrderIdx, ordIdx);
    }

    // ### subheadings permitted strictly inside ## Scope
    for (const h3 of h3List) {
      if (h3.parentH2Lower !== '## scope') {
        findings.push(
          makeFinding(
            'ISS-SEC-001',
            'error',
            h3.line,
            `Subheading "${h3.heading}" is outside ## Scope.`,
            'Owner: author. Fix: move ### subheadings inside ## Scope or flatten them into prose/bullets.',
            'npm run check:issue',
            issueNumber,
          ),
        );
      }
    }

    // Required Task sections
    const problemSec = byLower.get('## problem');
    if (problemSec === undefined) {
      findings.push(
        makeFinding(
          'ISS-SEC-001',
          'error',
          null,
          'Task body is missing required "## Problem" section.',
          'Owner: author. Fix: add "## Problem" with >= 15 non-placeholder characters.',
          'npm run check:issue',
          issueNumber,
        ),
      );
    } else {
      const probTrim = problemSec.text.trim();
      if (probTrim.length < 15 || isPlaceholderToken(probTrim, schema.placeholderDenylist)) {
        findings.push(
          makeFinding(
            'ISS-SEC-001',
            'error',
            problemSec.line,
            '## Problem section has fewer than 15 non-placeholder characters.',
            'Owner: author. Fix: describe what is broken, missing, or unknown in >= 15 characters.',
            'npm run check:issue',
            issueNumber,
          ),
        );
      }
    }

    // Conditional ## Scope (ISS-SEC-002)
    const scopeRequired =
      labels.includes('rfc') || input.parent !== undefined || input.hasSubIssues === true || (input.subIssues !== undefined && input.subIssues.length > 0);
    const scopeSec = byLower.get('## scope');
    if (scopeRequired && scopeSec === undefined) {
      findings.push(
        makeFinding(
          'ISS-SEC-002',
          'error',
          null,
          '## Scope is required when --label rfc, native --parent, or sub-issues are present.',
          'Owner: author. Fix: add "## Scope" with substantive "- **Out of scope:**" bullet (>= 10 non-placeholder chars).',
          'npm run check:issue',
          issueNumber,
        ),
      );
    } else if (scopeSec !== undefined) {
      const oosMatch = /^[ \t]*[-+*][ \t]+\*\*Out of scope:\*\*[ \t]*(.*)$/im.exec(scopeSec.text);
      const oosText = oosMatch !== null ? oosMatch[1].trim() : '';
      if (oosMatch === null || oosText.length < 10 || isPlaceholderToken(oosText, schema.placeholderDenylist) || /^unrelated\s+files\.?$/i.test(oosText)) {
        findings.push(
          makeFinding(
            'ISS-SEC-002',
            'error',
            scopeSec.line,
            '## Scope requires a substantive "- **Out of scope:**" bullet (>= 10 non-placeholder chars, rejecting "unrelated files").',
            'Owner: author. Fix: add a concrete "- **Out of scope:** <excluded areas or sibling #issues>" bullet.',
            'npm run check:issue',
            issueNumber,
          ),
        );
      }
    }

    // ## Specifications and features (ISS-SEC-001 presence, ISS-SEC-002 anchor)
    const specsSec = byLower.get('## specifications and features');
    if (specsSec === undefined) {
      findings.push(
        makeFinding(
          'ISS-SEC-001',
          'error',
          null,
          'Task body is missing required "## Specifications and features" section.',
          'Owner: author. Fix: add "## Specifications and features" citing permanent IDs or "None — <reason>".',
          'npm run check:issue',
          issueNumber,
        ),
      );
    } else {
      const hasAnchor = /\bRFC-\d{4}\b|\bREQ-[A-Z]+-\d+\b|\bF-[A-Z]+-\d+\b|\bD[0-9a-f]{4}-\d{3}\b|\bdocs\/plans\/\S+|#\d+\b/.test(specsSec.text);
      const noneMatch = /None[ \t]+—[ \t]+(.+)/.exec(specsSec.text);
      const noneReason = noneMatch !== null ? noneMatch[1].trim() : '';
      const hasNoneReason = noneMatch !== null && noneReason.length >= 10 && !isPlaceholderToken(noneReason, schema.placeholderDenylist);
      if (!hasAnchor && !hasNoneReason) {
        findings.push(
          makeFinding(
            'ISS-SEC-002',
            'error',
            specsSec.line,
            '## Specifications and features lacks a permanent anchor (RFC/REQ/F/D/docs/plans/#<n>) or "None — <reason >= 10 chars>".',
            'Owner: author. Fix: cite a permanent identifier or explicit "None — <reason>" (>= 10 chars).',
            'npm run check:issue',
            issueNumber,
          ),
        );
      }
    }

    // ## Definition of done (ISS-SEC-001 presence, ISS-SEC-003 checkboxes)
    const dodSec = byLower.get('## definition of done');
    if (dodSec === undefined) {
      findings.push(
        makeFinding(
          'ISS-SEC-001',
          'error',
          null,
          'Task body is missing required "## Definition of done" section.',
          'Owner: author. Fix: add "## Definition of done" with observable checkbox items.',
          'npm run check:issue',
          issueNumber,
        ),
      );
    } else {
      dodItemCount = checkDefinitionOfDone(dodSec, input, schema, isCheckboxToggle, findings).itemCount;
    }
  } else {
    // Profile 4 (Bug/Feature): ISS-BF-001
    const problemSec = byLower.get('## problem');
    if (problemSec === undefined || problemSec.text.trim().length < 15 || isPlaceholderToken(problemSec.text, schema.placeholderDenylist)) {
      findings.push(
        makeFinding(
          'ISS-BF-001',
          'error',
          problemSec !== undefined ? problemSec.line : null,
          'Bug/Feature body requires "## Problem" with >= 15 non-placeholder characters.',
          'Owner: author. Fix: add or expand "## Problem" (>= 15 non-placeholder chars).',
          'npm run check:issue',
          issueNumber,
        ),
      );
    }

    const dodSec = byLower.get('## definition of done');
    if (input.type === 'Bug') {
      const stepsSec = byLower.get('## steps to reproduce');
      const expectedSec = byLower.get('## expected behavior') ?? byLower.get('## expected behaviour');
      const actualSec = byLower.get('## actual behavior') ?? byLower.get('## actual behaviour');
      const hasAnyRepro = stepsSec !== undefined || expectedSec !== undefined || actualSec !== undefined;

      if (hasAnyRepro || dodSec === undefined) {
        const reproChecks: Array<[string, SectionBlock | undefined]> = [
          ['## Steps to reproduce', stepsSec],
          ['## Expected behavior / ## Expected behaviour', expectedSec],
          ['## Actual behavior / ## Actual behaviour', actualSec],
        ];
        for (const [label, sec] of reproChecks) {
          if (sec === undefined || sec.text.trim().length < 10 || isPlaceholderToken(sec.text, schema.placeholderDenylist)) {
            findings.push(
              makeFinding(
                'ISS-BF-001',
                'error',
                sec !== undefined ? sec.line : null,
                `Bug body requires "${label}" (>= 10 non-placeholder chars) or "## Definition of done".`,
                `Owner: author. Fix: provide "${label}" (>= 10 non-placeholder chars) or a "## Definition of done" section.`,
                'npm run check:issue',
                issueNumber,
              ),
            );
          }
        }
      } else {
        dodItemCount = checkDefinitionOfDone(dodSec, input, schema, isCheckboxToggle, findings).itemCount;
      }
    } else if (dodSec === undefined) {
      findings.push(
        makeFinding(
          'ISS-BF-001',
          'error',
          null,
          'Feature body requires "## Definition of done" alongside "## Problem".',
          'Owner: author. Fix: add "## Definition of done" with at least one observable checkbox item.',
          'npm run check:issue',
          issueNumber,
        ),
      );
    } else {
      dodItemCount = checkDefinitionOfDone(dodSec, input, schema, isCheckboxToggle, findings).itemCount;
    }
  }

  // REQ-ISS-007(b): ISS-ANTI-001 disclaimer / mission footers (scanned on codeSpanMasked)
  for (let i = 0; i < cmLines.length; i += 1) {
    const line = cmLines[i];
    const isNoDueFooter = /^[ \t]*(?:[-*][ \t]+)?(?:\*\*)?No due date\b/i.test(line) || (line.includes('D65ce-048') && /\(D65ce-048\)\.?\s*$/.test(line));
    const isFiledByFooter = /^[ \t]*(?:[-*][ \t]+)?(?:_|\*\*)?Filed by mission\b/i.test(line);
    if (isNoDueFooter || isFiledByFooter) {
      findings.push(
        makeFinding(
          'ISS-ANTI-001',
          'error',
          i + 1,
          'Disallowed compliance-disclaimer or "Filed by mission" footer (Anti-Pattern #1).',
          'Owner: author. Fix: remove the disclaimer or mission footer; leave routine tasks without due-date commentary.',
          'npm run check:issue',
          issueNumber,
        ),
      );
    }
  }

  // REQ-ISS-007(c): ISS-DUE-001 line-anchored due dates (scanned on codeSpanMasked; waivable)
  if (!scan.waivers.has('ISS-DUE-001')) {
    for (let i = 0; i < cmLines.length; i += 1) {
      if (/^[ \t]*(?:[-*+][ \t]+)?(?:\*\*)?(?:Due|Due date|Target date|Deadline|ETA)(?:\*\*)?:(?:\*\*)?(?:[ \t]|$)/i.test(cmLines[i])) {
        findings.push(
          makeFinding(
            'ISS-DUE-001',
            'error',
            i + 1,
            'Line-anchored due date or deadline outside an Accepted D65ce-055 waiver (D65ce-048).',
            'Owner: author. Fix: remove the due date line, or add `<!-- issue-lint-allow: ISS-DUE-001 reason="Accepted D65ce-055 ..." -->` for an approved deadline.',
            'npm run check:issue',
            issueNumber,
          ),
        );
      }
    }
  }

  // REQ-ISS-007(e): ISS-ANTI-004 uncaveated Proposed/Superseded/Rejected RFCs & quarantined CSVs (on commentStripped; waivable)
  if (!scan.waivers.has('ISS-ANTI-004')) {
    const hasD8326Hold =
      scan.commentStripped.includes('D8326-023') &&
      /^>[ \t]*\*\*Status:[ \t]+(?:Quarantined|Superseded)[ \t]+\(`?D8326-023`?\)\*\*[ \t]+—/m.test(scan.commentStripped);

    for (let i = 0; i < csLines.length; i += 1) {
      const line = csLines[i];

      // 1) RFC-NNNN lookup
      if (line.includes('RFC-')) {
        for (const m of line.matchAll(/\bRFC-(\d{4})\b/g)) {
          const num = m[1];
          const rfcStatus = rfcStatusMap.get(num);
          if (rfcStatus === 'Proposed' || rfcStatus === 'Superseded' || rfcStatus === 'Rejected') {
            const idx = m.index ?? 0;
            const winStart = Math.max(0, idx - 80);
            const winEnd = Math.min(line.length, idx + m[0].length + 80);
            const windowText = line.slice(winStart, winEnd);
            if (!/\b(?:Proposed|audit|Superseded|Rejected)\b/i.test(windowText)) {
              findings.push(
                makeFinding(
                  'ISS-ANTI-004',
                  'error',
                  i + 1,
                  `${m[0]} is ${rfcStatus} and lacks an adjacent status or audit caveat within 80 characters on the same line.`,
                  `Owner: author. Fix: mark ${m[0]} with "(${rfcStatus} — audit before use)" on the same line or cite an Accepted RFC.`,
                  'npm run check:issue',
                  issueNumber,
                ),
              );
            }
          }
        }
      }

      // 2) Quarantined 357-*.csv / 357-<name>.csv
      if (line.includes('357-') && (line.includes('.csv') || line.includes('.CSV'))) {
        quarantinedRe.lastIndex = 0;
        if (quarantinedRe.test(line)) {
          const hasLineCaveat = caveatRe.test(line);
          if (!hasLineCaveat || !hasD8326Hold) {
            findings.push(
              makeFinding(
                'ISS-ANTI-004',
                'error',
                i + 1,
                'Quarantined 357-*.csv artifact citation lacks both a same-line caveat and a document-level D8326-023 hold blockquote.',
                'Owner: author. Fix: remove the quarantined CSV reference or add both the same-line caveat and D8326-023 hold blockquote.',
                'npm run check:issue',
                issueNumber,
              ),
            );
          }
        }
      }
    }
  }

  // REQ-ISS-009: ISS-DEP-001 prose dependency lines (scanned on commentStripped)
  for (let i = 0; i < csLines.length; i += 1) {
    if (/^[ \t]*(?:[-*+][ \t]+)?(?:\*\*)?(?:Blocked by|Blocks|Depends on|Parent|Sub-issues)(?:\*\*)?:(?:\*\*)?(?:[ \t]|$)/i.test(csLines[i])) {
      findings.push(
        makeFinding(
          'ISS-DEP-001',
          'error',
          i + 1,
          'Prose dependency line is disallowed; native GitHub links are the sole dependency graph (P17).',
          'Owner: author. Fix: remove the prose dependency line and run `gh issue edit <n> --add-blocked-by / --add-blocking / --parent`.',
          'npm run check:issue',
          issueNumber,
        ),
      );
    }
  }

  // REQ-ISS-007(f): ISS-PRV-001 Agent-Session footer (on commentStripped)
  let lastNonEmptyIdx = csLines.length - 1;
  while (lastNonEmptyIdx >= 0 && BLANK_LINE_RE.test(csLines[lastNonEmptyIdx])) lastNonEmptyIdx -= 1;

  let foundValidEndSession = false;
  let foundAnySessionLine = false;
  for (let i = 0; i < csLines.length; i += 1) {
    const line = csLines[i];
    if (/^Agent-Session:/i.test(line)) {
      foundAnySessionLine = true;
      const m = /^Agent-Session:[ \t]+([A-Za-z0-9][A-Za-z0-9._-]{15,127})[ \t]*$/.exec(line);
      if (m === null || m[1].includes('..') || i !== lastNonEmptyIdx) {
        findings.push(
          makeFinding(
            'ISS-PRV-001',
            'error',
            i + 1,
            'Malformed or misplaced Agent-Session footer (must appear as the last non-empty line, 16-128 safe chars, zero "..").',
            'Owner: author. Fix: place `Agent-Session: <full-session-id>` on the final non-empty line of the body.',
            'npm run check:issue',
            issueNumber,
          ),
        );
      } else {
        foundValidEndSession = true;
      }
    }
  }

  if (!foundAnySessionLine && !foundValidEndSession) {
    if (input.requireAgentSession === true) {
      findings.push(
        makeFinding(
          'ISS-PRV-001',
          'error',
          null,
          'Missing required Agent-Session: footer under --require-agent-session.',
          'Owner: author. Fix: append `Agent-Session: <full-session-id>` as the final line of the body.',
          'npm run check:issue',
          issueNumber,
        ),
      );
    } else if (input.mode === 'actions') {
      findings.push(
        makeFinding(
          'ISS-PRV-001',
          'warning',
          null,
          'Agent-Session: footer is absent (optional for manual human issues pending D7141-084).',
          'Owner: author. Fix: if authored by an agent, append `Agent-Session: <full-session-id>` as the final line.',
          'npm run check:issue',
          issueNumber,
        ),
      );
    }
  }

  // ---- REQ-ISS-008: Advisory warnings ISS-W2 to ISS-W5 (ISS-W1 already checked above) ----
  const warnRetest = input.strict === true ? 'npm run check:issue -- --strict' : 'npm run check:issue';
  const bodyLen = normalizeLf(body).trim().length;

  // ISS-W2
  if (bodyLen > 5_000) {
    findings.push(
      makeFinding(
        'ISS-W2',
        'warning',
        null,
        `Body length is ${bodyLen} chars (> 5,000 chars strong split/plan threshold, D40ff-011).`,
        'Owner: author. Fix: tighten prose, split sub-issues via --parent, or move implementation plans to docs/plans/<issue>-<slug>.md.',
        warnRetest,
        issueNumber,
      ),
    );
  } else if (bodyLen > 3_000) {
    findings.push(
      makeFinding(
        'ISS-W2',
        'warning',
        null,
        `Body length is ${bodyLen} chars (> 3,000 chars advisory threshold).`,
        'Owner: author. Fix: tighten prose or move plan detail to docs/plans/<issue>-<slug>.md.',
        warnRetest,
        issueNumber,
      ),
    );
  } else if (profile === 3 && !labels.includes('rfc') && bodyLen > 2_000 && !byLower.has('## scope')) {
    findings.push(
      makeFinding(
        'ISS-W2',
        'warning',
        null,
        `Profile 3 non-rfc Task body is ${bodyLen} chars (> 2,000 chars) without ## Scope.`,
        'Owner: author. Fix: add ## Scope with explicit in-scope/out-of-scope boundaries or tighten the body.',
        warnRetest,
        issueNumber,
      ),
    );
  }

  if (dodItemCount > 7) {
    findings.push(
      makeFinding(
        'ISS-W2',
        'warning',
        byLower.get('## definition of done')?.line ?? null,
        `## Definition of done has ${dodItemCount} checkbox items (> 7 advisory cap).`,
        'Owner: author. Fix: consolidate criteria or split into sub-issues via --parent.',
        warnRetest,
        issueNumber,
      ),
    );
  }

  // ISS-W3: >= 5 consecutive numbered items in ## Problem or ## Scope; raw repo path line pins
  for (const secKey of ['## problem', '## scope'] as const) {
    const sec = byLower.get(secKey);
    if (sec === undefined) continue;
    const secLines = sec.text.split('\n');
    let run = 0;
    let runStartLine = sec.line;
    let flaggedRun = false;
    for (let i = 0; i < secLines.length; i += 1) {
      const l = secLines[i];
      if (/^[ \t]*\d+[.)][ \t]+\S/.test(l)) {
        if (run === 0) runStartLine = sec.line + 1 + i;
        run += 1;
        if (run >= 5 && !flaggedRun) {
          flaggedRun = true;
          findings.push(
            makeFinding(
              'ISS-W3',
              'warning',
              runStartLine,
              `${sec.heading} contains >= 5 consecutive numbered execution steps (Anti-Pattern #2).`,
              'Owner: author. Fix: move step-by-step execution plans to docs/plans/<issue>-<slug>.md.',
              warnRetest,
              issueNumber,
            ),
          );
        }
      } else if (!BLANK_LINE_RE.test(l)) {
        run = 0;
      }
    }
  }

  const linePinRe = /(?:tools|packages|apps|docs|rfcs|agents|scripts|fixtures|\.github)\/[A-Za-z0-9._/-]+(?:(?::\d+|#L\d+)(?!\w)|[ \t]+line[ \t]+\d+\b)/i;
  for (let i = 0; i < csLines.length; i += 1) {
    if (csLines[i].includes('/') && linePinRe.test(csLines[i])) {
      findings.push(
        makeFinding(
          'ISS-W3',
          'warning',
          i + 1,
          'Body pins raw repository file line numbers instead of symbols or headings.',
          'Owner: author. Fix: cite symbol names or heading anchors instead of volatile line numbers.',
          warnRetest,
          issueNumber,
        ),
      );
      break;
    }
  }

  // ISS-W4: dodForkPatterns inside ## Definition of done
  const dodForWarn = byLower.get('## definition of done');
  if (dodForWarn !== undefined) {
    const dodLines = dodForWarn.text.split('\n');
    for (let i = 0; i < dodLines.length; i += 1) {
      const dodLine = dodLines[i];
      const dodLower = dodLine.toLowerCase();
      for (const re of dodForkRes) {
        if (re.source.includes('decision') && !dodLower.includes('decision')) continue;
        if (re.source.includes('whether') && !dodLower.includes('whether')) continue;
        if (re.test(dodLine)) {
          findings.push(
            makeFinding(
              'ISS-W4',
              'warning',
              dodForWarn.line + 1 + i,
              'Definition of done contains an unresolved fork phrase (e.g. "TBD whether" or "or record ... decision").',
              'Owner: author. Fix: resolve the open fork in session and state one concrete deliverable.',
              warnRetest,
              issueNumber,
            ),
          );
          break;
        }
      }
    }
  }

  // ISS-W5: prose calendar deadlines (title length 91-100 checked in lintIssue so edit-title/create share it)
  for (let i = 0; i < cmLines.length; i += 1) {
    if (cmLines[i].includes('-') && /(?:ship|complete|due)\s+by\s+\d{4}-\d{2}-\d{2}\b/i.test(cmLines[i])) {
      findings.push(
        makeFinding(
          'ISS-W5',
          'warning',
          i + 1,
          'Body contains a prose calendar deadline ("ship/complete/due by YYYY-MM-DD").',
          'Owner: author. Fix: remove unapproved calendar dates and rely on milestones (D65ce-048).',
          warnRetest,
          issueNumber,
        ),
      );
    }
  }

  return { findings };
}

function checkCliDependencyEdges(input: IssueLintInput, findings: IssueLintFinding[]): void {
  const num = input.issueNumber;
  const blockedBy = input.blockedBy ?? [];
  const blocking = input.blocking ?? [];
  const subIssues = input.subIssues ?? [];

  if (num !== undefined) {
    if (blockedBy.includes(num) || blocking.includes(num) || input.parent === num || subIssues.includes(num)) {
      findings.push(
        makeFinding(
          'ISS-DEP-001',
          'error',
          null,
          `Issue #${num} references itself in a native dependency flag (self-edge).`,
          'Owner: author. Fix: remove the self-referencing --blocked-by / --blocking / --parent / --sub-issue edge.',
          'npm run check:issue',
          num,
        ),
      );
    }
  }

  const blockingSet = new Set(blocking);
  for (const id of blockedBy) {
    if (blockingSet.has(id)) {
      findings.push(
        makeFinding(
          'ISS-DEP-001',
          'error',
          null,
          `Contradictory dependency pair: issue is both --blocked-by #${id} and --blocking #${id}.`,
          'Owner: author. Fix: keep only the valid direction of the dependency edge.',
          'npm run check:issue',
          num,
        ),
      );
    }
  }
}

/** Validates one GitHub issue against the RFC-0041 author-conditional schema. */
export function lintIssue(input: IssueLintInput): IssueLintResult {
  const root = input.root ?? REPO_ROOT;
  const compiled = getCompiledSchemas(root);
  const { ref004102, ref004105, managedLabels } = compiled.schemas;
  const stderrNotices: string[] = input.eventNotices !== undefined ? [...input.eventNotices] : [];
  const findings: IssueLintFinding[] = [];
  const issueNumber = input.issueNumber;

  const { profile, authorClass, producer } = classifyProfile(input, ref004105, stderrNotices);

  // ---- Step 1 (ALL profiles 1-5, unconditional, never waived, never diff-ratcheted) ----
  if (input.title !== undefined) {
    for (const p11 of scanP11(input.title)) {
      findings.push(
        makeFinding(
          'ISS-P11-001',
          'error',
          null,
          `Title: ${p11.message} (sha256:${p11.sha})`,
          'Owner: author. Fix: remove private email, path, secret, unmarked transcript, or disallowed control/bidi characters from the title.',
          'npm run check:issue',
          issueNumber,
        ),
      );
    }
  }
  if (input.body !== undefined) {
    for (const p11 of scanP11(input.body)) {
      findings.push(
        makeFinding(
          'ISS-P11-001',
          'error',
          p11.line,
          `${p11.message} (sha256:${p11.sha})`,
          'Owner: author. Fix: remove private email, path, secret, unmarked transcript, or disallowed control/bidi characters from the body.',
          'npm run check:issue',
          issueNumber,
        ),
      );
    }
  }

  // ---- Profile 1: External contributor (universal checks only, never Step 2) ----
  if (profile === 1) {
    const checkTitle = !(input.mode === 'edit' && input.title === undefined);
    if (checkTitle) {
      const t = input.title?.trim() ?? '';
      if (t.length === 0 || t.length > 256) {
        findings.push(
          makeFinding(
            'ISS-UNI-001',
            'error',
            null,
            `External issue title must be 1-256 characters (got ${t.length}).`,
            'Owner: author. Fix: supply a clear non-empty title <= 256 characters.',
            'npm run check:issue',
            issueNumber,
          ),
        );
      }
    }
    if (input.mode !== 'edit-title') {
      const b = input.body?.trim() ?? '';
      if (b.length < 15 || isPlaceholderToken(b, ref004105.placeholderDenylist)) {
        findings.push(
          makeFinding(
            'ISS-UNI-002',
            'error',
            1,
            'Issue body must contain at least 15 non-placeholder characters describing the problem.',
            'Owner: author. Fix: describe the problem in at least 15 non-placeholder characters.',
            'npm run check:issue',
            issueNumber,
          ),
        );
      }
    }
    return finalizeResult(profile, authorClass, findings, stderrNotices, input.strict === true);
  }

  // ---- Profile 2: Maintainer web-form intake ----
  if (profile === 2) {
    const checkTitle = !(input.mode === 'edit' && input.title === undefined);
    if (checkTitle) {
      const t = input.title?.trim() ?? '';
      if (t.length === 0 || t.length > 256) {
        findings.push(
          makeFinding(
            'ISS-UNI-001',
            'error',
            null,
            `Issue title must be 1-256 characters (got ${t.length}).`,
            'Owner: author. Fix: supply a clear non-empty title <= 256 characters.',
            'npm run check:issue',
            issueNumber,
          ),
        );
      }
    }
    if (input.mode !== 'edit-title' && input.body !== undefined) {
      checkWebFormBody(input.body, input.type, ref004102, ref004105, issueNumber, findings);
    }
    return finalizeResult(profile, authorClass, findings, stderrNotices, input.strict === true);
  }

  // ---- Profiles 3, 4, 5: Internal issues ----
  const cutover = ref004105.issueSchemaCutover;
  const isLegacy = issueNumber !== undefined && issueNumber <= cutover && input.mode !== 'create';

  checkMetadata(input, profile, producer, ref004105, managedLabels, isLegacy, findings);
  if (profile === 3 || profile === 4) {
    checkCliDependencyEdges(input, findings);

    // ISS-W5 title length 91..100 warning (non-legacy or when title changed)
    const warnRetest = input.strict === true ? 'npm run check:issue -- --strict' : 'npm run check:issue';
    const checkTitleWarn = input.title !== undefined && (!isLegacy || input.mode === 'edit-title' || input.changesTitleFrom !== undefined);
    if (checkTitleWarn && input.title !== undefined) {
      const tLen = input.title.trim().length;
      if (tLen >= 91 && tLen <= 100) {
        findings.push(
          makeFinding(
            'ISS-W5',
            'warning',
            null,
            `Issue title length is ${tLen} chars (91-100 char warning band).`,
            'Owner: author. Fix: tighten the title to <= 90 characters.',
            warnRetest,
            issueNumber,
          ),
        );
      }
    }
  }

  // edit-title skips body checks completely.
  if (input.mode === 'edit-title') {
    return finalizeResult(profile, authorClass, findings, stderrNotices, input.strict === true);
  }

  const body = input.body;
  if (body === undefined) {
    return finalizeResult(profile, authorClass, findings, stderrNotices, input.strict === true);
  }

  const priorBody = input.priorBody ?? input.changesBodyFrom;
  const checkboxToggle = priorBody !== undefined && isCheckboxOnlyToggle(priorBody, body);
  const rfcStatus = loadRfcStatusMap(root);
  stderrNotices.push(...rfcStatus.notices);
  const rfcStatusMap = rfcStatus.map;

  if (isLegacy) {
    // Metadata-only / title-only webhook: do NOT treat prior body as empty.
    if (input.mode === 'actions' && input.changesBodyFrom === undefined && input.action !== 'opened') {
      return finalizeResult(profile, authorClass, findings, stderrNotices, input.strict === true);
    }

    // Checkbox-only toggle on legacy issue: exempt Step 2 structural checks (Step 1 P11 already ran).
    if (checkboxToggle) {
      return finalizeResult(profile, authorClass, findings, stderrNotices, input.strict === true);
    }

    // Substantive body edit WITH prior body: multiset diff ratchet on Step 2 errors.
    if (priorBody !== undefined) {
      const beforeEval = evaluateStep2Body(priorBody, profile, producer, input, compiled, rfcStatusMap, false);
      const afterEval = evaluateStep2Body(body, profile, producer, input, compiled, rfcStatusMap, false);

      const beforeCounts = new Map<string, number>();
      for (const f of beforeEval.findings) {
        if (f.severity === 'error') beforeCounts.set(f.ruleId, (beforeCounts.get(f.ruleId) ?? 0) + 1);
      }
      const afterCounts = new Map<string, number>();
      for (const f of afterEval.findings) {
        if (f.severity === 'error') afterCounts.set(f.ruleId, (afterCounts.get(f.ruleId) ?? 0) + 1);
      }

      for (const f of afterEval.findings) {
        if (f.severity !== 'error') continue;
        const afterN = afterCounts.get(f.ruleId) ?? 0;
        const beforeN = beforeCounts.get(f.ruleId) ?? 0;
        if (afterN > beforeN) findings.push(f);
      }
      return finalizeResult(profile, authorClass, findings, stderrNotices, input.strict === true);
    }

    // Offline --mode edit without --prior-body-file on legacy issue:
    // enforce HARD_OFFLINE_LEGACY_RULES, downgrade missing Task H2s/structure to advisory warnings.
    const evalRes = evaluateStep2Body(body, profile, producer, input, compiled, rfcStatusMap, false);
    for (const f of evalRes.findings) {
      if (f.severity === 'error' && !HARD_OFFLINE_LEGACY_RULES.has(f.ruleId)) {
        findings.push(
          makeFinding(
            f.ruleId,
            'warning',
            f.line,
            `Legacy issue (#${issueNumber} <= cutover ${cutover}): ${f.found}`,
            'Owner: author. Fix: add missing REQ-ISS-006 sections when editing this legacy issue body.',
            'npm run check:issue',
            issueNumber,
          ),
        );
      } else {
        findings.push(f);
      }
    }
    return finalizeResult(profile, authorClass, findings, stderrNotices, input.strict === true);
  }

  // Post-cutover (or create): full Step 2 enforcement.
  const step2 = evaluateStep2Body(body, profile, producer, input, compiled, rfcStatusMap, checkboxToggle);
  findings.push(...step2.findings);
  return finalizeResult(profile, authorClass, findings, stderrNotices, input.strict === true);
}

function finalizeResult(
  profile: 1 | 2 | 3 | 4 | 5,
  authorClass: 'internal' | 'external',
  findings: IssueLintFinding[],
  stderrNotices: string[],
  strict: boolean,
): IssueLintResult {
  const hasError = findings.some((f) => f.severity === 'error');
  const hasWarning = findings.some((f) => f.severity === 'warning');
  const failed = hasError || (strict && hasWarning);
  return {
    schemaVersion: 1,
    status: failed ? 'fail' : 'pass',
    exitCode: failed ? 1 : 0,
    profile,
    authorClass,
    findings,
    stderrNotices,
  };
}

// ------------------------------------------------------------------ Actions event parsing & CLI

export interface ParsedActionsEvent {
  issueNumber: number;
  input: IssueLintInput;
}

/** Reads and parses a bounded (<= 2 MiB) GitHub Actions `issues` webhook JSON event file. */
export function parseActionsEventFile(eventFile: string, root: string): { ok: true; event: ParsedActionsEvent } | { ok: false; message: string } {
  const readRes = readFileBoundedStrict(eventFile, MAX_EVENT_BYTES);
  if (!readRes.ok) {
    return { ok: false, message: `cannot read --event-file (${readRes.kind}: ${readRes.message})` };
  }
  let parsed: unknown;
  try {
    parsed = JSON.parse(readRes.text);
  } catch (err) {
    return { ok: false, message: `invalid JSON in --event-file: ${err instanceof Error ? err.message : String(err)}` };
  }
  if (!isObj(parsed) || !isObj(parsed.issue)) {
    return { ok: false, message: 'event payload must be a JSON object containing an "issue" object' };
  }

  const issue = parsed.issue;
  const issueNum = issue.number;
  if (typeof issueNum !== 'number' || !Number.isInteger(issueNum) || issueNum <= 0) {
    return { ok: false, message: 'event.issue.number must be a positive integer' };
  }

  // Strictly use event.issue.author_association and event.issue.user.login (never event.sender).
  const authorAssociation = typeof issue.author_association === 'string' ? issue.author_association : undefined;
  const userObj = isObj(issue.user) ? issue.user : undefined;
  const authorLogin = typeof userObj?.login === 'string' ? userObj.login : undefined;

  const typeObj = isObj(issue.type) ? issue.type : null;
  const issueType = typeof typeObj?.name === 'string' ? typeObj.name : null;

  const msObj = isObj(issue.milestone) ? issue.milestone : null;
  const milestone = typeof msObj?.title === 'string' ? msObj.title : null;
  const milestoneDueOn = typeof msObj?.due_on === 'string' ? msObj.due_on : null;

  const labels: string[] = [];
  const eventNotices: string[] = [];
  if (issue.labels !== undefined) {
    if (!Array.isArray(issue.labels)) {
      eventNotices.push(
        'Warning: webhook event.issue.labels is non-array; defaulting to an empty label list (REQ-HRN-071). ' +
          'Owner: repo-check maintainer. Fix: inspect webhook issue.labels payload shape. Retest: npm run check:issue.',
      );
    } else {
      let skippedLabels = 0;
      for (const l of issue.labels) {
        if (typeof l === 'string' && l !== '') labels.push(l);
        else if (isObj(l) && typeof l.name === 'string' && l.name !== '') labels.push(l.name);
        else skippedLabels += 1;
      }
      if (skippedLabels > 0) {
        eventNotices.push(
          `Warning: skipped ${skippedLabels} malformed webhook issue.labels ${skippedLabels === 1 ? 'entry' : 'entries'} (REQ-HRN-071). ` +
            'Owner: repo-check maintainer. Fix: inspect webhook issue.labels payload entries. Retest: npm run check:issue.',
        );
      }
    }
  }

  const action = typeof parsed.action === 'string' ? parsed.action : undefined;
  const changesObj = isObj(parsed.changes) ? parsed.changes : undefined;
  const changesBodyObj = isObj(changesObj?.body) ? changesObj.body : undefined;
  const changesTitleObj = isObj(changesObj?.title) ? changesObj.title : undefined;
  const changesBodyFrom = typeof changesBodyObj?.from === 'string' ? changesBodyObj.from : undefined;
  const changesTitleFrom = typeof changesTitleObj?.from === 'string' ? changesTitleObj.from : undefined;
  const subSummary = isObj(issue.sub_issues_summary) ? issue.sub_issues_summary : undefined;
  const hasSubIssues = typeof subSummary?.total === 'number' && subSummary.total > 0;

  return {
    ok: true,
    event: {
      issueNumber: issueNum,
      input: {
        mode: 'actions',
        root,
        issueNumber: issueNum,
        title: typeof issue.title === 'string' ? issue.title : '',
        body: typeof issue.body === 'string' ? issue.body : '',
        type: issueType,
        milestone,
        milestoneDueOn,
        labels,
        authorAssociation,
        authorLogin,
        action,
        changesBodyFrom,
        changesTitleFrom,
        hasSubIssues,
        removeMilestone: action === 'demilestoned',
        ...(eventNotices.length > 0 ? { eventNotices } : {}),
      },
    },
  };
}

function parsePositiveInt(raw: string | undefined, flag: string): { ok: true; value: number } | { ok: false; message: string } {
  if (raw === undefined || !/^[1-9]\d*$/.test(raw)) {
    return { ok: false, message: `${flag} requires a positive integer (got "${raw ?? '(none)'}")` };
  }
  return { ok: true, value: Number(raw) };
}

function formatHumanFindings(findings: readonly IssueLintFinding[]): string {
  const lines: string[] = [];
  for (const f of findings) {
    const loc = f.line !== null ? ` (line ${f.line})` : '';
    const num = f.issueNumber !== undefined ? ` #${f.issueNumber}` : '';
    lines.push(`[${f.severity.toUpperCase()}] ${f.ruleId}${num}${loc}`);
    lines.push(`  Found: ${redactP11(f.found)}`);
    lines.push(`  Fix: ${redactP11(f.fix)}`);
    lines.push(`  Retest: ${f.retest}`);
  }
  return `${lines.join('\n')}\n`;
}

export async function runCli(
  argv: readonly string[],
  deps?: {
    io?: { stdout?: (s: string) => void; stderr?: (s: string) => void };
    stdin?: AsyncIterable<Buffer | Uint8Array | string>;
    env?: NodeJS.ProcessEnv;
    cwd?: string;
  },
): Promise<number> {
  const out = deps?.io?.stdout ?? ((s: string) => process.stdout.write(s));
  const err = deps?.io?.stderr ?? ((s: string) => process.stderr.write(s));

  const failUsage = (msg: string): number => {
    err(`check:issue: ${stripAnsiAndT8(msg)}. Owner: author. Fix: check CLI flags and inputs. Retest: npm run check:issue.\n`);
    return 2;
  };

  let mode: 'create' | 'edit' | 'edit-title' | 'actions' = 'create';
  let bodyFile: string | undefined;
  let priorBodyFile: string | undefined;
  let eventFile: string | undefined;
  let root = REPO_ROOT;
  let issueNumber: number | undefined;
  let issueType: string | undefined;
  let milestone: string | undefined;
  let title: string | undefined;
  const labels: string[] = [];
  const blockedBy: number[] = [];
  const blocking: number[] = [];
  const subIssues: number[] = [];
  let parent: number | undefined;
  let hasSubIssues = false;
  let removeMilestone = false;
  let removeType = false;
  let requireAgentSession = false;
  let strict = false;
  let jsonMode = false;

  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === '--help' || arg === '-h') {
      out(USAGE);
      return 0;
    }
    if (DISALLOWED_CLI_FLAGS.has(arg)) {
      return failUsage(`ISS-CLI-001: disallowed flag "${arg}"; write bodies to a file and pass --body-file <path>`);
    }
    if (arg === '--mode') {
      const val = argv[++i];
      if (val !== 'create' && val !== 'edit' && val !== 'edit-title' && val !== 'actions') {
        return failUsage(`invalid --mode "${val ?? '(none)'}" (expected create, edit, edit-title, or actions)`);
      }
      mode = val;
    } else if (arg === '--body-file') {
      const val = argv[++i];
      if (val === undefined || val === '') return failUsage('--body-file requires a path or "-"');
      bodyFile = val;
    } else if (arg === '--prior-body-file') {
      const val = argv[++i];
      if (val === undefined || val === '') return failUsage('--prior-body-file requires a path');
      priorBodyFile = val;
    } else if (arg === '--event-file') {
      const val = argv[++i];
      if (val === undefined || val === '') return failUsage('--event-file requires a path');
      eventFile = val;
    } else if (arg === '--root') {
      const val = argv[++i];
      if (val === undefined || val === '') return failUsage('--root requires a directory path');
      root = path.resolve(val);
    } else if (arg === '--issue-number') {
      const parsed = parsePositiveInt(argv[++i], '--issue-number');
      if (!parsed.ok) return failUsage(parsed.message);
      issueNumber = parsed.value;
    } else if (arg === '--type') {
      const val = argv[++i];
      if (val === undefined) return failUsage('--type requires a value');
      issueType = val;
    } else if (arg === '--milestone') {
      const val = argv[++i];
      if (val === undefined) return failUsage('--milestone requires a value');
      milestone = val;
    } else if (arg === '--title') {
      const val = argv[++i];
      if (val === undefined) return failUsage('--title requires a value');
      title = val;
    } else if (arg === '--label') {
      const val = argv[++i];
      if (val === undefined || val === '') return failUsage('--label requires a value');
      labels.push(val);
    } else if (arg === '--blocked-by') {
      const parsed = parsePositiveInt(argv[++i], '--blocked-by');
      if (!parsed.ok) return failUsage(parsed.message);
      blockedBy.push(parsed.value);
    } else if (arg === '--blocking') {
      const parsed = parsePositiveInt(argv[++i], '--blocking');
      if (!parsed.ok) return failUsage(parsed.message);
      blocking.push(parsed.value);
    } else if (arg === '--parent') {
      const parsed = parsePositiveInt(argv[++i], '--parent');
      if (!parsed.ok) return failUsage(parsed.message);
      parent = parsed.value;
    } else if (arg === '--sub-issue') {
      const parsed = parsePositiveInt(argv[++i], '--sub-issue');
      if (!parsed.ok) return failUsage(parsed.message);
      subIssues.push(parsed.value);
    } else if (arg === '--has-sub-issues') {
      hasSubIssues = true;
    } else if (arg === '--remove-milestone') {
      removeMilestone = true;
    } else if (arg === '--remove-type') {
      removeType = true;
    } else if (arg === '--require-agent-session') {
      requireAgentSession = true;
    } else if (arg === '--strict') {
      strict = true;
    } else if (arg === '--json') {
      jsonMode = true;
    } else {
      return failUsage(`unknown option "${arg}"`);
    }
  }

  let lintInput: IssueLintInput;

  if (mode === 'actions') {
    if (eventFile === undefined) return failUsage('--mode actions requires --event-file <path>');
    const evRes = parseActionsEventFile(eventFile, root);
    if (!evRes.ok) return failUsage(evRes.message);
    lintInput = { ...evRes.event.input, strict };
  } else {
    let body: string | undefined;
    if (bodyFile !== undefined) {
      const readRes =
        bodyFile === '-' ? await readStdinBoundedStrict(MAX_BODY_BYTES, deps?.stdin ?? process.stdin) : readFileBoundedStrict(bodyFile, MAX_BODY_BYTES);
      if (!readRes.ok) return failUsage(`cannot read --body-file (${readRes.kind}: ${readRes.message})`);
      body = readRes.text;
    }

    let priorBody: string | undefined;
    if (priorBodyFile !== undefined) {
      const readRes = readFileBoundedStrict(priorBodyFile, MAX_BODY_BYTES);
      if (!readRes.ok) return failUsage(`cannot read --prior-body-file (${readRes.kind}: ${readRes.message})`);
      priorBody = readRes.text;
    }

    if (mode === 'edit-title' && title === undefined) {
      return failUsage('--mode edit-title requires --title <text>');
    }

    lintInput = {
      mode,
      root,
      body,
      priorBody,
      title,
      type: issueType,
      milestone,
      labels,
      blockedBy,
      blocking,
      parent,
      subIssues,
      hasSubIssues,
      issueNumber,
      removeMilestone,
      removeType,
      requireAgentSession,
      strict,
    };
  }

  let result: IssueLintResult;
  try {
    result = lintIssue(lintInput);
  } catch (e) {
    const safeMsg = redactP11(e instanceof Error ? e.message : String(e)).slice(0, 300);
    err(
      `check:issue: internal error in tools/repo-check (${safeMsg}). Owner: repo-check maintainer. Fix: verify REF-0041-02/REF-0041-05 and .github/settings.json. Retest: npm run check.\n`,
    );
    return 3;
  }

  for (const notice of result.stderrNotices) {
    err(`${notice}\n`);
  }

  if (jsonMode) {
    const payload = {
      schemaVersion: result.schemaVersion,
      status: result.status,
      profile: result.profile,
      authorClass: result.authorClass,
      findings: result.findings,
    };
    out(`${JSON.stringify(payload, null, 2)}\n`);
  } else if (result.findings.length > 0) {
    err(formatHumanFindings(result.findings));
  } else {
    out(`check:issue: OK (profile ${result.profile})\n`);
  }

  return result.exitCode;
}

if (process.argv[1] !== undefined && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  runCli(process.argv.slice(2))
    .then((code) => {
      process.exitCode = code;
    })
    .catch((e: unknown) => {
      const safeMsg = redactP11(e instanceof Error ? e.message : String(e)).slice(0, 300);
      process.stderr.write(
        `check:issue: internal error in tools/repo-check (${safeMsg}). Owner: repo-check maintainer. Fix: inspect tools/repo-check/src/issue-lint.ts. Retest: npm run check.\n`,
      );
      process.exitCode = 3;
    });
}
