# Cursor agent CLI chat store (`store.db`): format, metadata and ingest notes

**Intent**: **Purpose**: Give viewsesh enough precision about the Cursor agent CLI chat store to write
a parser, choose what metadata to keep per message, and build synthetic test fixtures. **Scope**: the
`~/.cursor/chats/<hash>/<agentId>/` layout, the SQLite schema, blob encoding, the record graph,
per-message metadata, the sibling stores that relate to a chat, forensic handling, a proof-of-concept
(PoC) extractor and a synthetic fixture builder. NOT the Cursor IDE `state.vscdb` (a follow-up). NOT
other harnesses ([mission 7141-3](7141-3-other-harness-formats.md)). NOT the viewsesh storage design
(RFC-0003 and the [stack mission](7141-4-stack-app-stack.md)).
**Audience**: the RFC-0003 (ingest adapters) author, and whoever writes the Cursor adapter and its
fixtures.

- **Version:** v1.1 (2026-12-08): errata markers (7141-18). v1.0 (2026-12-08): first version.
- **Author:** mission 7141-2-cursor-db (delegate of session commander 7141, viewsesh project)
- **Status:** research finding. The format is undocumented by Cursor. Everything below comes from
  local observation of 14 chat directories, field descriptors in the installed CLI bundle, and two
  community parsers. Each claim names its source and how sure we are.
- **Privacy:** this document holds field names, types, counts and synthetic examples only. It holds
  no message text, prompts, real paths, titles or IDs from the seed corpus.

## 1. Summary

1. Each Cursor agent CLI chat is one SQLite file:
   `~/.cursor/chats/<md5(cwd)>/<agentId>/store.db`. It has two tables, `meta(key, value)` and
   `blobs(id, data)`. Some chats also have a `meta.json` and a `prompt_history.json`.
2. `blobs` is a **content-addressed** store: `id` is the lowercase hex SHA-256 of `data`. This held for
   966 of 966 blobs in the corpus.
3. `meta` has one row, key `'0'`. Its value is **hex-encoded JSON**: `agentId`, `latestRootBlobId`,
   `name`, `mode`, `isRunEverything`, `createdAt`, and sometimes `lastUsedModel` and
   `blobEncryptionKey`.
4. Blobs come in three encodings: **JSON** chat messages (Vercel AI SDK `CoreMessage` shape), **protobuf**
   (`agent.v1.*` messages), and **raw bytes** (JPEG images, plain-text file snapshots).
5. The root blob is an `agent.v1.ConversationStateStructure` snapshot. Every turn and step writes a
   new snapshot, and the old ones **stay in the table**. That gives a recoverable timeline (3 to 156
   snapshots per chat in the corpus).
6. The workspace directory name is `md5(cwd)`, where `cwd` is the absolute workspace path with no
   trailing slash. Verified on 3 of 3 workspaces.
7. The protobuf field names are **not guesswork**. The installed CLI bundle carries the
   `agent.v1` descriptors and a blob-reference registry (section 4.2).
8. Per-message timestamps depend on the CLI build. The 2026-05 build stores almost none: only the
   user's `<timestamp>` tag (minute resolution), durations, and chat and conversation start times.
   The 2026-11 build stores millisecond `started_at_ms` and `completed_at_ms` on user messages,
   assistant text and thinking steps.
9. The store has **no per-message token counts**. Each snapshot holds context-window usage
   (`used_tokens`, `max_tokens`, per-category estimates), so a reader can compute deltas between
   snapshots.
10. Model: the chat-level `lastUsedModel` is in `meta`. A per-message model name sits on reasoning
    parts (`providerOptions.cursor.modelName`, on 62 of 68 assistant messages in the largest chat).
    Each turn also has an `encrypted_model` that cannot be read.
11. Tool calls are recorded twice: as JSON `tool-call` and `tool-result` parts, and as protobuf
    `ToolCall` steps. Between them they give the shell command, exit code, execution time,
    `rejected` with a reason, edit diffs with before and after file content, and sandbox policy.
12. **Forensic hazard:** opening a `store.db` with a normal SQLite connection checkpoints the WAL into
    the main file and deletes `-wal` and `-shm` when it closes. This was observed on a copy. One chat
    had all of its content in the WAL (a 4 KiB `store.db` and a 4 MB `store.db-wal`). Always copy
    all three files and open the copy.
13. The PoC extractor (Python 3 stdlib) dumps a chat to normalized JSONL. It ran on 14 of 14 corpus
    chats with no failures and linked 104 of 109 tool calls to their protobuf steps. A synthetic store
    builder round-trips through it for both CLI formats.

## 2. Where the data lives

| Path | What it is | Source |
|------|------------|--------|
| `~/.cursor/chats/<ws>/<agentId>/store.db` (+ `-wal`, `-shm`) | The chat store (this document) | Observed: 13 stores, 42 files on this machine |
| `~/.cursor/chats/<ws>/<agentId>/meta.json` | Chat header: `schemaVersion`, `createdAtMs`, `updatedAtMs`, `hasConversation`, `title` (optional), `cwd` | Observed in 2 chats (2026-11 build only). One chat had `meta.json` and no `store.db`, with `hasConversation` false |
| `~/.cursor/chats/<ws>/<agentId>/prompt_history.json` | JSON array of the prompt strings typed in this chat | Observed in 1 chat (2026-11 build) |
| `~/.cursor/projects/<path-slug>/agent-transcripts/<id>/<id>.jsonl` (+ `subagents/<id>.jsonl`) | Plain transcript JSONL: `{"role", "message": {"content": [...]}}`, with no timestamps or IDs per line (Erratum v1.1: 350 of 357 lines have this shape; 7 have only `{type, status}`; see Verification claim 23.) | Observed. 13 of 13 store chats have a transcript with the same id. Also [codeburn cursor-agent provider doc][codeburn] and [vibe-replay blog][vibe] |
| `~/.cursor/ai-tracking/ai-code-tracking.db` | AI code-attribution DB: `ai_code_hashes(hash, source, fileExtension, fileName, requestId, conversationId, timestamp, model, createdAt)`, `conversation_summaries`, `scored_commits`, `tracked_file_content`, `ai_deleted_files`, `tracking_state` | Observed schema (52 rows in `ai_code_hashes`, the other tables empty). (Erratum v1.1: `tracking_state` has 1 row; the other four tables are empty; see Verification claim 21.) [codeburn][codeburn] reads `conversation_summaries` |
| `~/.local/share/cursor-agent/versions/<build>/` | The CLI install. Its JS bundle holds the protobuf descriptors used in section 4 | Observed builds: `2026.05.21-f84ab11`, `2026.11.13-bca9ff2`, `2026.11.19-262d1cc` |

The `<ws>` directory name is `md5(cwd)` in lowercase hex. It matched for all three workspaces, comparing
the `cwd` from `meta.json` or the root state's workspace URI with `hashlib.md5(path.encode())`
(`probe-misc.py`). SHA-1, SHA-256 and the `file://` URI form did not match. The `<agentId>` directory
name equals `meta.agentId` (13 of 13).

On Windows and Linux the root is presumably `%USERPROFILE%\.cursor\chats` and `~/.cursor/chats`, but
this is **unverified**: only macOS was inspected. The md5 input on Windows (drive letter, slash
direction, case) is **unknown**.

## 3. SQLite schema

```sql
CREATE TABLE blobs (id TEXT PRIMARY KEY, data BLOB);
CREATE TABLE meta  (key TEXT PRIMARY KEY, value TEXT);
```

- `PRAGMA journal_mode` = `wal`, `PRAGMA user_version` = `1` and `page_size` = 4096 in all 13
  stores (`probe-schema.py`).
- `blobs` is a rowid table (it is not `WITHOUT ROWID`), so **`rowid` gives insertion order**. The CLI
  writes blobs in causal order: the state snapshot, then the user message, then the steps, then the
  turn record (`probe-order.py --seq`). Gaps in `rowid` mean deleted rows: 1 to 38 gaps per chat.
  Where the deleted rows sat in the sequence suggests superseded intermediate records were
  garbage-collected, but that is **unverified**.
- `blobs.id` is the 64-char lowercase hex SHA-256 of `data`. All 966 blobs verified.
- `blobs.data` is stored as BLOB. Readers should accept TEXT too: the PoC converts `str` to bytes.
- `meta` row `'0'`: `value` is the hex encoding of UTF-8 JSON.

### 3.1 `meta['0']` JSON

| Key | Type | Meaning | Seen |
|-----|------|---------|------|
| `agentId` | string (UUID) | Chat id; equals the directory name | 13/13 |
| `latestRootBlobId` | string (64 hex) | Blob id of the current `ConversationStateStructure` | 13/13 |
| `name` | string | Chat title (user content: treat as sensitive) | 13/13 |
| `mode` | string | Observed only `"default"` | 13/13 |
| `isRunEverything` | bool | Auto-run ("yolo") flag. Observed `false` | 13/13 |
| `createdAt` | int (Unix ms) | Chat creation, which can come before the first prompt | 13/13 |
| `lastUsedModel` | string | e.g. `claude-opus-4-7`, `claude-opus-5-5` | 3/13 (absent in single-turn chats) |
| `blobEncryptionKey` | string | Present only in the 2026-11 build chat. No blob was encrypted (all 19 decoded as JSON, protobuf or raw). Its purpose is **unknown**. **Treat it as a secret: never log, render or export it** | 1/13 |

## 4. Blob encoding and the record graph

### 4.1 Three encodings

| First byte(s) | Encoding | Content |
|---------------|----------|---------|
| `{` | UTF-8 JSON | One chat message in Vercel AI SDK `CoreMessage` shape: `role` (`system`, `user`, `assistant`, `tool`), `content` (a string or a list of parts), optional `id`, optional `providerOptions.cursor.*` |
| other, valid protobuf wire format | protobuf, `agent.v1.*` | State snapshots, user messages, turns, steps, todos |
| `ff d8 ff` | raw JPEG | An attached image (also inlined as hex in the JSON image part, section 5.2) |
| printable UTF-8 that is not wire format | raw text | File content snapshots, referenced from `file_states` / `file_states_v2` |

References between blobs are **32 raw bytes** (the SHA-256 digest) inside protobuf `bytes` fields.
The hex blob id is `bytes.hex()`. To decide whether a 32-byte field is a reference, check membership in
the `blobs` id set. That is what both community parsers do ([xurl-core cursor.rs][xurl];
[codeburn][codeburn]).

### 4.2 The CLI bundle descriptors (field names)

The CLI bundle (`index.js` in build `2026.11.19-262d1cc`, `@bufbuild/protobuf` 1.10.1) has compact
descriptors (`"TypeName|<no> <name> <type><?|*>|..."`; type 9 string, 12 bytes, 13 uint32, 4 uint64,
3 int64, 8 bool, `#n` message or enum). `1697.index.js` holds a **blob-reference registry** that
lists which fields hold blob ids. The 2026-05 build (`2026.05.21-f84ab11/index.js`) has the same
messages in verbose protobuf-es form, with fewer fields. Extracted with `probe-descriptors.py`,
`probe-descriptors-v1.py` and `probe-blobrefs.py`. Only field numbers and names are recorded here.
No Cursor code is copied.

Blob-reference registry (2026.11.19), the edges of the graph:

| Message | Field | Points to |
|---------|-------|-----------|
| `ConversationStateStructure` | 1 `root_prompt_messages_json` (repeated) | JSON message blobs, in conversation order |
| | 3 `todos` (repeated) | `TodoItem` |
| | 6 `summary` | `ConversationSummary` |
| | 7 `plan` | `ConversationPlan` |
| | 8 `turns` (repeated) | `ConversationTurnStructure` |
| | 11 `summary_archive`, 13 `summary_archives` | `ConversationSummaryArchive` |
| | 12 `file_states` (map) | `FileState` |
| | 31 `subagent_state_refs` (map) | `SubagentPersistedState` |
| `ConversationTurnStructure` (oneof) | 1 `agent_conversation_turn` / 2 `shell_conversation_turn` | (inline) |
| `AgentConversationTurnStructure` | 1 `user_message` | `UserMessage` |
| | 2 `steps` (repeated) | `ConversationStep` |
| `ConversationSummaryArchive` | 1 `summarized_messages`, 4 `summary_message` | JSON messages |
| `UserMessage` | 10 `conversation_state_blob_id` | the state snapshot at submit time |
| | 18 `text_blob_id`, 19 `rich_text_blob_id` | text |
| `TruncatedToolCall` | 1 `original_step_blob_id` | `ConversationStep` |
| `ReadToolSuccess` | 9 `data_blob_id`, 10 `content_blob_id` | file content |
| `SelectedImage` / `SelectedDocument` / `SelectedVideo` | 1 `blob_id` | attachments |

### 4.3 Record types, with observed and descriptor fields

Each block below gives a message's fields (number, name, type). **Obs** marks fields seen in corpus
data. Builds: **05** = 2026.05.21, **11** = 2026.11.13 and 11.19.

**`ConversationStateStructure`** (the root snapshot):

| No | Name | Type | Obs | Notes |
|----|------|------|-----|-------|
| 1 | `root_prompt_messages_json` | bytes* (refs) | 05, 11 | Ordered message list. The same blob can repeat (identical messages deduplicate by hash) |
| 3 | `todos` | bytes* (refs) | 05 | `TodoItem` refs |
| 4 | `pending_tool_calls` | string* | 05, 11 | Observed: the JSON of an in-flight assistant message (up to 405 KB) |
| 5 | `token_details` | `ConversationTokenDetails` | 05, 11 | {1 `used_tokens`, 2 `max_tokens`, 3 `breakdown`: `PromptTokenBreakdownSnapshot` {1 `total_used_tokens`, 2 `max_tokens`, 3 `categories`*: {1 `id`, 2 `label`, 3 `estimated_tokens`, 4 `character_count`}}}. Category ids seen: `system_prompt`, `tools`, `rules`, `skills`, `mcp`, `subagents`, `summarized_conversation`, `conversation` |
| 6 | `summary` | ref | no | Context-compaction summary |
| 7 | `plan` | ref | no | |
| 8 | `turns` | bytes* (refs) | 05, 11 | `ConversationTurnStructure` refs, one per user turn |
| 9 | `previous_workspace_uris` | string* | 05, 11 | `file://` URI of the workspace. One entry in every snapshot seen |
| 10 | `mode` | enum `AgentMode` | 05, 11 | Value 1 seen. `AgentMode`: 0 UNSPECIFIED, 1 AGENT, 2 ASK, 3 PLAN, 4 DEBUG, 5 TRIAGE, 7 MULTITASK, 8 CUSTOM (the bundle enum. That this field uses this enum is inferred) |
| 11, 13 | `summary_archive(s)` | ref(s) | no | Hold messages that compaction removed |
| 12 | `file_states` | map<string, ref> | no | |
| 14 | `turn_timings` | message* | no | Probably `StepTiming` {1 `duration_ms`, 2 `timestamp_ms`}. **Unverified** |
| 15 | `file_states_v2` | map<string, msg> | 05 | Path to {1 ref to a raw text blob}. Value type `FileStateStructure` {1 `content`, 2 `initial_content`} by registry |
| 17 | `self_summary_count` | uint32 | no | |
| 18 | `read_paths` | string* | 05 | Absolute paths the agent read (sensitive) |
| 19 | `active_branch_name` | string | no | |
| 21 | `tracked_git_repo_branches` | `TrackedGitRepo`* | 11 | {1 `repo_path`, 2 `branch_name`} |
| 22 | `agent_type` | string | 05, 11 | `"cli"` |
| 26 | `conversation_started_timestamp_ms` | uint64 | 05, 11 | Constant across snapshots. About the first prompt submit time (36 ms before `UserMessage.started_at_ms` in the 11 chat) |
| 27 | `conversation_started_time_zone` | string | 05, 11 | IANA zone name |
| 38 | `recent_user_message_ids` | string* | 11 | `UserMessage.message_id` values |
| 39 | `recent_user_message_ids_older_turn_count` | uint32 | 11 | 0 seen |
| 40 | `turn_telemetry` | `TurnTelemetryState` | no | {1 `completed_turn_count_capped`, 2 `last_completed_turn_timestamp_ms`, ...} |
| 46 | `writes_voice_call_utterances` | bool | 11 | 1 seen |
| 49 | `user_time_zone` | string | no | |

The descriptor lists more fields (subagents, plans, goals, voice calls, project coordination). None
appeared in the corpus. A parser should keep unknown fields as raw (number, wire type, bytes), not
drop them.

**`ConversationTurnStructure`** is a oneof: 1 `agent_conversation_turn`, 2 `shell_conversation_turn`
(`ShellConversationTurnStructure` {1 `shell_command` ref, 2 `shell_output` ref}). Only 1 was seen.

**`AgentConversationTurnStructure`**:

| No | Name | Obs | Notes |
|----|------|-----|-------|
| 1 | `user_message` (ref) | 05, 11 | |
| 2 | `steps` (ref*) | 05, 11 | Ordered `ConversationStep` refs. **The turn blob is rewritten after every step**, giving 14 turn blobs for 2 turns in one chat. The highest-rowid version per `request_id` is the final one |
| 3 | `request_id` | 05, 11 | Equals `providerOptions.cursor.requestId` on that turn's JSON user message (verified for 38 of 38 turns in the corpus) |
| 4 | `encrypted_model` | 05, 11 | 307-char opaque string. (Erratum v1.1: the length varies; 32 of 38 final turn records have 307 chars, the others 134 to 308; see Verification claim 20.) The model per turn, encrypted. Not readable without a key we do not have |
| 5 to 19 | `dynamic_tool_count`, `routed_model_display_name`, `user_message_id`, `thread_id`, step-index lists, ... | no | 11 build descriptors only |

**`UserMessage`** (the prompt record; the JSON user message is a separate blob):

| No | Name | Obs | Notes |
|----|------|-----|-------|
| 1 | `text` | 05, 11 | Typed prompt (sensitive) |
| 2 | `message_id` | 05, 11 | UUID. **Not** the request id |
| 3 | `selected_context` | 05, 11 | Attachments (`SelectedImage` etc.). Empty in text-only prompts |
| 4 | `mode` | 05, 11 | 1 seen |
| 10 | `conversation_state_blob_id` | 05, 11 | Snapshot at submit time |
| 17 | `thread_id` | 05 | Equal to `message_id` in the corpus |
| 25 | `started_at_ms` | 11 | |
| 26 | `completed_at_ms` | 11 | Equal to 25 in the corpus |
| 27 | `sent_by_agent_id` | no | Subagent provenance |
| 38 | `sender_time_zone` | no | |

**`ConversationStep`** is a oneof: 1 `assistant_message`, 2 `tool_call`, 3 `thinking_message`.

| Step | Fields | Obs |
|------|--------|-----|
| `AssistantMessage` | 1 `text`; 2 `started_at_ms` (11); 3 `completed_at_ms` (11) | 05: text only; 11: text + 2 |
| `ThinkingMessage` | 1 `text`; 2 `duration_ms`; 3 `started_at_ms` (11); 4 `completed_at_ms` (11); 5 `narration` | 05: 1, 2; 11: 1 to 4. In the 11 data, 4 minus 3 equals 2 exactly |
| `ToolCall` | oneof `tool` (field numbers below); 54 `hook_additional_contexts`; 57 `tool_call_id`; 59 `started_at_ms`; 60 `completed_at_ms` | 05: oneof only. 57, 59 and 60 are in the 11 descriptor but **not yet observed** (the 11 chat had no tool calls) |

`ToolCall` oneof numbers seen: 1 `shell_tool_call`, 4 `glob_tool_call`, 5 `grep_tool_call`, 8
`read_tool_call`, 9 `update_todos_tool_call`, 12 `edit_tool_call`. The 11.19 descriptor lists about 75
tools (MCP, web search, task/subagent, computer use, ...); the PoC keeps a partial map. Each
`XToolCall` is {1 `args`, 2 `result`}. The result is a oneof such as `ShellResult` {1 success, 2
failure, 3 timeout, 4 rejected, 5 spawn_error, 7 permission_denied; 101 `sandbox_policy`, 102
`is_background`, 104 `pid`}. Useful leaves:

- `ShellArgs` {1 `command`, 2 `working_directory`, 3 `timeout`, 4 `tool_call_id`, 5 `simple_commands`*,
  8 `parsing_result`, 15 `description`, 23 `request_id`, ...}
- `ShellSuccess` {1 `command`, 3 `exit_code`, 5 `stdout`, 6 `stderr`, 7 `execution_time`, 10
  `interleaved_output`, 11 `pid`, 13 `local_execution_time_ms`, ...}. The unit of `execution_time` is
  **unknown**: a value of 521521 was seen next to a `local_execution_time_ms` of 52.
- `EditSuccess` {1 `path`, 3 `lines_added`, 4 `lines_removed`, 5 `diff_string`, 6
  `before_full_file_content`, 7 `after_full_file_content`, 8 `message`}
- `ReadToolSuccess` {1 `content`, 4 `total_lines`, 5 `file_size`, 7 `path`, 8 `read_range`, 10
  `content_blob_id`, ...}

**`TodoItem`**: 1 `id`, 2 `content`, 3 `status` (`TodoStatus`: 0 UNSPECIFIED, 1 PENDING, 2
IN_PROGRESS, 3 COMPLETED, 4 CANCELLED), 4 `created_at` (int64 ms), 5 `updated_at`, 6
`dependencies`*. Seen in the 05 build (17 todos in one chat).

### 4.4 How a reader walks a chat

1. Copy `store.db`, `store.db-wal` and `store.db-shm` together to a private temp directory. Open the
   copy (read-only URI mode is enough on a copy).
2. Read `meta['0']`, hex-decode it, parse the JSON, and get `latestRootBlobId`.
3. Load every blob ordered by `rowid`. Verify `sha256(data) == id` and record any mismatch.
4. Classify each blob: JSON (`{`), protobuf state (has field 22 or 26+27), `UserMessage` (fields 1, 2,
   10), turn (single field 1 wrapping {1, 3, 4}), todo (fields 1 to 5), step (single field 1, 2 or 3),
   or raw.
5. **Messages:** walk every state snapshot in rowid order and append each new
   `(blob id, occurrence index)` from field 1. Merging all snapshots, not only the latest, keeps
   messages that a context compaction dropped from the latest root (the [codeburn][codeburn] approach).
   Mark whether each message is still `in_latest_root`.
6. **Turns:** keep the highest-rowid turn record per `request_id`. Its `steps` list is the full step
   sequence for that turn.
7. **Join:** a JSON user message with `providerOptions.cursor.requestId` starts a turn. The assistant
   and tool messages that follow belong to it. Link each JSON `tool-call` part to its protobuf step by
   `tool_call_id` where the step carries one (`ShellArgs.tool_call_id`, `ToolCall.tool_call_id`). If
   it does not, link by position within the turn when the counts match.
8. Read `summary_archive(s)` refs, if present, for summarized messages. Not observed in the corpus.

## 5. Metadata recoverable per message (objective 2)

### 5.1 Session-level (one per chat)

| Field | Source | Availability |
|-------|--------|--------------|
| Chat id | `meta.agentId`; directory name | always |
| Workspace hash; workspace path | directory name; `state.previous_workspace_uris`, `meta.json.cwd`. Verify `md5(path) == hash` | always; path from the root state (`meta.json` in 11) |
| Title | `meta.name`, `meta.json.title` | always (sensitive) |
| Chat created at | `meta.createdAt`, `meta.json.createdAtMs` | always |
| Chat updated at | `meta.json.updatedAtMs` | 11 only |
| Conversation started at and zone | state 26, 27 | always |
| Mode, auto-run | `meta.mode`, `meta.isRunEverything`, state 10 | always |
| Last used model | `meta.lastUsedModel` | multi-turn chats |
| Client | state 22 `agent_type` (`cli`) | always |
| Git repo and branch | state 21 | 11 only |
| Paths read; file snapshots | state 18; state 15 refs to raw text | 05 seen |
| Todo list with timestamps | `TodoItem` | when the agent used todos |
| Context usage timeline | state 5 for each snapshot | always |
| Source-file provenance | size, SHA-256 and mtime of `store.db`, `-wal`, `-shm`, `meta.json`, `prompt_history.json`; blob count, rowid gaps, snapshot count, hash-check failures | computed at ingest |
| CLI build | **not stored in the chat**. The installed versions directory shows which builds existed; the store format tells 05 from 11 | inferred |

### 5.2 Per message, line or step

| Field | Where | 05 build | 11 build |
|-------|-------|----------|----------|
| Position (sequence) | order in `root_prompt_messages_json` merged across snapshots | yes | yes |
| Blob id (SHA-256 of the exact bytes) | `blobs.id` | yes | yes |
| Insertion order | `blobs.rowid` of the message, step and turn | yes | yes |
| First snapshot that contained it | merge walk | yes | yes |
| Still in the latest root (vs compacted) | merge walk | yes | yes |
| Role | JSON `role` | yes | yes |
| Message id | JSON `id` (assistant and tool; small integers such as `"1"`, local to a request) | yes | yes |
| Request id (turn) | `providerOptions.cursor.requestId` on the user message; `AgentConversationTurnStructure.request_id` | yes | yes |
| Turn index | join | yes | yes |
| User message id / thread id | `UserMessage.message_id` (2), `thread_id` (17) | yes | 2 yes, 17 no |
| Prompt submit time | `UserMessage.started_at_ms` / `completed_at_ms` | **no** | yes (ms) |
| Prompt wall-clock tag | `<timestamp>Weekday, Month D, YYYY, h:mm AM (UTC±h)</timestamp>` inside the JSON user text | yes (minute) | yes (minute) |
| Assistant text time | `AssistantMessage.started_at_ms` (and 3) | **no** | yes |
| Thinking start, end, duration | `ThinkingMessage` 3, 4, 2 | duration only | all three |
| Tool call start and end | `ToolCall` 59, 60 | **no** | in descriptor; not yet observed |
| Tool call id | JSON `toolCallId`; `ShellArgs.tool_call_id`; `ToolCall.tool_call_id` | yes | yes |
| Tool name | JSON `toolName` (`Read`, `Glob`, `Shell`, ...); `ToolCall` oneof name | yes | yes |
| Tool args | JSON `args`; protobuf `XArgs` | yes | yes |
| Tool outcome | `providerOptions.cursor.highLevelToolCallResult.output.{success, failure, rejected}`, `isError`, `rawErrorMessages` | yes | yes |
| Shell exit code, execution time, sandbox | `highLevelToolCallResult` (`exitCode`, `executionTime`, `localExecutionTimeMs`, `sandboxPolicy.type`, `allowlistEscalated`, `isBackground`, `terminalsFolder`); `ShellSuccess` | yes | yes |
| User rejection of a command, with reason | `output.rejected.{command, workingDirectory, reason}` | yes (7 seen) | yes |
| File edit diff and before/after content | `EditSuccess` / `highLevelToolCallResult` (`diffString`, `beforeFullFileContent`, `afterFullFileContent`, `linesAdded`, `linesRemoved`) | yes | yes |
| Model per message | reasoning part `providerOptions.cursor.modelName` (e.g. `claude-opus-4-7-thinking-max-fast`, `claude-opus-5-5-max`) | yes, on reasoning-bearing assistant messages | yes (2 of 2) |
| Model per turn | `encrypted_model` | opaque | opaque |
| Provider message id | `providerOptions.cursor.modelProviderMessageId` (OpenAI-routed turns), `openaiPhase` | seen once | not seen |
| Reasoning signature | reasoning part `signature`; `anthropicNativeContent` (provider-native replay blob, up to about 200 KB) | yes | yes |
| System prompt fingerprint | system message `providerOptions.cursor.systemPromptFingerprint` {`content`, `mode`, `model`, `agentType`, `toolNames`, `mcp`, `rules`, `featureFlags`, `promptOptions`, `toolTags`} (short hash-like strings) | not seen | yes (1 chat) |
| Context completeness flags | context user message `requestContextCompleteness` {rules, env, repositoryInfo, customSubagents, agentSkills, gitRepos, gitStatus, mcp, mcpFileSystem}; `userInfoRenderedWorkspaceFolders` (md5 hashes), `userInfoSummarizationEpoch` | yes | yes |
| Token usage | **not per message.** Per snapshot: `used_tokens`, `max_tokens`, per-category `estimated_tokens` and `character_count`; deltas between snapshots | yes | yes |
| Images | JSON image part `{"image": {"__type": "Uint8Array", "hex": "..."}, "mimeType"}` (inline hex, about 2x the size), plus a raw JPEG blob for prompt attachments | yes | not seen |
| Todo transitions | each `TodoItem` version is its own blob, with `created_at` and `updated_at` | yes | not seen |

### 5.3 What stays opaque or unknown

- `AgentConversationTurnStructure.encrypted_model` (307 chars, every turn). (Erratum v1.1: not a
  fixed length; 32 of 38 turns have 307 chars, the others 134 to 308; see Verification claim 20.)
- `meta.blobEncryptionKey`: its purpose is unknown. No encrypted blob was found.
- `ShellSuccess.execution_time` units.
- `ConversationStateStructure` fields 10, 39 and 46 are named by the descriptor but carry no clear
  information in the corpus.
- How Cursor garbage-collects blobs (the rowid gaps), and whether deleted rows survive in the WAL or in
  free pages. That is worth a forensic follow-up: `sqlite3` freelist carving was **not tried**.
- Any per-message token counts or costs: **absent**. [codeburn][codeburn] also says local stores
  "record no token counts".
- How ~65 of the ~75 `ToolCall` oneof members are laid out (not in the corpus).

## 6. Proof-of-concept extractor (objective 3)

- **Path:** `<viewsesh>/.scratch/session-7141-2-cur/cursor_store_extract.py` (v1.0,
  Python 3.9+ stdlib, `--help`). Scratch is not tracked: see section 8, item 9.
- **Run:** `python3 -I cursor_store_extract.py <chat dir> [--out FILE] [--redact] [--no-steps]`
- **Output** (JSONL, one object per line, `kind` first):
  - `session`: ids, workspace hash and md5 check, title, mode, model, created and started times, zone,
    git, `meta.json` fields, store statistics (blob count, rowid gaps, SHA-256 failures, snapshot
    count, kind counts) and per-file size, SHA-256 and mtime
  - `step`: thinking, assistant_text or tool. Includes turn and step index, blob id, rowid,
    timestamps, tool label, tool call id with link method (`id` or `position`), result kind, shell
    exit code and times, edit line counts, flattened integer leaves
  - `message`: seq, occurrence, blob id, rowid, first snapshot, `in_latest_root`, role, ids, request
    id, turn index, `<timestamp>` tags, provider-option keys, model names, `high_level_tool_result`
    metadata, normalized parts (`text`, `reasoning` with signature flag, `tool-call` with step link,
    `tool-result`, `image` with byte size and SHA-256)
  - `turn`: request id, the `UserMessage` fields, step ids, `encrypted_model` length
  - `todo`, `pending_tool_calls`, `state` (one per snapshot: refs, token usage, breakdown, field
    numbers), `unclassified_blob` (magic bytes and a guess)
- `--redact` replaces every free-text value with `{redacted, len, sha256}`. That is how the corpus
  results below were produced without exposing content.

Results on the seed corpus (14 chat directories; `run-all.py`; redacted output in
`.scratch/session-7141-2-cur/poc-out/`):

| Measure | Result |
|---------|--------|
| Chats parsed without error | 14/14 (one has no `store.db`; it emits a session line only) |
| Blobs failing SHA-256 | 0/966 |
| Workspace hash = md5(cwd) | 13/13 stores |
| Messages recovered | 263 (largest chat: 194 messages, 24 turns, 210 steps, 156 snapshots) |
| Turn records joined to JSON user messages by request id | 38/38 turns |
| Steps attached to a turn (no orphans) | 244/244 |
| Tool calls linked to protobuf steps | 104/109 (38 by id, 66 by position within the turn; 5 calls had no matching step and 3 tool steps stayed unlinked because the unclaimed counts differed). Position linking is a heuristic: prefer the 2026-11 `ToolCall.tool_call_id` |
| Tool outcomes in the largest chat | 87 success, 7 rejected, 6 failure |
| Messages dropped by compaction (not in latest root) | 0. No chat in the corpus was compacted, so the merge logic is untested on real data |
| Unclassified blobs | 20: 5 JPEG, 15 raw-text file snapshots. All are expected types |
| Per-step timestamps | 4/4 steps in the 11-build chat; 0 in 05-build chats (by design) |
| Originals modified | none: the SHA-256 of all 42 files under `~/.cursor/chats` matched before and after (`originals-before.log` and `originals-after.log`) |

## 7. Synthetic `store.db` fixture (objective 4)

- **Builder:** `<viewsesh>/.scratch/session-7141-2-cur/build_synthetic_store.py`
  (v1.0, stdlib, `--help`).
- **Run:** `python3 -I build_synthetic_store.py OUT [--format 2026-05|2026-11] [--wal]`. Writes
  `OUT/chats/<md5(cwd)>/<agentId>/store.db` (plus `meta.json` and `prompt_history.json` for 2026-11).
- **Recipe**, enough to port to a TypeScript test helper:
  1. Encode protobuf by hand: `varint`, key = `(field << 3) | wiretype`, wiretype 0 for ints and 2
     for bytes, strings and nested messages. About 20 lines, no library needed.
  2. `put(data)`: `id = sha256(data).hexdigest()`. Insert once (identical data means the same row).
     Refs are `bytes.fromhex(id)` inside field bytes.
  3. Write, in this order: the system JSON message, the context user JSON message (with
     `requestContextCompleteness`), state snapshot 0 (fields 1 ×2, 5, 9, 10, 22, 26, 27), the
     `UserMessage` (1 text, 2 message_id, 3 empty, 4 = 1, 10 = ref to snapshot 0, and 25 and 26
     timestamps for 2026-11 or 17 thread_id for 2026-05), the JSON user message with
     `<timestamp>...</timestamp>` and `providerOptions.cursor.requestId`, a thinking step, a
     shell-tool step whose `ShellArgs.tool_call_id` matches the JSON `toolCallId`, the
     assistant JSON (reasoning + tool-call), the tool JSON (tool-result +
     `highLevelToolCallResult`), an assistant-text step, the final assistant JSON, a `TodoItem`, the
     turn {1 {1 prompt ref, 2 step refs, 3 request id, 4 opaque string}}, and the final snapshot.
  4. `meta['0'] = json.dumps({...}).encode().hex()` with `latestRootBlobId` = the final snapshot id.
  5. `journal_mode=wal` and `user_version=1`. With `--wal`, the builder keeps an un-checkpointed `-wal`
     (a 4 KiB `store.db`), which reproduces the real case that breaks naive readers.
- **Verified:** both formats round-trip through the PoC: 6 messages, 1 turn, 3 steps, tool call linked
  by id, todo `COMPLETED`, timestamps present for 2026-11 and absent for 2026-05.
- **Fixture matrix to add:** a compacted chat (state 6 and 11/13 with `summarized_messages`, latest
  root missing old messages); a rejected shell call; an edit with diff and before/after content; an
  image prompt (raw JPEG blob + inline hex); duplicated identical messages (same blob referenced
  twice); a `meta.json` with no `store.db`; a corrupt blob (hash mismatch); a missing referenced blob
  (the "Conversation data missing / missing blobs" failure that users report on the Cursor forum,
  per the [search results][forum-missing]); unknown protobuf fields (forward compatibility).

## 8. Implications for viewsesh

1. **Never open evidence in place.** Ingest copies `store.db` and its `-wal` and `-shm` together, then
   hashes and opens the copy. Do not use `immutable=1`: it ignores the WAL and would lose all content
   in chats like the 4 KiB plus 4 MB case. Read-only flags alone are not enough on originals: SQLite
   may still create or modify `-shm`. All 13 originals' `-shm` files had a recent mtime from some
   earlier reader. Record that as an observation in the provenance view.
2. **Preserve the original bytes.** For legal use, keep the original `store.db`, `-wal` and `-shm`
   files byte for byte in the viewsesh evidence store, keyed by their SHA-256, next to the normalized
   rows. The normalized view is derived and can be regenerated. The originals are the record.
3. **Use the store's own content addressing for dedup and no-copy rendering.** Every message and step
   already has a SHA-256 id. viewsesh can keep a single global `blob(sha256, bytes)` table that holds
   each blob once across all ingests: re-ingesting a grown chat adds only new blobs, and repeated
   system prompts are stored once. Session identity is `(harness=cursor-cli, agentId)`. A re-ingest
   with a superset of blob ids supersedes the older ingest, and both ingest events are recorded.
4. **Merge all snapshots, not just the latest root.** Keep `in_latest_root` and the first-seen
   snapshot per message, so the viewer can show what the model could still see versus what was
   compacted away.
5. **Show time honestly.** Store `time_value` and `time_source` per line:
   `user_message.started_at_ms`, `assistant.started_at_ms`, `thinking.started/completed`,
   `timestamp_tag` (minute precision, local time with offset), `derived_from_neighbor`, or
   `unknown`. Never invent timestamps for 2026-05-build chats. Show the rowid order as the
   authoritative sequence.
6. **Model attribution.** Show `meta.lastUsedModel` at session level, `modelName` per assistant
   message where present, and the turn's `encrypted_model` as "present, unreadable". Do not infer one
   model for the whole chat.
7. **Do not treat token counts as data.** Show the context-usage timeline per snapshot. Label any
   per-message token figure as an estimate.
8. **Sibling sources.** Offer to attach the matching `~/.cursor/projects/*/agent-transcripts/<agentId>.jsonl`
   as a corroborating second record (13 of 13 matched), and `ai-code-tracking.db` rows whose
   `conversationId` matches. (Erratum v1.1: the path is `agent-transcripts/<agentId>/<agentId>.jsonl`,
   as in section 2; see Verification claim 22.) Keep them as separate sources and never merge them silently.
9. **Ship the PoC as test tooling.** Move `cursor_store_extract.py` and `build_synthetic_store.py`
   into the repo (for example `tools/research/cursor/` and the fixture generator under `tests/`).
   Generate fixtures at test time or commit only synthetic `.db` files. Never commit corpus output,
   even when redacted, because the hashes of short strings can be guessed.
10. **Parse schemalessly, label with descriptors.** Decode wire format generically and attach names
    from a versioned field map (section 4.3). Keep unknown fields raw. The format changed between
    2026-05 and 2026-11 builds (new timestamp fields, `TrackedGitRepo`, `recent_user_message_ids`),
    so expect more drift. A generated field map can be refreshed from the installed CLI bundle as a
    dev-only script, not shipped.
11. **Secrets.** Strip `blobEncryptionKey` from everything rendered or exported, and store it only in
    the preserved original. Treat `read_paths`, `file_states`, before/after file content, shell
    output and prompts as sensitive by default. Screenshots are a stated use case.
12. **Cross-platform.** The path layout under Windows and Linux and the Windows md5 input are
    unverified. Test on a Windows and a Linux Cursor CLI before claiming support.

## 9. Open questions for the commander

1. **Can viewsesh document field names taken from the proprietary Cursor CLI bundle?** We record only
   field numbers and names, as interoperability facts, and copy no code.
   *Suggested answer:* yes, as facts in docs and a field map. Do not commit any bundle text, and do
   not ship a script that extracts from the bundle at runtime. A dev-only refresh script is fine.
2. **Should viewsesh preserve the original `store.db`/`-wal`/`-shm` bytes, or only the normalized
   content?** *Suggested answer:* preserve the originals (content-addressed). It costs space but is
   what makes the provenance defensible in legal use.
3. **Is Cursor IDE (desktop) chat history in scope?** It lives in `state.vscdb` (`cursorDiskKV`,
   `composerData`/`bubbleId`, per the [vibe-replay blog][vibe]) and is a different format.
   *Suggested answer:* a follow-up adapter after v1. Note it in RFC-0003 as planned.
4. **Should viewsesh ingest the `agent-transcripts` JSONL as well?** *Suggested answer:* yes, as a
   secondary corroborating source linked by id. It is not the primary record: it has no timestamps or
   ids per line.
5. **Is the Windows/Linux behaviour required for v1 of the Cursor adapter?** *Suggested answer:* yes
   for parsing, since the format is the same SQLite. Verify path discovery and the workspace hash on
   one Windows machine before release.

## 10. Sources

Local (macOS, 2026-12-08; scripts in `<viewsesh>/.scratch/session-7141-2-cur/`):
`probe-schema.py`, `probe-blobs.py`, `probe-proto.py`, `probe-graph.py`, `probe-examples.py`,
`probe-steps.py`, `probe-order.py`, `probe-misc.py`, `probe-image.py`, `probe-fingerprint.py`,
`probe-descriptors.py`, `probe-descriptors-v1.py`, `probe-blobrefs.py`, `run-all.py`; CLI bundles
under `~/.local/share/cursor-agent/versions/{2026.05.21-f84ab11,2026.11.19-262d1cc}/`.

Web (read in a browser through the chrome-devtools MCP, 2026-12-08):

- [codeburn: Cursor Agent provider doc][codeburn]: `meta['0']` hex JSON, `blobEncryptionKey` "never
  read", root fields 1, 9 and 26, merging every root in rowid order, the `<timestamp>` tag,
  `conversation_summaries`, and that the stores have no token counts.
- [xurl-core `provider/cursor.rs` v0.0.27][xurl]: `meta` key `'0'` hex JSON, `latestRootBlobId`
  walk, and a 32-byte ref check against the blob id set.
- [vibe-replay: where Cursor stores chat history][vibe]: the layered storage (`chats`,
  `agent-transcripts`, `state.vscdb`, `ai-code-tracking.db`), with a caveat that it is not an
  official spec.

Seen in search results only, not read: the Go adapter `github.com/marcus/sidecar/internal/adapter/cursor`
on pkg.go.dev, and [Cursor forum threads on missing blobs][forum-missing].

[codeburn]: https://raw.githubusercontent.com/getagentseal/codeburn/main/docs/providers/cursor-agent.md
[xurl]: https://docs.rs/xurl-core/0.0.27/src/xurl_core/provider/cursor.rs.html
[vibe]: https://vibe-replay.com/blog/cursor-local-storage
[forum-missing]: https://forum.cursor.com/t/conversation-data-missing-missing-blobs-on-multiple-agent-chats-cursor-3-27-22-macos/177044

## Verification (7141-6-verify-2, v1.0)

- **Verifier:** 7141-6-verify-2, an independent adversarial verifier (did not read the author's
  notes or AAR). 2026-12-08, macOS.
- **Method:** a fresh copy of `~/.cursor/chats` (taken at the start, all 42 files), my own
  stdlib reader (`verify_store.py`, `verify_more.py`, `verify_siblings.py`), a re-run of the
  author's `run-all.py` / `cursor_store_extract.py` / `build_synthetic_store.py` on copies,
  descriptor lookups in the installed CLI bundle (`bundle_desc.py`, `bundle_ctx.py`), and the
  three cited web pages read in a browser through the chrome-devtools MCP. Scripts and logs are in
  `<viewsesh>/.scratch/session-7141-6v2/` (untracked).
- **Result:** 19 claims confirmed, 4 refuted (all minor), 2 unverifiable. No privacy leak.
  The core of the document (schema, content addressing, the record graph, the WAL hazard, the
  PoC numbers) holds.

### Claims checked

| # | Claim (section) | Verdict | Evidence |
|---|-----------------|---------|----------|
| 1 | 14 chat dirs, 13 stores, 42 files (2, 6) | confirmed | `find` on the originals: 14 chat dirs, 13 `store.db`, 42 files |
| 2 | Exact `CREATE TABLE` text; `journal_mode=wal`, `user_version=1`, `page_size=4096` in 13/13 (3) | confirmed | `sqlite_master` and pragmas on copies: 13/13 identical |
| 3 | `blobs.id` = lowercase hex SHA-256 of `data`, 966/966 (1, 3) | confirmed | 966 blobs, 0 hash mismatches, 0 malformed ids |
| 4 | `meta` has one row, key `'0'`, hex JSON; key counts in 3.1 (`lastUsedModel` 3/13, `blobEncryptionKey` 1/13, `mode` always `default`, `isRunEverything` always false); `agentId` = dir name 13/13 (3.1) | confirmed | Decoded on copies; counts match the table exactly |
| 5 | Workspace dir = `md5(cwd)`, 3/3 (2) | confirmed | Recomputed from `meta.json.cwd` and the latest root's field 9 URI: 3/3 true |
| 6 | One chat is a 4 KiB `store.db` with a 4 MB `-wal` (1, 8) | confirmed | 4,096 bytes and 4,111,792 bytes |
| 7 | A normal SQLite open checkpoints the WAL and deletes `-wal` and `-shm` on close; `immutable=1` loses the content (1, 8) | confirmed | Fresh copy, plain `sqlite3.connect` then close: `store.db` grew 4,096 to 2,625,536 bytes, `-wal` and `-shm` gone. `immutable=1` on another fresh copy: 0 rows in `sqlite_master` |
| 8 | 3 to 156 snapshots per chat; 263 messages; largest chat 194 messages, 24 turns; 1 to 38 rowid gaps per chat (1, 3, 6) | confirmed | Own reader: snapshots min 3, max 156; merged walk 263 messages; 1 to 38 missing rowids per chat (1 to 31 contiguous gap runs) |
| 9 | Turn `request_id` = JSON user `providerOptions.cursor.requestId`, 38/38 (4.3, 6) | confirmed | Own join: 38/38 |
| 10 | The turn blob is rewritten after every step: 14 turn blobs for 2 turns (4.3) | confirmed | 14 turn blobs, 2 distinct request ids in that chat (109 for 24 in the largest) |
| 11 | `modelName` on reasoning parts of 62 of 68 assistant messages in the largest chat (1) | confirmed | Own count: 62/68 |
| 12 | PoC: 14/14 chats; 244/244 steps attached; 104/109 tool calls linked (38 by id, 66 by position, 3 tool steps unlinked); 20 unclassified (5 JPEG, 15 raw text); 4/4 step timestamps in the 2026-11 chat; 87 success, 7 rejected, 6 failure in the largest chat (6) | confirmed | Re-run of `run-all.py` on my copy reproduced every figure. The PoC itself copies the three files to a temp dir before opening |
| 13 | Synthetic builder round-trips for both formats (7) | confirmed | Re-run: both formats give 6 messages, 1 turn, 3 steps, tool call linked by `id`, todo `COMPLETED`; step timestamps 3 (2026-11) and 0 (2026-05); `--wal` leaves a 4,096-byte `store.db` |
| 14 | Bundle uses `@bufbuild/protobuf` 1.10.1; descriptor field numbers and names in 4.3 (`ConversationStateStructure`, `AgentConversationTurnStructure` 1 to 19, `AssistantMessage`, `ThinkingMessage`, `ConversationTokenDetails`, `UserMessage` 17/25/26, `ToolCall` 57/59/60); `AgentMode` values; `1697.index.js` registry; verbose form in the 2026-05 build (4.2, 4.3) | confirmed | Looked up in `2026.11.19-262d1cc/index.js` and `1697.index.js` (a patched 1.10.1 in the pnpm store path); `AgentMode` enum is exactly 0 to 5, 7, 8 as listed; 2026-05 build has `no:26,name:"conversation_started_timestamp_ms"` |
| 15 | 13 of 13 store chats have an `agent-transcripts` entry with the same id; `ai_code_hashes` columns and 52 rows (2) | confirmed | 13/13 matched; the 9 columns and 52 rows match |
| 16 | A `meta.json`-only chat has `hasConversation` false (2) | confirmed | Read on the copy |
| 17 | codeburn: `blobEncryptionKey` "never read"; root fields 1, 9, 26; roots merged in rowid order; `<timestamp>` tag; `conversation_summaries`; stores "record no token counts" (10) | confirmed | Read in the browser; quotes: "a `blobEncryptionKey` that is never read", "Every root is merged in rowid order", "transcripts and `store.db` record no token counts" |
| 18 | xurl-core 0.0.27 `cursor.rs`: `meta` key `'0'`, `latestRootBlobId`, 32-byte ref check against the blob id set (4.1, 10) | confirmed | Read in the browser: `SELECT value FROM meta WHERE key = '0' LIMIT 1`, `latest_root_blob_id`, `if length == 32` then `known_blob_ids.contains(...)` |
| 19 | vibe-replay lists the storage layers and is not an official spec (10) | confirmed | Quote: "this is a reader-oriented map of observed local storage, not an official Cursor storage specification" |
| 20 | `encrypted_model` is a 307-char string on every turn (4.3, 5.3) | **refuted** | 32 of the 38 final turn records have 307 chars; the others have 134, 226, 227, 268, 268 and 308. A parser must not assume a fixed length |
| 21 | In `ai-code-tracking.db` "the other tables" are empty (2) | **refuted** | `tracking_state` has 1 row; the other four tables are empty |
| 22 | Section 8 item 8 path `~/.cursor/projects/*/agent-transcripts/<agentId>.jsonl` | **refuted** | The files are at `agent-transcripts/<id>/<id>.jsonl`, as section 2 says; item 8 contradicts section 2 |
| 23 | `agent-transcripts` lines are `{"role", "message": {"content": [...]}}` (2) | **refuted (partly)** | 350 of 357 lines have that shape; 7 lines have only `{type, status}`. The "no timestamps or ids per line" part holds |
| 24 | All 13 `-shm` files have a recent mtime "from some earlier reader" (8) | unverifiable | The mtimes are all the same date, but nothing shows what wrote them (Cursor CLI, another reader, or a backup tool) |
| 25 | Users report "missing blobs" on the Cursor forum (7) | unverifiable | The document says it saw this in search results only; the forum thread was not read by the author or by me |

### Privacy leak check

No leak. Checked by `leak_check.py`, which collects 2,909 identifiers from the corpus copy (agent
ids, workspace hashes, chat names, `meta.json` titles and `cwd` path parts, `prompt_history.json`
entries, request ids, blob ids, `blobEncryptionKey`, and fragments of user message text) and
searches the document for each: 0 hits. Pattern scan: 0 emails, 0 UUIDs, 0 hex strings of 32 or
more characters, 0 `/Users/` paths, 0 key-like strings. The `~/` paths are generic layout paths.
Model names and CLI build ids are not personal. Nothing was redacted.

### Gaps against the brief and in the findings

1. **Transcripts with no store.** 18 `agent-transcripts` entries exist, but only 13 match a
   `store.db`. Five sessions exist only as transcripts. An
   ingest that treats `store.db` as the only primary record misses them; the document does not
   mention them.
2. **Live stores and copy consistency.** During this verification a new chat appeared under
   `~/.cursor/chats` (a 4 KiB `store.db` with a 222 KB `-wal`, written while a CLI session was
   running). Copying `store.db`, `-wal` and `-shm` as three separate file copies is not atomic while
   the CLI writes. The document does not cover this. A suggestion for RFC-0003: hash, copy, re-hash,
   and retry until the hashes are stable, or flag the ingest as "copied while live".
3. **Cursor IDE `agentKv`.** The brief allowed the IDE `state.vscdb` "unless trivially the same
   format". The [vibe-replay blog][vibe] lists an `agentKv` key family ("Request-level messages and
   provider metadata") in `cursorDiskKV`. Nobody checked whether it holds the same content-addressed
   blobs. That is unknown.
4. **Brief assumptions A1 and A2** are answered in the text (content-addressed SHA-256 with mixed
   JSON, protobuf and raw blobs; `meta.json` only in the 2026-11 build, title optional), but not
   marked verified or falsified.
5. **Sources not read:** the sidecar Go adapter and the forum thread (both "search results only").
   The sidecar adapter is the only other independent parser the document names.
6. **PoC location.** The PoC and fixture builder live only in untracked scratch. They do not carry
   over to another machine until they move into the repo (recommendation 9).
7. **Build inventory.** `~/.local/share/cursor-agent/versions/` also holds two hidden partial
   builds (`.2026.06.15-...` and `.2026.06.20-...`) not listed in section 2. This matters only for
   inferring which builds wrote a chat.
8. **Not verified by me:** the 36 ms offset of field 26, the `ShellSuccess.execution_time` example,
   `ThinkingMessage` 4 minus 3 equals 2, the `systemPromptFingerprint` keys, image hex inlining, and
   Windows and Linux paths (the document marks the last as unverified itself).
