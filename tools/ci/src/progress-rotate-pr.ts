// Automated progress-rotation PR job (`npm run ci:progress-rotate`,
// RFC-0015 REQ-PRC-104; D7141-122, D717a-015, D8326-006).
// Modeled on tools/ci/src/pin-bump.ts; zero third-party dependencies.

import fs from 'node:fs';
import path from 'node:path';
import { parseArgs } from 'node:util';
import { planProgressRotation } from '../../repo-check/src/progress-rotate.ts';
import type { RotationPlan } from '../../repo-check/src/progress-rotate.ts';
import { mintAppJwt } from './merge.ts';

type StrMap = Record<string, string>;
type Json = Record<string, unknown>;
type PrRes = { url: string; action: 'created' | 'updated' };

export type ProgressRotatePrOp = {
  repo: string;
  branch: string;
  title: string;
  body: string;
  token: string;
  files: StrMap;
};

export type ProgressRotatePrResult = {
  exitCode: 0 | 1 | 2;
  inactive: boolean;
  summaryMarkdown: string;
  pr?: PrRes & { branch: string };
  plan: RotationPlan;
};

export type ProgressRotatePrDeps = {
  fetch?: typeof globalThis.fetch;
  mintToken?: (repo: string, id: string, key: string, perms: StrMap) => Promise<string>;
  openOrUpdatePr?: (op: ProgressRotatePrOp) => Promise<PrRes>;
  stdout?: (text: string) => void;
  stderr?: (text: string) => void;
  writeSummary?: (summaryPath: string, markdown: string) => void;
};

export type ProgressRotatePrOptions = {
  root: string;
  repo?: string;
  dryRun?: boolean;
  keepEntries?: number;
  env?: NodeJS.ProcessEnv;
};

const GH = 'https://api.github.com';
const ROTATE_BRANCH = 'chore/progress-rotate';
const APP_PERMS: StrMap = { contents: 'write', pull_requests: 'write' };
const USAGE = 'Usage: node tools/ci/src/progress-rotate-pr.ts [--dry-run] [--root <dir>] [--repo <owner/repo>] [--keep-entries <n>] [-h|--help]\n';
const CLI_OPTS = {
  'dry-run': { type: 'boolean' },
  root: { type: 'string' },
  repo: { type: 'string' },
  'keep-entries': { type: 'string' },
  help: { type: 'boolean', short: 'h' },
} as const;

const isObj = (v: unknown): v is Json => typeof v === 'object' && v !== null && !Array.isArray(v);
const obj = (v: unknown, k: string): Json | undefined => (isObj(v) && isObj(v[k]) ? (v[k] as Json) : undefined);
const str = (v: unknown): string | undefined => (typeof v === 'string' && v.trim() !== '' ? v.trim() : undefined);

function ghHdr(token: string, hasBody = false): StrMap {
  const headers: StrMap = {
    Authorization: `Bearer ${token}`,
    Accept: 'application/vnd.github+json',
    'X-GitHub-Api-Version': '2022-11-28',
    'User-Agent': 'viewsesh',
  };
  return hasBody ? { ...headers, 'Content-Type': 'application/json' } : headers;
}

async function ghApi(fetchImpl: typeof globalThis.fetch, url: string, token: string, method = 'GET', body?: unknown): Promise<Json> {
  const res = await fetchImpl(url, {
    method,
    headers: ghHdr(token, body !== undefined),
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });
  const text = await res.text();
  if (!res.ok) throw new Error(`HTTP ${res.status} on ${method} ${url}: ${text}`);
  return (text.trim() ? JSON.parse(text) : {}) as Json;
}

async function defaultMintToken(fetchImpl: typeof globalThis.fetch, repo: string, appId: string, privateKey: string, permissions: StrMap): Promise<string> {
  const jwt = mintAppJwt(appId, privateKey);
  const inst = await ghApi(fetchImpl, `${GH}/repos/${repo}/installation`, jwt);
  if (typeof inst.id !== 'number') throw new Error('missing GitHub App installation id');
  const tok = await ghApi(fetchImpl, `${GH}/app/installations/${inst.id}/access_tokens`, jwt, 'POST', {
    repositories: [repo.split('/')[1]],
    permissions,
  });
  const token = str(tok.token);
  if (!token) throw new Error('empty installation token response');
  return token;
}

async function defaultOpenOrUpdatePr(fetchImpl: typeof globalThis.fetch, op: ProgressRotatePrOp): Promise<PrRes> {
  const api = (ep: string, method = 'GET', body?: unknown) => ghApi(fetchImpl, `${GH}/repos/${op.repo}/${ep}`, op.token, method, body);
  const baseSha = str(obj(await api('git/ref/heads/main'), 'object')?.sha);
  if (!baseSha) throw new Error('unable to resolve refs/heads/main SHA');
  const baseTree = str(obj(await api(`git/commits/${baseSha}`), 'tree')?.sha);
  if (!baseTree) throw new Error(`unable to resolve base tree SHA for commit ${baseSha}`);
  const blobs = await Promise.all(
    Object.entries(op.files).map(async ([p, content]) => {
      const sha = str((await api('git/blobs', 'POST', { content, encoding: 'utf-8' })).sha);
      if (!sha) throw new Error(`unable to create git blob SHA for ${p}`);
      return { path: p, mode: '100644', type: 'blob', sha };
    }),
  );
  const treeSha = str((await api('git/trees', 'POST', { base_tree: baseTree, tree: blobs })).sha);
  if (!treeSha) throw new Error('unable to create git tree SHA');
  const commitSha = str((await api('git/commits', 'POST', { message: op.title, tree: treeSha, parents: [baseSha] })).sha);
  if (!commitSha) throw new Error('unable to create git commit SHA');
  const encBranch = op.branch.split('/').map(encodeURIComponent).join('/');
  const refUrl = `${GH}/repos/${op.repo}/git/ref/heads/${encBranch}`;
  const refCheck = await fetchImpl(refUrl, { headers: ghHdr(op.token) });
  if (refCheck.ok) {
    await api(`git/refs/heads/${encBranch}`, 'PATCH', { sha: commitSha, force: true });
  } else if (refCheck.status === 404) {
    await api('git/refs', 'POST', { ref: `refs/heads/${op.branch}`, sha: commitSha });
  } else {
    const refText = await refCheck.text();
    throw new Error(
      `HTTP ${refCheck.status} on GET ${refUrl}: ${refText}. Remediation: Verify GitHub App contents:write permissions and network connectivity, then re-run npm run ci:progress-rotate.`,
    );
  }
  const headQuery = encodeURIComponent(`${op.repo.split('/')[0]}:${op.branch}`);
  const pullsUrl = `${GH}/repos/${op.repo}/pulls?state=open&head=${headQuery}&base=main`;
  const existingRes = await fetchImpl(pullsUrl, {
    headers: ghHdr(op.token),
  });
  if (!existingRes.ok) {
    const pullsText = await existingRes.text();
    throw new Error(
      `HTTP ${existingRes.status} on GET ${pullsUrl}: ${pullsText}. Remediation: Verify GitHub App pull_requests:write permissions and re-run npm run ci:progress-rotate.`,
    );
  }
  const existingParsed: unknown = await existingRes.json();
  const existing = Array.isArray(existingParsed) ? (existingParsed as Json[]) : [];
  if (existing.length > 0 && typeof existing[0].number === 'number') {
    const updated = await api(`pulls/${existing[0].number}`, 'PATCH', { title: op.title, body: op.body });
    return { url: str(updated.html_url) ?? '', action: 'updated' };
  }
  const created = await api('pulls', 'POST', { title: op.title, head: op.branch, base: 'main', body: op.body });
  return { url: str(created.html_url) ?? '', action: 'created' };
}

function buildPrTitle(plan: RotationPlan): string {
  const periodLabel = plan.periods.length > 0 ? plan.periods.join(', ') : 'archive index';
  return `chore(docs): archive historical progress entries (${periodLabel})`;
}

function buildPrBody(plan: RotationPlan): string {
  const changedFiles = Object.keys(plan.files)
    .sort()
    .map((f) => `\`${f}\``);
  const warningBlock = plan.warnings.length > 0 ? `\n\nWarnings:\n${plan.warnings.map((w) => `- ${w}`).join('\n')}` : '';
  return (
    `## Summary\n` +
    `Depends on: none\n\n` +
    `Automated mechanical rotation of historical \`docs/progress.md\` entries into monthly shards under \`docs/progress-history/\` (RFC-0015 REQ-PRC-104, D8326-006).\n` +
    `- Rotated entries: ${plan.rotatedCount}\n` +
    `- Retained inline: ${plan.keptCount} (anchor-pinned: ${plan.pinnedCount})\n` +
    `- Periods updated: ${plan.periods.length > 0 ? plan.periods.join(', ') : 'index only'}${warningBlock}\n\n` +
    `## Test changes\n` +
    `None\n\n` +
    `## Review after\n` +
    `- Mechanical archive rotation: ${changedFiles.join(', ')}\n\n` +
    `## Evidence\n` +
    `Files updated: ${changedFiles.join(', ')}\n`
  );
}

function buildSummary(plan: RotationPlan, inactive: boolean, pr?: PrRes & { branch: string }, errorMessage?: string): string {
  const lines = ['## Progress archive rotation summary (REQ-PRC-104)', ''];
  if (inactive) {
    lines.push('`progress-rotate.yml` is inactive: `VIEWSESH_APP_ID` / `VIEWSESH_APP_PRIVATE_KEY` secrets are unset (D7141-122). Pending rotation:', '');
  }
  if (!plan.changed) {
    lines.push('- No progress entries need rotation.');
  } else {
    lines.push(
      `- Rotated entries: ${plan.rotatedCount} (kept inline: ${plan.keptCount}, anchor-pinned: ${plan.pinnedCount})`,
      `- Files: ${Object.keys(plan.files)
        .sort()
        .map((f) => `\`${f}\``)
        .join(', ')}`,
    );
  }
  if (pr !== undefined) {
    lines.push(`- PR (${pr.action}) on \`${pr.branch}\`: ${pr.url}`);
  }
  if (plan.warnings.length > 0) {
    lines.push('', '### Warnings', ...plan.warnings.map((w) => `- ${w}`));
  }
  if (errorMessage !== undefined) {
    lines.push('', '### Errors', `- ${errorMessage}`);
  }
  return `${lines.join('\n')}\n`;
}

/** Plans docs/progress.md rotation and opens or updates the rolling chore/progress-rotate PR (REQ-PRC-104; D7141-122, D717a-015, D8326-006). */
export async function runProgressRotatePr(opts: ProgressRotatePrOptions, deps?: ProgressRotatePrDeps): Promise<ProgressRotatePrResult> {
  const fetchImpl = deps?.fetch ?? globalThis.fetch;
  const env = opts.env ?? process.env;
  const repo = opts.repo ?? str(env.GH_REPO ?? env.GITHUB_REPOSITORY) ?? 'nobul-tech/viewsesh';
  const plan = planProgressRotation(opts.root, { keepEntries: opts.keepEntries });

  const writeStepSummary = (md: string): void => {
    const summaryFile = str(env.GITHUB_STEP_SUMMARY);
    if (summaryFile) (deps?.writeSummary ?? ((f, text) => fs.appendFileSync(f, text, 'utf8')))(summaryFile, md);
  };

  if (!plan.changed) {
    const summaryMarkdown = buildSummary(plan, false);
    writeStepSummary(summaryMarkdown);
    return { exitCode: 0, inactive: false, summaryMarkdown, plan };
  }

  const appId = str(env.VIEWSESH_APP_ID);
  const appKey = str(env.VIEWSESH_APP_PRIVATE_KEY);
  const inactive = !opts.dryRun && (!appId || !appKey);

  if (opts.dryRun || inactive) {
    const summaryMarkdown = buildSummary(plan, inactive);
    writeStepSummary(summaryMarkdown);
    return { exitCode: 0, inactive, summaryMarkdown, plan };
  }

  const mint = deps?.mintToken ?? ((r, id, key, perms) => defaultMintToken(fetchImpl, r, id, key, perms));
  const openPr = deps?.openOrUpdatePr ?? ((op) => defaultOpenOrUpdatePr(fetchImpl, op));

  try {
    const token = await mint(repo, appId as string, appKey as string, { ...APP_PERMS });
    if (env.GITHUB_ACTIONS === 'true') {
      (deps?.stdout ?? ((t) => process.stdout.write(t)))(`::add-mask::${token}\n`);
    }
    const prRes = await openPr({
      repo,
      branch: ROTATE_BRANCH,
      title: buildPrTitle(plan),
      body: buildPrBody(plan),
      token,
      files: plan.files,
    });
    const pr = { ...prRes, branch: ROTATE_BRANCH };
    const summaryMarkdown = buildSummary(plan, false, pr);
    writeStepSummary(summaryMarkdown);
    return { exitCode: 0, inactive: false, summaryMarkdown, pr, plan };
  } catch (e) {
    const rawMsg = e instanceof Error ? e.message : String(e);
    const remediation = 'Remediation: Verify VIEWSESH_APP_ID / VIEWSESH_APP_PRIVATE_KEY and GitHub API status, then re-run npm run ci:progress-rotate.';
    const fullMsg = rawMsg.includes('Remediation:') ? rawMsg : `${rawMsg} ${remediation}`;
    const summaryMarkdown = buildSummary(plan, false, undefined, fullMsg);
    writeStepSummary(summaryMarkdown);
    (deps?.stderr ?? ((t) => process.stderr.write(t)))(`ci:progress-rotate: ${fullMsg}\n`);
    return { exitCode: 1, inactive: false, summaryMarkdown, plan };
  }
}

/** CLI entry point supporting --dry-run, --root, --repo, --keep-entries, and --help. */
export async function main(argv: string[], cwd = process.cwd(), env: NodeJS.ProcessEnv = process.env, deps?: ProgressRotatePrDeps): Promise<number> {
  const out = deps?.stdout ?? ((t: string) => process.stdout.write(t));
  const err = deps?.stderr ?? ((t: string) => process.stderr.write(t));
  let values: Record<string, string | boolean | undefined>;
  try {
    values = parseArgs({ args: argv, strict: true, allowPositionals: false, options: CLI_OPTS }).values;
  } catch (e) {
    err(`ci:progress-rotate: ${(e as Error).message}\n${USAGE}`);
    return 2;
  }
  if (values.help === true) {
    out(USAGE);
    return 0;
  }
  let keepEntries: number | undefined;
  const keepRaw = str(values['keep-entries']);
  if (keepRaw !== undefined) {
    const parsedNum = /^\d+$/.test(keepRaw) ? Number(keepRaw) : Number.NaN;
    if (!Number.isInteger(parsedNum) || parsedNum < 1) {
      err(`ci:progress-rotate: --keep-entries requires a positive integer.\n${USAGE}`);
      return 2;
    }
    keepEntries = parsedNum;
  }
  const res = await runProgressRotatePr(
    {
      root: path.resolve(cwd, str(values.root) ?? '.'),
      repo: str(values.repo),
      dryRun: values['dry-run'] === true,
      keepEntries,
      env,
    },
    deps,
  );
  out(res.summaryMarkdown);
  return res.exitCode;
}

if (import.meta.main) {
  try {
    process.exitCode = await main(process.argv.slice(2));
  } catch (e) {
    process.stderr.write(
      `ci:progress-rotate: internal error: ${e instanceof Error ? e.message : String(e)}\nRemediation: re-run npm run ci:progress-rotate -- --dry-run.\n`,
    );
    process.exitCode = 2;
  }
}
