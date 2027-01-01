# Soft budgets and summary caps plan (#528)

This plan carries [#528][528] from reviewed requirement rows to working
generators: an over-budget context profile, or a generated summary over its
size cap, becomes a recorded overflow that blocks nothing, and only a
profile total over the context-window bound fails. The ruling is `D2f16-048`
in [decisions.md](../decisions.md); the requirements are `REQ-HRN-294` to
`296` in [RFC-0005](../../rfcs/0005-agent-harness.md) and `REQ-GOV-077` to
`079` in [RFC-0040](../../rfcs/0040-governance-lifecycle.md). Move this
plan to `docs/plans/completed/` once [#528][528] closes (`REQ-PRC-100`,
`D65ce-045`).

v1.2 (2026-12-31): the Sources line follows the third review round. v1.1
(2026-12-31): names the owner of the sequence, has step 2 commit the
regenerated files and records the second review round's deferred findings.
v1.0 (2026-12-31): first version, written
with the requirement rows and the first review round.

## Where the work stands

- Done on the branch: the decision row, the six requirement rows with their
  test-plan cases, and two failing features (`F-HRN-294`, `F-GOV-005`) in
  `docs/features.json`.
- Open: the code, the existing tests that assert the hard failures, the
  research index trim and the citation sweep below.
- Known failures until the code and sweep land: `npm run audit:refs` (stale
  citations of the superseded rows) and the environment test named for
  superseded `REQ-GOV-093` in `tools/agent-sync/test/sync.test.ts`. The
  generators still fail on an over-budget profile or over-cap summary until
  then, so changes keep within the budgets (`D2f16-034`).

## Sequence

Owner: the agent the session commander assigns to the code of
[#528][528]; it carries every step below and the citation sweep, and
reports to the session commander.

1. **Failing tests.** Requirement-named tests for the six rows, committed
   before the code, with a pre-implementation review (`REQ-PRC-134`).
2. **Generators.** `tools/agent-sync/src/sync.ts`: replace the hard
   `checkBudget` failure with the three-way rule of `REQ-HRN-294`, write
   the `## Overflows` table of `REQ-HRN-295`, and make the research summary
   cap soft (`REQ-HRN-296`). `tools/governance/src/governance-sync.ts`:
   turn the two `rfc-summary.md` cap diagnostics into warnings and write
   the `overflows` array (`REQ-GOV-077`, `REQ-GOV-078`). One shared helper
   reads the carried `Since` value and resolves `HEAD`. Commit the
   regenerated `docs/engineering/governance-index.json` and
   `docs/engineering/context-profiles.md` in the same pull request.
3. **Existing tests.** Adjust the tests that assert the old failures, each
   listed under `## Test changes` in the pull request (`REQ-BLD-045`): in
   `tools/agent-sync/test/sync.test.ts` the budget cases named for
   superseded `REQ-HRN-254` and the environment test named for superseded
   `REQ-GOV-093`; in
   `tools/agent-sync/test/issue-writer-sync.test.ts` the two budget
   comments; in `tools/governance/test/governance-sync.test.ts` and
   `governance-sync-superseded.test.ts` the cases named for superseded
   `REQ-GOV-071` and superseded `REQ-GOV-073`.
4. **Research index.** Shorten the older rows of `docs/research/README.md`
   or move them to `docs/research/README-history.md` until
   `docs/engineering/research-summary.md` is under 8,000 characters.
5. **Citation sweep.** Replace the citations listed under
   [Stale citations](#stale-citations), then run `npm run audit:refs`.
6. **Features and delivery.** Set `F-HRN-294` and `F-GOV-005` to `passing`
   once every row is proved as tagged; code review, compliance review and
   the pull request follow
   [`pr-ship`](../../agents/skills/pr-ship/SKILL.md).

Rollback is a revert of the pull request's squash commit: the hard checks
return with the previous generator.

## Order against other open work

- The agent definition sync change also edits `tools/agent-sync/src/` and
  RFC-0005. Its RFC-0005 rows take numbers below 200; this plan's are
  `REQ-HRN-294` to `296`. New tests here go in new files so the two changes meet
  only in `sync.ts` and in the existing-test edits of step 3; the later of
  the two replays onto the earlier.
- The citation sweep of `rfcs/0008-repository-build-release.md` and
  `rfcs/0004-threat-model.md` waits for the CodeQL policy change, which
  edits both files. The `rfcs/0000-rfc-process.md` citations can go with
  step 5.

## Stale citations

Citations that remain of superseded `D65ce-011`, superseded `D65ce-013`,
superseded `D8326-007`, superseded `D8326-013`, superseded `REQ-HRN-254`,
superseded `REQ-GOV-071`, superseded `REQ-GOV-073` and superseded
`REQ-GOV-093` after the requirement rows landed. Rows whose obligations stay
the same keep their IDs and are logged in `Versions:` (`D1062-001`).

| File | Waits for |
| --- | --- |
| `rfcs/0000-rfc-process.md` and its `-reference.md`, `-test-plan.md` supplements | nothing |
| `rfcs/0014-harness-evaluation.md` and its `-reference.md`, `-rollout.md`, `-test-plan.md` supplements | nothing |
| `rfcs/0018-harness-claude-code.md`, `rfcs/0038-tdd-and-verification.md` and its `-reference.md`, `rfcs/0041-github-issue-governance.md` and its `-reference.md`, `rfcs/AGENTS.md` | nothing |
| `rfcs/0004-threat-model.md`, `rfcs/0008-repository-build-release.md` | the CodeQL policy change |
| `agents/prompts/rfc-writer.md`, `agents/prompts/compliance-verifier.md`, `agents/profiles/rfc-writer.md`, `agents/profiles/issue-writer.md` | the agent definition sync change, where it edits the same file |
| `docs/design-principles.md` (P22), `docs/AGENTS.md`, `docs/engineering/agentic-development.md`, `docs/engineering/harness-parity.md`, `docs/research/README.md`, `docs/progress.md`, `docs/plans/424-unified-governance-lifecycle.md`, `docs/plans/425-github-issue-governance.md`, `.guard-allow` | nothing |
| `tools/agent-sync/src/sync.ts`, `tools/governance/src/governance-sync.ts` and the tests of step 3 | steps 2 and 3 |

## Deferred review findings

Non-blocking findings of the RFC review that this plan carries for
[#528][528]. Each names its report under
`docs/engineering/reviews/rfcs/`.

From `0005-agent-harness-review-v1.36-2027-01-01-03-56.md`:

- `R1-RISK-02`, remaining parts: the tests pin the order of `## Overflows`
  rows, the `Subject` of a profile with its resolution, and the printing of
  a failing seed.
- `R1-RISK-07`, remaining part: the `HEAD` lookup runs against the
  generated tree's own checkout with inherited `GIT_*` variables removed,
  with a test case for an inherited `GIT_DIR`.
- `R1-RISK-10`: the next successor of `REQ-HRN-173` drops the
  405,000-character figure from its list of physical delivery limits.
- `R1-REC-04`: the tests pin what `Room` shows for a subject over its
  budget.
- `R1-REC-05`: name who reads the overflow record and when a standing row
  is reviewed.

From `0005-agent-harness-review-v1.36-2027-01-01-04-32.md`:

- `R2-RISK-01`: the tests pin what a run writes for a row whose `Since` is
  `none` once `HEAD` names a commit.
- `R2-REC-02`: "Context profiles" says what the brief names stays
  selected up to the bound; the next edit of that sentence cites
  `REQ-HRN-173`, whose report-the-gap action applies above the bound.
- Sources: the owner of the sequence adds a dated vendor figure for the
  context window to `REF-0005-12` with the code. Row `S10` of RFC-0005 and
  source `S5` of RFC-0040 cite a commit on `main` plus `D2f16-048`, so they
  need no later change (`R3-RISK-01` of the `04-54` reports).

From `0040-governance-lifecycle-review-v1.12-2027-01-01-03-56.md`:

- `R1-RISK-02`, remaining part: the `HEAD` lookup reads only the checkout
  whose top level is the root, with inherited `GIT_*` variables removed,
  and gives `none` when the root is not the top level of a checkout or git
  cannot be run. Tests cover a root nested in another checkout, a root
  outside any checkout and an inherited `GIT_DIR`. The form of the lookup
  joins the hardening list of RFC-0040 "Security and privacy" with the
  code.
- `R1-RISK-03`: the environment proof of `since` in a real checkout, a
  linked worktree included.
- `R1-RISK-06`: the order in [Sequence](#sequence) and the rollback above
  answer it; the pull request lists the adjusted cap tests under
  `## Test changes`.
- `R1-REC-02`: keep the diagnostic codes `rfc-summary-row-cap` and
  `rfc-summary-total-cap` for the warnings, keep the shipped row measure,
  and use one `since` helper in `tools/governance`.
- `R1-REC-05`, remaining part: test cases for the row subject form, the
  subject order, and a file and a row over their caps at once.

[528]: https://github.com/nobul-tech/viewsesh/issues/528
