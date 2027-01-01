// Single-source toolchain pins and approvedPackages check (RFC-0008 REQ-BLD-132, REQ-BLD-276, D717a-013, D40ff-008, D65ce-018,
// D2f16-014).

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { isMap, isScalar, isSeq, parseDocument } from 'yaml';
import { abs, discoverWorkspaces, isObject, readManifest } from './repo.ts';
import type { CheckResult, Finding } from './types.ts';

export type CliIo = { stdout?: (text: string) => void; stderr?: (text: string) => void };
export type ActionStepRef = { file: string; ownerRepo: string; sha: string; withVersion?: string };
type Json = Record<string, unknown>;

const REQ = 'REQ-BLD-132';
const PINS = '.github/tool-pins.json';
const REPO_ROOT = path.resolve(import.meta.dirname, '..', '..', '..');
const PLATFORMS = ['darwin-arm64', 'linux-arm64', 'linux-x64', 'win32-arm64', 'win32-x64'] as const;
const NODE_END: Readonly<Record<string, string>> = {
  'darwin-arm64': 'darwin-arm64.tar.xz',
  'linux-arm64': 'linux-arm64.tar.xz',
  'linux-x64': 'linux-x64.tar.xz',
  'win32-arm64': 'win-arm64.zip',
  'win32-x64': 'win-x64.zip',
};
const [SHA40, SHA64, VER] = [/^[0-9a-f]{40}$/, /^[0-9a-f]{64}$/, /^\d+\.\d+\.\d+$/];
const SAFE_EVAL_REC = /^docs\/engineering\/tool-evaluations\/[A-Za-z0-9._-]+\.md$/;
const [EXACT_SEMVER, DECISION_ID] = [/^\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?(?:\+[0-9A-Za-z.-]+)?$/, /^D[0-9a-f]{4}-\d{3}$/];
const SCOPED_FIELDS: readonly string[] = ['record', 'versions', 'reason'];
const LOCK = 'package-lock.json';
/** The result of `checkToolPins`: its findings and, for REQ-BLD-276's stale versions, warnings that add no failure. */
export type ToolPinsResult = CheckResult & { warnings: string[] };
const USAGE = 'Usage: node tools/repo-check/src/tool-pins.ts [--root <dir>] [--help]\n';

const str = (o: Json | undefined, k: string): string | undefined =>
  o && Object.hasOwn(o, k) && typeof o[k] === 'string' && (o[k] as string).trim() ? (o[k] as string).trim() : undefined;
const obj = (o: Json | undefined, k: string): Json | undefined => (o && Object.hasOwn(o, k) && isObject(o[k]) ? (o[k] as Json) : undefined);
const readText = (root: string, rel: string): string | undefined => (fs.existsSync(abs(root, rel)) ? fs.readFileSync(abs(root, rel), 'utf8') : undefined);

/** SemVer order of two exact versions: numeric parts, then a pre-release below its release, identifiers as SemVer compares them. */
function compareExact(a: string, b: string): number {
  const parse = (v: string): { nums: number[]; pre: string[] } => {
    const [core, ...rest] = v.split('+')[0].split('-');
    return { nums: core.split('.').map(Number), pre: rest.length > 0 ? rest.join('-').split('.') : [] };
  };
  const [x, y] = [parse(a), parse(b)];
  for (let i = 0; i < 3; i += 1) if (x.nums[i] !== y.nums[i]) return x.nums[i] - y.nums[i];
  if (x.pre.length === 0 || y.pre.length === 0) return (x.pre.length === 0 ? 1 : 0) - (y.pre.length === 0 ? 1 : 0);
  for (let i = 0; i < Math.min(x.pre.length, y.pre.length); i += 1) {
    const [p, q] = [x.pre[i], y.pre[i]];
    if (p === q) continue;
    const [np, nq] = [/^\d+$/.test(p), /^\d+$/.test(q)];
    if (np && nq) return Number(p) - Number(q);
    if (np !== nq) return np ? -1 : 1;
    return p < q ? -1 : 1;
  }
  return x.pre.length - y.pre.length;
}

/** The exact versions `package-lock.json` holds of each package, over every lockfile path; empty when the file is absent or unreadable. */
function lockedVersions(root: string): Map<string, string[]> {
  const held = new Map<string, string[]>();
  let doc: unknown;
  try {
    doc = JSON.parse(readText(root, LOCK) ?? '{}');
  } catch {
    return held;
  }
  const packages = isObject(doc) && isObject(doc.packages) ? doc.packages : {};
  for (const [key, entry] of Object.entries(packages)) {
    const at = key.lastIndexOf('node_modules/');
    const version = isObject(entry) && typeof entry.version === 'string' ? entry.version : undefined;
    if (at === -1 || version === undefined || !EXACT_SEMVER.test(version)) continue;
    const name = key.slice(at + 'node_modules/'.length);
    held.set(name, [...(held.get(name) ?? []), version]);
  }
  return held;
}

/** Returns true only for safe relative paths directly under docs/engineering/tool-evaluations/*.md (excluding README.md). */
export function isSafeEvalRecordPath(rel: string | undefined): rel is string {
  return rel !== undefined && SAFE_EVAL_REC.test(rel) && !rel.endsWith('/README.md') && !rel.includes('..');
}

/** Structurally parses a GitHub Actions workflow or composite action YAML into ActionStepRefs and parse diagnostics. */
export function parseWorkflowActionUses(file: string, yamlText: string): { refs: ActionStepRef[]; errors: string[] } {
  const refs: ActionStepRef[] = [];
  const errors: string[] = [];
  const doc = parseDocument(yamlText);
  for (const e of doc.errors) errors.push(`YAML error ${e.code}: ${e.message.split('\n')[0]}`);
  for (const w of doc.warnings) errors.push(`YAML warning ${w.code}: ${w.message.split('\n')[0]}`);
  if (!isMap(doc.contents)) return { refs, errors };
  const scan = (steps: unknown): void => {
    if (!isSeq(steps)) return;
    for (const item of steps.items) {
      if (!isMap(item)) continue;
      const uses = item.get('uses');
      if (typeof uses !== 'string' || uses.startsWith('./') || !uses.includes('@')) continue;
      const at = uses.lastIndexOf('@');
      const segs = uses.slice(0, at).split('/');
      if (segs.length < 2) continue;
      const w = item.get('with', true);
      const vn = isMap(w) ? w.get('version', true) : undefined;
      const withVersion = isScalar(vn) ? (vn.source ?? String(vn.value)).trim() : undefined;
      refs.push({ file, ownerRepo: `${segs[0]}/${segs[1]}`, sha: uses.slice(at + 1), withVersion });
    }
  };
  const jobs = doc.contents.get('jobs', true);
  if (isMap(jobs)) for (const j of jobs.items) if (isMap(j.value)) scan(j.value.get('steps', true));
  const runs = doc.contents.get('runs', true);
  if (isMap(runs)) scan(runs.get('steps', true));
  return { refs, errors };
}

function collectYamlFiles(root: string): string[] {
  const out: string[] = [];
  const wfDir = abs(root, '.github/workflows');
  if (fs.existsSync(wfDir)) for (const f of fs.readdirSync(wfDir).sort()) if (/\.ya?ml$/.test(f)) out.push(`.github/workflows/${f}`);
  const actDir = abs(root, '.github/actions');
  if (fs.existsSync(actDir)) {
    for (const d of fs.readdirSync(actDir, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name))) {
      if (!d.isDirectory()) continue;
      for (const n of ['action.yml', 'action.yaml']) {
        const rel = `.github/actions/${d.name}/${n}`;
        if (fs.existsSync(abs(root, rel))) out.push(rel);
      }
    }
  }
  return out;
}

/** Validates .github/tool-pins.json against version files, workflows, 5-platform tools, and approvedPackages (REQ-BLD-132, REQ-BLD-276). */
export function checkToolPins(root: string): ToolPinsResult {
  const findings: Finding[] = [];
  const warnings: string[] = [];
  const checked: string[] = [PINS, '.node-version', '.python-version', 'package.json'];
  const fail = (p: string, key: string, detail: string): void => {
    findings.push({ req: REQ, path: p, message: `${key} (${p}): ${detail}. Reconcile ${PINS} and ${p}.` });
  };
  const checkRec = (key: string, rel: string | undefined): void => {
    if (!rel) fail(PINS, key, 'missing record path');
    else if (!isSafeEvalRecordPath(rel)) fail(PINS, key, `record path ${rel} must be under docs/engineering/tool-evaluations/*.md`);
    else if (!fs.existsSync(abs(root, rel))) fail(rel, key, `tool-evaluation record ${rel} does not exist`);
  };

  const raw = readText(root, PINS);
  if (raw === undefined) return { findings: [{ req: REQ, path: PINS, message: `${PINS} is missing; reconcile ${PINS}.` }], checked, warnings };
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch (e) {
    return { findings: [{ req: REQ, path: PINS, message: `${PINS} is invalid JSON: ${(e as Error).message}` }], checked, warnings };
  }
  if (!isObject(parsed)) return { findings: [{ req: REQ, path: PINS, message: `${PINS} must be a JSON object` }], checked, warnings };

  const nodeObj = obj(parsed, 'node');
  const [nodeCur, nodeFloor] = [str(nodeObj, 'current'), str(nodeObj, 'floor')];
  const dotNode = readText(root, '.node-version')?.trim();
  if (!nodeCur || !VER.test(nodeCur)) fail(PINS, 'node.current', `invalid exact Node release ${String(nodeCur)}`);
  if (!dotNode) fail('.node-version', 'node.current', '.node-version is missing or empty');
  else if (nodeCur && nodeCur !== dotNode) fail('.node-version', 'node.current', `holds ${dotNode}, expected ${nodeCur}`);
  if (!nodeFloor || !VER.test(nodeFloor)) fail(PINS, 'node.floor', `invalid floor ${String(nodeFloor)}`);
  checkRec('node.record', str(nodeObj, 'record'));
  const rels = obj(nodeObj, 'releases');
  for (const rel of [nodeCur, nodeFloor].filter((v): v is string => v !== undefined && VER.test(v))) {
    const r = obj(rels, rel);
    if (!r) {
      fail(PINS, `node.releases.${rel}`, 'missing Node release entry');
      continue;
    }
    if (!VER.test(str(r, 'sqlite') ?? '')) fail(PINS, `node.releases.${rel}.sqlite`, 'invalid SQLite version');
    checkRec(`node.releases.${rel}.record`, str(r, 'record'));
    const arcs = obj(r, 'archives');
    for (const p of PLATFORMS) {
      const a = obj(arcs, p);
      const want = `node-v${rel}-${NODE_END[p]}`;
      if (!a) fail(PINS, `node.releases.${rel}.archives.${p}`, `missing platform ${p}`);
      else {
        if (str(a, 'file') !== want) fail(PINS, `node.releases.${rel}.archives.${p}.file`, `expected ${want}`);
        if (!SHA64.test(str(a, 'sha256') ?? '')) fail(PINS, `node.releases.${rel}.archives.${p}.sha256`, 'invalid 64-hex SHA-256');
      }
    }
  }

  const pyObj = obj(parsed, 'python');
  const [pyVer, dotPy] = [str(pyObj, 'version'), readText(root, '.python-version')?.trim()];
  if (!pyVer || !VER.test(pyVer)) fail(PINS, 'python.version', 'missing exact Python version');
  if (!dotPy) fail('.python-version', 'python.version', '.python-version is missing or empty');
  else if (pyVer && pyVer !== dotPy) fail('.python-version', 'python.version', `holds ${dotPy}, expected ${pyVer}`);
  checkRec('python.record', str(pyObj, 'record'));

  const npmObj = obj(parsed, 'npm');
  const npmVer = str(npmObj, 'version');
  const rootPkg = readManifest(root, 'package.json');
  const pm = typeof rootPkg !== 'string' && typeof rootPkg.packageManager === 'string' ? rootPkg.packageManager : undefined;
  const pmVer = pm?.startsWith('npm@') ? pm.slice(4).split('+')[0] : undefined;
  if (!npmVer || !VER.test(npmVer)) fail(PINS, 'npm.version', 'missing exact npm version');
  if (!pmVer) fail('package.json', 'npm.version', 'package.json is missing npm@<version> packageManager');
  else if (npmVer && npmVer !== pmVer) fail('package.json', 'npm.version', `packageManager is npm@${pmVer}, expected npm@${npmVer}`);
  checkRec('npm.record', str(npmObj, 'record'));

  const toolsObj = obj(parsed, 'tools');
  for (const name of new Set<string>(['actionlint', 'gh', 'gitleaks', ...(toolsObj ? Object.keys(toolsObj) : [])])) {
    const t = obj(toolsObj, name);
    if (!t) {
      fail(PINS, `tools.${name}`, `missing required tool ${name}`);
      continue;
    }
    const ver = str(t, 'version');
    if (!ver) fail(PINS, `tools.${name}.version`, 'missing version');
    if (!str(t, 'repo')) fail(PINS, `tools.${name}.repo`, 'missing repo');
    checkRec(`tools.${name}.record`, str(t, 'record'));
    const plats = obj(t, 'platforms');
    for (const p of PLATFORMS) {
      const pe = obj(plats, p);
      const k = `tools.${name}.platforms.${p}`;
      if (!pe) {
        fail(PINS, k, `missing platform ${p}`);
        continue;
      }
      const [bp, tpl, url, sha] = [str(pe, 'path'), str(pe, 'pathTemplate'), str(pe, 'url'), str(pe, 'sha256')];
      if (!bp) fail(PINS, `${k}.path`, 'missing binary path');
      if (!tpl) fail(PINS, `${k}.pathTemplate`, 'missing pathTemplate');
      else if (ver && bp && tpl.replaceAll('{version}', ver) !== bp)
        fail(PINS, `${k}.pathTemplate`, `expands to ${tpl.replaceAll('{version}', ver)}, not ${bp}`);
      if (!url?.startsWith('https://github.com/') || (ver && !url.includes(ver))) fail(PINS, `${k}.url`, `invalid URL ${String(url)}`);
      if (!SHA64.test(sha ?? '')) fail(PINS, `${k}.sha256`, 'invalid 64-hex SHA-256');
    }
  }

  const acts = obj(parsed, 'actions');
  const [ziz, cql] = [obj(acts, 'zizmor'), obj(acts, 'codeql')];
  const [zizSha, zizVer, cqlSha, cqlBundle] = [str(ziz, 'sha'), str(ziz, 'version'), str(cql, 'sha'), str(cql, 'bundleVersion')];
  if (!SHA40.test(zizSha ?? '')) fail(PINS, 'actions.zizmor.sha', 'missing 40-hex SHA');
  if (!zizVer) fail(PINS, 'actions.zizmor.version', 'missing zizmor version');
  checkRec('actions.zizmor.record', str(ziz, 'record'));
  if (!SHA40.test(cqlSha ?? '')) fail(PINS, 'actions.codeql.sha', 'missing 40-hex SHA');
  if (!cqlBundle) fail(PINS, 'actions.codeql.bundleVersion', 'missing bundleVersion');
  checkRec('actions.codeql.record', str(cql, 'record'));

  // REQ-BLD-276, which superseded REQ-BLD-191: a value is a record path or a version-scoped object holding exactly
  // record, versions and reason, each listed version present in package-lock.json or stale. The docs/decisions.md lookup
  // REQ-BLD-276 adds is open (#186, #292, #376).
  let locked: Map<string, string[]> | undefined;
  const checkLocked = (pkg: string, key: string, v: string): void => {
    locked ??= lockedVersions(root);
    const held = locked.get(pkg) ?? [];
    if (held.includes(v)) return;
    const major = v.split('.')[0];
    const higher = held.filter((h) => h.split('.')[0] === major && compareExact(h, v) > 0);
    // Stale (D2f16-014): absent while the lockfile holds a higher version of the package in the same major line.
    if (higher.length > 0)
      warnings.push(
        `${key}.versions (${PINS}): ${v} is stale: ${LOCK} no longer holds it and holds ${higher.join(', ')}. Remove ${v} in the next pull request that edits the entry (REQ-BLD-276).`,
      );
    else
      findings.push({
        req: 'REQ-BLD-276',
        path: PINS,
        message: `${key}.versions (${PINS}): ${v} is absent from ${LOCK} and is not stale (${LOCK} holds ${held.length > 0 ? held.join(', ') : 'no version'} of ${pkg}). Remove ${v} from the entry in ${PINS} or reconcile ${LOCK}, then rerun npm run check:pins.`,
      });
  };
  const checkApproval = (pkg: string, val: unknown): void => {
    const key = `approvedPackages.${pkg}`;
    if (!isObject(val)) {
      checkRec(key, typeof val === 'string' ? val : undefined);
      return;
    }
    checkRec(`${key}.record`, typeof val.record === 'string' ? val.record : undefined);
    const vers = val.versions;
    if (!Array.isArray(vers) || vers.length === 0) fail(PINS, `${key}.versions`, 'must be a non-empty list of exact SemVer versions');
    else
      for (const v of vers)
        if (typeof v !== 'string' || !EXACT_SEMVER.test(v)) fail(PINS, `${key}.versions`, `${JSON.stringify(v)} is not an exact SemVer version`);
        else checkLocked(pkg, key, v);
    if (typeof val.reason !== 'string' || !DECISION_ID.test(val.reason))
      fail(PINS, `${key}.reason`, 'must be the decision ID D<sid4>-<nnn> that approves the versions');
    for (const k of Object.keys(val))
      if (!SCOPED_FIELDS.includes(k)) fail(PINS, `${key}.${k}`, 'unexpected field; a version-scoped entry holds exactly record, versions and reason');
  };
  const approved = obj(parsed, 'approvedPackages');
  if (!approved || Object.keys(approved).length === 0) fail(PINS, 'approvedPackages', 'missing approvedPackages map');
  else for (const [pkg, val] of Object.entries(approved)) checkApproval(pkg, val);

  const wfFiles = collectYamlFiles(root);
  checked.push(...wfFiles);
  for (const wf of wfFiles) {
    const { refs, errors } = parseWorkflowActionUses(wf, readText(root, wf) ?? '');
    for (const e of errors) fail(wf, 'workflow.yaml', e);
    for (const ref of refs) {
      if (ref.ownerRepo === 'zizmorcore/zizmor-action') {
        if (zizSha && ref.sha !== zizSha) fail(ref.file, 'actions.zizmor.sha', `uses ${ref.sha}, expected ${zizSha}`);
        if (zizVer && ref.withVersion !== zizVer) fail(ref.file, 'actions.zizmor.version', `with.version is ${String(ref.withVersion)}, expected ${zizVer}`);
      }
      if (ref.ownerRepo === 'github/codeql-action' && cqlSha && ref.sha !== cqlSha) fail(ref.file, 'actions.codeql.sha', `uses ${ref.sha}, expected ${cqlSha}`);
      if (approved && !Object.hasOwn(approved, ref.ownerRepo))
        fail(ref.file, `approvedPackages.${ref.ownerRepo}`, `Action ${ref.ownerRepo} absent from approvedPackages`);
    }
  }

  const manifests = [
    ...(typeof rootPkg === 'string' ? [] : [{ path: 'package.json', manifest: rootPkg }]),
    ...discoverWorkspaces(root).flatMap((w) => (w.manifest ? [{ path: w.manifestPath, manifest: w.manifest }] : [])),
  ];
  const wsNames = new Set(manifests.map((m) => (typeof m.manifest.name === 'string' ? m.manifest.name : '')));
  for (const { path: mPath, manifest } of manifests) {
    for (const f of ['dependencies', 'devDependencies', 'optionalDependencies', 'overrides'] as const) {
      const sec = isObject(manifest[f]) ? manifest[f] : undefined;
      if (!sec) continue;
      for (const dep of Object.keys(sec)) {
        if (!wsNames.has(dep) && approved && !Object.hasOwn(approved, dep))
          fail(mPath, `approvedPackages.${dep}`, `${dep} in ${f} absent from approvedPackages`);
      }
    }
  }
  if (locked !== undefined) checked.push(LOCK);
  return { findings, checked: [...new Set(checked)], warnings };
}

/** CLI entry point supporting --root <dir> and --help. */
export function runCli(argv: readonly string[], io?: CliIo): number {
  const [out, err] = [io?.stdout ?? ((t: string) => process.stdout.write(t)), io?.stderr ?? ((t: string) => process.stderr.write(t))];
  const done = (fn: (s: string) => void, msg: string, code: number): number => {
    fn(msg);
    return code;
  };
  let root = REPO_ROOT;
  for (let i = 0; i < argv.length; i += 1) {
    const a = argv[i];
    if (a === '--help' || a === '-h') return done(out, USAGE, 0);
    if (a === '--root' && argv[i + 1] && !argv[i + 1].startsWith('-')) root = path.resolve(argv[++i]);
    else return done(err, `tool-pins: invalid argument ${a}.\n${USAGE}`, 2);
  }
  try {
    const res = checkToolPins(root);
    for (const w of res.warnings) err(`tool-pins: warning: ${w}\n`);
    if (res.findings.length === 0) return done(out, `tool-pins: OK (${res.checked.length} files checked)\n`, 0);
    for (const f of res.findings) err(`${f.req} ${f.path}: ${f.message}\n`);
    return 1;
  } catch (e) {
    return done(err, `tool-pins: internal error: ${e instanceof Error ? e.message : String(e)}\n`, 3);
  }
}

if (process.argv[1] !== undefined && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) process.exitCode = runCli(process.argv.slice(2));
