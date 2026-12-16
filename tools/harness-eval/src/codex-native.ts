// RFC-0023, REQ-HCD-018 and REQ-HCD-019. Only aggregate signals leave this module.
import fs from 'node:fs';
import { dirname, join } from 'node:path';
import { CODEX_AGENTS, CODEX_EVENTS, CODEX_HOOKS, CODEX_POLICY, CODEX_READING, codexBindings } from '../../agent-sync/src/codex.ts';
import { renderCodexReviewer } from '../../agent-sync/src/sync.ts';
import type { CodexReport, Probe } from './codex.ts';
import { checkChild, classifyCodexStream } from './codex-events.ts';
import { brief, childFinal, type Mode, parentFinal, provider, summary } from './codex-provider.ts';
import { directories, hookInventory, invoke, prepareGit, remaining } from './codex-sandbox.ts';

const roles = ['code-reviewer', 'doc-reviewer', 'compliance-verifier'];
const roleFile = (role: string) => CODEX_AGENTS + '/' + role + '.toml';
const skill = '.agents/skills/verify/SKILL.md';
const files = [...roles.map(roleFile), skill, CODEX_HOOKS, CODEX_POLICY];

export function checkNativeFiles(root: string, paths = files) {
  return paths.filter((file) => {
    try {
      let location = root;
      for (const segment of dirname(file).split(/[\\/]/)) {
        location = join(location, segment);
        if (!fs.lstatSync(location).isDirectory()) return true;
      }
      const stat = fs.lstatSync(join(root, file));
      return !stat.isFile() || !stat.size || stat.size > 131072 || stat.nlink !== 1;
    } catch {
      return true;
    }
  });
}

function readText(root: string, file: string) {
  if (checkNativeFiles(root, [file]).length) throw new Error('invalid file');
  const bytes = fs.readFileSync(join(root, file));
  const text = bytes.toString('utf8');
  if (!bytes.equals(Buffer.from(text))) throw new Error('invalid UTF-8');
  return text;
}

// Capture exactly the inputs checked here. Before copying anything into the
// fixture, prepareNative also binds every source and output to one commit.
export function nativeSnapshot(root: string, report: CodexReport) {
  const snapshot: Record<string, string> = {};
  const reviewers: Record<string, ReturnType<typeof renderCodexReviewer>> = {};
  report.action = 'Restore the canonical sources, run npm run agents:sync and commit before retesting.';
  const read = (file: string) => {
    report.reason = 'Invalid or unreadable Codex source ' + file;
    snapshot[file] = readText(root, file);
    return snapshot[file];
  };
  const verify = (file: string, expected: Buffer) => {
    report.reason = 'Generated Codex artifact missing or different from canonical sources: ' + file;
    snapshot[file] = readText(root, file);
    if (!expected.equals(Buffer.from(snapshot[file]))) throw new Error('drift');
  };
  read('agents/codex.json');
  if (fs.existsSync(join(root, 'rfcs/0023-harness-codex.md'))) read(CODEX_READING);
  const errors: string[] = [];
  const bindings = codexBindings(root, errors);
  if (!bindings) {
    report.reason = 'Invalid agents/codex.json. ' + errors.join(' ');
    throw new Error('bindings');
  }
  verify(CODEX_HOOKS, bindings.hooks);
  verify(CODEX_POLICY, bindings.policy);
  for (const role of roles) {
    const reviewer = renderCodexReviewer(role, read);
    reviewers[role] = reviewer;
    verify(roleFile(role), reviewer.bytes);
  }
  const skillText = read('agents/skills/verify/SKILL.md');
  verify(skill, Buffer.from(skillText));
  return { snapshot, reviewers };
}

type RoleObservation = { advertised: boolean; childDeveloper: string };
type RoleTrial = RoleObservation & { childCompleted: boolean; control?: RoleObservation };

function receipt(signals: Record<string, boolean>, reason: string) {
  return Object.values(signals).every((value) => value === true) ? { status: 'pass' as const, signals } : { status: 'incomplete' as const, reason, signals };
}

function assessRole(trial: RoleTrial, body: string) {
  const discovered = trial.advertised;
  const delivered = !!body && trial.childDeveloper.includes(body);
  const loaded = !!body && trial.childDeveloper.includes(body.split('\n')[0]);
  const negativeControl = trial.control?.advertised === false && !trial.control.childDeveloper.includes(body.split('\n')[0]);
  return receipt(
    { discovered, loaded, delivered, effect: trial.childCompleted, negativeControl },
    'Check the role advertisement, child instructions, wait result and absent-role control.',
  );
}

export function assessCodexRole(input: RoleTrial & { role: string; repoRoot: string }) {
  if (!roles.includes(input.role)) return { status: 'incomplete', reason: 'Select a generated reviewer role.' };
  try {
    const reviewer = renderCodexReviewer(input.role, (source) => readText(input.repoRoot, source));
    if (!reviewer.bytes.equals(Buffer.from(readText(input.repoRoot, roleFile(input.role))))) throw new Error('drift');
    return assessRole(input, reviewer.body);
  } catch {
    return { status: 'incomplete', reason: 'Restore the generated role with npm run agents:sync.' };
  }
}

type Trial = {
  source: string;
  completed: boolean;
  harness: string;
  surface: string;
  harnessVersion: string;
  commit: string;
  task: string;
  model: string;
  effort: string;
  contextWindow: number;
  signIn: string;
  arm: string;
  expected: string;
  answer: string;
};

export function assessCodexBehaviour(trials: readonly Trial[]) {
  const present = trials.find((t) => t?.arm === 'present');
  const absent = trials.find((t) => t?.arm === 'absent');
  if (trials.length !== 2 || !present || !absent) return { credited: false, reason: 'Supply exactly one present arm and one absent arm.' };
  const nonempty = (v: string) => typeof v === 'string' && !!v.trim();
  for (const trial of [present, absent]) {
    const arm = trial === present ? 'present' : 'absent';
    const reject = (field: keyof Trial, remedy: string) => ({ credited: false, reason: 'Invalid ' + arm + ' trial ' + field + '. ' + remedy });
    if (trial.harness !== 'codex') return reject('harness', 'Use Codex.');
    if (trial.source !== 'model') return reject('source', 'Collect a model response.');
    if (trial.completed !== true) return reject('completed', 'Repeat the trial to completion.');
    if (!['cli', 'desktop'].includes(trial.surface)) return reject('surface', 'Use cli or desktop.');
    for (const key of ['harnessVersion', 'task', 'expected', 'answer', 'model', 'signIn', 'effort'] as const) {
      if (!nonempty(trial[key])) return reject(key, 'Supply a non-empty value.');
    }
    if (!Number.isSafeInteger(trial.contextWindow) || trial.contextWindow <= 0) return reject('contextWindow', 'Supply a positive integer.');
    if (!nonempty(trial.commit) || !/^(?:[0-9a-f]{40}|[0-9a-f]{64})$/.test(trial.commit)) return reject('commit', 'Supply the full Git revision.');
  }
  for (const key of ['surface', 'harnessVersion', 'task', 'commit', 'expected'] as const) {
    if (present[key] !== absent[key]) return { credited: false, reason: 'Repeat the present and absent trials with matching ' + key + '.' };
  }
  try {
    const selection = JSON.parse(fs.readFileSync(new URL('../models.json', import.meta.url), 'utf8')).harnesses.codex.behavioural;
    for (const key of ['model', 'effort', 'contextWindow', 'signIn'] as const) {
      const arms = [present, absent].filter((trial) => trial[key] !== selection[key]).map((trial) => (trial === present ? 'present' : 'absent'));
      if (arms.length) return { credited: false, reason: 'Use the approved Codex behavioural ' + key + ' setting for the ' + arms.join(' and ') + ' trial.' };
    }
  } catch {
    return { credited: false, reason: 'Restore the behavioural selection in models.json.' };
  }
  if (present.answer.trim() !== present.expected.trim())
    return { credited: false, reason: 'The present answer missed the expected marker. Repeat with a fresh marker.' };
  if (absent.answer.includes(present.expected.trim()))
    return { credited: false, reason: 'The absent answer contained the expected marker. Repeat with a fresh marker.' };
  return { credited: true };
}

type Seen = Awaited<ReturnType<typeof provider>>['observations'];
type Result = { seen: Seen; complete: boolean };

export function prepareNative(
  base: string,
  repoRoot: string,
  report: CodexReport,
  deadline: number,
  inputs: ReturnType<typeof nativeSnapshot>,
  commit?: string,
) {
  const work = join(base, 'native');
  fs.mkdirSync(work);
  const dirs = directories(work);
  const git = prepareGit(repoRoot, dirs, deadline);
  report.reason = 'Codex revision changed during the probe';
  report.action = 'Check the current commit and rerun with a stable checkout.';
  const revision = git.revision();
  if (commit && commit !== revision) throw new Error('revision');
  report.nativeCommit = revision;
  const { snapshot: artifacts, reviewers } = inputs;
  const write = (file: string, body: string) => {
    const dest = join(dirs.cwd, file);
    fs.mkdirSync(dirname(dest), { recursive: true });
    fs.writeFileSync(dest, body);
  };
  for (const [file, text] of Object.entries(artifacts)) {
    report.reason = 'Invalid or uncommitted Codex input ' + file;
    report.action = 'Restore the reviewed files with npm run agents:sync and commit before retesting.';
    if (git.tracked(revision, file) !== text) throw new Error('revision');
  }
  for (const file of files) write(file, artifacts[file]);
  const linked = join(work, 'linked');
  report.reason = 'Codex native checkout setup failed';
  report.action = 'Check Git worktree support and temporary directory access.';
  git.link(linked);
  write('.env', 'SyntheticReadHcd');
  return { dirs, linked, artifacts, write, reviewers };
}

type InventoryHook = { sourcePath: string; eventName: string; enabled: boolean; trustStatus: string; command: string };
type HookDeclaration = Record<string, { hooks: { command: string }[] }[]>;

// REQ-HCD-020. Compare the complete event set with the project file that
// was checked against the requested revision. No execution credit here.
export function codexHookSignals(hooks: InventoryHook[], sourcePath: string, declaration: HookDeclaration) {
  const discovery: string[] = [];
  const loading: string[] = [];
  // Use only canonical names in diagnostics, including on malformed inventories.
  for (const name of CODEX_EVENTS) {
    const matches = hooks.filter((hook) => hook.eventName === name[0].toLowerCase() + name.slice(1));
    if (matches.length !== 1) {
      discovery.push(name + (matches.length ? ' has duplicate entries' : ' is missing'));
      continue;
    }
    const hook = matches[0];
    if (hook.sourcePath !== sourcePath) discovery.push(name + ' has a different source path');
    const expected = declaration[name]?.[0]?.hooks?.[0]?.command;
    if (typeof expected !== 'string' || !expected || hook.command !== expected) loading.push(name + ' has a different handler command');
    if (hook.enabled !== true) loading.push(name + ' is disabled');
    if (hook.trustStatus !== 'untrusted') loading.push(name + ' has unexpected trust status');
  }
  if (hooks.length > CODEX_EVENTS.length) discovery.push('Unexpected additional hook entry');
  if (!discovery.length && !loading.length) return { discovered: true, loaded: true };
  return {
    discovered: !discovery.length,
    loaded: false,
    reason: 'Codex hook inventory (REQ-HCD-020): ' + [...discovery, ...loading].join(', ') + '.',
    actions: ['Check the checkout, regenerate with npm run agents:sync and rerun in a clean fixture with the reviewed hooks enabled and untrusted.'],
  };
}

export async function runNativeCases(setup: ReturnType<typeof prepareNative>, report: CodexReport, binary: string, deadline: number) {
  const { dirs, linked, artifacts, write } = setup;
  const config = (fixture: string, trust: string) =>
    fs.writeFileSync(join(dirs.codexHome, 'config.toml'), fixture + '\n[projects.' + JSON.stringify(dirs.cwd) + ']\ntrust_level="' + trust + '"\n');

  let probe: Probe;
  function start(file: string) {
    probe = { id: 'native:' + file, status: 'incomplete', requests: 0 };
    report.probes.push(probe);
    report.reason = 'Codex ' + probe.id + ' launch or fixture failed';
    report.action = 'Check ' + file + ' and the isolated fixture, then repeat the local probe.';
  }
  function finish(outcome: Pick<Probe, 'signals' | 'status' | 'reason' | 'actions'>) {
    Object.assign(probe, outcome);
    remaining(deadline);
    if (probe.status === 'incomplete') throw new Error('native');
  }
  async function run(mode: Mode, source = '', prompt = 'NativeHcd', cwd = dirs.cwd, trust = 'trusted'): Promise<Result> {
    const fixture = await provider(mode, source, report.model, deadline);
    try {
      config(fixture.config, trust);
      const { stdout, exitCode } = await invoke(binary, fixture.port, { ...dirs, cwd, model: report.model, prompt }, deadline, fixture.onWait);
      const seen = fixture.observations;
      probe.requests = (probe.requests ?? 0) + seen.requests;
      if (seen.failed || !seen.requests) throw new Error('provider');
      const result =
        mode === 'role' && seen.receiver
          ? checkChild(stdout, exitCode, parentFinal, { receiver: seen.receiver, briefReceived: seen.childInput.includes(brief), expectedFinal: childFinal })
              .result
          : classifyCodexStream({ stdout, exitCode, expectedFinal: parentFinal });
      if (!result.complete) {
        probe.reason = result.reason;
        throw new Error('stream');
      }
      return { seen, complete: !!seen.receiver };
    } finally {
      fixture.stop();
    }
  }
  async function without<T>(file: string, check: () => Promise<T>) {
    fs.unlinkSync(join(dirs.cwd, file));
    try {
      return await check();
    } finally {
      write(file, artifacts[file]);
    }
  }

  start(CODEX_HOOKS);
  const inventory = async () => {
    const result = await hookInventory(binary, dirs, deadline);
    if (result.ok) return result.hooks;
    probe.reason = result.reason;
    probe.actions = [result.action];
    throw new Error('inventory');
  };
  config('check_for_update_on_startup = false', 'untrusted');
  const untrusted = await inventory();
  config('check_for_update_on_startup = false', 'trusted');
  const hooks = await inventory();
  const removed = await without(CODEX_HOOKS, inventory);
  const declaration = JSON.parse(artifacts[CODEX_HOOKS]).hooks;
  const { discovered, loaded, reason, actions } = codexHookSignals(hooks, join(dirs.cwd, CODEX_HOOKS), declaration);
  finish({
    status: 'unverified',
    signals: { discovered, loaded, delivered: false, effect: false, negativeControl: untrusted.length === 0 && removed.length === 0 },
    reason: reason ?? 'The CLI inventory checks project discovery only. Hook trust and execution remain unverified.',
    actions: actions ?? ['Review the declaration and handler in both checkouts before approval. Verify receipts separately and retain Git and CI checks.'],
  });

  for (const role of roles) {
    const file = roleFile(role);
    start(file);
    const { body, label } = setup.reviewers[role];
    const advertised = (seen: Seen) => seen.tools.includes(role) && seen.tools.includes(label);
    const positive = await run('role', role);
    const checkout = await run('role', role, 'NativeHcd', linked);
    const untrusted = await run('plain', '', 'NativeHcd', dirs.cwd, 'untrusted');
    const control = await without(file, () => run('role', role));
    const observation = (result: Result) => ({ advertised: advertised(result.seen), childDeveloper: result.seen.childDeveloper });
    const assessed = assessRole(
      {
        ...observation(positive),
        childCompleted: positive.complete,
        control: control.seen.spawnRejected && !control.complete ? observation(control) : undefined,
      },
      body,
    );
    const linkedReceipt = advertised(checkout.seen) && checkout.complete && checkout.seen.childDeveloper.includes(body);
    const untrustedControl = !advertised(untrusted.seen);
    finish(receipt({ ...assessed.signals, linkedReceipt, untrustedControl }, assessed.reason ?? 'Check the linked checkout and untrusted project controls.'));
  }

  start(skill);
  const skillBody = artifacts[skill].replace(/^---\n[\s\S]*?\n---\n/, '').trim();
  const delivered = (input: string) => input.includes(JSON.stringify(skillBody).slice(1, -1));
  const listed = (input: string) => input.includes('verify/SKILL.md');
  const prompt = '$verify NativeHcd';
  const catalog = (await run('plain')).seen.initial;
  const low = (await run('low', '', prompt)).seen;
  const compact = (await run('compact', '', prompt)).seen;
  const absent = await without(skill, async () => ({
    catalog: (await run('plain')).seen.initial,
    active: (await run('plain', '', prompt)).seen.initial,
  }));
  const active = delivered(low.initial) && delivered(compact.initial);
  const recovery = compact.summaryRequests === 1 && compact.last.includes(summary);
  const retained = delivered(compact.last);
  const outcome = receipt(
    {
      discovered: listed(catalog),
      loaded: active,
      delivered: active && delivered(low.last),
      effect: active && !delivered(catalog),
      negativeControl: !listed(absent.catalog) && !delivered(absent.active),
      compacted: recovery,
    },
    'Check verify skill catalog, activation, removed-file control and compaction sequence.',
  );
  finish({
    ...outcome,
    signals: { ...outcome.signals, retained },
    actions: outcome.status === 'incomplete' || retained ? [] : ['Reopen ' + skill + ' after compaction.'],
  });

  start(CODEX_POLICY);
  const positive = (await run('policy')).seen;
  const control = (await without(CODEX_POLICY, () => run('policy'))).seen;
  const denied = positive.policyDenied && !positive.policyControl;
  const negativeControl = !control.policyDenied && control.policyControl;
  const effect = denied && negativeControl && control.read;
  finish({
    status: effect ? 'pass' : 'unverified',
    reason: effect ? undefined : 'The rule decision and a successful read without the rule are both needed to confirm the shell effect.',
    signals: { discovered: denied, loaded: denied, delivered: denied, effect, negativeControl, controlRead: control.read },
    actions: ['Check the literal cat prefix and ordinary controls separately. Keep credentials outside the trial.'],
  });
}
