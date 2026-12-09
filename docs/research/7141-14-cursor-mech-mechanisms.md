# Cursor (Grok Build) and AGENTS.md readers: mechanisms for the viewsesh agent harness

**Intent**: **Purpose**: Record, from the official docs and local probes, how
Cursor loads instruction files and rules, runs hooks, and defines reusable
agents, and how Codex CLI, Gemini CLI and GitHub Copilot read `AGENTS.md`, so
`tools/agent-sync` and `tools/agent-hooks` can be written test-first.
**Scope**: Project- and directory-level files only. NOT Claude Code (mission
7141-13, [its note](7141-13-claude-mech-mechanisms.md)). NOT user-level
configuration except where it reaches project sessions. **Audience**:
Session commander 7141 (RFC-0005), the authors of `tools/agent-sync` and
`tools/agent-hooks`.

v1.3 (2026-12-09), mission 7141-73-harness-rfcs: `Since` markers in
sections 2 (hook trust) and 3 (subagent nesting) from research 7141-71.
v1.2 (2026-12-09), mission 6126-3-zizmor-since: `Since` markers in
section 5 ("Windows") and implications 4 and 5 for 7141-20 section 8,
rows 18 and 19 (RFI 7141-46-3).
v1.1 (2026-12-09), mission 4305-4-errata-a: errata for Verification rows
31 and 54; `Since` markers in sections 0 and 1 and implication 3 for the
findings of [7141-20](7141-20-agentcli2-format.md) section 8.

v1.0 (2026-12-08), mission 7141-14-cursor-mech. macOS, legacy Cursor CLI
`agent` 2026.12.08-8b6fa6d (`agent --version`; probe 1 ran on
2026.11.19-262d1cc, see [section 4](#4-probes)), Node v26.3.1. The Cursor
desktop app was not probed.

Evidence labels: **doc** = verbatim quote from the page cited; **probe** =
local run described in [section 4](#4-probes); **aitools** = the
commander's operational record `~/repos/aitools/reference/tool-ops-cursor.md`
(code reading of earlier builds, not official docs); **inferred** = reasoned
from doc and probe; **unknown** = no source settles it.

## 0. Cursor is now Grok Build

`https://cursor.com/docs/context/rules` redirects to
`https://docs.grok.com/build/agents-window/rules` (observed 2026-12-08, page
title "Rules | SpaceXSI Docs"). The docs now describe three surfaces that
read different files:

| Surface | Command | Reads |
|---------|---------|-------|
| Agents Window (desktop app, the editor) | the app | `.cursor/`, `AGENTS.md`, `CLAUDE.md`, Claude compatibility paths |
| Legacy Cursor CLI | `agent` / `cursor-agent` | `.cursor/` like the editor (doc pages name it per feature) |
| Grok Build Terminal UI | `grok` 2.x | `.grok/`, `AGENTS.md`, `CLAUDE.md`, compatibility reads of `.claude/` and `.cursor/` |

- doc ([what's new](https://docs.grok.com/build/whats-new)): "The new Grok
  Build CLI combines the best of the two CLIs, the Grok CLI and the Cursor
  CLI." Legacy Cursor CLI users move with `cursor-agent update --channel grok`
  and back with `cursor-agent update --channel cursor`.
- doc ([hooks](https://docs.grok.com/build/agents-window/hooks)): "These are
  real per-surface differences, not documentation drift: a hook written for
  one surface does not run on the other as-is."
- On this machine `agent` is the legacy Cursor CLI and `grok --version`
  prints `grok 0.2.51`, the legacy Grok CLI (doc: "If the version starts with
  `2.`, you're on the new CLI."). So the probes cover the editor's engine
  through the legacy CLI only; Terminal UI rows below are doc-only.
  (Since 2026-12-08: superseded by
  [7141-20](7141-20-agentcli2-format.md), which installed the Terminal UI
  (`grok` 2.0.15) in an isolated HOME and probed `grok inspect`, three
  sessions and hook events; see its section 8, row 5.)

## 1. Instruction files and path-scoped rules

### AGENTS.md and CLAUDE.md (Agents Window, legacy CLI)

- doc ([rules](https://docs.grok.com/build/agents-window/rules)): "Grok Build
  supports AGENTS.md in the project root and subdirectories." Nested files
  "will be automatically applied when working with files in that directory
  or its children." "Instructions from nested `AGENTS.md` files are combined
  with parent directories, with more specific instructions taking
  precedence."
- doc ([rules help](https://docs.grok.com/build/agents-window/help/customization/rules)):
  "Grok Build reads `CLAUDE.md` files the same way it reads `AGENTS.md`."
  "`CLAUDE.md` files are always applied to every conversation, regardless of
  any `alwaysApply` frontmatter setting."
- doc (rules): `@` references are pointers, not imports: "A file mention
  like `@migration-template.sql` tells Agent where to look, and Agent reads
  the file with its tools when it needs the content. The file's contents are
  not inlined into the prompt, and this is the same in the editor, the Grok
  Build TUI, and Cloud Agents."
- probe 1: at session start the agent held root `AGENTS.md`, root
  `CLAUDE.md` (with its `@AGENTS.md` line as plain text) and the
  `alwaysApply` rule. Reading `sub/file.txt` attached `sub/AGENTS.md`,
  `sub/CLAUDE.md` and the `globs: sub/**` rule.
- probe 3: a root `CLAUDE.md` whose first line was `@imported.md` did not
  bring `imported.md` into context; the agent saw the line as plain text and
  got the file's token only after reading it with a tool.
- aitools: the loader walks from the workspace directory up to the
  filesystem root and loads `<dir>/.cursor/rules/**/*.mdc`, `<dir>/AGENTS.md`
  and `<dir>/CLAUDE.md` at each level, so `~/.cursor/rules` and `~/AGENTS.md`
  reach every workspace under the home folder.

### Path-scoped rules: `.cursor/rules/*.mdc`

- doc (rules): "Project rules must use the `.mdc` extension. A plain `.md`
  file in `.cursor/rules` is ignored by the rules system because it has no
  frontmatter to specify `description`, `globs`, and `alwaysApply`."
- Frontmatter, doc (rules):

| `alwaysApply` | `description` | `globs` | Behavior (verbatim) |
|---------------|---------------|---------|---------------------|
| `true` | — | — | Always included. Globs and description are ignored. |
| `false` | — | provided | Auto-attached when a matching file is in context. |
| `false` | provided | omitted | Agent reads the description and pulls the rule in when relevant. |
| `false` | omitted | omitted | Included only when you @-mention the rule in chat. |

- Glob syntax, doc (rules): "Separate multiple patterns with commas." `*`
  is "Any single file name segment", `**` "Any number of directories
  (recursive)", `src/**` "All files anywhere under src/",
  `docs/**/*.md, docs/**/*.mdx` matches both. The plugin reference
  ([plugins manifest](https://docs.grok.com/build/agents-window/reference/plugins))
  types `globs` as "string or array".
- aitools: a relative glob is matched against the path relative to the
  directory that owns `.cursor/rules`; "Inline `globs:` values are split on
  commas, so `*.{ts,tsx}` breaks. Use a block list with indented `  - `
  items".
- probe 3: `globs:` as an indented YAML list (`- "sub/deep/**"`) and as the
  comma string `other/**, sub/deep/*.txt` both attached when
  `sub/deep/file.txt` was read.
- Subfolders, doc (rules help): "nested subfolders work but a flat structure
  is simpler". Same file name in two folders: "Grok Build identifies rules
  by their full file path ... Two rules with the same filename in different
  folders both apply".
- probe 3: a rules directory below the root (`sub/.cursor/rules/`) was not
  loaded at session start, not even its `alwaysApply: true` rule. Both of
  its rules attached when a file under `sub/` was read. A rule already in
  context was not attached a second time.
- probe 3: a rule with only `description` was not attached; the agent read
  the `.mdc` file itself when the description matched its task.
- probe 1: the legacy CLI loaded neither `.cursor/rules/plain.md` nor
  `.claude/rules/*.md` (with or without `paths:`). The Agents Window docs
  read for this note do not list `.claude/rules/` either.
- Precedence, doc (rules): "Team Rules → Project Rules → User Rules. All
  applicable rules are merged; earlier sources take precedence when guidance
  conflicts."

### Terminal UI (`grok` 2.x), doc only

Doc ([AGENTS.md in the Terminal UI](https://docs.grok.com/build/features/project-rules)):

- "Grok loads rules in this order, with deeper files taking precedence on
  conflicts: 1. Global rules in `~/.grok/` 2. Every directory from the repo
  root down to the working directory".
- "Within each directory, Grok reads any of `AGENTS.md`, `Agents.md`,
  `AGENT.md`, `CLAUDE.md`, `Claude.md`, and `CLAUDE.local.md`, plus every
  `*.md` file in a `.grok/rules/` directory. Files ignored by `.gitignore`
  are skipped".
- "Grok loads only plain `*.md` files sitting directly in those directories
  [`.claude/rules/`, `.cursor/rules/`], and it does not load `.mdc` files at
  all. ... frontmatter such as `globs` or `alwaysApply` is stripped rather
  than applied, and nested subdirectories are not searched." (Since
  2026-12-08: the `.mdc` part is refuted for 2.0.13 and later, which load
  `.cursor/rules/*.mdc` files by their frontmatter according to the 2.0.13
  changelog; documented, not probed. See 7141-20 section 8, row 7.)
- "Files are loaded in full, with no size cap". `grok inspect` "lists each
  rules file Grok found, with its path and approximate token count."
- [Settings reference](https://docs.grok.com/build/settings/reference):
  `[compat.cursor]` / `[compat.claude]` keys `skills`, `rules`, `agents`,
  `mcps`, `hooks`, "`true` / `false` (default `true`)".

### Other AGENTS.md readers, doc only

| Tool | Files | Nested files | Limits |
|------|-------|--------------|--------|
| Codex CLI ([AGENTS.md](https://learn.chatgpt.com/docs/agent-configuration/agents-md)) | `AGENTS.override.md`, then `AGENTS.md`, then `project_doc_fallback_filenames`; "Codex includes at most one file per directory." | Root down to the working directory only: "Codex stops searching once it reaches your current directory". "Files closer to your current directory override earlier guidance because they appear later in the combined prompt." | `project_doc_max_bytes (32 KiB by default)`; "Codex rebuilds the instruction chain on every run" |
| Gemini CLI ([GEMINI.md](https://geminicli.com/docs/cli/gemini-md/)) | `GEMINI.md` by default; `AGENTS.md` only when listed in `context.fileName` in `settings.json` | Just-in-time: "When a tool accesses a file or directory, the CLI automatically scans for GEMINI.md files in that directory and its ancestors up to a trusted root." | Imports: "importing content from other files using the @file.md syntax"; `/memory reload` re-scans |
| GitHub Copilot ([repository instructions](https://docs.github.com/en/copilot/how-tos/copilot-on-github/customize-copilot/add-custom-instructions/add-repository-instructions)) | `.github/copilot-instructions.md`; `AGENTS.md` "stored anywhere within the repository"; "Alternatively, you can use a single CLAUDE.md or GEMINI.md file stored in the root of the repository." | "the nearest AGENTS.md file in the directory tree will take precedence" | Path rules: `.github/instructions/NAME.instructions.md` with `applyTo:` globs; on GitHub.com "only supported for Copilot cloud agent and Copilot code review" |

## 2. Hooks

### Configuration (Agents Window, legacy CLI)

- File: `<project>/.cursor/hooks.json`, `{"version": 1, "hooks": {...}}`.
  doc (hooks): "Project hooks run from the **project root**, so use
  `.cursor/hooks/format.sh` (not `./hooks/format.sh`)." probe 1: `cwd` was
  the project root for every hook.
- Per-script options, doc (hooks): `command` (required), `type`
  (`"command"` default or `"prompt"`), `timeout` (seconds, "platform
  default"), `loop_limit` (stop and subagentStop, default `5`), `failClosed`
  (default `false`), `matcher` (regex; "An empty string or `"*"` matches
  everything").
- Sources and merge, doc (hooks): "All matching hooks from every source run,
  and Grok Build merges their responses: any `deny` wins over `ask`, and
  `ask` wins over `allow`, regardless of source. `user_message` and
  `agent_message` values are concatenated." Priority: "Enterprise → Team →
  Project → User", then plugin hooks.
- Trust and reload, doc (hooks): project hooks "Require the workspace to be
  trusted to run" (Since 2026-12-09: the same page's table now says
  Agents Window "Project hooks: Run without a separate trust step"; the two
  may agree (no hook-specific step beyond workspace trust), so a probe
  settles it before either is relied on; research
  [7141-71](7141-71-agent-harness.md), section 7 and Verification V54);
  "Grok Build watches hooks config files
  and reloads them automatically." The legacy CLI takes `--trust`
  (`agent --help`: "Trust the current workspace without prompting").
- Matchers, doc (hooks): `preToolUse`/`postToolUse`/`postToolUseFailure`
  filter on tool type ("`Shell`, `Read`, `Write`, `Grep`, `Delete`, `Task`,
  and MCP tools using the `MCP:<tool_name>` format");
  `beforeShellExecution` on the command text; `subagentStart` on the
  subagent type; `afterFileEdit` "Matched against the value `Write`";
  `stop` "Matched against the value `Stop`".

### Events, stdin and output (Agents Window, legacy CLI)

Every event also receives, doc (hooks): `conversation_id`, `generation_id`,
`model`, `model_id`, `model_params`, `hook_event_name`, `cursor_version`,
`workspace_roots`, `user_email`, `transcript_path`. probe 1 also saw
`session_id` on tool events.

| Event | Event-specific stdin (doc) | Output that takes effect (doc) |
|-------|----------------------------|-------------------------------|
| `sessionStart` | `session_id`, `is_background_agent`, `composer_mode` | `env`, `additional_context`; "fire-and-forget", cannot block |
| `sessionEnd` | `session_id`, `reason`, `duration_ms`, `is_background_agent`, `final_status`, `error_message` | none |
| `beforeSubmitPrompt` | `prompt`, `attachments` | `continue`, `user_message` |
| `preToolUse` | `tool_name`, `tool_input`, `tool_use_id`, `cwd`, `agent_message` | `permission` (`allow`/`deny`; "`ask` is accepted by the schema but not enforced"), `user_message`, `agent_message`, `updated_input` |
| `postToolUse` | `tool_name`, `tool_input`, `tool_output`, `tool_use_id`, `cwd`, `duration` | `additional_context`, `updated_mcp_tool_output` (MCP only) |
| `postToolUseFailure` | as `preToolUse` plus `error_message`, `failure_type`, `duration`, `is_interrupt` (Erratum v1.1: without `agent_message`, which `preToolUse` has and this event's documented input does not list; see Verification row 31.) | `additional_context` |
| `subagentStart` | `subagent_id`, `subagent_type`, `task`, `parent_conversation_id`, `tool_call_id`, `subagent_model`, `is_parallel_worker`, `git_branch` | `permission` (`ask` "is treated as `"deny"`"), `user_message` |
| `subagentStop` | `subagent_type`, `status`, `task`, `description`, `summary`, `duration_ms`, `message_count`, `tool_call_count`, `loop_count`, `modified_files`, `agent_transcript_path` | `followup_message` |
| `beforeShellExecution` | `command`, `cwd`, `sandbox` | `permission` (`allow`/`deny`/`ask`), `user_message`, `agent_message` |
| `afterShellExecution` | `command`, `output`, `duration`, `sandbox` | none |
| `beforeMCPExecution` | `tool_name`, `tool_input`, `mcp_server_name`, `url` or `command` | as `beforeShellExecution` |
| `afterMCPExecution` | `tool_name`, `tool_input`, `mcp_server_name`, `result_json`, `duration` | none |
| `beforeReadFile` | `file_path`, `content`, `attachments` | `permission`, `user_message` |
| `afterFileEdit` | `file_path`, `edits` (`old_string`, `new_string`) | none documented |
| `afterAgentResponse` | `text` | none |
| `afterAgentThought` | `text`, `duration_ms` | none |
| `preCompact` | `trigger`, `context_usage_percent`, `context_tokens`, `context_window_size`, `message_count`, `messages_to_compact`, `is_first_compaction` | `user_message`; cannot block |
| `stop` | `status`, `loop_count` | `followup_message` (auto-submitted as the next user message) |
| `beforeTabFileRead`, `afterTabFileEdit` | Tab completions only | `permission` / none |
| `workspaceOpen` | app lifecycle, no session fields | `pluginPaths` |

What the legacy CLI did in headless runs (probes 1 and 3, `agent -p`):

- Fired: `sessionStart`, `sessionEnd`, `preToolUse`, `postToolUse`,
  `postToolUseFailure`, `beforeShellExecution`, `afterShellExecution`,
  `beforeReadFile`, `afterFileEdit`.
- Configured but never fired: `beforeSubmitPrompt`, `stop`,
  `afterAgentResponse`, `subagentStart`, `subagentStop` (probe 3 ran a
  custom subagent; only `preToolUse` and `postToolUse` with
  `tool_name: "Task"` fired, and the subagent's own tool calls fired the
  same `preToolUse` and `postToolUse` hooks). The desktop app was not
  probed.
- A write fires `preToolUse` twice: first `tool_name: "Read"` with only
  `file_path` (for a new file it then fails and fires `postToolUseFailure`),
  then `tool_name: "Write"` with `{"file_path": ..., "content": ...}`, where
  `content` is the whole new file. In probe 1 a guard that denied every
  tool touching `corpus/` denied the `Read` step, and the write failed with
  "Read blocked by preToolUse hook".
- `afterFileEdit` gave `file_path` and `edits` (for an append,
  `{"old_string": "", "new_string": "y"}`).
- `postToolUse` `additional_context` reached the model after each tool call,
  in the parent and in the subagent.
- Every payload carried `user_email` (the signed-in account's address).

### Blocking and feedback

- doc (hooks): "Exit code `0` - Hook succeeded, use the JSON output. For
  permission hooks (`beforeShellExecution`, `beforeMCPExecution`,
  `beforeReadFile`, `beforeTabFileRead`, `subagentStart`, `preToolUse`),
  invalid JSON or a response that doesn't match the hook's schema blocks the
  action." "Exit code `2` - Block the action (equivalent to returning
  `permission: "deny"`)". "Other exit codes - Hook failed, action proceeds
  (fail-open by default)".
- `failClosed`, doc (hooks): "When `true`, hook failures (crash, timeout,
  non-zero exit code, no output) block the action instead of allowing it
  through."
- probe 1: `beforeShellExecution` returning `{"permission":"deny", ...}`
  blocked `echo forbidden-probe` and the agent reported the `user_message`
  "probe deny". A `preToolUse` deny of a write's `Read` step stopped the
  write (see the list above). A `sessionStart`
  `additional_context` string reached the model's context.
- Environment, doc (hooks): `CURSOR_PROJECT_DIR`, `CURSOR_VERSION`,
  `CURSOR_USER_EMAIL`, `CURSOR_TRANSCRIPT_PATH`, `CURSOR_CODE_REMOTE`,
  `CURSOR_PLUGIN_ROOT`, and "`CLAUDE_PROJECT_DIR` | Alias for project dir
  (Claude compatibility)". probe 1 saw both project-dir variables.

### Claude Code hooks inside Cursor

doc ([third-party hooks](https://docs.grok.com/build/agents-window/reference/third-party-hooks)):

- "Claude Code hooks load when **Include Third-Party Plugins, Skills, and
  Other Configs** is enabled ... The setting is on by default." Sources:
  `.claude/settings.local.json`, `.claude/settings.json`,
  `~/.claude/settings.json`, merged after the four Cursor sources. "All
  matching hooks from every source run."
- Event mapping: `PreToolUse`→`preToolUse`, `PostToolUse`→`postToolUse`,
  `UserPromptSubmit`→`beforeSubmitPrompt`, `Stop`→`stop`,
  `SubagentStop`→`subagentStop`, `SessionStart`→`sessionStart`,
  `SessionEnd`→`sessionEnd`, `PreCompact`→`preCompact`; `Notification` and
  `PermissionRequest` unsupported. Tools: `Bash`→`Shell`, `Edit`→`Write`,
  `Glob` unsupported.
- "Grok Build supports both Claude Code's nested `hookSpecificOutput`
  response format and the older flat response format." For `Stop`, "a
  `decision` of `"block"` with a `reason` is treated as an automatic
  follow-up".
- probe 1: hooks wired only in `.claude/settings.json` fired in the legacy
  CLI, and their stdin was Cursor-shaped (`"hook_event_name": "preToolUse"`,
  `"tool_name": "Shell"`, snake_case fields), not Claude-shaped.

### Terminal UI hooks, doc only

Doc ([Terminal UI hooks](https://docs.grok.com/build/features/hooks)):

- "personal hooks live in `~/.grok/hooks/*.json`; project hooks live in
  `<project>/.grok/hooks/*.json`. Claude Code (`.claude/settings.json`) and
  Cursor (`.cursor/hooks.json`) hook files are read as well, including
  Cursor's camelCase event names." Format: Claude Code's nested
  `{"hooks": {"PreToolUse": [{"matcher": ..., "hooks": [{"type": "command",
  ...}]}]}}`.
- Events: `SessionStart`, `SessionEnd`, `UserPromptSubmit`, `PreToolUse`,
  `PostToolUse`, `PostToolUseFailure`, `PermissionDenied`, `Stop`,
  `StopFailure`, `Notification`, `SubagentStart`, `SubagentStop`,
  `PreCompact`, `PostCompact`.
- stdin: "`hookEventName`, `sessionId`, `cwd`, `workspaceRoot`, and for tool
  events `toolName` and `toolInput`"; environment `GROK_HOOK_EVENT`,
  `GROK_HOOK_NAME`, `GROK_SESSION_ID`, `GROK_WORKSPACE_ROOT`.
- Blocking: "Exit code 0 allows, exit code 2 denies. Everything
  else—timeouts, crashes, malformed output—is fail-open". `failClosed`
  "applies to the two events that gate what happens next, `PreToolUse` and
  `UserPromptSubmit`".
- Default timeouts: 600 s for `PostToolUse`, `Stop`, `SubagentStop`; 30 s
  for `UserPromptSubmit`; 1.5 s for `SessionEnd`; "Everything else,
  `PreToolUse` included | 5 seconds".
- "Project hooks require trust before they run: ... grant it with
  `/hooks-trust` or by launching with `--trust`."

### Minimal working example (probe-verified shape)

`.cursor/hooks.json`, with commands run from the project root and the
TypeScript run directly by Node. Probes 1 and 3 ran this shape
(`node .cursor/hooks/log.ts <event>` per event); this exact file was not
run:

```json
{
  "version": 1,
  "hooks": {
    "sessionStart": [{ "command": "node tools/agent-hooks/src/session-context.ts" }],
    "preToolUse": [
      {
        "command": "node tools/agent-hooks/src/corpus-guard.ts",
        "matcher": "Write",
        "failClosed": true
      }
    ],
    "afterFileEdit": [{ "command": "node tools/agent-hooks/src/format-on-edit.ts" }],
    "stop": [{ "command": "node tools/agent-hooks/src/check-on-stop.ts", "loop_limit": 3 }]
  }
}
```

A permission hook prints exactly one JSON object on stdout, for example
`{"permission": "deny", "user_message": "...", "agent_message": "..."}`, and
nothing else: any other stdout makes the response invalid, which blocks.
The `Write` matcher skips the `Read` step that precedes each write
(probe 3) and still sees the full new content. `stop` is in the example
for the desktop app; it did not fire in headless CLI runs.

## 3. Reusable agents, commands, skills and workflows

### Subagents: `.cursor/agents/*.md`

doc ([subagents](https://docs.grok.com/build/agents-window/subagents)):

- Locations: `.cursor/agents/` ("Editor, legacy Cursor CLI
  (`cursor-agent`), and Cloud Agents"), `.claude/agents/` ("Claude
  compatibility"), `.grok/agents/`. "When multiple locations contain
  subagents with the same name, `.cursor/` takes precedence over `.claude/`
  or `.grok/`." "The legacy Cursor CLI (`cursor-agent`) and hosted Cloud
  Agents don't read subagents from your home folder".
- Format: Markdown with YAML frontmatter, body = prompt. Fields: `name`
  (default "Derived from filename"; "Use lowercase letters and hyphens"),
  `description` ("Agent reads this to decide delegation"), `model`
  (`inherit` default, or a model ID with `[id=value]` options), `readonly`
  ("restricted write permissions (no file edits, no state-changing shell
  commands)"), `is_background`.
- Invocation: "Request a specific subagent by using the `/name` syntax in
  your prompt", or "by mentioning them naturally". Nesting: "a subagent
  launched by another subagent can't launch further ones." (Since
  2026-12-09: the page now also says "Since Grok Build 2.5, subagents can
  launch child subagents", so subagents nest two levels in the Agents Window
  (Verification V55); the agent CLI 2.x nests five levels from 2.0.5 by its
  changelog, a claim V55 left unchecked; research
  [7141-71](7141-71-agent-harness.md), section 7.) Resume: "Each subagent
  execution returns an agent ID."
- Headless: no subagent flag in `agent --help`; the prompt names the
  subagent (`agent -p --trust "Use the doc-reviewer subagent on <file>"`).
- probe 3: that prompt launched the Task tool with
  `"subagent_type": "doc-reviewer"` from `.cursor/agents/doc-reviewer.md`.
  The subagent ran read-only (`readonly: true`), received the
  always-applied rules and the `sessionStart` context at launch, and its
  reply came back to the parent. `.claude/agents/claude-only.md` was listed
  as a subagent too, with its description.
- Terminal UI, doc ([subagents](https://docs.grok.com/build/features/subagents)):
  built-ins `general-purpose`, `explore`, `plan`; "Add or override types
  under `.grok/agents/` or `~/.grok/agents/`". The file format of
  `.grok/agents/` is not on the pages read: unknown.

### Commands and skills

- Commands, doc ([customize](https://docs.grok.com/build/agents-window/customize-cursor)):
  "Reusable prompts you invoke with `/` in Agent chat. Commands are markdown
  files". The plugin format allows `name` and `description` frontmatter.
  The pages read name `~/.cursor/commands/` but not a project path.
- probe 3: `.cursor/commands/probe-cmd.md` never reached the headless
  agent's context, while `.claude/skills/claude-skill/SKILL.md` was listed
  as a skill. Whether `/probe-cmd` runs when a person types it: not probed.
- Skills supersede both, doc ([skills](https://docs.grok.com/build/agents-window/skills)):
  `/migrate-to-skills` converts slash commands "to skills with
  `disable-model-invocation: true`". Project skills: `.agents/skills/` and
  `.cursor/skills/`, plus "for compatibility ... `.claude/skills/`,
  `.codex/skills/`". `SKILL.md` frontmatter: `name` (required, "Must match
  the parent folder name"), `description` (required), `paths` (globs),
  `disable-model-invocation`, `icon`, `color`, `metadata`. Terminal UI:
  `./.grok/skills/` and `~/.agents/skills/`; "`~/.agents/skills/` is the
  only directory both surfaces read".

### Workflows

- Agents Window and legacy CLI: no saved-workflow file on the pages read;
  the parent agent fans out with "multiple Task tool calls in a single
  message".
- Terminal UI, doc ([workflows](https://docs.grok.com/build/features/workflows)):
  "A workflow is one `.js` file named after the workflow:
  `.grok/workflows/<name>.js`", front matter in a leading comment (`name`,
  `description`, `when_to_use`, `phase`), default export calling
  `host.agent(prompt, { label, readonly, schema, model }).wait()`, run with
  `/<name>`. This is not Claude Code's Workflow API, and the docs do not say
  the Terminal UI reads `.claude/workflows/`: unknown.

## 4. Probes

Three headless runs of the legacy CLI, each one prompt, in throwaway git
projects under `.scratch/session-7141-14c/` (`agent -p --trust --force
--output-format stream-json`). Every instruction source carried a unique
token; a TypeScript hook (`node .cursor/hooks/log.ts <event>`) logged each
hook call's stdin. No user or repo configuration was changed.

- **Probe 1** (2026.11.19-262d1cc, 17:58–18:01Z, run by an earlier
  instance of this mission; logs re-read for this note): root and nested
  `AGENTS.md` and `CLAUDE.md`, `.mdc` rules (always, globbed), a plain `.md`
  in `.cursor/rules`, `.claude/rules` with and without `paths:`, a
  `sessionStart` context hook, shell and write denies, and hooks wired in
  `.claude/settings.json`. Results are cited above.
- **Probe 2** (2026.12.08-8b6fa6d): cut off when that instance stopped;
  `sessionEnd` logged `reason: error`, no answer. Not used.
- **Probe 3** (2026.12.08-8b6fa6d, 18:13–18:34Z, this run): an
  `@imported.md` line in `CLAUDE.md`, a rules directory under `sub/`, YAML
  list and comma-string `globs`, a description-only rule,
  `.cursor/agents/doc-reviewer.md`, `.claude/agents/`, `.claude/skills/`,
  `.cursor/commands/`, and eleven hook events. The prompt asked for the
  tokens in context, a file read, the `doc-reviewer` subagent, and an
  append. Results are cited above.

Both probe projects sat under the home folder, so the commander's own
`~/.cursor/rules`, skills and plugins loaded too (as the aitools walk-up
predicts); the probe agent followed their delegation rule and wrote a brief
before launching the subagent. The tokens isolate the probe files from
that noise.

## 5. Gotchas

### Windows

- doc (hooks): "On Windows, the desktop app runs hook commands through
  PowerShell and pipes the JSON into the command, so a PowerShell script
  reads it from `$input` and other programs read it from stdin." So
  `node tools/agent-hooks/src/<hook>.ts` works where `node` is on the
  PowerShell PATH (inferred; not run on Windows). Use forward slashes and no
  shell syntax beyond the bare command.
- The legacy CLI's hook shell on Windows: unknown. The Terminal UI:
  "On Windows, use PowerShell or WSL." (Erratum v1.1: that sentence is
  under "Requirements" on the overview page and says where to run `grok`,
  not which shell runs hooks; the Terminal UI's hook shell on Windows is
  unknown on the pages read. See Verification row 54.) (Since
  2026-12-08: a native Windows build exists; `install.ps1` installs
  `%USERPROFILE%\.grok\bin\agent-host.exe`, per
  [7141-20](7141-20-agentcli2-format.md) section 8, row 18.)
- User rule files: `%USERPROFILE%\.cursor\rules` (rules help).

### Precedence

- Rules: Team, then Project, then User; nested `AGENTS.md` "more specific
  instructions taking precedence"; same-named rules in different folders
  both apply.
- Hooks: every source runs; deny beats ask beats allow; messages
  concatenate; Cursor project and user hooks outrank the imported Claude
  Code hooks.
- Subagents: `.cursor/agents/` beats `.claude/agents/` and `.grok/agents/`
  on a name clash.

### Size limits

- Cursor: guidance only, "Keep rules under 500 lines". Terminal UI: "no size
  cap". Codex: 32 KiB combined by default, then truncation. Gemini and
  Copilot: none stated on the pages read.

### Reload and versions

- Hooks reload on save (doc). Rule reload timing: unknown.
- The legacy CLI updated itself between probe 1 and probe 3 (2026.11.19 to
  2026.12.08) with no action by the probe; CI or hook tests cannot assume a
  fixed version. The Terminal UI has `--no-auto-update` (doc, headless).
- Codex re-reads per run; Gemini needs `/memory reload` after edits.

## 6. Implications for viewsesh

What in the RFC-0005 plan Cursor cannot do, or does differently:

1. **Root `AGENTS.md` and `CLAUDE.md`**: both load in Cursor; `CLAUDE.md`
   is always applied, so its Claude-only lines reach Cursor too. The
   `@AGENTS.md` line is an inert pointer, not an import, and the content is
   not loaded twice. Keep Claude-only lines few and harmless to other
   agents.
2. **Directory guides**: Cursor attaches `<dir>/AGENTS.md` and
   `<dir>/CLAUDE.md` when a file in the directory is read (probe 1). Codex
   reads only from the repo root down to its start directory, so a session
   started at the root never sees `packages/core/AGENTS.md`: the root
   `AGENTS.md` line "The `AGENTS.md` of the directory you work in" must stay.
   Gemini reads `AGENTS.md` only when `context.fileName` lists it. Copilot
   picks the nearest `AGENTS.md`.
3. **Path-scoped rules**: generate `.cursor/rules/<name>.mdc`, never `.md`,
   with `description`, `alwaysApply: false` and `globs` as an indented YAML
   list of quoted patterns relative to the repo root, mapped from the
   source's `paths`. No brace patterns. The legacy CLI and the Agents Window
   do not read `.claude/rules/`; the Terminal UI reads `.claude/rules/*.md`
   with frontmatter stripped, so there every cross-cutting rule is always
   on, and it ignores the `.mdc` files. (Since 2026-12-08: 2.0.13 and later
   load `.mdc` files by their frontmatter; see section 1, Terminal UI.)
   Keep the three rules short so that is tolerable. A
   `<dir>/.cursor/rules/` directory also works and loads only when a file
   below it is read (probe 3), but directory guides already cover that
   need.
4. **Hooks wired twice**: Cursor runs the `.claude/settings.json` hooks as
   well as `.cursor/hooks.json` (probe 1), so wiring both runs each hook
   twice in Cursor. Recommended: wire both, pass the wiring source as an
   argument (`--via claude`), and have the hook exit 0 with no output when
   it was invoked via Claude wiring and its stdin has `cursor_version` (a
   Cursor field, probe 1). Relying on the import alone loses `failClosed`
   and `afterFileEdit`, and breaks if a user turns the import off. The
   Terminal UI reads both files as well; which stdin field tells its runs
   apart is unknown (not probed). (Since 2026-12-08: `hookEventName` with
   a snake_case value; see implication 5.)
5. **Stdin shapes**: one normaliser must accept three shapes: Claude Code
   (PascalCase `hook_event_name`), Cursor (camelCase `hook_event_name`,
   snake_case fields, tool names `Shell`, `Write`, `Read`), and the Terminal
   UI (camelCase keys `hookEventName`, `toolName`). (Since 2026-12-08: the
   Terminal UI's input also carries Claude's keys, `hook_event_name` in
   PascalCase among them, so `hookEventName` with a snake_case value
   (`pre_tool_use`) is what tells it apart, and its tool names are
   `list_dir` and `run_terminal_command`, per
   [7141-20](7141-20-agentcli2-format.md) section 6.5 and section 8,
   row 19.) Record fixtures from each (RFC-0005 test plan), with
   `user_email` and paths replaced: Cursor sends the signed-in address on
   every call, so hooks must never log raw stdin.
6. **Per hook**:
   - `corpus-guard`: `preToolUse`, `"matcher": "Write"`, `failClosed: true`;
     `tool_input.content` holds the whole new file, so the guard can judge
     content as well as path (probe 3). Shell redirection (`echo > file`)
     bypasses it, as with Claude Code's `Bash`; the lefthook guard stays the
     backstop.
   - `format-on-edit`: `afterFileEdit` gets `file_path` but returns nothing
     to the agent; to report lint failures use `postToolUse` with
     `additional_context`.
   - `check-on-stop`: Cursor cannot block a stop. It can only return
     `followup_message`, which auto-submits a new prompt, capped by
     `loop_limit` (default 5). REQ-HRN-009's "block completion" becomes "send
     the failing lines as a follow-up". In headless legacy-CLI runs `stop`
     never fired (probes 1 and 3), so the check does not run under
     `agent -p`; CI stays the gate.
   - `session-context`: `sessionStart` `additional_context` (probe 1).
   - REQ-HRN-012: `failClosed: true` gives fail-closed in the Agents Window;
     in the Terminal UI only for `PreToolUse` and `UserPromptSubmit`, and
     its 5 s default timeout needs an explicit `timeout`.
7. **Doc reviewer**: generate `.cursor/agents/doc-reviewer.md` with `name`,
   `description`, `model: inherit` and `readonly: false` (it fixes files in
   place). Generating `.claude/agents/doc-reviewer.md` too is safe, because
   `.cursor/` wins on the name clash. Invoke with `/doc-reviewer <file>` or
   by name in a headless prompt.
8. **Saved workflow**: `.claude/workflows/doc-review.js` has no Cursor
   counterpart in the Agents Window or legacy CLI; a Cursor agent asks for
   parallel `doc-reviewer` subagents instead. The Terminal UI has
   `.grok/workflows/*.js` with a different API; not recommended until a
   maintainer uses that surface.
9. **Docs location**: cite `docs.grok.com/build/...`; `cursor.com/docs`
   links redirect there.

## Sources

Read 2026-12-08 with the Chrome DevTools MCP (pages fetched as Markdown with
the docs' `.md` endpoint inside the browser, or rendered and checked for the
quoted sentences).

- <https://docs.grok.com/build/agents-window/rules> (redirect target of
  <https://cursor.com/docs/context/rules>)
- <https://docs.grok.com/build/agents-window/help/customization/rules>
- <https://docs.grok.com/build/agents-window/hooks>
- <https://docs.grok.com/build/agents-window/reference/third-party-hooks>
- <https://docs.grok.com/build/agents-window/subagents>
- <https://docs.grok.com/build/agents-window/skills>
- <https://docs.grok.com/build/agents-window/customize-cursor>
- <https://docs.grok.com/build/agents-window/reference/plugins>
- <https://docs.grok.com/build/whats-new>
- <https://docs.grok.com/build/overview>
- <https://docs.grok.com/build/features/project-rules>
- <https://docs.grok.com/build/features/hooks>
- <https://docs.grok.com/build/features/subagents>
- <https://docs.grok.com/build/features/skills-plugins-marketplaces>
- <https://docs.grok.com/build/features/workflows>
- <https://docs.grok.com/build/cli/headless-scripting>
- <https://docs.grok.com/build/settings/reference>
- <https://learn.chatgpt.com/docs/agent-configuration/agents-md>
- <https://geminicli.com/docs/cli/gemini-md/>
- <https://docs.github.com/en/copilot/how-tos/copilot-on-github/customize-copilot/add-custom-instructions/add-repository-instructions>
- `agent --help`, `agent --version`, `grok --version` (local)
- `~/repos/aitools/reference/tool-ops-cursor.md` (aitools)
- Probe logs: `.scratch/session-7141-14c/p1.log`, `p3.log`,
  `probe1-hooks.log`, `probe2-hooks.log` (local, not committed)

## Verification (7141-15-verify-14, v1.0)

Independent check by mission 7141-15-verify-14, 2026-12-08. The author's
notes were not read; only this note, the cited pages and new probes.

**Method.** Pages read with the Chrome DevTools MCP: the `docs.grok.com`
pages as Markdown through their `.md` endpoint inside the browser, the
Codex, Gemini and GitHub pages as rendered text. Every quote in sections
0-5 was matched against its page with backticks, asterisks and whitespace
normalised. Local: `agent --version` printed `2026.12.08-8b6fa6d`,
`grok --version` printed `grok 0.2.51 (f4f85a6492e)`, and `agent --help`
was read in full.

**Result.** confirmed=54 refuted=2 unverifiable=2 (58 rows). Two new
probes re-tested 12 probe results from section 4; all 12 reproduced.

### Claims

| # | Claim (section) | Status | Verbatim from the cited page |
|---|-----------------|--------|------------------------------|
| 1 | `cursor.com/docs/context/rules` redirects to the Grok rules page (0) | confirmed | Browser landed on `https://docs.grok.com/build/agents-window/rules`, title "Rules \| SpaceXSI Docs" |
| 2 | Grok Build CLI merges the two CLIs; channel commands (0) | confirmed | whats-new: "The new Grok Build CLI combines the best of the two CLIs, the Grok CLI and the Cursor CLI."; `cursor-agent update --channel grok` and `--channel cursor` present |
| 3 | Hooks differ per surface (0) | confirmed | hooks: "These are real per-surface differences, not documentation drift: a hook written for one surface does not run on the other as-is." |
| 4 | Version `2.x` is the new CLI; local `grok` is the legacy one (0) | confirmed | whats-new: "If the version starts with `2.`, you're on the new CLI." Local: `grok 0.2.51` |
| 5 | Nested `AGENTS.md` combined, more specific wins (1) | confirmed | rules: "Instructions from nested `AGENTS.md` files are combined with parent directories, with more specific instructions taking precedence." |
| 6 | `CLAUDE.md` read like `AGENTS.md`, always applied (1) | confirmed | rules help: "`CLAUDE.md` files are always applied to every conversation, regardless of any `alwaysApply` frontmatter setting." |
| 7 | `@` mentions are pointers, not imports (1) | confirmed | rules: "The file's contents are not inlined into the prompt, and this is the same in the editor, the Grok Build TUI, and Cloud Agents." |
| 8 | Project rules need `.mdc` (1) | confirmed | rules: "A plain `.md` file in `.cursor/rules` is ignored by the rules system because it has no frontmatter to specify `description`, `globs`, and `alwaysApply`." |
| 9 | Four-row frontmatter table (1) | confirmed | rules: all four behaviour strings present, e.g. "Auto-attached when a matching file is in context." |
| 10 | Glob syntax; plugin `globs` type (1) | confirmed | rules: "Separate multiple patterns with commas."; plugins: `globs` typed "string or array" |
| 11 | Subfolders work; same-named rules both apply (1) | confirmed | rules help: "Two rules with the same filename in different folders both apply" |
| 12 | Rule precedence (1) | confirmed | rules: "Team Rules → Project Rules → User Rules. All applicable rules are merged; earlier sources take precedence when guidance conflicts." |
| 13 | Agents Window docs do not list `.claude/rules/` (1) | confirmed | rules, surface table, Agents Window "Files read": "`.mdc` files in `.cursor/rules`"; `.claude/rules/` appears only in the Terminal UI column |
| 14 | aitools: rule loader walks up to the filesystem root (1) | unverifiable | No official page cited. aitools `tool-ops-cursor.md` line 36: "starts at the workspace directory and walks up". Probe A is consistent (see below) |
| 15 | aitools: inline `globs:` split on commas, braces break (1) | unverifiable | No official page cited. aitools line 68: "Inline `globs:` values are split on commas, so `*.{ts,tsx}` breaks." |
| 16 | Terminal UI load order (1) | confirmed | project-rules: "Grok loads rules in this order, with deeper files taking precedence on conflicts" |
| 17 | Terminal UI file names, gitignored files skipped (1) | confirmed | project-rules: "Within each directory, Grok reads any of `AGENTS.md`, `Agents.md`, `AGENT.md`, `CLAUDE.md`, `Claude.md`, and `CLAUDE.local.md`" |
| 18 | Terminal UI reads plain `.md` in `.claude/rules/`, `.cursor/rules/` (1) | confirmed | project-rules: "frontmatter such as `globs` or `alwaysApply` is stripped rather than applied, and nested subdirectories are not searched." |
| 19 | Terminal UI: no size cap; `grok inspect` (1) | confirmed | project-rules: "Files are loaded in full, with no size cap" |
| 20 | `[compat.cursor]` and `[compat.claude]` keys (1) | confirmed | settings reference: "`skills` / `rules` / `agents` / `mcps` / `hooks`" with "`true` / `false` (default `true`)" |
| 21 | Codex row (1) | confirmed | "Codex includes at most one file per directory."; "project_doc_max_bytes (32 KiB by default)"; "Codex rebuilds the instruction chain on every run" |
| 22 | Gemini row, `/memory reload` (1, 5) | confirmed | "When a tool accesses a file or directory, the CLI automatically scans for GEMINI.md files in that directory and its ancestors up to a trusted root."; the `context.fileName` example lists `"AGENTS.md"` |
| 23 | Copilot row (1) | confirmed | "When Copilot is working, the nearest AGENTS.md file in the directory tree will take precedence." |
| 24 | `.cursor/hooks.json`, run from project root (2) | confirmed | hooks: "Note: Project hooks run from the **project root**, so use `.cursor/hooks/format.sh` (not `./hooks/format.sh`)." |
| 25 | Per-script options (2) | confirmed | hooks: "Default is `5` for Grok Build hooks, `null` for Claude Code hooks." (the note gives only `5`) |
| 26 | Merge semantics and source priority (2) | confirmed | hooks: "Priority order (highest to lowest): Enterprise → Team → Project → User" |
| 27 | Trust; `--trust` flag (2) | confirmed | hooks: "Project hooks run in any trusted workspace"; `agent --help`: "Trust the current workspace without prompting" |
| 28 | Matchers (2) | confirmed | hooks: "Values include `Shell`, `Read`, `Write`, `Grep`, `Delete`, `Task`, and MCP tools using the `MCP:<tool_name>` format." |
| 29 | Common input fields (2) | confirmed | hooks: "All hooks receive a base set of fields in addition to their hook-specific fields", followed by the ten fields listed |
| 30 | Event table, 19 of 20 rows (2) | confirmed | Each row matches its event's Input and Output blocks, e.g. "`"ask"` is accepted by the schema but not enforced for `preToolUse` today." |
| 31 | Event table: `postToolUseFailure` stdin "as `preToolUse` plus" four fields (2) | refuted | Its documented input is `tool_name`, `tool_input`, `tool_use_id`, `cwd`, `error_message`, `failure_type`, `duration`, `is_interrupt`; `agent_message`, which `preToolUse` has, is not listed |
| 32 | Exit codes and `failClosed` (2) | confirmed | hooks: "Exit code `2` - Block the action (equivalent to returning `permission: "deny"`)" |
| 33 | Environment variables (2) | confirmed | hooks: "`CLAUDE_PROJECT_DIR`" row: "Alias for project dir (Claude compatibility)" |
| 34 | Windows desktop app pipes JSON through PowerShell (5) | confirmed | hooks: "On Windows, the desktop app runs hook commands through PowerShell and pipes the JSON into the command" |
| 35 | Claude Code hook import on by default, after Cursor's four sources (2) | confirmed | third-party hooks: "The setting is on by default."; priority list puts the three `.claude` files 5th to 7th |
| 36 | Event and tool mapping (2) | confirmed | third-party hooks maps `UserPromptSubmit` to `beforeSubmitPrompt` and `Edit` to `Write`; `Glob`, `Notification`, `PermissionRequest`: "No" |
| 37 | Nested and flat responses; `Stop` block (2) | confirmed | "For `Stop` and `SubagentStop` hooks, a `decision` of `"block"` with a `reason` is treated as an automatic follow-up" |
| 38 | Terminal UI hook files, Claude and Cursor files read (2) | confirmed | features/hooks: "Personal hooks live in `~/.grok/hooks/*.json`; project hooks live in `<project>/.grok/hooks/*.json`." |
| 39 | Terminal UI nested format (2) | confirmed | features/hooks example: `"PreToolUse": [{ "matcher": "Bash", "hooks": [{ "type": "command", ...` |
| 40 | Terminal UI events (2) | confirmed | features/hooks Events table lists the same 14 names, incl. `PermissionDenied`, `StopFailure`, `PostCompact` |
| 41 | Terminal UI stdin and environment (2) | confirmed | "including `hookEventName`, `sessionId`, `cwd`, `workspaceRoot`, and for tool events `toolName` and `toolInput`" |
| 42 | Terminal UI blocking, `failClosed` scope (2) | confirmed | "It applies to the two events that gate what happens next, `PreToolUse` and `UserPromptSubmit`" |
| 43 | Terminal UI default timeouts (2) | confirmed | Timeout table: "Everything else, `PreToolUse` included", "5 seconds" |
| 44 | Terminal UI trust (2) | confirmed | "grant it with `/hooks-trust` or by launching with `--trust`." |
| 45 | Subagent locations and precedence (3) | confirmed | subagents: "When multiple locations contain subagents with the same name, `.cursor/` takes precedence over `.claude/` or `.grok/`." |
| 46 | Subagent frontmatter (3) | confirmed | subagents: "If `true`, the subagent runs with restricted write permissions (no file edits, no state-changing shell commands)." |
| 47 | Invocation, nesting, resume (3) | confirmed | subagents: "a subagent launched by another subagent can't launch further ones." |
| 48 | No subagent flag in `agent --help` (3) | confirmed | `agent --help` (2026.12.08-8b6fa6d) lists no subagent option |
| 49 | Terminal UI subagents (3) | confirmed | features/subagents: "Add or override types under `.grok/agents/` or `~/.grok/agents/`." |
| 50 | Commands; only `~/.cursor/commands/` named (3) | confirmed | customize: "Reusable prompts you invoke with `/` in Agent chat. Commands are markdown files"; no project commands path on the pages read |
| 51 | Skills locations, compatibility, frontmatter (3) | confirmed | skills: "`~/.agents/skills/` is the only directory both surfaces read"; the Terminal UI also reads `~/.grok/skills/` |
| 52 | Agents Window fan-out (3) | confirmed | subagents: "Agent sends multiple Task tool calls in a single message, so subagents run simultaneously." |
| 53 | Terminal UI workflow file (3) | confirmed | workflows: "A workflow is one `.js` file named after the workflow"; front matter `name`, `description`, `when_to_use`, `phase` |
| 54 | Terminal UI hook shell on Windows: "On Windows, use PowerShell or WSL." (5) | refuted | The sentence is on the overview page under "Requirements", after "macOS (Apple silicon or Intel) or Linux": it says where to run `grok`, not which shell runs hooks. The Terminal UI hook shell on Windows is unknown on the pages read |
| 55 | `%USERPROFILE%\.cursor\rules` (5) | confirmed | rules help contains `%USERPROFILE%\.cursor\rules` |
| 56 | Size limits (5) | confirmed | rules: "Keep rules under 500 lines"; no size limit on the Gemini or GitHub page |
| 57 | Hooks reload on save (5) | confirmed | hooks: "Grok Build watches hooks config files and reloads them automatically." |
| 58 | Terminal UI `--no-auto-update` (5) | confirmed | headless-scripting: "pass `--no-auto-update` (e.g. `grok --no-auto-update -p "..."`) to skip background update checks" |

### Probes re-run

Legacy CLI 2026.12.08-8b6fa6d, macOS, 18:41-18:46Z, two new throwaway git
projects under `.scratch/session-7141-15v14/`, `agent -p --trust
--output-format stream-json --workspace <dir>` (probe B also `--force`).
Fresh tokens; a TypeScript hook logged each call's keys (`user_email`
value redacted).

| Result in section 4 | Probe | Outcome |
|---------------------|-------|---------|
| Root `AGENTS.md`, root `CLAUDE.md` and the `alwaysApply` rule in context at start | A | reproduced |
| `@imported.md` line not imported | A | reproduced |
| `.cursor/rules/plain.md` and `.claude/rules/*.md` (no `paths:`) not loaded | A | reproduced |
| Reading `sub/file.txt` attaches `sub/AGENTS.md` and a YAML-list `globs` rule | A | reproduced |
| `sessionStart` `additional_context` reaches the model | B | reproduced |
| `beforeShellExecution` deny blocks; agent sees `user_message` | B | reproduced: "Rejected: Command execution was blocked by a hook: v14 probe deny" |
| Hooks in `.claude/settings.json` fire with Cursor-shaped stdin | B | reproduced: `"hook_event_name": "preToolUse"`, `"tool_name": "Shell"`, from a Claude `Bash` matcher |
| Hook `cwd` is the project root; `CURSOR_PROJECT_DIR` and `CLAUDE_PROJECT_DIR` set | B | reproduced |
| `beforeSubmitPrompt`, `stop`, `afterAgentResponse` configured, never fired | B | reproduced; `sessionStart`, `sessionEnd`, `postToolUse`, `beforeShellExecution`, `afterShellExecution`, `afterFileEdit` fired |
| `"matcher": "Write"` skips the write's `Read` step and sees the whole new file | B | reproduced: one `preToolUse` call, `tool_input` keys `file_path`, `content` (`"x\ny\n"`) |
| `afterFileEdit` `edits` for an append | B | reproduced: `[{"old_string": "", "new_string": "y"}]` |
| `user_email` on every payload; `session_id` on tool events | B | reproduced (key present) |

Not re-run: subagents, `sub/.cursor/rules/`, description-only and
comma-string rules, a `preToolUse` deny of a write's `Read` step,
commands and skills. Probe A results are the agent's own report of its
context, as in section 4.

### Observations

- Probe A ran in its own git repository inside this repo, and its agent
  reported the parent `viewsesh/CLAUDE.md` and `AGENTS.md` in context: the
  walk-up (row 14) crosses git roots. Probes inside a repo inherit its
  guides.
- Probe B payloads had no `model_id` or `model_params` (both optional in
  the docs) and `sessionStart` had no `composer_mode`;
  `beforeShellExecution` also carried `tool_use_id` and `session_id`.
  Fixtures should not require the optional fields.
- Imported Claude Code `Stop` hooks have no follow-up cap (row 25:
  `loop_limit` default `null`), and the Terminal UI spells `failClosed`
  as `"onFailure": "block"` in a Claude settings file (features/hooks).
  Both bear on implications 4 and 6.
- Implication 2 omits the Terminal UI, which also reads only "Every
  directory from the repo root down to the working directory".
