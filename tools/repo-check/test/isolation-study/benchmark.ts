// Synthetic #300/#301 research only.
// Pair = two clean observations and equality comparison. No fixture setup,
// warm-up, validation, logging, cleanup, or watcher wait in the timed region.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { existsSync, lstatSync, mkdirSync, mkdtempSync, realpathSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, relative } from 'node:path';
import { snapshot } from './compare.ts';

const methods = ['porcelain', 'entries', 'metadata', 'contents'] as const;

// Windows may spell the temporary directory differently in Git and Node.
// Reject links before canonicalizing, then check both path and directory identity.
export function assertPrivateGitDirectory(root: string, actual: string) {
  const expected = join(root, '.git');
  try {
    const local = lstatSync(expected, { bigint: true });
    const reported = lstatSync(actual, { bigint: true });
    if (
      local.isDirectory() &&
      reported.isDirectory() &&
      relative(realpathSync.native(expected), realpathSync.native(actual)) === '' &&
      local.dev === reported.dev &&
      local.ino === reported.ino
    )
      return;
  } catch {
    // Do not expose absolute fixture paths from filesystem errors.
  }
  throw new Error(
    'Invalid fixture Git directory .git. Expected a private directory matching Git’s reported path. Regenerate the fixture in a fresh temporary directory.',
  );
}

function measure(base: string, files: number, bytesPerFile: number) {
  const root = mkdtempSync(join(base, 'repo-'));
  const home = join(base, 'home');
  // Pass only the required OS variables and fresh paths to the Git children.
  const env = {
    PATH: process.env.PATH,
    SystemRoot: process.env.SystemRoot,
    ComSpec: process.env.ComSpec,
    HOME: home,
    USERPROFILE: home,
    APPDATA: join(home, 'AppData', 'Roaming'),
    LOCALAPPDATA: join(home, 'AppData', 'Local'),
    TEMP: base,
    TMP: base,
    TMPDIR: base,
    GIT_CONFIG_NOSYSTEM: '1',
    GIT_ATTR_NOSYSTEM: '1',
    GIT_CONFIG_GLOBAL: join(home, 'empty-config'),
    GIT_CEILING_DIRECTORIES: base,
  };
  const git = (...args: string[]) =>
    execFileSync(
      'git',
      [
        '--no-optional-locks',
        '-c',
        'core.hooksPath=' + join(home, 'disabled'),
        '-c',
        'core.autocrlf=false',
        '-c',
        'user.name=Fixture',
        '-c',
        'user.email=fixture@example.invalid',
        ...args,
      ],
      { cwd: root, env, timeout: 30_000, encoding: 'utf8' },
    );
  git('init', '-q', '--template=', '-b', 'main');
  assertPrivateGitDirectory(root, git('rev-parse', '--absolute-git-dir').trim());
  const payload = Buffer.alloc(bytesPerFile, 65);
  const paths = new Set<string>();
  for (let i = 0; i < files; ++i) {
    const folder = join(i % 2 ? '.git' : '', 'sample', String(Math.floor(i / 128)));
    if (i % 128 < 2) mkdirSync(join(root, folder), { recursive: true });
    const path = join(folder, String(i));
    paths.add(path);
    writeFileSync(join(root, path), payload, { flag: 'wx' });
  }
  git('add', 'sample');
  git('commit', '-q', '-m', 'synthetic');
  assert.equal(git('ls-files', '-z').split('\0').length - 1, files / 2);

  const input = { root, git };
  const reference = Object.fromEntries(methods.map((method) => [method, snapshot(method, input)]));
  assert.ok(reference.porcelain === '');
  const rows: string[][] = JSON.parse(reference.entries);
  const seen = rows.filter(([path, kind]) => kind === 'file' && paths.has(path));
  assert.equal(seen.length, files);
  for (const method of ['metadata', 'contents']) {
    const detailed: string[][] = JSON.parse(reference[method]);
    assert.equal(detailed.length, rows.length);
    assert.ok(
      detailed.every(
        ([path, kind, value], i) =>
          path === rows[i][0] && kind === rows[i][1] && (!paths.has(path) || (method === 'metadata' ? Number(value) === bytesPerFile : value.length === 64)),
      ),
    );
  }

  const pairsMs: Record<string, number[]> = Object.fromEntries(methods.map((m) => [m, []]));
  for (let round = 0; round < 9; ++round) {
    for (let i = 0; i < methods.length; ++i) {
      const method = methods[(round + i) % methods.length];
      const start = performance.now();
      const before = snapshot(method, input);
      const equal = before === snapshot(method, input);
      const elapsed = performance.now() - start;
      assert.ok(equal && before === reference[method], 'Unexpected fixture drift');
      pairsMs[method].push(elapsed);
    }
  }
  const unchanged = methods.every((m) => snapshot(m, input) === reference[m]);
  return { files, bytesPerFile, verifiedRows: rows.length, unchanged, pairsMs };
}

export function run() {
  const temp = realpathSync.native(tmpdir());
  for (let dir = temp; ; dir = dirname(dir)) {
    assert(!existsSync(join(dir, '.git')), 'Temporary directory inside a checkout');
    if (dirname(dir) === dir) break;
  }
  const base = mkdtempSync(join(temp, 'pair-bench-'));
  const home = join(base, 'home');
  try {
    mkdirSync(home);
    return [measure(base, 128, 4096), measure(base, 4096, 16384)];
  } finally {
    rmSync(base, { recursive: true, force: true, maxRetries: 3 });
  }
}
