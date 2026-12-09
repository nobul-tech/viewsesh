# RFC-0013: Application files and logging

- Status: Proposed
- Created: 2026-12-09
- Authors: mission 7141-74-files-logging-rfc for session commander 7141
  (Claude Code), for the maintainer
- Supersedes:
- Superseded by:

Versions:

- v1.0 (2026-12-09, mission 7141-74-files-logging-rfc): first version,
  from research [7141-69](../docs/research/7141-69-paths-logging.md), the
  commander's answers to its nine questions (D7141-127 to 135), the runner
  spikes of [7141-74](../docs/research/7141-74-runner-spikes.md) and fact
  check fef5-2.

## Summary

Besides a library the user places, viewsesh writes four kinds of file:
settings, data (the default library and pending custody entries), logs
written while no library is open, and rebuildable caches. This RFC names
each kind's place as a role
(`config`, `data`, `state`, `cache`), gives one directory per role on each
OS, following each OS's own guidance, and puts the table in one paths
module in `packages/core` that the app and the CLI share. It specifies
product logging: JSON Lines records of typed events with no free text,
written by three processes and relayed by the others, capped and kept for
30 days. It sets the CLI's output rules, where SQLite and Chromium put
their own files, what backups and OS search indexes skip, which library
locations viewsesh refuses or asks about, and how lint rules, a file-tree
probe and generated documents keep every platform uniform.

## Motivation

The commander asked whether the RFCs say where temporary files, logs and
other app data live, and how they are named, on every platform, and how
to keep the platforms uniform (2026-12-09, objectives of mission
7141-74). Research 7141-69 answered "partly": names sat in five RFCs,
there was no logging design, Windows kept a library of tens of gigabytes
(D7141-114) in the roaming profile, and Linux kept it in the configuration
directory. It proposed this RFC and asked nine questions, which the
commander answered "103-111) yes" (2026-12-09), recorded as:

- D7141-127: every Windows file under `%LOCALAPPDATA%\nobul\viewsesh`,
  outside Squirrel's install directory.
- D7141-128: Linux by XDG role: configuration, data, state and cache.
- D7141-129: product logs are not stored content; each file and each
  `logs/` directory is capped, files older than 30 days are deleted, and
  each deletion is recorded in the next log file.
- D7141-130: release builds never start Electron's crash reporter, so
  viewsesh writes no memory dumps; the OS's own crash handlers stay as the
  user set them, and the privacy notice says so.
- D7141-131: logs written while no library is open go to the `state` role,
  under the same content rules.
- D7141-132: a library on a network file system is refused; one in a
  synced folder is used only after a warning and the user's confirmation.
- D7141-133: backups and OS indexers skip derived data (`index/`, `work/`,
  caches), and the library is marked for indexers to skip, with the same
  file names on every OS, while `viewsesh.db` stays backed up; the
  first-run notice says what the OS may still index or back up.
- D7141-134: paths in logs are plain SHA-256 hashes, documented as
  pseudonymous.
- D7141-135: on Windows, viewsesh relies on the ACL a folder inherits from
  the user's profile and sets none.

Also built on: D7141-024 (no network), 028 (no encryption at rest), 029
(record text never in logs), 047 (one SQLite library), 061 (the update
process), 085 and 101 (platforms), 114 (libraries of tens of gigabytes),
116 (the search index in `index/`), 123 (indexing always runs) and 125
(plain, positive instructions); principles P4, P6, P9, P11 and P14.

## Requirements

Terms:

- **Role**: one of `config`, `data`, `state` and `cache`, each a directory
  per OS (Design, "Locations"). The library (RFC-0002, "Library files") is
  a fifth location, chosen by the user or defaulting to the data role.
- **User-data directory**: the config role's directory, which is
  Electron's `userData`. The other RFCs' "user-data directory" means it.
- **Paths module**: `packages/core/src/paths/`, the one module that knows
  where each role lives.
- **Logger**: `packages/core/src/log/`, with the event registry
  `packages/core/src/log/events.ts`.
- **Writer**: a process that writes product log files: the main process,
  the core's utility process (RFC-0001, "Components") or the CLI process.
- **Destination a user names**: an export folder, a hand-over file, a
  `verify --log` file (RFC-0001 REQ-SEC-021) or a chosen library location.
- **Record content**: as RFC-0001 REQ-SEC-048 uses it: any text or bytes
  of a stored record, a query or a snippet.

### Roles and locations

| ID | Requirement (EARS) |
|----|--------------------|
| REQ-PTH-001 | Every file and directory viewsesh's code creates, outside the destinations a user names, shall be under a role's directory or in the library. [example] |
| REQ-PTH-002 | The paths module shall resolve each role to the directory Design, "Locations", gives for the platform it is passed. [property] |
| REQ-PTH-003 | The paths module shall take as inputs only a platform, an environment and a home directory, and read no other state. [property] |
| REQ-PTH-004 | If `XDG_CONFIG_HOME`, `XDG_DATA_HOME`, `XDG_STATE_HOME` or `XDG_CACHE_HOME` is unset, empty or not an absolute path, then on Linux the paths module shall use that variable's default from the XDG Base Directory Specification, under the home directory. [property] |
| REQ-PTH-005 | If `LOCALAPPDATA` is unset, empty or not an absolute path, then on Windows the paths module shall use `AppData\Local` under the home directory. [property] |
| REQ-PTH-006 | Where the build flavour is dev or test, the paths module shall name each role's directory `viewsesh-dev` in place of `viewsesh`. [example] |
| REQ-PTH-007 | For the same platform, environment and home directory, the app and the CLI shall resolve equal paths for every role. [property] |
| REQ-PTH-008 | The app and the CLI shall pass the paths module `process.env` and `os.homedir()`, never a path from Electron's `app.getPath`. [example] |
| REQ-PTH-009 | Before the app's `ready` event, the main process shall set Electron's `userData` to the config role's directory. [example] |
| REQ-PTH-010 | Before the app's `ready` event, the main process shall set Electron's `sessionData` to `chromium/` under the cache role. [example] |
| REQ-PTH-011 | The main process shall create each directory it sets with Electron (REQ-PTH-009, 010) before it sets it. [example] |
| REQ-PTH-012 | A child process shall take every path it uses from the process that started it, and resolve none itself. [example] |
| REQ-PTH-013 | On Windows, no file viewsesh's code writes shall be in Squirrel's install directory, `%LOCALAPPDATA%\viewsesh`. [example] |
| REQ-PTH-014 | Every file the app and the CLI cause to be created, outside the destinations a user names, shall be at a path of Design, "Locations", or of its list "Files other components write". [example] |
| REQ-PTH-015 | The renderer shall keep no state in web storage, IndexedDB, the Cache API or cookies. [example] |
| REQ-PTH-016 | With no library, a process's working directory (RFC-0002 REQ-PRV-050) shall be `work/<id>/` under the cache role, made and locked as RFC-0002, "Library files", makes one in a library. [example] |
| REQ-PTH-017 | When a process creates its `work/<id>/` under the cache role, it shall first delete each stale directory there by the rule RFC-0002 REQ-SEC-091 applies in a library's `work/`. [example] |

### Names

| ID | Requirement (EARS) |
|----|--------------------|
| REQ-PTH-018 | Each file and directory name viewsesh's code creates shall match `[a-z0-9][a-z0-9._-]{0,127}`, except `CACHEDIR.TAG` and `.trackerignore`, whose names their tools fix. [property] |
| REQ-PTH-019 | Each name the paths module gives to an entry below a role's directory shall be the same on every OS. [property] |

### Writing whole files

| ID | Requirement (EARS) |
|----|--------------------|
| REQ-PTH-020 | viewsesh shall replace each whole file it keeps outside a SQLite database (`settings.json`, pending custody entries, `update-state.json`) through one helper that writes a new file beside it, tries to flush it, closes it and renames it over the old one. [example] |
| REQ-PTH-021 | If the helper's flush fails with `ERR_ACCESS_DENIED` (Node's permission model), then the helper shall complete the write without the flush and log `file.flush-refused` once per process. [example] |
| REQ-PTH-022 | If the helper's flush fails with any other error, then the helper shall leave the old file in place and fail the write. [example] |
| REQ-PTH-023 | If, on Windows, a rename or delete by the helper fails with `EPERM`, `EBUSY` or `EACCES`, then the helper shall retry it up to 10 times, 25 ms apart, before it fails. [example] |

### Uniformity

| ID | Requirement (EARS) |
|----|--------------------|
| REQ-PTH-024 | The paths module shall export the tables of Design, "Locations", with each entry's role, per-OS template, writing process, modes, retention, backup and whether it may hold record content. [example] |
| REQ-PTH-025 | `npm run check` shall fail when the paths module's exported tables differ from this RFC's "Locations" tables. [example] |
| REQ-PTH-026 | `npm run check` shall fail when `docs/files-and-logs.md` differs from what a repository tool generates from the paths module's tables and the event registry. [example] |
| REQ-PTH-027 | Outside the paths module, first-party code shall call none of `os.tmpdir()`, `os.homedir()`, `app.getPath`, `app.setPath` and `app.setAppLogsPath`. [example] |
| REQ-PTH-028 | Outside the modules Design, "Lint rules", lists, first-party code shall not read `process.env`. [example] |
| REQ-PTH-029 | Outside the paths module and the helper of REQ-PTH-020, first-party code shall pass an explicit `mode` to every call that creates a file or directory. [example] |
| REQ-PTH-030 | Each ban of REQ-PTH-015, 027 to 029, REQ-LOG-030, REQ-SEC-507 and 509 shall be a Biome rule or GritQL plugin with a must-fail fixture. [example] |

### Log records

| ID | Requirement (EARS) |
|----|--------------------|
| REQ-LOG-001 | Each product log file shall be UTF-8 JSON Lines: one JSON object per line, each line ending in one `\n`, with no byte order mark. [property] |
| REQ-LOG-002 | Each log record shall hold the fields `v`, `ts`, `level`, `sev`, `proc`, `pid`, `run` and `event` of Design, "Log records", and no field but those, `job` and `attrs`. [property] |
| REQ-LOG-003 | Each record's `ts` shall be its UTC time to the millisecond, in the form `YYYY-MM-DDTHH:MM:SS.mmmZ`. [property] |
| REQ-LOG-004 | Each record's `event` shall name an event of the event registry, and its `level` shall be the level the registry gives that event. [property] |
| REQ-LOG-005 | Each record's `attrs` shall match its event's schema in the registry. [property] |
| REQ-LOG-006 | The registry shall give attributes only the value types of Design, "Event registry". [example] |
| REQ-LOG-007 | The logger shall use the levels `debug`, `info`, `warn`, `error` and `fatal`, with `sev` 5, 9, 13, 17 and 21. [example] |
| REQ-LOG-008 | Writers shall write records of level `info` and above, and `debug` records only while verbose logging is on (REQ-LOG-009) or the CLI runs with `--debug`. [example] |
| REQ-LOG-009 | The app shall keep verbose logging on from the moment the user turns it on until the app quits, and store it in no file. [example] |

### Writers and relays

| ID | Requirement (EARS) |
|----|--------------------|
| REQ-LOG-010 | Only the main process, the core's utility process and the CLI's process shall write product log files. [example] |
| REQ-LOG-011 | Each other process (parse, update, search, index, renderer and export window) shall send its records, over the IPC it already has, to the process that started it, a renderer's and an export window's going to the main process; that process writes them. [example] |
| REQ-LOG-012 | A writer shall keep a relayed record's `proc`, `pid` and `run`. [example] |
| REQ-LOG-013 | If a relayed record fails its event's schema, names an event the registry does not allow that process kind to send, or exceeds 4 KiB, then the writer shall drop it and log `log.relay-rejected` with the sender's process kind. [property] |
| REQ-LOG-014 | If one process relays more than 100 records within one second, then the writer shall drop the rest of that second's records from it and log `log.relay-throttled` with the number dropped. [example] |

### Log files

| ID | Requirement (EARS) |
|----|--------------------|
| REQ-LOG-015 | Each writer shall write only its own log files, named `viewsesh-<UTC date>-<process kind>-<pid>.jsonl`, and start a new file at each new UTC date. [example] |
| REQ-LOG-016 | Each log file's first record shall be `log.opened`, holding the app version, build hash, platform, architecture, OS release and process kind. [example] |
| REQ-LOG-017 | While a library is open, a writer shall write its log files in the library's `logs/` directory. [example] |
| REQ-LOG-018 | While no library is open, a writer shall write its log files in `logs/` under the state role (D7141-131). [example] |
| REQ-LOG-019 | When a writer moves to another log directory, it shall end the file it leaves with `log.moved`, holding the SHA-256 of the new directory's path. [example] |
| REQ-LOG-020 | When a log file reaches 16 MiB, its writer shall write `log.capped` as that file's last record. [example] |
| REQ-LOG-021 | After a writer caps a file (REQ-LOG-020), it shall write no record but `fatal` records until the next UTC date. [example] |
| REQ-LOG-022 | When a writer opens its first file in a `logs/` directory, and at each new UTC date, it shall delete each log file there whose name's date is more than 30 days before the current UTC date (D7141-129). [example] |
| REQ-LOG-023 | If, when REQ-LOG-022 runs, the log files of a `logs/` directory total more than 128 MiB, then the writer shall delete log files of earlier UTC dates, oldest date first, until the total is at most 128 MiB or no file of an earlier date remains. [example] |
| REQ-LOG-024 | When a writer deletes a log file, it shall log `log.pruned`, with that file's date, process kind and size, in its own current file (D7141-129). [example] |
| REQ-LOG-025 | A writer shall delete, in a `logs/` directory, only files whose names match REQ-LOG-015's pattern. [property] |

### Failures and diagnostics

| ID | Requirement (EARS) |
|----|--------------------|
| REQ-LOG-026 | If a writer meets an uncaught exception or an unhandled rejection, then it shall log `process.fatal` before it exits. [example] |
| REQ-LOG-027 | When a child process exits unexpectedly, the process that started it shall log `process.gone` with the child's process kind, its exit code or signal and Electron's reason where there is one. [example] |
| REQ-LOG-028 | The logger shall flush each `fatal` record before the process exits, where the process may flush (REQ-PTH-021). [example] |
| REQ-LOG-029 | Diagnostics (the app's Copy Diagnostics and `viewsesh diagnostics`) shall hold only the fields of Design, "Diagnostics". [property] |
| REQ-LOG-030 | Outside the logger and the CLI's output module, first-party code shall call no `console` method, `process.stdout.write` or `process.stderr.write`. [example] |
| REQ-LOG-031 | The app's Show Logs Folder command shall reveal the current log directory, as the paths module gives it, through `shell.showItemInFolder`. [example] |

### Command line output

| ID | Requirement (EARS) |
|----|--------------------|
| REQ-CLI-100 | The CLI shall write to standard output only the command's result: its JSON lines, listings, verification results and the paths of the files it wrote. [example] |
| REQ-CLI-101 | The CLI shall write its messages, progress, warnings and errors to standard error. [example] |
| REQ-CLI-102 | Unless `--debug` is given, the CLI's lines on standard error shall carry no level label, timestamp or process ID. [example] |
| REQ-CLI-103 | While `--quiet` or `-q` is given, the CLI shall write to standard error only its error lines. [example] |
| REQ-CLI-104 | While `--debug` is given, the CLI shall also write each log record it writes to standard error, one per line. [example] |
| REQ-CLI-105 | The CLI shall show progress only while standard error is a terminal and `--quiet` is not given. [example] |
| REQ-CLI-106 | The CLI shall colour a stream only while that stream is a terminal, `NO_COLOR` is unset or empty, `TERM` is not `dumb` and `--no-color` is not given. [property] |
| REQ-CLI-107 | The CLI shall write every line on standard error with the markers of RFC-0001 REQ-CLI-005. [property] |
| REQ-CLI-108 | When the CLI exits with a code other than 0, its last line on standard error shall give the path of its log file. [example] |
| REQ-CLI-109 | Every CLI command shall accept `--quiet`, `-q`, `--debug` and `--no-color`. [example] |
| REQ-CLI-110 | `viewsesh diagnostics` shall write the diagnostics of Design, "Diagnostics", to standard output. [example] |
| REQ-CLI-111 | `viewsesh diagnostics` shall run, and exit 0, with no library. [example] |

### Security

IDs REQ-SEC-500 to 549 (README, "Requirement ID ranges").

| ID | Requirement (EARS) |
|----|--------------------|
| REQ-SEC-500 | On macOS and Linux, viewsesh shall create each directory under a role or in the library with mode 0700, passed to the call that creates it. [example] |
| REQ-SEC-501 | On macOS and Linux, viewsesh shall create each file under a role or in the library with mode 0600, passed to the call that creates it. [example] |
| REQ-SEC-502 | On Windows, viewsesh shall set no ACL on what it creates, so each entry inherits the ACL of the folder it is in (D7141-135). [example] |
| REQ-SEC-503 | When a library opens on Windows, viewsesh shall log `library.acl-unchecked` in place of RFC-0002 REQ-SEC-068's check. [example] |
| REQ-SEC-504 | If a library location chosen in the app on Windows is outside the user's profile directory (`%USERPROFILE%`), then the app shall ask the user to confirm it, saying that its ACL comes from the folder it is in. [example] |
| REQ-SEC-505 | viewsesh's code shall create no file in the OS temporary directory. [example] |
| REQ-SEC-506 | Each process that opens a database with `node:sqlite` shall keep SQLite's temporary files in its own `work/<id>/` directory. [example] |
| REQ-SEC-507 | viewsesh shall not set `PRAGMA temp_store_directory`. [example] |
| REQ-SEC-508 | No file that viewsesh's processes write, outside the library's `viewsesh.db` files, its `index/` and `work/` directories, the cache role's `work/` and the destinations a user names, shall hold record content. [example] |
| REQ-SEC-509 | Release builds shall not call `crashReporter.start()` (D7141-130). [example] |
| REQ-SEC-510 | If a release build starts with an `--enable-logging`, `--log-file` or `--log-net-log` switch, or with `ELECTRON_ENABLE_LOGGING` or `ELECTRON_LOG_FILE` set, then it shall exit before it opens a window or the library. [example] |
| REQ-SEC-511 | viewsesh shall change no OS crash-reporting setting (Windows Error Reporting, apport, macOS crash reporting). [example] |
| REQ-SEC-512 | If a library location is on a network file system (Design, "Location checks"), then viewsesh shall refuse it (D7141-132). [example] |
| REQ-SEC-513 | If viewsesh refuses a library location under REQ-SEC-512, then it shall say so, naming the file-system type it found. [example] |
| REQ-SEC-514 | If viewsesh refuses a library location under REQ-SEC-512, then the CLI shall exit 3. [example] |
| REQ-SEC-515 | When the user chooses a library location that Design, "Location checks", classes as synced or unknown, the app shall ask the user to confirm it, naming the risk (D7141-132). [example] |
| REQ-SEC-516 | While the open library is in a location classed as synced or unknown, the app's status bar shall say so. [example] |
| REQ-SEC-517 | When the CLI opens a library in a location classed as synced or unknown, it shall write a warning to standard error. [example] |
| REQ-SEC-518 | The library's `index/` and `work/` directories and the cache role's directory shall each hold a `CACHEDIR.TAG` file that begins with the 43-byte signature of the Cache Directory Tagging Specification (D7141-133). [example] |
| REQ-SEC-519 | The library directory shall hold an empty `.trackerignore` file (D7141-133). [example] |
| REQ-SEC-520 | When the app opens a library on macOS, the main process shall exclude the library's `index/` and `work/` directories from Time Machine with `tmutil addexclusion`, without `-p` (D7141-133). [example] |
| REQ-SEC-521 | When the app opens a library on Windows, the main process shall set the not-content-indexed attribute on the library directory and on everything in it with `attrib +I` (D7141-133). [example] |
| REQ-SEC-522 | The main process shall start the commands of REQ-SEC-520 and 521 by absolute path (`/usr/bin/tmutil`, `%SystemRoot%\System32\attrib.exe`), without a shell, with an argument list and in the background, and log each outcome. [example] |
| REQ-SEC-523 | No marker or exclusion shall cover `viewsesh.db`, its `-wal` and `-shm` files or `logs/` (D7141-133). [example] |
| REQ-SEC-524 | The macOS app's `Info.plist` shall describe, for the OS's consent prompts, why viewsesh reads the Desktop, Documents and Downloads folders and removable and network volumes. [example] |
| REQ-SEC-525 | A log record shall hold a file-system path only as the SHA-256 of the path's OS bytes (RFC-0002 REQ-SEC-062). [property] |
| REQ-SEC-526 | A log record shall name a record's locator only by its kind and its numbers (line, byte offset, rowid), and any locator bytes, such as a `sqlite-kv` key, only by their SHA-256. [property] |
| REQ-SEC-527 | A log record shall describe an error only by its `code`, `syscall` and `errno`, its class name from the registry's list and its stack frames as paths relative to the app's code root, never by its message or stack text. [property] |
| REQ-SEC-528 | The bundled privacy text shall say that log records hold paths as plain SHA-256 hashes, which anyone who guesses a path can match (D7141-134). [example] |
| REQ-SEC-529 | No hand-over, export or verification shall read or include a product log. [example] |

## Design

### Amendments to RFC-0000

As RFC-0008 did for `BLD`: `PTH` (application paths and files) and `LOG`
(product logging) join RFC-0000's requirement areas, and RFC-0013 takes
`REQ-CLI-100` to `149` from the `REQ-CLI` area that `rfcs/README.md`
reserved whole for RFC-0001.

### Locations

Roles, per OS (D7141-127, 128). `~` is the home directory the paths
module is passed; on Linux each `$XDG_*` stands for the variable or its
default (REQ-PTH-004).

| Role | macOS | Windows | Linux |
|------|-------|---------|-------|
| `config` | `~/Library/Application Support/viewsesh` | `%LOCALAPPDATA%\nobul\viewsesh` | `$XDG_CONFIG_HOME/viewsesh` (`~/.config/viewsesh`) |
| `data` | `~/Library/Application Support/viewsesh` | `%LOCALAPPDATA%\nobul\viewsesh` | `$XDG_DATA_HOME/viewsesh` (`~/.local/share/viewsesh`) |
| `state` | `~/Library/Application Support/viewsesh` | `%LOCALAPPDATA%\nobul\viewsesh` | `$XDG_STATE_HOME/viewsesh` (`~/.local/state/viewsesh`) |
| `cache` | `~/Library/Caches/viewsesh` | `%LOCALAPPDATA%\nobul\viewsesh\cache` | `$XDG_CACHE_HOME/viewsesh` (`~/.cache/viewsesh`) |

Entries below the roles:

| Entry | Role | Written by | Kept | Backed up | Record content |
|-------|------|------------|------|-----------|----------------|
| `settings.json` | config | main process | until changed | yes | no |
| `updates-off` (RFC-0010 REQ-UPD-004) | config | the user | until removed | yes | no |
| `update-state.json`: the highest verified version per key ID (RFC-0010, "Process") | config | main process, for the update process | until changed | yes | no |
| Electron's single-instance lock files | config | Electron | while the app runs | n/a | no |
| `library/`: the default library (RFC-0001 REQ-STO-001) | data | utility process, CLI | always | `viewsesh.db` and `logs/` yes; `index/` and `work/` no | yes |
| `pending/<id>.json`: pending `process-exit` entries (RFC-0001, "Components") | data | main process | until appended | yes | no |
| `logs/`: product logs while no library is open | state | writers | 30 days, capped | yes | no |
| `chromium/`: Electron's `sessionData` | cache | Electron | may be purged | no | no (REQ-SEC-508) |
| `updates/`: update downloads (RFC-0010 REQ-SEC-307) | cache | update process | until installed or failed | no | no |
| `work/<id>/`: working directories with no library | cache | the process that owns it | deleted after use | no | yes |
| `CACHEDIR.TAG` | cache | main process, CLI | always | n/a | no |

"Backed up" says whether viewsesh leaves an entry to the OS's backups
(yes) or keeps it out of them (no); whether a backup covers a location at
all is the user's and the OS's choice.

Entries this RFC adds in the library (RFC-0002 names the others):

| Entry | Written by | Purpose |
|-------|------------|---------|
| `.trackerignore` | `Store` module, at creation | GNOME LocalSearch skips the library (REQ-SEC-519) |
| `index/CACHEDIR.TAG` | RFC-0012's `SearchIndex` module | backups that honour the tag skip the search index (REQ-SEC-518) |
| `work/CACHEDIR.TAG` | `Store` module, at creation | backups that honour the tag skip working copies (REQ-SEC-518) |
| `logs/viewsesh-<UTC date>-<process kind>-<pid>.jsonl` | writers | product logs (REQ-LOG-015); RFC-0002's `.log` name becomes `.jsonl` |

Files other components write for viewsesh's processes (REQ-PTH-014;
spike S6 of [7141-74](../docs/research/7141-74-runner-spikes.md)):

| OS | Path | Written by |
|----|------|------------|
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
  holding the single-instance lock and `settings.json`; the library lives
  in the data role and Chromium's storage in the cache role.
- **The user-data directory** is the config role on all three OSes, so
  RFC-0001 REQ-STO-023's one instance per user-data directory and
  RFC-0010 REQ-UPD-004's `updates-off` keep their meaning.
- **No file moves.** No release has shipped, so no library or setting
  exists at the old places.

### The resolver

`resolvePaths({ platform, env, homedir, flavour })` is a pure function in
`packages/core/src/paths/` that builds each OS's paths with `path.posix`
or `path.win32` explicitly, so the Linux pull-request job tests all three
OSes' tables (REQ-PTH-002 to 006). Its per-OS files follow RFC-0008's
`<name>.darwin.ts`, `.win32.ts` and `.linux.ts` convention; being pure,
they also run on every OS's CI. It takes its inputs from `process.env` and
`os.homedir()`, never from `app.getPath`: spike S6 found that on macOS and
Windows `app.getPath('home')` and `app.getPath('appData')` ignore `HOME`
and `APPDATA`, so a resolver fed by them would differ between the app and
the CLI in tests, and in any environment that sets those variables
(REQ-PTH-007, 008).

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
(REQ-PTH-021): the rename still leaves one whole file after a crash of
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
library. A parent that starts a process opening `node:sqlite` creates
that process's `work/<id>/` and sets, in its environment,
`SQLITE_TMPDIR` and `TMPDIR` to it on macOS and Linux, or `TMP` and `TEMP`
on Windows, where SQLite 3.54.1 follows `TMP` and Node's `os.tmpdir()`
follows `TEMP` (spikes S2 and S3). The child takes the directory's
`owner.lock` at start, within RFC-0002 REQ-SEC-091's 60 seconds. A
process with no parent to set them (the CLI in packaged `--cli` mode) sets
them in its own environment before its first connection; SQLite reads
the variables on each temporary file (fact check fef5-2, Q7), and
REQ-SEC-506's test proves it. Two other ways were measured and not
taken: `PRAGMA temp_store_directory` works but is deprecated, process-wide
and not thread-safe (REQ-SEC-507), and `PRAGMA temp_store = MEMORY` raised
a 300,000-row sort's peak memory from 60 to 86 MiB to 374 to 476 MiB,
against RFC-0002 REQ-SEC-066's 512 MiB.

### Electron and Chromium

- `sessionData` under the cache role holds `Local State` and Chromium's
  caches, in `--cli` mode too (S6). The renderer stores nothing there that
  must survive (REQ-PTH-015), so a purged cache loses nothing.
- Release builds never start the crash reporter (REQ-SEC-509): Crashpad
  then starts only on request, writes no dump and registers no Windows
  Error Reporting helper (research 7141-69 section 3.4; fact check
  fef5-2, Q5). On Linux, Crashpad still writes `Crashpad/client_id`
  under `userData` (S6), a 36-byte identifier, listed above. Nothing calls
  `app.getPath('crashDumps')` or `app.getPath('logs')`, each of which
  creates a directory (fef5-2, Q5; REQ-PTH-027).
- Chromium's logging switches and variables (REQ-SEC-510) would write
  Chromium's own log to a file; a release build treats them as RFC-0001
  REQ-SEC-019 treats debugging switches.
- On Linux the `.deb` installs `chrome-sandbox` owned by root with mode
  4755; CI runs the unpacked build with `--no-sandbox`, which S6 needed on
  `ubuntu-24.04`.
- Spellcheck stays off (RFC-0001 REQ-SEC-001): left on, Electron on Linux
  downloaded a dictionary into `sessionData` within 5 seconds (S6).

### Location checks

Each check reads the nearest existing ancestor of the location with
`fs.statfsSync` and `fs.realpathSync.native`, so it needs no child
process and runs in the CLI under its read grant. It classes a location:

| Class | macOS | Windows | Linux | Outcome |
|-------|-------|---------|-------|---------|
| network | `statfs` type 2 (NFS, fixed in the kernel) | the real path starts with `\\` (a share, or a mapped network drive) | `statfs` type NFS `0x6969`, SMB `0x517B`, CIFS `0xFF534D42`, SMB2 `0xFE534D42`, 9p `0x01021997`, AFS `0x5346414F` or `0x6B414653`, Ceph `0x00C36400`, Coda `0x73757245`, NCP `0x564C` | refused (REQ-SEC-512 to 514) |
| synced | under `~/Library/Mobile Documents/`, `~/Library/CloudStorage/`, `~/Desktop` or `~/Documents` | under the value of `OneDrive`, `OneDriveConsumer` or `OneDriveCommercial`, where set and absolute | none known | confirmed (REQ-SEC-515 to 517) |
| unknown | a `statfs` type other than the home directory's volume's | none | FUSE `0x65735546` (sshfs, rclone and gvfs, but also local ones) | confirmed |
| local | otherwise | otherwise | otherwise | none |

Sources: Linux magic numbers from `linux/magic.h`; macOS NFS's fixed
number and smbfs's load-order number from the kernel and SMBClient
sources; Node's `statfs.type` is always 0 on Windows (fact check fef5-2,
Q1; spike S1 read 0 too). On macOS, SMB and other network mounts get a
number assigned at load time, so they fall in "unknown" and are
confirmed, not refused. `~/Desktop` and `~/Documents` count as synced
because iCloud's Desktop and Documents option syncs them, and how it
shows on disk is not yet known (Unresolved questions). The confirmation
says that a sync client can copy a live database mid-write, leaving a
copy that does not open, and can replace files with placeholders.

The checks run when a location is chosen, when a library is created or a
hand-over opened there, and when a library opens; a library on a
network file system that opened before (a share mounted on a once local
path) is refused at its next open.

### Backups and indexers

Derived data stays out of backups and OS search indexes, and the evidence
stays in backups (D7141-133). The markers are plain files any process can
write, with the same names on every OS, plus two OS settings only the
app's main process sets, since the CLI under the permission model starts
no child process but its parse process:

| Mechanism | Where | Honoured by | Evidence |
|-----------|-------|-------------|----------|
| `CACHEDIR.TAG` | `index/`, `work/`, the cache role | Déjà Dup (Ubuntu's backup tool) and other tools of the Cache Directory Tagging Specification | research 7141-69 section 3.3 |
| `.trackerignore` | the library | GNOME LocalSearch, which skips the directory | research 7141-69 section 3.3 |
| `tmutil addexclusion <dir>` | `index/`, `work/` | Time Machine; sticky, no administrator rights, covers items created later; took 11 s on a runner | spike S4; fact check fef5-2, Q3 |
| `attrib +I` | the library and everything in it | Windows Search; new files and directories inherit the attribute | spike S3 |
| `.jsonl` log names | `logs/` | Spotlight has no importer for `.jsonl` and extracts `.log` files as text | spike S4 |
| the location itself | the cache role | Time Machine skips `~/Library/Caches`; Déjà Dup skips `~/.cache`; Windows 11 25H2's default Windows Search rules exclude `C:\Users\*\AppData\` | research 7141-69; spike S3 |

The main process runs `/usr/bin/tmutil` and
`%SystemRoot%\System32\attrib.exe` with argument arrays, never a shell,
after each library open, in the background, and logs each exit code
(REQ-SEC-520 to 522). Both are idempotent, so running them at every open
repairs a library the CLI created. Spotlight's metadata (file names,
sizes) still indexes Application Support; `viewsesh.db` has no Spotlight
importer, and the first-run notice says what the OS may still index or
back up (RFC-0001 REQ-UI-017, "Changes other documents need"). A backup
of a live library may hold a database that does not open; RFC-0002's
hand-over (`VACUUM INTO`) is the supported copy (the methodology, same
section).

### Permissions

On macOS and Linux every `mkdir` and `open` passes 0700 or 0600, which
holds under Ubuntu's effective umask 002 and macOS's 022 (research
7141-69 sections 3.1 and 3.3; REQ-SEC-500, 501). On Windows, Node's
`mode` arguments leave no trace in the ACL, and Node can neither set nor
read an ACL without `icacls`, a child process (spike S3; research 7141-69
section 3.2). Each entry inherits its folder's ACL: under
`%LOCALAPPDATA%` on the runners that was SYSTEM, Administrators and the
user, each with full control (S3, under an elevated administrator
account). That is RFC-0002 REQ-SEC-061's Windows clause (D7141-135). A
library outside the profile inherits that folder's ACL, which may grant
other users access, so the app asks first (REQ-SEC-504).

### Log records

```json
{"v":1,"ts":"2026-12-09T19:20:01.123Z","level":"info","sev":9,"proc":"utility","pid":4242,"run":"9f2c4e1d0b7a4c3e8d6f5a4b3c2d1e0f","job":"0a1b2c3d4e5f60718293a4b5c6d7e8f9","event":"ingest.done","attrs":{"sources":1200,"ms":340}}
```

| Field | Holds |
|-------|-------|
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

`packages/core/src/log/events.ts` lists each event with its name, level,
meaning, the process kinds that may send it, and its attributes. An
attribute has one of these types (REQ-LOG-006):

| Type | Values |
|------|--------|
| `count`, `bytes`, `ms` | a non-negative safe integer |
| `bool` | `true` or `false` |
| `enum` | one of the attribute's listed strings |
| `version` | a SemVer 2.0.0 version of at most 64 characters |
| `sha256` | 64 lowercase hex characters |
| `id` | 32 lowercase hex characters (run, job and working-directory IDs) |
| `date` | `YYYY-MM-DD` |
| `locator` | a locator kind and its numbers (REQ-SEC-526) |
| `error` | `code` (`[A-Z][A-Z0-9_]{0,63}`), `syscall` (from a listed set), `errno` (an integer) and `class` (from a listed set) |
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
against the registry, size and rate (REQ-LOG-013, 014): the worst it can
add is a bounded number of well-formed records.

The logger buffers records and appends them in the background, at least
once a second, so the main process stays within RFC-0001 REQ-STO-002's
event-loop bound; a `fatal` record is appended and flushed before exit
(REQ-LOG-028). A writer writes to the library's `logs/` while a library is
open and to the state role's `logs/` otherwise (REQ-LOG-017 to 019), so a
refused library, a failed update before the first library and the
location checks can all be diagnosed (D7141-131).

Caps and retention (D7141-129): 16 MiB per file, 128 MiB per `logs/`
directory, 30 days by the date in each file's name. Pruning runs when a
writer opens its first file in a directory and at each UTC date; it
deletes only files of earlier dates, so no live writer's file goes, and a
file another writer already deleted is skipped without a record. Each
deletion is recorded in the deleting writer's current file, which is the
next log file to be written (REQ-LOG-024). For comparison, VS Code caps
each log at 5 MB with five backups, GitHub Desktop keeps 14 daily files
and Signal Desktop three daily rotations (fact check fef5-2, Q9; research
7141-69 section 4).

### Verbose logging

Help > Verbose Logging turns `debug` records on until the app quits and is
never written to `settings.json` (REQ-LOG-009), so it cannot stay on
unnoticed. `debug` records follow every rule above. The CLI's `--debug`
does the same for one command (REQ-LOG-008, REQ-CLI-104).

### Diagnostics

Help > Copy Diagnostics and `viewsesh diagnostics` give the same text,
which a user pastes into a bug report (REQ-LOG-029, REQ-CLI-110, 111):

- viewsesh version, build hash and flavour; platform, architecture and
  OS release; the Electron, Chromium, Node and SQLite versions;
- each setting's key and value, except `library`, given as the SHA-256 of
  its path and its location class;
- the library's schema version, the sizes of `viewsesh.db`, `index/` and
  `logs/`, and its session and record counts;
- the update route and the last check's outcome (RFC-0010);
- the event, time and error code of the last 50 records of level `warn`
  or above in the current log directory.

Help > Show Logs Folder reveals the log directory in the file manager, so
the user can attach logs (REQ-LOG-031). The path comes from the paths
module, never from IPC or a record, which is why RFC-0011 REQ-SEC-350
gains this one exception ("Changes other documents need").

### CLI output

The CLI follows clig.dev and no-color.org (fact check fef5-2, Q10):
results on standard output, every message on standard error, no level
labels by default, `--quiet` for errors only, `--debug` for log records,
progress only on a terminal, and colour only where every condition of
REQ-CLI-106 holds. Standard error carries user-supplied text (paths named
on the command line), so it gets RFC-0001 REQ-CLI-005's markers
(REQ-CLI-107). The exit codes stay RFC-0001's.

### Lint rules

Biome 2.6 (approved, D7141-069) enforces each ban with a must-fail
fixture (REQ-PTH-030), scoped by GritQL plugin `includes` where a module
is allowed:

| Ban | Allowed in |
|-----|------------|
| `node:os` `tmpdir` and `homedir` (named, default and namespace imports); `app.getPath`, `app.setPath`, `app.setAppLogsPath` | the paths module; the main process's startup module calls `app.setPath` with its results |
| `process.env` | the paths module, the settings module, RFC-0010's update module (`VIEWSESH_UPDATES`), the CLI's output module (`NO_COLOR`, `TERM`) and the startup check of REQ-SEC-510 |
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
- `PRAGMA temp_store = MEMORY` everywhere: rejected; four to six times the
  peak memory of a large sort (spike S2).
- `PRAGMA temp_store_directory`: rejected; deprecated, process-wide and
  not thread-safe (S2; REQ-SEC-507).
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

RFC-0013 owns REQ-SEC-500 to 549. Its subject is record text leaving the
library by side doors, a threat RFC-0004 gains ("Changes other documents
need"):

- **Logs** hold typed events only, with paths and locator bytes hashed
  and errors reduced to codes (REQ-SEC-525 to 527). A plain SHA-256 of a
  path is pseudonymous: anyone who guesses the path can match it, and the
  privacy text says so (D7141-134, REQ-SEC-528). Caps bound the disk logs
  use (RFC-0004 T5).
- **Temporary files** stay in owner-only working directories
  (REQ-SEC-505, 506).
- **Crash dumps** are not written by viewsesh (REQ-SEC-509, 511). The
  OS's own handlers (macOS `.ips` reports, Windows Error Reporting,
  Ubuntu's apport) stay as the user set them and may keep process memory;
  the privacy text says so (D7141-130).
- **Backups and indexers** skip derived data (REQ-SEC-518 to 523), and
  Spotlight reads no log text. `viewsesh.db` stays in backups,
  unencrypted (D7141-028), as RFC-0001 REQ-UI-017's notice says.
- **Sync and network folders** are refused or confirmed (REQ-SEC-512 to
  517).
- **Chromium's storage** holds no record content (REQ-SEC-508), which the
  sentinel test checks.
- **Relayed records** from a compromised child are validated, sized and
  rate-limited (REQ-LOG-013, 014).
- **Child processes** for the markers run fixed system binaries by
  absolute path with argument arrays; a library path cannot become a
  shell command or an option, as it is absolute.
- **Windows ACLs** are inherited and not checked (REQ-SEC-502, 503); a
  library outside the profile is confirmed first (REQ-SEC-504).

## Test plan

| Layer | Proves |
|-------|--------|
| Unit in the Linux pull-request job, table-driven over generated environments (each XDG variable and `LOCALAPPDATA` unset, empty, relative and absolute; home directories with spaces and non-ASCII names) for all three platforms and both flavours: each role's path; the same inputs give the same output; no read of any other state (a spy on `process.env`, `os` and `fs`) | REQ-PTH-002 to 006 |
| Property over generated inputs: names below the roles match the pattern and are the same on every platform | REQ-PTH-018, 019 |
| Unit: the CLI's entry and the main process's startup module resolve equal tables for injected inputs; a spy shows no `app.getPath` call | REQ-PTH-007, 008 |
| File-tree probe on each OS in `platforms.yml` (RFC-0008 REQ-BLD-079), with the packaged app and fresh `HOME`, `USERPROFILE`, `LOCALAPPDATA`, `APPDATA`, `XDG_*` and temporary variables: start the app, open and close a window, crash a renderer, quit; run the CLI's `ingest`, `verify`, `export` and `diagnostics`; then every created path is in the "Locations" tables or "Files other components write"; `userData` and `sessionData` are set before `ready`; on macOS and Linux directories read 0700 and files 0600; on Windows every ACE reads inherited (`Get-Acl`); nothing is in Squirrel's directory or the OS temporary directory; on macOS `mdimport -t` finds no importer for any file under the library or the roles | REQ-PTH-001, 009 to 014, 016, REQ-SEC-500 to 502, 505 |
| Sentinel test: a scripted app session and a CLI session over fixtures whose records hold sentinel strings, with a search, an export and a renderer crash; then no sentinel in any file outside `viewsesh.db` and its `-wal` and `-shm` files, `index/`, the `work/` directories and the export folder, and each `work/<id>/` gone after exit | REQ-SEC-508, REQ-PTH-015 |
| Spilling sort (300,000 rows, 1 KiB each, `cache_size = -512`) in each process that opens `node:sqlite` (utility, parse, search, index, the CLI under Node and in packaged `--cli` mode), watching its `work/<id>/`, the OS temporary directory and, on Linux, `/var/tmp`: temporary files appear only in `work/<id>/` | REQ-SEC-506 |
| Unit with injected clocks and file systems: a `work/<id>/` with no library under the cache role, locked; stale ones deleted by RFC-0002's rule | REQ-PTH-016, 017 |
| Unit, and CLI tests under `--permission` on the pinned and the floor Node: the helper replaces a file whole; under the model it completes unflushed and logs one `file.flush-refused`; an injected `EIO` flush leaves the old file; on Windows, injected `EBUSY` renames succeed on the third try and fail after ten | REQ-PTH-020 to 023 |
| Repository check: the module's tables equal this RFC's, and `docs/files-and-logs.md` equals the tool's output; a changed row in either fails | REQ-PTH-024 to 026 |
| Lint over first-party source with each must-fail fixture | REQ-PTH-015, 027 to 030, REQ-LOG-030, REQ-SEC-507, 509 |
| Property over generated events and attribute values: every record is one JSON line with the fields of "Log records", a valid `ts`, the registry's level and a schema-valid `attrs`; a string attribute outside the registry's types is refused at compile time (type test) and run time | REQ-LOG-001 to 007 |
| Unit: default level `info`; `debug` with Verbose Logging and with `--debug`; Verbose Logging is off after a restart and absent from `settings.json` | REQ-LOG-008, 009 |
| Integration: a spy shows only the three writer kinds opening log files; records from a parse, update, search, index and renderer process arrive with their own `proc`, `pid` and `run`; relayed records that fail the schema, name an event the sender may not send, exceed 4 KiB or exceed 100 a second are dropped and counted | REQ-LOG-010 to 014 |
| Integration with an injected clock: file names; a new file at each UTC date; `log.opened` fields; `log.moved` when a library opens and closes; the state role's `logs/` while none is open | REQ-LOG-015 to 019 |
| Integration with injected caps and clock: `log.capped` as the last record, then only `fatal`; files older than 30 days and the oldest over the directory cap deleted, each in a `log.pruned` record; files of the current date kept; property over generated directory contents: nothing deleted that does not match the pattern | REQ-LOG-020 to 025 |
| Fault injection in each writer: an uncaught exception and an unhandled rejection leave a flushed `process.fatal` record; killed children leave `process.gone` records | REQ-LOG-026 to 028 |
| Property over generated settings and libraries: diagnostics hold only the listed fields, no path and no fixture text; `viewsesh diagnostics` exits 0 with no library; a spy shows Show Logs Folder passing the paths module's directory to `shell.showItemInFolder` | REQ-LOG-029, 031, REQ-CLI-110, 111 |
| CLI tests on a pseudo-terminal and on pipes: standard output holds only results; messages, progress and errors go to standard error without labels; `--quiet` leaves error lines only; `--debug` adds one line per record; progress only on a terminal; colour off for a pipe, `NO_COLOR=1`, `TERM=dumb` and `--no-color`, on for `NO_COLOR=` on a terminal; a path argument holding ESC and U+202E prints markers on standard error; the last error line names the log file; every command takes the four flags | REQ-CLI-100 to 109 |
| Unit on three OSes: a directory and a file created under each role and in the library get 0700 and 0600 under umask 002 and 022; on Windows no ACL call is made and `library.acl-unchecked` is logged at open; a location outside `%USERPROFILE%` asks for confirmation | REQ-SEC-500 to 504 |
| Packaging test: start the release artifact with each Chromium logging switch and variable: it exits with no window, the library unopened and no log file written; a bundle scan finds no `crashReporter` call; after the file-tree probe, no Windows Error Reporting registry value, apport setting or macOS crash-reporting preference changed | REQ-SEC-509 to 511 |
| Unit with injected `statfs` and real paths per OS, one case per row of "Location checks": the class and outcome; E2E: the refusal names the type, the CLI exits 3, the confirmation names the risk, the status bar and standard error warn; a recorded run on the commander's machines with an SMB share on macOS and a mapped network drive on Windows | REQ-SEC-512 to 517 |
| Unit: `CACHEDIR.TAG` bytes and `.trackerignore` in a new library and cache role; E2E on macOS: `tmutil isexcluded` reports `index/` and `work/` excluded and `viewsesh.db` and `logs/` not; on Windows: `NotContentIndexed` on the library and a file created later; a spy shows each command started by absolute path, with no shell, and its exit code logged | REQ-SEC-518 to 523 |
| Packaging test: the macOS `Info.plist` holds the five usage descriptions | REQ-SEC-524 |
| Property over hostile fixtures and injected errors whose messages and paths hold sentinel strings: no log record holds a path, a locator's bytes, an error message or stack text, or a sentinel; frames are relative; a unit test reads the privacy text's sentence on path hashes | REQ-SEC-525 to 528 |
| Spy over a hand-over, an export and `verify`: no product log is read or written into them | REQ-SEC-529 |

## Unresolved questions

1. **How does iCloud's Desktop and Documents option show on disk?**
   Suggested answer: the commander checks on a Mac with it on (`ls -ld`,
   `realpath` and `statfs` of `~/Desktop` and `~/Documents`); until then
   both count as synced (fact check fef5-2, Q2).
2. **Which variables does OneDrive set?** `OneDrive`,
   `OneDriveConsumer` and `OneDriveCommercial` are not in Microsoft's
   documentation. Suggested answer: the commander prints them on a
   Windows machine signed in to OneDrive; the check uses those that
   exist.
3. **Does a mapped network drive resolve to a `\\` path?** Inferred from
   libuv's `realpath`, not run. Suggested answer: the recorded run of the
   test plan, before acceptance; if it does not, a mapped drive is
   "unknown" and confirmed.
4. **What ACL does a standard user's `%LOCALAPPDATA%` pass down?** The
   runners ran as an elevated administrator. Suggested answer: the
   commander records it on Windows 11 26H2 x64; D7141-135 stands either
   way.
5. **Do Windows 11 26H2's default Windows Search rules exclude
   `AppData`?** 25H2's do (spike S3). Suggested answer: the commander's
   machine records it; `attrib +I` covers the library either way.
6. **Squirrel's layout and its own log.** Suggested answer: the
   packaging spike records what Squirrel writes under
   `%LOCALAPPDATA%\viewsesh` with the maker's package ID `viewsesh`, and
   this RFC's last table names its log file.
7. **Does a main-process crash on Linux leave a Crashpad dump** when
   `crashReporter.start()` was never called, given `Crashpad/client_id`
   exists? Suggested answer: a spike in mission 7141-65's queue crashes
   the main process (`process.crash()`) on each OS; if a dump appears,
   the startup module points `crashDumps` at a directory it empties.
8. **Do working copies get a Spotlight importer** by their names?
   Suggested answer: the file-tree probe's `mdimport -t` check settles
   it; if one does, working copies take a name with no importer.
9. **The cap sizes.** Suggested answer: 16 MiB per file and 128 MiB per
   directory, revisited once real logs exist.
10. **Confirming a Windows library outside the profile** (REQ-SEC-504)
    is this mission's addition under D7141-135, review after. Suggested
    answer: keep it; the inherited ACL there is unknown to viewsesh.

## Changes other documents need

Pull request 2 of mission 7141-74 makes these, on this RFC's final IDs,
each after its owner's open pull request has merged. Accepted RFCs change
by pull request (D7141-056); a changed accepted requirement gets a new ID
in its RFC's range and the old one is marked superseded (RFC-0000).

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
  no library is open; REQ-SEC-049 names locators as REQ-SEC-526 does;
  REQ-SEC-021 grants the CLI the cache role's `work/` and, with no
  library, the state role's `logs/`, in place of the OS temporary
  directory; REQ-CLI-001 adds `diagnostics`; REQ-UI-017's notice adds
  what backups and indexers may still copy, the hand-over as the
  supported copy, and the risk of synced folders; "Components" names the
  writers and the relays; "Library location" moves `sessionData` to the
  cache role.
- **[RFC-0002](0002-data-model-provenance-dedup.md)** (Proposed):
  "Library files" names log files `.jsonl` with this RFC's caps and
  retention, and adds `.trackerignore`, `index/CACHEDIR.TAG` and
  `work/CACHEDIR.TAG`; REQ-PRV-050's no-library location is the cache
  role; REQ-SEC-061's Windows clause is the inherited ACL and REQ-SEC-068
  does not check it on Windows; the network file system question leaves
  "Unresolved questions", answered by REQ-SEC-512.
- **[RFC-0010](0010-updates.md)** (Accepted): REQ-SEC-307's `updates`
  directory moves to the cache role under a new ID, 307 superseded;
  "Process" names `update-state.json` in the config role.
- **[RFC-0011](0011-user-interface.md)** (Proposed): the Help menu gains
  Show Logs Folder, Copy Diagnostics and Verbose Logging; REQ-SEC-350
  allows Show Logs Folder's `shell.showItemInFolder` call; the library
  dialogs gain the confirmations of REQ-SEC-504 and 515.
- **[RFC-0004](0004-threat-model.md)** (Proposed): a threat for record
  text leaving the library through logs, temporary files, crash dumps,
  OS indexers, backups, sync and Chromium's storage, mapped to REQ-SEC-500
  to 529 and REQ-LOG-013 and 014; T5 and T12 add the log caps and the
  log privacy rules.
- **[Methodology](../docs/methodology.md)**: where viewsesh's files are;
  that logs are not evidence and are deleted after 30 days; what a backup
  of a live library holds; that the hand-over is the supported copy and
  that its hash covers a logical copy, not the library's bytes.
- **`PRIVACY.md`**: crash data left to the OS's handlers, and path hashes
  as pseudonymous (D7141-130, 134; REQ-SEC-528).

Follow-ups, not this RFC's edits: `docs/decisions.md` records D7141-127 to
135 (mission 7141-72); `docs/features.json` gains this RFC's features once
it is accepted (mission 7141-70); `docs/progress.md` its entry (mission
7141-72); the scaffolding builds the paths module, the logger and the lint
bans before any code reads a path or writes a log (research 7141-69
section 9).

## Sources

- Research [7141-69](../docs/research/7141-69-paths-logging.md), sections
  1 to 11, and its verification (68 claims confirmed), read 2026-12-09.
- Runner spikes S1 to S6,
  [7141-74](../docs/research/7141-74-runner-spikes.md) v1.0: run
  48409986532 on `ubuntu-24.04`, `ubuntu-26.04`, `xcode-27`,
  `windows-2025` and `windows-11-arm`, 2026-12-09.
- Fact check fef5-2 for mission 7141-74, 2026-12-09, questions Q1 to Q10
  (Node's `statfs` and libuv, `linux/magic.h`, xnu and SMBClient sources,
  Microsoft's file attribute and `attrib` pages, `man tmutil`, Electron
  45.6.2 and Chromium sources, Electron Forge 8.0.1 and
  electron-winstaller 5.4.4, SQLite 3.54.1 in Node 26.15.0, Node 26 `fs`
  and permissions pages, VS Code, GitHub Desktop and Signal Desktop
  sources, clig.dev and no-color.org); its findings are in the mission's
  report to the session commander.
- [Research 7141-32](../docs/research/7141-32-node-perm-spike.md): Node's
  permission model and `node:sqlite`.
- [docs/decisions.md](../docs/decisions.md) on `main` at `1f225e1`: the
  decisions named in Motivation, D7141-127 to 135 among them.
- [RFC-0001](0001-architecture.md) v1.14,
  [RFC-0002](0002-data-model-provenance-dedup.md) v1.12,
  [RFC-0008](0008-repository-build-release.md) v1.11,
  [RFC-0010](0010-updates.md), [RFC-0011](0011-user-interface.md) v1.4 and
  [RFC-0012](0012-search.md) v1.14, on `main` at `1f225e1`, read
  2026-12-09.
