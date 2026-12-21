# RFC-0032: Hook — decision-consistency

- Status: Proposed
- Created: 2026-12-21
- Authors: mission Mb34e-005-decision-attest-hooks for
  M8326-005-hook-specifications (Antigravity), for the maintainer
- Supersedes:
- Superseded by:

Versions:

- v1.0 (2026-12-21, mission Mb34e-005-decision-attest-hooks for
  M8326-005-hook-specifications) specifies the single-purpose
  `decision-consistency` hook (`REQ-HOK-400`–`406`, target `v0.1`), separating
  the reciprocal `docs/decisions.md` and `docs/design-principles.md` reminder
  out of `format-on-edit.ts` under `D2432-006`, `P20`, `P23`, `D8326-003` and
  `D8326-004`.

## Summary

Specify the single-purpose `decision-consistency` hook that emits a plain,
positive reciprocal reminder whenever an agent writes `docs/decisions.md` or
`docs/design-principles.md`, separated from formatting and linting under P20
and P23.

## Motivation

### Intent

Keep `docs/decisions.md` and `docs/design-principles.md` synchronized in every
change that edits either file (`D7141-050`, `P20`, `RFC-0005 REQ-HRN-028`)
through an isolated post-edit advisory hook (`D2432-006`, `P23`).

### Problem and evidence

Today `tools/agent-hooks/src/format-on-edit.ts` bundles three unrelated duties:
Biome formatting, Markdown linting and the reciprocal decisions/principles
reminder (S1). Bundling couples advisory governance reminders to external
linter binaries and complicates per-hook qualification (`RFC-0017 REQ-HEN-014`,
`REQ-HEN-020`). Path alias drift (`filePath`, `file_path`, `path`, `Path`),
Windows separators and linked worktree paths (`#355`) also need consistent
normalization across all four supported harnesses.

### Use case

When an agent edits `docs/decisions.md`, the hook reminds the agent to verify
`docs/design-principles.md` in the same change so every settled decision has a
citing principle. When an agent edits `docs/design-principles.md`, the hook
reminds the agent to verify `docs/decisions.md` so every principle cites its
settled decisions.

### Scope and exclusions

This RFC governs `decision-consistency` only (`RFC-0017 REQ-HEN-002`). Code
formatting belongs to `format-on-edit`
([RFC-0030](0030-hook-format-on-edit.md)), Markdown linting belongs to
`lint-on-edit` ([RFC-0031](0031-hook-lint-on-edit.md)), shared hook lifecycle
and shims belong to [RFC-0017](0017-harness-engineering.md), and native
harness registration mechanisms belong to `RFC-0018`–`0020` and
[RFC-0023](0023-harness-codex.md).

## Requirements

This RFC defines `REQ-HOK-400`–`406` within its reserved range
`REQ-HOK-400`–`449` ([index](README.md#requirement-id-ranges), `Df9cf-040`).
Every requirement uses [RFC-0000](0000-rfc-process.md#requirements) EARS
syntax and proof tags.

| ID | Requirement (EARS) | Target |
| --- | --- | --- |
| REQ-HOK-400 | When an agent write or edit tool succeeds on `docs/decisions.md`, `decision-consistency` shall emit one plain, positive advisory reminder naming `docs/design-principles.md` to check in the same change; when a write or edit succeeds on `docs/design-principles.md`, it shall emit one plain, positive advisory reminder naming `docs/decisions.md` to check in the same change, keeping reminder prose free of uppercase booster words and negated openings (D7141-050, D7141-125, RFC-0005 REQ-HRN-028, P20). [example] | v0.1 |
| REQ-HOK-401 | When extracting the edited path from native post-edit hook input, `decision-consistency` shall accept native path aliases (`filePath`, `file_path`, `path`, `Path`) across nested tool argument objects and top-level fields, normalize Windows backslashes and linked worktree paths against the active repository root into a repository-relative POSIX path, and on malformed JSON or non-object stdin exit 0 with empty stdout and one sanitized diagnostic on stderr directing the operator to inspect the harness hook payload (D40ff-008, RFC-0005 REQ-HRN-044, #355). [property] | v0.1 |
| REQ-HOK-402 | When the normalized target path is neither `docs/decisions.md` nor `docs/design-principles.md`, lies outside the repository root, or corresponds to a failed or unapplied write tool call, `decision-consistency` shall emit empty stdout, exit 0 and leave the native tool result unchanged (D2432-006, P23). [example] | v0.1 |
| REQ-HOK-403 | `decision-consistency` shall implement its per-hook native input and output contract across Claude Code, Cursor, Antigravity, Codex CLI and Codex Desktop (preserving original Antigravity tool output inside `overwriteResult`, suppressing duplicate Claude/Cursor firing per RFC-0005 REQ-HRN-025, and running RFC-0017 REQ-HEN-018 pre-emission validation before stdout); if pre-emission validation detects malformed JSON or truncation, then the hook shall withhold invalid stdout, log a sanitized failure and fail qualification for owner repair and retest (D2432-006, D2432-007, Df9cf-056, Df9cf-057, D40ff-008). [example] [environment] | v0.1 |
| REQ-HOK-404 | `decision-consistency` shall execute no formatter or linter, perform zero filesystem writes and produce identical advisory output regardless of relative execution order when invoked concurrently alongside `format-on-edit` (RFC-0030) and `lint-on-edit` (RFC-0031) (D2432-006, RFC-0017 REQ-HEN-016). [example] | v0.1 |
| REQ-HOK-405 | On any unexpected runtime error during `decision-consistency` execution, the hook shall fail open with exit 0, empty stdout, one sanitized stderr diagnostic and a structured compliance log record that omits raw hook payloads, email addresses and home directory paths (RFC-0005 REQ-HRN-012, REQ-HRN-044, RFC-0017 REQ-HEN-019, D40ff-008). [example] | v0.1 |
| REQ-HOK-406 | `decision-consistency` shall live in `tools/agent-hooks/src/decision-consistency/`, expose four thin generated per-harness shims (`decision-consistency-{cc,ag,cu,cd}.ts` passing `--harness <id>`), register as `art:hooks:decision-consistency` in `agents/harness-artifacts.json`, and complete verified migration and rollback checks on every supported surface before the legacy reminder branch is removed from `format-on-edit.ts` (RFC-0017 REQ-HEN-015, REQ-HEN-016, REQ-HEN-021, D40ff-008). [example] [environment] | v0.1 |

## Design

### Hook identity and ownership

- Hook ID and artifact ID: `decision-consistency`,
  `art:hooks:decision-consistency` (`RFC-0017 REQ-HEN-015`).
- Owner: repository harness engineering maintainers (`tools/agent-hooks/`).
- Target version: `v0.1` (`D2432-008`, `Df9cf-040`).

### Architecture and ASCII execution flow

`decision-consistency` lives in `tools/agent-hooks/src/decision-consistency/`
(`index.ts`, `hook.json`, `instructions.md`) and delegates from four generated
shims (`decision-consistency-cc.ts`, `decision-consistency-ag.ts`,
`decision-consistency-cu.ts`, `decision-consistency-cd.ts`) using shared
helpers in `tools/agent-hooks/src/shared/` (`RFC-0017 REQ-HEN-016`).

See
[FIG-0032-01](../docs/engineering/rfcs/0032-hook-decision-consistency-diagrams.md#fig-0032-01)
for the bidirectional reminder decision flow, path normalization gate and
concurrent independence from `RFC-0030` and `RFC-0031`.

### Events and matching conditions

The hook binds post-edit tool events for file-mutating tools (`Write`, `Edit`,
`MultiEdit` on Claude Code; `write_file`, `edit_file` on Antigravity;
`postToolUse` / `afterFileEdit` on Cursor; equivalent post-write event on
Codex where supported). It matches only when:

1. The tool call succeeded (absent error/failure marker in native input).
2. The resolved path normalizes to exact repository-relative POSIX
   `docs/decisions.md` or `docs/design-principles.md`.

### Input and output contract

Following `RFC-0017` `FIG-0017-10` and `REQ-HEN-017`:

- **Input fields and aliases:** Accepts native post-edit JSON on stdin. Target
  path extracts in priority order from `toolCall.args.{Path,path,file_path,
  filePath}`, `tool_input.{file_path,filePath,path}`, `toolInput.{file_path,
  filePath,path}` and top-level `{file_path,filePath,path}` (`#355`). Working
  directory resolves from `cwd`, `workspace_roots[0]`, `workspaceRoot`,
  `CLAUDE_PROJECT_DIR`, `CURSOR_PROJECT_DIR` or `process.cwd()`. Optional
  native fields include `result` (Antigravity original tool output),
  `cursor_version` (duplicate suppression) and tool error flags.
- **Normalization and malformed input:** Paths resolve against the active
  working directory, convert `\` to `/`, and compute the relative path from
  the worktree or checkout root (`findRepoRoot`). Missing or empty paths exit 0
  silently. Malformed JSON or non-object stdin exits 0 with empty stdout and
  one sanitized stderr diagnostic (`REQ-HOK-401`).
- **Native output and exit status:** Always exits `0` (advisory hook). On
  non-match or failed write, emits empty stdout. On match, validates reminder
  text and serialized JSON via `RFC-0017 REQ-HEN-018` before writing complete
  UTF-8 stdout:
  - Claude Code: `{"hookSpecificOutput":{"hookEventName":"PostToolUse",
    "additionalContext":"<reminder>"}}`
  - Cursor: `{"additional_context":"<reminder>"}`
  - Antigravity: `{"overwriteResult":"<original-result>\n\n<reminder>"}` (or
    `<reminder>` alone when `result` is empty)
  - Codex CLI and Desktop: native advisory payload once supported, or declared
    gap with compensating control in `agents/harnesses/codex.json` (`RFC-0023`).
- **Harness-specific exceptions:** Claude shim suppresses Cursor cross-firing
  when `cursor_version` appears (`RFC-0005 REQ-HRN-025`). Cursor agent CLI 2.x
  skips project hooks in SHA-256 repositories (`D65ce-053`); `docs/decisions.md`
  and `docs/design-principles.md` cross-checks retain PR review and
  `compliance-verifier` as compensating controls.

### Runtime, state, behaviour and logging

- **Language and runtime:** TypeScript executed directly by Node per
  `.node-version` (`D7141-058`).
- **State and persistence:** Strictly stateless; writes zero files.
- **Acceptable behaviour:** Emits exact plain, positive reminder text from
  `instructions.md` naming the companion file and citing `P20` and `D7141-050`.
- **Failure behaviour and recovery:** Fails open on runtime error (`exit 0`,
  empty stdout, sanitized stderr diagnostic naming failure class and repair
  action per `D40ff-008`). Pre-emission validation failure withholds stdout and
  fails qualification (`REQ-HOK-403`).
- **Performance and context budgets:** Reminder text stays under 200 characters
  with zero subprocess spawns; formal latency and context budgets are set from
  measured evaluation data in `v0.2` (`Df9cf-062`).
- **Logging and compliance:** Emits structured compliance records (`hookId`,
  `harness`, `surface`, `event`, `status`, `validationOutcome`, `durationMs`)
  stripping raw payloads, emails and home paths (`REQ-HOK-405`).

### Platform compatibility, dependencies and migration

Runs identically on macOS (Apple silicon), Windows 11 and Ubuntu 24.04/26.04
LTS (`P4`, `D7141-058`). Independent of `format-on-edit` (`RFC-0030`) and
`lint-on-edit` (`RFC-0031`), sharing only `tools/agent-hooks/src/shared/`.
Deployed via `npm run agents:sync` and active as an advisory hook. During
`v0.1` migration (`RFC-0017 REQ-HEN-021`), verify `decision-consistency` on all
supported surfaces and confirm rollback before deleting lines 163–171 of
`format-on-edit.ts`.

## Alternatives

- Keep the reminder inside `format-on-edit.ts`: rejected (`D2432-006`, `P23`);
  couples advisory governance checks to formatter/linter binaries.
- Block edits to either file until both change in one write: rejected
  (`D7141-050`); agents edit files sequentially before committing, so an
  advisory post-edit reminder fits the workflow.

## Security and privacy

Hook stdin is treated as untrusted input (`P10`). The hook performs zero shell
execution, zero network access and zero filesystem writes. Error messages and
compliance logs strip raw payloads, email addresses and home paths
(`REQ-HRN-044`). Residual risk: surfaces that skip project hooks (`D65ce-053`)
rely on `doc-reviewer` and `compliance-verifier` at PR review.

## Test plan

Tests live in `tools/agent-hooks/test/decision-consistency.test.ts` and
conformance suites under `tools/agent-hooks/test/conformance/`, tracking
feature `F-HOK-009` (planned on acceptance).

| Requirement | Tier, proof and distinguishing cases |
| --- | --- |
| REQ-HOK-400 | Deterministic unit: write to `docs/decisions.md` emits principles reminder; write to `docs/design-principles.md` emits decisions reminder; `lint:instructions` passes on `instructions.md` |
| REQ-HOK-401 | Property + unit: fuzzes `#355` aliases (`filePath`, `file_path`, `path`, `Path`), Windows `\` paths, linked worktrees and malformed JSON; asserts exact match or sanitized stderr |
| REQ-HOK-402 | Negative control: write to unrelated `.md` (e.g., `docs/progress.md`), out-of-repo path or failed write emits empty stdout and exit 0 |
| REQ-HOK-403 | Conformance + native env: verifies Claude Code, Cursor, Antigravity (`overwriteResult` preserving original output) and Codex contracts, duplicate suppression and pre-emission truncation rejection |
| REQ-HOK-404 | Integration: runs `decision-consistency`, `format-on-edit` and `lint-on-edit` concurrently in both orders; asserts zero file writes and identical reminder output |
| REQ-HOK-405 | Unit + compliance: forces internal error; asserts exit 0, empty stdout, sanitized stderr and compliance record omitting payloads, emails and home paths |
| REQ-HOK-406 | Integration + regression + native env: verifies generated shims (`-cc`/`-ag`/`-cu`/`-cd`), `agents/harness-artifacts.json` entry, behavioural reminder follow-through, migration parity and rollback |

## Unresolved questions

- **Codex post-write advisory channel:** Owner: Phase 9 Codex author
  (`RFC-0023`). Suggest: bind native post-edit hook if Codex CLI/Desktop adds
  it, otherwise keep `compliance-verifier` and `doc-reviewer` as declared
  compensating controls in `agents/harnesses/codex.json`.

## Sources

- S1. `tools/agent-hooks/src/format-on-edit.ts` at `0e75f277`, lines 163–171,
  legacy bundled decisions/principles reminder.
- S2. `rfcs/0017-harness-engineering.md` at `0e75f277`, hook template
  (`FIG-0017-04`), native contract (`FIG-0017-10`) and shims (`REQ-HEN-016`).
- S3. `docs/decisions.md` at `0e75f277`, `D7141-050`, `D2432-006`, `D65ce-053`,
  `D8326-003` and `D8326-004`.
