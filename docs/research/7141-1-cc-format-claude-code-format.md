# Claude Code transcript format: fields, provenance, duplication and edge cases

**Intent**: **Purpose**: Give the authors of RFC-0001 (architecture) and
RFC-0002 (data model and provenance) an evidence-backed description of the
Claude Code JSONL transcript format as it exists in the viewsesh seed corpus:
every record type, the field paths and value shapes of each, the fields that
carry telemetry and provenance, how the corpus duplicates itself, and the
malformed and edge cases a parser must survive, so the parser and the
provenance model can be specified test-first. **Scope**: Claude Code
transcripts (`~/.claude/projects/<dir>/<session>.jsonl`, their `subagents/`
files and sidecars) and the dotprofile archive of them. NOT parser code. NOT
other harnesses (Cursor, Antigravity, Codex, Gemini: missions 7141-2 and
7141-3). NOT the storage or UI stack choice (mission 7141-4). **Audience**:
session commander 7141 and the RFC authors; the verifiers of mission
7141-6; whoever writes the parser and its fixtures.

- Version: v1.5 (2026-12-09), mission 4305-4-errata-a: a `Since` marker
  on the workflow journal's keys (section 3). v1.4 (2026-12-08), mission
  7141-1-cc-format; v1.1 to v1.3 are format-only doc reviews (7141-16), no
  finding changed; v1.4 adds errata markers (7141-18) that point to the
  Verification section
- Verified: the Verification section at the end refutes four claims (V4 blob
  hash rule, V7 `session_id`, V8 E2 line numbers, V21 live journal count);
  read it before relying on finding 5 or sections 2, 5.1, 5.7, 8.3, 9 (E2)
  and 10 (item 5)
- Companion:
  [`7141-1-cc-format-field-catalog.json`](7141-1-cc-format-field-catalog.json),
  the machine-readable path catalog (2,920 fixed-schema paths in 90 record
  groups, with presence, value types, string formats and harness-vocabulary
  enums)
- Content rule: no transcript content appears here. Values are shown as
  shapes (`<uuid>`, `<iso8601>`, `<string len N>`); enums are listed only
  where the values are Claude Code vocabulary (record types, subtypes, model
  ids, stop reasons). Project directory names are never named.

## 1. Key findings

1. The corpus is 2,175 Claude Code transcript files (1,641 archive + 534
   live), 1,151,072 lines, 6.04 GB, written by 62 Claude Code versions from
   2.1.45 to 2.1.339, 2026-02-18 to 2026-12-08.
2. There are 30 Claude Code record `type` values (32 counting the two shapes
   of the non-Claude-Code files, finding 13); 42 `attachment` subtypes, 9
   `system` subtypes and 7 `progress` subtypes. Only 5 types form the message
   tree (`user`, `assistant`, `attachment`, `system`, `progress`); the other
   25 are session metadata with no `uuid`.
3. Assumption A2 is falsified: 25 Claude Code record types carry no `uuid`
   and 18 carry no `timestamp` (section 6). There are no `summary` records in
   this corpus.
4. The format drifts hard across versions: `progress` records stop at 2.1.84,
   `attachment` records start at 2.1.145, the `api-request` family starts at
   2.1.301. A parser must keep unknown types and unknown fields, never drop
   them.
5. Claude Code 2.1.301+ logs the exact API request payloads
   (`api-request`, `api-request-blob`, `api-request-shape`). Blob `hash` is
   SHA-256 over the message serialized with sorted keys, compact separators
   and UTF-8 (verified 400 of 400), so viewsesh can prove a logged payload is
   unaltered. (Erratum v1.4: the rule is incomplete; 141,917 of 142,575 blobs
   match it, and the other 658, all with string `message.content`, match only
   after that string is wrapped as `[{"type": "text", "text": <content>}]`;
   see Verification V4.)
6. Subagent records carry the parent session's `sessionId` (the dominant
   `sessionId` of 1,783 of 1,783 agent files matches a main session; in the
   live store it equals the parent session directory in 511 of 511), plus
   their own `agentId` and `isSidechain: true`. That is the primary parent
   link; structured links from the parent (`toolUseResult.agentId`,
   `.meta.json` `toolUseId`) are partial.
7. Assumption A1 is falsified: of the 394 archive basenames (date prefix
   stripped) that appear more than once, 380 are byte-identical copies, 7 are
   prefix-growing copies (all main sessions) and 7 are divergent, all legacy
   positional `subagent-<n>` names that collide across dates (different
   agents, same name).
8. Live and archive overlap completely where both exist: 424 transcript
   identities are in both, and in all 424 the largest archive copy is
   byte-identical to the live file.
9. Deduplication by transcript identity cuts 6.04 GB to 2.16 GB; storing each
   distinct physical line once gives the same 2.16 GB (439,083 distinct of
   1,151,072 lines); per-line zlib brings that to about 0.83 GB (estimate).
10. One API response is often split across several `assistant` records (one
    content block each, same `message.id` and `requestId`, up to 29 records);
    `usage` repeats on each, so per-record summing double counts.
11. File order is not timestamp order in 1,783 of 2,175 files; the parent
    chain is the causal order, file order is the write order.
12. Malformed data is rare but real: one archive file has three unparseable
    fragment lines, one of them cut inside a multi-byte UTF-8 character,
    around a complete valid record; one zero-byte file; two live files
    vanished mid-scan.
13. Two archive files are not Claude Code at all (records `{role, message}`
    and `{type: "turn_ended"}`); they look like another harness's JSONL and
    need routing, not a crash.
14. The archive is lossy compared with the live store: it never copies
    `.meta.json`, workflow subagents (`subagents/workflows/...`), workflow
    `journal.jsonl` or `tool-results/*.txt` persisted outputs, all of which
    carry provenance.
15. Thinking text is mostly absent: 81,792 of 86,252 `thinking` blocks have
    an empty `thinking` string and only a `signature`.

## 2. Corpus and method

| Root | Files (.jsonl) | Bytes | Lines | Layout |
|------|---------------:|------:|------:|--------|
| archive (`<dotprofile>/sessions/`) | 1,641 | 4.60 GB | 883,553 | flat: `<project>/<YYYY-MM-DD>_<sid8>.jsonl`, `<YYYY-MM-DD>_<sid8>_agent-<agentId>.jsonl`, legacy `<YYYY-MM-DD>_<sid8>_subagent-<n>.jsonl` |
| live (`~/.claude/projects/`) | 534 (+1 `journal.jsonl`) (Erratum v1.4: undercounts workflow `journal.jsonl` files; at least five predate the scan; see Verification V21.) | 1.44 GB | 267,519 | `<encoded-cwd>/<sessionId>.jsonl`, `<encoded-cwd>/<sessionId>/subagents/agent-<agentId>.jsonl` (+ `.meta.json`), `.../subagents/workflows/wf_<id>/agent-<agentId>.jsonl` (+ `.meta.json`, `journal.jsonl`), `<sessionId>/tool-results/<id>.txt` |

Counts are from the second full scan (2026-12-08); the live store changed
between scans, so live numbers move by a few records.

**Method.** Every file was streamed line by line with Python 3 stdlib scripts;
no file was loaded whole and no content value was printed. Each line was
hashed (BLAKE2b-64 for line identity, SHA-256 per file), parsed, and walked
to build a path catalog per record type and per subtype; dynamic object keys
(tool-use ids, UUIDs, hex ids, paths) were normalized to `<tool_use_id>`,
`<uuid>`, `<hex>`, `<key>`. Relationship checks (split messages, parent
chains, agent linkage, API-request hashes) ran on random samples of 250 to
300 files or on the whole corpus, as stated in each section. The scripts are
in `.scratch/session-7141-1-cc/` (gitignored): `inventory.py`, `catalog.py`,
`dedup.py`, `dedup2.py`, `dedup3.py`, `integrity.py`, `probe.py` to
`probe7.py`, `space.py`, `typever.py`, `sidecars.py`, `export_catalog.py`.
The archive's naming rules come from the harvester source, aitools
`scripts/ait-harvest.py` (`transcript_date`, lines 342-351;
`archive_claude_session`, lines 683-766; `_archive_subagents`, lines
769-822).

**Not read.** Message text, tool inputs and outputs (only their shapes), the
other stores under `~/.claude/` (`file-history/`, `history.jsonl`,
`telemetry/`, `sessions/`, `shell-snapshots/`, `paste-cache/`), which exist
on this machine and are raised in section 11, question 3.

## 3. Files and sidecars

| Artifact | Where | Archived? | Provenance value |
|----------|-------|-----------|------------------|
| Main transcript | `projects/<encoded-cwd>/<sessionId>.jsonl` | yes, renamed `<date>_<sid8>.jsonl`; date = file mtime (UTC) at archive time | the session |
| Subagent transcript | `<sessionId>/subagents/agent-<agentId>.jsonl` | yes, `<date>_<sid8>_<stem>.jsonl` | sidechain work, nested agents land flat in the same directory |
| Subagent metadata | `agent-<agentId>.meta.json` | no | `agentType`, `description`, `spawnDepth`, `parentAgentId`, `toolUseId` (link to the spawning tool call), `requestShape` (foreground/background), `model`, `worktreePath`, `worktreeBranch`, `workflowPhase`, `finished`, `revivedAt` |
| Workflow subagents | `subagents/workflows/wf_<id>/agent-<agentId>.jsonl` | no (the harvester's glob is not recursive) | 108 live files, absent from the archive |
| Workflow journal | `subagents/workflows/wf_<id>/journal.jsonl` | no | records `{type: launched\|started\|result, agentId, key, label, phase, result}` (Since 2026-12-09: the keys vary by line type. Mission 7141-41-fixtures found that a `launched` line holds only `type`; its generator, following the key order of local files, writes `started` lines with `key`, `agentId`, `label` and `phase`, and `result` lines with `key`, `agentId` and `result`: `fixtures/synthetic/generators/claude-code/layouts.ts` lines 208 to 212 and 261.) |
| Persisted tool output | `<sessionId>/tool-results/<id>.txt` | no | full output of large tool results (30 KB to 29 MB here); referenced by `toolUseResult.persistedOutputPath` (632 files mention `tool-results/`) |

The `<encoded-cwd>` directory name replaces `/` with `-`, which cannot be
reversed when a path contains `-`; use the records' `cwd` field instead.

`.meta.json` key presence (513 files): `agentType` 100% (`general-purpose`,
`workflow-subagent`), `description` 100%, `requestNonInteractive` 100%,
`requestShape` 100%, `spawnDepth` 100%, `toolUseId` 79%, `launchedWithDefaults`
79%, `finished` 78%, `parentAgentId` 66%, `workflowPhase` 21%, `isBuiltIn`
20%, `pickedEffortModel` 19%, `revivedAt` 2%, `model` 1%, `worktreePath` 1%,
`spawnedWithWorktree` 1%, `inWorkflowRun` 1%, `inheritedWorktreePath`,
`worktreeBranch`, `effort` (under 1%).

## 4. Record types

| `type` | Records | % records | Files | `uuid` | `timestamp` | Version range seen | Role |
|--------|--------:|----------:|------:|:------:|:-----------:|--------------------|------|
| `assistant` | 342,127 | 29.72 | 2,130 | yes | yes | 2.1.45 .. 2.1.339 | model output, one content block per record |
| `user` | 234,868 | 20.40 | 2,158 | yes | yes | 2.1.45 .. 2.1.339 | human prompt, tool result, injected meta prompt |
| `attachment` | 160,757 | 13.97 | 1,889 | yes | yes | 2.1.145 .. 2.1.339 | harness context injected into the turn (42 subtypes) |
| `api-request-blob` | 142,396 | 12.37 | 1,806 | no | no | 2.1.301 .. 2.1.339 | content-addressed message of an API request |
| `api-request` | 123,575 | 10.74 | 1,806 | no (`id`) | yes | 2.1.301 .. 2.1.339 | one API call: params plus base/keep/tail blob references |
| `progress` | 64,013 | 5.56 | 216 | yes | yes | 2.1.45 .. 2.1.84 | streaming progress of tools, hooks, agents (7 subtypes) |
| `queue-operation` | 17,177 | 1.49 | 203 | no | yes | 2.1.45 .. 2.1.339 | prompt queue enqueue/dequeue/remove/popAll |
| `system` | 8,940 | 0.78 | 333 | yes | yes | 2.1.45 .. 2.1.331 | harness events (9 subtypes) |
| `file-history-snapshot` | 8,779 | 0.76 | 362 | no (`messageId`) | no | 2.1.45 .. 2.1.339 | file backup state per message |
| `last-prompt` | 7,041 | 0.61 | 210 | no | no | 2.1.69 .. 2.1.339 | last prompt and `leafUuid` |
| `mode` | 6,738 | 0.59 | 105 | no | no | 2.1.147 .. 2.1.339 | session mode |
| `permission-mode` | 6,636 | 0.58 | 105 | no | no | 2.1.145 .. 2.1.339 | permission mode changes |
| `ai-title` | 6,510 | 0.57 | 93 | no | no | 2.1.146 .. 2.1.339 | generated session title |
| `atis-latch` | 6,022 | 0.52 | 59 | no | no | 2.1.185 .. 2.1.339 | internal latch (`atis`: empty or 16-hex) |
| `pr-link` | 3,854 | 0.33 | 18 | no | yes | 2.1.71 .. 2.1.325 | pull request linked to the session |
| `session-owner` | 2,999 | 0.26 | 40 | no | no | 2.1.305 .. 2.1.339 | account and organization UUIDs |
| `api-request-shape` | 2,799 | 0.24 | 1,806 | no | yes | 2.1.301 .. 2.1.339 | system prompt and tool definitions by `shapeHash` |
| `agent-name` | 1,925 | 0.17 | 11 | no | no | 2.1.146 .. 2.1.318 | session or agent name |
| `frame-link` | 1,372 | 0.12 | 6 | no | yes | 2.1.301 .. 2.1.318 | artifact frame link |
| `file-history-delta` | 1,181 | 0.10 | 46 | no | yes | 2.1.301 .. 2.1.339 | one file backup |
| `artifact-autoreact-ledger` | 565 | 0.05 | 6 | no | no | 2.1.301 .. 2.1.318 | artifact watch state |
| `tools-used` | 335 | 0.03 | 42 | no | no | 2.1.305 .. 2.1.339 | tool names used |
| `data-flow-records` | 281 | 0.02 | 16 | no | no | 2.1.325 .. 2.1.339 | data-flow tracking records |
| `cost-state` | 104 | 0.01 | 48 | no | no | 2.1.185 .. 2.1.330 | cumulative cost and token totals per model |
| `artifact-comment-monitor` | 27 | 0.00 | 6 | no | no | 2.1.301 .. 2.1.318 | artifact comment monitor state |
| `api-request-route` | 10 | 0.00 | 1 | no | no | 2.1.339 | provider and credential kind |
| `custom-title` | 10 | 0.00 | 1 | no | no | 2.1.156 | user-set title |
| `data-flow-incomplete` | 9 | 0.00 | 6 | no | no | 2.1.325 .. 2.1.331 | data-flow gaps |
| `continued-in` | 7 | 0.00 | 7 | no | yes | 2.1.301 .. 2.1.306 | forward link to the session that continued this one |
| `derived-from` | 2 | 0.00 | 2 | no | no | 2.1.325 .. 2.1.331 | backward link (`via: resume`) |
| `<no type>` | 8 | 0.00 | 2 | no | no | none | not Claude Code (section 9, E6) |
| `turn_ended` | 2 | 0.00 | 2 | no | no | none | not Claude Code (section 9, E6) |

Total 1,151,069 parsed records (plus 3 unparseable lines). "Role" is
inferred from field names and shapes, not from documentation. Version ranges
are the lowest and highest `version` found in files containing the type, an
approximation for types that carry no `version` of their own.

Subtypes and their record counts:

- `attachment.type` (42): `total_tokens_reminder` 79,350; `nested_memory`
  23,076; `deferred_tools_record` 13,772; `hook_success` 7,942;
  `queued_command` 4,371; `prompt_snapshot` 3,674; `skill_listing` 1,954;
  `mcp_instructions_delta` 1,944; `deferred_tools_delta` 1,943; `date` 1,914;
  `instructions` 1,911; `auto_mode` 1,884; `environment` 1,865; `model`
  1,841; `session_context` 1,841; `remote_session_change` 1,839;
  `credential_org` 1,838; `hook_additional_context` 1,717;
  `agent_listing_delta` 1,431; `command_permissions` 1,338; `task_reminder`
  1,137; `edited_text_file` 996; `read_truncation_notice` 365;
  `silent_turn_reminder` 278; `skill_mention` 109; `structured_output` 102;
  `file` 84; `task_status` 66; `workflow_keyword_request` 28;
  `hook_non_blocking_error` 23; `compact_file_reference` 22;
  `invoked_skills` 21; `hook_system_message` 19; `plan_mode_exit` 14;
  `session_cron_carry` 13; `date_change` 9; `ultrathink_effort` 8;
  `thinking_drop` 6; `plan_mode` 5; `ultra_effort_enter` 4; `dynamic_skill`
  2; `plan_file_reference` 1.
- `system.subtype` (9): `turn_duration` 4,101; `stop_hook_summary` 4,068;
  `local_command` 255; `away_summary` 238; `informational` 99;
  `compact_boundary` 85; `model_refusal_no_fallback` 68; `api_error` 24;
  `scheduled_task_fire` 2.
- `progress.data.type` (7): `agent_progress` 35,201; `hook_progress` 22,310;
  `bash_progress` 5,634; `mcp_progress` 666; `query_update` 99;
  `search_results_received` 99; `waiting_for_task` 4.
- `queue-operation.operation`: `enqueue` 8,634; `remove` 6,751; `dequeue`
  1,758; `popAll` 34.
- `assistant` content blocks: `tool_use` 216,002, `thinking` 86,252, `text`
  39,891; all but 7 records hold exactly one block type.
- `user` content: string 17,036 records; array of blocks otherwise; block
  types `tool_result` 215,929, `text` 1,958, `image` 42, `document` 1; nested
  `tool_result.content[]` block types `text`, `tool_reference`, `image`,
  `document`.

## 5. Field catalog

Presence is the share of records of that type that contain the path. Types:
`str`, `int`, `float`, `bool`, `null`, `obj`, `arr`. String formats:
`uuid`, `iso8601`, `msg_id` (`msg_...`), `req_id` (`req_...`),
`tool_use_id` (`toolu_...`), `semver`, `url`, `path`, `hex`, `base64`,
`ident` (short token), `text`. The full list, including every attachment,
system and progress subtype and `toolUseResult` keys, is the companion JSON.

### 5.1 Envelope of the message-tree records

| Path | user | assistant | attachment | system | progress | Shape |
|------|-----:|----------:|-----------:|-------:|---------:|-------|
| `type` | 100 | 100 | 100 | 100 | 100 | `ident` |
| `uuid` | 100 | 100 | 100 | 100 | 100 | `<uuid>` |
| `parentUuid` | 100 (null at roots) | 100 | 100 (null at roots) | 100 (null at roots) | 100 | `<uuid>` or null |
| `logicalParentUuid` | - | - | - | 1 (compact_boundary) | - | `<uuid>` |
| `timestamp` | 100 | 100 | 100 | 100 | 100 | `<iso8601>` UTC, ms, `Z` (24 chars) |
| `sessionId` | 100 | 100 | 100 | 100 | 100 | `<uuid>` |
| `session_id` | 7 | 8 | 5 | 21 | - | `<uuid>`; equals `sessionId` in 7,633 of 7,654 sampled records (Erratum v1.4: corpus-wide only 49,094 of 53,646 records carrying both are equal (91.5%); the two fields are not aliases; see Verification V7.) |
| `version` | 100 | 100 | 100 | 100 | 100 | `<semver>` Claude Code version |
| `cwd` | 100 | 100 | 100 | 100 | 100 | `<path>` (absolute; contains the OS user name) |
| `gitBranch` | 100 | 100 | 100 | 100 | 100 | `<string>` (`HEAD` when detached) |
| `userType` | 100 | 100 | 100 | 100 | 100 | `external` (only value) |
| `entrypoint` | 90 | 90 | 100 | 83 | 22 | `cli`, `remote_mobile`, `sdk-cli`, `claude-desktop` |
| `isSidechain` | 100 | 100 | 100 | 100 | 100 | `bool`; true in subagent files |
| `agentId` | 77 | 77 | 93 | - | - | 17-char hex starting `a` |
| `slug` | 89 | 88 | 91 | 74 | 99 | `<string len <=40>` three-word session slug |
| `sessionKind` | 56 | 56 | 77 | 24 | - | `bg` |
| `requestId` | - | 100 | - | 1 | - | `<req_id>` |
| `dataFlowOn` | <1 | <1 | <1 | 1 | - | `true` |
| `toolLimits` | <1 | <1 | <1 | - | - | `{disallowedTools[], tools[]}` |
| `message` | 100 | 100 | - | - | - | object |

### 5.2 `assistant`

`message` follows the Anthropic Messages API response shape:
`message.id` (`<msg_id>`; 16 sampled records carry a `<uuid>` instead, and
16 sampled records have `model: "<synthetic>"`, likely the same records, not
verified), `message.type` = `message`, `message.role` = `assistant`,
`message.model`, `message.content[]` (one block per record in practice),
`message.stop_reason` (`tool_use`, `end_turn`, `refusal`, `stop_sequence`,
or null), `message.stop_sequence`,
`message.stop_details` (`type: refusal`, `category`, `explanation`,
`fallback_has_prefill_claim`, 0.1%), `message.usage`,
`message.container` (null), `message.context_management`
(`applied_edits[]`), `message.diagnostics` (`cache_miss_reason`),
`message.input_transformations[]` (`type: thinking_dropped`, `reason`,
`path`), `message.safeguard_results[]`.

`message.model` values: `claude-opus-5-5` 290,188; `claude-opus-4-6`
43,476; `claude-opus-4-8` 5,334; `claude-sonnet-4-6` 1,256;
`claude-opus-4-7` 563; `claude-sonnet-5-5` 458; `claude-fable-5-2` 314;
`claude-haiku-4-5-20251001` 208; `<synthetic>` 166; `claude-fable-5` 124;
`claude-opus-5` 40.

`message.usage`: `input_tokens`, `output_tokens`,
`cache_creation_input_tokens`, `cache_read_input_tokens` (all 100%, int),
`cache_creation` (obj: `ephemeral_5m_input_tokens`,
`ephemeral_1h_input_tokens`), `service_tier` (`standard`), `speed`
(`standard`, 92%), `inference_geo` (`global`, `not_available`, empty),
`server_tool_use` (44%; `web_search_requests`, `web_fetch_requests`),
`iterations[]` (44%), `output_tokens_details` (36%; `thinking_tokens`),
`fallback_credit` (36%, null).

Content blocks: `text` (`text`), `thinking` (`thinking`, `signature`
base64 up to 121 KB), `tool_use` (`id` `<tool_use_id>`, `name`, `input`
open schema per tool, `caller.type` = `direct`).

Record-level telemetry beside `message` (presence): `requestedModel` 85%,
`advisorModel` 85%, `effort` 85% and `perTurnEffort` 85% (`low`, `medium`,
`high`, `max`), `apiBlockIndex` 85% (block position in the response),
`requestRef` 85% (`<uuid>` = `api-request.id`; resolved 33,288 of 33,298
sampled), `serverClassifierRequest` 85% (`<uuid>`), `attributionAgent` 77%
(`general-purpose`, `workflow-subagent`, `Explore`, `claude`),
`attributionSkill` 19%, `attributionMcpServer` 2%, `attributionMcpTool` 2%,
`wireToolInputs` 55% (object keyed by `<tool_use_id>`: the tool input as
sent on the wire), `wireIngestContext` (keyed by `<tool_use_id>`: `cwd`),
`promptCacheRequested` 25% (`5m`, `1h`), `madeBy` 23% (`model`, `other`),
`thinkingDisplay` 23%, `thinkingDurationMs` 23%, `toolInputStreamMs` 16%;
rare error fields: `error`, `isApiErrorMessage`, `apiError`,
`apiErrorStatus` (429), `apiErrorParams.rate_limit_info.*`, `quotaLimits.*`
(`rateLimitType`, `resetsAt` epoch seconds, `overageStatus`, ...),
`refusedMessageId`, `refusingModel`, `failedResponseHadNoToolCall`,
`staysIfReplyIsCut`.

### 5.3 `user`

`message.role` = `user`; `message.content` is a string (typed or injected
prompt) or an array of `tool_result` (`tool_use_id`, `content` string or
array, `is_error`), `text`, `image` (`source.type` = `base64`,
`source.media_type`, `source.data`), `document` blocks.

Record-level fields: `promptId` 92% (`<uuid>`, groups the records of one
prompt turn), `sourceToolAssistantUUID` 92% (`<uuid>` of the assistant
record that made the tool call; resolved to an `assistant` record in
24,296 of 24,296 sampled), `toolUseResult` 89% (object, string or array;
the structured tool result, over 100 top-level keys across tools, e.g. `stdout`,
`stderr`, `interrupted`, `isImage`, `filePath`, `file.*`, `structuredPatch[]`,
`originalFile`, `oldString`, `newString`, `userModified`, `bashEditDiff`,
`gitOperation`, `agentId`, `totalTokens`, `totalDurationMs`,
`persistedOutputPath`, `persistedOutputSize`, `status`, `task_type`),
`permissionDecision` 79% (`decision` accept/reject, `source`
config/hook/user_temporary/user_permanent/user_reject, `reasonType`
classifier/subcommandResults/mode/hook/other/rule, `reasonCode`,
`ruleSource`, `grantScope`, `classifierCategory`), `serverClassifierContext`
45% (`request` `<uuid>`, `context`), `sandboxed` 11%, `isMeta` 4%,
`permissionMode` 3% (`acceptEdits`, `auto`, `default`, `plan`,
`bypassPermissions`), `origin` 3% (`kind`
task-notification/peer/human/coordinator; `from` agent id, `producer`,
`runId`, `senderTaskId`, `handback`, `handbackReportText`, `body`,
`name`), `joinedNotice*` 1%,
`promptSource` 1% (`typed`, `system`, `sdk`, `queued`), `toolEndsTurn` 1%,
`turnOrigin` 1%, `turnPosition` 1% (`promptIndex`, `turnIndex`),
`turnCompanion` 1%, `toolDenialKind` 1%, `sourceToolUseID` 1%,
`mcpCallNotReadOnly`, `isCompactSummary` and `isVisibleInTranscriptOnly`
(85 each, the compaction summary), `isVirtual`, `interruptedMessageId`,
`imagePasteIds`, `planContent`, `textAuthors[]` (`author`, `block`, `from`,
`to`, `sum`), `thinkingMetadata.maxThinkingTokens`, `todos`,
`queue*` flags, `rowSource`, `turnPromptId`, `usageLimitNote`,
`userFeedback`, `refusedMessageId`, `mcpMeta.structuredContent`,
`toolResultScreened`, `brief`.

### 5.4 `attachment`

Envelope as in 5.1, plus `attachment` (object with `type`), `rendered[]`
(82%; `content`, the text the model saw), `renderedRole` (`system`, `user`),
`renderedInHumanTurn[]` (2%), `renderedBesideToolResult` (1%). Payload keys
per subtype (selection; all in the companion JSON):

| Subtype | Payload keys |
|---------|--------------|
| `hook_success` | `hookName`, `hookEvent`, `toolUseID`, `command`, `exitCode`, `durationMs`, `stdout`, `stderr`, `content`, `hookKinds` |
| `hook_non_blocking_error` | `hookName`, `hookEvent`, `toolUseID`, `command`, `exitCode`, `durationMs`, `stdout`, `stderr` |
| `hook_additional_context`, `hook_system_message` | `hookName`, `hookEvent`, `toolUseID`, `content` |
| `queued_command` | `prompt`, `commandMode`, `delivery_id`, `source_uuid`, `origin`, `runId`, `timestamp`, `isMeta`, `usage`, `toolsUsedDelta`, `humanTurn` |
| `environment` | `snapshot` (obj), `changes[]` |
| `session_context` | `context` (obj), `changed`, `reason` |
| `model` | `identity` (obj), `text` |
| `credential_org` | `organizationUuid` |
| `remote_session_change` | `commit`, `pr`, `url`, `managedCommit`, `managedPr`, `sendUserFileHint` |
| `command_permissions` | `allowedTools[]` |
| `auto_mode` | `bypass`, `bashFirst`, `steerOnly`, `autoModeConsentFlow`, `finishExposedWork`, ... |
| `nested_memory`, `instructions` | `path`, `displayPath`, `content` / `files[]`, `changed`, `reason` |
| `edited_text_file`, `file`, `compact_file_reference` | `filename`, `displayPath`, `snippet` / `content`, `rereadEntry`, `savedCopyFraming` |
| `prompt_snapshot` | `systemPrompt[]`, `tools[]`, `contextRendering`, `cliPrefix`, `inlineTools`, ... |
| `deferred_tools_delta`, `deferred_tools_record`, `mcp_instructions_delta`, `skill_listing`, `agent_listing_delta` | added/removed names, definitions, `digests[]`, `entries[]`, `toolInputCopies[]` |
| `thinking_drop` | `model`, `requestId`, `querySource`, `blockHashes[]`, `thinkingBlocksSent`, `thinkingTurnsSent` |
| `task_status` | `taskId`, `taskType`, `status`, `description`, `outputFilePath`, `deltaSummary` |
| `date`, `date_change` | `date`, `changed` / `newDate` |

### 5.5 `system`

Envelope plus `subtype`, `level` (`info`, `notice`, `warning`, `error`,
`suggestion`), `isMeta`, `content`. Per subtype: `turn_duration`
(`durationMs`, `messageCount`, `pendingBackgroundAgentCount`,
`pendingWorkflowCount`); `stop_hook_summary` (`hookCount`, `hookInfos[]`
with `command` and `durationMs`, `hookErrors[]`, `preventedContinuation`,
`stopReason`, `hasOutput`, `toolUseID`); `compact_boundary`
(`compactMetadata.trigger` manual/auto, `preTokens`, `postTokens`,
`durationMs`, `cumulativeDroppedTokens`, `preservedSegment`,
`preservedMessages`, `preCompactDiscoveredTools[]`, plus
`logicalParentUuid`); `api_error` (`error`, `cause`, `retryAttempt`,
`maxRetries`, `retryInMs`); `model_refusal_no_fallback`
(`apiRefusalCategory`, `apiRefusalExplanation`, `originalModel`,
`refusedUserMessageUuid`, `requestId`); `local_command` (`commandRun`,
`isDisplayOnly`); `away_summary`, `informational`, `scheduled_task_fire`
(`content`).

### 5.6 `progress` (2.1.45 to 2.1.84)

Envelope plus `toolUseID`, `parentToolUseID` and `data` with `data.type`:
`agent_progress` (`agentId`, `prompt`, `message` (a nested transcript
record), `normalizedMessages[]`, `resume`); `hook_progress` (`hookName`,
`hookEvent`, `command`); `bash_progress` (`output`, `fullOutput`,
`elapsedTimeSeconds`, `totalLines`, `totalBytes`, `timeoutMs`, `taskId`);
`mcp_progress` (`serverName`, `toolName`, `status`, `elapsedTimeMs`);
`query_update`, `search_results_received` (`query`, `resultCount`);
`waiting_for_task` (`taskDescription`, `taskType`).

### 5.7 API request log (2.1.301+)

| Type | Fields |
|------|--------|
| `api-request` | `id` `<uuid>`, `timestamp`, `version`, `sessionId`, `agentId` (92%), `querySource` (`repl_main_thread`, `agent:builtin:general-purpose`, `agent:builtin:workflow-subagent`), `params` (`model`, `max_tokens`, `betas[]` (21 beta flags), `thinking.type`/`display`, `output_config.effort`, `context_management.edits[]`, `safeguards[]` 0.1%), `cacheControl[]` (`path[]`, `value.type`/`ttl`/`scope`), `shapeHash` (64-hex), `requestDigest` (64-hex), `base` (`<uuid>` of an earlier `api-request`, 95%), `keep` (int), `tail[]` (64-hex blob hashes), `thread` (`type` create/continue, `previous_message_id`), `echoWireToolInputs` |
| `api-request-blob` | `hash` (64-hex), `sessionId`, `agentId`, `message` (`role` system/user/assistant, `content` string or blocks incl. `tool_addition` with tool definitions, `output_config`) |
| `api-request-shape` | `shapeHash`, `timestamp`, `version`, `sessionId`, `agentId`, `shape.system[]` (`type`, `text`), `shape.tools[]` (`name`, `description`, `input_schema`, `defer_loading`, `eager_input_streaming`, `type`, `model`) |
| `api-request-route` | `provider` (`anthropic`), `credential` (`login`) |

Verified relations: blob `hash` = SHA-256 hex of
`json.dumps(message, sort_keys=True, separators=(",", ":"), ensure_ascii=False)`
encoded UTF-8 (400 of 400 sampled blobs) (Erratum v1.4: incomplete; the
658 blobs with string `message.content` match only after that string is
wrapped as `[{"type": "text", "text": <content>}]`, 141,917 of 142,575
match as written; see Verification V4); `api-request.shapeHash` resolves
to an earlier `api-request-shape` in the same file (3,049 of 3,049 sampled);
`base` resolves to an `api-request` in the same file whenever present
(117,264 of 117,264, corpus-wide); `assistant.requestRef` resolves to an
`api-request.id` (33,288 of 33,298 sampled). Open: 815,010 of 1,438,953
`tail[]` hashes (57%) match no stored blob anywhere in the corpus; they may
hash content reconstructed from the transcript's own records (not verified).
`requestDigest`'s preimage is unknown.

### 5.8 Session metadata records

| Type | Fields (all carry `sessionId` unless noted) |
|------|---------------------------------------------|
| `ai-title`, `custom-title`, `agent-name` | `aiTitle` / `customTitle` / `agentName` (text) |
| `last-prompt` | `lastPrompt` (text, 97%), `leafUuid` (98%), `explicit` |
| `mode`, `permission-mode` | `mode` (`normal`), `permissionMode` |
| `session-owner` | `accountUuid`, `organizationUuid` |
| `pr-link` | `prNumber`, `prRepository`, `prUrl`, `timestamp` |
| `cost-state` | `totalCostUSD`, `totalAPIDuration`, `totalAPIDurationWithoutRetries`, `totalToolDuration`, `totalDuration`, `startTime` (epoch ms), `totalLinesAdded`, `totalLinesRemoved`, `hasUnknownModelCost`, `modelUsage.<model>.{inputTokens, outputTokens, cacheReadInputTokens, cacheCreationInputTokens, cacheCreationEphemeral5mInputTokens, cacheCreationEphemeral1hInputTokens, thinkingTokens, webSearchRequests, costUSD}` |
| `tools-used` | `tools[]` |
| `continued-in` | `continuedInSessionId`, `timestamp` |
| `derived-from` | `sessions[]` (`id`, `type` = `claude_code_session`, `via` = `resume`), `v` |
| `queue-operation` | `operation`, `timestamp`, `content` (87%), `reason` (37%; `absorbed_mid_turn`, `delivered_to_agent`), `commandUuid`, `deliveryId` |
| `file-history-snapshot` (no `sessionId`) | `messageId`, `isSnapshotUpdate`, `snapshot.{messageId, timestamp, trackedFileBackups.<path>.{backupFileName, backupTime, version, realParentDir}, hasUntrackedChanges}` |
| `file-history-delta` (no `sessionId`) | `messageId`, `snapshotMessageId`, `trackingPath`, `backup.{backupFileName, backupTime, version, realParentDir}`, `timestamp` |
| `data-flow-records`, `data-flow-incomplete` | `v`, `records[]` (`response_id`, `listed[]`, `tool_name`, `tool_use_id`, `mark_sent_by`, `touched`, `server`, ...), `codes[]` |
| `atis-latch` | `atis` |
| `frame-link` | `artifactCount`, `frameUrl`, `path`, `title`, `timestamp` |
| `artifact-autoreact-ledger`, `artifact-comment-monitor` | `v`, `accountUuid`, `artifacts.<uuid>.{...}` |

## 6. Assumption A2: uuid and timestamp coverage

Falsified. The `uuid` and `timestamp` columns of section 4 list the types
and their record counts:

- No `uuid`: 27 types, 25 Claude Code types plus the two non-Claude-Code
  shapes (`api-request` has `id` and `file-history-snapshot` has `messageId`
  instead).
- No `timestamp`: the same set minus `api-request`, `api-request-shape`,
  `queue-operation`, `pr-link`, `frame-link`, `file-history-delta` and
  `continued-in` (20 types, 18 of them Claude Code).
- Every `user`, `assistant`, `attachment`, `system` and `progress` record
  has both. No timestamp failed to parse.

## 7. Telemetry and provenance fields (objective 2)

Every field below can be shown per line. "Line" means one physical JSONL
line; several lines can belong to one API response (section 9, E10).

| Category | Fields | Where |
|----------|--------|-------|
| Physical origin | source path, file SHA-256, file size, file mtime, line number, byte offset, raw-line SHA-256 | computed at ingest (not in the record) |
| Record identity and tree | `uuid`, `parentUuid`, `logicalParentUuid`, `promptId`, `turnPromptId`, `sourceToolAssistantUUID`, `sourceToolUseID`, `toolUseID`, `parentToolUseID`, `message.content[].id` / `tool_use_id`, `leafUuid` | tree records, `last-prompt` |
| Session and agent identity | `sessionId`, `session_id`, `agentId`, `isSidechain`, `slug`, `sessionKind`, `continuedInSessionId`, `derived-from.sessions[]`, `ai-title`, `custom-title`, `agent-name`; `.meta.json` `agentType`, `parentAgentId`, `spawnDepth`, `toolUseId`, `description` | all |
| API call identity | `requestId` (`req_...`), `message.id` (`msg_...`), `requestRef` -> `api-request.id`, `serverClassifierRequest`, `apiBlockIndex`, `api-request.{shapeHash, requestDigest, base, keep, tail[]}`, `api-request-blob.hash`, `thread.previous_message_id`, `thinking.signature` | `assistant`, API log |
| Time | `timestamp` (UTC, ms), `thinkingDurationMs`, `toolInputStreamMs`, `system/turn_duration.durationMs`, hook `durationMs`, `toolUseResult.durationMs` / `totalDurationMs`, `cost-state.{startTime, totalDuration, totalAPIDuration, totalToolDuration}`, `queued_command.timestamp`, `snapshot.backupTime`, `quotaLimits.resetsAt` | various |
| Software and runtime | `version`, `entrypoint`, `userType`, `cwd`, `gitBranch`, `querySource`, `params.betas[]`, `attachment/environment.snapshot`, `api-request-route.{provider, credential}`, `toolLimits` | envelope, API log |
| Model | `message.model`, `requestedModel`, `advisorModel`, `params.model`, `effort`, `perTurnEffort`, `params.output_config.effort`, `params.thinking`, `params.max_tokens`, `refusingModel`, `originalModel`, `attachment/model.identity` | `assistant`, API log |
| Usage and cost | `message.usage.*` (input, output, cache read/creation by TTL, `service_tier`, `speed`, `inference_geo`, `server_tool_use`, `iterations`, `output_tokens_details`), `cost-state.*` including `totalCostUSD` and per-model `costUSD`, `toolUseResult.totalTokens` / `totalToolUseCount`, `promptCacheRequested` | `assistant`, `cost-state` |
| Outcome and errors | `message.stop_reason`, `stop_details`, `error`, `isApiErrorMessage`, `apiError*`, `quotaLimits`, `system/api_error`, `model_refusal_no_fallback`, `is_error` on tool results, `toolUseResult.interrupted`, hook `exitCode` / `stderr` | various |
| Authorization and control | `permissionDecision.*`, `permissionMode`, `permission-mode`, `toolDenialKind`, `sandboxed`, tool input `dangerouslyDisableSandbox`, `attachment/command_permissions.allowedTools[]`, `attachment/auto_mode`, `params.safeguards[]`, `message.safeguard_results[]`, `mcpCallNotReadOnly`, `serverClassifierContext` | `user`, `attachment`, API log |
| Authorship and attribution | `message.role`, `origin.{kind, from, producer, runId}`, `turnOrigin`, `promptSource`, `madeBy`, `textAuthors[]`, `attributionAgent`, `attributionSkill`, `attributionMcpServer`, `attributionMcpTool`, `isMeta`, `isVirtual`, `isCompactSummary` | `user`, `assistant` |
| Hooks and harness injection | `attachment/hook_*` (`hookName`, `hookEvent`, `command`, `exitCode`, `durationMs`), `system/stop_hook_summary.hookInfos[]`, `rendered[]`, `renderedRole`, `prompt_snapshot`, `nested_memory`, `instructions` | `attachment`, `system` |
| Effects on files and repos | `file-history-snapshot`, `file-history-delta`, `toolUseResult.{filePath, structuredPatch, originalFile, userModified, gitOperation, bashEditDiff, persistedOutputPath}`, `attachment/edited_text_file`, `pr-link`, `attachment/remote_session_change.{commit, pr}` | various |
| Account and personal data (redact on screenshots) | `session-owner.{accountUuid, organizationUuid}`, `credential_org.organizationUuid`, `artifact-autoreact-ledger.accountUuid`, `safeguards[].classifier_context.{user_identity, home_dir}`, `attachment.context.userEmail` (`session_context` attachments), `cwd` and every `path`-format value (OS user name), `gitBranch`, `prRepository` / `prUrl` | various |

## 8. Duplication (objective 3)

### 8.1 What duplicates, and why

| Measure | Value |
|---------|-------|
| Archive basenames, exact | 1,639 distinct of 1,641; 2 appear twice (same name in two project directories; both prefix-growing) |
| Archive basenames, date prefix stripped | 1,104 distinct; 394 appear more than once (70 groups of 4, 323 of 2, 1 of 5) |
| Those 394 groups | 376 agent byte-identical, 4 main byte-identical, 7 main prefix-growing, 7 agent divergent |
| The 7 divergent groups | all legacy `subagent-<n>` names: common prefix 0 lines, disjoint `uuid` sets: different agents that share a positional name |
| Transcript identities (content-based, section 8.3) | 907: 348 main sessions, 556 subagents, 3 unknown (zero-byte and the two non-Claude-Code files) |
| Identities with more than one file | 436: 429 all byte-identical, 7 prefix chains, 0 divergent |
| Live vs archive | 424 identities in both: largest archive copy identical to the live file in all 424; 110 live-only (108 workflow subagents, 2 main sessions not yet archived) |
| Cross-name copies of one agent | 309 identities have several archive names, one of them a legacy `subagent-<n>` name |
| Records sharing a `uuid` across sessions | 1,251 uuids appear in two or more sessions, always with different line bytes; they sit in 4 sets of related main-session files, 3 of which contain `continued-in` or `logicalParentUuid` records, consistent with resumed or continued sessions (whether the bytes differ only in `sessionId` was not checked) |
| Duplicate `uuid` within one file | none |
| Bytes | 6.04 GB total; 2.16 GB keeping the largest copy per identity; 2.16 GB as distinct lines (439,083 distinct of 1,151,072); about 0.83 GB with per-line zlib level 6 (2% sample ratio 0.383) |

Why (from the harvester source): the archive name uses the transcript's
mtime date at archive time, so a session that grows on a later day is
archived again under a new date and the older copy stays; every re-archive
of a session also re-copies all its subagent files under the new date prefix
(the byte-identical agent copies); older harvester versions named subagent
copies by position (`subagent-<n>`), which collide across dates.

### 8.2 Assumption A1

Falsified. Duplicates are mostly byte-identical subagent copies (380 of 394
groups), not prefix-growing copies (7). Divergence exists only as name
collisions, never as two diverging versions of one transcript.

### 8.3 Proposed dedup keys

| Level | Key | Rule |
|-------|-----|------|
| Byte object | SHA-256 of the raw file bytes | identical file already held: record a new observation (path, size, mtime, sha256, machine, ingest time), store nothing else |
| Transcript identity | `cc:<sessionId>:main` for a main file (records with `isSidechain: false`); `cc:<sessionId>:<agentId>` for a subagent file (exactly one `agentId`) | derived from content, never from the file name; dominant `sessionId` when a file holds more than one (11 files do) |
| Transcript version | the ordered list of raw-line hashes | new copy whose list starts with the held list: "grown", append the new lines; held list starts with the new list: older copy, observation only; neither: keep both versions, flag "divergent" |
| Physical line | SHA-256 of the raw line bytes (without the newline) | store each distinct line once; a transcript version is a list of line hashes |
| Logical record | `(sessionId, agentId or main, uuid)` for tree records; `(transcript identity, ordinal, line hash)` for records without `uuid` | the same `uuid` under another `sessionId` is a different record, linked as "copied from" |
| API message | `(requestId, message.id)` | groups split `assistant` records; count `usage` once per group |
| API payload | `api-request-blob.hash` as written by Claude Code | verify by recomputing; reuse as the blob key (Erratum v1.4: wrap string `content` as one `text` block before recomputing; see Verification V4.) |

## 9. Edge cases a parser must handle (objective 4)

| # | Case | Seen in corpus | Required behaviour |
|---|------|----------------|--------------------|
| E1 | Zero-byte file | 1 | ingest as an empty transcript with an observation; no crash |
| E2 | Unparseable fragment lines inside a file | 1 archive file of 1,175 lines: line 298 starts with `{` and breaks at byte 525, where a 3-byte UTF-8 character is cut after `e2 80`; lines 299 and 301 start mid-value; line 300 between them is a complete valid `assistant` record. (Erratum v1.4: in 1-based numbering the bad lines are 299, 300 and 302, the valid line is 301, and the invalid UTF-8 starts at 0-based byte 526 with `e2`; see Verification V8.) Consistent with an interleaved or interrupted write (cause not verified) | never abort; quarantine each bad line with its raw bytes, line number and offset; keep parsing the next line; report the file as damaged |
| E3 | Last line without newline (file being written) | 0 here | treat as possibly partial; re-read on growth; never mark the file final |
| E4 | File vanishes or grows between listing and reading | 2 live files vanished mid-scan | stat, read, hash in one pass; record the size read; tolerate ENOENT |
| E5 | Huge lines | max 2.1 MB; 42 lines over 1 MB in 22 files; median per-file maximum 213 KB; base64 strings up to 1.85 MB; `signature` up to 121 KB; tool output strings up to 826 KB | stream; no fixed line buffer; lazy rendering of large fields |
| E6 | Non-Claude-Code JSONL in a Claude Code folder | 2 archive files: `{role, message.content[]}` records with tool name `Shell`, and `{type: "turn_ended", status}` | sniff each file; route to another parser (likely the Cursor agent CLI format: mission 7141-2) or mark "unknown format" |
| E7 | Records without `uuid` / `timestamp` | 25 / 18 Claude Code types | key by ordinal and line hash; place in file order |
| E8 | More than one `sessionId` in a file | 11 files (10 subagent files with two session ids, 1 main file with one foreign record) | keep per-record `sessionId`; identity uses the dominant one; flag |
| E9 | Polymorphic fields | `message.content` string or array; `tool_result.content` string or array; `toolUseResult` object, string or array; `run_in_background` `true` or `"true"`; `pageId` int or string; `parentUuid` null; `stop_sequence` null or `""` | union types in the schema; never coerce on ingest |
| E10 | One API response split over several records | 106,802 of 148,590 `message.id`s span 2 to 29 records; same `requestId`; `usage` identical in 84% of split ids, different in 16% (300-file sample) | group by `message.id`; do not sum usage per record; which record's usage is final is not verified (section 11, question 8) |
| E11 | Compaction | 85 `compact_boundary` (root with `parentUuid: null` and `logicalParentUuid`), 85 `isCompactSummary` user records; 18 `logicalParentUuid` unresolved in-file | link across the boundary; show the boundary; tolerate unresolved logical parents |
| E12 | `parentUuid` pointing outside the file | 15 records in 12 files | keep as a dangling link, flag |
| E13 | Several roots per file | 300-file sample: 294 files have 1 root, 3 have 2, 2 have 4, 1 has none; roots are `user` (282), `attachment/hook_success` (10), `progress` (7), `system/compact_boundary` (5), `system/local_command` (4) | a forest, not a tree |
| E14 | Many children per parent | 64,889 parents with more than one child in 2,039 files (tool results, attachments and progress share a parent) | a child count above 1 is normal, not a fork |
| E15 | File order differs from timestamp order | 1,783 of 2,175 files; in a 250-file sample most inversions are `progress` -> `user` and `user` -> `attachment` | show file order; show timestamps verbatim; flag inversions, never reorder silently |
| E16 | Subagent files | `isSidechain: true`, own `agentId`, parent's `sessionId`; nested agents flat in one `subagents/` dir; workflow agents one level deeper; `.meta.json` beside each | discover recursively; link by `sessionId` then `agentId` |
| E17 | Legacy positional subagent names | 361 archive files `_subagent-<n>`; 7 name collisions with different content | identity from content only |
| E18 | Version drift | 62 versions; record families appear and vanish | keep unknown types and fields; schema is open; tests per version era |
| E19 | Dynamic object keys | `wireToolInputs.<tool_use_id>`, `modelUsage.<model>`, `trackedFileBackups.<path>`, `artifacts.<uuid>` | treat as maps |
| E20 | Empty thinking with signature | 81,792 of 86,252 thinking blocks | render as "thinking not recorded", keep the signature |
| E21 | Synthetic assistant messages | 166 records with `message.model: "<synthetic>"` | label as harness-generated |
| E22 | External references | `tool-results/<id>.txt` via `persistedOutputPath`; file-history backups via `backupFileName`; images inline base64 | ingest sidecars when present; flag missing ones |
| E23 | Same `uuid` in two sessions | 1,251 uuids | see dedup keys |
| E24 | Encoded project directory names | `/` replaced by `-` | use `cwd` |
| E25 | Windows line endings and BOM | none in corpus (all macOS) | accept CRLF and a UTF-8 BOM anyway (cross-platform) |

### 9.1 Synthetic fixture shapes

All fixtures are generated, never copied: random UUIDs, fixed fake
timestamps, lorem text, fake paths under `/home/test/`.

| Fixture | Shape |
|---------|-------|
| `cc-min-main.jsonl` | 1 `user` (string content, `parentUuid` null) -> 1 `assistant` (`text`) with full envelope and `usage` |
| `cc-tool-roundtrip.jsonl` | `user` -> `assistant` `thinking` (empty, `signature`) -> `assistant` `tool_use` (same `message.id`, `requestId`) -> `user` `tool_result` with `toolUseResult`, `sourceToolAssistantUUID`, `permissionDecision` -> `assistant` `text` with `stop_reason: end_turn` |
| `cc-split-usage.jsonl` | one `message.id` over 3 records, `usage` identical on two and grown on the third |
| `cc-meta-records.jsonl` | the common uuid-less types: `ai-title`, `custom-title`, `agent-name`, `last-prompt`, `mode`, `permission-mode`, `session-owner`, `pr-link`, `cost-state`, `tools-used`, `queue-operation`, `atis-latch`, `file-history-snapshot`, `file-history-delta` |
| `cc-attachments.jsonl` | one record of each of the 42 attachment subtypes with `rendered[]` |
| `cc-system-subtypes.jsonl` | one of each of the 9 system subtypes |
| `cc-progress-era.jsonl` | 2.1.5x-era file with the 7 `progress` subtypes and `agent_progress` nesting a transcript record |
| `cc-api-log.jsonl` | `api-request-shape`, two `api-request-blob` with correct SHA-256, `api-request` with `base`/`keep`/`tail`, `assistant` with `requestRef` |
| `cc-api-log-tampered.jsonl` | as above with one blob byte changed (hash mismatch must be reported) |
| `cc-compaction.jsonl` | records, `compact_boundary` (null `parentUuid`, `logicalParentUuid`), `isCompactSummary` user record, more records |
| `cc-subagent/` | main file with `Agent` tool call and `toolUseResult.agentId`; `subagents/agent-a<16hex>.jsonl` (sidechain, parent `sessionId`) and its `.meta.json` with `toolUseId`; a nested agent; a `workflows/wf_x/` agent with `journal.jsonl` |
| `cc-legacy-subagent-names/` | archive-style flat dir: same agent as `_subagent-1` and `_agent-<id>`; a different agent also named `_subagent-1` under another date |
| `cc-grown-copies/` | three dated copies of one session, each a line-prefix of the next |
| `cc-divergent-copies/` | two copies of one identity whose line lists diverge after line 3 |
| `cc-resumed/` | session A with `continued-in`; session B with `derived-from` and copies of A's uuids under B's `sessionId` |
| `cc-broken-record.jsonl` | valid lines, then a fragment starting with `{` cut inside a 3-byte UTF-8 character (`e2 80` + invalid byte), a fragment starting mid-value, a complete valid record, another mid-value fragment, valid lines |
| `cc-truncated-tail.jsonl` | last line cut mid-JSON, no newline |
| `cc-empty.jsonl` | zero bytes |
| `cc-huge-line.jsonl` | one record with a 3 MB base64 image and a 150 KB signature |
| `cc-polymorphic.jsonl` | `toolUseResult` as string, as array, as object; `run_in_background` as `"true"` and `true`; `stop_sequence` null and `""` |
| `cc-mixed-session.jsonl` | subagent file with two `sessionId`s |
| `cc-dangling-parent.jsonl` | `parentUuid` and `logicalParentUuid` that resolve nowhere |
| `cc-ts-inversion.jsonl` | `progress` then `user` with an earlier `timestamp` |
| `cc-unknown-type.jsonl` | a record with `type: "future-thing"` and unknown fields (must round-trip) |
| `cc-crlf-bom.jsonl` | UTF-8 BOM and CRLF endings |
| `other-harness-role-message.jsonl` | `{role, message}` and `{type: "turn_ended"}` lines (must be routed, not parsed as Claude Code) |

## 10. Implications for viewsesh

1. Store the raw bytes, index the parse. Keep every distinct raw line once,
   addressed by SHA-256, and each transcript version as an ordered list of
   line hashes. Render HTML on demand from that store; never store rendered
   HTML per session. On this corpus that is 2.16 GB before compression
   instead of 6.04 GB, about 0.83 GB with per-line compression. (Mission
   7141-4 owns the store choice; this layout fits SQLite well.)
2. Never normalize what you keep. Parse into an index (type, uuid,
   parentUuid, sessionId, agentId, timestamp, version, requestId,
   message.id, model, usage) but render evidence views from the raw line,
   and show the raw JSON on demand. Keep unknown types and fields.
3. Make every rendered line carry its provenance block: source file SHA-256,
   line number and byte offset, line SHA-256, `uuid`, `parentUuid`,
   `timestamp` as written, `sessionId`/`agentId`, `version`, `entrypoint`,
   `cwd`, `gitBranch`, model and `requestId`/`message.id`, usage, and the
   permission decision where present (section 7).
4. Keep a chain-of-custody log: one observation row per file seen (path,
   size, mtime, SHA-256, machine, OS, viewsesh version, UTC time), and an
   exportable hash manifest for any rendered view or screenshot.
5. Verify what Claude Code lets you verify: recompute `api-request-blob`
   hashes and show a verified/failed badge; check `requestRef`, `shapeHash`
   and `base` resolution; flag dangling parents and unresolved references.
   (Erratum v1.4: recompute with string `content` wrapped as one `text`
   block, or genuine blobs fail; see Verification V4.)
6. Deduplicate by content identity, not file names (section 8.3). Treat a
   prefix-superset copy as "grown", a byte-identical copy as an observation,
   and keep divergent copies as versions.
7. Order by file order; show the parent chain; flag timestamp inversions.
   Group split `assistant` records by `message.id`; count usage once.
8. Treat subagents as child transcripts: link by `sessionId` plus
   `agentId`, enrich from `.meta.json` (`toolUseId`, `parentAgentId`,
   `spawnDepth`) and from `toolUseResult.agentId` when present.
9. Ingest the whole session directory, not only `*.jsonl`: `.meta.json`,
   `subagents/workflows/**`, `journal.jsonl`, `tool-results/*.txt`. The
   dotprofile archive lacks them, so its sessions should show "sidecars not
   available".
10. Sniff formats per file (E6) and route; one folder may mix harnesses.
11. Provide a screenshot redaction profile for the personal fields in
    section 7 (paths, account and organization UUIDs, emails, branch and
    repository names), applied at render time only.
12. Test-first: build the fixtures of section 9.1 before the parser; add a
    local, gitignored smoke test that streams the real archive and asserts
    the archive counts of this document (1,641 files, 883,553 lines, the
    type table, 3 bad lines) so parser regressions show up as a failing
    test; the live store grows, so assert lower bounds there.

## 11. Open questions for the commander

1. Should v1 treat the API request log as evidence (verify blob hashes,
   show the exact payload sent to the model)? Suggested answer: yes for
   verification and display of blobs in v1; full request reconstruction
   later, after the `tail[]` resolution question (5.7) is settled.
2. Should screenshots redact personal data by default? Suggested answer: no
   by default, one-click redaction profile, never applied to the stored
   original, and the profile name printed on the screenshot. (Since
   2026-12-08: decided by D7141-013 in `docs/decisions.md`, no redaction in
   v0.1, non-destructive overlays in v0.2.)
3. Should ingest include sidecars beyond the session folder
   (`~/.claude/file-history/`, `~/.claude/history.jsonl`,
   `~/.claude/telemetry/`)? Suggested answer: session-folder sidecars always;
   the `~/.claude` stores opt-in, after a separate format survey.
4. Should the aitools harvester be fixed so the archive keeps `.meta.json`,
   workflow subagents, `journal.jsonl` and `tool-results/`? Suggested answer:
   yes, as an aitools issue (outside viewsesh), because the archive is the
   long-term record and currently loses provenance. (Since 2026-12-08:
   decided by D7141-027 in `docs/decisions.md`, file the gaps as an issue; the
   live store joins the local corpus.)
5. Divergent copies: keep every distinct version forever? Suggested answer:
   yes; storage cost is small with line-level dedup, and discarding bytes
   weakens the evidentiary story.
6. Fixtures: synthetic only in the public repo, the real corpus only in a
   local, gitignored smoke test? Suggested answer: yes (no real transcript
   content in a public MIT repo). (Since 2026-12-08: decided by D7141-010 and
   D7141-014 in `docs/decisions.md`.)
7. The two non-Claude-Code JSONL files in the archive: are they Cursor
   agent CLI transcripts? Suggested answer: hand them to mission 7141-2 to
   confirm by shape, and support them through that parser.
8. Split `assistant` records disagree on `usage` in 16% of split message
   ids (E10). Which value should the viewer report as the message's usage?
   Suggested answer: report the usage of the last record of the
   `message.id` group, show the per-record values on demand, and confirm
   with a targeted probe (compare against `cost-state` totals) before
   RFC-0002 fixes the rule.

## Verification (7141-6-verify-1, v1.0)

Independent adversarial check by 7141-6-verify-1, 2026-12-08, without the
author's notes or AAR. Method: new Python 3 stdlib scripts (not the author's)
streamed every `*.jsonl` in both roots and printed counts and vocabulary
only; the author's `inventory.py` was copied and re-run. Scripts and outputs:
`.scratch/session-7141-6v1/` (`verify.py`, `dedup_verify.py`, `probe.py`,
`probe2.py`, `probe3.py`, `meta.py`, `leakscan.py`, `jsonscan*.py`;
gitignored). The archive root is static, so archive numbers must reproduce
exactly; the live store grew during the day (556 `.jsonl` files now, this
session's own workflows included), so live-dependent totals are judged
"consistent" when the difference is explained by growth.

**Result: confirmed 17, refuted 4, unverifiable 7; leaks 0.**

### Claims checked

| # | Claim (section) | Verdict | Evidence |
|---|-----------------|---------|----------|
| V1 | Archive: 1,641 files, 883,553 lines, 4.60 GB (2) | confirmed | 1,641 files, 883,553 lines, 4,598,032,610 bytes (`verify.py`; author `inventory.py` re-run: 1,641 files, 4,598.0 MB) |
| V2 | 62 Claude Code versions, 2.1.45 to 2.1.339 (1.1) | confirmed | 62 distinct `version` values across both roots, min 2.1.45, max 2.1.339 |
| V3 | 30 Claude Code types; 25 without `uuid`; 18 without `timestamp`; every `user`/`assistant`/`attachment`/`system`/`progress` record has both (1.2, 1.3, 6) | confirmed | 29 types in the archive plus `api-request-route` (live only) = 30; uuid-less and timestamp-less sets match section 6 exactly; presence is all-or-none per type |
| V4 | Blob `hash` = SHA-256 of `json.dumps(message, sort_keys=True, separators=(",", ":"), ensure_ascii=False)`, "verified 400 of 400", so viewsesh "can prove a logged payload is unaltered" (1.5, 5.7) | **refuted** (rule incomplete) | Full corpus: 141,917 of 142,575 blobs match; 658 fail (527 archive in 23 files, 131 live in 6 files). Every failing blob has a string `message.content` (roles `system` 591, `user` 67), and no blob with string content passes. All 658 match once string content is wrapped as `[{"type": "text", "text": <content>}]` before hashing (`probe3.py`). A verifier built on the documented rule would mark genuine payloads as tampered. Correct rule: normalize string `content` to one `text` block, then hash as documented |
| V5 | Archive duplicate groups: 1,639 distinct exact names (2 twice); 1,104 distinct date-stripped names, 394 repeated (70 of 4, 323 of 2, 1 of 5); 376 agent identical, 4 main identical, 7 main prefix-growing, 7 agent divergent, all legacy `subagent-<n>` (1.7, 8.1) | confirmed | `dedup_verify.py` reproduces every number |
| V6 | 361 archive files with legacy `_subagent-<n>` names (E17) | confirmed | 361 |
| V7 | `session_id` "equals `sessionId` in 7,633 of 7,654 sampled records" (5.1) | **refuted** at corpus scale | All records carrying both: 49,094 of 53,646 equal (91.5%); 4,552 differ, all in non-sidechain `assistant` (2,284), `user` (1,356), `attachment` (849) and `system` (63) records (`probe.py`). The sample was not representative; RFC-0002 must not treat the two fields as aliases |
| V8 | E2: one archive file of 1,175 lines, "line 298 starts with `{` and breaks at byte 525"; fragments at 299 and 301; valid record at 300 (1.12, E2) | **refuted** (detail) | Three bad lines in one 1,175-line file confirmed, the first starts with `{` and fails UTF-8 decoding. But in 1-based numbering the bad lines are 299, 300 and 302 and the valid line between them is 301; the invalid UTF-8 sequence starts at 0-based byte 526 with `e2`. The author's numbers look 0-based. The fixture shape in 9.1 is unaffected; a regression test that asserts line numbers must use 1-based 299/300/302 |
| V9 | Huge lines: max 2.1 MB; 42 lines over 1 MB in 22 files (E5) | confirmed | max 2,118,379 bytes; 37 lines in 20 archive files + 5 lines in 2 live files = 42 in 22 |
| V10 | 166 `<synthetic>` assistant records (E21, 5.2) | confirmed | 116 archive + 50 live = 166 |
| V11 | 85 `compact_boundary`, 85 `isCompactSummary` (E11) | confirmed | 79 + 6 = 85 each |
| V12 | `progress`: 64,013 records in 216 files, ending at 2.1.84 (4) | confirmed (count) | 64,013 records in 216 files, all in the archive; the 2.1.84 upper bound was not re-derived |
| V13 | Model counts, e.g. `claude-opus-4-6` 43,476, `claude-fable-5-2` 314, `claude-sonnet-5-5` 458 (5.2) | confirmed | 43,476; 157 + 157; 229 + 229 (static models match exactly; `claude-opus-5-5` grew with the live store) |
| V14 | `base` resolves in-file 117,264 of 117,264; `shapeHash` resolves to an earlier shape record (5.7) | confirmed | Whole corpus now: `base` 117,957 of 117,957 and `shapeHash` 124,485 of 124,485 resolve to an earlier record of the same file |
| V15 | Split responses: up to 29 records per `message.id`; 106,802 of 148,590 ids split (E10) | confirmed (consistent) | Per file: max 29; 107,346 of 149,439 (file, `message.id`) pairs split now. Note: counted across files instead of per file, one id reaches 116 records because byte-identical copies repeat it; group per transcript identity, not globally |
| V16 | File order differs from timestamp order in 1,783 of 2,175 files (1.11, E15) | confirmed (consistent) | 1,350 archive + 442 live = 1,792 of 2,185 files now |
| V17 | Empty thinking: 81,792 of 86,252 blocks (1.15, E20) | confirmed (consistent) | 82,253 of 86,716 now (archive alone 61,017 of 64,712) |
| V18 | Harvester: archive date = file mtime UTC (lines 342-351); `archive_claude_session` at 683; subagent copy not recursive, `.meta.json` not copied (3, 8.1) | confirmed | `~/repos/aitools/scripts/ait-harvest.py`: `transcript_date` 342-351 uses `st_mtime` in UTC; `archive_claude_session` starts at 683; `_archive_subagents` 769-822 copies `sad.glob("*.jsonl")` only (line 800) |
| V19 | Companion JSON: 2,920 paths in 90 groups (header) | confirmed | 90 groups, 2,920 paths |
| V20 | `.meta.json` keys: `agentType` 100% (`general-purpose`, `workflow-subagent`), `description`, `requestShape`, `spawnDepth`, `requestNonInteractive` 100% (3) | confirmed (consistent) | 537 files now; same 100% keys and the same two `agentType` values; one key not listed, `modelNotNamed` (5%), appears in newer files |
| V21 | Live store "534 (+1 `journal.jsonl`)" (2) | **refuted** | At least five workflow `journal.jsonl` files in the live store have October 2026 mtimes, so they existed before the scan; eight exist now. Their records (`launched`, `started`, `result`) are not catalogued (gap G2) |
| V22 | Live vs archive: 424 identities, largest archive copy byte-identical in all 424 (1.8, 8.1) | unverifiable | not re-run |
| V23 | 1,251 `uuid`s shared across sessions (8.1, E23) | unverifiable | not re-run |
| V24 | 57% of `tail[]` hashes match no stored blob (5.7) | unverifiable | not re-run; given V4, the unmatched share may partly come from string-content normalization and should be re-measured with the corrected rule |
| V25 | Dedup to 2.16 GB; 439,083 distinct lines; about 0.83 GB with zlib (1.9, 8.1) | unverifiable (consistent) | 442,846 distinct lines now across both roots (live grew by about 5,200 lines); byte totals and zlib ratio not re-run |
| V26 | Subagent dominant `sessionId` matches a main session in 1,783 of 1,783 agent files (1.6) | unverifiable | not re-run |
| V27 | `requestRef` resolves in 33,288 of 33,298 sampled (5.2, 5.7) | unverifiable | not re-run |
| V28 | "400 of 400" blobs verified in the author's sample (5.7) | unverifiable | the sample cannot be reproduced; the full-corpus result is V4 |

### Privacy leak check

No leak found; nothing redacted. Pattern scan of this file and of the
companion `7141-1-cc-format-field-catalog.json` for emails, UUIDs, 16+ hex
strings, `/Users/` and Windows paths, API-token prefixes,
`msg_`/`req_`/`toolu_` ids, agent ids, URLs and person, company and
legal-matter words: the only hits are false positives (`task-notification`
matched a token prefix, `skillCount` matched a company suffix) and the fake
fixture path `/home/test/`. All 746 enum values in the companion JSON are
harness vocabulary (types, booleans, modes, model ids); none of its 2,920
path keys holds a data value (file names, MCP server names, paths). No
project directory name appears.

### Gaps against the brief (7141-1-cc-format)

- G1. Objective 1 asks for "every distinct field path": tool inputs, deep
  `toolUseResult`, nested transcripts and MCP structured content are cut at
  their root (companion `_about`). The viewer must render tool calls per
  tool, so per-tool input and result shapes (at least the built-in tools) are
  still needed.
- G2. Workflow `journal.jsonl` records and `.meta.json` files are not in the
  catalog (no groups for them), and the journal count is wrong (V21), though
  both carry provenance (section 3, finding 14).
- G3. The brief's scope names "Claude Code version spread": the document
  gives only the min and max and per-type ranges, not the number of files or
  records per version, which the proposed "tests per version era" need.
- G4. Edge cases missing from section 9: blobs whose hash only verifies after
  string-content normalization (V4), and `session_id` differing from
  `sessionId` (V7).
- G5. Assumption A2 exempted "summary/meta records"; the document calls it
  falsified, yet by its own finding 2 every uuid-less type is session
  metadata. Under the brief's wording A2 arguably holds; the commander should
  decide which reading RFC-0002 uses.
