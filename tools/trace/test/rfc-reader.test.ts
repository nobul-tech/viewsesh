// RFC-0036. Exercise the reader as a separate process and compare its bytes with the files on disk.
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test, { type TestContext } from 'node:test';

const root = path.resolve(import.meta.dirname, '../../..');
const entry = 'tools/trace/src/rfc-reader.ts';
const header = [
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
const body = '## Summary\r\n\r\nélève\r\n\r\n## Design\r\n\r\n## Summary\r\nLast line';
const filename = '0042-example.md';

function temporaryRepo(t: TestContext): string {
  const cwd = fs.mkdtempSync(path.join(os.tmpdir(), 'viewsesh-reader-'));
  t.after(() => fs.rmSync(cwd, { recursive: true, force: true, maxRetries: 5 }));
  fs.mkdirSync(path.join(cwd, 'rfcs'));
  return cwd;
}

function read(cwd: string, args: string[], nodeFlags: string[] = []) {
  const cli = path.join(root, entry);
  const result = spawnSync(process.execPath, [...nodeFlags, cli, ...args], { cwd, maxBuffer: 8 * 1024 * 1024 });
  assert.ifError(result.error);
  assert.equal(result.signal, null);
  return { status: result.status, stdout: result.stdout, stderr: result.stderr.toString() };
}

function success(cwd: string, ...args: string[]): Buffer {
  const { status, stdout, stderr } = read(cwd, args);
  assert.equal(status, 0, `${args.join(' ')}: ${stderr}`);
  assert.equal(stderr, '');
  return stdout;
}

test('REQ-RDR-001 environment: the npm reader shortens every repository RFC and preserves its body byte for byte', () => {
  const pkg = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8'));
  assert.equal(pkg.scripts.rfc, `node ${entry}`);
  const names = fs.readdirSync(path.join(root, 'rfcs')).filter((name) => /^\d{4}-.*\.md$/.test(name));
  assert.ok(names.includes('0008-repository-build-release.md'));
  for (const name of names) {
    const source = fs.readFileSync(path.join(root, 'rfcs', name));
    const boundary = source.indexOf('\n## Summary') + 1;
    assert.ok(boundary > 0, name);
    const before = source.subarray(0, boundary).toString();
    const lines = before.split(/\r?\n/);
    const latest = /^- (v\d+\.\d+)/m.exec(before)?.[1];
    assert.ok(latest, name);
    const output = success(root, String(Number(name.slice(0, 4))));
    const start = output.indexOf('\n## Summary') + 1;
    assert.ok(start > 0 && start < boundary, name);
    assert.ok(output.subarray(start).equals(source.subarray(boundary)), name);
    const compact = output.subarray(0, start).toString();
    assert.equal(compact.split(/\r?\n/)[0], lines[0], name);
    assert.ok(compact.split(/\r?\n/).includes(lines[2]), name);
    assert.doesNotMatch(compact, /^- (?:Created:|Authors:|Supersedes:\s*$|Superseded by:\s*$)/m, name);
    assert.ok(compact.includes(latest), name);
    assert.match(compact, /--header/, name);
    assert.match(compact, new RegExp(`\\b${lines.length}\\b`), name);
  }
});

test('REQ-RDR-001 environment: a prefixed RFC number retains both supersession lines and omits version history', (t) => {
  const cwd = temporaryRepo(t);
  const file = path.join(cwd, 'rfcs', filename);
  fs.writeFileSync(file, header + body);
  fs.mkdirSync(path.join(cwd, 'rfcs', '0042-directory.md'));
  fs.writeFileSync(path.join(cwd, 'rfcs', '0042-example.md.bak'), 'backup');
  const output = success(cwd, 'RFC-42').toString();
  const compact = output.slice(0, output.indexOf('\n## Summary') + 1);
  assert.ok(compact.startsWith('# RFC-0042: Café\r\n'));
  assert.ok(compact.includes('- Status: Superseded\r\n'));
  assert.ok(compact.includes('- Supersedes: RFC-0010\r\n'));
  assert.ok(compact.includes('- Superseded by: RFC-0050\r\n'));
  assert.match(compact, /\bv2\.10\b/);
  assert.match(compact, /--header/);
  assert.match(compact, /\b16\b/);
  assert.doesNotMatch(compact, /v2\.9|first draft|continuation|corrects the wording|Authors:|Created:/);
  assert.equal(output.slice(compact.length), body);
  assert.equal(fs.readFileSync(file, 'utf8'), header + body);
});

test('REQ-RDR-002 environment: --header and --full preserve CRLF, UTF-8 and the original final newline state', (t) => {
  const cwd = temporaryRepo(t);
  const file = path.join(cwd, 'rfcs', filename);
  for (const prefix of [header, header.replace('Versions:', 'Other metadata:')]) {
    fs.writeFileSync(file, prefix + body);
    assert.deepEqual(success(cwd, '--header', '042'), Buffer.from(prefix));
    assert.deepEqual(success(cwd, 'RFC-0042', '--full'), Buffer.from(prefix + body));
  }
  fs.writeFileSync(file, 'No heading\n');
  assert.deepEqual(success(cwd, '42', '--full'), Buffer.from('No heading\n'));
});

test('REQ-RDR-003 environment: an unsafe header or boundary returns the entire source and reports fallback', (t) => {
  const cwd = temporaryRepo(t);
  for (const source of [
    header.replace('- Created:', '- New field: keep this\r\n- Created:') + body,
    header.replace('Versions:', 'Stray prose\r\n\r\nVersions:') + body,
    header + 'Unlisted instructions\r\n\r\n' + body,
    header.replace('- Status: Superseded\r\n', '') + body,
    header.slice(0, header.indexOf('Versions:')) + body,
    header + '## Other\r\n\r\n' + body,
    header + '## Summary notes\r\n',
    header,
  ]) {
    fs.writeFileSync(path.join(cwd, 'rfcs', filename), source);
    const { status, stdout, stderr } = read(cwd, ['42']);
    assert.equal(status, 0, stderr);
    assert.deepEqual(stdout, Buffer.from(source));
    assert.match(stderr, /0042/);
    assert.match(stderr, /header|summary|boundary|structure|format/i);
    assert.match(stderr, /fall(?:ing)?[ -]?back|full|entire|whole|unshortened/i);
  }
});

function expectFailure(cwd: string, args: string[], item: RegExp, reason: RegExp, nodeFlags?: string[]): void {
  const { status, stdout, stderr } = read(cwd, args, nodeFlags);
  assert.ok(status !== null && status > 0, args.join(' '));
  assert.equal(stdout.length, 0);
  assert.match(stderr, item);
  assert.match(stderr, reason);
  assert.match(stderr, /--help|--full|usage|\b(?:check|try|run|use|restore|fix|provide|ensure|choose|remove)\b/i, args.join(' '));
}

test('REQ-RDR-004 environment: --help gives syntax and invalid arguments fail with recovery guidance', (t) => {
  const cwd = temporaryRepo(t);
  fs.writeFileSync(path.join(cwd, 'rfcs', filename), header + body);
  const usage = success(cwd, '--help').toString();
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
    expectFailure(cwd, args, /argument|flag|option|number|mode|input|RFC/i, /invalid|missing|require|expect|unknown|extra|duplicate|only|one|specify|must/i);
  }
});

test('REQ-RDR-004 environment: missing, ambiguous and unreadable RFCs and missing header boundaries fail without output', (t) => {
  const cwd = temporaryRepo(t);
  const file = path.join(cwd, 'rfcs', filename);
  expectFailure(cwd, ['42'], /0042/, /missing|not found|no (?:regular |matching )?(?:RFC|file|match)|cannot find|found 0/i);
  for (const source of [header, header + '## Earlier\r\n' + body, header + '## Summary notes\r\n']) {
    fs.writeFileSync(file, source);
    expectFailure(cwd, ['42', '--header'], /0042/, /summary|boundary/i);
  }
  fs.writeFileSync(file, header + body);
  const unreadable = /denied|read|permission|EACCES|EPERM/i;
  expectFailure(cwd, ['42'], /rfcs|0042/i, unreadable, ['--permission', `--allow-fs-read=${root}`]);
  if (process.platform !== 'win32' && process.getuid?.() !== 0) {
    fs.chmodSync(file, 0o000);
    try {
      expectFailure(cwd, ['42'], /0042/, unreadable);
    } finally {
      fs.chmodSync(file, 0o600);
    }
  }
  fs.writeFileSync(path.join(cwd, 'rfcs', '0042-other.md'), header + body);
  expectFailure(cwd, ['42'], /0042/, /ambiguous|multiple|more than one|found 2|two|duplicate/i);
});

test('REQ-RDR-003 environment: nested metadata, extra fields, invalid bytes, mixed endings and unsafe titles preserve the entire file', (t) => {
  const cwd = temporaryRepo(t);
  const invalid = Buffer.from(header + body);
  invalid[invalid.indexOf('mission example')] = 0xff;
  const sources = {
    nested: Buffer.from(header.replace('  and a second author', '  - New field: retain this') + body),
    supersession: Buffer.from(header.replace('  and a second author', '  - Supersedes: RFC-0035') + body),
    extra: Buffer.from(header.replace('Versions:', '- New field: retain this\r\n\r\nVersions:') + body),
    trailing: Buffer.from(header.replace('- Superseded by: RFC-0050', '- Superseded by: RFC-0050\r\n- New field: retain this') + body),
    invalid,
    mixed: Buffer.from(header.replace('Superseded\r\n', 'Superseded\n') + body),
    malformed: Buffer.from(header.replace('# RFC-0042:', '# Note:') + body),
    mismatched: Buffer.from(header.replace('RFC-0042', 'RFC-0043') + body),
  };
  for (const [name, source] of Object.entries(sources)) {
    fs.writeFileSync(path.join(cwd, 'rfcs', filename), source);
    const { status, stdout, stderr } = read(cwd, ['42']);
    assert.equal(status, 0, stderr);
    assert.ok(stdout.equals(source), name);
    assert.match(stderr, /0042/);
    assert.match(stderr, /header|structure|format|utf-?8|encoding|line endings|title/i);
    assert.match(stderr, /fall(?:ing)?[ -]?back|full|entire|whole|unshortened/i);
  }
});

const literalHeadings = ['```md\r\n## Summary\r\n```\r\n\r\n', '~~~\r\n## Summary\r\n~~~\r\n\r\n', '<!--\r\n## Summary\r\n-->\r\n\r\n'];

test('REQ-RDR-002 environment: --header preserves fenced and commented Summary examples before the real heading', (t) => {
  const cwd = temporaryRepo(t);
  for (const example of literalHeadings) {
    const prefix = header + example;
    fs.writeFileSync(path.join(cwd, 'rfcs', filename), prefix + body);
    assert.ok(success(cwd, '42', '--header').equals(Buffer.from(prefix)), example);
  }
});

test('REQ-RDR-004 environment: --header rejects a file whose only Summary is in a fence or comment', (t) => {
  const cwd = temporaryRepo(t);
  for (const example of literalHeadings) {
    fs.writeFileSync(path.join(cwd, 'rfcs', filename), header + example);
    expectFailure(cwd, ['42', '--header'], /0042/, /summary|boundary/i);
  }
});
