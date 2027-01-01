# RFC-0040 Review: Unified governance lifecycle (v1.12)

- Review of: [RFC-0040](../../../../rfcs/0040-governance-lifecycle.md)
- Normative status: Non-normative review record (requirements live exclusively
  in RFC-0040)

## REV-0040-01: Round summary and verdict

```text
VERDICT: fail
TARGET: rfcs/0040-governance-lifecycle.md (v1.12, e7df09c3..919c1446, #528)
ROUND: 2
PASSES: 0, 1, 2, 3, 4
SUBAGENTS: 5 dispatched, 5 completed
OBJECTIONS: 0
CORRECTIONS: 0
RISKS: 6 (5 resolved, 1 unresolved)
RECOMMENDATIONS: 7 (7 resolved, 0 unresolved)
UNRESOLVED-FEEDBACK: 1
DISPOSITION-LEDGER: complete
BLOCKING: none
EVIDENCE: pinned 919c1446b0287e3718004e1f5fae636dba921ac0f8da588f475d4d23a027f7a9, base e7df09c37f1f28e916a02ac9314d0639af665da3307c292a1bd9f0e013486c04; history rewrite disclosed: after Round 1 the private branch was replayed onto the base (D2f16-040), so the Round 1 pin 083b6165 became 52f9714f, and git diff --stat 083b6165 52f9714f over rfcs/0040-governance-lifecycle.md and its three supplements prints nothing (same RFC text); deltas on top are 39bb13fb (D2f16-048 names the per-row cap), e14033f9 (the Round 1 fixes) and 919c1446 (docs/plans/528-soft-budgets.md); git diff 52f9714f..919c1446 over the RFC-0040 files equals git diff 39bb13fb..e14033f9, read whole by the orchestrator and by each pass worker, so the full diff against the base is the Round 1 diff plus that delta; reviewer prompt, profile, skill and RRR-TEMPLATE.md unchanged against the base (REQ-HRN-181, no bootstrap); rfcs/0040-governance-lifecycle.md lines 38, 185, 186, 212, 351, 504, 854, 858-862, 947, 963-966; docs/engineering/rfcs/0040-governance-lifecycle-test-plan.md lines 7-10, 30, 35-36, 53, 56, 71; docs/engineering/rfcs/0040-governance-lifecycle-examples.md lines 85, 177-182; docs/plans/528-soft-budgets.md (Sequence, Deferred review findings); docs/features.json (F-GOV-003, F-GOV-005); docs/decisions.md (D2f16-048, D2f16-044, D2f16-034, D2f16-036, D2f16-023, D2f16-040, D2ffd-001, D2ffd-004, D40ff-008, D2882-019, D1062-001, D8efc-003, D8efc-004); npm run check:refs on the four RFC-0040 files (0 blocking, 0 warning); npm run governance:sync -- --check (exit 0); npm run lint:md on the RFC and test plan (0 issues); git ls-tree of tools/governance/test at the pin; npm run check:review on this report
REPORT: docs/engineering/reviews/rfcs/0005-agent-harness-review-v1.36-2027-01-01-04-32.md, docs/engineering/reviews/rfcs/0040-governance-lifecycle-review-v1.12-2027-01-01-04-32.md
```

## REV-0040-02: Subagent dispatch and consolidation

- **Pinned revision:**
  `919c1446b0287e3718004e1f5fae636dba921ac0f8da588f475d4d23a027f7a9`, base
  `e7df09c3`. `git rev-parse HEAD` returned the pinned SHA and
  `git status --short` was empty before dispatch and after every pass.
- **History rewrite (`REQ-GOV-024`):** the branch was replayed onto the base
  after Round 1 (`D2f16-040`), so the Round 1 pin `083b6165` became
  `52f9714f`. The orchestrator compared the two over the RFC and its three
  supplements (no difference) and confirmed that every later change to those
  files sits in the one delta commit `e14033f9`.
- **Scope:** the 17 Round 1 findings, the author's Disposition Ledger and
  the delta `39bb13fb..e14033f9` over `rfcs/0040-governance-lifecycle.md`
  and `0040-governance-lifecycle-test-plan.md` (the examples and history
  supplements are unchanged in the delta). A new finding was in scope only
  as a defect in text the delta changed or a blocking contradiction it
  exposes.
- **Reviewer sources (`REQ-HRN-181`):** the role prompt, profile, skill and
  `RRR-TEMPLATE.md` are unchanged against the base.
- **Dispatch:** `5 dispatched, 5 completed`, no retry. Pass 0 ran first and
  returned localized results, so Passes 1 to 4 ran concurrently with no
  shared context. The harness offers no `research` worker type; each pass
  ran as a general-purpose worker under read-only instructions, given its
  rubric, the Round 1 blocks of its pass, the ledger claims for them and the
  delta. Transcript checks show zero file-write tool calls, zero git
  mutations, zero nested agents and zero compactions in all five.
- **Duplicates merged (2 raw new items -> 0 new findings):** Pass 0 (no
  stated oracle for a root outside any checkout or an unusable git) and
  Pass 3 (the replacement wording drops the scope of the `HEAD` lookup)
  describe the part of the `R1-RISK-02` resolution condition that the
  replacement wording leaves unmet. Both are recorded under the origin ID
  `R1-RISK-02`, which stays open, instead of a new Round 2 ID.
- **Classification (`REQ-GOV-022`):** Pass 4 found that the plan names five
  of the six elements the `R1-RISK-06` resolution condition lists and omits
  "index regenerated in the same pull request". The condition allows the
  plan or the pull request to record the order, and
  `npm run governance:sync -- --check` inside `npm run check` fails a pull
  request that changes the generator without the regenerated index, so the
  item counts as resolved by deferral; the ledger table notes the gap.
- **Nits routed to `doc-reviewer`:** short orphan lines left by rewrapping
  at `rfcs/0040-governance-lifecycle.md:38-40` and `:351-354`; "that commit"
  at `:859` has no commit as its antecedent (it means the commit `since`
  names); `docs/engineering/rfcs/0040-governance-lifecycle-test-plan.md:56`
  says "a committed `since`" where the row now says "the index on disk".
- **Cross-pass trade-offs:** none arose.
- **Convergence (`D8326-016`, `D2f16-036`):** the open total fell from 17 in
  Round 1 to 1. The one open item is non-blocking and originates in Round 1,
  so Round 3 is its last round.

## REV-0040-03: Consolidated findings

### Pass 0

None. `R1-COR-02`, `R1-COR-03`, `R1-RISK-03`, `R1-RISK-04` and `R1-REC-01`
are closed; the Pass 0 observation on the `none` wording is part of
`R1-RISK-02` under Pass 3.

### Pass 1

None. `R1-COR-01`, `R1-COR-04`, `R1-RISK-05`, `R1-REC-06` and `R1-REC-07`
are closed.

### Pass 2

None. `R1-RISK-01`, `R1-REC-02` and `R1-REC-03` are closed.

### Pass 3

```text
[R1-RISK-02] Pass 3 | rfcs/0040-governance-lifecycle.md:186 (REQ-GOV-078); docs/engineering/rfcs/0040-governance-lifecycle-test-plan.md:56; docs/plans/528-soft-budgets.md:115-116 | Authority: P14, REQ-GOV-075, REQ-GOV-020, REQ-GOV-029
Finding: Still open in part. The fix replaced "`none` outside a git checkout" with "`none` when `HEAD` names no commit" instead of the wording the Round 1 condition gave ("when `HEAD` cannot be resolved for the root"). The replacement says when `since` is `none` but no longer says whose `HEAD` is read, so two of the cases Round 1 listed are neither specified nor deferred: a `--root` directory nested in another checkout, and a run where git cannot be used. The call-form half of the condition is deferred and closed.
Evidence: Row and test-plan row: "or `none` when `HEAD` names no commit". With `--root <dir>` (REQ-GOV-075) pointing at a fixture directory inside the repository, upward discovery finds the enclosing checkout, whose `HEAD` names a commit, so a test run writes the developer's current commit into its output and the result changes with every commit; removing `GIT_*` variables does not prevent that. Neither file contains "outside a git checkout" at the pin, so the explicit oracle for a root in no checkout is gone, and no text states `none` or a failure when git is missing. The plan line for this finding reads "the form of the `HEAD` lookup joins the hardening list of RFC-0040 \"Security and privacy\" with the code", while the plan line for the RFC-0005 twin names the scope: "the `HEAD` lookup runs against the generated tree's own checkout with inherited `GIT_*` variables removed, with a test case for an inherited `GIT_DIR`".
Resolution condition: Either the row and the test-plan row read "or `none` when `HEAD` names no commit for the root" (or the Round 1 wording); or the `R1-RISK-02` line of docs/plans/528-soft-budgets.md states that the lookup reads only the checkout whose top level is the root, gives `none` when the root is not the top level of a checkout or git cannot be run, and has test cases for a nested root, a root outside any checkout and an inherited `GIT_DIR` (a deferral to #528 in that form closes the item, D2f16-036).
```

### Pass 4

None. `R1-RISK-06`, `R1-REC-04` and `R1-REC-05` are closed. One advisory
note on `R1-RISK-06` is in the ledger table.

## REV-0040-04: Disposition Ledger

The author's ledger holds one row for each of the 17 Round 1 IDs, each
within its allowed dispositions (`Deferred` for a `RISK` counts as resolved
feedback under `D2f16-036`, and `Ruled` under `D2f16-023`), and its
evidence cells hold commit SHAs, repository paths and permanent IDs only.
Line numbers are those at the pin.

| ID | Code | Disposition | Evidence |
| --- | --- | --- | --- |
| `R1-COR-01` | `COR` | `Fixed`, verified | `e14033f9`; `rfcs/0040-governance-lifecycle.md:963-966` and test plan `:7-10`, `:35-36` list `074`–`076`, `080` under `F-GOV-003` and `REQ-GOV-077`–`079` under `F-GOV-005`; `docs/features.json` agrees (26 + 3 + 1 = 30) |
| `R1-COR-02` | `COR` | `Fixed`, verified | `e14033f9`; `rfcs/0040-governance-lifecycle.md:186` "later runs carry a valid one forward unchanged and otherwise write it anew while the subject stays over"; the repair path of test plan `:56` agrees |
| `R1-COR-03` | `COR` | `Fixed`, verified | `e14033f9`; test plan `:56`: cyclic supersession and dangling ID direct "repair of the source and a recheck"; "which passes after that rerun" covers the drifted-file, missing-entry, stale-entry and `since` controls only |
| `R1-COR-04` | `COR` | `Fixed`, verified | `e14033f9`; `rfcs/0040-governance-lifecycle.md:947` "superseded `REQ-GOV-093`"; no other abbreviated citation of superseded `REQ-GOV-071`, superseded `REQ-GOV-073` or superseded `REQ-GOV-093` in the RFC or test plan |
| `R1-RISK-01` | `RISK` | `Fixed`, verified | `e14033f9`; `rfcs/0040-governance-lifecycle.md:504` "with the `HEAD` of the run that first recorded it"; `:858-860` names form-only checking and a commit off `main` after a squash-merge |
| `R1-RISK-02` | `RISK` | `Fixed` (wording) not accepted: open; `Deferred` (call form) verified | `rfcs/0040-governance-lifecycle.md:186` and test plan `:56` "`none` when `HEAD` names no commit" drop the root scope of the Round 1 wording; `docs/plans/528-soft-budgets.md:115-116` carries the call form only. See `REV-0040-03` |
| `R1-RISK-03` | `RISK` | `Fixed` (phrase), `Deferred` (environment proof), verified | `e14033f9`; test plan `:56` no longer holds "as in a shallow clone or on a detached `HEAD`"; `docs/plans/528-soft-budgets.md:117-118` names the environment proof with a linked worktree, `#528` |
| `R1-RISK-04` | `RISK` | `Ruled`, verified | `D2f16-048` at the pin names "its 40,000-character cap and its 1,000-character cap per row" and records the session commander's ruling in its source cell; `rfcs/0040-governance-lifecycle.md:185` agrees |
| `R1-RISK-05` | `RISK` | `Fixed`, verified | `e14033f9`; `rfcs/0040-governance-lifecycle.md:185` "directs the author of the change to tighten the source text", `:504-505`, test plan `:53`; no "RFC authors" wording remains |
| `R1-RISK-06` | `RISK` | `Deferred`, verified | `#528`; `docs/plans/528-soft-budgets.md` "Sequence" (steps 1 to 5) and the rollback sentence name five of the six listed elements. Advisory: "index regenerated in the same pull request" is not named; `governance:sync -- --check` enforces it, and a few words in step 2 would record it |
| `R1-REC-01` | `REC` | `Fixed`, verified | `e14033f9`; `rfcs/0040-governance-lifecycle.md:212` "naming file and owner and directing repair and a rerun", parenthetical deleted; `:185` drift clause directs "the author of the change" |
| `R1-REC-02` | `REC` | `Deferred`, verified | `#528`; `docs/plans/528-soft-budgets.md:122-124` keeps the two shipped diagnostic codes and the row measure and names one `since` helper |
| `R1-REC-03` | `REC` | `Fixed`, verified | `e14033f9`; `rfcs/0040-governance-lifecycle.md:351` "array byte-order sorted by `subject`" |
| `R1-REC-04` | `REC` | `Fixed`, verified | `e14033f9`; test plan `:30` and `:71`; "overflow recorded" occurs nowhere in the file |
| `R1-REC-05` | `REC` | `Fixed` (file name, "11 or 13"), `Deferred` (subject cases), verified | `e14033f9`; test plan `:53` names `tools/governance/test/governance-sync.test.ts`, present at the pin; `:56` "11 or 13 hexadecimal characters"; `docs/plans/528-soft-budgets.md:125-126`, `#528` |
| `R1-REC-06` | `REC` | `Fixed`, verified | `e14033f9`; `rfcs/0040-governance-lifecycle.md:854` "would fail", `:861-862` "restore a hard cap below that size" |
| `R1-REC-07` | `REC` | `Fixed`, verified | `e14033f9`; `rfcs/0040-governance-lifecycle.md:38` names `EX-0040-02` |

## REV-0040-05: Verification evidence

- `git rev-parse 919c1446` and `git rev-parse HEAD` in the branch checkout
  both returned
  `919c1446b0287e3718004e1f5fae636dba921ac0f8da588f475d4d23a027f7a9`;
  `git status --short` printed nothing before dispatch and after the passes.
- `git diff --stat 083b6165 52f9714f` over the RFC and its three supplements
  printed nothing; `git diff --stat 52f9714f 919c1446` over the same files
  and the reviewer prompt, profile, skill and template listed only the RFC
  (40 lines) and the test plan (16 lines); `git diff --stat e7df09c3
  919c1446` over the reviewer sources printed nothing.
- `git diff 39bb13fb..e14033f9` over the RFC-0040 files was read whole by
  the orchestrator and by each pass worker.
- The orchestrator re-checked at the pin, before consolidation: a
  `git grep` for each fixed phrase, which returned the lines cited in the
  ledger table (and no hit for "overflow recorded"); the `F-GOV-005` entry
  of `docs/features.json` (failing, `REQ-GOV-077` to `079`); the
  `D2f16-048`, `D2f16-036`, `D2f16-023`, `D2f16-044`, `D2f16-034` and
  `D2f16-040` rows of `docs/decisions.md`; `docs/plans/528-soft-budgets.md`
  read whole.
- Pass workers ran, all read-only: `git grep` at the pin for every `D*` ID
  the delta's added lines cite (`REQ-GOV-034`: all present); `git grep` at
  the base for `REQ-GOV-077` to `079` (absent, so the delta edited no
  frozen row); `git ls-tree 919c1446 tools/governance/test` (the file named
  at test plan `:53` exists); greps for abbreviated and range citations of
  the superseded rows; `npm run governance:sync -- --check` (exit 0, 4
  outputs); `npm run lint:md` on the RFC and test plan (0 issues).
- `npm run check:refs` on the four RFC-0040 files, run by the orchestrator:
  0 blocking, 0 warning.
- Checked clean: the `EX-0040-02` sample entry (byte-order keys, a 12
  lowercase hexadecimal `since`, `excess` equal to `size` minus `limit`, row
  subject form); agreement of the `REQ-GOV-078` row, Design "Governance
  index schema", Design "Soft caps" and `EX-0040-02` on the `overflows`
  record; the Alternatives drawback, which claims no more than a form
  check; no personal data, local path or session label in any added line.
- Not verified: runtime behavior of the three successor rows, since their
  tests and code follow this review under `#528`; the repo-wide
  `npm run audit:refs`, which fails on this branch until the citation sweep
  of `#528` (files outside this RFC).
- `npm run check:review` on this report exited 0.
