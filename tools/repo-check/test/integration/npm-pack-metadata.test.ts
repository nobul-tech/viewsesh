// REQ-BLD-182 (RFC-0008, "macOS metadata files"; D65ce-036): when
// `npm pack` packs a workspace whose directory holds macOS metadata files
// (`.DS_Store`, or a name starting with `._`) at its root and in each
// directory its `files` field names, the package holds none of them.
//
// For each workspace discoverWorkspaces finds, the test copies its
// package.json and each path its `files` field names into a directory under
// os.tmpdir(), plants `.DS_Store`, `._x` and `._x.js` at the root and in each
// of those directories, and lists the package with
// `npm pack --dry-run --json --ignore-scripts`. If one is listed, the
// workspace gains a `files` exclusion or an `.npmignore` line before the
// change merges (Design, "macOS metadata files").

import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import type { TestContext } from 'node:test';
import { test } from 'node:test';
import { isMacosMetadata } from '../../src/macos-metadata.ts';
import { abs, discoverWorkspaces, isObject } from '../../src/repo.ts';
import { REPO_ROOT } from '../fixture-repo.ts';

/** The start of an AppleDouble header (magic, version 2), then its filler. */
const APPLE_DOUBLE = Buffer.concat([Buffer.from([0x00, 0x05, 0x16, 0x07, 0x00, 0x02, 0x00, 0x00]), Buffer.from('Mac OS X        ', 'latin1')]);

const PLANTED = ['.DS_Store', '._x', '._x.js'];

function tempDir(t: TestContext): string {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'viewsesh-npm-pack-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true, maxRetries: 5 }));
  return dir;
}

// npm as the CI release tool runs it: through npm_execpath when npm started
// this test run, otherwise the npm on PATH.
function npm(args: string[], cwd: string): { code: number; stdout: string; output: string } {
  const env: Record<string, string | undefined> = {};
  for (const [key, value] of Object.entries(process.env)) {
    if (!key.startsWith('npm_') && key !== 'NODE_TEST_CONTEXT') env[key] = value;
  }
  const execPath = process.env.npm_execpath;
  const options = { cwd, env, encoding: 'utf8' as const, maxBuffer: 1 << 26 };
  const win = process.platform === 'win32';
  const r =
    execPath !== undefined && fs.existsSync(execPath) && !/\.(?:cmd|bat)$/i.test(execPath)
      ? spawnSync(process.execPath, [execPath, ...args], options)
      : spawnSync(win ? 'npm.cmd' : 'npm', args, { ...options, shell: win });
  return { code: r.status ?? 1, stdout: r.stdout ?? '', output: `${r.stdout ?? ''}${r.stderr ?? ''}${r.error?.message ?? ''}` };
}

// The leading directory of a `files` entry before any glob character: the
// directory the entry names, or the one its pattern starts in.
function literalDir(entry: string): string {
  const parts = entry.replace(/^\.?\//, '').split('/');
  const out: string[] = [];
  for (const part of parts) {
    if (/[*?[\]{}!]/.test(part)) break;
    out.push(part);
  }
  return out.join('/');
}

for (const ws of discoverWorkspaces(REPO_ROOT)) {
  test(`REQ-BLD-182 npm pack of ${ws.dir} with .DS_Store, ._x and ._x.js planted lists none of them`, (t) => {
    assert.ok(isObject(ws.manifest), `${ws.manifestPath} is a JSON object`);
    const dir = tempDir(t);
    fs.copyFileSync(abs(REPO_ROOT, ws.manifestPath), path.join(dir, 'package.json'));
    const files = Array.isArray(ws.manifest.files) ? ws.manifest.files.filter((f): f is string => typeof f === 'string') : [];
    const plantDirs = new Set<string>(['']);
    // Directories whose every file npm packs: the root when `files` is
    // absent, and each directory a `files` entry names without a glob.
    const packedDirs = new Set<string>(files.length === 0 ? [''] : []);
    for (const entry of files) {
      const lit = literalDir(entry);
      const from = abs(REPO_ROOT, `${ws.dir}/${lit}`);
      const to = path.join(dir, ...lit.split('/').filter((s) => s !== ''));
      if (lit !== '' && fs.existsSync(from) && fs.statSync(from).isFile()) {
        fs.mkdirSync(path.dirname(to), { recursive: true });
        fs.copyFileSync(from, to);
        plantDirs.add(path.posix.dirname(lit) === '.' ? '' : path.posix.dirname(lit));
      } else {
        if (lit !== '' && fs.existsSync(from)) fs.cpSync(from, to, { recursive: true, filter: (src) => !isMacosMetadata(src) });
        fs.mkdirSync(to, { recursive: true });
        plantDirs.add(lit);
        if (lit !== '' && lit === entry.replace(/^\.?\//, '').replace(/\/+$/, '')) packedDirs.add(lit);
      }
    }
    // A clean control file beside the planted ones proves each packed
    // directory's files reach the package.
    const controls: string[] = [];
    for (const d of plantDirs) {
      const at = d.split('/').filter((s) => s !== '');
      for (const name of PLANTED) fs.writeFileSync(path.join(dir, ...at, name), APPLE_DOUBLE);
      if (!packedDirs.has(d)) continue;
      fs.writeFileSync(path.join(dir, ...at, 'macos-metadata-control.js'), 'export {};\n');
      controls.push([...at, 'macos-metadata-control.js'].join('/'));
    }

    const r = npm(['pack', '--dry-run', '--json', '--ignore-scripts'], dir);
    assert.equal(r.code, 0, r.output);
    // npm 11 prints an array with one package; npm 12 an object keyed by the
    // package name.
    const report: unknown = JSON.parse(r.stdout);
    const entries = Array.isArray(report) ? report : isObject(report) ? Object.values(report) : [];
    const pkg = entries[0];
    assert.ok(entries.length === 1 && isObject(pkg) && Array.isArray(pkg.files), r.stdout);
    const listed = (pkg.files as unknown[]).map((f) => (isObject(f) && typeof f.path === 'string' ? f.path : ''));
    assert.ok(listed.includes('package.json'), `npm pack lists package.json: ${JSON.stringify(listed)}`);
    for (const c of controls) assert.ok(listed.includes(c), `npm pack lists the control ${c}: ${JSON.stringify(listed)}`);
    assert.deepEqual(
      listed.filter((p) => isMacosMetadata(p)),
      [],
      `planted in ${[...plantDirs].map((d) => (d === '' ? '<root>' : d)).join(', ')}`,
    );
  });
}
