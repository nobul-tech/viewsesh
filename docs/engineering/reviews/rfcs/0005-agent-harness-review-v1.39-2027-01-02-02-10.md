# RFC-0005 Review: Agent harness (v1.39)

- Review of: [RFC-0005](../../../../rfcs/0005-agent-harness.md)
- Normative status: Non-normative review record (requirements live exclusively
  in RFC-0005)

## REV-0005-01: Round summary and verdict

```text
VERDICT: fail
TARGET: rfcs/0005-agent-harness.md (v1.39, #477) at commit 59b558aa, delta 8ac3fa0b..59b558aa, base 47112b73
ROUND: 2
PASSES: 0, 1, 2, 3, 4
SUBAGENTS: 5 dispatched, 5 completed
OBJECTIONS: 0
CORRECTIONS: 0
RISKS: 0 (0 resolved, 0 unresolved)
RECOMMENDATIONS: 6 (4 resolved, 2 unresolved)
UNRESOLVED-FEEDBACK: 2
DISPOSITION-LEDGER: incomplete
BLOCKING: none (no OBJ or COR; the verdict fails on R1-REC-02, whose Answered rationale the pinned files contradict, and new R2-REC-01, both awaiting author dispositions)
EVIDENCE: git show 59b558aa and git diff 47112b73 59b558aa over rfcs/0005-agent-harness.md, docs/engineering/rfcs/0005-agent-harness-history.md and docs/engineering/context-profiles.md; rfcs/README.md requirement ID ranges (RFC-0005, RFC-0007, RFC-0014, RFC-0040 rows); rfcs/0007-agent-attestation.md and rfcs/0014-harness-evaluation.md superseded rows (REQ-HRN-100, 101, 106, 107, 204); agents/rules/harness.md and agents/rules/tests.md at 59b558aa; issues #574 and #575; docs/decisions.md D1062-001; npm run check:refs (0 blocking), lint:md (0 issues), governance:sync -- --check (ok), agents:sync -- --check (clean), trace -- --check (ok)
REPORT: docs/engineering/reviews/rfcs/0005-agent-harness-review-v1.39-2027-01-02-02-10.md, docs/engineering/reviews/rfcs/0008-repository-build-release-review-v1.46-2027-01-02-02-10.md, docs/engineering/reviews/rfcs/0014-harness-evaluation-review-v1.18-2027-01-02-02-10.md, docs/engineering/reviews/rfcs/0015-agentic-development-review-v1.18-2027-01-02-02-10.md, docs/engineering/reviews/rfcs/0016-change-delivery-lifecycle-review-v1.12-2027-01-02-02-10.md
```

## REV-0005-02: Subagent dispatch and consolidation

- **Pinned commit:** `59b558aa` (HEAD), the non-squashed delta commit on
  top of the Round 1 report commit `8ac3fa0b`; Round 1 pinned `c5c151dc`,
  base `47112b73`. No rewrite between rounds: `8ac3fa0b` is the parent of
  `59b558aa`. The tree was clean before and after the pass workers' checks.
- **Dispatch:** five isolated read-only pass workers (Pass 0 to Pass 4),
  Claude Code `general-purpose` agents under read-only instructions,
  launched in parallel; 5 of 5 completed on the first attempt, no retries.
  Pass 0 verified `R1-REC-01` and `R1-REC-02`, Pass 1 `R1-REC-03`, Pass 2
  `R1-REC-04` and `R1-REC-05`; every pass also reviewed the `59b558aa` delta
  in its domain.
- **Round 2 delta to RFC-0005:** only the v1.39 `Versions:` entry
  (`rfcs/0005-agent-harness.md:24-31`) changed: "IDs kept" became "no
  requirement changed", `REQ-HRN-204` joined the superseded-ID list, and the
  entry rewrapped. `docs/engineering/context-profiles.md` byte counts moved
  by the matching +21 characters for RFC-0005.
- **Duplicates merged:** Pass 1 and Pass 0 independently found the false
  premise in the `R1-REC-02` ledger answer; recorded once in
  `REV-0005-04`. Pass 4's observation that the `tests.md` row and rule cite
  different sets is the already-answered `R1-REC-05` and is not refiled.
- **Routed to `doc-reviewer`:** `rfcs/0005-agent-harness.md:102` stays 81
  characters (from `c5c151dc`, untouched by `59b558aa`).
- **Out-of-scope observations (not findings):** the unchanged v1.38 entry
  still reads "session 2f16" (predates this amendment); the `harness` area
  has 321 characters of `code-agent` headroom, which under soft
  `REQ-HRN-294` budgets (`D2f16-048`) becomes an overflow row, not a
  failure; the RFC-0008 `rfc-reviewer` headroom of 198 belongs to the
  RFC-0008 review.
- **Cross-pass conflicts:** none.

## REV-0005-03: Consolidated findings

### Pass 0

None new. The delta's "no requirement changed" claim is accurate (no
requirement table row changed between `47112b73` and `59b558aa`),
`REQ-GOV-016` holds with three inline entries (v1.39, v1.38, v1.37) and
every `D*` ID in the changed lines is present at the pin (`REQ-GOV-034`).

### Pass 1

None new.

### Pass 2

```text
[R2-REC-01] Pass 2 | rfcs/0005-agent-harness.md:448-449 ("Area rules", Agent harness and tests.md rows) | Authority: P17, P24
Finding: [late-catch] The R1-REC-05 answer rests on the "Governing specification" column naming what governs each area, but two rows name fewer RFCs than the matching rule's rfcs: frontmatter, the source REQ-HRN-069 checks; #575 covers only the three missing paths of the Agent harness row.
Evidence: agents/rules/harness.md:17-25 at 59b558aa lists RFC-0005, RFC-0007, RFC-0014, RFC-0015, RFC-0016, Proposed RFC-0017, Proposed RFC-0023 and RFC-0042, while row 448 names RFC-0005, RFC-0007, RFC-0014 and RFC-0015; agents/rules/tests.md rfcs: includes rfcs/0015-agentic-development.md#Verification, which row 449 omits.
Resolution condition: #575's Agent harness item widens to add RFC-0016 and RFC-0042 (and RFC-0017 and RFC-0023 or a note that they are Proposed) to row 448 and RFC-0015 Verification to row 449; or the author answers that the table is design orientation and the rules' rfcs: frontmatter (REQ-HRN-046, 048, 069) is the checked source for governing RFCs.
```

### Pass 3

None. The changed lines are `P11`-clean and cite permanent IDs only
(`D8326-024`); newly named `REQ-HRN-204` is an always-loaded-text budget
check superseded by `REQ-HRN-152`, not a protection, so naming it
superseded weakens nothing.

### Pass 4

None. No requirement row changed, so no `TC-0005-*`, `docs/features.json`
or traceability change is needed; `rfc-index.json`, `rfc-summary.md`,
`governance-index.json` and `context-profiles.md` report RFC-0005 at v1.39
with the +21-character delta.

## REV-0005-04: Disposition Ledger

| ID | Code | Disposition | Evidence |
| --- | --- | --- | --- |
| `R1-REC-01` | `REC` | `Fixed` (verified) | `59b558aa`, `rfcs/0005-agent-harness.md:24-31` names `REQ-HRN-100`, `101`, `106`, `107` and `204`; `rfcs/0014-harness-evaluation.md:239` reads "Superseded by REQ-HRN-152 (v1.7)"; `rfcs/README.md:130-131` places all five in the RFC-0007 and RFC-0014 ranges; a grep of both RFCs finds exactly these five superseded `REQ-HRN` rows. Closed. |
| `R1-REC-02` | `REC` | `Answered` (rejected, still open) | The rationale says the kept sentence carries a note "the README row does not" (slot `170` folded into `172`); `rfcs/README.md:128` at `59b558aa` already reads "`170` folded into `172`". It also calls `171` through `199` this RFC's amendment slots, while the same row gives the block as `170` to `199` and `293` to `299` with `293`–`296` defined (RFC-0005 v1.36 added `REQ-HRN-294` to `296`). The answer leaves the finding's concern standing at `rfcs/0005-agent-harness.md:100-102`. Close by naming the whole block ("`171` to `199` and `293` to `299`"), pointing RFC-0005's own ranges at the README anchor, deferring to a tracked issue, or an accurate rationale. |
| `R1-REC-03` | `REC` | `Deferred` (verified) | #574 is open (milestone v0.0, parent #424); its "Stale range row (`R1-REC-03`)" item and Definition of done checkbox name the `rfcs/README.md` RFC-0040 row; the row is unchanged at `59b558aa` (`rfcs/README.md:99`). Closed for RFC-0005. |
| `R1-REC-04` | `REC` | `Deferred` (verified) | #575 is open (milestone v0.0); its "Area rules row (RFC-0005 `R1-REC-04`)" item and Definition of done name `.grok/`, `.opencode/` and `opencode.jsonc`; the gap is present at `rfcs/0005-agent-harness.md:448`. Closed for RFC-0005. |
| `R1-REC-05` | `REC` | `Answered` (verified) | The column is "Governing specification" and Design says a rule gives "the RFC sections and requirement ranges that govern the area", while `agents/rules/tests.md` TST-1 to TST-9 cite check IDs; row 449 now ends with `242`; no current requirement compares the table with the rules (`REQ-HRN-048` checks references exist, `REQ-HRN-069` checks RFCs against rule frontmatter). Direct engagement; closed. The partial premise is carried as `R2-REC-01`. |

`DISPOSITION-LEDGER: incomplete` because the `R1-REC-02` entry is
contradicted by the pinned files. `openTotal` falls from 5 (Round 1) to 2
(Round 2), so the circuit-breaker's non-decrease condition does not apply;
`R1-REC-02` reaches its `origin + 2` limit at Round 3, where it halts with
`needs-author` if still open.

## REV-0005-05: Verification evidence

- `git log --oneline -5` and `git rev-parse`: HEAD `59b558aa`, parent
  `8ac3fa0b` (Round 1 reports), non-squashed.
- `git show 59b558aa -- rfcs/0005-agent-harness.md
  docs/engineering/context-profiles.md`: the delta described in
  `REV-0005-02`.
- `git diff 47112b73 59b558aa -- rfcs/0005-agent-harness.md
  docs/engineering/rfcs/0005-agent-harness-history.md`: no requirement
  table row changed.
- `git grep` at `59b558aa`: `rfcs/README.md:128` ("`170` folded into
  `172`"); `agents/rules/harness.md:17-25` (`rfcs:` list);
  `agents/rules/tests.md`; superseded `REQ-HRN` rows in RFC-0007 and
  RFC-0014; `docs/decisions.md` `D1062-001` present with empty
  `superseded_by`.
- `npm run --silent issue:view -- 574` and `-- 575`: both open with the
  deferred items and observable done conditions.
- `npm run --silent rfc -- 14 --req REQ-HRN-204`: "Superseded by
  REQ-HRN-152 (v1.7)".
- `npm run --silent check:refs -- rfcs/0005-agent-harness.md
  docs/engineering/rfcs/0005-agent-harness-history.md`: 0 blocking, 12
  warnings (pre-existing phase shorthand on unchanged lines), 0 waivers.
- `npm run --silent lint:md -- rfcs/0005-agent-harness.md`: 0 issues.
- `npm run --silent governance:sync -- --check`: ok, 4 outputs;
  `npm run --silent agents:sync -- --check`: clean;
  `npm run --silent trace -- --check`: ok.
- `git status --porcelain`: empty before and after the pass workers' checks.
- This report was written by the reviewer at its assigned path; the calling
  session validates it with `npm run check:review` and commits it.
