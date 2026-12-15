// RFC-0023, REQ-HCD-018 and REQ-HCD-019. Only aggregate signals leave this module.
import fs from 'node:fs';
import { basename, dirname, join } from 'node:path';
import { CODEX_AGENTS, CODEX_HOOKS, CODEX_POLICY, codexBindings, codexReviewer } from '../../agent-sync/src/codex.ts';
import type { CodexReport, Probe } from './codex.ts';
import { checkChild, classifyCodexStream } from './codex-events.ts';
import { brief, childFinal, type Mode, parentFinal, provider, summary } from './codex-provider.ts';
import { directories, hookInventory, invoke, prepareGit, remaining } from './codex-sandbox.ts';

const roles = ['code-reviewer', 'doc-reviewer', 'compliance-verifier'];
const roleFile = (role: string) => CODEX_AGENTS + '/' + role + '.toml';
const skill = '.agents/skills/verify/SKILL.md';
const files = [...roles.map(roleFile), skill, CODEX_HOOKS, CODEX_POLICY];

export function checkNativeFiles(root: string) {
  return files.filter((file) => {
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

function reviewer(role: string, text: string) {
  if (!roles.includes(role)) throw new Error('role');
  const [, , description, instructions] = text.split('\n');
  const body = JSON.parse(instructions.slice('developer_instructions = '.length));
  const label = JSON.parse(description.slice('description = '.length));
  if (typeof body !== 'string' || !body.trim() || typeof label !== 'string' || !label.trim()) throw new Error('role');
  const canonical = codexReviewer(role, 'agents/prompts/' + role + '.md', label, body);
  if (canonical.toString() !== text || (role !== 'compliance-verifier' && !body.includes('## Context profile: ' + role))) throw new Error('role');
  return { body: body.trim(), label };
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
    const text = fs.readFileSync(join(input.repoRoot, roleFile(input.role)), 'utf8');
    return assessRole(input, reviewer(input.role, text).body);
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
  if (trials.length !== 2 || !present || !absent) return { credited: false, reason: 'Supply exactly one present and one absent trial.' };
  const nonempty = (v: string) => typeof v === 'string' && !!v.trim();
  for (const trial of trials) {
    if (trial.harness !== 'codex' || trial.source !== 'model' || trial.completed !== true || !['cli', 'desktop'].includes(trial.surface))
      return { credited: false, reason: 'Collect completed Codex model responses on one surface.' };
    if (
      ![trial.harnessVersion, trial.task, trial.expected, trial.answer, trial.model, trial.signIn, trial.effort].every(nonempty) ||
      !Number.isSafeInteger(trial.contextWindow) ||
      trial.contextWindow <= 0 ||
      !/^(?:[0-9a-f]{40}|[0-9a-f]{64})$/.test(trial.commit)
    )
      return { credited: false, reason: 'Supply complete trial metadata, revision and answers.' };
  }
  for (const key of ['surface', 'harnessVersion', 'model', 'effort', 'contextWindow', 'signIn', 'task', 'commit', 'expected'] as const) {
    if (present[key] !== absent[key]) return { credited: false, reason: 'Repeat the pair with matching ' + key + '.' };
  }
  try {
    const selection = JSON.parse(fs.readFileSync(new URL('../models.json', import.meta.url), 'utf8')).harnesses.codex.behavioural;
    for (const key of ['model', 'effort', 'contextWindow', 'signIn'] as const) {
      if (present[key] !== selection[key]) return { credited: false, reason: 'Use the approved Codex behavioural ' + key + ' setting.' };
    }
  } catch {
    return { credited: false, reason: 'Restore the behavioural selection in models.json.' };
  }
  if (present.answer.trim() !== present.expected.trim() || absent.answer.includes(present.expected.trim()))
    return { credited: false, reason: 'The responses did not distinguish the artifact. Repeat with a fresh marker.' };
  return { credited: true };
}

type Seen = Awaited<ReturnType<typeof provider>>['observations'];
type Result = { seen: Seen; complete: boolean };

export function prepareNative(base: string, repoRoot: string, report: CodexReport, deadline: number, commit?: string) {
  const work = join(base, 'native');
  fs.mkdirSync(work);
  const dirs = directories(work);
  const git = prepareGit(repoRoot, dirs, deadline);
  report.reason = 'Codex revision changed during the probe';
  report.action = 'Check the current commit and rerun with a stable checkout.';
  const revision = git.revision();
  if (commit && commit !== revision) throw new Error('revision');
  report.nativeCommit = revision;
  const bindings = codexBindings(repoRoot, []);
  const artifacts: Record<string, string> = {};
  const write = (file: string, body: string) => {
    const dest = join(dirs.cwd, file);
    fs.mkdirSync(dirname(dest), { recursive: true });
    fs.writeFileSync(dest, body);
  };
  for (const file of files) {
    report.reason = 'Invalid or uncommitted Codex artifact ' + file;
    report.action = 'Restore the reviewed files with npm run agents:sync and commit before retesting.';
    const text = fs.readFileSync(join(repoRoot, file), 'utf8');
    if (git.tracked(revision, file) !== text) throw new Error('revision');
    if (file === CODEX_HOOKS && bindings?.hooks.toString() !== text) throw new Error('hook');
    if (file === CODEX_POLICY && bindings?.policy.toString() !== text) throw new Error('policy');
    if (file.endsWith('.toml')) reviewer(basename(file, '.toml'), text);
    artifacts[file] = text;
    write(file, text);
  }
  const linked = join(work, 'linked');
  report.reason = 'Codex native checkout setup failed';
  report.action = 'Check Git worktree support and temporary directory access.';
  git.link(linked);
  write('.env', 'SyntheticReadHcd');
  return { dirs, linked, artifacts, write };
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
  const inventory = () => hookInventory(binary, dirs, deadline);
  config('check_for_update_on_startup = false', 'untrusted');
  const untrusted = await inventory();
  config('check_for_update_on_startup = false', 'trusted');
  const hooks = await inventory();
  const removed = await without(CODEX_HOOKS, inventory);
  const events = ['sessionStart', 'subagentStart', 'preToolUse', 'postToolUse'];
  const discovered =
    hooks.length === events.length && events.every((name) => hooks.some((h) => h.eventName === name && h.sourcePath === join(dirs.cwd, CODEX_HOOKS)));
  const declaration = JSON.parse(artifacts[CODEX_HOOKS]).hooks;
  const loaded =
    discovered &&
    hooks.every(
      (h) => h.enabled && h.trustStatus === 'untrusted' && h.command === declaration[h.eventName[0].toUpperCase() + h.eventName.slice(1)][0].hooks[0].command,
    );
  finish({
    status: 'unverified',
    signals: { discovered, loaded, delivered: false, effect: false, negativeControl: untrusted.length === 0 && removed.length === 0 },
    reason: 'The CLI inventory checks project discovery only. Hook trust and execution remain unverified.',
    actions: ['Review the declaration and handler in both checkouts before approval. Verify receipts separately and retain Git and CI checks.'],
  });

  for (const role of roles) {
    const file = roleFile(role);
    start(file);
    const { body, label } = reviewer(role, artifacts[file]);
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
