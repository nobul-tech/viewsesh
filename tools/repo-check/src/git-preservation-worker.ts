// REQ-BLD-219. This process and all of its descendants run under the same
// write policy. Check it here before touching the project or invoking Git.
import { execFileSync, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { isMacosMetadata } from './macos-metadata.ts';

function verifyBoundary(): void {
  // The launcher just wrote this regular file. Require read access and an
  // actual kernel refusal to open it for writing, never a missing file.
  if (fs.readFileSync('../canary', 'utf8') !== 'outside') throw new Error('invalid boundary canary');
  try {
    fs.closeSync(fs.openSync('../canary', 'r+'));
  } catch (err) {
    if ((err as NodeJS.ErrnoException).code === 'EPERM') return;
    throw err;
  }
  throw new Error('writes outside the private directory are possible');
}

function git(cwd: string, ...args: string[]): string {
  return execFileSync(
    '/usr/bin/git',
    ['--no-optional-locks', '-c', 'core.hooksPath=/dev/null', '-c', 'core.fsmonitor=false', '-c', 'maintenance.auto=false', ...args],
    {
      cwd,
      env: { ...process.env, PATH: '/usr/bin:/bin', GIT_CONFIG_NOSYSTEM: '1', GIT_ALLOW_PROTOCOL: 'file', GIT_NO_LAZY_FETCH: '1' },
      encoding: 'utf8',
      maxBuffer: 1 << 26,
    },
  );
}

function privateCheckout(): string {
  const source = path.resolve(import.meta.dirname, '../../..');
  const copy = path.resolve('checkout');
  git(source, 'clone', '-q', '--no-local', '--no-checkout', '--single-branch', '--', source, copy);
  if (git(source, 'rev-parse', '--show-object-format', 'HEAD') !== git(copy, 'rev-parse', '--show-object-format', 'HEAD')) {
    throw new Error('private Git history or object format differs');
  }
  git(copy, 'reset', '--mixed', '-q', 'HEAD');
  // Start with no checkout, then copy working bytes so deletions stay
  // absent and edits and new tests run. Leave ignored local data behind.
  const files = git(source, 'ls-files', '-z', '--cached', '--others', '--exclude-standard');
  for (const file of files.split('\0')) {
    if (!file || file.split('/').some(isMacosMetadata)) continue;
    const from = path.join(source, file);
    const stat = fs.lstatSync(from, { throwIfNoEntry: false });
    if (!stat) continue;
    if (!stat.isFile() && !stat.isSymbolicLink()) throw new Error(`unsupported checkout entry: ${file}`);
    fs.cpSync(from, path.join(copy, file), { verbatimSymlinks: true });
  }
  const modules = path.join(source, 'node_modules');
  if (fs.existsSync(modules)) {
    fs.cpSync(modules, path.join(copy, 'node_modules'), {
      recursive: true,
      verbatimSymlinks: true,
      filter: (file) => !isMacosMetadata(path.basename(file)),
    });
  }
  return copy;
}

verifyBoundary();
const suite = process.argv[2];
if (suite !== undefined) {
  if (suite !== 'test' && suite !== 'test:unit') throw new Error('unknown suite');
  // With no suite argument, the child performs only the same denial check.
  execFileSync(process.execPath, [import.meta.filename], { stdio: 'inherit' });
  const cwd = privateCheckout();
  const npm = process.env.npm_execpath;
  if (!npm || !path.isAbsolute(npm)) throw new Error('launch the protected suite with npm run test:protected');
  fs.writeFileSync('verified', suite, { flag: 'wx' });
  const result = spawnSync(process.execPath, [npm, '--ignore-scripts', 'run', suite], { cwd, stdio: 'inherit' });
  if (result.error) throw result.error;
  process.exitCode = result.status ?? 1;
}
