# RFC-0005 Review: Agent harness (v1.36)

- Review of: [RFC-0005](../../../../rfcs/0005-agent-harness.md)
- Normative status: Non-normative review record (requirements live exclusively
  in RFC-0005)

## REV-0005-01: Round summary and verdict

```text
VERDICT: pass
TARGET: rfcs/0005-agent-harness.md (v1.36, #528), commit range e7df09c3..737b6c7e, pinned 737b6c7e4464d4f22533e693f0e95f5043506ff8a74269d031bf54aa7654d648
ROUND: 4
PASSES: 0, 1, 2, 3, 4
SUBAGENTS: 5 dispatched, 5 completed
OBJECTIONS: 0
CORRECTIONS: 0
RISKS: 13 (13 resolved, 0 unresolved)
RECOMMENDATIONS: 7 (7 resolved, 0 unresolved)
UNRESOLVED-FEEDBACK: 0
DISPOSITION-LEDGER: complete
BLOCKING: none
EVIDENCE: pinned commit 737b6c7e4464d4f22533e693f0e95f5043506ff8a74269d031bf54aa7654d648 (base e7df09c3); no history rewrite since Round 2, and the Round 3 pin 3223091b is an ancestor of this pin; delta 603da0e9..737b6c7e read by the orchestrator and by every pass (rfcs/0005-agent-harness.md row S10, docs/plans/528-soft-budgets.md; the one changed line of rfcs/0040-governance-lifecycle.md left to the sibling review); rfcs/0005-agent-harness.md lines 22 to 66, 1738 and 1740; docs/plans/528-soft-budgets.md in full; docs/decisions.md rows D2f16-034, D2f16-044 and D2f16-048 at e7df09c3 and at the pin, rows D1062-002 to 004 at 9ae8974d and at the pin, D2f16-036; docs/engineering/context-profiles.md and docs/engineering/rfc-index.json in the delta; the Round 3 report and the author's Disposition Ledger after Round 3; git merge-base --is-ancestor e7df09c3 origin/main, e7df09c3 737b6c7e and 9ae8974d origin/main (each exit 0); npm run check:refs on rfcs/0005-agent-harness.md and docs/plans/528-soft-budgets.md (0 blocking); npm run check:review on this report
REPORT: docs/engineering/reviews/rfcs/0005-agent-harness-review-v1.36-2027-01-01-05-08.md, docs/engineering/reviews/rfcs/0040-governance-lifecycle-review-v1.12-2027-01-01-05-08.md
```

The one ID open after Round 3, `R3-RISK-01`, is closed as fixed. No
blocking finding was raised. All 20 findings of Rounds 1 to 3 (2
corrections, 13 risks, 5 first-round and 2 second-round recommendations)
now have a verified disposition.

## REV-0005-02: Subagent dispatch and consolidation

- **Pinned commit:**
  `737b6c7e4464d4f22533e693f0e95f5043506ff8a74269d031bf54aa7654d648`, the
  branch head when every pass started and when this report was written.
  Base `e7df09c3`. No history was rewritten since Round 2: the Round 3 pin
  `3223091b` is an ancestor of this pin, and the commits since are
  `603da0e9` (the Round 3 reports) and `737b6c7e` (the author's delta).
- **Scope of the round:** `R3-RISK-01` and the delta `603da0e9..737b6c7e`.
  For RFC-0005 the delta changes the third cell of row S10 in the Sources
  table and two places in `docs/plans/528-soft-budgets.md` (the version
  note and the "Sources" line under "Deferred review findings"); the
  regenerated `docs/engineering/context-profiles.md` and
  `docs/engineering/rfc-index.json` follow the cell's 17 added characters.
- **Round rule (`D2f16-036`):** from Round 4 on only blocking findings are
  raised. Non-blocking points are listed below as notes for the writer,
  carry no finding ID and are not counted.
- **Dispatch:** five isolated read-only pass workers, five completed, no
  retry. Pass 0 ran first and returned no finding, then Passes 1 to 4 ran
  in parallel. Each worker received its own rubric, the open ID of its
  pass (Pass 0 alone had one) with its Round 3 text and ledger row, and
  the delta, and no other worker's output. Claude Code offers no
  `research` agent type, so the workers were general-purpose agents under
  read-only instructions, as the skill's runtime note states. No worker
  wrote a file.
- **Ledger checks returned:** 1 row checked (Pass 0), verified. Passes 1
  to 4 each confirmed that the delta leaves their Round 3 result
  unchanged.
- **Blocking candidates:** none from any pass.
- **Duplicates merged:** none to merge as findings. Four workers tested
  the S10 citation independently and agree.
- **Notes for the writer (no finding ID, not counted):**
  - `docs/plans/528-soft-budgets.md:132` writes "the `04-54` reports" for
    the two Round 3 report files, and the bullet sits under the lead-in
    that names the earlier `04-32` report. Both files exist at the pin and
    hold the ID; writing the two file names in full, or moving the bullet
    under its own lead-in, would match the neighbouring lines (Passes 1, 3
    and 4).
  - The delta reworded the plan's v1.1 note ("has step 2 commit the
    regenerated files"). The wording matches step 2, and it edits an
    earlier version note that the v1.2 note does not mention (Passes 0
    and 1).
  - The vendor-figure task for `REF-0005-12` has an owner and a moment
    ("with the code") and stands only under "Deferred review findings",
    outside the six numbered steps (Pass 4).
  - `e7df09c3` is a dependency update whose tree holds the two earlier
    decision rows; it is a snapshot that holds them and is not the commit
    that added them. Row S8 has the same character, so the form matches
    (Pass 0).
- **Routed to `doc-reviewer`:** no prose, wrapping or lint nit was raised.
- **Cross-pass trade-off:** none. The delta makes
  `rfcs/0005-agent-harness.md` 17 characters longer; the `code-agent`
  `harness` resolution stands at 354,993 of 360,000 characters, so it
  keeps 5,007 characters of room.

## REV-0005-03: Consolidated findings

None.

### Pass 0: specification precision, evidence and EARS verifiability

None. `R3-RISK-01` is closed: the author took option (a) of its resolution
condition. Row S10 (`rfcs/0005-agent-harness.md:1740`) cites `e7df09c3`
plus `D2f16-048`, the form of row S8 (line 1738). `e7df09c3` is an ancestor
of `origin/main` and of the pin; `docs/decisions.md` at that commit holds
rows `D2f16-034` and `D2f16-044` and no row `D2f16-048`, and the pin holds
all three, so "a commit on `main` plus the row it lacks" is true as
written. Row S8 was tested the same way: `9ae8974d` is an ancestor of
`origin/main` and holds none of `D1062-002` to `004`. The plan line
(`docs/plans/528-soft-budgets.md:129-132`) no longer holds the step that
could not be performed; its remaining step has an owner and a moment.
Checked clean: every `D*`, `REF-*` and report citation in the changed plan
lines resolves at the pin; the RFC diff is one cell.

### Pass 1: problem framing, scope, UX and alternatives

None. The Round 3 result stands: the deferred line for `R2-REC-02` is at
`docs/plans/528-soft-budgets.md:126-128`, outside the delta; the
`Versions:` block is untouched and holds three inline entries (v1.36,
v1.35, v1.34); the delta adds no goal and no scope.

### Pass 2: architecture, data model, interfaces and bounded paths

None. The Round 3 result stands: the deferred line for `R2-RISK-01` is at
`docs/plans/528-soft-budgets.md:124-125`; the delta touches no requirement
row, interface description, test-plan case or reference supplement; the
file is 174,632 bytes at `603da0e9` and 174,649 at the pin, inside the
budget.

### Pass 3: security, hostile input, privacy and forensic integrity

None. Pass 3 kept no finding in Rounds 1 to 3 and raises none. The delta
is ASCII, holds no local path, personal address, machine name,
session-relative label or transcript text, cites a public commit of
`main`, and adds no network access, dependency or write to Git state.

### Pass 4: operability, rollout, migration and verification

None. The Round 3 result stands: the owner sentence is at
`docs/plans/528-soft-budgets.md:34-36`, and "the owner of the sequence" in
the changed line refers to it, so no step is without an owner. The
citation survives a replay of the branch onto a later `main` and the
squash merge, because the cited commit is already in the history of
`main`. `npm run check:refs` on the RFC and the plan reports 0 blocking
findings and 12 warnings, none on a line the delta changed.

## REV-0005-04: Disposition Ledger

The author's ledger after Round 3 answers the one open ID within its
allowed dispositions and holds no local path, address or transcript text.
The row was verified on disk at the pinned commit; `737b6c7e` is its delta
commit. The rows for the 22 ledger entries closed in Rounds 2 and 3 are
carried forward from the Round 3 report.

| ID | Code | Disposition | Evidence |
| --- | --- | --- | --- |
| `R3-RISK-01` | `RISK` | `Fixed`: verified | `737b6c7e`; `rfcs/0005-agent-harness.md:1740` cites `e7df09c3` plus `D2f16-048`, the form of row S8 at line 1738; `git merge-base --is-ancestor e7df09c3 origin/main` exits 0; `docs/decisions.md` at `e7df09c3` holds `D2f16-034` and `D2f16-044`, and the pin adds `D2f16-048`; `docs/plans/528-soft-budgets.md:129-132` holds no replacement step; no text added to the RFC beyond the cell. Option (a) of the resolution condition |
| `R2-COR-01` | `COR` | `Fixed`: verified in Round 3; the cell it fixed now cites a commit on `main` | `rfcs/0005-agent-harness.md:1740`; `e7df09c3` is an ancestor of the pin |
| `R1-RISK-11` | `RISK` | `Fixed`: verified in Round 3 | `docs/plans/528-soft-budgets.md:34-36` |
| `R2-RISK-01` | `RISK` | `Deferred`: verified in Round 3 | `docs/plans/528-soft-budgets.md:124-125`, `#528` |
| `R2-REC-01` | `REC` | `Answered`: verified in Round 3 | test plan line 80; `rfcs/0005-agent-harness.md:249` |
| `R2-REC-02` | `REC` | `Deferred`: verified in Round 3 | `docs/plans/528-soft-budgets.md:126-128`, `#528` |
| `R1-COR-01` | `COR` | `Fixed`: verified in Round 2 | `rfcs/0005-agent-harness.md:249`; test plan line 80, controls (3) and (4) |
| `R1-COR-02` | `COR` | `Fixed`: verified in Round 2 | `docs/engineering/rfcs/0005-agent-harness-reference.md:653` |
| `R1-RISK-01` | `RISK` | `Fixed`: verified in Round 2 | `rfcs/README.md:124` |
| `R1-RISK-02` | `RISK` | `Fixed` (a, b, d) and `Deferred` (c, e, f): verified in Round 2 | test plan lines 79 and 81; `docs/plans/528-soft-budgets.md:109-111`, `#528` |
| `R1-REC-01` | `REC` | `Fixed`: verified in Round 2 | `rfcs/0005-agent-harness.md:250` |
| `R1-REC-02` | `REC` | `Fixed`: verified in Round 2 | `rfcs/0005-agent-harness.md:28-29` |
| `R1-RISK-03` | `RISK` | `Fixed`: verified in Round 2 | `rfcs/0005-agent-harness.md:248`; test plan line 79, control (1) |
| `R1-RISK-04` | `RISK` | `Fixed`: verified in Round 2 | `rfcs/0005-agent-harness.md:794` and `:819` |
| `R1-RISK-05` | `RISK` | `Fixed`: verified in Round 2 | `rfcs/0005-agent-harness.md:248`; test plan line 79, control (1) |
| `R1-REC-03` | `REC` | `Fixed`: verified in Round 2 | `rfcs/0005-agent-harness.md:248` |
| `R1-RISK-06` | `RISK` | `Fixed`: verified in Round 2 | `rfcs/0005-agent-harness.md:1548-1549` |
| `R1-RISK-07` | `RISK` | `Fixed` (wording) and `Deferred` (isolation of the call): verified in Round 2 | `rfcs/0005-agent-harness.md:249`; `docs/plans/528-soft-budgets.md:112-114`, `#528` |
| `R1-RISK-08` | `RISK` | `Fixed`: verified in Round 2 | `rfcs/0005-agent-harness.md:249` |
| `R1-RISK-09` | `RISK` | `Fixed`: verified in Round 2 | `rfcs/0005-agent-harness.md:730-732`; reference supplement lines 658 to 660 |
| `R1-RISK-10` | `RISK` | `Deferred`: verified in Round 2 | `docs/plans/528-soft-budgets.md:115-116`, `#528` |
| `R1-REC-04` | `REC` | `Deferred`: verified in Round 2 | `docs/plans/528-soft-budgets.md:117-118`, `#528` |
| `R1-REC-05` | `REC` | `Deferred`: verified in Round 2 | `docs/plans/528-soft-budgets.md:119-120`, `#528` |

Open after this round: none. The open total fell from 18 after Round 1 to
5 after Round 2, 1 after Round 3 and 0 now, so the deadlock conditions do
not apply. `R3-RISK-01` closed in the round after its origin. The plan
line numbers above are those at this pin, where the version note is two
lines longer than at the Round 3 pin.

## REV-0005-05: Verification evidence

- Pinned commit confirmed with `git rev-parse`:
  `737b6c7e4464d4f22533e693f0e95f5043506ff8a74269d031bf54aa7654d648`; the
  branch head equalled it when the passes started and when this report
  was written.
- The orchestrator read the delta `603da0e9..737b6c7e`, the whole of
  `docs/plans/528-soft-budgets.md` at the pin, the Round 3 report and the
  author's ledger after Round 3.
- Run by the orchestrator: `git merge-base --is-ancestor e7df09c3
  origin/main` (exit 0, against the local ref, not fetched in this run);
  the same test against `737b6c7e` (exit 0); a search of
  `docs/decisions.md` for the rows `D2f16-034`, `D2f16-044` and
  `D2f16-048`, which finds the first two at `e7df09c3` and all three at
  the pin; the text of row `D2f16-048` at the pin, which holds the soft
  treatment of profile budgets and summary caps that the RFC relies on;
  rows S8 to S10 at `rfcs/0005-agent-harness.md:1738-1740`.
- Spot checks of worker evidence, each reopened on disk by the
  orchestrator: `git merge-base --is-ancestor 9ae8974d origin/main`
  (exit 0) and the absence of rows `D1062-002` to `004` at `9ae8974d`
  against their presence at the pin; `git diff --stat 603da0e9..737b6c7e`
  (5 files, 18 insertions, 15 deletions); the plan lines 34 to 36 and 124
  to 132. One clean claim was also reopened: the three inline `Versions:`
  entries at lines 24, 33 and 57.
- Pass 4 ran `npm run check:refs` on `rfcs/0005-agent-harness.md` and
  `docs/plans/528-soft-budgets.md`: 0 blocking findings, 12 warnings, all
  on lines the delta did not change.
- `git status --short` printed nothing at dispatch and nothing after the
  pass workers; no pass worker wrote a file, and this report is the only
  file this review writes.
- `npm run check:review` on this report: result recorded in the hand-back
  to the calling session, which validates, commits and pushes the report.
- Not run: `npm run check`, tests and `npm run audit:refs`, which the
  calling session reports as failing on the branch until the code phase of
  `#528`.
