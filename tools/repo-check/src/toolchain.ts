// Toolchain checks: REQ-BLD-008, 012 and 014 (RFC-0008, "Toolchain").
// REQ-BLD-011, the core's and CLI's floor, arrives with
// .github/tool-pins.json, so packages/core and packages/cli are exempt
// from REQ-BLD-012 here.

import fs from 'node:fs';
import { SEMVER, abs, discoverWorkspaces, isObject, readManifest } from './repo.ts';
import type { Manifest } from './repo.ts';
import type { CheckResult, Finding } from './types.ts';

/** An exact Node release, as `.node-version` names it: `M.m.p`, no `v`. */
const NODE_RELEASE = /^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)$/;

/** `packageManager`: npm at one exact release, with Corepack's optional `+<hash>`. */
const PACKAGE_MANAGER = /^npm@([^+]+)(?:\+[0-9A-Za-z.-]+)?$/;

/** `engines.node` of REQ-BLD-012: `>=M` or `>=M.m.p`. */
const FLOOR = /^>=\s*(0|[1-9]\d*)(?:\.(0|[1-9]\d*)\.(0|[1-9]\d*))?$/;

/** The workspaces REQ-BLD-012 exempts: their floor is REQ-BLD-011's. */
const FLOOR_EXEMPT = new Set(['packages/core', 'packages/cli']);

/** The fields of REQ-BLD-014 whose entries map a name to a version. */
const VERSION_FIELDS = ['dependencies', 'devDependencies', 'optionalDependencies'];

function readNodeVersion(root: string, findings: Finding[]): number[] | undefined {
  const req = 'REQ-BLD-008';
  let text: string;
  try {
    text = fs.readFileSync(abs(root, '.node-version'), 'utf8');
  } catch (err) {
    if ((err as { code?: unknown }).code !== 'ENOENT') throw err;
    findings.push({ req, path: '.node-version', message: '.node-version is missing; it names the exact Node release' });
    return undefined;
  }
  const value = text.trim();
  const m = NODE_RELEASE.exec(value);
  if (m === null) {
    findings.push({ req, path: '.node-version', message: `.node-version names "${value}", not an exact Node release (M.m.p)` });
    return undefined;
  }
  return [Number(m[1]), Number(m[2]), Number(m[3])];
}

function checkPackageManager(rootPkg: Manifest | undefined, findings: Finding[]): void {
  const req = 'REQ-BLD-008';
  const value = rootPkg?.packageManager;
  if (value === undefined) {
    findings.push({ req, path: 'package.json', message: 'package.json has no packageManager field naming an exact npm release' });
    return;
  }
  const m = typeof value === 'string' ? PACKAGE_MANAGER.exec(value) : null;
  if (m === null || !SEMVER.test(m[1])) {
    findings.push({ req, path: 'package.json', message: `package.json: packageManager ${JSON.stringify(value)} is not npm@<exact release>` });
  }
}

function compare(a: number[], b: number[]): number {
  for (let i = 0; i < 3; i += 1) if (a[i] !== b[i]) return a[i] - b[i];
  return 0;
}

// REQ-BLD-012: `>=M` or `>=M.m.p`, M the .node-version major, and a floor
// no later than the .node-version release, which must satisfy it.
function checkFloor(path: string, manifest: Manifest | undefined, node: number[], findings: Finding[]): void {
  const req = 'REQ-BLD-012';
  const engines = manifest?.engines;
  const value = isObject(engines) ? engines.node : undefined;
  if (value === undefined) {
    findings.push({ req, path, message: `${path} has no engines.node; it must be >=${node[0]}` });
    return;
  }
  const m = typeof value === 'string' ? FLOOR.exec(value.trim()) : null;
  const floor = m === null ? undefined : [Number(m[1]), Number(m[2] ?? 0), Number(m[3] ?? 0)];
  if (floor === undefined || floor[0] !== node[0] || compare(floor, node) > 0) {
    const pinned = node.join('.');
    findings.push({
      req,
      path,
      message: `${path}: engines.node ${JSON.stringify(value)} is not >=${node[0]} or >=${node[0]}.m.p at or below .node-version ${pinned}`,
    });
  }
}

// An exact version: a SemVer 2.0.0 version, or an npm: alias to one.
function isExact(spec: string): boolean {
  if (SEMVER.test(spec)) return true;
  const alias = /^npm:(@[^/@\s]+\/[^@\s]+|[^@\s]+)@(.+)$/.exec(spec);
  return alias !== null && SEMVER.test(alias[2]);
}

function checkExact(path: string, field: string, key: string, value: unknown, findings: Finding[]): void {
  if (typeof value === 'string' && isExact(value)) return;
  const shown = typeof value === 'string' ? value : JSON.stringify(value);
  findings.push({ req: 'REQ-BLD-014', path, message: `${path}: ${field} ${key} is "${shown}", not an exact version` });
}

// overrides nest: a key maps to a version, or to an object whose "." key
// overrides the package itself and whose other keys override its
// dependencies. A `$<name>` value refers to the root's own dependency entry,
// which this check reads separately.
function checkOverrides(path: string, trail: string, value: unknown, findings: Finding[]): void {
  if (isObject(value)) {
    for (const [key, child] of Object.entries(value)) {
      checkOverrides(path, trail === '' ? key : `${trail} > ${key}`, child, findings);
    }
    return;
  }
  if (typeof value === 'string' && /^\$[^\s]+$/.test(value)) return;
  checkExact(path, 'overrides', trail, value, findings);
}

function checkVersionsExact(path: string, manifest: Manifest | undefined, findings: Finding[]): void {
  if (manifest === undefined) return;
  for (const field of VERSION_FIELDS) {
    const deps = manifest[field];
    if (deps === undefined) continue;
    if (!isObject(deps)) {
      findings.push({ req: 'REQ-BLD-014', path, message: `${path}: ${field} is not an object of exact versions` });
      continue;
    }
    for (const [name, spec] of Object.entries(deps)) checkExact(path, field, name, spec, findings);
  }
  if (manifest.overrides !== undefined) {
    if (!isObject(manifest.overrides)) {
      findings.push({ req: 'REQ-BLD-014', path, message: `${path}: overrides is not an object of exact versions` });
    } else {
      checkOverrides(path, '', manifest.overrides, findings);
    }
  }
}

/** Checks the toolchain pins and dependency versions of the repository at `root`. */
export function checkToolchain(root: string): CheckResult {
  const findings: Finding[] = [];
  const node = readNodeVersion(root, findings);
  const read = readManifest(root, 'package.json');
  const rootPkg = typeof read === 'string' ? undefined : read;
  checkPackageManager(rootPkg, findings);
  const manifests: { path: string; dir: string; manifest: Manifest | undefined }[] = [
    { path: 'package.json', dir: '', manifest: rootPkg },
    ...discoverWorkspaces(root).map((w) => ({ path: w.manifestPath, dir: w.dir, manifest: w.manifest })),
  ];
  for (const { path, dir, manifest } of manifests) {
    if (node !== undefined && !FLOOR_EXEMPT.has(dir)) checkFloor(path, manifest, node, findings);
    checkVersionsExact(path, manifest, findings);
  }
  return { findings, checked: ['.node-version', ...manifests.map((m) => m.path)] };
}
