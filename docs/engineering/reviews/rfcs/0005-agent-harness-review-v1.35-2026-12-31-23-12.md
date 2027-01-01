# RFC-0005 Review: Agent harness (v1.35)

- Review of: [RFC-0005](../../../../rfcs/0005-agent-harness.md)
- Normative status: Non-normative review record (requirements live exclusively
  in RFC-0005)

## REV-0005-01: Round summary and verdict

```text
VERDICT: pass
TARGET: rfcs/0005-agent-harness.md (v1.35, #426)
ROUND: 6
PASSES: 0, 1, 2, 3, 4
SUBAGENTS: 2 dispatched, 2 completed
OBJECTIONS: 0
CORRECTIONS: 0
RISKS: 5 (5 resolved, 0 unresolved)
RECOMMENDATIONS: 17 (17 resolved, 0 unresolved)
UNRESOLVED-FEEDBACK: 0
DISPOSITION-LEDGER: complete
BLOCKING: none
EVIDENCE: ruled-closure record of Round 6 under D2f16-026 and D2f16-041, written by the calling session and not by a reviewer run: no subagent was dispatched for this record, and SUBAGENTS, RISKS and RECOMMENDATIONS repeat what the Round 6 reviewer run recorded in docs/engineering/reviews/rfcs/0005-agent-harness-review-v1.35-2026-12-31-17-10.md (two pass workers, verdict pass, zero open findings); that run was the verification-only review of D2f16-026 and ran Passes 1 and 2 alone, the two passes that owned a ruled item; Passes 0, 3 and 4 were not run in Round 6 for this RFC, and PASSES lists all five because D2f16-041 counts a review closed by ruling as a pass of all five passes in its final round; post-round factual corrections, made after doc review and confirmed by the calling session against the repository: rfcs/0005-agent-harness.md:1310-1315 now says that model: inherit is generated for Claude Code, Cursor and Antigravity (the three generated compliance-verifier definitions hold it and .codex/agents/compliance-verifier.toml holds no model key), and docs/engineering/rfcs/0005-agent-harness-test-plan.md TC-0005-55 names the single-quoted and quoted-key Codex inputs of control (4) as the ones run with CRLF line endings (tools/agent-sync/test/agent-write-perms.test.ts holds exactly those two CRLF variants), commit subjects "docs: correct three factual statements found in doc review (#426)" and "docs: rewrap one RFC-0005 paragraph to 80 columns (#426)"; docs/engineering/rfcs/0005-agent-harness-reference.md gained three source links and three rewraps, no word otherwise; no requirement row changed after Round 6; docs/decisions.md rows D2f16-017, D2f16-023, D2f16-026, D2f16-041; npm run check:review on this record; sibling record docs/engineering/reviews/rfcs/0000-rfc-process-review-v1.10-2026-12-31-23-12.md
REPORT: docs/engineering/reviews/rfcs/0000-rfc-process-review-v1.10-2026-12-31-23-12.md, docs/engineering/reviews/rfcs/0005-agent-harness-review-v1.35-2026-12-31-23-12.md
```

## REV-0005-02: Subagent dispatch and consolidation

- **What this record is:** the closure of Round 6 by ruling. The calling
  session wrote it. No reviewer ran for it and no subagent was dispatched
  for it. It exists because the pull request gate reads committed reports
  and accepts only a report whose block lists all five passes, and
  `D2f16-041` counts a review closed by ruling as a pass of all five passes
  in its final round.
- **What ran in Round 6:** the reviewer run recorded in
  [the 17-10 report](0005-agent-harness-review-v1.35-2026-12-31-17-10.md),
  pinned to `0f272ebd`: two pass workers dispatched, two completed, Passes
  1 and 2, `VERDICT: pass`. The counts in the block above are that run's.
  Passes 0, 3 and 4 did not run in Round 6 for this RFC, because the round
  was the verification-only review of `D2f16-026` and those passes owned no
  ruled item. That report stays as committed and is not cited by the pull
  request block.
- **Why Round 6 is closed:** Round 5 ended at the ceiling with zero
  objections and two open recommendations. Both were ruled, applied and
  verified in Round 6, which left no finding open.
- **Synchronized round:** the sibling record for `RFC-0000` carries the
  same round number and the same `REPORT:` set.
- **Duplicates, prose nits, trade-offs:** none arise in a closure record.

## REV-0005-03: Consolidated findings

None. Round 6 left no finding open for this RFC. One observation of the
Round 6 review that the project accepted, on the "Residual risk (T16)"
wording, is tracked in issue `#524`.

## REV-0005-04: Disposition Ledger

The Round 6 report verified both rows on disk and cited the ruling in
words because the decision row was not yet on its base. That row is
`D2f16-026`.

| ID | Code | Disposition | Evidence |
| --- | --- | --- | --- |
| `R5-REC-01` | `REC` | `Ruled` | `D2f16-026`. Change first committed as `0f272ebd`; verified by the Round 6 reviewer at `rfcs/0005-agent-harness.md:1495-1497` of that commit (the clause on which harnesses record a child's `PreToolUse` input). |
| `R5-REC-02` | `REC` | `Ruled` | `D2f16-026`. Change first committed as `0f272ebd`; verified by the Round 6 reviewer in the rollback steps of that commit (`rfcs/0005-agent-harness.md:1598-1600` and the steps after it). |

## REV-0005-05: Verification evidence

- The calling session wrote this record directly; no reviewer handed it
  back. `npm run check:review` on this file and `npm run audit:reviews`
  exit `0`.
- Text of `RFC-0005` and its supplements changed after the Round 6 pin,
  each confirmed by the calling session:
  - `rfcs/0005-agent-harness.md:1310-1315`: "with `model: inherit`" became
    "(`model: inherit` in the first three)". The generated
    `compliance-verifier` definitions under `.claude/agents/`,
    `.cursor/agents/` and `.agents/agents/` each hold `model: inherit`;
    `.codex/agents/compliance-verifier.toml` holds no model key. The
    paragraph was rewrapped to 80 columns.
  - `docs/engineering/rfcs/0005-agent-harness-test-plan.md`, `TC-0005-55`:
    "the Codex inputs of control (4)" became "the single-quoted and
    quoted-key Codex inputs of control (4)". The two variant lists in
    `tools/agent-sync/test/agent-write-perms.test.ts` mark exactly one
    single-quoted value and one quoted key for CRLF.
  - `docs/engineering/rfcs/0005-agent-harness-reference.md`: three bare
    source labels became links to the `Sources` section of `RFC-0005`, and
    three paragraphs were rewrapped.
  - No requirement row changed after Round 6.
- The branch was replayed onto a newer base after Round 6, so the commit
  abbreviation `0f272ebd` names the change as first committed; the
  replayed commit keeps the same subject and content.
- Decisions read: `D2f16-017`, `D2f16-023`, `D2f16-026`, `D2f16-036`,
  `D2f16-041` in `docs/decisions.md`.
