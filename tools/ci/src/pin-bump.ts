// Automated toolchain pin-bump job (`npm run ci:pin-bump`, RFC-0008 REQ-BLD-133; D7141-094, D7141-117, D717a-013, D717a-015, D40ff-008).
import fs from 'node:fs';
import path from 'node:path';
import { parseArgs } from 'node:util';
import { isMacosMetadata } from '../../repo-check/src/macos-metadata.ts';
import { parseWorkflowActionUses } from '../../repo-check/src/tool-pins.ts';
import { mintAppJwt } from './merge.ts';

type StrMap = Record<string, string>;
type Json = Record<string, unknown>;
type HttpResp = { ok: boolean; status: number; text: string; data: unknown };
type FetchCtx = { fetch: typeof globalThis.fetch; sleep: (ms: number) => Promise<void>; token?: string };
type PrRes = { url: string; action: 'created' | 'updated' };
type RunCtx = { root: string; pins: Json; nowMs: number; ctx: FetchCtx; skipped: PinBumpSkipped[]; errors: PinBumpError[] };
export type PinBumpErrorKind = 'checksum-mismatch' | 'http-403-workflows' | 'upstream-error' | 'invalid-config';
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
async function checkGate(s: RunCtx, pubMs: number, slug: string, cur: string, next: string, flag = false) {
  if (flag) return { ok: true, adv: 'nodejs-index-security' as string | undefined };
  if (s.nowMs >= pubMs + AGE_MS) return { ok: true, adv: undefined as string | undefined };
  const res = await httpGet(`${GH}/repos/${slug}/security-advisories`, s.ctx);
  for (const adv of res.ok && Array.isArray(res.data) ? res.data : []) {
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
    const gate = await checkGate(s, pubMs, 'nodejs/node', cur, c.ver, c.sec);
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
    const gate = await checkGate(s, pubMs, 'python/cpython', cur, c.ver);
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
    const gate = await checkGate(s, c.pubMs, 'npm/cli', cur, c.ver);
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
    const gate = await checkGate(s, c.pubMs, repo, cur, c.ver);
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
      let gate = await checkGate(s, pubMs, repo, curTag.replace(/^v/, ''), c.ver);
      if (!gate.ok && cmpVer(cliVer, curVer) > 0) gate = await checkGate(s, pubMs, 'zizmorcore/zizmor', curVer, cliVer);
      if (!gate.ok) continue;
      const pinsJson = patchPins(s.pins, (n) => Object.assign((n.actions as Json).zizmor as Json, { sha, tag: c.tag, version: cliVer }));
      const files = { '.github/tool-pins.json': pinsJson, ...updateWfAction(s.root, repo, sha, c.tag, cliVer) };
      const title = `chore(pins): bump zizmor-action to ${c.tag} and zizmor to ${cliVer}`;
      return mkChange(s, 'zizmor', [`${curTag}/${curVer}`, `${c.tag}/${cliVer}`], rec, pubMs, files, gate.adv, title);
    }
  }
  return undefined;
}
async function evalCodeql(s: RunCtx) {
  const q = obj(obj(s.pins, 'actions'), 'codeql');
  const [curTag, curB] = [str(q?.tag), str(q?.bundleVersion)];
  const [repo, rec] = [str(q?.repo) ?? 'github/codeql-action', str(q?.record) ?? 'docs/engineering/tool-evaluations/codeql-action.md'];
  const tMaj = parseVer(curTag)?.[0];
  if (!curTag || !curB || tMaj === undefined) return undefined;
  for (const c of await ghReleases(s, repo, tMaj, curTag.replace(/^v/, ''), false, 'codeql')) {
    const sha = await resolveTagSha(s, repo, c.tag);
    if (!sha) continue;
    const defR = await httpGet(`${RAW}/${repo}/${sha}/src/defaults.json`, s.ctx);
    const bv = defR.ok && isObj(defR.data) ? str(defR.data.bundleVersion) : undefined;
    if (!bv) continue;
    let bR = await httpGet(`${GH}/repos/${repo}/releases/tags/codeql-bundle-v${bv}`, s.ctx);
    if (!bR.ok) bR = await httpGet(`${GH}/repos/${repo}/releases/tags/v${bv}`, s.ctx);
    const bMs = bR.ok && isObj(bR.data) ? parseMs(str(bR.data.published_at)) : undefined;
    if (bMs === undefined) continue;
    const pubMs = Math.max(c.pubMs, bMs);
    const gate = await checkGate(s, pubMs, repo, curTag.replace(/^v/, ''), c.ver);
    if (!gate.ok) continue;
    const pinsJson = patchPins(s.pins, (n) => Object.assign((n.actions as Json).codeql as Json, { sha, tag: c.tag, version: c.ver, bundleVersion: bv }));
    const files = { '.github/tool-pins.json': pinsJson, ...updateWfAction(s.root, repo, sha, c.tag) };
    const title = `chore(pins): bump codeql-action to ${c.tag} (bundle ${bv})`;
    return mkChange(s, 'codeql', [`${curTag}/${curB}`, `${c.tag}/${bv}`], rec, pubMs, files, gate.adv, title);
  }
  return undefined;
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
      for (const change of changes)
        openedPrs.push({ pin: change.pin, branch: change.branch, ...(await openPr({ change, repo, token, body: buildPrBody(change) })) });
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
