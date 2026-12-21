# RFC-0024: Hook — required-context

- Status: Proposed
- Created: 2026-12-21
- Authors: mission Mb34e-001-context-hooks for M8326-005-hook-specifications
  (Antigravity)
- Supersedes:
- Superseded by:

Versions:

- v1.0 (2026-12-21, mission Mb34e-001-context-hooks for
  M8326-005-hook-specifications) specifies the `required-context` hook contract
  across Claude Code, Cursor, Antigravity and Codex, defining `REQ-HOK-001`
  through `REQ-HOK-015` and moving ASCII figures to
  [0024-hook-required-context-diagrams.md](../docs/engineering/rfcs/0024-hook-required-context-diagrams.md)
  under `D8326-004`.

## Summary

This RFC specifies the required-context hook across Claude Code, Cursor,
Antigravity and Codex: repository, session and subagent reading lists,
lifecycle triggers, model-directed fresh retrieval, manifest fields,
pre-emission validation, truncation recovery and v0.0 migration.

## Motivation

### Intent

Equip every session and subagent on every supported harness to establish fresh,
complete, provenance-preserving project context at session start, after
compaction and at child start, replacing ad-hoc startup dumps and token-gated
acknowledgement loops (`P16`, `P22`, `P23`, `P24`).

### Problem and evidence

Existing startup hooks (`session-context.ts`, `subagent-context.ts` and
`codex-reading.ts`) combine unrelated concerns (attestation, dependency checks,
offline status and reading lists), truncate startup context at 14,700
characters or 60-line cutoffs, and in Codex rely on a paged acknowledgement
protocol that passed 93 continuation tokens while delivering only 3 visible
pages to the model (`#334`, `#342`, `Df9cf-035`). Compaction also drops prior
session and area context unless a private checkpoint restores references on
recovery (`D2432-004`, `Df9cf-053`).

### Use case

When a session starts, compacts or spawns a child agent, `required-context`
identifies the applicable reading-list manifests and injects concise native
instructions directing the model to retrieve fresh authoritative sources
directly via its own tools.

### Scope and exclusions

This RFC governs `required-context` alone (`RFC-0017 REQ-HEN-002`, `022`).
Area-specific guidance lives in [RFC-0025](0025-hook-area-context.md); startup
dependency checks move to `RFC-0026`; session attestation moves to `RFC-0033`;
offline milestone status moves to `RFC-0034`; shared hook standards, shim
generation and artifact registration live in
[RFC-0017](0017-harness-engineering.md).

## Requirements

This RFC defines `REQ-HOK-001` through `REQ-HOK-015` inside the `001`–`049`
range reserved in [rfcs/README.md](README.md#requirement-id-ranges), targeting
`v0.0` on all four harnesses (`D2432-008`). Failure conditions pair with
explicit recovery actions (`D40ff-008`).

| ID | Requirement (EARS) |
| ---- | -------------------- |
| REQ-HOK-001 | `required-context` shall combine three harness-independent reading scopes — repository (`tools/agent-hooks/src/required-context/context/repository.json`), session (initially empty and distinct from a missing required source) and subagent (inheriting repository, session and parent selections with recursive folder expansion) — without introducing a fourth ancestor scope or standalone resolver; if a required manifest is missing or unparsable, then the hook shall emit an actionable error naming the manifest path and directing the agent to pause affected work and request repair (D2432-004, Df9cf-052, Df9cf-053, D40ff-008). [example] |
| REQ-HOK-002 | `required-context` shall trigger only on session start, post-compaction recovery and actual child start, and shall omit retrieval instructions on parent delegation tool calls, pre-compaction hooks, ordinary tool calls and repository revision changes alone; if a native event outside these three lifecycle transitions invokes the hook, then the handler shall return a native empty allow response without emitting reading instructions (D2432-004, Df9cf-054, D40ff-008). [example] |
| REQ-HOK-003 | On each qualifying trigger, `required-context` shall emit concise native instructions referencing applicable reading-list JSON locations and directing the model to retrieve fresh authoritative sources directly even when selections are unchanged — omitting full contents of large or unbounded files (such as RFCs, full or failing `docs/features.json` lists, or large logs) from hook stdout (`D8326-009`) while keeping failing features (`docs/features.json`), context profiles (`docs/engineering/context-profiles.md`), role routing and the full latest progress entry (`docs/progress.md`) reachable via concise pointers/counts without a 60-line cutoff or arbitrary child character cap; if a referenced list path cannot be resolved or stdout injects a large file body directly, then the hook or test shall fail pre-emission validation and direct repair (Df9cf-053, Df9cf-056, D8326-009, D40ff-008; replaces `REQ-HRN-255`, `279`, `290`, `291`). [example] |
| REQ-HOK-004 | Each reading-list manifest shall validate against `tools/agent-hooks/src/schemas/reading-list.schema.json` and declare per-item `identity`, `source`, `type`, extensible `selection` (full bodies, headings, frontmatter, JSON fields, line ranges, tags, PR/issue/review/turn fields or approved queries), `retrieval`, `provenance`, `authority`, `purpose` and `treatment` (`follow`, `understand`, `retain understanding`, `reference`, `evaluate`, `reconcile`, `preserve verbatim` or `treat as data`) while omitting checksums, byte counts and per-item cache or failure switches; if a manifest fails schema validation, then the validator shall fail naming the file, item identity and offending field (Df9cf-047, D40ff-008). [example] |
| REQ-HOK-005 | All instructional text emitted by `required-context` shall use plain, positive prose (`D7141-125`), preserve each source's true authority and retain access to recovery procedures; if `npm run lint:instructions` detects booster words or negated openings in `instructions.md`, then the check shall fail naming the file and line for immediate rewrite (REQ-HRN-056, D7141-125, D40ff-008). [example] |
| REQ-HOK-006 | `required-context` instructions shall direct every agent to report any truncated read and immediately recover missing ranges in smaller reads from the source, and to pause affected work whenever an ambiguous selection, conflict, error, warning or context-capacity overflow occurs, reporting the affected item, operation, consequence, recommended resolution and awaiting user direction; if an evaluation trial shows silent omission of a cut or unescalated conflict, then qualification shall fail and require instruction repair and retest (D2432-003, Df9cf-054, D40ff-008). [example] |
| REQ-HOK-007 | Once `required-context` is qualified on a surface, the repository shall retire ordinary-call reading acknowledgement vetoes (such as `codex-reading.ts` blocking ordinary shell commands) while keeping `credential-guard` (`RFC-0027`), `corpus-guard` (`RFC-0028`) and `test-first` (`RFC-0029`) protections active; if retiring a reading veto weakens any credential, corpus or test-first guard, then migration shall halt and restore the prior verified state (D2432-004, D2432-008, D40ff-008). [example] |
| REQ-HOK-008 | When a harness exposes a pre-compaction event (`PreCompact` or equivalent), `required-context` shall persist a checkout-local, data-only checkpoint capturing the session reading list and active area references (`RFC-0025`) without emitting retrieval instructions, and on post-compaction recovery shall include those preserved references for fresh retrieval; if checkpoint persistence fails due to read-only storage or I/O error, then the hook shall log a sanitized warning and emit manual-recovery guidance naming the missing checkpoint (D2432-004, Df9cf-053, D40ff-008). [example] |
| REQ-HOK-009 | The `required-context` input handler shall parse each harness's native stdin JSON fields and aliases (`conversationId`/`rootConversationId`, `session_id`/`agent_id`, `workspace_roots`/`cwd`, `source`/`hook_event_name`), suppress duplicate delivery on overlapping hook registrations (`REQ-HRN-025`), detect Antigravity child sessions when `conversationId` differs from `rootConversationId`, and handle missing or malformed fields without crashing; if malformed JSON arrives, then the hook shall log a sanitized diagnostic and emit safe manual-recovery guidance (D2432-006, Df9cf-039, D40ff-008; replaces `REQ-HRN-026`, `287`). [example] |
| REQ-HOK-010 | `required-context` shall deliver its validated instructions through each harness's strongest native context channel — Claude Code `hookSpecificOutput.additionalContext`, Antigravity `injectSteps` `systemMessage`, Cursor `additional_context` (recording `D65ce-053` `#219` SHA-256 and `subagentStart` limits as compensating controls until fixed) and Codex CLI and Desktop `additionalContext` distinct from Codex warning output — returning exit 0 on recoverable internal errors (`REQ-HRN-274`); if a native channel rejects the emitted JSON shape or drops the payload, then surface qualification shall fail naming the harness, build and rejected field (D2432-006, Df9cf-056, D65ce-053, D40ff-008). [example] [environment] |
| REQ-HOK-011 | Before writing stdout, `required-context` shall run the five-step pre-emission validation pipeline (`RFC-0017 REQ-HEN-018`) checking instruction text, list references, serialized native JSON and complete byte output without split Unicode sequences; if validation detects a broken reference, malformed JSON or any truncation — even on exit 0 — then the hook shall withhold invalid emission, qualification shall fail and the owner shall repair the delivery path and repeat the trial (D2432-007, Df9cf-057, D40ff-008). [property] [environment] |
| REQ-HOK-012 | Every `required-context` execution shall emit a structured compliance log record (`RFC-0017 REQ-HEN-019`) stripping raw stdin payloads, email addresses and home directory paths (`REQ-HRN-044`), and evaluation runs shall measure execution time against each harness's native timeout; if a timeout occurs on any surface, then the runner shall report the surface, fall back to manual recovery instructions and retest after repair (Df9cf-038, Df9cf-062, D40ff-008). [example] [environment] |
| REQ-HOK-013 | `required-context` shall live in `tools/agent-hooks/src/required-context/` with four thin generated shims (`required-context-cc.ts`, `required-context-ag.ts`, `required-context-cu.ts`, `required-context-cd.ts`) passing `--harness <id>`, and shall pass concurrent-execution tests alongside sibling hooks without assuming relative execution order on macOS, Windows 11 and Ubuntu LTS; if a shim drifts or fails a platform or concurrency test, then `npm run check` shall fail naming the shim and platform (D7141-058, D2432-006, RFC-0017 REQ-HEN-016, D40ff-008). [example] [environment] |
| REQ-HOK-014 | Operational qualification of `required-context` (`#334`, `#342`) shall grade retrieval, integrity, delivery, receipt, self-report, comprehension and behavioral application separately (`Df9cf-035`) across four distinguishing proof cases: complete fresh selection at receiver, withheld middle section detection, corrected post-compaction read and the 93-acknowledged versus 3-visible-page negative control; if an agent claims full coverage when content is withheld or truncated, then qualification shall fail naming the stage and surface (Df9cf-035, D2432-007, D40ff-008). [example] [environment] |
| REQ-HOK-015 | Migration from `session-context.ts`, `subagent-context.ts` and `codex-reading.ts` to `required-context` shall deliver verified v0.0 coverage and rollback routes on all four harnesses while preserving separate ownership of `dependency-check` (`RFC-0026`), `session-attestation` (`RFC-0033`) and `engineering-status` (`RFC-0034`); if migration regresses any startup or subagent obligation, then the owner shall restore the verified prior route and retest before retiring legacy files (D2432-008, Df9cf-062, RFC-0017 REQ-HEN-021, D40ff-008). [example] [environment] |

## Design

### Hook identity and ownership

- Hook ID: `required-context` (`art:hooks:required-context` in
  `agents/harness-artifacts.json`)
- Canonical source: `tools/agent-hooks/src/required-context/` (`index.ts`,
  `hook.json`, `instructions.md`, `context/repository.json`)
- Generated shims: `tools/agent-hooks/src/shims/required-context-{cc,ag,cu,cd}.ts`
- Target version: `v0.0` across Claude Code, Cursor, Antigravity and Codex
  (`D2432-008`, `Df9cf-062`)
- Owner: Harness engineering (`tools/agent-hooks/`).

### Architecture

`required-context` follows the shared hook architecture in
[RFC-0017](0017-harness-engineering.md#hook-commands-and-shims) (`FIG-0017-06`
to `FIG-0017-09`). Three harness-independent reading scopes combine into
effective required reading
([FIG-0024-01](../docs/engineering/rfcs/0024-hook-required-context-diagrams.md#fig-0024-01)):

1. **Repository list:** tracked JSON at
   `tools/agent-hooks/src/required-context/context/repository.json` listing
   canonical repo guides, principles, decisions, RFC index/summary, failing
   features, context profiles and latest progress entry.
2. **Session list:** checkout-local JSON under
   `.scratch/session-<id>/reading-list.json`, initially empty at session start
   and extended with session-scoped items or promoted areas (`RFC-0025`).
3. **Subagent list:** child-scoped JSON inheriting repository, session and
   parent selections with recursive folder expansion.

Rather than running an external resolver or injecting truncated dumps, the hook
validates list paths and emits short native instructions pointing the model at
the applicable JSON files so the model executes fresh tool calls
([FIG-0024-02](../docs/engineering/rfcs/0024-hook-required-context-diagrams.md#fig-0024-02),
[FIG-0024-04](../docs/engineering/rfcs/0024-hook-required-context-diagrams.md#fig-0024-04)).
Ambiguities, conflicts, errors or warnings trigger the escalation branch
([FIG-0024-03](../docs/engineering/rfcs/0024-hook-required-context-diagrams.md#fig-0024-03));
pre-emission validation gates stdout
([FIG-0024-05](../docs/engineering/rfcs/0024-hook-required-context-diagrams.md#fig-0024-05)).

### Events and matching conditions

| Lifecycle transition | Fires? | Hook action |
| --- | --- | --- |
| Session start (`startup`, `resume`) | Yes | Emit repository + session list instructions |
| Post-compaction (`compact`, `PostCompact`) | Yes | Restore checkpointed session + active area refs for fresh retrieval |
| Actual child start (`SubagentStart` or child `SessionStart`) | Yes | Emit repository + session + child inherited list instructions |
| Pre-compaction (`PreCompact`) | Checkpoint only | Persist data-only checkpoint; emit empty allow response |
| Parent delegation call (`PreToolUse` on `Agent`/`invoke_subagent`) | No | Handled outside `required-context` |
| Ordinary tool calls or git revision changes alone | No | Native empty allow response; no acknowledgement veto |

### Input and output contract

Following `RFC-0017` `FIG-0017-10`, `required-context` owns its native contract:

- **Input:** Accepts native stdin JSON per harness. Required conceptual inputs:
  event name (`hook_event_name` / `hookEventName`), working directory (`cwd` /
  `workspace_roots[0]` / `workspaceRoot` / env fallback) and session identity
  (`session_id` / `conversationId` / `conversation_id` / `sessionId`). Optional
  fields: `rootConversationId`, `agent_id`, `agent_type`, `source` (`startup`,
  `resume`, `compact`). Missing optional fields fall back safely; malformed
  JSON logs a sanitized diagnostic and emits manual-recovery text rather than
  crashing (`REQ-HOK-009`).
- **Output:** Emits UTF-8 JSON on stdout after five-step pre-emission
  validation (`REQ-HOK-011`) and exits `0` on success or recoverable internal
  error (`REQ-HRN-274`). Empty-response semantics apply to non-qualifying
  events and duplicate registrations (`REQ-HRN-025`). Warnings and errors carry
  item, operation, consequence, recommended action and pause instruction
  (`REQ-HOK-006`).
- **Harness-specific exceptions:**
  - *Claude Code:* Emits
    `{"hookSpecificOutput":{"hookEventName":"<event>","additionalContext":"..."}}`
    on `SessionStart` and `SubagentStart`; returns `{}` when `cursor_version`
    is present (`REQ-HRN-025`).
  - *Antigravity:* Emits `{"injectSteps":[{"systemMessage":"<message>"}]}`
    (matching `tools/agent-hooks/src/agy-hook.ts`) on `SessionStart`;
    identifies child sessions via `conversationId !== rootConversationId`
    (`session-context.ts` parity).
  - *Cursor:* Emits `{"additional_context":"..."}` on `sessionStart`; records
    the `D65ce-053` `#219` `cursor_hook_entries` SHA-256 verification gap and
    `subagentStart` delivery limit as explicit compensating controls until
    upstream builds support full child context injection.
  - *Codex CLI and Codex Desktop:* Emits `{"additionalContext":"..."}` on
    `SessionStart` (`startup`/`compact`) and `SubagentStart`, keeping guidance
    separate from Codex warning channels (`RFC-0023`). `PreCompact` writes the
    local checkpoint and returns `{}`; `PostCompact` binds directly once
    exposed by the active Codex build. Both surfaces qualify separately.

### State and persistence

`required-context` runs as TypeScript under Node 26 (`D7141-058`). Persistent
state stays checkout-local under `.scratch/session-<id>/` (`reading-list.json`
and `compaction-checkpoint.json`), using atomic temp-file renames and directory
mode `0o700`. Checkpoints hold data only (active session list entries and
active `RFC-0025` area IDs) and omit raw source text or acknowledgement tokens.

### Acceptable behaviour and failure recovery

Acceptable behavior delivers complete, validated list references and plain
positive instructions (`REQ-HOK-005`) while leaving final reading, comprehension
and escalation to the model. On truncated model tool reads, any agent reports
the cut and recovers missing ranges in smaller reads (`D2432-003`). On missing
manifests, context-window overflow, conflicts or warnings, affected work pauses
until user direction resolves the block (`REQ-HOK-006`).

Formal per-hook latency and context budgets target `v0.2` from measured
evaluation data (`Df9cf-062`); in `v0.0`–`v0.1`, evaluations compare execution
time against each harness's native timeout and emit structured compliance logs
per `RFC-0017 REQ-HEN-019` (`REQ-HOK-012`).

### Harness integrations

#### Claude Code

Binds `required-context-cc.ts` to `SessionStart` (`startup`, `resume`,
`compact`), `PreCompact` (checkpoint only) and `SubagentStart` in
`.claude/settings.json`.

#### Antigravity

Binds `required-context-ag.ts` to `SessionStart` in `.agents/hooks.json`
(handling both top-level and child sessions via `rootConversationId`), with
`PreInvocation` available if a build lacks `SessionStart` injection on compact
recovery.

#### Cursor

Binds `required-context-cu.ts` to `sessionStart` in `.cursor/hooks.json` via
`additional_context`. Tracks `#219` (`D65ce-053`) and `subagentStart` limits in
`agents/harnesses/cursor.json` with manual subagent prompt verification as the
compensating control.

#### Codex

Binds `required-context-cd.ts` to `SessionStart`, `PreCompact`, `PostCompact`
(when supported) and `SubagentStart` in `.codex/hooks.json` (`RFC-0023`),
retiring `codex-reading.ts` ordinary-call vetoes once qualified (`REQ-HOK-007`).

### Platform compatibility and interactions

Runs identically on macOS (Apple silicon), Windows 11 and Ubuntu LTS (`P4`,
`REQ-HOK-013`), normalizing path separators and line endings. Executes
concurrently alongside `dependency-check` (`RFC-0026`), `session-attestation`
(`RFC-0033`), `engineering-status` (`RFC-0034`) and `area-context` (`RFC-0025`)
without relying on hook ordering (`D2432-006`).

### Deployment, migration and rollback

`npm run agents:sync` generates shims and native registrations (`RFC-0017`).
Migration proceeds in v0.0 per `REQ-HOK-015`: land `required-context` alongside
existing `session-context.ts`, `subagent-context.ts` and `codex-reading.ts`,
qualify all four harnesses across all seven stages (`Df9cf-035`), verify
rollback restores the prior hook bindings cleanly, and retire legacy reading
paths only after sibling hooks (`RFC-0026`, `RFC-0033`, `RFC-0034`) assume
their separated responsibilities.

## Alternatives

- Keep a standalone reading resolver and fourth ancestor scope: withdrawn
  (`D2432-004`); adds drift between resolved copies and authoritative sources.
- Retain paged token acknowledgement vetoes (`codex-reading.ts`): rejected
  (`#334`, `#342`); token receipts proved receipt of continuation tokens while
  hiding 90 missing pages from the model.
- Inline full startup reports up to 15,000 characters (`session-context.ts`):
  rejected (`Df9cf-053`); 60-line and character cutoffs silently dropped active
  progress entries and failed compaction recovery.

## Security and privacy

Reading lists and checkpoints contain repository paths and structured metadata
only; transcript text remains hostile data (`P10`) and is explicitly marked
`treat as data` when referenced. Compliance logs strip raw stdin payloads,
email addresses and home paths (`REQ-HOK-012`, `P11`). Local `.scratch` files
stay gitignored and outside public tracked history.

## Test plan

Tests live under `tools/agent-hooks/test/` and run across macOS, Windows 11 and
Ubuntu LTS, covering deterministic units, negative controls, property mutants,
integrations, native binary trials, behavioral evaluations, timeout
measurements, compliance logging and regression suites:

| Requirement | Layer and cases |
| --- | --- |
| REQ-HOK-001 | Deterministic/unit: merges repository, empty session and child lists; recursive folder expansion; missing required manifest returns actionable pause error |
| REQ-HOK-002 | Deterministic/unit: fires on session start, post-compaction and child start; returns empty allow on parent delegation, pre-compaction emission, ordinary calls and revision-only changes |
| REQ-HOK-003 | Integration: verifies failing features, context profiles, role routing and full latest progress entry remain reachable without 60-line or character cutoffs |
| REQ-HOK-004 | Deterministic/schema: validates `reading-list.schema.json` required fields and extensible selectors; rejects checksums, byte counts or per-item cache switches |
| REQ-HOK-005 | Regression/lint: `npm run lint:instructions` passes on `instructions.md`; rejects booster words and negated openings |
| REQ-HOK-006 | Behavioral: model reports truncated read and recovers via smaller ranges; pauses with item/consequence/recommendation on conflict or overflow |
| REQ-HOK-007 | Regression/integration: retiring ordinary-call reading veto preserves `credential-guard`, `corpus-guard` and `test-first` denials |
| REQ-HOK-008 | Integration: `PreCompact` writes data-only checkpoint including active `RFC-0025` areas; post-compaction restores references; read-only `.scratch` emits manual recovery |
| REQ-HOK-009 | Conformance: native field aliases, Antigravity `rootConversationId` child detection, duplicate suppression (`REQ-HRN-025`) and malformed JSON recovery |
| REQ-HOK-010 | Conformance/env: native JSON output on Claude Code, Antigravity `injectSteps`, Cursor `additional_context` (with `#219` gap record) and Codex CLI/Desktop `additionalContext`; exit-0 error handling |
| REQ-HOK-011 | Property/env: exact boundaries, overflow, partial JSON, missing middle/end, split Unicode and exit-0 silent-loss mutants rejected; live truncation fails qualification |
| REQ-HOK-012 | Integration/env: compliance log schema check stripping payloads/emails/home paths; simulated and real native timeout triggers fallback and passes retest |
| REQ-HOK-013 | Integration/env: golden shim parity (`-cc`/`-ag`/`-cu`/`-cd`), concurrent execution with sibling hooks in both orders on macOS, Windows 11 and Ubuntu LTS |
| REQ-HOK-014 | Behavioral/negative (`FIG-0024-06`): complete fresh selection at receiver, withheld middle section, corrected post-compaction read, and 93-ack vs 3-page negative control grading all seven `Df9cf-035` stages separately |
| REQ-HOK-015 | Integration/env: v0.0 rollout on all four harnesses, rollback restoration of legacy hooks, and non-interference with `RFC-0026`/`0033`/`0034` |

## Unresolved questions

- **Codex `PostCompact` native event availability:** Owner: Phase 9 (`RFC-0023`)
  harness maintainer. Suggest binding both `SessionStart` (`source: "compact"`)
  and `PostCompact` in `required-context-cd.ts` once the active Codex build's
  event name is confirmed.
- **Cursor `subagentStart` context injection:** Owner: Phase 9 (`RFC-0019`)
  harness maintainer. Suggest retaining manual subagent prompt verification as
  the documented compensating control until a Cursor release supports
  `additional_context` on `subagentStart` (`#219`).

## Sources

- S1. `rfcs/0017-harness-engineering.md` (v1.6), shared hook lifecycle,
  template (`FIG-0017-04`), I/O contract (`FIG-0017-10`) and validation.
- S2. Private local session `2432` handoff checkpoint
  (`357-rfc-consolidation-handoff-2432.md`, `L515`–`L625`, `L1204`–`L1346`,
  `L1797`–`L1835`; see `docs/plans/357-rfc-consolidation.md`), supplying
  `required-context` decisions, replaced `RFC-0005` rows and ASCII figures.
- S3. `tools/agent-hooks/src/session-context.ts`, `subagent-context.ts` and
  `codex-reading.ts`, baseline implementation evidence for migration.
