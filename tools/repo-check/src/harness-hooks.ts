// Cross-harness hook wiring checks (RFC-0005 REQ-HRN-007, 008, 025, 026, 061,
// 255, 274, 279, 285..287, 290; RFC-0042 REQ-HOK-605, 606; D717a-003,
// D717a-018, D40ff-008, D2ffd-006). Validates:
// - .claude/settings.json (Claude Code hook wiring, --via claude, MCP denies)
// - .cursor/hooks.json (Cursor hook wiring, version: 1, --via cursor)
// - .agents/hooks.json (Antigravity generated hook blocks, --via agy)
// - opencode.jsonc (OpenCode GitHub MCP issue-mutation denies)

import fs from 'node:fs';
import path from 'node:path';
import { abs, isObject, readManifest } from './repo.ts';
import type { CheckResult, Finding } from './types.ts';

export const CLAUDE_SETTINGS = '.claude/settings.json';
export const CURSOR_HOOKS = '.cursor/hooks.json';
export const AGY_HOOKS = '.agents/hooks.json';
export const OPENCODE_CONFIG = 'opencode.jsonc';

const HOOKS_SRC = 'tools/agent-hooks/src/';
const SHELL_META_RE = /[&|;`$<>\\'"\r\n\t]/;
const FIX_CLAUDE = `restore the RFC-0005/RFC-0042 hook wiring in ${CLAUDE_SETTINGS} before merge`;
const FIX_CURSOR = `restore the RFC-0005/RFC-0042 hook wiring in ${CURSOR_HOOKS} before merge`;
const FIX_AGY = `run npm run agents:sync to regenerate ${AGY_HOOKS}`;
const FIX_CLAUDE_MCP = `restore mcp__github__create_issue and mcp__github__update_issue in ${CLAUDE_SETTINGS} permissions.deny while preserving GitHub MCP read controls (owner: hook maintainer) and retest with npm run check`;
const FIX_CLAUDE_DENY_ENTRY = `remove non-string entries from ${CLAUDE_SETTINGS} permissions.deny and keep string permission rules only (Owner: hook maintainer); retest with npm run check`;
const FIX_OPENCODE = `restore permission.mcp__github__create_issue and permission.mcp__github__update_issue denies in ${OPENCODE_CONFIG} while preserving GitHub MCP read controls (owner: hook maintainer) and retest with npm run check`;
const FIX_STOP_CLAUDE = `remove Stop check-on-stop/npm run check entries from ${CLAUDE_SETTINGS} before merge`;
const FIX_STOP_CURSOR = `remove stop check-on-stop/npm run check entries from ${CURSOR_HOOKS} before merge`;
const STOP_FORBIDDEN_CMD_RE = /\bcheck-on-stop\.ts\b|\bnpm\s+run\s+check\b/;
const REQUIRED_GITHUB_MCP_DENIES: readonly string[] = ['mcp__github__create_issue', 'mcp__github__update_issue'];
const PRESERVED_GITHUB_MCP_READS: readonly string[] = [
  'mcp__github__get_issue',
  'mcp__github__list_issues',
  'mcp__github__search_issues',
  'mcp__github__list_issue_comments',
];

interface ParsedCmd {
  tokens: string[];
  scriptRel: string;
  scriptName: string;
}

interface HookRecord {
  block?: string;
  event: string;
  matcher: unknown;
  raw: Record<string, unknown>;
  parsed: ParsedCmd;
}

interface BindingSpec {
  req: string;
  block?: string;
  event: string;
  script: string;
  matcher?: readonly string[];
  requireHook?: boolean;
  requireOnFailureBlock?: boolean;
  requireFailClosed?: boolean;
}

const CLAUDE_BINDINGS: readonly BindingSpec[] = [
  { req: 'REQ-HRN-290', event: 'SessionStart', script: 'session-context.ts' },
  { req: 'REQ-HRN-255', event: 'SubagentStart', script: 'subagent-context.ts' },
  { req: 'REQ-HRN-007', event: 'PreToolUse', script: 'corpus-guard.ts', matcher: ['Write', 'Edit'], requireHook: true, requireOnFailureBlock: true },
  { req: 'REQ-HRN-061', event: 'PreToolUse', script: 'test-first.ts', matcher: ['Write', 'Edit', 'Bash'] },
  { req: 'REQ-HOK-605', event: 'PreToolUse', script: 'issue-preflight.ts', matcher: ['Bash', 'PowerShell'] },
  { req: 'REQ-HRN-008', event: 'PostToolUse', script: 'format-on-edit.ts', matcher: ['Write', 'Edit'] },
];

const CURSOR_BINDINGS: readonly BindingSpec[] = [
  { req: 'REQ-HRN-290', event: 'sessionStart', script: 'session-context.ts' },
  { req: 'REQ-HRN-007', event: 'preToolUse', script: 'corpus-guard.ts', matcher: ['Write'], requireHook: true, requireFailClosed: true },
  { req: 'REQ-HRN-061', event: 'preToolUse', script: 'test-first.ts', matcher: ['Write'] },
  { req: 'REQ-HRN-061', event: 'beforeShellExecution', script: 'test-first.ts' },
  { req: 'REQ-HOK-605', event: 'beforeShellExecution', script: 'issue-preflight.ts' },
  { req: 'REQ-HRN-008', event: 'postToolUse', script: 'format-on-edit.ts', matcher: ['Write'] },
];

const AGY_BINDINGS: readonly BindingSpec[] = [
  {
    req: 'REQ-HRN-274',
    block: 'viewsesh-credential-guard',
    event: 'PreToolUse',
    script: 'credential-guard.ts',
    matcher: ['read_file', 'write_file', 'edit_file', 'run_command', 'call_mcp_tool', 'mcp_.*'],
  },
  { req: 'REQ-HRN-279', block: 'viewsesh-harness', event: 'SessionStart', script: 'session-context.ts' },
  { req: 'REQ-HRN-274', block: 'viewsesh-harness', event: 'PreToolUse', script: 'corpus-guard.ts', matcher: ['write_file', 'edit_file'] },
  { req: 'REQ-HRN-061', block: 'viewsesh-harness', event: 'PreToolUse', script: 'test-first.ts', matcher: ['write_file', 'edit_file', 'run_command'] },
  {
    req: 'REQ-HOK-605',
    block: 'viewsesh-harness',
    event: 'PreToolUse',
    script: 'issue-preflight.ts',
    matcher: ['run_command', 'call_mcp_tool', 'mcp_.*'],
  },
  { req: 'REQ-HRN-008', block: 'viewsesh-harness', event: 'PostToolUse', script: 'format-on-edit.ts', matcher: ['write_file', 'edit_file'] },
];

function add(findings: Finding[], req: string, file: string, detail: string, fix: string): void {
  findings.push({ req, path: file, message: `${file}: ${detail}; ${fix}` });
}

function readJsonObj(root: string, file: string, req: string, fix: string, findings: Finding[]): Record<string, unknown> | undefined {
  const doc = readManifest(root, file);
  if (doc === 'missing') {
    add(findings, req, file, 'file is missing', fix);
    return undefined;
  }
  if (doc === 'invalid') {
    add(findings, req, file, 'not a JSON object', fix);
    return undefined;
  }
  return doc;
}

function isFile(p: string): boolean {
  try {
    return fs.statSync(p).isFile();
  } catch {
    return false;
  }
}

function parseNodeCommand(command: unknown, cwdRel: '' | '.agents', root: string): { ok: true; cmd: ParsedCmd } | { ok: false; error: string } {
  if (typeof command !== 'string' || command.trim() === '') return { ok: false, error: 'hook command must be a non-empty string' };
  if (SHELL_META_RE.test(command)) return { ok: false, error: `hook command contains POSIX shell syntax: ${command.slice(0, 80)}` };
  const tokens = command
    .trim()
    .split(' ')
    .filter((t) => t.length > 0);
  if (tokens[0] !== 'node' || tokens.length < 2) return { ok: false, error: `hook command must invoke bare node with a script path: ${command.slice(0, 80)}` };
  const rawScript = tokens[1];
  const expectedPrefix = cwdRel === '.agents' ? `../${HOOKS_SRC}` : HOOKS_SRC;
  if (!rawScript.startsWith(expectedPrefix)) return { ok: false, error: `hook script "${rawScript}" must start with ${expectedPrefix}` };
  const normalized = path.posix.normalize(cwdRel === '.agents' ? path.posix.join('.agents', rawScript) : rawScript);
  if (!normalized.startsWith(HOOKS_SRC) || normalized.includes('..')) return { ok: false, error: `hook script "${rawScript}" escapes ${HOOKS_SRC}` };
  if (!isFile(abs(root, normalized))) return { ok: false, error: `hook script "${rawScript}" does not resolve to an existing file at ${normalized}` };
  return { ok: true, cmd: { tokens, scriptRel: normalized, scriptName: path.posix.basename(normalized) } };
}

function viaValues(tokens: string[]): string[] {
  const out: string[] = [];
  for (let i = 1; i < tokens.length; i += 1) {
    if (tokens[i] === '--via' && i + 1 < tokens.length) out.push(tokens[i + 1]);
    else if (tokens[i].startsWith('--via=')) out.push(tokens[i].slice('--via='.length));
  }
  return out;
}

function matcherCovers(matcher: unknown, required: readonly string[]): boolean {
  if (typeof matcher !== 'string') return false;
  const parts = new Set(matcher.split('|').map((s) => s.trim()));
  return required.every((tok) => parts.has(tok));
}

function checkBindings(records: readonly HookRecord[], specs: readonly BindingSpec[], file: string, fix: string, findings: Finding[]): void {
  for (const spec of specs) {
    const matches = records.filter(
      (r) => (spec.block === undefined || r.block === spec.block) && r.event === spec.event && r.parsed.scriptName === spec.script,
    );
    const scope = spec.block === undefined ? spec.event : `${spec.block}.${spec.event}`;
    if (matches.length === 0) {
      add(findings, spec.req, file, `missing ${scope} hook for ${spec.script}`, fix);
      continue;
    }
    const perMatch = matches.map((m) => {
      const d: string[] = [];
      if (spec.matcher !== undefined && !matcherCovers(m.matcher, spec.matcher)) d.push(`matcher must cover ${spec.matcher.join('|')}`);
      if (spec.requireHook === true && !m.parsed.tokens.includes('--hook')) d.push('command must pass --hook');
      if (spec.requireOnFailureBlock === true && m.raw.onFailure !== 'block') d.push('handler must set onFailure: "block"');
      if (spec.requireFailClosed === true && m.raw.failClosed !== true) d.push('handler must set failClosed: true');
      return d;
    });
    if (perMatch.some((d) => d.length === 0)) continue;
    for (const defect of perMatch[0]) add(findings, spec.req, file, `${scope} ${spec.script}: ${defect}`, fix);
  }
}

function checkClaudeMcpDenies(doc: Record<string, unknown>, findings: Finding[]): void {
  const denyList = isObject(doc.permissions) && Array.isArray(doc.permissions.deny) ? doc.permissions.deny : undefined;
  if (denyList === undefined) {
    for (const tool of REQUIRED_GITHUB_MCP_DENIES) {
      add(findings, 'REQ-HOK-606', CLAUDE_SETTINGS, `permissions.deny missing required GitHub MCP deny ${tool} (Claude Code)`, FIX_CLAUDE_MCP);
    }
    return;
  }
  const denySet = new Set<string>();
  let nonStringCount = 0;
  for (const entry of denyList) {
    if (typeof entry === 'string') {
      denySet.add(entry);
    } else {
      nonStringCount += 1;
    }
  }
  if (nonStringCount > 0) {
    add(
      findings,
      'REQ-HOK-606',
      CLAUDE_SETTINGS,
      `permissions.deny contains ${nonStringCount} non-string ${nonStringCount === 1 ? 'entry' : 'entries'} (Claude Code)`,
      FIX_CLAUDE_DENY_ENTRY,
    );
  }
  for (const tool of REQUIRED_GITHUB_MCP_DENIES) {
    if (!denySet.has(tool)) {
      add(findings, 'REQ-HOK-606', CLAUDE_SETTINGS, `permissions.deny missing required GitHub MCP deny ${tool} (Claude Code)`, FIX_CLAUDE_MCP);
    }
  }
  for (const readTool of PRESERVED_GITHUB_MCP_READS) {
    if (denySet.has(readTool)) {
      add(findings, 'REQ-HOK-606', CLAUDE_SETTINGS, `permissions.deny must preserve GitHub MCP read control ${readTool} (Claude Code)`, FIX_CLAUDE_MCP);
    }
  }
}

function checkClaude(root: string, findings: Finding[]): void {
  const doc = readJsonObj(root, CLAUDE_SETTINGS, 'REQ-HRN-026', FIX_CLAUDE, findings);
  if (doc === undefined) return;
  checkClaudeMcpDenies(doc, findings);
  if (!isObject(doc.hooks)) {
    add(findings, 'REQ-HRN-026', CLAUDE_SETTINGS, 'hooks is not a JSON object', FIX_CLAUDE);
    return;
  }
  const records: HookRecord[] = [];
  for (const [event, rules] of Object.entries(doc.hooks)) {
    if (!Array.isArray(rules)) {
      add(findings, 'REQ-HRN-026', CLAUDE_SETTINGS, `hooks.${event} must be an array`, FIX_CLAUDE);
      continue;
    }
    for (const rule of rules) {
      if (!isObject(rule) || !Array.isArray(rule.hooks)) {
        add(findings, 'REQ-HRN-026', CLAUDE_SETTINGS, `hooks.${event} entry needs a hooks array`, FIX_CLAUDE);
        continue;
      }
      for (const h of rule.hooks) {
        if (!isObject(h) || h.type !== 'command') {
          add(findings, 'REQ-HRN-026', CLAUDE_SETTINGS, `hooks.${event} handler must have type "command"`, FIX_CLAUDE);
          continue;
        }
        if (event === 'Stop' && typeof h.command === 'string' && STOP_FORBIDDEN_CMD_RE.test(h.command)) {
          add(findings, 'REQ-HRN-285', CLAUDE_SETTINGS, `hooks.Stop forbids check-on-stop/npm run check (${h.command.slice(0, 80)})`, FIX_STOP_CLAUDE);
          continue;
        }
        const parsed = parseNodeCommand(h.command, '', root);
        if (!parsed.ok) {
          add(findings, 'REQ-HRN-026', CLAUDE_SETTINGS, `hooks.${event}: ${parsed.error}`, FIX_CLAUDE);
          continue;
        }
        const vias = viaValues(parsed.cmd.tokens);
        if (vias.length !== 1 || vias[0] !== 'claude') {
          add(findings, 'REQ-HRN-025', CLAUDE_SETTINGS, `hooks.${event} ${parsed.cmd.scriptName} must pass --via claude`, FIX_CLAUDE);
        }
        records.push({ event, matcher: rule.matcher, raw: h, parsed: parsed.cmd });
      }
    }
  }
  checkBindings(records, CLAUDE_BINDINGS, CLAUDE_SETTINGS, FIX_CLAUDE, findings);
}

function checkCursor(root: string, findings: Finding[]): void {
  const doc = readJsonObj(root, CURSOR_HOOKS, 'REQ-HRN-026', FIX_CURSOR, findings);
  if (doc === undefined) return;
  if (doc.version !== 1) add(findings, 'REQ-HRN-026', CURSOR_HOOKS, 'version must be 1', FIX_CURSOR);
  if (!isObject(doc.hooks)) {
    add(findings, 'REQ-HRN-026', CURSOR_HOOKS, 'hooks is not a JSON object', FIX_CURSOR);
    return;
  }
  if (Object.hasOwn(doc.hooks, 'subagentStart')) {
    add(
      findings,
      'REQ-HRN-255',
      CURSOR_HOOKS,
      'subagentStart is forbidden (Cursor subagentStart cannot add context)',
      `remove subagentStart from ${CURSOR_HOOKS}`,
    );
  }
  const records: HookRecord[] = [];
  for (const [event, list] of Object.entries(doc.hooks)) {
    if (!Array.isArray(list)) {
      add(findings, 'REQ-HRN-026', CURSOR_HOOKS, `hooks.${event} must be an array`, FIX_CURSOR);
      continue;
    }
    for (const entry of list) {
      if (!isObject(entry)) {
        add(findings, 'REQ-HRN-026', CURSOR_HOOKS, `hooks.${event} entry must be an object`, FIX_CURSOR);
        continue;
      }
      if (event === 'stop' && typeof entry.command === 'string' && STOP_FORBIDDEN_CMD_RE.test(entry.command)) {
        add(findings, 'REQ-HRN-285', CURSOR_HOOKS, `hooks.stop forbids check-on-stop/npm run check (${entry.command.slice(0, 80)})`, FIX_STOP_CURSOR);
        continue;
      }
      const parsed = parseNodeCommand(entry.command, '', root);
      if (!parsed.ok) {
        add(findings, 'REQ-HRN-026', CURSOR_HOOKS, `hooks.${event}: ${parsed.error}`, FIX_CURSOR);
        if (typeof entry.command === 'string' && (entry.command.includes('--via claude') || entry.command.includes('--via=claude'))) {
          add(findings, 'REQ-HRN-025', CURSOR_HOOKS, `hooks.${event} must not pass --via claude`, 'replace --via claude with --via cursor');
        }
        continue;
      }
      const vias = viaValues(parsed.cmd.tokens);
      if (vias.includes('claude')) {
        add(
          findings,
          'REQ-HRN-025',
          CURSOR_HOOKS,
          `hooks.${event} ${parsed.cmd.scriptName} must not pass --via claude`,
          'replace --via claude with --via cursor',
        );
      } else if (vias.length !== 1 || vias[0] !== 'cursor') {
        add(findings, 'REQ-HRN-026', CURSOR_HOOKS, `hooks.${event} ${parsed.cmd.scriptName} must pass --via cursor`, FIX_CURSOR);
      }
      records.push({ event, matcher: entry.matcher, raw: entry, parsed: parsed.cmd });
    }
  }
  checkBindings(records, CURSOR_BINDINGS, CURSOR_HOOKS, FIX_CURSOR, findings);
}

function checkAgy(root: string, findings: Finding[]): void {
  const doc = readJsonObj(root, AGY_HOOKS, 'REQ-HRN-286', FIX_AGY, findings);
  if (doc === undefined) return;
  const records: HookRecord[] = [];
  for (const block of ['viewsesh-credential-guard', 'viewsesh-harness'] as const) {
    const blockObj = doc[block];
    if (!isObject(blockObj)) {
      add(findings, 'REQ-HRN-286', AGY_HOOKS, `missing top-level block "${block}"`, FIX_AGY);
      continue;
    }
    for (const [event, list] of Object.entries(blockObj)) {
      if (event === 'Stop') {
        add(findings, 'REQ-HRN-285', AGY_HOOKS, `${block}.Stop is forbidden (zero Stop hooks per D717a-018)`, FIX_AGY);
        continue;
      }
      if (!Array.isArray(list)) {
        add(findings, 'REQ-HRN-286', AGY_HOOKS, `${block}.${event} must be an array`, FIX_AGY);
        continue;
      }
      const grouped = event === 'PreToolUse' || event === 'PostToolUse';
      const items: Array<{ matcher: unknown; handler: unknown }> = [];
      for (const entry of list) {
        if (!grouped) {
          items.push({ matcher: undefined, handler: entry });
        } else if (!isObject(entry) || !Array.isArray(entry.hooks)) {
          add(findings, 'REQ-HRN-286', AGY_HOOKS, `${block}.${event} entry needs a hooks array`, FIX_AGY);
        } else {
          for (const h of entry.hooks) items.push({ matcher: entry.matcher, handler: h });
        }
      }
      for (const { matcher, handler } of items) {
        if (!isObject(handler) || handler.type !== 'command') {
          add(findings, 'REQ-HRN-286', AGY_HOOKS, `${block}.${event} handler must have type "command"`, FIX_AGY);
          continue;
        }
        const parsed = parseNodeCommand(handler.command, '.agents', root);
        if (!parsed.ok) {
          add(findings, 'REQ-HRN-286', AGY_HOOKS, `${block}.${event}: ${parsed.error}`, FIX_AGY);
          continue;
        }
        const vias = viaValues(parsed.cmd.tokens);
        if (vias.length !== 1 || vias[0] !== 'agy') {
          add(findings, 'REQ-HRN-287', AGY_HOOKS, `${block}.${event} ${parsed.cmd.scriptName} must pass --via agy`, FIX_AGY);
        }
        records.push({ block, event, matcher, raw: handler, parsed: parsed.cmd });
      }
    }
  }
  checkBindings(records, AGY_BINDINGS, AGY_HOOKS, FIX_AGY, findings);
}

function stripJsoncComments(raw: string): string | null {
  let out = '';
  let inString = false;
  let i = 0;
  while (i < raw.length) {
    const ch = raw[i];
    if (inString) {
      out += ch;
      if (ch === '\\' && i + 1 < raw.length) {
        out += raw[i + 1];
        i += 2;
        continue;
      }
      if (ch === '"') inString = false;
      i += 1;
      continue;
    }
    if (ch === '"') {
      inString = true;
      out += ch;
      i += 1;
      continue;
    }
    if (ch === '/' && raw[i + 1] === '/') {
      i += 2;
      while (i < raw.length && raw[i] !== '\n') i += 1;
      continue;
    }
    if (ch === '/' && raw[i + 1] === '*') {
      i += 2;
      let closed = false;
      while (i + 1 < raw.length) {
        if (raw[i] === '*' && raw[i + 1] === '/') {
          i += 2;
          closed = true;
          break;
        }
        i += 1;
      }
      if (!closed) return null;
      out += ' ';
      continue;
    }
    out += ch;
    i += 1;
  }
  return out;
}

function readJsoncObj(root: string, file: string, req: string, fix: string, findings: Finding[]): Record<string, unknown> | undefined {
  let text: string;
  try {
    text = fs.readFileSync(abs(root, file), 'utf8');
  } catch (err) {
    if ((err as { code?: unknown }).code === 'ENOENT') {
      add(findings, req, file, 'file is missing', fix);
      return undefined;
    }
    throw err;
  }
  const stripped = stripJsoncComments(text);
  if (stripped === null) {
    add(findings, req, file, 'not a valid JSONC object (unclosed block comment)', fix);
    return undefined;
  }
  try {
    const value: unknown = JSON.parse(stripped);
    if (!isObject(value)) {
      add(findings, req, file, 'not a JSON object', fix);
      return undefined;
    }
    return value;
  } catch {
    add(findings, req, file, 'not a valid JSONC object', fix);
    return undefined;
  }
}

function checkOpenCode(root: string, findings: Finding[]): void {
  const doc = readJsoncObj(root, OPENCODE_CONFIG, 'REQ-HOK-606', FIX_OPENCODE, findings);
  if (doc === undefined) return;
  const permission = isObject(doc.permission) ? doc.permission : undefined;
  if (permission === undefined) {
    for (const tool of REQUIRED_GITHUB_MCP_DENIES) {
      add(findings, 'REQ-HOK-606', OPENCODE_CONFIG, `permission.${tool} must be "deny" (OpenCode)`, FIX_OPENCODE);
    }
    return;
  }
  for (const tool of REQUIRED_GITHUB_MCP_DENIES) {
    if (permission[tool] !== 'deny') {
      add(findings, 'REQ-HOK-606', OPENCODE_CONFIG, `permission.${tool} must be "deny" (OpenCode)`, FIX_OPENCODE);
    }
  }
  for (const readTool of PRESERVED_GITHUB_MCP_READS) {
    if (permission[readTool] === 'deny') {
      add(findings, 'REQ-HOK-606', OPENCODE_CONFIG, `permission.${readTool} must not be "deny" (OpenCode read control)`, FIX_OPENCODE);
    }
  }
}

/**
 * Checks `.claude/settings.json`, `.cursor/hooks.json`, `.agents/hooks.json`,
 * and `opencode.jsonc` for RFC-0005 and RFC-0042 cross-harness hook wiring
 * parity, portability, script resolution, fail-closed guards, double-fire
 * prevention, and GitHub MCP issue-mutation denies.
 */
export function checkHarnessHooks(root: string): CheckResult {
  const findings: Finding[] = [];
  const checked = [CLAUDE_SETTINGS, CURSOR_HOOKS, AGY_HOOKS, OPENCODE_CONFIG];
  checkClaude(root, findings);
  checkCursor(root, findings);
  checkAgy(root, findings);
  checkOpenCode(root, findings);
  return { findings, checked };
}
