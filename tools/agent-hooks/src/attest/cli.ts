// `attest` command line (RFC-0007 v1.5, "Squash merges"; RFC-0008 "Script
// contract", `npm run attest`). squash.ts, check-commit.ts and trailers.ts
// are pure; every I/O step goes through an `AttestIo` (shared contract
// v1.2, item K): `runAttest` is the whole command, and the entry point at
// the end passes it spawn- and fs-backed I/O, so tests drive the `gh` path
// in-process with a fake `gh`.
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

import { formatAgyTrailers, isAntigravityEnv } from './agy.ts';
import { CHECK_COMMIT_RECOVERY, checkCommit, needsLogin, needsMergeAppPr } from './check-commit.ts';
import { formatCodexTrailers } from './codex.ts';
import { type AtomicWriteDeps, atomicWriteFile, runCommitMsg } from './commit-msg.ts';
import { buildSquash, checkCommitCount, type PrView, toPrView } from './squash.ts';

const SELF = 'attest';

/** Actionable recovery guidance printed on exit 3 (RFC-0007 v1.5, "Failure recovery"; D40ff-008). */
const INTERNAL_ERROR_RECOVERY =
  'Recovery (RFC-0007, "Failure recovery"; D40ff-008): verify gh authentication, network reachability, revision existence or .github/bot-authors.json syntax, then re-run (or re-run the CI job if GitHub API rate-limited or errored transiently).';

/** Actionable recovery guidance printed on `squash-body` exit 1 (RFC-0007 v1.5, "Failure recovery"; D40ff-008). */
const SQUASH_BODY_RECOVERY =
  'Recovery (RFC-0007, "Failure recovery"; D40ff-008): fix or amend the named offending commits on the pull request branch so every commit satisfies REQ-HRN-020 to 022, RFC-0008 REQ-BLD-111 and an author rule of "Squash merges", push, and re-run `attest squash-body` before merging.';

/** The identity of agents' own commits, the project's published address (D7141-065). */
const DEFAULT_AGENT_EMAIL = 'info@nobul.tech';

const USAGE = `Usage: ${SELF} squash-body <pr> --body-file <file> [--author <address>]
                     [--agent-email <address>] [--pr-json <file>] [--bots <file>]
       ${SELF} check-commit <rev> [--author-login <login>]
                     [--agent-email <address>] [--bots <file>]
       ${SELF} commit-msg <file> [--agent-email <address>]
       ${SELF} agy-trailers
       ${SELF} codex-trailers
       ${SELF} --help

squash-body   Builds the squash commit of pull request <pr> (RFC-0007,
              "Squash merges"): writes its body to --body-file and prints
              "subject: ", "author-email: " and "head: " lines for
              gh pr merge <pr> --squash --subject ... --body-file ...
              --author-email ... --match-head-commit ...
              It reads the pull request with gh pr view and checks with
              gh api that every commit was listed.
check-commit  Checks one commit's author and trailers (REQ-HRN-102), as CI
              does on each push to main, collecting trailers from every
              valid trailer-block paragraph after the subject. With
              --author-login it asks GitHub (gh api) which login an
              attested commit's author resolves to, and when --author-login
              matches a "merge_app": true bot entry, falls back to the
              merged pull request's author via paginated commits/<sha>/pulls.
codex-trailers  Prints three trailers to append to a commit message.
              Set VIEWSESH_AGENT_HARNESS=codex/<version> and
              VIEWSESH_AGENT_MODEL to the actual model ID. Supply the full
              session ID in VIEWSESH_AGENT_SESSION if CODEX_THREAD_ID is
              absent. Optional VIEWSESH_AGENT_ fields are EFFORT, ENV,
              ROLE and AGENT (for subagents). Verify with check-commit.

Options (each also as --name=value):
  --body-file <file>       where squash-body writes the message body
  --author <address>       squash-body: the squash author of a pull request
                           with any agent commit, the address the commander
                           chose for the merging account (D7141-104); no
                           default, and needed for such a pull request
  --author-login <login>   check-commit: also pass an attested commit whose
                           author GitHub resolves to this login (gh api
                           repos/{owner}/{repo}/commits/<sha> --jq
                           .author.login), or to the merged PR author when
                           this login is a "merge_app": true entry; no default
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
or git failure, unreadable input, a commit count mismatch).`;

/** One finished `gh` or `git` run. */
export type ProcResult = { status: number; stdout: string; stderr: string };

/**
 * All the I/O of `runAttest` (shared contract v1.2, item K), so tests drive
 * the `gh` path in-process with a fake `gh`. `out` and `err` take text that
 * may hold several lines, without a final line ending. `readFile` and
 * `writeFile` throw on failure, as `fs` does.
 */
export type AttestIo = {
  env?: NodeJS.ProcessEnv;
  useRealFs?: boolean;
  atomicWriteDeps?: AtomicWriteDeps;
  runGh(args: string[]): ProcResult;
  runGit(args: string[], cwd: string): ProcResult;
  readFile(path: string): string;
  writeFile(path: string, data: string): void;
  writeFileAtomic?(path: string, data: string): void;
  cwd: string;
  out(line: string): void;
  err(line: string): void;
};

class UsageError extends Error {}
class InternalError extends Error {}

type Parsed = { positional: string[]; options: Map<string, string> };
type BotAllowList = { emails: string[]; mergeAppLogins: string[] };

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

/** The stdout of a finished run; throws InternalError unless it exited 0. */
function stdoutOf(r: ProcResult, what: string): string {
  if (r.status !== 0) {
    const detail = r.stderr.trim().split('\n')[0] ?? '';
    throw new InternalError(`${what} failed (exit ${r.status}): ${detail}`);
  }
  return r.stdout;
}

function git(io: AttestIo, args: string[]): string {
  return stdoutOf(io.runGit(args, io.cwd), `git ${args[0]}`);
}

function gh(io: AttestIo, args: string[]): string {
  return stdoutOf(io.runGh(args), `gh ${args.slice(0, 2).join(' ')}`);
}

function readJson(io: AttestIo, file: string, what: string): unknown {
  let text: string;
  try {
    text = io.readFile(file);
  } catch (e) {
    throw new InternalError(`cannot read ${what} ${file}: ${(e as Error).message}`);
  }
  try {
    return JSON.parse(text);
  } catch (e) {
    throw new InternalError(`${what} ${file} is not JSON: ${(e as Error).message}`);
  }
}

/** The allow-listed bot addresses and `"merge_app": true` logins of `--bots`, or `.github/bot-authors.json`. */
function readBots(io: AttestIo, file: string | undefined): BotAllowList {
  const p = file ?? path.join(git(io, ['rev-parse', '--show-toplevel']).trim(), '.github', 'bot-authors.json');
  const json = readJson(io, p, 'bot allow-list');
  const bots = typeof json === 'object' && json !== null ? (json as { bots?: unknown }).bots : undefined;
  if (!Array.isArray(bots)) throw new InternalError(`bot allow-list ${p} has no "bots" list`);
  const emails: string[] = [];
  const mergeAppLogins: string[] = [];
  for (const b of bots) {
    const obj = typeof b === 'object' && b !== null ? (b as Record<string, unknown>) : undefined;
    const email = obj?.author_email;
    if (typeof email !== 'string' || email === '') throw new InternalError(`bot allow-list ${p} has a bot without "author_email"`);
    emails.push(email);
    const mergeApp = obj?.merge_app;
    if (mergeApp !== undefined && typeof mergeApp !== 'boolean') {
      throw new InternalError(`bot allow-list ${p} has a bot with non-boolean "merge_app"`);
    }
    if (mergeApp === true) {
      const login = obj?.login;
      if (typeof login !== 'string' || login === '') {
        throw new InternalError(`bot allow-list ${p} has a "merge_app": true bot without "login"`);
      }
      mergeAppLogins.push(login);
    }
  }
  return { emails, mergeAppLogins };
}

/**
 * Parses one or more concatenated JSON arrays emitted by `gh api --paginate`
 * (without `--slurp`, GitHub CLI concatenates one JSON array per page: `[...][...]`).
 */
function parsePaginatedJsonArrays(text: string, what: string): unknown[] {
  const trimmed = text.trim();
  if (trimmed === '') throw new InternalError(`${what} printed empty output`);
  try {
    const direct: unknown = JSON.parse(trimmed);
    if (!Array.isArray(direct)) throw new InternalError(`${what} did not return a JSON array`);
    return direct;
  } catch (e) {
    if (e instanceof InternalError) throw e;
  }
  const items: unknown[] = [];
  let inString = false;
  let escaped = false;
  let depth = 0;
  let start = -1;
  for (let i = 0; i < trimmed.length; i++) {
    const ch = trimmed[i];
    if (inString) {
      if (escaped) escaped = false;
      else if (ch === '\\') escaped = true;
      else if (ch === '"') inString = false;
      continue;
    }
    if (ch === '"') {
      if (depth === 0) throw new InternalError(`${what} is not paginated JSON arrays`);
      inString = true;
      continue;
    }
    if (ch === '[') {
      if (depth === 0) start = i;
      depth++;
    } else if (ch === ']') {
      depth--;
      if (depth < 0) throw new InternalError(`${what} is not valid JSON`);
      if (depth === 0 && start !== -1) {
        let page: unknown;
        try {
          page = JSON.parse(trimmed.slice(start, i + 1));
        } catch (e) {
          throw new InternalError(`${what} is not valid JSON: ${(e as Error).message}`);
        }
        if (!Array.isArray(page)) throw new InternalError(`${what} did not return a JSON array`);
        items.push(...page);
        start = -1;
      }
    } else if (depth === 0 && !/\s/.test(ch)) {
      throw new InternalError(`${what} is not paginated JSON arrays`);
    }
  }
  if (depth !== 0 || inString) throw new InternalError(`${what} is truncated JSON`);
  return items;
}

/**
 * Queries paginated `commits/<sha>/pulls` for the merged pull request
 * (`merged_at != null`) whose `merge_commit_sha` equals `sha`, returning its
 * `user.login` (RFC-0007 REQ-HRN-102, D40ff-009).
 */
function findMergedPrAuthorLogin(io: AttestIo, sha: string): string | undefined {
  const endpoint = `repos/{owner}/{repo}/commits/${sha}/pulls`;
  const out = gh(io, ['api', '--paginate', endpoint]);
  const pulls = parsePaginatedJsonArrays(out, `gh api --paginate ${endpoint}`);
  const wantSha = sha.toLowerCase();
  for (const entry of pulls) {
    if (typeof entry !== 'object' || entry === null || Array.isArray(entry)) {
      throw new InternalError(`gh api --paginate ${endpoint} returned a non-object pull request entry`);
    }
    const pr = entry as Record<string, unknown>;
    if (typeof pr.merged_at !== 'string' || pr.merged_at === '') continue;
    if (typeof pr.merge_commit_sha !== 'string' || pr.merge_commit_sha.toLowerCase() !== wantSha) continue;
    const user = typeof pr.user === 'object' && pr.user !== null ? (pr.user as Record<string, unknown>) : undefined;
    if (typeof user?.login === 'string' && user.login !== '') return user.login;
  }
  return undefined;
}

function onePositional(p: Parsed, what: string): string {
  if (p.positional.length === 0) throw new UsageError(`missing ${what}`);
  if (p.positional.length > 1) throw new UsageError(`one ${what} only, got ${p.positional.length} arguments`);
  return p.positional[0];
}

/** Reads the pull request with `gh pr view` and checks with `gh api` that every commit was listed. */
function readFromGh(io: AttestIo, pr: string): PrView {
  const out = gh(io, ['pr', 'view', pr, '--json', 'number,title,headRefOid,commits']);
  let json: unknown;
  try {
    json = JSON.parse(out);
  } catch (e) {
    throw new InternalError(`gh pr view ${pr} printed no JSON: ${(e as Error).message}`);
  }
  const view = toPrView(json);
  const count = gh(io, ['api', `repos/{owner}/{repo}/pulls/${pr}`, '--jq', '.commits']).trim();
  if (!/^[0-9]+$/.test(count)) throw new InternalError(`gh api gave no commit count for #${pr}: ${JSON.stringify(count)}`);
  const mismatch = checkCommitCount(view.commits.length, Number(count));
  if (mismatch !== undefined) throw new InternalError(mismatch);
  return view;
}

function squashBody(args: string[], io: AttestIo): number {
  const p = parseArgs(args, ['--body-file', '--author', '--agent-email', '--pr-json', '--bots']);
  const pr = onePositional(p, '<pr>');
  if (!/^[1-9][0-9]*$/.test(pr)) throw new UsageError(`<pr> must be a pull request number, got ${JSON.stringify(pr)}`);
  const bodyFile = p.options.get('--body-file');
  if (bodyFile === undefined) throw new UsageError('squash-body needs --body-file <file>');

  const { emails: bots } = readBots(io, p.options.get('--bots'));
  const prJson = p.options.get('--pr-json');
  let view: PrView;
  try {
    view = prJson !== undefined ? toPrView(readJson(io, prJson, 'pull request JSON')) : readFromGh(io, pr);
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
      throw new UsageError(`pull request #${pr} has an agent commit: pass --author jose@nobul.tech (D7141-104, D40ff-004, D40ff-008) and re-run`);
    }
    const n = new Set(r.faults.map((f) => f.oid)).size;
    io.out(
      [
        ...r.faults.map((f) => `${f.oid.slice(0, 12)} ${f.reason}`),
        `${SELF}: ${n} commit${n === 1 ? '' : 's'} at fault in pull request #${pr}; no body file written (REQ-HRN-105)`,
        '',
        SQUASH_BODY_RECOVERY,
      ].join('\n'),
    );
    return 1;
  }
  try {
    io.writeFile(bodyFile, r.body);
  } catch (e) {
    throw new InternalError(`cannot write ${bodyFile}: ${(e as Error).message}`);
  }
  io.out(`subject: ${r.subject}\nauthor-email: ${r.authorEmail}\nhead: ${r.head}`);
  return 0;
}

function checkCommitCmd(args: string[], io: AttestIo): number {
  const p = parseArgs(args, ['--author-login', '--agent-email', '--bots']);
  const rev = onePositional(p, '<rev>');
  const { emails: bots, mergeAppLogins } = readBots(io, p.options.get('--bots'));
  // parseArgs already refused anything starting with '-'; --end-of-options
  // keeps git from reading the revision as an option all the same.
  const sha = git(io, ['rev-parse', '--verify', '--quiet', '--end-of-options', `${rev}^{commit}`]).trim();
  if (!/^[0-9a-f]{40}([0-9a-f]{24})?$/.test(sha)) throw new InternalError(`git rev-parse gave no object ID for ${JSON.stringify(rev)}`);
  const raw = git(io, ['cat-file', 'commit', sha]);
  const split = raw.indexOf('\n\n');
  const header = split === -1 ? raw : raw.slice(0, split);
  const message = split === -1 ? '' : raw.slice(split + 2);
  const author = /^author [^\n]*<([^<>\n]*)> -?\d+ [+-]\d{4}$/m.exec(header);
  if (author === null) throw new InternalError(`commit ${sha} has no author line`);

  const opts = {
    agentEmail: p.options.get('--agent-email') ?? DEFAULT_AGENT_EMAIL,
    bots,
    authorLogin: p.options.get('--author-login'),
    mergeAppLogins,
  };
  const facts = { authorEmail: author[1], message };
  let resolvedLogin: string | undefined;
  if (needsLogin(facts, opts)) {
    // The login GitHub resolves the commit's author to (D7141-104); empty
    // (or null) when GitHub links the address to no account.
    resolvedLogin = gh(io, ['api', `repos/{owner}/{repo}/commits/${sha}`, '--jq', '.author.login']).trim();
    if (resolvedLogin === '' || resolvedLogin === 'null') {
      throw new InternalError(`GitHub resolves the author of commit ${sha.slice(0, 12)} to no login`);
    }
  }
  let mergedPrAuthorLogin: string | undefined;
  if (needsMergeAppPr({ ...facts, resolvedLogin }, opts)) {
    mergedPrAuthorLogin = findMergedPrAuthorLogin(io, sha);
  }
  const r = checkCommit({ ...facts, resolvedLogin, mergedPrAuthorLogin }, opts);
  if (!r.ok) {
    const n = r.findings.length;
    io.out(
      [
        ...r.findings.map((f) => `${sha.slice(0, 12)} ${f}`),
        `${SELF}: commit ${sha.slice(0, 12)} breaks ${n} rule${n === 1 ? '' : 's'} (REQ-HRN-102)`,
        '',
        CHECK_COMMIT_RECOVERY,
      ].join('\n'),
    );
  }
  return r.ok ? 0 : 1;
}

/** The whole `attest` command over `io`; returns the exit code. */
export function runAttest(argv: string[], io: AttestIo): number {
  try {
    const [command, ...rest] = argv;
    if (command === '--help' || command === '-h' || rest.includes('--help')) {
      io.out(USAGE);
      return 0;
    }
    if (command === 'squash-body') return squashBody(rest, io);
    if (command === 'check-commit') return checkCommitCmd(rest, io);
    if (command === 'commit-msg') return runCommitMsg(rest, io);
    if (command === 'agy-trailers') {
      if (rest.length) throw new UsageError('run agy-trailers without arguments');
      const env = io.env ?? {};
      if (!isAntigravityEnv(env)) {
        io.err(
          `${SELF}: ANTIGRAVITY_AGENT is not set to 1; run inside an Antigravity session or set ANTIGRAVITY_AGENT=1 and re-run npm run attest -- agy-trailers (REQ-HRN-103, D40ff-008).`,
        );
        return 2;
      }
      const commonDirRun = io.runGit(['rev-parse', '--git-common-dir'], io.cwd);
      const gitCommonDir = commonDirRun.status === 0 && commonDirRun.stdout.trim() !== '' ? path.resolve(io.cwd, commonDirRun.stdout.trim()) : undefined;
      const result = formatAgyTrailers({
        env,
        gitCommonDir,
        ...(io.useRealFs === true ? {} : { readFile: (p) => io.readFile(p) }),
      });
      if ('warnings' in result && result.warnings !== undefined) {
        for (const w of result.warnings) io.err(w);
      }
      if (!result.ok) {
        io.err(`${SELF}: ${result.error}`);
        return 2;
      }
      if (!result.detected) {
        io.err(
          `${SELF}: ANTIGRAVITY_AGENT is not set to 1; run inside an Antigravity session or set ANTIGRAVITY_AGENT=1 and re-run npm run attest -- agy-trailers (REQ-HRN-103, D40ff-008).`,
        );
        return 2;
      }
      io.out(result.trailers.join('\n'));
      return 0;
    }
    if (command === 'codex-trailers') {
      if (rest.length) throw new UsageError('run codex-trailers without arguments');
      const result = formatCodexTrailers(io.env ?? {});
      if (!result.ok) {
        io.err(`${SELF}: ${result.error}`);
        return 2;
      }
      if (result.warning) io.err(`${SELF}: ${result.warning}`);
      io.out(result.block);
      return 0;
    }
    throw new UsageError(command === undefined ? 'missing command' : `unknown command ${JSON.stringify(command)}`);
  } catch (e) {
    if (e instanceof UsageError) {
      io.err(`${SELF}: ${e.message}\n\n${USAGE}`);
      return 2;
    }
    io.err(`${SELF}: internal error: ${(e as Error).message}\n${INTERNAL_ERROR_RECOVERY}`);
    return 3;
  }
}

/** Runs a command with an argument array, never a shell; a spawn failure is a failed run. */
function spawnRun(cmd: string, args: string[], cwd: string): ProcResult {
  const r = spawnSync(cmd, args, { cwd, encoding: 'utf8', maxBuffer: 256 * 1024 * 1024 });
  if (r.error !== undefined) return { status: 127, stdout: '', stderr: `cannot run ${cmd}: ${r.error.message}` };
  if (r.status === null) return { status: 1, stdout: r.stdout ?? '', stderr: `${cmd} ended by signal ${r.signal ?? 'unknown'}` };
  return { status: r.status, stdout: r.stdout ?? '', stderr: r.stderr ?? '' };
}

/** The real I/O: `gh` and `git` spawned in the working directory, files through `fs`. */
export function processIo(cwd: string): AttestIo {
  return {
    env: process.env,
    useRealFs: true,
    runGh: (args) => spawnRun('gh', args, cwd),
    runGit: (args, dir) => spawnRun('git', args, dir),
    readFile: (p) => fs.readFileSync(p, 'utf8'),
    writeFile: (p, data) => {
      fs.writeFileSync(p, data);
    },
    writeFileAtomic: (p, data) => {
      atomicWriteFile(p, data);
    },
    cwd,
    out: (line) => {
      process.stdout.write(`${line}\n`);
    },
    err: (line) => {
      process.stderr.write(`${line}\n`);
    },
  };
}

if (import.meta.main === undefined) {
  // A Node that strips types but predates import.meta.main would otherwise exit 0 unchecked.
  process.stderr.write(`${SELF}: needs Node 24.2 or later (import.meta.main)\n`);
  process.exitCode = 3;
} else if (import.meta.main) {
  process.exitCode = runAttest(process.argv.slice(2), processIo(process.cwd()));
}
