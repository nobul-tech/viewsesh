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
// (git/ref/tags/<tag>, whose annotated tag object git/tags/<sha> peels to the commit, as upstream serves its tags; S23),
// src/defaults.json on raw.githubusercontent.com at that commit, the bundle Release (releases/tags/codeql-bundle-v<X.Y.Z>) and the
// repository advisories (security-advisories). They hold no tags list (tags?per_page=100): REQ-BLD-273 reads each tag's ref.
type Route = { status?: number; body: unknown; headers?: Record<string, string> };
type RouteSpec = Route | ((attempt: number) => Route);
const CQL_API = 'https://api.github.com/repos/github/codeql-action';
const CQL_REL = `${CQL_API}/releases/tags/`;
const CQL_ADV = `${CQL_API}/security-advisories`;
const CQL_LIST = `${CQL_API}/releases?per_page=100`;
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
const CQL_TAGS = ['v5.0.0', 'v4.39.10', 'v4.39.9', 'v4.39.7', 'v4.39.5', 'v4.39.4', 'v4.39.3', 'v4.39.2'];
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
type CqlRunOpts = { secrets?: boolean; fetchWrap?: (f: typeof globalThis.fetch) => typeof globalThis.fetch };
/** Runs pin-bump (App secrets set unless `secrets` is false), recording requests and the pull requests it opens. */
async function runCql(root: string, routes: Record<string, RouteSpec>, opts: CqlRunOpts = {}) {
  const { fetch: rec, calls } = recordingFetch(routes);
  const opened: PinBumpPrOp[] = [];
  const env = opts.secrets === false ? {} : { VIEWSESH_APP_ID: '123', VIEWSESH_APP_PRIVATE_KEY: 'KEY' };
  const res = await runPinBump(
    { root, repo: 'nobul-tech/viewsesh', env },
    {
      fetch: opts.fetchWrap ? opts.fetchWrap(rec) : rec,
      now: () => NOW,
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
/** Job-summary lines naming every one of `names`; an array entry is satisfied by any one of its strings. */
const summaryLines = (md: string, ...names: Array<string | string[]>): string[] =>
  md.split('\n').filter((l) => names.every((n) => (Array.isArray(n) ? n.some((x) => l.includes(x)) : l.includes(n))));
/** True when a job-summary line names `version` and lists it as `waiting` (REQ-BLD-271). */
const listsWaiting = (md: string, version: string): boolean => summaryLines(md, version).some((l) => /\bwaiting\b/i.test(l));
/** Requests naming a release's commit SHA or ending in its tag. */
const requestsFor = (calls: string[], r: CqlRelease): string[] => calls.filter((u) => u.includes(r.sha) || u.endsWith(`/${r.tag}`));
/** The JSON-escaped text of `raw`, without the surrounding quotes. */
const esc = (raw: string): string => JSON.stringify(raw).slice(1, -1);
/** End of a 200-character raw value; cut to 80 characters, a printed value holds none of it. */
const RAW_TAIL = 'RAW-TAIL-MARKER';
/** A 200-character raw value that starts with `prefix` and holds a newline and Markdown link syntax. */
const rawValue200 = (prefix: string): string => {
  const head = `${prefix}\n[link](https://example.invalid/injected)`;
  return `${head}${'y'.repeat(200 - head.length - RAW_TAIL.length)}${RAW_TAIL}`;
};
/** A route that throws the error fetch throws when the network fails. */
const networkError = (): Route => {
  throw new TypeError('fetch failed');
};
// A repository advisory in the shape GET /repos/github/codeql-action/security-advisories returns (ghsa_id, summary, description, state,
// withdrawn_at and vulnerabilities[] whose entries carry package {ecosystem, name}, vulnerable_version_range, free-text patched_versions
// and a null first_patched_version; S23). Upstream serves an advisory with two github/codeql-action entries, one per major line. The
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
/** Rewrites `.github/tool-pins.json` `actions.codeql` in the fixture repository at `root` through `edit`. */
function editCodeqlPin(root: string, edit: (q: Record<string, string>) => void): void {
  const file = path.join(root, '.github', 'tool-pins.json');
  const pins = JSON.parse(fs.readFileSync(file, 'utf8')) as CodeqlPins;
  edit(pins.actions.codeql);
  fs.writeFileSync(file, `${JSON.stringify(pins, null, 2)}\n`, 'utf8');
}

test('REQ-BLD-270 pin-bump reads prefixed codeql-bundle-v2.27.7 and bare 2.27.7 alike for v4.39.7, requesting only releases/tags/codeql-bundle-v2.27.7, using the bundle date in max(action, bundle) and writing bare 2.27.7', async (t) => {
  const root = makeFixtureRepo(t);
  for (const bundleVersion of ['codeql-bundle-v2.27.7', '2.27.7']) {
    const routes = cqlRoutes([V4_39_7({ defaults: cqlDefaults('2.27.7', '2.27.6', bundleVersion), bundlePublished: '2027-01-05T10:00:00Z' })]);
    const r = await runCql(root, routes);
    assert.ok(r.cql, `${bundleVersion}: no codeql pull request\n${r.detail}`);
    assert.deepEqual(
      codeqlPin(r.cql.files),
      { sha: CQL_V4397_SHA, tag: 'v4.39.7', version: '4.39.7', bundleVersion: '2.27.7' },
      `${bundleVersion}\n${r.detail}`,
    );
    // max(action 2027-01-01, bundle 2027-01-05T10:00:00Z) is the bundle Release date for both spellings.
    assert.equal(r.cql.publishedAt, '2027-01-05T10:00:00.000Z', `${bundleVersion}\n${r.detail}`);
    assert.deepEqual(bundleRequests(r.calls), [`${CQL_REL}codeql-bundle-v2.27.7`], `${bundleVersion}\n${r.detail}`);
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

test('REQ-BLD-270 REQ-BLD-271 pin-bump writes one job-summary line naming the Action tag, the requested URL or bundle tag and the HTTP status or parse error, and exits 1 for an unresolvable newer CodeQL candidate, with one request per HTTP 404 and four with no fifth per retried failure, while gh and the older resolvable v4.39.5 still get pull requests', async (t) => {
  const root = makeFixtureRepo(t);
  const { bundleVersion: _omit, ...noBundle } = cqlDefaults('2.27.7', '2.27.6');
  const bad = (bundleVersion: string): CqlRelease => V4_39_7({ defaults: cqlDefaults('2.27.7', '2.27.6', bundleVersion) });
  const [ref, tagObj] = [tagRefUrl('v4.39.7'), tagObjUrl('v4.39.7')];
  const [defaults, bundle] = [defaultsUrl(CQL_V4397_SHA), `${CQL_REL}codeql-bundle-v2.27.7`];
  // [label, broken v4.39.7, extra routes, names the summary line holds (an array: any one of), [URL, requests expected] or undefined]
  const cases: Array<[string, CqlRelease, Record<string, RouteSpec>, Array<string | string[]>, [string, number] | undefined]> = [
    ['git/ref/tags HTTP 404', V4_39_7(), { [ref]: httpStatus(404) }, [ref, '404'], [ref, 1]],
    // The annotated tag object peels to a 12-character SHA, which fails ^[0-9a-f]{40}$.
    ['peeled 12-character commit SHA', V4_39_7(), { [tagObj]: tagObject(V4_39_7(), CQL_V4397_SHA.slice(0, 12)) }, [[ref, tagObj]], [tagObj, 1]],
    ['defaults.json HTTP 404', V4_39_7(), { [defaults]: httpStatus(404) }, [defaults, '404'], [defaults, 1]],
    ['defaults.json HTTP 500 on all four attempts', V4_39_7(), { [defaults]: httpStatus(500) }, [defaults, '500'], [defaults, 4]],
    ['defaults.json HTTP 403 on all four attempts', V4_39_7(), { [defaults]: httpStatus(403) }, [defaults, '403'], [defaults, 4]],
    ['defaults.json HTTP 429 on all four attempts', V4_39_7(), { [defaults]: httpStatus(429) }, [defaults, '429'], [defaults, 4]],
    ['defaults.json network error on all four attempts', V4_39_7(), { [defaults]: networkError }, [defaults], [defaults, 4]],
    ['missing bundleVersion', V4_39_7({ defaults: noBundle }), {}, [defaults, 'bundleVersion'], undefined],
    ['two-part version', bad('codeql-bundle-v2.27'), {}, [defaults, 'codeql-bundle-v2.27'], undefined],
    ['non-numeric version', bad('codeql-bundle-vX'), {}, [defaults, 'codeql-bundle-vX'], undefined],
    ['pre-release suffix', bad('codeql-bundle-v2.27.7-rc1'), {}, [defaults, 'codeql-bundle-v2.27.7-rc1'], undefined],
    ['trailing space', bad('2.27.7 '), {}, [defaults, esc('2.27.7 ')], undefined],
    ['leading space', bad(' 2.27.7'), {}, [defaults, esc(' 2.27.7')], undefined],
    ['leading zero', bad('codeql-bundle-v2.027.7'), {}, [defaults, 'codeql-bundle-v2.027.7'], undefined],
    ['path segments', bad('codeql-bundle-v2.27.7/../..'), {}, [defaults, 'codeql-bundle-v2.27.7/../..'], undefined],
    ['doubled prefix', bad('codeql-bundle-vcodeql-bundle-v2.27.7'), {}, [defaults, 'codeql-bundle-vcodeql-bundle-v2.27.7'], undefined],
    ['bundle Release HTTP 404', V4_39_7(), { [bundle]: httpStatus(404) }, ['codeql-bundle-v2.27.7', '404'], [bundle, 1]],
    ['bundle Release HTTP 500 on all four attempts', V4_39_7(), { [bundle]: httpStatus(500) }, ['codeql-bundle-v2.27.7', '500'], [bundle, 4]],
    ['bundle Release HTTP 429 on all four attempts', V4_39_7(), { [bundle]: httpStatus(429) }, ['codeql-bundle-v2.27.7', '429'], [bundle, 4]],
  ];
  for (const [label, broken, extra, names, expected] of cases) {
    const r = await runCql(root, cqlRoutes([broken, V4_39_5()], extra));
    assert.equal(r.res.exitCode, 1, `${label}\n${r.detail}`);
    assert.equal(summaryLines(r.res.summaryMarkdown, 'v4.39.7', ...names).length, 1, `${label}\n${r.detail}`);
    if (expected) assert.equal(requestsTo(r.calls, expected[0]), expected[1], `${label}: requests to ${expected[0]}\n${r.detail}`);
    // A missing or malformed value, or a failed tag or defaults.json lookup, leaves v4.39.7 with no bundle Release request.
    if (!label.startsWith('bundle Release'))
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

test('REQ-BLD-271 pin-bump writes one job-summary line naming the Releases list endpoint and HTTP 500 after four attempts and exits 1, while gh still gets its pull request', async (t) => {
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

test('REQ-BLD-271 pin-bump leaves a Releases page whose Link next URL is outside https://api.github.com/ unrequested, writes one job-summary line naming that URL and exits 1, still evaluating the first page', async (t) => {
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
  // The first page's candidate v4.39.5 is still evaluated: its tag ref is read.
  assert.ok(requestsTo(r.calls, tagRefUrl('v4.39.5')) >= 1, r.detail);
  assert.ok(
    r.opened.some((op) => op.change.pin === 'gh'),
    r.detail,
  );
});

test('REQ-BLD-271 pin-bump prints a rejected 200-character bundleVersion holding a newline and Markdown link syntax JSON-escaped on one job-summary line cut to 80 characters, and in no pull-request title or body', async (t) => {
  const root = makeFixtureRepo(t);
  const raw = rawValue200('codeql-bundle-v2.27.7');
  assert.equal(raw.length, 200);
  const r = await runCql(root, cqlRoutes([V4_39_7({ defaults: cqlDefaults('2.27.7', '2.27.6', raw) }), V4_39_5()]));
  assert.equal(r.res.exitCode, 1, r.detail);
  // The first 40 escaped characters fall inside the 80-character cut whether the value is cut before or after escaping.
  const head = esc(raw).slice(0, 40);
  assert.equal(summaryLines(r.res.summaryMarkdown, 'v4.39.7', head).length, 1, r.detail);
  assert.equal(r.res.summaryMarkdown.includes(RAW_TAIL), false, r.detail);
  assert.ok(r.opened.length > 0, r.detail);
  for (const op of r.opened)
    for (const text of [op.change.title, op.body]) {
      assert.equal(text.includes('[link](https://example.invalid/injected)'), false, `${op.change.pin}\n${text}`);
      assert.equal(text.includes(RAW_TAIL), false, `${op.change.pin}\n${text}`);
      assert.equal(text.includes(head), false, `${op.change.pin}\n${text}`);
    }
  assert.ok(r.cql, r.detail);
  assert.equal(codeqlPin(r.cql.files).tag, 'v4.39.5', r.detail);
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

test('REQ-BLD-273 pin-bump moves both codeql.yml references and actions.codeql sha, tag, version and bare bundleVersion to the 40-day-old v4.39.4 (bundle Release 45 days old) in one pull request, lists the 10-day-old v4.39.5 as waiting, proposes nothing from v5 and edits zero .md files', async (t) => {
  const root = makeFixtureRepo(t);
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

test('REQ-BLD-273 pin-bump fast-tracks a 10-day-old v4.39.5 under a published advisory whose two github/codeql-action entries carry patched_versions 4.39.5 and 3.39.5, naming the GHSA identifier and none of the advisory text in the pull request', async (t) => {
  const root = makeFixtureRepo(t);
  const adv = cqlAdvisory('GHSA-2345-6789-cfgh', TWO_ENTRIES());
  const r = await runCql(root, cqlRoutes([V4_39_5(YOUNG_10), V4_39_4(), V4_39_3()], { [CQL_ADV]: { body: [adv] } }));
  assert.equal(r.res.exitCode, 0, r.detail);
  assert.ok(r.cql, r.detail);
  assert.deepEqual(codeqlPin(r.cql.files), { sha: CQL_V4395_SHA, tag: 'v4.39.5', version: '4.39.5', bundleVersion: '2.27.5' }, r.detail);
  const ops = r.opened.filter((op) => op.change.pin === 'codeql');
  assert.equal(ops.length, 1, r.detail);
  assert.ok(ops[0].body.includes('GHSA-2345-6789-cfgh'), ops[0].body);
  for (const text of [ops[0].change.title, ops[0].body, r.res.summaryMarkdown]) {
    assert.equal(text.includes(ADV_SUMMARY), false, text);
    assert.equal(text.includes(ADV_DESCRIPTION), false, text);
    assert.equal(text.includes('example.invalid/advisory'), false, text);
  }
});

test('REQ-BLD-273 pin-bump leaves a 10-day-old v4.39.5 waiting, moves to v4.39.4 and exits 0 when the advisory is withdrawn, a draft, patched at the pinned 4.39.3, patched at 4.39.6, in range only for another package, patched as >= 4.39.5, or patched only in first_patched_version', async (t) => {
  const root = makeFixtureRepo(t);
  const cases: Array<[string, Record<string, unknown>]> = [
    ['withdrawn_at set', cqlAdvisory('GHSA-2345-6789-cfgh', TWO_ENTRIES(), { withdrawn_at: '2027-02-07T00:00:00Z' })],
    ['state draft', cqlAdvisory('GHSA-2345-6789-cfgh', TWO_ENTRIES(), { state: 'draft' })],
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

test('REQ-BLD-273 pin-bump keeps a 10-day-old v4.39.5 waiting, moves to v4.39.4 and exits 1 after writing a summary line naming the advisories endpoint and HTTP 500 when the advisories read fails on all four attempts', async (t) => {
  const root = makeFixtureRepo(t);
  const r = await runCql(root, cqlRoutes([V4_39_5(YOUNG_10), V4_39_4(), V4_39_3()], { [CQL_ADV]: httpStatus(500) }));
  assert.equal(r.res.exitCode, 1, r.detail);
  assert.equal(listsWaiting(r.res.summaryMarkdown, '4.39.5'), true, r.detail);
  assert.equal(summaryLines(r.res.summaryMarkdown, CQL_ADV, '500').length, 1, r.detail);
  // Read at most once per run: four attempts, no fifth.
  assert.equal(requestsTo(r.calls, CQL_ADV), 4, r.detail);
  assert.ok(r.cql, r.detail);
  assert.equal(codeqlPin(r.cql.files).tag, 'v4.39.4', r.detail);
});

test('REQ-BLD-273 pin-bump chooses v4.39.10 over v4.39.9 by version order when both are 40 days old', async (t) => {
  const root = makeFixtureRepo(t);
  const r = await runCql(root, cqlRoutes([V4_39_9(), V4_39_10(), V4_39_3()]));
  assert.equal(r.res.exitCode, 0, r.detail);
  assert.ok(r.cql, r.detail);
  assert.deepEqual(codeqlPin(r.cql.files), { sha: CQL_V43910_SHA, tag: 'v4.39.10', version: '4.39.10', bundleVersion: '2.27.10' }, r.detail);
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

/** A fake of the GitHub REST endpoints the default pull-request writer calls for nobul-tech/viewsesh; other URLs go to `inner`. */
function fakeGitHub(inner: typeof globalThis.fetch, state: { branches: Set<string>; prs: Map<string, number>; created: string[]; updated: number[] }) {
  const api = 'https://api.github.com/repos/nobul-tech/viewsesh/';
  return (async (input: string | URL | Request, init?: RequestInit) => {
    const url = typeof input === 'string' ? input : input instanceof URL ? input.toString() : input.url;
    if (!url.startsWith(api)) return inner(input, init);
    const [ep, method] = [url.slice(api.length), init?.method ?? 'GET'];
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
      const head = (new URL(url).searchParams.get('head') ?? '').split(':')[1] ?? '';
      const n = state.prs.get(head);
      return json(n === undefined ? [] : [{ number: n }]);
    }
    if (ep === 'pulls' && method === 'POST') {
      const n = state.prs.size + 1;
      state.prs.set(body.head, n);
      state.created.push(body.head);
      return json({ html_url: `https://github.com/nobul-tech/viewsesh/pull/${n}` }, 201);
    }
    if (/^pulls\/\d+$/.test(ep) && method === 'PATCH') {
      state.updated.push(Number(ep.slice(6)));
      return json({ html_url: `https://github.com/nobul-tech/viewsesh/${ep}` });
    }
    return json({ message: `unexpected ${method} ${ep}` }, 500);
  }) as typeof globalThis.fetch;
}

test('REQ-BLD-273 pin-bump updates the open CodeQL pull request on a rerun and opens no second one', async (t) => {
  const root = makeFixtureRepo(t);
  const state = { branches: new Set<string>(), prs: new Map<string, number>(), created: [] as string[], updated: [] as number[] };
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

test('REQ-BLD-273 pin-bump rewrites CodeQL references in a .yaml workflow, three composite actions (one nested), a top-level reference, a double-quoted uses value and one without a version comment, leaving a # pinned comment, a header prose comment and a run: line as written', async (t) => {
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
  const composite = (dirRel: string, file: string): string => {
    const dir = path.join(root, '.github', 'actions', ...dirRel.split('/'));
    fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(
      path.join(dir, file),
      `name: ${dirRel}\ndescription: Synthetic composite action\nruns:\n  using: composite\n  steps:\n    - uses: github/codeql-action/init@${CQL_OLD_SHA} # v4.39.3\n`,
      'utf8',
    );
    return `.github/actions/${dirRel}/${file}`;
  };
  const composites = [composite('codeql-setup', 'action.yml'), composite('codeql-upload', 'action.yaml'), composite('codeql/nested-setup', 'action.yml')];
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

test('REQ-BLD-273 pin-bump opens no CodeQL pull request and exits 1 naming file and line when a third reference is pinned to the tag @v4 or to a 12-character SHA, while gh still gets its pull request, and the @v4 case with App secrets unset also exits 1 printing the pending list', async (t) => {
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

  const unset = await runCql(withThirdRef('v4'), cqlRoutes([V4_39_5(), V4_39_3()]), { secrets: false });
  assert.equal(unset.res.exitCode, 1, unset.detail);
  assert.equal(unset.res.inactive, true, unset.detail);
  assert.ok(namesLine10(unset.res.summaryMarkdown), unset.detail);
  // The pending list still prints, with the eligible gh move.
  assert.match(unset.res.summaryMarkdown, /VIEWSESH_APP_ID/, unset.detail);
  assert.ok(summaryLines(unset.res.summaryMarkdown, 'gh', '2.107.0').length >= 1, unset.detail);
});

test('REQ-BLD-273 pin-bump evaluates no CodeQL candidate, names the key and its value in the job summary and exits 1 when the current pin has no tag, a tag without v, a version that disagrees or a sha other than the commit v4.39.3 peels to, while gh still gets its pull request', async (t) => {
  const otherSha = sha40('not-the-v4.39.3-commit');
  const cases: Array<[string, (q: Record<string, string>) => void, RegExp, string | undefined]> = [
    ['tag absent', (q) => void delete q.tag, /codeql\.tag\b/, undefined],
    ['tag 4.39.3', (q) => Object.assign(q, { tag: '4.39.3' }), /codeql\.tag\b/, '4.39.3'],
    ['version 4.39.2 beside tag v4.39.3', (q) => Object.assign(q, { version: '4.39.2' }), /codeql\.version\b/, '4.39.2'],
    ['sha other than the tag commit', (q) => Object.assign(q, { sha: otherSha }), /codeql\.sha\b/, otherSha],
  ];
  for (const [label, edit, key, value] of cases) {
    const root = makeFixtureRepo(t);
    editCodeqlPin(root, edit);
    const r = await runCql(root, cqlRoutes([V4_39_5(), V4_39_3()]));
    assert.equal(r.res.exitCode, 1, `${label}\n${r.detail}`);
    assert.equal(r.cql, undefined, `${label}\n${r.detail}`);
    assert.equal(
      r.opened.some((op) => op.change.pin === 'codeql'),
      false,
      `${label}\n${r.detail}`,
    );
    // No candidate is evaluated: neither v4.39.5's tag ref nor its src/defaults.json is read.
    assert.equal(requestsTo(r.calls, tagRefUrl('v4.39.5')), 0, `${label}\n${r.detail}`);
    assert.equal(requestsTo(r.calls, defaultsUrl(CQL_V4395_SHA)), 0, `${label}\n${r.detail}`);
    assert.ok(
      r.res.summaryMarkdown.split('\n').some((l) => key.test(l) && (value === undefined || l.includes(value))),
      `${label}\n${r.detail}`,
    );
    assert.ok(
      r.opened.some((op) => op.change.pin === 'gh'),
      `${label}\n${r.detail}`,
    );
  }
});
