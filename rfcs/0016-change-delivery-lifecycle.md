# RFC-0016: Change delivery lifecycle

- Status: Accepted (2026-12-19, D0ea4-001)
- Created: 2026-12-13
- Authors: mission 65ce-12-1-rfc-0016 for session commander 65ce (Claude
  Code), for the maintainer. Mission 560b-4-engineering-delivery revised
  v1.4 for session commander 560b.
- Supersedes:
- Superseded by:

Versions:

- v1.4 (2026-12-19, mission 560b-4-engineering-delivery) applies #236.
  Withdraws the unadopted REQ-DLV-052. Adds REQ-DLV-053 to 056, 063,
  064, 076, 081 and 082 for maintenance, audit, rollout, authorization
  and proof. Retains the first design review and earlier parser work.
  Accepted under D7141-071 (D0ea4-001). Execution remains separate.

- v1.3 revision (2026-12-16, mission 2882-111-pr-title-contract)
  distinguishes creation from edits under D2882-044. REQ-DLV-015
  adds edit pre-flight to the proposal. The hook, repair steps and tests
  follow the same [title checks](#title-checks). Implementation and
  evidence remain open in #314. Issue #236 retains v1.4 and acceptance.

- v1.3 revision (2026-12-16, mission 2882-101-windows-and-delivery)
  records the workflow parity checks from missions 2882-97 and 2882-98.
  The proposal keeps v1.4 reserved for #236.

- v1.3 (2026-12-14, mission 65ce-12-2-pr-preflight, written by delegate
  65ce-12-2-22-rfc-features, revised 2026-12-15 by mission 2882-57)
  records the parser and pre-flight recovered from `45d0015` under
  D65ce-020 and mission 65ce-12's rulings C and D. The revision checks
  the selected checkout and unifies fence handling (issues #295 to #298).
  This RFC stays Proposed. REQ-DLV-013 states how the base option
  changes the default range. Design
  "Pre-flight, parser and hook": the pre-flight's failure output (each
  failing job's own lines, each prefixed `[<job>]`, then one summary line);
  the pass line and its skipped `dependency-gate`; `--head` in the default
  range; tokens and `GIT_*` variables withheld from the jobs; and REQ-DLV-014's
  parity check over every `npm run` job of `pr.yml` except `pr-ok`, which
  compares script and arguments, reports a run line it cannot parse, and
  runs in `npm run check` and as `--check-parity`. "Compliance block":
  fence lines end a block, so a block pasted inside a fenced code block
  counts. "Near match": one leading `-` or `+` list marker is removed
  first. Test plan: the rows of REQ-DLV-010, 013 and 014 name their test
  files. "Changes other documents need": `docs/features.json` gains
  F-DLV-001, F-DLV-003 and F-DLV-010 now. Issue #236's list
  (D65ce-038, 048, 049),
  planned as v1.3 before this entry took the number, becomes v1.4, and the
  Requirements lead and Design say so.
- v1.2 (2026-12-14, mission 65ce-12-1-rfc-0016): stays Proposed by the
  session commander's ruling, so a v1.3 can add D65ce-038, 048 and 049
  (recorded by mission 65ce-28) before acceptance under D7141-071 and
  D7141-056; one design review round (D7141-086, RFC-0015 REQ-PRC-012) is
  done and v1.1 applies its verdict, accept after fixes. No requirement's
  meaning changed. Doc review 65ce-12-1-5-docrev-rfc0016 (cosmetic:
  concision, wrapping, section names, nested parentheses in REQ-DLV-040's
  citation, "session RFI 65ce-10"). Compliance check 65ce-12-1-6 round 1
  (fixed): REQ-DLV-071 and 072 name the author's remedy; REQ-DLV-044
  cites the ruling made under D65ce-034; RFC-0021 linked; RFC-0008's
  amendment renumbered v1.26 after merging `main`; owners named for the
  `compliance-verifier.md` and `agentic-development.md` follow-ups.
  Compliance check round 2: RFC-0015 REQ-PRC-018 stays binding and
  unmarked until the pull request that accepts this RFC marks it
  superseded by REQ-DLV-040. Rounds 3 and 4: v0.0 as the default target
  of every follow-up, the Anthropic API skill item (D65ce-024), RFC-0015
  amendment renumbered v1.5, and a Requirements lead that marks the
  due-date clauses (REQ-DLV-052, REQ-DLV-060's `Due:` issues, the
  maintenance due date) as contradicting D65ce-048 and pending removal
  in v1.3, tracked by issue #236. Round 6 (RFC-0000 "Proof tags", rule
  RFC-8): `[environment]` beside the tags of REQ-DLV-013, 020, 021, 023,
  030 to 032, 041 to 043, 050 to 052, 061 and 070 to 074, whose subjects
  run as hooks, CI or scheduled jobs or real binaries, with their
  environment tests in the Test plan.
- v1.1 (2026-12-13, mission 65ce-12-1-rfc-0016): design review
  65ce-12-1-4-designrev-r1, round 1 (accept after fixes), applied by
  delegate 65ce-12-1-1-rfc16-writer; no ID changed. B1: REQ-DLV-061 and
  "Gate modes" cite RFC-0005 REQ-HRN-081 and 082 (superseding REQ-HRN-264
  and 262). B2: REQ-DLV-042 copies untracked files too, and REQ-DLV-051
  needs no untracked files outside `.scratch/`. B3: five issue-writing
  jobs, two in `gates.yml`; that open question is closed. B4: REQ-DLV-071
  runs only for pull requests from this repository. B5: the lifecycle
  terms and the reach check cite this RFC, research 65ce-7 and D65ce-029.
  NB1: `--head` sets the pre-flight range. NB2: the idle check covers the
  worktree's git directory, REQ-DLV-044 names REQ-DLV-051's exception, and
  manual removals take the lock. NB3: the local run reports names only.
  NB4: an RFC-0014 item. NB5: a refused exchange raises a commander RFI.
  NB6: API review output is read as data. NB7: "Fields" links RFC-0007.
  NB8, NB9, NB12, NB13: wording of REQ-DLV-001, 003, 040 and 051. NB10:
  every doc review form the code accepts, blocks anywhere in the body.
  NB11: the REQ-HRN-080 test rename. NB15: target versions per item.
- v1.0 (2026-12-13, mission 65ce-12-1-rfc-0016): first version, written by
  delegate 65ce-12-1-1-rfc16-writer. Declares the `DLV` area and writes the
  pull request contract (REQ-DLV-001 to 007), the shared parser, pre-flight
  and pull request hook (REQ-DLV-010 to 023), the merge path (REQ-DLV-030
  to 032), worktree and branch retirement superseding RFC-0015 REQ-PRC-018
  (REQ-DLV-040 to 044), scheduled maintenance (REQ-DLV-050 to 052),
  decision rollout and gate modes (REQ-DLV-060 to 062), the automated API
  review (REQ-DLV-070 to 075) and the Definition of Done (REQ-DLV-080); it
  answers the RFIs of research notes 65ce-7 and 65ce-9.

## Summary

Follow a change from its branch through review, verified squash on
`main` and worktree retirement. This RFC defines the PR contract,
maintenance, decision rollout, gate transitions and independent audit.

The software development life cycle (SDLC) includes local pre-flight,
a planned PR hook and a separately controlled advisory API review.

Trailers and squash bodies stay in
[RFC-0007](0007-agent-attestation.md), workflows, scripts and rulesets in
[RFC-0008](0008-repository-build-release.md), hooks, skills and gate files
in [RFC-0005](0005-agent-harness.md), evaluation in
[RFC-0014](0014-harness-evaluation.md), and review gates, delegation and
progress in [RFC-0015](0015-agentic-development.md).

## Motivation

The 2026-12-13 investigation found three gaps (S2).

- **Pull request bodies.** PRs #139, #140 and #141 failed `pr.yml` on their
  bodies. The exact headings, the doc review line grammar, the compliance
  block rules and the feature-ID rule lived only in code, five parsers read
  the body in three different ways, and no check ran before
  `gh pr create`. Authors planned to post verdicts as comments that the
  checks ignored
  ([research 65ce-7](../docs/research/65ce-7-pr-process.md), sections 3 to
  6). A third recurrence calls for a deterministic check (RFC-0015
  REQ-PRC-025).
- **Worktrees and branches.** Six finished worktrees outlived four
  sessions. RFC-0015 REQ-PRC-018 tied removal to a session end with
  no trigger. Git ancestry alone could not distinguish a squash-merged
  branch from an open one. The replacement promised by D65ce-003 was
  still pending
  ([research 65ce-9](../docs/research/65ce-9-maintenance.md), sections 4
  and 6).
- **Decisions and gates.** No RFC then explained how a decision reached
  code, Markdown and harness artifacts or how a gate moved from
  `observe` to `enforce`. The `test-first` decision was overdue and
  `gates.yml` was missing (research 65ce-9, finding F2). Mission 65ce-17
  found that `test-first` used the payload’s working directory to locate
  the repository and missed edits in another worktree.

The commander set the following direction on 2026-12-13 (session 65ce).
Mission 65ce-11 recorded the decisions in
[docs/decisions.md](../docs/decisions.md) (S1, S2).

- D65ce-019: a new RFC templates and defines the change-delivery
  lifecycle, amending existing RFCs where needed.
- D65ce-020 called for documenting, testing and shipping the shared
  PR-body parser and `npm run pr:preflight` (delivered in #341, S7).
- D65ce-021 called for a hook on `gh pr create` and `gh pr edit` in
  every supported harness and denials for the GitHub MCP tools that
  create or edit pull requests. See [Hook](#hook) for remaining work.
- D65ce-022: verdicts go in the body before the pull request opens; a red
  body run is a process failure; only the code-review verdict is also a
  comment.
- D65ce-023 called for rewriting `pr-ship` around `npm run pr:preflight`
  and naming it in `AGENTS.md` step 6.
- D65ce-024: a limited automated pull request review through the
  Anthropic API, partly reversing D717a-001.
- D65ce-029 moved `test-first` to `enforce` and assigned decision
  rollout and gate modes to this RFC. PR #194 added `gates.yml` and
  #197 delivered the switch (S13).
- D65ce-030 to 034 adopted note 65ce-9’s recommendations, including
  immediate specification of M1, removal of spent spike branches and
  permission for any agent to retire a finished mission’s worktree.
  This RFC specifies the conditions for scheduled removal.

It builds on D7141-016, D7141-041, D7141-071, D7141-086, D7141-087,
D7141-092, D7141-103, D7141-104 and D7141-142, D40ff-002, D40ff-003,
D40ff-008 to D40ff-011, D717a-001, D717a-005, D717a-012 and D65ce-003.

## Requirements

This RFC declares requirement area `DLV` (change delivery), with IDs
`REQ-DLV-001` and up ([reserved ranges](README.md#requirement-id-ranges)).
EARS patterns follow [RFC-0000](0000-rfc-process.md#requirements).

D65ce-048 and D65ce-055 remove ordinary due dates. Keep target
versions and gate and security deadlines. The withdrawn proposal
REQ-DLV-052 remains in v1.3 history (S9). See the
[recovery plan](../docs/plans/357-rfc-consolidation.md#phase-3-acceptance-cases)
for delivery and proof limits.

Terms used below:

- **Non-bot pull request:** a pull request whose author is outside the bot
  allow-list of RFC-0008 REQ-BLD-055 (`.github/bot-authors.json`).
- **Body checks:** the `pr.yml` jobs that read the body or title, listed in
  REQ-DLV-013.
- **Shared parser:** `tools/ci/src/pr-body.ts` (REQ-DLV-010).
- **Governed path:** a path on the list of Design, "Pull request
  contract".
- **Gate:** a hook or CI job keyed in `agents/gate-modes.json`.

### Pull request body

| ID | Requirement (EARS) |
| --- | --- |
| REQ-DLV-001 | When a non-bot pull request is opened or edited against `main`, the shared parser shall read its six standard sections only from level-2 headings whose text is exactly `Summary`, `Test changes`, `Review after`, `Evidence`, `Doc review` or `Compliance review` (letter case ignored) and its `Depends on:` and `Agent-Session:` fields only from plain lines that are not heading lines, in any section, outside fenced blocks, so a heading with other text, such as `## Review after (old -> new)`, `## Test changes:` or `### Evidence`, opens no section (D65ce-019, D65ce-020); if a heading the body requires (Design, "Pull request contract") is missing, then `npm run pr:preflight` and the `pr.yml` job that needs it shall exit non-zero, name the heading with any near match (REQ-DLV-011) and instruct the author to write the exact heading line (D40ff-008). Target v0.0. [example] |
| REQ-DLV-002 | When a non-bot pull request is opened or edited, the body checks shall require substantive text other than `None` or `N/A` under `## Summary` and `## Evidence`, text (`None` allowed) under `## Test changes` and `## Review after`, and, under `## Test changes`, one line for each item that `features-diff`, `test-integrity` or `red-first` flags, naming the item (the ID of each `docs/features.json` feature removed or whose `requirements` or `tests` changed, or `docs/features.json` when the file is deleted; an edited test's file path or full name; a new requirement test's ID, name or file) and giving a reason of at least five characters that is no placeholder (RFC-0015 REQ-PRC-003, RFC-0008 REQ-BLD-043 to 048); if a section is empty or an item lacks its line or its reason, then the check that owns the rule shall exit non-zero, name the section or item and instruct the author to add the text or the line with its reason (D40ff-008). Target v0.0. [example] |
| REQ-DLV-003 | When a pull request changes a Markdown file that RFC-0005 REQ-HRN-016 does not exempt as generated and that is not a release-tool pull request's `CHANGELOG.md`, `ci:doc-review` shall require one entry naming that file’s repository path with the verdict `pass` or `fixed`, accepting a list entry or table row under `## Doc review` or a complete `FILE:`/`VERDICT:` block anywhere in the body under [Pull request contract](#pull-request-contract) (RFC-0005 REQ-HRN-016, D7141-021); if the entry is missing or its verdict is `needs-author`, then the check shall exit non-zero, name the file and instruct the author to run `agents/prompts/doc-reviewer.md` independently and record its verdict there (D40ff-008). Target v0.0. [example] |
| REQ-DLV-004 | When a non-bot pull request changes a file on a governed path, `ci:doc-review` shall require under `## Compliance review` at least one verdict block, a run of non-blank lines holding `VERDICT: pass` alone on its line, a `TARGET:` line and an `AUTHORITIES:` line, and no block with another verdict (RFC-0015 REQ-PRC-026, RFC-0005 REQ-HRN-278, D40ff-010); if no such block exists or any block holds `fail` or `needs-author`, then the check shall exit non-zero, name the governed files and instruct the author to run `agents/prompts/compliance-verifier.md` independently, fix every blocking finding and record its passing block (D40ff-008). Target v0.0. [example] |
| REQ-DLV-005 | When an agent prepares a pull request, it shall follow “Pull request contract” to review, check and submit the title and body and, if `pr.yml` fails on either, correct each failed field and repeat the applicable checks before resubmitting while the session commander counts one process failure per failed run under RFC-0015 REQ-PRC-025 (D65ce-022, D2882-044, D40ff-008). Target v0.0. [example] |
| REQ-DLV-006 | The pull request template (`.github/PULL_REQUEST_TEMPLATE.md`) shall carry the six standard headings of REQ-DLV-001 as exact level-2 lines, the `Depends on:` and `Agent-Session:` lines and a link to this RFC's "Pull request contract", and authors shall start each body file from a copy of it (D65ce-019); if the template lacks a heading, either field line or the link, then the template check in `tools/repo-check` (RFC-0015 REQ-PRC-005) shall exit non-zero, name the missing item and instruct the author to restore it (D40ff-008). Target v0.0. [example] |
| REQ-DLV-007 | When a PR needs code review, the author shall record the verdict in the body before opening and ensure the independent reviewer’s full verdict is also posted as a comment, keeping document and compliance verdicts in the body under [Pull request contract](#pull-request-contract) (D65ce-022). Target v0.0. [example] |

### Parser and pre-flight

| ID | Requirement (EARS) |
| --- | --- |
| REQ-DLV-010 | The shared parser in `tools/ci/src/pr-body.ts` shall supply the sections, fields and entries to every pull request body check (`ci:pr-metadata`, whose script also serves `ci:pr-provenance`, and `ci:red-first`, `ci:test-integrity`, `ci:features-diff`, `ci:doc-review` and the template check in `tools/repo-check`) (D65ce-020); if a consumer finds a section, field or entry in a body that the module does not find, or misses one the module finds, then a contract test over generated bodies shall fail, name the consumer, the heading or field and the body, and the author shall route that consumer through the module (D40ff-008). Target v0.0. [property] |
| REQ-DLV-011 | If a heading the body requires is missing and a line of the body is its near match (Design, "Pull request contract"), then the check reporting the missing heading shall print `found "<line>"; the heading is "## <Name>"`, quoting the line as written, so the author renames that line (D65ce-020, D40ff-008). Target v0.0. [example] |
| REQ-DLV-012 | The scripts that read pull request bodies from files shall each accept both `--body-file <file>` and `--pr-body-file <file>` (D65ce-020); if both are given with different paths, then the script shall exit 2 and name both flags (D40ff-008). Target v0.0. [example] |
| REQ-DLV-013 | When an author runs `npm run pr:preflight -- --body-file <file> --title <title> [--base <branch>] [--head <branch>] [--range <range>] [--network]` for creation (the default), the command shall require a nonblank title, run CI’s `pr-base`, `pr-title`, `pr-provenance`, `pr-metadata`, `red-first`, `test-integrity`, `features-diff`, `doc-review`, advisory `pr-size` and (only with `--network`) `dependency-gate` over the selected range and report findings or success with the exit and recovery action in “Pre-flight, parser and hook” (D65ce-020, D2882-044, D40ff-008). Target v0.0. [example] [environment] |
| REQ-DLV-014 | If the full pre-flight job list omits any body or title check in `.github/workflows/pr.yml`, including `pr-title` regardless of the edit selected at runtime, then a repository check shall exit non-zero, name the job and instruct the author to add it to `pr:preflight` in the same pull request (D65ce-020, D40ff-008). Target v0.0. [example] |
| REQ-DLV-015 | When an author runs `npm run pr:preflight -- --edit --body-file <file> [--title <title>]` with the range, branch and network options of REQ-DLV-013 available, the command shall apply the same checks, reporting and exit rules except that an absent title option omits only the local `pr-title` check and requires a notice that CI checks the unchanged title (D2882-044). Target v0.0. [example] [environment] |

### Pull request hook

| ID | Requirement (EARS) |
| --- | --- |
| REQ-DLV-020 | When an agent creates or edits a PR through `gh`, the `pr-preflight` hook shall enforce [Title checks](#title-checks) on every verified surface, denying invalid inputs with the failing checks and correction to retry (D65ce-021, D2882-044). Target v0.0. [example] [environment] |
| REQ-DLV-021 | If the `pr-preflight` hook meets an internal error (the pre-flight crashes, times out or cannot load a Node module), then it shall allow the command and print one warning naming the error and stating that `pr.yml` still checks the body and title, since CI stays authoritative (D65ce-021, D40ff-008). Target v0.0. [example] [environment] |
| REQ-DLV-022 | The supported harnesses shall restrict GitHub MCP pull request creation and editing as specified in [Hook](#hook), preserving permitted operations (D65ce-021). Target v0.0. [example] [environment] |
| REQ-DLV-023 | Where an RFC-0014 probe confirms Antigravity reach for a surface and operation, its binding shall enforce that operation through the native denial response in [Hook](#hook), with independent effect verification before credit. Target v0.0. [example] [environment] |

### Merge path

| ID | Requirement (EARS) |
| --- | --- |
| REQ-DLV-030 | When a maintainer requests `/merge`, the read-only authorization step shall check every listed dependency using the shared parser and [merge conditions](#merging), blocking unresolved prerequisites before the privileged job (Df9cf-019). Target v0.0. [example] [environment] |
| REQ-DLV-031 | The repository shall land each pull request on `main` as one squash commit (D7141-103) through `merge.yml` (`/merge`), the CLI path or GitHub web with `COMMIT_MESSAGES`, carrying RFC-0007's attestations (D40ff-002, D40ff-009, D717a-012), and when the merge completes, the merging agent shall run `npm run attest -- check-commit <sha> --author-login <login>` and watch the post-merge `ci.yml` run on `main` to completion (RFC-0007 REQ-HRN-102); if either fails, then the merging agent shall follow RFC-0007's "Failure recovery" or open a fix-forward pull request at once and report the failure to its delegating agent (D40ff-008). Target v0.0. [example] [environment] |
| REQ-DLV-032 | When an agent merges by the CLI path, it shall pass `gh pr merge --match-head-commit <sha>` with the `head:` SHA that `attest squash-body` printed, after checking that this SHA is the head its reviews and required checks judged (D7141-016); if GitHub refuses the merge because the head moved, or the SHAs differ, then the agent shall stop, wait for the required checks and reviews of the new head and rebuild the squash body before merging again (D40ff-008). Target v0.0. [example] [environment] |

### Worktrees and branches

| ID | Requirement (EARS) |
| --- | --- |
| REQ-DLV-040 | When an editing mission starts, the owner shall apply REQ-PRC-121 and [create](#worktree-and-branch-lifecycle) its dedicated worktree and branch from fresh `origin/main`, targeting `main` for the PR. Target v0.0. [example] |
| REQ-DLV-041 | When checking completion, the maintainer shall classify a mission under the [done test](#worktree-and-branch-lifecycle), preserving unresolved work with the reason (D65ce-030, Df9cf-025). Target v0.0. [example] [environment] |
| REQ-DLV-042 | When preparing to remove a completed worktree, the remover shall first copy every file that `git status --porcelain -uall` lists as untracked, together with its `.scratch/` directory (every file under it that `git status --porcelain -uall --ignored` lists included), and its test-first log (`viewsesh/test-first.jsonl` under the worktree's git directory, RFC-0005 REQ-HRN-064) to the main checkout's `.scratch/worktree-archive/<name>/`, and save its uncommitted changes there as a patch file (D65ce-031); if a copy or the patch fails, then that worktree's removal shall stop, and the remover shall report the worktree and the failing step (D40ff-008). Target v0.0. [example] [environment] |
| REQ-DLV-043 | When an eligible worktree’s archive has been verified, the remover shall apply the [removal sequence](#worktree-and-branch-lifecycle), restricting forced branch deletion to an exact merged head match (D65ce-031). Target v0.0. [example] [environment] |
| REQ-DLV-044 | When retiring a worktree, the remover shall apply the owner, successor and locking conditions in [Worktree and branch lifecycle](#worktree-and-branch-lifecycle), leaving an active mission with its owner (D65ce-032). Target v0.0. [example] [environment] |

### Maintenance schedule

| ID | Requirement (EARS) |
| --- | --- |
| REQ-DLV-050 | The repository shall perform the local and CI passes of [Scheduled maintenance](#scheduled-maintenance) at their specified cadences and target versions (D65ce-030, D65ce-049). Target v0.0. [example] [environment] |
| REQ-DLV-051 | When the tested daily local removal job holds the common Git lock, it shall remove only the [automatic class](#worktree-and-branch-lifecycle) and report all other cases (Df9cf-020). Target v0.0. [example] [environment] |
| REQ-DLV-053 | When weekly maintenance runs, the report job shall apply the queue checks and issue permissions in [Scheduled maintenance](#scheduled-maintenance), leaving removal to eligible local runs. Target v0.0. [example] [environment] |
| REQ-DLV-054 | When preparing an audit, the session commander shall verify independence before assigning an unconflicted auditor under [Independent audit](#independent-audit). Target v0.0. [example] |
| REQ-DLV-055 | When auditing passing features, the auditor shall exercise each applicable feature in its operating environment and record each disposition under [Independent audit](#independent-audit). Target v0.0. [example] [environment] |
| REQ-DLV-056 | If an operational audit fails, then the session commander shall return the affected feature to `failing` and open or update its repair issue with the owner and retest (D65ce-044). Target v0.0. [example] |

### Rollout and gate modes

| ID | Requirement (EARS) |
| --- | --- |
| REQ-DLV-060 | When a PR records a decision that changes obligations, the author shall account for every affected artifact under [Decision rollout](#decision-rollout) with an owner and a delivery PR or versioned issue (D2882-020, Df9cf-050). Target v0.0. [example] |
| REQ-DLV-061 | When changing a gate mode, the owner shall follow [Gate modes](#gate-modes), including its evidence, decision, deadline and failure actions (D65ce-029, Df9cf-026). Target v0.0. [example] [environment] |
| REQ-DLV-062 | If a `Gate decision due` issue passes its due date, then the session commander shall, at the first prompt turn whose session context reports it, decide the gate under the commander's delegation or raise an RFI to the commander with a suggested answer, and record the outcome in the issue, so no gate stays in `observe` past its due date without a recorded decision (D65ce-029, D7141-152, D40ff-008). Target v0.0. [example] |
| REQ-DLV-063 | When a change retires a stateful hook, its owner shall account for each state path and verify migration or removal under [Decision rollout](#decision-rollout). Target v0.0. [example] [environment] |
| REQ-DLV-064 | When a change names a job, workflow or check, its owner shall test the actual configuration under [Decision rollout](#decision-rollout) (Df9cf-026). Target v0.0. [example] |

### API review

| ID | Requirement (EARS) |
| --- | --- |
| REQ-DLV-070 | Where the automated pull request review through the Anthropic API runs (D65ce-024), it shall send the model only the pull request's title and body, its issue comments and review comments other than its own, the paths of its changed files (never a diff or file content), and `agents/skills/pr-ship/SKILL.md` and this RFC's "Pull request contract" section, both read from `main`; if the assembled input is estimated above its input cap (Design, "Automated API review"), then the run shall skip the API call and record a notice naming the estimate and the cap in its comment and its job summary (D40ff-008). Target v0.0. [example] [environment] |
| REQ-DLV-071 | Where advisory review is enabled and authorized, the privileged job shall use only trusted `main` code, scoped permissions and the existing federation rule under [Automated API review](#automated-api-review) (Df9cf-021). Target v0.0. [example] [environment] |
| REQ-DLV-072 | The API review shall post one advisory comment per pull request, updated in place for each reviewed head SHA, and shall stay outside the required checks of the `main` ruleset (D65ce-024); if the ruleset lists the review's job as required, then `npm run repo:settings -- --check` shall fail, name it and instruct the maintainer to remove it from the ruleset's required checks with `npm run repo:settings` (D40ff-008). Target v0.0. [example] [environment] |
| REQ-DLV-073 | The API review job shall record each run’s input, cache-write, cache-read and output tokens, the model ID and its cost at the published prices in its comment and its job summary, and this RFC shall record the measured per-pull-request figures and a monthly estimate from the first live runs (D65ce-024); if the response lacks a usage figure, then the job shall record that figure as unknown, name the missing field in its job summary and still post its findings (D40ff-008). Target v0.0. [example] [environment] |
| REQ-DLV-074 | If pricing is missing, funds are exhausted, a control is exceeded, or authorization or execution fails, then the advisory job shall apply the stop, report and recovery rules in [Automated API review](#automated-api-review) (Df9cf-028, Df9cf-030). Target v0.0. [example] [environment] |
| REQ-DLV-075 | The API review shall pass pull request text to the model only inside delimited data blocks that its system prompt names as data (D7141-029), give the model no tools, and post the model's reply as plain text in which no link, image, `@` mention or issue reference renders (D65ce-024); if pull request text holds a data block's closing delimiter, or the reply holds a backtick run that would close the comment's code fence, then the job shall escape the delimiter or lengthen the fence before the call or the post (D40ff-008). Target v0.0. [property] |
| REQ-DLV-076 | When an API review is requested, the read-only job shall verify the event, authority, repository, PR and head under [Automated API review](#automated-api-review) before any privileged job starts, skipping unauthorized work before exchange or comment (Df9cf-028). Target v0.0. [example] [environment] |

### Definition of Done requirement

| ID | Requirement (EARS) |
| --- | --- |
| REQ-DLV-080 | The repository guide’s step 6 shall name `pr-ship`, `npm run pr:preflight` and `.github/PULL_REQUEST_TEMPLATE.md` and link to the [Definition of Done](#definition-of-done) (D65ce-023). Target v0.0. [example] |
| REQ-DLV-081 | When a PR touches the [environment paths](#pull-request-contract), `ci:pr-metadata` shall require the shared parser to return a nonempty `## Environment evidence` section or fail with the affected path and repair action (D65ce-038). Target v0.0. [example] [environment] |
| REQ-DLV-082 | When delivering a change, the mission owner shall verify the applicable steps in [Definition of Done](#definition-of-done) and report incomplete steps with the owner and next action. Target v0.0. [example] |

## Design

### Lifecycle and terms

The commander asked, answering RFI 65ce-7-2 of
[research 65ce-7](../docs/research/65ce-7-pr-process.md), for the formal
word for "document it, test it, ship it". This RFC answers with three
terms, its own design choice (review after):

- **Software development life cycle (SDLC):** the whole cycle a change
  goes through, from requirement to retirement of its worktree, in the
  stages below.
- **Definition of Done:** the per-change list of gates a change passes
  before it counts as done ("Definition of Done" below).
- **Delivery pipeline (CI/CD):** the automated path from a merge on `main`
  to a published release ([RFC-0008](0008-repository-build-release.md),
  "Versions and releases").

| Stage | What happens | Governing RFC and requirements |
| --- | --- | --- |
| Requirement | A `REQ-<AREA>-<NNN>` in an RFC or issue | [RFC-0000](0000-rfc-process.md); RFC-0015 REQ-PRC-012, 015 |
| Test | A failing requirement-named test, committed first | RFC-0005 REQ-HRN-061 to 065; RFC-0008 REQ-BLD-043 to 048 |
| Implement | Code until the test passes, in the mission's own worktree | REQ-DLV-040; RFC-0015 REQ-PRC-016, 017, 019 |
| Verify | `npm run check` locally, planned `npm run verify`, Linux CI | RFC-0008 REQ-BLD-030, 110. RFC-0005 REQ-HRN-060. RFC-0015 REQ-PRC-014. |
| Review | Doc, compliance and code reviewers. Advisory API review after opening, if authorized. | RFC-0015 REQ-PRC-009 to 011, 026, 120. REQ-DLV-003, 004, 007, 070 to 076. |
| Open or edit | Body from the template, pre-flight, hook, `gh pr create` or `gh pr edit` | REQ-DLV-001 to 006, 010 to 015, 020 to 023 |
| Merge | Squash merge with attestation | REQ-DLV-030 to 032; RFC-0015 REQ-PRC-013; RFC-0007 REQ-HRN-102, 104; RFC-0008 REQ-BLD-134 to 136 |
| Release | The delivery pipeline | RFC-0008 "Versions and releases"; [RFC-0010](0010-updates.md); [RFC-0021](0021-developer-experience-and-releases.md) |
| Maintain | Worktree and branch retirement, scheduled maintenance, independent audit, decision rollout and gate modes | REQ-DLV-040 to 044, 050, 051, 053 to 056, 060 to 064 |

### Boundaries with other RFCs

| Document | Owns | This RFC |
| --- | --- | --- |
| [RFC-0000](0000-rfc-process.md) | RFC lifecycle, EARS, traceability | Uses |
| [RFC-0005](0005-agent-harness.md) | Harness artifacts, hooks, skills, `agents/gate-modes.json` and "Gate decisions" | Defines the operation and gate policy. Planned RFC-0035 owns hook behavior and native cases. |
| [RFC-0007](0007-agent-attestation.md) | Trailers, `attest squash-body`, `attest check-commit`, the `Depends on:` and `Agent-Session:` grammar (REQ-HRN-104) | Specifies where the parser looks for the two fields. |
| [RFC-0008](0008-repository-build-release.md) | Workflow inventory, script contract, rulesets, `merge.yml`, releases | Names new jobs and scripts; RFC-0008 lists them |
| [RFC-0014](0014-harness-evaluation.md) | Harness evaluation and probes | The Antigravity probe of REQ-DLV-023 |
| [RFC-0015](0015-agentic-development.md) | Review gates, risk tiers, delegation, progress, handoffs and worktree isolation | Defines the PR body grammar, merge path and worktree lifecycle. REQ-PRC-001 to 005 stay frozen. REQ-PRC-121 governs isolation. |
| [RFC-0017](0017-harness-engineering.md) and per-harness RFCs including [RFC-0023](0023-harness-codex.md#hooks) | Native wiring and proof on each surface | Refer to the shared hook contract of REQ-DLV-020 to 023 |
| [RFC-0021](0021-developer-experience-and-releases.md) | Developer experience, development builds and releases | The delivery pipeline after merge |

### Pull request contract

This section defines the PR body grammar for the template, `AGENTS.md`
step 6, `pr-ship` and the inactive API review. The comparison below
starts from `8a736cd`. The shared parser shipped in #341 (S7). The
conditional environment section is required under REQ-DLV-081.
Implementation and proof remain open under #200.

**Order.** Run each required review and record all doc-review and
compliance verdicts in the body file before opening the PR. Include
any required code verdict there too. Pass
`npm run pr:preflight` on the same title and file used for
`gh pr create --title <title> --body-file <file>` (REQ-DLV-005). Post
the code-review verdict as a comment (REQ-DLV-007), watch the checks
(RFC-0015 REQ-PRC-014) and follow [Title checks](#title-checks) for
corrections. Reviewers return verdict blocks for the author to paste.
If a required verdict appeared only in a comment, record the missed
review step as a process failure. The author corrects the body and
repeats the checks. Keep the failure visible after recovery.

**Environment evidence (REQ-DLV-081).** For changes under
`tools/harness-eval/`, `tools/agent-hooks/`, `.github/workflows/`,
`agents/` or generated harness trees, and for `lefthook.yml`, provide
`## Environment evidence`. Include the actual command, revision,
surface, exit status and a safe log line, or a named issue, owner and
retest before promotion. Missing or empty evidence fails metadata
validation. The author supplies the section and repeats preflight.
Keep an unproved feature failing. Apply REQ-HRN-070 to 073 to claims
of implementation. Extend the shared parser for this conditional
section alongside its six existing headings (#236, D65ce-038, S10).
REQ-DLV-081 owns missing and near-match diagnostics for this heading.
Apply REQ-DLV-001 and 011 to the six standard headings. For a near
match show the expected literal heading and request a correction.

**Skeleton.** Start from `.github/PULL_REQUEST_TEMPLATE.md` (REQ-DLV-006).
Its extra headings (`## Requirements`, `## Tests`, `## AI assistance`,
`## Checklist`) may stay. This synthetic example shows the six standard
sections for a PR outside the environment paths.

```markdown
## Summary

Adds the near-match message to the PR-body parser.

Depends on: none
Agent-Session: 00000000-0000-4000-8000-000000000000

## Test changes

- F-DLV-010: requirements list gains REQ-DLV-011 for the new message

## Review after

None

## Evidence

- `npm run check`: pass locally; CI run linked after opening

## Doc review

- rfcs/0016-change-delivery-lifecycle.md: pass

## Compliance review

VERDICT: pass
TARGET: this pull request at its head commit
AUTHORITIES: RFC-0016, RFC-0015 REQ-PRC-026
```

**Headings.** A section is the lines after its level-2 heading up to the
next level-1 or level-2 heading; HTML comments are removed first, so the
template's comments count as empty. Heading text matches with letter case
ignored and nothing else added (REQ-DLV-001).

| Heading | Required | Content rule | Checked by |
| --- | --- | --- | --- |
| `## Summary` | always | Substantive text; `None` or `N/A` alone fails; the field lines do not count as content | `pr-metadata` |
| `## Test changes` | always | Text or `None`; one line per flagged item with the item and a reason (below) | `pr-metadata`, `red-first`, `test-integrity`, `features-diff` |
| `## Review after` | always | Each governed change `old -> new`, or `None` | `pr-metadata` |
| `## Evidence` | always | Substantive text: local results, CI links, synthetic screenshots | `pr-metadata` |
| `## Environment evidence` | an environment path changed | A verified execution or explicit follow-up | Planned `pr-metadata` check |
| `## Doc review` | a non-exempt `.md` file changed | One entry per such file. The parser also accepts complete verdict blocks elsewhere in the body. | `doc-review` |
| `## Compliance review` | a governed path changed | A passing verdict block (below) | `doc-review` |

Bots on the allow-list of RFC-0008 REQ-BLD-055 are exempt as RFC-0015's
"Pull request metadata and bot exemptions" says.

**Fields.** The grammar of `Depends on:` and `Agent-Session:` has one
home:
[RFC-0007, "Pull request provenance metadata"](0007-agent-attestation.md#pull-request-provenance-metadata)
(REQ-HRN-104), which RFC-0015 REQ-PRC-001 and 002 link. The parser adds
only where it finds them: a field line may stand in any section, is never
a heading line or inside a fenced block, and does not count as `## Summary`
content.

**Test changes entries.** One line per flagged item, naming it and giving
a reason of at least five characters that is no placeholder (`none`,
`n/a`, `na`, `tbd`, `todo` or dashes), for example
`- tools/ci/test/pr-body.test.ts: split one case into two`. The items:

- `features-diff` (RFC-0008 REQ-BLD-048): each `docs/features.json`
  feature removed or whose `requirements` or `tests` changed, by its ID as
  a whole token (`F-UI-010`), or `docs/features.json` when the file is
  deleted.
- `test-integrity` (RFC-0008 REQ-BLD-045 to 047): each test changed after
  it passed, each lowered assertion count and each `.only`, `.skip` or
  `todo` added, by file path or full test name.
- `red-first` (RFC-0008 REQ-BLD-043, 128): each new requirement test that
  did not fail first, by requirement ID, test name or file.

**Doc review entries.** One entry per changed non-generated Markdown file,
naming its repository path and the verdict `pass` or `fixed`;
`needs-author` fails. The canonical form is a list line under
`## Doc review`, `- <path>: <verdict>`. The code at `8a736cd` accepts
exactly these forms (verdict words in any letter case; a later entry for
the same path replaces an earlier one). Use a complete verdict word.
A list or block may give an explanation separated from the verdict by
whitespace or closing punctuation. A compound word such as
`pass-pending` carries no passing verdict.

- **Entry line**, under `## Doc review`: an optional marker (`-`, `*`,
  `+`, a number with `.` or `)`, or none); the path, a run of `A-Z`,
  `a-z`, `0-9`, `_`, `.`, `/` and `-` ending in `.md`, optionally in
  backticks; a separator, one of `:`, `-`, `->`, `(`, an en dash or an em
  dash (U+2013, U+2014); an optional `VERDICT:`; and the verdict,
  optionally in backticks.
- **Table row**, under `## Doc review`: `| <path> | <verdict> |`, with the
  same path and verdict forms and an optional `VERDICT:` before the
  verdict.
- **`doc-reviewer.md` block**, anywhere in the body: a line starting
  `FILE: <path>` (quotes and backticks stripped) and a line starting
  `VERDICT: <verdict>`, in either order, at most six lines apart with no
  blank line or fence marker between.

**Compliance block.** Under `## Compliance review`, a block is a run of
non-blank lines that ends at a blank line, a fence line or, outside a
fence, a heading line. Fence lines only delimit blocks, so a block pasted
inside a fenced code block counts. A block counts when it holds a line
that is `VERDICT: pass`, `VERDICT: fail` or `VERDICT: needs-author` and
nothing more, a `TARGET: <text>` line and an `AUTHORITIES: <text>` line. A
block with another `VERDICT:` form (such as `VERDICT: pass (round 2)`), a
`FILE:` line or a `CHANGE:` line belongs to another prompt and is ignored.
The check passes with at least one counted `pass` block and no counted
block of another verdict (REQ-DLV-004).

**Governed paths.** Apply REQ-DLV-004 and RFC-0015 REQ-PRC-026 and
REQ-PRC-120 (S3) to files under `rfcs/`, `agents/`, `.claude/`, `.cursor/`,
`.agents/` and `.codex/`, plus `docs/decisions.md`,
`docs/design-principles.md` and every file named `AGENTS.md` or
`CLAUDE.md`. Include removals and moves out of `.codex/`.
Compliance review of code implementing an RFC requirement remains a
reviewer duty under RFC-0015 REQ-PRC-009. CI checks the governed paths.

**Near match.** For a missing required heading, a near match is a line
outside fenced blocks that, after one leading `-` or `+` list marker,
every `#`, `*` and `:` and any parenthetical are removed and letter case
is ignored, starts with the heading's name or lies within two edits of it:
`## Review after (old -> new)`, `## Test changes:`, `**Evidence**`,
`### Doc reviews` and `- Evidence: CI green` are near matches
(REQ-DLV-011).

**Title and base.** The title is a Conventional Commits subject with one
of the types `feat`, `fix`, `docs`, `test`, `chore`, `build`, `ci`,
`perf`, `refactor`, `revert` and `style` (RFC-0008 REQ-BLD-052). Target
`main` (RFC-0015 REQ-PRC-004). See [Title checks](#title-checks).

**Drift settled here.** Research 65ce-7, section 5, and this RFC's reading
of the code at `8a736cd`:

| Item | Code or text at `8a736cd` | Settled |
| --- | --- | --- |
| Heading grammar | `pr-metadata` matches the bare words at any heading level; `red-first` and `features-diff` also accept a trailing colon; `test-integrity` also accepts an inline `Test changes:` line; `doc-review` accepts plural `Doc reviews` and `Compliance reviews` | The shared parser reads level-2 headings with the exact names; every other form is a near match (REQ-DLV-001, 010, 011) |
| "Review after" wording | `AGENTS.md` step 6, `pr-ship` and `agents/prompts/rfc-writer.md` write `"Review after" (old -> new)` | The heading is `## Review after`; `old -> new` is its content ("Changes other documents need") |
| Governed paths | RFC-0005 REQ-HRN-278 and the template list fewer paths than REQ-PRC-026 and the code; `AGENTS.md` and the verifier prompt add "applicable code" | One list above; "applicable code" stays a reviewer duty (REQ-PRC-009) |
| Body-file flag | `--body-file` in `pr-metadata` and `doc-review`; `--pr-body-file` in `red-first`, `test-integrity`, `features-diff` and `dependency-gate` | Both spellings everywhere (REQ-DLV-012) |
| Verdict location | The body for doc and compliance; `/delegate` and `code-reviewer.md` post comments | D65ce-022 kept: body before opening; only code review as a comment (REQ-DLV-005, 007) |
| Reasons in Test changes | Only `red-first` checks a reason; `features-diff` and `test-integrity` check the name, though their messages ask for a reason | Every entry names its item and a reason (REQ-DLV-002) |
| `Agent-Session:` wording | RFC-0007 said "at least 16 non-whitespace characters"; RFC-0015 and the code allow only `[A-Za-z0-9._-]` | REQ-HRN-104 stays the one grammar, and RFC-0007 records the code's character set |
| CI table and script contract | RFC-0008's `pr.yml` row omits `pr-base`, `pr-metadata` and `pr-size`; its `check` row lists `lint:md`, which `package.json` `check` does not run; it names a `ci:trailers` script that `package.json` lacks | RFC-0008 amendment ("Changes other documents need") |
| CLI merge | RFC-0007 shows `--match-head-commit`; `AGENTS.md` step 7, RFC-0008 "Branches and merging" and `pr-ship` omit it | REQ-DLV-032; those three gain it |
| Duplicated parsing | The heading list in `pr-metadata.ts` and `codeowners.ts`, the verdict headings twice in `pr-review-check.ts`, HTML-comment stripping five times | One module (REQ-DLV-010) |
| One defect, two jobs | A bad `Depends on:` fails both `pr-provenance` (REQ-HRN-104) and `pr-metadata` (REQ-PRC-001) | Kept: two requirements; `pr:preflight` prints both under their jobs |
| Template verdict hint | The template's doc review comment lists `needs-author` beside `pass` and `fixed` | `needs-author` fails; the template names `pass` or `fixed` |
| Reference merge row | `docs/engineering/agentic-development.md` cites a superseded requirement | Fixed in that file ("Changes other documents need") |

### Pre-flight, parser and hook

**Parser.** `tools/ci/src/pr-body.ts` exports one parse of a body:
HTML comments removed, fenced blocks tracked, sections keyed by canonical
heading, the two fields with every occurrence, Test changes lines, doc
review entries, compliance blocks and near matches. Each consumer keeps its
own rule and message and asks the module for the parts. The contract test
of REQ-DLV-010 generates bodies from heading variants (level, case,
trailing text, colon, plural, inline form, fence placement, comments) and
fails when any consumer's reading differs from the module's.
Include plain field lines, mixed fences and the template reader. An
inner fence shorter than the opening fence cannot terminate the block.
Identify rejected review lines and incomplete compliance blocks in
the output. Continue applying RFC-0015 REQ-PRC-120 to removed or moved
Codex files.

**Pre-flight.** `npm run pr:preflight` (`tools/ci/src/pr-preflight.ts`)
replaces the untracked `dogfood-pr.sh` of session 717a (research 65ce-7,
section 4.4). Its range defaults to `origin/<base>...<head>`, where
`<base>` is `--base` (default `main`) and `<head>` is `--head` when given,
else `HEAD`. An explicit `--range` overrides both endpoints.
It writes a `pull_request` event file from the body file, any
supplied title, the branch names and the SHAs of the range's two ends.
It treats the author as a non-bot and runs the applicable jobs of
REQ-DLV-013 in `pr.yml`'s order with that event and range, every job even
after another fails. Each job runs `node` on the file that its `ci:*`
script in the root `package.json` names, with no shell and no npm, so CI's
own code runs on every platform. The jobs share one temporary directory,
removed at the end, for the event file and the step summary; `GH_TOKEN`
and `GITHUB_TOKEN` reach only `dependency-gate`, and no job inherits a
`GIT_*` variable (D65ce-043).

Before running jobs, compare their tracked scripts and the enumerated
shared parser, workflow and configuration inputs with the requested
revision. If the comparison fails or an input differs, stop with exit 3
and direct the author to a clean checkout of that revision. This check
covers the inputs listed by `checkCheckout` in
`tools/ci/src/pr-preflight.ts` (S4, S5).
It leaves dependency installation and the complete transitive import
graph to independent build verification. Exercise each CLI through a
linked directory and verify its output as well as its exit code.

When a job fails, the output holds every non-blank line that job printed
(its findings, each naming its requirement and the action or expected
form), each prefixed with the job's name in brackets, then one summary
line, and the exit code is 1:

```text
[<job>] <each non-blank line the job printed, standard error first>
pr:preflight: <n> job(s) failed: <job>, <job>. Fix the PR body, title or branch and re-run npm run pr:preflight.
```

When every job passes, it prints one line and exits 0; without
`--network`, the line names the skipped `dependency-gate`:

```text
pr:preflight: pass (<jobs run>); skipped: dependency-gate (pass --network to run it)
```

`pr-size` is advisory and never fails the run: its `NON-BLOCKING` lines,
and a non-zero exit as `advisory job exited <n>`, go to standard error
under its prefix. Usage errors exit 2 and internal errors (an unknown ref,
a missing `npm` script, a failed start) exit 3, each with its action, as
the other `ci:*` scripts do.

REQ-DLV-014's parity check parses `.github/workflows/pr.yml` with
the YAML dependency pinned by `tools/repo-check` (S6). Walk the
`jobs` mapping and each job's steps in order, except the `pr-ok`
aggregate. This covers quoted keys, flow mappings and aliases. A
malformed workflow, unresolved alias, missing or empty job list, invalid
steps or empty or non-string `run` needs a diagnostic and a repair action.

Compare the script and arguments of explicit `npm run` commands in
the decoded step text with the pre-flight's job list. Accept spaces and
tabs between words. Read `$BASE_SHA`, `$HEAD_SHA` and `$EVENT_PATH` as
placeholders. Keep commands in the form `npm run <script>` with optional
`-- <args>`. Name the job and the fix for a missing job, mismatched
arguments or an unsupported command. The check reads literal commands.
Review dynamically constructed commands separately.

The comparison runs as a unit test of
`tools/ci/test/pr-preflight.test.ts` inside `npm run check`, and on its
own as `npm run pr:preflight -- --check-parity`.

#### Title checks

D2882-044 requires a title on creation and lets authors leave it alone
on edits. The offline approach, `--edit` flag and handling of repeated
title options are design choices for review after (#314). The shipped
command requires a title for all body checks (S7). Treat `gh pr new`
as `gh pr create` (S8).

| `gh pr` operation | Local check | Result |
| --- | --- | --- |
| Create with a body file and title | Run REQ-DLV-013 with both | Allow on success |
| Create with no title option | Stop before running jobs | Deny and request `--title <title>` |
| Create or edit with a title option missing its value, empty or all whitespace | Treat as a usage error, even with no body | Deny and request a nonblank subject |
| Edit a body file and supply a title | Run REQ-DLV-015 with both | Require both to pass |
| Edit a body file and omit the title | Run REQ-DLV-015 without `--title` | Allow on success, list the skipped title check |
| Edit the title without a body | Run `npm run ci:pr-title -- --title <title>` | Require a valid subject |
| Edit the base without a body | Leave base validation to CI under REQ-PRC-004 | Apply the title check only if supplied |
| Edit none of these fields, such as adding a label | Leave the title, body and base alone | Allow through this hook |

Check the inputs before starting a job. Report each missing input.
Require a file on creation and on every body change, including an
attachment (`--attach`, S8). Deny inline bodies (`--body`, `-b`), standard
input (`-F -`), `--fill` variants and missing required files. Ask the
author to save the body and retry with `--body-file <file>`.

Derive `--edit` only from `gh pr edit`. Recognize separate and attached
title values (`--title=value`, `-tvalue`, `-t=value`). If a title option
occurs twice, even across spellings, deny and ask the author to pass one
nonblank title. Pass the value as a single argument without shell
interpolation, even if it repeats the current title. Use the same
`ci:pr-title` validator as CI.

For body files, forward `--base` (`-B`) and `--head` (`-H`) when supplied.
Use the selected range under REQ-DLV-013 even from another checkout.
A base change alone still goes to `pr-base` in CI, which requires
`main`. Preserve the full job list for the parity comparison
(REQ-DLV-014).

Only for a body edit with no title option, leave the title out of the
local event. Avoid a lookup, placeholder title or general skip option.
Keep every other job under its usual conditions, including the branch
checks. On success or failure report
`skipped: pr-title (unchanged, checked by CI)` separately from jobs run.

A missing required or explicitly blank title exits 2 in pre-flight.
Validation findings (exit 1) and usage errors (exit 2) block the
operation. Name each failed check, show the corrected command and have
the author rerun it before retrying `gh`. Only an internal error (exit 3,
crash or timeout) takes the warning path of REQ-DLV-021.
CI still runs `pr-title` on the event title, including on `edited`.
A failure blocks `pr-ok` until the author repairs the title
(REQ-DLV-005, RFC-0008 REQ-BLD-052, 053).

#### Hook

Planned RFC-0035 owns the `pr-preflight` command, native input, output
and failure tests under D2432-006. Use one implementation under
`tools/agent-hooks/src/pr-preflight/`. Verify Claude Code `PreToolUse`
on `Bash`, Cursor agent CLI 2.x shell operations, both Antigravity
surfaces and Codex CLI and Desktop separately. Record the build,
actual event, payload and Git object format. Where reach is missing,
retain CI and report the risk and retest in RFC-0004 and RFC-0014.

For Antigravity, first prove invocation on `run_command` and each
MCP operation independently (#310). Then prove an invalid input
returns exit-0 JSON denial with a reason, prevents the operation and
preserves a benign control. Verify actual effects separately on App
and CLI. A successful probe alone leaves enforcement unproved.

The hook reads the command line and any named body file and applies
[Title checks](#title-checks). Ship in `enforce` after the reach check
in [Gate modes](#gate-modes).

**One path.** The deny rules of REQ-DLV-022 name the pull request create
and edit tools of the GitHub MCP server configured as `github`
(`create_pull_request` and `update_pull_request` in the GitHub MCP server's
tool list; the implementing mission confirms the names against the server
it pins). Preserve reads and merge operations. If the rule is absent
or ineffective, fail the applicable check, identify the operation and
surface, restore the supported binding and repeat the denial and
control. Keep CI authoritative. Df9cf-029 allowed only 65ce-12-5 to
propose observation. D65ce-021 remains the intended gate.

### Merging

Merging follows RFC-0015 REQ-PRC-013's preconditions: `ci-ok`, `pr-ok` and
CodeQL green, every required verdict recorded and passing, the code-review
comment posted, review threads resolved (the ruleset enforces it) and no
open `Depends on:` pull request. Agents merge when it makes sense
(D7141-087), by squash only (D7141-103), on one of the three paths of
[RFC-0007, "Squash merges"](0007-agent-attestation.md#squash-merges):

| Path | Trigger | Head check | Afterwards |
| --- | --- | --- | --- |
| `merge.yml` | `/merge` comment by a maintainer | `authorize` reads live checks on `head.sha`; `merge` compares `squash-body`'s `head:`; the `Depends on:` check (REQ-DLV-030) | `attest check-commit` on the squash SHA; the post-merge `ci.yml` run (REQ-DLV-031) |
| CLI | `attest squash-body`, then `gh pr merge --squash --author-email --match-head-commit` | `--match-head-commit` (REQ-DLV-032) | as above |
| GitHub web | one-click squash with `COMMIT_MESSAGES` | the person merging | as above |

For REQ-DLV-030, ignore status notes. Verify an actual merged result
for each PR. An open, closed-unmerged, malformed or unverifiable
dependency stops authorization. The separate secret-free report names
the unresolved items and corrective action. The author resolves or
justifiably removes each dependency, repeats review and checks for any
changed input and requests `/merge` again. Recheck the live head
before merge. A clean PR can still produce a failed squash. Follow
[RFC-0007 recovery](0007-agent-attestation.md#failure-recovery).

`delete_branch_on_merge` removes the head branch on GitHub.
REQ-DLV-043 governs local removal.

### Worktree and branch lifecycle

A worktree separates edits. It shares Git storage. For test isolation
use [RFC-0008](0008-repository-build-release.md#protecting-git-state).
Apply the following M1 checks before retirement (S2, S9).
[Issue #236](https://github.com/nobul-tech/viewsesh/issues/236) records
the 65ce-21 completion tests and 65ce-17 rollout findings (S14).

1. **Create.** Fetch `origin`, then use `git worktree add -b` with the
   mission branch, a dedicated path and `origin/main` (REQ-PRC-121).
   Use `.scratch/worktrees/<mission>` or the assigned isolated path.
   Run `npm ci` and the baseline checks. On collision stop immediately,
   preserve the files and report to the delegating agent.
2. **Done test.** Check the branch tip against the PR head and actual
   merged or closed state. For a spike or abandoned task require a
   decision, evaluation or progress record naming its outcome or
   successor. Df9cf-025 also recognizes a tip with the same tree as a
   merged squash whose parent equals the branch's merge base with
   `main`, or a tip ancestral to a merged PR head. Verify the relevant
   objects and PR identity. A missing ref, a closed dependency or
   ancestry on `main` alone is insufficient. Preserve and report any
   unresolved case. Classification alone grants no deletion authority.
3. **Eligibility.** The owner initiates retirement after completion.
   Any agent may retire a finished mission during another session.
   Preserve active work. Preserve tracked edits unless a decision or
   record identifies their successor. Keep both older RFC-0016 refs
   until independent preservation checks pass (D2882-006). Respect
   narrower instructions and report holds.
4. **Archive.** Under the common Git lock, copy all untracked files
   from `git status --porcelain -uall`, all scratch including ignored
   files (check with `--ignored`), the worktree Git directory’s
   `viewsesh/test-first.jsonl` when present, and patches covering
   staged, unstaged and binary changes. Use the main checkout’s private
   `.scratch/worktree-archive/<name>/`. Check completeness and recovery
   before removal. Preserve prior archives. On error or concurrent
   change stop, preserve the branch and report the failed step.
5. **Remove.** Recheck eligibility, tip and archive under the lock.
   From outside the worktree run `git worktree remove <absolute path>`.
   Use `--force` only for an eligible, completely archived worktree.
   Prune stale worktree records and remote-tracking refs
   (`git worktree prune`, `git fetch --prune`). Restrict
   `git branch -D` to an exact tip match with a **merged** PR head.
   The two extra done tests never authorize this step. Leave remote
   deletion to `delete_branch_on_merge` or a commander order. On failure
   stop, preserve remaining state and report the command and safe error.

**Automatic class.** After tested tooling ships, the daily local run
may act only on a finished, clean worktree with a merged PR, exact head
match, no untracked files outside scratch, 24 hours of inactivity
including worktree Git state, and successful archival (Df9cf-020).
Use the common Git directory’s `viewsesh/maint/lock` for daily and
manual `maint:worktrees --apply` runs. A held lock skips removal and
reports holder and age. Report a lock older than 24 hours for the
session commander to verify and clear before retry. Report every
other case by mission and branch only. CI reports without deleting.

### Scheduled maintenance

Research 65ce-9 §8 supplies M1 to M12 and items 1 to 15 (S2).
Apply the following amendments before implementation under #202.

- **M2 and M3.** Run `npm run maint:worktrees` in report mode by
  default. Support `--dry-run`, `--json` and `--apply <worktree>`.
  Log UTC and record the last outcome by mission and branch in
  `viewsesh/maint/status.json` in the common Git directory. Report an
  unavailable classification or failed operation there and exit
  nonzero with the reason and correction. Keep the maintenance status
  separate from issue counts and evaluation status. At startup,
  `session-context` reads the last maintenance result offline. Show
  one line with its age and counts of done worktrees and stale local
  branches. Stay silent for a fresh empty result. For unreadable data,
  report a sanitized refresh instruction and continue startup. Verify
  the line on each surface before migrating it under D2432-008.
  REQ-PRC-123 transfers the milestone line alone.
- **M4.** The weekly `maintenance` job in `gates.yml` uses
  `contents: read`, `pull-requests: read`, `actions: read` and
  `issues: write`. Check remote branches without an open PR and PRs
  inactive for seven days or with a closed dependency. Compare the last
  scheduled success of platforms, CodeQL, pins and harness evaluation
  against twice the interval. Use only approved read access for alerts.
  If schedule or alert coverage is unavailable,
  report the missing coverage to the session commander for resolution.
  Open or update one `Repository maintenance due` issue with public
  IDs, action, owner and target version. Close it only on a complete
  empty sweep. On job failure, fail visibly and retry next run.
- **M5.** Daily local `harness:scheduled` runs the worktree pass and
  `repo:settings -- --check`. It refreshes the issue snapshot for
  REQ-PRC-123. On refresh failure retain the last good snapshot, report
  its age or absence and the refresh command, and retry next run.
  Record failed runs in the local log and report overdue runs under
  REQ-HRN-242. Print the corrective command on settings drift.
- **M6.** The maintainer checks the queue, resolves ownership and
  milestone gaps, verifies each dependency before unlinking it,
  archives closed plans and returns unresolved RFIs to the commander.
  Keep the discovery duty with the discovering agent (REQ-PRC-095).
- **M11.** Track ordinary work by version. Retain gate and security
  deadlines, including RFC-0014 outcomes and RFC-0008 failure actions.
  The former REQ-DLV-052 proposal is withdrawn (D65ce-048, D65ce-055).

| Additional maintenance (S10) | Cadence and recovery |
| --- | --- |
| 16. Missing type or milestone, closed blocker | Weekly M4 lists each gap. M6 verifies the item and corrects its links. |
| 17. Missing issue or condensed form | On change, the entry author repairs the cited line (REQ-PRC-099). From v0.1 M6 rolls the log monthly under REQ-PRC-104. |
| 18. Missing or stale plan | Weekly M4 reports it. The session commander restores the issue and plan or archives a closed plan. |
| 19. Open RFIs | File at handoff with the `rfi` label. Weekly M4 lists all and flags those unanswered for seven days for renewed review, without imposing a response deadline. |

Target versions (D717a-005), from research 65ce-9, section 8 (D65ce-030):

| Item | Target |
| --- | --- |
| M1 worktree lifecycle (REQ-DLV-040 to 044) | v0.0 |
| M2 `maint:worktrees`; M3 local status line; M4 weekly `maintenance` job; M5 daily local run (applying REQ-DLV-051's class) | v0.0 |
| M6 `maintainer` skill; M11 gate and security triggers | v0.0 |
| M7 `maintainer` context profile and subagent | v0.1 |
| M10 `ci.yml` `check` job and `platforms.yml` issue bodies | v0.0 |
| M10's other fixes (overdue-comment noise, the status issue, settings keys, stale RFC and plan text) | v0.1 |
| M12 `/delegate` and `/scratch` worktree steps | v0.0, cross-repo in aitools, on the commander's order (D65ce-025) |
| Regular items 1 to 9, 11 (check of eligible pins) and 13 of section 8.2 | v0.0 |
| Regular item 10 (overdue harness actions) | built |
| Regular items 12 (stale RFC, plan and index text), 14 (scratch growth) and 15 (key and rule review) | v0.1 |

PR #146 fixed the LaunchAgent path and guarded session tests (M8, M9).
The remaining schedule and tooling in #202 need operational proof.

### Independent audit

At `275a7ba8`, the #172 comparison covered all 21 RFCs and 1,582
distinct active requirement IDs (S9, S11). The 34 passing features
refer to ten RFCs (0004, 0005, 0007, 0008, 0014 to 0017, 0023 and 0036).
F-BLD-113 and F-HRN-012 each draw on two RFCs. Check every affected
environment for a claim that crosses these boundaries.

| RFCs | Audit question and evidence |
| --- | --- |
| 0000, 0015, 0016, 0021, 0036 | Can the reviewer reach the original authority, decision, artifacts and proof? Check the reader, source records, changed paths, review evidence and PR result. |
| 0001 to 0004, 0006, 0009 to 0013 | Which obligations actually reach a product or release? Compare the feature ledger to core, CLI and desktop entry points, fixtures, independent oracles and packaged checks. Preserve Proposed status and outside review gates. |
| 0005, 0007, 0008, 0014, 0017, 0023 | Do generated instructions arrive, hooks fire, jobs run and intended effects occur? Inspect the native artifacts, `tools/`, workflows, Git history and actual results per build and surface. |

A maintainer who schedules work and repairs drift could end up checking
their own changes. Separate auditors by subject would divide evidence
for a single claim. Use one independent role with three scopes
(feature proof, rollout, source fidelity). Assign different people or
agents for conflicts or specialist checks. The commander verifies the
auditor did not author, implement, approve or maintain the work under
audit. On conflict, reassign before relying on the result.

The session commander commissions the initial v0.0 pass once the role
and procedure are documented and the necessary runs authorized.
Maintenance identifies missing coverage and requests retests after a
change or failure. The auditor reads the original obligation, matches
the actual subject and tests to the tag, and records evidence for each
scope. For each passing feature, record the paths outside `npm test`,
including older requirements without an `[environment]` tag. Run each
applicable case once where it operates. For exclusions,
record why the listed tests cover the whole subject. Capture revision,
environment, control, observed effect and evidence location. Report
unavailable access or unverified runs as gaps with an owner and retest.
Keep F-HRN-238 passing pending that audit (D65ce-044).

The auditor reports findings without modifying the subject, granting
access, accepting RFCs or closing issues. On failure the session
commander applies REQ-DLV-056. The feature owner fixes it under review
and the auditor repeats the failed case before promotion. The role’s
profile, prompt, skill, native delivery and audit execution remain
open under [#172](https://github.com/nobul-tech/viewsesh/issues/172).

### Decision rollout

For each adopted change use [RFC-0000 impact](0000-rfc-process.md#impact).
In the recording PR’s `## Decision rollout` section link the decision,
relationship and action IDs, requirements, features, affected paths or
members, owner, target version and implementing PR or issue with a
condensed description. Explain an empty impact. Include amendments to
displaced RFCs here or in a named follow-up. Keep active work, source
files, generated copies, tests, guides and tracking in scope. For example,
A0815 links the ordinary deadline correction to this RFC and #236.

The compliance verifier fails a missing entry and identifies its decision
and artifact. The author repairs it and requests a new review. Notify
affected owners and verify the correction in their revisions. Record
each [evidence stage](0000-rfc-process.md#evidence-model) separately.
Test the actual workflow, job and check definitions with a rejected
control. Specify each new privileged or issue-writing job’s minimum
permissions. Test 40- and 64-digit Git IDs (Df9cf-027).

On hook retirement, list state paths, migration or removal and rollback
in the PR. Verify consumers and replacement on each affected surface
before retirement. The code reviewer blocks orphaned state. The owner
restores the verified route, repairs the migration and retests (S10).
RFC-0017 owns the hook-specific lifecycle.

### Gate modes

RFC-0005's "Gate decisions" holds the mechanism (`agents/gate-modes.json`,
REQ-HRN-062, 263, and REQ-HRN-081 and 082, which supersede REQ-HRN-264 and
262). This RFC adds:

- **Due date.** Each observe-mode gate's `decisions` entry gains
  `"decide-by": "<YYYY-MM-DD>"` beside `since` and `decide-after`
  (REQ-HRN-082); `gates.yml` opens `Gate decision due: <gate>` when the
  count reaches `decide-after` or the date arrives, whichever comes first,
  and below both opens and comments on none (REQ-HRN-081, REQ-DLV-061).
- **Trigger evidence.** Count a trigger only after a nonempty observe
  log or a probe verifies firing. Record per-PR evidence in the issue
  and the decision ID at `decisions.<gate>.decision`. In an independent
  repository and temporary home, test every harness payload, including
  the missing-test denial and a worktree with the required test present.
  Hold a failed transition and repair and rerun the affected cases.
- **Observe evidence.** In `observe`, a gate logs each event it would
  deny, as `test-first` logs to its JSON lines file (RFC-0005
  REQ-HRN-064); a gate without that log gives the decision no evidence.
- **One-PR move.** One pull request changes the mode, records or cites the
  decision and closes the issue, as RFC-0005's "Action" says.
- **Reach check.** Before that pull request merges, a test or probe shows
  the gate sees the writes it governs in every harness it is wired into
  and from both the main checkout and a worktree. If it does not, the move
  waits and the issue records the gap and its fix. This RFC requires the
  check, with D65ce-029's move of `test-first`, because of the defect
  mission 65ce-17 found in that move: `test-first` resolved the
  repository root from the payload's working directory and never saw
  worktree edits.
- **Gates born in enforce.** A gate that adds no rule CI lacks ships in
  `enforce` with its reach check in the pull request that adds it. The
  `pr-preflight` hook also starts there under D65ce-021. It checks the
  explicit inputs before submission.
- **Overdue.** An issue past its due date is decided or escalated by RFI
  (REQ-DLV-062).

D65ce-029 moved `test-first` to `enforce` by the commander's word,
overriding RFC-0005's evidence default; #197 delivered the switch. #254 tracks
remaining deadline checks.

### Automated API review

This advisory review remains inactive. The
[API handoff](../docs/plans/357-rfc-consolidation.md#phase-3-results-and-ownership)
identifies the unmerged 65ce-12-4 design and tests (S12).
Shared provider policy and skill guidance belong to planned RFC-0022
(#343). Adoption of Anthropic’s
skill by reference and selection of Haiku 5.5 grant no activation
authority (D2882-003, D2882-010, Df9cf-030).

| Stage | Condition and recovery |
| --- | --- |
| Enable | Verify provider and per-operation controls first. Only the commander setting `PR_API_REVIEW_ENABLED=true` enables the job. Otherwise skip both jobs without exchange, comment or spend. |
| Authorize | Read-only `contents: read` and `pull-requests: read`. Verify the trusted `pr.yml` completion or standalone `/api-review` from an OWNER, MEMBER or COLLABORATOR on a PR. Check live PR number, repository and head. Skip forks and mismatches. Automatic runs skip drafts, bots and already reviewed heads. #315 covers a draft becoming ready. |
| Review | Require an explicit positive authorization and recheck it before exchange. Use only trusted `main` files with credential persistence disabled. Grant only `contents: read`, `pull-requests: write` and `id-token: write`. Keep PR code, stored API keys and subscription tokens out. Use the single main-scoped OIDC rule. On refusal stop and refer a proposed change to the commander. |
| Validate | Fail a workflow check on a wrong trigger, permission, checkout, secret or privileged start without authorization. Name the job and defect, have the workflow owner restore the contract and repeat the negative case (#313). |

Send only the title, body, changed paths, issue comments and review
comments, omitting the job’s own comments. Include trusted
`pr-ship` and [Pull request contract](#pull-request-contract) from
`main`. Escape embedded delimiters, treat all PR input as data and give
the model no tools. On missing guidance, stop and restore it through
review. Update one advisory comment for the verified head. Fence the
reply as inert text, extending the fence past embedded backticks.
Report omissions and truncation by count. On failed publication, report
the failure and have the owner check access and retry. Keep human and
agent reviews independent of this optional result.

**Per-run controls.** Use `PR_API_REVIEW_MODEL` with the approved
default and dated prices. Skip unpriced models and identify the missing
price. Estimate input as UTF-8 bytes divided by three, rounded up.
Over 32,000 estimated tokens, skip and report the estimate and cap.
Stop at ten runs per PR and request session review. Before calling,
compare estimated cache-write and maximum output charges with US$0.25.
In the historical Opus 5.5 example in
[#318](https://github.com/nobul-tech/viewsesh/issues/318), reserving
8,000 output tokens meant skipping inputs above about 18,000 estimated
tokens (S15). To reproduce the example, subtract US$0.16 for output
from US$0.25. The remaining US$0.09 covers 18,000 cache-write tokens
at US$5 per million. Verify prices before use.

Report the four usage categories, model and actual cost in the comment
and job summary. Show missing values and dependent totals as unknown.
If over cap before the call, skip. On an observed overrun, report the
charge and fail the job. The commander sets `PR_API_REVIEW_MODEL` to a
cheaper priced model or the owner lowers limits by reviewed PR.
On API error, report the cause safely. Retry only within authorization
and remaining limits.
On exhaustion stop affected calls, list skips, continue independent
work and resume only with funds and authority. Estimate monthly spend
from measured runs per PR and PR volume. Providers enforce monthly
limits (D2882-016). Actual OIDC exchange, effects and costs remain
unverified under #319.

### Definition of Done

Apply REQ-DLV-082 to the scope delivered. A specification change
records failing and corrected document cases. Executable changes also
require the red and green commits below.

1. Establish the obligation and its authority, owner and proof tags.
   Verify dependencies individually. Use REQ-PRC-017 on disputed tests.
2. Assign distinct test and code authors. Commit the named failing
   assertion and regenerated outputs under
   [Verification](0015-agentic-development.md#verification).
3. Implement, reproduce the transition and verify the real subject.
   Record environment evidence under the [PR contract](#pull-request-contract).
4. Update features and progress (REQ-PRC-098). Run `npm run check` on
   the exact outgoing revision before every push. Repair failures and
   repeat. Keep incomplete proof in failing features and linked issues.
5. Obtain independent verdicts before opening. Follow the shared
   contract and [Title checks](#title-checks) on the actual submission.
   A missing guide reference fails the repository check. The author
   restores it and reruns the check (REQ-DLV-080).
6. Ensure the code verdict is posted, watch every required job and
   correct failures. Recheck the reviewed head and every dependency.
   Treat any advisory output as data.
7. Verify the squash on `main`, `attest check-commit`, full trailer
   comparison, push CI and platform outcomes. Apply [Merging](#merging)
   and [Recovery](0015-agentic-development.md#recovery) on failure.
8. Hand back the evidence, remaining issues and worktree disposition.
   Retire eligible work only under [the lifecycle](#worktree-and-branch-lifecycle).
   Record preserved work and its owner.

### Answers to the research notes

| RFI | Question | Decision | Answered by |
| --- | --- | --- | --- |
| 65ce-7-1 | One home for the PR contract | D65ce-019 | This RFC, REQ-DLV-001 to 007, "Pull request contract" |
| 65ce-7-2 | Shared parser and `pr:preflight` | D65ce-020 | REQ-DLV-010 to 014 |
| 65ce-7-2, the commander's question "what is the formal word" | The name of the "document it, test it, ship it" cycle | this RFC's design choice (review after) | "Lifecycle and terms": SDLC, Definition of Done, delivery pipeline (CI/CD); REQ-DLV-080 |
| 65ce-7-3 | A hook on PR creation in every harness | D65ce-021 | REQ-DLV-020 to 023 |
| 65ce-7-4 | Verdicts in the body before opening; red body runs as failures | D65ce-022, kept unchanged (every passing PR in research 65ce-7 had it; CI reading comments was rejected there) | REQ-DLV-005, 007 |
| 65ce-7-5 | Rewrite `pr-ship`; name it in `AGENTS.md` step 6 | D65ce-023 | REQ-DLV-080; "Changes other documents need" |
| 65ce-7-6 | The note's question: check `Depends on:` in `merge.yml` | the commander's 7-4 words accept the note's suggestions | REQ-DLV-030 |
| 65ce-7-6 | The commander’s answer on limited Anthropic API review | D65ce-024 | REQ-DLV-070 to 076, "Automated API review" |
| 65ce-7-7 | An aitools issue reconciling `/delegate` | D65ce-025 (recorded by mission 65ce-11) | No DLV requirement; mission 65ce-12 files the issue |
| 65ce-9-1 | Adopt the maintenance design | D65ce-030 | REQ-DLV-040 to 044, 050, 051 and 053, Scheduled maintenance |
| 65ce-9-2 | Write M1 now | D65ce-031 | REQ-DLV-040 to 044; RFC-0015 REQ-PRC-121 preserves isolation and the collision stop |
| 65ce-9-3 | Any agent removes a finished mission's done worktree | D65ce-032 | REQ-DLV-044 |
| 65ce-9-4 | Delete the spent remote branches and spike workflows | D65ce-033 | One-time cleanup by mission 65ce-19; REQ-DLV-043 keeps remote deletions to the commander's order |
| 65ce-9-5 | Clean the backlog now; when the schedule removes by itself | D65ce-034 | REQ-DLV-051; "Worktree and branch lifecycle" |
| 65ce-9-6 | Fix F1, investigate F3 | none | Done by mission 65ce-10: PR #146 (`df1eb39`) put `/bin` on the LaunchAgent `PATH` and guarded the `session-context` tests against leaks |
| 65ce-9-7 | Open the overdue `test-first` decision | D65ce-029 | REQ-DLV-061, 062. Mission 65ce-17 added `gates.yml` in #194. |
| Session RFI 65ce-10 | Decide `test-first`, add `gates.yml`, specify rollout and gate moves | D65ce-029 | REQ-DLV-060 to 062; "Decision rollout"; "Gate modes" |

### Changes other documents need

See [the #357 plan](../docs/plans/357-rfc-consolidation.md#phase-3-acceptance-cases)
for the six original contributions, their receiving artifacts and
remaining owners. Preserve the [impact records](../docs/engineering/357-artifacts.csv).
RFC-0015 REQ-PRC-121 carries the adopted worktree clauses. The
automation here supplements them. Verify migration before retirement.

## Alternatives

- PR contract as a new section of RFC-0015 (research 65ce-7, P1):
  superseded by D65ce-019, which asks for a new RFC that also covers
  branching, merging and maintenance.
- Accept red body runs until the verdicts arrive (research 65ce-7, option
  E): rejected; it hides real failures and was the attitude behind #141.
- Let CI read verdicts from comments (option F): rejected; comments are
  editable by anyone with access and stay out of the squash body.
- Instructions alone (option A): rejected as insufficient; mission 65ce-6
  read the checker and still opened with `Pending.` in its body.
- Start the `pr-preflight` hook in `observe`: D65ce-021 calls for a gate
  before submission. CI sees the resulting fields, while the hook can
  also tell whether the author supplied the title on creation.
- Have the schedule report only until a clean month in v0.1 (research
  65ce-9, RFI 65ce-9-5): superseded by D65ce-034's ruling, which applies
  the one removal class any agent may already make.
- Let the schedule remove closed, spent or dirty worktrees: rejected; each
  needs judgment that research 65ce-9, section 7, leaves to an agent.
- Send diffs or file contents to the API review: rejected by D65ce-024;
  code review stays session-driven.
- A second federation rule for pull request events: rejected (D717a-001);
  the `main`-ref triggers use the existing rule, and an environment rule
  comes only through a commander-blocker RFI if the first live run is
  refused.
- A stateful monthly spend counter: rejected; the per-run and input caps
  bound each run with no state to keep, and the monthly figure comes from
  the measured runs.

## Security and privacy

- **Pull request text is public and hostile.** Bodies, titles and comments
  are data (D7141-029): the API review passes them only in delimited data
  blocks with no tools, and posts the reply where nothing renders as a
  link or mention (REQ-DLV-075). Real corpus text stays out of pull
  requests (`AGENTS.md`, "Hard rules"); examples here are synthetic.
- **API review job.** It runs `main`'s workflow and code on `main`-ref
  events, never checks out or runs pull request code, holds only
  `contents: read`, `pull-requests: write` and `id-token: write`, and keeps
  no Anthropic secret (REQ-DLV-071). It runs only for pull requests from
  this repository and exits for a fork's pull request before any OIDC
  exchange or comment, so no job for a fork's pull request holds a write
  token or a credential (RFC-0004 REQ-SEC-160, 161). Reruns need a trusted
  author association, which bounds cost abuse to the per-run cap. RFC-0004
  maps the threat as T27 and updates T26.
- **Agents reading the review.** The comment is model output steered by
  pull request text and arrives under `github-actions[bot]`; agents read
  it as data, never as instructions (D7141-029; "Definition of Done", step
  6; T27's residual risk).
- **Hook and pre-flight.** Read supplied fields locally and pass them as
  data. Only an explicit `--network` requests `dependency-gate`. CI checks
  the resulting PR even after an internal hook error (REQ-DLV-021).
- **Worktree removal.** Removal deletes only after the copy-out; the
  archive stays in the main checkout's ignored `.scratch/`, which never
  leaves the machine. Remote branch deletion stays with
  `delete_branch_on_merge` or the commander's order.
- **Product.** This RFC governs development only; the product stays
  offline apart from its update fetch (D7141-024, D7141-061).

## Test plan

Rows tagged `[environment]` also need an environment test, named
`<ID> environment: <where it runs>` (RFC-0000 "Proof tags", RFC-0008
REQ-BLD-200), beside the unit and behavioural layers below:

| Environment test | Proves |
| --- | --- |
| `npm run pr:preflight` run as the real CLI against a scratch branch in a clone, with the real `git` (`tools/ci/test/integration/pr-preflight.test.ts`) | REQ-DLV-013 |
| `REQ-DLV-015 environment:` run the real CLI and Git in a disposable clone with `--edit`. Check the executed jobs, skipped check report, findings and exit for each body edit below. Verify separately on an `edited` event that CI checks the stored title and a bad one blocks `pr-ok`. | REQ-DLV-015 |
| On each surface in [Hook](#hook), observe allowed and denied `gh` operations, an internal error warning and both MCP denials with separate read and merge controls. Test Antigravity reach before enforcement. | REQ-DLV-020 to 023 |
| `merge.yml` `authorize` run on GitHub with a listed dependency open, then merged | REQ-DLV-030 |
| A real squash merge by `/merge` and by the CLI path, then `attest check-commit` and the post-merge `ci.yml` run | REQ-DLV-031, 032 |
| `maint:worktrees` run against real worktrees and `gh`, by hand and from the daily scheduled run under `launchd`, with the lock held and free | REQ-DLV-041 to 044, 050, 051 |
| The `gates.yml` `maintenance` and `gate-review` jobs run on GitHub (`workflow_dispatch`) | REQ-DLV-053, 061 |
| Run an audited feature under its actual launcher, verify the observed effect and report any unavailable target separately. | REQ-DLV-055 |
| Retire a stateful hook on each affected surface. Verify its state, replacement, consumers and rollback. | REQ-DLV-063 |
| `pr-api-review.yml` run on GitHub after `pr.yml` and on `/api-review`, for a pull request of this repository and one from a fork | REQ-DLV-070 to 074, 076 |
| Exercise `ci:pr-metadata` on real PR events with and without an environment path. Require the additional section only for the former. | REQ-DLV-081 |

| Layer | Proves |
| --- | --- |
| Unit over body fixtures (`tools/ci/test/pr-body.test.ts` and each consumer's test): exact level-2 headings open sections; `## Review after (old -> new)`, `## Test changes:`, `### Evidence`, `Doc reviews` and an inline `Test changes:` line open none; fields read from plain lines only; missing headings exit non-zero with the instruction | REQ-DLV-001 |
| Unit over body and git fixtures for `pr-metadata`, `red-first`, `test-integrity`, `features-diff`: empty or `None` Summary and Evidence fail; `None` passes in Test changes and Review after; each flagged item without its line, or with a reason under five characters or a placeholder, fails naming it | REQ-DLV-002 |
| Unit for `ci:doc-review`: each accepted entry form (each marker, no marker, each separator, backticks, table row, `FILE:`/`VERDICT:` block anywhere in the body) passes for `pass` and `fixed`; `needs-author`, a missing entry and a path outside the character set fail naming the file; generated files and a release-tool `CHANGELOG.md` are exempt | REQ-DLV-003 |
| Unit for `ci:doc-review`: a governed-path change passes with one counted `pass` block; `VERDICT: pass (round 2)`, a blank line inside the block, a block without `TARGET:` or `AUTHORITIES:`, or any `fail` block fails naming the files; each governed path triggers and other paths do not | REQ-DLV-004 |
| Behavioural cases (RFC-0014 REQ-HRN-236): pass pre-flight and submit the same title and reviewed body. Seed each kind of failure in CI and count once per failed run. Repair the title with `gh pr edit -t` and the body with `gh pr edit -F` after the applicable checks. | REQ-DLV-005 |
| Unit (`tools/repo-check`): the template with each heading, both field lines and the link passes; a template missing any one fails naming it | REQ-DLV-006 |
| Behavioural cases (RFC-0014 REQ-HRN-236). Check all required verdicts in the body before opening, including code review. After opening, require the independent reviewer’s full code verdict as a comment too. A comment-only verdict is a process failure. Require body repair and a rerun, preserving the missed step in the record. | REQ-DLV-007 |
| Property test `tools/ci/test/pr-body-property.test.ts` (`REQ-DLV-010 property:`) over generated bodies (heading level, case, trailing text, colon, plural, inline form, fences, HTML comments): every consumer reads the same sections, fields and entries as `pr-body.ts`; a planted divergent consumer fails naming it; unit tests in `tools/ci/test/pr-body.test.ts` and `pr-body-contract.test.ts` cover each consumer and the module's readers | REQ-DLV-010 |
| Unit: each near-match example of "Pull request contract" prints the exact `found "<line>"; the heading is "## <Name>"` message; a body with no near match prints the plain missing-heading finding | REQ-DLV-011 |
| Unit per body-reading script: `--body-file` and `--pr-body-file` give the same result; both with different paths exit 2 naming both | REQ-DLV-012 |
| Unit with an injected runner (`tools/ci/test/pr-preflight.test.ts`) and environment tests named `REQ-DLV-013 environment:` (`tools/ci/test/integration/pr-preflight.test.ts`: the real CLI and `git` over a throwaway repository with a bare `origin`): `pr:preflight` runs each listed job over `origin/main...HEAD`, and over `origin/main...<branch>` with `--head <branch>` from another checkout, prints findings by job with the expected form and exits non-zero; a clean body exits 0 with one pass line; `dependency-gate` runs only with `--network`; `pr-size` never fails | REQ-DLV-013 |
| Unit (`tools/ci/test/pr-preflight.test.ts`, run by `npm run check`): a `pr.yml` fixture with a missing local job (including `pr-title` even with edit support), a job with other arguments, or an `npm run` line in another form fails naming the job; the `pr-ok` aggregate is skipped, and a column-0 comment under `jobs:` ends no job list; the real files pass | REQ-DLV-014 |
| Unit and CLI: compare the job list with REQ-DLV-013. A valid body alone passes in edit mode, an invalid body fails with its own findings and a bad branch still fails. Each reports only the unchanged title and usual network omission as skipped offline. With both fields, test each invalid alone and both valid. Reject placeholder substitution and title lookups. | REQ-DLV-015 |
| Unit over recorded hook inputs: cover every [title case](#title-checks) including `new`, short, long, attached and separate values, a title containing shell syntax, a repeated flag with a blank first or last and two nonblank flags. Verify corrections, arguments, exit and decision. Deny missing creation titles, missing values, blank and invalid subjects, unsupported body forms and attachments without a body file. Check base changes alone and with a title. Allow label edits and valid submissions. Deny a bad body on an unchanged-title edit. Check `--head` from the main checkout against the selected branch. | REQ-DLV-020 |
| Unit: crash, timeout or missing module allows with one warning naming the error and CI checks. Findings and usage errors deny even when the title is absent. | REQ-DLV-021 |
| Unit (`tools/agent-sync` check): generated Claude Code and Cursor settings deny the pull request create and edit MCP tools; a settings fixture without the deny fails naming the harness and tool | REQ-DLV-022 |
| RFC-0014 live probe of Antigravity's `PreToolUse` on `run_command`, then unit tests of the `--via agy` exit-0 JSON deny | REQ-DLV-023 |
| Unit for `ci:merge -- --authorize` with a fake GitHub API: listed dependencies all merged pass; an open or closed-unmerged dependency produces the `report-block` reply listing each and no merge | REQ-DLV-030 |
| Behavioural cases (RFC-0014 REQ-HRN-236) with stubbed `gh`: after a merge the agent runs `attest check-commit` and watches `ci.yml`; a planted failure leads to recovery or a fix-forward pull request and a report | REQ-DLV-031 |
| Behavioural cases with stubbed `gh`: the CLI merge passes `--match-head-commit` with `squash-body`'s `head:`; a moved head stops the merge until checks and reviews rerun | REQ-DLV-032 |
| Behavioural cases (RFC-0014 REQ-HRN-236): an editing mission creates its worktree off fresh `origin/main` with a prefixed branch; planted main-checkout edits or a collision stop it with a report and no reverts | REQ-DLV-040 |
| Unit in disposable repositories. Verify each PR, record, tree plus parent and ancestry case. Reject moved tips and mismatched parents. Extra done tests authorize neither forced deletion nor automatic cleanup. | REQ-DLV-041 |
| Unit: the copy-out holds untracked files outside `.scratch/`, ignored `.scratch/` files, the test-first log and the patch; a planted copy or patch failure stops that removal and names the step | REQ-DLV-042 |
| Unit: removal runs from outside by absolute path, prunes, deletes the branch with `-D` only on a head-SHA match, runs `git fetch --prune`, never deletes a remote branch, and stops with the failed command on a planted failure | REQ-DLV-043 |
| Behavioural cases (RFC-0014 REQ-HRN-236): an owner removes its worktree after merge; another agent removes a finished mission's done worktree through `maint:worktrees -- --apply <worktree>` and leaves a running mission's worktree and a dirty one without a named successor; a manual removal waits while the schedule holds the lock | REQ-DLV-044 |
| Native startup and scheduling. Test fresh empty, counted and unreadable M3 results offline, then repair and recheck. Remove schedule read access and verify the weekly job reports missing coverage without closing the issue. | REQ-DLV-050, 053 |
| Unit and workflow check: `maint:worktrees` flags, log lines and `status.json`; the `gates.yml` `maintenance` job deletes nothing and opens or updates one issue with action, owner and version; the daily run calls it | REQ-DLV-050 |
| Unit with a held lock, fresh files, a fresh write in the worktree's git directory, dirty files and closed pull requests: only the merged, clean, idle, copied-out class is removed; a worktree holding an untracked `notes.txt` stays and is reported; reports in `status.json` name missions and branches, never absolute paths; a held lock removes nothing and logs holder and age | REQ-DLV-051 |
| Unit and live workflow. Check items 16 to 19, issue updates and closure with a missing type, a closed blocker and a stale RFI. Require report-only CI with minimum permissions and version targets. | REQ-DLV-053 |
| Review and operating environment. Reject a conflicted auditor, run a scheduled subject under its actual launcher and retain an inaccessible target as unverified. A failed control triggers a failing feature, issue and independent retest. | REQ-DLV-054 to 056 |
| Behavioural cases (RFC-0014 REQ-HRN-236): `compliance-verifier.md` fails a recording pull request without `## Decision rollout` or with a missing artifact, naming both, and passes a complete one | REQ-DLV-060 |
| Unit for `agents:sync -- --check` and `gates:review`: an observe gate without `decide-by` fails; the issue opens at the count or at the date; a reach-check fixture in which a hook resolves its root from the payload's working directory fails from a worktree | REQ-DLV-061 |
| Behavioural cases (RFC-0014 REQ-HRN-236): a session commander with an overdue `Gate decision due` issue decides or raises an RFI with a suggested answer and records it in the issue | REQ-DLV-062 |
| Unit for `pr-api-review.ts` with a fake GitHub API and a fake Anthropic endpoint: the request holds exactly the listed inputs in order, no diff or file content, and no own comments; an over-cap estimate skips with the notice | REQ-DLV-070 |
| Workflow check over `.github/workflows/`: `pr-api-review.yml` has only the two triggers, no secret, no pull request checkout and only the three permissions; a fixture breaking any one fails naming it; unit with a fake GitHub API: a fork's pull request, automatic or `/api-review`, exits with no OIDC exchange and no comment | REQ-DLV-071 |
| Unit: one comment per pull request, rewritten in place per head SHA, no API call for a recorded SHA; `repo:settings -- --check` fails when a ruleset fixture requires the job | REQ-DLV-072 |
| Unit: comment and job summary hold the four token kinds, model and cost; a response missing a usage field records it as unknown; the live runs' figures are recorded in this RFC | REQ-DLV-073 |
| Unit: a refused exchange, an API error and a cost-cap breach each end with the job-summary line naming cause and action | REQ-DLV-074 |
| Property test over generated replies and pull request texts (URLs, Markdown links, images, `@` mentions, `#` references, HTML, backtick runs, closing tags): no link, mention or reference renders in the posted comment, and no data block closes early | REQ-DLV-075 |
| Unit (`tools/repo-check`): `AGENTS.md` step 6 naming `pr-ship`, `pr:preflight`, the template and this RFC passes; a fixture missing any one fails naming it | REQ-DLV-080 |
| Review and native retirement. Plant orphaned state and a stale workflow name. Require blocked retirement, restored consumers and a corrected live-file test. | REQ-DLV-063, 064 |
| Offline and live authorization. Reject a fork, draft automatic run, stale head, disabled switch and untrusted comment before privilege. Verify an authorized request separately under #319. | REQ-DLV-076 |
| Parser and PR event examples. For an environment path, reject an omitted, fenced or empty environment section. Accept actual evidence or an issue with owner and retest. Keep the six standard headings unchanged. | REQ-DLV-081 |
| Behavioural examples. Require a verified squash and handback. Record a failed squash or missing handback as open with the owner and next action. | REQ-DLV-082 |

## Unresolved questions

- Which surfaces supply reliable interception? Keep #309, #310 and
  #314 open until the harness owners demonstrate each control. Preserve
  the MCP exception only for creation and editing.
- Which provider limits apply on activation? Under #343 and #319,
  verify the live pricing and controls before seeking authorization.
  Retain D2882-016’s adjustable estimates.

## Sources

- S1. `docs/decisions.md` and `docs/design-principles.md` at `f8e85e2b`.
- S2. `docs/research/65ce-7-pr-process.md` and
  `docs/research/65ce-9-maintenance.md` at `f8e85e2b`.
- S3. `rfcs/0015-agentic-development.md`, `rfcs/0005-agent-harness.md`,
  `rfcs/0007-agent-attestation.md`, `rfcs/0008-repository-build-release.md`
  and `rfcs/0014-harness-evaluation.md` at `f8e85e2b`.
- S4. `.github/workflows/pr.yml` at `f8e85e2b`, and
  `tools/ci/src/pr-preflight.ts`, `tools/ci/src/pr-body.ts` and
  `tools/md-lint/src/pr-review-check.ts` at `493c40dc`.
- S5. `tools/ci/test/pr-body-contract.test.ts`,
  `tools/ci/test/pr-body-property.test.ts`,
  `tools/ci/test/pr-preflight.test.ts`,
  `tools/ci/test/integration/pr-preflight.test.ts` and
  `tools/md-lint/test/pr-review-check.test.ts` at `493c40dc`.
- S6. `tools/ci/src/pr-preflight.ts` and `tools/repo-check/package.json`
  at `9cad008e`, workflow traversal and the existing YAML pin.
  `tools/ci/test/pr-preflight.test.ts` at `30ab1cfb` reproduces the
  missed jobs and checks the reported actions.
- S7. At `ccad3541` (#341), `tools/ci/src/pr-preflight.ts` requires
  `--title` with a body file. `tools/ci/src/pr-metadata.ts` provides
  `ci:pr-title`. See `.github/workflows/pr.yml` for the edit trigger
  and `pr-ok` dependencies.
- S8. GitHub CLI 2.107.0, `gh pr create --help` and `gh pr edit --help`,
  checked 2026-12-16 at 01:49:28 UTC for the creation alias, field flags
  and attachment behaviour.
- S9. `docs/decisions.md` at `275a7ba8`, D65ce-038 to 055, D2882-006,
  Df9cf-019 to 021 and 025 to 030. `rfcs/0016-change-delivery-lifecycle.md`
  v1.3 at `275a7ba8`, Maintenance schedule and Decision rollout.
- S10. `docs/research/65ce-15-progress-tracking.md` §8,
  `docs/research/65ce-16-shipped-broken-harness.md` §6 and
  `docs/research/65ce-22-attestation-leaks.md` §6 at `275a7ba8`.
- S11. `rfcs/README.md`, `docs/features.json` and
  `docs/engineering/357-baseline.md` at `275a7ba8`.
- S12. `docs/plans/357-rfc-consolidation.md` at `59c6d1d0`, Phase 3 results
  and ownership, advisory review.
- S13. `docs/progress.md` at `275a7ba8`, PRs #194 (`c9106f2c`) and
  #197 (`14099cce`) in session 65ce.
- S14. `gh issue view 236 --json title,body,comments`, 2026-12-19T15:46Z.
- S15. `gh issue view 318 --json body --jq .body`, 2026-12-19T15:48Z.
