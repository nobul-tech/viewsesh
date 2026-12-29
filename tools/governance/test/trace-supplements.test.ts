// RFC-0036 v1.1 (REQ-RDR-013, D8326-004, D8326-010). Exercise tools/governance/src/trace.ts CLI against companion supplements.
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test, { type TestContext } from 'node:test';

const repoRoot = path.resolve(import.meta.dirname, '../../..');
const traceCli = path.join(repoRoot, 'tools/governance/src/trace.ts');

const DEFAULT_README = ['# RFCs', '', '## Requirement ID ranges', '', '| Range | RFC |', '| --- | --- |', '| `REQ-TST-001` and up | 0001 |', ''].join('\n');

const SAMPLE_RFC = [
  '# RFC-0001: Sample',
  '',
  '- Status: Accepted',
  '',
  '| ID | Requirement (EARS) |',
  '| --- | --- |',
  '| REQ-TST-001 | The tool shall work. |',
  '',
].join('\n');

function writeRel(root: string, rel: string, content: string): void {
  const abs = path.join(root, ...rel.split('/'));
  fs.mkdirSync(path.dirname(abs), { recursive: true });
  fs.writeFileSync(abs, content, 'utf8');
}

function runTraceCli(args: string[]) {
  const result = spawnSync(process.execPath, [traceCli, ...args], { encoding: 'utf8', maxBuffer: 8 * 1024 * 1024 });
  assert.ifError(result.error);
  assert.equal(result.signal, null);
  return { status: result.status, stdout: result.stdout, stderr: result.stderr };
}

function makeCleanRepo(t: TestContext): string {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'viewsesh-trace-supplements-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true, maxRetries: 5 }));

  writeRel(dir, 'package.json', JSON.stringify({ name: '@test/repo', private: true, workspaces: ['tools/*'] }, null, 2) + '\n');
  writeRel(dir, 'rfcs/README.md', DEFAULT_README);
  writeRel(dir, 'rfcs/0001-sample.md', SAMPLE_RFC);
  writeRel(dir, 'tools/sample/package.json', '{"name":"@test/sample","private":true}\n');
  writeRel(dir, 'tools/sample/test/sample.test.ts', "test('REQ-TST-001 baseline', () => {});\n");

  const init = runTraceCli(['--root', dir]);
  assert.equal(init.status, 0, `baseline trace generation failed: ${init.stderr}`);
  return dir;
}

test('REQ-RDR-013 environment: trace --check fails nonzero with REQ-RDR-013, file, line and Action when a companion supplement contains a normative requirement table', (t) => {
  const dir = makeCleanRepo(t);
  const supplement = [
    '# RFC-0001 Reference',
    '',
    '## REF-0001-01 Stray normative table',
    '',
    '| ID | Requirement (EARS) |',
    '| --- | --- |',
    '| REQ-TST-002 | Normative requirement must not live in a supplement. |',
    '',
  ].join('\n');
  writeRel(dir, 'docs/engineering/rfcs/0001-sample-reference.md', supplement);

  const check = runTraceCli(['--root', dir, '--check']);
  assert.ok(check.status !== null && check.status > 0, `expected nonzero exit, got ${check.status}`);
  assert.match(check.stderr, /REQ-RDR-013/);
  assert.match(check.stderr, /docs\/engineering\/rfcs\/0001-sample-reference\.md/);
  assert.match(check.stderr, /:5\b|line 5\b/);
  assert.match(check.stderr, /Action:/);

  const writeMode = runTraceCli(['--root', dir]);
  assert.ok(writeMode.status !== null && writeMode.status > 0, `expected nonzero exit in write mode, got ${writeMode.status}`);
  assert.match(writeMode.stderr, /REQ-RDR-013/);
});

test('REQ-RDR-013 environment: trace --check fails nonzero with REQ-RDR-013, file, line and Action when a companion supplement contains a table row whose first cell is a REQ-ID', (t) => {
  const dir = makeCleanRepo(t);
  const supplement = [
    '# RFC-0001 Test plan',
    '',
    '## TP-0001-01 Misplaced requirement row',
    '',
    '| Item | Notes |',
    '| --- | --- |',
    '| REQ-TST-001 | First-column REQ-ID row is forbidden in supplements. |',
    '',
  ].join('\n');
  writeRel(dir, 'docs/engineering/rfcs/0001-sample-test-plan.md', supplement);

  const check = runTraceCli(['--root', dir, '--check']);
  assert.ok(check.status !== null && check.status > 0, `expected nonzero exit, got ${check.status}`);
  assert.match(check.stderr, /REQ-RDR-013/);
  assert.match(check.stderr, /docs\/engineering\/rfcs\/0001-sample-test-plan\.md/);
  assert.match(check.stderr, /:7\b|line 7\b/);
  assert.match(check.stderr, /Action:/);
});

test('REQ-RDR-013 environment: trace --check passes when companion supplements contain prose REQ mentions, fenced code blocks and non-first-column citation tables', (t) => {
  const dir = makeCleanRepo(t);
  const cleanSupplement = [
    '# RFC-0001 Reference',
    '',
    '## REF-0001-01 Non-normative citations',
    '',
    'This prose mentions REQ-TST-001 and `REQ-TST-002` for traceability only.',
    '',
    '```markdown',
    '| ID | Requirement (EARS) |',
    '| --- | --- |',
    '| REQ-TST-001 | Inside backtick fence; must be ignored. |',
    '```',
    '',
    '~~~text',
    '| REQ-TST-001 | Inside tilde fence; must be ignored. |',
    '~~~',
    '',
    '| Field | Rule | Requirement |',
    '| --- | --- | --- |',
    '| status | Required field | REQ-TST-001 |',
    '| mode | Optional flag | `REQ-TST-001` |',
    '',
  ].join('\n');
  writeRel(dir, 'docs/engineering/rfcs/0001-sample-reference.md', cleanSupplement);

  const check = runTraceCli(['--root', dir, '--check']);
  assert.equal(check.status, 0, `expected exit 0 for clean supplement, got stderr:\n${check.stderr}`);
  assert.equal(check.stderr, '');
});

test('REQ-RDR-013 environment: trace --check passes on every companion supplement in the real repository docs/engineering/rfcs directory', (t) => {
  const dir = makeCleanRepo(t);
  const realSupplementsDir = path.join(repoRoot, 'docs/engineering/rfcs');
  const names = fs.readdirSync(realSupplementsDir).filter((name) => name.endsWith('.md'));
  assert.ok(names.length > 0, 'expected real companion supplements in docs/engineering/rfcs/');

  for (const name of names) {
    const content = fs.readFileSync(path.join(realSupplementsDir, name), 'utf8');
    writeRel(dir, `docs/engineering/rfcs/${name}`, content);
  }

  const check = runTraceCli(['--root', dir, '--check']);
  assert.equal(check.status, 0, `expected exit 0 on real docs/engineering/rfcs/ supplements, got stderr:\n${check.stderr}`);
  assert.equal(check.stderr, '');
});
