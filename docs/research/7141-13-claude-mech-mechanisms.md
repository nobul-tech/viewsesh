# Claude Code mechanisms for the viewsesh agent harness

**Intent**: **Purpose**: Record, from the official docs and local probes, how
Claude Code loads instruction files and rules, runs hooks, and defines
reusable agents, so `tools/agent-sync` and `tools/agent-hooks` can be written
test-first. **Scope**: Project- and directory-level files only. NOT Cursor or
other AGENTS.md readers (mission 7141-14). NOT user-level configuration
except where it interacts with project files. **Audience**: Session commander
7141 (RFC-0005), the authors of `tools/agent-sync` and `tools/agent-hooks`.

v1.0 (2026-12-08), mission 7141-13-claude-mech. Claude Code 2.1.339 on macOS
(`claude --version`), Node v26.3.1.
v1.1 (2026-12-08): errata markers (7141-18).
v1.2 (2026-12-09): `Since` markers in sections 2 and 3 from research 7141-71
(mission 7141-73).

Evidence labels: **doc** = verbatim quote from the page cited; **probe** =
local run described in [section 4](#4-probes); **inferred** = reasoned from
doc and probe, not observed directly; **unknown** = neither source settles
it. Bracketed letters ([M], [H], ...) key the pages listed under
[Sources](#sources).

## 1. Instruction files and path-scoped rules

### Root and nested CLAUDE.md

| Fact | Evidence |
|------|----------|
| Project file is `./CLAUDE.md` or `./.claude/CLAUDE.md` | doc [M]: "A project CLAUDE.md can be stored in either `./CLAUDE.md` or `./.claude/CLAUDE.md`." |
| Ancestors load at launch, concatenated root first | doc [M]: "Claude Code loads `CLAUDE.md` and `CLAUDE.local.md` from your current working directory and every directory above it." and "All discovered files are concatenated into context rather than overriding each other. Across the directory tree, content is ordered from the filesystem root down to your working directory." (Erratum v1.1: the fact holds, but neither quote matches the current page word for word, and the page adds that Claude Code skips the filesystem root; see Verification V2.) |
| Subdirectory files load on demand | doc [M]: "Instead of loading them at launch, Claude Code loads each one once Claude reads, writes, or edits another file in that subdirectory. Reading includes viewing the file with a Bash command that counts as a read, such as `cat` or `head` on a single file." probe A: `packages/core/CLAUDE.md` loaded with `load_reason: nested_traversal` on Read of `packages/core/src/a.ts` |
| Imports | doc [M]: "CLAUDE.md files can import additional files using `@path/to/import` syntax." "Relative paths resolve relative to the file containing the import, not the working directory. Imported files can recursively import other files, with a maximum depth of four hops." "Import parsing skips Markdown code spans and fenced code blocks." probe A: nested `@AGENTS.md` loaded with `load_reason: include` |
| External imports need approval | doc [M]: "An import in a project-level memory file is external when its path resolves outside your working directory ... The first time Claude Code encounters external imports in a project, it shows an approval dialog listing the files. If you decline, the imports stay disabled and the dialog doesn't appear again." |
| HTML comments are stripped | doc [M]: "Block-level HTML comments (`<!-- maintainer notes -->`) in CLAUDE.md files are stripped before the content is injected into Claude's context." |
| Survives compaction | doc [M]: "Project-root CLAUDE.md survives compaction ... Nested CLAUDE.md files in subdirectories and rules with `paths:` frontmatter load again on demand." |

### AGENTS.md

| Fact | Evidence |
|------|----------|
| Default mode reads AGENTS.md only when no CLAUDE.md exists | doc [M]: "By default, Claude reads `AGENTS.md` only when you have no `CLAUDE.md` in your working directory or above it." Requires v2.1.277 or later. |
| A CLAUDE.md importing AGENTS.md is the portable pattern | doc [M]: "A `CLAUDE.md` that already imports `AGENTS.md`" → "Your `CLAUDE.md`, with `AGENTS.md` included through the import"; "Keeping the import never makes Claude read `AGENTS.md` twice, whichever **Project instructions** value you use." |
| A subdirectory AGENTS.md without its own CLAUDE.md is not read once any CLAUDE.md exists above | doc [M] lists subdirectory AGENTS.md loading only under "When none count". probe A: `packages/cli/AGENTS.md` (no sibling CLAUDE.md) never loaded; its marker was absent |
| Not read | doc [M]: "`AGENTS.local.md`, `AGENTS.override.md`, or anything under a `.agents/` directory" |
| Symlink CLAUDE.md → AGENTS.md breaks on Windows | doc [M]: "Git checks a committed symlink out as a plain text file unless `core.symlinks` is enabled, which leaves that clone with a one-line `CLAUDE.md` in place of your instructions" |
| `InstructionsLoaded` does not fire for directly read AGENTS.md | doc [H]: "This event doesn't fire when Claude reads `AGENTS.md` directly ... It does fire when a `CLAUDE.md` imports your `AGENTS.md`, with `load_reason` set to `include`" |

### `.claude/rules/`

Format: Markdown, one topic per file, optional YAML frontmatter.

```markdown
---
paths:
  - "src/**/*.{ts,tsx}"
  - "**/*.test.ts"
---

# Testing rules

- Write the failing test first.
```

| Fact | Evidence |
|------|----------|
| Discovery is recursive | doc [M]: "All `.md` files are discovered recursively, so you can organize rules into subdirectories" |
| No `paths` = loaded at launch | doc [M]: "Rules without `paths` frontmatter are loaded at launch with the same priority as `.claude/CLAUDE.md`." |
| `paths` is the only field read | doc [M]: "`paths` is the only field Claude Code reads from a rule; any other field is ignored without an error." Accepts "a YAML list or a comma-separated string". |
| Cursor frontmatter makes a rule unconditional | probe A: a rule with only `description`, `globs`, `alwaysApply: false` loaded at `session_start` |
| Bad YAML = unconditional | doc [M]: "If the YAML between the markers doesn't parse, Claude Code ignores the frontmatter and loads the rule as if it had no `paths`." |
| Trigger | doc [M]: "A path-scoped rule loads when Claude uses the Read, Write, or Edit tool on a matching file." probe A: `tests.md` loaded with `load_reason: path_glob_match`, `trigger_file_path` = the `.test.ts` file |
| Glob base | doc [M]: "Project rules: the directory that contains the rule's `.claude` folder" |
| Nested rules directories | doc [M] lists "Rules files in a subdirectory's `.claude/rules/`" among files that "load on demand". probe A: `packages/cli/.claude/rules/nested.md` loaded with `load_reason: nested_traversal` on Read of `packages/cli/src/b.ts` |
| Ancestor rules load when started in a subdirectory | probe D: root `.claude/rules/cursorstyle.md` present in a session started in `packages/core` |
| User rules and project rules do not override each other | doc [M]: "Neither set overrides the other: if a user rule and a project rule conflict, Claude may follow either one" |

Glob syntax, doc [M]:

| Pattern | Matches |
|---------|---------|
| `**/*.ts` | `.ts` files anywhere under the base directory |
| `src/**/*` | All files under the base directory's `src/` |
| `*.md` | `.md` files anywhere under the base directory |
| `/*.md` | `.md` files directly in the base directory, not in subfolders |
| `src/components/*.tsx` | `.tsx` files directly in `src/components/` |

Brace expansion works (`src/**/*.{ts,tsx}`); "a rule's whole `paths` list
shares one budget of 1,000 expanded patterns and 4 MiB". A literal `[` must be
escaped inside single quotes.

## 2. Hooks

### Configuration

Project hooks live in `.claude/settings.json` (committed) or
`.claude/settings.local.json` (personal). Three levels: event → matcher group
→ handlers. Doc [H]: "Hook entries merge across settings levels rather than
replacing each other". "If you define the same handler in more than one
settings file, it runs once."

Handler types (doc [H]): `command`, `http`, `mcp_tool`, `prompt`, `agent`
("Agent hooks are experimental and may change").

Command hook fields beyond `type`, `if`, `timeout`, `statusMessage`, `once`:
`command`, `args`, `async`, `asyncRewake`, `shell`, `onFailure`. Timeouts,
doc [H]: "Defaults: 600 for `command`, `http`, and `mcp_tool`; 30 for
`prompt`; 60 for `agent`." Claude Code lowers the default "to 30 on
`UserPromptSubmit`"; `SessionEnd` hooks "share a 1.5-second budget".

Exec form (doc [H]): "**Exec form** runs when `args` is present. Claude Code
resolves `command` as an executable on `PATH` and spawns it directly with
`args` as the argument vector. There is no shell". "The `node` plus
script-path pattern works on every platform because `node.exe` is a real
binary."

Matchers (doc [H]): `"*"`, `""` or omitted match all; letters, digits, `_`,
`-`, spaces, `,` and `|` are exact names (`Edit|Write`); anything else is an
unanchored JavaScript regex. The `if` field takes one permission rule such
as `"Edit(*.ts)"` and is "Only evaluated on `PreToolUse`, `PostToolUse`,
`PostToolUseFailure`, `PermissionRequest`, `PermissionDenied`, and
`PreSkillShellCommand`."

### Input, blocking and feedback

Every event gets the common fields `session_id`, `prompt_id`,
`transcript_path`, `cwd`, `scratchpad_dir`, `permission_mode`, `effort`,
`hook_event_name`, plus `agent_id` and `agent_type` inside subagents or
`--agent` sessions (doc [H], not every event gets every field).

Exit codes, doc [H]:

- "**Success**: your hook exits 0. Claude Code applies any JSON output fields
  your hook printed"
- "**Blocking error**: your hook exits 2. On events that can block, Claude
  Code stops the action." The reason is stderr.
- "**Non-blocking error**: your hook exits with any other code ... The action
  proceeds unless the hook is one whose failure blocks the action, such as a
  hook with its `onFailure` field set to `"block"`."
- "Claude never sees stderr from a hook that exits 0."
- Stdout counts as JSON "only when you print one JSON object ... with nothing
  around it but whitespace".

JSON output: universal `continue`, `stopReason`, `systemMessage`,
`terminalSequence`; top-level `decision: "block"` + `reason`; and
`hookSpecificOutput` with `hookEventName`. Doc [H]: "A hook's
`additionalContext`, `systemMessage`, and `initialUserMessage` strings, and its
plain stdout, are capped at 10,000 characters". (Since 2026-12-09: the hooks
page [H] says output past the cap is moved to a file, and Claude gets the file
path and a preview of up to the first 2,000 characters, with no request to
read the file; research [7141-71](7141-71-agent-harness.md), section 7 and
Verification V52.) PreToolUse precedence:
"`deny` > `defer` > `ask` > `allow`". Doc [H] on gates: "On `PreToolUse`, a
timed-out `command`, `http`, or `mcp_tool` hook doesn't block the tool call,
except for hooks whose failure blocks the action"; `onFailure` "Requires
Claude Code v2.1.295 or later".

### Every event

- **Event-specific input**: fields beyond the common ones, from each event's
  input section in [H]: the first JSON example, plus the field tables for
  events marked `*`. Read the event section before coding a handler.
- **Block**: the "Can block?" column of [H] "Exit code 2 behavior per event".

| Event | Matcher filters | Event-specific input | Block | Feedback channel |
|-------|-----------------|----------------------|-------|------------------|
| SessionStart* | `startup`, `resume`, `clear`, `compact`, `fork` | `source`, `model`, `agent_type`, `session_title`; on resume/fork `seconds_since_last_response`, `context_tokens`, `prompt_cache_likely_expired`, `estimated_cache_write_usd` | No | plain stdout or `additionalContext`; also `initialUserMessage`, `sessionTitle`, `watchPaths`, `reloadSkills` |
| Setup | `init`, `maintenance` | `trigger` | No | none (output discarded) |
| InstructionsLoaded* | `session_start`, `nested_traversal`, `path_glob_match`, `include`, `compact` | `file_path`, `memory_type`, `load_reason`, `globs`, `trigger_file_path`, `parent_file_path` | No | none (async, observability) |
| UserPromptSubmit* | none | `prompt`, `session_title` | Yes | `decision`, `reason`, `additionalContext`, plain stdout |
| UserPromptExpansion | command name | `expansion_type`, `command_name`, `command_args`, `command_source`, `prompt` | Yes | `decision`, `additionalContext` |
| PreSkillShellCommand* | `Bash`, `PowerShell` | `tool_name`, `tool_input.command`, `tool_use_id`, `command_name`, `command_source`, `invoked_by` | Yes | PreToolUse format; can only block |
| MessageDisplay | none | `turn_id`, `message_id`, `index`, `final`, `delta` | No | `displayContent` (display only) |
| PreToolUse* | tool name | `tool_name`, `tool_input`, `tool_use_id`, `mcp_server` for MCP tools | Yes | `permissionDecision`, `permissionDecisionReason`, `updatedInput`, `additionalContext` |
| PermissionRequest | tool name | `tool_name`, `tool_input`, `permission_suggestions` | No (exit 2 ignored) | `decision.behavior` allow/deny |
| PermissionDenied | tool name | `tool_name`, `tool_input`, `tool_use_id`, `reason` | No | `retry: true` |
| PostToolUse* | tool name | `tool_name`, `tool_input`, `tool_response`, `tool_use_id`, `duration_ms` | No (stderr to Claude) | `decision`, `reason`, `additionalContext`, `updatedToolOutput` |
| PostToolUseFailure | tool name | `tool_name`, `tool_input`, `tool_use_id`, `error`, `is_interrupt`, `duration_ms` | No (stderr to Claude) | `additionalContext` |
| PostToolBatch | none | `tool_calls` | Yes | `decision` |
| Notification | notification type | `message`, `notification_type` | No | `terminalSequence` |
| SubagentStart* | agent type | `agent_id`, `agent_type` | No | `additionalContext` into the subagent |
| SubagentStop* | agent type | `stop_hook_active`, `agent_id`, `agent_type`, `agent_transcript_path`, `last_assistant_message`, `background_tasks`, `session_crons` | Yes | as Stop |
| TaskCreated | none | `task_id`, `task_subject`, `task_description`, `teammate_name`, `team_name` | Yes | exit 2 or `decision` |
| TaskCompleted | none | same as TaskCreated | Yes | exit 2 or `decision` |
| Stop* | none | `stop_hook_active`, `last_assistant_message`, `background_tasks`, `session_crons` | Yes | `decision: "block"` + `reason`, or `additionalContext` |
| StopFailure | error type | `error`, `error_details`, `last_assistant_message` | No | ignored except `terminalSequence` |
| TeammateIdle | none | `teammate_name`, `team_name` | Yes | exit 2 or `decision` |
| ConfigChange | `user_settings`, `project_settings`, `local_settings`, `policy_settings`, `skills` | `source`, `file_path` | Yes (not policy) | `decision` |
| CwdChanged | none | `old_cwd`, `new_cwd` | No | none |
| DirectoryAdded | `slash_command`, `register_repo_root` | `directory`, `source` | No | none |
| FileChanged | literal file names | `file_path`, `event` | No | none |
| WorktreeCreate | none | `name` | Yes (any non-zero) | stdout = worktree path |
| WorktreeRemove | none | `worktree_path` | Yes (any non-zero) | exit code |
| PreCompact | `manual`, `auto` | `trigger`, `custom_instructions` | Yes | stdout = summary instructions |
| PostCompact | `manual`, `auto` | `trigger`, `compact_summary` | No | none |
| PreModelSwitch | target model name | `from_model`, `to_model`, `requested_model`, `source`, `context_tokens`, `prompt_cache_warm`, `cache_ttl`, `estimated_cache_write_usd`, `pricing` | Yes | `permissionDecision` or `decision` |
| PostModelSwitch | target model name | as PreModelSwitch | No | `additionalContext` |
| Elicitation | MCP server name | `mcp_server_name`, `message`, `mode`, `requested_schema`, `url` | Yes | `action`, `content` |
| ElicitationResult | MCP server name | `mcp_server_name`, `action`, `content`, `mode` | Yes | `action`, `content` |
| SessionEnd | `clear`, `resume`, `logout`, `prompt_input_exit`, `other` | `reason` | No | none |

Tool inputs the viewsesh hooks need (doc [H]): Write `file_path`, `content`;
Edit `file_path`, `old_string`, `new_string`, `replace_all`; Bash and
PowerShell `command`, `description`, `timeout`, `run_in_background`. "For the
file tools `Write`, `Edit`, and `Read`, `tool_input.file_path` is always
absolute"; "On Windows, the path arrives with backslash separators".

### Minimal working example

Verified by probe A with probe paths; viewsesh paths substituted. Exec form,
so no Git Bash is needed on Windows (inferred from doc [H] above; not run on
Windows).

```json
{
  "hooks": {
    "SessionStart": [
      { "hooks": [ { "type": "command", "command": "node",
        "args": ["${CLAUDE_PROJECT_DIR}/tools/agent-hooks/src/session-context.ts"] } ] }
    ],
    "PreToolUse": [
      { "matcher": "Write|Edit",
        "hooks": [ { "type": "command", "command": "node",
          "args": ["${CLAUDE_PROJECT_DIR}/tools/agent-hooks/src/corpus-guard.ts"],
          "onFailure": "block" } ] }
    ],
    "PostToolUse": [
      { "matcher": "Write|Edit",
        "hooks": [ { "type": "command", "command": "node",
          "args": ["${CLAUDE_PROJECT_DIR}/tools/agent-hooks/src/format-on-edit.ts"] } ] }
    ],
    "Stop": [
      { "hooks": [ { "type": "command", "command": "node",
        "args": ["${CLAUDE_PROJECT_DIR}/tools/agent-hooks/src/check-on-stop.ts"] } ] }
    ]
  }
}
```

The guard denies by printing, then exiting 0:

```json
{"hookSpecificOutput":{"hookEventName":"PreToolUse","permissionDecision":"deny","permissionDecisionReason":"real-corpus paths are never written"}}
```

The probe hook (`probe/p1/hooks/probe-hook.ts`, TypeScript with interfaces and
type annotations) ran under `node <file>.ts` with no flag on Node v26.3.1.
The minimum Node version for type stripping was not checked here.

## 3. Reusable agents, commands and workflows

### Subagents (`.claude/agents/*.md`)

```markdown
---
name: doc-reviewer
description: Reviews one Markdown file against the viewsesh doc standard. Use proactively after editing a .md file.
tools: Read, Glob, Grep
model: inherit
---

You are the viewsesh doc reviewer. ...
```

| Fact | Evidence |
|------|----------|
| Scope priority | doc [S]: managed (1), `--agents` CLI flag (2), `.claude/agents/` (3), `~/.claude/agents/` (4), plugin (5) |
| Nested agents dirs | doc [S]: "every `.claude/agents/` between there and the repository root is scanned", closest wins; "Claude Code scans `.claude/agents/` and `~/.claude/agents/` recursively" |
| Required fields | doc [S]: "Only `name` and `description` are required." A file with no `name` is "documentation"; `name` but no `description` is skipped |
| Other fields | doc [S]: `tools`, `disallowedTools`, `model`, `permissionMode`, `maxTurns`, `autoCompactWindow`, `skills`, `mcpServers`, `hooks`, `memory`, `background`, `omitClaudeMd`, `effort`, `isolation`, `color`, `initialPrompt`, `experimental`. Unknown fields are ignored without error (Erratum v1.1: this last sentence is not in [S], so it is unverified, not doc; the closest [S] statement is that `--agents` JSON ignores `color` and `experimental`; see Verification V43.) |
| Body | doc [S]: "The body becomes the system prompt ... not the Claude Code system prompt." Subagents still get CLAUDE.md files and project rules unless `omitClaudeMd: true` |
| Live reload | doc [S]: "Claude Code detects the change within a few seconds and the next delegation uses the updated definition, with no restart needed." |
| Frontmatter hooks need workspace trust | doc [S]: "a `-p` session doesn't count as trusted". probes B and C: the agent's frontmatter `PreToolUse` hook never fired (Since 2026-12-09: [S] exempts user-level agents and `--agents` definitions: "Hooks from user-level subagents in `~/.claude/agents/` and from definitions you pass with `--agents` run without this step."; research [7141-71](7141-71-agent-harness.md), section 7 and Verification V53.) |

Invocation:

| Path | How | Evidence |
|------|-----|----------|
| Interactive | name it in the prompt, or `@"doc-reviewer (agent)"`, or `@agent-doc-reviewer` | doc [S] |
| Headless, delegated | `claude -p "Use the doc-reviewer subagent to review AGENTS.md"` | probe B: `SubagentStop` with `agent_type: doc-reviewer`; answer `REVIEWER-OK 3` returned after the background run finished |
| Headless, as the session agent | `claude -p --agent doc-reviewer "Review AGENTS.md."` | probe C: `REVIEWER-OK 3`; hooks saw `agent_type: doc-reviewer` |
| Ad hoc definition | `claude -p --agents ./agents.json "..."` (file form v2.1.281+) | doc [S], not probed |
| Project default | `.claude/settings.json`: `{"agent": "doc-reviewer"}` | doc [S], not probed |
| Workflow tool | `agent(prompt, {agentType: 'doc-reviewer'})` | bundled `/workflow-authoring` skill (2.1.339): "opts.agentType uses a custom subagent type (e.g. 'general-purpose', 'code-reviewer') instead of the default workflow subagent — resolved from the same registry as the Agent tool; composes with schema". Not probed (no Workflow tool in this mission). The public workflows page does not document `agentType` |

### Skills and legacy commands

Doc [K]: "**Custom commands have been merged into skills.** Your existing
`.claude/commands/` files keep working." Skill path:
`.claude/skills/<name>/SKILL.md`; nested `<subdir>/.claude/skills/` load
"the first time Claude reads or edits a file in that subdirectory". A skill
with `context: fork` and `agent: doc-reviewer` runs the skill body as the
task of a `doc-reviewer` subagent, giving a `/review-doc` command. Set
`disable-model-invocation: true` to make it manual only.

### Saved workflows

Doc [W]: saved scripts live in `.claude/workflows/` ("shared with everyone
who clones the repo") and run as `/<name>`. "keep `export const meta` as the
first statement, and keep it a plain object literal with a `name` and a
`description`." "Claude Code makes `Date.now()`, `Math.random()`, and a
no-argument `new Date()` throw inside the script". A saved workflow reads
input from the `args` global.

## 4. Probes

Five headless prompts, all `claude -p --model haiku --setting-sources
project,local`, in a throwaway project
`.scratch/session-7141-13c/probe/p1/` with marker strings in each instruction
file and a TypeScript hook that logs every `InstructionsLoaded`, `Stop` and
`SubagentStop` event. Scripts and raw output are in the same scratch
directory (`probe-a.sh`, `probe-bc.sh`, `probe-d.sh`, `probe-e.sh`,
`*-output.log`; local only). No user configuration was changed.

| Probe | Question | Result |
|-------|----------|--------|
| A | Root and nested loading, rules, TS guard, from the project root | Loaded: root CLAUDE.md, its `@AGENTS.md` (`include`), Cursor-style rule (`session_start`), `tests.md` (`path_glob_match`), `packages/core/CLAUDE.md` and its AGENTS.md (`nested_traversal`, `include`), nested `packages/cli/.claude/rules/nested.md` (`nested_traversal`). Not loaded: `packages/cli/AGENTS.md`. SessionStart plain stdout reached context. TS guard denied `fixtures-real/x.txt`; file not created |
| B | Project subagent through the Agent tool | Works; ran in the background, `-p` waited and printed its answer. Frontmatter hook did not run |
| C | Same agent with `--agent` | Works. Frontmatter hook did not run |
| D | Session started in `packages/core` of a git repo | No root `.claude/settings.json` hook ran (no SessionStart marker, no log). By the model's own listing: root CLAUDE.md, root `.claude/rules/` and `packages/core/AGENTS.md` loaded; root `@AGENTS.md` import missing. Write outside the working directory was refused by permissions, not by the hook |
| E | Same as D with `--debug-file` | Debug log looks for settings in `packages/core/.claude/settings.json` and the root `settings.local.json` only. Root `@AGENTS.md` missing again |

Probe A's hook log points to why the root `@AGENTS.md` import is missing in
probes D and E: the ancestor `viewsesh/CLAUDE.md` (written by a parallel
mission) loaded, but its `@AGENTS.md` import produced no `include` event,
while the probe's own import did. In every run, an import that resolved
outside the working directory was dropped, which matches the
external-import rule in [M] (inferred: no debug line names the skip). User
`~/.claude/CLAUDE.md` and `~/.claude/rules/` loaded despite
`--setting-sources project,local`.

## 5. Gotchas

### Windows

- Shell-form hooks run in Git Bash, or PowerShell without it; exec form
  (`command` + `args`) needs a real executable such as `node.exe`, not `.cmd`
  shims [H].
- Without Git Bash, a failing shell-form `PreToolUse` command hook "with
  `onFailure` unset can instead block the action"; set `onFailure` explicitly
  [H].
- Hooks that inspect shell commands must match `Bash|PowerShell`; "A hook that
  matches only `Bash` never fires" where PowerShell is the primary shell [H].
- Normalise `\` to `/` before comparing `file_path` [H].
- `CLAUDE_ENV_FILE` is not available to hooks that run in PowerShell [H].
- Do not commit CLAUDE.md as a symlink [M].

### Precedence and scope

- `.claude/settings.json` (hooks, permissions, `agent`) is read only from the
  primary working directory: doc [T] "to use a file committed at the
  repository root, start Claude Code there". Probe D confirms.
- CLAUDE.md files concatenate; nothing overrides. Conflicting instructions:
  "Claude may pick one arbitrarily" [M].
- Settings precedence: "managed settings, command line, project local,
  shared project, user" [T]; hooks merge instead.
- Subagent name collisions: higher scope wins; within one directory, only one
  loads [S].
- Under `claude -p` or the SDK, hooks in settings files run without the trust
  dialog; project subagent frontmatter hooks never run there [P].
  (Erratum v1.1: [P] says this only for a folder that was never trusted; the
  docs do not say these hooks are skipped under `-p` in a folder already
  trusted interactively; see Verification V68.)

### Size limits

- CLAUDE.md: "target under 200 lines"; a file over 4 MiB is skipped [M].
- On-demand files (nested CLAUDE.md, their imports, path-scoped and nested
  rules): 40,000 characters with a 200K context window, 150,000 on 1M-window
  later models; past that "Claude receives only the start of it" [M].
  (Erratum v1.1: [M] now says 200,000 characters on Claude Opus 4.6 and
  Claude Sonnet 4.6 and 150,000 on later models, and before v2.1.309 no limit
  applied to on-demand files; see Verification V70.)
- Imports: four hops [M]. Hook text output: 10,000 characters [H]. Subagent
  descriptions: 15,000-token startup warning [S]. Skill `description` +
  `when_to_use`: truncated at 1,536 characters [K].

### Reload

- Settings, including hooks, reload on edit: "Direct edits to hooks in
  settings files are normally picked up automatically by the file watcher"
  [H].
- `.claude/agents/` and skills are watched [S] [K]; `/reload-skills` re-reads
  workflow directories [W].
- Whether an edited CLAUDE.md or rule reloads mid-session: unknown (not
  stated in [M]); a nested file loads once, on first access.
- Stop hooks: "after stop hooks have continued the turn eight times in a row,
  Claude Code overrides the next block" [H]; check `stop_hook_active`.

## 6. Implications for viewsesh

What the plan can do as written:

- Root `AGENTS.md` + root `CLAUDE.md` with `@AGENTS.md` and Claude-only notes
  below it: works (probe A).
- Per-directory `AGENTS.md` + `CLAUDE.md` importing it: works, loads on first
  Read/Write/Edit in that directory (probe A).
- Hooks written once in TypeScript, run as `node <file>.ts` in exec form:
  works on macOS (probe A); Windows not run.
- A saved doc-reviewer: `.claude/agents/doc-reviewer.md`, re-runnable
  interactively, with `claude -p --agent doc-reviewer`, and from a saved
  workflow with `agentType: 'doc-reviewer'` (last one unprobed).

What Claude Code cannot do, or does differently:

1. **Every AGENTS.md needs a CLAUDE.md twin.** Because the root has a
   CLAUDE.md, Claude never reads any AGENTS.md directly (probe A). The
   generator should create the twin and a check should fail on a missing one.
2. **Rules need tool-specific frontmatter.** Cursor's `globs` and
   `alwaysApply` are ignored, so a shared file would load on every session
   (probe A). Emit `paths:` for `.claude/rules/*.md` and Cursor fields for
   `.cursor/rules/*.mdc` from one source.
3. **Launching in a subdirectory drops all project hooks** and the root
   `@AGENTS.md` import (probes D, E). The corpus guard then does not run.
   Options: tell agents and contributors to start at the repo root; generate
   a `.claude/settings.json` in each directory people start in (its
   `${CLAUDE_PROJECT_DIR}` is that directory, so scripts need `../..` paths);
   keep the CI corpus guard (D7141-010) as the backstop. Followed up in
   [RFC-0005](../../rfcs/0005-agent-harness.md).
4. **Hooks are not a hard gate by default.** A failed or timed-out hook lets
   the call through unless `onFailure: "block"` is set (v2.1.295+); the `if`
   filter "is best-effort". Pair the guard with `permissions.deny` rules for
   the real-corpus paths.
5. **Format on edit misses Bash writes.** PostToolUse on `Edit|Write` does not
   fire when "a `Bash` command or a process outside Claude Code rewrites the
   same file" [H]; the Stop check should cover the whole diff.
6. **Session-start context duplicates instruction files** if it prints
   AGENTS.md; doc [M] says to remove such a hook. Keep it to dynamic state
   (branch, open RFC, corpus path status), under 10,000 characters.
7. **Subagent frontmatter hooks do not run headless.** (Erratum v1.1: they
   are skipped in a folder that was never trusted, where probes B and C ran;
   the docs do not say they are skipped headless in a trusted folder. The
   recommendation stands; see Verification V78.) Put the reviewer's
   guards in `.claude/settings.json`, not in the agent file (probes B, C).
8. **InstructionsLoaded is a free test oracle.** A hook that logs
   `load_reason`, `file_path` and `trigger_file_path` gives the agent-sync
   tests a deterministic check of which guide loaded for which file, as these
   probes did.
9. **Nested `.claude/rules/` and nested `.claude/skills/` exist** and load on
   demand; directory-scoped rules could live beside the code instead of in
   the root `.claude/rules/` (probe A).
10. **`/doctor prompt-audit` (v2.1.283+) is a candidate second check**
    beside the doc-reviewer. It audits CLAUDE.md, AGENTS.md, rules, agents
    and skills for conflicts and dead references [M].

## Sources

All pages read 2026-12-08 in the chrome-devtools MCP browser: [M], [H], [S]
and [K] by opening the page; the others by `fetch()` of the `.md` URL inside
the docs page. No WebFetch.

- [M] <https://code.claude.com/docs/en/memory.md>
- [H] <https://code.claude.com/docs/en/hooks.md>
- [S] <https://code.claude.com/docs/en/sub-agents.md>
- [K] <https://code.claude.com/docs/en/skills.md>
- [W] <https://code.claude.com/docs/en/workflows.md>
- [T] <https://code.claude.com/docs/en/settings.md>
- [P] <https://code.claude.com/docs/en/permissions.md> ("What runs before you
  trust a folder")
- <https://code.claude.com/docs/en/large-codebases.md>
- <https://code.claude.com/docs/en/cli-reference.md> (`--agent`, `--agents`,
  `--bare`, `--setting-sources`)
- Bundled skill `/workflow-authoring`, Claude Code 2.1.339 (`agentType`)
- Probes A-E, this document's section 4

Reading note (v1.1): in the Verification section below, probe 1 re-runs
probe A and probe 2 re-runs probes D and E.

## Verification (7141-15-verify-13, v1.0)

Independent check, 2026-12-08, by mission 7141-15-verify-13, who did not
see the author's notes. Each claim above was checked against the page it
cites. Pages [M], [H], [S], [K], [W], [T] and [P] were fetched as `.md`
with `fetch()` inside a chrome-devtools MCP page on code.claude.com (no
WebFetch). Quotes were matched as substrings after whitespace was
normalised. Two probes were re-run in a fresh project. Claude Code 2.1.339,
Node v26.3.1, macOS. Scripts, page copies and raw output are in
`.scratch/session-7141-15v13/` (local only).

**Result: confirmed=74 refuted=2 unverifiable=3.** V1-V79 below are this
section's IDs. Each one names the row it checks.

### Refuted

- **V68**, section 5 "Precedence and scope", last bullet: "project subagent
  frontmatter hooks never run there" (under `claude -p`). [P] narrows this
  to a folder that was never trusted. Its column heading reads "`claude -p`
  or the SDK, folder never trusted", and the frontmatter-hooks row says "Not
  used". [S] says: "Until you trust the folder, the subagent still runs, but
  Claude Code skips its frontmatter hooks", and "a `-p` session doesn't count
  as trusted". So `-p` does not grant trust, but the docs do not say it
  disables these hooks in a folder that was already trusted interactively.
  Trusting a folder needs the interactive dialog, so this was not probed.
  Probes B and C ran in an untrusted scratch folder, which fits the docs.
- **V78**, section 6, item 7: "Subagent frontmatter hooks do not run
  headless". Same evidence as V68. The item's recommendation still holds:
  [P] marks hooks in settings files "Used" in both untrusted columns, and
  frontmatter hooks are not used in either.

### Unverifiable

- **V43**, section 3, "Other fields": "Unknown fields are ignored without
  error". [S] has no such sentence. The closest is about `--agents` JSON:
  "`color` and `experimental` aren't accepted here and are ignored rather
  than rejected". The field list itself is confirmed.
- **V48**, section 3, "Headless, delegated" (probe B). This result comes
  only from a probe, and the probe was not re-run.
- **V49**, section 3, "Headless, as the session agent" (probe C). The probe
  was not re-run. [S] documents the flag: "`claude --agent
  my-plugin:review:security`".

### Confirmed, with wording corrections

- **V2**, section 1, "Ancestors load at launch": the fact holds, but neither
  quote matches the current page word for word. The page reads "from your
  current working directory and the directories above it" and "content is
  ordered from the highest directory down to your working directory". It
  also says "Claude Code skips the filesystem root when it checks parent
  directories".
- **V28**, section 2, "Configuration", timeouts: [H] also lowers the default
  to 30 on `PreModelSwitch` and `PostModelSwitch`, and to 10 on
  `MessageDisplay`.
- **V30**, section 2, "Matchers": [H] adds an exception: "`FileChanged` and
  `StopFailure` use a narrower exact-match set".
- **V35**, section 2, `onFailure` version: [H] adds "On `mcp_tool` hooks,
  `onFailure` requires v2.1.328 or later."
- **V70**, section 5, "Size limits", on-demand files: [M] says "200,000
  characters on Claude Opus 4.6 and Claude Sonnet 4.6, and 150,000
  characters on later models", and "Before v2.1.309, Claude Code didn't apply
  this limit to files that load on demand."
- **V77**, section 6, item 6: [M] gives this advice for the case where
  Claude reads AGENTS.md directly: "Once Claude reads `AGENTS.md` directly,
  the hook adds a second copy". A hook that prints AGENTS.md also duplicates
  it when the root CLAUDE.md imports it (inferred).

### Confirmed

| ID | Row checked | Evidence (verbatim from the cited page, or probe) |
|----|-------------|---------------------------------------------------|
| V1 | 1, project file | [M] "either `./CLAUDE.md` or `./.claude/CLAUDE.md`" |
| V3 | 1, subdirectory on demand | [M] "loads each one once Claude reads, writes, or edits another file in that subdirectory"; probe 1 |
| V4 | 1, imports | [M] "with a maximum depth of four hops" |
| V5 | 1, external imports | [M] "it shows an approval dialog listing the files" |
| V6 | 1, HTML comments | [M] "are stripped before the content is injected into Claude's context" |
| V7 | 1, compaction | [M] "Project-root CLAUDE.md survives compaction" |
| V8 | 1, AGENTS.md default | [M] "Reading `AGENTS.md` directly requires Claude Code v2.1.277 or later." |
| V9 | 1, CLAUDE.md imports AGENTS.md | [M] "Keeping the import never makes Claude read `AGENTS.md` twice" |
| V10 | 1, subdirectory AGENTS.md | [M] lists it only under "When none count"; probe 1: `CLIAGENTS-V13` absent, no load event |
| V11 | 1, not read | [M] "`AGENTS.local.md`, `AGENTS.override.md`, or anything under a `.agents/` directory" |
| V12 | 1 and 5, symlink | [M] "unless `core.symlinks` is enabled" |
| V13 | 1, InstructionsLoaded | [H] "It does fire when a `CLAUDE.md` imports your `AGENTS.md`, with `load_reason` set to `include`" |
| V14 | 1, rules recursive | [M] "All `.md` files are discovered recursively" |
| V15 | 1, no `paths` | [M] "are loaded at launch with the same priority as `.claude/CLAUDE.md`" |
| V16 | 1, `paths` only field | [M] "any other field is ignored without an error" |
| V17 | 1, Cursor frontmatter | probe 1: `cursorstyle.md` (`description`, `globs`, `alwaysApply: false`) loaded, `load_reason: session_start` |
| V18 | 1, bad YAML | [M] "loads the rule as if it had no `paths`" |
| V19 | 1, trigger | [M] "when Claude uses the Read, Write, or Edit tool on a matching file"; probe 1: `path_glob_match`, trigger `src/x.test.ts` |
| V20 | 1, glob base | [M] "the directory that contains the rule's `.claude` folder" |
| V21 | 1, nested rules | [M] "Rules files in a subdirectory's `.claude/rules/`"; probe 1: `nested_traversal` on Read of `packages/cli/src/b.ts` |
| V22 | 1, ancestor rules | probe 2: model listed `RULECURSOR-V13` from the root rules (self-report; no hook ran to log it) |
| V23 | 1, user vs project rules | [M] "Neither set overrides the other" |
| V24 | 1, glob table | [M] "`.md` files directly in the base directory, not in subfolders" (all five rows match) |
| V25 | 1, braces and `[` | [M] "shares one budget of 1,000 expanded patterns and 4 MiB"; "escape it inside single quotes" |
| V26 | 2, locations and merge | [H] "The configuration has three levels of nesting"; "it runs once" |
| V27 | 2, handler types | [H] "Agent hooks are experimental and may change" |
| V29 | 2, exec form | [H] "spawns it directly with `args` as the argument vector. There is no shell" |
| V31 | 2, default timeouts | [H] "Defaults: 600 for `command`, `http`, and `mcp_tool`; 30 for `prompt`; 60 for `agent`." |
| V32 | 2, `if` field | [H] "Only evaluated on `PreToolUse`, `PostToolUse`, `PostToolUseFailure`" |
| V33 | 2, common input | [H] common-input table holds every listed field; for `permission_mode`: "Not all events receive this field" |
| V34 | 2, exit codes | [H] "Claude never sees stderr from a hook that exits 0." |
| V36 | 2, every event (34 rows) | [H] "Exit code 2 behavior per event": Block matches row for row; matchers match "What the matcher filters"; inputs match each event's JSON example and field table; Feedback column spot-checked on 20 events, no contradiction |
| V37 | 2, tool inputs | [H] "`tool_input.file_path` is always absolute" |
| V38 | 2, minimal example | [H] example uses `"args": ["${CLAUDE_PROJECT_DIR}/.claude/hooks/check-command.js` with `onFailure`; probe 1: deny JSON with exit 0 blocked the Write, file absent |
| V39 | 2, TS under node | probe 1: `probe-hook.ts` with an `interface` ran as `node <file>.ts` on Node v26.3.1, no flag |
| V40 | 3, scope priority | [S] "Claude Code uses the one from the higher-priority location" |
| V41 | 3, nested agents dirs | [S] "uses the definition closest to the working directory" |
| V42 | 3, required fields | [S] "**No `name`**: Claude Code treats the file as documentation"; "**A `name` but no `description`**: Claude Code skips the file" |
| V44 | 3, body | [S] "The body becomes the system prompt" |
| V45 | 3, live reload | [S] "with no restart needed" |
| V46 | 3, frontmatter hooks need trust | [S] "a `-p` session doesn't count as trusted" |
| V47 | 3, interactive invocation | [S] "`@agent-<name>` for local subagents" |
| V50 | 3, `--agents` file | [S] "The file form requires Claude Code v2.1.281 or later." |
| V51 | 3, project default | [S] "set `agent` in `.claude/settings.json`" |
| V52 | 3, Workflow `agentType` | bundled `/workflow-authoring` (2.1.339): "resolved from the same registry as the Agent tool"; [W] never mentions `agentType` |
| V53 | 3, skills | [K] "Your existing `.claude/commands/` files keep working."; "Claude Code starts a new subagent of the type set in the `agent` field" |
| V54 | 3, saved workflows | [W] "The script reads it as a global named `args`." |
| V55 | 4, probe A | probe 1 reproduced every load and non-load in the row, the SessionStart stdout and the guard denial |
| V56 | 4, probe D | probe 2: no root-settings hook ran; root `@AGENTS.md` marker missing. Write outside the working directory not re-tested |
| V57 | 4, probe E | probe 2 debug log checks `packages/core/.claude/settings.json` and the root `settings.local.json`, never the root `settings.json` |
| V58 | 4, ancestor import and user rules | probe 1: ancestor `viewsesh/CLAUDE.md` loaded with no `include` for its `@AGENTS.md`; `~/.claude/CLAUDE.md` and user rules without `paths` loaded under `--setting-sources project,local` |
| V59 | 5, exec form on Windows | [H] "are not executables and can't be spawned without a shell" |
| V60 | 5, `onFailure` unset | [H] "with `onFailure` unset can instead block the action" |
| V61 | 5, `Bash` matcher | [H] "A hook that matches only `Bash` never fires there." |
| V62 | 5, backslashes | [H] "On Windows, the path arrives with backslash separators" |
| V63 | 5, `CLAUDE_ENV_FILE` | [H] "neither does a hook that runs in PowerShell" |
| V64 | 5, primary directory | [T] "to use a file committed at the repository root, start Claude Code there"; probe 2 |
| V65 | 5, concatenation | [M] "Claude may pick one arbitrarily" |
| V66 | 5, settings precedence | [T] "managed settings, command line, project local, shared project, user" |
| V67 | 5, name collisions | [S] "Claude Code loads only one of them" |
| V69 | 5, CLAUDE.md size | [M] "Claude Code skips a CLAUDE.md file over 4 MiB." |
| V71 | 5, other limits | [S] "exceed 15,000 tokens"; [K] "is truncated at 1,536 characters" |
| V72 | 5, hook reload | [H] "normally picked up automatically by the file watcher" |
| V73 | 5, agents, skills, workflows | [S] "Claude Code watches `~/.claude/agents/` and `.claude/agents/`."; [W] "to re-read the workflow directories" |
| V74 | 5, Stop loop | [H] "continued the turn eight times in a row" |
| V75 | 6, item 4 | [H] "Because the `if` filter is best-effort, use the permission system rather than a hook to enforce a hard allow or deny." |
| V76 | 6, item 5 | [H] "a `Bash` command or a process outside Claude Code rewrites the same file" |
| V79 | 6, item 10 | [M] "`/doctor prompt-audit` requires Claude Code v2.1.283 or later."; it covers "CLAUDE.md, CLAUDE.local.md, and AGENTS.md files, plus the rules, skills, commands, subagents" |

### Re-run probes

Both probes ran in a new git repository,
`.scratch/session-7141-15v13/probe/v1/`, whose layout mirrors probe A. Each
instruction file holds a marker ending in `-V13`. Hooks are defined in exec
form with absolute paths, not `${CLAUDE_PROJECT_DIR}`, so a hook that never
runs cannot be confused with a path that resolved wrongly. The TypeScript
hook logs `SessionStart`, `InstructionsLoaded` and `PreToolUse`. Both runs
used `claude -p --model haiku --setting-sources project,local
--allowedTools "Read,Write" -- "<prompt>"`.

| Probe | Re-runs | Result | Matches the author's result |
|-------|---------|--------|-----------------------------|
| 1 | A, from the project root | Hook log shows root CLAUDE.md (`session_start`), its `@AGENTS.md` (`include`), `cursorstyle.md` (`session_start`), `packages/core/CLAUDE.md` (`nested_traversal`) and its AGENTS.md (`include`), `packages/cli/.claude/rules/nested.md` (`nested_traversal`), `tests.md` (`path_glob_match`). No event for `packages/cli/AGENTS.md`. The model saw `SESSIONSTART-V13`. The guard denied `fixtures-real/x.txt`, and the file was not created | Yes, every item |
| 2 | D and E, started in `packages/core`, with `--debug-file` | No hook log was written, so no root `.claude/settings.json` hook ran. The model listed `ROOTCLAUDE`, `RULECURSOR` and `COREAGENTS`, but not `ROOTAGENTS` (the root `@AGENTS.md` import resolves outside the working directory). A Write inside `packages/core` succeeded with no guard. The debug log names `packages/core/.claude/settings.json` and the root `settings.local.json` only | Yes. Writing outside the working directory was not re-tested |
