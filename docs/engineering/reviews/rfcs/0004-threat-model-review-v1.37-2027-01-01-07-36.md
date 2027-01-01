# RFC-0004 Review: Threat model (v1.37)

- Review of: [RFC-0004](../../../../rfcs/0004-threat-model.md)
- Normative status: Non-normative review record (requirements live exclusively
  in RFC-0004)

## REV-0004-01: Round summary and verdict

```text
VERDICT: pass
TARGET: rfcs/0004-threat-model.md v1.37 with docs/engineering/rfcs/0004-threat-model-history.md, delta 755cc07b..deecdcf (commit d244dc41), pinned head deecdcfce6b504c97c410efd3efede408e134f87209950107b0d8ecb3f394cb8, #528
ROUND: 5
PASSES: 0, 1, 2, 3, 4
SUBAGENTS: 5 dispatched, 5 completed
OBJECTIONS: 0
CORRECTIONS: 0
RISKS: 0 (0 resolved, 0 unresolved)
RECOMMENDATIONS: 0 (0 resolved, 0 unresolved)
UNRESOLVED-FEEDBACK: 0
DISPOSITION-LEDGER: complete
BLOCKING: none
EVIDENCE: rfcs/0004-threat-model.md (frontmatter, Versions v1.37, T16, Supplements), docs/engineering/rfcs/0004-threat-model-history.md, docs/engineering/rfcs/0004-threat-model-test-plan.md, rfcs/0040-governance-lifecycle.md REQ-GOV-071 to 074, 077, 078 at deecdcf, docs/decisions.md D1062-001 and D2f16-048 at deecdcf, D2f16-036, npm run check:refs (0 blocking), npm run lint:md (0 issues)
REPORT: docs/engineering/reviews/rfcs/0000-rfc-process-review-v1.11-2027-01-01-07-36.md, docs/engineering/reviews/rfcs/0004-threat-model-review-v1.37-2027-01-01-07-36.md, docs/engineering/reviews/rfcs/0005-agent-harness-review-v1.37-2027-01-01-07-36.md, docs/engineering/reviews/rfcs/0014-harness-evaluation-review-v1.17-2027-01-01-07-36.md, docs/engineering/reviews/rfcs/0018-harness-claude-code-review-v1.4-2027-01-01-07-36.md, docs/engineering/reviews/rfcs/0040-governance-lifecycle-review-v1.13-2027-01-01-07-36.md, docs/engineering/reviews/rfcs/0041-github-issue-governance-review-v1.10-2027-01-01-07-36.md
```

## REV-0004-02: Subagent dispatch and consolidation

- Pinned commit: `deecdcfce6b504c97c410efd3efede408e134f87209950107b0d8ecb3f394cb8`
  (base `755cc07b`). The delta for this RFC is one commit, `d244dc41`.
- Dispatch: five isolated read-only pass workers (Pass 0 to Pass 4) ran in
  parallel on the same delta, each with its pass rubric and the instruction to
  read the whole sentence around every changed citation. All five completed on
  the first attempt, and none needed a retry.
- Scope: verification only, blocking findings only (`D2f16-036`, from round 4
  on).
- Consolidation: all five passes reported no blocking finding. There were no
  duplicates to merge and no cross-pass trade-offs to resolve.
- Non-blocking observations were dropped under `D2f16-036`; none routes to
  `doc-reviewer` as a defect. They were the appositive "the successors of"
  placed after all four IDs in the `v1.37` entry, and the pronoun "its" in
  "sets its `## Supplements` range".

## REV-0004-03: Consolidated findings

None.

What each pass confirmed about the delta:

- Pass 0:
  - Every changed citation is present at the pinned head.
  - `REQ-GOV-072`, `074`, `077` and `078` are active rows.
  - `REQ-GOV-071` reads "Superseded by REQ-GOV-077 (v1.12)" and `REQ-GOV-073`
    reads "Superseded by REQ-GOV-078 (v1.12)".
  - `D1062-001` and `D2f16-048` are present in `docs/decisions.md`, and
    neither is superseded.
  - The `v1.37` entry describes the delta accurately.
  - The 21 lines of the `v1.34` entry moved to the history file unchanged.
- Pass 1:
  - Three `Versions:` entries stay inline (`v1.37`, `v1.36`, `v1.35`).
  - The "Older versions" pointer, the history intro and `## Supplements` all
    read `v1.0` to `v1.34`. `## Supplements` had read `v1.32` at the base,
    which was stale.
  - The change is a citation-only cleanup that keeps its IDs (`D1062-001`,
    `P12`). No `REQ-*` row of RFC-0004 changed.
- Pass 2:
  - The four compiled indexes named in `T16` map one to one to the cited rows:
    - `REQ-GOV-077` compiles `rfc-summary.md`.
    - `REQ-GOV-072` compiles `rfc-index.json`.
    - `REQ-GOV-074` compiles `active-decisions.md`.
    - `REQ-GOV-078` compiles `governance-index.json`.
  - The successors' new interfaces carry no prose, so the sentence that the
    indexes "carry repository-authored prose" stays true:
    - The overflow lines of `REQ-GOV-077` give a file or row name, sizes and
      caps.
    - The `overflows` entries of `REQ-GOV-078` hold a path `subject`, numbers
      and a `since` that is 12 hexadecimal characters or `none`.
- Pass 3:
  - `T16` loses no security control. The superseded rows defined no
    sanitization or trust control that the successors drop.
  - The untrusted-data mitigation (`D7141-029`) still covers every field the
    successors add.
  - The new `Versions:` entry is `P11` clean. The moved `v1.34` entry is a
    verbatim archive.
- Pass 4:
  - `docs/engineering/rfcs/0004-threat-model-test-plan.md` (`TC-0004-01`) covers
    only `REQ-SEC` rows and never cited the swapped IDs.
  - `check:refs` over the RFC, its history and its test plan reports 0
    blocking.
  - `lint:md` over the two changed files reports 0 issues.
  - No rollout, migration or consumer dependency changes.

## REV-0004-04: Disposition Ledger

RFC-0004 entered pull request #528 at this synchronized Round 5. It has no
earlier round in this pull request, so no prior finding awaits disposition.
The committed report `0004-threat-model-review-v1.36-2027-01-01-01-03.md`
belongs to #502, reached `VERDICT: pass` there and carries no open finding
into this delta.

## REV-0004-05: Verification evidence

- `git rev-parse HEAD` in the worktree printed the pinned head
  `deecdcfce6b504c97c410efd3efede408e134f87209950107b0d8ecb3f394cb8`.
- Inspected the delta with
  `git diff 755cc07b..deecdcf -- rfcs/0004-threat-model.md docs/engineering/rfcs/0004-threat-model-history.md`
  (commit `d244dc41`).
- `npm run --silent rfc -- 40 --req REQ-GOV-071,REQ-GOV-072,REQ-GOV-073,REQ-GOV-074,REQ-GOV-077,REQ-GOV-078`
  confirmed the supersession pairs and which file each row compiles.
- `git show deecdcf:docs/decisions.md` confirmed that `D1062-001` and
  `D2f16-048` are present and not superseded.
- `npm run check:refs` over `rfcs/0004-threat-model.md`,
  `docs/engineering/rfcs/0004-threat-model-history.md` and
  `docs/engineering/rfcs/0004-threat-model-test-plan.md` reported 0 blocking,
  0 warning and 0 waivers.
- `npm run lint:md -- rfcs/0004-threat-model.md docs/engineering/rfcs/0004-threat-model-history.md`
  reported 0 issues.
- `git status --porcelain` printed nothing at dispatch and nothing after the
  workers finished, so no worker changed a file.
- The orchestrator cross-checked all five pass results against the diff and
  the rows named above, and they agree.
