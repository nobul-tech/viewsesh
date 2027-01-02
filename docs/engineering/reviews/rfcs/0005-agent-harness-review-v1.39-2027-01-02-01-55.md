# RFC-0005 Review: Agent harness (v1.39)

- Review of: [RFC-0005](../../../../rfcs/0005-agent-harness.md)
- Normative status: Non-normative review record (requirements live exclusively
  in RFC-0005)

## REV-0005-01: Round summary and verdict

```text
VERDICT: fail
TARGET: rfcs/0005-agent-harness.md (v1.39, #477) at commit c5c151dc, base 47112b73
ROUND: 1
PASSES: 0, 1, 2, 3, 4
SUBAGENTS: 5 dispatched, 5 completed
OBJECTIONS: 0
CORRECTIONS: 0
RISKS: 0 (0 resolved, 0 unresolved)
RECOMMENDATIONS: 5 (0 resolved, 5 unresolved)
UNRESOLVED-FEEDBACK: 5
DISPOSITION-LEDGER: none
BLOCKING: none (no OBJ or COR; the verdict fails only on R1-REC-01 to R1-REC-05 awaiting author dispositions)
EVIDENCE: git diff 47112b73..c5c151dc over rfcs/0005-agent-harness.md and docs/engineering/rfcs/0005-agent-harness-history.md; rfcs/README.md requirement ID ranges; rfcs/0007-agent-attestation.md, rfcs/0008-repository-build-release.md (REQ-BLD-079, REQ-BLD-242), rfcs/0014-harness-evaluation.md (REQ-HRN-204), rfcs/0040-governance-lifecycle.md (REQ-GOV-071, REQ-GOV-077); agents/rules/tests.md, agents/rules/harness.md, agents/rules/rfcs.md and synced copies; docs/engineering/rfc-index.json, rfc-summary.md, governance-index.json; docs/decisions.md D1062-001; npm run check:refs (0 blocking), npm run lint:md (0 issues), npm run governance:sync -- --check (ok)
REPORT: docs/engineering/reviews/rfcs/0005-agent-harness-review-v1.39-2027-01-02-01-55.md, docs/engineering/reviews/rfcs/0008-repository-build-release-review-v1.46-2027-01-02-01-55.md, docs/engineering/reviews/rfcs/0014-harness-evaluation-review-v1.18-2027-01-02-01-55.md, docs/engineering/reviews/rfcs/0015-agentic-development-review-v1.18-2027-01-02-01-55.md, docs/engineering/reviews/rfcs/0016-change-delivery-lifecycle-review-v1.12-2027-01-02-01-55.md
```

## REV-0005-02: Subagent dispatch and consolidation

- **Pinned commit:** `c5c151dc` (base `47112b73`, `origin/main`). The
  worktree HEAD equalled the pin and the tree was clean before and after the
  pass workers' checks.
- **Dispatch:** five isolated read-only pass workers (Pass 0 to Pass 4),
  launched in parallel, 5 of 5 completed on the first attempt, no retries.
  Each received only the diff, its pass rubric and its narrow authorities.
- **Scope:** a citation-only amendment under `D1062-001`: the
  `## Requirements` range sentence now links to
  `rfcs/README.md#requirement-id-ranges` for the RFC-0007 and RFC-0014
  `REQ-HRN-*` ranges; the `tests.md` row of "Area rules" moves superseded
  `REQ-BLD-079` to its successor `REQ-BLD-242`; "RFC summary" moves
  superseded `REQ-GOV-071` to `REQ-GOV-077`; a `v1.39` `Versions:` entry; and
  `v1.36` archived verbatim in the history supplement.
- **Duplicates merged:** the incomplete superseded-ID list in the v1.39 entry
  (Pass 0, Pass 1) became `R1-REC-01`; the partial restatement of RFC-0005's
  own ranges (Pass 0, Pass 2, Pass 4) became `R1-REC-02`.
- **Routed to `doc-reviewer`:** `rfcs/0005-agent-harness.md:102` (an added
  line) is 81 characters; `lint:md` passes it under non-strict `MD013`.
- **Out-of-scope observations (not findings):** mission names in the archived
  v1.36 and v1.35 entries and "session 2f16" in the retained v1.38 entry
  predate this amendment, which moved them verbatim and added none.
- **Cross-pass conflicts:** none. Every pass agreed that the successor IDs
  are correct and that no ownership information, protection or live ID was
  lost.

## REV-0005-03: Consolidated findings

### Pass 0

```text
[R1-REC-01] Pass 0 | rfcs/0005-agent-harness.md:24-31 (v1.39 Versions entry) | Authority: REQ-GOV-016, D1062-001
Finding: The v1.39 entry says the removed restated ranges "span superseded `REQ-HRN-100`, `101`, `106` and `107`", which reads as a complete list; the removed RFC-0014 range `200 to 249` also spans superseded `REQ-HRN-204`.
Evidence: rfcs/0014-harness-evaluation.md:235 at c5c151dc reads "| REQ-HRN-204 | Superseded by REQ-HRN-152 (v1.7)"; rfcs/0007-agent-attestation.md:177, 179, 183, 184 confirm the four IDs named.
Resolution condition: The v1.39 entry also names `REQ-HRN-204`, or words the list as examples ("such as").
```

```text
[R1-REC-02] Pass 0 | rfcs/0005-agent-harness.md:98-102 (## Requirements) | Authority: P17
Finding: The paragraph now defers RFC-0007 and RFC-0014 ownership to the README table but still restates only part of RFC-0005's own ownership ("REQ-HRN-171 through 199 belong to this RFC"), while the README assigns RFC-0005 `001` to `017`, `025` to `099`, `170` to `199` and `250` to `309`; a reader can take 171 to 199 as the whole range.
Evidence: rfcs/README.md:126 at c5c151dc against rfcs/0005-agent-harness.md:100-101.
Resolution condition: The sentence points RFC-0005's own ranges at the same README anchor or states that 171 to 199 is this RFC's amendment block; or the author answers why the current wording stays, or defers it to a tracked issue.
```

### Pass 1

```text
[R1-REC-03] Pass 1 | rfcs/README.md:99 (Requirement ID ranges, REQ-GOV-050 to 149 row) | Authority: P17 (engineering)
Finding: [late-catch] The README table, now the single source RFC-0005 links to for ranges, lists RFC-0040 `070`–`076` as active and omits `077`–`079`, while `REQ-GOV-071` and `073` are superseded and `077` to `079` are active. The `REQ-HRN` rows v1.39 links to are correct, so this is a ripple into the link target, outside RFC-0005's text.
Evidence: rfcs/README.md:99 at c5c151dc ("`070`–`076`, `080`, `085`–`094`, `100` active; `081`–`084` superseded"); rfcs/0040-governance-lifecycle.md:161, 163 (071, 073 superseded).
Resolution condition: A tracked issue or the RFC-0040 owner's README fix lists `071` and `073` as superseded and `077` to `079` as active; a `Deferred` disposition naming that issue closes it for RFC-0005.
```

### Pass 2

```text
[R1-REC-04] Pass 2 | rfcs/0005-agent-harness.md:448 ("Area rules", Agent harness row) | Authority: P24, P17
Finding: [late-catch] The "Area rules" table the amendment edits leaves its Agent harness row naming `agents/`, `.claude/`, `.cursor/`, `.agents/`, `.codex/` and `tools/` paths, while the `harness.md` rule it governs also covers `.grok/**`, `.opencode/**` and `opencode.jsonc`.
Evidence: agents/rules/harness.md:7, 10, 11 at c5c151dc list ".grok/**", ".opencode/**" and "opencode.jsonc" in `paths:`.
Resolution condition: A later amendment adds `.grok/`, `.opencode/` and `opencode.jsonc` to the row, or the author defers it to a tracked issue.
```

```text
[R1-REC-05] Pass 2 | rfcs/0005-agent-harness.md:449 ("Area rules", tests.md row) | Authority: P17
Finding: The corrected `tests.md` row and the `agents/rules/tests.md` rule cite different requirement sets (the rule cites `REQ-BLD-098`, `210`, `219`, `236` and `REQ-PRC-134`, which the row omits), and no generator or check compares the table with the rules, so the two can drift without a failing check.
Evidence: agents/rules/tests.md (TST-1 to TST-9) at c5c151dc; git grep over tools/ and agents/ finds no reader of the "Area rules" table beyond a pointer string in tools/agent-hooks/src/subagent-context.ts:25.
Resolution condition: The author answers that the row names governing RFC ranges by design (not the rule's check IDs), or defers a row-versus-rule consistency check to a tracked issue.
```

### Pass 3

None. The changed lines are `P11`-clean and cite permanent IDs only;
`REQ-BLD-242` carries the whole CI test-coverage content of `REQ-BLD-079`,
and the test-isolation and real-Git protections (`REQ-BLD-210`, `219`) stay
routed through `agents/rules/tests.md`, untouched by this amendment.

### Pass 4

None beyond the merged `R1-REC-02`. No requirement row changed, so no
`TC-0005-*`, `docs/features.json` or traceability change is needed; derived
indexes report RFC-0005 at v1.39; `REQ-GOV-016` holds with three inline
entries (v1.39, v1.38, v1.37) and v1.36 archived verbatim.

## REV-0005-04: Disposition Ledger

None (Round 1)

## REV-0005-05: Verification evidence

- `git diff 47112b73 c5c151dc -- rfcs/0005-agent-harness.md
  docs/engineering/rfcs/0005-agent-harness-history.md`: the amendment
  described in `REV-0005-02`; the archived v1.36 lines are byte-identical to
  the removed lines.
- `git show c5c151dc:docs/decisions.md`: `D1062-001` present.
- Successors at `c5c151dc`: RFC-0008 row `REQ-BLD-079` reads "Superseded by
  REQ-BLD-242 (v1.42)"; RFC-0040 row `REQ-GOV-071` reads "Superseded by
  REQ-GOV-077 (v1.12)"; every ID in the new `tests.md` row and "RFC summary"
  list is active; `rfcs/README.md#requirement-id-ranges` exists and assigns
  RFC-0007 `018` to `024` and `100` to `149` and RFC-0014 `150` to `169` and
  `200` to `249` (plus `310`).
- `npm run --silent check:refs -- rfcs/0005-agent-harness.md
  docs/engineering/rfcs/0005-agent-harness-history.md`: 2 files, 0 blocking,
  12 warnings (pre-existing phase shorthand on unchanged lines), 0 waivers.
- `npm run --silent lint:md` on both files: 0 issues.
- `npm run --silent governance:sync -- --check`: ok, 4 outputs; RFC-0005 at
  v1.39 in `rfc-index.json`, `rfc-summary.md` and `governance-index.json`.
- Orchestrator spot-checks at `c5c151dc`: `REQ-HRN-204` superseded
  (rfcs/0014-harness-evaluation.md:235); README RFC-0040 row
  (rfcs/README.md:99); `harness.md` `paths:` entries for `.grok/**`,
  `.opencode/**` and `opencode.jsonc`.
- This report was written by the reviewer at its assigned path; the calling
  session validates it with `npm run check:review` and commits it.
