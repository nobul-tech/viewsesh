# RFC-0002 Version history: Data model, provenance and dedup

- Supplement to: [RFC-0002](../../../rfcs/0002-data-model-provenance-dedup.md)
- Normative status: Non-normative reference (requirements live exclusively in
  RFC-0002)

## Versions

Entries from 2026-12-08 unless dated; v1.1 to v1.6 record design review rounds
by mission 7141-19.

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
  [RFC-0013](../../../rfcs/0013-application-files-and-logging.md), "Changes
  other documents need" (D7141-129, 133, 135): "Library files" names log files
  `.jsonl` with RFC-0013's caps and 30-day retention, adds `.trackerignore` and
  `work/CACHEDIR.TAG`, written after the rename that completes a creation, and
  `index/CACHEDIR.TAG`, which RFC-0012's `SearchIndex` module writes, and places
  SQLite's own temporary files in each process's `work/<id>/` under RFC-0013's
  cache role; REQ-PRV-050's no-library working copies move from the OS temporary
  directory to the cache role; REQ-SEC-061 keeps 0700 and 0600 on macOS and
  Linux, new REQ-SEC-094 holds the inherited ACL on Windows, and REQ-SEC-068
  checks macOS and Linux only; their test rows follow. "Local disks only" and
  the network file system question stay as v1.13 (pull request 33) left them.
  Doc review fef5-12: this entry places `index/CACHEDIR.TAG` with its writer;
  "Library files" calls the library owner-only on macOS and Linux, as
  REQ-SEC-061 now reads, and its SQLite bullet is split and says the packaged
  `--cli` mode chooses its own `work/<id>/`. Conformance review fef5-11:
  REQ-SEC-061's Windows clause becomes REQ-SEC-094, so each holds one
  obligation; REQ-SEC-068's note on Windows moves to "Library files";
  REQ-PRV-050 and "Security and privacy" no longer call the library owner-only
  on Windows; "One writer" places `pending/` in RFC-0013's data role, as
  RFC-0001 does. Doc review 2cd1-6: "The app" and "Security and privacy"
  refilled. Conformance re-review 2cd1-4 (N1): REQ-STO-045 and 048 exempt
  `viewsesh diagnostics` from exits 5 and 6 (RFC-0013 REQ-CLI-111), as RFC-0001
  REQ-CLI-016 and 017 do.
- v1.13 (2026-12-09, mission 7141-75-spike-amendments): the results of
  [spike 7141-65](../../research/7141-65-writer-lock.md) on the writer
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
  [RFC-0012](../../../rfcs/0012-search.md) (search), its "Changes other
  documents need". Storage: `record.id` is `INTEGER PRIMARY KEY AUTOINCREMENT`,
  never reused and rising with each commit; `record_fts` gains the `tool` and
  `harness` columns, and its rowid is the record's `id`. "Library files" names
  `index/search.db` and `index/search.lock`, derived and in no root (D7141-116).
  REQ-STO-029 and 049 add RFC-0012's `SearchIndex` module; REQ-STO-021 and 036
  add `index --rebuild-keyword-index`. "One writer" names the search and index
  processes as readers and adds two writing jobs, the keyword-index merge and
  Rebuild Keyword Index. "Unresolved questions" adds v0.2 content deletion. This
  RFC is Proposed, so the changed requirements keep their IDs. REQ-PRV-061 is
  unchanged; RFC-0012 REQ-SRC-105 meets it. The REQ-STO-019 test row excepts
  `index/` until the index process first runs. Doc review 2e00-19 wrapped the
  two changed schema lines at 80 columns. Its author items: "One writer" and the
  "Lint and spy" test row have only RFC-0012's `SearchIndex` module open the
  search index's files, through SQLite.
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
  is cleaned only once its `owner.lock` exists, is 60 s old and is free; verify
  of the running library hashes a `VACUUM INTO` snapshot; a library is created
  under the writer lock; one order for the duties of taking the lock, and builds
  read every schema they can migrate; the `verify --session` selector; exit 7
  for an incomplete root; what a reparse does not re-parse, cross-version
  observations, the job queue, parse processes that outlive their store process,
  logs and checkpoints. Round 3 passed; its five minor points are applied, and
  doc review dcbb-6 made the wording fixes.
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
- v1.6: round-2 minor findings m21 and m31
  ([triage plan](../../plans/completed/rfc-v1.6-minor-findings.md)): occurrences
  record owner, mode, file and volume IDs and extended attributes; empty lines
  are unparsed; a parse limit does not mark a file damaged; a failed rebuild
  rolls back the whole set. The v1 row forms gain keys only while this RFC is
  Proposed and are frozen from acceptance on. Then m24, m35 and m28: one class
  for every row-form key; a non-empty foreign folder is never taken as the
  library; permissions are checked, never changed recursively; leftover working
  copies are deleted and logged. Then m23, m25, m26, m32, m33, m34 and m36: long
  `record.meta` values stored as hashes; a corpus count of `same-id`
  observations; more credential names and how they match; what the secret report
  counts; a tampered-fixture row; the dedup alternative restated; the custody
  `utc` format. Then what an export's custody data names, in "Security and
  privacy"; the parse process in packaged `--cli` mode is a `utilityProcess`
  (spike 7141-32).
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
