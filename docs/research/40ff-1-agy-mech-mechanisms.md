# Antigravity (App 2.0, `agy` 1.5.28): mechanisms for the viewsesh agent harness

**Intent**: **Purpose**: Record, from live Antigravity documentation and
empirical local probes, how Antigravity App 2.0 and the Antigravity CLI (`agy`
1.5.28) load rules, includes and skills, run hooks, define subagents, enforce
permissions and deny rules, expose attestation signals and run headless `-p`
evaluations, so RFC-0005, RFC-0007, RFC-0004 (REQ-SEC-155), RFC-0008
(REQ-BLD-073) and RFC-0014 can add Antigravity support test-first. **Scope**:
Project-, directory- and session-level harness mechanisms across Antigravity
App 2.0 (`hub-2.39.0`) and `agy` CLI 1.5.28, plus global config interactions.
Out of scope: on-disk session storage and SQLite/protobuf transcript schema
(covered in [7141-17-agy-cli-format.md](7141-17-agy-cli-format.md)), Claude
Code ([7141-13-claude-mech-mechanisms.md](7141-13-claude-mech-mechanisms.md))
and Cursor
([7141-14-cursor-mech-mechanisms.md](7141-14-cursor-mech-mechanisms.md)).
**Audience**: Session commander 40ff, RFC-0004/0005/0007/0008/0014 authors and
future harness implementers.

v1.0 (2026-12-10), mission 40ff-1-agy-mech. Probed on macOS (arm64) with `agy`
1.5.28 (`agy --version`), Antigravity App 2.0 (`hub-2.39.0` observed in shell
env) and Node v26.3.1.

Confidence labels: **verified** = observed directly in local probes (section 8)
or local tool output; **documented** = stated in the official docs cited in
section 11, without a local probe; **inferred** = reasoned from docs and
probes, not directly observed; **unknown** = neither docs nor probes settle it.
Bracketed keys (`[R]`, `[D]`, `[H]`, ...) refer to [section 11](#11-sources).

## 1. Summary of findings and doc-vs-reality gaps

| # | Finding | Confidence | Source |
|---|---------|------------|--------|
| 1 | Bare `@path` in `AGENTS.md` rewrites to an absolute `@/workspace/path` pointer without inlining; `@[label](path)` inlines the file body and strips YAML frontmatter. | verified | [R]; probe 1a |
| 2 | Antigravity walks up from the workspace directory to the `.git` root reading `AGENTS.md`, `GEMINI.md` and `.agents/`; it skips subfolders below the workspace root and ignores `CLAUDE.md`, `.claude/rules/` and `.claude/skills/`. | verified | [R], [D]; probes 1a, 1b, 1c |
| 3 | `.agents/rules/*.md` requires YAML frontmatter with a valid `trigger` and string `globs:` (a YAML sequence fails to parse); missing frontmatter is discarded. In `agy` 1.5.28, `trigger: always_on` and `trigger: model_decision` work, while `trigger: glob` parsed without error yet failed to inject on `read_file`, `edit_file`, `write_file`, `@` mention or turn 2 across six patterns including `**/*`. | verified | [R]; probes 1a–1g |
| 4 | `.agents/hooks.json` runs hooks even when `agy` starts in a subdirectory (unlike Claude Code). `PreToolUse` blocks only on exit 0 with `{"decision": "deny"}`; exit 1 and exit 2 both fail open for workspace hooks. `Stop` fires in headless `agy -p` mode and forces continuation on `{"decision": "continue"}`. | verified | [H], [OF-H]; probes 2a, 2b |
| 5 | Four hook behaviors diverge from live `[H]`: every payload includes `rootConversationId`; `transcriptPath` points to `transcript_full.jsonl`; `PostToolUse` receives `result` and honors `overwriteResult`; `invoke_subagent` passes `Prompt`, `Role` and `TypeName` flat instead of inside a `Subagents` array. | verified | [H], [OF-H]; probes 2a, 5a |
| 6 | Custom subagents (`.agents/agents/<name>.md`) work with `agy -p --agent <name>` and `invoke_subagent`, restrict declared tools, inherit `AGENTS.md` and `always_on` rules, and fire `SessionStart`, `PreToolUse` and `Stop` hooks with `conversationId != rootConversationId`. `agy agents` omitted the workspace agent in 1.5.28. | verified | [S]; probes 3a–3c, 5a |
| 7 | Antigravity has no checked-in workspace permissions file (`.agents/settings.json` is ignored). Permissions live in `~/.gemini/antigravity-cli/settings.json`, App settings and CLI `--settings`. `read_file(...)` deny matches exact paths and directory prefixes only (no globs, case-sensitive on macOS, canonical path needed across symlinks, bypassed by `run_command`); `command(regex:...)` evaluates token-by-token; `mcp(github/merge_pull_request)` denies `call_mcp_tool`. | verified | [P], [T]; probes 4a, 5a, 6 |
| 8 | A checked-in `.agents/hooks.json` `PreToolUse` hook can gate `read_file`, `run_command` and `call_mcp_tool\|mcp_.*` across App and CLI with glob and case-insensitive matching, subject to workspace hooks failing open on crash or timeout. | verified | [OF-H]; probes 2a, 5a, 6 |
| 9 | Both Antigravity App (`hub-2.39.0`) and `agy` CLI (`cli-1.5.28`) expose identical `ANTIGRAVITY_*` env vars inside `run_command` (`ANTIGRAVITY_AGENT=1`, `ANTIGRAVITY_LS_VERSION`, `ANTIGRAVITY_CONVERSATION_ID`, `ANTIGRAVITY_APP_DATA_DIR`, `ANTIGRAVITY_SOURCE_METADATA` with `rootConversationId`), enabling deterministic RFC-0007 detection. `modelName` is absent from shell env and arrives in `SessionStart` stdin. | verified | App env check; probe 2a |
| 10 | Headless `agy -p --output-format stream-json` emits `init`, `step_update` and `result` with token usage and an undocumented `denied_actions` list on soft-deny (exit 0); timeouts and API errors exit 3 with `AGY_ERROR` JSON. Bare `GEMINI_API_KEY` is ignored unless `modelProvider` is `"gemini"`. | verified | [L], [I]; probes 4a–4c |

## 2. Instruction files, rules, includes and skills

### Discovery and walk-up rules

Antigravity reads instruction files and customizations from two scopes: the
workspace (walking upward from the workspace folder to the `.git` root) and
machine-global configuration under `~/.gemini/` (`[R]`, `[D]`).

| Path | Scope and behavior | Confidence | Source |
|------|--------------------|------------|--------|
| `<dir>/AGENTS.md`, `<dir>/GEMINI.md` | Always active (`always_on`) for `<dir>` and parent walk-up up to `.git` root; both load if both exist | verified | [R], [D]; probes 1a, 1b |
| `<dir>/.agents/AGENTS.md`, `<dir>/.agents/GEMINI.md` | Same as above inside `.agents/` (also recognizes `.agent/`, `_agents/`, `_agent/`) | documented | [R], [D] |
| `<dir>/.agents/rules/*.md` | Flat one-level scan; nested subdirectories skipped unless named in `.agents/rules.json` | verified | [R], [D]; probe 1a |
| Subfolder `<subdir>/AGENTS.md` below workspace root | Skipped when session starts at repo root, even after reading or editing files in `<subdir>/`; loaded when session starts inside `<subdir>/` | verified | [R], [D]; probes 1a, 1b, 1c |
| `CLAUDE.md`, `.claude/rules/*.md`, `.claude/skills/` | Ignored natively (migration requires `/migrate-agent-settings` or `agy plugin import claude`) | verified | [MC]; probe 1a |
| `~/.gemini/AGENTS.md`, `~/.gemini/GEMINI.md`, `~/.gemini/config/AGENTS.md`, `~/.gemini/config/GEMINI.md`, `~/.gemini/config/rules/*.md` | Global rules applied across all workspaces in App and CLI | documented | [R], [D] |

Rules are cumulative and deduplicated by resolved file path (`[R]`, `[OF-R]`).
Antigravity rereads rules and skills before each turn without a restart (`[D]`).

### File includes: `@path` vs `@[label](path)`

Inside `AGENTS.md`, `GEMINI.md` and `.agents/rules/*.md`, Antigravity handles
two `@` forms differently (`[R]`):

| Syntax | Behavior | Confidence | Source |
|--------|----------|------------|--------|
| `@path/to/file.md` | Pointer only; rewrites to canonical absolute path `@/workspace/path/to/file.md` without inlining contents | verified | [R]; probe 1a; App 2.0 observation |
| `@[label](path/to/file.md)` | Inlines target file contents before prompt evaluation and the 24,000-byte check; resolves relative to rule file; expands `~/`; strips YAML frontmatter from target | verified | [R]; probe 1a |

In viewsesh today, root `AGENTS.md` line 10 uses bare
`@docs/design-principles.md`. In Antigravity App 2.0 (session 40ff), that line
rendered unexpanded as `@<repo>/docs/design-principles.md`, leaving design
principles out of always-loaded context. Probe 1a confirmed the same rewrite on
`agy` 1.5.28 (`Bare ref: @/private/tmp/agy-mech-probe-1/docs/included-bare.md`)
while `@[Included Label](docs/included-label.md)` inlined
`Marker: TOKEN-LABEL-INCLUDE` with its YAML frontmatter stripped.

### Modular rules (`.agents/rules/*.md`) and `trigger: glob`

Every `.md` file in `.agents/rules/` requires YAML frontmatter with a valid
snake_case `trigger` (`always_on`, `model_decision`, `glob`, `manual`) (`[R]`):

```markdown
---
trigger: model_decision
description: "Apply when editing ingest adapters or fixtures."
---

# Ingest area rules
```

| Field or behavior | Finding | Confidence | Source |
|-------------------|---------|------------|--------|
| `trigger: always_on` | Inlined in `<user_rules>` on every turn | verified | [R]; probe 1a |
| `trigger: model_decision` | Path and `description` injected into `<user_rules>` conditional rule list; body loaded on demand by agent | verified | [R]; probe 1a |
| `trigger: manual` | Loaded only when explicitly `@`-mentioned in App/IDE; Antigravity CLI does not support rule mentions | documented | [R] |
| Missing frontmatter or invalid `trigger` | Silently discarded; `agy` logs `Invalid rule trigger: CORTEX_MEMORY_TRIGGER_UNSPECIFIED` (`rules.go:545`) | verified | [R]; probes 1a, 1f |
| `globs:` (or `glob:`) type | Comma-separated string only; a YAML list fails to parse (`rules.go:271: cannot unmarshal !!seq into string`) | verified | [R], [MCu]; probe 1f |
| `trigger: glob` runtime activation in `agy` 1.5.28 | Parsed without error for six string patterns (`**/sub/*.ts, *.foo`, `sub/*.ts`, `*.ts`, `**/*.ts`, `**/*`, absolute path) and singular `glob:`; none injected into context after `read_file`, `edit_file`, `write_file`, `@file` prompt mention, git commit or a second turn | verified | probes 1c, 1d, 1e, 1f, 1g |

Because `trigger: glob` did not fire in any `agy` 1.5.28 probe (and the
built-in offline skill `[OF-R]` omits `trigger: glob` altogether), whether
`trigger: glob` activates only in Antigravity IDE/App with open editor tabs or
is unimplemented in CLI 1.5.28 is **unknown**. Use `trigger: model_decision` or
a hook until `trigger: glob` is verified in `agy`.

### Size limits and token budgets

| Limit | Threshold | Behavior | Confidence | Source |
|-------|-----------|----------|------------|--------|
| Per-file rule cap | 24,000 bytes | Truncated on line boundaries after expanding `@[label](path)` includes | documented | [R], [OF-R] |
| Aggregate rules budget | 20,000 tokens | Shared by global and `always_on` rules; over-budget rules demoted from inline text to `- <path>: <description>` pointers (built-in plugin rules exempt) | documented | [R], [OF-R] |
| Aggregate customization budget | 20,000 tokens | Separate pool shared by skills (name, path, description), custom subagents, workflows and MCP tools; largest items evicted first to name-only entries | documented | [K] |
| Skill `read_file` ceiling | 800 lines or 46,080 bytes | Per-read limit when agent reads `SKILL.md` on demand | documented | [K] |
| Preloaded skill body cap | 24,000 bytes | Truncated from bottom after frontmatter; `agy plugin validate` warns over 24,000 bytes | documented | [K] |

### Skills and discovery manifests

Skills follow the Agent Skills format (`SKILL.md` with `name` and required
`description` frontmatter) and use progressive disclosure: only `name`, path
and `description` appear in `<skills>` at turn start (verified in probe 1a:
`TOKEN-SKILL-DESC` visible, `TOKEN-SKILL-BODY` absent).

| Location | Surfaces | Notes | Confidence | Source |
|----------|----------|-------|------------|--------|
| `<workspace>/.agents/skills/<name>/SKILL.md` | App, CLI, IDE, Remote | Flat one-level scan; parent walk-up to `.git` root; legacy `.agent/skills/` also recognized | verified | [K], [D]; probes 1a, 1b |
| `.agents/skills.json` (`rules.json`, `agents.json`, `plugins.json`) | App, CLI, IDE | Registers external or nested paths (`entries`, `inherits`, `include_only`, `exclude`; literal matching, no wildcards, no `~` expansion per `[D]`; offline `[OF-J]` notes `~/` expansion — verify before using `~` in manifests) | documented | [D], [OF-J] |
| `~/.gemini/config/skills/<name>/SKILL.md` | App, CLI, IDE | Shared personal skills | documented | [K], [D] |
| `~/.gemini/antigravity-cli/skills/`, `~/.gemini/skills/` | CLI only | Take priority over workspace skills and ignore manifest `exclude`; App does not read them | documented | [K], [D] |

Workspace skills become `/<skill-name>` slash commands in both App and CLI
(`[K]`). In CLI interactive sessions, `/skills reload` refreshes edited skills
(`[D]`). In headless mode, `--disable-slash-commands` (or `disableSlashCommands`
in `settings.json`) prevents leading `/` expansion (`[C]`, `[T]`).

## 3. Lifecycle hooks

### Configuration and scope

Hooks live in `<workspace>/.agents/hooks.json` (workspace),
`~/.gemini/config/hooks.json` (global) or `<plugin>/hooks.json` (plugin root
only for native plugins) (`[H]`, `[PL]`). The deprecated `hooks` key in
`~/.gemini/antigravity-cli/settings.json` is ignored (`[H]`, `[T]`, `[SC]`).

- **Merging**: top-level keys are hook names; handlers across files and plugins
  merge and run sequentially (`[OF-H]`). `"enabled": false` disables one named
  hook block (`[H]`).
- **Process `cwd` and shell**: hook commands run via `sh -c` on Unix and
  `cmd /c` on Windows with process `cwd` set to the directory containing
  `hooks.json` (verified in probe 2a: `hookProcessCwd` = `<repo>/.agents`, so
  `node ../tools/probe-hook.ts` resolved cleanly). Only `type: "command"` is
  supported; default timeout is 30 s; hooks run synchronously (`[H]`, `[OF-H]`).
- **Subdirectory start**: unlike Claude Code, starting `agy` inside a
  subdirectory (`sub/`) still walks up to the `.git` root and runs root
  `.agents/hooks.json` (verified in probe 2b: `SessionStart`, `PreInvocation`,
  `PreToolUse`, `PostToolUse`, `PostInvocation` and `Stop` all fired with
  `cwd` = `.../sub` and `hookProcessCwd` = `.../.agents`).
- **TypeScript execution**: `node ../tools/probe-hook.ts` with TypeScript
  interfaces and type annotations executed directly under Node without a build
  step (verified in probes 2a, 3b, 3c, 5a, 6).
- **Hook env**: hook processes received `ANTIGRAVITY_CONVERSATION_ID` (and
  `NODE_EXTRA_CA_CERTS`), plus `PLUGIN_ROOT` and `PLUGIN_DATA` for plugin hooks
  (verified in probe 2a; plugin vars documented in `[OF-H]`).

### Supported events and verified contracts

All JSON keys use camelCase (protojson encoding). Every hook payload carries
common fields: `conversationId`, `rootConversationId` (observed in probes 2a
and 5a; undocumented in `[H]`), `workspacePaths`, `transcriptPath` (observed
pointing to `transcript_full.jsonl` in probe 2a; `[H]` says `transcript.jsonl`),
`artifactDirectoryPath`, `modelName`, `lastUserInput`, `hookEventName` and
`cwd`.

| Event | Structure | Stdin fields beyond common | Output fields | Verified notes |
|-------|-----------|----------------------------|---------------|----------------|
| `SessionStart` | Flat list | None | `injectSteps` (`systemMessage`, `userMessage`, `errorMessage`) | Fires once per conversation and per subagent (`conversationId != rootConversationId`). `systemMessage` reached model in `<SYSTEM_MESSAGE>` (probes 2a, 3c, 5a). |
| `PreToolUse` | Grouped (`matcher`, `hooks`) | `toolCall.{id,name,args}`, `stepIdx` | `decision` (`allow`, `auto_approve`, `deny`, `ask`, `force_ask`, `deny_unless_prior_grant`), `reason`, `overwrite`, `permissionOverrides` | `decision: "deny"` with exit 0 blocked `write_file` and `read_file` (probes 2a, 6). Runs before permission checks on `call_mcp_tool` (probe 5a). `invoke_subagent` passes `Prompt`, `Role`, `TypeName` flat (probe 5a, contradicting `[H]`'s `Subagents` array). |
| `PostToolUse` | Grouped (`matcher`, `hooks`) | `toolCall.{id,name,args}`, `stepIdx`, `error`, `result` (undocumented in `[H]`) | `overwriteResult` (documented in `[OF-H]`, omitted in `[H]`) | Received `"result"` string on `write_file`, `read_file` and `run_command`; returning `{"overwriteResult": "..."}` replaced the result returned to the model (probe 2a). |
| `PreInvocation` | Flat list | `invocationNum`, `initialNumSteps` | `injectSteps`, `terminationBehavior` (`""`, `"terminate"`) | Fires before every model call (`invocationNum` 0, 1, 2, ...), not once per user message (probe 2a). |
| `PostInvocation` | Flat list | `invocationNum`, `initialNumSteps` | `injectSteps`, `terminationBehavior` (`""`, `"force_continue"`, `"terminate"`) | Fires after each model call + tool batch completes (probe 2a). |
| `Stop` | Flat list | `executionNum`, `terminationReason`, `error`, `fullyIdle`, `continuationActive` | `decision` (`"continue"` blocks stop; any other value allows), `reason` | Fires in headless `agy -p`; `"continue"` injected system message and ran a second turn with `continuationActive: true` (probe 2a). Also fires when parent pauses for async subagents (probe 3c; gate on `fullyIdle`). |

### Matchers and active tool names

`PreToolUse` and `PostToolUse` match regexes against the active tool name
verbatim (`""` or `"*"` matches all): `read_file`, `write_file`, `edit_file`,
`run_command`, `manage_task`, `schedule`, `search_web`, `call_mcp_tool` (or
`mcp_<server>_<tool>` for eager MCP tools), `list_resources`, `read_resource`,
`invoke_subagent`, `define_subagent`, `send_message`, `manage_subagents`,
`ask_question` (`[H]`). Legacy names (`view_file`, `write_to_file`,
`replace_file_content`) are not rewritten for hook matchers (`[H]`).

### Blocking and fail-open semantics

- **Blocking requires exit 0 + JSON**: in probe 2a, `{"decision": "deny",
  "reason": "HOOK-DENY-FORBIDDEN"}` with exit 0 prevented `forbidden.txt` from
  being created (`tool call denied by pre-tool hook: HOOK-DENY-FORBIDDEN`).
- **Workspace hooks fail open on error**: exit 1 (`crash-test.txt`) and **exit
  2** (`exit2-test.txt`) both allowed `write_file` to succeed in probe 2a.
  This contrasts with Claude Code (`[7141-13]`) and Cursor (`[7141-14]`), where
  exit 2 blocks.
- **No `failClosed` or `onFailure` field**: neither `[H]` nor `[OF-H]` defines
  a per-hook fail-closed option for workspace `hooks.json`; only
  organization-required `PreToolUse` hooks, sandbox host-execution refusals and
  MCP/SDK policy hooks remain fail-closed (`[OF-H]`).
- **Strict protojson parsing**: unrecognized top-level keys on stdout fail
  deserialization and cause fail-open logging (`[OF-H]`; workspace `PreToolUse`
  still honors an explicit valid `decision` while ignoring unknown keys).

### Minimal working `.agents/hooks.json` example

Verified shape from probes 2a, 5a and 6 (viewsesh paths substituted; paths
resolve relative to `.agents/`):

```json
{
  "viewsesh-harness": {
    "SessionStart": [
      {
        "type": "command",
        "command": "node ../tools/agent-hooks/src/session-context.ts --via agy",
        "timeout": 15
      }
    ],
    "PreToolUse": [
      {
        "matcher": "write_file|edit_file",
        "hooks": [
          {
            "type": "command",
            "command": "node ../tools/agent-hooks/src/corpus-guard.ts --via agy",
            "timeout": 15
          }
        ]
      }
    ],
    "PostToolUse": [
      {
        "matcher": "write_file|edit_file",
        "hooks": [
          {
            "type": "command",
            "command": "node ../tools/agent-hooks/src/format-on-edit.ts --via agy",
            "timeout": 30
          }
        ]
      }
    ],
    "Stop": [
      {
        "type": "command",
        "command": "node ../tools/agent-hooks/src/check-on-stop.ts --via agy",
        "timeout": 60
      }
    ]
  }
}
```

## 4. Custom subagents and workflows

### Custom subagents (`.agents/agents/`)

Custom agents are Markdown files with YAML frontmatter discovered one level
deep in `.agents/agents/<name>.md` or `.agents/agents/<name>/agent.md`
(workspace), `~/.gemini/config/agents/` (global) and `<plugin>/agents/`
(plugins), plus `agents.json` manifests (`[D]`, `[S]`).

| Frontmatter field | Type | Default | Notes | Confidence | Source |
|-------------------|------|---------|-------|------------|--------|
| `name` | string | required | Unique identifier | verified | [S]; probe 3b |
| `description` | string | required | Used by planner to choose delegation | verified | [S]; probe 3c |
| `tools` | string[] | `[]` | Explicit tool allowlist (`read_file`, `edit_file`, `write_file`, `run_command`, `send_message`); misspelled tool names can hang the subagent | verified (allowlist); documented (hang) | [S]; probes 3b, 3c |
| `mainAgent` | boolean | `true` | Allows selection via `--agent` or `/agents` | verified | [S]; probe 3b |
| `subagent` | boolean | `true` | Allows delegation via `invoke_subagent` | verified | [S]; probe 3c |
| `model` | string | `inherit` | `inherit`, `flash` or `pro` | verified (`inherit`) | [S]; probes 3b, 3c |
| `commandExecutionPolicy` | string | `sandbox` | `off`, `auto`, `eager`, `sandbox` | documented | [S] |
| `mcpServers`, `skills`, `plugins` | array | `[]` | Per-agent MCP servers, skills or plugins | documented | [S] |

Empirical findings from probes 3a–3c and 5a:

- **Invocation**: both `agy -p --agent probe-reviewer` (probe 3b) and
  `invoke_subagent(TypeName="probe-reviewer")` (probe 3c) loaded
  `.agents/agents/probe-reviewer.md` and injected its body as the system prompt.
- **CLI listing quirk**: `agy agents` printed only the plugin agent
  (`firestore-rules-author`) and omitted the workspace
  `.agents/agents/probe-reviewer.md` file in `agy` 1.5.28 even though `--agent`
  and `invoke_subagent` both resolved it (probe 3a).
- **Tool scoping**: setting `tools: [read_file, send_message]` restricted the
  model's direct tool declarations to `read_file`, `send_message`,
  `call_mcp_tool`, `list_resources`, `read_resource` and `manage_task` (omitting
  `write_file`, `edit_file` and `run_command`), even though `stream-json`'s
  `init.tools` array still listed all 60 CLI tools (probes 3b, 3c).
- **Context and hook inheritance**: subagents start with a clean conversation
  history (`[S]`) yet automatically inherit workspace `AGENTS.md` and
  `trigger: always_on` rules, and trigger workspace `SessionStart`, `PreToolUse`
  and `Stop` hooks (probes 3b, 3c, 5a). In `SessionStart`, a top-level session
  has `conversationId === rootConversationId`, while a subagent receives its own
  `conversationId` and the parent's `rootConversationId` (probe 5a).
- **Nesting and communication**: maximum nesting depth is 10 levels (`[S]`).
  Subagents run asynchronously in the background and communicate via
  `send_message`; built-in types are `research`, `browser` and `self` (`[S]`).

### Dynamic Workflows (`/run-workflow`)

Antigravity supports Python-based Dynamic Workflows (`run_workflow` tool,
`/run-workflow` slash command) in both App and CLI, bundling its own Python
(overridable via `ANTIGRAVITY_PYTHON`) (`[W]`). Scripts use `phase()`, `log()`,
`agent(prompt, schema, role, type_name, workspace, model)`, `parallel()` and
`pipeline()`, where `type_name` accepts any custom subagent name (such as
`doc-reviewer`) and `workspace` supports `inherit`, `branch` (isolated git
worktree) or `share` (`[W]`). Workflow scripts require approval per exact script
unless the preset allows them (`[W]`). Confidence: **documented** (unprobed
locally).

## 5. Permissions, credential deny rules and release-action denies

### Architecture and scopes

Antigravity evaluates tool calls against three lists (`deny`, `ask`, `allow`)
with strict precedence **`Deny > Ask > Allow`** (`[P]`). Implicit rules:
allowing `write_file(p)` grants `read_file(p)`; denying `read_file(p)` denies
`write_file(p)` (`[P]`).

**Antigravity has no checked-in workspace permissions file**:

- In probe 4a, `.agents/settings.json` containing `permissions.deny:
  ["read_file(ok.txt)"]` was ignored (`ok.txt` was read).
- CLI permissions live in `~/.gemini/antigravity-cli/settings.json` (global
  scope in `/permissions`, combined with App/CLI Project and Shared scopes in
  local user config) or are passed per-invocation via `--settings` (inline JSON
  or file path, never saved) (`[T]`, `[P]`, `agy --help`).
- App permissions are managed in **Settings > General** (global) and **Settings
  > Projects** (per-project override in `~/.gemini/config/projects/`), not in
  tracked repository files (`[T]`, `[A]`).

### Supported actions and matching semantics

| Action | Syntax | Matching semantics | Confidence | Source |
|--------|--------|--------------------|------------|--------|
| `read_file` | `read_file(/path)`, `read_file(rel)`, `read_file(*)` | Exact file or recursive directory prefix only; no glob patterns (`**/...` does not match); case-sensitive on macOS; canonical path required across symlinks (`/private/tmp` vs `/tmp`); does not cover `run_command` | verified | [P]; probes 4a, 6 |
| `write_file` | `write_file(/path)` or `write_file(*)` | Same path rules as `read_file`; allowing implies `read_file` | documented | [P] |
| `command` | `command(prefix)`, `command(regex:pattern)`, `command(*)` | Literal word prefix on POSIX; with `regex:`, each whitespace-separated token is evaluated as `^(?:pattern)$` (so a 3-token regex misses a 5-token command, while a 5-token regex matches); Windows shells (`PowerShell`, `pwsh`, `cmd`) require full-line exact match or full-line `regex:` (`v1.5.8+` / `v2.33.0+`); dangerous shell constructs disable prefix matching | verified (POSIX literal & regex); documented (Windows) | [P]; probes 4a, 6 |
| `mcp` | `mcp(server/tool)`, `mcp(server/*)`, `mcp(*)` | Matches `server/tool` against configured MCP server name for both lazy (`call_mcp_tool`) and eager calls | verified (lazy) | [P], [M]; probe 5a |
| `read_url`, `execute_url`, `download_url` | `action(domain)` or `action(*)` | Domain and subdomain matching (ignoring URL paths); `read_url` populates sandbox network allowlist | documented | [P] |
| `unsandboxed` | `unsandboxed(prefix)` | Business/enterprise only; ignored with warning on personal accounts | documented | [P] |

`agy` CLI 1.5.7+ defaults to `auto` mode (where sandbox is available), which
since `v1.5.14` auto-allows **reading files outside the workspace** without
prompting unless denied by a `read_file` deny rule or protected-config guard
(`[P]`, `[A]`, `[SC]`). This makes credential-read deny protection especially
material on `agy` 1.5.28.

### Implications for RFC-0004 (REQ-SEC-155) and RFC-0008 (REQ-BLD-073)

1. **Native `permissions.deny` cannot be checked into git** and its `read_file`
   matcher lacks glob patterns (`**/*.pem`, `**/credentials.json`, `.env.*`),
   making it impossible to mirror `.claude/settings.json` / `.cursor/cli.json`
   purely via a tracked permissions file (verified in probes 4a and 6).
2. **Checked-in `.agents/hooks.json` `PreToolUse` hook works across App and
   CLI**: probe 6 verified that a `PreToolUse` hook matching `read_file` blocked
   `sub/credentials.json` case-insensitively by basename (`tool call denied by
   pre-tool hook: HOOK-CRED-DENY`), and probe 5a verified `PreToolUse` with
   matcher `call_mcp_tool|mcp_.*` intercepts MCP calls with `ServerName`,
   `ToolName` and `Arguments` before execution.
3. **Residual risks**:
   - Workspace `PreToolUse` hooks **fail open** on crash, non-zero exit or
     timeout (probe 2a), unlike native `permissions.deny` rules (which apply in
     every mode including `always-proceed`, verified in probes 4a, 5a, 6).
   - `read_file` deny rules do not block shell commands like `cat` (probe 4a),
     so a `PreToolUse` hook matching `run_command` (or OS sandbox) is needed to
     inspect simple command lines, with the same script-bypass residual risk as
     Claude Code and Cursor (RFC-0004 T16).
   - **Recommended layered design**: ship a checked-in `.agents/hooks.json`
     `PreToolUse` guard (for REQ-SEC-155 and, once D7141-102 decides,
     REQ-BLD-073 across `read_file`, `run_command` and `call_mcp_tool|mcp_.*`),
     and pair it with a documented/generated CLI `--settings` JSON file (or
     user-applied global/project `permissions.deny` rules for home credential
     directories such as `~/.ssh`, `~/.aws`, `~/.config/gcloud` and
     `mcp(github/<tool>)`, which native `read_file(dir)` and `mcp(server/tool)`
     handle natively).

## 6. Attestation signals (RFC-0007)

Both Antigravity App 2.0 (`hub-2.39.0`) and `agy` CLI (`cli-1.5.28`) inject the
same set of `ANTIGRAVITY_*` environment variables into every `run_command`
execution (and thus into `git commit` and its `commit-msg` hook).

| Variable / Signal | Observed in App 2.0 | Observed in `agy` 1.5.28 | RFC-0007 use | Confidence |
|-------------------|---------------------|--------------------------|--------------|------------|
| `ANTIGRAVITY_AGENT` | `1` | `1` | Deterministic harness presence marker | verified |
| `ANTIGRAVITY_LS_VERSION` | `hub-2.39.0` | `cli-1.5.28` | Surface (`hub-` vs `cli-`) and exact version (`antigravity-app/2.39.0`, `agy/1.5.28`) | verified |
| `ANTIGRAVITY_CONVERSATION_ID` | `<uuid>` | `<uuid>` | `Agent-Session` (or `agent` when subagent) | verified |
| `ANTIGRAVITY_APP_DATA_DIR` | `<home>/.gemini/antigravity` | `<home>/.gemini/antigravity-cli` | Confirms surface; omit from trailer (REQ-HRN-024) | verified |
| `ANTIGRAVITY_SOURCE_METADATA` | JSON with `conversationId`, `rootConversationId`, `stepIndex`, `tool` | Same JSON shape | `role=subagent` when `conversationId != rootConversationId`; `rootConversationId` gives top-level `Agent-Session` | verified |
| `ANTIGRAVITY_TRAJECTORY_ID`, `ANTIGRAVITY_PROJECT_ID`, `ANTIGRAVITY_AGENTAPI_EXE` | Present | Present | Internal diagnostics; omit paths/IDs not in schema | verified |
| `SessionStart` stdin `modelName` | Documented (`[H]`) | `gemini-4-carbon-low` (probe 2a) | `model` (and `effort` suffix when model slug carries `-low`/`-medium`/`-high`/`-xhigh`/`-max`); write to `<git-common-dir>/agent-attestation/<conversationId>.json` | verified (CLI); documented (App) |
| `SessionStart` stdin `rootConversationId` | Unknown | Equals parent UUID in subagent, self UUID in root (probe 5a) | Distinguishes session vs subagent in `session-context` | verified (CLI) |

`modelName` is absent from `run_command` environment variables (verified in both
App and probe 2a). RFC-0007's existing two-step architecture — `SessionStart`
hook writes `agent-attestation/<conversationId>.json` in `git rev-parse
--git-common-dir`, and `commit-msg` reads it keyed by
`ANTIGRAVITY_CONVERSATION_ID` — fits Antigravity directly. When `modelName` is
`"auto"` (an App example in `[OF-H]`) or effort is not encoded in the slug,
`commit-msg` omits the unknown field or marks a `VIEWSESH_AGENT_*` declaration
under `self` (REQ-HRN-019).

## 7. Headless evaluation mechanics (RFC-0014)

### Print mode flags and stream-json trace

Headless runs use `agy -p "<prompt>"` (or `--input-format stream-json` for
multi-turn sessions in one process) with `--output-format json` or
`--output-format stream-json` (`[L]`). For on-disk transcript files written by
headless runs, see [7141-17-agy-cli-format.md](7141-17-agy-cli-format.md).

| Feature | Behavior in `agy` 1.5.28 | Confidence | Source |
|---------|--------------------------|------------|--------|
| Model and effort pinning | `--model <slug>` and `--effort <none\|low\|medium\|high\|xhigh\|max>`; unknown model exits non-zero with `status: "ERROR"` instead of falling back | verified (`--model`, `--effort`); documented (unknown model) | [L], `agy --help`; probes 1a, 4b |
| Stream events | `init` (`model`, `cwd`, `tools[60]`, `permission_mode`, optional `agent`, `json_schema`), `step_update` (`step_index`, `state`: `ACTIVE`/`DONE`/`ERROR`, `step_type`: `user_input`/`agent_response`/`tool`/`subagent`/`system_message`/`checkpoint`/`error_message`, `tool_info`, `subagent_info`, `text_delta`, `duration_seconds`, `usage`), `result` (`conversation_id`, `status`, `response`, `error`, `duration_seconds`, `num_turns`, `usage`, `denied_actions`, `finished_reason`) | verified | [L], [7141-17]; probes 1a–6 |
| Usage and cost fields | `usage` reports `input_tokens`, `output_tokens`, `thinking_tokens`, `cache_read_tokens`, `total_tokens`; no dollar `cost` field is reported | verified | [L]; probes 1a–6 |
| Soft-deny in `request-review` | Unapproved tool returns `TOOL_ERROR`, run exits `0`, `status: "SUCCESS"`, `result.denied_actions: [{"action":"command","display_name":"Bash"}]`, notice on stderr | verified | [L]; probe 4b |
| Per-run scoped allowlist | `--settings '{"agentMode":"","toolPermission":"request-review","permissions":{"allow":[...]}}'` applies per-invocation without modifying `~/.gemini/antigravity-cli/settings.json` | verified | `agy --help`; probes 4a, 4b, 5a, 6 |
| Timeout and API errors | `--print-timeout` and invalid API key exit `3` with `status: "ERROR"`, `finished_reason` and `AGY_ERROR: {...}` JSON on stderr | verified | probes 4a (initial), 4c2 |
| Structured output | `--json-schema <json-or-path>` populates `structured_output` on `result` | documented | [L] |

### Authentication precedence and CI placement

| Method | Activation | Notes for RFC-0014 | Confidence | Source |
|--------|------------|--------------------|------------|--------|
| Shared OS keyring (personal subscription) | Default when signed in via App, CLI or IDE | Used on maintainer's machine (session 40ff D40ff-001, pending `docs/decisions.md`; D7141-124); ignores bare `GEMINI_API_KEY` | verified | [I]; probe 4c1 |
| Gemini Developer API key | `modelProvider: "gemini"` in `settings.json` (or `--settings`) and `GEMINI_API_KEY` env var | Routes outside subscription to pay-per-use API (probe 4c2: HTTP 400 `API_KEY_INVALID` on dummy key) | verified | [I]; probe 4c2 |
| Google Cloud ADC | `AGY_ADC_AUTH=true` env var (or `enableAdc: true` in `~/.gemini/config/config.json`) | Enterprise/Vertex AI billing | documented | [I], [E] |
| GitHub OIDC for personal subscription | None documented | Consistent with D7141-143 and session 40ff D40ff-001: keep `agy -p` evals on the maintainer's machine; keep tokens out of CI | documented | [I], [E] |

To enforce subscription-only runs on the maintainer's machine (paralleling
REQ-HRN-226), `tools/harness-eval` (planned in RFC-0014) will check that
`AGY_ADC_AUTH` is unset, that `~/.gemini/antigravity-cli/settings.json` omits
`modelProvider: "gemini"`, and that `~/.gemini/config/config.json` omits
`userSettings.enableAdc: true`.

### Live-loading and behavioural eval fit

- **Live-loading tier**: Antigravity has no `InstructionsLoaded` hook event
  (section 3). Live probes therefore use canary tokens in generated rules (as
  Cursor does in REQ-HRN-213) for rules/includes and a temporary `SessionStart`
  probe hook to deterministically verify hook firing in both top-level sessions
  and subagents (`conversationId != rootConversationId`).
- **Model selection (`models.json`)**: `agy models` on 2026-12-10 listed
  `gemini-4-carbon-low` (fast, 2.4–16 s per probe turn in probes 1–6),
  `gemini-4-hydrogen-low` and `gemini-4-neon-low`.
- **Self-update control**: set `AGY_CLI_DISABLE_AUTO_UPDATE=true` during eval
  runs to avoid mid-suite binary updates (documented in `[7141-17]` section 2).

## 8. Probes

Six probe groups ran on 2026-12-10 in isolated throwaway git repositories under
`/tmp/agy-mech-probe-{1..6}` (removed after probing), with all parent
`ANTIGRAVITY_*` and `AGY_*` variables stripped from the environment and
`--model gemini-4-carbon-low`. Raw logs were written to the mission scratch
directory (gitignored, not committed). No user settings under `~/.gemini/` were
modified.

| Probe | Question | Result |
|-------|----------|--------|
| 1a, 1b | Root vs `sub/` startup: `AGENTS.md`, `GEMINI.md`, `CLAUDE.md`, `@path`, `@[label](path)`, `.agents/rules/`, `.agents/skills/`, `.claude/` | Loaded: `AGENTS.md`, `GEMINI.md`, `@[label](path)` (frontmatter stripped), `always_on`, `model_decision` description, `.agents/skills/` description; in `sub/`, also `sub/AGENTS.md` (parent walk-up). Bare `@docs/included-bare.md` rewrote to absolute path without inlining. Ignored: `CLAUDE.md`, `.claude/rules/`, `.claude/skills/`, no-frontmatter rule, nested rule. |
| 1c–1g | `trigger: glob` across 6 string/list patterns, `read_file`, `edit_file`, `write_file`, `@` mention, git commit, turn 2, `--log-file` | `rules.go:271` rejected YAML list (`cannot unmarshal !!seq into string`); `rules.go:545` rejected missing frontmatter (`CORTEX_MEMORY_TRIGGER_UNSPECIFIED`). Valid string globs (including `**/*` and absolute path) parsed with zero errors yet never injected into context. |
| 2a, 2b | All 6 hook events, `cwd`, `SessionStart` inject, `PreToolUse` deny/exit-1/exit-2, `PostToolUse` `result` and `overwriteResult`, `Stop` continuation, `run_command` env, `sub/` start | All 6 events fired in root and `sub/` with `hookProcessCwd` = `.agents/`. `SessionStart` injected `<SYSTEM_MESSAGE>`; `PreToolUse` `deny` blocked `forbidden.txt`; exit 1 and exit 2 both failed open; `PostToolUse` received `result` and applied `overwriteResult`; `Stop` forced a second turn and set `continuationActive: true`; `run_command` exposed full `ANTIGRAVITY_*` env (`ANTIGRAVITY_LS_VERSION=cli-1.5.28`). |
| 3a–3c | `agy agents`, `--agent probe-reviewer`, `invoke_subagent`, tool restriction, rule and hook inheritance | `agy agents` omitted workspace agent; `--agent` and `invoke_subagent` both loaded it, restricted direct tools, inherited `AGENTS.md` and `always_on`, and fired `SessionStart`, `PreToolUse` and `Stop` inside the subagent. |
| 4a–4c | `.agents/settings.json`, `--settings` `read_file`/`command` deny, case, globs, symlink, `cat` bypass, headless soft-deny, `GEMINI_API_KEY` precedence | `.agents/settings.json` ignored. `--settings` denied exact `credentials.json`, `.env.local`, recursive `secretdir/key.pem`, `command(gh release create)`; did not match `**/credentials.json`, `Credentials.json`, `/tmp/...` symlink, `cat`, or 3-token regex against 5-token `gh api`. Soft-deny exited 0 with `result.denied_actions`. Bare `GEMINI_API_KEY` ignored; with `modelProvider: "gemini"` exited 3 (`API_KEY_INVALID`). |
| 5a | Local stdio MCP server `github` in `.agents/mcp_config.json`: `mcp(github/...)` allow/deny, `PreToolUse` MCP matcher, subagent `rootConversationId` | `get_pull_request` succeeded; `merge_pull_request` denied by `mcp(github/merge_pull_request)`; `PreToolUse` matched `call_mcp_tool` before permission check; subagent `SessionStart` carried parent's `rootConversationId` and its own `conversationId`; `invoke_subagent` args were flat. |
| 6 | Canonical `/private/tmp/...` outside deny, `PreToolUse` `read_file` credential hook, 5-token `command(regex:...)` | Canonical outside path denied; `PreToolUse` hook blocked `sub/credentials.json`; 5-token regex denied `gh api ... -f state=approved`. |
| App env | `run_command` inside Antigravity App 2.0 session | Exposed identical `ANTIGRAVITY_*` keys with `ANTIGRAVITY_LS_VERSION=hub-2.39.0`, `ANTIGRAVITY_APP_DATA_DIR=<home>/.gemini/antigravity` and `ANTIGRAVITY_SOURCE_METADATA.rootConversationId`. |

## 9. Gotchas and cross-platform notes

- **Windows hooks and permissions**: hooks run via `cmd /c` on Windows
  (`[OF-H]`), so hook commands should be bare
  `node ../tools/agent-hooks/src/<hook>.ts` with no POSIX shell syntax. On
  Windows shells (`PowerShell`, `pwsh`, `cmd`), `command(...)` rules require a
  full-line exact match or `regex:` (`[P]`). Antigravity normalizes Windows
  paths by stripping drive letters and converting `\` to `/` before permission
  matching (`[P]`). Confidence: **documented** (Windows untested).
- **macOS `/tmp` symlink**: `read_file` deny rules compare canonical paths;
  `/tmp/...` did not match `/private/tmp/...` until resolved (probes 4a vs 6).
- **`PreInvocation` firing cadence**: fires before every model call within a
  turn (`invocationNum` 0, 1, ...), not once per user message; unconditional
  `injectSteps` duplicates into the persistent trajectory (`[H]`, `[OF-H]`;
  verified in probe 2a).
- **`Stop` with async subagents**: fires when the parent pauses to wait for a
  subagent (probe 3c); `check-on-stop` must exit without continuing when
  `fullyIdle` is `false` or `continuationActive` is `true` (`[H]`).
- **`transcriptPath` filename discrepancy**: `[H]` documents `transcript.jsonl`,
  while `agy` 1.5.28 passes `transcript_full.jsonl` (probe 2a); parsers must
  not hardcode the filename.
- **No `cost` field in headless JSON**: RFC-0014's cost reporting (D7141-155)
  will show token counts (and `$0` / "not reported by harness" for dollar cost
  unless priced externally) for `agy`.

## 10. Implications for viewsesh

1. **Design principles in always-loaded context (RFC-0005, D7141-048)**:
   root `AGENTS.md` uses bare `@docs/design-principles.md`, which Antigravity
   leaves unexpanded. Two options for RFC-0005: generate
   `.agents/rules/design-principles.md` with `trigger: always_on` (matching
   `.cursor/rules/design-principles.mdc`, REQ-HRN-027, and keeping `AGENTS.md`
   untouched for Claude Code), or include
   `@[Design principles](docs/design-principles.md)` in
   `.agents/rules/design-principles.md`. Note the 24,000-byte per-file cap
   (`docs/design-principles.md` is 14,592 bytes on `7a412a4`; well under cap)
   and RFC-0014's 24,000-character always-loaded budget (`AGENTS.md` 8,477 +
   `docs/design-principles.md` 14,592 = 23,069 characters, 931 under 24,000).
2. **Area rules and directory guides (RFC-0005)**: because Antigravity never
   scans subfolders below the workspace root and `trigger: glob` did not inject
   in `agy` 1.5.28, `npm run agents:sync` should generate
   `.agents/rules/<area>.md` with `trigger: model_decision` (including the
   area's `paths` in `description`) rather than relying on `trigger: glob`
   alone — or pair `model_decision` with a `PreToolUse`/`PreInvocation`
   path-matching rule injector, while tracking `trigger: glob` as an RFC-0014
   open probe.
3. **Skills (RFC-0005 REQ-HRN-058)**: Antigravity does not read
   `.claude/skills/`. Generate project skills (`verify`, `tdd`) into
   `.agents/skills/<name>/` (or register `agents/skills` via
   `.agents/skills.json`), which Cursor and Codex also read (`[7141-14]`).
4. **Hooks (RFC-0005)**: generate `.agents/hooks.json` running the same
   TypeScript hooks with `--via agy`. Normalizer adds the Antigravity camelCase
   shape (`hookEventName`, `toolCall.{id,name,args}`, `conversationId`,
   `rootConversationId`). `SessionStart` serves both `session-context`
   (`conversationId === rootConversationId`) and `subagent-context`
   (`conversationId !== rootConversationId`, REQ-HRN-255). `corpus-guard` and
   `test-first` exit 0 with `{"decision": "deny", "reason": "..."}` (never exit
   2); `format-on-edit` uses `PostToolUse` `overwriteResult` (appending lint
   findings to the original `result` field) or `PostInvocation` `injectSteps`;
   `check-on-stop` uses `Stop` returning `{"decision": "continue", "reason":
   "..."}` only when `fullyIdle === true` and `continuationActive === false`.
5. **Custom reviewers (RFC-0005 REQ-HRN-015, 041, 257)**: generate
   `.agents/agents/doc-reviewer.md` (`tools: [read_file, edit_file, run_command,
   send_message]`) and `.agents/agents/code-reviewer.md` (`tools: [read_file,
   run_command, send_message]`, omitting `write_file`/`edit_file`), appending
   each profile body as REQ-HRN-257 specifies.
6. **Credential and release-action denies (RFC-0004 REQ-SEC-155, RFC-0008
   REQ-BLD-073)**: add a checked-in `.agents/hooks.json` `PreToolUse` guard
   over `read_file`, `run_command` and `call_mcp_tool|mcp_.*`, document the
   workspace fail-open residual risk in
   `docs/engineering/credential-deny-rules.md` and RFC-0004 T16, and optionally
   generate a reference `agy` permissions JSON for `--settings` or user global
   rules (`read_file(<home>/.ssh)`, `mcp(github/<tool>)`).
7. **Attestation adapter (RFC-0007)**: add `tools/agent-hooks/src/attest/agy.ts`
   detecting `ANTIGRAVITY_AGENT=1`, parsing `ANTIGRAVITY_LS_VERSION`
   (`hub-<ver>` -> `antigravity-app/<ver>`, `cli-<ver>` -> `agy/<ver>`), reading
   `ANTIGRAVITY_CONVERSATION_ID` and `ANTIGRAVITY_SOURCE_METADATA` for
   `Agent-Session`, `role` and `agent`, and loading `model` from the
   `SessionStart` session file in `git rev-parse --git-common-dir`.
8. **Harness evaluation (RFC-0014)**: add `agy -p` to the local-only live and
   behavioural tiers on the maintainer's machine (session 40ff D40ff-001,
   pending `docs/decisions.md`; D7141-143), using `--settings` for per-trial
   scoped allowlists (REQ-HRN-231), parsing `stream-json` and
   `result.denied_actions` (REQ-HRN-224), guarding against
   `modelProvider: "gemini"` and `AGY_ADC_AUTH=true` (REQ-HRN-226), and setting
   `AGY_CLI_DISABLE_AUTO_UPDATE=true`.

## 11. Sources

Live Antigravity documentation pages read 2026-12-10 in Chrome via the
`chrome-devtools-mcp` server (`new_page` on
`https://antigravity.google/llms.txt`, followed by in-page `fetch()` of each
`.md` mirror and JSON schema):

- <https://antigravity.google/llms.txt> (documentation index)
- `[R]` <https://antigravity.google/docs/rules.md>
- `[D]` <https://antigravity.google/docs/customization-discovery.md>
- `[K]` <https://antigravity.google/docs/skills.md>
- `[S]` <https://antigravity.google/docs/subagents.md>
- `[H]` <https://antigravity.google/docs/hooks.md>
- `[P]` <https://antigravity.google/docs/permissions.md>
- `[A]` <https://antigravity.google/docs/agent-settings.md>
- `[T]` <https://antigravity.google/docs/settings.md>
- `[SC]` <https://antigravity.google/schemas/v1/settings.json>
- `[PL]` <https://antigravity.google/docs/plugins.md>
- `[M]` <https://antigravity.google/docs/mcp.md>
- `[W]` <https://antigravity.google/docs/dynamic-workflows.md>
- `[C]` <https://antigravity.google/docs/cli/reference.md>
- `[L]` <https://antigravity.google/docs/cli/headless.md>
- `[I]` <https://antigravity.google/docs/install.md>
- `[E]` <https://antigravity.google/docs/enterprise.md>
- `[MC]` <https://antigravity.google/docs/migration/claude-code.md>
- `[MCu]` <https://antigravity.google/docs/migration/cursor.md>
- Also read via the same method: `/docs/build-plugins.md`, `/docs/changelog.md`,
  `/docs/cli/using.md`, `/docs/sandbox.md`, `/docs/features.md`,
  `/docs/models.md`, `/docs/cli/modes.md`, `/docs/cli/best-practices.md`,
  `/docs/cli/commands/context.md`, `/docs/cli/commands/permissions.md`,
  `/docs/cli/commands/agents.md`,
  `/docs/learn/permissions-and-unattended-runs.md`,
  `/docs/learn/verification-and-guardrails.md`.

Bundled Antigravity App 2.0 offline skill docs (read 2026-12-10):

- `[OF-R]`
  `~/.gemini/antigravity/builtin/skills/agy-customizations/docs/rules.md`
- `[OF-H]`
  `~/.gemini/antigravity/builtin/skills/agy-customizations/docs/hooks.md`
- `[OF-J]`
  `~/.gemini/antigravity/builtin/skills/agy-customizations/docs/json_configs.md`

Repository notes and local probes:

- `[7141-17]` [7141-17-agy-cli-format.md](7141-17-agy-cli-format.md)
- `[7141-13]`
  [7141-13-claude-mech-mechanisms.md](7141-13-claude-mech-mechanisms.md)
- `[7141-14]`
  [7141-14-cursor-mech-mechanisms.md](7141-14-cursor-mech-mechanisms.md)
- Local `agy --version` (`1.5.28`), `agy --help`, `agy agents`, `agy models`,
  `agy plugin --help`, `agy mcp --help`, Antigravity App 2.0 `run_command` env
  inspection, and probes 1–6 (section 8).
