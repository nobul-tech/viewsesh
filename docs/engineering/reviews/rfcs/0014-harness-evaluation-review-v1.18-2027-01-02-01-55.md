# RFC-0014 Review: Harness evaluation (v1.18)

- Review of: [RFC-0014](../../../../rfcs/0014-harness-evaluation.md)
- Normative status: Non-normative review record (requirements live exclusively
  in RFC-0014)

## REV-0014-01: Round summary and verdict

```text
VERDICT: fail
TARGET: rfcs/0014-harness-evaluation.md (v1.18, #477), 47112b73..c5c151dc
ROUND: 1
PASSES: 0, 1, 2, 3, 4
SUBAGENTS: 5 dispatched, 5 completed
OBJECTIONS: 0
CORRECTIONS: 1
RISKS: 1 (0 resolved, 1 unresolved)
RECOMMENDATIONS: 6 (0 resolved, 6 unresolved)
UNRESOLVED-FEEDBACK: 7
DISPOSITION-LEDGER: none
BLOCKING: R1-COR-01 the edited "Must-fail proofs" sentence still cites superseded RFC-0005 REQ-HRN-254 as a live must-fail rule
EVIDENCE: pinned c5c151dcfbccdde5c4a1abaead5f16ded82e325013ff2d3779268e76ba98caae against base 47112b7363b7418e73558fe4239a69ad2c74afb03178a4de8722294af46fea55; rfcs/0014-harness-evaluation.md, docs/engineering/rfcs/0014-harness-evaluation-history.md, docs/engineering/rfcs/0014-harness-evaluation-rollout.md, docs/engineering/rfcs/0014-harness-evaluation-test-plan.md; RFC-0005 REQ-HRN-188, 254, 257, 271, 283, 294, 295; RFC-0040 REQ-GOV-071, 077, 085; RFC-0044 REQ-AGT-003; tools/repo-check/src/doc-refs.ts; tools/agent-sync/test/sync.test.ts; D1062-001, D7141-041, D8326-004, D8326-024, D2f16-048 present in docs/decisions.md at the pin; npm run check:refs on the three target files (0 blocking, 0 warning, 1 active waiver)
REPORT: docs/engineering/reviews/rfcs/0005-agent-harness-review-v1.39-2027-01-02-01-55.md, docs/engineering/reviews/rfcs/0008-repository-build-release-review-v1.46-2027-01-02-01-55.md, docs/engineering/reviews/rfcs/0014-harness-evaluation-review-v1.18-2027-01-02-01-55.md, docs/engineering/reviews/rfcs/0015-agentic-development-review-v1.18-2027-01-02-01-55.md, docs/engineering/reviews/rfcs/0016-change-delivery-lifecycle-review-v1.12-2027-01-02-01-55.md
```

## REV-0014-02: Subagent dispatch and consolidation

- **Pinned commit:** `c5c151dcfbccdde5c4a1abaead5f16ded82e325013ff2d3779268e76ba98caae`
  (head of the `#477` branch), reviewed against base
  `47112b7363b7418e73558fe4239a69ad2c74afb03178a4de8722294af46fea55`
  (`origin/main`). Three commits of the range touch RFC-0014 files:
  `46e44166`, `7dc09006` and `c5c151dc`.
- **Dispatch:** Pass 0 ran first as an isolated read-only `general-purpose`
  worker (Claude Code has no `research` type) and reported no pervasive
  ambiguity. Passes 1 to 4 then ran in parallel as four isolated read-only
  workers. Five dispatched, five completed, zero retries.
- **Scope:** narrow citation-only amendment (`D1062-001`). Findings on
  untouched base text are filed as `REC` for follow-up, per the narrow
  amendment guardrail.
- **Duplicates merged:**
  - Superseded `REQ-HRN-254` in the "Must-fail proofs" sentence was raised by
    Passes 0, 1, 2 and 4; consolidated as `R1-COR-01`.
  - The continuation-resolver gap behind it was raised by Passes 0, 1, 2 and
    4; consolidated as `R1-RISK-01`.
  - The `REQ-GOV-077` soft-cap proof meaning was raised by Pass 0 (as a
    `RISK`) and Pass 2 (as a `REC`); consolidated as `R1-REC-02`, since the
    citation is correct and the gap is one of reader clarity.
  - The session-relative mission label and the shorthand heuristic gap were
    raised by Pass 3 as two items; consolidated as `R1-REC-04`.
- **Cross-pass resolutions:**
  - Pass 0 proposed the incomplete v1.18 `Versions:` entry as a `COR`; Pass 1
    proposed a `REC`. Filed as `R1-REC-01`: the omitted edit is a
    non-normative supplement rewording that changes no meaning, and the
    author must touch the same entry to close `R1-COR-01`.
  - `R1-COR-01` stays a blocking `COR` rather than `[late-catch]`: it sits in
    the sentence v1.18 edits, and moving superseded bare-number continuations
    to their successors is the amendment's stated purpose.
- **Routed to `doc-reviewer`:** none.

## REV-0014-03: Consolidated findings

### Pass 0 to Pass 4 (merged)

```text
[R1-COR-01] Pass 0, 1, 2, 4 | rfcs/0014-harness-evaluation.md:867 (Design, "Must-fail proofs") | Authority: D1062-001, P19, P25, RFC-0014 REQ-HRN-201
Finding: The sentence v1.18 edits (line 870 swaps REQ-GOV-071 for REQ-GOV-077) still names superseded RFC-0005 REQ-HRN-254 as a live agents:sync must-fail rule ("v1.7's 251, 252, 254"), as a bare-number continuation with no lineage keyword and no waiver.
Evidence: At the pin, RFC-0005 line 204 reads "REQ-HRN-254 | Superseded by REQ-HRN-294 and REQ-HRN-295 (v1.36)". Under REQ-HRN-294 an over-budget profile exits 0 with a report up to the 1,750,000-character bound and exits 1 only above it; REQ-HRN-295 adds the overflow table check. v1.17 already moved 254 to 294 in "Harness artifacts" and the "Actions" row but not here. check:refs reports 0 blocking because the "v1.7's" qualifier ends the continuation chain (see R1-RISK-01).
Resolution condition: Line 867 cites REQ-HRN-294 (and 295 where it applies) in place of 254, or keeps 254 only behind a lineage keyword; the v1.18 Versions entry records the change; check:refs on the file stays at 0 blocking.
```

```text
[R1-RISK-01] Pass 0, 1, 2, 4 | tools/repo-check/src/doc-refs.ts:2051 (REQ_CONTINUATION_RE); rfcs/0014-harness-evaluation.md:867-868 | Authority: P19, RFC-0040 REQ-GOV-087, #477
Finding: The #477 continuation resolver follows bare-number lists only across ", ", ", and " and " and " separators, so a version possessive such as "v1.7's", "v1.9's", "v1.10's" or "v1.15's" ends the chain and every later number goes unresolved. A clean check:refs run therefore does not show that this amendment, or its sibling RFC amendments in the same round, found every superseded bare-number ID.
Evidence: check:refs on the three target files reports "0 blocking, 0 warning, 1 active waiver" while line 867 holds superseded REQ-HRN-254. Pass 1 found the "v<major>.<minor>'s <NNN>" form at lines 867-868 only across rfcs/.
Resolution condition: Either the resolver handles version-possessive continuations with a must-fail fixture naming the case (a rerun then flags 254 until R1-COR-01 is fixed), or the risk is recorded with an owner, a tracked #NNN issue and a revisit trigger, and the sibling RFCs of the round are hand-scanned for the form.
```

```text
[R1-REC-01] Pass 0, 1 | rfcs/0014-harness-evaluation.md:26-33 (Versions, v1.18) | Authority: D8326-004, P12, RFC-0000 REQ-GOV-016
Finding: The v1.18 entry lists the RFC body edits and the v1.15 archive but omits the rollout supplement edit that gives superseded REQ-HRN-257 its own lineage keyword (docs/engineering/rfcs/0014-harness-evaluation-rollout.md:96-104) and the rewrap at line 34. v1.17 logged the same kind of supplement marking.
Evidence: The base-to-pin diff touches the rollout supplement; the v1.18 entry text does not name it. REQ-HRN-257 is superseded by REQ-HRN-283 (RFC-0005 line 207).
Resolution condition: The v1.18 entry names the rollout supplement lineage edit, or the author answers why supplement-only wording needs no entry.
```

```text
[R1-REC-02] Pass 0, 2 | rfcs/0014-harness-evaluation.md:870 (Design, "Must-fail proofs") | Authority: RFC-0040 REQ-GOV-077, RFC-0014 REQ-HRN-201, RFC-0000 REQ-GOV-029, D2f16-048
Finding: REQ-GOV-077 is the correct direct successor of REQ-GOV-071, but its proof oracle differs: cap overflow now exits 0 with a warning, and only drift under --check or an unescaped pipe exits 1. A fixture author reading "must-fail" could still write an exit-1 cap-overflow fixture. The same holds for REQ-HRN-294 once R1-COR-01 lands.
Evidence: The REQ-GOV-071 and REQ-GOV-077 rows at the pin; tools/governance/test/soft-caps.test.ts holds the drift exit-1 control. REQ-HRN-201 covers rules that "block, deny or report", so no contract breaks.
Resolution condition: A clarifying phrase names the soft-cap report and drift failure as the REQ-GOV-077 proof, or the author answers that the citation-only scope keeps the wording.
```

```text
[R1-REC-03] Pass 2 | rfcs/0014-harness-evaluation.md:1024 (Design, "Live probes", reviewer row) | Authority: P24, RFC-0005 REQ-HRN-283, REQ-HRN-188, RFC-0044 REQ-AGT-003
Finding: The REQ-HRN-271 to REQ-HRN-188 swap is exact, but the row, which predates v1.18, names evidence channels only for Claude Code, Cursor and Antigravity reviewer subagents, while RFC-0044 REQ-AGT-003 also governs generated reviewer definitions for Codex, OpenCode and Grok.
Evidence: The REQ-HRN-283, REQ-HRN-188 and REQ-AGT-003 rows at the pin.
Resolution condition: Deferred to a tracked #NNN issue for five-harness reviewer-probe parity, or Answered with rationale.
```

```text
[R1-REC-04] Pass 3 | docs/engineering/rfcs/0014-harness-evaluation-rollout.md:103; tools/repo-check/src/doc-refs.ts (shorthand heuristic) | Authority: D8326-024, P11, RFC-0040 REQ-GOV-094
Finding: The v1.18 rewrap makes line 103 a changed line, and it still carries a pre-existing session-relative mission label in place of a permanent identifier. The shorthand heuristic does not flag the "mission <sid4>-<n>" form, so check:refs passes it.
Evidence: check:refs with --diff over the range reports no shorthand warning for the rollout supplement.
Resolution condition: Line 103 names the owning work by #NNN or RFC-NNNN (or drops the label), or the author answers that the line is pre-existing and rewrapped only; the heuristic gap is Deferred to a tracked #NNN issue.
```

```text
[R1-REC-05] Pass 4 | rfcs/0014-harness-evaluation.md:255 (REQ-HRN-245) | Authority: P24, RFC-0005 REQ-HRN-294, D7141-041
Finding: [late-catch] Untouched Accepted REQ-HRN-245 fails a live probe unless the read-in-full files "total no more characters than the profile's budget", the hard budget of superseded REQ-HRN-254, while REQ-HRN-294 treats an over-budget profile as a reported overflow. The live probe and agents:sync disagree on "over budget".
Evidence: The REQ-HRN-245 and REQ-HRN-294 rows at the pin.
Resolution condition: Deferred to a tracked #NNN issue for a behavioural amendment under a new ID, or Answered with a rationale for keeping the hard budget in live probes.
```

```text
[R1-REC-06] Pass 4 | tools/agent-sync/test/sync.test.ts:1874 | Authority: P19, P25
Finding: A fixture string still carries the generated summary header "(RFC-0040 REQ-GOV-071)" while the generator and the committed docs/engineering/rfc-summary.md say REQ-GOV-077. It is outside the RFC-0014 files but is a ripple of the same citation move.
Evidence: git grep at the pin.
Resolution condition: The fixture header cites REQ-GOV-077, or a comment states the stale header is deliberate pre-existing input; either may be Deferred to the #477 follow-up.
```

### Checks with no finding

- `REQ-GOV-071` to `REQ-GOV-077` and `REQ-HRN-271` to `REQ-HRN-188` are the
  direct, active successors named in the superseded rows.
- The reordered `## Requirements` range sentence keeps its meaning, and
  ending the list on RFC-0019 `REQ-HCU-014` and `015` stops the HCU
  continuation from capturing `153` and later numbers.
- The `check-refs-allow:` waiver at line 207 conforms to RFC-0040
  `REQ-GOV-085`: one concrete token on the line before the finding, a reason
  of 28 non-whitespace characters, a waivable rule, and it is active. The
  covered line declares allocated ID space, not a citation.
- `Versions:` bookkeeping: frontmatter `1.18`, three inline entries, v1.15
  archived verbatim with its self-link rebased, and the "Older versions" and
  `## Supplements` ranges updated to v1.15.
- No `REQ-*` row changed, so the `D1062-001` and `D7141-041` frozen-ID
  exception applies. The test plan cites none of the replaced IDs. Changed
  lines carry no personal data or local paths. Rollback is one revert.

## REV-0014-04: Disposition Ledger

None (Round 1)

## REV-0014-05: Verification evidence

- `git diff 47112b73..c5c151dc` over `rfcs/0014-harness-evaluation.md`,
  `docs/engineering/rfcs/0014-harness-evaluation-history.md` and
  `docs/engineering/rfcs/0014-harness-evaluation-rollout.md`; `git log` of
  the range.
- `npm run --silent check:refs` on the three target files (and, by Pass 4,
  the test plan): 0 blocking, 0 warning, 1 active waiver
  (`rfcs/0014-harness-evaluation.md:207`, `REQ-HRN-204`).
- `npm run --silent rfc` slices at the pin for RFC-0005 `REQ-HRN-188`, `254`,
  `257`, `271`, `283`, `294`, `295`; RFC-0014 `REQ-HRN-201`, `204`, `245`;
  RFC-0040 `REQ-GOV-060`, `071`, `075`, `077`, `085`; RFC-0044
  `REQ-AGT-003`.
- `git show c5c151dc:docs/decisions.md` for every `D*` ID in the changed and
  archived lines (`D1062-001`, `D7141-041`, `D1062-009`, `D7141-095`,
  `D8326-004`, `D717a-010`): all present (`REQ-GOV-034`).
- `git grep` at the pin for line anchors of every finding and for replaced
  IDs across `tools/` tests.
- The orchestrator spot-checked the pass workers' central claims directly:
  the `REQ-HRN-254` and `REQ-HRN-257` rows, the line-867 text, the
  line-1024 row, the rollout line 103 and the `sync.test.ts:1874` fixture.
- `npm run check:review` on this report is run by the orchestrator after
  writing and again by the calling session.
