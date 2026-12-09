// The Python test-oracle runner: REQ-BLD-078 (RFC-0008, "Languages and
// platforms"; Design, "Toolchain", the Python bullet: "The TypeScript test
// that runs an oracle finds the interpreter by the name each OS uses
// (`python3`, `python` or `py -3`), starts it with `-I`, and fails naming
// the required release when it finds none of the `.python-version` minor
// version").
//
// Stub, committed with its failing tests (shared contract v1.0, item 5):
// it holds no logic and returns neutral values. The code writer implements:
//
// - findPython(versionFile): reads the release `versionFile` names (for
//   example `3.15.3`), tries `python3`, `python` and, on Windows, the `py`
//   launcher, and returns the first whose version has that release's major
//   and minor: `command`, the argument vector that starts it without `-I`,
//   and `version`, the full version it reports. When none has, it throws an
//   Error whose message names the release and `.python-version`.
// - runOracle(python, script, args): runs `script` under that interpreter
//   in isolated mode, `[...python.command, '-I', script, ...args]`, with
//   no shell, and returns its exit status and output.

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

/** Finds a Python of the minor version that `versionFile` names. */
export function findPython(_versionFile: string): Python {
  return { command: [], version: '' };
}

/** Runs the oracle `script` with `args` under `python`, in isolated mode. */
export function runOracle(_python: Python, _script: string, _args: string[]): OracleRun {
  return { status: 0, stdout: '', stderr: '' };
}
