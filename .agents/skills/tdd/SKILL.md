---
name: tdd
target-version: v0.0
description: "Use when implementing a specification requirement test-first with isolated test authoring and implementation steps under RFC-0005."
---

# Test-first development

Execute requirement-first RED-GREEN-REFACTOR with separated test and code
contexts so tests verify the specification rather than an implementation plan
([RFC-0005](../../../rfcs/0005-agent-harness.md#skills), `REQ-HRN-059`).

## Steps

1. Locate the exact `REQ-<AREA>-<NNN>` row and Design section in its governing
   RFC and confirm the workspace test runner exists.
2. **RED (test author):** Launch a separate test-author subagent with the RFC
   requirement, Design section and test conventions alone. That subagent writes
   a failing test named with `REQ-<AREA>-<NNN>`, confirms it fails for the
   expected reason and commits the test.
3. **GREEN (implementer):** Launch a separate implementer subagent with only
   the requirement ID and the committed test file path. That subagent writes
   the minimal code needed for the test to pass and commits the change.
4. **Verify transitions:** Confirm the requirement test failed at the RED
   commit and passes at the GREEN commit, then refactor while keeping
   `npm run check` and `npm test` green.
5. **Documented bypasses:** When a refactor or cross-workspace test requires
   editing source ahead of a local test, add `<path-glob> -- <reason>` to
   `.test-first-bypass` (`REQ-HRN-063`) and carry the entry into the pull
   request "Test changes" section (`REQ-HRN-065`).

## Completion criteria

- Commit 1 adds a failing test named with `REQ-<AREA>-<NNN>` and commit 2 makes
  it pass cleanly under `npm run check` and `npm test`.
- Any `.test-first-bypass` entry used during the change is recorded with its
  reason in the pull request "Test changes" section.
