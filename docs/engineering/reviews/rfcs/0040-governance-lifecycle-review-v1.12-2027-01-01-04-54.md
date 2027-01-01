# RFC-0040 Review: Unified governance lifecycle (v1.12)

- Review of: [RFC-0040](../../../../rfcs/0040-governance-lifecycle.md)
- Normative status: Non-normative review record (requirements live exclusively
  in RFC-0040)

## REV-0040-01: Round summary and verdict

```text
VERDICT: fail
TARGET: rfcs/0040-governance-lifecycle.md (v1.12, e7df09c3..3223091b, #528)
ROUND: 3
PASSES: 0, 1, 2, 3, 4
SUBAGENTS: 5 dispatched, 5 completed
OBJECTIONS: 0
CORRECTIONS: 1
RISKS: 7 (6 resolved, 1 unresolved)
RECOMMENDATIONS: 7 (7 resolved, 0 unresolved)
UNRESOLVED-FEEDBACK: 1
DISPOSITION-LEDGER: complete
BLOCKING: R3-COR-01 source S5 (rfcs/0040-governance-lifecycle.md:1032-1033) cites d3833396, a revision of docs/decisions.md whose D2f16-048 row does not name the 1,000-per-row cap that REQ-GOV-077 and Design "Soft caps" cite it for; cite 39bb13fb or a later ancestor of the head
EVIDENCE: pinned 3223091bce28f64ecae6557d2c3aae6ea3ad016392bc4c23cc4077ce5894eccf, base e7df09c3; no history rewrite since Round 2 (the Round 2 pin 919c1446 is an ancestor of the pin); delta git diff 7acca314..3223091b read whole by the orchestrator and by each pass worker (rfcs/0040-governance-lifecycle.md:1032-1033, rfcs/0005-agent-harness.md:1740, docs/plans/528-soft-budgets.md); git merge-base --is-ancestor d3833396 3223091b (exit 0), ab530f45 3223091b (exit 1), 39bb13fb 3223091b (exit 0), d3833396 origin/main (exit 1); git diff d3833396 3223091b over docs/decisions.md (one row, D2f16-048); git grep -c of "1,000-character cap per row" in docs/decisions.md (0 at d3833396, 1 at 39bb13fb and at the pin); git grep of the D2f16-044 and D2f16-048 rows at d3833396, 39bb13fb, the pin and origin/main (origin/main holds D2f16-044 only); rfcs/0040-governance-lifecycle.md lines 185, 186, 501-506, 1032-1033; docs/plans/528-soft-budgets.md lines 13-15, 32-34, 44-46, 66-67, 99-102, 127-129, 131-139; RFC-0021 REQ-DOC-002 and REQ-DOC-004; RFC-0040 REQ-GOV-075, REQ-GOV-077, REQ-GOV-078; docs/decisions.md (D2f16-048, D2f16-044, D2f16-034, D2f16-036, D2f16-040); the Round 2 report and the author's ledger after Round 2; reviewer prompt, profile, skill and RRR-TEMPLATE.md unchanged against the base (REQ-HRN-181, no bootstrap); git status --short empty before dispatch and after the passes; npm run check:review on this report
REPORT: docs/engineering/reviews/rfcs/0005-agent-harness-review-v1.36-2027-01-01-04-54.md, docs/engineering/reviews/rfcs/0040-governance-lifecycle-review-v1.12-2027-01-01-04-54.md
```

## REV-0040-02: Subagent dispatch and consolidation

- **Pinned revision:**
  `3223091bce28f64ecae6557d2c3aae6ea3ad016392bc4c23cc4077ce5894eccf`, base
  `e7df09c3`. `git rev-parse HEAD` returned the pinned SHA and
  `git status --short` was empty before dispatch and after every pass.
- **History (`REQ-GOV-024`):** no rewrite since Round 2. The delta is the
  one commit `3223091b` on top of `7acca314` (the Round 2 reports), and the
  Round 2 pin `919c1446` is an ancestor of the pin.
- **Scope:** the one finding open after Round 2 (`R1-RISK-02`), the author's
  ledger after Round 2 and the delta `7acca314..3223091b`: the commit
  identifier of source `S5` at `rfcs/0040-governance-lifecycle.md:1032-1033`
  and `docs/plans/528-soft-budgets.md`. A new finding was in scope only as a
  defect in what the delta changed or a blocking contradiction it exposes.
  The delta's line in `rfcs/0005-agent-harness.md` belongs to the RFC-0005
  report of this round.
- **Reviewer sources (`REQ-HRN-181`):** the role prompt, profile, skill and
  `RRR-TEMPLATE.md` are unchanged against the base.
- **Dispatch:** `5 dispatched, 5 completed`, no retry. Pass 0 ran first and
  returned a localized result, so Passes 1 to 4 ran concurrently with no
  shared context. The harness offers no `research` worker type; each pass
  ran as a general-purpose worker under read-only instructions, given its
  rubric, the Round 2 result of its pass, the ledger row and the delta.
  Transcript checks show zero file-write tool calls, zero git mutations,
  zero nested agents and zero compactions in all five.
- **Raw results:** Pass 0 one `COR`; Pass 1 none (two prose nits); Pass 2
  none; Pass 3 none, with `R1-RISK-02` verified closed element by element;
  Pass 4 one `RISK`. No duplicates to merge. The two new findings both
  concern the commit that `S5` cites but have different defects and
  different fixes (the identifier in the RFC, and a plan line), so they
  stay separate.
- **Classification (`REQ-GOV-022`):** the `S5` defect is a citation error in
  RFC text, which the taxonomy classes `COR`. The planned later replacement
  of the identifier at the pull request does not change the class: at the
  pin the cited revision contradicts the row that cites it. That a branch
  commit stops resolving on `main` after the squash merge is a known,
  recorded step and is not a finding; `R3-RISK-01` concerns only whether
  the recorded step can be carried out as worded.
- **Nits routed to `doc-reviewer`:** `docs/plans/528-soft-budgets.md:13`
  dates v1.1 `2026-12-31` (the author's local day) while the Round 2 reports
  it records carry the UTC date `2027-01-01`; the v1.1 summary at `:13-14`
  omits the step 2 sentence the same delta added at `:44-46`.
- **Advisory, no finding:** the plan states the scope of the shared `HEAD`
  lookup twice in different words (`docs/plans/528-soft-budgets.md:110-112`
  for RFC-0005 and `:133-135` for RFC-0040). The RFC-0040 wording is the
  stricter one and satisfies both.
- **Cross-pass trade-offs:** none arose.
- **Convergence (`D8326-016`, `D2f16-036`):** the open total was 17 in Round
  1 and 1 in Round 2, and is 2 in Round 3 (one `COR`, one `RISK`), both new
  in this round and both in lines the delta changed. This is one transition
  without a decrease; the circuit-breaker needs two. Round 3 is the last
  round in which a non-blocking finding may be raised, so a Round 4 verifies
  `R3-COR-01` and `R3-RISK-01` and raises only blocking findings.

## REV-0040-03: Consolidated findings

### Pass 0

```text
[R3-COR-01] Pass 0 | rfcs/0040-governance-lifecycle.md:1032-1033 (source S5); relied on at :185 (REQ-GOV-077) and :501-502 (Design "Soft caps") | Authority: RFC-0021 REQ-DOC-002, REQ-GOV-034, D2f16-048, P8
Finding: The delta replaced the commit of source S5 with `d3833396`. At that commit the `D2f16-048` row of docs/decisions.md does not make the 1,000-per-row cap of rfc-summary.md soft, and RFC-0040 cites `D2f16-048` and S5 for exactly that statement. The cited revision does not hold what the RFC relies on; it states the opposite for the per-row cap.
Evidence: `git diff d3833396 3223091b -- docs/decisions.md` changes one row, `D2f16-048`: the later text adds "and its 1,000-character cap per row" to clause (1) and "counting the RFC summary's per-row cap among the soft caps" to the source cell. The phrase "1,000-character cap per row" occurs 0 times at `d3833396` and once at `39bb13fb` and at the pin. At `d3833396` the row names only the 40,000-character cap and says "Caps this row does not name stay as they are". REQ-GOV-077 (:185) reads "keeping 40,000 UTF-16 code units in total and 1,000 per row as soft caps (`D2ffd-004`, `D2f16-048`)"; Design (:501-502) reads "Soft caps (`REQ-GOV-077`, `REQ-GOV-078`, `D2f16-048`, S5). The `40,000` total and `1,000` row caps keep their figures and block nothing". The amended row entered the branch in `39bb13fb`, an ancestor of the pin. The replaced identifier `ab530f45` is not an ancestor of the pin, so replacing it was warranted; the defect is the choice of replacement.
Resolution condition: S5 cites a commit that is an ancestor of the branch head and whose docs/decisions.md row `D2f16-048` contains "1,000-character cap per row" (`39bb13fb` or later): `git merge-base --is-ancestor` on the cited commit and the head exits 0, and `git grep -c "1,000-character cap per row"` on the cited commit over docs/decisions.md prints 1.
```

### Pass 1

None. The delta leaves the Round 2 result unchanged.

### Pass 2

None. The plan's `R1-RISK-02` line narrows the `HEAD` lookup inside
`REQ-GOV-078` and contradicts neither `REQ-GOV-075`, `REQ-GOV-077` nor
Design "Soft caps".

### Pass 3

None. `R1-RISK-02` is closed; see `REV-0040-04`.

### Pass 4

```text
[R3-RISK-01] Pass 4 | docs/plans/528-soft-budgets.md:127-129 (also :32-34) | Authority: P8, P14, D40ff-008, RFC-0016 (squash merge), engineering
Finding: The bullet the delta added says "the pull request replaces the branch commit cited in row `S10` of RFC-0005, and in source `S5` of RFC-0040, with a commit on `main`". As worded the step cannot be carried out inside that pull request: S5 cites `D2f16-048`, and no commit on `main` holds that row until the pull request's own squash commit exists, whose identifier is unknown before the merge. The step is also neither a Sequence step nor a row of "Stale citations", so the owner sentence ("carries every step below and the citation sweep") does not assign it.
Evidence: `git grep` for the row starts on origin/main over docs/decisions.md finds `D2f16-044` and no `D2f16-048`; `d3833396`, which adds the row, is not an ancestor of origin/main (`git merge-base --is-ancestor` exits 1). A squash merge (`D7141-103`) creates the only `main` commit that will hold the row, after the pull request's content is final.
Resolution condition: The plan line names a route that can be executed and who carries it, for example: a follow-up change after the merge replaces both identifiers with the squash commit, carried by the Sequence owner and tracked on #528 before it closes; or the decision row lands on `main` first and the pull request cites that commit. A plan line in that form under "Deferred review findings" closes the item (`D2f16-036`).
```

## REV-0040-04: Disposition Ledger

The author's ledger after Round 2 holds one row for the one ID open after
Round 2, within its allowed dispositions (`Deferred` for a `RISK` counts as
resolved feedback under `D2f16-036`), and its evidence cell holds commit
SHAs, repository paths and permanent IDs only. The rows of the 16 IDs that
Round 2 closed are carried forward from the Round 2 report unchanged; line
numbers in those rows are those at the Round 2 pin `919c1446`.

`R1-RISK-02` was verified against the second alternative of its Round 2
resolution condition, element by element, at
`docs/plans/528-soft-budgets.md:131-139` under "Deferred review findings"
(`:99-102` names `#528` as the carrier):

| Element of the condition | Plan words at the pin | Result |
| --- | --- | --- |
| The lookup reads only the checkout whose top level is the root | "the `HEAD` lookup reads only the checkout whose top level is the root" (`:133-134`) | met |
| `none` when the root is not the top level of a checkout | "gives `none` when the root is not the top level of a checkout" (`:135`) | met |
| `none` when git cannot be run | "or git cannot be run" (`:135-136`) | met |
| Test case for a nested root | "Tests cover a root nested in another checkout" (`:136`) | met |
| Test case for a root outside any checkout | "a root outside any checkout" (`:136-137`) | met |
| Test case for an inherited `GIT_DIR` | "and an inherited `GIT_DIR`" (`:137`) | met |

The line adds one qualifier the condition did not ask for, "with inherited
`GIT_*` variables removed" (`:134`), which narrows the lookup further.

| ID | Code | Disposition | Evidence |
| --- | --- | --- | --- |
| `R1-COR-01` | `COR` | `Fixed`, verified in Round 2 | `e14033f9`; `rfcs/0040-governance-lifecycle.md:963-966` and test plan `:7-10`, `:35-36` |
| `R1-COR-02` | `COR` | `Fixed`, verified in Round 2 | `e14033f9`; `rfcs/0040-governance-lifecycle.md:186` |
| `R1-COR-03` | `COR` | `Fixed`, verified in Round 2 | `e14033f9`; test plan `:56` |
| `R1-COR-04` | `COR` | `Fixed`, verified in Round 2 | `e14033f9`; `rfcs/0040-governance-lifecycle.md:947` |
| `R1-RISK-01` | `RISK` | `Fixed`, verified in Round 2 | `e14033f9`; `rfcs/0040-governance-lifecycle.md:504`, `:858-860` |
| `R1-RISK-02` | `RISK` | `Fixed` (wording), `Deferred` (lookup scope, its `none` cases, test cases and call form), verified: closed | `e14033f9`, `rfcs/0040-governance-lifecycle.md:186`; `3223091b`, `docs/plans/528-soft-budgets.md:133-139`, `#528`; the deferral line meets every element of the Round 2 condition (table above) |
| `R1-RISK-03` | `RISK` | `Fixed` (phrase), `Deferred` (environment proof), verified in Round 2 | `e14033f9`; test plan `:56`; `docs/plans/528-soft-budgets.md:140-141` at the pin, `#528` |
| `R1-RISK-04` | `RISK` | `Ruled`, verified in Round 2 | `D2f16-048` at the pin names both caps; `rfcs/0040-governance-lifecycle.md:185` |
| `R1-RISK-05` | `RISK` | `Fixed`, verified in Round 2 | `e14033f9`; `rfcs/0040-governance-lifecycle.md:185`, `:504-505`, test plan `:53` |
| `R1-RISK-06` | `RISK` | `Deferred`, verified in Round 2 | `#528`; `docs/plans/528-soft-budgets.md` "Sequence" and the rollback sentence. The Round 2 advisory is answered: step 2 now says to commit the regenerated `docs/engineering/governance-index.json` in the same pull request (`:44-46` at the pin) |
| `R1-REC-01` | `REC` | `Fixed`, verified in Round 2 | `e14033f9`; `rfcs/0040-governance-lifecycle.md:212`, `:185` |
| `R1-REC-02` | `REC` | `Deferred`, verified in Round 2 | `#528`; `docs/plans/528-soft-budgets.md:145-147` at the pin |
| `R1-REC-03` | `REC` | `Fixed`, verified in Round 2 | `e14033f9`; `rfcs/0040-governance-lifecycle.md:351` |
| `R1-REC-04` | `REC` | `Fixed`, verified in Round 2 | `e14033f9`; test plan `:30`, `:71` |
| `R1-REC-05` | `REC` | `Fixed` (file name, "11 or 13"), `Deferred` (subject cases), verified in Round 2 | `e14033f9`; test plan `:53`, `:56`; `docs/plans/528-soft-budgets.md:148-149` at the pin, `#528` |
| `R1-REC-06` | `REC` | `Fixed`, verified in Round 2 | `e14033f9`; `rfcs/0040-governance-lifecycle.md:854`, `:861-862` |
| `R1-REC-07` | `REC` | `Fixed`, verified in Round 2 | `e14033f9`; `rfcs/0040-governance-lifecycle.md:38` |

`R3-COR-01` and `R3-RISK-01` are new in this round and have no ledger row
yet.

## REV-0040-05: Verification evidence

- `git rev-parse 3223091b` and `git rev-parse HEAD` in the branch checkout
  both returned
  `3223091bce28f64ecae6557d2c3aae6ea3ad016392bc4c23cc4077ce5894eccf`;
  `git status --short` printed nothing before dispatch and after the passes.
- `git log e7df09c3..HEAD` listed nine commits, oldest first `d3833396`,
  `e5cd9575`, `52f9714f`, `5269c72f`, `39bb13fb`, `e14033f9`, `919c1446`,
  `7acca314`, `3223091b`.
- `git diff 7acca314..3223091b` was read whole by the orchestrator and by
  each pass worker: three files, the source line of each RFC and the plan.
- The orchestrator ran, before dispatch and again at consolidation:
  `git merge-base --is-ancestor d3833396 3223091b` (exit 0) and the same for
  `ab530f45` (exit 1); `git diff d3833396 3223091b` over `docs/decisions.md`
  (one changed row, `D2f16-048`, read whole with word diff);
  `git grep -c "1,000-character cap per row"` over `docs/decisions.md` at
  `d3833396` (no hit), `39bb13fb` (1) and the pin (1); `git grep -c` for
  the `D2f16-044` and `D2f16-048` row starts at `d3833396`, `39bb13fb`, the
  pin (2 each) and `origin/main` (1, `D2f16-044` only); a `git grep` at the
  pin for every citation of `D2f16-048`, `d3833396` and `ab530f45` in the
  RFC-0040 files; `rfcs/0040-governance-lifecycle.md:494-506` and
  `:1010-1033` and `docs/plans/528-soft-budgets.md` read whole; the RFC-0021
  "Sources standard" section and its `REQ-DOC-001` to `012` rows.
- Pass workers ran, all read-only: the ancestry tests above and
  `git merge-base --is-ancestor` for `39bb13fb` against the pin (exit 0)
  and `d3833396` against `origin/main` (exit 1); `npm run --silent rfc` for
  `REQ-GOV-075`, `REQ-GOV-077`, `REQ-GOV-078`, `REQ-DOC-002`, `REQ-DOC-004`
  and RFC-0005 `REQ-HRN-295`; `git grep` of `REQ-GOV-077` to `079` in the
  test plan at the pin; `git ls-tree` of the generated files step 2 names.
- Checked clean: `D2f16-044` is identical at `d3833396` and at the pin; the
  `S5` entry gives path and commit (`REQ-DOC-002`) and links no branch name
  (`REQ-DOC-004`); the plan's owner sentence, version line and step 2
  sentence agree with the Sequence and the rollback sentence; the delta
  changes no requirement row, test-plan row, schema or interface text; no
  personal data, local path or session label in any added line (`P11`).
- Not verified: the body of `#528` on the host (no network use); runtime
  behavior of the successor rows, whose tests and code follow this review
  under `#528`; the repo-wide `npm run audit:refs`, which fails on this
  branch until the citation sweep of `#528`; whether the docs check for
  `REQ-DOC-002` passes on `S5` (not run).
- `npm run check:review` on this report exited 0.
