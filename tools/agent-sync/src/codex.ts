// Native Codex outputs (RFC-0023 REQ-HCD-010, REQ-HCD-011).
import fs from 'node:fs';
import path from 'node:path';

export const CODEX_AGENTS = '.codex/agents';
export const CODEX_HOOKS = '.codex/hooks.json';
const SOURCE = 'agents/codex.json';
const EVENTS = ['SessionStart', 'SubagentStart', 'PreToolUse', 'PostToolUse'];

// TOML basic strings share JSON escapes. TOML also requires escaping DEL.
function tomlString(value: string): string {
  return JSON.stringify(value).replaceAll('\x7f', '\\u007f');
}

export function codexReviewer(name: string, prompt: string, description: string, body: string): Buffer {
  return Buffer.from(
    [
      `# Generated from ${prompt} by npm run agents:sync.`,
      `name = ${tomlString(name)}`,
      `description = ${tomlString(description)}`,
      `developer_instructions = ${tomlString(body)}`,
      '',
    ].join('\n'),
  );
}

function record(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function positiveInteger(value: unknown): value is number {
  return typeof value === 'number' && Number.isSafeInteger(value) && value > 0;
}

export function codexHooks(root: string, errors: string[]): Buffer | undefined {
  const file = path.join(root, SOURCE);
  // Partial source trees can generate other harnesses independently.
  if (!fs.existsSync(file) && !fs.existsSync(path.join(root, 'rfcs/0023-harness-codex.md'))) return;
  const reject = (reason: string): undefined => {
    errors.push(`REQ-HCD-011 ${SOURCE}: ${reason}. Restore the reviewed bindings and run npm run agents:sync.`);
  };
  let config: unknown;
  try {
    config = JSON.parse(fs.readFileSync(file, 'utf8'));
  } catch {
    return reject('missing, unreadable or invalid JSON');
  }
  if (!record(config) || config.schemaVersion !== 1 || Object.keys(config).length !== 4) return reject('expected the four schema version 1 fields');
  const { events, timeout, additionalContextLimit } = config;
  if (!positiveInteger(timeout) || !positiveInteger(additionalContextLimit)) return reject('timeout and additionalContextLimit must be positive integers');
  if (!record(events) || Object.keys(events).length !== EVENTS.length) return reject(`expected events ${EVENTS.join(', ')}`);

  // Codex runs hooks in the session directory. Resolve the active Git checkout
  // even for nested launches and linked worktrees. Keep commands out of input.
  const handler = {
    type: 'command',
    command: 'node "$(git rev-parse --show-toplevel || printf /dev/null)/tools/agent-hooks/src/codex.ts"',
    commandWindows: `for /f "delims=" %R in ('git rev-parse --show-toplevel') do node "%R/tools/agent-hooks/src/codex.ts"`,
    timeout,
    additionalContextLimit,
  };
  const hooks: Record<string, unknown> = {};
  for (const event of EVENTS) {
    const matcher = events[event];
    if (matcher !== '*' && !(event === 'PostToolUse' && matcher === '^apply_patch$')) return reject(`missing or unsupported matcher for ${event}`);
    hooks[event] = [{ matcher, hooks: [handler] }];
  }
  return Buffer.from(`${JSON.stringify({ description: `Generated from ${SOURCE} by npm run agents:sync.`, hooks }, null, 2)}\n`);
}

// Preflight before any writes. A link could redirect an output to a user's
// settings. Only a marked surplus role belongs to the generator for removal.
export function checkCodexPaths(root: string, expected: Map<string, Buffer>, errors: string[], listFiles: (root: string, dir: string) => string[]): void {
  for (const dir of ['.codex', CODEX_AGENTS]) {
    const stat = fs.lstatSync(path.join(root, dir), { throwIfNoEntry: false });
    if (stat && !stat.isDirectory()) {
      errors.push(`REQ-HCD-010 ${dir}: restore a regular directory before running npm run agents:sync.`);
      return;
    }
  }
  const paths = new Set([CODEX_HOOKS, ...listFiles(root, CODEX_AGENTS)]);
  for (const file of expected.keys()) if (file.startsWith(`${CODEX_AGENTS}/`)) paths.add(file);
  for (const rel of paths) {
    const file = path.join(root, rel);
    const stat = fs.lstatSync(file, { throwIfNoEntry: false });
    if (!stat) continue;
    if (!stat.isFile() || stat.nlink !== 1) {
      errors.push(`REQ-HCD-010 REQ-HCD-011 ${rel}: replace the linked or irregular output with a regular file before running npm run agents:sync.`);
    } else if (
      !expected.has(rel) &&
      !(rel.endsWith('.toml') && /^# Generated from agents\/prompts\/[\w-]+\.md by npm run agents:sync\.\n/.test(fs.readFileSync(file, 'utf8')))
    ) {
      errors.push(`REQ-HRN-006 ${rel}: unexpected file in the generated directory. Move it outside ${CODEX_AGENTS} before running npm run agents:sync.`);
    }
  }
}
