// Committed GitHub rulesets, repository settings and harness release-deny validation (RFC-0008 REQ-BLD-056, 064, 116).

import fs from 'node:fs';
import path from 'node:path';
import type { BypassActor, EnvironmentConfig, Finding, LabelConfig, RepoSettingsConfig, RulesetConfig, RulesetRule, ValidationResult } from './types.ts';

const REQUIRED_CHECKS = ['ci-ok', 'pr-ok', 'codeql (javascript-typescript)', 'codeql (actions)'];
const REQUIRED_LABELS = ['rfc', 'structural', 'harness-eval', 'automated', 'superseded', 'quarantined'];
const HEX_RE = /^[0-9a-fA-F]{6}$/;
const DENY_CMD_RE = /^(?:Bash|Shell)\(\s*(?:gh\s+(?:pr|release|api|repo\s+edit|secret|variable)|npm\s+(?:publish|run\s+repo:settings)|curl)\b/i;
const DENY_MCP_RE = /^(?:mcp__github__|Mcp\(\s*github:)/i;
const HOOK_DENY_RE = /\b(?:gh\s+(?:release|pr|api|repo\s+edit|secret|variable)|npm\s+(?:publish|run\s+repo:settings)|release-deny|deny-release)\b/i;

/** Exact four-tool GitHub MCP single-path deny allow-list (RFC-0041 REQ-ISS-015(1)). */
export const ALLOWED_GITHUB_MCP_DENY_TOOLS = ['create_pull_request', 'update_pull_request', 'create_issue', 'update_issue'] as const;

const CLAUDE_ALLOWED_GITHUB_MCP_DENIES: ReadonlySet<string> = new Set(ALLOWED_GITHUB_MCP_DENY_TOOLS.map((tool) => `mcp__github__${tool}`));
const CURSOR_ALLOWED_GITHUB_MCP_DENIES: ReadonlySet<string> = new Set(ALLOWED_GITHUB_MCP_DENY_TOOLS.map((tool) => `Mcp(github:${tool})`));

function normalizeSettingsPath(settingsPath: string): string {
  return settingsPath.replace(/\\/g, '/').replace(/^\.\//, '');
}

/** True when `rule` is an exact-anchored single-path GitHub MCP deny permitted for `settingsPath` (RFC-0041 REQ-ISS-015(1), RFC-0005 REQ-HRN-171). */
export function isAllowedGitHubMcpDeny(rule: string, settingsPath?: string): boolean {
  if (settingsPath === undefined) {
    return CLAUDE_ALLOWED_GITHUB_MCP_DENIES.has(rule) || CURSOR_ALLOWED_GITHUB_MCP_DENIES.has(rule);
  }
  const norm = normalizeSettingsPath(settingsPath);
  if (norm === '.cursor/cli.json' || norm.endsWith('/.cursor/cli.json')) {
    return CURSOR_ALLOWED_GITHUB_MCP_DENIES.has(rule);
  }
  if (
    norm === '.claude/settings.json' ||
    norm.endsWith('/.claude/settings.json') ||
    norm === '.agents/settings.json' ||
    norm.endsWith('/.agents/settings.json')
  ) {
    return CLAUDE_ALLOWED_GITHUB_MCP_DENIES.has(rule);
  }
  return false;
}

/** True when `rule` is a GitHub MCP deny entry outside the exact four-tool single-path allow-list for `settingsPath`. */
export function isDisallowedGitHubMcpDeny(rule: string, settingsPath?: string): boolean {
  const trimmed = rule.trim();
  if (!DENY_MCP_RE.test(trimmed)) return false;
  return !isAllowedGitHubMcpDeny(rule, settingsPath);
}

const isObj = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);
const isStrArr = (v: unknown): v is string[] => Array.isArray(v) && v.every((x) => typeof x === 'string');
const sameStrs = (a: unknown, b: readonly string[]): boolean => isStrArr(a) && a.length === b.length && [...a].sort().every((v, i) => v === [...b].sort()[i]);
const fixFor = (rel: string): string => `Update ${rel} per RFC-0008 Design "Rulesets" and re-run npm run repo:settings -- --check.`;

function readJsonObj(root: string, rel: string): { ok: true; data: Record<string, unknown> } | { ok: false; message: string } {
  const full = path.join(root, ...rel.split('/'));
  if (!fs.existsSync(full)) return { ok: false, message: `${rel} is missing` };
  try {
    const parsed: unknown = JSON.parse(fs.readFileSync(full, 'utf8'));
    return isObj(parsed) ? { ok: true, data: parsed } : { ok: false, message: `${rel} must be a JSON object` };
  } catch (err) {
    return { ok: false, message: `${rel} is invalid JSON: ${err instanceof Error ? err.message : String(err)}` };
  }
}

function checkFields(add: (item: string, msg: string) => void, prefix: string, obj: Record<string, unknown>, exp: Record<string, unknown>): void {
  for (const [k, v] of Object.entries(exp)) if (obj[k] !== v) add(`${prefix}${k}`, `expected ${k}=${String(v)}, got ${String(obj[k])}`);
}

function loadRuleset(root: string, rel: string, name: string, target: 'branch' | 'tag', inc: readonly string[], findings: Finding[]): RulesetConfig | null {
  const fix = fixFor(rel);
  const add = (item: string, message: string) => findings.push({ req: 'REQ-BLD-056', item: `${rel}:${item}`, message, action: fix });
  const loaded = readJsonObj(root, rel);
  if (!loaded.ok) {
    findings.push({ req: 'REQ-BLD-056', item: rel, message: loaded.message, action: fix });
    return null;
  }
  const d = loaded.data;
  checkFields(add, '', d, { name, target, enforcement: 'active' });
  const ref = isObj(d.conditions) && isObj(d.conditions.ref_name) ? d.conditions.ref_name : null;
  if (ref === null || !sameStrs(ref.include, inc) || !sameStrs(ref.exclude, []))
    add('conditions.ref_name', `must include ${JSON.stringify(inc)} and exclude []`);
  const isActor = (x: unknown): x is BypassActor =>
    isObj(x) && typeof x.actor_id === 'number' && typeof x.actor_type === 'string' && typeof x.bypass_mode === 'string';
  const isRule = (x: unknown): x is RulesetRule => isObj(x) && typeof x.type === 'string' && (x.parameters === undefined || isObj(x.parameters));
  const actors = Array.isArray(d.bypass_actors) && d.bypass_actors.every(isActor) ? d.bypass_actors : null;
  const rules = Array.isArray(d.rules) && d.rules.every(isRule) ? d.rules : null;
  if (actors === null) add('bypass_actors', 'invalid bypass_actors array');
  if (rules === null) add('rules', 'invalid rules array');
  if (ref === null || !isStrArr(ref.include) || !isStrArr(ref.exclude) || actors === null || rules === null) return null;
  return { name, target, enforcement: 'active', conditions: { ref_name: { include: ref.include, exclude: ref.exclude } }, bypass_actors: actors, rules };
}

function checkExactRules(
  rules: readonly RulesetRule[],
  expected: readonly string[],
  label: string,
  add: (item: string, msg: string) => void,
): Map<string, RulesetRule> {
  const byType = new Map<string, RulesetRule>();
  const expSet = new Set(expected);
  for (const r of rules) {
    if (byType.has(r.type)) add('rules', `duplicate rule "${r.type}" on ${label}`);
    else byType.set(r.type, r);
    if (!expSet.has(r.type)) add('rules', `unexpected extra rule "${r.type}" on ${label}`);
  }
  for (const r of expected) if (!byType.has(r)) add('rules', `${label} missing rule "${r}"`);
  return byType;
}

function validateMain(root: string, findings: Finding[]): RulesetConfig | null {
  const rel = '.github/rulesets/main.json';
  const add = (item: string, message: string) => findings.push({ req: 'REQ-BLD-056', item: `${rel}:${item}`, message, action: fixFor(rel) });
  const cfg = loadRuleset(root, rel, 'main', 'branch', ['~DEFAULT_BRANCH'], findings);
  if (cfg === null) return null;
  if (cfg.bypass_actors.length !== 0) add('bypass_actors', 'main ruleset must have no bypass actors');
  const byType = checkExactRules(
    cfg.rules,
    ['deletion', 'non_fast_forward', 'required_linear_history', 'pull_request', 'required_status_checks'],
    'main ruleset',
    add,
  );
  const prRule = byType.get('pull_request');
  if (prRule !== undefined) {
    if (prRule.parameters === undefined) add('pull_request.parameters', 'pull_request rule must include parameters');
    else {
      checkFields(add, 'pull_request.', prRule.parameters, {
        required_approving_review_count: 0,
        dismiss_stale_reviews_on_push: false,
        require_code_owner_review: false,
        require_last_push_approval: false,
        required_review_thread_resolution: true,
      });
      if (!sameStrs(prRule.parameters.allowed_merge_methods, ['squash'])) add('pull_request.allowed_merge_methods', 'allowed_merge_methods must be ["squash"]');
    }
  }
  const scRule = byType.get('required_status_checks');
  if (scRule !== undefined) {
    if (scRule.parameters === undefined) add('required_status_checks.parameters', 'required_status_checks rule must include parameters');
    else {
      const sc = scRule.parameters;
      checkFields(add, 'required_status_checks.', sc, { strict_required_status_checks_policy: false, do_not_enforce_on_create: false });
      const seen = new Map<string, number>();
      for (const e of Array.isArray(sc.required_status_checks) ? sc.required_status_checks : []) {
        if (!isObj(e) || typeof e.context !== 'string' || typeof e.integration_id !== 'number') add('required_status_checks', 'invalid status check entry');
        else {
          seen.set(e.context, e.integration_id);
          if (!REQUIRED_CHECKS.includes(e.context)) add('required_status_checks', `unexpected status check "${e.context}" (platforms.yml does not gate PRs)`);
        }
      }
      for (const ctx of REQUIRED_CHECKS) {
        if (!seen.has(ctx)) add('required_status_checks', `missing required status check "${ctx}"`);
        else if (seen.get(ctx) !== 15368) add('required_status_checks', `status check "${ctx}" must use integration_id 15368`);
      }
    }
  }
  return cfg;
}

function validateTags(root: string, findings: Finding[]): RulesetConfig | null {
  const rel = '.github/rulesets/tags.json';
  const add = (item: string, message: string) => findings.push({ req: 'REQ-BLD-056', item: `${rel}:${item}`, message, action: fixFor(rel) });
  const cfg = loadRuleset(root, rel, 'v* tags', 'tag', ['refs/tags/v*'], findings);
  if (cfg === null) return null;
  if (cfg.bypass_actors.length === 0) add('bypass_actors', 'v* tags ruleset must list the release identity bypass actor');
  checkExactRules(cfg.rules, ['creation', 'update', 'deletion'], 'v* tags ruleset', add);
  return cfg;
}

function validateSettings(root: string, findings: Finding[]): RepoSettingsConfig | null {
  const rel = '.github/settings.json';
  const add = (req: string, item: string, message: string, action = fixFor(rel)) => findings.push({ req, item: `${rel}:${item}`, message, action });
  const add56 = (item: string, message: string) => add('REQ-BLD-056', item, message);
  const loaded = readJsonObj(root, rel);
  if (!loaded.ok) {
    findings.push({ req: 'REQ-BLD-056', item: rel, message: loaded.message, action: fixFor(rel) });
    return null;
  }
  const doc = loaded.data;
  const [repo, sec, act] = [doc.repository, doc.security, doc.actions].map((x) => (isObj(x) ? x : null));
  if (repo === null || sec === null || act === null) {
    add56('structure', 'repository, security and actions objects are required');
    return null;
  }
  checkFields(add56, 'repository.', repo, {
    allow_squash_merge: true,
    allow_merge_commit: false,
    allow_rebase_merge: false,
    squash_merge_commit_title: 'PR_TITLE',
    squash_merge_commit_message: 'COMMIT_MESSAGES',
    delete_branch_on_merge: true,
    has_wiki: false,
    has_discussions: true,
  });
  const saa = isObj(repo.security_and_analysis) ? repo.security_and_analysis : {};
  for (const k of ['secret_scanning', 'secret_scanning_push_protection', 'dependabot_security_updates'])
    if (!isObj(saa[k]) || saa[k].status !== 'enabled') add56(`repository.security_and_analysis.${k}`, `${k}.status must be "enabled"`);
  checkFields(add56, 'security.', sec, { vulnerability_alerts: true, private_vulnerability_reporting: true, immutable_releases: true });
  checkFields(add56, 'actions.', act, {
    default_workflow_permissions: 'read',
    can_approve_pull_request_reviews: false,
    fork_pr_contributor_approval_policy: 'first_time_contributors',
  });

  const labels: LabelConfig[] = [];
  if (!Array.isArray(doc.labels)) add56('labels', 'labels must be an array');
  else {
    for (const x of doc.labels) {
      if (isObj(x) && typeof x.name === 'string' && typeof x.color === 'string' && typeof x.description === 'string' && HEX_RE.test(x.color))
        labels.push({ name: x.name, color: x.color, description: x.description });
      else add56('labels', 'label must have name, 6-hex color and description');
    }
    const names = new Set(labels.map((l) => l.name));
    for (const req of REQUIRED_LABELS) if (!names.has(req)) add56('labels', `missing required label "${req}"`);
    if (labels.some((l) => l.name.toLowerCase() === 'rfi')) {
      add('REQ-ISS-015', 'labels', 'retired label "rfi" must be omitted (D2ffd-006)', `Remove "rfi" from ${rel} and re-run npm run repo:settings -- --check.`);
    }
  }

  const environments: EnvironmentConfig[] = [];
  if (!Array.isArray(doc.environments)) add('REQ-BLD-064', 'environments', 'environments must be an array with protected "release" environment');
  else {
    for (const x of doc.environments) {
      if (!isObj(x) || typeof x.name !== 'string' || !Array.isArray(x.required_reviewers) || typeof x.prevent_self_review !== 'boolean') {
        add('REQ-BLD-064', 'environments', 'invalid environment entry');
        continue;
      }
      const reviewers: EnvironmentConfig['required_reviewers'] = [];
      for (const r of x.required_reviewers) {
        if (isObj(r) && (r.type === 'User' || r.type === 'Team') && typeof r.login === 'string' && r.login.trim() !== '')
          reviewers.push({ type: r.type, login: r.login });
        else add('REQ-BLD-064', `environments.${x.name}`, 'reviewer must have type "User"|"Team" and non-empty login');
      }
      environments.push({ name: x.name, required_reviewers: reviewers, prevent_self_review: x.prevent_self_review });
    }
    const relEnv = environments.find((e) => e.name === 'release');
    if (relEnv === undefined || relEnv.required_reviewers.length === 0) {
      const envFix = `Add "release" to ${rel} and run npm run repo:settings.`;
      add('REQ-BLD-064', 'environments', 'missing protected "release" environment with required reviewer', envFix);
    }
  }
  return { ...(doc as unknown as RepoSettingsConfig), labels, environments };
}

export function validateCommittedConfig(root: string): ValidationResult {
  const findings: Finding[] = [];
  const rulesets = [validateMain(root, findings), validateTags(root, findings)].filter((r): r is RulesetConfig => r !== null);
  const settings = validateSettings(root, findings);
  return { ok: findings.length === 0, findings, rulesets, settings };
}

function collectStrings(node: unknown, out: string[]): void {
  if (typeof node === 'string') out.push(node);
  else if (Array.isArray(node)) for (const x of node) collectStrings(x, out);
  else if (isObj(node))
    for (const [k, v] of Object.entries(node)) {
      out.push(k);
      collectStrings(v, out);
    }
}

export function checkHarnessReleaseDenies(root: string): Finding[] {
  const findings: Finding[] = [];
  const push = (rel: string, message: string) =>
    findings.push({
      req: 'REQ-BLD-116',
      item: rel,
      message,
      action: `Remove release-action denies from ${rel} (keep Read(...) denies) and enforce server-side via npm run repo:settings.`,
    });
  for (const [rel, optional] of [
    ['.claude/settings.json', false],
    ['.cursor/cli.json', false],
    ['.agents/settings.json', true],
  ] as const) {
    if (optional && !fs.existsSync(path.join(root, ...rel.split('/')))) continue;
    const loaded = readJsonObj(root, rel);
    if (!loaded.ok) {
      push(rel, loaded.message);
      continue;
    }
    const perms = isObj(loaded.data.permissions) ? loaded.data.permissions : null;
    if (perms === null || !isStrArr(perms.deny)) {
      push(rel, `${rel}: permissions.deny must be a string array`);
      continue;
    }
    for (const rule of perms.deny) {
      if (DENY_CMD_RE.test(rule.trim()) || isDisallowedGitHubMcpDeny(rule, rel)) push(rel, `conflicting release-action deny "${rule}"`);
    }
  }
  const hooksRel = '.agents/hooks.json';
  if (fs.existsSync(path.join(root, ...hooksRel.split('/')))) {
    const loaded = readJsonObj(root, hooksRel);
    if (!loaded.ok) push(hooksRel, loaded.message);
    else
      for (const [group, value] of Object.entries(loaded.data)) {
        const strs: string[] = [group];
        collectStrings(value, strs);
        const hit = strs.find((s) => HOOK_DENY_RE.test(s));
        if (hit !== undefined) push(hooksRel, `conflicting release-action deny hook "${group}" (${hit})`);
      }
  }
  return findings;
}
