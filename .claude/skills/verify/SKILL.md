---
name: verify
target-version: v0.0
description: "Use when verifying changes before committing or pushing, running repository checks and requirement suites, gathering environment evidence or collecting test-first logs."
---

# Verify

Run deterministic checks before every commit and push, and gather evidence for
pull request reporting ([RFC-0005](../../../rfcs/0005-agent-harness.md#skills),
`REQ-HRN-059`, `060`, `065`, `D65ce-038`, `039`).

## Steps

1. **Stage guard.** Run `npm run guard -- --staged` to block real-corpus paths
   and unmarked transcript shapes before commit (`REQ-HRN-017`).
2. **Core checks.** Run `npm run check` and `npm test` to verify format, lint,
   typecheck, tests, leaks, tree guard, `agents:sync -- --check`,
   `trace -- --check`, `features:check` and instructions (`P8`, `Df9cf-027`).
3. **Markdown and instructions.** Run `npm run lint:md` and
   `npm run lint:instructions` on changed Markdown or agent-facing files
   (`REQ-HRN-013`, `014`, `067`).
4. **Branch requirements.** Once `npm run verify` is wired (`REQ-HRN-060`,
   `065`), run it before commit/push for `npm run check` plus branch
   requirement tests since `origin/main`.
5. **Environment and proof tags.** On harness, hook or workflow edits, run the
   subject in its real environment and record command, revision, exit status
   and log line under `## Environment evidence` (`D65ce-038`, `REQ-DLV-081`),
   grading retrieval, delivery, receipt and behavior separately (`Df9cf-035`).
   Confirm every `[property]` and `[environment]` tag has a matching test
   (`D65ce-039`, `P8`).
6. **Git-sensitive changes.** Run `npm run test:git-preservation` and
   `npm run test:protected -- test` on macOS per
   [Git isolation](../../../rfcs/0008-repository-build-release.md#protecting-git-state).
   Record results separately; if protection fails, stop and report the gap.
7. **Failures and test-first log.** Fix every failure before committing or
   pushing, and copy branch observe-mode or `.test-first-bypass` entries into
   PR "Test changes" (`REQ-HRN-065`).

## Completion criteria

- Applicable commands exit 0, `## Environment evidence` is filled when
  environment paths changed, and all `test-first` entries are reported.
