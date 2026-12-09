// `npm run ci:versions`: prints the Node release it runs under, the SQLite
// release that Node bundles and the Python release it finds, and fails when
// Node differs from `.node-version` (with `--floor`, from the floor release
// `.github/tool-pins.json` names), SQLite from the release the pins record
// for that Node, or Python's minor version from that of `.python-version`
// (RFC-0008 REQ-BLD-104).
//
// CLI: node tools/ci/src/versions.ts [--floor] [--repo <dir>]
// Exit codes: 0 all match, 1 a difference, 2 usage error, 3 internal error.
//
// This is the stub the red tests run against: its functions return neutral
// values and hold no logic, and the CLI prints nothing and exits 0. The code
// that follows the contract (305f-15-ci contract 2.6) replaces it.

/** The versions a runtime reports, without a leading `v`. */
export interface Runtime {
  node: string;
  sqlite: string;
  python?: string;
}

/** The versions the repository pins: Node, the SQLite that Node bundles, and Python's major.minor. */
export interface Expected {
  node: string;
  sqlite: string;
  pythonMinor: string;
}

/** Reads `.node-version` (or the pins' floor when `floor`), that release's `sqlite` from the pins file, and the major.minor of `.python-version`. Throws an Error naming what is missing. */
export function expectedVersions(_repo: string, _floor: boolean, _pinsFile?: string): Expected {
  return { node: '', sqlite: '', pythonMinor: '' };
}

/** One message per mismatch, each naming the runtime, the actual and the expected value; empty when all match. A missing python is a mismatch. */
export function compareVersions(_actual: Runtime, _expected: Expected): string[] {
  return [];
}
