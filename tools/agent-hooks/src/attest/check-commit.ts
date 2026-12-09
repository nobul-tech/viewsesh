// `attest check-commit` core: one commit's author and trailers against
// RFC-0007 REQ-HRN-020 to 022 and RFC-0008 REQ-BLD-054, with the squash
// exception of REQ-HRN-101 (RFC-0007, "Squash merges").
//
// Stub committed with its failing tests (AGENTS.md "Process for every
// task", step 2): it holds the API the tests call and no logic, so the
// tests fail by assertion (RFC-0008 REQ-BLD-043). The implementation
// replaces the body.

export type CommitFacts = { authorEmail: string; message: string };

export type CheckOptions = {
  /** The address of agents' own commits (`--agent-email`, default `info@nobul.tech`). */
  agentEmail: string;
  /** Allow-listed bot author addresses (`author_email` in `.github/bot-authors.json`). */
  bots: string[];
  /**
   * The squash author (`--author`, the merging account's GitHub noreply
   * address, D7141-104): an attested commit by it passes the author rule
   * and may carry `Signed-off-by`. No default.
   */
  author?: string;
};

/** `ok` is true when the commit passes; each finding names the rule it breaks. */
export type CheckResult = { ok: boolean; findings: string[] };

export function checkCommit(commit: CommitFacts, opts: CheckOptions): CheckResult {
  void commit;
  void opts;
  return { ok: false, findings: [] };
}
