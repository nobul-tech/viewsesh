# RFC-0033: Hook — session-attestation

- Status: Proposed
- Created: 2026-12-21
- Authors: mission Mb34e-005-decision-attest-hooks for
  M8326-005-hook-specifications (Antigravity), for the maintainer
- Supersedes:
- Superseded by:

Versions:

- v1.0 (2026-12-21, mission Mb34e-005-decision-attest-hooks for
  M8326-005-hook-specifications) specifies the single-purpose
  `session-attestation` hook (`REQ-HOK-450`–`459`), preserving `v0.0` `#177`
  commitments (`D65ce-051`, `REQ-HRN-306`/`307`) and targeting `v0.1` workspace
  migration out of `session-context.ts` under `D2432-006`, `P23`, `D8326-003`
  and `D8326-004`.

## Summary

Specify the single-purpose `session-attestation` hook that captures
harness-reported session identity and metadata into the common Git directory
for RFC-0007 commit attestation, with write-free probe mode, strict UUID
filtering and safe diagnostics.

## Motivation

### Intent

Capture verified harness-reported session identity and execution metadata at
session start into `<git-common-dir>/agent-attestation/<UUID>.json` so
downstream [RFC-0007](0007-agent-attestation.md) commit attestation reads
observed values without bundling attestation writes inside context injection
(`D2432-006`, `P23`).

### Problem and evidence

Today `tools/agent-hooks/src/session-context.ts` writes attestation files as an
unconditional side effect of building startup context (S1). Research note
`65ce-22` (S2) documented six probe-created files in `.git/agent-attestation/`
caused by missing probe mode, overly permissive filename validation and silent
catch blocks. `D65ce-051` (`#177`) established `v0.0` commitments for a
write-free probe mode, strict RFC 9562 lowercase UUID filtering, explicit
failed-write diagnostics and `check:leaks` parity (`RFC-0005 REQ-HRN-306`,
`REQ-HRN-307`).

### Use case

When a top-level session or child subagent starts in any checkout or linked
worktree, `session-attestation` writes one JSON record per real session UUID to
the shared common Git directory. Manual diagnostic runs pass `--probe` to
inspect parsed output with zero disk mutations.

### Scope and exclusions

This RFC governs session-start metadata capture only (`RFC-0017 REQ-HEN-002`).
Startup context injection belongs to `required-context` (`RFC-0024`),
dependency readiness belongs to `dependency-check` (`RFC-0026`), Git
`commit-msg` trailer assembly and rejection belong to `#161` and
[RFC-0007](0007-agent-attestation.md), and native harness registration belongs
to `RFC-0018`–`0020` and [RFC-0023](0023-harness-codex.md).

## Requirements

This RFC defines `REQ-HOK-450`–`459` within its reserved range
`REQ-HOK-450`–`499` ([index](README.md#requirement-id-ranges), `Df9cf-040`).
`v0.0` rows preserve `#177` (`D65ce-051`) commitments; `v0.1` rows govern
workspace separation and cross-harness shim migration (`D2432-008`).

| ID | Requirement (EARS) | Target |
| --- | --- | --- |
| REQ-HOK-450 | When a supported harness fires its session-start event in live mode, `session-attestation` shall resolve `<git-common-dir>` via `git rev-parse --git-common-dir` with inherited `GIT_*` variables stripped and write harness-reported metadata (`harness`, `version`, `model`, `effort`, `session_id`, `root_session_id`, `role`, `agent`) to `<git-common-dir>/agent-attestation/<UUID>.json`, omitting `"auto"` model placeholders and unavailable optional keys (RFC-0007 REQ-HRN-019, REQ-HRN-103, D2432-006). [example] [environment] | v0.1 |
| REQ-HOK-451 | `session-attestation` shall write an attestation file only when the session identifier matches a lowercase RFC 9562 UUID (`^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$`) whose first group differs from `00000000`; if the identifier is missing, non-UUID, uppercase, contains path separators or matches test pattern `00000000-...`, then the hook shall write no file, exit 0 and emit one sanitized diagnostic on stderr naming the rejected identifier class and pointing to `--probe` (D65ce-051, RFC-0005 REQ-HRN-071, REQ-HRN-306, D40ff-008, #177). [property] | v0.0 |
| REQ-HOK-452 | When invoked with `--probe`, `session-attestation` shall parse stdin, apply UUID and field validation and print the resolved attestation record or rejection reason to stdout while creating, modifying and deleting zero files in `<git-common-dir>/agent-attestation/` and the working tree; if a probe run mutates `<git-common-dir>`, then its verification test shall fail naming each added or modified path (D65ce-051, D40ff-008, #177). [example] | v0.0 |
| REQ-HOK-453 | If resolving `<git-common-dir>`, creating `agent-attestation/` or writing `<UUID>.json` fails in live mode, then `session-attestation` shall exit 0 (fail-open for session start) and emit one sanitized diagnostic on stderr naming the failed operation and directing the agent to inspect directory permissions or supply `VIEWSESH_AGENT_*` declarations before committing (RFC-0005 REQ-HRN-012, REQ-HRN-044, REQ-HRN-071, D40ff-008, #177). [example] | v0.0 |
| REQ-HOK-454 | When a harness reports both a child session identifier and a distinct parent or root session identifier, `session-attestation` shall write `role: "subagent"`, `session_id` (child) and `root_session_id` (parent) to `<child-UUID>.json` without overwriting `<parent-UUID>.json` or conflating a shared parent session identifier with a child's native result; if a child payload omits its own distinct UUID, then the hook shall leave `<parent-UUID>.json` unchanged and record `role: "session"` only for top-level sessions (RFC-0007 REQ-HRN-103, Df9cf-024, D2882-018). [example] | v0.0 |
| REQ-HOK-455 | `session-attestation` shall omit raw hook payloads, email addresses, home directory paths and internal harness paths or identifiers (`ANTIGRAVITY_APP_DATA_DIR`, `ANTIGRAVITY_TRAJECTORY_ID`, `ANTIGRAVITY_PROJECT_ID`, `ANTIGRAVITY_AGENTAPI_EXE`) from persisted JSON records, stderr diagnostics and structured compliance log entries (RFC-0005 REQ-HRN-044, RFC-0007 REQ-HRN-024, RFC-0017 REQ-HEN-019). [property] | v0.0 |
| REQ-HOK-456 | Every file written by `session-attestation` shall satisfy `npm run check:leaks -- --after` (RFC-0005 REQ-HRN-306 and REQ-HRN-307), writing only lowercase non-test `<UUID>.json` files, ignoring macOS `.DS_Store` and `._*` entries and leaving existing live session files undeleted while 30-day age reporting stays informational (D65ce-051, #177). [example] [environment] | v0.0 |
| REQ-HOK-457 | `session-attestation` shall implement its native input and output contract across Claude Code (aligned with `RFC-0018 REQ-HCC-007`), Cursor, Antigravity, Codex CLI and Codex Desktop, preserving duplicate suppression (RFC-0005 REQ-HRN-025), empty stdout on normal live capture and `RFC-0017 REQ-HEN-018` pre-emission validation on probe stdout; if pre-emission validation detects malformed JSON or truncation, then the hook shall withhold invalid stdout and fail qualification for owner repair and retest (D2432-006, D2432-007, Df9cf-056, Df9cf-057, D40ff-008). [example] [environment] | v0.1 |
| REQ-HOK-458 | `session-attestation` shall restrict its responsibility to session-start metadata persistence and probe inspection, leaving Git commit trailer insertion, `VIEWSESH_AGENT_*` fallback merging and commit rejection to the `commit-msg` hook (#161) and RFC-0007 adapters (D2432-006, P23). [example] | v0.1 |
| REQ-HOK-459 | `session-attestation` shall live in `tools/agent-hooks/src/session-attestation/`, expose four thin generated per-harness shims (`session-attestation-{cc,ag,cu,cd}.ts` passing `--harness <id>`), register as `art:hooks:session-attestation` in `agents/harness-artifacts.json`, and complete verified migration and rollback checks on every supported surface while preserving `#177` v0.0 commitments before removing `writeAttestationFile` from `session-context.ts` (RFC-0017 REQ-HEN-015, REQ-HEN-016, REQ-HEN-021, D40ff-008). [example] [environment] | v0.1 |

## Design

### Hook identity and ownership

- Hook ID and artifact ID: `session-attestation`,
  `art:hooks:session-attestation` (`RFC-0017 REQ-HEN-015`).
- Owner: repository harness engineering maintainers (`tools/agent-hooks/`).
- Target version: `v0.0` (`#177` probe, UUID gate, diagnostics, isolation and
  leak parity) and `v0.1` (consolidated workspace and shim migration).

### Architecture and ASCII execution flows

`session-attestation` lives in `tools/agent-hooks/src/session-attestation/`
(`index.ts`, `hook.json`) and delegates from four generated shims
(`session-attestation-{cc,ag,cu,cd}.ts`) using shared helpers in
`tools/agent-hooks/src/shared/` (`RFC-0017 REQ-HEN-016`).

- [FIG-0033-01](../docs/engineering/rfcs/0033-hook-session-attestation-diagrams.md#fig-0033-01):
  session attestation capture and write-free `--probe` boundary flow.
- [FIG-0033-02](../docs/engineering/rfcs/0033-hook-session-attestation-diagrams.md#fig-0033-02):
  parent versus child identity isolation and handoff boundary to `#161`
  `commit-msg` and `RFC-0007`.

### Events and matching conditions

The hook binds session-start lifecycle events (`SessionStart` on Claude Code
and Antigravity, `sessionStart` on Cursor, and the Codex session-start event
where supported by `RFC-0023`). It runs once per session start (top-level or
child subagent) without matching tool names.

### Input and output contract

Following `RFC-0017` `FIG-0017-10` and `REQ-HEN-017`:

- **Input fields and aliases:** Reads native session-start JSON on stdin.
  Session ID resolves from `conversationId`, `session_id`, `conversation_id` or
  `sessionId`; parent/root ID resolves from `rootConversationId` or
  `root_session_id`; model resolves from `modelName`, `model` or `model_id`;
  working directory resolves from `cwd`, `workspace_roots[0]`, `workspaceRoot`,
  `CLAUDE_PROJECT_DIR`, `CURSOR_PROJECT_DIR` or `process.cwd()`. Optional
  fields include `effort`, `harness`, `version`, `agent` and `cursor_version`.
- **Normalization and validation:** Trims `model`, drops `"auto"`, validates
  model tokens against `^[A-Za-z0-9][A-Za-z0-9._:-]{0,127}$`, extracts trailing
  effort suffix (`-low`, `-medium`, `-high`, `-xhigh`, `-max`) when present
  while keeping the full slug in `model` (`RFC-0007 REQ-HRN-103`), and enforces
  strict lowercase RFC 9562 UUID validation excluding `00000000-...`
  (`REQ-HOK-451`). Malformed JSON exits `0` with empty stdout and one sanitized
  stderr diagnostic.
- **Native output and exit status:** Live capture always exits `0` and emits
  empty stdout (so context injection remains solely with `RFC-0024`). Probe
  mode (`--probe`) validates and emits a JSON summary (`mode: "probe"`,
  `eligible`, `record` or `rejectionReason`) via `RFC-0017 REQ-HEN-018`
  pre-emission validation, exiting `0` with zero disk writes (`REQ-HOK-452`).
- **Harness-specific exceptions:**
  - Claude Code: aligns session-ID and model capture fields with Phase 9
    `RFC-0018 REQ-HCC-007` and suppresses Cursor cross-firing (`REQ-HRN-025`).
  - Antigravity: captures `conversationId`, `rootConversationId` and
    `modelName` (`RFC-0007 REQ-HRN-103`), stripping `ANTIGRAVITY_APP_DATA_DIR`
    and internal IDs (`REQ-HOK-455`).
  - Cursor: captures `sessionStart` metadata when hooks load; SHA-256
    repositories skip project hooks (`D65ce-053`), falling back to
    `VIEWSESH_AGENT_*` declarations under `RFC-0007 REQ-HRN-019`.
  - Codex CLI and Desktop: qualifies both surfaces independently under
    `RFC-0023`; uncovered surfaces declare `VIEWSESH_AGENT_*` fallback.

### Runtime, state, behaviour and logging

- **Language and runtime:** TypeScript executed by Node per `.node-version`
  (`D7141-058`).
- **State and persistence:** Writes one file per valid session at
  `<git-common-dir>/agent-attestation/<UUID>.json` using atomic write-and-rename
  in the target directory so concurrent sessions across linked worktrees avoid
  partial JSON reads. Retains prior live session files (`REQ-HRN-307`).
- **Failure behaviour and recovery:** Fails open on I/O, missing Git repo or
  invalid UUID (`exit 0`, sanitized stderr diagnostic naming cause and action
  per `REQ-HOK-451`, `453`). Downstream `commit-msg` (`#161`) enforces required
  commit trailers (`RFC-0007`).
- **Performance and context budgets:** Adds zero characters to model context on
  live runs; formal latency budgets target `v0.2` (`Df9cf-062`).
- **Logging and compliance:** Emits structured compliance records (`hookId`,
  `harness`, `surface`, `event`, `mode`, `status`, `durationMs`) omitting raw
  payloads, emails and home paths (`REQ-HOK-455`).

### Platform compatibility, dependencies and migration

Runs on macOS (Apple silicon), Windows 11 and Ubuntu 24.04/26.04 LTS (`P4`).
Depends on `git rev-parse --git-common-dir` (with `GIT_*` stripped) and
`tools/agent-hooks/src/shared/`. Deployed via `npm run agents:sync`. Migration
preserves `#177` `v0.0` barriers inside `session-context.ts` first, then moves
capture into `tools/agent-hooks/src/session-attestation/` in `v0.1` with
verified parity and rollback before removing `writeAttestationFile` from
`session-context.ts` (`REQ-HOK-459`).

## Alternatives

- Keep attestation writes inside `session-context.ts`: rejected (`D2432-006`,
  note `65ce-22`); conflates context measurement with durable `.git/` state.
- Store session files per worktree `.git/worktrees/<name>/`: rejected
  (`RFC-0007`); worktrees created mid-session need access to the session's
  captured metadata in `<git-common-dir>`.
- Merge `commit-msg` verification into `session-attestation`: rejected (`P23`);
  `#161` enforces commit-time trailers independently of session-start capture.

## Security and privacy

Stdin payloads and environment variables are untrusted (`P10`). Strict RFC 9562
UUID validation eliminates path traversal and probe-file pollution
(`REQ-HOK-451`). Stripping `GIT_*` variables blocks test-hook leaks into real
repositories (`#99`, `#146`). Persisted files, stderr diagnostics and
compliance logs omit raw payloads, emails, home paths and internal Antigravity
paths (`REQ-HOK-455`, `REQ-HRN-024`, `REQ-HRN-044`).

## Test plan

Tests live in `tools/agent-hooks/test/session-attestation.test.ts` and
conformance suites under `tools/agent-hooks/test/conformance/`, tracking
`#177` (`v0.0`) and feature `F-HOK-010` (planned on acceptance).

| Requirement | Tier, proof and distinguishing cases |
| --- | --- |
| REQ-HOK-450 | Integration + native env: writes `<UUID>.json` to `<git-common-dir>/agent-attestation/` from a linked worktree with poisoned `GIT_DIR` stripped; omits `"auto"` model |
| REQ-HOK-451 | Property + negative control: rejects `measure`, `child`, uppercase UUID, `../escape` and `00000000-0000-4000-8000-000000000010`; asserts zero files created and sanitized stderr pointing to `--probe` |
| REQ-HOK-452 | Deterministic unit: `--probe` on valid UUID and rejected ID produces stdout summary while `<git-common-dir>/agent-attestation/` remains byte-identical before and after |
| REQ-HOK-453 | Deterministic unit: read-only `agent-attestation/` directory or non-Git `cwd` exits 0 with sanitized stderr naming failed operation and `VIEWSESH_AGENT_*` recovery |
| REQ-HOK-454 | Integration: parent start writes `<parent-UUID>.json` (`role: "session"`); child start writes `<child-UUID>.json` (`role: "subagent"`, `root_session_id: <parent-UUID>`); parent file stays unchanged |
| REQ-HOK-455 | Property + compliance: injects emails, home paths and `ANTIGRAVITY_APP_DATA_DIR` into stdin/errors; asserts zero leakage in JSON file, stderr and compliance log |
| REQ-HOK-456 | Integration + native env: `npm run check:leaks -- --after` passes on hook output, rejects non-UUID/test-pattern fixtures, ignores `.DS_Store`/`._*` and reports >30-day files without deletion |
| REQ-HOK-457 | Conformance + native env: verifies Claude Code (`RFC-0018 REQ-HCC-007`), Cursor, Antigravity and Codex payloads, duplicate suppression and probe pre-emission truncation checks |
| REQ-HOK-458 | Integration + regression: confirms hook writes only `<UUID>.json` and performs no Git commit-message edits or `#161` `commit-msg` validation |
| REQ-HOK-459 | Integration + native env: verifies generated shims (`-cc`/`-ag`/`-cu`/`-cd`), `agents/harness-artifacts.json` entry, behavioural capture, migration parity and rollback |

## Unresolved questions

- **Cursor `sessionStart` session ID format:** Owner: Phase 9 Cursor author
  (`RFC-0019`, note `65ce-22` P2). Suggest: verify live Cursor agent CLI 2.x
  session ID shape via an `RFC-0014` probe before graduating `v0.1` migration;
  keep strict RFC 9562 UUID enforcement unless a verified Cursor format needs
  an explicit allow-listed pattern.

## Sources

- S1. `tools/agent-hooks/src/session-context.ts` at `0e75f277`, lines 27–49,
  legacy `writeAttestationFile` implementation.
- S2. `docs/research/65ce-22-attestation-leaks.md` at `0e75f277`, root cause of
  probe leaks and P1–P3 prevention proposals (`#177`).
- S3. `rfcs/0007-agent-attestation.md` at `0e75f277`, `REQ-HRN-019`, `024`,
  `103` and "Assignment evidence".
- S4. `rfcs/0017-harness-engineering.md` at `0e75f277`, session-attestation
  allocation (`REQ-HEN-022`), shim naming (`REQ-HEN-016`) and migration rules
  (`REQ-HEN-021`).
