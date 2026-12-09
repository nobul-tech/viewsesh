# Other harness transcript formats: Antigravity, Codex, Gemini CLI and more

**Intent**: **Purpose**: Tell the authors of RFC-0003 (ingest adapters) where
every AI coding harness other than Claude Code and Cursor keeps its session
transcripts on macOS, Windows and Linux, in what format, with what
per-message metadata, whether viewsesh can decode it without the vendor's
code, and which adapters belong in v0.1, v0.2 and later. **Scope**: Google
Antigravity (App, IDE and the `agy` CLI) in depth, then OpenAI Codex CLI,
Gemini CLI, Qwen Code, GitHub Copilot CLI, OpenCode, Cline and Roo Code,
Aider, Amp, Windsurf, Kiro, and in brief Goose, Zed and Continue. NOT Claude
Code (mission 7141-1). NOT the Cursor agent CLI (mission 7141-2). NOT the
app stack or tooling choices (mission 7141-4). **Audience**: Session
commander 7141 and the RFC-0003 authors; later, adapter implementers.

v1.2 (2026-12-09), a `Since` marker in section 3 (4305-5-errata-b, for
mission 7141-46-followups); v1.1 (2026-12-08), errata markers (7141-18);
v1.0 (2026-12-08), mission 7141-3-other-harness.

Every external claim cites a source and the date it was read (2026-12-08).
Claims from local files were made on copies of the files in a gitignored
scratch directory; nothing was written to the harnesses' own directories.
This document quotes no transcript content: it describes structure only
(field numbers, key names, counts, sizes). Local identifiers are replaced
by labels ("conversation A").

Confidence labels used below:

- **verified**: checked on this machine (macOS, arm64) or in the harness's
  own source code at the cited commit.
- **documented**: stated by the vendor's own documentation or README.
- **reported**: stated by a third party (blog, tool documentation); not
  confirmed here.
- **inferred**: follows from verified facts, not checked directly.
- **unknown**: no source found.

## 1. Summary

| # | Finding | Confidence |
|---|---------|------------|
| 1 | Antigravity legacy `conversations/*.pb` and `implicit/*.pb` files are **encrypted, not compressed**: AES-256-GCM, a 12-byte random nonce at the front, a 16-byte tag at the end, and a **fixed key that ships with Antigravity** (not per-install and not a user credential: the key published in the MIT-licensed `mjacobs/agy-reader` authenticated all four `.pb` files written on this machine). | verified |
| 2 | The decrypted plaintext is a plain protobuf `gemini_coder.Trajectory`. Without the vendor schema, raw wire decoding recovered: trajectory id, cascade id (= file name), trajectory type, source, every step with its type enum, status enum, source enum and creation timestamp, and per-model-call generator metadata with model identifiers. | verified |
| 3 | Current Antigravity (App 2.x and the `agy` CLI) stores each conversation as `conversations/<cascade-id>.db`: an **unencrypted SQLite** database (user_version 1, seven tables) whose rows hold protobuf blobs. (Since 2026-12-08: verified for Antigravity CLI 1.5.26 by mission 7141-17, which also found that the CLI writes no `.pb` file; see [7141-17](7141-17-agy-cli-format.md) section 7, rows 6 and 20-22.) | reported (agy-reader docs and source); no `.db` on this machine |
| 4 | Antigravity also writes a **plaintext** `brain/<cascade-id>/.system_generated/logs/transcript.jsonl`, documented to the agent itself in the language-server binary. It is a **lossy derivative**: 139 of 148 steps, seconds-only timestamps, no model or token data, and a stale status on 4 steps. (Since 2026-12-08: for Antigravity CLI 1.5.26, mission 7141-17 found no step dropped (29 of 29) and the model id and token counts on 13 of 13 `PLANNER_RESPONSE` lines; the App findings here stand. See [7141-17](7141-17-agy-cli-format.md) section 7, rows 11 and 13.) | verified |
| 5 | The "Antigravity CLI" is real: Google's `agy`, the documented successor of Gemini CLI for free and Google AI Pro/Ultra users since 2026-06-18. Its data lives in `~/.gemini/antigravity-cli/`. | documented |
| 6 | OpenAI Codex CLI writes one JSONL "rollout" per session under `$CODEX_HOME/sessions/YYYY/MM/DD/`, compresses rollouts older than 7 days to `.jsonl.zst`, and indexes them in `state_5.sqlite`. Rich metadata (cwd, git commit/branch/remote, CLI version, model, sandbox and approval policy, token usage). | verified in source; no rollouts on this machine |
| 7 | Gemini CLI and Qwen Code write per-session JSONL under `~/.gemini/tmp/<project>/chats/` and `~/.qwen/projects/<project>/chats/`. Gemini's JSONL is an append log with `$set`, `$patch` and `$rewindTo` records that must be replayed. | verified in source |
| 8 | OpenCode (largest by GitHub stars) moved to one SQLite database, `~/.local/share/opencode/opencode.db`, in v1.2.0; Cline v4 writes a versioned `messages.json` contract; Copilot CLI moved from `events.jsonl` to SQLite around May 2026. | verified in source (OpenCode, Cline); reported (Copilot) |
| 9 | Amp keeps threads on its servers only: no offline adapter is possible, only an importer for `amp threads export` output. | reported |
| 10 | Node v26 (installed here) ships `node:zlib` zstd and `node:sqlite`: Codex `.jsonl.zst` and every SQLite store above can be read with no native module. | verified |

Recommendation in one line: **v0.1** adds Codex CLI and an Antigravity
adapter that ingests the plaintext layers and preserves the encrypted or
SQLite originals byte-for-byte; **v0.2** decodes Antigravity `.db` and
`.pb` fully (key handling decided by the commander, section 8) and adds
Gemini CLI, Qwen Code, OpenCode and Cline; the rest come later (section 6).

## 2. Google Antigravity

### 2.1 What "Antigravity CLI" means

Antigravity now has three surfaces that share one agent core and one local
language-server daemon:

| Surface | Binary | Data root | Source |
|---------|--------|-----------|--------|
| Antigravity App 2.x (agent manager; observed v2.0.11 here) | `Antigravity.app`; bundled `language_server`; `agentapi` launcher | `~/.gemini/antigravity/` | verified (Info.plist `CFBundleShortVersionString` "2.0.11"; `~/.gemini/antigravity/bin/agentapi` execs `language_server agentapi`) |
| Antigravity IDE (VS Code fork; observed v2.1.1 here) | `Antigravity IDE.app` | `~/.gemini/antigravity/`; the pre-2.0 IDE store shares it per agy-reader; this machine also has `~/.gemini/antigravity-ide/` and `~/.gemini/antigravity-backup/` holding copies of an older conversation | verified (local listing); agy-reader `docs/surfaces.md`: "Antigravity 2.0 stores its conversations at ~/.gemini/antigravity in the same shape as the CLI ... (Sessions from the deprecated pre-2.0 IDE share the same store.)" |
| Antigravity CLI, `agy` | single compiled binary in `~/.local/bin` (macOS, Linux) or `C:\Users\<username>\AppData\Local\agy\bin` (Windows) | `~/.gemini/antigravity-cli/` (settings, `cache/last_conversations.json`, updater: documented; `conversations/<id>.db` and `.pb`: reported by agy-reader's README, "ls ~/.gemini/antigravity-cli/conversations/SESSION_ID.*") (Since 2026-12-08: mission 7141-17 found `.db` files and no `.pb` file written by CLI 1.5.26; see [7141-17](7141-17-agy-cli-format.md) section 7, row 6.) | documented: <https://antigravity.google/docs/cli/troubleshooting.md> ("The installation utility downloads the binary to `~/.local/bin` (or `C:\Users\<username>\AppData\Local\agy\bin`)"), <https://antigravity.google/docs/cli/reference/> ("every key you can set in ~/.gemini/antigravity-cli/settings.json"), <https://antigravity.google/docs/cli/commands/resume.md> ("**Location**: `~/.gemini/antigravity-cli/cache/last_conversations.json`") |

The Gemini CLI README states: "Free individual access and **Google AI Pro /
Ultra** (Google One) moved to [Antigravity CLI] on June 18, 2026"
(`google-gemini/gemini-cli` README, read via the GitHub API 2026-12-08). So
for most individual Gemini users, "Antigravity CLI" is now where their
sessions are.

The `agy conversations` subcommand lists, cleans and compacts saved
conversations; the docs call them "idle SQLite conversations" and say
compaction "moves the original into `conversations_precompact/` inside your
app data directory" (<https://antigravity.google/docs/cli/conversations.md>).
viewsesh should also scan `conversations_precompact/` for originals.

The `agentapi` subcommand is not an export tool: its handlers are
`newConversation`, `sendMessage` and `getConversationMetadata`, and the
binary's own help text says "Background sidecars can use the agentapi CLI
tool to programmatically interact with the system" (strings of the
`language_server` binary, verified).

### 2.2 Files on disk (verified on this machine, App 2.0.11 store)

| Path under the data root | Format | Encrypted | What it holds |
|--------------------------|--------|-----------|---------------|
| `conversations/<cascade-id>.pb` | AES-256-GCM over protobuf `gemini_coder.Trajectory` | yes, fixed key | Full trajectory (legacy format) |
| `conversations/<cascade-id>.db` (+ `-wal`, `-shm`) | SQLite, protobuf blobs | no | Full trajectory (current format; none here) |
| `implicit/<id>.pb` | AES-256-GCM over a small envelope (fields 1 and 5) | yes, fixed key | Background record with a workspace scope (agy-reader `docs/offline-export.md`: "For a background record in implicit/*.pb ... JSON includes its workspace scope") |
| `brain/<cascade-id>/.system_generated/logs/transcript.jsonl` | JSONL, one step per line | no | Plaintext derivative of the trajectory (section 2.5) |
| `brain/<cascade-id>/.system_generated/logs/overview.txt` | JSONL, same schema | no | Older/smaller derivative: only `USER_INPUT` and `PLANNER_RESPONSE` steps (17 of 43 step indexes in conversation B) |
| `brain/<cascade-id>/.system_generated/messages/<uuid>.json`, `read.json`, `cursor.json` | JSON | no | Inter-agent messages: `id`, `sender`, `recipient`, `priority`, `timestamp`, `content`, `hideFromUser`, `renderDetails.messageTitle`, `sourceMetadata.tool.{conversationId, stepIndex, toolCall.{id, name, originalName, argumentsJson, thinkingSignature}}`; `read.json` maps message ids to booleans; `cursor.json` holds `last_read_unix_nano` |
| `brain/<cascade-id>/.system_generated/tasks/task-<n>.log` | text | no | Background task output |
| `brain/<cascade-id>/<artifact>.md`, `.md.resolved`, `.md.resolved.<n>`, `.md.metadata.json` | Markdown + JSON | no | Agent artifacts (plans, notes) with versions; metadata keys `artifactType` (e.g. `ARTIFACT_TYPE_IMPLEMENTATION_PLAN`, `ARTIFACT_TYPE_OTHER`), `summary`, `updatedAt`, `requestFeedback` |
| `brain/<cascade-id>/uploaded_media_<epoch-ms>.img` | binary | unknown | User-uploaded media |
| `annotations/<cascade-id>.pbtxt` | protobuf text format | no | `last_user_view_time { seconds nanos }` |
| `agyhub_summaries_proto.pb` | plain protobuf | no | Map cascade-id -> summary (section 2.6) |
| `antigravity_state.pbtxt` | protobuf text format | no | Onboarding state, last selected model, migration flags (`migrate_convos_into_projects`, `migrate_retroactive_projects`), installation UUID |
| `html_artifacts/`, `knowledge/` | directories | n/a | Empty here |
| `~/.gemini/config/projects/<project-id>.json` | JSON | no | Project: `id`, `name`, `projectResources.resources[].{folderUri, gitFolder.{folderUri, defaultBranch}}`, `permissionGrants.allow[]`, `settings.{artifactReviewMode, autoExecutionPolicy, fileAccessPolicy, internetPolicy}` |
| `<app config dir>/User/globalStorage/state.vscdb` | SQLite (VS Code `ItemTable`) | no | Key `antigravityUnifiedStateSync.trajectorySummaries`: base64 protobuf map of conversation summaries. **Also holds `antigravityUnifiedStateSync.oauthToken`: viewsesh must never ingest this file wholesale.** |

The `.pb` file name, the `brain/` directory name and the `annotations/`
file name are the same UUID: the **cascade id**. Inside the decrypted
trajectory, top-level field 6 equals the file name and field 1 is a
different UUID (the trajectory id) (verified on both conversations). A
2026-05-23 gist says the `.pb` "filename matches the trajectory id, not the
cascade id" (<https://gist.github.com/Sharma-IT/ac15e3bba78e3604042301ffa34c12e8>);
that did not hold here, so viewsesh should key on the decrypted field 6, not
on the file name.

Per-OS locations:

| OS | Data root (App, IDE) | CLI data root | App config dir | Confidence |
|----|----------------------|---------------|----------------|------------|
| macOS | `~/.gemini/antigravity/` | `~/.gemini/antigravity-cli/` | `~/Library/Application Support/Antigravity/` (and `Antigravity IDE/`) | verified (App, IDE); documented (CLI) |
| Linux | `~/.gemini/antigravity/` | `~/.gemini/antigravity-cli/` | `~/.config/Antigravity/` | reported (agy-reader runs on Linux; `docs/surfaces.md`: "The IDE daemon logs its ephemeral HTTP port to ~/.config/Antigravity/logs/language_server.log") |
| Windows | `%USERPROFILE%\.gemini\antigravity\` | `%USERPROFILE%\.gemini\antigravity-cli\` | `%APPDATA%\Antigravity\` | inferred (home-relative `.gemini` paths; a Windows user reports a `brain` folder "in my user directory", <https://discuss.ai.google.dev/t/how-can-we-read-conversations-that-we-ve-had-with-our-antigravity-assistants-from-other-programs/134342>) |

Third-party hosts embed the CLI's store elsewhere: T3 Code runs
`antigravity acp --gemini-dir ~/.t3/userdata/providers/antigravity/<hash>
--app-data-dir antigravity-acp` with conversations in
`antigravity-acp/conversations/` (agy-reader `docs/surfaces.md`). A
folder-drop adapter should therefore detect the store by its shape
(`conversations/*.db|*.pb` next to `brain/`), not by a fixed path.

### 2.3 The `.pb` files: encrypted, and how (objective 1)

Evidence, all on copies of the local files:

| Test | Result | Reading |
|------|--------|---------|
| Shannon entropy | 7.9995 and 7.9999 bits/byte (conversations, 382,381 and 1,469,879 bytes); 7.52 for the 410-byte implicit file (the maximum a 410-byte sample can show is about 7.5) | indistinguishable from random |
| Chi-square of byte counts against uniform (255 degrees of freedom, expected 255 +/- 23) | 272.8 and 276.1 (Erratum v1.1: the 1,469,879-byte file measures 261.2; 276.1 belongs to the 382,342-byte older copy in `antigravity-ide/`; see Verification row 4.) | uniform |
| Magic bytes (gzip, zstd, xz, lz4, snappy framed, SQLite) | none | not a known container |
| zlib raw / zlib / gzip inflate | all fail | not deflate |
| Raw protobuf parse of the file as-is | fails (invalid wire type within bytes) | not plain protobuf |
| Two copies of the same conversation written at different times (`antigravity/` vs the older `antigravity-ide/` copy) | common prefix 0 bytes, common suffix 0, equal positions 0.370% (random: 0.391%) | a fresh random nonce per write; a compressor would share a prefix |
| File size modulo 16 | 13 and 6 (Erratum v1.1: the 1,469,879-byte file gives 7; 6 belongs to the 382,342-byte older copy in `antigravity-ide/`; see Verification row 4.) | a stream or AEAD mode, not CBC |
| AES-128-CTR, IV = first 16 bytes, with the example key published by `arashz/antigravity_decryptor` | does not parse | that tool's scheme or key does not apply to these files |
| **AES-256-GCM, nonce = first 12 bytes, tag = last 16 bytes, key = `internal/completeness/legacy_key.bin` from `mjacobs/agy-reader` (commit 45e79272, 2026-12-06)** | **all four files authenticate**; plaintext = ciphertext - 28 bytes; plaintext parses as protobuf | **the scheme**; GCM authentication rules out a lucky parse |

The agy-reader source describes the key: "legacyKey is the fixed format key
distributed in agy, not a user credential" and names the profile
`legacy-aes256gcm-v1-agy-1.4.4-337dcde66844`
(<https://github.com/mjacobs/agy-reader>, `internal/completeness/legacy.go`,
read via the GitHub API). That a key published by a third party opened
files written on this machine shows the key is not per-install.

The older public claim (`arashz/antigravity_decryptor`, last commit
2025-12-19): "Algorithm: AES-128-CTR (Counter Mode) ... Nonce/IV: First 16
bytes of encrypted file", key from the macOS Keychain item "Antigravity
Safe Storage" (<https://github.com/arashz/antigravity_decryptor>). It is
**falsified for the files on this machine**; it may describe an earlier
IDE release (unknown). Its README says "provided as-is for educational and
personal use" while the GitHub API reports an MIT license: conflicting.

The language-server binary itself has a `FlagEncryptStorage` string and
uses OS keyrings only for OAuth tokens (`codeassistclient.KeyringTokenStorage`)
(strings of the binary, verified). The Antigravity CLI docs confirm the
keyring holds "session tokens", not conversation keys
(<https://antigravity.google/docs/cli/troubleshooting.md>).

### 2.4 Structure recovered from the decrypted `.pb` (no vendor schema)

Raw wire decoding (a 60-line Python stdlib decoder; field numbers only)
of conversation A (148 steps) and B (43 steps):

| Path | Wire type | Meaning | Evidence |
|------|-----------|---------|----------|
| `1` | string | trajectory id (UUID, not the file name) | verified |
| `2` (repeated) | message | **steps**, in order; index = `step_index` | B's count (43) matches its summary field `1.2.2`; A's step indexes match transcript.jsonl |
| `3` (repeated) | message | generator metadata (68 entries in A; one per model call, inferred) | carries model identifiers (below) |
| `4` | varint | trajectory type (4 in both) | name unknown |
| `6` | string | **cascade id** = file name | verified |
| `7` | message | trajectory metadata | unknown detail |
| `8` | varint | source (1 in both) | name unknown |
| `9` (repeated) | message | executor metadata | matches the SQLite table `executor_metadata` (section 2.7) |
| `step.1` | varint | **step type** enum | mapping below |
| `step.4` | varint | **status** enum (3 = `DONE`) | verified |
| `step.5` | message | step metadata | |
| `step.5.1.1` | varint | **created_at**, Unix seconds | equals `created_at` in transcript.jsonl for 139/139 steps |
| `step.5.3` | varint | **source** enum: 2 = `MODEL`, 4 = `USER_EXPLICIT`, 5 = `SYSTEM` | verified against transcript.jsonl |
| `step.5.6`, `5.7`, `5.8`, `5.22`, `5.32` | message | further timestamps (Unix seconds in field 1) | names unknown |
| `step.5.12`, `step.5.20.1`, `step.5.20.4` | string | UUIDs (purpose inferred: execution or request ids) | names unknown |
| `step.5.26` (repeated) | message | an enum in `.1.1` with a timestamp in `.1.2.1` (likely a status history; inferred) | 346 timestamps in A |
| `step.10`, `13`, `14`, `15`, `19`, `20`, ... | message | per-step-type payloads (likely a oneof; inferred): user text, planner text, tool calls, command output, file views | free-text leaves at these paths |
| `3.1.19` | string | model id, e.g. `gemini-3-flash-...` | verified |
| `3.1.20.2` | string | model enum name, e.g. `MODEL_PLACEHOLDER_M20` | verified |
| `3.1.4.*`, `3.1.17.2.*` | varint | per-call counters with many distinct values (likely token counts) | names unknown |

Step-type enum values, mapped by aligning the 139 steps present in both
the `.pb` and transcript.jsonl (every number mapped to exactly one name):

| Number | Name | Number | Name |
|--------|------|--------|------|
| 5 | CODE_ACTION | 17 | ERROR_MESSAGE |
| 7 | GREP_SEARCH | 21 | RUN_COMMAND |
| 8 | VIEW_FILE | 33 | SEARCH_WEB |
| 9 | LIST_DIRECTORY | 98 | CONVERSATION_HISTORY |
| 14 | USER_INPUT | 101 | SYSTEM_MESSAGE |
| 15 | PLANNER_RESPONSE | 132 | GENERIC |

The binary defines 116 `CORTEX_STEP_TYPE_*` names (verified from strings);
the other numbers need the vendor descriptor or more aligned samples.

### 2.5 `transcript.jsonl`: plaintext, but a lossy derivative

The language-server binary tells its own agent: "Each conversation
directory contains a `transcript.jsonl` file, which provides a full,
chronological transcript of the conversation." and "Each line in the
`transcript.jsonl` represents one action taken by a user or model."
(strings, verified). Schema of one line (verified, 139 lines):

```text
step_index   int      0-based; matches .pb step order
source       string   MODEL | USER_EXPLICIT | SYSTEM
type         string   PLANNER_RESPONSE | VIEW_FILE | RUN_COMMAND | USER_INPUT | CODE_ACTION |
                      SYSTEM_MESSAGE | LIST_DIRECTORY | GENERIC | SEARCH_WEB | GREP_SEARCH |
                      ERROR_MESSAGE | CONVERSATION_HISTORY  (seen here)
status       string   DONE | RUNNING (seen here)
created_at   string   RFC 3339, seconds precision, UTC "Z"
content      string   optional (user text, reply text, tool output)
thinking     string   optional (model reasoning)
tool_calls   array    optional: { name, args: { <PascalCase arg>: string, toolAction, toolSummary } }
error        string   optional (ERROR_MESSAGE)
```

What it loses against the `.pb` (verified on conversation A): 9 of 148
steps are absent; 4 steps say `RUNNING` where the `.pb` says `DONE` (the
file is a snapshot, not kept current); no model id, token counts, request
ids, status history or sub-second times; tool-call arguments are all
strings. (Since 2026-12-08: for Antigravity CLI 1.5.26, mission 7141-17
found no step absent (29 of 29) and the model id and token counts on 13 of
13 `PLANNER_RESPONSE` lines; the App findings above stand. See
[7141-17](7141-17-agy-cli-format.md) section 7, rows 11 and 13.) It exists
only for the newer conversation here; the older one has only
`overview.txt`. A gist confirms the path and the `USER_INPUT` /
`PLANNER_RESPONSE` filtering
(<https://gist.github.com/Sharma-IT/ac15e3bba78e3604042301ffa34c12e8>).
Whether the `agy` CLI writes it too is **unknown** (no CLI data here).
(Since 2026-12-08: CLI 1.5.26 writes it, and a new `transcript_full.jsonl`;
see [7141-17](7141-17-agy-cli-format.md) section 7, row 9.)

### 2.6 Summaries index (`agyhub_summaries_proto.pb`), plain protobuf

Field map (verified; names inferred from values):

| Field | Meaning |
|-------|---------|
| `1` | map entry |
| `1.1` | cascade id |
| `1.2.1` | title |
| `1.2.2` | step count (one entry holds 43, conversation B's step count; the other entry was not checked) |
| `1.2.3` | last-modified timestamp `{1: seconds, 2: nanos}` |
| `1.2.4` | a further UUID |
| `1.2.5` | status |
| `1.2.7` | created timestamp |
| `1.2.9` | workspace (`.1`, `.2` `file://` URIs; `.3.1` git `owner/repo`; `.3.2` git remote `https://` URL; `.4` branch) |
| `1.2.10` | last user-input timestamp |
| `1.2.17` | workspace history with a further UUID pair |

The same summaries appear base64-encoded in `state.vscdb` under
`antigravityUnifiedStateSync.trajectorySummaries`.

### 2.7 Current format: `conversations/<cascade-id>.db` (reported)

From `mjacobs/agy-reader` (MIT, 21 stars, sole maintainer, last push
2026-12-06), `internal/completeness/sqlite.go` and `docs/completeness.md`:
SQLite `user_version=1`, seven tables with exact columns:

```text
trajectory_meta          (trajectory_id, cascade_id, trajectory_type, source)
steps                    (idx, step_type, status, has_subtrajectory, metadata, error_details,
                          permissions, task_details, render_info, step_payload, step_format)
gen_metadata             (idx, data, size)
executor_metadata        (idx, data)
parent_references        (idx, data)
trajectory_metadata_blob (id, data)
battle_mode_infos        (idx, data)
```

`steps.step_type`, `status` and `idx` are plain columns, so step order,
type and status are readable with no protobuf schema; `metadata` and
`step_payload` are protobuf blobs with the same layout as `.pb` steps
(inferred from the shared `gemini_coder.Trajectory` message). (Since
2026-12-08: mission 7141-17 verified this format on Antigravity CLI 1.5.26:
`user_version` 1, the seven tables column for column, and the `.pb` step
layout of `metadata` and `step_payload`; the CLI wrote no `.pb` file. See
[7141-17](7141-17-agy-cli-format.md) section 7, rows 6 and 20-24.) The README:
"Antigravity saves each conversation as protobuf inside a SQLite .db file
(or, for older sessions, an encrypted .pb file) under ~/.gemini/". WAL
mode: read the `.db`, `-wal` and `-shm` together, read-only ("Keep the .db,
-wal, and -shm files together when reading an active session",
`docs/offline-export.md`). When both `<id>.pb` and `<id>.db` exist (a fork),
the `.db` is the later, complete history (agy-reader `CHANGELOG.md`).
agy-reader decodes the blobs with a descriptor set "extracted from" a
named agy release and binary hash (`internal/completeness/schema.go`,
embedded `schema.pb.gz`).

### 2.8 Public tools and reverse-engineering work

| Project | Approach | License, activity | Use for viewsesh |
|---------|----------|-------------------|------------------|
| `mjacobs/agy-reader` (Go) | Offline: SQLite `.db` and AES-256-GCM `.pb` with an embedded fixed key and vendor-derived descriptors; live: language-server RPC; writes `<uuid>.trajectory.json` sidecars with a published JSON Schema | MIT; 21 stars; sole maintainer; pushed 2026-12-06 | Best reference; candidate optional external converter (yellow flags: sole maintainer, low adoption; needs `/tool-eval` before recommending) |
| `neo1027144-creator/antigravity-history` (Python, `aghistory`) | Live RPC to the running language server only ("Does Antigravity need to be running? Yes."); Windows-first, macOS "Untested" | Apache-2.0; 45 stars; pushed 2026-05-04 | Reference for the RPC route only |
| `arashz/antigravity_decryptor` (Python) | AES-128-CTR with a per-user Keychain key | MIT per GitHub (README says "educational and personal use"); 10 stars; last commit 2025-12-19 | Do not use: falsified here |
| Gist `Sharma-IT/...` | Filter `transcript.jsonl` | n/a | Confirms the plaintext route |
| `yunfenghello/antigravity-history` (Open VSX extension) | Browse and export inside the IDE | not evaluated | none |

Sources: the repositories' READMEs (read in Chrome) and `gh api repos/<r>`
for stars, license and last push (2026-12-08).

## 3. OpenAI Codex CLI

Source: `openai/codex` at commit `0078bdfe` (2026-12-08), read via the GitHub
API: `codex-rs/rollout/src/lib.rs` (`SESSIONS_SUBDIR = "sessions"`,
`ARCHIVED_SESSIONS_SUBDIR = "archived_sessions"`),
`codex-rs/rollout/src/recorder.rs`, `codex-rs/rollout/src/compression.rs`,
`codex-rs/history/src/lib.rs`, `codex-rs/protocol/src/protocol.rs`.

- **Location** (all OS):
  `${CODEX_HOME:-~/.codex}/sessions/<YYYY>/<MM>/<DD>/rollout-<timestamp>-<thread-id>.jsonl`
  (recorder builds the date path from local time); a revert produces
  `rollout-<timestamp>-<conversation_id>_<rollout_id>.jsonl`; archived
  sessions in `archived_sessions/` (flat). Windows: `%USERPROFILE%\.codex\`
  ("The layout is the same on macOS, Linux and Windows", reported,
  <https://groundedby.com/agents/codex>).
- **Compression**: a background worker compresses cold rollouts in place to
  `.jsonl.zst` (`COMPRESSED_SUFFIX = ".zst"`; `MIN_ROLLOUT_AGE` = 7 days).
- **Line shape**: `RolloutLine { timestamp, ordinal?, ...RolloutItem }` with
  the item flattened; `RolloutItem` variants: `SessionMeta`,
  `DynamicToolsUpdated`, `ResponseItem`, `InterAgentCommunication`,
  `InterAgentCommunicationMetadata`, `Compacted`, `TurnContext`,
  `TokenUsageRecord`, `WorldState`, `SecurityRiskScore`,
  `RetainedContext`, `EventMsg`, `RealtimeItem`. Third-party description of
  the serialized form: "Each line is a record with a type and a payload"
  (`session_meta`, `turn_context`, `response_item`, `event_msg`; reported).
  The source warns "JSONL readers must use codex_rollout's canonical parser
  so nested decimal values survive the flattened envelope": viewsesh must
  keep the raw line bytes and parse numbers losslessly.
- **Metadata**: per line `timestamp`; `SessionMeta`: `session_id`, `id`,
  `forked_from_id`, `parent_thread_id`, `timestamp`, `cwd`, `originator`,
  `cli_version`, `source`, `agent_nickname`, `agent_role`, `agent_path`,
  `model_provider`, `base_instructions`, `memory_mode`, `history_mode`,
  plus `git` (`GitInfo`) and `creator_user_id` / `creator_account_id`;
  `TurnContext`: `turn_id`, `cwd`, `approval_policy`, `permission_profile`,
  `model`, `effort`, `collaboration_mode`; token usage records.
  (Since 2026-12-09: mission 7141-41-fixtures built the Codex fixtures from
  `openai/codex` commit `4355728b`, 47 commits after `0078bdfe`; see
  [rollout.ts](../../fixtures/synthetic/generators/codex/rollout.ts).
  Mission 4305-5-errata-b compared the two commits with `gh api`: the 13
  `RolloutItem` variants and the field names of `RolloutLine`,
  `SessionMeta` and `TurnContextItem` are the same. At both, `SessionMeta`
  also declares `account_scoped`, `attached_thread`,
  `forked_from_ordinal_exclusive`, `runtime_workspace_roots`,
  `thread_source`, `dynamic_tools`, `selected_capability_roots`,
  `history_base`, `subagent_history_start_ordinal`, `multi_agent_version`
  and `context_window`, and `TurnContextItem` has ten fields more than the
  `TurnContext` list above.)
- **Index**: `state_5.sqlite` table `threads` with `id`, `rollout_path`,
  `created_at(_ms)`, `updated_at(_ms)`, `source`, `model_provider`, `model`,
  `reasoning_effort`, `cwd`, `title`, `sandbox_policy`, `approval_mode`,
  `tokens_used`, `git_sha`, `git_branch`, `git_origin_url`, `cli_version`,
  `first_user_message`, `agent_nickname`, `agent_role`, `archived(_at)`,
  `preview`, and `thread_spawn_edges (parent_thread_id, child_thread_id)`
  (verified on a copy; 0 rows here). `logs_2.sqlite` holds tracing logs
  (`ts`, `ts_nanos`, `level`, `target`, `thread_id`, `process_uuid`),
  useful as telemetry but not a transcript. `sqlite/codex-dev.db` holds
  desktop-app automations and inbox items. **Never read `auth.json`.**
- **Local state**: this machine has `~/.codex` but no `sessions/` and no
  `history.jsonl`: Codex was installed (May 2026) but never run a session.

## 4. Gemini CLI and Qwen Code

**Gemini CLI** (`google-gemini/gemini-cli`, Apache-2.0, 109.8k stars;
`packages/core/src/services/chatRecordingTypes.ts`, read via the GitHub
API): files start with `SESSION_FILE_PREFIX = 'session-'`; the loader
comment says "Loads a ConversationRecord from a JSONL session file". The
file is an **append log**: message records, `$patch` records (update
messages or tool-call results, remove or reorder ids), `$set` metadata
records, and `$rewindTo` markers. Metadata: session `sessionId`,
`projectHash`, `startTime`, `lastUpdated`, `summary`, `kind`
(`main` | `subagent`), `directories`; message `id`, `timestamp`, `type`
(`user` | `gemini` | `info` | `error` | `warning`), `toolCalls[]`
(`id`, `name`, `args`, `result`, `status`, `timestamp`, `agentId`),
`thoughts[]` with timestamps, `tokens` (`input`, `output`, `cached`,
`thoughts`, `tool`, `total`), `model`. Location:
`~/.gemini/tmp/<project-id>/chats/` (`TMP_DIR_NAME = 'tmp'` under
`~/.gemini`, `packages/core/src/config/storage.ts`); Windows
`C:\Users\<user>\.gemini\tmp\<project-id>\chats\`; `GEMINI_CLI_HOME`
moves it; retention 30 days by default; older versions used a path hash
for the project id and single JSON files (reported,
<https://groundedby.com/agents/gemini-cli>, "as of October 2026 (v0.66.0)").
Note that `~/.gemini/` is shared with Antigravity: an adapter must not
mistake one for the other.

**Qwen Code** (`QwenLM/qwen-code`, Apache-2.0, 31.2k stars; a Gemini CLI
fork): `packages/core/src/services/chatRecordingService.ts` writes
`<projectDir>/chats/<sessionId>.jsonl`, and `storage.ts` defines
`getProjectDir()` as `<runtime base>/projects/<sanitized cwd>` (default
runtime base `~/.qwen`; `QWEN_RUNTIME_DIR` overrides). (The code comment
"~/.qwen/tmp/<project_id>/chats/" is stale.) Records are a tree:
`uuid`, `parentUuid`, `sessionId`, `timestamp`, `type`
(`user` | `assistant` | `tool_result` | `system`), `cwd`, `version`,
`gitBranch`, `model`, `usageMetadata`. This is close to the Claude Code
shape, so the Claude Code adapter's tree logic can be reused.

## 5. Other harnesses

| Harness | Location (macOS / Linux / Windows) | Format | Per-message metadata | Decodable offline | Source |
|---------|------------------------------------|--------|----------------------|-------------------|--------|
| GitHub Copilot CLI | `~/.copilot/session-state/<id>/events.jsonl` + `workspace.yaml` (older); `~/.copilot/session-store.db`, `~/.copilot/data.db` (newer); `COPILOT_HOME` moves it; same under `%USERPROFILE%` on Windows (inferred) | JSONL events (schema "not documented"); SQLite since about May 2026 | turns with user/assistant text; per-request usage rows (model, input/output/cache/reasoning tokens, `created_at`) in builds from about July 2026 | yes, undocumented | reported: <https://groundedby.com/agents/github-copilot-cli>, <https://tokenuse.app/docs/development/tools/copilot/> ("The Copilot CLI stopped writing events.jsonl around May 2026") |
| OpenCode | `~/.local/share/opencode/opencode.db` on all OS (Windows: `%USERPROFILE%\.local\share\opencode\`); `OPENCODE_DB`; before v1.2.0 JSON under `storage/` | SQLite (drizzle): session table (title, version, model JSON, `tokens_input/output/reasoning/cache_read/cache_write`, times, parent and fork ids), message table (`type`, `seq`, `data` JSON), part table (`ordinal`, `type`, `call_id`, `data` JSON) | yes | yes | verified: `anomalyco/opencode` `packages/core/src/session/sql.ts`; reported paths: <https://groundedby.com/agents/opencode> |
| Cline (v4, CLI) | `~/.cline/data/sessions/<id>/<id>.messages.json`, index `~/.cline/data/db/sessions.db`; `CLINE_DATA_DIR` | versioned JSON contract v1, Anthropic-native blocks (`text`, `thinking`, `tool_use`, `tool_result`) | `id`, `role`, `ts` (epoch ms), `modelInfo {id, provider, family}`, `metrics {inputTokens, outputTokens, cacheReadTokens, cacheWriteTokens, cost}` | yes, documented contract | verified: `cline/cline` `sdk/packages/core/docs/messages-contract-v1.md` |
| Cline (before v4), Roo Code | VS Code globalStorage `saoudrizwan.claude-dev/tasks/<taskId>/` or `RooVeterinaryInc.roo-cline/tasks/<taskId>/`: `api_conversation_history.json`, `ui_messages.json`, `task_metadata.json` (macOS `~/Library/Application Support/Code/User/globalStorage`, Linux `~/.config/Code/User/globalStorage`, Windows `%APPDATA%\Code\User\globalStorage`; also other VS Code forks) | JSON | tokens and cost per task; Anthropic message format | yes | reported: <https://groundedby.com/agents/cline>, <https://groundedby.com/agents/roo-code>; Roo archived (verified: `gh api`, archived true, last push 2026-05-15) |
| Aider | `<git root>/.aider.chat.history.md`, `.aider.input.history`; optional `--llm-history-file` | appended Markdown | run start time only (`# aider chat started at <time>`); prompts are `#### ` lines; no ids, no tool records | yes, weak metadata | reported: <https://groundedby.com/agents/aider> |
| Amp | server-side (`ampcode.com/threads/T-<id>`); locally only `~/.local/share/amp/secrets.json`, `~/.config/amp/settings.json` | n/a; `amp threads export <id>` / `amp threads markdown <id>` | in exports only | **no** (import of exports only) | reported: <https://groundedby.com/agents/amp> |
| Windsurf (Cascade) | `~/.codeium/windsurf/cascade/*.pb` | protobuf `.pb`, encryption unknown | unknown | unknown; the same Codeium lineage as Antigravity (the Antigravity binary still carries `exa.cortex_pb` and `exa.language_server_pb` packages, verified) | reported path: <https://www.macsuite.app/guides/windsurf-failed-to-start-cascade-stored-conversations-codeium-pb> |
| Kiro CLI (ex Amazon Q Developer CLI) | "SQLite database in ~/.kiro/" (documented); `~/.local/share/kiro-cli/data.sqlite3` (Linux), `%LOCALAPPDATA%\Kiro-Cli\data.sqlite3` (Windows), `~/.kiro/sessions/cli/<uuid>.json\|.jsonl` (reported) | SQLite + JSON | unknown | probably | reported: <https://groundedby.com/agents/kiro>; Kiro IDE storage unknown |
| Goose | `~/.local/share/goose/sessions/sessions.db`; Windows `%APPDATA%\Block\goose\data\sessions\sessions.db` | SQLite (sessions, messages JSON, usage_ledger) | tokens, cost, model, cwd | yes | reported: <https://groundedby.com/agents/goose> |
| Zed agent panel | `~/Library/Application Support/Zed/threads/threads.db`, `~/.local/share/zed/threads/threads.db`, `%LOCALAPPDATA%\Zed\threads\threads.db` | SQLite; each thread zstd-compressed JSON | token usage, model | yes | reported: <https://groundedby.com/agents/zed> |
| Continue (unmaintained since June 2026) | `~/.continue/sessions/<id>.json` + `sessions.json` | JSON | tokens, cost | yes | reported: <https://groundedby.com/agents/continue> |

Present on this machine (verified by listing): Antigravity (App, IDE, two
conversations) and an unused Codex home. Empty directories only:
`~/.qwen`, `~/.kiro`, `~/.codeium/windsurf`, `~/.factory`, `~/.continue`,
`~/.openhands`, `~/.config/goose`. Absent: Gemini CLI `tmp/`, Antigravity
CLI, Copilot, OpenCode, Amp, Aider history, Cline, Roo. So apart from
Antigravity, every adapter here must be built and tested on synthetic
fixtures (D7141-010).

## 6. Ranking and adapter plan (objective 3)

Adoption proxy: GitHub stars from `gh api repos/<r>` on 2026-12-08. For
closed-source products (Copilot CLI, Antigravity, Kiro) the public repo is
an issue tracker, so stars understate use; their user base is **unknown**.

| Harness | Stars | Feasibility | Effort | Plan |
|---------|-------|-------------|--------|------|
| Antigravity: plaintext layers (transcript.jsonl, overview.txt, messages, artifacts, summaries, projects) + byte-exact preservation of `.pb`/`.db` | closed (CLI tracker 3.6k) | A (plain JSON/JSONL/protobuf, verified here) | small | **v0.1**: named by the commander; the only non-Claude, non-Cursor corpus on this machine |
| Codex CLI | 137.6k | A (JSONL + zstd, open source, rich provenance) | small | **v0.1**: open source, large, best per-line metadata after Claude Code |
| Antigravity `.db` (current) | as above | B (plain SQLite; protobuf blobs need a field map) | medium | **v0.2**: plain columns first (type, status, order), payloads by raw decoding plus a field map built from synthetic fixtures |
| Antigravity legacy `.pb` | as above | C (needs the vendor's fixed key) | small once key handling is decided | **v0.2**, subject to RFI 7141-3-1 (Since 2026-12-08: RFI answered by [D7141-025](../decisions.md): preserve in v0.1, decrypt in v0.2.) |
| Gemini CLI | 109.8k | A (JSONL append log; replay `$set`/`$patch`/`$rewindTo`) | medium | **v0.2** (most individual users moved to Antigravity CLI in June 2026, so lower priority than its stars suggest) |
| Qwen Code | 31.2k | A (Claude-Code-like JSONL tree) | small | **v0.2** |
| OpenCode | 231.8k | A (SQLite, open source) | medium | **v0.2** |
| Cline v4 (+ legacy layout shared with Roo) | 72.1k (+24.2k archived) | A (documented contract) | medium | **v0.2** |
| GitHub Copilot CLI | 11.5k (tracker) | B (undocumented, format changed in 2026) | medium | **v0.3** |
| Goose, Zed, Continue | 57.4k / n/a / n/a | A | small each | **v0.3** |
| Aider | 50.4k | A, weak metadata | small | **v0.3** |
| Kiro CLI | 4.5k (tracker) | B/unknown | unknown | **later**, after a sample |
| Windsurf | n/a | unknown (probably Antigravity's scheme) | unknown | **later**, after a sample |
| Amp | n/a | D (server-side) | small | **later**: import of `amp threads export` files only |

Feasibility scale: A = plain, documented or open-source format; B = plain
but undocumented or changing; C = needs a vendor secret or vendor-derived
schema; D = not on disk.

## 7. Implications for viewsesh

1. **Two-tier Antigravity adapter.** Tier 1 (v0.1) parses the plaintext
   layers and marks every record `derived: true, source: transcript.jsonl`
   (or overview.txt) in its provenance, because that file is a lossy,
   possibly stale snapshot (section 2.5). (Since 2026-12-08: in the
   Antigravity CLI 1.5.26 file, mission 7141-17 found no step missing and
   no stale status, but still seconds-only times and no status history;
   see [7141-17](7141-17-agy-cli-format.md) section 7, rows 12-14.) Tier 2
   (v0.2) decodes the `.db` (and `.pb`) and marks records `native: true`.
   When both exist, show the native record and keep the derived one
   linked, with differences flagged (missing steps, status mismatches): a
   legal reader needs to see that the plaintext file disagrees with the
   source of truth.
2. **Preserve originals byte-for-byte, decoded or not.** Store each `.pb`,
   `.db` (with `-wal`/`-shm`), JSONL and JSON source file once by SHA-256
   (D7141-008, D7141-011), even when no decoder exists yet, so later
   decoders can re-derive records and the hash manifest covers the
   evidence. Never decrypt in place and never write into a harness
   directory.
3. **Key on ids inside the data, not on file names.** Antigravity: cascade
   id = decrypted field 6 / `trajectory_meta.cascade_id`; trajectory id =
   field 1. Codex: `SessionMeta.id` (thread id) and `session_id` (root).
   Gemini: `sessionId`. Qwen: `sessionId` + `uuid`. Dedup (D7141-007) uses
   these plus content hashes; forks (Codex `forked_from_id`, Antigravity
   `.pb`+`.db` pairs, Gemini rewinds) need explicit lineage, not dedup.
4. **Read SQLite stores as copies with their WAL.** Copy `x.db`, `x.db-wal`,
   `x.db-shm` together to a private temp directory, open read-only; never
   use `immutable=1` on a live store (agy-reader and tokenuse both warn it
   hides committed WAL rows). `node:sqlite` is built in (Node v26.3.1,
   verified), so no native module is needed (input for mission 7141-4).
5. **zstd is built in.** Codex cold rollouts are `.jsonl.zst`;
   `node:zlib` `zstdDecompressSync` exists in Node v26.3.1 (verified).
   Zed threads also need zstd.
6. **Lossless numbers and raw lines.** Keep each source line's raw bytes
   and its file offset; parse numbers without float rounding (Codex warns
   about nested decimals). Per-record provenance: source path, byte offset
   or SQLite table + rowid/idx, raw-bytes SHA-256, adapter name and version,
   decoder profile (e.g. "antigravity-pb-aes256gcm-v1, raw-wire, enum map
   v1"), and whether a vendor key or vendor descriptor was used.
7. **Timestamps.** Keep each harness's native timestamp and precision
   (Antigravity seconds-only in transcript.jsonl vs protobuf seconds in
   `.pb`; Codex ISO with milliseconds; Cline epoch ms) next to a normalized
   UTC value; never invent precision.
8. **Folder-drop detection by signature.** Recognize stores by shape, not
   path: `conversations/*.{pb,db}` beside `brain/` (Antigravity; any root,
   including T3 Code's), `sessions/YYYY/MM/DD/rollout-*.jsonl[.zst]`
   (Codex), `tmp/*/chats/session-*.jsonl` (Gemini),
   `projects/*/chats/*.jsonl` (Qwen), `opencode.db`, `*.messages.json`
   with `"version": 1` (Cline), `events.jsonl` + `workspace.yaml`
   (Copilot). `~/.gemini/` holds both Gemini CLI and Antigravity data.
9. **Exclude secrets by rule.** Never ingest `~/.codex/auth.json`,
   `state.vscdb` wholesale (it holds an OAuth token; read only the
   `trajectorySummaries` key), `~/.local/share/amp/secrets.json`,
   `~/.gemini/config/config.json` (mode 0600; contents not read), or
   keyring items. Ship a deny-list in the adapter layer, with tests.
10. **No vendor binaries at runtime.** Live RPC to Antigravity's language
    server (agy-reader, antigravity-history) needs the app running and a
    CSRF token from its process; offline decoding is better for evidence
    and for a drag-and-drop folder of copies. Keep RPC out of scope.
11. **Fixtures.** Only Antigravity has real local data. Every other
    adapter needs synthetic fixtures built from the source-code schemas
    above (D7141-010, D7141-014); the Antigravity enum map in section 2.4
    lets viewsesh generate synthetic `.pb`/`.db` fixtures without vendor
    data.

## 8. Open questions for the commander

**RFI 7141-3-1: May viewsesh decrypt Antigravity `.pb` files with the
vendor's fixed key, and how may it obtain the key?**
The legacy files are AES-256-GCM with one key shipped in Antigravity
(section 2.3). Options: (a) commit the key in the MIT repo, as agy-reader
does; (b) ship no key and let the user point viewsesh at a key file
(documented, with a link to agy-reader); (c) skip `.pb` and rely on
`.db` plus `transcript.jsonl`. Committing a vendor's key into a public
repo, for a tool meant for legal matters, may raise terms-of-service and
anti-circumvention questions that only counsel can answer.
Suggest: (b) for v0.2, with the provenance flag "decrypted with
user-supplied vendor key", and a legal review before any (a).
(Since 2026-12-08: answered by [D7141-025](../decisions.md): originals are
kept byte for byte in v0.1 and decrypted in v0.2; how the key is obtained
is not decided there.)

**RFI 7141-3-2: May viewsesh use vendor-derived protobuf descriptors for
Antigravity, or must it stay with raw wire decoding?**
Field names need the descriptor embedded in Antigravity's binary;
agy-reader ships one "extracted from" a named agy release. Raw decoding
gives order, types, status, sources, timestamps and text, but unnamed
fields (section 2.4). Suggest: raw decoding plus viewsesh's own field
map (from public field numbers and synthetic fixtures) in v0.2; no
vendor descriptors in the repo.

**RFI 7141-3-3: Can you provide a sample of Antigravity CLI (`agy`) data,
or approve installing `agy` to generate synthetic sessions?**
This machine has App and IDE data only (`.pb`, May 2026); no `.db` file and
no `~/.gemini/antigravity-cli/`. The current `.db` format and whether the
CLI writes `transcript.jsonl` are therefore unverified. Installing `agy`
needs a `/tool-eval` pass first. Suggest: approve a `/tool-eval` of `agy`
and a throwaway session in a scratch project, so the v0.2 `.db` decoder is
tested on real-shaped, non-sensitive data.
(Since 2026-12-08: answered by [D7141-026](../decisions.md) (install `agy`,
record a throwaway session) and mission 7141-17,
[7141-17-agy-cli-format.md](7141-17-agy-cli-format.md).)

**RFI 7141-3-4: Is the v0.1 adapter list right: Claude Code, Cursor CLI,
Antigravity (plaintext tier + preserved originals) and Codex CLI?**
Codex is the largest open-source CLI with the richest per-line metadata,
but you have no Codex sessions locally; OpenCode has more stars but you do
not use it. Suggest: yes, keep Codex in v0.1 on synthetic fixtures,
because its format is stable, open and simple; move Gemini CLI, Qwen
Code, OpenCode and Cline to v0.2.

**RFI 7141-3-5: Should viewsesh ingest auxiliary non-transcript files
(Antigravity artifacts, inter-agent messages, project policy files, Codex
tracing logs) as provenance?**
They carry permission policies, artifact versions and request ids that
matter in a legal setting, but they widen the attack surface for secrets.
Suggest: yes for Antigravity `brain/` artifacts, messages and project
policy JSON, and Codex `threads` index rows; no for tracing logs in v0.1.

## 9. Sources

Local (macOS 27.0, arm64; copies in the mission scratch directory):

- `~/.gemini/antigravity/`, `~/.gemini/antigravity-ide/`,
  `~/.gemini/config/projects/`
- `~/Library/Application Support/Antigravity*/User/globalStorage/state.vscdb`
  (keys and sizes only)
- `/Applications/Antigravity.app` (Info.plist, `strings` of
  `Contents/Resources/bin/language_server`, never executed)
- `~/.codex/{state_5.sqlite, logs_2.sqlite, sqlite/codex-dev.db}` (schemas
  only)

Web (read in Chrome via the chrome-devtools MCP, 2026-12-08):

- <https://antigravity.google/docs/cli/reference/>
- <https://antigravity.google/docs/cli/conversations.md>
- <https://antigravity.google/docs/cli/commands/resume.md>
- <https://antigravity.google/docs/cli/troubleshooting.md>
- <https://antigravity.google/docs/cli/gcli-migration.md>
- <https://github.com/mjacobs/agy-reader> (README, `docs/completeness.md`,
  `docs/offline-export.md`, `docs/surfaces.md`, `CHANGELOG.md`)
- <https://github.com/arashz/antigravity_decryptor> (README,
  `antigravity_decrypt.py`)
- <https://pypi.org/project/antigravity-history/>
- <https://gist.github.com/Sharma-IT/ac15e3bba78e3604042301ffa34c12e8>
- <https://discuss.ai.google.dev/t/how-can-we-read-conversations-that-we-ve-had-with-our-antigravity-assistants-from-other-programs/134342>
- <https://groundedby.com/agents/> and its pages for codex, gemini-cli,
  github-copilot-cli, opencode, cline, aider, goose, zed, amp, kiro,
  continue, roo-code
- <https://tokenuse.app/docs/development/tools/copilot/>
- <https://www.macsuite.app/guides/windsurf-failed-to-start-cascade-stored-conversations-codeium-pb>

Source code (GitHub API, raw contents, 2026-12-08):

- `openai/codex`: `codex-rs/rollout/src/{lib,recorder,compression}.rs`,
  `codex-rs/history/src/lib.rs`, `codex-rs/protocol/src/protocol.rs`
- `google-gemini/gemini-cli`: README;
  `packages/core/src/services/chatRecordingTypes.ts`;
  `packages/core/src/config/storage.ts`
- `QwenLM/qwen-code`: `packages/core/src/services/chatRecordingService.ts`,
  `packages/core/src/config/storage.ts`
- `anomalyco/opencode`: `packages/core/src/session/sql.ts`
- `cline/cline`: `sdk/packages/core/docs/messages-contract-v1.md`
- `mjacobs/agy-reader`: `internal/completeness/{legacy,sqlite,schema}.go`,
  `internal/completeness/legacy_key.bin` (used only to test local copies;
  not reproduced here)

## Verification (7141-6-verify-3, v1.0)

Independent adversarial check, 2026-12-08, by mission 7141-6-verify-3
(macOS 27.0, arm64, Node v26.3.1). The author's notes were not read. Every
local check ran on copies in a gitignored scratch directory; the deliverable
cites no PoC script path, so the decoder was re-implemented from the
description (Node `crypto` AES-256-GCM plus a stdlib-style raw wire parser).
Output was counts, sizes and equality tests only; no decrypted text was
printed or recorded.

Result: **confirmed 26, refuted 1, unverifiable 6, leaks 0** (33 claims).

### Claims checked

| # | Claim (section) | Verdict | Evidence |
|---|-----------------|---------|----------|
| 1 | `.pb` files are AES-256-GCM, 12-byte nonce, 16-byte tag, agy-reader fixed key; "all four files authenticate" (1, 2.3) | confirmed | Key fetched with `gh api repos/mjacobs/agy-reader/contents/internal/completeness/legacy_key.bin` (32 bytes). All **7** encrypted `.pb` copies authenticate (3 in `antigravity/`, 2 each in `antigravity-ide/` and `antigravity-backup/`); "four" undercounts but is not wrong |
| 2 | Plaintext = ciphertext - 28 bytes and parses as protobuf (2.3) | confirmed | Difference 28 on all 7; all plaintexts parse to the end |
| 3 | Entropy 7.9995 / 7.9999; 7.52 for the 410-byte implicit file (2.3) | confirmed | 7.9995, 7.9999, 7.5224 |
| 4 | Chi-square "272.8 and 276.1" and size mod 16 "13 and 6" for the two conversations of 382,381 and 1,469,879 bytes (2.3) | **refuted** (as attributed) | 382,381 bytes: chi 272.8, mod 16 = 13. 1,469,879 bytes: chi **261.2**, mod 16 = **7**. The 276.1 and 6 belong to the 382,342-byte older copy in `antigravity-ide/`. Conclusions (uniform bytes; not CBC) still hold |
| 5 | No known magic bytes; raw protobuf parse of the file fails (2.3) | confirmed | First 4 bytes match no gzip, zstd, xz or SQLite magic; raw parse fails (invalid wire type or length) on all 7 |
| 6 | Two copies of one conversation: common prefix 0, suffix 0, equal positions 0.370% (2.3) | confirmed | 0, 0, 0.370% |
| 7 | Field 6 = file name (cascade id); field 1 a different UUID; field 4 = 4; field 8 = 1 (2.2, 2.4) | confirmed | Both conversations |
| 8 | 148 and 43 steps; 68 generator-metadata entries in A (2.4) | confirmed | 148, 43; field 3 has 68 entries in A (11 in B) |
| 9 | transcript.jsonl: 139 lines, 9 steps absent, 4 `RUNNING` where `.pb` says `DONE`, `created_at` equal for 139/139, seconds precision with `Z` (2.5) | confirmed | Exact match; every `.pb` step in A has status 3 |
| 10 | Step-type enum map (12 numbers) and source map 2/4/5 (2.4) | confirmed | Alignment gives the same 12 pairs with 0 conflicts; source 2 = `MODEL`, 4 = `USER_EXPLICIT`, 5 = `SYSTEM` |
| 11 | transcript.jsonl key set (2.5) | confirmed | Keys seen: `content`, `created_at`, `error`, `source`, `status`, `step_index`, `thinking`, `tool_calls`, `type` |
| 12 | overview.txt holds only `USER_INPUT` and `PLANNER_RESPONSE`: 17 of 43 step indexes in B (2.2) | confirmed | 17 lines, 5 + 12 |
| 13 | Summaries index field `1.2.2` = step count; one entry 43, "the other entry was not checked" (2.6) | confirmed, extended | The other entry holds 148, conversation A's step count |
| 14 | `annotations/*.pbtxt` holds `last_user_view_time { seconds nanos }` (2.2) | confirmed | Field names only |
| 15 | App 2.0.11, IDE 2.1.1 (2.1) | confirmed | `plutil -extract CFBundleShortVersionString` on both bundles |
| 16 | language_server strings: the transcript.jsonl text, `FlagEncryptStorage`, `codeassistclient.KeyringTokenStorage`, the agentapi "Background sidecars" text (2.1, 2.3, 2.5) | confirmed | Each found with `strings -n 12` |
| 17 | Codex `state_5.sqlite` `threads` and `thread_spawn_edges` columns; 0 rows (3) | confirmed | Every listed column exists (read with its WAL); unlisted extras: `has_user_event`, `memory_mode`, `agent_path`, `thread_source`, and `thread_spawn_edges.status` |
| 18 | Codex installed but never ran a session; no `sessions/`, no `history.jsonl` (3) | confirmed | Neither exists; `logs_2.sqlite` has 493 rows over 10 seconds on 2026-07-30 with 0 non-null `thread_id` |
| 19 | Node v26 ships `zlib.zstdDecompressSync` and `node:sqlite` (1, 7) | confirmed | Both present in v26.3.1 |
| 20 | Stars, licenses, last push, archived (2.8, 4, 5, 6) | confirmed | `gh api repos/<r>`: codex 137,644; opencode 231,825; gemini-cli 109,775; qwen-code 31,212; cline 72,120; Roo-Code 24,224, archived, pushed 2026-05-15; agy-reader 21, MIT, pushed 2026-12-06; antigravity_decryptor 10, MIT, 2025-12-19; antigravity-history 45, Apache-2.0, 2026-05-04; aider 50,402; goose 57,443 (`block/goose` now redirects to `aaif-goose/goose`); copilot-cli 11,529; Kiro 4,526; antigravity-cli 3,563 |
| 21 | Gemini CLI README: Free and AI Pro/Ultra "moved to [Antigravity CLI] on June 18, 2026" (2.1) | confirmed | README line 14, verbatim |
| 22 | agy-reader `legacy.go`: "legacyKey is the fixed format key distributed in agy, not a user credential"; profile name (2.3) | confirmed | Line 24 verbatim; line 22 `LegacyProfile = "legacy-aes256gcm-v1-agy-1.4.4-337dcde66844/" + Profile` |
| 23 | agy-reader `sqlite.go`: seven tables with exact columns; `user_version` 1 (2.7) | confirmed | Lines 26-32 match column for column; line 253 refuses `version != 1` |
| 24 | Codex `SESSIONS_SUBDIR`, `ARCHIVED_SESSIONS_SUBDIR`, `COMPRESSED_SUFFIX = ".zst"`, 7-day `MIN_ROLLOUT_AGE` (3) | confirmed | `rollout/src/lib.rs` lines 88-89; `compression.rs` lines 26 and 373 |
| 25 | Gemini CLI `SESSION_FILE_PREFIX = 'session-'`, `$set`, `$patch`, `$rewindTo` records (4) | confirmed | `chatRecordingTypes.ts` lines 12, 124, 139, 150 |
| 26 | Qwen Code `getProjectDir()` = runtime base / `projects` / sanitized cwd; `QWEN_RUNTIME_DIR` (4) | confirmed | `storage.ts` lines 177, 619-623 |
| 27 | Antigravity CLI docs: "idle SQLite conversations", `conversations_precompact/`; binary in `~/.local/bin` or `C:\Users\<username>\AppData\Local\agy\bin`; keyring holds "session tokens" (2.1, 2.3) | confirmed | Read in Chrome (chrome-devtools MCP): `conversations.md` and `troubleshooting.md`, verbatim |
| 28 | The binary defines 116 `CORTEX_STEP_TYPE_*` names (2.4) | unverifiable | `strings -n 12` gives 118 distinct tokens, at least one a concatenation artifact; the exact count depends on string extraction |
| 29 | Current Antigravity stores `conversations/<id>.db` (2.7) | unverifiable | No `.db` and no `~/.gemini/antigravity-cli/` on this machine; agy-reader source agrees (row 23) |
| 30 | Copilot CLI moved from `events.jsonl` to SQLite around May 2026 (5) | unverifiable | Third-party sources only; no Copilot data here |
| 31 | Windsurf stores `~/.codeium/windsurf/cascade/*.pb` (5) | unverifiable | Third-party guide only; the local directory is empty |
| 32 | Amp keeps threads server-side only (5) | unverifiable | Third-party source only |
| 33 | `state.vscdb` holds `antigravityUnifiedStateSync.oauthToken` (2.2) | unverifiable | Not opened: it holds a credential |

### Privacy leak check

No leaks; nothing redacted. A pattern scan found no email address, no
`/Users/...` path, no conversation, trajectory or project UUID, no key
material (the fixed key in neither base64 nor plain form), no API token
shape, and no client, case or personal name. The one 32-hex string is the
public gist id. Workspace, title and remote fields in section 2.6 are
described by field number only, with no values.

### Gaps against the mission brief

1. **`~/.antigravity` not covered.** The brief's scope names it. It exists
   here (`argv.json`, `extensions/`, an `antigravity/` subdirectory); the
   note neither describes it nor says whether it holds transcripts.
2. **Gemini CLI "logs" not covered.** The brief's scope says "chats or
   logs"; the note covers `chats/` only. Whether a per-project prompt log
   exists is not stated.
3. **Per-OS locations incomplete** (objective 2): Windsurf has one path
   and no OS split; Amp and Kiro lack macOS or Windows entries; Copilot
   Windows is inferred. Nothing was checked on Windows or Linux.
4. **Per-message metadata unknown** for Windsurf and Kiro (objective 2).
5. **"Rank by user base"**: stars are the only proxy; user base is stated
   as unknown for closed products (acknowledged in section 6).
6. **Brief assumptions A1 and A2** get no explicit end state. The evidence
   verifies A1 (encrypted at rest) and A2 in source only.
7. **What transcript.jsonl drops.** The 9 absent steps in conversation A
   are types 14 (`USER_INPUT`) x1, 15 (`PLANNER_RESPONSE`) x3,
   17 (`ERROR_MESSAGE`) x2, 23 x2 and 90 x1. A user input and two errors
   are missing, which strengthens implication 1 (section 7). Types 23, 90
   and 99 occur locally but stay unmapped; the note does not list them.
8. **Reproducibility.** The decoder ("a 60-line Python stdlib decoder") is
   not in the repo or cited by path; this check rebuilt it.
