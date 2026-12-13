// Tests for markdownlint wrapper and repository configuration (RFC-0005
// REQ-HRN-013, REQ-HRN-014, D7141-021, D7141-049, D7141-063).

import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { test } from 'node:test';
import { lintMd } from '../src/lint-md.ts';

const REPO_ROOT = path.resolve(import.meta.dirname, '..', '..', '..');
const LINT_MD_CLI = path.resolve(import.meta.dirname, '..', 'src', 'lint-md.ts');
const CONFIG_PATH = path.join(REPO_ROOT, '.markdownlint-cli2.jsonc');

function makeTempTree(t: test.TestContext, files: Record<string, string>): string {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'viewsesh-lint-md-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true, maxRetries: 5 }));
  for (const [rel, content] of Object.entries(files)) {
    const abs = path.join(dir, ...rel.split('/'));
    fs.mkdirSync(path.dirname(abs), { recursive: true });
    fs.writeFileSync(abs, content, 'utf8');
  }
  return dir;
}

test('REQ-HRN-013 repository configuration enables MD013 table/code-block/long-token skips, MD024 siblings_only, and CLAUDE.md MD041 override', () => {
  assert.ok(fs.existsSync(CONFIG_PATH), '.markdownlint-cli2.jsonc must exist at repository root');
  const raw = fs.readFileSync(CONFIG_PATH, 'utf8');
  assert.match(raw, /"MD013"/);
  assert.match(raw, /"tables"\s*:\s*false/);
  assert.match(raw, /"code_blocks"\s*:\s*false/);
  assert.match(raw, /"MD024"/);
  assert.match(raw, /"siblings_only"\s*:\s*true/);
  assert.match(raw, /\*\*\/CLAUDE\.md/);
  assert.match(raw, /"MD041"\s*:\s*false/);

  const rootPkg = JSON.parse(fs.readFileSync(path.join(REPO_ROOT, 'package.json'), 'utf8')) as {
    devDependencies?: Record<string, string>;
    overrides?: Record<string, string>;
    scripts?: Record<string, string>;
  };
  assert.match(rootPkg.devDependencies?.['markdownlint-cli2'] ?? '', /^\d+\.\d+\.\d+$/);
  assert.match(rootPkg.overrides?.re2js ?? '', /^\d+\.\d+\.\d+$/);
  assert.ok(typeof rootPkg.scripts?.['lint:md'] === 'string');
  assert.ok(typeof rootPkg.scripts?.['lint:dupes'] === 'string');
  assert.ok(typeof rootPkg.scripts?.['lint:instructions'] === 'string');
});

test('REQ-HRN-013 single-file lint:md fails on a Markdown file violating MD041 and MD013', (t) => {
  const dir = makeTempTree(t, {
    'bad.md': `no heading here\n\n${'word '.repeat(20).trim()}\n`,
  });
  const res = lintMd({ root: dir, files: [path.join(dir, 'bad.md')] });
  assert.equal(res.code, 1, `expected exit 1, got ${res.code}\n${res.output}`);
  assert.match(res.output, /MD041/);
  assert.match(res.output, /MD013/);
});

test('REQ-HRN-013 single-file lint:md passes on CLAUDE.md starting with @AGENTS.md, wide tables, wide code blocks, long-token lines, and non-sibling duplicate headings', (t) => {
  const longUrl = `https://example.com/${'segment/'.repeat(15)}end`;
  const dir = makeTempTree(t, {
    'CLAUDE.md': '@AGENTS.md\n',
    'nested/CLAUDE.md': '@AGENTS.md\n\n## Notes\n\nShort note.\n',
    'good.md': [
      '# Title',
      '',
      '| Column A | Column B |',
      '| --- | --- |',
      `| ${'long cell '.repeat(10)}end | value |`,
      '',
      '```text',
      'x'.repeat(110),
      '```',
      '',
      `<${longUrl}>`,
      '',
      '## Section One',
      '',
      '### Details',
      '',
      'First details.',
      '',
      '## Section Two',
      '',
      '### Details',
      '',
      'Second details.',
      '',
    ].join('\n'),
  });
  for (const rel of ['CLAUDE.md', 'nested/CLAUDE.md', 'good.md']) {
    const res = lintMd({ root: dir, files: [path.join(dir, rel)] });
    assert.equal(res.code, 0, `${rel} should pass markdownlint; got:\n${res.output}`);
  }
});

test('REQ-HRN-013 single-file lint:md fails on sibling duplicate headings (MD024 siblings_only)', (t) => {
  const dir = makeTempTree(t, {
    'dup-headings.md': ['# Title', '', '## Repeated', '', 'First.', '', '## Repeated', '', 'Second.', ''].join('\n'),
  });
  const res = lintMd({ root: dir, files: [path.join(dir, 'dup-headings.md')] });
  assert.equal(res.code, 1, `expected MD024 failure, got ${res.code}\n${res.output}`);
  assert.match(res.output, /MD024/);
});

test('REQ-HRN-013 lint:md over a directory runs markdownlint and then lint:dupes (REQ-HRN-014)', (t) => {
  const dir = makeTempTree(t, {
    'a.md': '# Doc A\n\nEvery single line of stored transcript carries its exact source\nprovenance metadata cleanly.\n',
    'b.md': '# Doc B\n\nEvery single line of stored transcript carries its exact\nsource provenance metadata cleanly.\n',
  });
  const res = lintMd({ root: dir });
  assert.equal(res.code, 1, `expected lint:dupes failure via lint:md, got ${res.code}\n${res.output}`);
  assert.match(res.output, /a\.md/);
  assert.match(res.output, /b\.md/);
});

test('REQ-HRN-013 lint:md CLI checks a single file (<file>) and --help exits 0', (t) => {
  const helpRun = spawnSync(process.execPath, [LINT_MD_CLI, '--help'], { encoding: 'utf8' });
  assert.equal(helpRun.status, 0, helpRun.stderr);
  assert.match(helpRun.stdout, /Usage:/i);

  const dir = makeTempTree(t, {
    'clean.md': '# Title\n\nShort clean line.\n',
    'bad.md': `no heading\n\n${'word '.repeat(20).trim()}\n`,
    '..dotted.md': '# Dotted\n\nValid file starting with two dots at root.\n',
  });

  const cleanRun = spawnSync(process.execPath, [LINT_MD_CLI, '--root', dir, 'clean.md'], { encoding: 'utf8' });
  assert.equal(cleanRun.status, 0, `${cleanRun.stdout}\n${cleanRun.stderr}`);

  const dottedRun = spawnSync(process.execPath, [LINT_MD_CLI, '--root', dir, '..dotted.md'], { encoding: 'utf8' });
  assert.equal(dottedRun.status, 0, `${dottedRun.stdout}\n${dottedRun.stderr}`);

  const badRun = spawnSync(process.execPath, [LINT_MD_CLI, '--root', dir, 'bad.md'], { encoding: 'utf8' });
  assert.equal(badRun.status, 1, `expected exit 1, got ${badRun.status}\n${badRun.stdout}\n${badRun.stderr}`);
  assert.match(`${badRun.stdout}${badRun.stderr}`, /MD041/);
  assert.match(`${badRun.stdout}${badRun.stderr}`, /Action:/);
});
