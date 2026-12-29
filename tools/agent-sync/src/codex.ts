// Native Codex outputs (RFC-0023 REQ-HCD-010, REQ-HCD-011).
import fs from 'node:fs';
import path from 'node:path';

export const CODEX_AGENTS = '.codex/agents';
export const CODEX_HOOKS = '.codex/hooks.json';
export const CODEX_POLICY = '.codex/rules/viewsesh.rules';
const SOURCE = 'agents/codex.json';
export const CODEX_READING = 'agents/codex-reading.json';
const ENGINEERING_RFC = 'rfcs/0023-harness-codex.md';
export const CODEX_EVENTS = ['SessionStart', 'SubagentStart', 'PreToolUse', 'PostToolUse', 'PreCompact', 'PostCompact'] as const;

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

// REQ-HCD-020. Review the required paths independently of the configured
// list. A local overlay may add obligations but cannot narrow this baseline.
const fullReads = [
  'AGENTS.md',
  'docs/design-principles.md',
  'rfcs/0000-rfc-process.md',
  'docs/engineering/active-decisions.md',
  'docs/engineering/agentic-development.md',
  ...['build', 'harness', 'provenance', 'rfcs', 'tests'].map((name) => `agents/rules/${name}.md`),
  ...['pr-ship', 'tdd', 'verify'].map((name) => `agents/skills/${name}/SKILL.md`),
];
const baseline = new Map<string, unknown>(fullReads.map((file) => [file, 'full']));
baseline.set('docs/features.json', { keys: ['features'] });
baseline.set('docs/progress.md', { lines: [1, 60] });

export function readingProblem(root: string): string | undefined {
  // Standalone generator fixtures do not enroll the project.
  if (!fs.existsSync(path.join(root, ENGINEERING_RFC))) return;
  const seen = new Set<string>();
  const ids = new Set<string>();
  try {
    const file = path.join(root, CODEX_READING);
    const stat = fs.lstatSync(file);
    if (!stat.isFile() || stat.nlink !== 1 || stat.size > 131072) return 'expected a regular policy file of at most 128 KiB';
    const policy: unknown = JSON.parse(fs.readFileSync(file, 'utf8'));
    if (!record(policy) || policy.version !== 1 || !Array.isArray(policy.items)) return 'expected a version 1 items array';
    for (const [index, item] of policy.items.entries()) {
      if (!record(item) || item.kind !== 'file' || typeof item.path !== 'string' || !baseline.has(item.path))
        return `item ${index + 1} must name a reviewed repository file`;
      if (typeof item.id !== 'string' || !/^[a-zA-Z0-9_-]+$/.test(item.id) || ids.has(item.id) || seen.has(item.path))
        return `item ${index + 1} needs a unique id and path`;
      if (JSON.stringify(item.scope) !== JSON.stringify(baseline.get(item.path))) return `restore the required selector for ${item.path}`;
      let at = root;
      for (const part of item.path.split('/')) {
        at = path.join(at, part);
        if (fs.lstatSync(at, { throwIfNoEntry: false })?.isSymbolicLink()) return `replace the link in ${item.path}`;
      }
      if (!fs.lstatSync(at, { throwIfNoEntry: false })?.isFile()) return `restore the required source ${item.path}`;
      ids.add(item.id);
      seen.add(item.path);
    }
  } catch {
    return 'missing, unreadable or malformed policy';
  }
  for (const file of baseline.keys()) if (!seen.has(file)) return `add the missing entry for ${file}`;
}

function positiveInteger(value: unknown): value is number {
  return typeof value === 'number' && Number.isSafeInteger(value) && value > 0;
}

// The native layer covers only these literal credential-guard basenames.
// Any expansion or removal requires review alongside the generator.
function reviewedPrefixes(value: unknown): value is [string, string][] {
  const names = ['.env', 'auth.json', 'credentials.json', 'secrets.json'];
  return (
    Array.isArray(value) &&
    value.length === names.length &&
    value.every((pair, index) => Array.isArray(pair) && pair.length === 2 && pair[0] === 'cat' && pair[1] === names[index])
  );
}

function commandPolicy(prefixes: [string, string][]): Buffer {
  const rules = prefixes.map(([command, name]) => {
    const pattern = `[${JSON.stringify(command)}, ${JSON.stringify(name)}]`;
    return `prefix_rule(
    pattern = ${pattern},
    decision = "forbidden",
    justification = "Keep credentials outside agent reads. Use a synthetic file instead.",
    match = [${pattern}],
    not_match = [["cat", "README.md"]],
)`;
  });
  return Buffer.from(`# Generated from ${SOURCE} by npm run agents:sync.\n\n${rules.join('\n\n')}\n`);
}

export function codexBindings(root: string, errors: string[]): { hooks: Buffer; policy: Buffer } | undefined {
  const file = path.join(root, SOURCE);
  // Partial source trees can generate other harnesses independently.
  if (!fs.existsSync(file) && !fs.existsSync(path.join(root, ENGINEERING_RFC))) return;
  const problem = readingProblem(root);
  if (problem) {
    errors.push(`REQ-HCD-020 ${CODEX_READING}: ${problem}. Repair the reading baseline and run npm run agents:sync.`);
    return;
  }
  const reject = (reason: string): undefined => {
    errors.push(`REQ-HCD-011 ${SOURCE}: ${reason}. Restore the reviewed bindings and run npm run agents:sync.`);
  };
  let config: unknown;
  try {
    config = JSON.parse(fs.readFileSync(file, 'utf8'));
  } catch {
    return reject('missing, unreadable or invalid JSON');
  }
  if (!record(config) || config.schemaVersion !== 1) return reject('expected schema version 1');
  const { events, timeout, additionalContextLimit, forbiddenReadPrefixes } = config;
  if (!reviewedPrefixes(forbiddenReadPrefixes)) return reject('forbiddenReadPrefixes must contain exactly the four reviewed credential prefixes');
  if (Object.keys(config).length !== 5) return reject('expected the five schema version 1 fields');
  if (!positiveInteger(timeout) || !positiveInteger(additionalContextLimit)) return reject('timeout and additionalContextLimit must be positive integers');
  if (!record(events) || Object.keys(events).length !== CODEX_EVENTS.length) return reject(`expected events ${CODEX_EVENTS.join(', ')}`);

  // Codex runs hooks in the session directory. Resolve the active Git checkout
  // even for nested launches and linked worktrees. Keep commands out of input.
  const handler = {
    type: 'command',
    command: 'node "$(git rev-parse --show-toplevel || printf /dev/null)/tools/agent-hooks/src/codex.ts"',
    commandWindows: `for /f "delims=" %R in ('git rev-parse --show-toplevel') do node "%R/tools/agent-hooks/src/codex.ts"`,
    timeout,
  };
  // Compact events retire receipts without emitting additional context.
  const contextHandler = { ...handler, additionalContextLimit };
  const hooks: Record<string, unknown> = {};
  for (const event of CODEX_EVENTS) {
    const matcher = events[event];
    if (matcher !== '*' && !(event === 'PostToolUse' && matcher === '^apply_patch$')) return reject(`missing or unsupported matcher for ${event}`);
    hooks[event] = [{ matcher, hooks: [event === 'PreCompact' || event === 'PostCompact' ? handler : contextHandler] }];
  }
  return {
    hooks: Buffer.from(`${JSON.stringify({ description: `Generated from ${SOURCE} by npm run agents:sync.`, hooks }, null, 2)}\n`),
    policy: commandPolicy(forbiddenReadPrefixes),
  };
}

// Preflight before any writes. A link could redirect an output to a user's
// settings. Only a marked surplus role belongs to the generator for removal.
export function checkCodexPaths(root: string, expected: Map<string, Buffer>, errors: string[], listFiles: (root: string, dir: string) => string[]): void {
  for (const dir of ['.codex', CODEX_AGENTS, path.posix.dirname(CODEX_POLICY)]) {
    const stat = fs.lstatSync(path.join(root, dir), { throwIfNoEntry: false });
    if (stat && !stat.isDirectory()) {
      errors.push(`REQ-HCD-010 REQ-HCD-011 ${dir}: restore a regular directory before running npm run agents:sync.`);
      return;
    }
  }
  const paths = new Set(listFiles(root, CODEX_AGENTS));
  for (const file of expected.keys()) if (file.startsWith('.codex/')) paths.add(file);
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
