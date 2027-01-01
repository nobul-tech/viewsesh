# Soft budgets and summary caps plan (#528)

This plan carries [#528][528] from reviewed requirement rows to working
generators: an over-budget context profile, or a generated summary over its
size cap, becomes a recorded overflow that blocks nothing, and only a
profile total over the context-window bound fails. The ruling is `D2f16-048`
in [decisions.md](../../decisions.md); the requirements are `REQ-HRN-294` to
`296` in [RFC-0005](../../../rfcs/0005-agent-harness.md) and `REQ-GOV-077` to
`079` in [RFC-0040](../../../rfcs/0040-governance-lifecycle.md). The plan
moved to `docs/plans/completed/` when [#528][528] closed (`REQ-PRC-100`,
`D65ce-045`).

v1.10 (2027-01-01, `#475`): moved to `docs/plans/completed/` with its
relative links rewritten; the status lines read in the past tense.
v1.9 (2027-01-01, `#475`): independent doc review: records step 7 as
done (pull request #554, squash `f26c18f4`, [#528][528] closed) and the
`REQ-HRN` numbers #475 took.
v1.8 (2027-01-01, `#475`): labels `REQ-ISS-016` superseded in the test
changes, since `REQ-ISS-018` supersedes it.
v1.7 (2027-01-01): adds the two `REQ-HRN-071` tests for reported
overflow-record skips to the test changes.
v1.6 (2027-01-01): the test changes match the branch's test diffs.
v1.5 (2027-01-01): records the citation sweep and the `P17` and `P22`
update as done, `F-GOV-005` as `passing` and `npm run check` at exit 0.
v1.4 (2027-01-01): marks the closing-round text items done and defers the
row order of `REQ-HRN-295` to its next amendment.
v1.3 (2027-01-01): records the tests, the code and the research index
trim, the replay onto `main` with its commit mapping, the remaining
failures of `npm run check` and `npm run audit:refs`, the test changes for
the pull request and what the shipping owner does next.
v1.2 (2026-12-31): the Sources line follows the third review round.
v1.1 (2026-12-31): names the owner of the sequence, has step 2 commit the
regenerated files and records the second review round's deferred findings.

## Where the work stands

- Done on the branch: the decision row, the six requirement rows with their
  test-plan cases, the failing tests and their pre-implementation review,
  the code, the adjusted existing tests, the research index trim, the
  feature map, the closing-round text, the citation sweep and the `P17` and
  `P22` wording. `F-HRN-294` and `F-GOV-005` are `passing`
  (`npm run features:check` runs their suites green).
- `npm run check` exits 0 with 2,995 tests green, and `npm run audit:refs`
  reports no blocking finding.
- Step 7 is done: pull request #554 merged as `f26c18f4` and closed
  [#528][528], so this plan moved to `docs/plans/completed/`.
- At that merge no profile was over its budget and no summary over its cap,
  so `docs/engineering/context-profiles.md` had no `## Overflows` table and
  the `overflows` array of `docs/engineering/governance-index.json` was
  empty. The research summary was 6,578 of its 8,000 characters.

## Sequence

Owner: the agent the session commander assigns to ship [#528][528]; it
carries steps 5 to 7 and reports to the session commander.

1. **Failing tests (done).** `tools/agent-sync/test/soft-budgets.test.ts`
   and `tools/governance/test/soft-caps.test.ts`, 22 requirement-named
   tests, committed red and reworked once. The second pre-implementation
   review (`REQ-PRC-134`) returned `PRE-IMPL-VERDICT: pass`, 22 of 22; the
   pull request copies its block into `## Evidence`.
2. **Generators (done).** `tools/agent-sync/src/sync.ts` changes little
   and calls the new `tools/agent-sync/src/overflows.ts` for the
   three-way rule of `REQ-HRN-294`, the `## Overflows` table of
   `REQ-HRN-295` and the soft research summary cap of `REQ-HRN-296`.
   `tools/governance/src/governance-sync.ts` reports the two
   `rfc-summary.md` caps as warnings and writes `overflows` (`REQ-GOV-077`,
   `REQ-GOV-078`). One helper, `tools/governance/src/overflow-since.ts`,
   resolves `Since` for both tools in write runs only; `--check` never
   reads `HEAD`, so shallow clones and detached checkouts pass. A write run
   that replaces a missing or malformed `Since` reports one warning
   (`REQ-HRN-071`).
3. **Existing tests (done).** Adjusted as listed under
   [Test changes](#test-changes-for-the-pull-request).
4. **Research index (done).** The rows for notes `7141-1` to `7141-12`
   moved to `docs/research/README-history.md`.
5. **Citation sweep (done).** Replace the citations listed under
   [Stale citations](#stale-citations) and run `npm run audit:refs` until
   it reports no blocking finding, then `npm run check` until it exits 0.
   Each `rfcs/*.md` file the sweep edits needs a verification-only
   `rfc-reviewer` report (citation-only diff, blocking findings only) in
   the closing review round, because the pull request gate asks for a
   `REPORT` entry for every changed RFC once the pull request has a verdict
   block, and the `EXEMPT: mechanical` line does not apply then. A report's
   version must equal the RFC's frontmatter version at the head commit, so
   any `Versions:` bump goes in before its report. Prove the whole `REPORT`
   block with `npm run ci:doc-review -- --rfc-only` before the pull request
   opens. The same closing round takes the open
   [deferred review findings](#deferred-review-findings) that ask for text
   with the code: the dated vendor figure in `REF-0005-12`, the form of the
   `since` lookup in the RFC-0040 "Security and privacy" hardening list, and
   who reads the overflow record (`R1-REC-05`). `R1-RISK-10` and
   `R2-REC-02` wait for the next edit of the rows they name, after #528.
6. **Principles (done).** Update the `P17` and `P22` wording of
   `docs/design-principles.md` to the soft limits of `D2f16-048` (`P22`
   still names superseded `REQ-GOV-071`), move the previous version entry
   to `docs/design-principles-history.md`, run `npm run agents:sync` and
   check the 24,000-byte Antigravity rule cap.
7. **Review and delivery (done, #554).** Independent `code-reviewer` and
   `compliance-verifier` runs on the code, `doc-reviewer` on each changed
   non-generated Markdown file not yet reviewed, `F-GOV-005` to `passing`
   once `REQ-GOV-079` is proved, a `docs/progress.md` entry, then
   `npm run pr:preflight` and a pull request that closes [#528][528] through
   [`pr-ship`](../../../agents/skills/pr-ship/SKILL.md). The body carries
   `## Decision rollout` (`docs/decisions.md` changed), `## Test changes`,
   the pre-implementation verdict in `## Evidence`, and
   `## Environment evidence` for the `agents/` and generated harness paths.

Rollback is a revert of the pull request's squash commit: the hard checks
return with the previous generator.

## Replay onto main

The branch was replayed onto `main` at `755cc07b` after the CodeQL policy
change (#551) merged, before the first test commit. The committed review
reports name the commits from before the replay; the pull request body
carries this mapping, old to new:

| Before | After | Subject |
| --- | --- | --- |
| `d3833396` | `93da664c` | record `D2f16-048` |
| `e5cd9575` | `678e47c4` | soft limits in RFC-0005 and RFC-0040 |
| `52f9714f` | `f0ed95e7` | feature map and rule citations |
| `5269c72f` | `377befa7` | round 1 review reports |
| `39bb13fb` | `8c7fc583` | per-row cap named in `D2f16-048` |
| `e14033f9` | `234ace01` | round 1 answers |
| `919c1446` | `80df9fe8` | this plan |
| `7acca314` | `0d0c396c` | round 2 review reports |
| `3223091b` | `34113e26` | round 2 answers |
| `603da0e9` | `96b878d5` | round 3 review reports |
| `737b6c7e` | `909c51ba` | round 3 answers |
| `0f56f70d` | `735b0b41` | round 4 review reports |

The replay kept every decision row of `main` and put the branch's version
entry of `docs/decisions.md` (now v1.94) above the one `main` added.

## Test changes for the pull request

- `REQ-HRN-250`: the profile test drops superseded `REQ-HRN-254` from its
  title; an over-budget profile or resolution now exits 0 with one
  `REQ-HRN-294` warning.
- `REQ-HRN-006`: the research summary test's over-cap control now exits 0
  with a warning and the shorten remedy (`REQ-HRN-296`); `D2f16-048`
  replaces superseded `D8326-007`.
- `REQ-HRN-006`: the real research summary test checks that the summary
  warns exactly when it is over its cap, in place of the hard 8,000 limit,
  and that an over-cap warning points to `docs/research/README-history.md`.
- `REQ-GOV-079`: the `codexBindings` test, retitled from superseded
  `REQ-GOV-093`; its over-budget control now exits 0 with a warning.
- `REQ-GOV-079`: the environment test, retitled from superseded
  `REQ-GOV-093`, checks every real profile against the 1,750,000-character
  bound in place of its budget and expects `REQ-GOV-077` in the `RFC-4`
  rule check; its pointer check for the rules file and the `rfc-writer`
  prompt and profile takes `REQ-GOV-077` only.
- `REQ-HRN-250`: the `compliance-verifier` profile test drops superseded
  `REQ-HRN-254`; its over-budget control now exits 0 with an
  `## Overflows` row.
- Superseded `REQ-ISS-016`: two comments cite `REQ-HRN-294` and superseded
  `REQ-HRN-254`; the assertions stay as on `main`, because the row keeps its
  ID by ruling under `D2f16-026` (Round 5 finding `R5-COR-01`).
- `REQ-GOV-077`: the summary test, retitled from superseded `REQ-GOV-071`;
  row and file caps now give a warning and an `overflows` entry at exit 0,
  and the expected `rfc-summary.md` header cites `REQ-GOV-077`. The file's
  header comment cites `D2f16-048` in place of superseded `D8326-013`.
- `REQ-GOV-078`: the index property test, retitled from superseded
  `REQ-GOV-073`, expects the `overflows` key.
- `REQ-GOV-078`: the two tests of
  `tools/governance/test/governance-sync-superseded.test.ts`, retitled from
  superseded `REQ-GOV-073`.
- `REQ-HRN-014`: the duplicate-sentence test's title cites `D2f16-048` in
  place of superseded `D8326-007`.
- `REQ-HRN-289`: a comment in `tools/agent-sync/test/sync.test.ts` cites
  `D2f16-048` in place of superseded `D65ce-011`.
- `REQ-HRN-071`: a new `soft-budgets.test.ts` test with `REQ-HRN-295`
  asserts that a write run reports one warning per skip (an `## Overflows`
  table with a changed header, a row with an empty or repeated `Subject`)
  and that `--check` names a changed header, answering a code-review
  finding.
- `REQ-HRN-071`: a new `soft-caps.test.ts` test with `REQ-GOV-078` asserts
  that a write run reports one warning per skip (an unparsable index, a
  non-array `overflows`, an entry that is not an object, has no string
  `subject` or repeats one), answering a code-review finding.

## Order against other open work

- The agent definition sync change (#475, which generates every dispatched
  agent type on all five harnesses with all tools and models) also edits
  `tools/agent-sync/src/` and RFC-0005. Its RFC-0005 rows take
  `REQ-HRN-186` to `189` of the `186` to `191` reserved for it; this
  plan's are `REQ-HRN-294` to `296`.
  The two changes meet in `sync.ts`, where this one changes about 75 lines,
  and in the existing-test edits above; the later of the two replays onto
  the earlier.
- The CodeQL policy change (#551) has merged, so `rfcs/0004-threat-model.md`
  no longer waits.

## Stale citations

All cleared by the sweep of step 5: the four `agents/` files changed only
their citation tokens, so #475 meets no wording change there. The 51
blocking findings of `npm run audit:refs` left on the branch before it cited
superseded `D65ce-011`, superseded `D65ce-013`, superseded `D8326-007`,
superseded `D8326-013`, superseded `REQ-HRN-254`, superseded
`REQ-GOV-071`, superseded `REQ-GOV-073` or superseded `REQ-GOV-093`. Rows
whose obligations stay the same keep their IDs and are logged in
`Versions:` (`D1062-001`).

| File | Findings | Waits for |
| --- | ---: | --- |
| `rfcs/0000-rfc-process.md`, its `-reference.md` and `-test-plan.md` | 7 | nothing |
| `rfcs/0004-threat-model.md` | 2 | nothing |
| `rfcs/0014-harness-evaluation.md`, its `-reference.md`, `-rollout.md` and `-test-plan.md` | 13 | nothing |
| `rfcs/0018-harness-claude-code.md`, `rfcs/0041-github-issue-governance.md` and its `-reference.md`, `rfcs/AGENTS.md` | 7 | nothing |
| `agents/prompts/rfc-writer.md`, `agents/prompts/compliance-verifier.md`, `agents/profiles/rfc-writer.md`, `agents/profiles/issue-writer.md` | 9 | #475, where it edits the same file |
| `docs/design-principles.md` (`P22`, step 6), `docs/AGENTS.md`, `docs/engineering/agentic-development.md`, `docs/engineering/harness-parity.md` | 5 | nothing |
| `docs/features.json` (a `REQ-GOV-*` range over superseded rows), `docs/plans/424-unified-governance-lifecycle.md`, `docs/plans/425-github-issue-governance.md`, `docs/progress.md`, `docs/research/README.md` (two version entries) | 8 | nothing |

## Deferred review findings

Findings of the RFC review that this plan carries for [#528][528]. Each
names its report under `docs/engineering/reviews/rfcs/`; those the tests
and code already answer are marked done.

From `0005-agent-harness-review-v1.36-2027-01-01-03-56.md`:

- `R1-RISK-02`, remaining parts: done; the tests pin the order of
  `## Overflows` rows, the `Subject` of a profile with its resolution, and
  the printing of a failing seed.
- `R1-RISK-07`, remaining part: done; the `HEAD` lookup runs in the
  generated tree's own checkout with inherited `GIT_*` variables removed,
  and a test covers an inherited `GIT_DIR`.
- `R1-RISK-10`: the next successor of `REQ-HRN-173` drops the
  405,000-character figure from its list of physical delivery limits.
- `R1-REC-04`: done; the tests pin a negative `Room` for a subject over its
  budget.
- `R1-REC-05`: done; RFC-0005 "Context profiles" names who reads the
  overflow record and when a standing row is reviewed.

From `0005-agent-harness-review-v1.36-2027-01-01-04-32.md`:

- `R2-RISK-01`: done; the tests pin that a `Since` of `none` is carried
  forward unchanged once `HEAD` names a commit, as the row reads.
- `REQ-HRN-295` row order: the generator orders `## Overflows` rows by the
  byte order of `Subject`, which the row does not state; the next amendment
  of the row adds it, after #528.
- `R2-REC-02`: "Context profiles" says what the brief names stays
  selected up to the bound; the next edit of that sentence cites
  `REQ-HRN-173`, whose report-the-gap action applies above the bound.
- Sources: done; `REF-0005-12` gives the vendor's context-window figure,
  read on 2027-01-01 with its URL. Row `S10` of RFC-0005 and source `S5` of
  RFC-0040 cite a commit on `main` plus `D2f16-048`, so they need no later
  change (`R3-RISK-01` of the `04-54` reports).

From `0040-governance-lifecycle-review-v1.12-2027-01-01-03-56.md`:

- `R1-RISK-02`, remaining part: the code and tests are done (the lookup
  reads only the checkout whose top level is the root, with inherited
  `GIT_*` variables removed, and gives `none` when the root is not the top
  level of a checkout or git cannot be run). Done: the form of the lookup
  joins the hardening list of RFC-0040 "Security and privacy".
- `R1-RISK-03`: the environment proof of `since` in a real checkout, a
  linked worktree included, recorded under `## Environment evidence`.
- `R1-RISK-06`: done; the order in [Sequence](#sequence), the rollback and
  [Test changes](#test-changes-for-the-pull-request) answer it.
- `R1-REC-02`: done; the warnings keep the codes `rfc-summary-row-cap` and
  `rfc-summary-total-cap` and the shipped row measure, and one `since`
  helper serves both tools.
- `R1-REC-05`, remaining part: done; the tests cover the row subject form,
  the subject order, and a file and a row over their caps at once.

[528]: https://github.com/nobul-tech/viewsesh/issues/528
