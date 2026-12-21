# RFC-0003: Ingest adapters

- Status: Accepted (2026-12-10, D7141-160)
- Created: 2026-12-08
- Authors: session commander 7141 (Claude Code), for the maintainer
- Supersedes:
- Superseded by:

Versions:

- v1.8 (2026-12-21, by pull request (D7141-056), mission
  Mcdf7-003-consolidate-rfc0002-rfc0003 for M8326-002-product-architecture):
  adds REQ-ING-041 superseding REQ-ING-021 under Df9cf-049 (A1831), applying
  the per-adapter stored-record version-bump rule before and after release
  with its conformance failure action (D40ff-008) while preserving D65ce-076,
  077, 079 and #167/#193 history and recording D8326-001 (#252: `antigravity`
  `0.1.1`, `cursor-cli` retained at `0.1.1` until #233/#234, and `verify`
  reporting ambiguous `0.1.0` producer provenance). Documents the four
  shared identity readings (#231) in Design "Identity" and the unified
  escaped field-path grammar for `rawNumbers` and `uninterpretedPaths`
  (#233) in Design "Field maps and catalogs". Updates "Test plan" and
  "Unresolved questions" to credit #209 and retain #230, #231, #233, #234,
  #252, and #378 proof gaps.
- v1.7 (2026-12-13, mission 65ce-25-ingest-conformance, writer
  65ce-25-3-os-metadata-skip; by pull request, D7141-056): follows
  D65ce-036 and D65ce-037 (the commander, 2026-12-13; recorded by mission
  65ce-11 in the [decision log](../docs/decisions.md)). Adds REQ-ING-039
  (a `.DS_Store` or `._*` file is neither claimed nor opened, before the
  credential list and every claim rule) and REQ-ING-040 (its occurrence is
  recorded as skipped with reason `os-metadata`, since RFC-0002
  REQ-PRV-010 records every directory entry); "Claim rules" tries those
  names first, so a file the credential list also matches is skipped, not
  stored on opt-in (REQ-SEC-107, RFC-0002 REQ-PRV-033); one test-plan
  row. Table separator rows take spaced pipes (markdownlint MD060,
  D7141-049). Doc review 07b6-1-doc-review-0003: the decisions are cited
  by ID, their words kept in the decision log. Compliance review
  07b6-2-compliance: the credential-list precedence is stated, and a
  directory named `._d` is tested.
- v1.6 (2026-12-10, mission 7141-83-accept, writer 745c-8): the fixes of
  conformance review 745c-3 for acceptance. Each requirement that held
  more than one obligation keeps its first, and the others move to new IDs
  (W7 to W22): REQ-ING-021 from 002, 022 and 023 from 004, 024 from 005,
  025 and 026 from 006, 027 from 007, 028 from 008, 029 from 009, 030 from
  010, 031 from 012, 032 from 013, 033 from 014, 034 from 015, 035 from
  019, 036 from 020; REQ-SEC-103 to 105 from 100, 106 and 107 from 101,
  108 and 109 from 102. Citations of RFC-0002's split IDs name REQ-PRV-054
  and 050 (W1 to W3). REQ-ING-001 names the field catalog beside the field
  map, and "Field maps and catalogs" says what a field map is (W4);
  REQ-ING-003 says how the credential list matches paths (W5). REQ-ING-002,
  007, 009, 010 and 012 are tagged `[example]`, and a test row over
  generated inputs proves 003, 006, 008, 011 and 013 (W6). "Time" gives an
  epoch integer zone source `written` (W14); a third departure from the
  research: plain-transcript records are not marked derived (W23).
  Session commander rulings, review after: new REQ-ING-037 and 038, a
  render role and a tab width per catalogued field, which RFC-0001 reads
  (745c-10; the seven roles are the parts that RFC-0001 REQ-UI-061 and its
  Unresolved question name, in 7141-83-accept's reading, review after);
  REQ-SEC-107 leaves a credential-list entry unclaimed under a claim rule,
  on opt-in too (745c-11); REQ-ING-016 and 017 run when `viewsesh verify`
  runs (745c-12); a source role outside the six gives role `none`, with an
  `unknown-role` case per adapter that copies a source role (745c-13); a
  set whose identity row is missing, empty or not the only one has no
  identity (REQ-ING-024, 745c-14); the claim order is credential list,
  sidecar rows, preserved-file rows, then the other rows in table order,
  and `conversations/store.db` joins the near misses (745c-15). Doc review
  745c-11-docrev: wrapping, and the claim order as a numbered list.
  Re-check 745c-12 of the changed lines (in place of a design round,
  D7141-086): REQ-SEC-103 is one clause (R6) and REQ-ING-021's subject is
  the adapter (R7). The fixture cases the test plan now names, and the
  `case.json` citations of the moved parts, follow in the fixtures (R8).
- v1.5 (2026-12-09, mission 2e00-14-amend-rfc1): follows
  [RFC-0012](0012-search.md), "Changes other documents need": REQ-ING-001's
  field map gives each field its search role (`text`, `tool`, `harness` or
  `none`; RFC-0012 REQ-SRC-007, 023, 105). The ID keeps its number while
  this RFC is Proposed. Doc review 2e00-18's author items: "Field maps and
  catalogs" gives `catalog.json` each field's search role, and the
  REQ-ING-001 test row checks that every field carries one.
- v1.4 (2026-12-09, doc review dcbb-4-doc-0003): the test plan names the
  Claude Code input directories `cc-<case>/`, takes `session-2x` from
  7141-20 rather than the 7141-2 builder, and links the fixture rules;
  content signatures are tried in table order; `polymorphic` and
  `cursor-cli/plain-transcript` join the rows their cases prove.
- v1.3 (2026-12-09, mission 7141-44-rfc-sync): the test plan names the
  synthetic cases of `fixtures/synthetic/` (mission 7141-41), the 63/64-line
  router boundary and the identity tie case among them; adapter versions
  are `MAJOR.MINOR.PATCH`, and a newer one adds a parse beside the old
  records (RFC-0002 v1.8, "Adapter upgrades").
- v1.2 (2026-12-08): D7141-053 settles two open questions: Codex ships in
  v0.1 on fixtures, and field maps may name fields from vendor descriptors.
- v1.1 (2026-12-08): doc-review answers: departures from the research
  stated, later adapters listed, a leading-dot rule for credential names,
  Antigravity role order, all 13 Codex kinds, Codex thread and session
  IDs.
- v1.0 (2026-12-08): first version, from research notes 7141-1, 7141-2,
  7141-3, 7141-17 and 7141-20.

## Summary

An adapter turns one harness's files into the records of
[RFC-0002](0002-data-model-provenance-dedup.md). viewsesh v0.1 ships four:
Claude Code, the Cursor agent CLI (1.x and 2.x), Antigravity and Codex CLI.
Path rules decide which files are claimed, without opening any; content
decides which adapter parses a claimed file. Each adapter maps every line or
SQLite row to exactly one record, derives transcript identity from content,
publishes a field catalog, verifies the hashes its harness writes, and keeps
what it cannot interpret. Adapters open no path, decrypt nothing and call no
harness.

## Motivation

D7141-005 covers Claude Code, the Cursor agent CLI's SQLite stores "and
other harnesses (Antigravity named)" ([decision log](../docs/decisions.md)).
RFC-0002 leaves to this RFC which files an adapter claims (REQ-PRV-011), the
identity rule (REQ-DED-007), the field catalog (REQ-PRV-017), the
harness-native hashes (REQ-PRV-028), the credential names adapters add, and
the adapter that preserves Antigravity `.pb` files (REQ-DED-009).

The format research shapes the design:

- File names do not identify transcripts: archive copies are renamed, and
  legacy subagent names collide across dates
  ([7141-1](../docs/research/7141-1-cc-format-claude-code-format.md)
  finding 7).
- Formats drift: 62 Claude Code versions in the corpus, with record
  families that appear and vanish (7141-1 findings 1 and 4); new protobuf
  fields across agent CLI builds
  ([7141-2](../docs/research/7141-2-cursor-db-cursor-agent-store.md)
  section 8, [7141-20](../docs/research/7141-20-agentcli2-format.md)
  section 7).
- One folder can hold several harnesses: two files in the Claude Code
  archive have the line shape of agent CLI plain transcripts (7141-1 E6,
  7141-2 section 2).
- The agent CLI 2.x keeps the 1.x record model in another SQLite container
  (7141-20 section 7).
- Antigravity's legacy `.pb` files are encrypted
  ([7141-3](../docs/research/7141-3-other-harness-formats.md) section 2.3)
  and are preserved, not decrypted, in v0.1 (D7141-025); its current `.db`
  files are plain SQLite ([7141-17](../docs/research/7141-17-agy-cli-format.md)
  section 6).

## Requirements

### Adapter contract

| ID | Requirement (EARS) |
| --- | --- |
| REQ-ING-001 | Each adapter shall declare, as data in `packages/core`, its name and version (`MAJOR.MINOR.PATCH` with an optional pre-release and no build metadata, RFC-0002 "Adapter upgrades"), the harness it reads, its claim rules, its field map and its field catalog, with each field's search role (`text`, `tool`, `harness` or `none`, RFC-0012 REQ-SRC-007, 023, 105), the harness-native hashes it verifies, its credential names and its harness's documented local retention (or `unknown`). [example] |
| REQ-ING-037 | Each field catalog shall give every field exactly one render role (`message-text`, `tool-name`, `tool-arguments`, `command-line`, `tool-result`, `command-output` or `other`; Design, "Field maps and catalogs"), `other` where the adapter states none; RFC-0001 "Content rendering" shows an `other` field as one code block. [example] |
| REQ-ING-038 | Where an adapter states a field's tab width, its field catalog shall give that width in columns; a field without one has the default of 8 columns (RFC-0001 REQ-UI-095). [example] |
| REQ-ING-002 | For the same input bytes, an adapter shall produce byte-identical records at the same adapter version on every OS and runtime. [example] |
| REQ-ING-021 | Superseded by REQ-ING-041 (v1.8). When a change to an adapter changes a record it produces, the adapter shall take a new adapter version (RFC-0002, "Adapter upgrades"). [example] |
| REQ-ING-041 | Even before release, a change to an adapter shall take a new adapter version if and only if identical input produces different stored records (including membership, order, locators, or fields); if the golden-output conformance test detects different stored records under an unchanged version, it shall fail and direct the author to bump the affected adapter version and verify the reopened library (Df9cf-049, D40ff-008; RFC-0002, "Adapter upgrades"). [example] |
| REQ-ING-003 | Ingest shall decide whether a directory entry is claimed, by which adapter and as what (transcript candidate, source set, preserved file or sidecar), from the entry's path (relative to the chosen root for claim rules, and as RFC-0002, "Credential list", matches paths for that list), its name and its type only (Design, "Claim rules"), never from its content. [property] |
| REQ-ING-004 | The JSON Lines router shall test the first 64 lines of each file it receives, in order, against the content signatures (Design, "Content signatures") and give the file to the adapter whose signature the first matching line satisfies. [example] |
| REQ-ING-022 | If a line the router tests is over the parse limit (REQ-SEC-055), then the router shall count it toward the 64 lines and not parse it. [example] |
| REQ-ING-023 | If no line the router tests matches a content signature, then ingest shall store the file with a `no-identity` observation (REQ-DED-008). [example] |
| REQ-ING-005 | If a claimed SQLite set lacks a table its adapter requires (Design, "Records"), then the adapter shall make no record from it. [example] |
| REQ-ING-024 | If a claimed SQLite set lacks a table its adapter requires, or its identity row (Design, "Identity") is missing, is empty or is not the only one, then ingest shall store the set with a `no-identity` observation (REQ-DED-008). [example] |

### macOS metadata

| ID | Requirement (EARS) |
| --- | --- |
| REQ-ING-039 | Ingest shall neither claim nor open a file whose name is `.DS_Store` or begins with `._` (macOS folder metadata and AppleDouble files, D65ce-036), at any depth, whatever claim rule or credential-list entry its path also matches (Design, "Claim rules"). [example] |
| REQ-ING-040 | Ingest shall record each file that REQ-ING-039 leaves unclaimed as an occurrence with the outcome `skipped` and the reason `os-metadata` (RFC-0002 REQ-PRV-010). [example] |

The macOS metadata names come before the credential list: a file that the
list also matches, such as `._k.pem`, is skipped rather than excluded, and
credential opt-in stores no bytes of it (REQ-SEC-107; RFC-0002 REQ-PRV-033,
"Credential list"; D65ce-037).

### Record mapping

| ID | Requirement (EARS) |
| --- | --- |
| REQ-ING-006 | An adapter shall make one record per line of a JSON Lines file and one per row of each table of a SQLite set other than SQLite's own `sqlite_*` tables. [property] |
| REQ-ING-025 | An adapter shall give a record from a table that Design, "Records" lists as key-value a `sqlite-kv` locator, and a record from any other table a `sqlite-row` locator. [example] |
| REQ-ING-026 | An adapter shall order a SQLite set's records by table name in byte order, then by rowid (by primary key for a `WITHOUT ROWID` table). [property] |
| REQ-ING-007 | Each adapter shall set every record's kind, role, natural key, primary timestamp and harness version by its row of Design, "Records". [example] |
| REQ-ING-027 | If a record's type is unknown to its adapter, then the adapter shall give it kind `unknown` and role `none`, with every path of its value listed as uninterpreted (REQ-PRV-016). [example] |
| REQ-ING-008 | Adapters shall keep each JSON number as its source text, so that an integer above 2^53 keeps every digit. [property] |
| REQ-ING-028 | Adapters shall never coerce a value to another type: a string `"true"` stays a string. [property] |
| REQ-ING-009 | Adapters shall decode protobuf by its wire format against the adapter's field map, decoding a length-delimited field as a nested message only where the field map names it one. [example] |
| REQ-ING-029 | Adapters shall list each protobuf field that the field map does not name as uninterpreted, by its offset and length in the record bytes. [example] |
| REQ-ING-010 | An adapter shall take a record's primary timestamp only from that record's own bytes, never from another record or from file times. [example] |
| REQ-ING-030 | An adapter shall read a Unix epoch integer as a time written in UTC, with the precision of its unit (Design, "Time"). [example] |
| REQ-ING-011 | Adapters shall never merge, reorder or drop records: each part of a split API response, each rewritten turn blob and each state snapshot stays its own record. [property] |

### Identity and links

| ID | Requirement (EARS) |
| --- | --- |
| REQ-ING-012 | Each adapter shall assign transcript identity from record content by Design, "Identity". [example] |
| REQ-ING-031 | If a file's format carries no session ID in its content, then its adapter shall give it the identity `<harness>:anon:<line hash of its first line>`. [example] |
| REQ-ING-013 | When the records of one Claude Code file name more than one `sessionId` or `agentId`, the adapter shall use, for identity, the value that the most records name, the smallest in byte order on a tie. [property] |
| REQ-ING-032 | When the records of one Claude Code file name more than one `sessionId` or `agentId`, the adapter shall keep each record's own value in that record. [example] |
| REQ-ING-014 | Adapters shall report links between transcripts (subagent to parent, fork, resume, continuation, a plain transcript to its store) and between records (tool call to result, reference to blob) as derived values naming their method (`id`, `sidecar-id`, `path-id` or `position`). [example] |
| REQ-ING-033 | If a reference resolves to nothing, then the adapter shall report it as a derived value without failing the ingest. [example] |
| REQ-ING-015 | Ingest shall store sidecar files (Design, "Claim rules") without transcript identity (REQ-DED-008). [example] |
| REQ-ING-034 | An adapter shall read a sidecar only to derive a value that names the sidecar's file hash. [example] |

### Harness-native hashes

| ID | Requirement (EARS) |
| --- | --- |
| REQ-ING-016 | When `viewsesh verify` runs (RFC-0002 REQ-PRV-028), the claude-code adapter shall check each `api-request-blob` `hash` against the SHA-256 of the UTF-8 bytes that Python's `json.dumps(message, sort_keys=True, separators=(",", ":"), ensure_ascii=False)` gives for its `message`, after wrapping a string `message.content` as `[{"type": "text", "text": <content>}]`, and report each blob per REQ-PRV-028. [example] |
| REQ-ING-017 | When `viewsesh verify` runs (RFC-0002 REQ-PRV-028), the cursor-cli adapter shall check that each blob's key (agent CLI 1.x `blobs.id`; 2.x the hex after `agentKv:blob:`) is the SHA-256 of its value, and report each blob per REQ-PRV-028. [example] |

### Scope of v0.1

| ID | Requirement (EARS) |
| --- | --- |
| REQ-ING-018 | viewsesh v0.1 shall ship the adapters `claude-code`, `cursor-cli`, `antigravity` and `codex`, each reading the v0.1 sources that Design, "Adapters" lists for it. [example] |
| REQ-ING-019 | The antigravity adapter shall claim `conversations/*.pb` and `implicit/*.pb` files and preserve them (REQ-DED-009). [example] |
| REQ-ING-035 | The antigravity adapter shall hold no key and attempt no decryption (D7141-025). [example] |
| REQ-ING-020 | The codex adapter shall claim `rollout-*.jsonl.zst` files and preserve them (REQ-DED-009). [example] |
| REQ-ING-036 | The codex adapter shall never decompress the `rollout-*.jsonl.zst` files it preserves. [example] |

### Security

IDs REQ-SEC-100 to 149 ([ranges](README.md#requirement-id-ranges)).

| ID | Requirement (EARS) |
| --- | --- |
| REQ-SEC-100 | Adapter code shall import no file-system, network, process, worker or decryption API. [example] |
| REQ-SEC-103 | Adapter code shall open no path, taking its bytes and working copies from ingest. [example] |
| REQ-SEC-104 | Adapter code shall run no harness binary. [example] |
| REQ-SEC-105 | Adapter code shall contact no harness process. [example] |
| REQ-SEC-101 | The credential list (RFC-0002, "Credential list") shall also hold the name `unified-install-secret` (7141-20 section 5.2). [example] |
| REQ-SEC-106 | Each name on the credential list shall also match with a leading dot (`.credentials.json`). [example] |
| REQ-SEC-107 | Ingest shall leave an entry on the credential list unclaimed even when a claim rule matches it; RFC-0002 REQ-PRV-054 records it, or, on opt-in, REQ-PRV-033 stores its bytes only, with no records and a `no-identity` observation. [example] |
| REQ-SEC-102 | Each field catalog shall mark the fields that hold keys or credentials (the `blobEncryptionKey` in the agent CLI 1.x `meta` row). [example] |
| REQ-SEC-108 | Each field catalog shall mark the fields that hold personal data. [example] |
| REQ-SEC-109 | The secret report (REQ-PRV-012) shall count each present key field per file under its field ID, without its value. [example] |

## Design

### Adapters

| Adapter | v0.1 sources | Preserved, not parsed, in v0.1 | Research |
| --- | --- | --- | --- |
| `claude-code` | Transcript JSONL: main, subagent and workflow subagent files | none | 7141-1 |
| `cursor-cli` | Agent CLI 1.x `store.db` sets; 2.x `session.sqlite` sets; plain transcripts `agent-transcripts/**/*.jsonl` | none | 7141-2, 7141-20 |
| `antigravity` | `conversations/*.db` sets (App, IDE and CLI); plain transcripts `transcript.jsonl`, `transcript_full.jsonl` and `overview.txt` | `conversations/*.pb`, `implicit/*.pb` | 7141-3, 7141-17 |
| `codex` | Uncompressed rollouts `rollout-*.jsonl` | `rollout-*.jsonl.zst` | 7141-3 section 3 |

The adapter name is the session's harness name, as in
[RFC-0007](0007-agent-attestation.md), with one exception: Antigravity's
App, IDE and CLI write one format, so their sessions carry `antigravity`,
and `trajectory_meta.source` tells the surface where it is known. Retention
is documented for Claude Code only ([RFC-0001](0001-architecture.md)
REQ-UI-010); the other three declare `unknown`.

Three choices depart from the research:

- Antigravity `.db` sets are parsed in v0.1, not v0.2 as 7141-3 section 6
  planned: 7141-17 section 6 verified that they are plain SQLite whose
  plain columns give order, type and status without a vendor schema.
- Both `transcript.jsonl` and `transcript_full.jsonl` are read, where
  7141-17 section 8 reads only the second when it is present: each file is
  claimed evidence, so each gets its records.
- Plain-transcript records are not marked derived, as 7141-3 section 7
  item 1 proposed: each is a record of its own claimed file, under an
  `anon` identity, with a `path-id` link to its store, so the view shows
  both.

Later adapters:

- v0.2, in the order of 7141-3 section 6: Gemini CLI, Qwen Code, OpenCode
  and Cline, with decryption of `.pb` files and records for compressed
  Codex rollouts. Qwen Code writes Claude-Code-like records, so its content
  signature must be tested before `claude-code`'s.
- After a sample of each: the legacy `grok` 0.2.51 layout (7141-20
  section 9), and readers for Entire checkpoints and Git AI notes
  ([7141-12](../docs/research/7141-12-critic-gaps.md) row 13).

### Adapter versioning

Under REQ-ING-041 (Df9cf-049), each adapter takes a new version before or
after release if and only if identical input produces different stored
records (membership, order, locators, or fields), checked by reopening
synthetic libraries. Parser-only changes that preserve stored records (such
as exact parsed numbers in `rawNumbers`, D65ce-076, and keeping the final
member of a repeated JSON key, D65ce-079) require no bump. Historically,
PR #167 altered SQLite stored rows and locators in `cursor-cli` and
`antigravity` while keeping `0.1.0` under D65ce-078 (rationale now
superseded), whereas PR #193 moved `cursor-cli` to `0.1.1` for its top-level
timestamp fix and left `claude-code` at `0.1.0` (D65ce-077). Under D8326-001
(#252), `antigravity` takes corrective version `0.1.1`, `cursor-cli` remains
at `0.1.1` until #233 and #234 land, and `viewsesh verify` flags historical
`0.1.0` parses of `cursor-cli` and `antigravity` as ambiguous producer
provenance while reparse remains user-controlled (see RFC-0002, "Adapter
upgrades"; implementation and proof remain tracked under #252 and #378).

### Claim rules

Patterns match the path relative to the chosen root: `**/` is any number of
directories, `*` any part of one name. Each entry is tried in this order,
and the first match decides:

1. The macOS metadata names: a file named `.DS_Store` or beginning with
   `._` is skipped, unopened, with reason `os-metadata` (REQ-ING-039,
   040; D65ce-036, D65ce-037). The names match files only, so a
   directory named `._x` is walked as any other.
2. The credential list (RFC-0002, "Credential list"): the entry stays
   unclaimed (REQ-SEC-107).
3. The sidecar rows.
4. The preserved-file rows.
5. The other rows, in table order.

An entry that matches no row is recorded from its directory entry only
(REQ-PRV-054).

| Pattern | Claimed by | As |
| --- | --- | --- |
| `**/*.jsonl`; `**/brain/*/.system_generated/logs/overview.txt` | JSON Lines router | transcript candidate |
| `**/store.db`, `**/session.sqlite`, each with its `-wal`, `-shm` and `-journal` files | `cursor-cli` | source set |
| `**/conversations/*.db`, `**/conversations_precompact/*.db`, each with its members | `antigravity` | source set |
| `**/conversations/*.pb`, `**/implicit/*.pb` | `antigravity` | preserved file |
| `**/rollout-*.jsonl.zst` | `codex` | preserved file |
| `**/subagents/**/*.meta.json`; `**/subagents/workflows/*/journal.jsonl`; `**/tool-results/*.txt` | `claude-code` | sidecar |
| `meta.json` and `prompt_history.json` beside a `store.db`; `meta.json` and `usage.json` beside a `session.sqlite` | `cursor-cli` | sidecar |
| `**/brain/*/.system_generated/messages/*.json`; `**/brain/*/.system_generated/steps/*/output.txt`; `**/brain/*/.system_generated/tasks/*.log`; `**/brain/*/*.md`, `**/brain/*/*.md.resolved*`, `**/brain/*/*.md.metadata.json`; `**/annotations/*.pbtxt` | `antigravity` | sidecar |

A claimed SQLite set is opened only as a working copy in the parse process
(RFC-0002 REQ-PRV-006, 050, REQ-SEC-060).

### Content signatures

The router tests each line in order against these rows, in table order;
the first line that satisfies a row decides the file, and the first row
it satisfies names the adapter.

| Adapter | The line is a JSON object that |
| --- | --- |
| `codex` | has `timestamp`, `payload` and a `type` that the codex catalog lists |
| `antigravity` | has `step_index`, `source`, `type`, `status` and `created_at` |
| `cursor-cli` | has exactly the keys `role` and `message` |
| `claude-code` | has a `type` that the claude-code catalog lists |

### Records

- Roles: `user` (a person's input), `assistant` (model output), `tool` (a
  tool's result), `system` (a system prompt), `harness` (what the harness
  recorded about the session), `none` (unknown or unparsed). A source role
  outside these six gives role `none`; the value stays in the record
  bytes.
- Key-value tables: agent CLI 1.x `blobs` (key `id`) and `meta` (key
  `key`); 2.x `ItemTable` and `cursorDiskKV` (key `key`).
- Required tables: agent CLI 1.x `blobs` and `meta`; 2.x `ItemTable` and
  `cursorDiskKV`; Antigravity `trajectory_meta` and `steps`.

| Adapter and source | Kind | Role | Natural key | Primary timestamp | Harness version |
| --- | --- | --- | --- | --- | --- |
| `claude-code` line | its `type`, one of the 30 catalogued types | `assistant` records: `assistant`; `user` records: `tool` when every content block is a `tool_result`, else `user`; other types: `harness` | `uuid`; `id` (`api-request`); else null | `timestamp` | `version` |
| `cursor-cli` `blobs` or `cursorDiskKV` value | `message` (JSON); `state`, `user-message`, `turn`, `step`, `todo` (protobuf, classified by the field map as in 7141-2 section 4.4); `raw` | JSON `role`; `harness` for the others | the blob ID | `UserMessage` field 1003, else 25; a step's field 1000, else its `started_at_ms`; `ToolCall` field 1005, else 59; a JSON user message's `<timestamp>` tag; else none | null |
| `cursor-cli` `meta` or `ItemTable` row | `meta`, `item` | `harness` | null | `createdAt` (`meta` row `0`); `createdAtMs` (`agentHost:sessionManifest`) | null |
| `cursor-cli` plain transcript line | `message` | its `role` | null | none | null |
| `antigravity` `steps` row | `step` | step type 132 (`GENERIC`): `tool`, whatever its source; else by `metadata` field 3: `MODEL` `assistant`, `USER_EXPLICIT` `user`, `SYSTEM` `harness` | `<cascade_id>:<idx>` | `metadata` field 1 (seconds and nanoseconds) | null |
| `antigravity` row of another table | the table name in kebab case | `harness` | null | none | null |
| `antigravity` plain transcript line | `step` | as for `steps`, from `source` and `type` | null | `created_at` | null |
| `codex` line | the line's `type` in kebab case, for each of the 13 `RolloutItem` variants of 7141-3 section 3 (`session-meta`, `turn-context`, `response-item`, `event-msg`, `compacted` and the others) | `response-item`: its `payload.role`, or `tool` for a function call output; `harness` for the others | `payload.id` (`session-meta`); else null | `timestamp` | `payload.cli_version` (`session-meta`) |

The codex row comes from the `openai/codex` source (7141-3 section 3); no
real rollout has been seen, so the adapter ships in v0.1 on fixtures built
from that source (D7141-053).

### Identity

| Source | Identity | Session native ID |
| --- | --- | --- |
| `claude-code` file | `claude-code:<sessionId>:main` if no record has `isSidechain` true, else `claude-code:<sessionId>:<agentId>` (REQ-ING-013), with `sidechain` in place of an `agentId` that no record names; none if no record has a `sessionId` | `sessionId` |
| `cursor-cli` 1.x set | `cursor-cli:<agentId>`, from `meta` row `0` | `agentId` |
| `cursor-cli` 2.x set | `cursor-cli:<sessionId>`, from `ItemTable` `agentHost:sessionManifest` | `sessionId` |
| `antigravity` set | `antigravity:<cascade_id>`, from `trajectory_meta` | `cascade_id` |
| `codex` file | `codex:<payload.id>` (the thread), from the `session-meta` record; none if no record is `session-meta` | `payload.session_id` (the root session its threads share), else `payload.id` |
| plain transcript (`cursor-cli`, `antigravity`) | `<harness>:anon:<line hash of line 1>` | none |

A set's identity row is the agent CLI 1.x `meta` row `0` with its
`agentId`, the 2.x `agentHost:sessionManifest` item, or the Antigravity
`trajectory_meta` row. A set whose identity row is missing or empty, or is
not the only one, has no identity and is stored with a `no-identity`
observation (REQ-ING-024).

A grown copy of a plain transcript keeps its first line, so it joins the
same transcript and extends the older copy. Antigravity's `transcript.jsonl`
and `transcript_full.jsonl` share line 1 and differ only in how tool
arguments are typed (7141-17 section 6.3), so they are two divergent
versions of one transcript.

Four shared identity readings currently align the adapters and conformance
oracle (tracked for formal requirement rows and a committed generator-made
CR-only line fixture under #231):

- An empty `sessionId`, `agentId`, or Codex `payload.id` names no value.
- Codex identity comes from the first `session-meta` record whose
  `payload.id` is non-empty.
- `cursor-cli` reads the 1.x `meta` row `'0'` as hex after trimming
  surrounding whitespace.
- A SQLite source set holding both the 1.x and 2.x required tables reads as
  1.x.

### Links

All links are derived values (RFC-0001, "Session view rendering").

| Link | Evidence | Method |
| --- | --- | --- |
| Claude Code subagent to its main transcript | the same `sessionId` | `id` |
| Claude Code nested agent; spawning tool call | `.meta.json` `parentAgentId`, `toolUseId`; `toolUseResult.agentId` | `sidecar-id`; `id` |
| Claude Code resume and continuation | `continued-in`, `derived-from`, `logicalParentUuid` | `id` |
| Codex fork and child thread | `forked_from_id`, `parent_thread_id` | `id` |
| Plain transcript to its store; agent CLI subagent transcript | the `<id>` in the occurrence path (`agent-transcripts/<id>/`, `subagents/<id>.jsonl`, `brain/<id>/`) equals a store's native ID | `path-id` |
| Agent CLI tool call to its protobuf step | `tool_call_id`; else order within the turn when the counts match (7141-2 section 4.4) | `id`; `position` |

### Field maps and catalogs

Each adapter keeps in `packages/core/src/adapters/<name>/` the files
below. An adapter's field map is its `catalog.json` and, for protobuf
adapters, its `fieldmap.json`.

- `catalog.json`: every field path with its type, meaning, version range
  where known, the flags `key` and `personal` (REQ-SEC-102, 108), its
  search role (`text`, `tool`, `harness` or `none`, RFC-0012
  REQ-SRC-007), its render role (`message-text`, `tool-name`,
  `tool-arguments`, `command-line`, `tool-result`, `command-output` or
  `other`, default `other`; REQ-ING-037) and, where the adapter states
  one, its tab width in columns (default 8; REQ-ING-038). RFC-0001
  REQ-UI-095 and "Content rendering" read the render role and tab width.
  It includes every path of the research catalog: the 7141-1 companion
  JSON, and the field tables of the other notes (REQ-PRV-017).
- `fieldmap.json` (protobuf adapters): field numbers to names, each marked
  `observed`, `descriptor` (named in the harness's shipped descriptor,
  recorded as a fact with none of its text, D7141-053) or `inferred`. A
  dev-only script refreshes the `descriptor` names; nothing is extracted at
  runtime.
- **Escaped field-path grammar (#233):** Both `rawNumbers` and
  `uninterpretedPaths` share one field-path grammar: escape literal `\`, `.`,
  `[`, and `]` inside object key segments with a leading `\` (`\\`, `\.`,
  `\[`, `\]`), omit a leading dot on top-level keys, separate nested object
  keys with `.`, and index array elements as `[i]`. Today `rawNumbers` uses
  this escaped grammar while `uninterpretedPaths` still filters on unescaped
  first segments; moving `uninterpretedPaths` and span-path filters onto this
  grammar under #233 changes stored `uninterpreted` offsets and therefore
  bumps each affected adapter version under REQ-ING-041.

### Time

These rules add to RFC-0002, "Time":

- A Unix epoch integer is an instant in UTC with the precision of its unit
  (REQ-ING-030); its zone source is `written`, and `ts_raw` is its decimal
  text.
- Seconds plus nanoseconds (Antigravity `metadata` field 1) have precision ns.
- When a record holds the same instant in ms and µs (agent CLI 2.x), the µs
  field is primary.
- The agent CLI `<timestamp>` tag (local time, minute precision, with a UTC
  offset) has time source `tag` and zone source `written`.

### Not read in v0.1

Stored as bytes, with no records:

- SQLite content that a query no longer returns: freelist pages, superseded
  WAL frames and deleted rows (1 to 38 rowid gaps per agent CLI chat,
  7141-2 section 3).
- `state.vscdb` (Cursor IDE chats, Antigravity summaries): on the credential
  list, stored only on opt-in (REQ-PRV-033).
- JSON Lines files that match no content signature, such as Claude Code
  `history.jsonl`, agent CLI 2.x `prompt_history.jsonl`, sandbox events and
  JSON logs: the router stores them without identity.

Not claimed:

- Codex `state_5.sqlite`; agent CLI 2.x memory stores (`memory-v2/`), its
  code-tracking and daemon databases, and the legacy `grok` 0.2.51 session
  layout (7141-20 section 9).
- Antigravity summary stores (`conversation_summaries.db`,
  `*_summaries_proto.pb`, `cache/`), which index conversations of other
  surfaces (7141-17 section 8).
- Claude Code stores outside project folders, such as `file-history/`.

## Alternatives

- Identity from file or directory names: rejected; archive copies are
  renamed and legacy names collide (7141-1 finding 7).
- Claiming files by reading their content: rejected; an unclaimed file is
  never opened (REQ-PRV-054). Content chooses only between adapters, after
  a path rule has claimed the file.
- One cross-harness record schema built at ingest: rejected; records keep
  their bytes and are read at render time (D7141-008), so a newer adapter
  version re-parses them, on the user's request, into a new parse beside
  the old one (RFC-0002, "Adapter upgrades").
- Decoding every length-delimited protobuf field as a nested message when it
  parses as one: rejected; the result depends on a guess, and nesting
  multiplies the work on hostile input.
- Vendor descriptors or bundle code at runtime: rejected; closed licences,
  and a field map built from observed numbers is enough.
- Export through a harness's daemon or CLI (the Antigravity language server,
  `amp threads export`): rejected for v0.1; it needs a running vendor binary
  and yields no original bytes (7141-3 section 7).
- Decrypting `.pb` files with the published fixed key in v0.1: rejected by
  D7141-025.
- Reading only the newest agent CLI state snapshot: rejected; earlier
  snapshots hold messages that compaction removed (7141-2 section 8).

## Security and privacy

Every source is hostile input. Adapters get only bytes and working copies
from ingest, read SQLite in the parse process (REQ-SEC-060) and parse within
RFC-0002's limits. They open no path, so a path inside a record (a `cwd`, a
`persistedOutputPath`, a `read_paths` entry) is never followed
(REQ-SEC-103). Credential files stay unclaimed even under a claim rule
(REQ-SEC-107). Key fields inside claimed files are counted and reported,
never removed (D7141-043, REQ-SEC-102, 109). Nothing is decrypted
(D7141-025, REQ-ING-035), and no adapter makes a network call (D7141-024).
Catalogs mark personal fields (paths, account and organization IDs, email
addresses, branch names) so the v0.2 redaction overlays (D7141-013) can
find them (REQ-SEC-108).

## Test plan

| Layer | Proves |
| --- | --- |
| Conformance suite over [`fixtures/synthetic/`](../fixtures/synthetic/README.md): each case `<harness>/<case>/` holds its `input/` and a `case.json` naming the requirements it proves, and is listed in `MANIFEST.json`; the expected records (JSON Lines) and manifest replace the `case.json` placeholder once the adapter exists; one runner per adapter | REQ-ING-006, 007, 011, 012 |
| Property tests over generated inputs: generated paths, names and types get the same claim whatever their bytes, and a spy shows no content read; generated JSON Lines files and SQLite sets (some tables `WITHOUT ROWID`) give one record per line or row, none merged, reordered or dropped, a set's records in table-name then rowid or primary-key order; generated JSON numbers and type-ambiguous strings (`"true"`, `"1"`, `"null"`) keep their source text and type; generated `sessionId` and `agentId` multisets, ties included, give the most-named value, the smallest in byte order on a tie | REQ-ING-003, 006, 008, 011, 013, 026, 028 |
| Golden outputs stored per adapter version: independently reopened synthetic libraries compare stored membership, order, locators, and fields across #167, #193, unchanged parser-only controls, and pre-release versions; a changed stored output under an unchanged version fails and directs a version bump; the suite runs on the three-OS matrix under Node and Electron (A1836) | REQ-ING-002, 041 |
| Declarations: each adapter's data validates against one schema; every research-catalog path is in its catalog; every field carries one search role and one render role, `other` where the adapter states none; a field with a stated tab width keeps it and every other field has 8; every catalog marks its key and credential fields and its personal-data fields | REQ-ING-001, 037, 038, REQ-SEC-102, 108 |
| `router/claim-patterns`: every claim pattern and credential name, `unified-install-secret` included, near misses (`store.db.bak`, `x.pb.tmp`, a database in a nested `conversations/` folder, and `conversations/store.db`, which two source-set rows match and the first in table order claims), credential names with a leading dot, in upper case and inside claimed directories, a credential name that a claim rule also matches (`.env.x.jsonl`), left unclaimed and, on opt-in, stored as bytes with no records and a `no-identity` observation, and a sidecar `journal.jsonl`; a spy asserts that no entry is opened before its claim is decided; `backup/.gemini/config/config.json` is excluded, since credential paths match as suffixes (RFC-0002, "Credential list") | REQ-ING-003, 015, REQ-SEC-101, 106, 107 |
| `router/os-metadata` (built at test time): `.DS_Store` and `._*` files at the root and nested, among them `._s.jsonl`, `conversations/._c.db`, `conversations/._c.pb`, `subagents/._a.meta.json` and `keys/._k.pem`, which a claim rule or the credential list would otherwise match, ingested with credential opt-in; a spy shows none opened, and each is an occurrence `skipped` with reason `os-metadata`, as returned and as stored; `ingestFile` on `._s.jsonl` opens nothing; `x._y.jsonl`, `a.DS_Store.jsonl` and `._d/inner.jsonl` are still claimed | REQ-ING-039, 040 |
| Router cases in `fixtures/synthetic/router/`, and `cursor-cli/plain-transcript`: `one-per-signature`; `other-harness-role-message`; `unknown-63-then-claude-code`, whose Claude Code line is line 64 and decides the file, and `unknown-then-claude-code`, whose Claude Code line is line 65, past the window, so the file gets `no-identity`; `first-line-over-parse-limit` | REQ-ING-004, 022, 023 |
| SQLite sets missing a required table, and sets whose identity row is missing, empty or not the only one (`cursor-cli/missing-required-table` for 1.x and 2.x, `antigravity/missing-required-table`), and with extra tables, one `WITHOUT ROWID` (`cursor-cli/extra-table`): locators and record order | REQ-ING-005, 006, 024 to 026 |
| Claude Code cases of 7141-1 section 9.1 in `fixtures/synthetic/claude-code/`, whose inputs are named `cc-<case>.jsonl` (a directory `cc-<case>/` for `subagent` and `legacy-subagent-names`): `min-main`, `meta-records`, `attachments`, `system-subtypes`, `progress-era`, `unknown-type`, `polymorphic`, `tool-roundtrip`, `split-usage`, `api-log`, `api-log-tampered`, `subagent` and `legacy-subagent-names`; `mixed-session`, where one `sessionId` is named more often, and `mixed-session-tie`, where two are named equally often and the smaller in byte order wins; in both, each record keeps its own `sessionId` and `agentId` | REQ-ING-007, 011, 013, 016, 027, 032 |
| Source roles outside the six (`cursor-cli/unknown-role`, `antigravity/unknown-role`, `codex/unknown-role`): each record gets role `none`, and its record bytes keep the value | REQ-ING-007 |
| Agent CLI 1.x sets built by a TypeScript port of the 7141-2 builder (`cursor-cli/store-2026-05`, `store-2026-11`, `store-2026-11-wal-only`), the 2.x set `session-2x` (7141-20) and the 7141-2 section 7 matrix (`compacted-chat`, `rejected-shell-call`, `edit`, `image`, `duplicate-blob`, `meta-json-without-store`, `corrupt-blob`, `missing-blob`, `unknown-fields`) | REQ-ING-007, 014, 017, 033 |
| `cursor-cli/protobuf-shapes`: unnamed fields, a named and an unnamed length-delimited field that both parse as messages, a truncated field | REQ-ING-009, 029 |
| `claude-code/json-numbers`: `1e400`, `0.10`, `-0` and 2^63 + 1, and the string `"true"`, keep their source text; `claude-code/polymorphic`: each shape of a polymorphic field keeps its type | REQ-ING-008, 028 |
| Time cases: ms with `Z`, a µs and ms epoch pair, seconds plus nanoseconds, a minute tag with an offset (`cursor-cli/store-2026-05`, `store-2026-11`, `session-2x`, `antigravity/conversation-db`), and `claude-code/untimed-beside-timed` | REQ-ING-010, 030 |
| Antigravity cases from 7141-17 section 8: `conversation-db` (a failed tool step, a transient error and a resumed turn), `plain-transcripts` (`transcript.jsonl`, `transcript_full.jsonl` and chunk copies, under one `anon` identity), `overview-txt`, `sidecars`; `pb-preserved`, whose random-byte `.pb` files are preserved, with no key read and no decryption attempted | REQ-ING-012, 019, 031, 035 |
| Codex cases from the `openai/codex` source shapes: `rollout` (session meta, turn context, response items, events), `compaction`, `fork` (`forked_from_id`, a child thread), `zst-preserved`, whose file is stored as it is and never decompressed | REQ-ING-014, 018, 020, 036 |
| Links: `claude-code/subagent` (`.meta.json`, a nested agent, a workflow subagent; each value derived from a sidecar names its file hash), `resumed`, `compaction` and `dangling-parent`; `cursor-cli/plain-transcript-beside-store` and `missing-blob` | REQ-ING-014, 015, 033, 034 |
| Static rule: adapter modules import no file-system, network, process or worker API and no `createDecipheriv`; a spy over a full ingest shows no adapter opening a path, starting a process or opening a connection | REQ-SEC-100, 103 to 105 |
| `cursor-cli/meta-encryption-key`: a `meta` row with `blobEncryptionKey` is marked a key field, counted once under its field ID and never printed | REQ-SEC-102, 109 |
| Corpus tier: every archive file routes to its adapter (the two non-Claude-Code archive files to `cursor-cli`); 966 of 966 agent CLI 1.x blobs verify; the throwaway agent CLI 2.x and `agy` sessions parse with no `unknown` record | REQ-ING-004, 017, 018 |

Delivery credit and open proof gaps: issue #209 (PRs #165, #167, #169
and #193) delivered the initial conformance runner, macOS metadata skip
tests and property suites. Remaining counterexamples and missing proof
stay tracked by issue:

- #230: cross-OS filename/case checks and metadata-precedence alignment.
- #231: formalizing the four shared identity readings and committing a
  generator-made CR-only line fixture.
- #233: migrating `uninterpretedPaths` and span-path filters onto the
  escaped field-path grammar.
- #234: SQLite `WITHOUT ROWID` locator position, shadowed-rowid
  counterexample failing REQ-ING-026 and missing property-generator cases
  for invalid UTF-8, lone CR, over-limit lines, empty files and `._` names.
- #252: implementing D8326-001 (`antigravity` `0.1.1` bump, keeping
  `cursor-cli` at `0.1.1`, and `verify` flagging ambiguous `0.1.0` producer
  provenance).
- #378: missing REQ-ING-003 claim property, REQ-ING-016 numeric
  serialization, REQ-SEC-103 to 105 and 108 to 109 catalog/activity checks
  and cross-OS/runtime reopened-library conformance under A1836.

## Unresolved questions

- Records for compressed Codex rollouts? Suggested answer: v0.2 adds a
  decompressed-line locator to RFC-0002, so a `.jsonl.zst` and its
  uncompressed original become versions of one transcript.
- Two plain transcripts that begin with the same line share an anonymous
  identity. Suggested answer: accept in v0.1; the `anon` prefix shows in the
  provenance band, and the versions show as divergent.
- Sidecar text (Claude Code tool results, Antigravity step outputs) is
  stored but not searchable. Suggested answer: v0.2 gives sidecars records
  under an identity of their own.
- Rows SQLite no longer returns are kept as bytes but are not records.
  Suggested answer: a v0.2 carving study.
- Key fields such as `blobEncryptionKey` show on screen and in exports in
  v0.1 (D7141-013, D7141-043). Suggested answer: keep that; the secret
  report tells the user, and masking waits for the v0.2 overlays.
- Agent CLI and Antigravity store paths on Windows and Linux are inferred.
  Suggested answer: claims by shape work on any OS; verify discovery and the
  agent CLI 1.x workspace directory hash (7141-2 section 2) on one Windows
  and one Linux machine before release.
- Four shared identity readings and CR-only fixture (#231)? Suggested answer:
  adopt the four readings in Design "Identity" as formal rows in `REQ-ING-042`
  to `049` and commit a generator-made CR-only line fixture.
- Escaped field-path grammar migration (#233)? Suggested answer: move
  `uninterpretedPaths` and span-path filters onto the escaped grammar in
  Design "Field maps and catalogs" and bump affected adapter versions under
  REQ-ING-041.
