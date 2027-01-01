# RFC-0041 Review: GitHub issue governance (v1.10)

- Review of: [RFC-0041](../../../../rfcs/0041-github-issue-governance.md)
- Normative status: Non-normative review record (requirements live exclusively
  in RFC-0041)

## REV-0041-01: Round summary and verdict

```text
VERDICT: fail
TARGET: rfcs/0041-github-issue-governance.md v1.10, PR #528 delta 755cc07b..deecdcf, pinned head deecdcfce6b504c97c410efd3efede408e134f87209950107b0d8ecb3f394cb8
ROUND: 5
PASSES: 0, 1, 2, 3, 4
SUBAGENTS: 5 dispatched, 5 completed
OBJECTIONS: 0
CORRECTIONS: 1
RISKS: 0 (0 resolved, 0 unresolved)
RECOMMENDATIONS: 0 (0 resolved, 0 unresolved)
UNRESOLVED-FEEDBACK: 0
DISPOSITION-LEDGER: complete
BLOCKING: R5-COR-01 REQ-ISS-016 keeps its ID under D1062-001 although its test changed in this pull request, and its budget-overflow failure clause contradicts REQ-HRN-294 and D2f16-048 for the issue-writer profile budget
EVIDENCE: rfcs/0041-github-issue-governance.md (REQ-ISS-015, REQ-ISS-016, REQ-ISS-017, v1.10 Versions entry), docs/engineering/rfcs/0041-github-issue-governance-history.md, docs/engineering/rfcs/0041-github-issue-governance-reference.md, rfcs/0005-agent-harness.md (REQ-HRN-252, REQ-HRN-254, REQ-HRN-294, REQ-HRN-295), docs/decisions.md (D2f16-048, D1062-001), tools/agent-sync/test/issue-writer-sync.test.ts, tools/agent-sync/src/sync.ts, docs/plans/528-soft-budgets.md, docs/features.json (F-ISS-004), docs/engineering/context-profiles.md, npm run check:refs (0 blocking), git diff 755cc07b..deecdcf
REPORT: docs/engineering/reviews/rfcs/0000-rfc-process-review-v1.11-2027-01-01-07-36.md, docs/engineering/reviews/rfcs/0004-threat-model-review-v1.37-2027-01-01-07-36.md, docs/engineering/reviews/rfcs/0005-agent-harness-review-v1.37-2027-01-01-07-36.md, docs/engineering/reviews/rfcs/0014-harness-evaluation-review-v1.17-2027-01-01-07-36.md, docs/engineering/reviews/rfcs/0018-harness-claude-code-review-v1.4-2027-01-01-07-36.md, docs/engineering/reviews/rfcs/0040-governance-lifecycle-review-v1.13-2027-01-01-07-36.md, docs/engineering/reviews/rfcs/0041-github-issue-governance-review-v1.10-2027-01-01-07-36.md
```

## REV-0041-02: Subagent dispatch and consolidation

- Pinned commit: `deecdcfce6b504c97c410efd3efede408e134f87209950107b0d8ecb3f394cb8`
  (`git rev-parse HEAD` matched; `git status --porcelain` printed nothing at
  dispatch and after the workers returned).
- Dispatch: five isolated read-only pass workers (Pass 0 to Pass 4) launched
  concurrently on the same delta, each with its own rubric and the
  instruction to read the sentence around every changed citation; five
  completed, no retry needed.
- Scope: verification-only Round 5 of pull request #528, blocking findings
  only (`D2f16-036`).
- Duplicates merged: Pass 0 (`COR`), Pass 1 (`COR`) and Pass 2 (`OBJ`) raised
  the same defect in `REQ-ISS-016`; merged into `R5-COR-01`, classed as a
  correction because the defect is an ID-retention and citation error that a
  factual fix closes.
- Cross-pass trade-off: Pass 3 and Pass 4 judged the same row passable,
  because the stale clause is stricter than its successor (it fails safe),
  nothing overflows today (`issue-writer` at 73,709 of 360,000 in
  `docs/engineering/context-profiles.md`) and `F-ISS-004` stays `failing`, so
  no passing claim rests on it. The orchestrator keeps the finding blocking:
  the test change and the `D1062-001` retention claim are both in this delta,
  so the swap and its `Versions:` entry carry the defect, and an Accepted row
  whose own test contradicts its failure clause fails oracle determinacy
  (`REQ-GOV-020`). The mitigations are recorded in the finding's evidence.
- Nits routed to `doc-reviewer`: none.
- Other swaps, all clean in every pass: `REQ-ISS-015(7)` and
  `REF-0041-05` item 7 now cite `REQ-HRN-294` for the `code-agent` budget
  (true: 355,143 of 360,000); `REQ-ISS-017` cites `REQ-HRN-049` and
  `REQ-HRN-294` for the `AREA_RULES` file (true); the v1.7 entry moved
  verbatim to the history file, three entries stay inline, and the range
  reads "v1.0 to v1.7" in all three places.

## REV-0041-03: Consolidated findings

Pass 0 to Pass 2 (merged):

```text
[R5-COR-01] Pass 0 | rfcs/0041-github-issue-governance.md:134 (REQ-ISS-016) and :28-34 (v1.10 Versions entry) | Authority: D1062-001, D2f16-048, REQ-HRN-294, REQ-GOV-020, P19
Finding: REQ-ISS-016 keeps its frozen ID as a citation-only cleanup, but its named test changed in this pull request, and its failure clause still makes an issue-writer profile budget overflow fail npm run check, which the governing decision and successor requirement reverse.
Evidence: The row reads "all artifacts stay within REQ-HRN-252, superseded REQ-HRN-254 (360,000-char issue-writer profile budget), REQ-HRN-276 ... REQ-HRN-289 ... if sync drift, lint failure or budget overflow occurs, then npm run check shall exit non-zero". REQ-HRN-294 makes npm run agents:sync and its --check form exit 0 for a profile over its budget and at most 1,750,000 characters; D2f16-048 clause (2) says such a profile "blocks nothing". tools/agent-sync/test/issue-writer-sync.test.ts (REQ-ISS-016 environment test) changed in 755cc07b..deecdcf to accept a negative Room for issue-writer and code-agent, commented "a budget is soft (REQ-HRN-294)". D1062-001 keeps a frozen ID only "when normative behavior and tests stay unchanged", yet the v1.10 entry claims "zero normative behavior changes; IDs retained under D1062-001". The clause remains true for the hard limits the row also names (REQ-HRN-252, REQ-HRN-276, REQ-HRN-289). The successor REQ-ISS-018 on branch feature/M2f16-046-agent-sync-tests repeats unmarked REQ-HRN-254 and the same overflow clause, so it does not close this.
Resolution condition: At the head of PR #528, either (a) REQ-ISS-016 reads "Superseded by REQ-ISS-0NN" and a successor row treats the issue-writer profile budget as soft under REQ-HRN-294 (reported and recorded at exit 0, blocking only above the 1,750,000-character bound), limits the non-zero exit to sync drift, lint failure and REQ-HRN-252, REQ-HRN-276 and REQ-HRN-289 overflow, retitles the REQ-ISS-016 tests to the successor ID, and the v1.10 entry drops its zero-behavior-change claim for REQ-ISS-016; or (b) a session commander ruling under D2f16-026 records the disposition (for example a superseding row fixed as in (a) sequenced to land with or before #528), and the v1.10 entry stops claiming D1062-001 retention for REQ-ISS-016. Either way npm run check:refs -- rfcs/0041-github-issue-governance.md exits 0.
```

Pass 3: None.

Pass 4: None.

## REV-0041-04: Disposition Ledger

RFC-0041 has no earlier round in this pull request: it entered #528 with the
citation sweep, so this Round 5 verification run is its first review here
and no prior-round finding exists to audit. The deferred review findings in
`docs/plans/528-soft-budgets.md` name only RFC-0005 and RFC-0040 reports and
carry no RFC-0041 item.

## REV-0041-05: Verification evidence

- `git -C <worktree> rev-parse HEAD`: `deecdcfce6b504c97c410efd3efede408e134f87209950107b0d8ecb3f394cb8`.
- `git diff 755cc07b..deecdcf` over `rfcs/0041-github-issue-governance.md`,
  `docs/engineering/rfcs/0041-github-issue-governance-history.md` and
  `docs/engineering/rfcs/0041-github-issue-governance-reference.md`: v1.10
  entry, v1.7 archived, four citation edits, range labels.
- `git diff 755cc07b..deecdcf -- tools/agent-sync/test/issue-writer-sync.test.ts`:
  the `REQ-ISS-016` environment test's `Room` patterns changed from `(\d+)`
  to `(-?\d+)` (confirmed by the orchestrator on disk).
- `npm run --silent rfc -- 5 --req REQ-HRN-294`: exit 0 with a warning and a
  record row up to the 1,750,000-character bound; exit 1 above it.
- `docs/decisions.md` rows `D2f16-048` (in force, supersedes `D65ce-011`,
  `D65ce-013`, `D8326-007`, `D8326-013`) and `D1062-001` (frozen-ID
  exception "when normative behavior and tests stay unchanged").
- `npm run check:refs` over the three files: 0 blocking, 0 warning, 0 active
  waivers.
- `git grep` of `feature/M2f16-046-agent-sync-tests` for the successor
  `REQ-ISS-018` row (read-only ref lookup).
- `git status --porcelain` printed nothing before dispatch and after the
  workers returned; this report is the only file written.
