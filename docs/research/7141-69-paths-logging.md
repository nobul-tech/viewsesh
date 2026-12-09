# Where viewsesh keeps its files, and how it logs, on every platform

**Intent**: **Purpose**: Answer whether the RFCs say where viewsesh keeps
its files (library, settings, logs, caches, temporary files, the search
index, update downloads, crash data) and how it logs, on each supported
OS; compare that with each OS's own guidance and with what Electron,
Chromium, Node and SQLite write on their own; and plan how one design keeps
every platform uniform, ending in proposed RFC changes, their order and
questions for the commander. **Scope**: the RFCs on `main` at `ba5ed05`,
RFC-0012 as proposed in pull request #11, and primary sources read on
2026-12-09. NOT an RFC or a decision. NOT product code. Nothing was
installed. **Audience**: Session commander 7141 and the author of the RFC
that follows.

v1.0 (2026-12-09), mission 7141-69-paths-logging, from the findings of
delegates ccea-1-macos, ccea-2-windows, ccea-3-linux, ccea-4-electron and
ccea-5-logging, checked by verifier ccea-6-verify
([Verification](#verification)) and doc-reviewed by ccea-7-docrev.

Conventions:

- **Labels**: **verified** (read in the cited source on 2026-12-09, or
  probed here), **inferred** (reasoned from verified facts, not run),
  **unknown**. A recommendation is this mission's, never a decision.
- **Probes**: read-only, on one Mac (macOS 27.0.1, Apple silicon), on
  synthetic files only. No Windows or Linux run: those facts come from
  documentation and from source at a named ref.
- **Sources**: web pages read with the chrome-devtools MCP; source code
  with `gh api` at the ref named. Quotes are verbatim.
- **Names**: "user-data" is the directory RFC-0008 names today,
  `<library>` the library directory of RFC-0002, "Library files".

## 1. Answers

**Objective 1: do the RFCs document where temporary files, logs and other
app data live, and how they are named, for all platforms?** Partly. The
names and places exist, but in pieces across five RFCs, and there is no
logging design:

- RFC-0008 names the user-data directory on each OS, the default library
  under it, `settings.json`, `pending/`, `chromium/`, the dev library and
  the `VIEWSESH_*` variables, and puts the names in one module
  (REQ-BLD-075).
- RFC-0002 names the library's files, `work/` and `logs/` (one file per
  process and UTC day); RFC-0001 sets the lookup order and keeps product
  logs inside the library with no record content (REQ-SEC-020, 048, 049);
  RFC-0010 adds `updates/`; RFC-0012 (pull request #11) adds
  `index/search.db`.
- Missing: caches, crash data, what Chromium and Squirrel write, SQLite's
  own temporary files, a log format, levels, writers, size limits and
  retention, CLI output rules, logs before a library opens, and anything
  on OS indexers, backups, cloud sync and antivirus (section 7).
- Two placements disagree with the OS's own guidance: Windows puts a
  library of tens of gigabytes (D7141-114) in the roaming profile, and
  Linux puts it in the configuration directory (sections 3.2 and 3.3).

**Objective 2: how to keep every platform uniform and right?** Name every
location once, by role, in one paths module in `packages/core`; write
every log through one logger module; ban every other way to reach a path
or write output with lint rules; test the resolver for all three OSes on
every pull request and the real file tree on each OS after merge; and
generate the documented path table from the module, so the documents
cannot drift from the code (section 6).

**Objective 3: if not answered, plan amendments, new RFCs and next
steps.** This note is the plan. Section 8 proposes one new RFC and
amendments to eight documents, section 9 their order against the running
missions, section 10 the questions for the commander.

## 2. What the RFCs say today

| Kind of file | Where today | Source |
|--------------|-------------|--------|
| User-data directory | macOS `~/Library/Application Support/viewsesh`, Windows `%APPDATA%\viewsesh`, Linux `$XDG_CONFIG_HOME/viewsesh`; Electron's `userData` | RFC-0008 "Naming conventions", REQ-BLD-075 |
| Default library | `library/` under user-data; `VIEWSESH_HOME` or settings choose another | RFC-0001 REQ-STO-001; RFC-0008 |
| Dev and test library | `.viewsesh-dev/` in the source tree, or `VIEWSESH_DATA_DIR` | RFC-0001 REQ-STO-003, 054 |
| Settings | `settings.json` under user-data, written whole and renamed | RFC-0001 REQ-STO-008, 009, 050 |
| Pending custody entries | `pending/` under user-data, owner-only | RFC-0001 "Components" |
| Chromium storage | `chromium/` under user-data, as `sessionData` | RFC-0001 "Library location" |
| Library files | `viewsesh.db` (WAL), `viewsesh.lock`, `work/<id>/`, `logs/` | RFC-0002 "Library files" |
| Product logs | `<library>/logs/viewsesh-<YYYY-MM-DD>-<pid>.log`; "logs are not evidence, and v0.1 deletes none"; no record content; sources by file hash and locator | RFC-0002; RFC-0001 REQ-SEC-020, 048, 049 |
| Working copies | `<library>/work/<id>/`; with no library, "under the OS temporary directory" | RFC-0002 REQ-PRV-050; RFC-0001 REQ-SEC-021 |
| Update downloads | `updates/` under user-data; `updates-off` file there | RFC-0010 REQ-SEC-307, REQ-UPD-004 |
| Search index | `index/search.db` and `index/search.lock` in the library (proposed, D7141-116 on that branch); the first version put `search.db` beside `viewsesh.db` | RFC-0012, pull request #11 |
| Permissions | library and its files owner-only: POSIX 0700 and 0600, Windows an ACL for the user and SYSTEM | RFC-0002 REQ-SEC-061, 068 |
| First-run notice | "the library is unencrypted and may be backed up by the OS" | RFC-0001 REQ-UI-017 |
| Code that differs by OS | one module per concern, `<name>.darwin.ts`, `.win32.ts`, `.linux.ts`, each tested on its OS | RFC-0008 "Repository model" |

Not named anywhere: caches, crash dumps, Chromium's files outside
`chromium/`, SQLite's temporary files, logs written before a library
opens, the update process's record of the highest verified version (RFC-0010
says only "in the user-data directory").

## 3. What each platform asks

### 3.1 macOS (latest, Apple silicon)

- **Application Support is the right home for the library.** Apple: "For
  support files that your app needs to operate but that you don't want to
  be openly visible, prefer the ApplicationSupport directory", and "The
  system also includes the contents of this folder as part of regular
  backups" ([Using the file system effectively][apple-fs]). Verified.
- **Caches and temporary files can vanish.** Caches: "the system may purge
  this directory when your app isn't running" ([Apple][apple-fs]). Probe:
  the per-user `$TMPDIR` (`/var/folders/<xx>/<hash>/T/`, mode 0700) is
  swept by `dirhelper` daily at 03:35 with `CLEAN_FILES_OLDER_THAN_DAYS`
  3. Verified.
- **Time Machine** backs up Application Support and excludes Caches, Logs,
  `DiagnosticReports` and the temporary tree (probe: `tmutil isexcluded`).
  Apple: "Exclude from the backup any file that your app can recreate or
  redownload" ([Apple][apple-fs]); an app sets `isExcludedFromBackupKey` "each
  time you save a file" ([key][apple-backup-key]). Excluded items "still
  appear in Time Machine local snapshots" ([Mac User Guide][apple-tm]).
  Whether Node can set the exclusion without running `tmutil` is unknown.
- **Spotlight** indexes Application Support (probe: 15,661 items with
  text content there). `mdimport -t` found no importer for SQLite, JSON
  or JSON Lines files, so their text is not extracted, but a `.log` file
  is imported as text. `.metadata_never_index` has no Apple
  documentation; `.noindex` appears only in passing.
- **Naming.** Apple's convention is a subdirectory "whose name matches
  the bundle identifier of the app" ([File System Programming
  Guide][apple-fspg]); nothing enforces it for an app outside the
  sandbox, and most third-party Electron apps on the probed Mac use their
  product name.
- **Logging.** Apple's unified log "centralizes the storage of log data in
  memory and on disk, rather than writing that data to a text-based log
  file" ([Logging][apple-log]); `~/Library/Logs` is "cleared" when space
  is needed ([Optimize storage][apple-optimize]).
- **iCloud.** With Desktop and Documents in iCloud, "your Desktop and
  Documents folders are moved into iCloud Drive" ([iCloud
  Drive][apple-icloud]), and files can become dataless placeholders. No
  current Apple page covers SQLite in iCloud Drive (unknown).
- **Crash reports.** macOS writes `.ips` files to
  `~/Library/Logs/DiagnosticReports` and sends analytics "only with your
  consent" ([Share analytics][apple-analytics]).
- **Permissions.** `~/Library/Application Support` is 0700 with an ACL
  denying deletion; umask is 022, so 0700 and 0600 must be set
  explicitly. Opening files in Documents, Desktop, Downloads, iCloud Drive
  or network volumes needs the user's consent ([Apple Platform
  Security][apple-tcc]); `NSDocumentsFolderUsageDescription` is "optional,
  but highly recommended".

### 3.2 Windows 11 (25H2 and 26H2)

- **The library does not belong in Roaming.** Microsoft: "Use the local
  app data store for data that it does not make sense to roam and for
  large data sets", and "Roaming data and settings is no longer supported
  as of Windows 11" ([Store and retrieve app data][ms-appdata], written
  for packaged apps). With roaming profiles, "When the user signs out of
  the computer, the local copy of their profile merges with the server
  copy" ([Roaming User Profiles][ms-rup]). Electron's `appData` is
  `%APPDATA%` (Roaming) and it has no path name for `%LOCALAPPDATA%`
  (source, `electron_paths.h`). Verified.
- **Squirrel owns `%LOCALAPPDATA%\<package id>`.** It installs to
  `%LocalAppData%\<NuGet Package ID>` and its full uninstall calls
  `Utility.DeleteDirectoryOrJustGiveUp(rootAppDirectory)`
  (Squirrel.Windows `UpdateManager.ApplyReleases.cs`, `51f5e2cb`). Any
  viewsesh data in that directory is deleted on uninstall. Verified. The
  package ID Forge produces for viewsesh is unknown.
- **Temporary files.** Node's `os.tmpdir()`: "TEMP takes precedence over
  TMP" ([Node os][node-os]); `GetTempPath2` reads TMP first
  ([GetTempPath2][ms-gettemp]); Storage Sense "will delete the user's
  temporary files" ([Storage CSP][ms-storage-csp]).
- **Windows Search** excludes each user's AppData by default, per a page
  that covers Windows 7 and Vista only ([What is included in the
  index][ms-search]; Windows 11 unverified);
  `FILE_ATTRIBUTE_NOT_CONTENT_INDEXED` marks a file or directory "not to
  be indexed" ([File attributes][ms-attrs]).
- **OneDrive** Known Folder Move covers "Desktop, Documents, Pictures,
  Screenshots, and Camera Roll" and can be applied "without any user
  interaction" ([KFM][ms-kfm]). Controlled folder access, off by default,
  lets "only trusted apps" change files in protected folders
  ([CFA][ms-cfa]).
- **Antivirus and SQLite.** SQLite's Windows layer retries reads, writes
  and deletes after a locking error "probably caused by antivirus
  software" (`os_win.c`, retry 10, delay 25 ms). Microsoft: "Add
  exclusions with caution" ([Defender exclusions][ms-defender]).
- **ACLs.** Node: `fs.mkdir`'s mode is "Not supported on Windows", and
  `chmod` changes only the write bit ([Node fs][node-fs]). REQ-SEC-061's
  "ACL for that user and SYSTEM" cannot be set or checked from Node
  alone; `icacls` is a child process, which REQ-SEC-021 forbids in the
  CLI.
- **Crash data.** WER local dumps are "not enabled by default" and need
  administrator rights ([WER dumps][ms-wer]); the default consent is
  "Always ask".
- **Event Log** registration "is limited to members of the Administrators
  group" ([Event Log tools][ms-evt]), so a per-user install keeps file
  logs.

### 3.3 Linux (Ubuntu 26.04 and 24.04 LTS, GNOME)

- **XDG separates what RFC-0008 merges.** The XDG Base Directory
  Specification 0.8 ([XDG][xdg]): configuration in `$XDG_CONFIG_HOME`
  (`~/.config`), user data in `$XDG_DATA_HOME` (`~/.local/share`), state
  that "may contain: actions history (logs, history, recently used files,
  …)" in `$XDG_STATE_HOME` (`~/.local/state`), "non-essential data" in
  `$XDG_CACHE_HOME` (`~/.cache`); a relative value is "invalid" and
  ignored; new directories get 0700. A library of tens of gigabytes is
  data, not configuration. Verified.
- **`/tmp` is RAM on 26.04.** "The /tmp directory is now a tmpfs file
  system by default" ([26.04 release notes][ubuntu-2604]), sized at 50 %
  of RAM (`tmp.mount`, `ubuntu/resolute`) and aged after 10 days; on
  24.04 `/tmp` is on disk, emptied at boot and aged after 30 days. systemd:
  "/tmp/ should be used for smaller, size-bounded files only"
  ([systemd][systemd-tmp]). Working copies of large sources do not belong
  there.
- **Indexing.** LocalSearch on 26.04 crawls all of `$HOME` but always
  skips hidden directories (`tracker-controller.c`: "Always ignore
  hidden"), so XDG directories are not indexed; a library moved into a
  visible folder is. A directory holding `.trackerignore` is skipped
  (schema on GNOME's main branch; 3.11 not checked).
- **Backups.** Déjà Dup backs up `$HOME`, always skips `~/.cache`, and
  passes `--exclude-if-present=CACHEDIR.TAG` (`DuplicityJob.vala`,
  `ubuntu/noble`). The tag is a file whose first 43 bytes are
  `Signature: 8a477f597d28d172789f06886806bc55` ([Cache Directory
  Tagging][cachedir]).
- **Permissions.** Ubuntu's `login.defs` sets `UMASK 022` with
  `USERGROUPS_ENAB yes`, which turns 022 into 002; explicit modes on
  every `mkdir` and `open` give 0700 and 0600 under either umask.
- **Crash data.** Apport handles a crash of a packaged executable and
  writes reports to `/var/crash` (`apport/fileutils.py`); it does not
  offer to report a package that is not Ubuntu's. A core dump there can
  hold process memory outside the library.
- **Confinement later.** Flatpak sets the four XDG variables per app
  ([Flatpak][flatpak]); a snap's `SNAP_USER_COMMON` is "suitable for
  large data" and survives refreshes ([snap][snap-env]). Resolving every
  path from the XDG variables keeps both open.

### 3.4 Electron, Chromium, Node and SQLite

- **Electron itself warns against the current placement.** `userData`:
  "it is not recommended to write large files here because some
  environments may backup this directory to cloud storage";
  `sessionData`: "Chromium may write very large disk cache here"
  ([Electron app][electron-app]). Verified.
- **What stays at the `userData` root** after `sessionData` moves to
  `chromium/`: the single-instance lock (`SingletonLock`,
  `SingletonSocket`, `SingletonCookie` on macOS and Linux, with the
  socket in a 0700 directory under `/tmp`; `lockfile` on Windows),
  `Crashpad/` if the crash reporter starts, `logs/` if
  `app.getPath('logs')` is called (on macOS that call creates
  `~/Library/Logs/<name>`), and `electron_debug.log` if Chromium file
  logging is on (Electron v45.6.2 source). `setPath` throws for a
  directory that does not exist.
- **Chromium logging can be turned on in a release build** by
  `--enable-logging`, `--log-file`, `--log-net-log`,
  `ELECTRON_ENABLE_LOGGING` and `ELECTRON_LOG_FILE`; none is in REQ-SEC-019's
  list. Without them a release build writes no Chromium log file
  (`shell/common/logging.cc`).
- **Crashpad starts only on request.** "In the main process, we wait for
  JS to call crashReporter.start() before initializing crashpad"
  (`electron_main_delegate.cc`); once started, "The crash reporter cannot
  be disabled once started", it prunes reports over 128 MB or older than
  365 days, and on Windows it writes an HKCU registry value. Inferred: no
  dump directory exists unless `start()` is called.
- **`--cli` mode** still creates `sessionData` and `Local State` after the
  main script's top level returns (inferred from source order). A
  `utilityProcess` has no `app` module, so it cannot ask Electron for a
  path; the main process must pass every path down.
- **Three definitions of "temporary".** Node's `os.tmpdir()`, Chromium's
  `app.getPath('temp')` and SQLite's search order differ. SQLite on Unix:
  `SQLITE_TMPDIR`, `TMPDIR`, `/var/tmp`, `/usr/tmp`, `/tmp`; on Windows
  "The folder returned by the GetTempPath() system interface"
  ([SQLite temp files][sqlite-temp]). Node's bundled SQLite 3.54.1 sets no
  `SQLITE_TEMP_STORE`, so sort spills and transient indexes, which hold
  record text, go to the OS temporary directory, outside the owner-only
  library. A plain `VACUUM` needs "as much as twice the size of the
  original database file" free ([VACUUM][sqlite-vacuum]).
- **Node's permission model** "does not guarantee that users will not be
  able to access the file system through other means, such as through the
  node:sqlite module", and fsync and fdatasync "throw ERR_ACCESS_DENIED"
  under it ([Node permissions][node-perm]). Verified.
- **Live databases and copies.** "The WAL file is part of the persistent
  state of the database and should be kept with the database if the
  database is copied or moved" ([WAL][sqlite-wal]); a background backup
  taken mid-transaction "might contain some old and some new content, and
  thus be corrupt" ([How to corrupt][sqlite-corrupt]). `VACUUM INTO`, the
  backup API and `sqlite3_rsync` are the safe copies.

## 4. Logging today and what practice says

- **Format.** JSON Lines: UTF-8, one JSON value per line, `\n`, no byte
  order mark ([JSON Lines][jsonl]). OpenTelemetry's stable logs data model
  names `Timestamp`, `SeverityText`, `SeverityNumber`, `Body`, `Attributes`
  and `EventName` ([OTel][otel]). The commander's default: "structured
  logging over bare `echo`, UTC timestamps with Z suffix".
- **Levels.** OTel's ranges DEBUG 5, INFO 9, WARN 13, ERROR 17, FATAL 21.
  GitHub Desktop and Bitwarden write `info` and up in release builds.
- **Retention in practice.** Every app studied deletes old logs: VS Code
  keeps the newest nine sessions, GitHub Desktop 14 daily files
  (`MaxRetainedLogFiles = 14`), Signal Desktop three daily rotations.
  OWASP: "Ensure logging cannot be used to deplete system resources, for
  example by filling up disk space" ([OWASP logging][owasp]).
- **Privacy.** OWASP lists file paths among data that "may also need to be
  treated in some special manner" and asks for CR, LF and delimiter
  sanitization. viewsesh already logs rejected paths, hosts and URLs as
  SHA-256 (RFC-0001 REQ-SEC-003, 007).
- **CLI.** clig.dev: "Send messaging to stderr", "Don't treat stderr like a
  log file, at least not by default", `--debug`, `--quiet`, `NO_COLOR`,
  and "Do not phone home usage or crash data without consent"
  ([clig][clig]).
- **Several processes.** VS Code, GitHub Desktop and Bitwarden send
  renderer records to the main process over IPC; electron-log notes "Logs
  from a `utilityProcess` aren't sent to the main process automatically"
  (megahertz/electron-log `README.md` at `32be627d`).
- **Bug reports.** VS Code "Open Logs Folder" and "Export Logs"; GitHub
  Desktop "Show Logs in Finder"; Signal redacts paths before showing its
  log.
- **Crash data with no network.** Signal Desktop starts Electron's crash
  reporter only outside production and with `uploadToServer: false`;
  Joplin keeps crash events locally and uploads only on an opt-in that
  defaults to off.

Gaps against the RFCs:

1. **Processes that cannot write their own log.** The parse process (no
   library handle; under the CLI, read grants only), the update process
   (no library handle), sandboxed renderers, and RFC-0012's search and
   index processes. "One file per process" (RFC-0002) holds only for the
   main process, the core's utility process and the CLI.
2. **No log before a library opens**, or when the chosen library is
   refused (RFC-0002 REQ-SEC-065 logs the refusal; REQ-SEC-089 changes
   nothing in the refused folder).
3. **No bound on size.** "v0.1 deletes none" with no cap lets logs fill
   the disk the library lives on.
4. **Locators may carry source bytes.** REQ-SEC-049 names sources "by file
   hash and locator"; a `sqlite-kv` locator holds hex-encoded key bytes
   (RFC-0002 "Locators"), which decode to source text (inferred).
5. **Error objects carry paths.** Node's `SystemError` has `path` and
   `dest` ([Node errors][node-errors]); a raw `message` or stack would put
   the home path in a log, which REQ-SEC-020's test forbids.

## 5. Tools considered

Notes only (no install, no registry entry); the full records would come
with a pull request that adds a dependency.

| Candidate | Publisher, licence | Fit |
|-----------|--------------------|-----|
| `env-paths` 4.0.0 | sindresorhus (personal account, one maintainer), MIT; one 0.x dependency | Poor: its layout differs from viewsesh's on every OS ("Data/config/cache/log are invented by me as Windows isn't opinionated about this", sindresorhus/env-paths `index.js` at `02bed3cb`) |
| pino 10.4.0 | pinojs organization, MIT; 11 dependencies | Poor: transports run in worker threads, which the CLI's permission model blocks; default record carries `hostname` |
| electron-log 5.4.4 | megahertz (personal account, one maintainer), MIT; no dependencies | Poor: ships a remote HTTP transport (off by default), default file mode `0o666`, text format |

Recommendation: no dependency. A resolver of about 50 lines and a JSON
Lines writer of about 100 lines in `packages/core` meet the no-network
rule (D7141-024) and the commander's "Favor standard library over
third-party when the gap is small"; Electron's `app.getPath` plus Node's
`os` and `path` give every input.

## 6. Keeping every platform uniform

1. **Roles, not paths.** Every location is one of a few named roles, and
   only the paths module knows where a role lives on each OS:

   | Role | Holds | Survives | Backed up |
   |------|-------|----------|-----------|
   | `config` | `settings.json`, `updates-off`, the highest verified update version | always | yes |
   | `data` | the default library, `pending/` | always | yes |
   | `state` | logs written while no library is open | until pruned | optional |
   | `cache` | Chromium `sessionData`, update downloads, working copies when no library is open | may be purged | no |
   | `library` | `viewsesh.db`, locks, `logs/`, `work/`, `index/` | always | the database yes; `work/` and `index/` no |

2. **One resolver.** A pure function, `resolvePaths({ platform, env,
   homedir, tmpdir })`, in `packages/core` beside REQ-BLD-075's naming
   module, built with `path.win32` and `path.posix` explicitly, so the
   Linux pull-request job tests all three OSes' tables. It treats an
   empty `XDG_*` value as unset and a relative one as invalid, as the
   specification says.
3. **Applied once, passed down.** The main process sets the app name,
   creates each directory with mode 0700, sets `userData`, `sessionData`
   and (if ever used) `crashDumps` before `ready`, and passes every
   resolved path to the utility, parse, update, search and index
   processes, which cannot ask Electron. The CLI calls the same resolver
   (REQ-STO-004 already requires that for the user-data directory).
4. **One logger.** A typed event registry and one writer in
   `packages/core`. Records:

   ```json
   {"v":1,"ts":"2026-12-09T19:20:01.123Z","level":"info","sev":9,"proc":"utility","pid":4242,"run":"…","job":"…","event":"ingest.done","attrs":{"sources":1200,"ms":340}}
   ```

   No free-text message: each event's attributes are typed (counts,
   hashes, enums, versions), so record text cannot enter through a
   format string. Errors are logged as `code`, `syscall` and `errno`,
   never `message` or `stack`. Writers are the main process, the core's
   utility process and the CLI; every other process relays typed records
   to its parent over the IPC it already has, keeping its own `proc` and
   `pid`.
5. **Lint rules** (Biome 2.6, approved under D7141-069), each with a
   must-fail fixture: `noRestrictedImports` on `node:os` (`tmpdir`,
   `homedir`, default and namespace imports) outside the paths module;
   `noProcessEnv` outside the paths and settings modules; `noConsole`
   outside the logger and the CLI's output module; GritQL plugins scoped
   with `includes` for `app.getPath`, `app.setPath`,
   `app.setAppLogsPath`, `fs.mkdir` and `fs.writeFile` without a mode, and
   `process.stdout.write` outside the CLI's output module.
6. **Tests.** The resolver's table for all three OSes in the Linux
   pull-request job; real directories, modes and ACLs on each OS in
   `platforms.yml` (REQ-BLD-079); and a file-tree probe on each OS that
   launches the packaged app with a fresh `HOME`, `APPDATA`,
   `LOCALAPPDATA` and `XDG_*`, quits, runs `viewsesh --cli` and kills a
   renderer, then fails on any file created outside the table.
7. **One documented table.** The module exports the table (role, purpose,
   per-OS template, owner process, modes, retention, whether it may hold
   record content); a `tools/` workspace renders it into the RFC and a
   user-facing "Where viewsesh keeps its files" document, and
   `npm run check` fails when they differ, as RFC-0001 REQ-UI-103 already
   checks REQ-UI-028's registry against the methodology. The event
   registry gets the same treatment.

### Proposed layout

| Role | macOS | Windows | Linux |
|------|-------|---------|-------|
| `config` | `~/Library/Application Support/viewsesh` | `%LOCALAPPDATA%\nobul\viewsesh` | `$XDG_CONFIG_HOME/viewsesh` |
| `data` | `~/Library/Application Support/viewsesh` | `%LOCALAPPDATA%\nobul\viewsesh` | `$XDG_DATA_HOME/viewsesh` |
| `state` | `~/Library/Application Support/viewsesh/logs` | `%LOCALAPPDATA%\nobul\viewsesh\logs` | `$XDG_STATE_HOME/viewsesh/logs` |
| `cache` | `~/Library/Caches/viewsesh` | `%LOCALAPPDATA%\nobul\viewsesh\cache` | `$XDG_CACHE_HOME/viewsesh` |
| Electron `userData` | the `data` directory | the `data` directory | the `config` directory (Electron's default) |
| Squirrel install root | none | `%LOCALAPPDATA%\<package id>`, which holds no viewsesh data | none |

Why each choice:

- macOS keeps one directory for config, data and state, as Apple's
  guidance has no separate config or state home for an unsandboxed app;
  the cache role uses `~/Library/Caches`, which Time Machine skips and
  macOS may purge, so it holds only what can be rebuilt.
- Windows moves everything to the local profile (Microsoft, Electron) and
  keeps it out of Squirrel's directory (its uninstall deletes that). The
  `nobul\viewsesh` name follows the "CompanyName\ProductName" pattern
  .NET uses; the alternative is a different Squirrel package ID
  (question Q1).
- Linux follows XDG. Electron's `userData` stays `$XDG_CONFIG_HOME/viewsesh`
  only to hold the single-instance lock files and `settings.json`;
  `sessionData`, and with it `Local State`, moves to the cache role, and
  the default library to `$XDG_DATA_HOME`.
- Inside the library: `index/` holds `search.db` and its lock, with a
  `CACHEDIR.TAG` and a Time Machine exclusion, so backups skip derived
  data while `viewsesh.db` is backed up; `work/` gets the same. SQLite's
  temporary files go to the process's own `work/<id>/` (`SQLITE_TMPDIR`
  on Unix; on Windows unknown until a spike shows how `GetTempPath`
  reads a child's environment).

## 7. Gap table

| Topic | What exists | Where | What is missing |
|-------|-------------|-------|-----------------|
| User-data placement | One directory per OS | RFC-0008 "Naming conventions" | Windows uses Roaming; Linux puts data in config; no roles |
| Default library | `library/` under user-data | RFC-0001 REQ-STO-001 | Placement per role; warning for synced and network folders |
| Caches | none | none | A cache role; Chromium `sessionData` and update downloads in it |
| Temporary files | "the OS temporary directory" with no library | RFC-0002 REQ-PRV-050; RFC-0001 REQ-SEC-021 | Which API defines it; tmpfs and cleaners; SQLite's own temp files; the permission grant |
| Search index | `index/search.db` in the library | RFC-0012 (pull request #11) | Backup and indexer exclusions for `index/` |
| Update downloads | `updates/` under user-data | RFC-0010 REQ-SEC-307 | Placement in the cache role; Squirrel's own `packages\` and log named |
| Crash data | none | none | A policy: crash reporter, OS handlers, dumps holding record text |
| Chromium side files | `chromium/` only | RFC-0001 "Library location" | Lock files, `Local State`, logging switches, `--cli` mode |
| Log format and levels | none | none | JSON Lines record, typed events, levels, default level |
| Log writers | one file per process and UTC day | RFC-0002 "Library files" | Relay from processes that cannot write; correlation IDs |
| Logs with no library | none | none | A `state` location, or a buffer flushed when a library opens |
| Log size and retention | "v0.1 deletes none" | RFC-0002 | A cap; whether logs count as "stored" under P9 |
| Log privacy | no content; paths and hosts hashed | RFC-0001 REQ-SEC-003, 007, 020, 048, 049 | Errors, locators, the hash's guessability |
| CLI output | exit codes, JSON lines, markers | RFC-0001 REQ-CLI-001 to 005 | stdout and stderr roles, `--quiet`, `--debug`, `NO_COLOR` |
| Logs for bug reports | none | none | Reveal logs; copy diagnostics with no content |
| OS indexers | none | none | `.trackerignore`; not-content-indexed attribute; notice |
| Backups | "may be backed up by the OS" | RFC-0001 REQ-UI-017 | Exclude derived data; say that a folder copy is safe only while viewsesh is closed |
| Cloud sync | placeholders not read at ingest | RFC-0002 REQ-SEC-064, 075 | The library in iCloud, OneDrive or other synced folders |
| Antivirus | none | none | Bounded retries on Windows sharing violations; never add exclusions |
| Windows ACLs | "an ACL for that user and SYSTEM" | RFC-0002 REQ-SEC-061, 068 | How Node sets and checks it |
| macOS consent | none | none | Usage strings for protected folders |
| Uniformity | a naming module; per-OS modules | RFC-0008 REQ-BLD-075, "Repository model" | A paths module, a logger module, lint bans, probe tests, a generated table |

## 8. Proposed RFC changes

### 8.1 New RFC-0013, "Application files and logging" (working title)

**Intent**: **Purpose**: say where every file viewsesh writes lives on
each OS, how it is named, who may write it, how long it stays, and how
the app and CLI log, so all platforms behave alike and follow each OS's
guidance. **Scope**: path roles and the per-OS table; naming;
permissions; temporary files, SQLite's included; what Electron, Chromium
and Squirrel write; OS indexers, backups, cloud sync and antivirus;
product logging (format, events, levels, writers and relay, caps,
retention, privacy); CLI output; diagnostics for bug reports; crash data;
the paths and logger modules, lint bans, tests and generated tables.
NOT the library's internal files (RFC-0002). NOT update security
(RFC-0010). NOT the search index's content (RFC-0012). **Audience**: code
authors, testers and the methodology.

Requirement areas, reserved in `rfcs/README.md` with the RFC:
`REQ-PTH-001` and up (paths), `REQ-LOG-001` and up (logging) and
`REQ-SEC-500` to `549` (its security requirements; RFC-0012 takes 450 to
499). CLI output rules (stdout and stderr roles, `--quiet`, `--debug`,
`NO_COLOR`) need `REQ-CLI` IDs, an area `rfcs/README.md` reserves whole
for RFC-0001: either the same change narrows RFC-0001's reservation and
gives RFC-0013 `REQ-CLI-100` to `149`, or those rules go into RFC-0001 as
part of A2.

### 8.2 Amendments

| # | Document (status) | Exact intent |
|---|-------------------|--------------|
| A1 | RFC-0008 (Accepted: a change pull request, D7141-056) | "Naming conventions": the user-data rows give way to RFC-0013's roles and table; Windows under `%LOCALAPPDATA%` and outside Squirrel's directory; Linux by XDG role; REQ-BLD-075's naming module grows into the paths module; packaging adds macOS usage strings for protected folders; the lint rows add section 6's bans |
| A2 | RFC-0001 (Proposed) | REQ-STO-001's default library comes from the `data` role; REQ-STO-004 and 055 compute every role; REQ-SEC-020 allows the `state` log location; REQ-SEC-019 also refuses or strips Chromium's logging switches and variables; REQ-SEC-021 grants the no-library working directory in the cache role and states that `node:sqlite` is outside the model; "Library location" moves `sessionData` to the cache role; "Components" names the log writers and the relay |
| A3 | RFC-0002 (Proposed) | "Library files": logs as RFC-0013 says (format, name, cap); `index/` and `work/` excluded from backups and indexers; `.trackerignore` and the not-content-indexed attribute on the library; REQ-PRV-050's no-library location; `SQLITE_TMPDIR` per process; a warning or refusal for synced and network locations; how REQ-SEC-061 and 068 work on Windows; bounded retries on Windows sharing violations |
| A4 | RFC-0010 (Accepted: a change pull request, D7141-056) | REQ-SEC-307's `updates/` moves to the cache role; the highest-verified-version file and `updates-off` are named in RFC-0013's table; no viewsesh file in Squirrel's directory, and Squirrel's own log is named for support |
| A5 | RFC-0011 (Proposed) | Help gains Reveal Logs and Copy Diagnostics; Settings gains a verbose-logging switch that turns itself off; the first-run notice adds indexing, backup and sync |
| A6 | RFC-0012 (pull request #11) | `search.db` and its lock move into `<library>/index/` (Since 2026-12-09: adopted in pull request #11 as D7141-116, `index/search.db`); `index/` gets RFC-0013's backup and indexer exclusions; the search and index processes relay log records instead of writing files; their SQLite temporary files go to their own `work/` (sent to the session commander on 2026-12-09) |
| A7 | RFC-0004 (Proposed) | Assets and threats: record text leaking through crash dumps, OS indexers, backups, cloud sync, SQLite temporary files and logs |
| A8 | Methodology (`docs/methodology.md`) | Where viewsesh's files are, that logs are not evidence, what a backup of a live library gets, and that `handover` is the supported copy |

## 9. Order against the running missions

1. **Now**: A6 goes to mission 7141-68 through the session commander
   (sent) while pull request #11 is open; its directory part is already
   adopted there, and the logging and temporary-file parts remain.
2. **Commander's answers** to section 10, recorded as decisions by the
   mission that owns `docs/decisions.md` at the time.
3. **Spikes**, before RFC-0013 is accepted (downloads approved by RFI
   7141-90): a Windows spike (the default ACL under `%LOCALAPPDATA%`,
   Windows Search exclusions on 25H2 and 26H2, inheritance of the
   not-content-indexed attribute, the Squirrel package ID Forge makes,
   whether Crashpad pre-empts WER, how `GetTempPath` reads a child's
   environment); the file-tree probe of section 6 on three OSes with
   Electron 45.6.2; fsync and `writeFile({ flush: true })` under Node's
   permission model; setting a Time Machine exclusion from Node without
   `tmutil`. Missions 7141-65 and 7141-67 run spikes now; these join that
   queue.
4. **RFC-0013 with A1 to A5, A7 and A8**, one mission, written after
   7141-68 merges RFC-0012 (A6 depends on it) and on the current heads of
   RFC-0001 and RFC-0002 (7141-63 has merged its splits), at most two
   design-review rounds (D7141-086).
5. **Scaffolding**: the paths module, the logger and the lint bans are
   among the first code in `packages/core`, before any code reads a path
   or writes a log, so no ad hoc path ever lands.

## 10. Questions for the commander

- **Q1. Windows location.** Move every viewsesh file from Roaming
  `%APPDATA%` to `%LOCALAPPDATA%`, named `%LOCALAPPDATA%\nobul\viewsesh`
  so it cannot collide with Squirrel's install directory? Suggested: yes.
  Microsoft says Windows 11 no longer roams app data and that large data
  belongs in the local store; Electron warns against large files in
  `userData`; settings hold machine paths that mean nothing on another
  machine; and Squirrel's uninstall deletes its own directory. It changes
  accepted RFC-0008.
- **Q2. Linux location.** Split by XDG role: settings in
  `$XDG_CONFIG_HOME/viewsesh`, the default library in
  `$XDG_DATA_HOME/viewsesh`, logs written with no library in
  `$XDG_STATE_HOME/viewsesh`, caches in `$XDG_CACHE_HOME/viewsesh`?
  Suggested: yes; the specification and Electron's documentation both
  place data of this size outside the configuration directory, and no
  library exists yet to migrate.
- **Q3. Are product logs "stored"?** P9 and D7141-114 say nothing stored
  is deleted in v0.1; RFC-0002 says logs "are not evidence". Suggested:
  logs are not stored content; v0.1 caps each file and the `logs/`
  directory, deletes log files older than 30 days, and records each
  deletion in the next log file. Otherwise logs stop at the cap and say
  so.
- **Q4. Crash data.** Suggested: release builds never start Electron's
  crash reporter, so viewsesh writes no memory dumps (they can hold
  record text, D7141-029) and makes no system change; a crash leaves the
  `process-exit` custody entry and a `fatal` log record. The OS's own
  handlers (macOS `.ips`, Windows Error Reporting, Ubuntu's apport) stay
  as the user set them, and the privacy notice says so. The alternative,
  a per-user WER exclusion, is a lasting change to the user's machine.
- **Q5. Logs with no library.** Write them to the `state` role (amending
  REQ-SEC-020), with the same content rules, so a refused library or a
  failed update before the first library can be diagnosed? Suggested:
  yes.
- **Q6. A library in a synced or network folder** (iCloud Desktop and
  Documents, OneDrive Known Folder Move, a network share): refuse or
  warn? Suggested: refuse a network file system (WAL does not work over
  one); warn and ask for confirmation for a synced folder.
- **Q7. Backups and indexers.** Exclude derived data (`index/`, `work/`,
  caches) from backups and mark the library not to be indexed, while
  `viewsesh.db` stays in backups? Suggested: yes, with uniform file names
  on every OS (no macOS-only `.noindex` names) and the first-run notice
  saying what the OS may still index or back up.
- **Q8. Path hashes in logs.** A plain SHA-256 of a path can be reversed
  by guessing common paths. Keep it and document it as pseudonymous, or
  use a keyed hash with a per-library secret? Suggested: keep SHA-256, as
  REQ-SEC-007 does, and say so in RFC-0013; a secret would need custody
  of its own.
- **Q9. Windows ACLs.** Accept the profile's inherited ACL on Windows,
  recorded by the Windows spike, instead of setting one with `icacls`, a
  child process the CLI may not start? Suggested: yes for v0.1, amending
  REQ-SEC-061's Windows clause.

## 11. Observations outside this note's scope

- **Spell checking** downloads dictionaries on Windows and Linux by
  default, but RFC-0001 REQ-SEC-001 already turns it off; its network
  test (REQ-SEC-010) should type into a field to prove it.
- **fsync under Node's permission model** throws, so "flushed" writes in
  the CLI under plain Node (REQ-STO-009's pattern, working copies) may
  fail; the spike in section 9 settles it.
- **`VACUUM INTO`** writes a new file that "will contain the same logical
  content as the original database, fully vacuumed", and vacuuming cleans
  "the database of all traces of deleted content" ([VACUUM][sqlite-vacuum]);
  a hand-over is a logical copy, not the library's bytes, and the
  methodology should say what its hash covers.
- **Cloud placeholders at ingest** (an iCloud file macOS would download on
  read) are already skipped and recorded by RFC-0002 REQ-SEC-064 and 075.

## Verification

Verifier ccea-6-verify re-read 16 listed claims and 52 more, at least one
from every question section of the five delegates' findings, at their
primary sources on 2026-12-09: **68 confirmed, 0 refuted, 0
unverifiable**. Mission 7141-69 itself re-read two of them (C1 and C4),
with the same result.

| ID | Claim | Verdict | Source re-read |
|----|-------|---------|----------------|
| C1 | Electron: no large files in `userData`; `appData` per OS | confirmed | electronjs.org `api/app`; electron `v45.6.2` `docs/api/app.md` |
| C2 | Microsoft: local store for large data sets | confirmed | learn.microsoft.com, store and retrieve app data |
| C3 | XDG 0.8: state may hold logs; data default | confirmed | specifications.freedesktop.org `basedir/latest` |
| C4 | Ubuntu 26.04: `/tmp` is tmpfs | confirmed | documentation.ubuntu.com 26.04 summary |
| C5 | Apple: Caches purgeable; Application Support backed up | confirmed | developer.apple.com, using the file system effectively |
| C6 | Squirrel: install root and full uninstall | confirmed | Squirrel.Windows `51f5e2cb` |
| C7 | Node: permission model and `node:sqlite`; fsync throws | confirmed | nodejs.org v24.24.0 permissions |
| C8 | Electron: spellcheck default and dictionary download | confirmed | electron `v45.6.2` docs |
| C9 | Electron: Crashpad waits for `start()` | confirmed | electron `v45.6.2` `electron_main_delegate.cc` |
| C10 | SQLite: temp search order; VACUUM space | confirmed | sqlite.org `tempfiles.html`, `lang_vacuum.html` |
| C11 | Biome: `noProcessEnv`, `noConsole`, plugin `includes` | confirmed | biomejs.dev |
| C12 | WER local dumps off by default, admin needed | confirmed | learn.microsoft.com, collecting user-mode dumps |
| C13 | LocalSearch skips hidden directories | confirmed, with a caveat: a hidden directory configured as a root is indexed | launchpad localsearch `ubuntu/resolute` |
| C14 | Déjà Dup honours `CACHEDIR.TAG` | confirmed on `ubuntu/noble` only | launchpad deja-dup |
| C15 | `setAppLogsPath()` defaults; `crashDumps` default | confirmed | electronjs.org; electron `v45.6.2` `electron_paths.cc` |
| C16 | OneDrive forbids the name `.lock` | confirmed: an exact name, not a suffix | support.microsoft.com, OneDrive restrictions |

Not re-read: the `ubuntu/resolute` copy of Déjà Dup's job file,
LocalSearch's `debian/rules`, and the sqlite.org rendering of `os_win.c`
(the GitHub mirror was read).

## Sources

All read 2026-12-09. Source code was read with `gh api` at the refs
named in the text: electron `v45.6.2` (`9b59d992`), chromium/chromium
`156.0.8078.129`, nodejs/node `v24.23.0` and `v24.24.0`,
Squirrel/Squirrel.Windows `51f5e2cb`, Ubuntu packages on
git.launchpad.net (`ubuntu/noble`, `ubuntu/resolute`), and the
open-source apps named in section 4 at their default branches.

[apple-fs]: https://developer.apple.com/documentation/foundation/using-the-file-system-effectively
[apple-backup-key]: https://developer.apple.com/documentation/foundation/urlresourcekey/isexcludedfrombackupkey
[apple-tm]: https://support.apple.com/guide/mac-help/exclude-files-from-a-time-machine-backup-mh15622/27/mac/27
[apple-fspg]: https://developer.apple.com/library/archive/documentation/FileManagement/Conceptual/FileSystemProgrammingGuide/MacOSXDirectories/MacOSXDirectories.html
[apple-log]: https://developer.apple.com/documentation/os/logging
[apple-optimize]: https://support.apple.com/guide/mac-help/optimize-storage-space-sysp4ee93ca4/27/mac/27
[apple-icloud]: https://support.apple.com/guide/mac-help/store-files-in-icloud-drive-mchle5a61431/mac
[apple-analytics]: https://support.apple.com/guide/mac-help/share-analytics-information-mac-apple-mh27990/mac
[apple-tcc]: https://support.apple.com/guide/security/controlling-app-access-to-files-secddd1d86a6/web
[ms-appdata]: https://learn.microsoft.com/en-us/windows/apps/develop/data/store-and-retrieve-app-data
[ms-rup]: https://learn.microsoft.com/en-us/windows-server/storage/folder-redirection/folder-redirection-rup-overview
[ms-gettemp]: https://learn.microsoft.com/en-us/windows/win32/api/fileapi/nf-fileapi-gettemppath2w
[ms-storage-csp]: https://learn.microsoft.com/en-us/windows/client-management/mdm/policy-csp-storage
[ms-attrs]: https://learn.microsoft.com/en-us/windows/win32/fileio/file-attribute-constants
[ms-search]: https://learn.microsoft.com/en-us/windows/win32/search/-search-3x-wds-included-in-index
[ms-kfm]: https://learn.microsoft.com/en-us/sharepoint/redirect-known-folders
[ms-cfa]: https://learn.microsoft.com/en-us/defender-endpoint/controlled-folder-access-overview
[ms-defender]: https://learn.microsoft.com/en-us/defender-endpoint/common-exclusion-mistakes-microsoft-defender-antivirus
[ms-wer]: https://learn.microsoft.com/en-us/windows/win32/wer/collecting-user-mode-dumps
[ms-evt]: https://learn.microsoft.com/en-us/windows/win32/wes/windows-event-log-tools
[node-os]: https://nodejs.org/docs/latest-v24.x/api/os.html
[node-fs]: https://nodejs.org/docs/latest-v24.x/api/fs.html
[node-perm]: https://nodejs.org/docs/latest-v24.x/api/permissions.html
[node-errors]: https://nodejs.org/docs/latest-v24.x/api/errors.html
[xdg]: https://specifications.freedesktop.org/basedir/latest/
[ubuntu-2604]: https://documentation.ubuntu.com/release-notes/26.04/summary-for-lts-users/
[systemd-tmp]: https://systemd.io/TEMPORARY_DIRECTORIES/
[cachedir]: https://bford.info/cachedir/
[flatpak]: https://docs.flatpak.org/en/latest/conventions.html
[snap-env]: https://snapcraft.io/docs/reference/development/environment-variables/
[electron-app]: https://www.electronjs.org/docs/latest/api/app
[sqlite-temp]: https://www.sqlite.org/tempfiles.html
[sqlite-vacuum]: https://www.sqlite.org/lang_vacuum.html
[sqlite-wal]: https://www.sqlite.org/wal.html
[sqlite-corrupt]: https://www.sqlite.org/howtocorrupt.html
[jsonl]: https://jsonlines.org/
[otel]: https://opentelemetry.io/docs/specs/otel/logs/data-model/
[owasp]: https://cheatsheetseries.owasp.org/cheatsheets/Logging_Cheat_Sheet.html
[clig]: https://clig.dev/
