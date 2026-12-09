# RFC-0007: Agent provenance attestation

- Status: Accepted (2026-12-09, D7141-078)
- Created: 2026-12-08
- Authors: session commander 7141 (Claude Code), for the maintainer
- Supersedes:
- Superseded by:

Versions:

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
carry neither. viewsesh reads the same trailers to link commits to the
sessions that produced them.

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

Prior art: the Linux kernel requires `Assisted-by: AGENT_NAME:MODEL_VERSION
[TOOL1] [TOOL2]` and forbids agents from adding `Signed-off-by`
([coding-assistants](https://docs.kernel.org/7.1/process/coding-assistants.html));
AgentsView fills a session trailer from the harness environment ([practice
sweep, finding 4](../docs/research/7141-9-sweep-practice-findings.md)).

## Requirements

In these requirements, CI is the `trailers` job of
[RFC-0008](0008-repository-build-release.md), which checks exactly the
commits a pull request adds (REQ-BLD-086). RFC-0008 REQ-BLD-054 rules which
author addresses pass, and REQ-BLD-055 identifies bot pull requests and
their commits.

| ID | Requirement (EARS) |
|----|--------------------|
| REQ-HRN-018 | When an agent creates a commit, the `commit-msg` hook shall add `Assisted-by`, `Agent-Session` and `Agent-Attestation` trailers in the format below. [example] |
| REQ-HRN-019 | The hook shall take each value from the harness (hook input, environment or settings) where the harness exposes it; if only the agent's declaration supplies a value, then the hook shall list that key under `self`; if neither supplies it, then the hook shall omit the key. It shall never invent a value. [property] |
| REQ-HRN-020 | If a commit carries `Agent-Attestation` and `Signed-off-by`, then CI shall fail: agents never certify the DCO. [example] |
| REQ-HRN-021 | If a commit by the agent identity `info@nobul.tech` lacks `Agent-Attestation`, then CI shall fail. [example] |
| REQ-HRN-022 | If a commit has neither `Agent-Attestation` nor `Signed-off-by` and its author is not on the bot allow-list (RFC-0008 REQ-BLD-055), then CI shall fail: people certify the DCO under their own address. [example] |
| REQ-HRN-023 | When an agent squash-merges a pull request, the merge commit message shall carry every distinct attestation of the PR's commits. [property] |
| REQ-HRN-024 | The attestation shall contain no host name, user name, path or email address. [property] |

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

GitHub's server-side squash runs no hooks. The merging agent builds the
message with `npm run attest -- squash-body <pr>` and passes it to
`gh pr merge --squash --body-file`, with the squash commit's author set
from the pull request's commits:

- every commit by one person: that person, and the message carries that
  person's `Signed-off-by` and no attestation, so a person's own pull
  request lands under that person;
- any agent commit: the agent identity, and the message carries every
  distinct attestation (REQ-HRN-023), with each person's `Signed-off-by`
  kept.

Whether GitHub accepts an author address that is not the merging
account's for a squash merge is not yet tested (Unresolved questions).

### DCO

| Author | Commits as | Trailers |
|--------|------------|----------|
| Agent | The agent identity `info@nobul.tech`, the repository's local identity (D7141-022) | The attestation; never `Signed-off-by` |
| Person, the maintainer included | Their own address | `Signed-off-by` with that address, certifying the DCO |
| Bot on the allow-list (RFC-0008 REQ-BLD-055) | Its own author identity | Neither |

The attestation records an agent commit's origin in place of the DCO
(REQ-HRN-020 to 022). RFC-0008 Design, "Commit identities", sets the
author addresses CI accepts (REQ-BLD-054).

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
D7141-077).

## Test plan

| Layer | Proves |
|-------|--------|
| Unit: each harness adapter fed recorded hook input and environment; a commit in a worktree created after the session started, and two sessions in one checkout, each get their own session's values | REQ-HRN-018, 019 |
| Property-based: generated value sets never yield an invented key, and never a path, host or email | REQ-HRN-019, 024 |
| Unit and CI over generated pull-request ranges: each trailer combination; an agent-identity commit with and without the attestation; a person's commit signed off under their own address; an allow-listed bot's commit with neither trailer; a range that excludes an older failing commit | REQ-HRN-020 to 022 |
| Unit: squash-body builder over a PR with several attestations, a PR of one person's signed-off commits and a mixed PR, each with the author and trailers "Squash merges" gives | REQ-HRN-023 |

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
  become requirements once `rfcs/README.md` reserves RFC-0007 an ID block
  beyond REQ-HRN-024 (proposed: REQ-HRN-100 to 149).
- What does the squash commit of a pull request that mixes agents' and
  people's commits carry? Suggested answer: as "Squash merges" says: the
  agent identity as author, every distinct attestation (REQ-HRN-023) and
  every `Signed-off-by` of the pull request's commits. CI never checks the
  squash commit (RFC-0008
  REQ-BLD-086), so REQ-HRN-020 applies to the commits the pull request
  adds, not to it.
- Does GitHub accept, for a squash merge, an author address other than
  the merging account's (`gh pr merge --author-email`)? Suggested answer:
  test it on the first pull request after the push; if it does not, use
  merge commits for a person's own pull requests, so each commit keeps its
  author.
