# RFC-0003 Test plan: Ingest adapters

- Supplement to: [RFC-0003](../../../rfcs/0003-ingest-adapters.md)
- Normative status: Non-normative reference (requirements live exclusively in
  RFC-0003)

## TC-0003-01

Verification matrix for `RFC-0003` (`D8326-010`).

| Layer | Proves |
| --- | --- |
| Conformance suite over [`fixtures/synthetic/`](../../../fixtures/synthetic/README.md): each case `<harness>/<case>/` holds its `input/` and a `case.json` naming the requirements it proves, and is listed in `MANIFEST.json`; the expected records (JSON Lines) and manifest replace the `case.json` placeholder once the adapter exists; one runner per adapter | REQ-ING-006, 007, 011, 012 |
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
