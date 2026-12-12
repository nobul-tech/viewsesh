// Tests for tools/repo-check threat-table checks (RFC-0004 REQ-SEC-150, REQ-SEC-159).

import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { TestContext } from 'node:test';
import { checkThreatTable, runCli } from '../src/threat-table.ts';
import type { CliIo } from '../src/threat-table.ts';
import { REPO_ROOT, assertChecked, assertFinding, fixtureRepo } from './fixture-repo.ts';
import type { Tree } from './fixture-repo.ts';

const REQ_UNMAPPED = 'REQ-SEC-150';
const REQ_UNMITIGATED = 'REQ-SEC-159';
const RFC4_PATH = 'rfcs/0004-threat-model.md';
const RFC1_PATH = 'rfcs/0001-arch.md';

function rfc4Doc(threatRows: readonly string[], withThreats = true): string {
  const lines = [
    '# RFC-0004: Threat model',
    '',
    '## Requirements',
    '| ID | Requirement (EARS) |',
    '| ---- | -------------------- |',
    '| REQ-SEC-150 | Unmapped REQ-SEC fails CI. [example] |',
    '| REQ-SEC-159 | Unmitigated threat fails CI. [example] |',
    '',
    '## Design',
  ];
  if (withThreats) {
    lines.push(
      '### Threats',
      '| ID | Threat | STRIDE | Requirements | Residual risk |',
      '| ---- | -------- | -------- | -------------- | --------------- |',
      ...threatRows,
    );
  }
  return `${lines.join('\n')}\n`;
}

function rfc1Doc(reqRows: readonly string[], extra = ''): string {
  return ['# RFC-0001: Architecture', '', '## Requirements', '| ID | Requirement (EARS) |', '| --- | --- |', ...reqRows, '', extra].join('\n');
}

function validTree(): Tree {
  const fenced = ['```markdown', '| ID | Requirement (EARS) |', '| --- | --- |', '| REQ-SEC-999 | Example inside fence must be ignored. |', '```'].join('\n');
  return {
    [RFC4_PATH]: rfc4Doc([
      '| T0 | Unmodelled defence or threat | all | REQ-SEC-150, 159 | none |',
      '| T1 | Script injection | T, E | REQ-SEC-001, 004, REQ-UI-007, 057 | documented parser flaw |',
    ]),
    [RFC1_PATH]: rfc1Doc(['| REQ-SEC-001 | Escape HTML. [property] |', '| REQ-SEC-004 | Block remote images. [example] |'], fenced),
  };
}

function captureCli(argv: readonly string[]): { code: number; stdout: string; stderr: string } {
  let stdout = '';
  let stderr = '';
  const io: CliIo = {
    stdout: (text) => {
      stdout += text;
    },
    stderr: (text) => {
      stderr += text;
    },
  };
  return { code: runCli(argv, io), stdout, stderr };
}

function repo(t: TestContext, overrides: Tree = {}): string {
  return fixtureRepo(t, { ...validTree(), ...overrides });
}

test('REQ-SEC-150 valid RFCs with mapped REQ-SEC IDs, shorthand expansion and fenced example pass', (t) => {
  const r = checkThreatTable(repo(t));
  assert.deepEqual(r.findings, []);
  assertChecked(r, [RFC1_PATH, RFC4_PATH]);
});

test('REQ-SEC-150 unmapped non-superseded REQ-SEC fails naming ID, file and remediation', (t) => {
  const root = repo(t, {
    [RFC1_PATH]: rfc1Doc(['| REQ-SEC-001 | Escape HTML. |', '| REQ-SEC-004 | Block images. |', '| REQ-SEC-005 | Unmapped defence. |']),
  });
  assertFinding(checkThreatTable(root), REQ_UNMAPPED, RFC1_PATH, 'REQ-SEC-005', RFC4_PATH);
});

test('REQ-SEC-150 superseded REQ-SEC requirements pass unmapped case-insensitively', (t) => {
  const root = repo(t, {
    [RFC1_PATH]: rfc1Doc([
      '| REQ-SEC-001 | Escape HTML. |',
      '| REQ-SEC-004 | Block images. |',
      '| REQ-SEC-009 | superseded by REQ-SEC-001. Old rule. |',
      '| REQ-SEC-010 | Superseded by REQ-SEC-004 (v1.2). Old rule. |',
    ]),
  });
  assert.deepEqual(checkThreatTable(root).findings, []);
});

test('REQ-SEC-150 shorthand expansion does not leak across semicolons, prose or area switches', (t) => {
  const root = repo(t, {
    [RFC1_PATH]: rfc1Doc([
      '| REQ-SEC-001 | Mapped. |',
      '| REQ-SEC-004 | Mapped. |',
      '| REQ-SEC-005 | Must not match after semicolon. |',
      '| REQ-SEC-006 | Must not match after prose. |',
      '| REQ-SEC-057 | Must not match after REQ-UI switch. |',
    ]),
    [RFC4_PATH]: rfc4Doc([
      '| T0 | Coverage | all | REQ-SEC-150, 159 | none |',
      '| T1 | Semicolon boundary | T | REQ-SEC-001; 005 | documented risk |',
      '| T2 | Prose boundary | T | REQ-SEC-004, see note, 006 | documented risk |',
      '| T3 | Area switch boundary | T | REQ-SEC-001, REQ-UI-007, 057 | documented risk |',
    ]),
  });
  const r = checkThreatTable(root);
  assertFinding(r, REQ_UNMAPPED, RFC1_PATH, 'REQ-SEC-005');
  assertFinding(r, REQ_UNMAPPED, RFC1_PATH, 'REQ-SEC-006');
  assertFinding(r, REQ_UNMAPPED, RFC1_PATH, 'REQ-SEC-057');
  assert.equal(r.findings.length, 3);
});

test('REQ-SEC-150 tolerates CRLF line endings and ignores non-RFC markdown files', (t) => {
  const base = validTree();
  const root = fixtureRepo(t, {
    [RFC4_PATH]: (base[RFC4_PATH] as string).replaceAll('\n', '\r\n'),
    [RFC1_PATH]: (base[RFC1_PATH] as string).replaceAll('\n', '\r\n'),
    'rfcs/README.md': rfc1Doc(['| REQ-SEC-888 | Non-RFC doc table must be ignored. |']),
  });
  const r = checkThreatTable(root);
  assert.deepEqual(r.findings, []);
  assert.equal(r.checked.includes('rfcs/README.md'), false);
});

test('REQ-SEC-150 missing rfcs/0004-threat-model.md fails with actionable finding', (t) => {
  const root = fixtureRepo(t, { [RFC1_PATH]: rfc1Doc(['| REQ-SEC-001 | Escape HTML. |']) });
  assertFinding(checkThreatTable(root), REQ_UNMAPPED, RFC4_PATH, 'missing');
});

test('REQ-SEC-159 threat row with substantive residual risk and no requirements passes', (t) => {
  const root = repo(t, {
    [RFC4_PATH]: rfc4Doc([
      '| T0 | Coverage | all | REQ-SEC-150, 159 | none |',
      '| T1 | Script injection | T | REQ-SEC-001, 004 | documented parser flaw |',
      '| T2 | Accepted external threat | I | none | accepted risk: documented outside product boundary |',
    ]),
  });
  assert.deepEqual(checkThreatTable(root).findings, []);
});

test('REQ-SEC-159 threat rows with no valid requirement and empty or placeholder residual risk fail', (t) => {
  const root = repo(t, {
    [RFC4_PATH]: rfc4Doc([
      '| T0 | Coverage | all | REQ-SEC-150, 159 | none |',
      '| T1 | Script injection | T | REQ-SEC-001, 004 | documented parser flaw |',
      '| T10 | Empty risk | I |  |  |',
      '| T11 | None risk | I | none | none |',
      '| T12 | None known risk | I | review before merge (D7141-016) | None known |',
      '| T13 | NA risk | I | REQ-123 | N/A |',
      '| T14 | Hyphen risk | I | - | - |',
      '| T15 | Em-dash risk | I | — | — |',
      '| T16 | En-dash risk | I | – | – |',
      '| T17 | Nil risk | I | nil | nil |',
    ]),
  });
  const r = checkThreatTable(root);
  assert.equal(r.findings.length, 8);
  for (const id of ['T10', 'T11', 'T12', 'T13', 'T14', 'T15', 'T16', 'T17']) assertFinding(r, REQ_UNMITIGATED, RFC4_PATH, id);
});

test('REQ-SEC-159 missing Design Threats table fails with actionable finding', (t) => {
  const root = repo(t, { [RFC4_PATH]: rfc4Doc([], false) });
  assertFinding(checkThreatTable(root), REQ_UNMITIGATED, RFC4_PATH, 'Threats');
});

test('REQ-SEC-150 REQ-SEC-159 CLI handles --help, --root clean/dirty and invalid usage', (t) => {
  const help = captureCli(['--help']);
  assert.equal(help.code, 0);
  assert.match(help.stdout, /--root/);

  const clean = captureCli(['--root', repo(t)]);
  assert.equal(clean.code, 0);
  assert.match(clean.stdout, /OK/);

  const dirtyRoot = repo(t, { [RFC1_PATH]: rfc1Doc(['| REQ-SEC-001 | Mapped. |', '| REQ-SEC-004 | Mapped. |', '| REQ-SEC-099 | Unmapped. |']) });
  const dirty = captureCli(['--root', dirtyRoot]);
  assert.equal(dirty.code, 1);
  assert.match(dirty.stderr, /REQ-SEC-150/);
  assert.match(dirty.stderr, /REQ-SEC-099/);

  const badFlag = captureCli(['--unknown']);
  assert.equal(badFlag.code, 2);
  assert.match(badFlag.stderr, /--unknown/);

  const missingVal = captureCli(['--root']);
  assert.equal(missingVal.code, 2);
  assert.match(missingVal.stderr, /--root/);
});

test('REQ-SEC-150 REQ-SEC-159 real repository passes threat-table checks', () => {
  const r = checkThreatTable(REPO_ROOT);
  assert.deepEqual(r.findings, []);
  assertChecked(r, [RFC4_PATH]);
  assert.ok(r.checked.length >= 16);
});
