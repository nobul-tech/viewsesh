# RFC-0044 Review: Agent types (v1.3)

- Review of: [RFC-0044](../../../../rfcs/0044-agent-types.md)
- Normative status: Non-normative review record (requirements live exclusively
  in RFC-0044)

## REV-0044-01: Round summary and verdict

```text
VERDICT: pass
TARGET: rfcs/0044-agent-types.md (v1.3, #475) at commit 4a6da7be
ROUND: 6
PASSES: 2
SUBAGENTS: 1 dispatched, 1 completed
OBJECTIONS: 0
CORRECTIONS: 0
RISKS: 0 (0 resolved, 0 unresolved)
RECOMMENDATIONS: 0 (0 resolved, 0 unresolved)
UNRESOLVED-FEEDBACK: 0
DISPOSITION-LEDGER: complete
BLOCKING: none
EVIDENCE: verification-only review under D2f16-026 after the Round 5 ceiling (D2f16-036); pinned commit 4a6da7be6ba62efb99df9e6ac0aedfc3c3946d02d6dae8fce673e57c4a6186be, parent c67d7521 (the Round 5 reports), grandparent 8c825237 (the Round 5 pin), no history rewrite since Round 5; git diff 8c825237 4a6da7be over rfcs/0044-agent-types.md, docs/engineering/rfcs/0044-agent-types-reference.md, docs/engineering/rfcs/0044-agent-types-test-plan.md and docs/engineering/rfcs/0044-agent-types-history.md prints nothing; ruled-edits diff 8c825237 to 4a6da7be over rfcs/0005-agent-harness.md:211, :212, :1652-1653, docs/engineering/rfcs/0005-agent-harness-test-plan.md:72 and docs/engineering/rfcs/0041-github-issue-governance-test-plan.md:23, :47 compared with rfcs/0044-agent-types.md:6-7, :78, :80-82, :148-149, :158, docs/engineering/rfcs/0044-agent-types-test-plan.md:9-35 (TC-0044-01) and docs/engineering/rfcs/0044-agent-types-reference.md:193-214 (REF-0044-03); docs/decisions.md:494 (D2f16-026), :516 (D2f16-002), :522 (D2f16-046); docs/engineering/reviews/rfcs/0044-agent-types-review-v1.3-2027-01-01-05-00.md; docs/engineering/reviews/RRR-TEMPLATE.md; rfcs/0000-rfc-process.md Synchronized rounds; PASSES lists the one pass run (Pass 0, 1, 3 and 4 own no item and were not run); npm run check:review on this report
REPORT: docs/engineering/reviews/rfcs/0005-agent-harness-review-v1.36-2027-01-01-05-45.md, docs/engineering/reviews/rfcs/0041-github-issue-governance-review-v1.10-2027-01-01-05-45.md, docs/engineering/reviews/rfcs/0044-agent-types-review-v1.3-2027-01-01-05-45.md
```

## REV-0044-02: Subagent dispatch and consolidation

- **Scope of the review.** Shared Round 5 of the synchronized round over
  RFC-0005, RFC-0041 and RFC-0044 ended at the ceiling with zero objections
  and three corrections: two on RFC-0005 and one on RFC-0041. RFC-0044
  passed Round 5 with nothing open. The session commander ruled the three
  corrections under `D2f16-026`, the author applied the rulings and two
  approved test-plan additions in commit `4a6da7be`, and this is the one
  verification-only review `D2f16-026` allows. RFC-0044 has no ruled item.
  RFC-0000 "Synchronized rounds" has every RFC of the pull request reviewed
  again while any RFC of the round stays open, so this run checks two
  things only: that the four RFC-0044 files are unchanged since the Round 5
  pin, and that the ruled edits to RFC-0005 and the two test plans
  contradict no `REQ-AGT` row, no case of `TC-0044-01` and nothing
  `REF-0044-03` says of the amendment. It is recorded as `ROUND: 6`, as the
  verification reports of `#426` were. No further review follows.
- **Pinned commit:**
  `4a6da7be6ba62efb99df9e6ac0aedfc3c3946d02d6dae8fce673e57c4a6186be`. Its
  parent `c67d7521` persisted the Round 5 reports and that commit's parent
  is the Round 5 pin `8c825237`. No commit was squashed or replayed since
  Round 5. `git status --porcelain` printed nothing before dispatch and
  after the worker returned.
- **Unchanged text:** the diff of the four RFC-0044 files between
  `8c825237` and `4a6da7be` is empty. The text Round 5 passed is the text at
  the pinned commit.
- **Delta compared against RFC-0044:** five hand-written edits in three
  files: `Target v0.0.` added to `REQ-HRN-188` and `REQ-HRN-189`; the
  rollback-gap trigger of RFC-0005 "Security and privacy" now naming
  `D2f16-002` beside `D2f16-046`; the replacement negative control of the
  `REQ-ISS-018` environment row of `TC-0041-01`; one pointer sentence in the
  `REQ-ISS-018` unit row of `TC-0041-02`; and two additions to `TC-0005-51`.
  The two other files of the commit (`docs/engineering/context-profiles.md`
  and `docs/engineering/rfc-index.json`) are derived output and were not
  compared.
- **Dispatch:** `1 dispatched, 1 completed`, no retry. One Pass 2 worker
  (interfaces) received the five edits, the rulings and the RFC-0044 text
  to compare. The harness offers no `research` worker type, so it ran as a
  general-purpose worker under read-only instructions. Passes 0, 1, 3 and 4
  own no item of this verification and were not run; the full five passes
  last ran in Round 5.
- **Consolidation:** the worker returned no contradiction for any of the
  five edits. Nothing was merged, demoted or dropped, and no prose nit was
  routed.
- **Observation (not a finding):** `REF-0044-03` names only `D2f16-046` as
  the decision to amend before a rollback
  (`docs/engineering/rfcs/0044-agent-types-reference.md:208`), and the
  ruled RFC-0005 sentence now names `D2f16-002` as well. The two agree:
  `REF-0044-03` speaks of the Antigravity clause of `REQ-AGT-003` alone and
  leaves the extension to `.grok/agents/` and `.opencode/agents/` to the
  RFC-0005 amendment, whose sentence covers "those clauses of
  `REQ-AGT-003`" for both directories; those clauses rest on `D2f16-002`,
  which `REQ-AGT-003` itself cites (`rfcs/0044-agent-types.md:80`).

## REV-0044-03: Consolidated findings

None

### Pass 0: Specification precision, evidence and EARS verifiability

None (not run; no item).

### Pass 1: Problem framing, scope, UX and alternatives

None (not run; no item).

### Pass 2: Architecture, data model, interfaces and bounded paths

None. Each ruled edit was set beside the RFC-0044 text it could touch:

- **`Target v0.0.` in `REQ-HRN-188` and `189`**
  (`rfcs/0005-agent-harness.md:211`, `:212`): agrees with the RFC-0044
  frontmatter target `v0.0` (`rfcs/0044-agent-types.md:6-7`) and the `v0.0`
  target of `REQ-AGT-003` and `REQ-AGT-005` (`:80`, `:82`), the rows those
  two successors cite. `REF-0044-03` states no target for them.
- **`D2f16-002` and `D2f16-046` in the rollback-gap trigger**
  (`rfcs/0005-agent-harness.md:1652-1653`): both are rows of
  `docs/decisions.md` (`:516`, `:522`), `REQ-AGT-003` cites both
  (`rfcs/0044-agent-types.md:80`), and the sentence is consistent with the
  rollback row of `REF-0044-03` (see the observation above).
- **Negative control of the `REQ-ISS-018` row of `TC-0041-01`**
  (`docs/engineering/rfcs/0041-github-issue-governance-test-plan.md:23`):
  a hand edit of the generated `.opencode/agents/issue-writer.md` in a
  synced fixture tree fails the check naming the file and passes after
  sync. That is the outcome the failure clause of `REQ-AGT-001` gives
  (`rfcs/0044-agent-types.md:78`) and case 01c of `TC-0044-01` proves
  (`docs/engineering/rfcs/0044-agent-types-test-plan.md:23`), on the
  fixture-tree basis the `TC-0044-01` preamble sets (`:11`).
- **Pointer to `TC-0005-22`, `25` and `40`**
  (`docs/engineering/rfcs/0041-github-issue-governance-test-plan.md:47`):
  the three cases exist
  (`docs/engineering/rfcs/0005-agent-harness-test-plan.md:43`, `:46`,
  `:61`). `TC-0044-01` holds no instruction-lint or budget control, so the
  pointer duplicates and overrides none of its cases; the row's pointer to
  `TC-0044-01` is unchanged.
- **Additions to `TC-0005-51`**
  (`docs/engineering/rfcs/0005-agent-harness-test-plan.md:72`): the
  deleted-file control has the outcome `REQ-AGT-001` gives a missing
  definition (`rfcs/0044-agent-types.md:78`; case 01c input 1), and it
  leaves control 2 of case 03 (`REQ-AGT-003`) as written. Control (7) of
  `TC-0005-55` exists
  (`docs/engineering/rfcs/0005-agent-harness-test-plan.md:76`), and the
  pointer changes nothing in the launch proof of `REQ-AGT-004`.

### Pass 3: Security, hostile input, privacy and forensic integrity

None (not run; no item).

### Pass 4: Operability, rollout, migration and verification

None (not run; no item).

## REV-0044-04: Disposition Ledger

Round 5 left nothing open for RFC-0044: zero objections, zero corrections
and zero unresolved feedback, with no risk or recommendation raised. The
author's ledger for this verification records "No ledger change" for
RFC-0044 and adds no row, so no row is audited in this run.

The cumulative ledger is the 72-row ledger that Round 5 audited in full
and recorded in
`docs/engineering/reviews/rfcs/0044-agent-types-review-v1.3-2027-01-01-05-00.md`
(`REV-0044-04`): 33 findings of Round 1, 17 of Round 2 and 22 of Round 3.
It is unchanged. Every RFC-0044 line those rows cite holds at `4a6da7be`,
because the four RFC-0044 files are byte-identical between `8c825237` and
`4a6da7be`. The ledger is therefore `complete`.

The rows of that ledger which rest on RFC-0005 text cite lines `202` to
`244`, `1378-1380`, `1612-1627` and `1644-1653` of
`rfcs/0005-agent-harness.md`. The ruled edits add no line and remove none
(the hunks at `:211-212` and `:1652-1653` replace lines one for one), so
those citations still resolve, and the edited lines keep the content the
rows rely on: `REQ-HRN-188` and `189` still cite `REQ-AGT-003` and
`REQ-AGT-005`, and the rollback gap keeps its owner and trigger.

| ID | Code | Disposition | Evidence |
| --- | --- | --- | --- |
| None open after Round 5 | None | No row audited | `4a6da7be`; empty diff of the four RFC-0044 files against `8c825237`; the 72 rows stand as recorded in the Round 5 report |

**Open totals (`REQ-GOV-023`).** `openTotal = OBJECTIONS + CORRECTIONS +
UNRESOLVED-FEEDBACK`: 33, 20, 22, 0 and 0 for Rounds 1 to 5, and 0 in this
verification. No finding was raised.

## REV-0044-05: Verification evidence

- `git log` of the reviewed worktree: head is the pinned commit, its parent
  `c67d7521`, and that commit's parent `8c825237`.
- `git status --porcelain`: empty before dispatch and after the worker
  returned.
- `git diff 8c825237 4a6da7be` over `rfcs/0044-agent-types.md`,
  `docs/engineering/rfcs/0044-agent-types-reference.md`,
  `docs/engineering/rfcs/0044-agent-types-test-plan.md` and
  `docs/engineering/rfcs/0044-agent-types-history.md`: prints nothing (run
  by the orchestrator).
- `git diff --stat 8c825237 4a6da7be`: eight files, namely the three Round 5
  reports, the three hand-edited files and the two derived files named in
  `REV-0044-02`.
- Read in full by the orchestrator: the ruled-edits diff, the author's
  ledger for the rulings, the Round 5 report of RFC-0044, the report
  template and the `#426` verification report of RFC-0005 as format
  precedent.
- Orchestrator checks on disk of worker claims:
  `docs/engineering/rfcs/0044-agent-types-reference.md:193-214`
  (`REF-0044-03`, read in full);
  `docs/engineering/rfcs/0044-agent-types-test-plan.md:9-26` (preamble and
  cases 01a to 03); the lines of `rfcs/0044-agent-types.md` that hold
  `D2f16-002` and `D2f16-046` (`:80`, `:81`, `:149`, `:158`);
  `docs/decisions.md:494`, `:516` and `:522`; and the rows `TC-0005-22`,
  `25`, `40` and `55` with control (7) of
  `docs/engineering/rfcs/0005-agent-harness-test-plan.md` (`:43`, `:46`,
  `:61`, `:76`).
- Worker transcript: one worker, zero compactions, zero file-write tool
  calls and zero git mutations.
- Not read by the worker: `rfcs/0044-agent-types.md:89-143` and `:279` to
  the end; `REF-0044-01`, `02`, `04` and `05`; the bodies of `TC-0005-22`,
  `25` and `40` beyond their requirement cells. None is text a ruled edit
  touches.
- Not run, by the scope of the review: Passes 0, 1, 3 and 4, a full read of
  RFC-0044, `npm run agents:sync` and `npm run governance:sync` in any
  mode, `npm run check:refs`, any test suite and `npm run check`.
- `npm run check:review` on this report: run after writing; the calling
  session owns `git add`, `commit` and `push` (`D8efc-002`).
