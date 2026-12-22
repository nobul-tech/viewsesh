# RFC-0013 Test plan: Application files and logging

- Supplement to: [RFC-0013](../../../rfcs/0013-application-files-and-logging.md)
- Normative status: Non-normative reference (requirements live exclusively in
  RFC-0013)

Source ID `(S23)` resolves to
[RFC-0013, Sources](../../../rfcs/0013-application-files-and-logging.md#sources).

## TC-0013-01

Verification matrix for RFC-0013 (`REQ-PTH-*`, `REQ-LOG-*`, `REQ-CLI-100`–`113`,
`REQ-SEC-500`–`537`).

| Layer | Proves |
| --- | --- |
| Unit in the Linux pull-request job, table-driven over generated environments (each XDG variable and `LOCALAPPDATA` unset, empty, relative and absolute; home directories with spaces and non-ASCII names) for all three platforms and both flavours: each role's path; the same inputs give the same output; no read of any other state (a spy on `process.env`, `os` and `fs`) | REQ-PTH-002 to 006 |
| Property over generated inputs: names below the roles and in the library match the pattern, update files and the two marker names aside, and are the same on every platform | REQ-PTH-018, 019 |
| Property over generated platforms, environments, home directories and flavours: the CLI's entry and the main process's startup module resolve equal tables; a spy shows no `app.getPath` call and `process.env` and `os.homedir()` read only in `paths/inputs.ts` | REQ-PTH-007, 008 |
| File-tree probe on each OS (RFC-0008, "CI workflows", the `file-tree` job in `platforms.yml`), with the packaged app and fresh `HOME`, `USERPROFILE`, `LOCALAPPDATA`, `APPDATA`, `XDG_*` and temporary variables: start the app, open and close a window, crash a renderer, quit; run the CLI's `ingest`, `verify`, `export` and `diagnostics`; then every created path is in the "Locations" tables, is a role's missing ancestor (`%LOCALAPPDATA%\nobul` on Windows) or is in "Files other components write"; `userData` and `sessionData` are set before `ready`; on macOS and Linux directories read 0700 and files 0600, other components' files aside; on Windows every ACE reads inherited (`Get-Acl`); nothing is in Squirrel's directory or the OS temporary directory; on macOS `mdimport -t` finds no importer for any viewsesh file under the library or the roles (Chromium's LevelDB `*.log` files aside) | REQ-PTH-001, 009 to 014, 016, REQ-SEC-500 to 502, 505, 530 |
| Sentinel test: a scripted app session and a CLI session over fixtures whose records hold sentinel strings, with a search, an export and a renderer crash; then no sentinel in any file outside `viewsesh.db` and its `-wal` and `-shm` files, `index/`, the `work/` directories, `pending/` and the export folder, and each `work/<id>/` under the cache role gone after a normal exit | REQ-SEC-508, REQ-PTH-015, 033 |
| Spilling sort (300,000 rows, 1 KiB each, `cache_size = -512`) in each process that opens `node:sqlite` (utility, parse, search, index, the CLI under Node and in packaged `--cli` mode), watching its `work/<id>/` under the cache role, the library's `work/`, the OS temporary directory and, on Linux, `/var/tmp`: temporary files appear only in the cache role's `work/<id>/`, also after the app opens another library and the first library's folder is deleted; a spy shows the parent creating no directory and the child creating and locking its own before its first connection and holding it until exit, and the packaged `--cli` mode choosing its own under the cache role, setting the variables, then creating and locking it before its first connection | REQ-SEC-506, REQ-PTH-031, 032, 035 to 037 |
| Unit with injected clocks and file systems: a `work/<id>/` with no library under the cache role, locked; stale ones deleted by RFC-0002's rule, and none touched by the CLI's parse process or the search process | REQ-PTH-016, 017 |
| Unit, and CLI tests under `--permission` on the pinned and the floor Node: the helper replaces a file whole; under the model it completes unflushed and logs one `file.flush-refused`; an injected `EIO` flush leaves the old file; on Windows, injected `EBUSY` renames succeed on the third try and fail after ten | REQ-PTH-020 to 023, 034 |
| Repository check: the module's tables equal RFC-0013's, and `docs/files-and-logs.md` equals the tool's output; a changed row in either fails | REQ-PTH-024 to 026 |
| Lint over first-party code (Terms) with each must-fail fixture, each allowed module of "Lint rules" passing, and tests, fixtures, the fixture generators and `tools/` outside the rules' `includes` | REQ-PTH-015, 027 to 030, REQ-LOG-030, REQ-SEC-507, 509 |
| Property over generated events and attribute values: every record is one JSON line with the fields of "Log records", a valid `ts`, the registry's level and a schema-valid `attrs`; a string attribute outside the registry's types or sources is refused at compile time (type test) and run time | REQ-LOG-001 to 007, 038 |
| Unit: default level `info`; `debug` with Verbose Logging and with `--debug`; Verbose Logging is off after the user turns it off, after a restart and in no file the app wrote | REQ-LOG-008, 009, 032 |
| Property over generated relayed records (fields, sizes, events, claimed `proc` and `pid`) from a parse, update, search, index and renderer process: a spy shows only the three writer kinds opening log files; valid records arrive with the channel's `proc` and `pid` and their own `run`; records that fail the schema, name an event the sender may not send, exceed 4 KiB or exceed 100 a second are dropped and logged | REQ-LOG-010 to 014, 033, 039 |
| Integration with an injected clock: file names, exclusive creation and the `-<n>` suffix for a reused process ID; an idle writer closes its file at midnight and its next record starts a new one; `log.opened` fields; `log.moved` when a library opens and closes; the state role's `logs/` while none is open | REQ-LOG-015 to 019, 034, 040, 041 |
| Integration with injected caps and clock: `log.capped` written, then only `fatal` in that file; a writer that moves to another log directory after a cap writes no `log.moved` to the capped file and starts its new file with `log.opened`; files older than 30 days, and the oldest of other dates over the directory cap, deleted, each in a `log.pruned` record; a file modified in the last 60 s kept; future-dated files counted and pruned; current-date files over the cap make new files capped, then only `fatal` until the next pruning; property over generated directory contents: nothing deleted that does not match the pattern | REQ-LOG-019 to 025, 035, 037 |
| Fault injection in each writer: an uncaught exception and an unhandled rejection leave a flushed `process.fatal` record; killed children leave `process.gone` records | REQ-LOG-026 to 028 |
| Property over generated settings (unknown keys, invalid values) and libraries (none, newer schema, refused): diagnostics hold only the listed fields and valid schema keys, no path and no fixture text; `viewsesh diagnostics` exits 0 in each case; a spy shows Show Logs Folder passing the newest log file from the paths module's directory to `shell.showItemInFolder` | REQ-LOG-029, 031, 036, REQ-CLI-110, 111 |
| CLI tests on a pseudo-terminal and on pipes: standard output holds only results; messages, progress and errors go to standard error without labels; `--quiet` leaves error lines and the two location warnings; `--debug` adds one line per record; progress only on a terminal; the last line of a failing run names the log file, and a usage error writes no log; every command takes the four flags | REQ-CLI-100 to 105, 108, 109, 112 |
| Property over generated terminal states, `NO_COLOR` and `TERM` values and `--no-color`: colour only when every condition holds; over generated arguments holding ESC, C1 controls and bidirectional code points: standard error prints their markers and no such byte | REQ-CLI-106, 107 |
| Unit on three OSes: a directory and a file created under each role and in the library get 0700 and 0600 under umask 002 and 022, and SQLite's files 0600 under the process's umask 077; on Windows no ACL call is made and `library.acl-unchecked` is logged at open; a location outside `%USERPROFILE%`, compared by real path and case-insensitively, asks for confirmation in the app and warns in the CLI | REQ-SEC-500 to 504, 530, 531 |
| Packaging test: start the release artifact with each Chromium logging switch and variable: it exits with no window and the library unopened, and any file Chromium wrote before the check ran is recorded (RFC-0013 Unresolved question 12); a bundle scan finds no `crashReporter` call; after the file-tree probe, no Windows Error Reporting registry value, apport setting or macOS crash-reporting preference changed | REQ-SEC-509 to 511 |
| Unit with injected mount tables, `statfs` results and real paths per OS, one case per row of "Location checks": the class and outcome; on Windows CI, a loopback SMB share, by its UNC path and mapped as a drive letter, is refused and a `subst` drive is not; on Linux CI, after `apt-get install nfs-kernel-server samba cifs-utils`, loopback NFS (`vers=3`, `vers=4.2`) and SMB (`-t cifs`, `-t smb3`) mounts are refused (spikes S7, S8); E2E: the refusal names the type and the CLI exits 3; the app asks at each open of an unconfirmed synced or unknown location, from the location dialog, `VIEWSESH_HOME`, `settings.json` and an opened hand-over, naming the risk, records the SHA-256 of the confirmed location's checked path in `settings.json` (the same for a location that does not exist yet and, on Windows, for another case or 8.3 spelling) and then asks no more; declining or closing the confirmation opens no library, offers another location and leaves `settings.json` unchanged; for an unconfirmed location the CLI exits 3 with an error line naming the risk and `--allow-synced`, and `viewsesh diagnostics` exits 0; after the app's confirmation, or with `--allow-synced`, the CLI opens it, warns on standard error and leaves `settings.json` unchanged; the status bar warns; a recorded run on the commander's machines with an SMB share on macOS and, on Windows, a drive mapped in Explorer by a standard user | REQ-SEC-512 to 517, 534 to 537, REQ-CLI-113 |
| Unit: `CACHEDIR.TAG` bytes and `.trackerignore` in a new library and cache role; E2E on macOS: `tmutil isexcluded` reports `index/` and `work/` excluded and `viewsesh.db` and `logs/` not; on Windows: `NotContentIndexed` on the library and a file created later; both after an app open and after a packaged `--cli` open; a spy shows each command started by absolute path, with no shell, the library open not waiting for it, and its exit code logged | REQ-SEC-518 to 523, 532, 533 |
| Packaging test: the macOS `Info.plist` holds the five usage descriptions | REQ-SEC-524 |
| Property over hostile fixtures and injected errors whose messages and paths hold sentinel strings: no log record holds a path, a locator's bytes, an error message or stack text, or a sentinel; frames are relative; a unit test reads the privacy text's sentence on path hashes | REQ-SEC-525 to 528 |
| Spy over a hand-over, an export and `verify`: no product log is read or written into them | REQ-SEC-529 |

## TC-0013-02

Implementation and evidence status for RFC-0013 at `29400c66`.

At revision `29400c66`, all four RFC-0013 feature groups (`F-PTH-001`,
`F-LOG-001`, `F-CLI-100`, `F-SEC-500`) remain `failing` in
`docs/features.json` (S23), keeping specification, implementation, test
existence and operational proof separate (D2882-019, P8; `#381`, `#250`):

- **Paths, atomic writes and location checks (`F-PTH-001`, `F-SEC-500`):**
  `packages/core/src/paths/index.ts`, `inputs.ts` and
  `packages/cli/src/location.ts` implement pure path resolution across
  macOS, Windows and Linux, atomic whole-file writes with
  `ERR_ACCESS_DENIED` flush fallback and Windows rename retries,
  synced-folder detection, plain SHA-256 path hashing and mount or UNC
  refusal. Exported role tables, generated `docs/files-and-logs.md`
  verification (`REQ-PTH-024` to `026`), full process-lifecycle probes
  and cross-platform property tests remain open under `#381`.
- **Backups, indexers and OS permissions (`F-SEC-500`, `#381`):**
  `packages/core/src/search/index.ts` writes `index/CACHEDIR.TAG`, and
  core and CLI writers pass `0700` and `0600` modes on Unix.
  `work/CACHEDIR.TAG`, `.trackerignore`, macOS `tmutil addexclusion`,
  Windows `attrib +I`, Windows ACL inheritance verification and
  release-build crash-switch checks remain open under `#381`.
- **Structured logging and CLI output (`F-LOG-001`, `F-CLI-100`, `#250`,
  `#381`):** `packages/core/src/logging/index.ts` and
  `packages/cli/src/index.ts` implement `ProductLogger`, the 20-event
  `LOG_EVENT_REGISTRY`, writer and relay validation with throttling,
  `0o700` and `0o600` exclusive creation, UTC midnight rollover, 16 MiB
  and 128 MiB caps, and 30-day pruning with `log.pruned`. Generated log
  property tests (`REQ-SEC-525` to `527`), real child-process
  `process.gone` and `process.fatal` wiring, and desktop Verbose Logging
  and Show Logs Folder controls remain open under `#250` and `#381`.
