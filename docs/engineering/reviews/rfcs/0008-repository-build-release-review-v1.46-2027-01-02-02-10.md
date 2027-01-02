# RFC-0008 Review: Repository, build and release (v1.46)

- Review of: [RFC-0008](../../../../rfcs/0008-repository-build-release.md)
- Normative status: Non-normative review record (requirements live exclusively
  in RFC-0008)

## REV-0008-01: Round summary and verdict

```text
VERDICT: fail
TARGET: 47112b7363b7418e73558fe4239a69ad2c74afb03178a4de8722294af46fea55..59b558aa6b13375e524e95a13c5c31b9db377991b910e699d9742b6737c3be70 (rfcs/0008-repository-build-release.md, docs/engineering/rfcs/0008-repository-build-release-rollout.md; #477)
ROUND: 2
PASSES: 0, 1, 2, 3, 4
SUBAGENTS: 1 dispatched, 1 completed
OBJECTIONS: 0
CORRECTIONS: 0
RISKS: 0 (0 resolved, 0 unresolved)
RECOMMENDATIONS: 5 (4 resolved, 1 unresolved)
UNRESOLVED-FEEDBACK: 1
DISPOSITION-LEDGER: complete
BLOCKING: none
EVIDENCE: delta 59b558aa (parent 8ac3fa0b, non-squashed) to rfcs/0008-repository-build-release.md and docs/engineering/rfcs/0008-repository-build-release-rollout.md; agents/rules/build.md BLD-5 and generated copies; rfcs/0012-search.md REQ-SRC-118, 173, 174; docs/features.json F-BLD-061; REQ-BLD-093, 095, 113 to 115, 132, 190, 191, 194, 231 to 233, 239, 275, 276 rows; issue #575; D717a-005, D7141-136, D1062-001 in docs/decisions.md at 59b558aa; check:refs (0 blocking), lint:md (0 issues)
REPORT: docs/engineering/reviews/rfcs/0005-agent-harness-review-v1.39-2027-01-02-02-10.md, docs/engineering/reviews/rfcs/0008-repository-build-release-review-v1.46-2027-01-02-02-10.md, docs/engineering/reviews/rfcs/0014-harness-evaluation-review-v1.18-2027-01-02-02-10.md, docs/engineering/reviews/rfcs/0015-agentic-development-review-v1.18-2027-01-02-02-10.md, docs/engineering/reviews/rfcs/0016-change-delivery-lifecycle-review-v1.12-2027-01-02-02-10.md
```

Round 2 of the `#477` citation-only amendment (`D1062-001`). All four
Round 1 items close: three `Fixed` rows check out on disk and the `Deferred`
row names open issue `#575`. The delta adds one new `REC`: the rewritten
v1.46 entry claims more than the amendment did. The verdict is `fail` only
because that `REC` needs a disposition (`REQ-GOV-023`); nothing blocks.

## REV-0008-02: Subagent dispatch and consolidation

- Pinned SHA: `59b558aa6b13375e524e95a13c5c31b9db377991b910e699d9742b6737c3be70`
  (worktree `HEAD`), base
  `47112b7363b7418e73558fe4239a69ad2c74afb03178a4de8722294af46fea55`; Round 1
  pinned `c5c151dc`.
- Dispatch: one read-only `general-purpose` verification worker (Opus;
  Claude Code offers no `research` type). It verified every ledger row
  against disk for the passes that raised them (Pass 0 `R1-REC-01`, Pass 2
  `R1-REC-02`, Pass 4 `R1-REC-03` and `R1-REC-04`) and read the delta for new
  defects under Passes 0 to 4. One dispatched, one completed, zero retries.
  The orchestrator re-read the delta and spot-checked the worker's new
  finding and the `REQ-SRC-118` citation directly.
- Considered and dropped: the removed RFC-0012 "Still needed" item had asked
  for `REQ-BLD-118`, `121`, `124`, `125` and `127`, whereas `REQ-SRC-118`,
  `173` and `174` now cite only `REQ-BLD-124` and `125`. The new "Made since"
  record states only what the rows cite and claims nothing beyond it, and
  the sign-and-notarize subject of those rows matches `124` and `125`, so no
  finding is raised.
- Routed to `doc-reviewer`: none. The Round 1 wrap nit is re-wrapped at
  `rfcs/0008-repository-build-release.md:475-478`.
- Deadlock check: `openTotal` fell from 4 (Round 1) to 1 (Round 2); no ID is
  open at Round `origin + 2`.

## REV-0008-03: Consolidated findings

### Pass 0

```text
[R2-REC-01] Pass 0 | rfcs/0008-repository-build-release.md:62-63 (Versions, v1.46) | Authority: REQ-GOV-016, P8, P17
Finding: The v1.46 entry says the amendment "in REF-0008-01 gives each superseded ID its own lineage keyword", which reads as a claim about the whole supplement. One REF-0008-01 citation the amendment did not edit still shares one keyword across a range of superseded IDs.
Evidence: docs/engineering/rfcs/0008-repository-build-release-rollout.md:374 reads "the since-superseded REQ-BLD-113 to 115, now REQ-BLD-134 to 136"; REQ-BLD-113, 114 and 115 are all superseded rows, and only 113 has the keyword before it. The edited records (lines 45-46, 69, 111-112, 176 and 201-202) do split the keyword per ID. check:refs accepts the range form, so this is change-record precision, not a citation error.
Resolution condition: The v1.46 clause is narrowed to the records it edits, or rollout line 374 gives each superseded ID its own keyword, or the author answers that range syntax counts as one keyword per ID.
```

### Pass 1

None.

### Pass 2

None.

### Pass 3

None.

### Pass 4

None.

## REV-0008-04: Disposition Ledger

| ID | Code | Disposition | Evidence |
| --- | --- | --- | --- |
| `R1-REC-01` | `REC` | `Fixed` (verified) | `59b558aa`, `rfcs/0008-repository-build-release.md:57-67`: the entry names the `REF-0008-01` edits, successor `REQ-BLD-239` of `095`, `REQ-BLD-132` of `093`, the `190`/`191`/`194` to `275`/`276`/`233` pairing (matches rows 190 -> 231 -> 275, 191 -> 232 -> 276, 194 -> 233), the RFC-0012 and `F-BLD-061` items and `BLD-5`; "IDs kept" is gone; inline `Versions:` holds v1.46, v1.45 and the history pointer |
| `R1-REC-02` | `REC` | `Fixed` (verified) | `59b558aa`, rollout lines 111-114: "their later successors REQ-BLD-239 and REQ-BLD-132 add obligations #47 did not build"; `095` and `093` were superseded after #47's v1.17 |
| `R1-REC-03` | `REC` | `Fixed` (verified) | `59b558aa`, rollout lines 293-298: both items leave "Still needed"; `rfcs/0012-search.md:306-308` cite `REQ-BLD-124` and `125`, `F-BLD-061` lists `REQ-BLD-117` to `127`, `git grep -w` finds no `REQ-BLD-065` or `096` in those files; the open `release.yml` and `npm run release:sign` work is restated and stays under "Release signing and two-stage workflow scaffolding" |
| `R1-REC-04` | `REC` | `Deferred` (verified) | `#575` is open and lists tests for `REQ-BLD-242` and `REQ-BLD-243` implementing `TC-0008-08` and `TC-0008-97` |

The ledger covers every Round 1 ID within its allowed dispositions and is
`P11` clean. The delta is one non-squashed commit on top of the committed
Round 1 reports; no rewrite was found.

## REV-0008-05: Verification evidence

- `git log --oneline` and `git show 59b558aa -- rfcs/0008-repository-build-release.md
  docs/engineering/rfcs/0008-repository-build-release-rollout.md`; parent
  `8ac3fa0b`, HEAD equals the pinned SHA.
- `git diff 47112b73 59b558aa -- agents/rules/build.md`: `BLD-5` now reads
  "`227`, `229`, `234` and `243`"; generated copies under `.claude/`,
  `.cursor/` and `.agents/` match.
- `git grep -n` at `59b558aa` for `REQ-BLD-113` in the rollout (line 374)
  and `REQ-SRC-118` in `rfcs/0012-search.md` (lines 306-307), read by hand.
- `git grep -w -E "REQ-BLD-(065|096)"` over `rfcs/0012-search.md`,
  `docs/engineering/rfcs/0012-search-test-plan.md` and `docs/features.json`:
  no hits.
- `npm run --silent rfc -- 0008 --req` for `REQ-BLD-093` and `REQ-BLD-132`.
- `REQ-GOV-034`: `D717a-005`, `D7141-136` and `D1062-001` exist in
  `git show 59b558aa:docs/decisions.md`.
- `gh issue view 575`: open, holds the `R1-REC-04` item.
- `npm run check:refs` on the three changed files: 0 blocking, 7 legacy
  session-shorthand warnings on unchanged lines.
- `npm run lint:md` on the RFC and rollout: 0 issues.
- `P11`: the delta holds no personal address, local path, corpus text or
  session label.
