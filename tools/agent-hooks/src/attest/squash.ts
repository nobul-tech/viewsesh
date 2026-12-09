// `attest squash-body` core: a pull request's squash commit subject, body
// and author (RFC-0007, "Squash merges"; REQ-HRN-023, REQ-HRN-100).
//
// Stub committed with its failing tests (AGENTS.md "Process for every
// task", step 2): it holds the API the tests call and no logic, so the
// tests fail by assertion (RFC-0008 REQ-BLD-043). The implementation
// replaces the body.

/** One commit author as `gh pr view --json commits` lists it. */
export type PrAuthor = { email: string; name: string; login?: string };

/** One commit of `gh pr view --json commits`. */
export type PrCommit = {
  oid: string;
  messageHeadline: string;
  messageBody: string;
  authors: PrAuthor[];
};

/** The JSON of `gh pr view <n> --json number,title,headRefOid,commits`. */
export type PrView = {
  number: number;
  title: string;
  headRefOid: string;
  commits: PrCommit[];
};

export type SquashOptions = {
  /** The address of agents' own commits (`--agent-email`, default `info@nobul.tech`). */
  agentEmail: string;
  /** Allow-listed bot author addresses (`author_email` in `.github/bot-authors.json`). */
  bots: string[];
  /**
   * The squash author for a pull request with any agent commit (`--author`,
   * the merging account's GitHub noreply address, D7141-104); no default.
   * Ignored for a pull request of one person's or one bot's commits.
   */
  author?: string;
};

/** A commit at fault: its full object ID and the reason, naming the rule. */
export type SquashFault = { oid: string; reason: string };

/**
 * On failure, `faults` lists the commits at fault; when there are none but
 * the pull request has an agent commit and no `author` was given,
 * `needsAuthor` is true (the CLI exits 2).
 */
export type SquashResult =
  | { ok: true; subject: string; body: string; authorEmail: string; head: string }
  | { ok: false; faults: SquashFault[]; needsAuthor?: boolean };

export function buildSquash(pr: PrView, opts: SquashOptions): SquashResult {
  void pr;
  void opts;
  return { ok: false, faults: [] };
}

/**
 * Compares the number of commits `gh pr view` listed with the pull
 * request's commit count (`gh api repos/{owner}/{repo}/pulls/<pr> --jq
 * .commits`): undefined when they agree, else a message naming both
 * numbers (the CLI exits 3, so no commit is ever left out).
 */
export function checkCommitCount(listed: number, expected: number): string | undefined {
  void listed;
  void expected;
  return undefined;
}
