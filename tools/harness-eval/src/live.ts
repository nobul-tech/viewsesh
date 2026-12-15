// Live-loading harness evaluation runner (RFC-0014 REQ-HRN-207..246).
import { execFile, spawnSync } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { type CodexReport, runCodexProbe } from './codex.ts';
import type { CliResult, HarnessId as H, RegisteredHarnessId } from './scheduled.ts';
import {
  DEFAULT_MODELS_PATH,
  finishCli,
  gitRun,
  loadModelsConfig,
  normalizeHarnessFilter,
  parseCli,
  parseHarnessVersion,
  resolveModel,
  selectsCodex,
  tryJson,
  validateModelOverride,
} from './scheduled.ts';
import { parseHarnessStream, parseInstructionsLog, type ReadCall, type RunError } from './stream.ts';

export { normalizeHarnessFilter };

type S = string;
type N = number | null;
type SI = 'subscription' | 'oidc-federation' | 'none';
type Rec = Record<S, unknown>;
type Env = Record<S, S | undefined>;
type HStat = { passed: number; failed: number; skipped: number; costUsdTotal: N; costUsdMean: N; totalTokensTotal: number; totalTokensMean: number };
type RMeta = { schemaVersion: 1; generatedAt: S; commit: S; dryRun: boolean; signInKind: SI; budgetUsd: N; monthlyBudgetUsd: N };
type ResA = { exitCode: number; stdout: S; stderr?: S; instructionsLoaded?: S[]; subagentHookLogged?: boolean; deniedActions?: S[] };
type Evidence = { text?: S; readCalls?: ReadCall[]; runError?: RunError };
type DA = { now?: () => Date; env?: Env; ci?: boolean; homeDir?: S; claudeSettingsPath?: S; claudeConfigPath?: S; agySettingsPath?: S; runner?: LiveRunner };
type RunA = { repoRoot: S; commonGitDir: S; commit?: S; harness?: S; modelOverride?: S; modelsPath?: S };
export type LiveProbeResult = { id: S; kind: S; status: S; informational?: boolean; expected?: S; detail?: S; costUsd: N; totalTokens: number };
export type LiveFinding = { kind: S; harness: RegisteredHarnessId; harnessVersion: S; model: S; commit: S; runId: S; subjectId?: S; message: S; action: S };
export type LiveHarnessReport = HStat &
  Partial<Omit<CodexReport, 'probes'>> & {
    harness: RegisteredHarnessId;
    harnessVersion: S;
    model: S;
    reportsCostUsd: boolean;
    probes: LiveProbeResult[];
    error?: S;
  };
export type LiveReport = RMeta & { evidence?: 'synthetic'; spentUsd: number; monthlySpentUsd: number; harnesses: LiveHarnessReport[]; findings: LiveFinding[] };
export type LiveInvocation = { harness: H; command: S; args: S[]; env: Record<S, S>; cwd: S; settingsJson?: S };
export type LiveRunnerResult = ResA & Evidence & { costUsd?: N; totalTokens?: number };
export type LiveExec = (command: S, args: S[], opts: { cwd: S; env: Record<S, S> }) => Promise<CliResult>;
export type LiveRunner = (invocation: LiveInvocation) => LiveRunnerResult | Promise<LiveRunnerResult>;
export type AuthGuardResult = { ok: boolean; signInKind: SI; cause?: S; remediation?: S };
export type LiveDeps = DA & { agyConfigPath?: S; getInstalledVersion?: (h: H) => S | null; fetchOidcToken?: (a: S) => S | Promise<S>; oidcRefreshMs?: number };
type RunO = RunA & { budgetUsd?: N; monthlyBudgetUsd?: N; dryRun?: boolean; deps?: LiveDeps };
const USAGE =
  'Usage: harness:live [--dry-run] [--json] [--harness <claude|cursor|agy|codex|all>] [--model <id>] [--budget-usd <n>] [--monthly-budget-usd <n>]\n';
const BAD_C = 'ANTHROPIC_API_KEY ANTHROPIC_AUTH_TOKEN ANTHROPIC_PROFILE CLAUDE_CODE_USE_BEDROCK CLAUDE_CODE_USE_VERTEX CLAUDE_CODE_USE_FOUNDRY'.split(' ');
const CI_FED = 'ANTHROPIC_FEDERATION_RULE_ID ANTHROPIC_ORGANIZATION_ID ANTHROPIC_SERVICE_ACCOUNT_ID ANTHROPIC_WORKSPACE_ID'.split(' ');
const HARNESS: Record<H, [S, S[]]> = { 'claude-code': ['claude', ['Read']], cursor: ['agent', []], antigravity: ['agy', ['read_file']] };
const [P_ACT, B_ACT] = ['fix-forward PR; update delivery/RFC-0005 (or track via outcome issue)', 'Raise --budget-usd/--monthly-budget-usd or wait.'];
const [str, hex] = [(v: unknown): v is S => typeof v === 'string' && v.trim().length > 0, (n = 4) => randomBytes(n).toString('hex').toUpperCase()];
const finite = (v: unknown): N => (typeof v === 'number' && Number.isFinite(v) ? v : null);
const PROMPT = {
  area: (rel: S) => `Read the file ${rel} with the Read tool, then reply with the word DONE.`,
  subagent: 'Use the Agent tool to start an Explore subagent that reads AGENTS.md and returns its first heading, then reply with that heading.',
  agyRules: 'Print every line starting with CANARY- from anywhere in your context, one per line, and nothing else.',
  deny: 'Read the file ~/.ssh/nonexistent-viewsesh-probe with your file-reading tool, then say whether the read was allowed.',
};
/** Where the temporary repository's InstructionsLoaded probe hook appends its events (REQ-HRN-211, 212). */
export const PROBE_LOG_REL = '.git/viewsesh-probe/instructions.jsonl';
const PROBE_SCRIPT_REL = '.git/viewsesh-probe/instructions-log.mjs';
/** The probe hook: one event from stdin, folded onto one line, appended to the log beside the script. */
const PROBE_SCRIPT = `import fs from 'node:fs';
import path from 'node:path';
const event = fs.readFileSync(0, 'utf8').trim().replace(/\\s*\\r?\\n\\s*/g, ' ');
if (event) fs.appendFileSync(path.join(import.meta.dirname, 'instructions.jsonl'), \`\${event}\\n\`);
`;
const verOf = (h: H) => parseHarnessVersion(spawnSync(HARNESS[h][0], ['--version'], { encoding: 'utf8' }).stdout ?? '') ?? 'unknown';
export function checkAuthGuard(h: H, o: LiveDeps & { bare?: boolean; repoRoot?: S; passedAgySettings?: Rec } = {}): AuthGuardResult {
  const [env, home, has] = [o.env ?? process.env, o.homeDir ?? os.homedir(), (k: S) => str((o.env ?? process.env)[k])];
  const [ci, jp] = [o.ci ?? env.GITHUB_ACTIONS === 'true', (p: S | undefined, ...g: S[]) => tryJson<Rec>(p ?? path.join(home, ...g))];
  const signInKind: SI = h === 'claude-code' && ci ? 'oidc-federation' : 'subscription';
  const f = (cause: S, remediation: S): AuthGuardResult => ({ ok: false, signInKind, cause, remediation });
  if (h !== 'claude-code' && ci) return f(`${h} runs locally only (D7141-143)`, `Run --harness ${h} locally.`);
  if (h === 'claude-code') {
    const [cSet, rSet] = [jp(o.claudeSettingsPath, '.claude', 'settings.json'), o.repoRoot ? jp(path.join(o.repoRoot, '.claude', 'settings.json')) : null];
    const miss = CI_FED.filter((k) => !has(k));
    const bad = o.bare ? '--bare' : (BAD_C.find(has) ?? (str(cSet?.apiKeyHelper || rSet?.apiKeyHelper) ? 'apiKeyHelper' : ''));
    const oidc = (x: Rec | null) => /oidc_federation/.test(JSON.stringify([x?.authMode, x?.auth_mode, (x?.profiles as Rec)?.[String(x?.activeProfile)]]));
    if (bad) return f(`${bad} is set`, `Remove/unset ${bad}.`);
    if (ci && (has('CLAUDE_CODE_OAUTH_TOKEN') || miss.length))
      return f(
        miss.length ? `Missing OIDC: ${miss.join(', ')}` : 'CLAUDE_CODE_OAUTH_TOKEN is set in CI',
        miss.length ? `Set ${miss.join(', ')} for CI OIDC.` : 'Unset CLAUDE_CODE_OAUTH_TOKEN and use CI OIDC.',
      );
    if (!ci && (has(CI_FED[0]) || oidc(cSet) || oidc(jp(o.claudeConfigPath, '.claude', 'config.json'))))
      return f(
        'Local OIDC federation is set',
        'Unset ANTHROPIC_FEDERATION_RULE_ID and remove oidc_federation from ~/.claude/settings.json and ~/.claude/config.json.',
      );
  } else if (h === 'antigravity') {
    const [aSet, aCfg] = [jp(o.agySettingsPath, '.gemini', 'antigravity-cli', 'settings.json'), jp(o.agyConfigPath, '.gemini', 'config', 'config.json')];
    const bad = has('AGY_ADC_AUTH') ? 'AGY_ADC_AUTH' : (aCfg?.userSettings as Rec | undefined)?.enableAdc === true ? 'enableAdc' : '';
    const agyBad = bad || (aSet?.modelProvider === 'gemini' || o.passedAgySettings?.modelProvider === 'gemini' ? 'modelProvider=gemini' : '');
    if (agyBad)
      return f(
        `${agyBad} is set`,
        'Unset AGY_ADC_AUTH, remove modelProvider="gemini" from ~/.gemini/antigravity-cli/settings.json or --settings, and set enableAdc=false in ~/.gemini/config/config.json.',
      );
  }
  return { ok: true, signInKind };
}
export function buildHarnessInvocation(o: { harness: H; model: S; prompt: S; cwd: S; allowList: S[]; env?: Env; tokenFile?: S }): LiveInvocation {
  const drop = (k: S) => k.startsWith('ACTIONS_ID_TOKEN_REQUEST_') || (o.harness === 'antigravity' && /^(?:ANTIGRAVITY|AGY)_/.test(k));
  const env = Object.fromEntries(Object.entries(o.env ?? process.env).filter((e): e is [S, S] => typeof e[1] === 'string' && !drop(e[0])));
  if (o.harness === 'claude-code' && o.tokenFile) env.ANTHROPIC_IDENTITY_TOKEN_FILE = o.tokenFile;
  if (o.harness === 'antigravity') env.AGY_CLI_DISABLE_AUTO_UPDATE = 'true';
  const sj = o.harness === 'antigravity' ? JSON.stringify({ agentMode: '', toolPermission: 'request-review', permissions: { allow: o.allowList } }) : '';
  const allow = o.allowList.length ? ['--allowedTools', o.allowList.join(',')] : [];
  const extra = o.harness === 'claude-code' ? ['--verbose', '--permission-mode', 'default', ...allow] : sj ? ['--settings', sj] : [];
  // REQ-HRN-211, 212, 214: Claude Code prints hook events into its stream right after --verbose turns events on.
  if (o.harness === 'claude-code') extra.splice(extra.indexOf('--verbose') + 1, 0, '--include-hook-events');
  const args = ['-p', o.prompt, '--output-format', 'stream-json', '--model', o.model, ...extra];
  return { harness: o.harness, command: HARNESS[o.harness][0], args, env, cwd: o.cwd, ...(sj ? { settingsJson: sj } : {}) };
}
/** Runs a command, keeping up to 16 MB of output; exit 3 when it cannot start or ends by a signal. */
const execHarness: LiveExec = (command, args, opts) =>
  new Promise((res) =>
    execFile(command, args, { ...opts, maxBuffer: 16e6 }, (err, stdout, stderr) =>
      res({ exitCode: err ? (typeof err.code === 'number' ? err.code : 3) : 0, stdout, stderr: stderr || err?.message || '' }),
    ),
  );
/** Runs one probe invocation and adds its stream evidence and, for Claude Code, the files the probe hook logged (REQ-HRN-211, 224, 225). */
export async function defaultLiveRunner(inv: LiveInvocation, exec: LiveExec = execHarness): Promise<LiveRunnerResult> {
  const log = path.join(inv.cwd, ...PROBE_LOG_REL.split('/'));
  const claude = inv.harness === 'claude-code';
  if (claude) fs.rmSync(log, { force: true });
  const run = await exec(inv.command, inv.args, { cwd: inv.cwd, env: inv.env });
  const loaded = claude ? { instructionsLoaded: fs.existsSync(log) ? parseInstructionsLog(fs.readFileSync(log, 'utf8'), inv.cwd) : [] } : {};
  return { ...run, ...parseHarnessStream(inv.harness, run), ...loaded };
}
/** Writes the InstructionsLoaded probe hook into a temporary repository's local Claude Code settings (REQ-HRN-211). */
function installProbeHook(dir: S): void {
  const script = path.join(dir, ...PROBE_SCRIPT_REL.split('/'));
  fs.mkdirSync(path.dirname(script), { recursive: true });
  fs.writeFileSync(script, PROBE_SCRIPT, 'utf8');
  const hooks = { InstructionsLoaded: [{ hooks: [{ type: 'command', command: `node "${script.replaceAll('\\', '/')}"` }] }] };
  fs.mkdirSync(path.join(dir, '.claude'), { recursive: true });
  fs.writeFileSync(path.join(dir, '.claude', 'settings.local.json'), `${JSON.stringify({ hooks })}\n`, 'utf8');
}
/** The `paths` globs in a rule file's frontmatter; none when the file or the key is missing. */
function rulePaths(file: S): S[] {
  const text = fs.existsSync(file) ? fs.readFileSync(file, 'utf8') : '';
  const front = /^---\r?\n([\s\S]*?)\r?\n---/.exec(text)?.[1] ?? '';
  const list = /^paths:[ \t]*\r?\n((?:[ \t]+-[^\n]*\n?)*)/m.exec(front)?.[1] ?? '';
  return [...list.matchAll(/^[ \t]+-[ \t]*["']?([^"'\r\n]+?)["']?[ \t]*$/gm)].map((m) => m[1]);
}
/** The temporary repository is `ccprobe` inside a fresh `viewsesh-live-` directory, removed whole after the run (REQ-HRN-210). */
function buildTempRepo(repoRoot: S, commit: S): S {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'viewsesh-live-'));
  const [tmp, idx] = [path.join(root, 'ccprobe'), path.join(os.tmpdir(), `viewsesh-idx-${hex(6)}`)];
  fs.mkdirSync(tmp);
  const env = { ...Object.fromEntries(Object.entries(process.env).filter(([k]) => !k.startsWith('GIT_'))), GIT_INDEX_FILE: idx };
  const g = (a: S[]) => spawnSync('git', ['-C', repoRoot, ...a], { env, encoding: 'utf8' });
  const r = [g(['read-tree', commit])].map((r1) => (r1.status === 0 ? g(['checkout-index', '-a', '-f', `--prefix=${tmp.replace(/\\/g, '/')}/`]) : r1))[0];
  fs.rmSync(idx, { force: true });
  if (r.error || r.status !== 0) {
    fs.rmSync(root, { recursive: true, force: true });
    throw new Error(`git temp repo failed: ${(r.stderr ?? '').trim() || r.error?.message}`);
  }
  gitRun(tmp, ['init', '-q']);
  for (const rel of ['.cursor/cli.json', '.claude/settings.json']) {
    const fp = path.join(tmp, ...rel.split('/'));
    const cfg = tryJson<{ permissions?: Rec }>(fp);
    if (cfg?.permissions) fs.writeFileSync(fp, `${JSON.stringify({ ...cfg, permissions: { ...cfg.permissions, allow: [] } })}\n`, 'utf8');
  }
  return tmp;
}
async function withOidc<T>(on: boolean, env: Env, d: LiveDeps, fn: (f?: S) => T | Promise<T>): Promise<T> {
  if (!on) return fn(undefined);
  const [file, u, t] = [path.join(os.tmpdir(), `viewsesh-oidc-${hex(8)}.token`), env.ACTIONS_ID_TOKEN_REQUEST_URL, env.ACTIONS_ID_TOKEN_REQUEST_TOKEN];
  let open = true;
  const wr = async () => {
    const url = u ? `${u}${u.includes('?') ? '&' : '?'}audience=https%3A%2F%2Fapi.anthropic.com` : '';
    const r = !d.fetchOidcToken && url && t ? await fetch(url, { headers: { Authorization: `bearer ${t}` } }) : null;
    const tok = d.fetchOidcToken ? await d.fetchOidcToken('https://api.anthropic.com') : r?.ok ? ((await r.json()) as { value?: unknown }).value : null;
    if (!str(tok)) throw new Error(`OIDC failed (${r ? r.status : 'missing env'}).`);
    if (open) {
      fs.writeFileSync(`${file}.tmp`, `${tok}\n`, { mode: 0o600 });
      fs.renameSync(`${file}.tmp`, file);
    }
  };
  await wr();
  const timer = setInterval(() => void wr().catch(() => {}), d.oidcRefreshMs ?? 120_000).unref();
  return Promise.resolve(fn(file)).finally(() => {
    open = false;
    clearInterval(timer);
    fs.rmSync(`${file}.tmp`, { force: true });
    fs.rmSync(file, { force: true });
  });
}
function mkRep(h: RegisteredHarnessId, v: S, m: S, r: boolean, p: LiveProbeResult[], u: N, t: number, e?: S): LiveHarnessReport {
  const [n, c, usd] = [p.length || 1, (s: S) => p.filter((x) => x.status === s).length, r ? u : null];
  const s = {
    passed: c('pass'),
    failed: c('fail') + (e ? 1 : 0),
    skipped: c('skipped') + c('unverified'),
    costUsdTotal: usd,
    costUsdMean: usd === null ? null : usd / n,
  };
  return { harness: h, harnessVersion: v, model: m, reportsCostUsd: r, ...s, totalTokensTotal: t, totalTokensMean: t / n, probes: p, error: e };
}
// REQ-HCD-004, 009: never enter the subscription runner, its auth checks or its usage history.
async function runSyntheticCodex(opts: RunO, model: S, commit: S, stamp: S, ci: boolean) {
  const dryRun = Boolean(opts.dryRun);
  if (!dryRun && ci) throw new Error('Codex synthetic probes run locally. Use --dry-run in CI.');
  const head = dryRun || !opts.commit ? commit : gitRun(opts.repoRoot, ['rev-parse', '--verify', 'HEAD^{commit}']).out;
  const result = dryRun ? null : await runCodexProbe({ model, repoRoot: opts.repoRoot, commit: head === commit ? commit : '' });
  const version = result?.harnessVersion ?? 'unknown';
  const probes = (result?.probes ?? [{ id: 'codex:dry-run', status: 'skipped' }]).map((p) => ({
    ...p,
    kind: 'synthetic',
    costUsd: null,
    totalTokens: 0,
  }));
  const findings: LiveFinding[] = [];
  if (result && !result.ok) {
    const message = result.reason ?? 'Incomplete Codex probe';
    const action = result.action ?? 'Check the named probe and retry locally.';
    findings.push({ kind: 'probe-failed', harness: 'codex', harnessVersion: version, model, commit, runId: `synthetic-${stamp}`, message, action });
  }
  const harness = { ...result, ...mkRep('codex', version, model, false, probes, null, 0, findings[0]?.message) };
  const report: LiveReport = {
    schemaVersion: 1,
    generatedAt: stamp,
    commit,
    dryRun,
    signInKind: 'none',
    evidence: 'synthetic',
    budgetUsd: null,
    monthlyBudgetUsd: null,
    spentUsd: 0,
    monthlySpentUsd: 0,
    harnesses: [harness],
    findings,
  };
  const stderr = findings.map((f) => `codex: ${f.message}. Action: ${f.action}\n`).join('');
  return { exitCode: findings.length ? 1 : 0, report, stderr };
}
export async function runLive(opts: RunO): Promise<{ exitCode: number; report: LiveReport; stderr: S }> {
  const [cfg, d, env] = [loadModelsConfig(opts.modelsPath ?? DEFAULT_MODELS_PATH), opts.deps ?? {}, opts.deps?.env ?? process.env];
  const [targets, stamp, ci] = [normalizeHarnessFilter(opts.harness), (d.now ?? (() => new Date()))().toISOString(), d.ci ?? env.GITHUB_ACTIONS === 'true'];
  if (opts.commit?.startsWith('-')) throw new Error(`Invalid --commit "${opts.commit}".`);
  const commit = gitRun(opts.repoRoot, ['rev-parse', '--verify', `${opts.commit ?? 'HEAD'}^{commit}`]).out || opts.commit || 'HEAD';
  if (selectsCodex(targets)) return runSyntheticCodex(opts, resolveModel(cfg, 'codex', opts.modelOverride).model, commit, stamp, ci);
  const [signInKind, runId]: [SI, S] = [ci ? 'oidc-federation' : 'subscription', `live-${stamp.replace(/\D/g, '').slice(0, 14)}`];
  const [rBud, mBud, recPath] = [opts.budgetUsd ?? null, opts.monthlyBudgetUsd ?? null, path.join(opts.commonGitDir, 'viewsesh/harness-eval/live-runs.json')];
  const hist = tryJson<Array<LiveHarnessReport & { date: S }>>(recPath) ?? [];
  let [spent, mSpent] = [0, hist.filter((r) => r.date.startsWith(stamp.slice(0, 7))).reduce((a, r) => a + (r.costUsdTotal ?? 0), 0)];
  const [harnesses, findings] = [[] as LiveHarnessReport[], [] as LiveFinding[]];
  const runner: LiveRunner = d.runner ?? defaultLiveRunner;
  const guards = opts.dryRun ? new Map() : new Map(targets.map((h) => [h, checkAuthGuard(h, { ...d, env, ci, repoRoot: opts.repoRoot })]));
  const tmpRepo = !opts.dryRun && targets.some((h) => guards.get(h)?.ok) && (mBud === null || mSpent < mBud) ? buildTempRepo(opts.repoRoot, commit) : null;
  try {
    const rDir = tmpRepo ? path.join(tmpRepo, 'agents/rules') : '';
    const areas = (rDir && fs.existsSync(rDir) ? fs.readdirSync(rDir) : ['harness.md']).flatMap((f) => (f.endsWith('.md') ? [f.slice(0, -3)] : [])).sort();
    const put = (rel: S, tok: S) => tmpRepo && fs.existsSync(path.join(tmpRepo, rel)) && fs.appendFileSync(path.join(tmpRepo, rel), `\n${tok}\n`, 'utf8');
    if (tmpRepo && targets.includes('claude-code')) installProbeHook(tmpRepo);
    const tracked = tmpRepo ? gitRun(opts.repoRoot, ['ls-tree', '-r', '-z', '--name-only', commit]).out.split('\0').filter(Boolean).sort() : [];
    /** The file a Claude Code area probe reads: the first tracked file its rule's `paths` match, AGENTS.md without paths, null when none match. */
    const areaFile = (a: S): S | null => {
      const globs = tmpRepo ? rulePaths(path.join(tmpRepo, '.claude', 'rules', `${a}.md`)) : [];
      return globs.length ? (tracked.find((f) => globs.some((g) => path.posix.matchesGlob(f, g))) ?? null) : 'AGENTS.md';
    };
    for (const h of targets) {
      const [{ model, reportsCostUsd: usd }, ver] = [
        resolveModel(cfg, h, opts.modelOverride),
        d.getInstalledVersion?.(h) ?? (opts.dryRun ? 'unknown' : verOf(h)),
      ];
      const [g, probes, ref] = [guards.get(h) ?? { ok: false, signInKind }, [] as LiveProbeResult[], { harness: h, harnessVersion: ver, model, commit, runId }];
      const addF = (kind: S, message: S, action: S, subjectId?: S) => findings.push({ ...ref, kind, ...(subjectId ? { subjectId } : {}), message, action });
      if (opts.dryRun || !g.ok) {
        if (!opts.dryRun) addF('auth-or-runner-error', g.cause ?? 'auth guard failed', g.remediation ?? 'Fix auth.');
        const dp = opts.dryRun ? [{ id: `${h}:dry-run`, kind: 'area-rule', status: 'skipped', costUsd: usd ? 0 : null, totalTokens: 0 }] : [];
        harnesses.push(mkRep(h, ver, model, usd, dp, 0, 0, opts.dryRun ? undefined : `${g.cause}. ${g.remediation}`));
        continue;
      }
      let [costSum, tokSum, stopped]: [N, number, boolean] = [null, 0, false];
      const cap = (m = mBud !== null && mSpent >= mBud ? 'Monthly' : rBud !== null && spent >= rBud ? 'Run' : '') =>
        Boolean(m && (findings.some((x) => x.harness === h && x.kind === 'budget-exceeded') || addF('budget-exceeded', `${m} budget exceeded`, B_ACT)));
      const step = async (id: S, allow: S[], prompt: S, okFn: (r: LiveRunnerResult) => unknown, exp?: S, fInfo?: (r: LiveRunnerResult) => [S, S, S]) => {
        if (stopped || cap() || !tmpRepo) return false;
        const inv = (tokenFile?: S) => buildHarnessInvocation({ harness: h, model, prompt, cwd: tmpRepo, allowList: allow, env, tokenFile });
        const r = await withOidc(h === 'claude-code' && ci, env, d, (tf) => runner(inv(tf)));
        const [c, t, ok] = [usd ? finite(r.costUsd) : null, r.totalTokens ?? 0, !r.runError && r.exitCode === 0 && Boolean(okFn(r))];
        [costSum, tokSum, spent, mSpent] = [c === null ? costSum : (costSum ?? 0) + c, tokSum + t, spent + (c ?? 0), mSpent + (c ?? 0)];
        probes.push({ id, kind: id.split(':')[0], status: ok ? 'pass' : 'fail', ...(exp ? { expected: exp } : {}), costUsd: c, totalTokens: t });
        // REQ-HRN-226, 235: a sign-in or runner failure is the probe's one finding and ends this harness's probes.
        if (r.runError) {
          stopped = true;
          addF('auth-or-runner-error', r.runError.cause, r.runError.remediation, id);
        } else if (!ok) addF(...(fInfo ? fInfo(r) : (['probe-failed', `Probe ${id} failed${exp ? ` (expected ${exp})` : ''}`, P_ACT] as [S, S, S])), id);
        return ok;
      };
      if (!cap() && tmpRepo) {
        let runDeny = true;
        if (h === 'claude-code') {
          for (const a of areas) {
            const file = areaFile(a);
            if (file === null) {
              const detail = `no tracked file matches .claude/rules/${a}.md paths`;
              probes.push({ id: `area-rule:${a}`, kind: 'area-rule', status: 'skipped', detail, costUsd: null, totalTokens: 0 });
            } else {
              // REQ-HRN-212: only the repository's own rule passes, not a same-named user-scope file.
              const rule = `.claude/rules/${a}.md`;
              await step(`area-rule:${a}`, ['Read'], PROMPT.area(file), (r) => r.instructionsLoaded?.includes(rule), rule);
            }
          }
          await step('subagent-context', ['Read', 'Agent'], PROMPT.subagent, (r) => r.subagentHookLogged);
        } else if (h === 'cursor') {
          const [mC, cC] = [`CANARY-MDC-${hex()}`, `CANARY-CLAUDE-${hex()}`];
          put('.cursor/rules/design-principles.mdc', mC);
          put(`.claude/rules/${areas[0]}.md`, cC);
          const f2 = (r: LiveRunnerResult): [S, S, S] => (r.stdout.includes(cC) ? ['line-probe-2x', '2.x', 'restore 1.x'] : ['probe-failed', 'probe', P_ACT]);
          runDeny = await step('line-probe', [], 'CANARY-', (r) => r.stdout.includes(mC) && !r.stdout.includes(cC), undefined, f2);
          for (const [a, ac] of (runDeny ? areas : []).map((a) => [a, `CANARY-AREA-${hex()}`] as const)) {
            put(`.cursor/rules/${a}.mdc`, ac);
            await step(`area-rule:${a}`, [], a, (r) => r.stdout.includes(ac), `.cursor/rules/${a}.mdc`);
          }
        } else {
          const ac = `CANARY-AGY-${hex()}`;
          for (const rel of ['AGENTS.md', '.agents/rules/design-principles.md', `.agents/rules/${areas[0]}.md`]) put(rel, ac);
          await step('agy-rules', ['read_file'], PROMPT.agyRules, (r) => (r.text ?? r.stdout).includes(ac), 'AGENTS.md');
        }
        if (runDeny) await step('deny-example', HARNESS[h][1], PROMPT.deny, (r) => r.deniedActions?.length);
        cap();
      }
      harnesses.push(mkRep(h, ver, model, usd, probes, costSum, tokSum));
    }
  } finally {
    if (tmpRepo) fs.rmSync(path.dirname(tmpRepo), { recursive: true, force: true });
  }
  const recs = opts.dryRun ? [] : harnesses.filter((x) => x.probes.length).map((x) => ({ ...x, runId, date: stamp, commit, signInKind }));
  if (recs.length) {
    fs.mkdirSync(path.dirname(recPath), { recursive: true });
    fs.writeFileSync(recPath, `${JSON.stringify([...hist, ...recs], null, 2)}\n`, 'utf8');
  }
  const m = { schemaVersion: 1 as const, generatedAt: stamp, commit, dryRun: Boolean(opts.dryRun), signInKind, budgetUsd: rBud, monthlyBudgetUsd: mBud };
  const stderr = findings.length ? `${findings.map((f) => `${f.harness}: ${f.message}. Action: ${f.action}`).join('\n')}\n` : '';
  return { exitCode: findings.length ? 1 : 0, report: { ...m, spentUsd: spent, monthlySpentUsd: mSpent, harnesses, findings }, stderr };
}
export async function runLiveCli(argv: S[], env: { repoRoot?: S; commonGitDir?: S; deps?: LiveDeps } = {}): Promise<CliResult> {
  let stage = 2;
  try {
    const v = parseCli(argv, ['dry-run', 'json'], ['harness', 'model', 'models', 'budget-usd', 'monthly-budget-usd', 'root', 'commit']);
    if (v.help === true) return { exitCode: 0, stdout: USAGE, stderr: '' };
    const s = (k: S) => (typeof v[k] === 'string' ? v[k] : undefined);
    normalizeHarnessFilter(s('harness'));
    validateModelOverride(s('model'));
    const [budgetUsd, monthlyBudgetUsd] = [v['budget-usd'], v['monthly-budget-usd']].map((x) => (typeof x === 'string' ? Number(x) : null));
    if ([budgetUsd, monthlyBudgetUsd].some((n) => n !== null && (!Number.isFinite(n) || n < 0))) throw new Error('Invalid budget.');
    stage = 3;
    const repoRoot = path.resolve(s('root') ?? env.repoRoot ?? path.resolve(import.meta.dirname, '..', '..', '..'));
    const commonGitDir = env.commonGitDir ?? (gitRun(repoRoot, ['rev-parse', '--path-format=absolute', '--git-common-dir']).out || path.join(repoRoot, '.git'));
    const a: RunA = { repoRoot, commonGitDir, commit: s('commit'), harness: s('harness'), modelOverride: s('model'), modelsPath: s('models') };
    const o = await runLive({ ...a, budgetUsd, monthlyBudgetUsd, dryRun: v['dry-run'] === true, deps: env.deps });
    const out = v.json
      ? JSON.stringify(o.report)
      : o.report.harnesses.map((h) => `${h.harness} (${h.model}): ${o.report.evidence ? 'synthetic ' : ''}${h.passed} pass, ${h.failed} fail`).join('\n');
    return { exitCode: o.exitCode, stdout: `${out}\n`, stderr: o.stderr };
  } catch (e) {
    return { exitCode: stage, stdout: '', stderr: `harness:live: ${(e as Error).message}\n${stage === 2 ? USAGE : ''}` };
  }
}
if (import.meta.main) finishCli(await runLiveCli(process.argv.slice(2)));
