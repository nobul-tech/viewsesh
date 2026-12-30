// Observe-mode gate validation and decision review CLI (RFC-0005 REQ-HRN-263; legacy gate checks tracked in #254; D40ff-008, D7141-029).
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { parseArgs } from 'node:util';

export type GateName = 'test-first' | 'mutation';
export type GateMode = 'observe' | 'enforce';
export type GateTrigger = 'feature-prs' | 'nightly-runs';
export type GateDecisionConfig = { since: string; trigger: GateTrigger; threshold: number };
export type ParsedGateModes = { modes: Record<GateName, GateMode>; decisions: Partial<Record<GateName, GateDecisionConfig>> };
export type ValidationResult = { ok: boolean; errors: string[]; parsed?: ParsedGateModes };
export type CountedEvent = { id: string; label: string; date?: string };
export type LocalLogSummary = { total: number; allow: number; bypass: number; deny: number };
export type GitExecResult = { status: number; stdout: string; stderr: string };
export type GitHubIssue = { number: number; title: string; state?: string; createdAt?: string };
type RunStrKey = 'name' | 'status' | 'head_branch' | 'head_sha' | 'created_at' | 'updated_at';
export type WorkflowRunRecord = { id: number | string; conclusion?: string | null } & Partial<Record<RunStrKey, string>>;
type EvalMeta = { localLog?: LocalLogSummary; issueAction?: 'opened' | 'commented' | 'none'; issueNumber?: number };
export type GateEvaluation = GateDecisionConfig & { gate: GateName; mode: GateMode; count: number; due: boolean; items: CountedEvent[] } & EvalMeta;
type IoDeps = {
  now?: () => Date;
  execGit?: (root: string, args: string[]) => GitExecResult;
  execGh?: (root: string, args: string[]) => GitExecResult;
  maxIssuePages?: number;
  stdout?: (s: string) => void;
  stderr?: (s: string) => void;
};
type GhWriteDeps = { createIssue?: (r: string, t: string, b: string) => number; commentIssue?: (r: string, n: number, b: string) => void };
type GhReadDeps = { listMutationRuns?: (r: string, s: string | null) => WorkflowRunRecord[]; listOpenIssues?: (r: string, t: string) => GitHubIssue[] };
export type ReviewDeps = IoDeps & GhReadDeps & GhWriteDeps;

const [REPO_ROOT, GATES] = [path.resolve(import.meta.dirname, '..', '..', '..'), ['test-first', 'mutation'] as const];
const REF_0041_REL = path.join('docs', 'engineering', 'rfcs', '0041-github-issue-governance-reference.md');
const DEFAULT_MAX_ISSUE_PAGES = 50;
const OPEN_ISSUES_QUERY =
  'query ($owner: String!, $name: String!, $first: Int!, $endCursor: String) { repository(owner: $owner, name: $name) { issues(first: $first, after: $endCursor, states: [OPEN], orderBy: { field: CREATED_AT, direction: ASC }) { totalCount pageInfo { hasNextPage endCursor } nodes { number title state createdAt } } } }';
const WIN_GH_EXTS = ['.exe', '.com', '.cmd', '.bat'] as const;
const WIN_BATCH_RE = /\.(cmd|bat)$/i;
const quoteWinCmdArg = (arg: string): string => `"${arg.replace(/(\\*)"/g, '$1$1\\"').replace(/(\\+)$/, '$1$1')}"`;
function resolveWindowsGh(): string {
  const pathVal = Object.entries(process.env).find(([k]) => k.toUpperCase() === 'PATH')?.[1] ?? '';
  for (const rawDir of pathVal.split(path.delimiter)) {
    const dir = rawDir.trim().replace(/^"+|"+$/g, '');
    if (dir === '') continue;
    for (const ext of WIN_GH_EXTS) {
      const candidate = path.join(dir, `gh${ext}`);
      try {
        if (fs.existsSync(candidate) && fs.statSync(candidate).isFile()) return candidate;
      } catch {
        // Skip inaccessible PATH entries and continue searching.
      }
    }
  }
  return 'gh';
}
const [TRIGGERS, FEAT_RE, HEX_SHA_RE] = [new Set<string>(['feature-prs', 'nightly-runs']), /^feat(?:\([^)]+\))?!?:/, /^[0-9a-f]{7,64}$/i];
const CLEAN_ENV = Object.fromEntries(Object.entries(process.env).filter(([k]) => !k.startsWith('GIT_')));
const USAGE = 'Usage: node tools/agent-gates/src/review.ts [--root <dir>] [--issues] [--main-ref <ref>] [--json] [--help]\n';
const isRec = (v: unknown): v is Record<string, unknown> => v !== null && typeof v === 'object' && !Array.isArray(v);
const errMsg = (e: unknown): string => (e instanceof Error ? e.message : String(e));
const runTs = (r: WorkflowRunRecord): string => r.created_at ?? r.updated_at ?? '';
const parseMs = (s?: string | null): number => (s ? Date.parse(s) : Number.NaN);
const fmtLog = (l: LocalLogSummary, sep: string): string => `total${sep}${l.total},allow${sep}${l.allow},bypass${sep}${l.bypass},deny${sep}${l.deny}`;
const emit = <T>(fn: (s: string) => void, msg: string, ret: T): T => {
  fn(msg);
  return ret;
};
function runCmd(bin: string, args: string[], cwd?: string, env?: NodeJS.ProcessEnv): GitExecResult {
  const r = spawnSync(bin, args, { cwd, env, encoding: 'utf8', maxBuffer: 1 << 24 });
  return { status: r.error ? 1 : (r.status ?? 1), stdout: r.stdout ?? '', stderr: r.error ? r.error.message : (r.stderr ?? '') };
}
const defaultExecGit = (root: string, args: string[]): GitExecResult => runCmd('git', ['-C', root, ...args], undefined, CLEAN_ENV);
function defaultExecGh(root: string, args: string[]): GitExecResult {
  const baseOpts = { cwd: root, encoding: 'utf8' as const, maxBuffer: 1 << 24, shell: false as const };
  let r: { status: number | null; stdout: string | null; stderr: string | null; error?: Error };
  if (process.platform === 'win32') {
    const resolved = resolveWindowsGh();
    r = WIN_BATCH_RE.test(resolved)
      ? spawnSync(process.env.ComSpec || 'cmd.exe', ['/d', '/s', '/c', `"${[resolved, ...args].map(quoteWinCmdArg).join(' ')}"`], {
          ...baseOpts,
          windowsVerbatimArguments: true,
        })
      : spawnSync(resolved, [...args], baseOpts);
  } else {
    r = spawnSync('gh', [...args], baseOpts);
  }
  return { status: r.error ? 1 : (r.status ?? 1), stdout: r.stdout ?? '', stderr: r.error ? r.error.message : (r.stderr ?? '') };
}
function ghOrThrow(root: string, args: string[], label: string, execGh: (root: string, args: string[]) => GitExecResult): string {
  const r = execGh(root, args);
  if (r.status !== 0) throw new Error(`gh ${label} failed: ${r.stderr.trim()}`);
  return r.stdout;
}
export function loadActiveOperationalMilestone(root: string): string {
  const candidate = path.join(root, REF_0041_REL);
  const refPath = fs.existsSync(candidate) ? candidate : path.join(REPO_ROOT, REF_0041_REL);
  if (!fs.existsSync(refPath)) throw new Error(`Missing ${REF_0041_REL} at ${refPath}`);
  const lines = fs.readFileSync(refPath, 'utf8').replace(/\r\n/g, '\n').split('\n');
  const start = lines.findIndex((l) => /^##[ \t]+REF-0041-05\s*$/.test(l));
  if (start < 0) throw new Error(`Missing ## REF-0041-05 in ${refPath}`);
  const nextH2 = lines.findIndex((l, i) => i > start && /^##[ \t]+/.test(l));
  const end = nextH2 < 0 ? lines.length : nextH2;
  const open = lines.findIndex((l, i) => i > start && i < end && /^```json\s*$/.test(l));
  if (open < 0) throw new Error(`Missing json code block under REF-0041-05 in ${refPath}`);
  const close = lines.findIndex((l, i) => i > open && i < end && /^```\s*$/.test(l));
  if (close < 0) throw new Error(`Unclosed json code block under REF-0041-05 in ${refPath}`);
  const parsed: unknown = JSON.parse(lines.slice(open + 1, close).join('\n'));
  if (!isRec(parsed) || typeof parsed.activeOperationalMilestone !== 'string' || parsed.activeOperationalMilestone.trim() === '') {
    throw new Error(`Missing or malformed activeOperationalMilestone in REF-0041-05 (${refPath})`);
  }
  return parsed.activeOperationalMilestone.trim();
}
function withTempBodyFile<T>(body: string, fn: (bodyFile: string) => T): T {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'viewsesh-gates-body-'));
  const bodyFile = path.join(tmpDir, 'issue-body.md');
  try {
    fs.writeFileSync(bodyFile, body, 'utf8');
    return fn(bodyFile);
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true, maxRetries: 5 });
  }
}
function defaultListOpenIssues(root: string, execGh: NonNullable<ReviewDeps['execGh']>, errOut: (s: string) => void, maxPages: number): GitHubIssue[] {
  const out: GitHubIssue[] = [];
  let cursor: string | null = null;
  for (let page = 0; page < maxPages; page += 1) {
    const args = ['api', 'graphql', '-F', 'owner={owner}', '-F', 'name={repo}', '-F', 'first=100', '-f', `query=${OPEN_ISSUES_QUERY}`];
    if (cursor !== null) args.push('-f', `endCursor=${cursor}`);
    const parsed: unknown = JSON.parse(ghOrThrow(root, args, 'graphql issues', execGh));
    const dataObj = isRec(parsed) && isRec(parsed.data) ? parsed.data : null;
    const repoObj = dataObj !== null && isRec(dataObj.repository) ? dataObj.repository : null;
    const conn = repoObj !== null ? repoObj.issues : undefined;
    if (!isRec(conn)) {
      errOut(
        'gates:review: REQ-HRN-071 missing or malformed repository.issues in GraphQL response. Owner: session commander. Fix: inspect GraphQL repository.issues payload and rerun npm run gates:review.\n',
      );
      break;
    }
    if (!Array.isArray(conn.nodes)) {
      errOut(
        'gates:review: REQ-HRN-071 non-array repository.issues.nodes in GraphQL response. Owner: session commander. Fix: inspect GraphQL repository.issues.nodes payload and rerun npm run gates:review.\n',
      );
      break;
    }
    for (const node of conn.nodes) out.push(node as GitHubIssue);
    const pageInfo = isRec(conn.pageInfo) ? conn.pageInfo : null;
    const hasNext = pageInfo?.hasNextPage === true;
    const nextCursor = typeof pageInfo?.endCursor === 'string' && pageInfo.endCursor !== '' ? pageInfo.endCursor : null;
    if (!hasNext) {
      if (typeof conn.totalCount === 'number' && Number.isFinite(conn.totalCount) && out.length < conn.totalCount) {
        errOut(
          `gates:review: REQ-HRN-071 open issues shortfall at ${out.length}/${conn.totalCount} (hasNextPage=false). Owner: session commander. Fix: inspect GraphQL pagination and totalCount consistency, then rerun npm run gates:review.\n`,
        );
      }
      break;
    }
    if (nextCursor === null) {
      const total = typeof conn.totalCount === 'number' ? conn.totalCount : out.length;
      errOut(
        `gates:review: REQ-HRN-071 truncated open issues at ${out.length}/${total} (missing endCursor with hasNextPage=true). Owner: session commander. Fix: inspect GraphQL pagination cursor and rerun npm run gates:review.\n`,
      );
      break;
    }
    cursor = nextCursor;
    if (page === maxPages - 1) {
      const total = typeof conn.totalCount === 'number' ? conn.totalCount : out.length;
      errOut(
        `gates:review: REQ-HRN-071 truncated open issues at ${out.length}/${total} (maxPages=${maxPages}). Owner: session commander. Fix: inspect pagination cap and rerun npm run gates:review.\n`,
      );
    }
  }
  return out;
}
function resolveMainRef(root: string, req: string | undefined, git: NonNullable<ReviewDeps['execGit']>): string {
  if (req?.trim()) return req.trim();
  const [o, m] = ['origin/main', 'main'].map((r) => git(root, ['rev-parse', '--verify', `${r}^{commit}`]).status === 0);
  if (o && m) return git(root, ['merge-base', '--is-ancestor', 'main', 'origin/main']).status === 0 ? 'origin/main' : 'main';
  return o ? 'origin/main' : m ? 'main' : 'HEAD';
}
export function validateGateModes(root: string, rawConfig: unknown, opts?: { execGit?: ReviewDeps['execGit']; mainRef?: string }): ValidationResult {
  if (!isRec(rawConfig)) return { ok: false, errors: ['REQ-HRN-262 agents/gate-modes.json: expected JSON object. Restore agents/gate-modes.json.'] };
  const [execGit, errors] = [opts?.execGit ?? defaultExecGit, [] as string[]];
  const [modes, decisions] = [{} as Record<GateName, GateMode>, {} as Partial<Record<GateName, GateDecisionConfig>>];
  const [bad, mainRef] = [(m: string) => errors.push(`REQ-HRN-262 ${m}`), resolveMainRef(root, opts?.mainRef, execGit)];
  for (const gate of GATES) {
    const mode = rawConfig[gate];
    if (mode !== 'observe' && mode !== 'enforce') bad(`${gate}: invalid mode ${JSON.stringify(mode)}. Set "observe" or "enforce" in agents/gate-modes.json.`);
    else if (mode === 'enforce') modes[gate] = mode;
    else {
      modes[gate] = mode;
      const entry = isRec(rawConfig.decisions) && isRec(rawConfig.decisions[gate]) ? rawConfig.decisions[gate] : undefined;
      if (!entry) bad(`${gate}: missing decisions.${gate}. Add "since" and "decide-after" in agents/gate-modes.json.`);
      else {
        const since = typeof entry.since === 'string' ? entry.since.trim() : '';
        const sinceOk = HEX_SHA_RE.test(since) && execGit(root, ['merge-base', '--is-ancestor', since, mainRef]).status === 0;
        if (!sinceOk) bad(`${gate}: invalid or non-ancestor "since" on ${mainRef}. Update decisions.${gate}.since in agents/gate-modes.json.`);
        const da = isRec(entry['decide-after']) ? Object.entries(entry['decide-after']) : [];
        if (da.length !== 1) bad(`${gate}: missing or invalid "decide-after". Set one trigger in agents/gate-modes.json.`);
        else if (!TRIGGERS.has(da[0][0])) bad(`${gate}: unknown trigger "${da[0][0]}". Use "feature-prs" or "nightly-runs" in agents/gate-modes.json.`);
        else if (!Number.isInteger(da[0][1]) || (da[0][1] as number) <= 0) bad(`${gate}: invalid count ${String(da[0][1])}. Set a positive integer.`);
        else if (sinceOk) decisions[gate] = { since, trigger: da[0][0] as GateTrigger, threshold: da[0][1] as number };
      }
    }
  }
  return errors.length === 0 ? { ok: true, errors, parsed: { modes, decisions } } : { ok: false, errors };
}
export function summarizeTestFirstLog(root: string, opts?: { execGit?: ReviewDeps['execGit'] }): LocalLogSummary {
  const s: LocalLogSummary = { total: 0, allow: 0, bypass: 0, deny: 0 };
  const gd = (opts?.execGit ?? defaultExecGit)(root, ['rev-parse', '--git-dir']);
  const logPath = gd.status === 0 && gd.stdout.trim() ? path.join(path.resolve(root, gd.stdout.trim()), 'viewsesh', 'test-first.jsonl') : '';
  if (!logPath || !fs.existsSync(logPath)) return s;
  for (const line of fs.readFileSync(logPath, 'utf8').split(/\r?\n/)) {
    if (!line.trim()) continue;
    try {
      const rec: unknown = JSON.parse(line);
      if (!isRec(rec)) continue;
      s.total += 1;
      if (rec.decision === 'allow' || rec.decision === 'bypass' || rec.decision === 'deny') s[rec.decision] += 1;
    } catch {
      /* Ignore malformed lines without emitting raw content (REQ-HRN-044). */
    }
  }
  return s;
}
function defaultListMutationRuns(root: string, sinceIso: string | null, strict: boolean, errOut: (s: string) => void): WorkflowRunRecord[] {
  const r = defaultExecGh(root, ['api', 'repos/{owner}/{repo}/actions/workflows/platforms.yml/runs?branch=main&status=completed&per_page=100']);
  if (r.status !== 0 && /404|Not Found/i.test(r.stderr)) return [];
  if (r.status !== 0 && !strict) {
    const msg = `gates:review: warning: could not query platforms.yml runs via gh (${r.stderr.trim() || `exit ${r.status}`}); run gh auth status.\n`;
    return emit(errOut, msg, []);
  }
  if (r.status !== 0) throw new Error(`gh api platforms.yml runs failed: ${r.stderr.trim()}`);
  const [sinceMs, out] = [parseMs(sinceIso), [] as WorkflowRunRecord[]];
  for (const run of (JSON.parse(r.stdout) as { workflow_runs?: WorkflowRunRecord[] }).workflow_runs ?? []) {
    if (!Number.isNaN(sinceMs) && !(parseMs(runTs(run)) > sinceMs)) continue;
    const jr = defaultExecGh(root, ['api', `repos/{owner}/{repo}/actions/runs/${run.id}/jobs?per_page=100`]);
    if (jr.status === 0)
      for (const j of (JSON.parse(jr.stdout) as { jobs?: WorkflowRunRecord[] }).jobs ?? [])
        if (j.name === 'mutation-full')
          out.push({ ...j, id: run.id, head_branch: run.head_branch, head_sha: run.head_sha, created_at: j.created_at ?? run.created_at });
  }
  return out;
}
export function formatIssueBody(ev: GateEvaluation, openedDate: Date): string {
  const items = (ev.items.length ? ev.items.map((it) => `- \`${it.label}\`${it.date ? ` (${it.date})` : ''}`) : ['- none']).join('\n');
  return `Gate \`${ev.gate}\` reached its observe-mode threshold (${ev.trigger}).\n\n- **Count**: ${ev.count} / ${ev.threshold}\n- **Since**: \`${ev.since.slice(0, 12)}\`\n- **Action**: Record decision in \`docs/decisions.md\` and update \`agents/gate-modes.json\` (\`enforce\`, new \`observe\` window, or RFI); close in that PR.\n- **Owner**: session commander\n- **Due**: ${new Date(openedDate.getTime() + 7 * 86_400_000).toISOString().slice(0, 10)}${ev.localLog ? `\n- **Local observe log counts**: ${fmtLog(ev.localLog, '=')}` : ''}\n\n### Counted events\n${items}\n`;
}
export function reviewGates(opts: { root: string; issues?: boolean; mainRef?: string }, deps: ReviewDeps = {}) {
  const [execGit, cfgPath] = [deps.execGit ?? defaultExecGit, path.join(opts.root, 'agents', 'gate-modes.json')];
  const fail = (errors: string[]) => ({ ok: false, errors, evaluations: [] as GateEvaluation[] });
  let raw: unknown;
  try {
    raw = JSON.parse(fs.readFileSync(cfgPath, 'utf8'));
  } catch (e) {
    return fail([`REQ-HRN-262 agents/gate-modes.json: unreadable or invalid JSON (${errMsg(e)}). Restore agents/gate-modes.json.`]);
  }
  const mainRef = resolveMainRef(opts.root, opts.mainRef, execGit);
  const errOut = deps.stderr ?? ((s: string) => process.stderr.write(s));
  const execGh = deps.execGh ?? defaultExecGh;
  const maxIssuePages = deps.maxIssuePages ?? DEFAULT_MAX_ISSUE_PAGES;
  const listRuns = deps.listMutationRuns ?? ((r: string, s: string | null) => defaultListMutationRuns(r, s, opts.issues === true, errOut));
  const [now, evaluations, val] = [deps.now ?? (() => new Date()), [] as GateEvaluation[], validateGateModes(opts.root, raw, { execGit, mainRef })];
  if (!val.ok || !val.parsed) return fail(val.errors);
  for (const gate of GATES) {
    const cfg = val.parsed.modes[gate] === 'observe' ? val.parsed.decisions[gate] : undefined;
    if (!cfg) continue;
    const items: CountedEvent[] = [];
    if (cfg.trigger === 'feature-prs') {
      const lr = execGit(opts.root, ['log', '--first-parent', '--format=%H%x1f%cs%x1f%s', `${cfg.since}..${mainRef}`]);
      if (lr.status !== 0) throw new Error(`git log failed for ${cfg.since}..${mainRef}: ${lr.stderr.trim()}`);
      for (const [sha, date, ...rest] of lr.stdout.split(/\r?\n/).map((l) => l.split('\x1f')))
        if (sha && FEAT_RE.test(rest.join('\x1f'))) items.push({ id: sha, label: sha.slice(0, 12), date });
    } else {
      const sinceIso = execGit(opts.root, ['show', '-s', '--format=%cI', cfg.since]).stdout.trim() || null;
      const sinceMs = parseMs(sinceIso);
      for (const r of listRuns(opts.root, sinceIso)) {
        if (r.name !== 'mutation-full' || r.status !== 'completed' || r.head_branch !== 'main') continue;
        if (r.conclusion === 'cancelled' || r.conclusion === 'skipped' || r.head_sha === cfg.since) continue;
        if (Number.isNaN(sinceMs) || parseMs(runTs(r)) > sinceMs)
          items.push({ id: String(r.id), label: `run #${r.id}`, date: runTs(r).slice(0, 10) || undefined });
      }
    }
    const localLog = gate === 'test-first' ? summarizeTestFirstLog(opts.root, { execGit }) : undefined;
    const ev: GateEvaluation = { ...cfg, gate, mode: 'observe', count: items.length, due: items.length >= cfg.threshold, items, localLog, issueAction: 'none' };
    if (opts.issues === true && ev.due) {
      const title = `Gate decision due: ${gate}`;
      const open = (deps.listOpenIssues ?? ((r: string) => defaultListOpenIssues(r, execGh, errOut, maxIssuePages)))(opts.root, title);
      const existing = open.find((i) => i.title === title && (!i.state || i.state.toUpperCase() === 'OPEN'));
      if (existing) {
        const add =
          deps.commentIssue ??
          ((r, n, b) =>
            withTempBodyFile(b, (bodyFile) => {
              ghOrThrow(r, ['issue', 'comment', String(n), '--body-file', bodyFile], `comment #${n}`, execGh);
            }));
        add(opts.root, existing.number, formatIssueBody(ev, !Number.isNaN(parseMs(existing.createdAt)) ? new Date(existing.createdAt as string) : now()));
        [ev.issueAction, ev.issueNumber] = ['commented', existing.number];
      } else {
        const mk = (r: string, t: string, b: string) => {
          const milestone = loadActiveOperationalMilestone(r);
          return withTempBodyFile(b, (bodyFile) =>
            Number(
              ghOrThrow(
                r,
                ['issue', 'create', '--type', 'Task', '--label', 'automated', '--milestone', milestone, '--title', t, '--body-file', bodyFile],
                'create',
                execGh,
              ).match(/\d+\s*$/)?.[0] ?? 0,
            ),
          );
        };
        [ev.issueNumber, ev.issueAction] = [(deps.createIssue ?? mk)(opts.root, title, formatIssueBody(ev, now())), 'opened'];
      }
    }
    evaluations.push(ev);
  }
  return { ok: true, errors: [], evaluations };
}
export function main(argv: string[], deps: ReviewDeps = {}): number {
  const [out, err] = [deps.stdout ?? ((s: string) => process.stdout.write(s)), deps.stderr ?? ((s: string) => process.stderr.write(s))];
  const [str, bool] = [{ type: 'string' }, { type: 'boolean' }] as const;
  const options = { root: str, issues: bool, 'main-ref': str, json: bool, help: { ...bool, short: 'h' } } as const;
  let values: Record<string, string | boolean | undefined>;
  try {
    values = parseArgs({ args: argv, strict: true, allowPositionals: false, options }).values;
  } catch (e) {
    return emit(err, `gates:review: ${errMsg(e)}\n\n${USAGE}`, 2);
  }
  if (values.help === true) return emit(out, USAGE, 0);
  const mainRefArg = typeof values['main-ref'] === 'string' ? values['main-ref'] : undefined;
  if (mainRefArg?.startsWith('-')) return emit(err, `gates:review: --main-ref must not start with "-"\n\n${USAGE}`, 2);
  const root = typeof values.root === 'string' && values.root !== '' ? path.resolve(values.root) : REPO_ROOT;
  const res = reviewGates({ root, issues: values.issues === true, mainRef: mainRefArg }, deps);
  if (!res.ok) return emit(err, `${res.errors.join('\n')}\n`, 1);
  if (values.json === true) return emit(out, `${JSON.stringify(res.evaluations, null, 2)}\n`, 0);
  for (const ev of res.evaluations)
    out(
      `gates:review: ${ev.gate} mode=${ev.mode} trigger=${ev.trigger} count=${ev.count}/${ev.threshold} due=${ev.due ? 'yes' : 'no'}${ev.localLog ? ` local_log=${fmtLog(ev.localLog, ':')}` : ''}${ev.issueAction && ev.issueAction !== 'none' ? ` issue=${ev.issueAction}#${ev.issueNumber ?? 0}` : ''}\n`,
    );
  return 0;
}
if (import.meta.main)
  try {
    process.exitCode = main(process.argv.slice(2));
  } catch (e) {
    process.exitCode = emit((s) => process.stderr.write(s), `gates:review: internal error: ${errMsg(e)}\n`, 3);
  }
