// Offline unit tests for the advisory rules of `npm run ci:dependency-gate`: RFC-0008 REQ-BLD-274, REQ-BLD-275 and REQ-BLD-277
// (test plan TC-0008-114, TC-0008-115 and TC-0008-117; D2f16-012, D2f16-014, D2f16-043, D40ff-008), with REQ-BLD-277's seeded
// property test (REQ-BLD-236). They sit beside dependency-gate.test.ts in a file of their own so that each file stays inside the
// 60-second limit (#459).
//
// advisories.recorded.json (P15) holds unauthenticated recordings of the public GitHub advisory lists these rows read and of one OSV
// query, scrubbed to identifiers, ratings, states, dates and vulnerabilities[] entries; its provenance block gives each curl command,
// the recording time and how to re-record. Every other response, and each advisory a test builds itself, is synthetic and says so.
// No test sends a network request: the injected fetch answers every URL.

import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { test } from 'node:test';
import { assertPropSeedContract, createPrng, resolvePropSeed, seedHint } from '../../repo-check/test/prop-seed.ts';
import * as gate from '../src/dependency-gate.ts';

const NOW = new Date('2026-12-13T12:00:00Z');
// A release published OLD is far past 30 days, D40 is 40 days before NOW and D10 is 10 days before NOW (eligible 2027-01-02T12:00:00Z).
const [OLD, D40, D10] = ['2026-10-01T00:00:00Z', '2026-11-03T12:00:00Z', '2026-12-03T12:00:00Z'];
const [PUB_10, ELIG_10] = [/2026-12-03T12:00:00(?:\.000)?Z/, /2027-01-02T12:00:00(?:\.000)?Z/];
const [GH, RAW, NPM, OSV] = ['https://api.github.com', 'https://raw.githubusercontent.com', 'https://registry.npmjs.org', 'https://api.osv.dev/v1/query'];
const [SHA_OLD, SHA_NEW, ZIZ_OLD] = ['1'.repeat(40), '2'.repeat(40), '45d7276c9ca790aabd705e31ca99c6185c3e76dd'];
const CLEAN_ENV = Object.fromEntries(Object.entries(process.env).filter(([k]) => !/^GIT_/i.test(k)));
const REC = (n: string): string => `docs/engineering/tool-evaluations/${n}.md`;
const PLAT_REC = '# Record\n\n## Platforms\n\nTested on macOS, Windows, and Linux.\n';

type Files = Record<string, string>;
type RepoCtx = { repo: string; base: string; head: string };
type PinsDoc = {
  schemaVersion: number;
  node: Record<string, unknown>;
  python: Record<string, unknown>;
  npm: Record<string, unknown>;
  actions: Record<string, Record<string, unknown>>;
  tools: Record<string, Record<string, unknown>>;
  approvedPackages: Record<string, unknown>;
};

// ---- The CodeQL Action releases these tests pin. The commit SHAs of v4.39.3 and v4.39.7 and the v4.39.3 bundle (2.27.4, Release
// dated 2026-11-02T16:13:49Z) are upstream's; every other SHA, bundle version and Release date is synthetic.
type CqlRel = { tag: string; sha: string; bundle: string; published: string };
const cqlRel = (tag: string, sha: string, bundle: string, published = D40): CqlRel => ({ tag, sha, bundle, published });
const CQL = {
  v500: cqlRel('v5.0.0', 'a5'.repeat(20), '2.28.0'),
  v4398: cqlRel('v4.39.8', 'a4'.repeat(20), '2.27.8'),
  v4397: cqlRel('v4.39.7', '536ab0cf61cdc964bbc218ac93b5274e7c297b2c', '2.27.7'),
  v4395: cqlRel('v4.39.5', 'a3'.repeat(20), '2.27.5'),
  v4393: cqlRel('v4.39.3', '33d7b85da1a04171e211befe2c739303b9a4c066', '2.27.4', '2026-10-30T00:00:00Z'),
  v3281: cqlRel('v3.28.1', 'a2'.repeat(20), '2.20.1'),
  v300: cqlRel('v3.0.0', 'a1'.repeat(20), '2.15.0'),
  v2270: cqlRel('v2.27.0', 'a0'.repeat(20), '2.14.0'),
};
const CQL_REL = `${GH}/repos/github/codeql-action/releases/tags/`;

const pinsDoc = (): PinsDoc => ({
  schemaVersion: 1,
  node: { current: '26.15.0', floor: '24.24.0', record: REC('node'), releases: {} },
  python: { version: '3.15.3', approvedLine: '3.15', record: REC('python') },
  npm: { version: '12.2.2', approvedLine: 12, record: REC('npm-sbom') },
  actions: {
    zizmor: { repo: 'zizmorcore/zizmor-action', sha: ZIZ_OLD, tag: 'v0.8.1', version: '1.32.0', record: REC('zizmor') },
    codeql: { repo: 'github/codeql-action', sha: CQL.v4393.sha, tag: 'v4.39.3', version: '4.39.3', bundleVersion: '2.27.4', record: REC('codeql-action') },
  },
  tools: {
    gh: { repo: 'cli/cli', version: '2.106.0', record: REC('gh'), platforms: {} },
    actionlint: { repo: 'rhysd/actionlint', version: '1.7.12', record: REC('actionlint'), platforms: {} },
  },
  approvedPackages: {
    yaml: REC('yaml'),
    'actions/checkout': REC('github-actions'),
    'zizmorcore/zizmor-action': REC('zizmor'),
    'github/codeql-action': REC('codeql-action'),
  },
});
/** `.github/tool-pins.json` as the merge base holds it, after `edit`. */
const pins = (edit: (p: PinsDoc) => void = () => {}): string => {
  const p = pinsDoc();
  edit(p);
  return JSON.stringify(p);
};
const ciYml = (o: { checkout?: string; zizmorCli?: string; codeql?: string } = {}): string =>
  `name: ci\non: push\njobs:\n  lint:\n    steps:\n      - uses: actions/checkout@${o.checkout ?? SHA_OLD}\n      - name: zizmor\n        uses: zizmorcore/zizmor-action@${ZIZ_OLD}\n        with:\n          version: ${o.zizmorCli ?? '1.32.0'}\n      - uses: github/codeql-action/init@${o.codeql ?? CQL.v4393.sha}\n`;
/** `package-lock.json` holding yaml (direct), helper-dep and `pkgs`, keyed by the path under node_modules. */
const lock = (pkgs: Record<string, string> = {}): string =>
  JSON.stringify({
    lockfileVersion: 3,
    packages: {
      '': { devDependencies: { yaml: '2.9.0' } },
      ...Object.fromEntries(Object.entries({ yaml: '2.9.0', 'helper-dep': '1.0.0', ...pkgs }).map(([k, v]) => [`node_modules/${k}`, { version: v }])),
    },
  });
// A synthetic docs/decisions.md in the log's table shape: the commander decision the version-scoped entries cite as their reason.
const DECISIONS = [
  '# Decisions',
  '',
  '| ID | Decision | Date | By | Source | rationale | superseded_by |',
  '| --- | --- | --- | --- | --- | --- | --- |',
  '| D2f16-014 | Synthetic row for this fixture: a fix for a high or critical advisory is fast-tracked | 2026-12-30 | commander | test fixture | Synthetic rationale. | |',
  '',
].join('\n');
const packageJson = (npm = '12.2.2'): string => JSON.stringify({ name: '@viewsesh/repo', packageManager: `npm@${npm}`, devDependencies: { yaml: '2.9.0' } });

function baseFiles(): Files {
  const records = ['yaml', 'node', 'python', 'npm-sbom', 'gh', 'actionlint', 'zizmor', 'codeql-action', 'github-actions', 'ws', 'xmldom'];
  return {
    '.node-version': '26.15.0\n',
    '.python-version': '3.15.3\n',
    'package.json': packageJson(),
    'package-lock.json': lock(),
    '.github/tool-pins.json': pins(),
    '.github/workflows/ci.yml': ciYml(),
    'docs/decisions.md': DECISIONS,
    ...Object.fromEntries(records.map((n) => [REC(n), PLAT_REC])),
  };
}

function git(dir: string, args: string[]): string {
  const r = spawnSync('git', ['-C', dir, '-c', 'core.autocrlf=false', ...args], { env: CLEAN_ENV, encoding: 'utf8' });
  if (r.status !== 0) throw new Error(`git ${args.join(' ')}: ${r.stderr}`);
  return r.stdout.trim();
}
/** A generated repository: the merge base holds baseFiles() and `base`, the pull request head adds `head`. */
function makeRepo(t: test.TestContext, base: Files, head: Files): RepoCtx {
  const repo = fs.mkdtempSync(path.join(os.tmpdir(), 'viewsesh-dep-gate-adv-'));
  t.after(() => fs.rmSync(repo, { recursive: true, force: true, maxRetries: 5 }));
  const commit = (files: Files, message: string): string => {
    for (const [rel, body] of Object.entries(files)) {
      const abs = path.join(repo, ...rel.split('/'));
      fs.mkdirSync(path.dirname(abs), { recursive: true });
      fs.writeFileSync(abs, body, 'utf8');
    }
    git(repo, ['add', '.']);
    git(repo, ['commit', '-m', message]);
    return git(repo, ['rev-parse', 'HEAD']);
  };
  git(repo, ['init', '-b', 'main']);
  git(repo, ['config', 'user.name', 'Test']);
  git(repo, ['config', 'user.email', 'info@nobul.tech']);
  const baseSha = commit({ ...baseFiles(), ...base }, 'chore: merge base');
  return { repo, base: baseSha, head: commit(head, 'chore: pull request head') };
}

// ---- The injected fetch. An advisory request is matched by what it asks for, not by its exact URL, so page size and parameter
// order are the implementation's choice: `repo:<owner>/<repo>` for /repos/<owner>/<repo>/security-advisories and
// `global:<ecosystem>:<affects>` for /advisories. A source that no test names answers an empty list.
type MockRoute = { status?: number; body?: unknown; headers?: Record<string, string> };
type RouteSpec = MockRoute | ((attempt: number) => MockRoute);
type Routes = Record<string, RouteSpec>;
/**
 * One page, several pages (each list but the last sent with a Link rel="next" header; a route in place of a page answers that
 * page as the route says), or a route (a function gets the attempt count).
 */
type AdvSource = unknown[] | { pages: Array<unknown[] | MockRoute> } | RouteSpec;
type AdvSources = Record<string, AdvSource>;
type AdvCall = { key: string; url: string; type: string | null; page: number };
type Run = { res: gate.GateResult; calls: string[]; adv: AdvCall[] };

function advisoryKey(u: URL): string | undefined {
  if (u.origin !== GH) return undefined;
  const m = /^\/repos\/([^/]+\/[^/]+)\/security-advisories$/.exec(u.pathname);
  if (m) return `repo:${m[1]}`;
  if (u.pathname === '/advisories') return `global:${u.searchParams.get('ecosystem') ?? ''}:${u.searchParams.get('affects') ?? ''}`;
  return undefined;
}
function mockFetch(routes: Routes, sources: AdvSources, calls: string[], adv: AdvCall[]): typeof globalThis.fetch {
  const counts = new Map<string, number>();
  const attempt = (k: string): number => {
    const n = counts.get(k) ?? 0;
    counts.set(k, n + 1);
    return n;
  };
  const respond = (spec: MockRoute): Response =>
    new Response(typeof spec.body === 'string' ? spec.body : JSON.stringify(spec.body ?? {}), {
      status: spec.status ?? 200,
      headers: { 'content-type': 'application/json', ...(spec.headers ?? {}) },
    });
  return (async (input: string | URL | Request): Promise<Response> => {
    const url = typeof input === 'string' ? input : input instanceof URL ? input.toString() : input.url;
    calls.push(url);
    const u = new URL(url);
    const key = advisoryKey(u);
    if (key === undefined) {
      const h = routes[url];
      return respond(typeof h === 'function' ? h(attempt(url)) : (h ?? { status: 404, body: { message: 'Not Found' } }));
    }
    const page = Number(u.searchParams.get('page') ?? '1');
    adv.push({ key, url, type: u.searchParams.get('type'), page });
    const src: AdvSource = Object.hasOwn(sources, key) ? sources[key] : [];
    const n = attempt(`${key}#${page}`);
    if (typeof src === 'function') return respond(src(n));
    if (Array.isArray(src)) return respond({ body: page === 1 ? src : [] });
    if ('pages' in src) {
      const here = src.pages[page - 1];
      if (here !== undefined && !Array.isArray(here)) return respond(here);
      const next = new URL(url);
      next.searchParams.set('page', String(page + 1));
      return respond({ body: src.pages[page - 1] ?? [], headers: page < src.pages.length ? { link: `<${next.toString()}>; rel="next"` } : {} });
    }
    return respond(src);
  }) as typeof globalThis.fetch;
}
async function run(ctx: RepoCtx, routes: Routes, sources: AdvSources = {}, opts: { now?: Date; prBody?: string } = {}): Promise<Run> {
  const [calls, adv]: [string[], AdvCall[]] = [[], []];
  const deps: gate.GateDeps = { fetch: mockFetch(routes, sources, calls, adv), now: () => opts.now ?? NOW, sleep: async () => {} };
  const res = await gate.runDependencyGate({ ...ctx, prBody: opts.prBody }, deps);
  return { res, calls, adv };
}
const show = (r: Run): string => `exit ${r.res.exitCode}\nviolations:\n${r.res.violations.join('\n')}\nrequests:\n${r.calls.join('\n')}`;
const requests = (r: Run, key: string): AdvCall[] => r.adv.filter((c) => c.key === key);
const httpStatus = (status: number): MockRoute => ({ status, body: { message: `HTTP ${status}` } });
/**
 * Collects the failed expectations of a test's cases, so that one failing case does not hide the next; `done` fails the test
 * naming each of them.
 */
function caseLog(): { expect: (label: string, ok: boolean, detail: string) => void; done: () => void } {
  const failed: string[] = [];
  return {
    expect: (label, ok, detail) => {
      if (!ok) failed.push(`--- ${label}\n${detail}`);
    },
    done: () => assert.equal(failed.length, 0, `${failed.length} expectation(s) failed:\n\n${failed.join('\n\n')}`),
  };
}

/**
 * REQ-BLD-270's rejected-value form, written here as the test's own oracle: the bare word `absent` for a missing value; otherwise
 * JSON.stringify of the first 80 Unicode code points of the string (of the value's own JSON.stringify text when it is not a string),
 * then every UTF-16 code unit outside U+0020 to U+007E and each `#`, vertical bar and backtick written as a lowercase \uXXXX escape.
 */
const rejectedForm = (value: unknown): string => {
  if (value === undefined) return 'absent';
  const text = typeof value === 'string' ? value : JSON.stringify(value);
  return JSON.stringify(Array.from(text).slice(0, 80).join('')).replace(/[^\x20-\x7e]|[#|`]/g, (c) => `\\u${c.charCodeAt(0).toString(16).padStart(4, '0')}`);
};
/** The bare word `absent`, not quoted as the string "absent" would print. */
const ABSENT_WORD = /(?:^|[^\w"])absent(?:[^\w"]|$)/;
/** True when `line` prints `value` in rejected-value form (a missing value as the bare word `absent`). */
const printsForm = (line: string, value: unknown): boolean => (value === undefined ? ABSENT_WORD.test(line) : line.includes(rejectedForm(value)));
const has = (line: string, name: string | RegExp): boolean => (name instanceof RegExp ? name.test(line) : line.includes(name));

// ---- The recording.
type Vuln = { package: { ecosystem: string; name: string }; vulnerable_version_range?: unknown; patched_versions?: unknown; first_patched_version?: unknown };
type Advisory = Record<string, unknown> & { vulnerabilities: Vuln[] };
type Recorded = {
  provenance: { recorded_from: string; recorded_to: string };
  responses: Record<string, { pages: Array<{ url: string; command: string; recorded_at: string; link: string | null; body: Advisory[] }> }>;
  osv: Record<string, { body: { vulns: Array<Record<string, unknown>> } }>;
};
const RECORDED = JSON.parse(fs.readFileSync(path.join(import.meta.dirname, 'advisories.recorded.json'), 'utf8')) as Recorded;
/** A copy of the recorded advisory list of source `key`, all its pages. */
const recorded = (key: string): Advisory[] => {
  const entry = RECORDED.responses[key];
  if (!entry) throw new Error(`advisories.recorded.json has no ${key}`);
  return structuredClone(entry.pages.flatMap((p) => p.body));
};
const recordedOne = (key: string, ghsaId: string): Advisory => {
  const hit = recorded(key).find((a) => a.ghsa_id === ghsaId);
  if (!hit) throw new Error(`advisories.recorded.json ${key} has no ${ghsaId}`);
  return hit;
};
const recordedSources = (...keys: string[]): AdvSources => Object.fromEntries(keys.map((k) => [k, recorded(k)]));
/** The recorded entries of an advisory as [package name, range, patched text], for the tests' hand checks. */
const entriesOf = (a: Advisory): Array<[string, unknown, unknown]> =>
  a.vulnerabilities.map((v) => [v.package.name, v.vulnerable_version_range, v.patched_versions ?? v.first_patched_version ?? null]);

// ---- Synthetic advisories in the two upstream shapes: a repository advisory carries `state` and a free-text `patched_versions`,
// a reviewed global advisory carries `type` and `first_patched_version` (S27, S29).
const repoVuln = (name: string, ecosystem: string, range: string, patched: string | null): Vuln => ({
  package: { ecosystem, name },
  vulnerable_version_range: range,
  patched_versions: patched,
});
const globalVuln = (name: string, ecosystem: string, range: string, firstPatched: string | null): Vuln => ({
  package: { ecosystem, name },
  vulnerable_version_range: range,
  first_patched_version: firstPatched,
});
const repoAdv = (ghsaId: string, vulns: Vuln[], over: Record<string, unknown> = {}): Advisory => ({
  ghsa_id: ghsaId,
  cve_id: null,
  severity: 'high',
  state: 'published',
  published_at: '2026-12-01T00:00:00Z',
  withdrawn_at: null,
  vulnerabilities: vulns,
  ...over,
});
const globalAdv = (ghsaId: string, vulns: Vuln[], over: Record<string, unknown> = {}): Advisory => ({
  ghsa_id: ghsaId,
  cve_id: null,
  type: 'reviewed',
  severity: 'high',
  published_at: '2026-12-01T00:00:00Z',
  withdrawn_at: null,
  vulnerabilities: vulns,
  ...over,
});
const cqlVuln = (range: string, patched: string | null, name = 'github/codeql-action'): Vuln => repoVuln(name, 'actions', range, patched);

// ---- Pull requests and feeds.
const [CQL_REPO, CQL_GLOBAL] = ['repo:github/codeql-action', 'global:actions:github/codeql-action'];
const cqlRecorded = (): AdvSources => recordedSources(CQL_REPO, CQL_GLOBAL);
/** Synthetic feeds for every CodeQL Action release above (tags list, Release, src/defaults.json, bundle Release); `published` re-dates a tag's Release. */
function cqlRoutes(published: Record<string, string> = {}): Routes {
  const rels = Object.values(CQL);
  const routes: Routes = { [`${GH}/repos/github/codeql-action/tags?per_page=100`]: { body: rels.map((r) => ({ name: r.tag, commit: { sha: r.sha } })) } };
  for (const r of rels) {
    routes[`${CQL_REL}${r.tag}`] = { body: { tag_name: r.tag, published_at: published[r.tag] ?? r.published } };
    routes[`${RAW}/github/codeql-action/${r.sha}/src/defaults.json`] = { body: { bundleVersion: `codeql-bundle-v${r.bundle}`, cliVersion: r.bundle } };
    routes[`${CQL_REL}codeql-bundle-v${r.bundle}`] = {
      body: { tag_name: `codeql-bundle-v${r.bundle}`, published_at: r.bundle === '2.27.4' ? '2026-11-02T16:13:49Z' : OLD },
    };
  }
  return routes;
}
/** A pull request moving the CodeQL Action from v4.39.3 to `to`: the workflow reference (`ref` when given) and `actions.codeql`. */
function cqlPr(t: test.TestContext, to: CqlRel, o: { ref?: string; pins?: (p: PinsDoc) => void } = {}): RepoCtx {
  return makeRepo(
    t,
    {},
    {
      '.github/workflows/ci.yml': ciYml({ codeql: o.ref ?? to.sha }),
      '.github/tool-pins.json': pins((p) => {
        Object.assign(p.actions.codeql, { sha: to.sha, tag: to.tag, version: to.tag.slice(1), bundleVersion: to.bundle });
        o.pins?.(p);
      }),
    },
  );
}
const GH_KEYS = ['repo:cli/cli', 'global:go:github.com/cli/cli', 'global:go:github.com/cli/cli/v2', 'global:go:github.com/cli/cli/v3'];
const ghRecorded = (): AdvSources => recordedSources(...GH_KEYS);
/** A pull request moving `tools.gh` from 2.106.0 to `to`, and the synthetic Release feed of that version, 40 days old. */
const ghPr = (t: test.TestContext, to: string): RepoCtx =>
  makeRepo(
    t,
    {},
    {
      '.github/tool-pins.json': pins((p) => {
        p.tools.gh.version = to;
      }),
    },
  );
const ghRoutes = (to: string): Routes => ({ [`${GH}/repos/cli/cli/releases/tags/v${to}`]: { body: { tag_name: `v${to}`, published_at: D40 } } });

/** True when a violation names the pin, the version, the identifier and the range (both in rejected-value form) and the remedy. */
const covers277 = (r: Run, pin: string | RegExp, version: string, ghsaId: unknown, range: string): boolean =>
  r.res.violations.some(
    (v) =>
      has(v, pin) && v.includes(version) && printsForm(v, ghsaId) && v.includes(rejectedForm(range)) && /outside the range/i.test(v) && v.includes('pr.yml'),
  );
/** True when a violation names the identifier and the raw text (in rejected-value form) of an entry the gate cannot read. */
const unreadable277 = (r: Run, ghsaId: string, raw: string): boolean =>
  r.res.violations.some((v) => v.includes(ghsaId) && v.includes(rejectedForm(raw)) && v.includes('pr.yml'));

const GHSA_R4RR = 'GHSA-r4rr-x8p7-qv2x';
const R4RR_V4_RANGE = '>= 4.0.0 and < 4.39.7';

// ================================================================================================================================
// REQ-BLD-274 (TC-0008-114, D2f16-012): a re-pin of an Action or tool approved by exception needs no new decision and no exception
// entry, and every other pin rule applies unchanged. Of these cases only the v4.39.5 control fails before the implementation.
// ================================================================================================================================

test('REQ-BLD-274 dependency-gate passes 40-day-old re-pins of github/codeql-action to v5.0.0 and of actions/checkout to v8.0.0 (approved by exception) and of actionlint to 2.0.0, with the record mappings unchanged and no decision ID or exception entry added to .github/tool-pins.json', async (t) => {
  const log = caseLog();
  const checkoutRoutes: Routes = {
    [`${GH}/repos/actions/checkout/tags?per_page=100`]: {
      body: [
        { name: 'v8.0.0', commit: { sha: SHA_NEW } },
        { name: 'v7.0.1', commit: { sha: SHA_OLD } },
      ],
    },
    [`${GH}/repos/actions/checkout/releases/tags/v8.0.0`]: { body: { tag_name: 'v8.0.0', published_at: D40 } },
  };
  const actionlintRoutes: Routes = { [`${GH}/repos/rhysd/actionlint/releases/tags/v2.0.0`]: { body: { tag_name: 'v2.0.0', published_at: D40 } } };
  const cases: Array<[string, RepoCtx, Routes, AdvSources]> = [
    ['github/codeql-action v4.39.3 -> v5.0.0 (D7141-119)', cqlPr(t, CQL.v500), cqlRoutes(), cqlRecorded()],
    [
      'actions/checkout v7.0.1 -> v8.0.0 (D7141-093)',
      makeRepo(t, {}, { '.github/workflows/ci.yml': ciYml({ checkout: SHA_NEW }) }),
      checkoutRoutes,
      recordedSources('repo:actions/checkout', 'global:actions:actions/checkout'),
    ],
    [
      'actionlint 1.7.12 -> 2.0.0 (a tools pin approved without exception)',
      makeRepo(
        t,
        {},
        {
          '.github/tool-pins.json': pins((p) => {
            p.tools.actionlint.version = '2.0.0';
          }),
        },
      ),
      actionlintRoutes,
      recordedSources('repo:rhysd/actionlint', 'global:go:github.com/rhysd/actionlint', 'global:go:github.com/rhysd/actionlint/v2'),
    ],
  ];
  for (const [label, ctx, routes, sources] of cases) {
    const r = await run(ctx, routes, sources);
    log.expect(`${label}: exit 0 with no finding`, r.res.exitCode === 0 && r.res.violations.length === 0, show(r));
    // The pull request adds no decision ID and no exception entry: approvedPackages and the file's top-level keys stay as the merge base holds them.
    const headPins = JSON.parse(git(ctx.repo, ['show', `${ctx.head}:.github/tool-pins.json`])) as PinsDoc;
    assert.deepEqual(headPins.approvedPackages, pinsDoc().approvedPackages, label);
    assert.deepEqual(Object.keys(headPins), Object.keys(pinsDoc()), label);
  }
  log.done();
});

test('REQ-BLD-274 dependency-gate exits 1 naming the failed rule for a github/codeql-action re-pin to v5.0.0 that is 10 days old with no advisory (30-day age rule), pinned to the tag ref @v5 (non-40-char SHA) or missing its approvedPackages record mapping (missing from .github/tool-pins.json approvedPackages)', async (t) => {
  const log = caseLog();
  const cases: Array<[string, RepoCtx, Routes, string]> = [
    ['v5.0.0 10 days old with no advisory', cqlPr(t, CQL.v500), cqlRoutes({ 'v5.0.0': D10 }), '30-day age rule'],
    ['the tag ref @v5', cqlPr(t, CQL.v500, { ref: 'v5' }), cqlRoutes(), 'non-40-char SHA'],
    [
      'the approvedPackages record mapping removed',
      cqlPr(t, CQL.v500, {
        pins: (p) => {
          delete p.approvedPackages['github/codeql-action'];
        },
      }),
      cqlRoutes(),
      'missing from .github/tool-pins.json approvedPackages',
    ],
  ];
  for (const [label, ctx, routes, quoted] of cases) {
    const r = await run(ctx, routes);
    log.expect(
      `${label}: exit 1 naming "${quoted}"`,
      r.res.exitCode === 1 && r.res.violations.some((v) => v.includes('github/codeql-action') && v.includes(quoted)),
      show(r),
    );
  }
  log.done();
});

test('REQ-BLD-274 dependency-gate exits 1 naming the failed rule REQ-BLD-277 and GHSA-r4rr-x8p7-qv2x for a 40-day-old github/codeql-action re-pin to v4.39.5, which lies inside that recorded advisory', async (t) => {
  const r = await run(cqlPr(t, CQL.v4395), cqlRoutes(), cqlRecorded());
  assert.equal(r.res.exitCode, 1, show(r));
  assert.ok(
    r.res.violations.some((v) => v.includes('github/codeql-action') && v.includes('REQ-BLD-277') && v.includes(GHSA_R4RR)),
    show(r),
  );
});

// ================================================================================================================================
// REQ-BLD-275 (TC-0008-115, D2f16-014, D2f16-043): the high-severity fast track of a version-scoped approvedPackages entry. Each
// pull request moves one lockfile entry to a release published 10 days before NOW (2026-12-03T12:00:00Z, eligible
// 2027-01-02T12:00:00Z); the entry's reason, D2f16-014, is a commander row of docs/decisions.md at the merge base. The packuments
// are synthetic; the ws and @xmldom/xmldom advisory lists and the OSV answer are the recording unless a case says otherwise.
// ================================================================================================================================

const [WS_GLOBAL, WS_REPO] = ['global:npm:ws', 'repo:websockets/ws'];
const [XML_GLOBAL, XML_REPO] = ['global:npm:@xmldom/xmldom', 'repo:xmldom/xmldom'];
const wsRecorded = (): AdvSources => recordedSources(WS_GLOBAL, WS_REPO);
const osvRecorded = (): Array<Record<string, unknown>> => structuredClone(RECORDED.osv['npm:ws@8.23.0'].body.vulns);
/** A synthetic packument in the registry's shape: `time`, `versions[<v>].maintainers` and the `repository` that names the GitHub repository. */
const packument = (name: string, repo: string, times: Record<string, string>, maint: Record<string, string> = {}): MockRoute => ({
  body: {
    name,
    repository: { type: 'git', url: `git+https://github.com/${repo}.git` },
    time: times,
    versions: Object.fromEntries(Object.keys(times).map((v) => [v, { maintainers: [{ name: maint[v] ?? 'release-bot' }] }])),
  },
});
const WS_TIMES: Record<string, string> = { '8.22.0': D10, '8.23.0': OLD, '8.23.2': D10, '8.23.4': D10, '8.23.5': D10, '9.0.0': D10 };
const wsRoutes = (o: { osv?: unknown[]; maint?: Record<string, string>; extra?: Routes } = {}): Routes => ({
  [`${NPM}/ws`]: packument('ws', 'websockets/ws', WS_TIMES, o.maint),
  [OSV]: { body: { vulns: o.osv ?? [] } },
  ...o.extra,
});
/** A pull request moving the lockfile from `from` to `to` while `pkg` holds a version-scoped entry listing `listed` under D2f16-014. */
function scopedPr(t: test.TestContext, pkg: string, record: string, listed: string[], from: Record<string, string>, to: Record<string, string>): RepoCtx {
  return makeRepo(
    t,
    {
      '.github/tool-pins.json': pins((p) => {
        p.approvedPackages[pkg] = { record: REC(record), versions: listed, reason: 'D2f16-014' };
      }),
      'package-lock.json': lock(from),
    },
    { 'package-lock.json': lock(to) },
  );
}
const wsPr = (t: test.TestContext, from: string, to: string): RepoCtx => scopedPr(t, 'ws', 'ws', [from], { ws: from }, { ws: to });
/** Every advisory of `list` re-rated `severity` (synthetic edit of the recording). */
const rated = (list: Advisory[], severity: string): Advisory[] => list.map((a) => ({ ...a, severity }));
/** Every advisory of `list` withdrawn (synthetic edit of the recording). */
const withdrawn = (list: Advisory[]): Advisory[] =>
  list.map((a) => ({ ...a, withdrawn_at: '2026-12-05T00:00:00Z', ...(Object.hasOwn(a, 'state') ? { state: 'withdrawn' } : {}) }));
const osvRated = (vulns: Array<Record<string, unknown>>, severity: string): Array<Record<string, unknown>> =>
  vulns.map((v) => ({ ...v, database_specific: { severity } }));
/** The finding and the remedy of a violation line, split at its `Remediation` word. */
const parts = (v: string): [string, string] => {
  const at = v.search(/remediation/i);
  return at === -1 ? [v, ''] : [v.slice(0, at), v.slice(at)];
};
/** REQ-BLD-275's narrower remedy: wait until eligibility, pin a listed version, pin a release that no high or critical advisory covers, or obtain a commander decision. */
const narrowRemedy = (remedy: string): boolean =>
  /wait until 2027-01-02T12:00:00(?:\.000)?Z/.test(remedy) &&
  /pin a listed version/i.test(remedy) &&
  /no high or critical advisory covers/i.test(remedy) &&
  /commander decision/i.test(remedy);
/**
 * True when a violation names the package and version, the published and eligibility UTC timestamps, the approved version, the
 * fast-track condition that failed (`condition`, read in the finding before the remedy) and the narrower remedy.
 */
const rejects275 = (r: Run, pkgAtVersion: string, approved: string, condition: RegExp): boolean =>
  r.res.exitCode === 1 &&
  r.res.violations.some((v) => {
    const [finding, remedy] = parts(v);
    return (
      v.includes(pkgAtVersion) && PUB_10.test(finding) && ELIG_10.test(finding) && finding.includes(approved) && condition.test(finding) && narrowRemedy(remedy)
    );
  });
/** The wording of three fast-track conditions that no other condition shares (REQ-BLD-233's `major bump` and `downgrade`, and the publisher). */
const SOLE_275 = [/publisher/i, /major bump/i, /downgrade/i];
/**
 * True when no finding for `pkgAtVersion` names one of SOLE_275 beside the failed `condition`: REQ-BLD-275 names the fast-track
 * condition that failed, so a finding that lists every condition does not name it.
 */
const namesNoOther275 = (r: Run, pkgAtVersion: string, condition: RegExp): boolean =>
  r.res.violations
    .filter((v) => v.includes(pkgAtVersion))
    .every((v) => SOLE_275.filter((w) => !w.source.startsWith(condition.source)).every((w) => !w.test(parts(v)[0])));

test('REQ-BLD-275 dependency-gate fast-tracks a 10-day-old ws 8.23.4 that its version-scoped entry (8.23.0) does not list, over the recorded advisories (GHSA-8862-65x6-997w patched at 8.23.4, rated high, and nothing of that rating covering 8.23.4), also when only the OSV record rates the fix high', async (t) => {
  // Hand-checked against the recording (S29, REF-0008-30): the reviewed global entries for the 8.x line and the OSV ratings.
  const eight = (id: string): unknown => entriesOf(recordedOne(WS_GLOBAL, id)).find(([, range]) => String(range).startsWith('>= 8.'));
  assert.deepEqual(eight('GHSA-8862-65x6-997w'), ['ws', '>= 8.0.0, < 8.23.4', '8.23.4']);
  assert.deepEqual(eight('GHSA-w7p6-25gg-jppr'), ['ws', '>= 8.0.0, < 8.23.2', '8.23.2']);
  assert.deepEqual([recordedOne(WS_GLOBAL, 'GHSA-8862-65x6-997w').severity, recordedOne(WS_GLOBAL, 'GHSA-w7p6-25gg-jppr').severity], ['high', 'high']);
  assert.deepEqual(
    osvRecorded().map((v) => (v.database_specific as { severity: string }).severity),
    ['HIGH', 'HIGH', 'HIGH', 'HIGH'],
  );

  const log = caseLog();
  const ctx = wsPr(t, '8.23.0', '8.23.4');
  const both = await run(ctx, wsRoutes({ osv: osvRecorded() }), wsRecorded());
  log.expect('recorded GitHub and OSV advisories: exit 0', both.res.exitCode === 0, show(both));
  // The cover check reads GitHub's reviewed global advisories for the npm package (REQ-BLD-277's /advisories?type=reviewed).
  log.expect(
    'the reviewed global advisories for ws are requested',
    requests(both, WS_GLOBAL).some((c) => c.type === 'reviewed'),
    show(both),
  );
  // Both GitHub lists are empty here (synthetic), so only the recorded OSV records rate the fix high.
  const osvOnly = await run(ctx, wsRoutes({ osv: osvRecorded() }));
  log.expect('only the OSV record rates the fix high: exit 0', osvOnly.res.exitCode === 0, show(osvOnly));
  log.done();
});

test('REQ-BLD-275 dependency-gate fast-tracks a 10-day-old ws 8.23.4 when only a repository-level advisory rates its fix high, when the advisory naming its fix is rated critical, and beside a withdrawn high advisory whose range holds 8.23.4, and rejects it naming the failed condition when that advisory is not withdrawn', async (t) => {
  const log = caseLog();
  const ctx = wsPr(t, '8.23.0', '8.23.4');
  const fixRange = '>= 8.0.0, < 8.23.4';
  // Synthetic: a repository-level advisory in the upstream shape; the reviewed global list and the OSV answer are empty here.
  const repoOnly = await run(ctx, wsRoutes(), { [WS_REPO]: [repoAdv('GHSA-aaaa-bbbb-gggg', [repoVuln('ws', 'npm', fixRange, '8.23.4')])] });
  log.expect('only a repository-level advisory rates the fix high: exit 0', repoOnly.res.exitCode === 0, show(repoOnly));

  // Synthetic: the only advisory naming the fix is rated critical.
  const criticalFix = globalAdv('GHSA-aaaa-bbbb-hhhh', [globalVuln('ws', 'npm', fixRange, '8.23.4')], { severity: 'critical' });
  const critical = await run(ctx, wsRoutes(), { [WS_GLOBAL]: [criticalFix] });
  log.expect('the advisory naming the fix is rated critical: exit 0', critical.res.exitCode === 0, show(critical));

  // Synthetic beside the recording: a further high advisory whose range holds 8.23.4, withdrawn and then not withdrawn.
  const covering = globalAdv('GHSA-aaaa-bbbb-iiii', [globalVuln('ws', 'npm', '<= 8.23.4', '8.23.5')]);
  const beside = (extra: Advisory[]): AdvSources => ({ ...wsRecorded(), [WS_GLOBAL]: [...recorded(WS_GLOBAL), ...extra] });
  const gone = await run(ctx, wsRoutes({ osv: osvRecorded() }), beside(withdrawn([covering])));
  log.expect('a withdrawn high advisory covers 8.23.4: exit 0', gone.res.exitCode === 0, show(gone));
  const live = await run(ctx, wsRoutes({ osv: osvRecorded() }), beside([covering]));
  log.expect('the same advisory not withdrawn: exit 1 naming the cover condition', rejects275(live, 'ws@8.23.4', '8.23.0', /cover/i), show(live));
  log.done();
});

test('REQ-BLD-275 dependency-gate exits 1 naming ws@8.23.4 for a 10-day-old ws 8.23.4 whose version-scoped entry (8.23.0) the pull request itself adds, the merge base holding no approvedPackages entry for ws', async (t) => {
  const ctx = makeRepo(
    t,
    { 'package-lock.json': lock({ ws: '8.23.0' }) },
    {
      '.github/tool-pins.json': pins((p) => {
        p.approvedPackages.ws = { record: REC('ws'), versions: ['8.23.0'], reason: 'D2f16-014' };
      }),
      'package-lock.json': lock({ ws: '8.23.4' }),
    },
  );
  const r = await run(ctx, wsRoutes({ osv: osvRecorded() }), wsRecorded());
  assert.equal(r.res.exitCode, 1, show(r));
  assert.ok(
    r.res.violations.some((v) => v.includes('ws@8.23.4')),
    show(r),
  );
});

const XML_NAME = '@xmldom/xmldom';
const xmlRoutes = (): Routes => ({
  [`${NPM}/${encodeURIComponent(XML_NAME)}`]: packument(XML_NAME, 'xmldom/xmldom', { '0.9.12': OLD, '0.9.13': D10 }),
  [OSV]: { body: {} },
});
/** Synthetic: the high advisory whose fix 0.9.13 the pull request takes. */
const XML_FIX = (): Advisory => globalAdv('GHSA-aaaa-bbbb-dddd', [globalVuln(XML_NAME, 'npm', '<= 0.9.12', '0.9.13')]);

test('REQ-BLD-275 dependency-gate fast-tracks a 10-day-old @xmldom/xmldom 0.9.13 beside the recorded reviewed entries whose pre-release bounds (0.9.0-beta.1, 0.9.0-beta.9, 0.9.0-beta.4) are read in SemVer order and cover nothing, exits 1 naming the identifier and the raw text when a high entry for the package reads < 0.9.14.1, and passes when that entry is rated medium', async (t) => {
  // Hand-checked against the recording (REF-0008-30): the three reviewed entries that carry pre-release bounds.
  const pre = (id: string): unknown => entriesOf(recordedOne(XML_GLOBAL, id)).filter(([, range]) => String(range).includes('-beta'));
  assert.deepEqual(pre('GHSA-6mj3-qw4j-hgrw'), [[XML_NAME, '>= 0.9.0-beta.1, <= 0.9.11', '0.9.12']]);
  assert.deepEqual(pre('GHSA-g53g-w8rj-fmg7'), [[XML_NAME, '>= 0.9.0-beta.9, <= 0.9.10', '0.9.11']]);
  assert.deepEqual(pre('GHSA-crh6-fp67-6883'), [[XML_NAME, '>= 0.9.0-beta.1, < 0.9.0-beta.4', '0.9.0-beta.4']]);
  assert.deepEqual(
    ['GHSA-6mj3-qw4j-hgrw', 'GHSA-g53g-w8rj-fmg7', 'GHSA-crh6-fp67-6883'].map((id) => recordedOne(XML_GLOBAL, id).severity),
    ['high', 'high', 'critical'],
  );

  const log = caseLog();
  const ctx = scopedPr(t, XML_NAME, 'xmldom', ['0.9.12'], { [XML_NAME]: '0.9.12' }, { [XML_NAME]: '0.9.13' });
  const sources = (extra: Advisory[] = []): AdvSources => ({ [XML_GLOBAL]: [...recorded(XML_GLOBAL), XML_FIX(), ...extra], [XML_REPO]: recorded(XML_REPO) });
  const pass = await run(ctx, xmlRoutes(), sources());
  log.expect('0.9.12 -> 0.9.13 beside the recorded entries: exit 0', pass.res.exitCode === 0, show(pass));

  // Synthetic: a further entry for the package whose range has four numeric parts, which REQ-BLD-277's reading cannot take.
  const raw = '< 0.9.14.1';
  const fourParts = (severity: string): Advisory => globalAdv('GHSA-aaaa-bbbb-eeee', [globalVuln(XML_NAME, 'npm', raw, '0.9.15')], { severity });
  const high = await run(ctx, xmlRoutes(), sources([fourParts('high')]));
  log.expect(
    `a high entry reading ${raw}: exit 1 naming GHSA-aaaa-bbbb-eeee and ${rejectedForm(raw)}`,
    high.res.exitCode === 1 && high.res.violations.some((v) => v.includes('GHSA-aaaa-bbbb-eeee') && v.includes(rejectedForm(raw))),
    show(high),
  );
  const medium = await run(ctx, xmlRoutes(), sources([fourParts('medium')]));
  log.expect(`the same range on a medium entry: exit 0`, medium.res.exitCode === 0, show(medium));
  log.done();
});

test('REQ-BLD-275 dependency-gate rejects a 10-day-old ws 8.23.2, which fixes GHSA-w7p6-25gg-jppr and is still covered by the recorded high GHSA-8862-65x6-997w, naming package, version, timestamps, approved versions, the failed condition and the narrower remedy', async (t) => {
  const r = await run(wsPr(t, '8.23.0', '8.23.2'), wsRoutes({ osv: osvRecorded() }), wsRecorded());
  assert.ok(rejects275(r, 'ws@8.23.2', '8.23.0', /cover/i), show(r));
  assert.ok(namesNoOther275(r, 'ws@8.23.2', /cover/i), show(r));
});

test('REQ-BLD-275 dependency-gate rejects a 10-day-old ws 8.23.4 when every advisory is rated medium, when every advisory is withdrawn, when release notes are cited and no advisory exists, when the publisher is unverified and when the only high entry patched in the window names another package, each naming package, version, timestamps, approved versions, the failed condition and the narrower remedy', async (t) => {
  const log = caseLog();
  const ctx = wsPr(t, '8.23.0', '8.23.4');
  const withdrawnOsv = osvRecorded().map((v) => ({ ...v, withdrawn: '2026-12-05T00:00:00Z' }));
  // Synthetic: one reviewed advisory whose only entry patched above 8.23.0 and at or below 8.23.4 belongs to another package.
  const otherPackage = globalAdv('GHSA-aaaa-bbbb-ffff', [
    globalVuln('ws', 'npm', '< 5.2.9', '5.2.9'),
    globalVuln('ws-extra', 'npm', '>= 8.0.0, < 8.23.4', '8.23.4'),
  ]);
  const notes = 'Security fix for ws 8.23.4 per release notes https://github.com/websockets/ws/releases/tag/8.23.4 (CVE-2026-162250).';
  // [label, routes, advisory sources, pull request body, the failed condition named in the finding]
  const cases: Array<[string, Routes, AdvSources, string | undefined, RegExp]> = [
    [
      'every advisory rated medium',
      wsRoutes({ osv: osvRated(osvRecorded(), 'MODERATE') }),
      { [WS_GLOBAL]: rated(recorded(WS_GLOBAL), 'medium'), [WS_REPO]: rated(recorded(WS_REPO), 'medium') },
      undefined,
      /advisory/i,
    ],
    [
      'every advisory withdrawn',
      wsRoutes({ osv: withdrawnOsv }),
      { [WS_GLOBAL]: withdrawn(recorded(WS_GLOBAL)), [WS_REPO]: withdrawn(recorded(WS_REPO)) },
      undefined,
      /advisory/i,
    ],
    ['release notes cited and no advisory', wsRoutes(), {}, notes, /advisory/i],
    ['an unverified publisher', wsRoutes({ osv: osvRecorded(), maint: { '8.23.4': 'stranger' } }), wsRecorded(), undefined, /publisher/i],
    ['the only high entry patched in the window names another package', wsRoutes(), { [WS_GLOBAL]: [otherPackage] }, undefined, /advisory/i],
  ];
  for (const [label, routes, sources, prBody, condition] of cases) {
    const r = await run(ctx, routes, sources, { prBody });
    log.expect(label, rejects275(r, 'ws@8.23.4', '8.23.0', condition), show(r));
    log.expect(`${label}: no other condition named`, namesNoOther275(r, 'ws@8.23.4', condition), show(r));
  }
  log.done();
});

test('REQ-BLD-275 dependency-gate rejects a 10-day-old ws move to 9.0.0 (another major line), down to 8.22.0 (a downgrade), from a listed 8.23.4 to 8.23.5 with no advisory patched above 8.23.4, and to 8.23.4 at a lockfile path the merge-base lockfile lacks (no merge-base version), each naming package, version, timestamps, approved versions, the failed condition and the narrower remedy', async (t) => {
  const log = caseLog();
  // Synthetic: a high advisory patched at 9.0.0, so that only the major line keeps 9.0.0 off the fast track.
  const patchedAt9 = globalAdv('GHSA-aaaa-bbbb-ffff', [globalVuln('ws', 'npm', '>= 8.0.0, < 9.0.0', '9.0.0')]);
  const major = await run(wsPr(t, '8.23.0', '9.0.0'), wsRoutes(), { [WS_GLOBAL]: [patchedAt9] });
  log.expect('8.23.0 -> 9.0.0', rejects275(major, 'ws@9.0.0', '8.23.0', /major/i), show(major));

  const down = await run(wsPr(t, '8.23.0', '8.22.0'), wsRoutes({ osv: osvRecorded() }), wsRecorded());
  log.expect('8.23.0 -> 8.22.0', rejects275(down, 'ws@8.22.0', '8.23.0', /downgrade/i), show(down));

  // The recorded advisories name no patched version above 8.23.4, so nothing fast-tracks 8.23.5.
  const window = await run(wsPr(t, '8.23.4', '8.23.5'), wsRoutes({ osv: osvRecorded() }), wsRecorded());
  log.expect('8.23.4 -> 8.23.5', rejects275(window, 'ws@8.23.5', '8.23.4', /advisory/i), show(window));

  // node_modules/ws stays at 8.23.0; the head adds a nested copy at 8.23.4 under a path the merge-base lockfile does not hold.
  const newPath = scopedPr(t, 'ws', 'ws', ['8.23.0'], { ws: '8.23.0' }, { ws: '8.23.0', 'helper-dep/node_modules/ws': '8.23.4' });
  const noBase = await run(newPath, wsRoutes({ osv: osvRecorded() }), wsRecorded());
  log.expect('8.23.4 at a new lockfile path', rejects275(noBase, 'ws@8.23.4', '8.23.0', /merge[- ]base/i), show(noBase));
  // Each finding names the condition that failed and none of the other conditions' own words.
  const named: Array<[string, Run, string, RegExp]> = [
    ['8.23.0 -> 9.0.0', major, 'ws@9.0.0', /major/i],
    ['8.23.0 -> 8.22.0', down, 'ws@8.22.0', /downgrade/i],
    ['8.23.4 -> 8.23.5', window, 'ws@8.23.5', /advisory/i],
    ['8.23.4 at a new lockfile path', noBase, 'ws@8.23.4', /merge[- ]base/i],
  ];
  for (const [label, r, pkg, condition] of named) log.expect(`${label}: no other condition named`, namesNoOther275(r, pkg, condition), show(r));
  log.done();
});

test('REQ-BLD-275 dependency-gate still fails a new transitive package that has no approval entry under REQ-BLD-233 while the ws 8.23.4 move beside it is fast-tracked', async (t) => {
  const ctx = scopedPr(t, 'ws', 'ws', ['8.23.0'], { ws: '8.23.0' }, { ws: '8.23.4', 'ws-addon': '1.0.0' });
  const addon: Routes = { [`${NPM}/ws-addon`]: { body: { name: 'ws-addon', time: { '1.0.0': D10 }, versions: {} } } };
  const r = await run(ctx, wsRoutes({ osv: osvRecorded(), extra: addon }), wsRecorded());
  assert.equal(r.res.exitCode, 1, show(r));
  assert.ok(
    r.res.violations.some((v) => v.includes('ws-addon@1.0.0') && v.includes('D717a-014')),
    show(r),
  );
  assert.deepEqual(
    r.res.violations.filter((v) => v.includes('ws@8.23.4')),
    [],
    show(r),
  );
});

test('REQ-BLD-275 dependency-gate exits 2 naming the endpoint and HTTP 500 when the advisory lookup for a fast-track candidate fails on all four attempts', async (t) => {
  const r = await run(wsPr(t, '8.23.0', '8.23.4'), wsRoutes({ osv: osvRecorded() }), { ...wsRecorded(), [WS_GLOBAL]: httpStatus(500) });
  assert.equal(r.res.exitCode, 2, show(r));
  assert.ok(
    r.res.violations.some((v) => v.includes(`${GH}/advisories`) && v.includes('500')),
    show(r),
  );
  assert.equal(requests(r, WS_GLOBAL).length, 4, show(r));
});

test('REQ-BLD-275 dependency-gate names the version order as the one failed fast-track condition for a 10-day-old ws 8.23.4 whose merge-base lockfile version reads 8.23, which is no exact version to order it against', async (t) => {
  // Synthetic: the merge-base lockfile holds ws at the two-part text 8.23, so "strictly higher" cannot be decided for 8.23.4.
  const r = await run(scopedPr(t, 'ws', 'ws', ['8.23.0'], { ws: '8.23' }, { ws: '8.23.4' }), wsRoutes({ osv: osvRecorded() }), wsRecorded());
  // REQ-BLD-275: exit 1 naming package, version, both timestamps, approved versions, the fast-track condition that failed (the row's
  // own words for it are "version order") and the narrower remedy.
  assert.ok(rejects275(r, 'ws@8.23.4', '8.23.0', /version order/i), show(r));
  // REQ-BLD-275 names the condition that failed: no other condition's own words stand beside it.
  assert.ok(namesNoOther275(r, 'ws@8.23.4', /version order/i), show(r));
});

type Cli = { code: number; out: string[]; err: string[]; calls: string[] };
/** Runs the CLI entry (`main`) over `ctx` with the injected fetch; `out` and `err` hold the lines it wrote to stdout and stderr. */
async function runCli(ctx: RepoCtx, routes: Routes, sources: AdvSources = {}): Promise<Cli> {
  const [calls, adv, out, err]: [string[], AdvCall[], string[], string[]] = [[], [], [], []];
  const deps: gate.GateDeps = {
    fetch: mockFetch(routes, sources, calls, adv),
    now: () => NOW,
    sleep: async () => {},
    stdout: (text) => out.push(text),
    stderr: (text) => err.push(text),
  };
  const code = await gate.main(['--base', ctx.base, '--head', ctx.head, '--repo', ctx.repo], ctx.repo, CLEAN_ENV, deps);
  const lines = (chunks: string[]): string[] => chunks.join('').split('\n');
  return { code, out: lines(out), err: lines(err), calls };
}
const showCli = (c: Cli): string => `exit ${c.code}\nstdout:\n${c.out.join('\n')}\nstderr:\n${c.err.join('\n')}\nrequests:\n${c.calls.join('\n')}`;

test('REQ-BLD-275 dependency-gate reports on a line naming the endpoint and HTTP 404 that the repository a fast-track candidate packument names answered no advisory list, while the ws 8.23.4 move still passes on the recorded OSV fix (exit 0) and still fails naming ws@8.23.4 when nothing names a fix (exit 1)', async (t) => {
  const log = caseLog();
  const ctx = wsPr(t, '8.23.0', '8.23.4');
  const endpoint = `${GH}/repos/websockets/ws/security-advisories`;
  // Synthetic: the reviewed global list is empty and the websockets/ws repository list answers HTTP 404.
  const sources: AdvSources = { [WS_REPO]: httpStatus(404) };
  // RFC-0005 REQ-HRN-071: code that replaces a missing value with a default (here an absent advisory list read as an empty one)
  // reports it where the operator sees it: a warning on standard error, under the gate's `warning:` prefix, naming the endpoint
  // and the status, and none on standard output.
  const WARN = 'dependency-gate: warning:';
  const noted = (c: Cli): boolean =>
    c.err.some((line) => line.startsWith(WARN) && line.includes(endpoint) && /\b404\b/.test(line)) && !c.out.some((line) => line.includes(endpoint));
  // The HTTP 404 is not retried and the list is read once: exactly one request for it.
  const once = (c: Cli): boolean => c.calls.filter((u) => new URL(u).pathname === '/repos/websockets/ws/security-advisories').length === 1;

  // The recorded OSV records rate the fix high, so the move is fast-tracked as before: REQ-BLD-275's outcome stays exit 0.
  const admitted = await runCli(ctx, wsRoutes({ osv: osvRecorded() }), sources);
  log.expect('the OSV record names the fix: exit 0', admitted.code === 0, showCli(admitted));
  log.expect(`the OSV record names the fix: a ${WARN} line on stderr names ${endpoint} and 404`, noted(admitted), showCli(admitted));
  log.expect('the OSV record names the fix: one request for the list', once(admitted), showCli(admitted));

  // No source names a fix, so the move is rejected as before: REQ-BLD-275's outcome stays exit 1, naming the package and version.
  const rejected = await runCli(ctx, wsRoutes(), sources);
  log.expect(
    'no source names a fix: exit 1 naming ws@8.23.4',
    rejected.code === 1 && rejected.err.some((line) => line.includes('ws@8.23.4')),
    showCli(rejected),
  );
  log.expect(`no source names a fix: a ${WARN} line on stderr names ${endpoint} and 404`, noted(rejected), showCli(rejected));
  log.expect('no source names a fix: one request for the list', once(rejected), showCli(rejected));
  log.done();
});

test('REQ-BLD-275 dependency-gate exits 2 naming the endpoint and HTTP 404, unretried and with no warning that the list holds no advisories, when the second page of the repository list a fast-track candidate packument names answers HTTP 404 after its first page was read', async (t) => {
  const log = caseLog();
  const ctx = wsPr(t, '8.23.0', '8.23.4');
  const endpoint = `${GH}/repos/websockets/ws/security-advisories`;
  // Synthetic: the first page of the websockets/ws repository list is read (empty, with a Link rel="next" header) and its second
  // page answers HTTP 404. The list exists, so the HTTP 404 is a failed request (REQ-BLD-277, REQ-BLD-233's exit 2), not an
  // absent list; the recorded OSV fix would otherwise admit the move.
  const sources: AdvSources = { [WS_REPO]: { pages: [[], httpStatus(404)] } };
  const c = await runCli(ctx, wsRoutes({ osv: osvRecorded() }), sources);
  log.expect(
    `exit 2 naming ${endpoint} and 404 on stderr`,
    c.code === 2 && c.err.some((line) => !line.includes('warning:') && line.includes(endpoint) && /\b404\b/.test(line)),
    showCli(c),
  );
  // RFC-0005 REQ-HRN-071: the report says what happened; a line saying the list holds no advisories would misstate it.
  log.expect('no warning reads the list as holding no advisories', !c.err.some((line) => line.includes('warning:') && line.includes(endpoint)), showCli(c));
  const pages = c.calls.filter((u) => new URL(u).pathname === '/repos/websockets/ws/security-advisories');
  log.expect('two requests: the first page and the unretried second page', pages.length === 2, showCli(c));
  log.done();
});

test('REQ-BLD-270 dependency-gate prints the URL of the repository list a packument names only in rejected-value form, its first 80 code points, in the HTTP 404 warning and in the exit 2 line, when the repository name is 100 characters long', async (t) => {
  const log = caseLog();
  // Synthetic: a packument whose repository field names synthetic-owner/<100 x>, the longest repository name GitHub accepts;
  // REQ-BLD-270 prints every upstream-derived string, a URL that carries one included, in rejected-value form. The long name is
  // the negative control: its URL passes 80 code points, so printed whole the name would appear in the line, while the short
  // websockets/ws URL of the tests above still fits whole.
  const owner = 'synthetic-owner';
  const longName = `${owner}/${'x'.repeat(100)}`;
  const key = `repo:${longName}`;
  const routes = (o: { osv?: unknown[] }): Routes => ({
    [`${NPM}/ws`]: packument('ws', longName, WS_TIMES),
    [OSV]: { body: { vulns: o.osv ?? [] } },
  });
  const ctx = wsPr(t, '8.23.0', '8.23.4');
  /** The rejected-value form of the URL the gate requested for the list (page size and parameter order are its own choice). */
  const printedUrl = (c: Cli): string | undefined => {
    const asked = c.calls.find((u) => new URL(u).pathname === `/repos/${longName}/security-advisories`);
    return asked === undefined ? undefined : rejectedForm(asked);
  };
  const bounded = (c: Cli, line: string): boolean => {
    const form = printedUrl(c);
    return form !== undefined && line.includes(form) && !line.includes(longName);
  };

  const warned = await runCli(ctx, routes({ osv: osvRecorded() }), { [key]: httpStatus(404) });
  log.expect('HTTP 404: exit 0', warned.code === 0, showCli(warned));
  log.expect(
    `HTTP 404: the warning prints the URL as ${printedUrl(warned)}`,
    warned.err.some((line) => line.startsWith('dependency-gate: warning:') && bounded(warned, line)),
    showCli(warned),
  );
  log.expect('HTTP 404: no line prints the whole name', ![...warned.out, ...warned.err].some((line) => line.includes(longName)), showCli(warned));

  const failed = await runCli(ctx, routes({}), { [key]: httpStatus(500) });
  log.expect('HTTP 500: exit 2', failed.code === 2, showCli(failed));
  log.expect(
    `HTTP 500: the exit 2 line prints the URL as ${printedUrl(failed)} with the status`,
    failed.err.some((line) => bounded(failed, line) && /\b500\b/.test(line)),
    showCli(failed),
  );
  log.expect('HTTP 500: no line prints the whole name', ![...failed.out, ...failed.err].some((line) => line.includes(longName)), showCli(failed));
  log.done();
});

// ================================================================================================================================
// REQ-BLD-277 (TC-0008-117, D2f16-012, D2f16-043): the advisory block on toolchain pin changes. The advisory lists are the
// recording unless a case builds its own; Release feeds, packuments and commit SHAs other than upstream's two are synthetic.
// ================================================================================================================================

test('REQ-BLD-277 dependency-gate passes a github/codeql-action re-pin to v4.39.7, outside the recorded GHSA-r4rr-x8p7-qv2x (>= 4.0.0 and < 4.39.7) while the recorded CodeQL CLI and CodeQL runner entries count for nothing, reading the repository list and the reviewed global list, also when the repository list returns HTTP 500 three times and then HTTP 200', async (t) => {
  // Hand-checked against the recording (S27): both github/codeql-action entries of the advisory, and the two entries of other products.
  assert.deepEqual(entriesOf(recordedOne(CQL_REPO, GHSA_R4RR)), [
    ['github/codeql-action', R4RR_V4_RANGE, '4.39.7'],
    ['github/codeql-action', '< 3.39.7', '3.39.7'],
  ]);
  const others = recorded(CQL_REPO).flatMap((a) => entriesOf(a).filter(([name]) => name !== 'github/codeql-action'));
  assert.deepEqual(others, [
    ['CodeQL CLI', '>= 2.9.2', '2.20.3'],
    ['CodeQL runner', '< codeql-bundle-20210304', 'codeql-bundle-20210304'],
  ]);

  const log = caseLog();
  const ctx = cqlPr(t, CQL.v4397);
  const r = await run(ctx, cqlRoutes(), cqlRecorded());
  log.expect('recorded advisories: exit 0', r.res.exitCode === 0, show(r));
  log.expect('the repository advisories are requested', requests(r, CQL_REPO).length >= 1, show(r));
  log.expect(
    'the reviewed global advisories for actions and github/codeql-action are requested with type=reviewed',
    requests(r, CQL_GLOBAL).length >= 1 && requests(r, CQL_GLOBAL).every((c) => c.type === 'reviewed'),
    show(r),
  );

  const flaky = await run(ctx, cqlRoutes(), { ...cqlRecorded(), [CQL_REPO]: (n) => (n < 3 ? httpStatus(500) : { body: recorded(CQL_REPO) }) });
  log.expect('HTTP 500 three times, then HTTP 200: exit 0', flaky.res.exitCode === 0, show(flaky));
  log.expect('four requests for the repository list', requests(flaky, CQL_REPO).length === 4, show(flaky));
  log.done();
});

test('REQ-BLD-277 dependency-gate passes a gh re-pin to 2.108.0, the recorded open range >= v2.10.0 of GHSA-mrhx-xw2w-4289 ending below its patched v2.106.0, requesting github.com/cli/cli and github.com/cli/cli/v2, and requests github.com/cli/cli and github.com/cli/cli/v3 for a re-pin to 3.0.0', async (t) => {
  // Hand-checked against the recording (S29): an open range whose patched version ends it.
  assert.deepEqual(entriesOf(recordedOne('repo:cli/cli', 'GHSA-mrhx-xw2w-4289')), [['github.com/cli/cli/v2', '>= v2.10.0', 'v2.106.0']]);
  const log = caseLog();
  const globalKeys = (r: Run): string[] => [...new Set(r.adv.filter((c) => c.key.startsWith('global:')).map((c) => c.key))].sort();

  const v2 = await run(ghPr(t, '2.108.0'), ghRoutes('2.108.0'), ghRecorded());
  log.expect('gh 2.108.0: exit 0', v2.res.exitCode === 0, show(v2));
  log.expect('gh 2.108.0 reads the cli/cli repository advisories', requests(v2, 'repo:cli/cli').length >= 1, show(v2));
  log.expect(
    'gh 2.108.0 requests go and github.com/cli/cli with and without /v2',
    JSON.stringify(globalKeys(v2)) === JSON.stringify(['global:go:github.com/cli/cli', 'global:go:github.com/cli/cli/v2']),
    show(v2),
  );
  log.expect(
    'every global request asks for type=reviewed',
    v2.adv.filter((c) => c.key.startsWith('global:')).every((c) => c.type === 'reviewed'),
    show(v2),
  );

  const v3 = await run(ghPr(t, '3.0.0'), ghRoutes('3.0.0'), ghRecorded());
  log.expect('gh 3.0.0: exit 0', v3.res.exitCode === 0, show(v3));
  log.expect(
    'gh 3.0.0 requests go and github.com/cli/cli with and without /v3 (the new version major)',
    JSON.stringify(globalKeys(v3)) === JSON.stringify(['global:go:github.com/cli/cli', 'global:go:github.com/cli/cli/v3']),
    show(v3),
  );
  log.done();
});

test('REQ-BLD-277 dependency-gate passes an npm re-pin to 11.8.0, the recorded GHSA-3966-f6p6-2qr9 (<= 11.8.0) being withdrawn, reading npm/cli and the reviewed global list for npm and npm', async (t) => {
  // Hand-checked against the recording (S29): the withdrawn advisory whose range holds 11.8.0.
  const withdrawnAdv = recordedOne('global:npm:npm', 'GHSA-3966-f6p6-2qr9');
  assert.deepEqual(entriesOf(withdrawnAdv), [['npm', '<= 11.8.0', null]]);
  assert.equal(typeof withdrawnAdv.withdrawn_at, 'string');
  const ctx = makeRepo(
    t,
    {
      'package.json': packageJson('11.7.0'),
      '.github/tool-pins.json': pins((p) => Object.assign(p.npm, { version: '11.7.0', approvedLine: 11 })),
    },
    {
      'package.json': packageJson('11.8.0'),
      '.github/tool-pins.json': pins((p) => Object.assign(p.npm, { version: '11.8.0', approvedLine: 11 })),
    },
  );
  const routes: Routes = { [`${NPM}/npm`]: { body: { name: 'npm', time: { '11.7.0': OLD, '11.8.0': D40 }, versions: {} } } };
  const r = await run(ctx, routes, recordedSources('repo:npm/cli', 'global:npm:npm'));
  assert.equal(r.res.exitCode, 0, show(r));
  assert.ok(requests(r, 'repo:npm/cli').length >= 1, show(r));
  assert.ok(requests(r, 'global:npm:npm').length >= 1, show(r));
});

test('REQ-BLD-277 dependency-gate reads the nodejs/node and python/cpython repository advisories for a Node and a Python pin change and sends no global request for either', async (t) => {
  const ctx = makeRepo(
    t,
    {},
    {
      '.node-version': '26.15.1\n',
      '.python-version': '3.15.4\n',
      '.github/tool-pins.json': pins((p) => {
        p.node.current = '26.15.1';
        p.python.version = '3.15.4';
      }),
    },
  );
  const routes: Routes = {
    'https://nodejs.org/dist/index.json': { body: [{ version: 'v26.15.1', date: '2026-11-03', security: false }] },
    [`${GH}/repos/nodejs/node/releases/tags/v26.15.1`]: { body: { tag_name: 'v26.15.1', published_at: D40 } },
    [`${GH}/repos/python/cpython/git/ref/tags/v3.15.4`]: { body: { object: { type: 'tag', url: `${GH}/repos/python/cpython/git/tags/t1` } } },
    [`${GH}/repos/python/cpython/git/tags/t1`]: { body: { tagger: { date: D40 } } },
    'https://www.python.org/api/v2/downloads/release/?name=Python+3.15.4': { body: [{ name: 'Python 3.15.4', release_date: D40 }] },
  };
  const r = await run(ctx, routes, recordedSources('repo:nodejs/node', 'repo:python/cpython'));
  assert.equal(r.res.exitCode, 0, show(r));
  assert.ok(requests(r, 'repo:nodejs/node').length >= 1, show(r));
  assert.ok(requests(r, 'repo:python/cpython').length >= 1, show(r));
  assert.deepEqual(
    r.adv.filter((c) => c.key.startsWith('global:')).map((c) => c.url),
    [],
    show(r),
  );
});

test('REQ-BLD-277 dependency-gate exits 1 for a github/codeql-action re-pin to v4.39.5, 10 days old and again 40 days old, naming the pin, the version, GHSA-r4rr-x8p7-qv2x and the range >= 4.0.0 and < 4.39.7, both in rejected-value form, and the remedy to pin a release outside the range', async (t) => {
  const log = caseLog();
  const ctx = cqlPr(t, CQL.v4395);
  for (const [label, published] of [
    ['10 days old', D10],
    ['40 days old', D40],
  ]) {
    const r = await run(ctx, cqlRoutes({ 'v4.39.5': published }), cqlRecorded());
    log.expect(label, r.res.exitCode === 1 && covers277(r, 'github/codeql-action', '4.39.5', GHSA_R4RR, R4RR_V4_RANGE), show(r));
  }
  log.done();
});

test('REQ-BLD-277 dependency-gate reads >= 3.26.11 and <= 3.28.2, or >= 2.26.11 and < 3 as two alternatives and a one-part bound with its missing parts as 0: v3.28.1 and v2.27.0 exit 1 (one alternative each) and v3.0.0 passes, lying outside < 3', async (t) => {
  // Hand-checked against the recording (S27): the range with two alternatives. Only this advisory is served, so that v3.0.0 meets no other entry.
  const vqf5 = recordedOne(CQL_REPO, 'GHSA-vqf5-2xx6-9wfm');
  const range = '>= 3.26.11 and <= 3.28.2, or >= 2.26.11 and < 3';
  assert.deepEqual(entriesOf(vqf5)[0], ['github/codeql-action', range, '3.28.3']);
  const log = caseLog();
  const sources: AdvSources = { [CQL_REPO]: [vqf5] };
  for (const [rel, version] of [
    [CQL.v3281, '3.28.1'],
    [CQL.v2270, '2.27.0'],
  ] as const) {
    const r = await run(cqlPr(t, rel), cqlRoutes(), sources);
    log.expect(`${rel.tag}: exit 1`, r.res.exitCode === 1 && covers277(r, 'github/codeql-action', version, 'GHSA-vqf5-2xx6-9wfm', range), show(r));
  }
  const outside = await run(cqlPr(t, CQL.v300), cqlRoutes(), sources);
  log.expect('v3.0.0: exit 0', outside.res.exitCode === 0, show(outside));
  log.done();
});

test('REQ-BLD-277 dependency-gate exits 1 for gh 2.105.0 inside the recorded <= v2.105.0 of GHSA-3j6c-526c-w465 and for gh 2.50.0 inside the recorded open range >= v2.49.0 of GHSA-fgw4-v983-mgp8, patched v2.67.0 and filed under the name gh', async (t) => {
  // Hand-checked against the recording (S29).
  assert.deepEqual(entriesOf(recordedOne('repo:cli/cli', 'GHSA-3j6c-526c-w465')), [['github.com/cli/cli/v2', '<= v2.105.0', 'v2.106.0']]);
  assert.deepEqual(entriesOf(recordedOne('repo:cli/cli', 'GHSA-fgw4-v983-mgp8')), [['gh', '>= v2.49.0', 'v2.67.0']]);
  const log = caseLog();
  const a = await run(ghPr(t, '2.105.0'), ghRoutes('2.105.0'), ghRecorded());
  log.expect('gh 2.105.0', a.res.exitCode === 1 && covers277(a, /\bgh\b/, '2.105.0', 'GHSA-3j6c-526c-w465', '<= v2.105.0'), show(a));
  const b = await run(ghPr(t, '2.50.0'), ghRoutes('2.50.0'), ghRecorded());
  log.expect('gh 2.50.0', b.res.exitCode === 1 && covers277(b, /\bgh\b/, '2.50.0', 'GHSA-fgw4-v983-mgp8', '>= v2.49.0'), show(b));
  log.done();
});

test('REQ-BLD-277 dependency-gate ends an open range below the lowest patched version above its lower bound and keeps it open otherwise: gh 2.108.0 fails under >= v2.10.0 with no patched version and under >= v2.49.0 patched v2.40.0, gh 2.50.0 fails under >= 2.0.0 patched "2.63.1, 3.0.1" and gh 2.108.0 passes under that entry', async (t) => {
  const log = caseLog();
  const ID = 'GHSA-aaaa-bbbb-cccc';
  // Synthetic repository advisories for cli/cli, each served alone.
  const one = (range: string, patched: string | null): AdvSources => ({
    'repo:cli/cli': [repoAdv(ID, [repoVuln('github.com/cli/cli/v2', 'go', range, patched)])],
  });
  const [at2108, at250] = [ghPr(t, '2.108.0'), ghPr(t, '2.50.0')];

  const noPatch = await run(at2108, ghRoutes('2.108.0'), one('>= v2.10.0', null));
  log.expect(
    '>= v2.10.0 with no patched version stays open',
    noPatch.res.exitCode === 1 && covers277(noPatch, /\bgh\b/, '2.108.0', ID, '>= v2.10.0'),
    show(noPatch),
  );

  const below = await run(at2108, ghRoutes('2.108.0'), one('>= v2.49.0', 'v2.40.0'));
  log.expect(
    '>= v2.49.0 patched v2.40.0 (at or below the lower bound) stays open',
    below.res.exitCode === 1 && covers277(below, /\bgh\b/, '2.108.0', ID, '>= v2.49.0'),
    show(below),
  );

  const list = await run(at250, ghRoutes('2.50.0'), one('>= 2.0.0', '2.63.1, 3.0.1'));
  log.expect('>= 2.0.0 patched "2.63.1, 3.0.1" covers 2.50.0', list.res.exitCode === 1 && covers277(list, /\bgh\b/, '2.50.0', ID, '>= 2.0.0'), show(list));
  const lowest = await run(at2108, ghRoutes('2.108.0'), one('>= 2.0.0', '2.63.1, 3.0.1'));
  log.expect('>= 2.0.0 patched "2.63.1, 3.0.1" ends below 2.63.1, the lowest: 2.108.0 passes', lowest.res.exitCode === 0, show(lowest));
  log.done();
});

test('REQ-BLD-277 dependency-gate exits 1 for the zizmor CLI at 1.27.0 under the recorded GHSA-f42p-wjw5-97qh, written =1.27.0 in the zizmorcore/zizmor repository list and = 1.27.0 in the reviewed global list for pip and zizmor', async (t) => {
  // Hand-checked against the recording: the same advisory, with and without a space after the comparator.
  const [ZIZ_REPO, ZIZ_GLOBAL, ID] = ['repo:zizmorcore/zizmor', 'global:pip:zizmor', 'GHSA-f42p-wjw5-97qh'];
  assert.deepEqual(entriesOf(recordedOne(ZIZ_REPO, ID)), [['zizmor', '=1.27.0', '1.28.0']]);
  assert.deepEqual(entriesOf(recordedOne(ZIZ_GLOBAL, ID)), [['zizmor', '= 1.27.0', '1.28.0']]);
  const ctx = makeRepo(
    t,
    {},
    {
      '.github/workflows/ci.yml': ciYml({ zizmorCli: '1.27.0' }),
      '.github/tool-pins.json': pins((p) => {
        p.actions.zizmor.version = '1.27.0';
      }),
    },
  );
  const routes: Routes = {
    [`${GH}/repos/zizmorcore/zizmor-action/tags?per_page=100`]: { body: [{ name: 'v0.8.1', commit: { sha: ZIZ_OLD } }] },
    [`${GH}/repos/zizmorcore/zizmor-action/releases/tags/v0.8.1`]: { body: { tag_name: 'v0.8.1', published_at: OLD } },
    [`${GH}/repos/zizmorcore/zizmor-action/contents/support/locks?ref=${ZIZ_OLD}`]: { body: [{ name: 'zizmor-1.27.0.txt' }] },
    'https://pypi.org/pypi/zizmor/1.27.0/json': { body: { urls: [{ upload_time_iso_8601: OLD }] } },
  };
  const log = caseLog();
  const cases: Array<[string, AdvSources, string[]]> = [
    ['both recorded lists', recordedSources(ZIZ_REPO, ZIZ_GLOBAL), ['=1.27.0', '= 1.27.0']],
    ['the repository list alone', recordedSources(ZIZ_REPO), ['=1.27.0']],
    ['the reviewed global list alone', recordedSources(ZIZ_GLOBAL), ['= 1.27.0']],
  ];
  for (const [label, sources, ranges] of cases) {
    const r = await run(ctx, routes, sources);
    log.expect(label, r.res.exitCode === 1 && ranges.some((range) => covers277(r, /\bzizmor\b/, '1.27.0', ID, range)), show(r));
  }
  log.done();
});

test('REQ-BLD-277 dependency-gate exits 1 for a github/codeql-action re-pin to v4.39.8 that a reviewed global entry (type reviewed, no state field) covers with >= 4.39.0, < 4.39.9', async (t) => {
  // Synthetic: a reviewed global advisory in the upstream shape; the repository list stays the recording, which does not cover v4.39.8.
  const reviewed = globalAdv('GHSA-aaaa-bbbb-cccc', [globalVuln('github/codeql-action', 'actions', '>= 4.39.0, < 4.39.9', '4.39.9')]);
  assert.equal(Object.hasOwn(reviewed, 'state'), false);
  const r = await run(cqlPr(t, CQL.v4398), cqlRoutes(), { [CQL_REPO]: recorded(CQL_REPO), [CQL_GLOBAL]: [reviewed] });
  assert.equal(r.res.exitCode, 1, show(r));
  assert.ok(covers277(r, 'github/codeql-action', '4.39.8', 'GHSA-aaaa-bbbb-cccc', '>= 4.39.0, < 4.39.9'), show(r));
});

test('REQ-BLD-277 dependency-gate exits 1 for github/codeql-action v4.39.5 when the covering entry is served on the second page of the repository list, when its package.name reads GitHub/CodeQL-Action, and naming each identifier when two entries cover the version', async (t) => {
  const log = caseLog();
  const ctx = cqlPr(t, CQL.v4395);
  const r4rr = recordedOne(CQL_REPO, GHSA_R4RR);
  const named = (r: Run, id: string, range: string): boolean => covers277(r, 'github/codeql-action', '4.39.5', id, range);

  // The first page holds only the recorded advisories of other releases and products; its Link header leads to the advisory.
  const firstPage = recorded(CQL_REPO).filter((a) => a.ghsa_id !== GHSA_R4RR);
  const paged = await run(ctx, cqlRoutes(), { [CQL_REPO]: { pages: [firstPage, [r4rr]] } });
  log.expect('the covering entry on page 2', paged.res.exitCode === 1 && named(paged, GHSA_R4RR, R4RR_V4_RANGE), show(paged));
  log.expect('page 2 of the repository list is requested once', requests(paged, CQL_REPO).filter((c) => c.page === 2).length === 1, show(paged));

  // Synthetic edit of the recording: the package name in another case.
  const cased: Advisory = { ...r4rr, vulnerabilities: r4rr.vulnerabilities.map((v) => ({ ...v, package: { ...v.package, name: 'GitHub/CodeQL-Action' } })) };
  const byCase = await run(ctx, cqlRoutes(), { [CQL_REPO]: [cased] });
  log.expect('package.name GitHub/CodeQL-Action', byCase.res.exitCode === 1 && named(byCase, GHSA_R4RR, R4RR_V4_RANGE), show(byCase));

  // Synthetic: a second advisory whose entry also covers 4.39.5.
  const second = repoAdv('GHSA-aaaa-bbbb-cccc', [cqlVuln('= 4.39.5', '4.39.6')]);
  const two = await run(ctx, cqlRoutes(), { [CQL_REPO]: [r4rr, second] });
  log.expect(
    'two covering entries, each identifier named',
    two.res.exitCode === 1 && named(two, GHSA_R4RR, R4RR_V4_RANGE) && named(two, 'GHSA-aaaa-bbbb-cccc', '= 4.39.5'),
    show(two),
  );
  log.done();
});

test('REQ-BLD-277 dependency-gate prints the identifier of a covering entry only in rejected-value form: GHSA-aaaa-bbbb-cccc](https://example.invalid), that text followed by a #, a line break and ##[error], and a missing ghsa_id as the bare word absent', async (t) => {
  const log = caseLog();
  const ctx = cqlPr(t, CQL.v4395);
  const LINKED = 'GHSA-aaaa-bbbb-cccc](https://example.invalid)';
  // A `#` and a line break make the raw text and its rejected-value form differ.
  const HOSTILE = `${LINKED}#\n##[error]injected`;
  assert.equal(rejectedForm(LINKED), `"${LINKED}"`);
  assert.equal(rejectedForm(HOSTILE), `"${LINKED}\\u0023\\n\\u0023\\u0023[error]injected"`);
  // Synthetic repository advisories, each the only one served; the entry covers 4.39.5.
  const covering = (ghsaId: string): Advisory => repoAdv(ghsaId, [cqlVuln(R4RR_V4_RANGE, '4.39.7')]);
  const { ghsa_id: _omit, ...noId } = covering('unused');
  const cases: Array<[string, Advisory, unknown]> = [
    ['ghsa_id with Markdown link syntax', covering(LINKED), LINKED],
    ['ghsa_id with a #, a line break and ##[error]', covering(HOSTILE), HOSTILE],
    ['no ghsa_id', noId as Advisory, undefined],
  ];
  for (const [label, advisory, ghsaId] of cases) {
    const r = await run(ctx, cqlRoutes(), { [CQL_REPO]: [advisory] });
    log.expect(
      `${label}: exit 1 naming the identifier as ${rejectedForm(ghsaId)}`,
      r.res.exitCode === 1 && covers277(r, 'github/codeql-action', '4.39.5', ghsaId, R4RR_V4_RANGE),
      show(r),
    );
    // Outside its rejected-value form the raw identifier appears nowhere, and no line carries the line break or the workflow command.
    const bare = r.res.violations.map((v) => (ghsaId === undefined ? v : v.replaceAll(rejectedForm(ghsaId), '')));
    log.expect(
      `${label}: the raw identifier appears only in rejected-value form`,
      bare.every((v) => !v.includes('](https://example.invalid)') && !v.includes('##[error]') && !v.includes('\n')),
      show(r),
    );
  }
  log.done();
});

test('REQ-BLD-277 dependency-gate exits 1 naming the identifier and the raw text in rejected-value form when a counted entry cannot be read: the range >= 4.0.0 and < 4.40.0.1, and the open range >= 4.0.0 whose patched text reads 4.39.7 (hotfix)', async (t) => {
  const log = caseLog();
  const ctx = cqlPr(t, CQL.v4395);
  const ID = 'GHSA-aaaa-bbbb-cccc';
  // Synthetic repository advisories, each the only one served.
  const cases: Array<[string, Vuln, string]> = [
    ['a four-part bound', cqlVuln('>= 4.0.0 and < 4.40.0.1', '4.40.1'), '>= 4.0.0 and < 4.40.0.1'],
    ['a patched text that ends no alternative', cqlVuln('>= 4.0.0', '4.39.7 (hotfix)'), '4.39.7 (hotfix)'],
  ];
  for (const [label, vuln, raw] of cases) {
    const r = await run(ctx, cqlRoutes(), { [CQL_REPO]: [repoAdv(ID, [vuln])] });
    log.expect(`${label}: exit 1 naming ${ID} and ${rejectedForm(raw)}`, r.res.exitCode === 1 && unreadable277(r, ID, raw), show(r));
  }
  log.done();
});

test('REQ-BLD-277 dependency-gate exits 2 naming the endpoint and the status when either advisory source returns HTTP 500 on all four attempts, and after one request when either returns HTTP 404', async (t) => {
  const log = caseLog();
  const ctx = cqlPr(t, CQL.v4397);
  const endpoints: Array<[string, string, string]> = [
    ['the repository list', CQL_REPO, `${GH}/repos/github/codeql-action/security-advisories`],
    ['the reviewed global list', CQL_GLOBAL, `${GH}/advisories`],
  ];
  for (const [label, key, endpoint] of endpoints) {
    for (const [status, attempts] of [
      [500, 4],
      [404, 1],
    ]) {
      const r = await run(ctx, cqlRoutes(), { ...cqlRecorded(), [key]: httpStatus(status) });
      log.expect(
        `${label} HTTP ${status}: exit 2 naming ${endpoint} and ${status}`,
        r.res.exitCode === 2 && r.res.violations.some((v) => v.includes(endpoint) && v.includes(String(status))),
        show(r),
      );
      log.expect(`${label} HTTP ${status}: ${attempts} request(s)`, requests(r, key).length === attempts, show(r));
    }
  }
  log.done();
});

test('REQ-BLD-277 dependency-gate exits 2 naming the endpoint and HTTP 404, unretried, when the cli/cli repository list of a changed gh pin returns HTTP 404, also in a pull request that moves a 10-day-old version-scoped package whose packument names cli/cli', async (t) => {
  const log = caseLog();
  // Synthetic: a package whose packument names the gh pin's own repository, held under a version-scoped entry, and its feeds.
  const PKG = 'synthetic-gh-kit';
  const endpoint = `${GH}/repos/cli/cli/security-advisories`;
  const scoped = (p: PinsDoc): void => {
    p.approvedPackages[PKG] = { record: REC('gh'), versions: ['1.4.0'], reason: 'D2f16-014' };
  };
  const base: Files = { '.github/tool-pins.json': pins(scoped), 'package-lock.json': lock({ [PKG]: '1.4.0' }) };
  const headPins = pins((p) => {
    scoped(p);
    p.tools.gh.version = '2.108.0';
  });
  const routes: Routes = {
    ...ghRoutes('2.108.0'),
    [`${NPM}/${PKG}`]: packument(PKG, 'cli/cli', { '1.4.0': OLD, '1.4.1': D10 }),
    [OSV]: { body: { vulns: [] } },
  };
  const sources: AdvSources = { 'repo:cli/cli': httpStatus(404) };
  // REQ-BLD-277: "a request that fails follows REQ-BLD-233's retries and exit 2, an HTTP 404 exiting 2 unretried"; REQ-BLD-233's
  // exit 2 names the endpoint and the HTTP status.
  const exits2 = (r: Run): boolean => r.res.exitCode === 2 && r.res.violations.some((v) => v.includes(endpoint) && v.includes('404'));

  const pinAlone = await run(makeRepo(t, base, { '.github/tool-pins.json': headPins }), routes, sources);
  log.expect(`the gh pin alone: exit 2 naming ${endpoint} and 404`, exits2(pinAlone), show(pinAlone));
  log.expect('the gh pin alone: one request for the repository list', requests(pinAlone, 'repo:cli/cli').length === 1, show(pinAlone));

  // The lockfile entry is read first and, as a fast-track candidate, asks for the same repository list (REQ-BLD-275). What that
  // read makes of the HTTP 404 does not change the pin's own read: the pin's repository list is absent, so the gate exits 2.
  const bothCtx = makeRepo(t, base, { '.github/tool-pins.json': headPins, 'package-lock.json': lock({ [PKG]: '1.4.1' }) });
  const both = await run(bothCtx, routes, sources);
  log.expect(`the gh pin beside the package move: exit 2 naming ${endpoint} and 404`, exits2(both), show(both));
  // Unretried and read once: the two reads share the list, so exactly one request, where a retried read would send four.
  log.expect('the gh pin beside the package move: one request for the repository list', requests(both, 'repo:cli/cli').length === 1, show(both));
  // RFC-0005 REQ-HRN-071: the run fails on that endpoint, so no warning on standard error tells the operator that no action is
  // needed for it; the exit 2 line on standard error names the endpoint and the status.
  const cli = await runCli(bothCtx, routes, sources);
  log.expect(
    `the gh pin beside the package move (CLI): exit 2 and a stderr line naming ${endpoint} and 404`,
    cli.code === 2 && cli.err.some((line) => !line.includes('warning:') && line.includes(endpoint) && /\b404\b/.test(line)),
    showCli(cli),
  );
  log.expect(
    `the gh pin beside the package move (CLI): no dependency-gate: warning: line names ${endpoint}`,
    !cli.err.some((line) => line.startsWith('dependency-gate: warning:') && line.includes(endpoint)),
    showCli(cli),
  );
  log.expect(
    'the gh pin beside the package move (CLI): one request for the repository list',
    cli.calls.filter((u) => new URL(u).pathname === '/repos/cli/cli/security-advisories').length === 1,
    showCli(cli),
  );
  log.done();
});

test('REQ-BLD-277 dependency-gate exits 2 naming the endpoint and the bound of 100 pages when the repository list or the reviewed global list keeps answering a Link rel="next" header past its 100th page', async (t) => {
  const log = caseLog();
  const ctx = cqlPr(t, CQL.v4397);
  const endpoints: Array<[string, string, string]> = [
    ['the repository list', CQL_REPO, `${GH}/repos/github/codeql-action/security-advisories`],
    ['the reviewed global list', CQL_GLOBAL, `${GH}/advisories`],
  ];
  for (const [label, key, endpoint] of endpoints) {
    // Synthetic: 150 empty pages, each but the last sent with a Link rel="next" header. No request sleeps or is retried.
    const r = await run(ctx, cqlRoutes(), { ...cqlRecorded(), [key]: { pages: Array.from({ length: 150 }, () => []) } });
    // RFC-0005 REQ-HRN-071: a validator that refuses input (a list it stops reading) reports the item and the reason; the exit 2
    // and the endpoint follow REQ-BLD-277's failed request (REQ-BLD-233).
    log.expect(
      `${label}: exit 2 naming ${endpoint} and 100 pages`,
      r.res.exitCode === 2 && r.res.violations.some((v) => v.includes(endpoint) && /\b100 pages\b/.test(v)),
      show(r),
    );
  }
  log.done();
});

test('REQ-BLD-277 dependency-gate exits 2 naming the endpoint when the repository list or the reviewed global list answers HTTP 200 with a JSON object in place of an array', async (t) => {
  const log = caseLog();
  const ctx = cqlPr(t, CQL.v4397);
  const endpoints: Array<[string, string, string]> = [
    ['the repository list', CQL_REPO, `${GH}/repos/github/codeql-action/security-advisories`],
    ['the reviewed global list', CQL_GLOBAL, `${GH}/advisories`],
  ];
  for (const [label, key, endpoint] of endpoints) {
    // Synthetic: an object body where upstream sends an array of advisories.
    const r = await run(ctx, cqlRoutes(), { ...cqlRecorded(), [key]: { body: { message: 'synthetic object body' } } });
    // RFC-0005 REQ-HRN-071: the report names the item (the endpoint) and the reason (the body is no array).
    log.expect(
      `${label}: exit 2 naming ${endpoint} and the array`,
      r.res.exitCode === 2 && r.res.violations.some((v) => v.includes(endpoint) && /array/i.test(v)),
      show(r),
    );
  }
  log.done();
});

test('REQ-BLD-277 dependency-gate exits 2 naming the endpoint when the first page of the repository list links to a next page on another host, printing that URL only in rejected-value form and sending no request to that host', async (t) => {
  const log = caseLog();
  const ctx = cqlPr(t, CQL.v4397);
  const endpoint = `${GH}/repos/github/codeql-action/security-advisories`;
  // Synthetic next URLs: another host (with a # and a vertical bar, which the rejected-value form escapes) and a host that only
  // begins with api.github.com.
  const cases: Array<[string, string]> = [
    ['another host', 'https://advisories.example.invalid/next?page=2#a|b'],
    ['a host that begins with api.github.com', 'https://api.github.com.example.invalid/advisories?page=2'],
  ];
  for (const [label, next] of cases) {
    const r = await run(ctx, cqlRoutes(), { ...cqlRecorded(), [CQL_REPO]: { body: [], headers: { link: `<${next}>; rel="next"` } } });
    // RFC-0005 REQ-HRN-071 (the report names the item and the reason) and REQ-BLD-270's rejected-value form for every
    // upstream-derived string a line prints.
    log.expect(
      `${label}: exit 2 naming ${endpoint} and the URL as ${rejectedForm(next)}`,
      r.res.exitCode === 2 && r.res.violations.some((v) => v.includes(endpoint) && v.includes(rejectedForm(next))),
      show(r),
    );
    const bare = r.res.violations.map((v) => v.replaceAll(rejectedForm(next), ''));
    log.expect(
      `${label}: the URL appears only in rejected-value form`,
      bare.every((v) => !v.includes('example.invalid')),
      show(r),
    );
    // The token and the advisory reads stay on api.github.com: the linked host is never asked.
    log.expect(
      `${label}: no request is sent to the linked host`,
      r.calls.every((u) => !u.includes('example.invalid')),
      show(r),
    );
  }
  log.done();
});

test('REQ-BLD-277 dependency-gate exits 1 naming the pin, the version in rejected-value form and the remedy for a gh re-pin to 2.108.0.1, a version it cannot compare with the range of a counted entry, and passes that re-pin when no entry counts', async (t) => {
  const log = caseLog();
  const VERSION = '2.108.0.1';
  const ctx = ghPr(t, VERSION);
  // Synthetic repository advisories for cli/cli, each served alone: an entry filed under the pin's module path, which counts, and
  // the same entry filed under another package, which does not.
  const one = (name: string): AdvSources => ({ 'repo:cli/cli': [repoAdv('GHSA-aaaa-bbbb-cccc', [repoVuln(name, 'go', '>= v2.10.0', 'v2.106.0')])] });

  const counted = await run(ctx, ghRoutes(VERSION), one('github.com/cli/cli'));
  // RFC-0005 REQ-HRN-071 (the report names the item, the reason and the action), REQ-BLD-270's rejected-value form and D40ff-008
  // (the remedy and the rerun of pr.yml).
  log.expect(
    `a counted entry: exit 1 naming gh, ${rejectedForm(VERSION)} and the remedy`,
    counted.res.exitCode === 1 &&
      counted.res.violations.some((v) => has(v, /\bgh\b/) && v.includes(rejectedForm(VERSION)) && /remediation/i.test(v) && v.includes('pr.yml')),
    show(counted),
  );
  // REQ-BLD-277 blocks a version that a counted entry covers; with no counted entry there is nothing to compare the version with.
  const uncounted = await run(ctx, ghRoutes(VERSION), one('github.com/another/tool'));
  log.expect('no counted entry: exit 0', uncounted.res.exitCode === 0, show(uncounted));
  log.done();
});

// ---- REQ-BLD-277 property (REQ-BLD-236). The generator holds each range as structured bounds and writes it as text; the oracle
// compares the structured bounds and never reads the text, so it is independent of any reader.
type Ver = { nums: [number, number, number]; pre: Array<string | number> };
type Cmp = { op: '<' | '<=' | '>' | '>=' | '='; v: Ver };
type Coverage = 'covers' | 'outside' | 'unreadable';
type PropCase = { kind: string; entry: Record<string, unknown>; version: string; expected: Coverage };

/** SemVer order over structured versions: numeric parts, then a pre-release below its release, identifiers compared as SemVer compares them. */
function compareVer(a: Ver, b: Ver): number {
  for (let i = 0; i < 3; i += 1) if (a.nums[i] !== b.nums[i]) return a.nums[i] - b.nums[i];
  if (a.pre.length === 0 || b.pre.length === 0) return (a.pre.length === 0 ? 1 : 0) - (b.pre.length === 0 ? 1 : 0);
  for (let i = 0; i < Math.min(a.pre.length, b.pre.length); i += 1) {
    const [x, y] = [a.pre[i], b.pre[i]];
    if (x === y) continue;
    if (typeof x === 'number' && typeof y === 'number') return x - y;
    if (typeof x === 'number') return -1;
    if (typeof y === 'number') return 1;
    return x < y ? -1 : 1;
  }
  return a.pre.length - b.pre.length;
}
const holds = (c: Cmp, v: Ver): boolean => {
  const d = compareVer(v, c.v);
  return c.op === '<' ? d < 0 : c.op === '<=' ? d <= 0 : c.op === '>' ? d > 0 : c.op === '>=' ? d >= 0 : d === 0;
};
/** The row's cover rule over structured bounds: an alternative with no upper bound ends below the lowest patched version above its lower bound. */
function oracleCovers(alts: Cmp[][], patched: Ver[], v: Ver): boolean {
  return alts.some((alt) => {
    if (!alt.every((c) => holds(c, v))) return false;
    if (alt.some((c) => c.op === '<' || c.op === '<=' || c.op === '=')) return true;
    const lower = alt.find((c) => c.op === '>' || c.op === '>=') as Cmp;
    const end = patched.filter((p) => compareVer(p, lower.v) > 0).sort(compareVer)[0];
    return end === undefined || compareVer(v, end) < 0;
  });
}

const PROP_VALID = 240;
const PRE_RELEASES: Array<Array<string | number>> = [['alpha'], ['beta', 1], ['beta', 2], ['beta', 9], ['beta', 10], ['rc', 1], [0]];
const BAD_PATCHED = (p: string): string[] => [`${p} (hotfix)`, `~${p}`, `>=${p}`];

/** Generates the property inputs from `seed`: PROP_VALID readable entries with their expected cover result, then the malformed ones. */
function generateCases(seed: number): { cases: PropCase[]; classes: Record<string, number> } {
  const rnd = createPrng(seed);
  const pick = <T>(items: readonly T[]): T => items[Math.floor(rnd() * items.length)];
  const classes: Record<string, number> = {
    covers: 0,
    outside: 0,
    preReleaseBound: 0,
    onBound: 0,
    openRange: 0,
    alternatives: 0,
    shortBound: 0,
    preReleaseOrder: 0,
    lowestPatched: 0,
  };
  const ver = (pre = false): Ver => ({
    nums: [pick([0, 1, 2, 3]), pick([0, 1, 2, 9, 10]), pick([0, 1, 2, 9, 10, 11])],
    pre: pre ? pick(PRE_RELEASES) : [],
  });
  const full = (v: Ver): string => `${v.nums.join('.')}${v.pre.length > 0 ? `-${v.pre.join('.')}` : ''}`;
  /** A bound as text: an optional v, and a release whose last parts are 0 sometimes written with two parts or one. */
  const boundText = (v: Ver): string => {
    let text = full(v);
    if (v.pre.length === 0 && v.nums[2] === 0 && rnd() < 0.4) {
      text = v.nums[1] === 0 && rnd() < 0.5 ? String(v.nums[0]) : `${v.nums[0]}.${v.nums[1]}`;
      classes.shortBound += 1;
    }
    return `${rnd() < 0.25 ? 'v' : ''}${text}`;
  };
  const cmpText = (c: Cmp): string => `${c.op}${rnd() < 0.8 ? ' ' : ''}${boundText(c.v)}`;
  const sorted = (a: Ver, b: Ver): [Ver, Ver] => (compareVer(a, b) <= 0 ? [a, b] : [b, a]);
  const alternative = (kind: 'closed' | 'upper' | 'exact' | 'open', pre: boolean): Cmp[] => {
    if (kind === 'closed') {
      const [lo, hi] = sorted(ver(pre), ver(pre && rnd() < 0.5));
      return [
        { op: pick(['>=', '>'] as const), v: lo },
        { op: pick(['<', '<='] as const), v: hi },
      ];
    }
    if (kind === 'upper') return [{ op: pick(['<', '<='] as const), v: ver(pre) }];
    if (kind === 'exact') return [{ op: '=', v: ver(pre) }];
    return [{ op: pick(['>=', '>'] as const), v: ver(pre) }];
  };
  const rangeText = (alts: Cmp[][]): string => alts.map((alt) => alt.map(cmpText).join(rnd() < 0.5 ? ' and ' : ', ')).join(', or ');
  /** An entry in the repository shape (free-text `patched_versions`) or the reviewed global shape (`first_patched_version`). */
  const entry = (range: string, patched: string[], repository: boolean): Record<string, unknown> => ({
    package: { ecosystem: 'actions', name: 'example/action' },
    vulnerable_version_range: range,
    ...(repository ? { patched_versions: patched.length > 0 ? patched.join(', ') : pick([null, '']) } : { first_patched_version: patched[0] ?? null }),
  });
  const cases: PropCase[] = [];

  for (let i = 0; i < PROP_VALID; i += 1) {
    // Each class is forced on a fixed share of the inputs, so every seed holds all of them.
    const pre = i % 5 === 0;
    const open = i % 3 === 0;
    const count = i % 6 === 1 ? 2 : i % 12 === 2 ? 3 : 1;
    const alts: Cmp[][] = [];
    for (let k = 0; k < count; k += 1) alts.push(alternative(open && k === 0 ? 'open' : pick(['closed', 'closed', 'upper', 'exact'] as const), pre));
    const repository = rnd() < 0.5;
    const patched = Array.from({ length: repository ? pick([0, 1, 2]) : pick([0, 1]) }, () => ver(rnd() < 0.15));
    const bounds = [...alts.flat().map((c) => c.v), ...patched];
    const onBound = i % 4 === 0 || rnd() < 0.3;
    const version = onBound ? pick(bounds) : ver(rnd() < 0.2);
    const expected: Coverage = oracleCovers(alts, patched, version) ? 'covers' : 'outside';
    classes[expected] += 1;
    if (pre) classes.preReleaseBound += 1;
    if (onBound) classes.onBound += 1;
    if (open) classes.openRange += 1;
    if (count > 1) classes.alternatives += 1;
    cases.push({
      kind: 'readable',
      entry: entry(
        rangeText(alts),
        patched.map((p) => `${rnd() < 0.25 ? 'v' : ''}${full(p)}`),
        repository,
      ),
      version: full(version),
      expected,
    });
  }

  // Pre-release order: a bound and a version with the same numeric parts that differ only in their pre-release, or in having one
  // (0.9.0-beta.9 below 0.9.0-beta.10, and both below 0.9.0).
  const preChoices: Array<Array<string | number>> = [[], ...PRE_RELEASES];
  for (let i = 0; i < 24; i += 1) {
    const nums = ver().nums;
    const boundPre = pick(preChoices);
    const alts: Cmp[][] = [[{ op: pick(['<', '<=', '>', '>=', '='] as const), v: { nums, pre: boundPre } }]];
    const version: Ver = { nums, pre: pick(preChoices.filter((p) => p !== boundPre)) };
    const expected: Coverage = oracleCovers(alts, [], version) ? 'covers' : 'outside';
    classes.preReleaseOrder += 1;
    cases.push({ kind: 'pre-release order', entry: entry(rangeText(alts), [], true), version: full(version), expected });
  }
  // Several patched versions above an open range's lower bound, listed in either order: the range ends below the lowest of them.
  for (let i = 0; i < 20; i += 1) {
    const lower = ver();
    const [major, minor, patch] = lower.nums;
    const lowest: Ver = { nums: [major, minor, patch + 2], pre: [] };
    const highest: Ver = { nums: [major, minor + 1 + (i % 2), 0], pre: [] };
    const version: Ver = [{ nums: [major, minor, patch + 1], pre: [] } as Ver, lowest, { nums: [major, minor, patch + 3], pre: [] } as Ver, highest][i % 4];
    const alts: Cmp[][] = [[{ op: pick(['>=', '>'] as const), v: lower }]];
    const expected: Coverage = oracleCovers(alts, [lowest, highest], version) ? 'covers' : 'outside';
    classes.lowestPatched += 1;
    cases.push({
      kind: 'open range with two patched versions',
      entry: entry(rangeText(alts), (i % 8 < 4 ? [highest, lowest] : [lowest, highest]).map(full), true),
      version: full(version),
      expected,
    });
  }

  // Malformed range texts: each is outside the row's reading (comparators <, <=, >, >= and = over versions of one to three
  // numeric parts, joined by `and` or a comma, with `, or` between alternatives), whatever the patched text says.
  const malformed: Array<(a: string, b: string) => string> = [
    (a, b) => `>= ${a} and < ${b}.1`,
    (a) => `< ${a}.0.1`,
    () => '< codeql-bundle-20210304',
    (a) => `~${a}`,
    (a) => `^${a}`,
    (a) => `>> ${a}`,
    (a) => `=> ${a}`,
    (a) => `!= ${a}`,
    (a, b) => `>= ${a} || < ${b}`,
    (a, b) => `>= ${a} < ${b}`,
    (a, b) => `>= ${a} and < ${b} (hotfix)`,
    () => '*',
    () => '>= ',
    (a) => `>= ${a}, or `,
  ];
  for (let i = 0; i < 42; i += 1) {
    const [a, b] = sorted(ver(), ver());
    cases.push({
      kind: 'malformed range',
      entry: entry(malformed[i % malformed.length](full(a), full(b)), [full(ver())], rnd() < 0.5),
      version: full(ver()),
      expected: 'unreadable',
    });
  }
  // An open range whose patched text cannot be read: the patched version is needed to end the alternative, so the entry is unreadable.
  for (let i = 0; i < 18; i += 1) {
    const lower = ver();
    const above: Ver = { nums: [lower.nums[0], lower.nums[1], lower.nums[2] + 1 + (i % 3)], pre: [] };
    const bad = BAD_PATCHED(full(ver()))[i % 3];
    cases.push({
      kind: 'open range with an unreadable patched text',
      entry: { package: { ecosystem: 'actions', name: 'example/action' }, vulnerable_version_range: `>= ${full(lower)}`, patched_versions: bad },
      version: full(above),
      expected: 'unreadable',
    });
  }
  // A range whose every alternative has an upper bound needs no patched version, so an unreadable patched text changes nothing.
  for (let i = 0; i < 20; i += 1) {
    const alts = [alternative(pick(['closed', 'upper', 'exact'] as const), false)];
    const version = i % 2 === 0 ? pick(alts.flat().map((c) => c.v)) : ver();
    cases.push({
      kind: 'bounded range with an unreadable patched text',
      entry: {
        package: { ecosystem: 'actions', name: 'example/action' },
        vulnerable_version_range: rangeText(alts),
        patched_versions: BAD_PATCHED(full(ver()))[i % 3],
      },
      version: full(version),
      expected: oracleCovers(alts, [], version) ? 'covers' : 'outside',
    });
  }
  return { cases, classes };
}

test('REQ-BLD-277 property: over seeded generated range texts and versions the reader reports an entry as covering exactly when an independent comparison of the generated bounds does, and reports each malformed text as unreadable', () => {
  const DEFAULT_SEED = 0x277_0117;
  assertPropSeedContract(DEFAULT_SEED);
  const seed = resolvePropSeed(DEFAULT_SEED);
  const hint = seedHint(seed);
  const { cases, classes } = generateCases(seed);

  // The generator's own checks: at least 100 inputs, every applicable class present, and the oracle right on the test plan's cases.
  assert.ok(cases.length >= 100, `${cases.length} inputs ${hint}`);
  for (const [name, count] of Object.entries(classes)) assert.ok(count >= 10, `the generator wrote only ${count} inputs of class ${name} ${hint}`);
  const v = (a: number, b: number, c: number, ...pre: Array<string | number>): Ver => ({ nums: [a, b, c], pre });
  assert.equal(oracleCovers([[{ op: '<', v: v(3, 0, 0) }]], [], v(3, 0, 0)), false, '3.0.0 lies outside < 3');
  assert.equal(oracleCovers([[{ op: '<', v: v(3, 0, 0) }]], [], v(2, 27, 0)), true, '2.27.0 lies inside < 3');
  assert.equal(oracleCovers([[{ op: '>=', v: v(2, 10, 0) }]], [v(2, 106, 0)], v(2, 108, 0)), false, '>= 2.10.0 ends below its patched 2.106.0');
  assert.equal(oracleCovers([[{ op: '>=', v: v(2, 49, 0) }]], [v(2, 40, 0)], v(2, 108, 0)), true, 'a patched version at or below the lower bound ends nothing');
  const betaRange: Cmp[][] = [
    [
      { op: '>=', v: v(0, 9, 0, 'beta', 1) },
      { op: '<', v: v(0, 9, 0, 'beta', 4) },
    ],
  ];
  assert.equal(oracleCovers(betaRange, [], v(0, 9, 0, 'beta', 3)), true, '0.9.0-beta.3 lies inside >= 0.9.0-beta.1, < 0.9.0-beta.4');
  assert.equal(oracleCovers(betaRange, [], v(0, 9, 0)), false, '0.9.0 lies above 0.9.0-beta.4');
  assert.equal(compareVer(v(0, 9, 0, 'beta', 9), v(0, 9, 0, 'beta', 10)) < 0, true, 'beta.9 orders below beta.10');

  // The reader: tools/ci/src/dependency-gate.ts exports advisoryEntryCoverage(entry, version), which takes a vulnerabilities[] entry
  // as upstream sends it and a version, and returns 'covers', 'outside' or 'unreadable'.
  const reader = (gate as unknown as Record<string, unknown>).advisoryEntryCoverage;
  assert.equal(
    typeof reader,
    'function',
    "tools/ci/src/dependency-gate.ts exports no advisoryEntryCoverage(entry, version) returning 'covers', 'outside' or 'unreadable' (REQ-BLD-277)",
  );
  const read = reader as (entry: unknown, version: string) => unknown;
  const wrong = cases.flatMap((c, i) => {
    const got = read(structuredClone(c.entry), c.version);
    return got === c.expected
      ? []
      : [`input ${i} (${c.kind}): version ${c.version} against ${JSON.stringify(c.entry)}: expected ${c.expected}, got ${JSON.stringify(got)}`];
  });
  assert.equal(wrong.length, 0, `${wrong.length} of ${cases.length} inputs disagree ${hint}\n${wrong.slice(0, 8).join('\n')}`);
});
