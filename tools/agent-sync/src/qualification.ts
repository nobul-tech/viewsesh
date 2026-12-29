// RFC-0017 REQ-HEN-012. Check references and declared proof stages.
// Independent review establishes what the evidence actually demonstrates.
import fs from 'node:fs';
import path from 'node:path';
import { scanTestFile } from '../../governance/src/trace.ts';
import { isMacosMetadata } from '../../repo-check/src/macos-metadata.ts';

type Json = Record<string, unknown>;
type Obligation = { source: string; artifact: string; requirement: string; test: string; failure: string; target?: string; retest?: string };
type Surface = { build: string; status: string; owner: string; evidence: string; results: Record<string, string[]>; review?: string };
export type Qualification = { obligations: Map<string, Obligation>; surfaces: Map<string, Surface> };

const STAGES = ['generation', 'discovery', 'loading', 'receipt', 'behaviour', 'transitions', 'negative'];
const object = (value: unknown): value is Json => typeof value === 'object' && value !== null && !Array.isArray(value);
const filled = (value: unknown): value is string => typeof value === 'string' && value.trim() !== '';

/** Walk from the repository root without following a link, including in parent directories. */
export function repositoryFile(root: string, rel: unknown, allowMissing = false): rel is string {
  if (!filled(rel)) return false;
  const parts = rel.split('/');
  if (parts.some((part) => !/^[\w.-]+$/.test(part) || part.endsWith('.') || part.toLowerCase() === '.git' || isMacosMetadata(part))) return false;
  let at = root;
  try {
    for (const [i, part] of parts.entries()) {
      at = path.join(at, part);
      const stat = fs.lstatSync(at, { throwIfNoEntry: false });
      if (!stat) return allowMissing;
      if (i === parts.length - 1) return stat.isFile() && stat.size > 0;
      if (!stat.isDirectory()) return false;
    }
  } catch {
    return false;
  }
  return false;
}

function covers(root: string, test: unknown, requirement: unknown): boolean {
  if (!repositoryFile(root, test) || !test.endsWith('.test.ts')) return false;
  try {
    return scanTestFile(fs.readFileSync(path.join(root, test), 'utf8'), test).some((match) => match.id === requirement);
  } catch {
    return false;
  }
}

export function checkQualification(
  root: string,
  key: string,
  h: Json,
  types: readonly string[],
  requirements: Map<string, string>,
  errors: string[],
): Qualification | undefined {
  const before = errors.length;
  const fail = (field: string, action: string) => errors.push(`REQ-HEN-012 ${key} qualification.${field}: ${action}.`);
  const q = h.qualification;
  if (!object(q) || !Object.keys(q).length) {
    fail('surfaces', 'Record qualification for each supported surface');
    return undefined;
  }
  if (key === 'codex') {
    for (const surface of ['cli', 'desktop']) if (!Object.hasOwn(q, surface)) fail(surface, 'Add the missing surface record');
  }
  const surfaces = new Map<string, Surface>();
  for (const [name, surface] of Object.entries(q)) {
    if (!/^[a-z0-9][a-z0-9_-]*$/i.test(name)) {
      fail('surfaces', 'Give each surface a name using letters, digits, underscores or hyphens');
      continue;
    }
    if (!object(surface)) {
      fail(name, 'Supply a surface record');
      continue;
    }
    const operational = surface.status === 'operational';
    if (!operational && surface.status !== 'pending') fail(`${name}.status`, 'Choose pending or operational');
    if (!filled(surface.owner)) fail(`${name}.owner`, 'Name the owner');
    if (!filled(surface.build) || (name === 'cli' && surface.build !== h.verifiedVersion)) {
      fail(`${name}.build`, 'Record the surface build and match the CLI to verifiedVersion');
    }
    if (!repositoryFile(root, surface.evidence)) fail(`${name}.evidence`, 'Reference the runtime evidence file in the repository');
    if ((operational || 'review' in surface) && !repositoryFile(root, surface.review)) {
      fail(`${name}.review`, 'Reference an independent review file in the repository or keep the surface pending');
    }
    const results = surface.results;
    if (!object(results) || Object.keys(results).some((type) => !types.includes(type))) {
      fail(`${name}.results`, 'Map only the nine artifact types to lists of verified stages');
      continue;
    }
    for (const type of types) {
      const proof = results[type];
      const field = `${name}.results.${type}`;
      if (!Array.isArray(proof) || proof.some((stage) => !STAGES.includes(stage)) || new Set(proof).size !== proof.length) {
        fail(field, 'List each verified stage once or use an empty list while pending');
      } else if (operational) {
        const missing = STAGES.filter((stage) => !proof.includes(stage));
        if (missing.length) fail(field, `Supply ${missing.join(', ')} proof or keep this surface pending`);
      }
    }
    surfaces.set(name, surface as Surface);
  }

  const obligations = new Map<string, Obligation>();
  const shared = [...surfaces.keys()].join(', ');
  for (const type of types) {
    const cell = object(h.artifacts) ? h.artifacts[type] : undefined;
    const field = `[${shared}].${type}`;
    if (!object(cell)) {
      fail(field, 'Supply the artifact record');
      continue;
    }
    if (!repositoryFile(root, cell.source)) fail(`${field}.source`, 'Reference the canonical repository file');
    // A clean generation starts without generated artifacts. Check their existence in check mode.
    if (!repositoryFile(root, cell.artifact, true)) fail(`${field}.artifact`, 'Name the deployed repository file');
    if (!filled(cell.requirement) || !requirements.has(cell.requirement)) fail(`${field}.requirement`, 'Name an active requirement from this harness RFC');
    if (!covers(root, cell.test, cell.requirement)) fail(`${field}.test`, 'Reference a .test.ts file with a test named for the requirement');
    if (!filled(cell.failure)) fail(`${field}.failure`, 'Describe how to recover when the check fails');
    if (!filled(cell.delivery)) fail(`${field}.delivery`, 'Specify the deployment path');
    if ('verifiedVersion' in cell && cell.verifiedVersion !== h.verifiedVersion) fail(`${field}.verifiedVersion`, 'Match the verified harness version');
    const probe = filled(cell.probe) ? requirements.get(cell.probe) : undefined;
    if (!probe || !/\bnpm run harness:live\b/.test(probe) || /dry[- ]run/i.test(probe)) {
      fail(`${field}.probe`, 'Name this harness RFC’s live deployment probe');
    }
    if ('gap' in cell || cell.enforcement === 'absent') {
      for (const key of ['gap', 'compensatingControl', 'target', 'retest']) {
        if (!filled(cell[key])) fail(`${field}.${key}`, 'Record the residual risk, fallback, target and retest');
      }
      for (const [name, surface] of surfaces) {
        if (surface.status === 'operational') fail(`${name}.${type}.gap`, 'Resolve the gap before claiming operational status');
      }
    }
    obligations.set(type, cell as Obligation);
  }
  return errors.length === before ? { obligations, surfaces } : undefined;
}
