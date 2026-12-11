// SessionStart context and attestation hook (RFC-0005 REQ-HRN-010, 012, 044,
// 056, 255, 256, 273, 279; RFC-0007 REQ-HRN-103, 024).
//
// Run with Node 26: node tools/agent-hooks/src/session-context.ts --via agy

import fs from 'node:fs';
import path from 'node:path';

import {
  type AgyHookResult,
  agyAllow,
  agySessionInject,
  findRepoRoot,
  gitCommonDir,
  isSubagent,
  normalizeAgyInput,
  safeSessionFilePath,
  sanitizeErrorMessage,
} from './agy-hook.ts';

const MAX_TOP_LEVEL_CHARS = 9800;
const SAFE_MODEL_RE = /^[A-Za-z0-9][A-Za-z0-9._:-]{0,127}$/;
const SAFE_ROOT_ID_RE = /^[A-Za-z0-9][A-Za-z0-9._-]{0,127}$/;

const SUBAGENT_CONTEXT_BLOCK = [
  'Repository context paths:',
  '- Design principles: docs/design-principles.md',
  '- Decision log: docs/decisions.md',
  '- RFC index: rfcs/README.md',
  '- RFC summary: docs/engineering/rfc-summary.md',
  '- Review rules: REVIEW.md',
  '- Area rules: agents/rules/ (each path area rule holds that area RFCs, decisions and invariants)',
  '- Context profiles: agents/profiles/ (index and budgets: docs/engineering/context-profiles.md)',
].join('\n');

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

function readFailingFeatures(repoRoot: string): string[] {
  const featuresPath = path.join(repoRoot, 'docs', 'features.json');
  if (!fs.existsSync(featuresPath)) return [];
  try {
    const parsed: unknown = JSON.parse(fs.readFileSync(featuresPath, 'utf8'));
    if (parsed === null || typeof parsed !== 'object' || !Array.isArray((parsed as { features?: unknown }).features)) {
      return [];
    }
    const lines: string[] = [];
    for (const item of (parsed as { features: unknown[] }).features) {
      if (item === null || typeof item !== 'object') continue;
      const f = item as { id?: unknown; title?: unknown; status?: unknown; requirements?: unknown };
      if (f.status !== 'failing') continue;
      const id = typeof f.id === 'string' ? f.id : '';
      const title = typeof f.title === 'string' ? f.title : '';
      const reqs = Array.isArray(f.requirements) ? f.requirements.filter((r): r is string => typeof r === 'string') : [];
      const reqText = reqs.length > 0 ? ` [${reqs.join(', ')}]` : '';
      lines.push(`- ${id}: ${title}${reqText}`);
    }
    return lines;
  } catch {
    return [];
  }
}

function readLatestProgressEntry(repoRoot: string): string {
  const progressPath = path.join(repoRoot, 'docs', 'progress.md');
  if (!fs.existsSync(progressPath)) return '';
  try {
    const text = fs.readFileSync(progressPath, 'utf8').replace(/\r\n/g, '\n');
    const lines = text.split('\n');
    const start = lines.findIndex((l) => l.startsWith('## '));
    if (start === -1) return '';
    let end = lines.length;
    for (let i = start + 1; i < lines.length; i++) {
      if (lines[i].startsWith('## ')) {
        end = i;
        break;
      }
    }
    return lines.slice(start, end).join('\n').trim();
  } catch {
    return '';
  }
}

function readContextProfilesSummary(repoRoot: string): string[] {
  const profilesPath = path.join(repoRoot, 'docs', 'engineering', 'context-profiles.md');
  if (!fs.existsSync(profilesPath)) return [];
  try {
    const lines = fs.readFileSync(profilesPath, 'utf8').replace(/\r\n/g, '\n').split('\n');
    const out: string[] = [];
    for (const line of lines) {
      if (!line.startsWith('|')) continue;
      const cells = line
        .split('|')
        .slice(1, -1)
        .map((c) => c.trim());
      if (cells.length < 3) continue;
      const idMatch = /^`([a-z0-9-]+)`$/.exec(cells[0]);
      if (!idMatch) continue;
      const profileId = idMatch[1];
      const profilePath = cells[1].replace(/^`|`$/g, '');
      const total = cells[2];
      out.push(`- ${profileId}: ${profilePath} (${total} chars)`);
    }
    return out;
  } catch {
    return [];
  }
}

function buildTopLevelContext(repoRoot: string): string {
  const sections: string[] = [];
  const failing = readFailingFeatures(repoRoot);
  if (failing.length > 0) {
    sections.push(`Failing features (docs/features.json, ${failing.length}):\n${failing.join('\n')}`);
  }
  const profiles = readContextProfilesSummary(repoRoot);
  if (profiles.length > 0) {
    sections.push(`Context profiles (docs/engineering/context-profiles.md):\n${profiles.join('\n')}`);
  }
  const latest = readLatestProgressEntry(repoRoot);
  if (latest !== '') {
    sections.push(`Latest progress entry (docs/progress.md):\n${latest}`);
  }
  let combined = sections.join('\n\n');
  if (combined.length > MAX_TOP_LEVEL_CHARS) {
    combined = combined.slice(0, MAX_TOP_LEVEL_CHARS - 16) + '\n...(truncated)';
  }
  return combined;
}

export function runSessionContext(stdin: string, _env: Record<string, string | undefined> = {}): AgyHookResult {
  try {
    const input = normalizeAgyInput(stdin);
    const baseDir = input.cwd !== '' ? input.cwd : process.cwd();
    writeAttestationFile(baseDir, input.sessionId, input.rootSessionId, input.model);

    if (isSubagent(input)) {
      return agySessionInject(SUBAGENT_CONTEXT_BLOCK);
    }

    const repoRoot = findRepoRoot(baseDir);
    const message = buildTopLevelContext(repoRoot);
    return message === '' ? agyAllow() : agySessionInject(message);
  } catch (e) {
    return { exitCode: 0, stdout: '', stderr: `session-context: ${sanitizeErrorMessage(e)}\n` };
  }
}

export function main(
  _argv: string[],
  env: Record<string, string | undefined>,
  readStdin: () => string,
  write: (s: string) => void,
  writeErr: (s: string) => void,
): number {
  try {
    const res = runSessionContext(readStdin(), env);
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
