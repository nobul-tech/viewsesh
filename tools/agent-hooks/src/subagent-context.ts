// SubagentStart context hook (RFC-0005 REQ-HRN-255, 056, 025, 012, 044).
//
// Run with Node 26: node tools/agent-hooks/src/subagent-context.ts --via claude

import fs from 'node:fs';
import path from 'node:path';

import { type AgyHookResult, agyAllow, findRepoRoot, parseJsonObject, sanitizeErrorMessage } from './agy-hook.ts';

type Env = Record<string, string | undefined>;

const PROFILES = ['session-commander', 'mission-commander', 'rfc-writer', 'code-agent', 'code-reviewer', 'doc-reviewer', 'researcher'];
export const KNOWN_PROFILES: ReadonlySet<string> = new Set(PROFILES);

const SAFE_AGENT_TYPE_RE = /^[a-z0-9-]+$/;

const BASE_LINES = [
  'Repository context paths:',
  '- Design principles: docs/design-principles.md',
  '- Decision log: docs/decisions.md',
  '- RFC index: rfcs/README.md',
  '- RFC summary: docs/engineering/rfc-summary.md',
  '- Research summary: docs/engineering/research-summary.md (full research index: docs/research/README.md)',
  '- Review rules: REVIEW.md',
  '- Area rules: agents/rules/ (each path area rule holds that area RFCs, decisions and invariants)',
  '- Context profiles: agents/profiles/ (index and budgets: docs/engineering/context-profiles.md)',
];

export function parseVia(argv: string[]): string {
  for (let i = 0; i < argv.length; i++) {
    if (argv[i].startsWith('--via=')) return argv[i].slice(6);
    if (argv[i] === '--via' && i + 1 < argv.length) return argv[i + 1];
  }
  return '';
}

export function buildSubagentContext(agentType?: string, repoRoot?: string): string {
  const lines = [...BASE_LINES];
  if (typeof agentType === 'string' && SAFE_AGENT_TYPE_RE.test(agentType)) {
    const known = KNOWN_PROFILES.has(agentType);
    const onDisk = !known && typeof repoRoot === 'string' && repoRoot !== '' && fs.existsSync(path.join(repoRoot, 'agents', 'profiles', `${agentType}.md`));
    if (known || onDisk) lines.push(`- Profile: agents/profiles/${agentType}.md`);
  }
  return lines.join('\n');
}

export function runSubagentContext(stdin: string, env: Env = {}, argv: string[] = []): AgyHookResult {
  try {
    const via = parseVia(argv);
    const raw = parseJsonObject(stdin);
    if (via === 'claude' && 'cursor_version' in raw) return agyAllow();
    if ('cursor_version' in raw || raw.hook_event_name === 'subagentStart' || via === 'cursor') return agyAllow();
    const agentType = typeof raw.agent_type === 'string' ? raw.agent_type : undefined;
    const cwd = typeof raw.cwd === 'string' && raw.cwd !== '' ? raw.cwd : (env.CLAUDE_PROJECT_DIR ?? '');
    const repoRoot = cwd !== '' ? findRepoRoot(cwd) : undefined;
    const additionalContext = buildSubagentContext(agentType, repoRoot);
    return {
      exitCode: 0,
      stdout: JSON.stringify({ hookSpecificOutput: { hookEventName: 'SubagentStart', additionalContext } }) + '\n',
      stderr: '',
    };
  } catch (e) {
    return { exitCode: 0, stdout: '', stderr: `subagent-context: ${sanitizeErrorMessage(e)}\n` };
  }
}

export function main(argv: string[], env: Env, readStdin: () => string, write: (s: string) => void, writeErr: (s: string) => void): number {
  try {
    const res = runSubagentContext(readStdin(), env, argv);
    write(res.stdout);
    writeErr(res.stderr);
    return res.exitCode;
  } catch (e) {
    writeErr(`subagent-context: ${sanitizeErrorMessage(e)}\n`);
    return 0;
  }
}

if (import.meta.main) {
  process.exitCode = main(
    process.argv.slice(2),
    process.env,
    () => fs.readFileSync(0, 'utf8'),
    (s) => process.stdout.write(s),
    (s) => process.stderr.write(s),
  );
}
