// Automated toolchain pin-bump job (`npm run ci:pin-bump`, RFC-0008 REQ-BLD-133; D7141-094, D7141-117, D717a-013, D717a-015, D40ff-008).
// The CodeQL Action move follows REQ-BLD-270, REQ-BLD-271 and REQ-BLD-273 (D2f16-010, D2f16-011); a fast-tracked candidate
// of any pin passes REQ-BLD-278's advisory cover check first (D2f16-014).
import fs from 'node:fs';
import path from 'node:path';
import { parseArgs } from 'node:util';
import { isScalar, parseDocument, visit } from 'yaml';
import { isMacosMetadata } from '../../repo-check/src/macos-metadata.ts';
import { parseWorkflowActionUses } from '../../repo-check/src/tool-pins.ts';
import {
  BARE_VERSION_RE,
  BUNDLE_PREFIX,
  bareBundleVersion,
  compareParts,
  GHSA_RE,
  OBJECT_SHA_RE,
  RELEASE_TAG_RE,
  rejectedForm,
  versionParts,
} from './codeql-pin.ts';
import { advisoryFindings, globalAdvisoriesUrl } from './dependency-gate.ts';
import { mintAppJwt } from './merge.ts';

type StrMap = Record<string, string>;
type Json = Record<string, unknown>;
type HttpResp = { ok: boolean; status: number; text: string; data: unknown };
type FetchCtx = { fetch: typeof globalThis.fetch; sleep: (ms: number) => Promise<void>; token?: string };
type PrRes = { url: string; action: 'created' | 'updated' };
/** Every page read of one advisory list, or the failure that ended the read (REQ-BLD-278). */
type AdvRead = { items: unknown[]; failure?: string };
type RunCtx = {
  root: string;
  pins: Json;
  nowMs: number;
  ctx: FetchCtx;
  skipped: PinBumpSkipped[];
  errors: PinBumpError[];
  /** REQ-BLD-278: each advisory list is read once per run. */
  advReads: Map<string, Promise<AdvRead>>;
  /** REQ-BLD-278: pins that fast-track no candidate in this run after a failed advisory read or an unreadable counted entry. */
  advBlocked: Set<string>;
};
export type PinBumpErrorKind =
  | 'checksum-mismatch'
  | 'http-403-workflows'
  | 'upstream-error'
  | 'invalid-config'
  | 'codeql-pin'
  | 'stale-reference'
  | 'advisory-block';
export type PinBumpSkipped = { pin: string; reason: string };
export type PinBumpError = { pin: string; kind: PinBumpErrorKind; message: string; remediation: string };
type PinMeta = { pin: string; branch: string; title: string; from: string; to: string; record: string; securityFix: boolean };
export type PinChange = PinMeta & { advisory?: string; publishedAt: string; eligibleAt: string; files: StrMap };
export type PinBumpPrOp = { change: PinChange; repo: string; token: string; body: string };
type PinOut = { openedPrs: Array<PrRes & { pin: string; branch: string }>; summaryMarkdown: string };
export type PinBumpResult = PinOut & { exitCode: 0 | 1 | 2; inactive: boolean; changes: PinChange[]; skipped: PinBumpSkipped[]; errors: PinBumpError[] };
type IoDeps = { stdout?: (t: string) => void; stderr?: (t: string) => void; writeSummary?: (p: string, md: string) => void };
type GhDeps = { mintToken?: (repo: string, id: string, key: string, perms: StrMap) => Promise<string>; openOrUpdatePr?: (op: PinBumpPrOp) => Promise<PrRes> };
export type PinBumpDeps = IoDeps & GhDeps & { fetch?: typeof globalThis.fetch; now?: () => Date; sleep?: (ms: number) => Promise<void> };
export type PinBumpOptions = { root: string; repo?: string; dryRun?: boolean; env?: NodeJS.ProcessEnv };

const [AGE_MS, MAX_RETRIES] = [30 * 86_400_000, 3];
const [GH, RAW, NPM] = ['https://api.github.com', 'https://raw.githubusercontent.com', 'https://registry.npmjs.org'];
const PLATFORMS = ['darwin-arm64', 'linux-arm64', 'linux-x64', 'win32-arm64', 'win32-x64'] as const;
const PY_PLATS = PLATFORMS.map((p) => p.split('-') as [string, string]);
const NODE_END: Readonly<StrMap> = Object.fromEntries(PLATFORMS.map((p) => [p, p.startsWith('win32') ? `${p.replace('win32', 'win')}.zip` : `${p}.tar.xz`]));
const [SEMVER_RE, SHA64_RE, SHA40_RE] = [/^v?(\d+)\.(\d+)\.(\d+)$/, /^[0-9a-f]{64}$/, /^[0-9a-f]{40}$/];
const APP_PERMS: StrMap = { contents: 'write', pull_requests: 'write', workflows: 'write' };
const WF_403_FIX = 'Grant Workflows: Read and write to viewsesh-bot in GitHub App settings, accept the update, then re-run pins.yml (D717a-015).';
const USAGE = 'Usage: node tools/ci/src/pin-bump.ts [--dry-run] [--root <dir>] [--repo <owner/repo>] [-h|--help]\n';
const CLI_OPTS = { 'dry-run': { type: 'boolean' }, root: { type: 'string' }, repo: { type: 'string' }, help: { type: 'boolean', short: 'h' } } as const;

const isObj = (v: unknown): v is Json => typeof v === 'object' && v !== null && !Array.isArray(v);
const obj = (v: unknown, k: string): Json | undefined => (isObj(v) && isObj(v[k]) ? (v[k] as Json) : undefined);
const str = (v: unknown): string | undefined => (typeof v === 'string' && v.trim() !== '' ? v.trim() : undefined);
const fmtJson = (v: unknown): string => `${JSON.stringify(v, null, 2)}\n`;
const patchPins = (pins: Json, edit: (next: Json) => void): string => {
  const next = JSON.parse(JSON.stringify(pins)) as Json;
  edit(next);
  return fmtJson(next).replace(/\[\n\s+((?:"[^"]*"|\d+)(?:,\n\s+(?:"[^"]*"|\d+))*)\n\s+\]/g, (m, inner: string) => {
    const flat = `[${inner.replace(/\s*\n\s*/g, ' ').trim()}]`;
    return flat.length <= 120 ? flat : m;
  });
};
const ghHdr = (tok: string, j = false): StrMap => {
  const h: StrMap = { Authorization: `Bearer ${tok}`, Accept: 'application/vnd.github+json', 'X-GitHub-Api-Version': '2022-11-28', 'User-Agent': 'viewsesh' };
  return j ? { ...h, 'Content-Type': 'application/json' } : h;
};
const parseMs = (raw?: string): number | undefined => {
  const ms = raw ? Date.parse(/^\d{4}-\d{2}-\d{2}$/.test(raw) ? `${raw}T23:59:59.000Z` : raw) : Number.NaN;
  return Number.isFinite(ms) ? ms : undefined;
};
const parseVer = (raw?: string): [number, number, number] | undefined => {
  const m = raw ? SEMVER_RE.exec(raw.trim()) : null;
  return m ? [Number(m[1]), Number(m[2]), Number(m[3])] : undefined;
};
const cmpVer = (a: string, b: string): number => {
  const [pa, pb] = [parseVer(a), parseVer(b)];
  return pa && pb ? pa[0] - pb[0] || pa[1] - pb[1] || pa[2] - pb[2] : 0;
};
const fail = (s: { errors: PinBumpError[] }, pin: string, kind: PinBumpErrorKind, message: string, remediation: string): undefined =>
  void s.errors.push({ pin, kind, message, remediation });
const mkChange = (s: RunCtx, pin: string, v: [string, string], rec: string, pubMs: number, files: StrMap, adv?: string, title?: string): PinChange => ({
  ...{ pin, branch: `chore/pin-bump-${pin.replace('.', '-')}`, title: title ?? `chore(pins): bump ${pin} to ${v[1]}`, from: v[0], to: v[1] },
  ...{ record: rec, advisory: adv, publishedAt: new Date(pubMs).toISOString(), eligibleAt: new Date(pubMs + AGE_MS).toISOString() },
  securityFix: s.nowMs < pubMs + AGE_MS,
  files,
});
/** The workflow files under `.github/workflows/`, repository-relative and sorted. */
export const listWorkflows = (root: string): string[] => {
  const d = path.join(root, '.github', 'workflows');
  return (fs.existsSync(d) ? fs.readdirSync(d).filter((f) => /\.ya?ml$/.test(f) && !isMacosMetadata(f)) : []).sort().map((f) => `.github/workflows/${f}`);
};
const readRel = (root: string, rel: string): string | undefined =>
  fs.existsSync(path.join(root, ...rel.split('/'))) ? fs.readFileSync(path.join(root, ...rel.split('/')), 'utf8') : undefined;
async function httpGet(url: string, ctx: FetchCtx, expectJson = true): Promise<HttpResp> {
  const headers: StrMap = { 'user-agent': 'viewsesh-pin-bump', accept: expectJson ? 'application/json' : 'text/plain' };
  if (ctx.token && (url.startsWith(`${GH}/`) || url.startsWith(`${RAW}/`))) headers.authorization = `Bearer ${ctx.token}`;
  for (let i = 0; i <= MAX_RETRIES; i += 1) {
    try {
      const res = await ctx.fetch(url, { headers });
      const text = await res.text();
      if (res.status === 404) return { ok: false, status: 404, text, data: undefined };
      if ((res.status === 429 || res.status >= 500) && i < MAX_RETRIES) await ctx.sleep(250 * 2 ** i);
      else if (!res.ok) return { ok: false, status: res.status, text, data: undefined };
      else return { ok: true, status: res.status, text, data: expectJson && text.trim() ? JSON.parse(text) : undefined };
    } catch {
      if (i < MAX_RETRIES) await ctx.sleep(250 * 2 ** i);
      else return { ok: false, status: 0, text: 'network error', data: undefined };
    }
  }
  return { ok: false, status: 0, text: 'retries exhausted', data: undefined };
}
function parseChecksums(text: string): Map<string, string> {
  const map = new Map<string, string>();
  for (const raw of text.replace(/\r\n/g, '\n').split('\n')) {
    const m = /^([0-9a-fA-F]{64})\s+\*?(\S+)\s*$/.exec(raw.trim());
    if (m) map.set(path.posix.basename(m[2]), m[1].toLowerCase());
  }
  return map;
}
/**
 * REQ-BLD-133's security fast track for a candidate younger than 30 days: admitted when an advisory of the repository `slug`
 * names a patched version above `cur` and at or below `next`. The repository list is read as REQ-BLD-278's read of it (every
 * page, REQ-BLD-271's retries, once per run); a failed read admits nothing, is reported in `s.errors` naming the pin, the
 * endpoint and the status (exit 1) and stops every fast track of `pin` in this run (REQ-BLD-278, REQ-HRN-071).
 */
async function checkGate(s: RunCtx, pin: string, pubMs: number, slug: string, cur: string, next: string, flag = false) {
  if (flag) return { ok: true, adv: 'nodejs-index-security' as string | undefined };
  if (s.nowMs >= pubMs + AGE_MS) return { ok: true, adv: undefined as string | undefined };
  if (s.advBlocked.has(pin)) return { ok: false, adv: undefined as string | undefined };
  const list = await advRead(s, `${GH}/repos/${slug}/security-advisories`);
  if (list.failure !== undefined) {
    advFailed(s, pin, list.failure);
    return { ok: false, adv: undefined as string | undefined };
  }
  for (const adv of list.items) {
    if (!isObj(adv) || adv.withdrawn_at || adv.state === 'withdrawn' || !Array.isArray(adv.vulnerabilities)) continue;
    for (const v of adv.vulnerabilities) {
      const p = isObj(v) ? (str(v.first_patched_version) ?? str(v.patched_versions)) : undefined;
      if (p && parseVer(p) && cmpVer(cur, p) < 0 && cmpVer(next, p) >= 0) return { ok: true, adv: str(adv.ghsa_id) ?? str(adv.cve_id) ?? 'advisory' };
    }
  }
  return { ok: false, adv: undefined as string | undefined };
}
async function ghReleases(s: RunCtx, repo: string, major: number, cur: string, allowEq: boolean, pin: string) {
  const r = await httpGet(`${GH}/repos/${repo}/releases?per_page=30`, s.ctx);
  if (!r.ok || !Array.isArray(r.data)) {
    fail(s, pin, 'upstream-error', `${pin}: failed to fetch releases for ${repo} (HTTP ${r.status})`, 'Retry pins.yml once GitHub API recovers.');
    return [];
  }
  const out: Array<{ tag: string; ver: string; pubMs: number; assets: unknown[] }> = [];
  for (const x of r.data) {
    if (!isObj(x) || x.draft === true || x.prerelease === true || typeof x.tag_name !== 'string') continue;
    const [ver, pubMs] = [x.tag_name.replace(/^v/, ''), parseMs(str(x.published_at))];
    const [p, cmp] = [parseVer(ver), cmpVer(ver, cur)];
    if (p && p[0] === major && (allowEq ? cmp >= 0 : cmp > 0) && pubMs !== undefined)
      out.push({ tag: x.tag_name, ver, pubMs, assets: Array.isArray(x.assets) ? x.assets : [] });
  }
  return out.sort((a, b) => cmpVer(b.ver, a.ver));
}
async function resolveTagSha(s: RunCtx, repo: string, tag: string): Promise<string | undefined> {
  const r = await httpGet(`${GH}/repos/${repo}/tags?per_page=100`, s.ctx);
  const hit = r.ok && Array.isArray(r.data) ? r.data.find((t) => isObj(t) && str(t.name) === tag) : undefined;
  const sha = str(obj(hit, 'commit')?.sha);
  return sha && SHA40_RE.test(sha) ? sha : undefined;
}
function updateWfAction(root: string, ownerRepo: string, newSha: string, newTag: string, zizVer?: string): StrMap {
  const updated: StrMap = {};
  for (const rel of listWorkflows(root)) {
    const raw = readRel(root, rel);
    if (!raw || !parseWorkflowActionUses(rel, raw).refs.some((r) => r.ownerRepo === ownerRepo)) continue;
    const lines = raw.split('\n');
    let [changed, inZiz, zInd] = [false, false, 0];
    for (let i = 0; i < lines.length; i += 1) {
      const line = lines[i];
      if (line.trimStart().startsWith('#')) continue;
      if (line.includes(ownerRepo) && line.includes('uses:')) {
        const at = line.indexOf('@');
        const oldSha = at === -1 ? '' : (line.slice(at + 1).split(/[\s#]/, 1)[0] ?? '');
        if (at !== -1 && SHA40_RE.test(oldSha)) {
          const next = `${line.slice(0, at + 1)}${newSha} # ${newTag}`;
          if (next !== line) [lines[i], changed] = [next, true];
          if (zizVer !== undefined) [inZiz, zInd] = [true, line.search(/\S/)];
          continue;
        }
      }
      if (!inZiz || zizVer === undefined) continue;
      const ind = line.search(/\S/);
      if (ind !== -1 && ind <= zInd && line.trimStart().startsWith('-')) inZiz = false;
      else {
        const m = /^(\s*version:\s*)(['"]?)([0-9]+\.[0-9]+\.[0-9]+)\2(\s*(?:#.*)?)$/.exec(line);
        if (m) {
          const next = `${m[1]}${m[2]}${zizVer}${m[2]}${m[4]}`;
          if (next !== line) [lines[i], changed] = [next, true];
          inZiz = false;
        }
      }
    }
    if (changed) updated[rel] = lines.join('\n');
  }
  return updated;
}
function updateWfEnv(root: string, key: string, oldVal: string, newVal: string): StrMap {
  const updated: StrMap = {};
  for (const rel of listWorkflows(root)) {
    const raw = readRel(root, rel);
    if (!raw?.includes(key)) continue;
    const lines = raw.split('\n');
    let changed = false;
    for (let i = 0; i < lines.length; i += 1)
      if (lines[i].includes(`${key}:`) && lines[i].includes(oldVal)) [lines[i], changed] = [lines[i].replace(oldVal, newVal), true];
    if (changed) updated[rel] = lines.join('\n');
  }
  return updated;
}
async function evalNode(s: RunCtx, kind: 'node' | 'node.floor', idx: unknown[]) {
  const n = obj(s.pins, 'node');
  const [cur, other] = kind === 'node' ? [str(n?.current), str(n?.floor)] : [str(n?.floor), str(n?.current)];
  const [rec, major] = [str(n?.record) ?? 'docs/engineering/tool-evaluations/node.md', parseVer(cur)?.[0]];
  if (!cur || major === undefined) return undefined;
  const cands = idx
    .filter((e): e is Json => isObj(e) && typeof e.version === 'string')
    .map((e) => ({ ver: (e.version as string).replace(/^v/, ''), date: str(e.date), sec: e.security === true }))
    .filter((e) => parseVer(e.ver)?.[0] === major && cmpVer(e.ver, cur) > 0)
    .sort((a, b) => cmpVer(b.ver, a.ver));
  for (const c of cands) {
    const relR = await httpGet(`${GH}/repos/nodejs/node/releases/tags/v${c.ver}`, s.ctx);
    const [iMs, rMs] = [parseMs(c.date), relR.ok && isObj(relR.data) ? parseMs(str(relR.data.published_at)) : undefined];
    if (iMs === undefined || rMs === undefined) continue;
    const pubMs = Math.max(iMs, rMs);
    const gate = await fastTrackGate(s, kind, pubMs, 'nodejs/node', cur, c.ver, [], ['node'], c.sec);
    if (!gate.ok) continue;
    const [sumR, sqlR] = await Promise.all([
      httpGet(`https://nodejs.org/dist/v${c.ver}/SHASUMS256.txt`, s.ctx, false),
      httpGet(`${RAW}/nodejs/node/v${c.ver}/deps/sqlite/sqlite3.h`, s.ctx, false),
    ]);
    if (!sumR.ok || !sqlR.ok) return fail(s, kind, 'upstream-error', `${kind}@${c.ver}: failed to fetch SHASUMS256.txt or sqlite3.h`, 'Retry pins.yml later.');
    const sums = parseChecksums(sumR.text);
    const archives: Record<string, { file: string; sha256: string }> = {};
    for (const p of PLATFORMS) {
      const file = `node-v${c.ver}-${NODE_END[p]}`;
      const sha = sums.get(file);
      if (!sha || !SHA64_RE.test(sha))
        return fail(s, kind, 'checksum-mismatch', `${kind}@${c.ver}: missing SHA-256 for ${file}`, 'Inspect Node SHASUMS256.txt.');
      archives[p] = { file, sha256: sha };
    }
    const sqlM = /#define\s+SQLITE_VERSION\s+"(\d+\.\d+\.\d+)"/.exec(sqlR.text);
    if (!sqlM) return fail(s, kind, 'upstream-error', `${kind}@${c.ver}: missing SQLITE_VERSION in sqlite3.h`, 'Inspect deps/sqlite/sqlite3.h.');
    const pinsJson = patchPins(s.pins, (next) => {
      const nd = next.node as Json;
      const rels = obj(nd, 'releases') ?? {};
      if (cur !== other) delete rels[cur];
      rels[c.ver] = { archives, record: rec, sqlite: sqlM[1] };
      nd[kind === 'node' ? 'current' : 'floor'] = c.ver;
      const sorted: Json = {};
      for (const k of Object.keys(rels).sort()) sorted[k] = rels[k];
      nd.releases = sorted;
    });
    const files: StrMap = { '.github/tool-pins.json': pinsJson };
    if (kind === 'node') files['.node-version'] = `${c.ver}\n`;
    else {
      for (const rel of ['packages/core/package.json', 'packages/cli/package.json']) {
        const raw = readRel(s.root, rel);
        const pkg = raw ? (JSON.parse(raw) as Json) : undefined;
        if (pkg && obj(pkg, 'engines')?.node === `>=${cur}`) {
          (pkg.engines as Json).node = `>=${c.ver}`;
          files[rel] = fmtJson(pkg);
        }
      }
      Object.assign(files, updateWfEnv(s.root, 'NODE_FLOOR_VERSION', cur, c.ver));
    }
    return mkChange(s, kind, [cur, c.ver], rec, pubMs, files, gate.adv);
  }
  return undefined;
}
async function evalPython(s: RunCtx) {
  const py = obj(s.pins, 'python');
  const [cur, line, rec] = [str(py?.version), str(py?.approvedLine), str(py?.record) ?? 'docs/engineering/tool-evaluations/python.md'];
  if (!cur || !line) return undefined;
  const relR = await httpGet('https://www.python.org/api/v2/downloads/release/?is_published=true', s.ctx);
  if (!relR.ok || !Array.isArray(relR.data))
    return fail(s, 'python', 'upstream-error', `python: failed to fetch python.org (HTTP ${relR.status})`, 'Retry pins.yml once python.org recovers.');
  const cands = relR.data
    .filter((e): e is Json => isObj(e) && e.is_published === true && e.pre_release !== true && typeof e.name === 'string')
    .map((e) => ({ ver: (e.name as string).replace(/^Python\s+/, '').trim(), relDate: str(e.release_date) }))
    .filter((e) => parseVer(e.ver) !== undefined && e.ver.startsWith(`${line}.`) && cmpVer(e.ver, cur) > 0)
    .sort((a, b) => cmpVer(b.ver, a.ver));
  if (cands.length === 0) return undefined;
  const manR = await httpGet(`${RAW}/actions/python-versions/main/versions-manifest.json`, s.ctx);
  const manifest = manR.ok && Array.isArray(manR.data) ? manR.data : [];
  for (const c of cands) {
    const refR = await httpGet(`${GH}/repos/python/cpython/git/ref/tags/v${c.ver}`, s.ctx);
    const objUrl = refR.ok ? str(obj(refR.data, 'object')?.url) : undefined;
    const o = objUrl ? await httpGet(objUrl, s.ctx) : undefined;
    const d = o?.ok && isObj(o.data) ? o.data : undefined;
    const [tMs, pMs] = [parseMs(str(obj(d, 'tagger')?.date) ?? str(obj(d, 'committer')?.date)), parseMs(c.relDate)];
    if (tMs === undefined || pMs === undefined) continue;
    const pubMs = Math.max(tMs, pMs);
    const gate = await fastTrackGate(s, 'python', pubMs, 'python/cpython', cur, c.ver, [], ['python']);
    if (!gate.ok) continue;
    const mEntry = manifest.find((m) => isObj(m) && str(m.version) === c.ver);
    const mFiles = isObj(mEntry) && Array.isArray(mEntry.files) ? mEntry.files : [];
    const missing = PY_PLATS.filter(([p, a]) => !mFiles.some((f) => isObj(f) && str(f.platform) === p && str(f.arch) === a)).map(([p, a]) => `${p}-${a}`);
    if (missing.length > 0)
      return void s.skipped.push({ pin: 'python', reason: `actions/python-versions lags ${c.ver} on platforms: ${missing.join(', ')}; retrying next day` });
    const pinsJson = patchPins(s.pins, (n) => Object.assign(n.python as Json, { version: c.ver }));
    return mkChange(s, 'python', [cur, c.ver], rec, pubMs, { '.python-version': `${c.ver}\n`, '.github/tool-pins.json': pinsJson }, gate.adv);
  }
  return undefined;
}
async function evalNpm(s: RunCtx) {
  const npm = obj(s.pins, 'npm');
  const [cur, rec] = [str(npm?.version), str(npm?.record) ?? 'docs/engineering/tool-evaluations/npm-sbom.md'];
  const line = typeof npm?.approvedLine === 'number' ? npm.approvedLine : parseVer(cur)?.[0];
  if (!cur || line === undefined) return undefined;
  const r = await httpGet(`${NPM}/npm`, s.ctx);
  const times = r.ok ? obj(r.data, 'time') : undefined;
  if (!times) return fail(s, 'npm', 'upstream-error', `npm: registry fetch failed (HTTP ${r.status})`, 'Retry pins.yml once registry.npmjs.org recovers.');
  const cands = Object.entries(times)
    .filter(([v]) => parseVer(v)?.[0] === line && cmpVer(v, cur) > 0)
    .map(([v, t]) => ({ ver: v, pubMs: parseMs(str(t)) }))
    .filter((x): x is { ver: string; pubMs: number } => x.pubMs !== undefined)
    .sort((a, b) => cmpVer(b.ver, a.ver));
  for (const c of cands) {
    const gate = await fastTrackGate(s, 'npm', c.pubMs, 'npm/cli', cur, c.ver, [['npm', 'npm']], []);
    if (!gate.ok) continue;
    const rawPkg = readRel(s.root, 'package.json');
    if (!rawPkg) return undefined;
    const pkg = JSON.parse(rawPkg) as Json;
    pkg.packageManager = `npm@${c.ver}`;
    const pinsJson = patchPins(s.pins, (n) => Object.assign(n.npm as Json, { version: c.ver }));
    return mkChange(s, 'npm', [cur, c.ver], rec, c.pubMs, { 'package.json': fmtJson(pkg), '.github/tool-pins.json': pinsJson }, gate.adv);
  }
  return undefined;
}
async function evalCliTool(s: RunCtx, name: string, entry: Json) {
  const [cur, repo, rec] = [str(entry.version), str(entry.repo), str(entry.record) ?? `docs/engineering/tool-evaluations/${name}.md`];
  const [major, plats] = [parseVer(cur)?.[0], obj(entry, 'platforms')];
  if (!cur || major === undefined || !repo || !plats) return undefined;
  for (const c of await ghReleases(s, repo, major, cur, false, name)) {
    // The Go module path of a tools pin: github.com/<owner>/<repo>, with and without /v<major> of the candidate.
    const mod = `github.com/${repo}`;
    const goGlobals: Array<[string, string]> = [
      ['go', mod],
      ['go', `${mod}/v${parseVer(c.ver)?.[0] ?? major}`],
    ];
    const gate = await fastTrackGate(s, name, c.pubMs, repo, cur, c.ver, goGlobals, [name]);
    if (!gate.ok) continue;
    const sumAsset = c.assets.find((a) => isObj(a) && /(?:checksums|shasums256).*\.txt$/i.test(str(a.name) ?? '')) as Json | undefined;
    const sumUrl = str(sumAsset?.browser_download_url);
    if (!sumUrl) return fail(s, name, 'checksum-mismatch', `${name}@${c.ver}: missing *_checksums.txt asset`, 'Verify upstream checksums.');
    const sumR = await httpGet(sumUrl, s.ctx, false);
    if (!sumR.ok) return fail(s, name, 'upstream-error', `${name}@${c.ver}: failed to download ${sumUrl}`, 'Retry pins.yml later.');
    const sumMap = parseChecksums(sumR.text);
    const [nextPlats, wfFiles, envPfx] = [{} as Record<string, Json>, {} as StrMap, name.toUpperCase().replaceAll('-', '_')];
    for (const p of PLATFORMS) {
      const curP = obj(plats, p);
      const [curUrl, tpl, oldSha] = [str(curP?.url), str(curP?.pathTemplate), str(curP?.sha256)];
      if (!curUrl || !tpl || !oldSha) return undefined;
      const aName = path.posix.basename(curUrl).replaceAll(cur, c.ver);
      const asset = c.assets.find((a) => isObj(a) && str(a.name) === aName) as Json | undefined;
      const [sumSha, rawDig] = [sumMap.get(aName), str(asset?.digest)];
      const apiSha = rawDig?.startsWith('sha256:') ? rawDig.slice(7).toLowerCase() : undefined;
      if (!sumSha || !SHA64_RE.test(sumSha) || !apiSha || !SHA64_RE.test(apiSha) || apiSha !== sumSha) {
        const msg = `${name}@${c.ver} (${p}, ${aName}): checksum mismatch (checksums.txt=${sumSha ?? 'missing'}, asset.digest=${apiSha ?? 'missing'})`;
        return fail(s, name, 'checksum-mismatch', msg, 'Do not merge; verify upstream release integrity and re-run pins.yml once checksums match.');
      }
      const url = `https://github.com/${repo}/releases/download/${c.tag}/${aName}`;
      nextPlats[p] = { path: tpl.replaceAll('{version}', c.ver), pathTemplate: tpl, sha256: apiSha, url };
      Object.assign(wfFiles, updateWfEnv(s.root, `${envPfx}_SHA256`, oldSha, apiSha));
    }
    Object.assign(wfFiles, updateWfEnv(s.root, `${envPfx}_VERSION`, cur, c.ver));
    const pinsJson = patchPins(s.pins, (n) => Object.assign((n.tools as Json)[name] as Json, { version: c.ver, platforms: nextPlats }));
    return mkChange(s, name, [cur, c.ver], rec, c.pubMs, { '.github/tool-pins.json': pinsJson, ...wfFiles }, gate.adv);
  }
  return undefined;
}
async function evalZizmor(s: RunCtx) {
  const z = obj(obj(s.pins, 'actions'), 'zizmor');
  const [curTag, curVer, curSha] = [str(z?.tag), str(z?.version), str(z?.sha)];
  const [repo, rec] = [str(z?.repo) ?? 'zizmorcore/zizmor-action', str(z?.record) ?? 'docs/engineering/tool-evaluations/zizmor.md'];
  const [tMaj, vMaj] = [parseVer(curTag)?.[0], parseVer(curVer)?.[0]];
  if (!curTag || !curVer || !curSha || tMaj === undefined || vMaj === undefined) return undefined;
  for (const c of await ghReleases(s, repo, tMaj, curTag.replace(/^v/, ''), true, 'zizmor')) {
    const sha = c.tag === curTag ? curSha : await resolveTagSha(s, repo, c.tag);
    if (!sha) continue;
    const locksR = await httpGet(`${GH}/repos/${repo}/contents/support/locks?ref=${sha}`, s.ctx);
    if (!locksR.ok || !Array.isArray(locksR.data)) continue;
    const cliVers = locksR.data
      .map((e) => (isObj(e) ? /^zizmor-(\d+\.\d+\.\d+)\.(?:txt|lock)$/.exec(str(e.name) ?? '')?.[1] : undefined))
      .filter((v): v is string => Boolean(v && parseVer(v)?.[0] === vMaj && cmpVer(v, curVer) >= 0))
      .sort((a, b) => cmpVer(b, a));
    for (const cliVer of cliVers) {
      if (c.tag === curTag && cliVer === curVer) continue;
      const pypiR = await httpGet(`https://pypi.org/pypi/zizmor/${cliVer}/json`, s.ctx);
      const urls = pypiR.ok && isObj(pypiR.data) && Array.isArray(pypiR.data.urls) ? pypiR.data.urls : [];
      const times = urls.map((u) => (isObj(u) ? parseMs(str(u.upload_time_iso_8601)) : undefined)).filter((n): n is number => n !== undefined);
      if (times.length === 0) continue;
      const pubMs = Math.max(c.pubMs, ...times);
      let gate = await checkGate(s, 'zizmor', pubMs, repo, curTag.replace(/^v/, ''), c.ver);
      if (!gate.ok && cmpVer(cliVer, curVer) > 0) gate = await checkGate(s, 'zizmor', pubMs, 'zizmorcore/zizmor', curVer, cliVer);
      if (!gate.ok) continue;
      if (s.nowMs < pubMs + AGE_MS) {
        // REQ-BLD-278: the Action counts under its <owner>/<repo> at its release tag's version, the CLI under zizmorcore/zizmor and zizmor.
        const blocked =
          (c.tag !== curTag ? await fastTrackBlock(s, 'zizmor', c.ver, repo, [['actions', repo]], []) : undefined) ??
          (cliVer !== curVer ? await fastTrackBlock(s, 'zizmor', cliVer, 'zizmorcore/zizmor', [['pip', 'zizmor']], []) : undefined);
        if (blocked !== undefined) {
          s.skipped.push({ pin: 'zizmor', reason: `${c.tag}/${cliVer} waiting: ${blocked}` });
          continue;
        }
      }
      const pinsJson = patchPins(s.pins, (n) => Object.assign((n.actions as Json).zizmor as Json, { sha, tag: c.tag, version: cliVer }));
      const files = { '.github/tool-pins.json': pinsJson, ...updateWfAction(s.root, repo, sha, c.tag, cliVer) };
      const title = `chore(pins): bump zizmor-action to ${c.tag} and zizmor to ${cliVer}`;
      return mkChange(s, 'zizmor', [`${curTag}/${curVer}`, `${c.tag}/${cliVer}`], rec, pubMs, files, gate.adv, title);
    }
  }
  return undefined;
}
// ---- CodeQL Action move (REQ-BLD-270, REQ-BLD-271, REQ-BLD-273) ----
// Every upstream-derived string a summary line prints outside the validated forms (tag, version, SHA, bundle version, GHSA
// identifier) appears only in REQ-BLD-270's rejected-value form inside a Markdown code span; advisory free text appears nowhere.

const CQL_REPO = 'github/codeql-action';
const CQL_API = `${GH}/repos/${CQL_REPO}`;
const CQL_RECORD = 'docs/engineering/tool-evaluations/codeql-action.md';
const MAX_PEELS = 5;
const MAX_PAGES = 100;
const CQL_RERUN = 'Rerun pins.yml once the GitHub API recovers or the upstream release is complete.';
type Triple = [number, number, number];
/** One GitHub read under REQ-BLD-271: the JSON body and the `Link` next URL, or the HTTP status, a network error or a parse error. */
type GhRead = { ok: true; data: unknown; next?: string } | { ok: false; status?: number; network?: boolean; parse?: string };
type GhFailure = Extract<GhRead, { ok: false }>;
type TagLookup = { sha: string } | { url: string; failure: string };
type CqlCandidate = { tag: string; parts: Triple; published: unknown };

/** The raw `rel="next"` URL of a `Link` header, or undefined. */
function linkNext(header: string | null): string | undefined {
  for (const part of (header ?? '').split(',')) {
    const m = /^\s*<([^>]*)>\s*;(.*)$/.exec(part);
    if (m && /\brel\s*=\s*"?[^";]*\bnext\b/.test(m[2])) return m[1];
  }
  return undefined;
}
/** A value printed in REQ-BLD-270's rejected-value form inside a Markdown code span. */
const spanOf = (v: unknown): string => `\`${rejectedForm(v)}\``;
/** The status, network error or parse error of a failed read; a parse error names no HTTP status. */
const readFailure = (r: GhFailure): string =>
  r.parse !== undefined
    ? `parse error: ${r.parse}`
    : r.status === 404
      ? 'HTTP 404'
      : r.status !== undefined
        ? `HTTP ${r.status} after ${MAX_RETRIES + 1} attempts`
        : `a network error after ${MAX_RETRIES + 1} attempts`;

/**
 * GET `url` under REQ-BLD-271: HTTP 404 returns at once; a network error or any other non-success status is retried three times
 * (four attempts); a success body that is not JSON is a parse error. `Link` is read only when `wantLink` is set.
 */
async function ghRead(ctx: FetchCtx, url: string, wantLink = false): Promise<GhRead> {
  const headers: StrMap = { 'user-agent': 'viewsesh-pin-bump', accept: 'application/json' };
  if (ctx.token && (url.startsWith(`${GH}/`) || url.startsWith(`${RAW}/`))) headers.authorization = `Bearer ${ctx.token}`;
  let last: GhFailure = { ok: false, network: true };
  for (let i = 0; i <= MAX_RETRIES; i += 1) {
    if (i > 0) await ctx.sleep(250 * 2 ** (i - 1));
    let res: Response;
    let text: string;
    try {
      res = await ctx.fetch(url, { headers });
      text = await res.text();
    } catch {
      last = { ok: false, network: true };
      continue;
    }
    if (res.status === 404) return { ok: false, status: 404 };
    if (!res.ok) {
      last = { ok: false, status: res.status };
      continue;
    }
    try {
      return { ok: true, data: JSON.parse(text), next: wantLink ? linkNext(res.headers.get('link')) : undefined };
    } catch {
      return { ok: false, parse: 'the response body is not JSON' };
    }
  }
  return last;
}

/**
 * Reads every page of a GitHub list from `firstUrl`, following `Link` next URLs that start with `https://api.github.com/` (REQ-BLD-271).
 * A failed page, or a next URL left unrequested, ends the read; `failure` names its URL (a followed or unrequested `Link` URL in
 * rejected-value form) and the HTTP status or parse error, and `items` holds the pages already read.
 */
async function readPages(ctx: FetchCtx, firstUrl: string): Promise<{ items: unknown[]; failure?: string }> {
  const items: unknown[] = [];
  const seen = new Set<string>();
  let [url, shown] = [firstUrl, firstUrl];
  for (let page = 1; ; page += 1) {
    seen.add(url);
    const r = await ghRead(ctx, url, true);
    if (!r.ok) return { items, failure: `${shown}: ${readFailure(r)}` };
    if (!Array.isArray(r.data)) return { items, failure: `${shown}: parse error: the page is not a JSON array` };
    items.push(...r.data);
    if (r.next === undefined) return { items };
    const next = spanOf(r.next);
    if (!r.next.startsWith(`${GH}/`)) return { items, failure: `${next}: parse error: the Link next URL is outside ${GH}/ and was left unrequested` };
    if (seen.has(r.next) || page >= MAX_PAGES)
      return { items, failure: `${next}: parse error: the Link next URL repeats a page or passes ${MAX_PAGES} pages and was left unrequested` };
    [url, shown] = [r.next, next];
  }
}

/** The GHSA identifier as a summary line prints it: the validated form as is, anything else in rejected-value form in a code span. */
const idOf = (id: unknown): string => (typeof id === 'string' && GHSA_RE.test(id) ? id : spanOf(id));
const ADV_RERUN = 'Rerun pins.yml once the GitHub API recovers or the advisory range reader in tools/ci/src/dependency-gate.ts is corrected.';
/** REQ-BLD-278: one read of each advisory list per run, shared by the fast-track admission and the cover check. */
function advRead(s: RunCtx, url: string): Promise<AdvRead> {
  let pending = s.advReads.get(url);
  if (pending === undefined) {
    pending = readPages(s.ctx, url);
    s.advReads.set(url, pending);
  }
  return pending;
}
/** REQ-BLD-278: a failed advisory read stops every fast track of `pin` in this run and is reported naming the endpoint and status (exit 1). */
function advFailed(s: RunCtx, pin: string, failure: string): void {
  s.advBlocked.add(pin);
  fail(s, pin, 'advisory-block', `advisories page ${failure}; no candidate of ${pin} is fast-tracked in this run (REQ-BLD-278)`, ADV_RERUN);
}
/**
 * REQ-BLD-278: whether a candidate younger than 30 days may be fast-tracked. It reads REQ-BLD-277's sources for the pin (its own
 * repository list, given as `<owner>/<repo>` or as the items already read, and the reviewed global lists of `globals`) and returns
 * undefined when no counted entry covers `version`, otherwise the reason the candidate waits. A failed read (HTTP 404, or any
 * other failure after REQ-BLD-271's retries) or a counted entry that cannot be read is recorded in `s.errors` (exit 1) and stops
 * every fast track of `pin` in this run.
 */
async function fastTrackBlock(
  s: RunCtx,
  pin: string,
  version: string,
  repo: string | unknown[],
  globals: Array<[string, string]>,
  keys: string[],
): Promise<string | undefined> {
  const BLOCKED = 'an advisory read failed or a counted advisory entry could not be read, so no candidate of this pin is fast-tracked in this run';
  if (s.advBlocked.has(pin)) return BLOCKED;
  const read = (url: string): Promise<AdvRead> => advRead(s, url);
  const names = [...(typeof repo === 'string' ? [repo] : [CQL_REPO]), ...globals.map(([, affects]) => affects), ...keys];
  const lists: Array<Promise<AdvRead>> = [
    typeof repo === 'string' ? read(`${GH}/repos/${repo}/security-advisories`) : Promise.resolve({ items: repo }),
    ...globals.map(([ecosystem, affects]) => read(globalAdvisoriesUrl(ecosystem, affects))),
  ];
  const found: ReturnType<typeof advisoryFindings> = [];
  for (const pending of lists) {
    const list = await pending;
    if (list.failure !== undefined) {
      advFailed(s, pin, list.failure);
      return BLOCKED;
    }
    found.push(...advisoryFindings(list.items, names, version));
  }
  const unreadable = found.filter((f) => f.kind === 'unreadable');
  if (unreadable.length > 0) {
    s.advBlocked.add(pin);
    for (const line of new Set(
      unreadable.map((f) => `advisory ${idOf(f.ghsaId)} has a counted entry whose range or patched version cannot be read: ${spanOf(f.raw)}`),
    ))
      fail(s, pin, 'advisory-block', `${line}; no candidate of ${pin} is fast-tracked in this run (REQ-BLD-278)`, ADV_RERUN);
    return BLOCKED;
  }
  if (found.length === 0) return undefined;
  const covering = [...new Set(found.map((f) => `${idOf(f.ghsaId)} (range ${spanOf(f.raw)})`))].join(', ');
  return `advisory ${covering} covers ${version}, so it is not fast-tracked (REQ-BLD-278)`;
}
/**
 * REQ-BLD-133's gate for one candidate with REQ-BLD-278's cover check: a candidate younger than 30 days that the security fast
 * track admits is fast-tracked only when no counted entry covers it, and is listed as `waiting` otherwise; a candidate eligible
 * by age is left to `ci:dependency-gate`.
 */
async function fastTrackGate(
  s: RunCtx,
  pin: string,
  pubMs: number,
  slug: string,
  cur: string,
  next: string,
  globals: Array<[string, string]>,
  keys: string[],
  flag = false,
) {
  const gate = await checkGate(s, pin, pubMs, slug, cur, next, flag);
  if (!gate.ok || s.nowMs >= pubMs + AGE_MS) return gate;
  const blocked = await fastTrackBlock(s, pin, next, slug, globals, keys);
  if (blocked === undefined) return gate;
  s.skipped.push({ pin, reason: `${next} waiting: ${blocked}` });
  return { ok: false, adv: undefined as string | undefined };
}

/**
 * REQ-BLD-273 (b): the commit a CodeQL Action tag peels to, read from `git/ref/tags/<tag>` and peeled at most five times through
 * `git/tags/<sha>`; each object SHA is checked against ^[0-9a-f]{40}$ before it is requested or written. `tag` is a validated
 * `v<X.Y.Z>`.
 */
async function peelTag(ctx: FetchCtx, tag: string): Promise<TagLookup> {
  let url = `${CQL_API}/git/ref/tags/${tag}`;
  let r = await ghRead(ctx, url);
  for (let peels = 0; ; peels += 1) {
    if (!r.ok) return { url, failure: readFailure(r) };
    const o = obj(r.data, 'object');
    const [type, sha] = [o?.type, o?.sha];
    if (typeof sha !== 'string' || !OBJECT_SHA_RE.test(sha))
      return { url, failure: `parse error: the object SHA ${spanOf(sha)} is not 40 lowercase hex digits` };
    if (type === 'commit') return { sha };
    if (type !== 'tag') return { url, failure: `parse error: the object type ${spanOf(type)} is neither a tag nor a commit` };
    if (peels === MAX_PEELS) return { url, failure: `parse error: the object is still a tag after ${MAX_PEELS} peels` };
    url = `${CQL_API}/git/tags/${sha}`;
    r = await ghRead(ctx, url);
  }
}

/** The CodeQL `uses:` values of a workflow or composite action: source offsets of each scalar and its parsed value. */
function codeqlUses(text: string): { refs: Array<{ start: number; end: number; value: string }>; parses: boolean } {
  const doc = parseDocument(text);
  const refs: Array<{ start: number; end: number; value: string }> = [];
  visit(doc, {
    Pair(_, pair) {
      if (!isScalar(pair.key) || pair.key.value !== 'uses' || !isScalar(pair.value) || typeof pair.value.value !== 'string') return;
      const [value, range] = [pair.value.value, pair.value.range];
      const name = value.includes('@') ? value.slice(0, value.indexOf('@')) : value;
      if (range && (name === CQL_REPO || name.startsWith(`${CQL_REPO}/`))) refs.push({ start: range[0], end: range[1], value });
    },
  });
  return { refs, parses: doc.errors.length === 0 };
}

/** The files REQ-BLD-273 (e) reads: `.github/workflows/*.y(a)ml` and `.github/actions/**\/action.y(a)ml`, `**` matching zero or more directories. */
function codeqlRefFiles(root: string): string[] {
  const out = [...listWorkflows(root)];
  const walk = (rel: string): void => {
    const entries = fs.readdirSync(path.join(root, ...rel.split('/')), { withFileTypes: true });
    for (const d of entries.sort((a, b) => (a.name < b.name ? -1 : a.name > b.name ? 1 : 0))) {
      if (isMacosMetadata(d.name)) continue;
      if (d.isDirectory()) walk(`${rel}/${d.name}`);
      else if (d.isFile() && (d.name === 'action.yml' || d.name === 'action.yaml')) out.push(`${rel}/${d.name}`);
    }
  };
  if (fs.existsSync(path.join(root, '.github', 'actions'))) walk('.github/actions');
  return out;
}

const TRAILING_VERSION_COMMENT = /^(\s+#\s*v)(0|[1-9][0-9]*)\.(0|[1-9][0-9]*)\.(0|[1-9][0-9]*)(\s*)$/;
/**
 * REQ-BLD-273 (e): rewrites every CodeQL reference to `newSha`, changing only a 40-hex ref after `@` and the version of a trailing
 * `# v<X.Y.Z>` comment on that line, then lists each reference that still holds another ref or another `# v<X.Y.Z>` comment.
 */
function rewriteCodeqlRefs(root: string, newSha: string, newVer: string): { files: StrMap; stale: string[] } {
  const [files, stale] = [{} as StrMap, [] as string[]];
  for (const rel of codeqlRefFiles(root)) {
    const before = readRel(root, rel);
    if (before === undefined) continue;
    const found = codeqlUses(before);
    if (found.refs.length === 0) continue;
    let text = before;
    for (const ref of [...found.refs].sort((a, b) => b.start - a.start)) {
      const src = text.slice(ref.start, ref.end).replace(/@[0-9a-f]{40}(["']?)$/, `@${newSha}$1`);
      const lineEnd = text.indexOf('\n', ref.end) === -1 ? text.length : text.indexOf('\n', ref.end);
      const rest = text.slice(ref.end, lineEnd).replace(TRAILING_VERSION_COMMENT, (_m, lead: string, _x, _y, _z, tail: string) => `${lead}${newVer}${tail}`);
      text = `${text.slice(0, ref.start)}${src}${rest}${text.slice(lineEnd)}`;
    }
    const after = codeqlUses(text);
    if (!after.parses) stale.push(`${rel}: the rewritten file does not parse as YAML, so its github/codeql-action references cannot be checked`);
    for (const ref of after.refs) {
      const line = text.slice(0, ref.start).split('\n').length;
      const lineEnd = text.indexOf('\n', ref.end) === -1 ? text.length : text.indexOf('\n', ref.end);
      const rest = text.slice(ref.end, lineEnd);
      const at = ref.value.indexOf('@');
      // Only a trailing comment that is exactly # v<X.Y.Z> is the version comment; one of another form (# v4, or # v<X.Y.Z> with
      // further text) stays as written and is not checked (REQ-BLD-273 (e)).
      const comment = TRAILING_VERSION_COMMENT.exec(rest);
      if (at === -1 || ref.value.slice(at + 1) !== newSha)
        stale.push(`${rel} line ${line}: the github/codeql-action reference ${spanOf(ref.value)} holds a ref other than the new SHA ${newSha}`);
      else if (comment !== null && comment.slice(2, 5).join('.') !== newVer)
        stale.push(`${rel} line ${line}: the github/codeql-action reference carries a version comment ${spanOf(rest.trim())} other than # v${newVer}`);
    }
    if (text !== before) files[rel] = text;
  }
  return { files, stale };
}

/** True when advisory `a` meets every condition of REQ-BLD-273 (d) for a candidate `cand` above the pinned `pin`, its `ghsa_id` aside. */
function advisoryInRange(a: unknown, pin: Triple, cand: Triple): boolean {
  if (!isObj(a) || a.state !== 'published' || a.withdrawn_at !== null || !Array.isArray(a.vulnerabilities)) return false;
  return a.vulnerabilities.some((v) => {
    const pkg = obj(v, 'package');
    if (!isObj(v) || pkg?.ecosystem !== 'actions' || pkg?.name !== CQL_REPO || typeof v.patched_versions !== 'string') return false;
    const patched = v.patched_versions.trim();
    const parts = BARE_VERSION_RE.test(patched) ? versionParts(patched) : undefined;
    return parts !== undefined && compareParts(parts, pin) > 0 && compareParts(parts, cand) <= 0;
  });
}

/** Moves `github/codeql-action` atomically under REQ-BLD-270, REQ-BLD-271 and REQ-BLD-273, reporting every failure in `s.errors`. */
async function evalCodeql(s: RunCtx): Promise<PinChange | undefined> {
  // An absent actions.codeql entry is a missing tag under REQ-BLD-273 (a): (a) below names actions.codeql.tag as absent, exit 1.
  const q: Json = obj(obj(s.pins, 'actions'), 'codeql') ?? {};
  const rec = str(q.record) ?? CQL_RECORD;
  const pinErr = (message: string, remediation: string): undefined => fail(s, 'codeql', 'codeql-pin', message, remediation);
  const upErr = (message: string, remediation: string): undefined => fail(s, 'codeql', 'upstream-error', message, remediation);
  const PIN_FIX = 'Correct actions.codeql in .github/tool-pins.json (tag v<X.Y.Z>, version <X.Y.Z>, sha the commit that tag peels to), then rerun pins.yml.';
  const tags = new Map<string, Promise<TagLookup>>();
  const lookup = (tag: string): Promise<TagLookup> => {
    let pending = tags.get(tag);
    if (pending === undefined) {
      pending = peelTag(s.ctx, tag);
      tags.set(tag, pending);
    }
    return pending;
  };

  // (a) The current pin: a v<X.Y.Z> tag, the version it names and the commit it peels to.
  const [tag, version, pinSha] = [q.tag, q.version, q.sha];
  if (typeof tag !== 'string' || !RELEASE_TAG_RE.test(tag))
    return pinErr(`actions.codeql.tag ${spanOf(tag)} is not v<X.Y.Z>; no CodeQL candidate was evaluated`, PIN_FIX);
  if (version !== tag.slice(1))
    return pinErr(`actions.codeql.version ${spanOf(version)} disagrees with actions.codeql.tag ${tag}; no CodeQL candidate was evaluated`, PIN_FIX);
  const pinned = await lookup(tag);
  if ('failure' in pinned)
    return upErr(
      `actions.codeql.tag ${tag}: the tag lookup ${pinned.url} failed with ${pinned.failure}; no CodeQL candidate was evaluated`,
      `Wait for the GitHub API to recover or correct actions.codeql.tag in .github/tool-pins.json, then rerun pins.yml.`,
    );
  if (pinSha !== pinned.sha)
    return pinErr(`actions.codeql.sha ${spanOf(pinSha)} is not the commit ${pinned.sha} that ${tag} peels to; no CodeQL candidate was evaluated`, PIN_FIX);
  const pinParts = versionParts(tag) as Triple;
  const stored = q.bundleVersion;
  const from = `${tag}/${typeof stored === 'string' && BARE_VERSION_RE.test(stored) ? stored : rejectedForm(stored)}`;

  // (c) Candidates: Releases not marked pre-release, tagged v<X.Y.Z> on the pinned major line and above the pin, highest first.
  const listUrl = `${CQL_API}/releases?per_page=100`;
  const list = await readPages(s.ctx, listUrl);
  if (list.failure !== undefined) upErr(`Releases list page ${list.failure}; candidates from the pages already read were still evaluated`, CQL_RERUN);
  const byTag = new Map<string, CqlCandidate>();
  for (const x of list.items) {
    if (!isObj(x) || x.prerelease === true || typeof x.tag_name !== 'string' || !RELEASE_TAG_RE.test(x.tag_name)) continue;
    const parts = versionParts(x.tag_name) as Triple;
    if (parts[0] === pinParts[0] && compareParts(parts, pinParts) > 0 && !byTag.has(x.tag_name))
      byTag.set(x.tag_name, { tag: x.tag_name, parts, published: x.published_at });
  }
  const cands = [...byTag.values()].sort((a, b) => compareParts(b.parts, a.parts));

  // (d) The repository advisories, read at most once per run and only when a candidate is younger than 30 days.
  let advisories: Promise<{ items: unknown[]; failure?: string }> | undefined;
  const reported = new Set<unknown>();
  const admittingAdvisory = async (cand: Triple): Promise<string | undefined> => {
    if (advisories === undefined) {
      advisories = readPages(s.ctx, `${CQL_API}/security-advisories?per_page=100`);
      const read = await advisories;
      if (read.failure !== undefined)
        upErr(`Security advisories page ${read.failure}; no advisory admits a candidate in this run`, `${CQL_RERUN} Young candidates stay waiting.`);
    }
    const read = await advisories;
    if (read.failure !== undefined) return undefined;
    // Every in-range advisory is checked before the first valid identifier is returned, so a malformed ghsa_id after a valid one
    // is still named and the run still exits 1 (REQ-BLD-273 (d)); each advisory counts on its own.
    let admitting: string | undefined;
    for (const a of read.items) {
      if (!advisoryInRange(a, pinParts, cand)) continue;
      const id = isObj(a) && Object.hasOwn(a, 'ghsa_id') ? a.ghsa_id : undefined;
      if (typeof id === 'string' && GHSA_RE.test(id)) {
        admitting ??= id;
        continue;
      }
      if (!reported.has(a)) {
        reported.add(a);
        upErr(
          `a published advisory for ${CQL_REPO} carries the ghsa_id ${spanOf(id)}, which is not a GHSA identifier, so it admits no candidate`,
          'Read the advisory and, where it names a fix, move github/codeql-action by hand under D7141-070, then rerun pins.yml.',
        );
      }
    }
    return admitting;
  };

  for (const c of cands) {
    const unresolvable = (detail: string): undefined => upErr(`candidate ${c.tag} is unresolvable: ${detail}`, CQL_RERUN);
    // (b) and REQ-BLD-270: the tag's commit, its bare bundle version and its bundle Release.
    const t = await lookup(c.tag);
    if ('failure' in t) {
      unresolvable(`the tag lookup ${t.url} failed with ${t.failure}`);
      continue;
    }
    const defaultsUrl = `${RAW}/${CQL_REPO}/${t.sha}/src/defaults.json`;
    const d = await ghRead(s.ctx, defaultsUrl);
    if (!d.ok) {
      unresolvable(`src/defaults.json ${defaultsUrl} failed with ${readFailure(d)}`);
      continue;
    }
    const raw = isObj(d.data) && Object.hasOwn(d.data, 'bundleVersion') ? d.data.bundleVersion : undefined;
    const bare = bareBundleVersion(raw);
    if (bare === undefined) {
      unresolvable(`src/defaults.json ${defaultsUrl}: parse error: bundleVersion ${spanOf(raw)} is not ${BUNDLE_PREFIX}<X.Y.Z> or <X.Y.Z>`);
      continue;
    }
    const bundleTag = `${BUNDLE_PREFIX}${bare}`;
    const bundleUrl = `${CQL_API}/releases/tags/${bundleTag}`;
    const b = await ghRead(s.ctx, bundleUrl);
    if (!b.ok) {
      unresolvable(`bundle Release ${bundleTag} ${bundleUrl} failed with ${readFailure(b)}`);
      continue;
    }
    const bundleMs = isObj(b.data) && typeof b.data.published_at === 'string' ? parseMs(b.data.published_at) : undefined;
    const actionMs = typeof c.published === 'string' ? parseMs(c.published) : undefined;
    if (bundleMs === undefined || actionMs === undefined) {
      unresolvable(`parse error: the ${bundleMs === undefined ? `bundle Release ${bundleTag}` : `${c.tag} Release`} published_at is missing or unreadable`);
      continue;
    }
    const pubMs = Math.max(actionMs, bundleMs);
    const eligibleAt = new Date(pubMs + AGE_MS).toISOString();
    const young = s.nowMs < pubMs + AGE_MS;
    const advisory = young ? await admittingAdvisory(c.parts) : undefined;
    if (young && advisory === undefined) {
      // (f) Listed as waiting before the next lower candidate is evaluated; the exit status stays as it is.
      s.skipped.push({ pin: 'codeql', reason: `${c.tag} (bundle ${bare}) waiting: max(action, bundle) age reaches 30 days at ${eligibleAt}` });
      continue;
    }
    if (young) {
      // REQ-BLD-278: the repository advisories REQ-BLD-273 (d) already read and the reviewed global list decide the fast track.
      const blocked = await fastTrackBlock(s, 'codeql', c.tag, (await advisories)?.items ?? [], [['actions', CQL_REPO]], []);
      if (blocked !== undefined) {
        s.skipped.push({ pin: 'codeql', reason: `${c.tag} (bundle ${bare}) waiting: ${blocked}` });
        continue;
      }
    }
    // (e) The first eligible candidate: every workflow reference and actions.codeql move together.
    const rewrite = rewriteCodeqlRefs(s.root, t.sha, c.tag.slice(1));
    if (rewrite.stale.length > 0) {
      for (const line of rewrite.stale)
        fail(
          s,
          'codeql',
          'stale-reference',
          `${line}; no CodeQL pull request opened for ${c.tag}`,
          'Pin the reference to the 40-hex commit SHA with a # v<X.Y.Z> comment, or correct the updater, then rerun pins.yml.',
        );
      return undefined;
    }
    const pinsJson = patchPins(s.pins, (n) =>
      Object.assign((n.actions as Json).codeql as Json, { sha: t.sha, tag: c.tag, version: c.tag.slice(1), bundleVersion: bare }),
    );
    const title = `chore(pins): bump codeql-action to ${c.tag} (bundle ${bare})`;
    return mkChange(s, 'codeql', [from, `${c.tag}/${bare}`], rec, pubMs, { '.github/tool-pins.json': pinsJson, ...rewrite.files }, advisory, title);
  }
  return undefined;
}

/**
 * The version of the open CodeQL pull request on `branch`, read from its title, for REQ-BLD-273's open-pull-request exception;
 * undefined when none is open, or `unknown` when the list cannot be read.
 */
async function openCodeqlPrVersion(fetchImpl: typeof globalThis.fetch, repo: string, token: string, branch: string): Promise<Triple | undefined | 'unknown'> {
  const hq = encodeURIComponent(`${repo.split('/')[0]}:${branch}`);
  let res: Response;
  try {
    res = await fetchImpl(`${GH}/repos/${repo}/pulls?state=open&head=${hq}&base=main`, { headers: ghHdr(token) });
  } catch {
    return 'unknown';
  }
  if (res.status === 404) return undefined;
  if (!res.ok) return 'unknown';
  let list: unknown;
  try {
    list = JSON.parse(await res.text());
  } catch {
    return 'unknown';
  }
  const title = Array.isArray(list) && isObj(list[0]) && typeof list[0].title === 'string' ? list[0].title : undefined;
  const m = title === undefined ? null : /^chore\(pins\): bump codeql-action to (v\S+) /.exec(title);
  return m && RELEASE_TAG_RE.test(m[1]) ? versionParts(m[1]) : undefined;
}
async function ghApi(fetchImpl: typeof globalThis.fetch, url: string, token: string, method = 'GET', body?: unknown): Promise<Json> {
  const res = await fetchImpl(url, { method, headers: ghHdr(token, body !== undefined), body: body !== undefined ? JSON.stringify(body) : undefined });
  const text = await res.text();
  if (!res.ok) throw new Error(`HTTP ${res.status} on ${method} ${url}: ${text}`);
  return (text.trim() ? JSON.parse(text) : {}) as Json;
}
async function defaultMintToken(fetchImpl: typeof globalThis.fetch, repo: string, appId: string, privateKey: string, permissions: StrMap) {
  const jwt = mintAppJwt(appId, privateKey);
  const inst = await ghApi(fetchImpl, `${GH}/repos/${repo}/installation`, jwt);
  if (typeof inst.id !== 'number') throw new Error('missing GitHub App installation id');
  const tok = await ghApi(fetchImpl, `${GH}/app/installations/${inst.id}/access_tokens`, jwt, 'POST', { repositories: [repo.split('/')[1]], permissions });
  if (!str(tok.token)) throw new Error('empty installation token response');
  return str(tok.token) as string;
}
async function defaultOpenOrUpdatePr(fetchImpl: typeof globalThis.fetch, op: PinBumpPrOp): Promise<PrRes> {
  const api = (ep: string, m = 'GET', b?: unknown) => ghApi(fetchImpl, `${GH}/repos/${op.repo}/${ep}`, op.token, m, b);
  const baseSha = str(obj(await api('git/ref/heads/main'), 'object')?.sha);
  if (!baseSha) throw new Error('unable to resolve refs/heads/main SHA');
  const baseTree = str(obj(await api(`git/commits/${baseSha}`), 'tree')?.sha);
  const blob = async ([p, content]: [string, string]) => {
    const sha = str((await api('git/blobs', 'POST', { content, encoding: 'utf-8' })).sha);
    return { path: p, mode: '100644', type: 'blob', sha };
  };
  const treeSha = str((await api('git/trees', 'POST', { base_tree: baseTree, tree: await Promise.all(Object.entries(op.change.files).map(blob)) })).sha);
  const commitSha = str((await api('git/commits', 'POST', { message: op.change.title, tree: treeSha, parents: [baseSha] })).sha);
  const enc = encodeURIComponent(op.change.branch);
  const refCheck = await fetchImpl(`${GH}/repos/${op.repo}/git/ref/heads/${enc}`, { headers: ghHdr(op.token) });
  if (refCheck.ok) await api(`git/refs/heads/${enc}`, 'PATCH', { sha: commitSha, force: true });
  else await api('git/refs', 'POST', { ref: `refs/heads/${op.change.branch}`, sha: commitSha });
  const hq = encodeURIComponent(`${op.repo.split('/')[0]}:${op.change.branch}`);
  const exRes = await fetchImpl(`${GH}/repos/${op.repo}/pulls?state=open&head=${hq}&base=main`, { headers: ghHdr(op.token) });
  const existing = exRes.ok ? ((await exRes.json()) as Json[]) : [];
  if (existing.length > 0 && typeof existing[0].number === 'number')
    return { url: str((await api(`pulls/${existing[0].number}`, 'PATCH', { title: op.change.title, body: op.body })).html_url) ?? '', action: 'updated' };
  const cr = await api('pulls', 'POST', { title: op.change.title, head: op.change.branch, base: 'main', body: op.body });
  return { url: str(cr.html_url) ?? '', action: 'created' };
}
const buildPrBody = (c: PinChange): string => {
  const gate = c.securityFix ? `Security fast-track (D7141-070): ${c.advisory ?? 'security release'}` : `Age-gated (REQ-SEC-166): eligible ${c.eligibleAt}`;
  const files = Object.keys(c.files).map((f) => `\`${f}\``);
  return `## Summary\nDepends on: none\n\nAutomated toolchain pin bump for \`${c.pin}\`: \`${c.from}\` -> \`${c.to}\` (RFC-0008 REQ-BLD-133).\n- Tool-evaluation record: \`${c.record}\` (unedited per D717a-013)\n- Published: ${c.publishedAt}\n- ${gate}\n\n## Test changes\nNone\n\n## Review after\n- \`${c.pin}\`: \`${c.from}\` -> \`${c.to}\`\n\n## Evidence\nFiles updated: ${files.join(', ')}\n`;
};
const buildSummary = (changes: PinChange[], skipped: PinBumpSkipped[], errors: PinBumpError[], inactive: boolean): string => {
  const lines = ['## Pin bump summary (REQ-BLD-133)', ''];
  if (inactive) lines.push('`pins.yml` is inactive: `VIEWSESH_APP_ID` / `VIEWSESH_APP_PRIVATE_KEY` secrets are unset (D7141-122). Pending bumps:', '');
  if (changes.length === 0) lines.push('- No eligible pin bumps pending.');
  else for (const c of changes) lines.push(`- \`${c.pin}\`: \`${c.from}\` -> \`${c.to}\` (${c.securityFix ? 'security fast-track' : '30d age'})`);
  if (skipped.length > 0) lines.push('', '### Skipped', ...skipped.map((s) => `- \`${s.pin}\`: ${s.reason}`));
  if (errors.length > 0) lines.push('', '### Errors', ...errors.map((e) => `- \`${e.pin}\` (${e.kind}): ${e.message}. Remediation: ${e.remediation}`));
  return `${lines.join('\n')}\n`;
};
const cfgErr = (message: string, remediation: string): PinBumpResult => {
  const e: PinBumpError = { pin: 'tool-pins', kind: 'invalid-config', message, remediation };
  return { exitCode: 2, inactive: false, changes: [], openedPrs: [], skipped: [], errors: [e], summaryMarkdown: buildSummary([], [], [e], false) };
};
function parsePins(raw: string | undefined): Json | PinBumpResult {
  if (!raw) return cfgErr('.github/tool-pins.json missing', 'Commit .github/tool-pins.json.');
  try {
    const parsed: unknown = JSON.parse(raw);
    if (isObj(parsed)) return parsed;
    return cfgErr('.github/tool-pins.json invalid JSON: expected JSON object', 'Fix JSON syntax in .github/tool-pins.json and re-run npm run check:pins.');
  } catch (err) {
    return cfgErr(`.github/tool-pins.json invalid JSON: ${(err as Error).message}`, 'Fix JSON syntax in .github/tool-pins.json and re-run npm run check:pins.');
  }
}
/** Evaluates toolchain pins and opens or updates one PR per eligible bump (REQ-BLD-133). */
export async function runPinBump(opts: PinBumpOptions, deps?: PinBumpDeps): Promise<PinBumpResult> {
  const [fetchImpl, nowMs] = [deps?.fetch ?? globalThis.fetch, (deps?.now ?? (() => new Date()))().getTime()];
  const sleep = deps?.sleep ?? ((ms: number) => new Promise<void>((r) => setTimeout(r, ms)));
  const [env, loaded] = [opts.env ?? process.env, parsePins(readRel(opts.root, '.github/tool-pins.json'))];
  if ('exitCode' in loaded) return loaded as PinBumpResult;
  const repo = opts.repo ?? str(env.GH_REPO ?? env.GITHUB_REPOSITORY) ?? 'nobul-tech/viewsesh';
  const s: RunCtx = {
    root: opts.root,
    pins: loaded,
    nowMs,
    ctx: { fetch: fetchImpl, sleep, token: str(env.GH_TOKEN ?? env.GITHUB_TOKEN) },
    skipped: [],
    errors: [],
    advReads: new Map(),
    advBlocked: new Set(),
  };
  const raw: Array<PinChange | undefined> = [];
  const idxR = await httpGet('https://nodejs.org/dist/index.json', s.ctx);
  if (idxR.ok && Array.isArray(idxR.data)) for (const k of ['node', 'node.floor'] as const) raw.push(await evalNode(s, k, idxR.data));
  else fail(s, 'node', 'upstream-error', `node: failed to fetch nodejs.org/dist/index.json (HTTP ${idxR.status})`, 'Retry pins.yml once nodejs.org recovers.');
  raw.push(await evalPython(s), await evalNpm(s));
  for (const [name, entry] of Object.entries(obj(loaded, 'tools') ?? {})) if (isObj(entry)) raw.push(await evalCliTool(s, name, entry));
  raw.push(await evalZizmor(s), await evalCodeql(s));
  const changes = raw.filter((c): c is PinChange => c !== undefined);
  for (const ch of changes)
    for (const rel of Object.keys(ch.files))
      if (rel.endsWith('.md') || rel.endsWith('models.json')) fail(s, ch.pin, 'invalid-config', `refusing edit to ${rel}`, 'Keep .md/models.json untouched.');
  const [appId, appKey] = [str(env.VIEWSESH_APP_ID), str(env.VIEWSESH_APP_PRIVATE_KEY)];
  const [inactive, openedPrs] = [!opts.dryRun && (!appId || !appKey), [] as PinBumpResult['openedPrs']];
  if (!opts.dryRun && !inactive && changes.length > 0 && !s.errors.some((e) => e.kind === 'invalid-config')) {
    const mint = deps?.mintToken ?? ((r, id, key, perms) => defaultMintToken(fetchImpl, r, id, key, perms));
    const openPr = deps?.openOrUpdatePr ?? ((op) => defaultOpenOrUpdatePr(fetchImpl, op));
    try {
      const token = await mint(repo, appId as string, appKey as string, { ...APP_PERMS });
      if (env.GITHUB_ACTIONS === 'true') (deps?.stdout ?? ((t) => process.stdout.write(t)))(`::add-mask::${token}\n`);
      for (const change of changes) {
        // REQ-BLD-273: after a CodeQL failure in this run, an open CodeQL pull request for a higher version stays as it is. A
        // failure that is REQ-BLD-278's alone lies outside that exception, so the pull request moves to the run's candidate.
        if (change.pin === 'codeql' && s.errors.some((e) => e.pin === 'codeql' && e.kind !== 'advisory-block')) {
          const open = await openCodeqlPrVersion(fetchImpl, repo, token, change.branch);
          const next = versionParts(change.to.split('/')[0] ?? '');
          if (open === 'unknown') {
            fail(s, 'codeql', 'upstream-error', `the open CodeQL pull request on ${change.branch} could not be read, so none was opened or updated`, CQL_RERUN);
            continue;
          }
          if (open !== undefined && next !== undefined && compareParts(open, next) > 0) {
            s.skipped.push({
              pin: 'codeql',
              reason: 'the open CodeQL pull request for a higher version stays unchanged because this run had a CodeQL failure',
            });
            continue;
          }
        }
        openedPrs.push({ pin: change.pin, branch: change.branch, ...(await openPr({ change, repo, token, body: buildPrBody(change) })) });
      }
    } catch (e) {
      const msg = e instanceof Error ? e.message : String(e);
      const isPerm = /\b(?:403|422)\b/.test(msg);
      fail(s, 'viewsesh-bot', isPerm ? 'http-403-workflows' : 'upstream-error', msg, isPerm ? WF_403_FIX : 'Check App secrets and retry pins.yml.');
    }
  }
  const summaryMarkdown = buildSummary(changes, s.skipped, s.errors, inactive);
  const summaryFile = str(env.GITHUB_STEP_SUMMARY);
  if (summaryFile) (deps?.writeSummary ?? ((f, md) => fs.appendFileSync(f, md, 'utf8')))(summaryFile, summaryMarkdown);
  return { exitCode: s.errors.length > 0 ? 1 : 0, inactive, changes, openedPrs, skipped: s.skipped, errors: s.errors, summaryMarkdown };
}
/** CLI entry point supporting `--dry-run`, `--root`, `--repo`, and `--help`. */
export async function main(argv: string[], cwd = process.cwd(), env: NodeJS.ProcessEnv = process.env, deps?: PinBumpDeps): Promise<number> {
  const [out, err] = [deps?.stdout ?? ((t: string) => process.stdout.write(t)), deps?.stderr ?? ((t: string) => process.stderr.write(t))];
  let values: Record<string, string | boolean | undefined>;
  try {
    values = parseArgs({ args: argv, strict: true, allowPositionals: false, options: CLI_OPTS }).values;
  } catch (e) {
    err(`ci:pin-bump: ${(e as Error).message}\n${USAGE}`);
    return 2;
  }
  if (values.help === true) {
    out(USAGE);
    return 0;
  }
  const res = await runPinBump({ root: path.resolve(cwd, str(values.root) ?? '.'), repo: str(values.repo), dryRun: values['dry-run'] === true, env }, deps);
  out(res.summaryMarkdown);
  for (const e of res.errors) err(`ci:pin-bump: ${e.pin}: ${e.message}\nRemediation: ${e.remediation}\n`);
  return res.exitCode;
}
if (import.meta.main) {
  try {
    process.exitCode = await main(process.argv.slice(2));
  } catch (e) {
    process.stderr.write(`ci:pin-bump: internal error: ${e instanceof Error ? e.message : String(e)}\nRemediation: re-run npm run ci:pin-bump -- --dry-run.\n`);
    process.exitCode = 2;
  }
}
