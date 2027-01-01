# RFC-0008 Review: Repository, build and release (v1.45)

- Review of: [RFC-0008](../../../../rfcs/0008-repository-build-release.md)
- Normative status: Non-normative review record (requirements live exclusively
  in RFC-0008)

## REV-0008-01: Round summary and verdict

```text
VERDICT: pass
TARGET: rfcs/0008-repository-build-release.md v1.45 with docs/engineering/rfcs/0008-repository-build-release-test-plan.md, -reference.md, -rollout.md and -history.md at c36ea68f (whole amendment 410b444a..c36ea68f, #502; Round 3 delta 28d2bd79..c36ea68f)
ROUND: 3
PASSES: 0, 1, 2, 3, 4
SUBAGENTS: 5 dispatched, 5 completed
OBJECTIONS: 0
CORRECTIONS: 0
RISKS: 15 (15 resolved, 0 unresolved)
RECOMMENDATIONS: 13 (13 resolved, 0 unresolved)
UNRESOLVED-FEEDBACK: 0
DISPOSITION-LEDGER: complete
BLOCKING: none
EVIDENCE: pinned commit c36ea68f2712ebd4aaf64cd99522024037ec8ce7b7b90301bc87b21d1aa91a92 on base 410b444a82a4085d85437af152439c54cb9eb55aec867188ce4a28a686d0b4b3; history rewrite flagged and re-verified: Round 1 reviewed 5fe7d29b and Round 2 reviewed 8f24f11a, after which the unpushed branch was replayed onto 410b444a, where 8f24f11a is 28d2bd79; git diff --stat 8f24f11a 28d2bd79 over rfcs/0008-repository-build-release.md, rfcs/0004-threat-model.md and their supplements prints nothing, git diff --stat 174e6548 410b444a over the same files prints nothing and git merge-base 410b444a c36ea68f is 410b444a, so the text Round 2 reviewed in full is the text of the replayed commit and the base gives the same amendment diff; Round 3 delta commits 4a37a603 (Round 2 fixes) and c36ea68f (source note on decision row D2f16-042); files read at c36ea68f: rfcs/0008-repository-build-release.md (Versions, rows REQ-BLD-233, 236, 270, 274 to 278, lines 1205 to 1213, 1777, 2119 to 2122), its test plan (TC-0008-113 to 118), reference (REF-0008-20, 29, 30) and rollout (REF-0008-01) supplements, rfcs/0004-threat-model.md (REQ-SEC-199, T13), docs/decisions.md (D2f16-012, D2f16-014, D2f16-042, D2f16-043 and the 26 D* IDs on lines the amendment adds, each present once at the pinned commit), docs/engineering/context-profiles.md (rfc-reviewer row 358789 of 360000), .github/workflows/pins.yml, .github/tool-pins.json, tools/ci/src/dependency-gate.ts, tools/ci/src/codeql-pin.ts; live public reads on 2027-01-01 of issue #517 with comment 8269300727 and of the reviewed global advisories for @xmldom/xmldom; checks: npm run lint:md on the eight changed RFC and supplement files (0 issues), npm run audit:refs (19 blocking superseded-req citations under tools/ci and tools/repo-check only, repointed by plan in the failing-test commit), git status --porcelain empty before and after the passes; Round 2 Disposition Ledger audited, 12 of 12 IDs verified on disk; sibling RFC-0004 v1.36 reviewed in the same round
REPORT: docs/engineering/reviews/rfcs/0004-threat-model-review-v1.36-2027-01-01-01-03.md, docs/engineering/reviews/rfcs/0008-repository-build-release-review-v1.45-2027-01-01-01-03.md
```

## REV-0008-02: Subagent dispatch and consolidation

- **Pinned commit:** `c36ea68f2712ebd4aaf64cd99522024037ec8ce7b7b90301bc87b21d1aa91a92`
  on base `410b444a`. The tree was clean at dispatch and after the passes.
- **Earlier rounds:** Round 1 (30 findings) and Round 2 (12 new findings,
  all 30 Round 1 IDs verified) ran before the persistence rule reached this
  branch's base, so this is the first persisted report of the amendment. The
  counts in the block are cumulative over the three rounds: 1 objection and
  13 corrections closed in earlier rounds or verified here, 15 risks and 13
  recommendations.
- **History rewrite:** flagged in `EVIDENCE:`. The replay changed no byte of
  either RFC or of any supplement, and the base's copies of those files equal
  the earlier base's, so Round 2's full-diff review holds for `28d2bd79`.
- **Dispatch:** 5 verification workers dispatched in one batch, 5 completed,
  no retry: Pass 0 (precision, evidence, verifiability), Pass 1 (framing,
  governance form, alternatives), Pass 2 (interfaces and bounds), Pass 3
  (security and supply chain) and Pass 4 (operability, rollout,
  verification). Each worked read-only on the Round 2 findings its pass
  owned or shared, on the words the Round 2 fixes changed, and on the
  RFC-0004 change. One orchestrator ran the round for both RFCs of the
  pull request.
- **Raw new findings:** 0 from every pass. Consolidated: 0.
- **Observations kept out of the findings** (each on wording that Round 2
  prescribed, or outside the changed words):
  - `TC-0008-117`'s malformed `ghsa_id` fixture holds no character that
    `REQ-BLD-270`'s rejected-value form escapes, so its form is the text
    inside double quotes. The control still tells a raw print from the form
    ("only in ... rejected-value form"), and `TC-0008-113` uses the same
    fixture. A test author may add a `#` or a line break to the fixture.
  - `REF-0008-30` item 9 says "for a toolchain pin REQ-BLD-277 reads both
    sources"; for Node and Python the row sends no global request, which
    item 2 of the same list records.
  - `REF-0008-30` item 11's "the rows name none" is true of the rows it
    names (`REQ-BLD-277`, `278`); `REQ-BLD-273` names `per_page=100` for a
    different read.
  - The comment on issue #517 describes the ruling and the supplement
    section in words and says both arrive with the pull request for #502;
    it does not write `D2f16-042` or `REF-0008-29`, which do not exist on
    the default branch yet. The point Round 2 asked for is there.
  - `REF-0008-29`'s sentence that the commander's confirmation is pending
    stays by the session commander's instruction until issue #517 settles
    the wider question that `docs/decisions.md` now records on row
    `D2f16-042`. Not raised.
  - The Round 3 Disposition Ledger was written before the fixes were
    committed and so gives `file:line` without the delta commit; the delta
    commit is `4a37a603`, and every entry was verified against it.
- **Prose nits routed to `doc-reviewer`:** none.
- **Cross-pass trade-offs:** none arose.
- **Halts:** none applies. Open totals by round: 30, 12, 0.

## REV-0008-03: Consolidated findings

None. No pass raised a new finding on the words the Round 2 fixes changed,
and no blocking defect was found on unchanged text.

## REV-0008-04: Disposition Ledger

Every Round 2 ID has an entry with an allowed disposition, and each was
verified at `c36ea68f`. `RFC` is `rfcs/0008-repository-build-release.md`;
`TP`, `REF` and `ROLL` are its test-plan, reference and rollout supplements
under `docs/engineering/rfcs/`. The ledger holds no `P11` defect.

| ID | Code | Disposition | Evidence |
| --- | --- | --- | --- |
| `R2-COR-01` | `COR` | `Fixed` | `4a37a603`, `TP:131` (`TC-0008-115`): "a `high` entry for that package whose range reads `< 0.9.14.1` exits 1 ... while the same range on a `medium` entry leaves the move passing". Equals the Round 2 words. Both outcomes recomputed from the row's fixture against `RFC:177` and `RFC:192`; two test authors reach the same two cases. |
| `R2-COR-02` | `COR` | `Fixed` | `4a37a603`, `RFC:1777` ("for v1.42 and v1.45, and the v1.43 CodeQL ownership record") and `RFC:2121-2122` ("`v1.34`, `v1.42`, `v1.45`, and the `v1.43` CodeQL ownership record"). Agrees with `ROLL:9-10` and `ROLL:273`. Ripple check of 23 RFC lines that describe a supplement's contents: none wrong. |
| `R2-RISK-01` | `RISK` | `Fixed` | `4a37a603`, `TP:133` (`TC-0008-117`): "the identifier and the range, both in rejected-value form," and the control with a malformed `ghsa_id` and one with none, placed before the `>= 4.0.0 and < 4.40.0.1` case. Expected prints computed from `RFC:180`: the quoted text, and `absent`. |
| `R2-RISK-02` | `RISK` | `Residual risk recorded` | `REF:1974-1979` (`REF-0008-30` item 6): the HTTP 404 sentence as prescribed. Owner: the maintainer (`REF:1936`). Revisit trigger: "Revisit at the first such failure." Action and retest named; agrees with `RFC:192` and `RFC:193`. |
| `R2-RISK-03` | `RISK` | `Residual risk recorded` | `REF:1997-2003` (`REF-0008-30` item 9): both sentences as prescribed. Owner: the maintainer (`REF:1936`). Revisit trigger extended ("or to a version that such an advisory covers"). Agrees with `RFC:177`, `RFC:192` and `D2f16-043`. |
| `R2-RISK-04` | `RISK` | `Residual risk recorded` | `REF:1930-1934` (`REF-0008-30`, after the table): the prescribed sentence plus "Owner: the maintainer." Revisit trigger: the first edit of the table outside an RFC-0008 amendment. `RFC:1207-1213` says of `REF-0008-07` what the sentence attributes to it; issue #517 holds the rule (live read). |
| `R2-REC-01` | `REC` | `Adopted` | `TP:133` (`TC-0008-117`, property case): "pre-release bounds, versions on a bound and malformed texts included ... and each malformed text is reported unreadable". Names the three input classes of `REQ-BLD-236` (`RFC:290`). |
| `R2-REC-02` | `REC` | `Adopted` | `REF:1890-1892` (`REF-0008-30`, "Fast track"): the three identifiers with rating and range. Equal to `TP:131` string for string, and to a live read of the reviewed global advisories on 2027-01-01. |
| `R2-REC-03` | `REC` | `Adopted` | `RFC:66-67` (v1.45 `Versions:` entry): "and adds S29, `REF-0008-30` (rationale and residual risks, `D2f16-043`) and entries in `REF-0008-01` and `20` with their citations." One inline entry and the history pointer. |
| `R2-REC-04` | `REC` | `Adopted` | `REF:2015-2018` (`REF-0008-30` item 11): "passes one page at the page size the gate requests (the rows name none; `cli/cli` held 26 entries on 2027-01-01)". The repository advisories request at `tools/ci/src/dependency-gate.ts:322` carries no `per_page`. |
| `R2-REC-05` | `REC` | `Adopted` | `ROLL:274-275` ("tracker: #502 for the first two, and for the last two the daily `pins.yml` run and pull request #487") and `ROLL:281` ("TC-0008-114, 115, 117 and 118"). `.github/workflows/pins.yml:6` runs once a day; four steps, each with an owner. |
| `R2-REC-06` | `REC` | `Adopted` | Comment 8269300727 on issue #517 (live read, created 2027-01-01): asks the RFC-0000 amendment where the preserved text of a superseded row may live. `docs/decisions.md:505` cites `#517` for the open question. No file change. |

## REV-0008-05: Verification evidence

- Commands, all read-only, run against the pinned commit:
  `git status --porcelain` (empty before dispatch, after the passes and
  before this report was written); `git rev-parse` for the five commits
  named above; `git diff --stat 8f24f11a 28d2bd79` and
  `git diff --stat 174e6548 410b444a` over both RFCs and their supplements
  (both empty); `git merge-base 410b444a c36ea68f`;
  `git diff --word-diff=porcelain -U0 28d2bd79 c36ea68f` over the RFC, its
  test-plan, reference and rollout supplements and `docs/decisions.md`;
  `npm run --silent rfc -- 8 --req` for rows `REQ-BLD-236`, `270` and `274`
  to `278`; `wc -m` on the RFC file (256,680 characters at the pinned
  commit, 256,626 at `28d2bd79`: +19 and +35, citations only).
- Checks: `npm run lint:md` over the eight changed RFC and supplement files
  reports 0 issues; `npm run audit:refs` exits `1` with 19 blocking hits, all
  `[superseded-req]` citations of the two superseded rows under `tools/ci/`
  and `tools/repo-check/`, which the first step of the rollout record
  (`ROLL:277-279`) repoints in the failing-test commit.
- `REQ-GOV-034`: 26 distinct `D*` IDs stand on lines the amendment adds to
  the two RFCs and the RFC-0008 supplements; each has exactly one row in
  `docs/decisions.md` at the pinned commit.
- Coverage and red first: every `if ... then` and failure clause of rows
  `REQ-BLD-274` to `278` maps to a case in `TC-0008-114` to `118`; the two
  gaps Round 2 found are closed and the delta opened none. The two new
  controls fail on the code at the pinned commit, which has no fast track
  on the version-scoped path (`tools/ci/src/dependency-gate.ts:513-521`)
  and no range reader.
- Budget: the `rfc-reviewer` profile row for RFC-0008 reads 358,789 of
  360,000 (`docs/engineering/context-profiles.md`).
- Hygiene: the lines the Round 3 delta adds to the RFC and its supplements
  hold no personal address, local path, session label or transcript text.
- Not checked: `npm run check`, tests and generators (read-only round); the
  generated files in the delta; the word-for-word copies in `REF-0008-29`
  (a separate verifier passed them before Round 2); which repository states
  answer HTTP 404 on the advisories endpoint; the `cli/cli` count of 26,
  which rests on the Round 2 read of 2027-01-01.
- Repairs by the calling session to this report: none at the time of
  writing.
