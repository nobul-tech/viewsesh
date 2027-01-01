# RFC-0004 Review: Threat model (v1.37)

- Review of: [RFC-0004](../../../../rfcs/0004-threat-model.md)
- Normative status: Non-normative review record (requirements live exclusively
  in RFC-0004)

## REV-0004-01: Round summary and verdict

```text
VERDICT: pass
TARGET: rfcs/0004-threat-model.md at 8f608c72 (correction over 176e3190)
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
EVIDENCE: rfcs/0004-threat-model.md:34-40, 231, 323; docs/engineering/rfcs/0004-threat-model-history.md:7, 12; rfcs/0040-governance-lifecycle.md:173-180; docs/decisions.md D2f16-048, D1062-001; commits d244dc41, 170e332d, 176e3190, e667e0cf, 8f608c72; D2f16-026
REPORT: docs/engineering/reviews/rfcs/0004-threat-model-review-v1.37-2027-01-01-08-22.md
```

## REV-0004-02: Subagent dispatch and consolidation

This is the rerun of the verification-only review that `D2f16-026` requires,
after the earlier run
(`0004-threat-model-review-v1.37-2027-01-01-08-14.md`) found `R5-COR-01` in
the one-sentence fix. It checks the corrected `v1.37` `Versions:` entry and
every claim in it, and nothing else; it adds no review round.

- Pinned commit: `8f608c72`. Its parent `e667e0cf` adds review reports
  only; `176e3190` is the last commit before it that the earlier run pinned.
  `8f608c72` changes `rfcs/0004-threat-model.md:35-38` only.
- Dispatch: two read-only `general-purpose` workers in one message, Pass 0
  (precision, citations, IDs) and Pass 1 (framing and claims as a reader
  takes them); both completed and both rated the sentence true.
- Duplicates merged: both workers confirmed the same ten claims; no
  conflicts to resolve.
- Held, not findings: Pass 1 noted that before `d244dc41` the
  `## Supplements` range (`v1.32`) lagged the inline pointer (`v1.33`), which
  `v1.37` repairs; both workers noted that the main checkout's generated
  `.claude/rules/rfcs.md` still cites superseded `REQ-GOV-071` while the
  branch copy cites `REQ-GOV-077`. Neither is in the sentence.

## REV-0004-03: Consolidated findings

None.

## REV-0004-04: Disposition Ledger

| ID | Code | Disposition | Evidence |
| --- | --- | --- | --- |
| `R5-COR-01` | `COR` | `Ruled` | `D2f16-026`, `8f608c72`, `rfcs/0004-threat-model.md:36-37` (now reads "`REQ-GOV-072` and `074` and the successors `077` and `078` of superseded `REQ-GOV-071` and `073`", the earlier report's resolution condition word for word) |

## REV-0004-05: Verification evidence

Commands, run in the worktree at `8f608c72`:

- `git rev-parse HEAD` (`8f608c72`); `git status --porcelain` (empty at
  dispatch); `git log -3` (`8f608c72` over `e667e0cf` over `176e3190`).
- `git show 8f608c72 -- rfcs/0004-threat-model.md`: one hunk, lines 35 to
  38 of the `v1.37` entry.
- `git grep -n "REQ-GOV-07[1-8]" 8f608c72` over
  `rfcs/0004-threat-model.md` and `rfcs/0040-governance-lifecycle.md`:
  `071` "Superseded by REQ-GOV-077" (:173), `073` "Superseded by
  REQ-GOV-078" (:175), `072` and `074` active (:174, :176), `077` and `078`
  cite `D2f16-048` (:179, :180); `T16` (`rfcs/0004-threat-model.md:231`)
  cites `REQ-GOV-072, 074, 077, 078` in the requirement list and in the
  compiled-index residual risk; `071` and `073` appear only in the
  `Versions:` entry (:36, :37).
- `git show d244dc41 -- rfcs/0004-threat-model.md` (Pass 0 and Pass 1): no
  `REQ-*` row changes; `T16` edits are the citation swap only, so
  "citation-only cleanup under `D1062-001`, IDs kept, zero normative
  changes" holds (`D1062-001` keeps IDs for superseded-reference cleanups).
- `docs/decisions.md` at `8f608c72`: `D2f16-048` row present.
- History supplement `:7` covers `v1.0` to `v1.34`, `v1.34` at `:12`;
  `## Supplements` reads `v1.0` to `v1.34` (`:323`); inline entries are
  `v1.37`, `v1.36` and `v1.35`.
- `npm run check:review` on this report (result in the caller's hand-back).
