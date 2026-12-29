---
rfc: "0029"
status: Proposed
created: "2026-12-21"
version: "1.2"
target:
  - v0.1
description: "Test-first hook requiring requirement-named tests ahead of source edits with merge-base mode checks, bypasses and audit logs."
authors:
  - "mission Mb34e-003-corpus-tdd-hooks for M8326-005-hook-specifications (Antigravity)"
requires:
  - "0005"
  - "0008"
  - "0017"
supersedes: []
superseded_by: []
---

# RFC-0029: Hook — test-first

Versions:

- v1.2 (2026-12-29, mission Mdc3a-004-rfcs-0021-0028-0029-0034-cleanup) drops
  the legacy session RFI reference in `Alternatives` under active ruling
  `D8326-015` (`#284`/`#285`), lists `0029-hook-test-first-diagrams.md` under
  `## Supplements` (`REQ-GOV-017`), and preserves all `REQ-HOK-250`–`261` rows
  (`D1062-001`, `REQ-GOV-082`).
- v1.1 (2026-12-21, mission M8326-018-phase8-hook-rulings-and-pipe-fix)
  codifies commander ruling `D8326-015` settling `RFI 2432-11` (`#284`/`#285`)
  and `#375`: requires one sanitized warning for a verified foreign
  destination while retaining `D65ce-071` decision and log exclusion and
  separating `#283` ambiguous identity (`REQ-HOK-253`), requires one
  privacy-limited `REQ-HRN-064` record per checked in-scope write including
  matching-test allows while separating `unknown-tool` handling and foreign
  destinations (`REQ-HOK-257`), updates `Motivation`, `Design`, `Alternatives`,
  `Security and privacy`, `Test plan` (noting `REQ-PRC-017` deferral of runtime
  tests to Wave C/D) and `Sources` (`S4`), and closes `Unresolved questions`.
- v1.0 (2026-12-21, mission Mb34e-003-corpus-tdd-hooks for
  M8326-005-hook-specifications) specifies the standalone `test-first` hook
  contract (`REQ-HOK-250`–`261`, target `v0.1`), consolidating `RFC-0005`
  `REQ-HRN-061`–`065`, `D65ce-029` `enforce` mode, `D65ce-070` `unknown-tool`
  logging, `D65ce-071` git common-directory identity, `#355` field parity and
  `RFC-0017` four-shim architecture, and recording `RFI 2432-11` (`#284`/`#285`)
  and `#375` under `REQ-PRC-017`.

## Summary

This RFC specifies the `test-first` hook (`REQ-HOK-250`–`261`), enforcing
requirement-named tests before source edits across four supported harnesses with
merge-base mode resolution, git common-directory scoping, reasoned bypasses and
worktree-local audit logs.

## Motivation

**Intent.** `test-first` enforces `P12`, `D65ce-029` and `D8326-015` by
requiring a requirement-named test (`REQ-<AREA>-<NNN>`) in the target workspace
before an agent edits source code, recording one privacy-limited log line per
checked in-scope write and surfacing unbacked observe-mode and bypass entries
for pull-request review (`S4`).

**Problem and evidence.** Written TDD instructions alone fail consistently in
agent sessions; `RFC-0005` (`S1`) records that deterministic pre-write gating
raises test-first compliance substantially. Production use uncovered
cross-repository isolation defects (`D65ce-071`, `#229`, `#283`–`#285`),
unrecognized editor tools (`D65ce-070`, `#224`), payload alias differences
(`#355`) and checked-write logging boundary ambiguity (`#375`), which
`D8326-015` settles (`S3`, `S4`).

**Use case.** When an agent invokes a file-write tool or shell write command
targeting `(packages|apps|tools)/<workspace>/src/`, `test-first` verifies
repository identity, checks for a matching workspace requirement test, consults
the merge-base mode and `.test-first-bypass`, logs the outcome in the worktree
git directory and denies unbacked edits in `enforce` mode.

**Scope and exclusions.** This RFC covers the `test-first` hook command, its
four generated harness shims, shell write detection, repository identity
resolution, worktree-local logging and planned `npm run verify` reporting.
Formatting (`RFC-0030`) and linting (`RFC-0031`) live in separate hook RFCs;
shared hook standards live in [RFC-0017](0017-harness-engineering.md).

## Requirements

This RFC defines `REQ-HOK-250`–`261` inside its reserved range
(`REQ-HOK-250`–`299`, [rfcs/README.md](README.md#requirement-id-ranges)) using
[RFC-0000](0000-rfc-process.md#requirements) EARS patterns and proof tags. All
rows target `v0.1`.

| ID | Requirement (EARS) | Target |
| --- | --- | --- |
| REQ-HOK-250 | `test-first` shall run as one shared TypeScript command under `tools/agent-hooks/src/test-first/` invoked by four thin generated shims (`test-first-cc`, `test-first-ag`, `test-first-cu`, `test-first-cd`) passing `--harness <id>` (`RFC-0017 REQ-HEN-016`). [example] [environment] | v0.1 |
| REQ-HOK-251 | If an agent write, edit or shell write command targets a source file under `(packages\|apps\|tools)/<workspace>/src/` in the session's repository while neither branch commits since `git merge-base HEAD origin/main` nor staged or unstaged changes add or modify a `REQ-<AREA>-<NNN>` test call in `<workspace>/test/`, then `test-first` shall log the check and, in `enforce` mode, deny the call naming the target path, workspace test directory and `.test-first-bypass` format (`RFC-0005 REQ-HRN-061`, `D65ce-029`). [example] | v0.1 |
| REQ-HOK-252 | `test-first` shall resolve its mode (`observe` or `enforce`) from the `test-first` key of `agents/gate-modes.json` at `git merge-base HEAD origin/main` so branch edits leave enforcement unchanged, defaulting to `observe` when the merge base, file or key is absent or unparsable (`RFC-0005 REQ-HRN-062`, `D65ce-029`). [example] | v0.1 |
| REQ-HOK-253 | `test-first` shall test repository identity by comparing canonicalized `git rev-parse --git-common-dir` paths (handling Windows case, slash normalization and `dev`/`ino` equality for 8.3 short names and linked worktrees); when the destination resolves to a verified foreign repository, `test-first` shall emit one sanitized stderr warning naming the foreign-repository skip and directing the operator to confirm the intended target checkout (omitting raw payloads, emails and home paths) and exit `0` with its native allow stdout (empty on Claude Code, Cursor and Antigravity; `{}` on Codex) while retaining `D65ce-071` enforcement and `test-first.jsonl` log exclusion and keeping this case distinct from ambiguous repository identity (`REQ-HOK-254`, `#283`) and unknown tools (`REQ-HOK-255`, `#224`) (`D65ce-071`, `D8326-015`, `#229`, `#284`, `#285`, `D40ff-008`). [example] [environment] | v0.1 |
| REQ-HOK-254 | When `test-first` cannot resolve the session or target git common directory (ambiguous repository identity), it shall treat that case separately from verified foreign repositories (`#284`/`#285`) and unknown tools (`#224`), emitting a sanitized diagnostic without writing into foreign `.git` directories (`#283`, `D40ff-008`). [example] | v0.1 |
| REQ-HOK-255 | Across Claude Code, Cursor (including agent CLI 2.x `write` and `search_replace`), Antigravity, Codex CLI and Codex Desktop payloads, `test-first` shall accept documented path aliases (`Path`, `path`, `file_path`, `filePath`), shell fields (`CommandLine`, `command`) and shell write patterns (redirections, `tee`, `sed -i`, `perl -i`, `cp`, `mv`, `install`, `patch`, `git apply`, `git checkout`, `git restore`), skipping read-only tools and logging any unrecognized non-read tool targeting a source file with decision `unknown-tool` (`D65ce-070`, `#224`, `#355`, `RFC-0017 REQ-HEN-017`). [example] | v0.1 |
| REQ-HOK-256 | If an in-scope source write matches a `<path-glob> -- <reason>` entry in the untracked worktree-root `.test-first-bypass` file with a non-empty reason, then `test-first` shall allow the write and log decision `bypass` with that reason; entries lacking `--` or a non-empty reason shall allow nothing (`RFC-0005 REQ-HRN-063`). [example] | v0.1 |
| REQ-HOK-257 | `test-first` shall append one privacy-limited JSON line per checked in-scope source write (including matching-test allows, `bypass` entries, unbacked `observe` allows and `enforce` denials, while keeping `unknown-tool` records under `REQ-HOK-255` and unlogged verified foreign destinations under `REQ-HOK-253` separate) to `viewsesh/test-first.jsonl` under the worktree's git directory holding only `time`, `branch`, `path`, `tool`, `mode`, `decision` and `bypassReason` (omitting raw input, emails and home paths), and `npm run verify` shall print current-branch unbacked `observe` and `bypass` entries for the pull request "Test changes" section (`D8326-015`, `#375`, `RFC-0005 REQ-HRN-044`, `064`, `065`). [property] | v0.1 |
| REQ-HOK-258 | When invoked through `test-first-cc` on input carrying `cursor_version`, `test-first` shall exit `0` with empty stdout (`RFC-0005 REQ-HRN-025`); on denial, `test-first-ag` shall exit `0` with `{"decision":"deny","reason":"..."}` (`RFC-0005 REQ-HRN-274`), while `test-first-cc`, `test-first-cu` and `test-first-cd` shall emit their documented native block payloads and exit codes (`RFC-0017 REQ-HEN-017`). [example] [environment] | v0.1 |
| REQ-HOK-259 | If `test-first` encounters an internal error before reaching a denial, it shall report a sanitized diagnostic on stderr and exit `0` (fail open, `RFC-0005 REQ-HRN-012`); if a denial decision has already been reached in `enforce` mode and a subsequent log write fails, `test-first` shall preserve and emit the denial alongside the sanitized logging diagnostic (`#375`, `D40ff-008`). [example] | v0.1 |
| REQ-HOK-260 | Before writing stdout, `test-first` shall run the five-step pre-emission validation pipeline (`RFC-0017 REQ-HEN-018`) and record sanitized compliance metrics without raw payloads, emails or home paths (`RFC-0017 REQ-HEN-019`). [property] [environment] | v0.1 |
| REQ-HOK-261 | `test-first` and its four shims shall pass isolated, concurrent-decision and native binary qualification tests across macOS (Apple silicon), Windows 11 and Ubuntu LTS, migrating from `--via <harness>` to generated shims with verified rollback and uninterrupted `enforce` coverage (`D7141-058`, `D65ce-029`, `RFC-0017 REQ-HEN-016`, `020`, `021`). [example] [environment] | v0.1 |

## Design

### Hook identity and ownership

- **Artifact ID:** `art:hooks:test-first` (registered in
  `agents/harness-artifacts.json` per `RFC-0017 REQ-HEN-015`).
- **Owner:** Harness engineering maintainers (`tools/agent-hooks/`).
- **Target version:** `v0.1` (migrating the active `v0.0` `enforce` hook onto
  the `RFC-0017` shared hook architecture while preserving `D65ce-029`).
- **Workspace paths:** `tools/agent-hooks/src/test-first/index.ts`,
  `tools/agent-hooks/src/test-first/hook.json`, and four generated shims under
  `tools/agent-hooks/src/shims/` (`test-first-cc.ts`, `test-first-ag.ts`,
  `test-first-cu.ts`, `test-first-cd.ts`).

### Architecture and execution flow

`test-first` pairs target extraction (file tools and static shell-command
parsing without executing commands) with repository-identity verification,
merge-base mode lookup, workspace test scanning and worktree-local JSONL
logging (`S2`). Two informative ASCII diagrams document the flows under
`D8326-004`:

- Repository identity and merge-base mode resolution:
  [FIG-0029-01](../docs/engineering/rfcs/0029-hook-test-first-diagrams.md#fig-0029-01).
- Enforcement, bypass, worktree logging and `npm run verify` reporting:
  [FIG-0029-02](../docs/engineering/rfcs/0029-hook-test-first-diagrams.md#fig-0029-02).

### Events and matching conditions

`test-first` binds pre-write and pre-shell events (`PreToolUse`, plus
`preToolUse` and `beforeShellExecution` on Cursor) across all four harnesses.
Recognized file tools (`Write`, `Edit`, `MultiEdit`, `write_file`,
`edit_file`, `write`, `search_replace`) check their target path; shell tools
(`Bash`, `PowerShell`, `Shell`, `run_terminal_command`, `run_command`) parse
segments statically for redirections, `tee`, `sed -i`, `perl -i`, `cp`, `mv`,
`install`, `patch`, `git apply`, `git checkout` and `git restore`. Read-only
tools (`Read`, `Grep`, `Glob`, `LS`, `NotebookRead`, `read_file`, `grep`,
`list_dir`, `view_file`, `codebase_search`, `grep_search`, `find_by_name`,
`file_search`) exit silently. Any unrecognized tool naming an in-scope source
path logs `unknown-tool` (`D65ce-070`, sanitized against `SAFE_TOOL_RE`) and
allows.

Repository-identity checks run before tool-enforcement or logging decisions
(`D65ce-071`, `D8326-015`, `S4`). Verified foreign destinations (`#284`/`#285`)
emit one sanitized stderr warning naming the foreign-repository skip and exit
`0` with their native allow stdout (empty on Claude Code, Cursor and
Antigravity; `{}` on Codex), writing zero `test-first.jsonl` lines and leaving
foreign `.git` directories untouched. Unresolvable session or target common
directories (`#283`) emit a separate ambiguous-identity diagnostic without
modifying foreign `.git` state (`REQ-HOK-254`).

### Native input and output contract

Following `RFC-0017`
[FIG-0017-10](../docs/engineering/rfcs/0017-harness-engineering-diagrams.md#fig-0017-10):

- **Input:** Pre-tool stdin JSON object. Required fields: tool name
  (`toolCall.name`, `tool_name` or `toolName`) plus either a path alias
  (`Path`, `path`, `file_path`, `filePath`) or shell command (`CommandLine`,
  `command`). Optional fields: `cwd`, `workspaceRoot`, `workspace_roots`,
  `cursor_version`, `hookEventName`/`hook_event_name`.
- **Missing and malformed fields:** Invalid JSON or missing tool/path fields
  fail open with a sanitized stderr diagnostic and exit `0` (`REQ-HOK-259`),
  leaving repository state unchanged. Conflicting non-empty path aliases emit a
  sanitized diagnostic and check every candidate source path inside the
  repository (`#355`).
- **Normalization:** Shared parser normalizes each harness payload to
  `{ harness, baseDir, toolKind, toolLabel, target }`, resolving `target.root`
  to the owning checkout or linked worktree.
- **Output:** Clean allows exit `0` with empty stdout on Claude Code, Cursor
  and Antigravity, and `{}` on Codex (verified foreign repositories add one
  sanitized stderr warning per `REQ-HOK-253` while retaining their native allow
  stdout and exit `0`). Denials pass pre-emission validation (`REQ-HOK-260`)
  before emitting complete UTF-8 JSON:
  - **Claude Code (`-cc`):** Exit `2`, stdout
    `{"permission":"deny","user_message":"...","agent_message":"..."}` and
    stderr reason; exits `0` silently when `cursor_version` is present
    (`REQ-HOK-258`).
  - **Cursor (`-cu`):** Exit `2`, same `permission: "deny"` JSON on stdout and
    stderr reason.
  - **Antigravity (`-ag`):** Exit `0`, strict protojson
    `{"decision":"deny","reason":"..."}` on stdout and empty stderr
    (`REQ-HRN-274`).
  - **Codex CLI and Codex Desktop (`-cd`):** Exit `0`, `PreToolUse` deny JSON
    (`hookSpecificOutput.permissionDecision: "deny"` and
    `permissionDecisionReason`) matching [RFC-0023](0023-harness-codex.md); CLI
    and Desktop qualify independently (`REQ-HEN-020`).

### Runtime, state and acceptable behaviour

`test-first` runs as zero-dependency TypeScript under Node 26
(`.node-version`), invoking `git` with stripped `GIT_*` environment variables
(`cleanGitEnv`). State stays strictly local to the active worktree:

- Read-only inputs: `git merge-base HEAD origin/main`,
  `git show <base>:agents/gate-modes.json`, branch/index/working-tree test
  files under `<workspace>/test/*.{test,spec}.{js,mjs,cjs,ts,mts,cts,jsx,tsx}`
  scanned for `test`/`it`/`describe` calls starting with `REQ-<AREA>-<NNN>`,
  and optional untracked `.test-first-bypass` at the worktree root.
- Append-only audit log: `<git-dir>/viewsesh/test-first.jsonl` in the
  worktree's own git directory (`REQ-HOK-257`, `D8326-015`, `S4`). Every
  checked in-scope write appends one privacy-limited seven-field JSON line,
  covering matching-test allows (recorded distinctly from unbacked
  `observe`-mode allows), `bypass` entries, unbacked `observe` allows and
  `enforce` denials, while keeping `unknown-tool` logs (`D65ce-070`, `#224`)
  separate and excluding verified foreign repositories (`D65ce-071`,
  `#284`/`#285`). Planned `npm run verify` (`F-HRN-060`, `#373`) reads this
  file to render current-branch unbacked `observe` and `bypass` entries for
  PR review (`REQ-HRN-065`).

### Failure behaviour, budgets and compliance

Every failure condition pairs with an owner, diagnostic and recovery action
(`D40ff-008`):

| Failure condition | Behaviour | Owner and recovery action |
| --- | --- | --- |
| Missing workspace `REQ-*` test in `enforce` mode | Deny call naming path, `<workspace>/test/` and `.test-first-bypass` | Author adds a failing `REQ-*` test in `<workspace>/test/` or adds a reasoned `.test-first-bypass` entry, then retries |
| Internal error before reaching denial | Fail open: emit sanitized stderr diagnostic and exit `0` (`REQ-HOK-259`) | Harness maintainer fixes hook defect, runs `npm run check` and retests |
| Log append failure after denial decision | Preserve and emit the denial plus sanitized stderr diagnostic (`REQ-HOK-259`, `#375`) | Maintainer inspects `<git-dir>/viewsesh/` permissions and retests |
| Verified foreign repository destination (`#284`/`#285`) | Emit one sanitized stderr warning and exit `0` with native allow stdout (empty; `{}` on Codex), omitting enforcement and `test-first.jsonl` writes (`REQ-HOK-253`, `D8326-015`) | Operator confirms the target checkout is intentional or runs the edit from the destination repository |
| Ambiguous git common-dir resolution (`#283`) | Emit sanitized diagnostic without writing foreign `.git` state | Operator verifies worktree `.git` integrity and retries |
| Pre-emission validation, truncation or timeout | Withhold invalid output; fail qualification (`REQ-HEN-018`, `019`) | Hook owner repairs serialization or slow git call and repeats trial |

Formal latency and context budgets target `v0.2` (`Df9cf-062`). Compliance
logging records hook ID, harness, surface, event, decision, validation outcome
and duration ms while stripping raw payloads, emails and home paths
(`REQ-HOK-260`).

### Harness integrations and platform compatibility

- **Claude Code (`test-first-cc`):** Registered on `PreToolUse` in
  `.claude/settings.json`; steps aside on `cursor_version`.
- **Antigravity (`test-first-ag`):** Registered on `PreToolUse` for
  `write_file|edit_file|run_command` in `.agents/hooks.json`; emits exit `0`
  protojson denials.
- **Cursor (`test-first-cu`):** Registered on `preToolUse` and
  `beforeShellExecution` in `.cursor/hooks.json`, covering agent CLI 2.x
  `write` and `search_replace`.
- **Codex CLI and Desktop (`test-first-cd`):** Registered on Codex pre-write
  and shell tool events per [RFC-0023](0023-harness-codex.md), qualifying CLI
  and Desktop independently.
- **Platforms:** Tested on macOS (Apple silicon), Windows 11 (case-insensitive
  paths, backslashes, 8.3 short names via `dev`/`ino`, `.exe` command suffix)
  and Ubuntu 24.04/26.04 LTS (`P4`, `REQ-HOK-261`).

### Dependencies, deployment and rollback

`test-first` depends only on Node built-ins, `git` on `PATH` and shared helpers
in `tools/agent-hooks/src/shared/`. It runs concurrently with `corpus-guard`
(`RFC-0028`) and `credential-guard` (`RFC-0027`) without execution-order
assumptions. `agents/gate-modes.json` currently sets `"test-first": "enforce"`
(`D65ce-029`). `npm run agents:sync` deploys shims and registrations; during
`v0.1` migration, rollback restores the verified `--via` registrations while
preserving `enforce` mode and existing worktree logs (`REQ-HOK-261`).

## Alternatives

- Evaluate test-first compliance with an LLM judge (TDD Guard / Probity):
  rejected (`RFC-0005`); deterministic checks stay offline, fast and repeatable.
- Read `agents/gate-modes.json` from the working tree instead of the merge
  base: rejected (`REQ-HRN-062`); a branch could flip itself to `observe`.
- Fail closed on all internal errors: rejected (`REQ-HRN-012`); unlike corpus
  protection, a broken TDD hook should avoid blocking unrelated work while
  still preserving denials already reached before a logging error (`#375`).
- Stay completely silent on verified foreign repository writes: rejected
  (`D8326-015`, `#284`/`#285`); one sanitized stderr warning surfaces
  cross-repository writes while retaining `D65ce-071` decision and log
  exclusion.
- Omit `test-first.jsonl` records for matching-test allows: rejected
  (`D8326-015`, `#375`); logging every checked in-scope write satisfies
  `REQ-HRN-064` auditability while keeping `unknown-tool` logs and unlogged
  foreign destinations separate.

## Security and privacy

Shell commands are parsed statically and remain unexecuted (`P10`). Patch file
reads in `patch` / `git apply` respect repository bounds. Both
`viewsesh/test-first.jsonl` and compliance logs hold only relative paths,
sanitized tool labels (`SAFE_TOOL_RE`), branch names, modes, decisions and
bypass reasons, omitting raw hook input, emails and home paths (`REQ-HOK-257`,
`260`). Verified foreign-repository warnings (`REQ-HOK-253`) and
ambiguous-identity diagnostics (`REQ-HOK-254`) likewise omit raw payloads,
emails and home paths while leaving foreign `.git` directories untouched
(`D65ce-071`, `D8326-015`). `test-first` makes zero network calls (`P4`).
Residual risk: writes inside scripts (such as `node -e`) escape static shell
parsing and agents can add `.test-first-bypass` entries, mitigated by CI
`red-first` and `test-integrity` checks plus pull-request review (`S1`).

## Test plan

Tests live in `tools/agent-hooks/test/` and run over isolated throwaway Git
repositories with stripped `GIT_*` variables and temporary `HOME`. Existing
disputed foreign-repository and zero-log assertions in
`tools/agent-hooks/test/test-first.test.ts` and
`tools/agent-hooks/test/test-first-templates.test.ts` remain unmodified here
under `RFC-0015 REQ-PRC-017`, deferring runtime hook test updates for
`D8326-015` to Wave C/D.

| Requirement | Feature, tier and verification cases |
| --- | --- |
| REQ-HOK-250 | `F-HRN-061` unit/env: golden check of four generated shims (`-cc`/`-ag`/`-cu`/`-cd`) and native binary dispatch |
| REQ-HOK-251 | `F-HRN-061` integration: same-repo source write denied without workspace `REQ-*` test in `enforce` mode; allowed once matching `REQ-*` test exists in branch commit, index or working tree; test in another workspace still denied |
| REQ-HOK-252 | `F-HRN-061` integration: branch edit flipping `agents/gate-modes.json` to `observe` leaves merge-base `enforce` active; missing merge base or file falls back to `observe` |
| REQ-HOK-253 | `F-HRN-061` integration/env: linked worktree shares common dir and enforces; verified foreign repo (`#284`/`#285`) emits one sanitized stderr warning (zero raw payloads, emails or home paths) and exits `0` with native allow stdout (empty; `{}` on Codex) while skipping enforcement and leaving both repositories' `test-first.jsonl` and foreign `.git` untouched, distinct from `#283` ambiguous identity (`D8326-015`); Windows case and 8.3 short-name `dev`/`ino` checks pass |
| REQ-HOK-254 | `F-HRN-061` unit: unresolvable target or session git common dir (`#283`) emits sanitized diagnostic separately from verified foreign repos and unknown tools |
| REQ-HOK-255 | `F-HRN-061` conformance: recorded payloads across all five surfaces covering `Path`/`path`/`file_path`/`filePath`, Cursor 2.x `write`/`search_replace`, shell write patterns, read-only tools (silent) and unrecognized tool (`unknown-tool` log, `#224`, `#355`) |
| REQ-HOK-256 | `F-HRN-061` integration: `.test-first-bypass` entry with `-- <reason>` allows and logs `bypass`; entry lacking reason or `--` still denies |
| REQ-HOK-257 | `F-HRN-061` / `F-HRN-060` (`#373`) property/integration: every checked in-scope source write (including matching-test allows, `bypass`, unbacked `observe` allows and `enforce` denials) appends one seven-field line to `viewsesh/test-first.jsonl` while `unknown-tool` records and unlogged verified foreign destinations stay separate (`D8326-015`, `#375`); planted email and home-path sentinels stay absent from the log; planned `npm run verify` prints current-branch unbacked `observe` and `bypass` entries |
| REQ-HOK-258 | `F-HRN-061` unit/env: `-cc` with `cursor_version` exits `0` silently; `-ag` exits `0` with protojson deny; `-cc`/`-cu`/`-cd` emit native block status on real binaries |
| REQ-HOK-259 | `F-HRN-061` unit: malformed JSON or early error exits `0` with sanitized stderr; injected `appendLog` error after reaching `enforce` denial still emits the denial (`#375`) |
| REQ-HOK-260 | `F-HRN-061` property/env: pre-emission validation rejects malformed/truncated output; compliance log omits raw payloads, emails and home paths |
| REQ-HOK-261 | `F-HRN-061` integration/env: concurrent `test-first` + `corpus-guard` conflict tests (both orders), shim cutover/rollback rehearsal and native runs across macOS, Windows 11 and Ubuntu LTS |

## Unresolved questions

None.

## Supplements

- [Diagrams](../docs/engineering/rfcs/0029-hook-test-first-diagrams.md)
  (`FIG-0029-01`, `FIG-0029-02`): repository-identity and merge-base mode
  resolution flow and `test-first` enforcement and logging flow.

## Sources

- S1. `rfcs/0005-agent-harness.md` (v1.27, `REQ-HRN-012`, `025`, `044`,
  `061`–`065`, `274`) and `rfcs/0017-harness-engineering.md` (v1.6,
  `REQ-HEN-014`–`022`) at `0e75f277`.
- S2. `tools/agent-hooks/src/test-first.ts`,
  `tools/agent-hooks/src/agy-hook.ts` and `agents/gate-modes.json` at
  worktree base `0e75f277`, current implementation and `enforce` gate
  configuration.
- S3. `docs/engineering/357-baseline.md` at `29400c66`, Phase 8 allocations
  (`Df9cf-040`) and historical `RFI 2432-11` (`#284`/`#285`) and `#375`
  conflict holds (resolved by `S4`).
- S4. `docs/decisions.md` (v1.69, at `ab9c34c4`), `D8326-015` (2026-12-21,
  commander ruling on RFI `8326-15`), settling `RFI 2432-11` (`#284`/`#285`)
  verified foreign destination warnings and `#375` checked in-scope write
  logging.
