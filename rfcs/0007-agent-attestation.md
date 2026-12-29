---
rfc: "0007"
status: Accepted
accepted_date: "2026-12-09"
accepted_by: D7141-078
created: "2026-12-08"
version: "1.10"
target:
  - v0.0
description: "Git provenance trailers Assisted-by, Agent-Session and Agent-Attestation preserved across squash merges and verified on main."
authors:
  - "session commander 7141 (Claude Code), for the maintainer"
  - "v1.4 by mission 40ff-11-rfc7-8-merge"
  - "v1.5 by mission 717a-26-unified-rfc-amendments-and-decisions"
  - "v1.6 by mission 65ce-12-1-rfc-0016"
  - "v1.7 by mission 560b-4-engineering-delivery"
  - "v1.8 by mission M8326-020-lean-rfc-core-and-remaining"
  - "v1.9 by missions M942c-001-rfc-and-governance and M942c-003-rfc-revision"
  - "v1.10 by mission M8efc-001-governance-and-opencode-bootstrap"
requires:
  - "0000"
  - "0005"
supersedes: []
superseded_by: []
---

# RFC-0007: Agent provenance attestation

Versions:

- v1.10 (2026-12-26, mission M8efc-001-governance-and-opencode-bootstrap)
  bootstraps OpenCode v0.0 attestation (`D8efc-004`, `#431`): supersedes
  `REQ-HRN-107` with `REQ-HRN-108` (expanding the closed canonical harness
  allow-list from eight to nine lowercase names by adding `opencode`,
  hardening pre-trim raw safe-char, `REQ-HRN-024` privacy, model-token,
  length-bound and subagent-distinctness validation) and supersedes
  `REQ-HRN-106` with `REQ-HRN-109` (adding `opencode.ts` `OPENCODE_SESSION_ID`
  detection, subagent mapping, cross-OS POSIX/PowerShell recovery, bounded
  descriptor-based `<id>.json` and `<file>` reads, deterministic pipeline
  ordering and `lefthook.yml` verification), updates `TC-0007-03` and archives
  `v1.7` in `-history.md`. All earlier Accepted requirement rows stay
  unchanged.
- v1.9 (2026-12-22, missions M942c-001-rfc-and-governance and
  M942c-003-rfc-revision) accelerates #161 to v0.0 (`D8326-018`,
  `RFI 8326-23`), adding `REQ-HRN-106` (`commit-msg` hook wired in
  `lefthook.yml` and `npm run attest -- agy-trailers`) and `REQ-HRN-107`
  (canonical 8-harness allow-list and per-paragraph subagent
  `agent != Agent-Session` distinctness), archives `v1.6` in `-history.md`,
  updates `TC-0007-03` for v0.0 and closes the `commit-msg` detection
  question. All 13 existing Accepted requirement rows stay unchanged.
- v1.8 (2026-12-22, mission M8326-020-lean-rfc-core-and-remaining) extracts
  attestation verification matrices (`TC-0007-01`, `TC-0007-02`, `TC-0007-03`)
  and the closed `--author-email` note (`REF-0007-01`) to companion
  supplements, archives `v1.0` to `v1.5` in `-history.md` and adds
  `## Supplements` (`D8326-004`, `D8326-010`, `D8326-014`). All 13 requirement
  rows stay unchanged.
- Older versions (v1.0 to v1.7): see
  [version history](../docs/engineering/rfcs/0007-agent-attestation-history.md#versions).

## Summary

Record agent work with three Git trailers, `Assisted-by`,
`Agent-Session` and `Agent-Attestation`. Keep the source attestations
through squash and check the resulting commit on `main`.

The [trailer format](#trailers) distinguishes observed values from
agent declarations. The `commit-msg` hook is specified under `#161` and
`#431` (`REQ-HRN-109`). People sign off under their own address. Allow-listed
bots are exempt.
The [PR metadata](#pull-request-provenance-metadata) identifies
prerequisites and the filing agent. For the three merge paths, see
[Squash merges](#squash-merges).

## Motivation

Under [D7141-031](../docs/decisions.md), agents commit with
`info@nobul.tech` (D7141-022). Record harness, model, known settings
and execution environment consistently across platforms (S1).
Before this RFC, agent commits carried only `Agent-Session`
(kept by D7141-033) and `Co-Authored-By`. Neither named the model,
harness version or where the agent ran.

[D7141-065](../docs/decisions.md), from the commander's turn 45 answer:
agents commit as the agent identity with the attestation, the maintainer
commits under his own address with `Signed-off-by`, and this RFC's checks
pass such commits. v1.1's checks failed some of them (gap G09 of audit
7141-34): REQ-HRN-021 rejected every commit by the agent identity without
an attestation, a person's signed-off commit under the repository's local
identity included; REQ-HRN-022 rejected Dependabot and GitHub web merge
commits, which carry neither trailer; and no rule said which commits CI
checks. D7141-077 limits a person's own address to that person's own commits:
agent commits and every tracked file keep to `info@nobul.tech` (amended for
`jose@nobul.tech` by D40ff-004, below).

[D7141-103](../docs/decisions.md), from the commander's answer to RFI
7141-82, asked as 7141-57 ("lets use squash, thats decided"): pull
requests merge by squash only. GitHub's squash runs no hooks and takes
the merging account's default email, so v1.3 specifies the tool that
builds the squash commit's message and author, and a check of each
commit that reaches `main`, which no pull-request check sees.

[D7141-104](../docs/decisions.md), from the commander's answers to RFI
7141-83, asked as 7141-58, and RFI 7141-89, clarified and amended by
[D40ff-004](../docs/decisions.md): the squash commit of a pull request with
any agent commit is authored by the account that merges under
`jose@nobul.tech` (which may be logged, while agents' own commits keep
`info@nobul.tech` and every other personal address stays out of tracked files
per D7141-077); its message's attestations record the agents. Under the
curated GitHub App merge workflow (D40ff-009, D7141-122), GitHub defaults the
squash commit's author to the pull request author.

Session 40ff added five further decisions:

- Antigravity (App 2.0 and `agy` CLI) is a supported harness (D40ff-001;
  research [40ff-1](../docs/research/40ff-1-agy-mech-mechanisms.md)).
- GitHub web and app merges pass post-merge attestation without requiring CLI
  `attest squash-body` (D40ff-002), implemented as Option B multi-paragraph
  trailer parsing plus the curated `.github/workflows/merge.yml` workflow
  while failing loudly on blank or title-only squash bodies such as pull
  request #52 `7a412a4` (D40ff-009).
- Pull request metadata records pull request dependencies and the filing
  agent's full session ID (D40ff-003).
- Every failure condition specifies the action to take when it triggers
  (D40ff-008).

Session 717a amended v1.4 for three follow-ups: `.github/workflows/merge.yml`
uses `/merge` comments only and mints a `viewsesh-bot` token scoped strictly
to `contents: write` and `pull-requests: write` (D717a-012, D717a-015), and
`attest squash-body` accepts allow-listed bot pull requests carrying one
person's `Signed-off-by` fix commits instead of exiting 1 (D717a-013;
research [717a-5](../docs/research/717a-5-age-gated-dep-updates.md)).

Session 8326 (`D8326-018`, `RFI 8326-23`, `#161`) accelerated the live
`commit-msg` hook and `agy-trailers` helper from v0.1 to v0.0 after hand-copied
trailers drifted across harnesses, introducing non-canonical harness names and
subagent `agent=` IDs that duplicated `Agent-Session`. Deterministic hook
insertion (`REQ-HRN-106`, superseded by `REQ-HRN-109`) and canonical validation
(`REQ-HRN-107`, superseded by `REQ-HRN-108`) eliminate manual trailer copying
before commits enter review.

Session 8efc (`D8efc-004`, `#431`) added OpenCode (V2) as the fifth first-class
supported development harness in v0.0 using the single canonical harness name
`opencode` (reflecting OpenCode V2's shared `opencode-cli serve --service`
daemon and shared `~/.local/share/opencode/opencode.db` transcript store),
while keeping product transcript ingest on v0.2 (`RFC-0003`, `#364`). Because
`main`'s closed eight-harness allow-list (`REQ-HRN-107`) and `merge.yml`'s
`attest squash-body` rejected `opencode` commits, v1.10 supersedes `REQ-HRN-107`
with `REQ-HRN-108` (nine canonical harness names adding `opencode`) and
`REQ-HRN-106` with `REQ-HRN-109` (adding observed `OPENCODE_SESSION_ID`
detection and OpenCode recovery guidance in `commit-msg.ts`) ahead of full
`RFC-0039` drafting (S4).

Prior art: the Linux kernel requires `Assisted-by: AGENT_NAME:MODEL_VERSION
[TOOL1] [TOOL2]` and forbids agents from adding `Signed-off-by`
([coding-assistants](https://docs.kernel.org/7.1/process/coding-assistants.html));
AgentsView fills a session trailer from the harness environment ([practice
sweep, finding 4](../docs/research/7141-9-sweep-practice-findings.md)).

## Requirements

In these requirements, CI is the `trailers` job of
[RFC-0008](0008-repository-build-release.md). On a push to `main` it checks
the pushed commit (REQ-HRN-102, REQ-BLD-112). The required check of
exactly the commits a PR adds (REQ-BLD-112, superseding REQ-BLD-086)
is still open under [#282](https://github.com/nobul-tech/viewsesh/issues/282).
REQ-BLD-111 supersedes REQ-BLD-054 and specifies accepted author addresses.
REQ-BLD-055 identifies bot pull requests and their commits.

| ID | Requirement (EARS) |
| --- | --- |
| REQ-HRN-018 | When an agent creates a commit, the `commit-msg` hook shall add `Assisted-by`, `Agent-Session` and `Agent-Attestation` trailers in the format below. [example] |
| REQ-HRN-019 | The hook shall take each value from the harness (hook input, environment or settings) where the harness exposes it; if only the agent's declaration supplies a value, then the hook shall list that key under `self`; if neither supplies it, then the hook shall omit the key. It shall never invent a value. [property] |
| REQ-HRN-020 | If a commit carries `Agent-Attestation` and `Signed-off-by`, then CI shall fail: agents never certify the DCO. [example] |
| REQ-HRN-021 | If a commit by the agent identity `info@nobul.tech` lacks `Agent-Attestation`, then CI shall fail. [example] |
| REQ-HRN-022 | If a commit has neither `Agent-Attestation` nor `Signed-off-by` and its author is not on the bot allow-list (RFC-0008 REQ-BLD-055), then CI shall fail: people certify the DCO under their own address. [example] |
| REQ-HRN-023 | When an agent squash-merges a pull request, the merge commit message shall carry every distinct attestation of the PR's commits. [property] |
| REQ-HRN-024 | The attestation shall contain no host name, user name, path or email address. [property] |
| REQ-HRN-100 | Superseded by REQ-HRN-105 (v1.5). When `attest squash-body` builds a squash commit's message, it shall set the author as "Squash merges" says; if a commit is at fault or no author rule there applies, then it shall exit 1, name each commit at fault and write no message; if a pull request with any agent commit is given no `--author`, then it shall exit 2. [example] |
| REQ-HRN-105 | When `attest squash-body` builds a squash commit's message, it shall set the author by the rules of "Squash merges" (including a pull request whose commits are by allow-listed bot(s) plus one person's `Signed-off-by` commits, selecting that person's signed-off address while preserving every distinct carried trailer); if any commit is at fault or no author rule applies, then it shall exit 1, name each offending commit by short SHA and rule, write no body file and instruct the caller to fix or amend the offending commits per "Failure recovery"; if a pull request with any agent commit omits `--author`, then it shall exit 2 and instruct the caller to pass `--author jose@nobul.tech` (D7141-104, D40ff-004, D40ff-008, D717a-013). [example] |
| REQ-HRN-101 | Superseded by REQ-HRN-102 (v1.4). When a commit reaches `main`, CI shall check it with `attest check-commit` and fail if its author and trailers break REQ-HRN-020 to 022 or RFC-0008 REQ-BLD-054, except that a commit carrying `Agent-Attestation` may be authored by the agent identity, or by an address GitHub resolves to the account that pushed it to `main` (`--author-login`, D7141-104), and such a commit may carry `Signed-off-by` beside its attestations. [example] |
| REQ-HRN-102 | When a commit reaches `main`, CI shall check it with `attest check-commit`, reading trailers from every valid trailer-block paragraph after the subject paragraph (never from the subject line and never from a non-trailer paragraph), and shall fail loudly when its author and trailers break REQ-HRN-020 to 022 or RFC-0008 REQ-BLD-111 — including any blank or title-only body whose author is not an allow-listed bot (preserving REQ-HRN-022 and RFC-0008 REQ-BLD-055) — except that a commit carrying `Agent-Attestation` may carry `Signed-off-by` beside its attestations and may be authored by the agent identity, by an address GitHub resolves to the `--author-login` account (D7141-104, D40ff-004), or, when `--author-login` matches a `"merge_app": true` entry in `.github/bot-authors.json`, by an address GitHub resolves to the author of the merged pull request (`merged_at` non-null) whose `merge_commit_sha` equals the commit (D40ff-009, D7141-122); on failure, `attest check-commit` shall print the recovery action of Design, "Failure recovery" (D40ff-002, D40ff-008). [example] |
| REQ-HRN-103 | When the Antigravity harness adapter (`tools/agent-hooks/src/attest/agy.ts`) runs with `ANTIGRAVITY_AGENT=1`, it shall read harness and version from `ANTIGRAVITY_LS_VERSION` (`cli-<ver>` as `agy/<ver>`, `hub-<ver>` as `antigravity-app/<ver>`), session and subagent provenance from non-empty `ANTIGRAVITY_CONVERSATION_ID` and `ANTIGRAVITY_SOURCE_METADATA` (`role=subagent`, `agent` set to `ANTIGRAVITY_CONVERSATION_ID` and `Agent-Session` set to `rootConversationId` when both are non-empty strings and differ; otherwise `role=session` and `Agent-Session` set to `ANTIGRAVITY_CONVERSATION_ID`), `env` (`ci` when `CI` is set, else `local`, overridable via `VIEWSESH_AGENT_ENV` under `self`), and `model` (retaining the full harness-reported slug, and also setting `effort` when the slug ends with `-low`, `-medium`, `-high`, `-xhigh` or `-max`) from `<git-common-dir>/agent-attestation/<conversationId>.json` written at `SessionStart`, excluding `ANTIGRAVITY_APP_DATA_DIR` and internal paths or IDs (REQ-HRN-024); if `ANTIGRAVITY_LS_VERSION` or `ANTIGRAVITY_CONVERSATION_ID` is missing or unrecognized or the session file is missing, unreadable or records `"auto"`, then it shall omit only the unavailable keys (accepting `VIEWSESH_AGENT_*` declarations under `self`, REQ-HRN-019), and if a required key (`harness`, `model`) or `Agent-Session` remains absent, then `commit-msg` shall fail naming the missing fields and instructing the agent to set the corresponding `VIEWSESH_AGENT_*` variables or start a fresh session so `SessionStart` writes `<conversationId>.json` (D40ff-001, D40ff-008). [example] |
| REQ-HRN-104 | When an agent opens a pull request, the pull request body shall contain a `Depends on:` line and an `Agent-Session:` line matching the grammar of Design, "Pull request provenance metadata" (naming each prerequisite `#<number>` or `none`, and a full non-truncated session ID); if a pull request with any agent commit omits either line or fails that grammar, excluding allow-listed bot pull requests (RFC-0008 REQ-BLD-055), then RFC-0008's `pr-provenance` check (`npm run ci:pr-provenance`) shall fail and instruct the filing agent to edit the pull request body to add or fix the `Depends on:` and full `Agent-Session:` lines (D40ff-003, D40ff-008). [example] |
| REQ-HRN-106 | Superseded by REQ-HRN-109 (v1.10). When `git commit` runs under `lefthook.yml`'s `commit-msg` job (`tools/agent-hooks/src/attest/commit-msg.ts`, invoked via `npm run attest -- commit-msg "{1}"`), it shall detect active agent harness environments (`ANTIGRAVITY_AGENT=1` via `formatAgyTrailers`, non-empty `CODEX_THREAD_ID` via `formatCodexTrailers`, `CLAUDECODE`, `CURSOR_AGENT`, `CURSOR_CLI`, or any non-empty `VIEWSESH_AGENT_*` fallback under `self`), leave empty or comment-only messages and commits whose last non-comment paragraph already carries a valid `Agent-Attestation` (passing `REQ-HRN-018`, `020`, `024` and `107`) unchanged and exit 0, reject `\r`, `\n`, `;`, ASCII control chars (`\x00`–`\x1f`, `\x7f`) and Unicode bidi/invisible chars across every trailer value in all three branches, `--amend` and the no-harness-marker branch, append `Assisted-by`, `Agent-Session` and `Agent-Attestation` atomically before any Git scissors line or trailing `#` comment block when absent and exit 0, and if a required field (`harness`, `model` or `Agent-Session`) remains absent, exit 1 without modifying the file while naming each missing field and emitting harness-accurate recovery (for Antigravity, setting `VIEWSESH_AGENT_*` or starting a fresh session so `SessionStart` writes `<git-common-dir>/agent-attestation/<conversationId>.json`; for Codex, setting `VIEWSESH_AGENT_HARNESS`/`MODEL` or running `codex-trailers`; for Claude Code or Cursor CLI, setting `VIEWSESH_AGENT_{HARNESS,MODEL,SESSION}` or pre-formatting trailers until `#177` lands); with no active agent harness marker, it shall leave non-agent-identity commits untouched (exit 0), and if the commit author is `info@nobul.tech` (or `--agent-email`) without `Agent-Attestation`, exit 1 naming `REQ-HRN-021` and instructing the author to commit under their own address with `Signed-off-by` or supply valid agent provenance; diagnostics shall omit resolved absolute paths (printing literal `<git-common-dir>/agent-attestation/<id>.json`), redact values failing `REQ-HRN-024`, and escape or strip control and bidi chars (`P11`); alongside `codex-trailers`, `npm run attest -- agy-trailers` shall format Antigravity trailers via `formatAgyTrailers` on stdout (exit 0) or print the missing-field recovery error to stderr (exit 2) (`#161`, `D8326-018`, `RFI 8326-23`, `D40ff-008`). Target v0.0. [example] [environment] |
| REQ-HRN-107 | Superseded by REQ-HRN-108 (v1.10). When `tools/agent-hooks/src/attest/trailers.ts`, `check-commit.ts`, `squash.ts` or `commit-msg.ts` validates a commit's trailers, it shall reject `\r`, `\n`, `;`, ASCII control chars (`\x00`–`\x1f`, `\x7f`) and Unicode bidi/invisible chars in every trailer value, require the `Agent-Attestation` `harness=` base name (before optional `/<version>`, rejecting empty trailing `<name>/`) and the `Assisted-by` bare `<name>:<model>` prefix (no `/<version>`) to match one of the eight lowercase canonical harness names (`claude-code`, `cursor-cli`, `cursor-ide`, `codex`, `gemini-cli`, `agy`, `antigravity-app`, `copilot`) verbatim, and require every `Agent-Attestation` carrying `role=subagent` and `agent=<id>` to have an `<id>` distinct (case-insensitive) from every `Agent-Session` trailer value in the same commit (`commit-msg` and `squash-body` last paragraph) or in the same single-`Agent-Session` trailer-block paragraph (`check-commit`, preserving paragraph boundaries in `trailers.ts`); if validation fails, `check-commit`, `squash-body` and `commit-msg` shall exit 1 naming the offending commit short SHA (where applicable), `REQ-HRN-107`, the sanitized invalid or colliding value (omitting absolute paths, redacting `REQ-HRN-024` violations and escaping/stripping control and bidi chars per `P11`), the eight allowed canonical names (on harness failure), and the recovery instruction to set `Agent-Session` to the root session ID and `agent` to the distinct subagent ID or regenerate trailers via `commit-msg` / `npm run attest -- agy-trailers` / `codex-trailers` and re-run (`#161`, `D8326-018`, `RFI 8326-23`, `D40ff-008`). Target v0.0. [example] |
| REQ-HRN-108 | When `tools/agent-hooks/src/attest/trailers.ts`, `check-commit.ts`, `squash.ts` or `commit-msg.ts` validates a commit's attestation trailers (`Assisted-by`, `Agent-Session`, `Agent-Attestation`, excluding non-attestation trailers from `;` and `REQ-HRN-024` checks), it shall run pre-trim raw validation (after CRLF normalization only) rejecting `\r`, `\n`, C0 controls (`\x00`–`\x1f`, `\x7f`), C1 controls (`U+0080`–`U+009F`), Unicode directional/invisible chars (`U+061C`, `U+200B`–`U+200F`, `U+2028`–`U+2029`, `U+202A`–`U+202E`, `U+2060`–`U+2069`, `U+FEFF`), `;` in single-value trailers or inside `Agent-Attestation` `key=value` segments, `REQ-HRN-024` privacy violations (paths, emails, `..` per Design, "Canonical harness allow-list and subagent distinctness"), field lengths over `128` chars (`257` for `Assisted-by`), non-canonical or malformed `model` tokens (`^[A-Za-z0-9][A-Za-z0-9._:+-]{0,127}$`, forbidding `/` and `"auto"`), `agent=` present when `role !== subagent`, non-canonical `harness=` base names (before optional `/<version>`, rejecting empty trailing `<name>/`) or `Assisted-by` bare `<name>:<model>` prefixes outside the nine lowercase canonical names (`claude-code`, `cursor-cli`, `cursor-ide`, `codex`, `gemini-cli`, `agy`, `antigravity-app`, `copilot`, `opencode`), and per-paragraph `role=subagent` `agent=<id>` collisions (case-insensitive after ASCII-space trimming) against `Agent-Session` in the same commit (`commit-msg`, `squash-body`) or single-`Agent-Session` trailer paragraph (`check-commit`); on failure, `check-commit`, `squash-body` and `commit-msg` shall exit 1 naming the commit's 12-character short SHA (where applicable), `REQ-HRN-108`, the sanitized or `REQ-HRN-024`-redacted defect (`P11`), all nine canonical names on harness failure, and the author repair and re-run action of Design, "Canonical harness allow-list and subagent distinctness" (`#161`, `#431`, `D8efc-004`, `D40ff-008`). Target v0.0. [example] |
| REQ-HRN-109 | When `git commit` runs under `lefthook.yml`'s `commit-msg` job (`name: attest`, `run: npm run attest -- commit-msg "{1}"`, enforced by `tools/repo-check/src/lefthook.ts` under `REQ-HRN-109`), it shall execute the seven-step ordered pipeline of Design, "Commit hook (`commit-msg`) and CLI trailer helpers": parse CLI flags (`--help` stdout exit 0; usage or leading-`-` `<file>` stderr exit 2), read `<file>` via the shared descriptor-guarded regular non-symlink helper bounded to `<= 16,777,216` bytes (`16 MiB`; failure exits 3 to stderr without mutating `<file>`), construct the two pre-scissors read-only views (view (a) `#`-stripped and view (b) unstripped pre-tail) using strict union for fail-closed trailer/DCO checks and strict intersection for exit-0 acceptance and blank-line omission, leave empty or comment-only messages and messages whose post-subject last paragraph in BOTH views carries valid attestation trailers (`REQ-HRN-018`, `020`, `024`, `108`) unchanged (exit 0), detect active harnesses without side effects in precedence order (`ANTIGRAVITY_AGENT=1`, `CODEX_THREAD_ID`, `OPENCODE_SESSION_ID`, `CLAUDECODE`/`CURSOR_AGENT`/`CURSOR_CLI`, or `VIEWSESH_AGENT_*` fallback), enforce `REQ-HRN-021` on unattested `info@nobul.tech` commits when no marker matches, and when an active harness matches run `Signed-off-by` (`REQ-HRN-020`, dual agent/human POSIX and self-cleaning PowerShell `LEFTHOOK_EXCLUDE=attest` recovery) and partial-trailer guards FIRST across the union of both views before active-branch raw pre-trim env validation (binding to `REQ-HRN-108`'s exact disallowed set), multi-marker `REQ-HRN-071` warnings, branch adapter formatting (`formatAgyTrailers`, `formatCodexTrailers`, `tools/agent-hooks/src/attest/opencode.ts` `formatOpenCodeTrailers`, or generic fallback, rejecting `VIEWSESH_AGENT_AGENT` when `role !== subagent`, invalid `OPENCODE_SESSION_ID`/`VIEWSESH_AGENT_SESSION`, non-`opencode` harness under `OPENCODE_SESSION_ID`, or absent required fields via deterministic rule IDs `REQ-HRN-103`/`108`/`109` with P11-sanitized no-raw-session-echo cross-OS recovery exiting 1 to stderr), `trailers.ts` validation, and exclusive atomic write (`flag: 'wx'`, up to `5` Windows rename retries `<= 500 ms`), plus `npm run attest -- agy-trailers` (stdout exit 0; stderr exit 2 validating via `trailers.ts` and sharing `formatAgyTrailers`'s `<= 65,536`-byte descriptor-guarded `<id>.json` reads) (`#161`, `#431`, `D8efc-004`, `D40ff-008`, `D65ce-015`). Target v0.0. [example] [environment] |

## Design

### Trailers

```text
Assisted-by: claude-code:claude-opus-5-5
Agent-Session: 64a39e81-cc5b-4a6b-a030-ea2c80787141
Agent-Attestation: v=1; harness=claude-code/2.1.339; model=claude-opus-5-5; effort=high; env=local; os=darwin-arm64; role=session; self=effort
Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
```

`Agent-Attestation` is `key=value` pairs separated by `;` and a space.
Parsers ignore unknown keys, so harnesses and projects can add keys without
a version bump.

| Key | Value | Required |
| --- | --- | --- |
| `v` | Schema version, `1` | yes |
| `harness` | `<name>[/<version>]` (bare `<name>` allowed for historical commits and v0.0 bootstrap): `claude-code`, `cursor-cli`, `cursor-ide`, `codex`, `gemini-cli`, `agy`, `antigravity-app`, `copilot`, `opencode` | yes |
| `model` | Bare model ID (`^[A-Za-z0-9][A-Za-z0-9._:+-]{0,127}$`, no `<provider>/` prefix, rejecting `"auto"`) | yes |
| `effort` | Reasoning effort or thinking level in the harness's own terms | when known |
| `mode` | Permission or run mode (`default`, `auto`, `plan`, `bypass`, `fast`) | when known |
| `env` | `local`, `cloud` or `ci` | yes |
| `os` | `<platform>-<arch>` as Node reports them: `darwin-arm64`, `win32-x64`, `linux-x64` | yes |
| `role` | `session` or `subagent` | yes |
| `agent` | Subagent or mission ID, strictly when `role=subagent` | when known |
| `self` | Comma-separated keys whose values only the agent declared (use `session` for a self-declared `Agent-Session` trailer; omit `session` when observed from `OPENCODE_SESSION_ID`, `CODEX_THREAD_ID`, or Antigravity session metadata) | when any |
| `x-<name>` | Extension keys | no |

`Assisted-by` repeats harness and model in the kernel's form for tools that
read only that trailer. `Co-Authored-By` stays where a harness adds it.

#### Canonical harness allow-list and subagent distinctness (`REQ-HRN-108`)

`tools/agent-hooks/src/attest/trailers.ts` exports the closed nine-name
canonical harness allow-list (`claude-code`, `cursor-cli`, `cursor-ide`,
`codex`, `gemini-cli`, `agy`, `antigravity-app`, `copilot`, `opencode`),
shared by `check-commit.ts`, `squash.ts`, `commit-msg.ts`, `agy.ts` and
`opencode.ts` (`codex.ts` emits `codex` trailers under Proposed `RFC-0023`
`REQ-HCD-007` and `commit-msg.ts` validates the formatted output through
`trailers.ts`), and preserves trailer-block paragraph boundaries so validators
can inspect individual paragraphs (`D8efc-004`, `#431`). Validation in
`validateAgentAttestation`, `validateAssistedBy`, `check-commit`, `squash-body`
and `commit-msg` applies uniformly to the three attestation trailers
(`Assisted-by`, `Agent-Session`, `Agent-Attestation`), leaving non-attestation
trailers (`Signed-off-by`, `Co-Authored-By`, `Refs:`, etc.) out of scope for
`;` and `REQ-HRN-024` rejection while keeping `REQ-HRN-020` presence and
sign-off email parsing intact. It enforces three deterministic rules:

- **Pre-trim raw safe chars, privacy and bounds:** after CRLF line-ending
  normalization only, inspect each attestation trailer's raw value substring
  immediately after `<Key>:` and its separating space before trimming, and
  trim only ASCII spaces (`U+0020`) after raw validation passes (preventing
  JS `.trim()` from hiding leading or trailing `U+FEFF`, `\t`, `\v`, `\f`,
  `\r`, `\n`, `U+2028` or `U+2029`). Reject `\r`, `\n`, ASCII C0 controls
  (`\x00`–`\x1f`, `\x7f`), C1 controls (`U+0080`–`U+009F`, including `U+009B`),
  and Unicode directional or invisible chars (`U+061C`, `U+200B`–`U+200F`,
  `U+2028`–`U+2029`, `U+202A`–`U+202E`, `U+2060`–`U+2069`, `U+FEFF`, matching
  `D65ce-015`) across each entire attestation trailer value. Reject `;` in
  `Assisted-by`, in `Agent-Session`, and inside any `Agent-Attestation`
  `key=value` segment (preserving `;` plus space as the pair separator). Reject
  `REQ-HRN-024` privacy violations across `Agent-Session`, `Assisted-by`, and
  every `Agent-Attestation` key value (`agent=` and `x-*` keys included):
  any email address (`@`), POSIX absolute/home path (`/Users/`, `/home/`,
  `/var/`, `/tmp/`, `/etc/`, `/opt/`, `/private/`, `/root/`, leading `/` or
  `~/`), Windows drive or UNC path (`[A-Za-z]:\`, `[A-Za-z]:/`, `\\`), or
  `..` path traversal. Bound every individual attestation field value
  (`Agent-Session`, `harness`, `model`, `effort`, `mode`, `env`, `os`, `role`,
  `agent`, `self`, `x-*`) to `<= 128` characters and full `Assisted-by` to
  `<= 257` characters. Require `model` to match
  `^[A-Za-z0-9][A-Za-z0-9._:+-]{0,127}$` (forbidding `/` so OpenCode
  `<provider>/<model>` never collides with path redaction), reject
  case-insensitive placeholder `"auto"` for `model` (leaving `mode=auto`
  valid), and reject `agent=` in `Agent-Attestation` whenever `role` is not
  `subagent`. Diagnostics omit resolved absolute paths (printing literal
  `<git-common-dir>/agent-attestation/<id>.json`), redact values failing
  `REQ-HRN-024` as `[redacted per REQ-HRN-024]`, and escape or strip disallowed
  control and bidi chars (`P11`). On any failure under this bullet,
  `check-commit`, `squash-body` and `commit-msg` exit 1 naming the offending
  commit's 12-character short SHA (where applicable), `REQ-HRN-108`, the
  sanitized or redacted defect, and the owner/repair/retest step for the
  committing author to strip disallowed chars or `REQ-HRN-024` values, shorten
  overflowing fields, pass a bare non-`"auto"` `model` without `/`, or remove
  `agent=` when `role=session`, regenerate trailers via `commit-msg`,
  `npm run attest -- agy-trailers`, or `npm run attest -- codex-trailers`,
  amend the commit and re-run (`D40ff-008`).
- **Canonical harness name:** the base name before optional `/<version>` in
  `Agent-Attestation` `harness=` (rejecting empty trailing `<name>/` such as
  `agy/` or `opencode/`) and the bare `<name>:<model>` prefix in `Assisted-by`
  (no `/<version>` permitted in `Assisted-by`) must match one of the nine
  lowercase canonical names verbatim. A non-canonical value (for example
  `antigravity/2.0`, `Antigravity/2.0`, `OpenCode/2.0`, `opencode/` or
  `opencode/2.0:model` in `Assisted-by`) exits 1 naming the offending commit's
  12-character short SHA (where applicable), the sanitized invalid harness,
  `REQ-HRN-108`, all nine allowed names, and the owner/repair/retest step for
  the committing author to regenerate trailers via `commit-msg`,
  `npm run attest -- agy-trailers`, or `npm run attest -- codex-trailers`,
  amend the commit and re-run (`D40ff-008`).
- **Per-paragraph subagent identity distinctness:** `commit-msg` and
  `squash-body` check each individual commit's last paragraph. In
  `check-commit`, `trailers.ts` preserves paragraph boundaries: within every
  valid trailer-block paragraph after paragraph 0 that holds a single distinct
  `Agent-Session` value (covering single commits and multi-paragraph GitHub
  web `COMMIT_MESSAGES` squashes), every `Agent-Attestation` carrying
  `role=subagent` and `agent=<id>` is compared case-insensitively (after
  ASCII-space trimming) against that paragraph's `Agent-Session` value.
  Flattened multi-`Agent-Session` paragraphs built by `squash-body` have
  already been validated per constituent commit by `squash-body` and skip the
  cross-session collision check in `check-commit`. When `<id>` collides,
  `check-commit`, `squash-body` and `commit-msg` exit 1 naming the commit's
  12-character short SHA (where applicable), `REQ-HRN-108`, the sanitized
  colliding ID, and instructing the committing author to set `Agent-Session`
  to the root session ID and `agent` to the distinct subagent or mission ID,
  amend the commit, and re-run (`#161`, `#431`, `D8efc-004`, `D40ff-008`).
  Until `#282` runs `ci:trailers` on PR commits, a GitHub web squash could
  land a `REQ-HRN-108` defect before `main`'s `check-commit` catches it;
  mitigate by merging via `/merge` or CLI `squash-body`, which validates every
  source commit before merge.

### Filling the values

1. The `session-context` hook ([RFC-0005](0005-agent-harness.md)) writes
   the harness-reported values for the session to
   `agent-attestation/<session ID>.json` in the common git directory
   (`git rev-parse --git-common-dir`). Every worktree of a checkout shares
   that directory, so a worktree an agent creates mid-session finds the
   file, and one file per session keeps two sessions in one checkout apart.
2. At commit time the `commit-msg` hook
   (`tools/agent-hooks/src/attest/commit-msg.ts`, wired in `lefthook.yml` as
   `npm run attest -- commit-msg "{1}"`, `REQ-HRN-109`) detects the active
   harness environment, reads that session's file and environment signals
   through the matching adapter, adds declared values from `VIEWSESH_AGENT_*`
   environment variables (marked `self`), and appends the three trailers
   before any Git scissors line or trailing `#` comment block.
3. One adapter per harness in `tools/agent-hooks/src/attest/` knows what that
   harness exposes; the adapter's tests record the fields verified for it.

#### Commit hook (`commit-msg`) and CLI trailer helpers (`REQ-HRN-109`)

`lefthook.yml` wires a `commit-msg` job with `name: attest` and
`run: npm run attest -- commit-msg "{1}"` (quoted for paths with spaces; also
callable directly via `node tools/agent-hooks/src/attest/commit-msg.ts <file>`).
`tools/repo-check/src/lefthook.ts` (`checkLefthook`) enforces BOTH
`name: attest` (so `LEFTHOOK_EXCLUDE=attest` deterministically targets only
this job under pinned `lefthook@2.2.1`) AND
`run: npm run attest -- commit-msg "{1}"` on `commit-msg` under `REQ-HRN-109`
(`#161`, `#431`); when `lefthook.yml` omits or alters either field,
`npm run check` fails naming `REQ-HRN-109` and directing the maintainer or
author to restore `commit-msg` (`name: attest`) in `lefthook.yml` and re-run
`npm run check` (`D40ff-008`). Tracked issues `#161`, `#200` and `#431` carry
the companion `RFC-0008` "Script contract" table update for `agy-trailers` and
`commit-msg`.

The hook invokes `git` with `shell: false`, validates or separates file paths
starting with `-` so they never reach flags, resolves relative
`--git-common-dir` paths against `cwd`, and preserves CRLF or LF line endings
when parsing and writing. One shared descriptor-based bounded-read helper
guards both `<git-common-dir>/agent-attestation/<id>.json` (`<= 65,536` bytes
inclusive; `>= 65,537` skipped) and `<file>` (`<= 16,777,216` bytes / `16 MiB`
inclusive; `>= 16,777,217` rejected): on POSIX use `openSync` with
`O_RDONLY | O_NOFOLLOW | O_NONBLOCK` (and `lstatSync` pre-check on Windows
where those flags are absent), verify `fstatSync(fd).isFile()` and
`size <= maxBytes`, and run a bounded `maxBytes + 1` `readSync` before closing
`fd`. Inside `formatAgyTrailers` (shared by `commit-msg` Branch 1 and
`agy-trailers`), when `<id>.json` is a symlink, non-regular, or `>= 65,537`
bytes, `formatAgyTrailers` skips reading it, prints a sanitized `REQ-HRN-071`
warning to `stderr` naming literal
`<git-common-dir>/agent-attestation/<id>.json`, the reason (`symlink`,
`non-regular`, or `exceeds 65536 bytes`), and the owner/repair/retest step
(author removes or replaces the invalid file or sets `VIEWSESH_AGENT_MODEL`
and retries), then continues under `REQ-HRN-019` (succeeding with `self=model`
when `VIEWSESH_AGENT_MODEL` is set or failing with `REQ-HRN-103` when `model`
remains absent).

`commit-msg` executes one strict seven-step pipeline (writing `--help` to
`stdout` exit 0, all warnings and errors to `stderr`, and zero `stdout` output
on normal hook runs):

1. **CLI parsing:** validate arguments (`--help` -> `stdout`, exit 0; missing
   or extra file argument, unknown flag, empty option value, or leading-`-`
   `<file>` -> `stderr`, exit 2 directing the caller to run
   `npm run attest -- commit-msg --help` and re-run with a valid commit message
   path, `D40ff-008`). Optional `--agent-email <address>` defaults to
   `info@nobul.tech`.
2. **Bounded descriptor-based `<file>` read:** read `<file>` via the shared
   descriptor-guarded helper bounded to `<= 16,777,216` bytes (`16 MiB`,
   generous for `git commit -v` staged diffs); on I/O, `git`, non-regular,
   symlink, or size-overflow errors, leave `<file>` untouched and exit 3 to
   `stderr` naming the reason and directing the author to commit without `-v`
   or repair `<file>`/Git state and retry (`D40ff-008`).
3. **Empty or comment-only short-circuit:** stop before any Git scissors line
   (`# -+ >8 -+`). Construct two read-only views of the pre-scissors content
   (leaving in-body `#` lines unmodified on write): view (a), a `#`-stripped
   view removing all `#`-prefixed lines (matching Git's interactive
   `cleanup=strip` effective message); and view (b), an unstripped pre-tail
   view removing only trailing `#` comment lines (matching non-interactive
   `git commit -m`/`-F` `cleanup=whitespace`). Enforce strict
   union/intersection semantics across both views: all fail-closed rejection
   checks (Steps 4, 7a, 7b) inspect the **union** of post-subject last
   paragraphs across view (a) and view (b), while Step 4 exit-0 acceptance and
   Step 7g blank-line omission require the **intersection** of both views
   (`>= 2` paragraphs with a valid post-subject last trailer paragraph in BOTH
   views and zero `#`-prefixed lines in view (b)'s last paragraph). If view (a)
   is empty (meaning the pre-scissors message has only `#`-prefixed or blank
   lines and zero non-comment content), leave `<file>` untouched and exit 0 so
   Git's empty-message abort proceeds.
4. **Pre-existing `Agent-Attestation` validation (`--amend` and pre-formatted
   commits):** inspect the post-subject last paragraph of BOTH view (a) and
   view (b). If **either** view carries `Agent-Attestation` (union entry,
   preventing `#`-only subject paragraphs from bypassing Step 4), validate all
   extracted trailers from whichever view(s) carry `Agent-Attestation`
   uniformly without failing on ambient env vars using one deterministic
   defect-to-rule-ID mapping:
   - `Signed-off-by` co-present in either view -> `REQ-HRN-020`;
   - disallowed pre-trim raw control/bidi/invisible chars, `;` in single-value
     trailers or `key=value` segments, `REQ-HRN-024` privacy violations
     (redacted as `[redacted per REQ-HRN-024]`, citing `REQ-HRN-024` alongside
     `REQ-HRN-108`), `> 128`/`> 257` length overflow, non-canonical `harness`,
     malformed/`"auto"`/`/` `model`, `agent=` when `role !== subagent`, or
     `role=subagent` `agent == Agent-Session` collision -> `REQ-HRN-108`;
   - missing or invalid structural `Agent-Attestation` keys (`v != 1`, missing
     `harness`/`model`/`env`/`os`/`role`, duplicate key, invalid `env`/`os`/
     `role`, malformed `Assisted-by` syntax) or view mismatch where
     `Agent-Attestation` appears in only one view (for example a `#`-only
     paragraph 0 collapsing paragraph 1 in view (a), or an inline `#` line in
     view (b)'s last paragraph breaking `cleanup=whitespace`) -> `REQ-HRN-018`.
   Exit 0 leaving `<file>` unchanged ONLY when BOTH view (a) and view (b) have
   `>= 2` paragraphs carrying the valid `Agent-Attestation` in their
   post-subject last paragraph with zero `#`-prefixed lines in view (b)'s last
   paragraph (strict intersection, preserving `--amend` idempotency and
   pre-formatted commit recovery); otherwise exit 1 to `stderr` without
   mutating `<file>` naming the mapped rule ID, sanitized or redacted defect,
   and committing-author repair and retest steps (for view mismatch, directing
   the author to use a non-`#`-prefixed subject line and a blank-line-separated
   trailer block and retry).
5. **Pure active-harness marker detection (side-effect-free):** inspect env
   presence without calling adapters, reading `<id>.json`, or exiting, using
   deterministic precedence over the closed primary marker set (treating a var
   as present when non-ASCII-space-empty OR containing any raw disallowed
   control/bidi/`;` char so raw-invalid markers never silently fall through to
   Step 6):
   - **Branch 1 (`antigravity`):** `ANTIGRAVITY_AGENT` equals `'1'` (or is
     raw-invalid).
   - **Branch 2 (`codex`):** `CODEX_THREAD_ID` is present.
   - **Branch 3 (`opencode`):** `OPENCODE_SESSION_ID` is present.
   - **Branch 4 (`generic`):** any of `CLAUDECODE`, `CURSOR_AGENT`,
     `CURSOR_CLI` is present (primary marker group 4), OR fallback (not a
     primary marker) any `VIEWSESH_AGENT_{HARNESS,MODEL,SESSION,EFFORT,MODE,
     ENV,ROLE,AGENT}` is present.
   If none matches, proceed to Step 6; otherwise proceed directly to Step 7
   with the selected branch.
6. **No active harness marker (Step 5 matched none):** determine commit author
   email from `GIT_AUTHOR_EMAIL` if non-empty, else `git config user.email`
   (case-insensitive vs `--agent-email`, default `info@nobul.tech`). If the
   author email differs from the agent identity, leave `<file>` untouched and
   exit 0. If it equals the agent identity (lacking `Agent-Attestation`), exit
   1 to `stderr` naming `REQ-HRN-021` and instructing the committing author to
   commit under their own address with `git commit -s` (`Signed-off-by`) or
   supply valid agent provenance via `VIEWSESH_AGENT_*` or a supported harness
   session and retry (`D40ff-008`).
7. **Active-harness guards, validation, adapter execution and atomic append
   (executed strictly in sub-steps 7a through 7g):**
   - **7a. `Signed-off-by` guard FIRST (before env validation, `<id>.json` I/O
     or missing-field checks):** if **either** view (a)'s OR view (b)'s
     post-subject last paragraph carries `Signed-off-by` (union check, catching
     both inline `#` lines above `Signed-off-by` and `#`-only subject
     paragraphs such as `git commit -s -m "#431 ..."`), exit 1 to `stderr`
     without mutating `<file>`, naming `REQ-HRN-020` and distinguishing both
     actors (`D7141-065`, `D40ff-008`): instruct an agent to remove
     `Signed-off-by` and retry, and instruct a human committing from an
     inherited harness shell to clear the active harness variable (`unset <VAR>`
     on POSIX / `Remove-Item Env:<VAR>` on PowerShell) or bypass only the
     `attest` job for one commit (`LEFTHOOK_EXCLUDE=attest git commit -s` on
     POSIX / `try { $env:LEFTHOOK_EXCLUDE='attest'; git commit -s } finally {
     Remove-Item Env:LEFTHOOK_EXCLUDE -ErrorAction SilentlyContinue }` on
     PowerShell) while keeping `git commit -s`.
   - **7b. Partial-trailer guard:** if **either** view (a)'s OR view (b)'s
     post-subject last paragraph carries `Assisted-by` or `Agent-Session`
     without `Agent-Attestation` (union check), exit 1 to `stderr` without
     mutating `<file>`, naming `REQ-HRN-109` and instructing the committing
     author to remove the partial trailers so `commit-msg` can append a
     complete triple (or supply a complete valid `Agent-Attestation` block)
     and retry.
   - **7c. Active-branch pre-trim raw env-var validation:** inspect ONLY the
     active branch's enumerated env vars (so unrelated lower-precedence ambient
     vars never break a valid commit in the active branch): all four branches
     validate the 8 `VIEWSESH_AGENT_{HARNESS,MODEL,SESSION,EFFORT,MODE,ENV,
     ROLE,AGENT}` vars; Branch 1 adds `ANTIGRAVITY_AGENT`,
     `ANTIGRAVITY_LS_VERSION` and `ANTIGRAVITY_CONVERSATION_ID`; Branch 2 adds
     `CODEX_THREAD_ID`; Branch 3 adds `OPENCODE_SESSION_ID`; Branch 4 adds
     `CLAUDECODE`, `CURSOR_AGENT` and `CURSOR_CLI`. Reject any raw untrimmed
     value containing `REQ-HRN-108`'s exact disallowed control/bidi/invisible
     chars or `;` BEFORE trimming ASCII spaces (`U+0020`), exiting 1 to
     `stderr` without mutating `<file>`, naming `REQ-HRN-108`, the offending
     variable name (omitting raw values for `OPENCODE_SESSION_ID` and
     `VIEWSESH_AGENT_SESSION` per `REQ-HRN-071`, sanitizing/redacting others
     per `P11`/`REQ-HRN-024`), and instructing the committing author to fix or
     clear the variable (`unset <VAR>` on POSIX / `Remove-Item Env:<VAR>` on
     PowerShell) and retry (`D40ff-008`).
   - **7d. Multi-marker and harness-conflict `REQ-HRN-071` warning:** the
     closed primary harness marker groups are (1) `ANTIGRAVITY_AGENT=1`, (2)
     `CODEX_THREAD_ID`, (3) `OPENCODE_SESSION_ID`, and (4) `CLAUDECODE`/
     `CURSOR_AGENT`/`CURSOR_CLI`. Whenever two or more distinct primary groups
     are simultaneously present, OR when Branch 1 (`agy`/`antigravity-app`) or
     Branch 2 (`codex`) observes a `VIEWSESH_AGENT_HARNESS` naming a different
     canonical harness base name, emit a sanitized `REQ-HRN-071` warning on
     `stderr` naming only the conflicting variable names (zero raw values),
     explaining that the higher-precedence marker takes effect, and instructing
     the committing author to clear inherited parent-shell variables
     (`unset <VAR>` on POSIX / `Remove-Item Env:<VAR>` on PowerShell). (In
     Branch 3, a non-`opencode` `VIEWSESH_AGENT_HARNESS` emits Branch 3's
     exit-1 error only without a duplicate warning.)
   - **7e. Branch adapter execution and `role`/`agent` guard:** across ALL four
     active branches (including Branch 1 `formatAgyTrailers`), if
     ASCII-space-trimmed `VIEWSESH_AGENT_AGENT` is non-empty while resolved
     `role !== subagent`, exit 1 to `stderr` without mutating `<file>` (exit 2
     in `agy-trailers`), naming `REQ-HRN-109` and directing the committing
     author to set `VIEWSESH_AGENT_ROLE=subagent` or clear
     `VIEWSESH_AGENT_AGENT` (`unset VIEWSESH_AGENT_AGENT` on POSIX /
     `Remove-Item Env:VIEWSESH_AGENT_AGENT` on PowerShell) and retry. Valid
     `VIEWSESH_AGENT_SESSION` grammar across Branches 3 and 4 is
     `^[A-Za-z0-9._-]{16,128}$` with no `..` and passing `REQ-HRN-024` and
     `REQ-HRN-108` raw safe chars:
     - **Branch 1 (`antigravity`):** call `formatAgyTrailers` with resolved
       `gitCommonDir` and `process.env`. `formatAgyTrailers` raw-validates
       `ANTIGRAVITY_LS_VERSION`, `ANTIGRAVITY_CONVERSATION_ID`, and extracted
       `ANTIGRAVITY_SOURCE_METADATA` / `<id>.json` `model`/`modelName` strings
       against `REQ-HRN-108`'s exact disallowed set before ASCII-space-only
       trimming, uses the shared `<= 65,536`-byte descriptor-guarded `<id>.json`
       read, rejects `VIEWSESH_AGENT_MODEL=auto` and `> 128`-char values while
       permitting `:` in `model`, and validates emitted trailers through
       `trailers.ts` (`REQ-HRN-108`).
     - **Branch 2 (`codex`):** pass ASCII-space-trimmed `CODEX_THREAD_ID` and
       ASCII-space-trimmed/normalized `VIEWSESH_AGENT_*` to
       `formatCodexTrailers(env)` (Proposed `RFC-0023 REQ-HCD-007`), forward
       any conflicting-`VIEWSESH_AGENT_SESSION` `warning` to `stderr`, and
       validate formatted trailers through `trailers.ts`.
     - **Branch 3 (`opencode`):** call pure `formatOpenCodeTrailers(env)` in
       `tools/agent-hooks/src/attest/opencode.ts` (matching "One adapter per
       harness"; standalone `opencode-trailers` CLI and native `opencode.db`
       session capture are intentionally deferred to queued `RFC-0039`,
       `#431`). Validate `OPENCODE_SESSION_ID` (`^[A-Za-z0-9._-]{16,128}$`,
       no `..`, `REQ-HRN-024`); on failure exit 1 to `stderr` without echoing
       the raw value (`REQ-HRN-071`), naming `REQ-HRN-109` and directing the
       committing author to run inside a valid OpenCode session or clear
       `OPENCODE_SESSION_ID` (`unset OPENCODE_SESSION_ID` on POSIX /
       `Remove-Item Env:OPENCODE_SESSION_ID` on PowerShell) and retry. Require
       `VIEWSESH_AGENT_HARNESS` with base name `opencode` (`opencode` or
       `opencode/<version>`): reject malformed syntax such as `opencode/` under
       `REQ-HRN-108` and reject valid non-`opencode` canonical harnesses
       error-only under `REQ-HRN-109`, naming the committing author and
       directing them to set `VIEWSESH_AGENT_HARNESS=opencode` or
       `opencode/<version>` (or clear `OPENCODE_SESSION_ID` via
       `unset OPENCODE_SESSION_ID` on POSIX /
       `Remove-Item Env:OPENCODE_SESSION_ID` on PowerShell) and retry
       (`D40ff-008`). Require bare `VIEWSESH_AGENT_MODEL`
       (`^[A-Za-z0-9][A-Za-z0-9._:+-]{0,127}$`, no `<provider>/` prefix,
       rejecting `"auto"`) under `self`. Keep `v=1` and observed Node
       `os=<platform>-<arch>` outside `self`; default `env` to `ci` when `CI`
       is set else `local` (overridable via `VIEWSESH_AGENT_ENV` under `self`)
       and `role` to `session` (overridable via `VIEWSESH_AGENT_ROLE` under
       `self`); accept optional `VIEWSESH_AGENT_{EFFORT,MODE}` under `self`.
       **Session and subagent mapping (comparing `VIEWSESH_AGENT_SESSION` vs
       `OPENCODE_SESSION_ID` case-insensitively via `toLowerCase()` after
       ASCII-space trimming):** when `role=session`, `Agent-Session` takes
       observed `OPENCODE_SESSION_ID` outside `self`, and if non-empty
       `VIEWSESH_AGENT_SESSION` differs case-insensitively, emit a sanitized
       `REQ-HRN-071` `stderr` warning naming only the variable names
       (`VIEWSESH_AGENT_SESSION`, `OPENCODE_SESSION_ID`), the mismatch reason
       (observed `OPENCODE_SESSION_ID` overrides declared
       `VIEWSESH_AGENT_SESSION`), and the remediation action (clear or match
       `VIEWSESH_AGENT_SESSION` via `unset VIEWSESH_AGENT_SESSION` on POSIX /
       `Remove-Item Env:VIEWSESH_AGENT_SESSION` on PowerShell; zero raw echoed
       values). When `role=subagent`, if non-empty `VIEWSESH_AGENT_SESSION`
       fails the valid `VIEWSESH_AGENT_SESSION` grammar above, fail closed
       with exit 1 to `stderr` (never falling back to child
       `OPENCODE_SESSION_ID`), omitting the raw value (`REQ-HRN-071`), naming
       `REQ-HRN-109`, and directing the committing author to set
       `VIEWSESH_AGENT_SESSION` to a valid 16–128 char root session ID (or
       clear it) and retry; if valid and differing case-insensitively from
       `OPENCODE_SESSION_ID`, `Agent-Session` takes `VIEWSESH_AGENT_SESSION`
       (`session` listed in `self=`) and `agent` defaults to observed
       `OPENCODE_SESSION_ID` outside `self` unless overridden by a distinct
       `VIEWSESH_AGENT_AGENT` under `self` (resolving child-session
       `OPENCODE_SESSION_ID` cleanly until `opencode.db` `parentID` lookup
       lands in queued `RFC-0039`, `#431`); if absent or equal
       case-insensitively to `OPENCODE_SESSION_ID`, `Agent-Session` takes
       observed `OPENCODE_SESSION_ID` outside `self` and `VIEWSESH_AGENT_AGENT`
       (distinct per `REQ-HRN-108`) supplies `agent` under `self`.
     - **Branch 4 (`generic`):** keep `v=1` and observed Node
       `os=<platform>-<arch>` outside `self`; default `env` to `ci` when `CI`
       is set else `local` (overridable via `VIEWSESH_AGENT_ENV` under `self`)
       and `role` to `session` (overridable via `VIEWSESH_AGENT_ROLE` under
       `self`); read `VIEWSESH_AGENT_HARNESS`, bare `VIEWSESH_AGENT_MODEL`
       (rejecting `"auto"` and `/`), valid `VIEWSESH_AGENT_SESSION` (listing
       `session` in `self=`, `REQ-HRN-019`; rejecting invalid non-empty
       `VIEWSESH_AGENT_SESSION` under `REQ-HRN-109` omitting the raw value per
       `REQ-HRN-071`), and optional `VIEWSESH_AGENT_{EFFORT,MODE,AGENT}` under
       `self`.
   - **7f. Missing required fields:** if `harness`, `model`, or `Agent-Session`
     remains absent, leave `<file>` untouched and exit 1 to `stderr` naming
     one deterministic rule ID (`REQ-HRN-103` for Antigravity; `REQ-HRN-109`
     for Branches 2–4), each missing field, harness-accurate repair steps, and
     one shared cross-OS escape clause for any human committing outside the
     detected harness to clear the active harness variable (`unset <VAR>` on
     POSIX / `Remove-Item Env:<VAR>` on PowerShell) and retry (`D40ff-008`):
     for Antigravity, set `VIEWSESH_AGENT_*` or start a fresh session so
     `SessionStart` writes
     `<git-common-dir>/agent-attestation/<conversationId>.json` and retry; for
     Codex, set `VIEWSESH_AGENT_HARNESS`/`MODEL` or run
     `npm run attest -- codex-trailers` and retry; for OpenCode
     (`OPENCODE_SESSION_ID`), set `VIEWSESH_AGENT_HARNESS` (`opencode` or
     `opencode/<version>`) and bare `VIEWSESH_AGENT_MODEL` (without
     `<provider>/` prefix, never `"auto"`), or pre-format valid RFC-0007
     trailers until queued `RFC-0039` session capture lands under `#431`, and
     retry; for Claude Code or Cursor CLI, set
     `VIEWSESH_AGENT_{HARNESS,MODEL,SESSION}` or supply pre-formatted trailers
     until native session capture lands (`#177`) and retry.
   - **7g. Uniform `trailers.ts` validation and atomic append:** validate all
     formatted trailers through `trailers.ts` (`REQ-HRN-108`). Insert
     `Assisted-by`, `Agent-Session`, and `Agent-Attestation` immediately before
     any Git scissors line or trailing `#` comment block (or at EOF) —
     appending directly without an extra blank line ONLY when BOTH view (a) and
     view (b) have `>= 2` paragraphs whose post-subject last paragraph is
     already a valid trailer block with zero `#`-prefixed lines in view (b)'s
     last paragraph (strict intersection), or after one blank line otherwise —
     and write atomically via an exclusive random-suffixed temp file
     (`flag: 'wx'`) in the same directory with up to `5` retries and bounded
     backoff totaling `<= 500 ms` on Windows transient `EPERM`/`EACCES`/
     `EBUSY` rename contention (unlinking the temp file on caught error and
     exiting 3 to `stderr` leaving `<file>` intact; residual abrupt-kill
     `SIGKILL`/power-loss orphan `.tmp.*` files in `.git/` are cleaned by the
     committing author or maintainer if `npm run check:leaks` flags them), then
     exit 0.

**Rollout cutover and decoupled rollback (`D8efc-004`, `P24`):** Because
`.github/workflows/merge.yml` checks out `ref: main` (`RFC-0004 REQ-SEC-161`)
and runs `main`'s `attest squash-body`, land this `REQ-HRN-108`/`109` bootstrap
PR on `main` using one of the existing eight canonical harnesses and rebase
in-flight OpenCode worktrees before merging OpenCode PRs via `/merge`. For a
human committing from a shell that inherited an ambient harness variable, clear
the variable (`unset CLAUDECODE` / `unset OPENCODE_SESSION_ID` on POSIX;
`Remove-Item Env:CLAUDECODE` / `Remove-Item Env:OPENCODE_SESSION_ID` on
PowerShell) or bypass only the `attest` job for one commit
(`LEFTHOOK_EXCLUDE=attest git commit -s` on POSIX; `try {
$env:LEFTHOOK_EXCLUDE='attest'; git commit -s } finally { Remove-Item
Env:LEFTHOOK_EXCLUDE -ErrorAction SilentlyContinue }` on PowerShell) rather
than `--no-verify` (which would skip `corpus-guard` and `secret-scan`). For an
emergency `commit-msg` hook bug, either revert only `commit-msg.ts` (keeping
`lefthook.yml` and `checkLefthook` active) or disable the `lefthook.yml`
`commit-msg` job while temporarily suspending `checkLefthook`'s `commit-msg`
assertion in `tools/repo-check/src/lefthook.ts` (and its repo-root test) via
an immediate fix-forward PR, preserving `REQ-HRN-108`'s nine-harness
allow-list in `trailers.ts`.

Alongside `codex-trailers`, `npm run attest -- agy-trailers` takes zero
arguments, invokes `formatAgyTrailers` against `process.env` and the resolved
common git directory (enforcing the shared `<= 65,536`-byte descriptor-guarded
`<id>.json` read, pre-trim raw validation, `role !== subagent` + `agent`
rejection, and `trailers.ts` `REQ-HRN-108` validation above), prints the three
trailer lines to `stdout` and exits 0. When `ANTIGRAVITY_AGENT` is not `1`,
required fields are missing, or validation fails, it prints the actionable
error naming the deterministic rule ID (`REQ-HRN-103` on missing fields or
non-Antigravity, `REQ-HRN-108` on trailer validation, `REQ-HRN-109` on
`role !== subagent` + `agent`) and literal
`<git-common-dir>/agent-attestation/<id>.json` (directing the agent to fix or
supply the missing `VIEWSESH_AGENT_*` vars or start a fresh session and re-run
`npm run attest -- agy-trailers`) to `stderr` and exits 2 (`D40ff-008`).

#### Antigravity adapter (`agy.ts`)

Research [40ff-1](../docs/research/40ff-1-agy-mech-mechanisms.md) section 6
empirically verified the `ANTIGRAVITY_*` environment variables on both
Antigravity App 2.0 (`hub-2.39.0`) and `agy` CLI (`cli-1.5.28`), verified
`SessionStart` stdin `modelName` on `agy` CLI (documented on App 2.0), and
verified `SessionStart` stdin `rootConversationId` on `agy` CLI (unknown on
App 2.0) (D40ff-001, REQ-HRN-103):

| Signal | Observed value | Trailer mapping |
| --- | --- | --- |
| `ANTIGRAVITY_AGENT` | `1` | Deterministic harness presence marker |
| `ANTIGRAVITY_LS_VERSION` | `cli-1.5.28` or `hub-2.39.0` | `harness=agy/<ver>` (`cli-`) or `harness=antigravity-app/<ver>` (`hub-`) |
| `ANTIGRAVITY_CONVERSATION_ID` | `<uuid>` | `Agent-Session` for top-level sessions; `agent` when `role=subagent` (unless overridden via `VIEWSESH_AGENT_AGENT` under `self`); if missing or empty, accepts `VIEWSESH_AGENT_SESSION` under `self` |
| `ANTIGRAVITY_SOURCE_METADATA` | JSON (`conversationId`, `rootConversationId`, `stepIndex`, `tool`) | When both `conversationId` and `rootConversationId` are non-empty strings and differ, `role=subagent` and `Agent-Session` takes `rootConversationId`; otherwise `role=session` |
| `SessionStart` stdin `modelName` | e.g. `gemini-4-carbon-low` or `"auto"` | Written by `session-context` to `<git-common-dir>/agent-attestation/<conversationId>.json`; `model` retains the full reported slug (e.g. `model=gemini-4-carbon-low`) and `effort` takes any trailing `-low`, `-medium`, `-high`, `-xhigh` or `-max` suffix; omit `"auto"` |
| `CI` env var | set or unset | `env=ci` when `CI` is set, else `env=local` (overridable via `VIEWSESH_AGENT_ENV` under `self`) |
| `ANTIGRAVITY_APP_DATA_DIR`, `ANTIGRAVITY_TRAJECTORY_ID`, `ANTIGRAVITY_PROJECT_ID`, `ANTIGRAVITY_AGENTAPI_EXE` | Local paths and internal IDs | Never written to any trailer (REQ-HRN-024) |

`modelName` is absent from `run_command` environment variables, so the
two-step `SessionStart` file in the common git directory fits Antigravity
directly. Retaining the full harness-reported slug in `model` conforms to the
bare model grammar in the Trailers table (for example `gemini-4-carbon-low`
without a `<provider>/` prefix) and existing attested commits on `main`, while
also populating `effort` when the suffix is present.
When `ANTIGRAVITY_SOURCE_METADATA` is absent, malformed or lacks non-empty
`conversationId` or `rootConversationId` strings, the adapter falls back to
`ANTIGRAVITY_CONVERSATION_ID` for `Agent-Session` and `session` for `role`
unless declared via `VIEWSESH_AGENT_ROLE` under `self`. If
`ANTIGRAVITY_LS_VERSION` or `ANTIGRAVITY_CONVERSATION_ID` is missing or
unrecognized or the session file is missing, unreadable or records `"auto"`,
the adapter omits only the unavailable keys and accepts `VIEWSESH_AGENT_*`
declarations under `self` (REQ-HRN-019). If a required key (`harness`,
`model`) or `Agent-Session` still cannot be resolved, `commit-msg` exits
non-zero, names the missing fields and instructs the agent to set the
corresponding `VIEWSESH_AGENT_*` variables (or start a fresh session so
`SessionStart` writes `<conversationId>.json`) before retrying the commit
(D40ff-008).

### Assignment evidence

Keep an independent record of each step (Df9cf-024, D2882-018, S1).

| Subject | Evidence and limit |
| --- | --- |
| Parent and actual child | Match the dispatch and child-start evidence to the assignment and child result. A title or shared parent session alone cannot identify the actor. Check CLI and Desktop surfaces independently under `D2882-024`: for Codex under Proposed [RFC-0023](0023-harness-codex.md) and for OpenCode (`opencode`) under queued `RFC-0039` (`#431`, `D8efc-004`). Retain REQ-HRN-103's Antigravity-specific mapping. |
| Session capture | The planned session-attestation hook (RFC-0033, #177) needs a write-free probe, UUID-only state files and safe diagnostics on failed writes. A session file alone proves neither a commit nor a successful hook installation. |
| Committing agent | Put the applicable [trailer block](#trailers) in every brief. For each commit, including branch merges, take the committing agent's own values. Distinguish observed fields from declarations under `self`. Keep unavailable optional fields absent. Repair missing required values before committing. |
| Commit enforcement | #161 and #431 deliver the live `commit-msg` hook (including `OPENCODE_SESSION_ID`), `agy-trailers` helper and closed nine-harness allow-list in v0.0 (`REQ-HRN-108`, `REQ-HRN-109`, `D8efc-004`). Test conflicting child identifiers, non-canonical harness names and missing values under a real Git hook separately from adapter tests. Live OpenCode CLI/TUI and Desktop `OPENCODE_SESSION_ID` propagation and subagent child-session env behavior stay unverified until queued `RFC-0039` (`#431`, residual risk with `VIEWSESH_AGENT_*` / pre-formatted fallback). Consumer migration updates `docs/features.json` `F-HRN-007` from `REQ-HRN-106`/`107` to `REQ-HRN-108`/`109` (refreshing `F-HRN-011`'s note) alongside `tools/repo-check/src/lefthook.ts` (`D2432-008`, `D65ce-068`). |
| Filing and merging | Check the filing ID against a commit under REQ-PRC-002. Verify every source commit separately (#282). Confirm the resulting squash author and complete trailer set even after a clean PR. |

### Squash merges

[RFC-0016](0016-change-delivery-lifecycle.md#merging) governs merge
timing and paths (REQ-DLV-030 to 032, D0ea4-001). Its
[PR contract](0016-change-delivery-lifecycle.md#pull-request-contract)
covers the body. This section defines the squash commit for each path
and the `attest` commands that build and check it.

Pull requests merge by squash only (D7141-103): one commit per pull
request on `main`. Rebase merges and merge commits are no longer used;
pull requests #1 to #4 merged by rebase before the decision and stay as
they are. Three merge paths land a valid squash commit on `main`
(D40ff-002, D40ff-009):

1. **CLI with `attest`.** The merging agent runs, in order:

   ```text
   npm run attest -- squash-body <pr> --body-file <file> --author <a>
   gh pr merge <pr> --squash --subject "<subject>" --body-file <file> --author-email <author-email> --match-head-commit <sha>
   npm run attest -- check-commit <rev> --author-login <login>
   ```

   `<a>` is `jose@nobul.tech` for the commander's merging account
   (D7141-104, D40ff-004), and `<login>` is the merging account's GitHub
   login.
2. **GitHub web one-click squash (`COMMIT_MESSAGES`).** With the repository's
   default squash commit message set to `COMMIT_MESSAGES` (RFC-0008,
   "Rulesets"), GitHub concatenates the pull request's commit messages so
   each squashed commit's trailer block sits in its own paragraph. Option B
   parsing in `check-commit` (REQ-HRN-102) accepts those commits directly
   without running `attest squash-body` first (D40ff-002, D40ff-009).
3. **Curated web and mobile merge workflow (`.github/workflows/merge.yml`).**
   Posting `/merge` as a pull request comment (`issue_comment`) triggers
   `merge.yml` (D717a-012, RFC-0008 REQ-BLD-134 to 136, "Curated web and mobile
   merge (`merge.yml`)"), which checks out `main` only (REQ-SEC-161), verifies
   maintainer permission and green required checks, runs `attest squash-body`
   with `--author jose@nobul.tech` to build a clean deduplicated commit
   message, and squash-merges using a `viewsesh-bot` token scoped strictly to
   `contents: write` and `pull-requests: write` (D7141-122, D717a-015) so
   post-merge `on: push` workflows still fire and GitHub defaults the squash
   commit's author to the pull request author (D40ff-009).

`attest` lives in `tools/agent-hooks/src/attest/`, beside the harness
adapters, and runs as `npm run attest` (RFC-0008, "Script contract"). An
agent commit, here and in REQ-HRN-105, is a commit that carries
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
   merge if the branch moved after the body was built: `--match-head-commit`
   takes the `head` line, as RFC-0016 REQ-DLV-032 requires,
   so a push after review cannot merge unreviewed. For a pull request
   with any agent commit, `<author-email>` is `<a>` (`jose@nobul.tech`).
3. `check-commit` checks the commit the merge adds to `main`
   (REQ-HRN-102). CI runs the same check on every push to `main`.

The subject is the pull request's title, then a space and `(#<number>)`,
as GitHub's own squash subject reads, so every commit on `main` names its
pull request.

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

Both commands parse trailer lines the same way, with one scope difference
for Option B multi-paragraph squash bodies (D40ff-002, D40ff-009). The
message is the full subject, a blank line, then the message body in
`squash-body`, and the message git holds in `check-commit`. Paragraphs are
separated by blank or whitespace-only lines; paragraph 0 is the subject
paragraph and never holds trailers. A paragraph after paragraph 0 is a valid
trailer block only when every line of it is a trailer line: `Key: value`, a
key of letters, digits and hyphens that starts with a letter or digit, a
colon, then at least one space. A continuation line, which starts with no
key, leaves its paragraph non-trailer; so does a `Key:value` line with no
space after the colon, such as a URL. Lines may end in CRLF. Keys match
without regard to case.

- In `squash-body` (and the pull-request commit check), each individual
  commit's trailers come from its **last paragraph only**, as git reads
  them.
- In `check-commit` (REQ-HRN-102, Option B), trailers are collected across
  **every valid trailer-block paragraph after paragraph 0** in the commit
  body. This accepts both single-trailer-block commits built by
  `attest squash-body` and multi-paragraph GitHub web `COMMIT_MESSAGES`
  squash commits where each squashed commit's trailers sit in their own
  paragraph, while ignoring prose paragraphs and continuing to fail loudly
  on blank or title-only squash bodies (zero body paragraphs, such as an
  accidental GitHub mobile app merge like pull request #52 `7a412a4`).

The author (REQ-HRN-105) comes from each commit's git author: the first
entry of the commit's `authors` list in `gh`'s output, since later
entries are `Co-authored-by` names. The tool first checks every commit.
A commit is at fault when REQ-HRN-020, 021 or 022 or RFC-0008
REQ-BLD-111 would fail it: it carries both `Agent-Attestation` and
`Signed-off-by`; it is by the agent identity without an attestation; it
carries neither trailer and its author is not an allow-listed bot
(`author_email` in `.github/bot-authors.json`); or its author is not the
agent identity, an allow-listed bot or the address of one of its own
`Signed-off-by` trailers. With no commit at fault, the author is, by the
first rule that applies:

- any commit carries `Agent-Attestation`: the address given with
  `--author`, `jose@nobul.tech` for the commander's merging account
  (D7141-104, D40ff-004);
- every commit is by one person (one author address), signed off under
  that address: that address;
- every commit is by one allow-listed bot: that bot's address;
- at least one commit is by one person (one non-bot author address), signed
  off under that address, and every other commit is by an allow-listed bot:
  that person's address (D717a-013).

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
4. A pull request with any agent commit and no `--author`: exit 2,
   instructing the caller to pass `--author jose@nobul.tech` (D40ff-004,
   D40ff-008).
5. The author rules. When no rule above applies (for example two different
   human authors with no agent commit), every commit is at fault for that
   reason, exit 1.

On exit 1 it prints one line per fault on stdout, the commit's short SHA
(its first 12 characters) and the reason, naming the rule it breaks,
a summary line and the recovery guidance of "Failure recovery" (D40ff-008).
It writes the body file only when it exits 0.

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
RFC-0008 REQ-BLD-111 name `info@nobul.tech`. `attest squash-body` keeps
`--author` with no default (REQ-HRN-105); callers pass `jose@nobul.tech`
(D40ff-004). Moving agents to a token of their own changes only the `gh`
sign-in, the one place D7141-084 keeps, and the values passed as `--author`
and `--author-login`.

`check-commit <rev>` (REQ-HRN-102) reads one commit with `git`, parses
trailers across every valid trailer-block paragraph after paragraph 0
(Option B), and exits 1, naming each broken rule and printing "Failure
recovery", when:

- its author is the agent identity and it has no `Agent-Attestation`
  (REQ-HRN-021);
- it has `Agent-Attestation` and its author is not the agent identity,
  unless `--author-login <login>` is given and either:
  - GitHub resolves the commit's author to `<login>` (D7141-104,
    D40ff-004); or
  - `<login>` matches a `"merge_app": true` entry in
    `.github/bot-authors.json` and GitHub resolves the commit's author to
    the author (`user.login`) of the merged pull request (`merged_at`
    non-null) whose `merge_commit_sha` equals the commit (the
    `.github/workflows/merge.yml` App-token path, D40ff-009, D7141-122);
- it has no `Agent-Attestation`, its author is not an allow-listed bot,
  and no `Signed-off-by` names its author's address (REQ-HRN-022,
  RFC-0008 REQ-BLD-111). This catches blank or title-only squash bodies
  on `main` loudly for every non-bot commit, while allow-listed bot
  commits stay exempt under REQ-HRN-022 and RFC-0008 REQ-BLD-055.

`check-commit` checks a squash commit's author by GitHub login, not by
address. For a commit that carries `Agent-Attestation` and is not by the
agent identity, it asks GitHub with
`gh api repos/{owner}/{repo}/commits/<sha> --jq .author.login`, where
`<sha>` is the commit's full SHA. The commit passes the second rule when
that login equals `<login>`, compared without regard to case, as GitHub
compares logins. If those logins differ and `<login>` matches the `login`
field of an entry in `.github/bot-authors.json` with `"merge_app": true`
(compared without regard to case), `check-commit` queries
`gh api --paginate repos/{owner}/{repo}/commits/<sha>/pulls` for the merged
pull request (`merged_at != null`) whose `merge_commit_sha` equals `<sha>`
and accepts the commit when `author.login` equals that pull request's
`user.login` (case-insensitive); if no matching merged pull request exists or
the logins differ, it exits 1. A `gh` failure or an empty or `null` login
exits 3; `gh` prints an empty login when GitHub links the author's address to
no account. Without `--author-login`, only the agent identity passes, and `gh`
is not asked; with it, nothing else changes.

A commit that carries `Agent-Attestation` and passes the second rule, by
the agent identity, by the `--author-login` account or by the merged pull
request's author under an allow-listed GitHub App, may carry
`Signed-off-by` lines beside its attestations: those of the people whose
commits a squash folded in. That is the one exception to REQ-HRN-020,
and it applies only to this check of commits on `main`. So
`check-commit` has no rule of its own for REQ-HRN-020: a commit with both
trailers fails only when it fails the second rule.

`check-commit` prints nothing for a clean commit. With findings, it
prints each on stdout after the commit's short SHA (its first 12
characters), a summary line, and the recovery steps of "Failure recovery"
(REQ-HRN-102, D40ff-008). An empty `--author-login` value, like
any empty value, is a usage error (exit 2), and so is a `<rev>` that
starts with `-`, which never reaches `git`; an unknown revision, or a
run outside a git repository, exits 3.

Both commands exit 0 when clean, 1 on findings, 2 on a usage error and 3
on an internal error (a `gh` or `git` failure, unreadable input, or a
body file that cannot be written), as the corpus guard does; usage and
internal errors go to stderr. Options take `--name value` or
`--name=value`, and `--help` prints the usage and exits 0.

RFC-0008 sets the rest: the `trailers` job that runs `check-commit` on each
push to `main` (with `--author-login`, read-only `contents: read` and
`pull-requests: read` permissions and `GH_TOKEN` in its `env:`, "CI
workflows"), the curated `.github/workflows/merge.yml` workflow (REQ-BLD-134
to 136), and the `main` ruleset's one merge method ("Rulesets"). Which
address GitHub accepts as `--author-email` is recorded in
[REF-0007-01](../docs/engineering/rfcs/0007-agent-attestation-reference.md#ref-0007-01).

#### Confirming the body

For web squash, inspect the actual title and body and confirm the
reviewed head. On mobile, use a standalone `/merge` comment on an
eligible PR to request the curated workflow. Tapping native squash
takes a separate path. If the complete body cannot be verified, warn
the merger and use the curated workflow or the head-pinned CLI path
before submitting. A configured default cannot guarantee the result.

Compare every distinct source attestation with the body on `main` in
addition to running `attest check-commit`. A valid paragraph can survive
while another is lost. A mismatch requires the same recovery as exit 1.
Keep the post-merge CI and platform results separate.

[Issue #385](https://github.com/nobul-tech/viewsesh/issues/385) records
the native mobile report for #304. The
[eight source commits](https://github.com/nobul-tech/viewsesh/pull/304/commits)
carried three distinct attestations. The squash `9c4c7b42` had only a
title. The author resolved correctly but the
[trailers job](https://github.com/nobul-tech/viewsesh/actions/runs/50438338140/job/155628292016)
failed. The
[recovery record](../docs/progress.md#renderer-merge-recovery) in #388
preserves the source identities. It leaves the renderer work intact
and the squash failure visible. The available evidence cannot locate
the loss in prefill, submission or server processing (S2).

#### Failure recovery

Every failure condition specifies the action to take when it triggers
(D40ff-008; the `main` push recovery steps below are the session
commander's reading, review after):

- **`check-commit` exit 1 on `main` (for example a blank or title-only
  squash commit from GitHub mobile such as pull request #52 `7a412a4`,
  missing trailers, or author mismatch):**
  1. Preserve `main` history. Its ruleset blocks force pushes.
  2. Inspect the merged pull request's commits with
     `gh pr view <pr> --json commits,mergeCommit,author` to verify every
     source commit's trailers and author against the landed body.
  3. Record the incident and verified commit provenance (pull request
     number, `main` commit SHA, squashed commit SHAs and attestations, and
     known cause or unresolved stage) in `docs/progress.md`. Open or
     update the issue for a defect or unresolved loss.
  4. Use GitHub web's `COMMIT_MESSAGES` squash default, CLI
     `attest squash-body`, or `.github/workflows/merge.yml` for future
     merges.
- **Planned `ci:trailers` (#282) on a PR branch or `squash-body` exit 1 (commit
  fault or unsupported author combination):** fix or amend the named
  offending commits on the pull request branch so every commit satisfies
  REQ-HRN-020 to 022 and RFC-0008 REQ-BLD-111 (and matches an author rule
  of "Squash merges"), push and re-run `ci:trailers` or `squash-body`
  before merging.
- **`squash-body` or `check-commit` exit 2 (usage error or missing
  `--author`):** correct the CLI arguments (pass `--author jose@nobul.tech`
  for pull requests with agent commits) and re-run.
- **`squash-body` or `check-commit` exit 3 (internal `gh`, `git` or JSON
  error):** verify `gh` authentication, network reachability, revision
  existence or `.github/bot-authors.json` syntax, then re-run (or re-run
  the CI job if GitHub API rate-limited or errored transiently).

### Pull request provenance metadata

Every pull request opened by an agent carries two metadata lines in its
pull request body so future agents and users can trace prerequisite pull
requests and exact session transcript files (D40ff-003, REQ-HRN-104):

```text
Depends on: #55 (merged), #57 (merged)
Agent-Session: 893905db-e5cc-48d2-b2c4-38739ec640ff
```

This section is the one grammar for the `Depends on:` and `Agent-Session:`
lines. RFC-0015 REQ-PRC-001 and REQ-PRC-002 and
[RFC-0016, "Pull request contract"](0016-change-delivery-lifecycle.md#pull-request-contract)
link it, and RFC-0016 holds the rest of the pull request body. One shared
check enforces it for RFC-0008's `pr-provenance` job in `pr.yml`
(`npm run ci:pr-provenance`) and for RFC-0015's `pr-metadata` job. It
matches each line case-insensitively after stripping an optional leading
Markdown list marker (`-`, `*` or `+`, then a space) and bold framing `**`,
and it ignores text inside HTML comments:

- **`Depends on:`**: the value is `none` (case-insensitive) or one or more
  pull request references `#<number>` (a number with no leading zero),
  separated by commas, whitespace or both. Each reference may carry one
  non-empty status note in parentheses, without nested parentheses, such
  as `#55 (merged)`.
- **`Agent-Session:`**: the first whitespace-delimited token is a full
  session ID, either a standard UUID (`8-4-4-4-12` hex digits) or an opaque
  token matching `^[A-Za-z0-9._-]{16,}$`, which keeps paths and email
  addresses out (REQ-HRN-024) and rejects 4- to 8-character truncated
  prefixes. One non-empty note in parentheses, without nested parentheses
  (such as `(mission 40ff-11-rfc7-8-merge)`), may follow the ID when a
  subagent files the pull request on behalf of a top-level session. When
  any commit in the pull request carries an `Agent-Session` trailer, the
  token equals at least one of them (RFC-0015 REQ-PRC-002).

Version 1.5 described the opaque token as any 16 non-whitespace characters
and named two list markers. The shared check and RFC-0015 REQ-PRC-002 use
the form above, which v1.6 records here.

Allow-listed bot pull requests (RFC-0008 REQ-BLD-055) are exempt. When a
pull request with any agent commit omits either line or fails this grammar,
`pr-provenance` fails and instructs the filing agent to edit the pull
request body to add or fix the `Depends on:` and full `Agent-Session:`
lines (D40ff-008).

### DCO

| Author | Commits as | Trailers |
| --- | --- | --- |
| Agent | The agent identity `info@nobul.tech`, the repository's local identity (D7141-022) | The attestation; never `Signed-off-by` |
| Person, the maintainer included | Their own address | `Signed-off-by` with that address, certifying the DCO |
| Bot on the allow-list (RFC-0008 REQ-BLD-055) | Its own author identity | Neither |
| Squash commit of a pull request with any agent commit | `jose@nobul.tech` (D7141-104, D40ff-004), or the pull request author under `.github/workflows/merge.yml` (D40ff-009) | Every attestation and sign-off of the pull request's commits |

The attestation records an agent commit's origin in place of the DCO
(REQ-HRN-020 to 022). D7141-104 and D40ff-004 amend D7141-065 for squash
commits only: agents' own commits stay `info@nobul.tech`, and a squash
commit may carry the `Signed-off-by` lines of the people whose commits it
squashed ("Squash merges", REQ-HRN-102). RFC-0008 Design, "Commit
identities", sets the author addresses CI accepts (REQ-BLD-111).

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
- Do nothing on `commit-msg` (keep manual trailer copying until v0.1):
  rejected (`D8efc-004`); hand-copied trailers drifted on harness names and
  duplicated `Agent-Session` as `agent=`. Drawback of `commit-msg`: adds Node
  startup and `git rev-parse` overhead per local commit (unmeasured estimate;
  per-OS latency to be measured during v0.0 `[environment]` qualification under
  `#161`) and requires clearing inherited harness env vars (`unset CLAUDECODE`
  or `unset OPENCODE_SESSION_ID` on POSIX; `Remove-Item Env:CLAUDECODE` or
  `Remove-Item Env:OPENCODE_SESSION_ID` on PowerShell; or one-shot
  `LEFTHOOK_EXCLUDE=attest git commit -s` on POSIX / `try {
  $env:LEFTHOOK_EXCLUDE='attest'; git commit -s } finally { Remove-Item
  Env:LEFTHOOK_EXCLUDE -ErrorAction SilentlyContinue }` on PowerShell) for
  human commits from an agent shell. Reversal trigger: if `commit-msg` causes
  repeated false blocks on supported OSes, revert only `commit-msg.ts` or
  disable the `commit-msg` job in `lefthook.yml` while temporarily suspending
  `checkLefthook`'s `commit-msg` assertion in
  `tools/repo-check/src/lefthook.ts` (and its repo-root test) by fix-forward PR
  while preserving `REQ-HRN-108`'s nine-harness allow-list in `trailers.ts`,
  `agy-trailers`/`codex-trailers`, and CI `check-commit`.
- Do nothing on OpenCode attestation bootstrap (wait for full queued `RFC-0039`
  after `#426`): rejected (`D8efc-004`, `#431`); keeping `main` on an
  eight-name allow-list blocks OpenCode sessions from committing or squash
  merging while `#424`, `#425` and `#426` execute. Drawback: introduces an
  interim v0.0 bootstrap contract that queued `RFC-0039` will extend once
  native OpenCode session capture lands. Reversal trigger: fold manual
  `VIEWSESH_AGENT_*` fields into native OpenCode session capture when queued
  `RFC-0039` is accepted.
- Open-ended harness string instead of closed 9-name allow-list: rejected
  (`D8efc-004`); free-form strings (`Antigravity`, `antigravity`, `agy-cli`,
  `OpenCode`, `opencode-cli`) break downstream provenance queries. Drawback:
  onboarding a new harness requires updating `trailers.ts` and this RFC.
  Reversal trigger: move the allow-list to a shared generated manifest if
  harness onboarding cadence exceeds quarterly updates.
- Separate `opencode-cli` and `opencode-desktop` canonical names: rejected
  (`D8efc-004`, `#431`); OpenCode V2 shares one `opencode-cli serve --service`
  daemon and shared `~/.local/share/opencode/opencode.db` store across CLI/TUI
  and Desktop, so a single canonical name `opencode` keeps provenance queries
  unified. Drawback: commit trailers alone do not distinguish CLI/TUI from
  Desktop commits, requiring independent `D2882-024` verification across both
  surfaces under queued `RFC-0039`. Reversal trigger: split canonical names if
  OpenCode CLI/TUI and Desktop diverge in transcript store or attestation
  semantics.
- Inventing unversioned `opencode` harness or model defaults when
  `OPENCODE_SESSION_ID` is set: rejected (`D8efc-004`, `REQ-HRN-019`);
  requiring explicit `VIEWSESH_AGENT_HARNESS` and bare `VIEWSESH_AGENT_MODEL`
  preserves `REQ-HRN-019` non-invention until native session capture lands in
  queued `RFC-0039` (`#431`). Drawback: OpenCode commits require setting two
  `VIEWSESH_AGENT_*` variables until queued `RFC-0039` ships. Reversal trigger:
  replace manual `VIEWSESH_AGENT_*` fields with native OpenCode session capture
  when queued `RFC-0039` lands, coordinating with `RFC-0005 REQ-HRN-306` and
  `RFC-0008 REQ-BLD-216` regarding non-UUID `ses_*` filenames in
  `<git-common-dir>/agent-attestation/`.

## Security and privacy

The attestation is a claim by the harness and the agent, not proof; `self`
shows which parts rest only on the agent's word. It never holds host names,
user names, paths or emails (REQ-HRN-024), because the repository is public.
Agents commit as the agent identity, so their commits publish no personal
address (D7141-022); a person's own commit publishes the address that
person signs off with, and every personal address other than
`jose@nobul.tech` stays out of tracked files (D7141-065, D7141-077,
D40ff-004). A squash commit of a pull request with any agent commit
publishes `jose@nobul.tech` under direct CLI or web merges (D7141-104,
D40ff-004), or the pull request author's GitHub address under
`.github/workflows/merge.yml` (D40ff-009). `check-commit` checks that
commit's author by GitHub login, so CI needs no hardcoded personal address.
Under `D7141-038`, `REQ-HRN-108`, `REQ-HRN-109`, `RFC-0016` `REQ-DLV-008` and
`REQ-DLV-009` enforce structured provenance claims and internal consistency
only, not cryptographic proof of authorship. Rejected `OPENCODE_SESSION_ID`
and conflicting `VIEWSESH_AGENT_SESSION` values are omitted from `stderr`
diagnostics entirely (naming only variable names, rule IDs, failure reasons and
recovery steps per `REQ-HRN-071` and `P11`). Residual risks tracked: on Windows
where `O_NOFOLLOW` is absent, `<id>.json` and `<file>` retain a narrow
same-OS-user `lstatSync`-to-`openSync` window outside `RFC-0004`'s primary adversary
boundary (owner: maintainer; revisit trigger: Node Windows `O_NOFOLLOW` support
or `RFC-0004` adversary expansion); nested harness shells inheriting multiple
primary markers emit a `REQ-HRN-071` warning while keeping deterministic
precedence (owner: `#431` / queued `RFC-0039`; revisit trigger: first live
nested OpenCode/Antigravity session). Mapping these controls onto `RFC-0004`
threat `T24` is tracked under `#161`, `#200` and `#431`.

## Test plan

Verification cases for `RFC-0007` live in
[TC-0007-01](../docs/engineering/rfcs/0007-agent-attestation-test-plan.md#tc-0007-01),
[TC-0007-02](../docs/engineering/rfcs/0007-agent-attestation-test-plan.md#tc-0007-02)
and
[TC-0007-03](../docs/engineering/rfcs/0007-agent-attestation-test-plan.md#tc-0007-03)
(`D8326-010`).

## Unresolved questions

- Which values does each harness expose to hooks (model, effort, mode,
  session ID)? Suggested answer: verify per harness while writing the
  adapters, starting from research notes
  [7141-13](../docs/research/7141-13-claude-mech-mechanisms.md),
  [7141-14](../docs/research/7141-14-cursor-mech-mechanisms.md) and
  [40ff-1](../docs/research/40ff-1-agy-mech-mechanisms.md) (Antigravity's
  signals are verified in section 6 of 40ff-1, REQ-HRN-103). For OpenCode V2,
  independently probe live CLI/TUI, Desktop and subagent `OPENCODE_SESSION_ID`
  propagation on macOS, Windows 11 and Ubuntu LTS when drafting queued
  `RFC-0039` immediately after `#426` (owner: `#431`; revisit trigger:
  `RFC-0039` drafting; interim fallback: `VIEWSESH_AGENT_*` or pre-formatted
  trailers if a surface omits `OPENCODE_SESSION_ID`).
- Where does the standard live for repositories other than viewsesh?
  Suggested answer: this RFC is the specification, public under MIT;
  aitools deploys the hook to all of the maintainer's repositories and
  machines, tracked as an aitools issue once this RFC is accepted.

Closed questions: `--author-email` (`v1.4`) is archived in
[REF-0007-01](../docs/engineering/rfcs/0007-agent-attestation-reference.md#ref-0007-01);
agent-vs-human `commit-msg` detection (`v1.9`, `#161`; updated `v1.10`, `#431`)
is settled by `REQ-HRN-109`.

## Supplements

- [Test plan](../docs/engineering/rfcs/0007-agent-attestation-test-plan.md)
  (`TC-0007-01`, `TC-0007-02`, `TC-0007-03`): verification matrix, squash
  cases and v0.0 commit hook cases.
- [Reference](../docs/engineering/rfcs/0007-agent-attestation-reference.md)
  (`REF-0007-01`): closed `--author-email` question note.
- [Version history](../docs/engineering/rfcs/0007-agent-attestation-history.md)
  (`v1.0` to `v1.7`): archived `RFC-0007` changelog prior to `v1.8`.

## Sources

- S1: `docs/decisions.md` at `275a7ba8`, D7141-031, D7141-103, D40ff-009,
  D717a-012, D65ce-051, D65ce-068 and Df9cf-024.
- S2: `docs/progress.md` at `275a7ba8`, Renderer merge recovery.
- S3: Issue #161 and session 8326 commander ruling `D8326-018` (`RFI 8326-23`,
  2026-12-22).
- S4: Issue #431 and session 8efc commander ruling `D8efc-004`
  (`docs/decisions.md`, 2026-12-26).
