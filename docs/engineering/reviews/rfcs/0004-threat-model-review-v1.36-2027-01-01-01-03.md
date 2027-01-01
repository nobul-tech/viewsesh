# RFC-0004 Review: Threat model (v1.36)

- Review of: [RFC-0004](../../../../rfcs/0004-threat-model.md)
- Normative status: Non-normative review record (requirements live exclusively
  in RFC-0004)

## REV-0004-01: Round summary and verdict

```text
VERDICT: pass
TARGET: rfcs/0004-threat-model.md v1.36 with docs/engineering/rfcs/0004-threat-model-test-plan.md and -history.md at c36ea68f (whole amendment 410b444a..c36ea68f, #502)
ROUND: 3
PASSES: 0, 1, 2, 3, 4
SUBAGENTS: 5 dispatched, 5 completed
OBJECTIONS: 0
CORRECTIONS: 0
RISKS: 0 (0 resolved, 0 unresolved)
RECOMMENDATIONS: 0 (0 resolved, 0 unresolved)
UNRESOLVED-FEEDBACK: 0
DISPOSITION-LEDGER: complete
BLOCKING: none
EVIDENCE: pinned commit c36ea68f2712ebd4aaf64cd99522024037ec8ce7b7b90301bc87b21d1aa91a92 on base 410b444a82a4085d85437af152439c54cb9eb55aec867188ce4a28a686d0b4b3; history rewrite flagged and re-verified: Rounds 1 and 2 reviewed this change at 5fe7d29b and 8f24f11a inside the RFC-0008 review, the unpushed branch was then replayed onto 410b444a, and git diff --stat 8f24f11a 28d2bd79 and git diff --stat 28d2bd79 c36ea68f over rfcs/0004-threat-model.md, its test plan and its history print nothing, as does git diff --stat 174e6548 410b444a over the same files; files read at c36ea68f: rfcs/0004-threat-model.md (frontmatter, Versions, row REQ-SEC-199 at line 137, row T13 at line 243), docs/engineering/rfcs/0004-threat-model-test-plan.md (TC-0004-01), docs/engineering/rfcs/0004-threat-model-history.md (v1.33 entry), rfcs/0008-repository-build-release.md (rows REQ-BLD-231, 232, 274 to 278), docs/engineering/rfcs/0008-repository-build-release-reference.md (REF-0008-30), docs/decisions.md (D2f16-012, D2f16-014, D2f16-043, D65ce-018, D1062-001), docs/engineering/rfc-index.json (version 1.36); checks: npm run lint:md on the three RFC-0004 files with the RFC-0008 files (0 issues), npm run audit:refs (19 blocking superseded-req citations under tools/ci and tools/repo-check only, none in RFC-0004), git status --porcelain empty before and after the passes; no finding in any round; sibling RFC-0008 v1.45 reviewed in the same round
REPORT: docs/engineering/reviews/rfcs/0004-threat-model-review-v1.36-2027-01-01-01-03.md, docs/engineering/reviews/rfcs/0008-repository-build-release-review-v1.45-2027-01-01-01-03.md
```

## REV-0004-02: Subagent dispatch and consolidation

- **Pinned commit:** `c36ea68f2712ebd4aaf64cd99522024037ec8ce7b7b90301bc87b21d1aa91a92`
  on base `410b444a`. The tree was clean at dispatch and after the passes.
- **Why this RFC has a report:** the pull request for #502 changes two RFC
  files, and the pull request gate wants one report per changed RFC number
  in a synchronized round. The change edits one citation inside a
  requirement row, so the mechanical exemption does not apply.
- **The change under review:** row `REQ-SEC-199` cites RFC-0008
  `REQ-BLD-275` where it cited the superseded `REQ-BLD-231`; row `T13` maps
  `REQ-BLD-274` to `278`, drops `231` and `232`, repoints one citation pair
  and gains one sentence on the fast track, re-pins under an approval by
  exception and the advisory block; a v1.36 `Versions:` entry; `v1.33`
  archived; `TC-0004-01`'s citation repointed. No requirement changed
  behavior, and `REQ-SEC-199` keeps its ID as a superseded-ID citation
  cleanup logged in `Versions:` (`D1062-001`).
- **Dispatch:** 5 verification workers dispatched in one batch, 5 completed,
  no retry, one per pass (0 to 4). The same workers and the same
  orchestrator covered the sibling RFC-0008 review of this round; each
  worker reported on this RFC in a section of its own.
- **Raw new findings:** 0 from every pass. Consolidated: 0.
- **Observations kept out of the findings** (text unchanged since Round 1,
  not blocking, so outside what Round 3 may raise):
  - In `T13` the clause "while no other advisory of that rating covers it"
    is cited to `D2f16-014` and `REQ-BLD-275`. The condition's own decision
    is `D2f16-043`, which `REQ-BLD-275` and `REF-0008-30` carry, and both
    are cited in the same sentence.
  - "fails the gate (REQ-BLD-277, 278)" groups the `ci:pin-bump` row under
    "the gate"; `REQ-BLD-278` lists a covered candidate as waiting.
- **Prose nits routed to `doc-reviewer`:** none.
- **Cross-pass trade-offs:** none arose.
- **Halts:** none applies; this RFC's open total is 0 in every round.

## REV-0004-03: Consolidated findings

None.

## REV-0004-04: Disposition Ledger

This RFC has no earlier persisted round and no finding to answer. Rounds 1
and 2 of the review for #502 read this change inside the RFC-0008 review,
before the persistence rule reached the branch's base, and raised no finding
on it, so the author's ledgers hold no ID for RFC-0004 and the audit table
has no row. The ledger is complete in that sense.

| ID | Code | Disposition | Evidence |
| --- | --- | --- | --- |
| none | none | none | No Round 1 or Round 2 finding names RFC-0004. |

## REV-0004-05: Verification evidence

- Commands, all read-only, run against the pinned commit:
  `git diff --word-diff=porcelain -U0 410b444a c36ea68f` over
  `rfcs/0004-threat-model.md`, its test plan and its history;
  `git diff --stat` over the same three files for `8f24f11a..28d2bd79`,
  `28d2bd79..c36ea68f` and `174e6548..410b444a` (all empty);
  `npm run --silent rfc -- 8 --req` for rows `REQ-BLD-274` to `278` and
  `--reqs --active` (rows `270` to `278` active, `231` and `232`
  superseded).
- Pass 0: the repointed citation in `REQ-SEC-199` attaches to the
  version-scoped approval rule that `REQ-BLD-275` now holds; the word diff
  shows one changed token in the row; every `D*` ID on an added line exists
  at the pinned commit.
- Pass 1: the v1.36 entry names each part of the diff and nothing else;
  three inline entries and the pointer "Older versions (v1.0 to v1.33)";
  the archived `v1.33` entry equals the base text word for word; frontmatter
  `version` is `"1.36"`.
- Pass 2: `T13` lists `REQ-BLD-270` to `278` and neither `231` nor `232`;
  each listed ID is an active row of RFC-0008.
- Pass 3: each clause of the sentence added to `T13` states what its cited
  row says (`REQ-BLD-274`, `275`, `277`, `278`), and the pointer to
  `REF-0008-30` holds after this round's changes to that section.
- Pass 4: `TC-0004-01` cites `REQ-BLD-275`; no citation of `REQ-BLD-231` or
  `232` is left in `rfcs/0004-threat-model.md`; `npm run lint:md` reports 0
  issues; `docs/engineering/rfc-index.json` gives version `1.36`.
- Not checked: `npm run check`, tests and generators (read-only round).
- Repairs by the calling session to this report: none at the time of
  writing.
