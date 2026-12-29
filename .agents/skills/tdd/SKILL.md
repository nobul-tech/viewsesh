---
name: tdd
target-version: v0.0
description: "Use when implementing an RFC requirement test-first, authoring hook tests, proving [property] or [environment] tags, or handling a test contradicting its RFC."
---

# Test-first development

Run requirement-first RED-GREEN-REFACTOR with isolated contexts
([RFC-0005](../../../rfcs/0005-agent-harness.md#skills), `REQ-HRN-059`,
`Df9cf-027`, `Df9cf-058`, `D65ce-039`, `D1062-006`).

## Steps

1. **Locate spec.** Read `REQ-*`, proof tags (`[example]`, `[property]`,
   `[environment]`), Design and `-test-plan.md` negative controls
   (`REQ-GOV-029`). Cover hook instructions, data and behavior (`Df9cf-058`).
2. **Failing test.** Launch an isolated test author with spec, test plan and
   conventions. Write a failing `REQ-*` test (seeded `>= 100`-case generator
   printing failing seed or exhaustive finite domain for `[property]`,
   `REQ-BLD-236`; `<ID> environment: <where>` for `[environment]`), confirm an
   assertion failure (`REQ-BLD-043`), run `trace`/`agents:sync` and commit.
3. **Pre-implementation review (`REQ-PRC-134`).** On high-risk
   (`agents/risk-tiers.json`), multi-requirement or RFC-feature changes, run
   `code-reviewer.md` pre-implementation mode independently from test author
   and implementer before coding; halt on blockers.
4. **Implementation.** Launch an isolated implementer with only ID and test
   path to write minimal passing code and commit.
5. **Disputed tests (`REQ-PRC-017`).** Leave contradicting tests intact, record
   `BLOCKED: <test> contradicts <REQ id>` and stop for a ruling.
6. **Verify and bypasses.** Confirm red->green, refactor under `npm run check`
   and `npm test`, and copy `.test-first-bypass` (`REQ-HRN-063`/`065`) into PR
   "Test changes".

## Completion criteria

- Commit 1 fails by assertion matching proof tags and negative controls
  (passing `REQ-PRC-134` review when required), commit 2 passes checks,
  disputes halt with `BLOCKED:`, and bypasses appear in PR "Test changes".
