# RFC-0005 Review: Agent harness (v1.37)

- Review of: [RFC-0005](../../../../rfcs/0005-agent-harness.md)
- Normative status: Non-normative review record (requirements live exclusively
  in RFC-0005)

## REV-0005-01: Round summary and verdict

```text
VERDICT: pass
TARGET: rfcs/0005-agent-harness.md and the D2f16-048 row of docs/decisions.md at 176e31904de327076eb8a9d9fffaeb49992967cc1379e454bfe7bb066f2ad960 (fix commits 170e332d and df8599a2, delta 060d91ca..170e332d)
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
EVIDENCE: rfcs/0005-agent-harness.md l.459-471, l.664-665 and l.1743 (S10), docs/engineering/rfcs/0005-agent-harness-reference.md REF-0005-12 l.634-660, rfcs/0040-governance-lifecycle.md REQ-GOV-060, 071, 075 and 077, docs/decisions.md D8326-004, D8326-007, D8326-013, D2f16-026 and D2f16-048, commits e7df09c3, 93da664c, 170e332d and df8599a2, .claude/rules/rfcs.md
REPORT: docs/engineering/reviews/rfcs/0005-agent-harness-review-v1.37-2027-01-01-08-14.md
```

## REV-0005-02: Subagent dispatch and consolidation

This is the verification-only review that `D2f16-026` requires of the last
fix batch for #528, not a full review round: it checks the three fixes
commit `170e332d` made to this RFC, the `D2f16-048` clause that commit
`df8599a2` added, and every claim in the sentences they touch, and nothing
else. `PASSES: 0, 1` reflects that scope.

Pinned head:
`176e31904de327076eb8a9d9fffaeb49992967cc1379e454bfe7bb066f2ad960`. Two
read-only pass workers ran in parallel: Pass 0 (precision, citations, dated
sources) and Pass 1 (framing and claims); both completed on the first
attempt. Both found all four fixes holding. Both raised the same l.665 wrap
item, merged below. Pass 0 asked whether editing the committed
`D2f16-048` row breaks `P25` immutability; the orchestrator checked that the
row's recording commit `93da664c` is not on `origin/main`, so the row is
branch-only and the edit stands; that item is closed, not held.

Held, not findings (for the one held-findings comment on #528 or #546):

- `rfcs/0005-agent-harness.md` l.665: the rewrapped line is 85 characters,
  over the 80-character wrap (`REQ-HRN-013`); move "for the default
  window." to the next line.
- `rfcs/0005-agent-harness.md` l.1743 (S10 pin cell): "plus `D2f16-048`"
  carries no commit; write "`e7df09c3` plus `93da664c` (`D2f16-048`)".

## REV-0005-03: Consolidated findings

None

## REV-0005-04: Disposition Ledger

| ID | Code | Disposition | Evidence |
| --- | --- | --- | --- |
| `DR-0005-01` | `COR` | `Ruled` | `D2f16-026`, `170e332d`, `rfcs/0005-agent-harness.md:462` |
| `DR-0005-02` | `COR` | `Ruled` | `D2f16-026`, `170e332d`, `rfcs/0005-agent-harness.md:471` |
| `DR-0005-03` | `COR` | `Ruled` | `D2f16-026`, `170e332d`, `rfcs/0005-agent-harness.md:664` |
| `DR-0005-04` | `COR` | `Ruled` | `D2f16-026`, `df8599a2`, `docs/decisions.md:518` |

The `DR-0005-NN` numbers follow the order of the fix items in the
caller's assignment.

- `DR-0005-01` (l.462-464, sources "(S1, S6, S7, S8, S9, S10)"): holds. S10
  at l.1743 names `docs/decisions.md` (`D2f16-034`, `D2f16-044`,
  `D2f16-048`) and #528, pinned at `e7df09c3` (an ancestor of the head)
  plus `D2f16-048`, which `93da664c` recorded. `D8326-013` lists
  `D2f16-048` in `superseded_by`, and the principles P12, P17, P19, P20 and
  P25 match the header of `.claude/rules/rfcs.md` on the branch.
- `DR-0005-02` (l.471, RFC-4 row "REQ-GOV-060, 075, 077"): holds. The fix
  sorts the same three IDs. All three are active in RFC-0040 (l.161, l.177,
  l.179) and cover frontmatter, `governance:sync` and `rfc-summary.md`
  compilation; superseded `REQ-GOV-071` stays out.
- `DR-0005-03` (l.664-665, "A profile's work stops only above the
  context-window bound, derived in `REF-0005-12` for the default window."):
  holds. `REF-0005-12` in `docs/engineering/rfcs/0005-agent-harness-reference.md`
  (l.634) derives the bound as (1,000,000 - 125,000) x 2 = 1,750,000
  characters and states that the generator checks the default window only.
  The sentence matches clause (2) of `D2f16-048`.
- `DR-0005-04` (`D2f16-048` clause (3), "and keep only their latest three
  version entries inline"): holds. `D8326-007` (superseded by `D2f16-048`)
  adapted `D8326-004`'s supplemental convention to top-level governance and
  index documents, and `D8326-004` includes "keep only the latest three
  `Versions:` entries inline". The clause carries that rule in the same
  scope and adds nothing. The v1.94 version entry says the same thing, and
  commit `df8599a2` regenerated `docs/engineering/active-decisions.md` to
  match.

## REV-0005-05: Verification evidence

- `git -C <worktree> rev-parse HEAD` returned the pinned SHA, and
  `git status --porcelain` printed nothing at dispatch.
- `git -C <worktree> diff 060d91ca 170e332d -- rfcs/0005-agent-harness.md`
  showed three hunks: l.462-464, l.471 and l.664-665.
- `git -C <worktree> show df8599a2` changed two files:
  `docs/decisions.md` (clause (3) of `D2f16-048` and the v1.94 entry) and
  `docs/engineering/active-decisions.md`.
- `grep -n` over `rfcs/0005-agent-harness.md` confirmed S10 at l.1743 and
  the 85-character l.665 (orchestrator spot-check of both workers).
- `git merge-base --is-ancestor 93da664c origin/main` exited 1, so
  `D2f16-048` has not reached `main`.
- Pass workers used `npm run --silent rfc -- 40 --req`, `grep -n` over
  `rfcs/0040-governance-lifecycle.md` and `docs/decisions.md`, and
  `git log -S"| D2f16-048 |" -- docs/decisions.md`.
- The orchestrator wrote this report and no other file.
