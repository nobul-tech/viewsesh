# RFC-0014 Review: Harness evaluation (v1.18)

- Review of: [RFC-0014](../../../../rfcs/0014-harness-evaluation.md)
- Normative status: Non-normative review record (requirements live exclusively
  in RFC-0014)

## REV-0014-01: Round summary and verdict

```text
VERDICT: fail
TARGET: rfcs/0014-harness-evaluation.md (v1.18, #477), 47112b73..59b558aa (delta 8ac3fa0b..59b558aa)
ROUND: 2
PASSES: 0, 1, 2, 3, 4
SUBAGENTS: 5 dispatched, 5 completed
OBJECTIONS: 0
CORRECTIONS: 0
RISKS: 1 (1 resolved, 0 unresolved)
RECOMMENDATIONS: 10 (6 resolved, 4 unresolved)
UNRESOLVED-FEEDBACK: 4
DISPOSITION-LEDGER: complete
BLOCKING: none
EVIDENCE: pinned 59b558aa6b13375e524e95a13c5c31b9db377991b910e699d9742b6737c3be70 (non-squashed delta on 8ac3fa0b) against base 47112b7363b7418e73558fe4239a69ad2c74afb03178a4de8722294af46fea55; rfcs/0014-harness-evaluation.md, docs/engineering/rfcs/0014-harness-evaluation-rollout.md, docs/engineering/rfcs/0014-harness-evaluation-history.md, docs/engineering/rfcs/0014-harness-evaluation-test-plan.md; RFC-0005 REQ-HRN-174, 182, 186, 187, 251, 252, 254, 265, 275, 276, 280, 283, 284, 286, 289, 293, 294, 295, 296 and docs/engineering/rfcs/0005-agent-harness-history.md; RFC-0014 REQ-HRN-201, 245; RFC-0040 REQ-GOV-077; tools/governance/src/governance-sync.ts; tools/agent-sync/src/overflows.ts; tools/agent-sync/test/sync.test.ts; issues #574, #575; D1062-001 present in docs/decisions.md at the pin; npm run check:refs on the two changed RFC-0014 files (0 blocking, 0 warning, 1 active waiver)
REPORT: docs/engineering/reviews/rfcs/0005-agent-harness-review-v1.39-2027-01-02-02-10.md, docs/engineering/reviews/rfcs/0008-repository-build-release-review-v1.46-2027-01-02-02-10.md, docs/engineering/reviews/rfcs/0014-harness-evaluation-review-v1.18-2027-01-02-02-10.md, docs/engineering/reviews/rfcs/0015-agentic-development-review-v1.18-2027-01-02-02-10.md, docs/engineering/reviews/rfcs/0016-change-delivery-lifecycle-review-v1.12-2027-01-02-02-10.md
```

## REV-0014-02: Subagent dispatch and consolidation

- **Pinned commit:** `59b558aa6b13375e524e95a13c5c31b9db377991b910e699d9742b6737c3be70`,
  the worktree head, a non-squashed delta on the Round 1 report commit
  `8ac3fa0b`. The delta touches RFC-0014 in three places: the v1.18
  `Versions:` entry (lines 26-37), the "Must-fail proofs" sentence (lines
  871-873) and rollout supplement line 103. No force-push or squash was
  found between rounds.
- **Dispatch:** Pass 0 ran first as an isolated read-only `general-purpose`
  worker and reported no pervasive ambiguity. Passes 1 to 4 then ran in
  parallel as four isolated read-only workers, each targeted at the ledger
  rows of its domain plus the delta. Five dispatched, five completed, zero
  retries.
- **Scope:** narrow citation-only amendment (`D1062-001`). New findings on
  untouched base text are `REC` with `[late-catch]` where they expose a gap
  the earlier round missed.
- **Duplicates merged:** none across passes; each new finding came from one
  pass.
- **Cross-pass resolutions:**
  - Pass 0 found that the `R1-REC-02` answer overstates what the
    `REQ-GOV-077` warnings name. The answer still engages the
    recommendation directly and meets its resolution condition ("the author
    answers that the citation-only scope keeps the wording"), so
    `R1-REC-02` closes and the inaccuracy is filed as new `R2-REC-01`
    rather than marking the ledger incomplete.
  - Pass 3 listed session-relative mission labels left in untouched RFC-0014
    text (rollout line 75; RFC lines 13, 177 and 430). #574 routes labels
    its wider heuristic surfaces to #519, so no finding is filed.
- **Routed to `doc-reviewer`:** `rfcs/0014-harness-evaluation.md:35-36`,
  where "`v1.15` in" wraps early and fits on line 35 (Pass 1).

## REV-0014-03: Consolidated findings

### Pass 0

```text
[R2-REC-01] Pass 0 | tools/governance/src/governance-sync.ts:1841-1847, 1900-1905; rfcs/0014-harness-evaluation.md:234 (REQ-HRN-201) | Authority: RFC-0014 REQ-HRN-201, RFC-0040 REQ-GOV-077, RFC-0000 REQ-GOV-029, P8
Finding: [late-catch] The Round 1 ledger answer to R1-REC-02 says the REQ-GOV-077 cap-overflow report and the --check drift failure "are findings that name the rule". REQ-HRN-201 asks for a test that "passes only if the finding names that rule's ID". The governance:sync soft-cap warnings name the RFC row or the summary file, the size, the cap and a warning code (rfc-summary-row-cap, rfc-summary-total-cap), but not REQ-GOV-077, and the drift test oracle (tools/governance/test/soft-caps.test.ts:431-432) asserts only the summary path and the rerun command. The REQ-HRN-294 and 295 findings do carry their IDs (tools/agent-sync/src/overflows.ts:31, 37, 136, 140). The RFC text is correct; the gap is between the tool and REQ-HRN-201.
Evidence: The warning message templates at governance-sync.ts:1846 and 1905 hold no REQ ID; the comment at line 1841 reads that an overflow is a warning and never a diagnostic.
Resolution condition: The ledger corrects the statement (the REQ-GOV-077 report names its subject and a warning code, not the rule ID), and the REQ-HRN-201 conformance gap for REQ-GOV-077 is Deferred to a tracked item (for example a new #574 or #575 item for a must-fail proof whose finding names REQ-GOV-077, or a mapping from warning code to rule ID).
```

### Pass 2

```text
[R2-REC-02] Pass 2 | rfcs/0014-harness-evaluation.md:870-873 (Design, "Must-fail proofs") | Authority: RFC-0014 REQ-HRN-201, P23, P24
Finding: [late-catch] The clause lists "each rule of agents:sync's own checks" but omits active RFC-0005 rows whose agents:sync or --check clauses fail or report: REQ-HRN-174, 182, 186, 187, 286, 293 and 296. REQ-HRN-296 was added in RFC-0005 v1.36 with 294 and 295, so "v1.36's 294 and 295" can read as v1.36's whole contribution. Several omitted rows are the cross-harness generation checks P24 relies on. The v1.18 swap of 254 for its direct successors 294 and 295 is correct; widening the list is behavioral and outside a D1062-001 citation-only amendment. The gap predates v1.18.
Evidence: RFC-0005 lines 184, 192, 196, 197, 236, 243 and 246 each hold an agents:sync "shall fail", "exit non-zero" or "print one line" clause; docs/engineering/rfcs/0005-agent-harness-history.md:13-16 records v1.36 adding 294, 295 and 296.
Resolution condition: Deferred to a tracked item (for example #575) for a behavioral RFC-0014 amendment that completes the agents:sync list with negative controls (REQ-GOV-029), or Answered with a rationale that the list is intentionally partial and a note to reword "each rule" in that later amendment.
```

### Pass 4

```text
[R2-REC-03] Pass 4 | rfcs/0014-harness-evaluation.md:872-873; issue #574 | Authority: P19, RFC-0040 REQ-GOV-087
Finding: The rewritten list places a lineage keyword just before a version-possessive continuation ("v1.15's 289, which supersedes 275, and v1.36's 294 and 295"). When #574 teaches the resolver to continue chains across version possessives, 294 and 295 could inherit the "which supersedes" lineage context and become exempt, so a later supersession of either would pass check:refs unflagged. #574's definition of done covers only a superseded ID after a possessive qualifier.
Evidence: Lines 872-873 at the pin; the #574 definition-of-done items.
Resolution condition: #574 gains a fixture in which "<ID>, which supersedes <old>, and v<M>.<N>'s <superseded>" flags <superseded> (lineage context ends at the possessive or the next list item), or the author answers with the resolver rule that already prevents it.
```

```text
[R2-REC-04] Pass 4 | docs/engineering/rfcs/0014-harness-evaluation-rollout.md:102-103 | Authority: P16, D40ff-008
Finding: With the session label dropped, the "Still to make" RFC-0005 items that follow line 103 (the session-context report, session-commander profile lines and the rest) name only "a later RFC-0005 pull request" and no tracked issue. The removed label was not a permanent owner either, so the items had no tracked owner before or after; line 103 is the line v1.18 edits and the place to add one. The ledger's note that the work spans #14, #19, #21 and #25 does not settle it, since the checked #19 is a closed pull request and #223 covers only the REQ-HRN-245 and 246 probe gaps.
Evidence: Rollout lines 102-114 at the pin; gh issue and API reads of #19 and #223.
Resolution condition: Line 103 cites an open issue that covers the listed items, or the row is Deferred to a filed or existing issue checked to cover them, or Answered with why no tracking issue is needed.
```

### Checks with no finding

- `R1-COR-01`: every ID in the rewritten sentence is active or sits behind a
  lineage keyword; `REQ-HRN-254` is gone; `REQ-HRN-294` and `295` are its
  direct successors, added in RFC-0005 v1.36 with `agents:sync` failure or
  report clauses.
- The only `D*` ID in changed lines, `D1062-001`, is present in
  `docs/decisions.md` at the pin (`REQ-GOV-034`).
- The v1.18 entry names every substantive hunk of the base-to-pin diff and
  keeps three inline entries with the v1.15 archive pointer (`REQ-GOV-016`).
- No `REQ-*` row, Goal, Non-Goal or Alternative changed; changed lines carry
  no personal data, local paths or session-relative labels (`P11`,
  `D8326-024`). No new failure clause, so no new negative control is due.

## REV-0014-04: Disposition Ledger

| ID | Code | Disposition | Evidence |
| --- | --- | --- | --- |
| `R1-COR-01` | `COR` | `Fixed` (verified) | `59b558aa`, `rfcs/0014-harness-evaluation.md:871-873` now cites "v1.36's 294 and 295" in place of 254; every listed ID is active or behind "which supersedes"; v1.18 entry lines 30-32 record it (Passes 0, 2, 4) |
| `R1-RISK-01` | `RISK` | `Fixed` with mitigation (accepted) | Hand scan repeated at the pin with `git grep` for `v<M>.<N>'s <NNN>`, line-end and backtick variants: hits only at the now-clean lines 871-873, the immutable history line 129, the Round 1 report line 66 and the dated research note `docs/research/717a-5-age-gated-dep-updates.md:520`, as the ledger states; 1,166 tracked files matches; resolver fix with failing fixture and `[property]` coverage tracked in open #574 (Pass 4) |
| `R1-REC-01` | `REC` | `Fixed` (verified) | `59b558aa`, `rfcs/0014-harness-evaluation.md:33-35` names the rollout lineage edit for `REQ-HRN-257` and the label drop; entry matches the base-to-pin diff (Pass 1) |
| `R1-REC-02` | `REC` | `Answered` (accepted) | Engages directly: `REQ-HRN-201` covers rules that "block, deny or report" and the sentence names no exit code; meets the Round 1 resolution condition. Its claim that the `REQ-GOV-077` report names the rule is inaccurate and is filed as `R2-REC-01` (Pass 0) |
| `R1-REC-03` | `REC` | `Deferred` (accepted) | Open #575 carries "Reviewer probe parity" with a scope item and definition-of-done box; the row at `rfcs/0014-harness-evaluation.md:1028` is unchanged, as deferred (Pass 2) |
| `R1-REC-04` | `REC` | `Fixed` (verified) plus `Deferred` (accepted) | `59b558aa`, rollout line 103 drops the mission label, an option of the Round 1 resolution condition; heuristic gap is an open #574 item with a definition-of-done box (Passes 1, 3) |
| `R1-REC-05` | `REC` | `Deferred` (accepted) | Open #575 "Hard budget in a live probe" scopes a behavioral amendment superseding `REQ-HRN-245`; the row at line 259 is unchanged (Pass 4) |
| `R1-REC-06` | `REC` | `Deferred` (accepted) | Open #574 "Stale fixture header" with a definition-of-done box; `tools/agent-sync/test/sync.test.ts:1874` is unchanged (Pass 4) |

Every Round 1 ID is covered with an allowed disposition, so the ledger is
complete. Open after this round: `R2-REC-01` to `R2-REC-04`. Open total
fell from 8 in Round 1 to 4, so the deadlock circuit-breaker does not
trigger.

## REV-0014-05: Verification evidence

- `git show 59b558aa` over the RFC-0014 files and
  `docs/engineering/rfc-index.json` (only `chars` values change);
  `git diff 47112b73 59b558aa` over the four RFC-0014 files; `git log` and
  `git rev-parse HEAD` confirm the pin.
- `npm run --silent check:refs -- rfcs/0014-harness-evaluation.md
  docs/engineering/rfcs/0014-harness-evaluation-rollout.md`: scanned 2 files,
  0 blocking, 0 warning, 1 active waiver
  (`rfcs/0014-harness-evaluation.md:211`, `REQ-HRN-204` allocation range).
  `check:refs --diff 47112b73..59b558aa`: 0 blocking, 22 legacy shorthand
  warnings, none in an RFC-0014 file.
- `npm run --silent rfc` slices at the pin for the RFC-0005, RFC-0014,
  RFC-0019 and RFC-0040 rows named in `EVIDENCE:`.
- `git grep` at the pin for the version-possessive forms, the
  `REQ-GOV-071` fixture header and the soft-cap warning templates.
- `gh issue view` of #574 and #575 (both open) and reads of #19 and #223.
- The orchestrator spot-checked the central claims directly: lines 860-876
  of the RFC, the RFC-0005 rows cited in `R2-REC-02`, the
  `governance-sync.ts` warning templates, `REQ-HRN-201`, the possessive
  `git grep`, and both issue bodies.
- `npm run check:review` on this report is run by the orchestrator after
  writing and again by the calling session.
