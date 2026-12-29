// Milestone 2A workspace rename, acyclic leaf DAG, canonical macOS metadata predicate,
// and consumer migration environment checks (RFC-0040 REQ-GOV-070, RFC-0008 REQ-BLD-235; TC-0040-01).

import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test, { type TestContext } from 'node:test';
import { pathToFileURL } from 'node:url';
import { isMacosMetadata, MACOS_METADATA_PATTERNS } from '../src/macos-metadata.ts';
import { runTrace } from '../src/trace.ts';

const REPO_ROOT = path.resolve(import.meta.dirname, '..', '..', '..');

function walkTsFiles(dir: string): string[] {
  if (!fs.existsSync(dir)) return [];
  const results: string[] = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) results.push(...walkTsFiles(full));
    else if (entry.isFile() && entry.name.endsWith('.ts')) results.push(full);
  }
  return results.sort();
}

test('REQ-GOV-070 environment: canonical macos-metadata predicate lives in tools/governance and is re-exported identically by tools/repo-check', () => {
  assert.deepEqual([...MACOS_METADATA_PATTERNS], ['.DS_Store', '._*']);

  // Canonical predicate behavior across POSIX and Windows path separators
  for (const hit of ['.DS_Store', '._foo', 'dir/.DS_Store', 'a/b/._bar.ts', 'dir\\.DS_Store', 'a\\b\\._baz.md']) {
    assert.equal(isMacosMetadata(hit), true, `expected isMacosMetadata(${JSON.stringify(hit)}) to be true`);
  }
  for (const miss of ['README.md', '.gitignore', 'foo._bar', 'dir/DS_Store', 'a/b/file.ts', '']) {
    assert.equal(isMacosMetadata(miss), false, `expected isMacosMetadata(${JSON.stringify(miss)}) to be false`);
  }

  // tools/repo-check/src/macos-metadata.ts must re-export from ../../governance/src/macos-metadata.ts
  const repoCheckMetaPath = path.join(REPO_ROOT, 'tools', 'repo-check', 'src', 'macos-metadata.ts');
  const repoCheckMetaSrc = fs.readFileSync(repoCheckMetaPath, 'utf8');
  assert.match(repoCheckMetaSrc, /\.\.\/\.\.\/governance\/src\/macos-metadata\.ts/);
  assert.match(repoCheckMetaSrc, /export\s*(?:\*|\{[^}]*isMacosMetadata[^}]*\})/);
  assert.match(repoCheckMetaSrc, /export\s*(?:\*|\{[^}]*MACOS_METADATA_PATTERNS[^}]*\})/);

  // Verify live runtime function & array reference identity in a real Node subprocess
  const govUrl = pathToFileURL(path.join(REPO_ROOT, 'tools', 'governance', 'src', 'macos-metadata.ts')).href;
  const rcUrl = pathToFileURL(repoCheckMetaPath).href;
  const probe = spawnSync(
    process.execPath,
    [
      '--input-type=module',
      '-e',
      'const a = await import(process.argv[1]); const b = await import(process.argv[2]); if (a.isMacosMetadata !== b.isMacosMetadata || a.MACOS_METADATA_PATTERNS !== b.MACOS_METADATA_PATTERNS) process.exit(1);',
      govUrl,
      rcUrl,
    ],
    { cwd: REPO_ROOT, encoding: 'utf8' },
  );
  assert.ifError(probe.error);
  assert.equal(probe.status, 0, `expected tools/repo-check macos-metadata re-export to share exact function identity with tools/governance: ${probe.stderr}`);
});

test('REQ-GOV-070 environment: tools/trace renamed to acyclic leaf tools/governance with updated manifests, consumers, and CLI help', () => {
  // 1. tools/governance/package.json manifest with zero dependencies
  const govPkgPath = path.join(REPO_ROOT, 'tools', 'governance', 'package.json');
  assert.equal(fs.existsSync(govPkgPath), true, 'tools/governance/package.json must exist');
  const govPkg = JSON.parse(fs.readFileSync(govPkgPath, 'utf8')) as {
    name?: string;
    private?: boolean;
    dependencies?: Record<string, string>;
    devDependencies?: Record<string, string>;
  };
  assert.equal(govPkg.name, '@viewsesh/governance');
  assert.equal(govPkg.private, true);
  assert.equal(Object.keys(govPkg.dependencies ?? {}).length, 0, 'tools/governance must have zero dependencies');
  assert.equal(Object.keys(govPkg.devDependencies ?? {}).length, 0, 'tools/governance must have zero devDependencies');

  // 2. Legacy tools/trace/ workspace removed
  assert.equal(fs.existsSync(path.join(REPO_ROOT, 'tools', 'trace')), false, 'legacy tools/trace/ directory must be removed');

  // 3. Acyclic leaf invariant: zero imports from tools/repo-check/ anywhere in tools/governance/{src,test}/
  const importFromRe = /\b(?:import|export)\b[^;\n]*\bfrom\s*['"]([^'"]+)['"]|\bimport\s*\(\s*['"]([^'"]+)['"]\s*\)/g;
  for (const sub of ['src', 'test'] as const) {
    for (const file of walkTsFiles(path.join(REPO_ROOT, 'tools', 'governance', sub))) {
      const content = fs.readFileSync(file, 'utf8');
      for (const m of content.matchAll(importFromRe)) {
        const spec = m[1] ?? m[2] ?? '';
        assert.equal(spec.includes('repo-check'), false, `${path.relative(REPO_ROOT, file)} must not import from tools/repo-check/: ${spec}`);
      }
    }
  }

  // 4. Root package.json scripts rfc and trace point to tools/governance/src/
  const rootPkg = JSON.parse(fs.readFileSync(path.join(REPO_ROOT, 'package.json'), 'utf8')) as { scripts?: Record<string, string> };
  assert.equal(rootPkg.scripts?.rfc, 'node tools/governance/src/rfc-reader.ts');
  assert.equal(rootPkg.scripts?.trace, 'node tools/governance/src/trace.ts');

  // 5. agents/rules/build.md lists tools/governance/** and zero tools/trace/**
  const buildRule = fs.readFileSync(path.join(REPO_ROOT, 'agents', 'rules', 'build.md'), 'utf8');
  assert.equal(buildRule.includes('tools/governance/**'), true, 'agents/rules/build.md must include tools/governance/**');
  assert.equal(buildRule.includes('tools/trace/**'), false, 'agents/rules/build.md must not retain tools/trace/**');

  // 6. Consumer imports switched to tools/governance/
  for (const rel of ['tools/features/src/features-check.ts', 'tools/agent-sync/src/qualification.ts'] as const) {
    const src = fs.readFileSync(path.join(REPO_ROOT, ...rel.split('/')), 'utf8');
    assert.equal(src.includes('../../governance/'), true, `${rel} must import from ../../governance/`);
    assert.equal(src.includes('../../trace/'), false, `${rel} must not retain ../../trace/ imports`);
  }

  // 7. docs/features.json holds zero stale tools/trace/ paths
  const featuresRaw = fs.readFileSync(path.join(REPO_ROOT, 'docs', 'features.json'), 'utf8');
  assert.equal(featuresRaw.includes('tools/trace/'), false, 'docs/features.json must hold zero stale tools/trace/ paths');

  // 8. Real CLI subprocesses exit 0 with updated usage text
  const traceHelp = spawnSync(process.execPath, [path.join(REPO_ROOT, 'tools', 'governance', 'src', 'trace.ts'), '--help'], {
    cwd: REPO_ROOT,
    encoding: 'utf8',
  });
  assert.ifError(traceHelp.error);
  assert.equal(traceHelp.status, 0, traceHelp.stderr);
  assert.match(traceHelp.stdout, /tools\/governance\/src\/trace\.ts/);
  assert.equal(traceHelp.stdout.includes('tools/trace/'), false, 'trace --help must not cite legacy tools/trace/');

  const rfcHelp = spawnSync(process.execPath, [path.join(REPO_ROOT, 'tools', 'governance', 'src', 'rfc-reader.ts'), '--help'], {
    cwd: REPO_ROOT,
    encoding: 'utf8',
  });
  assert.ifError(rfcHelp.error);
  assert.equal(rfcHelp.status, 0, rfcHelp.stderr);
  assert.match(rfcHelp.stdout, /--list/);
  assert.match(rfcHelp.stdout, /--query/);
});

// REQ-BLD-235 (RFC-0008, "macOS metadata files"; D65ce-036, RFC-0040 REQ-GOV-070): `npm run
// trace` lists the repository's RFCs and test files without reading a macOS
// metadata file (`.DS_Store`, or a name starting with `._`). The test runs
// trace over a copy of the repository (fixture data left out) under
// os.tmpdir(), then over a second copy with both planted beside the RFCs
// and the test files, and the results are equal. The planted AppleDouble
// files carry a test call, as an attribute's bytes may, so a walker that
// reads one changes the traceability table.

function gitEnv(): Record<string, string | undefined> {
  const env: Record<string, string | undefined> = {};
  for (const [key, value] of Object.entries(process.env)) {
    if (!/^GIT_/i.test(key)) env[key] = value;
  }
  return env;
}

function gitTrackedFiles(root: string): string[] {
  const r = spawnSync('git', ['ls-files', '-z'], { cwd: root, env: gitEnv(), encoding: 'utf8', maxBuffer: 1 << 28 });
  if (r.error !== undefined || r.status !== 0) {
    const why = r.error?.message ?? r.stderr.trim();
    throw new Error(`git ls-files failed in ${root}: ${why}`);
  }
  return r.stdout.split('\0').filter((p) => p !== '');
}

/** The start of an AppleDouble header (magic, version 2), then its filler and a requirement-named test. */
const APPLE_DOUBLE = Buffer.concat([
  Buffer.from([0x00, 0x05, 0x16, 0x07, 0x00, 0x02, 0x00, 0x00]),
  Buffer.from('Mac OS X        ', 'latin1'),
  Buffer.from("\ntest('REQ-BLD-180 planted metadata', () => {});\ntest('REQ-ZZZ-999 planted metadata', () => {});\n", 'utf8'),
]);

/** A directory under os.tmpdir() holding a copy of every tracked file of the repository except fixture data. */
function copyRepository(t: TestContext): string {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'viewsesh-meta-trace-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true, maxRetries: 5 }));
  for (const rel of gitTrackedFiles(REPO_ROOT)) {
    if (rel.startsWith('fixtures/synthetic/') && !rel.startsWith('fixtures/synthetic/generators/')) continue;
    if (rel === 'package-lock.json') continue;
    const from = path.join(REPO_ROOT, ...rel.split('/'));
    if (!fs.existsSync(from) || !fs.statSync(from).isFile()) continue;
    const to = path.join(dir, ...rel.split('/'));
    fs.mkdirSync(path.dirname(to), { recursive: true });
    fs.copyFileSync(from, to);
  }
  return dir;
}

/** Plants `.DS_Store` in each directory `dirs` names, and an AppleDouble `._<name>` for each of its names. */
function plant(root: string, dirs: Record<string, string[]>): void {
  for (const [dir, names] of Object.entries(dirs)) {
    const at = dir.split('/').filter((s) => s !== '');
    fs.mkdirSync(path.join(root, ...at), { recursive: true });
    fs.writeFileSync(path.join(root, ...at, '.DS_Store'), APPLE_DOUBLE);
    for (const name of names) fs.writeFileSync(path.join(root, ...at, `._${name}`), APPLE_DOUBLE);
  }
}

function traceOf(root: string): unknown {
  const r = runTrace({ root, write: false });
  return { exitCode: r.exitCode, findings: r.findings, untestedAccepted: r.untestedAccepted, markdown: r.markdown };
}

test('REQ-BLD-235 npm run trace gives the same findings and table with ._* and .DS_Store beside the RFCs and test files', (t) => {
  const clean = traceOf(copyRepository(t));
  assert.match((clean as { markdown: string }).markdown, /tools\/governance\/test\/trace\.test\.ts/, 'trace reads the copied test files');
  const planted = copyRepository(t);
  plant(planted, {
    rfcs: ['0008-repository-build-release.md'],
    'tools/governance/test': ['trace.test.ts', 'macos-metadata.test.ts'],
    'fixtures/synthetic/generators/test': ['core.test.ts'],
    'tools/repo-check/test/integration': ['npm-pack-metadata.test.ts'],
    tools: ['governance'],
  });
  assert.deepEqual(traceOf(planted), clean);
});
