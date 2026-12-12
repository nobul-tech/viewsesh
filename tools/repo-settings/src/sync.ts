// Drift checking (--check) and idempotent apply/dry-run sync for GitHub rulesets, settings, labels and protected environments (REQ-BLD-057, 058, 116).

import { isValidRepoSlug } from './client.ts';
import { checkHarnessReleaseDenies, validateCommittedConfig } from './schema.ts';
import type { ApiResponse, Finding, HttpMethod, RepoSettingsResult, RulesetConfig, RunOptions, SyncAction } from './types.ts';

const isObj = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);
const isOk = (r: ApiResponse): boolean => r.status >= 200 && r.status < 300;
const sortedStrs = (v: unknown): string[] => (Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string').sort() : []);
const apiMsg = (b: unknown): string => (isObj(b) && typeof b.message === 'string' ? b.message : typeof b === 'string' && b ? b : 'unexpected response');
const fmtFindings = (fs: readonly Finding[]): string => fs.map((f) => `[${f.req}] ${f.item}: ${f.message}\n  Action: ${f.action}`).join('\n') + '\n';
const mkRes = (exitCode: 0 | 1 | 2 | 3, findings: Finding[], actions: SyncAction[], stdout = '', stderr = ''): RepoSettingsResult => ({
  ok: exitCode === 0,
  exitCode,
  findings,
  actions,
  stdout,
  stderr: stderr || (findings.length > 0 ? fmtFindings(findings) : ''),
});
const SEC_ENDPOINTS = [
  ['vulnerability_alerts', 'vulnerability-alerts'],
  ['private_vulnerability_reporting', 'private-vulnerability-reporting'],
  ['immutable_releases', 'immutable-releases'],
] as const;

function nameIdMap(body: unknown[]): Map<string, number> {
  const m = new Map<string, number>();
  for (const e of body)
    if (isObj(e) && typeof e.name === 'string' && typeof e.id === 'number' && (e.source_type === undefined || e.source_type === 'Repository'))
      m.set(e.name, e.id);
  return m;
}

function compareStatusChecks(exp: Record<string, unknown>, act: Record<string, unknown>, push: (item: string, msg: string) => void): void {
  for (const k of ['strict_required_status_checks_policy', 'do_not_enforce_on_create'])
    if (act[k] !== exp[k]) push(`required_status_checks.${k}`, `expected ${String(exp[k])}, got ${String(act[k])}`);
  const toMap = (raw: unknown) => {
    const m = new Map<string, number | null>();
    for (const c of Array.isArray(raw) ? raw : [])
      if (isObj(c) && typeof c.context === 'string') m.set(c.context, typeof c.integration_id === 'number' ? c.integration_id : null);
    return m;
  };
  const [expMap, actMap] = [toMap(exp.required_status_checks), toMap(act.required_status_checks)];
  for (const [ctx, id] of expMap) {
    if (!actMap.has(ctx)) push(`status_check:${ctx}`, `missing required status check "${ctx}"`);
    else if (actMap.get(ctx) !== id) push(`status_check:${ctx}`, `status check "${ctx}" integration_id expected ${String(id)}, got ${String(actMap.get(ctx))}`);
  }
  for (const ctx of actMap.keys()) if (!expMap.has(ctx)) push(`status_check:${ctx}`, `unexpected live status check "${ctx}"`);
}

function compareRuleset(exp: RulesetConfig, act: Record<string, unknown>, fix: string, findings: Finding[]): void {
  const name = exp.name;
  const push = (item: string, message: string) => findings.push({ req: 'REQ-BLD-058', item: `ruleset:${name}:${item}`, message, action: fix });
  if (act.target !== exp.target) push('target', `expected ${exp.target}, got ${String(act.target)}`);
  if (act.enforcement !== exp.enforcement) push('enforcement', `expected ${exp.enforcement}, got ${String(act.enforcement)}`);
  const actRef = isObj(act.conditions) && isObj(act.conditions.ref_name) ? act.conditions.ref_name : {};
  for (const f of ['include', 'exclude'] as const) {
    const [a, b] = [[...exp.conditions.ref_name[f]].sort(), sortedStrs(actRef[f])];
    if (JSON.stringify(a) !== JSON.stringify(b)) push(`conditions.ref_name.${f}`, `expected ${JSON.stringify(a)}, got ${JSON.stringify(b)}`);
  }
  const fmtActors = (raw: unknown) =>
    Array.isArray(raw)
      ? raw
          .filter(isObj)
          .map((a) => `${String(a.actor_type)}:${String(a.actor_id)}:${String(a.bypass_mode)}`)
          .sort()
      : [];
  if (JSON.stringify(fmtActors(exp.bypass_actors)) !== JSON.stringify(fmtActors(act.bypass_actors))) push('bypass_actors', `bypass_actors drift on "${name}"`);
  const actByType = new Map((Array.isArray(act.rules) ? act.rules.filter(isObj) : []).map((r) => [String(r.type), r]));
  const expTypes = new Set(exp.rules.map((r) => r.type));
  for (const er of exp.rules) {
    const lr = actByType.get(er.type);
    if (lr === undefined) push('rules', `missing rule "${er.type}" on "${name}"`);
    else if (er.parameters !== undefined) {
      const lp = isObj(lr.parameters) ? lr.parameters : {};
      if (er.type === 'required_status_checks') compareStatusChecks(er.parameters, lp, push);
      else
        for (const [k, v] of Object.entries(er.parameters))
          if (JSON.stringify(lp[k]) !== JSON.stringify(v)) push(`${er.type}.${k}`, `expected ${JSON.stringify(v)}, got ${JSON.stringify(lp[k])}`);
    }
  }
  for (const t of actByType.keys()) if (!expTypes.has(t)) push('rules', `unexpected live rule "${t}" on "${name}"`);
}

export function checkRepoSettings(options: RunOptions): RepoSettingsResult {
  if (!isValidRepoSlug(options.repo)) return mkRes(2, [], [], '', `Invalid repository slug "${options.repo}"; pass --repo <owner/name>.\n`);
  const findings: Finding[] = [];
  const val = validateCommittedConfig(options.root);
  findings.push(...val.findings, ...checkHarnessReleaseDenies(options.root));
  if (!val.ok || val.settings === null) return mkRes(1, findings, []);

  const { repo, client } = options;
  const s = val.settings;
  const pfx = `repos/${repo}`;
  const fix = `Run \`npm run repo:settings -- --repo ${repo}\` to apply committed rulesets, settings and protected environments.`;
  const push = (req: string, item: string, message: string) => findings.push({ req, item, message, action: fix });
  const eq = (req: string, item: string, exp: unknown, got: unknown) => {
    if (got !== exp) push(req, item, `expected ${String(exp)}, got ${String(got)}`);
  };
  const get = <T>(ep: string, req: string, item: string, guard: (v: unknown) => v is T): T | null => {
    const r = client.request('GET', ep);
    if (r.status === 200 && guard(r.body)) return r.body;
    push(req, item, `HTTP ${r.status}: ${apiMsg(r.body)}`);
    return null;
  };

  try {
    const rsList = get(`${pfx}/rulesets?includes_parents=false`, 'REQ-BLD-116', 'rulesets', Array.isArray);
    if (rsList !== null) {
      const byName = nameIdMap(rsList);
      for (const exp of val.rulesets) {
        const id = byName.get(exp.name);
        if (id === undefined) push('REQ-BLD-116', `ruleset:${exp.name}`, `live ruleset "${exp.name}" is missing`);
        else {
          const det = get(`${pfx}/rulesets/${id}`, 'REQ-BLD-116', `ruleset:${exp.name}`, isObj);
          if (det !== null) compareRuleset(exp, det, fix, findings);
        }
      }
    }

    const liveRepo = get(pfx, 'REQ-BLD-058', 'repository', isObj);
    if (liveRepo !== null) {
      for (const [k, exp] of Object.entries(s.repository)) if (k !== 'security_and_analysis') eq('REQ-BLD-058', `repository.${k}`, exp, liveRepo[k]);
      const saa = isObj(liveRepo.security_and_analysis) ? liveRepo.security_and_analysis : {};
      for (const k of ['secret_scanning', 'secret_scanning_push_protection', 'dependabot_security_updates'] as const)
        eq('REQ-BLD-058', `repository.security_and_analysis.${k}`, s.repository.security_and_analysis[k].status, isObj(saa[k]) ? saa[k].status : undefined);
    }

    const vuln = client.request('GET', `${pfx}/vulnerability-alerts`);
    if (vuln.status !== 204 && vuln.status !== 404) push('REQ-BLD-058', 'security.vulnerability_alerts', `HTTP ${vuln.status}: ${apiMsg(vuln.body)}`);
    else eq('REQ-BLD-058', 'security.vulnerability_alerts', s.security.vulnerability_alerts, vuln.status === 204);

    for (const [k, ep] of SEC_ENDPOINTS.slice(1)) {
      const r = get(`${pfx}/${ep}`, 'REQ-BLD-058', `security.${k}`, isObj);
      if (r !== null) eq('REQ-BLD-058', `security.${k}`, s.security[k], Boolean(r.enabled));
    }

    const wf = get(`${pfx}/actions/permissions/workflow`, 'REQ-BLD-058', 'actions.workflow', isObj);
    if (wf !== null) {
      eq('REQ-BLD-058', 'actions.default_workflow_permissions', s.actions.default_workflow_permissions, wf.default_workflow_permissions);
      eq('REQ-BLD-058', 'actions.can_approve_pull_request_reviews', s.actions.can_approve_pull_request_reviews, wf.can_approve_pull_request_reviews);
    }
    const fork = get(`${pfx}/actions/permissions/fork-pr-contributor-approval`, 'REQ-BLD-058', 'actions.fork_pr_contributor_approval_policy', isObj);
    if (fork !== null) eq('REQ-BLD-058', 'actions.fork_pr_contributor_approval_policy', s.actions.fork_pr_contributor_approval_policy, fork.approval_policy);

    const lbls = get(`${pfx}/labels?per_page=100`, 'REQ-BLD-058', 'labels', Array.isArray);
    if (lbls !== null) {
      const liveMap = new Map<string, Record<string, unknown>>();
      for (const l of lbls) if (isObj(l) && typeof l.name === 'string') liveMap.set(l.name.toLowerCase(), l);
      for (const exp of s.labels) {
        const live = liveMap.get(exp.name.toLowerCase());
        if (live === undefined) push('REQ-BLD-058', `label:${exp.name}`, `missing label "${exp.name}"`);
        else if (String(live.color ?? '').toLowerCase() !== exp.color.toLowerCase() || String(live.description ?? '') !== exp.description)
          push('REQ-BLD-058', `label:${exp.name}`, `label "${exp.name}" drifted (color=${String(live.color)}, desc=${JSON.stringify(live.description)})`);
      }
    }

    for (const env of s.environments) {
      const res = client.request('GET', `${pfx}/environments/${encodeURIComponent(env.name)}`);
      if (res.status === 404) {
        push('REQ-BLD-116', `environment:${env.name}`, `protected environment "${env.name}" is missing`);
        continue;
      }
      if (res.status !== 200 || !isObj(res.body)) {
        push('REQ-BLD-116', `environment:${env.name}`, `HTTP ${res.status}: ${apiMsg(res.body)}`);
        continue;
      }
      const revRule = (Array.isArray(res.body.protection_rules) ? res.body.protection_rules.filter(isObj) : []).find((r) => r.type === 'required_reviewers');
      if (revRule === undefined) {
        push('REQ-BLD-116', `environment:${env.name}`, `environment "${env.name}" lacks required_reviewers rule`);
        continue;
      }
      eq('REQ-BLD-116', `environment:${env.name}:prevent_self_review`, env.prevent_self_review, Boolean(revRule.prevent_self_review));
      const liveRevs = (Array.isArray(revRule.reviewers) ? revRule.reviewers.filter(isObj) : []).map((e) => {
        const r = isObj(e.reviewer) ? e.reviewer : {};
        const h = typeof r.login === 'string' ? r.login : typeof r.slug === 'string' ? r.slug : '';
        return { type: String(e.type ?? ''), handle: h, key: `${String(e.type ?? '')}:${h.toLowerCase()}` };
      });
      const liveKeys = new Set(liveRevs.map((r) => r.key));
      const expKeys = new Set(env.required_reviewers.map((r) => `${r.type}:${r.login.toLowerCase()}`));
      for (const reqRev of env.required_reviewers)
        if (!liveKeys.has(`${reqRev.type}:${reqRev.login.toLowerCase()}`))
          push('REQ-BLD-116', `environment:${env.name}:reviewers`, `environment "${env.name}" missing required reviewer ${reqRev.type}:${reqRev.login}`);
      for (const lr of liveRevs)
        if (!expKeys.has(lr.key))
          push('REQ-BLD-116', `environment:${env.name}:reviewers`, `environment "${env.name}" has unexpected live reviewer ${lr.type}:${lr.handle}`);
    }
  } catch (err) {
    findings.push({
      req: 'REQ-BLD-058',
      item: 'github-api',
      message: err instanceof Error ? err.message : String(err),
      action: 'Verify gh auth status and re-run.',
    });
    return mkRes(3, findings, []);
  }
  return findings.length === 0 ? mkRes(0, [], [], `repo:settings --check: ${repo} matches committed configs.\n`) : mkRes(1, findings, []);
}

export function applyRepoSettings(options: RunOptions): RepoSettingsResult {
  if (!isValidRepoSlug(options.repo)) return mkRes(2, [], [], '', `Invalid repository slug "${options.repo}"; pass --repo <owner/name>.\n`);
  const val = validateCommittedConfig(options.root);
  if (!val.ok || val.settings === null) return mkRes(1, val.findings, []);

  const { repo, client, dryRun = false } = options;
  const s = val.settings;
  const pfx = `repos/${repo}`;
  const owner = repo.split('/')[0];
  const retry = `Verify gh auth status and admin permissions, then re-run \`npm run repo:settings -- --repo ${repo}\`.`;
  const findings: Finding[] = [];
  const actions: SyncAction[] = [];
  const addAct = (method: HttpMethod, apiPath: string, description: string, body?: unknown) =>
    actions.push(body === undefined ? { method, apiPath, description } : { method, apiPath, description, body });
  const fail = (req: string, item: string, message: string, code: 1 | 3 = 1) => {
    findings.push({ req, item, message, action: retry });
    return mkRes(code, findings, actions);
  };

  try {
    const rsRes = client.request('GET', `${pfx}/rulesets?includes_parents=false`);
    if (!isOk(rsRes) || !Array.isArray(rsRes.body)) return fail('REQ-BLD-057', `GET ${pfx}/rulesets`, `HTTP ${rsRes.status}: ${apiMsg(rsRes.body)}`);
    const existingRs = nameIdMap(rsRes.body);
    for (const rs of val.rulesets) {
      const id = existingRs.get(rs.name);
      addAct(
        id !== undefined ? 'PUT' : 'POST',
        id !== undefined ? `${pfx}/rulesets/${id}` : `${pfx}/rulesets`,
        `${id !== undefined ? 'Update' : 'Create'} ruleset "${rs.name}"`,
        rs,
      );
    }

    addAct('PATCH', pfx, 'Update repository settings', s.repository);
    for (const [k, ep] of SEC_ENDPOINTS) addAct(s.security[k] ? 'PUT' : 'DELETE', `${pfx}/${ep}`, `Sync ${k}`);
    addAct('PUT', `${pfx}/actions/permissions/workflow`, 'Update Actions workflow permissions', {
      default_workflow_permissions: s.actions.default_workflow_permissions,
      can_approve_pull_request_reviews: s.actions.can_approve_pull_request_reviews,
    });
    addAct('PUT', `${pfx}/actions/permissions/fork-pr-contributor-approval`, 'Update fork PR contributor approval policy', {
      approval_policy: s.actions.fork_pr_contributor_approval_policy,
    });

    const lblRes = client.request('GET', `${pfx}/labels?per_page=100`);
    if (!isOk(lblRes) || !Array.isArray(lblRes.body)) return fail('REQ-BLD-057', `GET ${pfx}/labels`, `HTTP ${lblRes.status}: ${apiMsg(lblRes.body)}`);
    const existingLbls = new Set(lblRes.body.filter(isObj).map((l) => String(l.name ?? '').toLowerCase()));
    for (const l of s.labels) {
      const exists = existingLbls.has(l.name.toLowerCase());
      addAct(
        exists ? 'PATCH' : 'POST',
        exists ? `${pfx}/labels/${encodeURIComponent(l.name)}` : `${pfx}/labels`,
        `${exists ? 'Update' : 'Create'} label "${l.name}"`,
        exists ? { new_name: l.name, color: l.color, description: l.description } : l,
      );
    }

    for (const env of s.environments) {
      const reviewers: Array<{ type: 'User' | 'Team'; id: number }> = [];
      for (const rev of env.required_reviewers) {
        const ep = rev.type === 'User' ? `users/${encodeURIComponent(rev.login)}` : `orgs/${encodeURIComponent(owner)}/teams/${encodeURIComponent(rev.login)}`;
        const lookup = client.request('GET', ep);
        if (!isOk(lookup) || !isObj(lookup.body) || typeof lookup.body.id !== 'number')
          return fail('REQ-BLD-116', `GET ${ep}`, `HTTP ${lookup.status}: ${apiMsg(lookup.body)}`);
        reviewers.push({ type: rev.type, id: lookup.body.id });
      }
      addAct('PUT', `${pfx}/environments/${encodeURIComponent(env.name)}`, `Configure protected environment "${env.name}"`, {
        prevent_self_review: env.prevent_self_review,
        reviewers,
      });
    }

    if (dryRun) {
      const lines = actions.map((a) => `  ${a.method} ${a.apiPath} — ${a.description}`).join('\n');
      return mkRes(0, [], actions, `repo:settings dry-run plan for ${repo} (${actions.length} actions):\n${lines}\n`);
    }
    for (const act of actions) {
      const res = client.request(act.method, act.apiPath, act.body);
      if (!isOk(res)) {
        const msg = `${act.description} failed (HTTP ${res.status}: ${apiMsg(res.body)})`;
        findings.push({ req: 'REQ-BLD-057', item: `${act.method} ${act.apiPath}`, message: msg, action: retry });
      }
    }
  } catch (err) {
    return fail('REQ-BLD-057', 'github-api', err instanceof Error ? err.message : String(err), 3);
  }
  return findings.length > 0 ? mkRes(1, findings, actions) : mkRes(0, [], actions, `repo:settings applied ${actions.length} actions to ${repo}.\n`);
}
