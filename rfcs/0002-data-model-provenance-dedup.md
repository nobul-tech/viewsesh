# RFC-0002: Data model, provenance and dedup

- Status: Accepted (2026-12-10, D7141-159)
- Created: 2026-12-08
- Authors: session commander 7141 (Claude Code), for the maintainer
- Supersedes:
- Superseded by:

Versions (2026-12-08 unless dated; v1.1 to v1.6: design review rounds by
mission 7141-19):

- v1.18 (2026-12-21, by pull request (D7141-056), mission
  Mcdf7-003-consolidate-rfc0002-rfc0003 for M8326-002-product-architecture):
  consolidates acquisition, storage, dedup, provenance, and adapter-upgrade
  semantics. Adds "End-to-end synthetic source trace" covering all eight
  edge-case flows and "Trusted timestamp interface (v0.2)" (#362, D7141-011)
  preserving offline verification and flagging any new network access for a
  separate commander decision (D7141-024, D7141-061). "Credential list" adds
  the macOS metadata precedence clause (#230; RFC-0003 REQ-ING-039, 040;
  D65ce-036, D65ce-037). "Adapter upgrades" applies Df9cf-049 (RFC-0003
  REQ-ING-041) and D8326-001 (#252), recording the #167 and #193 chronology,
  setting the corrective `antigravity` version to `0.1.1`, keeping
  `cursor-cli` at `0.1.1` until #233 and #234 land, and having
  `viewsesh verify` report ambiguous producer provenance for historical
  `0.1.0` parses of `cursor-cli` and `antigravity` while preserving earlier
  parses and user-controlled reparse. "Locators" and "Unresolved questions"
  note #234 (`WITHOUT ROWID` locator position and shadowed-rowid columns).
  "Storage" and "Unresolved questions" separate v0.1 append-only evidence (REQ-STO-016),
  RFC-0013 30-day product-log pruning (D7141-129), and v0.2 content deletion
  (#367, D7141-114, RFC-0012 REQ-SRC-228). "Local disks only" removes the
  stale `(Proposed)` label on Accepted RFC-0013 (D7141-162). "Test plan"
  credits #209 and retains #230, #231, #233, #234, #252, and #378 proof gaps.
- v1.17 (2026-12-10, by pull request 42 (D7141-056), mission
  8070-14-rfc12-pr for orchestrator 7141-75-spike-amendments): new
  REQ-STO-101, the `Store` module reads every write statement's results
  as BigInt, from spike S8 of mission 7141-67 (section 5.2); "Storage"
  gives the finding, and a test row proves REQ-STO-101 under Node 24 and
  26 by repeating S8's sequence. REQ-STO-101 is the next free ID of the
  100 to 149 range, reserved for this pull request in v1.16; 010 to 049
  are all taken. Doc review 8070-14-6: this entry leaves the finding to
  "Storage", whose bullet is split into shorter sentences and links
  section 5.2 itself. Mission 8070-17-pr42-mac numbered this entry after
  v1.16 of mission 7141-83, which accepted this RFC (D7141-159).
- v1.16 (2026-12-10, mission 7141-83-accept, writer 745c-7): the fixes of
  conformance review 745c-2. F1: REQ-SEC-060 keeps the parse process and the row
  budget, now cited as REQ-PRV-072 and 073; new REQ-SEC-095 (the watchdog kill),
  096 (a search stops at its 2 s bound), 097 (a stopped search reports itself
  incomplete) and 098 (a search writes nothing); REQ-PRV-076, 077, "Adapter
  upgrades", "SQLite limits" and the watchdog and SQLite test rows cite them.
  F2: REQ-STO-029 keeps the `Store` clause, and new REQ-STO-102 takes the
  `SearchIndex` clause; REQ-STO-049, "Library files", "One writer" and the "Lint
  and spy" row cite both (REQ-STO-101 stays reserved for pull request 42). W3:
  "Custody chain" appends entries in `BEGIN IMMEDIATE` transactions, an export's
  all in one (RFC-0009 REQ-SEC-259). W4: "Storage" names the three importers of
  `node:sqlite`. W5: "Unresolved questions" adds 7141-1 question 8
  (REQ-PRV-038). W6: the "Unit on three OSes" row checks modes on macOS and
  Linux only. W7: REQ-PRV-013, 029, 031, REQ-STO-016, 023, REQ-SEC-061, 078 and
  094 open with an EARS pattern. W8: REQ-SEC-055 cites REQ-PRV-074 for kind
  `unparsed`. Citations follow the IDs that mission 7141-83-accept split in
  other RFCs: RFC-0003 REQ-ING-021, 033 and REQ-SEC-109; RFC-0013 REQ-PTH-035 to
  037 and REQ-LOG-040, 041. Ruling 745c-5 (M1; session commander ruling, review
  after): REQ-SEC-096's 2 s bound counts the search's own steps and starts a
  semantic leg's share when a model load ends (RFC-0012 REQ-SRC-084, 117).
  Ruling 745c-6 (M2; session commander ruling, review after): new REQ-PRV-093
  and 094, a row SQLite refuses under its limits becomes one `unparsed` record
  with a null record hash and a `parse-limit` observation; REQ-SEC-055 and
  REQ-PRV-015 except it, the `record` row form and "SQLite limits" cite the new
  IDs, and the bombs row expects the null hash. Ruling 745c-7 (M3; session
  commander ruling, review after): REQ-PRV-020 logs every verification; the
  `verify` row covers every target, with the result, the target's kind and file
  hashes, its content root and custody anchor, and `seq` and `prev_hash` null in
  a `--log` file or on standard output; the hand-over and export verify row
  checks them. Ruling 745c-8 (M4; session commander ruling, review after):
  REQ-STO-021 and 036 cover any command given `--migrate`, and the integration
  row adds the case. Ruling 745c-9 (M5; session commander ruling, review after):
  REQ-PRV-001 excepts access times (methodology principle 2). "Unresolved
  questions" adds which process opens a `verify` target's foreign SQLite (writer
  745c-7's observation O2). RFI 745c-7-1 (session commander ruling, review
  after): REQ-SEC-077 excepts REQ-PRV-094, since SQLite refuses the whole row
  and the column may be unknown. Doc review 745c-11: REQ-PRV-001 links the
  methodology; REQ-SEC-055 places its REQ-PRV-093 exception as REQ-SEC-077 does;
  "Storage" names the importers first; this entry and the reparse bullet of
  "Adapter upgrades" refilled.
- v1.15 (2026-12-09, mission 7141-76-oidc-docs): the `export` entry's
  `permissions` cites RFC-0009's REQ-SEC-265, which supersedes
  REQ-SEC-257 and keeps the inherited ACL on Windows (REQ-SEC-094); no
  requirement changed. Doc review a464-6: the row says a session export
  on Windows, which sets no permissions, records null.
- v1.14 (2026-12-09, mission 7141-74-files-logging-rfc): follows
  [RFC-0013](0013-application-files-and-logging.md), "Changes other
  documents need" (D7141-129, 133, 135): "Library files" names log files
  `.jsonl` with RFC-0013's caps and 30-day retention, adds
  `.trackerignore` and `work/CACHEDIR.TAG`, written after the rename that
  completes a creation, and `index/CACHEDIR.TAG`, which RFC-0012's
  `SearchIndex` module writes, and places SQLite's own temporary files in
  each process's `work/<id>/` under RFC-0013's cache role; REQ-PRV-050's
  no-library working copies move from the OS temporary directory to the
  cache role; REQ-SEC-061 keeps 0700 and 0600 on macOS and Linux, new
  REQ-SEC-094 holds the inherited ACL on Windows, and REQ-SEC-068 checks
  macOS and Linux only; their test rows follow. "Local disks only" and
  the network file system question stay as v1.13 (pull request 33) left
  them. Doc review fef5-12: this entry places `index/CACHEDIR.TAG` with
  its writer; "Library files" calls the library owner-only on macOS and
  Linux, as REQ-SEC-061 now reads, and its SQLite bullet is split and
  says the packaged `--cli` mode chooses its own `work/<id>/`.
  Conformance review fef5-11: REQ-SEC-061's Windows clause becomes
  REQ-SEC-094, so each holds one obligation; REQ-SEC-068's note on
  Windows moves to "Library files"; REQ-PRV-050 and "Security and
  privacy" no longer call the library owner-only on Windows; "One
  writer" places `pending/` in RFC-0013's data role, as RFC-0001 does.
  Doc review 2cd1-6: "The app" and "Security and privacy" refilled.
  Conformance re-review 2cd1-4 (N1): REQ-STO-045 and 048 exempt
  `viewsesh diagnostics` from exits 5 and 6 (RFC-0013 REQ-CLI-111), as
  RFC-0001 REQ-CLI-016 and 017 do.
- v1.13 (2026-12-09, mission 7141-75-spike-amendments): the results of
  [spike 7141-65](../docs/research/7141-65-writer-lock.md) on the writer
  lock, run on macOS, Ubuntu 24.04 and 26.04 and Windows Server 2025,
  under Node and Electron's Node in every pairing: a held lock blocks
  every other process, and another process took a killed holder's lock
  within 7 ms on macOS and Linux and 40 ms on Windows. "The lock" and
  "Only SQLite opens these files" give the measured behaviour, Windows
  included; the test row of REQ-STO-020 to 022 no longer waits for a
  spike, and its `fs` case expects the lock lost on macOS and Linux and
  kept on Windows. "Local disks only" states that viewsesh refuses a
  library on a network file system (D7141-132), with what Node reports
  on each OS, and names RFC-0013's REQ-SEC-512 to 514 for the check, so
  the lock and network questions leave "Unresolved questions". No
  requirement is added or changed (session commander, review after).
- v1.12 (2026-12-09, mission 2e00-15-amend-rfc2): follows
  [RFC-0012](0012-search.md) (search), its "Changes other documents
  need". Storage: `record.id` is `INTEGER PRIMARY KEY AUTOINCREMENT`,
  never reused and rising with each commit; `record_fts` gains the `tool`
  and `harness` columns, and its rowid is the record's `id`. "Library
  files" names `index/search.db` and `index/search.lock`, derived and in
  no root (D7141-116). REQ-STO-029 and 049 add RFC-0012's `SearchIndex`
  module; REQ-STO-021 and 036 add `index --rebuild-keyword-index`. "One
  writer" names the search and index processes as readers and adds two
  writing jobs, the keyword-index merge and Rebuild Keyword Index.
  "Unresolved questions" adds v0.2 content deletion. This RFC is
  Proposed, so the changed requirements keep their IDs. REQ-PRV-061 is
  unchanged; RFC-0012 REQ-SRC-105 meets it. The REQ-STO-019 test row
  excepts `index/` until the index process first runs. Doc review 2e00-19
  wrapped the two changed schema lines at 80 columns. Its author items:
  "One writer" and the "Lint and spy" test row have only RFC-0012's
  `SearchIndex` module open the search index's files, through SQLite.
- v1.11 (2026-12-09, mission 7141-63-req-splits): one obligation per
  requirement ID (minor finding m30). REQ-PRV-003 into 003, 047 and 048;
  005 into 005 and 049; 006 into 006, 050 and 051; 008 into 008, 052 and
  053; 011 into 011 and 054; 033 into 033 and 055; 012 into 012, 056 and
  057; 031 into 031 and 058; 014 into 014, 059 and 060; 017 into 017 and
  061; 019 into 019 and 062; 041 into 041, 063 and 064; 042 into 042, 065
  and 066; 044 into 044 and 067; 046 into 046, 068 and 069; 039 into 039
  and 070; 022 into 022 and 071; 040 into 040, 072 to 078 and 092; 023
  into 023, 079 and 080; 035 into 035, 081 and 082; 024 into 024, 083 and
  084; 025 into 025 and 085 to 087; 026 into 026 and 088; 036 into 036,
  089 and 090; 037 into 037 and 091. REQ-STO-013 into 013, 030 and 031;
  010 into 010 and 032; 014 into 014 and 033; 019 into 019 and 034; 020
  into 020 and 035; 021 into 021 and 036; 022 into 022, 037 and 038; 023
  into 023 and 039; 024 into 024, 040 and 041; 025 into 025 and 042; 026
  into 026 and 043 to 045; 027 into 027 and 046 to 048; 029 into 029 and
  049; 028 into 028 and 100. The session commander reserved REQ-STO-100
  to 149 for RFC-0002 once 030 to 049 were used; REQ-PRV-092 and
  REQ-STO-100 came last, out of text order. REQ-DED-001 into 001 and 010;
  004 into 004 and 011; 005 into 005 and 012. REQ-SEC-050 into 050 and
  069; 051 into 051 and 070; 052 into 052 and 071; 063 into 063 and 072 to
  074; 064 into 064 and 075; 053 into 053 and 076; 055 into 055 and 077;
  066 into 066 and 078 to 080; 057 into 057 and 081; 058 into 058, 082 and
  083; 059 into 059 and 084 to 086; 065 into 065, 087 and 088; 067 into
  067 and 089; 068 into 068 and 090 to 092; 062 into 062 and 093.
  REQ-PRV-041 and 063 open with "While" (a state), not "When". Tags now
  match their test rows: REQ-PRV-001, 016, 021, 023, 035, 039, 043,
  REQ-STO-014, 020, 024, 028, REQ-SEC-050 and 062 are `[example]`,
  REQ-SEC-057 and 066 `[property]`. The `process-exit` entry always has
  `pending` and `exit_utc` (7141-50's RFI 8; doc review 806b-5). This
  file's citations of split IDs, its own and RFC-0001's, follow the
  splits; equivalence review 01ea-5 checked every split.
- v1.10 (2026-12-09, session commander, from mission 7141-48's proposal
  1): pending `process-exit` entries are saved under `pending/` in the
  user-data directory, and the entry appended from one records its ID and
  the exit's time; an opened hand-over's `location-change` entry is written
  in the copy, never in the file, with the file's SHA-256; `handover`
  prints the file's path and SHA-256 (REQ-PRV-036); RFC-0001 REQ-UI-062
  answers how a hand-over opens as a library, so that question leaves
  "Unresolved questions". Doc review 806b-5 made the wording fixes.
- v1.9 (2026-12-09, mission 7141-44-rfc-sync): design review dcbb-1,
  round 2 (no blocking, 6 major, 10 minor findings): a working directory
  is cleaned only once its `owner.lock` exists, is 60 s old and is free;
  verify of
  the running library hashes a `VACUUM INTO` snapshot; a library is
  created under the writer lock; one order for the duties of taking the
  lock, and builds read every schema they can migrate; the
  `verify --session` selector; exit 7 for an incomplete root; what a
  reparse does not re-parse, cross-version observations, the job queue,
  parse processes that outlive their store process, logs and checkpoints.
  Round 3 passed; its five minor points are applied, and doc review dcbb-6
  made the wording fixes.
- v1.8 (2026-12-09, mission 7141-44-rfc-sync): independent design review
  dcbb-1 (4 blocking, 13 major, 17 minor findings): each process keeps its
  working copies in its own `work/` directory under an owner lock; only the
  `Store` module opens the library's files, through SQLite (REQ-STO-029);
  the main process never opens the library; content roots hold only the
  newest parses' observations and each parse's limits; reparse budgets
  (REQ-PRV-046), search and `list` on newest parses, `verify --session`;
  exports take the lock only to commit, hand-overs before `VACUUM INTO`;
  `--cli` mode is not single-instance; CLI exit codes 4 to 6; custody roots
  in groups, so an export carries only its own groups' rows; credential
  paths match as suffixes; library creation by rename.
- v1.7 (2026-12-09, mission 7141-44-rfc-sync): decisions to D7141-078 and
  what RFC-0001 v1.7, RFC-0004 v1.6, RFC-0008 v1.1 and RFC-0009 v1.1 need.
  The line-hash recipe is standard-library Python (D7141-058), and a file
  holding only a byte-order mark has 0 lines. The library's files are named
  (gap G19 of audit 7141-34). One process writes at a time, under a lock;
  the app runs as one instance; readers use WAL snapshots (G20). A newer
  adapter version adds a parse beside the old records, only on the user's
  request, logged as a reparse; `record_acquisition` names the run that
  wrote it (G14). The schema version, migrations and newer libraries
  (G15). An export set's anchor, the `export-batch` event and the `export`
  event's added outputs (RFC-0009). The credential list holds the names
  the agent deny rules hold (D7141-064). The split-usage method is named.
- v1.6: round-2 minor findings m21 and m31 ([triage
  plan](../docs/plans/completed/rfc-v1.6-minor-findings.md)): occurrences record
  owner, mode, file and volume IDs and extended attributes; empty lines are
  unparsed; a
  parse limit does not mark a file damaged; a failed rebuild rolls back the
  whole set. The v1 row forms gain keys only while this RFC is Proposed and are
  frozen from acceptance on. Then m24, m35 and m28: one class for every row-form
  key; a non-empty foreign folder is never taken as the library; permissions are
  checked, never changed recursively; leftover working copies are deleted and
  logged. Then m23, m25, m26, m32, m33, m34 and m36: long `record.meta` values
  stored as hashes; a corpus count of `same-id` observations; more credential
  names and how they match; what the secret report counts; a tampered-fixture
  row; the dedup alternative restated; the custody `utc` format. Then what an
  export's custody data names, in "Security and privacy"; the parse process
  in packaged `--cli` mode is a `utilityProcess` (spike 7141-32).
- v1.5 (round 5): foreign SQLite parsed in a child process the watchdog
  can kill, and a watchdog stop marks the content incomplete; the SQLite
  engine recorded per version; an unparsed native record keeps its
  locator's bytes; the entry cap fails the whole ingest.
- v1.4 (round 4): a row budget and a watchdog in place of a VM-step
  budget; record-level limits keep the record unparsed and cover native
  values; a published acquisition custody root; exports carry each
  acquisition's full hash lists; page-level checks of rendered exports
  move to RFC-0006.
- v1.3 (round 3): a content root that depends only on bytes, adapters and
  limits; acquisitions identified by their started entry and bound to the
  chain by custody roots; key-by-key row forms with large integers as
  decimal strings; file or source-set versions; preserved, undecoded
  files; page-level export checks (moved out in v1.4).
- v1.2 (round 2): content root split from the custody anchor, typed
  canonical JSON, self-contained exports.
- v1.1 (round 1): record identity by place, order-independent versions,
  hostile-input bounds.

## Summary

viewsesh keeps the exact bytes of every source once, content-addressed by
SHA-256, and can rebuild every source byte for byte. Every source line or
native record becomes exactly one record, bound to its place by a hash.
Every copy is kept and every place it was found is recorded. Two roots
answer two questions:

- **Content root**: what the sources say. It is the same in any store that
  ingests the same sources with the same adapters, limits and SQLite
  versions, and says so when it is incomplete.
- **Custody root**: where, when and by whom copies were found. It is bound
  to an entry of a hash-chained log.

Hashes are defined byte for byte so an independent tool can recompute them.
One process writes to a library at a time, and a newer adapter version
adds its records beside the older ones, so no stored row ever changes.

## Motivation

Implements [decisions](../docs/decisions.md) D7141-006 (per-line provenance
for legal use), D7141-007 (automatic dedup), D7141-008 and D7141-047 (one copy
of the content), D7141-011 (an offline hash manifest) and D7141-038 (claims
discipline). D7141-058 makes its independent recipes standard-library
Python, D7141-061 lets the tool update itself between acquisitions,
D7141-064 denies agents the credential list, and D7141-068 adds export
sets ([RFC-0009](0009-session-exports.md)). The forensic research
([7141-10](../docs/research/7141-10-sweep-forensic-findings.md)) lists what
an examiner records and what cannot be recovered after ingest. The format
research ([7141-1](../docs/research/7141-1-cc-format-claude-code-format.md),
[7141-4](../docs/research/7141-4-stack-app-stack.md)) measured the corpus:
storing each distinct line once turns 6.04 GB into 2.16 GB while keeping
every distinct copy rebuildable.

## Requirements

Terms are defined under [Design](#design).

### Acquisition

| ID | Requirement (EARS) |
| ---- | -------------------- |
| REQ-PRV-001 | viewsesh shall create, delete and modify no file or directory entry in a source tree, access times excepted ([methodology](../docs/methodology.md#principles) principle 2). [example] |
| REQ-PRV-002 | Ingest shall treat a SQLite database with its `-wal`, `-shm` and `-journal` files as one source set. [example] |
| REQ-PRV-003 | Ingest shall record each file's size, modification time and SHA-256 at the start of an attempt. [example] |
| REQ-PRV-047 | When ingest has recorded an attempt's start values (REQ-PRV-003), it shall copy the set and hash the copy. [example] |
| REQ-PRV-048 | When ingest has hashed the copy (REQ-PRV-047), it shall record each original's size, modification time and SHA-256 over the whole file at the end of the attempt. [example] |
| REQ-PRV-004 | If any original's size, modification time or hash changed during an attempt, or a copy's hash differs from its original's start hash, then ingest shall retry the whole set, at most 3 retries. [example] |
| REQ-PRV-005 | If no attempt is stable, then ingest shall keep the last copy. [example] |
| REQ-PRV-049 | If no attempt is stable, then ingest shall record the last copy's hash beside the observed hashes and mark the occurrence "copied while live". [example] |
| REQ-PRV-032 | If a file's end size differs from its start size, then its occurrence shall record both sizes, mark it "grew during acquisition" or "shrank during acquisition", and state the bytes not acquired. [example] |
| REQ-PRV-006 | The store shall never open a source file or a stored file with SQLite in place. [example] |
| REQ-PRV-050 | Parsing and verification shall use a working copy rebuilt from stored bytes in a directory of its own process under the library's `work/` directory (Design, "Library files"), or, when there is no library, in its own `work/<id>/` under RFC-0013's cache role (RFC-0013 REQ-PTH-016). [example] |
| REQ-PRV-051 | A working copy that parsing or verification uses (REQ-PRV-050) shall be deleted after use. [example] |
| REQ-PRV-007 | Ingest shall compute each file's SHA-256 over the bytes as read, before splitting them into lines. [example] |
| REQ-PRV-008 | If a file rebuilt from the store hashes differently from the bytes as read, then ingest shall roll back that file. [example] |
| REQ-PRV-052 | If a file rebuilt from the store hashes differently from the bytes as read and the file is a member of a source set, then ingest shall roll back the whole source set. [example] |
| REQ-PRV-053 | If a file rebuilt from the store hashes differently from the bytes as read, then ingest shall record the failure in the custody log. [example] |
| REQ-PRV-009 | Each acquisition shall record the fields of the `acquisition` row form, each with its absent value. [example] |
| REQ-PRV-034 | Each occurrence shall record the fields of the `occurrence` row form, each with its absent value. [example] |
| REQ-PRV-010 | Ingest shall record an occurrence for every directory entry under the chosen root, with its outcome: stored, recorded without bytes, excluded with rule, skipped with reason, not parsed with limit, or unreadable with the OS error. [example] |
| REQ-PRV-011 | Ingest shall store the bytes of files that an adapter claims (RFC-0003). [example] |
| REQ-PRV-054 | Ingest shall record files that no adapter claims, and files on the credential list (Design, "Credential list"), from their directory entry only, never opening or hashing them. [example] |
| REQ-PRV-033 | Where the operator opts in for an acquisition, ingest shall store the credential-list files it finds. [example] |
| REQ-PRV-055 | Where the operator opts in for an acquisition, ingest shall record the opt-in, asserted by the operator, in the acquisition and the custody log. [example] |
| REQ-PRV-012 | When an ingest commits, it shall report to the user, for each file, the number of occurrences of secret-like strings in the lines this ingest newly stored, per pattern ID and pattern-list version (patterns from a committed list in `packages/core`), without their values. [example] |
| REQ-PRV-056 | When an ingest commits, it shall record the counts that REQ-PRV-012 reports in its outcome custody entry. [example] |
| REQ-PRV-057 | The report of REQ-PRV-012 shall not block or delay the commit (D7141-043). [example] |
| REQ-PRV-031 | When ingest starts, it shall commit an `ingest-started` custody entry naming the root and method before it reads any source. [example] |
| REQ-PRV-058 | When a process takes the writer lock (REQ-STO-020) and an `ingest-started` or `reparse-started` entry has no outcome entry, that process shall append an `ingest-interrupted` or `reparse-interrupted` entry that cites it. [example] |
| REQ-STO-013 | Each source set shall be committed in one transaction. [example] |
| REQ-STO-030 | If an ingest fails or is cancelled, then the store shall hold no part of the set in progress. [example] |
| REQ-STO-031 | If an ingest fails or is cancelled, then the custody log shall record the outcome. [example] |

### Storage and records

| ID | Requirement (EARS) |
| ---- | -------------------- |
| REQ-STO-010 | The store shall keep each distinct line once, keyed by its line hash. [example] |
| REQ-STO-032 | The store shall keep each non-line source file whole, keyed by its file hash. [example] |
| REQ-STO-017 | The store shall keep a value larger than 16 MiB as ordered 16 MiB chunks under the value's key, so a line or file of any size round-trips. [example] |
| REQ-STO-011 | Rebuilding any stored file shall give bytes whose SHA-256 equals the hash recorded for the bytes as read. [property] |
| REQ-STO-012 | The full-text index shall be contentless: every column read returns NULL. [example] |
| REQ-STO-101 | The `Store` module shall read the results of every statement that writes to `viewsesh.db` as BigInt (`setReadBigInts(true)`). [example] |
| REQ-STO-014 | No table except `blob`, `blob_chunk` and the full-text index's shadow tables (which hold tokens) shall hold 64 or more bytes copied from a source. [example] |
| REQ-STO-033 | In every table except `blob`, `blob_chunk` and the full-text index's shadow tables, a source value of 64 or more bytes shall be stored as its SHA-256 with a reference (offset and length) into its line. [example] |
| REQ-STO-015 | Every distinct byte sequence of a stored file shall become its own stored file, whatever the ingest order. [property] |
| REQ-STO-018 | Every stored file or source set to which an adapter assigns a transcript identity shall become its own version of that transcript, whatever the ingest order. [property] |
| REQ-DED-008 | If a stored file has no transcript identity (empty, sidecar or unknown format), then the store shall keep it as a file with a `no-identity` observation and no version, listed in the library manifest's `unassigned_files`. [example] |
| REQ-DED-009 | If an adapter claims a file it cannot decode (D7141-025), then the store shall give it the identity `preserved:<file hash>`, one `byte-range` record covering the whole file and a `preserved` observation. [example] |
| REQ-STO-016 | Where the build is v0.1, the product shall offer no operation that deletes or modifies stored source bytes, records, custody rows or custody entries. [example] |
| REQ-PRV-013 | Each parse (one adapter version's records of one version, Design, "Adapter upgrades") shall map each line of a line-based source to exactly one record, and each native record of a non-line source to exactly one record, keyed by its place (version and locator, Design, "Locators"). [property] |
| REQ-PRV-014 | If a line does not parse, an empty line included, then its record shall have kind `unparsed` and keep its place and line hash. [example] |
| REQ-PRV-059 | If a line does not parse, an empty line included, then its record shall mark its file damaged in that parse (REQ-PRV-060 excepted). [example] |
| REQ-PRV-060 | A record left `unparsed` only by a parse limit (REQ-SEC-055) shall not mark its file damaged. [example] |
| REQ-PRV-015 | Each record shall keep its source (file or set), locator, record hash (REQ-PRV-093 excepted), the harness version it states (or null), and the adapter name and version that parsed it. [property] |
| REQ-PRV-016 | If a record type or field is unknown to its adapter, then the record shall list the uninterpreted JSON paths as references into its bytes. [example] |
| REQ-PRV-017 | Each adapter shall publish a field catalog that includes every path of its harness's research catalog. [example] |
| REQ-PRV-061 | The store shall make every catalogued field (REQ-PRV-017) present in a record searchable or filterable within REQ-STO-014 and 033. [example] |
| REQ-PRV-018 | Each provenance field shall carry the class that Design, "Field classes" gives its key or, for a field that is not a row-form key, the class that Design, "Record provenance fields" gives it. [example] |
| REQ-PRV-019 | The store shall keep each record's primary timestamp as written, with its precision (ns, µs, ms, s or min), zone source (written or none) and time source (Design, "Time"). [property] |
| REQ-PRV-062 | If a record's primary timestamp text names no zone, then its parsed instant shall be null. [property] |
| REQ-PRV-038 | The Claude Code usage of an API response split over several records shall be totalled per transcript identity and `message.id` by one named method, `usage-last-of-group` (the last record of the group), provisional until question 8 of 7141-1 is settled. [example] |

### Dedup and versions

| ID | Requirement (EARS) |
| ---- | -------------------- |
| REQ-DED-001 | When sources with identical bytes are ingested again, the store shall add no line, file, version or record. [property] |
| REQ-DED-010 | When sources with identical bytes are ingested again, the store shall add one acquisition, its occurrences and its custody entries. [property] |
| REQ-DED-002 | When one version of a transcript extends another (file versions: its bytes start with the other's, a completed partial last line included; set versions: it holds every native record of the other with equal record bytes), the store shall record "extends" from the shorter to the longer. [property] |
| REQ-DED-003 | When neither of two versions of one transcript extends the other, the store shall record them as divergent, the one with the smaller version key first, with the first differing byte offset (file versions) or locator (set versions). [property] |
| REQ-DED-004 | The store shall record a relation for every unordered pair of versions of one transcript. [property] |
| REQ-DED-011 | The set of relations among the versions of one transcript shall be the same whatever the ingest order. [property] |
| REQ-DED-005 | If two records share a natural key and their bytes differ, then the store shall keep both. [property] |
| REQ-DED-012 | If two records share a natural key and their bytes differ, then the store shall record a `same-id` observation naming both places. [property] |
| REQ-DED-006 | Each record shall have a custody row naming the acquisition that first supplied its bytes, so records added by a later acquisition can be told apart, and the ingest or reparse that wrote the row. [example] |
| REQ-DED-007 | Transcript identity shall come from record content, never from file names, by the rule each adapter defines (RFC-0003). [example] |

### Adapter upgrades

| ID | Requirement (EARS) |
| ---- | -------------------- |
| REQ-STO-028 | The store shall keep every parse of a version beside the others, its records keyed by version, locator, adapter and adapter version. [example] |
| REQ-STO-100 | A newer parse shall replace or delete no record (REQ-STO-016). [example] |
| REQ-PRV-041 | While the build's adapter for a harness has a higher version than the newest parse of a stored version of that harness, viewsesh shall report the number of such versions. [example] |
| REQ-PRV-063 | While the build's adapter for a harness has a higher version than the newest parse of a stored version of that harness, viewsesh shall re-parse such versions only when the user asks (the app's re-parse action, `viewsesh reparse`), never at startup, after an update or during an ingest. [example] |
| REQ-PRV-064 | viewsesh shall neither count nor re-parse a version with no parse (REQ-PRV-041, 063). [example] |
| REQ-PRV-042 | A reparse shall commit a `reparse-started` custody entry before it reads stored bytes. [example] |
| REQ-PRV-065 | A reparse shall write each version's new parse in one transaction, with a `record_acquisition` row for each record. [example] |
| REQ-PRV-066 | A reparse shall end with an outcome entry (Design, "Custody chain"). [example] |
| REQ-PRV-043 | Every read surface (the session view, search, `list`, `show`, exports) and every content root shall use, for each version, its newest parse: the parse of the version's adapter whose adapter version has the highest SemVer 2.0.0 precedence. [example] |
| REQ-PRV-044 | If a reparse gives a version a transcript identity other than its stored one, then the reparse shall write no parse for that version. [example] |
| REQ-PRV-067 | If a reparse gives a version a transcript identity other than its stored one, then the reparse shall list the version key and the hash of the new identity in its outcome entry. [example] |
| REQ-PRV-045 | If `viewsesh verify --session <selector> --expect-root <root>` (the selector of Design, "Adapter upgrades") finds that `<root>` differs from the session's content root but equals a session content root that a reparse outcome entry records as before that reparse, and verify recomputes that root from the stored rows (Design, "Adapter upgrades"), then verify shall pass and name that entry's seq. [example] |
| REQ-PRV-046 | If a reparse reaches a version-level budget or the watchdog for a version, then it shall write no parse for that version. [example] |
| REQ-PRV-068 | If a reparse reaches a version-level budget or the watchdog for a version, then it shall list the version key and the limit in its outcome entry. [example] |
| REQ-PRV-069 | If a reparse reaches a version-level budget or the watchdog for a version, then it shall leave the version's newest parse and its session's completeness unchanged. [example] |

### Library, writers and schema

| ID | Requirement (EARS) |
| ---- | -------------------- |
| REQ-STO-019 | The library directory shall hold its database, lock, working copies and logs under the names of Design, "Library files". [example] |
| REQ-STO-034 | A directory shall count as a viewsesh library only when its `viewsesh.db` carries viewsesh's `application_id`. [example] |
| REQ-STO-020 | A process shall write to the library (commit a transaction that changes rows of `viewsesh.db`) only while it holds the writer lock, for the span that Design, "One writer", gives each writing job. [example] |
| REQ-STO-035 | While one process holds the writer lock, no other process shall write to the library. [example] |
| REQ-STO-021 | If a CLI command that writes to the library (`ingest`, `reparse`, `export`, `verify`, `handover`, `index --rebuild-keyword-index`, or any command given `--migrate`) cannot take the writer lock within `--wait <seconds>` (default 0) when it needs it, then it shall exit 4 and say that another viewsesh process is writing. [example] |
| REQ-STO-036 | If a CLI command that writes to the library (`ingest`, `reparse`, `export`, `verify`, `handover`, `index --rebuild-keyword-index`, or any command given `--migrate`) cannot take the writer lock within `--wait <seconds>` (default 0) when it needs it, then it shall leave the library unchanged. [example] |
| REQ-STO-022 | While the app runs a writing job (Design, "One writer") or another process holds the writer lock, the app shall queue each further writing job and run the queue in order. [example] |
| REQ-STO-037 | While the app runs a writing job (Design, "One writer") or another process holds the writer lock, the app shall show each writing job it queues as queued or waiting (retrying the lock every second). [example] |
| REQ-STO-038 | While the app runs a writing job (Design, "One writer") or another process holds the writer lock, the app shall let the user cancel a queued job. [example] |
| REQ-STO-023 | While the desktop app runs outside `--cli` mode, it shall run as one instance per user-data directory: a second launch shall bring the running instance's window to the front and exit without opening the library. [example] |
| REQ-STO-039 | `--cli` mode shall not take the single-instance lock. [example] |
| REQ-STO-024 | Reading the library (listing, showing, searching, paging) shall take no writer lock. [example] |
| REQ-STO-040 | Reading the library (listing, showing, searching, paging) shall not wait for a writer's transaction. [example] |
| REQ-STO-041 | Each read transaction on the library shall see one committed state. [example] |
| REQ-STO-025 | The library shall record its schema version, a positive integer that rises by one with each schema change, in `PRAGMA user_version`. [example] |
| REQ-STO-042 | Each release that raises the schema version shall carry one migration step per version. [example] |
| REQ-STO-026 | When viewsesh opens a library whose schema version is lower than its own, it shall migrate it only after the user confirms (in the app's dialog, which offers a hand-over first; in the CLI, `--migrate` on any command that opens the library). [example] |
| REQ-STO-043 | When viewsesh migrates a library (REQ-STO-026), it shall migrate it one step per version, each in its own transaction under the writer lock and logged (REQ-PRV-037). [example] |
| REQ-STO-044 | If viewsesh opens a library whose schema version is lower than its own and the user does not confirm the migration (REQ-STO-026), then viewsesh shall leave `viewsesh.db` unchanged. [example] |
| REQ-STO-045 | If viewsesh opens a library whose schema version is lower than its own and the user does not confirm the migration (REQ-STO-026), then every CLI command but `diagnostics` (RFC-0013 REQ-CLI-111) shall exit 5. [example] |
| REQ-STO-027 | If a library's schema version is higher than the build's, then viewsesh shall read only its `application_id` and `user_version`, through SQLite. [example] |
| REQ-STO-046 | If a library's schema version is higher than the build's, then viewsesh shall write nothing to `viewsesh.db`. [example] |
| REQ-STO-047 | If a library's schema version is higher than the build's, then viewsesh shall say that it needs a newer viewsesh, naming both schema versions. [example] |
| REQ-STO-048 | If a library's schema version is higher than the build's, then every CLI command but `diagnostics` (RFC-0013 REQ-CLI-111) shall exit 6. [example] |
| REQ-STO-029 | No code but the `Store` module shall open `viewsesh.db`, its `-wal` and `-shm` files, `viewsesh.lock` or a working directory's `owner.lock`. [example] |
| REQ-STO-102 | No code but RFC-0012's `SearchIndex` module shall open `index/search.db`, its `-wal` and `-shm` files or `index/search.lock`. [example] |
| REQ-STO-049 | The `Store` and `SearchIndex` modules shall open the files of REQ-STO-029 and 102 only through SQLite connections. [example] |

### Integrity and custody

| ID | Requirement (EARS) |
| ---- | -------------------- |
| REQ-PRV-020 | The custody log shall record every ingest start and outcome, reparse start and outcome, schema migration, library hand-over, library location change, unexpected process exit, every verification, export and export set (RFC-0009 `export-batch`), with the fields under Design, "Custody chain". [example] |
| REQ-PRV-021 | Each custody entry shall include the hash of the entry before it. [example] |
| REQ-PRV-039 | Each ingest or reparse outcome entry shall record its acquisition or reparse row hash and its custody root. [example] |
| REQ-PRV-070 | `viewsesh verify` shall recompute each acquisition's and reparse's custody root and report, by seq, one that differs from its entry. [example] |
| REQ-PRV-022 | Each session, each export and the library shall have a manifest with a content root and a custody root (Design, "Manifest"). [property] |
| REQ-PRV-071 | The content root of a manifest shall be the same in any store that ingests the same sources with the same adapter versions, limits and, for versions parsed through SQLite, SQLite version, unless the manifest marks it incomplete. [property] |
| REQ-PRV-040 | Nothing that depends on time, load or another session shall enter a session's content. [property] |
| REQ-PRV-072 | If a version reaches a version-level budget (the row budget, the decompression ceiling), then it shall get no records. [property] |
| REQ-PRV-073 | If a version reaches a version-level budget (the row budget, the decompression ceiling), then it shall get the occurrence outcome "not parsed: `<limit>`". [property] |
| REQ-PRV-074 | If a value is past a record-level limit (REQ-SEC-055), then it shall leave its record `unparsed`. [property] |
| REQ-PRV-092 | If a value is past a record-level limit (REQ-SEC-055), then the version shall keep its other records. [property] |
| REQ-PRV-093 | If SQLite refuses a row under the limits of Design, "SQLite limits", then the row shall become one `unparsed` record with a null record hash. [example] |
| REQ-PRV-094 | If SQLite refuses a row under the limits of Design, "SQLite limits", then its record shall get a `parse-limit` observation naming the limit. [example] |
| REQ-PRV-075 | An observation naming records of two sessions shall belong to the library manifest. [property] |
| REQ-PRV-076 | If the watchdog stops a set (REQ-SEC-095), then the acquisition's outcome entry shall list that set under `watchdog`. [example] |
| REQ-PRV-077 | If the watchdog stops a set (REQ-SEC-095), then every session with a file or set in that acquisition shall mark its content `incomplete`. [example] |
| REQ-PRV-078 | If the content root that `verify --expect-root` checks is incomplete, then verify shall exit 7 instead of comparing it. [example] |
| REQ-PRV-023 | `viewsesh verify` shall hash the target's files as received, verify a working copy rebuilt from those bytes, hash the target again, and report each mismatch by row. [example] |
| REQ-PRV-079 | A target that `viewsesh verify` is given by path, and the directory that holds it, shall keep their entries, sizes and modification times. [example] |
| REQ-PRV-080 | When its target is the running library, the files `viewsesh verify` hashes and verifies shall be a `VACUUM INTO` snapshot that the `Store` module writes into its own `work/` directory (REQ-STO-029, 049). [example] |
| REQ-PRV-035 | `viewsesh verify` shall re-derive version relations from the stored bytes, and the records, observations and damaged flags of each parse whose adapter version the build carries, and report each difference from the stored rows. [example] |
| REQ-PRV-081 | `viewsesh verify` shall report each parse whose adapter version the build does not carry as not re-derived, naming its adapter version. [example] |
| REQ-PRV-082 | `viewsesh verify` shall report every output named in the custody log that is missing from the target. [example] |
| REQ-PRV-024 | `viewsesh verify` shall print the target's content root and custody anchor (`<seq>:<entry hash>`). [example] |
| REQ-PRV-083 | If `--expect-root` differs from the target's content root (REQ-PRV-045 excepted), then `viewsesh verify` shall fail. [example] |
| REQ-PRV-084 | If `--expect-log-head <seq>:<hash>` names an entry that is missing or differs or the chain is broken between entry 1 and the current head, then `viewsesh verify` shall fail. [example] |
| REQ-PRV-025 | When its target is the running library, `viewsesh verify` shall verify a working copy and then append its entry in a separate transaction. [example] |
| REQ-PRV-085 | When its target is not the running library, `viewsesh verify` shall write its entry to the verifier's own library if there is one, else to the `--log <path>` file, else to standard output, and never beside the target. [example] |
| REQ-PRV-086 | The `--log <path>` file of `viewsesh verify` shall lie outside the target's directory. [example] |
| REQ-PRV-087 | The `--log <path>` file of `viewsesh verify` shall be created exclusively without following links. [example] |
| REQ-PRV-026 | `viewsesh verify --report` shall write a plain-language report of each source and copy, algorithm, both values, result, time, place, runtime, content root and custody anchor. [example] |
| REQ-PRV-088 | `viewsesh verify --report` shall tell the reader to record the content root and custody anchor outside the machine. [example] |
| REQ-PRV-027 | Every export and verification report shall carry this statement: "viewsesh attests that these bytes match the hashes it recorded at ingest. That shows no change since ingest only when checked against a copy of those hashes kept outside the library. It attests nothing about the bytes before ingest, and does not check that a rendered page matches its data." [example] |
| REQ-PRV-028 | `viewsesh verify` shall recompute each harness-native hash an adapter declares and report it as verified, failed or not applicable. [example] |
| REQ-PRV-029 | Every row hash, root and chain hash of the committed test vectors (one row of each form, a `record_acquisition` row whose `by` differs from its `acquisition`, an acquisition and a reparse custody root, a REAL column, a lone-surrogate key, a non-ASCII path, a BLOB and TEXT pair with equal bytes, a file time of 1,796,000,000,123,456,789 ns, a rowid of 2^63 - 1) shall equal those computed by an independent script that uses only SHA-256 and the published row forms. [example] |
| REQ-PRV-030 | Every export shall carry, beside its manifest, the canonical JSON of every row the manifest lists, the custody entries named under Design, "Custody chain", and the bytes of every exported record, so `viewsesh verify` can check it with no library. [example] |
| REQ-PRV-036 | `viewsesh handover <dest>` shall write the library to one file with `VACUUM INTO` and hash it. [example] |
| REQ-PRV-089 | `viewsesh handover <dest>` shall print the file's path and SHA-256. [example] |
| REQ-PRV-090 | `viewsesh handover <dest>` shall log the hand-over with the file's hash and the library roots. [example] |
| REQ-PRV-037 | Each schema migration shall be logged with the old and new schema versions and the library content root before and after. [example] |
| REQ-PRV-091 | A schema migration shall change no row hash. [example] |

### Hostile input

IDs REQ-SEC-050 to 099 ([ranges](README.md#requirement-id-ranges)).

| ID | Requirement (EARS) |
| ---- | -------------------- |
| REQ-SEC-050 | If a path met during ingest (an entry, a symlink or junction target, or a path read from a record) resolves outside the chosen root, then ingest shall not read it. [example] |
| REQ-SEC-069 | If a path met during ingest (an entry, a symlink or junction target, or a path read from a record) resolves outside the chosen root, then ingest shall record it as an occurrence marked "outside root, not followed". [example] |
| REQ-SEC-051 | Ingest shall not follow symlinks. [example] |
| REQ-SEC-070 | Ingest shall record each symlink as an occurrence with its target text. [example] |
| REQ-SEC-052 | If an entry is not a regular file or directory (FIFO, device, socket), then ingest shall skip it. [example] |
| REQ-SEC-071 | If an entry is not a regular file or directory (FIFO, device, socket), then ingest shall record the reason for skipping it. [example] |
| REQ-SEC-063 | Ingest shall open each file without following links and without blocking where the OS allows. [example] |
| REQ-SEC-072 | Ingest shall read a file only if its open handle is a regular file with the device and inode (Windows: file index) it checked. [example] |
| REQ-SEC-073 | If a file's open handle is not a regular file with the device and inode (Windows: file index) that ingest checked, then ingest shall record "changed during read". [example] |
| REQ-SEC-074 | Ingest shall record the link count of a file with more than one hard link. [example] |
| REQ-SEC-064 | If an entry is a cloud placeholder (macOS `SF_DATALESS`; Windows `RECALL_ON_DATA_ACCESS`, `RECALL_ON_OPEN` or `OFFLINE`), then ingest shall not read it. [example] |
| REQ-SEC-075 | If an entry is a cloud placeholder (macOS `SF_DATALESS`; Windows `RECALL_ON_DATA_ACCESS`, `RECALL_ON_OPEN` or `OFFLINE`), then ingest shall record it as "cloud placeholder, not read". [example] |
| REQ-SEC-053 | Ingest shall never ingest the library directory. [example] |
| REQ-SEC-076 | Ingest shall stop descending at a depth of 64, the chosen root being depth 0. [example] |
| REQ-SEC-054 | Ingest shall copy a file only up to the size it had at the start of its attempt (REQ-PRV-032 records the rest). [example] |
| REQ-SEC-055 | If a line, a native record value (a `sqlite-row` column, a `sqlite-kv` value, a blob) or a decoded protobuf field, in a source or in a file `verify` parses, exceeds the parse limit (default 4 MiB), holds more than 1,000,000 JSON values or protobuf fields, or nests deeper than 256 levels, then the record that holds it (the line, the `sqlite-row` row, the `sqlite-kv` value, or the record whose blob holds the field) shall keep the locator and record bytes the Locators table defines and its record hash over them (REQ-PRV-093 excepted); REQ-PRV-074 gives it kind `unparsed`, and no new record is made. [property] |
| REQ-SEC-077 | If a line, a native record value (a `sqlite-row` column, a `sqlite-kv` value, a blob) or a decoded protobuf field, in a source or in a file `verify` parses, exceeds the parse limit (default 4 MiB), holds more than 1,000,000 JSON values or protobuf fields, or nests deeper than 256 levels, then the record that holds it (the line, the `sqlite-row` row, the `sqlite-kv` value, or the record whose blob holds the field) shall get a `parse-limit` observation naming the limit and the column, key or field path (REQ-PRV-094 excepted). [property] |
| REQ-SEC-056 | Every decompression shall be bounded by the lesser of the declared size and a ceiling (default 4 GiB), and fail closed above it. [property] |
| REQ-SEC-066 | Ingest and verify shall hash and store by streaming, with peak memory under 512 MiB for any one input. [property] |
| REQ-SEC-078 | When ingest starts, it shall count the entries under the chosen root before it reads any file. [example] |
| REQ-SEC-079 | If the count of entries under the chosen root (REQ-SEC-078) exceeds the entry cap (default 1,000,000), then ingest shall store nothing. [example] |
| REQ-SEC-080 | If the count of entries under the chosen root (REQ-SEC-078) exceeds the entry cap (default 1,000,000), then ingest shall end with an `ingest-failed` entry naming the cap and the count. [example] |
| REQ-SEC-057 | If one file fails, then ingest shall record the failure. [property] |
| REQ-SEC-081 | If one file fails, then ingest shall continue with the other files. [property] |
| REQ-SEC-058 | Adapters shall parse into null-prototype objects or `Map`s. [property] |
| REQ-SEC-082 | Adapters shall keep `__proto__` and `constructor` keys as data. [property] |
| REQ-SEC-083 | Adapters shall flag duplicate JSON keys as a `duplicate-key` observation. [property] |
| REQ-SEC-059 | Every SQLite file whose bytes came from outside the store, working copies included, shall be opened read-only with defensive mode on, the limits under Design, "SQLite limits", `trusted_schema` off, `mmap_size` 0 and `cell_size_check` on. [example] |
| REQ-SEC-084 | `PRAGMA quick_check` shall run first on every SQLite file whose bytes came from outside the store, working copies included. [example] |
| REQ-SEC-085 | If `PRAGMA quick_check` fails on a SQLite file whose bytes came from outside the store, working copies included, then the file shall be recorded. [example] |
| REQ-SEC-086 | If `PRAGMA quick_check` fails on a SQLite file whose bytes came from outside the store, working copies included, then the file shall not be parsed. [example] |
| REQ-SEC-065 | The `Store` module shall open its own library with defensive mode on and `trusted_schema` off. [example] |
| REQ-SEC-087 | The `Store` module shall refuse a library whose schema differs from the one that migration steps 1 to its schema version build (REQ-STO-025, 042; no extra table, trigger, view or index). [example] |
| REQ-SEC-088 | If the `Store` module refuses a library under REQ-SEC-087, then it shall record the refusal in the product log. [example] |
| REQ-SEC-060 | During ingest, `PRAGMA quick_check` and every statement on a foreign SQLite file shall run in a parse process that holds no handle on the library, while the store process counts rows (the row budget, default 10,000,000 rows: REQ-PRV-072, 073) and holds the transaction. [example] |
| REQ-SEC-095 | If a statement on a foreign SQLite file is still running at the watchdog (default 60 s), then the store process shall kill the parse process (SIGKILL; Windows `TerminateProcess`), so that the set rolls back and ingest continues with the next (REQ-STO-030, REQ-SEC-057, 081, REQ-PRV-076, 077). [example] |
| REQ-SEC-096 | A search shall stop at its 2 s bound, which counts the search's own steps and starts any semantic leg's share when a model load ends (RFC-0012 REQ-SRC-084, 117). [example] |
| REQ-SEC-097 | When a search stops at its 2 s bound (REQ-SEC-096), it shall report itself incomplete. [example] |
| REQ-SEC-098 | A search shall write nothing to the store. [example] |
| REQ-SEC-061 | Where the OS is macOS or Linux, the library directory and every file in it, working copies included, shall be readable and writable only by the OS user who owns them (0700 and 0600; RFC-0013 REQ-SEC-500, 501, 530). [example] |
| REQ-SEC-094 | Where the OS is Windows, the library directory and every file in it, working copies included, shall keep the ACL they inherit from the folder they are in (D7141-135; RFC-0013 REQ-SEC-502). [example] |
| REQ-SEC-067 | If a chosen library location is an existing directory that is not empty, holds no viewsesh library and is not an interrupted creation (Design, "Library files"), then viewsesh shall refuse it. [example] |
| REQ-SEC-089 | If a chosen library location is an existing directory that is not empty, holds no viewsesh library and is not an interrupted creation (Design, "Library files"), then viewsesh shall change nothing in it. [example] |
| REQ-SEC-068 | When the library opens on macOS or Linux, viewsesh shall check the permissions of REQ-SEC-061 and report each file that differs. [example] |
| REQ-SEC-090 | When the library opens, viewsesh shall never change permissions recursively. [example] |
| REQ-SEC-091 | When a process takes the writer lock, it shall delete each `work/` directory whose `owner.lock` was last modified more than 60 s before and whose owner lock it can take, and each one that has no `owner.lock` and was last modified more than 60 s before (both checked with `fs.stat`), never one whose owner lock is held. [example] |
| REQ-SEC-092 | When a process deletes a `work/` directory under REQ-SEC-091, it shall log the deletion (RFC-0001 REQ-SEC-020, 048, 049). [example] |
| REQ-SEC-062 | Source paths shall be stored as the exact OS bytes beside a display form. [example] |
| REQ-SEC-093 | No export or rebuild shall derive an output path from a stored path. [example] |

## Design

### Hash definitions

All hashes are SHA-256, written as 64 lowercase hex characters.

- **Lines**: a line ends at LF. A CR directly before the LF belongs to the
  line ending; any other CR is content. A leading UTF-8 byte-order mark is
  stored in `source_file.bom` and is not part of line 1. A final LF ends
  the last line, with no empty line after it; bytes after the last LF form
  a final line without an ending; an empty file, and a file that holds only
  a BOM, has 0 lines. Lines are numbered from 1; `byte_offset` is the
  0-based offset of the line's first byte in the file as read (after a BOM,
  line 1 starts at 3).
- **Line hash**: SHA-256 of the line's bytes without its line ending.
  Recipe, in Python 3 with the standard library only (D7141-058), run as
  `python3 -I line-hash.py <file> 42` (Windows: `py -3 -I`); REQ-PRV-029's
  oracle uses the same code. It was checked on macOS on 2026-12-09 against
  ten edge-case files (BOM, CRLF, lone CR, a final CR without LF, empty
  lines, invalid UTF-8); REQ-PRV-029's test runs it on all three OSes.

  ```python
  import hashlib, sys

  n = int(sys.argv[2])
  with open(sys.argv[1], "rb") as f:
      for i, line in enumerate(f, 1):  # binary lines end at LF only
          if i == n:
              break
      else:
          sys.exit("no line %d" % n)
  if n == 1 and line.startswith(b"\xef\xbb\xbf"):
      line = line[3:]
      if not line:
          sys.exit("no line 1")
  if line.endswith(b"\n"):
      line = line[:-1]
      if line.endswith(b"\r"):
          line = line[:-1]
  print(hashlib.sha256(line).hexdigest())
  ```

- **File hash**: SHA-256 of the file's bytes as read. Blob keys hash the
  uncompressed bytes.
- **Set hash**: SHA-256 of the canonical JSON of a source set's sorted
  `[role, file hash]` pairs (roles `db`, `wal`, `shm`, `journal`).
- **Version key**: `{"file": <file hash>}` or `{"set": <set hash>}`.
- **Record hash**: SHA-256 of the record bytes its locator defines.
- **Row hash**: SHA-256 of the canonical JSON of a row's form ("Row
  forms").
- **Canonical JSON**: RFC 8785 over a typed subset. Keys are the ASCII keys
  of a row form; values are integers within ±2^53, `true`, `false`,
  `null`, printable ASCII strings computed by viewsesh, or arrays and
  objects of these. Every string or byte sequence taken from a source or
  the OS is the lowercase hex of its bytes; a REAL is the hex of its 8
  IEEE-754 bytes, big-endian; every integer that can exceed ±2^53 (OS
  times, sizes, rowids, SQLite integers) is a decimal ASCII string, read
  without rounding (`fs.stat` with `bigint: true`, BigInt SQLite reads).
  Over this subset, Python's
  `json.dumps(obj, sort_keys=True, separators=(",", ":"))` gives the same
  bytes as RFC 8785.

### Locators

| Kind | Locator | Record bytes |
| ------ | --------- | -------------- |
| `line` | `{"line": n, "offset": o}` | The line without its ending |
| `sqlite-row` | `{"table": hex, "rowid": decimal}` | Canonical JSON of the row: `[{"name": hex, "t": "int"\|"real"\|"text"\|"blob"\|"null", "v": value}]` in column order; int as decimal, real as IEEE-754 hex, text and blob as hex, null as null |
| `sqlite-kv` | `{"table": hex, "key": hex}` | The value's bytes |
| `byte-range` | `{"start": decimal, "length": decimal}` | That range of the file |

Native locators resolve in a working copy rebuilt from the members of the
record's source set. For `WITHOUT ROWID` tables, the `sqlite-row` locator
position value and parse-worker handling of rowid tables whose columns shadow
`rowid`, `_rowid_`, and `oid` remain tracked under #234 (Unresolved
questions).

### Row forms (v1)

Each form is frozen. A row's own id is never hashed; every reference to
another row is that row's content identity. A new key means a new form
version (`v`), and old rows keep theirs, so a migration never changes a row
hash. Types: `int` (within ±2^53), `dec` (decimal string), `hex` (hex of
source or OS bytes), `hash`, `ascii` (computed by viewsesh), `bool`. An
acquisition is identified by `started`, the `<seq>:<entry hash>` of its
`ingest-started` entry, which exists before any read; a reparse likewise
by its `reparse-started` entry. Ingests and reparses are the runs that
write records.

| Form | Key: type (absent value) |
| ------ | -------------------------- |
| `record` | `v`: int; `source`: version key; `locator`: object; `seq`: int (1-based position in the source); `record`: hash (null when SQLite refuses the row under its limits, REQ-PRV-093); `kind`, `role`: ascii; `natural_key`: hex or hash (null); `ts_raw`: hex (null); `ts_utc`: ascii RFC 3339 (null); `ts_precision`, `ts_zone_source`, `ts_source`: ascii; `harness_version`: hex (null); `adapter`, `adapter_version`: ascii; `uninterpreted`: list of `[dec, dec]` |
| `record_acquisition` | `v`; `record`: record row hash; `acquisition`: ascii `started` of the acquisition that first supplied the record's bytes; `by`: ascii `started` of the ingest or reparse that wrote this row |
| `acquisition` | `v`; `started`: ascii; `started_utc`: ascii; `method`: ascii; `host`, `os`, `os_version`, `os_user`, `root`: hex; `zone`: ascii IANA; `custodian`: hex (hex of `unspecified`); `credential_opt_in`: bool (false); `tool_version`, `build_hash`, `runtime`, `sqlite`, `zlib`, `icu`, `tzdata`: ascii |
| `reparse` | `v`; `started`: ascii; `started_utc`: ascii; `adapter`, `adapter_version`: ascii (the build's adapter it ran); `host`, `os`, `os_version`, `os_user`: hex; `zone`: ascii IANA; `tool_version`, `build_hash`, `runtime`, `sqlite`, `zlib`, `icu`, `tzdata`: ascii |
| `occurrence` | `v`; `acquisition`: ascii `started`; `file`: hash (null); `set`: hash (null); `path`: hex; `type`: ascii (`file`, `dir`, `symlink`, `other`); `link_target`: hex (null); `link_count`: dec; `fs_type`: ascii (null); `outcome`: ascii; `reason`: hex or ascii rule ID (null); `size_start`, `size_end`: dec (null); `hash_start`, `hash_copy`, `hash_end`: hash (null); `attempts`: int; `flag`: ascii `live`, `grew`, `shrank` (null); `mtime`, `ctime`, `btime`, `atime`: dec raw OS value (null); `owner`: dec uid on POSIX, or hex of the SID string on Windows (null); `mode`: dec raw mode bits (null); `os_file_id`: dec inode or Windows file index (null); `os_volume_id`: dec device or volume serial (null); `xattrs`: sorted list of `[hex name, hash of value]` (null); `placeholder`: bool; `adapter`, `adapter_version`: ascii (null) |
| `observation` | `v`; `kind`: ascii; `records`: sorted record row hashes; `files`: sorted file hashes; `detail`: object by kind: `same-id` `{natural_key: hex or hash}`, `parse-limit` `{limit: ascii, value: dec}`, `duplicate-key` `{offset: dec, length: dec}`, `no-identity` `{}`, `preserved` `{}` |
| `relation` | `v`; `transcript`: ascii; `a`, `b`: version keys; `kind`: ascii; `first_diff`: dec offset or locator |

`ended` is not in the acquisition form: it is the `utc` of the outcome
entry, or of the `ingest-interrupted` entry.

### Manifest

```json
{
  "v": 1,
  "scope": "session",
  "content": {
    "adapters": [{"name": "...", "version": "..."}],
    "incomplete": ["watchdog:<set hash>"],
    "files": [{"hash": "...", "size": "0"}],
    "sets": [{"hash": "...", "members": [["db", "<file hash>"]]}],
    "transcripts": [
      {"identity": "...",
       "versions": [{"key": {"file": "..."},
                     "adapter": {"name": "...", "version": "..."},
                     "limits": {"parse_bytes": "4194304",
                                "json_values": "1000000", "nesting": 256,
                                "rows_per_statement": "10000000",
                                "decompress_bytes": "4294967296"},
                     "engine": null, "records": ["<record row hash>"]}]}
    ],
    "relations": ["<relation row hash>"],
    "observations": ["<observation row hash>"]
  },
  "custody": {
    "anchor": {"seq": 1, "entry_hash": "..."},
    "acquisitions": ["<row hash>"],
    "reparses": ["<row hash>"],
    "occurrences": ["<row hash>"],
    "record_acquisitions": ["<row hash>"]
  }
}
```

- **Content root**: SHA-256 of the canonical JSON of `content`. Lists sort
  by hash, identity or key; records stay in source order. Each version
  entry is the version's newest parse (REQ-PRV-043), with the limits it
  ran under and its `engine`: `{"sqlite": "<version>"}` when the adapter
  read the version through SQLite in that parse, else null. A session's
  content holds only the observations whose every record is in a newest
  parse of the session and whose every file belongs to it (REQ-PRV-040,
  075); an older parse's observations stay in the library but out of every
  content root, as do the library's cross-session observations of older
  parses. So the root changes only with the sources and, per parse, the
  adapter version, limits and SQLite engine, and a store that re-parsed to
  an adapter version has the root of one that ingested with it under the
  same limits and engine. `incomplete` is empty unless the watchdog stopped
  a set of an acquisition that found the session's files.
- **Custody root**: SHA-256 of the canonical JSON of `custody`, which holds
  rows of the acquisitions and reparses whose outcome entry has a seq at or
  below the anchor's.
- **Session**: the occurrences of its files and sets, the record_acquisition
  rows of its records, and the acquisitions and reparses those rows name
  (`acquisition`, `by`); the anchor is the outcome entry of the last
  acquisition that found one of its files, or of a later reparse that wrote
  one of its records.
- **Export**: exactly the exported records, their files and sets, the
  relations and observations whose every record and version is exported,
  the occurrences of those files and sets, the record_acquisition rows of
  the exported records, and the acquisitions and reparses they name; the
  anchor is the head before the export's own entry or, for a session
  export of an export set ([RFC-0009](0009-session-exports.md)), the set
  anchor: the head before the set's first entry.
- **Library**: content is `{"sessions": [sorted session content roots],
  "unassigned_files": [sorted hashes], "observations": [cross-session
  observation row hashes]}`; the anchor is the current head.

### Custody chain

Each entry has these keys, with `os_user` and `host` as hex:

```text
{v, seq, utc, event, os_user, host, runtime, tool_version, build_hash,
 inputs, outputs, prev_hash}
```

`utc` is RFC 3339 with milliseconds and `Z`. `entry_hash` is the SHA-256
of its canonical JSON, and `prev_hash` of entry 1 is 64 `0` characters.

| Event | Outputs |
| ------- | --------- |
| `ingest-started` | root path (hex), method |
| `ingest-completed`, `-failed`, `-cancelled`, `-interrupted` | the started entry's seq; the acquisition row hash; the acquisition custody root; stored file hashes, version keys and the content root of each session changed; `watchdog`: the set hashes the watchdog stopped; the secret counts of REQ-PRV-056; for an entry-cap failure, the cap and the count. An interrupted acquisition covers the sets committed before the interruption |
| `reparse-started` | adapter name and the build's adapter version |
| `reparse-completed`, `-failed`, `-cancelled`, `-interrupted` | the started entry's seq; the reparse row hash; the reparse custody root; each re-parsed version's key with its old and new adapter versions; the content root of each session changed and of the library, before and after; `identity-changed`: each version key REQ-PRV-044 kept, with the hash of the new identity; `limits`: each version key REQ-PRV-046 kept, with its limit; the key-field counts of RFC-0003 REQ-SEC-109 over the new parses |
| `export` | `files`: `[{k, name, hash, first_page, last_page}]` for each of its K files, pages null in a format without pages; `format`; the export's content and custody roots; the content root of each session it exports; page count (null without pages); `permissions`: `owner-only` or `not supported` (RFC-0009 REQ-SEC-265), null for an export that sets none, as a session export on Windows does |
| `export-batch` | `exports`: `[{seq, entry_hash}]` of its K `export` entries; `index`: `{name, hash}`; `container`: `{name, hash, size}` (RFC-0009 REQ-EXP-210) |
| `handover` | output file hash, library content and custody roots |
| `migration` | old and new schema version, library content root before and after |
| `location-change` | old and new library path (hex) and each library's head; written in the old library, and the new library's first entry cites it; for an opened hand-over (RFC-0001 REQ-UI-062, 068 to 074), the entry that names the file as the old library is written in the copy, which continues the file's chain, never in the file, and records the file's SHA-256 |
| `process-exit` | process kind (utility, renderer, export); exit reason and code; the session content root and record locators in progress; the started entry's seq when an ingest or reparse was running (that run then also gets `ingest-interrupted` or `reparse-interrupted`); `pending`: the pending file's ID; `exit_utc`: the time of the exit |
| `verify` | result; the target's kind (the running library, another library, a hand-over or an export) and file hashes; its content root and custody anchor. In the verifier's library the entry chains as any entry does; in a `--log` file or on standard output it is the same JSON with `seq` and `prev_hash` null (REQ-PRV-020, 085) |

A run's custody rows are its occurrences and the record_acquisition rows
it wrote (`by`), in groups: a row's group key is the version key of its
set or file (`{"set": ...}` when an occurrence has a set, else
`{"file": ...}`; for a record_acquisition row, its record's version key),
or `{"none": true}` for an occurrence with neither. A group's digest is
the SHA-256 of the canonical JSON of `{"occurrences": [sorted row
hashes], "record_acquisitions": [sorted row hashes]}`. The **acquisition
custody root** is the SHA-256 of the canonical JSON of `{"v": 1,
"acquisition": <row hash>, "groups": [[<group key>, <digest>], ...]}`,
the groups sorted by the canonical JSON of their keys; the **reparse
custody root** is the same with `"reparse"`. A later run that names an
acquisition in `acquisition` changes neither root.

Custody entries are appended in `BEGIN IMMEDIATE` transactions under the
writer lock, each reading the head before it writes its entries, so the
chain has one order whatever process writes it; an export appends all its
entries in one transaction (RFC-0009 REQ-SEC-259).

An export carries in full the started and outcome entries of every
acquisition and reparse in its custody list, and the `entry_hash` and
`prev_hash` of every other entry up to its anchor. For each of those runs
it also carries the full row lists of the groups of its own files and sets
and the digest of every other group, so `verify` recomputes each custody
root and checks that every carried row is in it, while an export of one
session never carries the rows of a library-wide run.

An export's own `export` entry is written in its custody sidecar:
`<export>.custody.json` beside each of its files or, for a session export,
the `data/` sidecar of RFC-0009 REQ-EXP-226, which also carries the entries
of its export set between the set anchor and its own entry. The entry
proves the export's place in the chain only when its `entry_hash` is
checked against the producer's library or an anchor recorded outside it.
Truncation of the newest entries is detectable only against an anchor
recorded outside the machine, which `verify --report` asks the reader to
keep.

### Record provenance fields

Computed by viewsesh: source, locator, byte offset, record hash, row hash and
its index in the session manifest, `seq`, kind, role, parsed instant, precision,
zone and time source, adapter and version, the run (ingest or reparse) that
wrote it, uninterpreted paths, observations. Asserted by the writer: natural
key, timestamp as written, harness version, and every catalogued field read from
the record, such as the model. Observed at acquisition: the first acquisition,
and the occurrences of the record's file or set. RFC-0001's provenance panel
shows this list.

### Field classes

Every key of every row form is listed in exactly one class; REQ-PRV-018's test
iterates this table. A hash over observed bytes counts as computed. One key's
class follows its value, as its cell says: `occurrence.reason` is observed when
it holds an OS error. The panel fields "first acquisition" and "occurrences" of
"Record provenance fields" are not row-form keys and keep the class that section
gives them. A reparse's observed keys are observed when it ran.

| Form | Computed by viewsesh | Asserted by the writer | Observed at acquisition | Asserted by the operator |
| ------ | ---------------------- | ------------------------ | ------------------------- | -------------------------- |
| `record` | `v`, `source`, `locator`, `seq`, `record`, `kind`, `role`, `ts_utc`, `ts_precision`, `ts_zone_source`, `ts_source`, `adapter`, `adapter_version`, `uninterpreted` | `natural_key`, `ts_raw`, `harness_version` | none | none |
| `occurrence` | `v`, `acquisition`, `file`, `set`, `outcome`, `reason` (observed when it holds an OS error), `hash_start`, `hash_copy`, `hash_end`, `attempts`, `flag`, `adapter`, `adapter_version` | none | `path`, `type`, `link_target`, `link_count`, `fs_type`, `size_start`, `size_end`, `mtime`, `ctime`, `btime`, `atime`, `owner`, `mode`, `os_file_id`, `os_volume_id`, `xattrs`, `placeholder` | none |
| `acquisition` | `v`, `started`, `method`, `tool_version`, `build_hash`, `runtime`, `sqlite`, `zlib`, `icu`, `tzdata` | none | `started_utc` (acquiring clock), `host`, `os`, `os_version`, `os_user`, `root`, `zone` | `custodian`, `credential_opt_in` |
| `reparse` | `v`, `started`, `adapter`, `adapter_version`, `tool_version`, `build_hash`, `runtime`, `sqlite`, `zlib`, `icu`, `tzdata` | none | `started_utc` (the reparsing clock), `host`, `os`, `os_version`, `os_user`, `zone` | none |
| `record_acquisition`, `observation`, `relation` | every key | none | none | none |

### Credential list

The list:

- `state.vscdb` (Cursor and VS Code) with its copies and members
  `state.vscdb.*` (such as `state.vscdb.backup`) and `state.vscdb-*` (such
  as `-wal` and `-shm`)
- `auth.json`, `credentials.json`, `secrets.json`, `.env`, `.env.*`,
  `*.pem`
- the SSH private keys `id_rsa`, `id_dsa`, `id_ecdsa` and `id_ed25519`
- `.gemini/config/config.json`, and the Gemini CLI token files
  `oauth_creds.json`, `mcp-oauth-tokens.json` and `a2a-oauth-tokens.json`
- paths an adapter marks secret (RFC-0003)

A name matches the file name case-insensitively, `*` matching any run of
characters. A path matches, segment by segment and case-insensitively, as a
suffix (`**/.gemini/config/config.json`): when its segments equal the last
segments of the entry's absolute path, the chosen root's own path included,
so a copy under `backup/` and a dropped `.gemini` folder both match.
Matching files are recorded with outcome "excluded: credential list (rule
`<id>`)" unless the operator opts in. A file that RFC-0003 REQ-ING-039 skips
(`.DS_Store`, `._*`) is recorded as skipped with reason `os-metadata` instead,
and remains unopened and unstored on opt-in (REQ-ING-040; D65ce-036,
D65ce-037).

The repository's agent settings deny coding agents reads of these files, in
the forms the [deny rules](../docs/engineering/credential-deny-rules.md)
list (RFC-0004 REQ-SEC-155, D7141-064). `state.vscdb` also holds Cursor IDE
chats ([7141-2](../docs/research/7141-2-cursor-db-cursor-agent-store.md)),
so RFC-0003 lists it as a credential-bearing transcript source. RFC-0003
also names the adapter that claims Antigravity `.pb` files (REQ-DED-009).

### Storage

Only the `Store` module, RFC-0012's `SearchIndex` module and the parse
process's reader of foreign SQLite (REQ-SEC-060) import `node:sqlite`.
`viewsesh.db` is one SQLite database in WAL mode behind the `Store` module:

```text
blob(sha256 PK, size, codec IN ('none','br'), data NULL)
blob_chunk(sha256 -> blob, n, data, PRIMARY KEY (sha256, n))
source_file(id, sha256 UNIQUE, size, format, line_based, line_count, bom)
source_set(id, set_hash UNIQUE)
source_set_member(set_id, role IN ('db','wal','shm','journal'), file_id)
source_line(file_id, line_no, byte_offset, line_sha256 -> blob,
            eol IN ('', '\n', '\r\n'))
acquisition(id, started UNIQUE, row_hash, form columns)
reparse(id, started UNIQUE, row_hash, form columns)
occurrence(id, acquisition_id, file_id NULL, set_id NULL, row_hash,
           form columns)
session(id, harness, native_id, UNIQUE (harness, native_id))
transcript(id, session_id, identity UNIQUE, parent_transcript_id)
version(id, transcript_id, file_id NULL UNIQUE, set_id NULL UNIQUE,
        CHECK ((file_id IS NULL) <> (set_id IS NULL)))
parse(id, version_id, adapter, adapter_version, run, limits, engine NULL,
      damaged, UNIQUE (version_id, adapter, adapter_version))
version_relation(id, row_hash, a, b, kind IN ('extends','divergent'),
                 first_diff)
record(id INTEGER PRIMARY KEY AUTOINCREMENT, row_hash, version_id,
       locator_kind, locator, record_sha256, seq, kind, role, natural_key,
       ts_raw, ts_utc, ts_precision, ts_zone_source, ts_source,
       harness_version, adapter, adapter_version, uninterpreted, meta,
       UNIQUE (version_id, locator, adapter, adapter_version))
record_acquisition(record_id, acquisition_id, by, row_hash)
observation(id, row_hash, kind, record_ids, file_ids, detail)
record_fts USING fts5(text, tool, harness, content='', contentless_delete=1,
                      detail=full, tokenize='unicode61 remove_diacritics 0')
custody_log(seq PK, entry_json, entry_hash)
```

- Triggers raise an error on `UPDATE` or `DELETE` of every table above
  except `record_fts` (REQ-STO-016).
- Retention boundaries stay strictly separate across three scopes: v0.1
  stored evidence in `viewsesh.db` (source bytes, records, custody rows, and
  custody entries) stays append-only (REQ-STO-016); product logs under
  `logs/` follow RFC-0013's 30-day and 128 MiB pruning exception (D7141-129,
  RFC-0013 REQ-LOG-020 to 024); and v0.2 authorized content deletion
  (D7141-114, #367) will be specified separately from both log pruning and
  v0.2 redaction overlays (#363), using monotonic `record.id` values and an
  ordered deletion log consumed by RFC-0012 REQ-SRC-228.
- Identities, native IDs, natural keys, record-read paths and `record.meta`
  values of 64 bytes or more are stored as their SHA-256 with a reference
  into the line (REQ-STO-014, 033). The index's shadow tables hold whole
  tokens, so a long token, a secret-like one included (D7141-043), is also
  present there; its tokens and positions can rebuild the text.
- A `parse` row is one adapter version's parse of one version; `run` is
  the `started` of the ingest or reparse that wrote it. Its limits,
  `engine` and damaged flag belong to the parse (REQ-PRV-059).
- Hand-over uses `VACUUM INTO` to one file (REQ-PRV-036); the live WAL
  database is not a single file.
- `record.id` is never reused, even after a v0.2 deletion, no migration
  changes it, and it rises with each commit under the one writer, so
  RFC-0012's high-water marks follow it. `record_fts`'s rowid is the
  record's `id`, and its columns hold the texts RFC-0012 REQ-SRC-007 and
  131 define.
- Write statements read their results as BigInt (REQ-STO-101). After a
  DELETE on a contentless-delete FTS5 table, `last_insert_rowid()` can
  exceed 2^53. Under Node 26.13.1, a later `run()` on that connection
  without BigInt reads then throws `RangeError` although its statement
  took effect, so a caller that rolls back on the error loses the work.
  Node 24.22.3 returns the value as a Number, exact in the case tested,
  and throws nothing (spike S8 of mission 7141-67,
  [section 5.2](../docs/research/7141-67-s8-background-indexing.md#52-nodesqlite-after-a-contentless-delete-fts5-delete)).

### Library files

The library is one directory (RFC-0001 REQ-STO-001, 003 and 054),
owner-only on macOS and Linux (REQ-SEC-061) and under the ACL it inherits
from its folder on Windows (REQ-SEC-094), named after the conventions of
[RFC-0008](0008-repository-build-release.md), "Naming conventions":

| Name | Holds |
| ------ | ------- |
| `viewsesh.db`, `viewsesh.db-wal`, `viewsesh.db-shm` | The database of "Storage", in WAL mode; `PRAGMA application_id` is `0x76736573` (ASCII `vses`), which marks a folder as a viewsesh library and is read only through SQLite (REQ-STO-029, 034, 049, REQ-SEC-067), and `PRAGMA user_version` is the schema version (REQ-STO-025) |
| `viewsesh.lock`, `viewsesh.lock-journal` | The writer lock ("One writer") and the journal SQLite keeps beside it |
| `index/search.db`, `index/search.db-wal`, `index/search.db-shm`; `index/search.lock`, `index/search.lock-journal` | RFC-0012's search index and its writer lock, which only its `SearchIndex` module opens (REQ-STO-102): derived data, rebuildable from `viewsesh.db`, in no root, hand-over or verification (RFC-0012 REQ-SRC-041, 196, D7141-116); `application_id` `0x76737263` (ASCII `vsrc`) |
| `index/CACHEDIR.TAG` | The Cache Directory Tagging file RFC-0012's `SearchIndex` module writes when it creates `index/`, so backups that honour it skip derived data (RFC-0013 REQ-SEC-518) |
| `work/<id>/` | One process's working copies (REQ-PRV-050), `<id>` 32 random hex characters, with an `owner.lock` (and its journal) that the process creates and locks, as it would the writer lock, at once after it creates the directory, and holds while it lives |
| `work/CACHEDIR.TAG` | The Cache Directory Tagging file, so backups that honour it skip working copies (RFC-0013 REQ-SEC-518) |
| `logs/` | Product logs (RFC-0001 REQ-SEC-020, 048, 049; RFC-0013, "Log files"): files named `viewsesh-<UTC date>-<process kind>-<pid>[-<n>].jsonl`, each written by one process; logs are not evidence; each file is capped at 16 MiB and the directory at 128 MiB, and files older than 30 days are deleted, each deletion logged (D7141-129; RFC-0013 REQ-LOG-015 to 025, 035, 037, 040, 041) |
| `.trackerignore` | An empty file that tells GNOME LocalSearch to skip the library (RFC-0013 REQ-SEC-519) |

- A new library is created under its own lock: the creator makes
  `viewsesh.lock` and takes the writer lock, checks again that no
  `viewsesh.db` exists, builds `viewsesh.db.new` with its `application_id`,
  its schema and `user_version` 1 in one transaction, closes it, renames it
  to `viewsesh.db`, reopens it in WAL mode and only then releases the lock;
  it makes no `logs/` or `work/` entry, `.trackerignore` or
  `work/CACHEDIR.TAG` before the rename, so a crash still leaves an
  interrupted creation. A second creator waits for the lock and then finds
  the library. A crash leaves no `viewsesh.db` or a whole one. A folder
  that holds only `viewsesh.lock`, its journal or a `viewsesh.db.new` is an
  interrupted creation, which the next creator completes from the start
  under the lock (REQ-SEC-067).
- The settings file that names the library's location is in the user-data
  directory, outside the library (RFC-0001, "Library location").
- When the library opens on macOS or Linux, REQ-SEC-068 checks the modes
  of REQ-SEC-061. On Windows nothing checks the inherited ACL; RFC-0013
  REQ-SEC-503 logs `library.acl-unchecked` in its place.
- SQLite's own temporary files (sort spills, transient indexes) go to a
  second `work/<id>/` of each process, under RFC-0013's cache role. The
  process's parent chooses its path (the CLI in packaged `--cli` mode
  chooses its own); the process creates and locks it as above and keeps
  it for its life, whichever library it has open (RFC-0013 REQ-SEC-506,
  REQ-PTH-031, 032, 035 to 037).

### One writer

- **The lock.** `viewsesh.lock` is a SQLite database in rollback-journal
  mode that holds no table. A process holds the writer lock while it holds
  an open `BEGIN EXCLUSIVE` transaction on it, taken with busy timeout 0;
  a working directory's `owner.lock` works the same way. The OS drops a
  process's file locks when the process ends, so a killed holder leaves no
  stale lock: after a SIGKILL (Windows `TerminateProcess`) another process
  took it within 7 ms on macOS and Linux and within 40 ms on Windows
  Server 2025, under Node and under Electron's Node in every pairing
  ([spike 7141-65](../docs/research/7141-65-writer-lock.md); not run on
  Windows 11 or on a machine under antivirus load). Windows documents
  that the release "depends upon available system resources"
  ([LockFileEx](https://learn.microsoft.com/en-us/windows/win32/api/fileapi/nf-fileapi-lockfileex)),
  and SQLite's Windows build tries a busy lock three times, sleeping 1 ms
  between tries, so a try there took up to about 30 ms on that runner
  before it reported the lock busy.
- **Only SQLite opens these files.** On POSIX, `close()` "will cancel all
  POSIX advisory locks on the same file" for the whole process
  ([SQLite](https://www.sqlite.org/howtocorrupt.html)), and spike 7141-65
  showed it on macOS and Linux: a holder that opened and closed
  `viewsesh.lock` with `fs` lost the lock without knowing. Windows ties a
  lock to its file handle, and there the holder kept it. On every OS only
  the `Store` module opens the database, the locks and their journals, and
  only RFC-0012's `SearchIndex` module opens the search index's files,
  each through SQLite (REQ-STO-029, 049, 102).
- **Writing jobs.** Each takes the lock for the span below (REQ-STO-020),
  and the app runs them one at a time (REQ-STO-022); RFC-0010 REQ-UPD-009
  cites this list. Taking the lock first runs, in order, the schema check
  (REQ-SEC-087), the duty of REQ-PRV-058 and the cleanup of REQ-SEC-091;
  a migration then follows "Schema versions".

  | Job | Holds the writer lock |
  | ----- | ----------------------- |
  | Ingest, reparse | From before its started entry until its outcome entry commits |
  | Migration, location change | For the whole job |
  | Hand-over | From before its `VACUUM INTO` until its entry commits, so the roots it logs are the file's |
  | Export ([RFC-0009](0009-session-exports.md)) | Only for the transaction that appends its entries; RFC-0009 REQ-SEC-259's checks of the head guard the rest |
  | Verification that logs to the library | Only for the transaction that appends its entry, which records the anchor it verified |
  | `process-exit` entry | For that entry's transaction |
  | Keyword-index merge (RFC-0012 REQ-SRC-294) | For each `merge` step's transaction |
  | Rebuild Keyword Index (RFC-0012 REQ-SRC-288) | For the whole job, one transaction |

  The two RFC-0012 jobs change only `record_fts`, which is in no content
  or custody root, and write no custody entry (RFC-0012 REQ-SRC-292, 298).

- **The app.** Its utility process takes the lock per writing job, not for
  its whole run, so the CLI can write while the app is idle. The main
  process never opens the library: when a utility process, renderer or
  export window exits unexpectedly, it saves the exit's details as a
  pending `process-exit` entry, a file under `pending/` in RFC-0013's data
  role (RFC-0001, "Components"), and starts a new utility process, which
  appends the pending entries before any other writing job and skips a
  file whose ID the log already holds (RFC-0001 REQ-SEC-013, 016, 034 to
  046). The queue of writing jobs lives in the main process, so a utility
  crash loses no queued job; after three unexpected exits within 60 s the
  app stops restarting the utility process and says so, and the pending
  files stay until a utility process appends them. One app instance per
  user-data directory (REQ-STO-023) is Electron's
  `requestSingleInstanceLock`, which `--cli` mode never calls
  (REQ-STO-039), so the packaged CLI runs while the app is open.
- **Readers.** Listing, showing, searching and paging run short read
  transactions on WAL snapshots, take no lock and keep their working
  copies in their own `work/` directory, which no cleanup deletes while
  they live (REQ-STO-024, 040, 041, REQ-PRV-050, REQ-SEC-091). One view's
  pages come from one snapshot: when `PRAGMA data_version` shows another
  process's commit, the view reloads, so it never mixes two states under
  one band root. Every connection to `viewsesh.db` sets a busy timeout of
  5 s; a `SQLITE_BUSY` after it fails the operation with its reason, never
  a silent retry. A WAL checkpoint, whoever runs it, changes no row.
  RFC-0012's search and index processes are such readers: they never take
  the writer lock, and only the index process writes, to
  `index/search.db`, under `index/search.lock`.
- **Exit codes.** The CLI adds 4 (the writer lock is busy; retry,
  REQ-STO-021), 5 (the library needs `--migrate`, REQ-STO-045), 6 (the
  library needs a newer viewsesh, REQ-STO-048) and 7 (`verify
  --expect-root` met an incomplete root, REQ-PRV-078) to RFC-0001's 0 to 3
  (REQ-CLI-004, 014, 015, 019).
- **Local disks only.** SQLite's documentation says "WAL does not work over
  a network filesystem" ([WAL](https://www.sqlite.org/wal.html), read
  2026-12-09), and the lock relies on local file locks, so viewsesh
  refuses a library on a network file system (D7141-132);
  [RFC-0013](0013-application-files-and-logging.md) specifies
  the check in "Location checks" (REQ-SEC-512 to 514). Node's
  `fs.statfs()` gives a usable type on Linux only, the `statfs(2)` magic
  number (ext4 `0xef53`); on macOS it gives a bare `f_type` number (APFS
  `0x1a`), and on Windows 0, for a local drive and a mapped SMB share
  alike; Windows' own `GetDriveType` reports that share as a network
  drive ([spike 7141-65](../docs/research/7141-65-writer-lock.md)).

### Adapter upgrades

An adapter's output changes only with its version (RFC-0003 REQ-ING-002,
041, superseding REQ-ING-021 under Df9cf-049). Adapter versions are
`MAJOR.MINOR.PATCH`, with an optional pre-release and no build metadata, and
a version's parses compare by the SemVer 2.0.0 precedence of their adapter's
versions (REQ-PRV-043). Per adapter, including before release, a change takes
a new adapter version if and only if identical input produces different stored
records (membership, order, locators, or fields), verified by comparing
independently reopened libraries (A1836). Parser-only updates that leave
stored records identical, such as `rawNumbers` representation (D65ce-076) or
last-member duplicate-key retention (D65ce-079), keep the existing adapter
version. A newer build's adapter preserves all stored records:

- **Historical collision chronology (#167, #193, #252):** PR #167 changed
  stored output in both `cursor-cli` (1.x and 2.x) and `antigravity` from
  four to five records and shifted two locators (from `1, 2` to `10, 20`)
  while leaving both adapters at `0.1.0` under the superseded pre-release
  rationale (D65ce-078, rationale superseded by Df9cf-049). PR #193 moved
  `cursor-cli` to `0.1.1` for its top-level timestamp fix while keeping
  `claude-code` at `0.1.0` (D65ce-077). Because two historical `0.1.0`
  behaviors exist for `cursor-cli` and `antigravity`, adapter version alone
  cannot identify which stored behavior an older `0.1.0` library received.
  Earlier parses remain preserved beside later parses (REQ-STO-028, 100),
  and reparse stays strictly user-controlled (`viewsesh reparse`,
  REQ-PRV-063). Under D8326-001 (#252), `antigravity` adopts corrective
  version `0.1.1`, `cursor-cli` stays at `0.1.1` until #233 and #234 land,
  and `viewsesh verify` reports ambiguous producer provenance for historical
  `0.1.0` parses of `cursor-cli` and `antigravity`; implementation and
  conformance proof remain tracked under #252 and #378.
- After an update, the app's library view and `viewsesh list` (on standard
  error) report the versions whose newest parse is older than the build's
  adapter, and viewsesh re-parses them only on the user's request: the
  app's re-parse action, or `viewsesh reparse [--harness <name>]`, which
  runs one reparse per harness (REQ-PRV-041, 063). Ingest of bytes already
  stored adds no parse (REQ-DED-001).
- A reparse runs like an ingest of stored bytes: its own started and outcome
  entries, the parse process and limits of REQ-SEC-055 to 060, 077, 081 to 086
  and 095, one transaction per version (REQ-PRV-065); a version it cannot parse
  within a version-level limit keeps its newest parse (REQ-PRV-046, 069). Each
  new record's `record_acquisition` row has the reparse as `by`, and as
  `acquisition` the one the older parse names for a record of the same version
  with the same record bytes, else the acquisition that first stored the
  version's file or set. So the record keeps its first acquisition, and every
  acquisition custody root stays as its outcome entry recorded it.
- Search returns only records of newest parses (REQ-PRV-043). An ingest or
  a reparse computes observations that span versions, such as `same-id`,
  against the newest parses of the other versions.
- The session root before reparse R is recomputed from stored rows: the
  versions whose first parse precedes R's started entry, each with its
  newest parse written before that entry, the relations between those
  versions, the observations of those parses' records and those versions'
  files, counted as "Content root" counts them, and `incomplete` only for
  acquisitions whose outcome entry precedes R. R's outcome entry records
  it and the root after, so a session root published before an update
  still verifies (REQ-PRV-045).
- `verify --session <selector>` takes `<harness>:<native session ID>` (the
  band shows both, RFC-0001 REQ-UI-003), a lookup prefix of a current
  session content root, or a session content root that a reparse outcome
  entry records as before it, which names that entry's session. A
  selector that matches no session, or several, exits 2.
- Not re-parsed in v0.1: a version with no parse ("not parsed: `<limit>`"
  included), and a version whose newest parse ran under limits other than
  the build's while its adapter version is the build's (Unresolved
  questions).
- A reparse never moves a version to another transcript (REQ-PRV-044), so
  relations stay those of the stored identities.
- `verify` re-derives only the parses whose adapter version the build
  carries; it checks every other parse by its hashes and roots and reports
  it as not re-derived (REQ-PRV-035, 081). No build carries old adapter
  versions.

### Schema versions

- The first release's schema is version 1; each release carries every
  migration step from version 1 to its own (REQ-STO-042).
- The `custody_log` table and the entry format are the same in every
  schema version, so a build can append entries to any library it can
  migrate. It checks a library of version k against the schema that steps
  1 to k build from an empty database (REQ-SEC-087), and it reads, for
  roots and custody, every schema version it can migrate, so it can log a
  migration's roots before and after, a hand-over's roots and an
  interrupted run's custody root; each is tested on a fixture library of
  each earlier version.
- An older library migrates only after the user confirms (REQ-STO-026), in
  this order: take the writer lock, which first runs the duties of "One
  writer"; make the hand-over if the user chose one; then run each step
  as a logged transaction that changes no row hash (REQ-PRV-037, 091). The
  app's dialog offers the hand-over; the CLI needs `--migrate`, so a script
  never migrates a library by surprise.
- A newer library is refused (REQ-STO-027, 046 to 048): a build cannot
  check a schema it does not know (REQ-SEC-087). An older release
  reinstalled after a migration cannot open the migrated library, and its
  release notes say so ([RFC-0010](0010-updates.md) REQ-UPD-018); the
  hand-over made before the migration keeps the older schema, so the older
  release can open it as a library (RFC-0001 REQ-UI-062, 068 to 074).

### SQLite limits

Foreign files and working copies open with `SQLITE_LIMIT_LENGTH` 268,435,456;
`SQL_LENGTH` 1,000,000; `COLUMN` 2,000; `EXPR_DEPTH` 100; `LIKE_PATTERN_LENGTH`
50,000; `VARIABLE_NUMBER` 999; `TRIGGER_DEPTH` 10; `ATTACHED` 0. A row SQLite
refuses under these limits becomes one `unparsed` record with a null record hash
and a `parse-limit` observation (REQ-PRV-093, 094); the version keeps its other
records.

`node:sqlite` has no progress handler or interrupt, and a long native step
never returns to JavaScript, so foreign SQLite runs in a parse process that
streams records to the store process; the store process counts rows, holds
the transaction and kills the parse process at the watchdog (REQ-SEC-060,
095). The parse process is an Electron `utilityProcess` in the app and in
the packaged `--cli` mode, where the RunAsNode fuse makes
`child_process.fork` throw, and a `child_process.fork` of the same entry
point when the CLI runs under plain Node (spike 7141-32).

- A watchdog kill is a limit outcome, not an unexpected exit: it writes no
  `process-exit` entry.
- A parse process exits when its IPC channel to the store process closes,
  so it never outlives a killed store process while that process's `work/`
  directory is cleaned.
- `sqlite-row` record bytes are hashed by streaming their canonical JSON,
  never built whole in memory.

### Time

Records keep the primary timestamp only; other times stay in the raw bytes.
Time source: `recorded` (a timestamp field of the record), `tag` (a time
written inside the content, such as a Cursor `<timestamp>` tag), `derived`
(computed from other records, with a method ID), or `none`. No zone is ever
assumed. Display zone and labelling belong to RFC-0001; exports print the
tzdata version.

### Derived values

Computed at read time from stored records, labelled derived, with a method
ID and a test (RFC-0001); split usage is REQ-PRV-038, with the per-record
values shown on demand.

### End-to-end synthetic source trace

A synthetic source moves through seven stages: acquisition (read-only walk,
start/copy/end hashing, and occurrence recording), deterministic adapter
mapping (bytes to records, locators, and observations), deduplication (line
and file content addressing plus version relations), custody (append-only
`custody_log` entry and grouped custody root), verification (offline rebuild
and root recomputation), display (newest-parse view with provenance band),
and export (self-contained bundle with custody sidecar). The eight cases
below fix the stored effect, recovery path, custody/log/user-visible
consequences, and evidence limits across that pipeline:

1. **Duplicate copy (REQ-DED-001, 006, 010):**
   - *Stored effect:* Adds zero lines, files, versions, or records; adds one
     `acquisition`, its `occurrence` rows, and custody entries while keeping
     first-acquisition attribution on existing records.
   - *Recovery path:* Re-verify against stored hashes; content roots remain
     unchanged.
   - *Custody, log, and user-visible:* Custody log appends `ingest-started`
     and `ingest-completed` with the new acquisition custody root; provenance
     band lists every occurrence; UI and CLI report zero newly stored records.
   - *Evidence limits:* Shows identical bytes at two observed paths and times;
     attests nothing about origin prior to ingest (REQ-PRV-027).
2. **Same-key different record (REQ-DED-003, 005, 012, REQ-STO-015, 018):**
   - *Stored effect:* Both distinct byte sequences become distinct stored
     files and versions, both records stay stored, a `same-id` observation
     names both places and the shared natural key, and `version_relation`
     records `divergent` at the first differing byte offset or locator.
   - *Recovery path:* Re-derive relations and observations from stored bytes
     during `verify` (REQ-PRV-035) and compare both versions side by side.
   - *Custody, log, and user-visible:* The `same-id` observation enters the
     session or library content root (REQ-PRV-075); the provenance band and
     verification report display it as a factual observation.
   - *Evidence limits:* Records byte divergence only, leaving cause and
     admissibility to human reviewers (D7141-038).
3. **Unreadable claimed data (REQ-DED-009, REQ-PRV-010, 014, 059, 060,
   REQ-SEC-057, 081):**
   - *Stored effect:* An OS-unreadable file records an `occurrence` with
     outcome `unreadable` and the OS error, storing zero bytes while ingest
     continues. A readable but undecodable claimed file (encrypted `.pb`,
     `.jsonl.zst`) stores its raw bytes under identity `preserved:<file hash>`
     with one `byte-range` record and a `preserved` observation. Corrupt lines
     in a readable JSONL file become `unparsed` records that mark that parse
     `damaged`, whereas parse-limit `unparsed` records leave `damaged` clear.
   - *Recovery path:* Re-acquire once OS permissions allow, or reparse from
     preserved bytes in a future release (such as v0.2 `.pb` decryption).
   - *Custody, log, and user-visible:* Occurrence errors and `preserved` or
     `parse-limit` observations appear in custody and manifest roots and in
     UI/CLI summaries without halting unaffected files.
   - *Evidence limits:* OS-unreadable files carry zero content hashes;
     preserved files attest only to exact acquired bytes, leaving decoded
     semantics unproved.
4. **Unopened OS metadata (`.DS_Store`, `._*`; RFC-0003 REQ-ING-039, 040;
   D65ce-036, D65ce-037):**
   - *Stored effect:* Matched ahead of the credential list and all claim
     rules; the file stays unopened, unhashed, and unstored even on credential
     opt-in, producing one `occurrence` with outcome `skipped`, reason
     `os-metadata`, and null file hash.
   - *Recovery path:* Inspect OS metadata externally if needed; directories
     named `._*` remain traversable.
   - *Custody, log, and user-visible:* Enters the acquisition's `{"none":
     true}` custody group and acquisition custody root; absent from content
     roots, session views, and exports.
   - *Evidence limits:* Records directory-entry presence only, with zero file
     content or hash evidence.
5. **Failed rebuild (REQ-PRV-007, 008, 052, 053, REQ-STO-013, 030, 031):**
   - *Stored effect:* When rebuilt bytes hash differently from bytes as read,
     ingest rolls back the file (and its entire SQLite source set when part of
     a set), leaving zero partial rows committed.
   - *Recovery path:* Diagnose the splitter, store, or storage fault and
     re-ingest from the untouched source tree.
   - *Custody, log, and user-visible:* The ingest outcome entry records the
     failure (REQ-PRV-053), the product log records the diagnostic error, and
     unaffected files or sets continue.
   - *Evidence limits:* Prevents corruptly split bytes from entering
     `viewsesh.db`, while leaving the failed source unstored until re-ingested.
6. **Foreign SQLite isolation (REQ-PRV-002, 006, 050, 051, REQ-SEC-059, 060,
   084 to 086, 095):**
   - *Stored effect:* Source `.db`, `-wal`, `-shm`, and `-journal` files are
     acquired as one source set, stored byte-for-byte, and rebuilt into a
     process-private `work/<id>/` copy; an isolated parse process holding no
     library handle runs `PRAGMA quick_check` and queries under SQLite limits.
     Failed `quick_check` keeps the set unparsed; row-budget overflow stores
     zero records (`not parsed: <limit>`); a 60 s watchdog SIGKILL rolls back
     the set and marks affected sessions `incomplete`.
   - *Recovery path:* Inspect preserved raw SQLite bytes offline; working
     copies delete after use or via stale `owner.lock` cleanup after 60 s
     (REQ-SEC-091).
   - *Custody, log, and user-visible:* A watchdog stop lists the set hash
     under `watchdog` in the ingest outcome entry (without a `process-exit`
     entry); `verify --expect-root` exits 7 on incomplete roots while other
     sets proceed.
   - *Evidence limits:* SQLite queries read live rows only; freelist pages,
     deleted rows, and superseded WAL frames remain in stored bytes without
     records.
7. **Symlink controls (REQ-SEC-050, 051, 063, 069, 070, 072, 073):**
   - *Stored effect:* Ingest opens files without following links and skips
     symlinks and out-of-root targets, recording each as an `occurrence` with
     `type: symlink`, `link_target` text, and outcome `outside root, not
     followed` where applicable; handle device/inode mismatch aborts read with
     `changed during read`.
   - *Recovery path:* Ingest the target directory explicitly as its own chosen
     root when its files belong in scope.
   - *Custody, log, and user-visible:* Symlink occurrences enter the
     acquisition custody root; zero target bytes enter the store, views, or
     exports.
   - *Evidence limits:* Records link target text as observed at acquisition
     only; target existence and bytes at that time stay unverified.
8. **Record-derived timestamps (REQ-PRV-019, 062; RFC-0003 REQ-ING-010,
   030):**
   - *Stored effect:* Primary timestamps come strictly from the record's own
     bytes, keeping `ts_raw`, `ts_precision`, `ts_zone_source`, and
     `ts_source`; timestamps without a written zone store `ts_utc` as null.
   - *Recovery path:* Display and exports show `ts_raw` with explicit
     precision, zone labels, and `tzdata` version while OS file times remain
     separate on `occurrence`.
   - *Custody, log, and user-visible:* The provenance band and exports
     distinguish `ts_raw` (asserted by writer) from `ts_utc` (computed by
     viewsesh) and OS times (observed at acquisition).
   - *Evidence limits:* Record timestamps reflect the writer's clock at write
     time rather than an independently trusted clock.

### Trusted timestamp interface (v0.2)

Issue #362 (D7141-011) defers RFC 3161 trusted timestamps to a v0.2 RFC. This
interface reserves the boundary so Phase 6 can specify the feature without
altering v0.1 manifests or custody chains:

- **Timestamped object:** The SHA-256 digest of a session, export, or library
  content root paired with its custody anchor (`<seq>:<entry_hash>`), keeping
  existing v1 manifest canonical JSON unchanged.
- **Trust evidence attachment:** An offline RFC 3161 timestamp response
  (`.tsr`) and its certificate chain stored beside the manifest or export
  custody sidecar, naming the exact content root and anchor it covers.
- **Verification and failure behavior:** Offline verification validates the
  token signature, message imprint, and certificate chain against a
  user-supplied trust anchor; any missing, malformed, expired, or mismatched
  token fails verification closed with an explicit reason.
- **Offline boundary:** Existing v0.1 manifests and custody chains stay
  verifiable offline without change. Submitting digests to a network Time
  Stamping Authority lies outside v0.1's offline boundary and requires a
  separate commander decision before any network permission is added
  (D7141-024, D7141-061).

## Alternatives

- A wall-clock limit on ingest statements as a budget: rejected; a slower
  machine got fewer records and a different content root (review round 3).
  The watchdog is kept only as a fail-closed stop that marks the content
  incomplete (review round 5).
- A VM-step budget: rejected; `node:sqlite` has no progress handler, and the
  step count changes with the SQLite version (review round 4).
- Page-level checks of rendered PDF and HTML exports in v0.1: moved to
  RFC-0006; they need a defined page-text method and a hostile-PDF parser
  (review round 4).
- One root over content and custody: rejected; any later ingest or export
  changed it (review round 2).
- Full RFC 8785 with source strings as text: rejected; lone surrogates
  cannot be canonicalized and Python's output differs for decimals.
- One row per natural key: rejected; a tampered copy that keeps a record ID
  could not be stored or shown.
- Version state per row: rejected; the result would depend on ingest order.
- One copy of each distinct file, without line dedup: rejected; storing
  lines keeps every distinct copy rebuildable in 2.16 GB for the corpus
  (7141-1), and whole-file storage of every distinct copy was not measured.
- JSON or HTML files as the store: rejected; SQLite is faster for small
  blobs and has full-text search (7141-4 section 5.1).
- BLAKE3: rejected for now; not in `node:crypto`.
- Replacing a version's records when its adapter changes: rejected; it
  deletes stored rows (REQ-STO-016), and a content root published before
  the update could no longer be re-derived.
- Re-parsing automatically after an update: rejected; what a matter's
  screenshots and exports show would change without the user's knowledge.
- One writer lock for the app's whole run: rejected; the CLI could never
  write while the app is open.
- An export holding the writer lock from its anchor to its commit:
  rejected; a long export would block every ingest, and RFC-0009
  REQ-SEC-259's checks of the head already guard it.
- One working-copy directory for every process: rejected; a process that
  took the lock would delete working copies another process still reads
  (design review dcbb-1).
- Opening a newer library read-only: rejected for v0.1; a build cannot
  check a schema it does not know (REQ-SEC-087).
- The Perl line-hash recipe of v1.6: replaced; D7141-058 allows no
  language but TypeScript and standard-library Python, and it gave a
  file holding only a BOM one empty line.

## Security and privacy

Sources are opened read-only, without following links, and SQLite sources
only as working copies built from stored bytes. Foreign SQLite files,
harness stores, working copies and libraries given to `verify` alike are
hostile (REQ-SEC-059, 065, 084 to 088). Unclaimed files are never opened,
and credential-list files only on opt-in (REQ-PRV-033, 054). Exports carry
only the exported records and the custody data they need, but that custody
data names, for each acquisition, the host, OS user, chosen root and
custodian, and the paths and metadata of its files (REQ-PRV-030). `verify`
never writes beside its target. Secrets are reported, never removed, and
long ones also sit in the search index (D7141-043). The library is
owner-only on macOS and Linux (REQ-SEC-061), keeps its folder's inherited
ACL on Windows (REQ-SEC-094), and is not encrypted (D7141-028). One
process writes at a time (REQ-STO-020, 035), so two writers cannot fork
the custody chain or delete each other's working copies; neither a newer
adapter nor a migration changes a stored row's hash (REQ-STO-100,
REQ-PRV-091). Coding agents are denied reads of the credential list
(RFC-0004 REQ-SEC-155).

## Test plan

| Layer | Proves |
| ------- | -------- |
| Conformance: a static synthetic tree (files, a WAL-only SQLite set, directories) has the same hashes, sizes, mtimes, entries and directory mtimes after ingest; a spy asserts no source path reaches `node:sqlite` | REQ-PRV-001, 002, 006 |
| Unit with an injectable reader: append during copy, in-place edit, truncation, a `-wal` that grows while `-shm` is touched; expected attempts, flags, sizes and hashes for each | REQ-PRV-003 to 005, 032, 047 to 049, REQ-SEC-054 |
| Unit: a faulty splitter (drops a lone CR) makes ingest roll back the file; a faulty store write of one member of a WAL set (its rebuild hashes differently) rolls back the whole set | REQ-PRV-007, 008, 052, 053 |
| Unit on the three-OS matrix: a 3-file fixture with distinct mtimes gives three occurrence rows with exact ns times; owner, mode, file and volume IDs and extended attributes (a quarantine attribute on macOS) filled or null as each OS allows; each key filled or absent as its form says | REQ-PRV-009, 018, 034 |
| Property: every key of every row form appears in exactly one class of Design, "Field classes"; the provenance panel shows each field with that class | REQ-PRV-018 |
| Fixture tree, made at run time in a temporary directory, with an unknown file, an unreadable file, a credential file of each name and pattern of "Credential list" (`State.vscdb-wal`, `state.vscdb.backup`, `.env.local` and `oauth_creds.json` among them), a symlink out of root, a loop, a FIFO and a nested library; a spy asserts no credential or unclaimed path is opened; opt-in stores the credential file | REQ-PRV-010, 011, 033, 054, 055, REQ-SEC-050 to 053, 069 to 071, 076 |
| Unit: a fixture with a known number of fake tokens per pattern gives exactly those counts, per file and pattern-list version, in the ingest report and the outcome custody entry, and never prints a token; a second ingest of the same bytes counts nothing new; the ingest commits without waiting for input | REQ-PRV-012, 056, 057 |
| Kill the ingest after set 1 commits and at other injected points, reopen: no partial set, a started and interrupted pair, and set 1's custody row hashes equal those recomputed from the committed rows | REQ-STO-013, 030, 031, REQ-PRV-031, 058, REQ-DED-006 |
| Property: generated bytes (CRLF, lone CR, BOM, invalid UTF-8, no final newline, empty file, 3 MB lines) round-trip; vectors give the expected lines, offsets and hashes; a 1.5 GiB line and a 1.5 GiB non-line file round-trip | REQ-STO-010, 011, 017, 032, REQ-PRV-013, 015 |
| Unit under Node 24 and 26, in a test build: after DELETEs on `record_fts` that leave `last_insert_rowid()` above 2^53 (asserted; spike S8 needed two), a later UPDATE, DELETE and INSERT through the `Store` module on the same connection run without error, return BigInt results and take effect; a lint finds no write statement prepared without `setReadBigInts(true)` | REQ-STO-101 |
| Unit: FTS reads return NULL; a 128-byte sentinel placed as a value, a key name, a catalogued field, an identity, a natural key, a record-read path and a `record.meta` value appears in no table but `blob`, `blob_chunk` and the index's shadow tables | REQ-STO-012, 014, 033, REQ-PRV-016, 061 |
| Property over stored files in any ingest order: the same files, versions, relations (golden sets for grown copies, divergent copies, a three-way branch, a WAL that grows between two acquisitions, two chats with identical db files) and roots; the empty file and a sidecar get no version and are in `unassigned_files` | REQ-STO-015, 018, REQ-DED-001 to 004, 008, 010, 011 |
| A synthetic `.pb` claimed by a test adapter: identity, one byte-range record, observation | REQ-DED-009 |
| Unit: `UPDATE` and `DELETE` on each protected table fail | REQ-STO-016 |
| Property: same-ID different-bytes pairs in every order are both kept and observed; a grown copy from a second custodian keeps its first acquisition | REQ-DED-005, 006, 012 |
| Tampered fixtures against their originals, each worded as an observation, never as a conclusion: a record edited but keeping its `uuid` gives a `same-id` observation; two records swapped make the versions divergent at the first differing offset; a parent link pointing nowhere is a derived value (RFC-0003 REQ-ING-033) | REQ-DED-003, 005, 012 |
| `cc-broken-record.jsonl`, `cc-truncated-tail.jsonl` and a file with an empty middle line: records = lines, unparsed records shown, file damaged; a file whose only bad line is over the parse limit: that record `unparsed`, file not damaged | REQ-PRV-013, 014, 059, 060 |
| Conformance per adapter: every research-catalog path is in the adapter catalog | REQ-PRV-017, REQ-DED-007 |
| Property: generated timestamps keep text, precision, zone source and time source; `cc-split-usage.jsonl` gives its expected total | REQ-PRV-019, 038, 062 |
| Unit: edited, deleted, reordered and inserted entries and rows, a deleted observation, a flipped relation, a cleared damaged flag and a deleted version are each reported; an acquisition field and an occurrence mtime changed with every row hash and root recomputed fail `--expect-log-head` with the acquisition's seq; `--expect-*` behave as specified; each event of the chain table verifies | REQ-PRV-020, 021, 024, 035, 039, 070, 082 to 084 |
| Property: the same SQLite fixture ingested with a slow and a loaded runner and on a second store gives equal content roots and a clean verify; a table past the row budget leaves its version with no records; a 1,000-line transcript whose line 500 is 4 MiB + 1 byte gives 1,000 records, one `unparsed`; changing a limit changes the version's `limits` and the root; the same JSONL fixture ingested by the CLI under Node and by the app under Electron gives equal roots; a SQLite set's version names its engine, and a grown copy ingested later under another runtime keeps the first version's engine; ingesting an unrelated session that reuses a record ID leaves an earlier session's content root and anchor unchanged | REQ-PRV-022, 040, 071 to 075, 092 |
| A fixture whose adapter statement is a recursive CTE that never yields a row, with an injected 1 s watchdog: the parse process is gone within 2 s, the set stores nothing, the next set in the same ingest is stored, the outcome lists the set under `watchdog`, the session content is `incomplete`, `verify --expect-root` exits 7, no `process-exit` entry is written, and a spy shows the parse process never opened the library | REQ-SEC-060, 095, REQ-PRV-040, 076 to 078 |
| Entry cap injected at 10: a tree of 11 entries stores nothing and ends `ingest-failed` with the cap and count; a tree of 10 ingests fully | REQ-SEC-078 to 080 |
| Verify a single-file hand-over and an export in writable directories with no library: the target, its directory's listing, sizes and mtimes are unchanged; a planted `--log` symlink is refused and its target untouched; with a library present the `verify` entry lands there and chains, and in a `--log` file or on standard output it is the same JSON with `seq` and `prev_hash` null; each entry holds the result, the target's kind and file hashes, its content root and custody anchor; self-verification logs as specified | REQ-PRV-020, 023, 025, 079, 085 to 087 |
| Golden files: report text and the scope statement | REQ-PRV-026, 027, 088 |
| `cc-api-log.jsonl` and `cc-api-log-tampered.jsonl` (string-content rule included) | REQ-PRV-028 |
| An independent Python script over committed vectors, grouped custody roots included (an acquisition with two occurrences of one file, one record_acquisition and a `{"none": true}` group; one with none; a reparse whose row's `by` differs from its `acquisition`), and an unparsed `sqlite-row` and `sqlite-kv` record; the line-hash recipe on the three-OS matrix | REQ-PRV-029 |
| Verify a golden export of records 10 to 20 (a divergent sibling, a cross-range observation, an acquisition that also found unexported files) on a machine with no library against golden entry lists and content JSON, with a clean result; edit one acquisition field and verify names that row | REQ-PRV-030, 039, 070 |
| Hand-over and migration fixtures: logged entries and unchanged row hashes; `handover` prints the file's path and a SHA-256 equal to the logged hash | REQ-PRV-036, 037, 089 to 091 |
| A golden export set of two sessions (RFC-0009): each session export's anchor is the set anchor; each `export` entry lists its files with names, its format, its session content roots and `permissions`; the `export-batch` entry names both entries, the index and the zip; each verifies with no library | REQ-PRV-020, 030 |
| Unit with a test adapter at versions 1.0.0 and 1.1.0: after the build's adapter moves to 1.1.0, the app and `list` report the count and re-parse only on request (not at startup, after an update or in an ingest), and a version with no parse is not counted; the 1.0.0 records and rows remain; every acquisition custody root is unchanged; the reparse's entries, row and custody root verify, and its rows' `acquisition` values equal the 1.0.0 rows'; the view, search (one hit per line), `list`, `show`, exports and roots use 1.1.0; a session ingested at 1.0.0 and re-parsed to 1.1.0 has the content root of the same bytes ingested at 1.1.0 under the same limits; `verify --session` with the 1.0.0 session root passes, naming the reparse; a version whose identity changes, and one past the row budget, keep their old parse and are listed in the outcome entry; a kill mid-reparse leaves a started and interrupted pair; verify reports the 1.0.0 parses as not re-derived | REQ-STO-028, 100, REQ-DED-006, REQ-PRV-022, 035, 039, 041 to 046, 063 to 071, 081 |
| Unit on three OSes: a new library holds exactly the files of "Library files", with their modes on macOS and Linux, `index/` excepted until RFC-0012's index process first runs; its `application_id` and `user_version` read back through SQLite; a creation killed before the rename leaves only `viewsesh.lock`, its journal and `viewsesh.db.new`, and the next creation completes it; a folder whose `viewsesh.db` has another `application_id` is refused as foreign | REQ-STO-019, 034, REQ-SEC-067 |
| Lint and spy: no module but the `Store` module opens `viewsesh.db`, its `-wal` and `-shm`, `viewsesh.lock` or an `owner.lock`, no module but `SearchIndex` opens `index/search.db`, its `-wal` and `-shm` or `index/search.lock`, and each opens them only through SQLite; `verify` of the running library hashes a `VACUUM INTO` snapshot in its own `work/` directory and never opens `viewsesh.db` with `fs` | REQ-STO-029, 049, 102, REQ-PRV-080 |
| Integration on three OSes (spike 7141-65 ran the lock's cases on each before acceptance), with two processes on one library (the CLI under Node and in packaged `--cli` mode beside the app's utility process, and two CLIs): a write command, or any command given `--migrate`, while the lock is held exits 4 and leaves `viewsesh.db` unchanged, and with `--wait` waits; the app queues its jobs and shows them waiting; a holder killed (SIGKILL; Windows `TerminateProcess`) frees the lock within 10 s, and the next holder appends `ingest-interrupted` and deletes only the `work/` directories whose owner lock it can take; a reader keeps its working copy while another process takes the lock, and a `work/` directory whose `owner.lock` is less than 60 s old, its lock not yet taken, survives the cleanup; two processes creating one library at once leave one library; a holder that opens and closes `viewsesh.lock` with `fs` loses the lock on macOS and Linux and keeps it on Windows; reads during a long ingest return committed states without waiting for its transactions; an ingest during a hand-over waits, and the hand-over entry's roots equal those recomputed from its file; an export commits while the app is idle; entries written by both processes form one chain | REQ-STO-020 to 022, 024, 035 to 038, 040, 041, REQ-PRV-050, 051, 058, REQ-SEC-091 |
| E2E: outside `--cli` mode a second app launch brings the first window to the front and exits, and the library was opened once; with the app open, the packaged launcher's `ingest` takes the writer lock and runs | REQ-STO-023, 039 |
| Fixture libraries of each earlier schema version: each migrates step by step only after confirmation (the dialog; `--migrate`), in the order of "Schema versions", every step logged and every row hash unchanged; a failed step rolls back; without confirmation `viewsesh.db` is unchanged and the CLI exits 5; a library of a higher version is refused, naming both versions, with `viewsesh.db` unchanged, and the CLI exits 6 | REQ-STO-025 to 027, 042 to 048, REQ-PRV-037, 091, REQ-SEC-065 |
| Injectable file system: an entry swapped for a symlink or FIFO between check and open; mocked placeholder attributes on each OS; a 2-link file | REQ-SEC-063, 064, 072 to 075 |
| Generated bombs (a 1 GiB line with no newline; a line just under the parse limit of `{},` repeated; nesting 100,000; a Brotli bomb; a declared size of 1 KiB over 1 GiB of data; a store.db whose one blob holds 4 MiB - 1 and 64 MiB of `{},`; a protobuf blob of 10,000,000 empty fields; a 200 MiB blob column; a row over `SQLITE_LIMIT_LENGTH`): each finishes under 512 MiB peak memory with its observation, keeps the version's other records, and gives the record hash its locator defines, but the row over `SQLITE_LIMIT_LENGTH` gives one `unparsed` record with a null record hash; prototype and duplicate keys | REQ-SEC-055 to 058, 066, 077, 081 to 083, REQ-PRV-093, 094 |
| Malformed, oversized and slow-query SQLite fixtures; connection options, limits, the row budget and the watchdog asserted; a search stopped at its 2 s bound reports itself incomplete and writes nothing to the store; a library with one extra trigger is refused, the app's own library reopens | REQ-SEC-059, 060, 065, 084 to 088, 095 to 098 |
| Modes on macOS and Linux (0700 and 0600, `node:sqlite`'s own files included); on Windows, every entry's ACEs read inherited (`Get-Acl`) and no ACL call is made | REQ-SEC-061, 094 |
| On three OSes: a non-empty foreign folder chosen as the library is refused and keeps its entries, modes and times; on macOS and Linux, a library with one file at a wider mode is reported and left as found; working copies left by a killed process are deleted when the writer lock is next taken and each deletion is logged | REQ-SEC-067, 068, 089 to 092 |
| Non-UTF-8 Linux names and lone-surrogate Windows names round-trip; export paths never come from stored paths; two rowids differing only above bit 53 give two records | REQ-SEC-062, 093, REQ-PRV-013 |
| Corpus tier over a pinned, gitignored list of the archive's paths and SHA-256s (2026-12-08): exact distinct-line count and uncompressed distinct-line bytes over the list; every source round-trips; a second ingest adds 0 lines, files, versions and records and 1 acquisition; the count of `same-id` observations is reported, so each adapter can list the benign causes it measures | REQ-STO-011, REQ-DED-001, 010 |

Delivery credit and open proof gaps: issue #209 (PRs #165, #167, #169,
and #193) delivered the initial ingest conformance runner, macOS metadata
skip examples, and property checks. Open proof gaps remain tracked by
owner: issue #230 (macOS metadata precedence documentation and cross-OS
filename checks), issue #231 (four shared identity readings and committed
CR-only fixture), issue #233 (unified escaped field-path grammar for
`rawNumbers` and `uninterpretedPaths`), issue #234 (`WITHOUT ROWID` locator
position, shadowed-rowid columns, and generator edge cases), issue #252
(implementing and proving D8326-001's `antigravity` `0.1.1` bump and
`verify` reporting of ambiguous `0.1.0` producer provenance), and
issue #378 (remaining adapter conformance, cross-OS/runtime reopened-library
verification under A1836, and `F-PRV-041` upgrade proof).

## Unresolved questions

- Should a build re-parse versions it could not parse before (no parse,
  or "not parsed: `<limit>`"), and versions parsed under other limits by
  its own adapter version? Suggested answer: not in v0.1, which keeps
  `UNIQUE (version, adapter, adapter_version)`; v0.2 counts both kinds and
  re-parses them on request, with the limits in the parse key.
- Should a reparse also re-route files a newer router would claim, or
  give to another adapter? Suggested answer: not in v0.1; a reparse keeps
  each version's adapter and reports the count of unassigned files the
  build's router would claim; re-routing is a v0.2 change.
- Show an older parse in the view? Suggested answer: not in v0.1;
  `verify` proves an older root (REQ-PRV-045), and a v0.2 parse picker
  shows its records.
- A change to an adapter's identity rule, such as v0.2's decryption of
  `.pb` files (D7141-025), which turns a `preserved:` identity into a real
  one? Suggested answer: it needs its own change to this RFC, saying how
  versions move between transcripts; until then REQ-PRV-044 keeps the
  stored identity.
- Page-level checks of rendered exports (a page's text against its data,
  missing or reordered pages)? Suggested answer: RFC-0006, with a defined
  page-text method, a sandboxed extractor and its tool evaluation; v0.1
  footers tie each page to the export data, and its scope statement says
  rendered pages are not verified.
- Per-line Brotli or packed groups? Suggested answer: per line in v0.1;
  packing only if users report size problems.
- Matters and legal holds in v0.1? Suggested answer: no; `custodian` now,
  matters and holds in a v0.2 RFC (7141-10 F16).
- Parse-limit defaults (4 MiB line, 1,000,000 values, nesting 256)?
  Suggested answer: keep them; the corpus maximum is 2.1 MB per line, and
  design review round 3 measured 206 MiB peak memory for a 4 MiB line of
  the widest JSON.
- Which record of a split Claude Code response holds its final usage
  (7141-1 question 8)? Suggested answer: `usage-last-of-group` until the
  corpus tier settles it; another method gets a new method ID and a new
  requirement that supersedes REQ-PRV-038.
- v0.2 content deletion (#367, D7141-114)? Suggested answer: its own change
  to this RFC, strictly separate from v0.1 append-only evidence
  (REQ-STO-016), RFC-0013 30-day product-log pruning (D7141-129), and v0.2
  redaction overlays (#363), defining custody events, an ordered log of
  deleted monotonic `record.id` values that RFC-0012 REQ-SRC-228 reads, and
  `secure_delete` or a vacuum for `viewsesh.db`.
- `WITHOUT ROWID` locator position and shadowed-rowid columns (#234)?
  Suggested answer: define the `sqlite-row` locator position for true
  `WITHOUT ROWID` tables and handle rowid tables whose columns shadow
  `rowid`, `_rowid_`, and `oid` in the parse worker, bumping affected adapter
  versions under RFC-0003 REQ-ING-041 if stored records change.
- Which process opens the foreign SQLite of a `verify` target (another
  library, a hand-over, an export's working copy), and should "Storage"
  list it among the importers of `node:sqlite`? Suggested answer: the parse
  process of REQ-SEC-060, extended to `verify` by a new requirement in a
  later change to this RFC; "Storage" then lists it.
