# RFC-0001: Architecture

- Status: Accepted (2026-12-10, D7141-158)
- Created: 2026-12-08
- Authors: session commander 7141 (Claude Code), for the maintainer
- Supersedes:
- Superseded by:

Versions (undated entries refer to 2026-12-08, with design review by
mission 7141-19 for v1.1 through v1.6)

- v1.21 (2026-12-21, mission Mcdf7-004-consolidate-rfc0001-rfc0013):
  documents the v0.1 vs v0.2 desktop and CLI intake boundary (D65ce-001,
  D65ce-006, #210) under Design ("CLI in packaged builds"), and reconciles
  CLI dispatch (#377), renderer and bundled-document status (#204, #205,
  #306, D65ce-004) and RFC-0002 upgrade, timestamp and deletion interfaces
  (#252, #362, #367) at `29400c66` under Test plan. Accepted requirement
  IDs and obligations remain unchanged.
- v1.20 (2026-12-15, mission 2882-53-rfc21, #173) clarifies the renderer
  directory in development builds under D65ce-056 and fixes Markdown table
  spacing and the display of REQ-UI-031's message. Obligations stand.
- v1.19 (2026-12-13, mission 717a-26-unified-rfc-amendments-and-decisions):
  aligns "Versions and patches" and "Unresolved questions" with D7141-069,
  D7141-070, D7141-094, D717a-013 and RFC-0008 REQ-BLD-129: Electron 45.x
  patches and minors move at 30 days via Dependabot or at once for a security
  release (Dependabot for advisories, an agent for release-notes fixes), while
  a move to major line 46 needs a new Phase 2 tool evaluation and approval
  (zero requirement changes). Doc review 4dfd-12-docrev-rfc1: clarified
  agent-opened PRs for release-notes security fixes (RFC-0008 "Toolchain pins")
  and refilled "Versions and patches".
- v1.18 (2026-12-10, mission 7141-83-accept, writer 745c-6): the fixes of
  conformance review 745c-1 and the session commander's rulings (review
  after). Ruling 745c-1 (F1): Terms gains "Frame interval"; REQ-UI-105's
  bound becomes 96% of the frame interval at p95 (16 ms at 60 Hz, 8 ms at
  120 Hz), REQ-UI-114 keeps its text, and the tracing test row records the
  display's refresh rate and the median frame interval. Ruling 745c-2
  (F2): REQ-STO-002 holds on the reference machine, and its test row runs
  in the Mac performance run, CI's E2E jobs sampling the lag without
  gating on it. Ruling 745c-3 (F3): Terms says a performance target is met
  when the median of five timed launches, after one discarded launch,
  meets it. Ruling 745c-4 (F4): REQ-SEC-021 grants `diagnostics` reads of
  `settings.json`, `updates-off` and `update-state.json`, and its test row
  runs `diagnostics` under the model with no library, a library and a
  refused library. Addition (a): REQ-CLI-006 holds where the CLI runs
  under plain Node, since REQ-STO-005 covers Electron's bundled Node, and
  "Versions and patches" says packaged `--cli` mode runs on that Node,
  24.23.0 in Electron 45.6.2, below the floor. Findings: F5 rewords the
  performance question in "Unresolved questions" (the runner figures show
  the targets reachable and do not judge them) and drops its 60 Hz
  premise; F6 "Security and privacy" says macOS release artifacts are
  signed, notarized and stapled (D7141-090, D7141-156); F7 REQ-EXP-016 no
  longer repeats REQ-EXP-005's one file; F8 REQ-SEC-029 names its path
  sources besides the paths module's default locations; F9 REQ-STO-001,
  007, 056, 057, REQ-SEC-017, 024, REQ-UI-010, 017, 034, 067, 110 and 115
  to 118 follow EARS patterns; F10 the test rows of REQ-SEC-022, 029, 042
  and REQ-UI-044 name the cases that prove them; F11 adds the fonts
  question; F12 Motivation cites D7141-101; F13 the Electron 46 question
  and "Versions and patches" follow D7141-094; F14 splits REQ-UI-097 into
  097 and 119, 107 into 107 and 120, and 116 into 116 and 121, with their
  citations and test rows.
  Citations of IDs split by mission 7141-83-accept: RFC-0002 REQ-STO-029
  and 102 (REQ-STO-007), REQ-SEC-096 and 097 (REQ-UI-046), REQ-SEC-095
  (REQ-SEC-042); RFC-0013 REQ-PTH-035 and 036 (REQ-SEC-021, 400), 036 and
  037 ("Components"). Other IDs keep their numbers. The question on where
  render roles and tab widths come from is answered by RFC-0003 v1.6's
  REQ-ING-037 and 038 (ruling 745c-10). REQ-CLI-015 cites RFC-0013
  REQ-SEC-535, under which the CLI exits 3 for a synced or unknown location
  the app has not confirmed, unless given `--allow-synced` (the commander's
  D7141-154). Re-check 745c-12 (R1 to R4): F6 follows D7141-156; REQ-UI-119
  holds while a line is wider than its block, so the marker shows at rest;
  REQ-CLI-015 names `--allow-synced`; the REQ-STO-002 row runs in each of
  the five timed launches.
- v1.17 (2026-12-09, mission 7141-76-oidc-docs): the reference machine
  (Terms) is the commander's Mac, an Apple M5 Max with 128 GB, where
  performance targets are set and checked (D7141-149, the commander's
  "gh CI runners should never be used to judge performance"); the
  tracing test row runs there, outside CI, and records the Mac's model
  and macOS version in place of the runner's CPU class; the export
  test row's 1 GiB timing is labelled a GitHub runner's; Unresolved
  questions says the runner figures are to be measured again on the
  Mac. REQ-UI-009, 032, 105 and 114 keep their text, which names the
  reference machine. Doc review a464-6: Unresolved questions says the
  runners were the reference machine until v1.16, not only in v1.15.
- v1.16 (2026-12-09, mission 7141-74-files-logging-rfc): follows
  [RFC-0013](0013-application-files-and-logging.md), "Changes other
  documents need" (D7141-127 to 135): REQ-STO-001's default library is
  under the data role; REQ-STO-004 and 055 compute every role through
  RFC-0013's paths module; REQ-STO-009 writes through its file helper,
  flushing where the process may; new REQ-UI-115 to 118 add to the
  first-run notice what each OS may still back up or index, the hand-over
  as the supported copy, synced folders and the sync clients not
  detected; REQ-CLI-001 adds `diagnostics`, and REQ-CLI-016 exempts it;
  REQ-SEC-002 gives export windows the `log` channel; REQ-SEC-020 adds
  the state role's `logs/` while no library is open; REQ-SEC-049 names
  locators as RFC-0013 REQ-SEC-526 does; REQ-SEC-021 grants the cache
  role's `work/<id>/` and the state role's `logs/` in place of a
  directory under the OS temporary directory. "Components" names the log
  writers and relays, SQLite's temporary directory and `pending/` under
  the data role; "Library location" takes every role from the paths
  module and moves `sessionData` to the cache role; "Security and
  privacy" lists RFC-0013's range and the CLI's location checks and
  markers before it starts again under the permission model; two test
  rows follow. Doc review fef5-12: REQ-SEC-020 and 021 cite RFC-0013 by
  name; "Components" says the packaged `--cli` mode chooses its own
  `work/<id>/`, and the `pending/` file is owner-only on macOS and Linux,
  as REQ-SEC-061 now reads; "Library location" flushes where the process
  may, as REQ-STO-009 does.
  Conformance review fef5-11: REQ-CLI-015, REQ-CLI-017 and REQ-STO-053
  exempt `diagnostics`, as REQ-CLI-016 does (B1); REQ-SEC-021 grants the
  cache role's `work/`, so the CLI can delete stale working directories
  there (RFC-0013 REQ-PTH-017), and the user-data directory, where the
  file helper writes `settings.json`'s replacement (B2, M4); REQ-SEC-400
  grants the parse process its own `work/<id>/` under the cache role for
  SQLite's temporary files (B3); REQ-UI-017 keeps its one statement, and
  the first-run notice's new statements are REQ-UI-115 to 118 (M6); the
  REQ-SEC-020 test row allows the state role's `logs/` (M5); REQ-SEC-020,
  "Components" (the `pending/` file) and "Security and privacy" give
  Windows RFC-0002's new REQ-SEC-094, the folder's inherited ACL, beside
  REQ-SEC-061, and the pending-file test row follows (M1). REQ-UI-115
  says that on macOS Spotlight may index file names and sizes and
  extracts no text (D7141-146, RFC-0013 Unresolved question 13). Doc
  review 2cd1-5-docrev-a: this entry adds that fef5-11 also made the
  first-run test row prove REQ-UI-115 to 118; this entry, "Components",
  "Library location" and "Security and privacy" refilled; no requirement
  changed.
- v1.15 (2026-12-09, mission 7141-75-spike-amendments): the results of
  spike 7141-65 and of search spike S1 (mission 7141-67). Drop path
  ([research 7141-65](../docs/research/7141-65-drop-path.md)):
  `webUtils.getPathForFile` returned each dropped folder's path on macOS,
  Ubuntu and Windows, so the REQ-UI-001 gate passes for drops through
  Chromium's drop handling; the drop test row, now end-to-end, drops
  folders through the Chrome DevTools Protocol, since `setInputFiles`
  gives a folder's files and never the folder; the data-flow paragraph
  has the main process check each resolved path. Rendering
  ([research 7141-65](../docs/research/7141-65-100k-rows.md)): the
  reference machine runs under `xvfb-run` after one discarded launch,
  records its CPU class per run, and is held to the slowest class seen
  (session commander, review after); REQ-UI-009 and 105 name the
  `fixtures/perf/` profile and a content area of 1280 by 800 CSS px;
  REQ-UI-105 bounds the main thread's work per frame, since a 60 Hz
  display spaces frames 16.7 ms apart, and new REQ-UI-114 bounds dropped
  frames; REQ-UI-044 covers a viewport that shows the end of one record
  and the start of the next; "Provenance band" has viewsesh compute every
  scroll target itself; the tracing test row says what it measures. PDF
  exports ([research 7141-65](../docs/research/7141-65-export-memory.md);
  RFI 4647-5-1, session commander, review after): 32 Mi chunks with
  markers crashed the export window on the reference machine, so a chunk
  holds at most 4 Mi rendered code units, each marker counted as at least
  16, each chunk renders in a new export window whose process stays under
  3 GiB, and each chunk is one PDF file in v0.1, joining files waiting for
  RFC-0006 (REQ-EXP-002, 015, REQ-SEC-018, 047, Design "Exports", the
  export test row). Permission model
  ([research 7141-65](../docs/research/7141-65-electron-permission.md);
  spike S1): no Electron process of a release build runs under Node's
  permission model, and Node 24's model leaves network connects open, so
  "Security and privacy" says so and the network test runs the CLI under
  the Node 24 floor. The PDF and permission-model questions leave
  "Unresolved questions"; the drop-path and performance questions stay,
  answered, each with what remains open. IDs keep their numbers while
  this RFC is Proposed. Doc review 8070-7 split long sentences in
  "Exports", "Security and privacy" and "Unresolved questions" and kept
  each link's text on one line; no requirement changed.
- v1.14 (2026-12-09, mission 2e00-14-amend-rfc1): follows
  [RFC-0012](0012-search.md), "Changes other documents need" (D7141-105,
  108): REQ-UI-030 searches as RFC-0012 specifies and labels each result
  with the methods that found it; REQ-UI-031 names each method that ran;
  REQ-UI-046 names each leg that did not finish; REQ-CLI-001 adds `search`
  and `index`; REQ-STO-005 adds `onnxruntime-web`'s WebAssembly build;
  REQ-STO-007 lets the search and index processes read `viewsesh.db`;
  REQ-SEC-009 adds search and index code; REQ-SEC-032 adds each worker
  thread and replaces the globals before other code loads; REQ-SEC-021
  grants the model directory and `settings.json` to `search` and `index`,
  and write access to `settings.json` for `index --pause` and `--resume`;
  "Components" drops search from the utility process, adds the search and
  index processes, and says their exits write no custody entry.
  "Versions and patches" gives the CLI's Node floor as the one
  `.github/tool-pins.json` names, 24.24.0 at this version (D7141-112). The
  process-exit test row no longer kills the utility process mid-search,
  since search left that process (RFC-0012 covers the search process).
  IDs keep their numbers while this RFC is Proposed. Doc review 2e00-18
  refilled the utility process's entry in "Components" and kept
  "release" in "Versions and patches"; no requirement changed. Doc review
  2e00-18's author items: "Security and privacy" has the search and index
  processes read the store with the utility process's privileges, and the
  FTS5 and lint test rows also test method labels, unfinished legs and
  worker threads.
- v1.13 (2026-12-09, mission 7141-66-ui-rfc): the band's frame test row
  reaches the controls of overscan rows with Enter, as RFC-0011 REQ-UI-217
  says; no requirement changed.
- v1.12 (2026-12-09, mission 7141-63-req-splits): one obligation per
  requirement (minor finding m19); each first part keeps its ID. REQ-UI-042
  into 042 and 063, 014 into 014 and 064, 015 into 015 and 065, 045 into
  045 and 066, 017 into 017 and 067, 062 into 062 and 068 to 074, 002 into
  002 and 075 to 077, 040 into 040, 078 and 079, 041 into 041, 080 and 081,
  020 into 020 and 082 to 084, 021 into 021 and 113, 025 into 025 and 085,
  052 into 052, 086 and 087, 053 into 053 and 088, 055 into 055, 089 and
  090, 007 into 007 and 091, 057 into 057 and 092 to 094, 058 into 058 and
  095 to 098, 059 into 059 and 099, 060 into 060 and 100, 061 into 061 and
  101, 028 into 028, 102 and 103, 029 into 029 and 104, 009 into 009 and
  105, 034 into 034 and 106, 050 into 050 and 107, 037 into 037 and 108,
  005 into 005 and 109, 010 into 010 and 110, 056 into 056, 111 and 112;
  REQ-STO-008 into 008, 009 and 050 to 053, 003 into 003 and 054, 004 into
  004 and 055, 007 into 007, 056 and 057; REQ-EXP-002 into 002, 015 and
  016, 008 into 008 and 017, 011 into 011 and 018, 013 into 013, 019 and
  020, 004 into 004 and 021 to 023, 005 into 005 and 024, 014 into 014 and
  025; REQ-CLI-001 into 001, 009 to 012 and 028, 007 into 007 and 013, 004
  into 004 and 014 to 021, 005 into 005 and 022 to 025, 006 into 006 and
  026, 008 into 008 and 027; REQ-SEC-006 into 006 and 022, 007 into 007 and
  023 to 025, 015 into 015, 026 to 028 and 401, 017 into 017 and 029, 008
  into 008 and 030, 003 into 003 and 031, 009 into 009 and 032, 012 into
  012 and 033, 013 into 013 and 034 to 043, 016 into 016 and 044 to 046,
  018 into 018 and 047, 020 into 020, 048 and 049, 021 into 021 and 400.
  The session commander reserved REQ-STO-050 to 099 and REQ-SEC-400 to 449 for
  RFC-0001, to use after REQ-STO-009 and REQ-SEC-022 to 049. Citations of split
  IDs, this file's and RFC-0002's, follow the splits; equivalence review 01ea-4
  checked every split, and REQ-UI-113, REQ-CLI-028 and REQ-SEC-401, split on its
  findings, take the last IDs, out of text order. Tags match their test rows:
  REQ-UI-058, REQ-EXP-014, REQ-SEC-002 and 006 become `[example]`, REQ-EXP-005
  `[property]`; REQ-UI-082 uses "While" for a state. 7141-50's RFI 8: the
  REQ-SEC-013 test row checks that a pending file whose ID the log already holds
  is not appended again (REQ-SEC-037). REQ-CLI-006 moves from the packaging test
  row to the CLI test row, which runs under the floor Node.
- v1.11 (2026-12-09, mission 7141-54-followups): REQ-CLI-006 names the
  floor Node release that `.github/tool-pins.json` pins, not a number, so
  a 24.x security release moves the pin file, not a requirement that
  freezes at acceptance; "Versions and patches" says the file names
  24.22.3 at this version, and the two test rows that ran under 24.22.3
  run under that floor (RFI 7141-51-1, design review 6868-1 finding M1).
  Doc review 2c6d-2: the CLI test row names the `floor` job, as the
  capability row does.
- v1.10 (2026-12-09, mission 7141-51-accept-fixes): the CLI's Node floor
  moves from 24.15.0, affected by 45 Node CVEs that later releases fix, to
  24.22.3, the first 24.x release with SQLite 3.54.1, and follows each
  24.x security release (REQ-CLI-006, "Versions and patches" and the
  test rows that run under the floor; RFI 7141-49-2,
  [Node record](../docs/engineering/tool-evaluations/node.md)); the
  session view orders transcripts as RFC-0009, "Transcript order", does,
  so every tie is broken and both orders agree (REQ-UI-002 and its test
  row, design review 6868-1); REQ-STO-005 and Motivation follow
  D7141-085: Ubuntu 26.04 and 24.04, 22.04 dropped (the commander's
  turn-48 answers). Doc review 6868-6: this entry names every changed
  section, and the REQ-UI-002 test row says the parent link that holds
  the spawning record is the later in identity order, as RFC-0009's does.
- v1.9 (2026-12-09, session commander): RFC-0002 v1.10 answers the two
  questions on opened hand-overs and pending `process-exit` entries, so
  they leave "Unresolved questions", and Design, "Components" and "Library
  location", cite its answers.
- v1.8 (2026-12-09, mission 7141-48-cross-sync): agrees with RFC-0002
  v1.9 and RFC-0009 v1.2 (mission 7141-44's RFI 7141-44-1). Outside
  `--cli` mode the main process never opens the database: it keeps the
  writing-job queue and saves pending `process-exit` entries in the
  user-data directory, and a utility process appends them (REQ-SEC-013,
  016, new REQ-STO-007). The CLI gains `reparse`, `verify --session`,
  `--wait`, `--migrate` and RFC-0009's HTML and Markdown exports
  (REQ-CLI-001), and exit codes 4 to 7 with an order (REQ-CLI-004);
  REQ-SEC-021 grants the `verify` target, the outputs a command names and,
  with no library, a temporary directory. The settings file is named, and
  Chromium's storage moves to `chromium/` (new REQ-STO-008, gap G19 of audit
  7141-34); "open a hand-over" checks the file before it becomes a library
  (new REQ-UI-062); links name RFC-0003's methods; the text renderer's
  transformations move to `packages/core` and its registry entries are
  named, and registry and method IDs label methodology entries
  (REQ-UI-028); a session export keeps its data and sidecar in `data/`
  (REQ-EXP-004). Design review 3126-2's findings are applied.
- v1.7 (2026-12-09; RFC-0008, and proposals 4 and 5 of the
  [Biome evaluation](../docs/engineering/tool-evaluations/biome.md)): smoke
  results published per artifact, keyed by build hash, OS and architecture
  (REQ-CLI-008); `RenderValue` enforced by the type checker and a GritQL rule
  (REQ-UI-008); the security lint row names Biome's rules and plugins. Then
  D7141-072: message content renders formatted, through one Markdown renderer
  that builds only allow-listed elements (REQ-UI-007 restated, REQ-UI-057);
  code blocks keep their columns (REQ-UI-058); command output keeps allow-listed
  SGR styles (REQ-UI-059, REQ-UI-026 amended); a raw toggle (REQ-UI-060); tool
  calls laid out (REQ-UI-061); exports through the same renderer (REQ-EXP-014).
  The stack, Biome included, is approved (D7141-069) and Electron pinned at
  45.6.2 (D7141-070). Then RFC-0010 (D7141-061): the update process is the
  one exception to no network, and the CLI never touches the network
  (REQ-SEC-003, 009, 010, 013, "Components", their tests; "Security and
  privacy" lists RFC-0009 and RFC-0010). RFC-0008 v1.1: REQ-STO-005
  follows its platform matrix (macOS on arm64 only), and REQ-STO-004 reads
  the user-data name from REQ-BLD-075's module. REQ-UI-057 states the
  32-level nesting bound.
- v1.6 (round-2 minor findings m4, m8, m9, m10, m13, m18 and m20, per the
  [triage plan](../docs/plans/completed/rfc-v1.6-minor-findings.md)): inversions
  compared within a file at the coarser precision; more marked code points; one
  more fuse
  and no debugging switches; CLI JSON escapes; exact JSON escapes in exports;
  product logs inside the library, with rejected paths and blocked hosts logged
  as hashes; fonts in HTML exports. Then m2, m3, m6, m11, m14 and m15: a default
  version, the raw panel's canonical form, class marks, the library path's
  source, chrome that content cannot imitate, and bundled documents in an in-app
  view. Then m17: lint over first-party source, CSP tests through a test hook, a
  spy on harness settings paths; m12: an unresolved question on Node's
  permission model. Then the settings file that holds the library location,
  and REQ-SEC-021 (the CLI under Node's permission model, spike 7141-32).
- v1.5 (round 5): export pages repeat pass 1's breaks or the export fails;
  chunks are bounded by rendered output; runs of markers collapse; byte
  windows end on code points; HTML exports are not paginated; the parse
  process for foreign SQLite.
- v1.4 (round 4): the session list uses `overflow: clip` with its scroll
  offset held at 0; exports lay out in bounded chunks and carry "file k of
  K"; page-level checks of rendered exports move to RFC-0006.
- v1.3 (round 3): scrolling in script so the band matches every frame;
  exports paginated in the DOM with page text hashes; a named
  drop-resolution channel; PNG and JSON exports scoped; custody events
  named in RFC-0002.
- v1.2 (round 2): the band shows the content root at 128 bits or more,
  frame-exact or marked "updating"; measurable performance; a drop-test
  seam; exports keep the view's fidelity and self-check footers;
  recomputed record hashes and observation markers; path tokens and a
  File-only bridge; OS-level no-network proof.
- v1.1 (round 1): reproducible identifiers, source order, raw-byte
  rendering, export footers, a CLI launcher.

## Summary

viewsesh is an Electron desktop app and a command-line tool over one
TypeScript core (D7141-046). The core parses, deduplicates, stores and verifies
transcripts in one SQLite library (RFC-0002). The app renders sessions from
the stored bytes with React and a virtualized list, formats message Markdown
through an allow-list of elements, and shows provenance on every line and in
an on-screen band for screenshots. Fetching updates from the project's
GitHub Releases is the one network access the product makes (D7141-061):
one update process does it ([RFC-0010](0010-updates.md)), and the CLI never
touches the network.

## Motivation

Implements [decisions](../docs/decisions.md) D7141-004 (three OSes),
D7141-005 (drag and drop of folders), D7141-006 (per-line provenance),
D7141-008 (one copy of content), D7141-011 (manifest in export footers),
D7141-024 (no network) as amended by D7141-061 (fetching updates from
GitHub Releases, RFC-0010), D7141-032 (configurable provenance band),
D7141-038 (claims discipline), D7141-044 (screenshot-ready viewer),
D7141-059 as amended by D7141-085 and D7141-101 (supported platforms) and
D7141-072 (formatted content). Stack: verified research
[7141-4](../docs/research/7141-4-stack-app-stack.md), approved at the
versions its
[evaluation records](../docs/engineering/tool-evaluations/README.md) pin
(D7141-069).

## Requirements

Terms:

- **Locator**: a record's place in its source (RFC-0002, "Locators"); for
  line records the view shows the line number and byte offset.
- **Lookup prefix**: the first 12 hex characters of a SHA-256; it finds a
  record and does not verify it.
- **Band hash**: at least the first 32 hex characters of a SHA-256 (128
  bits).
- **Content root**, **custody anchor**: defined in RFC-0002, "Manifest".
- **Reference machine**: the commander's Mac, an Apple M5 Max with 128 GB
  on the latest macOS, warm library, after one discarded launch of the
  app; each run records the Mac's model and macOS version. Performance
  targets are set and checked there only; GitHub's runners run the same
  tests for function, never to judge performance (D7141-149). A
  performance target is met when the median of five timed launches, after
  one discarded launch, meets it.
- **Frame interval**: the time between the frames the compositor begins
  during a performance run, read from its trace (16.7 ms at 60 Hz, 8.3 ms
  at 120 Hz). Each run records the display's refresh rate and the median
  frame interval.
- **Message text**, **tool call**, **command output**: content fields as
  the adapter's field map names them (Design, "Content rendering").
- **Code block**: content shown in the monospace font with its whitespace
  kept (REQ-UI-058).

### Ingest and library

| ID | Requirement (EARS) |
| ---- | -------------------- |
| REQ-UI-001 | When a user drops a folder on the window, the app shall ingest it. [example] |
| REQ-UI-013 | When a user chooses a folder in the folder dialog, the app shall ingest it. [example] |
| REQ-UI-042 | When an ingest starts, the app shall offer an optional custodian field, defaulting to "unspecified" and never blocking the ingest. [example] |
| REQ-UI-063 | When an ingest starts, the app shall record the custodian field's value (REQ-UI-042) as asserted by the operator. [example] |
| REQ-UI-014 | When an ingest ends, the app shall show a count of the files under the chosen folder by outcome (RFC-0002 REQ-PRV-010). [example] |
| REQ-UI-064 | When an ingest ends, the app shall let the user list the files of each outcome that REQ-UI-014 counts. [example] |
| REQ-UI-015 | If the dropped item is not a folder, or the folder is empty or unreadable, then the app shall say so. [example] |
| REQ-UI-065 | If the dropped item is not a folder, or the folder is empty or unreadable, then the app shall ingest nothing. [example] |
| REQ-UI-016 | The library view shall list each session with its harness, native session ID (or `none`), record count, time range (or `unknown` when no record has a parsed time) and version relations as counts (for example "extends 1, divergent 1"), each count and range labelled derived. [example] |
| REQ-UI-045 | If a source is preserved without decoding (D7141-025, RFC-0002 REQ-DED-009), then the library shall list it as "preserved, not decoded" with its file hash and size. [example] |
| REQ-UI-066 | If a source is preserved without decoding (REQ-UI-045), then its session view shall show its one record with the label "preserved, not decoded". [example] |
| REQ-STO-001 | Where the build is a release build, the library shall be `VIEWSESH_HOME` when set, else the location chosen in settings, else `library/` under the directory of RFC-0013's data role ("Locations"). [example] |
| REQ-STO-008 | The app shall keep the library location chosen in settings, and its other settings, in `settings.json` in the user-data directory (REQ-STO-004), outside any library. [example] |
| REQ-STO-009 | The app shall write each change to `settings.json` (REQ-STO-008) through RFC-0013's file helper, which writes a new file, flushes it where the process may and renames it over the old one (REQ-PTH-020 to 022). [example] |
| REQ-STO-050 | When the app writes a change to `settings.json` (REQ-STO-009), it shall keep every key it does not know. [example] |
| REQ-STO-051 | If `settings.json` (REQ-STO-008) exists but cannot be read or parsed while REQ-STO-001 needs it, or the chosen location holds no library, then the app shall say so. [example] |
| REQ-STO-052 | If `settings.json` (REQ-STO-008) exists but cannot be read or parsed while REQ-STO-001 needs it, or the chosen location holds no library, then the app shall open or create no library until the user chooses or confirms a location. [example] |
| REQ-STO-053 | If `settings.json` (REQ-STO-008) exists but cannot be read or parsed while REQ-STO-001 needs it, or the chosen location holds no library, then every CLI command but `diagnostics` (RFC-0013 REQ-CLI-111) shall exit 3. [example] |
| REQ-STO-003 | Where the embedded build flavour is dev or test (every build but a release, the unfused E2E build included), the library shall be `VIEWSESH_DATA_DIR` when set, else `.viewsesh-dev/` under the build's source root. [example] |
| REQ-STO-054 | Release builds shall ignore `VIEWSESH_DATA_DIR`. [example] |
| REQ-UI-054 | While the library path comes from `VIEWSESH_HOME` or `VIEWSESH_DATA_DIR`, the status bar shall show the path and the variable it came from. [example] |
| REQ-STO-004 | The CLI shall compute the same directory as the app for every role of RFC-0013, the user-data directory included, on each OS, without Electron (RFC-0013 REQ-PTH-007). [example] |
| REQ-STO-055 | The CLI shall take every role's directory from RFC-0013's paths module, which takes its names from the constants of RFC-0008 REQ-BLD-075. [example] |
| REQ-STO-002 | While the app window is open on the reference machine and ingest, verification or search runs, the main process's event-loop lag shall stay under 50 ms at p99. [example] |
| REQ-STO-006 | No renderer or preload bundle shall import `node:sqlite` or a core store module. [example] |
| REQ-STO-007 | While the app runs outside `--cli` mode, the main process shall open none of the files RFC-0002 REQ-STO-029 and 102 name and no `work/` directory, so the utility process does every write to `viewsesh.db`, and it and RFC-0012's search and index processes every read (RFC-0002, "One writer"). [example] |
| REQ-STO-056 | While the app runs outside `--cli` mode, the main process shall load neither `node:sqlite` nor a core store module. [example] |
| REQ-STO-057 | While the app runs outside `--cli` mode, the main process's only file in the library shall be its own product log (REQ-SEC-020). [example] |
| REQ-STO-005 | The core shall run on every platform of RFC-0008 Design, "Supported platforms" (macOS arm64; Windows 11, Ubuntu 26.04 and Ubuntu 24.04, each x64 and arm64; D7141-085), under the bundled Electron Node and the CLI's Node floor, with `node:sqlite` providing FTS5, contentless delete, JSONB and WAL, and `onnxruntime-web`'s WebAssembly build running the bundled model (RFC-0012). [example] |
| REQ-UI-017 | When the app first runs, it shall state that the library is unencrypted and may be backed up by the OS. [example] |
| REQ-UI-115 | When the app first runs, it shall state what each OS may still back up or index of the library and of viewsesh's other files, on macOS that Spotlight may index their file names and sizes and extracts no text from them (RFC-0013, "Backups and indexers"; D7141-146). [example] |
| REQ-UI-116 | When the app first runs, it shall state that a copy of the library taken while viewsesh runs may not open. [example] |
| REQ-UI-121 | When the app first runs, it shall state that a hand-over (RFC-0002 REQ-PRV-036) is the supported copy of the library. [example] |
| REQ-UI-117 | When the app first runs, it shall state that a sync client can damage a library in a folder it syncs. [example] |
| REQ-UI-118 | When the app first runs, it shall name the sync clients whose folders viewsesh does not detect (RFC-0013, "Location checks"). [example] |
| REQ-UI-067 | When the app first runs, it shall offer another location for the library. [example] |
| REQ-UI-018 | When the library location changes, the app shall write a `location-change` custody entry (RFC-0002, "Custody chain"). [example] |
| REQ-UI-062 | When a user opens a hand-over file (RFC-0002 REQ-PRV-036) into a library location that is absent or empty, the app shall copy the file there. [example] |
| REQ-UI-068 | When a user opens a hand-over file (RFC-0002 REQ-PRV-036) into a library location that is absent or empty, the app shall leave the original unchanged. [example] |
| REQ-UI-069 | When a user opens a hand-over file (RFC-0002 REQ-PRV-036) into a library location that is absent or empty, the app shall check the copy as a foreign SQLite file and as a library (RFC-0002 REQ-SEC-059, 065, 084 to 088, REQ-STO-019, 026, 027, 034, 043 to 048) with an unbroken custody chain (REQ-PRV-084). [example] |
| REQ-UI-070 | When a user opens a hand-over file (RFC-0002 REQ-PRV-036) into a library location that is absent or empty, the app shall show the copy's SHA-256 for comparison with the hash recorded when the hand-over was made. [example] |
| REQ-UI-071 | When a user opens a hand-over file (RFC-0002 REQ-PRV-036) into a library location that is absent or empty, the app shall make the copy the library's `viewsesh.db` only after it has checked the copy (REQ-UI-069) and shown its SHA-256 (REQ-UI-070). [example] |
| REQ-UI-072 | When the app makes the copy of a hand-over file the library's `viewsesh.db` (REQ-UI-071), it shall log the change as Design, "Library location", says. [example] |
| REQ-UI-073 | If a REQ-UI-069 check of a hand-over file's copy fails, or the location a user opens a hand-over file into holds anything, then the app shall say why. [example] |
| REQ-UI-074 | If a REQ-UI-069 check of a hand-over file's copy fails, or the location a user opens a hand-over file into holds anything, then the app shall leave nothing it created in that location. [example] |

### Session view

| ID | Requirement (EARS) |
| ---- | -------------------- |
| REQ-UI-002 | The session view shall show one row per record, unparsed records included. [property] |
| REQ-UI-075 | The session view shall show each transcript in source order, never sorted by time. [property] |
| REQ-UI-076 | The session view shall show subagent transcripts as collapsible subtrees anchored at the record that spawned them (a derived link). [property] |
| REQ-UI-077 | The session view shall show transcripts in the order of RFC-0009, "Transcript order", among roots, among siblings, under several parents and when no root reaches them. [property] |
| REQ-UI-019 | Each row's gutter shall show the source file's lookup prefix, the record's locator, its record hash as a lookup prefix, its kind and role, and its model, or `encrypted` or `absent`. [example] |
| REQ-UI-040 | When a record's bytes are rendered, the app shall recompute their record hash. [example] |
| REQ-UI-078 | If a rendered record's recomputed record hash (REQ-UI-040) differs from the stored hash, then the row shall show a mismatch marker naming both. [example] |
| REQ-UI-079 | If a rendered record's recomputed record hash (REQ-UI-040) differs from the stored hash, then the band shall be flagged. [example] |
| REQ-UI-041 | Each row shall show a labelled marker for every observation naming its record, for kind `unparsed`, for a damaged file, for uninterpreted paths and for a live-copied occurrence. [property] |
| REQ-UI-080 | Each REQ-UI-041 marker shall open the observation it marks. [property] |
| REQ-UI-081 | Each REQ-UI-041 marker shall word its observation as an observation, never a conclusion. [property] |
| REQ-UI-020 | Each row's gutter shall show the time as written with its precision, time source and zone source (RFC-0002 REQ-PRV-019). [property] |
| REQ-UI-082 | While a record's parsed instant is not null, its row's gutter shall show that instant in the display zone, named, never with more digits than recorded. [property] |
| REQ-UI-083 | A derived time in a row's gutter shall go through `derived()`. [property] |
| REQ-UI-084 | Each row's gutter shall show `none` for a record with no time. [property] |
| REQ-UI-043 | The display zone shall be chosen in settings, default UTC, independent of the host zone. [example] |
| REQ-UI-021 | If a record's parsed time is earlier than that of the nearest earlier record in the same file that has a parsed time, compared at the coarser of their two precisions, then the row shall show an inversion marker. [property] |
| REQ-UI-113 | If a record has no parsed time, then its row shall never show an inversion marker (REQ-UI-021). [property] |
| REQ-UI-022 | When a user opens a record's provenance, the app shall show every field of RFC-0002 "Record provenance fields" with its class, every occurrence of the record's file, every other record with the same record hash (as derived), and every indexed field its adapter catalogues. [property] |
| REQ-UI-023 | The session view shall show the version on screen, its relations to other versions, its number of occurrences and custodians, a "copied while live" marker where set, and the first record of each later acquisition. [example] |
| REQ-UI-024 | The session view shall render every record's content from its record bytes (RFC-0002, "Locators"), never from normalized fields. [property] |
| REQ-UI-025 | The raw panel shall show a record's bytes as text and as hex, one window of at most 1 MiB at a time. [example] |
| REQ-UI-085 | While the raw panel shows a `sqlite-row` record, it shall label its bytes as viewsesh's canonical form of the row (RFC-0002, "Locators") and show the table, rowid and file hash. [example] |
| REQ-UI-052 | When a session opens, the view shall show the longest version of an extends chain or, among divergent versions, the one with the earliest first acquisition. [example] |
| REQ-UI-086 | When a session opens, the view shall state "version k of n". [example] |
| REQ-UI-087 | The view shall never merge versions. [example] |
| REQ-UI-053 | Each gutter value that its writer asserts (RFC-0002, "Field classes") shall carry a class mark that the band legend explains. [example] |
| REQ-UI-088 | The band shall label its render time as read from the local clock, unverified. [example] |
| REQ-UI-055 | The band and the gutter shall sit outside the content column. [example] |
| REQ-UI-089 | The band and the gutter shall be drawn with background and border tokens that rendered content never uses. [example] |
| REQ-UI-090 | The content column shall never extend under the band. [example] |
| REQ-UI-007 | Transcript content shall create no DOM element other than the allow-listed elements of Design, "Content rendering", built from its Markdown syntax by the content renderer (REQ-UI-057). [property] |
| REQ-UI-091 | Transcript content shall never supply an attribute name or value: content, raw HTML included, reaches the DOM only as text nodes. [property] |
| REQ-UI-057 | The session view shall render message text through one Markdown renderer that builds only the allow-listed elements, as React elements. [property] |
| REQ-UI-092 | The session view shall show raw HTML as text (an HTML block as a code block). [property] |
| REQ-UI-093 | The session view shall show each link or image as inert text stating its target, never fetched, opened or made clickable. [property] |
| REQ-UI-094 | Message text whose Markdown nests deeper than 32 levels shall render as one code block that says why. [property] |
| REQ-UI-058 | Each code block (fenced and indented Markdown code, HTML blocks, command lines, tool arguments and results, and any other value not rendered as Markdown) shall keep every space and line break. [example] |
| REQ-UI-095 | Each code block shall advance each tab to the next stop of the width the adapter's field catalog states for its field, else 8 columns. [example] |
| REQ-UI-096 | Each code block shall never reflow or wrap. [example] |
| REQ-UI-097 | A line of a code block that is wider than the block shall scroll horizontally in the view. [example] |
| REQ-UI-119 | While a line of a code block is wider than the block (REQ-UI-097), the block shall show a marker on each cut edge stating the hidden columns. [example] |
| REQ-UI-098 | While a code block renders in a PDF export, a line of it that is wider than the block shall continue on the next printed line after a continuation mark. [example] |
| REQ-UI-059 | Where content is command output, the view shall render each SGR sequence whose parameters are all on the allow-list of Design, "Content rendering", as a style from design tokens. [property] |
| REQ-UI-099 | Where content is command output, the view shall show every escape sequence other than those REQ-UI-059 renders as a style, an SGR sequence with any parameter off the allow-list of Design, "Content rendering", included, with REQ-UI-026 markers. [property] |
| REQ-UI-060 | The view shall offer a toggle, per session and per record, that shows content as plain text in a code block with the REQ-UI-026, 027 and 051 markers and no Markdown rendering or styling. [example] |
| REQ-UI-100 | Each row shall state which form it shows (REQ-UI-060). [example] |
| REQ-UI-061 | The view shall lay out each tool call with its tool name, its arguments as indented JSON that keeps every key in source order and every token's text as written, a command line as its own code block, and its result in code blocks, from the fields the adapter's field map names. [example] |
| REQ-UI-101 | A tool call whose fields the adapter's field map does not name shall show its decoded JSON indented in a code block. [example] |
| REQ-UI-026 | The view shall show as a labelled marker each code point in Cc except U+0009 and U+000A, in Cf, U+200B to U+200D, U+202A to U+202E, U+2066 to U+2069, U+FEFF, U+E0000 to U+E007F, U+2028, U+2029, U+FE00 to U+FE0F, U+E0100 to U+E01EF, U+115F, U+1160, U+3164, U+FFA0, and Zs other than U+0020, after any JSON unescaping, except the ESC of an allow-listed SGR sequence that REQ-UI-059 renders as a style. [property] |
| REQ-UI-027 | The view shall show invalid UTF-8 bytes and unpaired surrogates as hex markers, never as U+FFFD. [property] |
| REQ-UI-051 | A run of identical marked code points or invalid bytes shall render as one marker stating the count and byte range, in the view and in exports. [property] |
| REQ-UI-006 | If the view shows less of a record's content than it holds, then it shall show a marker stating the hidden size in bytes and lines; virtualization of whole rows is exempt. [property] |
| REQ-UI-008 | Every value rendered in the gutter, band, library or panel shall come from a record field accessor, a computed identifier (class `computed`: hashes, roots, identities) or `derived()`, which carries a method ID and shows a derived label stating its method. [example] |
| REQ-UI-028 | The text renderer shall export one transformation registry (JSON unescaping included). [example] |
| REQ-UI-102 | The transformations the text renderer applies shall equal its registry (REQ-UI-028). [property] |
| REQ-UI-103 | Every registry entry and method ID shall be the label of an entry (a bold term or a table's first cell) in its section of the bundled `docs/methodology.md` ("Rendering and its transformations" for registry entries, "Derived values and their methods" for method IDs). [example] |
| REQ-UI-029 | The app shall word every integrity indicator as a statement about bytes since ingest. [example] |
| REQ-UI-104 | The app shall never use "authentic", "verified evidence", "admissible" or "forensically sound" (D7141-038). [example] |
| REQ-UI-030 | When a user searches, the app shall search as RFC-0012 specifies, link each result to its record, and label each result derived with the method or methods that found it (RFC-0012 REQ-SRC-010, 141). [example] |
| REQ-UI-031 | If a search finds nothing, then the app shall say `"no match by <methods>"`, naming each method that ran (RFC-0012 REQ-SRC-017), never that the text is absent. [example] |
| REQ-UI-046 | If a search reaches its time bound (RFC-0002 REQ-SEC-096, 097), then the app shall say the search was incomplete, naming each leg that did not finish (RFC-0012 REQ-SRC-234), and show the results found so far, never "no match". [example] |
| REQ-UI-009 | While a session of 100,000 records with corpus-like line sizes (p50 1.7 KB, p99 70 KB, ten 2 MB lines; the `fixtures/perf/` profile) is open in a window whose content area is 1280 by 800 CSS px on the reference machine, all rows in the viewport shall be painted with gutters and the band filled within 1 s of the open-session request. [example] |
| REQ-UI-105 | While a session of 100,000 records with corpus-like line sizes (p50 1.7 KB, p99 70 KB, ten 2 MB lines; the `fixtures/perf/` profile) is open in a window whose content area is 1280 by 800 CSS px on the reference machine, the renderer's main-thread work per frame shall stay under 96% of the frame interval at p95 (16 ms at 60 Hz, 8 ms at 120 Hz) during a scripted scroll at 5,000 px/s for 10 s. [example] |
| REQ-UI-114 | While a session of 100,000 records with corpus-like line sizes (p50 1.7 KB, p99 70 KB, ten 2 MB lines; the `fixtures/perf/` profile) is open in a window whose content area is 1280 by 800 CSS px on the reference machine, the compositor shall drop at most 1% of frames during a scripted scroll at 5,000 px/s for 10 s. [example] |
| REQ-UI-032 | While a session of 100,000 records is open on the reference machine, for each query in `fixtures/perf/queries.json` (a rare token, a common token, a prefix), the first 50 results shall be painted within 500 ms of the search request. [example] |
| REQ-UI-033 | The renderer shall load fonts only from bundled files. [example] |

### Provenance band (D7141-032)

| ID | Requirement (EARS) |
| ---- | -------------------- |
| REQ-UI-003 | While the band is on (the default), it shall show the harness and native session ID, the transcript identity, the source file name and band hash, the locators of the first and last fully visible records, the session content root in full, the viewsesh version and build hash, and the render time in UTC. [example] |
| REQ-UI-034 | When a frame is painted, the band shall describe that frame's rows. [property] |
| REQ-UI-106 | While the band cannot describe a painted frame's rows, it shall show an "updating" marker in place of the range. [property] |
| REQ-UI-050 | The session list container's `scrollTop` and `scrollLeft` shall stay 0. [example] |
| REQ-UI-107 | The session list's visible offset shall change only in a renderer commit that also updates the band. [example] |
| REQ-UI-120 | The session list shall handle wheel, trackpad, keyboard, focus and scrollbar input in script (REQ-UI-107). [example] |
| REQ-UI-035 | If the painted rows span more than one source file or transcript, then the band shall show the first and last of each and their counts. [example] |
| REQ-UI-044 | If no record is fully visible, then the band shall show the locator of the record covering the viewport and the visible byte range within it, or, when the viewport shows the end of one record and the start of the next, the locator and visible byte range of each, marked partial. [example] |
| REQ-UI-004 | The band's field set and field order shall be configurable. [example] |
| REQ-UI-047 | The band's position shall be configurable to any window edge. [example] |
| REQ-UI-048 | The band's density shall be configurable. [example] |
| REQ-UI-049 | The full source path shall be a band field that is off until the user turns it on. [example] |
| REQ-UI-036 | If a field of the REQ-UI-003 set is hidden while the band is on, then the band shall show a marker naming the hidden fields. [example] |
| REQ-UI-037 | A new band field shall be added by registering a field provider whose output is rendered as text. [example] |
| REQ-UI-108 | The v0.1 app shall accept only band field providers built into the bundle. [example] |
| REQ-UI-005 | Components shall take colour, type and spacing only from design tokens. [example] |
| REQ-UI-109 | The app shall ship light, dark and export token sets. [example] |
| REQ-UI-038 | The band shall offer the REQ-PRV-027 scope statement as a field. [example] |

### Notices and bundled documents

| ID | Requirement (EARS) |
| ---- | -------------------- |
| REQ-UI-010 | When the app first runs, it shall show each supported harness's documented local retention (Claude Code: 30 days by default through `cleanupPeriodDays`, sessions started or continued in Claude Desktop or Cowork exempt by default; others: unknown) with a link to the bundled "Preserving agent sessions" document. [example] |
| REQ-UI-110 | When the app first runs, it shall read or change no harness setting. [example] |
| REQ-UI-056 | Bundled documents (the methodology, "Preserving agent sessions") shall be rendered to HTML at build time. [example] |
| REQ-UI-111 | Bundled documents shall be served by app:// (REQ-SEC-006). [example] |
| REQ-UI-112 | Bundled documents shall be shown in an in-app document view of the same window, never through navigation or a new window. [example] |
| REQ-UI-039 | When the running build is older than 90 days by its embedded build date, the app shall say so, without any network check. [example] |

### Exports (v0.1 ranges; whole sessions in RFC-0009, productions in RFC-0006)

| ID | Requirement (EARS) |
| ---- | -------------------- |
| REQ-EXP-001 | When a user exports the visible area, the app shall write a PNG of it with the band. [example] |
| REQ-EXP-002 | When a user exports a range as PDF, the app shall render each chunk (REQ-EXP-015) in a new hidden export window that is closed after its print, without virtualization, at a fixed width and scale. [example] |
| REQ-EXP-015 | When a user exports a range as PDF, the app shall lay it out and print it in chunks of at most 4 Mi rendered code units (a marker counts its rendered length, and at least 16). [example] |
| REQ-EXP-016 | An HTML export shall be written without an export window (REQ-EXP-005). [example] |
| REQ-EXP-008 | Every PDF and HTML export shall render record content from record bytes through the session view's text renderer (REQ-UI-006, 026, 027). [property] |
| REQ-EXP-017 | Every PDF and HTML export shall include every byte of each record in its range. [property] |
| REQ-EXP-011 | A PNG export shall show a REQ-UI-006 marker on each record its edges cut. [example] |
| REQ-EXP-018 | A PNG export's sidecar data shall carry every byte of every record with any visible part. [example] |
| REQ-EXP-012 | A JSON export shall carry every byte of each record in its range, unrendered. [example] |
| REQ-EXP-013 | If a PDF export's second layout pass gives any chunk a page count or page breaks other than the first pass's, then the export shall fail with an error. [example] |
| REQ-EXP-019 | If a PDF export's second layout pass gives any chunk a page count or page breaks other than the first pass's, then the export shall write no `export` custody entry. [example] |
| REQ-EXP-020 | If a PDF export's second layout pass gives any chunk a page count or page breaks other than the first pass's, then the export shall leave no partial files. [example] |
| REQ-EXP-003 | Every PDF page, and an HTML export in static escaped text outside its data blocks (with the first and last locator of the export and no page count), shall print the export content root and the session content root, each labelled; the custody anchor before the export's own entry, labelled "log seq N (before this export)"; the first and last locator on that page; "page n of m" and, for an export of several files, "file k of K"; the viewsesh version and build hash; the render time and zone; and the REQ-PRV-027 statement. [example] |
| REQ-EXP-004 | Every export shall be written with its manifest and the data of RFC-0002 REQ-PRV-030 beside it. [example] |
| REQ-EXP-021 | Every export shall be logged in one custody entry that lists every file's hash and pages. [example] |
| REQ-EXP-022 | Every export's custody entry (REQ-EXP-021) shall be written beside each exported file as `<export>.custody.json`. [example] |
| REQ-EXP-023 | A session export shall keep its data file and its custody sidecar, which also carries its export set's chain, in `data/` (RFC-0009 REQ-EXP-207, 226). [example] |
| REQ-EXP-005 | An HTML export shall be one file holding the viewer and JSON data blocks of at most 64 MiB each with exactly the exported records (bytes in base64, with record hashes), their provenance fields and the export manifest. [property] |
| REQ-EXP-024 | The library shall never store rendered HTML (D7141-008, D7141-047). [property] |
| REQ-EXP-009 | The HTML export viewer shall apply REQ-UI-007, 026, 027, 091 and REQ-SEC-011, rendering from the record bytes in its data block. [property] |
| REQ-EXP-006 | Every transcript-derived value written into an HTML export or a PDF header or footer shall be escaped for its context (in JSON data blocks `<` as `\u003c`, `>` as `\u003e`, `&` as `\u0026`, U+2028 as `\u2028` and U+2029 as `\u2029`; in templates, HTML-escaped). [property] |
| REQ-EXP-014 | Every PDF and HTML export shall render record content through the session view's content renderer (REQ-UI-057 to 061, 092 to 101, 119), in the form the REQ-UI-060 toggle shows for each record when the export starts (for an RFC-0009 session export, which no view's toggle reaches, the formatted form). [example] |
| REQ-EXP-025 | The manifest of every PDF and HTML export shall name the session's form and each record whose form differs (REQ-EXP-014). [example] |
| REQ-EXP-007 | An HTML export shall carry the CSP `default-src 'none'; script-src 'sha256-…'; style-src 'sha256-…'; img-src data:; font-src data:; base-uri 'none'; form-action 'none'` with the hashes of its viewer script and style. [example] |

### Command line

| ID | Requirement (EARS) |
| ---- | -------------------- |
| REQ-CLI-001 | The CLI shall provide `ingest`, `list`, `show`, `verify` (with `--session <selector>`, RFC-0002 REQ-PRV-045), `reparse [--harness <name>]` (RFC-0002 REQ-PRV-041, 063, 064), `handover`, `export` (RFC-0009 REQ-EXP-221: HTML, Markdown and JSON; PNG and PDF stay in the app), `search` and `index` (RFC-0012 REQ-SRC-090, 238), and `diagnostics` (RFC-0013 REQ-CLI-110). [example] |
| REQ-CLI-009 | Each CLI command that writes to the library, a migration included, shall accept `--wait <seconds>` (RFC-0002 REQ-STO-021). [example] |
| REQ-CLI-010 | Each CLI command that opens the library shall accept `--migrate` (RFC-0002 REQ-STO-026). [example] |
| REQ-CLI-011 | When a CLI command is given `--help`, it shall exit 0. [example] |
| REQ-CLI-028 | When a CLI command is given `--help`, it shall print usage. [example] |
| REQ-CLI-012 | If a CLI command is given an unknown flag, then it shall exit 2. [example] |
| REQ-CLI-007 | `ingest` shall accept `--custodian <text>`. [example] |
| REQ-CLI-013 | `ingest` shall record the `--custodian` text as asserted by the operator. [example] |
| REQ-CLI-003 | `list` and `show` shall offer JSON lines output with a versioned schema. [example] |
| REQ-CLI-004 | Every CLI command shall exit 0 on success. [example] |
| REQ-CLI-014 | Every CLI command shall exit 2 on a usage error, a selector or version key that matches nothing or several, or an output path its command refuses (RFC-0009 REQ-EXP-221). [example] |
| REQ-CLI-015 | Every CLI command but `diagnostics` (RFC-0013 REQ-CLI-111) shall exit 3 with the reason when its target or the library cannot be read or opened (REQ-STO-053; for a synced or unknown location that neither the app nor `--allow-synced` has confirmed, RFC-0013 REQ-SEC-535). [example] |
| REQ-CLI-016 | Every CLI command but `diagnostics` (RFC-0013 REQ-CLI-111) shall exit 6 when the library needs a newer viewsesh (RFC-0002 REQ-STO-048). [example] |
| REQ-CLI-017 | Every CLI command but `diagnostics` (RFC-0013 REQ-CLI-111) shall exit 5 when the library needs `--migrate` (RFC-0002 REQ-STO-045). [example] |
| REQ-CLI-018 | Every CLI command shall exit 4 when it cannot take the writer lock in time (RFC-0002 REQ-STO-021). [example] |
| REQ-CLI-019 | Every CLI command shall exit 1 when it fails after it starts, a `verify` mismatch included, except where REQ-CLI-020 requires 7. [example] |
| REQ-CLI-020 | `verify --expect-root` shall exit 7 when it meets an incomplete content root (RFC-0002 REQ-PRV-078). [example] |
| REQ-CLI-021 | When more than one of the exit codes of REQ-CLI-004 and 014 to 020 applies, a CLI command shall exit with the first that applies in the order 0, 2, 3, 6, 5, 4, then 1 or 7. [example] |
| REQ-CLI-005 | The CLI shall write control, invisible and bidirectional characters to a terminal as the REQ-UI-026 markers. [property] |
| REQ-CLI-022 | The CLI shall write raw bytes only with `--raw` to a file or pipe. [example] |
| REQ-CLI-023 | The CLI shall write every REQ-UI-026 code point in JSON output as a JSON `\uXXXX` escape. [property] |
| REQ-CLI-024 | If `--raw` is given while standard output is a terminal, then the CLI shall exit 2. [example] |
| REQ-CLI-025 | If `--raw` is given while standard output is a terminal, then the CLI shall write nothing. [example] |
| REQ-CLI-006 | Where the CLI runs under plain Node, it shall run under the floor Node release that RFC-0008's toolchain pins name (`.github/tool-pins.json`, "Toolchain pins") or any later release. [example] |
| REQ-CLI-026 | Where the build is packaged, the CLI shall run through a `viewsesh` launcher that starts a fixed CLI entry point in the app, not through `ELECTRON_RUN_AS_NODE` (D7141-040). [example] |
| REQ-CLI-008 | Each release binary shall pass a forensic smoke suite through the `viewsesh` launcher (ingest of the reference fixtures, `verify` against expected roots, a JSON export against golden values). [example] |
| REQ-CLI-027 | The results of each release binary's REQ-CLI-008 smoke suite shall be published per artifact, keyed by build hash, OS and architecture (RFC-0008, "Release artifacts"). [example] |

### Security

IDs REQ-SEC-001 to 049 and 400 to 449
([ranges](README.md#requirement-id-ranges)).

| ID | Requirement (EARS) |
| ---- | -------------------- |
| REQ-SEC-001 | Every window shall run with context isolation and the sandbox on, Node integration off and spellcheck off. [example] |
| REQ-SEC-004 | The app:// protocol shall send the CSP `default-src 'none'; script-src 'self'; style-src 'self'; img-src 'self' data: blob:; font-src 'self'; connect-src 'none'; object-src 'none'; frame-src 'none'; base-uri 'none'; form-action 'none'` as a response header. [example] |
| REQ-SEC-005 | Every window shall block navigation and new windows. [example] |
| REQ-SEC-006 | The app:// handler shall serve only files whose real path is inside the packaged renderer directory, and answer 404 for everything else. [example] |
| REQ-SEC-022 | The app:// handler shall not be registered with `bypassCSP`. [example] |
| REQ-SEC-002 | The main process shall reject any IPC message whose sender is not a main frame of a window it created with origin `app://viewsesh`, or whose channel is not allowed for that window type (export windows get render channels and the `log` channel of RFC-0013 REQ-LOG-011 only), or that fails its schema. [example] |
| REQ-SEC-007 | The main process shall accept a raw path string over IPC only on the drop-resolution channel, only from a main window's main frame. [example] |
| REQ-SEC-023 | The main process shall answer each raw path string it accepts under REQ-SEC-007 with single-use tokens. [example] |
| REQ-SEC-024 | The main process shall accept, on every IPC channel other than the drop-resolution channel, a path or export destination only as a single-use token it issued on the drop-resolution channel or for its own dialog, and reject any other path, reused token or token of another window. [example] |
| REQ-SEC-025 | The main process shall log every path, reused token or token of another window that it rejects under REQ-SEC-024, each path as its SHA-256. [example] |
| REQ-SEC-015 | The preload's drop API shall accept only `File` objects. [example] |
| REQ-SEC-026 | The preload's drop API shall resolve each `File` object with `webUtils.getPathForFile`. [example] |
| REQ-SEC-401 | The preload's drop API shall discard each empty result of `webUtils.getPathForFile`. [example] |
| REQ-SEC-027 | The preload's drop API shall be the only sender on the drop-resolution channel. [example] |
| REQ-SEC-028 | No bridge function shall accept a path string from the main world. [example] |
| REQ-SEC-017 | While the app runs outside `--cli` mode, the main process shall ignore path arguments in argv, `second-instance` argv and `open-file` events. [example] |
| REQ-SEC-029 | While the app runs in `--cli` mode, argv, `VIEWSESH_HOME`, `VIEWSESH_DATA_DIR` and settings shall be its only path sources besides the default locations of RFC-0013's paths module. [example] |
| REQ-SEC-008 | The app shall never pass a transcript-derived value to `shell.openExternal` or `shell.openPath`. [example] |
| REQ-SEC-030 | Every session's permission handler shall deny every request. [example] |
| REQ-SEC-003 | Every session shall cancel any request whose scheme is not `app:`, `data:` or `blob:` (the update process makes its requests outside every session, RFC-0010 REQ-SEC-314). [example] |
| REQ-SEC-031 | Every session shall log the scheme of each request it cancels (REQ-SEC-003) and the SHA-256 of its host and of its URL, never the host or the URL. [example] |
| REQ-SEC-009 | Main, utility, search, index, update, preload and CLI code shall import none of `node:http`, `https`, `http2`, `net`, `tls`, `dgram`, `dns`, `undici`, Electron `net` or `autoUpdater`, nor reference `fetch`, `WebSocket` or `EventSource`, except the modules RFC-0010 REQ-SEC-309 names. [example] |
| REQ-SEC-032 | Each Node process but the update process, and each worker thread, shall replace the `fetch`, `WebSocket` and `EventSource` globals at startup, before it loads other code, with functions that throw and log. [example] |
| REQ-SEC-010 | The app and the CLI shall open no outbound network connection and make no DNS query, except the update process's lookups of the hosts RFC-0010 REQ-SEC-301 allows and its HTTPS connections to them, which never run for the CLI (RFC-0010 REQ-UPD-014). [example] |
| REQ-SEC-011 | Renderer code shall not use `dangerouslySetInnerHTML`, `innerHTML`, `outerHTML`, `insertAdjacentHTML`, `document.write`, `srcdoc`, `DOMParser`, `createContextualFragment` or `<webview>`, except one allow-listed module that inserts the build-time HTML of bundled documents (REQ-UI-056). [example] |
| REQ-SEC-012 | Each IPC page shall carry at most 256 KiB per field and 4 MiB in total. [example] |
| REQ-SEC-033 | A field larger than the REQ-SEC-012 per-field cap shall load on demand in windows of at most 1 MiB behind a REQ-UI-006 marker. [example] |
| REQ-SEC-013 | If the utility process that runs the core (Design, "Components") exits unexpectedly, then the main process shall report the failed source and the job that was running. [example] |
| REQ-SEC-034 | If the utility process exits unexpectedly, then the main process shall not run the job that was running again. [example] |
| REQ-SEC-035 | If the utility process exits unexpectedly, then the main process shall keep its queue of further writing jobs. [example] |
| REQ-SEC-036 | If the utility process exits unexpectedly, then the main process shall save the exit's details as a pending `process-exit` custody entry (RFC-0002; Design, "Components"). [example] |
| REQ-SEC-037 | If the utility process exits unexpectedly, then the main process shall start a new utility process that appends the pending `process-exit` entry (REQ-SEC-036) as its next writing job. [example] |
| REQ-SEC-038 | If the utility process exits unexpectedly, then the main process shall keep running. [example] |
| REQ-SEC-039 | If the utility process exits unexpectedly three times within 60 s, then the main process shall stop restarting the utility process. [example] |
| REQ-SEC-040 | If the utility process exits unexpectedly three times within 60 s, then the main process shall say that it has stopped restarting the utility process. [example] |
| REQ-SEC-041 | If the utility process exits unexpectedly, then the pending `process-exit` entries that REQ-SEC-036 saves shall stay saved until a utility process appends them. [example] |
| REQ-SEC-042 | A parse process killed by the watchdog shall be a limit outcome, not an unexpected exit (RFC-0002 REQ-SEC-095). [example] |
| REQ-SEC-043 | The update process's exit shall be a finished or failed check that writes no custody entry (RFC-0010 REQ-UPD-011). [example] |
| REQ-SEC-016 | If a renderer or export window's process exits unexpectedly, then the main process shall report the session and record range. [example] |
| REQ-SEC-044 | If a renderer or export window's process exits unexpectedly, then the main process shall save the exit's details as a pending `process-exit` custody entry. [example] |
| REQ-SEC-045 | The utility process shall append each pending `process-exit` entry that REQ-SEC-044 saves as its next writing job (REQ-SEC-037). [example] |
| REQ-SEC-046 | If a renderer or export window's process exits unexpectedly, then the main process shall offer to reload. [example] |
| REQ-SEC-018 | While a PDF export renders, each export window shall hold at most one chunk (REQ-EXP-015) in its DOM, whatever the size or content of the range or of any one record. [example] |
| REQ-SEC-047 | While a PDF export renders, each export window's process shall keep its working set under 3 GiB, whatever the size or content of the range or of any one record. [example] |
| REQ-SEC-014 | Release builds shall turn off the RunAsNode, EnableNodeOptionsEnvironmentVariable, EnableNodeCliInspectArguments and GrantFileProtocolExtraPrivileges fuses and turn on ASAR integrity and only-load-from-ASAR. [example] |
| REQ-SEC-019 | If a release build starts with a `--remote-debugging-port`, `--remote-debugging-pipe`, `--inspect`, `--inspect-brk` or `--js-flags` switch, then it shall exit before it opens a window or the library. [example] |
| REQ-SEC-020 | The app and the CLI shall write product logs only inside the library or, while no library is open, in `logs/` under RFC-0013's state role (RFC-0013 REQ-LOG-017, 018), with the permissions of RFC-0002 REQ-SEC-061 and 094. [example] |
| REQ-SEC-048 | The product logs of the app and the CLI shall hold no record content. [example] |
| REQ-SEC-049 | The product logs of the app and the CLI shall name each source by file hash and locator, a locator by its kind and numbers and any locator bytes by their SHA-256 (RFC-0013 REQ-SEC-526). [example] |
| REQ-SEC-021 | Where the CLI runs under plain Node 25 or later, it shall run under `--permission` with read grants only for its code, the library and the command's input (the chosen root of `ingest`, the target of `verify`, the model directory of `search` and `index`), `settings.json` for `search`, `index` and `diagnostics` (RFC-0012 REQ-SRC-092, 281; RFC-0013 REQ-CLI-110), the config role's `updates-off` and `update-state.json` for `diagnostics` (RFC-0013 REQ-CLI-110), read and write grants only for the library, the outputs the command names (`export --out`, `handover <dest>`, `verify --log`), the user-data directory (RFC-0013's config role), where RFC-0013's file helper writes the replacement of `settings.json`, for `index --pause` and `--resume` (RFC-0012 REQ-SRC-277, 278; RFC-0013 REQ-PTH-020), `work/` under RFC-0013's cache role, where it keeps its own `work/<id>/` for SQLite's temporary files and, when there is no library, its working copies, and deletes stale ones (RFC-0013 REQ-PTH-016, 017, 031, 032, 035, 036; RFC-0002 REQ-PRV-050), and, while no library is open, `logs/` under RFC-0013's state role (RFC-0013 REQ-LOG-018), `--allow-child-process` only to fork its parse process, and no `--allow-worker`, `--allow-net` or `--allow-addons`. [example] |
| REQ-SEC-400 | Where the CLI runs under plain Node 25 or later, it shall fork the parse process with an explicit `execArgv` holding `--permission`, read grants only for its code and its working-copy directory, and read and write grants only for its own `work/<id>/` under RFC-0013's cache role, for SQLite's temporary files (RFC-0013 REQ-PTH-031, 032, 035, 036). [example] |

## Design

### Components

```text
packages/core      adapters, store, dedup, provenance, verify, export model,
                   the text renderer's transformations and the content
                   renderer's syntax tree (D7141-072)
                   no Electron, DOM or network imports (lint rule)
packages/cli       viewsesh CLI over core; ships the HTML export viewer;
                   never touches the network
apps/desktop
  main             windows, app:// protocol, IPC router, dialogs, path tokens,
                   request blocking, writing-job queue, CLI launcher entry
                   (--cli), update scheduler and install module (RFC-0010),
                   pending process-exit entries; opens no database file
                   outside --cli mode (REQ-STO-007)
  utility process  core: ingest, store, verify, session exports; no
                   search in the app (RFC-0012); takes the writer lock
                   per writing job and appends process-exit entries
                   (node:sqlite is synchronous)
  parse process    one per foreign SQLite source set: no library handle,
                   streams records to the utility process (RFC-0002 REQ-SEC-060)
  update process   one per update check, then ended: the only network client,
                   to GitHub only; no library handle; never in --cli mode
                   (RFC-0010, "Process")
  search process   answers every search, read-only, normal priority; a
                   query worker thread embeds queries (RFC-0012)
  index process    lowest priority: embeddings, in index worker threads,
                   and keyword helpers; reads viewsesh.db read-only;
                   writes index/search.db (RFC-0012)
  preload          typed bridge; File objects to path tokens via the main
                   process
  renderer         React 19 + TanStack Virtual; no Node, no network
```

Data flow: the preload resolves dropped `File` objects to paths and sends
them on the drop-resolution channel, the one channel that takes raw paths;
the main process answers with single-use tokens (REQ-SEC-007, 015, 023,
024, 026, 027), and every other request carries tokens, never paths. The
main process cannot tell preload code from main-world code in the same
frame, so the guarantee rests on context isolation and on no bridge
function taking a path string. A dropped path that no longer exists, or a
folder that cannot be read, still resolves, so the main process checks
each path before it issues a token (REQ-UI-015, 065).

The utility process ingests and streams progress; the renderer pages
records over IPC, each page capped (REQ-SEC-012). In `--cli` mode the core
runs in the CLI's own process, without the REQ-STO-002 bound.

Outside `--cli` mode the main process never opens the database
(REQ-STO-007). It holds the queue of writing jobs and passes each to the
utility process, which takes RFC-0002's writer lock for that job only, so
the CLI can write while the app is idle (RFC-0002, "One writer").

Files and logs follow [RFC-0013](0013-application-files-and-logging.md).
The main process, the utility process and the CLI write product logs;
the parse process relays its records to the utility process or the CLI,
and the update, search and index processes, renderers and export windows
to the main process (RFC-0013 REQ-LOG-010, 011). Each process that opens
`node:sqlite` keeps SQLite's temporary files for its life in its own
`work/<id>/` under RFC-0013's cache role, whose path the process that
starts it chooses; the CLI in packaged `--cli` mode chooses its own
(RFC-0013 REQ-SEC-506, REQ-PTH-031, 032, 036, 037).

When the utility process, a renderer or an export window exits
unexpectedly, the main process saves the exit's details as a pending
`process-exit` entry: one file under `pending/` in the directory of
RFC-0013's data role (the user-data directory on macOS and Windows),
owner-only on macOS and Linux and, on Windows, keeping its folder's
inherited ACL (RFC-0002 REQ-SEC-061, 094), written whole and renamed,
that names its library, the exit's time and a random ID. The
utility process, a new one if the old one exited, appends its library's
pending entries before any other job and deletes each file only after its
entry commits; an entry that records the file's ID makes a second append
after a crash detectable and skippable (RFC-0002, "Custody chain" and "One
writer"). So a pending entry survives a quit, a main-process crash and an
update restart (RFC-0010 REQ-UPD-009), and the job the exit stopped is
reported, never run again (REQ-SEC-013, 016, 034, 036, 037, 041, 044,
045).

The update process, an Electron `utilityProcess` like the core's, is the
one exception to no network (D7141-061): the main process starts it for
each check and gives it no library handle, it fetches only from the
project's GitHub Releases, and it never runs for the CLI (RFC-0010,
"Process"). "The utility process" in this RFC means the core's; the search
and index processes are not it, and their exits write no custody entry
(RFC-0012 REQ-SRC-188, 219).

### Renderer directory

The packaged renderer directory in REQ-SEC-006 means the directory holding
the renderer bundle. For a watch build it is `apps/desktop/.vite/renderer/`
([RFC-0021](0021-developer-experience-and-releases.md), REQ-DEV-002).
The same real-path check, 404 response, request filter and content security
policy apply to both builds (REQ-SEC-003, 004, 006).

### Session view rendering

- One session per view: each transcript in source order, subagents as
  subtrees; each link is a derived value naming its method (`id`,
  `sidecar-id`, `path-id` or `position`, RFC-0003 REQ-ING-014).
- Rows render from record bytes through one text renderer, which applies the
  marker rules after any JSON unescaping and exports its transformation
  registry (REQ-UI-028): `json-unescape`, `code-point-marker` and
  `invalid-byte-marker`. The raw panel shows the bytes; the content view
  shows decoded values through the content renderer (next section).
- Every rendered value is a typed `RenderValue` (field, computed or
  derived), enforced by the type checker: gutter, band, library and panel
  components take only `RenderValue` props and render them through one
  component, and a GritQL rule (a Biome plugin; Biome is approved,
  D7141-069) bans any other JSX expression child in those components
  (REQ-UI-008).
- Recomputing a painted row's record hash costs about 1.7 KB of hashing at
  p50 (REQ-UI-040).

### Content rendering (D7141-072)

One content renderer, in the renderer process and in the HTML export
viewer, renders each row's decoded content (REQ-UI-024). Its parser and
syntax tree, and the text renderer's transformations, live in
`packages/core`, so RFC-0009's Markdown writer serializes, with the same
markers, the tree the view draws. The adapter's field map says what each
field is (RFC-0003, "Field maps and catalogs"):

| Content | Renders as |
| --------- | ----------- |
| Message text (user, assistant, system) | Markdown (REQ-UI-057, 092 to 094) |
| Tool call | tool name, indented arguments, a command line as a code block (REQ-UI-061) |
| Tool result | code blocks (REQ-UI-058, 095 to 098, 119); command output with SGR styles (REQ-UI-059) |
| Any other value, an unparsed record, a field loaded in windows (REQ-SEC-033) | one code block of its text |

**Markdown.** The renderer parses CommonMark with GFM tables and
strikethrough into a syntax tree and maps each node to a React element
from a fixed table; nothing is built from an HTML string (REQ-SEC-011). The
allow-list:

- blocks: `p`, `h1` to `h6`, `blockquote`, `ul`, `ol`, `li`, `pre` with
  `code`, `hr`, `table`, `thead`, `tbody`, `tr`, `th`, `td`
- inline: `em`, `strong`, `del`, `code`, `br`, `span`

Attributes come only from the renderer's fixed list: class names of the
design tokens, and a table column's alignment from GFM's three values.
Content never names an element or an attribute (REQ-UI-007, 091):

- An HTML block renders as a code block; inline HTML as inline code text.
- A link, autolink or image renders as a `span` of text: the link text or
  "image:" with its alt text, then the target in code style. Nothing is
  fetched, opened or clickable.
- A fence's info string shows as a text label over its block, never as a
  class; v0.1 has no syntax highlighting.
- List numbers show as written, as text, never as a `start` attribute;
  task-list boxes show as their text.
- Character references (`&amp;`, `&#x202E;`) show as written, never
  decoded, so no reference can produce a hidden character.
- Nesting deeper than 32 levels (REQ-UI-094), and a field loaded in
  windows (REQ-SEC-033), render as one code block that says why, so a
  crafted record cannot exhaust the renderer (RFC-0004 T5).

**Markers inside rendered content.** The renderer finds the REQ-UI-026 and
027 code points and bytes in the decoded text before parsing, and the
parser treats each run (REQ-UI-051) as one opaque text unit: syntax never
consumes, joins or reorders one, and a marker renders the same in a
paragraph, a table cell, a link target or a code block. The renderer keeps
a source map: every decoded character is in a rendered text node or in a
syntax range the renderer records, in source order. Consumed syntax is a
registered transformation, not hidden content (REQ-UI-006); the raw toggle
shows it.

**Code blocks.** A code block renders in the bundled monospace font with
`white-space: pre` and a CSS `tab-size` of the field's tab width, so the
text keeps its tab characters for copying (REQ-UI-058, 095). The width is
the one the adapter's field catalog states, else 8. East Asian Wide and
Fullwidth characters take two columns, which the monospace font must
honour. A block wider than the content column is its own horizontal
scroll container, not the session list (REQ-UI-050), with a visible
scrollbar and a marker on each cut edge, so a screenshot shows that a line
goes on. PDF pages cannot scroll: there an over-wide line continues on the
next printed line after a continuation mark that is not part of the text.

**Command output.** The SGR allow-list (REQ-UI-059): 0 and the empty
parameter list (reset), 1 (bold), 22 (normal intensity), 30 to 37 and 90
to 97 (foreground colours) and 39 (default foreground). Each colour maps to
a design token that meets WCAG 2.2 AA contrast on the content background in
every token set (D7141-060), so no allow-listed sequence can hide text.
Background colours, conceal, blink, 256-colour and true-colour forms, other
CSI sequences, OSC (hyperlinks, clipboard), DCS, the C1 CSI and a sequence
cut off by the end of the field show their ESC or C1 code point as a
REQ-UI-026 marker and the rest of the sequence as text. Outside command
output, ESC is always a marker.

**Tool calls.** Arguments render as indented JSON from the record's own
text: keys in source order, duplicates kept, numbers and string escapes as
written; only whitespace between tokens changes. An escape of a REQ-UI-026
code point also shows that code point's marker. A command line renders as
its own code block, unescaped. A result stays in its own row (REQ-UI-002),
which names the call it answers through RFC-0003's derived link
(REQ-ING-014).

**Raw toggle.** The toolbar switches the session between formatted and raw,
and each row's gutter switches that row and states its form (REQ-UI-060,
100). Raw shows the decoded text as one code block with every marker and
no Markdown or SGR styling. The raw panel (REQ-UI-025) still shows the
bytes and hex.

**Registry.** The content renderer adds these REQ-UI-028 entries, each the label
of an entry in the methodology's "Rendering and its transformations": `markdown`
(the parser, its version and the allow-list), `html-as-text`, `link-inert`,
`tab-stop`, `pdf-line-continuation`, `sgr-style` (with the allow-list) and
`json-indent`. Exports name the form they rendered (REQ-EXP-025).

### Provenance band

- Fixed to a window edge, on by default, switchable from the toolbar.
- Every value is an identifier any store with the same adapter versions,
  SQLite engine and limits rebuilds from the same sources (RFC-0002
  REQ-PRV-022, 040, 071 to 078, 092): harness and native IDs, transcript
  identity, file and record hashes, locators, the session content root.
  Store-local row IDs and the custody anchor never appear by default.
- Chromium scrolls a native scroll container on the compositor thread,
  before script runs, so a band updated by React would lag the painted rows.
  The session list is not a scroll container (`overflow: clip`, so focus,
  `scrollIntoView` and selection drags cannot scroll it either): non-passive
  wheel, trackpad and keyboard handlers, a focus handler and a custom
  scrollbar set the offset, and rows move by a transform in the same React
  commit as the band (REQ-UI-034, 050, 107, 120). Keyboard scrolling and the
  accessibility tree keep working through those handlers.
- TanStack Virtual's scroll commands clamp to the container's
  `scrollHeight`, which a clip container does not grow, and Chromium caps
  an element's height at about 2^25 device pixels, below a 100,000-record
  session's height, so viewsesh computes every scroll target from the
  virtualizer's measurements and writes its offset store itself. The
  offset stays on whole device pixels, so the band and the painted rows
  agree at the viewport's edges
  ([spike 7141-65](../docs/research/7141-65-100k-rows.md)).
- Field providers register an ID, a label, a function from the painted-row
  state to text, and a default position.
- No hash of the visible rows: it would change on every scroll. Hash-stamped
  pages come from exports.

### Theming and fonts

Design tokens as CSS custom properties in one file; a lint rule bans
literal colours, sizes and font names in components. Light and dark sets
follow the OS or a toggle; a fixed export set renders exports. Fonts are
bundled (candidates await tool evaluation).

### Exports

A PDF export renders each chunk in a new hidden export window of
REQ-EXP-002, with the export token set and the session view's text and
content renderers (REQ-EXP-014). Chunks are measured in rendered code
units, each marker at its rendered length and at least 16, so hostile
bytes cannot inflate a chunk or fill it with elements. Memory follows a
chunk's DOM elements, and Chromium gives back only part of what a chunk
used when its DOM is emptied, so a window prints one chunk and closes
(REQ-EXP-002, 015, REQ-SEC-018, 047;
[spike 7141-65](../docs/research/7141-65-export-memory.md)). Each chunk
is one PDF file, numbered "file k of K" (REQ-EXP-003): the export
spike's own 100,000-record profile, with REQ-UI-009's line sizes, made
146 files. v0.1 does not join them; joining files waits for RFC-0006.

The export paginates in the DOM in two passes, after
`document.fonts.ready`. Every page container reserves a footer region of
the same fixed height in both passes; footer fields fill a fixed number of
lines, and a field that would overflow is cut with a REQ-UI-006 marker, its
full value in the manifest.

- Pass 1 lays out each chunk, records its page count and page-break
  locators, and discards it.
- Pass 2 lays it out again with `break-before: page` at the recorded
  locators, writes each footer as escaped DOM text from the records on that
  page with the global "n of m", checks the page count against pass 1
  (REQ-EXP-013), and prints with `printToPDF`; one print call is one file,
  numbered "file k of K".

A record larger than a chunk renders in 1 MiB byte windows that end only at
a code point boundary and never inside a JSON escape, each page stating its
byte range. Chunk and window sizes are injectable in test builds. The
`printToPDF` header and footer templates carry nothing, since they cannot
know which records a page holds.

An HTML export is the viewer plus JSON data blocks of the range's record
bytes, with its footer fields as static text, and no export window.

viewsesh v0.1 does not check that a rendered page matches its data; the
footers tie each page to the export data, and page-level checks are
RFC-0006's (RFC-0002 REQ-PRV-027). Export tests inject the clock and build
identity and compare PDFs by extracted text and per-page footers, per OS.
Bates numbering, load files and production packages are RFC-0006.

### CLI in packaged builds

The packaged app ships a small `viewsesh` launcher that starts the app
binary with `--cli`; the main process then runs the CLI entry point and
exits. Release fuses stay off (REQ-SEC-014). E2E tests run against an
unfused build of the same commit; the release binary itself runs the smoke
suite (REQ-CLI-008), and the methodology names the fuse settings as the
only difference.

The CLI writes RFC-0009's HTML and Markdown session exports without a
window: HTML is the bundled export viewer plus data blocks (REQ-EXP-005),
and Markdown serializes the core's content tree. Its JSON export is
RFC-0009's session data file (REQ-EXP-217), which meets REQ-EXP-012. PNG
and PDF exports need a rendered page, so they stay in the app
(REQ-CLI-001).

Intake scope splits between desktop and CLI in v0.1 (D65ce-001, D65ce-006).
The v0.1 desktop app accepts folder drops and File > Add Folder
(REQ-UI-001, 013) as its primary workflow. The v0.1 CLI keeps
`viewsesh ingest <file>` alongside folder paths as a documented v0.1
capability, with formal single-file requirements deferred to v0.2 (#210).
That v0.2 work specifies desktop single-file import and CLI single-file
intake across this RFC, RFC-0003 and RFC-0011.

### Library location

REQ-STO-001 (release) and REQ-STO-003 (dev, test) set the lookup order.
The flavour is a build-time constant, not `app.isPackaged`. The location
chosen in settings is kept in `settings.json` in the app's user-data
directory, outside any library, so the app and the CLI can find a library
before they open one (REQ-STO-008). It is a UTF-8 JSON object holding a
version `v` and one key per setting, `library` among them. A replacement
is written whole, flushed where the process may (REQ-STO-009) and renamed
over the old file, so a crash leaves one whole file, and keys a newer
release added survive an older one. An unreadable file stays as found
until the user chooses a location; a chosen location that holds no
library (an unmounted disk, a moved folder) is reported, never silently
replaced by a new library. When the library path comes from an
environment variable, the status bar says so (REQ-UI-054). Every role's
directory, the user-data directory (RFC-0013's config role) included,
comes from RFC-0013's paths module, whose names come from RFC-0008's
constants (REQ-BLD-075), which the packager configuration and the CLI
both import (REQ-STO-055). Electron advises keeping an app's own files
apart from the files Chromium writes in `userData`, so the main process
sets Electron's `sessionData` path to `chromium/` under RFC-0013's cache
role before the app is ready (RFC-0013 REQ-PTH-010), which moves
Chromium's storage and caches away from `settings.json`, `pending/` and
the default `library/`.

Opening a hand-over (REQ-UI-062, 068 to 074) is how a user continues work
from a `VACUUM INTO` file, for example after reinstalling an older release
(RFC-0002, "Schema versions"). The location must be absent or empty, so an
existing library is never mistaken for the hand-over. The utility process
follows RFC-0002, "Library files", to create the library, but in place of
building `viewsesh.db.new` it copies the hand-over file to that name,
opens the copy read-only as a foreign SQLite file (RFC-0002
REQ-SEC-059, 084 to 086: defensive mode, limits, `quick_check`), checks
its `application_id`, schema version and schema (REQ-SEC-065, 087, 088)
and its custody chain (REQ-PRV-084). A copy of an earlier schema version
needs the user's confirmation to migrate (REQ-STO-026) before the rename;
on a refusal or a failed check it deletes what it created. Then it renames
the copy, appends the `location-change` entry and only then migrates. The
hand-over file is never written, and the copy continues its chain, so that
entry is appended to the copy, naming the file's path and head as the old
library, with the file's SHA-256 (RFC-0002, "Custody chain"); if another
library was open, REQ-UI-018's entry is written there too. A library
viewsesh refuses (REQ-STO-027, 046 to 048) gets no entry.

### Versions and patches

Electron 45.6.2 (Node 24.23, Chromium 156; pinned under D7141-070), with
45.x patches and minors moved at 30 days by Dependabot or at once for a
security release (Dependabot for advisories, an agent for release-notes
fixes; RFC-0008 REQ-BLD-129, "Toolchain pins", D7141-094, D7141-070), and
major line 46 requiring a new Phase 2 tool evaluation and approval
(D7141-069, D7141-070, D717a-013); TypeScript 7 (`strict`); React 19.3 with
TanStack Virtual 3; Vite 8 through Electron Forge 8 (with its `tar`
override); Vitest 5; Playwright 1.65; Biome 2.6; `@electron/fuses` 2.
Each is approved at the version its
[evaluation record](../docs/engineering/tool-evaluations/README.md) pins
(D7141-069); electron-builder is not adopted. A security release follows
each Electron security patch within 14 days. The CLI's Node floor under
plain Node (REQ-CLI-006) is the release that `.github/tool-pins.json`
names, 24.24.0 at this version, and it follows each 24.x security release
through a change to that file, not to a requirement (RFC-0008 Design,
"Toolchain"). In packaged `--cli` mode the CLI runs on Electron's bundled
Node (REQ-STO-005), 24.23.0 in Electron 45.6.2, below that floor until an
Electron release carries the floor release or a later one.

## Alternatives

- `ELECTRON_RUN_AS_NODE` for the CLI: rejected; it turns the signed app into
  a general Node interpreter and cannot coexist with the RunAsNode fuse.
- Tauri: rejected; three platform webviews from two engine families, and
  Rust as a second language.
- A local web server and the system browser: rejected; no engine control,
  and dropped folders give no paths. Kept as the viewer inside HTML exports.
- better-sqlite3: rejected; a native module rebuilt for every Electron
  version.
- Svelte: rejected for now; its editor tooling needs TypeScript 6.
- 12-hex short hashes in the band: rejected; 48 bits can be matched by a
  forger in hours (review round 2).
- Content as plain text with markers only in v0.1: rejected by D7141-072.
- A Markdown library that emits HTML, cleaned by a sanitizer: rejected; it
  needs an HTML sink (REQ-SEC-011) and trusts the sanitizer's allow-list
  over the renderer's own.

## Security and privacy

Each RFC owns the threats of its own part
([ID ranges](README.md#requirement-id-ranges)):

- RFC-0001: the components it defines (REQ-SEC-001 to 049, 400 to 449)
- RFC-0002: ingest and the store (REQ-SEC-050 to 099)
- RFC-0003: the adapters (REQ-SEC-100 to 149)
- RFC-0004: the supply chain and the agents that build viewsesh
  (REQ-SEC-150 to 199); it also cross-checks the whole set
- RFC-0006: productions (REQ-SEC-200 to 249)
- [RFC-0009](0009-session-exports.md): session exports (REQ-SEC-250 to 299)
- [RFC-0010](0010-updates.md): updates (REQ-SEC-300 to 349)
- [RFC-0013](0013-application-files-and-logging.md): application files
  and logging (REQ-SEC-500 to 549)

Transcripts are hostile input: the renderer has no Node and no network, IPC
is checked by sender, channel and schema, and raw paths cross IPC only on
the drop-resolution channel and are tokens everywhere else. Outside
`--cli` mode only the utility process writes the library's database, one
writing job at a time under RFC-0002's writer lock, and it and RFC-0012's
search and index processes read it (REQ-STO-007, 056, 057). Fetching
updates from the project's GitHub Releases is the one network access the
product makes (D7141-061): only the update process opens connections, to
GitHub only, with no library handle and no transcript data, and the CLI
never touches the network (REQ-SEC-009, 010, 032; RFC-0010). Message
Markdown renders through an allow-list of elements built as React
elements: content never names an element or an attribute, raw HTML shows
as text, links and images are inert text, and only allow-listed SGR styles
with AA contrast survive in command output (REQ-UI-007, 057, 059, 091 to
094, 099). Exports carry only the exported range. The library is
unencrypted (D7141-028), owner-only on macOS and Linux (RFC-0002
REQ-SEC-061), and on Windows keeps the ACL of its folder (RFC-0002
REQ-SEC-094; D7141-135). ASAR integrity (REQ-SEC-014) has no effect on
Linux, and limited value on Windows while its builds are unsigned
(D7141-012); macOS release artifacts are signed with Developer ID,
notarized and stapled on the maintainer's Mac (D7141-090, D7141-156). The
utility and parse processes parse hostile input with full Node and
file-system privileges; RFC-0012's search and index processes read the
same store with the same privileges: a memory-safety flaw in SQLite
reached through a crafted store would run as the user. RFC-0002's SQLite
hardening (REQ-SEC-059, 084 to 086) lowers that risk but does not remove
it. Node's permission model (REQ-SEC-021, 400) confines the CLI's own
JavaScript under plain Node but not `node:sqlite` or native code
([spike 7141-32](../docs/research/7141-32-node-perm-spike.md)). No
Electron process of a release build runs under it: Electron ignores
`--permission` on its command line and in a `utilityProcess`'s
`execArgv`, and reads it only from `NODE_OPTIONS`, which a packaged app
strips and the release fuses turn off
([spike 7141-65](../docs/research/7141-65-electron-permission.md)). So
REQ-SEC-059 and 084 to 086, the working copies of RFC-0002 REQ-PRV-006,
050 and 051, and an `ATTACHED` limit of 0 stay the defence in every
process, the packaged CLI included. Node 24's model leaves network
connects open (24.22.3 in search spike S1 of mission 7141-67; 24.23.0,
which has no network scope, in spike 7141-65), and REQ-SEC-021 applies
from Node 25, so REQ-SEC-010's OS-level network test runs the CLI under
the Node 24 floor as well as under the current release. Grants cannot
narrow at runtime, so the CLI under plain Node computes them, runs
RFC-0013's location checks, sets its backup and indexer markers, chooses
its `work/<id>/` under RFC-0013's cache role, and starts itself again
under `--permission`; the second process creates and locks that
directory (RFC-0013 REQ-PTH-032), and the first deletes it when the
second exits.

## Test plan

| Layer | Proves |
| ------- | -------- |
| Spike 7141-65 (drop path): `webUtils.getPathForFile` returned dropped directories' paths through CDP drops on macOS, Ubuntu and Windows; a manual drag per OS before release (next row) | REQ-UI-001 (gate, passed for CDP drops) |
| E2E through Playwright on the three OSes: CDP `Input.dispatchDragEvent` drops of a folder, two folders, a file, an empty, an unreadable and a missing folder reach the preload's drop API, which resolves each with `webUtils.getPathForFile`; a page-built `new File()` gets no token; one manual drag per OS recorded in the validation report; the dialog path | REQ-UI-001, 013, 015, 065, REQ-SEC-015, 026, 401 |
| E2E: custodian field and `--custodian` give two custodians for the same fixture from two paths | REQ-UI-023, 042, 063, REQ-CLI-007, 013 |
| E2E: outcome counts and file lists for a tree with unknown, unreadable and credential files | REQ-UI-014, 064 |
| DOM tests over fixtures with known values: library rows, absent values, relation counts, a synthetic `.pb` as "preserved, not decoded" | REQ-UI-016, 045, 066 |
| Table-driven unit tests over every location combination and flavour, per OS; the CLI's directory for every RFC-0013 role equals the app's and comes from RFC-0013's paths module; a packaging test on the release artifact ignores `VIEWSESH_DATA_DIR` | REQ-STO-001, 003, 004, 054, 055 |
| In the performance run on the reference machine, outside CI (D7141-149; the tracing row below): in each of the run's five timed launches, ingest 100 MB, verify, and search the 100k fixture while sampling main-process lag with `monitorEventLoopDelay`, gating on the median of the five (Terms); CI's E2E jobs may sample the lag and report it without gating on it | REQ-STO-002 |
| Unit per OS: `settings.json` round-trips a chosen location and keeps a key it does not know; a write killed before its rename leaves the old file whole; an unparsable file, and a chosen location that holds no library, make the app open and create no library and say so, and the CLI exit 3; after a session, nothing Chromium wrote is named `settings.json`, `pending` or `library` | REQ-STO-008, 009, 050 to 053 |
| Bundle check: renderer and preload import no store module, and the main process imports one only through the CLI entry point; a spy over a scripted GUI session shows the main process opening no file REQ-STO-007 names, only its own log | REQ-STO-006, 007, 056, 057 |
| Capability test on RFC-0008's platform matrix under Node (its `capability` job) and Electron's Node (`electron` job), and under the `tool-pins.json` floor Node (`floor` job) | REQ-STO-005 |
| E2E: first-run notices, with a spy showing that no harness settings path is opened; a location change writes `location-change` in the old library and the new library's first entry cites it; the notices of REQ-UI-115 to 118 and 121 are in the first-run view | REQ-UI-010, 017, 018, 067, 110, 115 to 118, 121 |
| E2E over hand-overs of fixture libraries: opening one into a new folder leaves the file's bytes and modification time unchanged, shows the copy's SHA-256, and makes the copy's first new entry a `location-change` naming the file; one of an earlier schema version asks to migrate before the rename, a refusal leaves the folder as it was, and a confirmation renames, logs the `location-change`, then migrates; one of a later version, one with an extra trigger, one failing `quick_check`, one with a broken chain and a file that is not a viewsesh library are each refused and leave the folder as it was; a folder holding a library or any other entry is refused as the location | REQ-UI-062, 068 to 074 |
| Property over generated multi-file sessions: one row per record, each transcript in source order, subtrees at their spawn records, unparsed lines in place; roots, siblings spawned by one record, a transcript with two parent links only the later of which in identity order holds its spawning record, a session with no main transcript, a child whose spawning record is outside the shown version and a cycle of parent links in the order of RFC-0009, "Transcript order"; generated times mark every inversion within a file, at the coarser precision, and never an untimed record; `cc-ts-inversion.jsonl` and a mixed-precision fixture give their expected markers | REQ-UI-002, 021, 075 to 077, 113 |
| DOM tests per harness fixture: gutter fields, lookup prefixes, byte offsets, `encrypted` and `absent` | REQ-UI-019 |
| Edit a blob in a fixture library: the mismatch marker shows and the band is flagged | REQ-UI-040, 078, 079 |
| Property over fixtures carrying each observation kind: markers on exactly the named rows | REQ-UI-041, 080, 081 |
| Property over generated timestamps of each precision, time source and zone source; the display-zone setting | REQ-UI-020, 043, 082 to 084 |
| Property: the panel iterates RFC-0002 "Record provenance fields" and fails when the list grows and the panel does not | REQ-UI-022 |
| E2E: a grown copy from a second acquisition; a live copy | REQ-UI-023 |
| DOM test: a `sqlite-row` record's raw panel shows the canonical-form label, table, rowid and file hash | REQ-UI-025, 085 |
| E2E over a fixture with an extends chain and two divergent versions: the session opens on the longest version, then on the one with the earliest first acquisition, each with "version k of n"; no view mixes records of two versions | REQ-UI-052, 086, 087 |
| DOM tests: writer-asserted gutter values carry the class mark and the legend explains it; the band labels its render time as the local clock, unverified; with `VIEWSESH_HOME` set, the status bar shows the path and the variable | REQ-UI-053, 054, 088 |
| Screenshot test: a fixture whose content copies the band's text and box characters renders inside the content column in content style, and the band never overlaps content | REQ-UI-055, 089, 090 |
| E2E: each bundled-document link opens the in-app view with no navigation, no new window and no `shell.openPath` or `openExternal` call; lint finds HTML sinks only in the one allow-listed module | REQ-UI-056, 111, 112, REQ-SEC-011 |
| Property: for generated records of each locator kind, in formatted and raw form, the rendered text and the renderer's recorded syntax ranges, inverted through the registered transformations, reproduce the record bytes; marked code points (escaped and literal), invalid UTF-8 and surrogates always show markers, inside emphasis, table cells, link targets and code blocks too; the raw panel windows a 1 GiB record | REQ-UI-024 to 028, 102 |
| Property over generated Markdown mixed with HTML blocks and inline HTML (`<script>`, `<img onerror>`, `<iframe>`, `<style>`, `<svg onload>`), links, autolinks and images with `javascript:`, `data:`, `file:` and `http:` targets, attribute-injection strings in link titles, fence info strings and table cells, character references, list start numbers and nesting at and past 32 levels: the DOM holds only allow-listed elements, every attribute is in the renderer's fixed list, HTML shows as text (HTML blocks as code blocks), each link and image shows its target as text, a click opens nothing, no request reaches a test server, and over-deep input renders as one code block | REQ-UI-007, 057, 091 to 094 |
| DOM and screenshot tests over fixtures with tabs at every column from 0 to 16, mixed tabs and spaces, a catalog-stated tab width, 10,000-column lines, CRLF, indented HTML and `ls -l`-style column output: each character's column, measured with `getClientRects` in the monospace font, equals the expected expansion; no line wraps; an over-wide block scrolls horizontally with its edge markers while the session list's offsets stay 0; a PDF export continues an over-wide line after the continuation mark with every character extracted | REQ-UI-058, 095 to 098, 119 |
| Property over generated command output holding each allow-listed SGR parameter, off-list parameters (2, 5, 8, 38;5;n, 38;2, 48), other CSI, OSC 8, OSC 52, DCS, U+009B and sequences cut off at the end of the field: allow-listed sequences become token styles that pass an AA contrast check in every token set and show no marker; every other sequence shows its marker; the same text outside command output shows markers only | REQ-UI-026, 059, 099 |
| DOM tests: the session and row toggles show the decoded text as one code block with every marker, no other allow-listed element and no SGR style; each row states its form; toggling keeps the band and the scroll position | REQ-UI-060, 100 |
| DOM tests over each adapter's tool-call fixtures: tool name, indented arguments keeping key order, duplicate keys, number text and string escapes, a command line as a code block, results as code blocks; a tool call the field map does not name renders as indented JSON; each result stays in its own row and names its call | REQ-UI-061, 101 |
| Golden-file PDF and HTML exports of the rendering fixtures in formatted, raw and mixed form: extracted text equals the view's text for each record, and the manifest names the session's form and each record whose form differs | REQ-EXP-014, 025 |
| Property: shown bytes plus marker counts equal stored bytes | REQ-UI-006 |
| Typecheck and lint: every rendered value is a `RenderValue`; unit: every registry entry and method ID appears as literal text in its section of the bundled methodology | REQ-UI-008, 028, 103 |
| String-table test against a blocklist; the class-mark legend and the "local clock, unverified" label are in the string table | REQ-UI-029, 104 |
| Property: generated FTS5 metacharacters never raise; generated strings with at least one token are found, the oracle computed by the same tokenizer; empty and timed-out results use the required wording; each result is labelled with the method or methods that found it; an empty result names each method that ran, and a timed-out one each leg that did not finish | REQ-UI-030, 031, 046 |
| Playwright with Chromium tracing on the reference machine, outside CI (D7141-149): the `fixtures/perf/` session in a library built before the timed steps, one discarded launch, then five launches, each timing the open to painted rows and band (the commit, then the next frame), a 10 s scripted scroll (main-thread work per frame; dropped frames from the trace's frame reports; the band against the DOM and `scrollTop` 0 in every frame) and each `queries.json` query to its first 50 results painted; the run records the Mac's model and macOS version, the display's refresh rate and the median frame interval, and gates on the median of the five (Terms) ([spike 7141-65](../docs/research/7141-65-100k-rows.md)) | REQ-UI-009, 032, 034, 050, 105, 114 |
| Unit: `document.fonts` sources are bundled; no `local()` faces | REQ-UI-033 |
| Playwright with CDP screencast or tracing frame capture during real input (mouse wheel, PageDown and arrows, a scrollbar drag, a synthetic trackpad fling): every frame's band range equals its visible rows or shows the marker; after Tab and Shift+Tab through every focusable element of the overscan rows (each row entered with Enter, as RFC-0011 REQ-UI-217 says), `scrollIntoView()` on an overscan row, a selection drag past the bottom edge and an accessibility scroll action, the container's `scrollTop` is 0 and every frame still matches; one tall record; a viewport that shows the end of one record and the start of the next, neither fully visible; spans of files and transcripts; content roots equal across a fresh store; hidden-field marker; test provider; registering a provider at runtime throws; token swap; lint bans literal styles; each setting changes DOM order, position or spacing; the path field is absent until turned on | REQ-UI-003 to 005, 034 to 038, 044, 047 to 050, 106 to 109, 120 |
| Unit with an injected build date | REQ-UI-039 |
| Golden-file exports, compared by extracted text and per-page footers (HTML: the static footer text), with their data verified by `viewsesh verify` with no library; records with locators and IDs long enough to wrap the footer, exported across 3 files: n runs 1 to m with no gap or repeat, m equals the PDFs' page total, each footer's first and last locators equal the first and last records extracted from its page, every page prints the same anchor and "file k of K", and the one custody entry lists all three file hashes; the custody sidecar beside each file chains to the printed anchor | REQ-EXP-001 to 004, 016, 021 to 023 |
| Fault injection: a second pass forced to give one extra page fails the export, writes no custody entry and leaves no files | REQ-EXP-013, 019, 020 |
| Export ranges holding a generated 1 GiB line of 0xFF bytes, of U+200B, and of alternating U+202E and U+2066 (escaped and literal), a 64 MiB line of alternating invalid bytes 0xFE and 0xFF, and separately the 100,000-record REQ-UI-009 profile, sampling every export window's process with `app.getAppMetrics` at least every 100 ms: each window holds at most one chunk and is closed before the next opens, memory stays under 3 GiB, and the export completes (on a GitHub runner the literal 1 GiB line took 1 h 51 min to 2 h 44 min, so it runs in a dedicated job) | REQ-EXP-002, 015, REQ-SEC-018, 047, REQ-UI-051 |
| Property with tiny injected windows: records holding multi-byte UTF-8, invalid bytes and escaped and literal REQ-UI-026 code points at every offset around each window edge give windowed export text equal to the unwindowed transformation, every marker present | REQ-EXP-008, REQ-UI-026, 027 |
| A PNG with a record cut at an edge and a tall record shows the markers, and its sidecar holds every byte of every visible record; a CLI JSON export equals the stored records byte for byte | REQ-EXP-011, 012, 018 |
| Property: invalid UTF-8, bidi and 3 MB records give parsed PDF and HTML text equal to the documented transformation of the bytes, with every marker; export records 10 to 20 and the data block holds exactly those record hashes; a scan of the library after the export finds no rendered HTML | REQ-EXP-005, 008, 009, 017, 024 |
| Playwright Chromium outside Electron: generated `</script>`, `<!--`, `<img onerror>` and U+2028 in records, file names and IDs leave the parsed export equal to the input, run no script, create no element and print escaped footers; the CSP is asserted, and the opened export's computed styles and `document.fonts` show its styles and fonts loaded | REQ-EXP-006, 007, 009 |
| CLI tests under the `tool-pins.json` floor Node (`floor` job) and the current LTS on three OSes, on a pseudo-terminal: help for every command (`reparse` and `verify --session` included), unknown flags, JSON lines schema, JSON export, `handover`, and every exit code of REQ-CLI-004 and 014 to 020 (1 for an ingest that fails after it starts; 2 for an ambiguous selector; 4 while another process holds the writer lock, and a wait with `--wait`; 5 without `--migrate`; 6 on a newer library; 7 on an incomplete root) with its order when several apply; generated ESC, U+009B, OSC 52, OSC 8 and U+202E print no 0x1B byte, no C1 control and no bidi code point, and JSON output carries each as an escape and parses back to the original strings; `--raw` to the terminal exits 2 and writes nothing to standard output | REQ-CLI-001, 003 to 006, 009 to 012, 014 to 025, 028 |
| Packaging test: read every fuse with `@electron/fuses`; run `viewsesh --version` and the smoke suite through the launcher on the release artifact; start it with each debugging switch and see it exit with no window, the library unopened and no debugging port listening | REQ-CLI-008, 026, 027, REQ-SEC-014, 019 |
| A scripted session over hostile fixtures: every product log is inside the library or, while no library is open, in `logs/` under RFC-0013's state role, with its permissions, and none holds fixture content or the home path | REQ-SEC-020, 048, 049 |
| CLI tests under plain Node 26: `ingest`, `verify` of a target with and without a library, `export --out` and `handover` each run to completion under the model, and so does `diagnostics` with no library, with a library and with a library it refuses; `process.permission.has` gives the granted paths in the CLI and its parse process; a write into the chosen root or the `verify` target, a worker start and a network connect each fail with `ERR_ACCESS_DENIED`; the CLI's `work/<id>/` under RFC-0013's cache role is gone after the command | REQ-SEC-021, 400 |
| Unit: every window's `webPreferences`; the protocol response CSP; navigation and window handlers; the permission handler | REQ-SEC-001, 004, 005, 008, 030 |
| E2E: an http image, a CSS `url()` and an inline script, injected through a test-only hook (record content cannot create an image, a style or a script, REQ-UI-007), are blocked by CSP in the app and export windows, no request reaches the test server, and the log holds the host and URL only as hashes | REQ-SEC-003, 004, 031 |
| Unit: `..`, `%2e%2e`, encoded backslashes, absolute paths and symlinks get 404; the app:// scheme is registered without `bypassCSP` | REQ-SEC-006, 022 |
| E2E: IPC from a child frame and another origin is rejected; every channel but drop resolution rejects raw path strings, reused tokens and another window's tokens, and logs a rejected path only as its hash; a contract test lists every bridge function and shows none passes a main-world string to the drop-resolution channel; a synthetic `new File()` gets no token; the GUI started with a path argument and a `second-instance` event ingests nothing; in `--cli` mode, a path offered only through another source is never read | REQ-SEC-002, 007, 015, 017, 023 to 029, 401 |
| Lint over first-party source (Biome, approved under D7141-069: `noRestrictedImports`, `noRestrictedGlobals`, `noDangerouslySetInnerHtml`, `noRestrictedElements` and GritQL plugins, each with a must-fail fixture), since bundled libraries such as React contain the banned sinks; a bundle scan for network modules only, which finds them only in the modules RFC-0010 REQ-SEC-309 names; startup replaces the globals in every process but the update process and in each worker thread before any module loads (RFC-0012 REQ-SEC-463's test) | REQ-SEC-009, 011, 032 |
| OS-level network accounting (Linux: a network namespace with no route and a connect audit; macOS and Windows: firewall or ETW audit) over a scripted app session and a CLI ingest, verify and export, the CLI run under the `tool-pins.json` floor Node (`floor` job; Node 24, whose `--permission` does not block network connects) and under the current release: with updates off, no connection and no DNS query; with updates on, against the release artifact (RFC-0010 test plan), connections and DNS queries only by or for the update process, to RFC-0010 REQ-SEC-301's hosts, and none by the CLI | REQ-SEC-010 |
| Unit: page caps; kill the utility process mid-ingest, the renderer and the export window mid-render: a utility process appends each `process-exit` entry with its fields (plus `ingest-interrupted` for the ingest), the stopped job is reported and not run again, queued jobs survive, and a spy shows the main process opening no database file; three kills within 60 s stop the restarts with a message; pending entries survive a quit and a kill of the main process and are appended, before any other job, at the next start, a pending file whose ID the log already holds is not appended again, and pending files are owner-only on macOS and Linux and, on Windows, read only inherited ACEs (`Get-Acl`); kill the update process mid-check and find no custody entry; a parse process killed by the watchdog is reported as a limit outcome and writes no `process-exit` entry | REQ-SEC-012, 013, 016, 033 to 046 |

### Implementation and evidence status (29400c66)

At revision `29400c66`, specification, implementation, test existence and
proof stay distinct (D2882-019, P8), and all seven RFC-0001 feature groups
(`F-CLI-001`, `F-EXP-001`, `F-SEC-001`, `F-UI-001`, `F-UI-002`, `F-UI-003`,
`F-UI-010`) remain `failing` in `docs/features.json`:

- **CLI dispatch (#377, REQ-CLI-001):** Seven of the ten commands
  (`ingest`, `list`, `show`, `export`, `search`, `verify`, `diagnostics`)
  are wired in `packages/cli/src/index.ts`. The remaining commands and
  selectors (`reparse`, `handover`, `index` and `verify --session`) stay
  unimplemented and tracked under #377.
- **Desktop renderer and bundled documents (#204, #205, #306, D65ce-004):**
  Bundled documents (`docs/methodology.md` and "Preserving agent sessions")
  ship as static stand-in summaries until build-time HTML rendering
  (REQ-UI-056, 111) lands under D65ce-004 and `F-UI-010` passes. Live
  desktop wiring, end-to-end verification and reference-machine
  performance runs remain open under #204, #205 and #306.
- **RFC-0002 interfaces (#252, #362, #367):** Explicit user-driven adapter
  upgrades and historical-parse preservation follow
  [RFC-0002](0002-data-model-provenance-dedup.md) ("Adapter upgrades",
  #252, `F-PRV-041`). Optional RFC 3161 timestamping (#362, D7141-011) and
  authorized content deletion (#367, D7141-114) are v0.2 interfaces
  outside the v0.1 offline and append-only boundaries.

## Unresolved questions

- Does `webUtils.getPathForFile` return a dropped directory's path?
  Answered by [spike 7141-65](../docs/research/7141-65-drop-path.md): yes.
  In Electron 45.6.2, sandboxed and context-isolated, it returned each
  dropped directory's path on macOS, Ubuntu 24.04 and 26.04 and Windows
  Server 2025, for CDP drops that reach Chromium's own drop handling, and
  `""` for a page-built `File`. A dropped path that does not exist, or an
  unreadable folder, resolves too, so the main process checks each path
  (REQ-UI-015, 065). The question stays open until the manual drag per
  OS (test plan) is recorded, since CDP does not exercise the OS's own
  drag data.
- Are 1 s and 500 ms right for the reference machine? Suggested answer:
  keep both, with REQ-UI-105's and 114's bounds, as the targets. GitHub's
  runners met them in
  [spike 7141-65](../docs/research/7141-65-100k-rows.md): the open took
  304 to 312 ms (medians of five, the final run's four jobs) on the CPU
  GitHub assigned most often and 550 ms on the slowest seen. The first 50
  results of each of three unranked FTS5 queries (rare, common, prefix)
  took 2.7 to 19.9 ms; RFC-0012's search process is still to be measured.
  Scrolling dropped at most one frame of 601. REQ-UI-105 now bounds the
  work per frame at 96% of the frame interval (Terms), 16 ms at the
  runners' 60 Hz, and REQ-UI-114 the dropped frames; the spike's 120 Hz
  macOS comparison measured the work at 0.5 ms at p95. Those runs show the
  targets are reachable; they do not judge them (D7141-149). The first run
  on the reference machine checks every target before it gates, and a
  target it changes after acceptance takes a new ID (D7141-041).
- When does the app move to Electron 46? Suggested answer: stay on the
  approved 45.x line (30-day Dependabot updates, or immediate security
  releases via Dependabot or an agent per RFC-0008 REQ-BLD-129, "Toolchain
  pins", D7141-094, D7141-070); moving to major line 46 needs a new Phase 2
  tool evaluation and approval first (D7141-069, D7141-070, D717a-013), after
  which "Versions and patches" updates.
- Which Markdown parser does the content renderer use? Suggested answer: a
  CommonMark parser that emits a syntax tree with source positions, runs in
  linear time on hostile input, and passes tool evaluation; or a small
  in-repo parser for the allow-listed subset. Never one that emits HTML
  strings.
- Where do message text, tool name, arguments, command line, result,
  command output and a field's tab width come from? Answered in RFC-0003
  v1.6: its field catalog gives every field one render role and may give
  a tab width (RFC-0003 REQ-ING-037, 038); a field whose adapter states no
  role has the role `other` and renders as a code block, its tab width 8.
- Which fonts does the app bundle? Suggested answer: openly licensed
  interface and monospace families, each through tool evaluation
  (AGENTS.md hard rules), the monospace one giving East Asian Wide and
  Fullwidth characters two columns (Design, "Code blocks").
