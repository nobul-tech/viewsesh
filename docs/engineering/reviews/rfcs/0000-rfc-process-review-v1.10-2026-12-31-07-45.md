# RFC-0000 Review: RFC-lite process (v1.10)

- Review of: [RFC-0000](../../../../rfcs/0000-rfc-process.md)
- Normative status: Non-normative review record (requirements live exclusively
  in RFC-0000)

## REV-0000-01: Round summary and verdict

```text
VERDICT: needs-author
TARGET: rfcs/0000-rfc-process.md (v1.10, be0779c3...db244b98, #426)
ROUND: 5
PASSES: 0, 1, 2, 3, 4
SUBAGENTS: 5 dispatched, 5 completed
OBJECTIONS: 0
CORRECTIONS: 1
RISKS: 18 (16 resolved, 2 unresolved)
RECOMMENDATIONS: 40 (32 resolved, 8 unresolved)
UNRESOLVED-FEEDBACK: 10
DISPOSITION-LEDGER: complete
BLOCKING: R5-COR-01 (test plan row G1 records the outcome "parsed verdict is pass" for an input ending in a visible VERDICT: fail line, which the parser rejects for holding two VERDICT: lines, and the section introduction says every G row passes against intent and becomes a failing control, which is false for G4); the review also halts at the Round 5 ceiling with 11 findings open (REQ-GOV-023)
EVIDENCE: pinned db244b98f1916ea1a0af40c3e9c8526cf5b9b583eb44c5f830f1dfbb0be1d0e7 against merge base be0779c3; HISTORY REWRITE flagged (REQ-GOV-024): the branch was replayed onto be0779c3 as 24 single-parent commits, dropping the earlier merge commit, and the archive head c60a4dd3 and the pin have the same tree ba9b842d, so the full diff against the merge base was re-verified as identical content (Round 4 pin aef78a0e is a3f62a2f after the replay); Round 5 delta is the one commit db244b98 (17 files, none under tools/); reviewer prompt, skill and profile read from origin/main (REQ-HRN-181) with docs/engineering/reviews/RRR-TEMPLATE.md taken from the pinned commit because it is absent at the merge base (partial bootstrap); rfcs/0000-rfc-process.md, docs/engineering/rfcs/0000-rfc-process-{test-plan,reference,history}.md, docs/engineering/reviews/{RRR-TEMPLATE,README}.md, docs/decisions.md (D2f16-017, D2f16-023, D7141-041, D8efc-002, D1062-001, D1062-006, D40ff-008), agents/prompts/compliance-verifier.md and its four generated copies, .github/workflows/ci.yml, docs/features.json (F-GOV-002), docs/engineering/context-profiles.md, tools/governance/src/{review-schema,rfcs,governance-sync}.ts, tools/md-lint/src/{pr-review-check,generated}.ts, tools/repo-check/src/review-reports.ts, tools/ci/src/pr-body.ts and eight review test files; sibling RFC-0004 (T7, T14), RFC-0005 (REQ-HRN-183, 185, 254), RFC-0008 (REQ-BLD-045, 110), RFC-0015 (REQ-PRC-026); issues #244, #476, #499, #501, #510 (all open); audit:reviews, check:review, check:refs, lint:md, agents:sync --check and governance:sync --check exit 0; 143 of 143 tests pass in the eight review test files; orchestrator probes run from untracked scratch; origin/main moved to 9458d6f9 after the pin (see R5-RISK-02)
REPORT: docs/engineering/reviews/rfcs/0000-rfc-process-review-v1.10-2026-12-31-07-45.md, docs/engineering/reviews/rfcs/0005-agent-harness-review-v1.35-2026-12-31-07-45.md
```

## REV-0000-02: Subagent dispatch and consolidation

- **Pinned revision:**
  `db244b98f1916ea1a0af40c3e9c8526cf5b9b583eb44c5f830f1dfbb0be1d0e7`, the
  head of the replayed branch, against merge base `be0779c3`.
- **History rewrite (`REQ-GOV-024`):** Between Rounds 4 and 5 the branch was
  replayed onto `be0779c3` under a new branch name. The earlier branch, kept
  on the remote at `c60a4dd3`, carried a merge of `be0779c3`; the replay
  dropped that merge and re-created the other 24 commits with one parent
  each. The rewrite is flagged in `EVIDENCE:` and the full diff was
  re-verified: `c60a4dd3` and the pin resolve to one tree (`ba9b842d`),
  `git diff --stat` between them is empty, and both share the merge base, so
  the change under review is byte-identical to the one the earlier branch
  held after the author's Round 5 delta. Earlier pins map to new commits
  (Round 4 pin `aef78a0e` to `a3f62a2f`, Round 4 reports `90ed8dfd` to
  `6ebf1e85`) and stay resolvable through the earlier branch.
- **Delta since Round 4:** One commit, `db244b98`, after `6ebf1e85` (the
  Round 4 reports). It changes 17 files: the RFC, three supplements, the
  template, the reviews README, the `compliance-verifier` prompt with its
  four generated copies, three generated indexes, `docs/features.json` and
  two `RFC-0005` files. No file under `tools/` and no test file changes, as
  the ledger states.
- **Base-commit reviewer sources (`REQ-HRN-181`):** The orchestrator ran with
  the `origin/main` role prompt and read the `origin/main` skill and profile
  through `git show`. Each pass worker received its rubric copied word for
  word from the `origin/main` skill. `RRR-TEMPLATE.md` is absent at the
  merge base, so the pinned copy governed this report (partial bootstrap).
- **Dispatch:** `5 dispatched, 5 completed`, zero retries. Pass 0 ran alone
  and returned `PROCEED`; Passes 1 to 4 then ran concurrently, each with its
  rubric, its narrow authorities, the Round 4 findings of its pass and its
  ledger rows, and none of another pass's findings. The harness offers no
  `research` agent type, so each worker ran as a general-purpose agent under
  written read-only limits. Pass 4 ran the checks and tests. After the
  workers finished, `git status --short` showed this round's two report
  files alone.
- **Duplicates merged (19 raw findings to 11 consolidated):**
  - Pass 0 and Pass 3 each reported that a line-feed name lies outside issue
    `#510` and the second guard; Pass 0 also reported the missing trigger
    for adjacent blocks in the same bullet: `R5-RISK-01`.
  - Pass 3 (the G1 input) and Pass 0 (the section introduction against G4)
    reported defects in one test plan section with one fix: `R5-COR-01`.
  - Pass 0 and Pass 1 each reported the `REPORT:` owner in the `REQ-GOV-033`
    direction: `R5-REC-01`.
  - Pass 0 and Pass 4 each reported N53 missing from the proof-gap list:
    `R5-REC-02`.
  - Pass 2 and Pass 3 each reported the fence definition against the
    scanner: `R5-REC-03`.
  - Pass 2's two late catches on the absent and unreadable controls share
    one requirement clause: `R5-REC-06`.
  - Pass 3's two findings on trigger observers and the security table
    pointer concern the same two residual risks: `R5-REC-07`.
- **Reclassified (`REQ-GOV-022`):**
  - The fence definition was raised as `COR` by Pass 2 and as `REC` by Pass
    3. Orchestrator probes confirmed three differences and that each makes
    the checker scan more lines than the definition says, so no result that
    the Round 4 condition relied on changes. It is `REC`, by the rule Round 4
    applied to the stale report count.
  - The security table row without a residual-risk pointer was raised as
    `COR`. The sentence under the table points to every residual risk, and
    the row is unchanged text, so it is part of `R5-REC-07` with
    `[late-catch]`.
  - The G1 row keeps `COR`: it records an observed outcome that its stated
    input does not produce, in text this round added as the record of an
    executed route (`REQ-GOV-029`).
- **Dropped or routed:**
  - Kept out of a class: the absence of a follow-up issue for the `RFC-0015`
    review matrix row. The Round 4 condition for `R4-REC-03` said an issue
    "may" cover it; the gate code already enforces the path. It is listed
    for the author below.
  - To `doc-reviewer`: test plan N41 still says "left by an abandoned run"
    where the RFC and template now say "a run that handed nothing back";
    the template says "A verdict block is fourteen consecutive lines" two
    paragraphs above a pull request block defined as a run of lines, and its
    Pull request block bullet breaks a source line mid-sentence; "a fence
    line" in the block boundary means any fence opening or closing line at
    any indent, a different fence from the report fence the template
    defines; the reviews README's write-scope bullet omits the removal of a
    report left by a run that handed nothing back and the hold after a
    second failure; the moved transition note in `REF-0000-02` lists
    "Impact" among sections that stay there while its guidance now sits in
    `REF-0000-03`; the same-version check names the template by bare file
    name, which matches nothing as a pathspec from the repository root; the
    five untrusted inputs under `## Security and privacy` omit the RFC file
    read from the working tree under `--files`; the exit `3` row says "one
    sanitized line" for a message that carries the `check:review:` label on
    `audit:reviews` runs; the rollback sentence can be read as placing the
    one-block check in `tools/ci/src/pr-body.ts` (it is in
    `tools/md-lint/src/pr-review-check.ts`).
  - To the author, ledger slips that change no result: `R4-REC-01` cites
    RFC:612-618 (the text runs to 619); `R4-REC-03` points to a hand-back
    for the `RFC-0015` matrix row and no issue exists; in the second-guard
    probe the control run on the copied tree also exited non-zero, so the
    `duplicate-rfc-number` diagnostic, not the exit status, is the evidence
    for "verified for a backslash name".
- **Disclosures judged:**
  - Moves to `REF-0000-02` and `REF-0000-03`: the moved text matches the
    Round 4 RFC apart from two link targets, and each place keeps a working
    pointer. Accepted.
  - Archiving `v1.8` and `v1.9`: byte-identical in the history supplement;
    one inline entry and one pointer remain (`REQ-GOV-016`). Accepted.
  - Single-source trims: each trimmed sentence survives in the RFC, the
    template or the README, and no rule a requirement row depends on lives
    in the README alone. Accepted.
  - Budget: the read-in-full set is 100,391 characters (66,974 + 18,794 +
    14,623), 67 more than before the delta, with room of 3,200 at the pin.
    Accepted for the pin; see `R5-RISK-02` for the state after the pin.
- **In-place edit ruling:** Agreed, as in Round 4. The delta edits
  `REQ-GOV-032` and `REQ-GOV-033` in place; both exist only on this branch
  (`D2f16-017`, `REQ-GOV-027`, `D7141-041`). The diff against the merge base
  adds five requirement rows and removes or alters none from `REQ-GOV-001`
  to `029`.
- **Convergence (`REQ-GOV-023`, `D2f16-023`):** Open totals are 23 (Round
  1), 27 (Round 2), 18 (Round 3), 14 (Round 4) and 11 (Round 5: 0 + 1 + 10).
  The transition from Round 4 is a strict decrease and every Round 1 to 4 ID
  is closed, so neither the `origin + 2` halt nor the non-decrease halt
  holds. The third halt does: the review has reached the finite ceiling,
  Round 5, with open findings. The orchestrator halts with
  `VERDICT: needs-author`.
- **Suggested resolution for the ruling (`D7141-071`):** All eleven open
  findings were raised this round, each against text the Round 5 delta
  added or against a control beside it, and none reopens a Round 4 blocker.
  Nine close with text edits of a few lines each in the RFC, the template,
  the test plan or the README. `R5-RISK-01` also closes by widening the
  body of issue `#510`. `R5-RISK-02` needs a decision on how the branch
  takes in `origin/main` `9458d6f9`. A ruling in the manner of `D2f16-023`
  would have the author apply the resolution conditions below in one delta
  commit, record them as `Ruled`, and rerun `rfc-reviewer` as verification
  of those conditions alone (`REQ-GOV-023`); or it would defer named items
  to issues `#510`, `#501` and `#499`. The author records the trade-off in
  `## Unresolved questions` and raises the session question.

## REV-0000-03: Consolidated findings

Line numbers refer to the pinned commit. `TP` is the test plan supplement,
`TPL` is `RRR-TEMPLATE.md`, `RDM` is the reviews README and `REF` is the
reference supplement.

### Pass 0: Specification precision, evidence and EARS verifiability

```text
[R5-RISK-01] Pass 0 (confirmed by Pass 3) | rfcs/0000-rfc-process.md:660-669; docs/engineering/rfcs/0000-rfc-process-test-plan.md:142; tools/md-lint/src/pr-review-check.ts:62; tools/governance/src/governance-sync.ts:96; issue #510 | Authority: RFC-0000 REQ-GOV-020, REQ-GOV-024, RRR-TEMPLATE "Residual risk recorded", P7, P10
Finding: The Gate inputs residual risk is incomplete in two ways. (a) It assigns names holding a line feed to issue #510 ("issue #510 the code that closes both") and to the second guard, and G2 expects a non-zero gate exit for them after #510. A line-feed name is not a triggered path at all: the trigger pattern and the governance file pattern both use a dot that excludes a line feed, so neither the gate nor governance:sync sees the file. Issue #510 names backslash and invalid UTF-8 names only, and its planned fix (a triggered path that reads as absent at the head is a binding defect) does not reach a name that is never triggered. (b) The bullet records two routes and gives a revisit trigger for the file-name route only; "Two complete blocks with no boundary between them count as one" has an owner and no trigger. Impact is low in both: every governance tool ignores a line-feed-named file, and a merged block must still cite passing reports for every triggered RFC.
Evidence: Orchestrator probe with the two patterns as they stand at the pin: the trigger pattern is false for a name with a line feed and true for a backslash name after separator normalization; the governance file pattern is false for the line-feed name and true for the backslash name. Round 4 recorded that a line-feed name "is not treated as an RFC file and also exits 0". Issue #510 body, Problem item 2 and Scope. RFC:666-669 holds one trigger clause.
Resolution condition: Gate inputs and G2 either exclude line-feed names from #510 and the second guard and state that review alone guards them (owner and trigger named), or issue #510's body names line-feed names with a fix that reaches them (for example a changed path under rfcs/ ending in .md that fails the RFC file pattern is a defect); and the bullet states a trigger for the adjacent-blocks route or says the stated trigger covers it.
```

```text
[R5-REC-01] Pass 0 (and Pass 1) | rfcs/0000-rfc-process.md:162; docs/engineering/reviews/RRR-TEMPLATE.md:255-257 | Authority: RFC-0000 REQ-GOV-020, D40ff-008, P17, P18
Finding: [ambiguity] The REQ-GOV-033 direction rewritten this round names "the author" for correcting REPORT:, while workflow step 6 of the template has the calling session record the pull request block with its REPORT: paths, and Layout and ownership separates authors (RFC and code edits) from the calling session. The direction also names no repair for the repeated-block defect it lists; the code's own message says to keep exactly one block.
Evidence: RFC:162 "the author to correct REPORT: or record the passing compliance verdict"; TPL:255-257; RFC:364-369; tools/md-lint/src/pr-review-check.ts:666.
Resolution condition: The direction names one owner for the pull request block's REPORT: line that agrees with workflow step 6 (or step 6 changes to agree), and it or the One block bullet names the repair for a repeated block; or answer.
```

```text
[R5-REC-02] Pass 0 (and Pass 4) | docs/engineering/rfcs/0000-rfc-process-test-plan.md:61,163-170 | Authority: P8, RFC-0000 REQ-GOV-029
Finding: N53, added this round, rests on an author action that no requirement-named test runs, and the proof-gap note still lists N8, N9, N10, N39 and N41 and asks for evidence for "each of the five cases". A change that sets F-GOV-002 to passing would not have to add evidence for N53.
Evidence: No test file names N53; TP:163-170.
Resolution condition: The proof-gap note lists N53 with the same owner and trigger and counts six cases, or N53 names an existing test for its observable half; or answer.
```

### Pass 1: Problem framing, scope, UX and alternatives

None beyond `R5-REC-01`, which Pass 1 raised independently. Pass 1 verified
the budget disclosure, the moves, the archive and the single-source trims.

### Pass 2: Architecture, data model, interfaces and bounded paths

```text
[R5-REC-03] Pass 2 (and Pass 3) | docs/engineering/reviews/RRR-TEMPLATE.md:53-57; tools/governance/src/review-schema.ts:177-190 | Authority: RFC-0000 REQ-GOV-032, P7
Finding: The template says "A code fence here is the one the checker scans" and then defines it. The scanner differs on three inputs: a backtick opener whose info string holds a backtick opens nothing; a closer may carry trailing spaces or tabs, where the template says "with nothing after it"; and a closer takes at most three leading spaces, which the definition does not say. A fence line inside a block quote starts with the quote marker and opens nothing, which the phrase "whatever list item or block quote surrounds it" does not make clear. In every case the checker scans more lines than the definition implies, so nothing is hidden.
Evidence: Orchestrator probe against the pinned scanner: an opener with a backtick in its info string leaves the next line's comment opener flagged; a closer with two trailing spaces closes the fence (same defect line as the control); a quoted fence line leaves the next line's comment opener flagged.
Resolution condition: TPL:53-57 states those three rules, or says the checker follows CommonMark fence lines without tracking list items or block quotes and may scan more lines than this definition, never fewer; or answer.
```

```text
[R5-REC-04] Pass 2 | rfcs/0000-rfc-process.md:404-410; docs/engineering/reviews/RRR-TEMPLATE.md:243-251 | Authority: RFC-0000 REQ-GOV-021, REQ-GOV-030, REQ-GOV-003, D40ff-008
Finding: [ambiguity] "Any other defect, truncated content included, goes back to the reviewer for a rerun" has no cap, no path rule and no rule for the defective report. The write-scope rerun beside it is capped at one before a hold. A path is written once, so the rerun needs a later-minute path and a REPORT: correction, and the defective uncommitted report came from a run that did hand something back, so the removal clause of step 3 does not cover it.
Evidence: RFC:409-410 and TPL:249-250 against RFC:414-419 and TPL:236-242.
Resolution condition: Report immutability and workflow step 4 state that a defect rerun writes a later-minute path, that the calling session removes the defective uncommitted report, and that it counts against the same one-rerun cap before a hold under REQ-GOV-003; or answer.
```

```text
[R5-REC-05] Pass 2 | docs/engineering/reviews/RRR-TEMPLATE.md:232-238; docs/engineering/reviews/README.md:46-54; rfcs/0000-rfc-process.md:411-416 | Authority: RFC-0005 REQ-HRN-183, RFC-0000 REQ-GOV-030, P6
Finding: [ambiguity] The alternative added this round, "records that output at dispatch and compares against it", leaves two gaps. "Reverts any change other than the assigned report paths" is not defined against the dispatch record, so read literally it reverts work that was already uncommitted at dispatch. And git status --porcelain prints the same line for a file that was dirty at dispatch and is edited again, so a reviewer's edit to such a file passes the comparison.
Evidence: TPL:232-238; RDM:46-54; RFC:411-416 does not mention the dispatch record.
Resolution condition: Step 3, the README and Report immutability define a change as a difference from the dispatch record and have that record fix the content of dirty paths (for example their object hashes), or the alternative is dropped and a clean tree required; or answer.
```

```text
[R5-REC-06] Pass 2 | rfcs/0000-rfc-process.md:161,452-454; docs/engineering/rfcs/0000-rfc-process-test-plan.md:81-82; tools/repo-check/src/review-reports.ts:79,102-107,212-213 | Authority: RFC-0000 REQ-GOV-029, REQ-GOV-032, D40ff-008
Finding: [late-catch] Two failure clauses of REQ-GOV-032 have controls that do not exercise them. N15's input, a file named absent.md, fails the filename grammar before the absent-target branch is reached, so no control covers "a named target file is absent". N16's "unreadable" template is tested with a directory in its place; a template or report that the operating system refuses to open exits 3 through the internal-error path, where REQ-GOV-032 says exit 2 for an unreadable template and the exit table gives exit 1 for a report defect.
Evidence: A grammar-valid absent report name exits 1 with "review report file does not exist" (Pass 2). Orchestrator probe on a temporary copy of the reviews tree: with the template set to mode 000 the audit exits 3 with one "internal error" line naming a permission failure; with a report set to mode 000 it also exits 3.
Resolution condition: N15 uses a grammar-valid absent filename and asserts the "does not exist" diagnostic; and either the exit 3 row says a read the operating system refuses lands there, or a follow-up issue maps that failure to exits 2 and 1 with an N16 case; or answer.
```

### Pass 3: Security, hostile input, privacy and forensic integrity

```text
[R5-COR-01] Pass 3 (with Pass 0) | docs/engineering/rfcs/0000-rfc-process-test-plan.md:130-144; tools/governance/src/review-schema.ts:443-449 | Authority: RFC-0000 REQ-GOV-029, P7, P8
Finding: [ambiguity] The section that records the routes owned by issue #510 states two things its inputs do not produce. (a) G1 gives its input as ending in "a visible VERDICT: fail line" and its observed outcome as "check:review exits 0 and the parsed verdict is pass". With a line that starts with VERDICT:, the verdict parser counts two VERDICT: lines in the section and returns a defect, so the gate fails closed; the recorded outcome holds only when the visible line does not start with VERDICT:, as with the bold line the Round 4 probe used. The row misstates what the route needs, and a test written from it shows the gate already rejecting the input. (b) The introduction says G rows "record inputs that pass a check against its intent" and that #510 "turns each into a failing control". G4 fails closed today and becomes a passing case with an ignored block after #510, as its own row says.
Evidence: Orchestrator probe against the pinned parser, with the Round 3 report as base text and its first-section block replaced by a list item, a text fence indented two spaces, a comment opener at column 0, fourteen passing field lines, a closing fence, a comment closer, a blank line and the visible line. Bold line: zero content defects, parsed verdict pass. Plain "VERDICT: fail" line: zero content defects, and the verdict parser reports that the section holds two VERDICT: lines. Pass 3 obtained the same result independently. TP:130-133 against TP:144.
Resolution condition: G1 names a visible line that does not start with VERDICT: (for example a bold fail line) so its input reproduces its recorded outcome, and the introduction separates G1 to G3 (pass against intent, become failing controls) from G4 (fails closed, becomes a passing case), or G4 moves to a row of its own.
```

```text
[R5-REC-07] Pass 3 | rfcs/0000-rfc-process.md:656-659,666-669,712 | Authority: P7, RFC-0000 REQ-GOV-020, D40ff-008
Finding: The triggers of Rendering parity and Gate inputs name no observer and no check. "The first report whose rendered verdict differs from its checked one" is seen only if someone compares, and nothing reports a pull request that adds an RFC file named outside the grammar when the name holds a line feed. Same-version edits sets the stronger pattern: the merging session commander runs a named command before merging. [late-catch] The security table row on a failing, stale or foreign report claims "One block" and binding of "every triggered RFC file" with no pointer to the Gate inputs residual risk that records the two inputs defeating them; the last row of the table carries such a pointer.
Evidence: RFC:656-659 and 666-669 against RFC:628-634; RFC:712 against RFC:715 and 660-669.
Resolution condition: Each trigger names the merging session commander and a pre-merge check (for example: every fence opener in the first section of the cited reports starts at column 0 outside a list item; every changed name under rfcs/ matches the RFC file grammar), or records that the trigger is passive; and RFC:712 points to the Gate inputs residual risk; or answer.
```

### Pass 4: Operability, rollout, migration and verification

```text
[R5-RISK-02] Pass 4 | rfcs/0000-rfc-process.md:676-682,628-634; docs/engineering/context-profiles.md:11 | Authority: RFC-0005 REQ-HRN-254, RFC-0000 REQ-GOV-020, P8, P24
Finding: The Reviewer profile room risk names the start of #476 as its trigger, before which #499 moves RFC-0008 bulk into supplements. The growth it guards against has already happened on origin/main through an unrelated pull request merged after the pin: commit 9458d6f9 grows rfcs/0008-repository-build-release.md from 256,470 to 288,994 characters. With this branch's read-in-full set of 100,391 characters the rfc-reviewer total becomes about 389,385, about 29,385 over the 360,000 budget, so once the branch takes in origin/main, npm run agents:sync and npm run check fail on REQ-HRN-254 before the pull request can merge. The trigger text names an event that is not the observable one. A second effect: the Same-version edits check runs git log from the pinned commit over all of rfcs/ and docs/engineering/rfcs/ and treats any listed commit as answered by a new round; after origin/main is integrated it lists that pull request's commits to other RFCs (and, after a replay, every commit), which demands another round although RFC-0000 is unchanged.
Evidence: Orchestrator: git rev-parse origin/main gives 9458d6f9, committed 2026-12-31T07:45:49Z; character counts of rfcs/0008 at the pin and at origin/main as above; the pinned context-profiles.md row shows 356,800 of 360,000; origin/main's row shows 349,912 with its own smaller RFC-0000 and skill and no template. The overflow is arithmetic; no merge was run.
Resolution condition: Before merge, the branch integrates origin/main with npm run agents:sync -- --check exiting 0 and rfc-reviewer room at or above 0 (#499 landing first, a budget amendment in RFC-0005, or section scoping in the profile); the Reviewer profile room trigger names the observable event (an RFC-0005 REQ-HRN-254 failure of agents:sync for rfc-reviewer) beside the start of #476; and Same-version edits narrows its git log to the triggered RFC files, their supplements and the template, or states how commits that arrive from origin/main are judged; or a ruling records these points.
```

```text
[R5-REC-08] Pass 4 | rfcs/0000-rfc-process.md:591-596,327-334 | Authority: RFC-0000 REQ-GOV-020, D40ff-008, RFC-0008 REQ-BLD-045
Finding: The sentence added this round sends false positives of the one-block check and the fourteen-field recognition to the checkPrRfcReview rollback and adds tools/ci/test/pr-body.test.ts to its retest. Open issue #501 records that the retest of that rollback turns red once the gate invocation is removed, and pr-body.test.ts tests the block parser directly, so it passes whether or not the false positive is fixed. The sentence does not cite #501, so a reader following it gets a retest that cannot prove recovery.
Evidence: RFC:594-596; RFC:331-334; issue #501 (open); the block parser's one production caller is the gate function in tools/md-lint/src/pr-review-check.ts.
Resolution condition: The sentence cites #501 as owner of the retest gap for those two points, or states their retest as Rollout and rollback does for the gate call (relaxed assertions under Test changes plus ci:doc-review on the body that reproduced the false positive); or answer.
```

## REV-0000-04: Disposition Ledger

Audit of the author's ledger for the 14 Round 4 findings, handed to the
orchestrator as a sanitized scratch file (`REQ-GOV-024`). The Round 4 report
closed every Round 1 to 3 ID, so none is carried. Every row was opened at
the pinned commit by its pass worker and spot-checked by the orchestrator. A
Round 4 ID closes when its Round 4 resolution condition is met on disk;
defects found in the new text carry `R5` IDs.

| ID | Code | Disposition | Evidence |
| --- | --- | --- | --- |
| `R4-COR-01` | `COR` | `Fixed` | Verified, text branch: `db244b98`, TPL:53-57 defines the fence; RFC:437-442 points to it; RFC:650-659 names the container route as executed with owner, issue `#510` and trigger; RFC:715 is true as written; TP:141 records the input. The route reproduces at the pin. Closed. Definition detail: `R5-REC-03`. Recorded input: `R5-COR-01`. |
| `R4-COR-02` | `COR` | `Fixed` | Verified, text branch: `db244b98`, RFC:473-476 and RFC:709 state the matched names; TP:121 says "valid UTF-8 non-ASCII letter"; RFC:660-669 records the rest with owner, `#510`, trigger and second guard; `tools/governance/src/rfcs.ts:366-378` raises `duplicate-rfc-number` and `.github/workflows/ci.yml:94` runs the check in a job the required check needs. Closed. Line-feed names: `R5-RISK-01`. |
| `R4-COR-03` | `COR` | `Fixed` | Verified, text branch: `db244b98`, RFC:497-505 and TPL:141-146 state the boundary and the repeated-field rule as `tools/ci/src/pr-body.ts:707-731` has them; TP:119-120 state the separator; TP:143-144 record the adjacent inputs, whose outcomes the orchestrator probe reproduced. Closed. Missing trigger: `R5-RISK-01`. |
| `R4-RISK-01` | `RISK` | `Fixed` | Verified: `db244b98`, RFC:423-427 gives owner, action and retest; TP:61 (N53). Resolved. Proof gap: `R5-REC-02`. |
| `R4-REC-01` | `REC` | `Fixed` | Verified: `db244b98`, RFC:612-619 states no count and keeps the 500-report trigger. Resolved. |
| `R4-REC-02` | `REC` | `Fixed` | Verified: `db244b98`, TPL:199-200 and 215; RFC:320-325 records the `D2f16-023` overlap, the surviving halts and the owner, and agrees with the decision row. Resolved. |
| `R4-REC-03` | `REC` | `Fixed` | Verified: `db244b98`, `agents/prompts/compliance-verifier.md:92-94` and the four generated copies. Resolved. No issue covers the `RFC-0015` matrix row, which the condition left optional. |
| `R4-REC-04` | `REC` | `Fixed` | Verified: `db244b98`, TPL:73-75. Resolved. |
| `R4-REC-05` | `REC` | `Fixed` | Verified: `db244b98`, RFC:162 splits the calling session (commits the report) from the author. Resolved. Which author, and the repeated-block repair: `R5-REC-01`. |
| `R4-REC-06` | `REC` | `Fixed` | Verified: `db244b98`, RFC:404-419; TPL:236-251; TP:60 states the repeated-failure outcome. Repairs change no finding, verdict or count, truncated content goes back, and the write-scope rerun is capped at one. Resolved. Defect rerun: `R5-REC-04`. |
| `R4-REC-07` | `REC` | `Fixed` | Verified: `db244b98`, RFC:161 and 449-454; TP:84; `tools/repo-check/src/review-reports.ts:301-320`; an unknown option exits `2` with usage text. Resolved. Read failures: `R5-REC-06`. |
| `R4-REC-08` | `REC` | `Fixed` | Verified: `db244b98`, RFC:628-634 lists the three locations. Resolved. Breadth after integration: `R5-RISK-02`. |
| `R4-REC-09` | `REC` | `Fixed` | Verified: `db244b98`, RFC:591-596 states that the two points stay in force and routes their false positives. Resolved. Retest: `R5-REC-08`. |
| `R4-REC-10` | `REC` | `Deferred` | Verified: issue `#244` is open and its checklist names the `npm run audit:reviews` step; RFC:603-611 names the owner and interim guards. Resolved. |

Result: 14 of 14 answered within their allowed dispositions and verified on
disk; zero missing or evaded entries; the ledger holds no home path, email
address or transcript text. Two slips are listed in `REV-0000-02`; neither
contradicts a resolution condition. `DISPOSITION-LEDGER: complete`.

## REV-0000-05: Verification evidence

- **Revision:** `git rev-parse HEAD` returned the pinned commit; the working
  tree was clean before dispatch.
- **Replay (`REQ-GOV-024`):** the tree of `c60a4dd3` equals the tree of the
  pin; `git diff --stat` between them is empty; the 24 commits from
  `be0779c3` to the pin each have one parent.
- **Frozen rows:** `git diff origin/main...db244b98 --
  rfcs/0000-rfc-process.md` adds five requirement rows and removes or alters
  none; the Round 5 delta edits `REQ-GOV-032` and `REQ-GOV-033` alone.
- **Decision commitment (`REQ-GOV-034`):** All 36 distinct decision IDs cited
  by the RFC, its supplements, the template and the README have rows in
  `docs/decisions.md` at the pinned commit (Pass 0).
- **Checks run at the pinned commit (Pass 4):** `npm run audit:reviews` exit
  `0`; `npm run check:review` on the Round 4 report exit `0`;
  `npm run check:refs` on six specification files exit `0` (one warning on
  base text); `npm run lint:md` on those files exit `0`;
  `npm run agents:sync -- --check` exit `0`;
  `npm run governance:sync -- --check` exit `0`.
- **Tests run at the pinned commit (Pass 4, macOS):**
  `review-schema.test.ts` 12 of 12, `review-reports.test.ts` 8 of 8,
  `review-reports-bounds.test.ts` 7 of 7, `pr-review-check.test.ts` 32 of
  32, `pr-review-gate.test.ts` 22 of 22, `pr-review-report.test.ts` 3 of 3,
  `pr-body.test.ts` 54 of 54, `doc-review-exempt.test.ts` 5 of 5.
- **Orchestrator probes (untracked scratch and a temporary directory, no
  tracked file changed):** the report validator and verdict parser on the G1
  input with a bold and a plain visible line and on three fence variants;
  the pull request block parser on the G3, G4, N47 and P13 inputs (one
  block carrying the second report; one failing block; two blocks; one
  block with one ignored run); the trigger and governance file patterns on
  line-feed and backslash names; the audit command on a temporary copy of
  the reviews tree with an unreadable template and an unreadable report;
  character counts of `rfcs/0008-repository-build-release.md` at the pin
  and at `origin/main`.
- **Orchestrator spot-checks on disk:** `review-schema.ts:177-190`;
  `review-reports.ts:296-322` (the internal-error line passes through
  redaction); issue `#510` body; TP:28-170; every RFC line range the ledger
  cites.
- **Clean spot-checks:** 42 RFC files are registered at the pin, as
  "Hostile-input bounds" says; `F-GOV-002` is `failing` and lists the test
  files the test plan lists; the delta's added lines hold no home path,
  email address or session shorthand (Pass 3); the generated copies match
  regeneration.
- **Not verified:** rendering of the G1 input on GitHub; names with invalid
  UTF-8 bytes through the gate or through `governance:sync` (reasoned from
  code; the file system here cannot hold such a name); the overflow in
  `R5-RISK-02` by an actual merge (arithmetic only); the Windows and Ubuntu
  runs; the live pull request proof of the gate (`P8`); the full
  `npm run check` run, reported by the author.
- **Report validation:** `npm run check:review` on this file after writing;
  the calling session owns `git add`, `git commit` and `git push`
  (`D8efc-002`).
