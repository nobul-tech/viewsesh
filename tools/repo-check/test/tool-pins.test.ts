// Tests for single-source toolchain pins check (RFC-0008 REQ-BLD-132, REQ-BLD-276, D717a-013, D40ff-008, D65ce-018).

import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { test } from 'node:test';
import { checkToolPins, runCli } from '../src/tool-pins.ts';

const REPO_ROOT = path.resolve(import.meta.dirname, '..', '..', '..');
const PLATFORMS = ['darwin-arm64', 'linux-arm64', 'linux-x64', 'win32-arm64', 'win32-x64'] as const;
const [HEX64, SHA_ZIZ, SHA_CQL, SHA_CO] = [
  'a'.repeat(64),
  '45d7276c9ca790aabd705e31ca99c6185c3e76dd',
  '33d7b85da1a04171e211befe2c739303b9a4c066',
  '3d3c42e5aac5ba805825da76410c181273ba90b1',
];
const REC = (n: string): string => `docs/engineering/tool-evaluations/${n}.md`;

type JsonObj = Record<string, unknown>;

function makePlats(repo: string, ver: string, bin: string, nested = false): Record<string, JsonObj> {
  const out: Record<string, JsonObj> = {};
  for (const p of PLATFORMS) {
    const win = p.startsWith('win32-');
    const tpl = nested && !win ? `${bin}_{version}_${p}/bin/${bin}` : win ? `${bin}.exe` : bin;
    out[p] = {
      path: tpl.replaceAll('{version}', ver),
      pathTemplate: tpl,
      sha256: HEX64,
      url: `https://github.com/${repo}/releases/download/v${ver}/${bin}_${ver}_${p}.${win ? 'zip' : 'tar.gz'}`,
    };
  }
  return out;
}

function makeNodeArcs(rel: string): Record<string, JsonObj> {
  const end: Record<string, string> = {
    'darwin-arm64': 'darwin-arm64.tar.xz',
    'linux-arm64': 'linux-arm64.tar.xz',
    'linux-x64': 'linux-x64.tar.xz',
    'win32-arm64': 'win-arm64.zip',
    'win32-x64': 'win-x64.zip',
  };
  return Object.fromEntries(PLATFORMS.map((p) => [p, { file: `node-v${rel}-${end[p]}`, sha256: HEX64 }]));
}

function validPins(): JsonObj {
  return {
    schemaVersion: 1,
    node: {
      current: '26.15.0',
      floor: '24.24.0',
      approvedLines: [26, 24],
      record: REC('node'),
      releases: {
        '24.24.0': { archives: makeNodeArcs('24.24.0'), record: REC('node'), sqlite: '3.54.1' },
        '26.15.0': { archives: makeNodeArcs('26.15.0'), record: REC('node'), sqlite: '3.54.1' },
      },
    },
    python: { version: '3.15.3', approvedLine: '3.15', record: REC('python') },
    npm: { version: '12.2.2', approvedLine: 12, record: REC('npm-sbom') },
    actions: {
      zizmor: { repo: 'zizmorcore/zizmor-action', sha: SHA_ZIZ, tag: 'v0.8.1', version: '1.32.0', record: REC('zizmor') },
      codeql: { repo: 'github/codeql-action', sha: SHA_CQL, tag: 'v4.39.3', version: '4.39.3', bundleVersion: '2.27.4', record: REC('codeql-action') },
    },
    tools: {
      actionlint: { repo: 'rhysd/actionlint', version: '1.7.12', record: REC('actionlint'), platforms: makePlats('rhysd/actionlint', '1.7.12', 'actionlint') },
      gh: { repo: 'cli/cli', version: '2.106.0', record: REC('gh'), platforms: makePlats('cli/cli', '2.106.0', 'gh', true) },
      gitleaks: { repo: 'gitleaks/gitleaks', version: '8.30.1', record: REC('gitleaks'), platforms: makePlats('gitleaks/gitleaks', '8.30.1', 'gitleaks') },
    },
    approvedPackages: {
      'actions/checkout': REC('github-actions'),
      'github/codeql-action': REC('codeql-action'),
      typescript: REC('typescript'),
      'zizmorcore/zizmor-action': REC('zizmor'),
    },
  };
}

function makeFixture(t: test.TestContext, mut?: (pins: JsonObj, files: Record<string, string>) => void): string {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'viewsesh-tool-pins-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true, maxRetries: 5 }));
  const pins = validPins();
  const recNames = ['node', 'python', 'npm-sbom', 'zizmor', 'codeql-action', 'actionlint', 'gh', 'gitleaks', 'github-actions', 'typescript'];
  const files: Record<string, string> = {
    '.node-version': '26.15.0\n',
    '.python-version': '3.15.3\n',
    'package.json': JSON.stringify({ name: '@viewsesh/repo', packageManager: 'npm@12.2.2', devDependencies: { typescript: '7.0.2' } }),
    '.github/workflows/ci.yml': `name: ci\non: push\npermissions: {}\njobs:\n  lint:\n    runs-on: ubuntu-24.04\n    steps:\n      - uses: actions/checkout@${SHA_CO}\n      - uses: zizmorcore/zizmor-action@${SHA_ZIZ}\n        with:\n          version: 1.32.0\n`,
    '.github/workflows/codeql.yml': `name: codeql\non: push\npermissions: {}\njobs:\n  codeql:\n    runs-on: ubuntu-24.04\n    steps:\n      - uses: github/codeql-action/init@${SHA_CQL}\n`,
    ...Object.fromEntries(recNames.map((n) => [REC(n), '# Record\n\n## Platforms\n\nmacOS, Windows, and Linux.\n'])),
  };
  // REQ-BLD-276 looks each version a version-scoped entry lists up in package-lock.json, so every fixture holds one.
  files['package-lock.json'] = lockText({});
  mut?.(pins, files);
  files['.github/tool-pins.json'] = JSON.stringify(pins, null, 2);
  for (const [rel, body] of Object.entries(files)) {
    const abs = path.join(dir, ...rel.split('/'));
    fs.mkdirSync(path.dirname(abs), { recursive: true });
    fs.writeFileSync(abs, body, 'utf8');
  }
  return dir;
}

test('REQ-BLD-132 repository live tool-pins.json matches workflows, version files, 5-platform tools, and approvedPackages', () => {
  const res = checkToolPins(REPO_ROOT);
  assert.deepEqual(res.findings, []);
  assert.ok(res.checked.includes('.github/tool-pins.json'));
});

test('REQ-BLD-132 valid synthetic repo passes without requiring live SHA-256 prose in markdown records', (t) => {
  assert.deepEqual(checkToolPins(makeFixture(t)).findings, []);
});

test('REQ-BLD-132 detects drift between version files and tool-pins.json naming key, file, and remedy', (t) => {
  const dir = makeFixture(t, (_pins, files) => {
    files['.node-version'] = '26.14.0\n';
    files['.python-version'] = '3.15.2\n';
    files['package.json'] = JSON.stringify({ name: '@viewsesh/repo', packageManager: 'npm@12.1.0', devDependencies: { typescript: '7.0.2' } });
  });
  const { findings } = checkToolPins(dir);
  assert.ok(findings.some((f) => f.req === 'REQ-BLD-132' && f.path === '.node-version' && /node\.current/i.test(f.message) && /reconcile/i.test(f.message)));
  assert.ok(
    findings.some((f) => f.req === 'REQ-BLD-132' && f.path === '.python-version' && /python\.version/i.test(f.message) && /reconcile/i.test(f.message)),
  );
  assert.ok(findings.some((f) => f.req === 'REQ-BLD-132' && f.path === 'package.json' && /npm\.version/i.test(f.message) && /reconcile/i.test(f.message)));
});

test('REQ-BLD-132 rejects missing tool platform, missing pathTemplate, or pathTemplate mismatch', (t) => {
  const dir = makeFixture(t, (pins) => {
    const tools = pins.tools as Record<string, { platforms: Record<string, JsonObj> }>;
    delete tools.actionlint.platforms['win32-arm64'];
    delete tools.gitleaks.platforms['linux-arm64'].pathTemplate;
    tools.gh.platforms['linux-x64'].pathTemplate = 'gh_{version}_wrong/bin/gh';
  });
  const { findings } = checkToolPins(dir);
  assert.ok(findings.some((f) => f.req === 'REQ-BLD-132' && f.message.includes('actionlint') && f.message.includes('win32-arm64')));
  assert.ok(findings.some((f) => f.req === 'REQ-BLD-132' && f.message.includes('gitleaks') && f.message.includes('pathTemplate')));
  assert.ok(findings.some((f) => f.req === 'REQ-BLD-132' && f.message.includes('gh') && f.message.includes('pathTemplate')));
});

test('REQ-BLD-132 rejects workflow zizmor SHA or version mismatch and codeql SHA or bundleVersion drift', (t) => {
  const dir = makeFixture(t, (pins, files) => {
    files['.github/workflows/ci.yml'] = files['.github/workflows/ci.yml'].replace(SHA_ZIZ, '1'.repeat(40)).replace('1.32.0', '1.31.0');
    files['.github/workflows/codeql.yml'] = files['.github/workflows/codeql.yml'].replace(SHA_CQL, '2'.repeat(40));
    delete (pins.actions as Record<string, JsonObj>).codeql.bundleVersion;
  });
  const { findings } = checkToolPins(dir);
  assert.ok(findings.some((f) => f.req === 'REQ-BLD-132' && f.path === '.github/workflows/ci.yml' && f.message.includes('actions.zizmor.sha')));
  assert.ok(findings.some((f) => f.req === 'REQ-BLD-132' && f.path === '.github/workflows/ci.yml' && f.message.includes('actions.zizmor.version')));
  assert.ok(findings.some((f) => f.req === 'REQ-BLD-132' && f.path === '.github/workflows/codeql.yml' && f.message.includes('actions.codeql.sha')));
  assert.ok(findings.some((f) => f.req === 'REQ-BLD-132' && f.message.includes('actions.codeql.bundleVersion')));
});

test('REQ-BLD-132 rejects direct dependency or workflow Action absent from approvedPackages or pointing to missing record', (t) => {
  const dir = makeFixture(t, (pins) => {
    const approved = pins.approvedPackages as Record<string, string>;
    delete approved.typescript;
    approved['actions/checkout'] = REC('does-not-exist');
  });
  const { findings } = checkToolPins(dir);
  assert.ok(findings.some((f) => f.req === 'REQ-BLD-132' && f.message.includes('typescript') && f.message.includes('approvedPackages')));
  assert.ok(findings.some((f) => f.req === 'REQ-BLD-132' && f.message.includes('does-not-exist.md')));
});

test('REQ-BLD-132 CLI exits zero on valid repo and non-zero with mismatched key, file, and remedy on drift', (t) => {
  const [out, err, badErr]: [string[], string[], string[]] = [[], [], []];
  assert.equal(runCli(['--root', makeFixture(t)], { stdout: (s) => out.push(s), stderr: (s) => err.push(s) }), 0);
  assert.match(out.join(''), /tool-pins: OK/);
  assert.equal(err.join(''), '');
  const bad = makeFixture(t, (_p, f) => {
    f['.node-version'] = '26.99.0\n';
  });
  assert.equal(runCli(['--root', bad], { stderr: (s) => badErr.push(s) }), 1);
  assert.match(badErr.join(''), /REQ-BLD-132/);
  assert.match(badErr.join(''), /\.node-version/);
  assert.match(badErr.join(''), /reconcile/i);
});

test('REQ-BLD-132 rejects Node archive/sqlite drift, missing version files, record traversal, and broken YAML', (t) => {
  const dir = makeFixture(t, (pins, files) => {
    const rels = (pins.node as { releases: Record<string, { sqlite: string; archives: Record<string, JsonObj> }> }).releases;
    rels['26.15.0'].sqlite = 'bad';
    delete rels['24.24.0'].archives['win32-arm64'];
    (pins.approvedPackages as Record<string, string>).typescript = '../README.md';
    files['.github/workflows/broken.yml'] = 'name: broken\njobs:\n  a: b: c\n';
    delete files['.python-version'];
    files['package.json'] = JSON.stringify({ name: '@viewsesh/repo', devDependencies: { typescript: '7.0.2' } });
  });
  const { findings } = checkToolPins(dir);
  assert.ok(findings.some((f) => f.message.includes('node.releases.26.15.0.sqlite')));
  assert.ok(findings.some((f) => f.message.includes('node.releases.24.24.0.archives.win32-arm64')));
  assert.ok(findings.some((f) => f.message.includes('../README.md')));
  assert.ok(findings.some((f) => f.path === '.github/workflows/broken.yml' && f.message.includes('YAML')));
  assert.ok(findings.some((f) => f.path === '.python-version'));
  assert.ok(findings.some((f) => f.path === 'package.json' && f.message.includes('packageManager')));
});

// REQ-BLD-276 (D65ce-018), which superseded REQ-BLD-191: approvedPackages values are a record path or exactly
// { record, versions, reason }.
const scopedValue = (over: JsonObj = {}): JsonObj => ({ record: REC('typescript'), versions: ['7.0.2'], reason: 'D65ce-018', ...over });

// check-refs-allow: REQ-BLD-191 — this fixture has no docs/decisions.md, so REQ-BLD-276 would reject it; retitle when check:pins adds that lookup (#292)
test('REQ-BLD-191: accepts a record-path value and a version-scoped object value in approvedPackages', (t) => {
  const dir = makeFixture(t, (pins) => {
    (pins.approvedPackages as JsonObj).typescript = scopedValue();
  });
  assert.deepEqual(checkToolPins(dir).findings, []);
  const [out, err]: [string[], string[]] = [[], []];
  assert.equal(runCli(['--root', dir], { stdout: (s) => out.push(s), stderr: (s) => err.push(s) }), 0, err.join(''));
  assert.match(out.join(''), /tool-pins: OK/);
});

test('REQ-BLD-276: rejects approvedPackages objects of another shape, naming the key and the field', (t) => {
  const dir = makeFixture(t, (pins) => {
    const { record: _omit, ...noRecord } = scopedValue();
    const { versions: _omitVersions, ...noVersions } = scopedValue();
    Object.assign(pins.approvedPackages as JsonObj, {
      'no-record': noRecord,
      'unsafe-record': scopedValue({ record: '../README.md' }),
      'no-versions': noVersions,
      'empty-versions': scopedValue({ versions: [] }),
      'range-versions': scopedValue({ versions: ['7.0.2', '^7.0.3'] }),
      'partial-versions': scopedValue({ versions: ['7.0'] }),
      'string-versions': scopedValue({ versions: '7.0.2' }),
      'free-text-reason': scopedValue({ reason: 'approved by the commander' }),
      'short-reason': scopedValue({ reason: 'D65ce-18' }),
      'extra-field': scopedValue({ note: 'Electron Forge tree' }),
    });
  });
  const messages = checkToolPins(dir).findings.map((f) => f.message);
  for (const want of [
    'approvedPackages.no-record.record',
    'approvedPackages.unsafe-record.record',
    'approvedPackages.no-versions.versions',
    'approvedPackages.empty-versions.versions',
    'approvedPackages.range-versions.versions',
    'approvedPackages.partial-versions.versions',
    'approvedPackages.string-versions.versions',
    'approvedPackages.free-text-reason.reason',
    'approvedPackages.short-reason.reason',
    'approvedPackages.extra-field.note',
  ]) {
    assert.ok(
      messages.some((msg) => msg.includes(want)),
      `expected a finding naming ${want}; got:\n${messages.join('\n')}`,
    );
  }
});

test('REQ-BLD-276 rejects a non-string item in approvedPackages versions, naming the key path and the item', (t) => {
  const dir = makeFixture(t, (pins) => {
    (pins.approvedPackages as JsonObj).typescript = scopedValue({ versions: ['7.0.2', 7] });
  });
  const messages = checkToolPins(dir).findings.map((f) => f.message);
  const forKey = messages.filter((msg) => msg.includes('approvedPackages.typescript.versions'));
  // Exactly one finding for the list: the number 7 (named as a lone 7, not the 7 of 7.0.2), while the valid 7.0.2 passes.
  assert.equal(forKey.length, 1, `expected one finding naming approvedPackages.typescript.versions; got:\n${messages.join('\n')}`);
  assert.match(forKey[0], /(?<![\w.])7(?![\w.])/);
  assert.doesNotMatch(forKey[0], /7\.0\.2/);
});

test('REQ-BLD-276: check:pins CLI exits non-zero naming the key and the field of a malformed approvedPackages object', (t) => {
  const dir = makeFixture(t, (pins) => {
    (pins.approvedPackages as JsonObj).typescript = scopedValue({ note: 'Electron Forge tree' });
  });
  const err: string[] = [];
  assert.notEqual(runCli(['--root', dir], { stdout: () => {}, stderr: (s) => err.push(s) }), 0);
  assert.match(err.join(''), /approvedPackages\.typescript\.note/);
});

// REQ-BLD-276 (TC-0008-116, D2f16-014): each listed version is present in package-lock.json or stale, that is, absent from it while
// it holds a higher version of that package in the same major line. A stale version adds no failure and prints a warning on stderr.
// Every file here is generated: docs/decisions.md holds the commander decision the entries cite, in the log's table shape.
const PIN_DECISIONS = [
  '# Decisions',
  '',
  '| ID | Decision | Date | By | Source | rationale | superseded_by |',
  '| --- | --- | --- | --- | --- | --- | --- |',
  '| D2f16-014 | Synthetic row for this fixture: a fix for a high or critical advisory is fast-tracked | 2026-12-30 | commander | test fixture | Synthetic rationale. | |',
  '',
].join('\n');
/** A lockfileVersion 3 package-lock.json holding typescript and `locked`, keyed by lockfile path. */
const lockText = (locked: Record<string, string>): string =>
  JSON.stringify(
    {
      name: '@viewsesh/repo',
      lockfileVersion: 3,
      requires: true,
      packages: {
        '': { name: '@viewsesh/repo', devDependencies: { typescript: '7.0.2' } },
        'node_modules/typescript': { version: '7.0.2', dev: true },
        ...Object.fromEntries(Object.entries(locked).map(([p, v]) => [p, { version: v, dev: true }])),
      },
    },
    null,
    2,
  );
/** A fixture whose approvedPackages holds a version-scoped entry per key of `listed` (reason D2f16-014) and whose lockfile holds `locked`. */
function scopedFixture(t: test.TestContext, listed: Record<string, string[]>, locked: Record<string, string>): string {
  return makeFixture(t, (pins, files) => {
    for (const [pkg, versions] of Object.entries(listed)) {
      (pins.approvedPackages as JsonObj)[pkg] = { record: REC(pkg), versions, reason: 'D2f16-014' };
      files[REC(pkg)] = '# Record\n\n## Platforms\n\nmacOS, Windows, and Linux.\n';
    }
    files['docs/decisions.md'] = PIN_DECISIONS;
    files['package-lock.json'] = lockText(locked);
  });
}
function runPins(dir: string): { code: number; out: string; err: string; text: string } {
  const [out, err]: [string[], string[]] = [[], []];
  const code = runCli(['--root', dir], { stdout: (s) => out.push(s), stderr: (s) => err.push(s) });
  return { code, out: out.join(''), err: err.join(''), text: `exit ${code}\nstdout:\n${out.join('')}\nstderr:\n${err.join('')}` };
}
/** The stderr lines that are a warning naming the package (as a whole word) and the version. */
const staleWarnings = (err: string, pkg: string, version: string): string[] =>
  err.split('\n').filter((l) => /warning/i.test(l) && new RegExp(`(?<![\\w-])${pkg}(?![\\w-])`).test(l) && l.includes(version));

test('REQ-BLD-276 check:pins exits 0 with no finding and prints a stderr warning naming the key and the version for a stale listed version: ws 8.23.0 with the lockfile at 8.23.4 only, and postject 1.0.0-alpha.6 with the lockfile at 1.0.0 only (a pre-release below its release)', (t) => {
  const cases: Array<[string, string, string]> = [
    ['ws', '8.23.0', '8.23.4'],
    ['postject', '1.0.0-alpha.6', '1.0.0'],
  ];
  const failed: string[] = [];
  for (const [pkg, listed, locked] of cases) {
    const dir = scopedFixture(t, { [pkg]: [listed] }, { [`node_modules/${pkg}`]: locked });
    const r = runPins(dir);
    const ok = r.code === 0 && /tool-pins: OK/.test(r.out) && checkToolPins(dir).findings.length === 0 && staleWarnings(r.err, pkg, listed).length >= 1;
    if (!ok) failed.push(`--- ${pkg} ${listed} listed, ${locked} locked\n${r.text}\nfindings: ${JSON.stringify(checkToolPins(dir).findings)}`);
  }
  assert.equal(failed.length, 0, `${failed.length} case(s) failed:\n\n${failed.join('\n\n')}`);
});

test('REQ-BLD-276 check:pins prints no warning and exits 0 for a listed ws 8.23.0 that package-lock.json holds', (t) => {
  const r = runPins(scopedFixture(t, { ws: ['8.23.0'] }, { 'node_modules/ws': '8.23.0' }));
  assert.equal(r.code, 0, r.text);
  assert.equal(r.err, '', r.text);
});

test('REQ-BLD-276 check:pins exits non-zero naming key, field, offending value and repair for a listed ws 8.23.0 that is absent from package-lock.json and not stale: no ws in the lockfile, ws 9.0.0 only (another major line) and ws 8.22.0 only (a lower version)', (t) => {
  const cases: Array<[string, Record<string, string>]> = [
    ['no ws in the lockfile', {}],
    ['ws 9.0.0 only', { 'node_modules/ws': '9.0.0' }],
    ['ws 8.22.0 only', { 'node_modules/ws': '8.22.0' }],
  ];
  const failed: string[] = [];
  for (const [label, locked] of cases) {
    const r = runPins(scopedFixture(t, { ws: ['8.23.0'] }, locked));
    const names = ['approvedPackages.ws.versions', '8.23.0', 'package-lock.json', 'npm run check:pins'].filter((name) => !r.err.includes(name));
    if (r.code === 0 || names.length > 0) failed.push(`--- ${label}: stderr lacks ${JSON.stringify(names)}\n${r.text}`);
  }
  assert.equal(failed.length, 0, `${failed.length} case(s) failed:\n\n${failed.join('\n\n')}`);
});

test('REQ-BLD-276 check:pins exits non-zero and prints both the failure and the warning when a stale ws 8.23.0 sits beside a tar entry listing 8.0.2, which is absent from package-lock.json and not stale', (t) => {
  const dir = scopedFixture(t, { ws: ['8.23.0'], tar: ['8.0.2'] }, { 'node_modules/ws': '8.23.4' });
  const r = runPins(dir);
  assert.notEqual(r.code, 0, r.text);
  for (const name of ['approvedPackages.tar.versions', '8.0.2', 'package-lock.json', 'npm run check:pins'])
    assert.ok(r.err.includes(name), `stderr lacks ${name}\n${r.text}`);
  assert.ok(staleWarnings(r.err, 'ws', '8.23.0').length >= 1, r.text);
  // The stale version itself adds no failure: every finding is the tar entry's.
  const findings = checkToolPins(dir).findings.map((f) => f.message);
  assert.deepEqual(
    findings.filter((msg) => !msg.includes('approvedPackages.tar')),
    [],
    r.text,
  );
});
