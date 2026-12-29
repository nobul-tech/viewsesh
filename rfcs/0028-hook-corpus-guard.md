---
rfc: "0028"
status: Proposed
created: "2026-12-21"
version: "1.2"
target:
  - v0.1
description: "Corpus-guard hook blocking real transcripts, private identities and hidden bidi or zero-width characters across hooks and CI."
authors:
  - "mission Mb34e-003-corpus-tdd-hooks for M8326-005-hook-specifications (Antigravity)"
requires:
  - "0004"
  - "0005"
  - "0017"
supersedes: []
superseded_by: []
---

# RFC-0028: Hook — corpus-guard

Versions:

- v1.2 (2026-12-29, mission Mdc3a-004-rfcs-0021-0028-0029-0034-cleanup) removes
  two legacy session RFI tags in `Design` and `Alternatives` already governed
  by `D8326-015` and `#355`, adds `## Supplements` linking
  `0028-hook-corpus-guard-diagrams.md` (`REQ-GOV-017`), and keeps all
  `REQ-HOK-200`–`211` rows unchanged (`D1062-001`, `REQ-GOV-082`).
- v1.1 (2026-12-21, mission M8326-018-phase8-hook-rulings-and-pipe-fix) adopts
  Commander decision `D8326-015` resolving `RFI 2432-10` (`#355`): scopes
  default `corpus-guard` enforcement (`REQ-HOK-201`) to repository paths
  including linked Git worktrees, treats any wider external-write coverage as
  explicit and opt-in, updates `Motivation`, `Design`, `Alternatives`,
  `Security and privacy`, `Test plan` (`REQ-PRC-017` runtime test deferral to
  Wave C/D) and `Sources` (`S4`), and closes `Unresolved questions`.
- v1.0 (2026-12-21, mission Mb34e-003-corpus-tdd-hooks for
  M8326-005-hook-specifications) specifies the standalone `corpus-guard` hook
  contract (`REQ-HOK-200`–`211`, target `v0.1`), consolidating `RFC-0005`
  corpus-protection obligations, `#213` hidden bidirectional and zero-width
  character rules (`D65ce-014`, `D65ce-015`), `#355` native field parity,
  `RFC-0017` four-shim architecture and pre-emission validation, and recording
  `RFI 2432-10` under `REQ-PRC-017`.

## Summary

This RFC specifies the `corpus-guard` hook (`REQ-HOK-200`–`211`), preventing
real transcripts, private identities and hidden bidirectional or zero-width
characters from entering the repository across agent pre-write hooks, Git hooks
and pull-request CI.

## Motivation

**Intent.** `corpus-guard` enforces `D7141-010`, `D7141-014` and `D7141-029` by
keeping real coding-agent transcripts, private identities and hostile hidden
Unicode characters out of tracked repository history while allowing verified
synthetic fixtures under `fixtures/synthetic/`.

**Problem and evidence.** Agents read real local transcripts during QA and
debugging; an accidental write or paste outside `fixtures/synthetic/` would
expose private paths, emails or session content in a public repository (`P11`).
`#213` (`D65ce-014`, `D65ce-015`) requires rejecting hidden bidirectional,
directional and zero-width characters outside generated fixtures, and `#355`
identified payload alias drift across Claude Code, Cursor, Antigravity and
Codex (`S3`).

**Use case.** Before an agent writes, edits or patches a repository file,
`corpus-guard` inspects the destination path and incoming text, denying unsafe
writes with a sanitized finding while independent Git and CI layers verify
staged bytes and commit ranges.

**Scope and exclusions.** This RFC covers the `corpus-guard` hook command, its
four generated harness shims, its native input/output contracts, its layered Git
and CI CLI modes and its migration from `--via`. Default pre-write enforcement
covers the repository and its linked Git worktrees; any wider external-write
policy remains explicit and opt-in (`D8326-015`, `S4`). Credential-read blocking
lives in `RFC-0027`, and shared hook standards live in
[RFC-0017](0017-harness-engineering.md) (`S1`).

## Requirements

This RFC defines `REQ-HOK-200`–`211` inside its reserved range
(`REQ-HOK-200`–`249`, [rfcs/README.md](README.md#requirement-id-ranges)) using
[RFC-0000](0000-rfc-process.md#requirements) EARS patterns and proof tags. All
rows target `v0.1`.

| ID | Requirement (EARS) | Target |
| --- | --- | --- |
| REQ-HOK-200 | `corpus-guard` shall run as one shared TypeScript command under `tools/agent-hooks/src/corpus-guard/` invoked by four thin generated shims (`corpus-guard-cc`, `corpus-guard-ag`, `corpus-guard-cu`, `corpus-guard-cd`) passing `--harness <id>`, preserving CLI modes (`--staged`, `--pre-push`, `--range`, `--tree`) alongside agent hook execution (`RFC-0005 REQ-HRN-040`, `RFC-0017 REQ-HEN-016`). [example] [environment] | v0.1 |
| REQ-HOK-201 | If an agent write, edit or multi-file patch targets a repository path (including linked Git worktrees) inside a real-data directory, with a banned transcript or database extension outside `fixtures/synthetic/**/*.jsonl`, or holding an unmarked harness record shape on one line or multi-line block, then `corpus-guard` shall deny the write and report the rule, sanitized location and remediation (remove the real transcript or move a marked synthetic fixture into `fixtures/synthetic/`), while leaving destinations resolved outside the repository and its linked worktrees allowed by default unless an explicit opt-in external-write policy enables coverage (`D7141-010`, `D8326-015`, `#355`, `RFC-0005 REQ-HRN-007`, `029`, `031`, `032`, `D40ff-008`). [property] | v0.1 |
| REQ-HOK-202 | When scanning paths under `fixtures/synthetic/`, `corpus-guard` shall allow synthetic `.jsonl` fixtures carrying the designated synthetic marker and matching `fixtures/synthetic/MANIFEST.json` (`"synthetic": true`, non-empty `generator` and matching SHA-256) while denying unmarked or unmanifested fixtures (`RFC-0005 REQ-HRN-030`, `031`). [example] | v0.1 |
| REQ-HOK-203 | If a written or scanned file outside generated fixtures registered in `fixtures/synthetic/MANIFEST.json` contains hidden bidirectional, directional or zero-width Unicode characters, then `corpus-guard` shall deny or report the file while preserving verbatim byte fidelity for generated manifest fixtures (`D65ce-014`, `D65ce-015`, `#213`). [property] | v0.1 |
| REQ-HOK-204 | Across Claude Code, Cursor, Antigravity, Codex CLI and Codex Desktop native pre-write payloads, `corpus-guard` shall accept documented path aliases (`Path`, `filePath`, `file_path`, `path`) and content or patch fields (`Content`, `Replacement`, `Edits`, `content`, `contents`, `new_string`, `newString`, `edits` and multi-file patches), failing closed when required path fields are missing, malformed or conflicting across aliases (`#355`, `RFC-0017 REQ-HEN-017`). [example] | v0.1 |
| REQ-HOK-205 | When invoked through `corpus-guard-cc` on input carrying `cursor_version`, `corpus-guard` shall exit `0` with empty stdout (`RFC-0005 REQ-HRN-025`); on denial, `corpus-guard-ag` shall exit `0` with `{"decision":"deny","reason":"..."}` (`RFC-0005 REQ-HRN-274`), while `corpus-guard-cc`, `corpus-guard-cu` and `corpus-guard-cd` shall emit their documented native block payloads and exit codes (`RFC-0017 REQ-HEN-017`). [example] [environment] | v0.1 |
| REQ-HOK-206 | If `corpus-guard` encounters a JSON parse error, missing runtime feature, unreadable stream or uncaught internal exception during hook execution, then it shall fail closed by denying the tool call with a sanitized diagnostic directing the operator to inspect the hook and run `npm run check`, using exit `0` JSON deny on Antigravity and native deny payload and exit status elsewhere (`RFC-0005 REQ-HRN-012`, `274`, `D40ff-008`). [example] [environment] | v0.1 |
| REQ-HOK-207 | `corpus-guard` shall report each finding using only the repository-relative path (or `path-sha256:<12-hex>` when the path matches G7 or G8), 1-based line number, rule ID, 12-hex SHA-256 prefix of matched bytes and byte offset, omitting matched text, raw hook payloads, email addresses and home-directory paths from hook messages, stderr and compliance logs (`RFC-0005 REQ-HRN-039`, `044`, `RFC-0017 REQ-HEN-019`). [property] | v0.1 |
| REQ-HOK-208 | Before writing stdout in hook mode, `corpus-guard` shall run the five-step pre-emission validation pipeline of `RFC-0017 REQ-HEN-018`, withholding invalid JSON or truncated byte streams and failing qualification on any partial output or split Unicode sequence (`D2432-007`, `Df9cf-057`). [property] [environment] | v0.1 |
| REQ-HOK-209 | Independent of agent hooks, `corpus-guard` CLI modes (`--staged`, `--pre-push`, `--range`, `--tree`) shall enforce rules G1 through G9, `.guard-allow` validation and hidden bidirectional/zero-width checks in Git pre-commit, pre-push and pull-request CI, exiting `0` when clean, `1` on findings, `2` on usage errors and `3` on internal errors (`RFC-0005 REQ-HRN-017`, `029`–`038`, `040`). [example] [environment] | v0.1 |
| REQ-HOK-210 | `corpus-guard` and its four shims shall pass unit, integration, concurrent-hook and native binary qualification tests across macOS (Apple silicon), Windows 11 and Ubuntu LTS without assuming relative hook execution order (`D7141-058`, `RFC-0017 REQ-HEN-016`, `020`). [example] [environment] | v0.1 |
| REQ-HOK-211 | Migration from `--hook --via <harness>` (and `--via agy`) to generated `-cc`/`-ag`/`-cu`/`-cd` shims shall keep repository, Git and CI corpus protections active throughout transition, verify rollback on every surface and retain the legacy CLI entry until every consumer migrates (`RFC-0017 REQ-HEN-021`). [example] [environment] | v0.1 |

## Design

### Hook identity and ownership

- **Artifact ID:** `art:hooks:corpus-guard` (registered in
  `agents/harness-artifacts.json` per `RFC-0017 REQ-HEN-015`).
- **Owner:** Harness engineering maintainers (`tools/agent-hooks/`).
- **Target version:** `v0.1` (migrating the existing `v0.0` implementation onto
  the `RFC-0017` shared hook architecture while keeping `v0.0` protection active).
- **Workspace paths:** `tools/agent-hooks/src/corpus-guard/index.ts`,
  `tools/agent-hooks/src/corpus-guard/hook.json`, and four generated shims
  under `tools/agent-hooks/src/shims/` (`corpus-guard-cc.ts`,
  `corpus-guard-ag.ts`, `corpus-guard-cu.ts`, `corpus-guard-cd.ts`).

### Architecture and execution flow

`corpus-guard` separates its pure scanning engine from native harness adapters
and Git/CI CLI entrypoints (`S2`). Two informative ASCII diagrams document the
flows under `D8326-004`:

- Hook scanning, alias validation, hidden Unicode checks and fail-closed
  emission:
  [FIG-0028-01](../docs/engineering/rfcs/0028-hook-corpus-guard-diagrams.md#fig-0028-01).
- Layered defense across agent pre-write hooks, Lefthook Git hooks and CI:
  [FIG-0028-02](../docs/engineering/rfcs/0028-hook-corpus-guard-diagrams.md#fig-0028-02).

### Events and matching conditions

In hook mode, `corpus-guard` binds pre-write tool events across every supported
harness: file creation, single/multi-edit replacements and multi-file patch
tools. It resolves the target path against the payload working directory and
repository root (including linked Git worktrees). Paths inside the repository
and its linked worktrees undergo G1 path checks, G3/G4 transcript-shape checks
(including nested JSON values and multi-line blocks), whole-file
synthetic-marker verification for `fixtures/synthetic/**/*.jsonl` and `#213`
hidden bidirectional, directional or zero-width Unicode scanning outside
`MANIFEST.json` generated fixtures. Under `D8326-015` (`#355`, `S4`), default
pre-write protection starts at the repository and its linked worktrees:
destinations resolved outside those boundaries are allowed by default, while
multi-file patches still check every in-repository target. Any wider
external-write coverage requires an explicit opt-in policy.

### Native input and output contract

Following `RFC-0017`
[FIG-0017-10](../docs/engineering/rfcs/0017-harness-engineering-diagrams.md#fig-0017-10):

- **Input:** Pre-write stdin JSON object (`PreToolUse` on Claude Code,
  Antigravity, Cursor and Codex, including `preToolUse` in `.cursor/hooks.json`
  and `apply_patch` or shell writes on Codex). Required fields: target path via
  one non-empty string alias (`Path`, `filePath`, `file_path`, `path`) or
  structured multi-file patch header paths. Optional fields: `cwd`,
  `workspaceRoot`, `workspace_roots`, `cursor_version`, `conversationId`,
  `hookEventName`/`hook_event_name`, content fields (`Content`, `Replacement`,
  `Edits`, `content`, `contents`, `new_string`, `newString`, `edits`,
  `Append`).
- **Missing, malformed and conflicting fields:** Non-object stdin, invalid
  JSON, absent path aliases or conflicting non-empty path aliases pointing to
  different destinations fail closed as internal or malformed-input denials
  (`REQ-HOK-204`, `206`). Non-string edit elements are skipped only after a
  valid path and content container exist; malformed patch headers fail closed.
- **Normalization:** Shared parser normalizes each harness's raw payload to
  canonical `{ harness, baseDir, targets[] }` where each target holds its
  resolved path, content fragments and `wholeFile` flag.
- **Output:** Clean allow exits `0` with empty stdout on Claude Code, Cursor
  and Antigravity, and `{}` on Codex. Denials pass the five-step pre-emission
  validator (`REQ-HOK-208`) before emitting complete UTF-8 JSON without split
  code points:
  - **Claude Code (`-cc`):** Exit `2`, stdout
    `{"permission":"deny","user_message":"...","agent_message":"..."}` and
    sanitized stderr line; exits `0` silently when `cursor_version` is present
    (`REQ-HOK-205`).
  - **Cursor (`-cu`):** Exit `2`, same `permission: "deny"` JSON on stdout and
    sanitized stderr line.
  - **Antigravity (`-ag`):** Exit `0`, strict protojson
    `{"decision":"deny","reason":"..."}` on stdout and empty stderr so workspace
    hooks fail closed (`REQ-HRN-274`).
  - **Codex CLI and Codex Desktop (`-cd`):** Exit `0`, `PreToolUse` deny JSON
    (`hookSpecificOutput.permissionDecision: "deny"` and
    `permissionDecisionReason`) matching [RFC-0023](0023-harness-codex.md);
    Desktop and CLI qualify independently (`REQ-HEN-020`).

### Runtime, state and acceptable behaviour

`corpus-guard` runs as zero-dependency TypeScript under Node 26
(`.node-version`, type stripping and `import.meta.main`; missing
`import.meta.main` fails closed).
Hook mode is stateless and performs read-only checks against incoming payload
bytes and `fixtures/synthetic/MANIFEST.json`. In CLI modes (`--staged`,
`--pre-push`, `--range`, `--tree`), it reads Git index/commit blobs via
`git cat-file --batch`, `.guard-allow`, optional gitignored
`.viewsesh-guard.local` (G7) and `VIEWSESH_CORPUS` (G8), leaving repository
state unchanged. Acceptable behaviour allows clean repository code, properly
marked and manifested synthetic fixtures, valid `.guard-allow` exceptions for
G4, G5 and G6 (up to 64 MiB), and destinations resolved outside the repository
and its linked worktrees unless an explicit opt-in external-write policy is
enabled (`D8326-015`, `S4`).

### Failure behaviour, budgets and compliance

Every failure mode pairs with an owner, diagnostic and recovery action
(`D40ff-008`):

| Failure condition | Behaviour | Owner and recovery action |
| --- | --- | --- |
| G1, G3, G4 or `#213` match in hook mode | Deny write with rule, file/line, byte offset and 12-hex SHA-256 prefix (or `U+XXXX` code point name for `#213`, omitting source text) | Author removes real transcript, replaces hidden Unicode with a safe escape or generator (`D65ce-014`), or moves a marked synthetic fixture into `fixtures/synthetic/` with a manifest entry, then retries |
| Malformed stdin, conflicting aliases or caught exception | Fail closed: deny call (`exit 0` JSON on Antigravity and Codex; `exit 2` JSON on Claude Code and Cursor) | Harness maintainer inspects sanitized error, fixes hook or shim, runs `npm run check` and retests |
| Pre-emission validation or truncation defect | Withhold invalid emission; fail qualification (`REQ-HEN-018`) | Hook owner repairs serialization/delivery path and repeats affected trial |
| Harness native timeout expiry | Apply fail-closed block where supported; record timeout | Hook owner profiles scanner hot path and retests on affected surface |

Formal per-hook latency and context budgets are set from measured evaluation
data in `v0.2` (`Df9cf-062`). Each execution emits a structured compliance
record (hook ID, harness, surface, event, decision, validation status, duration
ms) stripping raw payloads, matched bytes, emails and home paths
(`REQ-HOK-207`, `RFC-0017 REQ-HEN-019`).

### Harness integrations and platform compatibility

- **Claude Code (`corpus-guard-cc`):** Registered on `PreToolUse` for
  `Write|Edit|MultiEdit` in `.claude/settings.json`; steps aside on
  `cursor_version`.
- **Antigravity (`corpus-guard-ag`):** Registered on `PreToolUse` for
  `write_file|edit_file` in `.agents/hooks.json`; emits exit `0` protojson
  denials (`REQ-HRN-274`).
- **Cursor (`corpus-guard-cu`):** Registered on `preToolUse`/`PreToolUse` for
  `Write|Edit|MultiEdit|write|search_replace` in `.cursor/hooks.json`.
- **Codex CLI and Desktop (`corpus-guard-cd`):** Registered on Codex
  `PreToolUse` patch and shell-write events per
  [RFC-0023](0023-harness-codex.md), with CLI and Desktop qualified separately.
- **Platforms:** Tested across macOS (Apple silicon), Windows 11 (UTF-16, CRLF,
  backslash separators, case-insensitive paths) and Ubuntu 24.04/26.04 LTS
  (`P4`, `REQ-HOK-210`).

### Dependencies, deployment and rollback

`corpus-guard` has zero external runtime packages and depends only on Node
built-ins, `git` on `PATH` (CLI modes) and shared helpers in
`tools/agent-hooks/src/shared/`. It runs concurrently with `credential-guard`
(`RFC-0027`) and `test-first` (`RFC-0029`) without assuming execution order;
any hook's denial blocks the write. `npm run agents:sync` deploys registrations
and shims. During `v0.1` migration, the legacy `--hook --via` (and `--via agy`)
entrypoint stays functional until all four shims pass native qualification; on
regression, rollback restores the prior registration while Git (`lefthook`) and
CI guards remain active (`REQ-HOK-211`).

## Alternatives

- Fail open on internal errors like advisory hooks: rejected (`RFC-0005
  REQ-HRN-012`); a broken guard could let real transcripts enter a public repo.
- Run G5–G8 identity and denylist rules inside agent pre-write hooks: rejected
  in `v0.1` (`RFC-0005` Design) so agents can write local scratch notes while
  Git pre-commit, pre-push and CI enforce G1–G9 on every tracked commit.
- Strip hidden Unicode characters automatically on write: rejected (`D65ce-014`,
  `D65ce-015`); silent mutation hides hostile input and breaks fixture byte
  fidelity.
- Enforce `corpus-guard` by default on writes outside the repository and its
  linked worktrees: rejected (`D8326-015`, `#355`); default protection starts
  at the repository and linked worktrees while keeping any wider external-write
  policy explicit and opt-in.

## Security and privacy

All stdin payloads and file contents are untrusted hostile input (`P10`).
Findings report only 12-hex SHA-256 prefixes, byte offsets and rule IDs,
omitting matched text; G7/G8 path matches report `path-sha256:<12-hex>` so
private usernames, emails and corpus paths stay out of logs and PR output
(`REQ-HOK-207`). `corpus-guard` performs zero network calls (`P4`). Residual
risk: a harness crash or process kill before the hook runs bypasses agent-hook
blocking, mitigated by independent Git `pre-commit`/`pre-push` and CI layers
([FIG-0028-02](../docs/engineering/rfcs/0028-hook-corpus-guard-diagrams.md#fig-0028-02)).
External destinations outside the repository and its linked worktrees remain
outside default pre-write scanning unless an explicit opt-in policy applies,
leaving repository commits protected by the independent Git and CI layers
(`D8326-015`).

## Test plan

Tests live in `tools/agent-hooks/test/` and run in isolated temporary
directories with stripped `GIT_*` variables and temporary `HOME`. Existing
`corpus-guard` external-write assertions under `tools/agent-hooks/test/` stay
untouched in this specification update under `RFC-0015 REQ-PRC-017`;
reconciling runtime hook tests with `D8326-015` belongs to Wave C/D
implementation migration.

| Requirement | Feature, tier and verification cases |
| --- | --- |
| REQ-HOK-200 | `F-HRN-003`, `F-HRN-006` unit/env: golden check of four generated shims (`-cc`/`-ag`/`-cu`/`-cd`), CLI mode parity (`--staged`, `--pre-push`, `--range`, `--tree`) and native binary dispatch |
| REQ-HOK-201 | `F-HRN-003` property: generated unmarked Claude Code, Cursor, Antigravity and Codex records in repository paths, linked Git worktrees and mixed multi-file patches are denied with remediation guidance; clean repository code and destinations resolved outside the repository and its linked worktrees pass by default unless an explicit opt-in external-write policy is active (`D8326-015`, `#355`) |
| REQ-HOK-202 | `F-HRN-009` unit: marked manifested `.jsonl` fixture under `fixtures/synthetic/` passes; unmarked, unmanifested or hash-mismatched fixture fails with G2/G3 |
| REQ-HOK-203 | `F-HRN-003`, `F-HRN-006`, `F-HRN-009` property: generated bidi override (`U+202E`), directional isolate (`U+2066`), implicit directional mark (`U+200E`/`U+200F`/`U+061C`), BOM (`U+FEFF`) and zero-width (`U+200B`) characters outside `MANIFEST.json` fixtures fail; registered generated fixture passes verbatim (`D65ce-014`, `D65ce-015`, `#213`) |
| REQ-HOK-204 | `F-HRN-003`, `F-HRN-004` conformance: recorded payloads across all five surfaces exercising `Path`, `filePath`, `file_path`, `path`, multi-file patches, missing paths and conflicting aliases (`#355`) |
| REQ-HOK-205 | `F-HRN-003`, `F-HRN-004`, `F-HRN-012` unit/env: `-cc` with `cursor_version` exits `0` silently; `-ag` exits `0` with protojson deny; `-cc`/`-cu`/`-cd` emit native block payloads and exit codes on real binaries |
| REQ-HOK-206 | `F-HRN-003`, `F-HRN-012` unit/env: malformed JSON, missing `import.meta.main` and injected exception fail closed with sanitized `npm run check` guidance; `-ag` and `-cd` exit `0` with native JSON deny |
| REQ-HOK-207 | `F-HRN-004`, `F-HRN-006` property: planted sentinel text, email and home path stay absent from hook output, stderr and compliance logs; G7/G8 paths emit `path-sha256:<12-hex>` |
| REQ-HOK-208 | `F-HRN-003` property/env: boundary, overflow, partial JSON and split-Unicode mutants fail pre-emission check; live trial fails on truncated output |
| REQ-HOK-209 | `F-HRN-006` integration/env: throwaway repos test `--staged`, `--pre-push`, `--range`, `--tree` across G1–G9, `.guard-allow` and `#213` Unicode rules, verifying exit codes `0`/`1`/`2`/`3` |
| REQ-HOK-210 | `F-HRN-003`, `F-HRN-012` integration/env: concurrent `corpus-guard` + `test-first` + `credential-guard` conflict tests (both orders) and native runs across macOS, Windows 11 and Ubuntu LTS |
| REQ-HOK-211 | `F-HRN-003`, `F-HRN-006`, `F-HRN-012` integration/env: shim cutover and rollback rehearsal preserve repository, Git and CI protections with zero gap |

## Unresolved questions

None.

## Supplements

- [Diagrams](../docs/engineering/rfcs/0028-hook-corpus-guard-diagrams.md)
  (`FIG-0028-01`, `FIG-0028-02`): pre-write hook scanning flow and layered
  agent, Git and CI corpus protection.

## Sources

- S1. `rfcs/0005-agent-harness.md` (`REQ-HRN-007`, `012`, `017`, `025`,
  `029`–`040`, `044`, `274`) and `rfcs/0017-harness-engineering.md`
  (`REQ-HEN-014`–`022`) at `0e75f277`.
- S2. `tools/agent-hooks/src/corpus-guard.ts` and `agy-hook.ts` at worktree
  base `0e75f277`, current hook and CLI scanning implementation.
- S3. `docs/engineering/357-baseline.md` at `29400c66`, Phase 8 allocations
  (`Df9cf-040`) and historical `RFI 2432-10` (`#355`) conflict hold (resolved
  by `S4`).
- S4. `docs/decisions.md` (v1.69, at `ab9c34c4`), commander decision
  `D8326-015` (2026-12-21, RFI `8326-15`), resolving `RFI 2432-10` (`#355`) on
  repository and linked worktree default scope versus explicit opt-in
  external-write policy.
