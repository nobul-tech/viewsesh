---
rfc: "0001"
status: Accepted
accepted_date: "2026-12-10"
accepted_by: D7141-158
created: "2026-12-08"
version: "1.23"
target:
  - v0.1
description: "Electron desktop viewer and CLI over one offline TypeScript core with SQLite storage and allow-listed rendering."
authors:
  - "session commander 7141 (Claude Code), for the maintainer"
requires:
  - "0000"
supersedes: []
superseded_by: []
---

# RFC-0001: Architecture

Versions:

- v1.23 (2026-12-29, mission M914e-001-rfcs-readme-0000-to-0003) updates
  Motivation from superseded `D7141-059` to `D7141-085`, rephrases the
  RFC-0004, RFC-0009 and RFC-0010 `REQ-SEC` allocation blocks in Security
  and privacy without altering normative obligations (`D1062-001`), and
  archives `v1.20` in `0001-architecture-history.md`.
- v1.22 (2026-12-22, mission M8326-020-lean-rfc-core-and-remaining) moves the
  component map (`FIG-0001-01`), verification matrix and `29400c66` status
  (`TC-0001-01`, `TC-0001-02`) and closed render-role question (`REF-0001-01`)
  into typed supplements under `docs/engineering/rfcs/`, archives `v1.1` to
  `v1.19` in `0001-architecture-history.md` and adds `## Supplements`
  (`REQ-GOV-016` to `019`, `D8326-004`, `D8326-010`, `D8326-014`). All 238
  requirement rows stay unchanged.
- v1.21 (2026-12-21, mission Mcdf7-004-consolidate-rfc0001-rfc0013):
  documents the v0.1 vs v0.2 desktop and CLI intake boundary (D65ce-001,
  D65ce-006, #210) under Design ("CLI in packaged builds"), and reconciles
  CLI dispatch (#377), renderer and bundled-document status (#204, #205,
  #306, D65ce-004) and RFC-0002 upgrade, timestamp and deletion interfaces
  (#252, #362, #367) at `29400c66` under Test plan. Accepted requirement
  IDs and obligations remain unchanged.
- Older versions (v1.1 to v1.20): see
  [version history](../docs/engineering/rfcs/0001-architecture-history.md#versions).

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
D7141-085 and D7141-101 (supported platforms) and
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

The package and process component map lives in
[FIG-0001-01](../docs/engineering/rfcs/0001-architecture-diagrams.md#fig-0001-01).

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
([RFC-0012](0012-search.md) REQ-SRC-188, 219).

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
- [RFC-0002](0002-data-model-provenance-dedup.md): ingest and the store
  (REQ-SEC-050 to 099)
- RFC-0003: the adapters (REQ-SEC-100 to 149)
- RFC-0004: the supply chain and the agents that build viewsesh
  (REQ-SEC-150 through 199 block); it also cross-checks the whole set
- RFC-0006: productions (REQ-SEC-200 to 249)
- [RFC-0009](0009-session-exports.md): session exports
  (REQ-SEC-250 through 299 block)
- [RFC-0010](0010-updates.md): updates (REQ-SEC-300 through 349 block)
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

Verification cases and `29400c66` implementation status for `RFC-0001` live in
[TC-0001-01](../docs/engineering/rfcs/0001-architecture-test-plan.md#tc-0001-01)
and
[TC-0001-02](../docs/engineering/rfcs/0001-architecture-test-plan.md#tc-0001-02)
(`D8326-010`).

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
- Which fonts does the app bundle? Suggested answer: openly licensed
  interface and monospace families, each through tool evaluation
  (AGENTS.md hard rules), the monospace one giving East Asian Wide and
  Fullwidth characters two columns (Design, "Code blocks").

Answered questions live in
[REF-0001-01](../docs/engineering/rfcs/0001-architecture-reference.md#ref-0001-01).

## Supplements

- [Diagrams](../docs/engineering/rfcs/0001-architecture-diagrams.md):
  `FIG-0001-01` (package and process component map).
- [Test plan](../docs/engineering/rfcs/0001-architecture-test-plan.md):
  `TC-0001-01` (verification matrix) and `TC-0001-02` (`29400c66` status).
- [Reference](../docs/engineering/rfcs/0001-architecture-reference.md):
  `REF-0001-01` (archived answered render-role question).
- [Version history](../docs/engineering/rfcs/0001-architecture-history.md):
  `Versions` (`v1.1` to `v1.20`).
