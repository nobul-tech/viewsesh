// RFC-0040 REQ-GOV-064 environment tests for tools/governance/src/rfc-reader.ts:
// YAML compact headers, TC- permanent H2 ID cutover, --list/--query over rfc-index.json,
// realpath/zero-symlink/regular-file containment, and P11-sanitized stderr (TC-0040-01, TC-0040-02, EX-0040-03).

import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test, { type TestContext } from 'node:test';

const CLI_PATH = path.resolve(import.meta.dirname, '..', 'src', 'rfc-reader.ts');

function tempDir(t: TestContext, prefix: string): string {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), prefix));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true, maxRetries: 5 }));
  return dir;
}

function writeRel(base: string, rel: string, content: string): string {
  const abs = path.join(base, ...rel.split('/'));
  fs.mkdirSync(path.dirname(abs), { recursive: true });
  fs.writeFileSync(abs, content, 'utf8');
  return abs;
}

function runReader(cwd: string, args: string[]): { status: number | null; stdout: Buffer; stderr: string } {
  const res = spawnSync(process.execPath, [CLI_PATH, ...args], { cwd, maxBuffer: 16 * 1024 * 1024 });
  assert.ifError(res.error);
  assert.equal(res.signal, null);
  return { status: res.status, stdout: res.stdout, stderr: res.stderr.toString('utf8') };
}

function createCrossOsLink(targetFile: string, targetDir: string, linkPath: string): void {
  fs.mkdirSync(path.dirname(linkPath), { recursive: true });
  if (process.platform === 'win32') {
    try {
      fs.symlinkSync(targetFile, linkPath);
    } catch {
      fs.symlinkSync(targetDir, linkPath, 'junction');
    }
  } else {
    fs.symlinkSync(targetFile, linkPath);
  }
}

const VALID_YAML_RFC_40 = [
  '---',
  'rfc: "0040"',
  'status: Accepted',
  'accepted_date: "2026-12-28"',
  'accepted_by: D1062-002',
  'created: "2026-12-27"',
  'version: "1.8"',
  'target:',
  '  - v0.0',
  '  - v0.1',
  'description: "Unifies five governance entities via inline links, strict RFC frontmatter, compiled indexes and diff-derived PR checks."',
  'authors:',
  '  - "mission M2ffd-006 for session commander 2ffd"',
  'requires:',
  '  - "0000"',
  'supersedes:',
  '  - "0032"',
  'superseded_by: []',
  '---',
  '',
  '# RFC-0040: Unified governance lifecycle',
  '',
  'Versions:',
  '',
  '- v1.8 (2026-12-28, mission M1062-005) records commander acceptance and reconciliations.',
  '- v1.7 (2026-12-28, mission M1062-001) resolves Round 7 reviewer findings.',
  '- v1.6 (2026-12-28, mission M1062-001) resolves Round 6 reviewer findings.',
  '',
  '## Summary',
  '',
  'Summary body with UTF-8 Café.',
  '',
].join('\n');

const VALID_YAML_RFC_32 = [
  '---',
  'rfc: "0032"',
  'status: Superseded',
  'accepted_date: "2026-12-20"',
  'accepted_by: D7141-076',
  'created: "2026-12-19"',
  'version: "1.1"',
  'target: v0.0',
  'description: "Retired decision consistency hook specification."',
  'authors:',
  '  - "mission legacy"',
  'requires: []',
  'supersedes: []',
  'superseded_by:',
  '  - "0040"',
  '---',
  '',
  '# RFC-0032: Hook decision consistency',
  '',
  'Versions:',
  '',
  '- v1.1 (2026-12-27, mission legacy) superseded by RFC-0040.',
  '',
  '## Summary',
  '',
  'Superseded summary body.',
  '',
].join('\n');

const MALFORMED_YAML_RFC_99 = [
  '---',
  'rfc: 0099',
  '# disallowed comment inside YAML frontmatter',
  'status: Proposed',
  '---',
  '',
  '# RFC-0099: Broken YAML Header',
  '',
  '## Summary',
  '',
  'Fallback body text.',
  '',
].join('\n');

const SAMPLE_RFC_INDEX = {
  rfcs: [
    {
      accepted_by: 'D7141-076',
      accepted_date: '2026-12-08',
      authors: ['session commander 7141'],
      chars: 46927,
      created: '2026-12-08',
      decisions: ['D7141-076', 'D1062-001'],
      description: 'Write testable requirements before code.',
      file: 'rfcs/0000-rfc-process.md',
      in_links: ['0005', '0040'],
      open_questions: 0,
      out_links: ['0005', '0040'],
      required_by: ['0005', '0040'],
      requirements_by_domain: { GOV: { active: 27, active_ranges: ['001..003', '005..028'], superseded: 1, superseded_ids: ['REQ-GOV-004'] } },
      requires: [],
      rfc: '0000',
      status: 'Accepted',
      superseded_by: [],
      supersedes: [],
      supplements: [],
      target: ['v0.0'],
      title: 'RFC-lite process',
      version: '1.6',
    },
    {
      accepted_by: 'D7141-076',
      accepted_date: '2026-12-09',
      authors: ['session commander 7141'],
      chars: 52000,
      created: '2026-12-08',
      decisions: ['D7141-076'],
      description: 'Shared agent harness governance and hooks.',
      file: 'rfcs/0005-agent-harness.md',
      in_links: ['0000', '0040'],
      open_questions: 0,
      out_links: ['0000'],
      required_by: ['0040'],
      requirements_by_domain: { HRN: { active: 50, active_ranges: ['001..050'], superseded: 0, superseded_ids: [] } },
      requires: ['0000'],
      rfc: '0005',
      status: 'Accepted',
      superseded_by: [],
      supersedes: [],
      supplements: [],
      target: ['v0.0'],
      title: 'Agent harness',
      version: '2.1',
    },
    {
      accepted_by: null,
      accepted_date: null,
      authors: ['mission M2ffd-006'],
      chars: 95654,
      created: '2026-12-27',
      decisions: ['D2ffd-004', 'D1062-001'],
      description: 'Unifies five governance entities via inline links and compiled indexes.',
      file: 'rfcs/0040-governance-lifecycle.md',
      in_links: ['0000'],
      open_questions: 0,
      out_links: ['0000', '0005'],
      required_by: [],
      requirements_by_domain: { GOV: { active: 30, active_ranges: ['050..053', '055'], superseded: 0, superseded_ids: [] } },
      requires: ['0000', '0005'],
      rfc: '0040',
      status: 'Proposed',
      superseded_by: [],
      supersedes: [],
      supplements: [],
      target: ['v0.0', 'v0.1'],
      title: 'Unified governance lifecycle',
      version: '1.7',
    },
  ],
  schemaVersion: 1,
};

test('REQ-GOV-064 environment: YAML frontmatter emits compact default header, byte-exact --header and --full, and safe full-file fallback on malformed YAML', (t) => {
  const repo = tempDir(t, 'viewsesh-rfc-reader-yaml-');
  writeRel(repo, 'rfcs/0040-governance-lifecycle.md', VALID_YAML_RFC_40);
  writeRel(repo, 'rfcs/0032-legacy.md', VALID_YAML_RFC_32);
  writeRel(repo, 'rfcs/0099-malformed.md', MALFORMED_YAML_RFC_99);

  const summaryLine40 = VALID_YAML_RFC_40.split('\n').indexOf('## Summary') + 1;
  const summaryOffset40 = Buffer.from(VALID_YAML_RFC_40, 'utf8').indexOf('## Summary');

  // Compact default view on Accepted YAML RFC
  const def40 = runReader(repo, ['--root', repo, '40']);
  assert.equal(def40.status, 0, `expected exit 0 for YAML RFC-0040 default view, stderr=${def40.stderr}`);
  assert.equal(def40.stderr, '', `expected clean stderr for valid YAML RFC-0040, got: ${def40.stderr}`);
  const out40 = def40.stdout.toString('utf8');
  const outSummaryIdx = out40.indexOf('## Summary');
  assert.ok(outSummaryIdx > 0, 'compact output must contain ## Summary');
  const compactHead40 = out40.slice(0, outSummaryIdx);
  assert.ok(compactHead40.length < summaryOffset40, 'compact header must be shorter than full YAML+Versions header');
  assert.equal(out40.slice(outSummaryIdx), VALID_YAML_RFC_40.slice(VALID_YAML_RFC_40.indexOf('## Summary')), 'body from ## Summary to EOF must be byte-exact');
  assert.match(compactHead40, /RFC-0040/);
  assert.match(compactHead40, /Unified governance lifecycle/);
  assert.match(compactHead40, /Accepted/);
  assert.match(compactHead40, /2026-12-28/);
  assert.match(compactHead40, /D1062-002/);
  assert.match(compactHead40, /1\.8/);
  assert.match(compactHead40, /v0\.0/);
  assert.match(compactHead40, /v0\.1/);
  assert.match(compactHead40, /0032/);
  assert.match(compactHead40, new RegExp(`\\b${summaryLine40}\\b`), 'compact header must report original ## Summary line number');
  assert.doesNotMatch(compactHead40, /resolves Round 6 reviewer findings/);

  // Compact default view on Superseded YAML RFC includes populated superseded_by
  const def32 = runReader(repo, ['--root', repo, '32']);
  assert.equal(def32.status, 0, def32.stderr);
  assert.equal(def32.stderr, '', def32.stderr);
  const head32 = def32.stdout.toString('utf8').slice(0, def32.stdout.toString('utf8').indexOf('## Summary'));
  assert.match(head32, /Superseded/);
  assert.match(head32, /0040/);

  // Byte-exact --header and --full
  const hdr40 = runReader(repo, ['--root', repo, '40', '--header']);
  assert.equal(hdr40.status, 0, hdr40.stderr);
  assert.equal(hdr40.stderr, '');
  assert.ok(hdr40.stdout.equals(Buffer.from(VALID_YAML_RFC_40, 'utf8').subarray(0, summaryOffset40)), '--header must be byte-exact');

  const full40 = runReader(repo, ['--root', repo, '40', '--full']);
  assert.equal(full40.status, 0, full40.stderr);
  assert.equal(full40.stderr, '');
  assert.ok(full40.stdout.equals(Buffer.from(VALID_YAML_RFC_40, 'utf8')), '--full must be byte-exact');

  // Safe full-file fallback on malformed YAML frontmatter
  const bad99 = runReader(repo, ['--root', repo, '99']);
  assert.equal(bad99.status, 0, 'malformed YAML default view must fall back safely with exit 0');
  assert.ok(bad99.stdout.equals(Buffer.from(MALFORMED_YAML_RFC_99, 'utf8')), 'malformed YAML fallback must emit exact full file');
  assert.match(bad99.stderr, /0099/);
  assert.match(bad99.stderr, /full|fallback|unfamiliar|malformed/i);
});

test('REQ-GOV-064 environment: PERMANENT_ID_RE discovers TC-NNNN-NN in --toc and --section while rejecting retired TP-NNNN-NN as permanent H2 ID', (t) => {
  const repo = tempDir(t, 'viewsesh-rfc-reader-tc-');
  writeRel(repo, 'rfcs/0040-governance-lifecycle.md', VALID_YAML_RFC_40);
  writeRel(repo, 'docs/engineering/rfcs/0040-governance-lifecycle-diagrams.md', '# Diagrams\n\n## FIG-0040-01 Graph\n\nDiagram body.\n');
  writeRel(repo, 'docs/engineering/rfcs/0040-governance-lifecycle-examples.md', '# Examples\n\n## EX-0040-01 Frontmatter\n\nExample body.\n');
  writeRel(repo, 'docs/engineering/rfcs/0040-governance-lifecycle-reference.md', '# Reference\n\n## REF-0040-01 Contract\n\nReference body.\n');
  writeRel(
    repo,
    'docs/engineering/rfcs/0040-governance-lifecycle-test-plan.md',
    '# Test plan\n\n## TC-0040-01 Environment verification\n\nLive TC-0040-01 body.\n\n## TP-0040-01 Retired prefix heading\n\nRetired body.\n',
  );

  const tocRes = runReader(repo, ['--root', repo, '40', '--toc']);
  assert.equal(tocRes.status, 0, tocRes.stderr);
  assert.equal(tocRes.stderr, '');
  const tocText = tocRes.stdout.toString('utf8');
  assert.ok(tocText.includes('FIG-0040-01'));
  assert.ok(tocText.includes('EX-0040-01'));
  assert.ok(tocText.includes('REF-0040-01'));
  assert.ok(tocText.includes('TC-0040-01'), `expected TC-0040-01 in --toc output:\n${tocText}`);
  assert.equal(tocText.includes('TP-0040-01'), false, `retired TP-0040-01 must not appear as permanent ID in --toc:\n${tocText}`);

  const tocJsonRes = runReader(repo, ['--root', repo, '40', '--toc', '--json']);
  assert.equal(tocJsonRes.status, 0, tocJsonRes.stderr);
  const tocPayload = JSON.parse(tocJsonRes.stdout.toString('utf8')) as {
    targets: Array<{ supplements: Array<{ kind: string; permanentIds: string[] }> }>;
  };
  const testPlanSup = tocPayload.targets[0]?.supplements.find((s) => s.kind === 'test-plan');
  assert.ok(testPlanSup !== undefined, 'expected test-plan supplement in --toc --json');
  assert.deepEqual(testPlanSup.permanentIds, ['TC-0040-01']);

  const tcSec = runReader(repo, ['--root', repo, '40', '--section', 'TC-0040-01']);
  assert.equal(tcSec.status, 0, tcSec.stderr);
  assert.equal(tcSec.stderr, '');
  assert.ok(tcSec.stdout.toString('utf8').includes('Live TC-0040-01 body.'));

  const tpSec = runReader(repo, ['--root', repo, '40', '--section', 'TP-0040-01']);
  assert.ok(tpSec.status !== null && tpSec.status > 0, 'retired TP-0040-01 must not resolve as a permanent H2 ID');
  assert.equal(tpSec.stdout.length, 0);
});

test('REQ-GOV-064 environment: --list and --query filter rfc-index.json with exact literal matching, JSON envelope, mode conflicts, and index bounds', (t) => {
  const repo = tempDir(t, 'viewsesh-rfc-reader-query-');
  writeRel(repo, 'rfcs/0040-governance-lifecycle.md', VALID_YAML_RFC_40);
  writeRel(repo, 'docs/engineering/rfc-index.json', `${JSON.stringify(SAMPLE_RFC_INDEX, null, 2)}\n`);

  // --list human 1-line-per-RFC output
  const listHuman = runReader(repo, ['--root', repo, '--list']);
  assert.equal(listHuman.status, 0, listHuman.stderr);
  assert.equal(listHuman.stderr, '');
  const listLines = listHuman.stdout.toString('utf8').trim().split('\n');
  assert.equal(listLines.length, 3, `expected 3 human lines in --list:\n${listHuman.stdout.toString('utf8')}`);
  assert.match(listLines[0], /^RFC-0000 \| Accepted \| v?1\.6 \| v0\.0 \| RFC-lite process$/);
  assert.match(listLines[1], /^RFC-0005 \| Accepted \| v?2\.1 \| v0\.0 \| Agent harness$/);
  assert.match(listLines[2], /^RFC-0040 \| Proposed \| v?1\.7 \| v0\.0, ?v0\.1 \| Unified governance lifecycle$/);

  // --list --json
  const listJson = runReader(repo, ['--root', repo, '--list', '--json']);
  assert.equal(listJson.status, 0, listJson.stderr);
  assert.equal(listJson.stderr, '');
  const listObj = JSON.parse(listJson.stdout.toString('utf8')) as {
    schemaVersion: number;
    mode: string;
    filters: Record<string, string[]>;
    count: number;
    rfcs: Array<{ rfc: string }>;
  };
  assert.equal(listObj.schemaVersion, 1);
  assert.equal(listObj.mode, 'list');
  assert.deepEqual(listObj.filters, {});
  assert.equal(listObj.count, 3);
  assert.deepEqual(
    listObj.rfcs.map((r) => r.rfc),
    ['0000', '0005', '0040'],
  );

  // --query with --flag=value AND composition
  const q1 = runReader(repo, ['--root', repo, '--query', '--status=Accepted', '--req-area=GOV', '--json']);
  assert.equal(q1.status, 0, q1.stderr);
  assert.equal(q1.stderr, '');
  const q1Obj = JSON.parse(q1.stdout.toString('utf8')) as typeof listObj;
  assert.equal(q1Obj.schemaVersion, 1);
  assert.equal(q1Obj.mode, 'query');
  assert.deepEqual(q1Obj.filters, { 'req-area': ['GOV'], status: ['Accepted'] });
  assert.equal(q1Obj.count, 1);
  assert.deepEqual(
    q1Obj.rfcs.map((r) => r.rfc),
    ['0000'],
  );

  // --query with repeated flag OR composition + distinct flag AND composition (`--flag value` form)
  const qOr = runReader(repo, ['--root', repo, '--query', '--status', 'Accepted', '--status', 'Proposed', '--req-area', 'GOV', '--json']);
  assert.equal(qOr.status, 0, qOr.stderr);
  const qOrObj = JSON.parse(qOr.stdout.toString('utf8')) as typeof listObj;
  assert.equal(qOrObj.count, 2);
  assert.deepEqual(
    qOrObj.rfcs.map((r) => r.rfc),
    ['0000', '0040'],
  );

  // --target, --decision, --requires filters
  for (const [flag, val, expected] of [
    ['--target', 'v0.1', ['0040']],
    ['--decision', 'D2ffd-004', ['0040']],
    ['--requires', '0005', ['0040']],
  ] as const) {
    const q = runReader(repo, ['--root', repo, '--query', flag, val, '--json']);
    assert.equal(q.status, 0, `${flag} ${val}: ${q.stderr}`);
    const obj = JSON.parse(q.stdout.toString('utf8')) as typeof listObj;
    assert.deepEqual(
      obj.rfcs.map((r) => r.rfc),
      expected,
    );
  }

  // Literal-only ReDoS-safe matching (regex metacharacters treated literally)
  const qLiteral = runReader(repo, ['--root', repo, '--query', '--status', '(a+)+$', '--json']);
  assert.equal(qLiteral.status, 0, qLiteral.stderr);
  const qLitObj = JSON.parse(qLiteral.stdout.toString('utf8')) as typeof listObj;
  assert.equal(qLitObj.count, 0);
  assert.deepEqual(qLitObj.rfcs, []);

  // Mode conflicts and invalid flags exit 2 with empty stdout
  for (const badArgs of [
    ['--root', repo, '--list', '--full'],
    ['--root', repo, '--list', '40'],
    ['--root', repo, '--query', '--toc'],
    ['--root', repo, '--query', '40'],
    ['--root', repo, '--status', 'Accepted'],
  ]) {
    const r = runReader(repo, badArgs);
    assert.equal(r.status, 2, `expected exit 2 for ${badArgs.join(' ')}, got ${r.status} stderr=${r.stderr}`);
    assert.equal(r.stdout.length, 0);
  }

  // Missing index -> exit 3
  const noIdxRepo = tempDir(t, 'viewsesh-rfc-reader-noindex-');
  fs.mkdirSync(path.join(noIdxRepo, 'rfcs'), { recursive: true });
  const missingRes = runReader(noIdxRepo, ['--root', noIdxRepo, '--list']);
  assert.equal(missingRes.status, 3, `expected exit 3 for missing index, got ${missingRes.status}`);
  assert.equal(missingRes.stdout.length, 0);

  // Wrong schemaVersion -> exit 3
  const badSchemaRepo = tempDir(t, 'viewsesh-rfc-reader-badschema-');
  writeRel(badSchemaRepo, 'docs/engineering/rfc-index.json', JSON.stringify({ ...SAMPLE_RFC_INDEX, schemaVersion: 2 }));
  const badSchemaRes = runReader(badSchemaRepo, ['--root', badSchemaRepo, '--list']);
  assert.equal(badSchemaRes.status, 3, `expected exit 3 for wrong schemaVersion, got ${badSchemaRes.status}`);
  assert.equal(badSchemaRes.stdout.length, 0);

  // Oversized (> 4 MiB) index -> exit 3
  const hugeRepo = tempDir(t, 'viewsesh-rfc-reader-hugeidx-');
  writeRel(hugeRepo, 'docs/engineering/rfc-index.json', `${' '.repeat(4 * 1024 * 1024 + 1024)}\n`);
  const hugeRes = runReader(hugeRepo, ['--root', hugeRepo, '--list']);
  assert.equal(hugeRes.status, 3, `expected exit 3 for >4 MiB index, got ${hugeRes.status}`);
  assert.equal(hugeRes.stdout.length, 0);
});

test('REQ-GOV-064 environment: realpath containment, zero symlink components, non-regular file rejection, and P11-sanitized stderr', (t) => {
  const outside = tempDir(t, 'viewsesh-rfc-reader-outside-');
  const outsideRfc = writeRel(outside, 'secret-rfc.md', VALID_YAML_RFC_40);
  const outsideSup = writeRel(outside, 'secret-sup.md', '# Outside\n\n## FIG-0040-01 Secret\n');
  const outsideIdx = writeRel(outside, 'secret-index.json', JSON.stringify(SAMPLE_RFC_INDEX));
  const outsideDir = path.join(outside, 'outside-dir');
  fs.mkdirSync(outsideDir, { recursive: true });
  writeRel(outsideDir, '0040-governance-lifecycle.md', VALID_YAML_RFC_40);
  writeRel(outsideDir, 'rfc-index.json', JSON.stringify(SAMPLE_RFC_INDEX));

  const repo = tempDir(t, 'viewsesh-rfc-reader-sym-');
  writeRel(repo, 'rfcs/0040-governance-lifecycle.md', VALID_YAML_RFC_40);

  // 1. Leaf symlink RFC -> exit 3
  createCrossOsLink(outsideRfc, outsideDir, path.join(repo, 'rfcs', '0050-sym.md'));
  const symRfc = runReader(repo, ['--root', repo, '50', '--full']);
  assert.equal(symRfc.status, 3, `leaf symlink RFC must exit 3, got ${symRfc.status} stderr=${symRfc.stderr}`);
  assert.equal(symRfc.stdout.length, 0);
  assert.equal(symRfc.stderr.includes(repo), false, `stderr must not leak absolute root path: ${symRfc.stderr}`);
  assert.equal(symRfc.stderr.includes(outside), false, `stderr must not leak outside path: ${symRfc.stderr}`);

  // 2. Leaf symlink companion supplement -> exit 3
  createCrossOsLink(outsideSup, outsideDir, path.join(repo, 'docs', 'engineering', 'rfcs', '0040-governance-lifecycle-diagrams.md'));
  const symSup = runReader(repo, ['--root', repo, '40', '--toc']);
  assert.equal(symSup.status, 3, `leaf symlink supplement must exit 3, got ${symSup.status} stderr=${symSup.stderr}`);
  assert.equal(symSup.stdout.length, 0);
  assert.equal(symSup.stderr.includes(repo), false);

  // 3. Leaf symlink rfc-index.json -> exit 3
  createCrossOsLink(outsideIdx, outsideDir, path.join(repo, 'docs', 'engineering', 'rfc-index.json'));
  const symIdx = runReader(repo, ['--root', repo, '--list']);
  assert.equal(symIdx.status, 3, `leaf symlink rfc-index.json must exit 3, got ${symIdx.status} stderr=${symIdx.stderr}`);
  assert.equal(symIdx.stdout.length, 0);
  assert.equal(symIdx.stderr.includes(repo), false);

  // 4. Intermediate symlink directory `rfcs` -> exit 3
  const repoSymRfcs = tempDir(t, 'viewsesh-rfc-reader-symdir1-');
  fs.symlinkSync(outsideDir, path.join(repoSymRfcs, 'rfcs'), process.platform === 'win32' ? 'junction' : 'dir');
  const symRfcsDirRes = runReader(repoSymRfcs, ['--root', repoSymRfcs, '40', '--full']);
  assert.equal(symRfcsDirRes.status, 3, `intermediate symlink rfcs/ must exit 3, got ${symRfcsDirRes.status} stderr=${symRfcsDirRes.stderr}`);
  assert.equal(symRfcsDirRes.stdout.length, 0);
  assert.equal(symRfcsDirRes.stderr.includes(repoSymRfcs), false);

  // 5. Intermediate symlink directory `docs/engineering` -> exit 3
  const repoSymEng = tempDir(t, 'viewsesh-rfc-reader-symdir2-');
  fs.mkdirSync(path.join(repoSymEng, 'docs'), { recursive: true });
  fs.symlinkSync(outsideDir, path.join(repoSymEng, 'docs', 'engineering'), process.platform === 'win32' ? 'junction' : 'dir');
  const symEngRes = runReader(repoSymEng, ['--root', repoSymEng, '--list']);
  assert.equal(symEngRes.status, 3, `intermediate symlink docs/engineering/ must exit 3, got ${symEngRes.status} stderr=${symEngRes.stderr}`);
  assert.equal(symEngRes.stdout.length, 0);
  assert.equal(symEngRes.stderr.includes(repoSymEng), false);

  // 6. Non-regular file (directory at rfc-index.json) -> exit 3
  const repoNonReg = tempDir(t, 'viewsesh-rfc-reader-nonreg-');
  fs.mkdirSync(path.join(repoNonReg, 'docs', 'engineering', 'rfc-index.json'), { recursive: true });
  const nonRegRes = runReader(repoNonReg, ['--root', repoNonReg, '--list']);
  assert.equal(nonRegRes.status, 3, `non-regular rfc-index.json must exit 3, got ${nonRegRes.status} stderr=${nonRegRes.stderr}`);
  assert.equal(nonRegRes.stdout.length, 0);

  // 7. P11-sanitized stderr on invalid CLI flag (zero raw untrusted CLI echo, exit 2)
  const CANARY_FLAG = '--SYNTHETIC_BAD_FLAG_CANARY';
  const badFlagRes = runReader(repo, ['--root', repo, CANARY_FLAG]);
  assert.equal(badFlagRes.status, 2, `invalid CLI flag must exit 2, got ${badFlagRes.status} stderr=${badFlagRes.stderr}`);
  assert.equal(badFlagRes.stdout.length, 0);
  assert.equal(badFlagRes.stderr.includes('SYNTHETIC_BAD_FLAG_CANARY'), false, `stderr must not echo raw untrusted flag: ${badFlagRes.stderr}`);
  assert.equal(badFlagRes.stderr.includes(repo), false, `stderr must not echo absolute root path: ${badFlagRes.stderr}`);
});

// RFC-0036 (REQ-RDR-001 to REQ-RDR-004). Exercise the reader as a separate process and compare its bytes with the files on disk.
const legacyRoot = path.resolve(import.meta.dirname, '../../..');
const legacyEntry = 'tools/governance/src/rfc-reader.ts';
const legacyHeader = [
  '# RFC-0042: Café',
  '',
  '- Status: Superseded',
  '- Created: 2026-12-19',
  '- Authors: mission example',
  '  and a second author',
  '- Supersedes: RFC-0010',
  '- Superseded by: RFC-0050',
  '',
  'Versions:',
  '',
  '- v2.10 (2026-12-19, mission example) corrects the wording.',
  '  This continuation belongs to the newest entry.',
  '- v2.9 (2026-12-18, mission example) first draft.',
  '',
  '',
].join('\r\n');
const legacyBody = '## Summary\r\n\r\nélève\r\n\r\n## Design\r\n\r\n## Summary\r\nLast line';
const legacyFilename = '0042-example.md';

function legacyTemporaryRepo(t: TestContext): string {
  const cwd = fs.mkdtempSync(path.join(os.tmpdir(), 'viewsesh-reader-'));
  t.after(() => fs.rmSync(cwd, { recursive: true, force: true, maxRetries: 5 }));
  fs.mkdirSync(path.join(cwd, 'rfcs'));
  return cwd;
}

function legacyRead(cwd: string, args: string[], nodeFlags: string[] = []) {
  const cli = path.join(legacyRoot, legacyEntry);
  const result = spawnSync(process.execPath, [...nodeFlags, cli, ...args], { cwd, maxBuffer: 8 * 1024 * 1024 });
  assert.ifError(result.error);
  assert.equal(result.signal, null);
  return { status: result.status, stdout: result.stdout, stderr: result.stderr.toString() };
}

function legacySuccess(cwd: string, ...args: string[]): Buffer {
  const { status, stdout, stderr } = legacyRead(cwd, args);
  assert.equal(status, 0, `${args.join(' ')}: ${stderr}`);
  assert.equal(stderr, '');
  return stdout;
}

test('REQ-RDR-001 environment: the npm reader shortens every repository RFC and preserves its body byte for byte', () => {
  const pkg = JSON.parse(fs.readFileSync(path.join(legacyRoot, 'package.json'), 'utf8'));
  assert.equal(pkg.scripts.rfc, `node ${legacyEntry}`);
  const names = fs.readdirSync(path.join(legacyRoot, 'rfcs')).filter((name) => /^\d{4}-.*\.md$/.test(name));
  assert.ok(names.includes('0008-repository-build-release.md'));
  for (const name of names) {
    const source = fs.readFileSync(path.join(legacyRoot, 'rfcs', name));
    const boundary = source.indexOf('\n## Summary') + 1;
    assert.ok(boundary > 0, name);
    const before = source.subarray(0, boundary).toString();
    const lines = before.split(/\r?\n/);
    const latest = /^- (v\d+\.\d+)/m.exec(before)?.[1];
    assert.ok(latest, name);
    const output = legacySuccess(legacyRoot, String(Number(name.slice(0, 4))));
    const start = output.indexOf('\n## Summary') + 1;
    assert.ok(start > 0 && start < boundary, name);
    assert.ok(output.subarray(start).equals(source.subarray(boundary)), name);
    const compact = output.subarray(0, start).toString();
    const h1Line = lines.find((line) => /^# RFC-\d{4}: /.test(line));
    const statusLine = lines.find((line) => /^- Status: /.test(line));
    const yamlStatus = /^status:\s*(\S+)/m.exec(before)?.[1];
    assert.equal(compact.split(/\r?\n/)[0], h1Line, name);
    assert.ok(
      compact.split(/\r?\n/).some((line) => (statusLine !== undefined ? line === statusLine : line.startsWith(`- Status: ${yamlStatus}`))),
      name,
    );
    assert.doesNotMatch(compact, /^- (?:Created:|Authors:|Supersedes:\s*$|Superseded by:\s*$)/m, name);
    assert.ok(compact.includes(latest), name);
    assert.match(compact, /--header/, name);
    assert.match(compact, new RegExp(`\\b${lines.length}\\b`), name);
  }
});

test('REQ-RDR-001 environment: a prefixed RFC number retains both supersession lines and omits version history', (t) => {
  const cwd = legacyTemporaryRepo(t);
  const file = path.join(cwd, 'rfcs', legacyFilename);
  fs.writeFileSync(file, legacyHeader + legacyBody);
  fs.mkdirSync(path.join(cwd, 'rfcs', '0042-directory.md'));
  fs.writeFileSync(path.join(cwd, 'rfcs', '0042-example.md.bak'), 'backup');
  const output = legacySuccess(cwd, 'RFC-42').toString();
  const compact = output.slice(0, output.indexOf('\n## Summary') + 1);
  assert.ok(compact.startsWith('# RFC-0042: Café\r\n'));
  assert.ok(compact.includes('- Status: Superseded\r\n'));
  assert.ok(compact.includes('- Supersedes: RFC-0010\r\n'));
  assert.ok(compact.includes('- Superseded by: RFC-0050\r\n'));
  assert.match(compact, /\bv2\.10\b/);
  assert.match(compact, /--header/);
  assert.match(compact, /\b16\b/);
  assert.doesNotMatch(compact, /v2\.9|first draft|continuation|corrects the wording|Authors:|Created:/);
  assert.equal(output.slice(compact.length), legacyBody);
  assert.equal(fs.readFileSync(file, 'utf8'), legacyHeader + legacyBody);
});

test('REQ-RDR-002 environment: --header and --full preserve CRLF, UTF-8 and the original final newline state', (t) => {
  const cwd = legacyTemporaryRepo(t);
  const file = path.join(cwd, 'rfcs', legacyFilename);
  for (const prefix of [legacyHeader, legacyHeader.replace('Versions:', 'Other metadata:')]) {
    fs.writeFileSync(file, prefix + legacyBody);
    assert.deepEqual(legacySuccess(cwd, '--header', '042'), Buffer.from(prefix));
    assert.deepEqual(legacySuccess(cwd, 'RFC-0042', '--full'), Buffer.from(prefix + legacyBody));
  }
  fs.writeFileSync(file, 'No heading\n');
  assert.deepEqual(legacySuccess(cwd, '42', '--full'), Buffer.from('No heading\n'));
});

test('REQ-RDR-003 environment: an unsafe header or boundary returns the entire source and reports fallback', (t) => {
  const cwd = legacyTemporaryRepo(t);
  for (const source of [
    legacyHeader.replace('- Created:', '- New field: keep this\r\n- Created:') + legacyBody,
    legacyHeader.replace('Versions:', 'Stray prose\r\n\r\nVersions:') + legacyBody,
    legacyHeader + 'Unlisted instructions\r\n\r\n' + legacyBody,
    legacyHeader.replace('- Status: Superseded\r\n', '') + legacyBody,
    legacyHeader.slice(0, legacyHeader.indexOf('Versions:')) + legacyBody,
    legacyHeader + '## Other\r\n\r\n' + legacyBody,
    legacyHeader + '## Summary notes\r\n',
    legacyHeader,
  ]) {
    fs.writeFileSync(path.join(cwd, 'rfcs', legacyFilename), source);
    const { status, stdout, stderr } = legacyRead(cwd, ['42']);
    assert.equal(status, 0, stderr);
    assert.deepEqual(stdout, Buffer.from(source));
    assert.match(stderr, /0042/);
    assert.match(stderr, /header|summary|boundary|structure|format/i);
    assert.match(stderr, /fall(?:ing)?[ -]?back|full|entire|whole|unshortened/i);
  }
});

function legacyExpectFailure(cwd: string, args: string[], item: RegExp, reason: RegExp, nodeFlags?: string[]): void {
  const { status, stdout, stderr } = legacyRead(cwd, args, nodeFlags);
  assert.ok(status !== null && status > 0, args.join(' '));
  assert.equal(stdout.length, 0);
  assert.match(stderr, item);
  assert.match(stderr, reason);
  assert.match(stderr, /--help|--full|usage|\b(?:check|try|run|use|restore|fix|provide|ensure|choose|remove)\b/i, args.join(' '));
}

test('REQ-RDR-004 environment: --help gives syntax and invalid arguments fail with recovery guidance', (t) => {
  const cwd = legacyTemporaryRepo(t);
  fs.writeFileSync(path.join(cwd, 'rfcs', legacyFilename), legacyHeader + legacyBody);
  const usage = legacySuccess(cwd, '--help').toString();
  assert.match(usage, /--header/);
  assert.match(usage, /--full/);
  for (const args of [
    [],
    ['--header'],
    ['42', '42'],
    ['42', '--unknown'],
    ['42', '--header', '--full'],
    ['--full', '42', '--full'],
    ['00042'],
    ['42x'],
    ['../42'],
    ['RFC-'],
  ]) {
    legacyExpectFailure(
      cwd,
      args,
      /argument|flag|option|number|mode|input|RFC/i,
      /invalid|missing|require|expect|unknown|extra|duplicate|only|one|specify|must/i,
    );
  }
});

test('REQ-RDR-004 environment: missing, ambiguous and unreadable RFCs and missing header boundaries fail without output', (t) => {
  const cwd = legacyTemporaryRepo(t);
  const file = path.join(cwd, 'rfcs', legacyFilename);
  legacyExpectFailure(cwd, ['42'], /0042/, /missing|not found|no (?:regular |matching )?(?:RFC|file|match)|cannot find|found 0/i);
  for (const source of [legacyHeader, legacyHeader + '## Earlier\r\n' + legacyBody, legacyHeader + '## Summary notes\r\n']) {
    fs.writeFileSync(file, source);
    legacyExpectFailure(cwd, ['42', '--header'], /0042/, /summary|boundary/i);
  }
  fs.writeFileSync(file, legacyHeader + legacyBody);
  const unreadable = /denied|read|permission|EACCES|EPERM/i;
  legacyExpectFailure(cwd, ['42'], /rfcs|0042/i, unreadable, ['--permission', `--allow-fs-read=${legacyRoot}`]);
  if (process.platform !== 'win32' && process.getuid?.() !== 0) {
    fs.chmodSync(file, 0o000);
    try {
      legacyExpectFailure(cwd, ['42'], /0042/, unreadable);
    } finally {
      fs.chmodSync(file, 0o600);
    }
  }
  fs.writeFileSync(path.join(cwd, 'rfcs', '0042-other.md'), legacyHeader + legacyBody);
  legacyExpectFailure(cwd, ['42'], /0042/, /ambiguous|multiple|more than one|found 2|two|duplicate/i);
});

test('REQ-RDR-003 environment: nested metadata, extra fields, invalid bytes, mixed endings and unsafe titles preserve the entire file', (t) => {
  const cwd = legacyTemporaryRepo(t);
  const invalid = Buffer.from(legacyHeader + legacyBody);
  invalid[invalid.indexOf('mission example')] = 0xff;
  const sources = {
    nested: Buffer.from(legacyHeader.replace('  and a second author', '  - New field: retain this') + legacyBody),
    supersession: Buffer.from(legacyHeader.replace('  and a second author', '  - Supersedes: RFC-0035') + legacyBody),
    extra: Buffer.from(legacyHeader.replace('Versions:', '- New field: retain this\r\n\r\nVersions:') + legacyBody),
    trailing: Buffer.from(legacyHeader.replace('- Superseded by: RFC-0050', '- Superseded by: RFC-0050\r\n- New field: retain this') + legacyBody),
    invalid,
    mixed: Buffer.from(legacyHeader.replace('Superseded\r\n', 'Superseded\n') + legacyBody),
    malformed: Buffer.from(legacyHeader.replace('# RFC-0042:', '# Note:') + legacyBody),
    mismatched: Buffer.from(legacyHeader.replace('RFC-0042', 'RFC-0043') + legacyBody),
  };
  for (const [name, source] of Object.entries(sources)) {
    fs.writeFileSync(path.join(cwd, 'rfcs', legacyFilename), source);
    const { status, stdout, stderr } = legacyRead(cwd, ['42']);
    assert.equal(status, 0, stderr);
    assert.ok(stdout.equals(source), name);
    assert.match(stderr, /0042/);
    assert.match(stderr, /header|structure|format|utf-?8|encoding|line endings|title/i);
    assert.match(stderr, /fall(?:ing)?[ -]?back|full|entire|whole|unshortened/i);
  }
});

const legacyLiteralHeadings = ['```md\r\n## Summary\r\n```\r\n\r\n', '~~~\r\n## Summary\r\n~~~\r\n\r\n', '<!--\r\n## Summary\r\n-->\r\n\r\n'];

test('REQ-RDR-002 environment: --header preserves fenced and commented Summary examples before the real heading', (t) => {
  const cwd = legacyTemporaryRepo(t);
  for (const example of legacyLiteralHeadings) {
    const prefix = legacyHeader + example;
    fs.writeFileSync(path.join(cwd, 'rfcs', legacyFilename), prefix + legacyBody);
    assert.ok(legacySuccess(cwd, '42', '--header').equals(Buffer.from(prefix)), example);
  }
});

test('REQ-RDR-004 environment: --header rejects a file whose only Summary is in a fence or comment', (t) => {
  const cwd = legacyTemporaryRepo(t);
  for (const example of legacyLiteralHeadings) {
    fs.writeFileSync(path.join(cwd, 'rfcs', legacyFilename), legacyHeader + example);
    legacyExpectFailure(cwd, ['42', '--header'], /0042/, /summary|boundary/i);
  }
});
