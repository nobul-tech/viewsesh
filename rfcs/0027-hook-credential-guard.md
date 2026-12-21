# RFC-0027: Hook — credential-guard

- Status: Proposed
- Created: 2026-12-21
- Authors: mission Mb34e-002-dep-cred-hooks for M8326-005-hook-specifications
  (Antigravity), for the maintainer
- Supersedes:
- Superseded by:

Versions:

- v1.0 (2026-12-21, mission Mb34e-002-dep-cred-hooks for
  M8326-005-hook-specifications) specifies the `credential-guard` pre-tool hook
  (`REQ-HOK-150` to `REQ-HOK-160`, target `v0.1`), unifying credential-path
  denials, fail-closed exit-0 JSON error handling, sanitized diagnostics,
  maintainer bypass isolation, and cross-harness protection layering (`#216`,
  `#308`, `D7141-064`, `D2882-026`, `D2882-032`).

## Summary

This RFC specifies the `credential-guard` pre-tool hook (`REQ-HOK-150` to `160`,
target `v0.1`), protecting repository and home credential paths across file,
shell, patch, and MCP tools with fail-closed error handling, sanitized
diagnostics, maintainer bypass isolation, and verified cross-harness layering.

## Motivation

Agents operate unsandboxed on developer workstations (`D7141-052`, `RFC-0004`
T15 and T16), where native permission files differ widely across harnesses.
Claude Code and Cursor support checked-in `permissions.deny` rules, whereas
Antigravity ignores `.agents/settings.json` and lacks glob matching on
user-level `read_file` denies (`docs/engineering/credential-deny-rules.md`).
Meanwhile, `D2882-032` retires Codex `.rules` command policies for future work
while requiring `D2882-026` credential protections to remain unbroken during
transition (`#216`, `#308`).

This hook serves maintainers and coding agents across all four supported
harnesses. Unifying `credential-guard` on the `RFC-0017` shared hook
architecture provides case-insensitive, symlink-aware, shell- and MCP-aware
denials alongside native permission files while preserving an isolated
maintainer-only session bypass (`D7141-064`).

Scope covers pre-tool inspection of file reads, writes, patches, shell command
lines, and MCP tool arguments against the canonical credential list
(`RFC-0002`, `RFC-0003 REQ-SEC-101` and `106`, `RFC-0004 REQ-SEC-155` and
`164`). Server-side GitHub controls (`REQ-BLD-116`), OS keychains, and
arbitrary script-internal file opens remain outside hook enforcement and are
documented as residual risks.

## Requirements

This RFC defines `REQ-HOK-150` through `REQ-HOK-160` inside the reserved
`credential-guard` range (`REQ-HOK-150` to `199`,
[RFC index](README.md#requirement-id-ranges), `Df9cf-040`). Credential
protection rows apply [RFC-0000](0000-rfc-process.md#requirements) EARS
clauses, proof tags, and [RFC-0017](0017-harness-engineering.md) pre-tool
standards.

| ID | Requirement (EARS) | Target |
| --- | --- | --- |
| REQ-HOK-150 | `credential-guard` shall match the repository credential set case-insensitively across basenames (including leading-dot forms, `state.vscdb` copies, `.env` and `.env.*`, `*.pem`, SSH private keys, Gemini CLI tokens, and `unified-install-secret`), suffix rules (`.gemini/config/config.json`), and home credential directories and files (`~/.ssh/**`, `~/.aws/**`, `~/.config/gcloud/**`, `~/AppData/Roaming/gcloud/**`, `~/.azure/**`, Docker, npm, netrc, git credentials, GitHub CLI, Cargo, and Modal), normalizing `file://` URIs, relative paths against `cwd`, home variables (`~`, `$HOME`, `${HOME}`, `%USERPROFILE%`, `$env:USERPROFILE`), OS home prefixes, and existing symlinks via `realpathSync`; if any protected path matches, then the hook shall deny the operation naming the tool and matched rule label without echoing secret paths or contents (`RFC-0004 REQ-SEC-155`, `REQ-SEC-164`, `D40ff-008`). [property] | v0.1 |
| REQ-HOK-151 | When a guarded pre-tool event fires, `credential-guard` shall inspect path arguments on file and patch tools (both source and destination of patch moves), shell-aware tokenized command lines (including quoted, escaped, and `key=value` operands without executing shell commands), and recursively scanned MCP tool arguments (including nested JSON strings up to a maximum depth of 32); if scan depth exceeds 32 or a required tool field (`toolCall`, `Path`, `CommandLine`, `command`) is missing, then the hook shall treat the condition as an internal error and deny fail-closed (`REQ-SEC-164`, `D40ff-008`). [example] | v0.1 |
| REQ-HOK-152 | `credential-guard` shall wrap stdin reading, JSON parsing, path matching, and response emission in a top-level `try/catch` (and guard missing `import.meta.main` on unsupported Node releases) so any caught internal error emits a fail-closed denial naming the hook, sanitized error detail, and recovery action (`npm run check`); under Antigravity (`--harness agy`), every denial and internal error shall exit 0 with stdout `{"decision":"deny","reason":"..."}` because non-zero exits fail open (`REQ-HRN-274`, `D40ff-001`, `D40ff-008`). [example] [environment] | v0.1 |
| REQ-HOK-153 | Every denial reason, error diagnostic, and compliance log record emitted by `credential-guard` shall strip raw stdin payloads, file contents, email addresses (replacing with `<email>`), and home directory paths (replacing with `<home>`), bounding internal error summaries to 200 characters; if any test detects a raw home path, email address, or stdin payload fragment in stdout, stderr, or compliance logs, then the test shall fail naming the leaked class and directing the author to repair sanitization (`REQ-HRN-044`, `REQ-HEN-019`, `D40ff-008`). [property] | v0.1 |
| REQ-HOK-154 | `npm run agents:sync` shall register Antigravity `credential-guard` in a dedicated `.agents/hooks.json` block (`"viewsesh-credential-guard"`) separate from `"viewsesh-harness"` so the maintainer may temporarily disable credential blocking without turning off other repository hooks, while preserving documented manual maintainer-only bypasses for Claude Code, Cursor, and Codex; if any repository script or hook automates a bypass or merges `"viewsesh-credential-guard"` into `"viewsesh-harness"`, then sync tests shall fail naming the violation and directing the author to restore block isolation (`D7141-064`, `D40ff-008`). [example] | v0.1 |
| REQ-HOK-155 | `credential-guard` shall layer its shared command (`tools/agent-hooks/src/credential-guard/index.ts`) and four generated shims (`credential-guard-cc.ts`, `credential-guard-ag.ts`, `credential-guard-cu.ts`, `credential-guard-cd.ts`) alongside checked-in native `permissions.deny` and `.cursorignore` controls in Claude Code and Cursor while retaining uniform `permissions.allow` intent and zero harness-side release-action denies (`REQ-HRN-080`, `REQ-BLD-116`, `REQ-DLV-022`, `#308`); if a change removes native credential denies without a verified replacement, then repository permission checks shall fail naming the missing rule and harness (`D40ff-008`). [example] | v0.1 |
| REQ-HOK-156 | During the `D2882-032` retirement of Codex `.rules` command policies for new work, `.codex/rules/viewsesh.rules` shall remain unchanged until `credential-guard-cd` and Codex native controls verify equivalent credential denials and ordinary-file controls on both Codex CLI and Codex Desktop, including the unapproved-hook case; if a change deletes or weakens `.codex/rules/viewsesh.rules` before verified replacement passes on both surfaces, then the check or compliance verifier shall fail naming `#216` and directing the author to restore the file (`D2882-026`, `D2882-032`, `D40ff-008`). [example] [environment] | v0.1 |
| REQ-HOK-157 | When a guarded tool call targets ordinary non-credential files or benign shell and MCP arguments (such as `ok.txt` or `rfcs/README.md`), `credential-guard` shall emit each harness's native allow response on exit 0 without modifying tool arguments; if an ordinary control is denied, then regression tests shall fail naming the overbroad rule label and directing the author to narrow the matcher (`D40ff-008`). [example] | v0.1 |
| REQ-HOK-158 | `credential-guard` shall normalize native `PreToolUse` payloads across Claude Code, Cursor agent CLI 2.x, Antigravity, Codex CLI, and Codex Desktop (`toolCall.name`/`tool_name`, `Path`/`path`/`file_path`, `CommandLine`/`command`, `Arguments`/`tool_input`, and `apply_patch` bodies), suppress duplicate Claude-vs-Cursor dispatch (`REQ-HRN-025`), and emit each surface's native allow or deny JSON and exit status; if any surface receives an invalid exit status or malformed JSON shape, then conformance tests shall fail naming the surface and contract clause (`REQ-HEN-017`, `D40ff-008`). [example] | v0.1 |
| REQ-HOK-159 | Before writing stdout, `credential-guard` shall run `RFC-0017`'s five-step pre-emission validation pipeline without truncating denial reasons or splitting Unicode sequences, and shall preserve denial precedence when running concurrently with advisory or other `PreToolUse` hooks (`corpus-guard`, `test-first`, `area-context`) in any order across macOS, Windows 11, and Ubuntu LTS; if concurrent execution drops a denial or emits truncated JSON, then qualification shall fail naming the conflicting hook and platform (`REQ-HEN-016`, `REQ-HEN-018`, `D40ff-008`). [property] [environment] | v0.1 |
| REQ-HOK-160 | Migrating `tools/agent-hooks/src/credential-guard.ts` and `codex.ts` credential checks onto `tools/agent-hooks/src/credential-guard/` and generated shims shall verify equivalent denials, ordinary controls, fail-closed internal errors, and rollback on every target surface before retiring legacy entry points, while documenting unsandboxed indirect-read, environment-override, keychain, and Antigravity process-crash fail-open residual risks with stop-and-verify recovery actions (`REQ-HEN-021`, `RFC-0004` T15/T16, `D40ff-008`). [example] [environment] | v0.1 |

## Design

### Hook identity, ownership, and target version

- **Hook ID:** `credential-guard` (artifact ID `art:hooks:credential-guard` in
  `agents/harness-artifacts.json`).
- **Owner:** Harness engineering and security (`#216`, `#308`).
- **Target version:** `v0.1` (`D2432-008`, `Df9cf-040`).
- **Canonical paths:** `tools/agent-hooks/src/credential-guard/index.ts`,
  `hook.json`, and generated shims
  `tools/agent-hooks/src/shims/credential-guard-{cc,ag,cu,cd}.ts`.

### Architecture and diagrams

`credential-guard` uses one shared TypeScript evaluator invoked through four
thin generated shims (`-cc`, `-ag`, `-cu`, `-cd`). The decision, normalization,
and fail-closed error pipeline appears in
[FIG-0027-01](../docs/engineering/rfcs/0027-hook-credential-guard-diagrams.md#fig-0027-01),
and cross-harness protection layering with maintainer bypass isolation appears
in
[FIG-0027-02](../docs/engineering/rfcs/0027-hook-credential-guard-diagrams.md#fig-0027-02).

### Events and matching conditions

`credential-guard` binds to `PreToolUse` events across supported harnesses:

- **Antigravity:** `PreToolUse` matching `read_file`, `run_command`, and
  `call_mcp_tool|mcp_.*` (primary repository control in `.agents/hooks.json`).
- **Codex CLI and Desktop:** `PreToolUse` matching `Bash`, `apply_patch`, and
  `mcp__.*` (paired with preserved `.codex/rules/viewsesh.rules` under
  `REQ-HOK-156`).
- **Claude Code:** `PreToolUse` matching file, shell, and MCP tools, layering
  on top of checked-in `.claude/settings.json` `permissions.deny`.
- **Cursor agent CLI 2.x:** `PreToolUse` matching file, shell, and MCP tools,
  layering on top of `.cursor/cli.json`, `.cursorignore`, and future 2.x
  native permission rules (`#308`).

### Native input and output contract

Following `RFC-0017`
[FIG-0017-10](../docs/engineering/rfcs/0017-harness-engineering-diagrams.md#fig-0017-10):

- **Input (native event and fields):** Required tool identity (`toolCall.name`
  under Antigravity; `tool_name` under Claude Code, Cursor, and Codex) and
  arguments (`toolCall.args` or `tool_input`). Optional `cwd`, `hookEventName`,
  `hook_event_name`, and `cursor_version`.
- **Field aliases and normalization:** File path aliases check `Path`, `path`,
  and `file_path`. Command aliases check `CommandLine` and `command`. Patch
  bodies parse `*** Begin Patch` / `*** End Patch` blocks to extract every
  added, updated, deleted, and moved target path. MCP payloads recursively scan
  `toolCall.args`, `Arguments`, and `tool_input`, including embedded JSON
  objects or arrays serialized as strings up to depth 32.
- **Missing and malformed fields:** Empty stdin, non-object JSON, missing
  `toolCall` or `tool_name`, missing required `Path` or `CommandLine` on their
  respective tools, or nesting past depth 32 raises a caught internal error that
  denies fail-closed. Unrecognized non-MCP tool names allow cleanly on exit 0.
- **Output (native structure and exit status):**
  - **Antigravity (`--harness agy`):** Allow emits empty stdout with exit 0.
    Every credential match and caught internal error emits exit 0 with
    `{"decision":"deny","reason":"<sanitized>"}\n`.
  - **Codex CLI / Desktop (`--harness cd`):** Allow emits `{}` with exit 0.
    Denial emits Codex's native `PreToolUse` deny JSON with a sanitized reason.
  - **Claude Code (`--harness cc`) and Cursor (`--harness cu`):** Allow emits
    empty stdout with exit 0 (suppressing duplicate Claude-vs-Cursor dispatch
    per `REQ-HRN-025`). Denial emits the harness's native `PreToolUse` deny
    response and exit status.
- **Pre-emission validation:** Every serialized response passes `RFC-0017`
  [FIG-0017-11](../docs/engineering/rfcs/0017-harness-engineering-diagrams.md#fig-0017-11)
  so malformed JSON or truncated output is withheld and fails qualification.
- **Harness-specific exceptions:** Antigravity workspace hooks fail open on
  uncaught crashes, missing Node, or 30 s timeouts (`docs/engineering/credential-deny-rules.md`).
  Codex hooks require per-checkout approval, so unapproved sessions rely on
  preserved `.codex/rules/viewsesh.rules` until both surfaces are verified.

### Command language, runtime, state, and persistence

`credential-guard` is stateless TypeScript run by Node 26 (`D7141-058`). It
uses `fs.existsSync` and `fs.realpathSync` solely to resolve symlinks on
candidate paths without reading file contents or writing repository state.

### Acceptable behaviour, failure behaviour, and recovery

- **Protected target denied:** Reports the tool name, matched rule label
  (such as `credentials.json`, `.env`, or `~/.ssh/**`), and guidance to keep
  credentials outside agent tool calls.
- **Ordinary target allowed:** Benign repository paths and shell commands pass
  with zero modification.
- **Caught internal error:** Emits a fail-closed denial naming
  `credential-guard`, the sanitized error summary, and the recovery action
  (`Inspect the hook and run npm run check before continuing`).
- **Workspace crash or timeout under Antigravity:** Operator stops the task,
  verifies the Node toolchain and `npm run check`, and relies on optional
  user-level `permissions.deny` rules for home credential directories while
  repairing the hook (`D40ff-008`).

### Performance, context budgets, logging, and compliance

Path matching and shell tokenization execute in memory with bounded recursion
(`MAX_SCAN_DEPTH = 32`). Formal per-hook latency budgets target `v0.2`
(`Df9cf-062`). Compliance records follow `RFC-0017` `REQ-HEN-019` and
`REQ-HOK-153`, stripping raw inputs, emails, and home paths.

### Harness integrations, platform compatibility, and migration

`npm run agents:sync` generates all four shims and keeps Antigravity's
`"viewsesh-credential-guard"` block isolated from `"viewsesh-harness"`. Cross-platform
tests cover macOS Apple silicon (including `/System/Volumes/Data/Users/...` and
`/private/tmp` symlinks), Windows 11 (`C:\Users\...`, `%USERPROFILE%`,
`$env:USERPROFILE`, `AppData\Roaming\gcloud`, `GitHub CLI\hosts.yml`), and
Ubuntu 26.04/24.04 LTS (`/home/...`, `/var/home/...`). Rollback restores
`tools/agent-hooks/src/credential-guard.ts` and `codex.ts` inline checks while
leaving native deny files and `.codex/rules/viewsesh.rules` intact.

## Alternatives

- Rely solely on native `permissions.deny` files: rejected (`D40ff-001`);
  Antigravity lacks checked-in glob rules and Cursor 1.x/2.x gaps leave shell
  and case-insensitive reads exposed.
- Exit non-zero on Antigravity internal errors: rejected (`REQ-HRN-274`);
  Antigravity workspace `PreToolUse` hooks fail open on exits 1 and 2.
- Retire `.codex/rules/viewsesh.rules` immediately under `D2882-032`: rejected
  (`D2882-026`, `REQ-HEN-021`); would drop credential protection before both
  Codex surfaces prove equivalent hook and unapproved-session coverage.

## Security and privacy

`credential-guard` addresses `RFC-0004` threats T15 and T16 for unsandboxed
agents (`D7141-052`). It evaluates shell command lines lexically without
executing them, bounds recursive MCP argument scanning to depth 32, and keeps
raw inputs, home paths, and emails out of all outputs and logs (`REQ-HRN-044`).

Residual risks remain documented in `docs/engineering/credential-deny-rules.md`:
indirect reads by scripts or directory searches (`grep -r`), credentials
relocated by environment variables (`AWS_SHARED_CREDENTIALS_FILE`,
`CLOUDSDK_CONFIG`, `AZURE_CONFIG_DIR`), OS keychain entries, and Antigravity
workspace hook fail-open behavior on missing Node or process timeout.

## Test plan

Tests live in `tools/agent-hooks/test/credential-guard.test.ts` plus cross-harness
conformance and native probe suites, creating synthetic credential filenames
only inside isolated temporary directories at run time (preserving `P11` and
synthetic-only rules).

| Requirement | Layer and distinguishing proof cases |
| --- | --- |
| REQ-HOK-150 | Property: generated basenames (leading-dot, mixed case, `state.vscdb-*`, `.env.*`, `*.pem`, Gemini tokens), `.gemini/config/config.json`, home dirs/files, `file://` URIs, relative paths, Windows/Unix home vars, and symlinks to protected targets all deny naming the rule label |
| REQ-HOK-151 | Unit: `read_file`, `apply_patch` (add/update/move), `run_command`/`Bash` (`cat`, quoted paths, `key=value`), and `call_mcp_tool`/`mcp_*` nested JSON strings deny protected targets; nesting > 32 or missing required fields deny fail-closed |
| REQ-HOK-152 | Integration/env: malformed JSON, missing `toolCall`, injected runtime throw, and missing `import.meta.main` all return exit-0 `{"decision":"deny",...}` under `--harness agy`; verified against live `agy` workspace hook behavior |
| REQ-HOK-153 | Property: adversarial payloads containing home paths (Unix/Windows/UNC), emails, and secret tokens remain absent from stdout, stderr, and compliance logs; error detail stays <= 200 chars |
| REQ-HOK-154 | Unit: `agents:sync` places `credential-guard` in `"viewsesh-credential-guard"` separate from `"viewsesh-harness"`; disabling that block leaves `"viewsesh-harness"` active; zero repository scripts automate bypasses |
| REQ-HOK-155 | Integration: `harness-permissions` and sync checks confirm native `permissions.deny` rules, uniform `permissions.allow` entries, and zero release-action denies alongside all four shims (`#308`) |
| REQ-HOK-156 | Integration/env: `.codex/rules/viewsesh.rules` stays intact until Codex CLI and Codex Desktop both pass protected-deny, ordinary-allow, and unapproved-hook trials (`#216`) |
| REQ-HOK-157 | Unit: ordinary controls (`ok.txt`, `rfcs/README.md`, benign shell/MCP calls, unrecognized non-MCP tools) return native allow on exit 0 with unmodified arguments |
| REQ-HOK-158 | Conformance: native fixtures for Claude Code, Cursor 2.x, Antigravity, Codex CLI, and Codex Desktop verify field aliases, duplicate suppression (`REQ-HRN-025`), and exact native JSON/exit contracts |
| REQ-HOK-159 | Property/env: pre-emission validation rejects partial JSON and split Unicode; concurrent `PreToolUse` execution with advisory hooks preserves denial in both execution orders on macOS, Windows 11, and Ubuntu LTS |
| REQ-HOK-160 | Integration/env: verified surface qualification and rollback to legacy `credential-guard.ts` and `codex.ts` checks before retirement; residual-risk operator recovery verified |

## Unresolved questions

- **Cursor agent CLI 2.x `.grok/config.toml` permission rules:** Coordinate
  native `[permission]` deny syntax with Phase 9 (`RFC-0019`, `#308`) once 2.x
  native probes run. Owner: Phase 9 Cursor author. Suggest: keep
  `credential-guard-cu` active as the primary hook layer and add native
  `[permission]` rules as Layer 1 once verified.
- **Unapproved Codex hook fallback:** Confirm how Codex Desktop handles
  `.codex/rules/viewsesh.rules` when project hooks remain unapproved (`#216`).
  Owner: Codex harness owner. Suggest: retain `.codex/rules/viewsesh.rules`
  until both CLI and Desktop prove equivalent protection.

## Sources

- S1. `rfcs/0017-harness-engineering.md` at `0e75f277`, shared pre-tool hook
  lifecycle, native contracts (`FIG-0017-10`), and validation.
- S2. `tools/agent-hooks/src/credential-guard.ts`, `agy-hook.ts`, and `codex.ts`
  at `0e75f277`, current credential matcher, fail-closed exit-0 deny, and Codex
  pre-tool integration.
- S3. `docs/engineering/credential-deny-rules.md` at `0e75f277`, credential list
  sources, bypass procedures, residual risks, and cross-harness probe records.
- S4. `rfcs/0023-harness-codex.md` at `0e75f277`, Codex `.rules` transition and
  `D2882-026` / `D2882-032` protection preservation.
