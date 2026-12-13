// Automated toolchain pin-bump job (`npm run ci:pin-bump`, RFC-0008 REQ-BLD-133; D7141-094, D7141-117, D717a-013, D717a-015, D40ff-008).
import fs from 'node:fs';
import path from 'node:path';
import { parseArgs } from 'node:util';
import { parseWorkflowActionUses } from '../../repo-check/src/tool-pins.ts';
import { mintAppJwt } from './merge.ts';

type StrMap = Record<string, string>;
type Json = Record<string, unknown>;
type HttpResp = { ok: boolean; status: number; text: string; data: unknown };
type FetchCtx = { fetch: typeof globalThis.fetch; sleep: (ms: number) => Promise<void>; token?: string };
type PrRes = { url: string; action: 'created' | 'updated' };
export type PinBumpErrorKind = 'checksum-mismatch' | 'http-403-workflows' | 'upstream-error' | 'invalid-config';
export type PinBumpSkipped = { pin: string; reason: string };
export type PinBumpError = { pin: string; kind: PinBumpErrorKind; message: string; remediation: string };
type Ch1 = { pin: string; branch: string; title: string; from: string; to: string; record: string };
type Ch2 = { securityFix: boolean; advisory?: string; publishedAt: string; eligibleAt: string; files: StrMap };
export type PinChange = Ch1 & Ch2;
export type PinBumpPrOp = { change: PinChange; repo: string; token: string; body: string };
type Res1 = { exitCode: 0 | 1 | 2; inactive: boolean; changes: PinChange[]; skipped: PinBumpSkipped[] };
type Res2 = { openedPrs: Array<{ pin: string; branch: string; url: string; action: 'created' | 'updated' }>; errors: PinBumpError[]; summaryMarkdown: string };
export type PinBumpResult = Res1 & Res2;
type D1 = { fetch?: typeof globalThis.fetch; now?: () => Date; sleep?: (ms: number) => Promise<void>; writeSummary?: (filePath: string, md: string) => void };
type D2 = {
  mintToken?: (repo: string, appId: string, privateKey: string, permissions: StrMap) => Promise<string>;
  openOrUpdatePr?: (op: PinBumpPrOp) => Promise<PrRes>;
};
type D3 = { stdout?: (text: string) => void; stderr?: (text: string) => void };
export type PinBumpDeps = D1 & D2 & D3;
export type PinBumpOptions = { root: string; repo?: string; dryRun?: boolean; env?: NodeJS.ProcessEnv };

const [AGE_MS, MAX_RETRIES] = [30 * 86_400_000, 3];
const [GH, RAW, NPM] = ['https://api.github.com', 'https://raw.githubusercontent.com', 'https://registry.npmjs.org'];
const PLATFORMS = ['darwin-arm64', 'linux-arm64', 'linux-x64', 'win32-arm64', 'win32-x64'] as const;
const PY_PLATS = ['darwin:arm64', 'linux:arm64', 'linux:x64', 'win32:arm64', 'win32:x64'].map((s) => s.split(':') as [string, string]);
const NODE_END: Readonly<StrMap> = Object.fromEntries(PLATFORMS.map((p) => [p, p.startsWith('win32') ? `${p.replace('win32', 'win')}.zip` : `${p}.tar.xz`]));
const [SEMVER_RE, SHA64_RE, SHA40_RE] = [/^v?(\d+)\.(\d+)\.(\d+)$/, /^[0-9a-f]{64}$/, /^[0-9a-f]{40}$/];
const APP_PERMS: StrMap = { contents: 'write', pull_requests: 'write', workflows: 'write' };
const WF_403_FIX =
  'Grant Workflows: Read and write to viewsesh-bot in GitHub App settings and accept the installation update, then re-run pins.yml (D717a-015).';
const USAGE = 'Usage: node tools/ci/src/pin-bump.ts [--dry-run] [--root <dir>] [--repo <owner/repo>] [-h|--help]\n';

const isObj = (v: unknown): v is Json => typeof v === 'object' && v !== null && !Array.isArray(v);
const str = (v: unknown): string | undefined => (typeof v === 'string' && v.trim() !== '' ? v.trim() : undefined);
const iso = (ms: number): string => new Date(ms).toISOString();
const fmtJson = (v: unknown): string => `${JSON.stringify(v, null, 2)}\n`;
const patchPins = (pins: Json, edit: (next: Json) => void): string => {
  const next = JSON.parse(JSON.stringify(pins)) as Json;
  edit(next);
  return fmtJson(next);
};
const ghHdr = (tok: string, j = false): StrMap => ({
  Authorization: `Bearer ${tok}`,
  Accept: 'application/vnd.github+json',
  'X-GitHub-Api-Version': '2022-11-28',
  'User-Agent': 'viewsesh-pin-bump',
  ...(j ? { 'Content-Type': 'application/json' } : {}),
});
const parseMs = (raw: string | undefined): number | undefined => {
  const ms = raw ? Date.parse(/^\d{4}-\d{2}-\d{2}$/.test(raw) ? `${raw}T23:59:59.000Z` : raw) : Number.NaN;
  return Number.isFinite(ms) ? ms : undefined;
};
const parseVer = (raw: string | undefined): [number, number, number] | undefined => {
  const m = raw ? SEMVER_RE.exec(raw.trim()) : null;
  return m ? [Number(m[1]), Number(m[2]), Number(m[3])] : undefined;
};
const cmpVer = (a: string, b: string): number => {
  const [pa, pb] = [parseVer(a), parseVer(b)];
  if (!pa || !pb) return 0;
  for (let i = 0; i < 3; i += 1) if (pa[i] !== pb[i]) return pa[i] - pb[i];
  return 0;
};
const fail = (errors: PinBumpError[], pin: string, kind: PinBumpErrorKind, message: string, remediation: string): undefined =>
  void errors.push({ pin, kind, message, remediation });
const mkChange = (
  pin: string,
  ver: [string, string],
  rec: string,
  ms: [number, number],
  adv: string | undefined,
  files: StrMap,
  title?: string,
): PinChange => ({
  pin,
  branch: `chore/pin-bump-${pin.replace('.', '-')}`,
  title: title ?? `chore(pins): bump ${pin} to ${ver[1]}`,
  from: ver[0],
  to: ver[1],
  record: rec,
  securityFix: ms[1] < ms[0] + AGE_MS,
  advisory: adv,
  publishedAt: iso(ms[0]),
  eligibleAt: iso(ms[0] + AGE_MS),
  files,
});
const listWorkflows = (root: string): string[] => {
  const dir = path.join(root, '.github', 'workflows');
  const names = fs.existsSync(dir) ? fs.readdirSync(dir).filter((f) => /\.ya?ml$/.test(f)) : [];
  return names.sort().map((f) => `.github/workflows/${f}`);
};
const readRel = (root: string, rel: string): string | undefined => {
  const full = path.join(root, ...rel.split('/'));
  return fs.existsSync(full) ? fs.readFileSync(full, 'utf8') : undefined;
};
async function httpGet(url: string, ctx: FetchCtx, expectJson = true): Promise<HttpResp> {
  const headers: StrMap = { 'user-agent': 'viewsesh-pin-bump', accept: expectJson ? 'application/json' : 'text/plain' };
  if (ctx.token && (url.startsWith(`${GH}/`) || url.startsWith(`${RAW}/`))) headers.authorization = `Bearer ${ctx.token}`;
  for (let i = 0; i <= MAX_RETRIES; i += 1) {
    try {
      const res = await ctx.fetch(url, { headers });
      const text = await res.text();
      if (res.status === 404) return { ok: false, status: 404, text, data: undefined };
      if ((res.status === 429 || res.status >= 500) && i < MAX_RETRIES) {
        await ctx.sleep(250 * 2 ** i);
        continue;
      }
      if (!res.ok) return { ok: false, status: res.status, text, data: undefined };
      return { ok: true, status: res.status, text, data: expectJson && text.trim() ? JSON.parse(text) : undefined };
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
async function checkGate(nowMs: number, pubMs: number, slug: string, cur: string, next: string, ctx: FetchCtx, flag = false) {
  if (flag) return { ok: true, adv: 'nodejs-index-security' as string | undefined };
  if (nowMs >= pubMs + AGE_MS) return { ok: true, adv: undefined as string | undefined };
  const res = await httpGet(`${GH}/repos/${slug}/security-advisories`, ctx);
  for (const adv of res.ok && Array.isArray(res.data) ? res.data : []) {
    if (!isObj(adv) || adv.withdrawn_at || adv.state === 'withdrawn' || !Array.isArray(adv.vulnerabilities)) continue;
    for (const v of adv.vulnerabilities) {
      const p = isObj(v) ? (str(v.first_patched_version) ?? str(v.patched_versions)) : undefined;
      if (p && parseVer(p) && cmpVer(cur, p) < 0 && cmpVer(next, p) >= 0) return { ok: true, adv: str(adv.ghsa_id) ?? str(adv.cve_id) ?? 'advisory' };
    }
  }
  return { ok: false, adv: undefined as string | undefined };
}
async function ghReleases(repo: string, major: number, cur: string, allowEq: boolean, ctx: FetchCtx) {
  const r = await httpGet(`${GH}/repos/${repo}/releases?per_page=30`, ctx);
  const out: Array<{ tag: string; ver: string; pubMs: number; assets: unknown[] }> = [];
  for (const x of r.ok && Array.isArray(r.data) ? r.data : []) {
    if (!isObj(x) || x.draft === true || x.prerelease === true || typeof x.tag_name !== 'string') continue;
    const [ver, pubMs] = [x.tag_name.replace(/^v/, ''), parseMs(str(x.published_at))];
    const [p, cmp] = [parseVer(ver), cmpVer(ver, cur)];
    if (p && p[0] === major && (allowEq ? cmp >= 0 : cmp > 0) && pubMs !== undefined)
      out.push({ tag: x.tag_name, ver, pubMs, assets: Array.isArray(x.assets) ? x.assets : [] });
  }
  return out.sort((a, b) => cmpVer(b.ver, a.ver));
}
async function resolveTagSha(repo: string, tag: string, ctx: FetchCtx): Promise<string | undefined> {
  const r = await httpGet(`${GH}/repos/${repo}/tags?per_page=100`, ctx);
  const hit = r.ok && Array.isArray(r.data) ? r.data.find((t) => isObj(t) && str(t.name) === tag) : undefined;
  const sha = isObj(hit) && isObj(hit.commit) ? str(hit.commit.sha) : undefined;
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
      if (ind !== -1 && ind <= zInd && line.trimStart().startsWith('-')) {
        inZiz = false;
        continue;
      }
      const m = /^(\s*version:\s*)(['"]?)([0-9]+\.[0-9]+\.[0-9]+)\2(\s*(?:#.*)?)$/.exec(line);
      if (m) {
        const next = `${m[1]}${m[2]}${zizVer}${m[2]}${m[4]}`;
        if (next !== line) [lines[i], changed] = [next, true];
        inZiz = false;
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
    for (let i = 0; i < lines.length; i += 1) {
      if (lines[i].includes(`${key}:`) && lines[i].includes(oldVal)) [lines[i], changed] = [lines[i].replace(oldVal, newVal), true];
    }
    if (changed) updated[rel] = lines.join('\n');
  }
  return updated;
}
async function evalNode(root: string, pins: Json, kind: 'node' | 'node.floor', nowMs: number, ctx: FetchCtx, idx: unknown[], errors: PinBumpError[]) {
  const n = isObj(pins.node) ? pins.node : undefined;
  const cur = kind === 'node' ? str(n?.current) : str(n?.floor);
  const other = kind === 'node' ? str(n?.floor) : str(n?.current);
  const rec = str(n?.record) ?? 'docs/engineering/tool-evaluations/node.md';
  const major = parseVer(cur)?.[0];
  if (!cur || major === undefined) return undefined;
  const cands = idx
    .filter((e): e is Json => isObj(e) && typeof e.version === 'string')
    .map((e) => ({ ver: (e.version as string).replace(/^v/, ''), date: str(e.date), sec: e.security === true }))
    .filter((e) => parseVer(e.ver)?.[0] === major && cmpVer(e.ver, cur) > 0)
    .sort((a, b) => cmpVer(b.ver, a.ver));
  for (const c of cands) {
    const relR = await httpGet(`${GH}/repos/nodejs/node/releases/tags/v${c.ver}`, ctx);
    const [iMs, rMs] = [parseMs(c.date), relR.ok && isObj(relR.data) ? parseMs(str(relR.data.published_at)) : undefined];
    if (iMs === undefined || rMs === undefined) continue;
    const pubMs = Math.max(iMs, rMs);
    const gate = await checkGate(nowMs, pubMs, 'nodejs/node', cur, c.ver, ctx, c.sec);
    if (!gate.ok) continue;
    const [sumR, sqlR] = await Promise.all([
      httpGet(`https://nodejs.org/dist/v${c.ver}/SHASUMS256.txt`, ctx, false),
      httpGet(`${RAW}/nodejs/node/v${c.ver}/deps/sqlite/sqlite3.h`, ctx, false),
    ]);
    if (!sumR.ok || !sqlR.ok)
      return fail(errors, kind, 'upstream-error', `${kind}@${c.ver}: failed to fetch SHASUMS256.txt or sqlite3.h`, 'Retry pins.yml later.');
    const sums = parseChecksums(sumR.text);
    const archives: Record<string, { file: string; sha256: string }> = {};
    for (const p of PLATFORMS) {
      const file = `node-v${c.ver}-${NODE_END[p]}`;
      const sha = sums.get(file);
      if (!sha || !SHA64_RE.test(sha))
        return fail(errors, kind, 'checksum-mismatch', `${kind}@${c.ver}: missing SHA-256 for ${file}`, 'Inspect Node SHASUMS256.txt.');
      archives[p] = { file, sha256: sha };
    }
    const sqlM = /#define\s+SQLITE_VERSION\s+"(\d+\.\d+\.\d+)"/.exec(sqlR.text);
    if (!sqlM) return fail(errors, kind, 'upstream-error', `${kind}@${c.ver}: missing SQLITE_VERSION in sqlite3.h`, 'Inspect deps/sqlite/sqlite3.h.');
    const pinsJson = patchPins(pins, (next) => {
      const nd = next.node as Json;
      const rels = isObj(nd.releases) ? (nd.releases as Json) : {};
      if (cur !== other) delete rels[cur];
      rels[c.ver] = { archives, record: rec, sqlite: sqlM[1] };
      nd[kind === 'node' ? 'current' : 'floor'] = c.ver;
      nd.releases = Object.fromEntries(
        Object.keys(rels)
          .sort()
          .map((k) => [k, rels[k]]),
      );
    });
    const files: StrMap = { '.github/tool-pins.json': pinsJson };
    if (kind === 'node') files['.node-version'] = `${c.ver}\n`;
    else {
      for (const rel of ['packages/core/package.json', 'packages/cli/package.json']) {
        const raw = readRel(root, rel);
        const pkg = raw ? (JSON.parse(raw) as Json) : undefined;
        if (pkg && isObj(pkg.engines) && pkg.engines.node === `>=${cur}`) {
          pkg.engines.node = `>=${c.ver}`;
          files[rel] = fmtJson(pkg);
        }
      }
      Object.assign(files, updateWfEnv(root, 'NODE_FLOOR_VERSION', cur, c.ver));
    }
    return mkChange(kind, [cur, c.ver], rec, [pubMs, nowMs], gate.adv, files);
  }
  return undefined;
}
async function evalPython(pins: Json, nowMs: number, ctx: FetchCtx, skipped: PinBumpSkipped[]) {
  const py = isObj(pins.python) ? pins.python : undefined;
  const [cur, line, rec] = [str(py?.version), str(py?.approvedLine), str(py?.record) ?? 'docs/engineering/tool-evaluations/python.md'];
  if (!cur || !line) return undefined;
  const relR = await httpGet('https://www.python.org/api/v2/downloads/release/?is_published=true', ctx);
  const cands = (relR.ok && Array.isArray(relR.data) ? relR.data : [])
    .filter((e): e is Json => isObj(e) && e.is_published === true && e.pre_release !== true && typeof e.name === 'string')
    .map((e) => ({ ver: (e.name as string).replace(/^Python\s+/, '').trim(), relDate: str(e.release_date) }))
    .filter((e) => parseVer(e.ver) !== undefined && e.ver.startsWith(`${line}.`) && cmpVer(e.ver, cur) > 0)
    .sort((a, b) => cmpVer(b.ver, a.ver));
  if (cands.length === 0) return undefined;
  const manR = await httpGet(`${RAW}/actions/python-versions/main/versions-manifest.json`, ctx);
  const manifest = manR.ok && Array.isArray(manR.data) ? manR.data : [];
  for (const c of cands) {
    const refR = await httpGet(`${GH}/repos/python/cpython/git/ref/tags/v${c.ver}`, ctx);
    const objUrl = refR.ok && isObj(refR.data) && isObj(refR.data.object) ? str(refR.data.object.url) : undefined;
    const o = objUrl ? await httpGet(objUrl, ctx) : undefined;
    const d = o?.ok && isObj(o.data) ? o.data : undefined;
    const dt = d ? (isObj(d.tagger) ? str(d.tagger.date) : isObj(d.committer) ? str(d.committer.date) : undefined) : undefined;
    const [tMs, pMs] = [parseMs(dt), parseMs(c.relDate)];
    if (tMs === undefined || pMs === undefined) continue;
    const pubMs = Math.max(tMs, pMs);
    const gate = await checkGate(nowMs, pubMs, 'python/cpython', cur, c.ver, ctx);
    if (!gate.ok) continue;
    const mEntry = manifest.find((m) => isObj(m) && str(m.version) === c.ver);
    const mFiles = isObj(mEntry) && Array.isArray(mEntry.files) ? mEntry.files : [];
    const missing = PY_PLATS.filter(([p, a]) => !mFiles.some((f) => isObj(f) && str(f.platform) === p && str(f.arch) === a)).map(([p, a]) => `${p}-${a}`);
    if (missing.length > 0)
      return void skipped.push({ pin: 'python', reason: `actions/python-versions lags ${c.ver} on platforms: ${missing.join(', ')}; retrying next day` });
    const pinsJson = patchPins(pins, (n) => Object.assign(n.python as Json, { version: c.ver }));
    return mkChange('python', [cur, c.ver], rec, [pubMs, nowMs], gate.adv, { '.python-version': `${c.ver}\n`, '.github/tool-pins.json': pinsJson });
  }
  return undefined;
}
async function evalNpm(root: string, pins: Json, nowMs: number, ctx: FetchCtx) {
  const npm = isObj(pins.npm) ? pins.npm : undefined;
  const [cur, rec] = [str(npm?.version), str(npm?.record) ?? 'docs/engineering/tool-evaluations/npm-sbom.md'];
  const line = typeof npm?.approvedLine === 'number' ? npm.approvedLine : parseVer(cur)?.[0];
  if (!cur || line === undefined) return undefined;
  const r = await httpGet(`${NPM}/npm`, ctx);
  if (!r.ok || !isObj(r.data) || !isObj(r.data.time)) return undefined;
  const cands = Object.entries(r.data.time)
    .filter(([v]) => parseVer(v)?.[0] === line && cmpVer(v, cur) > 0)
    .map(([v, t]) => ({ ver: v, pubMs: parseMs(str(t)) }))
    .filter((x): x is { ver: string; pubMs: number } => x.pubMs !== undefined)
    .sort((a, b) => cmpVer(b.ver, a.ver));
  for (const c of cands) {
    if (nowMs < c.pubMs + AGE_MS) continue;
    const rawPkg = readRel(root, 'package.json');
    if (!rawPkg) return undefined;
    const pkg = JSON.parse(rawPkg) as Json;
    pkg.packageManager = `npm@${c.ver}`;
    const pinsJson = patchPins(pins, (n) => Object.assign(n.npm as Json, { version: c.ver }));
    return mkChange('npm', [cur, c.ver], rec, [c.pubMs, nowMs], undefined, { 'package.json': fmtJson(pkg), '.github/tool-pins.json': pinsJson });
  }
  return undefined;
}
async function evalCliTool(root: string, pins: Json, name: string, entry: Json, nowMs: number, ctx: FetchCtx, errors: PinBumpError[]) {
  const [cur, repo, rec] = [str(entry.version), str(entry.repo), str(entry.record) ?? `docs/engineering/tool-evaluations/${name}.md`];
  const [major, plats] = [parseVer(cur)?.[0], isObj(entry.platforms) ? entry.platforms : undefined];
  if (!cur || major === undefined || !repo || !plats) return undefined;
  for (const c of await ghReleases(repo, major, cur, false, ctx)) {
    const gate = await checkGate(nowMs, c.pubMs, repo, cur, c.ver, ctx);
    if (!gate.ok) continue;
    const sumAsset = c.assets.find((a) => isObj(a) && /(?:checksums|shasums256).*\.txt$/i.test(str(a.name) ?? '')) as Json | undefined;
    const sumUrl = str(sumAsset?.browser_download_url);
    if (!sumUrl) return fail(errors, name, 'checksum-mismatch', `${name}@${c.ver}: missing *_checksums.txt asset`, 'Verify upstream checksums.');
    const sumR = await httpGet(sumUrl, ctx, false);
    if (!sumR.ok) return fail(errors, name, 'upstream-error', `${name}@${c.ver}: failed to download ${sumUrl}`, 'Retry pins.yml later.');
    const sumMap = parseChecksums(sumR.text);
    const [nextPlats, wfFiles, envPfx] = [{} as Record<string, Json>, {} as StrMap, name.toUpperCase().replaceAll('-', '_')];
    for (const p of PLATFORMS) {
      const curP = isObj(plats[p]) ? (plats[p] as Json) : undefined;
      const [curUrl, tpl, oldSha] = [str(curP?.url), str(curP?.pathTemplate), str(curP?.sha256)];
      if (!curUrl || !tpl || !oldSha) return undefined;
      const aName = path.posix.basename(curUrl).replaceAll(cur, c.ver);
      const asset = c.assets.find((a) => isObj(a) && str(a.name) === aName) as Json | undefined;
      const [sumSha, rawDig] = [sumMap.get(aName), str(asset?.digest)];
      const apiSha = rawDig?.startsWith('sha256:') ? rawDig.slice(7).toLowerCase() : undefined;
      if (!sumSha || !SHA64_RE.test(sumSha) || !apiSha || !SHA64_RE.test(apiSha) || apiSha !== sumSha) {
        const msg = `${name}@${c.ver} (${p}, ${aName}): checksum mismatch (expected checksums.txt=${sumSha ?? 'missing'}, actual asset.digest=${apiSha ?? 'missing'})`;
        return fail(errors, name, 'checksum-mismatch', msg, 'Do not merge; verify upstream release integrity and re-run pins.yml once checksums match.');
      }
      const url = `https://github.com/${repo}/releases/download/v${c.ver}/${aName}`;
      nextPlats[p] = { path: tpl.replaceAll('{version}', c.ver), pathTemplate: tpl, sha256: apiSha, url };
      Object.assign(wfFiles, updateWfEnv(root, `${envPfx}_SHA256`, oldSha, apiSha));
    }
    Object.assign(wfFiles, updateWfEnv(root, `${envPfx}_VERSION`, cur, c.ver));
    const pinsJson = patchPins(pins, (n) => Object.assign((n.tools as Json)[name] as Json, { version: c.ver, platforms: nextPlats }));
    const files = { '.github/tool-pins.json': pinsJson, ...wfFiles };
    return mkChange(name, [cur, c.ver], rec, [c.pubMs, nowMs], gate.adv, files);
  }
  return undefined;
}
async function evalZizmor(root: string, pins: Json, nowMs: number, ctx: FetchCtx) {
  const z = isObj(pins.actions) && isObj(pins.actions.zizmor) ? (pins.actions.zizmor as Json) : undefined;
  const [curTag, curVer, curSha] = [str(z?.tag), str(z?.version), str(z?.sha)];
  const [repo, rec] = [str(z?.repo) ?? 'zizmorcore/zizmor-action', str(z?.record) ?? 'docs/engineering/tool-evaluations/zizmor.md'];
  const [tMaj, vMaj] = [parseVer(curTag)?.[0], parseVer(curVer)?.[0]];
  if (!curTag || !curVer || !curSha || tMaj === undefined || vMaj === undefined) return undefined;
  for (const c of await ghReleases(repo, tMaj, curTag.replace(/^v/, ''), true, ctx)) {
    const sha = c.tag === curTag ? curSha : await resolveTagSha(repo, c.tag, ctx);
    if (!sha) continue;
    const locksR = await httpGet(`${GH}/repos/${repo}/contents/support/locks?ref=${sha}`, ctx);
    if (!locksR.ok || !Array.isArray(locksR.data)) continue;
    const cliVers: string[] = [];
    for (const e of locksR.data) {
      const m = isObj(e) ? /^zizmor-(\d+\.\d+\.\d+)\.(?:txt|lock)$/.exec(str(e.name) ?? '') : null;
      if (m && parseVer(m[1])?.[0] === vMaj && cmpVer(m[1], curVer) >= 0) cliVers.push(m[1]);
    }
    for (const cliVer of cliVers.sort((a, b) => cmpVer(b, a))) {
      if (c.tag === curTag && cliVer === curVer) continue;
      const pypiR = await httpGet(`https://pypi.org/pypi/zizmor/${cliVer}/json`, ctx);
      const urls = pypiR.ok && isObj(pypiR.data) && Array.isArray(pypiR.data.urls) ? pypiR.data.urls : [];
      const times = urls.map((u) => (isObj(u) ? parseMs(str(u.upload_time_iso_8601)) : undefined)).filter((n): n is number => n !== undefined);
      if (times.length === 0) continue;
      const pubMs = Math.max(c.pubMs, ...times);
      const gate = await checkGate(nowMs, pubMs, repo, curTag.replace(/^v/, ''), c.ver, ctx);
      if (!gate.ok) continue;
      const pinsJson = patchPins(pins, (n) => Object.assign((n.actions as Json).zizmor as Json, { sha, tag: c.tag, version: cliVer }));
      const files = { '.github/tool-pins.json': pinsJson, ...updateWfAction(root, repo, sha, c.tag, cliVer) };
      const title = `chore(pins): bump zizmor-action to ${c.tag} and zizmor to ${cliVer}`;
      return mkChange('zizmor', [`${curTag}/${curVer}`, `${c.tag}/${cliVer}`], rec, [pubMs, nowMs], gate.adv, files, title);
    }
  }
  return undefined;
}
async function evalCodeql(root: string, pins: Json, nowMs: number, ctx: FetchCtx) {
  const q = isObj(pins.actions) && isObj(pins.actions.codeql) ? (pins.actions.codeql as Json) : undefined;
  const [curTag, curB] = [str(q?.tag), str(q?.bundleVersion)];
  const [repo, rec] = [str(q?.repo) ?? 'github/codeql-action', str(q?.record) ?? 'docs/engineering/tool-evaluations/codeql-action.md'];
  const tMaj = parseVer(curTag)?.[0];
  if (!curTag || !curB || tMaj === undefined) return undefined;
  for (const c of await ghReleases(repo, tMaj, curTag.replace(/^v/, ''), false, ctx)) {
    const sha = await resolveTagSha(repo, c.tag, ctx);
    if (!sha) continue;
    const defR = await httpGet(`${RAW}/${repo}/${sha}/src/defaults.json`, ctx);
    const bv = defR.ok && isObj(defR.data) ? str(defR.data.bundleVersion) : undefined;
    if (!bv) continue;
    let bR = await httpGet(`${GH}/repos/${repo}/releases/tags/codeql-bundle-v${bv}`, ctx);
    if (!bR.ok) bR = await httpGet(`${GH}/repos/${repo}/releases/tags/v${bv}`, ctx);
    const bMs = bR.ok && isObj(bR.data) ? parseMs(str(bR.data.published_at)) : undefined;
    if (bMs === undefined) continue;
    const pubMs = Math.max(c.pubMs, bMs);
    const gate = await checkGate(nowMs, pubMs, repo, curTag.replace(/^v/, ''), c.ver, ctx);
    if (!gate.ok) continue;
    const pinsJson = patchPins(pins, (n) => Object.assign((n.actions as Json).codeql as Json, { sha, tag: c.tag, version: c.ver, bundleVersion: bv }));
    const files = { '.github/tool-pins.json': pinsJson, ...updateWfAction(root, repo, sha, c.tag) };
    const title = `chore(pins): bump codeql-action to ${c.tag} (bundle ${bv})`;
    return mkChange('codeql', [`${curTag}/${curB}`, `${c.tag}/${bv}`], rec, [pubMs, nowMs], gate.adv, files, title);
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
  const baseSha = str(((await api('git/ref/heads/main')).object as Json | undefined)?.sha);
  if (!baseSha) throw new Error('unable to resolve refs/heads/main SHA');
  const baseTree = str(((await api(`git/commits/${baseSha}`)).tree as Json | undefined)?.sha);
  const mkBlob = async ([p, content]: [string, string]) => ({
    path: p,
    mode: '100644',
    type: 'blob',
    sha: str((await api('git/blobs', 'POST', { content, encoding: 'utf-8' })).sha),
  });
  const treeSha = str((await api('git/trees', 'POST', { base_tree: baseTree, tree: await Promise.all(Object.entries(op.change.files).map(mkBlob)) })).sha);
  const commitSha = str((await api('git/commits', 'POST', { message: op.change.title, tree: treeSha, parents: [baseSha] })).sha);
  const enc = encodeURIComponent(op.change.branch);
  const refCheck = await fetchImpl(`${GH}/repos/${op.repo}/git/ref/heads/${enc}`, { headers: ghHdr(op.token) });
  if (refCheck.ok) await api(`git/refs/heads/${enc}`, 'PATCH', { sha: commitSha, force: true });
  else await api('git/refs', 'POST', { ref: `refs/heads/${op.change.branch}`, sha: commitSha });
  const hq = encodeURIComponent(`${op.repo.split('/')[0]}:${op.change.branch}`);
  const exRes = await fetchImpl(`${GH}/repos/${op.repo}/pulls?state=open&head=${hq}&base=main`, { headers: ghHdr(op.token) });
  const existing = exRes.ok ? ((await exRes.json()) as Json[]) : [];
  if (existing.length > 0 && typeof existing[0].number === 'number') {
    return { url: str((await api(`pulls/${existing[0].number}`, 'PATCH', { title: op.change.title, body: op.body })).html_url) ?? '', action: 'updated' };
  }
  return {
    url: str((await api('pulls', 'POST', { title: op.change.title, head: op.change.branch, base: 'main', body: op.body })).html_url) ?? '',
    action: 'created',
  };
}
const buildPrBody = (c: PinChange): string => {
  const gate = c.securityFix
    ? `Security fast-track (D7141-070): ${c.advisory ?? 'upstream security release'}`
    : `Age-gated (REQ-SEC-166): eligible since ${c.eligibleAt}`;
  const files = Object.keys(c.files)
    .map((f) => `\`${f}\``)
    .join(', ');
  return `## Summary\nDepends on: none\n\nAutomated toolchain pin bump for \`${c.pin}\`: \`${c.from}\` -> \`${c.to}\` (RFC-0008 REQ-BLD-133).\n- Tool-evaluation record: \`${c.record}\` (unedited per D717a-013)\n- Published: ${c.publishedAt}\n- ${gate}\n\n## Test changes\nNone\n\n## Review after\n- \`${c.pin}\`: \`${c.from}\` -> \`${c.to}\`\n\n## Evidence\nFiles updated: ${files}\n`;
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
/** Evaluates toolchain pins and opens or updates one PR per eligible bump (REQ-BLD-133). */
export async function runPinBump(opts: PinBumpOptions, deps?: PinBumpDeps): Promise<PinBumpResult> {
  const fetchImpl = deps?.fetch ?? globalThis.fetch;
  const nowMs = (deps?.now ?? (() => new Date()))().getTime();
  const sleep = deps?.sleep ?? ((ms: number) => new Promise<void>((r) => setTimeout(r, ms)));
  const env = opts.env ?? process.env;
  const repo = opts.repo ?? str(env.GH_REPO ?? env.GITHUB_REPOSITORY) ?? 'nobul-tech/viewsesh';
  const ctx: FetchCtx = { fetch: fetchImpl, sleep, token: str(env.GH_TOKEN ?? env.GITHUB_TOKEN) };
  const rawPins = readRel(opts.root, '.github/tool-pins.json');
  if (!rawPins) {
    const e: PinBumpError = {
      pin: 'tool-pins',
      kind: 'invalid-config',
      message: '.github/tool-pins.json missing',
      remediation: 'Commit .github/tool-pins.json.',
    };
    return { exitCode: 2, inactive: false, changes: [], openedPrs: [], skipped: [], errors: [e], summaryMarkdown: buildSummary([], [], [e], false) };
  }
  const pins = JSON.parse(rawPins) as Json;
  const [changes, skipped, errors]: [PinChange[], PinBumpSkipped[], PinBumpError[]] = [[], [], []];
  const add = (c: PinChange | undefined) => {
    if (c) changes.push(c);
  };
  const idxR = await httpGet('https://nodejs.org/dist/index.json', ctx);
  if (idxR.ok && Array.isArray(idxR.data))
    for (const k of ['node', 'node.floor'] as const) add(await evalNode(opts.root, pins, k, nowMs, ctx, idxR.data, errors));
  add(await evalPython(pins, nowMs, ctx, skipped));
  add(await evalNpm(opts.root, pins, nowMs, ctx));
  if (isObj(pins.tools))
    for (const [name, entry] of Object.entries(pins.tools)) if (isObj(entry)) add(await evalCliTool(opts.root, pins, name, entry, nowMs, ctx, errors));
  add(await evalZizmor(opts.root, pins, nowMs, ctx));
  add(await evalCodeql(opts.root, pins, nowMs, ctx));
  for (const ch of changes)
    for (const rel of Object.keys(ch.files))
      if (rel.endsWith('.md') || rel.endsWith('models.json'))
        fail(errors, ch.pin, 'invalid-config', `refusing forbidden edit to ${rel}`, 'Keep .md and models.json untouched.');
  const [appId, appKey] = [str(env.VIEWSESH_APP_ID), str(env.VIEWSESH_APP_PRIVATE_KEY)];
  const inactive = !opts.dryRun && (!appId || !appKey);
  const openedPrs: PinBumpResult['openedPrs'] = [];
  if (!opts.dryRun && !inactive && changes.length > 0 && !errors.some((e) => e.kind === 'invalid-config')) {
    const mint = deps?.mintToken ?? ((r, id, key, perms) => defaultMintToken(fetchImpl, r, id, key, perms));
    const openPr = deps?.openOrUpdatePr ?? ((op) => defaultOpenOrUpdatePr(fetchImpl, op));
    try {
      const token = await mint(repo, appId as string, appKey as string, { ...APP_PERMS });
      if (env.GITHUB_ACTIONS === 'true') (deps?.stdout ?? ((s) => process.stdout.write(s)))(`::add-mask::${token}\n`);
      for (const change of changes) {
        const res = await openPr({ change, repo, token, body: buildPrBody(change) });
        openedPrs.push({ pin: change.pin, branch: change.branch, url: res.url, action: res.action });
      }
    } catch (e) {
      const msg = e instanceof Error ? e.message : String(e);
      const is403 = /\b403\b/.test(msg);
      fail(errors, 'viewsesh-bot', is403 ? 'http-403-workflows' : 'upstream-error', msg, is403 ? WF_403_FIX : 'Check App secrets and retry pins.yml.');
    }
  }
  const summaryMarkdown = buildSummary(changes, skipped, errors, inactive);
  const summaryFile = str(env.GITHUB_STEP_SUMMARY);
  if (summaryFile) (deps?.writeSummary ?? ((f, md) => fs.appendFileSync(f, md, 'utf8')))(summaryFile, summaryMarkdown);
  return { exitCode: errors.length > 0 ? 1 : 0, inactive, changes, openedPrs, skipped, errors, summaryMarkdown };
}
/** CLI entry point supporting `--dry-run`, `--root`, `--repo`, and `--help`. */
export async function main(argv: string[], cwd = process.cwd(), env: NodeJS.ProcessEnv = process.env, deps?: PinBumpDeps): Promise<number> {
  const [out, err] = [deps?.stdout ?? ((t: string) => process.stdout.write(t)), deps?.stderr ?? ((t: string) => process.stderr.write(t))];
  let values: Record<string, string | boolean | undefined>;
  try {
    values = parseArgs({
      args: argv,
      strict: true,
      allowPositionals: false,
      options: { 'dry-run': { type: 'boolean' }, root: { type: 'string' }, repo: { type: 'string' }, help: { type: 'boolean', short: 'h' } },
    }).values;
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
    process.stderr.write(`ci:pin-bump: internal error: ${e instanceof Error ? e.message : String(e)}\n`);
    process.exitCode = 2;
  }
}
