// Tests for the corpus guard's git modes (RFC-0005 REQ-HRN-017 and
// REQ-HRN-040): --staged, --range, --pre-push and --tree, run as a child
// process against throwaway repositories in the OS temp directory.
//
// The guard scans this file too, so identities and harness envelope keys are
// assembled at run time and never appear literally.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { cleanGitEnv } from '../src/agy-hook.ts';

const GUARD = fileURLToPath(new URL('../src/corpus-guard.ts', import.meta.url));
const ZERO = '0'.repeat(40);
const AT = '@';
const corpEmail = 'bob.jones' + AT + 'corp-mail.io';

function ccLine(extra: Record<string, unknown> = {}): string {
  return JSON.stringify({
    parentUuid: null,
    isSidechain: false,
    cwd: '/synthetic/project',
    sessionId: 's-1',
    gitBranch: 'main',
    type: 'user',
    uuid: 'u-1',
    ...extra,
  });
}

function createHashHex(s: string): string {
  return createHash('sha256').update(s).digest('hex');
}

function git(cwd: string, ...args: string[]): string {
  const r = spawnSync('git', ['-c', 'user.name=fixture-user', '-c', 'user.email=fixture-user@example.com', '-c', 'commit.gpgsign=false', ...args], {
    cwd,
    env: cleanGitEnv(),
    encoding: 'utf8',
  });
  assert.equal(r.status, 0, `git ${args.join(' ')}: ${r.stderr}`);
  return r.stdout.trim();
}

function repo(): string {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'viewsesh-guard-git-'));
  git(dir, 'init', '-q', '-b', 'main');
  return dir;
}

function write(dir: string, rel: string, content: string): void {
  const p = path.join(dir, rel);
  fs.mkdirSync(path.dirname(p), { recursive: true });
  fs.writeFileSync(p, content);
}

function commit(dir: string, message: string): string {
  git(dir, 'add', '-A', '-f');
  git(dir, 'commit', '-q', '--allow-empty', '-m', message);
  return git(dir, 'rev-parse', 'HEAD');
}

interface Run {
  status: number | null;
  out: string;
}

function guard(cwd: string, args: string[], input = ''): Run {
  const env = cleanGitEnv();
  delete env.VIEWSESH_CORPUS;
  const r = spawnSync(process.execPath, [GUARD, ...args], { cwd, input, encoding: 'utf8', env });
  return { status: r.status, out: (r.stdout ?? '') + (r.stderr ?? '') };
}

test('REQ-HRN-017 --staged rejects a staged transcript outside fixtures/synthetic/', () => {
  const dir = repo();
  write(dir, 'README.md', '# x\n');
  commit(dir, 'base');
  write(dir, 'logs/session.jsonl', ccLine() + '\n');
  git(dir, 'add', '-f', 'logs/session.jsonl');
  const r = guard(dir, ['--staged']);
  assert.equal(r.status, 1, r.out);
  assert.match(r.out, /logs\/session\.jsonl/);
  assert.match(r.out, /G1/);
  assert.match(r.out, /G4/);
});

test('REQ-HRN-017 --staged works before the first commit and accepts a clean index', () => {
  const dir = repo();
  write(dir, 'docs/a.md', '# A\n');
  git(dir, 'add', 'docs/a.md');
  assert.equal(guard(dir, ['--staged']).status, 0);
  write(dir, 'docs/b.md', ccLine() + '\n');
  git(dir, 'add', 'docs/b.md');
  assert.equal(guard(dir, ['--staged']).status, 1);
});

test('REQ-HRN-017 --staged scans the staged bytes, not the working tree', () => {
  const dir = repo();
  write(dir, 'README.md', '# x\n');
  commit(dir, 'base');
  write(dir, 'docs/a.md', ccLine() + '\n');
  git(dir, 'add', 'docs/a.md');
  write(dir, 'docs/a.md', '# clean now\n');
  assert.equal(guard(dir, ['--staged']).status, 1);
});

test('REQ-HRN-017 --range rejects a leak added and removed inside the range', () => {
  const dir = repo();
  write(dir, 'README.md', '# x\n');
  const base = commit(dir, 'base');
  write(dir, 'docs/leak.md', `contact ${corpEmail}\n`);
  const leak = commit(dir, 'leak');
  fs.rmSync(path.join(dir, 'docs/leak.md'));
  const head = commit(dir, 'remove');
  const r = guard(dir, ['--range', `${base}..${head}`]);
  assert.equal(r.status, 1, r.out);
  assert.match(r.out, /G5/);
  assert.ok(r.out.includes(leak.slice(0, 12)), 'names the commit');
  assert.ok(!r.out.includes(corpEmail), 'never prints the match');
  assert.equal(guard(dir, ['--tree']).status, 0);
});

test('REQ-HRN-017 --pre-push scans every commit being pushed', () => {
  const dir = repo();
  write(dir, 'README.md', '# x\n');
  commit(dir, 'base');
  write(dir, 'docs/a.md', ccLine() + '\n');
  const leak = commit(dir, 'leak');
  fs.rmSync(path.join(dir, 'docs/a.md'));
  const head = commit(dir, 'remove');

  const newBranch = `refs/heads/main ${head} refs/heads/main ${ZERO}\n`;
  assert.equal(guard(dir, ['--pre-push', 'origin'], newBranch).status, 1, 'a new branch scans all unpushed history');

  const update = `refs/heads/main ${head} refs/heads/main ${leak}\n`;
  assert.equal(guard(dir, ['--pre-push', 'origin'], update).status, 0, 'only commits after the remote head');

  const deletion = `(delete) ${ZERO} refs/heads/old ${leak}\n`;
  assert.equal(guard(dir, ['--pre-push', 'origin'], deletion).status, 0, 'a deletion pushes no content');
});

test('REQ-HRN-040 --tree scans a named revision without checking it out', () => {
  const dir = repo();
  write(dir, 'docs/a.md', ccLine() + '\n');
  const bad = commit(dir, 'bad');
  write(dir, 'docs/a.md', '# fixed\n');
  commit(dir, 'fix');
  assert.equal(guard(dir, ['--tree']).status, 0);
  assert.equal(guard(dir, ['--tree', '--ref', bad]).status, 1);
});

test('REQ-HRN-040 --counts prints one line per rule and file', () => {
  const dir = repo();
  write(dir, 'docs/a.md', `${corpEmail}\n${corpEmail}\n`);
  commit(dir, 'two');
  const r = guard(dir, ['--tree', '--counts']);
  assert.equal(r.status, 1);
  assert.match(r.out, /^G5\s+2\s+docs\/a\.md$/m);
  assert.ok(!r.out.includes(corpEmail));
});

test('REQ-HRN-040 usage errors exit 2', () => {
  const dir = repo();
  assert.equal(guard(dir, []).status, 2);
  assert.equal(guard(dir, ['--bogus']).status, 2);
  assert.equal(guard(dir, ['--range', 'main']).status, 2);
  assert.equal(guard(dir, ['--help']).status, 0);
});

test('REQ-HRN-012 the git modes fail closed when the guard cannot run', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'viewsesh-guard-norepo-'));
  const r = guard(dir, ['--tree']);
  assert.equal(r.status, 3, 'an internal error exits 3, never 0 or 1');
});

test('REQ-HRN-012 --pre-push fails closed on a line that is not git pre-push input', () => {
  const dir = repo();
  write(dir, 'README.md', '# x\n');
  commit(dir, 'base');
  const short = git(dir, 'rev-parse', '--short', 'HEAD');
  assert.equal(guard(dir, ['--pre-push', 'origin'], `refs/heads/main ${short} refs/heads/main ${ZERO}\n`).status, 3);
});

test('REQ-HRN-040 --pre-push accepts a URL where git passes no remote name', () => {
  const dir = repo();
  write(dir, 'docs/a.md', ccLine() + '\n');
  const head = commit(dir, 'leak');
  const url = 'https://example.com/r.git';
  assert.equal(guard(dir, ['--pre-push', url, url], `refs/heads/main ${head} refs/heads/main ${ZERO}\n`).status, 1);
});

test('REQ-HRN-017 a file name that is not UTF-8 is still scanned in every commit mode', () => {
  const dir = repo();
  write(dir, 'README.md', '# x\n');
  const base = commit(dir, 'base');
  const blob = spawnSync('git', ['hash-object', '-w', '--stdin'], { cwd: dir, env: cleanGitEnv(), input: ccLine() + '\n', encoding: 'utf8' }).stdout.trim();
  const name = Buffer.concat([Buffer.from('docs/leak-'), Buffer.from([0xe9]), Buffer.from('.jsonl')]);
  const entry = Buffer.concat([Buffer.from(`100644 ${blob}\t`), name, Buffer.from('\n')]);
  const r = spawnSync('git', ['update-index', '--index-info'], { cwd: dir, env: cleanGitEnv(), input: entry });
  assert.equal(r.status, 0, String(r.stderr));
  git(dir, 'commit', '-q', '-m', 'leak');
  const head = git(dir, 'rev-parse', 'HEAD');
  assert.equal(guard(dir, ['--range', `${base}..${head}`]).status, 1, '--range');
  assert.equal(guard(dir, ['--pre-push', 'origin'], `refs/heads/main ${head} refs/heads/main ${base}\n`).status, 1, '--pre-push');
  assert.equal(guard(dir, ['--tree']).status, 1, '--tree');
});

test('REQ-HRN-040 --range takes refs with dots and refuses option-like refs', () => {
  const dir = repo();
  write(dir, 'README.md', '# x\n');
  commit(dir, 'base');
  git(dir, 'tag', 'v1.0');
  write(dir, 'docs/a.md', `${corpEmail}\n`);
  commit(dir, 'leak');
  assert.equal(guard(dir, ['--range', 'v1.0..HEAD']).status, 1);
  const injected = path.join(dir, 'injected');
  assert.equal(guard(dir, ['--range', `--output=${injected}..HEAD`]).status, 2);
  assert.ok(!fs.existsSync(`${injected}..HEAD`), 'no option reached git');
});

test('REQ-HRN-030 --staged runs G2 when a fixture deletion is staged', () => {
  const dir = repo();
  const line = ccLine({ cwd: '/synthetic/viewsesh-fixture/p' }) + '\n';
  write(dir, 'fixtures/synthetic/cc/a.jsonl', line);
  const manifest = {
    version: 1,
    files: [{ path: 'fixtures/synthetic/cc/a.jsonl', sha256: createHashHex(line), generator: 'g.ts', synthetic: true }],
  };
  write(dir, 'fixtures/synthetic/MANIFEST.json', JSON.stringify(manifest));
  commit(dir, 'fixture');
  assert.equal(guard(dir, ['--tree']).status, 0);
  git(dir, 'rm', '-q', 'fixtures/synthetic/cc/a.jsonl');
  const r = guard(dir, ['--staged']);
  assert.equal(r.status, 1, r.out);
  assert.match(r.out, /G2/);
});

test('REQ-HRN-038 a bad .guard-allow entry is reported once per range, not once per commit', () => {
  const dir = repo();
  write(dir, 'README.md', '# x\n');
  const base = commit(dir, 'base');
  write(dir, '.guard-allow', 'G5 ** nobody\n');
  commit(dir, 'bad allow');
  write(dir, 'docs/a.md', '# a\n');
  commit(dir, 'a');
  write(dir, 'docs/b.md', '# b\n');
  const head = commit(dir, 'b');
  const r = guard(dir, ['--range', `${base}..${head}`, '--counts']);
  assert.equal(r.status, 1);
  assert.match(r.out, /^ALLOW\s+1\s+\.guard-allow$/m);
});

test('REQ-HRN-035 the local denylist is read from .viewsesh-guard.local at the repository root', () => {
  const dir = repo();
  write(dir, 'docs/a.md', 'Notes on the Contoso matter.\n');
  commit(dir, 'notes');
  assert.equal(guard(dir, ['--tree']).status, 0);
  write(dir, '.viewsesh-guard.local', '# local only\ncontoso\n');
  const r = guard(dir, ['--tree']);
  assert.equal(r.status, 1);
  assert.match(r.out, /G7/);
  assert.ok(!/contoso/i.test(r.out), 'never prints the term');
});
