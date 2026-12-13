// Unit tests for @viewsesh/build-info (RFC-0008 REQ-BLD-024, 025, 027, 028, 120).

import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { after, test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { collectBuildInfo, formatBuildInfoJson, formatBuildInfoTs, resolveSignedBuild } from '../src/build-info.ts';

const CLI = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', 'src', 'build-info.ts');
const COMMIT_DATE = '2026-12-13T01:02:03Z';
const DEFAULT_AUTHOR = { name: 'Build Test', email: 'info@nobul.tech' };
const TEMP_DIRS: string[] = [];

after(() => {
  for (const dir of TEMP_DIRS) fs.rmSync(dir, { recursive: true, force: true, maxRetries: 5 });
});

function cleanGitEnv(extra: Record<string, string> = {}): NodeJS.ProcessEnv {
  const env: NodeJS.ProcessEnv = {};
  for (const [k, v] of Object.entries(process.env)) {
    if (!k.startsWith('GIT_') && k !== 'NODE_TEST_CONTEXT') env[k] = v;
  }
  return { ...env, ...extra };
}

function git(cwd: string, args: string[], extraEnv: Record<string, string> = {}): string {
  const r = spawnSync('git', ['-c', 'commit.gpgsign=false', '-c', 'tag.gpgsign=false', '-c', 'core.autocrlf=false', ...args], {
    cwd,
    env: cleanGitEnv(extraEnv),
    encoding: 'utf8',
  });
  if (r.error !== undefined || r.status !== 0) throw new Error(`git ${args.join(' ')} failed: ${r.error?.message ?? (r.stderr ?? '').trim()}`);
  return r.stdout.trim();
}

function commitAll(dir: string, message: string, author = DEFAULT_AUTHOR): string {
  git(dir, ['add', '.']);
  git(dir, ['commit', '-m', message], {
    GIT_AUTHOR_NAME: author.name,
    GIT_AUTHOR_EMAIL: author.email,
    GIT_COMMITTER_NAME: author.name,
    GIT_COMMITTER_EMAIL: author.email,
    GIT_AUTHOR_DATE: COMMIT_DATE,
    GIT_COMMITTER_DATE: COMMIT_DATE,
  });
  return git(dir, ['rev-parse', 'HEAD']);
}

function makeTempRepo(prefix: string, version: string, files: Record<string, string> = {}, author = DEFAULT_AUTHOR): { dir: string; headSha: string } {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), prefix));
  TEMP_DIRS.push(dir);
  git(dir, ['init']);
  fs.writeFileSync(path.join(dir, 'package.json'), JSON.stringify({ name: '@viewsesh/fixture', version }, null, 2) + '\n', 'utf8');
  for (const [rel, content] of Object.entries(files)) {
    const abs = path.join(dir, ...rel.split('/'));
    fs.mkdirSync(path.dirname(abs), { recursive: true });
    fs.writeFileSync(abs, content, 'utf8');
  }
  return { dir, headSha: commitAll(dir, 'chore: initial fixture commit', author) };
}

function runCli(args: string[]): { status: number | null; stdout: string; stderr: string } {
  const r = spawnSync(process.execPath, [CLI, ...args], { env: cleanGitEnv(), encoding: 'utf8' });
  return { status: r.status, stdout: r.stdout ?? '', stderr: r.stderr ?? '' };
}

test('REQ-BLD-024: emits deterministic RFC-0008 build identity fields with signedBuild beside BUILD_INFO', () => {
  const { dir, headSha } = makeTempRepo('viewsesh-bld024-', '1.2.3', {
    '.github/release-config.json': JSON.stringify({ macosSigned: false, macosTeamId: 'TEAM000001' }) + '\n',
  });
  const info = collectBuildInfo({ root: dir, flavour: 'dev' });
  assert.deepEqual(info, {
    version: '1.2.3',
    build_hash: headSha,
    build_date: COMMIT_DATE,
    flavour: 'dev',
  });
  assert.deepEqual(Object.keys(info).sort(), ['build_date', 'build_hash', 'flavour', 'version']);

  const json = formatBuildInfoJson(info);
  assert.equal(json.endsWith('\n'), true);
  assert.deepEqual(JSON.parse(json), info);

  const ts = formatBuildInfoTs(info, resolveSignedBuild({ root: dir, flavour: 'dev' }));
  assert.match(ts, /export const BUILD_INFO = \{[\s\S]*"build_hash"[\s\S]*"build_date"[\s\S]*\} as const;/);
  assert.match(ts, /export const signedBuild: boolean = false;/);
  assert.equal(ts.includes('BUILD_INFO.signedBuild'), false);
  assert.equal(ts.includes('nodeVersion'), false);

  const outFile = path.join(dir, 'out', 'build-info.ts');
  const cliTs = runCli(['--root', dir, '--flavour', 'dev', '--format', 'ts', '--out', outFile]);
  assert.equal(cliTs.status, 0);
  assert.equal(fs.existsSync(outFile), true);
  assert.equal(fs.readFileSync(outFile, 'utf8'), ts);

  const cliHelp = runCli(['--help']);
  assert.equal(cliHelp.status, 0);
  assert.match(cliHelp.stdout, /--flavour/);
});

test('REQ-BLD-025: build-identity output holds no host name, user name, or file path', () => {
  const { dir, headSha } = makeTempRepo('viewsesh-bld025-pathprobe-', '2.3.4', {}, { name: 'Private Committer', email: 'private-user@secret-host.example' });
  const info = collectBuildInfo({ root: dir, flavour: 'dev' });
  assert.equal(info.version, '2.3.4');
  assert.equal(info.build_hash, headSha);

  const allowed = new Set<string>([info.version, info.flavour]);
  const forbidden = [dir, dir.replaceAll('\\', '/'), path.basename(dir), os.tmpdir(), 'Private Committer', 'private-user@secret-host.example'];
  const host = os.hostname();
  if (host.length > 0 && !allowed.has(host)) forbidden.push(host);
  const user = os.userInfo().username;
  if (user.length > 0 && !allowed.has(user)) forbidden.push(user);

  for (const text of [formatBuildInfoJson(info), formatBuildInfoTs(info, false)]) {
    for (const token of forbidden) assert.equal(text.includes(token), false, `build metadata must not contain ${JSON.stringify(token)}`);
  }
});

test('REQ-BLD-027: two builds of one commit and flavour from a clean tree emit identical BUILD_INFO across runs and signing state', () => {
  const { dir, headSha } = makeTempRepo('viewsesh-bld027-', '0.1.0', {
    '.github/release-config.json': JSON.stringify({ macosSigned: false, macosTeamId: 'TEAM123456' }) + '\n',
  });
  const firstInfo = collectBuildInfo({ root: dir, flavour: 'release' });
  const secondInfo = collectBuildInfo({ root: dir, flavour: 'release' });
  assert.equal(firstInfo.version, '0.1.0');
  assert.equal(firstInfo.build_hash, headSha);
  assert.equal(formatBuildInfoJson(firstInfo), formatBuildInfoJson(secondInfo));
  assert.equal(formatBuildInfoTs(firstInfo, false), formatBuildInfoTs(secondInfo, false));

  const cli1 = runCli(['--root', dir, '--flavour', 'release', '--format', 'json']);
  const cli2 = runCli(['--root', dir, '--flavour', 'release', '--format', 'json']);
  assert.equal(cli1.status, 0);
  assert.equal(cli2.status, 0);
  assert.equal(cli1.stdout, cli2.stdout);

  // Changing signedBuild keeps BUILD_INFO identical because signedBuild sits beside it.
  const unsignedTs = formatBuildInfoTs(firstInfo, false);
  const signedTs = formatBuildInfoTs(firstInfo, true);
  assert.equal(unsignedTs.split('export const signedBuild')[0], signedTs.split('export const signedBuild')[0]);
});

test('REQ-BLD-028: release build fails on modified tracked or unignored untracked files while dev and test succeed as dirty', () => {
  const { dir, headSha } = makeTempRepo('viewsesh-bld028-', '0.2.0', { '.gitignore': 'ignored.tmp\n', 'tracked.txt': 'clean\n' });
  fs.writeFileSync(path.join(dir, 'ignored.tmp'), 'ignored\n', 'utf8');
  const cleanWithIgnored = collectBuildInfo({ root: dir, flavour: 'release' });
  assert.equal(cleanWithIgnored.build_hash, headSha);

  fs.writeFileSync(path.join(dir, 'tracked.txt'), 'modified\n', 'utf8');
  assert.throws(() => collectBuildInfo({ root: dir, flavour: 'release' }), /dirty|uncommitted|clean/i);
  const modCli = runCli(['--root', dir, '--flavour', 'release']);
  assert.equal(modCli.status, 1);
  assert.match(modCli.stderr, /commit|stash|clean/i);
  assert.equal(collectBuildInfo({ root: dir, flavour: 'dev' }).build_hash, `${headSha}-dirty`);
  assert.equal(collectBuildInfo({ root: dir, flavour: 'test' }).build_hash, `${headSha}-dirty`);

  fs.writeFileSync(path.join(dir, 'tracked.txt'), 'clean\n', 'utf8');
  fs.writeFileSync(path.join(dir, 'untracked.txt'), 'new file\n', 'utf8');
  assert.throws(() => collectBuildInfo({ root: dir, flavour: 'release' }), /dirty|untracked|clean/i);
  const untCli = runCli(['--root', dir, '--flavour', 'release']);
  assert.equal(untCli.status, 1);
  assert.match(untCli.stderr, /commit|remove|ignore|clean/i);
  assert.equal(collectBuildInfo({ root: dir, flavour: 'dev' }).build_hash, `${headSha}-dirty`);
});

test('REQ-BLD-120: signedBuild sits beside BUILD_INFO and is true only in release flavour when .github/release-config.json sets macosSigned true', () => {
  const { dir } = makeTempRepo('viewsesh-bld120-', '0.3.0', {
    '.github/release-config.json': JSON.stringify({ macosSigned: true, macosTeamId: 'TEAM123456' }) + '\n',
  });
  assert.equal(resolveSignedBuild({ root: dir, flavour: 'release' }), true);
  assert.equal(resolveSignedBuild({ root: dir, flavour: 'dev' }), false);
  assert.equal(resolveSignedBuild({ root: dir, flavour: 'test' }), false);
  const relTs = runCli(['--root', dir, '--flavour', 'release', '--format', 'ts']);
  assert.equal(relTs.status, 0);
  assert.match(relTs.stdout, /export const signedBuild: boolean = true;/);

  fs.writeFileSync(path.join(dir, '.github', 'release-config.json'), JSON.stringify({ macosSigned: false, macosTeamId: 'TEAM123456' }) + '\n', 'utf8');
  commitAll(dir, 'chore: disable macos signing');
  assert.equal(resolveSignedBuild({ root: dir, flavour: 'release' }), false);
  assert.equal(resolveSignedBuild({ root: dir, flavour: 'dev' }), false);
  assert.equal(resolveSignedBuild({ root: dir, flavour: 'test' }), false);
});
