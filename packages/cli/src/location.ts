// CLI directory-role resolution, settings reader, and RFC-0013 network/synced library location checks (REQ-STO-004, 053, 055; REQ-PTH-007; REQ-SEC-512..517, 531, 534..536).

import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { detectSyncedFolder, hashPath, type Platform, type ResolvedPaths, type ResolvePathsInput, resolvePaths, SHA256_HEX_RE } from '@viewsesh/core';

type Ro<T> = Readonly<T>;
export type LocationClass = 'local' | 'synced' | 'network' | 'unknown';
type D1 = Ro<{ realpath?: (targetPath: string) => string; readMountInfo?: () => string | null }>;
export type LocationCheckDeps = D1 & Ro<{ runMount?: () => string | null; statfsType?: (targetPath: string) => number | null }>;
type R1 = Ro<{ locationClass: LocationClass; checkedPath: string; checkedPathSha256: string; fsType: string | null }>;
export type LocationCheckResult = R1 & Ro<{ reason: string | null; syncedConfirmed: boolean; outsideWindowsProfile: boolean }>;
type SettingsOk = Ro<{ kind: 'ok'; library?: string; confirmedLocations: ReadonlySet<string>; validSettings: Ro<Record<string, unknown>> }>;
export type SettingsReadResult = Ro<{ kind: 'absent' }> | SettingsOk | Ro<{ kind: 'error'; reason: string }>;
type CheckOpts1 = Ro<{ platform: Platform; homedir: string; env: Ro<Record<string, string | undefined>> }>;
type CheckOpts = CheckOpts1 & Ro<{ confirmedLocations?: ReadonlySet<string>; deps?: LocationCheckDeps }>;

const ws = (s: string) => new Set(s.split(' '));
const [MAC_NET, MAC_LOCAL] = [ws('smbfs nfs afpfs webdav'), ws('apfs hfs')];
const LINUX_NET = ws('nfs nfs4 cifs smb3 smbfs 9p afs ceph coda ncpfs fuse.sshfs fuse.rclone fuse.gvfsd-fuse');
const [APPEARANCES, UPDATES, EDGES, DENSITIES] = [ws('system light dark'), ws('automatic notify off'), ws('top bottom left right'), ws('compact regular')];
const ZOOM_STEPS = new Set([50, 67, 75, 80, 90, 100, 110, 125, 150, 175, 200, 250, 300, 400]);
const FIELD_ID_RE = /^[a-z][a-z0-9._-]{0,63}$/;
const LINUX_MAGIC = new Map<number, string>(
  '6969:nfs 517b:smbfs ff534d42:cifs fe534d42:smb3 01021997:9p 5346414f:afs 6b414653:afs 00c36400:ceph 73757245:coda 564c:ncpfs'
    .split(' ')
    .map((s) => [Number.parseInt(s.split(':')[0] ?? '0', 16), s.split(':')[1] ?? '']),
);
const isPlain = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);
const errCode = (e: unknown): string | undefined => (typeof e === 'object' && e !== null && 'code' in e && typeof e.code === 'string' ? e.code : undefined);
const trimSep = (s: string, p: typeof path.posix): string => (s.length > p.parse(s).root.length && s.endsWith(p.sep) ? s.slice(0, -1) : s);
const underRoot = (t: string, r: string, sep: string): boolean => t === r || t.startsWith(r.endsWith(sep) ? r : r + sep);
const tryOr = <T>(fn: () => T, fb: T): T => {
  try {
    return fn();
  } catch {
    return fb;
  }
};
const validTz = (tz: string): boolean => tz.length > 0 && tryOr(() => Boolean(new Intl.DateTimeFormat('en-US', { timeZone: tz })), false);
const pickBools = (src: Record<string, unknown>, keys: readonly string[]): Record<string, boolean> => {
  const out: Record<string, boolean> = {};
  for (const k of keys) if (typeof src[k] === 'boolean') out[k] = src[k];
  return out;
};
function resolveReal(raw: string, isWin: boolean, rp: (t: string) => string): string {
  const p = isWin ? path.win32 : path.posix;
  const norm = trimSep(p.isAbsolute(raw) ? p.normalize(raw) : path.resolve(raw), p);
  const tail: string[] = [];
  for (let cur = norm; ; ) {
    try {
      const real = trimSep(rp(cur), p);
      return tail.length > 0 ? p.join(real, ...tail) : real;
    } catch {
      const parent = trimSep(p.dirname(cur), p);
      if (parent === cur) return norm;
      tail.unshift(p.basename(cur));
      cur = parent;
    }
  }
}
function findMount(checked: string, text: string, mac: boolean): string | null {
  let [bestLen, best]: [number, string | null] = [-1, null];
  for (const line of text.split('\n')) {
    let [mp, fsType] = ['', ''];
    if (mac) {
      const [onIdx, openIdx] = [line.indexOf(' on '), line.lastIndexOf(' (')];
      if (onIdx === -1 || openIdx <= onIdx + 4) continue;
      mp = trimSep(line.slice(onIdx + 4, openIdx), path.posix);
      fsType =
        line
          .slice(openIdx + 2)
          .replace(/\)\s*$/, '')
          .split(',')[0]
          ?.trim()
          .toLowerCase() ?? '';
    } else {
      const sepIdx = line.indexOf(' - ');
      if (sepIdx === -1) continue;
      const [rawMp, rawType] = [line.slice(0, sepIdx).split(' ')[4], line.slice(sepIdx + 3).split(' ')[0]];
      if (!rawMp || !rawType) continue;
      fsType = rawType.trim().toLowerCase();
      mp = trimSep(
        rawMp.replace(/\\([0-7]{3})/g, (_, o: string) => String.fromCharCode(Number.parseInt(o, 8))),
        path.posix,
      );
    }
    if (fsType && underRoot(checked, mp, '/') && mp.length > bestLen) [bestLen, best] = [mp.length, fsType];
  }
  return best;
}
const runSysMount = (): string | null => {
  const r = spawnSync('/sbin/mount', [], { encoding: 'utf8' });
  return r.status === 0 && typeof r.stdout === 'string' ? r.stdout : null;
};
const addObj = (dst: Record<string, unknown>, key: string, val: Record<string, unknown>): void => {
  if (Object.keys(val).length) dst[key] = val;
};
/** Resolves RFC-0013 directory roles for the CLI identically to the desktop app via `@viewsesh/core` without Electron imports (REQ-STO-004, REQ-STO-055, REQ-PTH-007, CLI-6).
 * @pre `input` satisfies `@viewsesh/core` `resolvePaths` pre-conditions. @post Returns the exact `ResolvedPaths` from `@viewsesh/core`. @undefinedBehaviour Propagates `resolvePaths` errors on invalid dev/test inputs. */
export function resolveCliPaths(input: ResolvePathsInput): ResolvedPaths {
  return resolvePaths(input);
}
/** Reads and validates `settings.json` in the config role directory without mutating it (REQ-STO-008, REQ-STO-050, REQ-STO-053, REQ-LOG-036, REQ-SEC-534).
 * @pre `settingsFile` is an absolute path to `settings.json`. @post Returns `'absent'`, `'ok'` with valid RFC-0011 settings and confirmed hashes, or `'error'` on unreadable/malformed JSON. @undefinedBehaviour Never modifies or creates `settings.json`. */
export function readCliSettings(settingsFile: string): SettingsReadResult {
  let parsed: unknown;
  try {
    parsed = JSON.parse(fs.readFileSync(settingsFile, 'utf8'));
  } catch (err) {
    return errCode(err) === 'ENOENT' ? { kind: 'absent' } : { kind: 'error', reason: 'Cannot read or parse settings file' };
  }
  if (!isPlain(parsed)) return { kind: 'error', reason: 'Settings root must be a JSON object' };
  if (parsed.library !== undefined && (typeof parsed.library !== 'string' || !parsed.library)) return { kind: 'error', reason: 'Invalid library value' };
  const confirmedLocations = new Set<string>();
  for (const key of ['confirmedLocations', 'confirmedSyncedLocations'] as const) {
    if (Array.isArray(parsed[key])) for (const e of parsed[key]) if (typeof e === 'string' && SHA256_HEX_RE.test(e)) confirmedLocations.add(e);
  }
  const valid: Record<string, unknown> = {};
  if (typeof parsed.appearance === 'string' && APPEARANCES.has(parsed.appearance)) valid.appearance = parsed.appearance;
  if (typeof parsed.zoom === 'number' && ZOOM_STEPS.has(parsed.zoom)) valid.zoom = parsed.zoom;
  if (typeof parsed.displayZone === 'string' && validTz(parsed.displayZone)) valid.displayZone = parsed.displayZone;
  if (typeof parsed.updates === 'string' && UPDATES.has(parsed.updates)) valid.updates = parsed.updates;
  if (isPlain(parsed.panes)) addObj(valid, 'panes', pickBools(parsed.panes, ['library', 'detail', 'statusBar']));
  if (isPlain(parsed.band)) {
    const b: Record<string, unknown> = pickBools(parsed.band, ['on']);
    if (Array.isArray(parsed.band.fields) && parsed.band.fields.length > 0 && parsed.band.fields.every((f) => typeof f === 'string' && FIELD_ID_RE.test(f))) {
      b.fields = parsed.band.fields;
    }
    if (typeof parsed.band.edge === 'string' && EDGES.has(parsed.band.edge)) b.edge = parsed.band.edge;
    if (typeof parsed.band.density === 'string' && DENSITIES.has(parsed.band.density)) b.density = parsed.band.density;
    addObj(valid, 'band', b);
  }
  if (isPlain(parsed.search)) {
    const s: Record<string, unknown> = pickBools(parsed.search, ['semantic', 'nearSpellings', 'indexingPaused']);
    const iw = parsed.search.indexWorkers;
    if (typeof iw === 'number' && Number.isInteger(iw) && iw >= 1 && iw <= 4) s.indexWorkers = iw;
    addObj(valid, 'search', s);
  }
  return { kind: 'ok', ...(typeof parsed.library === 'string' ? { library: parsed.library } : {}), confirmedLocations, validSettings: valid };
}

/** Classifies a candidate library path as `local`, `synced`, `network`, or `unknown` per RFC-0013 "Location checks" (REQ-SEC-512..517, REQ-SEC-531, REQ-SEC-534..536, D7141-154).
 * @pre `libraryDir` is a candidate library directory; `options` supplies platform, homedir, env, confirmed hashes, and optional probes. @post Computes real path of nearest existing ancestor + tail (case-folded on Windows), hashes it, checks network/synced/unknown mounts and Windows profile containment. @undefinedBehaviour Falls back safely when OS probes are unavailable. */
export function checkLibraryLocation(libraryDir: string, options: CheckOpts): LocationCheckResult {
  const [isWin, rp] = [options.platform === 'win32', options.deps?.realpath ?? ((t: string) => fs.realpathSync.native(t))];
  const checkedPath = resolveReal(libraryDir, isWin, rp);
  const checkedPathSha256 = hashPath(isWin ? checkedPath.toLowerCase() : checkedPath);
  const statfs = () => {
    if (options.deps?.statfsType) return options.deps.statfsType(checkedPath);
    const pMod = isWin ? path.win32 : path.posix;
    for (let cur = checkedPath; ; ) {
      if (fs.existsSync(cur)) return tryOr(() => Number(fs.statfsSync(cur).type), null);
      const parent = trimSep(pMod.dirname(cur), pMod);
      if (parent === cur) return null;
      cur = parent;
    }
  };
  let [locationClass, fsType, reason, outsideWindowsProfile]: [LocationClass, string | null, string | null, boolean] = ['local', null, null, false];

  const netMsg = (t: string) => `Library location is on a network file system (${t})`;
  const unkMsg = (t: string) => `Library location is on an unrecognized file system (${t})`;
  if (isWin) {
    if (checkedPath.startsWith('\\\\')) {
      const segs = checkedPath.slice(2).split('\\').filter(Boolean);
      const share = segs.length >= 2 ? `\\\\${segs[0]}\\${segs[1]}` : checkedPath;
      [locationClass, fsType, reason] = ['network', 'unc', `Library location is on network share ${share}`];
    }
    const profileReal = resolveReal(options.env.USERPROFILE || options.homedir, true, rp);
    if (!underRoot(checkedPath.toLowerCase(), profileReal.toLowerCase(), '\\')) outsideWindowsProfile = true;
  } else if (options.platform === 'darwin') {
    const out = options.deps?.runMount ? options.deps.runMount() : runSysMount();
    fsType = out !== null ? findMount(checkedPath, out, true) : null;
    if (fsType !== null) {
      if (MAC_NET.has(fsType)) [locationClass, reason] = ['network', netMsg(fsType)];
      else if (!MAC_LOCAL.has(fsType)) [locationClass, reason] = ['unknown', unkMsg(fsType)];
    } else if (statfs() === 2) [locationClass, fsType, reason] = ['network', 'nfs', netMsg('nfs')];
  } else {
    const info = options.deps?.readMountInfo ? options.deps.readMountInfo() : tryOr(() => fs.readFileSync('/proc/self/mountinfo', 'utf8'), null);
    fsType = info !== null ? findMount(checkedPath, info, false) : null;
    if (fsType !== null) {
      if (LINUX_NET.has(fsType)) [locationClass, reason] = ['network', netMsg(fsType)];
      else if (fsType.startsWith('fuse.')) [locationClass, reason] = ['unknown', unkMsg(fsType)];
    } else {
      const st = statfs();
      const net = st !== null ? LINUX_MAGIC.get(st) : undefined;
      if (net) [locationClass, fsType, reason] = ['network', net, netMsg(net)];
      else if (st === 0x65735546) [locationClass, fsType, reason] = ['unknown', 'fuse', unkMsg('fuse')];
    }
  }
  if (locationClass !== 'network') {
    const [realHome, sEnv]: [string, Record<string, string | undefined>] = [resolveReal(options.homedir, isWin, rp), { ...options.env }];
    if (isWin) {
      for (const k of ['OneDrive', 'OneDriveConsumer', 'OneDriveCommercial'] as const)
        if (sEnv[k] && path.win32.isAbsolute(sEnv[k])) sEnv[k] = resolveReal(sEnv[k], true, rp);
    }
    const synced = detectSyncedFolder(checkedPath, { platform: options.platform, homedir: realHome, env: sEnv });
    if (synced) [locationClass, reason] = ['synced', `Library location is inside a synced folder (${synced.provider})`];
  }
  const syncedConfirmed = (locationClass === 'synced' || locationClass === 'unknown') && Boolean(options.confirmedLocations?.has(checkedPathSha256));
  return { locationClass, checkedPath, checkedPathSha256, fsType, reason, syncedConfirmed, outsideWindowsProfile };
}
