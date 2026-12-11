// `npm run ci:versions`: prints the Node release it runs under, the SQLite
// release that Node bundles and the Python release it finds, and fails when
// Node differs from `.node-version` (with `--floor`, from the floor release
// `.github/tool-pins.json` names), SQLite from the release the pins record
// for that Node, or Python's minor version from that of `.python-version`
// (RFC-0008 REQ-BLD-104).
//
// CLI: node tools/ci/src/versions.ts [--floor] [--repo <dir>]
// Exit codes: 0 all match, 1 a difference, 2 usage error, 3 a version file or
// the pins file missing or unreadable.
//
// Python is the first interpreter, in RFI 305f-9's order (`python3.<minor>`,
// `python3`, `python`, then on Windows `py -<minor>` and `py -3`), whose
// version has `.python-version`'s minor; when none has it, the first that runs
// is reported and the comparison fails.

import fs from 'node:fs';
import path from 'node:path';
import { parseArgs } from 'node:util';
import { PYTHON_PROBE, type PythonRunner, probePython, pythonCandidates } from '../../repo-check/src/oracle-runner.ts';
import { readPins } from './pins.ts';

export { PYTHON_PROBE, type PythonRunner, pythonCandidates };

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

/** A Python interpreter that ran: its version and the command that started it. */
export interface FoundPython {
  version: string;
  command: string;
}

const USAGE = `Usage: npm run ci:versions [-- --floor] [-- --repo <dir>]

Prints the Node release this runs under, the SQLite release that Node bundles
and the Python release it finds, and fails naming each difference from the
repository's pins: Node from .node-version (with --floor, from the floor
release .github/tool-pins.json names), SQLite from the release tool-pins.json
records for that Node, Python's minor version from .python-version's.

Options:
  --floor       compare Node with the floor release of .github/tool-pins.json
  --repo <dir>  the repository whose pins to read (default: the current directory)
  --help        print this help

When GITHUB_STEP_SUMMARY is set, a table of the three versions is appended to it.
Exit codes: 0 all match, 1 a difference, 2 usage error, 3 a version file or
the pins file missing or unreadable.
`;

/** The trimmed text of `<repo>/<name>`; throws an Error naming the file when it is missing or empty. */
function readVersionFile(repo: string, name: string): string {
  const file = path.join(repo, name);
  let text: string;
  try {
    text = fs.readFileSync(file, 'utf8').trim();
  } catch (e) {
    throw new Error(`cannot read ${name} (${file}): ${(e as Error).message}`);
  }
  if (text.length === 0) throw new Error(`${name} (${file}) is empty`);
  return text;
}

/** `M.m` of a version that starts `M.m`, else undefined. */
function majorMinor(version: string): string | undefined {
  const m = /^(\d+)\.(\d+)(?:\.|$)/.exec(version);
  return m === null ? undefined : `${m[1]}.${m[2]}`;
}

/**
 * Reads `.node-version` (or the pins' floor when `floor`), that release's
 * `sqlite` from the pins file (default `<repo>/.github/tool-pins.json`), and
 * the major.minor of `.python-version`. Throws an Error naming what is missing.
 */
export function expectedVersions(repo: string, floor: boolean, pinsFile: string = path.join(repo, '.github', 'tool-pins.json')): Expected {
  // .node-version is read before the pins file, so a repository with neither is told about the version file first.
  const nodeVersion = floor ? undefined : readVersionFile(repo, '.node-version').replace(/^v/, '');
  const pins = readPins(pinsFile);
  const node = nodeVersion ?? pins.node.floor;
  if (typeof node !== 'string' || node.length === 0) throw new Error(`the pins file ${pinsFile} names no Node floor release`);
  const release = Object.hasOwn(pins.node.releases ?? {}, node) ? pins.node.releases[node] : undefined;
  if (release === undefined) throw new Error(`the pins file ${pinsFile} records no Node release ${node}`);
  if (typeof release.sqlite !== 'string' || release.sqlite.length === 0) {
    throw new Error(`the pins file ${pinsFile} records no SQLite for Node ${node}`);
  }
  const python = readVersionFile(repo, '.python-version');
  const pythonMinor = /^\d+\.\d+(?:\.\d+)?$/.test(python) ? majorMinor(python) : undefined;
  if (pythonMinor === undefined) throw new Error(`.python-version holds ${JSON.stringify(python)}, not a major.minor or major.minor.micro version`);
  return { node, sqlite: release.sqlite, pythonMinor };
}

/** One message per mismatch, each naming the runtime, the actual and the expected value; empty when all match. A missing python is a mismatch. */
export function compareVersions(actual: Runtime, expected: Expected): string[] {
  const messages: string[] = [];
  if (actual.node !== expected.node) {
    messages.push(`node ${actual.node} differs from the pinned release ${expected.node}`);
  }
  if (actual.sqlite !== expected.sqlite) {
    messages.push(`sqlite ${actual.sqlite} differs from ${expected.sqlite}, the SQLite the pins record for that release`);
  }
  if (actual.python === undefined) {
    messages.push(`python: no interpreter found; .python-version asks for ${expected.pythonMinor}`);
  } else if (majorMinor(actual.python) !== expected.pythonMinor) {
    messages.push(`python ${actual.python} differs from ${expected.pythonMinor}, the minor version of .python-version`);
  }
  return messages;
}

/**
 * The first candidate whose version has `minor`; when none has it (or no
 * minor is given), the first candidate that runs; undefined when none runs.
 */
export function findPython(minor: string | undefined, run?: PythonRunner, platform: NodeJS.Platform = process.platform): FoundPython | undefined {
  const { match, first } = probePython(minor, run, platform);
  const found = match ?? first;
  return found === undefined ? undefined : { version: found.version, command: found.command.join(' ') };
}

/** The Markdown table the job summary gets. */
export function summaryTable(rows: [string, string, string][]): string {
  const lines = ['', '### Runtime versions (ci:versions)', '', '| Runtime | Version | Expected |', '|---------|---------|----------|'];
  for (const [runtime, version, expected] of rows) lines.push(`| ${runtime} | ${version} | ${expected} |`);
  return `${lines.join('\n')}\n`;
}

const OPTIONS = {
  floor: { type: 'boolean' },
  repo: { type: 'string' },
  help: { type: 'boolean' },
} as const;

/** Prints and checks the runtime versions the command line asks for; returns the exit code. */
export function main(argv: string[], cwd: string = process.cwd(), env: NodeJS.ProcessEnv = process.env, run?: PythonRunner): number {
  let parsed: ReturnType<typeof parseArgs<{ options: typeof OPTIONS; allowPositionals: false; strict: true }>>;
  try {
    parsed = parseArgs({ args: argv, options: OPTIONS, allowPositionals: false, strict: true });
  } catch (e) {
    process.stderr.write(`ci:versions: ${(e as Error).message}\n\n${USAGE}`);
    return 2;
  }
  if (parsed.values.help === true) {
    process.stdout.write(USAGE);
    return 0;
  }
  const repo = path.resolve(cwd, parsed.values.repo ?? '.');
  let expected: Expected | undefined;
  let error: string | undefined;
  try {
    expected = expectedVersions(repo, parsed.values.floor === true);
  } catch (e) {
    error = (e as Error).message;
  }
  const python = findPython(expected?.pythonMinor, run);
  const actual: Runtime = { node: process.versions.node, sqlite: process.versions.sqlite ?? 'none', python: python?.version };
  process.stdout.write(`node ${actual.node}\nsqlite ${actual.sqlite}\n`);
  const tried = pythonCandidates(expected?.pythonMinor).map((c) => c.join(' '));
  process.stdout.write(python === undefined ? `python not found (tried ${tried.join(', ')})\n` : `python ${python.version} (${python.command})\n`);

  const summary = env.GITHUB_STEP_SUMMARY;
  if (summary !== undefined && summary.length > 0) {
    const unknown = 'unknown';
    fs.appendFileSync(
      summary,
      summaryTable([
        ['node', actual.node, expected?.node ?? unknown],
        ['sqlite', actual.sqlite, expected?.sqlite ?? unknown],
        ['python', python === undefined ? 'not found' : `${python.version} (${python.command})`, expected?.pythonMinor ?? unknown],
      ]),
    );
  }

  if (expected === undefined) {
    process.stderr.write(`ci:versions: ${error}\n`);
    return 3;
  }
  const messages = compareVersions(actual, expected);
  for (const message of messages) process.stderr.write(`ci:versions: ${message}\n`);
  if (messages.length > 0) return 1;
  process.stderr.write(`ci:versions: node, sqlite and python match the pins of ${repo}\n`);
  return 0;
}

if (import.meta.main) {
  try {
    process.exitCode = main(process.argv.slice(2));
  } catch (e) {
    process.stderr.write(`ci:versions: ${(e as Error).message}\n`);
    process.exitCode = 3;
  }
}
