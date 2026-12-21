// SessionStart context and attestation hook (RFC-0005 REQ-HRN-012, 044, 056,
// 255, 279, 287, 290..292; RFC-0007 REQ-HRN-103, 024).
//
// Run with Node 26: node tools/agent-hooks/src/session-context.ts --via agy

import fs from 'node:fs';
import path from 'node:path';
import { formatOfflineStatusReport } from '../../harness-eval/src/status.ts';

import {
  type AgyHookResult,
  agyAllow,
  agySessionInject,
  findRepoRoot,
  gitCommonDir,
  parseJsonObject,
  safeSessionFilePath,
  sanitizeErrorMessage,
} from './agy-hook.ts';
import { buildSubagentContext, parseVia } from './subagent-context.ts';

// Under REQ-HRN-290's 15,000 characters, truncation marker and harness wrapping included.
const MAX_TOP_LEVEL_CHARS = 14_700;
const SAFE_MODEL_RE = /^[A-Za-z0-9][A-Za-z0-9._:-]{0,127}$/;
const SAFE_ROOT_ID_RE = /^[A-Za-z0-9][A-Za-z0-9._-]{0,127}$/;

function writeAttestationFile(baseDir: string, conversationId: string, rootConversationId: string, modelName: string): void {
  if (conversationId === '') return;
  try {
    const commonDir = gitCommonDir(baseDir);
    if (commonDir === null) return;
    const target = safeSessionFilePath(commonDir, conversationId);
    if (target === null) return;

    const record: Record<string, string> = { conversationId };
    if (rootConversationId !== '' && SAFE_ROOT_ID_RE.test(rootConversationId) && !rootConversationId.includes('..')) {
      record.rootConversationId = rootConversationId;
    }
    const trimmedModel = modelName.trim();
    if (trimmedModel !== '' && trimmedModel.toLowerCase() !== 'auto' && SAFE_MODEL_RE.test(trimmedModel)) {
      record.model = trimmedModel;
    }

    fs.mkdirSync(path.dirname(target), { recursive: true });
    fs.writeFileSync(target, JSON.stringify(record, null, 2) + '\n', 'utf8');
  } catch {
    // SessionStart attestation write fails open (REQ-HRN-012).
  }
}

const POINTER_LINES = [
  'Session pointers:',
  '- Progress: read docs/progress.md Entry 0 for current session state.',
  '- Active work: check active docs/plans/ and GitHub milestones for current tasks.',
  '- Features: inspect failing docs/features.json entries only when there is no active sprint or plan.',
];

function readFeaturesSummary(repoRoot: string, diagnostics: string[]): string | null {
  const featuresPath = path.join(repoRoot, 'docs', 'features.json');
  if (!fs.existsSync(featuresPath)) return null;
  try {
    const parsed: unknown = JSON.parse(fs.readFileSync(featuresPath, 'utf8'));
    if (parsed === null || typeof parsed !== 'object' || !Array.isArray((parsed as { features?: unknown }).features)) {
      diagnostics.push('session-context: docs/features.json lacks a features array; restore a valid features array and re-run npm run features:check.');
      return null;
    }
    let passing = 0;
    let failing = 0;
    let unrecognizedIds = 0;
    const failingByArea = new Map<string, number>();
    for (const item of (parsed as { features: unknown[] }).features) {
      if (item === null || typeof item !== 'object') continue;
      const f = item as { id?: unknown; status?: unknown };
      if (f.status === 'passing') {
        passing += 1;
      } else if (f.status === 'failing') {
        failing += 1;
        const id = typeof f.id === 'string' ? f.id : '';
        const areaMatch = /^F-([A-Z0-9]+)-/.exec(id);
        if (!areaMatch) unrecognizedIds += 1;
        const area = areaMatch ? areaMatch[1] : 'OTHER';
        failingByArea.set(area, (failingByArea.get(area) ?? 0) + 1);
      }
    }
    if (unrecognizedIds > 0) {
      diagnostics.push(
        `session-context: docs/features.json has ${unrecognizedIds} failing entry(ies) without an F-<AREA>-<NNN> ID; fix the IDs and re-run npm run features:check.`,
      );
    }
    if (failing === 0) {
      return `Features (docs/features.json): ${passing} passing, 0 failing.`;
    }
    const areas = [...failingByArea.entries()]
      .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
      .map(([area, count]) => `${area}: ${count}`)
      .join(', ');
    return `Features (docs/features.json): ${passing} passing, ${failing} failing (${areas}).`;
  } catch {
    diagnostics.push('session-context: docs/features.json could not be parsed as JSON; fix its JSON syntax and re-run npm run features:check.');
    return null;
  }
}

function readContextProfilesSummary(repoRoot: string): string[] {
  const profilesPath = path.join(repoRoot, 'docs', 'engineering', 'context-profiles.md');
  if (!fs.existsSync(profilesPath)) return [];
  try {
    const lines = fs.readFileSync(profilesPath, 'utf8').replace(/\r\n/g, '\n').split('\n');
    const out: string[] = [];
    const seen = new Set<string>();
    let [pathCol, totalCol] = [-1, -1];
    for (const line of lines) {
      if (!line.startsWith('|')) {
        totalCol = -1;
        continue;
      }
      const cells = line
        .split('|')
        .slice(1, -1)
        .map((c) => c.trim());
      if (cells[0]?.toLowerCase() === 'profile') {
        pathCol = cells.findIndex((c) => c.toLowerCase() === 'path');
        totalCol = cells.findIndex((c) => c.toLowerCase().includes('read-in-full'));
        continue;
      }
      if (totalCol < 0 || cells.length <= totalCol) continue;
      const idMatch = /^`([a-z0-9-]+)`$/.exec(cells[0]);
      if (!idMatch || seen.has(idMatch[1])) continue;
      const profileId = idMatch[1];
      seen.add(profileId);
      const rawPath = pathCol >= 0 && pathCol < cells.length ? cells[pathCol] : `agents/profiles/${profileId}.md`;
      const profilePath = rawPath.replace(/^\[([^\]]+)\]\([^)]*\)$/, '$1').replace(/^`|`$/g, '');
      const total = cells[totalCol];
      out.push(`- ${profileId}: ${profilePath} (${total} chars)`);
    }
    return out;
  } catch {
    return [];
  }
}

function isObjectRecord(v: unknown): v is Record<string, unknown> {
  return v !== null && typeof v === 'object' && !Array.isArray(v);
}

function parseLockPackages(filePath: string): { lockfileVersion: unknown; packages: Record<string, unknown> } | null {
  try {
    const parsed: unknown = JSON.parse(fs.readFileSync(filePath, 'utf8'));
    if (!isObjectRecord(parsed) || !isObjectRecord(parsed.packages)) return null;
    return { lockfileVersion: parsed.lockfileVersion, packages: parsed.packages };
  } catch {
    return null;
  }
}

function lockEntryMatches(rootEntry: unknown, hiddenEntry: unknown): boolean {
  if (!isObjectRecord(rootEntry) || !isObjectRecord(hiddenEntry)) return rootEntry === hiddenEntry;
  return (
    rootEntry.version === hiddenEntry.version &&
    rootEntry.integrity === hiddenEntry.integrity &&
    rootEntry.resolved === hiddenEntry.resolved &&
    rootEntry.link === hiddenEntry.link
  );
}

function lockPackagesMatch(rootPkgs: Record<string, unknown>, hiddenPkgs: Record<string, unknown>): boolean {
  for (const [key, rootEntry] of Object.entries(rootPkgs)) {
    if (key === '') continue;
    if (!Object.hasOwn(hiddenPkgs, key)) {
      if (isObjectRecord(rootEntry) && rootEntry.optional === true) continue;
      return false;
    }
    if (!lockEntryMatches(rootEntry, hiddenPkgs[key])) return false;
  }
  for (const key of Object.keys(hiddenPkgs)) {
    if (!Object.hasOwn(rootPkgs, key)) return false;
  }
  return true;
}

/** Checks node_modules presence and package-lock.json freshness (<10 ms; REQ-HRN-292). */
export function checkDepsStatus(repoRoot: string): string | null {
  const rootLockPath = path.join(repoRoot, 'package-lock.json');
  if (!fs.existsSync(rootLockPath)) return null;
  const nodeModulesPath = path.join(repoRoot, 'node_modules');
  let nmIsDir = false;
  try {
    nmIsDir = fs.statSync(nodeModulesPath).isDirectory();
  } catch {
    nmIsDir = false;
  }
  if (!nmIsDir) return 'Dependencies: node_modules/ missing (package-lock.json present); run npm ci.';
  const hiddenLockPath = path.join(nodeModulesPath, '.package-lock.json');
  if (!fs.existsSync(hiddenLockPath)) return 'Dependencies: node_modules/.package-lock.json missing; run npm ci.';
  const rootLock = parseLockPackages(rootLockPath);
  if (rootLock === null) return null;
  const hiddenLock = parseLockPackages(hiddenLockPath);
  if (hiddenLock === null) return 'Dependencies: node_modules/.package-lock.json unreadable; run npm ci.';
  if (rootLock.lockfileVersion !== hiddenLock.lockfileVersion || !lockPackagesMatch(rootLock.packages, hiddenLock.packages)) {
    return 'Dependencies: node_modules/ stale relative to package-lock.json; run npm ci.';
  }
  return null;
}

function buildTopLevelContext(repoRoot: string): { message: string; stderr: string } {
  const sections: string[] = [];
  const diagnostics: string[] = [];
  const depsStatus = checkDepsStatus(repoRoot);
  if (depsStatus !== null) sections.push(depsStatus);
  const profiles = readContextProfilesSummary(repoRoot);
  if (profiles.length > 0) {
    sections.push(`Context profiles (docs/engineering/context-profiles.md):\n${profiles.join('\n')}`);
  }
  const commonDir = gitCommonDir(repoRoot);
  if (commonDir !== null) {
    const status = formatOfflineStatusReport(path.join(commonDir, 'viewsesh', 'harness-eval', 'status.json')).trimEnd();
    if (status !== '') sections.push(status);
  }
  const featuresSummary = readFeaturesSummary(repoRoot, diagnostics);
  if (featuresSummary !== null) {
    sections.push(featuresSummary);
  }
  sections.push(POINTER_LINES.join('\n'));
  let combined = sections.join('\n\n');
  if (combined.length > MAX_TOP_LEVEL_CHARS) {
    combined = combined.slice(0, MAX_TOP_LEVEL_CHARS - 16) + '\n...(truncated)';
  }
  const stderr = diagnostics.length > 0 ? `${diagnostics.join('\n')}\n` : '';
  return { message: combined, stderr };
}

const str = (v: unknown): string => (typeof v === 'string' ? v : '');

function detectHarness(via: string, raw: Record<string, unknown>): 'agy' | 'cursor' | 'claude' {
  if (via === 'agy' || via === 'cursor' || via === 'claude') return via;
  if ('cursor_version' in raw || 'workspace_roots' in raw || raw.hook_event_name === 'sessionStart') return 'cursor';
  return 'conversationId' in raw || 'rootConversationId' in raw ? 'agy' : 'claude';
}

export function runSessionContext(stdin: string, env: Record<string, string | undefined> = {}, argv: string[] = []): AgyHookResult {
  try {
    const via = parseVia(argv);
    const raw = parseJsonObject(stdin);
    if (via === 'claude' && 'cursor_version' in raw) return agyAllow();
    const harness = detectHarness(via, raw);
    const roots = Array.isArray(raw.workspace_roots) ? raw.workspace_roots : [];
    const baseDir = str(raw.cwd) || str(roots[0]) || str(raw.workspaceRoot) || str(env.CLAUDE_PROJECT_DIR) || str(env.CURSOR_PROJECT_DIR) || process.cwd();
    const sessionId = str(raw.conversationId) || str(raw.session_id) || str(raw.conversation_id) || str(raw.sessionId);
    const rootSessionId = str(raw.rootConversationId);
    const model = str(raw.modelName) || str(raw.model) || str(raw.model_id);
    writeAttestationFile(baseDir, sessionId, rootSessionId, model);

    if (harness === 'agy' && sessionId !== '' && rootSessionId !== '' && sessionId !== rootSessionId) {
      return agySessionInject(buildSubagentContext());
    }

    const repoRoot = findRepoRoot(baseDir);
    const { message, stderr } = buildTopLevelContext(repoRoot);
    if (message === '') return { ...agyAllow(), stderr };
    if (harness === 'agy') return { ...agySessionInject(message), stderr };
    if (harness === 'cursor') return { exitCode: 0, stdout: JSON.stringify({ additional_context: message }) + '\n', stderr };
    return { exitCode: 0, stdout: message + '\n', stderr };
  } catch (e) {
    return { exitCode: 0, stdout: '', stderr: `session-context: ${sanitizeErrorMessage(e)}\n` };
  }
}

export function main(
  argv: string[],
  env: Record<string, string | undefined>,
  readStdin: () => string,
  write: (s: string) => void,
  writeErr: (s: string) => void,
): number {
  try {
    const res = runSessionContext(readStdin(), env, argv);
    write(res.stdout);
    writeErr(res.stderr);
    return res.exitCode;
  } catch (e) {
    writeErr(`session-context: ${sanitizeErrorMessage(e)}\n`);
    return 0;
  }
}

if (import.meta.main) {
  process.exitCode = main(
    process.argv.slice(2),
    process.env,
    () => fs.readFileSync(0, 'utf8'),
    (s) => process.stdout.write(s),
    (s) => process.stderr.write(s),
  );
}
