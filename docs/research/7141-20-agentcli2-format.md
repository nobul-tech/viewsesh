# Agent CLI 2.x on-disk session format, verified on throwaway sessions

**Intent**: **Purpose**: Give the authors of RFC-0003 (ingest adapters) a
verified description of where and how the agent CLI 2.x stores sessions,
how that differs from the agent CLI 1.x store of
[7141-2](7141-2-cursor-db-cursor-agent-store.md), and which claims of
[7141-14](7141-14-cursor-mech-mechanisms.md) section 0 and its 2.x rows it
confirms or refutes. **Scope**: The `/tool-eval` of the agent CLI 2.x, its
install side by side with the commander's agent CLI 1.x and legacy `grok`
0.2.51, three throwaway sessions in a scratch project, and every file the
CLI wrote (paths, formats, field names, types and counts). NOT the
commander's existing `agent` CLI or its update channel. NOT aitools
onboarding. NOT adapter code. **Audience**: Session commander 7141 and the
RFC-0003 authors; later, adapter and fixture implementers.

v1.2 (2026-12-09), mission 4305-4-errata-a: `Since` markers in sections
5.1, 7 and 9 record WAL mode on the session DB (mission 7141-41-fixtures).
v1.1 (2026-12-08), mission 7141-20-agentcli2: sessions recorded; the
storage findings of v1.0, taken from the bundled docs, are refuted by the
files written (section 6). v1.0 (2026-12-08): install and docs only.

Conventions:

- **Naming (D7141-036)**: this note says **agent CLI 2.x** for the product its
  vendor calls "Grok Build" (Terminal UI, command `grok` 2.x), and **agent
  CLI 1.x** for the commander's `agent` 2026.12.08-8b6fa6d. Vendor names
  appear only in quotes, paths and identifiers.
- **Environment**: all local checks ran on macOS 27.0 (arm64) against
  copies, in the gitignored scratch directory `.scratch/session-7141-20ac2/`.
  The install and every run used an **isolated HOME** there (`home/`), with
  `GROK_HOME` at `home/.grok`; the documented default is `~/.grok`, so paths
  below are written `$GROK_HOME/...`.
- **Privacy**: this note quotes no transcript content beyond the synthetic
  prompts, tool names, enum values and model identifiers, and nothing from
  the commander's existing Cursor or Grok stores (listed by name, size and
  time only).
- **Confidence labels** (as in [7141-17](7141-17-agy-cli-format.md)):
  **verified**, **documented**, **inferred**, **unknown**.

## 1. Summary

| # | Finding | Confidence |
|---|---------|------------|
| 1 | The agent CLI 2.x is one Mach-O binary, `agent-host-<version>-<platform>`, signed "Developer ID Application: X.AI Corporation (5Y6N3AJ54S)". 2.0.15 installed and ran. No hard block; four yellow flags (section 2). | verified |
| 2 | The documented installer is **not** side by side: it points `~/.local/bin/grok`, `~/.local/bin/agent` and `~/.grok/bin/grok` at the new binary and selects the `unified` channel in `~/.grok/config.toml`. Run unchanged in an isolated HOME, it touched nothing outside scratch. | verified |
| 3 | Sessions are **SQLite**: `$GROK_HOME/agent-host/sessions/<session-id>/session.sqlite`, with `meta.json`, `usage.json` and small state files beside it. Not the documented `$GROK_HOME/sessions/<encoded-cwd>/<session-id>/{summary.json, updates.jsonl, ...}`, which was not written in any of the 3 sessions. | verified |
| 4 | `session.sqlite` is the agent CLI 1.x record model in a new container: table `cursorDiskKV`, keys `agentKv:blob:<sha256>` (110 of 110 content-addressed), values JSON `CoreMessage` blobs or `agent.v1` protobuf blobs with the 1.x field numbers, plus new ones. The 1.x reader of 7141-2 section 4.4 applies with a different key prefix and root pointer. | verified |
| 5 | A plain transcript is also written, at `$GROK_HOME/agent-host/projects/<path-slug>/agent-transcripts/<id>/<id>.jsonl`, the 1.x shape `{role, message: {content}}`; hooks receive this path as `transcript_path`. | verified |
| 6 | New per-record times: every user message, thinking, assistant and tool step carries microsecond start and end times (fields 1000 to 1006) next to the millisecond ones; tool calls carry `tool_call_id` (57), `started_at_ms` (59), `completed_at_ms` (60). | verified |
| 7 | The per-turn model is readable: `encrypted_model` is gone from turns; the model id sits in `ItemTable` `agentHost:turnModel` and per turn in `usage.json` with token counts per turn. | verified |
| 8 | One binary answers to `grok`, `agent`, `gork`, `agent-host` and `cursor-agent`. The command name no longer tells 1.x from 2.x; the root field `agent_type` does (`ide` in 2.x, `cli` in 1.x). | verified |
| 9 | Besides sessions, the CLI wrote a memory store (`memory-v2/`, with `MEMORY.md` files and capture jobs over the sessions), an AI code-tracking DB with the 1.x schema, `prompt_history.jsonl` and sandbox event logs. With an empty isolated HOME there was no existing data to index (count 0); in a real HOME it has compatibility switches for Cursor, Claude and Codex sessions, all on. | verified |

## 2. Tool evaluation (`/tool-eval`)

Criteria: aitools `reference/tool-evaluation-criteria.md` (origin/main, read
2026-12-08). Per the mission brief, no registry entry or issue was written;
registry candidates are at the end of this section.

| Check | Finding | Source |
|-------|---------|--------|
| Publisher | xAI ("X.AI Corporation"; the docs site calls itself "SpaceXSI Docs"). The binary is signed "Developer ID Application: X.AI Corporation (5Y6N3AJ54S)", hardened runtime. The GitHub org `xai-org` ("SpaceXSI Org") is **not** verified (`is_verified: false`); the CLI is not distributed through GitHub. | `codesign -dv --verbose=2`; `gh api orgs/xai-org` |
| Official install docs | Terminal UI overview, "Install"; "The new Grok Build CLI", "How to update" | <https://docs.grok.com/build/overview>, <https://docs.grok.com/build/whats-new> |
| Install path | `install.sh` reads `https://x.ai/cli/unified/latest` (fallback `storage.googleapis.com/grok-build-public-artifacts/cli/unified`), downloads `agent-host-<version>-<platform>` (`.zst` or `.gz` when it can decode them), refuses a binary that does not match its `.sha256` or does not report its own version, removes the macOS quarantine attribute, keeps it in `$GROK_HOME/downloads/` and links it (section 3) | `install.sh` as served on 2026-12-08 (SHA-256 `f7a921f7d07355f27e984f7df65d203c6a9540845bf1e39b8e33a46c0af7254c`), read before running |
| Integrity cross-check | The installed binary's SHA-256 `07f9aa0b…ef410` equals the `arm` hash in the community Homebrew cask `grok-build` 2.0.15 | `shasum -a 256`; `Casks/g/grok-build.rb` via `gh api` |
| License, terms | Proprietary, no source. The docs warn that cloud send pushes local changes, uncommitted files included, to a new branch | whats-new |
| Activity | 2.0.15 is the latest on the `unified` feed; the changelog lists "Latest 2.0.13, Dec 5, 2026 · 210 releases" | `https://x.ai/cli/unified/latest`; <https://grok.com/product/build/changelog> |
| Adoption | Homebrew cask `grok-build`: 5,762 installs (30 days), 11,510 (365 days); `xai-org/grok-build-plugin-cc` has 308 stars | `brew info --cask grok-build`; `gh search repos` |
| Security advisories | None found; no public repository to check | as above |
| Typosquat, fork | None: official domains `x.ai`, `docs.grok.com`, `grok.com` | as above |

**Verdict: no hard block. Proceed, with four yellow flags disclosed.**

- **The installer takes over existing command names.** Unless the agent CLI
  1.x has recorded a pending or active switch (`~/.cursor/grok-switch.json`,
  absent here), it re-links `~/.local/bin/grok` and `~/.local/bin/agent`,
  and `$GROK_HOME/bin/grok`, to the new binary, adds `gork` and
  `cursor-agent` where free, and rewrites `[cli] channel` and `installer` in
  `$GROK_HOME/config.toml`. Both alternatives, `grok update --channel
  unified` and `cursor-agent update --channel grok`, re-channel an existing
  CLI. No documented path installs it side by side.
- **Closed source, unverified GitHub org.** Provenance rests on the macOS
  code signature and the HTTPS feed.
- **Integrity uses the feed's own `.sha256`.** There is no separate signature
  file on Linux; the Windows installer also checks the Authenticode
  signature (`install.ps1`).
- **Broad reach by default.** It scans Cursor and Claude skills, rules,
  agents, MCP servers and hooks under the user's home (all on by default),
  runs a background `agent-host` daemon, keeps cross-session memory (on by
  default), auto-updates unless `GROK_DISABLE_AUTOUPDATER` is set, and
  appends a PATH line to the shell profile when `~/.local/bin` is not on
  PATH. Its bundled docs do not describe where it stores sessions (section
  6).

Install methods per platform:

| Platform | Method | Endorsement | Source |
|----------|--------|-------------|--------|
| macOS, Linux, WSL | `curl -fsSL https://x.ai/cli/unified/install.sh \| bash` | official | overview, "Install" (macOS / Linux / WSL tab); whats-new |
| Windows (PowerShell) | `irm https://x.ai/cli/unified/install.ps1 \| iex` | official, not run here | overview, Windows tab (`overview.md`) |
| Legacy `grok` users | `grok update --channel unified` | official; re-channels the legacy CLI | whats-new |
| Agent CLI 1.x users | `cursor-agent update --channel grok` | official; re-channels the agent CLI 1.x | whats-new |
| macOS, Linux | Homebrew cask `grok-build` (community `homebrew-cask`); downloads the same `x.ai/cli/unified` object and links it as `grok`, `agent` and `agent-host` in the Homebrew prefix | not named in the docs | `Casks/g/grok-build.rb` |

Rollback (whats-new, FAQ): `grok update --legacy-stable`, or
`cursor-agent update --channel cursor`; "your settings, sessions, and
sign-ins stay on disk."

Registry candidates (an "Under Evaluation" entry):

- **Platform status**: macOS `evaluating` (2.0.15 installed in an isolated
  HOME); Linux and Windows `evaluating` (documented, not tested).
- **Version check**: `grok --version`; a 2.x build prints
  `grok 2.0.15 (f5c6f2a85b5a, public 1.0.106) [unified]`.
- **Post-install config**: sign-in (`grok login`, browser or
  `--device-auth`) or `XAI_API_KEY`; credentials in `$GROK_HOME/auth.json`.
- **Concurrency**: one `agent-host` daemon per `GROK_HOME` serves the
  sessions (`grok leader list`); per-session lock and lease files.
- **Dependencies**: none; one binary with an embedded runtime that unpacks
  into `$GROK_HOME/runtime/`.
- **Invocation**: `grok`, or `grok -p` for headless runs; `agent` also
  starts it once the installer has re-linked that name.
- **Conflict**: the agent CLI 1.x `agent` and the legacy `grok`. A setup
  script must decide who owns those names before running the installer.

## 3. Install and test

| Item | Value |
|------|-------|
| Decision | The commander's terms forbid replacing `agent` or `grok` 0.2.51. Session commander 7141 approved option A: run the official `install.sh` unchanged with `HOME`, `GROK_HOME`, `XDG_CONFIG_HOME`, `XDG_DATA_HOME` and `XDG_CACHE_HOME` under `.scratch/session-7141-20ac2/home/`, `GROK_DISABLE_AUTOUPDATER=1` and `XAI_API_KEY` unset |
| Command run | `install.sh` as served (same SHA-256 as the reviewed copy), run with that environment; equivalent to `curl -fsSL https://x.ai/cli/unified/install.sh \| bash` |
| Installer output | "Installing Grok 2.0.15..."; "Grok 2.0.15 installed. Restart your terminal, then run 'grok', 'agent', or 'gork' to get started." |
| Test command | scratch-home `grok --version` printed `grok 2.0.15 (f5c6f2a85b5a, public 1.0.106) [unified]` |
| Binary | `$GROK_HOME/downloads/agent-host-2.0.15-macos-aarch64`, 312,548,224 bytes |
| Links (scratch home) | `$GROK_HOME/bin/agent-host` -> `../downloads/agent-host-2.0.15-macos-aarch64`; `$GROK_HOME/bin/{grok,agent,gork}` -> `agent-host`; `~/.local/bin/{agent-host,grok,agent,gork}` -> the `$GROK_HOME/bin` entries; `~/.local/bin/cursor-agent` -> `agent-host` |
| Sign-in | `grok whoami` first printed "Not logged in" (no reuse of any existing sign-in). The commander signed in through the scratch wrapper with the device-code flow; the credential file `$GROK_HOME/auth.json` was listed by name only and never read or copied. |
| Real machine | Before and after the install, the sign-in and each run, SHA-256 and link targets of `~/.local/bin/{agent,grok,cursor-agent}`, `~/.grok/bin/grok`, `~/.grok/config.toml`, `~/.grok/version.json`, the shell profiles and the `~/Library/LaunchAgents` names were identical; `agent --version` stayed `2026.12.08-8b6fa6d` and `grok --version` `grok 0.2.51 (f4f85a6492e)`. Listings of `~/.grok`, `~/.cursor`, `~/.local/share/cursor-agent` and the top of `~/Library` gained no entry. |

## 4. Throwaway sessions

The scratch project `.scratch/session-7141-20ac2/play/` is its own git
repository (so the CLI's project root stops there) with synthetic
`AGENTS.md`, `CLAUDE.md`, `.claude/rules/`, `.cursor/rules/` and
`.grok/rules/` files, each carrying a unique token. A user hook file in the
isolated `$GROK_HOME/hooks/` appends each hook event's stdin to a scratch
file for seven events. All runs were headless with `--always-approve`; the
model was the default `grok-4.7` (context `256k`, reasoning effort `high`).

| Label | How | Prompt (synthetic) | Result |
|-------|-----|--------------------|--------|
| S1 | `grok -p ... --output-format streaming-json --sandbox workspace` | "Create a file named hello.py that prints hello world. Then list the files in this directory." | write tool (`Write`), then shell `ls`; `hello.py` created |
| S2 | `grok -c -p ... --output-format json --sandbox workspace` (continues S1) | "Read the file missing_notes.txt in this directory and summarize it in one sentence." | the read tool fails (result oneof 2) |
| S3 | `grok -p ... --output-format stream-json --sandbox workspace` | "Run the shell command \`ls does_not_exist_dir\` and tell me the exit code." | the model appended `; echo "EXIT_CODE:$?"`, so the shell call succeeded and printed exit code 1 |
| S4 | `grok -p ... --output-format streaming-messages-json` (no sandbox) | "List the files in this directory." | list tool, then shell; run so the user hooks could fire |

Result: three sessions (S1+S2 with 2 turns; S3 and S4 with 1 turn each).
Under `--sandbox workspace` the user hooks did not run (0 events); the
daemon log says the workspace sandbox profile is one hooks "can't run
under in the daemon's process". In S4 they logged 9 events. Session ids
were version-4 UUIDs (3 of 3), not the UUIDv7 the bundled docs describe.

## 5. Files written

The isolated `$GROK_HOME` did not exist before the install. Paths are
relative to `$GROK_HOME`; counts are over the three sessions.

### 5.1 Session store (verified)

| Path | Format | What it holds |
|------|--------|---------------|
| `agent-host/sessions/<session-id>/session.sqlite` | SQLite, `user_version` 1, `journal_mode` delete, page size 4096 (Since 2026-12-09: WAL, not delete. Mission 7141-41-fixtures found 2 in bytes 18 and 19 of the SQLite header of each throwaway `session.sqlite`; copy the `-wal` and `-shm` files with the database. Sources: `fixtures/synthetic/generators/cursor-cli.ts` line 229; the `session-2x` test in `fixtures/synthetic/generators/test/cursor-cli.test.ts`, line 685.) | The full record graph (6.1). 151,552, 98,304 and 106,496 bytes. No `-wal`, `-shm` or `-journal` after exit |
| `agent-host/sessions/<session-id>/meta.json` | JSON | `schemaVersion` (int, 1), `sessionId` (string, = directory name), `origin` (string, `host-native`), `createdAtMs`, `updatedAtMs` (int, Unix ms), `title` (string), `isArchived` (bool), `workspacePaths` (array of 1 string), `latestRootBlobIdHex` (string, 64 hex) |
| `agent-host/sessions/<session-id>/usage.json` | JSON | `sessionId`, `updatedAt` (RFC 3339 with offset, µs); `session` and each `turns[]` entry: `inputTokens`, `outputTokens`, `cachedReadTokens`, `cacheCreationTokens`, `reasoningTokens`, `totalTokens`, `modelCalls`, `turnCount`, `primaryModelId`, `modelUsage.<model>.{...}`; turns add `turnId`, `turnNumber` (1-based), `endedAt` |
| `agent-host/sessions/<session-id>/grok-session-model`, `grok-session-effort`, `grok-sandbox-profile`, `grok-last-active-at`, `grok-title-refresh`, `grok-session-tally`, `memory-notice`, `grok-headless`, `grok-trust-headless` | text (`grok-session-tally`: JSON) | Model id; model and effort on two lines; sandbox profile (`workspace` or `off`); RFC 3339 time; `0`; `{compactions, toolCalls}`; `delivered=1:0`; two empty marker files for headless runs |
| `agent-host/projects/<path-slug>/agent-transcripts/<session-id>/<session-id>.jsonl` | JSONL | Plain transcript (6.3). `<path-slug>` is the absolute working directory with `/` and `.` turned into `-` and the leading `/` dropped (`Users-...-play`) |
| `agent-host/session-writers/<id>.lock`, `agent-host/session-leases/<id>.lock` | lock files | Writer lock (empty) and lease (125 bytes, starts with the daemon pid) |
| `sessions/<url-encoded-cwd>/prompt_history.jsonl` | JSONL | One line per prompt (4): `prompt` (string), `session_id` (string), `timestamp` (RFC 3339, µs, `Z`), `is_bash` (bool) |
| `sessions/sandbox-events.jsonl` | JSONL | 6 lines over the 3 sandboxed runs: `event_type` (`ProfileApplied`), `platform` (`macos/seatbelt`), `profile`, `workspace`, `read_write_paths` (8 each), `restrict_network`, `enforced`, `inherited`, `timestamp` |

### 5.2 Other state (verified)

| Path | What it holds |
|------|---------------|
| `agent-host/data.sqlite` | Same two tables as `session.sqlite`; keys `agentHostDaemon:announcedSkills:<uuid>`, `agentHostDaemon:execConfig:<uuid>`, `agentHostDaemon:requestedModel:<uuid>` |
| `agent-host/grok-feedback-drafts.sqlite` | `feedback_drafts(session_id, draft_id, seq, draft_json, updated_at)`, 0 rows |
| `agent-host/daemon-logs/daemon-<pid>-<hex>.log` | One text log per daemon start (4) |
| `agent-host/models_cache.json`, `statsig-bootstrap*.json`, `remote-control-*.json`, `daemon-<pid>.sock.lock` | Model catalogue (729 KB), feature-flag bootstrap, Remote Control state (workspace path list), socket lock |
| `ai-tracking/ai-code-tracking.db` | The agent CLI 1.x AI code-attribution schema, column for column (`ai_code_hashes`, `conversation_summaries`, `scored_commits`, `tracked_file_content`, `ai_deleted_files`, `tracking_state`); 1 `ai_code_hashes` row (`source` `composer`, `fileExtension` `py`, a 36-char `conversationId`, ms times), 1 `tracking_state` row |
| `memory-v2/global/`, `memory-v2/workspaces/<dir>-<hash>/` | Cross-session memory: `MEMORY.md` (6 lines each after S3), `memory_state.sqlite` (19 tables in the workspace store; after S3 `capture_sessions` 2 rows, `capture_jobs` 3, `capture_outcomes` 1, ...), `topics/`, `observations/_inbox/`, `archive/`. The global store's DB had `-wal` and `-shm` beside it |
| `worktrees.db` | `meta` (3 rows), `worktrees` (0 rows) |
| `logs/unified.jsonl`, `memtrace/<id>.jsonl` | Process logs |
| `managed-skills/loop/SKILL.md`, `bundled/skills/**` | Skills unpacked by the CLI (the bundled ones only when not sandboxed) |
| `agent_id`, `sign-in-page.json`, `unified-install-counted`, `unified-install-reported`, `unified-install-secret` | Installation id, sign-in page choice, install telemetry markers (the last listed by name only) |
| `auth.json`, `auth.json.lock`, `auth.json.commit.lock` | Credentials and locks (listed by name only) |
| `trusted_folders.toml`, `managed_config.toml`, `requirements.toml`, `sandbox.toml`, `hooks-paths` | Created empty |
| `downloads/`, `bin/`, `runtime/<sha256>/`, `docs/user-guide/` (29 pages), `config.toml` | Written by the install (binary, links, unpacked runtime, bundled docs, channel config) |

### 5.3 Per-OS locations

| OS | Binary | Session store | Confidence |
|----|--------|---------------|------------|
| macOS | `~/.grok/downloads/agent-host-<v>-macos-<arch>`, linked from `~/.local/bin/grok` | `~/.grok/agent-host/sessions/` and `~/.grok/agent-host/projects/` | verified under `$GROK_HOME`; the `~/.grok` default is documented |
| Linux | same, `linux-x86_64` or `linux-aarch64` (glibc 2.28 or later) | `~/.grok/agent-host/...` | inferred from the documented `GROK_HOME` default |
| Windows | `%USERPROFILE%\.grok\bin\agent-host.exe`, with `grok.exe`, `agent.exe`, `gork.exe` as copies; bundled git under `%LOCALAPPDATA%\grok\git\` | `%USERPROFILE%\.grok\agent-host\...` | binary documented (`install.ps1`); store inferred; the Windows `<path-slug>` form is unknown |

## 6. Format detail

### 6.1 `session.sqlite`

DDL, verbatim from `sqlite_master`:

```text
CREATE TABLE ItemTable (key TEXT UNIQUE ON CONFLICT REPLACE, value BLOB)
CREATE TABLE cursorDiskKV (key TEXT UNIQUE ON CONFLICT REPLACE, value BLOB)
```

`ItemTable` (5 or 6 rows, values JSON text):

```text
agentHost:sessionManifest        {manifestVersion: 1, sessionId, origin: "host-native",
                                  createdAtMs, latestRootBlobIdHex, migratedBlobCount: 0}
agentHost:turnModel              {modelId: "grok-4.7", parameters: [{id, value}] x3}
                                  ids: context, reasoning_effort, fast
agentHost:listingProjection      {title, updatedAtMs}
agentHost:owningClientInstanceId JSON string
agentHost:fileCheckpointsFromFirstTurn  {v}
agentHost:checkpoints:<12 digits>:<64 hex>  {origin, path, v}   (S1 only, after the write)
```

`cursorDiskKV` (55, 26 and 29 rows): every key is `agentKv:blob:<64 hex>`,
and the hex is the SHA-256 of the value in 110 of 110 rows. Rowids run
1..n with no gaps, and the root named by `latestRootBlobIdHex` is the last
row (checked on the S1+S2 session), so rowid is insertion order. Value
encodings, as in agent CLI 1.x (7141-2 section 4.1):

| Encoding | Count | Content |
|----------|-------|---------|
| JSON object | 25 | `CoreMessage`: `role`, `content`, optional `id`, `providerOptions` |
| protobuf | 81 | state snapshots, user messages, turns, steps |
| text | 4 | file content snapshots |

Root `ConversationStateStructure` fields seen: 1, 5, 8, 9, 10, 15 (S1+S2
only), 21, 22, 26, 27, 38, 39, 46 and a new **52**. Values: 10 `mode` = 1;
22 `agent_type` = `ide` (1.x: `cli`); 26 a Unix ms time; 27 a 19-char time
zone name; 39 = 0; 46 = 1. Field 52 holds {1 a 36-char id, 2 = 2, 3 and 4
Unix ms times, 5 = 1, 1000 and 1001 the same times in µs}; name unknown.

Message refs in the latest root (field 1): 11, 6 and 7; roles `system` 1
each, then `user`, `assistant` and `tool`. Content parts: `user` `text`;
`assistant` `reasoning`, `text`, `tool-call`; `tool` `tool-result`; the
`system` message and the first `user` message are plain strings.
`providerOptions.cursor` keys: on the system message `systemPromptFingerprint`,
`requestContextCompleteness`, `userInfoSummarizationEpoch`,
`userInfoUserRulesFingerprint`, `userInfoRenderedWorkspaceFolders`,
`omitCloudWorkerProcedure`, `useProjectCoordinatorPrompting`,
`userInfoPublishedCursorTools`, `userInfoCursorCatalogSpan`,
`userInfoSubagentTypes`; `requestId` on each prompt;
`modelProviderMessageId` on assistant messages; `highLevelToolCallResult`
on tool messages; `modelName` on every `reasoning` part.

Turns (`ConversationTurnStructure`, oneof 1 `agent_conversation_turn`, 4
turns): fields 1 `user_message`, 2 `steps`, 3 `request_id` (36 chars), 5
= 15, 9 (15 repeated short entries), 10 (36 chars), 17 (76 bytes) and a new
**1000** (about 180 bytes). Field 4 `encrypted_model` is absent from 4 of 4
turns.

`UserMessage`: 1, 2, 3, 4 (`mode` = 1), 10 (`conversation_state_blob_id`),
11 (on the S2 prompt only), 25 and 26 (`started_at_ms`, `completed_at_ms`,
equal), and new **1003** and **1004**: the same instants in µs.

Steps (`ConversationStep` oneof), 21 in all:

| Step | Fields seen | Times |
|------|-------------|-------|
| 3 `thinking_message` (8) | 1 text, 2 `duration_ms`, 3, 4, 1000, 1001 | 3 and 4 start and end (ms), 1000 and 1001 the same in µs; 4 minus 3 equals 2 |
| 1 `assistant_message` (7) | 1 text, 2, 3, 1000, 1001 | 2 and 3 start and end (ms), 1000 and 1001 in µs |
| 2 `tool_call` (6) | the tool oneof, 57 `tool_call_id`, 59 `started_at_ms`, 60 `completed_at_ms`, 1005, 1006 | 1005 and 1006 are 59 and 60 in µs |

Tool oneof numbers seen: 1 `shell_tool_call` (3), 4 `glob_tool_call` (1,
the list tool), 8 `read_tool_call` (1), 12 `edit_tool_call` (1, the write).
Shell results were oneof 1 (success) with 7 `execution_time`, 13
`local_execution_time_ms`, 18, 19 and 102 `is_background`; the failed read
was result oneof 2. In the headless stream the shell `call_id` held two ids
joined by a newline.

### 6.2 What the bundled docs say instead

The 2.0.15 docs (`$GROK_HOME/docs/user-guide/17-sessions.md`, "Storage
Layout") describe `~/.grok/sessions/<encoded-cwd>/<session-id>/` with
`summary.json`, `updates.jsonl` (ACP events with `timestamp_us`),
`chat_history.jsonl` and nine other files, and `14-headless-mode.md` calls
`sessions/` "Session transcripts (SQLite)". In 3 of 3 sessions, sandboxed
or not, only `sessions/<encoded-cwd>/prompt_history.jsonl` and
`sessions/sandbox-events.jsonl` were written there. The legacy `grok`
0.2.51 store on this machine (names only) has that documented layout, so
the docs page describes the legacy layout. The `agent-host/` store is
undocumented in the bundled pages (no match for `agent-host/sessions`,
`agent-transcripts` or `session.sqlite`).

### 6.3 `agent-transcripts/<id>/<id>.jsonl`

12 lines over 3 sessions (6, 3, 3), one per user or assistant message:

```text
role                     string  12   user 4 | assistant 8
message.content          array   12
message.content[].type   string  17   text 11 | tool_use 6
message.content[].text   string  11   on text parts
message.content[].name   string   6   Shell 3 | Write 1 | Read 1 | Glob 1
message.content[].id     string   6   tool_use id
message.content[].input  object   6   keys seen: command, description, path, contents,
                                      glob_pattern, target_directory
```

No timestamps, ids per line, tool results or reasoning: the same lossy
shape as the agent CLI 1.x transcripts (7141-2 section 2).

### 6.4 Headless output (not on disk; fixture shapes)

Observed event types: `streaming-json` (S1): `available_commands` 2,
`thought` 9, `text` 69, `tool_call` 2, `tool_call_update` 5, `usage` 2,
`end` 1, with the keys the docs list. `json` (S2): one object with
`text`, `thought`, `stopReason`, `sessionId`, `requestId`, `cwd`, `usage`
(snake and camel spellings of the same counts), `num_turns`, `modelUsage`,
`type` `result`, `subtype`, `is_error`, `duration_ms`, `result`,
`session_id`, `request_id`. `stream-json` (S3): `system`/`init`, `user`,
`thinking` deltas and `completed`, `tool_call` `started` and `completed`
(`shellToolCall` with `args` and `result.success`), `assistant`, `result`;
`timestamp_ms` on events.

### 6.5 Hook stdin (S4, 9 events)

Events: `session_start` 1, `user_prompt_submit` 1, `pre_tool_use` 2,
`post_tool_use` 2, `stop` 2 (`reason` `end_turn`, then `shutdown`),
`session_end` 1. `hookEventName` carries the snake_case name and
`hook_event_name` the PascalCase one. Common keys: `cwd`, `workspaceRoot`,
`sessionId` / `session_id`, `permissionMode` / `permission_mode`
(`bypassPermissions` under `--always-approve`), `timestamp` (RFC 3339 with
offset, µs). Tool events add `toolName` / `tool_name` (`list_dir`,
`run_terminal_command`), `toolInput` / `tool_input`, `toolUseId` /
`tool_use_id`, `toolInputTruncated`, and `transcriptPath` /
`transcript_path`, which named
`$GROK_HOME/agent-host/projects/<path-slug>/agent-transcripts/<id>/<id>.jsonl`.
`post_tool_use` adds `toolResult` / `tool_response`, `toolResultTruncated`,
`durationMs` / `duration_ms`, `isBackgrounded`; `stop` adds
`lastAssistantMessage`, `stopHookActive`, `backgroundTasks`,
`sessionCrons`; `user_prompt_submit` adds `prompt` and `promptId`. The tool
names in hooks (`list_dir`, `run_terminal_command`) differ from the names
in the store (`Shell`, `Read`, `Write`).

## 7. Differences from agent CLI 1.x

| Aspect | Agent CLI 1.x (7141-2) | Agent CLI 2.x (this note) |
|--------|------------------------|---------------------------|
| Root | `~/.cursor/chats/` | `$GROK_HOME/agent-host/sessions/`, default `~/.grok/agent-host/sessions/` |
| Grouping | `<md5(cwd)>/<agentId>/` | `<session-id>/` only; the workspace is in `meta.json` `workspacePaths` |
| Container | `store.db`: `meta(key, value)`, `blobs(id, data)`, WAL | `session.sqlite`: `ItemTable`, `cursorDiskKV` (the Cursor editor's key-value tables), rollback journal (Since 2026-12-09: WAL, per mission 7141-41-fixtures; see section 5.1.) |
| Root pointer | `meta['0']` hex-encoded JSON `latestRootBlobId` | `meta.json` and `ItemTable` `agentHost:sessionManifest` `latestRootBlobIdHex` |
| Blob ids | `blobs.id` = SHA-256 of `data` | key `agentKv:blob:<sha256 of value>` |
| Record graph | `ConversationStateStructure`, turns, steps, `UserMessage` | Same messages and field numbers; new root field 52, turn field 1000, µs fields 1000 to 1006 |
| `agent_type` (root 22) | `cli` | `ide` |
| Times | ms on some records (2026-11 build); none on tool calls | ms and µs on every user message, step and tool call; tool calls carry 57, 59, 60 |
| Model | `lastUsedModel` per chat; `encrypted_model` per turn | `agentHost:turnModel` `modelId`; `usage.json` `primaryModelId` per turn; no `encrypted_model` |
| Tokens | context-window usage per snapshot | the same snapshot field 5, plus per-turn tokens in `usage.json` |
| Chat header | `meta.json` in some 2026-11 chats: `schemaVersion`, `createdAtMs`, `updatedAtMs`, `hasConversation`, `title`, `cwd` | `meta.json` always: `schemaVersion`, `sessionId`, `origin`, `createdAtMs`, `updatedAtMs`, `title`, `isArchived`, `workspacePaths`, `latestRootBlobIdHex` |
| Plain transcript | `~/.cursor/projects/<slug>/agent-transcripts/<id>/<id>.jsonl` | `$GROK_HOME/agent-host/projects/<slug>/agent-transcripts/<id>/<id>.jsonl`, same line shape |
| Code tracking | `~/.cursor/ai-tracking/ai-code-tracking.db` | `$GROK_HOME/ai-tracking/ai-code-tracking.db`, same schema |
| Forensic hazard | opening `store.db` checkpoints the WAL | no WAL on the session DB; the memory DBs use WAL (Since 2026-12-09: the session DB uses WAL too, per mission 7141-41-fixtures, so the 1.x hazard applies to it while a `-wal` file exists (inferred); see section 5.1.) |

## 8. Claims of 7141-14 confirmed or refuted

| # | 7141-14 claim (section) | Verdict | Evidence (this mission) |
|---|-------------------------|---------|-------------------------|
| 1 | `cursor.com/docs` now leads to `docs.grok.com/build`, three surfaces (0) | confirmed | Same docs site, re-read 2026-12-08 |
| 2 | The Terminal UI is `grok` 2.x and reads `.grok/`, `AGENTS.md`, `CLAUDE.md`, with compatibility reads of `.claude/` and `.cursor/` (0) | confirmed, extended | `grok inspect` "Harness Compatibility": cursor and claude `skills`, `rules`, `agents`, `mcps`, `hooks` on by default, plus `sessions` for cursor, claude and codex |
| 3 | "The new Grok Build CLI combines the best of the two CLIs"; channel commands `--channel grok` and `--channel cursor` (0) | confirmed, extended | whats-new, re-read; it also says it "runs a new, improved version of Cursor's agent harness underneath", which the store confirms (section 7), and documents `curl -fsSL https://x.ai/cli/unified/install.sh \| bash` |
| 4 | "If the version starts with `2.`, you're on the new CLI"; the local `grok` is 0.2.51 (0) | confirmed | Isolated binary: `grok 2.0.15 ... [unified]`; real `grok --version`: `grok 0.2.51 (f4f85a6492e)`, unchanged |
| 5 | Terminal UI rows are doc-only (0) | superseded | Install, `inspect`, three sessions and hook events probed (sections 3 to 6) |
| 6 | (implied by 0) `agent` is the legacy Cursor CLI | refined | True here, but the 2.x installer re-links `agent` (and adds `cursor-agent`) to the 2.x binary; the version, or root field 22, tells them apart |
| 7 | Terminal UI does not load `.mdc` files at all; frontmatter stripped (1) | **refuted** for 2.0.13 and later (documented) | Changelog 2.0.13: "`.cursor/rules/*.mdc` files load by their frontmatter (alwaysApply, globs, and description)". Not probed: the play project was untrusted |
| 8 | Rules load from `~/.grok/` and every directory from the repo root down (1) | extended | Project instructions need folder trust: untrusted play project, `grok inspect` "Project trusted: no", "Project Instructions (None)" |
| 9 | `grok inspect` lists rules files (1) | confirmed | Lists instructions, hooks, agents, config sources |
| 10 | `[compat.cursor]` / `[compat.claude]` keys `skills`, `rules`, `agents`, `mcps`, `hooks`, default `true` (1) | confirmed, extended | `grok inspect`; bundled `05-configuration.md` adds `sessions` ("staged; no scanner consumer yet") and `[compat.codex]` |
| 11 | Hook files `~/.grok/hooks/*.json`, Claude nested format (2) | confirmed | The user hook file in the isolated `$GROK_HOME/hooks/` loaded (`grok inspect`: 7) and ran in S4 (9 events) |
| 12 | Terminal UI events: the 14 listed (2) | confirmed, extended | 6 of them fired in S4; bundled `10-hooks.md` adds `StopCancelled`; `Stop` fired twice in the one headless run with hooks (`end_turn`, `shutdown`) |
| 13 | stdin keys `hookEventName`, `sessionId`, `cwd`, `workspaceRoot`, `toolName`, `toolInput` (2) | confirmed, extended | S4: all present; `hookEventName` values are snake_case (`pre_tool_use`); Claude's snake_case keys come too, with `hook_event_name` in PascalCase, and `transcriptPath` / `transcript_path` |
| 14 | `--trust` / `/hooks-trust` for project hooks (2) | confirmed, refined | `--trust` is accepted but not in `grok --help`; a headless run counts the folder as trusted for user hooks (S4); under `--sandbox workspace` user hooks did not run at all (S1 to S3) |
| 15 | Terminal UI built-in subagents `general-purpose`, `explore`, `plan` (3) | confirmed | `grok inspect` "Agents (3)" |
| 16 | Workflows in `.grok/workflows/<name>.js` (3) | confirmed (documented) | whats-new "Dynamic workflows"; not probed |
| 17 | `--no-auto-update` for headless runs (5) | confirmed, refined | Accepted by 2.0.15 but not in `--help`; `GROK_DISABLE_AUTOUPDATER` is the documented variable |
| 18 | Terminal UI on Windows: "use PowerShell or WSL" (5) | extended | A native Windows build exists: `install.ps1` installs `%USERPROFILE%\.grok\bin\agent-host.exe` |
| 19 | Implication 5: one hook normaliser for three stdin shapes; the Terminal UI's has camelCase `hookEventName`, `toolName` (6) | confirmed, refined | It also carries Claude's keys, so `hookEventName` in snake_case is what tells it apart; its tool names are `list_dir`, `run_terminal_command` |

## 9. Implications for viewsesh

1. **One Cursor-family adapter, two containers.** The agent CLI 1.x reader
   (7141-2 section 4.4) works on 2.x with two changes: read blobs from
   `cursorDiskKV` rows keyed `agentKv:blob:<sha256>` instead of `blobs`,
   and take the root from `meta.json` (or `ItemTable`
   `agentHost:sessionManifest`) `latestRootBlobIdHex` instead of
   `meta['0']`. Verify `sha256(value)` against the key, as for 1.x. Keep
   unknown fields (52, 1000 to 1006) raw, as 7141-2 already requires.
2. **Detection.** 2.x: `agent-host/sessions/<uuid>/session.sqlite` with
   `meta.json`, or any SQLite with `cursorDiskKV` keys `agentKv:blob:`.
   Version tags to record per session: root field 22 (`ide` or `cli`),
   `meta.json` `origin` and `schemaVersion`, the manifest's
   `manifestVersion` and `migratedBlobCount`. A non-zero
   `migratedBlobCount` or another `origin` may mark a migrated 1.x chat
   (unknown; not observed).
3. **Do not trust the vendor docs for paths.** The bundled storage layout
   is the legacy `grok` one. Keep a separate legacy adapter tier for
   `sessions/<encoded-cwd>/<id>/{summary.json, updates.jsonl, ...}` (legacy
   `grok` 0.2.51), driven by the files present.
4. **Preservation.** The session DB uses a rollback journal; copy any
   `session.sqlite-journal` with it. (Since 2026-12-09: it uses WAL, per
   mission 7141-41-fixtures; copy its `-wal` and `-shm` files with it. See
   section 5.1.) The memory DBs use WAL. Copy the whole session directory
   (`meta.json`, `usage.json`, state files) and its `agent-transcripts`
   file as one session's evidence.
5. **Per-line time and model.** 2.x gives µs start and end times per user
   message, step and tool call, a readable model per turn, and per-turn
   tokens in `usage.json`: show them where 1.x shows nothing.
6. **Derived stores are not sessions.** `prompt_history.jsonl`,
   `memory-v2/**` (model-written `MEMORY.md` built from sessions),
   `ai-tracking/`, `sandbox-events.jsonl` and logs are provenance metadata
   at most, and the memory files are model output derived from session
   text: treat them as sensitive and never as transcripts.
7. **Cross-harness copies.** With `sessions` compatibility on, the 2.x CLI
   may list or resume Cursor, Claude and Codex sessions (docs). A resumed
   foreign session is another occurrence of the same transcript (D7141-037,
   RFC-0002), not a new one. Not observed here: the isolated HOME had none.
8. **Fixture shapes** (synthetic, from section 6): a `session.sqlite` with
   the DDL in 6.1; `ItemTable` rows `agentHost:sessionManifest`,
   `agentHost:turnModel`, `agentHost:listingProjection`; `cursorDiskKV`
   rows for one turn: a system and a user `CoreMessage`, a `UserMessage`
   with 25, 26, 1003, 1004, a turn {1, 2, 3}, a thinking step, a
   `tool_call` step (shell, oneof 1, result oneof 1 with 7 and 13, plus 57,
   59, 60, 1005, 1006), an assistant step, the tool `CoreMessage`, and a
   root with 1, 5, 8, 9, 10, 22 = `ide`, 26, 27, 52; a failed read (tool 8,
   result oneof 2); `meta.json` and `usage.json` as in 5.1; the matching
   `agent-transcripts` lines. The throwaway files themselves must not be
   committed: they hold this machine's paths and account-linked ids
   (D7141-010, D7141-014).
9. **Windows.** The store is inferred at `%USERPROFILE%\.grok\agent-host\`;
   the Windows `<path-slug>` form is unknown until a Windows run.

## 10. Side effects on this machine

- None outside `.scratch/session-7141-20ac2/` (guard in section 3).
- Running the legacy `grok --version` (needed for the before and after
  record) rewrote the mtimes of `~/.grok/docs/user-guide/*.md` and
  `~/.grok/active_sessions.json` each time, with the same sizes; running
  `agent --version` touched the mtime of the agent CLI 1.x `.running`
  directory. Both are the existing CLIs' own behaviour.
- The sessions ran under the commander's account (device-code sign-in in
  the isolated HOME) and used its quota: 3 sessions, 4 turns, model
  `grok-4.7`.
- The isolated HOME holds the binary (312 MB), its runtime, the sign-in
  (`auth.json`) and the cross-session memory built from the throwaway
  sessions. Remove them with `g.sh logout` (the scratch wrapper of
  section 11) and by deleting `.scratch/session-7141-20ac2/home/`.

## 11. Sources

Web (read in Chrome with the chrome-devtools MCP, 2026-12-08):

- <https://docs.grok.com/build/whats-new> (install, update and rollback
  commands, `2.` version rule)
- <https://docs.grok.com/build/overview> and `overview.md` (install
  commands for both platforms, sign-in, requirements)
- <https://docs.grok.com/build/features/sessions.md> (resume, fork,
  housekeeping)
- <https://docs.grok.com/build/settings/reference.md> (`GROK_HOME`,
  compatibility variables)
- <https://docs.grok.com/build/cli/headless-scripting.md> (headless flags,
  ACP example)
- <https://grok.com/product/build/changelog> (2.0.13 entry, release count)

Downloaded and read before running: `https://x.ai/cli/unified/install.sh`
(run in the isolated HOME) and `https://x.ai/cli/unified/install.ps1` (not
run).

Bundled with 2.0.15 (`$GROK_HOME/docs/user-guide/`): `02-authentication.md`,
`05-configuration.md`, `10-hooks.md`, `14-headless-mode.md`,
`17-sessions.md`, `26-config-reference.md`.

GitHub API (`gh api`, 2026-12-08): `orgs/xai-org`;
`repos/Homebrew/homebrew-cask` `Casks/g/grok-build.rb`. Homebrew:
`brew search grok`, `brew info --cask grok-build`.

Local: `grok --version`, `--help`, `login --help`, `inspect`, `whoami` and
four headless runs (isolated 2.0.15); `codesign -dv --verbose=2` and
`shasum -a 256` of the binary; `agent --version` and `grok --version`
(real, before and after); name, size and mtime listings of `~/.grok`,
`~/.cursor`, `~/.local/share/cursor-agent`, `~/.local/bin` and the top of
`~/Library`. Copies of the isolated `$GROK_HOME` (credentials excluded)
read with Python stdlib probes: `sqlite3` read-only and immutable, a raw
protobuf wire parser, JSON key walkers. The scripts (`probe-grok.py`,
`probe-kv.py`, `probe-kv2.py`, `probe-kv3.py`, `probe-misc.py`, `guard.sh`,
`g.sh`) are in `.scratch/session-7141-20ac2/` (gitignored, not
committed).
