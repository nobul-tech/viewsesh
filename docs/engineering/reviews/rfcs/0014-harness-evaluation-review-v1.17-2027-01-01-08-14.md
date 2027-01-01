# RFC-0014 Review: Harness evaluation (v1.17)

- Review of: [RFC-0014](../../../../rfcs/0014-harness-evaluation.md)
- Normative status: Non-normative review record (requirements live exclusively
  in RFC-0014)

## REV-0014-01: Round summary and verdict

```text
VERDICT: pass
TARGET: rfcs/0014-harness-evaluation.md at 176e31904de327076eb8a9d9fffaeb49992967cc1379e454bfe7bb066f2ad960 (fix commit 170e332d, delta 060d91ca..170e332d)
ROUND: 5
PASSES: 0, 1
SUBAGENTS: 2 dispatched, 2 completed
OBJECTIONS: 0
CORRECTIONS: 0
RISKS: 0 (0 resolved, 0 unresolved)
RECOMMENDATIONS: 0 (0 resolved, 0 unresolved)
UNRESOLVED-FEEDBACK: 0
DISPOSITION-LEDGER: complete
BLOCKING: none
EVIDENCE: rfcs/0014-harness-evaluation.md l.923-964, git diff and word-diff 060d91ca..170e332d, docs/decisions.md D2f16-048 and D2f16-026, rfcs/0005-agent-harness.md REQ-HRN-289, docs/research/7141-71-agent-harness.md l.161 and l.475-477, docs/research/7141-8-sweep-academic-findings.md l.61
REPORT: docs/engineering/reviews/rfcs/0014-harness-evaluation-review-v1.17-2027-01-01-08-14.md
```

## REV-0014-02: Subagent dispatch and consolidation

This is the verification-only review that `D2f16-026` requires of the last
fix batch for #528, not a full review round: it checks the two fixes commit
`170e332d` made to this RFC and every claim in the sentences they touch, and
nothing else. `PASSES: 0, 1` reflects that scope.

Pinned head:
`176e31904de327076eb8a9d9fffaeb49992967cc1379e454bfe7bb066f2ad960`. Two
read-only pass workers ran in parallel: Pass 0 (precision, citations, dated
sources) and Pass 1 (framing and claims); both completed on the first
attempt. Both found both fixes holding; no duplicates needed merging and no
cross-pass conflict arose.

Held, not findings (for the one held-findings comment on #528 or #546):

- `rfcs/0014-harness-evaluation.md` l.941: the arXiv 2602.11988 citation
  carries no version or date; add "(v3 2026-09-29)" after the link, as
  `docs/research/7141-71-agent-harness.md` l.161 records.
- `rfcs/0014-harness-evaluation.md` l.942: "McMillan" has no inline link
  here (the RFC links it at l.103); add
  `[arXiv 2605.10039](https://arxiv.org/abs/2605.10039)`.
- `rfcs/0005-agent-harness.md` l.241 (`REQ-HRN-289`): "36,000-character soft
  budget" conflicts with `D2f16-048`, which keeps the always-loaded text
  budget's failure clause; change to "36,000-character budget" under
  RFC-0000's rules for an Accepted row.

## REV-0014-03: Consolidated findings

None

## REV-0014-04: Disposition Ledger

| ID | Code | Disposition | Evidence |
| --- | --- | --- | --- |
| `DR-0014-01` | `COR` | `Ruled` | `D2f16-026`, `170e332d`, `rfcs/0014-harness-evaluation.md:940` |
| `DR-0014-02` | `COR` | `Ruled` | `D2f16-026`, `170e332d`, `rfcs/0014-harness-evaluation.md:956` |

- `DR-0014-01` (l.940, "The always-loaded budget rests on cost"): holds. The
  paragraph sits under `### Always-loaded text` and sets the 24,000 to
  36,000-character always-loaded budget (l.944-949), the name l.184 and
  RFC-0005 `REQ-HRN-289` use. The new sentence makes no soft or hard claim,
  which matches `D2f16-048` keeping that budget's failure clause. The
  Gloaguen et al. quote and link match
  `docs/research/7141-71-agent-harness.md` l.161; the McMillan finding
  matches the same note at l.475-477.
- `DR-0014-02` (l.956-964 reflow): holds. A word diff over the delta shows
  no token added, dropped or changed in that hunk; the only token change in
  the delta is `soft` to `always-loaded` at l.940.

## REV-0014-05: Verification evidence

- `git -C <worktree> rev-parse HEAD` returned the pinned SHA;
  `git status --porcelain` was empty at dispatch.
- `git -C <worktree> diff 060d91ca 170e332d -- rfcs/0014-harness-evaluation.md`
  and the same with `--word-diff=porcelain`: one token change (`-soft`,
  `+always-loaded`), reflow hunk token-identical.
- `grep` of `docs/decisions.md` for `D2f16-048`: row l.518 states "The
  always-loaded text budget keeps its figure and its failure clause below".
- `grep` of `docs/research/7141-71-agent-harness.md` for the cost quote: l.161.
- The orchestrator wrote this report and no other file.
