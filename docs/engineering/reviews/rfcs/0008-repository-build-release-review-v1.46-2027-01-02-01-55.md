# RFC-0008 Review: Repository, build and release (v1.46)

- Review of: [RFC-0008](../../../../rfcs/0008-repository-build-release.md)
- Normative status: Non-normative review record (requirements live exclusively
  in RFC-0008)

## REV-0008-01: Round summary and verdict

```text
VERDICT: fail
TARGET: 47112b7363b7418e73558fe4239a69ad2c74afb03178a4de8722294af46fea55..c5c151dcfbccdde5c4a1abaead5f16ded82e325013ff2d3779268e76ba98caae (rfcs/0008-repository-build-release.md, docs/engineering/rfcs/0008-repository-build-release-rollout.md; #477)
ROUND: 1
PASSES: 0, 1, 2, 3, 4
SUBAGENTS: 5 dispatched, 5 completed
OBJECTIONS: 0
CORRECTIONS: 0
RISKS: 0 (0 resolved, 0 unresolved)
RECOMMENDATIONS: 4 (0 resolved, 4 unresolved)
UNRESOLVED-FEEDBACK: 4
DISPOSITION-LEDGER: none
BLOCKING: none
EVIDENCE: rfcs/0008-repository-build-release.md and docs/engineering/rfcs/0008-repository-build-release-rollout.md diffed base..c5c151dc; REQ-BLD-065, 079, 087, 088, 093, 095, 096, 130 to 132, 190, 191, 194, 228, 231 to 233, 239, 242, 243, 275, 276 rows; rfcs/0004-threat-model.md T13, T14; docs/features.json F-BLD-061; docs/traceability.md; rfcs/0012-search.md; agents/rules/build.md; D1062-001 in docs/decisions.md at c5c151dc; check:refs (0 blocking), lint:md (0 issues)
REPORT: docs/engineering/reviews/rfcs/0005-agent-harness-review-v1.39-2027-01-02-01-55.md, docs/engineering/reviews/rfcs/0008-repository-build-release-review-v1.46-2027-01-02-01-55.md, docs/engineering/reviews/rfcs/0014-harness-evaluation-review-v1.18-2027-01-02-01-55.md, docs/engineering/reviews/rfcs/0015-agentic-development-review-v1.18-2027-01-02-01-55.md, docs/engineering/reviews/rfcs/0016-change-delivery-lifecycle-review-v1.12-2027-01-02-01-55.md
```

Round 1 of a citation-only amendment (`#477`, `D1062-001`). Every swapped
citation names the correct current successor and keeps the meaning of the
text around it, and no live text still cites superseded `REQ-BLD-079`,
`REQ-BLD-228` or `REQ-BLD-095`. No `OBJ`, `COR` or `RISK` remains. The
verdict is `fail` only because four `REC` items need a Round 2 disposition
(`REQ-GOV-023`).

## REV-0008-02: Subagent dispatch and consolidation

- Pinned SHA: `c5c151dcfbccdde5c4a1abaead5f16ded82e325013ff2d3779268e76ba98caae`
  (worktree `HEAD`, clean tree), base
  `47112b7363b7418e73558fe4239a69ad2c74afb03178a4de8722294af46fea55`.
- Dispatch: Pass 0 ran first as one read-only `general-purpose` worker
  (Claude Code offers no `research` type); it reported localized findings
  only, so Passes 1 to 4 fanned out in parallel as four isolated read-only
  workers. Five dispatched, five completed, zero retries.
- Duplicates merged: the Versions-entry omission came from Pass 0 (`REC`),
  Pass 1 (`COR`) and Pass 4 (`REC`) and is consolidated as `R1-REC-01`. The
  stale "Still needed" items came from Pass 3 and Pass 4 and are consolidated
  as `R1-REC-03`.
- Cross-pass resolution: Pass 1 rated the Versions-entry omission `COR`.
  `REQ-GOV-016` to `018` set no rule that supplement edits be logged in the
  owning RFC's `Versions:` entry, and the entry states nothing false about
  the RFC body, so the item is an incomplete change record rather than a
  factual, citation, ID or arithmetic error; it is demoted to `REC`.
- Dropped: Pass 1's `REC` asking the v1.46 entry to name its authoring
  mission. The entry cites the permanent issue `#477`, which `D8326-024` and
  `P11` prefer over session-relative mission labels; the frontmatter
  `authors:` list ending at v1.31 is untouched base text outside this
  amendment's scope.
- Routed to `doc-reviewer` (all four of Passes 0, 1, 2 and 4 noted it):
  `rfcs/0008-repository-build-release.md` line 469, rewrapped by the swap,
  runs past 80 characters; `npm run lint:md` passes, so it is a wrap nit
  only. Pass 0 also noted the repeated "since-superseded" qualifiers in the
  rollout supplement read heavily; they carry the lineage syntax the
  reference checker reads, so they stay.

## REV-0008-03: Consolidated findings

### Pass 0

```text
[R1-REC-01] Pass 0 | rfcs/0008-repository-build-release.md:57-61 (Versions, v1.46) | Authority: D1062-001, P12, REQ-GOV-016
Finding: The v1.46 entry records only the RFC-body swaps and omits the rollout supplement edits of the same amendment, one of which corrects a successor mapping. The supplement keeps no change log of its own, so the correction is recorded nowhere.
Evidence: The diff changes docs/engineering/rfcs/0008-repository-build-release-rollout.md at the v1.6, v1.7, v1.17, v1.21 and v1.27 "Made by" records and one "Still needed" item: REQ-BLD-095 now cites successor REQ-BLD-239 (lines 69 and 111-112), and "since-superseded REQ-BLD-190, 191 and 194, now REQ-BLD-233, 275 and 276" becomes "... now REQ-BLD-275, 276 and 233" (lines 200-202), matching the rows (190 -> 231 -> 275, 191 -> 232 -> 276, 194 -> 233); the base order was wrong. The entry also says "IDs kept" although no requirement row changed. The companion BLD-5 edit in agents/rules/build.md is likewise unrecorded.
Resolution condition: The v1.46 entry (kept within three inline entries) also names the REF-0008-01 citation cleanups, including the REQ-BLD-095 -> REQ-BLD-239 successor and the corrected 275, 276 and 233 order; or the author answers why the pull request record suffices.
```

### Pass 1

None beyond `R1-REC-01` (merged above).

### Pass 2

```text
[R1-REC-02] Pass 2 | docs/engineering/rfcs/0008-repository-build-release-rollout.md:107-112 (REF-0008-01, v1.17 record) | Authority: P8, P17
Finding: The pull request #47 record now says tools/repo-check's checks cover "the since-superseded REQ-BLD-095, now REQ-BLD-239". REQ-BLD-239 adds obligations #47 could not have built (exact required-job needs, the derived report-failure condition, no if: on required jobs, the best-effort carve-out and the workflow-check defect table), so a reader can take the record as a claim that #47 enforces REQ-BLD-239.
Evidence: Row REQ-BLD-095 covers report-failure issue opening only; row REQ-BLD-239 adds the needs, condition, if: and runs-on defect table. The same "since-superseded X, now Y" form already stands for REQ-BLD-093 / REQ-BLD-132, so this follows existing practice rather than misstating the successor.
Resolution condition: The record reads so that the successor is named without implying #47 implemented it (for example "REQ-BLD-095, since superseded by REQ-BLD-239"), or the author answers that "now" names only the successor.
```

### Pass 3

None beyond `R1-REC-03` (merged under Pass 4).

### Pass 4

```text
[R1-REC-03] Pass 4 | docs/engineering/rfcs/0008-repository-build-release-rollout.md:358-363 (REF-0008-01, "Still needed") | Authority: P8, P17
Finding: Two "Still needed" items this amendment rewrote are already done yet still read as pending: the RFC-0012 item (move REQ-SRC-118, 173, 174 and its Test plan row off superseded REQ-BLD-065) and the F-BLD-061 item (replace superseded REQ-BLD-065 and REQ-BLD-096 with REQ-BLD-117 to 127). The staleness predates the change; the rewrite kept it.
Evidence: git grep at c5c151dc finds no REQ-BLD-065 or REQ-BLD-096 in rfcs/0012-search.md, docs/engineering/rfcs/0012-search-test-plan.md or docs/features.json, and F-BLD-061 already lists REQ-BLD-117.
Resolution condition: Both items move to a "Made by" record or are removed, with any part still open (release.yml and npm run release:sign) restated precisely; or the item is deferred to a tracked #NNN issue.

[R1-REC-04] Pass 4 | docs/traceability.md:1161-1162 (REQ-BLD-242, REQ-BLD-243) | Authority: P8, REQ-GOV-029, D1062-006
Finding: The successors v1.46 now cites in place of REQ-BLD-079 and REQ-BLD-228 have no test named for them; only their test-plan rows TC-0008-08 and TC-0008-97 exist. The gap predates this amendment (since v1.42), and no test named REQ-BLD-079 or 228, so the swap orphans nothing.
Evidence: docs/traceability.md lines 1161-1162 list REQ-BLD-242 and REQ-BLD-243 with no test files, whereas REQ-BLD-239 traces to report-failure.test.ts and workflows.test.ts.
Resolution condition: Deferred to a tracked #NNN issue for ID-named tests implementing TC-0008-08 and TC-0008-97, or an existing issue is cited.
```

## REV-0008-04: Disposition Ledger

None (Round 1)

## REV-0008-05: Verification evidence

- `git diff <base> <pinned> -- rfcs/0008-repository-build-release.md
  docs/engineering/rfcs/0008-repository-build-release-rollout.md`; `git log`
  over the range shows three commits touching these files (`46e44166`,
  `7dc09006`, `c5c151dc`), none rewritten.
- `npm run --silent rfc -- 0008 --req` over REQ-BLD-065, 068, 076 to 080,
  087, 088, 093, 095, 096, 129 to 132, 190, 191, 194, 220 to 229, 231 to
  234, 239, 242, 243, 272, 275 and 276: every new citation names the direct
  or current successor (079 -> 242, 228 -> 243, 095 -> 239, 087 -> 130 ->
  194 -> 233, 088 -> 131, 093 -> 132, 190 -> 231 -> 275, 191 -> 232 -> 276,
  194 -> 233), and REQ-BLD-242 and 243 keep the obligations the cited
  sentences rely on (workspace and `tools/` test rules; `check` running
  `inventory -- --check`).
- `git grep -w` for REQ-BLD-079 and 228 at the pinned SHA: remaining hits
  are their own superseded rows, Versions entries, the history supplement,
  dated research data and derived indexes; no live text.
- RFC-0004 threat table at the pinned SHA: T13 and T14 map the successors
  the rollout now names.
- `REQ-GOV-034`: every `D*` ID in the changed text (D1062-001, D7141-085,
  D7141-136, D2432-009, Df9cf-044, Df9cf-045, D2ffd-004) exists in
  `docs/decisions.md` at the pinned SHA.
- `REQ-GOV-016`: two inline `Versions:` entries plus the archive pointer
  "Older versions (v1.0 to v1.44)".
- `npm run check:refs` on the RFC, rollout and history files: 0 blocking,
  7 warnings, all legacy session-shorthand warnings on text this amendment
  leaves unchanged.
- `npm run lint:md` on the RFC and rollout files: 0 issues.
- `P11`: the changed text holds no personal address, local path, corpus text
  or session label.
