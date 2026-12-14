// One disposable repository per operation. The parent supplies a fresh directory and home.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  realpathSync,
  renameSync,
  rmdirSync,
  statSync,
  unlinkSync,
  utimesSync,
  writeFileSync,
} from 'node:fs';
import { dirname, join, relative } from 'node:path';
import { assertPrivateGitDirectory } from './benchmark.ts';

type Receipt = { actor: 'test' | 'other'; path: string };
type Input = { root: string; git: (...args: string[]) => string; act: () => Promise<Receipt[]> };
type Result = {
  porcelain: boolean;
  entries: boolean;
  metadata: boolean;
  contents: boolean;
  watcher: boolean | null;
  attributed: boolean;
};
type Observe = (input: Input) => Promise<Result>;
const clean: Observe = async ({ act }) => {
  await act();
  return { porcelain: false, entries: false, metadata: false, contents: false, watcher: false, attributed: false };
};

const base = realpathSync.native(process.cwd());
const home = join(base, 'home');
assert.equal(relative(realpathSync.native(process.env.HOME ?? ''), realpathSync.native(home)), '');
for (let dir = base; ; dir = dirname(dir)) {
  assert(!existsSync(join(dir, '.git')), 'The driver requires a disposable working directory');
  if (dirname(dir) === dir) break;
}
assert(!Object.keys(process.env).some((key) => /^git_/i.test(key)));
const env = {
  ...process.env,
  GIT_CONFIG_NOSYSTEM: '1',
  GIT_CONFIG_GLOBAL: join(home, 'empty-config'),
  GIT_ATTR_NOSYSTEM: '1',
  GIT_CEILING_DIRECTORIES: base,
};
const candidate = new URL('./compare.ts', import.meta.url);
const observe: Observe = existsSync(candidate) ? (await import(candidate.href)).observe : clean;
assert.equal(typeof observe, 'function');
const admin = '.git/description';
const session = '.git/agent-attestation/3cbefaae-a342-46da-899a-a9cb5b38ec64.json';
const empty = '.git/empty';
const fixed = 1_600_000_000;
const format = process.argv[2];
assert.ok(format === 'sha1' || format === 'sha256');

function setup() {
  const root = mkdtempSync(join(base, 'repo-'));
  const file = (path: string) => join(root, path);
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
  git('init', '-q', '--template=', '--object-format=' + format, '-b', 'main');
  assertPrivateGitDirectory(root, git('rev-parse', '--absolute-git-dir').trim());
  assert.equal(git('rev-parse', '--show-object-format').trim(), format);
  writeFileSync(file('tracked'), 'base');
  writeFileSync(file('second'), 'next');
  git('add', 'tracked', 'second');
  git('commit', '-q', '-m', 'synthetic fixture');
  writeFileSync(file('tracked'), 'staged');
  git('add', 'tracked');
  writeFileSync(file('tracked'), 'dirty');
  assert.equal(git('status', '--porcelain=v1', '-z'), 'MM tracked\0');
  mkdirSync(file(empty));
  mkdirSync(dirname(file(session)));
  writeFileSync(file(admin), 'alpha');
  utimesSync(file(admin), fixed, fixed);
  return { root, file, git };
}

// Independently specified expectations. Each receipt follows a successful operation.
// The actor is a controlled role. This experiment supplies no general process attribution.
type Fixture = ReturnType<typeof setup>;
// Omit metadata where timestamp precision or directory timestamp handling may vary by filesystem.
type Expected = { attributed: boolean; porcelain: boolean; entries: boolean; contents: boolean; metadata?: boolean };
type Case = [name: string, expected: Expected, mutate: (fixture: Fixture) => Receipt[]];
const byTest = (path: string): Receipt => ({ actor: 'test', path });
function external({ root, file }: Fixture): Receipt {
  execFileSync(
    process.execPath,
    ['--input-type=module-typescript', '-e', 'import {writeFileSync} from "node:fs"; writeFileSync(process.argv[1], "{}", {flag:"wx"})', file(session)],
    { cwd: root, env, timeout: 30_000 },
  );
  assert.equal(readFileSync(file(session), 'utf8'), '{}');
  return { actor: 'other', path: session };
}
const cases: Case[] = [
  ['no change', { attributed: false, porcelain: false, entries: false, contents: false, metadata: false }, () => []],
  [
    'add empty directory',
    { attributed: true, porcelain: false, entries: true, contents: true, metadata: true },
    ({ file }) => {
      mkdirSync(file('.git/added'));
      return [byTest('.git/added')];
    },
  ],
  [
    'delete empty directory',
    { attributed: true, porcelain: false, entries: true, contents: true, metadata: true },
    ({ file }) => {
      rmdirSync(file(empty));
      return [byTest(empty)];
    },
  ],
  [
    'rename empty directory',
    { attributed: true, porcelain: false, entries: true, contents: true, metadata: true },
    ({ file }) => {
      renameSync(file(empty), file('.git/moved'));
      return [byTest(empty), byTest('.git/moved')];
    },
  ],
  [
    'add attestation file',
    { attributed: true, porcelain: false, entries: true, contents: true, metadata: true },
    ({ file }) => {
      writeFileSync(file(session), '{}', { flag: 'wx' });
      return [byTest(session)];
    },
  ],
  [
    'delete administrative file',
    { attributed: true, porcelain: false, entries: true, contents: true, metadata: true },
    ({ file }) => {
      unlinkSync(file(admin));
      return [byTest(admin)];
    },
  ],
  [
    'rename administrative file',
    { attributed: true, porcelain: false, entries: true, contents: true, metadata: true },
    ({ file }) => {
      renameSync(file(admin), file('.git/renamed'));
      return [byTest(admin), byTest('.git/renamed')];
    },
  ],
  [
    'replace administrative bytes at equal length and mtime',
    { attributed: true, porcelain: false, entries: false, contents: true, metadata: false },
    ({ file }) => {
      const path = file(admin);
      const before = statSync(path, { bigint: true });
      writeFileSync(path, 'bravo');
      utimesSync(path, fixed, fixed);
      const after = statSync(path, { bigint: true });
      assert.equal(after.size, before.size);
      assert.equal(after.mtimeNs, before.mtimeNs);
      return [byTest(admin)];
    },
  ],
  [
    'grow administrative file',
    { attributed: true, porcelain: false, entries: false, contents: true, metadata: true },
    ({ file }) => {
      writeFileSync(file(admin), 'longer');
      return [byTest(admin)];
    },
  ],
  [
    'replace staged blob with another existing blob',
    { attributed: true, porcelain: false, entries: false, contents: true },
    ({ git }) => {
      const oid = git('rev-parse', ':second').trim();
      git('update-index', '--cacheinfo', '100644', oid, 'tracked');
      assert.equal(git('show', ':tracked'), 'next');
      return [byTest('.git/index')];
    },
  ],
  [
    'modify already dirty file',
    { attributed: true, porcelain: false, entries: false, contents: true },
    ({ file }) => {
      writeFileSync(file('tracked'), 'newer');
      return [byTest('tracked')];
    },
  ],
  [
    'add untracked file',
    { attributed: true, porcelain: true, entries: true, contents: true, metadata: true },
    ({ file }) => {
      writeFileSync(file('new'), 'new', { flag: 'wx' });
      return [byTest('new')];
    },
  ],
  [
    'create then remove file',
    { attributed: true, porcelain: false, entries: false, contents: false },
    ({ file }) => {
      writeFileSync(file(session), '{}', { flag: 'wx' });
      unlinkSync(file(session));
      return [byTest(session), byTest(session)];
    },
  ],
  [
    'edit then restore bytes and mtime',
    { attributed: true, porcelain: false, entries: false, contents: false, metadata: false },
    ({ file }) => {
      writeFileSync(file(admin), 'bravo');
      assert.equal(readFileSync(file(admin), 'utf8'), 'bravo');
      writeFileSync(file(admin), 'alpha');
      utimesSync(file(admin), fixed, fixed);
      return [byTest(admin), byTest(admin)];
    },
  ],
  ['other actor adds identical attestation', { attributed: false, porcelain: false, entries: true, contents: true, metadata: true }, (f) => [external(f)]],
  [
    'other adds file and test removes it',
    { attributed: true, porcelain: false, entries: false, contents: false },
    (f) => {
      const event = external(f);
      unlinkSync(f.file(session));
      return [event, byTest(session)];
    },
  ],
];

for (const [name, expected, mutate] of cases) {
  const fixture = setup();
  let calls = 0;
  const actual = await observe({
    root: fixture.root,
    git: fixture.git,
    act: async () => {
      assert.equal(++calls, 1);
      return mutate(fixture);
    },
  });
  assert.equal(calls, 1);
  process.stdout.write(JSON.stringify({ name, expected, actual }) + '\n');
}
