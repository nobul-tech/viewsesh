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
