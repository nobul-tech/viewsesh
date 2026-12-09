// One adapter conformance case (RFC-0003 test plan, row 1): the input files
// under `<harness>/<case>/input/` and a `case.json` that says what the case
// proves and holds the placeholder for its expected records, which wait for
// the adapters.

export interface FixtureFile {
  /** Path in the case directory, `/`-separated, under `input/`. */
  path: string;
  content: Buffer | string;
}

/** An input too large, compressed or binary to commit; built into a temporary directory at test time (README rule 5). */
export interface BuiltAtTest {
  /** Path in the case directory, `/`-separated, under `input/`. */
  path: string;
  description: string;
  build: () => Buffer;
}

export interface CaseSpec {
  /** Adapter name (RFC-0003 "Adapters"), or `router` for cases of the JSON Lines router. */
  harness: string;
  /** Case directory name: lower-case letters, digits and hyphens. */
  name: string;
  /** Repository path of the generator module. */
  generator: string;
  /** Requirement IDs the case serves. */
  requirements: string[];
  /** What the case proves, in one or two sentences. */
  purpose: string;
  /** What the expected records will hold once the adapter exists. */
  expected: string;
  /** Shapes the case leaves out or could not express as text, with the reason. */
  notes?: string[];
  files: FixtureFile[];
  builtAtTest?: BuiltAtTest[];
}

const NAME_RE = /^[a-z0-9][a-z0-9-]*$/;

function checkPath(p: string, where: string): void {
  const parts = p.split('/');
  const bad =
    p.includes('\\') ||
    parts[0] !== 'input' ||
    parts.length < 2 ||
    parts.some((s) => s === '' || s === '.' || s === '..');
  if (bad) throw new Error(`${where}: path ${JSON.stringify(p)} must be a relative /-separated path under input/`);
}

/** Checks a case and returns its key `<harness>/<name>`. */
export function checkCase(spec: CaseSpec): string {
  if (!NAME_RE.test(spec.harness)) throw new Error(`harness ${JSON.stringify(spec.harness)} is not a lower-case name`);
  if (!NAME_RE.test(spec.name)) throw new Error(`case ${JSON.stringify(spec.name)} is not a lower-case name`);
  const key = `${spec.harness}/${spec.name}`;
  const seen = new Set<string>();
  for (const f of [...spec.files, ...(spec.builtAtTest ?? [])]) {
    checkPath(f.path, key);
    if (seen.has(f.path)) throw new Error(`${key}: duplicate path ${f.path}`);
    seen.add(f.path);
  }
  if (spec.requirements.length === 0) throw new Error(`${key}: names no requirement`);
  return key;
}

/** The case.json text: what the case is, and the placeholder for its expected records and manifest. */
export function caseJson(spec: CaseSpec): string {
  const meta = {
    harness: spec.harness,
    case: spec.name,
    synthetic: true,
    generator: spec.generator,
    requirements: spec.requirements,
    purpose: spec.purpose,
    inputs: spec.files.map((f) => f.path).sort(),
    builtAtTest: (spec.builtAtTest ?? []).map((b) => ({ path: b.path, description: b.description })),
    notes: spec.notes ?? [],
    expected: {
      status: 'pending-adapter',
      records: spec.expected,
      manifest: 'pending-adapter',
    },
  };
  return `${JSON.stringify(meta, null, 2)}\n`;
}

/** The files of one case, keyed by their path under fixtures/synthetic/. */
export function renderCase(spec: CaseSpec): Map<string, Buffer> {
  const key = checkCase(spec);
  const out = new Map<string, Buffer>();
  for (const f of spec.files) {
    out.set(`${key}/${f.path}`, Buffer.isBuffer(f.content) ? Buffer.from(f.content) : Buffer.from(f.content, 'utf8'));
  }
  out.set(`${key}/case.json`, Buffer.from(caseJson(spec), 'utf8'));
  return out;
}
