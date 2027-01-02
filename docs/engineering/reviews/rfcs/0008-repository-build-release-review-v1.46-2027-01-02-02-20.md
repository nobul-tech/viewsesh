# RFC-0008 Review: Repository, build and release (v1.46)

- Review of: [RFC-0008](../../../../rfcs/0008-repository-build-release.md)
- Normative status: Non-normative review record (requirements live exclusively
  in RFC-0008)

## REV-0008-01: Round summary and verdict

```text
VERDICT: pass
TARGET: 47112b7363b7418e73558fe4239a69ad2c74afb03178a4de8722294af46fea55..910b87b1b88a1952cb4b1d73b3e1126b86f500b590aee845f055fb98fce97efb (rfcs/0008-repository-build-release.md, docs/engineering/rfcs/0008-repository-build-release-rollout.md; #477)
ROUND: 3
PASSES: 0, 1, 2, 3, 4
SUBAGENTS: 1 dispatched, 1 completed
OBJECTIONS: 0
CORRECTIONS: 0
RISKS: 0 (0 resolved, 0 unresolved)
RECOMMENDATIONS: 5 (5 resolved, 0 unresolved)
UNRESOLVED-FEEDBACK: 0
DISPOSITION-LEDGER: complete
BLOCKING: none
EVIDENCE: delta 910b87b1 (parent b393e076, non-squashed) to rfcs/0008-repository-build-release.md Versions v1.46 entry; amendment diff 47112b73..910b87b1 over rfcs/0008-repository-build-release.md, docs/engineering/rfcs/0008-repository-build-release-rollout.md (REF-0008-01) and agents/rules/build.md; tools/repo-check/src/doc-refs.ts LINEAGE_PREFIX_RE; D1062-001 in docs/decisions.md at 910b87b1; check:refs (0 blocking)
REPORT: docs/engineering/reviews/rfcs/0005-agent-harness-review-v1.39-2027-01-02-02-20.md, docs/engineering/reviews/rfcs/0008-repository-build-release-review-v1.46-2027-01-02-02-20.md, docs/engineering/reviews/rfcs/0014-harness-evaluation-review-v1.18-2027-01-02-02-20.md, docs/engineering/reviews/rfcs/0015-agentic-development-review-v1.18-2027-01-02-02-20.md, docs/engineering/reviews/rfcs/0016-change-delivery-lifecycle-review-v1.12-2027-01-02-02-20.md
```

Round 3 of the `#477` citation-only amendment (`D1062-001`). The one open
Round 2 item, `R2-REC-01`, is `Fixed` and checks out on disk: the v1.46
entry now limits its lineage-keyword claim to the `REF-0008-01` records the
amendment edits. The delta raises no new finding. Every finding of the
review is closed, so RFC-0008 passes this round.

## REV-0008-02: Subagent dispatch and consolidation

- Pinned SHA: `910b87b1b88a1952cb4b1d73b3e1126b86f500b590aee845f055fb98fce97efb`
  (worktree `HEAD`), base
  `47112b7363b7418e73558fe4239a69ad2c74afb03178a4de8722294af46fea55`; Round 2
  pinned `59b558aa`.
- Dispatch: one read-only `general-purpose` verification worker (Opus;
  Claude Code offers no `research` type) for the pass with an open finding
  (Pass 0 `R2-REC-01`). It also read the whole amendment diff for new defects
  under Passes 0 to 4 and checked each clause of the v1.46 entry against it.
  One dispatched, one completed, zero retries. The orchestrator read the
  delta and the v1.46 entry at the pin directly.
- Routed to `doc-reviewer`: one advisory nit. "records it edits" at
  `rfcs/0008-repository-build-release.md:62-63` could be read to include the
  "Still needed" list of `REF-0008-01`, from which the amendment removed two
  bullets and in which rollout line 374 sits. The natural reading (records
  whose text the amendment rewrote) is true and is the wording the Round 2
  resolution condition offered, so it raises no finding; optional wording is
  "records whose text it rewrites".
- Cross-pass conflicts: none.
- Deadlock check: `openTotal` fell from 4 (Round 1) to 1 (Round 2) to 0
  (Round 3); no ID is open at Round `origin + 2`, and the review is below
  the `Round 5` ceiling.

## REV-0008-03: Consolidated findings

None.

## REV-0008-04: Disposition Ledger

| ID | Code | Disposition | Evidence |
| --- | --- | --- | --- |
| `R1-REC-01` | `REC` | `Fixed` (closed Round 2) | `59b558aa`, `rfcs/0008-repository-build-release.md:57-68`; unchanged in substance by `910b87b1` |
| `R1-REC-02` | `REC` | `Fixed` (closed Round 2) | `59b558aa`, rollout lines 111-113 |
| `R1-REC-03` | `REC` | `Fixed` (closed Round 2) | `59b558aa`, rollout lines 293-298 |
| `R1-REC-04` | `REC` | `Deferred` (closed Round 2) | `#575` |
| `R2-REC-01` | `REC` | `Fixed` (verified) | `910b87b1`, `rfcs/0008-repository-build-release.md:62-63` reads "in the `REF-0008-01` records it edits gives each superseded ID its own lineage keyword"; every edited record (rollout lines 45-46, 69, 111-113, 176, 201-203, 293-298) gives each superseded ID its own keyword; rollout line 374 lies outside every amendment hunk and is not claimed |

The Round 3 ledger covers the only open ID within its allowed dispositions,
its factual premises hold on disk and it is `P11` clean. Round 1 rows stay
closed as Round 2 verified them. The delta is one non-squashed commit on
top of the committed Round 2 reports (`b393e076`); no rewrite was found.

## REV-0008-05: Verification evidence

- `git log -4 --format="%H %P %s"`: `910b87b1` has parent `b393e076`, which
  has parent `59b558aa`; `HEAD` equals the pinned SHA; tree clean at
  dispatch.
- `git show 910b87b1 --stat` and
  `git show 910b87b1 -- rfcs/0008-repository-build-release.md`: one hunk in
  the v1.46 `Versions:` entry; the other files are RFC-0005 (sibling scope)
  and regenerated `context-profiles.md`, `governance-index.json` and
  `rfc-index.json`. RFC-0008 stays at version 1.46.
- `git diff 47112b73 910b87b1` over the RFC, the rollout supplement and
  `agents/rules/build.md`: every clause of the v1.46 entry matches a hunk
  (`REQ-BLD-242` for `079`, `REQ-BLD-243` for `228` in "Repository
  inventory and audit records", the `check` and `inventory` rows and
  `BLD-5`, the successor pairings 095 to 239, 093 to 132, 190 to 275, 191 to
  276 and 194 to 233, and the new "Made since" record); no hunk goes
  unrecorded.
- Lineage keywords checked against `LINEAGE_PREFIX_RE` in
  `tools/repo-check/src/doc-refs.ts`, which also accepts "superseding".
- `REQ-GOV-034`: `D1062-001` exists in `git show 910b87b1:docs/decisions.md`.
- `npm run check:refs` on the RFC and the rollout supplement: 0 blocking,
  7 legacy session-shorthand warnings on unchanged lines (same set as
  Round 2).
- `P11`: the delta holds no personal address, local path, corpus text or
  session label.
