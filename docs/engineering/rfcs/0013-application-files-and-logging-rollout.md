# RFC-0013 Rollout: Application files and logging

- Supplement to: [RFC-0013](../../../rfcs/0013-application-files-and-logging.md)
- Normative status: Non-normative reference (requirements live exclusively in
  RFC-0013)

Source IDs `(S9)`, `(S15)`, `(S18)` to `(S20)` and `(S22)` resolve to
[RFC-0013, Sources](../../../rfcs/0013-application-files-and-logging.md#sources).

## REF-0013-01

Completed cross-document changes for RFC-0013 (PR #34 and v1.6).

Mission 7141-74's second pull request (#34) made the following changes,
including the RFC-0004 threat mappings, after the other open changes to those
files merged. Status labels describe the RFCs at the time (S20). See
[RFC-0000](../../../rfcs/0000-rfc-process.md#amendments) for the amendment
process (D7141-056). The v1.6 changes follow the list.

- **[RFC-0008](../../../rfcs/0008-repository-build-release.md)** (Accepted):
  "Naming conventions" replaces the user-data rows with the roles of
  "Locations", `%LOCALAPPDATA%\nobul\viewsesh` on Windows and the XDG roles on
  Linux, and adds rows for product logs, the dev directory name `viewsesh-dev`
  and the Squirrel package ID `viewsesh` (the maker's `name`); REQ-BLD-075's
  naming module is the paths module's constants; "Builds" notes `chrome-sandbox`
  and the `Info.plist` usage descriptions; the lint text adds RFC-0013's bans;
  "CI workflows" adds the file-tree probe to `platforms.yml`.
- **[RFC-0001](../../../rfcs/0001-architecture.md)** (Proposed): REQ-STO-001's
  default library is under the data role; REQ-STO-004 and 055 resolve every role
  through the paths module; REQ-STO-009 flushes where the process may
  (REQ-PTH-020 to 022); REQ-SEC-020 adds the state role's `logs/` while no
  library is open, with the permissions of RFC-0002 REQ-SEC-061 and 094, and its
  test row follows; REQ-SEC-049 names locators as REQ-SEC-526 does; REQ-SEC-021
  grants the CLI the cache role's `work/`, where it keeps its own `work/<id>/`
  and deletes stale ones (REQ-PTH-016, 017), the config role's directory, where
  the helper writes `settings.json`'s replacement, and, with no library, the
  state role's `logs/`, in place of the OS temporary directory; REQ-SEC-400
  grants the parse process its own `work/<id>/` under the cache role for
  SQLite's temporary files (REQ-PTH-031, 032); REQ-SEC-002 gives export windows
  the `log` channel; REQ-CLI-001 adds `diagnostics`, and REQ-CLI-015, 016 and
  017 and REQ-STO-053 exempt it from exits 3, 6 and 5 (REQ-CLI-111); REQ-UI-017
  keeps its statement, and new REQ-UI-115 to 118 add to the first-run notice
  what backups and indexers may still copy on each OS, Spotlight's file names
  and sizes on macOS included (D7141-146), the hand-over as the supported copy,
  the risk of synced folders, and the sync clients viewsesh does not detect;
  "Components" names the writers, the relays and each SQLite process's temporary
  directory in the cache role, kept for its life, and moves `pending/` from the
  user-data directory to the data role (the same directory on macOS and Windows,
  not on Linux), with the permissions of RFC-0002 REQ-SEC-061 and 094; "Library
  location" moves `sessionData` to the cache role; "Security and privacy" lists
  RFC-0013's range, has the CLI run the location checks and set the markers
  before it starts again under the model, and cites REQ-SEC-094 for Windows.
- **[RFC-0002](../../../rfcs/0002-data-model-provenance-dedup.md)** (Proposed):
  "Library files" names log files `.jsonl` with RFC-0013's caps and retention,
  and adds `.trackerignore`, `index/CACHEDIR.TAG` and `work/CACHEDIR.TAG`,
  written after the rename that completes a creation, so a crash still leaves an
  interrupted creation (REQ-SEC-067); REQ-PRV-050's no-library location is the
  cache role, and "Library files" says that a process's SQLite temporary files
  sit in a second `work/<id>/`, under the cache role, whose path its parent
  chose (REQ-PTH-031, 032); REQ-SEC-061 keeps 0700 and 0600 on macOS and Linux,
  the new REQ-SEC-094 holds the inherited ACL on Windows, REQ-SEC-068 does not
  check it on Windows, and its note on REQ-SEC-503 moves to "Library files";
  REQ-PRV-050 no longer calls its working copies owner-only, since REQ-SEC-061
  and 094 cover them in a library and REQ-SEC-500 to 502 in the cache role;
  REQ-STO-045 and 048 exempt `diagnostics` from exits 5 and 6 (REQ-CLI-111);
  "One writer" places `pending/` in the data role; the network file system
  question leaves "Unresolved questions", answered by REQ-SEC-512, as mission
  7141-75's pull request 33 made it, stating the refusal in "Local disks only".
- **[RFC-0012](../../../rfcs/0012-search.md)** (Proposed): REQ-SRC-182 lets the
  search process write only in its own `work/<id>/` under the cache role, which
  holds its `owner.lock` and SQLite's temporary files (REQ-SEC-506, REQ-PTH-032,
  036); the `SearchIndex` module writes `index/CACHEDIR.TAG`; the search and
  index processes relay their log records (REQ-LOG-011), which answers its
  Unresolved question 9 and the marker part of 8.
- **[RFC-0010](../../../rfcs/0010-updates.md)** (Accepted): the `updates`
  directory of since-superseded REQ-SEC-307 moves to the cache role under the
  new REQ-SEC-316, with the permissions of RFC-0002 REQ-SEC-061 and 094;
  "Process" names `update-state.json` in the config role.
- **[RFC-0011](../../../rfcs/0011-user-interface.md)** (Proposed): the Help menu
  gains Show Logs Folder, Copy Diagnostics and Verbose Logging; new REQ-SEC-353
  allows Show Logs Folder's `shell.showItemInFolder` call beside an unchanged
  REQ-SEC-350; REQ-UI-202's first-run view shows RFC-0001's REQ-UI-115 to 118;
  REQ-UI-208's status bar shows REQ-SEC-516's warning; the library dialogs gain
  the refusal of REQ-SEC-512 and 513 and the confirmations of REQ-SEC-504 and
  515.
- **[RFC-0004](../../../rfcs/0004-threat-model.md)** (Proposed): a threat for
  record text leaving the library through logs, temporary files, crash dumps, OS
  indexers, backups, sync and Chromium's storage, mapped to REQ-SEC-500 to 533
  and REQ-LOG-012 to 014 and 033; T5 and T12 add the log caps and the log
  privacy rules; T2 maps RFC-0011's REQ-SEC-353, T10 and T20 RFC-0002's
  REQ-SEC-094, T20 RFC-0001's REQ-UI-117 and 118, and T25 REQ-UI-115 and 116,
  its residual risks naming what Spotlight and Windows backups still see.
- **[Methodology](../../methodology.md)**: where viewsesh's files are; that logs
  are not evidence and are deleted after 30 days; what a backup of a live
  library holds; that the hand-over is the supported copy and that its hash
  covers a logical copy, not the library's bytes.
- **[PRIVACY.md](../../../PRIVACY.md)** describes OS crash handling and
  pseudonymous path hashes (D7141-130, 134 and REQ-SEC-528). It covers user-only
  read access to downloaded updates on macOS and Linux and inherited folder ACLs
  on Windows. It explains which sync folders trigger confirmation, which others
  the first-run notice names and what Spotlight may index (D7141-146). Its
  deletion instructions list files other components write for viewsesh.

Version 1.6 incorporated the following changes for review 745c-5's M6 and the
commander's decision D7141-154 (S15).

- **RFC-0004**: T25 maps REQ-PTH-033, and T20 maps REQ-SEC-534 to 537 and
  REQ-CLI-113.
- **RFC-0001**: REQ-CLI-015's exit 3 cites REQ-SEC-535 for an unconfirmed synced
  or unknown location; the `--allow-synced` flag itself is RFC-0013's
  REQ-CLI-113.
- **Methodology**: the app asks at every open until the user confirms, declining
  opens no library there, and the CLI exits 3 for an unconfirmed location unless
  given `--allow-synced`, in place of "the CLI warns".
- **`PRIVACY.md`**: the app asks at every open until the user confirms and keeps
  each confirmation as the SHA-256 of the location's path, which anyone who
  guesses the path can match; the CLI refuses an unconfirmed location unless
  given `--allow-synced`.

[RFC-0011's library dialogs](../../../rfcs/0011-user-interface.md#screens) now
cover REQ-SEC-515 and 537. Its
[settings schema](../../../rfcs/0011-user-interface.md#settings-1) defines
`confirmedLocations` for REQ-SEC-534 and 352 (S18).

The [feature list](../../features.json) tracks RFC-0013's requirements.
F-SEC-304 cites RFC-0010's REQ-SEC-316, replacing REQ-SEC-307 (S19). The
[progress log](../../progress.md) records acceptance (S20).
[Research 7141-69, section 9](../../research/7141-69-paths-logging.md#9-order-against-the-running-missions)
gives the implementation order for the paths module, logger and lint rules (S9).
At `c53166dc`, the
[logger and event registry](../../../packages/core/src/logging/index.ts) share
one module (S22). The generated file guide and its check remain open under
F-PTH-001 (#381).
