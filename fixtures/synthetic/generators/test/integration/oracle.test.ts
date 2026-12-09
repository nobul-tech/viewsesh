// Integration tests of the standard-library Python oracle that checks the
// cc-api-log fixtures (RFC-0002 REQ-PRV-028, RFC-0003 REQ-ING-016;
// D7141-058), run through the oracle runner of tools/repo-check under the
// Python release `.python-version` names, in isolated mode (RFC-0008
// REQ-BLD-078; Design, "Toolchain", the Python bullet: oracle tests are
// integration or conformance tests, never unit tests, and fail naming the
// required release when no interpreter of its minor version is found).
// It replaces the unit test in ../claude-code.test.ts that skips when no
// Python is found ("Changes other documents need", "Still needed").
//
// Run: node --test fixtures/synthetic/generators/test/integration/oracle.test.ts

import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { test } from 'node:test';
import type { TestContext } from 'node:test';

import { findPython, runOracle } from '../../../../../tools/repo-check/src/oracle-runner.ts';
import { cases } from '../../claude-code.ts';
import { blobHash, type Rec } from '../../claude-code/common.ts';

const REPO = path.resolve(import.meta.dirname, '..', '..', '..', '..', '..');
const VERSION_FILE = path.join(REPO, '.python-version');
const ORACLE = path.resolve(import.meta.dirname, '..', 'oracles', 'cc_api_blob_hash.py');

/** A new empty directory under os.tmpdir(), removed when the test ends. */
function tmpDir(t: TestContext): string {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'viewsesh-oracle-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true, maxRetries: 5 }));
  return dir;
}

/** The major and minor version of the release `.python-version` names, for example `3.15`. */
function wantedMinor(): string {
  const release = fs.readFileSync(VERSION_FILE, 'utf8').trim();
  return release.split('.').slice(0, 2).join('.');
}

/** The bytes of a committed or built input of a Claude Code case. */
function input(key: string, file: string): Buffer {
  const c = cases.find((x) => `${x.harness}/${x.name}` === key);
  assert.ok(c !== undefined, `case ${key} is missing`);
  const f = c.files.find((x) => x.path === file);
  if (f !== undefined) return Buffer.isBuffer(f.content) ? f.content : Buffer.from(f.content, 'utf8');
  const b = (c.builtAtTest ?? []).find((x) => x.path === file);
  assert.ok(b !== undefined, `${key}: no input ${file}`);
  return b.build();
}

/** Per api-request-blob line: "<1-based line> ok" or "<line> mismatch", as the oracle prints it. */
function expectedLines(buf: Buffer): string[] {
  const out: string[] = [];
  buf
    .toString('utf8')
    .split('\n')
    .forEach((line, i) => {
      let r: unknown;
      try {
        r = JSON.parse(line);
      } catch {
        return;
      }
      if (r === null || typeof r !== 'object' || Array.isArray(r)) return;
      const rec = r as Rec;
      if (rec.type !== 'api-request-blob') return;
      out.push(`${i + 1} ${rec.hash === blobHash(rec.message as Rec) ? 'ok' : 'mismatch'}`);
    });
  return out;
}

test('REQ-ING-016, REQ-BLD-078 the standard-library Python oracle agrees on both API logs, under the .python-version Python', (t) => {
  const python = findPython(VERSION_FILE);
  const minor = wantedMinor();
  assert.ok(python.command.length > 0, `findPython gives a command; got ${JSON.stringify(python)}`);
  assert.ok(python.version === minor || python.version.startsWith(`${minor}.`), `findPython gives a Python ${minor}; got ${JSON.stringify(python.version)}`);
  const dir = tmpDir(t);
  const logs = [
    ['log.jsonl', input('claude-code/api-log', 'input/cc-api-log.jsonl')],
    ['tampered.jsonl', input('claude-code/api-log-tampered', 'input/cc-api-log-tampered.jsonl')],
  ] as const;
  for (const [name, buf] of logs) {
    const want = expectedLines(buf);
    assert.ok(want.length >= 2, `${name} holds at least two blobs`);
    const f = path.join(dir, name);
    fs.writeFileSync(f, buf);
    const r = runOracle(python, ORACLE, [f]);
    assert.equal(r.status, 0, `the oracle exits 0 on ${name}: ${r.stderr}`);
    const got = r.stdout
      .trim()
      .split(/\r?\n/)
      .map((l) => l.trim());
    assert.deepEqual(got, want, `the oracle agrees on ${name}`);
  }
});

test('REQ-BLD-078 the oracle runner starts the Python it found in isolated mode (-I)', (t) => {
  const python = findPython(VERSION_FILE);
  const script = path.join(tmpDir(t), 'flags.py');
  fs.writeFileSync(script, "import sys\nprint(sys.flags.isolated)\nprint('%d.%d.%d' % sys.version_info[:3])\n");
  const r = runOracle(python, script, []);
  assert.equal(r.status, 0, `the probe exits 0: ${r.stderr}`);
  const [isolated, version] = r.stdout
    .trim()
    .split(/\r?\n/)
    .map((l) => l.trim());
  assert.equal(isolated, '1', `sys.flags.isolated is 1; got ${JSON.stringify(r.stdout)}`);
  assert.equal(version, python.version, 'the oracle ran under the interpreter findPython found');
});

test('REQ-BLD-078 with no Python of the .python-version minor version, the oracle runner fails naming the release', (t) => {
  const versionFile = path.join(tmpDir(t), '.python-version');
  fs.writeFileSync(versionFile, '3.99.0\n');
  assert.throws(
    () => findPython(versionFile),
    (err: unknown) => err instanceof Error && err.message.includes('3.99.0') && err.message.includes('.python-version'),
    'findPython throws an Error naming 3.99.0 and .python-version',
  );
});
