# RFC-0005 Review: Agent harness (v1.39)

- Review of: [RFC-0005](../../../../rfcs/0005-agent-harness.md)
- Normative status: Non-normative review record (requirements live exclusively
  in RFC-0005)

## REV-0005-01: Round summary and verdict

```text
VERDICT: pass
TARGET: rfcs/0005-agent-harness.md (v1.39, #477) at commit 910b87b1, delta b393e076..910b87b1, base 47112b73
ROUND: 3
PASSES: 0, 1, 2, 3, 4
SUBAGENTS: 2 dispatched, 2 completed
OBJECTIONS: 0
CORRECTIONS: 0
RISKS: 0 (0 resolved, 0 unresolved)
RECOMMENDATIONS: 6 (6 resolved, 0 unresolved)
UNRESOLVED-FEEDBACK: 0
DISPOSITION-LEDGER: complete
BLOCKING: none
EVIDENCE: git show 910b87b1 and git diff 47112b73 910b87b1 over rfcs/0005-agent-harness.md, docs/engineering/context-profiles.md and docs/engineering/rfc-index.json; rfcs/README.md requirement ID ranges (RFC-0005, RFC-0007, RFC-0014 rows); rfcs/0007-agent-attestation.md and rfcs/0014-harness-evaluation.md superseded rows (REQ-HRN-100, 101, 106, 107, 204); rfcs/0008-repository-build-release.md REQ-BLD-079 and 242; rfcs/0040-governance-lifecycle.md REQ-GOV-071 and 077; docs/engineering/rfcs/0005-agent-harness-history.md; agents/rules/harness.md and agents/rules/tests.md at 910b87b1; issue #575 and its Round 2 follow-up comment; docs/decisions.md D1062-001, D1062-002, D2ffd-004; Round 1 and Round 2 reports; npm run check:review on this report
REPORT: docs/engineering/reviews/rfcs/0005-agent-harness-review-v1.39-2027-01-02-02-20.md, docs/engineering/reviews/rfcs/0008-repository-build-release-review-v1.46-2027-01-02-02-20.md, docs/engineering/reviews/rfcs/0014-harness-evaluation-review-v1.18-2027-01-02-02-20.md, docs/engineering/reviews/rfcs/0015-agentic-development-review-v1.18-2027-01-02-02-20.md, docs/engineering/reviews/rfcs/0016-change-delivery-lifecycle-review-v1.12-2027-01-02-02-20.md
```

## REV-0005-02: Subagent dispatch and consolidation

- **Pinned commit:** `910b87b1` (HEAD), the non-squashed delta commit on
  top of the Round 2 report commit `b393e076`; Round 2 pinned `59b558aa`,
  Round 1 `c5c151dc`, base `47112b73`. No rewrite between rounds:
  `b393e076` is the parent of `910b87b1` and `59b558aa` the parent of
  `b393e076`. The tree was clean at dispatch and after the pass workers
  returned.
- **Dispatch:** targeted Round 3 verification per the convergence loop,
  for the passes with open findings only: Pass 0 (`R1-REC-02`) and Pass 2
  (`R2-REC-01`), Claude Code `general-purpose` agents under read-only
  instructions, launched in parallel; 2 of 2 completed on the first
  attempt, no retries. Each also reviewed the `910b87b1` delta in its
  domain. Passes 1, 3 and 4 had no open or modified findings after
  Round 2; their Round 2 results stand, and the orchestrator checked the
  delta against their rubrics (below).
- **Round 3 delta to RFC-0005:** the `## Requirements` range sentence
  (`rfcs/0005-agent-harness.md:99-102`) now points at
  [ID ranges](../../../../rfcs/README.md#requirement-id-ranges) for every
  `REQ-HRN-*` range, this RFC's included, and keeps the note that slot
  `170` folded into `REQ-HRN-172`; the v1.39 entry (lines 24-32) says so.
  `docs/engineering/context-profiles.md` and `rfc-index.json` moved by the
  matching +38 characters for RFC-0005.
- **Delta against Passes 1, 3 and 4:** the change is one citation
  sentence and its version entry. It touches no user-facing surface
  (Pass 1), is `P11`-clean and cites permanent IDs only (`D8326-024`,
  Pass 3), and changes no requirement row, so no `TC-0005-*`,
  `docs/features.json` or traceability change follows (Pass 4).
- **Duplicates merged:** none.
- **Routed to `doc-reviewer`:** none new. Pass 0 noted the paragraph links
  the README anchor twice ("ID ranges" and "RFC index"); stylistic, not a
  finding.
- **Out-of-scope observations (not findings):** the `harness` area has 283
  characters of `code-agent` headroom; the #575 row edits will likely
  produce a recorded `REQ-HRN-294` overflow row under soft budgets
  (`D2f16-048`), not a failure. The #575 body's Definition of done lists
  only the Round 1 item; the Round 2 items live in an issue comment.
- **Cross-pass conflicts:** none.

## REV-0005-03: Consolidated findings

### Pass 0

None new. Every claim of the revised sentence and v1.39 entry holds at
`910b87b1`: RFC-0005, RFC-0007 and RFC-0014 together hold every
`REQ-HRN-*` range in the README; the five named IDs are superseded; no
requirement table row changed between `47112b73` and `910b87b1`;
`REQ-GOV-016` holds with three inline entries (v1.39, v1.38, v1.37); the
anchor resolves; and every `D*` ID in the changed lines is present at the
pin (`REQ-GOV-034`).

### Pass 1

None (carried from Round 2; delta checked by the orchestrator).

### Pass 2

None new. The delta changes no interface, schema, hook scope or bounded
path; the context-profile arithmetic recomputes to the committed figures
(`harness` 359,717 of 360,000; `rfc-reviewer` max 359,825).

### Pass 3

None (carried from Round 2; delta checked by the orchestrator).

### Pass 4

None (carried from Round 2; delta checked by the orchestrator).

## REV-0005-04: Disposition Ledger

| ID | Code | Disposition | Evidence |
| --- | --- | --- | --- |
| `R1-REC-01` | `REC` | `Fixed` (verified Round 2) | `59b558aa`, `rfcs/0005-agent-harness.md:24-32`; the revised entry at `910b87b1` still names all five superseded IDs. Closed. |
| `R1-REC-02` | `REC` | `Fixed` (verified) | `910b87b1`, `rfcs/0005-agent-harness.md:99-102` reads "[ID ranges] assigns every `REQ-HRN-*` range: this RFC's, and those RFC-0007 and RFC-0014 own"; the partial "171 through 199" list is gone; `rfcs/README.md:126-133` gives RFC-0005 `001`–`017`, `025`–`099`, `170`–`199`, `250`–`309`, RFC-0007 `018`–`024`, `100`–`149` and RFC-0014 `150`–`169`, `200`–`249`, `310`; line 128 carries "`170` folded into `172`", matching the kept note. Meets the first option of the resolution condition. The ledger's admission that the Round 2 premises were wrong matches the Round 2 report. Closed at Round 3 (`origin + 2`), so the circuit-breaker does not fire. |
| `R1-REC-03` | `REC` | `Deferred` (verified Round 2) | #574. Closed for RFC-0005. |
| `R1-REC-04` | `REC` | `Deferred` (verified Round 2) | #575. Closed for RFC-0005. |
| `R1-REC-05` | `REC` | `Answered` (verified Round 2) | Direct engagement; closed. |
| `R2-REC-01` | `REC` | `Deferred` (verified) | #575 is open (milestone v0.0); comment `issuecomment-8296510790` names the Agent harness row gap (RFC-0016, RFC-0017, RFC-0023, RFC-0042) and the `tests.md` row gap (RFC-0015 Verification), offers both resolution options and cites `R2-REC-01`; the gap is present at `910b87b1` (`rfcs/0005-agent-harness.md:448-449` against `agents/rules/harness.md` and `agents/rules/tests.md` `rfcs:` frontmatter), so the deferral is honest. Closed. |

`DISPOSITION-LEDGER: complete`: every open Round 2 ID has an allowed
disposition whose evidence holds on disk. `openTotal` runs 5 (Round 1),
2 (Round 2), 0 (Round 3), strictly decreasing; no ID stays open at
`origin + 2`; Round 3 is under the Round 5 ceiling. The circuit-breaker
does not apply.

## REV-0005-05: Verification evidence

- `git log` with parents: HEAD `910b87b1`, parent `b393e076` (Round 2
  reports), grandparent `59b558aa`; non-squashed.
- `git show 910b87b1 -- rfcs/0005-agent-harness.md
  docs/engineering/context-profiles.md docs/engineering/rfc-index.json`:
  the delta described in `REV-0005-02`.
- `git diff 47112b73 910b87b1 -- rfcs/0005-agent-harness.md` (Pass 0 and
  Pass 2): no requirement table row changed; row 448 untouched; row 449
  changed only for `REQ-BLD-242`.
- `git show 910b87b1:rfcs/README.md`: requirement ID ranges rows 126-133.
- `git grep` at `910b87b1`: superseded `REQ-HRN-100`, `101`, `106`, `107`
  (RFC-0007) and `204` (RFC-0014); `REQ-BLD-079` (RFC-0008); `REQ-GOV-071`
  (RFC-0040); `D1062-001`, `D1062-002`, `D2ffd-004` in
  `docs/decisions.md`; v1.36 in `0005-agent-harness-history.md`; `rfcs:`
  frontmatter of `agents/rules/harness.md` and `agents/rules/tests.md`.
- `gh issue view 575` (open, milestone v0.0) and
  `gh api repos/nobul-tech/viewsesh/issues/comments/8296510790`: the
  deferred item.
- `npm run --silent rfc -- 5 --req REQ-HRN-294`: soft budget semantics.
- Recomputed context-profile sums against
  `docs/engineering/context-profiles.md` at `910b87b1`: match.
- `git status --porcelain`: empty at dispatch and after the pass workers.
- This report was written by the reviewer at its assigned path and checked
  with `npm run check:review`; the calling session commits it.
