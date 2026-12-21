# RFC-0026: Hook — dependency-check

- Status: Proposed
- Created: 2026-12-21
- Authors: mission Mb34e-002-dep-cred-hooks for M8326-005-hook-specifications
  (Antigravity), for the maintainer
- Supersedes:
- Superseded by:

Versions:

- v1.0 (2026-12-21, mission Mb34e-002-dep-cred-hooks for
  M8326-005-hook-specifications) specifies the standalone `dependency-check`
  startup hook (`REQ-HOK-100` to `REQ-HOK-110`, target `v0.1`), separating
  runtime pin, isolated Python oracle, and lockfile freshness checks from
  `session-context` while keeping independent bootstrap diagnostics for missing
  Node (`Df9cf-042`, `#191`, `#354`).

## Summary

This RFC specifies the `dependency-check` startup hook (`REQ-HOK-100` to `110`,
target `v0.1`), separating pinned Node, npm, isolated Python oracle, and
`node_modules/` freshness checks from `session-context` while keeping
independent bootstrap scripts responsible for missing Node diagnostics.

## Motivation

`session-context.ts` previously bundled `node_modules/` freshness checks
(`REQ-HRN-292`) inside the same startup payload that emitted context profiles,
failing features, evaluation status, and latest progress. That coupling violated
single-purpose hook design (`P23`, `D2432-006`) and mixed toolchain readiness
with context recovery (`Df9cf-042`).

This hook serves contributors and coding agents starting a session in a fresh
worktree, after a branch switch, or after a lockfile update. Separating startup
readiness into `dependency-check` lets sessions receive immediate, actionable
repair commands (`npm ci` or bootstrap scripts) without competing with context
delivery budgets.

Scope covers pinned Node.js, npm, isolated stdlib-only Python 3 oracles, and
`package-lock.json` versus `node_modules/.package-lock.json` freshness across
Claude Code, Cursor agent CLI 2.x, Antigravity, and Codex (CLI and Desktop).
Missing Node detection before any hook can run stays in `scripts/bootstrap.sh`
and `scripts/bootstrap.ps1` (`#191`). Additional toolchains require separate
approval and tool-pin evaluation (`Df9cf-042`).

## Requirements

This RFC defines `REQ-HOK-100` through `REQ-HOK-110` inside the reserved
`dependency-check` range (`REQ-HOK-100` to `149`,
[RFC index](README.md#requirement-id-ranges), `Df9cf-040`). Startup readiness
rows use [RFC-0000](0000-rfc-process.md#requirements) EARS notation, proof
tags, and [RFC-0017](0017-harness-engineering.md) hook standards.

| ID | Requirement (EARS) | Target |
| --- | --- | --- |
| REQ-HOK-100 | `dependency-check` shall execute as a standalone startup hook command (`tools/agent-hooks/src/dependency-check/index.ts`) invoked through four generated shims (`dependency-check-cc.ts`, `dependency-check-ag.ts`, `dependency-check-cu.ts`, `dependency-check-cd.ts`) without emitting context profiles, failing features, or progress text; if `session-context` still reports dependency readiness after verified migration, then conformance checks shall fail naming both hooks and directing the author to remove the legacy check (`Df9cf-042`, `D2432-006`, `D40ff-008`). [example] | v0.1 |
| REQ-HOK-101 | When Node.js is absent or unable to execute hook commands, the independent bootstrap scripts (`scripts/bootstrap.sh` on POSIX and `scripts/bootstrap.ps1` on Windows) shall remain the sole diagnostic path, exiting 1 with the `.node-version` release and official Node download URL; if a change weakens or removes missing-Node bootstrap checks in favor of `dependency-check`, then bootstrap tests shall fail naming the missing check and directing the author to restore the script (`#191`, `RFC-0008 REQ-BLD-071`, `D40ff-008`). [example] [environment] | v0.1 |
| REQ-HOK-102 | When `dependency-check` runs on a session-start event, it shall compare the active Node.js release against `.node-version` and `.github/tool-pins.json` (`node.current`, `node.approvedLines`) and the resolved `npm` release against `.github/tool-pins.json` (`npm.version`, `npm.approvedLine`); if Node or npm is missing or outside its pinned release, then the hook shall emit a readiness warning naming the expected and observed versions and directing the operator to run `scripts/bootstrap.sh` or `scripts/bootstrap.ps1` (`Df9cf-042`, `D40ff-008`). [example] [environment] | v0.1 |
| REQ-HOK-103 | When `dependency-check` verifies Python availability for standard-library test oracles, it shall invoke the platform interpreter in isolated mode (`python3 -I --version` on macOS and Linux; `python -I --version` or `py -3 -I --version` on Windows) without loading user site-packages and compare the observed release against `.github/tool-pins.json` (`python.version`, `python.approvedLine`); if Python is missing, fails isolated invocation, or mismatches the approved line, then the hook shall emit a readiness warning naming the expected Python line and repair action while allowing startup to continue (`D7141-058`, `Df9cf-042`, `D40ff-008`). [example] [environment] | v0.1 |
| REQ-HOK-104 | When `package-lock.json` is present in the repository root, `dependency-check` shall inspect `node_modules/` and compare `package-lock.json` against `node_modules/.package-lock.json` (`lockfileVersion` plus each entry's `version`, `integrity`, `resolved`, and `link` fields), ignoring the root `""` key and uninstalled `optional: true` platform packages; if `node_modules/` is missing, `node_modules/.package-lock.json` is absent or unreadable, or any non-optional or surplus package differs, then the hook shall emit a readiness warning naming the exact discrepancy and directing the operator to run `npm ci` (`REQ-HRN-292`, `D40ff-008`). [property] | v0.1 |
| REQ-HOK-105 | When pinned Node, npm, isolated Python, and installed `node_modules/` entries all match repository pins, `dependency-check` shall emit an empty native response and exit 0; if any readiness probe raises an unexpected internal error, then the hook shall fail open with exit 0, write a sanitized diagnostic naming the repair check (`npm run check`) without raw payloads, email addresses, or home paths (`REQ-HRN-012`, `REQ-HRN-044`, `D40ff-008`). [example] | v0.1 |
| REQ-HOK-106 | `dependency-check` shall parse each harness's native session-start JSON payload (`cwd`, `workspace_roots`, `workspaceRoot`, `conversationId`, `session_id`, `cursor_version`, `CLAUDE_PROJECT_DIR`, `CURSOR_PROJECT_DIR`), suppress duplicate Claude-vs-Cursor dispatch (`REQ-HRN-025`), and resolve the repository root read-only; if stdin is empty, malformed JSON, or lacks a workspace field, then the hook shall fall back to `process.cwd()` or emit a sanitized warning on exit 0 (`REQ-HEN-017`, `D40ff-008`). [example] | v0.1 |
| REQ-HOK-107 | Before emitting stdout, `dependency-check` shall execute `RFC-0017`'s five-step pre-emission validation pipeline and format warnings in each harness's native startup output shape; if validation detects invalid references, malformed JSON, split Unicode, or truncated bytes, then the hook shall withhold invalid emission, record a compliance failure, and fail qualification (`REQ-HEN-017`, `REQ-HEN-018`, `D2432-007`, `D40ff-008`). [property] [environment] | v0.1 |
| REQ-HOK-108 | `dependency-check` shall confine its probes to the approved core checks (Node.js, npm, isolated Python 3 oracle, and `node_modules/` lockfile freshness) declared in `tools/agent-hooks/src/dependency-check/context/dependencies.json`; if a change adds an unapproved toolchain probe without a separate decision and tool evaluation, then configuration tests shall fail naming the undeclared tool and directing the author to obtain approval (`Df9cf-042`, `D40ff-008`). [example] | v0.1 |
| REQ-HOK-109 | Every `dependency-check` invocation shall emit a sanitized structured compliance record (hook ID, harness, surface, event, status, validation outcome, duration ms) and run safely alongside concurrent startup hooks across macOS, Windows 11, and Ubuntu LTS without mutating repository or Git state; if execution exceeds the harness timeout or creates tracked or Git artifacts, then the runner or test shall fail naming the platform and offending step (`REQ-HEN-016`, `REQ-HEN-019`, `D40ff-008`). [example] [environment] | v0.1 |
| REQ-HOK-110 | Retiring the legacy `checkDepsStatus` call in `session-context.ts` shall wait until `dependency-check` passes isolated native qualification on Claude Code, Cursor agent CLI 2.x, Antigravity, Codex CLI, and Codex Desktop and proves rollback to `session-context.ts`; if a regression appears on any surface, then the owner shall restore the verified prior check and hold retirement until retested (`REQ-HEN-021`, `D2432-008`, `D40ff-008`). [example] [environment] | v0.1 |

## Design

### Hook identity, ownership, and target version

- **Hook ID:** `dependency-check` (artifact ID `art:hooks:dependency-check` in
  `agents/harness-artifacts.json`).
- **Owner:** Harness engineering (`#354`, `#191`).
- **Target version:** `v0.1` (`D2432-008`, `Df9cf-040`).
- **Canonical paths:** `tools/agent-hooks/src/dependency-check/index.ts`,
  `hook.json`, `context/dependencies.json`, and generated shims
  `tools/agent-hooks/src/shims/dependency-check-{cc,ag,cu,cd}.ts`.

### Architecture and diagrams

`dependency-check` follows the consolidated `tools/agent-hooks/` shim model of
[RFC-0017](0017-harness-engineering.md#hook-commands-and-shims)
([FIG-0026-01](../docs/engineering/rfcs/0026-hook-dependency-check-diagrams.md#fig-0026-01)).
Four thin generated shims forward `--harness <id>` and raw stdin JSON to the
shared command. The startup readiness checks and the independent bootstrap
boundary for missing Node appear in
[FIG-0026-02](../docs/engineering/rfcs/0026-hook-dependency-check-diagrams.md#fig-0026-02).

### Events and matching conditions

`dependency-check` binds solely to session-start lifecycle events:

- **Claude Code:** `SessionStart` (no tool matcher).
- **Cursor agent CLI 2.x:** `sessionStart` (no tool matcher).
- **Antigravity:** `SessionStart` (top-level sessions only; subagents where
  `conversationId !== rootConversationId` skip readiness checks and exit 0).
- **Codex CLI and Desktop:** `SessionStart` (startup and resume transitions,
  leaving compact restarts to `required-context`).

### Native input and output contract

Following `RFC-0017`
[FIG-0017-10](../docs/engineering/rfcs/0017-harness-engineering-diagrams.md#fig-0017-10):

- **Input (native event and fields):** Optional strings `cwd`, `workspaceRoot`,
  `conversationId`, `rootConversationId`, `session_id`, `conversation_id`,
  `sessionId`, `cursor_version`, `hookEventName`, `hook_event_name`, and
  optional string array `workspace_roots`. Environment fallbacks read
  `CLAUDE_PROJECT_DIR` and `CURSOR_PROJECT_DIR`.
- **Field aliases and interpretation:** Workspace resolution checks `cwd`, then
  `workspace_roots[0]`, `workspaceRoot`, `CLAUDE_PROJECT_DIR`,
  `CURSOR_PROJECT_DIR`, and `process.cwd()`. Walking upward to `.git` locates
  the repository root without executing `git` mutating commands.
- **Missing and malformed fields:** Empty stdin or missing workspace fields fall
  back cleanly to `process.cwd()`. Malformed JSON emits a sanitized warning on
  stderr and exits 0 (fail-open). When `--harness cc` receives `cursor_version`,
  the hook suppresses duplicate Cursor-on-Claude firing (`REQ-HRN-025`) with
  empty stdout and exit 0.
- **Output (native structure and exit status):** Exit status stays `0` on every
  outcome so startup remains unblocked. Clean state emits empty stdout. When one
  or more checks fail, stdout carries concise lines naming each failed runtime
  or lockfile condition and its repair command:
  - **Claude Code:**
    `{"hookSpecificOutput":{"hookEventName":"SessionStart","additionalContext":"<message>"}}\n`.
  - **Cursor:** `{"additional_context":"<message>"}\n`.
  - **Antigravity:** `{"injectSteps":[{"systemMessage":"<message>"}]}\n`.
  - **Codex CLI / Desktop:** native startup guidance JSON matching
    [RFC-0023](0023-harness-codex.md) hook conventions.
- **Pre-emission validation:** Every non-empty response passes `RFC-0017`
  [FIG-0017-11](../docs/engineering/rfcs/0017-harness-engineering-diagrams.md#fig-0017-11)
  before stdout write, verifying valid JSON, intact references, and complete
  UTF-8 byte boundaries (`REQ-HOK-107`).
- **Harness-specific exceptions:** Antigravity subagent launches skip readiness
  output to avoid repeating diagnostics in nested delegates. Codex Desktop
  startup delivery requires separate surface qualification (`D2882-025`); where
  startup injection is unverified, operators run `scripts/bootstrap.sh` or
  `npm ci` manually.

### Command language, runtime, state, and persistence

The shared command and shims are TypeScript executed directly by Node 26
(`D7141-058`). `dependency-check` is strictly read-only and stateless: it reads
`.node-version`, `.github/tool-pins.json`, `package-lock.json`,
`node_modules/.package-lock.json`, and `context/dependencies.json`, spawns
read-only `--version` probes (`npm --version`, isolated Python `-I --version`)
with stripped `GIT_*` environment variables, and writes zero files to the
checkout or `.git`.

### Acceptable behaviour, failure behaviour, and recovery

- **Clean checkout:** Active Node matches `.node-version` and
  `.github/tool-pins.json`, `npm` matches `npm.version`, isolated Python
  matches `python.approvedLine`, and `node_modules/.package-lock.json` matches
  `package-lock.json` (ignoring root `""` and absent `optional: true` platform
  packages). Hook emits empty stdout and exits 0.
- **Missing or stale dependencies:** Hook emits a targeted warning naming the
  exact state (`node_modules/ missing`, `node_modules/.package-lock.json
  missing`, `unreadable`, or `stale relative to package-lock.json`) and directs
  the operator to run `npm ci`.
- **Runtime mismatch or missing Python oracle:** Hook reports expected versus
  observed release and directs POSIX users to `scripts/bootstrap.sh` and Windows
  users to `scripts/bootstrap.ps1` (or pinned Python installation for oracle
  checks).
- **Missing Node.js:** Handled outside this hook by `scripts/bootstrap.sh` and
  `scripts/bootstrap.ps1` (`REQ-HOK-101`).
- **Internal hook error or timeout:** Hook fails open on exit 0 with a sanitized
  stderr diagnostic directing the operator to inspect the hook and run
  `npm run check`.

### Performance, context budgets, logging, and compliance

Lockfile comparison completes in under 10 ms on local SSDs (`session-context.ts`
baseline). Formal per-hook latency and context budgets target `v0.2`
(`Df9cf-062`). Compliance logging follows `RFC-0017` `REQ-HEN-019`, omitting
raw payloads, email addresses, and home paths (`REQ-HRN-044`).

### Harness integrations and platform compatibility

`npm run agents:sync` registers the generated shims in `.claude/settings.json`
(`dependency-check-cc.ts`), `.agents/hooks.json` under `"viewsesh-harness"`
(`dependency-check-ag.ts`), Cursor hook config (`dependency-check-cu.ts`), and
`.codex/hooks.json` (`dependency-check-cd.ts`). Platform suites verify macOS
Apple silicon, Windows 11 (`python -I` / `py -3 -I`, CRLF `.node-version`,
backslash paths), and Ubuntu 26.04/24.04 LTS (`D7141-058`, `P4`).

### Dependencies, deployment, rollback, and retirement

`dependency-check` runs independently of `required-context`, `session-attestation`,
and `engineering-status` with no relative execution order assumed (`REQ-HEN-016`).
Deployment starts in advisory startup mode via `npm run agents:sync`. Rollback
restores `checkDepsStatus` in `session-context.ts` if any target surface fails
qualification (`REQ-HOK-110`).

## Alternatives

- Keep dependency checks inside `session-context.ts`: rejected (`Df9cf-042`,
  `P23`); couples startup readiness to context recovery and truncation caps.
- Fail closed on stale dependencies or missing Python: rejected (`REQ-HRN-012`);
  blocking session start prevents agents from running `npm ci` or inspecting
  the checkout.
- Probe every optional CI binary (`gitleaks`, `actionlint`, `gh`) at startup:
  rejected (`Df9cf-042`); adds startup latency and requires separate approval.

## Security and privacy

`dependency-check` treats stdin JSON, environment variables, and lockfiles as
untrusted input. It invokes Python with `-I` to isolate user site-packages and
`PYTHONPATH`, strips `GIT_*` variables before any subprocess call, and performs
zero network access (`P4`, `D7141-024`). Diagnostics and compliance logs strip
raw payloads, email addresses, and home directory paths (`REQ-HRN-044`).

## Test plan

Tests live in `tools/agent-hooks/test/dependency-check.test.ts` plus integration
and conformance suites under `tools/agent-hooks/test/`, running in isolated
temporary repositories with temporary `HOME` directories and stripped `GIT_*`
variables.

| Requirement | Layer and distinguishing proof cases |
| --- | --- |
| REQ-HOK-100 | Unit/conformance: standalone `dependency-check` shims (`-cc/-ag/-cu/-cd`) emit readiness only; post-migration `session-context` omits dependency lines |
| REQ-HOK-101 | Integration/env: `scripts/bootstrap.sh` and `scripts/bootstrap.ps1` tested with Node absent on PATH exit 1 with `.node-version` and official Node URL (`#191`) |
| REQ-HOK-102 | Unit/env: pinned Node/npm match stays silent; mismatched `.node-version` or `npm.version` emits expected vs observed versions and platform bootstrap command |
| REQ-HOK-103 | Unit/env: isolated `python3 -I` / `python -I` succeeds on approved line even with poisoned `PYTHONPATH`; missing or mismatched Python emits repair warning on exit 0 |
| REQ-HOK-104 | Property: generated lockfile trees cover missing `node_modules/`, missing/unreadable `.package-lock.json`, stale `version`/`integrity`/`resolved`/`link`, surplus installed package, ignored root `""`, and absent `optional: true` platform packages |
| REQ-HOK-105 | Unit: clean fixture produces empty stdout and exit 0; injected internal exception fails open on exit 0 with sanitized stderr and zero home paths or emails |
| REQ-HOK-106 | Conformance: native payloads across Claude Code, Cursor, Antigravity, Codex CLI/Desktop, empty/malformed stdin fallback, and Claude-vs-Cursor duplicate suppression |
| REQ-HOK-107 | Property/env: pre-emission validation rejects malformed JSON, split Unicode, and truncated output; live native startup trials verify complete receipt |
| REQ-HOK-108 | Unit: `dependencies.json` schema rejects undeclared toolchains outside Node, npm, Python 3, and `node_modules/` |
| REQ-HOK-109 | Integration/env: compliance log fields verified without PII; concurrent startup dispatch with `required-context` and `engineering-status` leaves zero repo or Git leaks on macOS, Windows 11, and Ubuntu LTS |
| REQ-HOK-110 | Integration/env: isolated native qualification across all five surfaces and verified rollback to `session-context.ts` before retiring `checkDepsStatus` |

## Unresolved questions

- **Python oracle strictness on contributor machines:** Should `dependency-check`
  match `python.approvedLine` (`3.15`) or exact `python.version` (`3.15.3`)?
  Owner: harness engineering. Suggest: warn on `approvedLine` mismatch in v0.1
  and log exact-patch drift as informational.
- **Compliance log retention path:** Coordinated with `RFC-0017` open question
  before v0.1 implementation (`REQ-HEN-019`). Owner: harness engineering.
  Suggest: align with `RFC-0013` 30-day local rotation.

## Sources

- S1. `rfcs/0017-harness-engineering.md` at `0e75f277`, shared startup hook
  lifecycle, template (`FIG-0017-04`), and native validation.
- S2. `tools/agent-hooks/src/session-context.ts` at `0e75f277`, existing
  `checkDepsStatus` lockfile comparison (`REQ-HRN-292`).
- S3. `scripts/bootstrap.sh` and `.github/tool-pins.json` at `0e75f277`,
  independent missing-Node bootstrap checks (`#191`) and exact runtime pins.
- S4. `docs/engineering/357-baseline.md` at `0e75f277`, hook allocations
  (`Df9cf-040`) and startup readiness transition (`Df9cf-042`).
