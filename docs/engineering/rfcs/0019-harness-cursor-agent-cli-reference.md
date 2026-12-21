# RFC-0019 reference

- Status: Informative reference tables and empirical probe records for
  [RFC-0019](../../../rfcs/0019-harness-cursor-agent-cli.md) (`Proposed`)
- Created: 2026-12-21
- Authors: mission M6c72-002-rfc0019-cursor for M8326-006-native-harnesses
  (Antigravity), incorporating probe records from mission 65ce-13-5-rfc0019
  (Claude Code `65ce`, `D2882-013`, `D8326-004`)

Explanatory tables, Phase 8 hook mappings, launch-option rationales and
empirical probe records supporting RFC-0019 (`REF-0019-01` through
`REF-0019-04`).

## REF-0019-01

Phase 8 twelve-hook mapping (`RFC-0024` through `RFC-0035`) and Cursor agent
CLI 2.x tool-name normalization (`REQ-HEN-016`, `REQ-HEN-017`). Each shared
command under `tools/agent-hooks/src/<hook>/` receives raw stdin JSON from a
thin generated shim at `tools/agent-hooks/src/shims/<hook>-cu` invoked with
`--harness cursor`. Registrations live in `.claude/settings.json` while
`cursor_hook_entries` remains off in 2.0.15; `REQ-HRN-025` suppresses
duplicates in the Cursor editor when `.cursor/hooks.json` is active. In
SHA-256 repositories, `D65ce-053` (`nobul-tech/aitools#252`, `#219`) prevents
project hooks from loading until a vendor release fixes object-format support.

| RFC | Hook | Shim (`tools/agent-hooks/src/shims/`) | Native 2.x events | Target | Output and Cursor notes |
| --- | --- | --- | --- | --- | --- |
| `0024` | `required-context` | `required-context-cu` | `SessionStart`, `SubagentStart`, post-compaction equivalent | v0.0 | `SessionStart` output fails to reach tested 2.0.15 model (`#275` item 2); `SubagentStart` delivery to children unverified; `REQ-HRN-057` guide links and `.grok/rules/` compensate until verified (`#334`) |
| `0025` | `area-context` | `area-context-cu` | `PreToolUse` (`Write\|Edit\|Read\|Grep\|Bash`) | v0.0 | Blocked in SHA-256 checkouts by `D65ce-053` (`#219`); always-loaded `.claude/rules/*.md` remains active until verified migration completes (`REQ-HEN-021`) |
| `0026` | `dependency-check` | `dependency-check-cu` | `SessionStart` | v0.1 | Startup readiness separated from bootstrap diagnostics; blocked in SHA-256 checkouts by `#219` |
| `0027` | `credential-guard` | `credential-guard-cu` | `PreToolUse` (`Read\|Grep\|Bash`) | v0.1 | Supplements `.claude/settings.json` denies (`REQ-HCU-010`, `REQ-HRN-171`) and 2.x built-in sensitive-file list |
| `0028` | `corpus-guard` | `corpus-guard-cu` | `PreToolUse` (`Write\|Edit`) | v0.1 | Uses `onFailure: "block"` (`failClosed` in 2.x); `lefthook` `pre-commit` and CI compensate while `#219` is open |
| `0029` | `test-first` | `test-first-cu` | `PreToolUse` (`Write\|Edit`) | v0.1 | Covers 2.x `write` and `search_replace` (`#197`); `lefthook` and CI compensate while `#219` is open |
| `0030` | `format-on-edit` | `format-on-edit-cu` | `PostToolUse` (`Write\|Edit`) | v0.1 | Formats eligible writes; `npm run check` compensates while `#219` is open |
| `0031` | `lint-on-edit` | `lint-on-edit-cu` | `PostToolUse` (`Write\|Edit`) | v0.1 | Checks intended file revision without dropping native results; `npm run check` compensates while `#219` is open |
| `0032` | `decision-consistency` | `decision-consistency-cu` | `PostToolUse` (`Write\|Edit`) | v0.1 | Reminds bidirectional decision and principle cross-checks (`P20`); `npm run check` compensates while `#219` is open |
| `0033` | `session-attestation` | `session-attestation-cu` | `SessionStart`, `SubagentStart` | v0.0 / v0.1 | Preserves `#177` parent/child identity and write-free probes; `REQ-HCU-009` reads `GROK_SESSION_ID` and `GROK_HOME` session files when hooks stay unloaded |
| `0034` | `engineering-status` | `engineering-status-cu` | `SessionStart` | v0.0 / v0.1 | Preserves `#202` offline issue snapshot and `REQ-PRC-123` milestone line; `REQ-HRN-057` links compensate while `SessionStart` output stays unseen |
| `0035` | `pr-preflight` | `pr-preflight-cu` | `PreToolUse` (`Bash`) | v0.0 / v0.1 | Preserves `#314` create/edit title checks on `run_terminal_command`; `npm run pr:preflight` compensates while `#219` is open |

Tool-name and payload normalization observed in `agent` 2.0.15 (probe `q2`;
aitools `tool-ops-grok-build.md`, "Model calls"):

| 2.x `tool_name` | `tool_input` keys | Claude matchers that fire |
| --- | --- | --- |
| `write` | `file_path`, `content` | `Write\|Edit` |
| `search_replace` | `file_path`, `old_string`, `new_string` | `Write\|Edit` |
| `read_file` | `target_file` | `Read\|Grep` |
| `run_terminal_command` | `command`, `description` | `Bash` |

## REF-0019-02

Rationale for evaluation-launch flags and environment settings in `REQ-HCU-001`
and `REQ-HCU-002` (recovered from Claude Code `65ce`, mission
`65ce-13-5-rfc0019`):

- **`GROK_FOLDER_TRUST=0`**: loads project instructions, rules, skills,
  permission rules and hooks as a trusted folder does while leaving
  `~/.grok/trusted_folders.toml` byte-identical (note `65ce-13-3`, run
  `p1c-foldertrust0`; probes `q1` to `q3`). `REQ-HCU-007` verifies digests
  after every run.
- **Empty `HOME` with resolved `GROK_HOME`**: excludes `~/.claude`, `~/.cursor`
  and `~/.claude.json` so user rules, user hooks, user permission rules and
  user MCP servers stay out of evaluation runs while the cursor.com login under
  `GROK_HOME` signs in without copying credentials (probe `q1`). Satisfies
  `RFC-0014 REQ-HRN-159` and replaces the `ccprobe` naming interim (`#275`
  item 4).
- **`GROK_CURSOR_RULES_ENABLED=false`**: fixes the `.mdc` compatibility switch
  independently of `config.toml` so principles load once (65ce-13 ruling,
  review after).
- **Stripping `GROK_*` and `CURSOR_*`**: a shell inside a 2.x session exports
  about 30 variables (`GROK_SESSION_ID`, `GROK_PERMISSION_CLI_RULES`,
  `GROK_HOST_SERVER_REMOTE_SETTINGS_FILE` and peers; probe `q3`) that a child
  `agent` would inherit if left intact.
- **Stripping `XAI_API_KEY`**: prevents fallback billing to the Grok API
  outside the Cursor plan if the cursor.com login lapses.
- **`--no-memory` and `--no-auto-update` with `GROK_DISABLE_AUTOUPDATER=1`**:
  exclude cross-session memory and keep the recorded `agent` version identical
  to the executed binary (`REQ-HRN-216`; note `65ce-13-3`, section 9).
- **`--max-turns 40`**: bounds execution with one comparable argument list
  (`REQ-HRN-153`); probes used 1 to 3 model calls (`q1` to `q3`), and a session
  exhausting turns omits the `result` line so `REQ-HCU-006` flags it
  incomplete.

## REF-0019-03

Empirical probe sessions recorded by Claude Code `65ce` (`65ce-13-5-rfc0019` on
2026-12-14 between 00:24 and 00:33 UTC) with `agent` 2.0.15 and `composer-2.5`.
Each session ran in its own repository built from `origin/main`'s tracked files
via `git archive` and `git init -q --object-format=sha1` under `env -i` with an
empty `HOME`, `GROK_HOME` set to the maintainer's Grok home, a
LaunchAgent-style `PATH`, `GROK_FOLDER_TRUST=0`, `GROK_DISABLE_AUTOUPDATER=1`
and `REQ-HCU-001`'s base arguments (`q1` used `--max-turns 6`). Both
`config.toml` and `trusted_folders.toml` kept their SHA-256 digests across
every run, and each empty `HOME` stayed empty.

| Probe | Setup | Result |
| --- | --- | --- |
| `q1`, commands | `agent inspect --json`, `agent whoami`, `agent models` | Exit 0 each; `projectTrusted` true; instructions, hooks and single permission source all inside the repository, zero from `~/.claude` or `~/.cursor`; project skills from `.agents/skills/`; `agent models` printed `You are logged in with cursor.com.` |
| `q1`, session | Canary in `AGENTS.md`; logging hook on five events in `.claude/settings.json`; `--allow "Bash(echo *)"` | Exit 0 in 21 s, `result/success`, `apiKeySource` `login`; printed the canary; hook logged `session_start`, three `pre_tool_use` and `post_tool_use`, two `stop` and `session_end`; stored context held project guide and rules and zero user rules or user `CLAUDE.md` |
| `q2`, session | Logging hooks with matchers `Write\|Edit`, `Write\|Edit\|Bash\|PowerShell` and `*`; allow `Bash(echo *)`, `Write(probe/**)`, `Edit(probe/**)` | Exit 0 in 10 s; `Write\|Edit` fired for `write` (`file_path`, `content`); four-name matcher fired for `write` and `run_terminal_command` (`command`, `description`) |
| `q3`, session | Script printing `GROK_SESSION_ID` and names of `GROK_*` and `CURSOR_*` variables; `GROK_CURSOR_RULES_ENABLED=false`; allow `Bash(sh probe-env.sh)` | Exit 0 in 21 s; `GROK_SESSION_ID` equal to `session_id`; 31 variable names; session directory `grok-session-model` held `composer-2.5` |

Research note `65ce-13-3`
(`34f37b3e:docs/research/65ce-13-3-agent-cli-2-probes.md`, pending recovery; 19
sessions and 4 `inspect` runs on 2026-12-13T23:56Z to 2026-12-14T00:13Z, labels
`p1a` to `p9-noupdate`) supplies the remaining 2.0.15 observations on folder
trust, `.mdc` loading, hook inputs, deny rules, subagents, SHA-256 object
format, LaunchAgent environment, stream parsing, updates and the version gate.

## REF-0019-04

Built-in sensitive-file patterns read as strings from the `agent` 2.0.15 binary
(inferred, since no vendor document lists them; run `p4d`): `.env`, `*.pem`,
`*.key`, `id_rsa*`, `.npmrc`, `.netrc`, `credentials`,
`application_default_credentials.json`, `service-account*.json`, `*.tfstate`,
`secrets.json` and `secrets.yaml`, exempting names ending `.template`,
`.sample`, `.dist` and `.example`. `REQ-HCU-011` excludes these patterns from
`agents/deny-examples.json` for `cursor` so probes test repository rules rather
than built-in protection.

Review-after items tracked in
[#275](https://github.com/nobul-tech/viewsesh/issues/275) that apply to
RFC-0019:

| `#275` item | Topic in RFC-0019 | Open check |
| --- | --- | --- |
| Item 1 | Claude Code hook loading with `cursor_hook_entries` off in SHA-1 repos; zero project hooks in SHA-256 repos (`D65ce-053`, `REQ-HCU-012`); `REQ-HRN-025` editor duplicate suppression | Confirm single-fire hook execution per build, Git object format and `-cu` shim (`#219`) |
| Item 2 | `SessionStart` output unseen by tested 2.0.15 model; `REQ-HRN-057` root guide links | Verify actual receipt, recovery and action under `D2432-004`/`005`/`007` (`#334`) |
| Item 3 | `Read(//**/<name>)` gap in `REQ-HCU-010` and `REQ-HCU-011` (`REQ-HRN-157`, `161`, `171`) | Corrected inverted allow case in `REQ-HCU-010`; prove protected reads fail and benign reads succeed in every reader before closing `#270` |
| Item 4 | Process-scoped `GROK_FOLDER_TRUST=0` and empty `HOME` + resolved `GROK_HOME` (`REQ-HCU-002`, `007`, `015`) | Verify unchanged user files and effective isolation on independent repos (`#267`, `#274`) |
| Item 5 | Retain `auto` in `tools/harness-eval/models.json` pending `#269`; record unavailable cost as `not reported` (`REQ-HCU-006`, `REQ-HRN-164`) | Verify actual model reporting and unavailable cost separately before changing registration |
| Item 7 | `.claude/settings.json` shared permissions (`REQ-HRN-172` folding `REQ-HRN-170`, retiring `.cursor/cli.json`, keeping `REQ-DLV-022` PR tool denies and `D65ce-066` editor outputs) | Resolve `#308` and `#309` against current settings and checker |
