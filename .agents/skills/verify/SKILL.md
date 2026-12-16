---
name: verify
target-version: v0.0
description: "Use when verifying changes before committing or pushing, running repository checks and branch requirement tests, or gathering test-first log entries for a pull request."
---

# Verify

Run deterministic verification before every commit and push, and collect
evidence for pull request reporting
([RFC-0005](../../../rfcs/0005-agent-harness.md#skills), `REQ-HRN-059`,
`REQ-HRN-060`, `REQ-HRN-065`).

## Steps

1. Run `npm run guard -- --staged` on staged files so real-corpus paths and
   unmarked transcript shapes stop before commit (`REQ-HRN-017`).
2. Run `npm run check` and `npm test` to confirm formatting, linting,
   typechecking, unit tests, tree guard and `agents:sync -- --check` pass.
3. Run `npm run lint:md` and `npm run lint:instructions` whenever Markdown or
   agent-facing sources changed (`REQ-HRN-013`, `REQ-HRN-014`, `REQ-HRN-067`).
4. Once `npm run verify` is wired (`REQ-HRN-060`, `REQ-HRN-065`), invoke it
   before each commit and push to execute `npm run check` plus every test named
   with a requirement ID touched on the branch since `origin/main`.
5. Report every failing command or test with its exact output and fix it before
   committing or pushing.
6. Copy every observe-mode or `.test-first-bypass` log entry that `verify`
   prints for the current branch into the pull request body's "Test changes"
   section (`REQ-HRN-065`).

For Git-sensitive changes, run `npm run test:git-preservation` and
`npm run test:protected -- test` on macOS. Check
[Git isolation](../../../rfcs/0008-repository-build-release.md#protecting-git-state)
for coverage limits. Record each result separately from ordinary tests.
If protection fails, stop the affected run and report the missing proof.

## Completion criteria

- Every applicable command above exits 0 and appears in your verification
  evidence.
- Every observe-mode or bypass `test-first` entry for the branch is accounted
  for with its reason in the pull request body.
