// `npm run ci:merge`: curated web and mobile squash-merge stages for
// `.github/workflows/merge.yml` (RFC-0008 REQ-BLD-113 to 115; D40ff-008,
// D40ff-009, D7141-122).
//
// CLI:
//   node tools/ci/src/merge.ts --authorize
//   node tools/ci/src/merge.ts --report-block
//   node tools/ci/src/merge.ts --execute
//   node tools/ci/src/merge.ts --help
//
// Exit codes:
//   0: clean merge, no-op filter, silent unauthorized /merge, unconfigured App,
//      or expected pre-merge refusal routed to report-block
//   1: merge execution error (attest fault, head SHA drift, App-token error,
//      or non-2xx merge API response) after removing ready-to-merge and
//      posting a remediation comment
//   2: CLI usage or required-input error
//   3: unexpected internal error (unreadable event, malformed GitHub API JSON)

import { spawnSync } from 'node:child_process';
import { createSign, randomBytes } from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { parseArgs } from 'node:util';
import { REPO_ROOT } from './pins.ts';

const SELF = 'ci:merge';
const READY_LABEL = 'ready-to-merge';
const SQUASH_AUTHOR = 'jose@nobul.tech';
const DEFAULT_API_BASE = 'https://api.github.com';
const API_VERSION = '2022-11-28';
const USER_AGENT = 'viewsesh-ci-merge';
const SHA_RE = /^[0-9a-f]{40}([0-9a-f]{24})?$/i;
const PR_RE = /^[1-9][0-9]*$/;
const REPO_RE = /^[A-Za-z0-9._-]+\/[A-Za-z0-9._-]+$/;

const INTERNAL_ERROR_RECOVERY =
  'Recovery (D40ff-008): verify GH_TOKEN permissions, GitHub API health, and the event payload, remove any lingering ready-to-merge label if present, then re-trigger ready-to-merge or /merge (or merge via GitHub web COMMIT_MESSAGES or CLI attest squash-body).';

const USAGE = `Usage: npm run ci:merge -- --authorize
       npm run ci:merge -- --report-block
       npm run ci:merge -- --execute
       npm run ci:merge -- --help

Stages for .github/workflows/merge.yml (RFC-0008 REQ-BLD-113 to 115):
  --authorize     Read-only, secret-free actor, PR state and live main
                  required-check verification.
  --report-block  Remove ready-to-merge when present and post the refusal or
                  remediation comment.
  --execute       Run attest squash-body, verify head SHA, mint a short-lived
                  GitHub App installation token via node:crypto RS256 JWT,
                  remove ready-to-merge, and squash-merge via REST.
  --help          Print this help.
`;

export interface ProcResult {
  status: number;
  stdout: string;
  stderr: string;
}

export interface HttpRequest {
  method: string;
  url: string;
  headers: Record<string, string>;
  body?: string;
}

export interface HttpResponse {
  status: number;
  text: string;
}

export interface MergeIo {
  env: Record<string, string | undefined>;
  runGh(args: string[], input?: string): ProcResult;
  runAttest(args: string[]): ProcResult;
  http(req: HttpRequest): Promise<HttpResponse>;
  readFile(filePath: string): string;
  appendFile(filePath: string, data: string): void;
  makeTempDir(): string;
  removeDir(dirPath: string): void;
  nowSeconds(): number;
  out(line: string): void;
  err(line: string): void;
}

class UsageError extends Error {}
class InternalError extends Error {}

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/**
 * Parses one or more concatenated top-level JSON arrays or objects emitted by
 * `gh api --paginate` (which emits `[...][...]` for array endpoints and
 * `{...}{...}` for object endpoints such as `/check-runs` and `/status`).
 */
export function parsePaginatedJsonValues(text: string, what: string): unknown[] {
  const trimmed = text.trim();
  if (trimmed === '') throw new InternalError(`${what} printed empty output`);
  const values: unknown[] = [];
  let inString = false;
  let escaped = false;
  let depth = 0;
  let start = -1;

  for (let i = 0; i < trimmed.length; i++) {
    const ch = trimmed[i];
    if (inString) {
      if (escaped) escaped = false;
      else if (ch === '\\') escaped = true;
      else if (ch === '"') inString = false;
      continue;
    }
    if (ch === '"') {
      if (depth === 0) throw new InternalError(`${what} contains an unexpected top-level string`);
      inString = true;
      continue;
    }
    if (ch === '[' || ch === '{') {
      if (depth === 0) start = i;
      depth++;
    } else if (ch === ']' || ch === '}') {
      depth--;
      if (depth < 0) throw new InternalError(`${what} is not valid JSON`);
      if (depth === 0 && start !== -1) {
        try {
          values.push(JSON.parse(trimmed.slice(start, i + 1)));
        } catch (e) {
          throw new InternalError(`${what} is not valid JSON: ${(e as Error).message}`);
        }
        start = -1;
      }
    } else if (depth === 0 && !/\s/.test(ch)) {
      throw new InternalError(`${what} is not paginated JSON arrays or objects`);
    }
  }
  if (depth !== 0 || inString || values.length === 0) {
    throw new InternalError(`${what} is truncated or malformed JSON`);
  }
  return values;
}

/** Signs a short-lived RS256 GitHub App JWT using `node:crypto` (zero third-party deps). */
export function mintAppJwt(appId: string, privateKeyPem: string, nowSeconds: number = Math.floor(Date.now() / 1000)): string {
  const id = appId.trim();
  if (id === '') throw new Error('GitHub App ID is empty');
  const rawKey = privateKeyPem.trim();
  if (rawKey === '') throw new Error('GitHub App private key is empty');
  const pem = !rawKey.includes('\n') && rawKey.includes('\\n') ? rawKey.replaceAll('\\n', '\n') : rawKey;

  const header = Buffer.from(JSON.stringify({ alg: 'RS256', typ: 'JWT' })).toString('base64url');
  const payload = Buffer.from(
    JSON.stringify({
      iat: nowSeconds - 60,
      exp: nowSeconds + 480,
      iss: id,
    }),
  ).toString('base64url');
  const signingInput = `${header}.${payload}`;
  const signer = createSign('RSA-SHA256');
  signer.update(signingInput);
  signer.end();
  const signature = signer.sign(pem).toString('base64url');
  return `${signingInput}.${signature}`;
}

function writeGitHubOutputs(io: MergeIo, outputs: Record<string, string>): void {
  const outputFile = io.env.GITHUB_OUTPUT;
  if (outputFile === undefined || outputFile === '') return;
  const lines: string[] = [];
  for (const [key, value] of Object.entries(outputs)) {
    if (value.includes('\n') || value.includes('\r')) {
      const delim = `EOF_${randomBytes(12).toString('hex')}`;
      lines.push(`${key}<<${delim}\n${value}\n${delim}\n`);
    } else {
      lines.push(`${key}=${value}\n`);
    }
  }
  io.appendFile(outputFile, lines.join(''));
}

function requireRepo(io: MergeIo): string {
  const repo = (io.env.GH_REPO ?? io.env.GITHUB_REPOSITORY ?? '').trim();
  if (!REPO_RE.test(repo)) {
    throw new UsageError(`missing or invalid repository slug (GH_REPO / GITHUB_REPOSITORY): ${JSON.stringify(repo)}`);
  }
  return repo;
}

function requirePrNumber(io: MergeIo): string {
  const pr = (io.env.MERGE_PR_NUMBER ?? '').trim();
  if (!PR_RE.test(pr)) {
    throw new UsageError(`missing or invalid MERGE_PR_NUMBER: ${JSON.stringify(pr)}`);
  }
  return pr;
}

function apiBaseOf(io: MergeIo): string {
  const raw = (io.env.GITHUB_API_URL ?? DEFAULT_API_BASE).trim().replace(/\/+$/, '');
  return raw === '' ? DEFAULT_API_BASE : raw;
}

function ghJson(io: MergeIo, args: string[], what: string): unknown {
  const r = io.runGh(args);
  if (r.status !== 0) {
    const detail = r.stderr.trim().split('\n')[0] ?? '';
    throw new InternalError(`${what} failed (exit ${r.status}): ${detail}`);
  }
  try {
    return JSON.parse(r.stdout);
  } catch (e) {
    throw new InternalError(`${what} returned invalid JSON: ${(e as Error).message}`);
  }
}

function isHttp404(r: ProcResult): boolean {
  return /\b404\b/.test(r.stderr) || /\b404\b/.test(r.stdout);
}

function isHttp403(r: ProcResult): boolean {
  return /\b403\b/.test(r.stderr) || /\b403\b/.test(r.stdout);
}

function removeReadyLabel(io: MergeIo, repo: string, prNumber: string): void {
  const r = io.runGh(['api', '--method', 'DELETE', `repos/${repo}/issues/${prNumber}/labels/${READY_LABEL}`]);
  if (r.status !== 0 && !isHttp404(r)) {
    const detail = r.stderr.trim().split('\n')[0] ?? `exit ${r.status}`;
    io.err(`${SELF}: warning: could not remove ${READY_LABEL} from #${prNumber}: ${detail} (remove ${READY_LABEL} manually if it remains on the PR)`);
  }
}

function postComment(io: MergeIo, repo: string, prNumber: string, body: string): void {
  const payload = JSON.stringify({ body });
  const r = io.runGh(['api', '--method', 'POST', `repos/${repo}/issues/${prNumber}/comments`, '--input', '-'], payload);
  if (r.status !== 0) {
    const detail = r.stderr.trim().split('\n')[0] ?? `exit ${r.status}`;
    throw new InternalError(`failed to post comment on #${prNumber}: ${detail}`);
  }
}

function blockOutput(io: MergeIo, prNumber: string, reason: string, remediation: string): number {
  writeGitHubOutputs(io, {
    authorized: 'false',
    cleanup: 'true',
    pr_number: prNumber,
    reason,
    remediation,
  });
  return 0;
}

interface CheckRunRecord {
  id?: number;
  name: string;
  status?: string;
  conclusion?: string | null;
}

interface CommitStatusRecord {
  id?: number;
  context: string;
  state: string;
}

function collectRequiredContexts(pages: unknown[]): string[] {
  const seen = new Set<string>();
  for (const page of pages) {
    const rules = Array.isArray(page) ? page : [];
    for (const rule of rules) {
      if (!isObject(rule) || rule.type !== 'required_status_checks') continue;
      const params = isObject(rule.parameters) ? rule.parameters : undefined;
      const checks = Array.isArray(params?.required_status_checks) ? params.required_status_checks : [];
      for (const check of checks) {
        if (!isObject(check)) continue;
        const ctx = typeof check.context === 'string' ? check.context.trim() : '';
        if (ctx !== '') seen.add(ctx);
      }
    }
  }
  return [...seen];
}

function collectLatestCheckRuns(pages: unknown[]): Map<string, CheckRunRecord> {
  const latest = new Map<string, CheckRunRecord>();
  for (const page of pages) {
    if (!isObject(page) || !Array.isArray(page.check_runs)) continue;
    for (const entry of page.check_runs) {
      if (!isObject(entry) || typeof entry.name !== 'string' || entry.name === '') continue;
      const record: CheckRunRecord = {
        id: typeof entry.id === 'number' ? entry.id : undefined,
        name: entry.name,
        status: typeof entry.status === 'string' ? entry.status : undefined,
        conclusion: typeof entry.conclusion === 'string' || entry.conclusion === null ? entry.conclusion : undefined,
      };
      const prev = latest.get(record.name);
      if (prev === undefined || (prev.id !== undefined && record.id !== undefined ? record.id >= prev.id : true)) {
        latest.set(record.name, record);
      }
    }
  }
  return latest;
}

function collectLatestStatuses(pages: unknown[]): Map<string, CommitStatusRecord> {
  const latest = new Map<string, CommitStatusRecord>();
  for (const page of pages) {
    if (!isObject(page) || !Array.isArray(page.statuses)) continue;
    for (const entry of page.statuses) {
      if (!isObject(entry) || typeof entry.context !== 'string' || entry.context === '' || typeof entry.state !== 'string') continue;
      const record: CommitStatusRecord = {
        id: typeof entry.id === 'number' ? entry.id : undefined,
        context: entry.context,
        state: entry.state,
      };
      const prev = latest.get(record.context);
      if (prev === undefined || (prev.id !== undefined && record.id !== undefined ? record.id >= prev.id : true)) {
        latest.set(record.context, record);
      }
    }
  }
  return latest;
}

function authorizeStage(io: MergeIo): number {
  const repo = requireRepo(io);
  const eventName = (io.env.GITHUB_EVENT_NAME ?? '').trim();
  const eventPath = (io.env.GITHUB_EVENT_PATH ?? '').trim();
  if (eventPath === '') throw new UsageError('missing GITHUB_EVENT_PATH');

  let rawEvent: unknown;
  try {
    rawEvent = JSON.parse(io.readFile(eventPath));
  } catch (e) {
    throw new InternalError(`cannot read GITHUB_EVENT_PATH ${eventPath}: ${(e as Error).message}`);
  }
  if (!isObject(rawEvent)) throw new InternalError('event payload is not a JSON object');

  let prNumRaw: unknown;
  let hasReadyLabel = false;

  if (eventName === 'pull_request_target') {
    const label = isObject(rawEvent.label) ? rawEvent.label : undefined;
    if (label?.name !== READY_LABEL) return 0;
    const pr = isObject(rawEvent.pull_request) ? rawEvent.pull_request : undefined;
    prNumRaw = pr?.number;
    hasReadyLabel = true;
  } else if (eventName === 'issue_comment') {
    const issue = isObject(rawEvent.issue) ? rawEvent.issue : undefined;
    if (!isObject(issue?.pull_request)) return 0;
    const comment = isObject(rawEvent.comment) ? rawEvent.comment : undefined;
    const body = typeof comment?.body === 'string' ? comment.body : '';
    if (body.trim() !== '/merge') return 0;
    prNumRaw = issue.number;
    hasReadyLabel = Array.isArray(issue.labels) && issue.labels.some((l) => isObject(l) && l.name === READY_LABEL);
  } else {
    throw new UsageError(`unsupported GITHUB_EVENT_NAME: ${JSON.stringify(eventName)}`);
  }

  const prNumber = typeof prNumRaw === 'number' && Number.isInteger(prNumRaw) && prNumRaw > 0 ? String(prNumRaw) : '';
  if (!PR_RE.test(prNumber)) throw new InternalError(`event payload has no valid pull request number: ${JSON.stringify(prNumRaw)}`);

  const sender = isObject(rawEvent.sender) ? rawEvent.sender : undefined;
  const actor = (io.env.GITHUB_ACTOR ?? (typeof sender?.login === 'string' ? sender.login : '')).trim();
  if (actor === '' || actor.includes('/')) throw new UsageError(`missing or invalid GITHUB_ACTOR: ${JSON.stringify(actor)}`);

  // Verify actor holds admin or maintain permission on the repository.
  const permResult = io.runGh(['api', `repos/${repo}/collaborators/${encodeURIComponent(actor)}/permission`]);
  let authorizedActor = false;
  let permNote = `Actor "${actor}" does not hold admin or maintain permission on ${repo}.`;
  if (permResult.status === 0) {
    let parsedPerm: unknown;
    try {
      parsedPerm = JSON.parse(permResult.stdout);
    } catch (e) {
      throw new InternalError(`collaborator permission response is not JSON: ${(e as Error).message}`);
    }
    if (isObject(parsedPerm)) {
      const p = parsedPerm.permission;
      const role = parsedPerm.role_name;
      authorizedActor = p === 'admin' || p === 'maintain' || role === 'admin' || role === 'maintain';
    }
  } else if (isHttp403(permResult)) {
    authorizedActor = false;
    permNote = `Could not verify repository permission for actor "${actor}" (HTTP 403); failing closed.`;
  } else if (isHttp404(permResult)) {
    authorizedActor = false;
  } else {
    const detail = permResult.stderr.trim().split('\n')[0] ?? `exit ${permResult.status}`;
    throw new InternalError(`collaborator permission lookup failed: ${detail}`);
  }

  if (!authorizedActor) {
    if (eventName === 'issue_comment' && !hasReadyLabel) {
      writeGitHubOutputs(io, { authorized: 'false', cleanup: 'false' });
      return 0;
    }
    return blockOutput(io, prNumber, permNote, 'Only a repository maintainer (admin or maintain) may apply ready-to-merge or trigger /merge.');
  }

  // Verify pull request state: open, non-draft, targeting main.
  const prData = ghJson(io, ['api', `repos/${repo}/pulls/${prNumber}`], `GET repos/${repo}/pulls/${prNumber}`);
  if (!isObject(prData)) throw new InternalError(`pull request #${prNumber} response is not an object`);
  const state = typeof prData.state === 'string' ? prData.state : 'unknown';
  if (state !== 'open') {
    return blockOutput(
      io,
      prNumber,
      `Pull request #${prNumber} is ${state}, not open.`,
      'Reopen the pull request or target an open pull request, then re-apply ready-to-merge or comment /merge.',
    );
  }
  if (prData.draft === true) {
    return blockOutput(
      io,
      prNumber,
      `Pull request #${prNumber} is a draft.`,
      'Mark the pull request ready for review, then re-apply ready-to-merge or comment /merge.',
    );
  }
  const base = isObject(prData.base) ? prData.base : undefined;
  const baseRef = typeof base?.ref === 'string' ? base.ref : '';
  if (baseRef !== 'main') {
    return blockOutput(
      io,
      prNumber,
      `Pull request #${prNumber} targets "${baseRef}", not "main".`,
      'Retarget the pull request base branch to main, then re-apply ready-to-merge or comment /merge.',
    );
  }
  const head = isObject(prData.head) ? prData.head : undefined;
  const headSha = typeof head?.sha === 'string' ? head.sha : '';
  if (!SHA_RE.test(headSha)) throw new InternalError(`pull request #${prNumber} has invalid head.sha: ${JSON.stringify(headSha)}`);

  // Verify live required status checks from GET /repos/{owner}/{repo}/rules/branches/main (fail closed if empty).
  const rulesRes = io.runGh(['api', '--paginate', `repos/${repo}/rules/branches/main`]);
  if (rulesRes.status !== 0) {
    const detail = rulesRes.stderr.trim().split('\n')[0] ?? `exit ${rulesRes.status}`;
    throw new InternalError(`GET repos/${repo}/rules/branches/main failed: ${detail}`);
  }
  const requiredContexts = collectRequiredContexts(parsePaginatedJsonValues(rulesRes.stdout, `repos/${repo}/rules/branches/main`));
  if (requiredContexts.length === 0) {
    return blockOutput(
      io,
      prNumber,
      `No required_status_checks rule is active on main (GET /repos/${repo}/rules/branches/main returned none); failing closed.`,
      'Verify the main branch ruleset requires status checks (ci-ok, pr-ok, CodeQL), then re-apply ready-to-merge or comment /merge.',
    );
  }

  const checkRunsRes = io.runGh(['api', '--paginate', `repos/${repo}/commits/${headSha}/check-runs`]);
  if (checkRunsRes.status !== 0) {
    const detail = checkRunsRes.stderr.trim().split('\n')[0] ?? `exit ${checkRunsRes.status}`;
    throw new InternalError(`GET repos/${repo}/commits/${headSha}/check-runs failed: ${detail}`);
  }
  const checkRuns = collectLatestCheckRuns(parsePaginatedJsonValues(checkRunsRes.stdout, `repos/${repo}/commits/${headSha}/check-runs`));

  const statusRes = io.runGh(['api', '--paginate', `repos/${repo}/commits/${headSha}/status`]);
  if (statusRes.status !== 0) {
    const detail = statusRes.stderr.trim().split('\n')[0] ?? `exit ${statusRes.status}`;
    throw new InternalError(`GET repos/${repo}/commits/${headSha}/status failed: ${detail}`);
  }
  const statuses = collectLatestStatuses(parsePaginatedJsonValues(statusRes.stdout, `repos/${repo}/commits/${headSha}/status`));

  const notGreen: string[] = [];
  for (const ctx of requiredContexts) {
    const run = checkRuns.get(ctx);
    const st = statuses.get(ctx);
    const runGreen = run !== undefined && (run.status === undefined || run.status === 'completed') && run.conclusion === 'success';
    const statusGreen = st !== undefined && st.state === 'success';
    if (!runGreen && !statusGreen) {
      let stateDesc = 'missing';
      if (run !== undefined) {
        stateDesc = run.status !== undefined && run.status !== 'completed' ? `pending (${run.status})` : (run.conclusion ?? 'pending');
      } else if (st !== undefined) {
        stateDesc = st.state;
      }
      notGreen.push(`${ctx} (${stateDesc})`);
    }
  }

  if (notGreen.length > 0) {
    return blockOutput(
      io,
      prNumber,
      `Required checks not green on ${headSha.slice(0, 12)}: ${notGreen.join(', ')}.`,
      `Wait for required checks to pass or fix failing checks on ${headSha.slice(0, 12)}, then re-apply ready-to-merge or comment /merge.`,
    );
  }

  writeGitHubOutputs(io, {
    authorized: 'true',
    cleanup: 'false',
    pr_number: prNumber,
    head_sha: headSha,
  });
  return 0;
}

function reportBlockStage(io: MergeIo): number {
  const repo = requireRepo(io);
  const prNumber = requirePrNumber(io);
  const reason = (io.env.MERGE_REASON ?? 'Merge preconditions were not met.').trim();
  const remediation = (io.env.MERGE_REMEDIATION ?? 'Resolve the failing condition, then re-apply ready-to-merge or comment /merge.').trim();

  removeReadyLabel(io, repo, prNumber);
  postComment(io, repo, prNumber, [`Curated merge blocked for #${prNumber}.`, '', `Reason: ${reason}`, `Remediation: ${remediation}`].join('\n'));
  return 0;
}

interface SquashMeta {
  subject: string;
  authorEmail: string;
  head: string;
}

function parseSquashStdout(stdout: string): SquashMeta | undefined {
  let subject = '';
  let authorEmail = '';
  let head = '';
  for (const rawLine of stdout.split('\n')) {
    const line = rawLine.trimEnd();
    if (line.startsWith('subject: ')) subject = line.slice('subject: '.length);
    else if (line.startsWith('author-email: ')) authorEmail = line.slice('author-email: '.length);
    else if (line.startsWith('head: ')) head = line.slice('head: '.length).trim();
  }
  if (subject === '' || !SHA_RE.test(head)) return undefined;
  return { subject, authorEmail, head };
}

function parseErrorMessage(bodyText: string): string {
  try {
    const parsed: unknown = JSON.parse(bodyText);
    if (isObject(parsed) && typeof parsed.message === 'string' && parsed.message.trim() !== '') {
      return parsed.message.trim();
    }
  } catch {
    // fall back to trimmed body snippet
  }
  const snippet = bodyText.trim().slice(0, 200);
  return snippet === '' ? 'no response body' : snippet;
}

function failExecute(io: MergeIo, repo: string, prNumber: string, headline: string, detail: string, remediation: string): number {
  removeReadyLabel(io, repo, prNumber);
  const body = [`Curated merge failed for #${prNumber}: ${headline}`, '', detail, '', `Remediation: ${remediation}`].join('\n');
  try {
    postComment(io, repo, prNumber, body);
  } catch (e) {
    io.err(`${SELF}: ${(e as Error).message}`);
  }
  io.err(`${SELF}: ${headline}\nRemediation: ${remediation}`);
  return 1;
}

async function mintInstallationToken(io: MergeIo, repo: string, appId: string, privateKeyPem: string): Promise<string> {
  let jwt: string;
  try {
    jwt = mintAppJwt(appId, privateKeyPem, io.nowSeconds());
  } catch (e) {
    throw new Error(`failed to sign GitHub App JWT: ${(e as Error).message}`);
  }
  const apiBase = apiBaseOf(io);
  const jwtHeaders: Record<string, string> = {
    Authorization: `Bearer ${jwt}`,
    Accept: 'application/vnd.github+json',
    'X-GitHub-Api-Version': API_VERSION,
    'User-Agent': USER_AGENT,
  };

  const instRes = await io.http({ method: 'GET', url: `${apiBase}/repos/${repo}/installation`, headers: jwtHeaders });
  if (instRes.status < 200 || instRes.status >= 300) {
    throw new Error(`GET /repos/${repo}/installation returned HTTP ${instRes.status}: ${parseErrorMessage(instRes.text)}`);
  }
  let instId: number | undefined;
  try {
    const parsed: unknown = JSON.parse(instRes.text);
    if (isObject(parsed) && typeof parsed.id === 'number' && Number.isInteger(parsed.id) && parsed.id > 0) {
      instId = parsed.id;
    }
  } catch {
    // handled below
  }
  if (instId === undefined) throw new Error(`GET /repos/${repo}/installation returned no valid installation id`);

  const repoName = repo.split('/')[1];
  const tokenRes = await io.http({
    method: 'POST',
    url: `${apiBase}/app/installations/${instId}/access_tokens`,
    headers: { ...jwtHeaders, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      repositories: [repoName],
      permissions: { contents: 'write', pull_requests: 'write' },
    }),
  });
  if (tokenRes.status < 200 || tokenRes.status >= 300) {
    throw new Error(`POST /app/installations/${instId}/access_tokens returned HTTP ${tokenRes.status}: ${parseErrorMessage(tokenRes.text)}`);
  }
  let token = '';
  try {
    const parsed: unknown = JSON.parse(tokenRes.text);
    if (isObject(parsed) && typeof parsed.token === 'string') token = parsed.token;
  } catch {
    // handled below
  }
  if (token === '') throw new Error(`POST /app/installations/${instId}/access_tokens returned no token`);
  return token;
}

async function executeStage(io: MergeIo): Promise<number> {
  const repo = requireRepo(io);
  const prNumber = requirePrNumber(io);
  const expectedHead = (io.env.MERGE_HEAD_SHA ?? '').trim();
  if (!SHA_RE.test(expectedHead)) {
    throw new UsageError(`missing or invalid MERGE_HEAD_SHA: ${JSON.stringify(expectedHead)}`);
  }

  const appId = (io.env.VIEWSESH_APP_ID ?? '').trim();
  const appPrivateKey = (io.env.VIEWSESH_APP_PRIVATE_KEY ?? '').trim();
  if (appId === '' || appPrivateKey === '') {
    removeReadyLabel(io, repo, prNumber);
    postComment(
      io,
      repo,
      prNumber,
      [
        `Curated merge workflow is inactive for #${prNumber}: the GitHub App credentials (\`VIEWSESH_APP_ID\` and \`VIEWSESH_APP_PRIVATE_KEY\`, D7141-122) are not yet configured, so this pull request was not merged.`,
        '',
        'Remediation: merge via GitHub web (`COMMIT_MESSAGES` squash merge) or CLI `attest squash-body` (`npm run attest -- squash-body` + `gh pr merge --squash`), or configure the GitHub App credentials.',
      ].join('\n'),
    );
    io.out(`${SELF}: GitHub App credentials unset; cleaned up ${READY_LABEL} and posted inactive comment for #${prNumber}`);
    return 0;
  }

  const tmpDir = io.makeTempDir();
  const bodyFile = path.join(tmpDir, `pr-${prNumber}-body.txt`);
  try {
    const attestRes = io.runAttest(['squash-body', prNumber, '--body-file', bodyFile, '--author', SQUASH_AUTHOR]);
    if (attestRes.status !== 0) {
      const detail = [attestRes.stdout.trim(), attestRes.stderr.trim()].filter((s) => s !== '').join('\n') || `exit ${attestRes.status}`;
      return failExecute(
        io,
        repo,
        prNumber,
        `attest squash-body exited ${attestRes.status}`,
        detail,
        'Fix or amend offending commits on the pull request branch so every commit passes RFC-0007 trailer rules, then re-apply ready-to-merge or comment /merge.',
      );
    }

    const meta = parseSquashStdout(attestRes.stdout);
    if (meta === undefined) {
      return failExecute(
        io,
        repo,
        prNumber,
        'attest squash-body produced incomplete metadata',
        attestRes.stdout.trim() || 'missing subject or head output',
        'Inspect attest squash-body output, fix any issue on the pull request branch, then re-trigger.',
      );
    }

    if (meta.head.toLowerCase() !== expectedHead.toLowerCase()) {
      return failExecute(
        io,
        repo,
        prNumber,
        'pull request head SHA changed between authorization and merge',
        `Authorized head SHA: ${expectedHead}\nattest squash-body head SHA: ${meta.head}`,
        `Wait for required checks to pass on ${meta.head.slice(0, 12)}, then re-apply ready-to-merge or comment /merge.`,
      );
    }

    let commitMessage: string;
    try {
      commitMessage = io.readFile(bodyFile);
    } catch (e) {
      return failExecute(
        io,
        repo,
        prNumber,
        'could not read squash body file written by attest squash-body',
        (e as Error).message,
        'Re-trigger ready-to-merge or /merge, or merge via CLI attest squash-body.',
      );
    }

    let installationToken: string;
    try {
      installationToken = await mintInstallationToken(io, repo, appId, appPrivateKey);
    } catch (e) {
      return failExecute(
        io,
        repo,
        prNumber,
        'GitHub App installation token minting failed',
        (e as Error).message,
        'Check GitHub App secrets (VIEWSESH_APP_ID, VIEWSESH_APP_PRIVATE_KEY), installation status, or transient GitHub API health, then re-trigger.',
      );
    }

    if (io.env.GITHUB_ACTIONS === 'true') {
      io.out(`::add-mask::${installationToken}`);
    }

    removeReadyLabel(io, repo, prNumber);

    const apiBase = apiBaseOf(io);
    let mergeRes: HttpResponse;
    try {
      mergeRes = await io.http({
        method: 'PUT',
        url: `${apiBase}/repos/${repo}/pulls/${prNumber}/merge`,
        headers: {
          Authorization: `Bearer ${installationToken}`,
          Accept: 'application/vnd.github+json',
          'X-GitHub-Api-Version': API_VERSION,
          'User-Agent': USER_AGENT,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          merge_method: 'squash',
          sha: expectedHead,
          commit_title: meta.subject,
          commit_message: commitMessage,
        }),
      });
    } catch (e) {
      return failExecute(
        io,
        repo,
        prNumber,
        'GitHub REST merge request failed',
        (e as Error).message,
        'Check transient GitHub API health and pull request mergeability, then re-trigger.',
      );
    }

    if (mergeRes.status < 200 || mergeRes.status >= 300) {
      const msg = parseErrorMessage(mergeRes.text);
      return failExecute(
        io,
        repo,
        prNumber,
        `GitHub REST merge API returned HTTP ${mergeRes.status}`,
        `HTTP ${mergeRes.status}: ${msg}`,
        'Resolve merge conflicts, unresolved review threads, ruleset blocks, or head-SHA drift, then re-apply ready-to-merge or comment /merge.',
      );
    }

    io.out(`${SELF}: squash-merged #${prNumber} at ${expectedHead.slice(0, 12)}`);
    return 0;
  } finally {
    try {
      io.removeDir(tmpDir);
    } catch {
      // best-effort temp cleanup
    }
  }
}

const OPTIONS = {
  authorize: { type: 'boolean' },
  'report-block': { type: 'boolean' },
  execute: { type: 'boolean' },
  help: { type: 'boolean', short: 'h' },
} as const;

/** Executes one stage of `ci:merge` (`--authorize`, `--report-block`, `--execute`) and returns the exit code. */
export async function runMerge(argv: string[], io: MergeIo): Promise<number> {
  try {
    let parsed: ReturnType<typeof parseArgs<{ options: typeof OPTIONS; allowPositionals: false; strict: true }>>;
    try {
      parsed = parseArgs({ args: argv, options: OPTIONS, allowPositionals: false, strict: true });
    } catch (e) {
      throw new UsageError((e as Error).message);
    }

    if (parsed.values.help === true) {
      io.out(USAGE);
      return 0;
    }

    const modes = [
      parsed.values.authorize === true ? 'authorize' : undefined,
      parsed.values['report-block'] === true ? 'report-block' : undefined,
      parsed.values.execute === true ? 'execute' : undefined,
    ].filter((m): m is string => m !== undefined);

    if (modes.length !== 1) {
      throw new UsageError(
        modes.length === 0 ? 'specify one stage: --authorize, --report-block, or --execute' : `only one stage may be given (got ${modes.join(', ')})`,
      );
    }

    const mode = modes[0];
    if (mode === 'authorize') return authorizeStage(io);
    if (mode === 'report-block') return reportBlockStage(io);
    return await executeStage(io);
  } catch (e) {
    if (e instanceof UsageError) {
      io.err(`${SELF}: ${e.message}\n\n${USAGE}`);
      return 2;
    }
    io.err(`${SELF}: internal error: ${(e as Error).message}\n${INTERNAL_ERROR_RECOVERY}`);
    return 3;
  }
}

/** Returns a child-process environment without GitHub App credentials. */
export function childEnv(env: NodeJS.ProcessEnv): NodeJS.ProcessEnv {
  const clean: NodeJS.ProcessEnv = {};
  for (const [key, value] of Object.entries(env)) {
    if (key === 'VIEWSESH_APP_ID' || key === 'VIEWSESH_APP_PRIVATE_KEY') continue;
    clean[key] = value;
  }
  return clean;
}

function spawnRun(cmd: string, args: string[], cwd: string, input?: string): ProcResult {
  const r = spawnSync(cmd, args, { cwd, input, env: childEnv(process.env), encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 });
  if (r.error !== undefined) return { status: 127, stdout: '', stderr: `cannot run ${cmd}: ${r.error.message}` };
  if (r.status === null) return { status: 1, stdout: r.stdout ?? '', stderr: `${cmd} ended by signal ${r.signal ?? 'unknown'}` };
  return { status: r.status, stdout: r.stdout ?? '', stderr: r.stderr ?? '' };
}

/** Real process-backed I/O for CLI execution. */
export function processIo(cwd: string = REPO_ROOT): MergeIo {
  const attestCli = path.join(REPO_ROOT, 'tools', 'agent-hooks', 'src', 'attest', 'cli.ts');
  return {
    env: process.env,
    runGh: (args, input) => spawnRun('gh', args, cwd, input),
    runAttest: (args) => spawnRun(process.execPath, [attestCli, ...args], cwd),
    async http(req) {
      const response = await fetch(req.url, {
        method: req.method,
        headers: req.headers,
        body: req.body,
      });
      return { status: response.status, text: await response.text() };
    },
    readFile: (filePath) => fs.readFileSync(filePath, 'utf8'),
    appendFile: (filePath, data) => {
      fs.appendFileSync(filePath, data, 'utf8');
    },
    makeTempDir: () => fs.mkdtempSync(path.join(os.tmpdir(), 'viewsesh-ci-merge-')),
    removeDir: (dirPath) => {
      fs.rmSync(dirPath, { recursive: true, force: true });
    },
    nowSeconds: () => Math.floor(Date.now() / 1000),
    out: (line) => {
      process.stdout.write(`${line}\n`);
    },
    err: (line) => {
      process.stderr.write(`${line}\n`);
    },
  };
}

if (import.meta.main === undefined) {
  process.stderr.write(`${SELF}: needs Node 24.2 or later (import.meta.main); install the Node release in .node-version\n`);
  process.exitCode = 3;
} else if (import.meta.main) {
  process.exitCode = await runMerge(process.argv.slice(2), processIo(process.cwd()));
}
