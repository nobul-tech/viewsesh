// Harness artifact generator and checker: REQ-HRN-005, 006, 015, 027, 041,
// 265, 268..272, 275, 276, 280, 281 (RFC-0005). Plain Node 26 built-ins only.

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const REPO_ROOT = path.resolve(import.meta.dirname, '..', '..', '..');

const ALWAYS_LOADED_SOFT_BUDGET = 24_000;
const AGY_RULE_MAX_BYTES = 24_000;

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
  written: string[];
  removed: string[];
  alwaysLoaded: AlwaysLoadedStats;
};

export type SyncOptions = {
  check: boolean;
};

type FrontmatterValue = string | boolean | string[];

type ParsedFrontmatter = { valid: true; fields: Record<string, FrontmatterValue>; body: string } | { valid: false; reason: string };

type SubagentSpec = {
  name: string;
  sourcePrompt: string;
  tools: readonly string[];
  readonly: boolean;
  claudeCursorReq: string;
  profilePath?: string;
};

const SUBAGENTS: readonly SubagentSpec[] = [
  {
    name: 'doc-reviewer',
    sourcePrompt: 'agents/prompts/doc-reviewer.md',
    tools: ['read_file', 'edit_file', 'run_command', 'send_message'],
    readonly: false,
    claudeCursorReq: 'REQ-HRN-005, REQ-HRN-015',
    profilePath: 'agents/profiles/doc-reviewer.md',
  },
  {
    name: 'code-reviewer',
    sourcePrompt: 'agents/prompts/code-reviewer.md',
    tools: ['read_file', 'run_command', 'send_message'],
    readonly: true,
    claudeCursorReq: 'REQ-HRN-005, REQ-HRN-041',
    profilePath: 'agents/profiles/code-reviewer.md',
  },
  {
    name: 'compliance-verifier',
    sourcePrompt: 'agents/prompts/compliance-verifier.md',
    tools: ['read_file', 'run_command', 'send_message'],
    readonly: true,
    claudeCursorReq: 'REQ-HRN-281',
  },
];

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
  let activeListKey: string | undefined;
  let activeScalarKey: string | undefined;

  for (let i = 1; i < closeIdx; i += 1) {
    const line = lines[i];
    const trimmed = line.trim();
    if (trimmed === '' || trimmed.startsWith('#')) continue;

    // Indented block sequence item or scalar continuation
    if (/^[ \t]+/.test(line)) {
      if (trimmed.startsWith('- ')) {
        if (activeListKey === undefined) {
          return { valid: false, reason: `unexpected YAML list item at line ${i + 1}` };
        }
        const item = unquoteYamlScalar(trimmed.slice(2));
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
      // Nested object fields (e.g. invariants entries in future area rules) are allowed to pass through
      if (activeListKey !== undefined) {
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
  return { valid: true, fields, body };
}

function yamlString(value: string): string {
  if (value === '' || /[:#[\]{},&*!|>'"%@`\n]/.test(value) || value.trim() !== value) {
    return JSON.stringify(value);
  }
  return value;
}

/** Rewrites relative Markdown link targets outside code blocks and inline code spans. */
function rewriteLinksRelativeToRoot(markdown: string, sourceDirPosix: string): string {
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
    out.push(rewriteLineLinksOutsideInlineCode(line, sourceDirPosix));
  }
  return out.join('\n');
}

function rewriteLineLinksOutsideInlineCode(line: string, sourceDirPosix: string): string {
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
    result += rewriteSegmentLinks(segment, sourceDirPosix);
    if (nextTick === -1) break;
    i = nextTick;
  }
  return result;
}

function rewriteSegmentLinks(segment: string, sourceDirPosix: string): string {
  return segment.replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (full, label: string, target: string) => {
    if (target.startsWith('#') || target.startsWith('/') || /^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(target)) {
      return full;
    }
    const suffixIdx = target.search(/[?#]/);
    const filePart = suffixIdx === -1 ? target : target.slice(0, suffixIdx);
    const suffix = suffixIdx === -1 ? '' : target.slice(suffixIdx);
    if (filePart === '') return full;
    const rewritten = path.posix.normalize(path.posix.join(sourceDirPosix, filePart));
    return `[${label}](${rewritten}${suffix})`;
  });
}

function generateAgyHooksJson(): string {
  const config = {
    'viewsesh-credential-guard': {
      PreToolUse: [
        {
          matcher: 'read_file|run_command|call_mcp_tool|mcp_.*',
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
      Stop: [
        {
          type: 'command',
          command: 'node ../tools/agent-hooks/src/check-on-stop.ts --via agy',
          timeout: 60,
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

function readOptionalProfileBody(root: string, profilePath: string, errors: string[]): string | undefined {
  const full = absPath(root, profilePath);
  if (!fs.existsSync(full)) return undefined;
  const raw = fs.readFileSync(full, 'utf8');
  const parsed = parseFrontmatter(raw);
  if (!parsed.valid) {
    errors.push(`REQ-HRN-271 ${profilePath}: ${parsed.reason}. Restore valid YAML frontmatter before running npm run agents:sync.`);
    return undefined;
  }
  return parsed.body.trim();
}

function buildExpectedArtifacts(root: string, errors: string[]): Map<string, Buffer> {
  const expected = new Map<string, Buffer>();

  // 1. Design principles (REQ-HRN-027, REQ-HRN-268)
  const principlesFull = absPath(root, 'docs/design-principles.md');
  if (!fs.existsSync(principlesFull)) {
    errors.push('REQ-HRN-268 docs/design-principles.md: source file is missing. Restore docs/design-principles.md before running npm run agents:sync.');
  } else {
    const sourcePrinciples = fs.readFileSync(principlesFull, 'utf8');
    const rewrittenBody = rewriteLinksRelativeToRoot(sourcePrinciples, 'docs');
    const agyPrinciples =
      '---\n' +
      'trigger: always_on\n' +
      'description: viewsesh design principles, generated from docs/design-principles.md\n' +
      '---\n\n' +
      '<!-- Generated from docs/design-principles.md (D7141-048, REQ-HRN-268); edit the source and run npm run agents:sync. -->\n\n' +
      rewrittenBody;
    expected.set('.agents/rules/design-principles.md', Buffer.from(agyPrinciples, 'utf8'));

    const cursorPrinciples =
      '---\n' +
      'description: viewsesh design principles, generated from docs/design-principles.md\n' +
      'alwaysApply: true\n' +
      '---\n\n' +
      '<!-- Generated from docs/design-principles.md (D7141-048, REQ-HRN-027); edit the source and run npm run agents:sync. -->\n\n' +
      rewrittenBody;
    expected.set('.cursor/rules/design-principles.mdc', Buffer.from(cursorPrinciples, 'utf8'));
  }

  // 2. Source rules in agents/rules/*.md (REQ-HRN-269, REQ-HRN-280)
  const rulesDir = absPath(root, 'agents/rules');
  if (fs.existsSync(rulesDir)) {
    const ruleEntries = fs
      .readdirSync(rulesDir, { withFileTypes: true })
      .filter((e) => e.isFile() && e.name.endsWith('.md'))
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

      const rawDesc =
        typeof parsed.fields.description === 'string' && parsed.fields.description.trim() !== '' ? parsed.fields.description.trim() : `Area rule for ${base}.`;
      const pathsListText = rulePaths.join(', ');
      const agyDesc = `${rawDesc} (paths: ${pathsListText})`;
      const body = parsed.body.endsWith('\n') ? parsed.body : `${parsed.body}\n`;

      const agyRule =
        '---\n' +
        'trigger: model_decision\n' +
        `description: ${JSON.stringify(agyDesc)}\n` +
        '---\n\n' +
        `<!-- Generated from ${relSource} (REQ-HRN-269); edit the source and run npm run agents:sync. -->\n\n` +
        body;
      expected.set(`.agents/rules/${base}.md`, Buffer.from(agyRule, 'utf8'));

      const yamlPathsBlock = rulePaths.map((p) => `  - ${JSON.stringify(p)}`).join('\n');
      const claudeRule =
        '---\n' +
        `paths:\n${yamlPathsBlock}\n` +
        '---\n\n' +
        `<!-- Generated from ${relSource} (REQ-HRN-005); edit the source and run npm run agents:sync. -->\n\n` +
        body;
      expected.set(`.claude/rules/${base}.md`, Buffer.from(claudeRule, 'utf8'));

      const cursorRule =
        '---\n' +
        `description: ${JSON.stringify(rawDesc)}\n` +
        `globs:\n${yamlPathsBlock}\n` +
        'alwaysApply: false\n' +
        '---\n\n' +
        `<!-- Generated from ${relSource} (REQ-HRN-005); edit the source and run npm run agents:sync. -->\n\n` +
        body;
      expected.set(`.cursor/rules/${base}.mdc`, Buffer.from(cursorRule, 'utf8'));
    }
  }

  // 3. Skills in agents/skills/<name>/ (REQ-HRN-270, REQ-HRN-058)
  const skillsDir = absPath(root, 'agents/skills');
  if (fs.existsSync(skillsDir)) {
    const skillDirs = fs
      .readdirSync(skillsDir, { withFileTypes: true })
      .filter((e) => e.isDirectory())
      .sort((a, b) => a.name.localeCompare(b.name));

    for (const dirEntry of skillDirs) {
      const skillRelDir = `agents/skills/${dirEntry.name}`;
      const files = listFilesRecursive(root, skillRelDir);
      for (const fileRel of files) {
        const subRel = fileRel.slice('agents/skills/'.length);
        const bytes = fs.readFileSync(absPath(root, fileRel));
        expected.set(`.agents/skills/${subRel}`, bytes);
        expected.set(`.claude/skills/${subRel}`, bytes);
      }
    }
  }

  // 4. Subagents from agents/prompts/ (REQ-HRN-005, 015, 041, 271, 281)
  for (const spec of SUBAGENTS) {
    const promptFull = absPath(root, spec.sourcePrompt);
    if (!fs.existsSync(promptFull)) {
      errors.push(`REQ-HRN-271 ${spec.sourcePrompt}: source prompt is missing. Restore ${spec.sourcePrompt} before running npm run agents:sync.`);
      continue;
    }
    const rawPrompt = fs.readFileSync(promptFull, 'utf8');
    const parsed = parseFrontmatter(rawPrompt);
    if (!parsed.valid) {
      errors.push(`REQ-HRN-271 ${spec.sourcePrompt}: ${parsed.reason}. Restore valid YAML frontmatter before running npm run agents:sync.`);
      continue;
    }
    const desc =
      typeof parsed.fields.description === 'string' && parsed.fields.description.trim() !== '' ? parsed.fields.description.trim() : `${spec.name} subagent.`;
    let body = parsed.body.trimEnd();
    if (spec.profilePath !== undefined) {
      const profileBody = readOptionalProfileBody(root, spec.profilePath, errors);
      if (profileBody !== undefined && profileBody !== '') {
        body = `${body}\n\n${profileBody}`;
      }
    }
    body = `${body}\n`;

    const agyAgent =
      '---\n' +
      `name: ${spec.name}\n` +
      `description: ${yamlString(desc)}\n` +
      'model: inherit\n' +
      `tools: [${spec.tools.join(', ')}]\n` +
      '---\n\n' +
      `<!-- Generated from ${spec.sourcePrompt} (REQ-HRN-271); edit the source and run npm run agents:sync. -->\n\n` +
      body;
    expected.set(`.agents/agents/${spec.name}.md`, Buffer.from(agyAgent, 'utf8'));

    const claudeDisallowed = spec.readonly ? 'disallowedTools: [Edit, Write, NotebookEdit]\n' : '';
    const claudeAgent =
      '---\n' +
      `name: ${spec.name}\n` +
      `description: ${yamlString(desc)}\n` +
      'model: inherit\n' +
      claudeDisallowed +
      '---\n\n' +
      `<!-- Generated from ${spec.sourcePrompt} (${spec.claudeCursorReq}); edit the source and run npm run agents:sync. -->\n\n` +
      body;
    expected.set(`.claude/agents/${spec.name}.md`, Buffer.from(claudeAgent, 'utf8'));

    const cursorAgent =
      '---\n' +
      `name: ${spec.name}\n` +
      `description: ${yamlString(desc)}\n` +
      'model: inherit\n' +
      `readonly: ${spec.readonly ? 'true' : 'false'}\n` +
      '---\n\n' +
      `<!-- Generated from ${spec.sourcePrompt} (${spec.claudeCursorReq}); edit the source and run npm run agents:sync. -->\n\n` +
      body;
    expected.set(`.cursor/agents/${spec.name}.md`, Buffer.from(cursorAgent, 'utf8'));
  }

  // 5. Antigravity hooks.json (REQ-HRN-272)
  expected.set('.agents/hooks.json', Buffer.from(generateAgyHooksJson(), 'utf8'));

  return expected;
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
        `REQ-HRN-275 ${label}: always-loaded context is ${budget.total} characters (soft budget ${ALWAYS_LOADED_SOFT_BUDGET}):\n` +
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

/** Synchronizes or checks generated harness artifacts for the repository at `root`. */
export function runSync(root: string, options: SyncOptions): SyncResult {
  const sourceErrors: string[] = [];
  const expected = buildExpectedArtifacts(root, sourceErrors);
  const emptyStats: AlwaysLoadedStats = {
    claude: { total: 0, files: [] },
    cursor: { total: 0, files: [] },
    antigravity: { total: 0, files: [] },
  };

  if (sourceErrors.length > 0) {
    return {
      ok: false,
      errors: sourceErrors,
      written: [],
      removed: [],
      alwaysLoaded: emptyStats,
    };
  }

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

    for (const genDir of GENERATED_DIRS) {
      for (const rel of listFilesRecursive(root, genDir)) {
        if (!expected.has(rel)) {
          fs.rmSync(absPath(root, rel));
          removed.push(rel);
        }
      }
      pruneEmptyDirs(root, genDir);
    }

    const alwaysLoaded = computeAlwaysLoadedStats(root, expected);
    return { ok: true, errors: [], written, removed, alwaysLoaded };
  }

  // Check mode (--check)
  const errors: string[] = [];

  for (const [rel, expectedBuf] of expected) {
    const full = absPath(root, rel);
    if (!fs.existsSync(full)) {
      errors.push(`REQ-HRN-006 ${rel}: generated file is missing. Run npm run agents:sync to generate it.`);
      continue;
    }
    const actualBuf = fs.readFileSync(full);
    if (!actualBuf.equals(expectedBuf)) {
      errors.push(`REQ-HRN-006 ${rel}: generated file differs from its source. Run npm run agents:sync to regenerate it.`);
    }
  }

  for (const genDir of GENERATED_DIRS) {
    for (const rel of listFilesRecursive(root, genDir)) {
      if (!expected.has(rel)) {
        errors.push(`REQ-HRN-006 ${rel}: unmanaged file in generated directory has no source. Remove it or add its source and run npm run agents:sync.`);
      }
    }
  }

  checkVersionEntries(root, errors);
  const alwaysLoaded = computeAlwaysLoadedStats(root, expected);
  checkAlwaysLoadedBudgets(alwaysLoaded, errors);
  checkAgyRuleByteCap(root, expected, errors);

  return {
    ok: errors.length === 0,
    errors,
    written: [],
    removed: [],
    alwaysLoaded,
  };
}

const USAGE = `Usage: node tools/agent-sync/src/sync.ts [--check] [--root <dir>] [--help]

Generates and verifies Claude Code, Cursor and Antigravity harness artifacts
from docs/design-principles.md and agents/ (RFC-0005).

Options:
  --check       Verify generated files, version entries, always-loaded budgets
                and Antigravity rule byte limits without modifying files.
  --root <dir>  Run against <dir> instead of this repository root.
  --help, -h    Print this text.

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
