// The Python test-oracle runner: REQ-BLD-078 (RFC-0008, "Languages and
// platforms"; Design, "Toolchain", the Python bullet: "The TypeScript test
// that runs an oracle finds the interpreter by the name each OS uses
// (`python3`, `python` or `py -3`), starts it with `-I`, and fails naming
// the required release when it finds none of the `.python-version` minor
// version").
//
// - findPython(versionFile): reads the release `versionFile` names (for
//   example `3.15.3`), tries `python3.<minor>`, `python3`, `python` and, on
//   Windows, `py -3.<minor>` then `py -3` (the names beyond RFC-0008's are
//   the orchestrator's reading, review after, RFI 305f-9), and returns the
//   first whose `sys.version_info` has that release's major and minor:
//   `command`, the argument vector that starts it without `-I`, and
//   `version`, the full version it reports. When none has, it throws an
//   Error whose message names the release and `.python-version`.
// - runOracle(python, script, args): runs `script` under that interpreter
//   in isolated mode, `[...python.command, '-I', script, ...args]`, with
//   no shell, and returns its exit status and output.

import { spawnSync } from 'node:child_process';
import fs from 'node:fs';

/** A Python interpreter of the `.python-version` minor version. */
export interface Python {
  /** The argument vector that starts it, without `-I`, for example `['python3']`. */
  command: string[];
  /** The full version it reports, for example `3.15.3`. */
  version: string;
}

/** What one oracle run gave. */
export interface OracleRun {
  status: number;
  stdout: string;
  stderr: string;
}

/** Prints `<major>.<minor>.<micro>` of the running interpreter. */
const PROBE = "import sys; print('%d.%d.%d' % sys.version_info[:3])";

/** The commands to try, in order, for the minor version `minor` (for example `3.15`). */
function candidates(minor: string): string[][] {
  const list = [[`python${minor}`], ['python3'], ['python']];
  if (process.platform === 'win32') list.push(['py', `-${minor}`], ['py', '-3']);
  return list;
}

/** The full version `command` reports in isolated mode, or undefined when it does not run. */
function probe(command: string[]): string | undefined {
  const r = spawnSync(command[0], [...command.slice(1), '-I', '-c', PROBE], { encoding: 'utf8', timeout: 30_000 });
  if (r.error !== undefined || r.status !== 0) return undefined;
  const version = r.stdout.trim();
  return /^\d+\.\d+\.\d+$/.test(version) ? version : undefined;
}

/** Finds a Python of the minor version that `versionFile` names. */
export function findPython(versionFile: string): Python {
  const release = fs.readFileSync(versionFile, 'utf8').trim();
  const m = /^(\d+)\.(\d+)(?:\.\d+)?$/.exec(release);
  if (m === null) {
    throw new Error(`.python-version (${versionFile}) does not name a Python release: ${JSON.stringify(release)}`);
  }
  const minor = `${m[1]}.${m[2]}`;
  const tried: string[] = [];
  for (const command of candidates(minor)) {
    const version = probe(command);
    tried.push(`${command.join(' ')}${version === undefined ? '' : ` (${version})`}`);
    if (version !== undefined && (version === minor || version.startsWith(`${minor}.`))) return { command, version };
  }
  throw new Error(
    `no Python ${minor} found for the release ${release} that .python-version names (${versionFile}); ` +
      `tried ${tried.join(', ')}. Install Python ${release}.`,
  );
}

/** Runs the oracle `script` with `args` under `python`, in isolated mode. */
export function runOracle(python: Python, script: string, args: string[]): OracleRun {
  const [cmd, ...pre] = python.command;
  const r = spawnSync(cmd, [...pre, '-I', script, ...args], { encoding: 'utf8', maxBuffer: 1 << 26 });
  const stderr = `${r.stderr ?? ''}${r.error === undefined ? '' : r.error.message}`;
  return { status: r.status ?? -1, stdout: r.stdout ?? '', stderr };
}
