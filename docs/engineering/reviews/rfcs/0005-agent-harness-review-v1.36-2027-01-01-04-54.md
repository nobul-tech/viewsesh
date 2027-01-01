# RFC-0005 Review: Agent harness (v1.36)

- Review of: [RFC-0005](../../../../rfcs/0005-agent-harness.md)
- Normative status: Non-normative review record (requirements live exclusively
  in RFC-0005)

## REV-0005-01: Round summary and verdict

```text
VERDICT: fail
TARGET: rfcs/0005-agent-harness.md (v1.36, #528), commit range e7df09c3..3223091b, pinned 3223091bce28f64ecae6557d2c3aae6ea3ad016392bc4c23cc4077ce5894eccf
ROUND: 3
PASSES: 0, 1, 2, 3, 4
SUBAGENTS: 5 dispatched, 5 completed
OBJECTIONS: 0
CORRECTIONS: 0
RISKS: 13 (12 resolved, 1 unresolved)
RECOMMENDATIONS: 7 (7 resolved, 0 unresolved)
UNRESOLVED-FEEDBACK: 1
DISPOSITION-LEDGER: complete
BLOCKING: none
EVIDENCE: pinned commit 3223091bce28f64ecae6557d2c3aae6ea3ad016392bc4c23cc4077ce5894eccf (base e7df09c3); no history rewrite since Round 2, whose pin 919c1446 is an ancestor of this pin; delta 7acca314..3223091b read by the orchestrator and by every pass (rfcs/0005-agent-harness.md row S10, docs/plans/528-soft-budgets.md; the one changed line of rfcs/0040-governance-lifecycle.md left to the sibling review); rfcs/0005-agent-harness.md lines 249, 730 to 732, 1738 and 1740; docs/engineering/rfcs/0005-agent-harness-test-plan.md line 80; docs/engineering/rfcs/0005-agent-harness-rollout.md lines 306 to 310; docs/plans/528-soft-budgets.md in full; docs/decisions.md rows D2f16-034, D2f16-036, D2f16-044, D2f16-048 at the pin and on origin/main; the Round 2 report and the author's Disposition Ledger after Round 2; git merge-base --is-ancestor d3833396 3223091b (exit 0) and d3833396 origin/main (exit 1); git show --stat d3833396; npm run check:refs on rfcs/0005-agent-harness.md and docs/plans/528-soft-budgets.md (0 blocking); npm run check:review on this report
REPORT: docs/engineering/reviews/rfcs/0005-agent-harness-review-v1.36-2027-01-01-04-54.md, docs/engineering/reviews/rfcs/0040-governance-lifecycle-review-v1.12-2027-01-01-04-54.md
```

The five IDs open after Round 2 are closed. One new non-blocking finding,
`R3-RISK-01`, stands against a line the delta added to the plan; it needs a
disposition before a `pass`, and its resolution is a change in the plan
alone.

## REV-0005-02: Subagent dispatch and consolidation

- **Pinned commit:**
  `3223091bce28f64ecae6557d2c3aae6ea3ad016392bc4c23cc4077ce5894eccf`, the
  branch head when every pass started and ended. Base `e7df09c3`. No
  history was rewritten since Round 2: its pin `919c1446` is an ancestor of
  this pin, and the commits since are `7acca314` (the Round 2 reports) and
  `3223091b` (the author's delta).
- **Scope of the round:** the five IDs open after Round 2 and the delta
  `7acca314..3223091b`. For RFC-0005 the delta changes one cell of the
  Sources table (row S10) and `docs/plans/528-soft-budgets.md`.
- **Dispatch:** five isolated read-only pass workers, five completed, no
  retry. Pass 0 ran first; its result was localized, so Passes 1 to 4 ran
  in parallel. Each worker received its own rubric, the open IDs of its own
  pass with their Round 2 text and ledger rows, and the delta, and no other
  worker's output. Claude Code offers no `research` agent type, so the
  workers were general-purpose agents under read-only instructions, as the
  skill's runtime note states. No worker wrote a file.
- **Ledger checks returned:** 5 rows checked (Pass 0: 1, Pass 1: 1,
  Pass 2: 2, Pass 3: none of its own, Pass 4: 1). All 5 verified.
- **New candidates:** 3 raised by workers (Pass 0: 1, Pass 1: 1, Pass 4: 1).
  Consolidated to 1 new finding.
- **Duplicates merged:** Pass 0 (as a risk) and Pass 1 (as a
  recommendation) raised the same point on the plan's "Sources" line
  without seeing each other's output. It is `R3-RISK-01`, filed under
  Pass 0: if the line is not carried out, the defect that `R2-COR-01`
  closed returns on `main`, which is a risk to the RFC and not a choice
  between two compliant designs.
- **Dropped:**
  - A Pass 4 recommendation that the deferred line for `R2-REC-02` names
    no step of the plan that makes the edit ("the next edit of that
    sentence"). The resolution condition of `R2-REC-02` offered exactly
    this deferral, the deferred line for `R1-RISK-10` has the same form
    and was accepted in Round 2, and `D2f16-036` counts a finding sent to
    the issue as resolved feedback. The worker noted the precedent itself.
  - Observations that the plan's v1.1 note does not list every change of
    the delta, that the "Sources" line carries no finding ID and sits
    under the RFC-0005 heading while also naming RFC-0040, and that the
    owner sentence names the citation sweep twice. None changes an
    outcome.
  - A Pass 2 observation on the answer to `R2-REC-01`: for the two
    negative controls the test alters the file after generating it, so
    "committed" and "on disk" name the same bytes only if the test commits
    the alteration. `--check` reads the file on disk either way, so no
    outcome differs and the answer stands.
  - A Pass 2 observation that a `Since` value written on the branch names
    a branch commit after the squash merge. It predates the delta and the
    RFC states it (Alternatives: "`Since`, checked by form only, can name
    a commit absent from `main`").
  - No prose, wrapping or lint nit was raised; none is routed to
    `doc-reviewer`.
- **Known and not raised:** row S10 cites a commit of the branch, which
  stops resolving on `main` after the squash merge. The calling session
  recorded this as known before the round. `R3-RISK-01` is a different
  point: whether the step the plan records for it can be carried out as
  written.
- **Cross-pass trade-off:** none. Every resolution condition of this round
  lies outside `rfcs/0005-agent-harness.md`, so the `code-agent` `harness`
  resolution keeps its room.

## REV-0005-03: Consolidated findings

### Pass 0: specification precision, evidence and EARS verifiability

```text
[R3-RISK-01] Pass 0 | docs/plans/528-soft-budgets.md:127-129 ("Deferred review findings", the "Sources" line) | Authority: REQ-DOC-001 to 012, P8, P25, D2f16-036
Finding: The line the delta added to carry the follow-up of R2-COR-01 commits the pull request to replace the branch commit in row S10 "with a commit on `main`". No commit on main holds the row D2f16-048 until this pull request is squash-merged, and a pull request cannot cite its own squash commit in its own content. As written the step names no commit and no moment at which it can be done, so its owner cannot carry it out or show it done; if it is skipped, row S10 on main cites a commit outside the history of main, which is the defect R2-COR-01 closed on the branch. This is not the known point that a branch commit stops resolving after the squash; it is that the recorded remedy cannot be performed as worded.
Evidence: docs/plans/528-soft-budgets.md:127-129 "- Sources: the pull request replaces the branch commit cited in row `S10` of RFC-0005, and in source `S5` of RFC-0040, with a commit on `main`, and `REF-0005-12` gains a dated vendor figure for the context window." docs/decisions.md on origin/main holds rows D2f16-034 and D2f16-044 and no row D2f16-048; `git merge-base --is-ancestor d3833396 origin/main` exits 1. rfcs/0005-agent-harness.md:1738 shows a form that can be performed before a merge: "| S8 | ... | `9ae8974d` plus `D1062-002` to `004` |", a commit on main plus the rows added after it.
Resolution condition: the plan line names a step its owner can perform and a reader can check, with no text added to rfcs/0005-agent-harness.md. Any one of: (a) the pull request cites a commit on main plus the row it lacks, in the form row S8 uses; (b) the decision row lands on main in its own commit first and the pull request cites that commit; (c) the first change after the squash merge cites the squash commit, with its owner named, checked with `git merge-base --is-ancestor`. Or the ledger records the risk as residual with an owner and a revisit trigger, or as deferred with a line that meets the same test.
```

`R2-COR-01` is closed: row S10 cites `d3833396`, an ancestor of the pin,
and that commit is the one that records `D2f16-048` (all three rows the
cell names are present in `docs/decisions.md` at that commit). Checked
clean: every `D*`, `REQ-*`, `REF-*`, issue and report-file citation in the
added plan lines resolves at the pin; the row keeps the table's
three-column form; the added deferred lines for `R2-RISK-01` and for the
RFC-0040 lookup state commitments a test can show.

### Pass 1: problem framing, scope, UX and alternatives

None. `R2-REC-02` is closed as deferred: its line stands under "Deferred
review findings" and names the sentence, the wording and the citation the
next edit adds, which is the third option of its resolution condition. The
sentence at `rfcs/0005-agent-harness.md:730-732` reads as Round 2 quoted
it, and the action above the bound stands at lines 699 to 701 and in
`REQ-HRN-173`. Checked clean: the added plan lines keep the scope of
`#528` and add no goal; the `Versions:` block is untouched and holds three
inline entries (v1.36, v1.35, v1.34); the delta adds no bulky text to the
RFC.

### Pass 2: architecture, data model, interfaces and bounded paths

None. `R2-RISK-01` is closed as deferred: the plan line matches the first
option of its resolution condition word for word, and no RFC text was
added. `R2-REC-01` is closed as answered: the author took the second
option of the resolution condition and gave a direct technical reason
(the requirement row governs what `--check` reads, and the case's word
describes how the test prepares its file in a throwaway repository).
Checked clean: the sentence added to step 2 of the plan (commit the
regenerated `governance-index.json` and `context-profiles.md` in the same
pull request) agrees with `REQ-HRN-295` and with the shared-helper
sentence before it; the deferred lines describe interface behavior
without contradicting a row.

### Pass 3: security, hostile input, privacy and forensic integrity

None. Pass 3 kept no finding in Round 1 or Round 2 and raises none on the
delta. Checked clean: the whole delta is ASCII, so it holds no hidden
bidirectional or zero-width character; the added lines hold no local
path, personal address, machine name, session-relative label or
transcript text, and "the session commander" names a role; an abbreviated
commit identifier of the branch discloses nothing private; the delta adds
no network access, dependency or write to Git state, and the deferred
lookup line narrows what the `HEAD` lookup reads.

### Pass 4: operability, rollout, migration and verification

None. `R1-RISK-11` is closed: the plan's "Sequence" opens with an owner
sentence that names the owner by role, covers every step and the citation
sweep, and gives the reporting line; the rollout bullet still points to
the plan. Checked clean: no step of the sequence names a different actor;
the sentence added to step 2 agrees with the rollback (one squash commit
holds the code and the generated files); `npm run check:refs` on the RFC
and the plan reports 0 blocking findings and 12 warnings, none on a line
the delta changed.

## REV-0005-04: Disposition Ledger

The author's ledger after Round 2 answers all five open IDs, each within
its allowed dispositions (`Deferred` for a `RISK` under `D2f16-036`), and
holds no local path, address or transcript text. Each row was verified on
disk at the pinned commit; `3223091b` is the delta commit of both `Fixed`
rows. The rows for the 17 IDs closed in Round 2 are carried forward from
the Round 2 report, with the plan's line numbers as they stand at this
pin.

| ID | Code | Disposition | Evidence |
| --- | --- | --- | --- |
| `R2-COR-01` | `COR` | `Fixed`: verified | `rfcs/0005-agent-harness.md:1740` cites `d3833396`; `git merge-base --is-ancestor d3833396 3223091b` exits 0; `git show --stat d3833396` shows the commit that records `D2f16-048` in `docs/decisions.md`; a replacement of the same length. The follow-up the plan records for it is `R3-RISK-01` |
| `R1-RISK-11` | `RISK` | `Fixed`: verified | `docs/plans/528-soft-budgets.md:32-34` "Owner: the agent the session commander assigns to the code of" `#528` "; it carries every step below and the citation sweep, and reports to the session commander."; rollout supplement lines 306 to 310 still point to the plan |
| `R2-RISK-01` | `RISK` | `Deferred`: verified | `docs/plans/528-soft-budgets.md:122-123` "the tests pin what a run writes for a row whose `Since` is `none` once `HEAD` names a commit", `#528`; every element of the first option of the resolution condition is met |
| `R2-REC-01` | `REC` | `Answered`: verified | The answer engages the finding directly and takes the second option of its resolution condition; test plan line 80 "inside throwaway git repositories"; `rfcs/0005-agent-harness.md:249` "compare the table on disk with the regenerated one" |
| `R2-REC-02` | `REC` | `Deferred`: verified | `docs/plans/528-soft-budgets.md:124-126`, `#528`; the third option of the resolution condition |
| `R1-COR-01` | `COR` | `Fixed`: verified in Round 2 | `rfcs/0005-agent-harness.md:249`; test plan line 80, controls (3) and (4) |
| `R1-COR-02` | `COR` | `Fixed`: verified in Round 2 | `docs/engineering/rfcs/0005-agent-harness-reference.md:653` |
| `R1-RISK-01` | `RISK` | `Fixed`: verified in Round 2 | `rfcs/README.md:124` |
| `R1-RISK-02` | `RISK` | `Fixed` (a, b, d) and `Deferred` (c, e, f): verified in Round 2 | test plan lines 79 and 81; `docs/plans/528-soft-budgets.md:107-109`, `#528` |
| `R1-REC-01` | `REC` | `Fixed`: verified in Round 2 | `rfcs/0005-agent-harness.md:250` |
| `R1-REC-02` | `REC` | `Fixed`: verified in Round 2 | `rfcs/0005-agent-harness.md:28-29` |
| `R1-RISK-03` | `RISK` | `Fixed`: verified in Round 2 | `rfcs/0005-agent-harness.md:248`; test plan line 79, control (1) |
| `R1-RISK-04` | `RISK` | `Fixed`: verified in Round 2 | `rfcs/0005-agent-harness.md:794` and `:819` |
| `R1-RISK-05` | `RISK` | `Fixed`: verified in Round 2 | `rfcs/0005-agent-harness.md:248`; test plan line 79, control (1) |
| `R1-REC-03` | `REC` | `Fixed`: verified in Round 2 | `rfcs/0005-agent-harness.md:248` |
| `R1-RISK-06` | `RISK` | `Fixed`: verified in Round 2 | `rfcs/0005-agent-harness.md:1548-1549` |
| `R1-RISK-07` | `RISK` | `Fixed` (wording) and `Deferred` (isolation of the call): verified in Round 2 | `rfcs/0005-agent-harness.md:249`; `docs/plans/528-soft-budgets.md:110-112`, `#528` |
| `R1-RISK-08` | `RISK` | `Fixed`: verified in Round 2; its leftover wording was `R2-REC-01`, now answered | `rfcs/0005-agent-harness.md:249` |
| `R1-RISK-09` | `RISK` | `Fixed`: verified in Round 2; its wording point was `R2-REC-02`, now deferred | `rfcs/0005-agent-harness.md:730-732`; reference supplement lines 658 to 660 |
| `R1-RISK-10` | `RISK` | `Deferred`: verified in Round 2 | `docs/plans/528-soft-budgets.md:113-114`, `#528` |
| `R1-REC-04` | `REC` | `Deferred`: verified in Round 2 | `docs/plans/528-soft-budgets.md:115-116`, `#528` |
| `R1-REC-05` | `REC` | `Deferred`: verified in Round 2 | `docs/plans/528-soft-budgets.md:117-118`, `#528` |

Open after this round: `R3-RISK-01`. The open total fell from 18 after
Round 1 to 5 after Round 2 and to 1 now, so the deadlock conditions do not
apply. `R1-RISK-11` closed in its second round after origin. Round 3 is
the last round in which a non-blocking finding is raised (`D2f16-036`);
the next run verifies the disposition of `R3-RISK-01` and raises blocking
findings only.

## REV-0005-05: Verification evidence

- Pinned commit confirmed with `git rev-parse`:
  `3223091bce28f64ecae6557d2c3aae6ea3ad016392bc4c23cc4077ce5894eccf`; the
  branch head equalled it when the passes started and when this report
  was written.
- The orchestrator read the delta `7acca314..3223091b`, the whole of
  `docs/plans/528-soft-budgets.md` at the pin, the Round 2 report and the
  author's ledger after Round 2.
- `git merge-base --is-ancestor d3833396 3223091b` exited 0.
  `git show --stat d3833396` shows the subject "docs(decisions): record
  D2f16-048 soft budgets and summary caps" and a change to
  `docs/decisions.md`.
- For `R3-RISK-01`, reopened by the orchestrator after two workers raised
  it: a count of the rows `D2f16-034`, `D2f16-044` and `D2f16-048` in
  `docs/decisions.md` on `origin/main` (the local ref, not fetched in this
  run) gives 2, and row S8 at `rfcs/0005-agent-harness.md:1738` reads as
  quoted in the finding.
- Spot checks of worker evidence, each reopened on disk by the
  orchestrator: `rfcs/0005-agent-harness.md` lines 730 to 732 and 1740;
  the rollout supplement lines 306 to 310; the four quoted phrases of test
  plan line 80; the plan lines 32 to 34 and 122 to 129. One clean claim
  was also reopened: the three inline `Versions:` entries. One worker
  candidate was dropped on a precedent the orchestrator confirmed in the
  Round 2 report (`R1-RISK-10`).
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
