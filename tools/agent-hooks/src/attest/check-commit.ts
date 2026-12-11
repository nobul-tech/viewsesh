// `attest check-commit` core: one commit's author and trailers against
// RFC-0007 REQ-HRN-020 to 022 and RFC-0008 REQ-BLD-054, with the squash
// exception of REQ-HRN-101 (RFC-0007, "Squash merges"). Pure: no I/O;
// cli.ts reads the commit with git and, when `needsLogin` says so, the
// login GitHub resolves its author to with gh.

import { parseTrailers, trailerFacts } from './trailers.ts';

export type CommitFacts = {
  authorEmail: string;
  message: string;
  /**
   * The GitHub login the commit's author resolves to (`gh api
   * repos/{owner}/{repo}/commits/<sha> --jq .author.login`); read only when
   * `needsLogin` is true.
   */
  resolvedLogin?: string;
  /**
   * The `user.login` of the merged pull request (`merged_at != null`) whose
   * `merge_commit_sha` equals this commit, used when `--author-login` matches
   * a `"merge_app": true` entry in `.github/bot-authors.json` (RFC-0007 REQ-HRN-102).
   */
  mergedPrAuthorLogin?: string;
};

export type CheckOptions = {
  /** The address of agents' own commits (`--agent-email`, default `info@nobul.tech`). */
  agentEmail: string;
  /** Allow-listed bot author addresses (`author_email` in `.github/bot-authors.json`). */
  bots: string[];
  /**
   * The merging account's GitHub login (`--author-login`, D7141-104): an
   * attested commit whose author GitHub resolves to it passes the author
   * rule and may carry `Signed-off-by`. No default.
   */
  authorLogin?: string;
  /**
   * Allow-listed GitHub logins of entries with `"merge_app": true` in
   * `.github/bot-authors.json` (RFC-0007 REQ-HRN-102, RFC-0008 REQ-BLD-111).
   */
  mergeAppLogins?: string[];
};

/** `ok` is true when the commit passes; each finding names the rule it breaks. */
export type CheckResult = { ok: boolean; findings: string[] };

/**
 * True when the author rule needs the login GitHub resolves the commit's
 * author to: `--author-login` is given, and the commit carries
 * `Agent-Attestation` but is not by the agent identity. No other commit
 * makes the CLI ask GitHub.
 */
export function needsLogin(commit: { authorEmail: string; message: string }, opts: CheckOptions): boolean {
  return (
    opts.authorLogin !== undefined && commit.authorEmail.toLowerCase() !== opts.agentEmail.toLowerCase() && trailerFacts(parseTrailers(commit.message)).attested
  );
}

/**
 * The three rules of `check-commit` (RFC-0007, "Squash merges"). There is
 * no rule of its own for REQ-HRN-020: an attested commit that passes the
 * second rule, by the agent identity or by the `--author-login` account,
 * may carry `Signed-off-by` (the people whose commits a squash folded in),
 * and an attested commit by anyone else fails the second rule whatever
 * else it carries. Logins and addresses compare without regard to case.
 */
export function checkCommit(commit: CommitFacts, opts: CheckOptions): CheckResult {
  const author = commit.authorEmail.toLowerCase();
  const agent = opts.agentEmail.toLowerCase();
  const bots = new Set(opts.bots.map((b) => b.toLowerCase()));
  const facts = trailerFacts(parseTrailers(commit.message));
  const byLogin = opts.authorLogin !== undefined && commit.resolvedLogin !== undefined && commit.resolvedLogin.toLowerCase() === opts.authorLogin.toLowerCase();
  const findings: string[] = [];
  if (author === agent && !facts.attested) {
    findings.push('REQ-HRN-021: a commit by the agent identity has no Agent-Attestation');
  }
  if (facts.attested && author !== agent && !byLogin) {
    findings.push(
      opts.authorLogin === undefined
        ? 'REQ-HRN-101 (RFC-0008 REQ-BLD-054): a commit carrying Agent-Attestation is not by the agent identity (pass --author-login to also accept the merging account, D7141-104)'
        : 'REQ-HRN-101 (RFC-0008 REQ-BLD-054): a commit carrying Agent-Attestation is by neither the agent identity nor an address GitHub resolves to the --author-login account (D7141-104)',
    );
  }
  if (!facts.attested && !bots.has(author) && !facts.signoffAddresses.includes(author)) {
    findings.push(
      "REQ-HRN-022, RFC-0008 REQ-BLD-054: no Agent-Attestation, the author is not an allow-listed bot, and no Signed-off-by names the author's address",
    );
  }
  return { ok: findings.length === 0, findings };
}
