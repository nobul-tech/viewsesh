---
name: tdd
target-version: v0.0
description: "Use when implementing an RFC requirement test-first, authoring hook tests, proving [property] or [environment] tags, or handling a test contradicting its RFC."
---

# Test-first development

Run requirement-first RED-GREEN-REFACTOR with isolated test and code contexts
([RFC-0005](../../../rfcs/0005-agent-harness.md#skills), `REQ-HRN-059`,
`Df9cf-027`, `Df9cf-058`, `D65ce-039`).

## Steps

1. **Locate spec.** Read `REQ-<AREA>-<NNN>`, proof tags (`[example]`,
   `[property]`, `[environment]`; `D65ce-039`) and Design. For hooks, cover
   instructions, data and behavior test-first (`Df9cf-058`).
2. **Failing test.** Launch a separate test-author subagent with only the
   requirement, Design and test conventions. It writes a failing test named
   with `REQ-<AREA>-<NNN>` (property test for `[property]`; `<ID> environment:
   <where>` for `[environment]`; `P8`), confirms failure, runs `npm run trace`
   and `npm run agents:sync` when outputs change (`Df9cf-027`), and commits.
3. **Implementation.** Launch a separate implementer subagent with only the
   requirement ID and committed test path. It writes minimal passing code and
   commits.
4. **Disputed tests (`REQ-PRC-017`).** When an existing test contradicts its
   RFC, leave it unmodified, record `BLOCKED: <test> contradicts <REQ id>` in
   the PR body (or report to your caller) and stop for a ruling.
5. **Verify and refactor.** Confirm fail at commit 1 and pass at commit 2, then
   refactor keeping `npm run check` and `npm test` green.
6. **Bypasses.** For refactors or cross-workspace tests, add
   `<path-glob> -- <reason>` to `.test-first-bypass` (`REQ-HRN-063`) and copy
   it into PR "Test changes" (`REQ-HRN-065`).

## Completion criteria

- Commit 1 adds a failing test matching every proof tag (with synced outputs),
  commit 2 passes `npm run check` and `npm test`, disputed tests stop with
  `BLOCKED:` (`REQ-PRC-017`), and bypasses appear in PR "Test changes".
