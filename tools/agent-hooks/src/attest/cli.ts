// `attest` command line (RFC-0007, "Squash merges"; RFC-0008 "Script
// contract", `npm run attest`). All I/O lives here: `gh`, `git`, files and
// the output streams; squash.ts, check-commit.ts and trailers.ts are pure.
//
// Run with Node 26 (it strips the types):
//   node tools/agent-hooks/src/attest/cli.ts --help
//
// `gh` and `git` are spawned with argument arrays, never through a shell.
// A user-given revision that looks like an option is a usage error and never
// reaches git, which also gets it after `--end-of-options`.

import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

import { checkCommit } from './check-commit.ts';
import { buildSquash, checkCommitCount, toPrView, type PrView } from './squash.ts';

const SELF = 'attest';

/** The identity of agents' own commits, the project's published address (D7141-065). */
const DEFAULT_AGENT_EMAIL = 'info@nobul.tech';

const USAGE = `Usage: ${SELF} squash-body <pr> --body-file <file> [--author <address>]
                     [--agent-email <address>] [--pr-json <file>] [--bots <file>]
       ${SELF} check-commit <rev> [--author <address>] [--agent-email <address>]
                     [--bots <file>]
       ${SELF} --help

squash-body   Builds the squash commit of pull request <pr> (RFC-0007,
              "Squash merges"): writes its body to --body-file and prints
              "subject: ", "author-email: " and "head: " lines for
              gh pr merge <pr> --squash --subject ... --body-file ...
              --author-email ... --match-head-commit ...
              It reads the pull request with gh pr view and checks with
              gh api that every commit was listed.
check-commit  Checks one commit's author and trailers (REQ-HRN-101), as CI
              does on each push to main.

Options:
  --body-file <file>       where squash-body writes the message body
  --author <address>       the squash author of a pull request with any
                           agent commit: the merging account's GitHub
                           noreply address (D7141-104); no default.
                           squash-body needs it for such a pull request;
                           check-commit also accepts an attested commit by it
  --agent-email <address>  the identity of agents' own commits
                           (default ${DEFAULT_AGENT_EMAIL})
  --pr-json <file>         read the pull request from this file (the JSON of
                           gh pr view <pr> --json number,title,headRefOid,commits)
                           instead of running gh
  --bots <file>            the bot allow-list (default: .github/bot-authors.json
                           at the root of the repository holding the working
                           directory)
  --help                   this text

Exit codes: 0 clean, 1 findings (commits at fault), 2 usage error (also a
pull request with an agent commit and no --author), 3 internal error (a gh
or git failure, unreadable input, a commit count mismatch).
`;

class UsageError extends Error {}
class InternalError extends Error {}

type Io = { write: (s: string) => void; writeErr: (s: string) => void; cwd: string };

type Parsed = { positional: string[]; options: Map<string, string> };

/** Splits arguments into positionals and `--name value` (or `--name=value`) options. */
function parseArgs(args: string[], allowed: string[]): Parsed {
  const positional: string[] = [];
  const options = new Map<string, string>();
  for (let i = 0; i < args.length; i++) {
    const arg = args[i];
    if (!arg.startsWith('-')) {
      positional.push(arg);
      continue;
    }
    const eq = arg.indexOf('=');
    const name = eq === -1 ? arg : arg.slice(0, eq);
    if (!allowed.includes(name)) throw new UsageError(`unknown option ${JSON.stringify(name)}`);
    if (options.has(name)) throw new UsageError(`${name} given twice`);
    let value: string;
    if (eq !== -1) {
      value = arg.slice(eq + 1);
    } else {
      if (i + 1 >= args.length) throw new UsageError(`${name} needs a value`);
      value = args[++i];
    }
    if (value === '') throw new UsageError(`${name} needs a non-empty value`);
    options.set(name, value);
  }
  return { positional, options };
}

/** Runs a command with an argument array; throws InternalError unless it exits 0. */
function run(cmd: string, args: string[], cwd: string): string {
  const r = spawnSync(cmd, args, { cwd, encoding: 'utf8', maxBuffer: 256 * 1024 * 1024 });
  if (r.error !== undefined) throw new InternalError(`cannot run ${cmd}: ${r.error.message}`);
  if (r.status !== 0) {
    const detail = (r.stderr ?? '').trim().split('\n')[0] ?? '';
    throw new InternalError(`${cmd} ${args[0]} failed (exit ${r.status ?? r.signal}): ${detail}`);
  }
  return r.stdout;
}

function readJson(file: string, what: string): unknown {
  let text: string;
  try {
    text = fs.readFileSync(file, 'utf8');
  } catch (e) {
    throw new InternalError(`cannot read ${what} ${file}: ${(e as Error).message}`);
  }
  try {
    return JSON.parse(text);
  } catch (e) {
    throw new InternalError(`${what} ${file} is not JSON: ${(e as Error).message}`);
  }
}

/** The allow-listed bot addresses of `--bots`, or of the repository's `.github/bot-authors.json`. */
function readBots(file: string | undefined, cwd: string): string[] {
  const p = file ?? path.join(run('git', ['rev-parse', '--show-toplevel'], cwd).trim(), '.github', 'bot-authors.json');
  const json = readJson(p, 'bot allow-list');
  const bots = typeof json === 'object' && json !== null ? (json as { bots?: unknown }).bots : undefined;
  if (!Array.isArray(bots)) throw new InternalError(`bot allow-list ${p} has no "bots" list`);
  return bots.map((b: unknown) => {
    const email = typeof b === 'object' && b !== null ? (b as { author_email?: unknown }).author_email : undefined;
    if (typeof email !== 'string' || email === '') throw new InternalError(`bot allow-list ${p} has a bot without "author_email"`);
    return email;
  });
}

function onePositional(p: Parsed, what: string): string {
  if (p.positional.length === 0) throw new UsageError(`missing ${what}`);
  if (p.positional.length > 1) throw new UsageError(`one ${what} only, got ${p.positional.length} arguments`);
  return p.positional[0];
}

function squashBody(args: string[], io: Io): number {
  const p = parseArgs(args, ['--body-file', '--author', '--agent-email', '--pr-json', '--bots']);
  const pr = onePositional(p, '<pr>');
  if (!/^[1-9][0-9]*$/.test(pr)) throw new UsageError(`<pr> must be a pull request number, got ${JSON.stringify(pr)}`);
  const bodyFile = p.options.get('--body-file');
  if (bodyFile === undefined) throw new UsageError('squash-body needs --body-file <file>');

  const bots = readBots(p.options.get('--bots'), io.cwd);
  const prJson = p.options.get('--pr-json');
  let view: PrView;
  try {
    view = toPrView(prJson !== undefined ? readJson(prJson, 'pull request JSON') : readFromGh(pr, io.cwd));
  } catch (e) {
    if (e instanceof InternalError) throw e;
    throw new InternalError(`${prJson ?? `gh pr view ${pr}`}: ${(e as Error).message}`);
  }
  if (String(view.number) !== pr) throw new InternalError(`the pull request JSON is for #${view.number}, not #${pr}`);

  const r = buildSquash(view, {
    agentEmail: p.options.get('--agent-email') ?? DEFAULT_AGENT_EMAIL,
    bots,
    author: p.options.get('--author'),
  });
  if (!r.ok) {
    if (r.needsAuthor === true) {
      throw new UsageError(
        `pull request #${pr} has an agent commit: pass --author <address>, the merging account's GitHub noreply address (D7141-104)`,
      );
    }
    for (const f of r.faults) io.write(`${f.oid.slice(0, 12)} ${f.reason}\n`);
    const n = new Set(r.faults.map((f) => f.oid)).size;
    io.write(`${SELF}: ${n} commit${n === 1 ? '' : 's'} at fault in pull request #${pr}; no body file written (REQ-HRN-100)\n`);
    return 1;
  }
  try {
    fs.writeFileSync(bodyFile, r.body);
  } catch (e) {
    throw new InternalError(`cannot write ${bodyFile}: ${(e as Error).message}`);
  }
  io.write(`subject: ${r.subject}\nauthor-email: ${r.authorEmail}\nhead: ${r.head}\n`);
  return 0;
}

/** Reads the pull request with `gh pr view` and checks with `gh api` that every commit was listed. */
function readFromGh(pr: string, cwd: string): unknown {
  const out = run('gh', ['pr', 'view', pr, '--json', 'number,title,headRefOid,commits'], cwd);
  let json: unknown;
  try {
    json = JSON.parse(out);
  } catch (e) {
    throw new InternalError(`gh pr view ${pr} printed no JSON: ${(e as Error).message}`);
  }
  const view = toPrView(json);
  const count = run('gh', ['api', `repos/{owner}/{repo}/pulls/${pr}`, '--jq', '.commits'], cwd).trim();
  if (!/^[0-9]+$/.test(count)) throw new InternalError(`gh api gave no commit count for #${pr}: ${JSON.stringify(count)}`);
  const mismatch = checkCommitCount(view.commits.length, Number(count));
  if (mismatch !== undefined) throw new InternalError(mismatch);
  return view;
}

function checkCommitCmd(args: string[], io: Io): number {
  const p = parseArgs(args, ['--author', '--agent-email', '--bots']);
  const rev = onePositional(p, '<rev>');
  const bots = readBots(p.options.get('--bots'), io.cwd);
  // parseArgs already refused anything starting with '-'; --end-of-options
  // keeps git from reading the revision as an option all the same.
  const sha = run('git', ['rev-parse', '--verify', '--quiet', '--end-of-options', `${rev}^{commit}`], io.cwd).trim();
  if (!/^[0-9a-f]{40}([0-9a-f]{24})?$/.test(sha)) throw new InternalError(`git rev-parse gave no object ID for ${JSON.stringify(rev)}`);
  const raw = run('git', ['cat-file', 'commit', sha], io.cwd);
  const split = raw.indexOf('\n\n');
  const header = split === -1 ? raw : raw.slice(0, split);
  const message = split === -1 ? '' : raw.slice(split + 2);
  const author = /^author [^\n]*<([^<>\n]*)> -?\d+ [+-]\d{4}$/m.exec(header);
  if (author === null) throw new InternalError(`commit ${sha} has no author line`);

  const r = checkCommit(
    { authorEmail: author[1], message },
    { agentEmail: p.options.get('--agent-email') ?? DEFAULT_AGENT_EMAIL, bots, author: p.options.get('--author') },
  );
  for (const f of r.findings) io.write(`${sha.slice(0, 12)} ${f}\n`);
  if (!r.ok) io.write(`${SELF}: commit ${sha.slice(0, 12)} breaks ${r.findings.length} rule${r.findings.length === 1 ? '' : 's'} (REQ-HRN-101)\n`);
  return r.ok ? 0 : 1;
}

/** One finished `gh` or `git` run. */
export type ProcResult = { status: number; stdout: string; stderr: string };

/**
 * All the I/O of `runAttest` (shared contract v1.2, item K), so tests drive
 * the `gh` path in-process with a fake `gh`. `out` and `err` take text that
 * may hold several lines.
 */
export type AttestIo = {
  runGh(args: string[]): ProcResult;
  runGit(args: string[], cwd: string): ProcResult;
  readFile(path: string): string;
  writeFile(path: string, data: string): void;
  cwd: string;
  out(line: string): void;
  err(line: string): void;
};

/**
 * Stub committed with its failing tests (item K): returns no valid exit
 * code. The implementation runs `main`'s commands over `io`.
 */
export function runAttest(argv: string[], io: AttestIo): number {
  void argv;
  void io;
  return -1;
}

export function main(argv: string[], io: Io): number {
  try {
    const [command, ...rest] = argv;
    if (command === '--help' || command === '-h' || rest.includes('--help')) {
      io.write(USAGE);
      return 0;
    }
    if (command === 'squash-body') return squashBody(rest, io);
    if (command === 'check-commit') return checkCommitCmd(rest, io);
    throw new UsageError(command === undefined ? 'missing command' : `unknown command ${JSON.stringify(command)}`);
  } catch (e) {
    if (e instanceof UsageError) {
      io.writeErr(`${SELF}: ${e.message}\n\n${USAGE}`);
      return 2;
    }
    io.writeErr(`${SELF}: internal error: ${(e as Error).message}\n`);
    return 3;
  }
}

if (import.meta.main === undefined) {
  // A Node that strips types but predates import.meta.main would otherwise exit 0 unchecked.
  process.stderr.write(`${SELF}: needs Node 24.2 or later (import.meta.main)\n`);
  process.exitCode = 3;
} else if (import.meta.main) {
  process.exitCode = main(process.argv.slice(2), {
    write: (s) => process.stdout.write(s),
    writeErr: (s) => process.stderr.write(s),
    cwd: process.cwd(),
  });
}
