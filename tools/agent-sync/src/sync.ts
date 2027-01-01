// Harness artifact generator and checker: REQ-HRN-005, 006, 015, 027, 041,
// 043, 046..052, 058, 059, 066, 069, 186..189, 250..253, 265, 268..270, 272,
// 276, 280, 283, 284, 289, 293, 294..296 (RFC-0005), REQ-GOV-070, REQ-GOV-079
// (RFC-0040) and REQ-AGT-001..003, 005..008 (RFC-0044). Plain Node 26 built-ins only.

import { execFileSync, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { validateGateModes } from '../../agent-gates/src/review.ts';
import { hasDisallowedCodePoint, stripDisallowedCodePoints } from '../../governance/src/frontmatter.ts';
import { isMacosMetadata } from '../../repo-check/src/macos-metadata.ts';
import { CODEX_AGENTS, CODEX_HOOKS, CODEX_POLICY, checkCodexPaths, codexBindings, codexReviewer } from './codex.ts';
import { buildHarnessMatrix, checkHarnessMatrixColumns, HARNESS_MATRIX_PATH } from './harness-matrix.ts';
import { classifyProfileTotal, OverflowRecord, overBoundError, overBudgetWarning, researchSummaryWarning } from './overflows.ts';

export { classifyProfileTotal } from './overflows.ts';

const REPO_ROOT = path.resolve(import.meta.dirname, '..', '..', '..');

const ALWAYS_LOADED_SOFT_BUDGET = 36_000;
const AGY_RULE_MAX_BYTES = 24_000;
const AREA_BODY_MAX_CHARS = 4_000;
const PROFILE_BODY_MAX_CHARS = 2_000;
const RESEARCH_SUMMARY_MAX = 8_000;
const ACTIVE_RANGE_MAX_SPAN = 10_000;
const VALID_RFC_STATUSES: ReadonlySet<string> = new Set(['Proposed', 'Accepted', 'Implemented', 'Superseded', 'Rejected']);
const CANONICAL_DOMAIN_RE = /^[A-Z]+$/;
const REQ_ID_RE = /^REQ-[A-Z]+-\d{3,}$/;
const REQ_PARTS_RE = /^(REQ-[A-Z]+)-(\d{3,})$/;
const AREA_RULES: readonly string[] = [
  'ingest',
  'store',
  'provenance',
  'search',
  'files-logging',
  'exports',
  'ui',
  'cli',
  'updates',
  'app-security',
  'build',
  'harness',
  'tests',
  'rfcs',
];
const AREA_RULE_SET = new Set(AREA_RULES);
const REQUIRED_PROFILES: readonly string[] = [
  'session-commander',
  'mission-commander',
  'rfc-writer',
  'rfc-reviewer',
  'code-agent',
  'code-reviewer',
  'compliance-verifier',
  'doc-reviewer',
  'researcher',
];
const PROFILE_PLACEHOLDERS = new Set(['{area}', '{rfc}', '{brief}', '{named}', '{diff}', '{file}']);
const REQUIRED_SKILLS: readonly string[] = ['verify', 'tdd', 'rfc-reviewer'];
const REQUIRED_PROMPTS: readonly string[] = ['agents/prompts/compliance-verifier.md', 'agents/prompts/rfc-writer.md'];
const FULL_MODE_REQUIRED_PROMPTS: readonly string[] = ['agents/prompts/rfc-reviewer.md'];
const SKIP_WALK_DIRS = new Set(['node_modules', '.git', '.scratch', '.aitools']);

/** Generated directories checked for stale or unmanaged files (REQ-HRN-006). */
const GENERATED_DIRS: readonly string[] = [
  '.agents/rules',
  '.agents/agents',
  '.agents/skills',
  '.claude/rules',
  '.claude/agents',
  '.claude/skills',
  '.cursor/rules',
  '.cursor/agents',
  '.grok/agents',
  '.opencode/agents',
];

export type HarnessName = 'claude' | 'cursor' | 'antigravity';

export type CountedFile = {
  path: string;
  chars: number;
};

export type HarnessBudget = {
  total: number;
  files: CountedFile[];
};

export type AlwaysLoadedStats = Record<HarnessName, HarnessBudget>;

export type SyncResult = {
  ok: boolean;
  errors: string[];
  /** One line per overflow under a soft limit (REQ-HRN-294, REQ-HRN-296) or rewritten `Since` (REQ-HRN-295). */
  warnings: string[];
  written: string[];
  removed: string[];
  alwaysLoaded: AlwaysLoadedStats;
};

export type SyncOptions = {
  check: boolean;
};

type FrontmatterValue = string | boolean | string[];
type InvariantEntry = { id: string; rule: string; check: string };
type HardRule = { id: string; sentence: string; check: string };
type IndexedRfc = { num: string; filename: string; relPath: string };
type ParsedFrontmatter =
  | { valid: true; fields: Record<string, FrontmatterValue>; objects: Record<string, Record<string, string>[]>; body: string }
  | { valid: false; reason: string };
type ParsedRule = {
  name: string;
  relSource: string;
  description: string;
  paths: string[];
  rfcs: string[];
  decisions: string[];
  principles: string[];
  readFirst: string[];
  invariants: Record<string, string>[];
  body: string;
  fields: Record<string, FrontmatterValue>;
};
type ParsedProfile = { name: string; relSource: string; description: string; readFull: string[]; search: string[]; budget: number; body: string };

/** One entry of the roster of generated agent types (RFC-0044 REQ-AGT-001). */
type SubagentSpec = {
  name: string;
  sourcePrompt: string;
  profilePath?: string;
  antigravityTools: readonly string[];
  rfc?: string;
};

/** The one roster of generated agent types (RFC-0044 REQ-AGT-001). */
export const ROSTER_REL = 'agents/agent-types.json';
const ROSTER_KEYS: ReadonlySet<string> = new Set(['name', 'prompt', 'profile', 'antigravityTools', 'rfc']);
/** The Antigravity base tool set of D2f16-046, in the order and spelling of REF-0044-02 (REQ-AGT-003). */
export const ANTIGRAVITY_BASE_TOOLS: readonly string[] = [
  'read_file',
  'write_file',
  'edit_file',
  'grep_search',
  'run_command',
  'invoke_subagent',
  'send_message',
  'run_workflow',
];
/** Types whose Claude Code model is `fable` and whose Antigravity description names Carbon (REQ-AGT-005, REQ-AGT-006). */
const FABLE_TYPES: ReadonlySet<string> = new Set(['rfc-writer', 'rfc-reviewer']);
/** Existing types that need no agent RFC of their own (REQ-AGT-008, D2f16-047). */
const TYPES_WITHOUT_AGENT_RFC: ReadonlySet<string> = new Set([
  'doc-reviewer',
  'code-reviewer',
  'compliance-verifier',
  'rfc-reviewer',
  'issue-writer',
  'rfc-writer',
  'hook-writer',
]);
/** The directories that receive one definition per roster type (REQ-AGT-001). */
const AGENT_DIR = {
  claude: '.claude/agents',
  cursor: '.cursor/agents',
  grok: '.grok/agents',
  antigravity: '.agents/agents',
  opencode: '.opencode/agents',
} as const;
type AgentHarness = keyof typeof AGENT_DIR | 'codex';
type DefinitionMeta = { spec: SubagentSpec; harness: AgentHarness };
/** The directories an agent dispatch reference is read from (REQ-AGT-002). */
const DISPATCH_SOURCE_DIRS: readonly string[] = ['agents/prompts', 'agents/profiles', 'agents/skills', 'agents/rules'];
const RETEST = 'run npm run agents:sync and rerun npm run agents:sync -- --check';

export function claudeModel(name: string): string {
  return FABLE_TYPES.has(name) ? 'fable' : 'opus';
}

export function launchSentence(name: string): string {
  return `Launch from a session on ${FABLE_TYPES.has(name) ? 'Carbon' : 'Neon'} at high effort.`;
}

export function antigravityToolsLine(spec: SubagentSpec): string {
  return `tools: [${[...ANTIGRAVITY_BASE_TOOLS, ...spec.antigravityTools].join(', ')}]`;
}

function isSafeSourcePath(value: string, dir: string): boolean {
  return value.startsWith(`${dir}/`) && !value.split('/').includes('..') && !value.includes('\\') && value.length > dir.length + 1;
}

/**
 * Reads and validates `agents/agent-types.json` (REQ-AGT-001). Returns the roster, or undefined with one diagnostic per
 * defect when the roster is missing or malformed or names a missing prompt or profile file.
 */
export function loadRoster(root: string, errors: string[], read?: (rel: string) => string | undefined, checkFiles = true): SubagentSpec[] | undefined {
  const fix = `Restore ${ROSTER_REL} as RFC-0044 REF-0044-02 shows it, then ${RETEST}.`;
  const fail = (what: string): undefined => {
    errors.push(`REQ-AGT-001 ${ROSTER_REL}: ${what}. ${fix}`);
    return undefined;
  };
  const readText = read ?? ((rel: string) => (fs.existsSync(absPath(root, rel)) ? fs.readFileSync(absPath(root, rel), 'utf8') : undefined));
  const raw = readText(ROSTER_REL);
  if (raw === undefined) return fail('the roster of generated agent types is missing');
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return fail('the roster is not valid JSON');
  }
  if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) return fail('the roster is not a JSON object');
  const top = parsed as Record<string, unknown>;
  const extra = Object.keys(top).filter((k) => k !== 'types');
  if (extra.length > 0) return fail(`the roster holds the top-level key ${extra.join(', ')}; types is its one key`);
  if (!('types' in top)) return fail('the roster lacks the key types');
  if (!Array.isArray(top.types)) return fail('the value of types is not a list');

  const before = errors.length;
  const specs: SubagentSpec[] = [];
  const seen = new Set<string>();
  top.types.forEach((item: unknown, index: number) => {
    if (typeof item !== 'object' || item === null || Array.isArray(item)) {
      fail(`entry ${index + 1} is not a JSON object`);
      return;
    }
    const e = item as Record<string, unknown>;
    const label = typeof e.name === 'string' && /^[a-z0-9-]+$/.test(e.name) ? `entry "${e.name}"` : `entry ${index + 1}`;
    let bad = false;
    const defect = (what: string): void => {
      fail(`${label} ${what}`);
      bad = true;
    };
    for (const key of Object.keys(e)) if (!ROSTER_KEYS.has(key)) defect(`holds the key ${key}, which the roster does not allow`);
    for (const key of ['name', 'prompt'] as const) if (!(key in e)) defect(`lacks the key ${key}`);
    for (const key of ['name', 'prompt', 'profile', 'rfc'] as const) {
      if (key in e && typeof e[key] !== 'string') defect(`key ${key} is not a string`);
    }
    if ('antigravityTools' in e && (!Array.isArray(e.antigravityTools) || e.antigravityTools.some((t) => typeof t !== 'string' || t.trim() === ''))) {
      defect('key antigravityTools is not a list of tool-name strings');
    }
    if (typeof e.name === 'string') {
      if (!/^[a-z0-9-]+$/.test(e.name)) defect(`key name ${JSON.stringify(e.name)} holds a character outside lower-case letters, digits and hyphens`);
      else if (seen.has(e.name)) defect('key name repeats the name of an earlier entry');
      seen.add(e.name);
    }
    if (typeof e.prompt === 'string' && !isSafeSourcePath(e.prompt, 'agents/prompts')) {
      defect(`key prompt ${e.prompt} lies outside agents/prompts/ or holds a .. segment`);
    }
    if (typeof e.profile === 'string' && !isSafeSourcePath(e.profile, 'agents/profiles')) {
      defect(`key profile ${e.profile} lies outside agents/profiles/ or holds a .. segment`);
    }
    if (bad) return;
    specs.push({
      name: e.name as string,
      sourcePrompt: e.prompt as string,
      ...(typeof e.profile === 'string' ? { profilePath: e.profile } : {}),
      antigravityTools: Array.isArray(e.antigravityTools) ? (e.antigravityTools as string[]) : [],
      ...(typeof e.rfc === 'string' ? { rfc: e.rfc } : {}),
    });
  });
  if (errors.length > before) return undefined;
  if (!checkFiles) return specs;
  for (const spec of specs) {
    for (const [key, rel] of [
      ['prompt', spec.sourcePrompt],
      ['profile', spec.profilePath],
    ] as const) {
      if (rel !== undefined && readText(rel) === undefined) fail(`entry "${spec.name}" key ${key} names ${rel}, which is missing`);
    }
  }
  return errors.length > before ? undefined : specs;
}

function absPath(root: string, relPosix: string): string {
  return path.join(root, ...relPosix.split('/'));
}

function unquoteYamlScalar(raw: string): string | undefined {
  const trimmed = raw.trim();
  if (trimmed.length >= 2 && trimmed.startsWith('"')) {
    if (!trimmed.endsWith('"')) return undefined;
    try {
      const parsed: unknown = JSON.parse(trimmed);
      return typeof parsed === 'string' ? parsed : undefined;
    } catch {
      return undefined;
    }
  }
  if (trimmed.length >= 2 && trimmed.startsWith("'")) {
    if (!trimmed.endsWith("'")) return undefined;
    return trimmed.slice(1, -1).replace(/''/g, "'");
  }
  return trimmed;
}

function parseFlowSequence(raw: string): string[] | undefined {
  const trimmed = raw.trim();
  if (!trimmed.startsWith('[') || !trimmed.endsWith(']')) return undefined;
  const inner = trimmed.slice(1, -1).trim();
  if (inner === '') return [];
  const items: string[] = [];
  let current = '';
  let quote: '"' | "'" | undefined;
  let escaped = false;
  for (let i = 0; i < inner.length; i += 1) {
    const ch = inner[i];
    if (quote !== undefined) {
      current += ch;
      if (escaped) {
        escaped = false;
      } else if (ch === '\\' && quote === '"') {
        escaped = true;
      } else if (ch === quote) {
        quote = undefined;
      }
    } else if (ch === '"' || ch === "'") {
      quote = ch;
      current += ch;
    } else if (ch === ',') {
      const val = unquoteYamlScalar(current);
      if (val === undefined) return undefined;
      items.push(val);
      current = '';
    } else {
      current += ch;
    }
  }
  if (quote !== undefined) return undefined;
  const last = unquoteYamlScalar(current);
  if (last === undefined) return undefined;
  items.push(last);
  return items;
}

/** Parses a leading YAML frontmatter block and returns its fields and LF-normalized body. */
function parseFrontmatter(raw: string): ParsedFrontmatter {
  const text = raw.replace(/\r\n/g, '\n');
  if (!text.startsWith('---\n')) {
    return { valid: false, reason: 'missing opening YAML frontmatter delimiter (---)' };
  }
  const lines = text.split('\n');
  let closeIdx = -1;
  for (let i = 1; i < lines.length; i += 1) {
    if (lines[i] === '---') {
      closeIdx = i;
      break;
    }
  }
  if (closeIdx === -1) {
    return { valid: false, reason: 'unclosed YAML frontmatter block (missing closing ---)' };
  }

  const fields: Record<string, FrontmatterValue> = {};
  const objects: Record<string, Record<string, string>[]> = {};
  let activeListKey: string | undefined;
  let activeScalarKey: string | undefined;

  for (let i = 1; i < closeIdx; i += 1) {
    const line = lines[i];
    const trimmed = line.trim();
    if (trimmed === '' || trimmed.startsWith('#')) continue;

    // Indented block sequence item, object field, or scalar continuation
    if (/^[ \t]+/.test(line)) {
      if (trimmed.startsWith('- ')) {
        if (activeListKey === undefined) {
          return { valid: false, reason: `unexpected YAML list item at line ${i + 1}` };
        }
        const restItem = trimmed.slice(2).trim();
        const objMatch = !restItem.startsWith('"') && !restItem.startsWith("'") ? /^([A-Za-z0-9_-]+):(?:\s+(.*)|\s*)$/.exec(restItem) : null;
        if (objMatch !== null) {
          const val = unquoteYamlScalar(objMatch[2] ?? '');
          if (val === undefined) {
            return { valid: false, reason: `invalid quoted scalar in YAML object at line ${i + 1}` };
          }
          const list = objects[activeListKey] ?? [];
          list.push({ [objMatch[1]]: val });
          objects[activeListKey] = list;
          continue;
        }
        const item = unquoteYamlScalar(restItem);
        if (item === undefined) {
          return { valid: false, reason: `invalid quoted scalar in YAML list at line ${i + 1}` };
        }
        const existing = fields[activeListKey];
        if (Array.isArray(existing)) {
          existing.push(item);
        } else {
          fields[activeListKey] = [item];
        }
        continue;
      }
      if (activeScalarKey !== undefined && typeof fields[activeScalarKey] === 'string') {
        fields[activeScalarKey] = `${fields[activeScalarKey]} ${trimmed}`;
        continue;
      }
      if (activeListKey !== undefined) {
        const objList = objects[activeListKey];
        const currentObj = objList === undefined || objList.length === 0 ? undefined : objList[objList.length - 1];
        const fieldMatch = /^([A-Za-z0-9_-]+):(?:\s+(.*)|\s*)$/.exec(trimmed);
        if (currentObj !== undefined && fieldMatch !== null) {
          const val = unquoteYamlScalar(fieldMatch[2] ?? '');
          if (val === undefined) {
            return { valid: false, reason: `invalid quoted scalar in YAML object at line ${i + 1}` };
          }
          currentObj[fieldMatch[1]] = val;
        }
        continue;
      }
      return { valid: false, reason: `unexpected indented YAML line at line ${i + 1}` };
    }

    const match = /^([A-Za-z0-9_-]+):(.*)$/.exec(line);
    if (match === null) {
      return { valid: false, reason: `invalid YAML frontmatter entry at line ${i + 1}` };
    }
    const key = match[1];
    const rest = match[2].trim();
    activeListKey = undefined;
    activeScalarKey = undefined;

    if (rest === '') {
      fields[key] = [];
      activeListKey = key;
    } else if (rest.startsWith('[')) {
      const seq = parseFlowSequence(rest);
      if (seq === undefined) {
        return { valid: false, reason: `invalid YAML flow sequence for ${key} at line ${i + 1}` };
      }
      fields[key] = seq;
    } else if (rest === 'true' || rest === 'false') {
      fields[key] = rest === 'true';
    } else {
      const scalar = unquoteYamlScalar(rest);
      if (scalar === undefined) {
        return { valid: false, reason: `invalid quoted YAML scalar for ${key} at line ${i + 1}` };
      }
      fields[key] = scalar;
      activeScalarKey = key;
    }
  }

  const bodyLines = lines.slice(closeIdx + 1);
  while (bodyLines.length > 0 && bodyLines[0] === '') bodyLines.shift();
  const body = bodyLines.join('\n');
  return { valid: true, fields, objects, body };
}

function yamlString(value: string): string {
  if (value === '' || /[:#[\]{},&*!|>'"%@`\n]/.test(value) || value.trim() !== value) {
    return JSON.stringify(value);
  }
  return value;
}

/** Rewrites relative Markdown link targets outside code blocks and inline code spans. */
function rewriteLinksRelativeToTarget(markdown: string, sourceDirPosix: string, targetDirPosix = ''): string {
  const normalized = markdown.replace(/\r\n/g, '\n');
  const lines = normalized.split('\n');
  const out: string[] = [];
  let fence: string | undefined;

  for (const line of lines) {
    const fenceMatch = /^\s*(`{3,}|~{3,})/.exec(line);
    if (fenceMatch !== null) {
      const marker = fenceMatch[1][0];
      if (fence === undefined) {
        fence = marker;
      } else if (fence === marker) {
        fence = undefined;
      }
      out.push(line);
      continue;
    }
    if (fence !== undefined) {
      out.push(line);
      continue;
    }
    out.push(rewriteLineLinksOutsideInlineCode(line, sourceDirPosix, targetDirPosix));
  }
  return out.join('\n');
}

function rewriteLineLinksOutsideInlineCode(line: string, sourceDirPosix: string, targetDirPosix: string): string {
  let result = '';
  let i = 0;
  while (i < line.length) {
    if (line[i] === '`') {
      let ticks = 0;
      while (i + ticks < line.length && line[i + ticks] === '`') ticks += 1;
      const delim = '`'.repeat(ticks);
      const close = line.indexOf(delim, i + ticks);
      if (close !== -1) {
        result += line.slice(i, close + ticks);
        i = close + ticks;
        continue;
      }
      result += line.slice(i);
      break;
    }
    const nextTick = line.indexOf('`', i);
    const segment = nextTick === -1 ? line.slice(i) : line.slice(i, nextTick);
    result += rewriteSegmentLinks(segment, sourceDirPosix, targetDirPosix);
    if (nextTick === -1) break;
    i = nextTick;
  }
  return result;
}

function rewriteSegmentLinks(segment: string, sourceDirPosix: string, targetDirPosix: string): string {
  return segment.replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (full, label: string, target: string) => {
    if (target.startsWith('#') || target.startsWith('/') || /^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(target)) {
      return full;
    }
    const suffixIdx = target.search(/[?#]/);
    const filePart = suffixIdx === -1 ? target : target.slice(0, suffixIdx);
    const suffix = suffixIdx === -1 ? '' : target.slice(suffixIdx);
    if (filePart === '') return full;
    const fromRoot = path.posix.normalize(path.posix.join(sourceDirPosix, filePart));
    const rewritten = targetDirPosix === '' ? fromRoot : path.posix.relative(targetDirPosix, fromRoot) || '.';
    return `[${label}](${rewritten}${suffix})`;
  });
}

function generateAgyHooksJson(): string {
  const config = {
    'viewsesh-credential-guard': {
      PreToolUse: [
        {
          matcher: 'read_file|write_file|edit_file|run_command|call_mcp_tool|mcp_.*',
          hooks: [
            {
              type: 'command',
              command: 'node ../tools/agent-hooks/src/credential-guard.ts --via agy',
              timeout: 15,
            },
          ],
        },
      ],
    },
    'viewsesh-harness': {
      SessionStart: [
        {
          type: 'command',
          command: 'node ../tools/agent-hooks/src/session-context.ts --via agy',
          timeout: 15,
        },
      ],
      PreToolUse: [
        {
          matcher: 'write_file|edit_file',
          hooks: [
            {
              type: 'command',
              command: 'node ../tools/agent-hooks/src/corpus-guard.ts --via agy',
              timeout: 15,
            },
          ],
        },
        {
          matcher: 'write_file|edit_file|run_command',
          hooks: [
            {
              type: 'command',
              command: 'node ../tools/agent-hooks/src/test-first.ts --via agy',
              timeout: 15,
            },
          ],
        },
        {
          matcher: 'run_command|call_mcp_tool|mcp_.*',
          hooks: [
            {
              type: 'command',
              command: 'node ../tools/agent-hooks/src/issue-preflight.ts --via agy',
              timeout: 15,
            },
          ],
        },
      ],
      PostToolUse: [
        {
          matcher: 'write_file|edit_file',
          hooks: [
            {
              type: 'command',
              command: 'node ../tools/agent-hooks/src/format-on-edit.ts --via agy',
              timeout: 30,
            },
          ],
        },
      ],
    },
  };
  return `${JSON.stringify(config, null, 2)}\n`;
}

/** Lists all files recursively inside `dir`, returning repo-relative POSIX paths sorted lexicographically. */
function listFilesRecursive(root: string, relDir: string): string[] {
  const fullDir = absPath(root, relDir);
  if (!fs.existsSync(fullDir)) return [];
  const results: string[] = [];
  const walk = (currentRel: string): void => {
    const entries = fs.readdirSync(absPath(root, currentRel), { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name));
    for (const entry of entries) {
      if (isMacosMetadata(entry.name)) continue;
      const childRel = `${currentRel}/${entry.name}`;
      if (entry.isDirectory()) {
        walk(childRel);
      } else if (entry.isFile() || entry.isSymbolicLink()) {
        results.push(childRel);
      }
    }
  };
  walk(relDir);
  return results;
}

function pruneEmptyDirs(root: string, relDir: string): void {
  const fullDir = absPath(root, relDir);
  if (!fs.existsSync(fullDir)) return;
  const entries = fs.readdirSync(fullDir, { withFileTypes: true });
  for (const entry of entries) {
    if (entry.isDirectory()) {
      pruneEmptyDirs(root, `${relDir}/${entry.name}`);
    }
  }
  if (fs.readdirSync(fullDir).length === 0) {
    fs.rmdirSync(fullDir);
  }
}

// Share the prompt/profile rendering with the isolated Codex deployment
// check. The caller supplies only canonical source text, never role TOML.
function renderReviewer(spec: SubagentSpec, prompt: string, readProfile: (source: string) => string | undefined, errors: string[]) {
  const parsed = parseFrontmatter(prompt);
  if (!parsed.valid) {
    errors.push(`REQ-HRN-188 ${spec.sourcePrompt}: ${parsed.reason}. Restore valid YAML frontmatter before running npm run agents:sync.`);
    return undefined;
  }
  const desc =
    typeof parsed.fields.description === 'string' && parsed.fields.description.trim() !== '' ? parsed.fields.description.trim() : `${spec.name} subagent.`;
  let body = parsed.body.trimEnd();
  let hasProfile = false;
  const profile = spec.profilePath ? readProfile(spec.profilePath) : undefined;
  if (profile !== undefined) {
    const context = parseFrontmatter(profile);
    if (!context.valid) {
      errors.push(`REQ-HRN-188 ${spec.profilePath}: ${context.reason}. Restore valid YAML frontmatter before running npm run agents:sync.`);
    } else if (context.body.trim()) {
      body += '\n\n' + demoteHeadingsIfH1(context.body.trim());
      hasProfile = true;
    }
  }
  return { desc, body: body + '\n', hasProfile };
}

export function renderCodexReviewer(name: string, read: (source: string) => string) {
  const rosterErrors: string[] = [];
  const spec = loadRoster('', rosterErrors, read, false)?.find((entry) => entry.name === name);
  if (!spec) throw new Error(`Unknown Codex reviewer or invalid ${ROSTER_REL}. Check the role name and the roster.`);
  const prompt = read(spec.sourcePrompt);
  const rendered = renderReviewer(spec, prompt, read, []);
  if (!rendered?.body.trim() || (spec.profilePath && !rendered.hasProfile))
    throw new Error('Invalid reviewer prompt or profile. Restore the canonical sources.');
  const { desc, body } = rendered;
  return { label: desc, body: body.trim(), bytes: codexReviewer(name, spec.sourcePrompt, desc, body) };
}

export function generatedComment(source: string, req: string): string {
  return `<!-- Generated from ${source} (${req});\n     edit the source and run npm run agents:sync. -->`;
}

export function toggleFence(line: string, fence: string | undefined): { next: string | undefined; isFence: boolean } {
  const fm = /^\s*(`{3,}|~{3,})/.exec(line);
  if (fm === null) return { next: fence, isFence: false };
  const m = fm[1][0];
  return { next: fence === undefined ? m : fence === m ? undefined : fence, isFence: true };
}

function globToRegExp(glob: string): RegExp {
  const norm = glob.replaceAll('\\', '/').replace(/^(?:\.\/|\/)/, '');
  const body = norm.replace(/\*\*\/|\/\*\*$|\*\*|\*|\?|[.+^${}()|[\]\\]/g, (m) =>
    m === '**/' ? '(?:.*/)?' : m === '/**' ? '/.*' : m === '**' ? '.*' : m === '*' ? '[^/]*' : m === '?' ? '[^/]' : `\\${m}`,
  );
  return new RegExp(`^${body}$`);
}

function mdTable(headers: string[], aligns: ('l' | 'r')[], rows: string[][]): string[] {
  return [`| ${headers.join(' | ')} |`, `| ${aligns.map((a) => (a === 'r' ? '---:' : '---')).join(' | ')} |`, ...rows.map((r) => `| ${r.join(' | ')} |`)];
}

export function wrapText(text: string, width = 80, firstPrefix = '', contPrefix = ''): string {
  const words = text.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return firstPrefix.trimEnd();
  const lines: string[] = [];
  let line = firstPrefix + words[0];
  for (let i = 1; i < words.length; i += 1) {
    if (line.length + 1 + words[i].length <= width) line += ` ${words[i]}`;
    else {
      lines.push(line);
      line = contPrefix + words[i];
    }
  }
  lines.push(line);
  return lines.join('\n');
}

const NON_SENTENCE_ABBREV = /(?:^|[\s(])(?:e\.g|i\.e|etc|vs|cf|approx|no|fig|eq|vol|rev|v\d+(?:\.\d+)*|[a-z])$/i;
export const escapeCell = (s: string): string => s.replace(/\s+/g, ' ').trim().replaceAll('|', '\\|');
const slugifyHeading = (s: string): string =>
  s
    .trim()
    .toLowerCase()
    .replace(/`/g, '')
    .replace(/[^\p{L}\p{N}\s-]/gu, '')
    .replace(/\s+/g, '-');
const isValidCheck = (c: string): boolean => c === 'review' || c === 'unenforced' || REQ_ID_RE.test(c);

function firstSentence(raw: string): string {
  const text = raw.replace(/\s+/g, ' ').trim();
  let inCode = false;
  let parens = 0;
  for (let i = 0; i < text.length; i += 1) {
    const ch = text[i];
    if (ch === '`') {
      inCode = !inCode;
      continue;
    }
    if (inCode) continue;
    if (ch === '(') {
      parens += 1;
      continue;
    }
    if (ch === ')' && parens > 0) {
      parens -= 1;
      continue;
    }
    if (parens > 0 || (ch !== '.' && ch !== '!' && ch !== '?')) continue;
    let end = i + 1;
    while (end < text.length && '"\')]*_'.includes(text[end])) end += 1;
    if (end < text.length && !/\s/.test(text[end])) continue;
    if (ch === '.' && NON_SENTENCE_ABBREV.test(text.slice(0, i))) continue;
    return text.slice(0, end).trim();
  }
  return text;
}

function extractHeadingSection(markdown: string, headingRef: string): string | undefined {
  const lines = markdown.replace(/\r\n/g, '\n').split('\n');
  let start = 0;
  if (lines[0] === '---') {
    const endFm = lines.indexOf('---', 1);
    if (endFm !== -1) start = endFm + 1;
  }
  const wantLower = headingRef.trim().toLowerCase();
  const wantSlug = slugifyHeading(headingRef);
  let fence: string | undefined;
  let foundIdx = -1;
  let foundLevel = 0;
  for (let i = start; i < lines.length; i += 1) {
    const f = toggleFence(lines[i], fence);
    fence = f.next;
    if (f.isFence || fence !== undefined) continue;
    const hm = /^(#{1,6})\s+(.*)$/.exec(lines[i]);
    if (hm === null) continue;
    const title = hm[2].trim().replace(/\s+#+\s*$/, '');
    if (foundIdx === -1) {
      if (title.toLowerCase() === wantLower || slugifyHeading(title) === wantSlug) {
        foundIdx = i;
        foundLevel = hm[1].length;
      }
    } else if (hm[1].length <= foundLevel) {
      return `${lines.slice(foundIdx, i).join('\n').trimEnd()}\n`;
    }
  }
  return foundIdx === -1 ? undefined : `${lines.slice(foundIdx).join('\n').trimEnd()}\n`;
}

function demoteHeadingsIfH1(markdown: string): string {
  const lines = markdown.replace(/\r\n/g, '\n').split('\n');
  let fence: string | undefined;
  let hasH1 = false;
  for (const line of lines) {
    const f = toggleFence(line, fence);
    fence = f.next;
    if (!f.isFence && fence === undefined && /^# /.test(line)) {
      hasH1 = true;
      break;
    }
  }
  if (!hasH1) return markdown;
  fence = undefined;
  return lines
    .map((line) => {
      const f = toggleFence(line, fence);
      fence = f.next;
      return f.isFence || fence !== undefined ? line : line.replace(/^(#{1,5}) /, '$1# ');
    })
    .join('\n');
}

function readRef(root: string, ref: string, expected: Map<string, Buffer>): string | undefined {
  const hashIdx = ref.indexOf('#');
  const filePart = hashIdx === -1 ? ref : ref.slice(0, hashIdx);
  const buf = expected.get(filePart);
  const full = absPath(root, filePart);
  const text = buf !== undefined ? buf.toString('utf8') : fs.existsSync(full) ? fs.readFileSync(full, 'utf8') : undefined;
  if (text === undefined || hashIdx === -1) return text;
  return extractHeadingSection(text, ref.slice(hashIdx + 1));
}

function listFilesUnderRoots(root: string, roots: readonly string[]): string[] {
  const existingRoots = roots.filter((dir) => fs.existsSync(absPath(root, dir)));
  if (existingRoots.length === 0) return [];
  if (fs.existsSync(path.join(root, '.git'))) {
    const env = Object.fromEntries(Object.entries(process.env).filter(([k]) => !/^GIT_/i.test(k)));
    const raw = execFileSync('git', ['-C', root, 'ls-files', '-z', '--cached', '--others', '--exclude-standard', '--', ...existingRoots], {
      env,
      encoding: 'utf8',
    });
    return raw
      .split('\0')
      .filter((rel) => rel !== '' && fs.existsSync(absPath(root, rel)))
      .sort();
  }
  const out: string[] = [];
  const walk = (rel: string): void => {
    for (const e of fs.readdirSync(absPath(root, rel), { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name))) {
      if (isMacosMetadata(e.name)) continue;
      if (e.isDirectory()) {
        if (!SKIP_WALK_DIRS.has(e.name)) walk(`${rel}/${e.name}`);
      } else if (e.isFile() || e.isSymbolicLink()) out.push(`${rel}/${e.name}`);
    }
  };
  for (const dir of existingRoots) walk(dir);
  return out;
}

function extractBullets(section: string): string[] {
  const items: string[] = [];
  let cur: string | undefined;
  let fence: string | undefined;
  for (const line of section.split('\n').slice(1)) {
    const f = toggleFence(line, fence);
    fence = f.next;
    if (f.isFence || fence !== undefined) continue;
    const m = /^(?:- |\d+\.\s+)(.*)$/.exec(line);
    if (m !== null) {
      if (cur !== undefined) items.push(cur.trim());
      cur = m[1].trim();
    } else if (cur !== undefined && /^\s+\S/.test(line)) cur += ` ${line.trim()}`;
    else if (line.trim() === '' && cur !== undefined) {
      items.push(cur.trim());
      cur = undefined;
    }
  }
  if (cur !== undefined) items.push(cur.trim());
  return items;
}

function stripMdLinks(text: string): string {
  return text.replace(/\[([^\]]+)\]\([^)\s]+\)/g, '$1').replace(/\[([^\]]+)\]\[[^\]]*\]/g, '$1');
}

function truncateCell(text: string, maxLen: number): string {
  const clean = escapeCell(text);
  if (clean.length <= maxLen) return clean;
  return `${clean.slice(0, maxLen - 3).trimEnd()}...`;
}

function compactCitations(raw: string): string {
  const ids = new Set<string>();
  for (const m of raw.matchAll(/\b(?:RFC-\d{4}|D[0-9a-zA-Z]{4}-\d{3})\b/g)) ids.add(m[0]);
  if (ids.size > 0) {
    const list = [...ids];
    return list.length <= 2 ? list.join(', ') : `${list.slice(0, 2).join(', ')} +${list.length - 2}`;
  }
  const plain = stripMdLinks(raw).trim();
  return plain === '' ? 'none' : truncateCell(plain, 18);
}

function generateResearchSummary(root: string, expected: Map<string, Buffer>, overflows: OverflowRecord): void {
  const indexFull = absPath(root, 'docs/research/README.md');
  if (!fs.existsSync(indexFull)) return;
  const lines = fs.readFileSync(indexFull, 'utf8').replace(/\r\n/g, '\n').split('\n');
  const indexStart = lines.findIndex((l) => /^##\s+Index\s*$/.test(l));
  if (indexStart === -1) return;

  const rows: string[][] = [];
  for (let i = indexStart + 1; i < lines.length; i += 1) {
    if (/^##\s/.test(lines[i])) break;
    const m = /^\|\s*\[([^\]]+)\]\(([^)\s]+)\)\s*\|/.exec(lines[i]);
    if (m === null) continue;
    const cells = lines[i]
      .trim()
      .replace(/^\|/, '')
      .replace(/\|$/, '')
      .split(/(?<!\\)\|/)
      .map((c) => c.trim());
    const label = escapeCell(m[1]);
    const target = m[2].trim();
    const date = escapeCell(cells[2] ?? '');
    const what = truncateCell(stripMdLinks(cells[3] ?? ''), 34);
    const cited = compactCitations(cells[6] ?? '');
    rows.push([`[${label}](../research/${target})`, date, what, cited]);
  }
  if (rows.length === 0) return;

  const doc = [
    generatedComment('docs/research/README.md', 'D2f16-048'),
    '',
    '# Research summary',
    '',
    'Full index, verification and errata: [docs/research/README.md](../research/README.md).',
    '',
    ...mdTable(['Note', 'Date', 'Summary', 'Cited'], ['l', 'l', 'l', 'l'], rows),
    '',
  ].join('\n');

  // REQ-HRN-296: a soft cap in UTF-16 code units; an overflow is reported and recorded, never a failure.
  if (doc.length > RESEARCH_SUMMARY_MAX) {
    const subject = { subject: 'docs/engineering/research-summary.md', size: doc.length, limit: RESEARCH_SUMMARY_MAX };
    overflows.add(subject, researchSummaryWarning(doc.length, RESEARCH_SUMMARY_MAX));
  }
  expected.set('docs/engineering/research-summary.md', Buffer.from(doc, 'utf8'));
}

type RfcIndexDomainStats = {
  active_ranges?: unknown;
  superseded_ids?: unknown;
};

type SupersededReqEntry = {
  id: string;
  num: number;
};

type LoadedRfcIndex = {
  indexedRfcs: IndexedRfc[];
  acceptedRfcs: Array<{ rfc: string; file: string }>;
  validReq: Set<string>;
  supersededReq: Set<string>;
  supersededByArea: Map<string, SupersededReqEntry[]>;
};

const INDEX_REMEDIATION = 'Run npm run governance:sync before running npm run agents:sync.';
const INDEX_UNIX_HOME_RE = /(?:\/Users|\/home)\/[^\s"'<>|:,;)\]]+/g;
const INDEX_WIN_HOME_RE = /[A-Za-z]:[\\/]Users[\\/][^\s"'<>|:,;)\]]+/gi;

function sanitizeIndexText(value: string, root: string): string {
  const withoutRoot = root !== '' ? value.split(root).join('[redacted-path]') : value;
  return stripDisallowedCodePoints(withoutRoot).replace(INDEX_UNIX_HOME_RE, '[redacted-path]').replace(INDEX_WIN_HOME_RE, '[redacted-path]').trim();
}

function expandActiveRangeToken(area: string, token: string, target: Set<string>): string | undefined {
  const spanMatch = /^(\d+)\.\.(\d+)$/.exec(token);
  if (spanMatch !== null) {
    const startStr = spanMatch[1];
    const endStr = spanMatch[2];
    const startNum = Number.parseInt(startStr, 10);
    const endNum = Number.parseInt(endStr, 10);
    if (startNum > endNum) {
      return 'reversed (start exceeds end)';
    }
    if (!Number.isSafeInteger(startNum) || !Number.isSafeInteger(endNum) || endNum - startNum > ACTIVE_RANGE_MAX_SPAN) {
      return `oversized (span exceeds max ${ACTIVE_RANGE_MAX_SPAN})`;
    }
    const width = Math.max(startStr.length, endStr.length);
    for (let n = startNum; n <= endNum; n += 1) {
      target.add(`REQ-${area}-${String(n).padStart(width, '0')}`);
    }
    return undefined;
  }
  if (/^\d+$/.test(token)) {
    target.add(`REQ-${area}-${token}`);
    return undefined;
  }
  return 'malformed (expected NNN or NNN..NNN format)';
}

function loadRfcIndex(root: string, fullMode: boolean, errors: string[]): LoadedRfcIndex {
  const empty: LoadedRfcIndex = {
    indexedRfcs: [],
    acceptedRfcs: [],
    validReq: new Set(),
    supersededReq: new Set(),
    supersededByArea: new Map(),
  };
  const indexRel = 'docs/engineering/rfc-index.json';
  const indexFull = absPath(root, indexRel);
  if (!fs.existsSync(indexFull)) {
    if (fullMode) {
      const rfcsDir = absPath(root, 'rfcs');
      const hasNumberedRfcs =
        fs.existsSync(rfcsDir) && fs.readdirSync(rfcsDir, { withFileTypes: true }).some((e) => e.isFile() && /^\d{4}-.+\.md$/.test(e.name));
      if (hasNumberedRfcs) {
        errors.push(`REQ-GOV-070 ${indexRel}: missing compiled RFC index. ${INDEX_REMEDIATION}`);
      }
    }
    return empty;
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(fs.readFileSync(indexFull, 'utf8'));
  } catch (err) {
    const detail = sanitizeIndexText(err instanceof Error ? err.message : String(err), root);
    errors.push(`REQ-GOV-070 ${indexRel}: invalid JSON (${detail}). ${INDEX_REMEDIATION}`);
    return empty;
  }

  if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) {
    errors.push(`REQ-GOV-070 ${indexRel}: expected schemaVersion 1 JSON object. ${INDEX_REMEDIATION}`);
    return empty;
  }
  const obj = parsed as Record<string, unknown>;
  if (obj.schemaVersion !== 1) {
    errors.push(`REQ-GOV-070 ${indexRel}: invalid schemaVersion (expected 1). ${INDEX_REMEDIATION}`);
    return empty;
  }
  if (!Array.isArray(obj.rfcs)) {
    errors.push(`REQ-GOV-070 ${indexRel}: invalid rfcs field (expected array). ${INDEX_REMEDIATION}`);
    return empty;
  }

  const indexedRfcs: IndexedRfc[] = [];
  const acceptedRfcs: Array<{ rfc: string; file: string }> = [];
  const validReq = new Set<string>();
  const supersededReq = new Set<string>();

  for (let idx = 0; idx < obj.rfcs.length; idx += 1) {
    const rawEntry = obj.rfcs[idx];
    if (typeof rawEntry !== 'object' || rawEntry === null || Array.isArray(rawEntry)) {
      errors.push(`REQ-GOV-070 ${indexRel}: rfcs[${idx}] is malformed (expected object). ${INDEX_REMEDIATION}`);
      continue;
    }
    const entry = rawEntry as Record<string, unknown>;
    let entryInvalid = false;
    const rawRfc = entry.rfc;
    const rawFile = entry.file;
    const rawStatus = entry.status;
    if (typeof rawRfc !== 'string') {
      errors.push(`REQ-GOV-070 ${indexRel}: rfcs[${idx}].rfc is missing or non-string (expected non-empty string). ${INDEX_REMEDIATION}`);
      entryInvalid = true;
    } else if (hasDisallowedCodePoint(rawRfc)) {
      errors.push(`REQ-GOV-070 ${indexRel}: rfcs[${idx}].rfc contains disallowed code point (invalid entry). ${INDEX_REMEDIATION}`);
      entryInvalid = true;
    } else if (rawRfc.trim() === '') {
      errors.push(`REQ-GOV-070 ${indexRel}: rfcs[${idx}].rfc is empty (expected non-empty string). ${INDEX_REMEDIATION}`);
      entryInvalid = true;
    }
    if (typeof rawFile !== 'string') {
      errors.push(`REQ-GOV-070 ${indexRel}: rfcs[${idx}].file is missing or non-string (expected non-empty string). ${INDEX_REMEDIATION}`);
      entryInvalid = true;
    } else if (hasDisallowedCodePoint(rawFile)) {
      errors.push(`REQ-GOV-070 ${indexRel}: rfcs[${idx}].file contains disallowed code point (invalid entry). ${INDEX_REMEDIATION}`);
      entryInvalid = true;
    } else if (rawFile.trim() === '') {
      errors.push(`REQ-GOV-070 ${indexRel}: rfcs[${idx}].file is empty (expected non-empty string). ${INDEX_REMEDIATION}`);
      entryInvalid = true;
    }
    if (typeof rawStatus !== 'string') {
      errors.push(
        `REQ-GOV-070 ${indexRel}: rfcs[${idx}].status is missing or non-string (expected one of Proposed, Accepted, Implemented, Superseded, Rejected). ${INDEX_REMEDIATION}`,
      );
      entryInvalid = true;
    } else if (!VALID_RFC_STATUSES.has(rawStatus)) {
      errors.push(
        `REQ-GOV-070 ${indexRel}: rfcs[${idx}].status is unrecognized (expected one of Proposed, Accepted, Implemented, Superseded, Rejected). ${INDEX_REMEDIATION}`,
      );
      entryInvalid = true;
    }
    if (entryInvalid) {
      continue;
    }
    const rfc = (rawRfc as string).trim();
    const file = (rawFile as string).trim();
    const status = rawStatus as string;

    indexedRfcs.push({ num: rfc, filename: path.posix.basename(file), relPath: file });
    if (status === 'Accepted' || status === 'Implemented') {
      acceptedRfcs.push({ rfc, file });
    }

    const isRetiredRfc = status === 'Rejected' || status === 'Superseded';
    const byDomain = entry.requirements_by_domain;
    if (byDomain === undefined) {
      errors.push(`REQ-GOV-070 ${indexRel}: rfcs[${idx}].requirements_by_domain is missing (expected object). ${INDEX_REMEDIATION}`);
      continue;
    }
    if (typeof byDomain !== 'object' || byDomain === null || Array.isArray(byDomain)) {
      errors.push(`REQ-GOV-070 ${indexRel}: rfcs[${idx}].requirements_by_domain is malformed (expected object). ${INDEX_REMEDIATION}`);
      continue;
    }
    for (const [rawArea, rawStats] of Object.entries(byDomain as Record<string, unknown>)) {
      if (hasDisallowedCodePoint(rawArea)) {
        errors.push(
          `REQ-GOV-070 ${indexRel}: rfcs[${idx}].requirements_by_domain contains a domain key with disallowed code point (expected canonical uppercase A-Z domain key). ${INDEX_REMEDIATION}`,
        );
        continue;
      }
      if (!CANONICAL_DOMAIN_RE.test(rawArea)) {
        errors.push(
          `REQ-GOV-070 ${indexRel}: rfcs[${idx}].requirements_by_domain contains non-canonical domain key (expected canonical uppercase A-Z domain key). ${INDEX_REMEDIATION}`,
        );
        continue;
      }
      const area = rawArea;
      if (typeof rawStats !== 'object' || rawStats === null || Array.isArray(rawStats)) {
        errors.push(`REQ-GOV-070 ${indexRel}: rfcs[${idx}].requirements_by_domain.${area} is malformed (expected stats object). ${INDEX_REMEDIATION}`);
        continue;
      }
      const stats = rawStats as RfcIndexDomainStats;
      if (stats.active_ranges === undefined) {
        errors.push(`REQ-GOV-070 ${indexRel}: rfcs[${idx}].requirements_by_domain.${area}.active_ranges is missing (expected array). ${INDEX_REMEDIATION}`);
      } else if (!Array.isArray(stats.active_ranges)) {
        errors.push(`REQ-GOV-070 ${indexRel}: rfcs[${idx}].requirements_by_domain.${area}.active_ranges is malformed (expected array). ${INDEX_REMEDIATION}`);
      } else {
        const target = isRetiredRfc ? supersededReq : validReq;
        for (const rangeTok of stats.active_ranges) {
          if (typeof rangeTok !== 'string') {
            errors.push(
              `REQ-GOV-070 ${indexRel}: rfcs[${idx}].requirements_by_domain.${area}.active_ranges contains non-string entry (expected string token). ${INDEX_REMEDIATION}`,
            );
            continue;
          }
          const errReason = expandActiveRangeToken(area, rangeTok, target);
          if (errReason !== undefined) {
            const safeTok = sanitizeIndexText(rangeTok, root);
            errors.push(
              `REQ-GOV-070 ${indexRel}: rfcs[${idx}].requirements_by_domain.${area}.active_ranges token "${safeTok}" is ${errReason}. ${INDEX_REMEDIATION}`,
            );
          }
        }
      }
      if (stats.superseded_ids === undefined) {
        errors.push(`REQ-GOV-070 ${indexRel}: rfcs[${idx}].requirements_by_domain.${area}.superseded_ids is missing (expected array). ${INDEX_REMEDIATION}`);
      } else if (!Array.isArray(stats.superseded_ids)) {
        errors.push(`REQ-GOV-070 ${indexRel}: rfcs[${idx}].requirements_by_domain.${area}.superseded_ids is malformed (expected array). ${INDEX_REMEDIATION}`);
      } else {
        for (const supId of stats.superseded_ids) {
          if (typeof supId !== 'string') {
            errors.push(
              `REQ-GOV-070 ${indexRel}: rfcs[${idx}].requirements_by_domain.${area}.superseded_ids contains non-string entry (expected non-empty string). ${INDEX_REMEDIATION}`,
            );
            continue;
          }
          if (hasDisallowedCodePoint(supId)) {
            errors.push(
              `REQ-GOV-070 ${indexRel}: rfcs[${idx}].requirements_by_domain.${area}.superseded_ids contains disallowed code point (invalid entry). ${INDEX_REMEDIATION}`,
            );
            continue;
          }
          const trimmed = supId.trim();
          if (trimmed === '') {
            errors.push(
              `REQ-GOV-070 ${indexRel}: rfcs[${idx}].requirements_by_domain.${area}.superseded_ids contains empty entry (expected non-empty string). ${INDEX_REMEDIATION}`,
            );
            continue;
          }
          supersededReq.add(trimmed);
        }
      }
    }
  }

  const supersededByArea = new Map<string, SupersededReqEntry[]>();
  for (const id of supersededReq) {
    const m = REQ_PARTS_RE.exec(id);
    if (m === null) continue;
    const areaKey = m[1];
    const num = Number.parseInt(m[2], 10);
    const list = supersededByArea.get(areaKey);
    if (list === undefined) supersededByArea.set(areaKey, [{ id, num }]);
    else list.push({ id, num });
  }
  for (const list of supersededByArea.values()) {
    list.sort((a, b) => a.num - b.num || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
  }

  indexedRfcs.sort((a, b) => Number.parseInt(a.num, 10) - Number.parseInt(b.num, 10) || a.num.localeCompare(b.num));
  acceptedRfcs.sort((a, b) => Number.parseInt(a.rfc, 10) - Number.parseInt(b.rfc, 10) || a.rfc.localeCompare(b.rfc));
  return { indexedRfcs, acceptedRfcs, validReq, supersededReq, supersededByArea };
}

function validateReqReferences(
  relSource: string,
  texts: readonly string[],
  validReq: Set<string>,
  supersededReq: Set<string>,
  supersededByArea: ReadonlyMap<string, readonly SupersededReqEntry[]>,
  errors: string[],
  reportedReqs: Set<string>,
): void {
  const reportedRanges = new Set<string>();
  const rangeRe = /`?\b(REQ-[A-Z]+)-(\d{3,})\b`?(?:\s+to\s+|\s*(?:[-–]|\.\.)\s*)`?(?:(REQ-[A-Z]+)-)?(\d{3,})\b`?/g;
  const singleRe = /\b(REQ-[A-Z]+-\d{3,})\b/g;

  for (const raw of texts) {
    const norm = raw.replace(/\s+/g, ' ');
    for (const m of norm.matchAll(rangeRe)) {
      const area = m[1];
      const startStr = m[2];
      const endArea = m[3] ?? area;
      const endStr = m[4];
      const startId = `${area}-${startStr}`;
      const endId = `${endArea}-${endStr}`;
      const startNum = Number.parseInt(startStr, 10);
      const endNum = Number.parseInt(endStr, 10);
      if (endArea !== area || startNum > endNum || !validReq.has(startId) || !validReq.has(endId)) {
        const rangeKey = `${startId}..${endId}`;
        if (!reportedRanges.has(rangeKey)) {
          reportedRanges.add(rangeKey);
          if (supersededReq.has(startId) || supersededReq.has(endId)) {
            const supIds = [startId, endId].filter((id) => supersededReq.has(id));
            errors.push(
              `REQ-HRN-048 ${relSource}: requirement range ${startId} to ${endId} cites superseded requirement ${supIds.join(', ')}. Replace superseded endpoints with active successors before running npm run agents:sync.`,
            );
          } else {
            errors.push(
              `REQ-HRN-048 ${relSource}: unresolved requirement range ${startId} to ${endId}. Fix the range endpoints to match an RFC requirement table before running npm run agents:sync.`,
            );
          }
        }
        if (!validReq.has(startId)) reportedReqs.add(startId);
        if (!validReq.has(endId)) reportedReqs.add(endId);
      } else if (endNum > startNum) {
        const areaSuperseded = supersededByArea.get(area);
        if (areaSuperseded !== undefined) {
          for (const entry of areaSuperseded) {
            if (entry.num <= startNum) continue;
            if (entry.num >= endNum) break;
            if (!reportedReqs.has(entry.id)) {
              reportedReqs.add(entry.id);
              errors.push(
                `REQ-HRN-048 ${relSource}: requirement range ${startId} to ${endId} spans superseded requirement ${entry.id}. Split the range to exclude ${entry.id} and cite its active successor before running npm run agents:sync.`,
              );
            }
          }
        }
      }
    }
    for (const m of norm.matchAll(singleRe)) {
      const id = m[1];
      if (supersededReq.has(id)) {
        if (!reportedReqs.has(id)) {
          reportedReqs.add(id);
          errors.push(`REQ-HRN-048 ${relSource}: superseded requirement ${id}. Replace ${id} with its active successor before running npm run agents:sync.`);
        }
      } else if (!validReq.has(id) && !reportedReqs.has(id)) {
        reportedReqs.add(id);
        errors.push(
          `REQ-HRN-048 ${relSource}: unresolved requirement ${id}. Update the requirement ID to match an RFC requirement table before running npm run agents:sync.`,
        );
      }
    }
  }
}

function validateAndGenerateFullMode(
  root: string,
  parsedRules: Map<string, ParsedRule>,
  rfcIndex: LoadedRfcIndex,
  expected: Map<string, Buffer>,
  errors: string[],
): void {
  const hardRules: HardRule[] = [];
  try {
    const parsed: unknown = JSON.parse(fs.readFileSync(absPath(root, 'agents/hard-rules.json'), 'utf8'));
    if (!Array.isArray(parsed))
      errors.push(
        'REQ-HRN-051 agents/hard-rules.json: expected a JSON array. Replace the root value with a JSON array of hard-rule objects before running npm run agents:sync.',
      );
    else {
      for (const item of parsed as Record<string, unknown>[]) {
        const id = typeof item.id === 'string' ? item.id.trim() : '';
        const sentence = typeof item.sentence === 'string' ? item.sentence.trim() : '';
        const check = typeof item.check === 'string' ? item.check.trim() : '';
        if (id === '' || sentence === '' || !isValidCheck(check))
          errors.push(
            `REQ-HRN-051 agents/hard-rules.json: invalid entry "${id || '(missing)'}". Set non-empty id, sentence, and valid check (REQ-*, review, or unenforced) before running npm run agents:sync.`,
          );
        else hardRules.push({ id, sentence, check });
      }
    }
  } catch (err) {
    errors.push(
      `REQ-HRN-051 agents/hard-rules.json: invalid JSON (${err instanceof Error ? err.message : String(err)}). Fix the JSON syntax in agents/hard-rules.json before running npm run agents:sync.`,
    );
  }

  const hrSec = fs.existsSync(absPath(root, 'AGENTS.md'))
    ? extractHeadingSection(fs.readFileSync(absPath(root, 'AGENTS.md'), 'utf8'), 'Hard rules')
    : undefined;
  const bullets = hrSec === undefined ? [] : extractBullets(hrSec).map(firstSentence);
  const bulletSet = new Set(bullets);
  const hrSentSet = new Set(hardRules.map((h) => h.sentence));
  for (const b of bullets)
    if (!hrSentSet.has(b))
      errors.push(
        `REQ-HRN-051 AGENTS.md: hard-rule bullet missing from agents/hard-rules.json: "${b}". Add a matching entry to agents/hard-rules.json before running npm run agents:sync.`,
      );
  for (const h of hardRules)
    if (!bulletSet.has(h.sentence))
      errors.push(
        `REQ-HRN-051 agents/hard-rules.json: orphan entry ${h.id} ("${h.sentence}"). Update or remove the entry in agents/hard-rules.json to match AGENTS.md before running npm run agents:sync.`,
      );

  const areaRules: ParsedRule[] = [];
  const validInvs = new Map<string, InvariantEntry[]>();
  for (const area of AREA_RULES) {
    const rule = parsedRules.get(area);
    if (rule === undefined) {
      errors.push(
        area === 'rfcs'
          ? 'REQ-HRN-046 REQ-HRN-293 agents/rules/rfcs.md: required area rule is missing. Restore agents/rules/rfcs.md with paths ["rfcs/**", "docs/engineering/rfcs/**"] and the required frontmatter before running npm run agents:sync.'
          : `REQ-HRN-046 agents/rules/${area}.md: required area rule is missing. Create agents/rules/${area}.md with the required frontmatter before running npm run agents:sync.`,
      );
      continue;
    }
    areaRules.push(rule);
    if (area === 'rfcs' && (rule.paths.length !== 2 || rule.paths[0] !== 'rfcs/**' || rule.paths[1] !== 'docs/engineering/rfcs/**')) {
      errors.push(
        'REQ-HRN-293 agents/rules/rfcs.md: paths must be ["rfcs/**", "docs/engineering/rfcs/**"]. Set paths to ["rfcs/**", "docs/engineering/rfcs/**"] in agents/rules/rfcs.md before running npm run agents:sync.',
      );
    }
    const missing = [
      typeof rule.fields.description !== 'string' || rule.fields.description.trim() === '' ? 'description' : '',
      rule.rfcs.length === 0 ? 'rfcs' : '',
      !Array.isArray(rule.fields.decisions) ? 'decisions' : '',
      !Array.isArray(rule.fields.principles) ? 'principles' : '',
      !Array.isArray(rule.fields['read-first']) ? 'read-first' : '',
      rule.invariants.length === 0 ? 'invariants' : '',
    ].filter(Boolean);
    if (missing.length > 0)
      errors.push(
        `REQ-HRN-046 ${rule.relSource}: missing frontmatter field(s): ${missing.join(', ')}. Add the missing frontmatter field(s) to ${rule.relSource} before running npm run agents:sync.`,
      );
    const list: InvariantEntry[] = [];
    for (const inv of rule.invariants) {
      const id = (inv.id ?? '').trim();
      const text = (inv.rule ?? '').trim();
      const check = (inv.check ?? '').trim();
      if (id === '' || text === '' || !isValidCheck(check))
        errors.push(
          `REQ-HRN-046 ${rule.relSource}: invalid invariant "${id || '(missing)'}". Set non-empty id, rule, and valid check (REQ-*, review, or unenforced) in ${rule.relSource} before running npm run agents:sync.`,
        );
      else list.push({ id, rule: text, check });
    }
    validInvs.set(area, list);
    if (rule.body.length > AREA_BODY_MAX_CHARS)
      errors.push(
        `REQ-HRN-049 ${rule.relSource}: body is ${rule.body.length} chars (limit ${AREA_BODY_MAX_CHARS}). Trim the rule body or move detail into its governing RFC before running npm run agents:sync.`,
      );
  }

  const areaMatchers = areaRules.flatMap((r) => r.paths.map(globToRegExp));
  const uncovered = listFilesUnderRoots(root, ['packages', 'apps', 'tools']).filter((rel) => !areaMatchers.some((re) => re.test(rel)));
  if (uncovered.length > 0)
    errors.push(
      `REQ-HRN-047: file(s) match no area rule paths: ${uncovered.join(', ')}. Add matching path patterns to an area rule under agents/rules/ before running npm run agents:sync.`,
    );

  const coveredRfcs = new Set(areaRules.flatMap((r) => r.rfcs.map((ref) => ref.split('#')[0])));
  for (const rfc of rfcIndex.acceptedRfcs) {
    if (rfc.rfc === '0000') continue;
    if (!coveredRfcs.has(rfc.file)) {
      errors.push(
        `REQ-HRN-069 ${rfc.file}: Accepted/Implemented RFC is named in rfcs of no area rule. Add ${rfc.file} to the rfcs list of its governing area rule under agents/rules/ before running npm run agents:sync.`,
      );
    }
  }

  const revLines = [generatedComment('agents/hard-rules.json and agents/rules/', 'REQ-HRN-052'), '', '# Code review rules', '', '## Repository', ''];
  const revHr = hardRules.filter((h) => h.check === 'review' || h.check === 'unenforced');
  if (revHr.length === 0) revLines.push('- None.', '');
  else {
    for (const h of revHr) revLines.push(wrapText(`\`${h.id}\` (\`${h.check}\`): ${h.sentence}`, 80, '- ', '  '));
    revLines.push('');
  }
  for (const r of areaRules) {
    const invs = (validInvs.get(r.name) ?? []).filter((i) => i.check === 'review' || i.check === 'unenforced');
    revLines.push(`## ${r.name}`, '', wrapText(`Paths: ${r.paths.map((p) => `\`${p}\``).join(', ')}`), '');
    if (invs.length === 0) revLines.push('- None.', '');
    else {
      for (const i of invs) revLines.push(wrapText(`\`${i.id}\` (\`${i.check}\`): ${i.rule}`, 80, '- ', '  '));
      revLines.push('');
    }
  }
  expected.set('REVIEW.md', Buffer.from(`${revLines.join('\n').trimEnd()}\n`, 'utf8'));

  const traceMap = new Map<string, string>();
  if (fs.existsSync(absPath(root, 'docs/traceability.md'))) {
    const traceRaw = fs.readFileSync(absPath(root, 'docs/traceability.md'), 'utf8');
    const testedSec = extractHeadingSection(traceRaw, 'Tested requirements');
    if (testedSec !== undefined) {
      for (const m of testedSec.matchAll(/^\|\s*(REQ-[A-Z]+-\d{3,})\s*\|/gm)) {
        traceMap.set(m[1], 'passing');
      }
    }
    for (const m of traceRaw.matchAll(/^\|\s*(REQ-[A-Z]+-\d{3,})\s*\|[^|]*\|\s*(passing|untested)\s*\|/gim)) {
      traceMap.set(m[1], m[2].toLowerCase());
    }
  }
  const counts = { passing: 0, untested: 0, review: 0, unenforced: 0 };
  const classify = (c: string): string => {
    if (c === 'review') {
      counts.review += 1;
      return 'review';
    }
    if (c === 'unenforced') {
      counts.unenforced += 1;
      return 'unenforced';
    }
    if (traceMap.get(c) === 'passing') {
      counts.passing += 1;
      return 'passing';
    }
    counts.untested += 1;
    return 'untested';
  };
  const hrRows = hardRules.map((h) => [`\`${h.id}\``, `\`${h.check}\``, classify(h.check), escapeCell(h.sentence)]);
  const invRows = areaRules.flatMap((r) =>
    (validInvs.get(r.name) ?? []).map((i) => [`\`${r.name}\``, `\`${i.id}\``, `\`${i.check}\``, classify(i.check), escapeCell(i.rule)]),
  );
  const rcDoc = [
    generatedComment('agents/hard-rules.json and agents/rules/', 'REQ-HRN-050'),
    '',
    '# Rule-to-check map',
    '',
    '## Summary',
    '',
    ...mdTable(
      ['Category', 'Count'],
      ['l', 'r'],
      [
        ['Requirement with passing test', String(counts.passing)],
        ['Requirement still untested', String(counts.untested)],
        ['Review alone', String(counts.review)],
        ['Unenforced', String(counts.unenforced)],
      ],
    ),
    '',
    '## Hard rules',
    '',
    ...mdTable(['ID', 'Check', 'Status', 'Rule'], ['l', 'l', 'l', 'l'], hrRows),
    '',
    '## Area invariants',
    '',
    ...mdTable(['Area', 'ID', 'Check', 'Status', 'Rule'], ['l', 'l', 'l', 'l', 'l'], invRows),
    '',
  ].join('\n');
  expected.set('docs/engineering/rule-checks.md', Buffer.from(rewriteLinksRelativeToTarget(rcDoc, '', 'docs/engineering'), 'utf8'));

  const validDec = new Set(
    fs.existsSync(absPath(root, 'docs/decisions.md'))
      ? [...fs.readFileSync(absPath(root, 'docs/decisions.md'), 'utf8').matchAll(/^\|\s*(D[0-9a-zA-Z]+-\d+)\s*\|/gm)].map((m) => m[1])
      : [],
  );
  const validPri = new Set(
    fs.existsSync(absPath(root, 'docs/design-principles.md'))
      ? [...fs.readFileSync(absPath(root, 'docs/design-principles.md'), 'utf8').matchAll(/\*\*(P\d+)\b/g)].map((m) => m[1])
      : [],
  );
  const validReq = rfcIndex.validReq;
  const supersededReq = rfcIndex.supersededReq;
  const seenIds = new Map<string, string>();
  for (const h of hardRules) {
    if (seenIds.has(h.id))
      errors.push(`REQ-HRN-048 agents/hard-rules.json: duplicate ID ${h.id}. Assign a unique ID in agents/hard-rules.json before running npm run agents:sync.`);
    else seenIds.set(h.id, 'agents/hard-rules.json');
    if (h.check !== 'review' && h.check !== 'unenforced') {
      if (supersededReq.has(h.check))
        errors.push(
          `REQ-HRN-048 agents/hard-rules.json: superseded requirement ${h.check}. Replace ${h.check} with its active successor before running npm run agents:sync.`,
        );
      else if (!validReq.has(h.check))
        errors.push(
          `REQ-HRN-048 agents/hard-rules.json: unresolved requirement ${h.check}. Update the requirement ID to match an RFC requirement table before running npm run agents:sync.`,
        );
    }
  }
  for (const r of areaRules) {
    for (const d of r.decisions)
      if (!validDec.has(d))
        errors.push(
          `REQ-HRN-048 ${r.relSource}: unresolved decision ${d}. Update the decision ID to match docs/decisions.md before running npm run agents:sync.`,
        );
    for (const p of r.principles)
      if (!validPri.has(p))
        errors.push(
          `REQ-HRN-048 ${r.relSource}: unresolved principle ${p}. Update the principle ID to match docs/design-principles.md before running npm run agents:sync.`,
        );
    for (const ref of [...r.rfcs, ...r.readFirst])
      if (readRef(root, ref, expected) === undefined)
        errors.push(
          `REQ-HRN-048 ${r.relSource}: unresolved reference ${ref}. Update the path or heading fragment to an existing file and section before running npm run agents:sync.`,
        );
    const reportedReqs = new Set<string>();
    const ruleInvs = validInvs.get(r.name) ?? [];
    for (const inv of ruleInvs) {
      if (seenIds.has(inv.id))
        errors.push(
          `REQ-HRN-048 ${r.relSource}: duplicate invariant ID ${inv.id} (also in ${seenIds.get(inv.id)}). Assign a unique invariant ID in ${r.relSource} before running npm run agents:sync.`,
        );
      else seenIds.set(inv.id, r.relSource);
      if (inv.check !== 'review' && inv.check !== 'unenforced') {
        if (supersededReq.has(inv.check)) {
          reportedReqs.add(inv.check);
          errors.push(
            `REQ-HRN-048 ${r.relSource}: superseded requirement ${inv.check}. Replace ${inv.check} with its active successor before running npm run agents:sync.`,
          );
        } else if (!validReq.has(inv.check)) {
          reportedReqs.add(inv.check);
          errors.push(
            `REQ-HRN-048 ${r.relSource}: unresolved requirement ${inv.check}. Update the requirement ID to match an RFC requirement table before running npm run agents:sync.`,
          );
        }
      }
    }
    validateReqReferences(
      r.relSource,
      [stripFrontmatterAndCodeBlocks(r.body), ...ruleInvs.map((inv) => inv.rule)],
      validReq,
      supersededReq,
      rfcIndex.supersededByArea,
      errors,
      reportedReqs,
    );
  }
}

function validateAndGenerateProfiles(
  root: string,
  fullMode: boolean,
  parsedRules: Map<string, ParsedRule>,
  indexedRfcs: IndexedRfc[],
  expected: Map<string, Buffer>,
  errors: string[],
  overflows: OverflowRecord,
): void {
  const dir = absPath(root, 'agents/profiles');
  if (!fs.existsSync(dir)) return;
  const profiles = new Map<string, ParsedProfile>();
  for (const e of fs
    .readdirSync(dir, { withFileTypes: true })
    .filter((x) => x.isFile() && x.name.endsWith('.md') && !isMacosMetadata(x.name))
    .sort((a, b) => a.name.localeCompare(b.name))) {
    const rel = `agents/profiles/${e.name}`;
    const base = e.name.slice(0, -3);
    const parsed = parseFrontmatter(fs.readFileSync(absPath(root, rel), 'utf8'));
    if (!parsed.valid) {
      errors.push(`REQ-HRN-250 ${rel}: ${parsed.reason}. Restore valid YAML frontmatter in ${rel} before running npm run agents:sync.`);
      continue;
    }
    const pName = typeof parsed.fields.profile === 'string' ? parsed.fields.profile.trim() : '';
    if (pName !== base)
      errors.push(
        `REQ-HRN-250 ${rel}: profile "${pName}" does not match filename "${base}". Set frontmatter profile to "${base}" or rename ${rel} before running npm run agents:sync.`,
      );
    const desc = typeof parsed.fields.description === 'string' ? parsed.fields.description.trim() : '';
    const readFull = Array.isArray(parsed.fields['read-full']) ? parsed.fields['read-full'].map((s) => s.trim()).filter(Boolean) : undefined;
    const search = Array.isArray(parsed.fields.search) ? parsed.fields.search.map((s) => s.trim()).filter(Boolean) : undefined;
    const bRaw = typeof parsed.fields.budget === 'string' ? parsed.fields.budget.trim() : '';
    const budget = /^\d+$/.test(bRaw) ? Number.parseInt(bRaw, 10) : 0;
    if (desc === '' || readFull === undefined || search === undefined || budget <= 0) {
      errors.push(
        `REQ-HRN-250 ${rel}: invalid frontmatter fields. Set non-empty description, read-full list, search list, and positive integer budget in ${rel} before running npm run agents:sync.`,
      );
      continue;
    }
    const body = parsed.body.endsWith('\n') ? parsed.body : `${parsed.body}\n`;
    if (body.length > PROFILE_BODY_MAX_CHARS)
      errors.push(
        `REQ-HRN-252 ${rel}: body is ${body.length} chars (limit ${PROFILE_BODY_MAX_CHARS}). Trim the profile body or move detail into its governing RFC before running npm run agents:sync.`,
      );
    for (const ref of [...readFull, ...search]) {
      if (ref.startsWith('{') || ref.endsWith('}')) {
        if (!PROFILE_PLACEHOLDERS.has(ref))
          errors.push(
            `REQ-HRN-251 ${rel}: unknown placeholder ${ref}. Replace ${ref} with a supported placeholder (${[...PROFILE_PLACEHOLDERS].join(', ')}) or a file reference before running npm run agents:sync.`,
          );
      } else if (fullMode && readRef(root, ref, expected) === undefined)
        errors.push(`REQ-HRN-251 ${rel}: unresolved entry ${ref}. Update ${ref} to an existing file and heading fragment before running npm run agents:sync.`);
    }
    profiles.set(base, { name: base, relSource: rel, description: desc, readFull, search, budget, body });
  }
  if (!fullMode) return;
  for (const n of REQUIRED_PROFILES)
    if (!profiles.has(n))
      errors.push(
        `REQ-HRN-250 agents/profiles/${n}.md: required profile "${n}" is missing. Create agents/profiles/${n}.md with the required frontmatter before running npm run agents:sync.`,
      );

  const measure = (refs: string[]): { files: CountedFile[]; total: number } => {
    const whole = new Set(refs.filter((r) => !r.includes('#') && !r.startsWith('{')));
    const seen = new Set<string>();
    const files: CountedFile[] = [];
    let total = 0;
    for (const ref of refs) {
      if (ref.startsWith('{') || seen.has(ref)) continue;
      const hashIdx = ref.indexOf('#');
      if (hashIdx !== -1 && whole.has(ref.slice(0, hashIdx))) continue;
      seen.add(ref);
      const slice = readRef(root, ref, expected);
      if (slice !== undefined) {
        files.push({ path: ref, chars: slice.length });
        total += slice.length;
      }
    }
    return { files, total };
  };
  const rfcTargets =
    indexedRfcs.length > 0
      ? indexedRfcs.map((r) => r.relPath)
      : fs.existsSync(absPath(root, 'rfcs'))
        ? fs
            .readdirSync(absPath(root, 'rfcs'), { withFileTypes: true })
            .filter((x) => x.isFile() && /^\d{4}-.+\.md$/.test(x.name))
            .map((x) => `rfcs/${x.name}`)
            .sort()
        : [];
  // REQ-HRN-294: a budget is soft (reported and recorded); only the context-window bound fails.
  const checkBudget = (label: string, m: { files: CountedFile[]; total: number }, p: ParsedProfile): void => {
    const verdict = classifyProfileTotal(m.total, p.budget);
    if (verdict === 'over-bound') errors.push(overBoundError(label, p.relSource, m));
    else if (verdict === 'over-budget') overflows.add({ subject: label, size: m.total, limit: p.budget }, overBudgetWarning(label, m.total, p.budget));
  };

  const summaryRows: string[][] = [];
  const sections: string[] = [];
  const names = [...REQUIRED_PROFILES.filter((n) => profiles.has(n)), ...[...profiles.keys()].filter((n) => !REQUIRED_PROFILES.includes(n)).sort()];
  for (const name of names) {
    const p = profiles.get(name);
    if (p === undefined) continue;
    const phs = p.readFull.filter((r) => r.startsWith('{'));
    const statics = p.readFull.filter((r) => !r.startsWith('{'));
    const lines = [
      `## ${p.name}`,
      '',
      wrapText(p.description),
      '',
      '- Always loaded: root guides and design principles.',
      '- Added by hook: `session-context` or `subagent-context`.',
      '- Added by area rule: area rule and directory guide for touched files.',
      wrapText(`Search on demand: ${p.search.length === 0 ? 'none' : p.search.map((s) => `\`${s}\``).join(', ')}.`, 80, '- ', '  '),
      '',
    ];
    if (phs.includes('{area}')) {
      let max = 0;
      const rows = AREA_RULES.flatMap((area) => {
        const r = parsedRules.get(area);
        if (r === undefined) return [];
        const m = measure([...statics, ...r.rfcs, ...r.readFirst]);
        max = Math.max(max, m.total);
        checkBudget(`${p.name} (${area})`, m, p);
        return [
          [`\`${area}\``, m.files.map((f) => `\`${f.path}\` (${f.chars})`).join(', ') || 'none', String(m.total), String(p.budget), String(p.budget - m.total)],
        ];
      });
      summaryRows.push([`\`${p.name}\``, `${max} (max area)`, String(p.budget), String(p.budget - max), phs.join(', ')]);
      lines.push(...mdTable(['Area', 'Counted files', 'Total', 'Budget', 'Room'], ['l', 'l', 'r', 'r', 'r'], rows), '');
    } else if (phs.includes('{rfc}')) {
      let max = 0;
      const rows = rfcTargets.map((rfcRel) => {
        const m = measure([...statics, rfcRel]);
        max = Math.max(max, m.total);
        checkBudget(`${p.name} (${rfcRel})`, m, p);
        return [`\`${rfcRel}\``, String(m.total), String(p.budget), String(p.budget - m.total)];
      });
      summaryRows.push([`\`${p.name}\``, `${max} (max RFC)`, String(p.budget), String(p.budget - max), phs.join(', ')]);
      const sm = measure(statics);
      if (sm.files.length > 0)
        lines.push(
          ...mdTable(
            ['Fixed read-in-full file', 'Chars'],
            ['l', 'r'],
            sm.files.map((f) => [`\`${f.path}\``, String(f.chars)]),
          ),
          '',
        );
      lines.push(...mdTable(['RFC', 'Total', 'Budget', 'Room'], ['l', 'r', 'r', 'r'], rows), '');
    } else {
      const m = measure(statics);
      checkBudget(p.name, m, p);
      summaryRows.push([`\`${p.name}\``, String(m.total), String(p.budget), String(p.budget - m.total), phs.join(', ') || 'none']);
      if (m.files.length > 0)
        lines.push(
          ...mdTable(
            ['Read-in-full file', 'Chars'],
            ['l', 'r'],
            m.files.map((f) => [`\`${f.path}\``, String(f.chars)]),
          ),
          '',
        );
      lines.push(`Read-in-full total: ${m.total} chars | Budget: ${p.budget} chars | Room: ${p.budget - m.total} chars`, '');
    }
    sections.push(lines.join('\n'));
  }
  const doc = [
    generatedComment('agents/profiles/', 'REQ-HRN-253'),
    '',
    '# Context profiles',
    '',
    ...mdTable(['Profile', 'Read-in-full total', 'Budget', 'Room', 'Placeholders'], ['l', 'r', 'r', 'r', 'l'], summaryRows),
    '',
    ...overflows.render(),
    ...sections,
  ]
    .join('\n')
    .trimEnd();
  expected.set('docs/engineering/context-profiles.md', Buffer.from(`${doc}\n`, 'utf8'));
}

function checkGitattributes(root: string, expected: Map<string, Buffer>, errors: string[]): void {
  const full = absPath(root, '.gitattributes');
  if (!fs.existsSync(full)) return;
  const patterns: string[] = [];
  for (const line of fs.readFileSync(full, 'utf8').replace(/\r\n/g, '\n').split('\n')) {
    const parts = line.trim().split(/\s+/);
    if (parts.length >= 2 && !parts[0].startsWith('#') && parts.slice(1).some((a) => a === 'linguist-generated=true' || a === 'linguist-generated')) {
      patterns.push(parts[0].replace(/^\//, ''));
    }
  }
  const check = [...expected.keys(), ...(fs.existsSync(absPath(root, 'docs/traceability.md')) ? ['docs/traceability.md'] : [])];
  const unmarked = check
    .filter((rel) => !patterns.some((p) => globToRegExp(p).test(rel) || (!p.includes('/') && globToRegExp(p).test(path.posix.basename(rel)))))
    .sort();
  if (unmarked.length > 0) {
    errors.push(`REQ-HRN-066 .gitattributes: generated file(s) lack linguist-generated=true: ${unmarked.join(', ')}. Add matching entries to .gitattributes.`);
  }
}

type ExpectedArtifacts = {
  expected: Map<string, Buffer>;
  reviewerSubagents: Set<string>;
  roster: SubagentSpec[];
  definitions: Map<string, DefinitionMeta>;
  overflows: OverflowRecord;
};

function buildExpectedArtifacts(root: string, errors: string[], check: boolean): ExpectedArtifacts {
  const expected = new Map<string, Buffer>();
  const reviewerSubagents = new Set<string>();
  const overflows = new OverflowRecord(root, check);
  const fullMode = fs.existsSync(absPath(root, 'agents/hard-rules.json'));
  const requireIssueWriter = fullMode && fs.existsSync(absPath(root, 'rfcs/0041-github-issue-governance.md'));

  // 1. Design principles (REQ-HRN-027, REQ-HRN-268)
  const principlesFull = absPath(root, 'docs/design-principles.md');
  if (!fs.existsSync(principlesFull)) {
    errors.push('REQ-HRN-268 docs/design-principles.md: source file is missing. Restore docs/design-principles.md before running npm run agents:sync.');
  } else {
    const sourcePrinciples = fs.readFileSync(principlesFull, 'utf8');
    const rewrittenBody = rewriteLinksRelativeToTarget(sourcePrinciples, 'docs');
    const agyPrinciples =
      '---\n' +
      'trigger: always_on\n' +
      'description: viewsesh design principles, generated from docs/design-principles.md\n' +
      '---\n\n' +
      `${generatedComment('docs/design-principles.md', 'D7141-048, REQ-HRN-268')}\n\n` +
      rewrittenBody;
    expected.set('.agents/rules/design-principles.md', Buffer.from(agyPrinciples, 'utf8'));

    const cursorPrinciples =
      '---\n' +
      'description: viewsesh design principles, generated from docs/design-principles.md\n' +
      'alwaysApply: true\n' +
      '---\n\n' +
      `${generatedComment('docs/design-principles.md', 'D7141-048, REQ-HRN-027')}\n\n` +
      rewrittenBody;
    expected.set('.cursor/rules/design-principles.mdc', Buffer.from(cursorPrinciples, 'utf8'));
  }

  // 2. Required saved prompts (REQ-HRN-284, REQ-HRN-186) and the roster of generated agent types (REQ-AGT-001)
  const requiredPrompts = fullMode ? [...REQUIRED_PROMPTS, ...FULL_MODE_REQUIRED_PROMPTS] : REQUIRED_PROMPTS;
  for (const promptRel of requiredPrompts) {
    if (!fs.existsSync(absPath(root, promptRel))) {
      const reqId = FULL_MODE_REQUIRED_PROMPTS.includes(promptRel) ? 'REQ-HRN-186' : 'REQ-HRN-284';
      errors.push(`${reqId} ${promptRel}: required saved prompt is missing. Restore ${promptRel} before running npm run agents:sync.`);
    }
  }
  if (requireIssueWriter) {
    for (const rel of ['agents/prompts/issue-writer.md', 'agents/profiles/issue-writer.md', 'agents/skills/issue-writer/SKILL.md']) {
      if (!fs.existsSync(absPath(root, rel))) {
        errors.push(
          `REQ-ISS-018 ${rel}: required canonical issue-writer source is missing (owner: author). Restore ${rel} and run npm run agents:sync followed by npm run check.`,
        );
      }
    }
  }
  const roster = loadRoster(root, errors) ?? [];

  // 3. Load compiled RFC index (RFC-0040 REQ-GOV-070) and generate research summary (REQ-HRN-296) before read-first and profile checks
  const rfcIndex = loadRfcIndex(root, fullMode, errors);
  generateResearchSummary(root, expected, overflows);

  // 4. Source rules in agents/rules/*.md (REQ-HRN-043, REQ-HRN-269, REQ-HRN-280)
  const parsedRules = new Map<string, ParsedRule>();
  const rulesDir = absPath(root, 'agents/rules');
  if (fs.existsSync(rulesDir)) {
    const ruleEntries = fs
      .readdirSync(rulesDir, { withFileTypes: true })
      .filter((e) => e.isFile() && e.name.endsWith('.md') && !isMacosMetadata(e.name))
      .sort((a, b) => a.name.localeCompare(b.name));

    for (const entry of ruleEntries) {
      const relSource = `agents/rules/${entry.name}`;
      const base = entry.name.slice(0, -'.md'.length);
      const raw = fs.readFileSync(absPath(root, relSource), 'utf8');
      const parsed = parseFrontmatter(raw);
      if (!parsed.valid) {
        errors.push(
          `REQ-HRN-280 ${relSource}: ${parsed.reason}. Restore valid YAML frontmatter with a non-empty paths list before running npm run agents:sync.`,
        );
        continue;
      }

      const rawPaths = parsed.fields.paths;
      let rulePaths: string[] = [];
      if (Array.isArray(rawPaths)) {
        rulePaths = rawPaths.map((p) => p.trim()).filter((p) => p !== '');
      } else if (typeof rawPaths === 'string' && rawPaths.trim() !== '') {
        rulePaths = [rawPaths.trim()];
      }
      if (rulePaths.length === 0) {
        errors.push(
          `REQ-HRN-280 ${relSource}: missing or empty paths field in YAML frontmatter. Restore valid YAML frontmatter with a non-empty paths list before running npm run agents:sync.`,
        );
        continue;
      }

      for (const p of rulePaths) {
        if (/\{[^}]*\}/.test(p)) {
          errors.push(
            `REQ-HRN-043 ${relSource}: path pattern "${p}" contains a brace expansion. Split brace patterns into separate path entries before running npm run agents:sync.`,
          );
        }
      }

      const rawDesc =
        typeof parsed.fields.description === 'string' && parsed.fields.description.trim() !== '' ? parsed.fields.description.trim() : `Area rule for ${base}.`;
      const pathsListText = rulePaths.join(', ');
      const agyDesc = `${rawDesc} (paths: ${pathsListText})`;
      const body = parsed.body.endsWith('\n') ? parsed.body : `${parsed.body}\n`;

      const toList = (v: FrontmatterValue | undefined): string[] => (Array.isArray(v) ? v.map((s) => s.trim()).filter(Boolean) : []);
      if (AREA_RULE_SET.has(base)) {
        parsedRules.set(base, {
          name: base,
          relSource,
          description: rawDesc,
          paths: rulePaths,
          rfcs: toList(parsed.fields.rfcs),
          decisions: toList(parsed.fields.decisions),
          principles: toList(parsed.fields.principles),
          readFirst: toList(parsed.fields['read-first']),
          invariants: parsed.objects.invariants ?? [],
          body,
          fields: parsed.fields,
        });
      }

      const agyRule =
        '---\n' +
        'trigger: model_decision\n' +
        `description: ${JSON.stringify(agyDesc)}\n` +
        '---\n\n' +
        `${generatedComment(relSource, 'REQ-HRN-269')}\n\n` +
        body;
      expected.set(`.agents/rules/${base}.md`, Buffer.from(agyRule, 'utf8'));

      const yamlPathsBlock = rulePaths.map((p) => `  - ${JSON.stringify(p)}`).join('\n');
      const claudeRule = '---\n' + `paths:\n${yamlPathsBlock}\n` + '---\n\n' + `${generatedComment(relSource, 'REQ-HRN-005')}\n\n` + body;
      expected.set(`.claude/rules/${base}.md`, Buffer.from(claudeRule, 'utf8'));

      const cursorRule =
        '---\n' +
        `description: ${JSON.stringify(rawDesc)}\n` +
        `globs:\n${yamlPathsBlock}\n` +
        'alwaysApply: false\n' +
        '---\n\n' +
        `${generatedComment(relSource, 'REQ-HRN-005')}\n\n` +
        body;
      expected.set(`.cursor/rules/${base}.mdc`, Buffer.from(cursorRule, 'utf8'));
    }
  }

  // 5. Full-mode area rules, hard rules, REVIEW.md and rule-checks.md (REQ-HRN-046..052, 069, 261)
  if (fullMode) {
    validateAndGenerateFullMode(root, parsedRules, rfcIndex, expected, errors);
  }

  // 6. Skills in agents/skills/<name>/ (REQ-HRN-058, REQ-HRN-059, REQ-HRN-270)
  const skillsDir = absPath(root, 'agents/skills');
  if (fs.existsSync(skillsDir)) {
    const skillDirs = fs
      .readdirSync(skillsDir, { withFileTypes: true })
      .filter((e) => e.isDirectory())
      .sort((a, b) => a.name.localeCompare(b.name));
    const foundSkills = new Set(skillDirs.map((d) => d.name));

    for (const dirEntry of skillDirs) {
      const skillRelDir = `agents/skills/${dirEntry.name}`;
      const skillMdRel = `${skillRelDir}/SKILL.md`;
      const skillMdFull = absPath(root, skillMdRel);
      if (!fs.existsSync(skillMdFull)) {
        errors.push(`REQ-HRN-058 ${skillMdRel}: missing SKILL.md. Add a valid SKILL.md before running npm run agents:sync.`);
      } else {
        const parsed = parseFrontmatter(fs.readFileSync(skillMdFull, 'utf8'));
        if (!parsed.valid) {
          errors.push(`REQ-HRN-058 ${skillMdRel}: ${parsed.reason}. Restore valid YAML frontmatter before running npm run agents:sync.`);
        } else {
          const nameVal = typeof parsed.fields.name === 'string' ? parsed.fields.name.trim() : '';
          const descVal = typeof parsed.fields.description === 'string' ? parsed.fields.description.trim() : '';
          if (nameVal !== dirEntry.name) {
            errors.push(
              `REQ-HRN-058 ${skillMdRel}: frontmatter name "${nameVal}" does not match directory "${dirEntry.name}". Set frontmatter name to "${dirEntry.name}" or rename the skill directory before running npm run agents:sync.`,
            );
          }
          if (descVal === '') {
            errors.push(
              `REQ-HRN-058 ${skillMdRel}: frontmatter description is missing or empty. Add a non-empty description to ${skillMdRel} before running npm run agents:sync.`,
            );
          }
          if (fullMode) {
            const tvVal = typeof parsed.fields['target-version'] === 'string' ? parsed.fields['target-version'].trim() : '';
            if (tvVal !== 'v0.0' && tvVal !== 'v0.1') {
              errors.push(
                `REQ-HRN-284 ${skillMdRel}: frontmatter target-version "${tvVal || '(missing)'}" must be v0.0 or v0.1. Set target-version to v0.0 or v0.1 in ${skillMdRel} before running npm run agents:sync.`,
              );
            }
          }
        }
      }
      const files = listFilesRecursive(root, skillRelDir);
      for (const fileRel of files) {
        const subRel = fileRel.slice('agents/skills/'.length);
        const bytes = fs.readFileSync(absPath(root, fileRel));
        expected.set(`.agents/skills/${subRel}`, bytes);
        expected.set(`.claude/skills/${subRel}`, bytes);
      }
    }
    if (fullMode) {
      for (const reqSkill of REQUIRED_SKILLS) {
        if (!foundSkills.has(reqSkill)) {
          errors.push(`REQ-HRN-059 agents/skills/${reqSkill}/SKILL.md: required skill "${reqSkill}" is missing. Add it before running npm run agents:sync.`);
        }
      }
    }
  }

  // 7. Context profiles and their overflows (REQ-HRN-250..253, REQ-HRN-294, REQ-HRN-295)
  validateAndGenerateProfiles(root, fullMode, parsedRules, rfcIndex.indexedRfcs, expected, errors, overflows);

  // 8. One definition per roster type on each harness (REQ-AGT-001, 003, 005, 006; REQ-HRN-186 to 189, 283, REQ-HCD-010)
  const codex = codexBindings(root, errors);
  const definitions = new Map<string, DefinitionMeta>();
  for (const spec of roster) {
    const promptText = fs.readFileSync(absPath(root, spec.sourcePrompt), 'utf8');
    errors.push(...promptBoundaryDefects(spec.sourcePrompt, promptText));
    const rendered = renderReviewer(
      spec,
      promptText,
      (source) => {
        const file = absPath(root, source);
        return fs.existsSync(file) ? fs.readFileSync(file, 'utf8') : undefined;
      },
      errors,
    );
    if (!rendered) continue;
    const { desc, body, hasProfile } = rendered;
    const comment = `${generatedComment(spec.sourcePrompt, 'REQ-AGT-001, REQ-HRN-187')}\n\n`;
    const emit = (harness: AgentHarness, rel: string, text: string | Buffer): void => {
      if (hasProfile) reviewerSubagents.add(rel);
      definitions.set(rel, { spec, harness });
      expected.set(rel, Buffer.isBuffer(text) ? text : Buffer.from(text, 'utf8'));
    };

    emit(
      'claude',
      `${AGENT_DIR.claude}/${spec.name}.md`,
      `---\nname: ${spec.name}\ndescription: ${yamlString(desc)}\nmodel: ${claudeModel(spec.name)}\n---\n\n${comment}${body}`,
    );
    emit(
      'cursor',
      `${AGENT_DIR.cursor}/${spec.name}.md`,
      `---\nname: ${spec.name}\ndescription: ${yamlString(desc)}\nreadonly: false\n---\n\n${comment}${body}`,
    );
    emit('grok', `${AGENT_DIR.grok}/${spec.name}.md`, `---\nname: ${spec.name}\ndescription: ${yamlString(desc)}\n---\n\n${comment}${body}`);
    emit(
      'antigravity',
      `${AGENT_DIR.antigravity}/${spec.name}.md`,
      `---\nname: ${spec.name}\ndescription: ${yamlString(`${desc} ${launchSentence(spec.name)}`)}\nmodel: inherit\n${antigravityToolsLine(spec)}\n---\n\n${comment}${body}`,
    );
    emit('opencode', `${AGENT_DIR.opencode}/${spec.name}.md`, `---\ndescription: ${yamlString(desc)}\nmode: subagent\n---\n\n${comment}${body}`);
    if (codex !== undefined) emit('codex', `${CODEX_AGENTS}/${spec.name}.toml`, codexReviewer(spec.name, spec.sourcePrompt, desc, body));
  }

  // 9. Hook bindings and command restrictions (REQ-HRN-286, REQ-HCD-011)
  expected.set('.agents/hooks.json', Buffer.from(generateAgyHooksJson(), 'utf8'));
  if (codex !== undefined) {
    expected.set(CODEX_HOOKS, codex.hooks);
    expected.set(CODEX_POLICY, codex.policy);
    checkCodexPaths(root, expected, errors, listFilesRecursive);
  }

  const matrix = buildHarnessMatrix(root, errors);
  if (matrix !== undefined) expected.set(HARNESS_MATRIX_PATH, Buffer.from(matrix, 'utf8'));

  // 10. .gitattributes verification (REQ-HRN-066)
  checkGitattributes(root, expected, errors);

  // 11. Observe-mode gate decisions (REQ-HRN-082)
  const gateModesFull = absPath(root, 'agents/gate-modes.json');
  if (fs.existsSync(gateModesFull)) {
    try {
      const cleanEnv = Object.fromEntries(Object.entries(process.env).filter(([k]) => !/^GIT_/i.test(k)));
      const runGit = (r: string, a: string[]) => {
        const x = spawnSync('git', ['-C', r, ...a], { env: cleanEnv, encoding: 'utf8', maxBuffer: 1 << 24 });
        return { status: x.error ? 1 : (x.status ?? 1), stdout: x.stdout ?? '', stderr: x.error ? x.error.message : (x.stderr ?? '') };
      };
      const execGit = (r: string, a: string[]) => {
        const res = runGit(r, a);
        if (res.status === 0 || a[0] !== 'merge-base' || a[1] !== '--is-ancestor' || !a[2]) return res;
        const shallow = runGit(r, ['rev-parse', '--is-shallow-repository']);
        if (shallow.status === 0 && shallow.stdout.trim() === 'true' && runGit(r, ['cat-file', '-e', `${a[2]}^{commit}`]).status !== 0)
          return { status: 0, stdout: '', stderr: '' };
        return res;
      };
      const res = validateGateModes(root, JSON.parse(fs.readFileSync(gateModesFull, 'utf8')), { execGit });
      if (!res.ok) errors.push(...res.errors);
    } catch (err) {
      errors.push(
        `REQ-HRN-262 agents/gate-modes.json: invalid JSON (${err instanceof Error ? err.message : String(err)}). Fix agents/gate-modes.json before running npm run agents:sync.`,
      );
    }
  }

  return { expected, reviewerSubagents, roster, definitions, overflows };
}

/** Strips YAML frontmatter and fenced code blocks before counting version entry paragraphs. */
function stripFrontmatterAndCodeBlocks(markdown: string): string {
  const normalized = markdown.replace(/\r\n/g, '\n');
  let lines = normalized.split('\n');
  if (lines[0] === '---') {
    for (let i = 1; i < lines.length; i += 1) {
      if (lines[i] === '---') {
        lines = lines.slice(i + 1);
        break;
      }
    }
  }
  const kept: string[] = [];
  let fence: string | undefined;
  for (const line of lines) {
    const fenceMatch = /^\s*(`{3,}|~{3,})/.exec(line);
    if (fenceMatch !== null) {
      const marker = fenceMatch[1][0];
      if (fence === undefined) fence = marker;
      else if (fence === marker) fence = undefined;
      kept.push('');
      continue;
    }
    if (fence === undefined) kept.push(line);
  }
  return kept.join('\n');
}

function countVersionEntryParagraphs(markdown: string): number {
  const stripped = stripFrontmatterAndCodeBlocks(markdown);
  const paragraphs = stripped.split(/\n[ \t]*\n+/);
  let count = 0;
  for (const para of paragraphs) {
    const firstNonEmpty = para
      .split('\n')
      .map((l) => l.trim())
      .find((l) => l !== '');
    if (firstNonEmpty !== undefined && /^v\d+\.\d+(?=\b|[^0-9])/.test(firstNonEmpty)) {
      count += 1;
    }
  }
  return count;
}

function linksToPrinciplesHistory(markdown: string): boolean {
  const stripped = stripFrontmatterAndCodeBlocks(markdown);
  for (const match of stripped.matchAll(/\[[^\]]+\]\(([^)\s]+)\)/g)) {
    const target = match[1].split(/[?#]/)[0];
    if (target === 'docs/design-principles-history.md') return true;
    const resolved = path.posix.normalize(path.posix.join('docs', target));
    if (resolved === 'docs/design-principles-history.md') return true;
  }
  return false;
}

function checkVersionEntries(root: string, errors: string[]): void {
  for (const rel of ['AGENTS.md', 'CLAUDE.md', 'docs/design-principles.md']) {
    const full = absPath(root, rel);
    if (!fs.existsSync(full)) continue;
    const content = fs.readFileSync(full, 'utf8');
    const count = countVersionEntryParagraphs(content);
    if (count > 1) {
      errors.push(
        `REQ-HRN-265 ${rel}: holds ${count} version entry paragraphs (limit 1). Move earlier version entries to history so at most one v<major>.<minor> entry remains.`,
      );
    }
    if (rel === 'docs/design-principles.md' && !linksToPrinciplesHistory(content)) {
      errors.push(
        'REQ-HRN-265 docs/design-principles.md: lacks a link to docs/design-principles-history.md. Add a Markdown link to design-principles-history.md.',
      );
    }
  }
}

function readCurrentText(root: string, rel: string, expected: Map<string, Buffer>): string | undefined {
  const full = absPath(root, rel);
  if (fs.existsSync(full)) return fs.readFileSync(full, 'utf8');
  const buf = expected.get(rel);
  return buf === undefined ? undefined : buf.toString('utf8');
}

function computeAlwaysLoadedStats(root: string, expected: Map<string, Buffer>): AlwaysLoadedStats {
  const countSet = (paths: string[]): HarnessBudget => {
    const files: CountedFile[] = [];
    let total = 0;
    for (const rel of paths) {
      const text = readCurrentText(root, rel, expected);
      if (text === undefined) continue;
      const chars = text.length;
      files.push({ path: rel, chars });
      total += chars;
    }
    return { total, files };
  };

  // Cursor alwaysApply: true rules
  const cursorRulePaths = new Set<string>();
  for (const rel of listFilesRecursive(root, '.cursor/rules')) {
    if (rel.endsWith('.mdc')) cursorRulePaths.add(rel);
  }
  for (const rel of expected.keys()) {
    if (rel.startsWith('.cursor/rules/') && rel.endsWith('.mdc')) cursorRulePaths.add(rel);
  }
  const cursorAlwaysApply: string[] = [];
  for (const rel of [...cursorRulePaths].sort()) {
    const text = readCurrentText(root, rel, expected);
    if (text === undefined) continue;
    const parsed = parseFrontmatter(text);
    if (parsed.valid && parsed.fields.alwaysApply === true) {
      cursorAlwaysApply.push(rel);
    }
  }

  // Antigravity trigger: always_on rules
  const agyRulePaths = new Set<string>();
  for (const rel of listFilesRecursive(root, '.agents/rules')) {
    if (rel.endsWith('.md')) agyRulePaths.add(rel);
  }
  for (const rel of expected.keys()) {
    if (rel.startsWith('.agents/rules/') && rel.endsWith('.md')) agyRulePaths.add(rel);
  }
  const agyAlwaysOn: string[] = [];
  for (const rel of [...agyRulePaths].sort()) {
    const text = readCurrentText(root, rel, expected);
    if (text === undefined) continue;
    const parsed = parseFrontmatter(text);
    if (parsed.valid && parsed.fields.trigger === 'always_on') {
      agyAlwaysOn.push(rel);
    }
  }

  return {
    claude: countSet(['CLAUDE.md', 'AGENTS.md', 'docs/design-principles.md']),
    cursor: countSet(['AGENTS.md', 'CLAUDE.md', ...cursorAlwaysApply]),
    antigravity: countSet(['AGENTS.md', ...agyAlwaysOn]),
  };
}

function checkAlwaysLoadedBudgets(stats: AlwaysLoadedStats, errors: string[]): void {
  const labels: readonly (readonly [HarnessName, string])[] = [
    ['claude', 'Claude Code'],
    ['cursor', 'Cursor'],
    ['antigravity', 'Antigravity'],
  ];
  for (const [key, label] of labels) {
    const budget = stats[key];
    if (budget.total > ALWAYS_LOADED_SOFT_BUDGET) {
      const fileLines = budget.files.map((f) => `  - ${f.path}: ${f.chars} characters`).join('\n');
      errors.push(
        `REQ-HRN-289 ${label}: always-loaded context is ${budget.total} characters (soft budget ${ALWAYS_LOADED_SOFT_BUDGET}):\n` +
          `${fileLines}\n` +
          'Remediation (choose one before merging, keeping every principle statement and decision citation intact):\n' +
          '  1. Move single-area detail into its governing area rule under agents/rules/.\n' +
          '  2. Trim prose in the counted files while keeping every principle statement, requirement reference and decision citation.\n' +
          '  3. Record a justified budget-increase decision in docs/decisions.md (or raise an RFI for the commander) and update the budget in RFC-0005 and RFC-0014.',
      );
    }
  }
}

function checkAgyRuleByteCap(root: string, expected: Map<string, Buffer>, errors: string[]): void {
  const agyRulePaths = new Set<string>();
  for (const rel of listFilesRecursive(root, '.agents/rules')) {
    if (rel.endsWith('.md')) agyRulePaths.add(rel);
  }
  for (const rel of expected.keys()) {
    if (rel.startsWith('.agents/rules/') && rel.endsWith('.md')) agyRulePaths.add(rel);
  }
  for (const rel of [...agyRulePaths].sort()) {
    const full = absPath(root, rel);
    const bytes = fs.existsSync(full) ? fs.readFileSync(full).byteLength : (expected.get(rel)?.byteLength ?? 0);
    if (bytes > AGY_RULE_MAX_BYTES) {
      errors.push(
        `REQ-HRN-276 ${rel}: ${bytes} bytes exceeds Antigravity's ${AGY_RULE_MAX_BYTES}-byte per-file rule cap. Move detail into an area rule under agents/rules/ or an RFC so Antigravity loads the full rule without silent truncation.`,
      );
    }
  }
}

/** Statement (b) of the REQ-HRN-187 prompt boundary, matched after whitespace runs collapse to one space. */
const CALLING_SESSION_STATEMENT_RE = /`git add`, `commit` and `push`[^.]*calling session/;

/**
 * REQ-HRN-187 (TC-0005-55 control 8): the canonical prompt of each roster type cites `REQ-HRN-187` at its write
 * boundary and states that `git add`, `commit` and `push` stay with the calling session or mission. Both are read from the
 * prompt body the agent receives, after its YAML frontmatter. Each diagnostic names only the statement that is missing.
 */
function promptBoundaryDefects(promptRel: string, promptText: string): string[] {
  const text = promptText
    .replace(/\r\n/g, '\n')
    .replace(/^---\n[\s\S]*?\n---(?:\n|$)/, '')
    .replace(/\s+/g, ' ');
  const defects: string[] = [];
  if (!text.includes('REQ-HRN-187')) {
    defects.push(
      `REQ-HRN-187 ${promptRel}: the write-boundary citation REQ-HRN-187 is missing. Restore the REQ-HRN-187 citation where the prompt states the role's write boundary and rerun npm run agents:sync -- --check.`,
    );
  }
  if (!CALLING_SESSION_STATEMENT_RE.test(text)) {
    defects.push(
      `REQ-HRN-187 ${promptRel}: the calling-session statement is missing (\`git add\`, \`commit\` and \`push\` stay with the calling session or mission). Restore that statement and rerun npm run agents:sync -- --check.`,
    );
  }
  return defects;
}

/** The frontmatter lines of a Markdown definition, or an empty list where it has none. */
function definitionFrontmatter(text: string): string[] {
  const m = /^---\n([\s\S]*?)\n---(?:\n|$)/.exec(text.replace(/\r\n/g, '\n'));
  return m === null ? [] : m[1].split('\n');
}

/** The top-level keys, bare or quoted, of a TOML file and their raw values, read outside multi-line strings and tables. */
function tomlTopLevel(text: string): Array<{ key: string; value: string }> {
  const out: Array<{ key: string; value: string }> = [];
  for (const line of text
    .replace(/\r\n/g, '\n')
    .replace(/"""[\s\S]*?"""|'''[\s\S]*?'''/g, '""')
    .split('\n')) {
    if (/^\s*\[/.test(line)) break;
    const m = /^\s*(?:"([^"]+)"|'([^']+)'|([A-Za-z0-9_-]+))\s*=\s*(.*)$/.exec(line);
    if (m !== null) out.push({ key: m[1] ?? m[2] ?? m[3], value: m[4].trim() });
  }
  return out;
}

/**
 * The key, model and launch-sentence defects of one generated definition's text (REQ-AGT-003, REQ-AGT-005,
 * REQ-AGT-006). Each defect names the key, value or sentence; the caller adds the path and the repair.
 */
function definitionDefects(meta: DefinitionMeta, text: string): string[] {
  const defects: string[] = [];
  const name = meta.spec.name;
  if (meta.harness === 'codex') {
    for (const { key, value } of tomlTopLevel(text)) {
      if (key === 'features') defects.push('REQ-AGT-003 carries a features key, which REQ-AGT-003 forbids in .codex/agents/');
      if (key === 'model') defects.push(`REQ-AGT-005 carries a model key (${value}), which REQ-AGT-005 forbids in .codex/agents/`);
    }
    return defects;
  }
  const lines = definitionFrontmatter(text);
  const keys = lines.flatMap((line) => /^([A-Za-z_][\w-]*):/.exec(line)?.[1] ?? []);
  const forbidden: Record<Exclude<AgentHarness, 'codex'>, readonly string[]> = {
    claude: ['tools'],
    cursor: ['tools'],
    grok: ['readonly', 'tools', 'disallowedTools'],
    antigravity: [],
    opencode: ['permissions', 'permission', 'tools'],
  };
  for (const key of forbidden[meta.harness]) {
    if (keys.includes(key)) defects.push(`REQ-AGT-003 carries a ${key} key, which REQ-AGT-003 forbids in ${AGENT_DIR[meta.harness]}/`);
  }
  const modelLines = lines.filter((line) => line.startsWith('model:'));
  const modelValue = modelLines.length === 1 ? (unquoteYamlScalar(modelLines[0].slice('model:'.length)) ?? modelLines[0]) : undefined;
  const wantModel = meta.harness === 'claude' ? claudeModel(name) : meta.harness === 'antigravity' ? 'inherit' : undefined;
  if (wantModel === undefined) {
    if (modelLines.length > 0) defects.push(`REQ-AGT-005 carries a model key, which REQ-AGT-005 forbids in ${AGENT_DIR[meta.harness]}/`);
  } else if (modelLines.length === 0) {
    defects.push(`REQ-AGT-005 lacks the model key; REQ-AGT-005 gives model: ${wantModel}`);
  } else if (modelLines.length > 1 || modelValue !== wantModel) {
    defects.push(`REQ-AGT-005 carries model: ${modelLines.map((l) => l.slice('model:'.length).trim()).join(', ')}; REQ-AGT-005 gives model: ${wantModel}`);
  }
  if (meta.harness === 'antigravity') {
    const want = antigravityToolsLine(meta.spec);
    const toolLines = lines.filter((line) => line.startsWith('tools:'));
    if (toolLines.length !== 1 || toolLines[0] !== want) {
      defects.push(
        `REQ-AGT-003 holds a tools key other than the one line "${want}"; found ${toolLines.length === 0 ? 'no tools key' : JSON.stringify(toolLines.join(' | '))}`,
      );
    }
    const sentence = launchSentence(name);
    const descLine = lines.find((line) => line.startsWith('description:'));
    const description = descLine === undefined ? '' : (unquoteYamlScalar(descLine.slice('description:'.length)) ?? '');
    if (!description.endsWith(sentence)) defects.push(`REQ-AGT-006 holds a description that does not end with "${sentence}"`);
  }
  return defects;
}

/** The code spans of a Markdown text outside fenced code blocks, each with its 1-based line (REQ-AGT-002). */
function codeSpansOutsideFences(markdown: string): Array<{ line: number; text: string }> {
  const spans: Array<{ line: number; text: string }> = [];
  let fence: string | undefined;
  const lines = markdown.replace(/\r\n/g, '\n').split('\n');
  for (let i = 0; i < lines.length; i += 1) {
    const open = /^\s{0,3}(`{3,}|~{3,})/.exec(lines[i]);
    if (fence !== undefined) {
      if (open !== null && open[1][0] === fence[0] && open[1].length >= fence.length && lines[i].trim() === open[1]) fence = undefined;
      continue;
    }
    if (open !== null) {
      fence = open[1];
      continue;
    }
    for (const m of lines[i].matchAll(/(`+)(.+?)\1(?!`)/g)) spans.push({ line: i + 1, text: m[2].trim() });
  }
  return spans;
}

/** REQ-AGT-002: every dispatch reference (a code span that starts with `agent:`) in the agent sources names a roster type. */
function dispatchDefects(root: string, roster: readonly SubagentSpec[]): string[] {
  const names = new Set(roster.map((spec) => spec.name));
  const defects: string[] = [];
  for (const dir of DISPATCH_SOURCE_DIRS) {
    for (const rel of listFilesRecursive(root, dir).filter((f) => f.endsWith('.md'))) {
      for (const span of codeSpansOutsideFences(fs.readFileSync(absPath(root, rel), 'utf8'))) {
        if (!span.text.startsWith('agent:')) continue;
        const type = span.text.slice('agent:'.length);
        if (!names.has(type)) {
          defects.push(
            `REQ-AGT-002 ${rel}:${span.line}: the dispatch reference names type "${type}", which is no roster type. Add the type under REQ-AGT-008 or reword the instruction, then ${RETEST}.`,
          );
        }
      }
    }
  }
  return defects;
}

/** The inline Markdown links of a text outside fenced code blocks and code spans, each with its 1-based line. */
function inlineLinksOutsideCode(markdown: string): Array<{ line: number; link: string; target: string }> {
  const links: Array<{ line: number; link: string; target: string }> = [];
  let fence: string | undefined;
  const lines = markdown.replace(/\r\n/g, '\n').split('\n');
  for (let i = 0; i < lines.length; i += 1) {
    const open = /^\s{0,3}(`{3,}|~{3,})/.exec(lines[i]);
    if (fence !== undefined) {
      if (open !== null && open[1][0] === fence[0] && open[1].length >= fence.length && lines[i].trim() === open[1]) fence = undefined;
      continue;
    }
    if (open !== null) {
      fence = open[1];
      continue;
    }
    const prose = lines[i].replace(/(`+).+?\1(?!`)/g, (m) => ' '.repeat(m.length));
    for (const m of prose.matchAll(/\[[^\]]*\]\(([^)\s]+)(?:\s+"[^"]*")?\)/g)) {
      links.push({ line: i + 1, link: lines[i].slice(m.index, m.index + m[0].length), target: m[1] });
    }
  }
  return links;
}

/**
 * REQ-AGT-007: no generated definition holds an inline link that resolves to the saved prompt or profile it inlines.
 * Each diagnostic names the generated file and the link's line there, and the source file that holds the link.
 */
function selfLinkDefects(root: string, roster: readonly SubagentSpec[], expected: Map<string, Buffer>, definitions: Map<string, DefinitionMeta>): string[] {
  const defects: string[] = [];
  for (const spec of roster) {
    const inlined = [spec.sourcePrompt, ...(spec.profilePath === undefined ? [] : [spec.profilePath])];
    for (const source of inlined) {
      const full = absPath(root, source);
      if (!fs.existsSync(full)) continue;
      for (const link of inlineLinksOutsideCode(fs.readFileSync(full, 'utf8'))) {
        if (/^[a-z][a-z0-9+.-]*:/i.test(link.target) || link.target.startsWith('#')) continue;
        const resolved = path.posix.normalize(path.posix.join(path.posix.dirname(source), link.target.split('#')[0]));
        if (!inlined.includes(resolved)) continue;
        for (const [rel, meta] of definitions) {
          if (meta.spec.name !== spec.name) continue;
          const text = expected.get(rel)?.toString('utf8') ?? '';
          const line =
            text
              .replace(/\r\n/g, '\n')
              .split('\n')
              .findIndex((l) => l.includes(link.link)) + 1;
          defects.push(
            `REQ-AGT-007 ${rel}:${line}: the inline link ${link.link} from ${source}:${link.line} resolves to ${resolved}, which this definition already holds. Reword ${source}, then ${RETEST}.`,
          );
        }
      }
    }
  }
  return defects;
}

/** REQ-AGT-008: each roster type outside the existing seven names its own agent RFC, and that file exists. */
function agentRfcDefects(root: string, roster: readonly SubagentSpec[]): string[] {
  const defects: string[] = [];
  for (const spec of roster) {
    if (TYPES_WITHOUT_AGENT_RFC.has(spec.name)) continue;
    const want = `rfcs/<NNNN>-agent-${spec.name}.md`;
    const fix = `Write that RFC from REF-0044-01, correct the entry in ${ROSTER_REL} and rerun npm run agents:sync -- --check.`;
    if (spec.rfc === undefined) {
      defects.push(`REQ-AGT-008 ${ROSTER_REL}: type ${spec.name} names no agent rfc; it needs ${want}. ${fix}`);
    } else if (!new RegExp(`^rfcs/\\d{4}-agent-${spec.name}\\.md$`).test(spec.rfc)) {
      defects.push(`REQ-AGT-008 ${ROSTER_REL}: type ${spec.name} names ${spec.rfc}, which is not of the form ${want}. ${fix}`);
    } else if (!fs.existsSync(absPath(root, spec.rfc))) {
      defects.push(`REQ-AGT-008 ${ROSTER_REL}: type ${spec.name} names ${spec.rfc}, which does not exist. ${fix}`);
    }
  }
  return defects;
}

function subagentWritePermissionDefect(rel: string, actualText: string): string | undefined {
  const normalized = actualText.replace(/\r\n/g, '\n');
  if (rel.startsWith('.claude/agents/') && rel.endsWith('.md')) {
    const fm = /^---\n([\s\S]*?)\n---\n/.exec(normalized)?.[1] ?? '';
    if (/^disallowedTools:/m.test(fm)) {
      return 'restricts file-write permission (disallowedTools found; omit disallowedTools per REQ-HRN-187)';
    }
    return undefined;
  }
  if (rel.startsWith('.cursor/agents/') && rel.endsWith('.md')) {
    const fm = /^---\n([\s\S]*?)\n---\n/.exec(normalized)?.[1] ?? '';
    if (/^readonly:\s*true$/m.test(fm) || !/^readonly:\s*false$/m.test(fm)) {
      return 'restricts file-write permission (expected readonly: false per REQ-HRN-187)';
    }
    return undefined;
  }
  if (rel.startsWith('.agents/agents/') && rel.endsWith('.md')) {
    const fm = /^---\n([\s\S]*?)\n---\n/.exec(normalized)?.[1] ?? '';
    const toolsMatch = /^tools:\s*\[([^\]]*)\]$/m.exec(fm);
    const tools =
      toolsMatch === null
        ? []
        : toolsMatch[1]
            .split(',')
            .map((s) => s.trim())
            .filter(Boolean);
    const missing = (['write_file', 'edit_file'] as const).filter((t) => !tools.includes(t));
    if (missing.length > 0) {
      return `missing file-write permission in tools allowlist (missing ${missing.join(', ')} per REQ-HRN-187)`;
    }
    return undefined;
  }
  if (rel.startsWith(`${CODEX_AGENTS}/`) && rel.endsWith('.toml')) {
    // A sandbox_mode key, bare or quoted, whose value holds read-only in any TOML string form restricts writes
    // (REQ-HRN-187, TC-0005-55 control 4); a multi-line string value is read to its closing delimiter.
    for (const m of normalized.matchAll(/^[ \t]*(?:sandbox_mode|"sandbox_mode"|'sandbox_mode')[ \t]*=[ \t]*("""[\s\S]*?"""|'''[\s\S]*?'''|[^\n]*)/gm)) {
      if ((m[1] ?? '').includes('read-only')) {
        return 'restricts file-write permission (a sandbox_mode key whose value holds read-only found; permit durable review writes per REQ-HRN-187)';
      }
    }
    return undefined;
  }
  return undefined;
}

/** Synchronizes or checks generated harness artifacts for the repository at `root`. */
export function runSync(root: string, options: SyncOptions): SyncResult {
  const sourceErrors: string[] = [];
  const { expected, reviewerSubagents, roster, definitions, overflows } = buildExpectedArtifacts(root, sourceErrors, options.check);
  const { warnings } = overflows;
  const emptyStats: AlwaysLoadedStats = {
    claude: { total: 0, files: [] },
    cursor: { total: 0, files: [] },
    antigravity: { total: 0, files: [] },
  };

  if (sourceErrors.length > 0) {
    return {
      ok: false,
      errors: sourceErrors,
      warnings,
      written: [],
      removed: [],
      alwaysLoaded: emptyStats,
    };
  }

  const generatedDirs = expected.has(CODEX_HOOKS) ? [...GENERATED_DIRS, CODEX_AGENTS] : GENERATED_DIRS;
  if (!options.check) {
    const written: string[] = [];
    const removed: string[] = [];

    for (const [rel, buf] of expected) {
      const full = absPath(root, rel);
      const current = fs.existsSync(full) ? fs.readFileSync(full) : undefined;
      if (current === undefined || !current.equals(buf)) {
        fs.mkdirSync(path.dirname(full), { recursive: true });
        fs.writeFileSync(full, buf);
        written.push(rel);
      }
    }

    for (const genDir of generatedDirs) {
      for (const rel of listFilesRecursive(root, genDir)) {
        if (!expected.has(rel)) {
          fs.rmSync(absPath(root, rel));
          removed.push(rel);
        }
      }
      if (genDir !== CODEX_AGENTS) pruneEmptyDirs(root, genDir);
    }

    const alwaysLoaded = computeAlwaysLoadedStats(root, expected);
    return { ok: true, errors: [], warnings, written, removed, alwaysLoaded };
  }

  // Check mode (--check); the ## Overflows record is compared in every cell except Since (REQ-HRN-295).
  const errors: string[] = [...overflows.drift];

  for (const [rel, expectedBuf] of expected) {
    const full = absPath(root, rel);
    const reqTag = rel === HARNESS_MATRIX_PATH ? 'REQ-HEN-007' : reviewerSubagents.has(rel) ? 'REQ-HRN-006 REQ-HRN-283' : 'REQ-HRN-006';
    if (!fs.existsSync(full)) {
      errors.push(`${reqTag} ${rel}: generated file is missing. Run npm run agents:sync to generate it.`);
      continue;
    }
    // REQ-HRN-187, REQ-AGT-003, 005 and 006: the invariants hold on the output the sync template generates and on the
    // file on disk, so a regressed template fails --check even when the on-disk file matches it.
    const meta = definitions.get(rel);
    const templateDefect = subagentWritePermissionDefect(rel, expectedBuf.toString('utf8'));
    if (templateDefect !== undefined) {
      errors.push(
        `REQ-HRN-187 ${reqTag} ${rel}: the sync template output ${templateDefect}. Repair the sync template in tools/agent-sync/src/, run npm run agents:sync, and rerun npm run agents:sync -- --check.`,
      );
    }
    const templateDefects = meta === undefined ? [] : definitionDefects(meta, expectedBuf.toString('utf8'));
    for (const defect of templateDefects) {
      const [id, ...what] = defect.split(' ');
      errors.push(
        `${id} ${rel}: the sync template output ${what.join(' ')}. Correct the generator in tools/agent-sync/src/ or the roster entry, then ${RETEST}.`,
      );
    }
    const actualBuf = fs.readFileSync(full);
    if (!actualBuf.equals(expectedBuf)) {
      const actualText = actualBuf.toString('utf8');
      const writePermDefect = subagentWritePermissionDefect(rel, actualText);
      const diskDefects = meta === undefined ? [] : definitionDefects(meta, actualText).filter((d) => !templateDefects.includes(d));
      for (const defect of diskDefects) {
        const [id, ...what] = defect.split(' ');
        errors.push(`${id} ${rel}: the file on disk ${what.join(' ')}. Correct the generator or the roster entry if needed, then ${RETEST}.`);
      }
      if (writePermDefect !== undefined && writePermDefect !== templateDefect) {
        errors.push(
          `REQ-HRN-187 ${reqTag} ${rel}: ${writePermDefect}. Repair the sync template if needed, run npm run agents:sync, and rerun npm run agents:sync -- --check.`,
        );
      } else if (diskDefects.length === 0) {
        errors.push(`${reqTag} ${rel}: generated file differs from its source. Run npm run agents:sync to regenerate it.`);
      }
    }
  }

  for (const genDir of generatedDirs) {
    for (const rel of listFilesRecursive(root, genDir)) {
      if (!expected.has(rel)) {
        const req = /^\.(?:claude|cursor|grok|agents|opencode|codex)\/agents\//.test(rel) ? 'REQ-AGT-001 REQ-HRN-006' : 'REQ-HRN-006';
        errors.push(`${req} ${rel}: unmanaged file in generated directory has no source. Remove it or add its source and run npm run agents:sync.`);
      }
    }
  }

  // REQ-AGT-002, 007 and 008: the dispatch references, self-links and agent RFCs of the roster.
  errors.push(...dispatchDefects(root, roster), ...selfLinkDefects(root, roster, expected, definitions), ...agentRfcDefects(root, roster));

  checkHarnessMatrixColumns(root, errors);
  checkVersionEntries(root, errors);
  const alwaysLoaded = computeAlwaysLoadedStats(root, expected);
  checkAlwaysLoadedBudgets(alwaysLoaded, errors);
  checkAgyRuleByteCap(root, expected, errors);

  return {
    ok: errors.length === 0,
    errors,
    warnings,
    written: [],
    removed: [],
    alwaysLoaded,
  };
}

const USAGE = `Usage: node tools/agent-sync/src/sync.ts [--check] [--root <dir>] [--help]

Generates and verifies Claude Code, Cursor, Antigravity, Codex and OpenCode
harness artifacts from docs/design-principles.md and agents/, with one agent
definition per type of agents/agent-types.json (RFC-0005, RFC-0023, RFC-0044).

Options:
  --check       Verify generated files, version entries, always-loaded budgets
                and Antigravity rule byte limits without modifying files.
  --root <dir>  Run against <dir> instead of this repository root.
  --help, -h    Print this text.

A context profile over its budget, or a research summary over its 8,000-character
cap, prints one warning line and keeps a row in the Overflows table of
docs/engineering/context-profiles.md; the run still exits 0. A profile total over
the context-window bound of 1,750,000 characters exits 1 (REQ-HRN-294..296).

Exit codes: 0 clean, 1 drift or validation failure, 2 usage error, 3 internal error.
`;

export function main(args: string[]): number {
  if (args.includes('--help') || args.includes('-h')) {
    process.stdout.write(USAGE);
    return 0;
  }

  let check = false;
  let root = REPO_ROOT;
  for (let i = 0; i < args.length; i += 1) {
    const arg = args[i];
    if (arg === '--check') {
      check = true;
    } else if (arg === '--root') {
      const value = args[i + 1];
      if (value === undefined || value === '') {
        process.stderr.write(`--root requires a directory\n\n${USAGE}`);
        return 2;
      }
      if (!fs.existsSync(value) || !fs.statSync(value).isDirectory()) {
        process.stderr.write(`--root ${value} is not a directory\n\n${USAGE}`);
        return 2;
      }
      root = path.resolve(value);
      i += 1;
    } else {
      process.stderr.write(`unknown argument: ${arg}\n\n${USAGE}`);
      return 2;
    }
  }

  const result = runSync(root, { check });
  for (const warning of result.warnings) process.stderr.write(`${warning}\n`);
  if (!result.ok) {
    for (const err of result.errors) {
      process.stderr.write(`${err}\n`);
    }
    return 1;
  }

  const { claude, cursor, antigravity } = result.alwaysLoaded;
  const modeLabel = check ? 'check clean' : `synced (${result.written.length} written, ${result.removed.length} removed)`;
  process.stdout.write(
    `agents:sync: ${modeLabel} | always-loaded chars: Claude Code=${claude.total}, Cursor=${cursor.total}, Antigravity=${antigravity.total} (budget ${ALWAYS_LOADED_SOFT_BUDGET})\n`,
  );
  return 0;
}

if (process.argv[1] !== undefined && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    process.exitCode = main(process.argv.slice(2));
  } catch (err) {
    process.stderr.write(`agents:sync: internal error: ${err instanceof Error ? err.message : String(err)}\n`);
    process.exitCode = 3;
  }
}
