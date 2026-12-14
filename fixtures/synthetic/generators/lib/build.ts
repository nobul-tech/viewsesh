// Test-time building (fixtures/synthetic/README.md rule 5): binary inputs are
// committed as text sources and built into a temporary directory when a test
// runs. Only tests call this; nothing it writes is ever committed.

import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';

import { isMacosMetadata } from '../../../../tools/repo-check/src/macos-metadata.ts';
import type { BuiltAtTest } from './case.ts';

/** Builds a SQLite database at `dbPath` by running the SQL text of `sqlPath`. */
export function buildSqlite(sqlPath: string, dbPath: string): void {
  const sql = fs.readFileSync(sqlPath, 'utf8');
  fs.rmSync(dbPath, { force: true });
  const db = new DatabaseSync(dbPath);
  try {
    db.exec(sql);
  } finally {
    db.close();
  }
}

// macOS metadata files are never a case's input (REQ-BLD-183, D65ce-036).
function walk(dir: string, rel: string, out: string[]): void {
  for (const e of fs.readdirSync(path.join(dir, rel), { withFileTypes: true })) {
    if (isMacosMetadata(e.name)) continue;
    const r = rel === '' ? e.name : `${rel}/${e.name}`;
    if (e.isDirectory()) walk(dir, r, out);
    else if (e.isFile()) out.push(r);
  }
}

/**
 * Copies a case's `input/` tree into `outDir` (which becomes the root an
 * adapter is given), builds each `<name>.sql` into the SQLite database
 * `<name>`, and writes the case's test-time inputs. Returns the paths made,
 * `/`-separated and sorted.
 */
export function materializeCase(caseDir: string, outDir: string, builtAtTest: BuiltAtTest[] = []): string[] {
  const inputDir = path.join(caseDir, 'input');
  const sources: string[] = [];
  if (fs.existsSync(inputDir)) walk(inputDir, '', sources);
  const made: string[] = [];
  for (const rel of sources) {
    const from = path.join(inputDir, ...rel.split('/'));
    if (rel.endsWith('.sql')) {
      const target = rel.slice(0, -'.sql'.length);
      const to = path.join(outDir, ...target.split('/'));
      fs.mkdirSync(path.dirname(to), { recursive: true });
      buildSqlite(from, to);
      made.push(target);
    } else {
      const to = path.join(outDir, ...rel.split('/'));
      fs.mkdirSync(path.dirname(to), { recursive: true });
      fs.copyFileSync(from, to);
      made.push(rel);
    }
  }
  for (const b of builtAtTest) {
    const rel = b.path.slice('input/'.length);
    const to = path.join(outDir, ...rel.split('/'));
    fs.mkdirSync(path.dirname(to), { recursive: true });
    fs.writeFileSync(to, b.build());
    made.push(rel);
  }
  return made.sort();
}
