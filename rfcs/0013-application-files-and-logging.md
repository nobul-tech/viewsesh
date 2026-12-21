# RFC-0013: Application files and logging

- Status: Accepted (2026-12-10, D7141-162)
- Created: 2026-12-09
- Authors: mission 7141-74-files-logging-rfc for session commander 7141
  (Claude Code), for the maintainer
- Supersedes:
- Superseded by:

Versions:

- v1.9 (2026-12-21, mission M8326-008-independent-reconciliation): aligns CLI
  output prose with merged Phase 6 RFC-0012 v1.21 (`159d1ddf`, REQ-SRC-357 and
  REQ-SEC-474 under D8326-002). Accepted requirement IDs remain unchanged.
- v1.8 (2026-12-21, mission Mcdf7-004-consolidate-rfc0001-rfc0013):
  clarifies the logger implementation path
  (`packages/core/src/logging/index.ts` at `29400c66`, S23) relative to
  Terms and Event registry, records D8326-002 (#379) confirming the CLI
  stderr warning vs aggregate-only `search.completed` product-log boundary
  (with Phase 6 amending RFC-0012), separates product-log pruning
  (D7141-129) from v0.1 append-only evidence retention and v0.2 deletion
  (D7141-114, `#367`), and reconciles implemented vs open proof items across
  platforms (`#381`, `#250`, D2882-019) under Test plan. Accepted
  requirement IDs and obligations remain unchanged.
- v1.7 (2026-12-19, mission 6105-4-former-amendments) links the
  consolidated RFC process and ID ranges (#195), updates related changes
  and sources, separates closed questions and fixes table spacing.
- v1.6 (2026-12-10, mission 7141-83-accept, writer 745c-10): conformance review
  745c-5 (accept after fixes) applied; W10 is RFC-0004's. M1 (745c-18), by the
  commander's decision D7141-154 (RFI 7141-131): the app asks at every open of
  an unconfirmed synced or unknown location, whatever its source (REQ-SEC-515),
  and records the confirmation in `settings.json` as the SHA-256 of the
  location's checked path (new REQ-SEC-534); every CLI command but `viewsesh
  diagnostics` exits 3 for such a location unless the app confirmed it or the
  command is given `--allow-synced` (new REQ-SEC-535, 536, REQ-CLI-113);
  REQ-SEC-517's warning stays for a location the CLI opens; Motivation,
  "Location checks", "Security and privacy", the location test row and "Changes
  other documents need" follow, and RFC-0013's acceptance no longer waits on RFI
  7141-131. Wording, no requirement's meaning changed: W1 "Record content" cites
  RFC-0001 REQ-SEC-048 for what it keeps out of logs, not for a definition; W2
  REQ-SEC-525 sets REQ-SEC-527's stack frames aside; W3 one obligation per ID,
  REQ-PTH-021 split into 021 and 034, 031 into 031 and 035, 032 into 032 and
  036, REQ-LOG-004 into 004 and 038, 014 into 014 and 039, 015 into 015, 040 and
  041, with the citations of the moved parts and the test rows following; W4
  EARS keywords in REQ-PTH-013, 016, REQ-LOG-028, REQ-CLI-102, REQ-SEC-500 to
  502 and 530; W5 question 13 and question 3's answered part closed, question 3
  keeping its open part with a suggested answer; W6 the file-tree probe cites
  RFC-0008's `file-tree` job; W7 REQ-SEC-500 binds viewsesh's code; W8 "Changes
  other documents need" says pull request 34 made its items, RFC-0004's rows
  included; W9 the `process.env` row says why `paths/inputs.ts` reads
  `VIEWSESH_HOME` and `VIEWSESH_DATA_DIR`. Session commander rulings, review
  after, each changing a requirement's meaning as review 745c-5 suggested:
  745c-19 (M2) REQ-PTH-017 also exempts RFC-0012's search process (REQ-SRC-182),
  and "Temporary files" says who cleans up; 745c-20 (M3) a cap binds the file,
  not the writer: REQ-LOG-021 and 037 allow only `fatal` records in the capped
  file, REQ-LOG-019 writes no `log.moved` to a capped file, and the caps test
  row adds a move after a cap; 745c-21 (M4) Terms defines first-party code as
  the TypeScript under `packages/*/src` and `apps/desktop/src`, and "Lint rules"
  scopes the bans' `includes` to it; 745c-22 (M5) REQ-PTH-032 binds the packaged
  `--cli` mode's own `work/<id>/`, and new REQ-PTH-037 has that mode choose it
  and set its variables; 745c-23 (M6) new REQ-PTH-033: a process deletes its own
  `work/<id>/` under the cache role at a normal exit, mapped in the sentinel row
  and, in RFC-0004, in T25; 745c-24 (M7) REQ-PTH-001 allows a role's directory
  and its missing ancestors, REQ-SEC-500 creates them with mode 0700, and
  "Locations" and the file-tree probe name `%LOCALAPPDATA%\nobul`; 745c-25 (M8)
  REQ-LOG-009 keeps verbose logging on until the user turns it off or the app
  quits, and "Verbose logging" and its test row follow. Doc review 745c-11
  (round 1), no requirement's meaning changed: REQ-PTH-001's three cases
  separated; Motivation's D7141-154 in the decision's words; "Temporary
  files" in three paragraphs, naming the cleanup two processes are exempt
  from; `--allow-synced` and `--migrate` compared plainly; "Verbose
  logging" says no file holds its state; "Lint rules" leaves first-party
  code to Terms; the closed questions listed; the v1.6 items of "Changes
  other documents need" no longer say where they were made; paragraphs
  refilled. Re-check 745c-12: REQ-SEC-534 hashes the path "Location checks"
  takes, so a location confirmed before it exists, or spelled otherwise on
  Windows, keeps its confirmation (R13); REQ-SEC-535 binds only a command
  that would open such a library (R12); new REQ-SEC-537, a declined or
  closed confirmation opens no library there and offers another location
  (session commander ruling 745c-12-1, review after; R11), in the location
  test row and RFC-0004 T20; REQ-PTH-036 holds the lock until the process
  deletes its directory or exits (R15); "Changes other documents need"
  separates the v1.6 items made from RFC-0011's still to make (R14).
- v1.5 (2026-12-09, mission 7141-74-files-logging-rfc, pull request 34):
  spikes S7 and S8 (run 48423372802, research 7141-74 v1.3) answer
  question 3: a drive letter mapped to an SMB share resolves to its UNC
  path with `fs.realpathSync.native` or `fs.promises.realpath`, not with
  `fs.realpathSync`, so the Windows bullet of "Location checks" names
  those two calls; the Linux bullet records the loopback NFS and SMB
  mount types; the test row of REQ-SEC-512 to 517 runs both loopback
  setups in CI; Sources cite both runs. REQ-PTH-018 and the `updates/`
  row cite RFC-0010's REQ-SEC-316, which supersedes 307, and the RFC-0010
  and RFC-0002 items of "Changes other documents need" follow (pull
  request 33). These edits change no requirement's meaning. Doc review
  fef5-12: this entry lists every v1.5 change, the S7 example names the
  mapped letter, and question 3 and the RFC-0002 item say who records
  and makes what. Conformance review fef5-11, whose edits change
  REQ-PTH-017's meaning: "Changes other documents need" names the
  RFC-0001 changes its review found missing (REQ-CLI-015, 017 and
  REQ-STO-053 exempt `diagnostics`; REQ-SEC-400 grants the parse process
  its SQLite directory; REQ-UI-115 to 118 hold the first-run notice),
  RFC-0002's split of REQ-SEC-061 into 061 and 094, RFC-0011's new
  REQ-SEC-353 and RFC-0004's mapping of both, and each item matches the
  files as pull request 34 leaves them; REQ-PTH-017 exempts the CLI's
  parse process, whose grants cover only its own directory (RFC-0001
  REQ-SEC-400), and "Temporary files" says why; "Electron and Chromium"
  keeps the Linux sandbox on in CI, as RFC-0008 v1.12 does; the
  follow-ups name `docs/features.json`'s REQ-SEC-307. D7141-146 answers
  question 13: no macOS-only marker, and the first-run notice (RFC-0001
  REQ-UI-115) says what Spotlight may index; "Backups and indexers",
  "Location checks" and "Security and privacy" cite REQ-UI-115, 117 and
  118 in place of REQ-UI-017 where the notice's new statements are meant.
  Doc review 2cd1-5-docrev-a: the RFC-0001 item of "Changes other
  documents need" places the location checks and markers in RFC-0001's
  "Security and privacy", where they are, not in REQ-SEC-021, and adds
  that section's range entry; "Temporary files" splits the sentence on
  stale directories; Sources cite D7141-146; paragraphs refilled. No
  requirement changed. Conformance re-review 2cd1-4: the RFC-0002 item
  names REQ-STO-045 and 048's exemption of `diagnostics` (N1) and says
  why REQ-PRV-050 drops "owner-only" (m1). Doc review 2cd1-7 round 2:
  that item refilled.
- v1.4 (2026-12-09, doc review fef5-9 of the v1.3 edits): question 11
  and the test plan leave the undetected sync clients to the first-run
  notice, as Design does; the Design sentence on those clients allows
  for a synced row that covers their folder; the RFC-0012 item places
  the search process's `work/<id>/` under the cache role; the `mount`
  parse rule quotes its separators; long sentences split and paragraphs
  refilled. No requirement changed. Then mission 7141-74, on fef5-9's
  three questions: on macOS the current Dropbox, Box and Google Drive
  clients sit under `~/Library/CloudStorage/` (expected, question 11
  confirms); Permissions and Security and privacy claim umask 077 for
  SQLite's files only, as REQ-SEC-530 does; the `process.env` lint row
  names the packaged `--cli` mode's own SQLite variables.
- v1.3 (2026-12-09, mission 7141-74-files-logging-rfc): design review
  fef5-7 (round 2) found round 1's eight blocking findings resolved and
  two new ones, both fixed. N1: SQLite reads `SQLITE_TMPDIR` and `TMPDIR`
  once per process (fef5-7's probe, rerun by this mission), so each
  SQLite process keeps its temporary files in a `work/<id>/` under the
  cache role for its whole life (REQ-SEC-506, REQ-PTH-031, 032 and the
  Design reworded). N2: `viewsesh diagnostics` is exempt from REQ-SEC-514's
  exit 3, and the RFC-0001 item exempts it from REQ-CLI-016's exit 6.
  Minor: REQ-LOG-035 split (new REQ-LOG-037); REQ-SEC-530 binds the
  processes that run Node; REQ-CLI-103 keeps REQ-CLI-108's line; the
  library markers are written after the rename; the macOS `mount` parse
  rule; undetected sync clients in the first-run notice; future-dated
  logs; question 3's timing. Sources cite the spike note's v1.2.
- v1.2 (2026-12-09, doc review fef5-8): Motivation names D7141-127 to
  135 by subject and links the decisions; repetition cut between
  Motivation, Design and "Security and privacy", the pragma measurements
  moved to Alternatives; REQ-STO-023 cited from RFC-0002; the spellcheck
  bullet says which part research 7141-69 holds and which spike S6
  observed; pointers name their Unresolved question; paragraphs
  refilled. No requirement changed.
- v1.1 (2026-12-09, mission 7141-74-files-logging-rfc): design review
  fef5-3 (round 1), all 8 blocking and 20 minor findings applied. B1:
  REQ-SEC-523 covers backup exclusions only. B2: the parent chooses a
  child's `work/<id>/` and the child creates and locks it (new REQ-PTH-031,
  032). B3: network mounts by type, from `/proc/self/mountinfo` on Linux
  and `/sbin/mount` on macOS. B4: the lint allow-lists name every module
  that reads the environment, and REQ-PTH-003 binds the resolver only. B5:
  REQ-PTH-018 covers the names viewsesh chooses below the roles and in
  the library. B6: umask 077 in every process (new REQ-SEC-530). B7: the
  directory cap holds for current-date files (new REQ-LOG-035). B8:
  "Changes other documents need" adds RFC-0012 and the missing RFC-0001
  and RFC-0002 items. Minor: the flavour among the resolver's inputs;
  the CLI writes `settings.json`; `pending/` may hold locators; attribute
  sources, channel-stamped `proc` and `pid`, listed error codes; exclusive
  file creation, midnight rollover, prune timing; diagnostics of valid
  settings and unopenable libraries; Show Logs Folder selects the newest
  file; `--quiet` keeps the location warnings, usage errors write no
  log; per-OS backup and indexer coverage; split requirements (new
  REQ-LOG-032 to 034, 036, REQ-CLI-112, REQ-SEC-531 to 533); questions
  11 to 13. Doc review fef5-5: the ranges cite is a link.
- v1.0 (2026-12-09, mission 7141-74-files-logging-rfc): first version,
  from research [7141-69](../docs/research/7141-69-paths-logging.md), the
  commander's answers to its nine questions (D7141-127 to 135), the runner
  spikes of [7141-74](../docs/research/7141-74-runner-spikes.md) and fact
  check fef5-2.

## Summary

Besides a library the user places, viewsesh writes four kinds of file:
settings, data (the default library and pending custody entries), logs
written while no library is open, and rebuildable caches. This RFC names
each kind's place as a role (`config`, `data`, `state`, `cache`), gives
one directory per role on each OS, following each OS's own guidance, and
puts the table in one paths module in `packages/core` that the app and
the CLI share. It specifies product logging: JSON Lines records of typed
events with no free text, written by three processes and relayed by the
others, capped and kept for 30 days. It sets the CLI's output rules,
where SQLite and Chromium put their own files, what backups and OS search
indexes skip, which library locations viewsesh refuses or asks about,
and how lint rules, a file-tree probe and generated documents keep every
platform uniform.

## Motivation

The commander asked whether the RFCs say where temporary files, logs and
other app data live, and how they are named, on every platform, and how
to keep the platforms uniform (2026-12-09, objectives of mission
7141-74). Research 7141-69 found gaps (S9). Names sat in five RFCs,
there was no logging design, Windows kept a library of tens of gigabytes
(D7141-114) in the roaming profile, and Linux kept it in the configuration
directory. On 2026-12-09 the commander adopted the nine proposals in
[section 10](../docs/research/7141-69-paths-logging.md#10-questions-for-the-commander)
with “103-111) yes”. The [decision log](../docs/decisions.md) records
the choices (S13).

- D7141-127: every Windows file under `%LOCALAPPDATA%\nobul\viewsesh`.
- D7141-128: Linux by XDG role.
- D7141-129: product logs are not stored content; capped, kept 30 days.
- D7141-130: no Electron crash reporter in release builds.
- D7141-131: logs in the `state` role while no library is open.
- D7141-132: network library locations refused, synced ones confirmed.
- D7141-133: derived data out of backups and OS indexers, `viewsesh.db`
  in backups.
- D7141-134: paths in logs as plain SHA-256 hashes.
- D7141-135: the inherited Windows ACL.

Also built on: D7141-154 (viewsesh asks to confirm a library in a synced
or unknown location at every open until confirmed; RFI 7141-131),
D7141-024 (no network), 028 (no encryption at rest), 029 (record text
never in logs), 047 (one SQLite library), 061 (the update process), 085
and 101 (platforms), 114 (libraries of tens of gigabytes), 116 (the
search index in `index/`), 123 (indexing always runs) and 125 (plain,
positive instructions); principles P4, P6, P9, P11 and P14.

The original design drew on the
[eight runner probes](../docs/research/7141-74-runner-spikes.md#1-summary)
(S10), fact check fef5-2 (S11), the
[Node permission study](../docs/research/7141-32-node-perm-spike.md#42-nodesqlite-under-the-model)
(S12) and the RFC versions listed in Sources (S16).

## Requirements

Terms:

- **Role**: one of `config`, `data`, `state` and `cache`, each a directory
  per OS (Design, "Locations"). The library (RFC-0002, "Library files") is
  a fifth location, chosen by the user or defaulting to the data role.
- **User-data directory**: the config role's directory, which is
  Electron's `userData`. The other RFCs' "user-data directory" means it.
- **Paths module**: `packages/core/src/paths/`, the one module that knows
  where each role lives.
- **Logger**: specified at `packages/core/src/log/` (with registry
  `packages/core/src/log/events.ts`); at `29400c66`, both `ProductLogger`
  and `LOG_EVENT_REGISTRY` live in `packages/core/src/logging/index.ts`
  (S22, S23).
- **Writer**: a process that writes product log files: the main process,
  the core's utility process (RFC-0001, "Components") or the CLI process.
- **Destination a user names**: an export folder, a hand-over file, a
  `verify --log` file (RFC-0001 REQ-SEC-021) or a chosen library location.
- **Record content**: any text or bytes of a stored record, a query or a
  snippet, the content RFC-0001 REQ-SEC-048 keeps out of product logs.
- **First-party code**: the TypeScript under `packages/*/src` and
  `apps/desktop/src`; tests, fixtures, the fixture generators and
  `tools/` are outside it.

### Roles and locations

| ID | Requirement (EARS) |
| --- | --- |
| REQ-PTH-001 | Every file and directory viewsesh's code creates, outside the destinations a user names, shall be a role's directory or one of its missing ancestors, or be under a role's directory or in the library. [example] |
| REQ-PTH-002 | The paths module shall resolve each role to the directory Design, "Locations", gives for the platform it is passed. [property] |
| REQ-PTH-003 | The paths module's resolver shall take as inputs only a platform, an environment, a home directory and the build flavour, and read no other state. [property] |
| REQ-PTH-004 | If `XDG_CONFIG_HOME`, `XDG_DATA_HOME`, `XDG_STATE_HOME` or `XDG_CACHE_HOME` is unset, empty or not an absolute path, then on Linux the paths module shall use that variable's default from the XDG Base Directory Specification, under the home directory. [property] |
| REQ-PTH-005 | If `LOCALAPPDATA` is unset, empty or not an absolute path, then on Windows the paths module shall use `AppData\Local` under the home directory. [property] |
| REQ-PTH-006 | Where the build flavour is dev or test, the paths module shall name each role's directory `viewsesh-dev` in place of `viewsesh`. [example] |
| REQ-PTH-007 | For the same platform, environment, home directory and flavour, the app and the CLI shall resolve equal paths for every role. [property] |
| REQ-PTH-008 | The app and the CLI shall take the resolver's environment and home directory from `process.env` and `os.homedir()`, read in the paths module's inputs file, never from Electron's `app.getPath`. [example] |
| REQ-PTH-009 | Before the app's `ready` event, the main process shall set Electron's `userData` to the config role's directory. [example] |
| REQ-PTH-010 | Before the app's `ready` event, the main process shall set Electron's `sessionData` to `chromium/` under the cache role. [example] |
| REQ-PTH-011 | The main process shall create each directory it sets with Electron (REQ-PTH-009, 010) before it sets it. [example] |
| REQ-PTH-012 | A child process shall take every path it uses from the process that started it, and resolve none itself. [example] |
| REQ-PTH-013 | Where the OS is Windows, no file viewsesh's code writes shall be in Squirrel's install directory, `%LOCALAPPDATA%\viewsesh`. [example] |
| REQ-PTH-014 | Every file the app and the CLI cause to be created, outside the destinations a user names, shall be at a path of Design, "Locations", or of its list "Files other components write". [example] |
| REQ-PTH-015 | The renderer shall keep no state in web storage, IndexedDB, the Cache API or cookies. [example] |
| REQ-PTH-016 | While no library is open, a process's working directory (RFC-0002 REQ-PRV-050) shall be `work/<id>/` under the cache role, made and locked as RFC-0002, "Library files", makes one in a library. [example] |
| REQ-PTH-017 | When a process other than the CLI's parse process (RFC-0001 REQ-SEC-400) and RFC-0012's search process (REQ-SRC-182) creates its `work/<id>/` under the cache role, it shall first delete each stale directory there by the rule RFC-0002 REQ-SEC-091 applies in a library's `work/`. [example] |
| REQ-PTH-031 | When a process starts a child that opens `node:sqlite`, it shall choose a `work/<id>/` path under the cache role for the child's SQLite temporary files and set the variables of Design, "Temporary files", to that path in the child's environment. [example] |
| REQ-PTH-035 | A process that starts a child opening `node:sqlite` shall create no directory at the child's `work/<id>/` path. [example] |
| REQ-PTH-037 | Where the CLI runs in packaged `--cli` mode, it shall choose its `work/<id>/` under the cache role and set the variables of Design, "Temporary files", in its own environment before its first SQLite connection. [example] |
| REQ-PTH-032 | A process given a `work/<id>/` path by its parent, and the CLI in packaged `--cli` mode for the one it chooses itself, shall create and lock that directory (RFC-0002, "Library files") before it opens its first SQLite connection. [example] |
| REQ-PTH-036 | A process shall keep its `work/<id>/` under the cache role locked until it deletes it (REQ-PTH-033) or exits. [example] |
| REQ-PTH-033 | When a process exits normally, it shall delete its own `work/<id>/` under the cache role. [example] |

### Names

| ID | Requirement (EARS) |
| --- | --- |
| REQ-PTH-018 | Each name viewsesh's code chooses for a file or directory below a role's directory or in the library shall match `[a-z0-9][a-z0-9._-]{0,127}`, except `CACHEDIR.TAG` and `.trackerignore`, whose names their tools fix, and update files, which RFC-0010 REQ-SEC-316 names. [property] |
| REQ-PTH-019 | Each name the paths module gives to an entry below a role's directory shall be the same on every OS. [property] |

### Writing whole files

| ID | Requirement (EARS) |
| --- | --- |
| REQ-PTH-020 | viewsesh shall replace each whole file it keeps outside a SQLite database (`settings.json`, pending custody entries, `update-state.json`) through one helper that writes a new file beside it, tries to flush it, closes it and renames it over the old one. [example] |
| REQ-PTH-021 | If the helper's flush fails with `ERR_ACCESS_DENIED` (Node's permission model), then the helper shall complete the write without the flush. [example] |
| REQ-PTH-034 | When the helper first completes a write without the flush in a process, it shall log `file.flush-refused`. [example] |
| REQ-PTH-022 | If the helper's flush fails with any other error, then the helper shall leave the old file in place and fail the write. [example] |
| REQ-PTH-023 | If, on Windows, a rename or delete by the helper fails with `EPERM`, `EBUSY` or `EACCES`, then the helper shall retry it up to 10 times, 25 ms apart, before it fails. [example] |

### Uniformity

| ID | Requirement (EARS) |
| --- | --- |
| REQ-PTH-024 | The paths module shall export the tables of Design, "Locations", with all their columns. [example] |
| REQ-PTH-025 | `npm run check` shall fail when the paths module's exported tables differ from this RFC's "Locations" tables. [example] |
| REQ-PTH-026 | `npm run check` shall fail when `docs/files-and-logs.md` differs from what a repository tool generates from the paths module's tables and the event registry. [example] |
| REQ-PTH-027 | Outside the modules Design, "Lint rules", allows for each, first-party code shall call none of `os.tmpdir()`, `os.homedir()`, `app.getPath`, `app.setPath` and `app.setAppLogsPath`. [example] |
| REQ-PTH-028 | Outside the modules Design, "Lint rules", allows, first-party code shall not read `process.env`. [example] |
| REQ-PTH-029 | First-party code shall pass an explicit `mode` to every call that creates a file or directory. [example] |
| REQ-PTH-030 | Each ban of REQ-PTH-015, 027 to 029, REQ-LOG-030, REQ-SEC-507 and 509 shall be a Biome rule or GritQL plugin with a must-fail fixture. [example] |

### Log records

| ID | Requirement (EARS) |
| --- | --- |
| REQ-LOG-001 | Each product log file shall be UTF-8 JSON Lines: one JSON object per line, each line ending in one `\n`, with no byte order mark. [property] |
| REQ-LOG-002 | Each log record shall hold the fields `v`, `ts`, `level`, `sev`, `proc`, `pid`, `run` and `event` of Design, "Log records", and no field but those, `job` and `attrs`. [property] |
| REQ-LOG-003 | Each record's `ts` shall be its UTC time to the millisecond, in the form `YYYY-MM-DDTHH:MM:SS.mmmZ`. [property] |
| REQ-LOG-004 | Each record's `event` shall name an event of the event registry. [property] |
| REQ-LOG-038 | Each record's `level` shall be the level the registry gives its event. [property] |
| REQ-LOG-005 | Each record's `attrs` shall match its event's schema in the registry. [property] |
| REQ-LOG-006 | The registry shall give attributes only the value types and sources of Design, "Event registry". [example] |
| REQ-LOG-007 | The logger shall use the levels `debug`, `info`, `warn`, `error` and `fatal`, with `sev` 5, 9, 13, 17 and 21. [example] |
| REQ-LOG-008 | Writers shall write records of level `info` and above, and `debug` records only while verbose logging is on (REQ-LOG-009) or the CLI runs with `--debug`. [example] |
| REQ-LOG-009 | The app shall keep verbose logging on from the moment the user turns it on until the user turns it off or the app quits. [example] |
| REQ-LOG-032 | The app shall store whether verbose logging is on in no file. [example] |

### Writers and relays

| ID | Requirement (EARS) |
| --- | --- |
| REQ-LOG-010 | Only the main process, the core's utility process and the CLI's process shall write product log files. [example] |
| REQ-LOG-011 | Each other process (parse, update, search, index, renderer and export window) shall send its records, over the IPC it already has, to the process that started it, a renderer and an export window to the main process. [example] |
| REQ-LOG-012 | A writer shall set a relayed record's `proc` and `pid` from the channel the record arrived on, and keep the record's `run`. [example] |
| REQ-LOG-013 | If a relayed record fails its event's schema, names an event the registry does not allow its sender's process kind to send, or exceeds 4 KiB, then the writer shall drop it. [property] |
| REQ-LOG-033 | When a writer drops a relayed record under REQ-LOG-013, it shall log `log.relay-rejected` with the sender's process kind. [example] |
| REQ-LOG-014 | If one process relays more than 100 records within one second, then the writer shall drop the rest of that second's records from it. [example] |
| REQ-LOG-039 | When a writer drops records under REQ-LOG-014, it shall log `log.relay-throttled` with the number dropped. [example] |

### Log files

| ID | Requirement (EARS) |
| --- | --- |
| REQ-LOG-015 | Each writer shall write only log files it creates itself. [example] |
| REQ-LOG-040 | Each writer shall create each log file exclusively. [example] |
| REQ-LOG-041 | Each writer shall name each log file `viewsesh-<UTC date>-<process kind>-<pid>[-<n>].jsonl`, where `<n>`, from 2, is added only when the name without it exists. [example] |
| REQ-LOG-034 | At each new UTC date, a writer shall close its current log file and write its next record in a new one. [example] |
| REQ-LOG-016 | Each log file's first record shall be `log.opened`, holding the app version, build hash, platform, architecture, OS release and process kind. [example] |
| REQ-LOG-017 | While a library is open, a writer shall write its log files in the library's `logs/` directory. [example] |
| REQ-LOG-018 | While no library is open, a writer shall write its log files in `logs/` under the state role (D7141-131). [example] |
| REQ-LOG-019 | When a writer moves to another log directory, it shall end the file it leaves, unless that file is capped, with `log.moved`, holding the SHA-256 of the new directory's path. [example] |
| REQ-LOG-020 | When a log file reaches 16 MiB, its writer shall write `log.capped` to it. [example] |
| REQ-LOG-021 | After a writer caps a file (REQ-LOG-020), it shall write to that file no record but `fatal` records. [example] |
| REQ-LOG-022 | When a writer opens its first file in a `logs/` directory, and at each new UTC date, it shall delete each log file there whose name's date is more than 30 days before the current UTC date (D7141-129). [example] |
| REQ-LOG-023 | If, when REQ-LOG-022 runs, the log files of a `logs/` directory total more than 128 MiB, then the writer shall delete log files dated other than the current UTC date and unmodified for 60 seconds, oldest date first, until the total is at most 128 MiB or none is left to delete. [example] |
| REQ-LOG-035 | If the log files of a `logs/` directory still total more than 128 MiB after REQ-LOG-023, then each writer that opens a file there shall write `log.capped` to it (D7141-129). [example] |
| REQ-LOG-037 | After a writer writes `log.capped` under REQ-LOG-035, it shall write to that file no record but `fatal` records. [example] |
| REQ-LOG-024 | When a writer deletes a log file, it shall log `log.pruned`, with that file's date, process kind and size, in its own current file (D7141-129). [example] |
| REQ-LOG-025 | A writer shall delete, in a `logs/` directory, only files whose names match REQ-LOG-041's pattern. [property] |

### Failures and diagnostics

| ID | Requirement (EARS) |
| --- | --- |
| REQ-LOG-026 | If a writer meets an uncaught exception or an unhandled rejection, then it shall log `process.fatal` before it exits. [example] |
| REQ-LOG-027 | When a child process exits unexpectedly, the process that started it shall log `process.gone` with the child's process kind, its exit code or signal and Electron's reason where there is one. [example] |
| REQ-LOG-028 | Where the process may flush (REQ-PTH-021), the logger shall flush each `fatal` record before the process exits. [example] |
| REQ-LOG-029 | Diagnostics (the app's Copy Diagnostics and `viewsesh diagnostics`) shall hold only the fields of Design, "Diagnostics". [property] |
| REQ-LOG-030 | Outside the logger and the CLI's output module, first-party code shall call no `console` method, `process.stdout.write` or `process.stderr.write`. [example] |
| REQ-LOG-031 | The app's Show Logs Folder command shall show the newest log file of the current log directory, as the paths module gives that directory, through `shell.showItemInFolder`. [example] |
| REQ-LOG-036 | The diagnostics shall give each setting only where its key is in RFC-0011's settings schema and its value is valid. [property] |

### Command line output

| ID | Requirement (EARS) |
| --- | --- |
| REQ-CLI-100 | The CLI shall write to standard output only the command's result: its JSON lines, listings, verification results and the paths of the files it wrote. [example] |
| REQ-CLI-101 | The CLI shall write its messages, progress, warnings and errors to standard error. [example] |
| REQ-CLI-102 | While `--debug` is not given, the CLI's lines on standard error shall carry no level label, timestamp or process ID. [example] |
| REQ-CLI-103 | While `--quiet` or `-q` is given, the CLI shall write to standard error only its error lines, REQ-CLI-108's line among them, and the warnings of REQ-SEC-517 and 531. [example] |
| REQ-CLI-104 | While `--debug` is given, the CLI shall also write each log record it writes to standard error, one per line. [example] |
| REQ-CLI-105 | The CLI shall show progress only while standard error is a terminal and `--quiet` is not given. [example] |
| REQ-CLI-106 | The CLI shall colour a stream only while that stream is a terminal, `NO_COLOR` is unset or empty, `TERM` is not `dumb` and `--no-color` is not given. [property] |
| REQ-CLI-107 | The CLI shall write every line on standard error with the markers of RFC-0001 REQ-CLI-005. [property] |
| REQ-CLI-108 | When the CLI exits with a code other than 0 or 2, its last line on standard error shall give the path of its log file. [example] |
| REQ-CLI-112 | The CLI shall open no log file before it has parsed its arguments. [example] |
| REQ-CLI-109 | Every CLI command shall accept `--quiet`, `-q`, `--debug` and `--no-color`. [example] |
| REQ-CLI-113 | Every CLI command that opens a library shall accept `--allow-synced` (REQ-SEC-535; D7141-154). [example] |
| REQ-CLI-110 | `viewsesh diagnostics` shall write the diagnostics of Design, "Diagnostics", to standard output. [example] |
| REQ-CLI-111 | `viewsesh diagnostics` shall run, and exit 0, with no library or with a library it cannot open. [example] |

### Security

IDs REQ-SEC-500 to 549 ([ranges](README.md#requirement-id-ranges)).

| ID | Requirement (EARS) |
| --- | --- |
| REQ-SEC-500 | Where the OS is macOS or Linux, viewsesh's code shall create each role's directory, each missing ancestor of a role's directory and each directory under a role or in the library with mode 0700, passed to the call that creates it. [example] |
| REQ-SEC-501 | Where the OS is macOS or Linux, viewsesh's code shall create each file under a role or in the library with mode 0600, passed to the call that creates it. [example] |
| REQ-SEC-530 | Where the OS is macOS or Linux, each viewsesh process that runs Node (main, utility, parse, update, search, index and CLI) shall set its umask to 077 on its main thread at startup, before it creates any file, so that the files SQLite creates are owner-only. [example] |
| REQ-SEC-502 | Where the OS is Windows, viewsesh shall set no ACL on what it creates, so each entry inherits the ACL of the folder it is in (D7141-135). [example] |
| REQ-SEC-503 | When a library opens on Windows, viewsesh shall log `library.acl-unchecked` in place of RFC-0002 REQ-SEC-068's check. [example] |
| REQ-SEC-504 | If a library location chosen in the app on Windows is outside the user's profile directory (`%USERPROFILE%`), then the app shall ask the user to confirm it, saying that its ACL comes from the folder it is in. [example] |
| REQ-SEC-531 | When the CLI opens a library on Windows outside the user's profile directory, it shall write a warning to standard error. [example] |
| REQ-SEC-505 | viewsesh's code shall create no file in the OS temporary directory. [example] |
| REQ-SEC-506 | Each process that opens a database with `node:sqlite` shall keep SQLite's temporary files, for its whole life, in its own `work/<id>/` directory under the cache role, whichever library it has open. [example] |
| REQ-SEC-507 | viewsesh shall not set `PRAGMA temp_store_directory`. [example] |
| REQ-SEC-508 | No file that viewsesh's processes write, outside the library's `viewsesh.db` files, its `index/` and `work/` directories, the cache role's `work/`, the data role's `pending/` and the destinations a user names, shall hold record content. [example] |
| REQ-SEC-509 | Release builds shall not call `crashReporter.start()` (D7141-130). [example] |
| REQ-SEC-510 | If a release build starts with an `--enable-logging`, `--log-file` or `--log-net-log` switch, or with `ELECTRON_ENABLE_LOGGING` or `ELECTRON_LOG_FILE` set, then it shall exit before it opens a window or the library. [example] |
| REQ-SEC-511 | viewsesh shall change no OS crash-reporting setting (Windows Error Reporting, apport, macOS crash reporting). [example] |
| REQ-SEC-512 | If a library location is on a network file system (Design, "Location checks"), then viewsesh shall refuse it (D7141-132). [example] |
| REQ-SEC-513 | If viewsesh refuses a library location under REQ-SEC-512, then it shall say so, naming the file-system type as the OS reports it, or, on Windows, the network share. [example] |
| REQ-SEC-514 | If viewsesh refuses a library location under REQ-SEC-512, then every CLI command but `viewsesh diagnostics` (REQ-CLI-111) shall exit 3. [example] |
| REQ-SEC-515 | When the user chooses, or the app is about to open, a library location that Design, "Location checks", classes as synced or unknown and whose confirmation `settings.json` does not record (REQ-SEC-534), the app shall ask the user to confirm it, naming the risk (D7141-132, D7141-154). [example] |
| REQ-SEC-534 | When the user confirms a library location under REQ-SEC-515, the app shall record the confirmation in `settings.json` as the SHA-256 of the OS bytes of the location's checked path: the real path of its nearest existing ancestor joined with the rest of the location, case-folded on Windows (Design, "Location checks"; D7141-154). [example] |
| REQ-SEC-516 | While the open library is in a location classed as synced or unknown, the app's status bar shall say so. [example] |
| REQ-SEC-535 | If a CLI command other than `viewsesh diagnostics` (REQ-CLI-111) would open a library in a location classed as synced or unknown, `settings.json` records no confirmation of that location (REQ-SEC-534), and the command is not given `--allow-synced`, then the command shall exit 3 (D7141-154). [example] |
| REQ-SEC-536 | When a CLI command exits under REQ-SEC-535, its error line shall name the risk and `--allow-synced`. [example] |
| REQ-SEC-537 | If the user does not confirm a library location under REQ-SEC-515, then the app shall open no library there and offer another location (RFC-0001 REQ-UI-067). [example] |
| REQ-SEC-517 | When the CLI opens a library in a location classed as synced or unknown, it shall write a warning to standard error. [example] |
| REQ-SEC-518 | The library's `index/` and `work/` directories and the cache role's directory shall each hold a `CACHEDIR.TAG` file that begins with the 43-byte signature of the Cache Directory Tagging Specification (D7141-133). [example] |
| REQ-SEC-519 | The library directory shall hold an empty `.trackerignore` file (D7141-133). [example] |
| REQ-SEC-520 | When the app, or the CLI outside Node's permission model, opens a library on macOS, it shall exclude the library's `index/` and `work/` directories from Time Machine with `tmutil addexclusion`, without `-p` (D7141-133). [example] |
| REQ-SEC-521 | When the app, or the CLI outside Node's permission model, opens a library on Windows, it shall set the not-content-indexed attribute on the library directory and on everything in it with `attrib +I` (D7141-133). [example] |
| REQ-SEC-522 | viewsesh shall start the commands of REQ-SEC-520 and 521 by absolute path (`/usr/bin/tmutil`, `%SystemRoot%\System32\attrib.exe`), without a shell, with an argument list. [example] |
| REQ-SEC-532 | viewsesh shall open the library without waiting for the commands of REQ-SEC-520 and 521 to finish. [example] |
| REQ-SEC-533 | viewsesh shall log the exit code of each command of REQ-SEC-520 and 521. [example] |
| REQ-SEC-523 | No backup exclusion shall cover `viewsesh.db`, its `-wal` and `-shm` files or `logs/` (D7141-133). [example] |
| REQ-SEC-524 | The macOS app's `Info.plist` shall describe, for the OS's consent prompts, why viewsesh reads the Desktop, Documents and Downloads folders and removable and network volumes. [example] |
| REQ-SEC-525 | A log record shall hold a file-system path, other than a stack frame of REQ-SEC-527, only as the SHA-256 of the path's OS bytes (RFC-0002 REQ-SEC-062). [property] |
| REQ-SEC-526 | A log record shall name a record's locator only by its kind and its numbers (line, byte offset, rowid), and any locator bytes, such as a `sqlite-kv` key, only by their SHA-256. [property] |
| REQ-SEC-527 | A log record shall describe an error only by its `code`, `syscall` and `errno`, its class name from the registry's list and its stack frames as paths relative to the app's code root, never by its message or stack text. [property] |
| REQ-SEC-528 | The bundled privacy text shall say that log records hold paths as plain SHA-256 hashes, which anyone who guesses a path can match (D7141-134). [example] |
| REQ-SEC-529 | No hand-over, export or verification shall read or include a product log. [example] |

## Design

### Amendments to RFC-0000

This RFC introduced `PTH` (application paths and files) and `LOG`
(product logging). Its command-line output IDs came from RFC-0001's
former `CLI` range (S21). See [RFC-0000](0000-rfc-process.md#requirements)
for the ID rules and the [RFC index](README.md#requirement-id-ranges)
for the allocations (S17).

### Locations

Roles, per OS (D7141-127, 128). `~` is the home directory the paths
module is passed; on Linux each `$XDG_*` stands for the variable or its
default (REQ-PTH-004).

| Role | macOS | Windows | Linux |
| --- | --- | --- | --- |
| `config` | `~/Library/Application Support/viewsesh` | `%LOCALAPPDATA%\nobul\viewsesh` | `$XDG_CONFIG_HOME/viewsesh` (`~/.config/viewsesh`) |
| `data` | `~/Library/Application Support/viewsesh` | `%LOCALAPPDATA%\nobul\viewsesh` | `$XDG_DATA_HOME/viewsesh` (`~/.local/share/viewsesh`) |
| `state` | `~/Library/Application Support/viewsesh` | `%LOCALAPPDATA%\nobul\viewsesh` | `$XDG_STATE_HOME/viewsesh` (`~/.local/state/viewsesh`) |
| `cache` | `~/Library/Caches/viewsesh` | `%LOCALAPPDATA%\nobul\viewsesh\cache` | `$XDG_CACHE_HOME/viewsesh` (`~/.cache/viewsesh`) |

A role's directory is created with its missing ancestors (REQ-PTH-001),
on macOS and Linux with mode 0700 (REQ-SEC-500): on Windows
`%LOCALAPPDATA%\nobul`, the parent of every role; on Linux an XDG base
directory an account lacks, such as `~/.local/state`.

Entries below the roles:

| Entry | Role | Written by | Kept | Backed up | Record content |
| --- | --- | --- | --- | --- | --- |
| `settings.json` | config | main process; the CLI (RFC-0012's `index --pause` and `--resume`) | until changed | yes | no |
| `updates-off` (RFC-0010 REQ-UPD-004) | config | the user | until removed | yes | no |
| `update-state.json`: the highest verified version per key ID (RFC-0010, "Process") | config | main process, for the update process | until changed | yes | no |
| Electron's single-instance lock files | config | Electron | while the app runs | n/a | no |
| `library/`: the default library (RFC-0001 REQ-STO-001) | data | utility process, CLI | always | `viewsesh.db` and `logs/` yes; `index/` and `work/` no | yes |
| `pending/<id>.json`: pending `process-exit` entries (RFC-0001, "Components") | data | main process | until appended | yes | may: the locators of the work an exit stopped |
| `logs/`: product logs while no library is open | state | writers | 30 days, capped | yes | no |
| `chromium/`: Electron's `sessionData` | cache | Electron | may be purged | no | no (REQ-SEC-508) |
| `updates/`: update downloads (RFC-0010 REQ-SEC-316) | cache | update process | until installed or failed | no | no |
| `work/<id>/`: each SQLite process's temporary files, and working copies with no library | cache | the process that owns it | deleted when it exits (REQ-PTH-033) | no | yes |
| `CACHEDIR.TAG` | cache | main process, CLI | always | n/a | no |

"Backed up" says whether viewsesh leaves an entry to the OS's backups
(yes) or keeps it out of them (no); whether a backup covers a location at
all is the user's and the OS's choice.

Entries this RFC adds in the library (RFC-0002 names the others):

| Entry | Written by | Purpose |
| --- | --- | --- |
| `.trackerignore` | `Store` module, after the rename that completes a creation | GNOME LocalSearch skips the library (REQ-SEC-519) |
| `index/CACHEDIR.TAG` | RFC-0012's `SearchIndex` module | backups that honour the tag skip the search index (REQ-SEC-518) |
| `work/CACHEDIR.TAG` | `Store` module, after the rename that completes a creation | backups that honour the tag skip working copies (REQ-SEC-518) |
| `logs/viewsesh-<UTC date>-<process kind>-<pid>[-<n>].jsonl` | writers | product logs (REQ-LOG-041); RFC-0002's `.log` name becomes `.jsonl` |

Files other components write for viewsesh's processes (REQ-PTH-014;
spike S6 of [7141-74](../docs/research/7141-74-runner-spikes.md)):

| OS | Path | Written by |
| --- | --- | --- |
| all | `Local State` and Chromium's caches under `sessionData` | Chromium, in `--cli` mode too |
| Linux | `$XDG_CACHE_HOME/fontconfig/` | fontconfig |
| Linux | `$XDG_CACHE_HOME/mesa_shader_cache/` | Mesa |
| Linux | `$XDG_DATA_HOME/pki/nssdb/` | Chromium's NSS database |
| Linux | `Crashpad/client_id` under `userData` | Crashpad, without `crashReporter.start()` |
| macOS | `~/Library/Preferences/tech.nobul.viewsesh.plist` in the real home | the OS, for every app |
| Windows | `%LOCALAPPDATA%\viewsesh\`: Squirrel's install directory | Squirrel.Windows |

Why each choice:

- **macOS** keeps config, data and state in one Application Support
  directory, which Apple names for support files and Time Machine backs
  up, and the cache role in `~/Library/Caches`, which Time Machine skips
  and macOS may purge (research 7141-69 section 3.1). The cache holds
  only what viewsesh rebuilds.
- **Windows** keeps everything in the local profile: Microsoft places
  large data sets in the local store and no longer roams app data on
  Windows 11, and Electron warns against large files in `userData`
  (research 7141-69 sections 3.2 and 3.4). `nobul\viewsesh` follows the
  company-then-product pattern and stays apart from Squirrel's
  `%LOCALAPPDATA%\viewsesh`, which its uninstall deletes; RFC-0008's
  Squirrel maker sets the package ID `viewsesh`, since a scoped package
  name breaks the maker (fact check fef5-2, Q6).
- **Linux** follows XDG by role. Electron's `userData` is the config role,
  holding the single-instance lock and `settings.json`.
- **The user-data directory** is the config role on all three OSes, so
  RFC-0002 REQ-STO-023's one instance per user-data directory and
  RFC-0010 REQ-UPD-004's `updates-off` keep their meaning.
- **No file moves.** No release has shipped, so no library or setting
  exists at the old places.

### The resolver

`resolvePaths({ platform, env, homedir, flavour })` is a pure function in
`packages/core/src/paths/` that builds each OS's paths with `path.posix`
or `path.win32` explicitly, so the Linux pull-request job tests all three
OSes' tables (REQ-PTH-002 to 006). Its per-OS files follow RFC-0008's
`<name>.darwin.ts`, `.win32.ts` and `.linux.ts` convention; being pure,
they also run on every OS's CI. One impure file beside it,
`paths/inputs.ts`, reads `process.env` and `os.homedir()` and hands them
to the resolver, never `app.getPath`: spike S6 found that on macOS and
Windows `app.getPath('home')` and `app.getPath('appData')` ignore `HOME`
and `APPDATA`, so a resolver fed by them would differ between the app and
the CLI in tests, and in any environment that sets those variables
(REQ-PTH-003, 007, 008).

The main process sets the app name from RFC-0008 REQ-BLD-075's constants,
resolves the paths, creates `userData` and `sessionData`, and sets both
before `ready` (REQ-PTH-009 to 011). Every child process (utility, parse,
update, search, index) gets the paths it uses from its parent: a
`utilityProcess` has no `app` module (research 7141-69 section 3.4), and
one table computed once keeps them equal (REQ-PTH-012).

### Writing whole files

Node's permission model refuses every flush Node offers: spike S1 found
`fs.fsync`, `fs.fdatasync`, `FileHandle.sync()`, `FileHandle.datasync()`
and every `flush: true` option failing with `ERR_ACCESS_DENIED` on Node
26.15.0 and 24.24.0 on all five runners, while `rename` inside a write
grant works. The helper of REQ-PTH-020 writes `<name>.<random>.tmp` beside
the file with mode 0600, tries the flush, closes, and renames over the old
file. Under the model it goes on unflushed and says so once
(REQ-PTH-021, 034): the rename still leaves one whole file after a crash of
the process, though not after a power failure. `node:sqlite` is outside
the model (spike 7141-32), so SQLite's own syncs of `viewsesh.db` and of a
`VACUUM INTO` hand-over still run. On Windows, antivirus scanners can hold
a file open for a moment; the helper retries as SQLite's Windows layer
does (REQ-PTH-023; research 7141-69 section 3.2).

### Temporary files

viewsesh's code writes nothing to the OS temporary directory
(REQ-SEC-505): Ubuntu 26.04 mounts `/tmp` in RAM, macOS sweeps
`$TMPDIR` after three days, and Windows Storage Sense deletes temporary
files (research 7141-69 sections 3.1 to 3.3). With no library, working
copies go to `work/<id>/` under the cache role (REQ-PTH-016), locked and
cleaned as in a library.

SQLite's sort spills and transient indexes hold record text. Spike S2
found that without help `node:sqlite` writes them to `$TMPDIR` on macOS,
to `/var/tmp` on Linux and to `%TMP%` on Windows, outside the owner-only
library. SQLite on macOS and Linux reads `SQLITE_TMPDIR` and `TMPDIR`
once, when it initializes in a process: set before a process's first
`node:sqlite` connection, the variable received the sort's files; set
after it, it received none (design review fef5-7's probe, confirmed by
mission 7141-74, Node 26.3.1 with SQLite 3.53.2 on macOS; 3.54.1 and
Linux inferred from the same code). So a process's SQLite temporary
directory is fixed for its life. It lives in the cache role, not in a
library the process may stop using or whose disk may go away.

A parent that starts a process opening `node:sqlite` chooses that
process's `<id>` and sets, in its environment, `SQLITE_TMPDIR` and
`TMPDIR` to `work/<id>/` under the cache role on macOS and Linux, or
`TMP` and `TEMP` on Windows, where SQLite 3.54.1 follows `TMP` and
Node's `os.tmpdir()` follows `TEMP` (spikes S2 and S3; REQ-PTH-031). The
parent creates nothing (REQ-PTH-035): the main process, which starts the
search and index processes, opens no `work/` directory (RFC-0001
REQ-STO-007). The child creates the directory and locks its `owner.lock`
at once, as RFC-0002 has every process do, before its first SQLite
connection, and holds the lock until it exits (REQ-PTH-032, 036). So no
unlocked directory waits for RFC-0002 REQ-SEC-091's cleanup, and the
directory outlives every library change. A process with no parent to
set the variables (the CLI in packaged `--cli` mode) chooses its own
`work/<id>/` and sets them in its own environment before its first
SQLite connection, then creates and locks the directory as a child does
(REQ-PTH-037, 032); REQ-SEC-506's test proves it.

At a normal exit each process deletes its own `work/<id>/`
(REQ-PTH-033); one a crash leaves behind waits for the next cleanup.
Before a process creates its own `work/<id>/`, it deletes the stale
directories beside it (REQ-PTH-017). Two processes are exempt from that
cleanup. The CLI's parse process: under the permission model its grants
cover only its own directory (RFC-0001 REQ-SEC-400), and the CLI
deleted them when it created its own. RFC-0012's search process: it
writes nothing outside its own `work/<id>/` (REQ-SRC-182), and the
utility, index and CLI processes delete them when they create theirs.
Working copies of RFC-0002 REQ-PRV-050 stay in the open library's
`work/`. Two SQLite pragmas were measured and not taken (Alternatives).

### Electron and Chromium

- The renderer stores nothing in `sessionData` that must survive
  (REQ-PTH-015), so a purged cache loses nothing.
- Release builds never start the crash reporter (REQ-SEC-509): Crashpad
  then starts only on request, writes no dump and registers no Windows
  Error Reporting helper (research 7141-69 section 3.4; fact check
  fef5-2, Q5). On Linux, runner probe 6 (S10) found that Crashpad still
  writes a 36-byte identifier to `Crashpad/client_id` under `userData`.
  No process calls `app.getPath('crashDumps')` or `app.getPath('logs')`
  because each creates a directory (fef5-2, Q5 and REQ-PTH-027).
- Chromium's logging switches and variables (REQ-SEC-510) would write
  Chromium's own log to a file; a release build treats them as RFC-0001
  REQ-SEC-019 treats debugging switches.
- On Linux Chromium's sandbox needs `chrome-sandbox` owned by root with
  mode 4755: the `.deb` installs it so, and RFC-0008's `e2e` and
  `file-tree` jobs set it so before Electron starts, keeping the sandbox
  on as users have it. S6 ran with `--no-sandbox` because it skipped that
  step.
- Spellcheck stays off (RFC-0001 REQ-SEC-001): left on, Electron on
  Linux downloads a dictionary by default (research 7141-69 section 11),
  and runner probe 6 (S10) found one in `sessionData` within 5 seconds.

### Location checks

Each check takes the real path (`fs.realpathSync.native`) of the
location's nearest existing ancestor, finds the mount that holds it, and
classes the location by the mount's file-system type:

| Class | macOS | Windows | Linux | Outcome |
| --- | --- | --- | --- | --- |
| network | type `smbfs`, `nfs`, `afpfs` or `webdav` in `/sbin/mount`'s list; `statfs` type 2 (NFS) | the real path starts with `\\` (a share, or a mapped network drive) | type `nfs`, `nfs4`, `cifs`, `smb3`, `smbfs`, `9p`, `afs`, `ceph`, `coda`, `ncpfs`, `fuse.sshfs`, `fuse.rclone` or `fuse.gvfsd-fuse` in `/proc/self/mountinfo` | refused (REQ-SEC-512 to 514) |
| synced | under `~/Library/Mobile Documents/`, `~/Library/CloudStorage/`, `~/Desktop` or `~/Documents` | under the value of `OneDrive`, `OneDriveConsumer` or `OneDriveCommercial`, where set and absolute | none known | confirmed (REQ-SEC-515 to 517, 534 to 537) |
| unknown | any other type but `apfs` and `hfs`, such as an external `exfat` disk or a FUSE mount | none | any other `fuse.*` type | confirmed |
| local | otherwise | otherwise | otherwise | none |

- **Linux** reads `/proc/self/mountinfo` with `fs`, decodes its octal
  escapes (`\040` for a space), and takes the longest mount point that
  holds the path; the file-system type follows the `" - "` separator.
  Where that file cannot be read, `fs.statfsSync`'s type stands in, with
  the network numbers of `linux/magic.h` (NFS `0x6969`, SMB `0x517B`,
  CIFS `0xFF534D42`, SMB2 `0xFE534D42`, 9p `0x01021997`, AFS `0x5346414F`
  and `0x6B414653`, Ceph `0x00C36400`, Coda `0x73757245`, NCP `0x564C`)
  and FUSE `0x65735546` as unknown (fact check fef5-2, Q1). On Ubuntu
  24.04 and 26.04, a loopback NFS export mounted with `vers=4.2` and
  `vers=3` shows `nfs4` and `nfs`, and a Samba share mounted with
  `-t cifs` and `-t smb3` (SMB 3.1.1) shows `cifs` and `smb3`; `statfs`
  gives `0x6969` for both NFS mounts and `0xFE534D42` (SMB2) for both SMB
  mounts (spike S8).
- **macOS** gives Node no file-system name: `statfs` numbers NFS 2, fixed
  in the kernel, but smbfs and other network types get a number at load
  time (fef5-2, Q1). So the main process, and the CLI outside Node's
  permission model, run `/sbin/mount` by absolute path, with no
  arguments and no shell. Each line reads
  `<device> on <mount point> (<type>, <options>)`, and a mount point may
  hold spaces and parentheses unescaped. So the parser takes the type
  from after the line's last `" ("`, and the mount point from between the
  first `" on "` and that `" ("`; then it picks the longest mount point
  that holds the path.
- **Windows**: Node's `statfs` type is always 0, for a share as for a
  local disk (fef5-2, Q1; spikes S1 and S7), so the real path decides:
  `fs.realpathSync.native` and `fs.promises.realpath` give
  `\\server\share\...` for a share and for a drive letter mapped to one
  (on Windows Server 2025 and Windows 11 25H2, with `Y:` mapped to
  `\\localhost\s7share`, `Y:\sub` gave `\\localhost\s7share\sub`; spike
  S7), and the target folder for a `subst` drive. The paths module calls
  only those two: `fs.realpathSync` without `.native` keeps a mapped
  drive's letter. The profile check of REQ-SEC-504 compares real paths
  case-insensitively, since Windows can return 8.3 short names (spike
  S3).
- **Where they run**: in the main process, and in the CLI before it
  starts again under Node's permission model, which refuses `statfs` on a
  path outside its grants (spike S1) and refuses child processes but the
  parse process. The packaged `--cli` mode runs outside the model.
- **When**: when a location is chosen, when a library is created or a
  hand-over opened there, and each time a library opens, so a library on
  a share mounted on a once local path is refused at its next open.
- **Synced folders.** `~/Desktop` and `~/Documents` count as synced on
  macOS because iCloud's Desktop and Documents option syncs them, and how
  it shows on disk is not yet known (Unresolved question 1). Dropbox, Box
  and Google Drive for desktop are expected on current macOS under
  `~/Library/CloudStorage/`, which the synced row covers (not checked
  against their documentation); on Windows and Linux, and in older macOS
  places such as `~/Dropbox`, they are not detected yet (Unresolved
  question 11), so a library in their folders there gets no
  confirmation; the first-run notice names them and says the same risk
  applies (RFC-0001 REQ-UI-117, 118). The confirmation says that a sync
  client can copy a live database mid-write, leaving a copy that does
  not open, and can replace files with placeholders.
- **Confirmations** (D7141-154). The app asks at every open of a synced
  or unknown location until the user confirms it, whether the location
  came from the location dialog, `VIEWSESH_HOME`, `settings.json` or an
  opened hand-over, and records the confirmation in `settings.json` as
  the SHA-256 of its checked path: the real path of its nearest existing
  ancestor joined with the rest of the location, case-folded on Windows.
  So the setting holds no path, and a location confirmed before it exists
  keeps its confirmation (REQ-SEC-515, 534). Declining or closing the
  question opens no library there and offers another location
  (REQ-SEC-537). The CLI reads those confirmations in its location
  check, and a command that would open an unconfirmed location exits 3
  unless it is given `--allow-synced`, which confirms for that one
  command and records nothing, as `--migrate` does for a migration
  (RFC-0001 REQ-CLI-017); `viewsesh diagnostics` still runs (REQ-SEC-535,
  536, REQ-CLI-113). A location the CLI opens still gets REQ-SEC-517's
  warning.

### Backups and indexers

Derived data stays out of backups and OS search indexes, and the evidence
stays in backups (D7141-133). The markers are plain files any process can
write, with the same names on every OS, plus two OS settings that need a
child process, set by the app's main process and by the CLI outside
Node's permission model:

| Mechanism | Where | Honoured by | Evidence |
| --- | --- | --- | --- |
| `CACHEDIR.TAG` | `index/`, `work/`, the cache role | Déjà Dup (Ubuntu's backup tool) and other tools of the Cache Directory Tagging Specification | research 7141-69 section 3.3 |
| `.trackerignore` | the library | GNOME LocalSearch, which skips the directory | research 7141-69 section 3.3 |
| `tmutil addexclusion <dir>` | `index/`, `work/` | Time Machine; sticky, no administrator rights, covers items created later; took 11 s on a runner | spike S4; fact check fef5-2, Q3 |
| `attrib +I` | the library and everything in it | Windows Search; new files and directories inherit the attribute | spike S3 |
| `.jsonl` log names | `logs/` | Spotlight has no importer for `.jsonl` and extracts `.log` files as text | spike S4 |
| the location itself | the cache role | Time Machine skips `~/Library/Caches`; Déjà Dup skips `~/.cache`; Windows 11 25H2's default Windows Search rules exclude `C:\Users\*\AppData\` | research 7141-69; spike S3 |

`tmutil` and `attrib` are idempotent, so running them at every library
open (REQ-SEC-520 to 522, 532, 533) repairs a library the CLI created
under the permission model.

What each OS still sees (the first-run notice says it; RFC-0001
REQ-UI-115):

- **macOS**: no marker with the same name on every OS keeps Spotlight
  out of the library, and viewsesh adds no macOS-only one under
  D7141-146 (S14). Spotlight indexes the file names and sizes in
  Application Support; it extracts no text, as neither `viewsesh.db` nor
  `.jsonl` has an importer (spike S4).
- **Windows**: no Windows backup honours `CACHEDIR.TAG`. File History and
  Windows Backup cover the user's folders, not `AppData`, so a library in
  the default place is not backed up by them; a library the user places
  in a backed-up folder is backed up whole, `index/` and `work/`
  included.
- **Linux**: Déjà Dup skips `index/`, `work/` and `~/.cache`;
  LocalSearch skips the hidden XDG directories and, by `.trackerignore`,
  a library placed elsewhere.

A backup of a live library may hold a database that does not open.
The [methodology](../docs/methodology.md#files-logs-and-copies-of-a-library)
identifies RFC-0002's hand-over (`VACUUM INTO`) as the supported copy.

### Permissions

On macOS and Linux every `mkdir` and `open` in viewsesh's code passes
0700 or 0600, which holds under Ubuntu's effective umask 002 and macOS's
022 (research 7141-69 sections 3.1 and 3.3; REQ-SEC-500, 501). SQLite
creates its files with no mode from viewsesh: under umask 022,
`node:sqlite` created `viewsesh.db` with 0644, and under umask 077 with
0600 (design review fef5-3's probe on macOS). So each process sets umask
077 on its main thread at startup (REQ-SEC-530), and RFC-0002
REQ-SEC-068's check finds owner-only files. On Windows, Node's `mode`
arguments leave no trace in the ACL, and Node can neither set nor read
an ACL without `icacls`, a child process (spike S3; research 7141-69
section 3.2). Each entry inherits its folder's ACL: under
`%LOCALAPPDATA%` on the runners that was SYSTEM, Administrators and the
user, each with full control. Runner probe 3 (S10) used an elevated
administrator account. RFC-0002 REQ-SEC-094, split from 061, specifies
inheritance (D7141-135). A library outside the profile inherits that
folder's ACL, which may grant other users access, so the app asks first
(REQ-SEC-504).

### Log records

```json
{"v":1,"ts":"2026-12-09T19:20:01.123Z","level":"info","sev":9,"proc":"utility","pid":4242,"run":"9f2c4e1d0b7a4c3e8d6f5a4b3c2d1e0f","job":"0a1b2c3d4e5f60718293a4b5c6d7e8f9","event":"ingest.done","attrs":{"sources":1200,"ms":340}}
```

| Field | Holds |
| --- | --- |
| `v` | the record format's version, `1` |
| `ts` | UTC time to the millisecond, `Z` suffix |
| `level`, `sev` | the event's level and its OpenTelemetry severity number |
| `proc` | the process kind: `main`, `utility`, `parse`, `update`, `search`, `index`, `renderer`, `export` or `cli` |
| `pid` | the OS process ID |
| `run` | 32 random hex characters chosen when the process starts |
| `job` | the writing job's ID, while one runs (RFC-0002, "One writer") |
| `event` | a registry event name, such as `ingest.done` |
| `attrs` | the event's typed attributes |

A record carries no free text: no message string and no format string,
so record content cannot enter through one (D7141-029). The levels and
severity numbers are OpenTelemetry's (research 7141-69 section 4).

### Event registry

The event registry (`packages/core/src/log/events.ts`, implemented in
`packages/core/src/logging/index.ts` at `29400c66`, S22, S23) lists each
event with its name, level, meaning, the process kinds that may send it,
and its attributes. Each attribute declares its source, and no source is a
record's text: a count or size viewsesh measured, a hash, a value from a
fixed list, or a version of viewsesh, its library or its runtimes. A
record's own fields (a harness version, a time in a record) never become
an attribute. An attribute has one of these types (REQ-LOG-006):

| Type | Values |
| --- | --- |
| `count`, `bytes`, `ms` | a non-negative safe integer |
| `bool` | `true` or `false` |
| `enum` | one of the attribute's listed strings |
| `version` | a SemVer 2.0.0 version of at most 64 characters, from viewsesh's own build or runtimes; no relayed record carries one |
| `sha256` | 64 lowercase hex characters |
| `id` | 32 lowercase hex characters (run, job and working-directory IDs) |
| `date` | `YYYY-MM-DD` |
| `locator` | a locator kind and its numbers (REQ-SEC-526) |
| `error` | `code`, `syscall` and `class`, each from a listed set (Node's and SQLite's error codes, libuv's system calls, JavaScript's error classes), and `errno` (an integer) |
| `frames` | up to 16 strings `<path>:<line>:<column>`, each path relative to the app's code root, or `<external>` |
| `os` | platform and architecture (Node's values) and the OS release (`[0-9A-Za-z._-]{1,32}`) |

This RFC's own events: `log.opened`, `log.moved`, `log.capped`,
`log.pruned`, `log.relay-rejected`, `log.relay-throttled`,
`file.flush-refused`, `process.started`, `process.gone`, `process.fatal`,
`location.checked`, `location.refused`, `markers.set` and
`library.acl-unchecked`. The logging the other RFCs require (RFC-0001
REQ-SEC-031, RFC-0002 REQ-SEC-088 and 092, RFC-0010 REQ-UPD-011 and 013,
RFC-0012's) becomes events of the registry, added with the code that
writes them. Errors keep `code`, `syscall` and `errno` because Node's
`SystemError` carries `path` and `dest` and its message quotes them
(REQ-SEC-527; research 7141-69 section 4).

### Writers, relays and files

Three processes write files, each its own, so no two processes write one
file (RFC-0002, "Library files"). The others relay typed records to their
parent over the IPC they already have: the parse process to the utility
process or the CLI, the update, search and index processes to the main
process, renderers and export windows through the preload's `log`
channel, which RFC-0001 REQ-SEC-002 checks. A process that parses hostile
input may be compromised, so the writer validates each relayed record
against the registry, size and rate, and sets its `proc` and `pid` from
the channel it came on, so a child cannot claim to be another process
(REQ-LOG-012 to 014, 033, 039); "Security and privacy" states what such a
child can still add.

The logger buffers records and appends them in the background, at least
once a second, so the main process stays within RFC-0001 REQ-STO-002's
event-loop bound; a `fatal` record is appended and flushed before exit
(REQ-LOG-028). A writer writes to the library's `logs/` while a library is
open and to the state role's `logs/` otherwise (REQ-LOG-017 to 019), so a
refused library, a failed update before the first library and the
location checks can all be diagnosed (D7141-131).

Each writer creates its files exclusively (`wx`), adding `-<n>` when an
earlier process with the same ID wrote that day, and closes its file at
each UTC midnight, idle or not (REQ-LOG-034, 040, 041), so no live writer
holds a file of an earlier date.

Caps and retention (D7141-129): 16 MiB per file, 128 MiB per `logs/`
directory, 30 days by the date in each file's name. Pruning runs when a
writer opens its first file in a directory and at each UTC date. The age
rule deletes files more than 30 days old. The size rule deletes files of
every date but the current one, future dates included, so a clock set
back cannot keep them from counting; it goes oldest first and skips a
file modified in the last 60 seconds. Future-dated files, which a clock
set back leaves behind, sort as the newest dates and go last; the age
rule reaches them once the clock passes their date by 30 days. A file
another writer already deleted is skipped without a record. When the
current date's files alone exceed the cap, REQ-LOG-035 and 037 cap
every file opened there, so each CLI run and restarted process adds at
most one capped file of a few records (`log.opened`, `log.capped`,
`fatal`) until the next date's pruning. A cap binds the file, not the
writer: a writer that moves on from a capped file writes no `log.moved`
to it and starts its new file with `log.opened` (REQ-LOG-019, 021, 037).
Each deletion is recorded in the deleting writer's current file, which is
the next log file to be written (REQ-LOG-024). Other desktop apps cap
their logs too (fact check fef5-2, Q9).

Log pruning under D7141-129 (30-day age limit and 128 MiB directory cap)
applies strictly to non-evidence product logs. Stored evidence and
custody records stay append-only in v0.1 (RFC-0002 REQ-STO-016), and
user-controlled content deletion belongs to v0.2 (D7141-114, `#367`).

### Verbose logging

Help > Verbose Logging turns `debug` records on until the user turns it
off or the app quits, and its state is never written to a file
(REQ-LOG-009, 032), so it cannot stay on unnoticed. `debug` records
follow every rule above. The CLI's `--debug` does the same for one
command (REQ-LOG-008, REQ-CLI-104).

### Diagnostics

Help > Copy Diagnostics and `viewsesh diagnostics` give the same text,
which a user pastes into a bug report (REQ-LOG-029, REQ-CLI-110, 111):

- viewsesh version, build hash and flavour; platform, architecture and
  OS release; the Electron, Chromium, Node and SQLite versions;
- each setting's key and value, for keys in RFC-0011's settings schema
  with valid values only, since `settings.json` keeps unknown keys and
  invalid values (RFC-0001 REQ-STO-050, RFC-0011 REQ-UI-226;
  REQ-LOG-036), except `library`, given as the SHA-256 of its path and
  its location class;
- the library's schema version, the sizes of `viewsesh.db`, `index/` and
  `logs/`, and its session and record counts; for a library viewsesh
  cannot open (a newer schema, a refusal), its `application_id`,
  `user_version` and the reason only, as RFC-0002 REQ-STO-027 reads them,
  and `viewsesh diagnostics` still exits 0 (REQ-CLI-111);
- the update route and the last check's outcome (RFC-0010);
- the event, time and error code of the last 50 records of level `warn`
  or above in the current log directory.

Help > Show Logs Folder opens the log directory in the file manager with
the newest log file selected, ready to attach (REQ-LOG-031); it passes a
file because `shell.showItemInFolder` selects the item it is given and
would show a directory from its parent. The path comes from the paths
module, never from IPC or a record, which is why RFC-0011's REQ-SEC-353
lets this one menu item call `shell` ("Changes other documents need").

### CLI output

REQ-CLI-100 to 106 follow clig.dev and no-color.org (fact check fef5-2,
Q10). Standard error carries user-supplied text (paths named on the
command line), so it gets RFC-0001 REQ-CLI-005's markers (REQ-CLI-107).
The CLI parses its arguments before it opens a log, so a usage error
(exit 2) writes no log file and ends with its usage message (REQ-CLI-108,
112). The exit codes stay RFC-0001's, and `--raw` (RFC-0001 REQ-CLI-022)
concerns standard output only.

User-facing warnings (such as unavailable semantic search under RFC-0012
REQ-SRC-357, superseding REQ-SRC-255) go to CLI standard error (REQ-CLI-101,
103) rather than product logs (D8326-002, #379). Product logs record search
activity through the `search.completed` registry event with seven typed
aggregate and status attributes only (`keyword_count`, `semantic_count`,
`total_results`, `keyword_ms`, `semantic_ms`, `total_ms`, `incomplete`),
carrying zero query or record text (REQ-LOG-006, RFC-0012 REQ-SEC-474,
superseding REQ-SEC-472). Under D8326-002, Phase 6 (`159d1ddf`) amended
RFC-0012 v1.21 for REQ-SRC-357 and REQ-SEC-474 rather than altering existing
passing tests (#379, RFC-0015 REQ-PRC-017).

### Lint rules

Biome 2.6 (approved, D7141-069) enforces each ban with a must-fail
fixture (REQ-PTH-030). Each rule's `includes` names first-party code
(Terms), and a GritQL plugin's `includes` leaves out the modules a ban
allows:

| Ban | Allowed in |
| --- | --- |
| `node:os` `tmpdir` and `homedir` (named, default and namespace imports) | `paths/inputs.ts` |
| `app.getPath`, `app.setAppLogsPath` | none |
| `app.setPath` | the main process's startup module, with the resolver's results (REQ-PTH-009, 010) |
| `process.env` | `paths/inputs.ts` (which hands `VIEWSESH_HOME` and `VIEWSESH_DATA_DIR` to the library lookup); the settings module; RFC-0010's update module (`VIEWSESH_UPDATES`); the CLI's output module (`NO_COLOR`, `TERM`); the startup check of REQ-SEC-510; the child-start module, which sets a child's variables (REQ-PTH-031) and, in packaged `--cli` mode, the CLI's own before its first SQLite connection (REQ-PTH-037); the location-check module (`OneDrive*`); the marker module (`SystemRoot`) |
| `console.*`, `process.stdout.write`, `process.stderr.write` | the logger and the CLI's output module |
| `fs.mkdir`, `fs.writeFile`, `fs.open` and their forms without a `mode` | none |
| `localStorage`, `sessionStorage`, `indexedDB`, `caches`, `document.cookie` | none |
| `crashReporter`; the text `temp_store_directory` | none |

### Uniformity

Five pieces keep the platforms alike:

1. **One table.** The paths module exports the "Locations" tables, and
   `npm run check` compares them with this RFC (REQ-PTH-024, 025), so
   the code follows the RFC. A repository tool generates
   `docs/files-and-logs.md`, "Where viewsesh keeps its files", from the
   module and the event registry, and `npm run check` fails when it is
   stale (REQ-PTH-026), so the user document follows the code.
2. **One resolver**, pure, tested for all three OSes in the Linux
   pull-request job.
3. **One logger and one file helper**, which every process uses.
4. **Lint bans** on every other way to reach a path, write output or
   create a file.
5. **A file-tree probe** on each OS (Test plan) that launches the
   packaged app with fresh roots, runs the CLI, and fails on any file
   outside the tables.

## Alternatives

- `env-paths`, pino and electron-log: rejected; `env-paths`'s layout
  differs from viewsesh's on every OS, pino's transports run in worker
  threads the CLI's permission model blocks, and electron-log ships a
  remote transport and writes mode 0666 text (research 7141-69 section
  5). A resolver of about 50 lines and a writer of about 100 meet the
  no-network rule with Node's own modules.
- Roaming `%APPDATA%` on Windows and the library under
  `$XDG_CONFIG_HOME` on Linux: rejected by D7141-127 and 128.
- Logs kept forever: rejected by D7141-129; they could fill the disk the
  library lives on.
- Electron's crash reporter with uploads off: rejected by D7141-130;
  dumps can hold record text.
- The OS's own logs (Apple's unified log, the Windows Event Log,
  journald): rejected; three formats, and Event Log registration needs an
  administrator (research 7141-69 section 3.2).
- `PRAGMA temp_store = MEMORY` everywhere: rejected; it raised a
  300,000-row sort's peak memory from 60 to 86 MiB to 374 to 476 MiB,
  four to six times as much, against RFC-0002 REQ-SEC-066's 512 MiB
  (spike S2).
- `PRAGMA temp_store_directory` works in runner probe 2 (S10) but is
  deprecated, process-wide and unsafe across threads (REQ-SEC-507).
- A keyed hash for paths in logs: rejected by D7141-134; the key would
  need custody of its own.
- Setting ACLs with `icacls`: rejected by D7141-135.
- macOS `.noindex` and `.metadata_never_index` names: rejected by
  D7141-133 (the same names on every OS); neither has Apple
  documentation.
- Log messages as free text: rejected; a format string is where record
  text gets in.
- Generating this RFC's tables from the code: rejected; the RFC is the
  specification, so the check compares the code with it.

## Security and privacy

[RFC-0004](0004-threat-model.md) maps the ways record text could leave
the library to threats T20 and T25. The following controls limit that risk.

- **Logs** hold typed events only, each attribute from a declared source
  that is never a record's text, with paths and locator bytes hashed and
  errors reduced to listed codes (REQ-LOG-006, REQ-SEC-525 to 527). A
  plain SHA-256 of a path is pseudonymous: anyone who guesses the path can
  match it, and the privacy text says so (D7141-134, REQ-SEC-528). Caps
  bound the disk logs use (RFC-0004 T5).
- **Relayed records** are checked as Design, "Writers, relays and files",
  says (REQ-LOG-012 to 014, 033, 039). Residual: a compromised child can still
  encode a few bytes per record in counts and list choices, at most 100
  records a second, into a log that stays on the user's machine.
- **Temporary files** stay in owner-only working directories
  (REQ-SEC-505, 506; REQ-PTH-031 to 033, 035 to 037); umask 077 keeps
  SQLite's own files owner-only (REQ-SEC-530).
- **Crash dumps**: viewsesh writes none (REQ-SEC-509, 511). The
  OS's own handlers (macOS `.ips` reports, Windows Error Reporting,
  Ubuntu's apport) stay as the user set them and may keep process memory;
  the privacy text says so (D7141-130).
- **Backups and indexers** skip derived data (REQ-SEC-518 to 523).
  Spotlight may index file names and sizes but reads no text from them,
  as RFC-0001 REQ-UI-115's notice says (D7141-146). `viewsesh.db` stays
  in backups, unencrypted (D7141-028), as REQ-UI-017's notice says.
- **Sync and network folders** are refused or confirmed (REQ-SEC-512 to
  517, 534 to 537; D7141-154).
- **Chromium's storage** holds no record content (REQ-SEC-508), which the
  sentinel test checks.
- **Child processes** (`tmutil`, `attrib`, `mount`) run fixed system
  binaries by absolute path with argument arrays; a library path cannot
  become a shell command or an option, as it is absolute.
- **Windows ACLs** are inherited and not checked (REQ-SEC-502, 503); a
  library outside the profile is confirmed in the app and warned about in
  the CLI (REQ-SEC-504, 531).

## Test plan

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
| Repository check: the module's tables equal this RFC's, and `docs/files-and-logs.md` equals the tool's output; a changed row in either fails | REQ-PTH-024 to 026 |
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
| Packaging test: start the release artifact with each Chromium logging switch and variable: it exits with no window and the library unopened, and any file Chromium wrote before the check ran is recorded (Unresolved question 12); a bundle scan finds no `crashReporter` call; after the file-tree probe, no Windows Error Reporting registry value, apport setting or macOS crash-reporting preference changed | REQ-SEC-509 to 511 |
| Unit with injected mount tables, `statfs` results and real paths per OS, one case per row of "Location checks": the class and outcome; on Windows CI, a loopback SMB share, by its UNC path and mapped as a drive letter, is refused and a `subst` drive is not; on Linux CI, after `apt-get install nfs-kernel-server samba cifs-utils`, loopback NFS (`vers=3`, `vers=4.2`) and SMB (`-t cifs`, `-t smb3`) mounts are refused (spikes S7, S8); E2E: the refusal names the type and the CLI exits 3; the app asks at each open of an unconfirmed synced or unknown location, from the location dialog, `VIEWSESH_HOME`, `settings.json` and an opened hand-over, naming the risk, records the SHA-256 of the confirmed location's checked path in `settings.json` (the same for a location that does not exist yet and, on Windows, for another case or 8.3 spelling) and then asks no more; declining or closing the confirmation opens no library, offers another location and leaves `settings.json` unchanged; for an unconfirmed location the CLI exits 3 with an error line naming the risk and `--allow-synced`, and `viewsesh diagnostics` exits 0; after the app's confirmation, or with `--allow-synced`, the CLI opens it, warns on standard error and leaves `settings.json` unchanged; the status bar warns; a recorded run on the commander's machines with an SMB share on macOS and, on Windows, a drive mapped in Explorer by a standard user | REQ-SEC-512 to 517, 534 to 537, REQ-CLI-113 |
| Unit: `CACHEDIR.TAG` bytes and `.trackerignore` in a new library and cache role; E2E on macOS: `tmutil isexcluded` reports `index/` and `work/` excluded and `viewsesh.db` and `logs/` not; on Windows: `NotContentIndexed` on the library and a file created later; both after an app open and after a packaged `--cli` open; a spy shows each command started by absolute path, with no shell, the library open not waiting for it, and its exit code logged | REQ-SEC-518 to 523, 532, 533 |
| Packaging test: the macOS `Info.plist` holds the five usage descriptions | REQ-SEC-524 |
| Property over hostile fixtures and injected errors whose messages and paths hold sentinel strings: no log record holds a path, a locator's bytes, an error message or stack text, or a sentinel; frames are relative; a unit test reads the privacy text's sentence on path hashes | REQ-SEC-525 to 528 |
| Spy over a hand-over, an export and `verify`: no product log is read or written into them | REQ-SEC-529 |

### Implementation and evidence status (29400c66)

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

## Resolved questions

Version 1.5 answered these questions. Version 1.6 closed them.

- **Question 3, first part: does a mapped network drive resolve to a
  `\\` path?** Yes: with `fs.realpathSync.native`, a loopback share
  mapped as a drive letter by an elevated administrator gave its UNC
  path on Windows Server 2025 and Windows 11 25H2 (spike S7).
- **Question 13, macOS indexing.** D7141-133 asks for a marker with the
  same name on every OS, and none keeps Spotlight out of the library
  (Design, "Backups and indexers"). D7141-146 (RFI 7141-123): no
  macOS-only marker, and the first-run notice says that Spotlight may
  index the library's file names and sizes in Application Support and
  extracts no text (RFC-0001 REQ-UI-115).

## Unresolved questions

The open questions retain the numbers other files cite.

1. **How does iCloud's Desktop and Documents option show on disk?**
   Suggested answer: the commander checks on a Mac with it on (`ls -ld`,
   `realpath` and `statfs` of `~/Desktop` and `~/Documents`); until then
   both count as synced (fact check fef5-2, Q2).
2. **Which variables does OneDrive set?** `OneDrive`,
   `OneDriveConsumer` and `OneDriveCommercial` are not in Microsoft's
   documentation. Suggested answer: the commander prints them on a
   Windows machine signed in to OneDrive; the check uses those that
   exist.
3. **Does a drive mapped in Explorer by a standard user resolve to a
   `\\` path?** Suggested answer: the recorded run of the Test plan on
   the commander's machine settles it; until then S7's result stands.
4. **What ACL does a standard user's `%LOCALAPPDATA%` pass down?** The
   runners ran as an elevated administrator. Suggested answer: the
   commander records it on Windows 11 26H2 x64; D7141-135 stands either
   way.
5. **Do Windows 11 26H2's default Windows Search rules exclude
   `AppData`?** 25H2's do (spike S3). Suggested answer: the commander's
   machine records it; `attrib +I` covers the library either way.
6. **Squirrel's layout and its own files.** Suggested answer: the
   packaging spike records what Squirrel writes under
   `%LOCALAPPDATA%\viewsesh` with the maker's package ID `viewsesh`, and
   in `%LOCALAPPDATA%\SquirrelTemp`, in the real profile, and this RFC's
   last table names them.
7. **Does a main-process crash on Linux leave a Crashpad dump** when
   `crashReporter.start()` was never called, given `Crashpad/client_id`
   exists? Suggested answer: a spike in mission 7141-65's queue crashes
   the main process (`process.crash()`) on each OS. If a dump appears,
   that contradicts D7141-130, so the finding goes to the commander as an
   RFI, with the suggestion to keep Crashpad's handler from starting.
8. **Do working copies get a Spotlight importer** by their names?
   Suggested answer: the file-tree probe's `mdimport -t` check settles
   it; if one does, working copies take a name with no importer.
9. **The cap sizes.** Suggested answer: 16 MiB per file and 128 MiB per
   directory, revisited once real logs exist.
10. **Confirming a Windows library outside the profile** (REQ-SEC-504,
    531) is this mission's addition under D7141-135, review after.
    Suggested answer: keep it; the inherited ACL there is unknown to
    viewsesh.
11. **Other sync clients.** Dropbox, Box and Google Drive for desktop
    are not detected on Windows (Google Drive is a virtual drive whose
    `statfs` type reads 0) or Linux, nor in older macOS places such as
    `~/Dropbox`. Suggested answer: a research check reads where each
    client documents its folders on each OS, confirms the macOS
    `~/Library/CloudStorage/` path, and the check adds the rest; until
    then the first-run notice names them.
12. **Does Chromium write a log file before REQ-SEC-510's check runs?**
    The check runs in the main script, after Chromium's own logging
    starts (research 7141-69 section 3.4). Suggested answer: the
    packaging test records it; if a file appears, it goes in "Files other
    components write" and the check deletes it before it exits.

## Changes other documents need

Mission 7141-74's second pull request (#34) made the following changes,
including the RFC-0004 threat mappings, after the other open changes to
those files merged. Status labels describe the RFCs at the time (S20).
See [RFC-0000](0000-rfc-process.md#amendments) for the amendment process
(D7141-056). The v1.6 changes follow the list.

- **[RFC-0008](0008-repository-build-release.md)** (Accepted): "Naming
  conventions" replaces the user-data rows with the roles of "Locations",
  `%LOCALAPPDATA%\nobul\viewsesh` on Windows and the XDG roles on Linux,
  and adds rows for product logs, the dev directory name `viewsesh-dev`
  and the Squirrel package ID `viewsesh` (the maker's `name`);
  REQ-BLD-075's naming module is the paths module's constants; "Builds"
  notes `chrome-sandbox` and the `Info.plist` usage descriptions; the
  lint text adds this RFC's bans; "CI workflows" adds the file-tree probe
  to `platforms.yml`.
- **[RFC-0001](0001-architecture.md)** (Proposed): REQ-STO-001's default
  library is under the data role; REQ-STO-004 and 055 resolve every role
  through the paths module; REQ-STO-009 flushes where the process may
  (REQ-PTH-020 to 022); REQ-SEC-020 adds the state role's `logs/` while
  no library is open, with the permissions of RFC-0002 REQ-SEC-061 and
  094, and its test row follows; REQ-SEC-049 names locators as
  REQ-SEC-526 does; REQ-SEC-021 grants the CLI the cache role's `work/`,
  where it keeps its own `work/<id>/` and deletes stale ones
  (REQ-PTH-016, 017), the config role's directory, where the helper
  writes `settings.json`'s replacement, and, with no library, the state
  role's `logs/`, in place of the OS temporary directory; REQ-SEC-400
  grants the parse process its own `work/<id>/` under the cache role for
  SQLite's temporary files (REQ-PTH-031, 032); REQ-SEC-002 gives export
  windows the `log` channel; REQ-CLI-001 adds `diagnostics`, and
  REQ-CLI-015, 016 and 017 and REQ-STO-053 exempt it from exits 3, 6 and
  5 (REQ-CLI-111); REQ-UI-017 keeps its statement, and new REQ-UI-115 to
  118 add to the first-run notice what backups and indexers may still
  copy on each OS, Spotlight's file names and sizes on macOS included
  (D7141-146), the hand-over as the supported copy, the risk of synced
  folders, and the sync clients viewsesh does not detect; "Components"
  names the writers, the relays and each SQLite process's temporary
  directory in the cache role, kept for its life, and moves `pending/`
  from the user-data directory to the data role (the same directory on
  macOS and Windows, not on Linux), with the permissions of RFC-0002
  REQ-SEC-061 and 094; "Library location" moves `sessionData` to the
  cache role; "Security and privacy" lists this RFC's range, has the CLI
  run the location checks and set the markers before it starts again
  under the model, and cites REQ-SEC-094 for Windows.
- **[RFC-0002](0002-data-model-provenance-dedup.md)** (Proposed):
  "Library files" names log files `.jsonl` with this RFC's caps and
  retention, and adds `.trackerignore`, `index/CACHEDIR.TAG` and
  `work/CACHEDIR.TAG`, written after the rename that completes a
  creation, so a crash still leaves an interrupted creation
  (REQ-SEC-067); REQ-PRV-050's no-library location is the cache role, and
  "Library files" says that a process's SQLite temporary files sit in a
  second `work/<id>/`, under the cache role, whose path its parent chose
  (REQ-PTH-031, 032); REQ-SEC-061 keeps 0700 and 0600 on macOS and Linux,
  the new REQ-SEC-094 holds the inherited ACL on Windows, REQ-SEC-068
  does not check it on Windows, and its note on REQ-SEC-503 moves to
  "Library files"; REQ-PRV-050 no longer calls its working copies
  owner-only, since REQ-SEC-061 and 094 cover them in a library and
  REQ-SEC-500 to 502 in the cache role; REQ-STO-045 and 048
  exempt `diagnostics` from exits 5 and 6 (REQ-CLI-111); "One writer"
  places `pending/` in the data role; the network file system question
  leaves "Unresolved questions", answered by REQ-SEC-512, as mission
  7141-75's pull request 33 made it, stating the refusal in "Local disks
  only".
- **[RFC-0012](0012-search.md)** (Proposed): REQ-SRC-182 lets the search
  process write only in its own `work/<id>/` under the cache role, which
  holds its `owner.lock` and SQLite's temporary files (REQ-SEC-506,
  REQ-PTH-032, 036); the `SearchIndex` module writes `index/CACHEDIR.TAG`;
  the search and index processes relay their log records (REQ-LOG-011),
  which answers its Unresolved question 9 and the marker part of 8.
- **[RFC-0010](0010-updates.md)** (Accepted): REQ-SEC-307's `updates`
  directory moves to the cache role under the new REQ-SEC-316, 307
  superseded, with the permissions of RFC-0002 REQ-SEC-061 and 094;
  "Process" names `update-state.json` in the config role.
- **[RFC-0011](0011-user-interface.md)** (Proposed): the Help menu gains
  Show Logs Folder, Copy Diagnostics and Verbose Logging; new REQ-SEC-353
  allows Show Logs Folder's `shell.showItemInFolder` call beside an
  unchanged REQ-SEC-350; REQ-UI-202's first-run view shows RFC-0001's
  REQ-UI-115 to 118; REQ-UI-208's status bar shows REQ-SEC-516's
  warning; the library dialogs gain the refusal of REQ-SEC-512 and 513
  and the confirmations of REQ-SEC-504 and 515.
- **[RFC-0004](0004-threat-model.md)** (Proposed): a threat for record
  text leaving the library through logs, temporary files, crash dumps,
  OS indexers, backups, sync and Chromium's storage, mapped to REQ-SEC-500
  to 533 and REQ-LOG-012 to 014 and 033; T5 and T12 add the log caps and
  the log privacy rules; T2 maps RFC-0011's REQ-SEC-353, T10 and T20
  RFC-0002's REQ-SEC-094, T20 RFC-0001's REQ-UI-117 and 118, and T25
  REQ-UI-115 and 116, its residual risks naming what Spotlight and
  Windows backups still see.
- **[Methodology](../docs/methodology.md)**: where viewsesh's files are;
  that logs are not evidence and are deleted after 30 days; what a backup
  of a live library holds; that the hand-over is the supported copy and
  that its hash covers a logical copy, not the library's bytes.
- **[PRIVACY.md](../PRIVACY.md)** describes OS crash handling and
  pseudonymous path hashes (D7141-130, 134 and REQ-SEC-528). It covers
  user-only read access to downloaded updates on macOS and Linux and
  inherited folder ACLs on Windows. It explains which sync folders
  trigger confirmation, which others the first-run notice names and
  what Spotlight may index (D7141-146). Its deletion instructions list
  files other components write for viewsesh.

Version 1.6 incorporated the following changes for review 745c-5's M6
and the commander's decision D7141-154 (S15).

- **RFC-0004**: T25 maps REQ-PTH-033, and T20 maps REQ-SEC-534 to 537
  and REQ-CLI-113.
- **RFC-0001**: REQ-CLI-015's exit 3 cites REQ-SEC-535 for an unconfirmed
  synced or unknown location; the `--allow-synced` flag itself is this
  RFC's REQ-CLI-113.
- **Methodology**: the app asks at every open until the user confirms,
  declining opens no library there, and the CLI exits 3 for an
  unconfirmed location unless given `--allow-synced`, in place of "the
  CLI warns".
- **`PRIVACY.md`**: the app asks at every open until the user confirms
  and keeps each confirmation as the SHA-256 of the location's path,
  which anyone who guesses the path can match; the CLI refuses an
  unconfirmed location unless given `--allow-synced`.

[RFC-0011's library dialogs](0011-user-interface.md#screens) now cover
REQ-SEC-515 and 537. Its [settings schema](0011-user-interface.md#settings-1)
defines `confirmedLocations` for REQ-SEC-534 and 352 (S18).

The [feature list](../docs/features.json) tracks this RFC's requirements.
F-SEC-304 cites RFC-0010's REQ-SEC-316 in place of REQ-SEC-307 (S19).
The [progress log](../docs/progress.md) records acceptance (S20).
[Research 7141-69, section 9](../docs/research/7141-69-paths-logging.md#9-order-against-the-running-missions)
gives the implementation order for the paths module, logger and lint
rules (S9). At `c53166dc`, the
[logger and event registry](../packages/core/src/logging/index.ts) share
one module (S22). The generated file guide and its check remain open
under F-PTH-001 (#381).

## Sources

- S9: `docs/research/7141-69-paths-logging.md` at `e1bb7e0f`, sections
  1 to 11 and
  [Verification](../docs/research/7141-69-paths-logging.md#verification).
  The original authors read both on 2026-12-09. Verifier ccea-6-verify
  confirmed 68 claims in the underlying findings.
- S10: `docs/research/7141-74-runner-spikes.md` at `e1bb7e0f`, v1.3.
  On 2026-12-09, run 48409986532 covered probes 1 to 6 across
  `ubuntu-24.04`, `ubuntu-26.04`, `xcode-27`, `windows-2025` and
  `windows-11-arm`. Run 48423372802 covered probe 7 on both Windows
  runners and probe 8 on both Ubuntu runners.
- S11: `rfcs/0013-application-files-and-logging.md` at `e1bb7e0f`,
  v1.6, Sources. It records the 2026-12-09 fact check fef5-2 for mission
  7141-74, questions Q1 to Q10. These covered Node's `statfs`, libuv,
  `linux/magic.h`, xnu, SMBClient, Microsoft's file attribute and
  `attrib` pages, `man tmutil`, Electron 45.6.2, Chromium, Electron
  Forge 8.0.1, electron-winstaller 5.4.4, SQLite 3.54.1 in Node 26.15.0,
  Node 26's `fs` and permissions pages, VS Code, GitHub Desktop,
  Signal Desktop, clig.dev and no-color.org. The original mission report
  to the session commander is outside the repository.
- S12: `docs/research/7141-32-node-perm-spike.md` at `e1bb7e0f`,
  Node's permission model and `node:sqlite`.
- S13: `docs/decisions.md` at `1f225e1`, including D7141-127 to D7141-135.
- S14: `docs/decisions.md` at `cc577b6` (#36), D7141-146.
- S15: `docs/decisions.md` at `e1bb7e0f` (#50), D7141-154 (RFI 7141-131)
  and D7141-162, recorded with v1.6.
- S16: `rfcs/0001-architecture.md` v1.14,
  `rfcs/0002-data-model-provenance-dedup.md` v1.12,
  `rfcs/0008-repository-build-release.md` v1.11, `rfcs/0010-updates.md`
  v1.6, `rfcs/0011-user-interface.md` v1.4 and `rfcs/0012-search.md` v1.14 at
  `1f225e1`, read by the original authors on 2026-12-09.
- S17: `rfcs/README.md` at `c53166dc`, Requirement ID ranges.
- S18: `rfcs/0011-user-interface.md` at `c53166dc`, Screens and Settings.
- S19: `docs/features.json` at `c53166dc`, F-PTH-001, F-LOG-001,
  F-CLI-100, F-SEC-500 and F-SEC-304.
- S20: `docs/progress.md` at `c53166dc`, session 7141, pull requests
  #34 and #50. See `rfcs/README.md` at `b74a0392` for the statuses at #34.
- S21: `rfcs/README.md` at `b9a86b7c` and `a7070d36` (#29), the original
  `CLI` reservation and the transfer of `REQ-CLI-100` to `149`.
- S22: `packages/core/src/logging/index.ts` at `c53166dc`,
  `ProductLogger` and `LOG_EVENT_REGISTRY`.
- S23: `docs/features.json` (`F-PTH-001`, `F-LOG-001`, `F-CLI-100`,
  `F-SEC-500`), `packages/core/src/paths/index.ts`,
  `packages/core/src/paths/inputs.ts`, `packages/cli/src/location.ts`,
  `packages/core/src/search/index.ts`,
  `packages/core/src/logging/index.ts` and `packages/cli/src/index.ts`
  at `29400c66`.
