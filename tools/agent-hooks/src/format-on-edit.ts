// PostToolUse format, lint and decisions/principles reminder hook
// (RFC-0005 REQ-HRN-008, 012, 028, 044, 273).
//
// Run with Node 26: node tools/agent-hooks/src/format-on-edit.ts --via agy

import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

import { type AgyHookResult, agyAllow, agyPostOverwrite, findRepoRoot, normalizeAgyInput, sanitizeErrorMessage } from './agy-hook.ts';

export interface FormatOnEditDeps {
  runBiome?: (repoRoot: string, filePath: string) => string[];
  runMarkdownLint?: (repoRoot: string, filePath: string) => string[];
}

const BIOME_EXT_RE = /\.(?:ts|tsx|mts|cts|js|jsx|mjs|cjs|json|jsonc|css)$/i;
const MARKDOWN_EXT_RE = /\.md$/i;
const MAX_DIAGNOSTIC_LINES = 20;

function isSkippedByBiome(relPosix: string): boolean {
  if (relPosix === 'package-lock.json') return true;
  if (relPosix.startsWith('fixtures/synthetic/') && !relPosix.startsWith('fixtures/synthetic/generators/')) return true;
  if (relPosix.startsWith('.scratch/') || relPosix.startsWith('.viewsesh-dev/')) return true;
  return false;
}

const HOOK_REPO_ROOT = path.resolve(import.meta.dirname, '..', '..', '..');

function resolveBiomeConfig(repoRoot: string): { biomeBin: string; configPath: string | null } | null {
  const localBin = path.join(repoRoot, 'node_modules', '@biomejs', 'biome', 'bin', 'biome');
  const fallbackBin = path.join(HOOK_REPO_ROOT, 'node_modules', '@biomejs', 'biome', 'bin', 'biome');
  const biomeBin = fs.existsSync(localBin) ? localBin : fs.existsSync(fallbackBin) ? fallbackBin : null;
  if (biomeBin === null) return null;
  const localCfg = path.join(repoRoot, 'biome.jsonc');
  const fallbackCfg = path.join(HOOK_REPO_ROOT, 'biome.jsonc');
  const configPath = fs.existsSync(localCfg) ? localCfg : fs.existsSync(fallbackCfg) ? fallbackCfg : null;
  return { biomeBin, configPath };
}

function defaultRunBiome(repoRoot: string, filePath: string): string[] {
  const resolved = resolveBiomeConfig(repoRoot);
  if (resolved === null) return [];
  const { biomeBin, configPath } = resolved;
  const common = ['--colors=off', '--no-errors-on-unmatched', ...(configPath !== null ? [`--config-path=${configPath}`] : [])];

  spawnSync(process.execPath, [biomeBin, 'format', '--write', ...common, filePath], {
    cwd: repoRoot,
    encoding: 'utf8',
    timeout: 15_000,
  });

  const lint = spawnSync(process.execPath, [biomeBin, 'lint', `--max-diagnostics=${MAX_DIAGNOSTIC_LINES}`, ...common, filePath], {
    cwd: repoRoot,
    encoding: 'utf8',
    timeout: 15_000,
  });
  if (lint.status === 0 || lint.status === null) return [];
  const raw = `${lint.stdout ?? ''}\n${lint.stderr ?? ''}`;
  return raw
    .split(/\r?\n/)
    .map((l) => sanitizeErrorMessage(l))
    .filter((l) => l !== '' && l !== 'unexpected error')
    .slice(0, MAX_DIAGNOSTIC_LINES);
}

function defaultRunMarkdownLint(repoRoot: string, filePath: string): string[] {
  const bin = path.join(repoRoot, 'node_modules', 'markdownlint-cli2', 'markdownlint-cli2-bin.mjs');
  if (!fs.existsSync(bin)) return [];
  const r = spawnSync(process.execPath, [bin, filePath], {
    cwd: repoRoot,
    encoding: 'utf8',
    timeout: 15_000,
  });
  if (r.status === 0 || r.status === null) return [];
  const raw = `${r.stdout ?? ''}\n${r.stderr ?? ''}`;
  return raw
    .split(/\r?\n/)
    .map((l) => sanitizeErrorMessage(l))
    .filter((l) => l !== '' && l !== 'unexpected error')
    .slice(0, MAX_DIAGNOSTIC_LINES);
}

export function runFormatOnEdit(stdin: string, _env: Record<string, string | undefined> = {}, deps: FormatOnEditDeps = {}): AgyHookResult {
  try {
    const input = normalizeAgyInput(stdin);
    if (input.filePath === '') return agyAllow();

    const base = input.cwd !== '' ? input.cwd : process.cwd();
    const repoRoot = findRepoRoot(base);
    const absPath = path.resolve(base, input.filePath);
    const rel = path.relative(repoRoot, absPath);
    const insideRepo = rel !== '' && !rel.startsWith('..') && !path.isAbsolute(rel);
    const relPosix = insideRepo ? rel.split(path.sep).join('/') : '';

    const notes: string[] = [];
    if (fs.existsSync(absPath)) {
      if (BIOME_EXT_RE.test(absPath) && (!insideRepo || !isSkippedByBiome(relPosix))) {
        const biomeFn = deps.runBiome ?? defaultRunBiome;
        const findings = biomeFn(repoRoot, absPath);
        if (findings.length > 0) {
          notes.push(`Biome lint findings (${relPosix || path.basename(absPath)}):\n${findings.join('\n')}`);
        }
      } else if (MARKDOWN_EXT_RE.test(absPath)) {
        const mdFn = deps.runMarkdownLint ?? defaultRunMarkdownLint;
        const findings = mdFn(repoRoot, absPath);
        if (findings.length > 0) {
          notes.push(`Markdown lint findings (${relPosix || path.basename(absPath)}):\n${findings.join('\n')}`);
        }
      }
    }

    if (relPosix === 'docs/decisions.md') {
      notes.push(
        'Reminder (REQ-HRN-028, D7141-050): docs/decisions.md changed. Check docs/design-principles.md in the same change so every decision is cited by a principle.',
      );
    } else if (relPosix === 'docs/design-principles.md') {
      notes.push(
        'Reminder (REQ-HRN-028, D7141-050): docs/design-principles.md changed. Check docs/decisions.md in the same change so every principle cites its settled decisions.',
      );
    }

    return notes.length === 0 ? agyAllow() : agyPostOverwrite(input.result, notes.join('\n\n'));
  } catch (e) {
    return { exitCode: 0, stdout: '', stderr: `format-on-edit: ${sanitizeErrorMessage(e)}\n` };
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
    const res = runFormatOnEdit(readStdin(), env);
    write(res.stdout);
    writeErr(res.stderr);
    return res.exitCode;
  } catch (e) {
    writeErr(`format-on-edit: ${sanitizeErrorMessage(e)}\n`);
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
