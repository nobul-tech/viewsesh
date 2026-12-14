// #300 and #301 extend the proposed REQ-BLD-215 and REQ-BLD-216. Report times with no speed threshold.
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { test } from 'node:test';

type Report = {
  files: number;
  bytesPerFile: number;
  verifiedRows: number;
  unchanged: boolean;
  pairsMs: Record<string, number[]>;
};

test('Experiment #300 #301 compare complete snapshot pairs across both fixture sizes', { timeout: 300_000 }, async (t) => {
  const candidate = new URL('./isolation-study/benchmark.ts', import.meta.url);
  const reports: Report[] = existsSync(candidate) ? (await import(candidate.href)).run() : [];
  assert.deepEqual(
    reports.map((r) => [r.files, r.bytesPerFile]),
    [
      [128, 4096],
      [4096, 16384],
    ],
  );
  for (const report of reports) {
    assert.equal(report.unchanged, true);
    assert.ok(report.verifiedRows > report.files);
    for (const name of ['porcelain', 'entries', 'metadata', 'contents']) {
      const samples = report.pairsMs[name];
      assert.equal(samples.length, 9);
      assert.ok(samples.every((value) => Number.isFinite(value) && value > 0));
    }
    t.diagnostic('benchmark ' + JSON.stringify(report));
  }
});
