---
rfc: "0034"
status: Proposed
created: "2026-12-21"
version: "1.2"
target:
  - v0.0
  - v0.1
description: "Offline engineering-status session-start hook reporting open issues per milestone from a local snapshot without blocking startup."
authors:
  - "mission Mb34e-006-status-pr-hooks for M8326-005-hook-specifications (Antigravity), for the maintainer"
requires:
  - "0005"
  - "0017"
supersedes: []
superseded_by: []
---

# RFC-0034: Hook — engineering-status

Versions:

- v1.2 (2026-12-29, mission Mdc3a-004-rfcs-0021-0028-0029-0034-cleanup)
  updates the stale `REQ-PRC-103` citation in `Motivation` to active
  successor `REQ-PRC-123` while leaving all `REQ-HOK-500` to `509` rows
  unchanged (`D1062-001`, `REQ-GOV-081`).
- v1.1 (2026-12-22, mission M8326-020-lean-rfc-core-and-remaining) extracts
  the 10 `engineering-status` verification cases (`TC-0034-01`) to
  `-test-plan.md`, normalizes `-diagrams.md` headers and adds `## Supplements`
  (`REQ-GOV-017` to `019`, `D8326-010`). All 10 `REQ-HOK-500` to `509` rows
  stay unchanged.
- v1.0 (2026-12-21, mission Mb34e-006-status-pr-hooks for
  M8326-005-hook-specifications) defines the `engineering-status` hook
  specification (`REQ-HOK-500` to `509`), native input and output contracts,
  offline snapshot recovery, migration from `session-context`, and test plan,
  with ASCII flow diagrams in
  [0034-hook-engineering-status-diagrams.md](../docs/engineering/rfcs/0034-hook-engineering-status-diagrams.md)
  (`D2432-006`, `D2432-007`, `D8326-003`, `D8326-004`).

## Summary

Specifies `engineering-status`, an offline session-start hook reporting open
issues per milestone from `#202`'s local snapshot without blocking startup or
mixing required reading and evaluation status.

## Motivation

**Intent.** Give every coding session a concise, deterministic offline view of
open GitHub issues by milestone without issuing network calls at startup or
mixing status data with mandatory document retrieval (`P4`, `P22`, `P23`).

**Problem and evidence.** Earlier startup summaries bundled milestone counts
(now `RFC-0015 REQ-PRC-123`), dependency readiness, and required reading inside
`session-context`, causing output truncation during `Done` before `Next` and
`Blocked` (S2). `D2432-007` split those responsibilities into dedicated
single-purpose hooks and superseded `REQ-PRC-103` with `REQ-PRC-123`, moving
the offline milestone line to `engineering-status` (`#202`, `#354`).

**Use case.** Scheduled local maintenance writes a `gh issue list --json`
snapshot into the common Git directory (`#202`). When an agent starts a
session, `engineering-status` reads that snapshot offline and emits one line
of open-issue counts by milestone, plus an optional overdue pin notice when
local metadata flags stale pins.

**Scope and exclusions.** This RFC governs only `engineering-status`
(`REQ-HOK-500` to `549`). Harness evaluation status belongs to
[RFC-0014](0014-harness-evaluation.md). Mandatory fresh document retrieval
belongs to `required-context` (`RFC-0024`). Startup dependency readiness
belongs to `dependency-check` (`RFC-0026`). Scheduled snapshot creation stays
in [RFC-0015](0015-agentic-development.md) (`REQ-PRC-123`, `#202`).

## Requirements

This RFC defines requirements in reserved range `REQ-HOK-500` to `549`
([rfcs/README.md](README.md#requirement-id-ranges)) using
[RFC-0000](0000-rfc-process.md#requirements) EARS syntax and proof tags.

| ID | Requirement (EARS) | Target |
| --- | --- | --- |
| REQ-HOK-500 | When a session starts and the scheduled local issue snapshot (`#202`) in the common Git directory is present, readable, valid JSON, and at most 24 hours old (inclusive of the exact 24-hour boundary), `engineering-status` shall read that snapshot offline and emit one concise line counting open issues per milestone (RFC-0015 REQ-PRC-123, D65ce-045, D2432-007). [example] [environment] | v0.0 |
| REQ-HOK-501 | If the local issue snapshot is missing, unreadable, malformed JSON, or older than 24 hours, then `engineering-status` shall emit one status line reporting the exact absence, read error, or snapshot age together with the local refresh command and allow session startup to continue without blocking (D65ce-045, RFC-0005 REQ-HRN-012, D40ff-008). [example] [environment] | v0.0 |
| REQ-HOK-502 | `engineering-status` shall emit only compact offline repository status pointers and counts (the milestone line and optional overdue pin notice) without injecting large or unbounded file contents (such as full RFCs, full or failing `docs/features.json` lists, or large logs; `D8326-009`), keeping harness evaluation status in RFC-0014 and withholding required repository, session, or subagent documents from the status cache so `required-context` (`RFC-0024`) remains the sole retrieval director; if a test detects injected large file bodies, required-document content, or evaluation metrics inside `engineering-status` output, then the test shall fail naming the leaked content and directing the author to remove it (D2432-007, Df9cf-039, D8326-009, D40ff-008). [example] | v0.0 |
| REQ-HOK-503 | When local pin metadata (`.github/tool-pins.json` or `pins.yml` tracking data) indicates one or more overdue pin updates, `engineering-status` shall append one concise offline notice naming the overdue count and update command, omitting the notice when pins are current or metadata is absent (D7141-094, D2432-007). [example] | v0.1 |
| REQ-HOK-504 | During execution, `engineering-status` shall perform zero outbound network calls, zero `gh` CLI invocations, and zero writes to the repository working tree or `.git`; if a unit or environment check observes network access or repository mutation, then the check shall fail naming the offending call and directing the author to restore offline read-only behavior (D7141-024, D40ff-008). [example] [environment] | v0.0 |
| REQ-HOK-505 | The `engineering-status` hook shall live in `tools/agent-hooks/src/engineering-status/` with four generated thin shims (`engineering-status-cc`, `-ag`, `-cu`, `-cd`) registered in `agents/harness-artifacts.json` as `art:hooks:engineering-status`, running concurrently with other `SessionStart` hooks without assuming relative execution order; if a shim drifts from its source or fails a concurrent startup test, then the check shall fail naming the shim or surface and directing regeneration or repair (RFC-0017 REQ-HEN-016, D2432-006, D40ff-008). [example] [environment] | v0.1 |
| REQ-HOK-506 | `engineering-status` shall parse each supported harness's native `SessionStart` payload (Claude Code, Cursor, Antigravity, Codex CLI, Codex Desktop), resolve the common Git directory safely, fail open with a diagnostic on missing or malformed payload fields, preserve duplicate suppression (`RFC-0005 REQ-HRN-025`), and emit that harness's native exit-0 status output; if a harness conformance fixture fails, then the test shall fail naming the harness and contract clause and directing handler repair (RFC-0017 REQ-HEN-017, Df9cf-056, D40ff-008). [example] | v0.1 |
| REQ-HOK-507 | Before writing stdout, `engineering-status` shall execute the five-step pre-emission validation pipeline of RFC-0017 `REQ-HEN-018` to reject malformed JSON, invalid references, split Unicode sequences, or truncated output; if validation fails or a live trial truncates output on exit 0, then the hook shall withhold invalid emission, qualification shall fail, and the owner shall repair delivery and repeat the trial (D2432-007, Df9cf-057, D40ff-008). [property] [environment] | v0.1 |
| REQ-HOK-508 | Every `engineering-status` invocation shall write a structured compliance log entry recording hook ID, harness, surface, event, snapshot state (`fresh`, `stale`, `missing`, `unreadable`), validation result, and duration in milliseconds while stripping raw payloads, email addresses, and home directory paths; if execution exceeds the harness native timeout, then the runner shall report the surface, allow startup to continue, and retest after repair (RFC-0017 REQ-HEN-019, RFC-0005 REQ-HRN-044, D40ff-008). [example] [environment] | v0.1 |
| REQ-HOK-509 | Migration from `session-context` to `engineering-status` shall preserve `#202` milestone status in v0.0, verify native startup receipt and rollback on every target surface before retiring legacy status output from `session-context` in v0.1, and keep the prior route active if any surface regresses (RFC-0017 REQ-HEN-021, D2432-008, D40ff-008). [example] [environment] | v0.1 |

## Design

### Identity, ownership and target version

- **Artifact ID:** `art:hooks:engineering-status` (category `hooks`), linked to
  `docs/engineering/repo-inventory.json` via `inventoryRefs` (`REQ-HEN-015`).
- **Owner:** Repository harness maintainers (`tools/agent-hooks/`).
- **Source and shims:** Shared command at
  `tools/agent-hooks/src/engineering-status/index.ts`, hook metadata at
  `tools/agent-hooks/src/engineering-status/hook.json`, and generated shims
  `engineering-status-{cc,ag,cu,cd}.ts` under `tools/agent-hooks/src/shims/`.
- **Target version:** v0.0 delivers the `#202` offline milestone snapshot
  reader and startup line (`REQ-PRC-123`); v0.1 completes four-shim migration,
  optional overdue pin notice, and full native qualification across all four
  harnesses (`D2432-008`).

### Architecture and execution flow

Scheduled local maintenance writes the `gh issue list --json` snapshot to the
common Git directory (`git rev-parse --git-common-dir`, `#202`) so every
worktree shares one offline snapshot. At session start, the harness shim passes
`--harness <id>` and raw stdin JSON to the shared command
([RFC-0017 FIG-0017-09](../docs/engineering/rfcs/0017-harness-engineering-diagrams.md#fig-0017-09)).
The command resolves the common Git directory, checks snapshot presence, JSON
validity, and age against a 24-hour threshold, optionally inspects local pin
metadata, validates serialized output via
[RFC-0017 FIG-0017-11](../docs/engineering/rfcs/0017-harness-engineering-diagrams.md#fig-0017-11),
and emits a compact status payload.

See the preserved `PRC-103`/`PRC-123` flow in
[FIG-0034-01](../docs/engineering/rfcs/0034-hook-engineering-status-diagrams.md#fig-0034-01)
and the staleness and continuation decision flow in
[FIG-0034-02](../docs/engineering/rfcs/0034-hook-engineering-status-diagrams.md#fig-0034-02).

### Events and matching conditions

`engineering-status` binds only to session-start lifecycle events:

- **Claude Code:** `SessionStart` (no tool matcher; runs once on startup).
- **Antigravity:** `SessionStart` (registered via workspace `.agents/hooks.json`
  or managed plugin config; runs once on startup).
- **Cursor agent CLI 2.x:** native session-start hook event where supported;
  surfaces lacking startup injection declare a gap with `#202`'s planned manual
  refresh fallback (`REQ-HEN-005`).
- **Codex CLI and Codex Desktop:** `SessionStart` where supported by the
  qualified build; CLI and Desktop qualify separately (`REQ-HEN-020`).

### Native input and output contract

Following
[RFC-0017 FIG-0017-10](../docs/engineering/rfcs/0017-harness-engineering-diagrams.md#fig-0017-10):

- **Input:** Native `SessionStart` JSON on stdin. Required field: none (empty
  `{}` input remains valid for local probes). Optional fields and aliases:
  `cwd` (Claude Code, Antigravity, Codex), `workspacePaths[0]` (Antigravity),
  `workspace_roots[0]` (Cursor), `session_id` / `conversationId` (strings, used
  only for duplicate-suppression keys and stripped from logs).
- **Missing or malformed fields:** If stdin is empty, invalid JSON, or omits
  directory fields, fall back to `process.cwd()` for
  `git rev-parse --git-common-dir`, log a malformed-input diagnostic in the
  compliance record, and fail open with exit 0.
- **Normalization:** Resolve the candidate directory via `path.resolve`, locate
  the common Git directory without mutating repository state, and read
  `<git-common-dir>/viewsesh/issue-snapshot.json` (canonical path finalized by
  `#202`).
- **Output:** Native JSON stdout with exit status `0`. Claude Code receives
  `hookSpecificOutput.additionalContext` (`hookEventName: "SessionStart"`);
  Antigravity receives `{"injectSteps":[{"systemMessage":"<message>"}]}`
  (matching `tools/agent-hooks/src/agy-hook.ts`); Cursor and Codex receive
  their native startup-context JSON field or plain stdout line as specified in
  their Phase 9 harness RFCs (`RFC-0018` to `0020`, `RFC-0023`).
- **Empty-response semantics:** If the hook runs outside a viewsesh checkout
  (no matching repository root), emit `{}` and exit `0`.
- **Warning, error handling and completeness:** Every snapshot defect (missing,
  unreadable, corrupt JSON, or age > 24 h) emits a single-line diagnostic
  naming the defect or age plus the exact refresh command
  (`npm run maintenance:issues` or `#202`'s finalized script) and exits `0`.
  Pre-emission validation checks JSON structure and UTF-8 completeness before
  stdout write.
- **Harness-specific exceptions:** Cursor builds where startup stdout fails to
  reach the model (`rfcs/README.md` ruling item 2) remain `limited` until
  verified receipt passes; Codex CLI and Desktop record separate build evidence
  and Git object-format (`sha1`/`sha256`) results.

### Runtime, state, budgets and compliance

The hook runs as TypeScript on Node (`D7141-058`) across macOS (Apple silicon),
Windows 11, and Ubuntu LTS (`P4`), avoiding shell sub-invocations. It keeps no
persistent state of its own and opens the `#202` snapshot strictly read-only.
Evaluations measure latency against each harness's native `SessionStart`
timeout (`REQ-HEN-019`); formal latency and token budgets arrive in v0.2
(`Df9cf-062`). Compliance logs record `hookId`, `harness`, `surface`, `event`,
`snapshotState`, `validationOutcome`, and `durationMs`, omitting raw payloads,
emails, and home paths (`REQ-HRN-044`).

### Interactions, deployment and rollback

`engineering-status` runs in parallel with `required-context` (`RFC-0024`),
`dependency-check` (`RFC-0026`), and `session-attestation` (`RFC-0033`) on
`SessionStart` with zero shared mutable state and zero ordering assumptions.
`npm run agents:sync` generates shims and registrations. Because the hook is
advisory and fail-open, it activates directly once `#202` and native receipt
checks pass. If a harness surface regresses, revert that surface's registration
while keeping manual offline inspection available (`REQ-HEN-021`).

## Alternatives

- Keep milestone counts inside `session-context`: rejected (`D2432-007`); mixed
  status data with required reading and contributed to output truncation.
- Query `gh issue list` live at session start: rejected (`D7141-024`, `P4`);
  breaks offline startup and adds network latency and failure modes.
- Cache required repository documents alongside the issue snapshot: rejected
  (`D2432-004`, `D2432-007`); violates fresh-retrieval guarantees in `RFC-0024`.

## Security and privacy

The issue snapshot contains public GitHub issue titles and milestone labels
read from local disk; `engineering-status` treats snapshot JSON as untrusted
data, parsing only integer counts and milestone names without executing
embedded strings (`P10`). Zero network calls occur during hook execution
(`D7141-024`). Compliance logs redact home paths, raw stdin payloads, and
personal addresses (`P11`, `REQ-HRN-044`).

## Test plan

Verification cases for `RFC-0034` live in
[TC-0034-01](../docs/engineering/rfcs/0034-hook-engineering-status-test-plan.md#tc-0034-01)
(`D8326-010`).

## Unresolved questions

- **Snapshot path and command (`#202`):** Owner: `#202` owner. Suggest
  `<git-common-dir>/viewsesh/issue-snapshot.json` and
  `npm run maintenance:issues`.
- **Overdue pins source (`REQ-HOK-503`):** Owner: harness maintainers. Suggest
  reading `.github/tool-pins.json` with local maintenance metadata in v0.1.

## Supplements

- [Diagrams](../docs/engineering/rfcs/0034-hook-engineering-status-diagrams.md)
  (`FIG-0034-01`, `FIG-0034-02`): offline milestone counts flow and snapshot
  freshness, pin notice and pre-emission decision flow.
- [Test plan](../docs/engineering/rfcs/0034-hook-engineering-status-test-plan.md)
  (`TC-0034-01`): verification cases `TC-0034-01` to `TC-0034-10` for
  `REQ-HOK-500` to `509`.

## Sources

- S1. `rfcs/0015-agentic-development.md` (v1.9) at `0e75f277`, `REQ-PRC-103`
  (superseded) and `REQ-PRC-123` ("Work queue"), `#202` offline milestone
  snapshot contract.
- S2. `docs/engineering/357-baseline.md` at `29400c66`, hook allocation `0034`
  (`REQ-HOK-500`–`549`) and `session-context` truncation findings.
- S3. `rfcs/0017-harness-engineering.md` (v1.6) and
  `docs/engineering/rfcs/0017-harness-engineering-diagrams.md` at `0e75f277`,
  shared hook lifecycle, template (`FIG-0017-04`), native contract
  (`FIG-0017-10`), and validation pipeline (`FIG-0017-11`).
- S4. Private local session `2432` checkpoint (`L1835`–`L1857`, referenced in
  `docs/plans/357-rfc-consolidation.md`), supplying the `PRC-103` offline
  milestone counts ASCII flow preserved in `FIG-0034-01`.
