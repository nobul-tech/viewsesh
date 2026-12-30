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

const PARAM_MOD_BODY = '(?:\\}|(?::(?!\\+)|[-=?#%/@^,])(?:[^}{]|\\{[^}]*\\})*\\})';
const HOME_VAR_PREFIX_RE = new RegExp(
  `^(?:~|\\$home|\\$\\{(?:[~^=]|\\([^)]*\\))*home(?:\\[[^\\]]*\\])?${PARAM_MOD_BODY}|%userprofile%|\\$env:(?:userprofile|home)|\\$\\{env:(?:userprofile|home)\\})(?:\\/(.*))?$`,
  'i',
);
const TILDE_USER_PREFIX_RE = /^~([A-Za-z_][A-Za-z0-9._-]*)(?:\/(.*))?$/;
const OLDPWD_PREFIX_RE = new RegExp(`^(?:~-|\\$oldpwd|\\$\\{(?:[~^=]|\\([^)]*\\))*oldpwd(?:\\[[^\\]]*\\])?${PARAM_MOD_BODY})(?:\\/(.*))?$`, 'i');
const PWD_PREFIX_RE = new RegExp(`^(?:~\\+|\\$pwd|\\$\\{(?:[~^=]|\\([^)]*\\))*pwd(?:\\[[^\\]]*\\])?${PARAM_MOD_BODY})(?:\\/(.*))?$`, 'i');
const DIRSTACK_PREFIX_RE = /^~([+-])?(\d+)(?:\/(.*))?$/;
const NTFS_ROOT_RE = new RegExp(
  `^(\\/\\/[^/]+\\/[^/]+\\/|[A-Za-z]:\\/?|(?:~(?:[A-Za-z_][A-Za-z0-9._-]*)?|\\$home|\\$\\{(?:[~^=]|\\([^)]*\\))*home(?:\\[[^\\]]*\\])?${PARAM_MOD_BODY}|%userprofile%|\\$env:(?:userprofile|home)|\\$\\{env:(?:userprofile|home)\\})\\/|\\/)(.*)$`,
  'i',
);
const OS_HOME_EXTRACT_RE = /^(?:(?:\/System\/Volumes\/Data)?\/(?:Users|home|var\/home)\/[^/]+|[a-z]:\/users\/[^/]+)\/(.+)$/i;
const MAX_SCAN_DEPTH = 32;
const MAX_SYMLINK_HOPS = 40;
const MAX_BRACE_EXPANSIONS = 64;
export const MAX_CWD_CANDIDATES = 16;

function toSlash(p: string): string {
  return p.replace(/\\/g, '/');
}

function safeHomedir(): string {
  try {
    return os.homedir();
  } catch {
    return '';
  }
}

function stripFileUri(raw: string): string {
  if (!/^file:\/\//i.test(raw)) return raw;
  let rest = raw.slice(7);
  const qIdx = rest.search(/[?#]/);
  if (qIdx !== -1) rest = rest.slice(0, qIdx);
  let isUncAuthority = false;
  if (/^localhost(?=\/|$)/i.test(rest)) {
    rest = rest.slice(9);
  } else if (rest !== '' && !rest.startsWith('/') && !/^[A-Za-z](?::|%3a)[\\/]/i.test(rest)) {
    isUncAuthority = true;
  }
  try {
    rest = decodeURIComponent(rest);
  } catch {
    // Preserve raw URI path when percent-encoding is malformed.
  }
  if (isUncAuthority) return `//${rest}`;
  if (/^\/(?:[A-Za-z]:[\\/]|(?:\\\\|\/\/)[?.][\\/]|(?:\\|\/)\?\?[\\/])/.test(rest)) {
    rest = rest.slice(1);
  }
  return rest;
}

function collapseSlashPath(raw: string): string {
  const trimmed = raw.replace(/\/+$/, '');
  if (trimmed === '') return '';
  if (/^\/\/[^/?.\s][^/]*\/[^/]+/.test(trimmed)) {
    const rest = path.posix.normalize(trimmed.slice(2)).replace(/^\/+/, '').replace(/\/+$/, '');
    return rest === '' ? '' : `//${rest}`;
  }
  return path.posix.normalize(trimmed).replace(/\/+$/, '');
}

function isUncLikePath(raw: string): boolean {
  return WIN_EXT_UNC_RE.test(raw) || raw.startsWith('\\\\') || (process.platform === 'win32' && raw.startsWith('//'));
}

function isWindowsStyledPath(raw: string, slashed: string): boolean {
  return (
    raw.includes('\\') ||
    /^[A-Za-z]:[\\/]/.test(slashed) ||
    /^\/\/[^/?.\s][^/]*\/[^/]+/.test(slashed) ||
    /^(?:%userprofile%|\$env:(?:userprofile|home)|\$\{env:(?:userprofile|home)\})(?:\/|$)/i.test(slashed) ||
    /:\$/.test(slashed)
  );
}

function stripNtfsDecorations(slashPath: string): string {
  let root = '';
  let rest = slashPath;
  const m = NTFS_ROOT_RE.exec(slashPath);
  if (m !== null) {
    root = m[1];
    rest = m[2];
  }
  if (rest === '') return slashPath;
  const cleaned = rest.split('/').map((seg) => {
    if (seg === '' || seg === '.' || seg === '..') return seg;
    let s = seg;
    const colon = s.indexOf(':');
    if (colon > 0 && !/^(?:\$env:(?:userprofile|home)|\$\{env:(?:userprofile|home)\})$/i.test(s)) {
      s = s.slice(0, colon);
    }
    const trimmed = s.replace(/[. ]+$/, '');
    return trimmed === '' ? s : trimmed;
  });
  return root + cleaned.join('/');
}

function normalizeWindowsLexicalCandidate(raw: string, cwd: string): string | null {
  const extUnc = WIN_EXT_UNC_RE.exec(raw);
  if (extUnc !== null) {
    const parts = splitSegments(extUnc[1], true);
    if (parts.length < 2) return null;
    return lexicalJoin(`//${parts[0]}/${parts[1]}/`, parts.slice(2));
  }
  const extDrive = WIN_EXT_DRIVE_RE.exec(raw);
  if (extDrive !== null) {
    return lexicalJoin(`${extDrive[1]}/`, splitSegments(extDrive[2] ?? '', true));
  }
  const drive = WIN_DRIVE_RE.exec(raw);
  if (drive !== null) {
    return lexicalJoin(`${drive[1]}/`, splitSegments(drive[2], true));
  }
  const driveRel = WIN_DRIVE_REL_RE.exec(raw);
  if (driveRel !== null && cwd !== '') {
    const parsedCwd = parsePathForWalk(cwd, 'win32');
    if (parsedCwd.kind === 'drive' && parsedCwd.root.toLowerCase() === `${driveRel[1].toLowerCase()}/`) {
      return lexicalJoin(parsedCwd.root, [...parsedCwd.segments, ...splitSegments(driveRel[2], true)]);
    }
    return null;
  }
  if (raw.startsWith('\\\\')) {
    const unc = WIN_UNC_RE.exec(raw);
    if (unc !== null) {
      return lexicalJoin(`//${unc[1]}/${unc[2]}/`, splitSegments(unc[3] ?? '', true));
    }
  }
  if (cwd !== '') {
    const parsedCwd = parsePathForWalk(cwd, 'win32');
    if (parsedCwd.kind === 'drive' || parsedCwd.kind === 'unc') {
      if ((raw.startsWith('\\') && !raw.startsWith('\\\\')) || (raw.startsWith('/') && !raw.startsWith('//'))) {
        if (parsedCwd.kind === 'drive') {
          return lexicalJoin(parsedCwd.root, splitSegments(raw.slice(1), true));
        }
      } else {
        const parsedWinRaw = parsePathForWalk(raw, 'win32');
        if (parsedWinRaw.kind === 'relative') {
          return lexicalJoin(parsedCwd.root, [...parsedCwd.segments, ...parsedWinRaw.segments]);
        }
      }
    }
  }
  return null;
}

function addNormalizedBase(bases: Set<string>, candidate: string): void {
  const norm = collapseSlashPath(toSlash(candidate)).toLowerCase();
  if (norm !== '') bases.add(norm);
}

function collectHomeBases(env: Record<string, string | undefined>): string[] {
  const bases = new Set<string>();
  const rawList = [env.HOME, env.USERPROFILE, safeHomedir()];
  for (const h of rawList) {
    if (typeof h !== 'string' || h.trim() === '') continue;
    addNormalizedBase(bases, h);
    const winLex = normalizeWindowsLexicalCandidate(h, '');
    if (winLex !== null) addNormalizedBase(bases, winLex);
    // Skip live disk probes on UNC home paths so Windows CI never hangs on SMB/NetBIOS lookups.
    if (isUncLikePath(h)) continue;
    let realHit = false;
    try {
      addNormalizedBase(bases, fs.realpathSync(h));
      realHit = true;
    } catch {
      // Home path may be synthetic or non-existent in tests; canonicalize existing ancestors below.
    }
    if (!realHit) {
      try {
        const walked = resolvePathSymlinkAware(h, '', { followFinalSymlink: true });
        if (walked !== '') addNormalizedBase(bases, walked);
      } catch {
        // Ignore looping or unreadable synthetic home values when building home bases.
      }
      if (path.isAbsolute(h)) {
        const tail: string[] = [];
        let cur = path.resolve(h);
        for (;;) {
          const parent = path.dirname(cur);
          if (parent === cur) break;
          tail.unshift(path.basename(cur));
          cur = parent;
          try {
            const realAncestor = fs.realpathSync(cur);
            addNormalizedBase(bases, path.join(realAncestor, ...tail));
            break;
          } catch {
            // Walk up until an existing ancestor is reached.
          }
        }
      }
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

  const collapsed = collapseSlashPath(trimmed);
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

const WIN_EXT_UNC_RE = /^(?:(?:\\\\|\/\/)[.?]|(?:\\|\/)\?\?)[\\/]UNC[\\/](.*)$/i;
const WIN_EXT_DRIVE_RE = /^(?:(?:\\\\|\/\/)[.?]|(?:\\|\/)\?\?)[\\/]([A-Za-z]:)(?:[\\/](.*))?$/;
const WIN_DEVICE_RE = /^(?:(?:\\\\|\/\/)[.?]|(?:\\|\/)\?\?)[\\/]/;
const WIN_UNC_RE = /^(?:\\\\|\/\/)([^\\/]+)[\\/]([^\\/]+)(?:[\\/](.*))?$/;
const WIN_DRIVE_RE = /^([A-Za-z]:)[\\/](.*)$/;
const WIN_DRIVE_REL_RE = /^([A-Za-z]:)(.*)$/;

type PathKind = 'device' | 'unc' | 'drive' | 'drive-relative' | 'posix' | 'relative';
type RootKind = 'unc' | 'drive' | 'posix';

interface ParsedPath {
  kind: PathKind;
  root: string;
  segments: string[];
}

export interface ResolvePathOptions {
  followFinalSymlink?: boolean;
  platform?: NodeJS.Platform;
}

export interface SymlinkWalkResult {
  resolved: string;
  intermediates: string[];
  fullIntermediates: string[];
}

function splitSegments(rest: string, winSep: boolean): string[] {
  return rest.split(winSep ? /[\\/]+/ : /\/+/).filter((s) => s !== '');
}

function parsePathForWalk(raw: string, platform: NodeJS.Platform): ParsedPath {
  if (platform !== 'win32') {
    if (raw.startsWith('/')) {
      return { kind: 'posix', root: '/', segments: splitSegments(raw.replace(/^\/+/, ''), false) };
    }
    return { kind: 'relative', root: '', segments: splitSegments(raw, false) };
  }

  const extUnc = WIN_EXT_UNC_RE.exec(raw);
  if (extUnc !== null) {
    const parts = splitSegments(extUnc[1], true);
    if (parts.length < 2) return { kind: 'device', root: '', segments: [] };
    return { kind: 'unc', root: `//${parts[0]}/${parts[1]}/`, segments: parts.slice(2) };
  }

  const extDrive = WIN_EXT_DRIVE_RE.exec(raw);
  if (extDrive !== null) {
    return { kind: 'drive', root: `${extDrive[1]}/`, segments: splitSegments(extDrive[2] ?? '', true) };
  }

  if (WIN_DEVICE_RE.test(raw)) {
    return { kind: 'device', root: '', segments: [] };
  }

  if (raw.startsWith('\\\\') || raw.startsWith('//')) {
    const unc = WIN_UNC_RE.exec(raw);
    if (unc === null) return { kind: 'device', root: '', segments: [] };
    return { kind: 'unc', root: `//${unc[1]}/${unc[2]}/`, segments: splitSegments(unc[3] ?? '', true) };
  }

  const drive = WIN_DRIVE_RE.exec(raw);
  if (drive !== null) {
    return { kind: 'drive', root: `${drive[1]}/`, segments: splitSegments(drive[2], true) };
  }
  const driveRel = WIN_DRIVE_REL_RE.exec(raw);
  if (driveRel !== null) {
    return { kind: 'drive-relative', root: `${driveRel[1]}/`, segments: splitSegments(driveRel[2], true) };
  }

  if (raw.startsWith('/') || raw.startsWith('\\')) {
    return { kind: 'posix', root: '/', segments: splitSegments(raw.replace(/^[\\/]+/, ''), true) };
  }

  return { kind: 'relative', root: '', segments: splitSegments(raw, true) };
}

function lexicalJoin(root: string, segs: readonly string[]): string {
  const out: string[] = [];
  for (const seg of segs) {
    if (seg === '' || seg === '.') continue;
    if (seg === '..') {
      if (out.length > 0 && out[out.length - 1] !== '..') out.pop();
      else if (root === '') out.push('..');
    } else {
      out.push(seg);
    }
  }
  if (root === '') return out.length === 0 ? '.' : out.join('/');
  return root + out.join('/');
}

function buildSlashPath(root: string, segs: readonly string[]): string {
  return segs.length === 0 ? root : root + segs.join('/');
}

function toFsPath(root: string, kind: RootKind, segs: readonly string[], platform: NodeJS.Platform): string {
  const joined = buildSlashPath(root, segs);
  return platform === 'win32' && (kind === 'drive' || kind === 'unc') ? joined.replaceAll('/', '\\') : joined;
}

/**
 * Component-wise symlink-aware path canonicalizer returning both the final
 * resolved path and every intermediate path seen immediately before symlink
 * expansion. Anchored strictly to `cwd` (zero `process.cwd()` fallback) and
 * fails closed with a `REQ-HRN-071` error on loops, unreadable links, or
 * chains exceeding `MAX_SYMLINK_HOPS`.
 */
export function resolvePathSymlinkAwareWithTrace(rawPath: string, cwd = '', options: ResolvePathOptions = {}): SymlinkWalkResult {
  if (rawPath === '') return { resolved: '', intermediates: [], fullIntermediates: [] };
  const platform = options.platform ?? process.platform;
  const followFinalSymlink = options.followFinalSymlink ?? true;
  const intermediates: string[] = [];
  const fullIntermediates: string[] = [];

  const parsedRaw = parsePathForWalk(rawPath, platform);
  if (parsedRaw.kind === 'device') return { resolved: toSlash(rawPath), intermediates, fullIntermediates };

  let kind: RootKind;
  let root: string;
  let queue: string[];

  if (parsedRaw.kind === 'relative') {
    if (cwd === '') return { resolved: toSlash(rawPath), intermediates, fullIntermediates };
    const parsedCwd = parsePathForWalk(cwd, platform);
    if (parsedCwd.kind === 'relative' || parsedCwd.kind === 'device' || parsedCwd.kind === 'drive-relative') {
      return { resolved: toSlash(rawPath), intermediates, fullIntermediates };
    }
    kind = parsedCwd.kind;
    root = parsedCwd.root;
    queue = [...parsedCwd.segments, ...parsedRaw.segments];
  } else if (parsedRaw.kind === 'drive-relative') {
    if (cwd === '') return { resolved: toSlash(rawPath), intermediates, fullIntermediates };
    const parsedCwd = parsePathForWalk(cwd, platform);
    if (parsedCwd.kind !== 'drive' || parsedCwd.root.toLowerCase() !== parsedRaw.root.toLowerCase()) {
      return { resolved: toSlash(rawPath), intermediates, fullIntermediates };
    }
    kind = 'drive';
    root = parsedCwd.root;
    queue = [...parsedCwd.segments, ...parsedRaw.segments];
  } else if (parsedRaw.kind === 'posix' && platform === 'win32' && cwd !== '') {
    const parsedCwd = parsePathForWalk(cwd, platform);
    if (parsedCwd.kind === 'drive') {
      kind = 'drive';
      root = parsedCwd.root;
      queue = [...parsedRaw.segments];
    } else {
      kind = 'posix';
      root = parsedRaw.root;
      queue = [...parsedRaw.segments];
    }
  } else {
    kind = parsedRaw.kind;
    root = parsedRaw.root;
    queue = [...parsedRaw.segments];
  }

  // Skip live disk probes on Windows UNC paths (kind === 'unc') so synthetic or
  // unreachable UNC hosts never trigger blocking SMB/NetBIOS timeouts.
  const canProbeKind = (k: RootKind): boolean => platform === process.platform && (platform === 'win32' ? k === 'drive' : k === 'posix');

  const stack: string[] = [];
  const seen = new Set<string>();
  let hops = 0;

  while (queue.length > 0) {
    const seg = queue.shift() as string;
    if (seg === '' || seg === '.') continue;
    if (seg === '..') {
      if (stack.length > 0) stack.pop();
      continue;
    }

    const hasRealTail = queue.some((s) => s !== '' && s !== '.');
    if (!followFinalSymlink && !hasRealTail) {
      stack.push(seg);
      break;
    }

    if (!canProbeKind(kind)) {
      stack.push(seg);
      continue;
    }

    const candidateSegs = [...stack, seg];
    const fsCandidate = toFsPath(root, kind, candidateSegs, platform);
    let st: fs.Stats;
    try {
      st = fs.lstatSync(fsCandidate);
    } catch (err) {
      const code = (err as NodeJS.ErrnoException | null)?.code;
      if (code === 'ELOOP') {
        throw new Error('symlink resolution loop detected (REQ-HRN-071)');
      }
      if (code === 'ENOENT' || code === 'ENOTDIR' || code === 'EACCES' || code === 'EPERM' || code === 'EINVAL' || code === 'ENAMETOOLONG') {
        // Component does not exist, parent is not a directory, or path cannot be stat'd lexically.
        stack.push(seg);
        continue;
      }
      throw new Error('path stat failure during symlink resolution (REQ-HRN-071)');
    }

    if (!st.isSymbolicLink()) {
      stack.push(seg);
      continue;
    }

    const candSlash = buildSlashPath(root, candidateSegs);
    intermediates.push(candSlash);
    if (queue.length > 0) {
      const fullPath = buildSlashPath(root, [...candidateSegs, ...queue]);
      intermediates.push(fullPath);
      const collapsedFull = lexicalJoin(root, [...candidateSegs, ...queue]);
      if (collapsedFull !== '') fullIntermediates.push(collapsedFull);
    } else {
      fullIntermediates.push(candSlash);
    }

    const rawKey = `${candSlash}\0${queue.join('/')}`;
    const stateKey = platform === 'win32' ? rawKey.toLowerCase() : rawKey;
    if (seen.has(stateKey)) {
      throw new Error('symlink resolution loop detected (REQ-HRN-071)');
    }
    hops += 1;
    if (hops > MAX_SYMLINK_HOPS) {
      throw new Error(`symlink resolution exceeded ${MAX_SYMLINK_HOPS} hops (REQ-HRN-071)`);
    }
    seen.add(stateKey);

    let linkTarget: string;
    try {
      linkTarget = fs.readlinkSync(fsCandidate);
    } catch {
      throw new Error('unreadable symlink during credential path resolution (REQ-HRN-071)');
    }

    const parsedTarget = parsePathForWalk(linkTarget, platform);
    if (parsedTarget.kind === 'device') return { resolved: toSlash(linkTarget), intermediates, fullIntermediates };
    if (parsedTarget.kind === 'drive' || parsedTarget.kind === 'unc') {
      kind = parsedTarget.kind;
      root = parsedTarget.root;
      stack.length = 0;
    } else if (parsedTarget.kind === 'drive-relative') {
      if (kind !== 'drive' || root.toLowerCase() !== parsedTarget.root.toLowerCase()) {
        return { resolved: toSlash(linkTarget), intermediates, fullIntermediates };
      }
    } else if (parsedTarget.kind === 'posix') {
      if (platform === 'win32' && kind === 'drive') {
        stack.length = 0;
      } else {
        kind = 'posix';
        root = parsedTarget.root;
        stack.length = 0;
      }
    }
    if (parsedTarget.segments.length > 0) {
      queue.unshift(...parsedTarget.segments);
    }
  }

  return { resolved: buildSlashPath(root, stack), intermediates, fullIntermediates };
}

/**
 * Component-wise symlink-aware path canonicalizer anchored strictly to `cwd`
 * (zero `process.cwd()` fallback). Expands symlinks before collapsing `..` and
 * fails closed with a `REQ-HRN-071` error on loops, unreadable links, or chains
 * exceeding `MAX_SYMLINK_HOPS`.
 */
export function resolvePathSymlinkAware(rawPath: string, cwd = '', options: ResolvePathOptions = {}): string {
  return resolvePathSymlinkAwareWithTrace(rawPath, cwd, options).resolved;
}

function collectCurrentUserNames(env: Record<string, string | undefined>, home: string): Set<string> {
  const names = new Set<string>();
  const add = (v: string | undefined): void => {
    const t = v?.trim().toLowerCase() ?? '';
    if (t !== '') names.add(t);
  };
  add(env.USER);
  add(env.LOGNAME);
  add(env.USERNAME);
  if (home !== '') {
    const base = path.posix.basename(toSlash(home).replace(/\/+$/, ''));
    if (base !== '' && base !== '/' && base !== '.' && base !== '..') add(base);
  }
  return names;
}

function expandHomeVar(slashed: string, env: Record<string, string | undefined>): string | null {
  const m = HOME_VAR_PREFIX_RE.exec(slashed);
  if (m !== null) {
    const preferWin = /^(?:%userprofile%|\$env:userprofile|\$\{env:userprofile\})/i.test(slashed);
    const home = (preferWin ? env.USERPROFILE || env.HOME || safeHomedir() : env.HOME || env.USERPROFILE || safeHomedir())?.trim() ?? '';
    if (home === '') return null;
    const base = toSlash(home).replace(/\/+$/, '');
    return m[1] ? `${base}/${m[1]}` : base;
  }
  const userMatch = TILDE_USER_PREFIX_RE.exec(slashed);
  if (userMatch !== null) {
    const home = (env.HOME || env.USERPROFILE || safeHomedir())?.trim() ?? '';
    if (home === '') return null;
    const currentUsers = collectCurrentUserNames(env, home);
    if (currentUsers.has(userMatch[1].toLowerCase())) {
      const base = toSlash(home).replace(/\/+$/, '');
      return userMatch[2] ? `${base}/${userMatch[2]}` : base;
    }
  }
  return null;
}

function findMatchingParamClose(text: string, openDollar: number): number {
  let depth = 1;
  for (let i = openDollar + 2; i < text.length; i++) {
    const c = text[i];
    if (c === '\\' && i + 1 < text.length) {
      i += 1;
      continue;
    }
    if (c === '{') {
      depth += 1;
    } else if (c === '}') {
      depth -= 1;
      if (depth === 0) return i;
    }
  }
  return -1;
}

function parseParamOperand(inner: string): { op: string; word: string } | null {
  const lhsM = /^(?:[~^=]|\([^)]*\))*(?:[A-Za-z_][A-Za-z0-9_]*|\d+|[@#*$?!-])(?:\[[^\]]*\])?/.exec(inner);
  if (lhsM === null) return null;
  const rest = inner.slice(lhsM[0].length);
  if (rest.startsWith(':-') || rest.startsWith(':+') || rest.startsWith(':=')) {
    return { op: rest.slice(0, 2), word: rest.slice(2) };
  }
  if (rest.startsWith('-') || rest.startsWith('+') || rest.startsWith('=')) {
    return { op: rest[0], word: rest.slice(1) };
  }
  return null;
}

function expandParamExprs(text: string, limit = MAX_BRACE_EXPANSIONS): string[] {
  if (!text.includes('${')) return [text];
  const out: string[] = [];
  const seen = new Set<string>();

  const recurse = (cur: string, scanStart: number, depth: number): void => {
    if (depth > limit) {
      throw new Error(`parameter expansion exceeded ${limit}-item limit (REQ-HRN-071)`);
    }
    let foundOpen = -1;
    let foundClose = -1;
    let foundParsed: { op: string; word: string } | null = null;
    for (let i = scanStart; i < cur.length - 1; i++) {
      if (cur[i] === '\\' && i + 1 < cur.length) {
        i += 1;
        continue;
      }
      if (cur[i] === '$' && cur[i + 1] === '{') {
        const close = findMatchingParamClose(cur, i);
        if (close !== -1) {
          const parsed = parseParamOperand(cur.slice(i + 2, close));
          if (parsed !== null) {
            foundOpen = i;
            foundClose = close;
            foundParsed = parsed;
            break;
          }
        }
      }
    }

    if (foundOpen === -1 || foundParsed === null) {
      if (!seen.has(cur)) {
        if (out.length >= limit) {
          throw new Error(`parameter expansion exceeded ${limit}-item limit (REQ-HRN-071)`);
        }
        seen.add(cur);
        out.push(cur);
      }
      return;
    }

    const prefix = cur.slice(0, foundOpen);
    const suffix = cur.slice(foundClose + 1);
    const { op, word } = foundParsed;

    recurse(cur, foundClose + 1, depth + 1);
    recurse(prefix + word + suffix, foundOpen, depth + 1);
    if (word.length >= 2 && ((word.startsWith('"') && word.endsWith('"')) || (word.startsWith("'") && word.endsWith("'")))) {
      recurse(prefix + word.slice(1, -1) + suffix, foundOpen, depth + 1);
    }
    if ((op === ':+' || op === '+') && word !== '') {
      recurse(prefix + suffix, foundOpen, depth + 1);
    }
  };

  recurse(text, 0, 0);
  return out;
}

export function matchCredentialPath(rawPath: string, env: Record<string, string | undefined> = {}, cwd = ''): string | null {
  if (rawPath === '') return null;
  const trimmedRaw = rawPath.trim();
  const cleaned = stripFileUri(trimmedRaw);
  const untrimmedCleaned = rawPath !== trimmedRaw ? stripFileUri(rawPath) : '';
  if (cleaned === '' && untrimmedCleaned === '') return null;
  const homeBases = collectHomeBases(env);
  const candidates = new Set<string>();

  const addCandidate = (cand: string, allowNtfsStrip: boolean): void => {
    if (cand === '') return;
    candidates.add(cand);
    if (allowNtfsStrip) {
      const stripped = stripNtfsDecorations(cand);
      if (stripped !== cand) candidates.add(stripped);
    }
  };

  const inspectCleaned = (variant: string): void => {
    if (variant === '') return;
    const slashed = toSlash(variant);
    const winStyled = process.platform === 'win32' || isWindowsStyledPath(variant, slashed);
    addCandidate(slashed, winStyled);

    const winLex = normalizeWindowsLexicalCandidate(variant, cwd);
    if (winLex !== null) {
      addCandidate(winLex, true);
    }

    const expandedHome = expandHomeVar(slashed, env);
    if (expandedHome !== null) {
      addCandidate(expandedHome, winStyled || isWindowsStyledPath(expandedHome, expandedHome));
      const walk = resolvePathSymlinkAwareWithTrace(expandedHome, cwd, { followFinalSymlink: true });
      for (const inter of walk.intermediates) addCandidate(inter, process.platform === 'win32');
      addCandidate(walk.resolved, winStyled || isWindowsStyledPath(walk.resolved, walk.resolved));
    }

    // Always walk the literal cleaned path anchored to cwd (even when expandedHome matched),
    // so POSIX directory symlinks literally named "$HOME" or "~" cannot bypass credential checks.
    const parsedRaw = parsePathForWalk(variant, process.platform);
    if (expandedHome === null && parsedRaw.kind === 'relative' && cwd !== '') {
      const parsedCwd = parsePathForWalk(cwd, process.platform);
      if (parsedCwd.kind !== 'relative' && parsedCwd.kind !== 'device' && parsedCwd.kind !== 'drive-relative') {
        addCandidate(lexicalJoin(parsedCwd.root, [...parsedCwd.segments, ...parsedRaw.segments]), winStyled);
      }
    }
    const literalWalk = resolvePathSymlinkAwareWithTrace(variant, cwd, { followFinalSymlink: true });
    for (const inter of literalWalk.intermediates) addCandidate(inter, process.platform === 'win32');
    addCandidate(literalWalk.resolved, winStyled || isWindowsStyledPath(literalWalk.resolved, literalWalk.resolved));
  };

  if (cleaned !== '') {
    for (const paramVariant of expandParamExprs(cleaned)) {
      inspectCleaned(paramVariant);
    }
  }

  // On POSIX, leading/trailing spaces are valid filename characters; also expand and walk the
  // untrimmed path so home-anchored and cwd-relative symlinks like "~/sym " or "sym " resolve.
  if (untrimmedCleaned !== '' && untrimmedCleaned !== cleaned) {
    for (const paramVariant of expandParamExprs(untrimmedCleaned)) {
      inspectCleaned(paramVariant);
    }
  }

  for (const cand of candidates) {
    const hit = checkNormalizedPath(cand, homeBases);
    if (hit !== null) return hit;
  }
  return null;
}

export interface CharUnit {
  ch: string;
  unquoted: boolean;
}

export interface ShellToken {
  raw: string;
  posix: string;
  hasUnquotedBrace: boolean;
  rawUnits: CharUnit[];
  posixUnits: CharUnit[];
  role: 'arg' | 'redir-in' | 'redir-out' | 'redir-rw' | 'here-string';
}

function unitsHaveUnquotedBrace(units: readonly CharUnit[]): boolean {
  for (let i = 0; i < units.length; i++) {
    if (units[i].unquoted && units[i].ch === '{' && (i === 0 || !(units[i - 1].unquoted && units[i - 1].ch === '$'))) {
      return true;
    }
  }
  return false;
}

export function sliceShellToken(tok: ShellToken, posixStart: number, rawStart = posixStart): ShellToken {
  const posixUnits = tok.posixUnits.slice(posixStart);
  const rawUnits = tok.rawUnits.slice(rawStart);
  return {
    raw: unitsToString(rawUnits),
    posix: unitsToString(posixUnits),
    hasUnquotedBrace: unitsHaveUnquotedBrace(posixUnits),
    rawUnits,
    posixUnits,
    role: tok.role,
  };
}

export function sliceAfterPrefix(tok: ShellToken, posixStart: number, prefix: string): ShellToken {
  if (tok.raw.startsWith(prefix)) return sliceShellToken(tok, posixStart, posixStart);
  const posixUnits = tok.posixUnits.slice(posixStart);
  const text = unitsToString(posixUnits);
  return {
    raw: text,
    posix: text,
    hasUnquotedBrace: unitsHaveUnquotedBrace(posixUnits),
    rawUnits: posixUnits,
    posixUnits,
    role: tok.role,
  };
}

export function makeLiteralToken(val: string, role: ShellToken['role'] = 'arg'): ShellToken {
  const units = stringToQuotedUnits(val);
  return { raw: val, posix: val, hasUnquotedBrace: false, rawUnits: units, posixUnits: units, role };
}

export type CommandEntry =
  | { kind: 'segment'; tokens: ShellToken[]; separator: string; nestedCommands: string[] }
  | { kind: 'push-subshell' }
  | { kind: 'pop-subshell' };

function decodeAnsiCQuoted(text: string, start: number): { value: string; nextIndex: number } {
  let out = '';
  let i = start;
  while (i < text.length) {
    const c = text[i];
    if (c === "'") return { value: out, nextIndex: i };
    if (c === '\\' && i + 1 < text.length) {
      const next = text[i + 1];
      if (next === 'a') [out, i] = [out + '\x07', i + 2];
      else if (next === 'b') [out, i] = [out + '\b', i + 2];
      else if (next === 'e' || next === 'E') [out, i] = [out + '\x1b', i + 2];
      else if (next === 'f') [out, i] = [out + '\f', i + 2];
      else if (next === 'n') [out, i] = [out + '\n', i + 2];
      else if (next === 'r') [out, i] = [out + '\r', i + 2];
      else if (next === 't') [out, i] = [out + '\t', i + 2];
      else if (next === 'v') [out, i] = [out + '\v', i + 2];
      else if (next === '\\' || next === "'" || next === '"' || next === '?') [out, i] = [out + next, i + 2];
      else if (next === 'x') {
        const hex = /^[0-9a-fA-F]{1,2}/.exec(text.slice(i + 2))?.[0];
        if (hex) [out, i] = [out + String.fromCharCode(Number.parseInt(hex, 16)), i + 2 + hex.length];
        else [out, i] = [out + '\\x', i + 2];
      } else if (next === 'u' || next === 'U') {
        const maxLen = next === 'u' ? 4 : 8;
        const hex = new RegExp(`^[0-9a-fA-F]{1,${maxLen}}`).exec(text.slice(i + 2))?.[0];
        const cp = hex ? Number.parseInt(hex, 16) : Number.NaN;
        if (hex && cp >= 0 && cp <= 0x10ffff) [out, i] = [out + String.fromCodePoint(cp), i + 2 + hex.length];
        else [out, i] = [out + `\\${next}`, i + 2];
      } else if (next >= '0' && next <= '7') {
        const oct = /^[0-7]{1,3}/.exec(text.slice(i + 1))?.[0] as string;
        [out, i] = [out + String.fromCharCode(Number.parseInt(oct, 8) & 0xff), i + 1 + oct.length];
      } else if (next === 'c' && i + 2 < text.length) {
        [out, i] = [out + String.fromCharCode(text.charCodeAt(i + 2) & 0x1f), i + 3];
      } else {
        [out, i] = [out + '\\' + next, i + 2];
      }
    } else {
      out += c;
      i += 1;
    }
  }
  return { value: out, nextIndex: text.length - 1 };
}

function unitsToString(units: readonly CharUnit[]): string {
  let out = '';
  for (const u of units) out += u.ch;
  return out;
}

function stringToQuotedUnits(s: string): CharUnit[] {
  const out: CharUnit[] = [];
  for (let i = 0; i < s.length; i++) out.push({ ch: s[i], unquoted: false });
  return out;
}

function expandBraceSequence(body: readonly CharUnit[], limit: number): CharUnit[][] | null {
  if (body.length < 4) return null;
  for (const u of body) {
    if (!u.unquoted) return null;
  }
  const text = unitsToString(body);
  const intMatch = /^(-?\d+)\.\.(-?\d+)(?:\.\.(-?\d+))?$/.exec(text);
  if (intMatch !== null) {
    const startStr = intMatch[1];
    const endStr = intMatch[2];
    const stepStr = intMatch[3];
    const start = BigInt(startStr);
    const end = BigInt(endStr);
    const rawStep = stepStr === undefined ? 1n : BigInt(stepStr);
    const step = rawStep === 0n ? 1n : rawStep < 0n ? -rawStep : rawStep;
    const diff = end >= start ? end - start : start - end;
    const count = diff / step + 1n;
    if (count > BigInt(limit)) {
      throw new Error(`brace expansion exceeded ${limit}-item limit (REQ-HRN-071)`);
    }
    const zeroPadded = (/^-?0\d/.test(startStr) || /^-?0\d/.test(endStr)) && Math.max(startStr.length, endStr.length) > 1;
    const padWidth = zeroPadded ? Math.max(startStr.length, endStr.length) : 0;
    const dir = end >= start ? step : -step;
    const items: CharUnit[][] = [];
    for (let cur = start; dir > 0n ? cur <= end : cur >= end; cur += dir) {
      let formatted = cur.toString();
      if (padWidth > 0) {
        if (formatted.startsWith('-')) {
          formatted = '-' + formatted.slice(1).padStart(padWidth - 1, '0');
        } else {
          formatted = formatted.padStart(padWidth, '0');
        }
      }
      items.push(stringToQuotedUnits(formatted));
    }
    return items;
  }

  const charMatch = /^([\x21-\x7e])\.\.([\x21-\x7e])(?:\.\.(-?\d+))?$/.exec(text);
  if (charMatch !== null) {
    const startCode = charMatch[1].charCodeAt(0);
    const endCode = charMatch[2].charCodeAt(0);
    const rawStep = charMatch[3] === undefined ? 1 : Number.parseInt(charMatch[3], 10);
    const step = !Number.isFinite(rawStep) || rawStep === 0 ? 1 : Math.abs(rawStep);
    const count = Math.floor(Math.abs(endCode - startCode) / step) + 1;
    if (count > limit) {
      throw new Error(`brace expansion exceeded ${limit}-item limit (REQ-HRN-071)`);
    }
    const dir = endCode >= startCode ? step : -step;
    const items: CharUnit[][] = [];
    for (let code = startCode; dir > 0 ? code <= endCode : code >= endCode; code += dir) {
      items.push([{ ch: String.fromCharCode(code), unquoted: false }]);
    }
    return items;
  }
  return null;
}

function expandBracesUnits(units: readonly CharUnit[], limit = MAX_BRACE_EXPANSIONS): string[] {
  const out: string[] = [];

  const recurse = (cur: readonly CharUnit[], depth: number): void => {
    if (depth > limit) {
      throw new Error(`brace expansion exceeded ${limit}-item limit (REQ-HRN-071)`);
    }
    let open = -1;
    let close = -1;
    let items: CharUnit[][] = [];

    for (let i = 0; i < cur.length; i++) {
      if (cur[i].unquoted && cur[i].ch === '{' && (i === 0 || !(cur[i - 1].unquoted && cur[i - 1].ch === '$'))) {
        let braceDepth = 0;
        let startItem = i + 1;
        const parts: CharUnit[][] = [];
        let matchedClose = -1;
        for (let j = i; j < cur.length; j++) {
          if (cur[j].unquoted && cur[j].ch === '{') {
            braceDepth += 1;
          } else if (cur[j].unquoted && cur[j].ch === '}') {
            braceDepth -= 1;
            if (braceDepth === 0) {
              parts.push(cur.slice(startItem, j));
              matchedClose = j;
              break;
            }
          } else if (cur[j].unquoted && cur[j].ch === ',' && braceDepth === 1) {
            parts.push(cur.slice(startItem, j));
            startItem = j + 1;
          }
        }
        if (matchedClose !== -1) {
          if (parts.length >= 2) {
            if (parts.length > limit) {
              throw new Error(`brace expansion exceeded ${limit}-item limit (REQ-HRN-071)`);
            }
            open = i;
            close = matchedClose;
            items = parts;
            break;
          }
          if (parts.length === 1) {
            const seq = expandBraceSequence(parts[0], limit);
            if (seq !== null) {
              open = i;
              close = matchedClose;
              items = seq;
              break;
            }
          }
        }
      }
    }

    if (open === -1) {
      if (out.length >= limit) {
        throw new Error(`brace expansion exceeded ${limit}-item limit (REQ-HRN-071)`);
      }
      out.push(unitsToString(cur));
      return;
    }

    const prefix = cur.slice(0, open);
    const suffix = cur.slice(close + 1);
    for (const item of items) {
      if (out.length >= limit) {
        throw new Error(`brace expansion exceeded ${limit}-item limit (REQ-HRN-071)`);
      }
      recurse([...prefix, ...item, ...suffix], depth + 1);
    }
  };

  recurse(units, 0);
  return out;
}

function extractBacktick(text: string, start: number, inDoubleQuotes: boolean): { value: string; nextIndex: number } {
  let out = '';
  let i = start;
  while (i < text.length) {
    const c = text[i];
    if (c === '`') return { value: out, nextIndex: i };
    if (c === '\\' && i + 1 < text.length) {
      const next = text[i + 1];
      if (next === '`' || next === '\\' || next === '$' || (inDoubleQuotes && next === '"')) {
        out += next;
        i += 2;
        continue;
      }
    }
    out += c;
    i += 1;
  }
  return { value: out, nextIndex: text.length - 1 };
}

type CaseParseState = 'await_word' | 'await_in' | 'pattern' | 'body';

interface CaseFrame {
  state: CaseParseState;
  braceDelimited: boolean;
  bodyBraceDepth: number;
}

interface DqParamFrame {
  inInnerDq: boolean;
}

interface ParenFrame {
  quote: '"' | "'" | null;
  dqParamStack: DqParamFrame[];
  unquotedParamDepth: number;
  caseStack: CaseFrame[];
  atCmdStart: boolean;
  afterFunction: number;
  wordBuf: string;
  hasWord: boolean;
  wordQuoted: boolean;
}

const CMD_START_KEYWORDS = new Set(['if', 'then', 'elif', 'else', 'do', 'while', 'until', '!', '{', 'time', 'coproc']);

function makeParenFrame(): ParenFrame {
  return {
    quote: null,
    dqParamStack: [],
    unquotedParamDepth: 0,
    caseStack: [],
    atCmdStart: true,
    afterFunction: 0,
    wordBuf: '',
    hasWord: false,
    wordQuoted: false,
  };
}

function flushParenWord(frame: ParenFrame): void {
  if (!frame.hasWord) return;
  const word = frame.wordBuf;
  const unquoted = !frame.wordQuoted;
  const topCase = frame.caseStack.length > 0 ? frame.caseStack[frame.caseStack.length - 1] : undefined;

  if (topCase?.state === 'await_word') {
    topCase.state = 'await_in';
    frame.atCmdStart = false;
  } else if (topCase?.state === 'await_in') {
    if (unquoted && word === 'in') {
      topCase.state = 'pattern';
      topCase.braceDelimited = false;
    } else if (unquoted && word === '{') {
      topCase.state = 'pattern';
      topCase.braceDelimited = true;
    }
    frame.atCmdStart = false;
  } else if (topCase?.state === 'pattern') {
    if (unquoted && ((topCase.braceDelimited && word === '}') || (!topCase.braceDelimited && word === 'esac'))) {
      frame.caseStack.pop();
      frame.atCmdStart = false;
    }
  } else if (topCase?.state === 'body' && frame.atCmdStart && unquoted && word === '{') {
    topCase.bodyBraceDepth += 1;
    frame.atCmdStart = true;
  } else if (topCase?.state === 'body' && frame.atCmdStart && unquoted && word === '}') {
    if (topCase.bodyBraceDepth > 0) {
      topCase.bodyBraceDepth -= 1;
    } else if (topCase.braceDelimited) {
      frame.caseStack.pop();
    }
    frame.atCmdStart = false;
  } else if (topCase?.state === 'body' && frame.atCmdStart && unquoted && !topCase.braceDelimited && word === 'esac') {
    frame.caseStack.pop();
    frame.atCmdStart = false;
  } else if (frame.afterFunction > 0) {
    if (unquoted && word === '{') {
      if (topCase?.state === 'body') topCase.bodyBraceDepth += 1;
      frame.afterFunction = 0;
      frame.atCmdStart = true;
    } else if (frame.afterFunction === 1) {
      frame.afterFunction = 2;
      frame.atCmdStart = false;
    } else {
      frame.afterFunction = 0;
      frame.atCmdStart = false;
    }
  } else if (frame.atCmdStart) {
    if (unquoted && word === 'case') {
      frame.caseStack.push({ state: 'await_word', braceDelimited: false, bodyBraceDepth: 0 });
      frame.atCmdStart = false;
    } else if (unquoted && word === 'function') {
      frame.afterFunction = 1;
      frame.atCmdStart = false;
    } else if (unquoted && CMD_START_KEYWORDS.has(word)) {
      frame.atCmdStart = true;
    } else {
      frame.atCmdStart = false;
    }
  }

  frame.wordBuf = '';
  frame.hasWord = false;
  frame.wordQuoted = false;
}

function extractArithParen(text: string, start: number): { value: string; nextIndex: number; nested: string[] } {
  const nested: string[] = [];
  let parenDepth = 0;
  let i = start;
  while (i < text.length) {
    const c = text[i];
    if (c === '\\' && i + 1 < text.length) {
      i += 2;
      continue;
    }
    if (c === "'" || c === '"') {
      const q = c;
      i += 1;
      while (i < text.length && text[i] !== q) {
        if (q === '"' && text[i] === '\\' && i + 1 < text.length) {
          i += 2;
        } else if (q === '"' && text[i] === '$' && text[i + 1] === '(') {
          const sub = extractDollarParen(text, i + 2);
          if (sub.value.trim() !== '') nested.push(sub.value);
          i = sub.nextIndex + 1;
        } else if (q === '"' && text[i] === '`') {
          const bt = extractBacktick(text, i + 1, true);
          if (bt.value.trim() !== '') nested.push(bt.value);
          i = bt.nextIndex + 1;
        } else {
          i += 1;
        }
      }
      if (i < text.length) i += 1;
      continue;
    }
    if (c === '$' && text[i + 1] === '(') {
      if (text[i + 2] === '(') {
        const inner = extractArithParen(text, i + 3);
        nested.push(...inner.nested);
        i = inner.nextIndex + 1;
        continue;
      }
      const sub = extractDollarParen(text, i + 2);
      if (sub.value.trim() !== '') nested.push(sub.value);
      i = sub.nextIndex + 1;
      continue;
    }
    if (c === '`') {
      const bt = extractBacktick(text, i + 1, false);
      if (bt.value.trim() !== '') nested.push(bt.value);
      i = bt.nextIndex + 1;
      continue;
    }
    if (c === '(') {
      parenDepth += 1;
      i += 1;
      continue;
    }
    if (c === ')') {
      if (parenDepth === 0 && text[i + 1] === ')') {
        return { value: text.slice(start, i), nextIndex: i + 1, nested };
      }
      if (parenDepth > 0) parenDepth -= 1;
      i += 1;
      continue;
    }
    i += 1;
  }
  return { value: text.slice(start), nextIndex: text.length - 1, nested };
}

function extractDollarParen(text: string, start: number): { value: string; nextIndex: number } {
  const frames: ParenFrame[] = [makeParenFrame()];
  let i = start;
  while (i < text.length) {
    const top = frames[frames.length - 1];
    const c = text[i];
    if (top.quote === "'") {
      if (c === "'") top.quote = null;
      i += 1;
      continue;
    }
    if (top.quote === '"') {
      if (top.dqParamStack.length > 0) {
        const pFrame = top.dqParamStack[top.dqParamStack.length - 1];
        if (c === '\\' && i + 1 < text.length) {
          i += 2;
        } else if (c === '"') {
          pFrame.inInnerDq = !pFrame.inInnerDq;
          i += 1;
        } else if (c === '$' && text[i + 1] === '{') {
          top.dqParamStack.push({ inInnerDq: false });
          i += 2;
        } else if (c === '$' && text[i + 1] === '(' && text[i + 2] === '(') {
          const arith = extractArithParen(text, i + 3);
          i = arith.nextIndex + 1;
        } else if (c === '$' && text[i + 1] === '(') {
          frames.push(makeParenFrame());
          i += 2;
        } else if (c === '`') {
          const bt = extractBacktick(text, i + 1, true);
          i = bt.nextIndex + 1;
        } else if (c === '}' && !pFrame.inInnerDq) {
          top.dqParamStack.pop();
          i += 1;
        } else {
          i += 1;
        }
      } else if (c === '"') {
        top.quote = null;
        i += 1;
      } else if (c === '\\' && i + 1 < text.length) {
        i += 2;
      } else if (c === '$' && text[i + 1] === '{') {
        top.dqParamStack.push({ inInnerDq: false });
        i += 2;
      } else if (c === '$' && text[i + 1] === '(') {
        frames.push(makeParenFrame());
        i += 2;
      } else if (c === '`') {
        const bt = extractBacktick(text, i + 1, true);
        i = bt.nextIndex + 1;
      } else {
        i += 1;
      }
      continue;
    }
    if (top.unquotedParamDepth > 0) {
      if (c === '\\' && i + 1 < text.length) {
        i += 2;
      } else if (c === '$' && text[i + 1] === "'") {
        const decoded = decodeAnsiCQuoted(text, i + 2);
        i = decoded.nextIndex + 1;
      } else if (c === '"' || c === "'") {
        top.quote = c;
        i += 1;
      } else if (c === '`') {
        const bt = extractBacktick(text, i + 1, false);
        i = bt.nextIndex + 1;
      } else if (c === '$' && text[i + 1] === '{') {
        top.unquotedParamDepth += 1;
        i += 2;
      } else if (c === '{') {
        top.unquotedParamDepth += 1;
        i += 1;
      } else if (c === '}') {
        top.unquotedParamDepth -= 1;
        i += 1;
      } else if (c === '$' && text[i + 1] === '(' && text[i + 2] === '(') {
        const arith = extractArithParen(text, i + 3);
        i = arith.nextIndex + 1;
      } else if (c === '$' && text[i + 1] === '(') {
        frames.push(makeParenFrame());
        i += 2;
      } else {
        i += 1;
      }
      continue;
    }
    if (c === '#' && !top.hasWord) {
      const nl = text.indexOf('\n', i);
      if (nl === -1) break;
      i = nl;
      continue;
    }
    if (c === '\\' && i + 1 < text.length) {
      top.hasWord = true;
      top.wordQuoted = true;
      i += 2;
    } else if (c === '$' && text[i + 1] === '{') {
      top.hasWord = true;
      top.wordQuoted = true;
      top.unquotedParamDepth = 1;
      i += 2;
    } else if (c === '$' && text[i + 1] === "'") {
      top.hasWord = true;
      top.wordQuoted = true;
      const decoded = decodeAnsiCQuoted(text, i + 2);
      i = decoded.nextIndex + 1;
    } else if (c === '"' || c === "'") {
      top.hasWord = true;
      top.wordQuoted = true;
      top.quote = c;
      i += 1;
    } else if (c === '`') {
      top.hasWord = true;
      top.wordQuoted = true;
      const bt = extractBacktick(text, i + 1, false);
      i = bt.nextIndex + 1;
    } else if (c === '$' && text[i + 1] === '(') {
      top.hasWord = true;
      top.wordQuoted = true;
      frames.push(makeParenFrame());
      i += 2;
    } else if (c === '(') {
      flushParenWord(top);
      const topCase = top.caseStack.length > 0 ? top.caseStack[top.caseStack.length - 1] : undefined;
      if (topCase?.state === 'pattern') {
        // Optional leading `(` before a POSIX case pattern (e.g. `(a|b)`).
        i += 1;
      } else {
        frames.push(makeParenFrame());
        i += 1;
      }
    } else if (c === ')') {
      flushParenWord(top);
      const topCase = top.caseStack.length > 0 ? top.caseStack[top.caseStack.length - 1] : undefined;
      if (topCase?.state === 'pattern') {
        topCase.state = 'body';
        top.atCmdStart = true;
        i += 1;
      } else {
        frames.pop();
        if (frames.length === 0) return { value: text.slice(start, i), nextIndex: i };
        i += 1;
      }
    } else if (c === ';') {
      flushParenWord(top);
      top.afterFunction = 0;
      const topCase = top.caseStack.length > 0 ? top.caseStack[top.caseStack.length - 1] : undefined;
      if (topCase?.state === 'body' && (text[i + 1] === ';' || text[i + 1] === '&')) {
        const advance = text[i + 1] === ';' && text[i + 2] === '&' ? 3 : 2;
        topCase.state = 'pattern';
        top.atCmdStart = true;
        i += advance;
      } else {
        top.atCmdStart = true;
        i += 1;
      }
    } else if (c === '\n' || c === '\r' || c === '&' || c === '|') {
      flushParenWord(top);
      top.afterFunction = 0;
      const topCase = top.caseStack.length > 0 ? top.caseStack[top.caseStack.length - 1] : undefined;
      if (topCase?.state !== 'pattern' && topCase?.state !== 'await_word' && topCase?.state !== 'await_in') {
        top.atCmdStart = true;
      }
      if ((c === '&' && text[i + 1] === '&') || (c === '|' && (text[i + 1] === '|' || text[i + 1] === '&'))) {
        i += 2;
      } else {
        i += 1;
      }
    } else if (c === ' ' || c === '\t') {
      flushParenWord(top);
      i += 1;
    } else {
      top.hasWord = true;
      top.wordBuf += c;
      i += 1;
    }
  }
  return { value: text.slice(start), nextIndex: text.length - 1 };
}

const UNQUOTED_IFS_RE = /^\$(?:IFS(?![A-Za-z0-9_])|\{(?:[~^=]|\([^)]*\))*IFS(?:\[[^\]]*\])?(?:\}|[:#%/@^,?+=-][^}]*\}))/;

function matchUnquotedIfs(text: string, start: number): number {
  const m = UNQUOTED_IFS_RE.exec(text.slice(start));
  if (m !== null) return m[0].length;
  if (text[start] === '$' && text[start + 1] === '{') {
    const close = findMatchingParamClose(text, start);
    if (close !== -1) {
      const inner = text.slice(start + 2, close);
      if (/^(?:[~^=]|\([^)]*\))*IFS(?:\[[^\]]*\])?(?:$|[:#%/@^,?+=-])/.test(inner)) {
        return close - start + 1;
      }
    }
  }
  return 0;
}

/** Splits a command line into shell-aware segments with raw + POSIX-unescaped tokens, redirection roles, and nested command substitutions. */
export function parseCommandSegments(text: string): CommandEntry[] {
  const entries: CommandEntry[] = [];
  let curTokens: ShellToken[] = [];
  let curNested: string[] = [];
  let rawUnits: CharUnit[] = [];
  let posixUnits: CharUnit[] = [];
  let hasTok = false;
  let hasUnquotedBrace = false;
  let fdDupCandidate = false;
  let tokHasSubstitution = false;
  let bucket: ShellToken['role'] = 'arg';
  let quote: '"' | "'" | null = null;
  const dqParamStack: DqParamFrame[] = [];
  let unquotedParamDepth = 0;
  const caseState: CaseFrame[] = [];
  let atCmdStart = true;
  let afterFunction = 0;

  const pushBoth = (ch: string, unquoted: boolean): void => {
    rawUnits.push({ ch, unquoted });
    posixUnits.push({ ch, unquoted });
  };

  const flushToken = (): void => {
    if (hasTok) {
      const posixStr = unitsToString(posixUnits);
      const allUnquoted = posixUnits.length > 0 && posixUnits.every((u) => u.unquoted);
      const isLiteralKeyword = !tokHasSubstitution && allUnquoted;
      const topCase = caseState.length > 0 ? caseState[caseState.length - 1] : undefined;
      if (bucket === 'arg') {
        if (topCase?.state === 'await_word') {
          topCase.state = 'await_in';
          atCmdStart = false;
        } else if (topCase?.state === 'await_in') {
          if (isLiteralKeyword && posixStr === 'in') {
            topCase.state = 'pattern';
            topCase.braceDelimited = false;
          } else if (isLiteralKeyword && posixStr === '{') {
            topCase.state = 'pattern';
            topCase.braceDelimited = true;
          }
          atCmdStart = false;
        } else if (topCase?.state === 'pattern') {
          if (isLiteralKeyword && ((topCase.braceDelimited && posixStr === '}') || (!topCase.braceDelimited && posixStr === 'esac'))) {
            caseState.pop();
            atCmdStart = false;
          }
        } else if (topCase?.state === 'body' && atCmdStart && isLiteralKeyword && posixStr === '{') {
          topCase.bodyBraceDepth += 1;
          atCmdStart = true;
        } else if (topCase?.state === 'body' && atCmdStart && isLiteralKeyword && posixStr === '}') {
          if (topCase.bodyBraceDepth > 0) {
            topCase.bodyBraceDepth -= 1;
          } else if (topCase.braceDelimited) {
            caseState.pop();
          }
          atCmdStart = false;
        } else if (topCase?.state === 'body' && atCmdStart && isLiteralKeyword && !topCase.braceDelimited && posixStr === 'esac') {
          caseState.pop();
          atCmdStart = false;
        } else if (afterFunction > 0) {
          if (isLiteralKeyword && posixStr === '{') {
            if (topCase?.state === 'body') topCase.bodyBraceDepth += 1;
            afterFunction = 0;
            atCmdStart = true;
          } else if (afterFunction === 1) {
            afterFunction = 2;
            atCmdStart = false;
          } else {
            afterFunction = 0;
            atCmdStart = false;
          }
        } else if (atCmdStart) {
          if (isLiteralKeyword && posixStr === 'case') {
            caseState.push({ state: 'await_word', braceDelimited: false, bodyBraceDepth: 0 });
            atCmdStart = false;
          } else if (isLiteralKeyword && posixStr === 'function') {
            afterFunction = 1;
            atCmdStart = false;
          } else if (isLiteralKeyword && CMD_START_KEYWORDS.has(posixStr)) {
            atCmdStart = true;
          } else {
            atCmdStart = false;
          }
        }
      }
      const isPureFdDup = fdDupCandidate && !tokHasSubstitution && !hasUnquotedBrace && allUnquoted && /^(?:\d+|-)$/.test(posixStr);
      if (!isPureFdDup) {
        curTokens.push({
          raw: unitsToString(rawUnits),
          posix: posixStr,
          hasUnquotedBrace,
          rawUnits,
          posixUnits,
          role: bucket,
        });
      }
      rawUnits = [];
      posixUnits = [];
      hasTok = false;
      hasUnquotedBrace = false;
      fdDupCandidate = false;
      tokHasSubstitution = false;
      bucket = 'arg';
    }
  };

  const flushSegment = (separator: string): void => {
    flushToken();
    if (curTokens.length > 0 || curNested.length > 0) {
      entries.push({ kind: 'segment', tokens: curTokens, separator, nestedCommands: curNested });
      curTokens = [];
      curNested = [];
    }
    fdDupCandidate = false;
    tokHasSubstitution = false;
    bucket = 'arg';
    afterFunction = 0;
    const topCase = caseState.length > 0 ? caseState[caseState.length - 1] : undefined;
    if (topCase?.state !== 'pattern' && topCase?.state !== 'await_word' && topCase?.state !== 'await_in') {
      atCmdStart = true;
    }
  };

  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (quote !== null) {
      if (quote === "'") {
        if (c === "'") quote = null;
        else pushBoth(c, false);
        continue;
      }
      if (dqParamStack.length > 0) {
        const pFrame = dqParamStack[dqParamStack.length - 1];
        if (c === '\\' && i + 1 < text.length) {
          const next = text[i + 1];
          if (next === '\n') {
            i += 1;
          } else if (next === '\r' && text[i + 2] === '\n') {
            i += 2;
          } else if (next === '"' || next === '\\') {
            pushBoth(next, false);
            i += 1;
          } else if (next === '$' || next === '`') {
            rawUnits.push({ ch: '\\', unquoted: false }, { ch: next, unquoted: false });
            posixUnits.push({ ch: next, unquoted: false });
            i += 1;
          } else if (!pFrame.inInnerDq && next === '}') {
            rawUnits.push({ ch: '\\', unquoted: false }, { ch: '}', unquoted: false });
            posixUnits.push({ ch: '}', unquoted: false });
            i += 1;
          } else {
            pushBoth(c, false);
          }
        } else if (c === '"') {
          pFrame.inInnerDq = !pFrame.inInnerDq;
          rawUnits.push({ ch: '"', unquoted: false });
        } else if (c === '$' && text[i + 1] === '{') {
          dqParamStack.push({ inInnerDq: false });
          pushBoth('$', false);
          pushBoth('{', false);
          i += 1;
        } else if (c === '$' && text[i + 1] === '(' && text[i + 2] === '(') {
          const arith = extractArithParen(text, i + 3);
          for (const n of arith.nested) curNested.push(n);
          const span = text.slice(i, arith.nextIndex + 1);
          for (let k = 0; k < span.length; k++) pushBoth(span[k], false);
          i = arith.nextIndex;
        } else if (c === '$' && text[i + 1] === '(') {
          tokHasSubstitution = true;
          const sub = extractDollarParen(text, i + 2);
          if (sub.value.trim() !== '') curNested.push(sub.value);
          i = sub.nextIndex;
        } else if (c === '`') {
          tokHasSubstitution = true;
          const bt = extractBacktick(text, i + 1, true);
          if (bt.value.trim() !== '') curNested.push(bt.value);
          i = bt.nextIndex;
        } else if (c === '}' && !pFrame.inInnerDq) {
          dqParamStack.pop();
          pushBoth('}', false);
        } else {
          pushBoth(c, false);
        }
        continue;
      }
      if (c === '"') {
        quote = null;
      } else if (c === '\\' && i + 1 < text.length) {
        const next = text[i + 1];
        if (next === '\n') {
          i += 1;
        } else if (next === '\r' && text[i + 2] === '\n') {
          i += 2;
        } else if (next === '"' || next === '\\') {
          pushBoth(next, false);
          i += 1;
        } else if (next === '$' || next === '`') {
          rawUnits.push({ ch: '\\', unquoted: false }, { ch: next, unquoted: false });
          posixUnits.push({ ch: next, unquoted: false });
          i += 1;
        } else {
          pushBoth(c, false);
        }
      } else if (c === '$' && text[i + 1] === '{') {
        dqParamStack.push({ inInnerDq: false });
        pushBoth('$', false);
        pushBoth('{', false);
        i += 1;
      } else if (c === '$' && text[i + 1] === '(') {
        tokHasSubstitution = true;
        const sub = extractDollarParen(text, i + 2);
        if (sub.value.trim() !== '') curNested.push(sub.value);
        i = sub.nextIndex;
      } else if (c === '`') {
        tokHasSubstitution = true;
        const bt = extractBacktick(text, i + 1, true);
        if (bt.value.trim() !== '') curNested.push(bt.value);
        i = bt.nextIndex;
      } else {
        pushBoth(c, false);
      }
      continue;
    }

    if (unquotedParamDepth === 0 && c === '#' && !hasTok) {
      const nl = text.indexOf('\n', i);
      if (nl === -1) break;
      i = nl - 1;
      continue;
    }

    if (unquotedParamDepth === 0 && !hasTok && c >= '0' && c <= '9') {
      let j = i;
      while (j < text.length && text[j] >= '0' && text[j] <= '9') j += 1;
      if (text[j] === '>' || text[j] === '<') {
        i = j - 1;
        continue;
      }
    }

    if (unquotedParamDepth === 0 && c === '$') {
      const ifsLen = matchUnquotedIfs(text, i);
      if (ifsLen > 0) {
        flushToken();
        i += ifsLen - 1;
        continue;
      }
    }

    if (c === '$' && text[i + 1] === '{') {
      hasTok = true;
      pushBoth('$', true);
      pushBoth('{', true);
      unquotedParamDepth += 1;
      i += 1;
    } else if (c === '$' && text[i + 1] === "'") {
      hasTok = true;
      const decoded = decodeAnsiCQuoted(text, i + 2);
      for (let k = 0; k < decoded.value.length; k++) pushBoth(decoded.value[k], false);
      i = decoded.nextIndex;
    } else if (c === '$' && text[i + 1] === '"') {
      hasTok = true;
      rawUnits.push({ ch: '$', unquoted: false });
      quote = '"';
      i += 1;
    } else if (unquotedParamDepth > 0 && c === '$' && text[i + 1] === '(' && text[i + 2] === '(') {
      hasTok = true;
      const arith = extractArithParen(text, i + 3);
      for (const n of arith.nested) curNested.push(n);
      const span = text.slice(i, arith.nextIndex + 1);
      for (let k = 0; k < span.length; k++) pushBoth(span[k], true);
      i = arith.nextIndex;
    } else if (c === '$' && text[i + 1] === '(') {
      hasTok = true;
      tokHasSubstitution = true;
      const sub = extractDollarParen(text, i + 2);
      if (sub.value.trim() !== '') curNested.push(sub.value);
      i = sub.nextIndex;
    } else if (c === '`') {
      hasTok = true;
      tokHasSubstitution = true;
      const bt = extractBacktick(text, i + 1, false);
      if (bt.value.trim() !== '') curNested.push(bt.value);
      i = bt.nextIndex;
    } else if (c === '"' || c === "'") {
      hasTok = true;
      quote = c;
    } else if (c === '\\' && i + 1 < text.length) {
      const next = text[i + 1];
      if (next === '\n') {
        i += 1;
      } else if (next === '\r' && text[i + 2] === '\n') {
        i += 2;
      } else if (next === ' ') {
        hasTok = true;
        pushBoth(' ', false);
        i += 1;
      } else {
        hasTok = true;
        rawUnits.push({ ch: '\\', unquoted: false }, { ch: next, unquoted: false });
        posixUnits.push({ ch: next, unquoted: false });
        i += 1;
      }
    } else if (unquotedParamDepth > 0) {
      if (c === '{') {
        hasUnquotedBrace = true;
        unquotedParamDepth += 1;
      } else if (c === '}') {
        unquotedParamDepth -= 1;
      }
      hasTok = true;
      pushBoth(c, true);
    } else if ((c === '<' || c === '>') && text[i + 1] === '(') {
      flushToken();
      const sub = extractDollarParen(text, i + 2);
      if (sub.value.trim() !== '') curNested.push(sub.value);
      i = sub.nextIndex;
    } else if (c === '(') {
      flushSegment('(');
      if (caseState.at(-1)?.state !== 'pattern') {
        entries.push({ kind: 'push-subshell' });
      }
    } else if (c === ')') {
      flushSegment(')');
      const topCase = caseState.at(-1);
      if (topCase?.state === 'pattern') {
        topCase.state = 'body';
        atCmdStart = true;
      } else {
        entries.push({ kind: 'pop-subshell' });
      }
    } else if (c === '\n' || c === '\r' || c === ';') {
      flushSegment(c);
      const topCase = caseState.at(-1);
      if (c === ';' && topCase?.state === 'body' && (text[i + 1] === ';' || text[i + 1] === '&')) {
        const extra = text[i + 1] === ';' && text[i + 2] === '&' ? 2 : 1;
        topCase.state = 'pattern';
        atCmdStart = true;
        i += extra;
      }
    } else if (c === '&') {
      if (text[i + 1] === '&') {
        flushSegment('&&');
        i += 1;
      } else if (text[i + 1] === '>') {
        flushToken();
        i += 1;
        if (text[i + 1] === '>') i += 1;
        if (text[i + 1] === '!' || text[i + 1] === '|') i += 1;
        bucket = 'redir-out';
        fdDupCandidate = false;
      } else {
        flushSegment('&');
      }
    } else if (c === '|') {
      if (text[i + 1] === '|') {
        flushSegment('||');
        i += 1;
      } else if (text[i + 1] === '&') {
        flushSegment('|&');
        i += 1;
      } else {
        flushSegment('|');
      }
    } else if (c === '>') {
      flushToken();
      if (text[i + 1] === '&' && (text[i + 2] === '!' || text[i + 2] === '|')) {
        i += 2;
        bucket = 'redir-out';
        fdDupCandidate = false;
      } else if (text[i + 1] === '&' && text[i + 2] !== '>') {
        i += 1;
        bucket = 'redir-out';
        fdDupCandidate = true;
      } else {
        if (text[i + 1] === '>') {
          i += 1;
          if (text[i + 1] === '&') i += 1;
          if (text[i + 1] === '!' || text[i + 1] === '|') i += 1;
        } else if (text[i + 1] === '|' || text[i + 1] === '!') {
          i += 1;
        }
        bucket = 'redir-out';
        fdDupCandidate = false;
      }
    } else if (c === '<') {
      flushToken();
      if (text[i + 1] === '>') {
        i += 1;
        bucket = 'redir-rw';
        fdDupCandidate = false;
      } else if (text[i + 1] === '<') {
        i += 1;
        if (text[i + 1] === '<') {
          i += 1;
          bucket = 'here-string';
        } else if (text[i + 1] === '-') {
          i += 1;
        }
        fdDupCandidate = false;
      } else if (text[i + 1] === '&') {
        i += 1;
        bucket = 'redir-in';
        fdDupCandidate = true;
      } else {
        bucket = 'redir-in';
        fdDupCandidate = false;
      }
    } else if (c === ' ' || c === '\t') {
      flushToken();
    } else {
      const prevPosix = posixUnits.length > 0 ? posixUnits[posixUnits.length - 1] : undefined;
      if (c === '{' && !(prevPosix?.unquoted && prevPosix.ch === '$')) {
        hasUnquotedBrace = true;
      }
      hasTok = true;
      pushBoth(c, true);
    }
  }
  flushSegment('');
  return entries;
}

const SHELL_KEYWORDS = new Set(['{', '}', '!', 'if', 'then', 'elif', 'else', 'do', 'while', 'until']);

export interface UnwrappedCommand {
  cmdToken: ShellToken | null;
  cmdName: string;
  cmdLower: string;
  cmdLowers: string[];
  rest: ShellToken[];
  wrapperDirs: ShellToken[];
  wrapperDirGroups: ShellToken[][];
  wrapperCommands: string[];
  wrapperClearsEnv: boolean;
  inlineCdPath: string | null;
}

function shellQuoteSingle(s: string): string {
  return `'${s.replaceAll("'", "'\\''")}'`;
}

export function expandWordVariants(tok: ShellToken): string[] {
  const out = new Set<string>();
  const braceTerms = tok.hasUnquotedBrace ? expandBracesUnits(tok.posixUnits) : [tok.posix];
  for (const term of braceTerms) {
    for (const expanded of expandParamExprs(term)) {
      out.add(expanded);
      if (out.size > MAX_BRACE_EXPANSIONS) {
        throw new Error(`brace expansion exceeded ${MAX_BRACE_EXPANSIONS}-item limit (REQ-HRN-071)`);
      }
    }
  }
  return [...out];
}

/** Filters unexpanded raw `${...}` forms when clean expanded variants exist. */
export function cleanExpandedVariants(variants: readonly string[], rawToken: string): string[] {
  if (!rawToken.includes('${')) return [...variants];
  const cleaned = variants.filter((v) => !v.includes('${'));
  return cleaned.length > 0 ? cleaned : [...variants];
}

/** True when an unquoted token can expand to empty string and be word-elided by the shell. */
export function canTokenElide(tok: ShellToken): boolean {
  if (tok.posixUnits.length === 0 || !tok.posixUnits.every((u) => u.unquoted)) return false;
  if (!tok.hasUnquotedBrace && !tok.posix.includes('${')) return false;
  return expandWordVariants(tok).includes('');
}

const PURE_EMPTY_EXCLUDE_RE = /(?:HOME|USERPROFILE|OLDPWD|PWD|~)/i;

/**
 * Strips unquoted argument tokens that expand solely to empty string (plus raw
 * unexpanded `${...}` placeholders) without referencing `HOME`, `USERPROFILE`,
 * `OLDPWD`, `PWD`, or `~`. Preserves quoted empty tokens and tokens with clean
 * non-empty variants.
 */
export function stripPureEmptyArgTokens(tokens: readonly ShellToken[]): ShellToken[] {
  return tokens.filter((tok) => {
    if (!tok.posix.includes('${')) return true;
    if (!canTokenElide(tok)) return true;
    if (PURE_EMPTY_EXCLUDE_RE.test(tok.raw) || PURE_EMPTY_EXCLUDE_RE.test(tok.posix)) return true;
    const variants = expandWordVariants(tok);
    if (!variants.includes('')) return true;
    return !variants.every((v) => v === '' || v.includes('${'));
  });
}

export function expandCommandNames(tok: ShellToken): string[] {
  const out = new Set<string>();
  const units = pickDirUnits(tok);
  const baseTerms = tok.hasUnquotedBrace ? expandBracesUnits(units) : [pickDirToken(tok)];
  for (const term of baseTerms) {
    for (const v of expandParamExprs(term)) {
      if (v === '') continue;
      const base = path.posix.basename(toSlash(v)).replace(/\.exe$/i, '');
      if (base !== '') out.add(base);
    }
  }
  return [...out];
}

/** Strips leading shell keywords, function/coproc headers, VAR=val assignments, and transparent wrappers (builtin/command/exec/nohup/env/time/nice/noglob/nocorrect/repeat). */
export function unwrapCommandArgs(argTokens: readonly ShellToken[]): UnwrappedCommand {
  let idx = 0;
  const wrapperDirs: ShellToken[] = [];
  const wrapperDirGroups: ShellToken[][] = [];
  const wrapperCommands: string[] = [];
  let wrapperClearsEnv = false;
  let inlineCdPath: string | null = null;

  const pushDirGroup = (group: ShellToken[]): void => {
    if (group.length === 0) return;
    wrapperDirGroups.push(group);
    for (const t of group) wrapperDirs.push(t);
  };

  const captureAssignment = (tok: ShellToken): void => {
    if (tok.posix.startsWith('CDPATH=')) {
      inlineCdPath = pickDirToken(tok).slice('CDPATH='.length);
    }
  };

  while (idx < argTokens.length) {
    const tok = argTokens[idx];
    const p = tok.posix;
    if (SHELL_KEYWORDS.has(p)) {
      idx += 1;
      continue;
    }
    if (p === 'function') {
      idx += 1;
      if (idx < argTokens.length && !SHELL_KEYWORDS.has(argTokens[idx].posix) && !argTokens[idx].posix.startsWith('-')) {
        idx += 1;
      }
      continue;
    }
    if (p === 'coproc') {
      idx += 1;
      if (idx + 1 < argTokens.length && SHELL_KEYWORDS.has(argTokens[idx + 1].posix)) {
        idx += 1;
      }
      continue;
    }
    if (/^[A-Za-z_][A-Za-z0-9_]*=/.test(tok.raw)) {
      captureAssignment(tok);
      idx += 1;
      continue;
    }
    const bases = expandCommandNames(tok).map((n) => n.toLowerCase());
    if (bases.includes('time')) {
      idx += 1;
      while (idx < argTokens.length) {
        const fVars = cleanExpandedVariants(expandWordVariants(argTokens[idx]), argTokens[idx].posix);
        if (fVars.includes('--')) {
          idx += 1;
          break;
        }
        if (fVars.includes('-p')) {
          idx += 1;
          continue;
        }
        if (canTokenElide(argTokens[idx]) && (fVars.every((v) => v === '') || (idx + 1 < argTokens.length && argTokens[idx + 1].posix.startsWith('-')))) {
          idx += 1;
          continue;
        }
        break;
      }
      continue;
    }
    if (bases.includes('builtin') || bases.includes('nohup')) {
      idx += 1;
      if (idx < argTokens.length && cleanExpandedVariants(expandWordVariants(argTokens[idx]), argTokens[idx].posix).includes('--')) idx += 1;
      continue;
    }
    if (bases.includes('noglob') || bases.includes('nocorrect')) {
      idx += 1;
      continue;
    }
    if (bases.includes('repeat')) {
      idx += 2;
      continue;
    }
    if (bases.includes('nice')) {
      let j = idx + 1;
      while (j < argTokens.length) {
        const fVars = cleanExpandedVariants(expandWordVariants(argTokens[j]), argTokens[j].posix);
        if (fVars.includes('--')) {
          j += 1;
          break;
        }
        if (fVars.some((f) => f === '-n' || f === '--adjustment')) {
          j += 2;
          continue;
        }
        if (fVars.some((f) => (f.startsWith('-n') && f.length > 2) || f.startsWith('--adjustment=') || /^[+-]\d+$/.test(f))) {
          j += 1;
          continue;
        }
        if (canTokenElide(argTokens[j]) && (fVars.every((v) => v === '') || (j + 1 < argTokens.length && argTokens[j + 1].posix.startsWith('-')))) {
          j += 1;
          continue;
        }
        break;
      }
      idx = j;
      continue;
    }
    if (bases.includes('command')) {
      let j = idx + 1;
      let inspectOnly = false;
      while (j < argTokens.length) {
        const fVars = cleanExpandedVariants(expandWordVariants(argTokens[j]), argTokens[j].posix);
        if (fVars.includes('--')) {
          j += 1;
          break;
        }
        const matchFlags = fVars.filter((f) => /^-[pvV]+$/.test(f));
        if (matchFlags.length > 0) {
          if (matchFlags.every((f) => f.includes('v') || f.includes('V'))) inspectOnly = true;
          j += 1;
          continue;
        }
        if (canTokenElide(argTokens[j]) && (fVars.every((v) => v === '') || (j + 1 < argTokens.length && argTokens[j + 1].posix.startsWith('-')))) {
          j += 1;
          continue;
        }
        break;
      }
      if (inspectOnly) {
        return {
          cmdToken: null,
          cmdName: '',
          cmdLower: '',
          cmdLowers: [],
          rest: [],
          wrapperDirs,
          wrapperDirGroups,
          wrapperCommands,
          wrapperClearsEnv,
          inlineCdPath,
        };
      }
      idx = j;
      continue;
    }
    if (bases.includes('exec')) {
      let j = idx + 1;
      while (j < argTokens.length) {
        const fVars = cleanExpandedVariants(expandWordVariants(argTokens[j]), argTokens[j].posix);
        if (fVars.includes('--')) {
          j += 1;
          break;
        }
        const matchAs = fVars.filter((f) => /^-[cl]*a/.test(f));
        if (matchAs.length > 0) {
          j += matchAs.some((f) => f.endsWith('a')) ? 2 : 1;
          continue;
        }
        if (fVars.some((f) => /^-[cl]+$/.test(f))) {
          j += 1;
          continue;
        }
        if (canTokenElide(argTokens[j]) && (fVars.every((v) => v === '') || (j + 1 < argTokens.length && argTokens[j + 1].posix.startsWith('-')))) {
          j += 1;
          continue;
        }
        break;
      }
      idx = j;
      continue;
    }
    if (bases.includes('env')) {
      let j = idx + 1;
      const splitStrs: string[] = [];
      let separateSplitFlags = 0;
      const addSplitPayloads = (payloads: readonly string[]): void => {
        const nonEmpty = payloads.filter((s) => s.trim() !== '');
        if (nonEmpty.length === 0) return;
        separateSplitFlags += 1;
        for (const s of nonEmpty) {
          splitStrs.push(s);
          wrapperCommands.push(`env ${s}`);
        }
      };
      const serializeTokens = (toks: readonly ShellToken[]): string => {
        const parts: string[] = [];
        for (const t of toks) {
          for (const variant of expandWordVariants(t)) {
            parts.push(shellQuoteSingle(variant));
          }
        }
        return parts.join(' ');
      };
      const queueBareCBranch = (dirTok: ShellToken, restToks: readonly ShellToken[]): void => {
        const trailingBare = serializeTokens(restToks);
        if (trailingBare === '') return;
        for (const dirVar of expandWordVariants(dirTok)) {
          if (dirVar !== '') wrapperCommands.push(`env -C ${shellQuoteSingle(dirVar)} ${trailingBare}`);
        }
      };
      const queueBareSBranch = (payloadTok: ShellToken, restToks: readonly ShellToken[]): void => {
        const barePayload = payloadTok.posix;
        if (barePayload.trim() === '') return;
        wrapperCommands.push(`env ${barePayload}`);
        const trailingBare = serializeTokens(restToks);
        if (trailingBare !== '') wrapperCommands.push(`env ${barePayload} ${trailingBare}`);
      };
      while (j < argTokens.length) {
        const cur = argTokens[j];
        const f = cur.posix;
        if (f === '--') {
          j += 1;
          break;
        }
        if (f === '-') {
          wrapperClearsEnv = true;
          j += 1;
          continue;
        }
        if (f === '-i' || f === '--ignore-environment') {
          wrapperClearsEnv = true;
          j += 1;
          continue;
        }
        if (f === '--chdir') {
          if (j + 1 < argTokens.length) pushDirGroup([argTokens[j + 1]]);
          j += 2;
          continue;
        }
        if (f.startsWith('--chdir=')) {
          const rawEq = cur.raw.indexOf('=');
          const sliced = sliceShellToken(cur, '--chdir='.length, rawEq !== -1 ? rawEq + 1 : '--chdir='.length);
          if (sliced.posix !== '' || sliced.raw !== '') pushDirGroup([sliced]);
          j += 1;
          continue;
        }
        if (f === '--split-string') {
          if (j + 1 < argTokens.length) addSplitPayloads([argTokens[j + 1].posix]);
          j += 2;
          continue;
        }
        if (f.startsWith('--split-string=')) {
          addSplitPayloads([f.slice('--split-string='.length)]);
          j += 1;
          continue;
        }
        if (f === '--unset' || f === '--argv0') {
          if (f === '--unset' && j + 1 < argTokens.length && argTokens[j + 1].posix === 'OLDPWD') {
            wrapperClearsEnv = true;
          }
          j += 2;
          continue;
        }
        // Check parameter/brace-expanded env flags ahead of literal `--`/`-` skips so forms
        // like `env -C${UNSET:-}`, `env -S${UNSET:-}`, `env --chdir${UNSET:-}`, and
        // `env --ch{d..d}ir={a,b}` evaluate every expanded variant cleanly.
        if (cur.hasUnquotedBrace || f.includes('${')) {
          const fVars = cleanExpandedVariants(expandWordVariants(cur), f);
          if (fVars.includes('--')) {
            j += 1;
            break;
          }
          const chdirEqs = fVars.filter((v) => v.startsWith('--chdir='));
          const hasBareChdir = fVars.includes('--chdir');
          if (chdirEqs.length > 0) {
            const group: ShellToken[] = [];
            for (const eqv of chdirEqs) {
              const val = eqv.slice('--chdir='.length);
              if (val !== '') group.push(makeLiteralToken(val));
            }
            if (hasBareChdir && j + 1 < argTokens.length) {
              group.push(argTokens[j + 1]);
              queueBareCBranch(argTokens[j + 1], argTokens.slice(j + 2));
            }
            pushDirGroup(group);
            j += 1;
            continue;
          }
          const attachedCList = fVars.filter((v) => /^-[A-Za-z]*C.+/.test(v));
          const hasBareC = fVars.some((v) => v === '--chdir' || /^-[A-Za-z]*C$/.test(v));
          if (attachedCList.length > 0) {
            if (!hasBareC && /^-[A-Za-z]*C.+/.test(f)) {
              const cIdx = f.indexOf('C');
              pushDirGroup([sliceAfterPrefix(cur, cIdx + 1, f.slice(0, cIdx + 1))]);
            } else {
              const group: ShellToken[] = [];
              for (const ac of attachedCList) {
                const val = ac.slice(ac.indexOf('C') + 1);
                if (val !== '') group.push(makeLiteralToken(val));
              }
              if (hasBareC && j + 1 < argTokens.length) {
                group.push(argTokens[j + 1]);
                queueBareCBranch(argTokens[j + 1], argTokens.slice(j + 2));
              }
              pushDirGroup(group);
            }
            j += 1;
            continue;
          }
          if (hasBareC) {
            if (j + 1 < argTokens.length) pushDirGroup([argTokens[j + 1]]);
            j += 2;
            continue;
          }
          const splitEqs = fVars.filter((v) => v.startsWith('--split-string='));
          const hasBareSplitLong = fVars.includes('--split-string');
          if (splitEqs.length > 0) {
            addSplitPayloads(splitEqs.map((v) => v.slice('--split-string='.length)));
            if (hasBareSplitLong && j + 1 < argTokens.length) {
              queueBareSBranch(argTokens[j + 1], argTokens.slice(j + 2));
            }
            j += 1;
            continue;
          }
          const attachedSList = fVars.filter((v) => /^-[A-Za-z]*S.+/.test(v));
          const hasBareS = fVars.some((v) => v === '--split-string' || /^-[A-Za-z]*S$/.test(v));
          if (attachedSList.length > 0) {
            if (!hasBareS && /^-[A-Za-z]*S.+/.test(f)) {
              addSplitPayloads([f.slice(f.indexOf('S') + 1)]);
            } else {
              addSplitPayloads(attachedSList.map((v) => v.slice(v.indexOf('S') + 1)));
              if (hasBareS && j + 1 < argTokens.length) {
                queueBareSBranch(argTokens[j + 1], argTokens.slice(j + 2));
              }
            }
            j += 1;
            continue;
          }
          if (hasBareS) {
            if (j + 1 < argTokens.length) addSplitPayloads([argTokens[j + 1].posix]);
            j += 2;
            continue;
          }
          if (fVars.some((v) => v === '--unset' || v === '--argv0' || /^-[A-Za-z]*[uPa]$/.test(v))) {
            if (j + 1 < argTokens.length && argTokens[j + 1].posix === 'OLDPWD' && fVars.some((v) => v === '--unset' || /^-[A-Za-z]*u$/.test(v))) {
              wrapperClearsEnv = true;
            }
            j += 2;
            continue;
          }
          if (fVars.some((v) => v === '-i' || v === '--ignore-environment' || v === '-')) {
            wrapperClearsEnv = true;
            j += 1;
            continue;
          }
          if (fVars.some((v) => v.startsWith('-') && v.length > 1)) {
            j += 1;
            continue;
          }
          if (
            canTokenElide(cur) &&
            (fVars.every((v) => v === '') ||
              (j + 1 < argTokens.length &&
                (argTokens[j + 1].posix.startsWith('-') || /^[A-Za-z_][A-Za-z0-9_]*=/.test(argTokens[j + 1].raw) || canTokenElide(argTokens[j + 1]))))
          ) {
            j += 1;
            continue;
          }
        }
        if (f.startsWith('--')) {
          j += 1;
          continue;
        }
        if (f.startsWith('-') && f.length > 1) {
          let handled = false;
          for (let k = 1; k < f.length; k++) {
            const ch = f[k];
            if (ch === 'i') {
              wrapperClearsEnv = true;
            }
            if (ch === 'C') {
              if (k + 1 < f.length) {
                const prefix = f.slice(0, k + 1);
                pushDirGroup([sliceAfterPrefix(cur, k + 1, prefix)]);
                j += 1;
              } else {
                if (j + 1 < argTokens.length) pushDirGroup([argTokens[j + 1]]);
                j += 2;
              }
              handled = true;
              break;
            }
            if (ch === 'S') {
              if (k + 1 < f.length) {
                addSplitPayloads([f.slice(k + 1)]);
                j += 1;
              } else {
                if (j + 1 < argTokens.length) addSplitPayloads([argTokens[j + 1].posix]);
                j += 2;
              }
              handled = true;
              break;
            }
            if (ch === 'u' || ch === 'P' || ch === 'a') {
              if (ch === 'u') {
                const unsetTarget = k + 1 < f.length ? f.slice(k + 1) : j + 1 < argTokens.length ? argTokens[j + 1].posix : '';
                if (unsetTarget === 'OLDPWD') wrapperClearsEnv = true;
              }
              j += k + 1 < f.length ? 1 : 2;
              handled = true;
              break;
            }
            if (!/[A-Za-z0-9]/.test(ch)) break;
          }
          if (handled) continue;
        }
        if (f.startsWith('-') && f.length > 1) {
          j += 1;
          continue;
        }
        if (/^[A-Za-z_][A-Za-z0-9_]*=/.test(cur.raw)) {
          captureAssignment(cur);
          j += 1;
          continue;
        }
        break;
      }
      if (splitStrs.length > 0 && j < argTokens.length) {
        const trailing = serializeTokens(argTokens.slice(j));
        for (const s of splitStrs) {
          wrapperCommands.push(`env ${s} ${trailing}`);
        }
        if (separateSplitFlags > 1 && splitStrs.length === separateSplitFlags) {
          wrapperCommands.push(`env ${splitStrs.join(' ')} ${trailing}`);
        }
      }
      idx = j;
      continue;
    }
    break;
  }

  if (idx >= argTokens.length) {
    return {
      cmdToken: null,
      cmdName: '',
      cmdLower: '',
      cmdLowers: [],
      rest: [],
      wrapperDirs,
      wrapperDirGroups,
      wrapperCommands,
      wrapperClearsEnv,
      inlineCdPath,
    };
  }
  const cmdToken = argTokens[idx];
  const expandedNames = expandCommandNames(cmdToken);
  const cmdName = expandedNames[expandedNames.length - 1] ?? path.posix.basename(toSlash(cmdToken.posix)).replace(/\.exe$/i, '');
  const cmdLowers = [...new Set(expandedNames.map((n) => n.toLowerCase()))];
  return {
    cmdToken,
    cmdName,
    cmdLower: cmdName.toLowerCase(),
    cmdLowers: cmdLowers.length > 0 ? cmdLowers : [cmdName.toLowerCase()],
    rest: argTokens.slice(idx + 1),
    wrapperDirs,
    wrapperDirGroups,
    wrapperCommands,
    wrapperClearsEnv,
    inlineCdPath,
  };
}

function expandShellToken(tok: ShellToken): string[] {
  const seen = new Set<string>();
  const addTerm = (term: string): void => {
    for (const expanded of expandParamExprs(term)) {
      seen.add(expanded);
      const eq = expanded.indexOf('=');
      if (eq > 0 && eq + 1 < expanded.length) {
        seen.add(expanded.slice(eq + 1));
      }
    }
  };
  const posixTerms = tok.hasUnquotedBrace ? expandBracesUnits(tok.posixUnits) : [tok.posix];
  for (const term of posixTerms) addTerm(term);
  if (tok.raw !== tok.posix) {
    const rawTerms = tok.hasUnquotedBrace ? expandBracesUnits(tok.rawUnits) : [tok.raw];
    for (const term of rawTerms) addTerm(term);
  }
  return [...seen];
}

function isWindowsDirToken(raw: string): boolean {
  return (
    process.platform === 'win32' ||
    /^[A-Za-z]:[\\/]/.test(raw) ||
    WIN_EXT_DRIVE_RE.test(raw) ||
    WIN_EXT_UNC_RE.test(raw) ||
    /^-(?:literal)?path:(?:[A-Za-z]:[\\/]|\\\\)/i.test(raw) ||
    /^-C(?:[A-Za-z]:[\\/]|\\\\)/.test(raw) ||
    raw.startsWith('\\\\')
  );
}

export function pickDirToken(tok: ShellToken): string {
  return isWindowsDirToken(tok.raw) ? tok.raw : tok.posix;
}

function pickDirUnits(tok: ShellToken): readonly CharUnit[] {
  return isWindowsDirToken(tok.raw) ? tok.rawUnits : tok.posixUnits;
}

function splitCdPathEntries(cdPath: string): string[] {
  const entries: string[] = [];
  let cur = '';
  for (let i = 0; i < cdPath.length; i++) {
    const c = cdPath[i];
    if (c === ':') {
      // Preserve Windows drive prefix like `C:/...` or `C:\...` inside a CDPATH entry.
      const isWinDrive = cur.length === 1 && /[A-Za-z]/.test(cur) && (cdPath[i + 1] === '/' || cdPath[i + 1] === '\\');
      if (!isWinDrive) {
        entries.push(cur);
        cur = '';
        continue;
      }
    }
    cur += c;
  }
  entries.push(cur);
  return entries;
}

function isCdPathEligible(dir: string): boolean {
  if (dir === '' || dir === '.' || dir === '..' || dir === '-') return false;
  if (dir.startsWith('./') || dir.startsWith('../') || dir.startsWith('/') || dir.startsWith('\\')) return false;
  if (dir.startsWith('~') || dir.startsWith('$') || dir.startsWith('%') || /^[A-Za-z]:/.test(dir)) return false;
  return true;
}

export function expandCwdRefCandidate(
  cand: string,
  prevCwds: readonly string[],
  activeCwds: readonly string[],
  env: Record<string, string | undefined> = {},
  dirStack: readonly (readonly string[])[] = [],
): string[] {
  const oldMatch = OLDPWD_PREFIX_RE.exec(cand);
  if (oldMatch !== null) {
    const bases = prevCwds.length > 0 ? prevCwds : env.OLDPWD ? [env.OLDPWD] : [];
    if (bases.length > 0) {
      return bases.map((b) => {
        const clean = toSlash(b).replace(/\/+$/, '');
        return oldMatch[1] ? `${clean}/${oldMatch[1]}` : clean;
      });
    }
  }
  const pwdMatch = PWD_PREFIX_RE.exec(cand);
  if (pwdMatch !== null && activeCwds.length > 0) {
    return activeCwds.map((b) => {
      const clean = toSlash(b).replace(/\/+$/, '');
      return pwdMatch[1] ? `${clean}/${pwdMatch[1]}` : clean;
    });
  }
  const stackMatch = DIRSTACK_PREFIX_RE.exec(cand);
  if (stackMatch !== null) {
    const sign = stackMatch[1];
    const n = Number.parseInt(stackMatch[2], 10);
    const tail = stackMatch[3];
    const dirs: Array<readonly string[]> = [activeCwds, ...[...dirStack].reverse()];
    if (Number.isFinite(n) && n >= 0 && n < dirs.length) {
      const targetIdx = sign === '-' ? dirs.length - 1 - n : n;
      const bases = dirs[targetIdx];
      if (bases && bases.length > 0) {
        return bases.map((b) => {
          const clean = toSlash(b).replace(/\/+$/, '');
          return tail ? `${clean}/${tail}` : clean;
        });
      }
    }
  }
  return [cand];
}

export function expandTokenPathCandidates(
  tok: ShellToken,
  prevCwds: readonly string[],
  activeCwds: readonly string[],
  env: Record<string, string | undefined>,
  dirStack: readonly (readonly string[])[] = [],
): string[] {
  const out = new Set<string>();
  const addCandidate = (cand: string): void => {
    out.add(cand);
    const expandedHome = expandHomeVar(toSlash(cand), env);
    if (expandedHome !== null && expandedHome !== cand) {
      out.add(expandedHome);
    }
  };
  const addTerms = (terms: readonly string[]): void => {
    for (const term of terms) {
      for (const paramExpanded of expandParamExprs(term)) {
        for (const refExpanded of expandCwdRefCandidate(paramExpanded, prevCwds, activeCwds, env, dirStack)) {
          addCandidate(refExpanded);
        }
      }
    }
  };
  addTerms(tok.hasUnquotedBrace ? expandBracesUnits(tok.posixUnits) : [tok.posix]);
  if (tok.raw !== tok.posix) {
    addTerms(tok.hasUnquotedBrace ? expandBracesUnits(tok.rawUnits) : [tok.raw]);
  }
  return [...out];
}

export function expandDirTokenRawCandidates(
  tok: ShellToken,
  prevCwds: readonly string[],
  activeCwds: readonly string[],
  env: Record<string, string | undefined>,
  dirStack: readonly (readonly string[])[] = [],
): string[] {
  const out = new Set<string>();
  const braceTerms = tok.hasUnquotedBrace ? expandBracesUnits(pickDirUnits(tok)) : [pickDirToken(tok)];
  for (const term of braceTerms) {
    for (const paramExpanded of expandParamExprs(term)) {
      for (const refExpanded of expandCwdRefCandidate(paramExpanded, prevCwds, activeCwds, env, dirStack)) {
        out.add(refExpanded);
        const expandedHome = expandHomeVar(toSlash(refExpanded), env);
        if (expandedHome !== null && expandedHome !== refExpanded) {
          out.add(expandedHome);
        }
      }
    }
  }
  return [...out];
}

export function resolveDirTokenCandidates(dirRaw: string, currentCwds: readonly string[], env: Record<string, string | undefined>): string[] {
  const rawClean = stripFileUri(dirRaw);
  const trimmed = stripFileUri(dirRaw.trim());
  if (rawClean === '' && trimmed === '') return [...currentCwds];

  const dirVariants: string[] = [];
  if (rawClean !== '') dirVariants.push(rawClean);
  if (trimmed !== '' && trimmed !== rawClean) dirVariants.push(trimmed);

  const bases = currentCwds.length > 0 ? currentCwds : [''];
  const resolvedSet = new Set<string>();
  const interSet = new Set<string>();

  const walkForPlatform = (target: string, baseCwd: string, walkPlat: NodeJS.Platform): void => {
    const walkOpts: ResolvePathOptions = walkPlat !== process.platform ? { followFinalSymlink: true, platform: walkPlat } : { followFinalSymlink: true };
    const walk = resolvePathSymlinkAwareWithTrace(target, baseCwd, walkOpts);
    if (walk.resolved !== '') resolvedSet.add(walk.resolved);
    for (const inter of walk.fullIntermediates) {
      if (inter !== '') interSet.add(inter);
    }

    // Preserve the lexical path for every active baseCwd so multi-step `..` through
    // symlinked home subdirectories (e.g. ~/.config, ~/.docker, ~/.cargo) keeps the
    // home-anchored candidate alongside the dereferenced real path.
    const parsedTarget = parsePathForWalk(target, walkPlat);
    if (parsedTarget.kind === 'relative' && baseCwd !== '') {
      const parsedBase = parsePathForWalk(baseCwd, walkPlat);
      if (parsedBase.kind === 'posix' || parsedBase.kind === 'drive' || parsedBase.kind === 'unc') {
        const lex = lexicalJoin(parsedBase.root, [...parsedBase.segments, ...parsedTarget.segments]);
        if (lex !== '') interSet.add(lex);
      }
    } else if (parsedTarget.kind === 'posix' || parsedTarget.kind === 'drive' || parsedTarget.kind === 'unc') {
      const lex = lexicalJoin(parsedTarget.root, parsedTarget.segments);
      if (lex !== '') interSet.add(lex);
    }
  };

  for (const variant of dirVariants) {
    const slashed = toSlash(variant);
    const expanded = expandHomeVar(slashed, env);
    const target = expanded ?? variant;

    for (const baseCwd of bases) {
      const baseIsWinDrive = process.platform !== 'win32' && baseCwd !== '' && parsePathForWalk(baseCwd, 'win32').kind === 'drive';
      const isWinTarget =
        process.platform !== 'win32' && (/^[A-Za-z]:[\\/]/.test(target) || WIN_EXT_DRIVE_RE.test(target) || WIN_EXT_UNC_RE.test(target) || baseIsWinDrive);

      // On POSIX, always run the native symlink-aware walk alongside any cross-platform
      // win32 lexical walk (when baseCwd is not itself a synthetic Windows drive) so
      // colon-named POSIX directory symlinks like `c:/` or `d:/` are probed on disk.
      if (!baseIsWinDrive) {
        walkForPlatform(target, baseCwd, process.platform);
      }
      if (isWinTarget) {
        walkForPlatform(target, baseCwd, 'win32');
      }

      if (expanded !== null) {
        const collapsed = collapseSlashPath(expanded);
        if (collapsed !== '') interSet.add(collapsed);
        // Also walk literal variant relative to baseCwd for literal "$HOME" or "~" directories and symlinks.
        if (!baseIsWinDrive && baseCwd !== '') {
          const litWalk = resolvePathSymlinkAwareWithTrace(variant, baseCwd, { followFinalSymlink: true });
          let litExistsAsDir = false;
          if (litWalk.resolved !== '' && litWalk.fullIntermediates.length === 0) {
            const litKind = parsePathForWalk(litWalk.resolved, process.platform).kind;
            if (litKind === 'posix' || litKind === 'drive') {
              const litFsPath = process.platform === 'win32' ? litWalk.resolved.replaceAll('/', '\\') : litWalk.resolved;
              try {
                litExistsAsDir = fs.statSync(litFsPath).isDirectory();
              } catch {
                litExistsAsDir = false;
              }
            }
          }
          if (litWalk.resolved !== '' && (litWalk.fullIntermediates.length > 0 || litExistsAsDir)) {
            resolvedSet.add(litWalk.resolved);
            for (const inter of litWalk.fullIntermediates) {
              if (inter !== '') interSet.add(inter);
            }
          }
        }
      }
    }
  }

  const out: string[] = [...resolvedSet];
  for (const p of interSet) {
    if (!resolvedSet.has(p)) out.push(p);
  }
  if (out.length > MAX_CWD_CANDIDATES) {
    throw new Error(`directory candidate expansion exceeded ${MAX_CWD_CANDIDATES}-item limit (REQ-HRN-071)`);
  }
  return out.length > 0 ? out : [...currentCwds];
}

export function resolveExpandedDirCandidates(
  tok: ShellToken,
  currentCwds: readonly string[],
  prevCwds: readonly string[],
  env: Record<string, string | undefined>,
  dirStack: readonly (readonly string[])[] = [],
  screenCredentials = true,
): { dirs: string[]; credentialHit: string | null } {
  const rawDirCands = expandDirTokenRawCandidates(tok, prevCwds, currentCwds, env, dirStack);
  const nextSet = new Set<string>();
  for (const dirCand of rawDirCands) {
    if (dirCand === '') continue;
    if (screenCredentials) {
      for (const baseCwd of currentCwds) {
        const hit = matchCredentialPath(dirCand, env, baseCwd);
        if (hit !== null) return { dirs: [], credentialHit: hit };
      }
    }
    for (const resolvedDir of resolveDirTokenCandidates(dirCand, currentCwds, env)) {
      nextSet.add(resolvedDir);
      if (nextSet.size > MAX_CWD_CANDIDATES) {
        throw new Error(`directory candidate expansion exceeded ${MAX_CWD_CANDIDATES}-item limit (REQ-HRN-071)`);
      }
    }
  }
  return { dirs: nextSet.size > 0 ? [...nextSet] : [...currentCwds], credentialHit: null };
}

export function extractCdTarget(cmdLower: string, rest: readonly ShellToken[]): string | null {
  if (cmdLower === 'cd' || cmdLower === 'chdir') {
    let i = 0;
    while (i < rest.length) {
      const t = pickDirToken(rest[i]);
      if (t === '--') {
        i += 1;
        break;
      }
      if (/^-[LPe@sq]+$/.test(t) || t.toLowerCase() === '/d') {
        i += 1;
        continue;
      }
      break;
    }
    return i < rest.length ? pickDirToken(rest[i]) : '~';
  }
  if (cmdLower === 'pushd') {
    let i = 0;
    while (i < rest.length) {
      const t = pickDirToken(rest[i]);
      if (t === '--') {
        i += 1;
        break;
      }
      if (/^-[nLPe@sq]+$/.test(t) || t.toLowerCase() === '/d') {
        i += 1;
        continue;
      }
      break;
    }
    return i < rest.length ? pickDirToken(rest[i]) : null;
  }
  if (cmdLower === 'set-location' || cmdLower === 'sl' || cmdLower === 'push-location') {
    const tok = extractSetLocationToken(rest);
    return tok === null ? null : pickDirToken(tok);
  }
  return null;
}

function extractSetLocationToken(rest: readonly ShellToken[]): ShellToken | null {
  for (let i = 0; i < rest.length; i++) {
    const tok = rest[i];
    const t = pickDirToken(tok);
    const low = t.toLowerCase();
    if (low === '-path' || low === '-literalpath') {
      return i + 1 < rest.length ? rest[i + 1] : null;
    }
    if (low.startsWith('-path:')) {
      const rawColon = tok.raw.indexOf(':');
      return sliceShellToken(tok, 6, rawColon !== -1 ? rawColon + 1 : 6);
    }
    if (low.startsWith('-literalpath:')) {
      const rawColon = tok.raw.indexOf(':');
      return sliceShellToken(tok, 13, rawColon !== -1 ? rawColon + 1 : 13);
    }
    if (!t.startsWith('-')) return tok;
  }
  return null;
}

export interface CdTransition {
  kind: 'none' | 'swap-prev' | 'push-and-set' | 'push-stack-only' | 'set' | 'swap-top' | 'rotate-stack' | 'rotate-stack-only';
  nextCwds?: string[];
  rotateIndex?: number;
}

export interface PopdTransition {
  kind: 'none' | 'pop-and-set' | 'remove-stack-index';
  stackIndex?: number;
}

export interface DirStackState {
  currentCwds: string[];
  prevCwds: string[];
  dirStack: string[][];
}

export interface GitCResolution {
  dirs: string[];
  changed: boolean;
  nextIndex: number;
  altNextIndices?: number[];
  credentialHit: string | null;
}

/**
 * Resolves wrapper directory groups (e.g. `env -C` / `--chdir`) with per-token
 * variant unioning and, on duplicate flags, both cumulative and last-flag-wins
 * resolutions bounded by `MAX_CWD_CANDIDATES`.
 */
export function resolveWrapperDirGroups(
  groups: readonly (readonly ShellToken[])[],
  preCwds: readonly string[],
  prevCwds: readonly string[],
  env: Record<string, string | undefined>,
  dirStack: readonly (readonly string[])[] = [],
  screenCredentials = true,
): { dirs: string[]; credentialHit: string | null } {
  if (groups.length === 0) return { dirs: [...preCwds], credentialHit: null };
  const resolveGroup = (group: readonly ShellToken[], bases: readonly string[]): { dirs: string[]; credentialHit: string | null } => {
    const outSet = new Set<string>();
    for (const tok of group) {
      const res = resolveExpandedDirCandidates(tok, bases, prevCwds, env, dirStack, screenCredentials);
      if (res.credentialHit !== null) return { dirs: [], credentialHit: res.credentialHit };
      for (const d of res.dirs) {
        outSet.add(d);
        if (outSet.size > MAX_CWD_CANDIDATES) {
          throw new Error(`directory candidate expansion exceeded ${MAX_CWD_CANDIDATES}-item limit (REQ-HRN-071)`);
        }
      }
    }
    return { dirs: outSet.size > 0 ? [...outSet] : [...bases], credentialHit: null };
  };

  let cumulative = [...preCwds];
  for (const group of groups) {
    const res = resolveGroup(group, cumulative);
    if (res.credentialHit !== null) return res;
    cumulative = res.dirs;
  }
  if (groups.length === 1) return { dirs: cumulative, credentialHit: null };

  const lastRes = resolveGroup(groups[groups.length - 1], preCwds);
  if (lastRes.credentialHit !== null) return lastRes;
  const merged = new Set<string>(cumulative);
  for (const d of lastRes.dirs) {
    merged.add(d);
    if (merged.size > MAX_CWD_CANDIDATES) {
      throw new Error(`directory candidate expansion exceeded ${MAX_CWD_CANDIDATES}-item limit (REQ-HRN-071)`);
    }
  }
  return { dirs: [...merged], credentialHit: null };
}

const MAX_GIT_C_BRANCH_DEPTH = 8;

/**
 * Resolves `git -C` option chains, supporting elidable empty parameters,
 * parameter/brace-expanded `-C` flags, bare-and-attached flag overlaps, and
 * both single-step and cumulative multi-variant expansions bounded by
 * `MAX_CWD_CANDIDATES`.
 */
export function resolveGitCFlags(
  rest: readonly ShellToken[],
  activeCwds: readonly string[],
  prevCwds: readonly string[],
  env: Record<string, string | undefined>,
  dirStack: readonly (readonly string[])[] = [],
  branchDepth = 0,
): GitCResolution {
  let gitCwds = [...activeCwds];
  let changed = false;
  let i = 0;

  while (i < rest.length) {
    const cur = rest[i];
    const t = pickDirToken(cur);
    const hasExp = cur.hasUnquotedBrace || t.includes('${');
    const cleanVariants = hasExp ? cleanExpandedVariants(expandWordVariants(cur), t) : [t];
    const flagVariants = cleanVariants.filter((v) => v.startsWith('-'));

    if (flagVariants.length === 0) {
      if (
        canTokenElide(cur) &&
        (cleanVariants.every((v) => v === '') || (i + 1 < rest.length && (pickDirToken(rest[i + 1]).startsWith('-') || canTokenElide(rest[i + 1]))))
      ) {
        i += 1;
        continue;
      }
      break;
    }

    const attachedDirs = flagVariants.filter((v) => v.startsWith('-C') && v.length > 2).map((v) => v.slice(2));
    const hasBareC = flagVariants.includes('-C');

    if (attachedDirs.length > 0) {
      const merged = new Set<string>();
      const addDirs = (dirs: readonly string[]): void => {
        for (const d of dirs) {
          merged.add(d);
          if (merged.size > MAX_CWD_CANDIDATES) {
            throw new Error(`directory candidate expansion exceeded ${MAX_CWD_CANDIDATES}-item limit (REQ-HRN-071)`);
          }
        }
      };

      if (!hasExp && t.startsWith('-C') && t.length > 2) {
        const res = resolveExpandedDirCandidates(sliceAfterPrefix(cur, 2, '-C'), gitCwds, prevCwds, env, dirStack, true);
        if (res.credentialHit !== null) return { dirs: [], changed, nextIndex: i, credentialHit: res.credentialHit };
        addDirs(res.dirs);
      } else {
        // Evaluate both single-step per-variant resolution and cumulative left-to-right
        // composition (e.g. brace-expanded `git -{C..C}{nested,../symHome}`).
        let cumulative = [...gitCwds];
        for (const dirVal of attachedDirs) {
          const tok = makeLiteralToken(dirVal);
          const singleRes = resolveExpandedDirCandidates(tok, gitCwds, prevCwds, env, dirStack, true);
          if (singleRes.credentialHit !== null) return { dirs: [], changed, nextIndex: i, credentialHit: singleRes.credentialHit };
          addDirs(singleRes.dirs);

          const cumRes = resolveExpandedDirCandidates(tok, cumulative, prevCwds, env, dirStack, true);
          if (cumRes.credentialHit !== null) return { dirs: [], changed, nextIndex: i, credentialHit: cumRes.credentialHit };
          cumulative = cumRes.dirs;
          addDirs(cumulative);
        }
      }

      if (hasBareC && i + 1 < rest.length) {
        if (branchDepth >= MAX_GIT_C_BRANCH_DEPTH) {
          throw new Error(`git -C branch nesting exceeded ${MAX_GIT_C_BRANCH_DEPTH}-branch limit (REQ-HRN-071)`);
        }
        const attachedCwds = merged.size > 0 ? [...merged] : gitCwds;
        const attachedBranch = resolveGitCFlags(rest.slice(i + 1), attachedCwds, prevCwds, env, dirStack, branchDepth + 1);
        if (attachedBranch.credentialHit !== null) return { dirs: [], changed: true, nextIndex: i, credentialHit: attachedBranch.credentialHit };

        const bareRes = resolveExpandedDirCandidates(rest[i + 1], gitCwds, prevCwds, env, dirStack, true);
        if (bareRes.credentialHit !== null) return { dirs: [], changed: true, nextIndex: i, credentialHit: bareRes.credentialHit };
        const bareBranch = resolveGitCFlags(rest.slice(i + 2), bareRes.dirs, prevCwds, env, dirStack, branchDepth + 1);
        if (bareBranch.credentialHit !== null) return { dirs: [], changed: true, nextIndex: i, credentialHit: bareBranch.credentialHit };

        const unionDirs = new Set<string>();
        for (const d of [...attachedBranch.dirs, ...bareBranch.dirs]) {
          unionDirs.add(d);
          if (unionDirs.size > MAX_CWD_CANDIDATES) {
            throw new Error(`directory candidate expansion exceeded ${MAX_CWD_CANDIDATES}-item limit (REQ-HRN-071)`);
          }
        }
        const idxSet = new Set<number>([
          i + 1 + attachedBranch.nextIndex,
          ...(attachedBranch.altNextIndices ?? []).map((x) => i + 1 + x),
          i + 2 + bareBranch.nextIndex,
          ...(bareBranch.altNextIndices ?? []).map((x) => i + 2 + x),
        ]);
        const sortedIndices = [...idxSet].sort((a, b) => a - b);
        return {
          dirs: [...unionDirs],
          changed: true,
          nextIndex: sortedIndices[0],
          altNextIndices: sortedIndices.slice(1),
          credentialHit: null,
        };
      }

      gitCwds = merged.size > 0 ? [...merged] : gitCwds;
      changed = true;
      i += 1;
      continue;
    }

    if (t === '-C' || hasBareC) {
      if (i + 1 < rest.length) {
        const res = resolveExpandedDirCandidates(rest[i + 1], gitCwds, prevCwds, env, dirStack, true);
        if (res.credentialHit !== null) return { dirs: [], changed, nextIndex: i, credentialHit: res.credentialHit };
        gitCwds = res.dirs;
        changed = true;
      }
      i += 2;
      continue;
    }

    if (flagVariants.some((v) => /^(?:-c|--(?:git-dir|work-tree|namespace|super-prefix|config-env))$/.test(v))) {
      i += 2;
    } else {
      i += 1;
    }
  }

  return { dirs: gitCwds, changed, nextIndex: i, credentialHit: null };
}

/** Applies a resolved `cd`/`pushd` transition to `state` (shared by `credential-guard` and `test-first`). */
export function applyDirStackTransition(state: DirStackState, transition: CdTransition): void {
  if (transition.kind === 'swap-prev') {
    if (state.prevCwds.length > 0) {
      const next = state.prevCwds;
      state.prevCwds = state.currentCwds;
      state.currentCwds = next;
    }
  } else if (transition.kind === 'swap-top') {
    const top = state.dirStack.pop();
    if (top !== undefined) {
      state.dirStack.push(state.currentCwds);
      state.prevCwds = state.currentCwds;
      state.currentCwds = top;
    }
  } else if (transition.kind === 'rotate-stack' && transition.rotateIndex !== undefined) {
    const dirs = [state.currentCwds, ...[...state.dirStack].reverse()];
    const r = transition.rotateIndex;
    if (r > 0 && r < dirs.length) {
      const rotated = [...dirs.slice(r), ...dirs.slice(0, r)];
      state.prevCwds = state.currentCwds;
      state.currentCwds = rotated[0];
      state.dirStack.length = 0;
      state.dirStack.push(...rotated.slice(1).reverse());
    }
  } else if (transition.kind === 'rotate-stack-only' && transition.rotateIndex !== undefined) {
    const dirs = [state.currentCwds, ...[...state.dirStack].reverse()];
    const r = transition.rotateIndex;
    if (r > 0 && r < dirs.length) {
      // Union real bash full-stack rotation (CWD kept unchanged) with zsh unchanged stack per slot.
      const rotated = [...dirs.slice(r), ...dirs.slice(0, r)];
      const bashStack = rotated.slice(1).reverse();
      const zshStack = state.dirStack;
      const merged: string[][] = [];
      for (let idx = 0; idx < zshStack.length; idx++) {
        const union = [...new Set([...bashStack[idx], ...zshStack[idx]])];
        if (union.length > MAX_CWD_CANDIDATES) {
          throw new Error(`directory candidate expansion exceeded ${MAX_CWD_CANDIDATES}-item limit (REQ-HRN-071)`);
        }
        merged.push(union);
      }
      state.dirStack.length = 0;
      state.dirStack.push(...merged);
    }
  } else if (transition.kind === 'push-stack-only' && transition.nextCwds !== undefined) {
    state.dirStack.push(transition.nextCwds);
  } else if (transition.kind === 'push-and-set' && transition.nextCwds !== undefined) {
    state.dirStack.push(state.currentCwds);
    state.prevCwds = state.currentCwds;
    state.currentCwds = transition.nextCwds;
  } else if (transition.kind === 'set' && transition.nextCwds !== undefined) {
    state.prevCwds = state.currentCwds;
    state.currentCwds = transition.nextCwds;
  }
}

/**
 * Resolves bash/zsh `popd [-n] [+N | -N]` directory-stack transitions without
 * mutating the caller's stack. Index `0` without `-n` pops into active CWD;
 * `-n` or non-zero indices remove the matching stack slot while keeping CWD.
 */
export function resolvePopdTransition(rest: readonly ShellToken[], dirStackLength: number): PopdTransition {
  if (dirStackLength <= 0) return { kind: 'none' };
  let suppressCd = false;
  let indexArg: string | null = null;
  let sawDoubleDash = false;

  for (const tok of rest) {
    const variants = cleanExpandedVariants(expandWordVariants(tok), tok.posix);
    if (variants.every((v) => v === '')) continue;
    if (!sawDoubleDash && variants.includes('--')) {
      sawDoubleDash = true;
      continue;
    }
    if (!sawDoubleDash && variants.some((v) => /^-n+$/.test(v))) {
      suppressCd = true;
      continue;
    }
    const idxMatch = variants.find((v) => /^[+-]\d+$/.test(v));
    if (idxMatch !== undefined && indexArg === null) {
      indexArg = idxMatch;
      continue;
    }
    if (canTokenElide(tok)) continue;
  }

  const total = dirStackLength + 1;
  let targetIdx = 0;
  if (indexArg !== null) {
    const sign = indexArg[0];
    const n = Number.parseInt(indexArg.slice(1), 10);
    if (!Number.isFinite(n) || n < 0 || n >= total) return { kind: 'none' };
    targetIdx = sign === '+' ? n : total - 1 - n;
  }

  if (targetIdx === 0 && !suppressCd) {
    return { kind: 'pop-and-set' };
  }
  if (targetIdx === 0) {
    return { kind: 'remove-stack-index', stackIndex: dirStackLength - 1 };
  }
  return { kind: 'remove-stack-index', stackIndex: dirStackLength - targetIdx };
}

export function resolveCdTransition(
  cmdLowerInput: string | readonly string[],
  rest: readonly ShellToken[],
  activeCwds: readonly string[],
  prevCwds: readonly string[],
  env: Record<string, string | undefined>,
  cdPath = '',
  dirStack: readonly (readonly string[])[] = [],
): CdTransition {
  const cmdList = typeof cmdLowerInput === 'string' ? [cmdLowerInput] : cmdLowerInput;
  const cmdLower = cmdList.find((c) => c === 'cd' || c === 'chdir' || c === 'pushd' || c === 'set-location' || c === 'sl' || c === 'push-location') ?? '';
  if (cmdLower === 'cd' || cmdLower === 'chdir' || cmdLower === 'pushd') {
    const isPushd = cmdLower === 'pushd';
    const expandedArgs: Array<{ val: string; fromBrace: boolean; elidable: boolean }> = [];
    for (const tok of rest) {
      const elidable = canTokenElide(tok);
      if (tok.hasUnquotedBrace) {
        for (const item of expandBracesUnits(pickDirUnits(tok))) {
          expandedArgs.push({ val: item, fromBrace: true, elidable });
        }
      } else {
        expandedArgs.push({ val: pickDirToken(tok), fromBrace: false, elidable });
      }
    }

    const isOpt = (t: string): boolean => (isPushd ? /^-[nLPe@sq]+$/.test(t) : /^-[LPe@sq]+$/.test(t)) || t.toLowerCase() === '/d';
    const elidedNonEmptyDirs: string[] = [];
    let k = 0;
    let sawDoubleDash = false;
    let suppressCd = false;
    while (k < expandedArgs.length) {
      const item = expandedArgs[k];
      const t = item.val;
      const pVals = expandParamExprs(t);
      const cleanVals = cleanExpandedVariants(pVals, t);
      if (t === '--' || (k + 1 < expandedArgs.length && cleanVals.includes('--'))) {
        k += 1;
        sawDoubleDash = true;
        break;
      }
      const matchedOpt = isOpt(t) ? t : k + 1 < expandedArgs.length ? cleanVals.find(isOpt) : undefined;
      if (matchedOpt !== undefined) {
        if (isPushd && matchedOpt.includes('n')) suppressCd = true;
        k += 1;
        continue;
      }
      if (k + 1 < expandedArgs.length && item.elidable && pVals.includes('')) {
        for (const pv of pVals) {
          if (pv !== '' && pv !== '--' && !isOpt(pv)) elidedNonEmptyDirs.push(pv);
        }
        k += 1;
        continue;
      }
      break;
    }

    let posItems = expandedArgs.slice(k);
    while (posItems.length > 1) {
      const firstVals = expandParamExprs(posItems[0].val);
      if (!(posItems[0].elidable && firstVals.includes(''))) break;
      for (const fv of firstVals) {
        if (fv !== '' && fv !== '--' && !isOpt(fv)) elidedNonEmptyDirs.push(fv);
      }
      posItems = posItems.slice(1);
    }
    if (posItems.length === 0) {
      if (isPushd) {
        if (dirStack.length === 0 || suppressCd) return { kind: 'none' };
        return { kind: 'swap-top' };
      }
      const homeCwds = resolveDirTokenCandidates('~', activeCwds, env);
      return { kind: 'set', nextCwds: homeCwds };
    }
    if (!isPushd && posItems.length === 1 && posItems[0].val === '-' && elidedNonEmptyDirs.length === 0) {
      return { kind: 'swap-prev' };
    }
    if (isPushd && !sawDoubleDash && posItems.length === 1) {
      const rotVals = cleanExpandedVariants(expandParamExprs(posItems[0].val), posItems[0].val);
      const rotArg = rotVals.find((v) => /^[+-]\d+$/.test(v));
      if (rotArg !== undefined) {
        const sign = rotArg[0];
        const n = Number.parseInt(rotArg.slice(1), 10);
        const total = dirStack.length + 1;
        if (!Number.isFinite(n) || n < 0 || n >= total) return { kind: 'none' };
        const rotateIndex = sign === '+' ? n : total - 1 - n;
        if (rotateIndex === 0) return { kind: 'none' };
        return { kind: suppressCd ? 'rotate-stack-only' : 'rotate-stack', rotateIndex };
      }
    }

    const dirItems: string[] = [...elidedNonEmptyDirs];
    if (!isPushd && posItems.length === 2) {
      const [oldItem, newItem] = posItems;
      const oldVals = expandParamExprs(oldItem.val);
      const newVals = expandParamExprs(newItem.val);
      for (const ov of oldVals) dirItems.push(ov);
      if (oldItem.fromBrace || newItem.fromBrace || (oldItem.elidable && oldVals.includes(''))) {
        for (const nv of newVals) dirItems.push(nv);
      }
      for (const ov of oldVals) {
        if (ov === '') continue;
        for (const nv of newVals) {
          for (const baseCwd of activeCwds) {
            if (baseCwd.includes(ov)) {
              dirItems.push(baseCwd.replace(ov, nv));
            }
          }
        }
      }
    } else if (posItems.some((item) => item.fromBrace)) {
      for (const item of posItems) {
        for (const v of expandParamExprs(item.val)) dirItems.push(v);
      }
    } else {
      for (let idx = 0; idx < posItems.length; idx++) {
        const vals = expandParamExprs(posItems[idx].val);
        for (const v of vals) dirItems.push(v);
        if (!(posItems[idx].elidable && vals.includes(''))) break;
      }
    }

    let cdPathBases: string[] | null = null;
    const getCdPathBases = (): string[] => {
      if (cdPathBases !== null) return cdPathBases;
      const baseSet = new Set<string>(activeCwds);
      for (const rawEntry of splitCdPathEntries(cdPath)) {
        if (rawEntry === '') continue;
        for (const resolvedBase of resolveDirTokenCandidates(rawEntry, activeCwds, env)) {
          baseSet.add(resolvedBase);
          if (baseSet.size > MAX_CWD_CANDIDATES) {
            throw new Error(`directory candidate expansion exceeded ${MAX_CWD_CANDIDATES}-item limit (REQ-HRN-071)`);
          }
        }
      }
      cdPathBases = [...baseSet];
      return cdPathBases;
    };

    const nextSet = new Set<string>();
    for (const rawDir of dirItems) {
      if (!isPushd && rawDir === '-') {
        for (const prev of prevCwds) {
          nextSet.add(prev);
          if (nextSet.size > MAX_CWD_CANDIDATES) {
            throw new Error(`directory candidate expansion exceeded ${MAX_CWD_CANDIDATES}-item limit (REQ-HRN-071)`);
          }
        }
        continue;
      }
      for (const dirItem of expandCwdRefCandidate(rawDir, prevCwds, activeCwds, env, dirStack)) {
        const searchBases = !isPushd && cdPath !== '' && isCdPathEligible(dirItem) ? getCdPathBases() : activeCwds;
        for (const resolvedDir of resolveDirTokenCandidates(dirItem, searchBases, env)) {
          nextSet.add(resolvedDir);
          if (nextSet.size > MAX_CWD_CANDIDATES) {
            throw new Error(`directory candidate expansion exceeded ${MAX_CWD_CANDIDATES}-item limit (REQ-HRN-071)`);
          }
        }
      }
    }
    const nextCwds = nextSet.size > 0 ? [...nextSet] : [...activeCwds];
    return { kind: isPushd ? (suppressCd ? 'push-stack-only' : 'push-and-set') : 'set', nextCwds };
  }

  if (cmdLower === 'set-location' || cmdLower === 'sl' || cmdLower === 'push-location') {
    const targetTok = extractSetLocationToken(rest);
    if (targetTok === null) return { kind: 'none' };
    const { dirs } = resolveExpandedDirCandidates(targetTok, activeCwds, prevCwds, env, dirStack, false);
    return { kind: cmdLower === 'push-location' ? 'push-and-set' : 'set', nextCwds: dirs };
  }
  return { kind: 'none' };
}

const POSIX_SHELL_NAMES = new Set(['sh', 'bash', 'zsh', 'dash', 'ksh', 'ash', 'fish', 'csh', 'tcsh']);

export function extractNestedInterpreterCommands(
  cmdLowerInput: string | readonly string[],
  rest: readonly ShellToken[],
  hereStrings: readonly ShellToken[] = [],
): string[] {
  const cmdLowers = typeof cmdLowerInput === 'string' ? [cmdLowerInput] : cmdLowerInput;
  const out = new Set<string>();
  const addPayloadToken = (tok: ShellToken): void => {
    if (tok.posix !== '') {
      out.add(tok.posix);
      for (const expanded of expandParamExprs(tok.posix)) {
        if (expanded !== '') out.add(expanded);
      }
    }
    if (tok.raw !== tok.posix && tok.raw !== '') out.add(tok.raw);
  };
  const addHereStrings = (): void => {
    for (const hs of hereStrings) addPayloadToken(hs);
  };

  for (const cmdLower of cmdLowers) {
    if (POSIX_SHELL_NAMES.has(cmdLower)) {
      addHereStrings();
      let i = 0;
      let foundC = false;
      while (i < rest.length) {
        const variants = cleanExpandedVariants(expandWordVariants(rest[i]), rest[i].posix);
        if (variants.some((t) => t === '--' || t === '-')) {
          i += 1;
          break;
        }
        if (variants.some((t) => t === '--rcfile' || t === '--init-file')) {
          i += 2;
          continue;
        }
        if (cmdLower === 'fish' && variants.includes('--command')) {
          foundC = true;
          i += 1;
          continue;
        }
        if (cmdLower === 'fish') {
          const fishEqs = variants.filter((t) => t.startsWith('--command='));
          if (fishEqs.length > 0) {
            for (const fishEq of fishEqs) {
              const val = fishEq.slice('--command='.length);
              if (val !== '') out.add(val);
            }
            break;
          }
        }
        const shortOpts = variants.filter((t) => /^-[A-Za-z0-9]+$/.test(t) || /^-[A-Za-z0-9]*[oO][A-Za-z0-9_-]+$/.test(t));
        if (shortOpts.length > 0) {
          let consumesNext = false;
          for (const shortOpt of shortOpts) {
            for (let k = 1; k < shortOpt.length; k++) {
              const ch = shortOpt[k];
              if (ch === 'c') foundC = true;
              if (ch === 'o' || ch === 'O') {
                if (k === shortOpt.length - 1) consumesNext = true;
                break;
              }
            }
          }
          i += consumesNext ? 2 : 1;
          continue;
        }
        const plusOpts = variants.filter((t) => /^\+[A-Za-z0-9]+$/.test(t) || /^\+[A-Za-z0-9]*[oO][A-Za-z0-9_-]+$/.test(t));
        if (plusOpts.length > 0) {
          let consumesNext = false;
          for (const plusOpt of plusOpts) {
            for (let k = 1; k < plusOpt.length; k++) {
              const ch = plusOpt[k];
              if (ch === 'o' || ch === 'O') {
                if (k === plusOpt.length - 1) consumesNext = true;
                break;
              }
            }
          }
          i += consumesNext ? 2 : 1;
          continue;
        }
        if (variants.some((t) => /^--[A-Za-z][A-Za-z0-9_-]*(?:=[^\s]*)?$/.test(t))) {
          i += 1;
          continue;
        }
        if (
          canTokenElide(rest[i]) &&
          (variants.every((v) => v === '') ||
            (!foundC && i + 1 < rest.length && (rest[i + 1].posix.startsWith('-') || rest[i + 1].posix.startsWith('+') || canTokenElide(rest[i + 1]))))
        ) {
          i += 1;
          continue;
        }
        break;
      }
      if (foundC && i < rest.length) {
        addPayloadToken(rest[i]);
      }
      continue;
    }

    if (cmdLower === 'eval') {
      const start = rest[0] && cleanExpandedVariants(expandWordVariants(rest[0]), rest[0].posix).includes('--') ? 1 : 0;
      if (start < rest.length) {
        const joinedPosix = rest
          .slice(start)
          .map((t) => t.posix)
          .join(' ');
        const joinedRaw = rest
          .slice(start)
          .map((t) => t.raw)
          .join(' ');
        if (joinedPosix !== '') out.add(joinedPosix);
        if (joinedRaw !== '' && joinedRaw !== joinedPosix) out.add(joinedRaw);
      }
      continue;
    }

    if (cmdLower === 'cmd') {
      addHereStrings();
      for (let i = 0; i < rest.length; i++) {
        const variants = cleanExpandedVariants(expandWordVariants(rest[i]), rest[i].posix);
        const lowVariants = [...new Set([rest[i].raw.toLowerCase(), ...variants.map((v) => v.toLowerCase())])];
        if (lowVariants.some((low) => low === '/c' || low === '/k')) {
          if (i + 1 < rest.length) {
            out.add(
              rest
                .slice(i + 1)
                .map((t) => t.raw)
                .join(' '),
            );
          }
          break;
        }
        const attachedList = lowVariants.filter((low) => (low.startsWith('/c') || low.startsWith('/k')) && low.length > 2 && !low.includes('${'));
        if (attachedList.length > 0) {
          const tail = rest.slice(i + 1).map((t) => t.raw);
          for (const attached of attachedList) {
            const first = rest[i].raw.length > 2 && /^\/[ck]/i.test(rest[i].raw) && !rest[i].raw.includes('${') ? rest[i].raw.slice(2) : attached.slice(2);
            out.add([first, ...tail].join(' '));
          }
          break;
        }
        if (!lowVariants.some((low) => low.startsWith('/'))) break;
      }
      continue;
    }

    if (cmdLower === 'pwsh' || cmdLower === 'powershell') {
      addHereStrings();
      for (let i = 0; i < rest.length; i++) {
        const variants = cleanExpandedVariants(expandWordVariants(rest[i]), rest[i].posix);
        const allVariants = [...new Set([rest[i].raw, ...variants])];
        if (allVariants.some((v) => /^-(?:c|co|com|comm|comma|comman|command|cmd)$/i.test(v))) {
          if (i + 1 < rest.length) {
            const joinedRaw = rest
              .slice(i + 1)
              .map((t) => t.raw)
              .join(' ');
            const joinedPosix = rest
              .slice(i + 1)
              .map((t) => t.posix)
              .join(' ');
            if (joinedRaw !== '') out.add(joinedRaw);
            if (joinedPosix !== '' && joinedPosix !== joinedRaw) out.add(joinedPosix);
          }
          break;
        }
        const colonVs = allVariants.filter((v) => /^-(?:c|co|com|comm|comma|comman|command|cmd):(.+)$/i.test(v) && !v.includes('${'));
        if (colonVs.length > 0) {
          for (const colonV of colonVs) {
            const colonM = /^-(?:c|co|com|comm|comma|comman|command|cmd):(.+)$/i.exec(colonV);
            if (colonM !== null) out.add(colonM[1]);
          }
          break;
        }
      }
    }
  }

  return [...out];
}

function updateShellCdPath(cmdLowers: readonly string[], rest: readonly ShellToken[], current: string): string {
  if (cmdLowers.some((c) => c === 'export' || c === 'typeset' || c === 'declare' || c === 'local')) {
    for (const tok of rest) {
      if (tok.posix.startsWith('CDPATH=')) {
        return pickDirToken(tok).slice('CDPATH='.length);
      }
    }
  } else if (cmdLowers.includes('unset')) {
    for (const tok of rest) {
      if (tok.posix === 'CDPATH') return '';
    }
  }
  return current;
}

function scanCommandLine(
  commandLine: string,
  env: Record<string, string | undefined>,
  cwdInput: string | readonly string[],
  depth = 0,
  inheritedCdPath?: string,
  initialPrevCwds: readonly string[] = [],
  initialDirStack: readonly (readonly string[])[] = [],
): string | null {
  if (depth > MAX_SCAN_DEPTH) {
    throw new Error('command nesting exceeded maximum scan depth (REQ-HRN-071)');
  }
  const dirState: DirStackState = {
    currentCwds: typeof cwdInput === 'string' ? [cwdInput] : [...cwdInput],
    prevCwds: [...initialPrevCwds],
    dirStack: initialDirStack.map((d) => [...d]),
  };
  let shellCdPath = inheritedCdPath ?? env.CDPATH ?? '';
  const subshellStack: Array<{ cwds: string[]; prev: string[]; stack: string[][]; cdPath: string }> = [];

  for (const entry of parseCommandSegments(commandLine)) {
    if (entry.kind === 'push-subshell') {
      subshellStack.push({
        cwds: [...dirState.currentCwds],
        prev: [...dirState.prevCwds],
        stack: dirState.dirStack.map((d) => [...d]),
        cdPath: shellCdPath,
      });
      continue;
    }
    if (entry.kind === 'pop-subshell') {
      const saved = subshellStack.pop();
      if (saved !== undefined) {
        dirState.currentCwds = saved.cwds;
        dirState.prevCwds = saved.prev;
        shellCdPath = saved.cdPath;
        dirState.dirStack.length = 0;
        dirState.dirStack.push(...saved.stack);
      }
      continue;
    }

    const { tokens, separator, nestedCommands } = entry;
    for (const tok of tokens) {
      for (const rawCand of expandShellToken(tok)) {
        for (const cand of expandCwdRefCandidate(rawCand, dirState.prevCwds, dirState.currentCwds, env, dirState.dirStack)) {
          for (const baseCwd of dirState.currentCwds) {
            const hit = matchCredentialPath(cand, env, baseCwd);
            if (hit !== null) return hit;
          }
        }
      }
    }

    for (const nestedCmd of nestedCommands) {
      const nestedHit = scanCommandLine(nestedCmd, env, dirState.currentCwds, depth + 1, shellCdPath, dirState.prevCwds, dirState.dirStack);
      if (nestedHit !== null) return nestedHit;
    }

    const argTokens = stripPureEmptyArgTokens(tokens.filter((t) => t.role === 'arg'));
    const hereStringTokens = tokens.filter((t) => t.role === 'here-string');
    const { cmdToken, cmdLowers, rest, wrapperDirGroups, wrapperCommands, wrapperClearsEnv, inlineCdPath } = unwrapCommandArgs(argTokens);
    const activeCdPath = inlineCdPath ?? shellCdPath;
    if (cmdToken === null && inlineCdPath !== null && separator !== '|' && separator !== '|&') {
      shellCdPath = inlineCdPath;
    }
    let activeCwds = dirState.currentCwds;
    if (wrapperDirGroups.length > 0) {
      const res = resolveWrapperDirGroups(wrapperDirGroups, activeCwds, dirState.prevCwds, env, dirState.dirStack, true);
      if (res.credentialHit !== null) return res.credentialHit;
      activeCwds = res.dirs;
      const execTokens = cmdToken !== null ? [cmdToken, ...rest] : rest;
      for (const tok of execTokens) {
        for (const rawCand of expandShellToken(tok)) {
          for (const cand of expandCwdRefCandidate(rawCand, dirState.prevCwds, activeCwds, env, dirState.dirStack)) {
            for (const baseCwd of activeCwds) {
              const hit = matchCredentialPath(cand, env, baseCwd);
              if (hit !== null) return hit;
            }
          }
        }
      }
    }
    const wrapperCwds = wrapperDirGroups.length > 0 ? [...new Set([...dirState.currentCwds, ...activeCwds])] : activeCwds;
    if (wrapperCwds.length > MAX_CWD_CANDIDATES) {
      throw new Error(`directory candidate expansion exceeded ${MAX_CWD_CANDIDATES}-item limit (REQ-HRN-071)`);
    }
    const childPrevCwds = wrapperClearsEnv ? [] : dirState.prevCwds;
    const childDirStack = wrapperClearsEnv ? [] : dirState.dirStack;
    for (const wrapperCmd of wrapperCommands) {
      const nestedHit = scanCommandLine(wrapperCmd, env, wrapperCwds, depth + 1, activeCdPath, childPrevCwds, childDirStack);
      if (nestedHit !== null) return nestedHit;
    }
    if (cmdToken === null) continue;

    const nestedInterpCmds = extractNestedInterpreterCommands(cmdLowers, rest, hereStringTokens);
    for (const nestedCmd of nestedInterpCmds) {
      const nestedHit = scanCommandLine(nestedCmd, env, activeCwds, depth + 1, activeCdPath, childPrevCwds, childDirStack);
      if (nestedHit !== null) return nestedHit;
    }

    if (cmdLowers.includes('git')) {
      const gitRes = resolveGitCFlags(rest, activeCwds, dirState.prevCwds, env, dirState.dirStack);
      if (gitRes.credentialHit !== null) return gitRes.credentialHit;
      if (gitRes.changed) {
        for (const tok of rest.slice(gitRes.nextIndex)) {
          for (const rawCand of expandShellToken(tok)) {
            for (const cand of expandCwdRefCandidate(rawCand, dirState.prevCwds, gitRes.dirs, env, dirState.dirStack)) {
              for (const baseCwd of gitRes.dirs) {
                const hit = matchCredentialPath(cand, env, baseCwd);
                if (hit !== null) return hit;
              }
            }
          }
        }
      }
      continue;
    }

    if (separator === '|' || separator === '|&') continue;

    shellCdPath = updateShellCdPath(cmdLowers, rest, shellCdPath);

    if (cmdLowers.includes('popd') || cmdLowers.includes('pop-location')) {
      const popTransition = resolvePopdTransition(cmdLowers.includes('popd') ? rest : [], dirState.dirStack.length);
      if (popTransition.kind === 'pop-and-set') {
        const popped = dirState.dirStack.pop();
        if (popped !== undefined) {
          dirState.prevCwds = dirState.currentCwds;
          dirState.currentCwds = popped;
        }
      } else if (popTransition.kind === 'remove-stack-index' && popTransition.stackIndex !== undefined) {
        dirState.dirStack.splice(popTransition.stackIndex, 1);
      }
      continue;
    }

    const transition = resolveCdTransition(cmdLowers, rest, activeCwds, dirState.prevCwds, env, activeCdPath, dirState.dirStack);
    applyDirStackTransition(dirState, transition);
  }
  return null;
}

function scanValueRecursive(value: unknown, env: Record<string, string | undefined>, cwd: string, depth: number): string | null {
  if (depth > MAX_SCAN_DEPTH) throw new Error(`argument nesting exceeded maximum scan depth (${MAX_SCAN_DEPTH}) (REQ-HRN-071)`);
  if (typeof value === 'string') {
    const direct = matchCredentialPath(value, env, cwd);
    if (direct !== null) return direct;
    const trimmed = value.trim();
    if (trimmed.startsWith('{') || trimmed.startsWith('[')) {
      let parsed = false;
      let nested: unknown;
      try {
        nested = JSON.parse(trimmed);
        parsed = true;
      } catch {
        // Plain string starting with a bracket; continue token scan.
      }
      if (parsed) {
        const nestedHit = scanValueRecursive(nested, env, cwd, depth + 1);
        if (nestedHit !== null) return nestedHit;
      }
    }
    return scanCommandLine(value, env, [cwd], depth);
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
