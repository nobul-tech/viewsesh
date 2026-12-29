// RFC-0040 REQ-GOV-065 and REQ-GOV-070 tests for tools/governance/src/frontmatter-codemod.ts,
// tools/governance/frontmatter-manifest.json, and repository governance wiring (D2ffd-004, D65ce-063, TST-7).

import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test, { type TestContext } from 'node:test';
import {
  type DecisionHint,
  type FrontmatterManifest,
  hashFromSummary,
  type ManifestEntry,
  migrateRfcContent,
  runCli,
  runFrontmatterCodemod,
  verifySummaryParity,
} from '../src/frontmatter-codemod.ts';
import { hasDisallowedCodePoint } from '../src/frontmatter.ts';
import { type CrossRfcInput, validateCrossRfcs, validateRfcFile } from '../src/rfcs.ts';

const REPO_ROOT = path.resolve(import.meta.dirname, '..', '..', '..');
const CODEMOD_SCRIPT = path.resolve(import.meta.dirname, '..', 'src', 'frontmatter-codemod.ts');
const MANIFEST_PATH = path.resolve(import.meta.dirname, '..', 'frontmatter-manifest.json');
const VALID_TARGETS: ReadonlySet<string> = new Set(['v0.0', 'v0.1', 'v0.2']);

function tempDir(t: TestContext, prefix: string): string {
  const dir = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), prefix)));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true, maxRetries: 5 }));
  return dir;
}

function sha256FromSummaryDirect(raw: string): string {
  const match = /^## Summary(?:\r?\n|$)/m.exec(raw);
  assert.ok(match !== null, 'fixture must contain ## Summary heading');
  return createHash('sha256')
    .update(Buffer.from(raw.slice(match.index), 'utf8'))
    .digest('hex');
}

function hasMarkdownLink(text: string): boolean {
  return /\[[^\]]+\]\([^)]+\)|\[[^\]]+\]\[[^\]]*\]/.test(text);
}

function runCodemodProc(cwd: string, args: readonly string[]): { status: number | null; stdout: string; stderr: string } {
  const env: Record<string, string | undefined> = {};
  for (const [k, v] of Object.entries(process.env)) {
    if (!/^GIT_/i.test(k)) env[k] = v;
  }
  const res = spawnSync(process.execPath, [CODEMOD_SCRIPT, ...args], {
    cwd,
    env,
    encoding: 'utf8',
    maxBuffer: 16 * 1024 * 1024,
  });
  assert.ifError(res.error);
  assert.equal(res.signal, null);
  return { status: res.status, stdout: res.stdout, stderr: res.stderr };
}

const LEGACY_ACCEPTED_MULTI_AUTHOR = [
  '# RFC-0008: Repository, build and release',
  '',
  '- Status: Accepted (2026-12-09, D7141-107)',
  '- Created: 2026-12-09',
  '- Authors: mission 7141-33-repo-rfc for session commander 7141 (Claude',
  '  Code), for the maintainer; v1.1 by mission 7141-38-rfc8-v11; v1.2 by',
  '  mission 7141-46-followups; v1.3 by the session commander; v1.4 by',
  '  mission 7141-51-accept-fixes; v1.5 by mission 7141-54-followups; v1.6',
  '  by mission 7141-55-rfc8-accept',
  '- Supersedes:',
  '- Superseded by:',
  '',
  'Versions:',
  '',
  '- v1.38 (2026-12-28, M1062-005) records governance lifecycle updates.',
  '',
  '## Summary',
  '',
  'Monorepo workspaces, pinned toolchains and deterministic build gates — preserved verbatim.',
  '',
  '## Requirements',
  '',
  '| ID | Requirement (EARS) | Target |',
  '| --- | --- | --- |',
  '| REQ-BLD-001 | Workspaces share one root lockfile (`D7141-057`). [example] | v0.0 |',
  '',
].join('\n');

const LEGACY_COMMA_MULTI_AUTHOR = [
  '# RFC-0000: RFC-lite process',
  '',
  '- Status: Accepted (2026-12-08, D7141-076)',
  '- Created: 2026-12-08',
  '- Authors: session commander 7141 (Claude Code) for the maintainer,',
  '  mission 65ce-29-environment-proof-tag (v1.1), mission',
  '  560b-3-specification-governance (v1.2), mission',
  '  560b-4-engineering-delivery (v1.3), mission',
  '  M8326-017-rfc0000-governance-and-rules (v1.4), mission',
  '  M8326-037-rfc-reviewer-adversarial-redesign (v1.5), mission',
  '  M2ffd-006-rfc0040-governance-lifecycle (v1.6) and mission',
  '  M1062-005-accept-rfcs-0040-0041-0042 (v1.7)',
  '',
  'Versions:',
  '',
  '- v1.7 (2026-12-28, M1062-005) updates RFC process requirements.',
  '',
  '## Summary',
  '',
  'Write testable requirements before code.',
  '',
  '## Requirements',
  '',
  '| ID | Requirement (EARS) | Target |',
  '| --- | --- | --- |',
  '| REQ-GOV-001 | Requirements precede code (`D7141-003`). [example] | v0.0 |',
  '',
].join('\n');

const LEGACY_RFC_0021_CONDITIONAL = [
  '# RFC-0021: Developer experience, development builds and releases',
  '',
  '- Status: Accepted (2026-12-15, D65ce-063, D7141-071)',
  '- Created: 2026-12-13',
  '- Authors: mission 65ce-14-5-write-rfc21 of mission',
  '  65ce-14-dx-dev-environment-and-releases, for Session Commander 65ce',
  '  (Claude Code), for the maintainer',
  '- Supersedes:',
  '- Superseded by:',
  '',
  'Versions:',
  '',
  '- v1.6 (2026-12-22, mission M8326-020-lean-rfc-core-and-remaining) extracts supplements.',
  '',
  '## Summary',
  '',
  'Specifies `npm run dev`, release channels and the repository sources standard.',
  '',
  '## Requirements',
  '',
  '| ID | Requirement (EARS) | Target |',
  '| --- | --- | --- |',
  '| REQ-DEV-001 | Development builds use the app loading path (`D65ce-056`). [example] | v0.0 |',
  '',
].join('\n');

const LEGACY_RFC_0032_REJECTED = [
  '# RFC-0032: Hook — decision-consistency',
  '',
  '- Status: Rejected (2026-12-27, D2ffd-002)',
  '- Created: 2026-12-21',
  '- Authors: mission Mb34e-005-decision-attest-hooks for',
  '  M8326-005-hook-specifications (Antigravity), for the maintainer',
  '- Supersedes:',
  '- Superseded by:',
  '',
  'Versions:',
  '',
  '- v1.2 (2026-12-27, mission M2ffd-006-rfc0040-governance-lifecycle) records Rejected status.',
  '',
  '## Summary',
  '',
  'Specify the rejected decision-consistency hook proposal for historical archive.',
  '',
].join('\n');

const LEGACY_PROPOSED = [
  '# RFC-0022: Shared API policy and budgets',
  '',
  '- Status: Proposed',
  '- Created: 2026-12-21',
  '- Authors: mission M316c-003-rfc0022-api-policy (Antigravity), for the maintainer',
  '- Supersedes:',
  '- Superseded by:',
  '',
  'Versions:',
  '',
  '- v1.1 (2026-12-22, mission M8326-020-lean-rfc-core-and-remaining) moves test cases.',
  '',
  '## Summary',
  '',
  'Specifies shared policy and budgets for metered external AI provider APIs.',
  '',
].join('\n');

const SAMPLE_DECISIONS: ReadonlyMap<string, DecisionHint> = new Map([
  [
    'D65ce-063',
    {
      id: 'D65ce-063',
      date: '2026-12-14',
      decision: 'RFC-0021 is accepted under D7141-071 at v1.1, once v1.1 records D65ce-056 to 062 and passes a compliance check.',
    },
  ],
  [
    'D7141-071',
    {
      id: 'D7141-071',
      date: '2026-12-09',
      decision: 'The commander delegates RFC acceptance to the session commander when an RFC meets RFC-0000.',
    },
  ],
  [
    'D7141-076',
    {
      id: 'D7141-076',
      date: '2026-12-08',
      decision: 'RFC-0000 was accepted on 2026-12-08 by the session commander.',
    },
  ],
  [
    'D7141-107',
    {
      id: 'D7141-107',
      date: '2026-12-09',
      decision: 'RFC-0008 (repository, build and release) v1.9 is accepted.',
    },
  ],
  [
    'D2ffd-002',
    {
      id: 'D2ffd-002',
      date: '2026-12-27',
      decision: 'Keep design principles standalone and reject RFC-0032.',
    },
  ],
]);

test('REQ-GOV-065: migrates legacy RFCs to strict YAML frontmatter with exact ## Summary..EOF SHA-256 parity, RFC-0021 conditional acceptance extraction, Rejected omission, multi-author splitting, planted 1-byte mutation detection, and idempotency', () => {
  // 1. Direct SHA-256 helper checks (LF, CRLF, missing Summary)
  const expected0008Hash = sha256FromSummaryDirect(LEGACY_ACCEPTED_MULTI_AUTHOR);
  assert.equal(hashFromSummary(LEGACY_ACCEPTED_MULTI_AUTHOR), expected0008Hash, 'hashFromSummary must match SHA-256 from ## Summary to EOF');
  assert.equal(hashFromSummary('# No summary\n\nBody only.\n'), null, 'hashFromSummary must return null when ## Summary is absent');

  const crlfFixture = LEGACY_PROPOSED.replaceAll('\n', '\r\n');
  assert.equal(hashFromSummary(crlfFixture), sha256FromSummaryDirect(crlfFixture), 'hashFromSummary must preserve exact bytes on CRLF input');

  // 2. Legacy Accepted RFC with long semicolon-separated multi-author block
  const entry0008: ManifestEntry = {
    description: 'Monorepo workspaces, pinned toolchains, cross-platform scripts, check gates, CI workflows and release artifacts.',
    target: ['v0.0', 'v0.1'],
    requires: ['0000', '0005', '0007'],
  };
  const mig0008 = migrateRfcContent(LEGACY_ACCEPTED_MULTI_AUTHOR, 'rfcs/0008-repository-build-release.md', entry0008, {
    decisions: SAMPLE_DECISIONS,
  });
  assert.equal(mig0008.ok, true, `expected 0008 migration to succeed; got ${mig0008.ok ? 'ok' : mig0008.error}`);
  assert.equal(mig0008.alreadyMigrated, false);
  assert.equal(mig0008.summarySha256Before, expected0008Hash);
  assert.equal(mig0008.summarySha256After, expected0008Hash);

  const parity0008 = verifySummaryParity(LEGACY_ACCEPTED_MULTI_AUTHOR, mig0008.content);
  assert.equal(parity0008.ok, true, 'verifySummaryParity must pass on migrated 0008');
  assert.equal(parity0008.beforeHash, expected0008Hash);
  assert.equal(parity0008.afterHash, expected0008Hash);
  assert.equal(parity0008.firstDiffByteOffset, null);

  const valid0008 = validateRfcFile(mig0008.content, 'rfcs/0008-repository-build-release.md');
  assert.equal(valid0008.ok, true, `migrated 0008 must pass validateRfcFile: ${valid0008.ok ? 'ok' : JSON.stringify(valid0008.diagnostics)}`);
  assert.equal(valid0008.frontmatter.rfc, '0008');
  assert.equal(valid0008.frontmatter.status, 'Accepted');
  assert.equal(valid0008.frontmatter.accepted_date, '2026-12-09');
  assert.equal(valid0008.frontmatter.accepted_by, 'D7141-107');
  assert.equal(valid0008.frontmatter.version, '1.38');
  assert.deepEqual(valid0008.frontmatter.target, ['v0.0', 'v0.1']);
  assert.deepEqual(valid0008.frontmatter.requires, ['0000', '0005', '0007']);
  assert.ok(valid0008.frontmatter.authors.length >= 2, 'semicolon-separated authors must split into multiple items');
  for (const author of valid0008.frontmatter.authors) {
    assert.ok(author.length >= 1 && author.length <= 200, `every split author must be 1..200 chars; got ${author.length}`);
  }

  // 3. Legacy Accepted RFC with long comma-and-"and" multi-author block (RFC-0000 style, no semicolons)
  const entry0000: ManifestEntry = {
    description: 'Write testable requirements before code; propose, accept, amend and trace obligations through implementation and proof.',
    target: ['v0.0'],
    requires: [],
  };
  const mig0000 = migrateRfcContent(LEGACY_COMMA_MULTI_AUTHOR, 'rfcs/0000-rfc-process.md', entry0000, {
    decisions: SAMPLE_DECISIONS,
  });
  assert.equal(mig0000.ok, true, `expected 0000 migration to succeed; got ${mig0000.ok ? 'ok' : mig0000.error}`);
  const valid0000 = validateRfcFile(mig0000.content, 'rfcs/0000-rfc-process.md');
  assert.equal(valid0000.ok, true, `migrated 0000 must pass validateRfcFile: ${valid0000.ok ? 'ok' : JSON.stringify(valid0000.diagnostics)}`);
  assert.ok(valid0000.frontmatter.authors.length >= 2, 'comma-separated long authors list must split into <=200-char items');
  for (const author of valid0000.frontmatter.authors) {
    assert.ok(author.length >= 1 && author.length <= 200, `every RFC-0000 author must be 1..200 chars; got ${author.length}`);
  }
  assert.equal(verifySummaryParity(LEGACY_COMMA_MULTI_AUTHOR, mig0000.content).ok, true);

  // 4. RFC-0021 dual-decision header extracts RFC-specific D65ce-063 and preserves conditional fulfillment date 2026-12-15
  const entry0021: ManifestEntry = {
    description: 'Developer experience, dev build flavour, release candidates and repository sources standard.',
    target: ['v0.0', 'v0.1', 'v0.2'],
    requires: ['0000', '0008'],
  };
  const mig0021 = migrateRfcContent(LEGACY_RFC_0021_CONDITIONAL, 'rfcs/0021-developer-experience-and-releases.md', entry0021, {
    decisions: SAMPLE_DECISIONS,
  });
  assert.equal(mig0021.ok, true, `expected 0021 migration to succeed; got ${mig0021.ok ? 'ok' : mig0021.error}`);
  const valid0021 = validateRfcFile(mig0021.content, 'rfcs/0021-developer-experience-and-releases.md');
  assert.equal(valid0021.ok, true, `migrated 0021 must pass validateRfcFile: ${valid0021.ok ? 'ok' : JSON.stringify(valid0021.diagnostics)}`);
  assert.equal(valid0021.frontmatter.status, 'Accepted');
  assert.equal(valid0021.frontmatter.accepted_date, '2026-12-15', 'must preserve conditional fulfillment date 2026-12-15 >= 2026-12-14');
  assert.equal(valid0021.frontmatter.accepted_by, 'D65ce-063', 'must select RFC-specific D65ce-063 over generic delegation D7141-071');
  assert.equal(verifySummaryParity(LEGACY_RFC_0021_CONDITIONAL, mig0021.content).ok, true);

  // 5. Rejected RFC-0032 omits both accepted_date and accepted_by despite parenthetical rejection metadata
  const entry0032: ManifestEntry = {
    description: 'Rejected single-purpose decision-consistency hook proposal for reciprocal decisions and principles reminders.',
    target: ['v0.1'],
    requires: ['0005', '0017'],
  };
  const mig0032 = migrateRfcContent(LEGACY_RFC_0032_REJECTED, 'rfcs/0032-hook-decision-consistency.md', entry0032, {
    decisions: SAMPLE_DECISIONS,
  });
  assert.equal(mig0032.ok, true, `expected 0032 migration to succeed; got ${mig0032.ok ? 'ok' : mig0032.error}`);
  const valid0032 = validateRfcFile(mig0032.content, 'rfcs/0032-hook-decision-consistency.md');
  assert.equal(valid0032.ok, true, `migrated 0032 must pass validateRfcFile: ${valid0032.ok ? 'ok' : JSON.stringify(valid0032.diagnostics)}`);
  assert.equal(valid0032.frontmatter.status, 'Rejected');
  assert.equal(valid0032.frontmatter.accepted_date, undefined, 'Rejected RFC must omit accepted_date');
  assert.equal(valid0032.frontmatter.accepted_by, undefined, 'Rejected RFC must omit accepted_by');
  assert.equal(verifySummaryParity(LEGACY_RFC_0032_REJECTED, mig0032.content).ok, true);

  // 6. Proposed RFC omits accepted_date and accepted_by
  const entry0022: ManifestEntry = {
    description: 'Shared engineering policy for metered external AI APIs, monthly planning caps and per-operation cost checks.',
    target: ['v0.0'],
    requires: ['0000', '0005', '0008', '0014'],
  };
  const mig0022 = migrateRfcContent(LEGACY_PROPOSED, 'rfcs/0022-api-policy-and-budgets.md', entry0022, {
    decisions: SAMPLE_DECISIONS,
  });
  assert.equal(mig0022.ok, true, `expected 0022 migration to succeed; got ${mig0022.ok ? 'ok' : mig0022.error}`);
  const valid0022 = validateRfcFile(mig0022.content, 'rfcs/0022-api-policy-and-budgets.md');
  assert.equal(valid0022.ok, true);
  assert.equal(valid0022.frontmatter.status, 'Proposed');
  assert.equal(valid0022.frontmatter.accepted_date, undefined);
  assert.equal(valid0022.frontmatter.accepted_by, undefined);
  assert.equal(verifySummaryParity(LEGACY_PROPOSED, mig0022.content).ok, true);

  // 7. Planted 1-byte mutation negative control fails parity naming exact byte offset
  const mutatedAfter = mig0008.content.replace('preserved verbatim.', 'preserved verbat1m.');
  assert.notEqual(mutatedAfter, mig0008.content);
  const badParity = verifySummaryParity(LEGACY_ACCEPTED_MULTI_AUTHOR, mutatedAfter);
  assert.equal(badParity.ok, false, 'planted 1-byte mutation after ## Summary must fail parity check');
  assert.notEqual(badParity.beforeHash, badParity.afterHash);
  assert.equal(typeof badParity.firstDiffByteOffset, 'number');
  const expectedDiffOffset = Buffer.byteLength(
    LEGACY_ACCEPTED_MULTI_AUTHOR.slice(LEGACY_ACCEPTED_MULTI_AUTHOR.indexOf('## Summary'), LEGACY_ACCEPTED_MULTI_AUTHOR.indexOf('im.')),
    'utf8',
  );
  assert.equal(badParity.firstDiffByteOffset, expectedDiffOffset, 'firstDiffByteOffset must pinpoint the exact mutated byte from ## Summary');

  // 8. Idempotency: re-running migrateRfcContent on already-migrated YAML returns byte-identical content
  const rerun0008 = migrateRfcContent(mig0008.content, 'rfcs/0008-repository-build-release.md', entry0008, {
    decisions: SAMPLE_DECISIONS,
  });
  assert.equal(rerun0008.ok, true);
  assert.equal(rerun0008.alreadyMigrated, true);
  assert.equal(rerun0008.content, mig0008.content, 're-running codemod on already-migrated YAML must be byte-identical');
  assert.equal(rerun0008.summarySha256Before, expected0008Hash);
  assert.equal(rerun0008.summarySha256After, expected0008Hash);

  // 9. Negative control: legacy document missing ## Summary fails cleanly
  const missingSummary = migrateRfcContent('# RFC-0099: Broken\n\n- Status: Proposed\n\nNo summary section.\n', 'rfcs/0099-broken.md', entry0000);
  assert.equal(missingSummary.ok, false, 'RFC missing ## Summary must fail migration cleanly');
  assert.ok(missingSummary.error.length > 0);
});

test('REQ-GOV-065 environment: CLI migrates a disposable repository copy verifying exact ## Summary..EOF SHA-256 parity and idempotency, and all 42 live rfcs/NNNN-*.md match strict YAML frontmatter and frontmatter-manifest.json', (t) => {
  // Part A: Disposable repository copy migrated via real CLI subprocess (TST-7)
  const tmpRepo = tempDir(t, 'viewsesh-codemod-env-');
  const rfcsDir = path.join(tmpRepo, 'rfcs');
  const docsDir = path.join(tmpRepo, 'docs');
  fs.mkdirSync(rfcsDir, { recursive: true });
  fs.mkdirSync(docsDir, { recursive: true });

  const fixtureRfcs: Record<string, string> = {
    '0000-rfc-process.md': LEGACY_COMMA_MULTI_AUTHOR,
    '0008-repository-build-release.md': LEGACY_ACCEPTED_MULTI_AUTHOR,
    '0021-developer-experience-and-releases.md': LEGACY_RFC_0021_CONDITIONAL,
    '0032-hook-decision-consistency.md': LEGACY_RFC_0032_REJECTED,
  };
  const preHashes = new Map<string, string>();
  for (const [name, content] of Object.entries(fixtureRfcs)) {
    fs.writeFileSync(path.join(rfcsDir, name), content, 'utf8');
    preHashes.set(name, sha256FromSummaryDirect(content));
  }

  fs.writeFileSync(
    path.join(docsDir, 'decisions.md'),
    [
      '# viewsesh decision log',
      '',
      '| ID | Decision | Date | By | Source | rationale | superseded_by |',
      '| --- | --- | --- | --- | --- | --- | --- |',
      '| D7141-071 | The commander delegates RFC acceptance to the session commander. | 2026-12-09 | commander | log | | |',
      '| D7141-076 | RFC-0000 was accepted on 2026-12-08 by the session commander. | 2026-12-08 | session commander 7141 | log | | |',
      '| D7141-107 | RFC-0008 (repository, build and release) v1.9 is accepted. | 2026-12-09 | session commander 7141 | log | | |',
      '| D65ce-063 | RFC-0021 is accepted under D7141-071 at v1.1, once v1.1 records D65ce-056 to 062. | 2026-12-14 | session commander 65ce | log | | |',
      '| D2ffd-002 | Keep design principles standalone and reject RFC-0032. | 2026-12-27 | commander | log | Eliminates two-file citation churn cleanly. | |',
      '',
    ].join('\n'),
    'utf8',
  );

  const tmpManifestPath = path.join(tmpRepo, 'manifest.json');
  const tmpManifest: FrontmatterManifest = {
    schemaVersion: 1,
    rfcs: {
      '0000': {
        description: 'Write testable requirements before code; propose, accept, amend and trace obligations through implementation and proof.',
        target: ['v0.0'],
        requires: [],
      },
      '0008': {
        description: 'Monorepo workspaces, pinned toolchains, cross-platform scripts, check gates, CI workflows and release artifacts.',
        target: ['v0.0', 'v0.1'],
        requires: ['0000'],
      },
      '0021': {
        description: 'Developer experience, dev build flavour, release candidates and repository sources standard.',
        target: ['v0.0', 'v0.1', 'v0.2'],
        requires: ['0000', '0008'],
      },
      '0032': {
        description: 'Rejected single-purpose decision-consistency hook proposal for reciprocal decisions and principles reminders.',
        target: ['v0.1'],
        requires: ['0000'],
      },
    },
  };
  fs.writeFileSync(tmpManifestPath, `${JSON.stringify(tmpManifest, null, 2)}\n`, 'utf8');

  // Dry-run succeeds without mutating any RFC file on disk
  const dryProc = runCodemodProc(tmpRepo, ['--root', tmpRepo, '--manifest', tmpManifestPath, '--dry-run']);
  assert.equal(dryProc.status, 0, `--dry-run CLI must exit 0; stderr=${dryProc.stderr}`);
  for (const [name, original] of Object.entries(fixtureRfcs)) {
    assert.equal(fs.readFileSync(path.join(rfcsDir, name), 'utf8'), original, `--dry-run must leave ${name} unchanged`);
  }

  // Real migration pass via subprocess CLI
  const migProc = runCodemodProc(tmpRepo, ['--root', tmpRepo, '--manifest', tmpManifestPath]);
  assert.equal(migProc.status, 0, `migration CLI must exit 0; stderr=${migProc.stderr}`);

  const crossInputs: CrossRfcInput[] = [];
  const postRun1Bytes = new Map<string, Buffer>();
  for (const name of Object.keys(fixtureRfcs)) {
    const abs = path.join(rfcsDir, name);
    const buf = fs.readFileSync(abs);
    postRun1Bytes.set(name, buf);
    const text = buf.toString('utf8');
    assert.equal(sha256FromSummaryDirect(text), preHashes.get(name), `${name} must preserve exact SHA-256 from ## Summary to EOF`);
    const v = validateRfcFile(buf, `rfcs/${name}`);
    assert.equal(v.ok, true, `${name} must pass validateRfcFile: ${v.ok ? 'ok' : JSON.stringify(v.diagnostics)}`);
    crossInputs.push({ file: `rfcs/${name}`, frontmatter: v.frontmatter });
    if (name.startsWith('0021-')) {
      assert.equal(v.frontmatter.accepted_date, '2026-12-15');
      assert.equal(v.frontmatter.accepted_by, 'D65ce-063');
    }
    if (name.startsWith('0032-')) {
      assert.equal(v.frontmatter.status, 'Rejected');
      assert.equal(v.frontmatter.accepted_date, undefined);
      assert.equal(v.frontmatter.accepted_by, undefined);
    }
  }
  const crossRes = validateCrossRfcs(crossInputs);
  assert.equal(crossRes.ok, true, `disposable cross-RFC checks must pass: ${JSON.stringify(crossRes.diagnostics)}`);

  // Idempotency pass via CLI (write mode + --check mode)
  const rerunProc = runCodemodProc(tmpRepo, ['--root', tmpRepo, '--manifest', tmpManifestPath]);
  assert.equal(rerunProc.status, 0, `second CLI run must exit 0; stderr=${rerunProc.stderr}`);
  for (const [name, expectedBuf] of postRun1Bytes.entries()) {
    assert.equal(fs.readFileSync(path.join(rfcsDir, name)).equals(expectedBuf), true, `${name} must be byte-identical on idempotent second run`);
  }
  const checkProc = runCodemodProc(tmpRepo, ['--root', tmpRepo, '--manifest', tmpManifestPath, '--check']);
  assert.equal(checkProc.status, 0, `--check CLI on migrated repo must exit 0; stderr=${checkProc.stderr}`);

  // In-process runFrontmatterCodemod check mode agrees
  const apiCheck = runFrontmatterCodemod({ root: tmpRepo, manifestPath: tmpManifestPath, check: true });
  assert.equal(apiCheck.ok, true, `runFrontmatterCodemod --check must succeed: ${apiCheck.stderr}`);
  assert.equal(apiCheck.exitCode, 0);
  assert.equal(apiCheck.files.length, 4);
  for (const f of apiCheck.files) {
    assert.equal(f.status, 'already-migrated');
    assert.equal(f.parityOk, true);
  }

  // Part B: Reviewed 42-RFC manifest and live repository YAML frontmatter invariants
  assert.equal(fs.existsSync(MANIFEST_PATH), true, 'tools/governance/frontmatter-manifest.json must exist');
  const manifest = JSON.parse(fs.readFileSync(MANIFEST_PATH, 'utf8')) as FrontmatterManifest;
  assert.equal(manifest.schemaVersion, 1, 'manifest schemaVersion must be 1');
  const manifestKeys = Object.keys(manifest.rfcs);
  assert.equal(manifestKeys.length, 42, `expected 42 RFC entries in frontmatter-manifest.json; got ${manifestKeys.length}`);
  assert.deepEqual(
    manifestKeys,
    [...manifestKeys].sort((a, b) => (a < b ? -1 : a > b ? 1 : 0)),
    'manifest rfcs keys must be sorted in ascending order',
  );

  // Validate every manifest entry's constraints (length, links, angle brackets, pipes, disallowed chars, targets, DAG acyclicity)
  const manifestSet = new Set(manifestKeys);
  for (const [rfcNum, entry] of Object.entries(manifest.rfcs)) {
    assert.match(rfcNum, /^\d{4}$/, `manifest key ${rfcNum} must be 4 digits`);
    assert.ok(entry.description.length >= 10 && entry.description.length <= 250, `RFC-${rfcNum} description length must be 10..250`);
    assert.equal(hasMarkdownLink(entry.description), false, `RFC-${rfcNum} description must contain zero Markdown links`);
    assert.equal(entry.description.includes('<') || entry.description.includes('>'), false, `RFC-${rfcNum} description must contain zero < or >`);
    assert.equal(entry.description.includes('|'), false, `RFC-${rfcNum} description must contain zero pipe characters`);
    assert.equal(hasDisallowedCodePoint(entry.description), false, `RFC-${rfcNum} description must contain zero disallowed code points`);
    assert.ok(Array.isArray(entry.target) && entry.target.length > 0, `RFC-${rfcNum} target must be a non-empty array`);
    assert.equal(new Set(entry.target).size, entry.target.length, `RFC-${rfcNum} target must have no duplicates`);
    for (const tv of entry.target) {
      assert.equal(VALID_TARGETS.has(tv), true, `RFC-${rfcNum} target token "${tv}" must be v0.0, v0.1, or v0.2`);
    }
    assert.equal(new Set(entry.requires).size, entry.requires.length, `RFC-${rfcNum} requires must have no duplicates`);
    assert.deepEqual(
      entry.requires,
      [...entry.requires].sort((a, b) => (a < b ? -1 : a > b ? 1 : 0)),
      `RFC-${rfcNum} requires must be sorted`,
    );
    for (const dep of entry.requires) {
      assert.notEqual(dep, rfcNum, `RFC-${rfcNum} requires must not self-loop`);
      assert.equal(manifestSet.has(dep), true, `RFC-${rfcNum} requires target "${dep}" must exist in manifest`);
    }
  }

  // Validate all live rfcs/NNNN-*.md on disk parse strictly as YAML frontmatter and satisfy cross-RFC invariants
  const liveRfcFiles = fs
    .readdirSync(path.join(REPO_ROOT, 'rfcs'))
    .filter((f) => /^\d{4}-.+\.md$/.test(f))
    .sort();
  assert.ok(liveRfcFiles.length >= 42, `expected at least 42 live RFC files; got ${liveRfcFiles.length}`);

  const liveCross: CrossRfcInput[] = [];
  const liveByNum = new Map<string, CrossRfcInput>();
  for (const name of liveRfcFiles) {
    const buf = fs.readFileSync(path.join(REPO_ROOT, 'rfcs', name));
    const v = validateRfcFile(buf, `rfcs/${name}`);
    assert.equal(v.ok, true, `live rfcs/${name} must parse strictly as YAML frontmatter: ${v.ok ? 'ok' : JSON.stringify(v.diagnostics)}`);
    const item: CrossRfcInput = { file: `rfcs/${name}`, frontmatter: v.frontmatter };
    liveCross.push(item);
    liveByNum.set(v.frontmatter.rfc, item);
  }
  const liveCrossRes = validateCrossRfcs(liveCross);
  assert.equal(liveCrossRes.ok, true, `live cross-RFC validation must pass: ${JSON.stringify(liveCrossRes.diagnostics)}`);

  // Every manifest RFC exists live on disk and satisfies Accepted/Implemented maturity monotonicity
  for (const [rfcNum, entry] of Object.entries(manifest.rfcs)) {
    const live = liveByNum.get(rfcNum);
    assert.ok(live !== undefined, `manifest RFC-${rfcNum} must exist in live rfcs/`);
    assert.equal(live.frontmatter.description, entry.description, `live RFC-${rfcNum} description must match frontmatter-manifest.json`);
    assert.deepEqual(live.frontmatter.target, entry.target, `live RFC-${rfcNum} target must match frontmatter-manifest.json`);
    assert.deepEqual(live.frontmatter.requires, entry.requires, `live RFC-${rfcNum} requires must match frontmatter-manifest.json`);
    if (live.frontmatter.status === 'Accepted' || live.frontmatter.status === 'Implemented') {
      for (const dep of live.frontmatter.requires) {
        const depLive = liveByNum.get(dep);
        assert.ok(depLive !== undefined);
        assert.ok(
          depLive.frontmatter.status === 'Accepted' || depLive.frontmatter.status === 'Implemented',
          `Accepted RFC-${rfcNum} must not require non-Accepted RFC-${dep} (${depLive.frontmatter.status})`,
        );
      }
    }
  }

  // Live rfcs/TEMPLATE.md starts with strict YAML frontmatter block
  const templateRaw = fs.readFileSync(path.join(REPO_ROOT, 'rfcs', 'TEMPLATE.md'), 'utf8');
  assert.match(templateRaw, /^---\r?\n[\s\S]+?\r?\n---\r?\n\r?\n# RFC-NNNN:/, 'rfcs/TEMPLATE.md must start with a YAML frontmatter block');

  // CLI --check on the live repository exits 0
  let liveOut = '';
  let liveErr = '';
  const liveCliCode = runCli(['--check', '--root', REPO_ROOT], {
    stdout: (s) => {
      liveOut += s;
    },
    stderr: (s) => {
      liveErr += s;
    },
  });
  assert.equal(liveCliCode, 0, `runCli --check on live repo must exit 0; stdout=${liveOut} stderr=${liveErr}`);
});

test('REQ-GOV-070: package.json check wires governance:sync before agents:sync, ci.yml guard runs governance:sync and trace, and harness-eval.yml watches governance paths', () => {
  const pkg = JSON.parse(fs.readFileSync(path.join(REPO_ROOT, 'package.json'), 'utf8')) as {
    scripts?: Record<string, string>;
  };
  const scripts = pkg.scripts ?? {};
  assert.equal(scripts['governance:sync'], 'node tools/governance/src/governance-sync.ts');
  assert.equal(scripts.trace, 'node tools/governance/src/trace.ts');
  assert.equal(scripts.rfc, 'node tools/governance/src/rfc-reader.ts');

  const checkScript = scripts.check ?? '';
  const govIdx = checkScript.indexOf('npm run governance:sync -- --check');
  const agentsIdx = checkScript.indexOf('npm run agents:sync -- --check');
  const traceIdx = checkScript.indexOf('npm run trace -- --check');
  assert.ok(govIdx !== -1, `package.json scripts.check must invoke "npm run governance:sync -- --check"; got: ${checkScript}`);
  assert.ok(agentsIdx !== -1, `package.json scripts.check must invoke "npm run agents:sync -- --check"; got: ${checkScript}`);
  assert.ok(traceIdx !== -1, `package.json scripts.check must invoke "npm run trace -- --check"; got: ${checkScript}`);
  assert.ok(govIdx < agentsIdx, 'package.json scripts.check must run governance:sync -- --check ahead of agents:sync -- --check');

  const ciYml = fs.readFileSync(path.join(REPO_ROOT, '.github', 'workflows', 'ci.yml'), 'utf8');
  const guardStart = ciYml.indexOf('\n  guard:\n');
  const testStart = ciYml.indexOf('\n  test:\n', guardStart);
  assert.ok(guardStart !== -1 && testStart > guardStart, 'ci.yml must define guard job before test job');
  const guardSection = ciYml.slice(guardStart, testStart);
  assert.ok(guardSection.includes('npm run governance:sync -- --check'), 'ci.yml guard job must run npm run governance:sync -- --check');
  assert.ok(guardSection.includes('npm run trace -- --check'), 'ci.yml guard job must run npm run trace -- --check');
  assert.match(ciYml, /needs:\s*\[[^\]]*\bguard\b[^\]]*\]/, 'ci.yml ci-ok must retain guard in needs');

  const harnessEvalYml = fs.readFileSync(path.join(REPO_ROOT, '.github', 'workflows', 'harness-eval.yml'), 'utf8');
  assert.ok(harnessEvalYml.includes('tools/governance/**'), 'harness-eval.yml on.push.paths must watch tools/governance/**');
  assert.ok(harnessEvalYml.includes('docs/engineering/active-decisions.md'), 'harness-eval.yml on.push.paths must watch docs/engineering/active-decisions.md');
});
