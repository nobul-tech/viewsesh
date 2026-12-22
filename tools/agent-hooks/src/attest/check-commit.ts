// `attest check-commit` core: one commit's author and trailers against
// RFC-0007 REQ-HRN-020 to 022 and RFC-0008 REQ-BLD-111, with the Option B
// multi-paragraph squash rules of REQ-HRN-102 (RFC-0007 v1.4, "Squash merges").
// Pure: no I/O; cli.ts reads the commit with git and, when `needsLogin` or
// `needsMergeAppPr` says so, queries GitHub with gh.

import {
  hasBodyParagraphs,
  hasKey,
  parseAllTrailerBlocks,
  parseTrailerBlockParagraphs,
  trailerFacts,
  validateAgentAttestation,
  validateAssistedBy,
  validateSubagentDistinctness,
} from './trailers.ts';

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

/** Actionable recovery guidance printed on `check-commit` exit 1 (RFC-0007, "Failure recovery"; D40ff-008). */
export const CHECK_COMMIT_RECOVERY = [
  'Recovery (RFC-0007, "Failure recovery"; D40ff-008):',
  "1. Keep main history intact (never rewrite main; main's ruleset blocks force pushes).",
  "2. Inspect the merged pull request's commits with `gh pr view <pr> --json commits,mergeCommit,author` to verify every squashed commit's trailers and author before merge.",
  '3. Record the incident and verified commit provenance (pull request number, main commit SHA, squashed commit SHAs and attestations, and root cause) in docs/progress.md, and open a GitHub issue if a tooling or workflow defect caused it.',
  "4. Use GitHub web's COMMIT_MESSAGES squash default, CLI `attest squash-body`, or `.github/workflows/merge.yml` for future merges.",
].join('\n');

/** True when `--author-login` matches a `"merge_app": true` entry in `.github/bot-authors.json` (case-insensitive). */
export function isMergeAppLogin(opts: CheckOptions): boolean {
  if (opts.authorLogin === undefined || opts.mergeAppLogins === undefined) return false;
  const login = opts.authorLogin.toLowerCase();
  return opts.mergeAppLogins.some((m) => m.toLowerCase() === login);
}

/**
 * True when the author rule needs the login GitHub resolves the commit's
 * author to: `--author-login` is given, and the commit carries
 * `Agent-Attestation` in any valid trailer-block paragraph after paragraph 0
 * but is not by the agent identity. No other commit makes the CLI ask GitHub.
 */
export function needsLogin(commit: { authorEmail: string; message: string }, opts: CheckOptions): boolean {
  return (
    opts.authorLogin !== undefined &&
    commit.authorEmail.toLowerCase() !== opts.agentEmail.toLowerCase() &&
    trailerFacts(parseAllTrailerBlocks(commit.message)).attested
  );
}

/**
 * True when the CLI should query paginated `commits/<sha>/pulls` for the
 * merged pull request's author: `needsLogin` holds, `resolvedLogin` differs
 * from `--author-login`, and `--author-login` matches a `"merge_app": true`
 * entry in `.github/bot-authors.json` (RFC-0007 REQ-HRN-102, D40ff-009).
 */
export function needsMergeAppPr(commit: CommitFacts, opts: CheckOptions): boolean {
  if (!needsLogin(commit, opts)) return false;
  if (commit.resolvedLogin === undefined || opts.authorLogin === undefined) return false;
  if (commit.resolvedLogin.toLowerCase() === opts.authorLogin.toLowerCase()) return false;
  return isMergeAppLogin(opts);
}

/**
 * The three rules of `check-commit` (RFC-0007 v1.4, "Squash merges",
 * REQ-HRN-102; RFC-0008 REQ-BLD-111). Trailers are read across every valid
 * trailer-block paragraph after paragraph 0 (Option B). There is no rule of
 * its own for REQ-HRN-020: an attested commit that passes the second rule, by
 * the agent identity, by the `--author-login` account, or by the merged pull
 * request's author under an allow-listed `"merge_app": true` GitHub App, may
 * carry `Signed-off-by` (the people whose commits a squash folded in), and an
 * attested commit by anyone else fails the second rule whatever else it
 * carries. Logins and addresses compare without regard to case.
 */
export function checkCommit(commit: CommitFacts, opts: CheckOptions): CheckResult {
  const author = commit.authorEmail.toLowerCase();
  const agent = opts.agentEmail.toLowerCase();
  const bots = new Set(opts.bots.map((b) => b.toLowerCase()));
  const paragraphs = parseTrailerBlockParagraphs(commit.message);
  const trailers = paragraphs.flat();
  const facts = trailerFacts(trailers);
  const byLogin = opts.authorLogin !== undefined && commit.resolvedLogin !== undefined && commit.resolvedLogin.toLowerCase() === opts.authorLogin.toLowerCase();
  const byMergeAppPr =
    isMergeAppLogin(opts) &&
    commit.resolvedLogin !== undefined &&
    commit.mergedPrAuthorLogin !== undefined &&
    commit.resolvedLogin.toLowerCase() === commit.mergedPrAuthorLogin.toLowerCase();
  const findings: string[] = [];
  if (author === agent && !facts.attested) {
    findings.push('REQ-HRN-021: a commit by the agent identity has no Agent-Attestation');
  }
  if (facts.attested && author !== agent && !byLogin && !byMergeAppPr) {
    findings.push(
      opts.authorLogin === undefined
        ? 'REQ-HRN-102 (RFC-0008 REQ-BLD-111): a commit carrying Agent-Attestation is not by the agent identity (pass --author-login to also accept the merging account, D7141-104)'
        : isMergeAppLogin(opts)
          ? 'REQ-HRN-102 (RFC-0008 REQ-BLD-111): a commit carrying Agent-Attestation is by neither the agent identity, the --author-login merge app, nor the author of a merged pull request whose merge_commit_sha matches this commit (D7141-104, D40ff-009)'
          : 'REQ-HRN-102 (RFC-0008 REQ-BLD-111): a commit carrying Agent-Attestation is by neither the agent identity nor an address GitHub resolves to the --author-login account (D7141-104)',
    );
  }
  if (!facts.attested && !bots.has(author) && !facts.signoffAddresses.includes(author)) {
    findings.push(
      hasBodyParagraphs(commit.message)
        ? "REQ-HRN-022, RFC-0008 REQ-BLD-111: no Agent-Attestation, the author is not an allow-listed bot, and no Signed-off-by names the author's address"
        : "REQ-HRN-022, RFC-0008 REQ-BLD-111: blank or title-only commit body with no Agent-Attestation, the author is not an allow-listed bot, and no Signed-off-by names the author's address",
    );
  }
  for (const trailer of trailers) {
    if (hasKey(trailer, 'Agent-Attestation')) {
      const err = validateAgentAttestation(trailer.value);
      if (err !== undefined) {
        findings.push(
          `REQ-HRN-018: malformed Agent-Attestation trailer (${err}); expected "; "-separated key=value pairs with v=1, harness=<name[/version]>, model=<id>, env=<local|cloud|ci>, os=<platform>-<arch>, and role=<session|subagent>`,
        );
      }
    } else if (hasKey(trailer, 'Assisted-by')) {
      const err = validateAssistedBy(trailer.value);
      if (err !== undefined) {
        findings.push(`REQ-HRN-018: malformed Assisted-by trailer (${err}); expected "<harness>:<model>"`);
      }
    }
  }
  for (const paragraph of paragraphs) {
    findings.push(...validateSubagentDistinctness(paragraph, true));
  }
  return { ok: findings.length === 0, findings };
}
