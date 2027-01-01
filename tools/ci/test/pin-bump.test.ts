// Tests for automated toolchain pin-bump (`npm run ci:pin-bump`):
// RFC-0008 REQ-BLD-133; D7141-094, D7141-117, D717a-013, D717a-015, D40ff-008.

import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { test } from 'node:test';
import { type PinBumpDeps, type PinBumpPrOp, main, runPinBump } from '../src/pin-bump.ts';

const PLATFORMS = ['darwin-arm64', 'linux-arm64', 'linux-x64', 'win32-arm64', 'win32-x64'] as const;
const NODE_END: Record<string, string> = {
  'darwin-arm64': 'darwin-arm64.tar.xz',
  'linux-arm64': 'linux-arm64.tar.xz',
  'linux-x64': 'linux-x64.tar.xz',
  'win32-arm64': 'win-arm64.zip',
  'win32-x64': 'win-x64.zip',
};
const GH_ASSETS: Record<string, string> = {
  'darwin-arm64': 'macOS_arm64.zip',
  'linux-arm64': 'linux_arm64.tar.gz',
  'linux-x64': 'linux_amd64.tar.gz',
  'win32-arm64': 'windows_arm64.zip',
  'win32-x64': 'windows_amd64.zip',
};
const ACT_ASSETS: Record<string, string> = {
  'darwin-arm64': 'darwin_arm64.tar.gz',
  'linux-arm64': 'linux_arm64.tar.gz',
  'linux-x64': 'linux_amd64.tar.gz',
  'win32-arm64': 'windows_arm64.zip',
  'win32-x64': 'windows_amd64.zip',
};
const GL_ASSETS: Record<string, string> = {
  'darwin-arm64': 'darwin_arm64.tar.gz',
  'linux-arm64': 'linux_arm64.tar.gz',
  'linux-x64': 'linux_x64.tar.gz',
  'win32-arm64': 'windows_arm64.zip',
  'win32-x64': 'windows_x64.zip',
};

const NOW = new Date('2027-02-15T06:23:00Z');
const OLD = '2027-01-01T00:00:00Z';
const YOUNG = '2027-02-10T00:00:00Z';
const sha = (seed: string): string => createHash('sha256').update(seed).digest('hex');
const sha40 = (seed: string): string => sha(seed).slice(0, 40);

const ZIZ_OLD_SHA = sha40('zizmor-v0.8.1');
const ZIZ_NEW_SHA = sha40('zizmor-v0.9.0');
const CQL_OLD_SHA = sha40('codeql-v4.39.3');
const CQL_NEW_SHA = sha40('codeql-v4.40.0');

function makeNodeArchives(ver: string): Record<string, { file: string; sha256: string }> {
  return Object.fromEntries(PLATFORMS.map((p) => [p, { file: `node-v${ver}-${NODE_END[p]}`, sha256: sha(`node-${ver}-${p}`) }]));
}

function makeToolPlatforms(repo: string, bin: string, ver: string, assets: Record<string, string>, nested = false) {
  return Object.fromEntries(
    PLATFORMS.map((p) => {
      const win = p.startsWith('win32-');
      const tpl =
        nested && !win
          ? `${bin}_{version}_${assets[p].replace(/\.(?:zip|tar\.gz)$/, '')}/bin/${bin}`
          : win && nested
            ? `bin/${bin}.exe`
            : win
              ? `${bin}.exe`
              : bin;
      return [
        p,
        {
          path: tpl.replaceAll('{version}', ver),
          pathTemplate: tpl,
          sha256: sha(`${bin}-${ver}-${p}`),
          url: `https://github.com/${repo}/releases/download/v${ver}/${bin}_${ver}_${assets[p]}`,
        },
      ];
    }),
  );
}

function makeFixtureRepo(t: test.TestContext): string {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'viewsesh-pin-bump-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true, maxRetries: 5 }));
  const pins = {
    schemaVersion: 1,
    actions: {
      codeql: {
        bundleVersion: '2.27.4',
        record: 'docs/engineering/tool-evaluations/codeql-action.md',
        repo: 'github/codeql-action',
        sha: CQL_OLD_SHA,
        tag: 'v4.39.3',
        version: '4.39.3',
      },
      zizmor: {
        record: 'docs/engineering/tool-evaluations/zizmor.md',
        repo: 'zizmorcore/zizmor-action',
        sha: ZIZ_OLD_SHA,
        tag: 'v0.8.1',
        version: '1.32.0',
      },
    },
    approvedPackages: {},
    node: {
      approvedLines: [26, 24],
      current: '26.15.0',
      floor: '24.24.0',
      record: 'docs/engineering/tool-evaluations/node.md',
      releases: {
        '24.24.0': { archives: makeNodeArchives('24.24.0'), record: 'docs/engineering/tool-evaluations/node.md', sqlite: '3.54.1' },
        '26.15.0': { archives: makeNodeArchives('26.15.0'), record: 'docs/engineering/tool-evaluations/node.md', sqlite: '3.54.1' },
      },
    },
    npm: { approvedLine: 12, record: 'docs/engineering/tool-evaluations/npm-sbom.md', version: '12.2.2' },
    python: { approvedLine: '3.15', record: 'docs/engineering/tool-evaluations/python.md', version: '3.15.3' },
    tools: {
      actionlint: {
        platforms: makeToolPlatforms('rhysd/actionlint', 'actionlint', '1.7.12', ACT_ASSETS),
        record: 'docs/engineering/tool-evaluations/actionlint.md',
        repo: 'rhysd/actionlint',
        version: '1.7.12',
      },
      gh: {
        platforms: makeToolPlatforms('cli/cli', 'gh', '2.106.0', GH_ASSETS, true),
        record: 'docs/engineering/tool-evaluations/gh.md',
        repo: 'cli/cli',
        version: '2.106.0',
      },
      gitleaks: {
        platforms: makeToolPlatforms('gitleaks/gitleaks', 'gitleaks', '8.30.1', GL_ASSETS),
        record: 'docs/engineering/tool-evaluations/gitleaks.md',
        repo: 'gitleaks/gitleaks',
        version: '8.30.1',
      },
    },
  };
  const files: Record<string, string> = {
    '.node-version': '26.15.0\n',
    '.python-version': '3.15.3\n',
    'package.json': `${JSON.stringify({ name: '@viewsesh/repo', packageManager: 'npm@12.2.2' }, null, 2)}\n`,
    'packages/core/package.json': `${JSON.stringify({ name: '@viewsesh/core', engines: { node: '>=24.24.0' } }, null, 2)}\n`,
    'packages/core/src/search/models.json': '{"model":"granite-embedding-97m-multilingual-r2"}\n',
    'tools/harness-eval/models.json': '{"schemaVersion":1}\n',
    '.github/tool-pins.json': `${JSON.stringify(pins, null, 2)}\n`,
    '.github/workflows/ci.yml': `name: ci\non: push\npermissions: {}\njobs:\n  workflow-lint:\n    runs-on: ubuntu-24.04\n    steps:\n      - name: zizmor 1.32.0\n        uses: zizmorcore/zizmor-action@${ZIZ_OLD_SHA} # v0.8.1\n        with:\n          version: 1.32.0\n          persona: pedantic\n`,
    '.github/workflows/codeql.yml': `name: codeql\non: push\npermissions: {}\njobs:\n  codeql:\n    runs-on: ubuntu-24.04\n    steps:\n      - uses: github/codeql-action/init@${CQL_OLD_SHA} # v4.39.3\n      - uses: github/codeql-action/analyze@${CQL_OLD_SHA} # v4.39.3\n`,
    'docs/engineering/tool-evaluations/node.md': '# Node\n',
    'docs/engineering/tool-evaluations/gh.md': '# gh\n',
  };
  for (const [rel, text] of Object.entries(files)) {
    const abs = path.join(dir, ...rel.split('/'));
    fs.mkdirSync(path.dirname(abs), { recursive: true });
    fs.writeFileSync(abs, text, 'utf8');
  }
  return dir;
}

function shasumsForNode(ver: string): string {
  return PLATFORMS.map((p) => `${sha(`node-${ver}-${p}`)}  node-v${ver}-${NODE_END[p]}`).join('\n');
}

function makeCliRelease(bin: string, ver: string, assets: Record<string, string>, publishedAt: string, tamperPlatform?: string) {
  const checksumLines: string[] = [];
  const assetList: Array<{ name: string; browser_download_url: string; digest?: string }> = [];
  for (const p of PLATFORMS) {
    const name = `${bin}_${ver}_${assets[p]}`;
    const good = sha(`${bin}-${ver}-${p}`);
    const sum = p === tamperPlatform ? sha('tampered') : good;
    checksumLines.push(`${sum}  ${name}`);
    assetList.push({ name, browser_download_url: `https://github.com/example/${bin}/releases/download/v${ver}/${name}`, digest: `sha256:${good}` });
  }
  const sumName = `${bin}_${ver}_checksums.txt`;
  const sumUrl = `https://example.invalid/${bin}/${sumName}`;
  assetList.push({ name: sumName, browser_download_url: sumUrl });
  return {
    release: { tag_name: `v${ver}`, draft: false, prerelease: false, published_at: publishedAt, assets: assetList },
    sumUrl,
    sumText: checksumLines.join('\n'),
  };
}

function makeFetch(routes: Record<string, { status?: number; body: unknown }>): typeof globalThis.fetch {
  return (async (input: string | URL | Request) => {
    const url = typeof input === 'string' ? input : input instanceof URL ? input.toString() : input.url;
    const hit = routes[url];
    if (!hit) return new Response(JSON.stringify({ message: `not found: ${url}` }), { status: 404 });
    const text = typeof hit.body === 'string' ? hit.body : JSON.stringify(hit.body);
    return new Response(text, { status: hit.status ?? 200 });
  }) as typeof globalThis.fetch;
}

function baseRoutes(overrides: Record<string, { status?: number; body: unknown }> = {}): Record<string, { status?: number; body: unknown }> {
  const ghRel = makeCliRelease('gh', '2.107.0', GH_ASSETS, OLD);
  const actRel = makeCliRelease('actionlint', '1.7.12', ACT_ASSETS, OLD);
  const glRel = makeCliRelease('gitleaks', '8.30.1', GL_ASSETS, OLD);
  return {
    'https://nodejs.org/dist/index.json': {
      body: [
        { version: 'v27.0.0', date: '2026-12-01', security: false },
        { version: 'v26.16.0', date: '2027-01-01', security: false },
        { version: 'v26.17.0', date: '2027-02-10', security: false },
        { version: 'v24.25.0', date: '2027-02-10', security: true },
      ],
    },
    // REQ-BLD-278 reads the nodejs/node repository advisories before it fast-tracks the young v24.25.0 security release; the
    // repository publishes none (REF-0008-30), so the list is empty.
    'https://api.github.com/repos/nodejs/node/security-advisories': { body: [] },
    'https://api.github.com/repos/nodejs/node/releases/tags/v26.16.0': { body: { published_at: OLD } },
    'https://api.github.com/repos/nodejs/node/releases/tags/v26.17.0': { body: { published_at: YOUNG } },
    'https://api.github.com/repos/nodejs/node/releases/tags/v24.25.0': { body: { published_at: YOUNG } },
    'https://nodejs.org/dist/v26.16.0/SHASUMS256.txt': { body: shasumsForNode('26.16.0') },
    'https://nodejs.org/dist/v24.25.0/SHASUMS256.txt': { body: shasumsForNode('24.25.0') },
    'https://raw.githubusercontent.com/nodejs/node/v26.16.0/deps/sqlite/sqlite3.h': { body: '#define SQLITE_VERSION        "3.55.0"\n' },
    'https://raw.githubusercontent.com/nodejs/node/v24.25.0/deps/sqlite/sqlite3.h': { body: '#define SQLITE_VERSION        "3.54.2"\n' },
    'https://www.python.org/api/v2/downloads/release/?is_published=true': {
      body: [
        { name: 'Python 3.16.0', release_date: OLD, is_published: true, pre_release: false },
        { name: 'Python 3.15.4', release_date: OLD, is_published: true, pre_release: false },
      ],
    },
    'https://api.github.com/repos/python/cpython/git/ref/tags/v3.15.4': {
      body: { object: { url: 'https://api.github.com/repos/python/cpython/git/tags/t3154' } },
    },
    'https://api.github.com/repos/python/cpython/git/tags/t3154': { body: { tagger: { date: OLD } } },
    'https://raw.githubusercontent.com/actions/python-versions/main/versions-manifest.json': {
      body: [
        {
          version: '3.15.4',
          stable: true,
          files: [
            { platform: 'darwin', arch: 'arm64' },
            { platform: 'linux', arch: 'arm64' },
            { platform: 'linux', arch: 'x64' },
            { platform: 'win32', arch: 'arm64' },
            { platform: 'win32', arch: 'x64' },
          ],
        },
      ],
    },
    'https://registry.npmjs.org/npm': {
      body: { time: { '12.2.2': '2026-10-01T00:00:00Z', '12.3.0': OLD, '13.0.0': OLD } },
    },
    'https://api.github.com/repos/cli/cli/releases?per_page=30': { body: [ghRel.release] },
    [ghRel.sumUrl]: { body: ghRel.sumText },
    'https://api.github.com/repos/rhysd/actionlint/releases?per_page=30': { body: [actRel.release] },
    [actRel.sumUrl]: { body: actRel.sumText },
    'https://api.github.com/repos/gitleaks/gitleaks/releases?per_page=30': { body: [glRel.release] },
    [glRel.sumUrl]: { body: glRel.sumText },
    'https://api.github.com/repos/zizmorcore/zizmor-action/releases?per_page=30': {
      body: [{ tag_name: 'v0.9.0', draft: false, prerelease: false, published_at: OLD }],
    },
    'https://api.github.com/repos/zizmorcore/zizmor-action/tags?per_page=100': {
      body: [{ name: 'v0.9.0', commit: { sha: ZIZ_NEW_SHA } }],
    },
    [`https://api.github.com/repos/zizmorcore/zizmor-action/contents/support/locks?ref=${ZIZ_NEW_SHA}`]: {
      body: [{ name: 'zizmor-1.33.0.txt' }],
    },
    'https://pypi.org/pypi/zizmor/1.33.0/json': { body: { urls: [{ upload_time_iso_8601: OLD }] } },
    'https://api.github.com/repos/github/codeql-action/releases?per_page=30': {
      body: [{ tag_name: 'v4.40.0', draft: false, prerelease: false, published_at: OLD }],
    },
    // REQ-BLD-273 reads the CodeQL Releases list with per_page=100 and a tag's commit through git/ref/tags/<tag>, peeling the annotated
    // tag object upstream serves through git/tags/<sha>; the pinned v4.39.3 peels to actions.codeql.sha.
    'https://api.github.com/repos/github/codeql-action/releases?per_page=100': {
      body: [{ tag_name: 'v4.40.0', draft: false, prerelease: false, published_at: OLD }],
    },
    'https://api.github.com/repos/github/codeql-action/git/ref/tags/v4.40.0': {
      body: { ref: 'refs/tags/v4.40.0', object: { type: 'tag', sha: sha40('tag-object-v4.40.0') } },
    },
    [`https://api.github.com/repos/github/codeql-action/git/tags/${sha40('tag-object-v4.40.0')}`]: {
      body: { sha: sha40('tag-object-v4.40.0'), tag: 'v4.40.0', object: { type: 'commit', sha: CQL_NEW_SHA } },
    },
    'https://api.github.com/repos/github/codeql-action/git/ref/tags/v4.39.3': {
      body: { ref: 'refs/tags/v4.39.3', object: { type: 'tag', sha: sha40('tag-object-v4.39.3') } },
    },
    [`https://api.github.com/repos/github/codeql-action/git/tags/${sha40('tag-object-v4.39.3')}`]: {
      body: { sha: sha40('tag-object-v4.39.3'), tag: 'v4.39.3', object: { type: 'commit', sha: CQL_OLD_SHA } },
    },
    'https://api.github.com/repos/github/codeql-action/tags?per_page=100': {
      body: [{ name: 'v4.40.0', commit: { sha: CQL_NEW_SHA } }],
    },
    [`https://raw.githubusercontent.com/github/codeql-action/${CQL_NEW_SHA}/src/defaults.json`]: { body: { bundleVersion: '2.28.0' } },
    'https://api.github.com/repos/github/codeql-action/releases/tags/codeql-bundle-v2.28.0': { body: { published_at: OLD } },
    ...overrides,
  };
}

test('REQ-BLD-133 bumps eligible Node, floor Node security fix, Python, npm, CLI, atomic zizmor, and codeql with zero md or models edits', async (t) => {
  const root = makeFixtureRepo(t);
  const mintedPerms: Array<Record<string, string>> = [];
  const prs: PinBumpPrOp[] = [];
  const deps: PinBumpDeps = {
    fetch: makeFetch(baseRoutes()),
    now: () => NOW,
    sleep: async () => {},
    mintToken: async (_repo, _id, _key, perms) => {
      mintedPerms.push(perms);
      return 'ghs_fake_token';
    },
    openOrUpdatePr: async (op) => {
      prs.push(op);
      return { url: `https://github.com/nobul-tech/viewsesh/pull/${prs.length}`, action: 'created' };
    },
  };
  const res = await runPinBump({ root, repo: 'nobul-tech/viewsesh', env: { VIEWSESH_APP_ID: '123', VIEWSESH_APP_PRIVATE_KEY: 'KEY' } }, deps);
  assert.equal(res.exitCode, 0, JSON.stringify(res.errors));
  assert.equal(res.inactive, false);
  assert.deepEqual(mintedPerms, [{ contents: 'write', pull_requests: 'write', workflows: 'write' }]);
  const byPin = new Map(res.changes.map((c) => [c.pin, c]));
  assert.equal(byPin.get('node')?.to, '26.16.0');
  assert.equal(byPin.get('node.floor')?.to, '24.25.0');
  assert.equal(byPin.get('node.floor')?.securityFix, true);
  assert.equal(byPin.get('python')?.to, '3.15.4');
  assert.equal(byPin.get('npm')?.to, '12.3.0');
  assert.equal(byPin.get('gh')?.to, '2.107.0');
  assert.equal(byPin.get('zizmor')?.to, 'v0.9.0/1.33.0');
  assert.equal(byPin.get('codeql')?.to, 'v4.40.0/2.28.0');

  const nodePins = JSON.parse(byPin.get('node')!.files['.github/tool-pins.json']) as {
    node: { current: string; releases: Record<string, { sqlite: string }> };
  };
  assert.equal(nodePins.node.current, '26.16.0');
  assert.equal(nodePins.node.releases['26.16.0'].sqlite, '3.55.0');
  assert.equal(nodePins.node.releases['26.15.0'], undefined);
  assert.equal(byPin.get('node')!.files['.node-version'], '26.16.0\n');

  const floorPkg = JSON.parse(byPin.get('node.floor')!.files['packages/core/package.json']) as { engines: { node: string } };
  assert.equal(floorPkg.engines.node, '>=24.25.0');

  const ghPins = JSON.parse(byPin.get('gh')!.files['.github/tool-pins.json']) as {
    tools: { gh: { version: string; platforms: Record<string, { path: string }> } };
  };
  assert.equal(ghPins.tools.gh.platforms['linux-x64'].path, 'gh_2.107.0_linux_amd64/bin/gh');

  const zizCi = byPin.get('zizmor')!.files['.github/workflows/ci.yml'];
  assert.ok(zizCi.includes(`zizmorcore/zizmor-action@${ZIZ_NEW_SHA} # v0.9.0`));
  assert.ok(zizCi.includes('version: 1.33.0'));

  const cqlWf = byPin.get('codeql')!.files['.github/workflows/codeql.yml'];
  assert.ok(cqlWf.includes(`github/codeql-action/init@${CQL_NEW_SHA} # v4.40.0`));

  // Zero .md edits (D717a-013) and zero models.json edits (D7141-117).
  for (const ch of res.changes) {
    for (const rel of Object.keys(ch.files)) {
      assert.equal(rel.endsWith('.md'), false, `must not edit markdown file ${rel}`);
      assert.equal(rel.endsWith('models.json'), false, `must not edit models.json ${rel}`);
    }
  }
  assert.equal(prs.length, res.changes.length);
});

test('REQ-BLD-133 exits 0 with pending bumps summary when App secrets are unset and skips Python cleanly when python-versions lags', async (t) => {
  const root = makeFixtureRepo(t);
  const summaryPath = path.join(root, 'step-summary.md');
  const routes = baseRoutes({
    'https://raw.githubusercontent.com/actions/python-versions/main/versions-manifest.json': {
      body: [{ version: '3.15.4', stable: true, files: [{ platform: 'linux', arch: 'x64' }] }],
    },
  });
  const written: string[] = [];
  const res = await runPinBump(
    { root, repo: 'nobul-tech/viewsesh', env: { GITHUB_STEP_SUMMARY: summaryPath } },
    {
      fetch: makeFetch(routes),
      now: () => NOW,
      sleep: async () => {},
      writeSummary: (_p, md) => written.push(md),
    },
  );
  assert.equal(res.exitCode, 0);
  assert.equal(res.inactive, true);
  assert.equal(res.openedPrs.length, 0);
  assert.ok(res.skipped.some((s) => s.pin === 'python' && /python-versions|platform/i.test(s.reason)));
  assert.equal(
    res.changes.some((c) => c.pin === 'python'),
    false,
  );
  assert.ok(written.length === 1 && written[0].includes('26.16.0') && /VIEWSESH_APP_ID|inactive/i.test(written[0]));
});

test('REQ-BLD-133 fails closed on CLI asset.digest vs checksums mismatch and on HTTP 403 workflows write permission', async (t) => {
  const root = makeFixtureRepo(t);
  const badGh = makeCliRelease('gh', '2.107.0', GH_ASSETS, OLD, 'linux-x64');
  const routes = baseRoutes({
    'https://api.github.com/repos/cli/cli/releases?per_page=30': { body: [badGh.release] },
    [badGh.sumUrl]: { body: badGh.sumText },
  });
  const opened: string[] = [];
  const res1 = await runPinBump(
    { root, repo: 'nobul-tech/viewsesh', env: { VIEWSESH_APP_ID: '123', VIEWSESH_APP_PRIVATE_KEY: 'KEY' } },
    {
      fetch: makeFetch(routes),
      now: () => NOW,
      sleep: async () => {},
      mintToken: async () => 'ghs_tok',
      openOrUpdatePr: async (op) => {
        opened.push(op.change.pin);
        return { url: 'https://example.invalid/pr/1', action: 'created' };
      },
    },
  );
  assert.equal(res1.exitCode, 1);
  assert.equal(opened.includes('gh'), false);
  const ckErr = res1.errors.find((e) => e.pin === 'gh' && e.kind === 'checksum-mismatch');
  assert.ok(ckErr !== undefined, JSON.stringify(res1.errors));
  assert.ok(ckErr.message.includes(sha('tampered')) && ckErr.message.includes(sha('gh-2.107.0-linux-x64')));

  const res403 = await runPinBump(
    { root, repo: 'nobul-tech/viewsesh', env: { VIEWSESH_APP_ID: '123', VIEWSESH_APP_PRIVATE_KEY: 'KEY' } },
    {
      fetch: makeFetch(baseRoutes()),
      now: () => NOW,
      sleep: async () => {},
      mintToken: async () => {
        throw new Error('HTTP 403: Resource not accessible by integration (workflows: write denied)');
      },
    },
  );
  assert.equal(res403.exitCode, 1);
  assert.equal(res403.openedPrs.length, 0);
  const pErr = res403.errors.find((e) => e.kind === 'http-403-workflows');
  assert.ok(pErr !== undefined && /workflows/i.test(pErr.remediation));
});

test('REQ-BLD-133 CLI main supports --help and --dry-run', async (t) => {
  const root = makeFixtureRepo(t);
  const out: string[] = [];
  assert.equal(await main(['--help'], root, {}, { stdout: (s) => out.push(s) }), 0);
  assert.match(out.join(''), /--dry-run/);
  const out2: string[] = [];
  const code = await main(
    ['--dry-run', '--root', root],
    root,
    {},
    { fetch: makeFetch(baseRoutes()), now: () => NOW, sleep: async () => {}, stdout: (s) => out2.push(s) },
  );
  assert.equal(code, 0);
  assert.match(out2.join(''), /26\.16\.0/);
});

test('REQ-BLD-133 fast-tracks npm security advisory, preserves Biome inline approvedLines, and fails closed on upstream or JSON errors', async (t) => {
  const root = makeFixtureRepo(t);
  const npmSecRoutes = baseRoutes({
    'https://registry.npmjs.org/npm': { body: { time: { '12.2.2': '2026-10-01T00:00:00Z', '12.3.1': YOUNG } } },
    'https://api.github.com/repos/npm/cli/security-advisories': {
      body: [{ ghsa_id: 'GHSA-npm-1231', state: 'published', vulnerabilities: [{ first_patched_version: '12.3.1' }] }],
    },
    // REQ-BLD-278 reads the reviewed global advisories for npm and npm before it fast-tracks 12.3.1; no entry covers it here.
    'https://api.github.com/advisories?type=reviewed&ecosystem=npm&affects=npm&per_page=100': { body: [] },
  });
  const secRes = await runPinBump(
    { root, repo: 'nobul-tech/viewsesh', dryRun: true },
    { fetch: makeFetch(npmSecRoutes), now: () => NOW, sleep: async () => {} },
  );
  const npmCh = secRes.changes.find((c) => c.pin === 'npm');
  assert.equal(npmCh?.to, '12.3.1');
  assert.equal(npmCh?.securityFix, true);
  assert.equal(npmCh?.advisory, 'GHSA-npm-1231');
  assert.match(npmCh!.files['.github/tool-pins.json'], /"approvedLines": \[26, 24\]/);

  const outageRes = await runPinBump(
    { root, repo: 'nobul-tech/viewsesh', dryRun: true },
    { fetch: makeFetch(baseRoutes({ 'https://nodejs.org/dist/index.json': { status: 500, body: 'boom' } })), now: () => NOW, sleep: async () => {} },
  );
  assert.equal(outageRes.exitCode, 1);
  assert.ok(outageRes.errors.some((e) => e.kind === 'upstream-error' && e.remediation.length > 0));

  fs.writeFileSync(path.join(root, '.github', 'tool-pins.json'), '{ bad json\n', 'utf8');
  const badJsonRes = await runPinBump(
    { root, repo: 'nobul-tech/viewsesh', dryRun: true },
    { fetch: makeFetch(baseRoutes()), now: () => NOW, sleep: async () => {} },
  );
  assert.equal(badJsonRes.exitCode, 2);
  assert.ok(badJsonRes.errors.some((e) => e.kind === 'invalid-config' && e.remediation.length > 0));
});

// RFC-0008 REQ-BLD-270, REQ-BLD-271 and REQ-BLD-273 (D2f16-010, D2f16-011; P15: upstream shape).
// github/codeql-action writes src/defaults.json with the bundle tag prefix: at v4.39.3 it holds
// {"bundleVersion": "codeql-bundle-v2.27.4", "cliVersion": "2.27.4", "priorBundleVersion": "codeql-bundle-v2.27.3", "priorCliVersion": "2.27.3"},
// and v4.39.7 (commit 536ab0cf61cdc964bbc218ac93b5274e7c297b2c) holds codeql-bundle-v2.27.7 (read with gh api on 2026-12-31). The bodies
// below follow that shape; their other versions, the other commit SHAs and every Release date are synthetic.
// The recorded feeds answer: the Releases list (releases?per_page=100, later pages linked through Link), a tag's commit
// (git/ref/tags/<tag>, whose annotated tag object git/tags/<sha> peels to the commit, as upstream serves its tags; S27),
// src/defaults.json on raw.githubusercontent.com at that commit, the bundle Release (releases/tags/codeql-bundle-v<X.Y.Z>) and the
// repository advisories (security-advisories). They hold no tags list (tags?per_page=100): REQ-BLD-273 reads each tag's ref.
type Route = { status?: number; body: unknown; headers?: Record<string, string> };
type RouteSpec = Route | ((attempt: number) => Route);
const CQL_API = 'https://api.github.com/repos/github/codeql-action';
const CQL_REL = `${CQL_API}/releases/tags/`;
const CQL_ADV = `${CQL_API}/security-advisories`;
const CQL_LIST = `${CQL_API}/releases?per_page=100`;
const CQL_GLOBAL_ADV = 'https://api.github.com/advisories?type=reviewed&ecosystem=actions&affects=github/codeql-action';
const CQL_V4397_SHA = '536ab0cf61cdc964bbc218ac93b5274e7c297b2c';
const [CQL_V4392_SHA, CQL_V4394_SHA, CQL_V4395_SHA] = [sha40('codeql-v4.39.2'), sha40('codeql-v4.39.4'), sha40('codeql-v4.39.5')];
const [CQL_V4399_SHA, CQL_V43910_SHA, CQL_V500_SHA] = [sha40('codeql-v4.39.9'), sha40('codeql-v4.39.10'), sha40('codeql-v5.0.0')];
// NOW minus 45, 40, 30 and 10 days, and NOW minus 30 days plus one second.
const [FORTY_FIVE_DAYS_OLD, FORTY_DAYS_OLD, THIRTY_DAYS_OLD] = ['2027-01-01T06:23:00Z', '2027-01-06T06:23:00Z', '2027-01-16T06:23:00Z'];
const [TEN_DAYS_OLD, THIRTY_DAYS_LESS_ONE_SECOND] = ['2027-02-05T06:23:00Z', '2027-01-16T06:23:01Z'];
const defaultsUrl = (commit: string): string => `https://raw.githubusercontent.com/github/codeql-action/${commit}/src/defaults.json`;
const tagRefUrl = (tag: string): string => `${CQL_API}/git/ref/tags/${tag}`;
const cqlDefaults = (cli: string, prior: string, bundleVersion = `codeql-bundle-v${cli}`): Record<string, string> => ({
  bundleVersion,
  cliVersion: cli,
  priorBundleVersion: `codeql-bundle-v${prior}`,
  priorCliVersion: prior,
});
type CqlRelease = {
  tag: string;
  sha: string;
  published: string;
  defaults: unknown;
  bundle: string;
  bundlePublished: string;
  prerelease?: boolean;
  /** A lightweight tag, whose ref object is the commit itself; upstream tags are annotated. */
  lightweight?: boolean;
};
const cqlRelease = (tag: string, commit: string, published: string, bundle: string, prior: string, bundlePublished: string): CqlRelease => ({
  tag,
  sha: commit,
  published,
  defaults: cqlDefaults(bundle, prior),
  bundle,
  bundlePublished,
});
const V5_0_0 = (over: Partial<CqlRelease> = {}): CqlRelease => ({ ...cqlRelease('v5.0.0', CQL_V500_SHA, OLD, '2.28.1', '2.28.0', OLD), ...over });
/** v4.40.0, whose bundleVersion codeql-bundle-v2.28.0 holds a single 0 group (no leading zero). */
const V4_40_0 = (over: Partial<CqlRelease> = {}): CqlRelease => ({
  ...cqlRelease('v4.40.0', CQL_NEW_SHA, FORTY_DAYS_OLD, '2.28.0', '2.27.10', FORTY_DAYS_OLD),
  ...over,
});
const V4_39_10 = (over: Partial<CqlRelease> = {}): CqlRelease => ({
  ...cqlRelease('v4.39.10', CQL_V43910_SHA, FORTY_DAYS_OLD, '2.27.10', '2.27.9', FORTY_DAYS_OLD),
  ...over,
});
const V4_39_9 = (over: Partial<CqlRelease> = {}): CqlRelease => ({
  ...cqlRelease('v4.39.9', CQL_V4399_SHA, FORTY_DAYS_OLD, '2.27.9', '2.27.8', FORTY_DAYS_OLD),
  ...over,
});
const V4_39_7 = (over: Partial<CqlRelease> = {}): CqlRelease => ({ ...cqlRelease('v4.39.7', CQL_V4397_SHA, OLD, '2.27.7', '2.27.6', OLD), ...over });
const V4_39_5 = (over: Partial<CqlRelease> = {}): CqlRelease => ({
  ...cqlRelease('v4.39.5', CQL_V4395_SHA, '2026-12-20T00:00:00Z', '2.27.5', '2.27.4', '2026-12-19T00:00:00Z'),
  ...over,
});
const V4_39_4 = (over: Partial<CqlRelease> = {}): CqlRelease => ({
  ...cqlRelease('v4.39.4', CQL_V4394_SHA, FORTY_DAYS_OLD, '2.27.4', '2.27.3', FORTY_FIVE_DAYS_OLD),
  ...over,
});
const V4_39_3 = (over: Partial<CqlRelease> = {}): CqlRelease => ({
  ...cqlRelease('v4.39.3', CQL_OLD_SHA, '2026-10-30T00:00:00Z', '2.27.4', '2.27.3', '2026-11-02T16:13:49Z'),
  ...over,
});
const V4_39_2 = (over: Partial<CqlRelease> = {}): CqlRelease => ({
  ...cqlRelease('v4.39.2', CQL_V4392_SHA, '2026-10-20T00:00:00Z', '2.27.3', '2.27.2', '2026-10-19T00:00:00Z'),
  ...over,
});
/** Release dates that make a release 10 days old by both its Action Release and its bundle Release. */
const YOUNG_10 = { published: TEN_DAYS_OLD, bundlePublished: TEN_DAYS_OLD };
/** The CodeQL Action release tags these tests use; a release-tag request for any other tag is a bundle lookup or a fallback. */
const CQL_TAGS = ['v5.0.0', 'v4.40.0', 'v4.39.10', 'v4.39.9', 'v4.39.7', 'v4.39.5', 'v4.39.4', 'v4.39.3', 'v4.39.2'];
const releaseItem = (r: CqlRelease): Record<string, unknown> => ({
  tag_name: r.tag,
  name: r.tag,
  draft: false,
  prerelease: r.prerelease ?? false,
  published_at: r.published,
  assets: [],
});
/** The synthetic SHA of a release's annotated tag object, and the git/tags URL that peels it. */
const tagObjSha = (tag: string): string => sha40(`codeql-tag-object-${tag}`);
const tagObjUrl = (tag: string): string => `${CQL_API}/git/tags/${tagObjSha(tag)}`;
/** git/ref/tags/<tag> in the upstream shape: an annotated tag object, or for a lightweight tag the commit itself. */
const tagRef = (r: CqlRelease): Route => ({
  body: {
    ref: `refs/tags/${r.tag}`,
    url: tagRefUrl(r.tag),
    object: r.lightweight
      ? { type: 'commit', sha: r.sha, url: `${CQL_API}/git/commits/${r.sha}` }
      : { type: 'tag', sha: tagObjSha(r.tag), url: tagObjUrl(r.tag) },
  },
});
/** git/tags/<sha> in the upstream shape: the annotated tag object, whose object is `commit` (the release's commit unless given). */
const tagObject = (r: CqlRelease, commit = r.sha): Route => ({
  body: {
    sha: tagObjSha(r.tag),
    url: tagObjUrl(r.tag),
    tag: r.tag,
    message: `${r.tag}\n`,
    tagger: { name: 'github-actions[bot]', email: 'github-actions@example.invalid', date: r.published },
    object: { type: 'commit', sha: commit, url: `${CQL_API}/git/commits/${commit}` },
  },
});
/** git/tags/<sha> for a release's annotated tag object whose object is of `type` (a `tree`, say) at `objSha`. */
const tagObjectTo = (r: CqlRelease, type: string, objSha: string): Route => {
  const body = tagObject(r).body as Record<string, unknown>;
  return { body: { ...body, object: { type, sha: objSha, url: `${CQL_API}/git/${type}s/${objSha}` } } };
};
/**
 * Routes for a release whose annotated tag object points at a further tag object, six levels deep: git/tags/<chain[i]> answers a
 * tag object whose object is the tag chain[i + 1], so five peel requests still end on a tag and a sixth would ask for chain[5].
 */
const tagChain = (r: CqlRelease): { routes: Record<string, RouteSpec>; urls: string[] } => {
  const chain = [tagObjSha(r.tag), ...[1, 2, 3, 4, 5, 6].map((i) => sha40(`codeql-tag-chain-${r.tag}-${i}`))];
  const urls = chain.map((s) => `${CQL_API}/git/tags/${s}`);
  const routes: Record<string, RouteSpec> = {};
  for (let i = 0; i < 6; i += 1)
    routes[urls[i]] = {
      body: { sha: chain[i], url: urls[i], tag: r.tag, message: `${r.tag}\n`, object: { type: 'tag', sha: chain[i + 1], url: urls[i + 1] } },
    };
  return { routes, urls };
};
/**
 * Routes for a release whose annotated tag object reaches its commit at peel `peels`: git/tags/<chain[i]> answers a tag object whose
 * object is the tag chain[i + 1], and the last one answers the release's commit. `urls` are the peel requests in order.
 */
const peelChain = (r: CqlRelease, peels: number): { routes: Record<string, Route>; urls: string[] } => {
  const chain = [tagObjSha(r.tag), ...Array.from({ length: peels - 1 }, (_, i) => sha40(`codeql-peel-${r.tag}-${i + 1}`))];
  const urls = chain.map((s) => `${CQL_API}/git/tags/${s}`);
  const routes: Record<string, Route> = {};
  chain.forEach((s, i) => {
    const object =
      i + 1 < peels ? { type: 'tag', sha: chain[i + 1], url: urls[i + 1] } : { type: 'commit', sha: r.sha, url: `${CQL_API}/git/commits/${r.sha}` };
    routes[urls[i]] = { body: { sha: s, url: urls[i], tag: r.tag, message: `${r.tag}\n`, object } };
  });
  return { routes, urls };
};
/** The ref routes of a release: git/ref/tags/<tag>, and git/tags/<sha> for an annotated tag. */
const refRoutes = (r: CqlRelease): Record<string, RouteSpec> =>
  r.lightweight ? { [tagRefUrl(r.tag)]: tagRef(r) } : { [tagRefUrl(r.tag)]: tagRef(r), [tagObjUrl(r.tag)]: tagObject(r) };
/** baseRoutes without its CodeQL Action feeds, the pinned v4.39.3's ref routes, the feeds of `releases` (one Releases page, newest
 * first), then `extra`. */
function cqlRoutes(releases: CqlRelease[], extra: Record<string, RouteSpec> = {}): Record<string, RouteSpec> {
  const base = Object.fromEntries(Object.entries(baseRoutes()).filter(([url]) => !url.includes('github/codeql-action')));
  const routes: Record<string, RouteSpec> = {
    [CQL_LIST]: { body: releases.map(releaseItem) },
    [CQL_ADV]: { body: [] },
    // REQ-BLD-278 reads the reviewed global advisories for actions and github/codeql-action before a fast track; empty here.
    [CQL_GLOBAL_ADV]: { body: [] },
    ...refRoutes(V4_39_3()),
  };
  for (const r of releases) {
    Object.assign(routes, refRoutes(r));
    routes[`${CQL_REL}${r.tag}`] = { body: releaseItem(r) };
    routes[defaultsUrl(r.sha)] = { body: r.defaults };
    routes[`${CQL_REL}codeql-bundle-v${r.bundle}`] = { body: { tag_name: `codeql-bundle-v${r.bundle}`, published_at: r.bundlePublished } };
  }
  return { ...base, ...routes, ...extra };
}
/** Route lookup key: the URL without `per_page` or `page=1` and with its query sorted, so page size, an explicit first page and
 * parameter order do not matter. */
const normUrl = (raw: string): string => {
  const u = new URL(raw);
  u.searchParams.delete('per_page');
  if (u.searchParams.get('page') === '1') u.searchParams.delete('page');
  u.searchParams.sort();
  return u.toString();
};
/** A fetch over `routes` (exact URL first, then normUrl) that records every request; a route function receives the attempt count. */
function recordingFetch(routes: Record<string, RouteSpec>): { fetch: typeof globalThis.fetch; calls: string[] } {
  const calls: string[] = [];
  const counts = new Map<string, number>();
  const table = new Map(Object.entries(routes).map(([k, v]) => [normUrl(k), v]));
  const fetchImpl = (async (input: string | URL | Request) => {
    const url = typeof input === 'string' ? input : input instanceof URL ? input.toString() : input.url;
    calls.push(url);
    const key = normUrl(url);
    const n = counts.get(key) ?? 0;
    counts.set(key, n + 1);
    const spec = Object.hasOwn(routes, url) ? routes[url] : table.get(key);
    const hit = typeof spec === 'function' ? spec(n) : spec;
    if (!hit) return new Response(JSON.stringify({ message: `not found: ${url}` }), { status: 404 });
    return new Response(typeof hit.body === 'string' ? hit.body : JSON.stringify(hit.body), { status: hit.status ?? 200, headers: hit.headers });
  }) as typeof globalThis.fetch;
  return { fetch: fetchImpl, calls };
}
/** A route that answers HTTP `status` for its first `n` attempts and `ok` afterwards. */
const failingThen =
  (n: number, ok: Route, status = 500): ((attempt: number) => Route) =>
  (attempt) =>
    attempt < n ? { status, body: { message: `HTTP ${status}` } } : ok;
const httpStatus = (status: number): Route => ({ status, body: { message: `HTTP ${status}` } });
/** Requests for `url`, matched by normUrl. */
const requestsTo = (calls: string[], url: string): number => calls.filter((u) => normUrl(u) === normUrl(url)).length;
type PrResult = { url: string; action: 'created' | 'updated' };
type CqlRunOpts = { secrets?: boolean; fetchWrap?: (f: typeof globalThis.fetch) => typeof globalThis.fetch; now?: Date };
/** Runs pin-bump (App secrets set unless `secrets` is false, at NOW unless `now` is given), recording requests and the pull requests it opens. */
async function runCql(root: string, routes: Record<string, RouteSpec>, opts: CqlRunOpts = {}) {
  const { fetch: rec, calls } = recordingFetch(routes);
  const opened: PinBumpPrOp[] = [];
  const env = opts.secrets === false ? {} : { VIEWSESH_APP_ID: '123', VIEWSESH_APP_PRIVATE_KEY: 'KEY' };
  const res = await runPinBump(
    { root, repo: 'nobul-tech/viewsesh', env },
    {
      fetch: opts.fetchWrap ? opts.fetchWrap(rec) : rec,
      now: () => opts.now ?? NOW,
      sleep: async () => {},
      mintToken: async () => 'ghs_tok',
      ...(opts.fetchWrap
        ? {}
        : {
            openOrUpdatePr: async (op: PinBumpPrOp): Promise<PrResult> => {
              opened.push(op);
              return { url: `https://example.invalid/pr/${opened.length}`, action: 'created' };
            },
          }),
    },
  );
  const cql = opened.find((op) => op.change.pin === 'codeql')?.change ?? (opts.secrets === false ? res.changes.find((c) => c.pin === 'codeql') : undefined);
  const detail = `exit ${res.exitCode}\nerrors: ${JSON.stringify(res.errors)}\nsummary:\n${res.summaryMarkdown}\nrequests:\n${calls.join('\n')}`;
  return { res, calls, opened, cql, detail };
}
type CodeqlPins = { actions: { codeql: Record<string, string> } };
/** The `actions.codeql` fields REQ-BLD-273 moves: sha, tag, version and bare bundleVersion. */
const codeqlPin = (files: Record<string, string>): Record<string, string | undefined> => {
  const { sha: pinSha, tag, version, bundleVersion } = (JSON.parse(files['.github/tool-pins.json']) as CodeqlPins).actions.codeql;
  return { sha: pinSha, tag, version, bundleVersion };
};
/** Release-tag requests other than the CodeQL Action's own release tags: the bundle Release lookups and any fallback. */
const bundleRequests = (calls: string[]): string[] => calls.filter((u) => u.startsWith(CQL_REL) && !CQL_TAGS.some((tag) => u === `${CQL_REL}${tag}`));
/** Job-summary lines naming every one of `names`; an array entry is satisfied by any one of its strings, a RegExp entry by a match. */
const summaryLines = (md: string, ...names: Array<string | string[] | RegExp>): string[] =>
  md.split('\n').filter((l) => names.every((n) => (n instanceof RegExp ? n.test(l) : Array.isArray(n) ? n.some((x) => l.includes(x)) : l.includes(n))));
/** True when a job-summary line names `version` and lists it as `waiting` (REQ-BLD-271). */
const listsWaiting = (md: string, version: string): boolean => summaryLines(md, version).some((l) => /\bwaiting\b/i.test(l));
/** Requests naming a release's commit SHA or ending in its tag. */
const requestsFor = (calls: string[], r: CqlRelease): string[] => calls.filter((u) => u.includes(r.sha) || u.endsWith(`/${r.tag}`));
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
/** The bare word `absent` (REQ-BLD-270's form of a missing value), not the quoted string "absent". */
const ABSENT_WORD = /(?:^|[^\w"])absent(?:[^\w"]|$)/;
/** A job-summary line that names an HTTP 200 as a status; after an HTTP 200 a line names the parse error and no status (REQ-BLD-271). */
const STATUS_200 = /\b200\b/;
/** The rejected-value form inside a Markdown code span, as REQ-BLD-271 has the job summary print a rejected raw value. */
const codeSpan = (value: unknown): string => `\`${rejectedForm(value)}\``;
/** End of a 200-character raw value; cut to 80 code points, a printed value holds none of it. */
const RAW_TAIL = 'RAW-TAIL-MARKER';
/** The Markdown link syntax inside RAW_200. */
const LINK_SYNTAX = '[link](https://example.invalid/injected)';
/** A 200-character raw value holding a newline (10th), a backtick (20th) and Markdown link syntax, all inside the first 80 code points. */
const RAW_200 = (() => {
  const head = `zq-marker\nxxxxxxxxx\`${LINK_SYNTAX}`;
  return `${head}${'y'.repeat(200 - head.length - RAW_TAIL.length)}${RAW_TAIL}`;
})();
/** A route that throws the error fetch throws when the network fails. */
const networkError = (): Route => {
  throw new TypeError('fetch failed');
};
// A repository advisory in the shape GET /repos/github/codeql-action/security-advisories returns (ghsa_id, summary, description, state,
// withdrawn_at and vulnerabilities[] whose entries carry package {ecosystem, name}, vulnerable_version_range, free-text patched_versions
// and a null first_patched_version; S27). Upstream serves an advisory with two github/codeql-action entries, one per major line. The
// identifier, dates, versions and text are synthetic.
const ADV_SUMMARY = 'Synthetic summary: CodeQL Action init step exposes a token';
const ADV_DESCRIPTION = 'Synthetic description with [a link](https://example.invalid/advisory) and `code`.';
const advEntry = (patched: string | null, over: Record<string, unknown> = {}): Record<string, unknown> => ({
  package: { ecosystem: 'actions', name: 'github/codeql-action' },
  vulnerable_version_range: `< ${patched ?? '4.39.5'}`,
  patched_versions: patched,
  first_patched_version: null,
  vulnerable_functions: [],
  ...over,
});
/** The two-entry upstream shape: patched_versions 4.39.5 on the v4 line and 3.39.5 on the v3 line. */
const TWO_ENTRIES = (): Array<Record<string, unknown>> => [
  advEntry('4.39.5', { vulnerable_version_range: '>= 4.0.0, < 4.39.5' }),
  advEntry('3.39.5', { vulnerable_version_range: '< 3.39.5' }),
];
const cqlAdvisory = (ghsaId: string, entries: Array<Record<string, unknown>>, over: Record<string, unknown> = {}): Record<string, unknown> => ({
  ghsa_id: ghsaId,
  cve_id: null,
  url: `${CQL_API}/security-advisories/${ghsaId}`,
  html_url: `https://github.com/github/codeql-action/security/advisories/${ghsaId}`,
  summary: ADV_SUMMARY,
  description: ADV_DESCRIPTION,
  severity: 'high',
  state: 'published',
  published_at: '2027-02-06T00:00:00Z',
  updated_at: '2027-02-06T00:00:00Z',
  withdrawn_at: null,
  vulnerabilities: entries,
  ...over,
});
/** Rewrites `.github/tool-pins.json` `actions.codeql` in the fixture repository at `root` through `edit`, which also gets the whole file. */
function editCodeqlPin(root: string, edit: (q: Record<string, string>, pins: CodeqlPins) => void): void {
  const file = path.join(root, '.github', 'tool-pins.json');
  const pins = JSON.parse(fs.readFileSync(file, 'utf8')) as CodeqlPins;
  edit(pins.actions.codeql, pins);
  fs.writeFileSync(file, `${JSON.stringify(pins, null, 2)}\n`, 'utf8');
}

test('REQ-BLD-270 pin-bump reads prefixed codeql-bundle-v2.27.7 and bare 2.27.7 alike for v4.39.7, requesting only releases/tags/codeql-bundle-v2.27.7, using the bundle date in max(action, bundle) and writing bare 2.27.7', async (t) => {
  const root = makeFixtureRepo(t);
  // A third run serves the prefixed value with a Link header carrying rel="next" on both the src/defaults.json response and the bundle
  // Release response. Both next URLs sit on https://api.github.com/ and are routed, so only REQ-BLD-270's single-object rule leaves them
  // unrequested.
  const bundleUrl = `${CQL_REL}codeql-bundle-v2.27.7`;
  const defaultsNext = `${CQL_API}/contents/src/defaults.json?ref=${CQL_V4397_SHA}&page=2`;
  const bundleNext = `${bundleUrl}?page=2`;
  const link = (next: string): Record<string, string> => ({ link: `<${next}>; rel="next", <${next}>; rel="last"` });
  const runs: Array<[string, boolean]> = [
    ['codeql-bundle-v2.27.7', false],
    ['2.27.7', false],
    ['codeql-bundle-v2.27.7', true],
  ];
  for (const [bundleVersion, withLink] of runs) {
    const label = withLink ? `${bundleVersion} with Link rel="next" on src/defaults.json and the bundle Release` : bundleVersion;
    const release = V4_39_7({ defaults: cqlDefaults('2.27.7', '2.27.6', bundleVersion), bundlePublished: '2027-01-05T10:00:00Z' });
    const bundleBody = { tag_name: 'codeql-bundle-v2.27.7', published_at: release.bundlePublished };
    const linkRoutes: Record<string, RouteSpec> = withLink
      ? {
          [defaultsUrl(CQL_V4397_SHA)]: { body: release.defaults, headers: link(defaultsNext) },
          [bundleUrl]: { body: bundleBody, headers: link(bundleNext) },
          [defaultsNext]: { body: release.defaults },
          [bundleNext]: { body: bundleBody },
        }
      : {};
    const routes = cqlRoutes([release], linkRoutes);
    const r = await runCql(root, routes);
    if (withLink) {
      assert.deepEqual(
        r.calls.filter((u) => normUrl(u) === normUrl(defaultsNext) || normUrl(u) === normUrl(bundleNext)),
        [],
        `${label}: a single-object response's Link is never followed\n${r.detail}`,
      );
      assert.equal(requestsTo(r.calls, defaultsUrl(CQL_V4397_SHA)), 1, `${label}\n${r.detail}`);
    }
    assert.ok(r.cql, `${label}: no codeql pull request\n${r.detail}`);
    assert.deepEqual(codeqlPin(r.cql.files), { sha: CQL_V4397_SHA, tag: 'v4.39.7', version: '4.39.7', bundleVersion: '2.27.7' }, `${label}\n${r.detail}`);
    // max(action 2027-01-01, bundle 2027-01-05T10:00:00Z) is the bundle Release date for both spellings.
    assert.equal(r.cql.publishedAt, '2027-01-05T10:00:00.000Z', `${label}\n${r.detail}`);
    assert.deepEqual(bundleRequests(r.calls), [`${CQL_REL}codeql-bundle-v2.27.7`], `${label}\n${r.detail}`);
  }
});

test('REQ-BLD-270 pin-bump moves CodeQL to v4.39.7 when its bundle Release returns HTTP 500 three times and HTTP 200 on the fourth attempt', async (t) => {
  const root = makeFixtureRepo(t);
  const bundle: Route = { body: { tag_name: 'codeql-bundle-v2.27.7', published_at: OLD } };
  const r = await runCql(root, cqlRoutes([V4_39_7()], { [`${CQL_REL}codeql-bundle-v2.27.7`]: failingThen(3, bundle) }));
  assert.equal(r.res.exitCode, 0, r.detail);
  assert.ok(r.cql, r.detail);
  assert.deepEqual(codeqlPin(r.cql.files), { sha: CQL_V4397_SHA, tag: 'v4.39.7', version: '4.39.7', bundleVersion: '2.27.7' }, r.detail);
  assert.deepEqual(bundleRequests(r.calls), Array(4).fill(`${CQL_REL}codeql-bundle-v2.27.7`), r.detail);
});

test('REQ-BLD-271 pin-bump exits 0 when every CodeQL candidate resolves through its annotated tag ref, writing the peeled commit and never the tag object SHA', async (t) => {
  const root = makeFixtureRepo(t);
  const r = await runCql(root, cqlRoutes([V4_39_7(), V4_39_5()]));
  assert.equal(r.res.exitCode, 0, r.detail);
  assert.deepEqual(r.res.errors, [], r.detail);
  assert.ok(r.cql, r.detail);
  assert.deepEqual(codeqlPin(r.cql.files), { sha: CQL_V4397_SHA, tag: 'v4.39.7', version: '4.39.7', bundleVersion: '2.27.7' }, r.detail);
  assert.ok(requestsTo(r.calls, tagObjUrl('v4.39.7')) >= 1, `the annotated tag object was never peeled\n${r.detail}`);
  for (const [rel, text] of Object.entries(r.cql.files)) {
    assert.equal(text.includes(tagObjSha('v4.39.7')), false, `${rel} holds the tag object SHA\n${text}`);
    assert.equal(text.includes(tagObjSha('v4.39.3')), false, `${rel} holds the pinned tag object SHA\n${text}`);
  }
});

test('REQ-BLD-271 pin-bump resolves a lightweight tag whose ref object is a commit with no second request', async (t) => {
  const root = makeFixtureRepo(t);
  const r = await runCql(root, cqlRoutes([V4_39_7({ lightweight: true })]));
  assert.equal(r.res.exitCode, 0, r.detail);
  assert.ok(r.cql, r.detail);
  assert.equal(codeqlPin(r.cql.files).sha, CQL_V4397_SHA, r.detail);
  assert.equal(requestsTo(r.calls, tagRefUrl('v4.39.7')), 1, r.detail);
  assert.equal(requestsTo(r.calls, tagObjUrl('v4.39.7')), 0, r.detail);
});

/** git/ref/tags/<tag> requests by URL: REQ-BLD-273 (b) looks each tag up at most once per run. */
const refLookups = (calls: string[]): Map<string, number> => {
  const counts = new Map<string, number>();
  for (const u of calls.filter((x) => x.startsWith(`${CQL_API}/git/ref/tags/`))) counts.set(normUrl(u), (counts.get(normUrl(u)) ?? 0) + 1);
  return counts;
};

test('REQ-BLD-271 pin-bump resolves a CodeQL tag that reaches its commit at the fifth peel, also when its third peel returns HTTP 502 twice and then HTTP 200 (retries add no peel), looking each peel URL up once beside its retries', async (t) => {
  const root = makeFixtureRepo(t);
  const five = peelChain(V4_39_7(), 5);
  // The oracle's own check: four tag objects lead to a fifth whose object is the commit.
  assert.equal(five.urls.length, 5);
  assert.deepEqual((five.routes[five.urls[4]].body as { object: { type: string; sha: string } }).object.type, 'commit');
  assert.equal(five.urls[0], tagObjUrl('v4.39.7'));
  const third = five.routes[five.urls[2]];
  const variants: Array<[string, Record<string, RouteSpec>, number[]]> = [
    ['five peels', five.routes, [1, 1, 1, 1, 1]],
    ['five peels, the third returning HTTP 502 twice and then HTTP 200', { ...five.routes, [five.urls[2]]: failingThen(2, third, 502) }, [1, 1, 3, 1, 1]],
  ];
  for (const [label, extra, perPeel] of variants) {
    const r = await runCql(root, cqlRoutes([V4_39_7(), V4_39_5()], extra));
    assert.equal(r.res.exitCode, 0, `${label}\n${r.detail}`);
    assert.deepEqual(r.res.errors, [], `${label}\n${r.detail}`);
    assert.ok(r.cql, `${label}\n${r.detail}`);
    assert.deepEqual(codeqlPin(r.cql.files), { sha: CQL_V4397_SHA, tag: 'v4.39.7', version: '4.39.7', bundleVersion: '2.27.7' }, `${label}\n${r.detail}`);
    assert.deepEqual(
      five.urls.map((u) => requestsTo(r.calls, u)),
      perPeel,
      `${label}\n${r.detail}`,
    );
    assert.equal(requestsTo(r.calls, tagRefUrl('v4.39.7')), 1, `${label}\n${r.detail}`);
  }
});

test('REQ-BLD-271 pin-bump looks no CodeQL tag up again after its lookup ended: each git/ref/tags URL once in a run that resolves the pin, lists two young candidates as waiting and moves to v4.39.4, with App secrets set and unset', async (t) => {
  const root = makeFixtureRepo(t);
  const releases = [V4_39_7(YOUNG_10), V4_39_5(YOUNG_10), V4_39_4(), V4_39_3()];
  for (const secrets of [true, false]) {
    const label = `App secrets ${secrets ? 'set' : 'unset'}`;
    const r = await runCql(root, cqlRoutes(releases), { secrets });
    assert.equal(r.res.exitCode, 0, `${label}\n${r.detail}`);
    assert.ok(r.cql, `${label}\n${r.detail}`);
    assert.equal(codeqlPin(r.cql.files).tag, 'v4.39.4', `${label}\n${r.detail}`);
    assert.equal(listsWaiting(r.res.summaryMarkdown, '4.39.7'), true, `${label}\n${r.detail}`);
    assert.equal(listsWaiting(r.res.summaryMarkdown, '4.39.5'), true, `${label}\n${r.detail}`);
    const lookups = refLookups(r.calls);
    // The pinned v4.39.3 and the three candidates evaluated before the search ended are each looked up exactly once.
    for (const tag of ['v4.39.3', 'v4.39.4', 'v4.39.5', 'v4.39.7'])
      assert.equal(lookups.get(normUrl(tagRefUrl(tag))), 1, `${label}: ${tag} looked up ${lookups.get(normUrl(tagRefUrl(tag))) ?? 0} times\n${r.detail}`);
    for (const tag of ['v4.39.3', 'v4.39.4', 'v4.39.5', 'v4.39.7'])
      assert.equal(requestsTo(r.calls, tagObjUrl(tag)), 1, `${label}: ${tag} tag object\n${r.detail}`);
  }
});

test('REQ-BLD-271 pin-bump lists a resolvable 10-day-old CodeQL candidate with no advisory as waiting, opens nothing for it and exits 0', async (t) => {
  const root = makeFixtureRepo(t);
  const r = await runCql(root, cqlRoutes([V4_39_7(YOUNG_10)]));
  assert.equal(r.res.exitCode, 0, r.detail);
  assert.deepEqual(r.res.errors, [], r.detail);
  assert.equal(r.cql, undefined, r.detail);
  assert.equal(listsWaiting(r.res.summaryMarkdown, '4.39.7'), true, r.detail);
  // The candidate was resolved (its tag peeled and its bundle Release read) before it was found too young.
  assert.ok(requestsTo(r.calls, `${CQL_REL}codeql-bundle-v2.27.7`) >= 1, r.detail);
});

test('REQ-BLD-271 pin-bump keeps a CodeQL candidate resolvable and exits 0 when its git/ref/tags lookup returns HTTP 502 twice or HTTP 403 twice and then HTTP 200', async (t) => {
  const root = makeFixtureRepo(t);
  for (const status of [502, 403]) {
    const r = await runCql(root, cqlRoutes([V4_39_7()], { [tagRefUrl('v4.39.7')]: failingThen(2, tagRef(V4_39_7()), status) }));
    assert.equal(r.res.exitCode, 0, `HTTP ${status}\n${r.detail}`);
    assert.deepEqual(r.res.errors, [], `HTTP ${status}\n${r.detail}`);
    assert.ok(r.cql, `HTTP ${status}\n${r.detail}`);
    assert.equal(codeqlPin(r.cql.files).tag, 'v4.39.7', `HTTP ${status}\n${r.detail}`);
    assert.equal(requestsTo(r.calls, tagRefUrl('v4.39.7')), 3, `HTTP ${status}\n${r.detail}`);
  }
});

test('REQ-BLD-270 REQ-BLD-271 pin-bump writes one job-summary line naming the Action tag, the URL of the last request sent or the bundle tag and the HTTP status or, after an HTTP 200, a parse error and no status (a rejected value in rejected-value form inside a code span, a missing one as absent), and exits 1 for an unresolvable newer CodeQL candidate, with one request per HTTP 404, four with no fifth per retried failure, five peels with no sixth and no request for a non-40-hex next object, while gh and the older resolvable v4.39.5 still get pull requests', async (t) => {
  const root = makeFixtureRepo(t);
  const { bundleVersion: _omit, ...noBundle } = cqlDefaults('2.27.7', '2.27.6');
  const bad = (bundleVersion: unknown): CqlRelease => V4_39_7({ defaults: { ...cqlDefaults('2.27.7', '2.27.6'), bundleVersion } });
  const [ref, tagObj] = [tagRefUrl('v4.39.7'), tagObjUrl('v4.39.7')];
  const [defaults, bundle] = [defaultsUrl(CQL_V4397_SHA), `${CQL_REL}codeql-bundle-v2.27.7`];
  const chain = tagChain(V4_39_7());
  // A tag object whose next object is a path, not a 40-hex SHA: requesting it would leave the Action's repository.
  const traversal = '../../../repos/example/invalid';
  // The oracle's own checks: a missing value prints as the bare word, a string as its quoted literal inside a code span.
  assert.equal(rejectedForm(undefined), 'absent');
  assert.equal(codeSpan(traversal), '`"../../../repos/example/invalid"`');
  // [label, broken v4.39.7, extra routes, names the summary line holds (an array: any one of), [URL, requests expected] pairs,
  //  true when the failing response was an HTTP 200, so the line names a parse error and no status]
  const cases: Array<[string, CqlRelease, Record<string, RouteSpec>, Array<string | string[] | RegExp>, Array<[string, number]>, boolean]> = [
    ['git/ref/tags HTTP 404', V4_39_7(), { [ref]: httpStatus(404) }, [ref, '404'], [[ref, 1]], false],
    ['git/tags peel request HTTP 404', V4_39_7(), { [tagObj]: httpStatus(404) }, [tagObj, '404'], [[tagObj, 1]], false],
    // The annotated tag object peels to a tree object, which is neither a tag nor a commit; the last request sent is the peel.
    // The line names the parse error: the object type tree, or that the object is neither a tag nor a commit.
    [
      'tag peels to a tree object',
      V4_39_7(),
      { [tagObj]: tagObjectTo(V4_39_7(), 'tree', sha40('codeql-tree-v4.39.7')) },
      [tagObj, /\btree\b|neither a tag nor a commit|unexpected object type/i],
      [[tagObj, 1]],
      true,
    ],
    // Still a tag object after the fifth peel: the lookup fails with no sixth peel request, naming the fifth peel's URL and the parse
    // error (the peel limit, or that the object is still a tag).
    [
      'still a tag after five peels',
      V4_39_7(),
      chain.routes,
      [chain.urls[4], /\bpeel|still a tag|\blimit\b|\bdepth\b|\bfive\b|\b5\b/i],
      [...chain.urls.slice(0, 5).map((u): [string, number] => [u, 1]), [chain.urls[5], 0]],
      true,
    ],
    // The tag object names its next object as a path; it is checked against ^[0-9a-f]{40}$ before any request for it.
    [
      'tag object names a path as its next object',
      V4_39_7(),
      { [tagObj]: tagObjectTo(V4_39_7(), 'tag', traversal) },
      [tagObj, codeSpan(traversal)],
      [[tagObj, 1]],
      true,
    ],
    // The annotated tag object peels to a 12-character SHA, which fails ^[0-9a-f]{40}$; the line names that parse error.
    [
      'peeled 12-character commit SHA',
      V4_39_7(),
      { [tagObj]: tagObject(V4_39_7(), CQL_V4397_SHA.slice(0, 12)) },
      [tagObj, /\bsha\b|\bhex\b|\b40\b|malformed|invalid/i],
      [[tagObj, 1]],
      true,
    ],
    ['defaults.json HTTP 404', V4_39_7(), { [defaults]: httpStatus(404) }, [defaults, '404'], [[defaults, 1]], false],
    ['defaults.json HTTP 500 on all four attempts', V4_39_7(), { [defaults]: httpStatus(500) }, [defaults, '500'], [[defaults, 4]], false],
    ['defaults.json HTTP 403 on all four attempts', V4_39_7(), { [defaults]: httpStatus(403) }, [defaults, '403'], [[defaults, 4]], false],
    ['defaults.json HTTP 429 on all four attempts', V4_39_7(), { [defaults]: httpStatus(429) }, [defaults, '429'], [[defaults, 4]], false],
    ['defaults.json network error on all four attempts', V4_39_7(), { [defaults]: networkError }, [defaults, /fetch failed|network/i], [[defaults, 4]], false],
    // An HTTP 200 whose body is not JSON is a parse error, named with no status (REQ-BLD-271); the line names that the body is no JSON,
    // so a run that read it as an empty value and reported a missing bundleVersion instead fails here.
    [
      'defaults.json HTTP 200 with a body that is not JSON',
      V4_39_7(),
      { [defaults]: { body: 'bundleVersion: codeql-bundle-v2.27.7' } },
      [defaults, /parse error/i, /\bJSON\b/],
      [[defaults, 1]],
      true,
    ],
    ['missing bundleVersion', V4_39_7({ defaults: noBundle }), {}, [defaults, ABSENT_WORD], [], true],
    ['two-part version', bad('codeql-bundle-v2.27'), {}, [defaults, codeSpan('codeql-bundle-v2.27')], [], true],
    ['non-numeric version', bad('codeql-bundle-vX'), {}, [defaults, codeSpan('codeql-bundle-vX')], [], true],
    ['pre-release suffix', bad('codeql-bundle-v2.27.7-rc1'), {}, [defaults, codeSpan('codeql-bundle-v2.27.7-rc1')], [], true],
    ['trailing space', bad('2.27.7 '), {}, [defaults, codeSpan('2.27.7 ')], [], true],
    ['leading space', bad(' 2.27.7'), {}, [defaults, codeSpan(' 2.27.7')], [], true],
    ['leading zero', bad('codeql-bundle-v2.027.7'), {}, [defaults, codeSpan('codeql-bundle-v2.027.7')], [], true],
    ['path segments', bad('codeql-bundle-v2.27.7/../..'), {}, [defaults, codeSpan('codeql-bundle-v2.27.7/../..')], [], true],
    ['doubled prefix', bad('codeql-bundle-vcodeql-bundle-v2.27.7'), {}, [defaults, codeSpan('codeql-bundle-vcodeql-bundle-v2.27.7')], [], true],
    ['the number 2', bad(2), {}, [defaults, codeSpan(2)], [], true],
    ['bundle Release HTTP 404', V4_39_7(), { [bundle]: httpStatus(404) }, ['codeql-bundle-v2.27.7', '404'], [[bundle, 1]], false],
    ['bundle Release HTTP 500 on all four attempts', V4_39_7(), { [bundle]: httpStatus(500) }, ['codeql-bundle-v2.27.7', '500'], [[bundle, 4]], false],
    ['bundle Release HTTP 429 on all four attempts', V4_39_7(), { [bundle]: httpStatus(429) }, ['codeql-bundle-v2.27.7', '429'], [[bundle, 4]], false],
    [
      'bundle Release network error on all four attempts',
      V4_39_7(),
      { [bundle]: networkError },
      ['codeql-bundle-v2.27.7', ['fetch failed', 'network', 'Network']],
      [[bundle, 4]],
      false,
    ],
    // A Release with no readable published_at has no age, so its candidate is unresolvable; the line names the parse error and no
    // status, since the response that carried it was an HTTP 200 (or, for the Action Release, the Releases list page).
    [
      'bundle Release with no published_at',
      V4_39_7(),
      { [bundle]: { body: { tag_name: 'codeql-bundle-v2.27.7' } } },
      ['codeql-bundle-v2.27.7', /published_at/, /parse error/i],
      [[bundle, 1]],
      true,
    ],
    [
      'Action Release published_at "not-a-date", its bundle Release read',
      V4_39_7({ published: 'not-a-date' }),
      {},
      [/v4\.39\.7 Release|Action Release/, /published_at/, /parse error/i],
      [[bundle, 1]],
      true,
    ],
  ];
  for (const [label, broken, extra, names, expected, afterOk] of cases) {
    const r = await runCql(root, cqlRoutes([broken, V4_39_5()], extra));
    // Cases that reach the bundle Release lookup: the bundle Release failures, and the unreadable Action Release published_at,
    // which is checked once the bundle Release is read.
    const readsBundle = label.startsWith('bundle Release') || label.startsWith('Action Release published_at');
    // A failed bundle Release lookup repeats only releases/tags/codeql-bundle-v2.27.7 (once for HTTP 404, four times for a retried
    // failure): a releases/tags/v2.27.7 fallback or a doubled prefix adds a request naming 2.27.7 and fails here. Every request the
    // run sent is filtered, not only the release-tag ones, so a fallback to any endpoint naming 2.27.7 fails too.
    if (readsBundle) {
      const n = expected.find(([url]) => url === bundle)?.[1] ?? 0;
      assert.ok(n === 1 || n === 4, `${label}: the case must expect one or four bundle Release requests`);
      assert.deepEqual(
        r.calls.filter((u) => u.includes('2.27.7')),
        Array(n).fill(bundle),
        `${label}: requests naming 2.27.7 must all be the bundle Release tag, with no v2.27.7 fallback\n${r.detail}`,
      );
    }
    assert.equal(r.res.exitCode, 1, `${label}\n${r.detail}`);
    const lines = summaryLines(r.res.summaryMarkdown, 'v4.39.7', ...names);
    assert.equal(lines.length, 1, `${label}\n${r.detail}`);
    if (afterOk) assert.equal(STATUS_200.test(lines[0]), false, `${label}: after an HTTP 200 the line names no status\n${lines[0]}`);
    for (const [url, n] of expected) assert.equal(requestsTo(r.calls, url), n, `${label}: requests to ${url}\n${r.detail}`);
    // A next object that is no 40-hex SHA is never requested, in any spelling of its path.
    assert.deepEqual(
      r.calls.filter((u) => u.includes('example/invalid') || u.includes('/repos/github/repos/')),
      [],
      `${label}\n${r.detail}`,
    );
    // A missing or malformed value, or a failed tag or defaults.json lookup, leaves v4.39.7 with no bundle Release request.
    if (!readsBundle)
      assert.deepEqual(
        bundleRequests(r.calls).filter((u) => u !== `${CQL_REL}codeql-bundle-v2.27.5`),
        [],
        `${label}\n${r.detail}`,
      );
    assert.ok(
      r.opened.some((op) => op.change.pin === 'gh'),
      `${label}: gh pull request missing\n${r.detail}`,
    );
    assert.ok(r.cql, `${label}: no CodeQL pull request for the older resolvable v4.39.5\n${r.detail}`);
    assert.equal(codeqlPin(r.cql.files).tag, 'v4.39.5', `${label}\n${r.detail}`);
    assert.equal(r.opened.filter((op) => op.change.pin === 'codeql').length, 1, `${label}\n${r.detail}`);
  }
});

test('REQ-BLD-271 pin-bump writes one job-summary line naming the Releases list endpoint and HTTP 500 after four attempts, or that endpoint and a parse error with no status when the first page is the JSON object {} rather than an array, and exits 1, while gh still gets its pull request', async (t) => {
  const root = makeFixtureRepo(t);
  const r = await runCql(root, cqlRoutes([V4_39_7()], { [CQL_LIST]: httpStatus(500) }));
  assert.equal(r.res.exitCode, 1, r.detail);
  assert.equal(summaryLines(r.res.summaryMarkdown, `${CQL_API}/releases`, '500').length, 1, r.detail);
  assert.equal(requestsTo(r.calls, CQL_LIST), 4, r.detail);
  assert.ok(
    r.opened.some((op) => op.change.pin === 'gh'),
    r.detail,
  );
  assert.equal(r.cql, undefined, r.detail);

  // An HTTP 200 first page that is not a JSON array ends the read with a parse error and no status (REQ-HRN-071).
  const notArray = await runCql(root, cqlRoutes([V4_39_7()], { [CQL_LIST]: { body: {} } }));
  assert.equal(notArray.res.exitCode, 1, notArray.detail);
  const lines = summaryLines(notArray.res.summaryMarkdown, `${CQL_API}/releases`, /parse error/i);
  assert.equal(lines.length, 1, notArray.detail);
  assert.equal(STATUS_200.test(lines[0]), false, `after an HTTP 200 the line names no status\n${lines[0]}`);
  assert.equal(requestsTo(notArray.calls, CQL_LIST), 1, notArray.detail);
  assert.ok(
    notArray.opened.some((op) => op.change.pin === 'gh'),
    notArray.detail,
  );
  assert.equal(notArray.cql, undefined, notArray.detail);
});

test('REQ-BLD-271 pin-bump writes two job-summary lines and exits 1 for two unresolvable CodeQL candidates in one run, while v4.39.5 still gets the CodeQL pull request', async (t) => {
  const root = makeFixtureRepo(t);
  const r = await runCql(
    root,
    cqlRoutes([V4_39_9(), V4_39_7(), V4_39_5()], {
      [`${CQL_REL}codeql-bundle-v2.27.9`]: httpStatus(404),
      [defaultsUrl(CQL_V4397_SHA)]: httpStatus(404),
    }),
  );
  assert.equal(r.res.exitCode, 1, r.detail);
  assert.equal(summaryLines(r.res.summaryMarkdown, 'v4.39.9', 'codeql-bundle-v2.27.9', '404').length, 1, r.detail);
  assert.equal(summaryLines(r.res.summaryMarkdown, 'v4.39.7', defaultsUrl(CQL_V4397_SHA), '404').length, 1, r.detail);
  assert.ok(r.cql, r.detail);
  assert.equal(codeqlPin(r.cql.files).tag, 'v4.39.5', r.detail);
  assert.equal(r.opened.filter((op) => op.change.pin === 'codeql').length, 1, r.detail);
});

test('REQ-BLD-271 pin-bump leaves a Releases page whose Link next URL is outside https://api.github.com/ unrequested, writes one job-summary line naming that URL in rejected-value form inside a code span with a parse error and no status, and exits 1, while the first page highest eligible candidate v4.39.5 still gets the run CodeQL pull request', async (t) => {
  const root = makeFixtureRepo(t);
  const foreign = 'https://example.invalid/releases?page=2';
  const r = await runCql(
    root,
    cqlRoutes([V4_39_5(), V4_39_3()], {
      [CQL_LIST]: { body: [releaseItem(V4_39_5()), releaseItem(V4_39_3())], headers: { link: `<${foreign}>; rel="next", <${foreign}>; rel="last"` } },
    }),
  );
  assert.equal(r.res.exitCode, 1, r.detail);
  assert.deepEqual(
    r.calls.filter((u) => u.startsWith('https://example.invalid/releases')),
    [],
    r.detail,
  );
  assert.equal(summaryLines(r.res.summaryMarkdown, foreign).length, 1, r.detail);
  // The rejected Link URL appears only in rejected-value form, inside a code span, with a parse error and no status (the page that
  // carried the Link answered HTTP 200).
  const linkLines = summaryLines(r.res.summaryMarkdown, codeSpan(foreign));
  assert.equal(linkLines.length, 1, r.detail);
  assert.equal(STATUS_200.test(linkLines[0]), false, `the unrequested Link names no status\n${linkLines[0]}`);
  // The first page's candidate v4.39.5 is still evaluated, and as its highest eligible candidate gets the run's one CodeQL pull request.
  assert.ok(requestsTo(r.calls, tagRefUrl('v4.39.5')) >= 1, r.detail);
  assert.ok(r.cql, r.detail);
  assert.deepEqual(codeqlPin(r.cql.files), { sha: CQL_V4395_SHA, tag: 'v4.39.5', version: '4.39.5', bundleVersion: '2.27.5' }, r.detail);
  assert.equal(r.opened.filter((op) => op.change.pin === 'codeql').length, 1, r.detail);
  assert.ok(
    r.opened.some((op) => op.change.pin === 'gh'),
    r.detail,
  );
});

test('REQ-BLD-271 pin-bump writes one job-summary line naming a second Releases page URL taken from an on-host Link in rejected-value form with HTTP 500 after four attempts, or with a parse error, no status and no repeated request when that second page links to itself as next, and exits 1, while the first page highest eligible candidate v4.39.5 still gets the run CodeQL pull request', async (t) => {
  const root = makeFixtureRepo(t);
  const page2 = `${CQL_API}/releases?per_page=100&page=2`;
  const nextLink = { link: `<${page2}>; rel="next", <${page2}>; rel="last"` };

  // Page 2 names itself as the next page: the read ends there with one line naming that URL and a parse error, page 2 requested once.
  const selfRef = await runCql(
    root,
    cqlRoutes([V4_39_5()], {
      [CQL_LIST]: { body: [releaseItem(V4_39_5())], headers: nextLink },
      [page2]: { body: [releaseItem(V4_39_3())], headers: nextLink },
    }),
  );
  assert.equal(selfRef.res.exitCode, 1, selfRef.detail);
  assert.equal(requestsTo(selfRef.calls, page2), 1, selfRef.detail);
  const selfLines = summaryLines(selfRef.res.summaryMarkdown, codeSpan(page2), /parse error/i);
  assert.equal(selfLines.length, 1, selfRef.detail);
  assert.equal(STATUS_200.test(selfLines[0]), false, `the repeated Link names no status\n${selfLines[0]}`);
  assert.ok(selfRef.cql, selfRef.detail);
  assert.equal(codeqlPin(selfRef.cql.files).tag, 'v4.39.5', selfRef.detail);
  assert.ok(
    selfRef.opened.some((op) => op.change.pin === 'gh'),
    selfRef.detail,
  );

  const r = await runCql(
    root,
    cqlRoutes([V4_39_5()], {
      [CQL_LIST]: { body: [releaseItem(V4_39_5())], headers: { link: `<${page2}>; rel="next", <${page2}>; rel="last"` } },
      [page2]: httpStatus(500),
    }),
  );
  assert.equal(r.res.exitCode, 1, r.detail);
  assert.equal(requestsTo(r.calls, page2), 4, r.detail);
  // The followed Link URL is upstream data, so the line carries it in rejected-value form inside a code span, beside the status.
  assert.equal(summaryLines(r.res.summaryMarkdown, codeSpan(page2), '500').length, 1, r.detail);
  assert.ok(r.cql, r.detail);
  assert.deepEqual(codeqlPin(r.cql.files), { sha: CQL_V4395_SHA, tag: 'v4.39.5', version: '4.39.5', bundleVersion: '2.27.5' }, r.detail);
  assert.equal(r.opened.filter((op) => op.change.pin === 'codeql').length, 1, r.detail);
  assert.ok(
    r.opened.some((op) => op.change.pin === 'gh'),
    r.detail,
  );
});

test('REQ-BLD-271 pin-bump prints a rejected 200-character bundleVersion holding a newline, a backtick and Markdown link syntax in the job summary, on standard output and on standard error only in rejected-value form, inside a code span in the job summary, and in no pull-request title or body', async (t) => {
  const root = makeFixtureRepo(t);
  assert.deepEqual([RAW_200.length, RAW_200[9], RAW_200[19]], [200, '\n', '`']);
  const form = rejectedForm(RAW_200);
  // The oracle's own check: 80 code points, the newline as \n and the backtick as \u0060, so 86 characters between the quotes.
  assert.equal(form, `"zq-marker\\nxxxxxxxxx\\u0060${LINK_SYNTAX}${'y'.repeat(20)}"`);
  const { fetch: rec, calls } = recordingFetch(cqlRoutes([V4_39_7({ defaults: { ...cqlDefaults('2.27.7', '2.27.6'), bundleVersion: RAW_200 } }), V4_39_5()]));
  const [stdout, stderr, summaries, opened] = [[] as string[], [] as string[], [] as string[], [] as PinBumpPrOp[]];
  const code = await main(
    ['--root', root],
    root,
    { VIEWSESH_APP_ID: '123', VIEWSESH_APP_PRIVATE_KEY: 'KEY', GITHUB_STEP_SUMMARY: path.join(root, 'step-summary.md') },
    {
      fetch: rec,
      now: () => NOW,
      sleep: async () => {},
      mintToken: async () => 'ghs_tok',
      openOrUpdatePr: async (op) => {
        opened.push(op);
        return { url: `https://example.invalid/pr/${opened.length}`, action: 'created' };
      },
      stdout: (s) => stdout.push(s),
      stderr: (s) => stderr.push(s),
      writeSummary: (_p, md) => summaries.push(md),
    },
  );
  const detail = `exit ${code}\nsummary:\n${summaries.join('')}\nstdout:\n${stdout.join('')}\nstderr:\n${stderr.join('')}\nrequests:\n${calls.join('\n')}`;
  assert.equal(code, 1, detail);
  const summary = summaries.join('');
  assert.equal(summaryLines(summary, 'v4.39.7', `\`${form}\``).length, 1, detail);
  // Each stream may carry the value only as the rejected-value form (in the job summary, inside a code span): once every such
  // occurrence is taken out, no part of the raw value is left, neither its head, its Markdown link syntax nor its cut-off tail.
  for (const [stream, text, wrapped] of [
    ['job summary', summary, `\`${form}\``],
    ['standard output', stdout.join(''), form],
    ['standard error', stderr.join(''), form],
  ] as const) {
    const rest = text.replaceAll(wrapped, '');
    for (const part of ['zq-marker', LINK_SYNTAX, RAW_TAIL]) assert.equal(rest.includes(part), false, `${stream} holds ${part} outside the form\n${detail}`);
  }
  assert.ok(opened.length > 0, detail);
  for (const op of opened)
    for (const text of [op.change.title, op.body])
      for (const part of ['zq-marker', LINK_SYNTAX, RAW_TAIL, form])
        assert.equal(text.includes(part), false, `${op.change.pin} pull request holds ${part}\n${text}`);
  assert.equal(opened.filter((op) => op.change.pin === 'codeql').length, 1, detail);
  assert.equal(codeqlPin(opened.find((op) => op.change.pin === 'codeql')!.change.files).tag, 'v4.39.5', detail);
});

test('REQ-BLD-271 pin-bump with App secrets unset exits 1 for an unresolvable CodeQL candidate and still prints the pending list with the v4.39.5 move', async (t) => {
  const root = makeFixtureRepo(t);
  const r = await runCql(root, cqlRoutes([V4_39_7(), V4_39_5()], { [`${CQL_REL}codeql-bundle-v2.27.7`]: httpStatus(404) }), { secrets: false });
  assert.equal(r.res.exitCode, 1, r.detail);
  assert.equal(r.res.inactive, true, r.detail);
  assert.equal(r.opened.length, 0, r.detail);
  assert.match(r.res.summaryMarkdown, /VIEWSESH_APP_ID/, r.detail);
  assert.equal(summaryLines(r.res.summaryMarkdown, 'codeql', 'v4.39.5').length >= 1, true, r.detail);
  assert.equal(summaryLines(r.res.summaryMarkdown, 'v4.39.7', 'codeql-bundle-v2.27.7', '404').length, 1, r.detail);
});

test('REQ-BLD-273 pin-bump moves both codeql.yml references and actions.codeql sha, tag, version and bare bundleVersion (2.27.3 to 2.27.4) to the 40-day-old v4.39.4 (bundle Release 45 days old) in one pull request, lists the 10-day-old v4.39.5 as waiting, proposes nothing from v5 and edits zero .md files', async (t) => {
  const root = makeFixtureRepo(t);
  // The current pin stores bundleVersion 2.27.3, so the atomic move must write 2.27.4 itself.
  editCodeqlPin(root, (q) => Object.assign(q, { bundleVersion: '2.27.3' }));
  const v4394 = V4_39_4();
  assert.deepEqual(
    [v4394.published, v4394.bundlePublished, (v4394.defaults as Record<string, string>).bundleVersion],
    [FORTY_DAYS_OLD, FORTY_FIVE_DAYS_OLD, 'codeql-bundle-v2.27.4'],
  );
  const r = await runCql(root, cqlRoutes([V5_0_0(), V4_39_5(YOUNG_10), v4394, V4_39_3()]));
  assert.equal(r.res.exitCode, 0, r.detail);
  assert.equal(r.opened.filter((op) => op.change.pin === 'codeql').length, 1, r.detail);
  assert.ok(r.cql, r.detail);
  assert.deepEqual(codeqlPin(r.cql.files), { sha: CQL_V4394_SHA, tag: 'v4.39.4', version: '4.39.4', bundleVersion: '2.27.4' }, r.detail);
  const wf = r.cql.files['.github/workflows/codeql.yml'] ?? '';
  assert.ok(wf.includes(`github/codeql-action/init@${CQL_V4394_SHA} # v4.39.4\n`), wf);
  assert.ok(wf.includes(`github/codeql-action/analyze@${CQL_V4394_SHA} # v4.39.4\n`), wf);
  assert.equal(wf.includes(CQL_OLD_SHA), false, wf);
  assert.deepEqual(
    Object.keys(r.cql.files).filter((f) => f.endsWith('.md')),
    [],
    r.detail,
  );
  assert.equal(listsWaiting(r.res.summaryMarkdown, '4.39.5'), true, r.detail);
  assert.deepEqual(requestsFor(r.calls, V5_0_0()), [], r.detail);
});

test('REQ-BLD-273 pin-bump moves a candidate exactly 30 days old and lists one a second younger as waiting, moving to v4.39.4 instead', async (t) => {
  const root = makeFixtureRepo(t);
  const atThirty = await runCql(root, cqlRoutes([V4_39_5({ published: THIRTY_DAYS_OLD, bundlePublished: THIRTY_DAYS_OLD }), V4_39_4(), V4_39_3()]));
  assert.equal(atThirty.res.exitCode, 0, atThirty.detail);
  assert.ok(atThirty.cql, atThirty.detail);
  assert.equal(codeqlPin(atThirty.cql.files).tag, 'v4.39.5', atThirty.detail);

  const younger = await runCql(
    root,
    cqlRoutes([V4_39_5({ published: THIRTY_DAYS_LESS_ONE_SECOND, bundlePublished: THIRTY_DAYS_LESS_ONE_SECOND }), V4_39_4(), V4_39_3()]),
  );
  assert.equal(younger.res.exitCode, 0, younger.detail);
  assert.ok(younger.cql, younger.detail);
  assert.equal(codeqlPin(younger.cql.files).tag, 'v4.39.4', younger.detail);
  assert.equal(listsWaiting(younger.res.summaryMarkdown, '4.39.5'), true, younger.detail);
});

test('REQ-BLD-273 pin-bump keeps a candidate waiting when its Action Release is 40 days old and its bundle Release 10 days old', async (t) => {
  const root = makeFixtureRepo(t);
  const r = await runCql(root, cqlRoutes([V4_39_5({ published: FORTY_DAYS_OLD, bundlePublished: TEN_DAYS_OLD }), V4_39_3()]));
  assert.equal(r.res.exitCode, 0, r.detail);
  assert.equal(r.cql, undefined, r.detail);
  assert.equal(listsWaiting(r.res.summaryMarkdown, '4.39.5'), true, r.detail);
});

/** The fixture advisory's identifier, which matches ^GHSA-[0-9a-z]{4}-[0-9a-z]{4}-[0-9a-z]{4}$. */
const GHSA_ID = 'GHSA-aaaa-bbbb-cccc';
const ADV_PAGE2 = `${CQL_ADV}?per_page=100&page=2`;

test('REQ-BLD-273 pin-bump fast-tracks a 10-day-old v4.39.5 under a published GHSA-aaaa-bbbb-cccc advisory whose two github/codeql-action entries carry patched_versions 4.39.5 and 3.39.5, also spaced as " 4.39.5 " and also served on a second advisories page, naming the identifier and none of the advisory text in the pull request', async (t) => {
  const root = makeFixtureRepo(t);
  const spaced = [advEntry(' 4.39.5 ', { vulnerable_version_range: '>= 4.0.0, < 4.39.5' }), advEntry('3.39.5', { vulnerable_version_range: '< 3.39.5' })];
  const otherAdv = cqlAdvisory('GHSA-zzzz-yyyy-xxxx', [advEntry('3.39.1', { vulnerable_version_range: '< 3.39.1' })]);
  const variants: Array<[string, Record<string, RouteSpec>]> = [
    ['two entries', { [CQL_ADV]: { body: [cqlAdvisory(GHSA_ID, TWO_ENTRIES())] } }],
    ['patched_versions with a space on each side', { [CQL_ADV]: { body: [cqlAdvisory(GHSA_ID, spaced)] } }],
    [
      'advisory on the second advisories page',
      {
        [CQL_ADV]: { body: [otherAdv], headers: { link: `<${ADV_PAGE2}>; rel="next", <${ADV_PAGE2}>; rel="last"` } },
        [ADV_PAGE2]: { body: [cqlAdvisory(GHSA_ID, TWO_ENTRIES())] },
      },
    ],
  ];
  for (const [label, extra] of variants) {
    const r = await runCql(root, cqlRoutes([V4_39_5(YOUNG_10), V4_39_4(), V4_39_3()], extra));
    assert.equal(r.res.exitCode, 0, `${label}\n${r.detail}`);
    assert.ok(r.cql, `${label}\n${r.detail}`);
    assert.deepEqual(codeqlPin(r.cql.files), { sha: CQL_V4395_SHA, tag: 'v4.39.5', version: '4.39.5', bundleVersion: '2.27.5' }, `${label}\n${r.detail}`);
    const ops = r.opened.filter((op) => op.change.pin === 'codeql');
    assert.equal(ops.length, 1, `${label}\n${r.detail}`);
    assert.ok(ops[0].body.includes(GHSA_ID), `${label}\n${ops[0].body}`);
    for (const text of [ops[0].change.title, ops[0].body, r.res.summaryMarkdown]) {
      assert.equal(text.includes(ADV_SUMMARY), false, `${label}\n${text}`);
      assert.equal(text.includes(ADV_DESCRIPTION), false, `${label}\n${text}`);
      assert.equal(text.includes('example.invalid/advisory'), false, `${label}\n${text}`);
    }
    if (label.startsWith('advisory on the second')) assert.equal(requestsTo(r.calls, ADV_PAGE2), 1, `${label}\n${r.detail}`);
  }
});

test('REQ-BLD-273 pin-bump leaves a 10-day-old v4.39.5 waiting, moves to v4.39.4 and exits 0 when the advisory is withdrawn, a draft, patched at the pinned 4.39.3, patched at 4.39.6, in range only for another package, patched as >= 4.39.5, or patched only in first_patched_version', async (t) => {
  const root = makeFixtureRepo(t);
  const cases: Array<[string, Record<string, unknown>]> = [
    ['withdrawn_at set', cqlAdvisory(GHSA_ID, TWO_ENTRIES(), { withdrawn_at: '2027-02-07T00:00:00Z' })],
    ['state draft', cqlAdvisory(GHSA_ID, TWO_ENTRIES(), { state: 'draft' })],
    ['patched at the pinned 4.39.3', cqlAdvisory('GHSA-3456-789c-fghj', [advEntry('4.39.3')])],
    ['patched at 4.39.6, above the candidate', cqlAdvisory('GHSA-4567-89cf-ghjm', [advEntry('4.39.6')])],
    [
      'in-range entry of another package',
      cqlAdvisory('GHSA-5678-9cfg-hjmp', [advEntry('4.39.5', { package: { ecosystem: '', name: 'CodeQL CLI' } }), advEntry('3.39.5')]),
    ],
    ['patched_versions >= 4.39.5', cqlAdvisory('GHSA-6789-cfgh-jmpq', [advEntry('>= 4.39.5', { vulnerable_version_range: '< 4.39.5' })])],
    [
      '4.39.5 only in first_patched_version',
      cqlAdvisory('GHSA-789c-fghj-mpqr', [advEntry(null, { first_patched_version: '4.39.5', vulnerable_version_range: '< 4.39.5' })]),
    ],
  ];
  for (const [label, adv] of cases) {
    const r = await runCql(root, cqlRoutes([V4_39_5(YOUNG_10), V4_39_4(), V4_39_3()], { [CQL_ADV]: { body: [adv] } }));
    assert.equal(r.res.exitCode, 0, `${label}\n${r.detail}`);
    assert.ok(r.cql, `${label}\n${r.detail}`);
    assert.equal(codeqlPin(r.cql.files).tag, 'v4.39.4', `${label}\n${r.detail}`);
    assert.equal(listsWaiting(r.res.summaryMarkdown, '4.39.5'), true, `${label}\n${r.detail}`);
  }
});

/** A `ghsa_id` that fails ^GHSA-[0-9a-z]{4}-[0-9a-z]{4}-[0-9a-z]{4}$: the identifier followed by Markdown link syntax. */
const RAW_GHSA_ID = `${GHSA_ID}](https://example.invalid)`;

test('REQ-BLD-273 pin-bump lets an otherwise admitting advisory whose ghsa_id fails the GHSA pattern or is absent admit nothing, keeping v4.39.5 waiting and v4.39.4 the run pull request, prints the raw identifier only in rejected-value form inside a code span in the job summary (an absent one as absent) and in no pull-request title or body, and exits 1', async (t) => {
  const root = makeFixtureRepo(t);
  const { ghsa_id: _omit, ...noId } = cqlAdvisory(GHSA_ID, TWO_ENTRIES());
  // The oracle's own check: the malformed identifier holds none of #, vertical bar or backtick, so its form is its JSON literal.
  assert.equal(rejectedForm(RAW_GHSA_ID), JSON.stringify(RAW_GHSA_ID));
  // [label, advisory, the summary line expected]
  const cases: Array<[string, Record<string, unknown>, string | RegExp]> = [
    ['ghsa_id with Markdown link syntax', cqlAdvisory(RAW_GHSA_ID, TWO_ENTRIES()), codeSpan(RAW_GHSA_ID)],
    ['ghsa_id absent', noId, ABSENT_WORD],
  ];
  for (const [label, adv, printed] of cases) {
    const r = await runCql(root, cqlRoutes([V4_39_5(YOUNG_10), V4_39_4(), V4_39_3()], { [CQL_ADV]: { body: [adv] } }));
    assert.equal(r.res.exitCode, 1, `${label}\n${r.detail}`);
    assert.equal(listsWaiting(r.res.summaryMarkdown, '4.39.5'), true, `${label}\n${r.detail}`);
    assert.ok(r.cql, `${label}\n${r.detail}`);
    assert.equal(codeqlPin(r.cql.files).tag, 'v4.39.4', `${label}\n${r.detail}`);
    assert.equal(r.opened.filter((op) => op.change.pin === 'codeql').length, 1, `${label}\n${r.detail}`);
    if (typeof printed === 'string') assert.equal(summaryLines(r.res.summaryMarkdown, printed).length, 1, `${label}\n${r.detail}`);
    else assert.ok(summaryLines(r.res.summaryMarkdown, printed).length >= 1, `${label}\n${r.detail}`);
    // Outside its rejected-value form the raw identifier's Markdown link syntax appears nowhere in the job summary.
    assert.equal(r.res.summaryMarkdown.replaceAll(codeSpan(RAW_GHSA_ID), '').includes('](https://example.invalid)'), false, `${label}\n${r.detail}`);
    for (const op of r.opened)
      for (const text of [op.change.title, op.body])
        for (const part of [GHSA_ID, '](https://example.invalid)'])
          assert.equal(text.includes(part), false, `${label}: ${op.change.pin} pull request holds ${part}\n${text}`);
  }
});

test('REQ-BLD-273 pin-bump leaves the ghsa_id of a draft advisory and of an advisory whose only entry belongs to another package unchecked: each carrying a malformed ghsa_id keeps v4.39.5 waiting, moves to v4.39.4, names no identifier in the job summary and exits 0', async (t) => {
  const root = makeFixtureRepo(t);
  const cases: Array<[string, Record<string, unknown>]> = [
    ['draft advisory', cqlAdvisory(RAW_GHSA_ID, TWO_ENTRIES(), { state: 'draft' })],
    [
      'only entry of another package',
      cqlAdvisory(RAW_GHSA_ID, [advEntry('4.39.5', { package: { ecosystem: '', name: 'CodeQL CLI' }, vulnerable_version_range: '< 4.39.5' })]),
    ],
  ];
  for (const [label, adv] of cases) {
    const r = await runCql(root, cqlRoutes([V4_39_5(YOUNG_10), V4_39_4(), V4_39_3()], { [CQL_ADV]: { body: [adv] } }));
    assert.equal(r.res.exitCode, 0, `${label}\n${r.detail}`);
    assert.deepEqual(r.res.errors, [], `${label}\n${r.detail}`);
    assert.equal(listsWaiting(r.res.summaryMarkdown, '4.39.5'), true, `${label}\n${r.detail}`);
    assert.ok(r.cql, `${label}\n${r.detail}`);
    assert.equal(codeqlPin(r.cql.files).tag, 'v4.39.4', `${label}\n${r.detail}`);
    for (const part of [GHSA_ID, rejectedForm(RAW_GHSA_ID), '](https://example.invalid)'])
      assert.equal(r.res.summaryMarkdown.includes(part), false, `${label}: the summary names ${part}\n${r.detail}`);
  }
});

test('REQ-BLD-273 pin-bump reads the advisories endpoint once in a run with two young candidates and zero times when the highest candidate is eligible by age', async (t) => {
  const root = makeFixtureRepo(t);
  const twoYoung = await runCql(root, cqlRoutes([V4_39_7(YOUNG_10), V4_39_5(YOUNG_10), V4_39_4(), V4_39_3()]));
  assert.equal(twoYoung.res.exitCode, 0, twoYoung.detail);
  assert.ok(twoYoung.cql, twoYoung.detail);
  assert.equal(codeqlPin(twoYoung.cql.files).tag, 'v4.39.4', twoYoung.detail);
  assert.equal(requestsTo(twoYoung.calls, CQL_ADV), 1, twoYoung.detail);

  const oldEnough = await runCql(root, cqlRoutes([V4_39_7(), V4_39_5(YOUNG_10), V4_39_3()]));
  assert.equal(oldEnough.res.exitCode, 0, oldEnough.detail);
  assert.ok(oldEnough.cql, oldEnough.detail);
  assert.equal(codeqlPin(oldEnough.cql.files).tag, 'v4.39.7', oldEnough.detail);
  assert.equal(requestsTo(oldEnough.calls, CQL_ADV), 0, oldEnough.detail);
});

test('REQ-BLD-273 pin-bump keeps a 10-day-old v4.39.5 waiting, moves to v4.39.4 and exits 1 after writing a summary line naming the advisories endpoint or URL and the status or parse error when the advisories read fails: HTTP 500 on all four attempts, HTTP 404 once, a first page holding the 4.39.5 advisory whose Link next URL leaves api.github.com (that URL in rejected-value form with a parse error and no status), or a first page that is the JSON object {} rather than an array (a parse error and no status)', async (t) => {
  const root = makeFixtureRepo(t);
  const foreign = 'https://example.invalid/advisories?page=2';
  // [label, advisories route, names the summary line holds, advisories requests expected, true when the line names no status]
  const cases: Array<[string, RouteSpec, Array<string | string[]>, number, boolean]> = [
    // Read at most once per run: four attempts, no fifth.
    ['HTTP 500 on all four attempts', httpStatus(500), [CQL_ADV, '500'], 4, false],
    ['HTTP 404', httpStatus(404), [CQL_ADV, '404'], 1, false],
    // The first page holds the admitting advisory, yet the failed read lets no advisory admit; the foreign URL prints in rejected-value form.
    [
      'off-host Link next URL',
      { body: [cqlAdvisory(GHSA_ID, TWO_ENTRIES())], headers: { link: `<${foreign}>; rel="next", <${foreign}>; rel="last"` } },
      [codeSpan(foreign)],
      1,
      true,
    ],
    // An HTTP 200 first page that is not a JSON array ends the read (REQ-HRN-071).
    ['first page {} rather than an array', { body: {} }, [CQL_ADV, 'parse error'], 1, true],
  ];
  for (const [label, route, names, advRequests, noStatus] of cases) {
    const r = await runCql(root, cqlRoutes([V4_39_5(YOUNG_10), V4_39_4(), V4_39_3()], { [CQL_ADV]: route }));
    assert.equal(r.res.exitCode, 1, `${label}\n${r.detail}`);
    assert.equal(listsWaiting(r.res.summaryMarkdown, '4.39.5'), true, `${label}\n${r.detail}`);
    const lines = summaryLines(r.res.summaryMarkdown, ...names);
    assert.equal(lines.length, 1, `${label}\n${r.detail}`);
    if (noStatus) assert.equal(STATUS_200.test(lines[0]), false, `${label}: the unrequested Link names no status\n${lines[0]}`);
    assert.equal(requestsTo(r.calls, CQL_ADV), advRequests, `${label}\n${r.detail}`);
    assert.deepEqual(
      r.calls.filter((u) => u.startsWith('https://example.invalid/advisories')),
      [],
      `${label}\n${r.detail}`,
    );
    assert.ok(r.cql, `${label}\n${r.detail}`);
    assert.equal(codeqlPin(r.cql.files).tag, 'v4.39.4', `${label}\n${r.detail}`);
  }
});

test('REQ-BLD-273 pin-bump chooses v4.39.10 over v4.39.9 by version order when both are 40 days old, and moves a 40-day-old v4.40.0 over v4.39.4 writing bundleVersion 2.28.0 from codeql-bundle-v2.28.0', async (t) => {
  const root = makeFixtureRepo(t);
  const r = await runCql(root, cqlRoutes([V4_39_9(), V4_39_10(), V4_39_3()]));
  assert.equal(r.res.exitCode, 0, r.detail);
  assert.ok(r.cql, r.detail);
  assert.deepEqual(codeqlPin(r.cql.files), { sha: CQL_V43910_SHA, tag: 'v4.39.10', version: '4.39.10', bundleVersion: '2.27.10' }, r.detail);

  // A single 0 group (4.40.0, codeql-bundle-v2.28.0) is no leading zero.
  const v4400 = V4_40_0();
  assert.equal((v4400.defaults as Record<string, string>).bundleVersion, 'codeql-bundle-v2.28.0');
  const r440 = await runCql(root, cqlRoutes([v4400, V4_39_4(), V4_39_3()]));
  assert.equal(r440.res.exitCode, 0, r440.detail);
  assert.ok(r440.cql, r440.detail);
  assert.deepEqual(codeqlPin(r440.cql.files), { sha: CQL_NEW_SHA, tag: 'v4.40.0', version: '4.40.0', bundleVersion: '2.28.0' }, r440.detail);
  assert.equal(requestsTo(r440.calls, `${CQL_REL}codeql-bundle-v2.28.0`), 1, r440.detail);
  assert.deepEqual(
    bundleRequests(r440.calls).filter((u) => u.includes('2.28.0') && u !== `${CQL_REL}codeql-bundle-v2.28.0`),
    [],
    r440.detail,
  );
});

test('REQ-BLD-273 pin-bump reads both pages of a Releases list interleaving v5, v4, v3 and codeql-bundle tags, leaves out a pre-release and the tags v4.40.0-rc.1, v4.39.5+build, codeql-bundle-v2.27.7, 4.39.7, vv4.39.7, v4.039.7 and v4.x, and moves to v4.39.4 found on the second page', async (t) => {
  const root = makeFixtureRepo(t);
  const rel = (tag: string, published: string, prerelease = false): Record<string, unknown> =>
    releaseItem({ tag, sha: '', published, defaults: {}, bundle: '', bundlePublished: '', prerelease });
  // Old enough, and at or above v4.39.5 by a lenient reading, each of these would win over v4.39.4 if it were a candidate.
  const decoys: Array<[string, string, boolean]> = [
    ['v4.39.9', CQL_V4399_SHA, true],
    ['v4.40.0-rc.1', sha40('codeql-v4.40.0-rc.1'), false],
    ['v4.39.5+build', sha40('codeql-v4.39.5+build'), false],
    ['codeql-bundle-v2.27.7', sha40('codeql-bundle-v2.27.7'), false],
    ['4.39.7', sha40('codeql-4.39.7'), false],
    ['vv4.39.7', sha40('codeql-vv4.39.7'), false],
    ['v4.039.7', sha40('codeql-v4.039.7'), false],
    ['v4.x', sha40('codeql-v4.x'), false],
  ];
  const page2 = `${CQL_API}/releases?per_page=100&page=2`;
  const routes = cqlRoutes([V5_0_0(), V4_39_5(YOUNG_10), V4_39_4(), V4_39_3()], {
    [CQL_LIST]: {
      body: [
        rel('v5.0.0', OLD),
        ...decoys.map(([tag, , pre]) => rel(tag, OLD, pre)),
        rel('v3.29.9', OLD),
        rel('codeql-bundle-v2.27.5', '2026-12-19T00:00:00Z'),
        rel('v4.39.5', TEN_DAYS_OLD),
      ],
      headers: { link: `<${page2}>; rel="next", <${page2}>; rel="last"` },
    },
    [page2]: {
      body: [rel('v3.29.8', OLD), rel('v4.39.4', FORTY_DAYS_OLD), rel('codeql-bundle-v2.27.4', FORTY_FIVE_DAYS_OLD), rel('v4.39.3', '2026-10-30T00:00:00Z')],
    },
  });
  // Each decoy's tag peels to its own commit, so an implementation that took one as a candidate could resolve it.
  for (const [tag, s] of decoys) {
    const decoy: CqlRelease = { ...V4_39_7(), tag, sha: s };
    Object.assign(routes, refRoutes(decoy), { [defaultsUrl(s)]: { body: cqlDefaults('2.27.7', '2.27.6') } });
  }
  const r = await runCql(root, routes);
  assert.equal(r.res.exitCode, 0, r.detail);
  assert.ok(requestsTo(r.calls, page2) >= 1, r.detail);
  assert.ok(r.cql, r.detail);
  assert.deepEqual(codeqlPin(r.cql.files), { sha: CQL_V4394_SHA, tag: 'v4.39.4', version: '4.39.4', bundleVersion: '2.27.4' }, r.detail);
  assert.equal(listsWaiting(r.res.summaryMarkdown, '4.39.5'), true, r.detail);
  for (const [tag, s] of decoys)
    assert.deepEqual(
      r.calls.filter((u) => u.includes(s) || u.endsWith(`/${tag}`) || u.endsWith(`/${encodeURIComponent(tag)}`) || u.includes(tagObjSha(tag))),
      [],
      `${tag}\n${r.detail}`,
    );
  assert.deepEqual(requestsFor(r.calls, V5_0_0()), [], r.detail);
});

test('REQ-BLD-273 pin-bump opens no CodeQL pull request, lists every higher candidate as waiting and exits 0 when none is eligible, its search ending at the pinned v4.39.3', async (t) => {
  const root = makeFixtureRepo(t);
  const r = await runCql(root, cqlRoutes([V4_39_5(YOUNG_10), V4_39_4(YOUNG_10), V4_39_3(), V4_39_2()]));
  assert.equal(r.res.exitCode, 0, r.detail);
  assert.equal(r.cql, undefined, r.detail);
  assert.equal(
    r.res.changes.some((c) => c.pin === 'codeql'),
    false,
    r.detail,
  );
  assert.equal(listsWaiting(r.res.summaryMarkdown, '4.39.5'), true, r.detail);
  assert.equal(listsWaiting(r.res.summaryMarkdown, '4.39.4'), true, r.detail);
  assert.deepEqual(requestsFor(r.calls, V4_39_2()), [], r.detail);
});

/** The state fakeGitHub keeps: branches, open pull requests by head branch with their title and body, and every write request. */
type FakeGitHubState = {
  branches: Set<string>;
  prs: Map<string, number>;
  created: string[];
  updated: number[];
  pulls: Map<number, { title: string; body: string; head: string }>;
  writes: string[];
};
const fakeGitHubState = (): FakeGitHubState => ({ branches: new Set(), prs: new Map(), created: [], updated: [], pulls: new Map(), writes: [] });
/** A fake of the GitHub REST endpoints the default pull-request writer calls for nobul-tech/viewsesh; other URLs go to `inner`. */
function fakeGitHub(inner: typeof globalThis.fetch, state: FakeGitHubState) {
  const api = 'https://api.github.com/repos/nobul-tech/viewsesh/';
  return (async (input: string | URL | Request, init?: RequestInit) => {
    const url = typeof input === 'string' ? input : input instanceof URL ? input.toString() : input.url;
    if (!url.startsWith(api)) return inner(input, init);
    const [ep, method] = [url.slice(api.length), init?.method ?? 'GET'];
    if (method !== 'GET') state.writes.push(`${method} ${ep}`);
    const body = typeof init?.body === 'string' ? (JSON.parse(init.body) as Record<string, string>) : {};
    const json = (b: unknown, status = 200): Response => new Response(JSON.stringify(b), { status });
    if (ep === 'git/ref/heads/main') return json({ object: { sha: 'f'.repeat(40) } });
    if (ep.startsWith('git/commits/')) return json({ tree: { sha: 'e'.repeat(40) } });
    if (['git/blobs', 'git/trees', 'git/commits'].includes(ep) && method === 'POST') return json({ sha: 'd'.repeat(40) }, 201);
    if (ep.startsWith('git/ref/heads/'))
      return state.branches.has(decodeURIComponent(ep.slice(14))) ? json({ object: { sha: 'd'.repeat(40) } }) : json({ message: 'Not Found' }, 404);
    if (ep.startsWith('git/refs/heads/') && method === 'PATCH') return json({});
    if (ep === 'git/refs' && method === 'POST') {
      state.branches.add(body.ref.replace('refs/heads/', ''));
      return json({}, 201);
    }
    if (ep.startsWith('pulls?')) {
      // The list of open pull requests for a head branch, in the upstream shape (number, state, title, body, head.ref).
      const head = (new URL(url).searchParams.get('head') ?? '').split(':')[1] ?? '';
      const n = state.prs.get(head);
      const pr = n === undefined ? undefined : state.pulls.get(n);
      return json(n === undefined ? [] : [{ number: n, state: 'open', title: pr?.title ?? '', body: pr?.body ?? '', head: { ref: head } }]);
    }
    if (ep === 'pulls' && method === 'POST') {
      const n = state.prs.size + 1;
      state.prs.set(body.head, n);
      state.pulls.set(n, { title: body.title ?? '', body: body.body ?? '', head: body.head });
      state.created.push(body.head);
      return json({ number: n, html_url: `https://github.com/nobul-tech/viewsesh/pull/${n}` }, 201);
    }
    if (/^pulls\/\d+$/.test(ep) && method === 'PATCH') {
      const n = Number(ep.slice(6));
      state.updated.push(n);
      const pr = state.pulls.get(n);
      if (pr) state.pulls.set(n, { ...pr, title: body.title ?? pr.title, body: body.body ?? pr.body });
      return json({ number: n, html_url: `https://github.com/nobul-tech/viewsesh/${ep}` });
    }
    return json({ message: `unexpected ${method} ${ep}` }, 500);
  }) as typeof globalThis.fetch;
}

test('REQ-BLD-273 pin-bump updates the open CodeQL pull request on a rerun and opens no second one', async (t) => {
  const root = makeFixtureRepo(t);
  const state = fakeGitHubState();
  const routes = cqlRoutes([V4_39_7()]);
  const first = await runCql(root, routes, { fetchWrap: (f) => fakeGitHub(f, state) });
  const second = await runCql(root, routes, { fetchWrap: (f) => fakeGitHub(f, state) });
  const cqlPr = (r: typeof first) => r.res.openedPrs.filter((p) => p.pin === 'codeql');
  assert.deepEqual(
    cqlPr(first).map((p) => p.action),
    ['created'],
    first.detail,
  );
  assert.deepEqual(
    cqlPr(second).map((p) => p.action),
    ['updated'],
    second.detail,
  );
  assert.equal(cqlPr(first)[0].branch, cqlPr(second)[0].branch, second.detail);
  assert.equal(state.created.filter((b) => b === cqlPr(first)[0].branch).length, 1, JSON.stringify(state.created));
});

test('REQ-BLD-273 pin-bump leaves an open fast-track CodeQL pull request for v4.39.5 unchanged, opens none for v4.39.4 and exits 1 after the summary when a later run gets HTTP 500 from the advisories endpoint on all four attempts', async (t) => {
  const root = makeFixtureRepo(t);
  const state = fakeGitHubState();
  const releases = [V4_39_5(YOUNG_10), V4_39_4(), V4_39_3()];
  // First run: the published advisory fast-tracks the 10-day-old v4.39.5, opening the CodeQL pull request.
  const first = await runCql(root, cqlRoutes(releases, { [CQL_ADV]: { body: [cqlAdvisory(GHSA_ID, TWO_ENTRIES())] } }), {
    fetchWrap: (f) => fakeGitHub(f, state),
  });
  const firstCql = first.res.openedPrs.filter((p) => p.pin === 'codeql');
  assert.deepEqual(
    firstCql.map((p) => p.action),
    ['created'],
    first.detail,
  );
  const firstChange = first.res.changes.find((c) => c.pin === 'codeql');
  assert.ok(firstChange, first.detail);
  assert.equal(codeqlPin(firstChange.files).tag, 'v4.39.5', first.detail);
  const branch = firstCql[0].branch;
  const number = state.prs.get(branch);
  assert.ok(number !== undefined, JSON.stringify([...state.prs]));
  const openBefore = structuredClone(state.pulls.get(number));
  const [writesBefore, createdBefore] = [state.writes.length, state.created.length];

  // Second run: the advisories read fails, so no advisory admits and v4.39.4 would be the first eligible candidate.
  const second = await runCql(root, cqlRoutes(releases, { [CQL_ADV]: httpStatus(500) }), { fetchWrap: (f) => fakeGitHub(f, state) });
  assert.equal(second.res.exitCode, 1, second.detail);
  assert.equal(requestsTo(second.calls, CQL_ADV), 4, second.detail);
  assert.equal(summaryLines(second.res.summaryMarkdown, CQL_ADV, '500').length, 1, second.detail);
  assert.equal(listsWaiting(second.res.summaryMarkdown, '4.39.5'), true, second.detail);
  assert.deepEqual(
    second.res.openedPrs.filter((p) => p.pin === 'codeql'),
    [],
    second.detail,
  );
  // The open pull request, its branch and its text stay as the first run left them; no CodeQL pull request is created.
  const secondWrites = state.writes.slice(writesBefore);
  assert.deepEqual(
    secondWrites.filter((w) => w === `PATCH pulls/${number}` || w.includes(branch) || w.includes(encodeURIComponent(branch))),
    [],
    `${JSON.stringify(secondWrites)}\n${second.detail}`,
  );
  const otherBranches = new Set(second.res.openedPrs.filter((p) => p.pin !== 'codeql').map((p) => p.branch));
  assert.deepEqual(
    state.created.slice(createdBefore).filter((b) => !otherBranches.has(b)),
    [],
    `${JSON.stringify(state.created)}\n${second.detail}`,
  );
  assert.deepEqual(state.pulls.get(number), openBefore, second.detail);
  assert.ok(
    second.res.openedPrs.some((p) => p.pin === 'gh'),
    second.detail,
  );
});

test('REQ-BLD-273 pin-bump rewrites CodeQL references in a .yaml workflow, four composite actions (one nested, one at .github/actions/action.yml), a top-level reference, a double-quoted uses value and one without a version comment, leaving a # pinned comment, a header prose comment and a run: line as written', async (t) => {
  const root = makeFixtureRepo(t);
  const header = '# CodeQL scanning with github/codeql-action; ci:pin-bump keeps its commit SHA pins current.\n';
  const runLine = `      - run: echo "github/codeql-action/init@${CQL_OLD_SHA} # v4.39.3"\n`;
  const wfDir = path.join(root, '.github', 'workflows');
  const codeqlYml = fs.readFileSync(path.join(wfDir, 'codeql.yml'), 'utf8');
  fs.writeFileSync(
    path.join(wfDir, 'codeql.yml'),
    [
      `${header}${codeqlYml}`,
      `      - uses: github/codeql-action@${CQL_OLD_SHA} # v4.39.3\n`,
      `      - uses: github/codeql-action/autobuild@${CQL_OLD_SHA}\n`,
      `      - uses: github/codeql-action/resolve-environment@${CQL_OLD_SHA} # pinned\n`,
      `      - uses: "github/codeql-action/upload-sarif@${CQL_OLD_SHA}" # v4.39.3\n`,
      runLine,
    ].join(''),
    'utf8',
  );
  fs.writeFileSync(
    path.join(wfDir, 'codeql-sarif.yaml'),
    `name: sarif\non: push\npermissions: {}\njobs:\n  upload:\n    runs-on: ubuntu-24.04\n    steps:\n      - uses: github/codeql-action/upload-sarif@${CQL_OLD_SHA} # v4.39.3\n`,
    'utf8',
  );
  // `**` matches zero or more directories, so `.github/actions/action.yml` itself is in scope.
  const composite = (dirRel: string, file: string): string => {
    const dir = path.join(root, '.github', 'actions', ...dirRel.split('/').filter(Boolean));
    fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(
      path.join(dir, file),
      `name: ${dirRel || 'actions-root'}\ndescription: Synthetic composite action\nruns:\n  using: composite\n  steps:\n    - uses: github/codeql-action/init@${CQL_OLD_SHA} # v4.39.3\n`,
      'utf8',
    );
    return ['.github/actions', dirRel, file].filter(Boolean).join('/');
  };
  const composites = [
    composite('codeql-setup', 'action.yml'),
    composite('codeql-upload', 'action.yaml'),
    composite('codeql/nested-setup', 'action.yml'),
    composite('', 'action.yml'),
  ];
  assert.equal(composites[3], '.github/actions/action.yml');
  const r = await runCql(root, cqlRoutes([V4_39_5(), V4_39_3()]));
  assert.equal(r.res.exitCode, 0, r.detail);
  assert.ok(r.cql, r.detail);
  const files = r.cql.files;
  for (const rel of ['.github/workflows/codeql.yml', '.github/workflows/codeql-sarif.yaml', ...composites]) {
    assert.ok(files[rel] !== undefined, `${rel} missing from the change\n${r.detail}`);
    // Every uses: line moves; the run: line in codeql.yml is no reference and keeps its old text.
    const usesLines = files[rel].split('\n').filter((l) => l.includes('uses:'));
    assert.equal(
      usesLines.some((l) => l.includes(CQL_OLD_SHA) || l.includes('# v4.39.3')),
      false,
      `${rel}\n${files[rel]}`,
    );
  }
  const wf = files['.github/workflows/codeql.yml'];
  // The header prose comment names the Action and stays byte-identical, and so does the run: line that quotes a reference.
  assert.ok(wf.startsWith(header), wf);
  assert.ok(wf.includes(runLine), wf);
  assert.ok(wf.includes(`github/codeql-action@${CQL_V4395_SHA} # v4.39.5\n`), wf);
  assert.ok(wf.includes(`github/codeql-action/autobuild@${CQL_V4395_SHA}\n`), wf);
  // A trailing comment of another form stays as written beside the new SHA.
  assert.ok(wf.includes(`github/codeql-action/resolve-environment@${CQL_V4395_SHA} # pinned\n`), wf);
  assert.ok(wf.includes(`- uses: "github/codeql-action/upload-sarif@${CQL_V4395_SHA}" # v4.39.5\n`), wf);
  assert.ok(files['.github/workflows/codeql-sarif.yaml'].includes(`github/codeql-action/upload-sarif@${CQL_V4395_SHA} # v4.39.5\n`));
  for (const rel of composites) assert.ok(files[rel].includes(`github/codeql-action/init@${CQL_V4395_SHA} # v4.39.5\n`), `${rel}\n${files[rel]}`);
});

test('REQ-BLD-273 pin-bump with App secrets unset exits 0 and lists the pending CodeQL move to v4.39.5', async (t) => {
  const root = makeFixtureRepo(t);
  const r = await runCql(root, cqlRoutes([V4_39_5(), V4_39_3()]), { secrets: false });
  assert.equal(r.res.exitCode, 0, r.detail);
  assert.equal(r.res.inactive, true, r.detail);
  assert.equal(r.opened.length, 0, r.detail);
  assert.ok(r.cql, r.detail);
  assert.equal(codeqlPin(r.cql.files).tag, 'v4.39.5', r.detail);
  assert.equal(summaryLines(r.res.summaryMarkdown, 'codeql', 'v4.39.5').length >= 1, true, r.detail);
});

test('REQ-BLD-273 pin-bump opens no CodeQL pull request and exits 1 naming file and line when a third reference is pinned to the tag @v4 or to a 12-character SHA, or naming the file when the rewritten codeql.yml does not parse as YAML, while gh still gets its pull request, and the @v4 case with App secrets unset also exits 1 printing the pending list without the CodeQL move', async (t) => {
  // Line 10 of codeql.yml holds the third reference; the rewrite changes only a 40-hex ref, so it keeps a ref other than the new SHA.
  const withThirdRef = (ref: string): string => {
    const root = makeFixtureRepo(t);
    const wfPath = path.join(root, '.github', 'workflows', 'codeql.yml');
    fs.appendFileSync(wfPath, `      - uses: github/codeql-action/upload-sarif@${ref}\n`, 'utf8');
    assert.equal(fs.readFileSync(wfPath, 'utf8').split('\n')[9], `      - uses: github/codeql-action/upload-sarif@${ref}`);
    return root;
  };
  const namesLine10 = (md: string): boolean => summaryLines(md, '.github/workflows/codeql.yml').some((l) => /(line 10\b|:10\b)/.test(l));
  for (const [label, ref] of [
    ['@v4', 'v4'],
    ['12-character SHA', CQL_OLD_SHA.slice(0, 12)],
  ]) {
    const r = await runCql(withThirdRef(ref), cqlRoutes([V4_39_5(), V4_39_3()]));
    assert.equal(r.res.exitCode, 1, `${label}\n${r.detail}`);
    assert.equal(r.cql, undefined, `${label}\n${r.detail}`);
    assert.equal(
      r.opened.some((op) => op.change.pin === 'codeql'),
      false,
      `${label}\n${r.detail}`,
    );
    assert.ok(namesLine10(r.res.summaryMarkdown), `${label}\n${r.detail}`);
    assert.ok(
      r.opened.some((op) => op.change.pin === 'gh'),
      `${label}\n${r.detail}`,
    );
  }

  // A codeql.yml whose rewritten text does not parse as YAML (a duplicate top-level key) cannot have its references checked, so the
  // run reports that file and opens no CodeQL pull request (REQ-HRN-071).
  const notYaml = makeFixtureRepo(t);
  fs.appendFileSync(path.join(notYaml, '.github', 'workflows', 'codeql.yml'), 'on: pull_request\n', 'utf8');
  const y = await runCql(notYaml, cqlRoutes([V4_39_5(), V4_39_3()]));
  assert.equal(y.res.exitCode, 1, y.detail);
  assert.equal(y.cql, undefined, y.detail);
  assert.equal(
    y.opened.some((op) => op.change.pin === 'codeql'),
    false,
    y.detail,
  );
  assert.equal(summaryLines(y.res.summaryMarkdown, '.github/workflows/codeql.yml', /\bYAML\b/).length, 1, y.detail);
  assert.ok(
    y.opened.some((op) => op.change.pin === 'gh'),
    y.detail,
  );

  const unset = await runCql(withThirdRef('v4'), cqlRoutes([V4_39_5(), V4_39_3()]), { secrets: false });
  assert.equal(unset.res.exitCode, 1, unset.detail);
  assert.equal(unset.res.inactive, true, unset.detail);
  assert.ok(namesLine10(unset.res.summaryMarkdown), unset.detail);
  // The pending list still prints, with the eligible gh move and without the CodeQL move the stale reference blocks: no pending
  // change is the CodeQL one, and only the stale-reference line, which names codeql.yml, may name v4.39.5.
  assert.match(unset.res.summaryMarkdown, /VIEWSESH_APP_ID/, unset.detail);
  assert.ok(summaryLines(unset.res.summaryMarkdown, 'gh', '2.107.0').length >= 1, unset.detail);
  assert.equal(
    unset.res.changes.some((c) => c.pin === 'codeql'),
    false,
    unset.detail,
  );
  assert.deepEqual(
    summaryLines(unset.res.summaryMarkdown, 'v4.39.5').filter((l) => !l.includes('.github/workflows/codeql.yml')),
    [],
    unset.detail,
  );
});

test('REQ-BLD-273 pin-bump evaluates no CodeQL candidate, requests neither the Releases list nor the advisories, names the key and its value in rejected-value form (an absent tag as absent) in the job summary and exits 1 when the current pin has no tag, a tag without v, a version that disagrees, a sha other than the commit v4.39.3 peels to, or a pinned-tag lookup that returns HTTP 404, fails HTTP 500 on all four attempts or peels to a tree object, while gh still gets its pull request', async (t) => {
  const otherSha = sha40('not-the-v4.39.3-commit');
  const [pinRef, pinTagObj] = [tagRefUrl('v4.39.3'), tagObjUrl('v4.39.3')];
  /** A summary line naming actions.codeql.tag, the requested URL (of the ref or the tag object) and the HTTP status or, for `status` undefined, any parse error. */
  const lookupLine = (status: string | undefined) => (l: string) =>
    l.includes('actions.codeql.tag') && [pinRef, pinTagObj].some((u) => l.includes(u)) && (status === undefined || l.includes(status));
  /** A summary line naming the key and its value in REQ-BLD-270's rejected-value form (an absent value as the bare word absent). */
  const keyLine = (key: RegExp, value: string | undefined) => (l: string) =>
    key.test(l) && (value === undefined ? ABSENT_WORD.test(l) : l.includes(rejectedForm(value)));
  // The oracle's own check: a pin value prints as its quoted JSON literal.
  assert.equal(rejectedForm('4.39.3'), '"4.39.3"');
  // [label, pin edit, extra routes, the summary line expected, [URL, requests expected] pairs]
  const cases: Array<[string, (q: Record<string, string>) => void, Record<string, RouteSpec>, (l: string) => boolean, Array<[string, number]>]> = [
    ['tag absent', (q) => void delete q.tag, {}, keyLine(/codeql\.tag\b/, undefined), []],
    ['tag 4.39.3', (q) => Object.assign(q, { tag: '4.39.3' }), {}, keyLine(/codeql\.tag\b/, '4.39.3'), []],
    ['version 4.39.2 beside tag v4.39.3', (q) => Object.assign(q, { version: '4.39.2' }), {}, keyLine(/codeql\.version\b/, '4.39.2'), []],
    ['sha other than the tag commit', (q) => Object.assign(q, { sha: otherSha }), {}, keyLine(/codeql\.sha\b/, otherSha), []],
    ['pinned-tag lookup HTTP 404', () => {}, { [pinRef]: httpStatus(404) }, lookupLine('404'), [[pinRef, 1]]],
    ['pinned-tag lookup HTTP 500 on all four attempts', () => {}, { [pinRef]: httpStatus(500) }, lookupLine('500'), [[pinRef, 4]]],
    [
      'pinned tag peels to a tree object',
      () => {},
      { [pinTagObj]: tagObjectTo(V4_39_3(), 'tree', sha40('codeql-tree-v4.39.3')) },
      lookupLine(undefined),
      [[pinTagObj, 1]],
    ],
  ];
  for (const [label, edit, extra, line, expected] of cases) {
    const root = makeFixtureRepo(t);
    editCodeqlPin(root, edit);
    const r = await runCql(root, cqlRoutes([V4_39_5(), V4_39_3()], extra));
    assert.equal(r.res.exitCode, 1, `${label}\n${r.detail}`);
    // Neither the Releases list nor the advisories are requested.
    assert.equal(requestsTo(r.calls, CQL_LIST), 0, `${label}\n${r.detail}`);
    assert.equal(requestsTo(r.calls, CQL_ADV), 0, `${label}\n${r.detail}`);
    for (const [url, n] of expected) assert.equal(requestsTo(r.calls, url), n, `${label}: requests to ${url}\n${r.detail}`);
    assert.equal(r.cql, undefined, `${label}\n${r.detail}`);
    assert.equal(
      r.opened.some((op) => op.change.pin === 'codeql'),
      false,
      `${label}\n${r.detail}`,
    );
    // No candidate is evaluated: neither v4.39.5's tag ref nor its src/defaults.json is read.
    assert.equal(requestsTo(r.calls, tagRefUrl('v4.39.5')), 0, `${label}\n${r.detail}`);
    assert.equal(requestsTo(r.calls, defaultsUrl(CQL_V4395_SHA)), 0, `${label}\n${r.detail}`);
    assert.ok(r.res.summaryMarkdown.split('\n').some(line), `${label}\n${r.detail}`);
    assert.ok(
      r.opened.some((op) => op.change.pin === 'gh'),
      `${label}\n${r.detail}`,
    );
  }
});

test('REQ-BLD-273 pin-bump names actions.codeql.tag as absent in the job summary, evaluates no CodeQL candidate and exits 1 when .github/tool-pins.json holds no actions.codeql entry, while gh still gets its pull request', async (t) => {
  const root = makeFixtureRepo(t);
  editCodeqlPin(root, (_q, pins) => void delete (pins.actions as Record<string, unknown>).codeql);
  const pins = JSON.parse(fs.readFileSync(path.join(root, '.github', 'tool-pins.json'), 'utf8')) as { actions: Record<string, unknown> };
  assert.equal(Object.hasOwn(pins.actions, 'codeql'), false, 'the fixture must hold no actions.codeql entry');
  const r = await runCql(root, cqlRoutes([V4_39_5(), V4_39_3()]));
  // An absent pin is a missing tag under REQ-BLD-273 (a): the key and its value in rejected-value form, the absent value as absent.
  assert.equal(r.res.exitCode, 1, r.detail);
  assert.ok(
    r.res.summaryMarkdown.split('\n').some((l) => /actions\.codeql\.tag\b/.test(l) && ABSENT_WORD.test(l)),
    r.detail,
  );
  assert.equal(requestsTo(r.calls, CQL_LIST), 0, r.detail);
  assert.equal(requestsTo(r.calls, CQL_ADV), 0, r.detail);
  assert.equal(requestsTo(r.calls, tagRefUrl('v4.39.5')), 0, r.detail);
  assert.equal(r.cql, undefined, r.detail);
  assert.ok(
    r.opened.some((op) => op.change.pin === 'gh'),
    r.detail,
  );
});

test('REQ-BLD-273 pin-bump names an otherwise admitting advisory whose ghsa_id fails the GHSA pattern in rejected-value form inside a code span and exits 1 whatever its place in the advisories list, also after a valid admitting advisory, while the valid GHSA-aaaa-bbbb-cccc still fast-tracks v4.39.5', async (t) => {
  const root = makeFixtureRepo(t);
  const [valid, malformed] = [cqlAdvisory(GHSA_ID, TWO_ENTRIES()), cqlAdvisory(RAW_GHSA_ID, TWO_ENTRIES())];
  const orders: Array<[string, Array<Record<string, unknown>>]> = [
    ['valid advisory first, malformed second', [valid, malformed]],
    ['malformed advisory first, valid second', [malformed, valid]],
  ];
  for (const [label, advisories] of orders) {
    const r = await runCql(root, cqlRoutes([V4_39_5(YOUNG_10), V4_39_4(), V4_39_3()], { [CQL_ADV]: { body: advisories } }));
    assert.equal(r.res.exitCode, 1, `${label}\n${r.detail}`);
    assert.equal(summaryLines(r.res.summaryMarkdown, codeSpan(RAW_GHSA_ID)).length, 1, `${label}\n${r.detail}`);
    // Each advisory counts on its own: the valid one admits v4.39.5, the malformed one admits nothing.
    assert.ok(r.cql, `${label}\n${r.detail}`);
    assert.equal(codeqlPin(r.cql.files).tag, 'v4.39.5', `${label}\n${r.detail}`);
    const ops = r.opened.filter((op) => op.change.pin === 'codeql');
    assert.equal(ops.length, 1, `${label}\n${r.detail}`);
    assert.ok(ops[0].body.includes(GHSA_ID), `${label}\n${ops[0].body}`);
    for (const text of [ops[0].change.title, ops[0].body])
      assert.equal(text.includes('](https://example.invalid)'), false, `${label}: the pull request holds the malformed identifier\n${text}`);
  }
});

test('REQ-BLD-273 pin-bump keeps trailing # v4 and # v4.39.3 (bundle 2.27.4) comments, comments of another form than # v<X.Y.Z>, as written beside the new SHA and opens the CodeQL pull request with exit 0', async (t) => {
  const root = makeFixtureRepo(t);
  fs.appendFileSync(
    path.join(root, '.github', 'workflows', 'codeql.yml'),
    `      - uses: github/codeql-action/init@${CQL_OLD_SHA} # v4\n      - uses: github/codeql-action/analyze@${CQL_OLD_SHA} # v4.39.3 (bundle 2.27.4)\n`,
    'utf8',
  );
  const r = await runCql(root, cqlRoutes([V4_39_5(), V4_39_3()]));
  assert.equal(r.res.exitCode, 0, r.detail);
  assert.deepEqual(r.res.errors, [], r.detail);
  assert.ok(r.cql, r.detail);
  const wf = r.cql.files['.github/workflows/codeql.yml'];
  assert.ok(wf.includes(`      - uses: github/codeql-action/init@${CQL_V4395_SHA} # v4\n`), wf);
  assert.ok(wf.includes(`      - uses: github/codeql-action/analyze@${CQL_V4395_SHA} # v4.39.3 (bundle 2.27.4)\n`), wf);
  // The two references with a # v<X.Y.Z> comment move their version as before.
  assert.ok(wf.includes(`github/codeql-action/init@${CQL_V4395_SHA} # v4.39.5\n`), wf);
  assert.ok(wf.includes(`github/codeql-action/analyze@${CQL_V4395_SHA} # v4.39.5\n`), wf);
  assert.equal(wf.includes(CQL_OLD_SHA), false, wf);
});

// RFC-0008 REQ-BLD-271 and REQ-BLD-273 over recorded upstream responses (P15, REQ-HRN-073). codeql-action.recorded.json holds
// unauthenticated GitHub REST API responses for github/codeql-action, scrubbed to the fields ci:pin-bump reads; its provenance block
// gives each curl command, the recording time and how to re-record. Routes these tests add beside the recording are synthetic and
// say so where they are built.
type RecordedRelease = { tag_name: string; prerelease: boolean; draft: boolean; published_at: string };
type CqlRecorded = {
  provenance: { responses: Record<string, { command: string; recorded_at: string; scrubbed_to: string[] }> };
  tagRef: { url: string; body: unknown };
  tagObject: { url: string; body: unknown };
  releases: { url: string; link: string; body: RecordedRelease[] };
  advisories: { url: string; body: unknown[] };
};
const CQL_RECORDED = JSON.parse(fs.readFileSync(path.join(import.meta.dirname, 'codeql-action.recorded.json'), 'utf8')) as CqlRecorded;
/** The commit v4.39.3 peels to and the SHA of its annotated tag object, as upstream serves them (spelled out; the tests check them). */
const [REC_V4393_COMMIT, REC_V4393_TAG_OBJECT] = ['33d7b85da1a04171e211befe2c739303b9a4c066', 'f3bbb05694c2f74569081c28664c0866d64dec21'];
/** A `rel` URL of a Link header, read with the test's own pattern. */
const linkRel = (header: string, rel: string): string | undefined => new RegExp(`<([^>]+)>;\\s*rel="${rel}"`).exec(header)?.[1];
const REC_NEXT = linkRel(CQL_RECORDED.releases.link, 'next') as string;
/** The recorded v4.39.3 tag ref and tag object. */
const recordedPinRoutes = (): Record<string, RouteSpec> => ({
  [CQL_RECORDED.tagRef.url]: { body: CQL_RECORDED.tagRef.body },
  [CQL_RECORDED.tagObject.url]: { body: CQL_RECORDED.tagObject.body },
});
/** The recorded first Releases page with its recorded Link header; the second page it links to is a synthetic empty page. */
const recordedListRoutes = (): Record<string, RouteSpec> => ({
  [CQL_LIST]: { body: CQL_RECORDED.releases.body, headers: { link: CQL_RECORDED.releases.link } },
  [REC_NEXT]: { body: [] },
});
/** A fixture repository whose actions.codeql pin is the recorded v4.39.3 at the commit its tag peels to. */
function recordedPinRepo(t: test.TestContext): string {
  const root = makeFixtureRepo(t);
  editCodeqlPin(root, (q) => Object.assign(q, { sha: REC_V4393_COMMIT }));
  return root;
}

test('REQ-BLD-273 pin-bump peels the recorded annotated v4.39.3 tag ref through its recorded tag object to commit 33d7b85da1a04171e211befe2c739303b9a4c066, accepting a pin at that commit and rejecting one at the tag object SHA (recorded)', async (t) => {
  // The oracle's own checks: the recording is the annotated v4.39.3 ref and the tag object it names, and both were recorded.
  assert.equal(CQL_RECORDED.tagRef.url, tagRefUrl('v4.39.3'));
  assert.deepEqual(CQL_RECORDED.tagRef.body, { object: { type: 'tag', sha: REC_V4393_TAG_OBJECT } });
  assert.equal(CQL_RECORDED.tagObject.url, `${CQL_API}/git/tags/${REC_V4393_TAG_OBJECT}`);
  for (const key of ['tagRef', 'tagObject', 'releases', 'advisories'])
    assert.match(CQL_RECORDED.provenance.responses[key]?.command ?? '', /^curl /, `${key}: provenance command`);

  const accepted = await runCql(recordedPinRepo(t), cqlRoutes([], recordedPinRoutes()));
  assert.equal(accepted.res.exitCode, 0, accepted.detail);
  assert.deepEqual(accepted.res.errors, [], accepted.detail);
  // The pin passed REQ-BLD-273 (a), so the Releases list was read; the ref and the tag object were each requested once.
  assert.equal(requestsTo(accepted.calls, CQL_LIST), 1, accepted.detail);
  assert.equal(requestsTo(accepted.calls, CQL_RECORDED.tagRef.url), 1, accepted.detail);
  assert.equal(requestsTo(accepted.calls, CQL_RECORDED.tagObject.url), 1, accepted.detail);

  const atTagObject = makeFixtureRepo(t);
  editCodeqlPin(atTagObject, (q) => Object.assign(q, { sha: REC_V4393_TAG_OBJECT }));
  const rejected = await runCql(atTagObject, cqlRoutes([], recordedPinRoutes()));
  assert.equal(rejected.res.exitCode, 1, rejected.detail);
  assert.equal(summaryLines(rejected.res.summaryMarkdown, 'actions.codeql.sha', REC_V4393_COMMIT).length, 1, rejected.detail);
  assert.equal(requestsTo(rejected.calls, CQL_LIST), 0, rejected.detail);
});

test('REQ-BLD-273 pin-bump takes the candidates above the pinned v4.39.3 from the recorded Releases page highest version first, v4.39.7, v4.39.6, v4.39.5 and v4.39.4, leaving out the interleaved v3 releases and codeql-bundle tags (recorded)', async (t) => {
  // The oracle's own checks: the recorded page interleaves v4, v3 and codeql-bundle tags above the pin.
  const tags = CQL_RECORDED.releases.body.map((x) => x.tag_name);
  for (const tag of ['v4.39.7', 'v3.39.7', 'codeql-bundle-v2.27.7', 'v4.39.3']) assert.ok(tags.includes(tag), `the recording lacks ${tag}`);
  // Every candidate's git/ref/tags lookup is unrouted and returns HTTP 404 (synthetic), so each candidate is looked up in turn and
  // the lookups show the candidates in order.
  const r = await runCql(recordedPinRepo(t), cqlRoutes([], { ...recordedPinRoutes(), ...recordedListRoutes() }));
  const candidates = r.calls
    .filter((u) => u.startsWith(`${CQL_API}/git/ref/tags/`))
    .map((u) => u.slice(`${CQL_API}/git/ref/tags/`.length))
    .filter((tag) => tag !== 'v4.39.3');
  assert.deepEqual(candidates, ['v4.39.7', 'v4.39.6', 'v4.39.5', 'v4.39.4'], r.detail);
  assert.equal(r.res.exitCode, 1, r.detail);
  for (const tag of candidates) assert.equal(summaryLines(r.res.summaryMarkdown, tag, '404').length, 1, `${tag}\n${r.detail}`);
  assert.equal(r.cql, undefined, r.detail);
});

test('REQ-BLD-271 pin-bump follows the recorded Releases Link header to its next URL on https://api.github.com/repositories/<id>/ once, never requests its last URL and reports no failed page (recorded)', async (t) => {
  const last = linkRel(CQL_RECORDED.releases.link, 'last') as string;
  // The oracle's own checks: the recorded next and last URLs sit on https://api.github.com/ under the repository's numeric id.
  assert.match(REC_NEXT, /^https:\/\/api\.github\.com\/repositories\/[0-9]+\/releases\?per_page=100&page=2$/);
  assert.match(last, /^https:\/\/api\.github\.com\/repositories\/[0-9]+\/releases\?per_page=100&page=[0-9]+$/);
  // Pinned at the highest v4 release on the recorded page (a synthetic lightweight tag ref to its commit), so no candidate is left.
  const root = makeFixtureRepo(t);
  editCodeqlPin(root, (q) => Object.assign(q, { sha: CQL_V4397_SHA, tag: 'v4.39.7', version: '4.39.7', bundleVersion: '2.27.7' }));
  const r = await runCql(root, cqlRoutes([], { ...recordedListRoutes(), [tagRefUrl('v4.39.7')]: tagRef(V4_39_7({ lightweight: true })) }));
  assert.equal(r.res.exitCode, 0, r.detail);
  assert.deepEqual(r.res.errors, [], r.detail);
  assert.equal(requestsTo(r.calls, CQL_LIST), 1, r.detail);
  assert.equal(requestsTo(r.calls, REC_NEXT), 1, r.detail);
  assert.equal(requestsTo(r.calls, last), 0, r.detail);
});

test('REQ-BLD-273 pin-bump fast-tracks a 10-day-old v4.39.7 above the pinned v4.39.3 under the recorded published advisory GHSA-r4rr-x8p7-qv2x, whose github/codeql-action entry carries patched_versions 4.39.7, reading the recorded advisories once (recorded)', async (t) => {
  // The oracle's own check: the recorded advisory is published, not withdrawn and patched at 4.39.7 for github/codeql-action.
  type RecAdv = {
    ghsa_id: string;
    state: string;
    withdrawn_at: unknown;
    vulnerabilities: Array<{ package: { ecosystem: string; name: string }; patched_versions: unknown }>;
  };
  // REQ-BLD-278 reads each counted entry's vulnerable_version_range, which codeql-action.recorded.json was scrubbed of, so the
  // list served here is the repository list of advisories.recorded.json, a later recording of the same endpoint with its ranges.
  const recordedList = recordedAdvisories(CQL_REPO_SOURCE);
  const adv = (recordedList as unknown as RecAdv[]).find((a) => a.ghsa_id === 'GHSA-r4rr-x8p7-qv2x');
  assert.ok(adv, 'the recording lacks GHSA-r4rr-x8p7-qv2x');
  assert.deepEqual([adv.state, adv.withdrawn_at], ['published', null]);
  assert.ok(adv.vulnerabilities.some((v) => v.package.ecosystem === 'actions' && v.package.name === 'github/codeql-action' && v.patched_versions === '4.39.7'));
  const published = CQL_RECORDED.releases.body.find((x) => x.tag_name === 'v4.39.7')?.published_at as string;
  const bundlePublished = CQL_RECORDED.releases.body.find((x) => x.tag_name === 'codeql-bundle-v2.27.7')?.published_at as string;
  // Ten days after the recorded v4.39.7 Release, which is later than its recorded bundle Release.
  const now = new Date(Date.parse(published) + 10 * 24 * 3600 * 1000);
  assert.ok(Date.parse(bundlePublished) <= Date.parse(published));
  // Synthetic beside the recording: v4.39.7's tag ref (a lightweight ref to its commit), its src/defaults.json in the upstream shape
  // and its bundle Release body built from the recorded Releases page item.
  const routes = cqlRoutes([], {
    ...recordedPinRoutes(),
    ...recordedListRoutes(),
    [CQL_ADV]: { body: recordedList },
    [tagRefUrl('v4.39.7')]: tagRef(V4_39_7({ lightweight: true })),
    [defaultsUrl(CQL_V4397_SHA)]: { body: cqlDefaults('2.27.7', '2.27.6') },
    [`${CQL_REL}codeql-bundle-v2.27.7`]: { body: { tag_name: 'codeql-bundle-v2.27.7', published_at: bundlePublished } },
    // Synthetic: at this `now` the other pins' candidates are also younger than 30 days, so their repository advisories are read
    // (REQ-BLD-278); each list is served empty, since an unanswered list (HTTP 404) is a failed read that exits 1 (#552).
    ...Object.fromEntries(
      ['python/cpython', 'npm/cli', 'cli/cli', 'zizmorcore/zizmor-action', 'zizmorcore/zizmor'].map((repo) => [
        `https://api.github.com/repos/${repo}/security-advisories`,
        { body: [] },
      ]),
    ),
  });
  const r = await runCql(recordedPinRepo(t), routes, { now });
  assert.equal(r.res.exitCode, 0, r.detail);
  assert.deepEqual(r.res.errors, [], r.detail);
  assert.equal(requestsTo(r.calls, CQL_ADV), 1, r.detail);
  assert.ok(r.cql, r.detail);
  assert.deepEqual(codeqlPin(r.cql.files), { sha: CQL_V4397_SHA, tag: 'v4.39.7', version: '4.39.7', bundleVersion: '2.27.7' }, r.detail);
  const ops = r.opened.filter((op) => op.change.pin === 'codeql');
  assert.equal(ops.length, 1, r.detail);
  assert.ok(ops[0].body.includes('GHSA-r4rr-x8p7-qv2x'), ops[0].body);
});

// RFC-0008 REQ-BLD-278 (TC-0008-118; D2f16-014, D40ff-008): ci:pin-bump fast-tracks a candidate younger than 30 days only when no
// counted advisory entry of REQ-BLD-277 covers it. advisories.recorded.json (P15) holds unauthenticated recordings of the public
// advisory lists REQ-BLD-277 reads (the repository list and GitHub's reviewed global list), scrubbed to identifiers, ratings, states,
// dates and vulnerabilities[] entries with their ranges; its provenance block gives each curl command, the recording time and how
// to re-record. Release feeds, and each advisory a test builds itself, are synthetic and say so.
type AdvEntry = { package: { ecosystem: string; name: string }; vulnerable_version_range?: unknown; patched_versions?: unknown };
type RecAdvisory = Record<string, unknown> & { vulnerabilities: AdvEntry[] };
type AdvRecorded = { responses: Record<string, { pages: Array<{ body: RecAdvisory[] }> }> };
const ADV_RECORDED = JSON.parse(fs.readFileSync(path.join(import.meta.dirname, 'advisories.recorded.json'), 'utf8')) as AdvRecorded;
/** A copy of the recorded advisory list of source `key`, all its pages. */
const recordedAdvisories = (key: string): RecAdvisory[] => {
  const entry = ADV_RECORDED.responses[key];
  if (!entry) throw new Error(`advisories.recorded.json has no ${key}`);
  return structuredClone(entry.pages.flatMap((p) => p.body));
};
/**
 * An advisory source: `repo:<owner>/<repo>` for /repos/<owner>/<repo>/security-advisories and `global:<ecosystem>:<affects>` for
 * /advisories. A request is matched by what it asks for, so page size and parameter order are the implementation's choice.
 */
type AdvSource = unknown[] | RouteSpec;
type AdvSources = Record<string, AdvSource>;
type AdvCall = { key: string; url: string; type: string | null };
const [CQL_REPO_SOURCE, CQL_GLOBAL_SOURCE] = ['repo:github/codeql-action', 'global:actions:github/codeql-action'];
const cqlAdvRecorded = (): AdvSources => ({
  [CQL_REPO_SOURCE]: recordedAdvisories(CQL_REPO_SOURCE),
  [CQL_GLOBAL_SOURCE]: recordedAdvisories(CQL_GLOBAL_SOURCE),
});
/** A fetch that answers advisory reads from `sources` (a source no test names answers an empty list) and sends every other request to `inner`. */
function advisoryFetch(inner: typeof globalThis.fetch, sources: AdvSources, log: AdvCall[]): typeof globalThis.fetch {
  const counts = new Map<string, number>();
  return (async (input: string | URL | Request, init?: RequestInit) => {
    const url = typeof input === 'string' ? input : input instanceof URL ? input.toString() : input.url;
    const u = new URL(url);
    const repo = u.origin === 'https://api.github.com' ? /^\/repos\/([^/]+\/[^/]+)\/security-advisories$/.exec(u.pathname) : null;
    const key = repo
      ? `repo:${repo[1]}`
      : u.origin === 'https://api.github.com' && u.pathname === '/advisories'
        ? `global:${u.searchParams.get('ecosystem') ?? ''}:${u.searchParams.get('affects') ?? ''}`
        : undefined;
    if (key === undefined) return inner(input, init);
    log.push({ key, url, type: u.searchParams.get('type') });
    const n = counts.get(key) ?? 0;
    counts.set(key, n + 1);
    const src: AdvSource = Object.hasOwn(sources, key) ? sources[key] : [];
    const hit: Route = typeof src === 'function' ? src(n) : Array.isArray(src) ? { body: (u.searchParams.get('page') ?? '1') === '1' ? src : [] } : src;
    return new Response(JSON.stringify(hit.body), { status: hit.status ?? 200, headers: hit.headers });
  }) as typeof globalThis.fetch;
}
/**
 * Runs pin-bump over `routes` and the advisory `sources` (App secrets set unless `secrets` is false). With `github`, pull requests
 * go through the default writer against fakeGitHub; otherwise they are recorded in `opened`.
 */
async function runAdv(root: string, routes: Record<string, RouteSpec>, sources: AdvSources, opts: { secrets?: boolean; github?: FakeGitHubState } = {}) {
  const { fetch: rec, calls } = recordingFetch(routes);
  const adv: AdvCall[] = [];
  const advised = advisoryFetch(rec, sources, adv);
  const opened: PinBumpPrOp[] = [];
  const env = opts.secrets === false ? {} : { VIEWSESH_APP_ID: '123', VIEWSESH_APP_PRIVATE_KEY: 'KEY' };
  const res = await runPinBump(
    { root, repo: 'nobul-tech/viewsesh', env },
    {
      fetch: opts.github ? fakeGitHub(advised, opts.github) : advised,
      now: () => NOW,
      sleep: async () => {},
      mintToken: async () => 'ghs_tok',
      ...(opts.github
        ? {}
        : {
            openOrUpdatePr: async (op: PinBumpPrOp): Promise<PrResult> => {
              opened.push(op);
              return { url: `https://example.invalid/pr/${opened.length}`, action: 'created' };
            },
          }),
    },
  );
  const detail = `exit ${res.exitCode}\nerrors: ${JSON.stringify(res.errors)}\nsummary:\n${res.summaryMarkdown}\nrequests:\n${calls.join('\n')}\nadvisory requests:\n${adv.map((c) => c.url).join('\n')}`;
  /** The change of the pull request opened for `pin`, or undefined. */
  const pr = (pin: string): PinBumpPrOp['change'] | undefined => opened.find((op) => op.change.pin === pin)?.change;
  const asked = (key: string): AdvCall[] => adv.filter((c) => c.key === key);
  return { res, calls, adv, opened, detail, pr, asked };
}
/** The CodeQL tag a pull request change moves actions.codeql to, or undefined when no such pull request was opened. */
const prTag = (change: PinBumpPrOp['change'] | undefined): string | undefined => (change ? codeqlPin(change.files).tag : undefined);
const FIVE_DAYS_OLD = '2027-02-10T06:23:00Z';
/** Synthetic: v4.39.8, five days old by both its Action Release and its bundle Release. */
const V4_39_8 = (): CqlRelease => cqlRelease('v4.39.8', sha40('codeql-v4.39.8'), FIVE_DAYS_OLD, '2.27.8', '2.27.7', FIVE_DAYS_OLD);
const GHSA_R4RR = 'GHSA-r4rr-x8p7-qv2x';
/** The recorded github/codeql-action entries of GHSA-r4rr-x8p7-qv2x as [range, patched_versions] (S27), hand-checked by the tests. */
const r4rrEntries = (): Array<[unknown, unknown]> =>
  (recordedAdvisories(CQL_REPO_SOURCE).find((a) => a.ghsa_id === GHSA_R4RR)?.vulnerabilities ?? []).map((v) => [
    v.vulnerable_version_range,
    v.patched_versions,
  ]);
const R4RR_ENTRIES = [
  ['>= 4.0.0 and < 4.39.7', '4.39.7'],
  ['< 3.39.7', '3.39.7'],
];
/** True when a job-summary line names `version` and `ghsaId` and lists the candidate as `waiting`. */
const waitingWith = (md: string, version: string, ghsaId: string): boolean => summaryLines(md, version, ghsaId).some((l) => /\bwaiting\b/i.test(l));

test('REQ-BLD-278 pin-bump fast-tracks a 10-day-old v4.39.7 above the pinned v4.39.3 under the recorded GHSA-r4rr-x8p7-qv2x, which no counted entry covers, after reading the repository advisories and the reviewed global advisories for actions and github/codeql-action', async (t) => {
  assert.deepEqual(r4rrEntries(), R4RR_ENTRIES);
  const r = await runAdv(makeFixtureRepo(t), cqlRoutes([V4_39_7(YOUNG_10), V4_39_3()]), cqlAdvRecorded());
  assert.equal(r.res.exitCode, 0, r.detail);
  assert.equal(prTag(r.pr('codeql')), 'v4.39.7', r.detail);
  // Ranges are read and requests sent as REQ-BLD-277 has them: both sources, the global one with type=reviewed.
  assert.ok(r.asked(CQL_REPO_SOURCE).length >= 1, r.detail);
  assert.ok(r.asked(CQL_GLOBAL_SOURCE).length >= 1, r.detail);
  assert.ok(
    r.asked(CQL_GLOBAL_SOURCE).every((c) => c.type === 'reviewed'),
    r.detail,
  );
});

test('REQ-BLD-278 pin-bump lists a 5-day-old v4.39.8 that GHSA-aaaa-bbbb-cccc covers with = 4.39.8 as waiting with that identifier, fast-tracks the 10-day-old v4.39.7 in the run pull request and exits 0', async (t) => {
  // Synthetic beside the recording: a second advisory whose only entry covers 4.39.8.
  const covering = cqlAdvisory(GHSA_ID, [advEntry('4.39.9', { vulnerable_version_range: '= 4.39.8' })]);
  const sources = { ...cqlAdvRecorded(), [CQL_REPO_SOURCE]: [...recordedAdvisories(CQL_REPO_SOURCE), covering] };
  const r = await runAdv(makeFixtureRepo(t), cqlRoutes([V4_39_8(), V4_39_7(YOUNG_10), V4_39_3()]), sources);
  assert.equal(r.res.exitCode, 0, r.detail);
  assert.equal(r.opened.filter((op) => op.change.pin === 'codeql').length, 1, r.detail);
  assert.equal(prTag(r.pr('codeql')), 'v4.39.7', r.detail);
  assert.equal(waitingWith(r.res.summaryMarkdown, '4.39.8', GHSA_ID), true, r.detail);
});

test('REQ-BLD-278 pin-bump still proposes a 40-day-old v4.39.5 that the recorded GHSA-r4rr-x8p7-qv2x covers, leaving a candidate eligible by age to the gate', async (t) => {
  // The recorded range >= 4.0.0 and < 4.39.7 holds 4.39.5.
  assert.deepEqual(r4rrEntries(), R4RR_ENTRIES);
  const aged = V4_39_5({ published: FORTY_DAYS_OLD, bundlePublished: FORTY_FIVE_DAYS_OLD });
  const r = await runAdv(makeFixtureRepo(t), cqlRoutes([aged, V4_39_3()]), cqlAdvRecorded());
  assert.equal(r.res.exitCode, 0, r.detail);
  assert.equal(prTag(r.pr('codeql')), 'v4.39.5', r.detail);
});

test('REQ-BLD-278 pin-bump lists a 10-day-old gh 2.107.0 that a counted entry covers as waiting with its GHSA identifier and opens no gh pull request, while the same candidate is fast-tracked when no entry covers it', async (t) => {
  const root = makeFixtureRepo(t);
  const young = makeCliRelease('gh', '2.107.0', GH_ASSETS, TEN_DAYS_OLD);
  const routes = cqlRoutes([V4_39_3()], {
    'https://api.github.com/repos/cli/cli/releases?per_page=30': { body: [young.release] },
    [young.sumUrl]: { body: young.sumText },
  });
  // Synthetic cli/cli repository advisories in the upstream shape: one that 2.107.0 fixes, and one whose entry, filed under the
  // pin's key gh, covers 2.107.0.
  const ghAdvisory = (ghsaId: string, name: string, range: string, patched: string | null): Record<string, unknown> => ({
    ghsa_id: ghsaId,
    cve_id: null,
    severity: 'high',
    state: 'published',
    published_at: '2027-02-06T00:00:00Z',
    withdrawn_at: null,
    vulnerabilities: [{ package: { ecosystem: 'go', name }, vulnerable_version_range: range, patched_versions: patched }],
  });
  const fix = ghAdvisory('GHSA-dddd-eeee-ffff', 'github.com/cli/cli/v2', '<= v2.106.0', 'v2.107.0');
  const covering = ghAdvisory(GHSA_ID, 'gh', '= 2.107.0', null);

  const uncovered = await runAdv(root, routes, { 'repo:cli/cli': [fix] });
  assert.equal(uncovered.res.exitCode, 0, uncovered.detail);
  assert.equal(uncovered.pr('gh')?.to, '2.107.0', uncovered.detail);
  assert.equal(uncovered.pr('gh')?.securityFix, true, uncovered.detail);

  const covered = await runAdv(root, routes, { 'repo:cli/cli': [fix, covering] });
  assert.equal(covered.res.exitCode, 0, covered.detail);
  assert.equal(covered.pr('gh'), undefined, covered.detail);
  assert.ok(
    summaryLines(covered.res.summaryMarkdown, '2.107.0', GHSA_ID).some((l) => /\bgh\b/.test(l) && /\bwaiting\b/i.test(l)),
    covered.detail,
  );
});

test('REQ-BLD-278 pin-bump fast-tracks no CodeQL candidate, lists the 10-day-old v4.39.7 as waiting, names the pin, the endpoint and HTTP 500 in the job summary and exits 1 after the summary when the reviewed global advisories request returns HTTP 500 on all four attempts, while gh still gets its pull request', async (t) => {
  const r = await runAdv(makeFixtureRepo(t), cqlRoutes([V4_39_7(YOUNG_10), V4_39_3()]), { ...cqlAdvRecorded(), [CQL_GLOBAL_SOURCE]: httpStatus(500) });
  assert.equal(r.res.exitCode, 1, r.detail);
  assert.equal(r.pr('codeql'), undefined, r.detail);
  assert.equal(listsWaiting(r.res.summaryMarkdown, '4.39.7'), true, r.detail);
  assert.ok(summaryLines(r.res.summaryMarkdown, 'codeql', 'https://api.github.com/advisories', '500').length >= 1, r.detail);
  assert.equal(r.asked(CQL_GLOBAL_SOURCE).length, 4, r.detail);
  assert.equal(r.pr('gh')?.to, '2.107.0', r.detail);
});

test('REQ-BLD-278 pin-bump fast-tracks no CodeQL candidate, lists the 10-day-old v4.39.7 as waiting, names the pin, the endpoint and HTTP 404 in the job summary and exits 1 after one request when the repository advisories request returns HTTP 404, while gh still gets its pull request', async (t) => {
  const r = await runAdv(makeFixtureRepo(t), cqlRoutes([V4_39_7(YOUNG_10), V4_39_3()]), { ...cqlAdvRecorded(), [CQL_REPO_SOURCE]: httpStatus(404) });
  assert.equal(r.res.exitCode, 1, r.detail);
  assert.equal(r.pr('codeql'), undefined, r.detail);
  assert.equal(listsWaiting(r.res.summaryMarkdown, '4.39.7'), true, r.detail);
  assert.ok(
    summaryLines(r.res.summaryMarkdown, 'codeql', 'https://api.github.com/repos/github/codeql-action/security-advisories', '404').length >= 1,
    r.detail,
  );
  assert.equal(r.asked(CQL_REPO_SOURCE).length, 1, r.detail);
  assert.equal(r.pr('gh')?.to, '2.107.0', r.detail);
});

test('REQ-BLD-278 pin-bump fast-tracks no CodeQL candidate, lists the 10-day-old v4.39.7 as waiting, names the pin and the identifier in the job summary and exits 1 after the summary when a counted entry reads >= 4.0.0 and < 4.40.0.1, while gh still gets its pull request', async (t) => {
  // Synthetic beside the recording: a counted entry whose range has a four-part bound, which REQ-BLD-277's reading cannot take.
  const unreadable = cqlAdvisory(GHSA_ID, [advEntry('4.40.1', { vulnerable_version_range: '>= 4.0.0 and < 4.40.0.1' })]);
  const sources = { ...cqlAdvRecorded(), [CQL_REPO_SOURCE]: [...recordedAdvisories(CQL_REPO_SOURCE), unreadable] };
  const r = await runAdv(makeFixtureRepo(t), cqlRoutes([V4_39_7(YOUNG_10), V4_39_3()]), sources);
  assert.equal(r.res.exitCode, 1, r.detail);
  assert.equal(r.pr('codeql'), undefined, r.detail);
  assert.equal(listsWaiting(r.res.summaryMarkdown, '4.39.7'), true, r.detail);
  assert.ok(summaryLines(r.res.summaryMarkdown, 'codeql', GHSA_ID).length >= 1, r.detail);
  assert.equal(r.pr('gh')?.to, '2.107.0', r.detail);
});

test('REQ-BLD-278 pin-bump moves an open fast-track CodeQL pull request for v4.39.7 down to the 40-day-old v4.39.4 and exits 1 after the summary when a later run gets HTTP 500 from the reviewed global advisories request on all four attempts', async (t) => {
  const root = makeFixtureRepo(t);
  const state = fakeGitHubState();
  const releases = [V4_39_7(YOUNG_10), V4_39_4(), V4_39_3()];
  // First run: the recorded advisory fast-tracks the 10-day-old v4.39.7, opening the CodeQL pull request.
  const first = await runAdv(root, cqlRoutes(releases), cqlAdvRecorded(), { github: state });
  assert.equal(first.res.exitCode, 0, first.detail);
  const firstCql = first.res.openedPrs.filter((p) => p.pin === 'codeql');
  assert.deepEqual(
    firstCql.map((p) => p.action),
    ['created'],
    first.detail,
  );
  const number = state.prs.get(firstCql[0].branch);
  assert.ok(number !== undefined, JSON.stringify([...state.prs]));
  assert.ok(state.pulls.get(number)?.title.includes('v4.39.7'), JSON.stringify(state.pulls.get(number)));

  // Second run: the failure is REQ-BLD-278's alone, outside REQ-BLD-273's exception for an open pull request (REF-0008-30), so the
  // run moves that pull request to its first candidate eligible by age.
  const second = await runAdv(root, cqlRoutes(releases), { ...cqlAdvRecorded(), [CQL_GLOBAL_SOURCE]: httpStatus(500) }, { github: state });
  assert.equal(second.res.exitCode, 1, second.detail);
  assert.deepEqual(
    second.res.openedPrs.filter((p) => p.pin === 'codeql').map((p) => p.action),
    ['updated'],
    second.detail,
  );
  assert.ok(state.updated.includes(number), `${JSON.stringify(state.updated)}\n${second.detail}`);
  const title = state.pulls.get(number)?.title ?? '';
  assert.ok(title.includes('v4.39.4') && !title.includes('v4.39.7'), `${title}\n${second.detail}`);
  assert.ok(summaryLines(second.res.summaryMarkdown, 'codeql', 'https://api.github.com/advisories', '500').length >= 1, second.detail);
});

test('REQ-BLD-278 pin-bump with App secrets unset still exits 1 after the summary and still prints the pending list when the reviewed global advisories request returns HTTP 500 on all four attempts', async (t) => {
  const sources = { ...cqlAdvRecorded(), [CQL_GLOBAL_SOURCE]: httpStatus(500) };
  const r = await runAdv(makeFixtureRepo(t), cqlRoutes([V4_39_7(YOUNG_10), V4_39_3()]), sources, { secrets: false });
  assert.equal(r.res.exitCode, 1, r.detail);
  assert.equal(r.res.inactive, true, r.detail);
  assert.equal(r.opened.length, 0, r.detail);
  assert.match(r.res.summaryMarkdown, /pending/i, r.detail);
  assert.ok(summaryLines(r.res.summaryMarkdown, 'gh', '2.107.0').length >= 1, r.detail);
  assert.ok(summaryLines(r.res.summaryMarkdown, 'codeql', 'https://api.github.com/advisories', '500').length >= 1, r.detail);
});

/** Synthetic: a published repository advisory in the upstream shape with one entry (free-text `patched_versions`). */
const repoAdvisory = (ghsaId: string, ecosystem: string, name: string, range: string, patched: string | null): Record<string, unknown> => ({
  ghsa_id: ghsaId,
  cve_id: null,
  severity: 'high',
  state: 'published',
  published_at: '2027-02-06T00:00:00Z',
  withdrawn_at: null,
  vulnerabilities: [{ package: { ecosystem, name }, vulnerable_version_range: range, patched_versions: patched }],
});
/** Synthetic: a reviewed global advisory in the upstream shape with one entry (`type` and `first_patched_version`, no `state`). */
const globalAdvisory = (ghsaId: string, ecosystem: string, name: string, range: string, firstPatched: string | null): Record<string, unknown> => ({
  ghsa_id: ghsaId,
  cve_id: null,
  type: 'reviewed',
  severity: 'high',
  published_at: '2027-02-06T00:00:00Z',
  withdrawn_at: null,
  vulnerabilities: [{ package: { ecosystem, name }, vulnerable_version_range: range, first_patched_version: firstPatched }],
});

test('REQ-BLD-278 pin-bump lists a 10-day-old npm 12.3.1 that a reviewed global entry for npm and npm covers as waiting with its GHSA identifier and opens no npm pull request, while the same candidate is fast-tracked when no entry covers it', async (t) => {
  const root = makeFixtureRepo(t);
  const routes = cqlRoutes([V4_39_3()], { 'https://registry.npmjs.org/npm': { body: { time: { '12.2.2': '2026-10-01T00:00:00Z', '12.3.1': TEN_DAYS_OLD } } } });
  // Synthetic: an npm/cli repository advisory that 12.3.1 fixes, and a reviewed global advisory whose entry covers 12.3.1.
  const fix = repoAdvisory('GHSA-dddd-eeee-ffff', 'npm', 'npm', '< 12.3.1', '12.3.1');
  const covering = globalAdvisory(GHSA_ID, 'npm', 'npm', '= 12.3.1', null);

  const uncovered = await runAdv(root, routes, { 'repo:npm/cli': [fix] });
  assert.equal(uncovered.res.exitCode, 0, uncovered.detail);
  assert.equal(uncovered.pr('npm')?.to, '12.3.1', uncovered.detail);
  assert.equal(uncovered.pr('npm')?.securityFix, true, uncovered.detail);

  const covered = await runAdv(root, routes, { 'repo:npm/cli': [fix], 'global:npm:npm': [covering] });
  assert.equal(covered.res.exitCode, 0, covered.detail);
  assert.equal(covered.pr('npm'), undefined, covered.detail);
  assert.equal(waitingWith(covered.res.summaryMarkdown, '12.3.1', GHSA_ID), true, covered.detail);
});

test('REQ-BLD-278 pin-bump lists a 10-day-old zizmor CLI 1.33.0 that a reviewed global entry for pip and zizmor covers as waiting with its GHSA identifier and opens no zizmor pull request, while the same candidate is fast-tracked when no entry covers it', async (t) => {
  const root = makeFixtureRepo(t);
  // The zizmor-action Release v0.9.0 is far past 30 days; the zizmor CLI 1.33.0 it locks was uploaded 10 days ago.
  const routes = cqlRoutes([V4_39_3()], { 'https://pypi.org/pypi/zizmor/1.33.0/json': { body: { urls: [{ upload_time_iso_8601: TEN_DAYS_OLD }] } } });
  // Synthetic: a zizmorcore/zizmor repository advisory that 1.33.0 fixes, and a reviewed global advisory whose entry covers 1.33.0.
  const fix = repoAdvisory('GHSA-dddd-eeee-ffff', 'pip', 'zizmor', '< 1.33.0', '1.33.0');
  const covering = globalAdvisory(GHSA_ID, 'pip', 'zizmor', '= 1.33.0', null);

  const uncovered = await runAdv(root, routes, { 'repo:zizmorcore/zizmor': [fix] });
  assert.equal(uncovered.res.exitCode, 0, uncovered.detail);
  assert.equal(uncovered.pr('zizmor')?.to, 'v0.9.0/1.33.0', uncovered.detail);
  assert.equal(uncovered.pr('zizmor')?.securityFix, true, uncovered.detail);

  const covered = await runAdv(root, routes, { 'repo:zizmorcore/zizmor': [fix], 'global:pip:zizmor': [covering] });
  assert.equal(covered.res.exitCode, 0, covered.detail);
  assert.equal(covered.pr('zizmor'), undefined, covered.detail);
  assert.equal(waitingWith(covered.res.summaryMarkdown, '1.33.0', GHSA_ID), true, covered.detail);
});

test('REQ-BLD-278 REQ-HRN-071 pin-bump fast-tracks no candidate of gh, npm or the zizmor CLI, names the pin, the endpoint and the status in the job summary and exits 1 when the read of the repository advisories that would admit a 10-day-old candidate answers HTTP 500 on all four attempts or HTTP 404 once', async (t) => {
  const root = makeFixtureRepo(t);
  const failed: string[] = [];
  const expect = (label: string, ok: boolean, detail: string): void => {
    if (!ok) failed.push(`--- ${label}\n${detail}`);
  };
  // The candidates of the REQ-BLD-278 tests above, each admitted by a synthetic repository advisory it fixes when the read works.
  const young = makeCliRelease('gh', '2.107.0', GH_ASSETS, TEN_DAYS_OLD);
  const cases: Array<{ pin: string; key: string; routes: Record<string, RouteSpec>; fix: Record<string, unknown> }> = [
    {
      pin: 'gh',
      key: 'repo:cli/cli',
      routes: cqlRoutes([V4_39_3()], {
        'https://api.github.com/repos/cli/cli/releases?per_page=30': { body: [young.release] },
        [young.sumUrl]: { body: young.sumText },
      }),
      fix: repoAdvisory('GHSA-dddd-eeee-ffff', 'go', 'github.com/cli/cli/v2', '<= v2.106.0', 'v2.107.0'),
    },
    {
      pin: 'npm',
      key: 'repo:npm/cli',
      routes: cqlRoutes([V4_39_3()], { 'https://registry.npmjs.org/npm': { body: { time: { '12.2.2': '2026-10-01T00:00:00Z', '12.3.1': TEN_DAYS_OLD } } } }),
      fix: repoAdvisory('GHSA-dddd-eeee-ffff', 'npm', 'npm', '< 12.3.1', '12.3.1'),
    },
    {
      // The zizmor-action repository list answers an empty list, so the zizmor CLI list (zizmorcore/zizmor) is the read that admits.
      pin: 'zizmor',
      key: 'repo:zizmorcore/zizmor',
      routes: cqlRoutes([V4_39_3()], { 'https://pypi.org/pypi/zizmor/1.33.0/json': { body: { urls: [{ upload_time_iso_8601: TEN_DAYS_OLD }] } } }),
      fix: repoAdvisory('GHSA-dddd-eeee-ffff', 'pip', 'zizmor', '< 1.33.0', '1.33.0'),
    },
  ];
  const endpointOf = (key: string): string => `https://api.github.com/repos/${key.slice('repo:'.length)}/security-advisories`;
  for (const c of cases) {
    // Control: the read works, so the admitting advisory fast-tracks the candidate.
    const admitted = await runAdv(root, c.routes, { [c.key]: [c.fix] });
    expect(`${c.pin} control: exit 0`, admitted.res.exitCode === 0, admitted.detail);
    expect(`${c.pin} control: a pull request`, admitted.pr(c.pin) !== undefined, admitted.detail);

    for (const [status, attempts] of [
      [500, 4],
      [404, 1],
    ] as const) {
      // RFC-0005 REQ-HRN-071: a failed read is not read as "no advisory"; REQ-BLD-278 names the pin, the endpoint and the status in
      // the job summary, fast-tracks no candidate of the pin and exits 1 after the summary.
      const r = await runAdv(root, c.routes, { [c.key]: httpStatus(status) });
      const label = `${c.pin} HTTP ${status}`;
      expect(`${label}: exit 1`, r.res.exitCode === 1, r.detail);
      expect(`${label}: no pull request`, r.pr(c.pin) === undefined, r.detail);
      expect(
        `${label}: a job-summary line names the pin, ${endpointOf(c.key)} and ${status}`,
        summaryLines(r.res.summaryMarkdown, `\`${c.pin}\``, endpointOf(c.key), new RegExp(`\\b${status}\\b`)).length >= 1,
        r.detail,
      );
      // REQ-BLD-271's retries (four attempts) or one unretried HTTP 404; the failure stops every fast track of the pin in the run,
      // so the list is not asked for again.
      expect(`${label}: ${attempts} request(s) for the list`, r.asked(c.key).length === attempts, r.detail);
    }
  }
  assert.equal(failed.length, 0, `${failed.length} expectation(s) failed:\n\n${failed.join('\n\n')}`);
});

test('REQ-BLD-278 pin-bump fast-tracks a 10-day-old v4.39.7 under the recorded GHSA-r4rr-x8p7-qv2x beside a withdrawn advisory whose entry reads = 4.39.7, a withdrawn advisory counting for nothing', async (t) => {
  // Synthetic beside the recording: an advisory whose only entry covers 4.39.7, withdrawn.
  const gone = cqlAdvisory(GHSA_ID, [advEntry('4.39.9', { vulnerable_version_range: '= 4.39.7' })], {
    state: 'withdrawn',
    withdrawn_at: '2027-02-08T00:00:00Z',
  });
  const sources = { ...cqlAdvRecorded(), [CQL_REPO_SOURCE]: [...recordedAdvisories(CQL_REPO_SOURCE), gone] };
  const r = await runAdv(makeFixtureRepo(t), cqlRoutes([V4_39_7(YOUNG_10), V4_39_3()]), sources);
  assert.equal(r.res.exitCode, 0, r.detail);
  assert.equal(prTag(r.pr('codeql')), 'v4.39.7', r.detail);
});
