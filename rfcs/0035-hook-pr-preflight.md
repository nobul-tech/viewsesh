# RFC-0035: Hook — pr-preflight

- Status: Proposed
- Created: 2026-12-21
- Authors: mission Mb34e-006-status-pr-hooks for
  M8326-005-hook-specifications (Antigravity), for the maintainer
- Supersedes:
- Superseded by:

Versions:

- v1.0 (2026-12-21, mission Mb34e-006-status-pr-hooks for
  M8326-005-hook-specifications) defines the `pr-preflight` hook specification
  (`REQ-HOK-550` to `560`), `gh pr create` and `gh pr edit` title rules,
  single-path MCP denials, Antigravity reach gating, native contracts, and test
  plan, with ASCII diagrams in
  [0035-hook-pr-preflight-diagrams.md](../docs/engineering/rfcs/0035-hook-pr-preflight-diagrams.md)
  (`D65ce-021`, `D2882-041`, `D2882-044`, `D2432-006`, `D8326-003`,
  `D8326-004`).

## Summary

This RFC specifies the `pr-preflight` pre-tool hook, which gates `gh pr create`
and `gh pr edit` with offline `npm run pr:preflight` and title checks, pairs
with GitHub MCP PR-mutation denials for single-path enforcement, fails open
with a warning on internal errors, and keeps CI authoritative.

## Motivation

**Intent.** Catch invalid pull request titles, missing sections, and missing
verdicts locally before `gh pr create` or `gh pr edit` reaches GitHub, while
keeping `gh` as the sole PR mutation channel across all supported harnesses
(`D65ce-021`, `D2882-044`, `P18`).

**Problem and evidence.** Pull requests `#139`, `#140`, and `#141` failed
`pr.yml` on body and heading errors before local pre-flight existed
([RFC-0016](0016-change-delivery-lifecycle.md#motivation)). `D65ce-021`
mandated a pre-tool hook on `gh pr create` and `gh pr edit` paired with GitHub
MCP PR-mutation denials (`#309`). `D2882-044` refined title handling so
creation requires a nonblank title while body edits omitting `--title` proceed
with CI checking the unchanged title (`#314`, `#347`).

**Use case.** Before a shell tool executes `gh pr create` (or `gh pr new`) or
`gh pr edit`, `pr-preflight` inspects the command arguments, runs
`npm run pr:preflight` or `npm run ci:pr-title` offline, denies invalid
submissions with concrete repair instructions, and warns while allowing on
internal hook errors so `pr.yml` stays the authoritative gate.

**Scope and exclusions.** This RFC owns the `pr-preflight` hook command, shims,
native input/output contracts, and verification (`REQ-HOK-550` to `599`). The
shared PR-body parser, `npm run pr:preflight` CLI, title-check matrix, and
`pr.yml` parity checks stay in [RFC-0016](0016-change-delivery-lifecycle.md)
(`REQ-DLV-010` to `015`, `REQ-DLV-020` to `023`, `Accepted` via `D0ea4-001`).

## Requirements

This RFC defines requirements in reserved range `REQ-HOK-550` to `599`
([rfcs/README.md](README.md#requirement-id-ranges)) using
[RFC-0000](0000-rfc-process.md#requirements) EARS syntax and proof tags.

| ID | Requirement (EARS) | Target |
| --- | --- | --- |
| REQ-HOK-550 | When a shell tool invokes `gh pr create` (including `gh pr new`) or `gh pr edit` on a verified surface, `pr-preflight` shall parse the command line without shell interpolation, forward supplied `--base` (`-B`) and `--head` (`-H`) flags, and run the corresponding offline `npm run pr:preflight` or `npm run ci:pr-title` checks of RFC-0016 `REQ-DLV-013`, `015`, and `020` before allowing execution (D65ce-021, D2882-044). [example] [environment] | v0.0 |
| REQ-HOK-551 | When intercepting `gh pr create` (or `gh pr new`), `pr-preflight` shall deny the command if `--title` (`-t`) is absent, empty, whitespace-only, or repeated across spellings, or if the body uses inline `--body` (`-b`), stdin (`-F -`), `--fill` variants, or a missing file, naming each missing or invalid input and directing the author to supply one nonblank `--title` and `--body-file <file>` (D2882-044, RFC-0016 REQ-DLV-013, D40ff-008). [example] | v0.0 |
| REQ-HOK-552 | When intercepting `gh pr edit`, `pr-preflight` shall allow body-file edits that omit `--title` by running `npm run pr:preflight -- --edit` without `--title` and reporting `skipped: pr-title (unchanged, checked by CI)`, validate any supplied `--title` via `ci:pr-title` even if identical to the current title (denying missing-value, blank, or repeated title flags), and allow edits touching neither title nor body to pass through to CI (D2882-044, RFC-0016 REQ-DLV-015, D40ff-008). [example] | v0.0 |
| REQ-HOK-553 | If `pr-preflight` encounters an internal error (pre-flight exit 3, crash, timeout, or missing Node module), then the hook shall allow the `gh` command and emit one warning naming the error and stating that `pr.yml` still checks the body and title in CI, whereas validation failures (exit 1) and usage errors (exit 2) shall deny with failing check names and retry steps (RFC-0016 REQ-DLV-021, D65ce-021, D40ff-008). [example] [environment] | v0.0 |
| REQ-HOK-554 | Every supported harness shall pair `pr-preflight` with permission deny rules blocking GitHub MCP pull request creation and editing (`create_pull_request`, `update_pull_request` on server `github`) while preserving read and merge operations; if a deny rule is absent or ineffective on a surface, then qualification shall fail naming the operation and surface and directing the owner to restore the binding and retest (RFC-0016 REQ-DLV-022, D65ce-021, `#309`, D40ff-008). [example] [environment] | v0.0 |
| REQ-HOK-555 | On Antigravity App and CLI surfaces, `pr-preflight` enforcement shall activate only after an isolated native probe independently proves `PreToolUse` shell reach on `run_command` and each MCP PR tool (`#310`, RFC-0020 `REQ-HAG-010`), verifying exit-0 JSON denial (`{"decision":"deny","reason":"..."}`, `REQ-HRN-274`) blocks invalid input while preserving a benign control; a reach probe alone shall leave integrated enforcement unproved (RFC-0016 REQ-DLV-023, D40ff-008). [example] [environment] | v0.0 |
| REQ-HOK-556 | The `pr-preflight` hook shall live in `tools/agent-hooks/src/pr-preflight/` with four generated thin shims (`pr-preflight-cc`, `-ag`, `-cu`, `-cd`) registered in `agents/harness-artifacts.json` as `art:hooks:pr-preflight`, preserving `65ce-12-5`'s untracked `tools/agent-hooks/test/pr-preflight.test.ts` reference (`D2882-041`), and pass concurrent `PreToolUse` conflicting-decision tests across macOS, Windows, and Linux; if a shim drifts or fails concurrent tests, then the check shall fail naming the shim and platform and directing repair (RFC-0017 REQ-HEN-016, D2432-006, D40ff-008). [example] [environment] | v0.1 |
| REQ-HOK-557 | `pr-preflight` shall parse each supported harness's native shell-invocation payload (Claude Code `Bash`, Cursor shell tool, Antigravity `run_command`, Codex CLI and Desktop shell tools), fail open with a warning on missing or malformed payload fields, preserve duplicate suppression (`RFC-0005 REQ-HRN-025`), and emit that harness's native allow, warn-allow, or deny response (including exit-0 JSON deny on Antigravity); if a conformance fixture fails, then the test shall fail naming the harness and clause and directing handler repair (RFC-0017 REQ-HEN-017, Df9cf-056, D40ff-008). [example] | v0.1 |
| REQ-HOK-558 | Before writing stdout, `pr-preflight` shall run the five-step pre-emission validation pipeline of RFC-0017 `REQ-HEN-018` to reject malformed JSON, invalid references, split Unicode sequences, or truncated denial reasons; if validation detects corruption or a live trial truncates output on exit 0, then the hook shall withhold invalid emission, fail qualification, and require delivery repair and retest (D2432-007, Df9cf-057, D40ff-008). [property] [environment] | v0.1 |
| REQ-HOK-559 | Every `pr-preflight` invocation shall emit a structured compliance log record capturing hook ID, harness, surface, event, `gh` subcommand, decision (`allow`, `deny`, `warn-allow`), pre-flight exit code, and duration in milliseconds while stripping raw command strings, PR bodies, tokens, email addresses, and home paths; on native timeout expiry, the hook shall apply `REQ-HOK-553` warn-and-allow with CI fallback and report the surface (RFC-0017 REQ-HEN-019, RFC-0005 REQ-HRN-044, D40ff-008). [example] [environment] | v0.1 |
| REQ-HOK-560 | `pr-preflight` shall ship in `enforce` mode on verified surfaces in v0.0 once reach checks pass (`D65ce-021`; `Df9cf-029` observation scope applied only to `65ce-12-5`), migrate onto the four-shim architecture in v0.1, and support rollback to CI-only enforcement on any surface regression without weakening `pr.yml` (RFC-0017 REQ-HEN-021, D2432-008, D40ff-008). [example] [environment] | v0.1 |

## Design

### Identity, ownership and target version

- **Artifact ID:** `art:hooks:pr-preflight` (category `hooks`), linked to
  `docs/engineering/repo-inventory.json` via `inventoryRefs` (`REQ-HEN-015`).
- **Owner:** Repository harness maintainers (`tools/agent-hooks/`).
- **Source and shims:** Shared command at
  `tools/agent-hooks/src/pr-preflight/index.ts`, metadata at
  `tools/agent-hooks/src/pr-preflight/hook.json`, and generated shims
  `pr-preflight-{cc,ag,cu,cd}.ts` under `tools/agent-hooks/src/shims/`. Preserve
  `65ce-12-5`'s untracked `tools/agent-hooks/test/pr-preflight.test.ts`
  reference during v0.0 implementation (`D2882-041`).
- **Target version:** v0.0 delivers `#314` enforcement, `#309` MCP denials, and
  `#310` Antigravity reach probes (`RFC-0016 REQ-DLV-020` to `023`); v0.1
  completes four-shim consolidation and cross-surface qualification.

### Architecture and execution flow

When a harness invokes a shell tool, the generated shim passes `--harness <id>`
and raw stdin JSON to the shared `pr-preflight` command
([RFC-0017 FIG-0017-09](../docs/engineering/rfcs/0017-harness-engineering-diagrams.md#fig-0017-09)).
The command tokenizes the shell command line without shell expansion to detect
`gh pr create`, `gh pr new`, or `gh pr edit`. Non-matching commands exit `0`
immediately with a native allow response. Matching commands validate argument
presence and spelling (`--title`/`-t`, `--body-file`/`-F`, `--body`/`-b`,
`--fill*`, `--attach`, `--base`/`-B`, `--head`/`-H`), invoke `tools/ci`
offline checks (`npm run pr:preflight` or `npm run ci:pr-title`) with stripped
`GIT_*` variables and no network, route exit codes (`0` allow, `1`/`2` deny,
`3`/crash/timeout warn-and-allow), and run pre-emission validation
([RFC-0017 FIG-0017-11](../docs/engineering/rfcs/0017-harness-engineering-diagrams.md#fig-0017-11)).

See the title and pre-flight decision flow in
[FIG-0035-01](../docs/engineering/rfcs/0035-hook-pr-preflight-diagrams.md#fig-0035-01)
and the single-path enforcement architecture in
[FIG-0035-02](../docs/engineering/rfcs/0035-hook-pr-preflight-diagrams.md#fig-0035-02).

### Events and matching conditions

`pr-preflight` binds to shell `PreToolUse` events:

- **Claude Code:** `PreToolUse` matching `Bash`.
- **Antigravity:** `PreToolUse` matching `run_command` (activated only after
  `#310` isolated reach proof on App and CLI separately).
- **Cursor agent CLI 2.x:** `PreToolUse` matching shell execution tool.
- **Codex CLI and Codex Desktop:** `PreToolUse` shell matcher where supported
  by the qualified build; CLI and Desktop qualify separately (`REQ-HEN-020`).

Permission rules (`#309`, `REQ-HOK-554`) deny `create_pull_request` and
`update_pull_request` on MCP server `github` while keeping read and merge tools
available.

### Native input and output contract

Following
[RFC-0017 FIG-0017-10](../docs/engineering/rfcs/0017-harness-engineering-diagrams.md#fig-0017-10):

- **Input:** Native `PreToolUse` JSON on stdin. Required field by harness:
  `tool_input.command` (Claude Code `Bash`), `toolCall.args.CommandLine`
  (Antigravity `run_command`), shell command string field for Cursor and Codex
  per Phase 9 harness RFCs (`RFC-0018` to `0020`, `RFC-0023`). Optional fields:
  `cwd`, `tool_name` / `toolCall.name`, `session_id` / `conversationId`.
- **Missing or malformed fields:** If stdin is invalid JSON, lacks the command
  string, or carries an unexpected type, emit a single-line warning noting the
  parse error and CI fallback, log the diagnostic, and fail open (`exit 0`,
  allow).
- **Normalization:** Split tokens with a quote-aware, non-executing parser;
  recognize attached forms (`--title=value`, `-tvalue`, `-t=value`) and
  normalize `gh pr new` to `gh pr create`. Pass extracted title values as
  single `argv` elements directly to `node` without shell interpolation.
- **Output:** Native JSON stdout. On allow or non-matching command, exit `0`
  with native allow (`{"decision":"allow"}` on Antigravity; empty or allow JSON
  on Claude Code, Cursor, Codex). On denial (exit 1 or 2 from pre-flight or
  invalid CLI arguments), Antigravity emits exit `0` with
  `{"decision":"deny","reason":"<findings and retry command>"}` (`REQ-HRN-274`);
  Claude Code, Cursor, and Codex emit their native denial structure and exit
  status defined in Phase 9 harness RFCs.
- **Warning, error handling and completeness:** Internal errors (`exit 3`,
  spawn failure, timeout) emit one warning naming the error and `pr.yml`
  fallback, then allow. Pre-emission validation guarantees intact UTF-8 and
  complete JSON before writing stdout.
- **Harness-specific exceptions:** Antigravity `PreToolUse` lacks context
  injection on allow; warn-and-allow notices queue or log per
  `RFC-0020`. Surfaces lacking shell `PreToolUse` reach record `limited` status
  and rely on `pr.yml` CI enforcement until native reach is proved.

### Runtime, state, budgets and compliance

The hook runs as TypeScript on Node (`D7141-058`) on macOS (Apple silicon),
Windows 11, and Ubuntu LTS (`P4`), invoking `tools/ci/src/pr-preflight.ts` and
`tools/ci/src/pr-metadata.ts --title-only` via direct `node` execution without
spawning a subshell. It keeps zero persistent state and leaves the working tree
untouched. Evaluations measure duration against each harness's native
`PreToolUse` timeout (`REQ-HEN-019`); formal budgets target v0.2 (`Df9cf-062`).
Compliance logs capture `hookId`, `harness`, `surface`, `event`, `subcommand`,
`decision`, `preflightExit`, and `durationMs`, stripping command text, PR
bodies, tokens, emails, and home paths (`REQ-HRN-044`).

### Interactions, deployment and rollback

`pr-preflight` executes concurrently with `credential-guard` (`RFC-0027`) and
other `PreToolUse` hooks; conflicting decisions (for example, one hook denies
while another allows) preserve the denial regardless of execution order
(`REQ-HEN-016`). `npm run agents:sync` generates shims and registrations. Ship
in `enforce` on verified surfaces (`D65ce-021`); if a surface regresses,
disable its hook binding while keeping GitHub MCP denials and `pr.yml` CI
checks active (`REQ-HEN-021`).

## Alternatives

- Rely solely on `pr.yml` in GitHub Actions: rejected (`D65ce-021`); incurs
  repeated remote CI failures and process-failure counts (`REQ-DLV-005`).
- Fail closed on internal hook errors: rejected (`REQ-DLV-021`); a local Node
  or tooling outage would block urgent PR fixes while `pr.yml` remains active.
- Allow GitHub MCP PR creation alongside `gh`: rejected (`D65ce-021`, `#309`);
  bypasses local pre-flight checks unless duplicated per MCP server.
- Activate Antigravity enforcement without an isolated shell reach probe:
  rejected (`REQ-DLV-023`, `#310`); risks silent non-enforcement on App or CLI.

## Security and privacy

Shell command lines and PR body files are untrusted input (`P10`). The hook
parses arguments without invoking a shell and passes values directly as `argv`
elements to `node`, preventing command injection. `GH_TOKEN` and `GITHUB_TOKEN`
stay excluded from offline pre-flight jobs (`RFC-0016`), and compliance logs
omit raw commands, PR bodies, tokens, emails, and home paths (`P11`,
`REQ-HRN-044`).

## Test plan

Unit, integration, conformance, property, and environment suites live in
`tools/agent-hooks/test/pr-preflight.test.ts` (preserving `65ce-12-5`'s
reference per `D2882-041`) and `tools/agent-hooks/test/conformance/`, running
with isolated `HOME` directories and stripped `GIT_*` variables.

| Requirement | Layer, cases and negative controls |
| --- | --- |
| REQ-HOK-550 | Unit & env (`#314`): `gh pr create`, `gh pr new`, and `gh pr edit` invoke offline pre-flight with forwarded `--base`/`--head`; non-PR `gh` commands pass untouched |
| REQ-HOK-551 | Unit: create missing `--title`, blank/whitespace title, repeated title flags, inline `--body`, stdin `-F -`, `--fill`, and missing body file each deny with repair steps; valid create allows |
| REQ-HOK-552 | Unit: edit omitting `--title` runs `--edit` and reports `skipped: pr-title (unchanged, checked by CI)`; edit supplying invalid or valid `--title` validates via `ci:pr-title`; label-only edit allows |
| REQ-HOK-553 | Unit & env: pre-flight exit 3, thrown crash, missing module, and timeout emit one warning naming the error and `pr.yml` fallback and allow; exit 1 and exit 2 deny |
| REQ-HOK-554 | Integration & env (`#309`): GitHub MCP `create_pull_request` and `update_pull_request` deny on each supported harness; read and merge MCP operations succeed as benign controls |
| REQ-HOK-555 | Env (`#310`): isolated native probe confirms Antigravity `run_command` and MCP reach on App and CLI separately; integrated trial verifies exit-0 JSON deny blocks invalid PR and allows valid control |
| REQ-HOK-556 | Unit, integration & env: generated `-cc`/`-ag`/`-cu`/`-cd` shims match goldens; concurrent `PreToolUse` deny + allow passes in both orders across macOS, Windows, Linux |
| REQ-HOK-557 | Conformance: native shell payloads across Claude Code, Cursor, Antigravity, Codex CLI, Codex Desktop cover missing/malformed stdin, duplicate suppression, and native allow/deny outputs |
| REQ-HOK-558 | Property & env: malformed JSON, split multi-byte UTF-8, and truncated denial reasons rejected before stdout; live surface verifies complete denial receipt |
| REQ-HOK-559 | Integration & env: compliance log captures required fields and strips commands, bodies, tokens, emails, and home paths; simulated timeout warns and allows |
| REQ-HOK-560 | Integration & env: `enforce` mode active after reach proof; rollback disables hook binding cleanly while `pr.yml` continues enforcing body and title rules |

## Unresolved questions

- **Exact GitHub MCP tool names (`#309`):** Owner: `#309` implementer. Suggest:
  confirm `create_pull_request` and `update_pull_request` against the pinned
  GitHub MCP server manifest before accepting `REQ-HOK-554`.
- **Codex Desktop `PreToolUse` shell reach:** Owner: Phase 9 Codex owner
  (`RFC-0023`). Suggest: qualify CLI and Desktop separately and retain `pr.yml`
  as authoritative fallback where Desktop lacks shell `PreToolUse` reach.

## Sources

- S1. `rfcs/0016-change-delivery-lifecycle.md` (v1.4, `Accepted`, `D0ea4-001`),
  `REQ-DLV-013` to `015`, `REQ-DLV-020` to `023`, "Title checks" and "Hook".
- S2. `docs/engineering/357-baseline.md` at `29400c66`, hook allocation `0035`
  (`REQ-HOK-550`–`599`) and `#309`, `#310`, `#314` scope.
- S3. `rfcs/0017-harness-engineering.md` (v1.6), `pr-preflight` shim and
  pre-emission standards (`REQ-HEN-014` to `022`, `FIG-0017-04`, `10`, `11`).
- S4. `docs/decisions.md`, `D65ce-021`, `D2882-041`, `D2882-044`, and
  `Df9cf-029`.
