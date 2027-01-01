# RFC-0000 Review: RFC-lite process (v1.10)

- Review of: [RFC-0000](../../../../rfcs/0000-rfc-process.md)
- Normative status: Non-normative review record (requirements live exclusively
  in RFC-0000)

## REV-0000-01: Round summary and verdict

```text
VERDICT: fail
TARGET: rfcs/0000-rfc-process.md (v1.10, c5e9107b...a93ae29d, #426)
ROUND: 3
PASSES: 0, 1, 2, 3, 4
SUBAGENTS: 5 dispatched, 5 completed
OBJECTIONS: 0
CORRECTIONS: 3
RISKS: 15 (12 resolved, 3 unresolved)
RECOMMENDATIONS: 22 (10 resolved, 12 unresolved)
UNRESOLVED-FEEDBACK: 15
DISPOSITION-LEDGER: complete
BLOCKING: R3-COR-01 (parity rule covers line-opening HTML only, so a comment opened mid-line or after a list marker hides a parser-counted passing block, while the security table and template claim more), R3-COR-02 (a triggered RFC file whose name git ls-tree quotes is read as absent and escapes version binding), R3-COR-03 (the reviewed-revision residual risk states that TARGET names the pull request, which the grammar does not require and no committed report does)
EVIDENCE: pinned a93ae29da6a79785f64a11eb75d27f5445455a8ab097048abb89b0bce2362f0d against base origin/main c5e9107b; delta commits since Round 2 53208975, df063ad5, 03efa024, 7b3390b2, a93ae29d, with no squash or force-push since Round 2 (9a2ddc82 is an ancestor of the pin); reviewer prompt, skill and profile read from origin/main (REQ-HRN-181) with docs/engineering/reviews/RRR-TEMPLATE.md taken from the pinned commit because it is absent at origin/main (partial bootstrap); rfcs/0000-rfc-process.md, docs/engineering/rfcs/0000-rfc-process-{test-plan,reference,history}.md, docs/engineering/reviews/{RRR-TEMPLATE,README}.md, docs/decisions.md (D2f16-017, D7141-041, D8efc-002, D1062-001, D1062-006, D40ff-008), agents/prompts/rfc-reviewer.md, agents/skills/rfc-reviewer/SKILL.md, .github/PULL_REQUEST_TEMPLATE.md, .github/workflows/{ci,pr}.yml, docs/features.json (F-GOV-002), docs/engineering/context-profiles.md, tools/governance/src/{review-schema,rfcs}.ts, tools/md-lint/src/pr-review-check.ts, tools/repo-check/src/review-reports.ts, tools/ci/src/pr-body.ts and the seven review test files; sibling RFC-0004 (T7, T14), RFC-0005 (REQ-HRN-071, 183, 185, 254), RFC-0008 (REQ-BLD-045, 080, 110), RFC-0015 (REQ-PRC-026), RFC-0040 (REQ-GOV-060, 063); issues #216, #244, #431, #476; audit:reviews, check:review, check:refs, trace --check and agents:sync --check exit 0; 132 of 132 tests pass in the seven review test files; two orchestrator probes run outside the repository
REPORT: docs/engineering/reviews/rfcs/0000-rfc-process-review-v1.10-2026-12-31-05-02.md, docs/engineering/reviews/rfcs/0005-agent-harness-review-v1.35-2026-12-31-05-02.md
```

## REV-0000-02: Subagent dispatch and consolidation

- **Pinned revision:**
  `a93ae29da6a79785f64a11eb75d27f5445455a8ab097048abb89b0bce2362f0d`, the
  branch head, against base `origin/main` `c5e9107b`.
- **Delta since Round 2 (`REQ-GOV-024`):** Five non-squashed commits follow
  `9a2ddc82`, which added the Round 2 reports: `53208975` (decision
  `D2f16-017`), `df063ad5` (specification), `03efa024` and `7b3390b2`
  (failing tests) and `a93ae29d` (implementation). The branch was not
  rewritten after Round 2. Each `Fixed` claim was opened at the pinned
  commit.
- **Base-commit reviewer sources (`REQ-HRN-181`):** The orchestrator ran with
  the `origin/main` role prompt and read the `origin/main` skill and profile
  through `git show`. `RRR-TEMPLATE.md` is absent at `origin/main`, so the
  pinned copy governed this report (partial bootstrap).
- **Dispatch:** `5 dispatched, 5 completed`, zero retries. Pass 0 ran alone
  and returned `PROCEED`; Passes 1 to 4 then ran concurrently, each with its
  rubric, its narrow authorities, the Round 2 findings of its pass and the
  ledger, and none of another pass's findings. One Pass 0 lead (a comment
  opened mid-line) was handed to Pass 3 to confirm or refute on its own
  reading of the code. The harness offers no `research` agent type, so each
  pass worker ran as a general-purpose agent under written read-only limits.
  A scan of the five worker transcripts found zero file-writing tool calls
  and zero mutating Git commands; only the Pass 4 worker ran checks and
  tests, and `git status --short` afterwards showed this round's report
  files alone.
- **Duplicates merged (20 raw findings and 5 worker notes to 18
  consolidated):**
  - Pass 0 (as `RISK`), Pass 3 (as `COR`) and a Pass 2 note each reported
    the line-start limit of the parity rule: `R3-COR-01`.
  - Pass 0 and a Pass 2 note each reported the "no file" against "no
    triggered file" wording: `R3-REC-02`.
  - Pass 1's halt-rule finding and Pass 4's write-permission wording finding
    share one cause, agent-facing text that lags the RFC: `R3-REC-06`.
  - Pass 2's partly-written-report finding and its note on committing a
    round's reports together share the repair bullet: `R3-REC-08`.
  - Pass 1's partial verification of `R2-COR-05` became `R3-RISK-03`.
- **Reclassified (`REQ-GOV-022`):**
  - The quoted-file-name gap stays `COR`, not `OBJ`: the RFC text is right
    and the reader departs from it. A second guard exists (two files under
    one number fail `npm run governance:sync -- --check`, which
    `.github/workflows/ci.yml` runs), which bounds the exposure and does not
    make the stated binding true.
  - The partly-written-report contradiction is `REC`, not `COR`: reading the
    partial file as an abandoned run's file reaches a valid round through
    the removal rule of the same subsection.
  - The parity gap is `COR`, as its Round 2 predecessor `R2-COR-07` was: the
    security table and the template state a control the rule and code do not
    deliver.
- **Dropped or routed:**
  - To `doc-reviewer`: "moved unchanged" in `REF-0000-01` and the `v1.10`
    `Versions:` entry, where the alternatives were edited in the same delta
    (`REF-0000-02` is text-identical to `origin/main`); "these five rows" in
    the `Versions:` entry, where three rows changed this round.
  - To the mission commander, outside the RFC: the `F-GOV-002` note in
    `docs/features.json` names two of the open proofs and says
    `ci:doc-review` enforces the layout, which it does not.
  - Dropped: the skill's missing-path halt wording; the occasion for
    measuring the 2 s audit trigger; the junction detail of the Windows skip
    row, which errs on the safe side.
- **Disclosures judged:**
  - Moving the alternatives and three historical sections to the reference
    supplement: `REQ-GOV-017` to `019` hold for the new file (header, kind,
    `REF-` IDs cited from the RFC, listed under `## Supplements`, no
    `## Sources`, no requirement rows), no bullet was lost and the pointer
    under `## Alternatives` names its contents. Accepted. Two consequences
    are filed: the thin budget margin (`R3-RISK-02`) and Pass 1's reach to
    the moved text (`R3-REC-07`).
  - A line-start autolink rejected as HTML in reports: within the stated
    rule and on the safe side. Accepted.
  - An untriggered RFC file that shares a number with a triggered one is not
    bound: consistent with "every triggered RFC file" in `REQ-GOV-033`; a
    pull request that adds such a file triggers it. Accepted; wording in
    `R3-REC-02`.
  - Four test files spell out skeleton titles in fixture reports: these are
    filled instances, which `REQ-GOV-031` permits. Not a restated section
    list. The second edit site they create is `R3-RISK-03`.
- **In-place edit ruling:** Agreed. `D2f16-017` is committed in
  `docs/decisions.md` at `53208975`, before the pin (`REQ-GOV-034`). It is
  consistent with `REQ-GOV-027` (adoption at squash-merge) and narrows
  `D7141-041` on the overlap only. The diff against `origin/main` removes or
  alters no row from `REQ-GOV-001` to `029`.
- **Convergence (`REQ-GOV-023`):** Open totals are 23 (Round 1), 27
  (Round 2) and 18 (Round 3: 0 + 3 + 15). The transition from Round 2 is a
  strict decrease, so the two-transition halt does not apply. Every Round 1
  and Round 2 ID is closed, so no ID stands open at `origin + 2`. No halt
  condition holds. Two rounds remain before the `Round 5` ceiling, and the
  18 open items are new findings on the Round 3 delta or late catches.

## REV-0000-03: Consolidated findings

Line numbers refer to the pinned commit. `TP` is the test plan supplement,
`TPL` is `RRR-TEMPLATE.md` and `REF` is the reference supplement.

### Pass 0: Specification precision, evidence and EARS verifiability

```text
[R3-COR-03] Pass 0 | rfcs/0000-rfc-process.md:714-719; docs/engineering/reviews/RRR-TEMPLATE.md:157 | Authority: P8, RFC-0000 REQ-GOV-024, REQ-GOV-030, D2882-013
Finding: The "Reviewed revision" residual risk rests on a statement the record contradicts: "The report's `TARGET:` names the pull request, whose head ref keeps the last pushed head."
Evidence: TPL:157 lets TARGET be a pull request number, a commit range or SHA, or rfcs paths, so it need not name a pull request. The committed RFC-0000 reports of Rounds 1 and 2 name issue #426, and `gh pr list --head <branch> --state all` returns nothing: reviews are recorded before the pull request opens, so no pre-open round has a head ref to keep.
Resolution condition: RFC:715-717 states what does keep a revision resolvable (for example: once the pull request exists, TARGET names it; pins of rounds run before it opens, or before a rebase, may stay unresolvable), or TPL:157 requires the pull request number once one exists. Owner and trigger stay as recorded.
```

```text
[R3-REC-01] Pass 0 | rfcs/0000-rfc-process.md:529-530; docs/engineering/reviews/RRR-TEMPLATE.md:48-49 | Authority: RFC-0000 REQ-GOV-020, REQ-GOV-029
Finding: [ambiguity] The setext rule says "only `=` or only `-` characters"; the code also flags an underline with leading or trailing spaces or tabs. Two test authors disagree on an indented `---` under a text line (pass by the text, exit 1 by the code). The code matches rendering.
Evidence: tools/governance/src/review-schema.ts:68.
Resolution condition: Both texts add "apart from leading or trailing spaces or tabs", or answer.
```

```text
[R3-REC-02] Pass 0 | rfcs/0000-rfc-process.md:179,603-605 | Authority: RFC-0000 REQ-GOV-033
Finding: [ambiguity] The RFC binds at `<mergeBase>` "solely when that number has no file at `<head>`"; the code does so when no triggered file of the number exists at `<head>`. They differ when a pull request deletes one file while an untouched file of the same number remains, a state `governance:sync -- --check` already rejects.
Evidence: tools/md-lint/src/pr-review-check.ts:507-519.
Resolution condition: RFC:179 and RFC:603-605 say "no triggered file at `<head>`", or answer.
```

```text
[R3-REC-03] Pass 0 | rfcs/0000-rfc-process.md:754-756,763-766; docs/engineering/rfcs/0000-rfc-process-test-plan.md:141-148 | Authority: RFC-0000 REQ-GOV-024
Finding: RFC:754-756 says the residual risks are those of Thresholds and residual risks. The proof-gap risk recorded for R2-RISK-02 (owner, trigger) lives only in TC-0000-02 "Proof tags", and the Test plan pointer does not mention it.
Evidence: As cited.
Resolution condition: RFC:754-756 or RFC:763-766 points to the TC-0000-02 residual risk, or the risk gains a bullet under Thresholds and residual risks; or answer.
```

```text
[R3-REC-04] Pass 0 | docs/engineering/rfcs/0000-rfc-process-reference.md:59-62 | Authority: Pass 0 rubric (measurement boundaries), D40ff-008
Finding: The synchronized-rounds reversal trigger added this round names its sample ("more than 4 of the last 20 multi-RFC pull requests") and no data source; its two sibling triggers name one.
Evidence: REF:49-51 ("counted from their `pr.yml` runs") and REF:82-84 ("counted in `docs/decisions.md`") against REF:59-62.
Resolution condition: REF:59-62 names the source (for example the persisted reports of those pull requests), or answer.
```

### Pass 1: Problem framing, scope, UX and alternatives

```text
[R3-RISK-03] Pass 1 | rfcs/0000-rfc-process.md:692-698; tools/repo-check/test/review-reports.test.ts:87-118; tools/repo-check/test/review-reports-bounds.test.ts:84-115,221-231; tools/md-lint/test/pr-review-check.test.ts:753-784; tools/md-lint/test/pr-review-report.test.ts:71-102 | Authority: P17, RFC-0000 REQ-GOV-031, D2432-008
Finding: The template-evolution residual risk names one migration step (the headings of every committed report). Four test files build fixture reports with the five skeleton titles spelled out and validate them against the real template, so a skeleton H2 change also turns `npm run check` red there. The fixtures are filled instances, which REQ-GOV-031 permits; the unrecorded edit site is the risk.
Evidence: `git grep -c "Round summary and verdict" a93ae29d -- tools` lists those four files.
Resolution condition: RFC:692-698 names the fixture reports of tests that load the real template as part of the same migration pull request (listed under `## Test changes`), or the four builders read their titles from the template as tools/md-lint/test/pr-review-gate.test.ts:25-30 does.
```

```text
[R3-REC-05] Pass 1 | rfcs/0000-rfc-process.md:176,178,540 | Authority: P18, D2882-013, RFC-0000 Report immutability
Finding: [ambiguity] Report immutability limits the calling session to two edits "and no other" and sends any other defect back to the reviewer. REQ-GOV-030, REQ-GOV-032 and the exit table still direct "the author or calling session" to repair a failing report; elsewhere in RFC-0000 "author" is the RFC author, who would then edit an independent review record.
Evidence: RFC:176, 178, 540 against RFC:495-501 and TPL:228-234.
Resolution condition: For a review report the three clauses name the calling session within Report immutability, or a reviewer rerun, keeping "author" for other layout entries; or answer.
```

```text
[R3-REC-06] Pass 1 | agents/prompts/rfc-reviewer.md:143-150; agents/skills/rfc-reviewer/SKILL.md:112-117,262-270; docs/engineering/reviews/README.md:35-40 | Authority: P17, P24, RFC-0000 Synchronized rounds, RFC-0005 REQ-HRN-183
Finding: Agent-facing text changed on this branch lags two rules the RFC now states. (a) The prompt and skill repeat the literal REQ-GOV-023 halts and carry no pointer to Synchronized rounds, where the halts apply per RFC and a total already at 0 trips none; read alone, they halt an RFC that converged while a sibling stays open. (b) The README and skill still say write permission holds "across supported harnesses" and "across all generated subagents", the wording R2-RISK-06 narrowed in the RFC, and name no fallback.
Evidence: prompt:145 against RFC:632-635; README.md:36 against RFC:449-460.
Resolution condition: The prompt or skill halt step points to Synchronized rounds, and both passages say "on the harnesses REQ-HRN-183 names" or link the fallback of the template's workflow step 2; or answer.
```

```text
[R3-REC-07] Pass 1 | rfcs/0000-rfc-process.md:727-730; agents/prompts/rfc-reviewer.md:71-73; agents/skills/rfc-reviewer/SKILL.md:68-71 | Authority: Pass 1 rubric, P22
Finding: `## Alternatives` is now a pointer to REF-0000-01. The reviewer's target input carries only touched supplements, so a later RFC-0000 amendment that leaves the reference supplement untouched dispatches Pass 1 without the alternatives it audits.
Evidence: As cited.
Resolution condition: The prompt's target input or the Pass 1 rubric includes a supplement cited from the target RFC's `## Alternatives`, or answer.
```

### Pass 2: Architecture, data model, interfaces and bounded paths

```text
[R3-RISK-01] Pass 2 | rfcs/0000-rfc-process.md:502-509; docs/engineering/reviews/RRR-TEMPLATE.md:222-227 | Authority: P8, P10, RFC-0000 REQ-GOV-030, REQ-GOV-033
Finding: The tamper check reverts every change "other than the assigned report paths of the round", so it cannot see one reviewer of a synchronized round, perhaps steered by hostile RFC text, changing a sibling's assigned and still uncommitted report. `git status --porcelain` shows only expected untracked paths. The remaining guard is the prompt rule that a reviewer writes its own path alone, and no residual risk records this.
Evidence: RFC:502-505; RFC:619-629 (several reports per round); RFC:453-455 (write scope is a prompt-level property).
Resolution condition: Either the calling session records each report's content hash when its run returns and rechecks it before staging, with a paired TC-0000-02 control, or Thresholds and residual risks records the risk with owner and revisit trigger.
```

```text
[R3-REC-08] Pass 2 | rfcs/0000-rfc-process.md:495-501; docs/engineering/reviews/RRR-TEMPLATE.md:32-36,228-234 | Authority: RFC-0000 REQ-GOV-030, D40ff-008
Finding: [ambiguity] The repair bullet now allows the calling session two edits "and no other", yet keeps "A partly written uncommitted report is rewritten in full before commit", which names no actor: the caller may not rewrite it, and a reviewer that finds its path occupied returns without writing. The removal rule of the next bullet gives a working recovery (remove, later minute, rerun). Separately, nothing says a round's reports are committed together, so a report committed before a sibling's path is reassigned keeps a stale `REPORT:` that only a new round repairs.
Evidence: RFC:497-501 against RFC:491-494 and RFC:505-508.
Resolution condition: The partly-written sentence is dropped or restated as the removal-and-rerun recovery, and workflow step 4 commits the round's reports together once their `REPORT:` sets agree; or answer.
```

```text
[R3-REC-09] Pass 2 | rfcs/0000-rfc-process.md:581-582 | Authority: P10, RFC-0000 REQ-GOV-033
Finding: "A second block, passing or not, fails the check" holds for a complete fourteen-field block. A passing block followed by a partial block (a `VERDICT: fail` line and a few fields) passes; the partial block is printed as ignored. This is the reverse of the report rule adopted this round (exactly one `VERDICT:` line).
Evidence: tools/ci/src/pr-body.ts:663-702; tools/md-lint/src/pr-review-check.ts:653-662.
Resolution condition: The gate counts `VERDICT:` lines of the section and fails above one, with a TC-0000-02 control, or RFC:581-582 states that incomplete blocks are ignored with a note; or answer.
```

### Pass 3: Security, hostile input, privacy and forensic integrity

```text
[R3-COR-01] Pass 3 | rfcs/0000-rfc-process.md:525-530,752; docs/engineering/reviews/RRR-TEMPLATE.md:46-49; tools/governance/src/review-schema.ts:66,396-403,440-441 | Authority: RFC-0004 T7, P7, P10, RFC-0000 REQ-GOV-029, REQ-GOV-032, REQ-GOV-033
Finding: The parity rule written "so that the checks read what a person sees rendered" covers only HTML that opens a line. The verdict counter counts every trimmed line that starts with `VERDICT:`. An HTML comment opened mid-line in a paragraph, or after a list marker, hides the fourteen field lines from a rendered reader while the parser reads them as the section's one block; a visible `**VERDICT: fail**` line beside it is not counted. The security table row ("Reports with an HTML comment ... exit `1`") and TPL:46-47 ("a report holds no HTML comment") state more than the rule and code enforce. This is the R2-COR-07 route by a construct the fix does not cover.
Evidence: Orchestrator probe against the pinned parser, with the Round 2 report as base text: a paragraph line ending in an opening comment marker, the fourteen passing field lines, a closing marker and a bold fail line gives zero content defects and a parsed verdict of pass; the list-marker variant gives the same; the line-start control gives one content defect. Passes 0 and 3 reached the same result from the code independently. Link titles that span lines and a lone carriage return are further routes reasoned from CommonMark and not executed.
Resolution condition: Either the rule and code close the route (for example: outside code fences a report holds no comment opener anywhere on a line, and the first section's block sits in a top-level `text` fence), with TC-0000-02 controls for the mid-line and list-marker cases expecting a non-zero exit; or RFC:752 and TPL:46-47 are narrowed to line-opening HTML and the remaining case is recorded under Thresholds and residual risks with owner and trigger.
```

```text
[R3-COR-02] Pass 3 | tools/md-lint/src/pr-review-check.ts:386-389,501-507; rfcs/0000-rfc-process.md:599-603,749; docs/engineering/rfcs/0000-rfc-process-test-plan.md:112 | Authority: RFC-0000 REQ-GOV-033, RFC-0004 T7 and T14, P10
Finding: The binding of "every triggered RFC file" at `<head>` fails open for a file name that `git ls-tree` prints quoted. The bounded reader runs `ls-tree -l` without `-z` and treats an entry as present only when a line ends with a tab and the verbatim path; a name holding a double quote, a backslash, a control character or, by default, a non-ASCII byte is printed quoted, matches nothing and is returned as absent. The binding skips absent paths without a defect. A pull request that amends a reviewed `rfcs/0001-a.md` and adds a second file under 0001 with such a name passes the gate with the new file bound to no report: the second-file case R2-OBJ-01 closed. The trigger list keeps names verbatim, and the security table does not list RFC file names as untrusted input.
Evidence: Orchestrator probe in a throwaway repository: `git ls-tree -l HEAD` prints a name with a double quote and a name with a non-ASCII letter inside quotes with escapes, while `git diff --name-status -z` prints both verbatim. pr-review-check.ts:388-389 and :504. N44 uses plain ASCII slugs only. A second guard exists and bounds the exposure: two files under one number fail `npm run governance:sync -- --check`, which ci.yml runs on pull requests; whether that job is a required check was not verified.
Resolution condition: The reader runs `ls-tree -l -z` and matches names verbatim, or treats listed output without a matching entry as a read defect, and TC-0000-02 gains a negative control (a reviewed file amended plus a second file of its number whose name holds a double quote or a non-ASCII byte: non-zero exit citing entry index and RFC number).
```

```text
[R3-REC-10] Pass 3 | rfcs/0000-rfc-process.md:699-704 | Authority: P7, P8, RFC-0000 REQ-GOV-024
Finding: The same-version check runs `git log <report-commit>..<head> -- rfcs/`. It misses RFC edits committed with the reports and edits between the pinned review commit and the report commit; the workflow does not require a commit that holds reports alone.
Evidence: RFC:702; the report's own EVIDENCE: field already records the pinned commit.
Resolution condition: Measure from the pinned commit the cited reports record, or require a reports-only commit; or answer.
```

```text
[R3-REC-11] Pass 3 | rfcs/0000-rfc-process.md:705-713 | Authority: RFC-0004 T14, D7141-016
Finding: The gate-code trigger names four files; the gate also runs what it imports (tools/ci/src/pr-body.ts for block parsing and field grammar, tools/governance/src/frontmatter.ts, tools/md-lint/src/generated.ts) and the `ci:doc-review` script entry of package.json. A change there can weaken the gate without firing the trigger.
Evidence: tools/md-lint/src/pr-review-check.ts:12-48; package.json `ci:doc-review`.
Resolution condition: The trigger is the gate entry, what it imports, its script entry and pr.yml, or lists those files; or answer.
```

### Pass 4: Operability, rollout, migration and verification

```text
[R3-RISK-02] Pass 4 | docs/engineering/context-profiles.md:11,139-155; rfcs/0000-rfc-process.md:335-336 | Authority: RFC-0005 REQ-HRN-254, D8326-003, P22, P14
Finding: After this branch the rfc-reviewer profile reads 100,287 characters in full before its target (RFC-0000 68,074, the skill 18,674, the new template 13,539), up from 60,932 on origin/main, and its room for the largest RFC is 3,257 of 360,000. Issue #476 plans new RFC-0000 rows; that amendment, or any growth of RFC-0008, the skill or the template beyond 3,257 characters, makes `npm run agents:sync` fail under REQ-HRN-254 and with it `npm run check` for every branch.
Evidence: context-profiles.md:11 (`356743 (max RFC) | 360000 | 3257`); `gh issue view 476`.
Resolution condition: Thresholds and residual risks (or the RFC-0005 owner of REQ-HRN-254) records the margin with an owner and a trigger no later than the start of #476, or margin is restored now (more design text to the reference supplement, or template examples split out).
```

```text
[R3-REC-12] Pass 4 | rfcs/0000-rfc-process.md:410-418 | Authority: D40ff-008, RFC-0000 REQ-GOV-020
Finding: "Rollout and rollback holds the same contract for REQ-GOV-032 and REQ-GOV-033" stopped being true when the R2-COR-09 fix removed the advisory option there and added `## Test changes` disclosure and an owner for restoring enforcement. [late-catch] The REQ-GOV-025 paragraph above it, base text, still offers advisory logging and names a retest its own rollback turns red.
Evidence: RFC:413-418 against RFC:652-671.
Resolution condition: RFC:417-418 says Rollout and rollback holds the rollback contract for the two rows; a follow-up issue may align the REQ-GOV-025 paragraph; or answer.
```

## REV-0000-04: Disposition Ledger

Audit of the author's ledger for the 27 Round 2 findings; the Round 2 report
closed all 23 Round 1 IDs, so none is carried. Every row was opened at the
pinned commit. A Round 2 ID closes when its Round 2 resolution condition is
met on disk; defects found in the new text carry `R3` IDs.

| ID | Code | Disposition | Evidence |
| --- | --- | --- | --- |
| `R2-OBJ-01` | `OBJ` | `Fixed` | Verified: `df063ad5`, RFC:179, 599-609, 749; TP:112-113; `a93ae29d`, `pr-review-check.ts:497-521`; tests for the move, the second file and the deletion pass. Closed. Quoted names: `R3-COR-02`. |
| `R2-OBJ-02` | `OBJ` | `Fixed` | Verified: `df063ad5`, RFC:495-509, 639-642; TPL:29-37, 222-234; TP:60, 119; the two-RFC reassignment and tamper walks end in a state the gate accepts. Closed. Leftovers: `R3-RISK-01`, `R3-REC-08`. |
| `R2-COR-01` | `COR` | `Fixed` | Verified: `df063ad5`, TPL:125-129 equals `tools/ci/src/pr-body.ts:119-121`; TP:120; bare-token test passes. Closed. |
| `R2-COR-02` | `COR` | `Fixed` | Verified: `df063ad5`, RFC:179, 605-609; TP:114-115; `pr-review-check.ts:479-485, 507-511`. Closed. |
| `R2-COR-03` | `COR` | `Fixed` | Verified: `df063ad5`, TP:33-40 equals `F-GOV-002` `tests`; TP:58, 66, 113, 116. Closed. |
| `R2-COR-04` | `COR` | `Fixed` | Verified: `df063ad5`, `agents/prompts/rfc-reviewer.md:76-82, 151-171`; `agents/skills/rfc-reviewer/SKILL.md:86-88, 279-300`; `.github/PULL_REQUEST_TEMPLATE.md:68-76`; the old wait wording remains only in committed earlier reports; generated copies match (`agents:sync -- --check` exit 0). Closed. Further ripple: `R3-REC-06`. |
| `R2-COR-05` | `COR` | `Fixed` | Verified: `a93ae29d`, the title list and its equality assertion are gone from `review-schema.test.ts` and `pr-review-gate.test.ts`, which now read titles from the template; TP:66. Closed against its condition. The ledger's sentence that no tracked file but the template holds the titles is wider than the disk: four test files hold them in fixture reports, which `REQ-GOV-031` permits as filled instances. Edit-site effect: `R3-RISK-03`. |
| `R2-COR-06` | `COR` | `Fixed` | Verified: `df063ad5`, RFC:179, 564-568, 581-582; TPL:137-139; TP:117; `a93ae29d`, `pr-review-check.ts:653-662` rejects before any read. Closed. Partial blocks: `R3-REC-09`. |
| `R2-COR-07` | `COR` | `Fixed` | Verified: `df063ad5`, RFC:526-530, 592-598, 752; TPL:46-49, 131-134; TP:78, 118; `a93ae29d`, `review-schema.ts:396-412, 441-448`. Every stated part of the condition is met. Closed. Uncovered routes: `R3-COR-01`. |
| `R2-COR-08` | `COR` | `Fixed` | Verified: `df063ad5`, RFC:545-551, 738-741; the version-binding read goes through the bounded readers in both modes. Closed. |
| `R2-COR-09` | `COR` | `Fixed` | Verified: `df063ad5`, RFC:652-671; each retest is reachable after its action and every test file covering the rolled-back behavior is named. Closed. Wording above it: `R3-REC-12`. |
| `R2-RISK-01` | `RISK` | `Residual risk recorded` | Verified: owner `#244`, trigger (its `check` job landing) and the specific gap at RFC:675-683. Resolved. |
| `R2-RISK-02` | `RISK` | `Residual risk recorded` | Verified: owner (session commander), trigger (any change setting `F-GOV-002` to `passing`) and restated premise at TP:134-148. Resolved. Reach from the RFC: `R3-REC-03`. |
| `R2-RISK-03` | `RISK` | `Residual risk recorded` | Verified: owner and trigger at RFC:714-719. Resolved as a disposition. Its mitigation sentence is inaccurate: `R3-COR-03`. |
| `R2-RISK-04` | `RISK` | `Fixed` | Verified: `df063ad5`, RFC:632-638; TPL:112-115, 166. Resolved. |
| `R2-RISK-05` | `RISK` | `Residual risk recorded` | Verified: owner, both triggers and action at RFC:684-691. Resolved. |
| `R2-RISK-06` | `RISK` | `Fixed` | Verified: `df063ad5`, RFC:449-460; TPL:217-221; prompt and skill hold the fallback; `#431` and `#216` are open and fit. Resolved. Wording elsewhere: `R3-REC-06`. |
| `R2-RISK-07` | `RISK` | `Fixed` | Verified: issue `#244` holds a checklist item for `npm run audit:reviews` in the Linux pull request `check` job; RFC:675-678. Resolved. |
| `R2-RISK-08` | `RISK` | `Fixed` | Verified: `a93ae29d`, the link cases are subtests that record a skip naming the platform and `REQ-BLD-080`; TP:86, 122. Resolved. |
| `R2-REC-01` | `REC` | `Fixed` | Verified: the five thresholds it named now state sample, source or judgment (RFC:567-568, 686-689; REF:49-51, 82-84). Resolved. A trigger added this round lacks its source: `R3-REC-04`. |
| `R2-REC-02` | `REC` | `Adopted` | Verified: RFC:179, 588-591. Resolved. |
| `R2-REC-03` | `REC` | `Adopted` | Verified: REF:39-41, 52-69. Resolved. |
| `R2-REC-04` | `REC` | `Adopted` | Verified: RFC:495-501; TPL:32-36, 228-234. Resolved. Other clauses: `R3-REC-05`. |
| `R2-REC-05` | `REC` | `Adopted` | Verified: RFC:178, 475-478, 578-579. Resolved. |
| `R2-REC-06` | `REC` | `Answered` | Verified: the rationale engages the pivot directly (cost, new failure clause, new controls); pivot at REF:70-76; observable trigger at RFC:699-704. Resolved. Refinement: `R3-REC-10`. |
| `R2-REC-07` | `REC` | `Adopted` | Verified: RFC:705-713. Resolved. Refinement: `R3-REC-11`. |
| `R2-REC-08` | `REC` | `Adopted` | Verified: RFC:176. Resolved. |

Result: 27 of 27 answered within their allowed dispositions and verified on
disk; zero missing or evaded entries; the ledger holds no home path, email
address or transcript text. Two evidence sentences are wider than the disk
(`R2-COR-05`, and "three ratio triggers" under `R2-REC-01`); neither
contradicts the finding's resolution condition. `DISPOSITION-LEDGER:
complete`.

## REV-0000-05: Verification evidence

- **Revision:** `git rev-parse HEAD` returned the pinned commit; `git log
  origin/main..HEAD` lists `9a2ddc82` below the five delta commits.
- **Frozen rows:** `git diff origin/main...a93ae29d --
  rfcs/0000-rfc-process.md` adds five requirement rows and removes or alters
  none.
- **Decision commitment (`REQ-GOV-034`):** All 38 distinct decision IDs
  cited by the RFC, its test plan, the reference supplement, the template
  and the README have rows in `docs/decisions.md` at the pinned commit.
- **Checks run at the pinned commit (Pass 4):** `npm run audit:reviews` exit
  `0` (4 reports); `npm run check:review` on the Round 2 report exit `0`;
  `npm run check:refs` on the five specification files exit `0` (one warning
  on base text); `npm run trace -- --check` exit `0`, listing the
  decision-commitment row as untested; `npm run agents:sync -- --check` exit
  `0`.
- **Tests run at the pinned commit (Pass 4):** `review-schema.test.ts` 10 of
  10, `review-reports.test.ts` 7 of 7, `review-reports-bounds.test.ts` 7 of
  7, `pr-review-check.test.ts` 32 of 32, `pr-review-gate.test.ts` 19 of 19,
  `pr-review-report.test.ts` 3 of 3, `pr-body.test.ts` 54 of 54; zero
  skipped on macOS.
- **Orchestrator probes (outside the repository):** a script importing the
  pinned `review-schema.ts` ran `validateReviewReportContent` and
  `parseReportVerdictBlock` on four variants of the Round 2 report
  (`R3-COR-01`); a throwaway repository showed the `ls-tree` quoting
  (`R3-COR-02`).
- **Orchestrator spot-checks on disk:** `pr-review-check.ts:385-407`
  (bounded Git read), :474-521 (binding); `review-schema.ts:396-412,
  433-448`; `.github/workflows/ci.yml:94` and `pr.yml:190`;
  `tools/governance/src/rfcs.ts:366-379` (duplicate-number diagnostic);
  `context-profiles.md:11`; the `D2f16-017` row; `REF-0000-01` in full;
  TP rows N8, N9 and N41 to N50, P11 and P12; `gh pr list` for the branch
  (empty).
- **Clean spot-checks:** three inline `Versions:` entries with `v1.7`
  archived verbatim; `REF-0000-02` text-identical to the three `origin/main`
  sections apart from link targets; the one-block check precedes every
  template and report read; the governing template comes from the merge
  base; new diagnostics cite entry indexes and RFC numbers and echo no slug
  or pull request text; the files changed since Round 2 hold no home path,
  email address or session shorthand added by this change.
- **Not verified:** the pre-implementation review verdict and the full
  `npm run check` run, both reported by the author; rendering of the hidden
  block in a browser (reasoned from CommonMark); the Windows skip path
  (read, not run); whether the governance job is a required check;
  post-merge macOS and Windows runs.
- **Report validation:** `npm run check:review` on this file after writing;
  the calling session owns `git add`, `git commit` and `git push`
  (`D8efc-002`).
