# RFC-0025: Hook — area-context

- Status: Proposed
- Created: 2026-12-21
- Authors: mission Mb34e-001-context-hooks for M8326-005-hook-specifications
  (Antigravity)
- Supersedes:
- Superseded by:

Versions:

- v1.0 (2026-12-21, mission Mb34e-001-context-hooks for
  M8326-005-hook-specifications) specifies the `area-context` hook contract
  across Claude Code, Cursor, Antigravity and Codex, defining `REQ-HOK-050`
  through `REQ-HOK-063` and moving ASCII figures to
  [0025-hook-area-context-diagrams.md](../docs/engineering/rfcs/0025-hook-area-context-diagrams.md)
  under `D8326-004`.

## Summary

This RFC specifies the area-context hook across Claude Code, Cursor,
Antigravity and Codex: co-located JSON and Markdown definitions for fourteen
areas plus Markdown, operation and static shell matching, assignment
activation, late-guidance reporting and verified v0.0 migration.

## Motivation

### Intent

Deliver path-scoped engineering invariants, source references and directory
guides (`**/AGENTS.md`) on the first relevant operation across all four
supported harnesses, replacing static harness-specific `area-rules` files once
every consumer migrates safely (`P16`, `P22`, `P23`, `P24`).

### Problem and evidence

Today, path-scoped area rules (`agents/rules/*.md`) rely on harness-specific
static frontmatter loading that varies across Claude Code, Cursor, Antigravity
and Codex (`codex-context.ts`). Consumer analysis across all fourteen domain
areas plus Markdown cataloged 82 invariants and 62 path patterns, exposed
ambiguous duplicate headings (two `"Adapter upgrades"` sections in `RFC-0002`),
and showed that static rules miss shell operands, move/copy destinations and
post-compaction area restoration (`Df9cf-041`, `D2432-005`).

### Use case

When an agent first reads, edits, patches, moves, copies, searches or inspects
files via shell commands inside a governed area, `area-context` matches the
affected areas and injects concise guidance pointing to the area's Markdown
prose and authoritative RFC/decision selectors while recording the active area
for compaction recovery.

### Scope and exclusions

This RFC governs `area-context` alone (`RFC-0017 REQ-HEN-002`, `022`).
Session, repository and subagent startup/compaction reading lives in
[RFC-0024](0024-hook-required-context.md); credential protection lives in
`RFC-0027`; corpus protection lives in `RFC-0028`; shared hook standards,
artifact registration and shim generation live in
[RFC-0017](0017-harness-engineering.md).

## Requirements

This RFC defines `REQ-HOK-050` through `REQ-HOK-063` inside the `050`–`099`
range reserved in [rfcs/README.md](README.md#requirement-id-ranges), targeting
`v0.0` on all four harnesses (`D2432-008`). Failure conditions pair with
explicit recovery actions (`D40ff-008`).

| ID | Requirement (EARS) |
| ---- | -------------------- |
| REQ-HOK-050 | `area-context` shall define co-located `<area>.json` (paths, globs, parent-qualified selectors, invariant IDs, checks and source references) and `<area>.md` (prose and judgment) under `tools/agent-hooks/src/area-context/context/` covering all fourteen domain areas (`app-security`, `build`, `cli`, `exports`, `files-logging`, `harness`, `ingest`, `provenance`, `rfcs`, `search`, `store`, `tests`, `ui`, `updates`) plus `markdown`, preserving all migrated invariants and patterns; if a definition pair is incomplete or violates `area-context.schema.json`, then validation shall fail naming the area and missing file or field (Df9cf-041, D40ff-008). [example] |
| REQ-HOK-051 | Every section selector in `<area>.json` shall use parent-qualified heading paths whenever a target document contains duplicate heading titles (such as both `"Adapter upgrades"` headings in `RFC-0002`), resolving to exactly one section in the referenced file; if a selector matches zero or multiple headings, then `npm run check` shall fail naming the area, target file and ambiguous selector (Df9cf-041, D40ff-008). [example] |
| REQ-HOK-052 | `area-context` shall match repository-relative targets across native file reads, writes, edits, multi-file patches, scoped searches and both source and destination paths of file moves and copies, rejecting symlink escapes and `.git` paths (`codex-context.ts` safety); if either end of a move or copy enters a governed area, then the hook shall activate every matched area for that operation (Df9cf-041, D40ff-008). [example] |
| REQ-HOK-053 | For shell tool events, `area-context` shall inspect command operands and I/O redirections statically without executing the inspected command or any subshell, and when a target path is dynamic or opaque (shell variables, command substitutions or computed globs), shall emit a structured limitation notice naming the opaque operand and allow the command under existing guards; if shell inspection attempts command execution or silently ignores an opaque operand, then tests shall fail naming the input case (Df9cf-041, D40ff-008). [property] |
| REQ-HOK-054 | On first relevant access to a matched area or directory holding a tracked `**/AGENTS.md` guide, `area-context` shall emit plain, positive instructions (`D7141-125`) with concise pointers directing fresh on-demand retrieval of the area's `<area>.md`, applicable `**/AGENTS.md` and authoritative RFC, principle and decision selectors rather than injecting full RFC bodies or other large/unbounded files into hook output (`D8326-009`); if `npm run lint:instructions` detects booster words or negated openings in `instructions.md` or `<area>.md`, or a test observes injected large file bodies, then the check shall fail naming the file and defect (Df9cf-041, D7141-125, D8326-009, D40ff-008). [example] |
| REQ-HOK-055 | Activated areas shall bind to the current assignment lifetime, support explicit optional promotion into the session reading list, and record active area IDs in the checkout-local session state so `required-context` (`RFC-0024`) restores them for fresh retrieval after compaction; if active area recording fails, then the hook shall log a sanitized warning and include a manual post-compaction reminder in its output (Df9cf-041, D40ff-008). [example] |
| REQ-HOK-056 | `area-context` shall suppress duplicate delivery of an already-active area (`REQ-HRN-025`) only while the current session context generation and repository revision remain unchanged, clearing suppression after compaction or when `<area>.json`, `<area>.md` or `**/AGENTS.md` changes; if a repeat access within an unchanged generation re-injects identical guidance or a post-compaction access stays suppressed, then tests shall fail naming the state transition (REQ-HRN-025, Df9cf-041, D40ff-008). [example] |
| REQ-HOK-057 | When area guidance arrives late (such as after a first write or on a surface lacking pre-tool context injection), `area-context` shall allow the operation to continue under existing protections without denying the tool call or forcing a retry solely for late guidance, shall record and report the timing gap and shall assign a retest; if a hook denies an otherwise valid edit solely because area guidance arrived late, then conformance tests shall fail naming the surface and event (D2432-005, D40ff-008). [example] [environment] |
| REQ-HOK-058 | `area-context` shall implement per-hook native input and output handling across Claude Code, Antigravity, Cursor, Codex CLI and Codex Desktop — normalizing tool names and path fields, preserving Antigravity original tool results, queueing pending context for `PreInvocation` when a surface lacks `PreToolUse` injection, and exiting 0 on recoverable internal errors (`REQ-HRN-274`); if malformed native input crashes the hook or drops an original result, then conformance tests shall fail naming the harness and field (D2432-006, Df9cf-039, Df9cf-056, D40ff-008). [example] [environment] |
| REQ-HOK-059 | Before writing stdout, `area-context` shall run the five-step pre-emission validation pipeline (`RFC-0017 REQ-HEN-018`) verifying area selectors, `<area>.md` references, serialized native JSON and complete byte output without split Unicode sequences; if validation detects an invalid selector, broken reference or truncated stdout — even on exit 0 — then the hook shall withhold invalid emission and fail qualification until repaired and retested (D2432-007, Df9cf-057, D40ff-008). [property] [environment] |
| REQ-HOK-060 | Every `area-context` execution shall emit a structured compliance log record (`RFC-0017 REQ-HEN-019`) omitting raw stdin payloads, email addresses and home directory paths (`REQ-HRN-044`), and evaluations shall measure duration against each harness's native timeout; if a timeout occurs, then the runner shall report the hook and surface, apply non-blocking late-guidance reporting and retest after repair (Df9cf-038, Df9cf-062, D40ff-008). [example] [environment] |
| REQ-HOK-061 | `area-context` shall live in `tools/agent-hooks/src/area-context/` with four thin generated shims (`area-context-cc.ts`, `area-context-ag.ts`, `area-context-cu.ts`, `area-context-cd.ts`) passing `--harness <id>`, and shall pass concurrent-execution tests alongside enforcement hooks (`credential-guard`, `corpus-guard`, `test-first`) without assuming execution order on macOS, Windows 11 and Ubuntu LTS; if a shim drifts or loses a concurrent deny decision, then `npm run check` shall fail naming the shim and test (D7141-058, D2432-006, RFC-0017 REQ-HEN-016, D40ff-008). [example] [environment] |
| REQ-HOK-062 | Static `area-rules` files and generation paths shall remain active until every consumer (`REVIEW.md`, `rule-checks.md`, `agents:sync`, evaluator invariant loader, context profiles, base reviews, traceability, instruction lint, ownership, risk tiers and workflow triggers) migrates to `area-context`, an independent baseline check confirms zero lost invariants across all 15 areas (82 invariants, 62 patterns), and rollback restores static `area-rules` cleanly on regression; if any consumer remains unmigrated or any invariant disappears, then retirement shall block naming the consumer or invariant ID (D2432-008, Df9cf-041, RFC-0017 REQ-HEN-021, D40ff-008). [example] [environment] |
| REQ-HOK-063 | Operational qualification of `area-context` in `v0.0` shall pass five distinguishing proof cases across all four harnesses: first relevant access activation, duplicate suppression within valid generation and revision, both ends of move/copy activation, opaque shell target limitation notice without execution, and late-guidance reporting and retest without forced retry; if any case fails on a target surface, then qualification shall remain `limited` or `failed` with a named compensating control and retest (D2432-005, D2432-008, Df9cf-035, D40ff-008). [example] [environment] |

## Design

### Hook identity and ownership

- Hook ID: `area-context` (`art:hooks:area-context` in
  `agents/harness-artifacts.json`)
- Canonical source: `tools/agent-hooks/src/area-context/` (`index.ts`,
  `hook.json`, `instructions.md`, `context/<area>.{json,md}`)
- Generated shims: `tools/agent-hooks/src/shims/area-context-{cc,ag,cu,cd}.ts`
- Target version: `v0.0` for `area-context` on all four supported harnesses
  (`D2432-008`, `Df9cf-062`)
- Owner: Harness engineering (`tools/agent-hooks/`).

### Architecture

`area-context` follows the shared hook architecture in
[RFC-0017](0017-harness-engineering.md#hook-commands-and-shims) (`FIG-0017-06`
to `FIG-0017-09`). Each of the fourteen domain areas plus `markdown` pairs two
co-located files under `tools/agent-hooks/src/area-context/context/`:

- `<area>.json`: machine-checked globs, parent-qualified RFC section selectors
  (e.g. `RFC-0002 > Requirements > Adapter upgrades` vs
  `RFC-0002 > Design > Adapter upgrades`), invariant IDs, check references,
  decision IDs and principle IDs
  ([FIG-0025-01](../docs/engineering/rfcs/0025-hook-area-context-diagrams.md#fig-0025-01)).
- `<area>.md`: concise plain-positive prose and judgment guidance for the area.

Active areas bind to the current assignment and record their IDs in
checkout-local session state so compaction restores them through
`required-context` (`RFC-0024`;
[FIG-0025-02](../docs/engineering/rfcs/0025-hook-area-context-diagrams.md#fig-0025-02)).
Operation matching, static shell inspection, duplicate suppression and
late-guidance branching follow
[FIG-0025-03](../docs/engineering/rfcs/0025-hook-area-context-diagrams.md#fig-0025-03).

### Events and matching conditions

| Operation family | Native sources inspected | Activation behavior |
| --- | --- | --- |
| File reads, writes, edits | Target file path (`file_path`, `path`, `TargetFile`, `Path`) | Match area globs and ancestor `**/AGENTS.md` |
| Multi-file patches | Every patched path header in patch payload | Activate union of matched areas |
| Moves and copies | Both source and destination paths | Activate areas matching either end (`REQ-HOK-052`) |
| Scoped searches | Explicit search root or path filter | Activate areas under scoped path |
| Shell commands | Static AST/token scan of operands and redirections | Match literal paths; report opaque targets without executing (`REQ-HOK-053`) |

### Input and output contract

Following `RFC-0017` `FIG-0017-10`, `area-context` owns its native contract:

- **Input:** Parses harness-native tool events (`PreToolUse`, `PostToolUse`,
  `PreInvocation` where queued) extracting `tool_name`/`toolCall.name`, tool
  arguments (`tool_input`/`toolCall.args`), `cwd`/`workspace_roots[0]` and
  session ID. Normalizes Windows backslashes to POSIX paths before glob
  matching, rejecting path traversal, symlinks and `.git` internals
  (`codex-context.ts` `localFile` semantics). Missing or malformed inputs log a
  sanitized diagnostic and return a safe native allow response (`REQ-HOK-058`).
- **Output:** Runs five-step pre-emission validation (`REQ-HOK-059`) and emits
  UTF-8 JSON on stdout with exit `0` (`REQ-HRN-274`). Empty allow responses
  apply when no governed area matches or when an area is already active in the
  current generation and revision (`REQ-HOK-056`).
- **Harness-specific exceptions:**
  - *Claude Code:* Emits `hookSpecificOutput.additionalContext` on `PreToolUse`
    for matched operations; returns `{}` when suppressed or when
    `cursor_version` is present.
  - *Antigravity:* Because Antigravity `PreToolUse` supports allow/deny without
    context injection, `area-context-ag.ts` queues matched area guidance to
    checkout-local `.pending-context.jsonl` and drains it via
    `PreInvocation` `injectSteps` `systemMessage`, applying `D2432-005`
    late-guidance reporting if a first write completes before drain.
  - *Cursor:* Emits `additional_context` where supported on pre-tool events,
    recording surface limits and applying `D2432-005` late-guidance reporting
    when guidance arrives post-tool.
  - *Codex CLI and Codex Desktop:* Emits `additionalContext` on `PreToolUse`
    (`Bash`, file and patch tools) replacing static `codex-context.ts` body
    inlining with validated guidance references; qualifies CLI and Desktop
    separately (`RFC-0023`).

### State and persistence

`area-context` runs as TypeScript under Node 26 (`D7141-058`). Assignment
activation state persists in checkout-local `.scratch/session-<id>/areas.json`
keyed by `{ areaId, contextGeneration, headRevision, promotedToSession }`.
Promotion to the session reading list is explicit; compaction increments
`contextGeneration`, clearing suppression so `required-context` restores fresh
area retrieval (`REQ-HOK-055`, `REQ-HOK-056`).

### Acceptable behaviour and failure recovery

On first relevant access, `area-context` delivers concise guidance and
authoritative selectors without blocking valid work. When guidance arrives late
(`D2432-005`), existing protections (`credential-guard`, `corpus-guard`,
`test-first`) continue governing the action, the timing gap is logged and
reported, and a retest is assigned rather than denying or forcing a retry
solely for late guidance (`REQ-HOK-057`).

Formal latency and context budgets target `v0.2` (`Df9cf-062`); `v0.0`–`v0.1`
evaluations record execution duration against native timeouts and emit
sanitized compliance logs per `RFC-0017 REQ-HEN-019` (`REQ-HOK-060`).

### Harness integrations

#### Claude Code

Binds `area-context-cc.ts` to `PreToolUse` across file, patch, search and shell
tools in `.claude/settings.json`.

#### Antigravity

Binds `area-context-ag.ts` to `PreToolUse` (queueing) and `PreInvocation`
(draining via `injectSteps` `systemMessage`) in `.agents/hooks.json`.

#### Cursor

Binds `area-context-cu.ts` to pre-tool hooks in `.cursor/hooks.json`, keeping
transitional `area-rules` active until consumer migration and native
qualification pass (`REQ-HOK-062`).

#### Codex

Binds `area-context-cd.ts` to `PreToolUse` in `.codex/hooks.json` (`RFC-0023`),
superseding `codex-context.ts` `areaContext` once qualified on both CLI and
Desktop.

### Platform compatibility and interactions

Runs on macOS (Apple silicon), Windows 11 and Ubuntu LTS (`P4`, `REQ-HOK-061`),
handling POSIX and Windows path separators, PowerShell/cmd/bash/zsh redirection
tokens and case-insensitive filesystems. Executes concurrently with
`credential-guard` (`RFC-0027`), `corpus-guard` (`RFC-0028`) and `test-first`
(`RFC-0029`) without assuming execution order (`D2432-006`).

### Deployment, migration and rollback

`npm run agents:sync` generates shims and native registrations. Migration
follows `RFC-0017 REQ-HEN-021` (`REQ-HOK-062`):

1. Land all 15 `<area>.{json,md}` pairs and run an independent baseline check
   verifying all 82 invariants and 62 patterns remain intact.
2. Migrate every downstream consumer (`REVIEW.md`, `rule-checks.md`,
   `agents:sync`, evaluator invariant loader, context profiles, base reviews,
   traceability, instruction lint, ownership, risk tiers, workflow triggers).
3. Qualify `area-context` across all four harnesses and verify rollback
   restores static `area-rules` cleanly.
4. Retire `area-rules` only after zero unmigrated consumers remain.

## Alternatives

- Keep static harness-specific `area-rules` files: rejected (`Df9cf-041`);
  misses shell operands, move destinations, compaction recovery and uniform
  cross-harness enforcement.
- Deny first writes whenever area guidance arrives late: rejected
  (`D2432-005`); causes unnecessary tool-loop churn when existing safety guards
  already protect the operation.
- Execute shell commands in a dry-run subshell to resolve variables: rejected;
  violates offline safety and hostile-input boundaries (`P10`).

## Security and privacy

Shell matching parses command tokens statically without executing commands,
command substitutions or expansions (`REQ-HOK-053`). Path resolution blocks
symlink escapes, parent traversal and `.git` internals (`REQ-HOK-052`).
Compliance logs omit raw payloads, emails and home paths (`REQ-HOK-060`, `P11`).

## Test plan

Tests live under `tools/agent-hooks/test/` across deterministic, negative,
property, integration, native environment, behavioral, timeout, compliance and
regression tiers:

| Requirement | Layer and cases |
| --- | --- |
| REQ-HOK-050 | Deterministic/schema: validates all 15 `<area>.{json,md}` pairs against `area-context.schema.json`; rejects missing partner file or invalid field |
| REQ-HOK-051 | Deterministic/unit: resolves parent-qualified selectors including both `"Adapter upgrades"` headings in `RFC-0002`; fails on zero or ambiguous matches |
| REQ-HOK-052 | Deterministic/unit: matches reads, writes, edits, multi-file patches, scoped searches and both source and destination of moves/copies; rejects symlinks and `.git` |
| REQ-HOK-053 | Property: generated shell commands with pipes, redirections, variables and subshells extract literal paths without spawning any child process; opaque targets emit limitation notice |
| REQ-HOK-054 | Regression/lint: delivers area `<area>.md` and ancestor `**/AGENTS.md` on first access; `npm run lint:instructions` passes on all area prose |
| REQ-HOK-055 | Integration: binds activation to assignment, supports explicit session promotion, and restores active area IDs via `RFC-0024` post-compaction |
| REQ-HOK-056 | Deterministic/integration: suppresses duplicate injection within same generation and revision; re-fires after compaction or area file change |
| REQ-HOK-057 | Conformance/env: late guidance on first write allows operation under existing guards, records timing gap and assigns retest without denying or forcing retry |
| REQ-HOK-058 | Conformance/env: native I/O across Claude Code, Antigravity (`PreInvocation` queue), Cursor and Codex CLI/Desktop; preserves original results and exit-0 error handling |
| REQ-HOK-059 | Property/env: exact boundaries, overflow, partial JSON, missing middle/end, split Unicode and exit-0 silent-loss mutants rejected before stdout; live truncation fails |
| REQ-HOK-060 | Integration/env: compliance logs strip payloads, emails and home paths; simulated and real timeout applies non-blocking fallback and passes retest |
| REQ-HOK-061 | Integration/env: golden shim parity (`-cc`/`-ag`/`-cu`/`-cd`) and concurrent execution with `credential-guard`, `corpus-guard` and `test-first` in both orders across macOS, Windows 11 and Ubuntu LTS |
| REQ-HOK-062 | Integration/env: independent baseline verifies all 82 invariants and 62 patterns; consumer migration checklist blocks retirement while any consumer stays unmigrated; rollback restores `area-rules` |
| REQ-HOK-063 | Behavioral/env: five distinguishing cases (first access, duplicate suppression, move/copy both ends, opaque shell target, late guidance report/retest) across all four harnesses in v0.0 |

## Unresolved questions

- **Area-context promotion trigger UX:** Owner: `#354` `area-context`
  implementer. Suggest exposing explicit session promotion through a structured
  command or session-list entry update in `tools/agent-hooks` rather than
  implicit auto-promotion.
- **Directory guide (`**/AGENTS.md`) restoration:** Owner: Phase 10 (`#356`)
  guidance migration owner. Suggest restoring both `tools/AGENTS.md` and
  `tools/agent-hooks/AGENTS.md` before final `area-rules` retirement (`P16`).

## Sources

- S1. `rfcs/0017-harness-engineering.md` (v1.6), shared hook lifecycle,
  migration gate (`REQ-HEN-021`) and template (`FIG-0017-04`, `FIG-0017-10`).
- S2. Private local session `2432` handoff record (`L605`–`L625`,
  `L1348`–`L1404`; referenced in `docs/plans/357-rfc-consolidation.md`),
  capturing the area split, 82 invariants / 62 patterns baseline, consumer list
  and ASCII diagrams.
- S3. `tools/agent-hooks/src/codex-context.ts` and `agents/rules/*.md`,
  baseline path-matching and area-rule evidence for migration.
