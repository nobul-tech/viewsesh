# RFC-0016 Reference: Change delivery lifecycle

- Supplement to: [RFC-0016](../../../rfcs/0016-change-delivery-lifecycle.md)
- Normative status: Non-normative reference (requirements live exclusively in
  RFC-0016)

## REF-0016-01

Pre-RFC-0016 drift settled at commit `8a736cd` (research 65ce-7, section 5,
and RFC-0016's reading of the code):

| Item | Code or text at `8a736cd` | Settled |
| --- | --- | --- |
| Heading grammar | `pr-metadata` matches the bare words at any heading level; `red-first` and `features-diff` also accept a trailing colon; `test-integrity` also accepts an inline `Test changes:` line; `doc-review` accepts plural `Doc reviews` and `Compliance reviews` | The shared parser reads level-2 headings with the exact names; every other form is a near match (REQ-DLV-001, 010, 011) |
| "Review after" wording | `AGENTS.md` step 6, `pr-ship` and `agents/prompts/rfc-writer.md` write `"Review after" (old -> new)` | The heading is `## Review after`; `old -> new` is its content ("Changes other documents need") |
| Governed paths | RFC-0005 REQ-HRN-278 and the template list fewer paths than REQ-PRC-026 and the code; `AGENTS.md` and the verifier prompt add "applicable code" | One list in [RFC-0016, "Pull request contract"](../../../rfcs/0016-change-delivery-lifecycle.md#pull-request-contract) ("Governed paths"); "applicable code" stays a reviewer duty (REQ-PRC-009) |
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

## REF-0016-02

Answers from RFC-0016 to research notes 65ce-7 and 65ce-9.

| RFI | Question | Decision | Answered by |
| --- | --- | --- | --- |
| 65ce-7-1 | One home for the PR contract | D65ce-019 | RFC-0016, REQ-DLV-001 to 007, "Pull request contract" |
| 65ce-7-2 | Shared parser and `pr:preflight` | D65ce-020 | REQ-DLV-010 to 014 |
| 65ce-7-2, the commander's question "what is the formal word" | The name of the "document it, test it, ship it" cycle | RFC-0016's design choice (review after) | "Lifecycle and terms": SDLC, Definition of Done, delivery pipeline (CI/CD); REQ-DLV-080 |
| 65ce-7-3 | A hook on PR creation in every harness | D65ce-021 | REQ-DLV-020 to 023 |
| 65ce-7-4 | Verdicts in the body before opening; red body runs as failures | D65ce-022, kept unchanged (every passing PR in research 65ce-7 had it; CI reading comments was rejected there) | REQ-DLV-005, 007 |
| 65ce-7-5 | Rewrite `pr-ship`; name it in `AGENTS.md` step 6 | D65ce-023 | REQ-DLV-080; "Changes other documents need" |
| 65ce-7-6 | The note's question: check `Depends on:` in `merge.yml` | the commander's 7-4 words accept the note's suggestions | REQ-DLV-030 |
| 65ce-7-6 | The commander's answer on limited Anthropic API review | D65ce-024 | REQ-DLV-070 to 076, "Automated API review" |
| 65ce-7-7 | An aitools issue reconciling `/delegate` | D65ce-025 (recorded by mission 65ce-11) | No DLV requirement; mission 65ce-12 files the issue |
| 65ce-9-1 | Adopt the maintenance design | D65ce-030 | REQ-DLV-040 to 044, 050, 051 and 053, Scheduled maintenance |
| 65ce-9-2 | Write M1 now | D65ce-031 | REQ-DLV-040 to 044; RFC-0015 REQ-PRC-121 preserves isolation and the collision stop |
| 65ce-9-3 | Any agent removes a finished mission's done worktree | D65ce-032 | REQ-DLV-044 |
| 65ce-9-4 | Delete the spent remote branches and spike workflows | D65ce-033 | One-time cleanup by mission 65ce-19; REQ-DLV-043 keeps remote deletions to the commander's order |
| 65ce-9-5 | Clean the backlog now; when the schedule removes by itself | D65ce-034 | REQ-DLV-051; "Worktree and branch lifecycle" |
| 65ce-9-6 | Fix F1, investigate F3 | none | Done by mission 65ce-10: PR #146 (`df1eb39`) put `/bin` on the LaunchAgent `PATH` and guarded the `session-context` tests against leaks |
| 65ce-9-7 | Open the overdue `test-first` decision | D65ce-029 | REQ-DLV-061, 062. Mission 65ce-17 added `gates.yml` in #194. |
| Session question | Decide `test-first`, add `gates.yml`, specify rollout and gate moves | D65ce-029 | REQ-DLV-061, 062 and 065; "Decision rollout"; "Gate modes" |
