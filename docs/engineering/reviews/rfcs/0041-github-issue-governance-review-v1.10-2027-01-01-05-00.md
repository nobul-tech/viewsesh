# RFC-0041 Review: GitHub issue governance (v1.10)

- Review of: [RFC-0041](../../../../rfcs/0041-github-issue-governance.md)
- Normative status: Non-normative review record (requirements live exclusively
  in RFC-0041)

## REV-0041-01: Round summary and verdict

```text
VERDICT: needs-author
TARGET: rfcs/0041-github-issue-governance.md (v1.10, #475) at commit 8c825237
ROUND: 5
PASSES: 0, 1, 2, 3, 4
SUBAGENTS: 5 dispatched, 5 completed
OBJECTIONS: 0
CORRECTIONS: 1
RISKS: 0 (0 resolved, 0 unresolved)
RECOMMENDATIONS: 0 (0 resolved, 0 unresolved)
UNRESOLVED-FEEDBACK: 0
DISPOSITION-LEDGER: complete
BLOCKING: R5-COR-01 the negative control of the REQ-ISS-018 row of TC-0041-01 (docs/engineering/rfcs/0041-github-issue-governance-test-plan.md:23) names no tree for its hand edit and asserts outcomes of npm run check that no test run inside npm run check can assert, so two test authors derive different tests
EVIDENCE: commit 8c825237 (amendment base 127291dd; main judged at e7df09c3); rfcs/0041-github-issue-governance.md; docs/engineering/rfcs/0041-github-issue-governance-test-plan.md; docs/engineering/rfcs/0041-github-issue-governance-history.md; the diff 127291dd to 8c825237 over those files, docs/features.json, rfcs/README.md and agents/rules/harness.md; rows REQ-HRN-187 of rfcs/0005-agent-harness.md and REQ-AGT-001 and REQ-AGT-003 of rfcs/0044-agent-types.md; REF-0044-03 of docs/engineering/rfcs/0044-agent-types-reference.md; docs/engineering/rfcs/0044-agent-types-test-plan.md; docs/engineering/rfcs/0005-agent-harness-test-plan.md; rfcs/0000-rfc-process.md (Amendments, Synchronized rounds, REQ-GOV-020, REQ-GOV-023, REQ-GOV-029); tools/agent-sync/src/sync.ts; tools/agent-sync/test/issue-writer-sync.test.ts; package.json; opencode.jsonc; docs/decisions.md rows D8efc-003, D8efc-004, D40ff-008, D2ffd-005, D2f16-036, D2f16-046, D2f16-047; npm run check:refs on the three RFC-0041 files (0 blocking, 0 warning); byte comparison of the superseded row and of the moved v1.7 entry against 127291dd (identical)
REPORT: docs/engineering/reviews/rfcs/0005-agent-harness-review-v1.36-2027-01-01-05-00.md, docs/engineering/reviews/rfcs/0041-github-issue-governance-review-v1.10-2027-01-01-05-00.md, docs/engineering/reviews/rfcs/0044-agent-types-review-v1.3-2027-01-01-05-00.md
```

One correction is open at the shared Round 5 ceiling, so the halt of
`REQ-GOV-023` applies: the author records the trade-off and the suggested
resolution below, the session commander rules it, the ruling is recorded as
`Ruled`, and one verification run follows. No objection is open.

## REV-0041-02: Subagent dispatch and consolidation

- **Pinned commit:** `8c825237`, the head of the branch at dispatch, with a
  clean tree. The amendment's base is `127291dd`; `main` is judged at
  `e7df09c3`.
- **Scope (narrow amendment):** v1.10 supersedes row `REQ-ISS-016` by
  `REQ-ISS-018`. Reviewed text: the two rows; the Design heading and
  paragraph "Five-harness rollout and evaluations"; the v1.10 `Versions:`
  entry and the move of the v1.7 entry to the history supplement; the
  sentence on the reserved `REQ-ISS` block; and the two `REQ-ISS-018` rows
  and the range sentence of the test plan. Unchanged text was in scope only
  where the amendment makes it wrong.
- **Round rules (`D2f16-036`):** this is the shared fifth round, the only
  round this text gets, and it raises blocking findings only. Non-blocking
  observations carry no ID and are handed to the calling session for the
  queue issue `#546`.
- **Dispatch:** five isolated read-only pass workers, one per pass, as
  `general-purpose` agents under read-only instructions, because Claude Code
  offers no `research` type. Pass 0 ran first and reported that ambiguity is
  localized, so Passes 1 to 4 ran in one parallel batch; none saw another
  pass's output. Five dispatched, five completed, no retry.
- **Raw blocking candidates:** three.
  - Pass 0 raised a correction and Pass 4 raised an objection on the same
    clause, the negative control of the `TC-0041-01` row; Pass 2 noted the
    same point as an observation. Merged into `R5-COR-01`. Class: correction,
    since the defect is a test-oracle error in one clause of a supplement row
    and no design choice is disputed.
  - Pass 4 raised a correction that the single failure clause of
    `REQ-ISS-018` names three triggers (sync drift, lint failure, budget
    overflow) while both test-plan rows carry a control for drift only.
    Pass 0 read the same text as compliant. Resolved for Pass 0's reading and
    dropped from the blocking class: `REQ-GOV-029` asks for one or more
    controls for "each distinct failure clause", the row holds one if-then
    clause with one response, and that clause has a control with input and
    outcome in each test-plan row. The lint and budget triggers are owned by
    rows the clause cites (`REQ-HRN-067`, `252`, `254`, `276`, `289`), whose
    controls stand in `TC-0005-22`, `TC-0005-25` and `TC-0005-40`. The
    superseded row had the same clause and no control at all, so the
    amendment lost no case. A pointer to those three cases is passed on as
    an observation.
- **Cross-pass agreement, checked by the orchestrator:** all five passes
  compared `REQ-ISS-018` with `REQ-ISS-016` clause by clause and reported the
  same result. Carried word for word: the three canonical sources and `P17`,
  the six-step workflow, the six core artifact paths and the `opencode.jsonc`
  baseline, `D8efc-003` and `D8efc-004`, the pointer to Proposed RFC-0039,
  `F-ISS-004` staying `failing`, the four budget rows and the instruction
  lint, the failure clause with file, owner, repair and retest, both proof
  tags and the target. Rewritten, as `REF-0044-03` specifies: the tool
  allow-list (now the write boundary of `REQ-HRN-187` and the keys of
  `REQ-AGT-003`) and OpenCode native agent generation (now the definitions
  of `REQ-AGT-001`, arriving with `#475`). Dropped: the phrases "in two
  milestones resolving `#425 -> #426 -> #431` cleanly", "(unblocks `#426`)"
  and "in `tools/agent-sync/src/sync.ts`", which state no testable
  obligation and whose sequencing stays in the Design paragraph.
- **No contradiction found between rows:** `REQ-ISS-018`, `REQ-HRN-187`,
  `REQ-AGT-001`, `REQ-AGT-003` and `REQ-ISS-017` agree on the `issue-writer`
  file set, its keys per directory and the condition under which `F-ISS-004`
  may pass.
- **Known at dispatch and not raised:** the repository-wide `audit:refs`
  failures on consumers of the five superseded IDs outside the amended
  files, which move in the generator change of the same pull request
  (`REF-0044-03`, "Order"); the "Proposed RFC-0044" label and the missing
  `requires` edge, which the acceptance commit of that pull request changes;
  and the generator and its tests being unchanged at the pinned commit.
- **Nits routed to `doc-reviewer`:** none.

## REV-0041-03: Consolidated findings

Pass 0 (merged with the Pass 4 finding on the same clause):

```text
[R5-COR-01] Pass 0 | docs/engineering/rfcs/0041-github-issue-governance-test-plan.md:23 | Authority: REQ-GOV-029, REQ-BLD-236, D8326-010, P14
Finding: [ears] The negative control of the REQ-ISS-018 row of TC-0041-01 cannot be written as stated, and two test authors would derive different tests. (a) It names no tree for the hand edit of the generated .opencode/agents/issue-writer.md; read as the live checkout, the edit races the tests that run the check against the repository root in the same run. (b) It asserts that npm run check exits non-zero and that "after npm run agents:sync both pass". TC-0041-01 places offline environment tests inside npm run features:check, and npm run check runs test:unit and features:check, so a test that spawns npm run check starts itself again without bound, and "both pass" needs the whole check chain green inside one test.
Evidence: the control reads "with one line edited by hand in the generated .opencode/agents/issue-writer.md, npm run agents:sync -- --check, and npm run check through it, exits non-zero naming that file, and after npm run agents:sync both pass". package.json:18 chains test:unit, then agents:sync -- --check, then features:check inside check; package.json:24 globs tools/*/test/*.test.ts into test:unit; test-plan lines 9 to 11 say offline runnable tests execute inside npm run features:check; the environment test at tools/agent-sync/test/issue-writer-sync.test.ts:504 runs the check against the repository root. The sibling control of TC-0041-02 (line 47) names "a fixture tree"; this one does not.
Resolution condition: the control names the tree it edits, asserts only commands that a test started by npm run check can run, and still ties the result to npm run check.
```

Suggested minimal fix (the control clause only; the rest of the row stays):
"negative control (`REQ-GOV-029`): in a synced temporary fixture tree passed
as `--root`, with one line edited by hand in the generated
`.opencode/agents/issue-writer.md`, `npm run agents:sync -- --check` exits
non-zero naming that file and directing `npm run agents:sync`, and after
`npm run agents:sync` it exits `0`; the `check` script of `package.json`
holds the step `npm run agents:sync -- --check`, through which
`npm run check` fails and recovers with it."

The fix was checked against the code at the pinned commit: `--root` is a
command-line option of `tools/agent-sync/src/sync.ts` (line 2346); a file
that differs on disk yields "generated file differs from its source. Run npm
run agents:sync to regenerate it." with the file's path (line 2292) and exit
status 1 (line 2369); sync mode rewrites a differing file; and
`package.json:18` holds the literal step. `REQ-AGT-001` requires the same
outcome for `.opencode/agents/` once the generator change lands.

Pass 1: None.

Pass 2: None.

Pass 3: None.

Pass 4: None beyond the finding merged into `R5-COR-01`.

## REV-0041-04: Disposition Ledger

RFC-0041 entered this pull request at the shared round number and has no
earlier round in it (RFC-0000, "Synchronized rounds"). There is no
prior-round finding to audit, so the ledger is complete with zero rows.

| ID | Code | Disposition | Evidence |
| --- | --- | --- | --- |
| none | none | none | RFC-0041 has no earlier round in this pull request |

## REV-0041-05: Verification evidence

- **Commit and tree:** `git rev-parse HEAD` printed `8c825237` (full hash
  checked) and `git status --porcelain` printed nothing before dispatch and
  again after the five passes handed back.
- **Read by the orchestrator:** the diff `127291dd` to `8c825237` over the
  three RFC-0041 files, `docs/features.json`, `rfcs/README.md` and
  `agents/rules/harness.md`, in full; rows `REQ-HRN-187`, `REQ-AGT-001`,
  `REQ-AGT-003`, `REQ-GOV-020`, `REQ-GOV-023` and `REQ-GOV-029`;
  `REF-0044-03`; RFC-0000 "Amendments" and "Synchronized rounds"; the
  report template; `TC-0044-01`; and the rows `TC-0005-22`, `25`, `40`, `51`
  and `55` of the RFC-0005 test plan. The generated index hunks of the whole
  diff were read in part only.
- **Superseded row and moved entry:** a byte comparison against `127291dd`
  reported the text of `REQ-ISS-016` after the prefix unchanged (1,789
  characters) and the v1.7 `Versions:` entry present once, byte for byte, in
  the history supplement and absent from the RFC. Pass 0 confirmed both with
  its own hash comparison. The prefix form "Superseded by REQ-ISS-018
  (v1.10)." follows RFC-0000 "Amendments"; three `Versions:` entries stay
  inline (v1.10, v1.9, v1.8).
- **References:** `npm run check:refs` on the three RFC-0041 files scanned 3
  files with 0 blocking and 0 warnings (orchestrator and four passes). Every
  `D*` ID the changed text cites (`D8efc-003`, `D8efc-004`, `D40ff-008`,
  `D2ffd-005`) is a row of `docs/decisions.md` at the pinned commit; every
  cited `REQ-*` ID is an active row; every citation of RFC-0044 and RFC-0039
  carries the Proposed label.
- **Orchestrator spot-checks of pass claims, rerun at the pinned commit:**
  `package.json:18` and `package.json:24` as quoted in `R5-COR-01`;
  `tools/agent-sync/src/sync.ts:2292`, `2346` and `2369`;
  `tools/agent-sync/test/issue-writer-sync.test.ts:470-481` (the drift loop
  that asserts the file name and `npm run agents:sync`) and `504-522` (the
  environment test against the repository root); test-plan lines 9 to 11;
  and the presence of `TC-0005-22`, `TC-0005-25` and `TC-0005-40`.
- **Checked clean by the passes:** the carry-over of every surviving clause
  (all five); the determinacy of the `TC-0041-02` control against the
  existing drift test (Passes 0 and 4); the `TC-0044-01` anchor (Passes 0
  and 4); budgets `REQ-HRN-252`, `254`, `276` and `289` staying reachable
  with two more definitions (Pass 2); one `issue-writer` surface for each of
  the five v0.0 harnesses (Pass 2); no safeguard stated in RFC-0041 resting
  on the removed allow-list, with `REQ-HOK-606`, `--body-file`, the
  `ISS-P11-001` check and the `REQ-HRN-187` boundary standing as written
  (Pass 3); no home path, personal address or transcript text in the changed
  text (Pass 3); the handoff text after the amended Design sentence and line
  endings under `.gitattributes` (Pass 4); `docs/features.json` `F-ISS-004`
  listing `REQ-ISS-018` and staying `failing` (Passes 2 and 4).
- **Not run:** `npm run check`, `npm test`, `npm run agents:sync` without
  `--check`, any generator and any harness command-line tool. The generator
  change this amendment specifies is not written at the pinned commit.
- **Not verified:** whether OpenCode applies the `instructions` of
  `opencode.jsonc` to subagents (no OpenCode build was run); the point is an
  observation and outside the blocking class.
- **Write scope:** the orchestrator wrote this report and no other tracked
  file. Pass workers wrote no file.
