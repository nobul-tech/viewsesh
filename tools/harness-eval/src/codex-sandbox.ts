import { execFileSync, spawn } from 'node:child_process';
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import { isAbsolute, join } from 'node:path';
import { createInterface } from 'node:readline';

// Selection evidence in docs/engineering/tool-evaluations/codex.md.
// Reject other executables before asking them for a version.
const version = '0.178.0-alpha.5';
const fingerprint = '3b5d27fa797887349bf144e55dfcd1529edb0aee72f073d0f0ec1afacc7a8b56';
const sandbox = '/usr/bin/sandbox-exec';
const denyNetwork = '(version 1)(allow default)(deny network-outbound)';
type Dirs = { home: string; codexHome: string; tmpDir: string; cwd: string };
type Options = Dirs & { model: string; prompt: string };
const timeoutMs = 12_000;

function environment({ home, codexHome, tmpDir }: Dirs) {
  return { HOME: home, CODEX_HOME: codexHome, TMPDIR: tmpDir, PATH: '/usr/bin:/bin', GIT_CONFIG_NOSYSTEM: '1', SHELL: '/bin/sh', LANG: 'en_US.UTF-8' };
}

export function buildCodexLaunch(options: Options) {
  return {
    args: ['--no-daemon', 'exec', '--json', '--ephemeral', '--sandbox', 'read-only', '--model', options.model, options.prompt],
    cwd: options.cwd,
    env: environment(options),
    timeoutMs,
  };
}

export function directories(base: string): Dirs {
  function create(part: string) {
    const dir = join(base, part);
    fs.mkdirSync(dir);
    return dir;
  }
  return { home: create('home'), codexHome: create('codex'), tmpDir: create('tmp'), cwd: create('repo') };
}

export function temporaryRoot() {
  if (process.platform !== 'darwin' || process.arch !== 'arm64') throw new Error('platform');
  return fs.mkdtempSync('/private/tmp/viewsesh-codex-');
}

export function remaining(deadline: number) {
  const ms = Math.floor(deadline - performance.now());
  if (ms < 1) throw new Error('deadline');
  return Math.min(timeoutMs, ms);
}

function run(command: string, args: string[], dirs: Dirs, deadline: number) {
  return execFileSync(command, args, {
    cwd: dirs.cwd,
    env: environment(dirs),
    timeout: remaining(deadline),
    killSignal: 'SIGKILL',
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'ignore'],
  });
}

export function verifyBinary(binary: string, dirs: Dirs, deadline: number) {
  const selected = isAbsolute(binary)
    ? binary
    : (process.env.PATH ?? '')
        .split(':')
        .filter(isAbsolute)
        .map((dir) => join(dir, binary))
        .find((p) => fs.existsSync(p));
  if (!selected) throw new Error('binary');
  const resolved = fs.realpathSync(selected);
  if (!fs.statSync(resolved).isFile() || createHash('sha256').update(fs.readFileSync(resolved)).digest('hex') !== fingerprint) throw new Error('digest');
  if (run(sandbox, ['-p', denyNetwork, resolved, '--version'], dirs, deadline).trim() !== 'codex-cli ' + version) throw new Error('version');
  return { binary: resolved, version };
}

export function readCodexVersion(): string | null {
  try {
    const base = temporaryRoot();
    try {
      return verifyBinary('codex', directories(base), performance.now() + timeoutMs).version;
    } finally {
      fs.rmSync(base, { recursive: true, force: true });
    }
  } catch {
    return null;
  }
}

export function prepareGit(repoRoot: string, dirs: Dirs, deadline: number) {
  const git = (cwd: string, ...args: string[]) => run('/usr/bin/git', ['--no-optional-locks', ...args], { ...dirs, cwd }, deadline);
  const format = git(repoRoot, 'rev-parse', '--show-object-format').trim();
  if (format !== 'sha1' && format !== 'sha256') throw new Error('git format');
  git(dirs.cwd, 'init', '-q', '-b', 'main', '--object-format=' + format);
  return {
    format,
    revision: () => git(repoRoot, 'rev-parse', '--verify', 'HEAD^{commit}').trim(),
    tracked: (revision: string, file: string) => git(repoRoot, 'cat-file', 'blob', revision + ':' + file),
    link(linked: string) {
      git(dirs.cwd, 'add', '.');
      git(dirs.cwd, '-c', 'user.name=Synthetic', '-c', 'user.email=info@nobul.tech', 'commit', '-q', '-m', 'Synthetic Codex inputs');
      git(dirs.cwd, 'worktree', 'add', '--detach', linked);
    },
  };
}

const inventoryLimit = 1_048_576;
type Hook = { sourcePath: string; eventName: string; enabled: boolean; trustStatus: string; command: string };
const invalidInventory = (problem: string, action: string) => ({ ok: false as const, reason: 'Codex hooks/list inventory ' + problem, action });
const oversizedInventory = () => invalidInventory('exceeds the 1 MiB limit', 'Reduce the inventory size and rerun the probe.');
const malformedInventory = () => invalidInventory('has a missing or malformed reply', 'Check the CLI build and hooks/list schema, then rerun the probe.');

export function classifyHookInventory(stdout: string) {
  if (Buffer.byteLength(stdout) > inventoryLimit) return oversizedInventory();
  try {
    const replies = stdout
      .trim()
      .split('\n')
      .map((line) => JSON.parse(line))
      .filter((response) => response.id !== undefined);
    const [init, reply] = replies;
    if (replies.length !== 2 || init.id !== 1 || typeof init.result?.userAgent !== 'string' || init.error || reply.id !== 2 || reply.error)
      return malformedInventory();
    const data = reply.result?.data;
    if (!Array.isArray(data) || data.length !== 1) return malformedInventory();
    const { hooks, warnings } = data[0];
    if (!Array.isArray(warnings) || !Array.isArray(hooks)) return malformedInventory();
    if (warnings.length) return invalidInventory('reported warnings', 'Review the hook declarations and trust state locally, then retry.');
    for (const hook of hooks) {
      if (
        typeof hook?.enabled !== 'boolean' ||
        ![hook.sourcePath, hook.eventName, hook.trustStatus, hook.command].every((value) => typeof value === 'string' && value.trim())
      )
        return malformedInventory();
    }
    return { ok: true as const, hooks: hooks as Hook[] };
  } catch {
    return malformedInventory();
  }
}

// Read the CLI's project inventory in the disposable home without granting
// hook trust. The app server needs no connection, even to the fixture.
export async function hookInventory(binary: string, dirs: Dirs, deadline: number) {
  const limit = remaining(deadline);
  const child = spawn(sandbox, ['-p', denyNetwork, binary, 'app-server', '--listen', 'stdio://'], {
    cwd: dirs.cwd,
    env: environment(dirs),
    detached: true,
    stdio: ['pipe', 'pipe', 'ignore'],
  });
  const stop = () => {
    try {
      if (child.pid) process.kill(-child.pid, 'SIGKILL');
    } catch {
      child.kill('SIGKILL');
    }
  };
  let timedOut = false;
  const timer = setTimeout(() => {
    timedOut = true;
    stop();
  }, limit);
  let size = 0;
  child.stdout.on('data', (chunk: Buffer) => {
    size += chunk.length;
    if (size > inventoryLimit) stop();
  });
  const lines = createInterface({ input: child.stdout })[Symbol.asyncIterator]();
  child.stdin.on('error', stop);
  child.on('error', () => child.stdout.destroy());
  const send = (method: string, params: object, id?: number) => child.stdin.write(JSON.stringify({ method, params, id }) + '\n');
  try {
    send('initialize', { clientInfo: { name: 'fixture', version: '1.0.0' }, capabilities: { experimentalApi: true } }, 1);
    let stdout = '';
    let initialized = false;
    for (;;) {
      const line = await lines.next();
      if (timedOut) throw new Error('deadline');
      if (size > inventoryLimit) return oversizedInventory();
      if (line.done) return malformedInventory();
      stdout += line.value + '\n';
      try {
        const response = JSON.parse(line.value);
        if (response.id === undefined) continue;
        if (initialized || response.id !== 1 || !response.result) return classifyHookInventory(stdout);
        initialized = true;
        send('initialized', {});
        send('hooks/list', { cwds: [dirs.cwd] }, 2);
      } catch {
        return malformedInventory();
      }
    }
  } finally {
    clearTimeout(timer);
    stop();
  }
}

// One process group per trial so the limit also terminates helpers holding stdout open.
export async function invoke(binary: string, port: number, options: Options, deadline: number, onWait?: () => void) {
  const launch = buildCodexLaunch(options);
  const policy = denyNetwork + '(allow network-outbound (remote ip "localhost:' + port + '"))';
  const limit = remaining(deadline);
  return new Promise<{ stdout: string; exitCode: number | null }>((resolve, reject) => {
    const child = spawn(sandbox, ['-p', policy, binary, ...launch.args], {
      cwd: launch.cwd,
      env: launch.env,
      detached: true,
      stdio: ['ignore', 'pipe', 'ignore'],
    });
    let stdout = '';
    function stop(reason: string) {
      clearTimeout(timer);
      try {
        if (child.pid) process.kill(-child.pid, 'SIGKILL');
      } catch {
        child.kill('SIGKILL');
      }
      child.stdout.destroy();
      reject(new Error(reason));
    }
    const timer = setTimeout(() => stop('deadline'), limit);
    createInterface({ input: child.stdout }).on('line', (line) => {
      try {
        const event = JSON.parse(line);
        if (event.type === 'item.started' && event.item?.type === 'collab_tool_call' && event.item.tool === 'wait') onWait?.();
      } catch {
        stop('malformed event');
      }
    });
    child.stdout.setEncoding('utf8').on('data', (chunk: string) => {
      stdout += chunk;
      if (stdout.length > 1_048_576) stop('output limit');
    });
    child.once('error', () => stop('launch'));
    child.once('close', (exitCode) => {
      clearTimeout(timer);
      resolve({ stdout, exitCode });
    });
  });
}
