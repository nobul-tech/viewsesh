# RFC-0000 Review: RFC-lite process (v1.10)

- Review of: [RFC-0000](../../../../rfcs/0000-rfc-process.md)
- Normative status: Non-normative review record (requirements live exclusively
  in RFC-0000)

## REV-0000-01: Round summary and verdict

```text
VERDICT: fail
TARGET: rfcs/0000-rfc-process.md (v1.10, be0779c3...aef78a0e, #426)
ROUND: 4
PASSES: 0, 1, 2, 3, 4
SUBAGENTS: 5 dispatched, 5 completed
OBJECTIONS: 0
CORRECTIONS: 3
RISKS: 16 (15 resolved, 1 unresolved)
RECOMMENDATIONS: 32 (22 resolved, 10 unresolved)
UNRESOLVED-FEEDBACK: 11
DISPOSITION-LEDGER: complete
BLOCKING: R4-COR-01 (a code fence opened under a list item keeps its exemption after the renderer has closed it, so a comment opener on the next line hides a parser-counted passing block; the route is neither closed nor recorded), R4-COR-02 (a triggered RFC file whose name holds a backslash or bytes that are not valid UTF-8 is rewritten before the verbatim tree match, reads as absent and escapes binding), R4-COR-03 (the one-block rule has no stated block boundary, and two complete blocks on consecutive lines pass as one block while an adjacent short run turns a passing block into a failing one)
EVIDENCE: pinned aef78a0e8d65b753ffff265888806220e27417bc47702b8a923eab31003fd13b against base origin/main be0779c3; delta commits since Round 3 22d9cdbb (merge of origin/main), 44fda001, a551a062, d8f830c6, e9f9a0da, d15ada43, aef78a0e, with no squash or force-push since Round 3 (a93ae29d and 8c680d39 are ancestors of the pin); reviewer prompt, skill and profile read from origin/main (REQ-HRN-181) with docs/engineering/reviews/RRR-TEMPLATE.md taken from the pinned commit because it is absent at origin/main (partial bootstrap); rfcs/0000-rfc-process.md, docs/engineering/rfcs/0000-rfc-process-{test-plan,reference,history}.md, docs/engineering/reviews/{RRR-TEMPLATE,README}.md, docs/decisions.md (D2f16-017, D2f16-023, D7141-041, D8efc-002, D1062-001, D1062-006, D40ff-008), agents/prompts/{rfc-reviewer,compliance-verifier}.md, agents/skills/rfc-reviewer/SKILL.md, .github/workflows/ci.yml, docs/features.json (F-GOV-002), docs/engineering/context-profiles.md, tools/governance/src/review-schema.ts, tools/md-lint/src/pr-review-check.ts, tools/repo-check/src/review-reports.ts, tools/ci/src/pr-body.ts and eight review test files; sibling RFC-0004 (T7, T14), RFC-0005 (REQ-HRN-071, 183, 185, 254), RFC-0008 (REQ-BLD-045, 080, 110), RFC-0015 (REQ-PRC-026); issues #244, #476, #499, #501; audit:reviews, check:review, check:refs, agents:sync --check and governance:sync --check exit 0; 143 of 143 tests pass in the eight review test files; three orchestrator probes run from untracked scratch
REPORT: docs/engineering/reviews/rfcs/0000-rfc-process-review-v1.10-2026-12-31-06-35.md, docs/engineering/reviews/rfcs/0005-agent-harness-review-v1.35-2026-12-31-06-35.md
```

## REV-0000-02: Subagent dispatch and consolidation

- **Pinned revision:**
  `aef78a0e8d65b753ffff265888806220e27417bc47702b8a923eab31003fd13b`, the
  branch head, against base `origin/main` `be0779c3`.
- **Delta since Round 3 (`REQ-GOV-024`):** Seven non-squashed commits follow
  `8c680d39`, which added the Round 3 reports: `22d9cdbb` (a merge of
  `origin/main`), `44fda001` (decision `D2f16-023`), `a551a062`
  (specification), `d8f830c6` and `e9f9a0da` (failing tests), `d15ada43`
  (issue citations) and `aef78a0e` (implementation). The branch was merged
  with `origin/main`, not rebased, so every earlier pin stays an ancestor.
  The merge changed two base-text passages of the RFC (the requirement list
  under Traceability and the `RFC-0040` citation under Amendments); both are
  byte-present on `be0779c3` and need no ledger row.
- **Base-commit reviewer sources (`REQ-HRN-181`):** The orchestrator ran with
  the `origin/main` role prompt and read the `origin/main` skill and profile
  through `git show`. Each pass worker received its rubric copied word for
  word from the `origin/main` skill. `RRR-TEMPLATE.md` is absent at
  `origin/main`, so the pinned copy governed this report (partial bootstrap).
- **Dispatch:** `5 dispatched, 5 completed`, zero retries. Pass 0 ran alone
  and returned `PROCEED`; Passes 1 to 4 then ran concurrently, each with its
  rubric, its narrow authorities, the Round 3 findings of its pass and its
  ledger rows, and none of another pass's findings. Two Pass 0 leads went to
  one specialist each as a question to confirm or refute from the code: the
  block boundary to Pass 2 and the non-UTF-8 file name to Pass 3. Both were
  confirmed independently. The harness offers no `research` agent type, so
  each worker ran as a general-purpose agent under written read-only limits.
  A scan of the five worker transcripts found zero file-writing tool calls,
  zero mutating Git commands and zero compactions; Pass 4 ran the checks and
  tests, and `git status --short` afterwards showed this round's two report
  files alone.
- **Duplicates merged (21 raw findings to 14 consolidated):**
  - Pass 0 and Pass 2 each reported the missing block boundary of the
    one-block rule, with matching probe output: `R4-COR-03`.
  - Pass 0 (as `REC`, reasoned) and Pass 3 (as `COR`, with the backslash
    case) each reported names that change before the tree match:
    `R4-COR-02`.
  - Pass 0's undefined "code fence" and Pass 3's executed container route
    share one cause: `R4-COR-01`.
  - Pass 2's two findings on the repair and rerun rules of Report
    immutability share one subsection and one fix: `R4-REC-06`.
- **Reclassified (`REQ-GOV-022`):**
  - The stale report count under "Audit cost" was raised as `COR`. The text
    is unchanged since Round 2 and the trigger (500 reports) does not depend
    on it, so it is `REC` with `[late-catch]`: `R4-REC-01`.
  - The `Ruled` disposition mismatch was raised as `RISK`. It is an
    ambiguity between a new template table and base text with two compliant
    answers, so it is `REC`: `R4-REC-02`.
  - The three `COR` items keep the class of their Round 3 predecessors: in
    each, the RFC states a behavior that an executed input contradicts.
- **Dropped or routed:**
  - Dropped: a Pass 3 risk that binding diagnostics echo the triggered RFC
    path. An orchestrator probe showed the gate's diagnostic prefix already
    lists every triggered RFC path by design of the base `REQ-GOV-025`
    check, and a name holding a line feed is not treated as an RFC file at
    all, so no injected line reaches the output. The line-feed observation
    is kept as evidence under `R4-COR-02`.
  - To `doc-reviewer`: "about 3,000 characters ... beside the largest RFC
    (`RFC-0005` `REQ-HRN-254`)" reads as if `RFC-0005` were the largest RFC
    (it is `RFC-0008`) and cites no source for the figure
    (`docs/engineering/context-profiles.md:11` gives 3,267); the `v1.10`
    `Versions:` entry credits one mission, omits the security table, the
    rollback and residual-risk subsections and the `REQ-PRC-026` extension,
    and leaves the reach of "(unchanged)" unclear; `REF-0000-03` opens with
    an awkward word order; the `v1.10` entry is dated one day before the
    `D2f16-017` it cites.
  - To the author, ledger slips that change no result: `R3-RISK-03` cites
    RFC:650-657 (the text is at 651-658); `R3-REC-06` cites prompt lines
    144-154 (148-156); the budget sum before the delta recounts to 100,334,
    not 100,336; row `R3-REC-12` lacks a full stop before "Follow-up issue".
- **Disclosures judged:**
  - Moving impact, evidence and supplement prose to `REF-0000-03`: the text
    matches the Round 3 RFC apart from two link targets, each place keeps a
    working pointer, `REQ-GOV-017` to `019` hold for the section, and the
    one placement rule in the moved text also lives in `rfcs/TEMPLATE.md`.
    Accepted.
  - Leaving out "a listing without a matching entry is a read defect" as
    unreachable: sound as worded, because a NUL-separated listing of one
    literal path is empty or exact. The premise beside it, that an absent
    triggered file is harmless, is what `R4-COR-02` reports.
  - Taking the text option for `R3-REC-09`: within the Round 3 resolution
    condition. The new sentence is false for adjacent input: `R4-COR-03`.
- **In-place edit ruling:** Agreed. `D2f16-017` is committed in
  `docs/decisions.md` before the pin (`REQ-GOV-034`). `D7141-041` freezes
  IDs at acceptance, `REQ-GOV-027` sets adoption of amended rows at the
  squash-merge on `main`, and `D2f16-017` applies the freeze to rows from
  that adoption. `REQ-GOV-030`, `032` and `033` exist only on this branch.
  The diff against `origin/main` adds five requirement rows and removes or
  alters none from `REQ-GOV-001` to `029`.
- **Convergence (`REQ-GOV-023`, `D2f16-023`):** Open totals are 23 (Round
  1), 27 (Round 2), 18 (Round 3) and 14 (Round 4: 0 + 3 + 11). The
  transition from Round 3 is a strict decrease. Every Round 1, 2 and 3 ID is
  closed, so no ID stands open at `origin + 2`. No halt condition holds.
  Round 5 is the ceiling: an open finding there halts the review. The three
  blockers each offer a text branch that needs no new code.

## REV-0000-03: Consolidated findings

Line numbers refer to the pinned commit. `TP` is the test plan supplement,
`TPL` is `RRR-TEMPLATE.md` and `REF` is the reference supplement.

### Pass 0: Specification precision, evidence and EARS verifiability

```text
[R4-COR-03] Pass 0 (confirmed by Pass 2) | rfcs/0000-rfc-process.md:173,538-541; docs/engineering/reviews/RRR-TEMPLATE.md:125-129; docs/engineering/rfcs/0000-rfc-process-test-plan.md:118-119; tools/ci/src/pr-body.ts:649-735 | Authority: RFC-0000 REQ-GOV-029, REQ-GOV-033, REQ-GOV-020, P10
Finding: [ambiguity] The one-block rule states no block boundary, and the rule as written is false for adjacent input. The template defines a block as fourteen consecutive lines. The pull request parser treats a block as a run of non-blank lines ended by a blank line, a fence line or an ATX heading; within a run each field takes the last value seen and a non-passing VERDICT sticks. Two complete passing blocks on consecutive lines therefore count as one block carrying the second block's REPORT, against "A second complete block, passing or not, fails the check" and the REQ-GOV-033 clause on more than one block. A passing block followed directly by a VERDICT: fail line and three field lines becomes one failing block, against "Lines that fall short of the fourteen fields form no block: the check prints them as an ignored block and judges the complete one". Two test authors write opposite tests from N47 and P13; the shipped tests insert a blank line that no text states. Impact is low (cited reports must still pass and a verdict can only fall from pass), so this is a correction of stated behavior, not a design flaw.
Evidence: Orchestrator probe importing rfcReviewBlocks at the pin: two adjacent bare passing blocks give blocks=1, verdict pass, the second block's report, ignored=0; the same with a blank line between give blocks=2; a passing block with an adjacent short failing run gives blocks=1, verdict fail, ignored=0; with a blank line between it gives blocks=1, verdict pass, ignored=1. Passes 0 and 2 obtained the same output independently. tools/md-lint/test/pr-review-gate.test.ts:737,876 join the blocks with a blank line.
Resolution condition: Either the parser starts a new block at a second VERDICT: line (or at any repeated field label) so adjacent complete blocks fail N47 and an adjacent short run is printed as ignored, with N47 and P13 variants that put no blank line between; or RFC:538-541 and the template's verdict block grammar state the boundary (blank line, fence line, heading) and what a repeated field inside one run is, N47 and P13 state their separator, and TC-0000-02 adds the two adjacent inputs with their actual outcomes.
```

```text
[R4-RISK-01] Pass 0 | rfcs/0000-rfc-process.md:170,443-466,611-620,651-658,680-686 | Authority: RFC-0000 REQ-GOV-020, REQ-GOV-030, REQ-GOV-032, D40ff-008
Finding: No rule gives an executable action for a committed report that fails a validation rule tightened later. REQ-GOV-030 sends report defects to the calling session "within Report immutability"; Report immutability allows edits to the current round's uncommitted reports and a heading-only template migration; the REQ-GOV-032 rollback covers audit:reviews failing valid reports. A committed report that a stricter rule makes invalid has no permitted repair, so audit:reviews, and with it npm run check, stays red on main. This round tightened two report rules, and the rendering-parity trigger and #476 plan further tightening.
Evidence: RFC:479-486 (comment opener at any position, setext with surrounding spaces) against RFC:451-466. The case is latent today: audit:reviews is clean over the six committed reports.
Resolution condition: Thresholds and residual risks (or Report immutability) states what a pull request that tightens a Report validation rule does with committed reports that fail the new rule (for example: it runs audit:reviews over every committed report and ships only a rule they all pass, or the rule applies to reports dated after it, with the mechanism named), with owner and trigger; or a residual risk records the gap with owner and revisit trigger.
```

```text
[R4-REC-01] Pass 0 | rfcs/0000-rfc-process.md:646-648 | Authority: Pass 0 rubric (dated figures), P8
Finding: [late-catch] "far above the four reports at v1.10" is no longer true: rfcs/ holds six reports at the pin and eight once this round is committed, and the figure goes stale with every round.
Evidence: git ls-tree at the pin lists .gitkeep and six reports under docs/engineering/reviews/rfcs/.
Resolution condition: RFC:648 anchors the count to a commit or drops it and keeps the 500-report trigger; or answer.
```

### Pass 1: Problem framing, scope, UX and alternatives

```text
[R4-REC-02] Pass 1 | docs/engineering/reviews/RRR-TEMPLATE.md:185-190,202-210; rfcs/0000-rfc-process.md:163-164,269-270 | Authority: P19, RFC-0000 REQ-GOV-023, REQ-GOV-024, REQ-GOV-031, D2f16-023
Finding: [ambiguity] The template, new on this branch, allows the Ruled disposition for OBJ alone, following REQ-GOV-024. REQ-GOV-023 says that after a deadlock ruling the finding is recorded as Ruled, for any class, and D2f16-023 (committed this round) makes that live for any finding open two rounds after its origin. A reviewer following the single-source template marks a Ruled COR, RISK or REC as a disallowed disposition; one following D2f16-023 accepts it. RFC-0000 does not cite D2f16-023 or record its overlap, which the Amendments paragraph asks for when a decision awaits amendment. The one finding ruled so far is an OBJ, so no ledger is affected today.
Evidence: TPL:187-190; RFC:163 ("after the ruling record it as Ruled"); docs/decisions.md:463.
Resolution condition: TPL:185-190 and 202-210 allow Ruled, citing the ruling's D* ID, for a finding of any class settled by a REQ-GOV-023 ruling, and RFC-0000 records the D2f16-023 overlap beside the review contract; or answer that D2f16-023 is confined to OBJ findings.
```

```text
[R4-REC-03] Pass 1 | agents/prompts/compliance-verifier.md:21-28,91-97; rfcs/0000-rfc-process.md:173,547-550 | Authority: P17, P24, RFC-0000 REQ-GOV-033, RFC-0015 REQ-PRC-026
Finding: REQ-GOV-033 adds RRR-TEMPLATE.md to the governed paths of REQ-PRC-026. The scope and triggers list of the compliance-verifier prompt, changed on this branch, does not name the template, and the RFC-0015 review matrix does not either, so a session that changes only the template learns of the required Compliance review verdict when CI fails.
Evidence: git grep for RRR-TEMPLATE in rfcs/0015-agentic-development.md finds nothing; in the compliance-verifier prompt the template appears as a check target (lines 28, 209-211), not as a trigger.
Resolution condition: The compliance-verifier scope and triggers list names docs/engineering/reviews/RRR-TEMPLATE.md with REQ-GOV-033 (a follow-up issue may cover the RFC-0015 matrix row); or answer.
```

```text
[R4-REC-04] Pass 1 | docs/engineering/reviews/RRR-TEMPLATE.md:70-71; rfcs/0000-rfc-process.md:651-658 | Authority: P17, RFC-0000 REQ-GOV-031
Finding: The R3-RISK-03 fix names the fixture reports of tests that load the real template in the RFC only. The note beside the skeleton, which is what an editor of the skeleton reads, still says only that the same pull request migrates the headings of committed reports.
Evidence: TPL:70-71 against RFC:654-656.
Resolution condition: TPL:70-71 names the fixture reports or links Template evolution; or answer.
```

```text
[R4-REC-05] Pass 1 | rfcs/0000-rfc-process.md:173 | Authority: P18, D8efc-002, RFC-0000 Layout and ownership
Finding: [ambiguity] The REQ-GOV-033 failure clause directs "the author or calling session" to commit a validated passing report and correct REPORT:. Commit ownership of reports belongs to the calling session (RFC:404-409, TPL:235-236); this is the split R3-REC-05 applied to REQ-GOV-030 and 032 and the exit table, which this clause was not part of.
Evidence: RFC:173 against RFC:170, 172, 496.
Resolution condition: The clause names the calling session for committing a report and the pull request author for the REPORT: line and the compliance verdict; or answer.
```

### Pass 2: Architecture, data model, interfaces and bounded paths

```text
[R4-REC-06] Pass 2 | rfcs/0000-rfc-process.md:451-463; docs/engineering/reviews/RRR-TEMPLATE.md:222-234 | Authority: RFC-0000 REQ-GOV-021, REQ-GOV-030, REQ-GOV-003, D40ff-008, P8
Finding: [ambiguity] Two gaps remain in the repair and rerun rules. (a) With the partly-written sentence gone, a truncated report from a run that returned is covered only by "the defect that npm run check:review names"; that command names defects such as a missing required section, so read literally the calling session may add review content to a reviewer's record, and "abandoned run" is undefined. (b) The write-scope recovery reruns the failed run at a later-minute path with no cap and no escalation, while REQ-GOV-021 caps pass-worker retries at one; a run that keeps writing outside its path loops within a round.
Evidence: RFC:452-455, 461-463; TPL:227-228; TP N41 holds no outcome for a repeated failure.
Resolution condition: Report immutability and workflow steps 3 and 4 limit check:review repairs to defects that change no finding, verdict, count or section body, send truncated content back for a rerun, and cap write-scope reruns (for example one per RFC per round) before a ruling is requested under REQ-GOV-003; or answer.
```

```text
[R4-REC-07] Pass 2 | rfcs/0000-rfc-process.md:172,493-497; tools/repo-check/src/review-reports.ts:253 | Authority: RFC-0000 REQ-GOV-032, D40ff-008
Finding: [late-catch] The linter also exits 3 on an internal error, which neither REQ-GOV-032 nor the exit table lists, and a usage error (exit 2) prints the error and usage text without the Found:, Fix: and Retest: lines that REQ-GOV-032 promises "in each case"; N18 expects usage text only.
Evidence: review-reports.ts:253 ("Exit codes: 0 clean, 1 report or layout defect, 2 template defect or usage error, 3 internal error"); a run with an unknown option exits 2 with usage text alone (Pass 2).
Resolution condition: The exit table lists exit 3 with owner and retest and the diagnostics clause is limited to the exits that print them; or the code maps both cases to the documented forms; or answer.
```

### Pass 3: Security, hostile input, privacy and forensic integrity

```text
[R4-COR-01] Pass 3 | tools/governance/src/review-schema.ts:177-190,367,398; rfcs/0000-rfc-process.md:479-486,680-686,731; docs/engineering/reviews/RRR-TEMPLATE.md:45-49; docs/engineering/rfcs/0000-rfc-process-test-plan.md:79 | Authority: RFC-0004 T7, P7, P10, RFC-0000 REQ-GOV-029, REQ-GOV-032, REQ-GOV-033
Finding: The exemption for lines inside a code fence follows a fence that the parser keeps open after a CommonMark renderer has closed it. The fence scanner accepts an opener indented up to three spaces and tracks no list or blockquote container. A fence opened on an indented line under a list item belongs to that item for the renderer; a comment opener at column 0 on the next line ends the item and its fence and opens an HTML comment, while the parser treats the opener line and the fourteen field lines after it as fenced. The hidden passing block is the section's one counted block and a visible bold fail line is not counted. The security table says the routes left over are the rendering-parity residual risk; that risk lists three other routes and not this one, and "code fence" is undefined in the rule. This is the R3-COR-01 route through the exemption that its fix kept.
Evidence: Orchestrator probe against the pinned parser and template, with the Round 3 report as base text and its first-section block replaced by: a list item, a text fence indented two spaces, a comment opener at column 0, fourteen passing field lines, a closing fence, a comment closer, a blank line and a bold fail line. Result: zero content defects, parsed verdict pass. Control without the list item and with the opener outside any fence: one defect on the opener line. Pass 3 obtained the same result independently and rendered the input with two CommonMark libraries present in node_modules: the field lines fall inside the comment and the bold fail line is visible. Not rendered on GitHub itself.
Resolution condition: Either the scanner grants the exemption only where CommonMark keeps the fence open (for example an opener indented one to three spaces grants none, or list and blockquote containers are tracked) and N51 gains this input expecting exit 1 at check:review and a non-zero gate exit; or the rule and template define the fence they mean, and Rendering parity names this route with its owner and trigger so that RFC:731 is true as written.
```

```text
[R4-COR-02] Pass 3 (lead from Pass 0) | tools/md-lint/src/pr-review-check.ts:62,387-394,506-510,642,806-815; rfcs/0000-rfc-process.md:516-517,725; docs/engineering/rfcs/0000-rfc-process-test-plan.md:120 | Authority: RFC-0000 REQ-GOV-033, RFC-0004 T7 and T14, P10
Finding: "Each name is matched verbatim" holds for the tree listing and not for the name it is matched against. The triggered file names come from the diff listing decoded as UTF-8 with replacement and then pass through a separator normalization that turns every backslash into a forward slash. A triggered RFC file whose name holds a backslash, or bytes that are not valid UTF-8, is looked up under a different name, reads as absent at the head commit and is skipped by the binding without a defect. With a reviewed file of the same number amended beside it, the gate passes with the added file bound to no report: the second-file case of R2-OBJ-01, and R3-COR-02 named the backslash. N52 says "a non-ASCII byte" and its test uses a valid UTF-8 letter.
Evidence: Orchestrator probe in a disposable repository built as N52 builds it: a reviewed rfcs/0001-a.md amended plus an added file of number 0001 with a plain name exits 1 citing entry 1 (control); the same with a backslash in the added name exits 0 with empty diagnostics. Pass 3 showed by a decode probe that a lone 0xE9 byte becomes the replacement character and is re-encoded as three other bytes, and that the RFC file pattern still matches; that input was reasoned, not run through the gate. A name holding a line feed is not treated as an RFC file and also exits 0. A second guard (two files under one number fail governance:sync -- --check) was not verified for such names or as a required check.
Resolution condition: Either a triggered path whose diff status is not a deletion and that reads as absent at the head commit is a binding defect citing the entry index and RFC number (or names that do not survive decoding and normalization fail closed), and N52 gains the backslash and invalid-UTF-8 inputs expecting a non-zero exit with no name echoed; or RFC:516-517 and RFC:725 state which names are matched (valid UTF-8 without a backslash), N52 says "valid UTF-8 non-ASCII letter", and the remaining names are recorded under Thresholds and residual risks with owner, trigger and the verified second guard.
```

```text
[R4-REC-08] Pass 3 | rfcs/0000-rfc-process.md:659-664 | Authority: P7, P8, RFC-0000 REQ-GOV-024
Finding: The same-version merge check lists rfcs/ alone. An edit after the pinned review commit to a reviewed supplement (TC-0000-02 is the home of the negative controls) or to RRR-TEMPLATE.md changes reviewed content without firing the trigger.
Evidence: RFC:662.
Resolution condition: The command also lists docs/engineering/rfcs/ and the template; or answer.
```

### Pass 4: Operability, rollout, migration and verification

```text
[R4-REC-09] Pass 4 | rfcs/0000-rfc-process.md:621-627; tools/md-lint/src/pr-review-check.ts:658-667,694; tools/ci/src/pr-body.ts:654-701; tools/ci/test/pr-body.test.ts:1237 | Authority: D40ff-008, RFC-0000 REQ-GOV-020
Finding: [ambiguity] The REQ-GOV-033 rollback "removes the gate call" and names two test files. The requirement is enforced at three points: the report gate call, the one-block check before it, and the fourteen-field block recognition in pr-body.ts, whose test lives in pr-body.test.ts. A false positive from the second or third point survives a rollback that removes the first, and the named retest then passes without proving recovery.
Evidence: As cited; all eight test files pass at the pin, so the rollback text is the only issue.
Resolution condition: Rollout and rollback says which of the three points the rollback removes or relaxes and names the matching test files, or states that the one-block check and the fourteen-field recognition stay in force; or answer.
```

```text
[R4-REC-10] Pass 4 | rfcs/0000-rfc-process.md:634-642; .github/workflows/ci.yml:97-100 | Authority: P14, RFC-0005 REQ-HRN-185, RFC-0008 REQ-BLD-030
Finding: The text defers audit:reviews in Linux pull request CI to the check job of #244 and records the gap. The merge of origin/main added a reference audit to the guard job on the ground that it runs with Node built-ins and needs no install; audit:reviews imports Node built-ins and repository sources only, so a guard step could close the recorded gap now. The text stays true as written, so this is a recommendation.
Evidence: ci.yml:97-100; the import chain of tools/repo-check/src/review-reports.ts (Pass 4).
Resolution condition: A guard step runs npm run audit:reviews and RFC:634-642 is updated, or a follow-up issue records the step; or answer why it waits for #244.
```

## REV-0000-04: Disposition Ledger

Audit of the author's ledger for the 18 Round 3 findings, handed to the
orchestrator as a sanitized scratch file (`REQ-GOV-024`). The Round 3 report
closed every Round 1 and Round 2 ID, so none is carried. Every row was opened
at the pinned commit by its pass worker and spot-checked by the
orchestrator. A Round 3 ID closes when its Round 3 resolution condition is
met on disk; defects found in the new text carry `R4` IDs.

| ID | Code | Disposition | Evidence |
| --- | --- | --- | --- |
| `R3-COR-01` | `COR` | `Fixed` | Verified: `a551a062`, RFC:479-486, 680-686, 731; TPL:45-49; TP:79; `aef78a0e`, `review-schema.ts:398`; the three N51 tests pass. Both branches of the condition are met for the routes it named. Closed. Fence route: `R4-COR-01`. |
| `R3-COR-02` | `COR` | `Fixed` | Verified: `a551a062`, RFC:501-502, 513-517, 717-720, 725; TP:120; `aef78a0e`, `pr-review-check.ts:387-394`; the N52 test passes and runs the double-quote input on every OS. The condition (a NUL-separated verbatim listing and a control for a double quote or non-ASCII name) is met. Closed. Names changed before the match: `R4-COR-02`. |
| `R3-COR-03` | `COR` | `Fixed` | Verified: `a551a062`, RFC:673-679; the sentence on `TARGET:` is gone and owner and trigger stand. Closed. |
| `R3-RISK-01` | `RISK` | `Residual risk recorded` | Verified: owner (session commander), trigger and section at RFC:687-692. Resolved. |
| `R3-RISK-02` | `RISK` | `Residual risk recorded` | Verified: owner and trigger at RFC:693-698; `docs/engineering/context-profiles.md:11` shows room of 3,267; `#499` is open and blocks `#476`. Resolved. |
| `R3-RISK-03` | `RISK` | `Fixed` | Verified: `a551a062`, RFC:651-658 names the fixture reports and `## Test changes`. Resolved. Template note: `R4-REC-04`. |
| `R3-REC-01` | `REC` | `Fixed` | Verified: `a551a062`, RFC:484-486; TPL:48-49; TP:78; tests at `review-schema.test.ts:389` and `review-reports.test.ts:324` pass. Resolved. |
| `R3-REC-02` | `REC` | `Fixed` | Verified: `a551a062`, RFC:173, 563-564; agrees with `pr-review-check.ts:496-525`. Resolved. |
| `R3-REC-03` | `REC` | `Fixed` | Verified: `a551a062`, RFC:733-735; the gap's owner and trigger at TP:144-151. Resolved. |
| `R3-REC-04` | `REC` | `Fixed` | Verified: `a551a062`, REF:59-63 ("counted from their persisted reports"). Resolved. |
| `R3-REC-05` | `REC` | `Fixed` | Verified: `a551a062`, RFC:170, 172, 496 agree with RFC:451-456 and TPL:229-236. Resolved. One more clause: `R4-REC-05`. |
| `R3-REC-06` | `REC` | `Fixed` | Verified: `a551a062`, `agents/prompts/rfc-reviewer.md:148-156`; `agents/skills/rfc-reviewer/SKILL.md:112-117, 262-270`; `docs/engineering/reviews/README.md:35-42`; the old wording remains only in committed earlier reports; generated copies match (`agents:sync -- --check` exit 0). Resolved. |
| `R3-REC-07` | `REC` | `Fixed` | Verified: `a551a062`, `agents/prompts/rfc-reviewer.md:74-77`. Resolved. |
| `R3-REC-08` | `REC` | `Fixed` | Verified: `a551a062`, RFC:451-463; TPL:29-36, 235-236; the partly-written sentence remains only in the committed Round 3 report. Resolved. Leftovers: `R4-REC-06`. |
| `R3-REC-09` | `REC` | `Fixed` | Verified: `a551a062`, RFC:538-541 (text option); TP:119; the P13 test at `pr-review-gate.test.ts:873-885` passes, paired with N47. Resolved against its condition. The new sentence fails for adjacent input: `R4-COR-03`. |
| `R3-REC-10` | `REC` | `Fixed` | Verified: `a551a062`, RFC:659-664 measures from the pinned commit. Resolved. Scope: `R4-REC-08`. |
| `R3-REC-11` | `REC` | `Fixed` | Verified: `a551a062`, RFC:665-672. Resolved. |
| `R3-REC-12` | `REC` | `Fixed` | Verified: `a551a062`, RFC:373-374; `#501` is open and covers the base-text paragraph. Resolved. |

Result: 18 of 18 answered within their allowed dispositions and verified on
disk; zero missing or evaded entries; the ledger holds no home path, email
address or transcript text. Three line citations and one sum are slightly
off (listed in `REV-0000-02`); none contradicts a resolution condition.
`DISPOSITION-LEDGER: complete`.

## REV-0000-05: Verification evidence

- **Revision:** `git rev-parse HEAD` returned the pinned commit; the working
  tree was clean before dispatch.
- **Frozen rows:** `git diff origin/main...aef78a0e --
  rfcs/0000-rfc-process.md` adds five requirement rows and removes or alters
  none.
- **Decision commitment (`REQ-GOV-034`):** All 38 distinct decision IDs cited
  by the RFC, its test plan, the reference supplement, the template and the
  README have rows in `docs/decisions.md` at the pinned commit (Pass 0); the
  orchestrator read the `D2f16-017` and `D2f16-023` rows.
- **Checks run at the pinned commit (Pass 4):** `npm run audit:reviews` exit
  `0` (6 reports); `npm run check:review` on the Round 3 report exit `0`;
  `npm run check:refs` on the five specification files exit `0` (one warning
  on base text); `npm run agents:sync -- --check` exit `0`;
  `npm run governance:sync -- --check` exit `0`; `npm run trace -- --check`
  printed no stale or failure message (its exit status was masked by a
  pipe).
- **Tests run at the pinned commit (Pass 4, macOS):**
  `review-schema.test.ts` 12 of 12, `review-reports.test.ts` 8 of 8,
  `review-reports-bounds.test.ts` 7 of 7, `pr-review-check.test.ts` 32 of
  32, `pr-review-gate.test.ts` 22 of 22, `pr-review-report.test.ts` 3 of 3,
  `pr-body.test.ts` 54 of 54, `doc-review-exempt.test.ts` 5 of 5; zero
  skipped.
- **Orchestrator probes (untracked scratch, no tracked file changed):** a
  script importing the pinned `review-schema.ts` and `pr-body.ts` ran the
  report validator and both block parsers on the inputs of `R4-COR-01` and
  `R4-COR-03`; a scratch copy of the gate test with one appended case ran
  the gate over four added file names (`R4-COR-02` and the dropped echo
  risk).
- **Orchestrator spot-checks on disk:** `pr-review-check.ts:372-412`
  (bounded Git read), :470-530 (binding); `pr-body.ts:649-735`;
  `review-schema.ts:170-192`; `pr-review-gate.test.ts:810-885`;
  `context-profiles.md:11, 143`; `review-reports.ts:253`; REF:63; the
  prompt's target input line; issue `#501`.
- **Clean spot-checks:** three inline `Versions:` entries with one archive
  pointer; `REF-0000-03` matches the moved text; the size and path bounds
  match their constants and precede every read; the delta adds no loop and
  no I/O import to the leaf parser; Git runs without a shell, without
  inherited Git variables and with the option terminator; `F-GOV-002` is
  `failing` and lists the test files the test plan lists; the delta's added
  lines hold no home path, email address or session shorthand.
- **Not verified:** rendering of the `R4-COR-01` input on GitHub (two
  CommonMark libraries only); the invalid-UTF-8 name through the gate
  (reasoned from a decode probe; the backslash name was executed); the
  Windows and Ubuntu runs of the new tests; the live pull request proof of
  the gate (`P8`); whether the governance job is a required check; the full
  `npm run check` run, reported by the author.
- **Report validation:** `npm run check:review` on this file after writing;
  the calling session owns `git add`, `git commit` and `git push`
  (`D8efc-002`).
