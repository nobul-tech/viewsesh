# RFC-0005 Review: Agent harness (v1.36)

- Review of: [RFC-0005](../../../../rfcs/0005-agent-harness.md)
- Normative status: Non-normative review record (requirements live exclusively
  in RFC-0005)

## REV-0005-01: Round summary and verdict

```text
VERDICT: fail
TARGET: rfcs/0005-agent-harness.md (v1.36, #528), commit range e7df09c3..919c1446, pinned 919c1446b0287e3718004e1f5fae636dba921ac0f8da588f475d4d23a027f7a9
ROUND: 2
PASSES: 0, 1, 2, 3, 4
SUBAGENTS: 5 dispatched, 5 completed
OBJECTIONS: 0
CORRECTIONS: 1
RISKS: 12 (10 resolved, 2 unresolved)
RECOMMENDATIONS: 7 (5 resolved, 2 unresolved)
UNRESOLVED-FEEDBACK: 4
DISPOSITION-LEDGER: complete
BLOCKING: R2-COR-01 the Sources row S10 of rfcs/0005-agent-harness.md cites commit ab530f45, which the branch replay left outside the history of the reviewed head; the replayed commit is d3833396
EVIDENCE: pinned commit 919c1446b0287e3718004e1f5fae636dba921ac0f8da588f475d4d23a027f7a9 (base e7df09c37f1f28e916a02ac9314d0639af665da3307c292a1bd9f0e013486c04); history rewrite disclosed: the branch was replayed onto the base after Round 1 (D2f16-040), the Round 1 pin 083b6165 became 52f9714f with an empty diff for the five reviewed files, and 39bb13fb, e14033f9 and 919c1446 are deltas on top; full diff e7df09c3..919c1446 re-read for rfcs/0005-agent-harness.md, docs/engineering/rfcs/0005-agent-harness-reference.md (REF-0005-07, REF-0005-12), docs/engineering/rfcs/0005-agent-harness-rollout.md, docs/engineering/rfcs/0005-agent-harness-test-plan.md (TC-0005-58 to 60) and rfcs/README.md; delta 39bb13fb..e14033f9 read by every pass; docs/plans/528-soft-budgets.md (Deferred review findings); docs/decisions.md rows D2f16-048, D2f16-034, D2f16-044, D2f16-036, D2f16-040, D2432-003, D40ff-008, D1062-001; docs/engineering/context-profiles.md line 216; tools/agent-sync/src/sync.ts read as evidence of the existing interface; rfcs/0040-governance-lifecycle.md line 211 and its test plan lines 29 and 70; the Round 1 report and the author's Disposition Ledger; issue #528 as pinned text; git merge-base --is-ancestor for ab530f45 (exit 1) and d3833396 (exit 0); npm run check:refs on the five files (0 blocking); npm run check:review on this report
REPORT: docs/engineering/reviews/rfcs/0005-agent-harness-review-v1.36-2027-01-01-04-32.md, docs/engineering/reviews/rfcs/0040-governance-lifecycle-review-v1.12-2027-01-01-04-32.md
```

## REV-0005-02: Subagent dispatch and consolidation

- **Pinned commit:**
  `919c1446b0287e3718004e1f5fae636dba921ac0f8da588f475d4d23a027f7a9`, the
  branch head when every pass ran. Base `e7df09c3`.
- **History rewrite since Round 1:** the branch was replayed onto the base
  (`D2f16-040`). The Round 1 pin `083b6165` became `52f9714f`; a diff of
  the two over the RFC, its three supplements and `rfcs/README.md` is
  empty, so Round 1 reviewed the same text. The commits since are deltas:
  `39bb13fb` (wording of `D2f16-048`), `e14033f9` (the Round 1 fixes) and
  `919c1446` (`docs/plans/528-soft-budgets.md`). As the skill requires
  after a rewrite, the orchestrator re-read the full diff
  `e7df09c3..919c1446` for the five files before consolidating. That read
  found `R2-COR-01`; Pass 0 found it independently.
- **Dispatch:** five isolated read-only pass workers, five completed, no
  retry. Pass 0 ran first; its findings were localized, so Passes 1 to 4
  ran in parallel. Each worker received its own rubric, the Round 1
  findings of its own pass, the author's ledger rows for them and the
  delta, and no other worker's output. Claude Code offers no `research`
  agent type, so the workers were general-purpose agents under read-only
  instructions, as the skill's runtime note states. No worker wrote a
  file.
- **Ledger checks returned:** 18 rows checked (Pass 0: 6, Pass 1: 4,
  Pass 2: 6, Pass 3: none of its own, Pass 4: 2). 17 verified; 1 verified
  in part (`R1-RISK-11`).
- **New candidates:** 6 raised by workers (Pass 0: 2, Pass 1: 1, Pass 2: 2,
  Pass 4: 1), with 7 further observations left unraised by them.
  Consolidated to 4 new findings.
- **Classification changes during consolidation:**
  - The test-plan words "committed" against the row's "on disk" came in as
    a correction from Pass 2, while Passes 0, 3 and 4 saw the same words
    and judged them equal in a throwaway repository. It is `R2-REC-01`: no
    test outcome differs, and the edit is three same-length phrases in a
    supplement.
  - The "stays selected up to the bound" sentence came in as a risk from
    Pass 1 and is `R2-REC-02`: the action above the bound stands 30 lines
    earlier in the same section and in `REQ-HRN-173`, and the wording
    follows the example Round 1 gave, less its `REQ-HRN-173` pointer.
- **Dropped:**
  - A risk on the rewritten `W` cell of `REF-0005-12` (its measurement
    shows a window above 240,000 tokens, and 1,000,000 rests on the
    commander's dated count). The cell meets the Round 1 condition by
    naming the model, the date and the limit of what was observed; the
    supplement calls the inputs estimates; and the RFC already records the
    consequence with an owner and a trigger (Alternatives: "Reversal
    trigger (owner: session commander): an agent reports truncated
    required context for a profile within the bound"). A second finding
    would ask for a disposition the text already holds.
  - A correction that `TC-0005-58` control (1) asserts "write no file"
    while the row says only "exit 1 and print". Round 1 placed those words
    in the case as the closing condition of `R1-RISK-02` part (a); they
    contradict no clause of the row, and case detail belongs in the test
    plan (`REQ-GOV-029`).
  - A claim that the plan's stale-citation list misses
    `rfcs/0040-governance-lifecycle.md` and its test plan. The three
    citations there (line 211; test plan lines 29 and 70) stand in cells
    that begin "Superseded by REQ-GOV-079 (v1.12)", which stay as written.
  - Observations that "the profile's owner" has no definition in RFC-0005
    (the words are those of `D2f16-048`, as Round 1 asked), that
    `TC-0005-59` no longer names the "outside a git checkout" case (the
    new words cover it), and that the v1.36 entry does not list the two
    deleted "soft" words.
  - No prose, wrapping or lint nit was raised; none is routed to
    `doc-reviewer`.
- **Deferred dispositions:** `D2f16-036` counts a finding sent to an issue
  as resolved feedback. Each `Deferred` row or part was checked against
  "Deferred review findings" in `docs/plans/528-soft-budgets.md` (lines 98
  to 111), which holds all five items for `#528`.
- **Cross-pass trade-off:** the `code-agent` `harness` resolution has
  5,024 characters of room and the RFC's own revisit trigger sits at
  5,000. Every open resolution condition below is a same-length
  replacement, a change in a supplement or in the plan, or a deferral.
- **Known state, not raised:** `npm run audit:refs` fails repo-wide and
  one environment test named for superseded `REQ-GOV-093` fails until the
  code phase of `#528`; the generators still enforce the hard limits until
  that code lands.

## REV-0005-03: Consolidated findings

### Pass 0: specification precision, evidence and EARS verifiability

```text
[R2-COR-01] Pass 0 | rfcs/0005-agent-harness.md:1740 (Sources, row S10) | Authority: REQ-DOC-001 to 012, P25, P8
Finding: [late-catch] The commit the amendment cites as the source of its three decision rows is no longer in the history of the reviewed head. The branch replay gave that commit a new identifier, and the cited one is on no branch, so the citation cannot be followed from the branch or from the pull request. The text is unchanged since Round 1; the replay exposed it.
Evidence: rfcs/0005-agent-harness.md:1740 "| S10 | `docs/decisions.md` (`D2f16-034`, `D2f16-044`, `D2f16-048`) and issue `#528` | `ab530f45` |". `git merge-base --is-ancestor ab530f45 919c1446` exits 1 and `git branch -a --contains ab530f45` prints nothing. The commit with the same subject ("docs(decisions): record D2f16-048 soft budgets and summary caps") in the branch history is d3833396, for which the ancestor test exits 0. Row S9 cites 3daf5793, a commit on main.
Resolution condition: the S10 cell names a commit that is an ancestor of the reviewed head (d3833396 today, a replacement of the same length), checked again after any later replay. rfcs/0040-governance-lifecycle.md:1033 cites the same identifier and is the sibling review's to judge.
```

All six Round 1 findings of this pass are closed (see `REV-0005-04`). After
the fix, `REQ-HRN-295` and `TC-0005-59` give two isolated test authors the
same tests for an empty and for a malformed `Since`: neither is "a valid
one", so the directed rerun writes the cell anew and `--check` then passes.
Every `D*` ID in the added lines has a row in `docs/decisions.md` at the
pin.

### Pass 1: problem framing, scope, UX and alternatives

```text
[R2-REC-02] Pass 1 | rfcs/0005-agent-harness.md:730-732 ("Context profiles", changed sentence) | Authority: D2432-003, D2f16-048, REQ-HRN-173
Finding: [ambiguity] The changed sentence bounds the selection without naming what happens at the bound. "stays selected up to the bound" can be read as: above the bound, what the brief names is no longer selected. D2432-003, cited in the same sentence, keeps the selection and has the agent report the gap and obtain capacity. The generator does not count `{brief}`, `{named}`, `{diff}` or `{file}` files, so this sentence is the delegating agent's instruction for them.
Evidence: rfcs/0005-agent-harness.md:730-732 "what the brief names stays selected up to the bound of `REF-0005-12` (`D2432-003`, `D2f16-048`)". The action stands at rfcs/0005-agent-harness.md:699-701 "when a demonstrated physical constraint prevents loading the full set, the agent reports the impact, recommends a resolution and requests direction before proceeding" and in REQ-HRN-173. The Round 1 example for this sentence ended "(`REF-0005-12`, `REQ-HRN-173`)".
Resolution condition: the citation list of the sentence gains `REQ-HRN-173` (15 characters, paid for by cutting "`(W - B) x r`, " from REQ-HRN-294, which REF-0005-12 holds), or the ledger answers why the sentence stands, or the item joins "Deferred review findings" in docs/plans/528-soft-budgets.md.
```

All four Round 1 findings of this pass are closed. The failure clause of
`REQ-HRN-294` now gives the two actions and the actor of `D2f16-048`; the
word "soft" in text the amendment added or changed names only the profile
budgets and the research summary cap; the three inline `Versions:` entries
are v1.36, v1.35 and v1.34.

### Pass 2: architecture, data model, interfaces and bounded paths

```text
[R2-RISK-01] Pass 2 | rfcs/0005-agent-harness.md:249 (REQ-HRN-295, "carry a valid one forward") with docs/engineering/rfcs/0005-agent-harness-test-plan.md:80 (TC-0005-59) | Authority: D2f16-048 clause (2), REQ-GOV-029
Finding: [ambiguity] The carry-forward clause the fix added does not say whether `none` is "a valid one". The row's only definition of a valid value is what --check accepts, which includes `none`; on that reading a row first written before any commit keeps `none` for the life of the overflow and never records the commit since which the subject has been over. On the other reading the next run writes the current HEAD. --check passes either way and no case covers a run that follows a `none`, so two implementations can differ unseen.
Evidence: rfcs/0005-agent-harness.md:249 "or `none` when `HEAD` names no commit, later runs carry a valid one forward unchanged and otherwise write it anew while the subject stays over" and "which it shall accept as `none` or 12 lowercase hexadecimal characters". test-plan.md:80 "a run after a further commit keeps that `Since`" is stated for a hexadecimal value only. docs/decisions.md:509 "the commit since which it has been over".
Resolution condition: one line under "Deferred review findings" in docs/plans/528-soft-budgets.md says that the tests of #528 pin what a run writes for a row whose `Since` is `none` once HEAD names a commit; or TC-0005-59 gains that case in a few words. No RFC text is added.

[R2-REC-01] Pass 2 | docs/engineering/rfcs/0005-agent-harness-test-plan.md:80 (TC-0005-59) | Authority: REQ-HRN-295, REQ-GOV-029
Finding: The fix of R1-RISK-08 changed the row to "the table on disk" and left its case on the old word in three places, so row and case name the input of one comparison differently. In the case's throwaway repositories the two are the same file, so no outcome differs today.
Evidence: rfcs/0005-agent-harness.md:249 "shall compare the table on disk with the regenerated one". test-plan.md:80 "`--check` passes when a committed `Since` is a valid value", "deleted from the committed file" and "a committed `Size` that differs from the regenerated one". tools/agent-sync/src/sync.ts:2284-2285 compares the working-tree file.
Resolution condition: the three phrases take on-disk wording of about the same length (for example "a `Since` on disk", "deleted from the file on disk", "a `Size` on disk"), a change in the supplement alone; or the ledger answers that "committed" describes how the test prepares the file.
```

Five of the six Round 1 findings of this pass are closed outright and
`R1-RISK-08` is closed in the row, with its leftover carried by
`R2-REC-01`. Read as an interface after three fixes in one sentence,
`REQ-HRN-295` gives each state of a `Since` cell one outcome for a run and
one for `--check` (absent row, empty, malformed, valid hexadecimal), apart
from `none` (`R2-RISK-01`), and a table a run has just written passes
`--check` in every state. "UTF-16 code units" matches how the generator
counts today.

### Pass 3: security, hostile input, privacy and forensic integrity

None. Pass 3 kept no finding of its own in Round 1 and raises none on the
delta. Checked clean: the added lines hold no local path, personal
address, machine name, session-relative label or transcript text; the
model identifier and UTC date in the `W` cell are public facts and the
cell states its limit ("The vendor's published figure was not read for
this change"); the changed `REQ-HRN-295` sentence opens no new way to a
wrong exit 0 of `--check` and no silent loss, since only an empty or
malformed value is rewritten; the Alternatives drawback states the limit
of `Since` honestly; the only non-ASCII characters in added lines are the
en dashes the `rfcs/README.md` range row already used; no network access,
dependency or write to Git state is added.

### Pass 4: operability, rollout, migration and verification

```text
[R1-RISK-11] Pass 4 | docs/engineering/rfcs/0005-agent-harness-rollout.md:306-310 and docs/plans/528-soft-budgets.md:29-60 | Authority: D2432-008, P24, P8
Finding: Still open in part. Round 1 asked for the migration order, its owner and where the remaining citations are tracked. The new rollout bullet and the plan record the order, the citation list and a rollback. No owner is named in either.
Evidence: rollout.md:308-310 "`#528`: `docs/plans/528-soft-budgets.md` holds the order (failing tests, generators, then citations) and the remaining citations of superseded `REQ-HRN-254`." The word "owner" does not occur in docs/plans/528-soft-budgets.md at the pin; its "Sequence" (lines 29 to 57) and rollback (lines 59 to 60) name steps and no actor.
Resolution condition: the plan's "Sequence" or the rollout bullet names the owner of the migration in a few words (for example the session commander, or whoever holds #528), a change outside rfcs/0005-agent-harness.md.
```

`R1-REC-05` is deferred and stands in the plan. Checked clean: every
clause and failure clause of the changed `REQ-HRN-294` and `295` maps to a
case and a negative control with retest in `TC-0005-58` and `59`;
`TC-0005-60` matches `REQ-HRN-296`, which now cites `D2f16-048` alone; the
changed words hold on Apple-silicon macOS, Windows 11 and Ubuntu LTS;
`rfcs/0005-agent-harness.md` is 4 bytes shorter at `e14033f9` than at
`39bb13fb`, and the `harness` resolution stands at 354,976 of 360,000
characters.

## REV-0005-04: Disposition Ledger

The author's ledger covers all 18 Round 1 IDs, each within its allowed
dispositions (`Deferred` for a `RISK` under `D2f16-036`), and holds no
local path, address or transcript text. Each row was verified on disk at
the pinned commit; `e14033f9` is the delta commit of every `Fixed` row.

| ID | Code | Disposition | Evidence |
| --- | --- | --- | --- |
| `R1-COR-01` | `COR` | `Fixed`: verified | `rfcs/0005-agent-harness.md:249` "later runs carry a valid one forward unchanged and otherwise write it anew while the subject stays over"; test plan line 80, controls (3) and (4), "each passing after that rerun" |
| `R1-COR-02` | `COR` | `Fixed`: verified | `docs/engineering/rfcs/0005-agent-harness-reference.md:653` names model `claude-fable-5-2`, the date 2027-01-01 (UTC), what the measured session held, the commander's count of 2026-12-09 (`REF-0005-07`, lines 257 to 259) and that the vendor's figure was not read |
| `R1-RISK-01` | `RISK` | `Fixed`: verified | `rfcs/README.md:124` "`293`–`296` defined" and "`297`–`299` open" |
| `R1-RISK-02` | `RISK` | `Fixed` (a, b, d) and `Deferred` (c, e, f): verified | test plan line 79 "exit 1 and write no file" and "sizes are UTF-16 code units"; line 81 "(UTF-16 code units)" and "`Subject` `docs/engineering/research-summary.md` (forward slashes on every system)"; `docs/plans/528-soft-budgets.md:100-102`, `#528` |
| `R1-REC-01` | `REC` | `Fixed`: verified | `rfcs/0005-agent-harness.md:250` ends "(`REQ-HRN-295`) (`D2f16-048`). [example]" |
| `R1-REC-02` | `REC` | `Fixed`: verified | `rfcs/0005-agent-harness.md:28-29` "RFC-0040 successor citations `REQ-GOV-077` to `079`" |
| `R1-RISK-03` | `RISK` | `Fixed`: verified | `rfcs/0005-agent-harness.md:248` "the two remediation actions (move non-normative text to supplements or read by section), and the profile's owner shall take one"; test plan line 79, control (1); `docs/decisions.md:509` |
| `R1-RISK-04` | `RISK` | `Fixed`: verified | `rfcs/0005-agent-harness.md:794` "36,000-character budget" and `:819` "36,000-character limit is a budget checked by" |
| `R1-RISK-05` | `RISK` | `Fixed`: verified | `rfcs/0005-agent-harness.md:248` "print the profile or resolution, its total, each file counted with its size"; test plan line 79, control (1) |
| `R1-REC-03` | `REC` | `Fixed`: verified | `rfcs/0005-agent-harness.md:248` "(`(W - B) x r`, `REF-0005-12`)" |
| `R1-RISK-06` | `RISK` | `Fixed`: verified | `rfcs/0005-agent-harness.md:1548-1549` "`Since`, checked by form only, can name a commit absent from `main`" |
| `R1-RISK-07` | `RISK` | `Fixed` (wording) and `Deferred` (isolation of the call): verified | `rfcs/0005-agent-harness.md:249` and test plan line 80 "`none` when `HEAD` names no commit"; `docs/plans/528-soft-budgets.md:103-105`, `#528` |
| `R1-RISK-08` | `RISK` | `Fixed`: verified in the row; the case's leftover wording is `R2-REC-01` | `rfcs/0005-agent-harness.md:249` "compare the table on disk with the regenerated one" |
| `R1-RISK-09` | `RISK` | `Fixed`: verified; a wording point on the new sentence is `R2-REC-02` | `rfcs/0005-agent-harness.md:730-732` "up to the bound of `REF-0005-12`"; reference supplement lines 658 to 660 "the delegating agent applies the formula with that model's `W`" |
| `R1-RISK-10` | `RISK` | `Deferred`: verified | `docs/plans/528-soft-budgets.md:106-107`, `#528` |
| `R1-REC-04` | `REC` | `Deferred`: verified | `docs/plans/528-soft-budgets.md:108-109`, `#528` |
| `R1-RISK-11` | `RISK` | `Fixed`: verified in part, still open | rollout supplement lines 306 to 310 and the plan hold the order, the citation list and a rollback; no owner is named (see `REV-0005-03`, Pass 4) |
| `R1-REC-05` | `REC` | `Deferred`: verified | `docs/plans/528-soft-budgets.md:110-111`, `#528` |

Open after this round: `R2-COR-01`, `R1-RISK-11`, `R2-RISK-01`,
`R2-REC-01` and `R2-REC-02`. The open total fell from 18 to 5, so the
deadlock conditions do not apply. `R1-RISK-11` reaches its second round
after origin in Round 3.

## REV-0005-05: Verification evidence

- Pinned commit confirmed with `git rev-parse`:
  `919c1446b0287e3718004e1f5fae636dba921ac0f8da588f475d4d23a027f7a9`; the
  branch head equalled it when each pass started and ended.
- `git diff --stat 083b6165 52f9714f` over `rfcs/0005-agent-harness.md`,
  its reference, rollout and test-plan supplements and `rfcs/README.md`
  printed nothing.
- The orchestrator read the full diff `e7df09c3..919c1446` for those
  files, the delta `39bb13fb..e14033f9`, the whole of
  `docs/plans/528-soft-budgets.md`, and the decision rows `D2f16-034`,
  `D2f16-036`, `D2f16-044` and `D2f16-048` at the pinned commit.
- `git merge-base --is-ancestor ab530f45 919c1446` exited 1;
  `git branch -a --contains ab530f45` printed nothing;
  `git log -1 ab530f45` and the branch log show the same subject on
  `d3833396`.
- The measurement behind the `B` and `W` cells of `REF-0005-12` was
  confirmed in the recorded output of the measuring run (124,141 context
  tokens at its first step).
- Spot checks of worker evidence, each reopened on disk by the
  orchestrator: `rfcs/0005-agent-harness.md` lines 249, 731 and 1740; the
  rollout supplement's "Still needed for v1.36" item; the absence of the
  word "owner" in the plan; `docs/engineering/context-profiles.md:216`
  (354,976 of 360,000, room 5,024); and the three citations of
  `REQ-HRN-254` in `rfcs/0040-governance-lifecycle.md:211` and its test
  plan lines 29 and 70, each inside a cell that begins "Superseded by".
  One worker claim was rejected on that last check. One clean claim was
  also reopened: the delta's added lines in the RFC match the ledger's
  quoted words.
- Pass 4 ran `npm run check:refs` on the five files: 0 blocking findings,
  20 warnings, all on lines the delta did not change.
- `git status --short` printed nothing at dispatch. After the pass workers
  it listed one untracked file, the sibling review's report for RFC-0040
  at this round's path; no pass worker of this review wrote a file, and
  this report is the only file this review writes.
- `npm run check:review` on this report: result recorded in the hand-back
  to the calling session, which validates, commits and pushes the report.
- Not run: `npm run check`, tests and `npm run audit:refs`, which the
  calling session reports as failing on the branch until the code phase of
  `#528`.
