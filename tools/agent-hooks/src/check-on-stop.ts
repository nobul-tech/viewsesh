// Stop check hook (RFC-0005 REQ-HRN-009, 012, 044, 273).
//
// Run with Node 26: node tools/agent-hooks/src/check-on-stop.ts --via agy

import { spawnSync } from 'node:child_process';
import fs from 'node:fs';

import { type AgyHookResult, agyAllow, agyStopContinue, findRepoRoot, normalizeAgyInput, sanitizeErrorMessage } from './agy-hook.ts';

export interface CheckOnStopDeps {
  runCheck?: (repoRoot: string) => { exitCode: number; output: string };
}

const MAX_FAILING_LINES = 40;

function defaultRunCheck(repoRoot: string): { exitCode: number; output: string } {
  const r = spawnSync('npm', ['run', 'check'], {
    cwd: repoRoot,
    encoding: 'utf8',
    shell: process.platform === 'win32',
    timeout: 55_000,
  });
  if (r.error) throw r.error;
  return {
    exitCode: r.status ?? 1,
    output: `${r.stdout ?? ''}\n${r.stderr ?? ''}`,
  };
}

export function runCheckOnStop(stdin: string, _env: Record<string, string | undefined> = {}, deps: CheckOnStopDeps = {}): AgyHookResult {
  try {
    const input = normalizeAgyInput(stdin);
    if (!input.fullyIdle || input.continuationActive) {
      return agyAllow();
    }

    const base = input.cwd !== '' ? input.cwd : process.cwd();
    const repoRoot = findRepoRoot(base);
    const runCheck = deps.runCheck ?? defaultRunCheck;
    const result = runCheck(repoRoot);
    if (result.exitCode === 0) return agyAllow();

    const lines = result.output
      .split(/\r?\n/)
      .map((l) => l.trimEnd())
      .filter((l) => l.trim() !== '')
      .slice(0, MAX_FAILING_LINES)
      .map((l) => sanitizeErrorMessage(l));

    const summary = lines.length > 0 ? lines.join('\n') : 'npm run check exited non-zero.';
    return agyStopContinue(`npm run check failed (first ${lines.length} lines; REQ-HRN-009):\n${summary}`);
  } catch (e) {
    return { exitCode: 0, stdout: '', stderr: `check-on-stop: ${sanitizeErrorMessage(e)}\n` };
  }
}

export function main(
  _argv: string[],
  env: Record<string, string | undefined>,
  readStdin: () => string,
  write: (s: string) => void,
  writeErr: (s: string) => void,
): number {
  try {
    const res = runCheckOnStop(readStdin(), env);
    write(res.stdout);
    writeErr(res.stderr);
    return res.exitCode;
  } catch (e) {
    writeErr(`check-on-stop: ${sanitizeErrorMessage(e)}\n`);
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
