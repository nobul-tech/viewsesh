// Dependency and toolchain pin age gate (`npm run ci:dependency-gate`):
// RFC-0008 REQ-BLD-233, REQ-BLD-131, REQ-BLD-081, REQ-BLD-270, REQ-BLD-274, REQ-BLD-275, REQ-BLD-277; RFC-0004 REQ-SEC-199;
// D717a-013, D717a-014, D40ff-008, D65ce-018, D2f16-010, D2f16-012, D2f16-014.
// Body-file flags come from the shared PR-body module pr-body.ts (RFC-0016 REQ-DLV-010, 012).

import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { parseArgs } from 'node:util';
import { type ActionStepRef, isSafeEvalRecordPath, parseWorkflowActionUses } from '../../repo-check/src/tool-pins.ts';
import { BUNDLE_PREFIX, bareBundleVersion, RELEASE_TAG_RE, rejectedForm } from './codeql-pin.ts';
import { BODY_FILE_OPTIONS, bodyFileFromArgs } from './pr-body.ts';

export interface GateDeps {
  fetch?: typeof globalThis.fetch;
  now?: () => Date;
  sleep?: (ms: number) => Promise<void>;
  stdout?: (text: string) => void;
  stderr?: (text: string) => void;
}
export interface GateOptions {
  repo: string;
  base: string;
  head: string;
  prBody?: string;
  prAuthor?: string;
  env?: NodeJS.ProcessEnv;
}
export interface GateResult {
  exitCode: 0 | 1 | 2;
  violations: string[];
  /** Reports that fail nothing: a missing value the gate read as a default (REQ-HRN-071). `main` prints them on stderr. */
  warnings: string[];
  checkedNpm: number;
  checkedPins: number;
}

type Json = Record<string, unknown>;
type HttpResp = { ok: boolean; status: number; data: unknown; link?: string };
type FetchDeps = Required<Pick<GateDeps, 'fetch' | 'sleep'>>;
type LockEntry = { name: string; version: string | undefined };

const [AGE_MS, MAX_RETRIES, MAX_TAG_PAGES] = [30 * 86_400_000, 3, 5];
const [GH, RAW, NPM] = ['https://api.github.com', 'https://raw.githubusercontent.com', 'https://registry.npmjs.org'];
const EXACT_VER = /^(\d+)\.(\d+)\.(\d+)(?:-[0-9A-Za-z.-]+)?(?:\+[0-9A-Za-z.-]+)?$/;
const [SHA40, REPO_SLUG, SAFE_SEG] = [/^[0-9a-f]{40}$/, /^[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+$/, /^[0-9A-Za-z._-]+$/];
const USAGE =
  'Usage: node tools/ci/src/dependency-gate.ts --base <ref> [--head <ref>] [--repo <dir>] [--body-file <f> | --pr-body-file <f>] [--event-file <f>]\n' +
  '--body-file and --pr-body-file have the same meaning; together they must name the same file.\n';

class UpstreamApiError extends Error {
  url: string;
  status: number | string;
  detail: string;
  /** `shown` is the URL as the line prints it (an advisory list URL in REQ-BLD-270's rejected-value form, see `listShown`). */
  constructor(url: string, status: number | string, detail: string, shown = url) {
    super(`upstream API error at ${shown} (HTTP ${status}): ${detail}. Remediation: re-run pr.yml once upstream recovers.`);
    this.url = url;
    this.status = status;
    this.detail = detail;
  }
}

const isObj = (v: unknown): v is Json => typeof v === 'object' && v !== null && !Array.isArray(v);
const own = (o: Json | undefined, k: string): unknown => (o && Object.hasOwn(o, k) ? o[k] : undefined);
const str = (v: unknown): string | undefined => (typeof v === 'string' && v.trim() !== '' ? v.trim() : undefined);
const iso = (ms: number): string => new Date(ms).toISOString();
/** Reads an approvedPackages value: a record path, or a version-scoped { record, versions, reason } object (REQ-BLD-276). */
const approvalOf = (app: Json, name: string): { record?: string; versions?: string[] } | undefined => {
  if (!Object.hasOwn(app, name)) return undefined;
  const v = app[name];
  if (!isObj(v)) return { record: str(v) };
  return { record: str(v.record), versions: Array.isArray(v.versions) ? v.versions.filter((x): x is string => typeof x === 'string') : [] };
};
const parseDateMs = (raw: string | undefined): number | undefined => {
  if (!raw) return undefined;
  const ms = Date.parse(/^\d{4}-\d{2}-\d{2}$/.test(raw) ? `${raw}T23:59:59.000Z` : raw);
  return Number.isFinite(ms) ? ms : undefined;
};
const parseSemver = (v: string): [number, number, number] | undefined => {
  const m = EXACT_VER.exec(v.trim().replace(/^v/, ''));
  return m ? [Number(m[1]), Number(m[2]), Number(m[3])] : undefined;
};
const tagMajor = (tag: string | undefined): number | undefined => {
  const m = /^v?(\d+)(?:\.|$)/.exec((tag ?? '').trim());
  return m ? Number(m[1]) : undefined;
};
function compareSemver(a: string, b: string): number | undefined {
  const [pa, pb] = [parseSemver(a), parseSemver(b)];
  if (!pa || !pb) return undefined;
  for (let i = 0; i < 3; i += 1) if (pa[i] !== pb[i]) return pa[i] - pb[i];
  return 0;
}
function patchFixesTransition(prev: string | undefined, ver: string, patched: string | undefined): boolean {
  if (!patched) return false;
  const cmpVer = compareSemver(ver, patched);
  if (cmpVer === undefined || cmpVer < 0) return false;
  if (prev === undefined) return cmpVer === 0;
  const cmpPrev = compareSemver(prev, patched);
  return cmpPrev !== undefined && cmpPrev < 0;
}

// ---- REQ-BLD-277: the advisory range reader, shared with `ci:pin-bump` (REQ-BLD-278).

/** What a `vulnerabilities[]` entry says of one version: it covers it, it does not, or the entry cannot be read (REQ-BLD-277). */
export type AdvisoryCoverage = 'covers' | 'outside' | 'unreadable';
/** A counted entry that covers the version or cannot be read, with its advisory's identifier and rating and the raw text to print. */
export interface AdvisoryFinding {
  kind: 'covers' | 'unreadable';
  ghsaId: unknown;
  severity: string;
  raw: unknown;
}
type AdvVer = { nums: [number, number, number]; pre: string[] };
type AdvCmp = { op: string; v: AdvVer };

/** One to three numeric parts after an optional `v` and before an optional SemVer pre-release. */
const ADV_VER = /^v?(\d+)(?:\.(\d+))?(?:\.(\d+))?(?:-([0-9A-Za-z-]+(?:\.[0-9A-Za-z-]+)*))?$/;
const parseAdvVer = (text: string): AdvVer | undefined => {
  const m = ADV_VER.exec(text.trim());
  return m ? { nums: [Number(m[1]), Number(m[2] ?? 0), Number(m[3] ?? 0)], pre: m[4] === undefined ? [] : m[4].split('.') } : undefined;
};
/** SemVer order: numeric parts (a missing part read as 0), then a pre-release below its release, identifiers as SemVer compares them. */
function compareAdvVer(a: AdvVer, b: AdvVer): number {
  for (let i = 0; i < 3; i += 1) if (a.nums[i] !== b.nums[i]) return a.nums[i] - b.nums[i];
  if (a.pre.length === 0 || b.pre.length === 0) return (a.pre.length === 0 ? 1 : 0) - (b.pre.length === 0 ? 1 : 0);
  for (let i = 0; i < Math.min(a.pre.length, b.pre.length); i += 1) {
    const [x, y] = [a.pre[i], b.pre[i]];
    if (x === y) continue;
    const [nx, ny] = [/^\d+$/.test(x), /^\d+$/.test(y)];
    if (nx && ny) return Number(x) - Number(y);
    if (nx !== ny) return nx ? -1 : 1;
    return x < y ? -1 : 1;
  }
  return a.pre.length - b.pre.length;
}
const advHolds = (c: AdvCmp, v: AdvVer): boolean => {
  const d = compareAdvVer(v, c.v);
  return c.op === '<' ? d < 0 : c.op === '<=' ? d <= 0 : c.op === '>' ? d > 0 : c.op === '>=' ? d >= 0 : d === 0;
};
/** The alternatives of a `vulnerable_version_range`: comparators joined by `and` or a comma, `, or` between alternatives. */
function parseAdvRange(range: string): AdvCmp[][] | undefined {
  const alts: AdvCmp[][] = [];
  for (const altText of range.split(/\s*,\s*or\s+/)) {
    const alt: AdvCmp[] = [];
    for (const part of altText.trim().split(/\s+and\s+|\s*,\s*/)) {
      const m = /^(<=|>=|<|>|=)\s*(\S+)$/.exec(part);
      const v = m ? parseAdvVer(m[2]) : undefined;
      if (!m || !v) return undefined;
      alt.push({ op: m[1], v });
    }
    alts.push(alt);
  }
  return alts;
}
/** The patched versions of an entry (`patched_versions`, a comma-separated text, and `first_patched_version`), or the text that cannot be read. */
function parseAdvPatched(entry: Json): { versions: AdvVer[] } | { bad: unknown } {
  const versions: AdvVer[] = [];
  for (const field of ['patched_versions', 'first_patched_version'] as const) {
    const raw = own(entry, field);
    if (raw === undefined || raw === null) continue;
    if (typeof raw !== 'string') return { bad: raw };
    if (raw.trim() === '') continue;
    for (const item of raw.split(',')) {
      const v = parseAdvVer(item);
      if (!v) return { bad: raw };
      versions.push(v);
    }
  }
  return { versions };
}
function readAdvisoryEntry(entry: unknown, version: string): { coverage: AdvisoryCoverage; raw?: unknown } {
  const range = isObj(entry) ? own(entry, 'vulnerable_version_range') : undefined;
  const v = parseAdvVer(version);
  const alts = typeof range === 'string' ? parseAdvRange(range) : undefined;
  if (!isObj(entry) || !v || !alts) return { coverage: 'unreadable', raw: range };
  const isOpen = (alt: AdvCmp[]): boolean => !alt.some((c) => c.op === '<' || c.op === '<=' || c.op === '=');
  let patched: AdvVer[] = [];
  if (alts.some(isOpen)) {
    // A patched version is needed to end an alternative that has no upper bound.
    const read = parseAdvPatched(entry);
    if ('bad' in read) return { coverage: 'unreadable', raw: read.bad };
    patched = read.versions;
  }
  const covers = alts.some((alt) => {
    if (!alt.every((c) => advHolds(c, v))) return false;
    if (!isOpen(alt)) return true;
    const lower = alt.map((c) => c.v).sort(compareAdvVer)[alt.length - 1];
    const end = patched.filter((p) => compareAdvVer(p, lower) > 0).sort(compareAdvVer)[0];
    return end === undefined || compareAdvVer(v, end) < 0;
  });
  return { coverage: covers ? 'covers' : 'outside' };
}
/**
 * REQ-BLD-277's reading of one `vulnerabilities[]` entry against a version: `covers` when the version lies in its
 * `vulnerable_version_range` (an alternative with no upper bound ending below the entry's lowest patched version above its lower
 * bound, and staying open when it has none), `outside` when it does not, `unreadable` when the range, or a patched version needed
 * to end an alternative, cannot be read.
 */
export function advisoryEntryCoverage(entry: unknown, version: string): AdvisoryCoverage {
  return readAdvisoryEntry(entry, version).coverage;
}
/** True for an advisory that is published (a repository advisory's `state`) and has a null `withdrawn_at`. */
const advisoryLive = (adv: unknown): adv is Json =>
  isObj(adv) && (own(adv, 'withdrawn_at') ?? null) === null && (!Object.hasOwn(adv, 'state') || adv.state === 'published');
const HIGH_RATINGS = ['high', 'critical'];
const ratingOf = (v: unknown): string => (typeof v === 'string' ? v.trim().toLowerCase() : '');
/**
 * The counted entries of an advisory list that cover `version` or cannot be read (REQ-BLD-277): an entry counts when its
 * `package.name`, case ignored, is one of `names`; `ratings`, when given, keeps only advisories with one of those ratings.
 */
export function advisoryFindings(list: unknown[], names: string[], version: string, ratings?: string[]): AdvisoryFinding[] {
  const wanted = new Set(names.map((n) => n.toLowerCase()));
  const out: AdvisoryFinding[] = [];
  for (const adv of list) {
    if (!advisoryLive(adv) || !Array.isArray(adv.vulnerabilities)) continue;
    const severity = ratingOf(adv.severity);
    if (ratings && !ratings.includes(severity)) continue;
    for (const entry of adv.vulnerabilities) {
      const name = isObj(entry) && isObj(entry.package) ? entry.package.name : undefined;
      if (typeof name !== 'string' || !wanted.has(name.toLowerCase())) continue;
      const read = readAdvisoryEntry(entry, version);
      if (read.coverage === 'outside') continue;
      out.push({
        kind: read.coverage,
        ghsaId: own(adv, 'ghsa_id'),
        severity,
        raw: read.coverage === 'covers' ? own(entry as Json, 'vulnerable_version_range') : read.raw,
      });
    }
  }
  return out;
}
/** The first page of a repository's advisories (`/repos/<owner>/<repo>/security-advisories`). */
export const repoAdvisoriesUrl = (ownerRepo: string): string => `${GH}/repos/${ownerRepo}/security-advisories?per_page=100`;
/** The first page of GitHub's reviewed global advisories for one package (`/advisories?type=reviewed`). */
export const globalAdvisoriesUrl = (ecosystem: string, affects: string): string =>
  `${GH}/advisories?type=reviewed&ecosystem=${encodeURIComponent(ecosystem)}&affects=${encodeURIComponent(affects)}&per_page=100`;
/** The `rel="next"` URL of a `Link` header when it stays on api.github.com and holds only URL-safe characters; `bad` otherwise. */
export function advisoryNextUrl(link: string | undefined): { next?: string; bad?: string } {
  const m = /<([^>]*)>\s*;\s*rel="next"/.exec(link ?? '');
  if (!m) return {};
  return /^https:\/\/api\.github\.com\/[A-Za-z0-9/?&=._%:+~-]*$/.test(m[1]) ? { next: m[1] } : { bad: m[1] };
}
const MAX_ADVISORY_PAGES = 100;
/** One read of an advisory list: the entries of the pages read and, when its first page answered HTTP 404, that page's URL. */
type AdvisoryListRead = { items: unknown[]; notFound?: string };

const cleanEnv = (env: NodeJS.ProcessEnv): Record<string, string | undefined> => Object.fromEntries(Object.entries(env).filter(([k]) => !/^GIT_/i.test(k)));
function git(repo: string, args: string[], env: NodeJS.ProcessEnv, allowFail = false): string {
  const r = spawnSync('git', ['-C', repo, '-c', 'core.autocrlf=false', ...args], { env: cleanEnv(env), encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 });
  if (r.error === undefined && r.status === 0) return r.stdout;
  if (allowFail) return '';
  throw new Error(`git ${args.join(' ')}: ${r.error?.message ?? ((r.stderr ?? '').trim() || `exit ${r.status}`)}`);
}
const hasGitObj = (repo: string, spec: string, env: NodeJS.ProcessEnv): boolean =>
  spawnSync('git', ['-C', repo, 'cat-file', '-e', spec], { env: cleanEnv(env) }).status === 0;
const gitShow = (repo: string, rev: string, rel: string, env: NodeJS.ProcessEnv): string | undefined =>
  hasGitObj(repo, `${rev}:${rel}`, env) ? git(repo, ['show', `${rev}:${rel}`], env) : undefined;
function readJsonAt(repo: string, rev: string, rel: string, env: NodeJS.ProcessEnv): Json | undefined {
  const text = gitShow(repo, rev, rel, env);
  if (text === undefined) return undefined;
  try {
    const parsed = JSON.parse(text);
    return isObj(parsed) ? parsed : undefined;
  } catch {
    return undefined;
  }
}

async function fetchJson(url: string, init: RequestInit | undefined, deps: FetchDeps, ghToken?: string): Promise<HttpResp> {
  const headers: Record<string, string> = { accept: 'application/json', 'user-agent': 'viewsesh-dependency-gate' };
  if (ghToken && (url.startsWith(`${GH}/`) || url.startsWith(`${RAW}/`))) headers.authorization = `Bearer ${ghToken}`;
  const merged = { ...init, headers: { ...headers, ...(init?.headers as Record<string, string> | undefined) } };
  let lastErr: UpstreamApiError | undefined;
  for (let attempt = 0; attempt <= MAX_RETRIES; attempt += 1) {
    try {
      const res = await deps.fetch(url, merged);
      if (res.status === 404) return { ok: false, status: 404, data: undefined };
      const retryable = res.status === 429 || res.status >= 500 || (res.status === 403 && res.headers.get('x-ratelimit-remaining') === '0');
      if (retryable) {
        lastErr = new UpstreamApiError(url, res.status, `retryable status ${res.status}`);
        if (attempt < MAX_RETRIES) {
          await deps.sleep(250 * 2 ** attempt);
          continue;
        }
        throw lastErr;
      }
      if (!res.ok) throw new UpstreamApiError(url, res.status, `unexpected status ${res.status}`);
      const text = await res.text();
      return { ok: true, status: res.status, data: text.trim() === '' ? {} : JSON.parse(text), link: res.headers.get('link') ?? undefined };
    } catch (e) {
      if (e instanceof UpstreamApiError && attempt >= MAX_RETRIES) throw e;
      lastErr = e instanceof UpstreamApiError ? e : new UpstreamApiError(url, 'network', e instanceof Error ? e.message : String(e));
      if (attempt < MAX_RETRIES) await deps.sleep(250 * 2 ** attempt);
      else throw lastErr;
    }
  }
  throw lastErr ?? new UpstreamApiError(url, 'unknown', 'exhausted retries');
}

/**
 * A single-object read for REQ-BLD-270 (`src/defaults.json`, the bundle Release): it follows no `Link`, returns HTTP 404 at once,
 * retries a network error (a body read that rejects included) or any other non-success status (HTTP 403 and 429 included) three
 * times, then throws UpstreamApiError (exit 2). A body that is not JSON reads as no data.
 */
async function fetchSingle(url: string, deps: FetchDeps, ghToken?: string): Promise<{ found: boolean; data: unknown }> {
  const headers: Record<string, string> = { accept: 'application/json', 'user-agent': 'viewsesh-dependency-gate' };
  if (ghToken && (url.startsWith(`${GH}/`) || url.startsWith(`${RAW}/`))) headers.authorization = `Bearer ${ghToken}`;
  let lastErr = new UpstreamApiError(url, 'unknown', 'no attempt made');
  for (let attempt = 0; attempt <= MAX_RETRIES; attempt += 1) {
    if (attempt > 0) await deps.sleep(250 * 2 ** (attempt - 1));
    let res: Response;
    try {
      res = await deps.fetch(url, { headers });
    } catch (e) {
      lastErr = new UpstreamApiError(url, 'network', e instanceof Error ? e.message : String(e));
      continue;
    }
    if (res.status === 404) return { found: false, data: undefined };
    if (!res.ok) {
      lastErr = new UpstreamApiError(url, res.status, `status ${res.status} after ${attempt + 1} attempt(s)`);
      continue;
    }
    let text: string;
    try {
      text = await res.text();
    } catch (e) {
      // A body read that rejects after the status arrived is a network error: retried, then exit 2 (REQ-BLD-270).
      lastErr = new UpstreamApiError(url, 'network', e instanceof Error ? e.message : String(e));
      continue;
    }
    try {
      return { found: true, data: JSON.parse(text) };
    } catch {
      return { found: true, data: undefined };
    }
  }
  throw lastErr;
}

/**
 * An advisory list URL as a line prints it (REQ-BLD-270): the first page of a reviewed global list, built from validated names,
 * as text; a repository list (whose `<owner>/<repo>` a packument may name, with no length bound) and any page taken from a `Link`
 * header in rejected-value form, so the printed URL is bounded.
 */
const listShown = (url: string, first: string): string => (url === first && first.startsWith(`${GH}/advisories?`) ? url : rejectedForm(url));

/**
 * Every page of an advisory list (REQ-BLD-277), following `Link rel="next"`. A failed request follows REQ-BLD-233's retries and
 * throws UpstreamApiError (exit 2). An HTTP 404 is not retried: on the first page it ends the read with `notFound` set to that
 * URL, and each caller applies its own rule to the absent list (exit 2 under REQ-BLD-277, no advisories for the repository a
 * packument names under REQ-BLD-275); on a later page the list exists, so it throws UpstreamApiError (exit 2) rather than read
 * the pages already read as the whole list. Every error line prints the list URL through `listShown`.
 */
async function fetchAdvisoryList(first: string, deps: FetchDeps, ghToken: string | undefined): Promise<AdvisoryListRead> {
  const items: unknown[] = [];
  let url: string | undefined = first;
  for (let page = 0; url !== undefined; page += 1) {
    const shown = listShown(url, first);
    if (page >= MAX_ADVISORY_PAGES) throw new UpstreamApiError(first, 200, `advisory list exceeds ${MAX_ADVISORY_PAGES} pages`, listShown(first, first));
    let r: HttpResp;
    try {
      r = await fetchJson(url, undefined, deps, ghToken);
    } catch (e) {
      if (e instanceof UpstreamApiError) throw new UpstreamApiError(e.url, e.status, e.detail, shown);
      throw e;
    }
    if (r.status === 404) {
      if (page === 0) return { items, notFound: url };
      throw new UpstreamApiError(url, 404, `advisory list page not found after ${page} page(s) were read (not retried)`, shown);
    }
    if (!Array.isArray(r.data)) throw new UpstreamApiError(url, r.status, 'advisory list is not a JSON array', shown);
    items.push(...r.data);
    const link = advisoryNextUrl(r.link);
    if (link.bad !== undefined) throw new UpstreamApiError(url, r.status, `Link next URL ${rejectedForm(link.bad)} is not an api.github.com URL`, shown);
    url = link.next;
  }
  return { items };
}

function checkPlatforms(repo: string, rev: string, env: NodeJS.ProcessEnv, label: string, recPath: string | undefined, add: (m: string) => void): void {
  if (!recPath) {
    add(`${label}: missing record in .github/tool-pins.json. Remediation: run /tool-eval and register ${label}.`);
    return;
  }
  if (!isSafeEvalRecordPath(recPath)) {
    add(`${label}: record path ${recPath} must be under docs/engineering/tool-evaluations/*.md. Remediation: fix .github/tool-pins.json.`);
    return;
  }
  const text = gitShow(repo, rev, recPath, env);
  if (text === undefined) {
    add(`${label}: record ${recPath} missing. Remediation: commit ${recPath}.`);
    return;
  }
  let [inPlat, lvl] = [false, 0];
  const lines: string[] = [];
  for (const raw of text.split('\n')) {
    const hm = /^(#{1,6})\s+(.+)$/.exec(raw.trim());
    if (hm) {
      if (hm[2].trim().toLowerCase() === 'platforms') [inPlat, lvl] = [true, hm[1].length];
      else if (inPlat && hm[1].length <= lvl) break;
    } else if (inPlat) lines.push(raw.toLowerCase());
  }
  const body = lines.join('\n');
  const miss = (['macOS', 'Windows', 'Linux'] as const).filter((o) => !body.includes(o.toLowerCase()));
  if (!inPlat || miss.length > 0) add(`${label}: ${recPath} fails REQ-BLD-081 (Platforms ${!inPlat ? 'missing' : `omits ${miss.join(', ')}`}).`);
}

function parseLockPackages(doc: Json | undefined): { entries: Map<string, LockEntry>; byName: Map<string, string[]>; directs: Set<string> } {
  const [entries, byName, directs] = [new Map<string, LockEntry>(), new Map<string, string[]>(), new Set<string>()];
  for (const [k, v] of Object.entries(isObj(doc?.packages) ? doc.packages : {})) {
    if (!isObj(v) || v.link === true) continue;
    const nm = k.lastIndexOf('node_modules/');
    if (nm === -1) {
      for (const f of ['dependencies', 'devDependencies', 'optionalDependencies'] as const) {
        if (isObj(v[f])) for (const d of Object.keys(v[f] as Json)) directs.add(d);
      }
    } else {
      const name = k.slice(nm + 13);
      if (!name) continue;
      const version = str(v.version);
      entries.set(k, { name, version });
      if (version) byName.set(name, [...(byName.get(name) ?? []), version]);
    }
  }
  return { entries, byName, directs };
}

function extractWorkflowUses(repo: string, rev: string, env: NodeJS.ProcessEnv, add?: (m: string) => void): ActionStepRef[] {
  const files = git(repo, ['ls-tree', '-r', '--name-only', rev, '.github/workflows', '.github/actions'], env, true)
    .split('\n')
    .filter((f) => /\.ya?ml$/.test(f));
  const out: ActionStepRef[] = [];
  for (const file of files) {
    const { refs, errors } = parseWorkflowActionUses(file, git(repo, ['show', `${rev}:${file}`], env, true));
    if (add) for (const e of errors) add(`${file}: ${e}. Remediation: fix workflow YAML syntax.`);
    out.push(...refs);
  }
  return out;
}

function prCitesSecurityFix(prBody: string, subject: string, ver?: string): boolean {
  const low = prBody.toLowerCase();
  if (!low.includes(subject.toLowerCase())) return false;
  if (ver && !low.includes(ver.toLowerCase().replace(/^v/, ''))) return false;
  const hasSec = ['security', 'cve-', 'ghsa-', 'advisory', 'vulnerability'].some((w) => low.includes(w));
  return hasSec && (low.includes('https://') || /cve-\d{4}-\d+/.test(low) || /ghsa-[a-z0-9]{4}-[a-z0-9]{4}-[a-z0-9]{4}/.test(low));
}

function publisherVerified(prevMeta: Json | undefined, curMeta: Json | undefined): boolean {
  const trusted = isObj(curMeta?._npmUser) && Boolean(curMeta._npmUser.trustedPublisher);
  const prov = isObj(curMeta?.dist) && isObj(curMeta.dist.attestations) && Boolean(curMeta.dist.attestations.provenance);
  if (trusted || prov) return true;
  const toSet = (meta: Json | undefined): Set<string> => {
    const arr = Array.isArray(meta?.maintainers) ? meta.maintainers : [];
    return new Set(arr.flatMap((m) => (isObj(m) && str(m.name) ? [(str(m.name) ?? '').toLowerCase()] : [])));
  };
  const prevSet = toSet(prevMeta);
  for (const n of toSet(curMeta)) if (prevSet.has(n)) return true;
  return false;
}

function findSameMajorBaselineMeta(packData: Json, ver: string, nowMs: number): Json | undefined {
  const curMaj = parseSemver(ver)?.[0];
  const vers = isObj(packData.versions) ? packData.versions : undefined;
  const times = isObj(packData.time) ? packData.time : undefined;
  if (curMaj === undefined || !vers || !times) return undefined;
  let bestVer: string | undefined;
  let bestMs = -Infinity;
  let bestMeta: Json | undefined;
  for (const [cand, meta] of Object.entries(vers)) {
    if (cand === ver || !isObj(meta)) continue;
    const pv = parseSemver(cand);
    if (!pv || pv[0] !== curMaj) continue;
    const tMs = parseDateMs(str(own(times, cand)));
    if (tMs === undefined || nowMs < tMs + AGE_MS) continue;
    const cmp = bestVer !== undefined ? compareSemver(cand, bestVer) : undefined;
    const better =
      bestVer === undefined ||
      tMs > bestMs ||
      (tMs === bestMs && cmp !== undefined && (cmp > 0 || (cmp === 0 && !cand.includes('-') && bestVer.includes('-'))));
    if (better) {
      bestVer = cand;
      bestMs = tMs;
      bestMeta = meta;
    }
  }
  return bestMeta;
}

function parseGithubRepo(packument: Json): string | undefined {
  const raw = isObj(packument.repository) ? str(packument.repository.url) : str(packument.repository);
  const idx = raw ? raw.indexOf('github.com') : -1;
  if (!raw || idx === -1) return undefined;
  const segs = raw
    .slice(idx + 10)
    .replace(/^[:/]+/, '')
    .replace(/\.git$/, '')
    .split('/')
    .filter(Boolean);
  const slug = segs.length >= 2 ? `${segs[0]}/${segs[1]}` : undefined;
  return slug && REPO_SLUG.test(slug) ? slug : undefined;
}

async function hasRepoAdv(
  ownerRepo: string,
  subject: string,
  prev: string | undefined,
  ver: string,
  prBody: string,
  deps: FetchDeps,
  ghToken?: string,
): Promise<boolean> {
  if (prCitesSecurityFix(prBody, subject, ver)) return true;
  if (!REPO_SLUG.test(ownerRepo)) return false;
  const res = await fetchJson(`${GH}/repos/${ownerRepo}/security-advisories`, undefined, deps, ghToken);
  if (!res.ok || !Array.isArray(res.data)) return false;
  for (const adv of res.data) {
    if (!isObj(adv) || adv.withdrawn_at || adv.state === 'withdrawn' || !Array.isArray(adv.vulnerabilities)) continue;
    for (const v of adv.vulnerabilities) {
      if (!isObj(v)) continue;
      const patched = str(v.first_patched_version) ?? str(v.patched_versions);
      if (patchFixesTransition(prev, ver, patched)) return true;
    }
  }
  return false;
}

async function hasNpmAdv(name: string, ver: string, prev: string | undefined, pack: Json, prBody: string, deps: FetchDeps, ghToken?: string): Promise<boolean> {
  const ghsa = await fetchJson(`${GH}/advisories?ecosystem=npm&affects=${encodeURIComponent(name)}`, undefined, deps, ghToken);
  if (ghsa.ok && Array.isArray(ghsa.data)) {
    for (const adv of ghsa.data) {
      if (!isObj(adv) || adv.withdrawn_at || !Array.isArray(adv.vulnerabilities)) continue;
      for (const v of adv.vulnerabilities) {
        const patched = isObj(v) && isObj(v.package) && v.package.name === name ? str(v.first_patched_version) : undefined;
        if (patchFixesTransition(prev, ver, patched)) return true;
      }
    }
  }
  const ghRepo = parseGithubRepo(pack);
  if (ghRepo && (await hasRepoAdv(ghRepo, name, prev, ver, '', deps, ghToken))) return true;
  const body = JSON.stringify({ package: { name, ecosystem: 'npm' }, version: prev ?? ver });
  const osv = await fetchJson('https://api.osv.dev/v1/query', { method: 'POST', headers: { 'content-type': 'application/json' }, body }, deps);
  if (osv.ok && isObj(osv.data) && Array.isArray(osv.data.vulns)) {
    for (const v of osv.data.vulns) {
      if (!isObj(v) || v.withdrawn || !Array.isArray(v.affected)) continue;
      for (const a of v.affected) {
        if (!isObj(a) || !Array.isArray(a.ranges)) continue;
        for (const r of a.ranges) {
          if (!isObj(r) || !Array.isArray(r.events)) continue;
          for (const e of r.events) if (isObj(e) && patchFixesTransition(prev, ver, str(e.fixed))) return true;
        }
      }
    }
  }
  return prCitesSecurityFix(prBody, name, ver);
}

async function resolveActionRelease(
  ownerRepo: string,
  sha: string,
  get: (url: string) => Promise<HttpResp>,
): Promise<{ tagName?: string; pubMs?: number; reason?: string }> {
  const matchingTags: string[] = [];
  for (let page = 1; page <= MAX_TAG_PAGES; page += 1) {
    const url = page === 1 ? `${GH}/repos/${ownerRepo}/tags?per_page=100` : `${GH}/repos/${ownerRepo}/tags?per_page=100&page=${page}`;
    const r = await get(url);
    if (!r.ok || !Array.isArray(r.data) || r.data.length === 0) break;
    for (const t of r.data) {
      if (isObj(t) && isObj(t.commit) && t.commit.sha === sha && str(t.name)) matchingTags.push(str(t.name) as string);
    }
    if (matchingTags.length > 0 || r.data.length < 100) break;
  }
  if (matchingTags.length === 0) return { reason: 'untagged commit rejected. Remediation: pin a released tag SHA.' };
  const ordered = [...matchingTags].sort((a, b) => Number(b.includes('.')) - Number(a.includes('.')));
  for (const tagName of ordered) {
    const relR = await get(`${GH}/repos/${ownerRepo}/releases/tags/${encodeURIComponent(tagName)}`);
    const pubMs = relR.ok && isObj(relR.data) ? parseDateMs(str(relR.data.published_at)) : undefined;
    if (pubMs !== undefined) return { tagName, pubMs };
  }
  return { reason: `tag ${ordered[0]} has no published Release. Remediation: pin a published Release tag.` };
}

const CQL_REPO = 'github/codeql-action';
const CQL_DEFAULTS_PATH = 'src/defaults.json';
const CQL_REMEDY =
  'Remediation: pin a github/codeql-action release whose bundle Release exists, or set actions.codeql.bundleVersion to the bare upstream <X.Y.Z>, then rerun pr.yml.';
/** The CodeQL Action release at a commit: its tag and Release date (REQ-BLD-131), its bare bundle version and `max(action, bundle)`. */
type CodeqlEval = { tagName: string; actionMs: number; bundle: string; pubMs: number };
/** `.github/tool-pins.json` `actions.codeql`, or undefined. */
const codeqlPinOf = (pins: Json): Json | undefined => {
  const actions = own(pins, 'actions');
  const q = isObj(actions) ? own(actions, 'codeql') : undefined;
  return isObj(q) ? q : undefined;
};
/** An upstream tag name as printed: the validated `v<X.Y.Z>` as is, anything else in REQ-BLD-270's rejected-value form. */
const printTag = (tag: string): string => (RELEASE_TAG_RE.test(tag) ? tag : rejectedForm(tag));

/**
 * REQ-BLD-270 at one CodeQL Action commit: resolves its tagged Release (REQ-BLD-131), reads `bundleVersion` from `src/defaults.json`,
 * strips one `codeql-bundle-v` and requests only `releases/tags/codeql-bundle-v<X.Y.Z>`. Each failure is reported through `add`
 * (exit 1) and yields undefined; a request that outlasts its retries throws UpstreamApiError (exit 2).
 */
async function evalCodeqlAt(
  sha: string,
  get: (url: string) => Promise<HttpResp>,
  deps: FetchDeps,
  add: (m: string) => void,
  ghToken?: string,
): Promise<CodeqlEval | undefined> {
  const resolved = await resolveActionRelease(CQL_REPO, sha, get);
  if (!resolved.tagName || resolved.pubMs === undefined) {
    add(`${CQL_REPO}@${sha}: ${resolved.reason ?? 'release unresolved'}`);
    return undefined;
  }
  const defUrl = `${RAW}/${CQL_REPO}/${sha}/${CQL_DEFAULTS_PATH}`;
  const def = await fetchSingle(defUrl, deps, ghToken);
  if (!def.found) {
    add(`${CQL_REPO}@${sha}: ${CQL_DEFAULTS_PATH} is absent at this commit (HTTP 404 from ${defUrl}). ${CQL_REMEDY}`);
    return undefined;
  }
  const raw = isObj(def.data) ? own(def.data, 'bundleVersion') : undefined;
  const bare = bareBundleVersion(raw);
  if (bare === undefined) {
    add(
      `${CQL_REPO}@${sha}: ${CQL_DEFAULTS_PATH} bundleVersion ${rejectedForm(raw)} is missing or malformed (expected ${BUNDLE_PREFIX}<X.Y.Z> or <X.Y.Z>). ${CQL_REMEDY}`,
    );
    return undefined;
  }
  const bundleTag = `${BUNDLE_PREFIX}${bare}`;
  const bundleUrl = `${GH}/repos/${CQL_REPO}/releases/tags/${bundleTag}`;
  const bundle = await fetchSingle(bundleUrl, deps, ghToken);
  const bundleMs = bundle.found && isObj(bundle.data) ? parseDateMs(str(own(bundle.data, 'published_at'))) : undefined;
  if (!bundle.found) {
    add(`${CQL_REPO}@${sha}: bundle Release ${bundleTag} is absent (HTTP 404 from ${bundleUrl}). ${CQL_REMEDY}`);
    return undefined;
  }
  if (bundleMs === undefined) {
    add(`${CQL_REPO}@${sha}: bundle Release ${bundleTag} carries no readable published_at (${bundleUrl}). ${CQL_REMEDY}`);
    return undefined;
  }
  return { tagName: resolved.tagName, actionMs: resolved.pubMs, bundle: bare, pubMs: Math.max(resolved.pubMs, bundleMs) };
}

/** Runs the REQ-BLD-233, REQ-BLD-131, REQ-BLD-081, REQ-BLD-274, REQ-BLD-275, REQ-BLD-277 and REQ-SEC-199 dependency and pin gate. */
export async function runDependencyGate(opts: GateOptions, rawDeps?: GateDeps): Promise<GateResult> {
  const deps: FetchDeps = { fetch: rawDeps?.fetch ?? globalThis.fetch, sleep: rawDeps?.sleep ?? ((ms) => new Promise((r) => setTimeout(r, ms))) };
  const [env, prBody, nowMs] = [opts.env ?? process.env, opts.prBody ?? '', (rawDeps?.now ?? (() => new Date()))().getTime()];
  const ghToken = str(env.GH_TOKEN ?? env.GITHUB_TOKEN);
  const violations: string[] = [];
  const warnings: string[] = [];
  const add = (m: string): void => {
    violations.push(m);
  };
  const fail = (m: string): boolean => {
    add(m);
    return true;
  };
  let [checkedNpm, checkedPins] = [0, 0];

  const mergeBase = git(opts.repo, ['merge-base', opts.base, opts.head], env).trim();
  const changed = git(opts.repo, ['diff', '--name-only', mergeBase, opts.head], env).split('\n').filter(Boolean);
  const watch = new Set(['package-lock.json', '.node-version', '.python-version', 'package.json', '.github/tool-pins.json']);
  const relevant = changed.some((f) => watch.has(f) || f.startsWith('.github/workflows/') || f.startsWith('.github/actions/'));
  if (!relevant) return { exitCode: 0, violations, warnings, checkedNpm, checkedPins };

  const basePins = readJsonAt(opts.repo, mergeBase, '.github/tool-pins.json', env) ?? {};
  const headPins = readJsonAt(opts.repo, opts.head, '.github/tool-pins.json', env) ?? {};
  const baseApp: Json = isObj(basePins.approvedPackages) ? basePins.approvedPackages : {};
  const headApp: Json = isObj(headPins.approvedPackages) ? headPins.approvedPackages : {};
  const get = (url: string): Promise<HttpResp> => fetchJson(url, undefined, deps, ghToken);

  // REQ-BLD-277: each advisory list is read once per run, every page of it.
  // The read is cached as it was answered and each caller applies its own HTTP 404 rule, so a list first asked for under
  // `notFound: 'empty'` (the repository a packument names, REQ-BLD-275) still exits 2 for a pin whose own repository it is.
  const advLists = new Map<string, Promise<AdvisoryListRead>>();
  /** The HTTP 404 warning already recorded for each absent list, by URL. */
  const absentNotes = new Map<string, string>();
  const advList = async (url: string, notFound: 'fail' | 'empty' = 'fail'): Promise<unknown[]> => {
    let pending = advLists.get(url);
    if (pending === undefined) {
      pending = fetchAdvisoryList(url, deps, ghToken);
      advLists.set(url, pending);
    }
    const read = await pending;
    if (read.notFound !== undefined) {
      if (notFound === 'fail') {
        // REQ-HRN-071: the run now fails on this endpoint (exit 2), so an earlier warning that no action is needed for it would
        // misstate the outcome; it is withdrawn and the exit 2 line alone reports the endpoint.
        const note = absentNotes.get(read.notFound);
        if (note !== undefined) warnings.splice(warnings.indexOf(note), 1);
        throw new UpstreamApiError(read.notFound, 404, 'advisory list not found (not retried)', listShown(read.notFound, url));
      }
      // REQ-HRN-071: an absent list read as an empty one is reported, once per list, without changing the outcome.
      if (!absentNotes.has(read.notFound)) {
        const note = `advisory list ${listShown(read.notFound, url)} answered HTTP 404 and is read as holding no advisories: the repository a packument names publishes no advisory list the gate can read, so the fast track rests on its other sources (REQ-BLD-275). No action is needed; if that repository does publish advisories, correct the package's repository field upstream and rerun pr.yml.`;
        absentNotes.set(read.notFound, note);
        warnings.push(note);
      }
    }
    return read.items;
  };
  const READER_REMEDY = 'Remediation: the maintainer corrects the advisory range reader in tools/ci/src/dependency-gate.ts, then the author reruns pr.yml.';
  const unreadableLine = (label: string, f: AdvisoryFinding): string =>
    `${label}: advisory ${rejectedForm(f.ghsaId)} has a counted entry whose range or patched version cannot be read: ${rejectedForm(f.raw)} (REQ-BLD-277). ${READER_REMEDY}`;
  /**
   * REQ-BLD-277: fails a changed pin whose new version a counted advisory entry covers, at any age and any rating. `slug` is the
   * pin's own repository, `globals` its reviewed global requests (`ecosystem`, `affects`), `keys` the further names that count.
   */
  const advisoryBlock = async (pin: string, shown: string, version: string, slug: string, globals: Array<[string, string]>, keys: string[]): Promise<void> => {
    const names = [slug, ...globals.map(([, affects]) => affects), ...keys];
    const lines = new Set<string>();
    let counted = 0;
    for (const url of [repoAdvisoriesUrl(slug), ...globals.map(([eco, affects]) => globalAdvisoriesUrl(eco, affects))]) {
      for (const f of advisoryFindings(await advList(url), names, version)) {
        counted += 1;
        lines.add(
          f.kind === 'unreadable'
            ? unreadableLine(`${pin}@${shown}`, f)
            : `${pin}@${shown}: advisory ${rejectedForm(f.ghsaId)} covers this version, which lies in its range ${rejectedForm(f.raw)} (REQ-BLD-277). Remediation: pin a release outside the range, then rerun pr.yml.`,
        );
      }
    }
    if (counted > 0 && parseAdvVer(version) === undefined) {
      add(
        `${pin}@${rejectedForm(version)}: the version cannot be compared with the ranges of ${counted} counted advisory entries (REQ-BLD-277). Remediation: pin a release whose version has one to three numeric parts, or the maintainer corrects the advisory range reader, then rerun pr.yml.`,
      );
      return;
    }
    for (const line of lines) add(line);
  };
  /**
   * REQ-BLD-275's high-severity fast track, once approval, merge-base version, version order, major line and publisher hold:
   * undefined when a non-withdrawn high or critical advisory names a patched version above `baseVer` and at or below `ver` and no
   * such advisory in the reviewed global list covers `ver`; otherwise the condition that failed (`reported` when an unreadable
   * entry was reported under REQ-BLD-277 instead).
   */
  const highSeverityFix = async (name: string, baseVer: string, ver: string, pack: Json): Promise<{ why?: string; reported?: boolean }> => {
    const isHigh = (rating: unknown): boolean => HIGH_RATINGS.includes(ratingOf(rating));
    const lower = name.toLowerCase();
    const inWindow = (patched: unknown): boolean =>
      typeof patched === 'string' && patched.split(',').some((p) => patchFixesTransition(baseVer, ver, p.trim() || undefined));
    const listFixes = (list: unknown[]): boolean =>
      list.some(
        (adv) =>
          advisoryLive(adv) &&
          isHigh(adv.severity) &&
          Array.isArray(adv.vulnerabilities) &&
          adv.vulnerabilities.some(
            (v) =>
              isObj(v) &&
              isObj(v.package) &&
              typeof v.package.name === 'string' &&
              v.package.name.toLowerCase() === lower &&
              (inWindow(v.first_patched_version) || inWindow(v.patched_versions)),
          ),
      );
    const global = await advList(globalAdvisoriesUrl('npm', name));
    let fixed = listFixes(global);
    const ghRepo = parseGithubRepo(pack);
    if (!fixed && ghRepo) fixed = listFixes(await advList(repoAdvisoriesUrl(ghRepo), 'empty'));
    if (!fixed) {
      const body = JSON.stringify({ package: { name, ecosystem: 'npm' }, version: baseVer });
      const osv = await fetchJson('https://api.osv.dev/v1/query', { method: 'POST', headers: { 'content-type': 'application/json' }, body }, deps);
      const vulns = osv.ok && isObj(osv.data) && Array.isArray(osv.data.vulns) ? osv.data.vulns : [];
      fixed = vulns.some(
        (v) =>
          isObj(v) &&
          !v.withdrawn &&
          isObj(v.database_specific) &&
          isHigh(v.database_specific.severity) &&
          Array.isArray(v.affected) &&
          v.affected.some(
            (a) =>
              isObj(a) &&
              (!isObj(a.package) || (typeof a.package.name === 'string' && a.package.name.toLowerCase() === lower)) &&
              Array.isArray(a.ranges) &&
              a.ranges.some((r) => isObj(r) && Array.isArray(r.events) && r.events.some((e) => isObj(e) && inWindow(e.fixed))),
          ),
      );
    }
    if (!fixed) return { why: `no non-withdrawn high or critical advisory names a patched version above ${baseVer} and at or below ${ver}` };
    const found = advisoryFindings(global, [name], ver, HIGH_RATINGS);
    const unread = found.filter((f) => f.kind === 'unreadable');
    for (const f of unread) add(unreadableLine(`${name}@${ver}`, f));
    if (unread.length > 0) return { reported: true };
    if (found.length === 0) return {};
    const ids = found.map((f) => `${rejectedForm(f.ghsaId)} (${f.severity}, range ${rejectedForm(f.raw)})`).join(', ');
    return { why: `a high or critical advisory still covers ${ver}: ${ids}` };
  };

  try {
    if (changed.includes('package-lock.json')) {
      const baseLock = parseLockPackages(readJsonAt(opts.repo, mergeBase, 'package-lock.json', env));
      const headLock = parseLockPackages(readJsonAt(opts.repo, opts.head, 'package-lock.json', env));
      const headPkg = readJsonAt(opts.repo, opts.head, 'package.json', env);
      for (const f of ['dependencies', 'devDependencies', 'optionalDependencies', 'overrides'] as const) {
        if (headPkg && isObj(headPkg[f])) for (const d of Object.keys(headPkg[f] as Json)) headLock.directs.add(d);
      }
      for (const [lockPath, entry] of headLock.entries) {
        const prevEntry = baseLock.entries.get(lockPath);
        if (prevEntry && prevEntry.version === entry.version) continue;
        checkedNpm += 1;
        const { name, version: ver } = entry;
        const prev = prevEntry?.version ?? baseLock.byName.get(name)?.[0];
        const approval = approvalOf(headApp, name);
        const [isDirect, recPath, scopedVers] = [headLock.directs.has(name), approval?.record, approval?.versions];
        if (!ver || !EXACT_VER.test(ver)) {
          add(`${name}@${String(ver)} (${lockPath}): missing or non-exact lockfile version. Remediation: pin exact SemVer.`);
          continue;
        }
        const packUrl = `${NPM}/${encodeURIComponent(name)}`;
        const packR = await get(packUrl);
        if ((!packR.ok || !isObj(packR.data)) && fail(`${name}@${ver}: unknown npm package (${packUrl}, HTTP ${packR.status}).`)) continue;
        const packData = packR.data as Json;
        const pubMs = parseDateMs(isObj(packData.time) ? str(own(packData.time, ver)) : undefined);
        if (pubMs === undefined && fail(`${name}@${ver}: npm packument missing time[${ver}].`)) continue;
        if (isDirect) {
          if (!recPath && fail(`${name}@${ver}: missing from .github/tool-pins.json approvedPackages. Remediation: add /tool-eval + approvedPackages.`))
            continue;
          checkPlatforms(opts.repo, opts.head, env, `${name}@${ver}`, recPath, add);
        } else if (recPath) checkPlatforms(opts.repo, opts.head, env, `${name}@${ver}`, recPath, add);

        const elig = (pubMs as number) + AGE_MS;
        if (nowMs >= elig) continue;
        const rem = `wait until ${iso(elig)}, run \`npm install ${name}@${ver} --min-release-age-exclude=${name}\`, override transitive, add /tool-eval + approvedPackages, or open RFI`;
        if (scopedVers) {
          // REQ-BLD-275 (D65ce-018, D2f16-014): a version-scoped entry approves the versions it lists and, beyond them, only a
          // version the high-severity fast track admits. The merge-base version is the one at this lockfile path.
          if (scopedVers.includes(ver)) continue;
          const baseVer = prevEntry?.version;
          const metaOf = (v: string): Json | undefined => {
            const meta = isObj(packData.versions) ? own(packData.versions, v) : undefined;
            return isObj(meta) ? meta : undefined;
          };
          const order = baseVer !== undefined ? compareSemver(ver, baseVer) : undefined;
          let why: string | undefined;
          if (!Object.hasOwn(baseApp, name)) why = 'the package has no approvedPackages entry at the merge base';
          else if (baseVer === undefined) why = `no merge-base version at ${lockPath}`;
          else if (order === undefined) why = `version order unreadable (${baseVer} -> ${ver})`;
          else if (order <= 0) why = `downgrade (${baseVer} -> ${ver})`;
          else if (parseSemver(ver)?.[0] !== parseSemver(baseVer)?.[0]) why = `major bump (${baseVer} -> ${ver})`;
          else if (!publisherVerified(metaOf(baseVer), metaOf(ver))) why = 'publisher unverified';
          else {
            const fast = await highSeverityFix(name, baseVer, ver, packData);
            if (fast.reported) continue;
            why = fast.why;
          }
          if (why !== undefined)
            add(
              `${name}@${ver}: published ${iso(pubMs as number)}, eligible ${iso(elig)}; version-scoped approvedPackages entry approves only ${scopedVers.join(', ') || 'no versions'} and the high-severity fast track does not admit ${ver}: ${why} (REQ-BLD-275, D65ce-018, D2f16-014). Remediation: wait until ${iso(elig)}, pin a listed version, pin a release that no high or critical advisory covers, or obtain a merge-base commander decision ID, then rerun pr.yml.`,
            );
          continue;
        }
        if (!isDirect && !recPath) {
          add(
            `${name}@${ver}: published ${iso(pubMs as number)}, eligible ${iso(elig)}; unapproved <30d transitive rejected in v0.0 (D717a-014). Remediation: ${rem}.`,
          );
          continue;
        }
        const alreadyApp = recPath !== undefined && Object.hasOwn(baseApp, name);
        const cmpPrev = prev !== undefined ? compareSemver(ver, prev) : undefined;
        const sameMaj = prev === undefined || (parseSemver(ver)?.[0] === parseSemver(prev)?.[0] && cmpPrev !== undefined && cmpPrev > 0);
        const vers = isObj(packData.versions) ? packData.versions : {};
        const prevMeta =
          prev !== undefined
            ? isObj(own(vers, prev))
              ? (own(vers, prev) as Json)
              : undefined
            : alreadyApp
              ? findSameMajorBaselineMeta(packData, ver, nowMs)
              : undefined;
        const curMeta = isObj(own(vers, ver)) ? (own(vers, ver) as Json) : undefined;
        const pubOk = publisherVerified(prevMeta, curMeta);
        const advOk = alreadyApp && sameMaj && pubOk ? await hasNpmAdv(name, ver, prev, packData, prBody, deps, ghToken) : false;
        if (!alreadyApp || !sameMaj || !pubOk || !advOk) {
          const why = !alreadyApp
            ? 'not already in approvedPackages'
            : !sameMaj
              ? `major bump (${prev} -> ${ver})`
              : !pubOk
                ? 'publisher unverified'
                : 'no non-withdrawn advisory';
          add(`${name}@${ver}: published ${iso(pubMs as number)}, eligible ${iso(elig)}; failed criterion: ${why}. Remediation: ${rem}.`);
        }
      }
    }

    const checkPin = async (
      pin: string,
      ver: string,
      prev: string | undefined,
      pubMs: number | undefined,
      secFn: () => Promise<boolean>,
      same: (a: string, b: string) => boolean,
    ): Promise<void> => {
      if (pubMs === undefined) {
        add(`${pin}@${ver}: publication timestamp missing. Remediation: pin eligible release or update tool-pins.json.`);
        return;
      }
      const elig = pubMs + AGE_MS;
      if (nowMs >= elig || (prev !== undefined && same(prev, ver) && (await secFn()))) return;
      add(
        `${pin}@${ver}: published ${iso(pubMs)}, eligible ${iso(elig)}; fails 30-day age rule. Remediation: pin eligible release, cite advisory, or update tool-pins.json.`,
      );
    };
    const sameMaj = (a: string, b: string): boolean => {
      const [pa, pb] = [parseSemver(a), parseSemver(b)];
      return pa !== undefined && pb !== undefined && pa[0] === pb[0];
    };

    const [baseNode, headNode] = [gitShow(opts.repo, mergeBase, '.node-version', env)?.trim(), gitShow(opts.repo, opts.head, '.node-version', env)?.trim()];
    const [baseFl, headFl] = [isObj(basePins.node) ? str(basePins.node.floor) : undefined, isObj(headPins.node) ? str(headPins.node.floor) : undefined];
    const nodeCh = [
      ...(headNode && headNode !== baseNode ? [{ label: 'node', prev: baseNode, next: headNode }] : []),
      ...(headFl && headFl !== baseFl && headFl !== headNode ? [{ label: 'node.floor', prev: baseFl, next: headFl }] : []),
    ];
    for (const ch of nodeCh) {
      checkedPins += 1;
      checkPlatforms(opts.repo, opts.head, env, `${ch.label}@${ch.next}`, isObj(headPins.node) ? str(headPins.node.record) : undefined, add);
      if (!SAFE_SEG.test(ch.next) && fail(`${ch.label}@${ch.next}: invalid version format.`)) continue;
      const idxR = await get('https://nodejs.org/dist/index.json');
      const relR = await get(`${GH}/repos/nodejs/node/releases/tags/v${encodeURIComponent(ch.next)}`);
      const idxE = idxR.ok && Array.isArray(idxR.data) ? idxR.data.find((e) => isObj(e) && e.version === `v${ch.next}`) : undefined;
      const [iMs, rMs] = [
        isObj(idxE) ? parseDateMs(str(idxE.date)) : undefined,
        relR.ok && isObj(relR.data) ? parseDateMs(str(relR.data.published_at)) : undefined,
      ];
      const pubMs = iMs !== undefined && rMs !== undefined ? Math.max(iMs, rMs) : undefined;
      await checkPin(
        ch.label,
        ch.next,
        ch.prev,
        pubMs,
        async () => (isObj(idxE) && idxE.security === true) || hasRepoAdv('nodejs/node', 'node', ch.prev, ch.next, prBody, deps, ghToken),
        sameMaj,
      );
      await advisoryBlock(ch.label, ch.next, ch.next, 'nodejs/node', [], ['node']);
    }

    const [basePy, headPy] = [gitShow(opts.repo, mergeBase, '.python-version', env)?.trim(), gitShow(opts.repo, opts.head, '.python-version', env)?.trim()];
    if (headPy && headPy !== basePy) {
      checkedPins += 1;
      checkPlatforms(opts.repo, opts.head, env, `python@${headPy}`, isObj(headPins.python) ? str(headPins.python.record) : undefined, add);
      if (SAFE_SEG.test(headPy)) {
        const refR = await get(`${GH}/repos/python/cpython/git/ref/tags/v${encodeURIComponent(headPy)}`);
        let tagMs: number | undefined;
        if (refR.ok && isObj(refR.data) && isObj(refR.data.object) && str(refR.data.object.url)) {
          const objR = await get(str(refR.data.object.url) as string);
          if (objR.ok && isObj(objR.data)) {
            const dt = isObj(objR.data.tagger) ? str(objR.data.tagger.date) : isObj(objR.data.committer) ? str(objR.data.committer.date) : undefined;
            tagMs = parseDateMs(dt);
          }
        }
        const pyR = await get(`https://www.python.org/api/v2/downloads/release/?name=Python+${encodeURIComponent(headPy)}`);
        const pyE = pyR.ok && Array.isArray(pyR.data) ? pyR.data.find((e) => isObj(e) && e.name === `Python ${headPy}`) : undefined;
        const pyMs = isObj(pyE) ? parseDateMs(str(pyE.release_date)) : undefined;
        const pubMs = tagMs !== undefined && pyMs !== undefined ? Math.max(tagMs, pyMs) : undefined;
        const sameMin = (a: string, b: string): boolean => parseSemver(a)?.[0] === parseSemver(b)?.[0] && parseSemver(a)?.[1] === parseSemver(b)?.[1];
        await checkPin('python', headPy, basePy, pubMs, async () => prCitesSecurityFix(prBody, 'python', headPy), sameMin);
        await advisoryBlock('python', headPy, headPy, 'python/cpython', [], ['python']);
      } else add(`python@${headPy}: invalid version format.`);
    }

    const pmOf = (d: Json | undefined): string | undefined =>
      str(d?.packageManager)?.startsWith('npm@') ? str(d?.packageManager)?.slice(4).split('+')[0] : undefined;
    const [baseNpm, headNpm] = [pmOf(readJsonAt(opts.repo, mergeBase, 'package.json', env)), pmOf(readJsonAt(opts.repo, opts.head, 'package.json', env))];
    if (headNpm && headNpm !== baseNpm) {
      checkedPins += 1;
      checkPlatforms(opts.repo, opts.head, env, `npm@${headNpm}`, isObj(headPins.npm) ? str(headPins.npm.record) : undefined, add);
      const npmR = await get(`${NPM}/npm`);
      const pubMs = npmR.ok && isObj(npmR.data) && isObj(npmR.data.time) ? parseDateMs(str(own(npmR.data.time, headNpm))) : undefined;
      const npmSec = async (): Promise<boolean> => (npmR.ok && isObj(npmR.data) ? hasNpmAdv('npm', headNpm, baseNpm, npmR.data, prBody, deps, ghToken) : false);
      await checkPin('npm', headNpm, baseNpm, pubMs, npmSec, sameMaj);
      await advisoryBlock('npm', headNpm, headNpm, 'npm/cli', [['npm', 'npm']], []);
    }

    const [baseTools, headTools] = [isObj(basePins.tools) ? basePins.tools : {}, isObj(headPins.tools) ? headPins.tools : {}];
    for (const [name, entry] of Object.entries(headTools)) {
      if (!isObj(entry)) continue;
      const baseEntry = own(baseTools, name);
      const [ver, prev] = [str(entry.version), isObj(baseEntry) ? str(baseEntry.version) : undefined];
      if (!ver || ver === prev) continue;
      checkedPins += 1;
      checkPlatforms(opts.repo, opts.head, env, `${name}@${ver}`, str(entry.record), add);
      const slug = str(entry.repo);
      if ((!slug || !REPO_SLUG.test(slug) || !SAFE_SEG.test(ver)) && fail(`${name}@${ver}: invalid tools.${name}.repo or version.`)) continue;
      const rel = await get(`${GH}/repos/${slug}/releases/tags/v${encodeURIComponent(ver)}`);
      const pubMs = rel.ok && isObj(rel.data) ? parseDateMs(str(rel.data.published_at)) : undefined;
      await checkPin(name, ver, prev, pubMs, async () => hasRepoAdv(slug as string, name, prev, ver, prBody, deps, ghToken), sameMaj);
      // The Go module path of a tools pin: github.com/<owner>/<repo>, with and without /v<major> of the new version.
      const [modPath, major] = [`github.com/${slug}`, parseAdvVer(ver)?.nums[0]];
      const goGlobals: Array<[string, string]> = [
        ['go', modPath],
        ...(major !== undefined ? ([['go', `${modPath}/v${major}`]] as Array<[string, string]>) : []),
      ];
      await advisoryBlock(name, ver, ver, slug as string, goGlobals, [name]);
    }

    // REQ-BLD-270: the CodeQL Action's Release (REQ-BLD-131), its src/defaults.json bundleVersion and its bundle Release, read once
    // per commit SHA for both the workflow-reference age check and the actions.codeql comparison.
    const cqlEvals = new Map<string, Promise<CodeqlEval | undefined>>();
    const evalCodeql = (sha: string): Promise<CodeqlEval | undefined> => {
      let pending = cqlEvals.get(sha);
      if (pending === undefined) {
        pending = evalCodeqlAt(sha, get, deps, add, ghToken);
        cqlEvals.set(sha, pending);
      }
      return pending;
    };

    const baseUseList = extractWorkflowUses(opts.repo, mergeBase, env);
    const baseUses = new Set(baseUseList.map((u) => `${u.ownerRepo}@${u.sha}|${u.withVersion ?? ''}`));
    const baseShaByRepo = new Map<string, string>();
    for (const b of baseUseList) if (!baseShaByRepo.has(b.ownerRepo)) baseShaByRepo.set(b.ownerRepo, b.sha);
    const headUseList = extractWorkflowUses(opts.repo, opts.head, env, add);
    const seen = new Set<string>();
    for (const u of headUseList) {
      const key = `${u.ownerRepo}@${u.sha}|${u.withVersion ?? ''}`;
      if (baseUses.has(key) || seen.has(key)) continue;
      seen.add(key);
      checkedPins += 1;
      const rec = approvalOf(headApp, u.ownerRepo)?.record;
      if (!rec && fail(`${u.ownerRepo}@${u.sha}: Action missing from .github/tool-pins.json approvedPackages. Remediation: add /tool-eval + tool-pins.json.`))
        continue;
      checkPlatforms(opts.repo, opts.head, env, `${u.ownerRepo}@${u.sha}`, rec, add);
      if ((!REPO_SLUG.test(u.ownerRepo) || !SHA40.test(u.sha)) && fail(`${u.ownerRepo}@${u.sha}: invalid Action repo or non-40-char SHA.`)) continue;
      let resolved: { tagName?: string; pubMs?: number; reason?: string };
      let [pubMs, extra]: [number, string] = [0, ''];
      if (u.ownerRepo === CQL_REPO) {
        // evalCodeqlAt reports its own findings, the untagged-commit rejection of REQ-BLD-131 included.
        const ev = await evalCodeql(u.sha);
        if (ev === undefined) continue;
        resolved = { tagName: ev.tagName, pubMs: ev.actionMs };
        [pubMs, extra] = [ev.pubMs, `${printTag(ev.tagName)} (bundle ${ev.bundle})`];
      } else {
        resolved = await resolveActionRelease(u.ownerRepo, u.sha, get);
        if (!resolved.tagName || resolved.pubMs === undefined) {
          add(`${u.ownerRepo}@${u.sha}: ${resolved.reason ?? 'release unresolved'}`);
          continue;
        }
        [pubMs, extra] = [resolved.pubMs, resolved.tagName];
      }
      // REQ-BLD-277: an Action's version is its release tag's; a reference whose SHA the merge base already holds is no pin change.
      const tag = resolved.tagName as string;
      if (!baseUseList.some((b) => b.ownerRepo === u.ownerRepo && b.sha === u.sha))
        await advisoryBlock(u.ownerRepo, printTag(tag), tag, u.ownerRepo, [['actions', u.ownerRepo]], []);
      if (u.ownerRepo === 'zizmorcore/zizmor-action') {
        const zizCfg = isObj(headPins.actions) && isObj(headPins.actions.zizmor) ? (headPins.actions.zizmor as Json) : undefined;
        const cliVer = u.withVersion ?? str(zizCfg?.version);
        if ((!cliVer || !SAFE_SEG.test(cliVer)) && fail(`${u.ownerRepo}@${u.sha}: missing or invalid zizmor with.version.`)) continue;
        // REQ-BLD-277: the zizmor CLI counts under zizmorcore/zizmor and zizmor, when its version differs from the merge base's.
        const baseZiz = isObj(basePins.actions) && isObj(basePins.actions.zizmor) ? str((basePins.actions.zizmor as Json).version) : undefined;
        const baseCli = baseUseList.filter((b) => b.ownerRepo === u.ownerRepo).map((b) => b.withVersion ?? baseZiz);
        if (!baseCli.includes(cliVer)) await advisoryBlock('zizmor', cliVer as string, cliVer as string, 'zizmorcore/zizmor', [['pip', 'zizmor']], []);
        const locksR = await get(`${GH}/repos/zizmorcore/zizmor-action/contents/support/locks?ref=${u.sha}`);
        const names = locksR.ok && Array.isArray(locksR.data) ? locksR.data.map((e) => (isObj(e) ? (str(e.name) ?? '') : '')) : [];
        const lockOk = names.some((n) => n === `zizmor-${cliVer}.txt` || n === `zizmor-${cliVer}.lock`);
        if (!lockOk && fail(`${u.ownerRepo}@${u.sha}: zizmor ${cliVer} incompatible with support/locks.`)) continue;
        const pypi = await get(`https://pypi.org/pypi/zizmor/${encodeURIComponent(cliVer as string)}/json`);
        let pypiMs: number | undefined;
        for (const it of pypi.ok && isObj(pypi.data) && Array.isArray(pypi.data.urls) ? pypi.data.urls : []) {
          const ms = isObj(it) ? parseDateMs(str(it.upload_time_iso_8601)) : undefined;
          if (ms !== undefined && (pypiMs === undefined || ms > pypiMs)) pypiMs = ms;
        }
        if (pypiMs === undefined && fail(`zizmor@${cliVer}: PyPI upload timestamp missing.`)) continue;
        pubMs = Math.max(pubMs, pypiMs as number);
        extra = `${resolved.tagName} / zizmor ${cliVer}`;
      }
      const prevSha = baseShaByRepo.get(u.ownerRepo);
      const prevTag =
        nowMs < pubMs + AGE_MS && prevSha && Object.hasOwn(baseApp, u.ownerRepo)
          ? prevSha === u.sha
            ? resolved.tagName
            : (await resolveActionRelease(u.ownerRepo, prevSha, get)).tagName
          : undefined;
      await checkPin(
        u.ownerRepo,
        extra,
        prevTag,
        pubMs,
        async () => hasRepoAdv(u.ownerRepo, u.ownerRepo, prevTag, resolved.tagName as string, prBody, deps, ghToken),
        (a, b) => tagMajor(a) !== undefined && tagMajor(a) === tagMajor(b),
      );
    }

    // REQ-BLD-270: when any actions.codeql field or any github/codeql-action workflow reference differs from the merge base, the
    // head's stored bundleVersion must equal the bare upstream <X.Y.Z> at the head's actions.codeql.sha.
    const [baseCql, headCql] = [codeqlPinOf(basePins), codeqlPinOf(headPins)];
    const cqlRefs = (list: ActionStepRef[]): string =>
      list
        .filter((u) => u.ownerRepo === CQL_REPO)
        .map((u) => `${u.file}@${u.sha}`)
        .sort()
        .join('\n');
    const pinFieldsDiffer = [...new Set([...Object.keys(baseCql ?? {}), ...Object.keys(headCql ?? {})])].some(
      (k) => JSON.stringify(own(baseCql, k)) !== JSON.stringify(own(headCql, k)),
    );
    if (pinFieldsDiffer || (baseCql === undefined) !== (headCql === undefined) || cqlRefs(baseUseList) !== cqlRefs(headUseList)) {
      checkedPins += 1;
      const headSha = own(headCql, 'sha');
      const stored = own(headCql, 'bundleVersion');
      if (typeof headSha !== 'string' || !SHA40.test(headSha)) {
        add(
          `actions.codeql.sha ${rejectedForm(headSha)} in .github/tool-pins.json is not a 40-hex commit SHA, so actions.codeql.bundleVersion cannot be compared. Remediation: pin the commit of a github/codeql-action release and store its bare bundleVersion, then rerun pr.yml.`,
        );
      } else {
        const ev = await evalCodeql(headSha);
        if (ev !== undefined && stored !== ev.bundle)
          add(
            `${CQL_REPO}@${headSha}: actions.codeql.bundleVersion ${rejectedForm(stored)} in .github/tool-pins.json differs from the upstream src/defaults.json bundleVersion ${ev.bundle} (bare <X.Y.Z>). Remediation: set actions.codeql.bundleVersion to the bare ${ev.bundle}, or pin an Action release whose bundle Release exists, then rerun pr.yml.`,
          );
      }
    }
  } catch (e) {
    if (e instanceof UpstreamApiError) return { exitCode: 2, violations: [...violations, e.message], warnings, checkedNpm, checkedPins };
    throw e;
  }
  return { exitCode: violations.length === 0 ? 0 : 1, violations, warnings, checkedNpm, checkedPins };
}

export async function main(argv: string[], cwd = process.cwd(), env: NodeJS.ProcessEnv = process.env, deps?: GateDeps): Promise<number> {
  const [out, err] = [deps?.stdout ?? ((t: string) => process.stdout.write(t)), deps?.stderr ?? ((t: string) => process.stderr.write(t))];
  const done = (fn: (s: string) => void, msg: string, code: number): number => {
    fn(msg);
    return code;
  };
  let values: Record<string, string | boolean | undefined>;
  try {
    values = parseArgs({
      args: argv,
      strict: true,
      allowPositionals: false,
      options: {
        base: { type: 'string' },
        head: { type: 'string' },
        repo: { type: 'string' },
        ...BODY_FILE_OPTIONS,
        'event-file': { type: 'string' },
        help: { type: 'boolean', short: 'h' },
      },
    }).values;
  } catch (e) {
    return done(err, `dependency-gate: ${(e as Error).message}\n${USAGE}`, 2);
  }
  if (values.help === true) return done(out, USAGE, 0);
  const base = str(values.base);
  if (!base) return done(err, `dependency-gate: missing required --base <ref>\n${USAGE}`, 2);
  let bodyFile: string | undefined;
  try {
    bodyFile = str(bodyFileFromArgs(values));
  } catch (e) {
    return done(err, `dependency-gate: ${(e as Error).message}\n${USAGE}`, 2);
  }
  let prBody = '';
  if (bodyFile) prBody = fs.readFileSync(path.resolve(cwd, bodyFile), 'utf8');
  else if (str(values['event-file']) && fs.existsSync(path.resolve(cwd, str(values['event-file']) ?? ''))) {
    const ev = JSON.parse(fs.readFileSync(path.resolve(cwd, str(values['event-file']) ?? ''), 'utf8')) as { pull_request?: { body?: unknown } };
    prBody = typeof ev.pull_request?.body === 'string' ? ev.pull_request.body : '';
  }
  const res = await runDependencyGate({ repo: path.resolve(cwd, str(values.repo) ?? '.'), base, head: str(values.head) ?? 'HEAD', prBody, env }, deps);
  for (const w of res.warnings) err(`dependency-gate: warning: ${w}\n`);
  if (res.exitCode === 0) out(`dependency-gate: OK (npm: ${res.checkedNpm}, pins: ${res.checkedPins})\n`);
  else for (const v of res.violations) err(`dependency-gate: ${v}\n`);
  return res.exitCode;
}

if (import.meta.main) {
  main(process.argv.slice(2)).then(
    (c) => {
      process.exitCode = c;
    },
    (e: unknown) => {
      process.stderr.write(`dependency-gate: internal error: ${e instanceof Error ? e.message : String(e)}\n`);
      process.exitCode = 2;
    },
  );
}
