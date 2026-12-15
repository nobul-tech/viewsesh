// Harness files and the generated harness matrix: REQ-HEN-001, 003, 004, 005,
// 006, 007, 011 and 012 (RFC-0017). Runs when tools/harness-eval/models.json
// exists. Plain Node 26 built-ins only.

import fs from 'node:fs';
import path from 'node:path';
import { isMacosMetadata } from '../../repo-check/src/macos-metadata.ts';
import { checkQualification, type Qualification, repositoryFile } from './qualification.ts';
import { escapeCell, generatedComment, toggleFence, wrapText } from './sync.ts';

/** Repository path of the generated harness matrix (REQ-HEN-007). */
export const HARNESS_MATRIX_PATH = 'docs/engineering/harness-matrix.md';

const MODELS_PATH = 'tools/harness-eval/models.json';
const HARNESS_DIR = 'agents/harnesses';
// RFC-0017's transition covers only the original keys until #201.
const PRE_TEMPLATE = new Set(['claude-code', 'cursor', 'antigravity']);
const pending = (root: string, key: string) => PRE_TEMPLATE.has(key) && !fs.existsSync(absPath(root, `${HARNESS_DIR}/${key}.json`));
const TEMPLATE_PATH = 'rfcs/TEMPLATE.md';

const ARTIFACT_TYPES: readonly string[] = [
  'guides',
  'principles',
  'area-rules',
  'hooks',
  'subagents',
  'skills',
  'saved-prompts',
  'context-profiles',
  'permissions',
];

/** RFC-0017 Design, "Fixed sections": the headings inside `## Design`, in order. */
const FIXED_HEADINGS: readonly string[] = [
  '### Harness and versions',
  '### Loading order',
  '### Sign-in',
  '### Permission model',
  '### Subagent channel',
  '### Attestation adapter',
  '### Artifact delivery',
  ...ARTIFACT_TYPES.map((type) => `#### \`${type}\``),
  '### Evaluation launch',
  '### Gaps and compensating controls',
];

/** RFC-0017 Design, "Evaluation launch": the row labels of the table. */
const LAUNCH_ROWS: readonly string[] = [
  'When',
  'Where',
  'Command and flags',
  'Environment',
  'Sign-in',
  'Model',
  'Allow list',
  'Timeouts',
  'Output format',
  'Working directory',
];

const ENFORCEMENT = new Set(['blocks', 'advises', 'absent']);
const DELIVERED_ENFORCEMENT = new Set(['blocks', 'advises']);
const LIVE_COMMAND = 'npm run harness:live';

type Json = Record<string, unknown>;

type Cell = {
  enforcement: string;
  delivery?: string;
  verifiedVersion?: string;
  probe?: string;
  gap?: string;
  compensatingControl?: string;
};

type Launch = {
  when: string[];
  where: string;
  command: string;
  args: string[];
  set: [string, string][];
  unset: string[];
  launchAgent: string;
  signIn: string;
  model: string;
  allowList: string;
  timeouts: string;
  outputFormat: string;
  workingDirectory: string;
  isolationGap?: string;
};

type Harness = { key: string; name: string; cells: Map<string, Cell>; launch: Launch; qualification?: Qualification };

function absPath(root: string, relPosix: string): string {
  return path.join(root, ...relPosix.split('/'));
}

const isObject = (v: unknown): v is Json => typeof v === 'object' && v !== null && !Array.isArray(v);
const isFilled = (v: unknown): v is string => typeof v === 'string' && v.trim() !== '';

function readJson(full: string): { ok: true; value: unknown } | { ok: false; reason: string } {
  try {
    return { ok: true, value: JSON.parse(fs.readFileSync(full, 'utf8')) };
  } catch (err) {
    return { ok: false, reason: err instanceof SyntaxError ? 'malformed JSON' : 'unreadable file' };
  }
}

/** The harness keys and models of tools/harness-eval/models.json, in file order; undefined when the file is absent. */
function readModels(root: string, errors: string[]): Map<string, unknown> | undefined {
  const full = absPath(root, MODELS_PATH);
  if (!fs.existsSync(full)) return undefined;
  const parsed = readJson(full);
  if (!parsed.ok || !isObject(parsed.value) || !isObject(parsed.value.harnesses)) {
    const cause = parsed.ok ? 'it holds no harnesses object' : `it is not valid JSON (${parsed.reason})`;
    errors.push(`REQ-HEN-011 ${MODELS_PATH}: ${cause}. Correct ${MODELS_PATH} so that harnesses maps each harness key to its model.`);
    return new Map();
  }
  return new Map(Object.entries(parsed.value.harnesses).map(([key, entry]) => [key, isObject(entry) ? entry.model : undefined]));
}

function harnessFileNames(root: string): string[] {
  const dir = absPath(root, HARNESS_DIR);
  if (!fs.existsSync(dir)) return [];
  return fs
    .readdirSync(dir)
    .filter((f) => !isMacosMetadata(f) && f.endsWith('.json'))
    .sort();
}

const isRfcPath = (rel: string): boolean => /^rfcs\/[^/]+\.md$/.test(rel);

/** The `rfc` paths that harness files name and that exist (RFC-0017, "Harness file"). */
function harnessRfcPaths(root: string): Set<string> {
  const paths = new Set<string>();
  for (const file of harnessFileNames(root)) {
    const parsed = readJson(absPath(root, `${HARNESS_DIR}/${file}`));
    if (!parsed.ok || !isObject(parsed.value)) continue;
    const rfc = parsed.value.rfc;
    if (isFilled(rfc) && isRfcPath(rfc) && repositoryFile(root, rfc)) paths.add(rfc);
  }
  return paths;
}

/** Lines of `markdown` with the lines inside fenced code blocks replaced by empty strings. */
function unfencedLines(markdown: string): string[] {
  let fence: string | undefined;
  return markdown
    .replace(/\r\n/g, '\n')
    .split('\n')
    .map((line) => {
      const { next, isFence } = toggleFence(line, fence);
      const inside = fence !== undefined || isFence;
      fence = next;
      return inside ? '' : line;
    });
}

const splitRow = (line: string): string[] =>
  line
    .trim()
    .replace(/^\|/, '')
    .replace(/(?<!\\)\|$/, '')
    .split(/(?<!\\)\|/)
    .map((c) => c.trim());

/** Requirement rows of the `| ID | Requirement ... |` tables among `lines`. */
function requirementRows(lines: readonly string[]): { id: string; text: string; line: string }[] {
  const rows: { id: string; text: string; line: string }[] = [];
  for (let i = 0; i + 1 < lines.length; i += 1) {
    if (!/^\|\s*ID\s*\|\s*Requirement\b/.test(lines[i]) || !/^\|[\s:|-]+$/.test(lines[i + 1].trim())) continue;
    for (let j = i + 2; j < lines.length && lines[j].trim().startsWith('|'); j += 1) {
      const cells = splitRow(lines[j]);
      rows.push({ id: cells[0].replaceAll('`', ''), text: cells.slice(1).join(' | '), line: lines[j] });
      i = j;
    }
  }
  return rows;
}

/** Lines from the heading matching `heading` up to the next heading of level `level` or higher. */
function sectionLines(lines: readonly string[], heading: RegExp, level: number): string[] | undefined {
  const start = lines.findIndex((l) => heading.test(l));
  if (start === -1) return undefined;
  const stop = new RegExp(`^#{1,${level}}\\s`);
  let end = start + 1;
  while (end < lines.length && !stop.test(lines[end])) end += 1;
  return lines.slice(start + 1, end);
}

/** Every known probe ID: unsuperseded RFC-0014 live-loading rows, and harness RFC rows naming npm run harness:live. */
export function loadKnownProbes(root: string): Set<string> {
  const known = new Set<string>();
  const rfcsDir = absPath(root, 'rfcs');
  const rfc0014 = fs.existsSync(rfcsDir) ? fs.readdirSync(rfcsDir).find((f) => /^0014-.*\.md$/.test(f)) : undefined;
  if (rfc0014 !== undefined && repositoryFile(root, `rfcs/${rfc0014}`)) {
    const lines = unfencedLines(fs.readFileSync(path.join(rfcsDir, rfc0014), 'utf8'));
    const live = sectionLines(lines, /^###\s+Live-loading tier\s*$/, 3) ?? [];
    for (const row of requirementRows(live)) if (!row.text.startsWith('Superseded by')) known.add(row.id);
  }
  for (const rel of harnessRfcPaths(root)) {
    for (const row of requirementRows(unfencedLines(fs.readFileSync(absPath(root, rel), 'utf8')))) {
      if (!row.text.startsWith('Superseded by') && row.line.includes(LIVE_COMMAND)) known.add(row.id);
    }
  }
  return known;
}

/** True when `id` is a known probe (RFC-0017 "Harness file", `probe`), with harness RFCs resolved from the harness files under `root`. */
export function isKnownProbe(root: string, id: string): boolean {
  return loadKnownProbes(root).has(id);
}

/** REQ-HEN-003: the fixed headings of `## Design` and the rows of its `### Evaluation launch` table. */
function checkHarnessRfc(root: string, rel: string, errors: string[]): void {
  const lines = unfencedLines(fs.readFileSync(absPath(root, rel), 'utf8'));
  const design = sectionLines(lines, /^##\s+Design\s*$/, 2);
  if (design === undefined) {
    errors.push(
      `REQ-HEN-003 ${rel}: the RFC has no ## Design section, so heading "${FIXED_HEADINGS[0]}" is missing. Add ## Design with the headings of RFC-0017 Design, "Fixed sections", in their order.`,
    );
    return;
  }
  const found = design.filter((l) => /^#{3,4}\s/.test(l)).map((l) => l.trim().replace(/\s+/g, ' '));
  const at = FIXED_HEADINGS.findIndex((heading, i) => found[i] !== heading);
  if (at !== -1) {
    const actual = found[at] === undefined ? 'the end of ## Design' : 'a different heading';
    errors.push(
      `REQ-HEN-003 ${rel}: heading "${FIXED_HEADINGS[at]}" is missing or misplaced (found ${actual} in its place). Add or reorder it as RFC-0017 Design, "Fixed sections", lists.`,
    );
  }
  const launch = sectionLines(design, /^###\s+Evaluation launch\s*$/, 3);
  if (launch === undefined) return;
  const labels = new Set(launch.filter((l) => l.trim().startsWith('|')).map((l) => splitRow(l)[0].replace(/[`*]/g, '').trim()));
  const missing = LAUNCH_ROWS.find((row) => !labels.has(row));
  if (missing !== undefined) {
    errors.push(`REQ-HEN-003 ${rel}: the ### Evaluation launch table lacks row "${missing}". Add the row as RFC-0017 Design, "Evaluation launch", lists.`);
  }
}

/** REQ-HEN-005: one artifact cell; returns the cell when valid. */
function checkCell(file: string, key: string, type: string, raw: unknown, known: Set<string>, errors: string[]): Cell | undefined {
  const fail = (field: string, cause: string): undefined => {
    errors.push(
      `REQ-HEN-005 ${file}: harness ${key}, artifact type ${type}, field ${field}: ${cause}. Fill the cell or declare its gap and compensatingControl (RFC-0017 Design, "Harness file").`,
    );
    return undefined;
  };
  if (!isObject(raw)) return fail('delivery', 'the cell is not an object');
  const filledOrMissing = (field: string): string | undefined => (field in raw && !isFilled(raw[field]) ? field : undefined);
  const isGap = 'gap' in raw || 'compensatingControl' in raw;
  if ('enforcement' in raw && !ENFORCEMENT.has(raw.enforcement as string)) {
    return fail('enforcement', 'use blocks, advises or absent');
  }
  if (isGap) {
    for (const field of ['enforcement', 'gap', 'compensatingControl']) if (!isFilled(raw[field])) return fail(field, 'a gap cell needs it non-empty');
    for (const field of ['delivery', 'verifiedVersion', 'probe']) if (filledOrMissing(field)) return fail(field, 'it is present but empty');
  } else {
    for (const field of ['delivery', 'enforcement', 'verifiedVersion', 'probe']) {
      if (!isFilled(raw[field])) return fail(field, 'a delivered cell needs it non-empty');
    }
    if (!DELIVERED_ENFORCEMENT.has(raw.enforcement as string)) {
      return fail('enforcement', 'absent needs a gap and compensatingControl; a delivered cell is blocks or advises');
    }
  }
  if (isFilled(raw.probe) && !known.has(raw.probe)) {
    return fail(
      'probe',
      `unknown probe; name an unsuperseded requirement of RFC-0014's Live-loading tier or a harness RFC requirement whose text names ${LIVE_COMMAND}`,
    );
  }
  const cell: Cell = { enforcement: raw.enforcement as string };
  for (const field of ['delivery', 'verifiedVersion', 'probe', 'gap', 'compensatingControl'] as const) {
    if (isFilled(raw[field])) cell[field] = raw[field];
  }
  return cell;
}

/** REQ-HEN-006: evaluationLaunch; returns it when valid. */
function checkLaunch(file: string, key: string, raw: unknown, model: unknown, errors: string[]): Launch | undefined {
  const before = errors.length;
  const fail = (field: string, cause: string): void => {
    errors.push(
      `REQ-HEN-006 ${file}: harness ${key}, field ${field}: ${cause}. Correct the harness file and its harness RFC's "Evaluation launch" together (RFC-0017 Design, "Evaluation launch").`,
    );
  };
  if (!isObject(raw)) {
    fail('evaluationLaunch', 'missing or not an object');
    return undefined;
  }
  const strings = ['where', 'command', 'signIn', 'model', 'allowList', 'timeouts', 'outputFormat', 'workingDirectory'];
  const field = (name: string): string => `evaluationLaunch.${name}`;
  if (!Array.isArray(raw.when) || raw.when.length === 0 || !raw.when.every(isFilled)) fail(field('when'), 'needs a non-empty array of non-empty strings');
  for (const name of strings) if (!isFilled(raw[name])) fail(field(name), 'needs a non-empty string');
  if (!Array.isArray(raw.args) || raw.args.length === 0 || !raw.args.every(isFilled)) {
    fail(field('args'), 'needs an array of non-empty arguments');
  } else {
    const placeholders = ['<prompt>', '<model>'];
    if (raw.allowListOnCommandLine === true) placeholders.push('<allow-list>');
    else if ('allowListOnCommandLine' in raw && typeof raw.allowListOnCommandLine !== 'boolean')
      fail(field('allowListOnCommandLine'), 'use a boolean to declare the command-line transport');
    for (const placeholder of placeholders) {
      if (!raw.args.some((a: string) => a.includes(placeholder))) fail(field('args'), `lacks the ${placeholder} placeholder`);
    }
  }
  const env = raw.environment;
  if (!isObject(env)) {
    fail(field('environment'), 'missing or not an object');
  } else {
    if (!isObject(env.set) || !Object.values(env.set).every((v) => typeof v === 'string')) fail(field('environment.set'), 'needs an object of strings');
    if (!Array.isArray(env.unset) || !env.unset.every((v) => typeof v === 'string')) fail(field('environment.unset'), 'needs an array of strings');
    if (!isFilled(env.launchAgent)) fail(field('environment.launchAgent'), 'needs a non-empty string');
  }
  if ('isolationGap' in raw && !isFilled(raw.isolationGap)) fail(field('isolationGap'), 'present but empty; remove it or name the gap');
  if (!isFilled(model)) {
    fail(field('model'), `${MODELS_PATH} needs a non-empty model for ${key}`);
  } else if (isFilled(raw.model) && raw.model !== model) {
    fail(field('model'), `model differs from the ${MODELS_PATH} entry for ${key}`);
  }
  if (errors.length > before || !isObject(env)) return undefined;
  const text = (name: string): string => raw[name] as string;
  return {
    when: raw.when as string[],
    where: text('where'),
    command: text('command'),
    args: raw.args as string[],
    set: Object.entries(env.set as Record<string, string>),
    unset: env.unset as string[],
    launchAgent: env.launchAgent as string,
    signIn: text('signIn'),
    model: text('model'),
    allowList: text('allowList'),
    timeouts: text('timeouts'),
    outputFormat: text('outputFormat'),
    workingDirectory: text('workingDirectory'),
    ...(isFilled(raw.isolationGap) ? { isolationGap: raw.isolationGap } : {}),
  };
}

/** REQ-HEN-001, 004, 005, 006: one harness file; returns the harness when valid. */
function checkHarnessFile(root: string, key: string, model: unknown, known: Set<string>, checkedRfcs: Set<string>, errors: string[]): Harness | undefined {
  const file = `${HARNESS_DIR}/${key}.json`;
  const before = errors.length;
  const parsed = readJson(absPath(root, file));
  if (!parsed.ok || !isObject(parsed.value)) {
    const cause = parsed.ok ? 'it is not a JSON object' : `it is not valid JSON (${parsed.reason})`;
    errors.push(`REQ-HEN-004 ${file}: ${cause}. Correct the harness file to the schema of RFC-0017 Design, "Harness file".`);
    return undefined;
  }
  const h = parsed.value;
  if (h.schemaVersion !== 1) {
    errors.push(`REQ-HEN-004 ${file}: field schemaVersion requires version 1. Set schemaVersion to 1 and follow RFC-0017 Design, "Harness file".`);
    return undefined;
  }
  if (h.harness !== key) {
    errors.push(`REQ-HEN-004 ${file}: field harness must match ${key}, the file name's key. Set harness to ${key}.`);
  }
  for (const name of ['name', 'versionLine', 'verifiedVersion']) {
    if (!isFilled(h[name])) errors.push(`REQ-HEN-004 ${file}: field ${name} is missing or empty. Set ${name} to a non-empty string.`);
  }
  const rfc = h.rfc;
  if (!isFilled(rfc) || !isRfcPath(rfc) || !repositoryFile(root, rfc)) {
    const cause = !isFilled(rfc) ? 'field rfc is missing or empty' : 'field rfc must name an existing file in rfcs/';
    errors.push(
      `REQ-HEN-001 REQ-HEN-011 ${file}: harness ${key} has no harness RFC: ${cause}. Write the harness RFC from ${TEMPLATE_PATH} and name it in rfc.`,
    );
  } else if (!checkedRfcs.has(rfc)) {
    checkedRfcs.add(rfc);
    checkHarnessRfc(root, rfc, errors);
  }
  const cells = new Map<string, Cell>();
  if (!isObject(h.artifacts)) {
    errors.push(
      `REQ-HEN-005 ${file}: harness ${key}, field artifacts: missing or not an object. Add one cell for each artifact type of RFC-0017 Design, "Artifact types".`,
    );
  } else {
    const artifacts = h.artifacts;
    for (const type of ARTIFACT_TYPES) {
      if (!(type in artifacts)) {
        errors.push(
          `REQ-HEN-005 ${file}: harness ${key}, artifact type ${type}: missing from artifacts. Fill the cell or declare its gap and compensatingControl.`,
        );
        continue;
      }
      const cell = checkCell(file, key, type, artifacts[type], known, errors);
      if (cell !== undefined) cells.set(type, cell);
    }
    for (const type of Object.keys(artifacts).filter((t) => !ARTIFACT_TYPES.includes(t))) {
      errors.push(
        `REQ-HEN-005 ${file}: harness ${key}, artifact type ${type}: not one of the nine artifact types of RFC-0017 Design, "Artifact types". Remove it or move its facts to the matching cell.`,
      );
    }
  }
  const launch = checkLaunch(file, key, h.evaluationLaunch, model, errors);
  let qualification: Qualification | undefined;
  if ('qualification' in h || fs.existsSync(absPath(root, 'rfcs/0017-harness-engineering.md'))) {
    const requirements = new Map<string, string>();
    if (isFilled(rfc) && checkedRfcs.has(rfc)) {
      const lines = unfencedLines(fs.readFileSync(absPath(root, rfc), 'utf8'));
      for (const row of requirementRows(sectionLines(lines, /^##\s+Requirements\s*$/, 2) ?? [])) {
        if (/^REQ-[A-Z]+-\d+$/.test(row.id) && !row.text.startsWith('Superseded by')) requirements.set(row.id, row.text);
      }
    }
    qualification = checkQualification(root, key, h, ARTIFACT_TYPES, requirements, errors);
  }
  if (errors.length > before || launch === undefined) return undefined;
  return { key, name: h.name as string, cells, launch, qualification };
}

/** REQ-HEN-001, 003 to 006, 011: every harness file; returns the harnesses in models.json order when all are valid. */
function checkHarnesses(root: string, errors: string[]): Harness[] | undefined {
  const models = readModels(root, errors);
  if (models === undefined) return undefined;
  const before = errors.length;
  for (const file of harnessFileNames(root)) {
    const key = file.slice(0, -'.json'.length);
    if (!models.has(key)) {
      errors.push(
        `REQ-HEN-004 REQ-HEN-011 ${HARNESS_DIR}/${file}: harness ${key} is not in ${MODELS_PATH}. Remove the harness file and its matrix column, or add ${key} to ${MODELS_PATH}.`,
      );
    }
  }
  const known = loadKnownProbes(root);
  const checkedRfcs = new Set<string>();
  const harnesses: Harness[] = [];
  for (const [key, model] of models) {
    if (pending(root, key)) continue;
    const file = `${HARNESS_DIR}/${key}.json`;
    if (!fs.existsSync(absPath(root, file))) {
      errors.push(
        `REQ-HEN-004 REQ-HEN-011 ${file}: harness ${key} of ${MODELS_PATH} has no harness file. Add ${file} as RFC-0017 Design, "Harness file", describes.`,
      );
      continue;
    }
    const harness = checkHarnessFile(root, key, model, known, checkedRfcs, errors);
    if (harness !== undefined) harnesses.push(harness);
  }
  return errors.length > before ? undefined : harnesses;
}

/** Escapes Markdown syntax in harness-file prose so the matrix shows it as written (REQ-HEN-007). */
const prose = (text: string): string => text.replace(/[\\`*_<[\]~]/g, '\\$&');

function renderCell(c: Cell): string {
  const parts =
    c.gap === undefined
      ? [`\`${c.enforcement}\`: ${prose(c.delivery ?? '')}`, `verified ${c.verifiedVersion}`, `probe ${c.probe}`]
      : [
          `\`${c.enforcement}\`: ${c.delivery === undefined ? '' : `${prose(c.delivery)}; `}gap ${prose(c.gap)}`,
          `control ${prose(c.compensatingControl ?? '')}`,
          ...(c.verifiedVersion === undefined ? [] : [`verified ${c.verifiedVersion}`]),
          ...(c.probe === undefined ? [] : [`probe ${c.probe}`]),
        ];
  return escapeCell(parts.join('; '));
}

function renderEnvironment(l: Launch): string {
  const set = l.set.length === 0 ? 'none' : l.set.map(([k, v]) => `\`${k}=${v}\``).join(', ');
  const unset = l.unset.length === 0 ? 'none' : l.unset.map((v) => `\`${v}\``).join(', ');
  const gap = l.isolationGap === undefined ? '' : `; isolation gap: ${prose(l.isolationGap)}`;
  return `set: ${set}; unset: ${unset}; LaunchAgent: ${prose(l.launchAgent)}${gap}`;
}

const row = (cells: readonly string[]): string => `| ${cells.join(' | ')} |`;

function renderQualification(name: string, q: Qualification): string[] {
  const textRow = (cells: string[]) => row(cells.map((cell) => escapeCell(prose(cell))));
  const lines = [
    '',
    `## Operational qualification: ${name}`,
    '',
    row(['Surface', 'Build', 'Status', 'Owner', 'Evidence', 'Independent review']),
    row(['---', '---', '---', '---', '---', '---']),
  ];
  for (const [surface, s] of q.surfaces) lines.push(textRow([surface, s.build, s.status, s.owner, s.evidence, s.review ?? 'pending']));
  lines.push(
    '',
    row(['Artifact type', 'Source', 'Artifact', 'Requirement', 'Test', 'Failure action', 'Gap target', 'Retest']),
    row(['---', '---', '---', '---', '---', '---', '---', '---']),
  );
  for (const [type, c] of q.obligations) lines.push(textRow([type, c.source, c.artifact, c.requirement, c.test, c.failure, c.target ?? '—', c.retest ?? '—']));
  const surfaces = [...q.surfaces.values()];
  lines.push('', textRow(['Verified stages', ...q.surfaces.keys()]), row(['---', ...surfaces.map(() => '---')]));
  for (const type of ARTIFACT_TYPES) lines.push(textRow([type, ...surfaces.map((surface) => surface.results[type].join(', ') || 'none')]));
  return lines;
}

/** REQ-HEN-007: the matrix text for valid harnesses, in models.json order. */
function renderMatrix(harnesses: readonly Harness[], waiting: readonly string[]): string {
  const lines = [
    generatedComment(`${HARNESS_DIR}/`, 'REQ-HEN-007'),
    '',
    '# Harness matrix',
    '',
    wrapText(`The tables below come from \`${HARNESS_DIR}/<harness>.json\`, one file per enrolled harness, as RFC-0017 specifies.`),
    '',
    ...(waiting.length ? [wrapText('Pending migration under #201: ' + waiting.map((k) => '`' + k + '`').join(', ') + '.'), ''] : []),
    '## Artifact delivery',
    '',
    row(['Artifact type', ...harnesses.map((h) => escapeCell(h.name))]),
    row(['---', ...harnesses.map(() => '---')]),
    ...ARTIFACT_TYPES.map((type) => row([`\`${type}\``, ...harnesses.map((h) => renderCell(h.cells.get(type) as Cell))])),
  ];
  for (const h of harnesses) {
    if (h.qualification) lines.push(...renderQualification(h.name, h.qualification));
    const l = h.launch;
    const values: [string, string][] = [
      ['When', prose(l.when.join('; '))],
      ['Where', prose(l.where)],
      ['Command and flags', `\`${[l.command, ...l.args].join(' ')}\``],
      ['Environment', renderEnvironment(l)],
      ['Sign-in', prose(l.signIn)],
      ['Model', `\`${l.model}\``],
      ['Allow list', prose(l.allowList)],
      ['Timeouts', prose(l.timeouts)],
      ['Output format', prose(l.outputFormat)],
      ['Working directory', prose(l.workingDirectory)],
    ];
    lines.push('', `## Evaluation launch: ${h.name}`, '', row(['Row', 'Value']), row(['---', '---']), ...values.map(([k, v]) => row([k, escapeCell(v)])));
  }
  return `${lines.join('\n').trimEnd()}\n`;
}

/**
 * Checks the harness files and harness RFCs (REQ-HEN-001, 003 to 006, 011) when
 * tools/harness-eval/models.json exists, pushing failures to `errors`, and returns
 * the matrix text (REQ-HEN-007) when every harness file is valid.
 */
export function buildHarnessMatrix(root: string, errors: string[]): string | undefined {
  const harnesses = checkHarnesses(root, errors);
  if (!harnesses || harnesses.length === 0) return undefined;
  const waiting = [...(readModels(root, [])?.keys() ?? [])].filter((key) => pending(root, key));
  return renderMatrix(harnesses, waiting);
}

/** REQ-HEN-011 (check mode): the committed matrix's Artifact delivery columns are the harness names in models.json order. */
export function checkHarnessMatrixColumns(root: string, errors: string[]): void {
  const matrixFull = absPath(root, HARNESS_MATRIX_PATH);
  const models = readModels(root, []);
  if (models === undefined) return;
  const expected: { key: string; name: string }[] = [];
  for (const key of models.keys()) {
    const parsed = readJson(absPath(root, `${HARNESS_DIR}/${key}.json`));
    if (!parsed.ok || !isObject(parsed.value) || !isFilled(parsed.value.name)) continue;
    expected.push({ key, name: escapeCell(parsed.value.name) });
    const { artifacts, qualification } = parsed.value;
    if (isObject(qualification) && isObject(artifacts)) {
      for (const type of ARTIFACT_TYPES) {
        const cell = artifacts[type];
        if (isObject(cell) && !repositoryFile(root, cell.artifact)) {
          errors.push(`REQ-HEN-012 ${key} [${Object.keys(qualification).join(', ')}].${type}.artifact: restore the deployed file or run npm run agents:sync.`);
        }
      }
    }
  }
  if (!fs.existsSync(matrixFull)) return;
  const lines = unfencedLines(fs.readFileSync(matrixFull, 'utf8'));
  const header = (sectionLines(lines, /^##\s+Artifact delivery\s*$/, 2) ?? []).find((l) => l.trim().startsWith('|'));
  const action = 'Run npm run agents:sync to regenerate it.';
  if (header === undefined) {
    errors.push(`REQ-HEN-011 ${HARNESS_MATRIX_PATH}: the ## Artifact delivery table is missing, so no harness has a column. ${action}`);
    return;
  }
  const columns = splitRow(header).slice(1);
  for (const h of expected) {
    if (!columns.includes(h.name))
      errors.push(`REQ-HEN-011 ${HARNESS_MATRIX_PATH}: harness ${h.key} (${h.name}) has no column in the Artifact delivery table. ${action}`);
  }
  const names = new Set(expected.map((h) => h.name));
  for (const column of columns) {
    if (!names.has(column)) errors.push(`REQ-HEN-011 ${HARNESS_MATRIX_PATH}: column "${column}" belongs to no harness of ${MODELS_PATH}. ${action}`);
  }
  const present = columns.filter((c) => names.has(c));
  const order = expected.map((h) => h.name).filter((n) => present.includes(n));
  if (present.length === order.length && present.some((c, i) => c !== order[i])) {
    errors.push(`REQ-HEN-011 ${HARNESS_MATRIX_PATH}: the harness columns are out of ${MODELS_PATH} order. ${action}`);
  }
}
