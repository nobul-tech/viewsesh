// `npm run ci:fetch-tool -- <name>`: downloads the release binary that
// `.github/tool-pins.json` pins for a tool and the runner's OS and
// architecture, and keeps it only when its SHA-256 matches the pin
// (RFC-0008 REQ-BLD-091). Exit codes: 0 fetched, 1 a download, checksum or
// archive failure, 2 a usage error or an unknown tool, 3 an internal error.

import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { parseArgs } from 'node:util';
import { archiveKind, readMember } from './archive.ts';
import { hostPlatform, installedPath, PINS_FILE, readPins, toolsDir } from './pins.ts';

export interface FetchOptions {
  name: string;
  pinsFile: string;
  destDir: string;
  platform: string;
  githubPath?: string;
}

export interface FetchResult {
  path: string;
  version: string;
}

/** An error with the exit code the CLI uses. */
export class FetchError extends Error {
  exitCode: number;

  constructor(message: string, exitCode: number) {
    super(message);
    this.name = 'FetchError';
    this.exitCode = exitCode;
  }
}

const USAGE = `Usage: npm run ci:fetch-tool -- <name> [--pins <file>] [--dest <dir>] [--platform <os-arch>]

Downloads the release archive .github/tool-pins.json pins for <name> and the
platform, checks its SHA-256 against the pin, and installs the pinned binary as
<dest>/<name>-<version>/<binary>. Prints the binary's path.

Options:
  --pins <file>         the pins file (default: .github/tool-pins.json)
  --dest <dir>          the tools directory (default: VIEWSESH_TOOLS_DIR, else .tools)
  --platform <os-arch>  <process.platform>-<process.arch> (default: this machine's)
  --help                print this help

When GITHUB_PATH is set, the binary's directory is appended to that file.
Exit codes: 0 fetched, 1 download, checksum or archive failure, 2 usage error
or unknown tool, 3 internal error.
`;

async function download(url: string): Promise<Uint8Array> {
  let response: Response;
  try {
    response = await fetch(url, { redirect: 'follow' });
  } catch (e) {
    const cause = (e as Error & { cause?: unknown }).cause;
    const detail = cause instanceof Error ? cause.message : (e as Error).message;
    throw new FetchError(`download of ${url} failed: ${detail}`, 1);
  }
  if (!response.ok) {
    throw new FetchError(`download of ${url} failed: HTTP ${response.status} ${response.statusText}`.trimEnd(), 1);
  }
  return new Uint8Array(await response.arrayBuffer());
}

export async function fetchTool(options: FetchOptions): Promise<FetchResult> {
  const { name, platform } = options;
  const pins = readPins(options.pinsFile);
  const pin = Object.hasOwn(pins.tools, name) ? pins.tools[name] : undefined;
  if (pin === undefined) {
    const known = Object.keys(pins.tools).sort().join(', ');
    throw new FetchError(`unknown tool ${name}: ${options.pinsFile} pins ${known}`, 2);
  }
  // installedPath is defined exactly when the pin has its own entry for the platform.
  const target = installedPath(options.destDir, name, pin, platform);
  if (target === undefined) {
    const known = Object.keys(pin.platforms).sort().join(', ');
    throw new FetchError(`${name} ${pin.version} is not pinned for ${platform}; pinned platforms: ${known}`, 1);
  }
  const entry = pin.platforms[platform];
  const kind = archiveKind(new URL(entry.url).pathname);
  if (kind === undefined) throw new FetchError(`${name}: ${entry.url} is not a .tar.gz, .tgz or .zip archive`, 1);

  const archive = await download(entry.url);
  const actual = createHash('sha256').update(archive).digest('hex');
  if (actual !== entry.sha256) {
    throw new FetchError(`${name} ${pin.version}: the SHA-256 of ${entry.url} is ${actual}, the pin is ${entry.sha256}; nothing was written`, 1);
  }
  const binary = readMember(archive, kind, entry.path);
  if (binary === undefined) throw new FetchError(`${name} ${pin.version}: ${entry.url} has no member ${entry.path}`, 1);

  const dir = path.dirname(target);
  fs.mkdirSync(dir, { recursive: true });
  const temp = path.join(dir, `.${path.basename(target)}.${process.pid}.tmp`);
  try {
    fs.writeFileSync(temp, binary, { mode: 0o755 });
    fs.chmodSync(temp, 0o755);
    fs.renameSync(temp, target);
  } finally {
    fs.rmSync(temp, { force: true });
  }
  if (options.githubPath !== undefined) fs.appendFileSync(options.githubPath, `${dir}\n`);
  return { path: target, version: pin.version };
}

const OPTIONS = {
  pins: { type: 'string' },
  dest: { type: 'string' },
  platform: { type: 'string' },
  help: { type: 'boolean' },
} as const;

async function main(argv: string[]): Promise<number> {
  let parsed: ReturnType<typeof parseArgs<{ options: typeof OPTIONS; allowPositionals: true; strict: true }>>;
  try {
    parsed = parseArgs({ args: argv, options: OPTIONS, allowPositionals: true, strict: true });
  } catch (e) {
    process.stderr.write(`${(e as Error).message}\n\n${USAGE}`);
    return 2;
  }
  const { values, positionals } = parsed;
  if (values.help === true) {
    process.stdout.write(USAGE);
    return 0;
  }
  if (positionals.length !== 1) {
    process.stderr.write(`expected one tool name, got ${positionals.length}\n\n${USAGE}`);
    return 2;
  }
  const platform = values.platform ?? hostPlatform();
  const githubPath = process.env.GITHUB_PATH;
  try {
    const result = await fetchTool({
      name: positionals[0],
      pinsFile: values.pins ?? PINS_FILE,
      destDir: values.dest ?? toolsDir(),
      platform,
      githubPath: githubPath !== undefined && githubPath.length > 0 ? githubPath : undefined,
    });
    process.stdout.write(`${result.path}\n`);
    process.stderr.write(`fetched ${positionals[0]} ${result.version} for ${platform}, SHA-256 checked\n`);
    return 0;
  } catch (e) {
    process.stderr.write(`ci:fetch-tool: ${(e as Error).message}\n`);
    return e instanceof FetchError ? e.exitCode : 3;
  }
}

if (import.meta.main) {
  process.exitCode = await main(process.argv.slice(2));
}
