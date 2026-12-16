// REQ-BLD-219. Confine the whole process tree, including Git and npm during
// setup. Grant writes only in a new directory. A deny list of Git paths
// would miss linked worktrees, alternates and paths through other checkouts.
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import fs from 'node:fs';
import path from 'node:path';

const profile = `(version 1)
(allow default)
(deny file-write*)
(allow file-write* (subpath (param "PRIVATE")) (literal "/dev/null"))`;

async function run(suite: string): Promise<void> {
  // Ignore inherited TMPDIR: a caller can point it inside the source .git.
  const root = fs.mkdtempSync('/private/tmp/viewsesh-protected-');
  try {
    const dir = path.join(root, 'private');
    const home = path.join(dir, 'home');
    const tmp = path.join(dir, 'tmp');
    fs.mkdirSync(home, { recursive: true });
    fs.mkdirSync(tmp);
    fs.writeFileSync(path.join(root, 'canary'), 'outside', { flag: 'wx' });

    // Use pipes so tests never inherit writable file descriptors from a
    // caller redirecting output. Stream diagnostics while the suite runs.
    const worker = path.join(import.meta.dirname, 'git-preservation-worker.ts');
    // Keep installed tools such as the pinned Python oracle. npm adds the
    // private checkout's bins when it launches the selected script there.
    const tools = (process.env.PATH ?? '').split(path.delimiter).filter((dir) => path.isAbsolute(dir) && !dir.includes('/node_modules/'));
    const child = spawn('/usr/bin/sandbox-exec', ['-D', `PRIVATE=${dir}`, '-p', profile, process.execPath, worker, suite], {
      cwd: dir,
      stdio: ['ignore', 'pipe', 'pipe'],
      env: {
        PATH: [path.dirname(process.execPath), ...tools].join(path.delimiter),
        HOME: home,
        TMPDIR: tmp,
        TMP: tmp,
        TEMP: tmp,
        npm_config_offline: 'true',
        npm_config_update_notifier: 'false',
        npm_execpath: process.env.npm_execpath,
      },
    });
    child.stdout.pipe(process.stdout, { end: false });
    child.stderr.pipe(process.stderr, { end: false });
    const [status, signal] = await once(child, 'close');
    if (!fs.existsSync(path.join(dir, 'verified'))) throw new Error('unverified preparation');
    if (status !== 0) {
      console.error(`REQ-BLD-219: ${suite} failed under protection (${signal ?? status}).`);
      console.error(`Isolate the failing test and rerun npm run test:protected -- ${suite}.`);
      process.exitCode = 1;
    }
  } finally {
    fs.rmSync(root, { recursive: true, force: true, maxRetries: 3 });
  }
}

const [suite, ...extra] = process.argv.slice(2);
if ((suite !== 'test' && suite !== 'test:unit') || extra.length > 0) {
  const reason = extra.length > 0 ? 'Unexpected arguments' : 'Missing or invalid suite';
  console.error(`REQ-BLD-219: ${reason}. Use npm run test:protected -- test:unit or npm run test:protected -- test.`);
  process.exitCode = 2;
} else if (process.platform !== 'darwin') {
  console.error(`REQ-BLD-219: Protection unverified on ${process.platform}. Rerun npm run test:protected -- ${suite} on a verified macOS host.`);
  process.exitCode = 1;
} else {
  try {
    await run(suite);
  } catch {
    console.error('REQ-BLD-219: Cannot verify the macOS write boundary or private checkout. Check the sandbox and temporary directory.');
    console.error(`Rerun npm run test:protected -- ${suite} on a verified macOS host.`);
    process.exitCode = 1;
  }
}
