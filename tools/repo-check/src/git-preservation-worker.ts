// REQ-BLD-219. This process and all of its descendants run under the same
// write policy. Check it here before touching the project or invoking Git.
import { execFileSync, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { isMacosMetadata } from './macos-metadata.ts';

// Only these messages are safe to display. System and Git errors can
// contain absolute paths, command lines and the contents of stderr.
class PreparationError extends Error {}

function verifyBoundary(): void {
  // The launcher just wrote this regular file. Require read access and an
  // actual kernel refusal to open it for writing, never a missing file.
  if (fs.readFileSync('../canary', 'utf8') !== 'outside') throw new PreparationError('Invalid boundary canary. Check the sandbox setup.');
  try {
    fs.closeSync(fs.openSync('../canary', 'r+'));
  } catch (err) {
    if ((err as NodeJS.ErrnoException).code === 'EPERM') return;
    throw err;
  }
  throw new PreparationError('The boundary canary is writable. Check the sandbox setup.');
}

function git(cwd: string, ...args: string[]): string {
  return execFileSync(
    '/usr/bin/git',
    ['--no-optional-locks', '-c', 'core.hooksPath=/dev/null', '-c', 'core.fsmonitor=false', '-c', 'maintenance.auto=false', ...args],
    {
      cwd,
      env: { ...process.env, PATH: '/usr/bin:/bin', GIT_CONFIG_NOSYSTEM: '1', GIT_ALLOW_PROTOCOL: 'file', GIT_NO_LAZY_FETCH: '1' },
      encoding: 'utf8',
      stdio: 'pipe',
      maxBuffer: 1 << 26,
    },
  );
}

function privateCheckout(): string {
  const source = path.resolve(import.meta.dirname, '../../..');
  const copy = path.resolve('checkout');
  git(source, 'clone', '-q', '--no-local', '--no-checkout', '--single-branch', '--', source, copy);
  if (git(source, 'rev-parse', '--show-object-format', 'HEAD') !== git(copy, 'rev-parse', '--show-object-format', 'HEAD')) {
    throw new PreparationError('Private Git history or object format differs. Check the source revision and Git installation.');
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
    if (!stat.isFile() && !stat.isSymbolicLink()) {
      const entry = JSON.stringify(file).replace(/[^ -~]/gu, (c) => `\\u{${c.codePointAt(0)?.toString(16)}}`);
      throw new PreparationError(`Unsupported checkout entry ${entry}. Restore a regular file or symbolic link.`);
    }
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

function run(suite: string | undefined): void {
  verifyBoundary();
  if (suite === undefined) return;
  if (suite !== 'test' && suite !== 'test:unit') throw new PreparationError('Unknown suite. Select test or test:unit.');
  const npm = process.env.npm_execpath;
  if (!npm || !path.isAbsolute(npm)) throw new PreparationError('Missing or invalid npm executable path. Launch through npm.');
  // With no suite argument, the child performs only the same denial check.
  execFileSync(process.execPath, [import.meta.filename], { stdio: 'inherit' });
  const cwd = privateCheckout();
  fs.writeFileSync('verified', suite, { flag: 'wx' });
  const result = spawnSync(process.execPath, [npm, '--ignore-scripts', 'run', suite], { cwd, stdio: 'inherit' });
  if (result.error) throw result.error;
  process.exitCode = result.status ?? 1;
}

const suite = process.argv[2];
try {
  run(suite);
} catch (err) {
  const reason = err instanceof PreparationError ? err.message : 'Cannot prepare the protected run. Check the sandbox and checkout access.';
  console.error(`REQ-BLD-219: ${reason} Rerun npm run test:protected -- ${suite === 'test' ? 'test' : 'test:unit'} on a verified macOS host.`);
  process.exitCode = 1;
}
