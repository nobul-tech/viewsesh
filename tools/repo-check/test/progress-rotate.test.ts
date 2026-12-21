// Tests for docs/progress.md archive rotation (`npm run check:progress-archive` /
// `tools/repo-check/src/progress-rotate.ts`): RFC-0015 REQ-PRC-104, D8326-006
// (amended 2026-12-21: keep latest 3 entries only, no minAgeDays constraint).
//
// The module is loaded inside each test, so while it is missing every test
// fails by an assertion that names it (REQ-BLD-043), not by an import error.

import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { test } from 'node:test';
import { fixtureRepo } from './fixture-repo.ts';

type CliIo = {
  stdout?: (text: string) => void;
  stderr?: (text: string) => void;
};

type RotationPlan = {
  warnings: string[];
  [key: string]: unknown;
};

type RotationCheckFinding = {
  message?: string;
  reason?: string;
  path?: string;
  [key: string]: unknown;
};

type RotationCheckResult = {
  ok: boolean;
  findings: RotationCheckFinding[];
  [key: string]: unknown;
};

type ProgressRotateModule = {
  githubSlug: (heading: string) => string;
  rebaseMarkdownLinks: (markdown: string, prefix?: string) => { text: string; rebasedCount: number; links: string[] };
  planProgressRotation: (root: string, opts?: { keepEntries?: number }) => RotationPlan;
  applyProgressRotation: (root: string, opts?: { keepEntries?: number }) => RotationPlan;
  checkProgressArchive: (root: string, opts?: { keepEntries?: number; strict?: boolean }) => RotationCheckResult;
  runCli: (argv: readonly string[], io?: CliIo) => number;
};

const load = async (): Promise<ProgressRotateModule> =>
  (await import('../src/progress-rotate.ts').catch((e: unknown) =>
    assert.fail(`tools/repo-check/src/progress-rotate.ts did not load: ${String(e)}`),
  )) as unknown as ProgressRotateModule;

const PROGRESS_FILE = 'docs/progress.md';

function capture(): { out: string[]; err: string[]; io: Required<CliIo> } {
  const out: string[] = [];
  const err: string[] = [];
  return { out, err, io: { stdout: (s) => out.push(s), stderr: (s) => err.push(s) } };
}

function makeEntry(date: string, session: string, body: string): string {
  return [`## ${date}: session ${session} (Antigravity, test)`, '', body.trim(), ''].join('\n');
}

function makeProgressDoc(entries: readonly string[], archiveSection = ''): string {
  const header = [
    '# Progress log',
    '',
    'This log records what each session finished, what comes next and what',
    'blocks progress. [docs/AGENTS.md](AGENTS.md) defines the entry format,',
    'order and timing.',
    '',
  ].join('\n');
  const suffix = archiveSection.trim() === '' ? '' : `\n${archiveSection.trim()}\n`;
  return `${header}${entries.join('\n')}${suffix}`;
}

test('REQ-PRC-104 keeps only the latest 3 entries with no minAgeDays constraint (D8326-006)', async (t) => {
  const { applyProgressRotation } = await load();
  // All four entries share the exact same date; entry 4 must still rotate (no day-count rule).
  const doc = makeProgressDoc([
    makeEntry('2026-12-21', 'aaaa1111', '- **Done:**\n  - Synthetic entry 0.'),
    makeEntry('2026-12-21', 'bbbb2222', '- **Done:**\n  - Synthetic entry 1.'),
    makeEntry('2026-12-21', 'cccc3333', '- **Done:**\n  - Synthetic entry 2.'),
    makeEntry('2026-12-21', 'dddd4444', '- **Done:**\n  - Synthetic entry 3 (must rotate despite same day).'),
  ]);
  const dir = fixtureRepo(t, { [PROGRESS_FILE]: doc });

  applyProgressRotation(dir);

  const updated = fs.readFileSync(path.join(dir, PROGRESS_FILE), 'utf8');
  assert.ok(updated.includes('session aaaa1111'), 'entry 0 stays inline');
  assert.ok(updated.includes('session bbbb2222'), 'entry 1 stays inline');
  assert.ok(updated.includes('session cccc3333'), 'entry 2 stays inline');
  assert.ok(!updated.includes('session dddd4444'), 'entry 3 rotates out even when dated the same day');

  const shardPath = path.join(dir, 'docs', 'progress-history', '2026-12.md');
  assert.equal(fs.existsSync(shardPath), true, 'monthly shard 2026-12.md created');
  const shard = fs.readFileSync(shardPath, 'utf8');
  assert.ok(shard.includes('session dddd4444'), 'rotated entry appears in 2026-12.md');
  assert.ok(!shard.includes('session aaaa1111'), 'retained entries are not copied into shard');
});

test('REQ-PRC-104 never archives Entry 0 even with --keep-entries 1 or a very large Entry 0', async (t) => {
  const { applyProgressRotation } = await load();
  const largeBody = Array.from({ length: 120 }, (_, i) => `  - Synthetic bullet ${i + 1} in large Entry 0.`).join('\n');
  const doc = makeProgressDoc([
    makeEntry('2026-12-21', 'entry000', `- **Done:**\n${largeBody}`),
    makeEntry('2026-12-20', 'entry111', '- **Done:**\n  - Synthetic entry 1.'),
    makeEntry('2026-12-19', 'entry222', '- **Done:**\n  - Synthetic entry 2.'),
  ]);
  const dir = fixtureRepo(t, { [PROGRESS_FILE]: doc });

  applyProgressRotation(dir, { keepEntries: 1 });

  const updated = fs.readFileSync(path.join(dir, PROGRESS_FILE), 'utf8');
  assert.ok(updated.includes('session entry000'), 'Entry 0 is never archived');
  assert.ok(!updated.includes('session entry111'), 'Entry 1 rotates when keepEntries is 1');
  assert.ok(!updated.includes('session entry222'), 'Entry 2 rotates when keepEntries is 1');

  const shard = fs.readFileSync(path.join(dir, 'docs', 'progress-history', '2026-12.md'), 'utf8');
  assert.ok(!shard.includes('session entry000'), 'Entry 0 does not appear in shard');
  assert.ok(shard.includes('session entry111') && shard.includes('session entry222'), 'older entries move to shard');
});

test('REQ-PRC-104 githubSlug normalizes headings to GitHub anchor slugs', async () => {
  const { githubSlug } = await load();
  assert.equal(githubSlug('Renderer merge recovery'), 'renderer-merge-recovery');
  assert.equal(githubSlug('2026-12-21: session efcf58c7 (Antigravity, 8326)'), '2026-12-21-session-efcf58c7-antigravity-8326');
  assert.equal(githubSlug('`docs/progress.md` & Archive!'), 'docsprogressmd--archive');
});

test('REQ-PRC-104 protects entries with inbound progress.md#<slug> anchor references and emits a clear warning', async (t) => {
  const { applyProgressRotation } = await load();
  const doc = makeProgressDoc([
    makeEntry('2026-12-21', 'keep0001', '- **Done:**\n  - Latest 0.'),
    makeEntry('2026-12-20', 'keep0002', '- **Done:**\n  - Latest 1.'),
    makeEntry('2026-12-19', 'keep0003', '- **Done:**\n  - Latest 2.'),
    makeEntry('2026-11-15', 'pinned04', '### Renderer merge recovery\n\n- **Done:**\n  - Referenced by RFC-0007.'),
    makeEntry('2026-11-10', 'rotate05', '- **Done:**\n  - Unreferenced older entry.'),
  ]);
  const dir = fixtureRepo(t, {
    [PROGRESS_FILE]: doc,
    'rfcs/0007-agent-attestation.md': '# RFC-0007\n\nSee [recovery](../docs/progress.md#renderer-merge-recovery) for details.\n',
  });

  const plan = applyProgressRotation(dir);

  assert.ok(Array.isArray(plan.warnings) && plan.warnings.length > 0, 'emits warning for anchor-protected entry');
  assert.ok(
    plan.warnings.some((w) => w.includes('renderer-merge-recovery') && w.includes('rfcs/0007-agent-attestation.md')),
    `warning names anchor and referencing file; got ${JSON.stringify(plan.warnings)}`,
  );

  const updated = fs.readFileSync(path.join(dir, PROGRESS_FILE), 'utf8');
  assert.ok(updated.includes('session pinned04'), 'entry with inbound anchor stays pinned in docs/progress.md');
  assert.ok(!updated.includes('session rotate05'), 'unreferenced entry 5 still rotates');

  const shard = fs.readFileSync(path.join(dir, 'docs', 'progress-history', '2026-11.md'), 'utf8');
  assert.ok(!shard.includes('session pinned04'), 'pinned entry is not moved to shard');
  assert.ok(shard.includes('session rotate05'), 'unreferenced entry moves to 2026-11.md');
});

test('REQ-PRC-104 rebases relative Markdown links while preserving external URLs, anchors, absolute paths, inline code, and fenced code blocks', async () => {
  const { rebaseMarkdownLinks } = await load();
  const input = [
    'See [guide](AGENTS.md), [`AGENTS.md`](AGENTS.md), [plan](plans/x.md), [rfc](../rfcs/0007.md), and [dec](./decisions.md#a).',
    'Keep [web](https://example.test/pr/1), [mail](mailto:info@nobul.tech), [local](#anchor), and [abs](/abs/path.md).',
    'Inline code `[ignored](AGENTS.md)` and `[AGENTS.md](AGENTS.md)` stay untouched.',
    '',
    '```md',
    '[fenced](plans/x.md)',
    '[fenced-parent](../rfcs/0007.md)',
    '```',
    '',
  ].join('\n');

  const res = rebaseMarkdownLinks(input);
  assert.equal(res.rebasedCount, 5);
  assert.equal(res.links.length, 5);
  assert.ok(res.text.includes('[guide](../AGENTS.md)'), 'AGENTS.md -> ../AGENTS.md');
  assert.ok(res.text.includes('[`AGENTS.md`](../AGENTS.md)'), 'link with inline-code label rebased cleanly');
  assert.ok(res.text.includes('[plan](../plans/x.md)'), 'plans/x.md -> ../plans/x.md');
  assert.ok(res.text.includes('[rfc](../../rfcs/0007.md)'), '../rfcs/0007.md -> ../../rfcs/0007.md');
  assert.ok(res.text.includes('[dec](../decisions.md#a)'), './decisions.md#a -> ../decisions.md#a');
  assert.ok(res.text.includes('[web](https://example.test/pr/1)'), 'https:// untouched');
  assert.ok(res.text.includes('[mail](mailto:info@nobul.tech)'), 'mailto: untouched');
  assert.ok(res.text.includes('[local](#anchor)'), '#anchor untouched');
  assert.ok(res.text.includes('[abs](/abs/path.md)'), '/abs untouched');
  assert.ok(res.text.includes('`[ignored](AGENTS.md)`'), 'inline code span untouched');
  assert.ok(res.text.includes('`[AGENTS.md](AGENTS.md)`'), 'inline code span with AGENTS.md untouched');
  assert.ok(res.text.includes('```md\n[fenced](plans/x.md)\n[fenced-parent](../rfcs/0007.md)\n```'), 'fenced code block untouched');
});

test('REQ-PRC-104 merges and deduplicates monthly shards in reverse-chronological order with LF endings and is idempotent on repeated --write', async (t) => {
  const { applyProgressRotation } = await load();
  const existingShard = [
    '# Progress archive — 2026-11',
    '',
    makeEntry('2026-11-20', 'dup00004', '- **Done:**\n  - Already archived entry.'),
    makeEntry('2026-11-05', 'old00006', '- **Done:**\n  - Earlier November entry.'),
  ].join('\n');
  const doc = makeProgressDoc([
    makeEntry('2026-12-21', 'keep0001', '- **Done:**\n  - Latest 0.'),
    makeEntry('2026-12-20', 'keep0002', '- **Done:**\n  - Latest 1.'),
    makeEntry('2026-12-19', 'keep0003', '- **Done:**\n  - Latest 2.'),
    makeEntry('2026-11-25', 'new00005', '- **Done:**\n  - See [decisions](decisions.md) and [RFC](../rfcs/0015-agentic-development.md).'),
    makeEntry('2026-11-20', 'dup00004', '- **Done:**\n  - Already archived entry.'),
  ]);
  const dir = fixtureRepo(t, {
    [PROGRESS_FILE]: doc,
    'docs/progress-history/2026-11.md': existingShard,
  });

  applyProgressRotation(dir);

  const shardPath = path.join(dir, 'docs', 'progress-history', '2026-11.md');
  const shardAfterFirst = fs.readFileSync(shardPath, 'utf8');
  const progressAfterFirst = fs.readFileSync(path.join(dir, PROGRESS_FILE), 'utf8');

  assert.equal(shardAfterFirst.includes('\r\n'), false, 'LF line endings only');
  assert.equal(shardAfterFirst.endsWith('\n') && !shardAfterFirst.endsWith('\n\n'), true, 'single trailing newline');
  assert.equal(shardAfterFirst.match(/session dup00004/g)?.length, 1, 'duplicate entry is deduplicated');
  assert.ok(shardAfterFirst.includes('[decisions](../decisions.md)'), 'relative link rebased in shard');
  assert.ok(shardAfterFirst.includes('[RFC](../../rfcs/0015-agentic-development.md)'), 'parent relative link rebased in shard');

  const idxNew = shardAfterFirst.indexOf('session new00005');
  const idxDup = shardAfterFirst.indexOf('session dup00004');
  const idxOld = shardAfterFirst.indexOf('session old00006');
  assert.ok(idxNew >= 0 && idxDup > idxNew && idxOld > idxDup, 'shard entries stay in reverse-chronological order');

  // Second apply is a byte-for-byte idempotent no-op.
  applyProgressRotation(dir);
  assert.equal(fs.readFileSync(shardPath, 'utf8'), shardAfterFirst, 'shard unchanged on repeated write');
  assert.equal(fs.readFileSync(path.join(dir, PROGRESS_FILE), 'utf8'), progressAfterFirst, 'progress.md unchanged on repeated write');
});

test('REQ-PRC-104 maintains trailing ## Archive index table and verifies it with checkProgressArchive and CLI modes', async (t) => {
  const { checkProgressArchive, runCli } = await load();
  const doc = makeProgressDoc([
    makeEntry('2026-12-21', 's0001', '- **Done:**\n  - Entry 0.'),
    makeEntry('2026-12-20', 's0002', '- **Done:**\n  - Entry 1.'),
    makeEntry('2026-12-19', 's0003', '- **Done:**\n  - Entry 2.'),
    makeEntry('2026-11-18', 's0004', '- **Done:**\n  - Entry 3.'),
  ]);
  const dir = fixtureRepo(t, { [PROGRESS_FILE]: doc });

  // --help exits 0 and documents flags.
  const help = capture();
  assert.equal(runCli(['--help'], help.io), 0);
  assert.match(help.out.join(''), /--check/);
  assert.match(help.out.join(''), /--dry-run/);
  assert.match(help.out.join(''), /--write/);
  assert.match(help.out.join(''), /--keep-entries/);

  // Unknown option and invalid --root / --keep-entries exit 2 with actionable errors.
  assert.equal(runCli(['--not-a-real-flag'], capture().io), 2);
  const badRoot = capture();
  assert.equal(runCli(['--root'], badRoot.io), 2);
  assert.match(badRoot.err.join(''), /--root requires a directory path/);
  assert.match(badRoot.err.join(''), /Action: Pass --root <dir>/);
  const badKeep = capture();
  assert.equal(runCli(['--keep-entries', '0'], badKeep.io), 2);
  assert.match(badKeep.err.join(''), /--keep-entries requires a positive integer/);
  assert.match(badKeep.err.join(''), /Action: Pass --keep-entries <n>/);

  // --dry-run writes nothing and reports plan.
  const dry = capture();
  assert.equal(runCli(['--dry-run', '--root', dir], dry.io), 0);
  assert.equal(fs.existsSync(path.join(dir, 'docs', 'progress-history', '2026-11.md')), false, '--dry-run creates no shard');
  assert.equal(fs.readFileSync(path.join(dir, PROGRESS_FILE), 'utf8'), doc, '--dry-run leaves docs/progress.md untouched');

  // Default --check (without --strict) fails while >3 entries remain unarchived (D8326-006).
  const checkBefore = checkProgressArchive(dir);
  assert.equal(checkBefore.ok, false, 'default --check fails when >3 entries remain unarchived');
  const excessFinding = checkBefore.findings.find((f) => f.reason === 'excess-entries');
  assert.ok(excessFinding, 'reports excess-entries finding');
  assert.equal(excessFinding.path, PROGRESS_FILE);
  assert.match(excessFinding.message ?? '', /1 excess entry\/entries beyond the 3-entry limit/);
  assert.match(excessFinding.message ?? '', /Action: Run npm run progress:rotate -- --write\./);
  const cliCheckBefore = capture();
  assert.equal(runCli(['--check', '--root', dir], cliCheckBefore.io), 1);
  assert.match(cliCheckBefore.err.join(''), /1 excess entry\/entries/);
  assert.match(cliCheckBefore.err.join(''), /Action: Run npm run progress:rotate -- --write\./);
  assert.equal(runCli(['--check', '--strict', '--root', dir], capture().io), 1);

  // --write performs rotation and writes trailing ## Archive table.
  assert.equal(runCli(['--write', '--root', dir], capture().io), 0);
  const rotated = fs.readFileSync(path.join(dir, PROGRESS_FILE), 'utf8');
  assert.match(rotated, /## Archive\b/);
  assert.match(rotated, /\|\s*Period\s*\|\s*File\s*\|\s*Entries\s*\|\s*Date range\s*\|\s*Sessions\s*\|/);
  assert.ok(rotated.includes('progress-history/2026-11.md'), 'Archive table links to progress-history/2026-11.md');

  // --check and --check --strict pass once rotated and valid.
  assert.equal(checkProgressArchive(dir).ok, true);
  assert.equal(runCli(['--check', '--root', dir], capture().io), 0);
  assert.equal(runCli(['--check', '--strict', '--root', dir], capture().io), 0);

  // Broken shard link in ## Archive fails --check with exact item, reason, and action.
  const broken = rotated.replace('progress-history/2026-11.md', 'progress-history/2026-99.md');
  fs.writeFileSync(path.join(dir, PROGRESS_FILE), broken, 'utf8');
  const brokenRes = checkProgressArchive(dir);
  assert.equal(brokenRes.ok, false, 'broken shard link fails check');
  const brokenFinding = brokenRes.findings.find((f) => f.reason === 'broken-shard-link');
  assert.ok(brokenFinding, 'reports broken-shard-link');
  assert.equal(brokenFinding.path, PROGRESS_FILE);
  assert.match(brokenFinding.message ?? '', /docs\/progress-history\/2026-99\.md/);
  assert.match(brokenFinding.message ?? '', /Action: Run npm run progress:rotate -- --write/);
  const unindexedFinding = brokenRes.findings.find((f) => f.reason === 'unindexed-shard');
  assert.ok(unindexedFinding, 'reports unindexed-shard for 2026-11.md');
  assert.equal(unindexedFinding.path, 'docs/progress-history/2026-11.md');
  assert.match(unindexedFinding.message ?? '', /docs\/progress-history\/2026-11\.md/);
  assert.match(unindexedFinding.message ?? '', /Action: Run npm run progress:rotate -- --write\./);
  assert.equal(runCli(['--check', '--root', dir], capture().io), 1);

  // Missing ## Archive table when shards exist fails --check.
  const withoutArchive = rotated.slice(0, rotated.indexOf('## Archive')).trimEnd() + '\n';
  fs.writeFileSync(path.join(dir, PROGRESS_FILE), withoutArchive, 'utf8');
  const missingArchiveRes = checkProgressArchive(dir);
  assert.equal(missingArchiveRes.ok, false, 'missing ## Archive table fails check when shards exist');
  const missingArchiveFinding = missingArchiveRes.findings.find((f) => f.reason === 'missing-archive-section');
  assert.ok(missingArchiveFinding, 'reports missing-archive-section');
  assert.match(missingArchiveFinding.message ?? '', /Action: Run npm run progress:rotate -- --write\./);
  assert.equal(runCli(['--check', '--root', dir], capture().io), 1);
});

test('REQ-PRC-104 validator reports missing-progress-file, undated entries, unexpected shard files, invalid keepEntries, and anchor-scan errors with remediation actions', async (t) => {
  const { checkProgressArchive, planProgressRotation } = await load();

  // keepEntries < 1 throws RangeError instead of silently clamping.
  const validDir = fixtureRepo(t, {
    [PROGRESS_FILE]: makeProgressDoc([makeEntry('2026-12-21', 'k1', '- **Done:**\n  - Entry 0.')]),
  });
  assert.throws(() => planProgressRotation(validDir, { keepEntries: 0 }), RangeError);
  assert.throws(() => checkProgressArchive(validDir, { keepEntries: -2 }), RangeError);
  assert.throws(() => checkProgressArchive(validDir, { keepEntries: 1.5 }), RangeError);

  // missing-progress-file reports exact path, reason, and remediation action.
  const emptyDir = fixtureRepo(t, { 'README.md': '# Empty\n' });
  const missingRes = checkProgressArchive(emptyDir);
  assert.equal(missingRes.ok, false);
  assert.equal(missingRes.findings.length, 1);
  assert.equal(missingRes.findings[0]?.path, PROGRESS_FILE);
  assert.equal(missingRes.findings[0]?.reason, 'missing-progress-file');
  assert.match(missingRes.findings[0]?.message ?? '', /Action: Restore docs\/progress\.md or pass --root <repo-root>\./);

  // Undated ## entry emits warning/finding with heading (no raw body) and remediation action.
  const secretSentinel = 'RAW_BODY_MUST_NOT_APPEAR_IN_WARNING';
  const undatedDoc = makeProgressDoc([
    makeEntry('2026-12-21', 'u1', '- **Done:**\n  - Dated entry.'),
    `## Undated session notes\n\n- **Done:**\n  - ${secretSentinel}\n`,
  ]);
  const undatedDir = fixtureRepo(t, {
    [PROGRESS_FILE]: undatedDoc,
    'docs/progress-history/notes.md': '# Unexpected shard\n',
  });
  const plan = planProgressRotation(undatedDir);
  const undatedWarn = plan.warnings.find((w) => w.includes('Undated session notes'));
  assert.ok(undatedWarn, 'plan emits warning naming undated entry heading');
  assert.equal(undatedWarn.includes(secretSentinel), false, 'undated warning excludes raw record body');
  assert.match(undatedWarn, /Action: Prefix the heading with YYYY-MM-DD so progress:rotate can assign a monthly shard\./);

  const unexpectedWarn = plan.warnings.find((w) => w.includes('docs/progress-history/notes.md'));
  assert.ok(unexpectedWarn, 'plan emits warning naming unexpected shard file');
  assert.match(unexpectedWarn, /Action: Rename to YYYY-MM\.md or move out of docs\/progress-history\/\./);

  const checkRes = checkProgressArchive(undatedDir);
  assert.equal(checkRes.ok, false);
  const undatedFinding = checkRes.findings.find((f) => f.reason === 'undated-entry');
  assert.ok(undatedFinding, 'check reports undated-entry');
  assert.equal(undatedFinding.path, PROGRESS_FILE);
  assert.ok((undatedFinding.message ?? '').includes('Undated session notes'));
  assert.equal((undatedFinding.message ?? '').includes(secretSentinel), false);
  assert.match(undatedFinding.message ?? '', /Action: Prefix the heading with YYYY-MM-DD so progress:rotate can assign a monthly shard\./);

  const unexpectedFinding = checkRes.findings.find((f) => f.reason === 'unexpected-history-file');
  assert.ok(unexpectedFinding, 'check reports unexpected-history-file');
  assert.equal(unexpectedFinding.path, 'docs/progress-history/notes.md');
  assert.match(unexpectedFinding.message ?? '', /Action: Rename to YYYY-MM\.md or move out of docs\/progress-history\/\./);

  // Non-ENOENT anchor-scan read errors are surfaced with path and remediation action.
  if (process.platform !== 'win32' && process.getuid?.() !== 0) {
    const scanDir = fixtureRepo(t, {
      [PROGRESS_FILE]: makeProgressDoc([makeEntry('2026-12-21', 's1', '- **Done:**\n  - Entry 0.')]),
      'docs/unreadable.md': '# Cannot read\n',
    });
    const unreadableAbs = path.join(scanDir, 'docs', 'unreadable.md');
    fs.chmodSync(unreadableAbs, 0o000);
    try {
      const scanPlan = planProgressRotation(scanDir);
      assert.ok(
        scanPlan.warnings.some((w) => w.includes('docs/unreadable.md') && w.includes('Action:')),
        `expected anchor-scan warning for docs/unreadable.md; got ${JSON.stringify(scanPlan.warnings)}`,
      );
      const scanCheck = checkProgressArchive(scanDir);
      assert.equal(scanCheck.ok, false);
      const scanFinding = scanCheck.findings.find((f) => f.reason === 'anchor-scan-error');
      assert.ok(scanFinding, 'check reports anchor-scan-error');
      assert.equal(scanFinding.path, 'docs/unreadable.md');
      assert.match(scanFinding.message ?? '', /Action:/);
    } finally {
      fs.chmodSync(unreadableAbs, 0o644);
    }
  }
});
