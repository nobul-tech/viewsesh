// Unit and offline environment tests for single-source .github/ISSUE_TEMPLATE/*.yml
// generation and drift verification (RFC-0041 REQ-ISS-001, REQ-ISS-002; D2ffd-006, D1062-005).
//
// Uses an existence-guarded dynamic import so commit 1 fails strictly by
// AssertionError (REQ-BLD-043) and commit 2 passes without modifying this file.

import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { test } from 'node:test';
import { pathToFileURL } from 'node:url';
import { parseDocument } from 'yaml';
import { REPO_ROOT } from './fixture-repo.ts';

const MOD_PATH = path.join(REPO_ROOT, 'tools', 'repo-check', 'src', 'issues-sync.ts');
const REF_REL = 'docs/engineering/rfcs/0041-github-issue-governance-reference.md';
const TEMPLATE_DIR_REL = '.github/ISSUE_TEMPLATE';
const EXPECTED_FILES = ['bug_report.yml', 'config.yml', 'feature_request.yml', 'harness_support.yml'];

interface IssuesSyncResult {
  ok: boolean;
  exitCode: number;
  files: Record<string, string>;
  findings: string[];
  stdout: string;
  stderr: string;
}

interface IssuesSyncFsOps {
  writeFileSync?: typeof fs.writeFileSync;
  renameSync?: typeof fs.renameSync;
  unlinkSync?: typeof fs.unlinkSync;
}

interface IssuesSyncModule {
  renderIssueTemplates(root: string): { ok: true; files: Record<string, string> } | { ok: false; findings: string[] };
  checkIssueTemplates(root: string): IssuesSyncResult;
  syncIssueTemplates(root: string, opts?: { fsOps?: IssuesSyncFsOps; retryDelaysMs?: readonly number[] }): IssuesSyncResult;
  runCli(argv: readonly string[], deps?: { io?: { stdout?: (s: string) => void; stderr?: (s: string) => void } }): number;
}

async function loadIssuesSync(): Promise<IssuesSyncModule> {
  assert.equal(fs.existsSync(MOD_PATH), true, `expected ${MOD_PATH} to exist`);
  const mod = (await import(pathToFileURL(MOD_PATH).href)) as Partial<IssuesSyncModule>;
  assert.equal(typeof mod.renderIssueTemplates, 'function', 'issues-sync.ts must export renderIssueTemplates');
  assert.equal(typeof mod.checkIssueTemplates, 'function', 'issues-sync.ts must export checkIssueTemplates');
  assert.equal(typeof mod.syncIssueTemplates, 'function', 'issues-sync.ts must export syncIssueTemplates');
  assert.equal(typeof mod.runCli, 'function', 'issues-sync.ts must export runCli');
  return mod as IssuesSyncModule;
}

function makeFixtureRoot(t: { after: (fn: () => void) => void }, refContent?: string): string {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'viewsesh-issues-sync-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true, maxRetries: 5 }));
  const refDst = path.join(dir, ...REF_REL.split('/'));
  fs.mkdirSync(path.dirname(refDst), { recursive: true });
  fs.writeFileSync(refDst, refContent ?? fs.readFileSync(path.join(REPO_ROOT, ...REF_REL.split('/')), 'utf8'), 'utf8');
  return dir;
}

test('REQ-ISS-001: issues-sync parses REF-0041-02 JSON, validates in memory, atomically writes deterministic LF-only YAML for three public forms plus config.yml and marks .gitattributes', async (t) => {
  const mod = await loadIssuesSync();

  // Verify package.json wiring and .gitattributes marking.
  const pkg = JSON.parse(fs.readFileSync(path.join(REPO_ROOT, 'package.json'), 'utf8')) as { scripts?: Record<string, string> };
  assert.equal(pkg.scripts?.['issues:sync'], 'node tools/repo-check/src/issues-sync.ts');
  const gitattributes = fs.readFileSync(path.join(REPO_ROOT, '.gitattributes'), 'utf8');
  assert.match(gitattributes, /^\.github\/ISSUE_TEMPLATE\/\*\.yml\s+linguist-generated=true$/m);

  // Sync into a fresh fixture root and verify deterministic LF-only outputs.
  const root = makeFixtureRoot(t);
  const res = mod.syncIssueTemplates(root);
  assert.equal(res.ok, true, `expected sync pass: ${res.stderr}`);
  assert.equal(res.exitCode, 0);
  const tplDir = path.join(root, ...TEMPLATE_DIR_REL.split('/'));
  assert.deepEqual(fs.readdirSync(tplDir).sort(), EXPECTED_FILES);

  const countInputs = (body: Array<{ type?: string }>): number => body.filter((item) => item.type !== 'markdown').length;

  for (const file of EXPECTED_FILES) {
    const raw = fs.readFileSync(path.join(tplDir, file), 'utf8');
    assert.equal(raw.includes('\r'), false, `${file} must be strictly LF-only`);
    assert.match(raw, /^# Generated from docs\/engineering\/rfcs\/0041-github-issue-governance-reference\.md;/);
    const doc = parseDocument(raw);
    assert.deepEqual(doc.errors, [], `${file} must parse cleanly as YAML`);
    const data = doc.toJS() as Record<string, unknown>;
    if (file === 'config.yml') {
      assert.equal(data.blank_issues_enabled, false);
      assert.ok(Array.isArray(data.contact_links) && data.contact_links.length > 0);
    } else {
      const body = data.body as Array<{ type?: string; id?: string; attributes?: { label?: string } }>;
      assert.equal(body[0]?.type, 'markdown', `${file} must open with P11 markdown warning`);
      for (const item of body) {
        const label = item.attributes?.label ?? '';
        const id = item.id ?? '';
        assert.doesNotMatch(`${id} ${label}`, /Condensed:|Agent-Session:|Specifications and features|Does this need an RFC\?/i);
      }
      if (file === 'bug_report.yml') {
        assert.equal(data.type, 'Bug');
        assert.equal(countInputs(body), 8);
      } else if (file === 'feature_request.yml') {
        assert.equal(data.type, 'Feature');
        assert.equal(countInputs(body), 4);
      } else if (file === 'harness_support.yml') {
        assert.equal(data.type, 'Feature');
        assert.equal(countInputs(body), 8);
      }
    }
  }

  // Negative control 1: malformed REF-0041-02 JSON fails without writing files.
  const badJsonRoot = makeFixtureRoot(t, '# Ref\n\n## REF-0041-02\n\n```json\n{ malformed json\n```\n');
  const badJsonRes = mod.syncIssueTemplates(badJsonRoot);
  assert.equal(badJsonRes.ok, false);
  assert.notEqual(badJsonRes.exitCode, 0);
  assert.equal(fs.existsSync(path.join(badJsonRoot, ...TEMPLATE_DIR_REL.split('/'))), false, 'malformed JSON must write zero files');
  assert.match(badJsonRes.stderr, /REF-0041-02/);
  assert.match(badJsonRes.stderr, /author/i);
  assert.match(badJsonRes.stderr, /npm run issues:sync -- --check/);

  // Negative control 2: unlisted task.yml or agent-metadata box rejected before any write.
  const refSrc = fs.readFileSync(path.join(REPO_ROOT, ...REF_REL.split('/')), 'utf8');
  const taskRef = refSrc.replace('"file": "feature_request.yml"', '"file": "task.yml"');
  const taskRoot = makeFixtureRoot(t, taskRef);
  const taskRes = mod.syncIssueTemplates(taskRoot);
  assert.equal(taskRes.ok, false);
  assert.notEqual(taskRes.exitCode, 0);
  assert.equal(fs.existsSync(path.join(taskRoot, ...TEMPLATE_DIR_REL.split('/'))), false, 'unlisted task.yml must write zero files');

  const metaRef = refSrc.replace('"label": "Alternatives considered"', '"label": "Agent-Session: id"');
  const metaRoot = makeFixtureRoot(t, metaRef);
  const metaRes = mod.syncIssueTemplates(metaRoot);
  assert.equal(metaRes.ok, false);
  assert.equal(fs.existsSync(path.join(metaRoot, ...TEMPLATE_DIR_REL.split('/'))), false, 'agent-metadata box must write zero files');

  // Transient EBUSY/EPERM rename retry succeeds cleanly with zero leaked temps.
  const retryRoot = makeFixtureRoot(t);
  let renameAttempts = 0;
  const retryRes = mod.syncIssueTemplates(retryRoot, {
    retryDelaysMs: [1, 1, 1],
    fsOps: {
      renameSync(oldPath, newPath) {
        renameAttempts += 1;
        if (renameAttempts <= 2) {
          const err = Object.assign(new Error('transient lock'), { code: renameAttempts === 1 ? 'EBUSY' : 'EPERM' });
          throw err;
        }
        fs.renameSync(oldPath, newPath);
      },
    },
  });
  assert.equal(retryRes.ok, true, `expected retry success: ${retryRes.stderr}`);
  assert.ok(renameAttempts >= 6, 'expected retries before succeeding across all four files');
  assert.deepEqual(fs.readdirSync(path.join(retryRoot, ...TEMPLATE_DIR_REL.split('/'))).sort(), EXPECTED_FILES);

  // Persistent rename failure cleans staged temp file via finally and prints recovery.
  const failRoot = makeFixtureRoot(t);
  const failRes = mod.syncIssueTemplates(failRoot, {
    retryDelaysMs: [1, 1],
    fsOps: {
      renameSync() {
        throw Object.assign(new Error('persistent EBUSY'), { code: 'EBUSY' });
      },
    },
  });
  assert.equal(failRes.ok, false);
  assert.notEqual(failRes.exitCode, 0);
  const leftover = fs.readdirSync(path.join(failRoot, ...TEMPLATE_DIR_REL.split('/'))).filter((n) => n.endsWith('.tmp'));
  assert.deepEqual(leftover, [], 'finally cleanup must leave zero temp files on rename error');
  assert.match(failRes.stderr, /git checkout -- \.github\/ISSUE_TEMPLATE\//);
  assert.match(failRes.stderr, /npm run issues:sync -- --check/);
});

test('REQ-ISS-002 environment: offline issues:sync --check verifies synced templates on REPO_ROOT, fails without writing on drift or stray task.yml, and recovers after issues:sync', async (t) => {
  await loadIssuesSync();

  // Verify npm run check includes npm run issues:sync -- --check.
  const pkg = JSON.parse(fs.readFileSync(path.join(REPO_ROOT, 'package.json'), 'utf8')) as { scripts?: Record<string, string> };
  assert.match(pkg.scripts?.check ?? '', /npm run issues:sync -- --check(\s|$)/);

  // Real Node CLI execution against REPO_ROOT must pass cleanly.
  const live = spawnSync(process.execPath, [MOD_PATH, '--check', '--root', REPO_ROOT], { cwd: REPO_ROOT, encoding: 'utf8' });
  assert.equal(live.status, 0, `expected REPO_ROOT --check pass:\n${live.stdout}\n${live.stderr}`);

  // Copy REPO_ROOT ref + templates into temp root to test drift, stray task.yml, and recovery.
  const tmp = makeFixtureRoot(t);
  const dstDir = path.join(tmp, ...TEMPLATE_DIR_REL.split('/'));
  fs.mkdirSync(dstDir, { recursive: true });
  for (const f of EXPECTED_FILES) {
    fs.copyFileSync(path.join(REPO_ROOT, ...TEMPLATE_DIR_REL.split('/'), f), path.join(dstDir, f));
  }

  // Plant drift in feature_request.yml and verify --check fails without writing.
  const featPath = path.join(dstDir, 'feature_request.yml');
  const driftedContent = `${fs.readFileSync(featPath, 'utf8')}\n# planted drift\n`;
  fs.writeFileSync(featPath, driftedContent, 'utf8');
  const driftRun = spawnSync(process.execPath, [MOD_PATH, '--check', '--root', tmp], { cwd: REPO_ROOT, encoding: 'utf8' });
  assert.equal(driftRun.status, 1, 'drifted template must exit 1');
  assert.equal(fs.readFileSync(featPath, 'utf8'), driftedContent, '--check must not modify files on disk');
  assert.match(driftRun.stderr, /feature_request\.yml/);
  assert.match(driftRun.stderr, /author/i);
  assert.match(driftRun.stderr, /npm run issues:sync/);
  assert.match(driftRun.stderr, /npm run issues:sync -- --check/);

  // Recover drift via CLI sync, then plant a stray public task.yml.
  const fixRun = spawnSync(process.execPath, [MOD_PATH, '--root', tmp], { cwd: REPO_ROOT, encoding: 'utf8' });
  assert.equal(fixRun.status, 0, `expected recovery sync exit 0: ${fixRun.stderr}`);

  const strayPath = path.join(dstDir, 'task.yml');
  fs.writeFileSync(strayPath, 'name: Task\ndescription: stray\nbody: []\n', 'utf8');
  const strayRun = spawnSync(process.execPath, [MOD_PATH, '--check', '--root', tmp], { cwd: REPO_ROOT, encoding: 'utf8' });
  assert.equal(strayRun.status, 1, 'stray task.yml must exit 1');
  assert.equal(fs.existsSync(strayPath), true, '--check must not delete files on disk');
  assert.match(strayRun.stderr, /task\.yml/);
  assert.match(strayRun.stderr, /npm run issues:sync -- --check/);

  // Removing stray task.yml makes --check pass again.
  fs.unlinkSync(strayPath);
  const cleanRun = spawnSync(process.execPath, [MOD_PATH, '--check', '--root', tmp], { cwd: REPO_ROOT, encoding: 'utf8' });
  assert.equal(cleanRun.status, 0, `expected clean --check after removing stray task.yml: ${cleanRun.stderr}`);
});
