// Single-source GitHub issue form generator and drift checker
// (RFC-0041 REQ-ISS-001, REQ-ISS-002; D2ffd-005, D2ffd-006, D1062-005).
//
// Reads the machine-readable JSON schema in REF-0041-02 inside
// docs/engineering/rfcs/0041-github-issue-governance-reference.md, validates
// every form in memory before writing, serializes deterministic LF-only YAML
// via pinned yaml@2.9.1, and atomically replaces each target via a same-directory
// exclusive ('wx') temporary file with finally cleanup and bounded EPERM/EBUSY
// rename retries.

import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseDocument, stringify } from 'yaml';
import { isMacosMetadata } from './macos-metadata.ts';

const REPO_ROOT = path.resolve(import.meta.dirname, '..', '..', '..');
const REF_REL = 'docs/engineering/rfcs/0041-github-issue-governance-reference.md';
const TEMPLATE_DIR_REL = '.github/ISSUE_TEMPLATE';
const CONFIG_FILE = 'config.yml';

const EXPECTED_FORMS: Readonly<Record<string, { type: 'Bug' | 'Feature'; inputs: number }>> = {
  'bug_report.yml': { type: 'Bug', inputs: 8 },
  'feature_request.yml': { type: 'Feature', inputs: 4 },
  'harness_support.yml': { type: 'Feature', inputs: 8 },
};

const VALID_BODY_TYPES: ReadonlySet<string> = new Set(['markdown', 'checkboxes', 'input', 'textarea', 'dropdown']);
const FORBIDDEN_PUBLIC_META_RE = /Condensed:|Agent-Session:|Specifications and features|Does this need an RFC\?/i;
const RETRY_CODES: ReadonlySet<string> = new Set(['EPERM', 'EACCES', 'EBUSY']);
const DEFAULT_RETRY_DELAYS_MS: readonly number[] = [25, 50, 75, 100, 150];
const SLEEP_BUF = new Int32Array(new SharedArrayBuffer(4));

const USAGE = `Usage: node tools/repo-check/src/issues-sync.ts [--check] [--root <dir>] [--help]

Generates or checks .github/ISSUE_TEMPLATE/*.yml from REF-0041-02 in
docs/engineering/rfcs/0041-github-issue-governance-reference.md
(RFC-0041 REQ-ISS-001, REQ-ISS-002).

Options:
  --check        Compare rendered YAML bytes against disk without writing
  --root <dir>   Repository root directory (defaults to this repository)
  --help, -h     Print this help text

Exit codes: 0 clean, 1 schema/drift/write failure, 2 usage error, 3 internal error.
`;

export interface IssuesSyncResult {
  ok: boolean;
  exitCode: number;
  files: Record<string, string>;
  findings: string[];
  stdout: string;
  stderr: string;
}

export interface IssuesSyncFsOps {
  writeFileSync?: typeof fs.writeFileSync;
  renameSync?: typeof fs.renameSync;
  unlinkSync?: typeof fs.unlinkSync;
}

interface FormBodyItem {
  type: string;
  id?: string;
  attributes: Record<string, unknown>;
  validations?: Record<string, unknown>;
}

interface FormSpec {
  file: string;
  name: string;
  description: string;
  type: 'Bug' | 'Feature';
  labels: string[];
  body: FormBodyItem[];
}

interface Ref004102Schema {
  schemaVersion: number;
  generatedHeader: string;
  config: {
    blank_issues_enabled: boolean;
    contact_links: Array<{ name: string; url: string; about: string }>;
  };
  forms: FormSpec[];
}

const isObj = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);
const isNonEmptyStr = (v: unknown): v is string => typeof v === 'string' && v.trim().length > 0;

function syncSleepMs(ms: number): void {
  if (ms > 0) Atomics.wait(SLEEP_BUF, 0, 0, ms);
}

function formatSchemaFinding(detail: string): string {
  return `REQ-ISS-001 ${REF_REL} (REF-0041-02): ${detail}. Owner: author. Fix: repair REF-0041-02 and run npm run issues:sync. Retest: npm run issues:sync -- --check.`;
}

function extractRef004102Json(markdown: string): { ok: true; raw: string } | { ok: false; detail: string } {
  const lines = markdown.replace(/\r\n/g, '\n').split('\n');
  const startIdx = lines.findIndex((line) => /^##[ \t]+REF-0041-02\s*$/.test(line));
  if (startIdx === -1) return { ok: false, detail: 'missing "## REF-0041-02" heading' };

  let endIdx = lines.length;
  for (let i = startIdx + 1; i < lines.length; i += 1) {
    if (/^##[ \t]+/.test(lines[i])) {
      endIdx = i;
      break;
    }
  }

  let openFence = -1;
  for (let i = startIdx + 1; i < endIdx; i += 1) {
    if (/^```json\s*$/.test(lines[i])) {
      openFence = i;
      break;
    }
  }
  if (openFence === -1) return { ok: false, detail: 'missing fenced ```json block under REF-0041-02' };

  let closeFence = -1;
  for (let i = openFence + 1; i < endIdx; i += 1) {
    if (/^```\s*$/.test(lines[i])) {
      closeFence = i;
      break;
    }
  }
  if (closeFence === -1) return { ok: false, detail: 'unclosed ```json code block under REF-0041-02' };

  return { ok: true, raw: lines.slice(openFence + 1, closeFence).join('\n') };
}

function validateSchema(parsed: unknown): { ok: true; schema: Ref004102Schema } | { ok: false; findings: string[] } {
  const findings: string[] = [];
  if (!isObj(parsed)) return { ok: false, findings: [formatSchemaFinding('REF-0041-02 JSON root must be an object')] };

  if (parsed.schemaVersion !== 1) findings.push(formatSchemaFinding('schemaVersion must be 1'));
  if (!isNonEmptyStr(parsed.generatedHeader) || !parsed.generatedHeader.startsWith('#') || /[\r\n]/.test(parsed.generatedHeader)) {
    findings.push(formatSchemaFinding('generatedHeader must be a single-line YAML comment starting with "#"'));
  }

  if (!isObj(parsed.config)) {
    findings.push(formatSchemaFinding('missing config object'));
  } else {
    if (parsed.config.blank_issues_enabled !== false) findings.push(formatSchemaFinding('config.blank_issues_enabled must be false'));
    if (!Array.isArray(parsed.config.contact_links) || parsed.config.contact_links.length === 0) {
      findings.push(formatSchemaFinding('config.contact_links must be a non-empty array'));
    } else {
      for (let i = 0; i < parsed.config.contact_links.length; i += 1) {
        const link = parsed.config.contact_links[i];
        if (!isObj(link) || !isNonEmptyStr(link.name) || !isNonEmptyStr(link.url) || !isNonEmptyStr(link.about)) {
          findings.push(formatSchemaFinding(`config.contact_links[${i}] must have non-empty name, url, and about strings`));
        }
      }
    }
  }

  if (!Array.isArray(parsed.forms) || parsed.forms.length === 0) {
    findings.push(formatSchemaFinding('forms must be a non-empty array'));
    return { ok: false, findings };
  }

  const seenFiles = new Set<string>();
  for (let i = 0; i < parsed.forms.length; i += 1) {
    const form = parsed.forms[i];
    if (!isObj(form)) {
      findings.push(formatSchemaFinding(`forms[${i}] must be an object`));
      continue;
    }
    const file = form.file;
    if (!isNonEmptyStr(file)) {
      findings.push(formatSchemaFinding(`forms[${i}].file must be a non-empty filename`));
      continue;
    }
    if (!Object.hasOwn(EXPECTED_FORMS, file)) {
      findings.push(formatSchemaFinding(`unlisted output filename "${file}" is forbidden (public Task forms are omitted per D2ffd-006)`));
      continue;
    }
    if (seenFiles.has(file)) {
      findings.push(formatSchemaFinding(`duplicate form filename "${file}"`));
      continue;
    }
    seenFiles.add(file);

    const expected = EXPECTED_FORMS[file];
    if (!isNonEmptyStr(form.name)) findings.push(formatSchemaFinding(`${file}: missing non-empty name`));
    if (!isNonEmptyStr(form.description)) findings.push(formatSchemaFinding(`${file}: missing non-empty description`));
    if (form.type !== expected.type) findings.push(formatSchemaFinding(`${file}: type must be "${expected.type}"`));
    if (!Array.isArray(form.labels) || form.labels.length === 0 || !form.labels.every(isNonEmptyStr)) {
      findings.push(formatSchemaFinding(`${file}: labels must be a non-empty array of strings`));
    }
    if (!Array.isArray(form.body) || form.body.length === 0) {
      findings.push(formatSchemaFinding(`${file}: body must be a non-empty array`));
      continue;
    }

    const first = form.body[0];
    if (!isObj(first) || first.type !== 'markdown' || !isObj(first.attributes) || !isNonEmptyStr(first.attributes.value)) {
      findings.push(formatSchemaFinding(`${file}: body[0] must be a P11 warning markdown block with non-empty attributes.value`));
    }

    let inputCount = 0;
    for (let j = 0; j < form.body.length; j += 1) {
      const item = form.body[j];
      if (!isObj(item) || !isNonEmptyStr(item.type) || !VALID_BODY_TYPES.has(item.type) || !isObj(item.attributes)) {
        findings.push(formatSchemaFinding(`${file}: body[${j}] has missing or invalid type/attributes`));
        continue;
      }
      if (item.type === 'markdown') {
        if (!isNonEmptyStr(item.attributes.value)) findings.push(formatSchemaFinding(`${file}: body[${j}] markdown item lacks attributes.value`));
        continue;
      }

      inputCount += 1;
      if (!isNonEmptyStr(item.id)) findings.push(formatSchemaFinding(`${file}: body[${j}] input lacks non-empty id`));
      if (!isNonEmptyStr(item.attributes.label)) findings.push(formatSchemaFinding(`${file}: body[${j}] input lacks non-empty attributes.label`));

      const metaCheckText = `${typeof item.id === 'string' ? item.id : ''} ${typeof item.attributes.label === 'string' ? item.attributes.label : ''} ${typeof item.attributes.description === 'string' ? item.attributes.description : ''}`;
      if (FORBIDDEN_PUBLIC_META_RE.test(metaCheckText)) {
        findings.push(formatSchemaFinding(`${file}: body[${j}] contains forbidden agent-metadata or retired RFC field`));
      }

      if (item.type === 'checkboxes') {
        const opts = item.attributes.options;
        if (!Array.isArray(opts) || opts.length === 0 || !opts.every((o) => isObj(o) && isNonEmptyStr(o.label))) {
          findings.push(formatSchemaFinding(`${file}: body[${j}] checkboxes lacks valid attributes.options`));
        }
      } else if (item.type === 'dropdown') {
        const opts = item.attributes.options;
        if (!Array.isArray(opts) || opts.length === 0 || !opts.every(isNonEmptyStr)) {
          findings.push(formatSchemaFinding(`${file}: body[${j}] dropdown lacks valid attributes.options`));
        }
      }
    }

    if (inputCount !== expected.inputs) {
      findings.push(formatSchemaFinding(`${file}: expected ${expected.inputs} non-markdown inputs, found ${inputCount}`));
    }
  }

  for (const requiredFile of Object.keys(EXPECTED_FORMS)) {
    if (!seenFiles.has(requiredFile)) findings.push(formatSchemaFinding(`missing required form definition "${requiredFile}"`));
  }

  if (findings.length > 0) return { ok: false, findings };
  return { ok: true, schema: parsed as unknown as Ref004102Schema };
}

function serializeYamlFile(header: string, value: unknown): { ok: true; text: string } | { ok: false; detail: string } {
  const body = stringify(value, { lineWidth: 0 }).replace(/\r\n/g, '\n');
  const raw = `${header}\n${body.endsWith('\n') ? body : `${body}\n`}`;
  if (raw.includes('\r')) return { ok: false, detail: 'serialized YAML contains CR byte' };
  const parsedBack = parseDocument(raw);
  if (parsedBack.errors.length > 0) {
    return { ok: false, detail: `serialized YAML failed parse check: ${parsedBack.errors[0].message.split('\n')[0]}` };
  }
  return { ok: true, text: raw };
}

/**
 * Parses REF-0041-02 under `root`, validates every form and config field in memory,
 * and returns deterministic LF-only YAML bytes for all four `.github/ISSUE_TEMPLATE/*.yml` outputs.
 */
export function renderIssueTemplates(root: string): { ok: true; files: Record<string, string> } | { ok: false; findings: string[] } {
  const refPath = path.join(root, ...REF_REL.split('/'));
  let markdown: string;
  try {
    markdown = fs.readFileSync(refPath, 'utf8');
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    return { ok: false, findings: [formatSchemaFinding(`cannot read ${REF_REL}: ${msg}`)] };
  }

  const extracted = extractRef004102Json(markdown);
  if (!extracted.ok) return { ok: false, findings: [formatSchemaFinding(extracted.detail)] };

  let parsed: unknown;
  try {
    parsed = JSON.parse(extracted.raw);
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    return { ok: false, findings: [formatSchemaFinding(`malformed JSON block: ${msg}`)] };
  }

  const validated = validateSchema(parsed);
  if (!validated.ok) return { ok: false, findings: validated.findings };

  const { schema } = validated;
  const renderedEntries: Array<[string, string]> = [];
  const findings: string[] = [];

  const configRes = serializeYamlFile(schema.generatedHeader, {
    blank_issues_enabled: schema.config.blank_issues_enabled,
    contact_links: schema.config.contact_links,
  });
  if (!configRes.ok) findings.push(formatSchemaFinding(`${CONFIG_FILE}: ${configRes.detail}`));
  else renderedEntries.push([CONFIG_FILE, configRes.text]);

  for (const form of schema.forms) {
    const formObj = {
      name: form.name,
      description: form.description,
      type: form.type,
      labels: form.labels,
      body: form.body,
    };
    const res = serializeYamlFile(schema.generatedHeader, formObj);
    if (!res.ok) findings.push(formatSchemaFinding(`${form.file}: ${res.detail}`));
    else renderedEntries.push([form.file, res.text]);
  }

  if (findings.length > 0) return { ok: false, findings };
  renderedEntries.sort(([a], [b]) => a.localeCompare(b));
  return { ok: true, files: Object.fromEntries(renderedEntries) };
}

/**
 * Compares rendered `.github/ISSUE_TEMPLATE/*.yml` outputs against disk without
 * writing or deleting any files (RFC-0041 REQ-ISS-002).
 */
export function checkIssueTemplates(root: string): IssuesSyncResult {
  const rendered = renderIssueTemplates(root);
  if (!rendered.ok) {
    return {
      ok: false,
      exitCode: 1,
      files: {},
      findings: rendered.findings,
      stdout: '',
      stderr: `${rendered.findings.join('\n')}\n`,
    };
  }

  const tplDir = path.join(root, ...TEMPLATE_DIR_REL.split('/'));
  const findings: string[] = [];
  const expectedNames = Object.keys(rendered.files).sort();
  const expectedSet = new Set(expectedNames);

  if (!fs.existsSync(tplDir)) {
    for (const file of expectedNames) {
      findings.push(
        `REQ-ISS-002 ${TEMPLATE_DIR_REL}/${file}: missing generated template. Owner: author. Fix: run npm run issues:sync. Retest: npm run issues:sync -- --check.`,
      );
    }
  } else {
    for (const file of expectedNames) {
      const fullPath = path.join(tplDir, file);
      if (!fs.existsSync(fullPath)) {
        findings.push(
          `REQ-ISS-002 ${TEMPLATE_DIR_REL}/${file}: missing generated template. Owner: author. Fix: run npm run issues:sync. Retest: npm run issues:sync -- --check.`,
        );
        continue;
      }
      const actual = fs.readFileSync(fullPath, 'utf8');
      if (actual !== rendered.files[file]) {
        findings.push(
          `REQ-ISS-002 ${TEMPLATE_DIR_REL}/${file}: file drifted from REF-0041-02. Owner: author. Fix: run npm run issues:sync. Retest: npm run issues:sync -- --check.`,
        );
      }
    }

    for (const entry of fs.readdirSync(tplDir).sort()) {
      if (isMacosMetadata(entry)) continue;
      if (!expectedSet.has(entry)) {
        findings.push(
          `REQ-ISS-002 ${TEMPLATE_DIR_REL}/${entry}: ungenerated file under ${TEMPLATE_DIR_REL}/ (public Task forms are forbidden per D2ffd-006). Owner: author. Fix: remove the stray template ${TEMPLATE_DIR_REL}/${entry}. Retest: npm run issues:sync -- --check.`,
        );
      }
    }
  }

  if (findings.length > 0) {
    return {
      ok: false,
      exitCode: 1,
      files: rendered.files,
      findings,
      stdout: '',
      stderr: `${findings.join('\n')}\n`,
    };
  }

  return {
    ok: true,
    exitCode: 0,
    files: rendered.files,
    findings: [],
    stdout: `issues:sync --check: OK (${expectedNames.length} templates match REF-0041-02).\n`,
    stderr: '',
  };
}

function atomicWriteTemplate(dir: string, fileName: string, content: string, fsOps: IssuesSyncFsOps | undefined, retryDelaysMs: readonly number[]): void {
  const writeFileSync = fsOps?.writeFileSync ?? fs.writeFileSync;
  const renameSync = fsOps?.renameSync ?? fs.renameSync;
  const unlinkSync = fsOps?.unlinkSync ?? fs.unlinkSync;

  const targetPath = path.join(dir, fileName);
  const tmpName = `.${fileName}.${process.pid}.${crypto.randomBytes(6).toString('hex')}.tmp`;
  const tmpPath = path.join(dir, tmpName);

  let renamed = false;
  try {
    writeFileSync(tmpPath, content, { encoding: 'utf8', flag: 'wx' });
    for (let attempt = 0; ; attempt += 1) {
      try {
        renameSync(tmpPath, targetPath);
        renamed = true;
        return;
      } catch (err) {
        const code = (err as { code?: unknown } | null)?.code;
        if (typeof code === 'string' && RETRY_CODES.has(code) && attempt < retryDelaysMs.length) {
          syncSleepMs(retryDelaysMs[attempt]);
          continue;
        }
        throw err;
      }
    }
  } finally {
    if (!renamed) {
      try {
        unlinkSync(tmpPath);
      } catch {
        // Ignore cleanup error if temp file was never created or already removed.
      }
    }
  }
}

/**
 * Validates REF-0041-02 in memory and atomically writes all four `.github/ISSUE_TEMPLATE/*.yml`
 * files via same-directory `'wx'` temp files with `finally` unlink and bounded rename retries.
 */
export function syncIssueTemplates(root: string, opts?: { fsOps?: IssuesSyncFsOps; retryDelaysMs?: readonly number[] }): IssuesSyncResult {
  const rendered = renderIssueTemplates(root);
  if (!rendered.ok) {
    return {
      ok: false,
      exitCode: 1,
      files: {},
      findings: rendered.findings,
      stdout: '',
      stderr: `${rendered.findings.join('\n')}\n`,
    };
  }

  const tplDir = path.join(root, ...TEMPLATE_DIR_REL.split('/'));
  const retryDelays = opts?.retryDelaysMs ?? DEFAULT_RETRY_DELAYS_MS;
  const names = Object.keys(rendered.files).sort();

  try {
    fs.mkdirSync(tplDir, { recursive: true });
    for (const fileName of names) {
      atomicWriteTemplate(tplDir, fileName, rendered.files[fileName], opts?.fsOps, retryDelays);
    }
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    const finding =
      `REQ-ISS-001 ${TEMPLATE_DIR_REL}: failed to write generated issue templates (${msg}). ` +
      `Owner: author. Fix: recover with npm run issues:sync or git checkout -- .github/ISSUE_TEMPLATE/. Retest: npm run issues:sync -- --check.`;
    return {
      ok: false,
      exitCode: 1,
      files: rendered.files,
      findings: [finding],
      stdout: '',
      stderr: `${finding}\n`,
    };
  }

  return {
    ok: true,
    exitCode: 0,
    files: rendered.files,
    findings: [],
    stdout: `issues:sync: wrote ${names.length} templates to ${TEMPLATE_DIR_REL}/.\n`,
    stderr: '',
  };
}

export function runCli(argv: readonly string[], deps?: { io?: { stdout?: (s: string) => void; stderr?: (s: string) => void } }): number {
  const out = deps?.io?.stdout ?? ((s: string) => process.stdout.write(s));
  const err = deps?.io?.stderr ?? ((s: string) => process.stderr.write(s));

  let check = false;
  let root = REPO_ROOT;

  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === '--help' || arg === '-h') {
      out(USAGE);
      return 0;
    }
    if (arg === '--check') {
      check = true;
    } else if (arg === '--root') {
      const val = argv[++i];
      if (val === undefined || val === '' || !fs.existsSync(val) || !fs.statSync(val).isDirectory()) {
        err(`issues:sync: invalid or missing --root directory: ${val ?? '(none)'}.\n\n${USAGE}`);
        return 2;
      }
      root = path.resolve(val);
    } else {
      err(`issues:sync: unknown argument ${arg}.\n\n${USAGE}`);
      return 2;
    }
  }

  try {
    const res = check ? checkIssueTemplates(root) : syncIssueTemplates(root);
    if (res.stdout) out(res.stdout);
    if (res.stderr) err(res.stderr);
    return res.exitCode;
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e);
    err(`issues:sync: internal error: ${msg}. Owner: author. Fix: inspect ${REF_REL} and permissions, then run npm run issues:sync -- --check.\n`);
    return 3;
  }
}

if (process.argv[1] !== undefined && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  process.exitCode = runCli(process.argv.slice(2));
}
