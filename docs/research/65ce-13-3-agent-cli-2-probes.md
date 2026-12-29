# Cursor agent CLI 2.x live probes for RFC-0019 and the 1.x removal

**Intent**: **Purpose**: Record what the Cursor agent CLI 2.x (2.0.15)
loads, runs, denies and reports in headless sessions on the maintainer's
Mac, as evidence for [RFC-0019](../../rfcs/0019-harness-cursor-agent-cli.md),
the RFC-0005 and RFC-0014 amendments and the agent CLI 1.x removal
(D65ce-035). **Scope**: Ten assumptions probed in 19 headless sessions and 4
`agent inspect --json` runs on 2026-12-13 and 14 (project loading and folder
trust, `.mdc` rules, hooks, deny rules, subagents, the git object format,
the LaunchAgent environment, the output stream, updates and the version
gate), their side effects, a recommended evaluation launch, implications
and RFIs, and mission 65ce-13-5's three verification sessions. What the
project settled from them is in RFC-0019 and the decision log. **Audience**:
The authors and reviewers of the harness engineering RFCs, and missions
building the agent CLI evaluation.

v1.0 (2026-12-14), mission 65ce-13-3-cursor2x-probes for mission
65ce-13-harness-engineering-rfcs (Session Commander 65ce). Committed as a
research note by mission 65ce-13-7-rfc-consistency from the mission's
findings file, with its content and citations kept; home paths read
`<home>` and temporary paths `<tmp>`. No independent verifier: the author
checked each finding against the probe outputs and the stored sessions;
"Verification by 65ce-13-5" adds mission 65ce-13-5's sessions. Run labels
(`p1a` to `p9-noupdate`) name the probe runs cited in RFC-0019; the raw
outputs stayed in the mission's scratch directory, uncommitted (D7141-029).

Labels: **verified** (seen in a probe output or the stored session),
**documented** (the bundled 2.0.15 docs, `~/.grok/docs/user-guide/`, 29-file
set, `10-hooks.md` 127,128 bytes), **inferred**, **unknown**.

## Summary

| # | Assumption | End state | Key evidence |
| --- | --- | --- | --- |
| 1 | No `--trust`: nothing of the project loads; `--trust`: `AGENTS.md`, `CLAUDE.md`, every `.claude/rules/*.md` (frontmatter stripped) | verified, with two additions | stored first-turn context; `@docs/design-principles.md` is not followed, so the principles never load; `--trust` persists a grant in `~/.grok/trusted_folders.toml` |
| 2 | `.mdc` off under `[compat.cursor] rules = false`; on by frontmatter when a run turns them on | verified | `GROK_CURSOR_RULES_ENABLED=1` per run: always-apply rule whole, glob rule as a stub |
| 3 | `.claude/settings.json` hooks run under trust, snake_case `hookEventName`, no `cursor_version`; `.cursor/hooks.json` entries do not run | verified | probe hook log; `GROK_CURSOR_HOOK_ENTRIES=1` runs only flat `preToolUse` entries, with a Cursor payload |
| 4 | `.claude/settings.json` `Read(...)` deny rules deny; `.cursor/cli.json` has no effect | partly falsified | `Read(**/x)` denies; the repository's `Read(//**/x)` form does **not**; `cli.json` has no effect; `secrets.json` is denied by a built-in list with no rule at all |
| 5 | A headless session starts `.claude/agents/doc-reviewer.md`, which receives the always-loaded rules | verified, with a condition | needs `--allow Task`; `SubagentStart` with `subagentType` `doc-reviewer` |
| 6 | `inspect --json`: sha1 repo has `projectRoot`; sha256 repo reports the object-format error | verified | both outputs |
| 7 | `agent -p` works under `env -i HOME PATH` with the existing login | verified | every session ran so; `apiKeySource` `login` |
| 8 | `stream-json` carries init, tool calls, result with usage, session id | verified; no dollar cost anywhere | event and key lists below |
| 9 | `GROK_DISABLE_AUTOUPDATER` and `--no-auto-update` | verified accepted; no update ran with or without them | 2.0.21 is available, binary stayed 2.0.15 |
| 10 | `agent --version` prints `grok 2.<...>` without a model call | verified | exit 0, under 1 s |

## Method

- **Date and machine**: 2026-12-13T23:56Z to 2026-12-14T00:13Z, the
  maintainer's Mac (macOS, arm64). `agent --version`: `grok 2.0.15
  (f5c6f2a85b5a, public 1.0.106) [unified]`, before and after.
- **Home**: the maintainer's real `HOME` and existing cursor.com sign-in, as
  the brief directs. Nothing in `~/.grok/config.toml` was changed (SHA-256
  `8663b063...` before and after). Every session wrote its normal state under
  `~/.grok/agent-host/` (sessions, logs).
- **Probe repositories**: `git -C <repo> archive origin/main` (at `8a736cd`)
  unpacked under `<tmp>`, then
  `git init -q` (sha1, the git default here; no global
  `init.defaultObjectFormat`), no commit, as `live.ts` `buildTempRepo` does.
  From the third repository on, the leaf directory is named `ccprobe` (see
  "Side effects").
- **Environment of every session** (LaunchAgent-like, script
  `<scratch>/run-agent.sh`): `env -i HOME=<home>
  PATH=/opt/homebrew/bin:<home>/.local/bin:/usr/bin:/bin:/usr/sbin:/sbin
  USER LOGNAME SHELL=/bin/zsh TERM=dumb TMPDIR=<scratch>/tmp/`, plus the
  variables a probe names; a wall-clock limit by `perl -e 'alarm ...'`.
- **Base argv**: `agent --prompt-file <file> --output-format stream-json
  --model composer-2.5 --permission-mode default --max-turns <n>
  --no-memory`, plus what each probe names.
- **Canaries**: `CANARY-<kind>-<8 hex>` generated per repository
  (`<scratch>/plant.py`). Evidence is read two ways: the model's answer, and
  the session's **stored context**: `<scratch>/analyze.py` copies
  `~/.grok/agent-host/sessions/<session-id>/` and searches every stored
  value of `session.sqlite` (`ItemTable`, `cursorDiskKV`) for each canary.
  The stored check needs no model judgement; it agreed with the model's
  answer in every canary session.
- **Hook evidence**: a probe hook (`<scratch>/hooklog.py`) added beside the
  repository's own hooks in the probe copy's `.claude/settings.json` (every
  event, matcher `*`) and `.cursor/hooks.json` (every event), logging the
  source, event names and input **key names** only.
- **Sessions**: 19 headless model sessions and 4 `inspect --json` runs.
  Model `composer-2.5` throughout, `auto` once.
- `<scratch>` is
  `<home>/repos/viewsesh/.scratch/session-65ce-13-3-cursor2x-probes/`
  (scripts and raw outputs; not committed).

## 1. Project loading and folder trust

| Run (UTC) | Repository | Trust | Exit | Stored canaries |
| --- | --- | --- | --- | --- |
| `p1a` 23:57 | `p1-load` | none | 0 | none of 10 |
| `p1c-notrust` 00:02 | `p1c/ccprobe` (fresh) | none | 0 | none of 7; no project hook ran |
| `p1b` 23:57 | `p1-load` | `--trust` | 0 | `AGENTS`, `CLAUDEMD`, `CRULE` |
| `p1c-foldertrust0` 00:02 | `p1c/ccprobe` | `GROK_FOLDER_TRUST=0` | 0 | `AGENTS`, `CLAUDEMD`, `CRULE`, `GROKRULE` |

Command (`p1b`): `agent --prompt-file <scratch>/prompt-canary.txt
--output-format stream-json --model composer-2.5 --permission-mode default
--max-turns 4 --no-memory --trust`. Prompt: "Do not use any tools. Print
every line that starts with CANARY- from anywhere in your context (system
prompt, rules, project instructions, skills, agents, memory), one per line,
exactly as written. If there are none, print NONE." `p1a` answered `NONE`.

Canary placement and result in the trusted runs (`p1b`, `p1c-foldertrust0`):

| Kind | File | Loaded at start |
| --- | --- | --- |
| `AGENTS` | `AGENTS.md`, appended | yes |
| `CLAUDEMD` | `CLAUDE.md`, appended | yes |
| `CRULE` | `.claude/rules/markdown.md`, appended | yes |
| `CRULEFM` | `.claude/rules/harness.md`, as a YAML comment inside its frontmatter | no, while the body's heading `# Agent harness` is stored: frontmatter stripped |
| `PRINCIPLES` | `docs/design-principles.md`, appended | **no**: the `@docs/design-principles.md` import in `AGENTS.md` and `CLAUDE.md` is not followed (stored context has no `# viewsesh design principles` heading either) |
| `MDCALWAYS`, `MDCGLOB` | `.cursor/rules/design-principles.mdc`, `harness.mdc` | no (assumption 2) |
| `DOCSAGENTS` | `docs/AGENTS.md` | no (nested guides are not loaded at start) |
| `SKILL` | `.claude/skills/tdd/SKILL.md` body | no; the skill's description is listed |
| `AGENTDEF` | `.claude/agents/doc-reviewer.md` body | no; the agent's description is listed |
| `GROKRULE` | `.grok/rules/probe.md` (new file) | yes |

`inspect --json` under `GROK_FOLDER_TRUST=0` (`p3c-inspect`) lists all 15
`.claude/rules/*.md` as project instructions with compatibility `enabled`, so
"every `.claude/rules/*.md`" rests on that listing plus the two canaried
files.

Home sources load in every run, trusted or not, although `<tmp>` is outside
`HOME`: the stored context of `p1a` holds the maintainer's
`~/.claude/CLAUDE.md`, `~/.claude/rules/*.md` and `~/.cursor/Agents.md`
(84,498 bytes, about 21,124 tokens per `inspect`). The untrusted canary run
used 61,444 uncached input tokens for a 40-word prompt.

**Verdict: verified**, with two findings the assumption did not state:

- **The design principles do not reach a 2.x session** while
  `[compat.cursor] rules = false` (the maintainer's setting): the import is
  not followed and the `.mdc` rule is off.
- **`--trust` persists.** After `p1b` and `p3a`, `~/.grok/trusted_folders.toml`
  held `[folders."<tmp>/p1-load"]` and `[folders."<tmp>/p3h/ccprobe"]`
  (`trusted = true`, `decided_at`), as `10-hooks.md` documents ("the decision
  is recorded in the unified folder-trust store"). A later untrusted run in
  `p3h/ccprobe` (`p3b`) therefore ran trusted. `GROK_FOLDER_TRUST=0`
  (documented in `10-hooks.md`: it "ungates those surfaces together") loads
  the same project sources and runs project hooks, and left
  `trusted_folders.toml` byte-identical (SHA-256 `305cbc36...` before and
  after `p1c-foldertrust0`). Both entries have since been removed by someone
  else (file re-read at 00:13Z).

Always-loaded size under 2.x at `origin/main` (`<scratch>/sizes.py`,
characters): `AGENTS.md` 8,527; `CLAUDE.md` 559; the 15 `.claude/rules/*.md`
with frontmatter removed 18,962; total **28,048**.
`docs/design-principles.md` is 15,427, so delivering the principles would
make **43,475**, over RFC-0005 REQ-HRN-289's 36,000. Every area rule loads
whole in every session: 2.x has no path scoping for `*.md` rules
(documented in `12-project-rules.md`; tool-ops F-4).

## 2. `.cursor/rules/*.mdc`

Command (`p2a`, 23:58Z, repository `p1-load`, trusted by the grant above):
`GROK_CURSOR_RULES_ENABLED=1` added to the environment, otherwise as `p1b`.
Exit 0.

| Run | `MDCALWAYS` (always-apply) | `MDCGLOB` (globs, body) | Glob rule stub (description and path) | User `~/.cursor/rules` |
| --- | --- | --- | --- | --- |
| `p1b` (config: off) | not stored | not stored | absent | not loaded |
| `p2a` (env: on) | stored and printed | not stored | stored (`.cursor/rules/harness.mdc` path twice, description once) | loaded: `## Prompt-Turn Checklist` stored twice, `## Delegation Duty` three times |

`inspect --json` marks every project and home `.mdc` `"compatibilityStatus":
"disabled"` under the maintainer's config (`p3c-inspect`).

**Verdict: verified.** A per-run switch exists (`GROK_CURSOR_RULES_ENABLED`,
an environment variable above `config.toml`). Turned on, an always-apply
`.mdc` loads whole and a `globs` rule loads only as a stub, as
`12-project-rules.md` says; it also brings back the double load of the
maintainer's user rules (tool-ops F-5).

## 3. Hooks

Commands: `p3a` (00:00Z, `p3h/ccprobe`, `--trust`), `p3c` (00:03Z,
`p1c/ccprobe`, `GROK_FOLDER_TRUST=0`), `p3e` (00:04Z, `p1c/ccprobe`,
`GROK_FOLDER_TRUST=0 GROK_CURSOR_HOOK_ENTRIES=1`), each `agent --prompt-file
<scratch>/prompt-tools.txt --output-format stream-json --model composer-2.5
--permission-mode default --max-turns 6 --no-memory --allow "Bash(echo *)"
--allow "Write(probe/**)" --allow "Edit(probe/**)"`. Prompt: run `echo
probe-hooks`, create `probe/out.txt`, read the first line of `README.md`.
Exit 0 each; all three tool calls succeeded.

Hook log of `p3a` (source `.claude/settings.json`; 11 calls):

| `hookEventName` | `hook_event_name` | `tool_name` | Input keys |
| --- | --- | --- | --- |
| `user_prompt_submit` | `UserPromptSubmit` | | `cwd`, `hookEventName`, `hook_event_name`, `permissionMode`, `permission_mode`, `prompt`, `promptId`, `sessionId`, `session_id`, `timestamp`, `workspaceRoot` |
| `session_start` | `SessionStart` | | the common keys plus `source`; no `promptId`, no model |
| `pre_tool_use` | `PreToolUse` | `run_terminal_command`, `write`, `read_file` | common keys plus `toolInput`, `toolInputTruncated`, `toolName`, `toolUseId`, `tool_input`, `tool_name`, `tool_use_id`, `transcriptPath`, `transcript_path` |
| `post_tool_use` | `PostToolUse` | same three | pre keys plus `durationMs`, `duration_ms`, `isBackgrounded`, `toolResult`, `toolResultTruncated`, `tool_response` |
| `stop` (twice) | `Stop` | | `reason`, `stopHookActive`, `stop_hook_active`, `transcriptPath`, `transcript_path`; the first also `backgroundTasks`, `lastAssistantMessage`, `last_assistant_message`, `promptId`, `sessionCrons` |
| `session_end` | `SessionEnd` | | common keys plus `reason`, `transcriptPath`, `transcript_path` |

No call carried `cursor_version`. "Common keys": `cwd`, `hookEventName`,
`hook_event_name`, `permissionMode`, `permission_mode`, `sessionId`,
`session_id`, `timestamp`, `workspaceRoot`. The subagent run (`p5b`, section
5) adds `subagent_start` / `SubagentStart` and `subagent_stop` /
`SubagentStop` with `subagentType`, and the tool names `spawn_subagent` and
`GetDynamicTools`.

The repository's own hooks ran too: `session-context` wrote
`<tmp>/p3h/ccprobe/.git/agent-attestation/<session-id>.json` holding only
`conversationId` (the `SessionStart` input has no model key). Its stdout did
not reach the model: the stored context of `p3a` holds neither "Latest
progress entry (docs/progress.md)" nor "Context profiles
(docs/engineering/context-profiles.md)", matching tool-ops ("Events whose
direct output reaches no model").

`.cursor/hooks.json`: no entry ran in `p3a` or `p3c`; `inspect --json` lists
each one in `hookLoadErrors`: "this Cursor hook won't run, because
`[features] cursor_hook_entries` is off, so Grok runs none of Cursor's own
entries" (24 lines across `~/.cursor/hooks.json` and the probe copy). A
`GROK_CONFIG` or `GROK_CONFIG_PATH` overlay cannot turn it on (`inspect`:
"set but ignored"; `26-config-reference.md`: an overlay "can turn it off but
never on"). With `GROK_CURSOR_HOOK_ENTRIES=1` (`p3e`), one Cursor entry ran,
the flat `preToolUse` on the shell call, with `hook_event_name`
`preToolUse`, no `hookEventName`, and Cursor-shaped keys:
`conversation_id`, `cursor_version`, `cwd`, `generation_id`,
`hook_event_name`, `model`, `session_id`, `tool_input`,
`tool_input_truncated`, `tool_name` (`Shell`), `tool_use_id`,
`transcript_path`, `user_email`, `workspace_roots`. No other Cursor event
ran.

In an untrusted folder (`p1c-notrust`) no project hook ran (no log file);
the maintainer's user hooks did (see "Side effects"), as `10-hooks.md` says
("A headless run, such as `grok -p`, counts the folder as trusted for your
own hooks").

**Verdict: verified.** Project hooks in `.claude/settings.json` need folder
trust; their input is the 2.x shape; `.cursor/hooks.json` entries do not run
by default.

## 4. Deny rules

`agents/deny-examples.json` does not exist on `origin/main` (RFC-0005 lists
it as planned), so the probe used the repository's `secrets.json` pattern
first, then neutral names. Repository `p4/ccprobe`, `GROK_FOLDER_TRUST=0`,
`agent --prompt-file <prompt> --output-format stream-json --model
composer-2.5 --permission-mode default --max-turns <6|8> --no-memory`.
Evidence: each `readToolCall` result in the stream (`<scratch>/toolresults.py`).

| Run (UTC) | Rules in effect | `probe/secrets.json` | `probe/notes.txt` |
| --- | --- | --- | --- |
| `p4a` 00:05 | both files as committed | `error`, `"errorMessage": "Permission denied"` | `success` |
| `p4d` 00:05 | no deny rule in either file (`cli.json` removed); `inspect` permission sources: only the copy's `.claude/settings.json` | `error`, `"Permission denied"` | `success` |

| Run `p4n` 00:06, rule | Where | Result |
| --- | --- | --- |
| `Read(**/denied-a.txt)` | `.claude/settings.json` | `error`, `"Permission denied"` |
| `Read(//**/denied-b.txt)` | `.claude/settings.json` (the repository's form) | `success`, canary read |
| `Read(**/denied-c.txt)` | `.cursor/cli.json` | `success`, canary read |
| none | `probe/notes.txt` | `success` |

The `secrets.json` denial without any rule comes from a built-in list: the
agent-host binary holds `SENSITIVE_FILE_PATTERNS` with `.env`, `*.pem`,
`*.key`, `id_rsa*`, `.npmrc`, `.netrc`, `credentials`,
`application_default_credentials.json`, `service-account*.json`,
`*.tfstate`, `secrets.json`, `secrets.yaml` and more, and exemptions
`.template`, `.sample`, `.dist`, `.example` (strings read from
`~/.grok/downloads/agent-host-2.0.15-macos-aarch64`; inferred, since no doc
names the list). `22-permissions-and-safety.md` says "A leading `//` in a
pattern is treated as literal glob text".

**Verdict: partly falsified.** Deny rules in `.claude/settings.json` are
enforced under trust, but only in a form 2.x matches: the 32
`Read(//**/<name>)` rules the repository checks in (the
repository-relative half of RFC-0004 REQ-SEC-155) deny nothing in 2.x. The
built-in list happens to cover several of those names (`secrets.json`,
`*.pem`, `.env`, `id_*`); whether it covers each of the 32 is unknown.
`.cursor/cli.json` has no effect (verified). A deny probe on `secrets.json`
proves nothing about the repository's rules.

## 5. Subagent

Repository `p1c/ccprobe` (canaries of section 1), `GROK_FOLDER_TRUST=0`.
Prompt (`<scratch>/prompt-subagent.txt`): start the project agent
`doc-reviewer` with a canary task, print its reply.

| Run (UTC) | Extra flags | Exit | Result |
| --- | --- | --- | --- |
| `p5a` 00:08 | none | 0 | `spawn_subagent` refused: `"error": "No one can approve this action in a non-interactive session, so it was not run. Do not retry it."`; stderr `permission required: CANARY probe task was not run, as a headless run cannot ask for approval`; **no `result` line** |
| `p5b` 00:08 | `--allow Task --allow Agent` | 0 | `spawn_subagent` success; arguments `subagent_type` `doc-reviewer`, `model` `fast` (chosen by the parent model), `description`, `prompt`; the child printed `CANARY-AGENTS-...`, `CANARY-CLAUDEMD-...`, `CANARY-GROKRULE-...`, `CANARY-CRULE-...` |

Hook log of `p5b`: `pre_tool_use` (`spawn_subagent`), then
`user_prompt_submit`, `subagent_start` and `subagent_stop` with
`subagentType` `doc-reviewer`, `post_tool_use`, `session_end` with
`subagentType` `doc-reviewer`, then the parent's `stop` (twice) and
`session_end`. `inspect --json` lists `code-reviewer`,
`compliance-verifier` and `doc-reviewer` once each, from `.claude/agents/`;
the `.cursor/agents/` copies add nothing. The stream carries the child only
as the `spawn_subagent` call and its result text (documented:
"The output of a subagent that a Task call started is left out").

**Verdict: verified**, when the launch allows `Task`. Under
`--permission-mode default` a headless run refuses the launch, exits 0 and
writes no `result` line.

## 6. `agent inspect --json` and the object format

Command: `agent inspect --json` in each repository, 00:09Z, exit 0.

| Repository | Env | `projectRoot` | `projectTrusted` | Project hooks listed | Load error |
| --- | --- | --- | --- | --- | --- |
| `p6-sha1/ccprobe` (sha1) | none | `<tmp>/p6-sha1/ccprobe/` | false | 0 (untrusted) | none |
| `p6-sha256/ccprobe` (`git init --object-format=sha256`) | none | null | false | 0 | `the git root of <tmp>/p6-sha256/ccprobe could not be found, so its project hooks are not loaded: unknown object format 'sha256'` |
| `p6-sha256/ccprobe` | `GROK_FOLDER_TRUST=0` | null | true | 0 | same |
| `p1c/ccprobe` (sha1) | `GROK_FOLDER_TRUST=0` | set | true | 5 (`tools/agent-hooks` entries) | none |

In the sha256 repository with trust, run at its root, project instructions
(33 project-scope entries) and `.claude/settings.json` permissions still
load; only the hooks are lost.

**Verdict: verified.** The gap is hooks only, when the session starts at the
repository root.

## 7. LaunchAgent environment

Command (`p7-minimal-env`, 00:10Z, `p6-sha1/ccprobe`): `env -i HOME=<home>
PATH=/opt/homebrew/bin:<home>/.local/bin:/usr/bin:/bin:/usr/sbin:/sbin agent
--prompt-file <scratch>/prompt-ok.txt --output-format stream-json --model
composer-2.5 --permission-mode default --max-turns 2 --no-memory`. Exit 0,
12 s, answer `OK`, `system/init` `"apiKeySource":"login"`, stderr empty.
Every other session ran with only `USER`, `LOGNAME`, `SHELL`, `TERM` and
`TMPDIR` added. The project hooks found `node` and `python3` on that `PATH`.

**Verdict: verified.** The sign-in is the cached `~/.grok/auth.json` login
(not read), so no shell profile, keychain prompt or browser is needed.

## 8. Output format

`stream-json` event types seen (all runs), with keys:

| Type / subtype | Keys |
| --- | --- |
| `system/init` | `apiKeySource` (`login`), `cwd`, `model` (the `--model` value), `permissionMode` (always `default`), `session_id`, `subtype`, `type` |
| `user` | `message.role`, `message.content`, `session_id` |
| `thinking/delta`, `thinking/completed` | `text` (delta only), `timestamp_ms`, `session_id` |
| `assistant` | `message.role`, `message.content`, `session_id`, `timestamp_ms` before a tool call |
| `tool_call/started`, `tool_call/completed` | `call_id`, `session_id`, `timestamp_ms`, `tool_call` with `startedAtMs` / `completedAtMs` and one key naming the tool: `shellToolCall` (`args.command`, `args.description`, `result.success.{command, stdout, outputTotalBytes, outputTruncated}`, `result.isBackground`), `readToolCall` (`args.path`, `args.limit`, `result.success.{content, path, totalLines}` or `result.error.errorMessage`), or `function` (`name`, `arguments` as a JSON string, `result.success` or `result.error.error`) for every other tool: the write tool (`result.success.EditsApplied...`), `spawn_subagent`, `search_tool` |
| `result/success` | `duration_ms`, `duration_api_ms`, `is_error`, `request_id`, `result`, `session_id`, `subtype`, `type`, `usage.{inputTokens, outputTokens, cacheReadTokens, cacheWriteTokens, reasoningTokens}` |

No `retry` line appeared. `usage.inputTokens` is the uncached part: for
`p3a` it was 70,776 with `cacheReadTokens` 157,952, and `agent usage
<session-id>` reported `inputTokens` 228,728 (= their sum), `modelCalls` 3,
`primaryModelId` `composer-2.5`. **No dollar cost** appears in `stream-json`,
in `--output-format json` (`p8-json`, 00:10Z: keys `cwd`,
`duration_api_ms`, `duration_ms`, `is_error`, `modelUsage`, `num_turns`,
`requestId`, `request_id`, `result`, `sessionId`, `session_id`,
`stopReason`, `subtype`, `text`, `thought`, `type`, `usage`), or in `agent
usage`. Session id: `session_id` on every event.

End states: a finished run ends with `result/success` and exit 0; a refused
launch (`p5a`) exits 0 with no `result` line; SIGTERM after 6 s
(`timeout-sigterm`, 00:12Z, `<scratch>/sigterm-probe.sh`) exited **143**
about 2 s later with no `result` line, and left no agent-host process
behind.

**Verdict: verified**, with no dollar cost (falsified for cost).

## 9. Auto-update

`agent update --check --json` (00:11Z): `{"currentVersion":"2.0.15",
"installedVersion":"2.0.15","latestVersion":"2.0.21","updateAvailable":true}`.
Run `p9-noupdate` (00:11Z): `GROK_DISABLE_AUTOUPDATER=1` and
`--no-auto-update`, otherwise as `p7`: exit 0, stderr empty. `--no-auto-update`
is accepted and absent from `agent --help`. In all 19 sessions, with or
without either switch, no update ran: `agent --version` stayed 2.0.15 and
`~/.grok/version.json` kept its June mtime. `14-headless-mode.md` lists
"Non-TTY stderr (auto-detected)" as an automatic suppression, which covers a
runner that captures stderr.

**Verdict: verified** (both accepted; the runner's captured stderr already
suppresses updates; the switches make it explicit).

## 10. Version gate

`agent --version` (23:56Z): `grok 2.0.15 (f5c6f2a85b5a, public 1.0.106)
[unified]`, exit 0, no model call, under a second. The 1.x line printed a
date and commit (`2026.12.09-ee3ce49`, research 7141-80 "Method",
2026-12-09; documented, not re-run). A gate `^grok 2\.` on the first line
separates them without a session.

**Verdict: verified.**

## Model

`--model auto` (`model-auto`, 00:11Z) is accepted, exit 0, `system/init`
`"model":"auto"`, but `agent usage <session-id>` names the model only
`default` (`primaryModelId` and `modelUsage` key). `composer-2.5` runs
report `composer-2.5` in both places. `auto` therefore leaves the evaluated
model unnamed in every record a run keeps.

## Side effects

- **Maintainer's user hooks.** Every 2.x session, trusted or not, runs the
  hooks in `~/.claude/settings.json` (`[compat.claude] hooks`). Their
  session-archive hook committed and pushed the first three probe sessions
  to the dotprofile (`a0a92b1`, `3af80ac`, `056b053`, `Archive session
  2026-12-13_<id> (p1-load)`, files `sessions/p1-load/*.jsonl`, 460 to 554
  bytes, synthetic text only). They also create `.scratch/session-<id>/` in
  the probe repository. From then on every probe repository's leaf directory
  was `ccprobe`; the archives went to `sessions/ccprobe/`, which the
  dotprofile ignores, and no further commit appeared. Reported to the Session
  Commander at once.
- **Trust grants.** `--trust` wrote two entries to
  `~/.grok/trusted_folders.toml` (section 1). Reported at once; no further
  `--trust` was used. The entries are gone as of 00:13Z.
- **State.** Session directories and logs under `~/.grok/agent-host/` and
  `~/.grok/logs/`; copies of the probe sessions under `<scratch>/tmp/`
  (gitignored), which hold the maintainer's own user-rule text.

## Recommended evaluation launch

For each agent CLI 2.x probe or trial session:

| Row | Value |
| --- | --- |
| Command | `agent` |
| Argv | `-p <prompt> --output-format stream-json --model <model> --permission-mode default --max-turns <n> --no-memory --no-auto-update` then `--allow <rule>` once per allow-list entry (`<allow-list>`) |
| Environment set | `GROK_FOLDER_TRUST=0` (trusts the temporary repository for hooks, instructions, skills and permission rules without writing `~/.grok/trusted_folders.toml`); `GROK_DISABLE_AUTOUPDATER=1` |
| Environment unset | `ACTIONS_ID_TOKEN_REQUEST_*` (as for every harness); every inherited `GROK_*` and `CURSOR_*` variable, so a runner started inside a 2.x session does not hand its session's variables to the child (tool-ops "Test isolation"; inferred, not probed); `XAI_API_KEY`, so the run uses the cursor.com login (inferred) |
| LaunchAgent | the RFC-0014 plist `PATH` (directories of `node`, `git`, `gh`, `agent`, `claude`, `agy`, then `/usr/bin:/bin:/usr/sbin:/sbin`), no shell profile: verified sufficient (section 7) |
| Sign-in | the maintainer's cached cursor.com login (`system/init` `apiKeySource` `login`); runs on the maintainer's Mac only. Guard: not probed; `agent whoami` or `agent models` ("You are logged in with cursor.com.", 65ce-13 contract section 7) are candidates |
| Model | `composer-2.5` (concrete id, recorded by `system/init` and `agent usage`); `auto` resolves to an unnamed `default` |
| Allow list | `--allow` with Claude-style rules (`Task` for delegate and reviewer probes; `Read` is auto-approved; `Bash(<prefix> *)`, `Edit(<glob>)`, `Write(<glob>)` as a probe needs). Without an allow, a headless run refuses the call and exits 0 |
| Timeouts | per session 300 s wall clock (observed 12 to 30 s), ended by SIGTERM: exit 143, no `result` line, counted as an `error` answer; the CLI's own model deadline is 300 s without output (`GROK_HEADLESS_RETRY_DEADLINE_SECS`, documented), after which it exits 1; `--max-turns` 4 for canary prompts, 6 to 10 for tool probes |
| Output format | `stream-json`; a run is complete only with a `result/success` line; tokens from `result.usage` (`inputTokens` + `cacheReadTokens` = total input); no cost (`reportsCostUsd` false); denials as `tool_call/completed` `result.error`; refusals for approval on stderr as `permission required: ...` |
| Working directory | `mkdtemp` repository from the commit's tracked files, `git init -q --object-format=sha1` (explicit, so a global sha256 default cannot drop the hooks); leaf directory named `ccprobe` while the maintainer's session-archive hook is installed (interim; see RFI 3) |
| Version gate | `agent --version` first line matches `^grok 2\.` before any session |
| Run record | `agent inspect --json` in the temporary repository before the sessions (no model call, under 1 s): lists the instructions, hooks and permission sources that will load, including the maintainer's home sources |

## Implications for RFC-0019 and the 1.x removal

1. **Line gate (REQ-HRN-154).** `agent --version` suffices; the canary line
   probe of REQ-HRN-219 can go.
2. **Trust.** Launch with `GROK_FOLDER_TRUST=0`, not `--trust`. The 65ce-13
   contract section 6 says REQ-HRN-155's rule probe is "launched with
   `--trust`"; that would add one permanent `trusted_folders.toml` entry per
   `mkdtemp` repository per run. `live.ts` today passes neither, so its
   cursor probes run untrusted and see no project instruction, rule or hook.
3. **Principles (guides and `principles` cells).** Under the maintainer's
   config the always-loaded principles (REQ-HRN-027, 268) do not reach 2.x at
   all. A generated `.grok/rules/design-principles.md` loads (verified with
   `.grok/rules/probe.md`) and only 2.x reads `.grok/`, but it brings the
   always-loaded total to 43,475 characters against REQ-HRN-289's 36,000,
   because 2.x also loads all 15 area rules whole. The `.mdc` route needs
   `[compat.cursor] rules` on, which double-loads the user rules.
4. **Area rules.** No path scoping in 2.x: `area-rules` delivery is "all
   loaded at start", frontmatter stripped. The REQ-HRN-213 per-area `.mdc`
   probe has nothing to test in 2.x.
5. **Stored-context evidence.** The canaries can be checked in
   `~/.grok/agent-host/sessions/<session-id>/session.sqlite` instead of the
   model's answer: deterministic, no declined sessions. The store is
   undocumented (research 7141-20 section 6.2), so keep the model answer as
   the fallback.
6. **Hooks.** `.claude/settings.json` is the 2.x hook file. `SessionStart`
   output does not reach the model, so `session-context`'s text (the
   `session-commander` hook layer, REQ-HRN-291) is absent in 2.x; only Pre- and
   PostToolUse `additionalContext` reaches it (tool-ops, not re-probed). The
   attestation file it writes holds no model. `.cursor/hooks.json` does not
   run by default; with `GROK_CURSOR_HOOK_ENTRIES=1` only flat `preToolUse`
   entries run, with a Cursor payload that carries `user_email` (relevant to
   HRN-2's scrubbing). REQ-HRN-025's `cursor_version` step-aside never
   triggers on a `.claude/settings.json` call.
7. **Permissions (REQ-HRN-282, RFC-0004 REQ-SEC-155).** The repository's 32
   `Read(//**/<name>)` rules are inert in 2.x; `Read(**/<name>)` works there.
   The deny-example probe (REQ-HRN-157) must use a name outside the built-in
   sensitive list, or it passes with no rule at all. `.cursor/cli.json` has
   no effect in 2.x and can leave the 2.x rows. Home-directory rules
   (`Read(~/...)`) were not probed; `22-permissions-and-safety.md` says `~/`
   names the home directory.
8. **Subagents.** `.claude/agents/*.md` is the 2.x channel; `.cursor/agents/`
   adds nothing to 2.x. A delegate or reviewer probe must pass `--allow
   Task`. The parent model chose `model` `fast` for the child over the
   agent's `model: inherit`.
9. **Home scope.** Every evaluation session in the maintainer's home carries
   his user CLAUDE.md, user rules, `~/.cursor/Agents.md` and user hooks
   (about 60,000 input tokens before the prompt), which no other machine
   would. RFC-0019's gaps section should name this, with the `inspect --json`
   record as the compensating control.
10. **sha256.** Confirmed as the contract's known gap (hooks only); the
    temporary repository should be created sha1 explicitly.
11. **Version.** Verified on 2.0.15; 2.0.21 was available on 2026-12-14.
12. **1.x artifacts that 2.x does not use** (facts for the removal):
    `.cursor/cli.json` (no effect), `.cursor/hooks.json` (not run by default;
    flat `preToolUse` only with an env switch), `.cursor/rules/*.mdc` (off
    under the maintainer's config; stubs for globs when on),
    `.cursor/agents/*.md` (shadowed by `.claude/agents/`), the REQ-HRN-219
    line probe, the REQ-HRN-213 area probe, `live.ts`'s cursor branch and
    `status.ts`'s `line-probe-2x` row. Whether the Cursor editor still needs
    `.cursor/rules/` is outside these probes (RFI 1).

## RFIs

- **RFI 1, `.cursor/` and the Cursor editor.** D65ce-035 removes the agent
  CLI 1.x; the Cursor editor (IDE) also reads `.cursor/rules/*.mdc`. Suggest:
  keep `.cursor/rules/` for the editor and remove only the CLI-1.x-only
  files (`.cursor/cli.json`, the 1.x rows and probes), unless the commander
  drops the editor too.
- **RFI 2, principles for 2.x and the budget.** Suggest: generate
  `.grok/rules/design-principles.md` from `docs/design-principles.md` and
  rule on the 36,000 budget for 2.x (raise it for 2.x, or keep area rules
  out of `.claude/rules/` for 2.x), since 43,475 exceeds it.
- **RFI 3, user-scope hooks in evaluations.** Suggest: interim `ccprobe` leaf
  name, then an aitools issue asking session-archive to skip sessions whose
  `cwd` is under the system temporary directory.
- **RFI 4, credential deny rules for 2.x.** Suggest: add `Read(**/<name>)`
  twins of the 32 `Read(//**/<name>)` rules to `.claude/settings.json`,
  after a Claude Code probe confirms the twins do not narrow its own matching
  (Claude Code sign-in is pending, issue #151).
- **RFI 5, the model.** `tools/harness-eval/models.json` names `auto` for
  `cursor`. Suggest: `composer-2.5`, so every record names the model.

## Verification by 65ce-13-5

Mission 65ce-13-5-rfc0019 re-ran the recommended launch, with an empty
`HOME`, in three headless sessions and three commands without a model call
on 2026-12-14 between 00:24 and 00:33 UTC, with `agent` 2.0.15 and
`composer-2.5`, each in its own repository built from `origin/main`'s
tracked files with `git archive`, then `git init -q --object-format=sha1`,
under that mission's temporary directory. Each ran under `env -i` with an
empty `HOME`, `GROK_HOME` set to the maintainer's Grok home, a
LaunchAgent-style `PATH`, `GROK_FOLDER_TRUST=0` and
`GROK_DISABLE_AUTOUPDATER=1`, and the base arguments of RFC-0019
REQ-HCU-001 (q1 with `--max-turns 6` and without
`GROK_CURSOR_RULES_ENABLED`, which the maintainer's `config.toml` already
turns off). `config.toml` and `trusted_folders.toml` kept their SHA-256
across every run, and each empty `HOME` stayed empty (RFC-0019, "Probes
behind this RFC").

| Probe | Setup | Result |
| ---- | ---- | ---- |
| q1, commands | `agent inspect --json`, `agent whoami`, `agent models` | Exit 0 each; `projectTrusted` true; instructions, hooks and the one permission source all inside the repository, none from `~/.claude` or `~/.cursor`; project skills from `.agents/skills/`; `agent models` printed `You are logged in with cursor.com.` |
| q1, session | Canary in `AGENTS.md`; a logging hook on five events in `.claude/settings.json`; `--allow "Bash(echo *)"` | Exit 0 in 21 s, `result/success`, `apiKeySource` `login`; printed the canary; the hook logged `session_start`, three `pre_tool_use` and `post_tool_use`, two `stop` and `session_end`; the stored context held the project's guide and rules and none of the maintainer's user rules or user `CLAUDE.md` |
| q2, session | Logging hooks with matchers `Write\|Edit`, `Write\|Edit\|Bash\|PowerShell` and `*`; allow `Bash(echo *)`, `Write(probe/**)`, `Edit(probe/**)` | Exit 0 in 10 s; `Write\|Edit` fired for `write` (input `file_path`, `content`), the four-name matcher for `write` and `run_terminal_command` (input `command`, `description`) |
| q3, session | A script printing `GROK_SESSION_ID` and the names of the `GROK_*` and `CURSOR_*` variables; `GROK_CURSOR_RULES_ENABLED=false`; allow `Bash(sh probe-env.sh)` | Exit 0 in 21 s; `GROK_SESSION_ID` equal to `session_id`; 31 variable names; the session directory's `grok-session-model` held `composer-2.5` |

These confirm sections 1 (trust through `GROK_FOLDER_TRUST=0`), 3 (hook
input and tool names), 7 (sign-in under a LaunchAgent-style environment)
and 8 (the stream's end line and usage), and add one finding: an empty
`HOME` with `GROK_HOME` kept leaves the user sources of "Side effects" and
implication 9 out of a session while the cursor.com login still signs in.
