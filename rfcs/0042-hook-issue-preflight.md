# RFC-0042: Hook — issue-preflight

- Status: Proposed
- Created: 2026-12-27
- Authors: mission M2ffd-007-rfc0041-rfc0042-issue-governance (OpenCode) for
  session commander 2ffd and the maintainer
- Supersedes:
- Superseded by:

Versions:

- v1.0 (2026-12-27, mission M2ffd-007-rfc0041-rfc0042-issue-governance) states
  the initial proposal for the single-purpose `issue-preflight` `PreToolUse`
  hook, five-harness shared core and native I/O adapters, GitHub MCP
  issue-mutation denies, inline pre-emission validation and compliance logging
  (`D8efc-003`, `D8efc-004`, `D2ffd-004` to `D2ffd-006`, v0.0).

## Summary

Intercept `gh issue create`, `gh issue new` and `gh issue edit` across all five
v0.0 harnesses via one pure TypeScript core invoking `RFC-0041`'s offline
`issue-lint` directly through `node`, paired with GitHub MCP `create_issue` and
`update_issue` denies so `gh` stays the single gated issue-mutation channel
(`#425`).

## Motivation

GitHub Actions `.github/workflows/issues.yml` ([RFC-0041](0041-github-issue-governance.md))
runs only after an issue is already published on GitHub. Without a local
`PreToolUse` gate, coding agents publish malformed bodies, inline `--body`
text, forbidden `--label rfi` filings, session-relative shorthand (`D8326-024`)
or `P11` leaks before CI comments appear, and agents could bypass shell
validation altogether through GitHub MCP `create_issue` or `update_issue` tools
(`D8efc-003`, `D2ffd-006`) (S1, S2).

Under `P23`, each hook owns one focused specification defining its events,
matchers, native I/O, exceptions, pre-emission checks, logging and rollback
inline (`D2432-006`, `D2432-007`, `Df9cf-038`, `Df9cf-056`, `Df9cf-057`) (S1).
An independent governance compliance audit of Proposed `RFC-0035` (`pr-preflight`,
`M2ffd-003`, `VERDICT: fail`, excluded as a template per `D8efc-003`) proved
that copying unaccepted hook proposals introduces binding dependence on
unaccepted RFCs, missing Windows `PowerShell` matchers, undocumented Antigravity
allow payloads, omitted `D65ce-053` SHA-256 disclosures and missing OpenCode
support (S3). This RFC therefore builds `issue-preflight` strictly on Accepted
RFCs (`RFC-0000`, `0004`, `0005`, `0007`, `0008`, `0013`, `0014`, `0015`,
`0016`, `0021`), active settled decisions and co-designed
[RFC-0041](0041-github-issue-governance.md) across all five v0.0 harnesses
(`D8efc-004`) (S1, S4, S5, S6).

## Requirements

Requirements reserve `REQ-HOK-600` to `REQ-HOK-649` in the
[RFC index](README.md#requirement-id-ranges) (`D2ffd-004`, v0.0) (S1, S7). All
requirements target `v0.0` coherently (`D717a-005`) and pair every failure
condition with its diagnostic, owner, repair action and retest (`REQ-GOV-020`,
`D40ff-008`).

| ID | Requirement (EARS) | Target |
| --- | --- | --- |
| REQ-HOK-600 | The repository shall implement `evaluateIssuePreflight` as one pure TypeScript core in `tools/agent-hooks/src/issue-preflight/` that parses shell commands via quote-aware non-executing tokenization (covering `gh`, `gh.exe`, path-qualified `gh`, leading environment variable assignments and compound chains split on `&&`, `\|\|`, `;`, `\|` or newlines), resolves the effective repository or linked-worktree root from `cd` targets or payload `cwd`, passes through invocations targeting foreign repositories via `-R`/`--repo` other than `nobul-tech/viewsesh` or non-viewsesh working directories without applying viewsesh issue rules, and validates viewsesh `gh issue create`, `gh issue new` and `gh issue edit` commands by invoking `RFC-0041`'s offline `issue-lint` directly via `node` with an `argv` array (zero subshell) and with all `GIT_*`, `GH_TOKEN` and `GITHUB_TOKEN` environment variables stripped (`P10`, `D7141-058`, `D65ce-043`, `D65ce-071`, `D8326-015`); if shell tokenization encounters unbalanced quotes or an unparseable `gh issue` segment inside `nobul-tech/viewsesh`, then the hook shall deny with a sanitized diagnostic naming the syntax error, owner (`author`), single-command `--body-file` repair and `npm run check:issue` retest (`D40ff-008`). [example] [environment] | v0.0 |
| REQ-HOK-601 | When intercepting `gh issue create` or `gh issue new` targeting `nobul-tech/viewsesh` (`gh 2.108.0` flag grammar, S8), `evaluateIssuePreflight` shall accept short, long, attached (`--flag=val`, `-tval`, `-Ffile`) and separate flag spellings, forward extracted `--title`/`-t`, `--body-file`/`-F`, `--type`, `--milestone`/`-m`, `--label`/`-l`, `--blocked-by`, `--blocking` and `--parent` values to `RFC-0041` `issue-lint --mode create --require-agent-session`, and deny before execution: missing, blank, missing-value or repeated `--title`/`-t`; inline `--body`/`-b`; stdin `-F -`/`--body-file=-`; `--web`/`-w`, `--editor`/`-e`, `--template`/`-T` or `--recover`; `--attach` without a valid `--body-file`; missing `--body-file`/`-F`; missing `--type` or `--milestone`/`-m`; `--label` containing `rfi` (including comma-separated values); or contradictory `--blocked-by X --blocking X` (`D2ffd-006`); if any flag rule fails, then the hook shall deny naming each offending flag, owner (`author`), exact `--body-file` command repair and `npm run check:issue` retest (`D40ff-008`). [example] | v0.0 |
| REQ-HOK-602 | When intercepting `gh issue edit` targeting `nobul-tech/viewsesh` (`gh 2.108.0` flag grammar, S8), `evaluateIssuePreflight` shall route strictly by branch: (a) body-file edit (`--body-file <file>` or `-F <file>`, with or without `--title` or metadata) invokes `issue-lint --mode edit --require-agent-session` on the file plus supplied metadata; (b) title-only edit (no body flag) validates `--title`/`-t` rules (`REQ-ISS-004`) without requiring `--body-file`; (c) pure metadata-only edit (zero body or title flags) passes valid flag updates without `--body-file` while denying `--add-label rfi`, `--remove-milestone`, `--remove-type`, CLI self-blocking (`--issue N --add-blocked-by N`) and contradictory `--add-blocked-by X --add-blocking X`; and (d) forbidden body or title forms (`--body`/`-b`, `-F -`, `--attach` without `--body-file`, missing-value, blank or repeated `--title`) deny before execution (`D2ffd-006`); if any edit check fails, then the hook shall deny naming the violated flag or rule, owner (`author`), concrete `gh issue edit --body-file` repair and `npm run check:issue` retest (`D40ff-008`). [example] | v0.0 |
| REQ-HOK-603 | Before reading any `--body-file` (`-F`) argument, `evaluateIssuePreflight` shall resolve the path against the effective command working directory, inspect it with `lstat` refusing symlinks, FIFOs, sockets, device nodes and directories, and enforce a strict `256 KiB` byte cap before decoding UTF-8 (`P10`, `P11`); if the target is missing, unreadable, a symlink, a non-regular file or exceeds `256 KiB`, then the hook shall deny with a sanitized diagnostic (`REQ-HRN-044`, `REQ-HRN-071`) naming the failure class, owner (`author`), regular-file repair inside session scratch and `npm run check:issue` retest (`D40ff-008`). [example] | v0.0 |
| REQ-HOK-604 | When `evaluateIssuePreflight` runs `issue-lint`, it shall route exit `0` to allow and exits `1` (lint findings) or `2` (CLI flag/usage violation) to deny naming every violation, owner (`author`), fix and `npm run check:issue` retest, while enforcing a hook-internal child timeout of `10 s` strictly shorter than every native harness hook timeout (`15 s` to `30 s`, S9); if the child process times out at `10 s`, crashes, exits `3` (internal error) or fails to load, then the hook shall emit one sanitized fail-open warning (`REQ-HRN-044`, `REQ-HRN-071`, redacting home paths, emails, tokens and control/bidi chars) naming the error class, the authoritative `.github/workflows/issues.yml` backstop, owner (`hook maintainer`) and `npm run check` retest while allowing execution, and if a harness kills the hook via its native timeout, then the `RFC-0014` evaluation runner (`Df9cf-038`) shall record the timeout failure and direct `hook maintainer` to optimize and retest (`D40ff-008`, `D65ce-021`). [example] [environment] | v0.0 |
| REQ-HOK-605 | The repository shall wire `evaluateIssuePreflight` across all five v0.0 harnesses via thin native adapters generated and checked by `npm run agents:sync` conforming to the inline native I/O contracts in [Five-harness native I/O](#five-harness-native-io-and-matchers-req-hok-605-606): Claude Code `.claude/settings.json` `PreToolUse` matching `Bash\|PowerShell`; Cursor agent CLI 2.x `PreToolUse` (`run_terminal_command` via `.claude/settings.json`) and `.cursor/hooks.json` `beforeShellExecution` with `cursor_version` duplicate suppression (`REQ-HRN-025`); Antigravity `.agents/hooks.json` `PreToolUse` matching `run_command\|call_mcp_tool\|mcp_.*` emitting empty stdout (`""`, exit `0`) on allow/non-match and exit-0 JSON `{"decision":"deny","reason":"..."}` on deny (`REQ-HRN-287`, leaving fail-closed `REQ-HRN-274` strictly to `corpus-guard` and `credential-guard`); Codex `.codex/hooks.json` `PreToolUse` (`tool_name === "Bash"` or `mcp__*`) returning `{}` on allow and `hookSpecificOutput.permissionDecision: "deny"` on deny; and OpenCode V2 in-process TypeScript plugin/permission wiring coordinated with `#431` (`opencode.jsonc`, qualifying CLI/TUI and Desktop separately per `D2882-024`, `D8efc-004`); if any adapter drifts from `agents/` or encounters malformed non-object stdin JSON, then `agents:sync -- --check` shall fail naming the adapter, owner (`hook maintainer`), `npm run agents:sync` repair and retest, while malformed live stdin fails open with a sanitized warning naming `.github/workflows/issues.yml` (`D2432-006`, `Df9cf-056`, `D40ff-008`). [example] [environment] | v0.0 |
| REQ-HOK-606 | To keep `gh` and `issue-preflight` as the single gated issue-mutation channel (`D8efc-003`, `D2ffd-006`, `#309`), the repository shall deny GitHub MCP `create_issue` and `update_issue` calls (covering `mcp__github__create_issue`, `mcp__github__update_issue`, `Mcp(github:create_issue)` and `Mcp(github:update_issue)`) across all five v0.0 harnesses while preserving GitHub MCP read operations (`get_issue`, `list_issues`, `search_issues`, `list_issue_comments`) as benign controls: via `.claude/settings.json` `permissions.deny` for Claude Code and Cursor 2.x (enabled by `RFC-0041` `REQ-ISS-015` narrowing `tools/repo-settings/src/schema.ts` `DENY_MCP_RE`), `.agents/hooks.json` `PreToolUse` (`call_mcp_tool\|mcp_.*`) for Antigravity, `.codex/hooks.json` `PreToolUse` (`mcp__*`) for Codex, and `opencode.jsonc` permission/plugin rules for OpenCode (`#431`, `D8efc-004`); if any harness drops a required MCP issue-mutation deny or blocks a read control, then `npm run agents:sync -- --check`, `npm run repo:settings -- --check` or hook unit tests shall exit non-zero naming the harness, tool, owner (`hook maintainer`), repair and `npm run check` retest (`D40ff-008`). [example] [environment] | v0.0 |
| REQ-HOK-607 | Before enabling `enforce` mode on any harness surface (qualifying CLI/TUI and Desktop/App separately per `D2882-024`), the repository shall record isolated native reach proof capturing OS/arch, harness build version and Git object format (`sha256` vs `sha1`, `Df9cf-001`, `RFC-0016`) alongside both a denied invalid `gh issue` invocation and an allowed benign control (`gh issue view` and GitHub MCP read), verify order-independent concurrent `PreToolUse` execution alongside `credential-guard`, `corpus-guard` and `test-first` on Apple-silicon macOS, Windows 11 and Ubuntu LTS (`P4`, `D7141-058`), and explicitly document `D65ce-053` SHA-256 project-hook loading gaps (Cursor 2.x and Antigravity watcher) with compensating controls (`npm run check:issue` + `.github/workflows/issues.yml`), routing any unverified-surface gap and retest trigger to `RFC-0004` (`T15`, `T16`) and `RFC-0014` (`P8`); if a surface fails reach or concurrent conflict checks, then enforcement stays inactive on that surface, the failure names the surface, Git object format and owner (`session commander`), and re-verification via the surface reach probe is required before activation (`D40ff-008`). [example] [environment] | v0.0 |
| REQ-HOK-608 | Before emitting any stdout or stderr payload, `issue-preflight` shall run five inline pre-emission checks (`D2432-007`, `Df9cf-057`, `P23`): (1) valid UTF-8 with zero NUL, control or bidi characters (`REQ-HRN-071`); (2) valid JSON matching the active harness output schema when stdout is non-empty; (3) serialized byte length `<= 8,192` bytes containing zero raw issue bodies or unbounded file dumps (`D8326-009`); (4) `REQ-HRN-044` redaction verifying zero home paths, personal emails, secret prefixes or raw shell commands; and (5) valid repo-relative paths and permanent rule IDs (`D8326-024`); if any pre-emission check fails in tests or qualification, then the run shall fail naming the failed step, owner (`hook maintainer`), repair and `npm run check` retest, and if a failure occurs in a live session, then the hook shall withhold the corrupted payload and emit one pre-validated static fail-open warning naming `issue-preflight`, `.github/workflows/issues.yml`, owner (`hook maintainer`) and `npm run check` retest (`D40ff-008`). [property] [environment] | v0.0 |
| REQ-HOK-609 | For every intercepted `gh issue` or blocked GitHub MCP issue-mutation call, `issue-preflight` shall append one UTF-8 JSON Lines compliance record to `<git-common-dir>/viewsesh-hooks/issue-preflight.jsonl` (overridable via `VIEWSESH_HOOK_LOG_DIR` strictly to a temporary directory in tests so `npm run check:leaks` stays clean, `D65ce-043`, `D2882-007`) containing strictly `schemaVersion`, UTC `timestamp`, `harness`, `surface`, `operation` (`create`\|`edit`\|`mcp`), `decision` (`allow`\|`deny`\|`warn-allow`), `exitCode`, `ruleIds`, `validationOutcome`, `durationMs` and `repoScope` (`viewsesh`\|`foreign`) with zero raw commands, issue bodies, titles, tokens, emails or home paths (`REQ-HRN-044`), pruning records older than 30 days (`RFC-0013`, `P9`); if a log write fails or a test detects a leaked field, then live execution shall fail open with one sanitized stderr warning naming the log failure for `hook maintainer` while unit tests exit 1 directing redaction repair and `npm run check` retest (`D40ff-008`). [example] [environment] | v0.0 |
| REQ-HOK-610 | Because `.github/workflows/issues.yml` enforces the identical `RFC-0041` linter on GitHub, `issue-preflight` shall ship directly in `enforce` mode on every surface verified under `REQ-HOK-607` (`RFC-0016` "Gates born in enforce", `D65ce-021`) while unverified surfaces remain on CI-backstop/advisory status tracked in `RFC-0004` and `RFC-0014`, verified by five-harness `RFC-0014` behavioral evaluations proving blocked invalid `gh issue` calls, blocked MCP `create_issue`/`update_issue`, allowed valid `--body-file` calls and allowed foreign `-R` pass-through (`Df9cf-055`); if a surface regression or false-positive block hits `main`, then the `session commander` shall roll back by setting `issue-preflight` to `observe` or removing the regressing harness entry in a fix PR (leaving `.github/workflows/issues.yml` active), record root cause and rerun `npm run check` plus the surface reach probe before restoring `enforce` (`D40ff-008`). [example] [environment] | v0.0 |

## Design

### Scope and single-purpose boundary (`REQ-HOK-600`, `P23`)

`issue-preflight` owns shell command interception, `gh issue` flag parsing,
`--body-file` filesystem safety, five-harness native I/O, GitHub MCP
single-path denies, five-step pre-emission validation and compliance logging
(`FIG-0042-01`, `FIG-0042-02`). All issue-body schema, heading, anti-pattern
and `P11` rules stay exclusively in `RFC-0041`'s
`tools/repo-check/src/issue-lint.ts` (`P17`). This RFC has zero normative
dependence on unaccepted `Proposed` RFCs; any reference to `Proposed`
`RFC-0017`–`0020`, `0023` or `0039` (`#431`) is a non-normative coordination
pointer only (`P19`, `D2432-001`).

### Complete `gh issue` command and flag routing (`REQ-HOK-600` to `603`)

Verified directly against live `gh 2.108.0` (`2026-12-28T03:11:35Z`, S8),
`evaluateIssuePreflight` inspects every command segment in a compound shell
invocation:

| Invocation class | Examples | Action |
| --- | --- | --- |
| Foreign repository | `gh -R nobul-tech/aitools issue create ...`, `gh issue edit 1 --repo org/other` | Explicit pass-through (`repoScope: "foreign"`, exit `0` allow); never apply viewsesh rules to another repo (`D65ce-071`, `D8326-015`). |
| Non-mutating `gh issue` | `gh issue view 425 --json ...`, `gh issue list`, `gh issue status` | Pass-through (exit `0` allow). |
| `gh issue create` / `new` | `gh issue create --type Task --milestone v0.0 --title "..." --body-file <f>` | Validate required/forbidden flags (`REQ-HOK-601`), verify `--body-file` via `lstat` + `256 KiB` cap (`REQ-HOK-603`), run `node tools/repo-check/src/issue-lint.ts --mode create --require-agent-session ...` with `GIT_*`/`GH_TOKEN`/`GITHUB_TOKEN` stripped. |
| `gh issue edit` (body file) | `gh issue edit 425 --body-file <f> [--title "..."]` | Verify `--body-file` (`REQ-HOK-603`), run `issue-lint.ts --mode edit --require-agent-session` on file + supplied flags (`REQ-HOK-602(a)`). |
| `gh issue edit` (title only) | `gh issue edit 425 --title "governance: tighten ..."` | Run `issue-lint.ts --mode edit-title` on supplied title without requiring `--body-file` (`REQ-HOK-602(b)`). |
| `gh issue edit` (metadata only) | `gh issue edit 425 --add-blocking 426`, `--milestone v0.0`, `--add-label rfc` | Pass valid updates without `--body-file`; deny `--add-label rfi`, `--remove-milestone`, `--remove-type`, self-blocking (`--issue N --add-blocked-by N`) and contradictory `--add-blocked-by X --add-blocking X` (`REQ-HOK-602(c)`). |
| Forbidden body / title forms | `--body`/`-b`, `-F -`, `--web`/`-w`, `--editor`/`-e`, `--template`/`-T`, `--recover`, `--attach` without `--body-file`, blank/missing/repeated `--title` | Deny immediately (`exit 2` category) naming each flag and `--body-file` repair (`REQ-HOK-601`, `602(d)`). |

Worktree resolution follows `cd <path>` segments preceding `gh` (falling back
to payload `cwd` then `findRepoRoot`), resolving `--body-file` relative to that
working directory (`REQ-HOK-600`, `603`). If `issue-lint` defines an explicit
override flag in future amendments, `issue-preflight` exposes parity via
environment or file-level audited waivers (`<!-- issue-lint-allow: ... -->`) so
agents never hit an unresolvable hook deadlock (`RFC-0041` `REQ-ISS-011`).

### Five-harness native I/O and matchers (`REQ-HOK-605`, `606`)

All five v0.0 harnesses call the same `evaluateIssuePreflight` core through
thin surface adapters (`FIG-0042-02`, S9):

| Harness | Config & event matcher | Input fields & alias precedence | Allow / non-match output | Deny output | MCP `create_issue`/`update_issue` deny |
| --- | --- | --- | --- | --- | --- |
| **Claude Code** | `.claude/settings.json` `PreToolUse` `Bash\|PowerShell` (timeout `15 s`) | `tool_input.command` (primary) -> `command`; `cwd` -> `process.cwd()` | Exit `0`, empty stdout `""` | Exit `2`, sanitized reason on stderr (or `hookSpecificOutput` JSON deny) | `.claude/settings.json` `permissions.deny` (`mcp__github__create_issue`, `mcp__github__update_issue`) |
| **Cursor agent CLI 2.x** | `.claude/settings.json` `PreToolUse` (`run_terminal_command`) + `.cursor/hooks.json` `beforeShellExecution` (timeout `15 s`) | `tool_input.command` -> top-level `command`; suppress duplicate fire when `cursor_version` present (`REQ-HRN-025`) | Exit `0`, empty stdout `""` | Exit `2`, sanitized reason on stderr (or JSON deny per event) | `.claude/settings.json` `permissions.deny` (`mcp__github__create_issue`, `mcp__github__update_issue`, `Mcp(github:...)`) |
| **Antigravity** | `.agents/hooks.json` `PreToolUse` `run_command\|call_mcp_tool\|mcp_.*` (timeout `15 s`) | `toolCall.args.CommandLine` -> `toolCall.args.command`; MCP `toolCall.name` + `toolCall.args`; `cwd` | Exit `0`, empty stdout `""` (matching `agyAllow()`, `REQ-HRN-287`) | Exit `0`, stdout `{"decision":"deny","reason":"..."}` (`REQ-HRN-287`) | Same `.agents/hooks.json` `PreToolUse` matcher inspecting `call_mcp_tool\|mcp_.*` |
| **Codex** | `.codex/hooks.json` `PreToolUse` `*` (`tools/agent-hooks/src/codex.ts`, timeout `30 s`) | `tool_name === "Bash"` -> `tool_input.command`; `tool_name.startsWith("mcp__")` | Exit `0`, stdout `{}` | Exit `0`, stdout `{"hookSpecificOutput":{"hookEventName":"PreToolUse","permissionDecision":"deny","permissionDecisionReason":"..."}}` | Same `codex.ts` `PreToolUse` branch inspecting `tool_name` (`mcp__github__create_issue`, `mcp__github__update_issue`) |
| **OpenCode V2** | `opencode.jsonc` + in-process TS plugin coordinated with `#431` (timeout `15 s`) | In-process tool hook payload (`tool`, `args.command`, `cwd`) invoking `evaluateIssuePreflight` directly | Return allow (no throw / empty override) | Return/throw sanitized deny decision matching `#431` plugin API | `opencode.jsonc` permission deny + in-process plugin guard (`#431`, CLI/TUI & Desktop qualified separately) |

Field-alias conflict rule: when both primary and fallback command keys appear
with distinct non-empty strings, the primary key for that harness wins and a
sanitized diagnostic is logged to `issue-preflight.jsonl`. Empty stdin (`""`)
passes through as non-match (exit `0`); non-object or malformed JSON stdin
fails open with one sanitized warning naming `.github/workflows/issues.yml`
(`REQ-HOK-605`).

### SHA-256 gap, pre-emission checks and logging (`REQ-HOK-607` to `609`)

`viewsesh` uses SHA-256 Git object format (`Df9cf-001`). Under `D65ce-053`,
Cursor agent CLI 2.x loads zero project hooks in SHA-256 repositories (`#219`),
and Antigravity's watcher hits `unknown extension: objectformat` on SHA-256
checkouts (S1, S3). `REQ-HOK-607` therefore requires recording Git object
format in every reach qualification record, keeps unverified SHA-256 surfaces
protected by compensating controls (`npm run check:issue` +
`.github/workflows/issues.yml`), and routes the unverified-surface risk and
upstream retest trigger to `RFC-0004` (`T15`, `T16`) and `RFC-0014` (`P8`).

Every hook reply passes the five inline pre-emission checks of `REQ-HOK-608`
before writing stdout/stderr. Unlike stateless claims, `issue-preflight` writes
structured, privacy-stripped JSONL audit entries strictly to
`<git-common-dir>/viewsesh-hooks/issue-preflight.jsonl` (`VIEWSESH_HOOK_LOG_DIR`
in tests, `REQ-HOK-609`), keeping the working tree, real `HOME` and
`npm run check:leaks` completely clean (`D65ce-043`, `D2882-007`).

## Alternatives

- **Do Nothing (rely solely on GitHub Actions `.github/workflows/issues.yml`):**
  Rejected (`D8efc-003`); allows `P11` leaks, session shorthand and broken
  bodies to publish on the public repository before CI runs, forcing manual
  post-publication cleanup.
- **Fail closed on internal hook crashes or timeouts:** Rejected (`D65ce-021`,
  `RFC-0016` `REQ-DLV-021`); a broken hook or transient Node timeout would
  block emergency issue filing when `.github/workflows/issues.yml` provides the
  authoritative post-creation backstop.
- **Embed issue-schema rules directly inside `tools/agent-hooks/`:** Rejected
  (`P17`, `P23`); duplicates `RFC-0041` `issue-lint.ts` and creates local-vs-CI
  drift.
- **Copy `Proposed` `RFC-0035` (`pr-preflight`) as a template:** Rejected
  (`D8efc-003`, `M2ffd-003` `VERDICT: fail`); would inherit 15 blocking defects
  including unaccepted `Proposed` dependencies and four-harness lock-in (S3).
- **Concrete drawbacks and reversal triggers:** (1) Spawning direct `node` for
  `issue-lint.ts` adds ~100–250 ms latency per `gh issue` call; revisit by
  importing `evaluateIssueLint` in-process if median `durationMs` exceeds
  `1,000 ms` across 30 days of `issue-preflight.jsonl`. (2) Maintaining five
  surface adapters adds harness sync surface; revisit if OpenCode or Codex
  adopts a shared cross-harness hook protocol. (3) Fail-open on exit `3` means
  broken hooks rely on Actions comments + M4's 7-day sweep; tighten only if
  `> 2` `P11` leaks escape via hook crashes in 90 days.

## Security and privacy

- **Hostile shell and file inputs (`P10`, `RFC-0004` T15, T16):** Command
  strings are parsed without shell evaluation (`exec`/subshell never called),
  `issue-lint.ts` runs via direct `node` `argv` with `GIT_*`, `GH_TOKEN` and
  `GITHUB_TOKEN` stripped, and `--body-file` enforces `lstat` non-symlink
  regular-file checks and a `256 KiB` cap before reading (`REQ-HOK-600`, `603`).
- **Sanitized output and logs (`P11`, `REQ-HRN-044`, `071`):** All warnings,
  denials and JSONL compliance logs strip home paths, emails, secrets, raw
  commands, issue bodies and control/bidi characters, verified by the inline
  five-step pre-emission validator (`REQ-HOK-604`, `608`, `609`).
- **Residual risks (tracked in `RFC-0004` T15 and T16):**
  1. *Opaque shell wrappers and direct REST calls:* Commands hidden inside
     `sh -c "$CMD"`, `$VAR` expansion, `$(...)`, PowerShell `&` invocation, or
     raw `curl`/`gh api` calls to `/issues` bypass static command-name
     tokenization. Mitigated by `issue-writer` training, `RFC-0014` behavioral
     evals and `.github/workflows/issues.yml` post-creation checks.
  2. *`D65ce-053` SHA-256 unloaded project hooks:* Cursor agent CLI 2.x (and
     Antigravity watcher on SHA-256 repos) may skip project hooks until vendor
     fixes ship (`#219`). Mitigated by `npm run check:issue`, Actions and M4.
  3. *Fail-open on exit `3` / native timeout:* A crashed or killed hook allows
     the `gh issue` command through, relying on `.github/workflows/issues.yml`
     (which comments post-creation rather than preventing creation) and M4's
     7-day sweep.
  4. *Non-`github` MCP server aliases:* Custom user-configured MCP servers
     pointing at GitHub under an alternate server name bypass `mcp__github__*`
     denies; mitigated by `AGENTS.md` and `RFC-0014` evaluations.

## Test plan

Requirements map to three planned feature groups (`F-HOK-600` to `F-HOK-602`,
marked `failing` in `docs/features.json` pending acceptance and proof under
`P8`, tracked in `#425`). Detailed environment, unit, property, conformance,
concurrent-hook and five-harness behavioral cases plus negative controls live
in
[0042-hook-issue-preflight-test-plan.md](../docs/engineering/rfcs/0042-hook-issue-preflight-test-plan.md)
(`TC-0042-01` for `[environment]` proofs and `TC-0042-02` for unit, property,
conformance and `RFC-0014` behavioral verification across `REQ-HOK-600` to
`REQ-HOK-610`).

## Unresolved questions

None. OpenCode V2 native plugin hook execution syntax coordinates directly with
`#431` (`Proposed` `RFC-0039`, non-normative coordination pointer) while
`evaluateIssuePreflight`'s pure TypeScript interface and permission rules are
fully specified here (`D8efc-004`, `D2ffd-006`).

## Supplements

- [0042-hook-issue-preflight-diagrams.md](../docs/engineering/rfcs/0042-hook-issue-preflight-diagrams.md):
  `gh issue` interception, flag routing, pre-emission validation and logging
  flow (`FIG-0042-01`) and five-harness shared core plus MCP single-path
  architecture (`FIG-0042-02`).
- [0042-hook-issue-preflight-test-plan.md](../docs/engineering/rfcs/0042-hook-issue-preflight-test-plan.md):
  environment and native-surface reach verification (`TC-0042-01`) and unit,
  property, conformance and behavioral verification matrix (`TC-0042-02`).

## Sources

- S1: `docs/decisions.md` at `1b54c025` (`D40ff-008`, `D65ce-021`, `043`,
  `053`, `071`, `D7141-058`, `D717a-005`, `D2432-001`, `006`, `007`,
  `D2882-007`, `024`, `Df9cf-001`, `038`, `055`, `056`, `057`, `D8326-009`,
  `015`, `024`, `D8efc-003`, `004`, `D2ffd-004` to `006`) and
  `docs/design-principles.md` at `1b54c025`.
- S2: GitHub issue `#425` (`gh issue view 425 --json number,title,body`),
  2026-12-28T03:11:35Z.
- S3: Independent governance compliance audit of Proposed `RFC-0035`
  (`M2ffd-003`, `VERDICT: fail`, `2026-12-27`), summarized in
  `docs/plans/425-github-issue-governance.md` at `1b54c025`.
- S4: Accepted `rfcs/0000-rfc-process.md` (v1.5), `rfcs/0004-threat-model.md`
  (T14–T16), `rfcs/0005-agent-harness.md` (`REQ-HRN-025`, `044`, `071`, `080`,
  `274`, `287`), `rfcs/0013-application-files-and-logging.md`,
  `rfcs/0014-harness-evaluation.md` and `rfcs/0015-agentic-development.md` at
  `ea587bde`.
- S5: Accepted `rfcs/0016-change-delivery-lifecycle.md` (v1.6, `REQ-DLV-020`
  to `023`, "Gates born in enforce") and
  `rfcs/0021-developer-experience-and-releases.md` (v1.6, Sources standard) at
  `ea587bde`.
- S6: Co-designed `rfcs/0041-github-issue-governance.md` (`REQ-ISS-001` to
  `017`) and `docs/engineering/rfcs/0041-github-issue-governance-reference.md`.
- S7: `rfcs/README.md` at `ea587bde`, Requirement ID ranges.
- S8: `gh --version` (`gh version 2.108.0 (2026-12-16)`), `gh issue create
  --help` and `gh issue edit --help`, 2026-12-28T03:11:35Z.
- S9: Live harness hook configurations and implementations at `ea587bde`:
  `.claude/settings.json`, `.cursor/hooks.json`, `.agents/hooks.json`,
  `.codex/hooks.json`, `opencode.jsonc`, `tools/agent-hooks/src/agy-hook.ts`,
  `tools/agent-hooks/src/codex.ts`, `tools/agent-hooks/src/test-first.ts` and
  `tools/repo-settings/src/schema.ts`.
