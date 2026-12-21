# RFC-0031: Hook — lint-on-edit

- Status: Proposed
- Created: 2026-12-21
- Authors: mission Mb34e-004-format-lint-hooks for
  M8326-005-hook-specifications (Antigravity), for the maintainer
- Supersedes:
- Superseded by:

Versions:

- v1.0 (2026-12-21, mission Mb34e-004-format-lint-hooks for
  M8326-005-hook-specifications): defines the single-purpose read-only
  `lint-on-edit` hook contract (`REQ-HOK-350` to `359`), native result
  preservation across all four harnesses, order-independent concurrency with
  `format-on-edit`, and `D8326-004` diagrams (`FIG-0031-01`, `FIG-0031-02`).

## Summary

This RFC specifies `lint-on-edit`, a single-purpose read-only post-edit hook
that reports Biome and Markdown lint diagnostics for edited repository files
across Claude Code, Cursor agent CLI 2.x, Antigravity and Codex. It delivers
sanitized findings through each harness's native context channel without
mutating files or altering tool results.

## Motivation

### Intent

Provide immediate, read-only lint feedback on every edited source or Markdown
file so agents fix static-analysis, Markdown, and instruction-prose defects
right after an edit while keeping file mutation and governance reminders in
separate hooks (`P23`, `D2432-006`).

### Problem and evidence

The legacy `tools/agent-hooks/src/format-on-edit.ts` runs Biome formatting,
Biome linting, `markdownlint-cli2`, and decision-principle reminders inside one
script (S2). Separating read-only diagnostics into `lint-on-edit` lets linting
run independently of formatting (`RFC-0030`), guarantees zero unexpected disk
writes from the linter, and enforces native tool-result preservation (`#355`).

### Use case

When an agent edits a TypeScript module with a restricted import or a Markdown
document with a line-length or heading violation, `lint-on-edit` inspects that
file revision and injects up to 20 sanitized diagnostic lines into the agent's
native post-tool context channel.

### Scope and exclusions

This RFC owns read-only post-edit linting (`REQ-HOK-350` to `399`). Automatic
code formatting belongs to `format-on-edit`
([RFC-0030](0030-hook-format-on-edit.md)), decisions-and-principles reminders
belong to `decision-consistency`
([RFC-0032](0032-hook-decision-consistency.md)), and shared hook engineering
rules live in [RFC-0017](0017-harness-engineering.md).

## Requirements

This RFC defines `REQ-HOK-350` to `359` within the reserved `REQ-HOK-350` to
`399` range ([RFC index](README.md#requirement-id-ranges), `Df9cf-040`). Target
version is `v0.1` (`D2432-008`).

| ID | Requirement (EARS) |
| ---- | -------------------- |
| REQ-HOK-350 | When a supported harness emits a successful post-edit event for an existing file inside repository bounds, `lint-on-edit` shall run Biome lint (`lint --max-diagnostics=20`) with `biome.jsonc` on Biome-eligible files outside Biome exclusions, or `markdownlint-cli2` with `.markdownlint-cli2.jsonc` (plus `lint:instructions` on applicable agent-facing Markdown files) on `.md` files outside Markdown ignores, without writing to the edited file or any neighboring file (`REQ-HRN-008`, `REQ-HRN-013`, `REQ-HRN-067`, `#355`). [example] |
| REQ-HOK-351 | If a post-edit event signals a failed or aborted write, references a nonexistent path, resolves outside the repository root, or targets an ignored or unsupported extension, then `lint-on-edit` shall exit 0 with empty stdout and emit no lint diagnostics (`D2432-006`, `#355`). [example] |
| REQ-HOK-352 | `lint-on-edit` shall accept harness-native post-edit stdin JSON via `--harness <id>` (`claude`, `agy`, `cursor`, `codex`), extracting the edited path from `filePath`, `file_path`, `path`, `toolCall.args.Path`, `toolCall.args.path`, `toolCall.args.file_path`, `tool_input.file_path`, `tool_input.path`, `toolInput.file_path`, or `toolInput.path` and deriving the repository root from native workspace fields or environment variables (`REQ-HEN-017`, `#355`). [example] |
| REQ-HOK-353 | If stdin JSON delivered to `lint-on-edit` fails JSON parsing, is non-object, contains a non-string path value, or carries multiple path aliases resolving to distinct canonical files, then `lint-on-edit` shall exit 0 with empty stdout, leave disk state unchanged, and emit a sanitized stderr message naming the bad or conflicting alias and the repair action (`REQ-HEN-017`, `REQ-HRN-012`, `D40ff-008`, `#355`). [property] |
| REQ-HOK-354 | If `lint-on-edit` invoked via `lint-on-edit-cc` (`--harness claude`) receives a stdin payload containing `cursor_version`, then it shall exit 0 with empty stdout and empty stderr without executing Biome or Markdown lint (`REQ-HRN-025`, `REQ-HEN-017`). [example] |
| REQ-HOK-355 | When linting produces findings, `lint-on-edit` shall sanitize home paths and email addresses (`REQ-HRN-044`), cap output at 20 lines, pass the five-step pre-emission validation pipeline (`REQ-HEN-018`) without truncating JSON or splitting Unicode sequences, and emit diagnostics on each harness's native context channel — `hookSpecificOutput.additionalContext` (`hookEventName: "PostToolUse"`) on Claude Code, `additional_context` on Cursor, `overwriteResult` preserving the verbatim original `result` on Antigravity, and `additionalContext` on Codex — without dropping or altering the native tool result (`REQ-HEN-017`, `#355`). [property] [environment] |
| REQ-HOK-356 | If Biome, `markdownlint-cli2`, or instruction-lint is missing, crashes, or times out, or if an internal exception occurs during linting, then `lint-on-edit` shall exit 0 (fail open), write a sanitized diagnostic stripping home paths and email addresses to stderr, and emit a structured compliance log record omitting raw payloads (`REQ-HRN-012`, `REQ-HRN-044`, `REQ-HEN-019`, `D40ff-008`). [example] [environment] |
| REQ-HOK-357 | `lint-on-edit` shall run from `tools/agent-hooks/src/lint-on-edit/index.ts` through four generated shims (`lint-on-edit-cc.ts`, `lint-on-edit-ag.ts`, `lint-on-edit-cu.ts`, `lint-on-edit-cd.ts`), register in `agents/harness-artifacts.json` (`art:hooks:lint-on-edit`), and produce equivalent diagnostic behavior across macOS, Windows 11, and Ubuntu LTS (`D7141-058`, `REQ-HEN-015`, `REQ-HEN-016`). [example] [environment] |
| REQ-HOK-358 | When `lint-on-edit` executes concurrently with `format-on-edit` (`RFC-0030`) on the same edit event in either relative order, `lint-on-edit` shall inspect the intended edited file revision in read-only mode without corrupting concurrent writes or assuming `format-on-edit` completed first (`D2432-006`, `REQ-HEN-016`). [example] [environment] |
| REQ-HOK-359 | Before retiring legacy `tools/agent-hooks/src/format-on-edit.ts`, `lint-on-edit` shall pass source-lint, Markdown-lint, native-result-preservation, and rollback verification on all four harnesses independently of `format-on-edit` (`RFC-0030`) and `decision-consistency` (`RFC-0032`) (`REQ-HEN-021`). [example] [environment] |

## Design

### Hook identity, ownership and target version

- **Hook ID and artifact ID:** `lint-on-edit`, `art:hooks:lint-on-edit` (owner
  inherited from `docs/engineering/repo-inventory.json`, `REQ-HEN-015`).
- **Canonical command:** `tools/agent-hooks/src/lint-on-edit/index.ts` with
  metadata in `tools/agent-hooks/src/lint-on-edit/hook.json`.
- **Generated shims:** `tools/agent-hooks/src/shims/lint-on-edit-{cc,ag,cu,cd}.ts`
  passing `--harness <id>` and raw stdin JSON (`RFC-0017 REQ-HEN-016`).
- **Target version:** `v0.1` (`D2432-008`).

### Architecture and diagrams

`lint-on-edit` performs read-only static inspection and delivers sanitized
findings over each harness's native post-tool context channel. See
[FIG-0031-01](../docs/engineering/rfcs/0031-hook-lint-on-edit-diagrams.md#fig-0031-01)
for the lint dispatch and delivery flow and
[FIG-0031-02](../docs/engineering/rfcs/0031-hook-lint-on-edit-diagrams.md#fig-0031-02)
for order-independent concurrent execution with `format-on-edit` (`RFC-0030`).

### Events and matching conditions

The hook registers on post-edit file-mutation events across all four harnesses:

- **Claude Code:** `PostToolUse` matching `Write`, `Edit`, `MultiEdit`,
  `NotebookEdit`.
- **Cursor agent CLI 2.x:** `postToolUse` (file-edit tools) and `afterFileEdit`.
- **Antigravity:** `PostToolUse` matching `write_file`, `edit_file`,
  `replace_file_content`, `multi_replace_file_content`.
- **Codex (CLI and Desktop):** `PostToolUse` edit-tool bindings in
  `.codex/hooks.json`, with CLI and Desktop surfaces qualified independently
  (`RFC-0023`).

File routing selects one of two read-only linters for existing files inside
repository bounds:

- **Source and config files:** Biome-eligible extensions outside `biome.jsonc`
  exclusions run `biome lint --max-diagnostics=20 --colors=off --no-errors-on-unmatched`
  (including `docs/research/**/*.json`, which disables formatting while keeping
  linting enabled).
- **Markdown files:** `.md` files outside `.markdownlint-cli2.jsonc` ignores
  run `markdownlint-cli2` with `.markdownlint-cli2.jsonc` using the
  `:<rel-posix>` literal target syntax; agent-facing Markdown files under
  `agents/` and root or directory `AGENTS.md` / `CLAUDE.md` also run
  instruction-prose checks (`REQ-HRN-067`).

### Native input and output contract

Following `RFC-0017` `FIG-0017-10`, `lint-on-edit` owns its per-hook native
input and output contract (`D2432-006`, `REQ-HEN-017`):

- **Input fields and aliases:** Accepts a stdin JSON object carrying the native
  event name (`hook_event_name` or `hookEventName`), optional execution error
  indicators (`isError`, `error`, `status`, `tool_response.isError`), optional
  workspace root (`cwd`, `workspace_roots[0]`, `workspaceRoot`), optional
  Antigravity `result`, optional Cursor `cursor_version`, and a target path in
  any `#355` alias (`filePath`, `file_path`, `path`, `toolCall.args.Path`,
  `toolCall.args.path`, `toolCall.args.file_path`, `tool_input.file_path`,
  `tool_input.path`, `toolInput.file_path`, `toolInput.path`).
- **Missing, malformed and conflicting fields:** Missing path fields exit 0
  with empty stdout. Unparsable JSON, non-object payloads, non-string paths, or
  conflicting aliases resolving to different canonical files exit 0 with empty
  stdout and write a sanitized stderr diagnostic naming the defect and repair
  action (`REQ-HOK-353`).
- **Output structure and exit status:** Always exits 0 (fail open). Zero
  findings produce empty stdout (preserving the native tool result untouched).
  Non-empty findings pass the five-step pre-emission validator (`REQ-HEN-018`)
  and serialize per harness:
  - *Claude Code:* `{"hookSpecificOutput":{"hookEventName":"PostToolUse","additionalContext":"..."}}`
    (`--harness claude` steps aside silently if `cursor_version` is present,
    `REQ-HRN-025`).
  - *Cursor:* `{"additional_context":"..."}`, stripping `user_email` from all
    outputs and logs (`REQ-HRN-044`).
  - *Antigravity:* `{"overwriteResult":"<original result>\n\n<findings>"}`
    (or `<findings>` when `result` is empty), preserving the original tool
    result verbatim; if strict protojson rejects `overwriteResult` on a surface
    build, qualification records the gap and fallback (`REQ-HEN-020`).
  - *Codex CLI and Desktop:* `{"additionalContext":"..."}` via
    `.codex/hooks.json`, qualifying CLI and Desktop separately (`RFC-0023`).

### Command language, runtime and state

Implemented in TypeScript running on the pinned Node version (`.node-version`,
`D7141-058`). Spawns repository-pinned `biome` or `markdownlint-cli2` with a
15-second child timeout and zero write flags. Stateless per invocation: creates
no cache, lockfile, or persistent state on disk.

### Failure behaviour, logging and budgets

Missing linter binaries, crashed subprocesses, timeouts, or internal exceptions
fail open (exit 0), emit a sanitized stderr line (`lint-on-edit: <sanitized
detail>; run npm ci or inspect linter config`), and record a structured
compliance log entry (`REQ-HEN-019`) excluding raw payloads, emails, and home
paths (`REQ-HRN-044`). Latency is measured against native hook timeouts during
evaluation; formal per-hook budgets target v0.2 (`Df9cf-062`).

### Platform compatibility, concurrency and migration

Verified on macOS (Apple silicon), Windows 11, and Ubuntu 24.04/26.04 LTS
(`P4`, `D7141-058`), converting Windows separators before `markdownlint-cli2`
`:<rel-posix>` invocation and exclusion matching. Because `lint-on-edit` is
strictly read-only, concurrent dispatch with `format-on-edit` (`RFC-0030`)
succeeds in either order without file corruption or shared locks (`D2432-006`).
Migration under `REQ-HEN-021` verifies source-lint, Markdown-lint, and rollback
parity across all four harnesses before retiring legacy
`tools/agent-hooks/src/format-on-edit.ts`.

## Alternatives

- Run `biome check --write` inside `lint-on-edit`: rejected (`D2432-006`,
  `P23`); mutating files inside the lint hook duplicates `format-on-edit` and
  risks concurrent write races.
- Block edits (exit non-zero or deny) when lint findings exist: rejected
  (`REQ-HRN-012`); post-edit hooks inform the agent so it can fix findings in
  its next edit rather than aborting partial changes.
- Emit raw linter stdout without sanitization or line caps: rejected
  (`REQ-HRN-044`, `REQ-HEN-018`); unsanitized paths leak user home directories
  and unbounded output risks context truncation.

## Security and privacy

`lint-on-edit` runs strictly offline using pinned local binaries (`D7141-024`)
and never executes shell strings from hook payloads. Path resolution enforces
repository bounds before invoking any linter. Every diagnostic line, stderr
message, and compliance log strips home-directory paths, email addresses
(including Cursor `user_email`), and raw stdin payloads (`REQ-HRN-044`, `P11`).

## Test plan

Tests live in `tools/agent-hooks/test/lint-on-edit.test.ts` plus integration
and conformance suites under `tools/agent-hooks/test/` using isolated temporary
git repositories (`REQ-BLD-211`–`213`, `D7141-058`).

| Requirement | Layer and cases |
| ----------- | --------------- |
| REQ-HOK-350 | Deterministic: source file with Biome lint violation returns finding without changing file bytes; `.md` file with `MD001`/`MD013`/`MD041` returns finding; agent-facing `.md` checks instruction prose; neighboring files stay unchanged |
| REQ-HOK-351 | Negative control: failed tool execution (`isError: true`), nonexistent path, out-of-repo file, ignored `.md` under `fixtures/synthetic/*`, and `.txt` file exit 0 with empty stdout |
| REQ-HOK-352 | Conformance: native payloads across Claude Code, Cursor (`postToolUse`, `afterFileEdit`), Antigravity, and Codex exercising every `#355` path and workspace alias |
| REQ-HOK-353 | Property: fuzz invalid JSON, non-object roots, non-string path fields, and conflicting alias pairs; assert exit 0, empty stdout, zero writes, and sanitized stderr naming the defect |
| REQ-HOK-354 | Deterministic: `lint-on-edit-cc` with `cursor_version` exits 0 with empty stdout/stderr and invokes zero linters |
| REQ-HOK-355 | Property/env: findings capped at 20 sanitized lines; pre-emission validator catches partial JSON and split Unicode; Antigravity `overwriteResult` preserves original `result`; Claude Code, Cursor, and Codex emit exact native keys; live binary trial verifies receipt |
| REQ-HOK-356 | Integration/env: missing Biome or `markdownlint-cli2`, crashed subprocess, timeout, and error carrying planted home path and email exit 0 with sanitized stderr and compliance log |
| REQ-HOK-357 | Integration/env: `lint-on-edit-{cc,ag,cu,cd}.ts` shims match goldens, `art:hooks:lint-on-edit` validates in `agents/harness-artifacts.json`, and lint suites pass on macOS, Windows 11, and Ubuntu LTS |
| REQ-HOK-358 | Integration/env: concurrent execution of `format-on-edit` (`0030`) and `lint-on-edit` (`0031`) in both orders and overlapping runs produces valid diagnostics and zero write conflicts |
| REQ-HOK-359 | Regression/env: parity suite verifies legacy `format-on-edit.ts` lint diagnostics match `lint-on-edit` and confirms rollback restoration across all four harnesses |

## Unresolved questions

- **Antigravity `overwriteResult` strict protojson behavior:** Local built-in
  docs document `overwriteResult` on `PostToolUse` while web docs document `{}`
  only (S1, `tool-ops-antigravity.md`). Suggest: qualify `overwriteResult` in
  Phase 9 native Antigravity trials and retain a declared fallback if rejected.
- **Compliance log sink path:** Shared with `RFC-0017` `REQ-HEN-019` and
  `RFC-0030`. Suggest: converge on `tools/agent-hooks/src/shared/logging.ts`
  before v0.1 implementation.

## Sources

- S1. `rfcs/0017-harness-engineering.md` (v1.6) and
  `docs/engineering/rfcs/0017-harness-engineering-diagrams.md` (`FIG-0017-04`,
  `FIG-0017-10`, `FIG-0017-11`), read-only lint-hook lifecycle, shims and
  pre-emission validation.
- S2. `tools/agent-hooks/src/format-on-edit.ts` and
  `tools/agent-hooks/test/format-on-edit.test.ts` at `0e75f277`, prior combined
  Biome and Markdown lint behavior.
- S3. `docs/engineering/357-baseline.md` at `0e75f277`, hook allocation
  `0031` (`REQ-HOK-350` to `399`, `#355`) and `REQ-HRN-026`/`287` transition.
