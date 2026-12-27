// Lefthook git-hook configuration check: REQ-HRN-017, REQ-HRN-109, and REQ-SEC-154
// (docs/engineering/tool-evaluations/lefthook.md; D7141-063; RFC-0007 v1.10).

import fs from 'node:fs';
import { parseDocument } from 'yaml';
import { SEMVER, abs, isObject, readManifest } from './repo.ts';
import type { CheckResult, Finding } from './types.ts';

const REQ_HRN_017 = 'REQ-HRN-017';
const REQ_HRN_109 = 'REQ-HRN-109';
const REQ_SEC_154 = 'REQ-SEC-154';
const LEFTHOOK_YML = 'lefthook.yml';
const PKG = 'package.json';
const QUOTED_STAGED_FILES = /["'][^"'\n]*\{staged_files\}[^"'\n]*["']/;
const NPX_WORD = /\bnpx\b/;

function report(findings: Finding[], req: string, path: string, message: string): void {
  findings.push({ req, path, message });
}

function collectRuns(section: unknown): string[] {
  if (!isObject(section)) return [];
  const runs: string[] = [];
  if (Array.isArray(section.jobs)) {
    for (const job of section.jobs) {
      if (!isObject(job)) continue;
      if (typeof job.run === 'string') runs.push(job.run);
      if (isObject(job.group)) runs.push(...collectRuns(job.group));
    }
  }
  if (isObject(section.commands)) {
    for (const cmd of Object.values(section.commands)) {
      if (isObject(cmd) && typeof cmd.run === 'string') runs.push(cmd.run);
    }
  }
  return runs;
}

function matchesCommand(text: string, expected: string): boolean {
  for (const raw of text.split(/\r?\n/)) {
    const line = raw.trim();
    if (line === '' || line.startsWith('#')) continue;
    if (line.replace(/\s+/g, ' ') === expected) return true;
  }
  return false;
}

function hasCommand(runs: string[], expected: string): boolean {
  return runs.some((text) => matchesCommand(text, expected));
}

function hasNamedJobCommand(section: unknown, expectedName: string, expectedRun: string): boolean {
  if (!isObject(section)) return false;
  if (Array.isArray(section.jobs)) {
    for (const job of section.jobs) {
      if (!isObject(job)) continue;
      if (job.name === expectedName && typeof job.run === 'string' && matchesCommand(job.run, expectedRun)) {
        return true;
      }
      if (isObject(job.group) && hasNamedJobCommand(job.group, expectedName, expectedRun)) {
        return true;
      }
    }
  }
  if (isObject(section.commands)) {
    const cmd = section.commands[expectedName];
    if (isObject(cmd) && typeof cmd.run === 'string' && matchesCommand(cmd.run, expectedRun)) {
      return true;
    }
  }
  return false;
}

function hasStageFixed(node: unknown): boolean {
  if (Array.isArray(node)) return node.some(hasStageFixed);
  if (!isObject(node)) return false;
  return node.stage_fixed === true || Object.values(node).some(hasStageFixed);
}

function checkPackageJson(root: string, findings: Finding[], checked: string[]): void {
  const manifest = readManifest(root, PKG);
  if (typeof manifest === 'string') {
    report(findings, REQ_HRN_017, PKG, `${PKG} is ${manifest}; pin devDependencies.lefthook to an exact version and approve it in allowScripts`);
    return;
  }
  checked.push(PKG);
  const devDeps = isObject(manifest.devDependencies) ? manifest.devDependencies : undefined;
  const version = typeof devDeps?.lefthook === 'string' ? devDeps.lefthook : undefined;
  if (version === undefined || !SEMVER.test(version)) {
    report(findings, REQ_HRN_017, PKG, `${PKG}: devDependencies.lefthook (${String(version)}) must be an exact semver pin (e.g. 2.2.1)`);
    return;
  }
  const allowKey = `lefthook@${version}`;
  const allowScripts = isObject(manifest.allowScripts) ? manifest.allowScripts : undefined;
  if (allowScripts?.[allowKey] !== true) {
    report(findings, REQ_HRN_017, PKG, `${PKG}: allowScripts must set "${allowKey}": true so npm ci installs git hooks (D7141-063)`);
  }
}

function checkConfig(root: string, findings: Finding[], checked: string[]): void {
  let text: string;
  try {
    text = fs.readFileSync(abs(root, LEFTHOOK_YML), 'utf8');
  } catch (err) {
    if ((err as { code?: unknown }).code === 'ENOENT') {
      report(findings, REQ_HRN_017, LEFTHOOK_YML, `${LEFTHOOK_YML} is missing; create it with pre-commit (guard, secret-scan) and pre-push (check) jobs`);
      return;
    }
    throw err;
  }
  checked.push(LEFTHOOK_YML);
  const doc = parseDocument(text);
  const error = doc.errors[0];
  if (error !== undefined) {
    report(findings, REQ_HRN_017, LEFTHOOK_YML, `${LEFTHOOK_YML}: YAML error ${error.code}: ${error.message.split('\n')[0]}; fix the YAML syntax`);
    return;
  }
  const value: unknown = doc.toJS();
  if (!isObject(value)) {
    report(findings, REQ_HRN_017, LEFTHOOK_YML, `${LEFTHOOK_YML}: YAML root must be a mapping defining pre-commit and pre-push jobs`);
    return;
  }
  const preCommit = collectRuns(value['pre-commit']);
  const prePush = collectRuns(value['pre-push']);
  if (!hasCommand(preCommit, 'npm run guard -- --staged')) {
    report(findings, REQ_HRN_017, LEFTHOOK_YML, `${LEFTHOOK_YML}: pre-commit lacks npm run guard -- --staged; add a pre-commit corpus-guard job`);
  }
  if (!hasCommand(preCommit, 'npm run secret-scan')) {
    report(findings, REQ_SEC_154, LEFTHOOK_YML, `${LEFTHOOK_YML}: pre-commit lacks npm run secret-scan; add a pre-commit secret-scan job`);
  }
  if (!hasNamedJobCommand(value['commit-msg'], 'attest', 'npm run attest -- commit-msg "{1}"')) {
    report(
      findings,
      REQ_HRN_109,
      LEFTHOOK_YML,
      `${LEFTHOOK_YML}: commit-msg lacks a job with name: attest and run: npm run attest -- commit-msg "{1}"; add or restore the commit-msg attest job in ${LEFTHOOK_YML} and re-run npm run check (D40ff-008)`,
    );
  }
  if (!hasCommand(prePush, 'npm run check')) {
    report(findings, REQ_HRN_017, LEFTHOOK_YML, `${LEFTHOOK_YML}: pre-push lacks npm run check; add a pre-push check job`);
  }
  if (hasStageFixed(value)) {
    report(findings, REQ_HRN_017, LEFTHOOK_YML, `${LEFTHOOK_YML}: stage_fixed must remain off while pinned to lefthook 2.2.1 (issue #1587)`);
  }
  const allRuns = Object.values(value).flatMap(collectRuns);
  if (allRuns.some((r) => QUOTED_STAGED_FILES.test(r))) {
    report(
      findings,
      REQ_HRN_017,
      LEFTHOOK_YML,
      `${LEFTHOOK_YML}: quoted {staged_files} breaks Windows escaping in lefthook 2.2.1 (PR #1659); remove quotes around {staged_files} or omit it until lefthook 2.2.4+`,
    );
  }
  if (allRuns.some((r) => NPX_WORD.test(r))) {
    report(findings, REQ_HRN_017, LEFTHOOK_YML, `${LEFTHOOK_YML}: hooks must not invoke npx; call npm scripts or node <script>.ts (D7141-035)`);
  }
}

/** Checks lefthook.yml and root package.json lefthook configuration at `root`. */
export function checkLefthook(root: string): CheckResult {
  const findings: Finding[] = [];
  const checked: string[] = [];
  checkPackageJson(root, findings, checked);
  checkConfig(root, findings, checked);
  return { findings, checked };
}
