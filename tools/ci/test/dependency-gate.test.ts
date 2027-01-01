// Offline unit tests for `npm run ci:dependency-gate`
// (RFC-0008 REQ-BLD-233, REQ-BLD-131, REQ-BLD-081, REQ-BLD-275; RFC-0004 REQ-SEC-199; D717a-013, D717a-014, D40ff-008, D65ce-018).

import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { test } from 'node:test';
import { type GateDeps, runDependencyGate } from '../src/dependency-gate.ts';

const [NOW, OLD_ISO, YOUNG_ISO] = [new Date('2026-12-13T12:00:00Z'), '2026-10-01T00:00:00Z', '2026-12-10T00:00:00Z'];
const [SHA_OLD, SHA_NEW] = ['1'.repeat(40), '2'.repeat(40)];
const [ZIZ_OLD, CQL_OLD, CQL_NEW] = ['45d7276c9ca790aabd705e31ca99c6185c3e76dd', '33d7b85da1a04171e211befe2c739303b9a4c066', '4'.repeat(40)];
const [NPM, GH, RAW] = ['https://registry.npmjs.org', 'https://api.github.com', 'https://raw.githubusercontent.com'];
const CLEAN_ENV = Object.fromEntries(Object.entries(process.env).filter(([k]) => !/^GIT_/i.test(k)));
const REC = (n: string): string => `docs/engineering/tool-evaluations/${n}.md`;
const lockJson = (directs: Record<string, string>, pkgs: Record<string, string>): string =>
  JSON.stringify({
    lockfileVersion: 3,
    packages: { '': { devDependencies: directs }, ...Object.fromEntries(Object.entries(pkgs).map(([k, v]) => [`node_modules/${k}`, { version: v }])) },
  });
const pack = (name: string, time: Record<string, string>, versions: Record<string, unknown> = {}, repo?: string): MockRoute => ({
  body: { name, time, versions, ...(repo ? { repository: repo } : {}) },
});
const ghsa = (name: string, patched: string, withdrawnAt: string | null = null): MockRoute => ({
  body: [{ withdrawn_at: withdrawnAt, vulnerabilities: [{ package: { name }, first_patched_version: patched }] }],
});
const m = (name: string): { maintainers: Array<{ name: string }> } => ({ maintainers: [{ name }] });

function git(dir: string, args: string[]): string {
  const r = spawnSync('git', ['-C', dir, '-c', 'core.autocrlf=false', ...args], { env: CLEAN_ENV, encoding: 'utf8' });
  if (r.status !== 0) throw new Error(`git ${args.join(' ')}: ${r.stderr}`);
  return r.stdout.trim();
}

function baseFiles(): Record<string, string> {
  const recNames = ['yaml', 'node', 'python', 'npm-sbom', 'gh', 'zizmor', 'codeql-action', 'github-actions'];
  return {
    '.node-version': '26.15.0\n',
    '.python-version': '3.15.3\n',
    'package.json': JSON.stringify({ name: '@viewsesh/repo', packageManager: 'npm@12.2.2', devDependencies: { yaml: '2.9.0' } }),
    'package-lock.json': lockJson({ yaml: '2.9.0' }, { yaml: '2.9.0', 'helper-dep': '1.0.0' }),
    '.github/tool-pins.json': JSON.stringify({
      schemaVersion: 1,
      node: { current: '26.15.0', floor: '24.24.0', record: REC('node'), releases: {} },
      python: { version: '3.15.3', approvedLine: '3.15', record: REC('python') },
      npm: { version: '12.2.2', approvedLine: 12, record: REC('npm-sbom') },
      actions: {
        zizmor: { repo: 'zizmorcore/zizmor-action', sha: ZIZ_OLD, tag: 'v0.8.1', version: '1.32.0', record: REC('zizmor') },
        codeql: { repo: 'github/codeql-action', sha: CQL_OLD, tag: 'v4.39.3', version: '4.39.3', bundleVersion: '2.27.4', record: REC('codeql-action') },
      },
      tools: { gh: { repo: 'cli/cli', version: '2.106.0', record: REC('gh'), platforms: {} } },
      approvedPackages: {
        yaml: REC('yaml'),
        'actions/checkout': REC('github-actions'),
        'zizmorcore/zizmor-action': REC('zizmor'),
        'github/codeql-action': REC('codeql-action'),
      },
    }),
    '.github/workflows/ci.yml': `name: ci\non: push\njobs:\n  lint:\n    steps:\n      - uses: actions/checkout@${SHA_OLD}\n      - name: zizmor\n        uses: zizmorcore/zizmor-action@${ZIZ_OLD}\n        with:\n          version: 1.32.0\n      - uses: github/codeql-action/init@${CQL_OLD}\n`,
    ...Object.fromEntries(recNames.map((n) => [REC(n), '# Record\n\n## Platforms\n\nTested on macOS, Windows, and Linux.\n'])),
  };
}

function makeGitRepo(t: test.TestContext, headUpdates: Record<string, string>): { repo: string; base: string; head: string } {
  const repo = fs.mkdtempSync(path.join(os.tmpdir(), 'viewsesh-dep-gate-'));
  t.after(() => fs.rmSync(repo, { recursive: true, force: true, maxRetries: 5 }));
  const writeAll = (files: Record<string, string>): void => {
    for (const [rel, body] of Object.entries(files)) {
      const abs = path.join(repo, ...rel.split('/'));
      fs.mkdirSync(path.dirname(abs), { recursive: true });
      fs.writeFileSync(abs, body, 'utf8');
    }
  };
  git(repo, ['init', '-b', 'main']);
  git(repo, ['config', 'user.name', 'Test']);
  git(repo, ['config', 'user.email', 'info@nobul.tech']);
  writeAll(baseFiles());
  git(repo, ['add', '.']);
  git(repo, ['commit', '-m', 'chore: base']);
  const base = git(repo, ['rev-parse', 'HEAD']);
  writeAll(headUpdates);
  git(repo, ['add', '.']);
  git(repo, ['commit', '-m', 'chore: head']);
  return { repo, base, head: git(repo, ['rev-parse', 'HEAD']) };
}

/** A mock response; `bodyError` makes the body read reject with that message after the status and headers arrived. */
type MockRoute = { status?: number; body?: unknown; headers?: Record<string, string>; bodyError?: string };
type Routes = Record<string, MockRoute | ((attempt: number) => MockRoute)>;
type RepoCtx = { repo: string; base: string; head: string };

/** A repository advisory list (`/repos/<owner>/<repo>/security-advisories`) or the global one (`/advisories`), with any query. */
const ADVISORY_LIST_RE = /^https:\/\/api\.github\.com\/(?:repos\/[^/?]+\/[^/?]+\/security-advisories|advisories)(?:\?|$)/;
/** The reviewed global advisory list the gate reads for an npm package under REQ-BLD-275 and REQ-BLD-277. */
const reviewedNpm = (name: string): string => `${GH}/advisories?type=reviewed&ecosystem=npm&affects=${encodeURIComponent(name)}&per_page=100`;

function mockDeps(routes: Routes): { deps: GateDeps; calls: string[] } {
  const calls: string[] = [];
  const counts = new Map<string, number>();
  const fetchImpl = (async (input: string | URL | Request): Promise<Response> => {
    const url = typeof input === 'string' ? input : input instanceof URL ? input.toString() : input.url;
    calls.push(url);
    const n = counts.get(url) ?? 0;
    counts.set(url, n + 1);
    const h = routes[url];
    // REQ-BLD-277 reads the advisory lists of every changed pin: a list no test routes answers empty, as upstream does for a
    // repository or package with no advisories; every other unrouted URL answers HTTP 404.
    const unrouted: MockRoute = ADVISORY_LIST_RE.test(url) ? { body: [] } : { status: 404, body: { error: 'not found' } };
    const spec = typeof h === 'function' ? h(n) : (h ?? unrouted);
    const message = spec.bodyError;
    const body =
      message !== undefined
        ? new ReadableStream<Uint8Array>({ start: (c) => c.error(new TypeError(message)) })
        : typeof spec.body === 'string'
          ? spec.body
          : JSON.stringify(spec.body ?? {});
    return new Response(body, {
      status: spec.status ?? 200,
      headers: { 'content-type': 'application/json', ...(spec.headers ?? {}) },
    });
  }) as typeof globalThis.fetch;
  return { deps: { fetch: fetchImpl, now: () => NOW, sleep: async () => {} }, calls };
}
const run = (ctx: RepoCtx, routes: Routes, prBody?: string) => runDependencyGate({ ...ctx, prBody }, mockDeps(routes).deps);

test('REQ-BLD-233 fast-paths PRs with zero lockfile or toolchain pin changes using zero network calls', async (t) => {
  const { deps, calls } = mockDeps({});
  const res = await runDependencyGate(makeGitRepo(t, { 'README.md': 'hello\n' }), deps);
  assert.equal(res.exitCode, 0);
  assert.deepEqual(calls, []);
});

test('REQ-BLD-233 and REQ-SEC-199 pass approved direct npm update that is at least 30 days old', async (t) => {
  const ctx = makeGitRepo(t, {
    'package.json': JSON.stringify({ name: '@viewsesh/repo', packageManager: 'npm@12.2.2', devDependencies: { yaml: '2.9.1' } }),
    'package-lock.json': lockJson({ yaml: '2.9.1' }, { yaml: '2.9.1', 'helper-dep': '1.0.0' }),
  });
  const res = await runDependencyGate(ctx, mockDeps({ [`${NPM}/yaml`]: pack('yaml', { '2.9.0': OLD_ISO, '2.9.1': OLD_ISO }) }).deps);
  assert.equal(res.exitCode, 0);
  assert.equal(res.checkedNpm, 1);
});

test('REQ-SEC-199 fails closed on unknown npm package or direct package missing from approvedPackages', async (t) => {
  const ctx = makeGitRepo(t, {
    'package.json': JSON.stringify({
      name: '@viewsesh/repo',
      packageManager: 'npm@12.2.2',
      devDependencies: { yaml: '2.9.0', 'ghost-pkg': '1.0.0', 'unapproved-pkg': '1.0.0' },
    }),
    'package-lock.json': lockJson(
      { yaml: '2.9.0', 'ghost-pkg': '1.0.0', 'unapproved-pkg': '1.0.0' },
      { yaml: '2.9.0', 'ghost-pkg': '1.0.0', 'unapproved-pkg': '1.0.0' },
    ),
  });
  const { deps } = mockDeps({ [`${NPM}/ghost-pkg`]: { status: 404 }, [`${NPM}/unapproved-pkg`]: pack('unapproved-pkg', { '1.0.0': OLD_ISO }) });
  const res = await runDependencyGate(ctx, deps);
  assert.equal(res.exitCode, 1);
  assert.ok(res.violations.some((v) => v.includes('ghost-pkg')));
  assert.ok(res.violations.some((v) => v.includes('unapproved-pkg') && v.includes('approvedPackages')));
});

test('REQ-BLD-081 fails when record omits an OS, lacks Platforms heading, or traverses outside tool-evaluations', async (t) => {
  const { deps } = mockDeps({ [`${NPM}/yaml`]: pack('yaml', { '2.9.1': OLD_ISO }) });
  const r1 = await runDependencyGate(
    makeGitRepo(t, { [REC('yaml')]: '# y\n\n## Platforms\n\nmacOS and Linux.\n', 'package-lock.json': lockJson({ yaml: '2.9.1' }, { yaml: '2.9.1' }) }),
    deps,
  );
  assert.equal(r1.exitCode, 1);
  assert.ok(r1.violations.some((v) => v.includes('yaml') && /Platforms/i.test(v) && /Windows/i.test(v)));

  const r2 = await runDependencyGate(
    makeGitRepo(t, { [REC('yaml')]: '# y\n\nNo section.\n', 'package-lock.json': lockJson({ yaml: '2.9.1' }, { yaml: '2.9.1' }) }),
    deps,
  );
  assert.equal(r2.exitCode, 1);
  assert.ok(r2.violations.some((v) => v.includes('yaml') && /Platforms missing/i.test(v)));

  const pins = JSON.parse(baseFiles()['.github/tool-pins.json']) as { approvedPackages: Record<string, string> };
  pins.approvedPackages.yaml = '../README.md';
  const r3 = await runDependencyGate(
    makeGitRepo(t, { '.github/tool-pins.json': JSON.stringify(pins), 'package-lock.json': lockJson({ yaml: '2.9.1' }, { yaml: '2.9.1' }) }),
    deps,
  );
  assert.equal(r3.exitCode, 1);
  assert.ok(r3.violations.some((v) => v.includes('../README.md')));
});

test('REQ-SEC-199 rejects young npm update without advisory and rejects unapproved young transitive in v0.0', async (t) => {
  const ctx = makeGitRepo(t, { 'package-lock.json': lockJson({ yaml: '2.9.1' }, { yaml: '2.9.1', 'helper-dep': '1.0.1' }) });
  const { deps } = mockDeps({
    [`${NPM}/yaml`]: pack('yaml', { '2.9.0': OLD_ISO, '2.9.1': YOUNG_ISO }, { '2.9.0': m('alice'), '2.9.1': m('alice') }),
    [`${NPM}/helper-dep`]: pack('helper-dep', { '1.0.0': OLD_ISO, '1.0.1': YOUNG_ISO }),
    [`${GH}/advisories?ecosystem=npm&affects=yaml`]: { body: [] },
    'https://api.osv.dev/v1/query': { body: {} },
  });
  const res = await runDependencyGate(ctx, deps);
  assert.equal(res.exitCode, 1);
  assert.ok(res.violations.some((v) => v.includes('yaml') && v.includes('2027-01-09T00:00:00.000Z') && v.includes('--min-release-age-exclude=yaml')));
  assert.ok(res.violations.some((v) => v.includes('helper-dep') && /transitive/i.test(v) && v.includes('D717a-014')));
});

test('REQ-SEC-199 allows young approved patch under D7141-070 via OIDC trustedPublisher and non-withdrawn GHSA', async (t) => {
  const ctx = makeGitRepo(t, { 'package-lock.json': lockJson({ yaml: '2.9.1' }, { yaml: '2.9.1' }) });
  const { deps } = mockDeps({
    [`${NPM}/yaml`]: pack(
      'yaml',
      { '2.9.0': OLD_ISO, '2.9.1': YOUNG_ISO },
      { '2.9.0': m('alice'), '2.9.1': { _npmUser: { trustedPublisher: { id: 'gh' } }, ...m('bob') } },
    ),
    [`${GH}/advisories?ecosystem=npm&affects=yaml`]: ghsa('yaml', '2.9.1'),
  });
  assert.equal((await runDependencyGate(ctx, deps)).exitCode, 0);
});

test('REQ-BLD-233 independently rejects withdrawn advisory, historical patched advisory, unverified publisher, and major bump', async (t) => {
  const patchCtx = makeGitRepo(t, { 'package-lock.json': lockJson({ yaml: '2.9.1' }, { yaml: '2.9.1' }) });
  const sameMaint = pack('yaml', { '2.9.0': OLD_ISO, '2.9.1': YOUNG_ISO }, { '2.9.0': m('alice'), '2.9.1': m('alice') }, 'https://github.com/eemeli/yaml');
  const rWithdrawn = await run(patchCtx, {
    [`${NPM}/yaml`]: sameMaint,
    [`${GH}/advisories?ecosystem=npm&affects=yaml`]: ghsa('yaml', '2.9.1', '2026-12-11T00:00:00Z'),
    [`${GH}/repos/eemeli/yaml/security-advisories`]: {
      body: [{ withdrawn_at: null, state: 'published', vulnerabilities: [{ first_patched_version: '2.8.0' }] }],
    },
    'https://api.osv.dev/v1/query': { body: {} },
  });
  assert.equal(rWithdrawn.exitCode, 1);
  assert.ok(rWithdrawn.violations.some((v) => v.includes('yaml') && /advisory/i.test(v)));

  const rHist = await run(patchCtx, {
    [`${NPM}/yaml`]: sameMaint,
    [`${GH}/advisories?ecosystem=npm&affects=yaml`]: ghsa('yaml', '2.9.0'),
    [`${GH}/repos/eemeli/yaml/security-advisories`]: { body: [] },
    'https://api.osv.dev/v1/query': { body: {} },
  });
  assert.equal(rHist.exitCode, 1);
  assert.ok(rHist.violations.some((v) => v.includes('yaml') && /advisory/i.test(v)));

  const rPub = await run(patchCtx, {
    [`${NPM}/yaml`]: pack('yaml', { '2.9.0': OLD_ISO, '2.9.1': YOUNG_ISO }, { '2.9.0': m('alice'), '2.9.1': m('stranger') }),
  });
  assert.equal(rPub.exitCode, 1);
  assert.ok(rPub.violations.some((v) => v.includes('yaml') && /publisher/i.test(v)));

  const majorCtx = makeGitRepo(t, { 'package-lock.json': lockJson({ yaml: '3.0.0' }, { yaml: '3.0.0' }) });
  const rMaj = await run(majorCtx, { [`${NPM}/yaml`]: pack('yaml', { '2.9.0': OLD_ISO, '3.0.0': YOUNG_ISO }, { '2.9.0': m('alice'), '3.0.0': m('alice') }) });
  assert.equal(rMaj.exitCode, 1);
  assert.ok(rMaj.violations.some((v) => v.includes('yaml') && /major/i.test(v)));
});

test('REQ-SEC-199 rejects nested duplicate young transitive and missing or non-exact lockfile version', async (t) => {
  const ctx = makeGitRepo(t, {
    'package-lock.json': JSON.stringify({
      lockfileVersion: 3,
      packages: {
        '': { devDependencies: { yaml: '2.9.0' } },
        'node_modules/yaml': { version: '2.9.0' },
        'node_modules/a/node_modules/helper-dep': { version: '1.0.1' },
        'node_modules/helper-dep': { version: '1.0.0' },
        'node_modules/unpinned-dep': {},
      },
    }),
  });
  const res = await runDependencyGate(ctx, mockDeps({ [`${NPM}/helper-dep`]: pack('helper-dep', { '1.0.0': OLD_ISO, '1.0.1': YOUNG_ISO }) }).deps);
  assert.equal(res.exitCode, 1);
  assert.ok(res.violations.some((v) => v.includes('helper-dep@1.0.1') && v.includes('D717a-014')));
  assert.ok(res.violations.some((v) => v.includes('unpinned-dep') && /non-exact/i.test(v)));
});

test('REQ-BLD-233 retries upstream API errors three times then exits 2 fail closed naming endpoint and HTTP status', async (t) => {
  const ctx = makeGitRepo(t, { 'package-lock.json': lockJson({ yaml: '2.9.1' }, { yaml: '2.9.1' }) });
  let attempts = 0;
  const { deps } = mockDeps({
    [`${NPM}/yaml`]: () => {
      attempts += 1;
      return { status: 503, body: { error: 'unavailable' } };
    },
  });
  const res = await runDependencyGate(ctx, deps);
  assert.equal(attempts, 4);
  assert.equal(res.exitCode, 2);
  assert.ok(res.violations.some((v) => v.includes(`${NPM}/yaml`) && v.includes('503')));
});

test('REQ-BLD-131 rejects untagged Action commit and passes peeled tagged Release at least 30 days old', async (t) => {
  const ctx = makeGitRepo(t, { '.github/workflows/ci.yml': baseFiles()['.github/workflows/ci.yml'].replace(SHA_OLD, SHA_NEW) });
  const r1 = await run(ctx, { [`${GH}/repos/actions/checkout/tags?per_page=100`]: { body: [{ name: 'v7.0.1', commit: { sha: SHA_OLD } }] } });
  assert.equal(r1.exitCode, 1);
  assert.ok(r1.violations.some((v) => v.includes('actions/checkout') && /untagged/i.test(v)));
  const r2 = await run(ctx, {
    [`${GH}/repos/actions/checkout/tags?per_page=100`]: { body: [{ name: 'v7.0.2', commit: { sha: SHA_NEW } }] },
    [`${GH}/repos/actions/checkout/releases/tags/v7.0.2`]: { body: { published_at: OLD_ISO } },
  });
  assert.equal(r2.exitCode, 0);
  assert.equal(r2.checkedPins, 1);
});

test('REQ-BLD-131 enforces codeql-action bundleVersion max age and zizmor-action support/locks compatibility plus max pypi age', async (t) => {
  const cql = makeGitRepo(t, { '.github/workflows/ci.yml': baseFiles()['.github/workflows/ci.yml'].replace(CQL_OLD, CQL_NEW) });
  const rCql = await run(cql, {
    [`${GH}/repos/github/codeql-action/tags?per_page=100`]: { body: [{ name: 'v4.39.4', commit: { sha: CQL_NEW } }] },
    [`${GH}/repos/github/codeql-action/releases/tags/v4.39.4`]: { body: { published_at: OLD_ISO } },
    [`${RAW}/github/codeql-action/${CQL_NEW}/src/defaults.json`]: { body: { bundleVersion: '2.28.0' } },
    [`${GH}/repos/github/codeql-action/releases/tags/codeql-bundle-v2.28.0`]: { body: { published_at: YOUNG_ISO } },
    [`${GH}/repos/github/codeql-action/security-advisories`]: { body: [] },
  });
  assert.equal(rCql.exitCode, 1);
  assert.ok(rCql.violations.some((v) => v.includes('github/codeql-action') && v.includes('2.28.0')));

  const ziz = makeGitRepo(t, {
    '.github/workflows/ci.yml': `name: ci\non: push\njobs:\n  lint:\n    steps:\n      - name: zizmor\n        uses: zizmorcore/zizmor-action@${ZIZ_OLD}\n        with:\n          version: 1.33.0\n`,
  });
  const zizBase: Routes = {
    [`${GH}/repos/zizmorcore/zizmor-action/tags?per_page=100`]: { body: [{ name: 'v0.8.1', commit: { sha: ZIZ_OLD } }] },
    [`${GH}/repos/zizmorcore/zizmor-action/releases/tags/v0.8.1`]: { body: { published_at: OLD_ISO } },
  };
  const rLock = await run(ziz, {
    ...zizBase,
    [`${GH}/repos/zizmorcore/zizmor-action/contents/support/locks?ref=${ZIZ_OLD}`]: { body: [{ name: 'zizmor-1.32.0.txt' }] },
  });
  assert.equal(rLock.exitCode, 1);
  assert.ok(rLock.violations.some((v) => v.includes('zizmor') && /support\/locks/i.test(v)));

  const rPypi = await run(ziz, {
    ...zizBase,
    [`${GH}/repos/zizmorcore/zizmor-action/contents/support/locks?ref=${ZIZ_OLD}`]: { body: [{ name: 'zizmor-1.33.0.txt' }] },
    'https://pypi.org/pypi/zizmor/1.33.0/json': { body: { urls: [{ upload_time_iso_8601: YOUNG_ISO }] } },
    [`${GH}/repos/zizmorcore/zizmor-action/security-advisories`]: { body: [] },
  });
  assert.equal(rPypi.exitCode, 1);
  assert.ok(rPypi.violations.some((v) => v.includes('zizmor') && v.includes('1.33.0')));
});

test('REQ-BLD-131 enforces Node max(index.json 23:59:59Z, published_at), Python max(tagger, python.org), npm packument time, and CLI Release age', async (t) => {
  const pins = JSON.parse(baseFiles()['.github/tool-pins.json']) as {
    node: { current: string };
    python: { version: string };
    npm: { version: string };
    tools: { gh: { version: string } };
  };
  [pins.node.current, pins.python.version, pins.npm.version, pins.tools.gh.version] = ['26.15.1', '3.15.4', '12.2.3', '2.106.1'];
  const ctx = makeGitRepo(t, {
    '.node-version': '26.15.1\n',
    '.python-version': '3.15.4\n',
    'package.json': JSON.stringify({ name: '@viewsesh/repo', packageManager: 'npm@12.2.3', devDependencies: { yaml: '2.9.0' } }),
    '.github/tool-pins.json': JSON.stringify(pins),
  });
  const { deps } = mockDeps({
    'https://nodejs.org/dist/index.json': { body: [{ version: 'v26.15.1', date: '2026-12-10', security: false }] },
    [`${GH}/repos/nodejs/node/releases/tags/v26.15.1`]: { body: { published_at: OLD_ISO } },
    [`${GH}/repos/nodejs/node/security-advisories`]: { body: [] },
    [`${GH}/repos/python/cpython/git/ref/tags/v3.15.4`]: { body: { object: { type: 'tag', url: `${GH}/repos/python/cpython/git/tags/t1` } } },
    [`${GH}/repos/python/cpython/git/tags/t1`]: { body: { tagger: { date: OLD_ISO } } },
    'https://www.python.org/api/v2/downloads/release/?name=Python+3.15.4': { body: [{ name: 'Python 3.15.4', release_date: '2026-12-10T00:00:00Z' }] },
    [`${NPM}/npm`]: pack('npm', { '12.2.2': OLD_ISO, '12.2.3': YOUNG_ISO }),
    [`${GH}/advisories?ecosystem=npm&affects=npm`]: { body: [] },
    'https://api.osv.dev/v1/query': { body: {} },
    [`${GH}/repos/cli/cli/releases/tags/v2.106.1`]: { body: { published_at: YOUNG_ISO } },
    [`${GH}/repos/cli/cli/security-advisories`]: { body: [] },
  });
  const res = await runDependencyGate(ctx, deps);
  assert.equal(res.exitCode, 1);
  assert.ok(res.violations.some((v) => v.includes('node') && v.includes('26.15.1') && v.includes('2026-12-10T23:59:59.000Z')));
  assert.ok(res.violations.some((v) => v.includes('python') && v.includes('3.15.4')));
  assert.ok(res.violations.some((v) => v.includes('npm') && v.includes('12.2.3')));
  assert.ok(res.violations.some((v) => v.includes('gh') && v.includes('2.106.1')));
});

test('REQ-BLD-233 allows young approved patch via prior-version maintainers overlap and OSV or cited release notes', async (t) => {
  const ctx = makeGitRepo(t, { 'package-lock.json': lockJson({ yaml: '2.9.1' }, { yaml: '2.9.1' }) });
  const yPack = pack('yaml', { '2.9.0': OLD_ISO, '2.9.1': YOUNG_ISO }, { '2.9.0': m('alice'), '2.9.1': m('alice') });
  const rOsv = await run(ctx, {
    [`${NPM}/yaml`]: yPack,
    [`${GH}/advisories?ecosystem=npm&affects=yaml`]: { body: [] },
    'https://api.osv.dev/v1/query': { body: { vulns: [{ id: 'OSV-2026-1', affected: [{ ranges: [{ events: [{ fixed: '2.9.1' }] }] }] }] } },
  });
  assert.equal(rOsv.exitCode, 0);
  const rNotes = await run(
    ctx,
    { [`${NPM}/yaml`]: yPack, [`${GH}/advisories?ecosystem=npm&affects=yaml`]: { body: [] }, 'https://api.osv.dev/v1/query': { body: {} } },
    'Security fix for yaml 2.9.1 per release notes https://github.com/eemeli/yaml/releases/tag/v2.9.1 (CVE-2026-9999).',
  );
  assert.equal(rNotes.exitCode, 0);
});

test('REQ-BLD-131 rejects unmapped Action pin, missing Node timestamp, and young Action major bump while allowing young Node security release', async (t) => {
  const rUnmap = await run(
    makeGitRepo(t, { '.github/workflows/ci.yml': `${baseFiles()['.github/workflows/ci.yml']}      - uses: evil/action@${SHA_NEW}\n` }),
    {},
  );
  assert.equal(rUnmap.exitCode, 1);
  assert.ok(rUnmap.violations.some((v) => v.includes('evil/action') && v.includes('tool-pins.json')));

  const nodeSec = makeGitRepo(t, { '.node-version': '26.15.1\n' });
  const rSec = await run(
    nodeSec,
    {
      'https://nodejs.org/dist/index.json': { body: [{ version: 'v26.15.1', date: '2026-12-10', security: true }] },
      [`${GH}/repos/nodejs/node/releases/tags/v26.15.1`]: { body: { published_at: YOUNG_ISO } },
    },
    'Node 26.15.1 security release https://nodejs.org/en/blog/vulnerability/december-2026-security-releases',
  );
  assert.equal(rSec.exitCode, 0);

  const rMiss = await run(nodeSec, { 'https://nodejs.org/dist/index.json': { body: [{ version: 'v26.15.1', date: '2026-10-01' }] } });
  assert.equal(rMiss.exitCode, 1);

  const actMaj = makeGitRepo(t, { '.github/workflows/ci.yml': baseFiles()['.github/workflows/ci.yml'].replace(SHA_OLD, SHA_NEW) });
  const rMaj = await run(
    actMaj,
    {
      [`${GH}/repos/actions/checkout/tags?per_page=100`]: {
        body: [
          { name: 'v8', commit: { sha: SHA_NEW } },
          { name: 'v8.0.0', commit: { sha: SHA_NEW } },
          { name: 'v7.0.1', commit: { sha: SHA_OLD } },
        ],
      },
      [`${GH}/repos/actions/checkout/releases/tags/v8.0.0`]: { body: { published_at: YOUNG_ISO } },
      [`${GH}/repos/actions/checkout/releases/tags/v7.0.1`]: { body: { published_at: OLD_ISO } },
    },
    'actions/checkout v8.0.0 security https://github.com/actions/checkout/releases/tag/v8.0.0',
  );
  assert.equal(rMaj.exitCode, 1);
});

test('REQ-BLD-233 verifies first-install young approved package publisher against newest 30-day same-major baseline and fails closed otherwise', async (t) => {
  const pins = JSON.parse(baseFiles()['.github/tool-pins.json']) as { approvedPackages: Record<string, string> };
  pins.approvedPackages.electron = REC('electron');
  const setup = makeGitRepo(t, {
    '.github/tool-pins.json': JSON.stringify(pins),
    [REC('electron')]: '# Electron\n\n## Platforms\n\nTested on macOS, Windows, and Linux.\n',
  });
  const base = setup.head;
  const write = (rel: string, body: string): void => {
    const abs = path.join(setup.repo, ...rel.split('/'));
    fs.writeFileSync(abs, body, 'utf8');
  };
  write('package.json', JSON.stringify({ name: '@viewsesh/repo', packageManager: 'npm@12.2.2', devDependencies: { yaml: '2.9.0', electron: '45.6.2' } }));
  write('package-lock.json', lockJson({ yaml: '2.9.0', electron: '45.6.2' }, { yaml: '2.9.0', 'helper-dep': '1.0.0', electron: '45.6.2' }));
  git(setup.repo, ['add', '.']);
  git(setup.repo, ['commit', '-m', 'chore: add electron 45.6.2']);
  const ctx: RepoCtx = { repo: setup.repo, base, head: git(setup.repo, ['rev-parse', 'HEAD']) };
  const prBody = 'Security fix for electron 45.6.2 per D7141-070 https://github.com/electron/electron/releases/tag/v45.6.2';
  const emptyAdv: Routes = {
    [`${GH}/advisories?ecosystem=npm&affects=electron`]: { body: [] },
    'https://api.osv.dev/v1/query': { body: {} },
  };
  const timeline = {
    '44.9.0': '2026-09-01T00:00:00Z',
    '45.5.0': '2026-10-01T00:00:00Z',
    '45.6.0': '2026-11-01T00:00:00Z',
    '45.6.1': '2026-12-01T00:00:00Z',
    '45.6.2': YOUNG_ISO,
  };

  // (a) First-install <30d approved package without SLSA provenance passes when maintainer matches newest >=30d same-major baseline (45.6.0).
  const rMatch = await run(
    ctx,
    {
      ...emptyAdv,
      [`${NPM}/electron`]: pack('electron', timeline, {
        '44.9.0': m('legacy-bot'),
        '45.5.0': m('former-bot'),
        '45.6.0': m('electron-bot'),
        '45.6.1': m('young-bot'),
        '45.6.2': m('electron-bot'),
      }),
    },
    prBody,
  );
  assert.equal(rMatch.exitCode, 0, rMatch.violations.join('\n'));

  // (b) Non-overlapping maintainer against newest >=30d same-major baseline fails closed (both stranger and rotated-out older >=30d maintainer).
  const rStranger = await run(
    ctx,
    {
      ...emptyAdv,
      [`${NPM}/electron`]: pack('electron', timeline, {
        '45.5.0': m('former-bot'),
        '45.6.0': m('electron-bot'),
        '45.6.1': m('stranger'),
        '45.6.2': m('stranger'),
      }),
    },
    prBody,
  );
  assert.equal(rStranger.exitCode, 1);
  assert.ok(rStranger.violations.some((v) => v.includes('electron') && /publisher unverified/i.test(v)));

  const rRotated = await run(
    ctx,
    {
      ...emptyAdv,
      [`${NPM}/electron`]: pack('electron', timeline, {
        '45.5.0': m('former-bot'),
        '45.6.0': m('electron-bot'),
        '45.6.2': m('former-bot'),
      }),
    },
    prBody,
  );
  assert.equal(rRotated.exitCode, 1);
  assert.ok(rRotated.violations.some((v) => v.includes('electron') && /publisher unverified/i.test(v)));

  // (c) No >=30d version on the same major line fails closed even if an older major (>=30d) and a <30d same-major version match maintainers.
  const rNoBaseline = await run(
    ctx,
    {
      ...emptyAdv,
      [`${NPM}/electron`]: pack(
        'electron',
        { '44.9.0': OLD_ISO, '45.6.1': '2026-12-01T00:00:00Z', '45.6.2': YOUNG_ISO },
        { '44.9.0': m('electron-bot'), '45.6.1': m('electron-bot'), '45.6.2': m('electron-bot') },
      ),
    },
    prBody,
  );
  assert.equal(rNoBaseline.exitCode, 1);
  assert.ok(rNoBaseline.violations.some((v) => v.includes('electron') && /publisher unverified/i.test(v)));
});

// REQ-BLD-275 (D65ce-018): version-scoped approvedPackages entries approve exactly the versions they list.
const PLAT_REC = '# Record\n\n## Platforms\n\nTested on macOS, Windows, and Linux.\n';
const scoped = (rec: string, versions: string[]): Record<string, unknown> => ({ record: REC(rec), versions, reason: 'D65ce-018' });
const pinsWith = (extra: Record<string, unknown>): string => {
  const pins = JSON.parse(baseFiles()['.github/tool-pins.json']) as { approvedPackages: Record<string, unknown> };
  Object.assign(pins.approvedPackages, extra);
  return JSON.stringify(pins);
};
// YOUNG_ISO is published 2026-12-10T00:00:00Z; 30 days later it is eligible at 2027-01-09T00:00:00Z.
const [PUB_YOUNG, ELIG_YOUNG] = [/2026-12-10T00:00:00(?:\.000)?Z/, /2027-01-09T00:00:00(?:\.000)?Z/];
const escapeRe = (s: string): string => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
// REQ-BLD-275's narrower remedy, which superseded REQ-BLD-190's: wait until the version is eligible, pin a listed version, pin a
// release that no high or critical advisory covers, or obtain a merge-base commander decision ID.
const remedy275 = (eligIso: string): RegExp =>
  new RegExp(
    `Remediation: wait until ${escapeRe(eligIso)}, pin a listed version, pin a release that no high or critical advisory covers, or obtain a merge-base commander decision ID`,
  );

function makeGitRepoOnBase(t: test.TestContext, baseUpdates: Record<string, string>, headUpdates: Record<string, string>): RepoCtx {
  const setup = makeGitRepo(t, baseUpdates);
  for (const [rel, body] of Object.entries(headUpdates)) {
    const abs = path.join(setup.repo, ...rel.split('/'));
    fs.mkdirSync(path.dirname(abs), { recursive: true });
    fs.writeFileSync(abs, body, 'utf8');
  }
  git(setup.repo, ['add', '.']);
  git(setup.repo, ['commit', '-m', 'chore: pr head']);
  return { repo: setup.repo, base: setup.head, head: git(setup.repo, ['rev-parse', 'HEAD']) };
}

// check-refs-allow: REQ-BLD-190 — legacy version-scoped test awaiting #292 REQ-BLD-275 merge-base commander decision check
/* check-refs-allow: REQ-BLD-194 — legacy version-scoped test awaiting #292 REQ-BLD-233 approval under REQ-BLD-275 */ test('REQ-BLD-190 REQ-BLD-194 REQ-SEC-199: passes a <30d transitive version that a version-scoped approvedPackages entry lists', async (t) => {
  const ctx = makeGitRepo(t, {
    '.github/tool-pins.json': pinsWith({ tar: scoped('tar', ['8.0.2']) }),
    [REC('tar')]: PLAT_REC,
    'package-lock.json': lockJson({ yaml: '2.9.0' }, { yaml: '2.9.0', 'helper-dep': '1.0.0', tar: '8.0.2' }),
  });
  const res = await run(ctx, { [`${NPM}/tar`]: pack('tar', { '8.0.1': OLD_ISO, '8.0.2': YOUNG_ISO }, { '8.0.1': m('isaacs'), '8.0.2': m('isaacs') }) });
  assert.equal(res.exitCode, 0, res.violations.join('\n'));
  assert.equal(res.checkedNpm, 1);
});

// check-refs-allow: REQ-BLD-190 — legacy version-scoped test awaiting #292 REQ-BLD-275 merge-base commander decision check
/* check-refs-allow: REQ-BLD-194 — legacy version-scoped test awaiting #292 REQ-BLD-233 approval under REQ-BLD-275 */ test('REQ-BLD-190 REQ-BLD-194 REQ-SEC-199: passes a <30d direct version that a version-scoped approvedPackages entry lists', async (t) => {
  const ctx = makeGitRepo(t, {
    '.github/tool-pins.json': pinsWith({ 'cross-spawn': scoped('cross-spawn', ['7.1.2']) }),
    [REC('cross-spawn')]: PLAT_REC,
    'package.json': JSON.stringify({ name: '@viewsesh/repo', packageManager: 'npm@12.2.2', devDependencies: { yaml: '2.9.0', 'cross-spawn': '7.1.2' } }),
    'package-lock.json': lockJson({ yaml: '2.9.0', 'cross-spawn': '7.1.2' }, { yaml: '2.9.0', 'helper-dep': '1.0.0', 'cross-spawn': '7.1.2' }),
  });
  const res = await run(ctx, {
    [`${NPM}/cross-spawn`]: pack('cross-spawn', { '7.0.6': OLD_ISO, '7.1.2': YOUNG_ISO }, { '7.0.6': m('satazor'), '7.1.2': m('satazor') }),
  });
  assert.equal(res.exitCode, 0, res.violations.join('\n'));
  assert.equal(res.checkedNpm, 1);
});

// check-refs-allow: REQ-BLD-190 — legacy version-scoped test asserting the REQ-BLD-275 remedy, awaiting #292 REQ-BLD-275 merge-base commander decision check
/* check-refs-allow: REQ-BLD-194 — legacy version-scoped test awaiting #292 REQ-BLD-233 approval under REQ-BLD-275 */ test('REQ-BLD-190 REQ-BLD-194 REQ-SEC-199: rejects a <30d direct version its version-scoped entry does not list, even when an advisory meets D7141-070', async (t) => {
  const ctx = makeGitRepoOnBase(
    t,
    { '.github/tool-pins.json': pinsWith({ yaml: scoped('yaml', ['2.8.4', '2.9.0']) }) },
    { 'package-lock.json': lockJson({ yaml: '2.9.1' }, { yaml: '2.9.1', 'helper-dep': '1.0.0' }) },
  );
  const res = await run(ctx, {
    [`${NPM}/yaml`]: pack(
      'yaml',
      { '2.8.4': OLD_ISO, '2.9.0': OLD_ISO, '2.9.1': YOUNG_ISO },
      { '2.8.4': m('alice'), '2.9.0': m('alice'), '2.9.1': { _npmUser: { trustedPublisher: { id: 'gh' } }, ...m('alice') } },
    ),
    [reviewedNpm('yaml')]: ghsa('yaml', '2.9.1'),
    'https://api.osv.dev/v1/query': { body: {} },
  });
  assert.equal(res.exitCode, 1);
  assert.ok(
    res.violations.some((v) => v.includes('yaml@2.9.1') && PUB_YOUNG.test(v) && ELIG_YOUNG.test(v) && v.includes('2.8.4') && v.includes('2.9.0')),
    res.violations.join('\n'),
  );
  assert.ok(
    res.violations.some((v) => v.includes('yaml@2.9.1') && remedy275('2027-01-09T00:00:00.000Z').test(v)),
    res.violations.join('\n'),
  );
});

// check-refs-allow: REQ-BLD-190 — legacy version-scoped test asserting the REQ-BLD-275 remedy, awaiting #292 REQ-BLD-275 merge-base commander decision check
/* check-refs-allow: REQ-BLD-194 — legacy version-scoped test awaiting #292 REQ-BLD-233 approval under REQ-BLD-275 */ test('REQ-BLD-190 REQ-BLD-194 REQ-SEC-199: rejects a <30d transitive version its version-scoped entry does not list, even when an advisory meets D7141-070', async (t) => {
  const ctx = makeGitRepoOnBase(
    t,
    {
      '.github/tool-pins.json': pinsWith({ tar: scoped('tar', ['8.0.2']) }),
      [REC('tar')]: PLAT_REC,
      'package-lock.json': lockJson({ yaml: '2.9.0' }, { yaml: '2.9.0', 'helper-dep': '1.0.0', tar: '8.0.2' }),
    },
    { 'package-lock.json': lockJson({ yaml: '2.9.0' }, { yaml: '2.9.0', 'helper-dep': '1.0.0', tar: '8.0.3' }) },
  );
  const res = await run(ctx, {
    [`${NPM}/tar`]: pack(
      'tar',
      { '8.0.2': '2026-12-01T00:00:00Z', '8.0.3': YOUNG_ISO },
      { '8.0.2': m('isaacs'), '8.0.3': { _npmUser: { trustedPublisher: { id: 'gh' } }, ...m('isaacs') } },
    ),
    [reviewedNpm('tar')]: ghsa('tar', '8.0.3'),
    'https://api.osv.dev/v1/query': { body: {} },
  });
  assert.equal(res.exitCode, 1);
  assert.ok(
    res.violations.some((v) => v.includes('tar@8.0.3') && PUB_YOUNG.test(v) && ELIG_YOUNG.test(v) && v.includes('8.0.2')),
    res.violations.join('\n'),
  );
  assert.ok(
    res.violations.some((v) => v.includes('tar@8.0.3') && remedy275('2027-01-09T00:00:00.000Z').test(v)),
    res.violations.join('\n'),
  );
});

test('REQ-BLD-275 REQ-BLD-233 REQ-SEC-199: passes >=30d direct and transitive versions their version-scoped entries do not list', async (t) => {
  const ctx = makeGitRepo(t, {
    '.github/tool-pins.json': pinsWith({ 'cross-spawn': scoped('cross-spawn', ['7.1.2']), tar: scoped('tar', ['8.0.2']) }),
    [REC('cross-spawn')]: PLAT_REC,
    [REC('tar')]: PLAT_REC,
    'package.json': JSON.stringify({ name: '@viewsesh/repo', packageManager: 'npm@12.2.2', devDependencies: { yaml: '2.9.0', 'cross-spawn': '7.0.6' } }),
    'package-lock.json': lockJson({ yaml: '2.9.0', 'cross-spawn': '7.0.6' }, { yaml: '2.9.0', 'helper-dep': '1.0.0', 'cross-spawn': '7.0.6', tar: '7.5.1' }),
  });
  const res = await run(ctx, {
    [`${NPM}/cross-spawn`]: pack('cross-spawn', { '7.0.6': OLD_ISO, '7.1.2': YOUNG_ISO }, { '7.0.6': m('satazor'), '7.1.2': m('satazor') }),
    [`${NPM}/tar`]: pack('tar', { '7.5.1': OLD_ISO, '8.0.2': YOUNG_ISO }, { '7.5.1': m('isaacs'), '8.0.2': m('isaacs') }),
  });
  assert.equal(res.exitCode, 0, res.violations.join('\n'));
  assert.equal(res.checkedNpm, 2);
});

// check-refs-allow: REQ-BLD-190 — legacy missing-versions test awaiting #292 REQ-BLD-275 malformed-versions diagnostic
test('REQ-BLD-190 rejects a <30d version when its version-scoped entry holds no versions list, even when an advisory meets D7141-070', async (t) => {
  // An object entry without `versions` approves no version: the gate reads it as an empty list, never as a record-path approval.
  const noVersions = { record: REC('tar'), reason: 'D65ce-018' };
  const ctx = makeGitRepoOnBase(
    t,
    {
      '.github/tool-pins.json': pinsWith({ tar: noVersions }),
      [REC('tar')]: PLAT_REC,
      'package-lock.json': lockJson({ yaml: '2.9.0' }, { yaml: '2.9.0', 'helper-dep': '1.0.0', tar: '8.0.2' }),
    },
    { 'package-lock.json': lockJson({ yaml: '2.9.0' }, { yaml: '2.9.0', 'helper-dep': '1.0.0', tar: '8.0.3' }) },
  );
  const res = await run(ctx, {
    [`${NPM}/tar`]: pack(
      'tar',
      { '8.0.2': '2026-12-01T00:00:00Z', '8.0.3': YOUNG_ISO },
      { '8.0.2': m('isaacs'), '8.0.3': { _npmUser: { trustedPublisher: { id: 'gh' } }, ...m('isaacs') } },
    ),
    [reviewedNpm('tar')]: ghsa('tar', '8.0.3'),
    'https://api.osv.dev/v1/query': { body: {} },
  });
  assert.equal(res.exitCode, 1, res.violations.join('\n'));
  assert.ok(
    res.violations.some(
      (v) =>
        v.includes('tar@8.0.3') &&
        PUB_YOUNG.test(v) &&
        ELIG_YOUNG.test(v) &&
        v.includes('approves only no versions') &&
        remedy275('2027-01-09T00:00:00.000Z').test(v),
    ),
    res.violations.join('\n'),
  );
});

// Superseded REQ-BLD-190 (successor REQ-BLD-275, #292) over real registry output (REQ-HRN-070 via REQ-HRN-073, P15, D65ce-042): npm-packuments.recorded.json holds
// packuments recorded from registry.npmjs.org, scrubbed to the fields the gate reads; its `recorded` block names the command and UTC date.
type Recorded = { recorded: { command: string; date: string }; packuments: Record<string, { time: Record<string, string> }> };
const RECORDED = JSON.parse(fs.readFileSync(path.join(import.meta.dirname, 'npm-packuments.recorded.json'), 'utf8')) as Recorded;
const recordedRoutes = (): Routes =>
  Object.fromEntries(Object.entries(RECORDED.packuments).map(([name, body]) => [`${NPM}/${encodeURIComponent(name)}`, { body }]));
// The gate runs at the recording time, so every version published in the 30 days before it is young.
const runRecorded = (ctx: RepoCtx) => runDependencyGate(ctx, { ...mockDeps(recordedRoutes()).deps, now: () => new Date(RECORDED.recorded.date) });
const FORGE_PINS = {
  'cross-spawn': scoped('electron-forge', ['7.1.2']),
  minimatch: scoped('electron-forge', ['11.0.13']),
  tar: scoped('electron-forge', ['8.0.2']),
};

// check-refs-allow: REQ-BLD-190 — legacy recorded-packument test awaiting #292 REQ-BLD-275 merge-base commander decision check
test('REQ-BLD-190 passes <30d direct and transitive versions their version-scoped entries list, over packuments recorded from registry.npmjs.org', async (t) => {
  assert.equal(RECORDED.recorded.date, '2026-12-14T03:18:06Z');
  // Recorded publish times (hand-checked against the fixture): all three are under 30 days old at the recording date.
  assert.equal(RECORDED.packuments['cross-spawn'].time['7.1.2'], '2026-11-29T03:57:00.653Z');
  assert.equal(RECORDED.packuments.minimatch.time['11.0.13'], '2026-12-12T22:12:50.942Z');
  assert.equal(RECORDED.packuments.tar.time['8.0.2'], '2026-11-28T06:01:26.107Z');
  const ctx = makeGitRepo(t, {
    '.github/tool-pins.json': pinsWith(FORGE_PINS),
    [REC('electron-forge')]: PLAT_REC,
    'package.json': JSON.stringify({ name: '@viewsesh/repo', packageManager: 'npm@12.2.2', devDependencies: { yaml: '2.9.0', 'cross-spawn': '7.1.2' } }),
    'package-lock.json': lockJson(
      { yaml: '2.9.0', 'cross-spawn': '7.1.2' },
      { yaml: '2.9.0', 'helper-dep': '1.0.0', 'cross-spawn': '7.1.2', minimatch: '11.0.13', tar: '8.0.2' },
    ),
  });
  const res = await runRecorded(ctx);
  assert.equal(res.exitCode, 0, res.violations.join('\n'));
  assert.equal(res.checkedNpm, 3);
});

// check-refs-allow: REQ-BLD-190 — legacy recorded-packument test asserting the REQ-BLD-275 remedy, awaiting #292 REQ-BLD-275 merge-base commander decision check
test('REQ-BLD-190 rejects <30d versions their version-scoped entries do not list, over packuments recorded from registry.npmjs.org', async (t) => {
  // tar 8.1.8 was published through npm trusted publishing (recorded _npmUser.trustedPublisher), and the entry still approves only 8.0.2.
  assert.equal(RECORDED.packuments.tar.time['8.1.8'], '2026-12-12T18:01:50.878Z');
  assert.equal(RECORDED.packuments.minimatch.time['11.0.12'], '2026-12-08T18:07:54.116Z');
  const ctx = makeGitRepoOnBase(
    t,
    {
      '.github/tool-pins.json': pinsWith(FORGE_PINS),
      [REC('electron-forge')]: PLAT_REC,
      'package-lock.json': lockJson({ yaml: '2.9.0' }, { yaml: '2.9.0', 'helper-dep': '1.0.0', minimatch: '11.0.13', tar: '8.0.2' }),
    },
    { 'package-lock.json': lockJson({ yaml: '2.9.0' }, { yaml: '2.9.0', 'helper-dep': '1.0.0', minimatch: '11.0.12', tar: '8.1.8' }) },
  );
  const res = await runRecorded(ctx);
  assert.equal(res.exitCode, 1, res.violations.join('\n'));
  assert.equal(res.violations.length, 2, res.violations.join('\n'));
  assert.ok(
    res.violations.some(
      (v) =>
        v.includes('tar@8.1.8') &&
        v.includes('published 2026-12-12T18:01:50.878Z') &&
        v.includes('eligible 2027-01-11T18:01:50.878Z') &&
        v.includes('approves only 8.0.2') &&
        remedy275('2027-01-11T18:01:50.878Z').test(v),
    ),
    res.violations.join('\n'),
  );
  assert.ok(
    res.violations.some(
      (v) =>
        v.includes('minimatch@11.0.12') &&
        v.includes('published 2026-12-08T18:07:54.116Z') &&
        v.includes('eligible 2027-01-07T18:07:54.116Z') &&
        v.includes('approves only 11.0.13') &&
        remedy275('2027-01-07T18:07:54.116Z').test(v),
    ),
    res.violations.join('\n'),
  );
});

// RFC-0008 REQ-BLD-270 (D2f16-010; P15: upstream shape). github/codeql-action src/defaults.json at v4.39.3
// (33d7b85da1a04171e211befe2c739303b9a4c066), read with gh api on 2026-12-31, is CQL_DEFAULTS_V4393, and Release codeql-bundle-v2.27.4
// was published 2026-11-02T16:13:49Z. The v4.39.2 body follows that shape with synthetic values; the Action Release dates are synthetic.
const CQL_DEFAULTS_V4393 = {
  bundleVersion: 'codeql-bundle-v2.27.4',
  cliVersion: '2.27.4',
  priorBundleVersion: 'codeql-bundle-v2.27.3',
  priorCliVersion: '2.27.3',
};
const CQL_PREV = '3'.repeat(40);
type CqlRel = { tag: string; sha: string; published: string; bundle: string; defaults: Record<string, unknown> };
/** The CodeQL Action releases these tests pin: v4.39.2 at the merge base and v4.39.3, which carries the recorded defaults.json. */
const CQL_RELS: CqlRel[] = [
  { tag: 'v4.39.3', sha: CQL_OLD, published: '2026-10-30T00:00:00Z', bundle: '2.27.4', defaults: CQL_DEFAULTS_V4393 },
  {
    tag: 'v4.39.2',
    sha: CQL_PREV,
    published: '2026-10-20T00:00:00Z',
    bundle: '2.27.3',
    defaults: { bundleVersion: 'codeql-bundle-v2.27.3', cliVersion: '2.27.3', priorBundleVersion: 'codeql-bundle-v2.27.2', priorCliVersion: '2.27.2' },
  },
];
const BUNDLE_PUBLISHED: Record<string, string> = { '2.27.3': '2026-10-19T00:00:00Z', '2.27.4': '2026-11-02T16:13:49Z' };
const CQL_REL = `${GH}/repos/github/codeql-action/releases/tags/`;
const CQL_ADV = `${GH}/repos/github/codeql-action/security-advisories`;
const BUNDLE_2274_URL = `${CQL_REL}codeql-bundle-v2.27.4`;
const defaultsUrl = (sha: string): string => `${RAW}/github/codeql-action/${sha}/src/defaults.json`;
/** Release-tag requests other than the CodeQL Action's own release tags: the bundle Release lookups and any fallback. */
const bundleRequests = (calls: string[]): string[] => calls.filter((u) => u.startsWith(CQL_REL) && !CQL_RELS.some((r) => u === `${CQL_REL}${r.tag}`));
/** Recorded feeds for the CodeQL Action releases, `defaults` replacing defaults.json bodies by commit SHA, then `extra`. */
function cqlRoutes(defaults: Record<string, unknown> = {}, extra: Routes = {}): Routes {
  const routes: Routes = {
    [`${GH}/repos/github/codeql-action/tags?per_page=100`]: { body: CQL_RELS.map((r) => ({ name: r.tag, commit: { sha: r.sha } })) },
    [CQL_ADV]: { body: [] },
  };
  for (const r of CQL_RELS) {
    routes[`${CQL_REL}${r.tag}`] = { body: { tag_name: r.tag, published_at: r.published } };
    routes[defaultsUrl(r.sha)] = { body: Object.hasOwn(defaults, r.sha) ? defaults[r.sha] : r.defaults };
  }
  for (const [b, at] of Object.entries(BUNDLE_PUBLISHED))
    routes[`${CQL_REL}codeql-bundle-v${b}`] = { body: { tag_name: `codeql-bundle-v${b}`, published_at: at } };
  return { ...routes, ...extra };
}
/** `.github/tool-pins.json` with `actions.codeql` at the release pinned to `sha` (bare bundleVersion), then `over`. */
function cqlPins(sha: string, over: Record<string, unknown> = {}): string {
  const pins = JSON.parse(baseFiles()['.github/tool-pins.json']) as { actions: Record<string, Record<string, unknown>> };
  const r = CQL_RELS.find((x) => x.sha === sha) as CqlRel;
  Object.assign(pins.actions.codeql, { sha, tag: r.tag, version: r.tag.slice(1), bundleVersion: r.bundle }, over);
  return JSON.stringify(pins);
}
const cqlCi = (pin: string): string =>
  baseFiles()['.github/workflows/ci.yml'].replace(`github/codeql-action/init@${CQL_OLD}\n`, `github/codeql-action/init@${pin}\n`);
/** A pull request moving the CodeQL Action from v4.39.2 (merge base) to v4.39.3 (head), with `actions.codeql` moved alongside. */
function cqlPr(t: test.TestContext, pins: Record<string, unknown> = {}): RepoCtx {
  return makeGitRepoOnBase(
    t,
    { 'README.md': 'merge base\n', '.github/workflows/ci.yml': cqlCi(CQL_PREV), '.github/tool-pins.json': cqlPins(CQL_PREV) },
    { '.github/workflows/ci.yml': cqlCi(CQL_OLD), '.github/tool-pins.json': cqlPins(CQL_OLD, pins) },
  );
}
async function runAt(ctx: RepoCtx, routes: Routes, now: Date): Promise<{ res: Awaited<ReturnType<typeof runDependencyGate>>; calls: string[] }> {
  const { deps, calls } = mockDeps(routes);
  const res = await runDependencyGate(ctx, { ...deps, now: () => now });
  return { res, calls };
}
const show = (label: string, r: { res: { violations: string[] }; calls: string[] }): string =>
  `${label}\nviolations:\n${r.res.violations.join('\n')}\nrequests:\n${r.calls.join('\n')}`;
const httpStatus = (status: number): MockRoute => ({ status, body: { message: `HTTP ${status}` } });

test('REQ-BLD-270 dependency-gate reads prefixed codeql-bundle-v2.27.4 and bare 2.27.4 alike, requesting only releases/tags/codeql-bundle-v2.27.4', async (t) => {
  const ctx = cqlPr(t);
  for (const bundleVersion of ['codeql-bundle-v2.27.4', '2.27.4']) {
    const r = await runAt(ctx, cqlRoutes({ [CQL_OLD]: { ...CQL_DEFAULTS_V4393, bundleVersion } }), NOW);
    assert.equal(r.res.exitCode, 0, show(bundleVersion, r));
    assert.deepEqual(bundleRequests(r.calls), [BUNDLE_2274_URL], show(bundleVersion, r));
    for (const wrong of ['codeql-bundle-vcodeql-bundle-v2.27.4', 'vcodeql-bundle-v2.27.4', 'v2.27.4'])
      assert.equal(r.calls.filter((u) => u === `${CQL_REL}${wrong}`).length, 0, `${bundleVersion}: requested ${wrong}\n${show(bundleVersion, r)}`);
  }
});

test('REQ-BLD-270 dependency-gate passes an upstream codeql-bundle-v2.28.0 as 2.28.0 beside a stored 2.28.0, requesting only releases/tags/codeql-bundle-v2.28.0 (a single 0 group is no leading zero)', async (t) => {
  const bundle2280 = `${CQL_REL}codeql-bundle-v2.28.0`;
  const routes = cqlRoutes(
    { [CQL_OLD]: { ...CQL_DEFAULTS_V4393, bundleVersion: 'codeql-bundle-v2.28.0', cliVersion: '2.28.0' } },
    { [bundle2280]: { body: { tag_name: 'codeql-bundle-v2.28.0', published_at: '2026-11-01T00:00:00Z' } } },
  );
  const r = await runAt(cqlPr(t, { bundleVersion: '2.28.0' }), routes, NOW);
  assert.equal(r.res.exitCode, 0, show('upstream codeql-bundle-v2.28.0, stored 2.28.0', r));
  assert.deepEqual(bundleRequests(r.calls), [bundle2280], show('upstream codeql-bundle-v2.28.0, stored 2.28.0', r));
});

test('REQ-BLD-270 dependency-gate compares a pull request that changes only a github/codeql-action/init reference, reading src/defaults.json once at the head actions.codeql.sha, and reads it zero times when neither actions.codeql nor a CodeQL reference changes or when REQ-BLD-131 rejects an untagged head SHA', async (t) => {
  const defaultsReads = (calls: string[]): string[] => calls.filter((u) => u.endsWith('/src/defaults.json'));
  // Only the workflow reference moves (v4.39.2 at the merge base, v4.39.3 at the head); actions.codeql stays at v4.39.3 storing 2.27.3.
  const refOnly = makeGitRepoOnBase(
    t,
    { 'README.md': 'merge base\n', '.github/workflows/ci.yml': cqlCi(CQL_PREV), '.github/tool-pins.json': cqlPins(CQL_OLD, { bundleVersion: '2.27.3' }) },
    { '.github/workflows/ci.yml': cqlCi(CQL_OLD) },
  );
  assert.equal(git(refOnly.repo, ['diff', '--name-only', refOnly.base, refOnly.head]), '.github/workflows/ci.yml');
  const ref = await runAt(refOnly, cqlRoutes(), NOW);
  assert.equal(ref.res.exitCode, 1, show('only the init reference changes, stored 2.27.3', ref));
  assert.ok(
    ref.res.violations.some((v) => namesBothValues(v, '2.27.3')),
    show('only the init reference changes, stored 2.27.3', ref),
  );
  assert.deepEqual(defaultsReads(ref.calls), [defaultsUrl(CQL_OLD)], show('only the init reference changes, stored 2.27.3', ref));

  // Neither an actions.codeql field nor a CodeQL reference changes: only tools.gh moves, to a release 40 days old.
  const ghPins = JSON.parse(cqlPins(CQL_OLD)) as { tools: { gh: { version: string } } };
  ghPins.tools.gh.version = '2.106.1';
  const neither = makeGitRepo(t, { '.github/tool-pins.json': JSON.stringify(ghPins) });
  assert.equal(git(neither.repo, ['diff', '--name-only', neither.base, neither.head]), '.github/tool-pins.json');
  const ghRoutes: Routes = {
    [`${GH}/repos/cli/cli/releases/tags/v2.106.1`]: { body: { tag_name: 'v2.106.1', published_at: '2026-11-03T12:00:00Z' } },
    [`${GH}/repos/cli/cli/security-advisories`]: { body: [] },
  };
  const gh = await runAt(neither, cqlRoutes({}, ghRoutes), NOW);
  assert.equal(gh.res.exitCode, 0, show('only tools.gh changes', gh));
  assert.deepEqual(defaultsReads(gh.calls), [], show('only tools.gh changes', gh));

  // REQ-BLD-131 rejects a head actions.codeql.sha (and workflow reference) on no Release tag before any src/defaults.json read.
  const untagged = makeGitRepoOnBase(
    t,
    { 'README.md': 'merge base\n' },
    { '.github/workflows/ci.yml': cqlCi(CQL_NEW), '.github/tool-pins.json': cqlPins(CQL_OLD, { sha: CQL_NEW }) },
  );
  const u = await runAt(untagged, cqlRoutes(), NOW);
  assert.equal(u.res.exitCode, 1, show('untagged head SHA', u));
  assert.ok(
    u.res.violations.some((v) => v.includes('github/codeql-action') && v.includes(CQL_NEW) && /untagged/i.test(v)),
    show('untagged head SHA', u),
  );
  assert.deepEqual(defaultsReads(u.calls), [], show('untagged head SHA', u));
});

test('REQ-BLD-270 dependency-gate fails a 40-day-old Action Release whose 10-day-old bundle Release decides max(action, bundle), for both spellings', async (t) => {
  const ctx = cqlPr(t);
  // Ten days after the bundle Release (2026-11-02T16:13:49Z), and 40 days after the Action Release dated 2026-10-03T16:13:49Z here.
  const now = new Date('2026-11-12T16:13:49Z');
  const oldAction = { [`${CQL_REL}v4.39.3`]: { body: { tag_name: 'v4.39.3', published_at: '2026-10-03T16:13:49Z' } } };
  for (const bundleVersion of ['codeql-bundle-v2.27.4', '2.27.4']) {
    const r = await runAt(ctx, cqlRoutes({ [CQL_OLD]: { ...CQL_DEFAULTS_V4393, bundleVersion } }, oldAction), now);
    assert.equal(r.res.exitCode, 1, show(bundleVersion, r));
    assert.ok(
      r.res.violations.some(
        (v) => v.includes('github/codeql-action') && /published 2026-11-02T16:13:49(?:\.000)?Z/.test(v) && /eligible 2026-12-02T16:13:49(?:\.000)?Z/.test(v),
      ),
      show(bundleVersion, r),
    );
  }
});

/**
 * REQ-BLD-270's rejected-value form, written here as the test's own oracle: the bare word `absent` for a missing value; otherwise
 * JSON.stringify of the first 80 Unicode code points of the string (of the value's own JSON.stringify text when it is not a string),
 * then every UTF-16 code unit outside U+0020 to U+007E and each `#`, vertical bar and backtick written as a lowercase \uXXXX escape.
 * Cut first, then escape, so no escape sequence is cut and the literal may be longer than 80 characters.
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
/** Raw code points that the rejected-value form escapes and that no printed line may hold. */
const RAW_UNSAFE = /[\u202e\u2028\u200b\u0085\u007f]|##\[/;
/** A value holding U+202E, U+2028, U+200B, U+0085, U+007F, a vertical bar and ##[add-mask]2.27.4. */
const CONTROL_VALUE = 'codeql-bundle-v2.27.4\u202e\u2028\u200b\u0085\u007f|##[add-mask]2.27.4';
/** CONTROL_VALUE in rejected-value form, spelled out. */
const CONTROL_FORM = '"codeql-bundle-v2.27.4\\u202e\\u2028\\u200b\\u0085\\u007f\\u007c\\u0023\\u0023[add-mask]2.27.4"';
/** End of a 200-character raw value; cut to 80 code points, a printed value holds none of it. */
const RAW_TAIL = 'RAW-TAIL-MARKER';
/** The Markdown link syntax inside RAW_200, at code points 21 to 60. */
const LINK_SYNTAX = '[link](https://example.invalid/injected)';
/** A 200-character raw value whose 10th character is a newline and whose 20th is a backtick, with Markdown link syntax after it. */
const RAW_200 = (() => {
  const head = `zq-marker\nxxxxxxxxx\`${LINK_SYNTAX}`;
  return `${head}${'y'.repeat(200 - head.length - RAW_TAIL.length)}${RAW_TAIL}`;
})();
/** RAW_200 in rejected-value form, spelled out: 86 characters between the quotes (80 code points, the newline as \n, the backtick as \u0060). */
const RAW_200_FORM = `"zq-marker\\nxxxxxxxxx\\u0060${LINK_SYNTAX}${'y'.repeat(20)}"`;

test('REQ-BLD-270 dependency-gate exits 1 naming the Action SHA, the raw value in rejected-value form (a missing one as the bare word absent) and the remedy on a missing or malformed bundleVersion, requesting no bundle Release while the Action Release request stays', async (t) => {
  const ctx = cqlPr(t);
  const { bundleVersion: _omit, ...noBundle } = CQL_DEFAULTS_V4393;
  const bv = (bundleVersion: string): Record<string, unknown> => ({ ...CQL_DEFAULTS_V4393, bundleVersion });
  // The oracle's own checks: a missing value prints as the bare word, a string as its quoted literal.
  assert.equal(rejectedForm(undefined), 'absent');
  assert.equal(rejectedForm('codeql-bundle-v2.27'), '"codeql-bundle-v2.27"');
  // [label, src/defaults.json body, the raw bundleVersion (undefined when missing)]
  const cases: Array<[string, Record<string, unknown>, string | undefined]> = [
    ['missing bundleVersion', noBundle, undefined],
    ['two-part version', bv('codeql-bundle-v2.27'), 'codeql-bundle-v2.27'],
    ['non-numeric version', bv('codeql-bundle-vX'), 'codeql-bundle-vX'],
    ['pre-release suffix', bv('codeql-bundle-v2.27.4-rc1'), 'codeql-bundle-v2.27.4-rc1'],
    ['trailing space', bv('2.27.4 '), '2.27.4 '],
    ['leading space', bv(' 2.27.4'), ' 2.27.4'],
    ['leading zero', bv('codeql-bundle-v2.027.4'), 'codeql-bundle-v2.027.4'],
    ['path segments', bv('codeql-bundle-v2.27.4/../..'), 'codeql-bundle-v2.27.4/../..'],
    ['doubled prefix', bv('codeql-bundle-vcodeql-bundle-v2.27.4'), 'codeql-bundle-vcodeql-bundle-v2.27.4'],
  ];
  for (const [label, defaults, raw] of cases) {
    const r = await runAt(ctx, cqlRoutes({ [CQL_OLD]: defaults }), NOW);
    assert.equal(r.res.exitCode, 1, show(label, r));
    assert.ok(
      r.res.violations.some((v) => v.includes(CQL_OLD) && v.includes('src/defaults.json') && printsForm(v, raw) && v.includes('pr.yml')),
      show(label, r),
    );
    // Zero bundle Release requests (releases/tags/codeql-bundle-v*, and no v<value> fallback); REQ-BLD-131's own Release request stays.
    assert.deepEqual(bundleRequests(r.calls), [], show(label, r));
    assert.ok(r.calls.includes(`${CQL_REL}v4.39.3`), `${label}: the Action Release request of REQ-BLD-131 is missing\n${show(label, r)}`);
  }
});

test('REQ-BLD-270 dependency-gate prints a malformed bundleVersion in rejected-value form: a 200-character value as the 86-character JSON literal of its first 80 code points, a newline at position 80 as a whole \\n, U+1F600 at position 80 as \\ud83d\\ude00, U+202E, U+2028, U+200B, U+0085, U+007F, a vertical bar and ##[add-mask] as lowercase \\uXXXX escapes, the number 2 as "2" and the object {"a":1} as "{\\"a\\":1}"', async (t) => {
  const ctx = cqlPr(t);
  // The oracle's own checks: the spelled-out 200-character case, the two cases cut at position 80, the escaped code points and the
  // non-string values.
  assert.equal(RAW_200.length, 200);
  assert.deepEqual([RAW_200[9], RAW_200[19]], ['\n', '`']);
  assert.equal(rejectedForm(RAW_200), RAW_200_FORM);
  assert.equal(RAW_200_FORM.length - 2, 86);
  const newlineAt80 = `codeql-bundle-v${'z'.repeat(64)}\n${RAW_TAIL}`;
  const emojiAt80 = `codeql-bundle-v${'z'.repeat(64)}\u{1F600}${RAW_TAIL}`;
  assert.equal(rejectedForm(newlineAt80), `"codeql-bundle-v${'z'.repeat(64)}\\n"`);
  assert.equal(rejectedForm(emojiAt80), `"codeql-bundle-v${'z'.repeat(64)}\\ud83d\\ude00"`);
  assert.equal(rejectedForm(CONTROL_VALUE), CONTROL_FORM);
  // The printed form holds only U+0020 to U+007E and no #, vertical bar or backtick.
  assert.equal(/^[\x20-\x7e]*$/.test(CONTROL_FORM) && !/[#|`]/.test(CONTROL_FORM), true, CONTROL_FORM);
  assert.equal(rejectedForm(2), '"2"');
  assert.equal(rejectedForm({ a: 1 }), '"{\\"a\\":1}"');

  const cases: Array<[string, unknown]> = [
    ['200-character value with a newline at 10 and a backtick at 20', RAW_200],
    ['newline at position 80', newlineAt80],
    ['U+1F600 at position 80', emojiAt80],
    ['U+202E, U+2028, U+200B, U+0085, U+007F, a vertical bar and ##[add-mask]2.27.4', CONTROL_VALUE],
    ['the number 2', 2],
    ['the object {"a":1}', { a: 1 }],
  ];
  for (const [label, raw] of cases) {
    const r = await runAt(ctx, cqlRoutes({ [CQL_OLD]: { ...CQL_DEFAULTS_V4393, bundleVersion: raw } }), NOW);
    assert.equal(r.res.exitCode, 1, show(label, r));
    const hit = r.res.violations.find((v) => v.includes(CQL_OLD) && v.includes(rejectedForm(raw)) && v.includes('pr.yml'));
    assert.ok(hit !== undefined, `${label}: expected ${rejectedForm(raw)}\n${show(label, r)}`);
    assert.equal(hit.includes('\n'), false, `${label}: the value must print on one line\n${hit}`);
    for (const v of r.res.violations) {
      assert.equal(v.includes(RAW_TAIL), false, `${label}: the value must be cut to 80 code points\n${v}`);
      // A cut by UTF-16 code unit would leave half of U+1F600, which prints as a lone \ud83d escape.
      assert.equal(/\\ud83d(?!\\ude00)/i.test(v), false, `${label}: the cut split a code point\n${v}`);
      assert.equal(v.includes('\u{1F600}'), false, `${label}: U+1F600 must print escaped\n${v}`);
      assert.equal(RAW_UNSAFE.test(v), false, `${label}: a raw code point the form escapes was printed\n${JSON.stringify(v)}`);
    }
    assert.deepEqual(bundleRequests(r.calls), [], show(label, r));
  }
});

test('REQ-BLD-270 dependency-gate exits 1 naming the Action SHA, the requested tag codeql-bundle-v2.27.4 and the remedy on a bundle Release HTTP 404 or a bundle Release with no published_at, with one request and no fallback', async (t) => {
  const ctx = cqlPr(t);
  // [label, bundle Release route]; a Release with no readable published_at has no age, so the gate rejects it (REQ-HRN-071).
  const cases: Array<[string, MockRoute]> = [
    ['bundle HTTP 404', httpStatus(404)],
    ['bundle Release with no published_at', { body: { tag_name: 'codeql-bundle-v2.27.4' } }],
  ];
  for (const [label, route] of cases) {
    const r = await runAt(ctx, cqlRoutes({}, { [BUNDLE_2274_URL]: route }), NOW);
    assert.equal(r.res.exitCode, 1, show(label, r));
    assert.ok(
      r.res.violations.some((v) => v.includes(CQL_OLD) && v.includes('codeql-bundle-v2.27.4') && v.includes('pr.yml')),
      show(label, r),
    );
    assert.deepEqual(bundleRequests(r.calls), [BUNDLE_2274_URL], show(label, r));
  }
});

test('REQ-BLD-270 dependency-gate exits 1 naming the Action SHA, the requested path src/defaults.json and the remedy when src/defaults.json returns HTTP 404, with one request and no bundle lookup', async (t) => {
  const r = await runAt(cqlPr(t), cqlRoutes({}, { [defaultsUrl(CQL_OLD)]: httpStatus(404) }), NOW);
  assert.equal(r.res.exitCode, 1, show('defaults.json HTTP 404', r));
  assert.ok(
    r.res.violations.some((v) => v.includes(CQL_OLD) && v.includes('src/defaults.json') && v.includes('pr.yml')),
    show('defaults.json HTTP 404', r),
  );
  assert.equal(r.calls.filter((u) => u === defaultsUrl(CQL_OLD)).length, 1, show('defaults.json HTTP 404', r));
  assert.deepEqual(bundleRequests(r.calls), [], show('defaults.json HTTP 404', r));
});

/** A route that throws the error fetch throws when the network fails. */
const networkError = (): MockRoute => {
  throw new TypeError('fetch failed');
};

test('REQ-BLD-270 dependency-gate exits 2 naming endpoint and status or error after four HTTP 500, 403 or 429 responses or four network errors from defaults.json or four HTTP 500 from the bundle Release, with no fifth request, and passes when the fourth bundle attempt succeeds', async (t) => {
  const ctx = cqlPr(t);
  // The network-error case names the error: the thrown `fetch failed` or a network wording.
  const defaultsCases: Array<[string, MockRoute | (() => MockRoute), Array<string | RegExp>]> = [
    ['HTTP 500', httpStatus(500), ['500']],
    ['HTTP 403', httpStatus(403), ['403']],
    ['HTTP 429', httpStatus(429), ['429']],
    ['network error', networkError, [/fetch failed|network/i]],
  ];
  for (const [kind, route, names] of defaultsCases) {
    const label = `defaults.json ${kind} on all four attempts`;
    const r = await runAt(ctx, cqlRoutes({}, { [defaultsUrl(CQL_OLD)]: route }), NOW);
    assert.equal(r.res.exitCode, 2, show(label, r));
    assert.ok(
      r.res.violations.some((v) => v.includes(defaultsUrl(CQL_OLD)) && names.every((n) => (n instanceof RegExp ? n.test(v) : v.includes(n)))),
      show(label, r),
    );
    assert.equal(r.calls.filter((u) => u === defaultsUrl(CQL_OLD)).length, 4, show(label, r));
    assert.deepEqual(bundleRequests(r.calls), [], show(label, r));
  }

  const bundle500 = await runAt(ctx, cqlRoutes({}, { [BUNDLE_2274_URL]: httpStatus(500) }), NOW);
  assert.equal(bundle500.res.exitCode, 2, show('bundle HTTP 500', bundle500));
  assert.ok(
    bundle500.res.violations.some((v) => v.includes(BUNDLE_2274_URL) && v.includes('500')),
    show('bundle HTTP 500', bundle500),
  );
  assert.deepEqual(bundleRequests(bundle500.calls), Array(4).fill(BUNDLE_2274_URL), show('bundle HTTP 500', bundle500));

  const bundleOk: MockRoute = { body: { tag_name: 'codeql-bundle-v2.27.4', published_at: BUNDLE_PUBLISHED['2.27.4'] } };
  const recovered = await runAt(ctx, cqlRoutes({}, { [BUNDLE_2274_URL]: (n) => (n < 3 ? httpStatus(500) : bundleOk) }), NOW);
  assert.equal(recovered.res.exitCode, 0, show('bundle HTTP 500 three times, then 200', recovered));
  assert.deepEqual(bundleRequests(recovered.calls), Array(4).fill(BUNDLE_2274_URL), show('bundle HTTP 500 three times, then 200', recovered));
});

test('REQ-BLD-270 dependency-gate exits 2 naming the endpoint after four attempts when the src/defaults.json or bundle Release response body read rejects after an HTTP 200 status and headers (a network error), rather than crashing', async (t) => {
  const ctx = cqlPr(t);
  // The connection drops after the status line and headers: the status is 200, then reading the body rejects as fetch does.
  const dropped: MockRoute = { bodyError: 'terminated' };
  const cases: Array<[string, string]> = [
    ['src/defaults.json body read rejects on all four attempts', defaultsUrl(CQL_OLD)],
    ['bundle Release body read rejects on all four attempts', BUNDLE_2274_URL],
  ];
  for (const [label, url] of cases) {
    const { deps, calls } = mockDeps(cqlRoutes({}, { [url]: dropped }));
    // A crash (a rejection that is not the gate's own exit-2 report) is recorded and fails the assertions below.
    const settled = await runDependencyGate(ctx, { ...deps, now: () => NOW }).then(
      (res) => ({ res, crash: undefined as unknown }),
      (crash: unknown) => ({ res: undefined, crash }),
    );
    const detail = `${label}\ncrash: ${settled.crash instanceof Error ? settled.crash.stack : String(settled.crash)}\nrequests:\n${calls.join('\n')}`;
    assert.equal(settled.crash, undefined, detail);
    assert.ok(settled.res, detail);
    const r = { res: settled.res, calls };
    assert.equal(r.res.exitCode, 2, show(label, r));
    assert.ok(
      r.res.violations.some((v) => v.includes(url) && /network|terminated/i.test(v)),
      show(label, r),
    );
    // A network error is retried three times: four attempts and no fifth.
    assert.equal(calls.filter((u) => u === url).length, 4, show(label, r));
  }
});

/**
 * A violation naming the stored field, the stored value in rejected-value form (REQ-BLD-270 has the head's stored value take that
 * form), the upstream value, and the remedy to store the bare value and rerun pr.yml.
 */
const namesBothValues = (v: string, stored: string): boolean =>
  // The upstream value may appear raw (codeql-bundle-v2.27.4) or as the validated bare 2.27.4; both hold 2.27.4.
  v.includes('actions.codeql.bundleVersion') && printsForm(v, stored) && v.includes('2.27.4') && /\bbare\b/i.test(v) && v.includes('pr.yml');

test('REQ-BLD-270 dependency-gate exits 1 naming both values and the remedy to store the bare value when a changed CodeQL pin stores bundleVersion 2.27.3 while upstream holds codeql-bundle-v2.27.4, and passes when the values are equal', async (t) => {
  const equal = await runAt(cqlPr(t), cqlRoutes(), NOW);
  assert.equal(equal.res.exitCode, 0, show('stored 2.27.4 equals the bare upstream 2.27.4', equal));

  const r = await runAt(cqlPr(t, { bundleVersion: '2.27.3' }), cqlRoutes(), NOW);
  assert.equal(r.res.exitCode, 1, show('stored 2.27.3', r));
  assert.ok(
    r.res.violations.some((v) => namesBothValues(v, '2.27.3')),
    show('stored 2.27.3', r),
  );
});

test('REQ-BLD-270 dependency-gate compares a pull request that changes only actions.codeql.bundleVersion, exiting 1 naming both values for a stored 2.27.3 or a stored prefixed codeql-bundle-v2.27.4', async (t) => {
  // The merge base pins v4.39.3 with bundleVersion 2.27.4; the head keeps every workflow reference and actions.codeql.sha.
  for (const stored of ['2.27.3', 'codeql-bundle-v2.27.4']) {
    const ctx = makeGitRepo(t, { '.github/tool-pins.json': cqlPins(CQL_OLD, { bundleVersion: stored }) });
    assert.equal(git(ctx.repo, ['diff', '--name-only', ctx.base, ctx.head]), '.github/tool-pins.json');
    const r = await runAt(ctx, cqlRoutes(), NOW);
    assert.equal(r.res.exitCode, 1, show(`stored ${stored}`, r));
    assert.ok(
      r.res.violations.some((v) => namesBothValues(v, stored)),
      show(`stored ${stored}`, r),
    );
  }
});

test('REQ-BLD-270 dependency-gate counts an absent, a non-string and a 2.27.4 followed by U+202E and a backtick stored actions.codeql.bundleVersion as differing and exits 1, printing the stored value as absent, "2" and "2.27.4\\u202e\\u0060"', async (t) => {
  // [label, stored value, its printed form spelled out]
  const cases: Array<[string, unknown, string]> = [
    ['absent', undefined, 'absent'],
    ['the number 2', 2, '"2"'],
    ['2.27.4 followed by U+202E and a backtick', '2.27.4\u202e`', '"2.27.4\\u202e\\u0060"'],
  ];
  for (const [label, stored, printed] of cases) {
    assert.equal(rejectedForm(stored), printed, `${label}: the oracle`);
    const r = await runAt(cqlPr(t, { bundleVersion: stored }), cqlRoutes(), NOW);
    assert.equal(r.res.exitCode, 1, show(`stored bundleVersion ${label}`, r));
    assert.ok(
      r.res.violations.some((v) => v.includes('actions.codeql.bundleVersion') && printsForm(v, stored) && v.includes('2.27.4') && v.includes('pr.yml')),
      show(`stored bundleVersion ${label}`, r),
    );
    for (const v of r.res.violations) assert.equal(RAW_UNSAFE.test(v), false, `${label}: raw U+202E printed\n${JSON.stringify(v)}`);
  }
});

test('REQ-BLD-270 dependency-gate sends no further request when the src/defaults.json response and the bundle Release response each carry a Link header with rel="next"', async (t) => {
  // Both next URLs sit on https://api.github.com/, so only the single-object rule leaves them unrequested.
  const defaultsNext = `${GH}/repos/github/codeql-action/contents/src/defaults.json?ref=${CQL_OLD}&page=2`;
  const bundleNext = `${BUNDLE_2274_URL}?page=2`;
  const link = (next: string): Record<string, string> => ({ link: `<${next}>; rel="next", <${next}>; rel="last"` });
  const bundleBody = { tag_name: 'codeql-bundle-v2.27.4', published_at: BUNDLE_PUBLISHED['2.27.4'] };
  const routes = cqlRoutes(
    {},
    {
      [defaultsUrl(CQL_OLD)]: { body: CQL_DEFAULTS_V4393, headers: link(defaultsNext) },
      [BUNDLE_2274_URL]: { body: bundleBody, headers: link(bundleNext) },
      [defaultsNext]: { body: CQL_DEFAULTS_V4393 },
      [bundleNext]: { body: bundleBody },
    },
  );
  const r = await runAt(cqlPr(t), routes, NOW);
  assert.equal(r.res.exitCode, 0, show('Link headers on the single-object responses', r));
  assert.deepEqual(
    r.calls.filter((u) => u === defaultsNext || u === bundleNext),
    [],
    show('Link headers on the single-object responses', r),
  );
  assert.deepEqual(
    r.calls.filter((u) => u.endsWith('/src/defaults.json')),
    [defaultsUrl(CQL_OLD)],
    show('Link headers on the single-object responses', r),
  );
  assert.deepEqual(bundleRequests(r.calls), [BUNDLE_2274_URL], show('Link headers on the single-object responses', r));
});

test('REQ-BLD-270 dependency-gate passes a bundle Release exactly 30 days old and exits 1 on one a second younger', async (t) => {
  // The bundle Release codeql-bundle-v2.27.4 is dated 2026-11-02T16:13:49Z, after the v4.39.3 Action Release, so it decides the age.
  const ctx = cqlPr(t);
  const atThirty = await runAt(ctx, cqlRoutes(), new Date('2026-12-02T16:13:49Z'));
  assert.equal(atThirty.res.exitCode, 0, show('bundle Release exactly 30 days old', atThirty));
  const younger = await runAt(ctx, cqlRoutes(), new Date('2026-12-02T16:13:48Z'));
  assert.equal(younger.res.exitCode, 1, show('bundle Release a second younger', younger));
  assert.ok(
    younger.res.violations.some(
      (v) => v.includes('github/codeql-action') && /published 2026-11-02T16:13:49(?:\.000)?Z/.test(v) && /eligible 2026-12-02T16:13:49(?:\.000)?Z/.test(v),
    ),
    show('bundle Release a second younger', younger),
  );
});

test('REQ-BLD-270 dependency-gate still exits 2 after four HTTP 500 from the bundle Release when the same pull request also moves gh to a 10-day-old release', async (t) => {
  const headPins = JSON.parse(cqlPins(CQL_OLD)) as { tools: { gh: { version: string } } };
  headPins.tools.gh.version = '2.106.1';
  const ctx = makeGitRepoOnBase(
    t,
    { 'README.md': 'merge base\n', '.github/workflows/ci.yml': cqlCi(CQL_PREV), '.github/tool-pins.json': cqlPins(CQL_PREV) },
    { '.github/workflows/ci.yml': cqlCi(CQL_OLD), '.github/tool-pins.json': JSON.stringify(headPins) },
  );
  const gh: Routes = {
    [`${GH}/repos/cli/cli/releases/tags/v2.106.1`]: { body: { tag_name: 'v2.106.1', published_at: '2026-12-03T12:00:00Z' } },
    [`${GH}/repos/cli/cli/security-advisories`]: { body: [] },
  };
  // Precondition: the 10-day-old gh release alone is an exit-1 finding.
  const ghOnly = await runAt(ctx, cqlRoutes({}, gh), NOW);
  assert.equal(ghOnly.res.exitCode, 1, show('gh 10 days old', ghOnly));
  assert.ok(
    ghOnly.res.violations.some((v) => v.includes('gh') && v.includes('2.106.1')),
    show('gh 10 days old', ghOnly),
  );

  const r = await runAt(ctx, cqlRoutes({}, { ...gh, [BUNDLE_2274_URL]: httpStatus(500) }), NOW);
  assert.equal(r.res.exitCode, 2, show('bundle HTTP 500 beside the gh finding', r));
  assert.ok(
    r.res.violations.some((v) => v.includes(BUNDLE_2274_URL) && v.includes('500')),
    show('bundle HTTP 500 beside the gh finding', r),
  );
  assert.deepEqual(bundleRequests(r.calls), Array(4).fill(BUNDLE_2274_URL), show('bundle HTTP 500 beside the gh finding', r));
});
