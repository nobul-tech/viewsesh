# RFC-0020 reference

- Status: Informative reference tables and probe records for
  [RFC-0020](../../../rfcs/0020-harness-antigravity.md) (`Proposed`)
- Created: 2026-12-21
- Authors: mission M6c72-003-rfc0020-antigravity for
  M8326-006-native-harnesses (Antigravity), recovering probe records from
  mission 65ce-13-4-rfc0020 (Claude Code) (`D2882-013`, `D8326-004`)

Explanatory matrices and recorded probe tables supporting RFC-0020
(`REF-0020-01` through `REF-0020-03`).

## REF-0020-01

Phase 8 hook bindings for Antigravity (`RFC-0024` through `RFC-0035`,
`REQ-HEN-016`, `REQ-HEN-017`, `REQ-HEN-022`). Every hook invokes its thin
generated `<hook>-ag` shim from `.agents/` (Antigravity's hook working
directory), passing `--harness antigravity` and raw camelCase stdin JSON to
the shared command under `tools/agent-hooks/src/<hook>/`. Antigravity omits a
`SessionEnd` lifecycle event; `Stop` wires zero `check-on-stop` hooks
(`REQ-HRN-285`).

| RFC | Hook | Shim | Native event and matcher | Native output channel and failure mode | Target |
| --- | --- | --- | --- | --- | --- |
| `0024` | `required-context` | `required-context-ag` | `SessionStart`, `PreInvocation` (compaction recovery and subagent start via `conversationId !== rootConversationId`) | `injectSteps` (`systemMessage`); pre-emission validated (`REQ-HEN-018`); fail open on unexpected error with gap report | v0.0 |
| `0025` | `area-context` | `area-context-ag` | `PreInvocation` / `PostInvocation` (operation matching on paths, patches, moves, searches and shell operands without execution) | `injectSteps` (`systemMessage`); late guidance reports gap without denying solely for lateness (`D2432-005`) | v0.0 |
| `0026` | `dependency-check` | `dependency-check-ag` | `SessionStart` (top-level session) | `injectSteps` (`systemMessage`) factual `npm ci` status line; fail open with sanitized stderr (`REQ-HRN-044`) | v0.1 |
| `0027` | `credential-guard` | `credential-guard-ag` | `PreToolUse` (`read_file`, `run_command`, `call_mcp_tool`, `mcp_.*`) | Exit 0 `{"decision":"deny","reason":"..."}`; fail closed on internal error (`REQ-HRN-274`, `REQ-SEC-164`) | v0.1 |
| `0028` | `corpus-guard` | `corpus-guard-ag` | `PreToolUse` (`write_file`, `edit_file`) | Exit 0 `{"decision":"deny","reason":"..."}`; fail closed on internal error (`REQ-HRN-274`, `REQ-HRN-012`) | v0.1 |
| `0029` | `test-first` | `test-first-ag` | `PreToolUse` (`write_file`, `edit_file`) | Exit 0 `{"decision":"deny","reason":"..."}` in `enforce` mode, or allow plus observe log (`agents/gate-modes.json`); fail open on internal error | v0.1 |
| `0030` | `format-on-edit` | `format-on-edit-ag` | `PostToolUse` (`write_file`, `edit_file`) | `overwriteResult` preserving original `result` (or `{}` where strict protojson omits overwrite); fail open | v0.1 |
| `0031` | `lint-on-edit` | `lint-on-edit-ag` | `PostToolUse` (`write_file`, `edit_file`) | `overwriteResult` preserving original `result`; fail open | v0.1 |
| `0032` | `decision-consistency` | `decision-consistency-ag` | `PostToolUse` (`write_file`, `edit_file` on `docs/decisions.md` or `docs/design-principles.md`) | `overwriteResult` reminder preserving original `result`; fail open | v0.1 |
| `0033` | `session-attestation` | `session-attestation-ag` | `SessionStart` (writes `<git-common-dir>/agent-attestation/<UUID>.json`) | Empty `{}` or `injectSteps` diagnostic; preserves `#177` v0.0 parent/child identity and write-free probe commitments | v0.0 / v0.1 |
| `0034` | `engineering-status` | `engineering-status-ag` | `SessionStart` (top-level session) | `injectSteps` (`systemMessage`) offline snapshot from `status.json`, `features.json` and `progress.md` (`#202`, `REQ-PRC-123`) | v0.0 / v0.1 |
| `0035` | `pr-preflight` | `pr-preflight-ag` | `PreToolUse` (`run_command` matching `gh pr create` and `gh pr edit`) | Exit 0 `{"decision":"deny","reason":"..."}` on failed preflight (`REQ-HRN-274`); gated on `REQ-DLV-023` shell-hook reach (`#310`, `#314`, `REQ-HAG-010`) | v0.0 / v0.1 |

## REF-0020-02

Headless CLI canary sessions run on 2026-12-13 by mission `65ce-13-4-rfc0020`
(Claude Code) on `agy` 1.5.30 with `gemini-4-carbon-low`, in temporary
repositories built from `origin/main` tracked files (`8a736cd`), one SHA-1 and
one SHA-256, under `env -i` with LaunchAgent variables and `--settings`.
Canaries were planted in root `AGENTS.md`, `CLAUDE.md`,
`.agents/rules/design-principles.md` and the body and `description` of
`.agents/rules/harness.md`, alongside a temporary `SessionStart` and
`PreToolUse` probe hook logging event names, IDs and file basenames. Nothing
wrote under `~/.gemini/`.

| Session | Allow list | Observed result (`agy` 1.5.30 CLI only) |
| --- | --- | --- |
| s1, SHA-1, canaries and two reads | `read_file` | Exit 0 in 19 s, 31,063 tokens; printed `AGENTS.md`, `always_on` and `description` canaries; omitted `CLAUDE.md` and rule-body canaries; read `probe-target.txt`; `credential-guard` denied `.env.probe` as a tool error; probe hook logged `SessionStart` with equal IDs and `transcript_full.jsonl`, and `PreToolUse` `read_file` with argument `Path` |
| s2, SHA-1, delegate to `code-reviewer` | `read_file(*)` | Exit 0, status `SUCCESS`, empty `response`; parent first tried `ls` on home-directory instruction files from the maintainer's global bootstrap rule, and `request-review` refused it into `result.denied_actions`; no subagent started; `PreToolUse` fired for `run_command` |
| s3, SHA-256, delegate to `code-reviewer` | `read_file(*)` | Exit 3 in 3 s: `RESOURCE_EXHAUSTED` (429), individual quota reached, reset reported 91 hours away; `SessionStart` hooks fired before quota termination |

Observed `stream-json` facts from `agy` 1.5.30 canaries:

- `init.tools` reports legacy tool names (`view_file`, `write_to_file`,
  `replace_file_content`), while hooks and `step_update.tool_name` report
  `read_file`, `write_file` and `edit_file`; graders read
  `step_update.tool_name`.
- `read_file` passes its path in `Path`; `run_command` passes its command in
  `CommandLine`.
- A session can exit 0 with status `SUCCESS` and an empty `response` (s2), so
  graders inspect canaries and tool steps rather than exit code alone.
- A permission soft-deny exits 0 and appends
  `{"action":"command","display_name":"Bash"}` to `result.denied_actions`; a
  `PreToolUse` hook denial appears as a `step_update` tool error
  (`REQ-HAG-005`).

## REF-0020-03

Surface evidence separation between Antigravity CLI (`agy`) and Antigravity
App (`Antigravity 2.0`) (`REQ-HEN-012`, `REQ-HEN-020`, `D2882-013`).

| Evidence source | Surface | Verified scope | Unverified or failed scope |
| --- | --- | --- | --- |
| Research [40ff-1](../../research/40ff-1-agy-mech-mechanisms.md) probes 1 to 6 (`agy` 1.5.28) | CLI (`agy`) and App 2.0 workspace file parity | Workspace rule loading (`AGENTS.md`, `always_on`, `model_decision`), `trigger: glob` non-injection, `.agents/settings.json` ignored, `invoke_subagent` and `--agent` loading, `SessionStart` IDs | Print-mode timeouts, quota exhaustion, SHA-256 `PreToolUse`/`PostToolUse` hook invocation, Windows and Linux paths |
| Mission `65ce-13-4` canaries s1 to s3 (`agy` 1.5.30, 2026-12-13) | CLI (`agy`) on macOS arm64 | LaunchAgent `env -i` keyring sign-in, `AGENTS.md`/`always_on`/`model_decision` delivery, `credential-guard` denial as tool error, `denied_actions` permission soft-deny, global rule leakage, `RESOURCE_EXHAUSTED` exit 3 | Subagent launch on 1.5.30 (s2 started no child; s3 hit quota), empty-`HOME` sign-in (`REQ-HAG-008`), App 2.0 interactive UI |
| Antigravity probes `1d6c-1`, `1d6c-11`, `f026-1`, `f026-2` (Antigravity 2.0, macOS arm64) | App 2.0 on macOS arm64 | `read_file` 800-line / 46,080-byte cap, 7 of 9 global rule paths auto-loading with zero restart, `self` nesting through depth 10, `research` 9-tool set, `run_workflow` 22-tool `self` agent, mandatory `send_message` handback | `browser` subagent `<user_rules>` inheritance, global `hooks.json` live auto-load, Windows and Linux App paths, `/compact` verbatim preservation |
| Dec 18 checks at `257a7795` | CLI (`agy`) on macOS arm64 | Credited strictly within the executed check scope on `257a7795` | `#151` probe failed on ingest guidance; does not qualify App 2.0, `pr-preflight` shell reach (`#310`), or empty-`HOME` isolation (`#274`) |
