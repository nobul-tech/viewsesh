// `attest check-commit` core: one commit's author and trailers against
// RFC-0007 REQ-HRN-020 to 022 and RFC-0008 REQ-BLD-054, with the squash
// exception of REQ-HRN-101 (RFC-0007, "Squash merges"). Pure: no I/O;
// cli.ts reads the commit with git.

import { parseTrailers, trailerFacts } from './trailers.ts';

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

/**
 * The three rules of `check-commit` (RFC-0007, "Squash merges"). There is
 * no rule of its own for REQ-HRN-020: an attested commit by the agent
 * identity or the `--author` address may carry `Signed-off-by` (the people
 * whose commits a squash folded in), and an attested commit by anyone else
 * fails the second rule whatever else it carries.
 */
export function checkCommit(commit: CommitFacts, opts: CheckOptions): CheckResult {
  const author = commit.authorEmail.toLowerCase();
  const agent = opts.agentEmail.toLowerCase();
  const squashAuthor = opts.author?.toLowerCase();
  const bots = new Set(opts.bots.map((b) => b.toLowerCase()));
  const facts = trailerFacts(parseTrailers(commit.message));
  const findings: string[] = [];
  if (author === agent && !facts.attested) {
    findings.push('REQ-HRN-021: a commit by the agent identity has no Agent-Attestation');
  }
  if (facts.attested && author !== agent && author !== squashAuthor) {
    findings.push(
      squashAuthor === undefined
        ? 'REQ-HRN-101 (RFC-0008 REQ-BLD-054): a commit carrying Agent-Attestation is not by the agent identity (pass --author to also accept the squash author, D7141-104)'
        : 'REQ-HRN-101 (RFC-0008 REQ-BLD-054): a commit carrying Agent-Attestation is by neither the agent identity nor the --author address (D7141-104)',
    );
  }
  if (!facts.attested && !bots.has(author) && !facts.signoffAddresses.includes(author)) {
    findings.push(
      'REQ-HRN-022, RFC-0008 REQ-BLD-054: no Agent-Attestation, the author is not an allow-listed bot, and no Signed-off-by names the author\'s address',
    );
  }
  return { ok: findings.length === 0, findings };
}
