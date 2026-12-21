# RFC-0030: Hook — format-on-edit

- Status: Proposed
- Created: 2026-12-21
- Authors: mission Mb34e-004-format-lint-hooks for
  M8326-005-hook-specifications (Antigravity), for the maintainer
- Supersedes:
- Superseded by:

Versions:

- v1.0 (2026-12-21, mission Mb34e-004-format-lint-hooks for
  M8326-005-hook-specifications): defines the single-purpose `format-on-edit`
  hook contract (`REQ-HOK-300` to `309`), `#355` native input alias parity,
  failure recovery, migration from legacy `format-on-edit.ts`, and `D8326-004`
  diagrams (`FIG-0030-01`, `FIG-0030-02`).

## Summary

This RFC specifies `format-on-edit`, a single-purpose post-edit hook that
formats eligible repository source and configuration files with Biome across
Claude Code, Cursor agent CLI 2.x, Antigravity and Codex. It splits formatting
out of the legacy monolithic edit hook while preserving neighboring files and
native tool results.

## Motivation

### Intent

Give every supported coding harness a single-purpose post-edit formatter that
keeps edited source and configuration files aligned with `biome.jsonc` right
after a successful write, without mixing linting or governance reminders into
the formatting step (`P23`, `D2432-006`).

### Problem and evidence

The existing `tools/agent-hooks/src/format-on-edit.ts` combines three distinct
responsibilities: Biome formatting, Biome and Markdown linting, and
`docs/decisions.md` / `docs/design-principles.md` consistency reminders (S2).
It also relies on a universal input heuristic (`REQ-HRN-026`, `287`) that lacks
explicit handling for failed tool executions, conflicting path aliases (`#355`),
and Codex `PostToolUse` payloads.

### Use case

When an agent edits a TypeScript, JavaScript, JSON, JSONC, or CSS file inside
the repository, `format-on-edit` runs `biome format --write` on that single
file immediately, preventing style drift before `npm run check` or commit.

### Scope and exclusions

This RFC owns Biome formatting on post-edit events (`REQ-HOK-300` to `349`).
Source and Markdown linting belong to `lint-on-edit`
([RFC-0031](0031-hook-lint-on-edit.md)), decisions-and-principles reminders
belong to `decision-consistency`
([RFC-0032](0032-hook-decision-consistency.md)), and shared hook engineering
rules live in [RFC-0017](0017-harness-engineering.md).

## Requirements

This RFC defines `REQ-HOK-300` to `309` within the reserved `REQ-HOK-300` to
`349` range ([RFC index](README.md#requirement-id-ranges), `Df9cf-040`). Target
version is `v0.1` (`D2432-008`).

| ID | Requirement (EARS) |
| ---- | -------------------- |
| REQ-HOK-300 | When a supported harness emits a successful post-edit event for an existing file inside repository bounds matching Biome-eligible extensions (`.ts`, `.tsx`, `.mts`, `.cts`, `.js`, `.jsx`, `.mjs`, `.cjs`, `.json`, `.jsonc`, `.css`) outside `biome.jsonc` exclusions and formatter-disabled overrides, `format-on-edit` shall run the repository-pinned Biome binary (`format --write`) with `biome.jsonc` on that single file alone and leave every neighboring file byte-for-byte unchanged (`REQ-HRN-008`, `#355`). [example] |
| REQ-HOK-301 | If a post-edit event reports a failed or aborted tool execution, names a missing or deleted file, resolves outside repository bounds, or targets a Markdown or Biome-excluded path, then `format-on-edit` shall exit 0 without modifying any file and without emitting lint findings or decision reminders (`D2432-006`, `#355`). [example] |
| REQ-HOK-302 | `format-on-edit` shall accept native post-edit stdin JSON via `--harness <id>` (`claude`, `agy`, `cursor`, `codex`) and resolve target file paths across `filePath`, `file_path`, `path`, `toolCall.args.Path`, `toolCall.args.path`, `toolCall.args.file_path`, `tool_input.file_path`, `tool_input.path`, `toolInput.file_path`, and `toolInput.path`, resolving the repository root from native workspace fields and environment fallbacks (`REQ-HEN-017`, `#355`). [example] |
| REQ-HOK-303 | If stdin JSON for `format-on-edit` is unparsable or non-object, supplies a non-string path field, or provides two or more path aliases resolving to distinct canonical paths, then `format-on-edit` shall leave every file untouched, exit 0, and write a sanitized stderr diagnostic naming the malformed or conflicting field and the required repair (`REQ-HEN-017`, `REQ-HRN-012`, `D40ff-008`, `#355`). [property] |
| REQ-HOK-304 | If `format-on-edit` invoked through `format-on-edit-cc` (`--harness claude`) receives a payload carrying `cursor_version`, then it shall exit 0 with empty stdout and empty stderr without formatting any file (`REQ-HRN-025`, `REQ-HEN-017`). [example] |
| REQ-HOK-305 | When `format-on-edit` completes a formatting pass, it shall run the five-step pre-emission validation pipeline (`REQ-HEN-018`) before writing stdout, emit empty stdout (or valid `{}` where a harness requires JSON) without truncating JSON or splitting Unicode sequences, and preserve any original Antigravity `result` verbatim if an advisory warning is attached via `overwriteResult` (`REQ-HEN-017`, `REQ-HEN-018`). [property] [environment] |
| REQ-HOK-306 | If the pinned Biome binary is absent, exits non-zero, or exceeds its child-process timeout, or if an internal exception occurs during formatting, then `format-on-edit` shall exit 0 (fail open), write a sanitized stderr diagnostic stripping home paths and email addresses (`REQ-HRN-044`), and record a structured compliance entry (`REQ-HEN-019`) without raw payloads (`REQ-HRN-012`, `D40ff-008`). [example] [environment] |
| REQ-HOK-307 | `format-on-edit` shall execute from `tools/agent-hooks/src/format-on-edit/index.ts` via four generated shims (`format-on-edit-cc.ts`, `format-on-edit-ag.ts`, `format-on-edit-cu.ts`, `format-on-edit-cd.ts`), register in `agents/harness-artifacts.json` (`art:hooks:format-on-edit`), and produce equivalent formatting and exit outcomes on macOS, Windows 11, and Ubuntu LTS (`D7141-058`, `REQ-HEN-015`, `REQ-HEN-016`). [example] [environment] |
| REQ-HOK-308 | When `format-on-edit` runs concurrently with `lint-on-edit` (`RFC-0031`) or `decision-consistency` (`RFC-0032`) on the same edit event in either relative order, `format-on-edit` shall format the target cleanly without corrupting file bytes or relying on hook execution order (`D2432-006`, `REQ-HEN-016`). [example] [environment] |
| REQ-HOK-309 | Before retiring legacy `tools/agent-hooks/src/format-on-edit.ts`, `format-on-edit` shall pass formatting parity, neighbor-isolation, and rollback verification on all four harnesses alongside `lint-on-edit` (`RFC-0031`) and `decision-consistency` (`RFC-0032`) with zero remaining legacy hook registrations (`REQ-HEN-021`). [example] [environment] |

## Design

### Hook identity, ownership and target version

- **Hook ID and artifact ID:** `format-on-edit`, `art:hooks:format-on-edit`
  (owner inherited from `docs/engineering/repo-inventory.json`, `REQ-HEN-015`).
- **Canonical command:** `tools/agent-hooks/src/format-on-edit/index.ts` with
  metadata in `tools/agent-hooks/src/format-on-edit/hook.json`.
- **Generated shims:** `tools/agent-hooks/src/shims/format-on-edit-{cc,ag,cu,cd}.ts`
  passing `--harness <id>` and raw stdin JSON (`RFC-0017 REQ-HEN-016`).
- **Target version:** `v0.1` (`D2432-008`).

### Architecture and diagrams

`format-on-edit` isolates Biome byte formatting from linting and governance
reminders. See
[FIG-0030-01](../docs/engineering/rfcs/0030-hook-format-on-edit-diagrams.md#fig-0030-01)
for the target-resolution and formatting decision flow and
[FIG-0030-02](../docs/engineering/rfcs/0030-hook-format-on-edit-diagrams.md#fig-0030-02)
for the decomposition from legacy `format-on-edit.ts`.

### Events and matching conditions

The hook binds only to post-edit file-mutation events:

- **Claude Code:** `PostToolUse` matching `Write`, `Edit`, `MultiEdit`,
  `NotebookEdit`.
- **Cursor agent CLI 2.x:** `postToolUse` (file-edit tools) and `afterFileEdit`.
- **Antigravity:** `PostToolUse` matching `write_file`, `edit_file`,
  `replace_file_content`, `multi_replace_file_content`.
- **Codex (CLI and Desktop):** `PostToolUse` matching file-editing tools where
  supported by `.codex/hooks.json` (`RFC-0023`).

Eligibility requires an existing regular file inside the git repository root
whose extension matches `.ts`, `.tsx`, `.mts`, `.cts`, `.js`, `.jsx`, `.mjs`,
`.cjs`, `.json`, `.jsonc`, or `.css`, excluding paths ignored by `biome.jsonc`
(`package-lock.json`, non-generator `fixtures/synthetic/*`, `.claude/workflows`,
`.scratch/`, `.aitools/`, `harvesting/`, `corpus/`, `.corpus-out/`,
`.viewsesh*`, `.tools/`, `.vite/`, `apps/desktop/out/`, `._*`, `.DS_Store`) and
overrides with `formatter.enabled: false` (`docs/research/**/*.json`).

### Native input and output contract

Following `RFC-0017` `FIG-0017-10`, `format-on-edit` owns its native I/O
contract without a universal adapter schema (`D2432-006`, `REQ-HEN-017`):

- **Required and optional input fields:** A JSON object on stdin carrying the
  native event name (`hook_event_name` or `hookEventName`), optional execution
  status (`isError`, `error`, `status`, `tool_response.isError`), optional
  workspace root (`cwd`, `workspace_roots[0]`, `workspaceRoot`), optional
  Antigravity `result`, optional Cursor `cursor_version`, and a target path in
  one of the `#355` aliases (`filePath`, `file_path`, `path`,
  `toolCall.args.Path`, `toolCall.args.path`, `toolCall.args.file_path`,
  `tool_input.file_path`, `tool_input.path`, `toolInput.file_path`,
  `toolInput.path`).
- **Missing, malformed and conflicting fields:** Missing path fields exit 0
  silently as a no-op. Malformed JSON, non-object payloads, non-string path
  values, or multiple aliases resolving to different canonical paths leave all
  files unchanged, exit 0, and write a sanitized stderr diagnostic naming the
  field defect and repair action (`REQ-HOK-303`).
- **Failed tool executions:** When the payload marks a failed or aborted write
  (`isError: true`, non-empty `error`, or `status: "error"`), the hook skips
  formatting and exits 0 (`REQ-HOK-301`).
- **Output and exit status:** Always exits 0 (fail open, `REQ-HRN-012`). Clean
  formatting writes empty stdout (or `{}` where required by native schema) after
  passing the five-step pre-emission validator (`REQ-HEN-018`).
- **Harness-specific exceptions:**
  - *Claude Code:* `--harness claude` steps aside silently when
    `cursor_version` is present (`REQ-HRN-025`).
  - *Cursor:* Handles both `postToolUse` and `afterFileEdit`; strips
    `user_email` from every diagnostic and log (`REQ-HRN-044`).
  - *Antigravity:* Emits `{}` or empty stdout on clean runs; if an advisory
    warning is emitted, wraps the verbatim original `result` inside
    `overwriteResult` (`REQ-HOK-305`).
  - *Codex CLI and Desktop:* Uses `.codex/hooks.json` with separate CLI and
    Desktop qualification (`RFC-0023`, `REQ-HEN-020`); unapproved or unsupported
    edit events record a declared surface gap rather than silent success.

### Command language, runtime and state

Written in TypeScript executed by the pinned Node runtime (`.node-version`,
`D7141-058`). Invokes `node_modules/@biomejs/biome/bin/biome` with
`--colors=off --no-errors-on-unmatched --config-path=<repo>/biome.jsonc` and a
15-second child timeout. Stateless per invocation: creates zero persistent
state files, lockfiles, or caches.

### Failure behaviour, logging and budgets

Missing Biome binaries, syntax errors preventing formatting, child timeouts, or
internal exceptions fail open (exit 0), write a sanitized single-line error to
stderr (`format-on-edit: <sanitized detail>; run npm ci or inspect biome.jsonc`),
and emit a structured compliance log entry (`REQ-HEN-019`) omitting raw
payloads, home paths, and email addresses (`REQ-HRN-044`). Evaluation runs
measure execution time against each harness's native timeout; formal latency
budgets are set in v0.2 (`Df9cf-062`).

### Platform compatibility, concurrency and migration

Tested on macOS (Apple silicon), Windows 11, and Ubuntu 24.04/26.04 LTS (`P4`,
`D7141-058`), normalizing POSIX and Windows path separators before exclusion
checks. Runs concurrently with `lint-on-edit` (`RFC-0031`) and
`decision-consistency` (`RFC-0032`) without assuming relative order
(`D2432-006`). Migration under `REQ-HEN-021` deploys `format-on-edit` alongside
`0031` and `0032`, verifies formatting parity and rollback to legacy
`tools/agent-hooks/src/format-on-edit.ts` on all four harnesses, and retires
the legacy file only when zero registrations remain.

## Alternatives

- Keep formatting, linting and decision reminders inside one hook: rejected
  (`D2432-006`, `P23`); monolithic hooks couple mutation with read-only
  diagnostics and obscure failure ownership.
- Fail closed (exit non-zero) on Biome formatting failure: rejected
  (`REQ-HRN-012`); syntax-in-progress edits are normal during multi-step work
  and blocking them stalls editing.
- Format the entire repository or directory on edit: rejected (`#355`); only
  the single edited file may change so unrelated diffs stay untouched.

## Security and privacy

`format-on-edit` runs offline using only the repository-pinned Biome binary and
`biome.jsonc` (`D7141-024`). Path canonicalization rejects directory traversal
outside the repository root before spawning Biome. All stderr diagnostics and
compliance logs strip home-directory paths, email addresses (including Cursor
`user_email`), and raw stdin payloads (`REQ-HRN-044`, `P11`).

## Test plan

Tests live in `tools/agent-hooks/test/format-on-edit.test.ts` plus integration
and conformance suites under `tools/agent-hooks/test/` using isolated temporary
git repositories (`REQ-BLD-211`–`213`, `D7141-058`).

| Requirement | Layer and cases |
| ----------- | --------------- |
| REQ-HOK-300 | Deterministic: ugly `.ts`/`.json`/`.css` formatted to exact `biome.jsonc` bytes; sibling unformatted file in same directory stays byte-identical; `docs/research/*.json` and `fixtures/synthetic/*` stay untouched |
| REQ-HOK-301 | Negative control: failed tool execution (`isError: true`), deleted path, out-of-repo path, `.md` file, and `package-lock.json` exit 0 with zero disk writes and empty stdout |
| REQ-HOK-302 | Conformance: fixture payloads across Claude Code, Cursor (`postToolUse`, `afterFileEdit`), Antigravity, and Codex exercising every `#355` top-level and nested path alias |
| REQ-HOK-303 | Property: fuzz malformed JSON, non-object roots, non-string paths, and conflicting alias pairs; assert exit 0, zero file mutations, and sanitized diagnostic naming the defect |
| REQ-HOK-304 | Deterministic: `format-on-edit-cc` with `cursor_version` exits 0 with empty stdout/stderr and leaves ugly file unformatted |
| REQ-HOK-305 | Property/env: pre-emission validator catches truncated JSON and split Unicode; Antigravity `overwriteResult` preserves original `result`; live binary trial confirms receipt |
| REQ-HOK-306 | Integration/env: missing Biome binary, syntax-error file, simulated timeout, and thrown error with planted email/home path exit 0, emit sanitized stderr and valid compliance log |
| REQ-HOK-307 | Integration/env: generated shims (`-cc`/`-ag`/`-cu`/`-cd`) match goldens; `agents/harness-artifacts.json` resolves cleanly; suite passes on macOS, Windows 11, and Ubuntu LTS |
| REQ-HOK-308 | Integration/env: concurrent execution of `format-on-edit` and `lint-on-edit` (and `decision-consistency`) in both orders and overlapping spawns leaves valid formatted bytes |
| REQ-HOK-309 | Regression/env: parity suite compares legacy `format-on-edit.ts` formatting against split `0030`+`0031`+`0032` and verifies rollback restoration on each harness |

## Unresolved questions

- **Multi-file edit payloads (`MultiEdit` / `apply_patch`):** Some harnesses
  expose an array of edited paths in one post-edit event. Suggest: normalize
  single-path events in v0.1 and specify bounded multi-path arrays as a
  follow-up row if Phase 9 harness RFCs expose array payloads.
- **Compliance log sink path:** Aligns with `RFC-0017` `REQ-HEN-019`
  unresolved question before implementation. Suggest: share the common hook
  compliance logger in `tools/agent-hooks/src/shared/logging.ts`.

## Sources

- S1. `rfcs/0017-harness-engineering.md` (v1.6) and
  `docs/engineering/rfcs/0017-harness-engineering-diagrams.md` (`FIG-0017-04`,
  `FIG-0017-10`, `FIG-0017-11`), hook lifecycle, template, shims and I/O rules.
- S2. `tools/agent-hooks/src/format-on-edit.ts` and
  `tools/agent-hooks/test/format-on-edit.test.ts` at `0e75f277`, legacy
  monolithic hook implementation and tests.
- S3. `docs/engineering/357-baseline.md` at `0e75f277`, hook allocation
  `0030` (`REQ-HOK-300` to `349`, `#355`) and `REQ-HRN-026`/`287` transition.
