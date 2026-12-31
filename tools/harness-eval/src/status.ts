// Harness evaluation status, outcome issues, overdue & review checks (RFC-0014 REQ-HRN-151, 208, 238, 241-244, 249).
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { type CliResult, DAY_MS, finishCli, gitRun, type HarnessId, LIVE_HARNESSES, parseCli, tryJson } from './scheduled.ts';

export const STATUS_ISSUE_TITLE = 'Harness evaluation status';
export const HARNESS_EVAL_LABEL = 'harness-eval';
const REPO_ROOT = path.resolve(import.meta.dirname, '..', '..', '..');
const REF_0041_REL = path.join('docs', 'engineering', 'rfcs', '0041-github-issue-governance-reference.md');
const DEFAULT_MAX_ISSUE_PAGES = 50;
const LIST_ISSUES_OPEN_QUERY =
  'query ($owner: String!, $name: String!, $first: Int!, $endCursor: String) { repository(owner: $owner, name: $name) { issues(first: $first, after: $endCursor, states: [OPEN], orderBy: { field: CREATED_AT, direction: ASC }) { totalCount pageInfo { hasNextPage endCursor } nodes { number title body state createdAt labels(first: 100) { pageInfo { hasNextPage } nodes { name } } } } } }';
const LIST_ISSUES_ALL_QUERY = LIST_ISSUES_OPEN_QUERY.replace('states: [OPEN]', 'states: [OPEN, CLOSED]');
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
function defaultExecGh(args: readonly string[], cwd: string): GhExecResult {
  const baseOpts = { cwd, encoding: 'utf8' as const, maxBuffer: 1 << 24, shell: false as const };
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
  return { status: r.status, stdout: r.stdout ?? '', stderr: r.stderr ?? '', error: r.error };
}

type SNull = string | null;
type NNull = number | null;
type RevAct = 'opened' | 'commented' | 'skipped';
type RunRef = { harness: HarnessId; harnessVersion: string; model: string; commit: string; runId: string };
type R1 = { date: string; livePassed: number; liveFailed: number; trials: number; regressions: string[]; belowTarget: string[] };
type R2 = { costUsdTotal: NNull; costUsdMean: NNull; totalTokensTotal: NNull; totalTokensMean: NNull; nodeVersionMismatch?: string };
type OutcomeKind = keyof typeof SPECS;
type Finding = RunRef & { kind: OutcomeKind; subjectId?: string; measured?: number; target?: number; baseRate?: number };
export type HarnessRunSummary = RunRef & R1 & R2;
export type RejectedEntry = { kind: 'run' | 'finding'; harness: HarnessId | 'unknown'; field: string; reason: string };
export type RunArtifact = { schemaVersion: 1; writer: string; generatedAt: string; runs: HarnessRunSummary[]; findings: Finding[]; rejected?: RejectedEntry[] };
export type GitHubIssue = { number: number; title: string; body: string; state: 'open' | 'closed'; labels: string[]; createdAt: string };
export type GitHubComment = { id: number; body: string; updatedAt: string };
type MutC = (id: number, b: string) => GitHubComment;
export type PinsWorkflowStatus = { lastSuccessAt: SNull; workflowState: SNull };
type CRead = {
  listIssues: (s: 'open' | 'all') => GitHubIssue[];
  listComments: (n: number) => GitHubComment[];
  getPinsWorkflowStatus?: () => PinsWorkflowStatus;
};
type CWrite = { createIssue: (t: string, b: string, l: string[]) => GitHubIssue; createComment: MutC; updateComment: MutC };
export type IssuesClient = CRead & CWrite;
export type GhExecResult = { status: number | null; stdout: string; stderr: string; error?: Error };
export type GhExec = (args: readonly string[], cwd: string) => GhExecResult;
export type GhClientOptions = { execGh?: GhExec; stderr?: (s: string) => void; maxPages?: number };
type RevOpts = { modelsChanged?: boolean; releaseTag?: string };
type IssOpts = { modelsChanged?: boolean; runOverdue?: boolean; runReview?: boolean };
type HarnessEntry = { harness: HarnessId; lastRunDate: SNull; commit: SNull; harnessVersion: SNull; model: SNull; writer: SNull };
type IssueEntry = { number: number; title: string; outcome: string; owner: string; dueDate: SNull };
export type StatusSnapshot = {
  schemaVersion: 1;
  updatedAt: string;
  harnesses: Record<HarnessId, HarnessEntry>;
  openIssues: IssueEntry[];
  pinsWorkflow?: PinsWorkflowStatus;
};

const [W_RE, V_RE, ID_RE] = [/^[a-z0-9][a-z0-9-]{0,31}$/, /^[A-Za-z0-9][A-Za-z0-9._+-]{0,63}$/, /^[A-Za-z0-9][A-Za-z0-9._:-]{0,127}$/];
const [C_RE, D_RE] = [/^[0-9a-f]{7,64}$/, /^\d{4}-\d{2}-\d{2}(?:T\d{2}:\d{2}:\d{2}(?:\.\d{1,3})?Z)?$/];
const SPECS = {
  'probe-failed': 'Harness evaluation: probe failed ({h})|fix-forward PR; update delivery/RFC-0005 if release-caused|session commander|7|0',
  'line-probe-2x': 'Harness evaluation: line probe found 2.x|restore 1.x link or RFI commander (D7141-140)|maintainer|7|0',
  regression: 'Harness evaluation: regression ({h}, {m})|revert or fix forward; pin model in models.json if needed|session commander|7|0',
  'worse-than-base': 'Harness evaluation: worse than base ({s}, {h})|revert or reword and compare (REQ-HRN-223)|session commander|7|1',
  'rule-shows-nothing': 'Harness evaluation: rule shows nothing ({s})|harden case or remove rule in docs/decisions.md|session commander|next|1',
  'below-target': 'Harness evaluation: below target ({s}, {h})|reword and compare (REQ-HRN-223); check on 2nd miss|session commander|14|1',
  'model-judged-failing': 'Harness evaluation: model-judged requirement failing ({s})|mark failing and fix to pass^3=1|session commander|7|1',
  'cost-spike': 'Harness evaluation: cost spike ({h}, {m})|name cause in status issue; change via PR|session commander; maintainer|next|0',
  'open-probe-changed': 'Harness evaluation: open probe changed ({h})|update RFC-0005 "What reaches each agent" row|session commander|7|0',
  'auth-or-runner-error': 'Harness evaluation: auth or runner error ({h})|fix REQ-HRN-226 auth or inspect AGY_ERROR|session commander / maintainer|1|0',
} as const;
const USAGE = 'Usage: harness:status [--issues [--artifact <file>] [--models-changed] | --release <tag> | --offline] [--root <dir>] [-h]\n';

const isH = (v: unknown): v is HarnessId => LIVE_HARNESSES.some((h) => h === v);
const okStr = (v: unknown, re: RegExp): SNull => (typeof v === 'string' && re.test(v) ? v : null);
const okNum = (v: unknown): NNull => (typeof v === 'number' && Number.isFinite(v) && v >= 0 ? v : null);
const optNum = (v: unknown): NNull => (v === null ? null : okNum(v));
const addDays = (now: Date, days: number): string => new Date(now.getTime() + days * DAY_MS).toISOString().slice(0, 10);
const PINS_OVERDUE_MS = 48 * 3_600_000;
const isPinsOverdue = (p: PinsWorkflowStatus | undefined, now: Date): boolean => {
  if (!p?.lastSuccessAt || !Number.isFinite(Date.parse(p.lastSuccessAt))) return true;
  if (p.workflowState?.startsWith('disabled')) return true;
  return now.getTime() - Date.parse(p.lastSuccessAt) > PINS_OVERDUE_MS;
};
const field = (body: string, label: string): SNull => new RegExp(`^(?:-\\s*\\*\\*)?${label}(?:\\*\\*)?:\\s*(.+)$`, 'im').exec(body)?.[1]?.trim() ?? null;
const dueOf = (body: string): SNull => /^(\d{4}-\d{2}-\d{2})/.exec(field(body, 'Due(?:\\s+date)?') ?? '')?.[1] ?? null;
const isFresh8d = (d: SNull, now: Date) => Boolean(d && Number.isFinite(Date.parse(d)) && now.getTime() - Date.parse(d) <= 8 * DAY_MS);
const isRevTitle = (t: string): boolean => t.startsWith('Harness review due:');
const isObj = (v: unknown): v is Record<string, unknown> => Boolean(v && typeof v === 'object');
const okRef = (x: Record<string, unknown>): RunRef | null => {
  const [ver, model, commit, runId] = [okStr(x.harnessVersion, V_RE), okStr(x.model, ID_RE), okStr(x.commit, C_RE), okStr(x.runId, ID_RE)];
  return isH(x.harness) && ver && model && commit && runId ? { harness: x.harness, harnessVersion: ver, model, commit, runId } : null;
};
// Each value the writer refuses is reported by field and a fixed reason, never echoed (REQ-HRN-241, D7141-029, D40ff-008).
const WHY = {
  harness: 'not a supported harness',
  harnessVersion: 'not a version token (letters, digits, dot, underscore, plus, hyphen; at most 64)',
  model: 'not an ID (letters, digits, dot, underscore, colon, hyphen; at most 128)',
  commit: 'not a commit SHA (7 to 64 lowercase hex digits)',
  runId: 'not an ID (letters, digits, dot, underscore, colon, hyphen; at most 128)',
  date: 'not a UTC date or ISO timestamp',
  livePassed: 'not a count',
  liveFailed: 'not a count',
  trials: 'not a count',
  kind: 'not a known outcome kind',
  subjectId: 'missing or not an ID for an outcome that names a subject',
  entry: 'not an object',
} as const;
const REJECT_ACTION = 'action=fix the producer of this field in a fix-forward PR | owner=session commander | due=7 days';
type Why = keyof typeof WHY;
const refFault = (x: Record<string, unknown>): Why | null =>
  !isH(x.harness)
    ? 'harness'
    : ((
        [
          ['harnessVersion', V_RE],
          ['model', ID_RE],
          ['commit', C_RE],
          ['runId', ID_RE],
        ] as const
      ).find(([k, re]) => okStr(x[k], re) === null)?.[0] ?? null);
const reject = (kind: RejectedEntry['kind'], x: Record<string, unknown>, field: Why): RejectedEntry => ({
  kind,
  harness: isH(x.harness) ? x.harness : 'unknown',
  field,
  reason: WHY[field],
});
const isRejected = (v: unknown): v is RejectedEntry =>
  isObj(v) &&
  (v.kind === 'run' || v.kind === 'finding') &&
  (isH(v.harness) || v.harness === 'unknown') &&
  typeof v.field === 'string' &&
  Object.hasOwn(WHY, v.field) &&
  v.reason === WHY[v.field as Why];
export const formatRejected = (r: RejectedEntry): string => `Rejected ${r.kind}: ${r.harness} | field=${r.field} | reason=${r.reason} | ${REJECT_ACTION}`;
// A row this writer published earlier, re-emitted only when it holds nothing but row characters.
const KEPT_ROW_RE = /^- (claude-code|cursor|antigravity) \| date=[0-9T:.Z-]+ \| [A-Za-z0-9._:,;=/()| +-]*$/;
const openDateOf = (hit: GitHubIssue | undefined, now: Date): Date => (hit && Number.isFinite(Date.parse(hit.createdAt)) ? new Date(hit.createdAt) : now);
function openOrComment(
  c: IssuesClient,
  pool: GitHubIssue[],
  title: string,
  mk: (d: Date) => string,
  now: Date,
  out: { opened: GitHubIssue[]; commented: number[] },
) {
  const hit = pool.find((i) => i.title === title) ?? out.opened.find((i) => i.title === title);
  const body = mk(openDateOf(hit, now));
  if (!hit) return void out.opened.push(c.createIssue(title, body, [HARNESS_EVAL_LABEL]));
  c.createComment(hit.number, body);
  out.commented.push(hit.number);
}
export function parseRunArtifact(raw: unknown): RunArtifact {
  const obj = isObj(raw) ? raw : {};
  const [writer, generatedAt] = [okStr(obj.writer, W_RE) ?? 'harness-status', okStr(obj.generatedAt, D_RE) ?? new Date(0).toISOString()];
  const ids = (v: unknown): string[] => (Array.isArray(v) ? v.filter((x): x is string => okStr(x, ID_RE) !== null) : []);
  const rejected: RejectedEntry[] = (Array.isArray(obj.rejected) ? obj.rejected : []).filter(isRejected);
  const runs = (Array.isArray(obj.runs) ? obj.runs : []).flatMap((item): HarnessRunSummary[] => {
    if (!isObj(item)) {
      rejected.push(reject('run', {}, 'entry'));
      return [];
    }
    const [ref, date, lp, lf, tr] = [okRef(item), okStr(item.date, D_RE), okNum(item.livePassed), okNum(item.liveFailed), okNum(item.trials)];
    const counts = [
      ['livePassed', lp],
      ['liveFailed', lf],
      ['trials', tr],
    ] as const;
    const fault: Why | null = refFault(item) ?? (date === null ? 'date' : (counts.find(([, n]) => n === null)?.[0] ?? null));
    if (fault) rejected.push(reject('run', item, fault));
    if (!ref || !date || lp === null || lf === null || tr === null) return [];
    const [ct, cm, tt, tm] = [optNum(item.costUsdTotal), optNum(item.costUsdMean), optNum(item.totalTokensTotal), optNum(item.totalTokensMean)];
    const mis = okStr(item.nodeVersionMismatch, V_RE);
    const r1: R1 = { date, livePassed: lp, liveFailed: lf, trials: tr, regressions: ids(item.regressions), belowTarget: ids(item.belowTarget) };
    const r2: R2 = { costUsdTotal: ct, costUsdMean: cm, totalTokensTotal: tt, totalTokensMean: tm, ...(mis ? { nodeVersionMismatch: mis } : {}) };
    return [{ ...ref, ...r1, ...r2 }];
  });
  const findings = (Array.isArray(obj.findings) ? obj.findings : []).flatMap((item): Finding[] => {
    if (!isObj(item)) {
      rejected.push(reject('finding', {}, 'entry'));
      return [];
    }
    if (typeof item.kind !== 'string' || !Object.hasOwn(SPECS, item.kind)) {
      rejected.push(reject('finding', item, 'kind'));
      return [];
    }
    const [kind, ref, sub] = [item.kind as OutcomeKind, okRef(item), okStr(item.subjectId, ID_RE)];
    const fault = refFault(item) ?? (SPECS[kind].endsWith('|1') && !sub ? 'subjectId' : null);
    if (fault) rejected.push(reject('finding', item, fault));
    if (!ref || (SPECS[kind].endsWith('|1') && !sub)) return [];
    const out: Finding = { ...ref, kind, ...(sub ? { subjectId: sub } : {}) };
    for (const k of ['measured', 'target', 'baseRate'] as const) if (okNum(item[k]) !== null) out[k] = item[k] as number;
    return [out];
  });
  return { schemaVersion: 1, writer, generatedAt, runs, findings, rejected };
}
export function upsertStatusComment(client: IssuesClient, artifact: RunArtifact): { statusIssueNumber: number; commentId: number } {
  const clean = parseRunArtifact(artifact);
  const open = client.listIssues('open').find((i) => i.title === STATUS_ISSUE_TITLE);
  const issue = open ?? client.createIssue(STATUS_ISSUE_TITLE, 'Automated status (REQ-HRN-241).', [HARNESS_EVAL_LABEL]);
  const marker = `<!-- viewsesh-harness-status:writer=${clean.writer} -->`;
  const lines = [marker, `Updated: ${clean.generatedAt}`];
  for (const r of clean.runs) {
    const [ct, cm, tt, tm] = [r.costUsdTotal, r.costUsdMean, r.totalTokensTotal ?? 0, (r.totalTokensMean ?? 0).toFixed(1)];
    const usd = ct !== null && cm !== null ? `total=${ct.toFixed(4)} mean=${cm.toFixed(4)}` : `not reported; total_tokens: total=${tt} mean=${tm}`;
    const reg = `regressions=${r.regressions.join(',') || 'none'} | below_target=${r.belowTarget.join(',') || 'none'}`;
    const row = `- ${r.harness} | date=${r.date} | commit=${r.commit} | version=${r.harnessVersion} | model=${r.model} | live=${r.livePassed}/${r.livePassed + r.liveFailed}`;
    lines.push(`${row} | ${reg} | cost_usd: ${usd} (${r.trials} trials)`);
    if (r.nodeVersionMismatch) lines.push(`  Node mismatch (${r.nodeVersionMismatch}): reprint via \`npm run harness:scheduled -- --print-launchd\`.`);
  }
  const hit = client.listComments(issue.number).find((c) => c.body.includes(marker));
  // Rows of harnesses this run did not publish stay, so a partial or rejected-only run raises no false overdue (REQ-HRN-242).
  const published = new Set<string>(clean.runs.map((r) => r.harness));
  for (const l of (hit?.body ?? '').split(/\r?\n/)) {
    const m = KEPT_ROW_RE.exec(l);
    if (m && !published.has(m[1])) lines.push(l);
  }
  for (const x of clean.rejected ?? []) lines.push(formatRejected(x));
  const body = `${lines.join('\n')}\n`;
  return { statusIssueNumber: issue.number, commentId: (hit ? client.updateComment(hit.id, body) : client.createComment(issue.number, body)).id };
}
function parseHarnesses(client: IssuesClient): Record<HarnessId, HarnessEntry> {
  const blank = (h: HarnessId): HarnessEntry => ({ harness: h, lastRunDate: null, commit: null, harnessVersion: null, model: null, writer: null });
  const out = Object.fromEntries(LIVE_HARNESSES.map((h) => [h, blank(h)])) as Record<HarnessId, HarnessEntry>;
  const status = client.listIssues('open').find((i) => i.title === STATUS_ISSUE_TITLE);
  if (!status) return out;
  for (const c of client.listComments(status.number)) {
    const writer = /<!--\s*viewsesh-harness-status:writer=([a-z0-9-]+)\s*-->/.exec(c.body)?.[1] ?? null;
    for (const line of c.body.split(/\r?\n/)) {
      const m = /^-\s*(claude-code|cursor|antigravity)\s*\|\s*(.+)$/.exec(line.trim());
      if (!m) continue;
      const pairs = m[2].split('|').map((p) => p.split('=').map((x) => x.trim()));
      const kv = Object.fromEntries(pairs.filter((a) => a.length >= 2)) as Record<string, string>;
      const [h, lastRunDate] = [m[1] as HarnessId, kv.date ?? null];
      if (lastRunDate && (!out[h].lastRunDate || Date.parse(lastRunDate) >= Date.parse(out[h].lastRunDate)))
        out[h] = { harness: h, lastRunDate, commit: kv.commit ?? null, harnessVersion: kv.version ?? null, model: kv.model ?? null, writer };
    }
  }
  return out;
}
function collectTracked(open: GitHubIssue[]): IssueEntry[] {
  return open.flatMap((i): IssueEntry[] => {
    const isE = i.labels.includes(HARNESS_EVAL_LABEL) && i.title !== STATUS_ISSUE_TITLE;
    const isG = i.title.startsWith('Gate decision due: ');
    const isP = i.title === 'platforms: macOS or Windows tests fail on main' || i.labels.includes('platform-failure');
    const isPlatform = isP || i.title.includes('REQ-BLD-239') || i.body.includes('REQ-BLD-239');
    if (!isE && !isG && !isPlatform) return [];
    const dueDate = dueOf(i.body);
    const outcome = field(i.body, 'Outcome') ?? (isG ? 'gate-decision' : isPlatform ? 'platform-failure' : 'harness-eval');
    return [{ number: i.number, title: i.title, outcome, owner: field(i.body, 'Owner') ?? 'session commander', dueDate }];
  });
}
export function checkOverdueHarnesses(client: IssuesClient, now: Date) {
  const [harnesses, open] = [parseHarnesses(client), client.listIssues('open')];
  const [opened, commented, skipped]: [GitHubIssue[], number[], HarnessId[]] = [[], [], []];
  for (const h of LIVE_HARNESSES) {
    const last = harnesses[h].lastRunDate;
    if (isFresh8d(last, now)) skipped.push(h);
    else {
      const owner = h === 'claude-code' ? 'session commander (CI)' : 'session commander or maintainer (the Mac, D717a-007)';
      const mkBody = (at: Date) =>
        `Outcome: overdue\nEvidence: harness=${h}, last_run=${last ?? 'none'}\nAction: run it, or fix schedule\nOwner: ${owner}\nDue date: ${addDays(at, 1)}\n`;
      openOrComment(client, open, `Harness evaluation overdue: ${h}`, mkBody, now, { opened, commented });
    }
  }
  return { opened, commented, skipped };
}
export function ensureHarnessReviewIssue(client: IssuesClient, now: Date, opts: RevOpts = {}): { action: RevAct; issueNumber: NNull } {
  const all = client.listIssues('all');
  const open = all.filter((i) => i.state === 'open');
  const [openRev, status, today] = [open.find((i) => isRevTitle(i.title)), open.find((i) => i.title === STATUS_ISSUE_TITLE), now.toISOString().slice(0, 10)];
  const tracked = collectTracked(open).filter((i) => !isRevTitle(i.title));
  const fmt = (i: IssueEntry) => `- #${i.number} ${i.title} (due ${i.dueDate ?? 'none'}${i.dueDate && i.dueDate < today ? ' OVERDUE' : ''})`;
  const rel = opts.releaseTag ? `Release: ${opts.releaseTag}\n` : '';
  const body = `Status issue: ${status ? `#${status.number}` : STATUS_ISSUE_TITLE}\n${rel}Open outcome and gate issues:\n${(tracked.length ? tracked.map(fmt) : ['- none']).join('\n')}\nSteps (Harness review): read status, resolve open/overdue issues, check cost & coverage, close with record.\nOwner: session commander; the maintainer reads it\nDue date: ${addDays(now, 7)}\n`;
  const openNew = () => ({ action: 'opened' as const, issueNumber: client.createIssue(`Harness review due: ${today}`, body, [HARNESS_EVAL_LABEL]).number });
  if (opts.releaseTag !== undefined) {
    if (!openRev) return openNew();
    client.createComment(openRev.number, body);
    return { action: 'commented', issueNumber: openRev.number };
  }
  if (openRev) return { action: 'skipped', issueNumber: openRev.number };
  const dates = all.flatMap((i) => (isRevTitle(i.title) && Number.isFinite(Date.parse(i.createdAt)) ? [Date.parse(i.createdAt)] : []));
  return !opts.modelsChanged && dates.length > 0 && now.getTime() - Math.max(...dates) < 28 * DAY_MS ? { action: 'skipped', issueNumber: null } : openNew();
}
export function runStatusIssues(client: IssuesClient, raw: unknown | null, now: Date, opts: IssOpts = {}) {
  const art = raw === null ? null : parseRunArtifact(raw);
  const rejected = art?.rejected ?? [];
  const statusIssueNumber = art && (art.runs.length || art.findings.length || rejected.length) ? upsertStatusComment(client, art).statusIssueNumber : 0;
  const open = client.listIssues('open');
  const openRev = open.find((i) => isRevTitle(i.title));
  const reviewDue = (openRev && dueOf(openRev.body)) || addDays(now, 28);
  const [opened, commented]: [GitHubIssue[], number[]] = [[], []];
  for (const f of art?.findings ?? []) {
    const [tpl, action, owner, dl] = SPECS[f.kind].split('|');
    const title = tpl.replace(/\{([hms])\}/g, (_, k) => (k === 'h' ? f.harness : k === 'm' ? f.model : (f.subjectId ?? '')));
    const ev = [`harness=${f.harness}`, `version=${f.harnessVersion}`, `model=${f.model}`, `commit=${f.commit}`, `run=${f.runId}`];
    const opt: Record<string, string | number | undefined> = { subject: f.subjectId, measured: f.measured, target: f.target, base: f.baseRate };
    for (const [k, v] of Object.entries(opt)) if (v !== undefined) ev.push(`${k}=${v}`);
    const mkBody = (at: Date) =>
      `Outcome: ${f.kind}\nEvidence: ${ev.join(', ')}\nAction: ${action}\nOwner: ${owner}\nDue date: ${dl === 'next' ? reviewDue : addDays(at, Number.parseInt(dl, 10))}\n`;
    openOrComment(client, open, title, mkBody, now, { opened, commented });
  }
  const overdueOpened = opts.runOverdue === false ? [] : checkOverdueHarnesses(client, now).opened;
  const reviewAction = opts.runReview === false ? ('skipped' as const) : ensureHarnessReviewIssue(client, now, { modelsChanged: opts.modelsChanged }).action;
  return { statusIssueNumber, opened, commented, overdueOpened, reviewAction, rejected };
}
export function syncStatusSnapshot(client: IssuesClient, commonGitDir: string, now: Date): StatusSnapshot {
  const [harnesses, openIssues] = [parseHarnesses(client), collectTracked(client.listIssues('open'))];
  const pinsWorkflow = client.getPinsWorkflowStatus ? client.getPinsWorkflowStatus() : undefined;
  const snap: StatusSnapshot = { schemaVersion: 1, updatedAt: now.toISOString(), harnesses, openIssues, ...(pinsWorkflow ? { pinsWorkflow } : {}) };
  const target = path.join(commonGitDir, 'viewsesh', 'harness-eval', 'status.json');
  fs.mkdirSync(path.dirname(target), { recursive: true });
  fs.writeFileSync(target, `${JSON.stringify(snap, null, 2)}\n`, 'utf8');
  return snap;
}
export function formatOfflineStatusReport(statusPath: string, now: Date = new Date()): string {
  const snap = tryJson<StatusSnapshot>(statusPath);
  if (!snap) return 'Harness status: no status recorded. Run `npm run harness:status` to refresh.\n';
  const [ageMs, today] = [Math.max(0, now.getTime() - Date.parse(snap.updatedAt)), now.toISOString().slice(0, 10)];
  const age = Number.isFinite(ageMs) ? (ageMs < DAY_MS ? `${Math.floor(ageMs / 3_600_000)}h` : `${Math.floor(ageMs / DAY_MS)}d`) : 'unknown';
  const lines = [`Harness status (age ${age}):`];
  for (const i of snap.openIssues ?? [])
    lines.push(`- #${i.number} ${i.outcome} | owner: ${i.owner} | due: ${i.dueDate ?? 'none'}${i.dueDate && i.dueDate < today ? ' OVERDUE' : ''}`);
  for (const h of LIVE_HARNESSES) {
    const last = snap.harnesses?.[h]?.lastRunDate ?? null;
    if (!isFresh8d(last, now)) lines.push(`- ${h}: overdue (>8d; last=${last ?? 'none'})`);
  }
  if (isPinsOverdue(snap.pinsWorkflow, now)) {
    const last = snap.pinsWorkflow?.lastSuccessAt ?? 'none';
    const state = snap.pinsWorkflow?.workflowState ?? 'unknown';
    lines.push(
      `- pins.yml: overdue (>48h; last=${last}, state=${state}) | owner: session commander | due: ${addDays(now, 7)} (7d) | run \`gh workflow enable pins.yml\` and \`gh workflow run pins.yml\``,
    );
  }
  if (!Number.isFinite(ageMs) || ageMs > DAY_MS) lines.push('Status is stale (>1d). Run `npm run harness:status` to refresh.');
  return `${lines.join('\n')}\n`;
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
  if (!isObj(parsed) || typeof parsed.activeOperationalMilestone !== 'string' || parsed.activeOperationalMilestone.trim() === '') {
    throw new Error(`Missing or malformed activeOperationalMilestone in REF-0041-05 (${refPath})`);
  }
  return parsed.activeOperationalMilestone.trim();
}
export function createGhClient(cwd: string, opts: GhClientOptions = {}): IssuesClient {
  type RC = { id: number; body: string; updated_at: string };
  type GqlIssueNode = {
    number: number;
    title: string;
    body?: string | null;
    state: string;
    createdAt: string;
    labels?: { pageInfo?: { hasNextPage?: boolean }; nodes?: Array<{ name: string }> };
  };
  type GqlPage = {
    data?: {
      repository?: {
        issues?: {
          totalCount?: number;
          pageInfo?: { hasNextPage?: boolean; endCursor?: string | null };
          nodes?: GqlIssueNode[];
        };
      };
    };
  };
  const runGh: GhExec = opts.execGh ?? defaultExecGh;
  const errOut = opts.stderr ?? ((s: string) => process.stderr.write(s));
  const maxPages = opts.maxPages ?? DEFAULT_MAX_ISSUE_PAGES;
  const ghJson = (args: readonly string[]): unknown => {
    const r = runGh(args, cwd);
    if (r.error !== undefined || r.status !== 0) throw new Error(`gh ${args.join(' ')} failed: ${r.error?.message ?? r.stderr.trim()}`);
    return r.stdout.trim() ? JSON.parse(r.stdout) : null;
  };
  const toC = (c: RC): GitHubComment => ({ id: c.id, body: c.body, updatedAt: c.updated_at });
  const api = (ep: string, m: string, f: string[]) => ghJson(['api', `repos/{owner}/{repo}/${ep}`, '-X', m, ...f.flatMap((x) => ['-f', x])]);
  let cachedMilestoneNum: number | null = null;
  const resolveMilestoneNumber = (): number => {
    if (cachedMilestoneNum !== null) return cachedMilestoneNum;
    const title = loadActiveOperationalMilestone(cwd);
    const raw = ghJson(['api', 'repos/{owner}/{repo}/milestones?state=open&per_page=100', '--paginate', '--slurp']);
    const list = (Array.isArray(raw) ? raw.flat() : []) as Array<{ number?: unknown; title?: unknown }>;
    const hit = list.find((m) => isObj(m) && m.title === title && typeof m.number === 'number' && Number.isInteger(m.number));
    if (!hit) {
      throw new Error(
        `Open milestone "${title}" not found in repository. Owner: session commander. Fix: create open milestone "${title}" and rerun npm run harness:status.`,
      );
    }
    cachedMilestoneNum = hit.number as number;
    return cachedMilestoneNum;
  };
  return {
    listIssues: (s) => {
      const isRec = (v: unknown): v is Record<string, unknown> => isObj(v) && !Array.isArray(v);
      const query = s === 'open' ? LIST_ISSUES_OPEN_QUERY : LIST_ISSUES_ALL_QUERY;
      const out: GitHubIssue[] = [];
      let cursor: string | null = null;
      for (let page = 0; page < maxPages; page += 1) {
        const args = ['api', 'graphql', '-F', 'owner={owner}', '-F', 'name={repo}', '-F', 'first=100', '-f', `query=${query}`];
        if (cursor !== null) args.push('-f', `endCursor=${cursor}`);
        const res = ghJson(args) as GqlPage | null;
        const conn: unknown = res?.data?.repository?.issues;
        if (!isRec(conn)) {
          errOut(
            'harness:status: REQ-HRN-071 missing or malformed repository.issues in GraphQL response. Owner: session commander. Fix: inspect GraphQL repository.issues payload and rerun npm run harness:status.\n',
          );
          break;
        }
        if (!Array.isArray(conn.nodes)) {
          errOut(
            'harness:status: REQ-HRN-071 non-array repository.issues.nodes in GraphQL response. Owner: session commander. Fix: inspect GraphQL repository.issues.nodes payload and rerun npm run harness:status.\n',
          );
          break;
        }
        for (const n of conn.nodes as GqlIssueNode[]) {
          const labelNames: string[] = [];
          const rawLabels: unknown = n.labels;
          if (rawLabels !== undefined && rawLabels !== null) {
            if (!isRec(rawLabels)) {
              errOut(
                `harness:status: REQ-HRN-071 malformed non-object labels on issue #${n.number}. Owner: session commander. Fix: inspect GraphQL labels payload on #${n.number} and rerun npm run harness:status.\n`,
              );
            } else {
              if (isRec(rawLabels.pageInfo) && rawLabels.pageInfo.hasNextPage === true) {
                errOut(
                  `harness:status: REQ-HRN-071 truncated labels on issue #${n.number}. Owner: session commander. Fix: inspect labels on #${n.number} and rerun npm run harness:status.\n`,
                );
              }
              if (rawLabels.nodes !== undefined && !Array.isArray(rawLabels.nodes)) {
                errOut(
                  `harness:status: REQ-HRN-071 non-array labels.nodes on issue #${n.number}. Owner: session commander. Fix: inspect GraphQL labels.nodes payload on #${n.number} and rerun npm run harness:status.\n`,
                );
              } else if (Array.isArray(rawLabels.nodes)) {
                let malformedLabels = 0;
                for (const l of rawLabels.nodes) {
                  if (isRec(l) && typeof l.name === 'string' && l.name.trim() !== '') {
                    labelNames.push(l.name);
                  } else {
                    malformedLabels += 1;
                  }
                }
                if (malformedLabels > 0) {
                  errOut(
                    `harness:status: REQ-HRN-071 dropped ${malformedLabels} malformed or empty label ${malformedLabels === 1 ? 'entry' : 'entries'} from labels on issue #${n.number}. Owner: session commander. Fix: inspect GraphQL labels.nodes payload on #${n.number}. Retest: npm run harness:status.\n`,
                  );
                }
              }
            }
          }
          out.push({
            number: n.number,
            title: n.title,
            body: n.body ?? '',
            state: n.state.toLowerCase() === 'open' ? 'open' : 'closed',
            labels: labelNames,
            createdAt: n.createdAt,
          });
        }
        const pageInfo = isRec(conn.pageInfo) ? conn.pageInfo : null;
        const hasNext = pageInfo?.hasNextPage === true;
        const nextCursor = typeof pageInfo?.endCursor === 'string' && pageInfo.endCursor !== '' ? pageInfo.endCursor : null;
        if (!hasNext) {
          if (typeof conn.totalCount === 'number' && Number.isFinite(conn.totalCount) && out.length < conn.totalCount) {
            errOut(
              `harness:status: REQ-HRN-071 issue list shortfall at ${out.length}/${conn.totalCount} (hasNextPage=false). Owner: session commander. Fix: inspect GraphQL pagination and totalCount consistency, then rerun npm run harness:status.\n`,
            );
          }
          break;
        }
        if (nextCursor === null) {
          const total = typeof conn.totalCount === 'number' ? conn.totalCount : out.length;
          errOut(
            `harness:status: REQ-HRN-071 truncated issue list at ${out.length}/${total} (missing endCursor with hasNextPage=true). Owner: session commander. Fix: inspect GraphQL pagination cursor and rerun npm run harness:status.\n`,
          );
          break;
        }
        cursor = nextCursor;
        if (page === maxPages - 1) {
          const total = typeof conn.totalCount === 'number' ? conn.totalCount : out.length;
          errOut(
            `harness:status: REQ-HRN-071 truncated issue list at ${out.length}/${total} (maxPages=${maxPages}). Owner: session commander. Fix: inspect pagination cap and rerun npm run harness:status.\n`,
          );
        }
      }
      return out;
    },
    listComments: (n) =>
      (((ghJson(['api', `repos/{owner}/{repo}/issues/${n}/comments`, '--paginate', '--slurp']) as Array<RC | RC[]>) ?? []).flat() as RC[]).map(toC),
    createIssue: (title, body, labels) => {
      const milestoneNum = resolveMilestoneNumber();
      const args = [
        'api',
        'repos/{owner}/{repo}/issues',
        '-X',
        'POST',
        '-f',
        `title=${title}`,
        '-f',
        `body=${body}`,
        '-f',
        'type=Task',
        '-F',
        `milestone=${milestoneNum}`,
        ...labels.flatMap((l) => ['-f', `labels[]=${l}`]),
      ];
      const r = ghJson(args) as { number: number; created_at: string };
      return { number: r.number, title, body, state: 'open', labels, createdAt: r.created_at };
    },
    createComment: (n, body) => toC(api(`issues/${n}/comments`, 'POST', [`body=${body}`]) as RC),
    updateComment: (id, body) => toC(api(`issues/comments/${id}`, 'PATCH', [`body=${body}`]) as RC),
    getPinsWorkflowStatus: () => {
      const safe = <T>(ep: string): T | null => {
        try {
          return ghJson(['api', `repos/{owner}/{repo}/${ep}`]) as T | null;
        } catch {
          return null;
        }
      };
      const wf = safe<{ state?: unknown }>('actions/workflows/pins.yml');
      const first = safe<{ workflow_runs?: Array<{ updated_at?: unknown; created_at?: unknown }> }>('actions/workflows/pins.yml/runs?status=success&per_page=1')
        ?.workflow_runs?.[0];
      const ts = typeof first?.updated_at === 'string' ? first.updated_at : typeof first?.created_at === 'string' ? first.created_at : null;
      return { lastSuccessAt: ts, workflowState: typeof wf?.state === 'string' ? wf.state : null };
    },
  };
}
export function runStatusCli(argv: string[], client?: IssuesClient, opts: { commonGitDir?: string; now?: Date } = {}): CliResult {
  let stage = 2;
  try {
    const v = parseCli(argv, ['issues', 'models-changed', 'offline'], ['artifact', 'release', 'root']);
    if (v.help === true) return { exitCode: 0, stdout: USAGE, stderr: '' };
    stage = 1;
    const s = (k: string) => (typeof v[k] === 'string' ? v[k] : undefined);
    const root = path.resolve(s('root') ?? path.resolve(import.meta.dirname, '..', '..', '..'));
    const gitDir = opts.commonGitDir ?? (gitRun(root, ['rev-parse', '--path-format=absolute', '--git-common-dir']).out || path.join(root, '.git'));
    const now = opts.now ?? new Date();
    const st = path.join(gitDir, 'viewsesh', 'harness-eval', 'status.json');
    if (v.offline === true) return { exitCode: 0, stdout: formatOfflineStatusReport(st, now), stderr: '' };
    const [c, rel, art] = [client ?? createGhClient(root), s('release'), s('artifact')];
    const raw = art ? JSON.parse(fs.readFileSync(path.resolve(art), 'utf8')) : null;
    if (rel !== undefined) return { exitCode: 0, stdout: `${JSON.stringify(ensureHarnessReviewIssue(c, now, { releaseTag: rel }))}\n`, stderr: '' };
    const out = v.issues === true ? runStatusIssues(c, raw, now, { modelsChanged: v['models-changed'] === true }) : syncStatusSnapshot(c, gitDir, now);
    return { exitCode: 0, stdout: `${JSON.stringify(out)}\n`, stderr: '' };
  } catch (e) {
    return { exitCode: stage, stdout: '', stderr: `harness:status: ${(e as Error).message}\n${stage === 2 ? USAGE : ''}` };
  }
}
if (import.meta.main) finishCli(runStatusCli(process.argv.slice(2)));
