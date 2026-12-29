// Antigravity PreToolUse credential-read guard (RFC-0004 REQ-SEC-164;
// RFC-0005 REQ-HRN-287, 274, 044; D7141-064, D40ff-001, D40ff-008).
//
// Run with Node 26: node tools/agent-hooks/src/credential-guard.ts --via agy

import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

import { type AgyHookResult, agyAllow, agyDeny, agyInternalErrorDeny, normalizeAgyInput } from './agy-hook.ts';

interface NameRule {
  label: string;
  re: RegExp;
}

const BASENAME_RULES: readonly NameRule[] = [
  { label: 'state.vscdb', re: /^\.?state\.vscdb(?:[.-].+)?$/i },
  { label: 'auth.json', re: /^\.?auth\.json$/i },
  { label: 'credentials.json', re: /^\.?credentials\.json$/i },
  { label: 'secrets.json', re: /^\.?secrets\.json$/i },
  { label: '.env', re: /^\.env(?:\..+)?$/i },
  { label: '*.pem', re: /\.pem$/i },
  { label: 'id_rsa', re: /^\.?id_rsa$/i },
  { label: 'id_dsa', re: /^\.?id_dsa$/i },
  { label: 'id_ecdsa', re: /^\.?id_ecdsa$/i },
  { label: 'id_ed25519', re: /^\.?id_ed25519$/i },
  { label: 'oauth_creds.json', re: /^\.?oauth_creds\.json$/i },
  { label: 'mcp-oauth-tokens.json', re: /^\.?mcp-oauth-tokens\.json$/i },
  { label: 'a2a-oauth-tokens.json', re: /^\.?a2a-oauth-tokens\.json$/i },
  { label: 'unified-install-secret', re: /^\.?unified-install-secret$/i },
];

const SUFFIX_RULES: readonly NameRule[] = [{ label: '.gemini/config/config.json', re: /(?:^|\/)\.gemini\/config\/config\.json$/i }];

const HOME_DIR_PREFIXES: readonly { prefix: string; label: string }[] = [
  { prefix: '.ssh', label: '~/.ssh/**' },
  { prefix: '.aws', label: '~/.aws/**' },
  { prefix: '.config/gcloud', label: '~/.config/gcloud/**' },
  { prefix: 'appdata/roaming/gcloud', label: '~/AppData/Roaming/gcloud/**' },
  { prefix: '.azure', label: '~/.azure/**' },
];

const HOME_EXACT_FILES: readonly { rel: string; label: string }[] = [
  { rel: '.docker/config.json', label: '~/.docker/config.json' },
  { rel: '.npmrc', label: '~/.npmrc' },
  { rel: '.netrc', label: '~/.netrc' },
  { rel: '_netrc', label: '~/_netrc' },
  { rel: '.git-credentials', label: '~/.git-credentials' },
  { rel: '.config/git/credentials', label: '~/.config/git/credentials' },
  { rel: '.config/gh/hosts.yml', label: '~/.config/gh/hosts.yml' },
  { rel: 'appdata/roaming/github cli/hosts.yml', label: '~/AppData/Roaming/GitHub CLI/hosts.yml' },
  { rel: '.cargo/credentials.toml', label: '~/.cargo/credentials.toml' },
  { rel: '.modal.toml', label: '~/.modal.toml' },
];

const HOME_VAR_PREFIX_RE = /^(?:~|\$home|\$\{home\}|%userprofile%|\$env:userprofile)(?:\/(.*))?$/i;
const OS_HOME_EXTRACT_RE = /^(?:(?:\/System\/Volumes\/Data)?\/(?:Users|home|var\/home)\/[^/]+|[a-z]:\/users\/[^/]+)\/(.+)$/i;
const MAX_SCAN_DEPTH = 32;
const MAX_SYMLINK_HOPS = 40;

function toSlash(p: string): string {
  return p.replace(/\\/g, '/');
}

function stripFileUri(raw: string): string {
  if (!/^file:\/\//i.test(raw)) return raw;
  let rest = raw.replace(/^file:\/\/(?:localhost)?/i, '');
  if (/^\/[A-Za-z]:\//.test(rest)) rest = rest.slice(1);
  try {
    return decodeURIComponent(rest);
  } catch {
    return rest;
  }
}

function collectHomeBases(env: Record<string, string | undefined>): string[] {
  const bases = new Set<string>();
  const rawList = [env.HOME, env.USERPROFILE, os.homedir()];
  for (const h of rawList) {
    if (typeof h !== 'string' || h.trim() === '') continue;
    const norm = toSlash(h).replace(/\/+$/, '').toLowerCase();
    if (norm !== '') bases.add(norm);
    try {
      const real = toSlash(fs.realpathSync(h)).replace(/\/+$/, '').toLowerCase();
      if (real !== '') bases.add(real);
    } catch {
      // Home path may be synthetic or non-existent in tests.
    }
  }
  return [...bases];
}

function matchHomeRelative(relRaw: string): string | null {
  const norm = path.posix.normalize(relRaw.replace(/^\/+/, '')).replace(/\/+$/, '').toLowerCase();
  if (norm === '' || norm === '.' || norm.startsWith('..')) return null;
  for (const dir of HOME_DIR_PREFIXES) {
    if (norm === dir.prefix || norm.startsWith(dir.prefix + '/')) return dir.label;
  }
  for (const f of HOME_EXACT_FILES) {
    if (norm === f.rel) return f.label;
  }
  return null;
}

function checkNormalizedPath(norm: string, homeBases: string[]): string | null {
  const trimmed = norm.replace(/\/+$/, '');
  if (trimmed === '') return null;

  const varMatch = HOME_VAR_PREFIX_RE.exec(trimmed);
  if (varMatch?.[1]) {
    const hit = matchHomeRelative(varMatch[1]);
    if (hit !== null) return hit;
  }

  const collapsed = path.posix.normalize(trimmed).replace(/\/+$/, '');
  const lower = collapsed.toLowerCase();
  for (const base of homeBases) {
    if (lower.startsWith(base + '/')) {
      const hit = matchHomeRelative(lower.slice(base.length + 1));
      if (hit !== null) return hit;
    }
  }

  const osHome = OS_HOME_EXTRACT_RE.exec(collapsed);
  if (osHome?.[1]) {
    const hit = matchHomeRelative(osHome[1]);
    if (hit !== null) return hit;
  }

  for (const rule of SUFFIX_RULES) {
    if (rule.re.test(collapsed)) return rule.label;
  }

  const base = path.posix.basename(collapsed);
  for (const rule of BASENAME_RULES) {
    if (rule.re.test(base)) return rule.label;
  }
  return null;
}

function resolveNonExistentAndParentPaths(startPath: string, out: Set<string>): void {
  if (HOME_VAR_PREFIX_RE.test(startPath)) return;
  let target = startPath;
  const seen = new Set<string>();
  for (let hop = 0; hop <= MAX_SYMLINK_HOPS; hop++) {
    let cur = target.replace(/[\\/]+$/, '');
    if (cur === '' || /^[A-Za-z]:$/.test(cur)) return;
    const explicitDotRel = /^\.[\\/]/.test(target);
    const tail: string[] = [];
    let hopped = false;

    for (;;) {
      if (cur === '.' && !explicitDotRel) return;
      if (fs.existsSync(cur)) {
        try {
          const realAncestor = fs.realpathSync(cur);
          const joined = tail.length === 0 ? realAncestor : path.join(realAncestor, ...tail);
          out.add(toSlash(joined));
        } catch (err) {
          if ((err as NodeJS.ErrnoException | null)?.code === 'ELOOP') {
            throw new Error('symlink resolution loop detected (REQ-HRN-071)');
          }
          // Ignore inaccessible ancestor; lexical candidate is still checked.
        }
        return;
      }

      let isSymlink = false;
      try {
        isSymlink = fs.lstatSync(cur).isSymbolicLink();
      } catch {
        // Component does not exist on disk; continue walking up to an existing ancestor.
      }

      if (isSymlink) {
        let linkDir = path.dirname(cur);
        try {
          linkDir = fs.realpathSync(linkDir);
        } catch (err) {
          if ((err as NodeJS.ErrnoException | null)?.code === 'ELOOP') {
            throw new Error('symlink resolution loop detected (REQ-HRN-071)');
          }
        }
        const canonicalLink = path.join(linkDir, path.basename(cur));
        const stateKey = toSlash(tail.length === 0 ? canonicalLink : path.join(canonicalLink, ...tail));
        const normKey = process.platform === 'win32' ? stateKey.toLowerCase() : stateKey;
        if (seen.has(normKey)) {
          throw new Error('symlink resolution loop detected (REQ-HRN-071)');
        }
        if (hop === MAX_SYMLINK_HOPS) {
          throw new Error(`symlink resolution exceeded ${MAX_SYMLINK_HOPS} hops (REQ-HRN-071)`);
        }
        seen.add(normKey);
        let linkTarget: string;
        try {
          linkTarget = fs.readlinkSync(cur);
        } catch {
          throw new Error('unreadable symlink during credential path resolution (REQ-HRN-071)');
        }
        const resolvedLink = path.resolve(linkDir, linkTarget);
        const nextTarget = tail.length === 0 ? resolvedLink : path.join(resolvedLink, ...tail);
        out.add(toSlash(nextTarget));
        target = nextTarget;
        hopped = true;
        break;
      }

      const parent = path.dirname(cur);
      if (parent === cur) return;
      const base = path.basename(cur);
      if (base !== '') tail.unshift(base);
      cur = parent;
    }

    if (!hopped) return;
  }
}

export function matchCredentialPath(rawPath: string, env: Record<string, string | undefined> = {}, cwd = ''): string | null {
  const cleaned = stripFileUri(rawPath.trim());
  if (cleaned === '') return null;
  const homeBases = collectHomeBases(env);
  const candidates = new Set<string>([toSlash(cleaned)]);

  if (cwd !== '' && !HOME_VAR_PREFIX_RE.test(toSlash(cleaned)) && !path.isAbsolute(cleaned) && !/^[A-Za-z]:[\\/]/.test(cleaned)) {
    candidates.add(toSlash(path.resolve(cwd, cleaned)));
  }

  for (const cand of [...candidates]) {
    resolveNonExistentAndParentPaths(cand, candidates);
  }

  for (const cand of candidates) {
    const hit = checkNormalizedPath(cand, homeBases);
    if (hit !== null) return hit;
  }
  return null;
}

/** Splits a command line or text fragment into shell-aware path candidate tokens. */
function extractTokens(text: string): string[] {
  const tokens: string[] = [];
  let cur = '';
  let quote: '"' | "'" | null = null;
  const flush = (): void => {
    if (cur !== '') {
      tokens.push(cur);
      cur = '';
    }
  };
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (quote !== null) {
      if (c === quote) {
        quote = null;
      } else if (quote === '"' && c === '\\' && i + 1 < text.length && (text[i + 1] === '"' || text[i + 1] === '\\')) {
        cur += text[++i];
      } else {
        cur += c;
      }
      continue;
    }
    if (c === '"' || c === "'") {
      quote = c;
    } else if (c === '\\' && i + 1 < text.length && text[i + 1] === ' ') {
      cur += text[++i];
    } else if (/[\s|;&<>()`]/.test(c)) {
      flush();
    } else {
      cur += c;
    }
  }
  flush();

  const expanded: string[] = [];
  for (const tok of tokens) {
    expanded.push(tok);
    const eq = tok.indexOf('=');
    if (eq > 0 && eq + 1 < tok.length) {
      expanded.push(tok.slice(eq + 1));
    }
  }
  return expanded;
}

function scanCommandLine(commandLine: string, env: Record<string, string | undefined>, cwd: string): string | null {
  for (const tok of extractTokens(commandLine)) {
    const hit = matchCredentialPath(tok, env, cwd);
    if (hit !== null) return hit;
  }
  return null;
}

function scanValueRecursive(value: unknown, env: Record<string, string | undefined>, cwd: string, depth: number): string | null {
  if (depth > MAX_SCAN_DEPTH) throw new Error('argument nesting exceeded maximum scan depth');
  if (typeof value === 'string') {
    const direct = matchCredentialPath(value, env, cwd);
    if (direct !== null) return direct;
    const trimmed = value.trim();
    if (trimmed.startsWith('{') || trimmed.startsWith('[')) {
      try {
        const nested: unknown = JSON.parse(trimmed);
        const nestedHit = scanValueRecursive(nested, env, cwd, depth + 1);
        if (nestedHit !== null) return nestedHit;
      } catch {
        // Plain string starting with a bracket; continue token scan.
      }
    }
    return scanCommandLine(value, env, cwd);
  }
  if (Array.isArray(value)) {
    for (const item of value) {
      const hit = scanValueRecursive(item, env, cwd, depth + 1);
      if (hit !== null) return hit;
    }
    return null;
  }
  if (value !== null && typeof value === 'object') {
    for (const v of Object.values(value as Record<string, unknown>)) {
      const hit = scanValueRecursive(v, env, cwd, depth + 1);
      if (hit !== null) return hit;
    }
  }
  return null;
}

function denyFor(toolName: string, ruleLabel: string): AgyHookResult {
  return agyDeny(
    `credential-guard denied ${toolName}: matched credential rule "${ruleLabel}" (RFC-0004 REQ-SEC-164, D7141-064). ` +
      'Keep credentials outside agent tool access.',
  );
}

export function runCredentialGuard(stdin: string, env: Record<string, string | undefined> = {}): AgyHookResult {
  try {
    const input = normalizeAgyInput(stdin);
    if (input.toolCall === null || input.toolName === '') {
      throw new Error('hook input has no toolCall');
    }
    const { toolName, cwd } = input;
    if (toolName === 'read_file' || toolName === 'write_file' || toolName === 'edit_file') {
      if (input.filePath === '') throw new Error(`${toolName} toolCall.args has no Path`);
      const hit = matchCredentialPath(input.filePath, env, cwd);
      return hit !== null ? denyFor(toolName, hit) : agyAllow();
    }
    if (toolName === 'run_command') {
      if (input.command === '') throw new Error('run_command toolCall.args has no CommandLine');
      const hit = scanCommandLine(input.command, env, cwd);
      return hit !== null ? denyFor(toolName, hit) : agyAllow();
    }
    if (toolName === 'call_mcp_tool' || toolName.startsWith('mcp_')) {
      const hit = scanValueRecursive(input.toolArgs, env, cwd, 0);
      return hit !== null ? denyFor(toolName, hit) : agyAllow();
    }
    return agyAllow();
  } catch (e) {
    return agyInternalErrorDeny('credential-guard', e);
  }
}

export function main(
  _argv: string[],
  env: Record<string, string | undefined>,
  readStdin: () => string,
  write: (s: string) => void,
  writeErr: (s: string) => void,
): number {
  try {
    const stdin = readStdin();
    const res = runCredentialGuard(stdin, env);
    write(res.stdout);
    writeErr(res.stderr);
    return res.exitCode;
  } catch (e) {
    const res = agyInternalErrorDeny('credential-guard', e);
    write(res.stdout);
    writeErr(res.stderr);
    return res.exitCode;
  }
}

if (import.meta.main === undefined) {
  const res = agyInternalErrorDeny('credential-guard', new Error('Node 24.2 or later is needed (import.meta.main missing)'));
  process.stdout.write(res.stdout);
  process.exitCode = 0;
} else if (import.meta.main) {
  process.exitCode = main(
    process.argv.slice(2),
    process.env,
    () => fs.readFileSync(0, 'utf8'),
    (s) => process.stdout.write(s),
    (s) => process.stderr.write(s),
  );
}
