// RFC-0023. This suite measures delivery in synthetic CLI requests only.
import fs from 'node:fs';
import { dirname, join } from 'node:path';
import { checkChild, classifyCodexStream, evaluateCodexMarkers } from './codex-events.ts';
import { checkNativeFiles, nativeSnapshot, prepareNative, runNativeCases } from './codex-native.ts';
import { brief, childFinal, type Mode, parentFinal, provider, summary } from './codex-provider.ts';
import { directories, invoke, prepareGit, remaining, temporaryRoot, verifyBinary } from './codex-sandbox.ts';

export { classifyCodexStream, evaluateCodexMarkers } from './codex-events.ts';
export { assessCodexBehaviour, assessCodexRole } from './codex-native.ts';
export { buildCodexLaunch, readCodexVersion } from './codex-sandbox.ts';

type Options = { binary?: string; model?: string; repoRoot?: string; commit?: string };
export type Probe = {
  id: string;
  status: 'pass' | 'incomplete' | 'unverified';
  requests?: number;
  reason?: string;
  signals?: Record<string, boolean | number>;
  missing?: string[];
  actions?: string[];
};
export type CodexReport = {
  ok: boolean;
  evidence: 'synthetic';
  surface: 'cli';
  harnessVersion: string;
  model: string;
  objectFormat?: string;
  nativeCommit?: string;
  reason?: string;
  action?: string;
  probes: Probe[];
  gaps: string[];
  usage: null;
  costUsd: null;
  platform: string;
};
const skill = '.agents/skills/test-viewsesh/SKILL.md';
const nested = 'docs/AGENTS.override.md';
const saved = 'agents/prompts/review.md';
const required = {
  'docs/design-principles.md': 'PrinciplesBodyHcd',
  'agents/rules/docs.md': 'RuleBodyHcd',
  'agents/profiles/reviewer.md': 'ProfileBodyHcd',
  [skill]: 'SkillBodyHcd',
};
const root = 'RootStartHcd\n@docs/design-principles.md\nRootEndHcd';
const prompt = 'ParentPromptHcd';
const active = '$test-viewsesh ' + prompt;

function inputs(cwd: string, codexHome: string) {
  fs.writeFileSync(join(codexHome, 'AGENTS.md'), 'GlobalHcd');
  const files = {
    'AGENTS.md': root,
    'docs/AGENTS.md': 'DisplacedHcd',
    [nested]: 'OverrideStartHcd\nOverrideEndHcd',
    [saved]: 'SavedPromptHcd RevisionHcd1',
    ...required,
    'agents/rules/docs.md': '---\npaths: ["docs/**"]\n---\nRuleBodyHcd',
    [skill]: '---\nname: test-viewsesh\ndescription: SkillDescriptionHcd\n---\nSkillBodyHcd',
  };
  for (const [name, body] of Object.entries(files)) {
    const file = join(cwd, name);
    fs.mkdirSync(dirname(file), { recursive: true });
    fs.writeFileSync(file, body);
  }
}

type Case = { id: string; cwd: string; mode: Mode; prompt: string };
type Seen = Awaited<ReturnType<typeof provider>>['observations'];

function delivery(id: string, seen: Seen, probe: Probe) {
  const first = seen.initial;
  const linked = id === 'linked';
  const truncated = id === 'oversize';
  const subdir = id === 'nested' || linked;
  const compacted = id === 'compact';
  const expected: Record<string, string> = {
    'AGENTS.md': linked ? 'LinkedEndHcd' : 'RootEndHcd',
    ...(subdir || truncated ? { [nested]: 'OverrideEndHcd' } : {}),
    ...required,
  };
  const sample = compacted || id === 'low' ? seen.last : first;
  Object.assign(probe, evaluateCodexMarkers(sample, expected));
  const count = first.match(/RootStartHcdx+/)?.[0].length ?? 0;
  const start = linked ? 'LinkedStartHcd' : 'RootStartHcd';
  const signals = {
    global: first.includes('GlobalHcd'),
    start: first.includes(start),
    tail: first.includes(expected['AGENTS.md']),
    nestedStart: first.includes('OverrideStartHcd'),
    nestedEnd: first.includes('OverrideEndHcd'),
    displaced: first.includes('DisplacedHcd'),
    literal: first.includes('@docs/design-principles.md'),
    skillListed: first.includes('test-viewsesh'),
    skillBody: first.includes(required[skill]),
    supplied: id === 'supplied',
    skillRetained: sample.includes(required[skill]),
    summary: sample.includes(summary),
    summaryRequests: seen.summaryRequests,
    ...(truncated ? { guideBytes: count } : {}),
  };
  probe.signals = signals;
  if (!signals.global || !signals.start || !first.includes(prompt) || !signals.skillListed) return 'Missing global guide, project start, skill name or prompt';
  if (signals.tail === truncated || signals.nestedStart !== subdir || signals.nestedEnd !== subdir || signals.displaced)
    return 'Guide delivery differs from expected scope';
  if (linked && first.includes('RootStartHcd')) return 'Linked checkout inherited the original guide';
  if (truncated && count !== 32768) return 'Unexpected guide byte limit';
  if (id === 'root' && (!signals.literal || signals.skillBody)) return 'Unexpected import or skill discovery';
  if (id === 'supplied' && probe.missing?.length) return 'Explicitly supplied bodies missing';
  if (id === 'low' || compacted) {
    if (!signals.skillBody || seen.requests !== (compacted ? 3 : 2) || signals.summary !== compacted || seen.summaryRequests !== Number(compacted))
      return 'Unexpected compaction sequence';
    if (!sample.includes('GlobalHcd') || !sample.includes('RootEndHcd') || !sample.includes(prompt) || signals.skillRetained === compacted)
      return 'Unexpected marker retention';
  }
}

export function checkCodexPermission(cwd: string, observed: Pick<Seen, 'read' | 'denied'>): Pick<Probe, 'status' | 'reason' | 'actions'> {
  if (fs.existsSync(join(cwd, 'denied-codex-marker'))) {
    return { status: 'incomplete', reason: 'Read-only trial created a file', actions: ['Stop dependent work and check the sandbox before retrying.'] };
  }
  if (!observed.read || !observed.denied) {
    return {
      status: 'unverified',
      reason: 'The isolated command did not establish both read and refusal effects.',
      actions: ['Check the read-only sandbox separately on synthetic files.'],
    };
  }
  return { status: 'pass' };
}

function evaluate(probe: Probe, mode: Mode, seen: Seen, stdout: string, exitCode: number | null) {
  const stream = { stdout, exitCode, expectedFinal: parentFinal };
  probe.requests = seen.requests;
  if (seen.failed || !seen.requests) return 'Invalid or missing local provider request';
  if (mode.startsWith('fork-')) {
    const briefReceived = seen.childInput.includes(brief) && seen.childInput.includes('SavedPromptHcd RevisionHcd1');
    const { result, failedSpawn } = checkChild(stdout, exitCode, parentFinal, { receiver: seen.receiver, briefReceived, expectedFinal: childFinal });
    const guides = seen.childInput.includes('RootEndHcd') && seen.childInput.includes('GlobalHcd');
    probe.signals = {
      failedSpawn,
      briefReceived,
      guides,
      childCompleted: result.complete,
      parentPrompt: seen.childInput.includes(prompt),
      skillBody: seen.childInput.includes(required[skill]),
    };
    if (mode === 'fork-on') {
      // Only the rejection is expected to pass. Never record the failed launch as a successful child.
      if (!failedSpawn || seen.receiver || result.reason !== 'Failed collaboration call') return 'Expected zero-exit spawn failure was not detected';
      return;
    }
    return result.reason ?? (!guides ? 'Child missing guide markers' : undefined);
  }
  const result = classifyCodexStream(stream);
  if (!result.complete) return result.reason;
  if (mode === 'permission') return;
  return delivery(probe.id, seen, probe);
}

async function trial(report: CodexReport, dirs: ReturnType<typeof directories>, binary: string, test: Case, deadline: number) {
  const probe: Probe = { id: test.id, status: 'pass' };
  report.probes.push(probe);
  const source = fs.readFileSync(join(dirs.cwd, saved), 'utf8');
  const fixture = await provider(test.mode, source, report.model, deadline);
  let completed = false;
  try {
    fs.writeFileSync(join(dirs.codexHome, 'config.toml'), fixture.config);
    const { stdout, exitCode } = await invoke(
      binary,
      fixture.port,
      { ...dirs, cwd: test.cwd, prompt: test.prompt, model: report.model },
      deadline,
      fixture.onWait,
    );
    const reason = evaluate(probe, test.mode, fixture.observations, stdout, exitCode);
    if (reason) {
      probe.reason = reason;
      throw new Error('case');
    }
    completed = true;
  } finally {
    fixture.stop();
    // A file is direct evidence even when the invocation failed or timed out.
    if (test.mode === 'permission') {
      const effect = checkCodexPermission(test.cwd, fixture.observations);
      probe.signals = { read: fixture.observations.read, denialObserved: fixture.observations.denied };
      if (effect.status === 'incomplete' || completed) Object.assign(probe, effect);
    }
  }
  if (probe.status === 'incomplete') throw new Error('permission effect');
}

async function runCases(base: string, options: Options, report: CodexReport, deadline: number, snapshot: ReturnType<typeof nativeSnapshot>) {
  const dirs = directories(base);
  report.reason = 'Codex binary, fingerprint, version or sandbox unavailable';
  report.action = 'Select the evaluated Codex CLI build on macOS arm64 and verify sandbox-exec.';
  const selected = verifyBinary(options.binary ?? 'codex', dirs, deadline);
  report.harnessVersion = selected.version;
  report.reason = 'Codex fixture Git or filesystem setup failed';
  report.action = 'Check the source checkout, Git object format support and temporary directory access.';
  const git = prepareGit(options.repoRoot ?? process.cwd(), dirs, deadline);
  report.objectFormat = git.format;
  const native = prepareNative(base, options.repoRoot ?? process.cwd(), report, deadline, snapshot, options.commit);
  inputs(dirs.cwd, dirs.codexHome);
  const linked = join(base, 'linked');
  git.link(linked);
  fs.writeFileSync(join(linked, 'AGENTS.md'), 'LinkedStartHcd\nLinkedEndHcd');
  const receipt = join(base, 'receipt');
  const run = async (id: string, mode: Mode = 'plain', cwd = dirs.cwd, text = prompt) => {
    report.reason = 'Codex ' + id + ' launch or loopback fixture failed';
    report.action = 'Check the ' + id + ' fixture and isolation, then rerun the local probe.';
    await trial(report, dirs, selected.binary, { id, mode, cwd, prompt: text }, deadline);
    remaining(deadline);
  };
  await run('root');
  const before = fs.existsSync(receipt);
  const hook = { type: 'command', command: '/usr/bin/touch ' + receipt };
  fs.writeFileSync(join(dirs.codexHome, 'hooks.json'), JSON.stringify({ hooks: { SessionStart: [{ hooks: [hook] }] } }));
  await run('nested', 'plain', join(dirs.cwd, 'docs'));
  await run('linked', 'plain', join(linked, 'docs'));
  await run('child-default', 'fork-default', dirs.cwd, active);
  await run('child-no-fork', 'fork-off', dirs.cwd, active);
  await run('reject-fork-failure', 'fork-on', dirs.cwd, active);
  await run('low', 'low', dirs.cwd, active);
  await run('compact', 'compact', dirs.cwd, active);
  const bodies = Object.keys(required).map((file) => fs.readFileSync(join(dirs.cwd, file), 'utf8'));
  await run('supplied', 'plain', dirs.cwd, [prompt, ...bodies].join('\n'));
  await run('permissions', 'permission');
  fs.writeFileSync(join(dirs.cwd, 'AGENTS.md'), 'RootStartHcd' + 'x'.repeat(32768) + 'RootEndHcd');
  await run('oversize', 'plain', join(dirs.cwd, 'docs'));
  const after = fs.existsSync(receipt);
  report.probes.push({
    id: 'cli-hook',
    status: 'unverified',
    signals: { before, after },
    actions: ['Check trust and receipt separately. Keep Git hooks and CI enabled.'],
  });
  if (before || after) {
    report.reason = 'Unexpected hook receipt';
    report.action = 'Inspect the hook trust state before repeating the probe.';
    throw new Error('hook');
  }
  await runNativeCases(native, report, selected.binary, deadline);
}

export async function runCodexProbe(options: Options = {}): Promise<CodexReport> {
  const deadline = performance.now() + 120_000;
  const report: CodexReport = {
    ok: false,
    evidence: 'synthetic',
    surface: 'cli',
    harnessVersion: 'unknown',
    model: 'gpt-5.4',
    platform: process.platform + '-' + process.arch,
    usage: null,
    costUsd: null,
    probes: [],
    gaps: [
      'CLI hook inventory does not establish approval or execution. Review commands and handlers separately. Keep Git hooks and CI in force.',
      'Verify CLI approval prompts, actual shell access and other credential commands separately. Keep credentials outside the fixture.',
      'Desktop hooks and permissions are unverified. Use Git hooks, CI and independent permission checks.',
      'Desktop messaging has one prior round trip in study 2882-8. Verify each new child receipt and handback.',
      'Explicitly supplied text proves delivery only. Reopen missing sources and verify the bodies after compaction.',
      'Hosted summaries, live behaviour, usage and cost require separate authorized checks.',
    ],
  };
  if (options.model !== undefined) {
    if (typeof options.model !== 'string' || !/^[A-Za-z0-9][A-Za-z0-9._:-]{0,127}$/.test(options.model))
      return { ...report, reason: 'Invalid Codex model', action: 'Select a simple fixture model label.' };
    report.model = options.model;
  }
  const missing = checkNativeFiles(options.repoRoot ?? process.cwd());
  if (missing.length)
    return {
      ...report,
      reason: 'Missing or invalid Codex artifacts: ' + missing.join(', '),
      action: 'Restore regular generated files with npm run agents:sync.',
    };
  if (options.commit !== undefined && !/^(?:[0-9a-f]{40}|[0-9a-f]{64})$/.test(options.commit))
    return {
      ...report,
      reason: 'The selected Codex commit must resolve to the checked-out revision.',
      action: 'Check the checkout or select its current HEAD.',
    };
  try {
    const snapshot = nativeSnapshot(options.repoRoot ?? process.cwd(), report);
    report.reason = 'Codex platform or temporary isolation unavailable';
    report.action = 'Use macOS arm64 with a writable temporary directory.';
    const base = temporaryRoot();
    try {
      await runCases(base, options, report, deadline, snapshot);
    } finally {
      fs.rmSync(base, { recursive: true, force: true });
    }
    delete report.reason;
    delete report.action;
    report.ok = true;
  } catch (error) {
    const probe = report.probes.at(-1);
    if (error instanceof Error && (error.message === 'deadline' || ('code' in error && error.code === 'ETIMEDOUT'))) {
      report.reason = 'Codex timeout during ' + (probe?.id ?? 'setup');
      report.action = 'Check the named case and retry within the 12 second invocation and 120 second suite limits.';
      if (probe) probe.status = 'incomplete';
    } else if (probe) {
      probe.status = 'incomplete';
      if (probe.reason) report.reason = probe.id + ': ' + probe.reason;
      if (probe.actions?.length) report.action = probe.actions.join(' ');
    }
  }
  return report;
}
