// fixtures/synthetic/MANIFEST.json: one entry per committed fixture with its
// path, SHA-256, size, generator, case and `synthetic: true` (README rule 2;
// RFC-0005 REQ-HRN-030), and the inputs built at test time.

import { createHash } from 'node:crypto';

import { renderCase, type CaseSpec } from './case.ts';

export const MANIFEST_PATH = 'fixtures/synthetic/MANIFEST.json';
const PREFIX = 'fixtures/synthetic/';

export function buildManifest(cases: CaseSpec[]): string {
  const files: Record<string, unknown>[] = [];
  const built: Record<string, unknown>[] = [];
  for (const spec of cases) {
    const key = `${spec.harness}/${spec.name}`;
    for (const [p, bytes] of renderCase(spec)) {
      // The SHA-256 of a committed fixture file's bytes, for MANIFEST.json's
      // integrity list (README rule 2); synthetic credential-shaped files
      // are hashed as files, and no password is stored or checked. CodeQL
      // js/insufficient-password-hash here is triaged as a false positive
      // (mission 305f-15-ci, RFI 305f-5).
      files.push({
        path: `${PREFIX}${p}`,
        // codeql[js/insufficient-password-hash]
        sha256: createHash('sha256').update(bytes).digest('hex'),
        bytes: bytes.length,
        generator: spec.generator,
        case: key,
        synthetic: true,
      });
    }
    for (const b of spec.builtAtTest ?? []) {
      built.push({ path: `${PREFIX}${key}/${b.path}`, generator: spec.generator, case: key, description: b.description });
    }
  }
  const byPath = (a: Record<string, unknown>, b: Record<string, unknown>): number =>
    (a.path as string) < (b.path as string) ? -1 : (a.path as string) > (b.path as string) ? 1 : 0;
  files.sort(byPath);
  built.sort(byPath);
  const manifest = {
    version: 1,
    about:
      'Every committed fixture under fixtures/synthetic/ with its SHA-256; all are synthetic (README.md). ' +
      'builtAtTest lists inputs the generators build into a temporary directory at test time; they are never committed. ' +
      'Regenerate with: node fixtures/synthetic/generators/generate.ts',
    files,
    builtAtTest: built,
  };
  return `${JSON.stringify(manifest, null, 2)}\n`;
}
