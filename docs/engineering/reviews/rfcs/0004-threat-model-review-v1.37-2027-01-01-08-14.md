# RFC-0004 Review: Threat model (v1.37)

- Review of: [RFC-0004](../../../../rfcs/0004-threat-model.md)
- Normative status: Non-normative review record (requirements live exclusively
  in RFC-0004)

## REV-0004-01: Round summary and verdict

```text
VERDICT: fail
TARGET: rfcs/0004-threat-model.md at 176e3190 (fix delta 060d91ca..170e332d)
ROUND: 5
PASSES: 0, 1
SUBAGENTS: 2 dispatched, 2 completed
OBJECTIONS: 0
CORRECTIONS: 1
RISKS: 0 (0 resolved, 0 unresolved)
RECOMMENDATIONS: 0 (0 resolved, 0 unresolved)
UNRESOLVED-FEEDBACK: 0
DISPOSITION-LEDGER: complete
BLOCKING: R5-COR-01 v1.37 entry calls REQ-GOV-072 and 074 successors of superseded REQ-GOV-071 and 073
EVIDENCE: rfcs/0004-threat-model.md:34-40, 231, 323; docs/engineering/rfcs/0004-threat-model-history.md:7, 12; rfcs/0040-governance-lifecycle.md:173-180; docs/decisions.md D2f16-048; commits 060d91ca, 170e332d, d244dc41, 176e3190; D2f16-026
REPORT: docs/engineering/reviews/rfcs/0004-threat-model-review-v1.37-2027-01-01-08-14.md
```

## REV-0004-02: Subagent dispatch and consolidation

This is the verification-only review that `D2f16-026` requires of the
session commander's last fix batch for `#528`, not a full review round. It
checks the two fixes to the `v1.37` `Versions:` entry and every claim in the
sentence they touch; a blocking finding is only a false claim in that
sentence.

- Pinned commit: `176e3190`. `rfcs/0004-threat-model.md`, the history
  supplement, `rfcs/0040-governance-lifecycle.md` and `docs/decisions.md`
  are unchanged between `170e332d` and the pin.
- Dispatch: two read-only `general-purpose` workers, Pass 0 (precision,
  citations, dated sources) and Pass 1 (framing and claims); both completed.
- Duplicates merged: both workers raised the same successor wording at
  `rfcs/0004-threat-model.md:36-37`; Pass 0 rated it false on a literal
  reading, Pass 1 held it. The orchestrator rules it blocking as
  `R5-COR-01`: the appositive "the successors of superseded `REQ-GOV-071`
  and `073`" renames the whole list of four IDs, and `REQ-GOV-072` and `074`
  are kept rows, not successors (`rfcs/0040-governance-lifecycle.md:173`
  and `175` name `077` and `078` as the only successors).
- Held, not a finding: none beyond `R5-COR-01`. Pass 0 noted that the main
  checkout's `.claude/rules/rfcs.md` and `.claude/rules/harness.md` still
  cite superseded IDs; the branch copies are current, so no action follows.

## REV-0004-03: Consolidated findings

### Pass 0

```text
[R5-COR-01] Pass 0 | rfcs/0004-threat-model.md:35-37 (v1.37 Versions entry) | Authority: D2f16-026, D1062-001, REQ-GOV-077, REQ-GOV-078
Finding: The fixed sentence says the T16 citations "read `REQ-GOV-072`, `074`, `077` and `078`, the successors of superseded `REQ-GOV-071` and `073`", naming all four IDs as successors.
Evidence: rfcs/0040-governance-lifecycle.md:173 "Superseded by REQ-GOV-077" and :175 "Superseded by REQ-GOV-078"; REQ-GOV-072 (:174) and REQ-GOV-074 (:176) are active rows T16 already cited before d244dc41 (old list `REQ-GOV-071, 072, 073, 074`).
Resolution condition: the sentence reads "in `T16` the RFC-0040 index citations read `REQ-GOV-072` and `074` and the successors `077` and `078` of superseded `REQ-GOV-071` and `073` (`D2f16-048`), in the requirement list and the compiled-index residual risk;" with the rest of the entry unchanged, and a rerun of this verification passes.
```

### Pass 1

None. Every other claim of the `v1.37` entry holds (see `REV-0004-05`).

## REV-0004-04: Disposition Ledger

The `#528` fix batch carries no doc-review item IDs for this RFC, so each
fix takes a `DR-0004-<NN>` row in the order the brief lists it.

| ID | Code | Disposition | Evidence |
| --- | --- | --- | --- |
| `DR-0004-01` | `COR` | `Ruled` | `D2f16-026`, `170e332d`, `rfcs/0004-threat-model.md:36-37` ("superseded `REQ-GOV-071` and `073`": holds; both rows are superseded at `rfcs/0040-governance-lifecycle.md:173` and `175`) |
| `DR-0004-02` | `COR` | `Ruled` | `D2f16-026`, `170e332d`, `rfcs/0004-threat-model.md:39-40` ("sets this RFC's `## Supplements` history range to `v1.0` to `v1.34`": holds; `rfcs/0004-threat-model.md:323`) |

## REV-0004-05: Verification evidence

Commands, run in the worktree at `176e3190`:

- `git rev-parse HEAD`; `git status --porcelain` (empty at dispatch).
- `git diff 060d91ca 170e332d -- rfcs/0004-threat-model.md`: the delta
  rewords the `v1.37` entry only.
- `git show d244dc41 -- rfcs/0004-threat-model.md`: the commit that wrote
  `v1.37` changes four hunks (frontmatter version, `Versions:` entry with the
  `v1.34` archive, the `T16` citation list in both places, the
  `## Supplements` range); no `REQ-*` row changes, so "citation-only
  cleanup, IDs kept, zero normative changes" holds.
- `git grep` for `REQ-GOV-071` to `078` at `176e3190` over
  `rfcs/0040-governance-lifecycle.md` and `rfcs/0004-threat-model.md`:
  `071` superseded by `077` (:173), `073` by `078` (:175), `072` and `074`
  active (:174, :176); `T16` (`rfcs/0004-threat-model.md:231`) cites
  `REQ-GOV-072, 074, 077, 078` in the requirement list and in the
  compiled-index residual risk, with no `071` or `073` left.
- `grep -n "D2f16-048" docs/decisions.md`: row present (soft summary and
  index caps); `REQ-GOV-077` and `078` cite it.
- `git grep` for version ranges and `v1.34` to `v1.37` entries at
  `176e3190` over `rfcs/0004-threat-model.md` and
  `docs/engineering/rfcs/0004-threat-model-history.md`: history file holds
  `v1.0` to `v1.34` (:7, newest `v1.34` at :12); inline
  entries are `v1.37`, `v1.36` and `v1.35` (:34, :41, :51);
  `## Supplements` reads `v1.0` to `v1.34` (:323).
- `npm run check:review` on this report (result in the caller's hand-back).
