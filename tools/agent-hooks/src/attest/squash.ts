// `attest squash-body` core: a pull request's squash commit subject, body
// and author (RFC-0007, "Squash merges"; REQ-HRN-023, REQ-HRN-105).
// Pure: no I/O; cli.ts reads `gh` and writes the files.

import { hasKey, parseTrailers, trailerFacts, validateAgentAttestation, validateAssistedBy, validateSubagentDistinctness, type Trailer } from './trailers.ts';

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
   * the address the commander chose for the merging account, D7141-104);
   * no default.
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

/** The trailer keys a squash commit carries (REQ-HRN-023), lower-cased. */
const CARRIED = ['assisted-by', 'agent-session', 'agent-attestation', 'co-authored-by', 'signed-off-by'];

/** U+2026, which GitHub puts at the cut of a long `messageHeadline` and the start of its continuation. */
const ELLIPSIS = '…';

/**
 * A commit's full subject and its message as git holds it: the full
 * subject, a blank line, the message body. GitHub cuts a long
 * `messageHeadline` and ends it with `…`; the rest of the subject then
 * starts `messageBody`, after a `…`. When both are so, the subject is
 * rebuilt and the message body is the rest of `messageBody` after its first
 * line (RFC-0007, "Squash merges"; shared contract v1.2, item I).
 */
function fullMessage(c: PrCommit): { subject: string; message: string } {
  if (c.messageHeadline.endsWith(ELLIPSIS) && c.messageBody.startsWith(ELLIPSIS)) {
    const nl = c.messageBody.indexOf('\n');
    const first = (nl === -1 ? c.messageBody : c.messageBody.slice(0, nl)).replace(/\r$/, '');
    const subject = c.messageHeadline.slice(0, -ELLIPSIS.length) + first.slice(ELLIPSIS.length);
    return { subject, message: `${subject}\n\n${nl === -1 ? '' : c.messageBody.slice(nl + 1)}` };
  }
  return { subject: c.messageHeadline, message: `${c.messageHeadline}\n\n${c.messageBody}` };
}

/** The commit's git author: the first `authors` entry; later ones are `Co-authored-by` names. */
function gitAuthor(c: PrCommit): string {
  return c.authors.length > 0 ? c.authors[0].email : '';
}

/**
 * The faults of one commit against REQ-HRN-018, 020, 021, 022 and RFC-0008
 * REQ-BLD-111 ("Squash merges": a commit is at fault when any would fail it).
 */
function commitFaults(c: PrCommit, trailers: Trailer[], agent: string, bots: Set<string>): SquashFault[] {
  const facts = trailerFacts(trailers);
  const author = gitAuthor(c).toLowerCase();
  const faults: SquashFault[] = [];
  const fault = (reason: string): void => {
    faults.push({ oid: c.oid, reason });
  };
  if (facts.attested && facts.signedOff) {
    fault('REQ-HRN-020: carries both Agent-Attestation and Signed-off-by; agents never certify the DCO');
  }
  if (author === agent && !facts.attested) {
    fault('REQ-HRN-021: by the agent identity without Agent-Attestation');
  }
  if (!facts.attested && !facts.signedOff && !bots.has(author)) {
    fault('REQ-HRN-022: carries neither Agent-Attestation nor Signed-off-by and its author is not an allow-listed bot');
  }
  if (author !== agent && !bots.has(author) && !facts.signoffAddresses.includes(author)) {
    fault('RFC-0008 REQ-BLD-111: its author is not the agent identity, an allow-listed bot or the address of one of its own Signed-off-by trailers');
  }
  for (const trailer of trailers) {
    if (hasKey(trailer, 'Agent-Attestation')) {
      const err = validateAgentAttestation(trailer.value);
      if (err !== undefined) {
        fault(
          `REQ-HRN-018: malformed Agent-Attestation trailer (${err}); expected "; "-separated key=value pairs with v=1, harness=<name[/version]>, model=<id>, env=<local|cloud|ci>, os=<platform>-<arch>, and role=<session|subagent>`,
        );
      }
    } else if (hasKey(trailer, 'Assisted-by')) {
      const err = validateAssistedBy(trailer.value);
      if (err !== undefined) {
        fault(`REQ-HRN-018: malformed Assisted-by trailer (${err}); expected "<harness>:<model>"`);
      }
    }
  }
  for (const err of validateSubagentDistinctness(trailers, false)) {
    fault(err);
  }
  return faults;
}

/**
 * Builds the squash commit of a pull request (RFC-0007, "Squash merges").
 * Every commit is checked first; commits at fault come back as faults. With
 * none, a pull request with any agent commit (one carrying
 * `Agent-Attestation`) takes `opts.author` and, without it, asks for one
 * (`needsAuthor`); otherwise all commits must share one author address (a
 * person signed off under it, or one allow-listed bot), or be by allow-listed
 * bot(s) plus one person signed off under their own address (D717a-013), or
 * every commit is at fault. The same input always gives the same output.
 */
export function buildSquash(pr: PrView, opts: SquashOptions): SquashResult {
  if (pr.commits.length === 0) {
    return { ok: false, faults: [{ oid: pr.headRefOid, reason: 'the pull request lists no commits' }] };
  }
  const agent = opts.agentEmail.toLowerCase();
  const bots = new Set(opts.bots.map((b) => b.toLowerCase()));
  const parsed = pr.commits.map((c) => {
    const full = fullMessage(c);
    return { commit: c, subject: full.subject, trailers: parseTrailers(full.message) };
  });

  const faults = parsed.flatMap((p) => commitFaults(p.commit, p.trailers, agent, bots));
  if (faults.length > 0) return { ok: false, faults };

  let authorEmail: string;
  if (parsed.some((p) => p.trailers.some((t) => hasKey(t, 'Agent-Attestation')))) {
    if (opts.author === undefined) return { ok: false, faults: [], needsAuthor: true };
    authorEmail = opts.author;
  } else {
    const authors = new Set(pr.commits.map((c) => gitAuthor(c).toLowerCase()));
    const people = pr.commits.filter((c) => !bots.has(gitAuthor(c).toLowerCase()));
    const personAuthors = new Set(people.map((c) => gitAuthor(c).toLowerCase()));
    if (authors.size === 1) {
      // One person signed off under their own address, or one allow-listed bot:
      // the per-commit checks above have already proved which.
      authorEmail = gitAuthor(pr.commits[0]);
    } else if (personAuthors.size === 1) {
      // Allow-listed bot commit(s) plus one person's Signed-off-by commits (D717a-013).
      authorEmail = gitAuthor(people[0]);
    } else {
      const reason = `REQ-HRN-105: the pull request's commits have ${authors.size} different authors and none carries Agent-Attestation, so no squash author rule applies`;
      return { ok: false, faults: pr.commits.map((c) => ({ oid: c.oid, reason })) };
    }
  }

  const summary = parsed.map((p) => `- ${p.subject}`);
  const seen = new Set<string>();
  const carried: string[] = [];
  for (const p of parsed) {
    for (const t of p.trailers) {
      if (!CARRIED.includes(t.key.toLowerCase())) continue;
      // Compared, and written, without trailing whitespace or carriage returns.
      const line = t.line.replace(/\s+$/, '');
      if (seen.has(line)) continue;
      seen.add(line);
      carried.push(line);
    }
  }
  const body = carried.length > 0 ? `${summary.join('\n')}\n\n${carried.join('\n')}\n` : `${summary.join('\n')}\n`;
  return { ok: true, subject: `${pr.title} (#${pr.number})`, body, authorEmail, head: pr.headRefOid };
}

/**
 * Compares the number of commits `gh pr view` listed with the pull
 * request's commit count (`gh api repos/{owner}/{repo}/pulls/<pr> --jq
 * .commits`): undefined when they agree, else a message naming both
 * numbers (the CLI exits 3, so no commit is ever left out).
 */
export function checkCommitCount(listed: number, expected: number): string | undefined {
  if (listed === expected) return undefined;
  return `gh pr view listed ${listed} commits but the pull request has ${expected}; refusing to build a squash message with commits missing`;
}

/**
 * Checks that parsed JSON has the shape of `PrView` and returns it; throws
 * an Error naming the first field that does not (the CLI exits 3).
 */
export function toPrView(json: unknown): PrView {
  const isObject = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);
  if (!isObject(json)) throw new Error('the pull request JSON is not an object');
  const { number, title, headRefOid, commits } = json;
  if (typeof number !== 'number' || !Number.isInteger(number)) throw new Error('the pull request JSON has no integer "number"');
  if (typeof title !== 'string') throw new Error('the pull request JSON has no string "title"');
  if (typeof headRefOid !== 'string' || !/^[0-9a-f]{40}([0-9a-f]{24})?$/.test(headRefOid)) {
    throw new Error('the pull request JSON has no object ID "headRefOid"');
  }
  if (!Array.isArray(commits)) throw new Error('the pull request JSON has no "commits" list');
  const out: PrCommit[] = commits.map((c: unknown, i: number) => {
    if (!isObject(c)) throw new Error(`commit ${i} is not an object`);
    const { oid, messageHeadline, messageBody, authors } = c;
    if (typeof oid !== 'string' || !/^[0-9a-f]{40}([0-9a-f]{24})?$/.test(oid)) throw new Error(`commit ${i} has no object ID "oid"`);
    if (typeof messageHeadline !== 'string' || typeof messageBody !== 'string') {
      throw new Error(`commit ${oid} has no string "messageHeadline" and "messageBody"`);
    }
    if (!Array.isArray(authors) || authors.length === 0) throw new Error(`commit ${oid} has no "authors" list`);
    const list: PrAuthor[] = authors.map((a: unknown) => {
      if (!isObject(a) || typeof a.email !== 'string' || typeof a.name !== 'string') {
        throw new Error(`commit ${oid} has an author without string "email" and "name"`);
      }
      return typeof a.login === 'string' ? { email: a.email, name: a.name, login: a.login } : { email: a.email, name: a.name };
    });
    return { oid, messageHeadline, messageBody, authors: list };
  });
  return { number, title, headRefOid, commits: out };
}
