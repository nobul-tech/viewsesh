# RFC-0001 Version history: Architecture

- Supplement to: [RFC-0001](../../../rfcs/0001-architecture.md)
- Normative status: Non-normative reference (requirements live exclusively in
  RFC-0001)

## Versions

Undated entries refer to 2026-12-08, with design review by mission 7141-19 for
v1.1 through v1.6.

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
  [RFC-0013](../../../rfcs/0013-application-files-and-logging.md), "Changes
  other documents need" (D7141-127 to 135): REQ-STO-001's default library is
  under the data role; REQ-STO-004 and 055 compute every role through RFC-0013's
  paths module; REQ-STO-009 writes through its file helper, flushing where the
  process may; new REQ-UI-115 to 118 add to the first-run notice what each OS
  may still back up or index, the hand-over as the supported copy, synced
  folders and the sync clients not detected; REQ-CLI-001 adds `diagnostics`, and
  REQ-CLI-016 exempts it; REQ-SEC-002 gives export windows the `log` channel;
  REQ-SEC-020 adds the state role's `logs/` while no library is open;
  REQ-SEC-049 names locators as RFC-0013 REQ-SEC-526 does; REQ-SEC-021 grants
  the cache role's `work/<id>/` and the state role's `logs/` in place of a
  directory under the OS temporary directory. "Components" names the log writers
  and relays, SQLite's temporary directory and `pending/` under the data role;
  "Library location" takes every role from the paths module and moves
  `sessionData` to the cache role; "Security and privacy" lists RFC-0013's range
  and the CLI's location checks and markers before it starts again under the
  permission model; two test rows follow. Doc review fef5-12: REQ-SEC-020 and
  021 cite RFC-0013 by name; "Components" says the packaged `--cli` mode chooses
  its own `work/<id>/`, and the `pending/` file is owner-only on macOS and
  Linux, as REQ-SEC-061 now reads; "Library location" flushes where the process
  may, as REQ-STO-009 does. Conformance review fef5-11: REQ-CLI-015, REQ-CLI-017
  and REQ-STO-053 exempt `diagnostics`, as REQ-CLI-016 does (B1); REQ-SEC-021
  grants the cache role's `work/`, so the CLI can delete stale working
  directories there (RFC-0013 REQ-PTH-017), and the user-data directory, where
  the file helper writes `settings.json`'s replacement (B2, M4); REQ-SEC-400
  grants the parse process its own `work/<id>/` under the cache role for
  SQLite's temporary files (B3); REQ-UI-017 keeps its one statement, and the
  first-run notice's new statements are REQ-UI-115 to 118 (M6); the REQ-SEC-020
  test row allows the state role's `logs/` (M5); REQ-SEC-020, "Components" (the
  `pending/` file) and "Security and privacy" give Windows RFC-0002's new
  REQ-SEC-094, the folder's inherited ACL, beside REQ-SEC-061, and the
  pending-file test row follows (M1). REQ-UI-115 says that on macOS Spotlight
  may index file names and sizes and extracts no text (D7141-146, RFC-0013
  Unresolved question 13). Doc review 2cd1-5-docrev-a: this entry adds that
  fef5-11 also made the first-run test row prove REQ-UI-115 to 118; this entry,
  "Components", "Library location" and "Security and privacy" refilled; no
  requirement changed.
- v1.15 (2026-12-09, mission 7141-75-spike-amendments): the results of
  spike 7141-65 and of search spike S1 (mission 7141-67). Drop path
  ([research 7141-65](../../research/7141-65-drop-path.md)):
  `webUtils.getPathForFile` returned each dropped folder's path on macOS,
  Ubuntu and Windows, so the REQ-UI-001 gate passes for drops through
  Chromium's drop handling; the drop test row, now end-to-end, drops
  folders through the Chrome DevTools Protocol, since `setInputFiles`
  gives a folder's files and never the folder; the data-flow paragraph
  has the main process check each resolved path. Rendering
  ([research 7141-65](../../research/7141-65-100k-rows.md)): the
  reference machine runs under `xvfb-run` after one discarded launch,
  records its CPU class per run, and is held to the slowest class seen
  (session commander, review after); REQ-UI-009 and 105 name the
  `fixtures/perf/` profile and a content area of 1280 by 800 CSS px;
  REQ-UI-105 bounds the main thread's work per frame, since a 60 Hz
  display spaces frames 16.7 ms apart, and new REQ-UI-114 bounds dropped
  frames; REQ-UI-044 covers a viewport that shows the end of one record
  and the start of the next; "Provenance band" has viewsesh compute every
  scroll target itself; the tracing test row says what it measures. PDF
  exports ([research 7141-65](../../research/7141-65-export-memory.md);
  RFI 4647-5-1, session commander, review after): 32 Mi chunks with
  markers crashed the export window on the reference machine, so a chunk
  holds at most 4 Mi rendered code units, each marker counted as at least
  16, each chunk renders in a new export window whose process stays under
  3 GiB, and each chunk is one PDF file in v0.1, joining files waiting for
  RFC-0006 (REQ-EXP-002, 015, REQ-SEC-018, 047, Design "Exports", the
  export test row). Permission model
  ([research 7141-65](../../research/7141-65-electron-permission.md);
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
  [RFC-0012](../../../rfcs/0012-search.md), "Changes other documents need"
  (D7141-105, 108): REQ-UI-030 searches as RFC-0012 specifies and labels each
  result with the methods that found it; REQ-UI-031 names each method that ran;
  REQ-UI-046 names each leg that did not finish; REQ-CLI-001 adds `search` and
  `index`; REQ-STO-005 adds `onnxruntime-web`'s WebAssembly build; REQ-STO-007
  lets the search and index processes read `viewsesh.db`; REQ-SEC-009 adds
  search and index code; REQ-SEC-032 adds each worker thread and replaces the
  globals before other code loads; REQ-SEC-021 grants the model directory and
  `settings.json` to `search` and `index`, and write access to `settings.json`
  for `index --pause` and `--resume`; "Components" drops search from the utility
  process, adds the search and index processes, and says their exits write no
  custody entry. "Versions and patches" gives the CLI's Node floor as the one
  `.github/tool-pins.json` names, 24.24.0 at this version (D7141-112). The
  process-exit test row no longer kills the utility process mid-search, since
  search left that process (RFC-0012 covers the search process). IDs keep their
  numbers while this RFC is Proposed. Doc review 2e00-18 refilled the utility
  process's entry in "Components" and kept "release" in "Versions and patches";
  no requirement changed. Doc review 2e00-18's author items: "Security and
  privacy" has the search and index processes read the store with the utility
  process's privileges, and the FTS5 and lint test rows also test method labels,
  unfinished legs and worker threads.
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
  [Node record](../tool-evaluations/node.md)); the session view orders
  transcripts as RFC-0009, "Transcript order", does, so every tie is broken
  and both orders agree (REQ-UI-002 and its test row, design review 6868-1);
  REQ-STO-005 and Motivation follow D7141-085: Ubuntu 26.04 and 24.04, 22.04
  dropped (the commander's turn-48 answers). Doc review 6868-6: this entry
  names every changed section, and the REQ-UI-002 test row says the parent
  link that holds the spawning record is the later in identity order, as
  RFC-0009's does.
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
  [Biome evaluation](../tool-evaluations/biome.md)): smoke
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
  [triage plan](../../plans/completed/rfc-v1.6-minor-findings.md)): inversions
  compared within a file at the coarser precision; more marked code points; one
  more fuse and no debugging switches; CLI JSON escapes; exact JSON escapes in
  exports; product logs inside the library, with rejected paths and blocked
  hosts logged as hashes; fonts in HTML exports. Then m2, m3, m6, m11, m14 and
  m15: a default version, the raw panel's canonical form, class marks, the
  library path's source, chrome that content cannot imitate, and bundled
  documents in an in-app view. Then m17: lint over first-party source, CSP
  tests through a test hook, a spy on harness settings paths; m12: an
  unresolved question on Node's permission model. Then the settings file that
  holds the library location, and REQ-SEC-021 (the CLI under Node's permission
  model, spike 7141-32).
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
