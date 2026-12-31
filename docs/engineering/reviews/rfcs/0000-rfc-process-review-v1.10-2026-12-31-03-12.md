# RFC-0000 Review: RFC-lite process (v1.10)

- Review of: [RFC-0000](../../../../rfcs/0000-rfc-process.md)
- Normative status: Non-normative review record (requirements live exclusively
  in RFC-0000)

## REV-0000-01: Round summary and verdict

```text
VERDICT: fail
TARGET: rfcs/0000-rfc-process.md (v1.10, c5e9107b...fe87965b, #426)
ROUND: 2
PASSES: 0, 1, 2, 3, 4
SUBAGENTS: 5 dispatched, 5 completed
OBJECTIONS: 2
CORRECTIONS: 9
RISKS: 12 (4 resolved, 8 unresolved)
RECOMMENDATIONS: 10 (2 resolved, 8 unresolved)
UNRESOLVED-FEEDBACK: 16
DISPOSITION-LEDGER: complete
BLOCKING: R2-OBJ-01 (moved or duplicate-number RFC leaves the head file bound to no report), R2-OBJ-02 (path reassignment and abandoned files in a multi-report round have no defined recovery); R2-COR-01 (placeholder token set dropped from the canonical grammar), R2-COR-02 (version-binding exceptions unstated), R2-COR-03 (TC-0000-02 test-file list and coverage rows incomplete), R2-COR-04 (rfc-reviewer prompt, skill and PR template contradict caller-assigned paths and the combined block), R2-COR-05 (test restates the required section list), R2-COR-06 (one-block rule unenforced and Git reads unbounded per pull request), R2-COR-07 (exactly-one verdict block and comment or setext parity unspecified), R2-COR-08 (hostile-input bounds claimed for blob reads that skip them), R2-COR-09 (rollback retests unreachable after the rollback)
EVIDENCE: pinned fe87965b50ec2a72a646b47b48372d0fb9ae6f8f543f40b6c111b9ec1f74dc30 against base origin/main c5e9107b; branch rewritten after Round 1 (Round 1 pinned 7b70e668, now unreachable), so the full diff c5e9107b...fe87965b was re-verified on disk (REQ-GOV-024); delta commits 65460aa1, c6a66e55, fe87965b; reviewer prompt, skill and profile read from origin/main (REQ-HRN-181) with docs/engineering/reviews/RRR-TEMPLATE.md taken from the pinned commit because it is absent at origin/main (partial bootstrap); rfcs/0000-rfc-process.md, docs/engineering/rfcs/0000-rfc-process-{test-plan,history}.md, docs/engineering/reviews/{RRR-TEMPLATE,README}.md, docs/decisions.md (D7141-041, D8efc-002, D2ffd-003, D1062-001, D1062-006, D40ff-008, D2432-008), agents/prompts/{rfc-reviewer,code-reviewer,compliance-verifier,doc-reviewer}.md, agents/skills/rfc-reviewer/SKILL.md, .github/PULL_REQUEST_TEMPLATE.md, .github/workflows/{ci,pr}.yml, docs/features.json (F-GOV-002), tools/governance/src/review-schema.ts, tools/repo-check/src/review-reports.ts, tools/md-lint/src/{pr-review-check,generated}.ts, tools/ci/src/pr-body.ts and their tests; sibling RFC-0004 (T14), RFC-0005 (REQ-HRN-071, 183, 185), RFC-0008 (REQ-BLD-003, 045, 080, 110), RFC-0015 (REQ-PRC-026), RFC-0016 (REQ-DLV-061, 064), RFC-0040 (REQ-GOV-060, 063, 092); issues #244 and #476; audit:reviews, check:review, check:refs and trace --check exit 0; 86 of 86 tests pass in the seven review test files
REPORT: docs/engineering/reviews/rfcs/0000-rfc-process-review-v1.10-2026-12-31-03-12.md, docs/engineering/reviews/rfcs/0005-agent-harness-review-v1.35-2026-12-31-03-12.md
```

## REV-0000-02: Subagent dispatch and consolidation

- **Pinned revision:**
  `fe87965b50ec2a72a646b47b48372d0fb9ae6f8f543f40b6c111b9ec1f74dc30`, the
  branch head, against base `origin/main` `c5e9107b`.
- **Rewrite flagged (`REQ-GOV-024`):** The branch was rebased after Round 1.
  Round 1 pinned `7b70e668`, which no branch contains any more. This round
  therefore judged the full diff `c5e9107b...fe87965b` on disk, and each
  `Fixed` claim was opened at the pinned commit, not inferred from the delta
  commits `65460aa1` (specification), `c6a66e55` (failing tests) and
  `fe87965b` (implementation).
- **Base-commit reviewer sources (`REQ-HRN-181`):** The orchestrator ran with
  the `origin/main` role prompt and read the `origin/main` copies of
  `agents/skills/rfc-reviewer/SKILL.md` and `agents/profiles/rfc-reviewer.md`
  through `git show`. `docs/engineering/reviews/RRR-TEMPLATE.md` does not
  exist at `origin/main` (`git ls-tree origin/main docs/engineering/reviews/`
  is empty), so the pinned copy governed this report (partial bootstrap).
- **Dispatch:** `5 dispatched, 5 completed`, zero retries. Pass 0 ran alone
  and returned `PROCEED`; Passes 1 to 4 then ran concurrently, each given only
  its rubric, its narrow authorities, the Round 1 findings of its pass and
  the ledger, and none of another pass's output. The harness offers no
  `research` agent type, so each pass worker ran as a general-purpose agent
  under written read-only limits; a scan of the five worker transcripts found
  zero file-writing tool calls and zero mutating Git commands, and
  `git status --short` showed only this round's two report files afterwards.
  Only the Pass 4 worker ran checks and tests.
- **Duplicates merged (37 raw findings to 27 consolidated):**
  - Pass 3 and Pass 2 each reported the moved-RFC binding bypass:
    `R2-OBJ-01`.
  - Pass 2 (as `OBJ`) and Pass 1 (as `RISK`) reported the multi-report round
    recovery gap: `R2-OBJ-02`.
  - Pass 0 and Pass 1 each reported the dropped placeholder token set:
    `R2-COR-01`.
  - Pass 0, Pass 2 and Pass 3 (as `REC`) reported the unstated version-binding
    exceptions: `R2-COR-02`.
  - Pass 0's test-file list finding and its partial-coverage `REC` share the
    `TC-0000-02` catalog: `R2-COR-03`.
  - Pass 1's prompt and skill finding and its pull request template `REC`
    share one cause, agent-facing text not updated for synchronized rounds:
    `R2-COR-04`.
  - Pass 4's rollback finding and its advisory-mode `REC` share the two
    rollback bullets: `R2-COR-09`.
  - Pass 4 (as `OBJ`) and Pass 3 (as `RISK`) reported the doc-review
    exemption gap: `R2-RISK-01`.
  - Pass 0's proof-vehicle `RISK` and its proof-tag premise `REC` share the
    `Proof tags` paragraph: `R2-RISK-02`.
  - Pass 1 and Pass 4 each reported the unnamed repair actor: `R2-REC-04`.
  - Pass 2's two `REC` items on the import oracle and `<mergeBase>`:
    `R2-REC-05`.
- **Cross-pass conflicts resolved:**
  - Multi-report round recovery stays `OBJ`: following the recovery action
    that `REQ-GOV-030` itself prescribes yields a round the gate of
    `REQ-GOV-033` rejects, and no rule authorizes the repair.
  - The doc-review exemption gap is `RISK`, not `OBJ`: both passes accept a
    recorded residual risk with owner and trigger as a resolution, which is a
    `RISK` disposition, and the requirement row belongs to `RFC-0005`.
- **Anti-bikeshed filtering (`REQ-GOV-022`):** Dropped as out of scope or
  below the bar: a newline-in-filename diagnostic note on code that predates
  `#426`; the `check:refs` warning on legacy `## Unresolved questions` text;
  the missing "a count" in one prompt's list of permitted references; the
  unbounded pull request body, which GitHub bounds; and mission names in
  `authors:` and `Versions:`, which follow earlier versions. Zero prose nits
  needed routing to `doc-reviewer`. Findings on unchanged text carry
  `[late-catch]`.
- **Disclosures judged:**
  - The 64-path bound is accepted: 42 RFCs are registered at the pinned
    commit, the count check runs before any Git read, and the worst case is
    about 260 Git calls per block. Its per-pull-request scope is
    `R2-COR-06`.
  - `REPORT:` set equality, summed counts and repeated-path defects are
    implemented as the RFC states them.
  - The `## Compliance review` requirement on template changes is specified,
    enforced and tested; its attribution is `R2-REC-02`.
  - Slug-only binding is `R2-COR-02`.
  - The two aligned test fixtures change inputs only, with assertions
    unchanged; because both files changed after passing, the pull request
    body lists them under `## Test changes` (`RFC-0008` `REQ-BLD-045`). That
    is a pull request obligation, not an RFC finding.
  - Issue `#476` exists, is open and owns the scope the RFC gives it.
- **In-place edit ruling:** Agreed. `git diff c5e9107b...fe87965b` removes no
  requirement row, so the 29 rows on `origin/main` are byte-identical, and
  the five new rows are absent from `origin/main`. Adoption of rows added to
  an Accepted RFC happens at squash-merge (`REQ-GOV-027`), so the frozen-ID
  rule (`D7141-041`, `REQ-GOV-026`) does not yet bind rows that exist only on
  the unmerged branch. One side effect is `R2-COR-01`.
- **Convergence (`REQ-GOV-023`):** Round 1 closed with an open total of 23
  (8 + 9 + 6). This round closes with 27 (2 + 9 + 16): every Round 1 ID is
  closed, and the 27 are new findings on the delta. That is one
  non-decreasing transition; a second one, a Round 1 ID reopening, or Round 5
  would halt the review with `needs-author`. No halt condition holds now.

## REV-0000-03: Consolidated findings

Line numbers refer to the pinned commit.

### Pass 0: Specification precision, evidence and EARS verifiability

```text
[R2-COR-01] Pass 0 | docs/engineering/reviews/RRR-TEMPLATE.md:119-121; rfcs/0000-rfc-process.md:427-435 | Authority: RFC-0000 REQ-GOV-025 (frozen), REQ-GOV-031, D7141-041, P17
Finding: [late-catch] [ears] Moving the verdict grammar into the single-source template dropped the placeholder tokens that the contract cited by frozen REQ-GOV-025 named and that the code still rejects, so a test written from the canonical source diverges from the gate.
Evidence: origin/main rfcs/0000-rfc-process.md:403-404 reads "zero placeholders (`TBD`, `TODO`, `N/A`, `<...>`, `...`)". The branch removes that sentence; RRR-TEMPLATE.md:119-121 says "angle-bracket templates, ellipses or unfinished markers", and `N/A` is not an unfinished marker. tools/ci/src/pr-body.ts:119 still rejects `tbd|todo|n/a|na|\.{3,}|-+`. The template wording is unchanged since Round 1.
Resolution condition: RRR-TEMPLATE.md:119-121 lists the rejected placeholder tokens as pr-body.ts:119 enforces them (at least `TBD`, `TODO`, `N/A`, angle-bracket templates and ellipses, plus dash-only values if kept), and TC-0000-01 or TC-0000-02 holds a control for one bare token.
```

```text
[R2-COR-02] Pass 0 | rfcs/0000-rfc-process.md:175,608-611; docs/engineering/reviews/RRR-TEMPLATE.md:158 | Authority: RFC-0000 REQ-GOV-020, REQ-GOV-029, RFC-0040 REQ-GOV-060, RFC-0005 REQ-HRN-071, D40ff-008
Finding: [ambiguity] The RFC states version binding without exception ("differs from the triggered RFC in slug or version" exits non-zero). The implementation skips it in two cases and binds by slug alone, reporting nothing: an RFC file that opens without YAML frontmatter (both modes), and under `--files` an RFC absent from the workspace root. A test author working from the RFC and the code disagree, and no TC-0000-02 row covers either case.
Evidence: tools/md-lint/src/pr-review-check.ts:476-477 (comment disclosing it), :491 (`if (read.absent && src.headSha === undefined) return [];`), :495 (`if (fm.kind === 'none') return [];`). All 42 rfcs/NNNN-*.md files carry frontmatter and REQ-GOV-060 makes it mandatory, so the first case is an invalid state passed silently; today a separate CI job (`governance:sync -- --check`) is the only guard.
Resolution condition: "Binding to the RFC" and REQ-GOV-033 state the rule for both cases (fail closed under `--range` when frontmatter is absent; fail closed or an explicit, reasoned exception under `--files`), and TC-0000-02 pairs each case with an input and expected exit.
```

```text
[R2-COR-03] Pass 0 | docs/engineering/rfcs/0000-rfc-process-test-plan.md:33-36,54,61 | Authority: RFC-0000 REQ-GOV-029, D8326-010, P8
Finding: TC-0000-02 says its unit tests live in three files, while its cases are proved in seven, and three failure branches lack their own rows: (a) N8 exercises a modified committed report and not a deleted one, though REQ-GOV-030 names both; (b) the `--files` bounds and the deleted-RFC `<mergeBase>` binding have tests and no row; (c) the hard-coded-section-list clause of REQ-GOV-031 is controlled only by P2, which is labeled a positive case.
Evidence: test-plan:33-36 lists review-reports.test.ts, pr-review-report.test.ts and pr-body.test.ts. docs/features.json F-GOV-002 `tests` adds tools/governance/test/review-schema.test.ts, tools/md-lint/test/pr-review-check.test.ts, tools/md-lint/test/pr-review-gate.test.ts and tools/repo-check/test/review-reports-bounds.test.ts; pr-review-gate.test.ts alone holds N23 to N38.
Resolution condition: test-plan:33-36 names every file holding a REQ-GOV-030 to 034 test, matching F-GOV-002 `tests`, and rows exist or are relabeled for (a), (b) and (c).
```

```text
[R2-RISK-02] Pass 0 | docs/engineering/rfcs/0000-rfc-process-test-plan.md:54-55,62,106,114,117-125 | Authority: RFC-0000 REQ-GOV-029, ## Proof tags, P8, D65ce-039
Finding: Cases N8, N9, N10, N39 and P8 name no vehicle a requirement-named test can run, yet the Proof tags paragraph calls REQ-GOV-030, 031 and 034 "proved by the examples above". The same paragraph justifies `[example]` for REQ-GOV-032 with an inaccurate premise: the linter does not run "inside the test process"; the tests spawn its command-line entry as a child process.
Evidence: No test name starts with REQ-GOV-034 and none matches `REQ-GOV-03[0-4] environment:`; `npm run trace -- --check` lists REQ-GOV-034 as untested. tools/repo-check/test/review-reports.test.ts:39 uses `spawnSync(process.execPath, ...)`. docs/features.json keeps F-GOV-002 `failing` pending the environment proof and REQ-GOV-034 proof, which is honest; the test-plan wording overstates.
Resolution condition: TC-0000-02 names the vehicle for each of the five cases (for example an RFC-0014 evaluation case or a temporary-repository command-line test), or the Proof tags paragraph records the gap as a residual risk with owner and revisit trigger; the REQ-GOV-032 premise is restated (the subject is a command-line tool the test controls, and the row claims no CI wiring).
```

```text
[R2-RISK-03] Pass 0 | rfcs/0000-rfc-process.md:519-537,654-681 | Authority: P7, P8, RFC-0000 REQ-GOV-024, REQ-GOV-030
Finding: Persisted reports are immutable audit records, but the commit they pin becomes unreachable once the branch is rebased between rounds or squash-merged and deleted, so a later reader cannot re-verify a report against the text it reviewed.
Evidence: docs/engineering/reviews/rfcs/0000-rfc-process-review-v1.10-2026-12-30-16-50.md pins 7b70e668; `git branch -a --contains 7b70e668` returns nothing after the rebase.
Resolution condition: The RFC states how a report's reviewed revision stays resolvable (for example the pull request number with its head ref, or no history rewrite between rounds), or records a residual risk with owner and revisit trigger under Thresholds and residual risks.
```

```text
[R2-REC-01] Pass 0 | rfcs/0000-rfc-process.md:580-582,661-664,718-725,731-738 | Authority: Pass 0 rubric (measurement boundaries), D40ff-008
Finding: Five thresholds lack measurement boundaries: "more than 20% of valid RFC pull requests" and "more than one in five RFC pull requests" name no window, sample or counter; "more than 2 s on the commander's Mac" names no measurement method; the 500-report figure has no derivation; and the 64-path bound has no trigger as the register grows past 42.
Evidence: Text at the cited lines.
Resolution condition: Each trigger names its window or sample, data source and measurement, or the author answers why it is a judgment trigger.
```

```text
[R2-REC-02] Pass 0 | rfcs/0000-rfc-process.md:175,599-601 | Authority: P19, RFC-0015 REQ-PRC-026
Finding: The RFC attributes the `## Compliance review` duty for RRR-TEMPLATE.md to REQ-PRC-026 ("as `RFC-0015` `REQ-PRC-026` requires for governed paths"), whose path list does not include `docs/engineering/reviews/`. The duty is new in REQ-GOV-033.
Evidence: `npm run --silent rfc -- 15 --req REQ-PRC-026`; tools/md-lint/src/pr-review-check.ts:53-55 adds the template as an exact trigger.
Resolution condition: Word it as REQ-GOV-033 extending the REQ-PRC-026 path list under P19, or answer.
```

### Pass 1: Problem framing, scope, UX and alternatives

```text
[R2-COR-04] Pass 1 | agents/prompts/rfc-reviewer.md:63-70,145-156; agents/skills/rfc-reviewer/SKILL.md:113-116,278-291; .github/PULL_REQUEST_TEMPLATE.md:66-77 | Authority: P17, RFC-0000 REQ-GOV-030, REQ-GOV-033, Report immutability, Synchronized rounds
Finding: [ambiguity] The agent-facing instructions contradict the RFC they implement. The role prompt and skill have the reviewer choose its own filename at the current UTC minute and, on collision, "wait for the next UTC minute" and write; the prompt's `## Input` takes no assigned path and no list of the round's paths. The RFC, the template and test-plan N9 say the caller assigns every path before dispatch and a reviewer that finds its path occupied returns without writing. A reviewer following its prompt cannot name sibling reports in `REPORT:`, and a self-chosen path breaks the set equality the gate checks. The pull request template comment likewise describes one run and one path, which a multi-RFC pull request cannot satisfy.
Evidence: agents/prompts/rfc-reviewer.md:156 and agents/skills/rfc-reviewer/SKILL.md:290 ("wait for the next UTC minute"); prompt:65 (inputs: target, round, ledger); SKILL.md:115 ("the assigned report") against :289-291. Against rfcs/0000-rfc-process.md:523-526, RRR-TEMPLATE.md:29-32 and :203-205, test-plan:55.
Resolution condition: The prompt's `## Input` takes the caller-assigned report path and every path of the round; the prompt and skill write only to the assigned path and return without writing when it is occupied; the pull request template comment points to the pull request block of RRR-TEMPLATE.md without restating it; generated copies are regenerated.
```

```text
[R2-COR-05] Pass 1 | tools/governance/test/review-schema.test.ts:53-59,189-192; rfcs/0000-rfc-process.md:173,665-671 | Authority: P17, RFC-0000 REQ-GOV-031, D8efc-002
Finding: A tracked file other than RRR-TEMPLATE.md restates the required section list, which REQ-GOV-031 names as a blocking `COR`: `SKELETON_TITLES` hard-codes the five skeleton titles and a test asserts the titles parsed from the real template equal that array. None of the row's permitted cases fits. The practical effect is a second edit site: the template-evolution migration at RFC:665-671 would also turn `npm run check` red at this test and at tools/md-lint/test/pr-review-gate.test.ts:483-484.
Evidence: review-schema.test.ts:53 (`const SKELETON_TITLES = [`), :191 (deep-equal against the real template). The file is new since Round 1.
Resolution condition: Either the real-template assertions check structure only (parses, contiguous numbering, unique non-empty titles) and fixtures derive titles from the template, or REQ-GOV-031 (a branch-only row) names test oracles as a permitted case and RFC:665-671 lists the test update in the migration step.
```

```text
[R2-RISK-04] Pass 1 | rfcs/0000-rfc-process.md:165,619-636,726-730 | Authority: RFC-0000 REQ-GOV-023 (frozen), REQ-GOV-033, P19
Finding: [ambiguity] Synchronized rounds re-review an RFC that already converged while a sibling stays open, and the RFC does not say how the frozen deadlock breaker applies. Read literally, a converged RFC's open total of 0 over two transitions satisfies `openTotal(r) >= openTotal(r-1)` and halts it; the Round 5 ceiling counts the pull request's shared round number; and an RFC that joins at round N must claim `DISPOSITION-LEDGER: complete` with no prior ledger because tools/ci/src/pr-body.ts:826 rejects `none` at round 2 or later.
Evidence: REQ-GOV-023 at RFC:165; RFC:632-633 ("the next round reviews every RFC of the pull request again").
Resolution condition: Synchronized rounds states whether the breaker and ceiling apply per RFC or on the combined total, that an open total already at 0 does not trip the non-decrease rule, and how a late-joining RFC sets `ROUND:` and `DISPOSITION-LEDGER:`; or a residual risk is recorded with owner and trigger.
```

```text
[R2-REC-03] Pass 1 | rfcs/0000-rfc-process.md:708-713,722-730 | Authority: rfcs/TEMPLATE.md ## Alternatives, D8efc-002
Finding: `## Alternatives` does not cover every design the delta chose. Merge-base template authority has no entry (template at `<head>`, or a template version pinned per report); synchronized rounds has a drawback and no owner-bound reversal trigger; the trigger at RFC:712-713 names no owner; and the 500-report trigger leads to two different actions at RFC:661-664 and RFC:722-725.
Evidence: As cited.
Resolution condition: Add or extend the bullets with owner-bound triggers and make the 500-report action one action, or answer.
```

```text
[R2-REC-04] Pass 1 | rfcs/0000-rfc-process.md:172,496-497,527-529; docs/engineering/reviews/RRR-TEMPLATE.md:208-210 | Authority: P18, D8efc-002, D2882-013
Finding: The texts disagree on who may edit an independent review record. RFC:496-497 justifies the doc-review exemption "so an independent record stays as its reviewer wrote it", while template step 3 and the failure clause of REQ-GOV-030 have "the author or calling session" repair the uncommitted report, with no limit to the defects `check:review` names and no record of the edit.
Evidence: As cited.
Resolution condition: Name the repair actor (rerun the reviewer, or limit calling-session edits to the defects `check:review` named and log each in the report's verification evidence section), or answer with rationale.
```

### Pass 2: Architecture, data model, interfaces and bounded paths

```text
[R2-OBJ-02] Pass 2 | rfcs/0000-rfc-process.md:172,523-534,619-636; docs/engineering/reviews/RRR-TEMPLATE.md:29-35,203-212 | Authority: P6, P8, RFC-0000 REQ-GOV-030, REQ-GOV-033, D40ff-008
Finding: The collision, tamper and partial-write rules are deterministic for one report and undefined for a synchronized round with several. (a) After either recovery that REQ-GOV-030 prescribes (a later-minute path), every sibling report already written names the old path in its `REPORT:`; in-place repair is allowed only "after `npm run check:review` names a defect", and `check:review` never reads the verdict block, so no rule authorizes fixing the siblings and the gate's set-equality check then rejects the round. (b) A file left by a crashed or abandoned run is "occupied by a file from an earlier run", so the rerun moves on while no rule names who deletes the orphan; a schema-valid truncated orphan passes `audit:reviews` and can be committed. Nothing states what happens to a tainted run's own report.
Evidence: RFC:523-529; RFC:624-625 and RRR-TEMPLATE.md:125-126 (each report names every report of the round); tools/governance/src/review-schema.ts:292-405 (content validation excludes the verdict block); tools/md-lint/src/pr-review-check.ts:573 (set equality checked only at the gate, after commit).
Resolution condition: Report immutability or Synchronized rounds, and RRR-TEMPLATE.md, state (1) that reassigning any path of a round either restarts the round with a fresh path set or lets the calling session rewrite `REPORT:` in that round's uncommitted sibling reports, and (2) that the calling session removes uncommitted files of abandoned or tainted runs before commit; TC-0000-02 adds a paired negative control (two-RFC round, one path reassigned, sibling not updated).
```

```text
[R2-COR-06] Pass 2 | rfcs/0000-rfc-process.md:175,430-433,580-582 | Authority: RFC-0000 REQ-GOV-033, P10, P23
Finding: REQ-GOV-033 and RFC:430-433 require one block, but the gate checks every complete passing block independently: duplicate or extra passing blocks are accepted, and each block repeats the template and report reads, so the stated 64-path bound caps one block, not one pull request. No bound on Git calls per pull request is stated.
Evidence: tools/md-lint/src/pr-review-check.ts:657 (`verdicts.flatMap((v) => reportGateDefects(...))`); :529 (template loaded per call).
Resolution condition: Either the gate rejects more than one passing `## RFC review` block, with a TC-0000-02 control (two identical passing blocks exit non-zero), or RFC:580-582 states the per-pull-request bound and the template loads once per run.
```

```text
[R2-RISK-05] Pass 2 | rfcs/0000-rfc-process.md:552-553,564-587,661-664 | Authority: P10, P23, RFC-0008 REQ-BLD-110
Finding: `audit:reviews` enumerates `docs/engineering/reviews/` with no count bound, recurses into an unlisted directory without a depth or count limit and prints one diagnostic per file. The stated bounds cover only file size and `REPORT:` count.
Evidence: tools/repo-check/src/review-reports.ts:102-122 (unbounded listing and recursive visit).
Resolution condition: The RFC states a cap (stop after N entries or diagnostics with a summary and exit `1`) or records a residual risk with owner and revisit trigger.
```

```text
[R2-REC-05] Pass 2 | rfcs/0000-rfc-process.md:174,501-510,594-598 | Authority: RFC-0008 REQ-BLD-003, RFC-0040 REQ-GOV-063, P17
Finding: "import that leaf one way (`RFC-0008` `REQ-BLD-003`)" names an oracle that cannot see these edges: that check reads package manifests, and the review edges are relative imports guarded by tools/governance/test/review-schema.test.ts:133-167. Tool boundaries also omits that pr-review-check.ts takes the bounded reader from review-reports.ts. Separately, Pull request gate uses `<mergeBase>` without defining it for the two range forms.
Evidence: tools/md-lint/src/pr-review-check.ts:47 and :781-797.
Resolution condition: RFC:501-510 names the test as the one-way oracle and the bounded-reader edge, and RFC:594-598 defines `<mergeBase>` as `git merge-base <base> <head>` for either range form; or answer.
```

### Pass 3: Security, hostile input, privacy and forensic integrity

```text
[R2-OBJ-01] Pass 3 | rfcs/0000-rfc-process.md:175,608-614 | Authority: RFC-0040 REQ-GOV-092, RFC-0004 T14, P7, P8, RFC-0000 REQ-GOV-033
Finding: Coverage in the pull request gate is keyed on RFC number and a deleted path binds at `<mergeBase>`, so a pull request that moves an RFC (the diff runs without rename detection, giving a deleted old path and an added new path under one number), or adds a second file with a reviewed number, passes while the file at `<head>` is bound to no report. A committed passing report for the old slug and pre-change version satisfies every check although nothing reviewed the text at `<head>`.
Evidence: tools/md-lint/src/pr-review-check.ts:511-515 (triggered paths grouped by number), :480 (a report matches any path of the number by slug), :483-489 (a matched deleted path is read at `<mergeBase>`), :518-526 (coverage satisfied per number), :1009 (`--no-renames`). RFC:610-611 allows `<mergeBase>` binding for "an RFC the pull request deletes" without requiring that the number has no file at `<head>`. TC-0000-02 N31 covers neither case.
Resolution condition: REQ-GOV-033 and "Binding to the RFC" bind every triggered RFC file that exists at `<head>` to a cited report, allowing `<mergeBase>` binding only when the number has no file at `<head>`; TC-0000-02 adds a negative control (move `rfcs/0001-a.md` to `rfcs/0001-b.md` with a version change and cite a passing report on the old slug: non-zero exit naming entry index and RFC number).
```

```text
[R2-COR-07] Pass 3 | rfcs/0000-rfc-process.md:549-551,602-607; docs/engineering/reviews/RRR-TEMPLATE.md:119-126 | Authority: RFC-0004 T7, P7, P10, RFC-0000 REQ-GOV-029
Finding: [ambiguity] The gate requires the first report section to "hold a verdict block" without saying exactly one, outside HTML comments and outside other fences. The parser takes the first line starting `VERDICT:` regardless of fences or comments, so what a reader sees rendered and what the gate reads can differ: a passing block inside an HTML comment or an example fence ahead of a visible failing block passes. "Every other H2 outside a code fence is a defect" is likewise enforced for ATX headings only.
Evidence: tools/governance/src/review-schema.ts:414-416 (`body.findIndex((l) => l.startsWith('VERDICT:'))` on raw trimmed lines, ignoring fence state); the pull request body parser takes the opposite rule, where a second verdict cannot cancel a failure (tools/ci/src/pr-body.ts:632-633).
Resolution condition: "Each cited report" and the template's verdict grammar state that the section holds exactly one fourteen-field block and no other `VERDICT:` line, and state the parity rule for HTML comments, HTML blocks and setext H2s; TC-0000-02 adds controls for a commented passing block before a failing block and for two blocks.
```

```text
[R2-COR-08] Pass 3 | rfcs/0000-rfc-process.md:566-568,574-577 | Authority: P10, RFC-0004 T5 and T14, RFC-0000 REQ-GOV-020
Finding: Hostile-input bounds says `review-reports.ts` and `pr-review-check.ts` apply the bounds to Git blobs, "read only when its tree entry has mode `100644` or `100755`" and size-checked before reading. Two blob reads in `pr-review-check.ts` apply neither: the bot-author list read and the read of changed RFC files at `<mergeBase>` and `<head>` for the mechanical-exemption check.
Evidence: tools/md-lint/src/pr-review-check.ts:799-806 (`readBotAuthorsFromRef`) and :808-812 (`gitShowFile`): no mode check, no size check before the read, only the process output limit. Refs are resolved commit IDs, so option injection is not reachable; the claim, not the exposure, is the defect.
Resolution condition: Either the bounds sentence is scoped to the reads REQ-GOV-032 and 033 add (cited reports, the template, the version-binding read), or both reads go through the bounded reader with a TC-0000-02 control.
```

```text
[R2-REC-06] Pass 3 | rfcs/0000-rfc-process.md:672-675 | Authority: P7, P8, RFC-0000 REQ-GOV-024
Finding: The same-version residual risk names as owner the party it benefits and as trigger an event only that party sees. Mechanical controls exist: require each cited report to be added within `<mergeBase>..<head>`, which also closes replay of an earlier pull request's report, or require the last commit changing the RFC to be an ancestor of the commit adding its report.
Evidence: tools/md-lint/src/pr-review-check.ts reads cited reports at `<head>` and accepts any committed report.
Resolution condition: Adopt a control with negative controls, or answer in `## Alternatives` and keep the residual risk with an observable trigger.
```

```text
[R2-REC-07] Pass 3 | rfcs/0000-rfc-process.md:676-681,755 | Authority: RFC-0004 T14, D7141-016
Finding: The control "the template comes from `<mergeBase>`" covers the template only. The gate's own code runs from the pull request checkout, so a pull request that edits `pr-review-check.ts`, `review-schema.ts` or the workflow weakens the gate, and `tools/` is not a compliance trigger.
Evidence: .github/workflows/pr.yml:190 runs `npm run ci:doc-review` on the pull request checkout.
Resolution condition: Record the gate-code path under Thresholds and residual risks (owner, trigger, compensating review), or answer.
```

### Pass 4: Operability, rollout, migration and verification

```text
[R2-COR-09] Pass 4 | rfcs/0000-rfc-process.md:643-652 | Authority: D40ff-008, RFC-0000 REQ-GOV-020, RFC-0016 REQ-DLV-061 and REQ-DLV-064, RFC-0008 REQ-BLD-045
Finding: [ears] Neither rollback can reach its stated retest, and the advisory branch has no exit. Removing `audit:reviews` from `npm run check` turns the named retest red, because that test asserts the wiring and that `audit:reviews` passes on the real repository. Switching the `REPORT:` gate to advisory turns the named retest red and never names the file holding most REQ-GOV-033 controls. Neither bullet names the test edits the rollback forces or when enforcement returns.
Evidence: tools/repo-check/test/review-reports.test.ts:361 (`pkg.scripts?.check?.includes('npm run audit:reviews')`); tools/md-lint/test/pr-review-report.test.ts:298 (exit `1` for a schema-invalid cited report); tools/md-lint/test/pr-review-gate.test.ts holds the ten gate tests and is unnamed.
Resolution condition: Each rollback bullet names every test file covering the rolled-back behavior, states that the fix pull request amends those assertions under `## Test changes` (or limits the action to a fix that keeps them green), and names the trigger and owner for restoring enforcement.
```

```text
[R2-RISK-01] Pass 4 | rfcs/0000-rfc-process.md:495-500,656-660 | Authority: D2432-008, P24, RFC-0005 REQ-HRN-016 and REQ-HRN-185, RFC-0000 REQ-GOV-030
Finding: The doc-review exemption is keyed on path prefix, not record validity, and the replacement the RFC names ("every record still passes `npm run lint:md` and `npm run check:review`") runs in Linux pull request CI only for reports a `REPORT:` cites. Any Markdown file added under the four directories and cited nowhere, including files REQ-GOV-030 forbids, now passes pull request CI; before this change it needed a `## Doc review` verdict. The local pre-push check is the only guard.
Evidence: tools/md-lint/src/generated.ts:75-84 (`startsWith(prefix)`); tools/md-lint/src/pr-review-check.ts:319; .github/workflows hold `ci:doc-review` and neither `audit:reviews` nor `lint:md`. RFC:656-660 records the `audit:reviews` gap in general terms, not this effect of the exemption.
Resolution condition: Either `ci:doc-review` exempts only paths that pass the layout and filename rules of REQ-GOV-030 and checks changed paths under `docs/engineering/reviews/`, with a TC-0000-02 control, or RFC:656-660 records this specific gap as a residual risk with owner and trigger.
```

```text
[R2-RISK-06] Pass 4 | rfcs/0000-rfc-process.md:491-494; docs/engineering/reviews/RRR-TEMPLATE.md:206-207 | Authority: P24, P16, RFC-0005 REQ-HRN-183
Finding: The workflow assumes the reviewer writes its report to disk "across supported harnesses", while REQ-HRN-183 grants write access on four harnesses, with OpenCode following in `#431` and Codex live qualification pending. No fallback is defined where the reviewer cannot write.
Evidence: `npm run --silent rfc -- 5 --req REQ-HRN-183`; docs/features.json F-HRN-179 note.
Resolution condition: The workflow defines the fallback (the reviewer returns the full report text, the caller writes it unmodified at the assigned path and records that in the report), naming the owning issues and their landing as the revisit trigger.
```

```text
[R2-RISK-07] Pass 4 | rfcs/0000-rfc-process.md:656-660; docs/engineering/reviews/RRR-TEMPLATE.md:219-222; docs/engineering/reviews/README.md:49-50 | Authority: P8, RFC-0008 REQ-BLD-030, D40ff-008
Finding: The owner recorded for the Linux pull request CI gap, issue `#244`, does not commit to running `audit:reviews` and can close with the gap open.
Evidence: Issue `#244` is titled for running the leak check in a CI job; its detail offers wrapping `npm test` with leak checks or landing the `check` job, and only the second runs `audit:reviews`. Its body and comments do not mention `audit:reviews`.
Resolution condition: Issue `#244` names `npm run audit:reviews` in Linux pull request CI in its definition of done, or the RFC, template, README and the F-GOV-002 note cite an issue that does.
```

```text
[R2-RISK-08] Pass 4 | docs/engineering/rfcs/0000-rfc-process-test-plan.md:77-78,80,107 | Authority: RFC-0008 REQ-BLD-080, P4, P8
Finding: On Windows without the symbolic-link privilege the new symbolic-link controls (N19, N20 and the working-tree link case of REQ-GOV-033) log a diagnostic and return, so the test reports pass, not skipped, and the post-merge Windows runs behind P4 and P9 would count controls that never ran.
Evidence: tools/repo-check/test/review-reports-bounds.test.ts:65 and tools/md-lint/test/pr-review-gate.test.ts:71 (`t.diagnostic('symbolic link case skipped on win32 ...')` then `return false`); the repository pattern is a recorded skip naming REQ-BLD-080.
Resolution condition: The link cases run as subtests that record a skip with the platform and reason, or TC-0000-02 P4 and P9 record the link controls as unverified on Windows without the privilege.
```

```text
[R2-REC-08] Pass 4 | rfcs/0000-rfc-process.md:172,535-537,665-671 | Authority: RFC-0000 REQ-GOV-020, D2432-008
Finding: [ambiguity] The REQ-GOV-030 row says "leaving every committed report as committed", while the template-migration exception that the recorded residual risk depends on lives only in the linked design text. A compliance check reading the row alone could fail the migration pull request the mitigation requires.
Evidence: RFC:172 against RFC:535-537.
Resolution condition: The row names the heading-migration exception, or answer.
```

## REV-0000-04: Disposition Ledger

Audit of the author's ledger for the 23 Round 1 findings. Every row was
opened at the pinned commit; `RFC`, `TP`, `TPL` and `RDM` abbreviate
`rfcs/0000-rfc-process.md`, the test plan, `RRR-TEMPLATE.md` and the reviews
`README.md`. A Round 1 ID closes when its Round 1 resolution condition is met
on disk; defects found in the new text carry new `R2` IDs.

| ID | Code | Disposition | Evidence |
| --- | --- | --- | --- |
| `R1-OBJ-01` | `OBJ` | `Fixed` | Verified: `65460aa1`, RFC:714-738 (Do Nothing, drawbacks and owner-bound reversal triggers for `REQ-GOV-030` to `033` and for `REQ-GOV-034`). Closed. Remaining gaps on newly chosen designs: `R2-REC-03`. |
| `R1-OBJ-02` | `OBJ` | `Fixed` | Verified: `65460aa1`, RFC:175, 432-433, 612-614, 619-636; TPL:123-141, 158; TP:87, 89, 90, 96, 98; coverage, set equality, round equality and sums in `pr-review-check.ts:506-603`. Closed. The single-block rule is unenforced: `R2-COR-06`. |
| `R1-OBJ-03` | `OBJ` | `Fixed` | Verified: `65460aa1`, RFC:172, 519-537; TPL:29-35; RDM:41-43; TP:54-55. Closed for one report. Multi-report rounds: `R2-OBJ-02`. |
| `R1-OBJ-04` | `OBJ` | `Fixed` | Verified: `65460aa1`, RFC:175, 594-601, 676-681, 755; `pr-review-check.ts:424-449` (merge-base template, head only when absent, fail closed) and :53-55; TP:99-101, 104; tests pass. Closed. |
| `R1-OBJ-05` | `OBJ` | `Fixed` | Verified: `65460aa1`, RFC:174-175, 564-587, 752-754; each bound has code and a test (`review-reports.ts:40-92`, `pr-review-check.ts:377-422`, 765-775; `review-schema.ts:444-455`); TP:51, 77-79, 91, 102-103. Closed. Two older blob reads sit outside the claimed bounds: `R2-COR-08`. |
| `R1-OBJ-06` | `OBJ` | `Fixed` | Verified: `65460aa1`, RFC:175, 602-617, 672-675, 756; `pr-review-check.ts:557-600`; TP:95-97. Closed against its condition. New bypasses: `R2-OBJ-01`, `R2-COR-07`; residual-risk quality: `R2-REC-06`. |
| `R1-OBJ-07` | `OBJ` | `Fixed` | Verified: `65460aa1`, RFC:452-460, 638-652 (cutover rule; both rollbacks with owner, action and retest commands); TP:105; named test files exist. Closed. Retests unreachable after rollback: `R2-COR-09`. |
| `R1-OBJ-08` | `OBJ` | `Fixed` | Verified: `65460aa1`, RFC:495-500 citing `RFC-0005` `REQ-HRN-185`; TPL:213-215; RDM:51-53; `generated.ts:74-84` and `doc-review-exempt.test.ts` with lookalike-path controls, 3 of 3 passing. Closed. CI gap the exemption opens: `R2-RISK-01`. |
| `R1-COR-01` | `COR` | `Fixed` | Verified: `65460aa1`, RFC:33-34 and 827-828; lineage matches `docs/decisions.md` rows for `D8326-021`, `D2ffd-003` and `D1062-001`; the unused decision ID is gone; S10 pinned to `c5e9107b`, where all three rows exist. Closed. |
| `R1-COR-02` | `COR` | `Fixed` | Verified: `65460aa1`, RFC:172, 174, 480-489, 544-562; TPL:39-44, 62-66; TP:51-53, 70-76, 89, 101. Closed. |
| `R1-COR-03` | `COR` | `Fixed` | Verified: `65460aa1`, RFC:173 (four named definitions, permitted references, named oracles, "or lint checks" removed); `agents/prompts/compliance-verifier.md:210-215`; TP:61-63. Closed. A restatement in a test: `R2-COR-05`. |
| `R1-COR-04` | `COR` | `Fixed` | Verified: `65460aa1`, RFC:176 and 511-517 (disjoint oracles); TP:114-115. Closed. Proof vehicle: `R2-RISK-02`. |
| `R1-COR-05` | `COR` | `Fixed` | Verified: `65460aa1`, TP:80, 92, 106-107, 117-125; RFC:554-556, 580, 770-772; TPL:158; locale-dependent sorting is gone from the three source files. Closed. Premise wording: `R2-RISK-02`. |
| `R1-COR-06` | `COR` | `Fixed` | Verified: `65460aa1`, TPL:91, 119-141, 158; RFC:172, 598, 619-636. Closed. Agent-facing text still contradicts it: `R2-COR-04`. |
| `R1-COR-07` | `COR` | `Fixed` | Verified: `65460aa1` and `fe87965b`, RFC:174, 501-510; `tools/ci/src/pr-body.ts:13` imports the leaf; `review-schema.ts` imports only `./frontmatter.ts` and holds no I/O; `rfc-reader.ts` is unchanged against `origin/main`. Closed. Oracle naming: `R2-REC-05`. |
| `R1-COR-08` | `COR` | `Fixed` | Verified: `65460aa1`, RFC:583-587, 746-762; every exit path passes through redaction; `REPORT:` defects cite entry index and RFC number; TP:76, 93. Closed. |
| `R1-COR-09` | `COR` | `Fixed` | Verified: `65460aa1`, RFC:656-660; TPL:219-222; RDM:49-50; the `F-GOV-002` note holds the sentence. Closed under its second option. Owner adequacy: `R2-RISK-07`. |
| `R1-RISK-01` | `RISK` | `Fixed` | Verified: `65460aa1`, RFC:172, 483-489; RDM:16-31; the three reviewer prompts state the interim rule; TP:53; issue `#476` is open with matching scope. Resolved. |
| `R1-RISK-02` | `RISK` | `Fixed` | Verified: `65460aa1`, RFC:174, 549-551, 758; `review-schema.ts:181-235, 300-302`; TP:72, 75. Resolved. Further parser parity: `R2-COR-07`. |
| `R1-RISK-03` | `RISK` | `Residual risk recorded` | Verified: owner (the session commander who edits the skeleton), revisit trigger (first skeleton H2 change), mitigation and section at RFC:665-671, with RFC:535-537 and TPL:65-66. Resolved. Row wording: `R2-REC-08`. |
| `R1-RISK-04` | `RISK` | `Fixed` | Verified: `65460aa1`, RFC:661-664 (2 s or 500 reports, owner, action, retest against `RFC-0008` `REQ-BLD-110`). Resolved. Measurement method: `R2-REC-01`. |
| `R1-REC-01` | `REC` | `Answered` | Verified: the rationale engages directly. The three citations are untouched by the diff, two sit in frozen rows, and a status label is neither keep-ID exception of `REQ-GOV-026`, which strengthens the case for leaving them. Resolved. |
| `R1-REC-02` | `REC` | `Adopted` | Verified: RFC:241-245 and RFC:470; `npm run --silent rfc -- 0 --toc` lists the section at depth 3 with eight subsections. Resolved. |

Result: 23 of 23 answered within their allowed dispositions and verified on
disk; zero missing, evaded or contradicted entries; the ledger holds no home
path, email address or transcript text. `DISPOSITION-LEDGER: complete`.

## REV-0000-05: Verification evidence

- **Revision:** `git rev-parse HEAD` returned the pinned commit; `origin/main`
  is `c5e9107b`. `git diff --stat origin/main...fe87965b` lists 77 files.
- **Frozen rows:** `git diff origin/main...fe87965b -- rfcs/0000-rfc-process.md`
  removes zero requirement rows and adds five; the five are absent from
  `origin/main`.
- **Decision commitment (`REQ-GOV-034`):** All 37 distinct decision IDs cited
  by the RFC, its test plan, the template and the README have rows in
  `docs/decisions.md` at the pinned commit; the branch leaves that file
  unchanged against `origin/main`.
- **Checks run at the pinned commit (Pass 4):** `npm run audit:reviews` exit
  `0` (2 reports); `npm run check:review` on the Round 1 report exit `0`;
  `npm run check:refs` on the four specification files exit `0` (one warning
  on legacy text); `npm run trace -- --check` exit `0`, listing the
  decision-commitment row as untested.
- **Tests run at the pinned commit (Pass 4):** `review-reports.test.ts` 6 of
  6, `review-reports-bounds.test.ts` 4 of 4, `review-schema.test.ts` 7 of 7,
  `pr-review-gate.test.ts` 10 of 10, `pr-review-report.test.ts` 3 of 3,
  `doc-review-exempt.test.ts` 3 of 3, `pr-body.test.ts` 53 of 53.
- **Orchestrator spot-checks on disk:** `pr-review-check.ts:479-498`
  (binding), :506-527 (coverage by number), :657 (per-block gate),
  :799-812 (unbounded blob reads); `review-schema.ts:407-436` (first
  `VERDICT:` line); `agents/prompts/rfc-reviewer.md:65, 156` and
  `agents/skills/rfc-reviewer/SKILL.md:115, 290`; `pr-body.ts:119`;
  `origin/main` `rfcs/0000-rfc-process.md:403-404`;
  `review-schema.test.ts:53, 191`; `review-reports.test.ts:361`;
  `generated.ts:75-83`; workflow search for `audit:reviews`, `lint:md` and
  `ci:doc-review`.
- **Clean spot-checks:** `tools/governance/src/rfc-reader.ts` unchanged;
  three inline `Versions:` entries with `v1.7` archived verbatim; the 64-path
  count check precedes any Git read; the Round 1 reports are byte-identical
  between the commit that added them and the pinned commit; committed review
  files, the RFC, the test plan, the template and the README hold no home
  path, email address or session shorthand added by this change.
- **Not verified:** that the tests of `c6a66e55` failed by assertion before
  `fe87965b` (structure checked: that commit holds no source change); the
  pre-implementation review verdict and the full `npm run check` run, both
  reported by the author; post-merge macOS and Windows runs; whether the
  governance and doc-review jobs are required checks in the repository
  ruleset.
- **Report validation:** `npm run check:review` on this file after writing;
  the calling session owns `git add`, `git commit` and `git push`
  (`D8efc-002`).
