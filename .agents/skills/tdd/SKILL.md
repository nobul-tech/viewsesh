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

1. **Spec.** Read `REQ-*`, proof tags (`[example]`, `[property]`,
   `[environment]`), Design and `-test-plan.md` (or `## Test plan`) negative
   controls (`REQ-GOV-029`). Cover hook instructions, data, behavior
   (`Df9cf-058`).
2. **Red test.** Launch isolated test author with spec/test plan. Write failing
   `REQ-*` tests (`REQ-BLD-236`: replay seed via `VIEWSESH_PROP_SEED`/helper
   failing closed on bad seeds, `>= 100` inputs or `REQ-BLD-110` inner floor,
   printing failing seeds, or exhaustive finite domain;
   `<ID> environment: <where>`), confirm assertion failure (`REQ-BLD-043`), run
   `trace`/`agents:sync`, commit.
3. **Pre-impl review (`REQ-PRC-134`).** On `<base>` `tier3`
   (`agents/risk-tiers.json`) or `>= 2` `REQ-*` executable changes, run
   `code-reviewer.md` pre-impl mode independently (isolated runner, `<base>`
   rules); halt on blockers (2-round cap -> `needs-author` RFI); copy
   `P11`-sanitized `PRE-IMPL-VERDICT` to PR `## Evidence`.
4. **Implement.** Launch isolated implementer with only ID and test path to
   write minimal passing code and commit.
5. **Disputes (`REQ-PRC-017`).** Keep contradicting tests intact, record
   `BLOCKED: <test> contradicts <REQ id>`, stop for ruling.
6. **Verify.** Confirm red->green, refactor under `npm run check`/`npm test`,
   copy `.test-first-bypass` (`REQ-HRN-063`/`065`) to PR "Test changes".

## Completion criteria

- Commit 1 fails by assertion matching tags/negative controls (`REQ-PRC-134`
  pass when triggered); commit 2 passes checks; disputes halt (`BLOCKED:`);
  bypasses appear in PR "Test changes".
