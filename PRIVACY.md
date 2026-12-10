# Privacy

What viewsesh reads, stores and sends. viewsesh is pre-release: this page
describes the design in the [RFCs](rfcs/README.md) and changes with it.

## Network

The desktop app makes one kind of network request: it checks this
project's GitHub Releases for updates and, where it installs them itself,
downloads them ("Updates", below; D7141-061, D7141-090). Nothing else in
the app connects, and the CLI opens no outbound connection and makes no
DNS query. viewsesh sends no usage telemetry and no crash reports
(D7141-024; [RFC-0001](rfcs/0001-architecture.md) REQ-SEC-009 and 010).
The telemetry inside transcripts is data viewsesh shows you, never data
it sends.

## Updates

How the desktop app keeps itself current
([RFC-0010](rfcs/0010-updates.md)):

- **When.** 60 seconds after the app starts, then 24 hours after each
  check while it runs, and never more than once an hour. On first run,
  before it checks, the app tells you that it checks, what a check shows
  GitHub and how to turn checks off.
- **Where.** Only `github.com` and `release-assets.githubusercontent.com`,
  over HTTPS, from a separate update process that holds no handle on your
  library.
- **What it sends.** Requests with no body and only the headers `Host`,
  `User-Agent: viewsesh-updater`, `Accept` and, to resume a download,
  `Range`. They carry no library content, transcript, path, locale or
  usage data, and not the version you run.
- **What GitHub sees.** Each check shows GitHub your IP address, the time
  and that a copy of viewsesh is checking. A download also shows, through
  the file's name, the new version, your platform and architecture, and
  how viewsesh was installed. How long GitHub keeps its request logs is
  set by GitHub's privacy statement.
- **What it installs.** Only a version newer than the one you run, from
  files named in an update manifest signed with the project's one key,
  which stays on the maintainer's machine, each file checked by size and
  SHA-256. Where your install route allows automatic updates (in v0.1, at
  most the Windows installer and, from the first Developer ID signed and
  notarized build, macOS) and the mode is automatic, the update is
  installed when you restart with the app's "Restart to update" control
  or quit the app. The Windows installer takes that route only if tests
  show that Windows installs and starts an unsigned update. On other
  routes, Linux included, and in notify only mode, the app downloads no
  update file and shows the new version with a link to its release page,
  opened only when you click it. From v0.2, Linux updates come through a
  signed apt repository with your system's own updates.
- **Turning it off.** The settings offer automatic (the default), notify
  only and off, each in force without a restart. Setting the environment
  variable `VIEWSESH_UPDATES=off`, or creating a file named `updates-off`
  in viewsesh's config folder, stops every check whatever the setting
  says, and the settings name the switch in force. Leaving automatic mode
  deletes a downloaded update that has not been installed. Development
  builds never check, and test builds check only a test feed they are
  given.

## What it reads

- Only the folder you drop on the window, choose in the folder dialog or
  pass to the CLI.
- Inside that folder, it copies the files a harness adapter claims
  ([RFC-0003](rfcs/0003-ingest-adapters.md)). Every other file is recorded
  from its directory entry only, never opened.
- Credential files, such as `.env`, `auth.json`, SSH private keys and
  `state.vscdb`, are recorded the same way, never opened or copied unless
  you opt in for that ingest
  ([RFC-0002](rfcs/0002-data-model-provenance-dedup.md), "Credential
  list"). `state.vscdb` also holds Cursor IDE chats, so they need the
  opt-in too.
- It creates, changes and deletes nothing in that folder. It follows no
  symlink, reads nothing outside the folder and opens no path named inside
  a transcript.
- It reads and changes no harness setting.

## What it stores

viewsesh keeps what it ingests in one library folder on your machine. Its
location is `VIEWSESH_HOME` when set, else the location you choose in
settings, else `library/` in viewsesh's data folder (where each kind of
file lives on each OS: [RFC-0013](rfcs/0013-application-files-and-logging.md),
"Locations"). viewsesh refuses a library on a network file system. For
one in a sync client's folder that it detects, such as iCloud Drive on
macOS or OneDrive on Windows, or on a disk whose type it does not
recognise, the app asks you to confirm it at every open until you do,
and keeps your confirmation as the SHA-256 of the location's path, not
the path itself. Anyone who guesses the path can match that hash, as with
the path hashes in logs (D7141-134). The CLI refuses such a location
unless you confirmed it in the app or give the command `--allow-synced`
(D7141-132, D7141-154). viewsesh does not yet detect every sync client's
folders, and on Linux it detects none; the first-run notice names the
sync clients it does not detect (RFC-0013, "Location checks").

The library holds, in SQLite databases and product logs:

- the bytes of the copied files (each distinct line once; other files
  whole) and the records parsed from them, with a full-text search index
- for each ingest: the host name, OS, OS user, chosen folder, time zone,
  an optional custodian name you type, any credential opt-in, the viewsesh
  version and the times
- for each directory entry under the chosen folder: its path, type, size,
  times, owner, permissions, link target, file and volume IDs, and
  extended-attribute names with hashes of their values
- a custody log of ingests, exports, checks and other library events, each
  naming the OS user and host
- product logs: typed events with no transcript content, naming each path
  only by its plain SHA-256 hash, which anyone who guesses the path can
  match (D7141-134). Each log file and each log folder is capped, and logs
  older than 30 days are deleted, each deletion logged (D7141-129). While
  no library is open, logs go to viewsesh's own state folder instead.

The library is not encrypted (D7141-028). On macOS and Linux its files are
readable only by your OS user; on Windows they keep the access rules of
the folder they are in (D7141-135). OS backups may copy `viewsesh.db` and
the logs; viewsesh keeps the files it can rebuild (the search index and
working copies) out of backups and OS search indexes where the OS allows
(D7141-133). On macOS, Spotlight may index the names and sizes of
viewsesh's files in Application Support, the default library's included,
and extracts no text from them (RFC-0013, "Backups and indexers"). On
first run the app says what your OS may still back up or index, and
offers another location.

Search runs on your machine. Semantic search uses a model bundled with
the app and sends nothing anywhere. Whether or not semantic search is on,
viewsesh keeps vectors derived from transcript text in the
`index/search.db` files of the library folder, unencrypted like the rest
of the library; they may reveal some of that text. viewsesh keeps no
history of your searches. Remove Search Index, in the settings, deletes
those files, and the app then builds a new index from the library while
it runs ([RFC-0012](rfcs/0012-search.md)).

Downloaded updates wait in an `updates` folder in viewsesh's cache folder,
outside the library, until they are installed or discarded. On macOS and
Linux they are readable only by your OS user; on Windows they keep the
access rules of the folder they are in, as the library's files do.

## Crash data

Release builds of viewsesh never start Electron's crash reporter, so they
send no crash reports and are designed to write no memory dumps
(D7141-130); a test on each OS is still to confirm that Electron's crash
handler then writes none (RFC-0013, Unresolved question 7). A crash
leaves a record in the product log where viewsesh can still write one
and, when the process that writes the library, the app window or an
export window exits unexpectedly, a `process-exit` entry in the custody
log. Your OS's own crash reporting (macOS crash reports, Windows Error
Reporting, Ubuntu's apport) stays as you set it; when viewsesh crashes,
the OS may keep a copy of viewsesh's memory, which can hold transcript
text.

## Secrets in transcripts

Transcripts often hold API keys, tokens and personal data. When an ingest
commits, viewsesh reports the number of secret-like strings per file and
records the counts in the custody log, never the values. It does not
block, remove or redact them (D7141-043): in v0.1 they stay visible and
searchable. Logged, non-destructive redaction is planned for v0.2
(D7141-013).

## What leaves your machine

Apart from the update check, viewsesh sends nothing. What you share is
what you write with it:

- An export holds the exported records, their provenance and the custody
  data needed to check it without the library. That includes, for each
  ingest that found them, the host name, OS user, chosen folder and
  custodian name, and the paths and metadata of their files. Before an
  export starts, viewsesh shows the number of secret-like strings in the
  records it will write, never their values, and says what custody data
  the export names, without blocking the export
  ([RFC-0009](rfcs/0009-session-exports.md)).
- `viewsesh handover` writes the whole library to one file.
- Help > Copy Diagnostics and `viewsesh diagnostics` give versions,
  settings, library sizes and counts, and recent error codes for a bug
  report, with no transcript text and the library's path only as a hash;
  Help > Show Logs Folder shows the logs, which you can attach.

Review each before you share it.

## Deleting your data

v0.1 has no command that deletes stored data. Remove Search Index deletes
only the derived search index files, which the app builds again from the
library ("What it stores"). To delete everything, quit viewsesh, delete
the library folder, and delete viewsesh's own folders (config, data,
state and cache), which hold its settings, logs, caches and any
downloaded update: on macOS `~/Library/Application Support/viewsesh` and
`~/Library/Caches/viewsesh`, and the preferences file macOS writes for
it, `~/Library/Preferences/tech.nobul.viewsesh.plist`; on Windows
`%LOCALAPPDATA%\nobul\viewsesh`, and uninstalling viewsesh deletes its
install folder, `%LOCALAPPDATA%\viewsesh`; on Linux `viewsesh` in
`~/.config`, `~/.local/share`, `~/.local/state` and `~/.cache` (or the
folders your `XDG_*` variables name). On Linux, the font, graphics and
certificate libraries viewsesh uses also write to folders that other
apps share: `fontconfig` and `mesa_shader_cache` in `~/.cache`, and
`pki/nssdb` in `~/.local/share`; deleting them affects those apps too
(RFC-0013, "Locations"). Exports and hand-over files are separate:
delete them where you wrote them.

## Questions

Write to <info@nobul.tech> or open an issue, with no real transcript
content in either. For a vulnerability, follow [SECURITY.md](SECURITY.md).
