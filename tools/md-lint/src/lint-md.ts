// Markdown lint CLI wrapper: REQ-HRN-013 and REQ-HRN-014 (RFC-0005;
// D7141-021, D7141-049, D7141-063). Runs the exact-pinned markdownlint-cli2
// with the repository configuration (.markdownlint-cli2.jsonc), and in full
// directory mode runs lint:dupes immediately after.

import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { checkDupes, formatDupesReport } from './dupes.ts';

const REPO_ROOT = path.resolve(import.meta.dirname, '..', '..', '..');
const DEFAULT_CONFIG = path.join(REPO_ROOT, '.markdownlint-cli2.jsonc');

export type LintMdRun = {
  code: number;
  output: string;
};

export type LintMdOptions = {
  root?: string;
  files?: readonly string[];
  configPath?: string;
};

/** Path to the repository's pinned markdownlint-cli2 launcher script. */
function markdownlintBinPath(): string {
  return path.join(REPO_ROOT, 'node_modules', 'markdownlint-cli2', 'markdownlint-cli2-bin.mjs');
}

/** Runs markdownlint-cli2 over `targets` with `configPath` from `cwd`. */
export function runMarkdownlint(targets: readonly string[], options: { cwd?: string; configPath?: string } = {}): LintMdRun {
  const bin = markdownlintBinPath();
  if (!fs.existsSync(bin)) {
    return {
      code: 3,
      output: 'lint:md: markdownlint-cli2 is not installed in node_modules; run npm ci\n',
    };
  }
  const cwd = options.cwd ?? REPO_ROOT;
  const configPath = options.configPath ?? DEFAULT_CONFIG;
  const cliArgs = [bin, '--config', configPath, ...targets];
  const r = spawnSync(process.execPath, cliArgs, {
    cwd,
    encoding: 'utf8',
    maxBuffer: 1 << 26,
  });
  const output = `${r.stdout ?? ''}${r.stderr ?? ''}${r.error === undefined ? '' : r.error.message}`;
  return { code: r.status ?? 1, output };
}

/** Runs markdownlint (on explicit `files` or all Markdown files under `root`) and, in directory mode, `lint:dupes`. */
export function lintMd(options: LintMdOptions = {}): LintMdRun {
  const root = options.root ?? REPO_ROOT;
  const configPath = options.configPath ?? DEFAULT_CONFIG;
  const files = options.files ?? [];

  if (files.length > 0) {
    const insideRoot: string[] = [];
    const external: string[] = [];
    for (const f of files) {
      const abs = path.resolve(root, f);
      const rel = path.relative(root, abs);
      if (rel === '..' || rel.startsWith(`..${path.sep}`) || path.isAbsolute(rel)) {
        external.push(abs);
      } else {
        insideRoot.push(`:${rel.replaceAll('\\', '/')}`);
      }
    }
    const outputs: string[] = [];
    let worstCode = 0;
    if (insideRoot.length > 0) {
      const r = runMarkdownlint(insideRoot, { cwd: root, configPath });
      outputs.push(r.output);
      if (r.code !== 0) worstCode = r.code;
    }
    for (const abs of external) {
      const r = runMarkdownlint([`:${path.basename(abs)}`], { cwd: path.dirname(abs), configPath });
      outputs.push(r.output);
      if (r.code !== 0 && worstCode === 0) worstCode = r.code;
    }
    if (worstCode === 1) {
      outputs.push(
        'lint:md: Action: fix each markdownlint finding listed above (see .markdownlint-cli2.jsonc and RFC-0005 REQ-HRN-013) and re-run npm run lint:md.\n',
      );
    }
    return { code: worstCode, output: outputs.join('') };
  }

  const mdRun = runMarkdownlint(['**/*.md'], { cwd: root, configPath });
  const dupesResult = checkDupes(root);
  const dupesReport = formatDupesReport(dupesResult);
  const mdAction =
    mdRun.code === 1
      ? 'lint:md: Action: fix each markdownlint finding listed above (see .markdownlint-cli2.jsonc and RFC-0005 REQ-HRN-013) and re-run npm run lint:md.\n'
      : '';
  const combined = `${mdRun.output}${mdAction}${dupesReport}`;
  if (mdRun.code !== 0) {
    return { code: mdRun.code, output: combined };
  }
  return { code: dupesResult.ok ? 0 : 1, output: combined };
}

const USAGE = `Usage: node tools/md-lint/src/lint-md.ts [--root <dir>] [--help] [<file> ...]

Runs markdownlint-cli2 with the repository configuration (.markdownlint-cli2.jsonc).
When invoked with one or more <file> arguments, checks those files only (REQ-HRN-013).
When invoked with no file arguments, checks all Markdown files under the root and
then runs lint:dupes (REQ-HRN-014).

Options:
  --root <dir>  Check the directory at <dir> instead of this repository.
  --help, -h    Print this text.

Exit codes: 0 clean, 1 lint or duplicate findings, 2 usage error, 3 internal error.
`;

function parseArgs(args: string[]): { root: string; files: string[] } | { help: true } | { error: string } {
  let root = REPO_ROOT;
  const files: string[] = [];
  for (let i = 0; i < args.length; i += 1) {
    const arg = args[i];
    if (arg === undefined) continue;
    if (arg === '--help' || arg === '-h') return { help: true };
    if (arg === '--root') {
      const value = args[i + 1];
      if (value === undefined || value === '') return { error: '--root requires a directory path' };
      if (!fs.existsSync(value) || !fs.statSync(value).isDirectory()) return { error: `--root ${value} is not a directory` };
      root = path.resolve(value);
      i += 1;
    } else if (arg.startsWith('-')) {
      return { error: `unknown argument: ${arg}` };
    } else {
      files.push(arg);
    }
  }
  return { root, files };
}

function main(args: string[]): number {
  const parsed = parseArgs(args);
  if ('help' in parsed) {
    process.stdout.write(USAGE);
    return 0;
  }
  if ('error' in parsed) {
    process.stderr.write(`${parsed.error}\n\n${USAGE}`);
    return 2;
  }
  const run = lintMd({ root: parsed.root, files: parsed.files });
  if (run.code === 0) {
    process.stdout.write(run.output);
  } else {
    process.stderr.write(run.output);
  }
  return run.code;
}

if (process.argv[1] !== undefined && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    process.exitCode = main(process.argv.slice(2));
  } catch (err) {
    process.stderr.write(`lint:md: internal error: ${err instanceof Error ? err.message : String(err)}\n`);
    process.exitCode = 3;
  }
}
