# RFC-0037 Test plan: Read-only stdio MCP server

- Supplement to: [RFC-0037](../../../rfcs/0037-mcp-server.md)
- Normative status: Non-normative reference (requirements live exclusively in
  RFC-0037)

Verification catalog for `RFC-0037` (`REQ-MCP-001` to `020`, `D8326-010`).

## TC-0037-01

Every requirement maps to failing feature `F-MCP-001` (proposed under `#368`,
target `v0.2`). Rows tagged `[environment]` require an environment test named
`<ID> environment: <where it runs>` alongside offline unit or property suites.

| Case | Requirement | Feature | Tier and proof | Input, expected outcome and negative control | Environment and open issue |
| --- | --- | --- | --- | --- | --- |
| TC-0037-01 | REQ-MCP-001 | F-MCP-001 | CLI integration, `[example] [environment]` | Spawn `viewsesh mcp` over stdio pipes with valid flags and `--help` (exit 0); unknown flag or extra positional exits 2 with stderr usage | Plain Node and packaged launcher on macOS, Linux, Windows; `#368` |
| TC-0037-02 | REQ-MCP-002 | F-MCP-001 | Property (`packages/cli/test`), `[property]` | Fuzz concurrent warnings, `--debug` logs and tool errors; stdout holds only valid JSON-RPC frames while stderr holds all diagnostics; planted raw stdout write triggers fail-closed exit 1 | Offline; `#368` |
| TC-0037-03 | REQ-MCP-003 | F-MCP-001 | Lint + OS network audit, `[example] [environment]` | Biome bans network imports; OS-level network namespace / firewall audit shows zero sockets, binds or DNS queries during a full MCP session; planted socket bind throws and exits 1 | Linux netns / macOS & Windows firewall audit; `#368` |
| TC-0037-04 | REQ-MCP-004 | F-MCP-001 | Property (`packages/cli/test`), `[property]` | Fuzz truncated JSON, >1 MiB frames, unknown methods and bad args; server returns structured JSON-RPC errors and stays alive; EOF / `SIGINT` / `SIGTERM` cleans `work/<id>/` and exits 0 | Offline; `#368` |
| TC-0037-05 | REQ-MCP-005 | F-MCP-001 | Packaging + floor Node + Node 25+ perm test, `[example] [environment]` | Run `viewsesh mcp` through packaged launcher, under `.github/tool-pins.json` floor Node and under Node 25+ `--permission`; write attempt under `--permission` fails `ERR_ACCESS_DENIED` | Packaged artifact + floor Node + Node 25+ CI jobs; `#368` |
| TC-0037-06 | REQ-MCP-006 | F-MCP-001 | Unit + integration, `[example]` | Open fixture library read-only; verify zero bytes written, defensive mode and `trusted_schema=OFF`; older schema exits 5 and newer schema exits 6 with stderr remediation | Offline; `#368` |
| TC-0037-07 | REQ-MCP-007 | F-MCP-001 | Unit + integration, `[example]` | Mock network FS exits 3 naming FS type; unconfirmed synced/unknown location without `--allow-synced` exits 3 naming risk and flag; `--allow-synced` opens with stderr caution | Offline; `#368` |
| TC-0037-08 | REQ-MCP-008 | F-MCP-001 | Unit + integration, `[example]` | Missing or corrupt `viewsesh.db` exits 3; missing or refused `index/search.db` keeps `get_session`/`get_record` online and reports degraded state with `viewsesh index` remediation | Offline; `#368` |
| TC-0037-09 | REQ-MCP-009 | F-MCP-001 | Integration, `[example] [environment]` | Inspect `work/<id>/` under cache role, `0700`/`0600` modes (umask `077`) on macOS/Linux and log directory placement; unwritable cache dir exits 1 with stderr reason | macOS, Linux, Windows CI; `#368` |
| TC-0037-10 | REQ-MCP-010 | F-MCP-001 | Unit (`packages/cli/test`), `[example]` | `tools/list` returns exactly the five tools with `readOnlyHint: true` and `destructiveHint: false`; unlisted tool name or extra property returns `-32602` | Offline; `#368` |
| TC-0037-11 | REQ-MCP-011 | F-MCP-001 | Property (`packages/cli/test`), `[property]` | Generated multi-session libraries paginate deterministically across all pages with `limit` in `1..100`; out-of-range `limit` or corrupted cursor returns `-32602` | Offline; `#368` |
| TC-0037-12 | REQ-MCP-012 | F-MCP-001 | Unit (`packages/cli/test`), `[example]` | Multi-version fixture returns source-ordered records without merging versions; ambiguous prefix returns candidate prefixes; missing selector points to `list_sessions` | Offline; `#368` |
| TC-0037-13 | REQ-MCP-013 | F-MCP-001 | Property (`packages/cli/test`), `[property]` | Generated records across locator kinds and >256 KiB payloads return complete `RFC-0002` provenance with field classes and valid byte-window continuation offsets; bad offset returns error | Offline; `#368` |
| TC-0037-14 | REQ-MCP-014 | F-MCP-001 | Integration (`packages/cli/test`), `[example]` | Valid query returns derived results with method labels; empty match returns `"no match by <methods>"`; injected 2 s timeout returns partial results with `incomplete: true`; refused query returns `-32602` | Offline; `#368` |
| TC-0037-15 | REQ-MCP-015 | F-MCP-001 | Unit (`packages/cli/test`), `[example]` | `library_status` returns schema, counts, index state and `libraryPathSha256` with zero raw paths or record text; degraded index reports `viewsesh index` remediation | Offline; `#368` |
| TC-0037-16 | REQ-MCP-016 | F-MCP-001 | Property (`packages/cli/test`), `[property]` | Generated hostile records with bidi, control, invisible and prompt-injection text always return `untrusted-transcript` envelope, compliant `claimsNotice`, provenance and `\uXXXX` escapes; planted unescaped code point returns `-32603` | Offline; `#368` |
| TC-0037-17 | REQ-MCP-017 | F-MCP-001 | Property (`packages/cli/test`), `[property]` | Generated oversized records and multi-byte UTF-8 payloads never exceed 512 KiB UTF-8, never split code points or escapes, and set `truncated: true` with hidden counts and continuation token | Offline; `#368` |
| TC-0037-18 | REQ-MCP-018 | F-MCP-001 | Property (`packages/cli/test`), `[property]` | Run all five tools over hostile fixtures and inspect product logs; logs hold only typed registry events and `D8326-002` aggregate search attributes with zero query text, snippets, record content or raw paths | Offline; `#368` |
| TC-0037-19 | REQ-MCP-019 | F-MCP-001 | Integration (`packages/cli/test`), `[example]` | Fixture library with v0.2 redaction overlays masks redacted spans with overlay ID and length across `get_session`, `get_record` and `search_records`; corrupt overlay fails closed without leaking bytes | Offline; `#368`, `#363` |
| TC-0037-20 | REQ-MCP-020 | F-MCP-001 | Integration (`packages/cli/test`), `[example]` | Fixture library with v0.2 deletion tombstones omits deleted bytes from active counts, views and search, returning `deleted-tombstone` citing the custody entry; inconsistent tombstone omits payload with integrity warning | Offline; `#368`, `#367` |
