# RFC-0037: Read-only stdio MCP server

- Status: Proposed
- Created: 2026-12-21
- Authors: mission Mb3e6-004-author-rfc0037-and-v02-plan for
  M8326-003-product-capabilities (Antigravity), for the maintainer
- Supersedes:
- Superseded by:

Versions:

- v1.0 (2026-12-21, mission Mb3e6-004-author-rfc0037-and-v02-plan) states the
  first proposal for the v0.2 read-only stdio MCP server (`viewsesh mcp`), its
  five-tool read-only surface, hostile-data containment, offline and
  location-check enforcement, aggregate-only logging and v0.2 redaction and
  deletion awareness (target v0.2, issue #368).

## Summary

This RFC specifies `viewsesh mcp`, a read-only Model Context Protocol (MCP)
server over standard input and standard output (`stdio`) that lets coding
agents list, inspect and search transcripts in a local viewsesh library without
opening a local HTTP, TCP or WebSocket port (D7141-118, D7141-024). It defines
the CLI entry point, JSON-RPC 2.0 stdio framing, strict read-only access to
`viewsesh.db` and `index/search.db`, five read-only tools (`list_sessions`,
`get_session`, `get_record`, `search_records` and `library_status`),
hostile-data envelopes with provenance and escaping, bounded responses and 2 s
search limits, aggregate-only logging (D8326-002) and v0.2 redaction and
deletion awareness (#363, #367).

## Motivation

In v0.1, the viewsesh CLI's `--json` output is the sole programmatic interface
for scripts and coding agents (D7141-118, P5). Agents that inspect prior
sessions through shell commands must spawn a fresh process per query, parse
flags by hand and handle pagination externally. Opening a local HTTP search API
was rejected because a listening localhost socket widens the local attack
surface and invites cross-origin or cross-user requests (D7141-118, RFC-0012
Alternatives).

A local stdio MCP server solves the integration ergonomics problem while
preserving every offline, read-only and hostile-data invariant of viewsesh:

- **Zero network exposure.** Stdio transport binds each server lifetime to one
  parent agent process with zero listening sockets and zero outbound network
  calls (D7141-024, D7141-061, D7141-118).
- **Evidence immutability.** Opening `viewsesh.db` and `index/search.db`
  strictly read-only keeps custody chains, source blobs and search indexes
  untouched by agent queries (P6, P9).
- **Hostile-data containment.** Transcript text returned to an agent can
  contain prompt-injection attempts, control characters or oversized payloads;
  structured provenance envelopes, `\uXXXX` escaping and hard response caps
  contain that risk (D7141-029, P10).

This specification builds on settled decisions in
[docs/decisions.md](../docs/decisions.md) (S1):

- `D7141-024` and `D7141-061`: keep the product offline except for the desktop
  update process; the CLI and MCP server make zero network calls.
- `D7141-029` and `P10`: treat transcript text strictly as untrusted data and
  keep record text out of logs.
- `D7141-038` and `P8`: describe output only by bytes since ingest and tested
  behavior, omitting legal admissibility or forensic soundness claims.
- `D7141-040` and `D7141-112`: run packaged CLI commands through the fixed
  `viewsesh` launcher and keep plain-Node execution compatible with the floor
  Node release pinned in `.github/tool-pins.json`.
- `D7141-114` and `P9`: preserve v0.1 append-only evidence while preparing v0.2
  deletion and redaction awareness (`#363`, `#367`, S4).
- `D7141-118` and `P5`: deliver a read-only stdio MCP server (`viewsesh mcp`)
  in its own v0.2 RFC while keeping `--json` as the v0.1 programmatic interface
  and rejecting any local HTTP API.
- `D7141-154`: enforce `RFC-0013` network-share refusal and synced/unknown
  location confirmation (`--allow-synced`).
- `D40ff-008`, `D717a-005`, `D2882-019` and `D8326-002`: pair every failure
  condition with its recovery action, assign explicit `v0.2` targets, separate
  specification from proof and emit aggregate-only search log attributes.

## Requirements

The [RFC index](README.md#requirement-id-ranges) reserves `REQ-MCP-001` to
`049` for this RFC (`#368`, target `v0.2`, S2). This proposal defines
`REQ-MCP-001` through `REQ-MCP-020`.

### Entry point, transport and stream discipline

| ID | Requirement (EARS) | Target |
| --- | --- | --- |
| REQ-MCP-001 | When a user or agent invokes `viewsesh mcp`, the CLI shall start a read-only MCP server over standard input and standard output using newline-delimited JSON-RPC 2.0 framing, accepting `--library <dir>`, `--allow-synced`, `--quiet`, `-q`, `--debug`, `--no-color` and `--help` (RFC-0013 REQ-CLI-109, 113); if an unknown flag or unexpected positional argument is passed, then the CLI shall print usage guidance to standard error and exit 2 (RFC-0001 REQ-CLI-012, 014). [example] [environment] | v0.2 |
| REQ-MCP-002 | While `viewsesh mcp` runs, the server shall write exclusively valid JSON-RPC 2.0 protocol frames to standard output and direct all diagnostics, warnings, debug logs and startup errors exclusively to standard error (RFC-0013 REQ-CLI-100, 101); if an internal error would emit non-frame data on standard output, then the server shall suppress the write, log `mcp.frame-error` and exit 1. [property] | v0.2 |
| REQ-MCP-003 | `viewsesh mcp` shall open zero listening sockets, bind zero local HTTP, TCP or WebSocket ports, and make zero outbound network connections or DNS queries (D7141-024, D7141-118, RFC-0001 REQ-SEC-009, 010, 032); if any module attempts a network call or socket bind, then startup guards shall throw, log the blocked attempt and exit 1. [example] [environment] | v0.2 |
| REQ-MCP-004 | If `viewsesh mcp` receives a malformed JSON-RPC frame, a frame exceeding 1 MiB, an unknown method or invalid tool arguments on standard input, then it shall return a JSON-RPC error response naming the error code, offending field or limit and remediation without terminating the session; when standard input reaches EOF or the process receives `SIGINT` or `SIGTERM`, the server shall close all read-only handles, delete its cache `work/<id>/` directory (RFC-0013 REQ-PTH-033) and exit 0. [property] | v0.2 |
| REQ-MCP-005 | Where `viewsesh mcp` runs in a packaged build, it shall start through the fixed `viewsesh` launcher (RFC-0001 REQ-CLI-026, D7141-040), and where it runs under plain Node it shall run on the floor Node release pinned in `.github/tool-pins.json` (RFC-0001 REQ-CLI-006, D7141-112) with read-only `RFC-0001 REQ-SEC-021` `--permission` grants on Node 25 and later; if a packaged launcher or permission grant check fails, then the process shall exit non-zero naming the missing grant or launcher mismatch. [example] [environment] | v0.2 |

### Read-only store, location guards and lifecycle

| ID | Requirement (EARS) | Target |
| --- | --- | --- |
| REQ-MCP-006 | `viewsesh mcp` shall open `viewsesh.db` and `index/search.db` strictly read-only with defensive mode on and `trusted_schema` off (RFC-0002 REQ-SEC-059, RFC-0012 REQ-SEC-455), taking zero writer locks and performing zero writes, migrations, reparses or index mutations; if the library requires `--migrate` or a newer viewsesh release, then startup shall exit 5 or 6 respectively (RFC-0001 REQ-CLI-016, 017, 021) with the remediation command on standard error. [example] | v0.2 |
| REQ-MCP-007 | Before opening a library, `viewsesh mcp` shall run RFC-0013 location checks (REQ-SEC-512 to 517, 535, 536, D7141-154): refusing network file systems with exit 3 naming the file-system type on standard error, refusing unconfirmed synced or unknown locations without `--allow-synced` with exit 3 naming the sync risk and `--allow-synced`, and printing the REQ-SEC-517 warning on standard error when opening a confirmed or `--allow-synced` location. [example] | v0.2 |
| REQ-MCP-008 | If `viewsesh.db` is missing, unreadable or fails RFC-0002 schema or integrity checks at startup, then `viewsesh mcp` shall exit 3 naming the failure on standard error and start no stdio session (RFC-0001 REQ-CLI-015); if `index/search.db` is missing or refused (RFC-0012 REQ-SEC-467), then `viewsesh mcp` shall stay online for session reads and keyword fallback where available, reporting the degraded index state in `library_status` and `search_records` with the remediation `viewsesh index`. [example] | v0.2 |
| REQ-MCP-009 | `viewsesh mcp` shall keep SQLite temporary files in its own `work/<id>/` directory under RFC-0013's cache role (REQ-SEC-506, REQ-PTH-032, 033, 036), set umask `077` on macOS and Linux (REQ-SEC-530) and write product logs only inside the library's `logs/` directory (or the `state` role `logs/` before library open) with zero record content or query text (REQ-SEC-508, REQ-LOG-017, 018); if the cache working directory cannot be created or locked, then startup shall exit 1 naming the failure on standard error. [example] [environment] | v0.2 |

### Read-only tool surface

| ID | Requirement (EARS) | Target |
| --- | --- | --- |
| REQ-MCP-010 | `viewsesh mcp` shall advertise and implement exclusively the five read-only tools `list_sessions`, `get_session`, `get_record`, `search_records` and `library_status`, each with a strict JSON Schema input contract and `readOnlyHint: true` and `destructiveHint: false` annotations; if a client calls an unlisted tool or passes unrecognized input properties, then the server shall return JSON-RPC error `-32602` naming the invalid tool or property and listing valid alternatives. [example] | v0.2 |
| REQ-MCP-011 | When a client calls `list_sessions`, the server shall return paginated session summaries (`sessionId`, `harness`, `nativeId`, `recordCount`, `firstTs`, `lastTs`, `versionCount`, `derived: true`) in deterministic order with opaque cursor pagination capped at 100 sessions per page (default 20); if `limit` is outside `1..100` or the cursor token is malformed, then the server shall return JSON-RPC error `-32602` naming the valid range or instructing the caller to omit `cursor` to restart pagination. [property] | v0.2 |
| REQ-MCP-012 | When a client calls `get_session` with a session selector and optional version prefix and record range, the server shall resolve the selector without merging versions (RFC-0001 REQ-UI-087) and return session metadata, version relations and a bounded page of records in source order (RFC-0001 REQ-UI-075); if a selector matches nothing or several sessions, then the server shall return a structured tool error naming candidate prefixes or directing the caller to `list_sessions`. [example] | v0.2 |
| REQ-MCP-013 | When a client calls `get_record` with a session selector and locator (or record hash lookup prefix), the server shall return the record's decoded text, every RFC-0002 provenance field with its field class (`asserted`, `computed`, `derived`), observation markers and byte-window pagination capped at 256 KiB per response (RFC-0001 REQ-SEC-012) with continuation offsets when the record exceeds the cap; if the locator or offset is invalid, then the server shall return a structured tool error naming the valid range. [property] | v0.2 |
| REQ-MCP-014 | When a client calls `search_records` with a query and optional filters (`session`, `harness`, `limit` in `1..50` default 20, `order`, `semantic`, `nearSpellings`, `contextLines` in `1..10`), the server shall run RFC-0012 search under the 2 s query time bound (RFC-0002 REQ-SEC-096, 097, RFC-0012 REQ-SRC-084, 234), label each result derived with its matching methods (REQ-SRC-010, 141), return `"no match by <methods>"` on empty matches (RFC-0001 REQ-UI-031) and return partial results with `incomplete: true` naming unfinished legs on timeout without returning `"no match"`; if the query is refused by the query parser, then the server shall return JSON-RPC error `-32602` stating the parser reason. [example] | v0.2 |
| REQ-MCP-015 | When a client calls `library_status`, the server shall return read-only library metadata (`schemaVersion`, `sessionCount`, `recordCount`, `locationClass`, `indexState`, `semanticEnabled`, `indexCoverage`, `viewseshVersion`, `buildHash`, `libraryPathSha256`) using plain SHA-256 for any path (D7141-134, RFC-0013 REQ-SEC-525) and zero raw file-system paths or record text; if `index/search.db` is degraded, then `indexState` shall name the state and remediation `viewsesh index`. [example] | v0.2 |

### Hostile-data containment, logging and v0.2 awareness

| ID | Requirement (EARS) | Target |
| --- | --- | --- |
| REQ-MCP-016 | Every tool response carrying transcript text or metadata shall wrap untrusted fields inside a structured envelope containing `dataOrigin: "untrusted-transcript"`, `claimsNotice` (stating bytes since ingest without forbidden forensic claims per D7141-038 and RFC-0001 REQ-UI-104) and per-record provenance (`fileHash`, `recordHash`, `locator`), escaping every RFC-0001 REQ-UI-026 control, invisible and bidirectional code point as JSON `\uXXXX` escapes (RFC-0001 REQ-CLI-023, P10); if serialization detects an unescaped forbidden code point, then the response builder shall fail closed, emit an internal error `-32603` and log `mcp.escape-error`. [property] | v0.2 |
| REQ-MCP-017 | Every serialized JSON-RPC tool response from `viewsesh mcp` shall stay within a hard payload ceiling of 512 KiB UTF-8; if a response would exceed 512 KiB, then the server shall truncate at a whole record or code-point boundary, set `truncated: true`, report the hidden byte and record counts alongside the continuation cursor or byte offset, and split zero multi-byte UTF-8 sequences or JSON escapes. [property] | v0.2 |
| REQ-MCP-018 | While `viewsesh mcp` processes requests, product logs shall emit exclusively typed RFC-0013 registry events (`mcp.started`, `mcp.tool.completed`, `mcp.tool.failed`, `mcp.stopped` and `search.completed` carrying only the seven aggregate and status attributes of D8326-002 and RFC-0012 REQ-SEC-474) with zero query text, snippets, record content or raw paths (RFC-0001 REQ-SEC-048, RFC-0012 REQ-SEC-456); if an event fails schema validation, then the logger shall reject it and emit `log.relay-rejected` without writing untyped text. [property] | v0.2 |
| REQ-MCP-019 | Where v0.2 redaction overlays (#363, P9) are present in `viewsesh.db`, `viewsesh mcp` shall apply active redaction overlays by default to `get_session`, `get_record` and `search_records` responses, replacing redacted spans with markers carrying `redacted: true`, the overlay ID and byte length while omitting redacted bytes from snippets and payloads; if an overlay record is unreadable or corrupt, then the server shall fail closed on the affected record and return a structured integrity error rather than leaking unredacted bytes. [example] | v0.2 |
| REQ-MCP-020 | Where v0.2 content deletion tombstones (#367, D7141-114, P9) are present in `viewsesh.db`, `viewsesh mcp` shall exclude deleted records from active `list_sessions` record counts (reporting tombstone counts separately as derived), omit deleted bytes from `get_session`, `get_record` and `search_records`, and return a structured `deleted-tombstone` marker citing the deletion custody entry when a caller requests a deleted record by locator or hash; if tombstone metadata is inconsistent with the custody chain, then the server shall report a structured integrity warning and omit the disputed payload. [example] | v0.2 |

## Design

### Transport, framing and CLI integration

`viewsesh mcp` joins `packages/cli` as a subcommand sharing `@viewsesh/core`
(P5). It reuses the CLI's argument parser, `RFC-0013` path resolver, location
checker and product logger. Startup parses arguments before opening any log
file (`RFC-0013 REQ-CLI-112`), checks library location (`REQ-MCP-007`), probes
`viewsesh.db` read-only (`REQ-MCP-006`) and enters the newline-delimited
JSON-RPC 2.0 stdio loop (`REQ-MCP-001`).

```text
Agent host (Claude Code, Cursor, Antigravity, Codex)
   |  stdin:  newline-delimited JSON-RPC 2.0 requests (<= 1 MiB/frame)
   |  stdout: newline-delimited JSON-RPC 2.0 responses (<= 512 KiB/frame)
   v
viewsesh mcp [--library <dir>] [--allow-synced] [--quiet] [--debug]
   |-- stderr: warnings (REQ-SEC-517), errors, --debug log records
   |-- read-only SQLite (defensive, trusted_schema=OFF): viewsesh.db
   |-- read-only SQLite (defensive, trusted_schema=OFF): index/search.db
   |-- cache role: work/<id>/ (SQLite temp files, deleted on exit)
   |-- logs/: typed JSONL product logs (aggregate-only, zero content)
   `-- network: disabled (globals replaced, zero sockets, zero DNS)
```

Startup exit codes follow `RFC-0001 REQ-CLI-021` precedence (S3)
(`0, 2, 3, 6, 5, 4, then 1 or 7`):

| Condition | Exit code | Diagnostic and recovery action |
| --- | --- | --- |
| Clean shutdown on EOF, `SIGINT`, `SIGTERM`, or `--help` | 0 | Close read-only handles and remove `work/<id>/`. |
| Unknown flag or unexpected positional argument | 2 | Print usage on stderr; caller fixes command line. |
| Network library, unconfirmed synced/unknown location, missing/corrupt `viewsesh.db` | 3 | Print reason (and `--allow-synced` when synced) on stderr; caller moves library or passes `--allow-synced`. |
| Library schema newer than binary | 6 | Print required upgrade notice on stderr; user updates viewsesh. |
| Library schema older and needs migration | 5 | Print `viewsesh <cmd> --migrate` notice on stderr; user migrates explicitly outside MCP. |
| Unexpected internal or frame error | 1 | Log sanitized error and append `Log: <path>` on stderr (`REQ-CLI-108`). |

Exit code 4 (writer lock timeout) and exit code 7 (incomplete verification
root) are unused by `viewsesh mcp` because the server takes zero writer locks
and runs no root verification writes.

### Tool contracts

All five tools declare `readOnlyHint: true` and `destructiveHint: false`
(`REQ-MCP-010`) and reject unknown properties (`additionalProperties: false`).

| Tool | Inputs | Output summary | Failure and recovery |
| --- | --- | --- | --- |
| `list_sessions` | `harness?`, `limit?` (`1..100`, default 20), `cursor?` | Paginated session summaries (`derived: true`) + `nextCursor?` | `-32602` on bad `limit` or cursor; omit `cursor` to restart. |
| `get_session` | `session` (required), `versionPrefix?`, `startSeq?`, `limit?` (`1..100`, default 50), `cursor?` | Session metadata, version relations, source-ordered records in hostile-data envelope | Structured error with candidate prefixes on ambiguity, or `list_sessions` pointer on miss. |
| `get_record` | `session` (required), `locator` or `recordHashPrefix`, `byteOffset?`, `maxBytes?` (`1..262144`, default 65536) | Decoded record text, `RFC-0002` provenance with field classes, observations, next byte offset | Structured error naming valid range or `deleted-tombstone` marker (`REQ-MCP-020`). |
| `search_records` | `query` (required), `session?`, `harness?`, `limit?` (`1..50`, default 20), `order?`, `semantic?`, `nearSpellings?`, `contextLines?` (`1..10`) | `RFC-0012` derived results with method labels, snippets in hostile-data envelope, `incomplete` flag | `-32602` on refused query; partial results + `incomplete: true` on 2 s timeout; `"no match by <methods>"` on empty. |
| `library_status` | `{}` (empty object) | `schemaVersion`, counts, `locationClass`, `indexState`, `semanticEnabled`, `indexCoverage`, `viewseshVersion`, `buildHash`, `libraryPathSha256` | Reports degraded `index/search.db` with `viewsesh index` remediation. |

### Hostile-data containment envelope

Every response from `get_session`, `get_record` and `search_records` places
transcript-derived strings inside a uniform envelope (`REQ-MCP-016`):

```json
{
  "schemaVersion": 1,
  "dataOrigin": "untrusted-transcript",
  "claimsNotice": "Bytes and derived indexes reflect stored records since ingest.",
  "truncated": false,
  "items": [
    {
      "fileHash": "e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855",
      "recordHash": "9f86d081884c7d659a2feaa0c55ad015a3bf4f1b2b0b822cd15d6c15b0f00a08",
      "locator": { "kind": "line", "line": 42, "byteOffset": 1824 },
      "content": "Synthetic assistant reply with \\u202e escaped."
    }
  ]
}
```

Serialization applies the same `\uXXXX` escaping for `RFC-0001 REQ-UI-026`
code points as `packages/cli` (`REQ-CLI-023`). Responses exceeding 512 KiB
UTF-8 (`REQ-MCP-017`) truncate cleanly at whole-record or code-point boundaries
and populate `truncated: true`, `hiddenBytes`, `hiddenRecords` and
`nextCursor` or `nextByteOffset`.

### Product logging and v0.2 redaction and deletion

`viewsesh mcp` registers four typed `RFC-0013` events (`mcp.started`,
`mcp.tool.completed`, `mcp.tool.failed`, `mcp.stopped`) containing only tool
name, duration in milliseconds, result count, `truncated` flag and sanitized
error code (`RFC-0013 REQ-SEC-527`). Search calls reuse `search.completed`
with the seven aggregate and status attributes permitted by `D8326-002` and
`RFC-0012 REQ-SEC-474` (`keyword_count`, `semantic_count`, `total_results`,
`keyword_ms`, `semantic_ms`, `total_ms`, `incomplete`). Query text, snippets,
record bytes and raw file-system paths stay out of every log record
(`REQ-MCP-018`).

When v0.2 redaction overlays (`#363`) or content deletion tombstones (`#367`)
exist in `viewsesh.db`, the server applies them before serialization
(`REQ-MCP-019`, `REQ-MCP-020`). Redacted spans render as structured markers
carrying the overlay ID and byte length; deleted records return
`deleted-tombstone` markers referencing the deletion custody entry and omit
deleted bytes from search results and session views.

### Complete user path and recovery case

**User path (agent search and provenance inspection over stdio):**

1. An agent host launches `viewsesh mcp --library /path/to/library`.
2. The server verifies the local file system, opens `viewsesh.db` and
   `index/search.db` read-only, logs `mcp.started` and waits on stdin.
3. The host sends `initialize`, then `tools/list`, receiving the five
   read-only tool schemas.
4. The host calls `library_status` to confirm `indexState: "ready"` and
   `schemaVersion`, then calls `search_records` with
   `{"query": "timeout", "limit": 10}`.
5. The server runs `RFC-0012` search within 2 s, logs `search.completed`
   (aggregate counts and timings only) and returns derived matches wrapped in
   the `untrusted-transcript` envelope.
6. The host calls `get_record` with the chosen session selector and locator,
   inspects the record text and `RFC-0002` provenance fields, and closes stdin;
   the server removes `work/<id>/`, logs `mcp.stopped` and exits 0.

**Recovery case (synced-folder refusal, malformed frame and missing index):**

1. An operator points an agent host at an unconfirmed synced library folder.
   `viewsesh mcp` refuses startup with exit 3 and prints the sync risk and
   `--allow-synced` on stderr (`REQ-MCP-007`). The operator moves the library
   to a local directory (or passes `--allow-synced` after confirming) and
   restarts; startup succeeds with a stderr caution when synced.
2. During the session, `index/search.db` is absent. `library_status` reports
   `indexState: "missing"` with remediation `viewsesh index`; `get_session`
   and `get_record` continue serving records, and `search_records` falls back
   to keyword-only search where available while flagging degraded index state
   (`REQ-MCP-008`).
3. If the host sends a malformed JSON-RPC line or an unrecognized property on
   `search_records`, the server replies with JSON-RPC error `-32700` or
   `-32602` naming the issue and keeps the stdio session alive (`REQ-MCP-004`,
   `REQ-MCP-010`).

## Alternatives

- **Local HTTP or WebSocket MCP server:** rejected by `D7141-118` and
  `D7141-024`; listening ports widen the local attack surface across browser
  tabs and other local processes.
- **Writable MCP tools (`ingest`, `reparse`, `export`):** rejected by
  `D7141-118` and `P5`; evidence ingestion, migration and export remain
  explicit user or CLI actions so an agent cannot mutate a library silently.
- **Bundling MCP inside the Electron main process:** rejected by `P5` and
  `RFC-0001 REQ-STO-007`; keeping `viewsesh mcp` in `packages/cli` over
  `@viewsesh/core` allows headless plain-Node and packaged `--cli` execution
  without Electron.
- **Returning raw unescaped bytes in tool responses:** rejected by `P10` and
  `D7141-029`; control and bidirectional characters can spoof agent prompts or
  terminal logs, so JSON `\uXXXX` escaping and explicit provenance envelopes
  stay mandatory.

## Security and privacy

- **Untrusted transcript data and prompt injection (`P10`, `D7141-029`).**
  Every transcript payload travels inside an `untrusted-transcript` envelope
  with `\uXXXX` escaping for `REQ-UI-026` code points (`REQ-MCP-016`) and a
  512 KiB response ceiling (`REQ-MCP-017`). Residual risk: downstream LLM
  hosts decide how strongly they isolate untrusted tool outputs.
- **Zero network and read-only SQLite isolation (`P4`, `P6`).** Startup
  replaces `fetch`, `WebSocket` and `EventSource` globals (`RFC-0001
  REQ-SEC-032`), opens `viewsesh.db` and `index/search.db` read-only with
  defensive mode and `trusted_schema = OFF` (`REQ-MCP-006`) and applies
  `--permission` read-only grants on Node 25+ (`REQ-MCP-005`). Residual risk:
  a native SQLite memory-safety flaw reached through a corrupted database runs
  as the invoking user, matching `RFC-0001` Security and privacy.
- **Log and path privacy (`P11`, `D7141-134`, `D8326-002`).** `library_status`
  and product logs emit paths solely as plain SHA-256 hashes (pseudonymous)
  and omit query text, snippets and record bytes (`REQ-MCP-015`, `018`).
- **Redaction and deletion fail-closed (`P9`, `#363`, `#367`).** Corrupt
  redaction overlays or inconsistent deletion tombstones fail closed and omit
  the affected payload (`REQ-MCP-019`, `020`).

## Test plan

Every requirement maps to failing feature `F-MCP-001` (proposed under `#368`,
target `v0.2`). Rows tagged `[environment]` require an environment test named
`<ID> environment: <where it runs>` alongside offline unit or property suites.

| Requirement | Feature | Tier and proof | Input, expected outcome and negative control | Environment and open issue |
| --- | --- | --- | --- | --- |
| REQ-MCP-001 | F-MCP-001 | CLI integration, `[example] [environment]` | Spawn `viewsesh mcp` over stdio pipes with valid flags and `--help` (exit 0); unknown flag or extra positional exits 2 with stderr usage | Plain Node and packaged launcher on macOS, Linux, Windows; `#368` |
| REQ-MCP-002 | F-MCP-001 | Property (`packages/cli/test`), `[property]` | Fuzz concurrent warnings, `--debug` logs and tool errors; stdout holds only valid JSON-RPC frames while stderr holds all diagnostics; planted raw stdout write triggers fail-closed exit 1 | Offline; `#368` |
| REQ-MCP-003 | F-MCP-001 | Lint + OS network audit, `[example] [environment]` | Biome bans network imports; OS-level network namespace / firewall audit shows zero sockets, binds or DNS queries during a full MCP session; planted socket bind throws and exits 1 | Linux netns / macOS & Windows firewall audit; `#368` |
| REQ-MCP-004 | F-MCP-001 | Property (`packages/cli/test`), `[property]` | Fuzz truncated JSON, >1 MiB frames, unknown methods and bad args; server returns structured JSON-RPC errors and stays alive; EOF / `SIGINT` / `SIGTERM` cleans `work/<id>/` and exits 0 | Offline; `#368` |
| REQ-MCP-005 | F-MCP-001 | Packaging + floor Node + Node 25+ perm test, `[example] [environment]` | Run `viewsesh mcp` through packaged launcher, under `.github/tool-pins.json` floor Node and under Node 25+ `--permission`; write attempt under `--permission` fails `ERR_ACCESS_DENIED` | Packaged artifact + floor Node + Node 25+ CI jobs; `#368` |
| REQ-MCP-006 | F-MCP-001 | Unit + integration, `[example]` | Open fixture library read-only; verify zero bytes written, defensive mode and `trusted_schema=OFF`; older schema exits 5 and newer schema exits 6 with stderr remediation | Offline; `#368` |
| REQ-MCP-007 | F-MCP-001 | Unit + integration, `[example]` | Mock network FS exits 3 naming FS type; unconfirmed synced/unknown location without `--allow-synced` exits 3 naming risk and flag; `--allow-synced` opens with stderr caution | Offline; `#368` |
| REQ-MCP-008 | F-MCP-001 | Unit + integration, `[example]` | Missing or corrupt `viewsesh.db` exits 3; missing or refused `index/search.db` keeps `get_session`/`get_record` online and reports degraded state with `viewsesh index` remediation | Offline; `#368` |
| REQ-MCP-009 | F-MCP-001 | Integration, `[example] [environment]` | Inspect `work/<id>/` under cache role, `0700`/`0600` modes (umask `077`) on macOS/Linux and log directory placement; unwritable cache dir exits 1 with stderr reason | macOS, Linux, Windows CI; `#368` |
| REQ-MCP-010 | F-MCP-001 | Unit (`packages/cli/test`), `[example]` | `tools/list` returns exactly the five tools with `readOnlyHint: true` and `destructiveHint: false`; unlisted tool name or extra property returns `-32602` | Offline; `#368` |
| REQ-MCP-011 | F-MCP-001 | Property (`packages/cli/test`), `[property]` | Generated multi-session libraries paginate deterministically across all pages with `limit` in `1..100`; out-of-range `limit` or corrupted cursor returns `-32602` | Offline; `#368` |
| REQ-MCP-012 | F-MCP-001 | Unit (`packages/cli/test`), `[example]` | Multi-version fixture returns source-ordered records without merging versions; ambiguous prefix returns candidate prefixes; missing selector points to `list_sessions` | Offline; `#368` |
| REQ-MCP-013 | F-MCP-001 | Property (`packages/cli/test`), `[property]` | Generated records across locator kinds and >256 KiB payloads return complete `RFC-0002` provenance with field classes and valid byte-window continuation offsets; bad offset returns error | Offline; `#368` |
| REQ-MCP-014 | F-MCP-001 | Integration (`packages/cli/test`), `[example]` | Valid query returns derived results with method labels; empty match returns `"no match by <methods>"`; injected 2 s timeout returns partial results with `incomplete: true`; refused query returns `-32602` | Offline; `#368` |
| REQ-MCP-015 | F-MCP-001 | Unit (`packages/cli/test`), `[example]` | `library_status` returns schema, counts, index state and `libraryPathSha256` with zero raw paths or record text; degraded index reports `viewsesh index` remediation | Offline; `#368` |
| REQ-MCP-016 | F-MCP-001 | Property (`packages/cli/test`), `[property]` | Generated hostile records with bidi, control, invisible and prompt-injection text always return `untrusted-transcript` envelope, compliant `claimsNotice`, provenance and `\uXXXX` escapes; planted unescaped code point returns `-32603` | Offline; `#368` |
| REQ-MCP-017 | F-MCP-001 | Property (`packages/cli/test`), `[property]` | Generated oversized records and multi-byte UTF-8 payloads never exceed 512 KiB UTF-8, never split code points or escapes, and set `truncated: true` with hidden counts and continuation token | Offline; `#368` |
| REQ-MCP-018 | F-MCP-001 | Property (`packages/cli/test`), `[property]` | Run all five tools over hostile fixtures and inspect product logs; logs hold only typed registry events and `D8326-002` aggregate search attributes with zero query text, snippets, record content or raw paths | Offline; `#368` |
| REQ-MCP-019 | F-MCP-001 | Integration (`packages/cli/test`), `[example]` | Fixture library with v0.2 redaction overlays masks redacted spans with overlay ID and length across `get_session`, `get_record` and `search_records`; corrupt overlay fails closed without leaking bytes | Offline; `#368`, `#363` |
| REQ-MCP-020 | F-MCP-001 | Integration (`packages/cli/test`), `[example]` | Fixture library with v0.2 deletion tombstones omits deleted bytes from active counts, views and search, returning `deleted-tombstone` citing the custody entry; inconsistent tombstone omits payload with integrity warning | Offline; `#368`, `#367` |

## Unresolved questions

- Should `viewsesh mcp` implement its JSON-RPC 2.0 stdio transport with zero
  third-party runtime dependencies or adopt the official `@modelcontextprotocol/sdk`
  package after Phase 2 tool evaluation? Owner: CLI and MCP implementer
  (`#368`). Suggested resolution: implement the five-tool stdio JSON-RPC 2.0
  subset directly in TypeScript with zero new dependencies to preserve the
  offline security posture and avoid SDK transitive churn, revisiting the SDK
  only if v0.2 adds MCP prompts or sampling capabilities.
- Should `viewsesh mcp` expose MCP `resources` (for example `viewsesh://session/<id>`)
  alongside the five tools in v0.2? Owner: MCP specification owner (`#368`).
  Suggested resolution: keep v0.2 tools-only so every read passes through the
  bounded pagination, hostile-data envelope and redaction checks of
  `REQ-MCP-010` to `020`, adding `resources` only if a host requires them in a
  later amendment.
- Should a future v0.2 redaction amendment (`#363`) add an explicit CLI opt-in
  flag for unredacted MCP reads, or keep `viewsesh mcp` permanently redacted?
  Owner: redaction specification owner (`#363`) and commander. Suggested
  resolution: keep `viewsesh mcp` redacted by default with zero unredacted
  override in v0.2; require explicit human CLI or desktop inspection for
  unredacted bytes unless the commander approves an opt-in flag in `#363`.
- How should multiple concurrent `viewsesh mcp` processes behave against a
  library in SQLite WAL mode while the desktop app writes? Owner: storage and
  CLI owner (`#368`, `RFC-0002`). Suggested resolution: rely on SQLite WAL
  concurrent readers with `busy_timeout` set for read-only snapshot retries so
  multiple agent hosts read safely without taking writer locks.

## Sources

- S1. `docs/decisions.md` at `3a14a95d` (`D7141-024`, `D7141-029`,
  `D7141-038`, `D7141-040`, `D7141-061`, `D7141-112`, `D7141-114`,
  `D7141-118`, `D7141-148`, `D7141-154`, `D40ff-008`, `D717a-005`,
  `D2882-019`, `D8326-002`) and `docs/design-principles.md` at `3a14a95d`
  (`P2`, `P4`, `P5`, `P6`, `P8`, `P9`, `P10`, `P11`, `P12`, `P17`, `P21`).
- S2. `rfcs/README.md` (`REQ-MCP-001` to `049` reservation for `0037`, `#368`,
  `D7141-118`, `v0.2`), `rfcs/TEMPLATE.md`, `rfcs/0001-architecture.md`
  (v1.21, `REQ-CLI-001` to `028`, `REQ-SEC-009`, `010`, `012`, `021`, `032`,
  `048`, `REQ-STO-007`, `REQ-UI-026`, `031`, `075`, `087`, `104`),
  `rfcs/0002-data-model-provenance-dedup.md` (v1.18, `REQ-SEC-059`, `096`,
  `097`), `rfcs/0013-application-files-and-logging.md` (v1.8, `REQ-CLI-100` to
  `113`, `REQ-PTH-032`, `033`, `036`, `REQ-LOG-017`, `018`, `033`,
  `REQ-SEC-506`, `508`, `512` to `517`, `525`, `527`, `530`, `535`, `536`) and
  `rfcs/0021-developer-experience-and-releases.md` (v1.4, `REQ-DOC-001` to
  `012`) at `3a14a95d`, plus `rfcs/0012-search.md` (v1.21 in the Phase 6
  working tree, `REQ-SRC-010`, `084`, `141`, `234`, `REQ-SEC-455`, `456`,
  `467`, `472` superseded by `474` under `D8326-002`).
- S3. `packages/cli/src/index.ts` at `3a14a95d` (dispatched CLI commands,
  exit-code precedence and stream handling).
- S4. `docs/plans/357-rfc-consolidation.md` at `3a14a95d` (Phase 6 product
  capabilities scope and v0.2 roadmap items `#363`, `#367`, `#368`).
