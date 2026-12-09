# Antigravity CLI (`agy`) on-disk session format, verified on throwaway sessions

**Intent**: **Purpose**: Give the authors of RFC-0003 (ingest adapters) a
verified description of what the current Antigravity CLI (`agy`) writes to
disk for a session, from sessions recorded on this machine with synthetic
prompts, and state which claims of
[7141-3-other-harness-formats.md](7141-3-other-harness-formats.md) it
confirms or refutes. **Scope**: The `/tool-eval` of `agy`, its official
install, three throwaway sessions, every file `agy` wrote or changed, and
their structure (paths, formats, field names, types and counts). NOT
decryption of `.pb` files (D7141-025). NOT aitools onboarding. NOT adapter code.
**Audience**: Session commander 7141 and the RFC-0003 authors; later,
adapter and fixture implementers.

v1.0 (2026-12-08), mission 7141-17-agy.

All local checks ran on macOS 27.0 (arm64) against copies of the files in a
gitignored scratch directory (`.scratch/session-7141-17agy/`). This note
quotes no transcript content beyond the synthetic prompts this mission
wrote, tool names, enum values and model identifiers. It quotes nothing
from the pre-existing Antigravity App store. Confidence labels are those of
7141-3: **verified**, **documented**, **reported**, **inferred**,
**unknown**.

## 1. Summary

| # | Finding | Confidence |
|---|---------|------------|
| 1 | `agy` 1.5.26 installs with Google's documented one-liner as a single Mach-O binary, `~/.local/bin/agy`, signed "Developer ID Application: Google LLC". No hard block; four yellow flags (section 2). | verified |
| 2 | The CLI stores each conversation as `~/.gemini/antigravity-cli/conversations/<cascade-id>.db`: unencrypted SQLite, `user_version` 1, WAL mode, the seven tables 7141-3 reported, column for column. It wrote no `.pb` file. | verified |
| 3 | `steps.step_payload` is a whole plaintext protobuf step: field 1 = the `step_type` column, field 4 = `status`, field 5 = the `metadata` column byte for byte (29 of 29 steps). | verified |
| 4 | The CLI writes `brain/<cascade-id>/.system_generated/logs/transcript.jsonl` **and** a new `transcript_full.jsonl`. In 1.5.26 neither dropped a step (29 of 29), and both carry the model id and token counts that 7141-3 found missing in the App store. | verified |
| 5 | `transcript.jsonl` turns tool arguments into strings; `transcript_full.jsonl` keeps their JSON types. Otherwise the two files are identical. | verified |
| 6 | Tool executions are step type 132 (`GENERIC`) in the CLI, not the App's `RUN_COMMAND` / `VIEW_FILE` / `CODE_ACTION`. A failed tool call is status 7 (`ERROR`) with an `error_details` blob. | verified |
| 7 | At first start the CLI's summary store indexed the two pre-existing **App** conversations (`conversation_summaries.db`, `cache/conversation_metadata.json`, rows with `app_data_dir` = `antigravity`). A summary row is not proof of a CLI session. | verified |
| 8 | Besides its data root, `agy` changed the shared `~/.gemini/config/` and four shell profiles (section 9). | verified |

## 2. Tool evaluation (`/tool-eval`)

Criteria: aitools `reference/tool-evaluation-criteria.md` (origin/main,
read 2026-12-08). Per the mission brief, no registry entry or issue was
written; registry candidates are listed at the end of this section.

| Check | Finding | Source |
|-------|---------|--------|
| Publisher | Google LLC. GitHub org `google-antigravity` is verified (`is_verified: true`, blog `https://antigravity.google/`). The binary is signed by "Developer ID Application: Google LLC (EQHXZ8M8AV)" with hardened runtime. | `gh api orgs/google-antigravity`; `codesign -dv` |
| Official install docs | antigravity.google "Get started", CLI tab, "Download and install" | <https://antigravity.google/docs/getting-started/?tab=cli> |
| Install path | Installer downloads a platform manifest and archive from `antigravity-cli-auto-updater-974169037036.us-central1.run.app`, checks SHA-512 against that manifest, removes the macOS quarantine attribute, copies the binary to `~/.local/bin/agy`, then runs `agy install` | `install.sh` as served on 2026-12-08, read before running |
| License, terms | Proprietary. The GitHub repo has only docs, examples and a changelog, with no LICENSE file and no source. Use is governed by the Google Terms of Service and the "Google Antigravity Additional Terms of Service". Those terms say Google records "Interactions" and that Google employees and contractors "may access, view, review and use" them. Users can opt out in settings. | `gh api repos/google-antigravity/antigravity-cli`; <https://antigravity.google/terms> |
| Activity | Last push 2026-12-08; 1.5.26 is the newest changelog entry; releases about weekly | `gh api`; `CHANGELOG.md` |
| Adoption | 3,563 stars on the docs repo; 1,676 open issues. The Homebrew cask had 95,688 installs in 365 days. | `gh api`; `brew info --cask antigravity-cli` |
| Security advisories | 0 published on the repo | `gh api repos/google-antigravity/antigravity-cli/security-advisories` |
| Typosquat, fork | None: official org, official domain | as above |

**Verdict: no hard block. Proceed, with four yellow flags disclosed.**

- Closed source with no LICENSE file. Use is under Google's terms, and
  prompts are collected as "Interactions" by default.
- Broad permissions with a stated reason. The installer appends PATH lines
  to the shell profiles and removes the macOS quarantine flag. The binary
  updates itself in the background unless `AGY_CLI_DISABLE_AUTO_UPDATE=true`.
- The install integrity check uses only the server's own manifest:
  SHA-512 from the same Cloud Run host, with no separate signature or
  checksum file. The macOS code signature (Google LLC) gives the provenance.
- The docs and the script disagree on flags. The Authenticate page says
  `--skip-aliases` and `--skip-path` can be added to the installation
  scripts, but `install.sh` accepts only `-d|--dir` and `-h` and rejects
  anything else. The flags exist on `agy install` (`agy install --help`).

Install methods per platform:

| Platform | Method | Endorsement | Source |
|----------|--------|-------------|--------|
| macOS, Linux | `curl -fsSL https://antigravity.google/cli/install.sh \| bash` | official | getting-started page, CLI tab; repo README |
| Windows (PowerShell) | `irm https://antigravity.google/cli/install.ps1 \| iex` | official, not run here | same |
| Windows (CMD) | `curl -fsSL https://antigravity.google/cli/install.cmd -o install.cmd && install.cmd && del install.cmd` | official, not run here | same |
| macOS, Linux | Homebrew cask `antigravity-cli` (community `homebrew-cask`). It downloads the same upstream archive from `storage.googleapis.com/antigravity-public/...` and turns off self-update. | not named in Google's docs | `Casks/a/antigravity-cli.rb` via `gh api` |

Registry candidates: an "Under Evaluation" entry for `agy` would hold:

- **Platform status**: macOS `evaluating` (1.5.26 installed); Windows and
  Linux `evaluating` (documented, not tested).
- **Version check**: `agy --version`.
- **Post-install config**: sign-in through the shared keyring, or
  `modelProvider: "gemini"` plus `GEMINI_API_KEY`.
- **Concurrency**: several sessions at once; each open conversation holds
  a `presence/<id>.lock`.
- **Dependencies**: none; it is one binary.
- **Invocation**: `agy`, or `agy -p` for headless runs.
- **Non-preferred method**: the Homebrew cask. A setup script should remove
  it, because it would shadow `~/.local/bin/agy` on PATH.

## 3. Install and test

| Item | Value |
|------|-------|
| Command run | `curl -fsSL https://antigravity.google/cli/install.sh \| bash` (verbatim from the source below) |
| Source | <https://antigravity.google/docs/getting-started/?tab=cli>, "macOS / Linux / Googlebook" tab, read with the chrome-devtools MCP on 2026-12-08 |
| Installer output | platform `darwin_arm64`; "Latest available version: 1.5.26"; "Download complete and checksum verified." |
| Test command | `agy --version` printed `1.5.26` |
| Binary | `~/.local/bin/agy`, 263,363,568 bytes, Mach-O 64-bit arm64 |
| Sign-in | None needed. Headless runs authenticated silently. The docs say Antigravity "uses a unified authentication layer" across App, CLI and IDE, and the Antigravity App is installed here; that the CLI reused the App's sign-in is inferred. Which account was used is not recorded here. |

## 4. Throwaway sessions

All three ran headless (`agy -p` or `--input-format stream-json`) in the
scratch project `.scratch/session-7141-17agy/agy-play/`. The permission mode
was the default `request-review`; `--dangerously-skip-permissions` was not
used.

| Label | How | Prompts (synthetic) | Result |
|-------|-----|---------------------|--------|
| S1 | `agy -p ... --output-format stream-json` | "Create a file named hello.py that prints hello world. Then list the files in this directory." | `write_file`, then `run_command ls -la`; two transient `HTTP 503` "No capacity available" errors, each recorded as a step |
| S2 | one process, three turns over stdin (`--input-format stream-json`) | "Run python3 hello.py and show me the output."; "Read the file missing_notes.txt in this directory and summarize it in one sentence."; "Run the shell command \`ls does_not_exist_dir\` and tell me the exit code." | the `read_file` tool fails (`file does not exist`); `ls` exits 1 |
| S3 | `agy -p ... --conversation <S1 id> --output-format json` | "Edit hello.py so it also prints goodbye on a second line." | resumes S1: `edit_file`, then `read_file` |

The result is two conversations: S1+S3 with 15 steps over two turns, and S2
with 14 steps over three turns. Model: `gemini-4-hydrogen-high` (the
default; no `--model` given).

## 5. Files written or changed

The CLI data root did not exist before the install. A before/after listing
covered `~/.gemini`, `~/.cache/antigravity`, `~/.local/bin` and the shell
profiles; a targeted check of `~/Library` subfolders, `~/.config`,
`~/.local/share` and the temp directories found nothing else. Paths are
relative to `~/.gemini/antigravity-cli/` unless they start with `~`.

| Path | Format | What it holds |
|------|--------|---------------|
| `conversations/<cascade-id>.db` | SQLite, WAL, `user_version` 1 | Full trajectory (section 6.1). No `-wal` or `-shm` sidecars remained after a clean exit. |
| `brain/<cascade-id>/.system_generated/logs/transcript.jsonl` | JSONL | One line per step, tool arguments as strings (6.3) |
| `brain/<cascade-id>/.system_generated/logs/transcript_full.jsonl` | JSONL | Same lines, tool arguments with their JSON types (6.3) |
| `brain/<cascade-id>/.system_generated/logs/chunks/{transcript,transcript_full}/00000000.jsonl` | JSONL | Byte-identical copies of the two files above (SHA-256 equal, 2 of 2 conversations) |
| `brain/<cascade-id>/.system_generated/steps/<step-index>/output.txt` | text | Tool output, for example "Created file." or "Command exited with code 0." followed by the output. Present for 6 of 8 `GENERIC` steps (`write_file`, `run_command`, `edit_file`); absent for both `read_file` steps |
| `brain/<cascade-id>/.system_generated/messages/<uuid>.json`, `read.json`, `undelivered/` | JSON | System message to the agent: `id`, `sender`, `recipient`, `priority`, `timestamp`, `content`, `hideFromUser`; `read.json` maps message id to bool |
| `brain/<cascade-id>/scratch/`, `brain/<cascade-id>/.user_uploaded/` | directories | Empty here |
| `conversation_summaries.db` | SQLite, `user_version` 3 | Cross-surface summary index (6.4) |
| `jetbox_summaries_proto.pb` | plain protobuf | Summary map for CLI conversations (6.4) |
| `cache/last_conversations.json` | JSON | Object: workspace path -> last conversation id |
| `cache/conversation_metadata.json` | JSON | `conversations.<uuid>.{summary.{ID, Title, Preview, NumSteps, Loaded, UpdatedAt, WorkspaceURIs[], AppDataDir, ProjectID, AgentName, GroupID, Internal, Cloud, CloudProject.{ID, Name}, PermissionPreset, AgentMode}, is_internal, last_modified_time}`. Here it held only the two App conversations. |
| `cache/onboarding.json` | JSON | `consumerOnboardingComplete`, `enterpriseOnboardingComplete`, `onboardingComplete` (bool) |
| `cache/default_project_id.txt` | text | `default-cli-project` |
| `jetski_state.pbtxt` | protobuf text format | fields `post_onboarding`, `completed_steps`, `installation_uuid`, `migrations { key value }` |
| `installation_id` | text | One UUID |
| `log/cli-<YYYYMMDD_HHMMSS>.log`, `cli.log` (symlink to the newest) | glog text (`I1208 10:13:36.594885 96 file.go:line] ...`) | One log per process. No prompt or response text was found in the logs; they do contain conversation and trajectory ids. |
| `presence/<cascade-id>.lock` | empty file | One per conversation opened; left after exit |
| `updater/update.lock`, `updater/update_status.json`, `last_check.timestamp` | lock, JSON (`success`, `message`), empty marker | Self-updater state |
| `bin/agentapi` | shell script | `exec "~/.local/bin/agy" agentapi "$@"`, the CLI's counterpart of the App's `bin/agentapi` |
| `mcp/<server>/<tool>.json`, `mcp/<server>/instructions.md` | JSON, Markdown | Cached tool schemas for bundled MCP servers (`chrome-devtools-mcp`, `github-mcp-server`, `firebase-mcp-server`, `genkit-mcp-server`, `cloudrun`, `gmp-code-assist`, `sequential-thinking`) |
| `builtin/`, `plugin_data/` | files | Bundled plugins and skills, with `.manifest` and `.checksum` |
| `crashes/`, `daemon/`, `persistent_terminals/` | directories | Empty here |
| `~/.gemini/config/config.json` | JSON | **Shared** with the App. Changed from 134 to 534 bytes; keys now `plugins.<name>.enabled` (7 plugins) and `userSettings.{browserJsExecutionPolicy, themeMode}` |
| `~/.gemini/config/projects/default-cli-project.json` | JSON | `id`, `name` |
| `~/.gemini/sandbox/profiles/` | directory | Empty here |
| `~/.cache/antigravity/staging/` | directory | Installer staging; empty after install |
| `~/.local/bin/agy` | binary | The CLI |
| `settings.json` | (not created) | The log says "failed to read cli settings: open .../settings.json: no such file or directory"; the file appears only once a setting is saved (inferred) |

The App store `~/.gemini/antigravity/` and the IDE copies were not changed.

Per-OS locations:

| OS | Binary | Data root | Confidence |
|----|--------|-----------|------------|
| macOS | `~/.local/bin/agy` | `~/.gemini/antigravity-cli/` | verified |
| Linux | `~/.local/bin/agy` | `~/.gemini/antigravity-cli/` | documented (binary, settings path); data root inferred |
| Windows | `C:\Users\<username>\AppData\Local\agy\bin` | `%USERPROFILE%\.gemini\antigravity-cli\` | documented (binary); data root inferred, no Windows path found in the CLI docs |

## 6. Format details

### 6.1 `conversations/<cascade-id>.db`

Header: `SQLite format 3`, file-format bytes 18 and 19 = 2 (WAL), page size
32,768, UTF-8, `user_version` 1, `application_id` 0. Sizes: 622,592 and
655,360 bytes. DDL, verbatim from `sqlite_master`:

```text
CREATE TABLE `trajectory_meta` (`trajectory_id` text,`cascade_id` text,`trajectory_type` integer,`source` integer,PRIMARY KEY (`trajectory_id`))
CREATE TABLE `steps` (`idx` integer,`step_type` integer NOT NULL DEFAULT 0,`status` integer NOT NULL DEFAULT 0,`has_subtrajectory` numeric NOT NULL DEFAULT false,`metadata` blob,`error_details` blob,`permissions` blob,`task_details` blob,`render_info` blob,`step_payload` blob,`step_format` integer NOT NULL DEFAULT 0,PRIMARY KEY (`idx`))
CREATE TABLE `gen_metadata` (`idx` integer,`data` blob,`size` integer NOT NULL DEFAULT 0,PRIMARY KEY (`idx`))
CREATE TABLE `executor_metadata` (`idx` integer,`data` blob,PRIMARY KEY (`idx`))
CREATE TABLE `parent_references` (`idx` integer,`data` blob,PRIMARY KEY (`idx`))
CREATE TABLE `trajectory_metadata_blob` (`id` text DEFAULT "main",`data` blob,PRIMARY KEY (`id`))
CREATE TABLE `battle_mode_infos` (`idx` integer,`data` blob,PRIMARY KEY (`idx`))
CREATE INDEX `idx_steps_status` ON `steps`(`status`)
CREATE INDEX `idx_steps_step_type` ON `steps`(`step_type`)
```

| Table | S1+S3 rows | S2 rows | Observations |
|-------|-----------|---------|--------------|
| `trajectory_meta` | 1 | 1 | `cascade_id` = file name (2 of 2); `trajectory_id` is a different UUID; `trajectory_type` 4; `source` **17** (7141-3 saw 1 in App `.pb` files) |
| `steps` | 15 | 14 | `idx` 0..n-1 with no gaps; `has_subtrajectory` 0; `step_format` 0; `permissions`, `task_details`, `render_info` always NULL; `error_details` non-NULL only on the failed tool step |
| `gen_metadata` | 6 | 7 | One row per model call (= the number of `PLANNER_RESPONSE` steps, 6 and 7); `size` always 0 |
| `executor_metadata` | 2 | 3 | One row per turn (2 and 3 turns) |
| `trajectory_metadata_blob` | 1 | 1 | `id` = `main` |
| `parent_references`, `battle_mode_infos` | 0 | 0 | Empty without subagents or "battle" mode |

Enum values seen in the plain columns, named from the matching
`transcript.jsonl` line (29 of 29 steps agree):

| `step_type` | Name | Count |
|-------------|------|-------|
| 14 | `USER_INPUT` | 5 |
| 15 | `PLANNER_RESPONSE` | 13 |
| 17 | `ERROR_MESSAGE` | 2 |
| 101 | `SYSTEM_MESSAGE` | 1 (after the resume) |
| 132 | `GENERIC` (tool execution and result) | 8 |

| `status` | Name | Count |
|----------|------|-------|
| 3 | `DONE` | 28 |
| 7 | `ERROR` | 1 |

### 6.2 Protobuf blobs (raw wire decoding, no schema)

The blobs are plain protobuf, not encrypted: every blob in both databases
parsed to the end. Field numbers below; names are inferred from values.

`steps.step_payload` (a whole step) and `steps.metadata`:

| Path | Wire type | Meaning | Evidence |
|------|-----------|---------|----------|
| `payload.1` | varint | step type | equals `steps.step_type`, 29 of 29 |
| `payload.4` | varint | status | equals `steps.status`, 29 of 29 |
| `payload.5` | message | step metadata | byte-identical to `steps.metadata`, 29 of 29 |
| `metadata.1.1`, `.1.2` | varint | created_at seconds, nanoseconds | `.1.1` equals `transcript.jsonl` `created_at`, 29 of 29 |
| `metadata.3` | varint | source: 2 `MODEL`, 4 `USER_EXPLICIT`, 5 `SYSTEM` | matches `source`, 29 of 29 |
| `metadata.6`, `.7`, `.8`, `.32` | message `{1: seconds, 2: nanos}` | further timestamps (names unknown) | 10 to 13 of 15 steps (S1+S3), 11 of 14 (S2) |
| `metadata.9` | message | per-model-call usage on `PLANNER_RESPONSE` steps: `.2` input tokens, `.3` output tokens, `.5` cache-read tokens (each equals the transcript value, 13 of 13), `.9` thinking tokens (equals the headless stream's `thinking_tokens` on the 2 steps checked), `.7` a response id string, `.1` and `.6` constants (1525, 24; meaning unknown) | probe output |
| `metadata.12`, `.20.1`, `.20.4`, `.35` | string | UUID-like ids (names unknown) | 29 of 29 |
| `metadata.26` (repeated `.1`) | message | an enum with a timestamp at `.1.2` (status history, inferred) | 33 entries in S1+S3, 29 in S2 |
| `payload.19`, `.20`, `.140`, `.31` | message | per-type payloads, matched by count in S2 (inferred): `19` on 3 steps = `USER_INPUT` count, `20` on 7 = `PLANNER_RESPONSE`, `140` on 4 = `GENERIC`; `31` on 1 step (unknown) | names unknown |

Other blobs:

| Blob | Notable paths |
|------|---------------|
| `gen_metadata.data` | `1.19` model id (`gemini-4-hydrogen`, 13 of 13); `1.21` display name (`Gemini 4 Hydrogen (High)`); `1.20` repeated string pairs (`.1` key, `.2` value), with keys including `model_enum`, `cascade_id`, `trajectory_id`, `root_cascade_id`, `request_id`, `trajectory_source`, `last_step_index`; `4` a UUID shared by every model call of one turn |
| `executor_metadata.data` | a large configuration message (`10.*`, `17.*`) and `18.1` with about 100 entries per row (flags, inferred) |
| `trajectory_metadata_blob.data` | `1.1`..`1.3` strings, `2.{1,2}` a timestamp, `3`, `6`, `7`, `18` strings, `15` bytes, `25` varint |
| `steps.error_details` | `2`, `3` strings (42 bytes) |

### 6.3 `transcript.jsonl` and `transcript_full.jsonl`

Both files have one line per step, the same count as the `steps` table:
15 of 15 and 14 of 14. Keys seen, with type and count over 29 lines:

```text
step_index         int     29   0-based, contiguous, equals steps.idx
source             string  29   MODEL 21 | USER_EXPLICIT 5 | SYSTEM 3
type               string  29   PLANNER_RESPONSE 13 | GENERIC 8 | USER_INPUT 5 | ERROR_MESSAGE 2 | SYSTEM_MESSAGE 1
status             string  29   DONE 28 | ERROR 1
created_at         string  29   RFC 3339, seconds precision, UTC "Z"
content            string  19   user text, reply text, tool result
error              string   3   ERROR_MESSAGE steps and the failed tool step
tool_calls         array    8   on PLANNER_RESPONSE: [{ name, args: { <PascalCase>: ..., toolSummary } }]
model              string  13   on every PLANNER_RESPONSE, e.g. "gemini-4-hydrogen-high"
input_tokens       int     13   on every PLANNER_RESPONSE
output_tokens      int     13
cache_read_tokens  int     13
```

Tool names seen: `write_file`, `run_command`, `edit_file`, `read_file`.
Argument keys seen: `Path`, `Content`, `Overwrite`, `CommandLine`,
`WaitMsBeforeAsync`, `Target`, `Replacement`, `toolSummary`. The two files
differ only in `tool_calls` (8 of 29 lines): `transcript.jsonl` turns
`Overwrite` (bool) and `WaitMsBeforeAsync` (int) into strings, while
`transcript_full.jsonl` keeps them as bool and int. No `thinking` key
appeared, though `metadata.9.9` records thinking tokens. The tool call
sits on the `PLANNER_RESPONSE` line; its result is the next line (`GENERIC`).

### 6.4 Summary stores

`conversation_summaries.db`, `user_version` 3, one table:

```text
CREATE TABLE `conversation_summaries` (`conversation_id` text,`title` text NOT NULL DEFAULT "",`preview` text NOT NULL DEFAULT "",`step_count` integer NOT NULL DEFAULT 0,`last_modified_time` datetime NOT NULL,`workspace_uris` text NOT NULL,`status` text NOT NULL DEFAULT "",`source` text NOT NULL DEFAULT "",`project_id` text NOT NULL DEFAULT "",`agent_name` text NOT NULL DEFAULT "",`parent_conversation_id` text NOT NULL DEFAULT "",`nesting_depth` integer NOT NULL DEFAULT 0,`battle_id` text NOT NULL DEFAULT "",`winning_conversation_id` text NOT NULL DEFAULT "",`not_fully_idle` numeric NOT NULL DEFAULT false,`killed` numeric NOT NULL DEFAULT false,`last_user_input_time` datetime NOT NULL,`last_user_input_step_index` integer NOT NULL DEFAULT -1,`app_data_dir` text NOT NULL DEFAULT "",`raw_summary` blob,`group_id` text NOT NULL DEFAULT "",PRIMARY KEY (`conversation_id`))
```

It held four rows. Two are this mission's conversations
(`app_data_dir` = `antigravity-cli`, `status` = `CASCADE_RUN_STATUS_IDLE`,
`step_count` 15 and 14, `last_user_input_step_index` 8 and 10, datetimes
like `2026-12-08 18:16:05.482528+00:00`). The other two are the
pre-existing App conversations (`app_data_dir` = `antigravity`; step counts
43 and 148, matching 7141-3's conversations B and A). The first CLI start
logged "ListConversations returning 2 summaries" and "summary store:
reconciliation complete, synced 2 records".

`jetbox_summaries_proto.pb` (plain protobuf) holds two entries, this
mission's conversations only. Its layout matches 7141-3's
`agyhub_summaries_proto.pb` (section 2.6): `1.1` id, `1.2.1` title, `1.2.2`
step count (15, 14), `1.2.3` / `1.2.7` / `1.2.10` timestamps, `1.2.4` UUID,
`1.2.5` status, `1.2.9` workspace, `1.2.17` workspace history. It adds
`1.2.16` = last user-input step index (8, 10), `1.2.15` (string), and
`1.2.22` and `1.2.28` (varint 4). The binary contains both file names,
`jetbox_summaries_proto.pb` and `agyhub_summaries_proto.pb`, and both
`jetski_state.pbtxt` and `antigravity_state.pbtxt` (`strings`).

### 6.5 Headless output (not on disk, useful for fixtures)

The `--output-format stream-json` events matched the documented shape
(<https://antigravity.google/docs/cli/headless.md>), in this order:

```text
init.{cwd, tools[60], permission_mode}
step_update.{conversation_id, step_index, state, step_type, tool_name,
  tool_info.{name, parameters, output, error.{type, message}},
  text_delta, duration_seconds,
  usage.{input_tokens, output_tokens, thinking_tokens, cache_read_tokens,
    total_tokens}}
result
```

Two observed values are missing from the docs' lists:

- `state` was `ERROR` once (the docs list `ACTIVE` and `DONE`); its tool
  error type was `TOOL_ERROR`.
- `step_type` was `error_message` twice (the docs list `user_input`,
  `agent_response`, `tool` and `checkpoint`).

## 7. Claims of 7141-3 confirmed or refuted

| # | 7141-3 claim (section) | Verdict | Evidence (this mission) |
|---|------------------------|---------|-------------------------|
| 1 | `agy` is a single compiled binary in `~/.local/bin` on macOS and Linux (2.1) | confirmed (macOS) | Mach-O arm64 at `~/.local/bin/agy`; Linux documented only |
| 2 | Windows binary in `C:\Users\<username>\AppData\Local\agy\bin` (2.1) | confirmed (documented) | Getting-started Windows tabs, re-read 2026-12-08; not run |
| 3 | CLI data root `~/.gemini/antigravity-cli/` (2.1) | confirmed | Section 5 |
| 4 | `settings.json` in the data root (2.1) | partly | Path confirmed by the CLI's log; the file is not created on first run |
| 5 | `cache/last_conversations.json` (2.1) | confirmed | Object mapping workspace path to conversation id |
| 6 | Conversations are `conversations/<id>.db` and `.pb` (2.1, agy-reader) | `.db` confirmed; `.pb` refuted for CLI 1.5.26 | Two `.db` files, no `.pb` written |
| 7 | "idle SQLite conversations"; originals move to `conversations_precompact/` (2.1) | confirmed (documented) | Docs re-read; string in the binary; directory absent (no compaction run) |
| 8 | `agentapi` is a sidecar interface, not an export tool (2.1) | consistent | The CLI writes `bin/agentapi` -> `agy agentapi`; not exercised |
| 9 | Whether the CLI writes `transcript.jsonl` is unknown (2.5) | resolved: yes | Both conversations, plus `transcript_full.jsonl` and chunk copies |
| 10 | Line schema `step_index, source, type, status, created_at, content, thinking, tool_calls, error` (2.5) | confirmed, extended | All seen except `thinking`; new keys `model`, `input_tokens`, `output_tokens`, `cache_read_tokens` |
| 11 | No model id or token counts in `transcript.jsonl` (2.5) | **refuted** for CLI 1.5.26 | `model` and three token counts on 13 of 13 `PLANNER_RESPONSE` lines, equal to the db values |
| 12 | No request ids, status history or sub-second times (2.5) | confirmed | Seconds only; the db holds nanoseconds and `metadata.26` |
| 13 | A lossy derivative: 139 of 148 steps (2.5) | **refuted** for these sessions | 29 of 29 steps present, ERROR steps included; changelog 1.2.4 and 1.5.22 fixed omitted ERROR and canceled steps |
| 14 | Stale `RUNNING` status in the file (2.5) | not reproduced | 29 of 29 statuses agree with the db; no mid-run snapshot taken |
| 15 | Tool-call arguments are all strings (2.5) | confirmed for `transcript.jsonl` | `transcript_full.jsonl` keeps bool and int |
| 16 | `created_at` RFC 3339, seconds, `Z` (2.5) | confirmed | 29 of 29, equal to `metadata.1.1` |
| 17 | Status values `DONE`, `RUNNING` (2.5) | extended | `ERROR` seen (db status 7) |
| 18 | Step-type map 14, 15, 17, 101, 132 (2.4) | confirmed | 29 of 29; but CLI tool steps are 132 `GENERIC`, not 21, 8 or 5 |
| 19 | `overview.txt` holds `USER_INPUT` and `PLANNER_RESPONSE` steps (2.2) | not written by the CLI | Absent; the string is not in the binary |
| 20 | `.db` is unencrypted SQLite (2.7, summary row 3) | confirmed | SQLite header; opened read-only |
| 21 | `user_version` 1 (2.7) | confirmed | 2 of 2 |
| 22 | Seven tables with the exact columns listed (2.7) | confirmed | Column for column; adds two indexes and the declared types (6.1) |
| 23 | `idx`, `step_type`, `status` are plain columns (2.7) | confirmed | 6.1 |
| 24 | `metadata` and `step_payload` are protobuf with the `.pb` step layout (2.7, inferred there) | confirmed | `payload.1`, `.4`, `.5` and `metadata.1.1`, `.3` checks, 29 of 29 (6.2) |
| 25 | WAL mode; read `.db`, `-wal`, `-shm` together (2.7) | confirmed (WAL) | Header bytes 18 and 19 = 2; sidecars absent after clean exit (checkpointed; changelog 1.1.26); not observed live |
| 26 | File name = cascade id; trajectory id differs (2.2, 2.4) | confirmed | `trajectory_meta.cascade_id` = file name, 2 of 2 |
| 27 | Generator metadata carries model ids at `3.1.19` and `3.1.20.2` (2.4) | confirmed, refined | `gen_metadata.data` `1.19` = model id; `1.20` is a list of key/value string pairs, one key `model_enum` |
| 28 | Trajectory type 4, source 1 (2.4) | type confirmed; source differs | CLI source = 17 |
| 29 | `.pb` + `.db` fork rule; descriptor-based decoding (2.7) | not tested | No fork or descriptors used (D7141-025) |
| 30 | RFI 7141-3-3: `.db` format and CLI `transcript.jsonl` unverified | answered | This note |

## 8. Implications for viewsesh

1. **Detect the CLI store by shape.** Look for `conversations/*.db` beside
   `brain/` with `conversation_summaries.db`, `jetbox_summaries_proto.pb`
   or `jetski_state.pbtxt`. The App store has `agyhub_summaries_proto.pb`
   and `antigravity_state.pbtxt` instead.
2. **Plaintext tier for v0.1.** Ingest `transcript_full.jsonl` (typed
   arguments) when it is present, otherwise `transcript.jsonl`. Do not
   ingest the `logs/chunks/**` copies as separate records: they are
   byte-identical, and per-file hashing (D7141-011) will see them as duplicates
   (D7141-007).
3. **SQLite tier.** The plain columns of `steps` and `trajectory_meta` give
   order, type, status and ids with no protobuf work. Raw wire decoding of
   `metadata` adds nanosecond timestamps, source and per-call usage (6.2)
   with no vendor schema (RFI 7141-3-2). Preserve every blob byte for
   byte, as D7141-025 requires for `.pb`. Open copies read-only, and copy any
   `-wal` and `-shm` with the `.db`.
4. **Summary rows are not sessions.** `conversation_summaries.db` and
   `cache/conversation_metadata.json` index conversations from other
   surfaces (`app_data_dir`). Build sessions only from conversations whose
   `.db` or transcript is in the dropped folder; keep summary rows as
   provenance metadata.
5. **Tool outputs can live in two places.** `steps/<n>/output.txt` holds
   the output of tool step `n` for some tools (not `read_file` here); the
   `GENERIC` line's `content` may hold less (not compared). Hash both.
6. **Fixture shapes.** Synthetic fixtures can be generated from this note
   with `node:sqlite`:

   - the DDL in 6.1;
   - `steps` rows whose `step_payload` sets fields 1, 4 and 5, and
     `metadata` with `1.{1,2}` and `3`;
   - one turn as `USER_INPUT` (14), then `PLANNER_RESPONSE` (15) with
     `tool_calls`, then `GENERIC` (132);
   - a failed tool step: status 7, an `error_details` blob with fields 2
     and 3, and a transcript line with `status` `ERROR` and `error`;
   - a transient API error: `ERROR_MESSAGE` (17), source `SYSTEM`;
   - a resumed turn: `USER_INPUT`, then `SYSTEM_MESSAGE` (101);
   - the matching `transcript.jsonl` and `transcript_full.jsonl` lines (6.3).

   The throwaway files themselves must not be committed: they contain this
   machine's absolute paths and account-linked ids, and their summary
   store holds App conversation metadata (D7141-010, D7141-014).
7. **Version drift.** The format changed in recent releases: SQLite became
   the CLI format in 1.0.4, ERROR steps were added to transcripts in 1.2.4,
   and `transcript_full.jsonl` appears by 1.5.22. An adapter should record
   the CLI version when it can find it. No version field was identified in
   the `.db` (unknown); the first process log contains the string `1.5.26`
   once.

## 9. Side effects on this machine

- The installer's `agy install` appended these four lines to `~/.zprofile`,
  `~/.bashrc`, `~/.bash_profile` and `~/.profile`: two blank lines,
  `# Added by Antigravity CLI installer`, and
  `export PATH="<home>/.local/bin:$PATH"`. `~/.local/bin` was already on
  PATH.
- `agy` rewrote the shared `~/.gemini/config/config.json` (134 to 534
  bytes, new keys in section 5; its earlier keys were not recorded), and
  added `projects/default-cli-project.json` and
  `~/.gemini/sandbox/profiles/`.
- The CLI's summary store copied metadata of the two App conversations
  (titles, previews, workspace URIs) into `~/.gemini/antigravity-cli/`.
- The sessions ran under whichever Google account the shared keyring holds
  (inferred: the App's sign-in) and used its quota. Two model calls hit
  `HTTP 503` capacity errors and were retried automatically.

## 10. Sources

Web (read in Chrome with the chrome-devtools MCP, 2026-12-08):

- <https://antigravity.google/docs/getting-started/?tab=cli> (install
  commands for all three platforms, `agy --version`)
- <https://antigravity.google/docs/install/?tab=cli> (Authenticate: unified
  sign-in, API key, installation flags)
- <https://antigravity.google/docs/cli/troubleshooting.md> (binary paths,
  keyring, updater files)
- <https://antigravity.google/docs/cli/conversations.md>
  (`agy conversations`, `conversations_precompact/`)
- <https://antigravity.google/docs/cli/headless.md> (headless mode,
  stream-json events)
- <https://antigravity.google/docs/cli/reference.md> (settings path)
- <https://antigravity.google/terms> (Additional Terms of Service)

GitHub API (`gh api`, 2026-12-08): `orgs/google-antigravity`;
`repos/google-antigravity/antigravity-cli` (metadata, README,
`CHANGELOG.md` entries 1.0.4, 1.0.16, 1.1.26, 1.2.2, 1.2.4, 1.5.15, 1.5.22,
1.5.26, security advisories); `repos/Homebrew/homebrew-cask`
`Casks/a/antigravity-cli.rb`.

Local: `install.sh` as downloaded on 2026-12-08; `agy --version`,
`agy --help`, `agy install --help`; `codesign -dv` and `strings` of
`~/.local/bin/agy`; copies of `~/.gemini/antigravity-cli/` and
`~/.gemini/config/` read with Python stdlib probes (`sqlite3` read-only and
immutable, a raw protobuf wire parser, JSON key walkers). The probes are in
the mission scratch directory (`.scratch/session-7141-17agy/probe-*.py`,
gitignored, not committed).
