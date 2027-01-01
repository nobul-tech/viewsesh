# RFC-0005 Review: Agent harness (v1.37)

- Review of: [RFC-0005](../../../../rfcs/0005-agent-harness.md)
- Normative status: Non-normative review record (requirements live exclusively
  in RFC-0005)

## REV-0005-01: Round summary and verdict

```text
VERDICT: pass
TARGET: rfcs/0005-agent-harness.md (v1.37, #528), commit range 735b0b41..deecdcf, pinned deecdcfce6b504c97c410efd3efede408e134f87209950107b0d8ecb3f394cb8
ROUND: 5
PASSES: 0, 1, 2, 3, 4
SUBAGENTS: 5 dispatched, 5 completed
OBJECTIONS: 0
CORRECTIONS: 0
RISKS: 0 (0 resolved, 0 unresolved)
RECOMMENDATIONS: 0 (0 resolved, 0 unresolved)
UNRESOLVED-FEEDBACK: 0
DISPOSITION-LEDGER: complete
BLOCKING: none
EVIDENCE: pinned commit deecdcfce6b504c97c410efd3efede408e134f87209950107b0d8ecb3f394cb8 (delta base 735b0b41, the Round 4 reports); delta 735b0b41..deecdcf on rfcs/0005-agent-harness.md, docs/engineering/rfcs/0005-agent-harness-reference.md, docs/engineering/rfcs/0005-agent-harness-history.md and the D2f16-048 row with the v1.94 note in docs/decisions.md; RFC-0005 lines 24-28, 63, 93-95, 241, 246-248, 660-670, 797, 821-857, 1058-1062, 1548-1552, 1743; REF-0005-12 row W; RFC-0014 REQ-HRN-152; tools/agent-sync/src/sync.ts and overflows.ts; tools/agent-sync/test/soft-budgets.test.ts; docs/engineering/rfcs/0005-agent-harness-test-plan.md TC-0005-59; docs/plans/528-soft-budgets.md "Deferred review findings"; Round 1 to 4 reports of v1.36; D2f16-036, D2f16-048, D7141-041, D1062-001; git show origin/main:docs/decisions.md (no D2f16-048 row); npm run check:refs on the RFC and its two changed supplements (0 blocking); npm run check:review on this report
REPORT: docs/engineering/reviews/rfcs/0000-rfc-process-review-v1.11-2027-01-01-07-36.md, docs/engineering/reviews/rfcs/0004-threat-model-review-v1.37-2027-01-01-07-36.md, docs/engineering/reviews/rfcs/0005-agent-harness-review-v1.37-2027-01-01-07-36.md, docs/engineering/reviews/rfcs/0014-harness-evaluation-review-v1.17-2027-01-01-07-36.md, docs/engineering/reviews/rfcs/0018-harness-claude-code-review-v1.4-2027-01-01-07-36.md, docs/engineering/reviews/rfcs/0040-governance-lifecycle-review-v1.13-2027-01-01-07-36.md, docs/engineering/reviews/rfcs/0041-github-issue-governance-review-v1.10-2027-01-01-07-36.md
```

Round 5 is the synchronized verification-only round of the `#528` pull
request. No blocking finding was raised. Every finding of Rounds 1 to 4
that the plan carried as deferred or remaining is either done on disk at
the pin or deferred to a named later edit.

## REV-0005-02: Subagent dispatch and consolidation

- **Pinned commit:**
  `deecdcfce6b504c97c410efd3efede408e134f87209950107b0d8ecb3f394cb8`, the
  branch head when the passes started and when this report was written.
  The delta base `735b0b41` holds the Round 4 reports and is an ancestor of
  the pin; no history was rewritten since Round 4.
- **Scope of the round:** the delta `735b0b41..deecdcf` on RFC-0005, its
  reference and history supplements, and the `D2f16-048` row in
  `docs/decisions.md`. The delta holds four changes: clause (4) of
  `D2f16-048` no longer lists the always-loaded text budget among the hard
  limits and says that budget keeps its figure and its failure clause,
  with the rationale cell and the v1.94 note adjusted; a sentence in
  "Context profiles" on who reads the overflow lines and when a standing
  `## Overflows` row is reviewed (`R1-REC-05`); the vendor's dated figure in
  `REF-0005-12` row `W`; and the v1.37 version bookkeeping. RFC-0005 took no
  citation token swap in this delta; its sweep landed before Round 4.
- **Round rule (`D2f16-036`):** only blocking findings are raised.
  Non-blocking points are listed below as notes, carry no ID and are not
  counted.
- **Dispatch:** five isolated read-only pass workers (Pass 0 to Pass 4),
  launched together, five completed, no retry. Each received the delta,
  its rubric, the instruction to read the whole sentence around every
  changed clause and every RFC-0005 sentence citing `D2f16-048`, and no
  other worker's output. Claude Code offers no `research` agent type, so
  the workers were general-purpose agents under read-only instructions, as
  the skill's runtime note states. No worker wrote a file.
- **Blocking candidates:** none from any pass.
- **Duplicates merged:** all five passes independently
  tested the always-loaded budget against the changed row and agree that
  it still fails `npm run agents:sync -- --check` and the deterministic
  evaluation: the row's failure clause, `REQ-HRN-289` (line 241),
  RFC-0014 `REQ-HRN-152` and `tools/agent-sync/src/sync.ts` all say so.
  Four passes tested the new "Context profiles" sentence against
  `REQ-HRN-294` and `REQ-HRN-295` and the code and agree it is true.
- **Judgment on `REQ-HRN-289`'s "soft budget" wording:** four passes noted
  that the row calls the 36,000-character budget a soft budget while it
  exits non-zero. The wording is on `origin/main` and outside the delta,
  and the delta removes the earlier clash with the row's old "stays hard"
  list rather than causing one, so it is not a `[late-catch]`.
- **Notes for the writer (no finding ID, not counted):**
  - `rfcs/0005-agent-harness.md:669` cites "the profile's owner named in
    `REQ-HRN-294`"; the row names that owner in its over-the-bound clause
    only. The role is right; "the profile's owner (`REQ-HRN-294`)" reads
    more plainly (Passes 2 and 4).
  - The same sentence brings a standing row back for review only when a
    change moves the subject's size; a row whose size never moves is not
    brought back (Pass 4).
  - The `D2f16-048` rationale cell now names harness truncation limits and
    the always-loaded budget but no longer the `session-context` cap,
    which clause (4) still lists as hard (Pass 1).
  - The v1.94 note's "blocking work only when required context overflows
    the model's context window" fits profile budgets; summary caps block
    nothing at all. It stays true as written (Pass 0).
  - The v1.37 entry names `#528` but no mission, as the branch rule
    `RFC-5` asks; the archived v1.34 entry is the precedent (Pass 1).
- **Routed to `doc-reviewer`:** no prose, wrapping or lint nit was raised.
- **Cross-pass trade-off:** none.

## REV-0005-03: Consolidated findings

None.

### Pass 0: specification precision, evidence and EARS verifiability

None. `REF-0005-12` row `W`
(`docs/engineering/rfcs/0005-agent-harness-reference.md:653`) is dated and
sourced and supports the 1,000,000-token value the bound relies on. No
`REQ-*` row changed, so "zero normative changes" in the v1.37 entry holds.
Every `D*` the delta cites is in `docs/decisions.md` at the pin.
`D2f16-048` is absent from `origin/main`, so the row edit touches no row
committed on `main` (`P25`).

### Pass 1: problem framing, scope, UX and alternatives

None. The changed row still carries out the commander's two rulings:
profile budgets and summary caps are soft and block only on a context
window overflow, and no figure was raised. The new sentence adds no goal,
obligation or actor beyond `REQ-HRN-294` to `296`. Three `Versions:`
entries stay inline (v1.37, v1.36, v1.35), and v1.34 moved word for word
to the history file with the pointer reading v1.0 to v1.34.

### Pass 2: architecture, data model, interfaces and bounded paths

None. `tools/agent-sync/src/overflows.ts` compares `Size`, `Limit` and
`Excess` in `--check` and reports a stale row, so a change that moves a
subject's size fails until the row is regenerated, as the new sentence
says; `Since` carries forward on regeneration. The bound
`(1,000,000 - 125,000) x 2 = 1,750,000` in `REF-0005-12` matches
`REQ-HRN-294` and the code.

### Pass 3: security, hostile input, privacy and forensic integrity

None. The added lines hold no local path, personal address, machine name,
new session-relative label or transcript text; the vendor URL and model
IDs are public. The delta adds no product network access, telemetry,
dependency or write to Git state. Clause (4) still keeps the
`session-context` cap, the 24,000-byte `.agents/rules/design-principles.md`
cap and the harness truncation limits hard, and RFC-0005 lines 842 to 857
state them truly.

### Pass 4: operability, rollout, migration and verification

None. The new sentence describes behaviour that `TC-0005-59` negative
control (2) already covers (a stale `Size`), and it adds no failure
clause, so no new negative control is needed (`REQ-GOV-029`). The delta
retires no protection. `npm run check:refs` on the RFC and its two changed
supplements reports 0 blocking findings and 13 warnings, all on lines the
delta did not change.

## REV-0005-04: Disposition Ledger

RFC-0005 had Rounds 1 to 4 in this pull request; Round 4 passed with no
open ID. This round audits the findings those reports carried as deferred
or remaining against `docs/plans/528-soft-budgets.md` "Deferred review
findings" (lines 193 to 227 at the pin). Each is done on disk or deferred
to a named later edit. Pass 4 produced the audit and the orchestrator
reopened the cited tests and code.

| ID | Code | Disposition | Evidence |
| --- | --- | --- | --- |
| `R1-RISK-02` (c, e, f) | `RISK` | `Fixed`: done, verified | `tools/agent-sync/test/soft-budgets.test.ts:841` (rows in byte order of `Subject`), `:550` (resolution `Subject` with parentheses), `:406-410` (a failing trial prints its seed); plan lines 201 to 203 |
| `R1-RISK-07` (isolation) | `RISK` | `Fixed`: done, verified | `tools/agent-sync/src/sync.ts` `Since` lookup removes inherited `GIT_*`; `soft-budgets.test.ts:819` (inherited `GIT_DIR`); plan lines 204 to 206 |
| `R1-RISK-10` | `RISK` | `Deferred`: verified | plan lines 207 to 208, the next successor of `REQ-HRN-173` drops the 405,000-character figure, `#528` |
| `R1-REC-04` | `REC` | `Fixed`: done, verified | `soft-budgets.test.ts:497-505` (negative `Room`); plan lines 209 to 210 |
| `R1-REC-05` | `REC` | `Fixed`: done, verified | `rfcs/0005-agent-harness.md:666-670` (this delta, `aa1f4a17`); plan lines 211 to 212 |
| `R2-RISK-01` | `RISK` | `Fixed`: done, verified | `soft-budgets.test.ts:662-666` (a `none` carried forward once `HEAD` names a commit); plan lines 216 to 217 |
| Row-order note (`04-32` report) | none | `Deferred`: verified | plan lines 218 to 220, the next amendment of the row after `#528` states the byte order; behaviour already tested at `soft-budgets.test.ts:841` |
| `R2-REC-02` | `REC` | `Deferred`: verified | plan lines 221 to 223, the next edit of that sentence cites `REQ-HRN-173` |
| `R3-RISK-01` and Sources | `RISK` | `Fixed`: done, verified | `docs/engineering/rfcs/0005-agent-harness-reference.md:653` (vendor figure, dated, with URL); `rfcs/0005-agent-harness.md:1743` row S10 |

Every other ID of Rounds 1 to 4 was closed as verified in the Round 4
report and is carried forward unchanged. Open after this round: none.

## REV-0005-05: Verification evidence

- Pinned commit confirmed with `git rev-parse HEAD`:
  `deecdcfce6b504c97c410efd3efede408e134f87209950107b0d8ecb3f394cb8`.
- The orchestrator read the delta with
  `git diff 735b0b41..deecdcf` over the four files, RFC-0005 lines 88 to
  97, 650 to 679 and 785 to 859, the Round 4 report and the plan's
  "Deferred review findings".
- Spot checks of worker evidence, reopened by the orchestrator:
  `tools/agent-sync/src/overflows.ts:117` (stale-row error in `--check`);
  `tools/agent-sync/src/sync.ts:21` (36,000-character always-loaded
  budget); `soft-budgets.test.ts` lines 550, 666, 819 and 841.
- `git status --porcelain` at dispatch printed nothing; after the passes
  it listed only the sibling reports of this round. No pass worker wrote a
  file, and this report is the only file this review writes.
- Run by Pass 4: `npm run check:refs` on `rfcs/0005-agent-harness.md` and
  its reference and history supplements (exit 0, 0 blocking, 13 warnings
  on unchanged lines); `npm run --silent rfc -- 14 --req REQ-HRN-152`.
- Run by Pass 0: `git show origin/main:docs/decisions.md`, which holds no
  `D2f16-048` row.
- Not run: `npm run check` and tests, left to the calling session.
- `npm run check:review` on this report: result recorded in the hand-back
  to the calling session, which validates, commits and pushes the report.
