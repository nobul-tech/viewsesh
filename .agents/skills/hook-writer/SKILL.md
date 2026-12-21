---
name: hook-writer
target-version: v0.0
description: "Use when specifying, authoring, updating, testing or qualifying a viewsesh repository hook, its per-harness shims, compliance logging or pre-emission validation under RFC-0017 and RFC-0024 through 0035."
---

# Hook authoring and qualification

Canonical procedure for authoring and qualifying viewsesh repository hooks
(`REQ-HRN-174`, `Df9cf-038`, `Df9cf-062`), paired with
[hook-writer.md](../../../agents/profiles/hook-writer.md) (required context)
and [hook-writer.md](../../../agents/prompts/hook-writer.md) (role mission).
Follow [RFC-0017](../../../rfcs/0017-harness-engineering.md) and the hook's
allocated RFC (`RFC-0024` through `RFC-0035`, `REQ-HOK-001` through `599`).
Native `hook-writer` agent activation across Claude Code (`CC`), Antigravity
(`AG`), Cursor agent CLI 2.x (`CU`) and Codex (`CD`) remains gated on
per-surface launch verification (`#354`, `REQ-HRN-174`).

## Steps

1. **Verify RFC allocation and native contracts.** Confirm the hook has one
   single purpose and its RFC (`rfcs/NNNN-hook-<name>.md`) carries all eleven
   required sections, native input and output contracts per supported harness
   and explicit failure recovery (`REQ-HEN-014`, `017`, `022`). Check
   `rfcs/README.md`, active branches and open pull requests before allocating
   new requirement IDs.
2. **Write failing tests across three layers (`Df9cf-058`).** Follow the
   [`tdd`](../tdd/SKILL.md) skill to write failing tests covering hook
   instructions, hook data or schemas and behavioral cases before writing hook
   code. Cover missing or malformed native fields, duplicate suppression
   (`REQ-HRN-025`), Antigravity exit-0 JSON denials (`REQ-HRN-274`) and
   concurrent hook execution without execution-order assumptions
   (`REQ-HEN-016`, `017`).
3. **Implement shared command, shims and registry entries (`REQ-HEN-015`,
   `016`).** Place the shared hook command, instructions and data under
   `tools/agent-hooks/src/<hook>/`, shared helpers under
   `tools/agent-hooks/src/shared/` and schemas under
   `tools/agent-hooks/src/schemas/`. Generate four thin per-harness shims
   (`-cc`, `-ag`, `-cu`, `-cd`) under `tools/agent-hooks/src/shims/` passing
   `--harness <id>` and raw stdin JSON, and register the artifact in
   `agents/harness-artifacts.json` joining to
   `docs/engineering/repo-inventory.json`.
4. **Enforce pre-emission validation and truncation checks (`Df9cf-057`,
   `REQ-HEN-018`).** Run the five-step pipeline before emitting stdout:
   construct instructions, validate instructions and references, serialize the
   native response, validate serialized JSON and emit a complete byte stream.
   Test exact boundaries, overflow, partial JSON, missing middle or end, split
   Unicode sequences and exit-0 silent loss; withhold invalid emission and fail
   qualification on any truncation, repairing delivery and repeating the trial.
5. **Emit redacted compliance logs and check timeouts (`Df9cf-038`,
   `REQ-HEN-019`).** Write structured compliance records (hook ID, harness,
   surface, event, status, validation outcome, duration ms) omitting raw hook
   payloads, email addresses and home directory paths (`REQ-HRN-044`). Measure
   execution duration against each harness's native timeout; on expiry, report
   the hook and surface, apply its documented failure action and retest after
   repair.
6. **Qualify across platforms and surfaces (`REQ-HEN-016`, `020`, `021`).**
   Test hooks and shims on macOS, Windows 11 and Ubuntu LTS. Start enforcement
   hooks in `observe` mode until a recorded decision graduates them
   (`D7141-139`). Qualify each surface through generation, discovery, loading,
   receipt, behavior, transitions and negative controls, grading retrieval,
   delivery, receipt, comprehension and behavioral application separately
   (`Df9cf-035`). Keep verified legacy paths active until replacement and
   rollback pass on every target surface.

## Completion criteria

- Hook RFC, `tools/agent-hooks/src/<hook>/`, four synced `-cc`/`-ag`/`-cu`/
  `-cd` shims and `agents/harness-artifacts.json` entries pass `npm run check`,
  `npm test` and cross-platform concurrency, truncation and compliance-logging
  tests.
- Separate delivery, receipt and behavioral qualification evidence is recorded
  for every target surface with zero truncation or silent loss.
