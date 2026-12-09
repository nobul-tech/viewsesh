# RFC-0007: Agent provenance attestation

- Status: Accepted (2026-12-09, D7141-078)
- Created: 2026-12-08
- Authors: session commander 7141 (Claude Code), for the maintainer
- Supersedes:
- Superseded by:

Versions:

- v1.3 (2026-12-09, mission 7141-60-squash-merge): squash is the merge
  method (D7141-103). "Squash merges" gives the subject, the body and its
  trailer order, the author rules, the `squash-body` and `check-commit`
  commands, `--author`, `--author-login` and `--agent-email`. A squash
  commit of a pull request with any agent commit is authored by the
  merging account under the address the commander chose for it
  (D7141-104, amending D7141-065 for squash commits only), and
  `check-commit` checks such a commit's author by GitHub login. New
  REQ-HRN-100 (the squash commit's author) and REQ-HRN-101 (CI checks
  each commit that reaches `main`, in its push run). The mixed pull
  request question is closed by "Squash merges"; the `--author-email`
  question records that GitHub refused the noreply address; the hook
  question's requirements take REQ-HRN-102 on. Doc review 9615-6 (two
  rounds): wording of "Squash merges" and its Test plan rows.
- v1.2 (2026-12-09): commit identities (D7141-065). REQ-HRN-021 applies
  to the agent identity `info@nobul.tech`, REQ-HRN-022 exempts allow-listed
  bots, and CI checks only the commits a pull request adds (RFC-0008).
  People, the maintainer included, sign off under their own address, and
  no tracked file names a person's own address (D7141-077). After the
  independent design review be58-5: a squash commit's author follows its
  pull request's authors; the session values live per session in the
  common git directory, so worktrees made mid-session find them. Questions
  added on telling an agent's commit from a person's and on squash
  commits.
- v1.1 (2026-12-08): decision IDs renamed to `D7141-<nnn>` (D7141-051).
- v1.0 (2026-12-08): first version.

## Summary

Every commit an agent writes carries the same three git trailers, whatever
the model, harness or environment: `Assisted-by` (the Linux kernel's form,
for interoperability), `Agent-Session`, and a versioned, extensible
`Agent-Attestation` that records harness, model, settings such as effort,
environment and OS. A `commit-msg` hook fills them from what the harness
exposes and marks every value the agent only declared. People commit
under their own address with `Signed-off-by` instead, and allow-listed bots
carry neither. Pull requests merge by squash, and a tool carries every
attestation and the right author into the squash commit. viewsesh reads
the same trailers to link commits to the sessions that produced them.

## Motivation

[D7141-031](../docs/decisions.md), from the commander's turn 6 answer:
agent commits use `info@nobul.tech` (D7141-022), the agent identity below,
and "include the harness and model in provenance, and ... settings such as
thinking effort level", standardized "across all models, harnesses and
environments (cloud, local, operating system)". Until this RFC, agent
commits carry only `Agent-Session` (kept by D7141-033) and
`Co-Authored-By`; neither names the model, the harness version or where
the agent ran.

[D7141-065](../docs/decisions.md), from the commander's turn 45 answer:
agents commit as the agent identity with the attestation, the maintainer
commits under his own address with `Signed-off-by`, and this RFC's checks
pass such commits. v1.1's checks failed some of them (gap G09 of audit
7141-34): REQ-HRN-021 rejected every commit by the agent identity without
an attestation, a person's signed-off commit under the repository's local
identity included; REQ-HRN-022 rejected Dependabot and GitHub web merge
commits, which carry neither trailer; and no rule said which commits CI
checks. D7141-077 limits a person's own address to that person's own
commits: agent commits and every tracked file keep to `info@nobul.tech`.

[D7141-103](../docs/decisions.md), from the commander's answer to RFI
7141-82, asked as 7141-57 ("lets use squash, thats decided"): pull
requests merge by squash only. GitHub's squash runs no hooks and takes
the merging account's default email, so v1.3 specifies the tool that
builds the squash commit's message and author, and a check of each
commit that reaches `main`, which no pull-request check sees.

[D7141-104](../docs/decisions.md), from the commander's answers to RFI
7141-83, asked as 7141-58, and RFI 7141-89: the squash commit of a pull
request with any agent commit is authored by the account that merges,
under the address the commander chose for it, [his own address] for
now, which D7141-065 allows on his commits; its message's attestations
record the agents. It amends D7141-065 for squash commits only: agents'
own commits stay `info@nobul.tech`.

Prior art: the Linux kernel requires `Assisted-by: AGENT_NAME:MODEL_VERSION
[TOOL1] [TOOL2]` and forbids agents from adding `Signed-off-by`
([coding-assistants](https://docs.kernel.org/7.1/process/coding-assistants.html));
AgentsView fills a session trailer from the harness environment ([practice
sweep, finding 4](../docs/research/7141-9-sweep-practice-findings.md)).

## Requirements

In these requirements, CI is the `trailers` job of
[RFC-0008](0008-repository-build-release.md). It checks exactly the
commits a pull request adds (REQ-BLD-086) and, on each push to `main`, the
commit the push brings (REQ-HRN-101, REQ-BLD-086). RFC-0008 REQ-BLD-054
rules which author addresses pass, and REQ-BLD-055 identifies bot pull
requests and their commits.

| ID | Requirement (EARS) |
|----|--------------------|
| REQ-HRN-018 | When an agent creates a commit, the `commit-msg` hook shall add `Assisted-by`, `Agent-Session` and `Agent-Attestation` trailers in the format below. [example] |
| REQ-HRN-019 | The hook shall take each value from the harness (hook input, environment or settings) where the harness exposes it; if only the agent's declaration supplies a value, then the hook shall list that key under `self`; if neither supplies it, then the hook shall omit the key. It shall never invent a value. [property] |
| REQ-HRN-020 | If a commit carries `Agent-Attestation` and `Signed-off-by`, then CI shall fail: agents never certify the DCO. [example] |
| REQ-HRN-021 | If a commit by the agent identity `info@nobul.tech` lacks `Agent-Attestation`, then CI shall fail. [example] |
| REQ-HRN-022 | If a commit has neither `Agent-Attestation` nor `Signed-off-by` and its author is not on the bot allow-list (RFC-0008 REQ-BLD-055), then CI shall fail: people certify the DCO under their own address. [example] |
| REQ-HRN-023 | When an agent squash-merges a pull request, the merge commit message shall carry every distinct attestation of the PR's commits. [property] |
| REQ-HRN-024 | The attestation shall contain no host name, user name, path or email address. [property] |
| REQ-HRN-100 | When `attest squash-body` builds a squash commit's message, it shall set the author as "Squash merges" says; if a commit is at fault or no author rule there applies, then it shall exit 1, name each commit at fault and write no message; if a pull request with any agent commit is given no `--author`, then it shall exit 2. [example] |
| REQ-HRN-101 | When a commit reaches `main`, CI shall check it with `attest check-commit` and fail if its author and trailers break REQ-HRN-020 to 022 or RFC-0008 REQ-BLD-054, except that a commit carrying `Agent-Attestation` may be authored by the agent identity, or by an address GitHub resolves to the account that pushed it to `main` (`--author-login`, D7141-104), and such a commit may carry `Signed-off-by` beside its attestations. [example] |

## Design

### Trailers

```text
Assisted-by: claude-code:claude-opus-5-5
Agent-Session: 64a39e81-cc5b-4a6b-a030-ea2c80787141
Agent-Attestation: v=1; harness=claude-code/2.1.339; model=claude-opus-5-5; effort=high; env=local; os=darwin-arm64; role=session; self=effort
Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
```

`Agent-Attestation` is `key=value` pairs separated by `; `. Parsers ignore
unknown keys, so harnesses and projects can add keys without a version bump.

| Key | Value | Required |
|-----|-------|----------|
| `v` | Schema version, `1` | yes |
| `harness` | `<name>/<version>`: `claude-code`, `cursor-cli`, `cursor-ide`, `codex`, `gemini-cli`, `agy`, `copilot` | yes |
| `model` | Model ID as the harness reports it | yes |
| `effort` | Reasoning effort or thinking level in the harness's own terms | when known |
| `mode` | Permission or run mode (`default`, `auto`, `plan`, `bypass`, `fast`) | when known |
| `env` | `local`, `cloud` or `ci` | yes |
| `os` | `<platform>-<arch>` as Node reports them: `darwin-arm64`, `win32-x64`, `linux-x64` | yes |
| `role` | `session` or `subagent` | yes |
| `agent` | Subagent or mission ID when `role=subagent` | when known |
| `self` | Comma-separated keys whose values only the agent declared | when any |
| `x-<name>` | Extension keys | no |

`Assisted-by` repeats harness and model in the kernel's form for tools that
read only that trailer. `Co-Authored-By` stays where a harness adds it.

### Filling the values

1. The `session-context` hook ([RFC-0005](0005-agent-harness.md)) writes
   the harness-reported values for the session to
   `agent-attestation/<session ID>.json` in the common git directory
   (`git rev-parse --git-common-dir`). Every worktree of a checkout shares
   that directory, so a worktree an agent creates mid-session finds the
   file, and one file per session keeps two sessions in one checkout apart.
2. At commit time the `commit-msg` hook takes the session ID from the
   harness environment through the harness's adapter, reads that
   session's file, reads any value the environment gives directly, adds
   declared values from `VIEWSESH_AGENT_*` environment variables (marked
   `self`), and writes the trailers with `git interpret-trailers`. With no
   harness marker it adds nothing (Unresolved questions).
3. One adapter per harness in `tools/agent-hooks/src/attest/` knows what that
   harness exposes; the adapter's tests record the fields verified for it.

### Squash merges

Pull requests merge by squash only (D7141-103): one commit per pull
request on `main`. Rebase merges and merge commits are no longer used;
pull requests #1 to #4 merged by rebase before the decision and stay as
they are. GitHub's server-side squash runs no hooks, so the `attest` tool
builds the squash commit's subject, body and author. It lives in
`tools/agent-hooks/src/attest/`, beside the harness adapters, and runs as
`npm run attest` (RFC-0008, "Script contract"). The merging agent runs,
in order:

```text
npm run attest -- squash-body <pr> --body-file <file> --author <a>
gh pr merge <pr> --squash --subject "<subject>" --body-file <file> --author-email <author-email> --match-head-commit <sha>
npm run attest -- check-commit <rev> --author-login <login>
```

`<a>` is the address the commander chose for the merging account
(D7141-104), and `<login>` is the merging account's GitHub login. An
agent commit, here and in REQ-HRN-100, is a commit that carries
`Agent-Attestation`.

1. `squash-body` reads the pull request with
   `gh pr view <pr> --json number,title,headRefOid,commits` and checks
   that `gh` listed every commit: it compares their number with
   `gh api repos/{owner}/{repo}/pulls/<pr> --jq .commits`, so a long pull
   request is never squashed with commits missing. It writes the squash
   commit's body to `<file>` and prints three lines on stdout:
   `subject: <subject>`, `author-email: <author-email>` and `head: <sha>`.
2. `gh pr merge` takes those three values, so GitHub sets the author the
   tool chose, not the merging account's default email, and refuses the
   merge if the branch moved after the body was built. For a pull request
   with any agent commit, `<author-email>` is `<a>`.
3. `check-commit` checks the commit the merge adds to `main`
   (REQ-HRN-101). CI runs the same check on every push to `main`.

The subject is the pull request's title, then ` (#<number>)`, as GitHub's
own squash subject reads, so every commit on `main` names its pull
request.

A commit's full subject comes from `gh`'s output. GitHub cuts a long
`messageHeadline` at about 70 characters and ends it with `…` (U+2026),
and the rest of the subject then starts `messageBody`, after a `…`. So
when `messageHeadline` ends with `…` and `messageBody` starts with `…`,
the full subject is the headline without its final `…`, followed by the
body's first line without its leading `…`, and the message body is the
rest of `messageBody` after that first line. Otherwise the full subject
is `messageHeadline` and the message body is `messageBody`.

The body's first paragraph has one line `- <full subject>` per commit,
in the pull request's commit order; a merge commit in the list gets its
line like any other. After a blank line comes one trailer block: every
distinct trailer line of the pull request's commits whose key is
`Assisted-by`, `Agent-Session`, `Agent-Attestation`, `Co-Authored-By` or
`Signed-off-by` (the key matched without regard to case), in order of
first appearance: commits in pull request order, lines in message order.
Each line is written as found, less any trailing whitespace and carriage
return, and a line equal to one already written is dropped. Other
trailers are not carried. With no such line, the body is the first
paragraph alone. The body ends with a newline. The tool never writes a
trailer line that is not in the commits (no invented value, REQ-HRN-019's
rule), and the same input always gives the same output (REQ-HRN-023).

Both commands read a commit's trailers the same way. The message is the
full subject, a blank line, then the message body in `squash-body`, and
the message git holds in `check-commit`. Paragraphs are separated by
blank or whitespace-only lines. The last paragraph is the trailer block
only when the message has more than one paragraph and every line of it
is a trailer line: `Key: value`, a key of letters, digits and hyphens
that starts with a letter or digit, a colon, then at least one space.
Otherwise the commit has no trailers. So the subject line never holds
trailers; a continuation line, which starts with no key, leaves its
paragraph with none; and so does a `Key:value` line with no space after
the colon, such as a URL. Lines may end in CRLF. Keys match without
regard to case.

The author (REQ-HRN-100) comes from each commit's git author: the first
entry of the commit's `authors` list in `gh`'s output, since later
entries are `Co-authored-by` names. The tool first checks every commit.
A commit is at fault when REQ-HRN-020, 021 or 022 or RFC-0008
REQ-BLD-054 would fail it: it carries both `Agent-Attestation` and
`Signed-off-by`; it is by the agent identity without an attestation; it
carries neither trailer and its author is not an allow-listed bot
(`author_email` in `.github/bot-authors.json`); or its author is not the
agent identity, an allow-listed bot or the address of one of its own
`Signed-off-by` trailers. With no commit at fault, the author is, by the
first rule that applies:

- any commit carries `Agent-Attestation`: the address given with
  `--author`, the address the commander chose for the merging account
  (D7141-104);
- every commit is by one person (one author address), signed off under
  that address: that address;
- every commit is by one allow-listed bot: that bot's address.

`--author` has no default. It counts only in the first rule above;
everywhere else, a person's or a bot's pull request included, it is
ignored.

`squash-body` stops at the first of these steps that fails, in this
order:

1. Its arguments, exit 2: an unknown option, an option given twice, an
   option without a value or with an empty one, a missing or extra
   `<pr>`, a `<pr>` that is not a number, or no `--body-file`.
2. Reading its input, exit 3: the bot allow-list (outside a git
   repository without `--bots`, or unreadable or malformed), the pull
   request JSON (`gh` failing, unreadable or malformed, of the wrong
   shape, or for another pull request number), and the commit count,
   when it differs.
3. The faults above, exit 1. A pull request that lists no commits is at
   fault too, reported under its head commit's short SHA.
4. A pull request with any agent commit and no `--author`: exit 2, saying
   so.
5. The author rules. With several authors and no agent commit, no rule
   applies: every commit is at fault for that reason, exit 1.

On exit 1 it prints one line per fault on stdout, the commit's short SHA
(its first 12 characters) and the reason, naming the rule it breaks,
then a summary line. It writes the body file only when it exits 0.

Addresses compare without regard to case. The address of a
`Signed-off-by` value is the text inside its last `<` and `>`; a value
without them names no address. Both commands read the allow-list
`.github/bot-authors.json` at the root of the git repository that holds
the working directory, or the file `--bots <file>` names. With
`--pr-json <file>`, `squash-body` reads the pull request JSON from a
file instead of `gh`, with no commit count check.

Both commands accept `--agent-email <address>` (default
`info@nobul.tech`), the identity of agents' own commits: it is the agent
identity in every rule here and in `check-commit`, where REQ-HRN-021 and
RFC-0008 REQ-BLD-054 name `info@nobul.tech`. No tracked file, code
default or configuration holds the `--author` address: the merging agent
passes it on the command line. Moving agents to a token of their own
changes only the `gh` sign-in, the one place D7141-084 keeps, and the
values passed as `--author` and `--author-login`.

`check-commit <rev>` (REQ-HRN-101) reads one commit with `git` and exits
1, naming the rule, when:

- its author is the agent identity and it has no `Agent-Attestation`
  (REQ-HRN-021);
- it has `Agent-Attestation` and its author is not the agent identity,
  unless `--author-login <login>` is given and GitHub resolves the
  commit's author to that login (D7141-104);
- it has no `Agent-Attestation`, its author is not an allow-listed bot,
  and no `Signed-off-by` names its author's address (REQ-HRN-022,
  RFC-0008 REQ-BLD-054).

`check-commit` checks a squash commit's author by GitHub login, not by
address. For a commit that carries `Agent-Attestation` and is not by the
agent identity, it asks GitHub with
`gh api repos/{owner}/{repo}/commits/<sha> --jq .author.login`, where
`<sha>` is the commit's full SHA, and the commit passes the second rule
only when the login equals `<login>`, compared without regard to case,
as GitHub compares logins. A `gh` failure or an empty or `null` login
exits 3; `gh` prints an empty login when GitHub links the author's
address to no account. Without `--author-login`, only the agent identity
passes, and `gh` is not asked; with it, nothing else changes.

A commit that carries `Agent-Attestation` and passes the second rule, by
the agent identity or by the `--author-login` account, may carry
`Signed-off-by` lines beside its attestations: those of the people whose
commits a squash folded in. That is the one exception to REQ-HRN-020,
and it applies only to this check of commits on `main`. So
`check-commit` has no rule of its own for REQ-HRN-020: a commit with both
trailers fails only when it fails the second rule.

`check-commit` prints nothing for a clean commit. With findings, it
prints each on stdout after the commit's short SHA (its first 12
characters), then a summary line. An empty `--author-login` value, like
any empty value, is a usage error (exit 2), and so is a `<rev>` that
starts with `-`, which never reaches `git`; an unknown revision, or a
run outside a git repository, exits 3.

Both commands exit 0 when clean, 1 on findings, 2 on a usage error and 3
on an internal error (a `gh` or `git` failure, unreadable input, or a
body file that cannot be written), as the corpus guard does; usage and
internal errors go to stderr. Options take `--name value` or
`--name=value`, and `--help` prints the usage and exits 0.

RFC-0008 sets the rest: the `trailers` job that runs `check-commit` on
each push to `main`, with the pushing account's login as
`--author-login` and a read-only `GH_TOKEN` in its `env:` ("CI
workflows"), and the `main` ruleset's one merge method ("Rulesets").
Which address GitHub accepts as `--author-email` is recorded in
Unresolved questions.

### DCO

| Author | Commits as | Trailers |
|--------|------------|----------|
| Agent | The agent identity `info@nobul.tech`, the repository's local identity (D7141-022) | The attestation; never `Signed-off-by` |
| Person, the maintainer included | Their own address | `Signed-off-by` with that address, certifying the DCO |
| Bot on the allow-list (RFC-0008 REQ-BLD-055) | Its own author identity | Neither |
| Squash commit of a pull request with any agent commit | The address the commander chose for the merging account (D7141-104) | Every attestation and sign-off of the pull request's commits |

The attestation records an agent commit's origin in place of the DCO
(REQ-HRN-020 to 022). D7141-104 amends D7141-065 for squash commits
only: agents' own commits stay `info@nobul.tech`, and a squash commit
may carry the `Signed-off-by` lines of the people whose commits it
squashed ("Squash merges", REQ-HRN-101). RFC-0008 Design, "Commit
identities", sets the author addresses CI accepts (REQ-BLD-054).

### viewsesh as a reader

A later product RFC adds ingest of a git repository's trailers: viewsesh
links each commit to an ingested session through `Agent-Session` (and
AgentsView's `<agent>:<session-id>` form), and shows the attestation beside
the session.

## Alternatives

- Git notes: rejected; not pushed by default and lost on rebase.
- The PR body only: rejected; not part of git history.
- One JSON trailer: rejected; unreadable in `git log` and fragile to wrap.
- One trailer per field (`Agent-Model`, `Agent-Effort`, ...): rejected; many
  lines per commit, and every new field is a new trailer name.
- Signed in-toto attestations: deferred; the trailers are claims, not proof.
  Signed commits (SSH signing) can add integrity later without changing the
  format.

## Security and privacy

The attestation is a claim by the harness and the agent, not proof; `self`
shows which parts rest only on the agent's word. It never holds host names,
user names, paths or emails (REQ-HRN-024), because the repository is public.
Agents commit as the agent identity, so their commits publish no personal
address (D7141-022); a person's own commit publishes the address that
person signs off with, and no tracked file names it (D7141-065,
D7141-077). A squash commit of a pull request with any agent commit
publishes the address the commander chose for the merging account,
[his own address] for now, which D7141-065 allows on his commits; no
tracked file, code default or configuration holds it, and the merging
agent passes it only on the command line (D7141-104). `check-commit`
checks that commit's author by GitHub login, so CI needs no address.

## Test plan

| Layer | Proves |
|-------|--------|
| Unit: each harness adapter fed recorded hook input and environment; a commit in a worktree created after the session started, and two sessions in one checkout, each get their own session's values | REQ-HRN-018, 019 |
| Property-based: generated value sets never yield an invented key, and never a path, host or email | REQ-HRN-019, 024 |
| Unit and CI over generated pull-request ranges: each trailer combination; an agent-identity commit with and without the attestation; a person's commit signed off under their own address; an allow-listed bot's commit with neither trailer; a range that excludes an older failing commit | REQ-HRN-020 to 022 |
| Unit: `squash-body` over recorded `gh pr view` output: the three stdout lines, `head` included; the subject and the commit list; a headline cut with `…` and a body starting with `…` rebuilt into the full subject, used by the commit list and by the trailer reading; trailers read from the last paragraph only, never from the subject line; a last paragraph holding a `Key:value` line with no space after the colon is no trailer block; several attestations from several harnesses, duplicates dropped, first-seen order kept; a line that differs only by trailing whitespace or a carriage return dropped as a duplicate; a key in another case carried as written; `Co-Authored-By` and `Signed-off-by` kept, other trailers and trailers outside the last paragraph not carried; with no such trailer, the first paragraph alone; two runs give identical output; property over generated pull requests: the commit list and every distinct carried trailer, no trailer line that is not in the commits | REQ-HRN-023 |
| Unit and command line over recorded `gh pr view` output: `squash-body`'s author, taken from the first `authors` entry and never a co-author: the `--author` address for agents' commits and for an agent's and a person's commits; the person's address for one person's signed-off commits and the bot's for one allow-listed bot, `--author` ignored for both; a pull request with any agent commit and no `--author` exits 2 and writes no file, but commits at fault are reported first; exit 1, each commit at fault named by short SHA and no file written, for several people (every commit), a commit with neither trailer, both trailers, the agent identity without attestation, and a person's commit signed off under another address (only the commits at fault); addresses matched in another case, a `Signed-off-by` address taken from inside `<` and `>` and none from a sign-off without them, and the bot list read from the repository's `.github/bot-authors.json` by default; `--agent-email` sets the identity for the per-commit faults; the `gh` path, driven in-process with a fake `gh`: a commit count that differs from `gh api`'s exits 3, and so does `gh` failing; a pull request that lists no commits exits 1; usage errors exit 2: no `<pr>`, an extra or non-numeric `<pr>`, no `--body-file`, an option without its value, with an empty value or given twice, an unknown option or command, while `--name=value` is accepted; exit 3 for an unreadable or malformed pull request JSON, one of the wrong shape or for another number, an unreadable or malformed bot list, and a body file that cannot be written; `--help` exits 0; tests remove the temporary directories they create | REQ-HRN-100 |
| Unit and command line over generated git repositories, with a fake `gh`: each rule of `check-commit` passes and fails; trailers read from the last paragraph only; a commit with `Agent-Attestation` by another address passes with `--author-login` when GitHub resolves its author to that login, and fails without `--author-login` or with another login; a `gh` failure or an empty login exits 3; an agent squash commit with `Signed-off-by` passes, by the agent identity or by the `--author-login` account; addresses matched in another case and a `Signed-off-by` address taken from inside `<` and `>`; `--agent-email` overrides the default; the named revision is checked, not `HEAD`; usage errors (no `<rev>`, an unknown option, an option without its value or with an empty one, `--author-login` included, a `<rev>` that starts with `-`, which never reaches `git`) exit 2, and an unknown revision or a run outside a git repository 3; workflow check: the `trailers` job runs `check-commit` on a push to `main` with `--author-login "$ACTOR"` and `GH_TOKEN` from its `env:`, and `ci-ok` needs it | REQ-HRN-101 |

## Unresolved questions

- Which values does each harness expose to hooks (model, effort, mode,
  session ID)? Suggested answer: verify per harness while writing the
  adapters, starting from research notes
  [7141-13](../docs/research/7141-13-claude-mech-mechanisms.md) and
  [7141-14](../docs/research/7141-14-cursor-mech-mechanisms.md).
- Where does the standard live for repositories other than viewsesh?
  Suggested answer: this RFC is the specification, public under MIT;
  aitools deploys the hook to all of the maintainer's repositories and
  machines, tracked as an aitools issue once this RFC is accepted.
- How does the `commit-msg` hook tell an agent's commit from a person's?
  Suggested answer: each harness adapter detects its harness from
  environment markers that the adapter lists; with no marker, the hook adds
  nothing, so a person's commit stays a person's. If such a commit's
  author is the agent identity, the hook stops it and says to commit under
  one's own address, since CI would fail it (REQ-HRN-021). Both behaviours
  become requirements in RFC-0007's reserved block, from REQ-HRN-102 on.
- Which address does GitHub accept as `gh pr merge --author-email`?
  Tested on 2026-12-09: GitHub refused the merging account's noreply
  address ("GraphQL: Invalid email address (mergePullRequest)"), and the
  pull request was not merged. The commander then chose his own address
  for now (D7141-104, RFI 7141-89). If GitHub refuses that address too,
  or the commit lands under another author, the merging agent stops and
  reports, and merges no other way.
