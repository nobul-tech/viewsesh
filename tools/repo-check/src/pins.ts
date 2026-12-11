// Pins check: REQ-BLD-093 (RFC-0008, "Toolchain pins"). The values a
// workflow pins (a tool's version or SHA-256 in an `env` key, zizmor-action's
// `version` input, the floor job's NODE_FLOOR_VERSION) equal the ones in
// .github/tool-pins.json, and every version and SHA-256 there appears in the
// tool-evaluation record its entry names.
//
// Where each finding lives: a missing record, and a value a record lacks, at
// the record's path; a malformed, missing or extra entry of the pins file at
// .github/tool-pins.json; a workflow value, and a YAML error or warning, at
// the workflow's path. A malformed pins entry is reported once and left out
// of every comparison (a tool with any malformed part, and the whole `node`
// object when a release is malformed, so a workflow is compared only with
// complete pins). Workflows are parsed with `yaml` 2.9.1 at its defaults
// (unique keys, pretty errors, strict), and their values are compared as
// written: the Scalar's `source`, so `1.10` stays `1.10`.

import fs from 'node:fs';
import { isMap, isScalar, isSeq, parseDocument } from 'yaml';
import type { YAMLMap } from 'yaml';
import { abs, isObject } from './repo.ts';
import type { CheckResult, Finding } from './types.ts';

const REQ = 'REQ-BLD-093';
const PINS = '.github/tool-pins.json';
const WORKFLOWS = '.github/workflows';
const GITHUB = 'https://github.com/';
const ZIZMOR_ACTION = 'zizmorcore/zizmor-action@';

/** A pinned SHA-256: 64 lowercase hex characters. */
const SHA256 = /^[0-9a-f]{64}$/;

/** A SQLite release as `node:sqlite` reports it: `M.m.p`. */
const SQLITE = /^\d+\.\d+\.\d+$/;

/** The ending of each official Node archive name, `node-v<release>-<ending>`, by platform key. */
const NODE_ARCHIVES: ReadonlyMap<string, string> = new Map([
  ['darwin-arm64', 'darwin-arm64.tar.xz'],
  ['linux-arm64', 'linux-arm64.tar.xz'],
  ['linux-x64', 'linux-x64.tar.xz'],
  ['win32-arm64', 'win-arm64.zip'],
  ['win32-x64', 'win-x64.zip'],
]);

type Json = Record<string, unknown>;

interface ToolPlatform {
  url: string;
  sha256: string;
}

interface ToolPin {
  version: string;
  record: string;
  platforms: Map<string, ToolPlatform>;
}

interface NodeArchive {
  file: string;
  sha256: string;
}

interface NodeRelease {
  record: string;
  sqlite: string;
  archives: Map<string, NodeArchive>;
}

interface NodePins {
  floor: string;
  releases: Map<string, NodeRelease>;
}

interface ActionPin {
  record: string;
  version: string;
}

/** The well-formed entries of the pins file. */
interface Pins {
  tools: Map<string, ToolPin>;
  /** Undefined when any part of `node` is malformed. */
  node: NodePins | undefined;
  actions: Map<string, ActionPin>;
}

/** The state of one run of the check. */
interface Run {
  root: string;
  findings: Finding[];
  checked: string[];
  /** Record texts by path, read once; undefined for a missing record. */
  records: Map<string, string | undefined>;
}

/** What a workflow `env` key must hold: the values it may take, and how a finding names them. */
interface Expected {
  values: string[];
  want: string;
}

function report(run: Run, path: string, message: string): void {
  run.findings.push({ req: REQ, path, message });
}

/** The text of the repository file `rel`, or undefined when it does not exist. */
function readText(root: string, rel: string): string | undefined {
  try {
    return fs.readFileSync(abs(root, rel), 'utf8');
  } catch (err) {
    if ((err as { code?: unknown }).code === 'ENOENT') return undefined;
    throw err;
  }
}

/** The text of the record `rel`, read once and listed in `checked`; a missing record is a finding naming `owner`. */
function readRecord(run: Run, rel: string, owner: string): string | undefined {
  if (!run.records.has(rel)) {
    run.checked.push(rel);
    run.records.set(rel, readText(run.root, rel));
  }
  const text = run.records.get(rel);
  if (text === undefined) report(run, rel, `${rel}: the record of ${owner} is missing`);
  return text;
}

// Readers of the pins file. Each reports a malformed value at the pins file,
// naming its JSON path, and returns undefined, so the rules below see only
// well-formed entries.

function objectAt(run: Run, value: unknown, label: string): Json | undefined {
  if (isObject(value)) return value;
  report(run, PINS, `${PINS}: ${label} is not a JSON object`);
  return undefined;
}

function stringAt(run: Run, parent: Json, key: string, label: string): string | undefined {
  const value = parent[key];
  if (typeof value === 'string') return value;
  report(run, PINS, `${PINS}: ${label}.${key} is not a string`);
  return undefined;
}

/** The entries of the object at `label` that `read` accepts; `complete` is false when the object or any entry is malformed. */
function readEntries<T>(
  run: Run,
  value: unknown,
  label: string,
  read: (entry: Json, label: string) => T | undefined,
): { map: Map<string, T>; complete: boolean } {
  const map = new Map<string, T>();
  const listed = objectAt(run, value, label);
  if (listed === undefined) return { map, complete: false };
  let complete = true;
  for (const [key, entry] of Object.entries(listed)) {
    const where = `${label}.${key}`;
    const object = objectAt(run, entry, where);
    const item = object === undefined ? undefined : read(object, where);
    if (item === undefined) complete = false;
    else map.set(key, item);
  }
  return { map, complete };
}

function readToolPin(run: Run, entry: Json, label: string): ToolPin | undefined {
  const version = stringAt(run, entry, 'version', label);
  const record = stringAt(run, entry, 'record', label);
  const platforms = readEntries(run, entry.platforms, `${label}.platforms`, (p, at) => {
    const url = stringAt(run, p, 'url', at);
    const sha256 = stringAt(run, p, 'sha256', at);
    return url !== undefined && sha256 !== undefined ? { url, sha256 } : undefined;
  });
  return version !== undefined && record !== undefined && platforms.complete ? { version, record, platforms: platforms.map } : undefined;
}

// A release keeps its well-formed archives: each archive is checked on its
// own, so a malformed one, once reported, leaves the others to check.
function readNodeRelease(run: Run, entry: Json, label: string): NodeRelease | undefined {
  const record = stringAt(run, entry, 'record', label);
  const sqlite = stringAt(run, entry, 'sqlite', label);
  const archives = readEntries(run, entry.archives, `${label}.archives`, (a, at) => {
    const file = stringAt(run, a, 'file', at);
    const sha256 = stringAt(run, a, 'sha256', at);
    return file !== undefined && sha256 !== undefined ? { file, sha256 } : undefined;
  });
  return record !== undefined && sqlite !== undefined ? { record, sqlite, archives: archives.map } : undefined;
}

function readNode(run: Run, value: unknown): NodePins | undefined {
  const node = objectAt(run, value, 'node');
  if (node === undefined) return undefined;
  const floor = stringAt(run, node, 'floor', 'node');
  const releases = readEntries(run, node.releases, 'node.releases', (r, at) => readNodeRelease(run, r, at));
  return floor !== undefined && releases.complete ? { floor, releases: releases.map } : undefined;
}

function readActionPin(run: Run, entry: Json, label: string): ActionPin | undefined {
  const record = stringAt(run, entry, 'record', label);
  const version = stringAt(run, entry, 'version', label);
  return record !== undefined && version !== undefined ? { record, version } : undefined;
}

/** The pins file, or undefined (after a finding) when it is missing, not JSON or not a JSON object. */
function readPins(run: Run): Pins | undefined {
  const text = readText(run.root, PINS);
  if (text === undefined) {
    report(run, PINS, `${PINS} is missing; it holds the pinned tool versions and SHA-256s`);
    return undefined;
  }
  let value: unknown;
  try {
    value = JSON.parse(text);
  } catch (err) {
    report(run, PINS, `${PINS} is not JSON: ${(err as Error).message}`);
    return undefined;
  }
  if (!isObject(value)) {
    report(run, PINS, `${PINS} is not a JSON object`);
    return undefined;
  }
  return {
    tools: readEntries(run, value.tools, 'tools', (t, at) => readToolPin(run, t, at)).map,
    node: readNode(run, value.node),
    actions: readEntries(run, value.actions, 'actions', (a, at) => readActionPin(run, a, at)).map,
  };
}

// Pins against records: each version and SHA-256 appears in its record, and
// each entry has the pinned form.

function checkTools(run: Run, tools: Map<string, ToolPin>): void {
  for (const [name, pin] of tools) {
    const text = readRecord(run, pin.record, `tool ${name}`);
    if (pin.version.trim() === '') {
      report(run, PINS, `${PINS}: tool ${name} version is empty`);
    } else if (text !== undefined && !text.includes(pin.version)) {
      report(run, pin.record, `${pin.record}: tool ${name} version ${pin.version} is not in its record`);
    }
    for (const [platform, p] of pin.platforms) {
      const at = `${PINS}: tool ${name} ${platform}`;
      if (!p.url.startsWith(GITHUB)) report(run, PINS, `${at}: url ${p.url} is not under ${GITHUB}`);
      if (!p.url.includes(pin.version)) report(run, PINS, `${at}: url ${p.url} does not hold version ${pin.version}`);
      if (!SHA256.test(p.sha256)) report(run, PINS, `${at}: sha256 ${p.sha256} is not 64 lowercase hex characters`);
      if (text !== undefined && !text.includes(p.sha256)) {
        report(run, pin.record, `${pin.record}: tool ${name} ${platform} SHA-256 ${p.sha256} is not in its record`);
      }
    }
  }
}

function checkNode(run: Run, node: NodePins, nodeVersion: string | undefined): void {
  // The release set needs .node-version; REQ-BLD-008 reports it when it is missing.
  if (nodeVersion !== undefined) {
    for (const wanted of [nodeVersion, node.floor]) {
      if (!node.releases.has(wanted)) report(run, PINS, `${PINS}: node.releases has no release ${wanted}, which .node-version or node.floor names`);
    }
    for (const release of node.releases.keys()) {
      if (release !== nodeVersion && release !== node.floor) {
        report(run, PINS, `${PINS}: node.releases holds ${release}, neither .node-version (${nodeVersion}) nor node.floor (${node.floor})`);
      }
    }
  }
  for (const [release, r] of node.releases) {
    if (!SQLITE.test(r.sqlite)) report(run, PINS, `${PINS}: node.releases.${release}.sqlite ${r.sqlite} is not M.m.p`);
    const text = readRecord(run, r.record, `Node ${release}`);
    for (const [platform, a] of r.archives) {
      const ending = NODE_ARCHIVES.get(platform);
      if (ending === undefined) {
        report(run, PINS, `${PINS}: Node ${release} archive platform ${platform} is not one of ${[...NODE_ARCHIVES.keys()].join(', ')}`);
      } else if (a.file !== `node-v${release}-${ending}`) {
        report(run, PINS, `${PINS}: Node ${release} ${platform} archive file ${a.file} is not node-v${release}-${ending}`);
      }
      if (!SHA256.test(a.sha256)) {
        report(run, PINS, `${PINS}: Node ${release} ${platform} archive sha256 ${a.sha256} is not 64 lowercase hex characters`);
      }
      if (text !== undefined && !text.includes(a.sha256)) {
        report(run, r.record, `${r.record}: Node ${release} ${platform} archive SHA-256 ${a.sha256} is not in its record`);
      }
    }
  }
}

function checkActions(run: Run, actions: Map<string, ActionPin>): void {
  for (const [name, action] of actions) {
    const text = readRecord(run, action.record, `Action ${name}`);
    if (action.version.trim() === '') {
      report(run, PINS, `${PINS}: Action ${name} version is empty`);
    } else if (text !== undefined && !text.includes(action.version)) {
      report(run, action.record, `${action.record}: Action ${name} version ${action.version} is not in its record`);
    }
  }
}

// Workflows against pins.

/** The workflow files, `.yml` and `.yaml`, sorted; none when the directory does not exist. */
function workflowFiles(root: string): string[] {
  let names: string[];
  try {
    names = fs.readdirSync(abs(root, WORKFLOWS));
  } catch (err) {
    if ((err as { code?: unknown }).code === 'ENOENT') return [];
    throw err;
  }
  return names
    .filter((name) => /\.ya?ml$/.test(name))
    .sort()
    .map((name) => `${WORKFLOWS}/${name}`);
}

/** The `env` keys a workflow may set to a pinned value, with the values each may take. */
function expectedEnv(pins: Pins): Map<string, Expected> {
  const expected = new Map<string, Expected>();
  for (const [name, pin] of pins.tools) {
    const key = name.toUpperCase().replaceAll('-', '_');
    expected.set(`${key}_VERSION`, { values: [pin.version], want: `${pin.version}, the version ${PINS} pins for ${name}` });
    const shas = [...pin.platforms.values()].map((p) => p.sha256);
    expected.set(`${key}_SHA256`, { values: shas, want: `a SHA-256 ${PINS} pins for ${name}` });
  }
  if (pins.node !== undefined) {
    expected.set('NODE_FLOOR_VERSION', { values: [pins.node.floor], want: `${pins.node.floor}, node.floor in ${PINS}` });
  }
  return expected;
}

/** A scalar as written in the file (its `source`); undefined for any other node. */
function written(node: unknown): string | undefined {
  return isScalar(node) ? (node.source ?? String(node.value)) : undefined;
}

/** The map under `key` of the map `node`; undefined when either is not a map. */
function mapAt(node: unknown, key: string): YAMLMap | undefined {
  if (!isMap(node)) return undefined;
  const value = node.get(key, true);
  return isMap(value) ? value : undefined;
}

function checkEnv(run: Run, rel: string, env: YAMLMap | undefined, expected: Map<string, Expected>): void {
  for (const item of env?.items ?? []) {
    const key = isScalar(item.key) ? String(item.key.value) : '';
    const want = expected.get(key);
    if (want === undefined) continue;
    const value = written(item.value);
    if (value === undefined || !want.values.includes(value)) {
      report(run, rel, `${rel}: ${key} is ${value ?? 'not a scalar'}, not ${want.want}`);
    }
  }
}

function checkZizmor(run: Run, rel: string, step: unknown, pins: Pins): void {
  if (!isMap(step)) return;
  const uses = step.get('uses');
  if (typeof uses !== 'string' || !uses.startsWith(ZIZMOR_ACTION)) return;
  const pin = pins.actions.get('zizmor');
  if (pin === undefined) {
    report(run, rel, `${rel}: a zizmor-action step has no actions.zizmor version in ${PINS} to match its with.version`);
    return;
  }
  const version = written(mapAt(step, 'with')?.get('version', true));
  if (version === undefined) {
    report(run, rel, `${rel}: a zizmor-action step has no with.version input; ${PINS} pins ${pin.version}`);
  } else if (version !== pin.version) {
    report(run, rel, `${rel}: zizmor-action's with.version is ${version}, not ${pin.version}, actions.zizmor.version in ${PINS}`);
  }
}

function checkWorkflow(run: Run, rel: string, pins: Pins, expected: Map<string, Expected>): void {
  run.checked.push(rel);
  const doc = parseDocument(readText(run.root, rel) ?? '');
  for (const e of doc.errors) report(run, rel, `${rel}: YAML error ${e.code}: ${e.message.split('\n')[0]}`);
  for (const w of doc.warnings) report(run, rel, `${rel}: YAML warning ${w.code}: ${w.message.split('\n')[0]}`);
  const top = doc.contents;
  checkEnv(run, rel, mapAt(top, 'env'), expected);
  for (const job of mapAt(top, 'jobs')?.items ?? []) {
    checkEnv(run, rel, mapAt(job.value, 'env'), expected);
    const steps = isMap(job.value) ? job.value.get('steps', true) : undefined;
    for (const step of isSeq(steps) ? steps.items : []) {
      checkEnv(run, rel, mapAt(step, 'env'), expected);
      checkZizmor(run, rel, step, pins);
    }
  }
}

/** Checks the workflows and records of the repository at `root` against `.github/tool-pins.json`. */
export function checkPins(root: string): CheckResult {
  const run: Run = { root, findings: [], checked: [PINS], records: new Map() };
  const pins = readPins(run);
  if (pins === undefined) return { findings: run.findings, checked: run.checked };
  checkTools(run, pins.tools);
  if (pins.node !== undefined) checkNode(run, pins.node, readText(root, '.node-version')?.trim());
  checkActions(run, pins.actions);
  const expected = expectedEnv(pins);
  for (const rel of workflowFiles(root)) checkWorkflow(run, rel, pins, expected);
  return { findings: run.findings, checked: run.checked };
}
