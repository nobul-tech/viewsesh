// Repo-wide offline and paginated GraphQL GitHub issue auditor
// (`npm run audit:issues [-- --network] [--json] [--open-maintenance-issue]`,
// RFC-0041 REQ-ISS-011, REQ-ISS-014; D1062-001, D2ffd-006).
//
// Default offline mode (runs in `npm run check`): validates REF-0041-02 and
// REF-0041-05 schemas, compiled regex linear-time bounds, and built-in
// synthetic linter fixtures with zero network calls.
//
// Network mode (`--network`, used on demand and by weekly M4): paginates live
// GitHub issues and nested blockedBy/blocking/subIssues/comments connections
// via `gh api graphql` using raw `-f` string variables and `-F` integer vars,
// bounds requests at 30 s with <= 2 retries, runs capped O(V + E) DFS cycle
// detection, checks all 11 REQ-ISS-014 invariants without echoing raw issue
// titles, and optionally opens/updates "Repository maintenance due" via
// `--body-file` with zero due date (D65ce-048).

import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { type IssueLintFinding, lintIssue, loadIssueGovernanceSchemas } from './issue-lint.ts';
import { isMacosMetadata } from './macos-metadata.ts';
import { redactP11, stripAnsiAndT8 } from './p11.ts';

const REPO_ROOT = path.resolve(import.meta.dirname, '..', '..', '..');
const SLUG_SEG_RE = /^[A-Za-z0-9_.-]+$/;
const COMMENT_MARKER = '<!-- viewsesh-issue-lint -->';
const STALE_LINT_MS = 7 * 24 * 60 * 60 * 1000;
const DEFAULT_MAX_GRAPH_NODES = 10_000;
const DEFAULT_MAX_GRAPH_EDGES = 10_000;
const DEFAULT_MAX_PAGES_PER_CONN = 50;
const DEFAULT_RETRY_DELAYS_MS: readonly number[] = [1_000, 3_000];
const GH_TIMEOUT_MS = 30_000;
const SLEEP_BUF = new Int32Array(new SharedArrayBuffer(4));

const MILESTONE_ORDER: Readonly<Record<string, number>> = {
  'v0.0': 0,
  'v0.1': 1,
  'v0.2': 2,
};

const ISSUES_PAGE_QUERY = [
  'query ($owner: String!, $name: String!, $first: Int!, $cursor: String) {',
  'repository(owner: $owner, name: $name) {',
  'issues(first: $first, after: $cursor, orderBy: { field: CREATED_AT, direction: ASC }) {',
  'totalCount pageInfo { hasNextPage endCursor }',
  'nodes {',
  'id number title state body',
  'issueType { name }',
  'milestone { title dueOn }',
  'labels(first: 100) { totalCount nodes { name } }',
  'parent { number state milestone { title dueOn } }',
  'blockedBy(first: 100) { totalCount pageInfo { hasNextPage endCursor } nodes { number state milestone { title dueOn } } }',
  'blocking(first: 100) { totalCount pageInfo { hasNextPage endCursor } nodes { number state milestone { title dueOn } } }',
  'subIssues(first: 100) { totalCount pageInfo { hasNextPage endCursor } nodes { number state milestone { title dueOn } } }',
  'comments(first: 100) { totalCount nodes { id updatedAt author { login } body } pageInfo { hasNextPage endCursor } }',
  '} } } }',
].join(' ');

const NESTED_QUERIES: Readonly<Record<'blockedBy' | 'blocking' | 'subIssues' | 'comments', string>> = {
  blockedBy: [
    'query ($id: ID!, $first: Int!, $cursor: String) {',
    'node(id: $id) { ... on Issue {',
    'blockedBy(first: $first, after: $cursor) { totalCount pageInfo { hasNextPage endCursor } nodes { number state milestone { title dueOn } } }',
    '} } }',
  ].join(' '),
  blocking: [
    'query ($id: ID!, $first: Int!, $cursor: String) {',
    'node(id: $id) { ... on Issue {',
    'blocking(first: $first, after: $cursor) { totalCount pageInfo { hasNextPage endCursor } nodes { number state milestone { title dueOn } } }',
    '} } }',
  ].join(' '),
  subIssues: [
    'query ($id: ID!, $first: Int!, $cursor: String) {',
    'node(id: $id) { ... on Issue {',
    'subIssues(first: $first, after: $cursor) { totalCount pageInfo { hasNextPage endCursor } nodes { number state milestone { title dueOn } } }',
    '} } }',
  ].join(' '),
  comments: [
    'query ($id: ID!, $first: Int!, $cursor: String) {',
    'node(id: $id) { ... on Issue {',
    'comments(first: $first, after: $cursor) { totalCount nodes { id updatedAt author { login } body } pageInfo { hasNextPage endCursor } }',
    '} } }',
  ].join(' '),
};

const USAGE = `Usage: npm run audit:issues [-- [--network] [--json] [--open-maintenance-issue] [--repo <owner/name>] [--root <dir>]]

Offline mode (default): validates REF-0041-02 and REF-0041-05 schemas, compiled
regex linear bounds, and synthetic issue-lint fixtures.

Network mode (--network): paginates live GitHub issues via GraphQL and checks
all 11 RFC-0041 REQ-ISS-014 invariants without echoing raw untrusted titles.

Options:
  --network                 Query live GitHub issues via gh api graphql
  --json                    Emit schemaVersion 1 JSON on stdout
  --open-maintenance-issue  Create or update "Repository maintenance due" on findings
  --repo <owner/name>       Repository slug (defaults to git origin remote)
  --root <dir>              Repository root directory
  --help, -h                Print this help text

Exit codes: 0 clean, 1 audit finding(s), 2 usage error, 3 API/internal error.
`;

export interface AuditIssuesResult {
  schemaVersion: 1;
  status: 'pass' | 'fail';
  exitCode: number;
  findings: IssueLintFinding[];
}

export interface GhExecResult {
  status: number | null;
  stdout: string;
  stderr: string;
  error?: Error;
}

interface LinkedRef {
  number: number;
  state: string;
  milestone: string | null;
  milestoneDueOn: string | null;
}

interface CommentRecord {
  id: string;
  updatedAt: string;
  authorLogin: string;
  body: string;
}

interface LoadedIssue {
  id: string;
  number: number;
  state: string;
  isMaintenanceIssue: boolean;
  body: string;
  type: string | null;
  milestone: string | null;
  milestoneDueOn: string | null;
  labels: string[];
  parent: LinkedRef | null;
  blockedBy: LinkedRef[];
  blocking: LinkedRef[];
  subIssues: LinkedRef[];
  comments: CommentRecord[];
}

const isObj = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);

function syncSleepMs(ms: number): void {
  if (ms > 0) Atomics.wait(SLEEP_BUF, 0, 0, ms);
}

function isValidRepoSlug(repo: string): boolean {
  const parts = repo.split('/');
  return parts.length === 2 && parts.every((seg) => seg.length > 0 && seg !== '.' && seg !== '..' && SLUG_SEG_RE.test(seg));
}

function normalizeSlug(rawPath: string): string | null {
  let s = rawPath;
  while (s.startsWith('/')) s = s.slice(1);
  while (s.endsWith('/')) s = s.slice(0, -1);
  if (s.endsWith('.git')) s = s.slice(0, -4);
  return isValidRepoSlug(s) ? s : null;
}

function parseGitRemoteRepo(remoteUrl: string): string | null {
  const t = remoteUrl.trim();
  if (t === '') return null;
  if (t.startsWith('https://') || t.startsWith('http://') || t.startsWith('ssh://')) {
    try {
      const u = new URL(t);
      return u.hostname.toLowerCase() === 'github.com' ? normalizeSlug(u.pathname) : null;
    } catch {
      return null;
    }
  }
  const at = t.indexOf('@');
  const colon = at > 0 ? t.indexOf(':', at + 1) : -1;
  if (at > 0 && colon > at + 1 && SLUG_SEG_RE.test(t.slice(0, at)) && t.slice(at + 1, colon).toLowerCase() === 'github.com') {
    return normalizeSlug(t.slice(colon + 1));
  }
  return null;
}

function resolveOriginRepo(cwd: string): string {
  const env = Object.fromEntries(Object.entries(process.env).filter(([k]) => !/^GIT_/i.test(k)));
  const res = spawnSync('git', ['remote', 'get-url', 'origin'], { cwd, env, encoding: 'utf8' });
  if (res.error !== undefined || res.status !== 0) {
    const detail = res.error !== undefined ? res.error.message : (res.stderr || res.stdout || '').trim();
    throw new Error(`Could not resolve origin remote via git (${detail}); pass --repo <owner/name>.`);
  }
  const slug = parseGitRemoteRepo(res.stdout ?? '');
  if (slug === null) throw new Error(`Origin remote "${(res.stdout ?? '').trim()}" is not a GitHub repository; pass --repo <owner/name>.`);
  return slug;
}

function quoteWinCmdArg(arg: string): string {
  return `"${arg.replace(/(\\*)"/g, '$1$1\\"').replace(/(\\+)$/, '$1$1')}"`;
}

function resolveWinGhPath(): string {
  const pathEntry = Object.entries(process.env).find(([k, v]) => k.toLowerCase() === 'path' && typeof v === 'string' && v.length > 0);
  const pathVal = pathEntry?.[1] ?? '';
  const exts = ['gh.exe', 'gh.com', 'gh.cmd', 'gh.bat'];
  for (const rawDir of pathVal.split(path.delimiter)) {
    const dir = rawDir.trim().replace(/^"+|"+$/g, '');
    if (dir === '') continue;
    for (const ext of exts) {
      const candidate = path.join(dir, ext);
      try {
        if (fs.existsSync(candidate) && fs.statSync(candidate).isFile()) return candidate;
      } catch {
        // Skip inaccessible PATH entries during gh binary discovery.
      }
    }
  }
  return 'gh';
}

function defaultExecGh(args: readonly string[]): GhExecResult {
  const opts = {
    encoding: 'utf8' as const,
    maxBuffer: 32 * 1024 * 1024,
    timeout: GH_TIMEOUT_MS,
    shell: false,
  };
  if (process.platform === 'win32') {
    const resolved = resolveWinGhPath();
    const lower = resolved.toLowerCase();
    if (lower.endsWith('.cmd') || lower.endsWith('.bat')) {
      const cmdLine = `"${[resolved, ...args].map(quoteWinCmdArg).join(' ')}"`;
      const res = spawnSync(process.env.ComSpec ?? 'cmd.exe', ['/d', '/s', '/c', cmdLine], {
        ...opts,
        windowsVerbatimArguments: true,
      });
      return { status: res.status, stdout: res.stdout ?? '', stderr: res.stderr ?? '', error: res.error };
    }
    const res = spawnSync(resolved, [...args], opts);
    return { status: res.status, stdout: res.stdout ?? '', stderr: res.stderr ?? '', error: res.error };
  }
  const res = spawnSync('gh', [...args], opts);
  return {
    status: res.status,
    stdout: res.stdout ?? '',
    stderr: res.stderr ?? '',
    error: res.error,
  };
}

function makeFinding(found: string, fix: string, retest: string, issueNumber?: number, ruleId = 'ISS-GRP-001'): IssueLintFinding {
  return issueNumber !== undefined
    ? { ruleId, severity: 'error', line: null, found, fix, retest, issueNumber }
    : { ruleId, severity: 'error', line: null, found, fix, retest };
}

// ------------------------------------------------------------------ Offline audit (REQ-ISS-011)

/** Validates REF-0041-02/REF-0041-05 schemas, compiled regex bounds, and built-in synthetic fixtures offline. */
export function runOfflineAudit(root: string): AuditIssuesResult {
  const findings: IssueLintFinding[] = [];
  const retest = 'npm run audit:issues';

  let schemas: ReturnType<typeof loadIssueGovernanceSchemas>;
  try {
    schemas = loadIssueGovernanceSchemas(root);
  } catch (e) {
    const safeMsg = redactP11(e instanceof Error ? e.message : String(e)).slice(0, 300);
    findings.push(
      makeFinding(
        `Invalid issue governance schema under docs/engineering/rfcs/0041-github-issue-governance-reference.md: ${safeMsg}`,
        'Owner: repo-check maintainer. Fix: repair REF-0041-02/REF-0041-05 JSON blocks and .github/settings.json.',
        retest,
        undefined,
        'ISS-SYN-001',
      ),
    );
    return { schemaVersion: 1, status: 'fail', exitCode: 1, findings };
  }

  // 1) Verify compiled REF-0041-05 regex linear-time bounds on bounded synthetic stress probes.
  const probes: Array<[string, RegExp, string]> = [
    ['bannedHeadingPatterns[0]', new RegExp(schemas.ref004105.taskHeadings.bannedHeadingPatterns[0] ?? '^$'), `## Session a${' '.repeat(16_384)}x`],
    ['quarantinedArtifactPattern', new RegExp(schemas.ref004105.quarantinedArtifactPattern, 'gi'), '357-'.repeat(4_096)],
    ['dodForkPatterns[1]', new RegExp(schemas.ref004105.dodForkPatterns[1] ?? '^$', 'i'), `${'or record '.repeat(1_600)}done.`],
  ];
  for (const [label, re, sample] of probes) {
    const start = performance.now();
    re.lastIndex = 0;
    re.test(sample);
    const elapsed = performance.now() - start;
    if (elapsed > 50) {
      findings.push(
        makeFinding(
          `Compiled regex ${label} exceeded 50 ms linear-time bound (${elapsed.toFixed(1)} ms).`,
          'Owner: repo-check maintainer. Fix: replace catastrophic regex quantifier in REF-0041-05.',
          retest,
          undefined,
          'ISS-SYN-001',
        ),
      );
    }
  }

  // 2) Built-in synthetic fixture self-checks across key profiles and negative controls.
  const validTaskBody = [
    'Condensed: Verify offline issue governance schemas and synthetic linter fixtures pass cleanly.',
    '',
    '## Problem',
    '',
    'Offline audit verifies that schema loading and synthetic task linting stay healthy inside npm run check.',
    '',
    '## Specifications and features',
    '',
    '- **RFCs and requirements:** `RFC-0041` (`REQ-ISS-011`)',
    '',
    '## Definition of done',
    '',
    '- [ ] Synthetic offline audit fixtures pass with zero false positives.',
    '',
    'Agent-Session: ses_synthetic00000000000001',
  ].join('\n');

  const taskRes = lintIssue({
    mode: 'create',
    root,
    type: 'Task',
    milestone: schemas.ref004105.activeOperationalMilestone,
    title: 'governance: synthetic offline audit task',
    body: validTaskBody,
    requireAgentSession: true,
  });
  if (taskRes.status !== 'pass') {
    findings.push(
      makeFinding(
        `Built-in synthetic valid Task fixture failed unexpectedly (${taskRes.findings.map((f) => f.ruleId).join(', ')}).`,
        'Owner: repo-check maintainer. Fix: reconcile REF-0041-05 with tools/repo-check/src/issue-lint.ts.',
        retest,
        undefined,
        'ISS-SYN-001',
      ),
    );
  }

  const extRes = lintIssue({
    mode: 'actions',
    root,
    authorAssociation: 'NONE',
    authorLogin: 'external-synthetic',
    type: 'Bug',
    title: 'Synthetic external bug report',
    body: 'When opening a synthetic directory, the button stays disabled without feedback.',
    issueNumber: schemas.ref004105.issueSchemaCutover + 10,
    action: 'opened',
  });
  if (extRes.profile !== 1 || extRes.status !== 'pass') {
    findings.push(
      makeFinding(
        `Built-in synthetic external contributor fixture failed (profile=${extRes.profile}, status=${extRes.status}).`,
        'Owner: repo-check maintainer. Fix: verify Profile 1 classification in tools/repo-check/src/issue-lint.ts.',
        retest,
        undefined,
        'ISS-SYN-001',
      ),
    );
  }

  const negRes = lintIssue({
    mode: 'create',
    root,
    type: 'Task',
    milestone: schemas.ref004105.activeOperationalMilestone,
    labels: ['rfi'],
    title: 'governance: synthetic negative control',
    body: `${validTaskBody}\nBlocked by: #424\nDue date: 2027-01-10\n`,
  });
  const negRules = new Set(negRes.findings.map((f) => f.ruleId));
  if (negRes.status !== 'fail' || !negRules.has('ISS-META-003') || !negRules.has('ISS-DEP-001') || !negRules.has('ISS-DUE-001')) {
    findings.push(
      makeFinding(
        `Built-in negative control missed expected rules (got: ${[...negRules].join(', ') || 'none'}).`,
        'Owner: repo-check maintainer. Fix: restore ISS-META-003, ISS-DEP-001, and ISS-DUE-001 enforcement.',
        retest,
        undefined,
        'ISS-SYN-001',
      ),
    );
  }

  const syntheticEmail = ['syn' + 'user', 'exam' + 'ple.io'].join('@');
  const p11Res = lintIssue({
    mode: 'create',
    root,
    type: 'Task',
    milestone: schemas.ref004105.activeOperationalMilestone,
    title: 'governance: synthetic p11 control',
    body: `${validTaskBody}\n\`\`\`\n${syntheticEmail}\n\`\`\`\n`,
  });
  if (p11Res.status !== 'fail' || !p11Res.findings.some((f) => f.ruleId === 'ISS-P11-001') || JSON.stringify(p11Res.findings).includes(syntheticEmail)) {
    findings.push(
      makeFinding(
        'Built-in Step 1 ISS-P11-001 negative control failed or echoed disallowed text.',
        'Owner: repo-check maintainer. Fix: verify zero-echo Step 1 P11 enforcement in tools/repo-check/src/issue-lint.ts.',
        retest,
        undefined,
        'ISS-P11-001',
      ),
    );
  }

  return {
    schemaVersion: 1,
    status: findings.length === 0 ? 'pass' : 'fail',
    exitCode: findings.length === 0 ? 0 : 1,
    findings,
  };
}

// ------------------------------------------------------------------ Network audit (REQ-ISS-014)

function execGraphQlWithRetry(
  args: readonly string[],
  execGh: (args: readonly string[]) => GhExecResult,
  retryDelaysMs: readonly number[],
): { ok: true; data: Record<string, unknown> } | { ok: false; detail: string } {
  let lastDetail = 'unknown GraphQL failure';
  for (let attempt = 0; attempt <= retryDelaysMs.length; attempt += 1) {
    const res = execGh(args);
    if (res.error === undefined && res.status === 0) {
      try {
        const parsed: unknown = JSON.parse(res.stdout);
        if (isObj(parsed) && isObj(parsed.data)) {
          return { ok: true, data: parsed.data };
        }
        if (isObj(parsed) && Array.isArray(parsed.errors) && parsed.errors.length > 0) {
          const first = parsed.errors[0];
          lastDetail = isObj(first) && typeof first.message === 'string' ? first.message : 'GraphQL errors returned';
        } else {
          lastDetail = 'GraphQL response missing data object';
        }
      } catch (e) {
        lastDetail = `invalid JSON: ${e instanceof Error ? e.message : String(e)}`;
      }
    } else {
      lastDetail = res.error !== undefined ? res.error.message : res.stderr.trim() || `gh exited ${String(res.status ?? 1)}`;
    }

    if (attempt < retryDelaysMs.length) {
      syncSleepMs(retryDelaysMs[attempt]);
    }
  }
  return { ok: false, detail: stripAnsiAndT8(lastDetail).slice(0, 240) };
}

function parseLinkedRef(raw: unknown): LinkedRef | null {
  if (!isObj(raw)) return null;
  if (typeof raw.number !== 'number' || !Number.isInteger(raw.number) || raw.number <= 0) return null;
  const ms = isObj(raw.milestone) ? raw.milestone : null;
  return {
    number: raw.number,
    state: typeof raw.state === 'string' ? raw.state : 'OPEN',
    milestone: typeof ms?.title === 'string' ? ms.title : null,
    milestoneDueOn: typeof ms?.dueOn === 'string' ? ms.dueOn : null,
  };
}

function parseCommentRecord(raw: unknown): CommentRecord | null {
  if (!isObj(raw)) return null;
  return {
    id: typeof raw.id === 'string' ? raw.id : '',
    updatedAt: typeof raw.updatedAt === 'string' ? raw.updatedAt : '',
    authorLogin: isObj(raw.author) && typeof raw.author.login === 'string' ? raw.author.login : '',
    body: typeof raw.body === 'string' ? raw.body : '',
  };
}

function paginateNestedConnection<T>(
  issueId: string,
  issueNumber: number,
  connName: 'blockedBy' | 'blocking' | 'subIssues' | 'comments',
  initialConn: unknown,
  mapper: (raw: unknown) => T | null,
  maxPagesPerConn: number,
  execGh: (args: readonly string[]) => GhExecResult,
  retryDelaysMs: readonly number[],
  findings: IssueLintFinding[],
): { ok: true; items: T[] } | { ok: false; detail: string } {
  const items: T[] = [];
  if (initialConn === null || initialConn === undefined) return { ok: true, items };
  if (!isObj(initialConn)) {
    findings.push(
      makeFinding(
        `REQ-HRN-071: issue #${issueNumber} ${connName} GraphQL connection is malformed (non-object).`,
        'Owner: repo-check maintainer. Fix: inspect nested GraphQL connection payload shape and parser handling.',
        'npm run audit:issues -- --network',
        issueNumber,
      ),
    );
    return { ok: true, items };
  }

  let nonArrayNodesPages = 0;
  let malformedNodes = 0;

  const pushNodes = (connObj: Record<string, unknown>): void => {
    if (!Array.isArray(connObj.nodes)) {
      nonArrayNodesPages += 1;
      return;
    }
    for (const node of connObj.nodes) {
      const mapped = mapper(node);
      if (mapped !== null) items.push(mapped);
      else malformedNodes += 1;
    }
  };

  pushNodes(initialConn);
  const rawTotalCount = typeof initialConn.totalCount === 'number' && Number.isFinite(initialConn.totalCount) ? initialConn.totalCount : null;
  const totalCount = rawTotalCount ?? items.length;
  let pageInfo = isObj(initialConn.pageInfo) ? initialConn.pageInfo : null;
  let hasNextPage = pageInfo?.hasNextPage === true;
  let endCursor = typeof pageInfo?.endCursor === 'string' && pageInfo.endCursor !== '' ? pageInfo.endCursor : null;
  let pagesLoaded = 1;

  while (hasNextPage && endCursor !== null && pagesLoaded < maxPagesPerConn) {
    const args = [
      'api',
      'graphql',
      '-H',
      'GraphQL-Features: sub_issues,issue_types',
      '-f',
      `id=${issueId}`,
      '-F',
      'first=100',
      '-f',
      `cursor=${endCursor}`,
      '-f',
      `query=${NESTED_QUERIES[connName]}`,
    ];
    const pageRes = execGraphQlWithRetry(args, execGh, retryDelaysMs);
    if (!pageRes.ok) return { ok: false, detail: pageRes.detail };
    const nodeObj = isObj(pageRes.data.node) ? pageRes.data.node : null;
    const nextConn = nodeObj !== null && isObj(nodeObj[connName]) ? (nodeObj[connName] as Record<string, unknown>) : null;
    if (nextConn === null) break;
    pushNodes(nextConn);
    pageInfo = isObj(nextConn.pageInfo) ? nextConn.pageInfo : null;
    hasNextPage = pageInfo?.hasNextPage === true;
    endCursor = typeof pageInfo?.endCursor === 'string' && pageInfo.endCursor !== '' ? pageInfo.endCursor : null;
    pagesLoaded += 1;
  }

  if (nonArrayNodesPages > 0) {
    findings.push(
      makeFinding(
        `REQ-HRN-071: issue #${issueNumber} ${connName} GraphQL connection returned non-array nodes field (${nonArrayNodesPages} page(s)).`,
        'Owner: repo-check maintainer. Fix: inspect nested GraphQL connection payload shape and parser handling.',
        'npm run audit:issues -- --network',
        issueNumber,
      ),
    );
  }

  if (malformedNodes > 0) {
    findings.push(
      makeFinding(
        `REQ-HRN-071: skipped ${malformedNodes} malformed issue #${issueNumber} ${connName} node(s) in GraphQL response.`,
        'Owner: repo-check maintainer. Fix: inspect nested GraphQL payload shape and parser handling.',
        'npm run audit:issues -- --network',
        issueNumber,
      ),
    );
  }

  if (hasNextPage) {
    findings.push(
      makeFinding(
        `REQ-HRN-071: issue #${issueNumber} ${connName} connection truncated (${items.length}/${totalCount} loaded after ${pagesLoaded} page(s)).`,
        'Owner: repo-check maintainer. Fix: inspect pagination page limits and nested connection size.',
        'npm run audit:issues -- --network',
        issueNumber,
      ),
    );
  } else if (rawTotalCount !== null && items.length < rawTotalCount) {
    findings.push(
      makeFinding(
        `REQ-HRN-071: issue #${issueNumber} ${connName} connection shortfall (${items.length}/${rawTotalCount} loaded with hasNextPage=false).`,
        'Owner: repo-check maintainer. Fix: inspect nested GraphQL pagination and totalCount consistency.',
        'npm run audit:issues -- --network',
        issueNumber,
      ),
    );
  }

  return { ok: true, items };
}

function detectDependencyCycles(issues: readonly LoadedIssue[], maxGraphNodes: number, maxGraphEdges: number, findings: IssueLintFinding[]): void {
  const adj = new Map<number, Set<number>>();
  for (const issue of issues) {
    if (!adj.has(issue.number)) adj.set(issue.number, new Set());
    for (const b of issue.blockedBy) {
      adj.get(issue.number)?.add(b.number);
      if (!adj.has(b.number)) adj.set(b.number, new Set());
    }
    for (const b of issue.blocking) {
      if (!adj.has(b.number)) adj.set(b.number, new Set());
      adj.get(b.number)?.add(issue.number);
    }
  }

  const nodeCount = adj.size;
  let edgeCount = 0;
  for (const targets of adj.values()) edgeCount += targets.size;

  if (nodeCount > maxGraphNodes || edgeCount > maxGraphEdges) {
    findings.push(
      makeFinding(
        `Dependency graph cap overflow: ${nodeCount} nodes / ${edgeCount} edges exceeds 10,000 cap (configured ${maxGraphNodes}/${maxGraphEdges}).`,
        'Owner: repo-check maintainer. Fix: triage backlog size and review graph DFS bounds.',
        'npm run audit:issues -- --network',
      ),
    );
    return;
  }

  const color = new Map<number, 0 | 1 | 2>();
  const reportedCycles = new Set<string>();
  const sortedNodes = [...adj.keys()].sort((a, b) => a - b);

  for (const start of sortedNodes) {
    if ((color.get(start) ?? 0) !== 0) continue;

    // Iterative DFS stack: each frame holds current node and sorted neighbor list + index.
    const pathNodes: number[] = [start];
    const pathIndex = new Map<number, number>([[start, 0]]);
    const stack: Array<{ node: number; neighbors: number[]; idx: number }> = [
      { node: start, neighbors: [...(adj.get(start) ?? [])].sort((a, b) => a - b), idx: 0 },
    ];
    color.set(start, 1);

    while (stack.length > 0) {
      const top = stack[stack.length - 1];
      if (top.idx < top.neighbors.length) {
        const next = top.neighbors[top.idx];
        top.idx += 1;
        const c = color.get(next) ?? 0;
        if (c === 0) {
          color.set(next, 1);
          pathIndex.set(next, pathNodes.length);
          pathNodes.push(next);
          stack.push({ node: next, neighbors: [...(adj.get(next) ?? [])].sort((a, b) => a - b), idx: 0 });
        } else if (c === 1) {
          const cycleStartIdx = pathIndex.get(next);
          if (cycleStartIdx !== undefined) {
            const rawCycle = pathNodes.slice(cycleStartIdx);
            let minIdx = 0;
            for (let k = 1; k < rawCycle.length; k += 1) {
              if (rawCycle[k] < rawCycle[minIdx]) minIdx = k;
            }
            const canonical = [...rawCycle.slice(minIdx), ...rawCycle.slice(0, minIdx)];
            const key = canonical.join('->');
            if (!reportedCycles.has(key)) {
              reportedCycles.add(key);
              const chain = `${canonical.map((n) => `#${n}`).join(' -> ')} -> #${canonical[0]}`;
              findings.push(
                makeFinding(
                  `Dependency cycle detected: ${chain}.`,
                  'Owner: session commander. Fix: break the cycle via gh issue edit --remove-blocked-by.',
                  'npm run audit:issues -- --network',
                  canonical[0],
                ),
              );
            }
          }
        }
      } else {
        color.set(top.node, 2);
        pathNodes.pop();
        pathIndex.delete(top.node);
        stack.pop();
      }
    }
  }
}

function stripFencesForLinkScan(body: string): string {
  const lines = body.replace(/\r\n/g, '\n').split('\n');
  const out: string[] = [];
  let fenceChar: '`' | '~' | null = null;
  let fenceLen = 0;
  for (const line of lines) {
    if (fenceChar === null) {
      const m = /^[ ]{0,3}(`{3,}|~{3,})(.*)$/.exec(line);
      if (m !== null && (m[1][0] === '~' || !m[2].includes('`'))) {
        fenceChar = m[1][0] as '`' | '~';
        fenceLen = m[1].length;
        continue;
      }
      out.push(line);
    } else {
      const closeRe = fenceChar === '`' ? /^[ ]{0,3}(`{3,})[ \t]*$/ : /^[ ]{0,3}(~{3,})[ \t]*$/;
      const cm = closeRe.exec(line);
      if (cm !== null && cm[1].length >= fenceLen) {
        fenceChar = null;
        fenceLen = 0;
      }
    }
  }
  return out.join('\n');
}

function upsertMaintenanceIssue(
  repo: string,
  milestone: string,
  nowMs: number,
  findings: IssueLintFinding[],
  existingIssueNumber: number | undefined,
  execGh: (args: readonly string[]) => GhExecResult,
): void {
  const dateStr = new Date(nowMs).toISOString().slice(0, 10);
  const lines: string[] = [
    `Audit-Date: ${dateStr}`,
    `Findings-Count: ${findings.length}`,
    'Action: Resolve the listed GitHub issue governance invariants and rerun npm run audit:issues -- --network.',
    'Owner: session commander',
    '',
    '### Findings',
    '',
  ];
  for (const f of findings) {
    const prefix = f.issueNumber !== undefined ? `#${f.issueNumber}` : 'repo';
    lines.push(`- ${prefix}: ${redactP11(f.found)}`);
  }
  const body = `${lines.join('\n')}\n`;

  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'viewsesh-maint-'));
  const bodyFile = path.join(tmpDir, 'maintenance-body.md');
  try {
    fs.writeFileSync(bodyFile, body, 'utf8');
    const ghArgs =
      existingIssueNumber !== undefined
        ? ['issue', 'edit', String(existingIssueNumber), '--repo', repo, '--body-file', bodyFile]
        : [
            'issue',
            'create',
            '--repo',
            repo,
            '--type',
            'Task',
            '--milestone',
            milestone,
            '--label',
            'automated',
            '--title',
            'Repository maintenance due',
            '--body-file',
            bodyFile,
          ];
    const res = execGh(ghArgs);
    if (res.error !== undefined || res.status !== 0) {
      const detail = stripAnsiAndT8(res.error !== undefined ? res.error.message : res.stderr.trim() || `exit ${String(res.status ?? 1)}`).slice(0, 240);
      findings.push(
        makeFinding(
          `Failed to ${existingIssueNumber !== undefined ? `update #${existingIssueNumber}` : 'open'} "Repository maintenance due" via gh (${detail}).`,
          'Owner: session commander. Fix: verify gh auth and issues: write permission, then retry maintenance issue sync.',
          'npm run audit:issues -- --network --open-maintenance-issue',
          existingIssueNumber,
        ),
      );
    }
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true, maxRetries: 5 });
  }
}

/** Runs paginated GraphQL live audit covering all 11 REQ-ISS-014 invariants (zero raw untrusted titles). */
export function runNetworkAudit(opts: {
  repo: string;
  root: string;
  execGh?: (args: readonly string[]) => GhExecResult;
  nowMs?: number;
  openMaintenanceIssue?: boolean;
  maxGraphNodes?: number;
  maxGraphEdges?: number;
  maxPagesPerConn?: number;
  retryDelaysMs?: readonly number[];
}): AuditIssuesResult {
  const retest = 'npm run audit:issues -- --network';
  const findings: IssueLintFinding[] = [];

  if (!isValidRepoSlug(opts.repo)) {
    findings.push(makeFinding(`Invalid repository slug "${stripAnsiAndT8(opts.repo)}".`, 'Owner: session commander. Fix: pass --repo <owner/name>.', retest));
    return { schemaVersion: 1, status: 'fail', exitCode: 2, findings };
  }

  let schemas: ReturnType<typeof loadIssueGovernanceSchemas>;
  try {
    schemas = loadIssueGovernanceSchemas(opts.root);
  } catch (e) {
    const safeMsg = redactP11(e instanceof Error ? e.message : String(e)).slice(0, 300);
    findings.push(
      makeFinding(
        `Failed to load REF-0041-05 schema (${safeMsg}).`,
        'Owner: repo-check maintainer. Fix: repair REF-0041-05 in docs/engineering/rfcs/0041-github-issue-governance-reference.md.',
        retest,
      ),
    );
    return { schemaVersion: 1, status: 'fail', exitCode: 3, findings };
  }

  const execGh = opts.execGh ?? defaultExecGh;
  const nowMs = opts.nowMs ?? Date.now();
  const maxGraphNodes = opts.maxGraphNodes ?? DEFAULT_MAX_GRAPH_NODES;
  const maxGraphEdges = opts.maxGraphEdges ?? DEFAULT_MAX_GRAPH_EDGES;
  const maxPagesPerConn = opts.maxPagesPerConn ?? DEFAULT_MAX_PAGES_PER_CONN;
  const retryDelaysMs = opts.retryDelaysMs ?? DEFAULT_RETRY_DELAYS_MS;
  const [owner, name] = opts.repo.split('/');

  // 1) Paginate top-level repository issues (first: 100) + nested connections.
  const loadedIssues: LoadedIssue[] = [];
  let cursor: string | null = null;
  let hasNextPage = true;
  let topPages = 0;
  let rawTopTotalCount: number | null = null;
  let nonArrayTopNodesPages = 0;
  let malformedIssueNodes = 0;

  while (hasNextPage && topPages < maxPagesPerConn) {
    const args: string[] = [
      'api',
      'graphql',
      '-H',
      'GraphQL-Features: sub_issues,issue_types',
      '-f',
      `owner=${owner}`,
      '-f',
      `name=${name}`,
      '-F',
      'first=100',
    ];
    if (cursor !== null) args.push('-f', `cursor=${cursor}`);
    args.push('-f', `query=${ISSUES_PAGE_QUERY}`);

    const pageRes = execGraphQlWithRetry(args, execGh, retryDelaysMs);
    if (!pageRes.ok) {
      findings.push(
        makeFinding(
          `GitHub GraphQL request exhausted retries: ${pageRes.detail}.`,
          'Owner: session commander. Fix: verify transient GitHub API availability or gh auth and retry triage.',
          retest,
        ),
      );
      return { schemaVersion: 1, status: 'fail', exitCode: 3, findings };
    }

    const repoObj = isObj(pageRes.data.repository) ? pageRes.data.repository : null;
    const issuesConn = repoObj !== null && isObj(repoObj.issues) ? repoObj.issues : null;
    if (issuesConn === null) {
      findings.push(
        makeFinding(
          'GitHub GraphQL response missing repository.issues connection.',
          'Owner: session commander. Fix: verify --repo slug and gh auth scopes.',
          retest,
        ),
      );
      return { schemaVersion: 1, status: 'fail', exitCode: 3, findings };
    }

    if (typeof issuesConn.totalCount === 'number' && Number.isFinite(issuesConn.totalCount)) {
      rawTopTotalCount = issuesConn.totalCount;
    }
    let rawNodes: unknown[] = [];
    if (!Array.isArray(issuesConn.nodes)) {
      nonArrayTopNodesPages += 1;
    } else {
      rawNodes = issuesConn.nodes;
    }

    for (const raw of rawNodes) {
      if (!isObj(raw) || typeof raw.number !== 'number' || !Number.isInteger(raw.number) || raw.number <= 0) {
        malformedIssueNodes += 1;
        continue;
      }
      const issueId = typeof raw.id === 'string' ? raw.id : `I_${raw.number}`;
      const issueNum = raw.number;

      const blockedByRes = paginateNestedConnection(
        issueId,
        issueNum,
        'blockedBy',
        raw.blockedBy,
        parseLinkedRef,
        maxPagesPerConn,
        execGh,
        retryDelaysMs,
        findings,
      );
      if (!blockedByRes.ok) {
        findings.push(
          makeFinding(
            `GitHub GraphQL blockedBy pagination failed for #${issueNum}: ${blockedByRes.detail}.`,
            'Owner: session commander. Fix: verify transient GitHub API availability and retry triage.',
            retest,
            issueNum,
          ),
        );
        return { schemaVersion: 1, status: 'fail', exitCode: 3, findings };
      }

      const blockingRes = paginateNestedConnection(
        issueId,
        issueNum,
        'blocking',
        raw.blocking,
        parseLinkedRef,
        maxPagesPerConn,
        execGh,
        retryDelaysMs,
        findings,
      );
      if (!blockingRes.ok) {
        findings.push(
          makeFinding(
            `GitHub GraphQL blocking pagination failed for #${issueNum}: ${blockingRes.detail}.`,
            'Owner: session commander. Fix: verify transient GitHub API availability and retry triage.',
            retest,
            issueNum,
          ),
        );
        return { schemaVersion: 1, status: 'fail', exitCode: 3, findings };
      }

      const subIssuesRes = paginateNestedConnection(
        issueId,
        issueNum,
        'subIssues',
        raw.subIssues,
        parseLinkedRef,
        maxPagesPerConn,
        execGh,
        retryDelaysMs,
        findings,
      );
      if (!subIssuesRes.ok) {
        findings.push(
          makeFinding(
            `GitHub GraphQL subIssues pagination failed for #${issueNum}: ${subIssuesRes.detail}.`,
            'Owner: session commander. Fix: verify transient GitHub API availability and retry triage.',
            retest,
            issueNum,
          ),
        );
        return { schemaVersion: 1, status: 'fail', exitCode: 3, findings };
      }

      const commentsRes = paginateNestedConnection(
        issueId,
        issueNum,
        'comments',
        raw.comments,
        parseCommentRecord,
        maxPagesPerConn,
        execGh,
        retryDelaysMs,
        findings,
      );
      if (!commentsRes.ok) {
        findings.push(
          makeFinding(
            `GitHub GraphQL comments pagination failed for #${issueNum}: ${commentsRes.detail}.`,
            'Owner: session commander. Fix: verify transient GitHub API availability and retry triage.',
            retest,
            issueNum,
          ),
        );
        return { schemaVersion: 1, status: 'fail', exitCode: 3, findings };
      }

      const typeObj = isObj(raw.issueType) ? raw.issueType : null;
      const msObj = isObj(raw.milestone) ? raw.milestone : null;
      const labelsObj = isObj(raw.labels) ? raw.labels : null;
      if (raw.labels !== null && raw.labels !== undefined && labelsObj === null) {
        findings.push(
          makeFinding(
            `REQ-HRN-071: issue #${issueNum} labels GraphQL connection is malformed (non-object).`,
            'Owner: repo-check maintainer. Fix: inspect labels GraphQL payload shape and parser handling.',
            retest,
            issueNum,
          ),
        );
      } else if (labelsObj !== null && labelsObj.nodes !== undefined && !Array.isArray(labelsObj.nodes)) {
        findings.push(
          makeFinding(
            `REQ-HRN-071: issue #${issueNum} labels.nodes GraphQL field is non-array.`,
            'Owner: repo-check maintainer. Fix: inspect labels GraphQL payload shape and parser handling.',
            retest,
            issueNum,
          ),
        );
      }
      const rawLabelNodes = labelsObj !== null && Array.isArray(labelsObj.nodes) ? labelsObj.nodes : [];
      const labelsTotalCount =
        labelsObj !== null && typeof labelsObj.totalCount === 'number' && Number.isFinite(labelsObj.totalCount) ? labelsObj.totalCount : rawLabelNodes.length;
      const labels: string[] = [];
      let malformedLabelNodes = 0;
      for (const l of rawLabelNodes) {
        if (isObj(l) && typeof l.name === 'string' && l.name !== '') {
          labels.push(l.name);
        } else {
          malformedLabelNodes += 1;
        }
      }
      if (labelsTotalCount > rawLabelNodes.length) {
        findings.push(
          makeFinding(
            `REQ-HRN-071: issue #${issueNum} labels connection truncated (${rawLabelNodes.length}/${labelsTotalCount} loaded).`,
            'Owner: repo-check maintainer. Fix: inspect label count on the issue or add cursor pagination for labels.',
            retest,
            issueNum,
          ),
        );
      }
      if (malformedLabelNodes > 0) {
        findings.push(
          makeFinding(
            `REQ-HRN-071: skipped ${malformedLabelNodes} malformed issue #${issueNum} label node(s) in GraphQL response.`,
            'Owner: repo-check maintainer. Fix: inspect labels GraphQL payload shape and parser handling.',
            retest,
            issueNum,
          ),
        );
      }

      const parsedParent = parseLinkedRef(raw.parent);
      if (raw.parent !== null && raw.parent !== undefined && parsedParent === null) {
        findings.push(
          makeFinding(
            `REQ-HRN-071: skipped malformed parent reference on issue #${issueNum} in GraphQL response.`,
            'Owner: repo-check maintainer. Fix: inspect parent GraphQL payload shape and parser handling.',
            retest,
            issueNum,
          ),
        );
      }

      loadedIssues.push({
        id: issueId,
        number: issueNum,
        state: typeof raw.state === 'string' ? raw.state : 'OPEN',
        isMaintenanceIssue: raw.title === 'Repository maintenance due',
        body: typeof raw.body === 'string' ? raw.body : '',
        type: typeof typeObj?.name === 'string' ? typeObj.name : null,
        milestone: typeof msObj?.title === 'string' ? msObj.title : null,
        milestoneDueOn: typeof msObj?.dueOn === 'string' ? msObj.dueOn : null,
        labels,
        parent: parsedParent,
        blockedBy: blockedByRes.items,
        blocking: blockingRes.items,
        subIssues: subIssuesRes.items,
        comments: commentsRes.items,
      });
    }

    const pageInfo = isObj(issuesConn.pageInfo) ? issuesConn.pageInfo : null;
    hasNextPage = pageInfo?.hasNextPage === true;
    cursor = typeof pageInfo?.endCursor === 'string' && pageInfo.endCursor !== '' ? pageInfo.endCursor : null;
    topPages += 1;
    if (hasNextPage && cursor === null) break;
  }

  if (nonArrayTopNodesPages > 0) {
    findings.push(
      makeFinding(
        `REQ-HRN-071: repository.issues.nodes GraphQL field is non-array (${nonArrayTopNodesPages} page(s)).`,
        'Owner: repo-check maintainer. Fix: inspect repository.issues GraphQL payload shape and parser handling.',
        retest,
      ),
    );
  }

  if (hasNextPage) {
    const topTotalCount = rawTopTotalCount ?? loadedIssues.length;
    findings.push(
      makeFinding(
        `REQ-HRN-071: top-level issues connection truncated (${loadedIssues.length}/${topTotalCount} loaded after ${topPages} page(s)).`,
        'Owner: repo-check maintainer. Fix: inspect pagination bounds for repository.issues.',
        retest,
      ),
    );
  } else if (rawTopTotalCount !== null && loadedIssues.length < rawTopTotalCount) {
    findings.push(
      makeFinding(
        `REQ-HRN-071: top-level issues connection shortfall (${loadedIssues.length}/${rawTopTotalCount} loaded with hasNextPage=false).`,
        'Owner: repo-check maintainer. Fix: inspect repository.issues pagination and totalCount consistency.',
        retest,
      ),
    );
  }

  if (malformedIssueNodes > 0) {
    findings.push(
      makeFinding(
        `REQ-HRN-071: skipped ${malformedIssueNodes} malformed issue node(s) in repository.issues GraphQL response.`,
        'Owner: repo-check maintainer. Fix: inspect repository.issues GraphQL payload shape and parser handling.',
        retest,
      ),
    );
  }

  // 2) Evaluate all 11 REQ-ISS-014 invariants (strictly zero raw untrusted titles!).
  const issueByNum = new Map<number, LoadedIssue>();
  for (const issue of loadedIssues) issueByNum.set(issue.number, issue);

  const validTypes = new Set(schemas.ref004105.issueTypes);
  const validMilestones = new Set(schemas.ref004105.milestones);
  const trustedBots = new Set(schemas.ref004105.trustedBots);
  const closedParentOpenChildSeen = new Set<string>();

  // Invariant 3: Dependency cycles (capped O(V + E) DFS).
  detectDependencyCycles(loadedIssues, maxGraphNodes, maxGraphEdges, findings);

  for (const issue of loadedIssues) {
    const isOpen = issue.state === 'OPEN';

    if (isOpen) {
      // Invariant 1: missing/invalid type or milestone
      if (issue.type === null || !validTypes.has(issue.type)) {
        findings.push(
          makeFinding(
            `Open issue #${issue.number} lacks a valid issue type (expected Task, Bug, or Feature).`,
            `Owner: session commander. Fix: run gh issue edit ${issue.number} --type Task.`,
            retest,
            issue.number,
          ),
        );
      }
      if (issue.milestone === null || !validMilestones.has(issue.milestone)) {
        findings.push(
          makeFinding(
            `Open issue #${issue.number} lacks a valid milestone (expected v0.0, v0.1, or v0.2).`,
            `Owner: session commander. Fix: run gh issue edit ${issue.number} --milestone ${schemas.ref004105.activeOperationalMilestone}.`,
            retest,
            issue.number,
          ),
        );
      }

      // Invariant 2: open issue blocked by closed issue
      for (const b of issue.blockedBy) {
        const bState = issueByNum.get(b.number)?.state ?? b.state;
        if (bState === 'CLOSED') {
          findings.push(
            makeFinding(
              `Open issue #${issue.number} is blocked by closed issue #${b.number}.`,
              `Owner: session commander. Fix: remove stale blocker #${b.number} via gh issue edit ${issue.number} --remove-blocked-by ${b.number}.`,
              retest,
              issue.number,
            ),
          );
        }
      }

      // Invariant 4: child blocked by its own parent
      if (issue.parent !== null && issue.blockedBy.some((b) => b.number === issue.parent?.number)) {
        findings.push(
          makeFinding(
            `Child issue #${issue.number} is blocked by its own parent #${issue.parent.number}.`,
            `Owner: session commander. Fix: remove circular parent blocker via gh issue edit ${issue.number} --remove-blocked-by ${issue.parent.number}.`,
            retest,
            issue.number,
          ),
        );
      }

      // Invariant 5a: child/parent milestone inversion (child must be <= parent)
      if (issue.parent !== null) {
        const childRank = issue.milestone !== null ? MILESTONE_ORDER[issue.milestone] : undefined;
        const parentMs = issueByNum.get(issue.parent.number)?.milestone ?? issue.parent.milestone;
        const parentRank = parentMs !== null ? MILESTONE_ORDER[parentMs] : undefined;
        if (childRank !== undefined && parentRank !== undefined && childRank > parentRank) {
          findings.push(
            makeFinding(
              `Milestone inversion: child #${issue.number} (${issue.milestone}) targets a later milestone than parent #${issue.parent.number} (${parentMs}).`,
              `Owner: session commander. Fix: align child #${issue.number} and parent #${issue.parent.number} milestones.`,
              retest,
              issue.number,
            ),
          );
        }
      }

      // Invariant 5b: blocker milestone inversion (blocker must be <= blocked issue)
      const myRank = issue.milestone !== null ? MILESTONE_ORDER[issue.milestone] : undefined;
      if (myRank !== undefined) {
        for (const b of issue.blockedBy) {
          const bMs = issueByNum.get(b.number)?.milestone ?? b.milestone;
          const bRank = bMs !== null ? MILESTONE_ORDER[bMs] : undefined;
          if (bRank !== undefined && bRank > myRank) {
            findings.push(
              makeFinding(
                `Milestone inversion: issue #${issue.number} (${issue.milestone}) is blocked by later-milestone issue #${b.number} (${bMs}).`,
                `Owner: session commander. Fix: align blocker #${b.number} and blocked #${issue.number} milestones.`,
                retest,
                issue.number,
              ),
            );
          }
        }
      }

      // Invariant 6 (via child.parent): closed parent with open child
      if (issue.parent !== null) {
        const parentState = issueByNum.get(issue.parent.number)?.state ?? issue.parent.state;
        const pairKey = `${issue.parent.number}:${issue.number}`;
        if (parentState === 'CLOSED' && !closedParentOpenChildSeen.has(pairKey)) {
          closedParentOpenChildSeen.add(pairKey);
          findings.push(
            makeFinding(
              `Closed parent #${issue.parent.number} still has open child #${issue.number}.`,
              `Owner: session commander. Fix: reopen parent #${issue.parent.number}, reparent, or close child #${issue.number}.`,
              retest,
              issue.parent.number,
            ),
          );
        }
      }

      // Invariant 7: non-null milestone.dueOn
      if (issue.milestoneDueOn !== null && issue.milestoneDueOn !== '') {
        findings.push(
          makeFinding(
            `Open issue #${issue.number} milestone "${issue.milestone ?? ''}" has non-null milestone.dueOn (${issue.milestoneDueOn}).`,
            'Owner: session commander. Fix: clear milestone dueOn in GitHub milestone settings (D65ce-048).',
            retest,
            issue.number,
          ),
        );
      }

      // Invariant 8: retirable quarantined/superseded hold whose blockers all closed
      const isQuarantined = issue.labels.includes('quarantined');
      const isSuperseded = issue.labels.includes('superseded');
      if ((isQuarantined || isSuperseded) && issue.blockedBy.length > 0) {
        const allBlockersClosed = issue.blockedBy.every((b) => (issueByNum.get(b.number)?.state ?? b.state) === 'CLOSED');
        if (allBlockersClosed) {
          findings.push(
            makeFinding(
              `Retirable ${isQuarantined ? 'quarantined' : 'superseded'} hold #${issue.number}: all native blockers are closed.`,
              `Owner: session commander. Fix: close retired hold #${issue.number} as not_planned after verifying trigger completion.`,
              retest,
              issue.number,
            ),
          );
        }
      }

      // Invariant 9b: open issue linking nonexistent docs/plans/ path (outside fenced code blocks)
      const seenPlanLinks = new Set<string>();
      const bodyForLinks = stripFencesForLinkScan(issue.body);
      for (const m of bodyForLinks.matchAll(/\bdocs\/plans\/[A-Za-z0-9._/-]+\.md\b/g)) {
        const relPlan = m[0];
        if (seenPlanLinks.has(relPlan) || relPlan.includes('..')) continue;
        seenPlanLinks.add(relPlan);
        const absPlan = path.join(opts.root, ...relPlan.split('/'));
        if (!fs.existsSync(absPlan)) {
          findings.push(
            makeFinding(
              `Open issue #${issue.number} links nonexistent plan path ${relPlan}.`,
              `Owner: session commander. Fix: update or remove the broken plan link in issue #${issue.number}.`,
              retest,
              issue.number,
            ),
          );
        }
      }

      // Invariant 10: stray open --label rfi
      if (issue.labels.includes('rfi')) {
        findings.push(
          makeFinding(
            `Open issue #${issue.number} carries retired label "rfi" (D2ffd-006).`,
            `Owner: session commander. Fix: remove label "rfi" from #${issue.number} and resolve open questions in session.`,
            retest,
            issue.number,
          ),
        );
      }

      // Invariant 11: stale <!-- viewsesh-issue-lint --> status: fail comment (> 7 days) from a trusted bot
      for (const c of issue.comments) {
        if (!trustedBots.has(c.authorLogin)) continue;
        if (!c.body.includes(COMMENT_MARKER)) continue;
        if (!/status:\s*fail\b/i.test(c.body)) continue;
        const updatedMs = Date.parse(c.updatedAt);
        if (Number.isFinite(updatedMs) && nowMs - updatedMs > STALE_LINT_MS) {
          findings.push(
            makeFinding(
              `Open issue #${issue.number} has a stale viewsesh-issue-lint status: fail comment (> 7 days old).`,
              `Owner: session commander. Fix: remediate lint violations on #${issue.number} and re-run checks.`,
              retest,
              issue.number,
            ),
          );
          break;
        }
      }
    } else {
      // Invariant 6 (via closed parent's subIssues): closed parent with open child
      for (const child of issue.subIssues) {
        const childState = issueByNum.get(child.number)?.state ?? child.state;
        const pairKey = `${issue.number}:${child.number}`;
        if (childState === 'OPEN' && !closedParentOpenChildSeen.has(pairKey)) {
          closedParentOpenChildSeen.add(pairKey);
          findings.push(
            makeFinding(
              `Closed parent #${issue.number} still has open child #${child.number}.`,
              `Owner: session commander. Fix: reopen parent #${issue.number}, reparent, or close child #${child.number}.`,
              retest,
              issue.number,
            ),
          );
        }
      }
    }
  }

  // Invariant 9a: active docs/plans/<n>-*.md outside completed/ whose #<n> is CLOSED
  const plansDir = path.join(opts.root, 'docs', 'plans');
  if (fs.existsSync(plansDir)) {
    for (const entry of fs.readdirSync(plansDir).sort()) {
      if (isMacosMetadata(entry) || entry === 'completed') continue;
      const m = /^(\d+)-.+\.md$/.exec(entry);
      if (m === null) continue;
      const planIssueNum = Number(m[1]);
      if (issueByNum.get(planIssueNum)?.state === 'CLOSED') {
        findings.push(
          makeFinding(
            `Stale plan anchor docs/plans/${entry}: issue #${planIssueNum} is CLOSED.`,
            `Owner: session commander. Fix: archive docs/plans/${entry} under docs/plans/completed/.`,
            retest,
            planIssueNum,
          ),
        );
      }
    }
  }

  if (opts.openMaintenanceIssue === true && findings.length > 0) {
    const existingMaint = loadedIssues.find((i) => i.state === 'OPEN' && i.isMaintenanceIssue && i.labels.includes('automated'));
    upsertMaintenanceIssue(opts.repo, schemas.ref004105.activeOperationalMilestone, nowMs, findings, existingMaint?.number, execGh);
  }

  return {
    schemaVersion: 1,
    status: findings.length === 0 ? 'pass' : 'fail',
    exitCode: findings.length === 0 ? 0 : 1,
    findings,
  };
}

// ------------------------------------------------------------------ CLI

function formatHumanFindings(findings: readonly IssueLintFinding[]): string {
  const lines: string[] = [];
  for (const f of findings) {
    const num = f.issueNumber !== undefined ? ` #${f.issueNumber}` : '';
    lines.push(`[${f.severity.toUpperCase()}] ${f.ruleId}${num}`);
    lines.push(`  Found: ${redactP11(f.found)}`);
    lines.push(`  Fix: ${redactP11(f.fix)}`);
    lines.push(`  Retest: ${f.retest}`);
  }
  return `${lines.join('\n')}\n`;
}

export function runCli(
  argv: readonly string[],
  deps?: {
    io?: { stdout?: (s: string) => void; stderr?: (s: string) => void };
    execGh?: (args: readonly string[]) => GhExecResult;
    resolveRepo?: (cwd: string) => string;
    nowMs?: number;
    cwd?: string;
  },
): number {
  const out = deps?.io?.stdout ?? ((s: string) => process.stdout.write(s));
  const err = deps?.io?.stderr ?? ((s: string) => process.stderr.write(s));

  let network = false;
  let jsonMode = false;
  let openMaintenanceIssue = false;
  let repo: string | undefined;
  let root = REPO_ROOT;

  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === '--help' || arg === '-h') {
      out(USAGE);
      return 0;
    }
    if (arg === '--network') {
      network = true;
    } else if (arg === '--json') {
      jsonMode = true;
    } else if (arg === '--open-maintenance-issue') {
      openMaintenanceIssue = true;
    } else if (arg === '--repo') {
      const val = argv[++i];
      if (val === undefined || val === '') {
        err(`audit:issues: --repo requires <owner/name>.\n\n${USAGE}`);
        return 2;
      }
      repo = val;
    } else if (arg === '--root') {
      const val = argv[++i];
      if (val === undefined || val === '') {
        err(`audit:issues: --root requires a directory path.\n\n${USAGE}`);
        return 2;
      }
      root = path.resolve(val);
    } else {
      err(`audit:issues: unknown option "${arg}".\n\n${USAGE}`);
      return 2;
    }
  }

  let result: AuditIssuesResult;
  if (network) {
    let resolvedRepo: string;
    try {
      resolvedRepo = repo ?? (deps?.resolveRepo ?? resolveOriginRepo)(deps?.cwd ?? process.cwd());
    } catch (e) {
      err(`audit:issues: ${stripAnsiAndT8(e instanceof Error ? e.message : String(e))}\n`);
      return 2;
    }
    result = runNetworkAudit({
      repo: resolvedRepo,
      root,
      execGh: deps?.execGh,
      nowMs: deps?.nowMs,
      openMaintenanceIssue,
    });
  } else {
    result = runOfflineAudit(root);
  }

  if (jsonMode) {
    out(`${JSON.stringify({ schemaVersion: result.schemaVersion, status: result.status, findings: result.findings }, null, 2)}\n`);
  } else if (result.findings.length > 0) {
    err(formatHumanFindings(result.findings));
  } else {
    out(`audit:issues: OK (${network ? 'network' : 'offline'})\n`);
  }

  return result.exitCode;
}

if (process.argv[1] !== undefined && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    process.exitCode = runCli(process.argv.slice(2));
  } catch (e) {
    const safeMsg = redactP11(e instanceof Error ? e.message : String(e)).slice(0, 300);
    process.stderr.write(
      `audit:issues: internal error in tools/repo-check (${safeMsg}). Owner: repo-check maintainer. Fix: inspect tools/repo-check/src/audit-issues.ts. Retest: npm run check.\n`,
    );
    process.exitCode = 3;
  }
}
