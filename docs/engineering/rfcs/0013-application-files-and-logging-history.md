# RFC-0013 Version history: Application files and logging

- Supplement to: [RFC-0013](../../../rfcs/0013-application-files-and-logging.md)
- Normative status: Non-normative reference (requirements live exclusively in
  RFC-0013)

## Versions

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
- v1.0 (2026-12-09, mission 7141-74-files-logging-rfc): first version, from
  research [7141-69](../../research/7141-69-paths-logging.md), the commander's
  answers to its nine questions (D7141-127 to 135), the runner spikes of
  [7141-74](../../research/7141-74-runner-spikes.md) and fact check fef5-2.
