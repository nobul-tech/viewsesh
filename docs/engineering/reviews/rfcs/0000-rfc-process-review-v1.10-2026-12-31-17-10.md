# RFC-0000 Review: RFC-lite process (v1.10)

- Review of: [RFC-0000](../../../../rfcs/0000-rfc-process.md)
- Normative status: Non-normative review record (requirements live exclusively
  in RFC-0000)

## REV-0000-01: Round summary and verdict

```text
VERDICT: needs-author
TARGET: rfcs/0000-rfc-process.md (v1.10, be0779c3...0f272ebd, #426)
ROUND: 6
PASSES: 0, 1, 2, 3, 4
SUBAGENTS: 5 dispatched, 5 completed
OBJECTIONS: 0
CORRECTIONS: 1
RISKS: 18 (18 resolved, 0 unresolved)
RECOMMENDATIONS: 40 (40 resolved, 0 unresolved)
UNRESOLVED-FEEDBACK: 0
DISPOSITION-LEDGER: complete
BLOCKING: R6-COR-01 (the sentence the ruled fix for R5-REC-03 added at docs/engineering/reviews/RRR-TEMPLATE.md:55-57 says the checker "may scan more lines than this definition, never fewer"; a probe shows the scanner skipping a comment opener that the definition places outside every fence, so the claim is false); the review is past the Round 5 ceiling with this one finding open (REQ-GOV-023)
EVIDENCE: verification-only round under the commander's standing ruling of 2026-12-31 for a review that reaches the Round 5 ceiling with zero objections; pinned 0f272ebd02842024830a3249b7b78c61e16f8be444ab378fc3bbd19b4c12bb9b against merge base be0779c3; delta is the one commit 0f272ebd after 01ff010a (9 files, no history rewrite); reviewer prompt, skill and profile from the merge base (REQ-HRN-181) with docs/engineering/reviews/RRR-TEMPLATE.md from the pinned commit because it is absent at the merge base (partial bootstrap); rfcs/0000-rfc-process.md, docs/engineering/rfcs/0000-rfc-process-test-plan.md, docs/engineering/reviews/{RRR-TEMPLATE,README}.md, tools/repo-check/test/review-reports-bounds.test.ts, tools/governance/src/{review-schema,governance-sync}.ts, tools/repo-check/src/review-reports.ts, tools/md-lint/src/pr-review-check.ts, docs/engineering/context-profiles.md, docs/decisions.md (D1062-001, D40ff-008, D8efc-002, D2f16-017, D7141-041); sibling RFC-0005 (REQ-HRN-183, REQ-HRN-254); issues #501 and #510 (both open, #510 unchanged since before the delta), #476, #499; audit:reviews, check:refs, lint:md, agents:sync --check and governance:sync --check exit 0; 143 of 143 tests pass in the eight review test files; all 11 ruled Round 5 items meet their resolution conditions on disk; the integration half of R5-RISK-02 is ruled and unproved at the pin; the ledger cites the ruling in words because its decision row is recorded in another pull request
REPORT: docs/engineering/reviews/rfcs/0000-rfc-process-review-v1.10-2026-12-31-17-10.md, docs/engineering/reviews/rfcs/0005-agent-harness-review-v1.35-2026-12-31-17-10.md
```

## REV-0000-02: Subagent dispatch and consolidation

- **Scope of this round:** Round 5 halted at the ceiling with zero
  objections and 11 open findings on RFC-0000. Under the commander's
  standing ruling of 2026-12-31 for that case, the session commander ruled
  the items, the author applied the fixes in one delta commit, and this
  round verifies those fixes and nothing else. A new finding is raised only
  where a ruled fix is itself wrong or contradicts existing text; other
  points are listed below as observations for follow-up.
- **Pinned revision:**
  `0f272ebd02842024830a3249b7b78c61e16f8be444ab378fc3bbd19b4c12bb9b`
  against merge base `be0779c3`. The delta is the one commit `0f272ebd`
  after `01ff010a` (the Round 5 reports): nine files, of which five belong
  to this RFC (the RFC, its test plan, `RRR-TEMPLATE.md`, the reviews
  `README.md` and one test file). No history rewrite (`REQ-GOV-024`).
- **Base-commit reviewer sources (`REQ-HRN-181`):** The orchestrator ran
  with the `origin/main` role prompt and read the skill and profile from
  the merge base through `git show`. `RRR-TEMPLATE.md` is absent there, so
  the pinned copy governed this report (partial bootstrap).
- **Dispatch:** `5 dispatched, 5 completed`, zero retries, all concurrent.
  The full fan-out of the skill was narrowed to targeted verification, one
  worker per pass, each given only the ruled items its pass raised in Round
  5, their resolution conditions, the delta and the matching ledger rows.
  The harness offers no `research` agent type, so each worker ran as a
  general-purpose agent under written read-only limits. Pass 0 took
  `R5-RISK-01`, `R5-REC-01` and `R5-REC-02`; Pass 1 took `R5-REC-01` and
  the in-place, version and single-source checks; Pass 2 took `R5-REC-03`
  to `R5-REC-06`; Pass 3 took `R5-COR-01`, `R5-REC-07` and the line-feed
  half of `R5-RISK-01`; Pass 4 took `R5-RISK-02`, `R5-REC-08`, `R5-REC-02`
  and ran the checks and tests. Afterwards `git status --short` showed the
  round's sibling report alone, before this file was written.
- **Agreement:** Every item verified by two passes got the same result from
  both (`R5-REC-01` from Passes 0 and 1, `R5-REC-02` from Passes 0 and 4,
  `R5-RISK-01` from Passes 0 and 3).
- **Raised (1):** Pass 2 found that the sentence the fix for `R5-REC-03`
  added is false for one input. The orchestrator reran the probe and read
  the scanner; the result holds. The Round 5 condition offered that
  sentence word for word on the premise, recorded in Round 5, that every
  difference makes the checker scan more lines. The premise is wrong when
  two of the differences combine, so the fix states something untrue about
  the code. It is `R6-COR-01`, classed as Round 5 classed the G1 row: text
  that records behavior its stated input does not produce.
- **Considered and kept as an observation:** Pass 2 also reported that the
  exit `3` row added for `R5-REC-06` ("a read the operating system refuses
  included") sits beside `REQ-GOV-032` and test plan row N16, which give
  exit `2` for an "unreadable" template. For a template the operating
  system refuses to open, the code exits `3`, so the new row is true and
  the requirement row is broader than the code. Round 5 recorded exactly
  this gap and offered the exit `3` row as one of two ways to close it;
  the ruling adopted that condition with the gap in view. The fix adds no
  new information and applies the condition as ruled, so it is not
  reopened here. Follow-up below.
- **Observations for a follow-up issue (not findings):**
  - Exit codes for refused reads: narrow "unreadable" in `REQ-GOV-032` and
    N16 to failures found before the file is opened (the code exits `2` or
    `1` for those), or map a refused open to exits `2` and `1` with an N16
    case, the other branch of the Round 5 condition.
  - `RFC` "Reviewer profile room" still says "about 3,000 characters"; the
    regenerated `docs/engineering/context-profiles.md` shows 1,705 at the
    pin. The figure changes again when the branch is replayed after `#499`,
    so refresh it then.
  - `RRR-TEMPLATE.md` workflow step 3 says "a second such failure" where
    the RFC and test plan row N41 now say "A second failure of either
    kind". Step 4 ties the defect rerun to the cap of step 3, so the
    meaning agrees; the wording could match.
  - Test plan, G-row introduction: "Each is a residual risk" follows the G4
    sentence, though G4 fails closed and the RFC bullet lists G2 and G3;
    and "until `#510` lands" has no end for a line-feed name, which `#510`
    does not reach (row G2 says so).
  - "Gate inputs" pre-merge check: `git diff --name-only -z` prints names
    byte for byte (confirmed in a temporary repository) but is hard to read
    on a terminal; the check holds only names that open with an RFC number;
    and a second `VERDICT:` line also holds a body the gate would pass (an
    ignored short run), which is stricter than the gate.
  - Issue `#501` records the `pr-review-check.test.ts` retest that turns
    red after a rollback. It does not record that `pr-body.test.ts` passes
    whether or not a false positive is fixed; its body could gain that
    line.
  - The proof-gap note still ties its cases to `REQ-GOV-034` being
    untested, while N53 proves `REQ-GOV-030` and `REQ-GOV-032`. The wording
    predates the delta.
  - `RFC-0005` "Residual risk (T16)" still lists "a change to a file
    already modified at dispatch" as unseen by the write-scope check; the
    dispatch record with object hashes now sees it. The text understates
    the check and belongs to the sibling review.
  - `git status --porcelain` shows an untracked directory as one line, so
    the dispatch record misses a new file written inside a directory that
    was already untracked unless untracked files are listed one by one.
  - `check:refs` prints one warning on unchanged text (`RFC` line 747).
- **For the pull request body:** `RRR-TEMPLATE.md` asks a `Ruled` row to
  cite the ruling's decision ID. The ledger cites the commander's ruling in
  words because its decision row is recorded in another pull request and
  is absent at the pin. The rows were judged on the delta commit and their
  `file:line` evidence; the ID should be added once the row is on this
  base.
- **Convergence (`REQ-GOV-023`):** Open totals are 23, 27, 18, 14, 11 and
  now 1 (0 + 1 + 0). All 11 Round 5 items are closed. One finding raised
  this round is open past the Round 5 ceiling, so the orchestrator halts
  with `VERDICT: needs-author`.
- **Suggested resolution for the ruling (`D7141-071`):** `R6-COR-01` closes
  with a text edit of about three lines in `RRR-TEMPLATE.md` and no code
  change: state the scanner's three fence rules in the definition and drop
  "never fewer". The same standing ruling fits: the session commander
  rules it, the author applies it in one delta commit, and one check
  confirms the edited sentence against the probe input below. No other
  item needs another round.

## REV-0000-03: Consolidated findings

Line numbers refer to the pinned commit. `TPL` is `RRR-TEMPLATE.md`.

### Pass 0: Specification precision, evidence and EARS verifiability

None. The three decision IDs on lines the delta adds have rows in
`docs/decisions.md` at the pin (`REQ-GOV-034`).

### Pass 1: Problem framing, scope, UX and alternatives

None. The delta edits one requirement row, `REQ-GOV-033`, which exists only
on this branch; no row from `REQ-GOV-001` to `029` changes against the
merge base; the version stays `v1.10` with one inline `Versions:` entry.

### Pass 2: Architecture, data model, interfaces and bounded paths

```text
[R6-COR-01] Pass 2 | docs/engineering/reviews/RRR-TEMPLATE.md:53-58; tools/governance/src/review-schema.ts:177-190 | Authority: RFC-0000 REQ-GOV-031, REQ-GOV-032, REQ-GOV-020, P7, P8
Finding: The sentence added for R5-REC-03 says the checker "follows CommonMark fence lines without tracking list items or block quotes and may scan more lines than this definition, never fewer". The definition above it says a closing line has "nothing after it" and sets no indent limit for it, and that three or more backticks open a fence. The scanner accepts a closing line that ends in spaces or tabs, takes at most three leading spaces on it, and refuses a backtick opener whose info string holds a backtick. When a closing line with trailing spaces is followed by another fence line, the scanner is inside a fence where the definition is outside one, so it scans fewer lines than the definition says. A reader or test author who takes the definition as a lower bound expects a comment opener there to be flagged; it is not. A renderer treats the line as code as well, so no verdict is hidden; the defect is the false statement in the single-source schema.
Evidence: Probe against the pinned validator, appending six lines to a passing report: a three-backtick line; a three-backtick line with two trailing spaces; a three-backtick line; a comment opener; three backticks followed by an info string that holds a backtick; a three-backtick line. Result: zero defects. Control with the comment opener alone: one defect naming its line. review-schema.ts:188 allows trailing spaces and tabs on a closer; review-schema.ts:183 returns no opener for a backtick in the info string. Pass 2 and the orchestrator ran the probe separately with the same result.
Resolution condition: TPL:53-58 states the three rules (a closing line may end in spaces or tabs and takes up to three leading spaces; a backtick opener whose info string holds a backtick opens nothing) so the definition equals the scanner, or the sentence drops "never fewer" and says where the checker scans fewer lines; and the probe input above gives the outcome the text states.
```

### Pass 3: Security, hostile input, privacy and forensic integrity

None. The lines the delta adds hold no home path, email address or session
shorthand (`P11`).

### Pass 4: Operability, rollout, migration and verification

None.

## REV-0000-04: Disposition Ledger

Audit of the author's ledger for the 11 Round 5 findings, handed to the
orchestrator as a sanitized scratch file (`REQ-GOV-024`). The Round 5 report
closed every Round 1 to 4 ID, so none is carried. Every row is `Ruled`
under the commander's standing ruling of 2026-12-31 and cites the delta
commit and `file:line` evidence; each was opened at the pinned commit by
its pass worker and spot-checked by the orchestrator. A Round 5 ID closes
when its Round 5 resolution condition is met on disk. `TP` is the test
plan supplement, `TPL` is `RRR-TEMPLATE.md` and `RDM` is the reviews
README.

| ID | Code | Disposition | Evidence |
| --- | --- | --- | --- |
| `R5-COR-01` | `COR` | `Ruled` | Verified: `0f272ebd`, TP:145 names a visible line that does not start with `VERDICT:` (a bold line); a probe on the pinned parser gives zero defects and a parsed verdict of `pass` for that input, and two `VERDICT:` lines for a plain one. TP:130-133 separates G1 to G3 from G4, true of each row at TP:145-148. Closed. |
| `R5-RISK-01` | `RISK` | `Ruled` | Verified: `0f272ebd`, RFC:674-680 takes line-feed names out of `#510` and the second guard, says review alone guards them and names the merging session commander with a pre-merge command; the same lines give the adjacent-blocks route its trigger, a second `VERDICT:` line. TP:146 agrees. The trigger pattern (`tools/md-lint/src/pr-review-check.ts:62`) and the governance file pattern (`tools/governance/src/governance-sync.ts:96`) both miss a line-feed name (probe). Issue `#510` is open and unchanged since before the delta. Resolved. |
| `R5-RISK-02` | `RISK` | `Ruled` | Verified, text halves: `0f272ebd`, RFC:691-695 names an `RFC-0005` `REQ-HRN-254` failure of `npm run agents:sync` for `rfc-reviewer` beside the start of `#476`; RFC:636-637 narrows the `git log` to the triggered RFC files, their supplements and the template. Integration half: ruled (land `#499` first, then replay this branch); it cannot be shown at the pin and the calling session proves `npm run agents:sync -- --check` exit `0` after the replay. At the pin that command exits `0` with room of 1,705. Resolved by ruling; proof of the integration half pending. |
| `R5-REC-01` | `REC` | `Ruled` | Verified: `0f272ebd`, RFC:162 directs the calling session to commit the report, correct `REPORT:` and keep exactly one block, and the author to record the compliance verdict, with the retest kept; it agrees with TPL:260-262 (workflow step 6) and RFC:367-369. No line in the four files still gives `REPORT:` to the author. Resolved. |
| `R5-REC-02` | `REC` | `Ruled` | Verified: `0f272ebd`, TP:167-175 lists N53 with the same owner and trigger and counts six cases; N53 is the row at TP:61 and no test file names it. Resolved. |
| `R5-REC-03` | `REC` | `Ruled` | Verified against its condition: `0f272ebd`, TPL:55-57 holds the condition's second branch word for word. Closed as ruled. The sentence itself is false for one input: `R6-COR-01`. |
| `R5-REC-04` | `REC` | `Ruled` | Verified: `0f272ebd`, RFC:409-412 and RFC:422-423, TPL:252-255 state the later-minute path, the removal of the defective uncommitted report and the one-rerun cap before a hold under `REQ-GOV-003`; TP:60 (N41) agrees. Resolved. |
| `R5-REC-05` | `REC` | `Ruled` | Verified: `0f272ebd`, TPL:233-238, RDM:47-51 and RFC:415-418 define a change as a difference from the dispatch record, which holds the object hash of each dirty file; TP:60 agrees. Resolved. |
| `R5-REC-06` | `REC` | `Ruled` | Verified: `0f272ebd`, TP:81 names the grammar-valid absent report and its diagnostic; `tools/repo-check/test/review-reports-bounds.test.ts:353-360` asserts exit `1` and `review report file does not exist` inside a passing test; RFC:458 says a read the operating system refuses exits `3`, which a probe on a temporary copy confirms for a report and for the template. Resolved as ruled. The remaining gap between that row and `REQ-GOV-032` is listed in `REV-0000-02`. |
| `R5-REC-07` | `REC` | `Ruled` | Verified: `0f272ebd`, RFC:662-666 and RFC:675-680 each name the merging session commander and a pre-merge check; RFC:725 points the security table row to the gate-inputs residual risk. The name check lists line-feed and backslash names byte for byte (temporary repository). Resolved. |
| `R5-REC-08` | `REC` | `Ruled` | Verified: `0f272ebd`, RFC:595-601 cites issue `#501` as owner of the gap in the retest for the one-block check and the fourteen-field recognition; `#501` is open and records the retest that turns red after the rollback. Resolved. |

Result: 11 of 11 answered within their allowed dispositions and verified on
disk; zero missing, evaded or contradicted entries; every cited line range
holds the text it claims; the ledger holds no home path, email address or
transcript text. The decision ID for the ruling is absent, as stated in
`REV-0000-02`. `DISPOSITION-LEDGER: complete`.

## REV-0000-05: Verification evidence

- **Revision:** `git rev-parse HEAD` returned the pinned commit for the
  orchestrator and all five workers; the working tree was clean before
  dispatch.
- **Delta:** `git show --stat 0f272ebd` lists nine files;
  `git diff 01ff010a 0f272ebd -- rfcs/0000-rfc-process.md` changes one
  requirement row (`REQ-GOV-033`), and the diff against `be0779c3` removes
  or alters no row from `REQ-GOV-001` to `029` (Pass 1).
- **Decision commitment (`REQ-GOV-034`):** `D1062-001`, `D40ff-008` and
  `D8efc-002`, the decision IDs on added lines, have rows in
  `docs/decisions.md` at the pin (Pass 0).
- **Checks run at the pinned commit (Pass 4):** `npm run audit:reviews`
  exit `0`; `npm run check:refs` on the four specification files exit `0`
  (one warning on unchanged text); `npm run lint:md` on those files exit
  `0`; `npm run agents:sync -- --check` exit `0`;
  `npm run governance:sync -- --check` exit `0`.
- **Tests run at the pinned commit (Pass 4, macOS):**
  `review-schema.test.ts` 12 of 12, `review-reports.test.ts` 8 of 8,
  `review-reports-bounds.test.ts` 7 of 7 (the added N15 assertion runs in
  its fourth test), `pr-review-check.test.ts` 32 of 32,
  `pr-review-gate.test.ts` 22 of 22, `pr-review-report.test.ts` 3 of 3,
  `pr-body.test.ts` 54 of 54, `doc-review-exempt.test.ts` 5 of 5.
- **Probes (untracked scratch and temporary directories, no tracked file
  changed):** the verdict parser and report validator on the G1 input with
  a bold and a plain visible line (Pass 3); the trigger and governance file
  patterns on line-feed and backslash names (Passes 0 and 3);
  `git diff --name-only -z` on such names in a temporary repository (Pass
  3); the audit command on a temporary copy with an absent report, an
  unreadable report, an unreadable template and unreadable directories
  (Pass 2); the report validator on the fence input of `R6-COR-01` (Pass 2,
  rerun by the orchestrator).
- **Orchestrator spot-checks on disk:** `review-schema.ts:173-204`; RFC
  lines 655-695 and the `REQ-GOV-033` row; TP:128-175; the bodies and state
  of issues `#501` and `#510`; a phrase search of the four specification
  files for stale twins of the old wording (none found); `RFC-0005`
  lines 1626-1635.
- **Clean spot-checks:** no "five cases" remains in the test plan; the
  added lines hold no home path, email address, session shorthand or
  mission name (Pass 3); `git status --short` after the workers showed the
  sibling report of this round alone.
- **Not verified:** the integration half of `R5-RISK-02` (no merge or fetch
  was run; proof follows the replay after `#499`); rendering of the G1
  input on GitHub; names with invalid UTF-8 bytes; the Windows and Ubuntu
  runs; the live pull request proof of the gate (`P8`); the full
  `npm run check` run.
- **Report validation:** `npm run check:review` on this file after writing;
  the calling session owns `git add`, `git commit` and `git push`
  (`D8efc-002`).
