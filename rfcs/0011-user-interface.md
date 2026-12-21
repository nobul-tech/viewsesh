# RFC-0011: User interface

- Status: Accepted (2026-12-12, D717a-008)
- Created: 2026-12-09
- Authors: mission 7141-66-ui-rfc for session commander 7141 (Claude
  Code), for the maintainer
- Supersedes:
- Superseded by:

Versions:

- v1.9 (2026-12-21, mission Mb3e6-001-consolidate-rfc0011-ui for
  M8326-003-product-capabilities): consolidates desktop UI, accessibility,
  rendering and provenance presentation at `3a14a95d`. Adds Design, "User
  paths and recovery cases" and "v0.2 UI extension boundaries", updates
  Test plan with "Implementation and evidence status (3a14a95d)" under
  D2882-019 (crediting #133, #142, #293 and #304 strictly for their tested
  slices while keeping #204, #205, #212, #214, #221, #261, #262, #263,
  #305, #306 and #385 distinct and open), separates v0.1 release gates
  (REQ-UI-236 under D65ce-017 and real bundled documents under D65ce-004)
  from v0.2 UI placement (#210, #211, #363, #367, #369), and updates
  "Changes other documents need". Accepted requirement IDs (REQ-UI-200 to
  242, REQ-SEC-350 to 353), reserved IDs (REQ-UI-243 to 259 for #204) and
  obligations remain unchanged (D7141-041).
- v1.8 (2026-12-12, mission 717a-17-accept-rfcs): accepted under
  D7141-071 (D717a-008, review after) after round-1 (`f899-5-design-r1`)
  and round-2 (`72a9-1-design-r2`, D7141-086 cap) design reviews; all
  requirements are now frozen (D7141-041).
- v1.7 (2026-12-12, missions 7141-78-results-arch and
  717a-3-results-rfc): follows RFC-0012 v1.18, RFC-0012 v1.17 (pull
  request 42) and mission 7141-83's acceptance changes (pull request 50):
  - Search results (RFC-0012 v1.18, D7141-148): new section "Search
    results" with REQ-UI-240, which renders search results through one
    presentation component whose inputs are RFC-0012's result models
    (REQ-SRC-337), so a v0.2 layout replaces it alone, and REQ-UI-241 and
    242, v0.1's layout with a heading per group in the relevance order;
    Design, "Screens" (the Search results row's requirements, now with
    REQ-SRC-176 and 177, which its Holds column names) and "Search", the
    test plan and Unresolved questions follow. Design review
    f899-5-design-r1 (round 1) applied.
  - Pull request 42 and 50 follow-ups: Design, "Settings" gains
    `search.indexWorkers` (integer 1 to 4, RFC-0012 REQ-SRC-301, 325)
    and `confirmedLocations` (a list of 64-hex SHA-256 strings for
    RFC-0013 REQ-SEC-534 confirmations, written only by the main process
    on dialog confirmation and restricted under REQ-SEC-352 to `[]` on
    the settings channel for Clear Confirmations and Library Restore
    Defaults; D7141-154); Design, "Screens" updates Library dialogs to
    confirm an unconfirmed synced or unknown location at every open and
    open no library when declined (RFC-0013 REQ-SEC-515, 534, 537);
    REQ-UI-202 adds RFC-0001 REQ-UI-121; REQ-UI-221, REQ-UI-223 and
    Design, "Keyboard model" cite RFC-0001 REQ-UI-120; Design, "Menus"
    keeps Verbose Logging on until the user turns it off or the app
    quits (RFC-0013 REQ-LOG-009, ruling 745c-25).
  - Compliance and round-2 review updates: REQ-UI-236 specifies its
    failure action (D40ff-008); REQ-UI-240 clarifies data inputs;
    Design, "Testing accessibility" and Unresolved questions close the
    axe-core approval question (D7141-115, pull request 17), narrow
    `page.emulateMedia` to Windows and Linux, and assign explicit `v0.2`
    target versions (session 717a commander decision, to be recorded as
    D717a-005 by mission 717a-2). Design review 72a9-1-design-r2 (round
    2, D7141-086 cap) applied.
- v1.6 (2026-12-09, mission 7141-76-oidc-docs): `search.semantic` is on
  by default, shown with the label "alpha" (D7141-147, the commander's
  "124) yes, labled alpha"), so REQ-UI-202 and its test row drop the line
  that offered semantic search where it shipped off; the RFC is Proposed,
  so REQ-UI-202 keeps its number. "Changes other documents need": the
  RFC-0009 test-row item, made by mission 7141-72 in RFC-0009 v1.7,
  leaves "Still to make". Doc review a464-7-docrev-rfc11-prog: this
  entry's wording, and Design, "Settings" says the Search rows are
  RFC-0012's, no longer that RFC-0012 adds them.
- v1.5 (2026-12-09, mission 7141-74-files-logging-rfc): follows
  [RFC-0013](0013-application-files-and-logging.md), "Changes other
  documents need": the Help menu gains Show Logs Folder, Copy Diagnostics
  and Verbose Logging (RFC-0013 REQ-LOG-009, 029, 031); new REQ-SEC-353
  makes Show Logs Folder the one menu item that calls `shell`, through
  `showItemInFolder` with the newest log file of the paths module's log
  directory, beside an unchanged REQ-SEC-350, and their test row follows;
  REQ-UI-202's first-run view shows RFC-0001's new REQ-UI-115 to 118;
  REQ-UI-208's status bar shows RFC-0013 REQ-SEC-516's warning; the
  library dialogs gain RFC-0013's refusal of a network file system and
  confirmations of synced, unknown and out-of-profile locations
  (REQ-SEC-504, 512, 513, 515); the Summary names RFC-0013. Doc review
  fef5-14 moved the Help items' citations from the "Menus" table into a
  bullet that says what each item does; its questions led to the newest
  log file, the cited REQ-SEC-504, 512, 513 and 515, REQ-UI-208's warning,
  the Show Logs Folder exception in the test row and the Summary's
  RFC-0013 clause. Conformance review fef5-11 led to REQ-SEC-353 as an
  ID of its own, one obligation, in place of a clause added to
  REQ-SEC-350 (M8), and to the data role's directory for the `library`
  setting's default and the config role's for user-made token sets, in
  place of the user-data directory (M10). Doc review 2cd1-7-docrev-c:
  wording of REQ-UI-208's test row.
- v1.4 (2026-12-09, mission 2e00-17-amend-rfc11): the RFC-0011 block of
  [RFC-0012](0012-search.md)'s "Changes other documents need" (RFC-0012
  v1.13). Design, "Search (placeholder)" becomes "Search", which points to
  RFC-0012's filters, scope, order and results; "Screens" gains the
  Search results and Indexing status views; "Settings" gains the
  `search.semantic`, `search.nearSpellings` and `search.indexingPaused`
  rows and the search section's actions; the Edit menu gains Find Next
  and Find Previous (Command+G and Shift+Command+G, F3 and Shift+F3), and
  the File menu Pause Indexing, Resume Indexing, Reindex and Rebuild
  Keyword Index, with their enabled conditions in "Menus"; the Keyboard
  model's status bar gains Pause Indexing or Resume Indexing.
  REQ-UI-202's first-run view offers semantic search where
  `search.semantic` ships off; REQ-UI-208's status bar shows indexing
  progress with Pause Indexing or Resume Indexing and `Indexing paused`;
  REQ-UI-210's status messages add indexing progress and
  `Indexing paused`. The test rows of REQ-UI-200 to 202, 208 and 210
  follow. The RFC is Proposed, so the three IDs keep their numbers.
  Beyond the block: Find Next and Find Previous are enabled while a
  search result is open (RFC-0012 REQ-SRC-147), as REQ-UI-212 asks of
  every command, and of the File menu's indexing commands only Reindex
  and Rebuild Keyword Index ask for confirmation (RFC-0012 REQ-SRC-272,
  288). Doc review 2e00-20 reordered "filters, scope and order" in
  Design, "Search" as "scope, filters and order", the order of its
  citations. Its author items: the Summary gives search its place, its
  commands, shortcuts and settings here, and the "Screens" diagram's
  status bar shows jobs and indexing.
- v1.3 (2026-12-09): after RFC-0001 v1.12 and RFC-0002 v1.11 split their
  compound requirements (mission 7141-63), every citation of a split ID
  names the part it means: for example RFC-0001 REQ-UI-076 for subtrees,
  097 for code blocks that scroll, 107 for scroll handling, 112 for the
  document view, REQ-STO-051 to 053 for an unusable library location,
  REQ-SEC-024 for dialog tokens, RFC-0002 REQ-STO-037 and 038 for the job
  queue and REQ-PRV-063 for re-parsing; no requirement of this RFC
  changed. Design, "Settings" notes that RFC-0012 adds the semantic search
  alpha's switch (D7141-108). With this version the pull request adds the
  README rows, maps REQ-SEC-350 to 352 in RFC-0004 and moves RFC-0001's
  band test row to REQ-UI-217's keys.
- v1.2 (2026-12-09): design review c3b4-5, round 2 (pass with minor
  findings), applied: Back is the Escape key binding and a Back button
  (REQ-UI-206); the key bindings are marked in "Shortcuts"; `lang=""` in
  the WCAG table and its test; Close Window quits on every OS; the
  automated check's axe-core tags named in Design; the wording check
  covers every mention of accessibility; Select All in the library is
  the Edit role's; an invalid `library` counts as a location that holds
  no library (REQ-UI-226); REQ-UI-238 and 239 move to "Records".
- v1.1 (2026-12-09): design review c3b4-4, round 1 (2 blocking, 15
  minor findings). Commands and key bindings are separate entries of one
  table, and no key binding is a character key alone (REQ-UI-212, 214,
  215); an invalid `library` setting follows RFC-0001 REQ-STO-008, never
  a default (REQ-UI-226). Minor: a 300 ms pause before a selected session
  opens; Home and End for the first and last record and a disclosure
  button for subtrees; `lang=""` on transcript content; no Services or
  `about` role; no path in any setting's schema; the band on the top
  edge in the narrow layout; the automated check worded without naming
  its tool; a positive wording check; new Copy Record Reference and Go to
  Record… (REQ-UI-238, 239), the row context menu, the verification
  result, Close Window and the library's order.
- v1.0 (2026-12-09): first version.

## Summary

The desktop app is one main window: a library pane that lists sessions,
the session view with its provenance band
([RFC-0001](0001-architecture.md)), a detail panel for a record's
provenance and raw bytes, a toolbar and a status bar. This RFC names the
screens and how the user moves between them, the application menu on each
OS, the keyboard model, the settings and where they are kept, light, dark
and forced-colours theming, and how the app meets WCAG 2.2 AA (D7141-060),
read for desktop software through W3C's WCAG2ICT note.

It links what other RFCs already require instead of restating it: the
session view, band, notices and range exports of RFC-0001; File > Export
of [RFC-0009](0009-session-exports.md); the update settings and About view
of [RFC-0010](0010-updates.md); the library's migration and hand-over
dialogs of [RFC-0002](0002-data-model-provenance-dedup.md); the Help
items for logs and diagnostics and the library-location checks of
[RFC-0013](0013-application-files-and-logging.md). Search gets its place
in the window, its commands, shortcuts, settings and results
presentation; its behaviour and result models are
[RFC-0012](0012-search.md)'s, which follows research
[7141-61](../docs/research/7141-61-search-research.md) (D7141-105) and
[7141-78](../docs/research/7141-78-results-arch.md) (D7141-148).

## Motivation

The founding prompt asked for "a friendly user browser that can be
screenshotted" (D7141-044) and a UI on which a user can "drag & drop a
folder" (D7141-005). Turn 6 settled the band: "yes, toggable,
customizable, extensible, think about light/dark model and styling that
can change later" (D7141-032). On accessibility the commander asked for
"whatever is best-practices and low overhead" (turn 45), recorded as
D7141-060: WCAG 2.2 AA, every function reachable by keyboard, and
automated checks with no violations in the light and dark themes. The
progress log lists this RFC as Next 9: "UI RFC: screens, settings, WCAG
2.2 AA (D7141-060)."

RFC-0001 says what the session view and band show and how content
renders; RFC-0009 specifies the export dialog, RFC-0010 the update
settings and About view, RFC-0002 the library's dialogs. None says how the
screens fit together, what the menus hold, how each function is reached
by keyboard, which settings exist or how WCAG 2.2 AA is tested, so the app
cannot yet be built test-first.

Other decisions this builds on: D7141-024 and 061 (no network but the
update process, so no menu item opens a web page), D7141-029 and 072
(transcript text is hostile; it never reaches what the OS draws),
D7141-038 (claims), D7141-043 (secrets reported, never blocking),
D7141-068 (File > Export), D7141-069 (the approved stack), D7141-085 and
101 (platforms) and D7141-091 (no syntax colouring). The facts below were
read from official sources on 2026-12-09 ("Sources").

## Requirements

IDs `REQ-UI-200` to `299` and `REQ-SEC-350` to `399`
([ranges](README.md#requirement-id-ranges)); RFC-0001 keeps `REQ-UI-001`
to `199`.

Terms:

- **Main window**: the app's one visible window; RFC-0001's export
  windows (REQ-EXP-002) stay hidden.
- **Region**: a labelled landmark of the main window: toolbar, library
  pane, session view, band, detail panel, status bar.
- **Command**: an action the app offers through a menu item, and often a
  toolbar button or a shortcut too; each has one entry in the command
  table (Design, "Commands").
- **Key binding**: a key that acts only within a focused region or
  element (F6, the session view's keys, Escape) and has no menu item; the
  command table lists each, without a menu place.
- **OS chrome**: what the operating system draws for the app: window
  titles, application and context menus, Dock and taskbar entries, native
  dialogs and notifications.
- **WCAG2ICT**: W3C's Group Note "Guidance on Applying WCAG 2.2 to
  Non-Web Information and Communications Technologies" (S2).
- **Narrow layout**: the layout while the main window's viewport is under
  720 CSS px wide.

### Window and screens

| ID | Requirement (EARS) |
| --- | --- |
| REQ-UI-200 | The main window shall hold the toolbar, the library pane, the session view with its band (RFC-0001), the detail panel and the status bar, each a labelled landmark region, laid out as Design, "Screens" shows. [example] |
| REQ-UI-201 | While the library holds no session, the main window shall show an empty state with an "Add Folder…" button that opens the OS folder dialog (RFC-0001 REQ-UI-013) and text saying that a folder can also be dropped on the window (REQ-UI-001). [example] |
| REQ-UI-202 | On first run, the app shall show the notices of RFC-0001 REQ-UI-010, 017, 067, 115 to 118 and 121 and RFC-0010 REQ-UPD-005 in one first-run view, operable by keyboard, before any other view; Help > Notices shall show that view again. [example] |
| REQ-UI-203 | When one session has been the only one selected in the library pane for 300 ms, the session view shall open it (RFC-0001 REQ-UI-052, 086) and focus shall stay in the library pane; while several sessions are selected, the open session shall stay as it was and the pane shall show the selection count (RFC-0009 REQ-EXP-201). [example] |
| REQ-UI-204 | When the user opens a record's provenance (RFC-0001 REQ-UI-022) or raw bytes (REQ-UI-025, 085), the detail panel shall show them beside the session view; when the panel closes, focus shall return to the record that opened it. [example] |
| REQ-UI-205 | The View menu shall show and hide the library pane, the detail panel and the status bar, each by its own command. [example] |
| REQ-UI-206 | Settings, About (RFC-0010 REQ-UPD-006), Keyboard Shortcuts and the bundled documents (RFC-0001 REQ-UI-056, 112) shall open as views inside the main window that keep the session view's state; the Escape key binding or the view's Back button shall return to the previous view, with focus on the element that had it. [example] |
| REQ-UI-207 | The main window's title shall be "viewsesh" while no session is open, else the harness name, a space, the lookup prefix of the session content root, " - viewsesh". [example] |
| REQ-UI-208 | The status bar shall show the library folder's name and, when it comes from a variable, that variable (RFC-0001 REQ-UI-054); the writing-job queue with a cancel control per queued job (RFC-0002 REQ-STO-022, 037, 038); the count of versions a newer adapter can re-parse, with the Re-parse command (RFC-0002 REQ-PRV-041, 063); the update notice and restart control (RFC-0010 REQ-UPD-008, 010); search indexing progress with Pause Indexing or Resume Indexing, and `Indexing paused` while paused (RFC-0012 REQ-SRC-048, 207, 264); and, while the library is in a synced or unknown location, a warning that says so (RFC-0013 REQ-SEC-516). [example] |
| REQ-UI-209 | Every error the app shows shall say what failed (a file by its display path, a session by harness and lookup prefix, a setting by its label), what happened and what the user can do, in words from the string table that meet RFC-0001 REQ-UI-029 and 104, and shall never show a stack trace. [example] |
| REQ-UI-210 | Each progress, count or outcome message that appears without taking focus (ingest progress and outcome counts, RFC-0001 REQ-UI-014 and RFC-0002 REQ-PRV-012; the job queue; export progress, RFC-0009 REQ-EXP-225; update notices; search result counts, indexing progress and `Indexing paused`, RFC-0012 REQ-SRC-018, 048, 264) shall be a status message (`role="status"`, or `role="alert"` for a failure) that assistive technology announces without a move of focus, and a message that offers an action shall stay until the user dismisses it. [example] |
| REQ-UI-211 | All text of the app's own interface shall come from one string table, and the document's `lang` shall name that table's language; each element that holds rendered transcript content shall carry `lang=""`, the language being unknown. [example] |

### Commands and menus

| ID | Requirement (EARS) |
| --- | --- |
| REQ-UI-212 | The app shall build its application menu, row context menu, toolbar buttons, shortcuts, key bindings and Keyboard Shortcuts view from one command table, whose entries each hold an ID, a string-table label, zero or more keys per OS and an enabled condition, and for a command a menu place per OS; while a command is unavailable, its menu item and button shall show disabled, never hidden. [example] |
| REQ-UI-213 | The application menu shall hold the menus and items of Design, "Menus" on each OS: on macOS, About viewsesh, Settings… (Command+comma) and Quit in the app menu; on Windows and Linux, Settings… (Ctrl+comma) and Exit in the File menu and About viewsesh in the Help menu, with an Alt access key on every top-level menu and the menu bar always shown. [example] |
| REQ-UI-214 | On each OS, no two entries of the command table shall share a key where both can act, no shortcut shall be one Design, "Shortcuts" reserves, every shortcut shall hold Command (macOS) or Control (Windows, Linux) or be a function key, and no shortcut or key binding shall be a letter, digit, punctuation or symbol key alone or with only Shift (WCAG 2.1.4). [example] |

### Keyboard and focus

| ID | Requirement (EARS) |
| --- | --- |
| REQ-UI-215 | Every command shall be operable from its menu item by keyboard, every key binding shall act in its region, and every control the app draws shall be reachable and operable by keyboard alone through Design, "Keyboard model". [example] |
| REQ-UI-216 | F6 and Shift+F6 shall move focus to the next and the previous shown region, in the order of Design, "Keyboard model"; Tab and Shift+Tab shall follow the window's tab order region by region, in visual order within each; focus shall be held only inside a modal dialog, which Escape closes, returning focus to the element that opened it. [example] |
| REQ-UI-217 | The session view shall be one tab stop in which Up and Down move to the previous and next record, Page Up and Page Down move by one viewport, Home and End move to the first and last record, Left and Right collapse and expand a subagent subtree through the disclosure button of the record that spawned it (RFC-0001 REQ-UI-076), Enter moves into the active record's controls and code blocks, where Tab moves among them, and Escape returns to the record. [example] |
| REQ-UI-218 | Each record row shall expose an accessible name stating its kind, role and locator, and its place among all records of the session (`aria-posinset`, `aria-setsize`); the row that holds focus shall stay rendered, whatever virtualization removes. [example] |
| REQ-UI-219 | Each code block that scrolls horizontally (RFC-0001 REQ-UI-097) shall take focus inside its record, have an accessible name stating its line count, and scroll with the arrow keys while it has focus. [example] |
| REQ-UI-220 | The element with keyboard focus shall show a focus indicator at least 2 CSS px thick whose colour has a contrast ratio of at least 3:1 with each colour next to it, in every token set. [example] |
| REQ-UI-221 | When focus moves to a record, a control or a code block, the view shall bring it fully into view, or its top when it is taller than the visible area, so that the band, toolbar, status bar or a notice hides no part of it, within the scroll handling of RFC-0001 REQ-UI-050, 107 and 120. [example] |

### Pointer

| ID | Requirement (EARS) |
| --- | --- |
| REQ-UI-222 | Every pointer target the app draws shall be at least 24 by 24 CSS px, or meet the spacing, equivalent or inline exception of WCAG 2.2 success criterion 2.5.8. [example] |
| REQ-UI-223 | Every function done by dragging (dropping a folder, resizing a pane, ordering band fields under RFC-0001 REQ-UI-004, the custom scrollbar of REQ-UI-120) shall also be done by single clicks and by keyboard. [example] |
| REQ-UI-224 | Information or controls that appear on hover shall also appear on keyboard focus, stay while the pointer moves onto them, and close with Escape without a move of focus; no information shall be shown only in a native `title` tooltip. [example] |

### Settings

| ID | Requirement (EARS) |
| --- | --- |
| REQ-UI-225 | The Settings view shall offer the settings of Design, "Settings", in its sections, each with a visible label and its current value; a change shall take effect at once, with no Apply button, no restart and no move of focus. [example] |
| REQ-UI-226 | If `settings.json` holds a value that fails its key's schema, for any key but `library`, whose invalid value counts as a chosen location that holds no library (RFC-0001 REQ-STO-051 to 053), then the app shall use that key's default, say in the Settings view which setting it reset, and keep the file's value until the user changes that setting. [example] |
| REQ-UI-227 | Each section of the Settings view shall offer Restore Defaults, which asks for confirmation and then sets that section's settings to their defaults; it shall never change the library location. [example] |

### Appearance

| ID | Requirement (EARS) |
| --- | --- |
| REQ-UI-228 | The Appearance setting shall offer System (the default), Light and Dark and set Electron's `nativeTheme.themeSource` to `system`, `light` or `dark`; under System, the app shall switch token sets within 1 s of the OS changing its appearance, without a restart. [example] |
| REQ-UI-229 | Every pair of tokens the token file declares as text on a background shall have a contrast ratio of at least 4.5:1, or 3:1 for large text, and every pair it declares as a control boundary, a state or a focus indicator on a background at least 3:1, in the light and dark sets, computed by the WCAG 2.2 formula and never rounded. [property] |
| REQ-UI-230 | While the OS's forced-colours mode is active (Windows contrast themes), the app shall render with CSS system colours and keep every focus indicator, control boundary and the borders that separate the band and gutter from the content column (RFC-0001 REQ-UI-055, 089) visible. [example] |
| REQ-UI-231 | While the OS asks for reduced motion (`prefers-reduced-motion: reduce`), the app shall run no animation or transition; otherwise no animation shall loop or last more than 1 s, and progress shall show as a count and, once its total is known, a determinate bar. [example] |
| REQ-UI-232 | The Zoom In, Zoom Out and Actual Size commands shall set the main window's zoom to the steps of Design, "Zoom", from 50% to 400%, keep it in settings, and never change an export window's zoom (RFC-0001 REQ-EXP-002). [example] |
| REQ-UI-233 | While the zoom is from 100% to 400% and the main window's viewport is at least 320 CSS px wide, the app shall lose or clip no text, control or function: in the narrow layout one of the library pane, the session view and the detail panel shall show at a time, with View commands to move between them, message text shall wrap, code blocks shall scroll in their own containers, and the band shall sit on the top or bottom edge, wrap its fields and take at most a third of the window's height, scrolling within itself beyond that. [example] |
| REQ-UI-234 | When text spacing is raised to a line height of 1.5, paragraph spacing of 2, letter spacing of 0.12 and word spacing of 0.16 times the font size, no content or function shall be lost; record rows shall be sized by measurement, never by a fixed height. [example] |

### Accessibility conformance

| ID | Requirement (EARS) |
| --- | --- |
| REQ-UI-235 | The app shall meet every WCAG 2.2 level A and AA success criterion, as WCAG2ICT applies it to software, in the light and dark token sets and in forced-colours mode, on every platform of [RFC-0008](0008-repository-build-release.md) Design, "Supported platforms"; Design, "WCAG 2.2 AA" maps each criterion to the requirements that meet it. [example] |
| REQ-UI-236 | The automated accessibility check (Design, "Testing accessibility") over every view of Design, "Screens", in the light and dark token sets, shall run every rule its checker maps to a WCAG 2.0, 2.1 or 2.2 level A or AA criterion, rules its checker turns off by default included, and if any violation occurs or any colour-contrast or target-size result is incomplete without a reviewed entry in the check's exception list naming its reason, then the check shall exit non-zero printing each rule ID, view, theme and selector so the author fixes the component or adds a reviewed exception before merging. [example] |
| REQ-UI-237 | Every document, view and release note that mentions accessibility shall say that the app is designed and tested against WCAG 2.2 AA and how it is tested, and shall never claim conformance or compliance, except to a criterion a test proves (P8). [example] |

### Records

| ID | Requirement (EARS) |
| --- | --- |
| REQ-UI-238 | The Copy Record Reference command shall put on the clipboard, as plain text, the active record's harness, transcript identity, locator, record hash and session content root, each labelled, from the values the gutter and band show (RFC-0001 REQ-UI-008). [example] |
| REQ-UI-239 | When the user enters a locator or a record hash's lookup prefix in Go to Record…, the session view shall move to the one record that matches, list the records when several match, or say that none matches. [example] |

### Search results

| ID | Requirement (EARS) |
| --- | --- |
| REQ-UI-240 | The search results view shall render results only through one presentation component whose data inputs are result models of RFC-0012 REQ-SRC-337: the one shown, the completed one of REQ-SRC-343 when it has arrived, and the previous one that Back restores (REQ-SRC-154); the component holds the layout, the snippets, the method labels and the "Results by meaning ready" notice. [example] |
| REQ-UI-241 | v0.1's presentation component shall show the results as one list in the result model's order, each with RFC-0012 REQ-SRC-010's fields. [example] |
| REQ-UI-242 | When the result model's order is relevance, v0.1's presentation component shall show a heading before each group that holds results. [example] |

### Security

| ID | Requirement (EARS) |
| --- | --- |
| REQ-SEC-350 | The app shall set its own application menu before its first window opens; in release builds no menu shall hold an item with the role `reload`, `forceReload`, `toggleDevTools`, `services` or `about`, and no menu item shall open a URL, call `shell.openExternal` or `shell.openPath`, or open a window, Help items opening bundled documents in the main window (RFC-0001 REQ-UI-112). [example] |
| REQ-SEC-353 | Of all menu items, only Help > Show Logs Folder shall call `shell`, and only `shell.showItemInFolder` with the newest log file of the log directory the paths module gives (RFC-0013 REQ-LOG-031). [example] |
| REQ-SEC-351 | The app shall pass no transcript-derived value (record content, native IDs, file names, paths read from records or from the source tree) to OS chrome or to a window's `accessibleTitle`; OS chrome names a session only by its harness name and the lookup prefix of its session content root. [property] |
| REQ-SEC-352 | The main process shall accept a setting change only on the settings channel, only for a key of Design, "Settings" with a value valid under that key's schema, no schema admitting a file-system path (the library location changes only through a folder-dialog token, RFC-0001 REQ-SEC-024; `confirmedLocations` accepts only `[]` on the settings channel, with hashes appended only by the main process on user confirmation under RFC-0013 REQ-SEC-515 and 534; and `displayZone` accepts only a zone of the bundled time-zone data), write it as RFC-0001 REQ-STO-008, 009 and 050 say, and reject and log any other message (REQ-SEC-002). [property] |

## Design

### Screens

```text
+---------------------------------------------------------------------+
| toolbar: Add Folder, Export, band, formatted/raw, search (RFC-0012) |
+---------------+----------------------------------+------------------+
| library pane  | band (any edge, RFC-0001)        | detail panel     |
| sessions,     +----------------------------------+ provenance       |
| multi-select  | session view: gutter | content   | fields or raw    |
|               | one row per record               | bytes and hex    |
+---------------+----------------------------------+------------------+
| status bar: library, jobs, re-parse count, indexing, update notice  |
+---------------------------------------------------------------------+
```

The library pane, the detail panel and the status bar can be hidden
(REQ-UI-205), so that the session view and its band fill the window for a
screenshot; the band itself is switched as RFC-0001, "Provenance band",
says. In the narrow layout one pane shows at a time and a band set to the
left or right edge moves to the top (REQ-UI-233). The library pane lists
sessions newest first by their latest parsed instant, ties by session
content root; filtering and search are RFC-0012's. Every view:

| View | Opens from | Holds | Requirements |
| --- | --- | --- | --- |
| First run | the first start | notices | REQ-UI-202 |
| Empty library | a library with no session | Add Folder…, drop hint | REQ-UI-201; RFC-0001 REQ-UI-001, 013 |
| Library pane | always | session list, selection count | RFC-0001 REQ-UI-016, 045; RFC-0009 REQ-EXP-201 |
| Ingest | Add Folder… or a drop | custodian field, progress, outcome counts and file lists, secret counts | REQ-UI-210; RFC-0001 REQ-UI-014, 015, 042, 063 to 065; RFC-0002 REQ-PRV-012, 056, 057 |
| Session view and band | selecting a session | rows, band, version | RFC-0001, "Session view", "Provenance band" |
| Detail panel | a row's Provenance or Raw command | provenance fields; bytes and hex | REQ-UI-204; RFC-0001 REQ-UI-022, 025, 085 |
| Export dialog | File > Export… | formats, destination, secret counts | RFC-0009 REQ-EXP-200 to 202, REQ-SEC-261 |
| Settings | Settings… | Design, "Settings" | REQ-UI-225 to 227 |
| About | About viewsesh | version, build hash, update mode and last check, licence, `info@nobul.tech`, the 90-day notice | RFC-0010 REQ-UPD-006; RFC-0001 REQ-UI-039 |
| Documents | the Help menu | methodology, "Preserving agent sessions", Keyboard Shortcuts, Notices | REQ-UI-202, 206; RFC-0001 REQ-UI-056, 111, 112 |
| Go to Record | Edit > Go to Record… | a locator or record hash prefix, the matches | REQ-UI-239 |
| Search results | Find, or typing in the search field | results with labels and snippets, Context, More Like This, filters, "did you mean", Results by meaning ready | RFC-0012 REQ-SRC-005, 010 to 019, 100 to 107, 127 to 129, 136 to 154, 176, 177, 337, 338, 340, 343; REQ-UI-240 to 242 |
| Indexing status | the status bar | progress, Pause Indexing or Resume Indexing, `Indexing paused` | RFC-0012 REQ-SRC-048, 207, 264 |
| Library dialogs | opening or moving a library | migrate (a hand-over offered first), newer schema, open a hand-over, change location; a location refused as a network file system; confirmation at every open of an unconfirmed synced or unknown location (declining opens no library there and offers another location), and confirmation of a Windows out-of-profile location | RFC-0002 REQ-STO-026, 027, 043 to 048; RFC-0001 REQ-UI-017, 018, 062, 067 to 074; RFC-0013 REQ-SEC-504, 512, 513, 515, 534, 537 |
| Verification result | File > Verify Library | the content root, custody anchor, mismatches and the REQ-PRV-027 statement | RFC-0002 REQ-PRV-023 to 025, 027, 080, 083, 084 |

Dialogs are modal HTML `dialog` elements drawn by the renderer from
`RenderValue`s (RFC-0001 REQ-UI-008); only the OS folder and save dialogs
are native, opened by the main process for their tokens (RFC-0001
REQ-SEC-024). Settings is a view, not a second window (Alternatives).

About viewsesh opens the in-app About view, never Electron's `about`
role, which opens a native panel (S4). The view shows the repository's
address and `info@nobul.tech` as selectable text; no Help or About item
opens a web page (REQ-SEC-350). The one link the app opens is RFC-0010's
release page, on a click in the update notice (RFC-0010 REQ-SEC-310).

### Search

The toolbar keeps a search field and the Find command (Command or
Control+F), with the scope, filters and order of RFC-0012 REQ-SRC-016,
100 and 149. While a search is active, the library pane lists its results;
RFC-0012 specifies search's behaviour and result models (D7141-105, 108).

Results reach the renderer as RFC-0012's result models and nothing else
(RFC-0012 REQ-SRC-340). One presentation component draws them
(REQ-UI-240), so the layout is a part v0.2 can replace alone: sections,
grouping by session, a "why this result" view or passage snippets
(RFC-0012 Unresolved question 10; research
[7141-78](../docs/research/7141-78-results-arch.md) section 4). In the
relevance order, v0.1's layout heads its two groups "Exact matches" and
"Other matches" (string table, REQ-UI-211), so the list reads as the
sections RFC-0012 REQ-SRC-030 makes and the exact-first rule shows
(REQ-UI-242; research 7141-78 sections 4.2 and 6.4). In the list box each
group is a `group` whose accessible name is its heading, so assistive
technology announces "Exact matches" and "Other matches" as it does the
visible headings. The component's tests feed it recorded result models,
with no search process.

### Commands

One typed module holds the command table. The main process builds the
application menu from it; the renderer builds the toolbar and the
Keyboard Shortcuts view. A menu click reaches the renderer as a command
ID on one main-to-renderer channel; commands that need the main process
(the folder dialog, export, settings) use the channels RFC-0001 and
RFC-0009 define. Shortcuts are menu accelerators written with
`CommandOrControl` (S4), so they work only while the app has focus; the
app registers no global shortcut. Key bindings (F6, the session view's
keys, Escape) have no menu item; the renderer handles them, and the table
lists them for the Keyboard Shortcuts view. Menu access keys (`&File`)
are the OS's mnemonics, outside the table.

A record row's context menu, opened by the secondary click, Shift+F10 or
the Menu key, holds the row's commands: Provenance, Raw, Raw Text, Copy
Record Reference (REQ-UI-238). Its labels are fixed strings, never
record values (REQ-SEC-351).

### Menus

| Menu | macOS | Windows and Linux |
| --- | --- | --- |
| viewsesh (app menu) | About viewsesh; Settings…; Hide viewsesh, Hide Others, Show All; Quit viewsesh | none |
| File | Add Folder…; Open Hand-over…; Export…; Export Visible Area as PNG; Export Range as PDF; Verify Library; Re-parse Sessions…; Pause Indexing; Resume Indexing; Reindex; Rebuild Keyword Index; Close Window | the same, then Settings… and Exit |
| Edit | the `editMenu` role (Undo, Redo, Cut, Copy, Paste, Select All); Copy Record Reference; Find; Find Next; Find Previous; Go to Record… | the same |
| View | Library Pane; Detail Panel; Status Bar; Provenance Band; Raw Text (RFC-0001 REQ-UI-060); Appearance (System, Light, Dark); Zoom In, Zoom Out, Actual Size; Enter Full Screen | the same |
| Window | the `windowMenu` role (Minimize, Zoom) | the same |
| Help | Keyboard Shortcuts; Methodology; Preserving Agent Sessions; Notices; Show Logs Folder; Copy Diagnostics; Verbose Logging | the same, then About viewsesh |

- Export items are RFC-0009's File > Export and RFC-0001's PNG and PDF
  range exports (REQ-EXP-001, 002); Verify Library verifies the running
  library (RFC-0002 REQ-PRV-023, 025, 080); Re-parse Sessions… is
  RFC-0002 REQ-PRV-063's action.
- Find Next and Find Previous are RFC-0012 REQ-SRC-147's Next Result and
  Previous Result, enabled while a result of a search is open.
- The File menu's indexing commands have no keys: Pause Indexing, enabled
  while `search.indexingPaused` is off, and Resume Indexing, enabled while
  it is on, both also in the status bar's indexing control (RFC-0012
  REQ-SRC-207, 263, 264; D7141-126); Reindex, enabled while semantic
  search is available (RFC-0012 REQ-SRC-027, 168, 272; D7141-126), and
  Rebuild Keyword Index (RFC-0012 REQ-SRC-288), these two each asking for
  confirmation.
- The Help menu's last three items are RFC-0013's: Show Logs Folder shows
  the newest log file in the file manager, the one menu item that calls
  `shell` (RFC-0013 REQ-LOG-031; REQ-SEC-353); Copy Diagnostics copies
  the diagnostics text for a bug report (REQ-LOG-029); Verbose Logging is
  a check item that keeps `debug` records on until the user turns it off
  or the app quits (REQ-LOG-009).
- macOS places About and Settings in the app menu and offers a Window
  menu even for one window, so Full Keyboard Access reaches Minimize and
  Zoom (S5). Its Help menu gets the system's search field through the
  `help` role (S4). The app menu has no Services submenu in v0.1: it
  would hand selected transcript text to other apps (REQ-SEC-350).
- Close Window closes the main window, which quits the app on every OS,
  macOS included: with one window, a running app without it would leave
  every menu item that opens a view with no window to open it in
  (REQ-SEC-350).
- On Windows and Linux Electron draws the menu bar in the window (S4).
  Each top-level label carries an `&` access key (`&File`, `&Edit`,
  `&View`, `&Window`, `&Help`), and `autoHideMenuBar` stays false. GNOME
  has no menu bars, but its guidelines keep menu-bar names and order for
  its menus (S7), so Ubuntu gets the same bar as Windows.
- Electron's default menu holds Reload, Force Reload, Toggle Developer
  Tools and a Help item that opens `https://electronjs.org` (S4), so the
  app always sets its own (REQ-SEC-350); dev and test builds may add the
  developer items.

### Shortcuts

Command shortcuts first, then the window-wide key bindings:

| Command or key binding | macOS | Windows and Linux |
| --- | --- | --- |
| Add Folder… | Command+O | Ctrl+O |
| Export… | Shift+Command+E | Ctrl+Shift+E |
| Settings… | Command+comma | Ctrl+comma |
| Find | Command+F | Ctrl+F |
| Find Next, Find Previous | Command+G, Shift+Command+G | F3, Shift+F3 |
| Copy Record Reference, Go to Record… | Shift+Command+C, Command+L | Ctrl+Shift+C, Ctrl+L |
| Library Pane, Detail Panel | Shift+Command+L, Shift+Command+D | Ctrl+Shift+L, Ctrl+Shift+D |
| Provenance Band, Raw Text | Shift+Command+B, Shift+Command+T | Ctrl+Shift+B, Ctrl+Shift+T |
| Zoom In, Zoom Out, Actual Size | Command+plus, Command+minus, Command+0 | Ctrl+plus, Ctrl+minus, Ctrl+0 |
| Keyboard Shortcuts | Command+slash | Ctrl+slash, F1 |
| Enter Full Screen | Control+Command+F (role) | F11 (role) |
| Next and previous region (key binding) | F6, Shift+F6 | F6, Shift+F6 |
| Back from a view, close a dialog (key binding) | Escape | Escape |

Reserved, never assigned to any other command (REQ-UI-214): the
accelerators Electron gives its roles on each OS (the Edit and Window
roles, Quit, Close, Hide, Minimize, Full Screen; S4), Command+question
mark on macOS (the Help menu's search, S5), and F10 on Windows and Linux
(the menu, S7). Settings uses Command or Ctrl+comma on every OS: macOS and
GNOME document it, and Windows documents no settings shortcut (S5 to S7).

### Keyboard model

Regions in F6 order: toolbar, library pane, band, session view, detail
panel, status bar; a hidden region is skipped. Within a region:

- **Library pane**: a list box of sessions, with Up and Down, Shift with
  arrows to extend, and the Edit menu's Select All, which selects every
  session while the list has focus (RFC-0009 REQ-EXP-201); selecting one
  opens it (REQ-UI-203).
- **Session view**: one tab stop (REQ-UI-217). Rows are `article`
  elements in a `feed`, the WAI-ARIA pattern for a long list that renders
  as it scrolls, each with its place in the whole session (REQ-UI-218).
  A row that spawned a subagent transcript holds a disclosure button with
  `aria-expanded`, which Left and Right operate. The keys move through
  RFC-0001's scroll handlers, which keep the container's offsets at 0
  (REQ-UI-050, 107, 120); the list is not a scroll container, so CSS scroll
  padding has no effect, and the focus handler insets the offset by the
  measured size of the band and bars instead (REQ-UI-221). Inside a row,
  Tab reaches the gutter's Provenance and Raw controls, the row's form
  toggle (RFC-0001 REQ-UI-060, 100) and each code block, which scrolls
  with the arrow keys (REQ-UI-219).
- **Band**: its switch and its field menu.
- **Detail panel**: its fields, the raw panel's windows (RFC-0001
  REQ-UI-025, 085) and Close.
- **Status bar**: the queue's cancel controls, Re-parse, Pause Indexing
  or Resume Indexing, and the update controls.

A session of many code blocks would give hundreds of tab stops if each
were in the window's tab order; entering a row with Enter keeps the order
short (Alternatives).

### Settings

`settings.json` (RFC-0001 REQ-STO-008, 009, 050) holds each key as a JSON
member; a dotted name is a nested member. The main process owns the
schema, checks every change (REQ-SEC-352) and writes the file; the
renderer reads values through the settings channel.

| Section | Key | Values (default) | Requirements |
| --- | --- | --- | --- |
| Library | `library` | a folder chosen in the folder dialog (`library/` in the data role's directory, RFC-0013) | RFC-0001 REQ-STO-001, 008, 051 to 053, REQ-UI-018, 067; RFC-0002 REQ-SEC-067, 089 |
| Library | `confirmedLocations` | list of 64-character lowercase hex SHA-256 strings (`[]`); checked-path hashes of synced or unknown locations confirmed in the app (holds no path; written only by the main process on dialog confirmation, shown in Settings as a count with Clear Confirmations) | RFC-0013 REQ-SEC-515, 534; D7141-154 |
| Appearance | `appearance` | `system`, `light`, `dark` (`system`) | REQ-UI-228 |
| Appearance | `zoom` | a step of Design, "Zoom" (100) | REQ-UI-232 |
| Layout | `panes.library`, `panes.detail`, `panes.statusBar` | `true`, `false` (`true`) | REQ-UI-205 |
| Time | `displayZone` | an IANA zone name (`UTC`) | RFC-0001 REQ-UI-043 |
| Provenance band | `band.on` | `true`, `false` (`true`) | RFC-0001, "Provenance band" |
| Provenance band | `band.fields` | an ordered list of field IDs (REQ-UI-003's set) | RFC-0001 REQ-UI-004, 036, 038, 049 |
| Provenance band | `band.edge` | `top`, `bottom`, `left`, `right` (`top`) | RFC-0001 REQ-UI-047 |
| Provenance band | `band.density` | `compact`, `regular` (`regular`) | RFC-0001 REQ-UI-048 |
| Updates | `updates` | `automatic`, `notify`, `off` (`automatic`) | RFC-0010 REQ-UPD-003, 004 |
| Search | `search.semantic` | `true`, `false` (`true`, shown with the label "alpha", D7141-147); semantic results in searches (indexing always runs) | RFC-0012 REQ-SRC-021, 116, 158 to 160, 162 |
| Search | `search.nearSpellings` | `true`, `false` (`false`) | RFC-0012 REQ-SRC-006, 130 |
| Search | `search.indexingPaused` | `true`, `false` (`false`); set by Pause or `viewsesh index --pause`, and lasting until Resume or `viewsesh index --resume` | RFC-0012 REQ-SRC-208, 265, 277, 278 |
| Search | `search.indexWorkers` | unset, or integer 1 to 4 (unset: RFC-0012 REQ-SRC-301's number); the number of index workers | RFC-0012 REQ-SRC-301, 325 |

The Search rows are RFC-0012's settings, among them the switch for the
semantic search alpha (D7141-108). The Settings view's search
section also shows the index size and offers Pause Indexing and Resume
Indexing, Reindex, Rebuild Keyword Index and Remove Search Index
(RFC-0012 REQ-SRC-029, 171, 172, 263, 272, 288; D7141-126). In the Library
section, Clear Confirmations and Restore Defaults each ask for
confirmation and reset `confirmedLocations` to `[]` at once in
`settings.json` without changing `library`; an already-open library stays
open for the current session with its synced or unknown location warning
(RFC-0013 REQ-SEC-516) and requires confirmation again at the next open or
CLI run (REQ-SEC-515, 535). Changes apply at once, as Microsoft's settings
guidance asks (S6), and are not custody entries, except the library
location's (RFC-0001 REQ-UI-018). The OS's own accessibility settings
(contrast, motion, text size) are followed, not repeated here (S5).

### Theming

RFC-0001 keeps the tokens in one file and ships light, dark and export
sets (REQ-UI-005, 109). This RFC adds:

- The token file declares each pair it uses as text, large text, control
  boundary, state or focus indicator on a background, so a unit test
  checks every pair (REQ-UI-229) with the WCAG 2.2 relative-luminance
  formula, in repository code with no dependency.
- `nativeTheme.themeSource` follows the Appearance setting; it also sets
  `prefers-color-scheme` in the renderer and the colour of what the OS
  draws (menus, dialogs, window frames), so the CSS reads only the media
  query (S4).
- Forced colours: under `@media (forced-colors: active)`, tokens map to
  CSS system colours (`Canvas`, `CanvasText`, `Highlight`, `ButtonText`,
  `GrayText`). Backgrounds are forced, so the band and gutter keep a
  border on their content side (REQ-UI-230). Electron reports forced
  colours on Windows only (S4).
- Reduced motion comes from `prefers-reduced-motion` (S8); the app needs
  no animation to convey anything (REQ-UI-231).
- "Styling that can change later" (D7141-032): a new look is a new token
  set; components never name a colour, size or font (RFC-0001
  "Theming and fonts").

### Zoom

The app sets the zoom factor itself in the steps 50, 67, 75, 80, 90, 100,
110, 125, 150, 175, 200, 250, 300 and 400%, since Electron's zoom roles
step by 10% (S4). Chromium shares zoom between windows of one origin
unless a window's zoom mode is `isolated` (S4), and every window is
`app://viewsesh`, so the main window and each export window use isolated
zoom: the export keeps its fixed scale (RFC-0001 REQ-EXP-002). Electron's
pinch zoom stays off. At 400% a 1280 px window is 320 CSS px wide, the
width WCAG 1.4.10 names (S1).

### WCAG 2.2 AA

WCAG2ICT reads each criterion for software (S2); the app is one program,
not a set, so five criteria scoped to sets of pages are met by
definition, and the app follows their intent anyway. How each criterion
is met:

| Criteria | How viewsesh meets them | Requirements |
| --- | --- | --- |
| 1.1.1 | icon buttons and status icons have text names; transcript images render as inert text (RFC-0001) | REQ-UI-211; RFC-0001 REQ-UI-093 |
| 1.2.1 to 1.2.5, 1.4.2, 2.5.4 | no audio, video or motion input; transcript media renders as text | RFC-0001 REQ-UI-093 |
| 1.3.1, 4.1.2 | landmarks, list box, feed of articles, native controls, names, roles and states | REQ-UI-200, 218, 219 |
| 1.3.2, 2.4.3 | DOM order is reading order; F6 and Tab order; focus returns after dialogs | REQ-UI-204, 206, 216 |
| 1.3.3, 1.4.1 | instructions name controls, not places or colours; every marker and state has a text label | REQ-UI-201, 235; RFC-0001 REQ-UI-041, 053 |
| 1.3.4 | no locked orientation; the narrow layout serves portrait | REQ-UI-233 |
| 1.3.5 | no field asks for the user's own data (the custodian field names a custodian) | none |
| 1.4.3, 1.4.11 | token pairs at 4.5:1 and 3:1; SGR colours at AA (RFC-0001) | REQ-UI-220, 229; RFC-0001 REQ-UI-059 |
| 1.4.4, 1.4.10 | zoom to 400%, the narrow layout; code blocks scroll on their own, the two-dimensional exception (S3: "This success criterion does not apply where that meaning would be lost.") | REQ-UI-232, 233 |
| 1.4.5 | all text is text, band included | RFC-0001 REQ-UI-037 |
| 1.4.12 | measured rows; spacing overrides lose nothing | REQ-UI-234 |
| 1.4.13 | hover content also on focus, hoverable, dismissed by Escape | REQ-UI-224 |
| 2.1.1, 2.1.2 | every command and control by keyboard; focus held only in modal dialogs | REQ-UI-215 to 219 |
| 2.1.4 | no character-key shortcut | REQ-UI-214 |
| 2.2.1, 2.2.2 | no time limits; notices with an action stay until dismissed; no looping animation | REQ-UI-210, 231 |
| 2.3.1 | nothing flashes | REQ-UI-231 |
| 2.4.1, 2.4.5, 3.2.3, 3.2.4, 3.2.6 | met by definition for one program (S2); landmarks and F6, library and search, one menu and command table, Help in the same place on every view | REQ-UI-200, 212, 216 |
| 2.4.2 | as WCAG2ICT's "Non-web Software Titled": the window title | REQ-UI-207 |
| 2.4.4 | transcript links are inert text, not links; the app's own controls name their action | RFC-0001 REQ-UI-093 |
| 2.4.6 | headings per pane and record; labelled settings | REQ-UI-218, 225 |
| 2.4.7, 2.4.11 | a 3:1 indicator never hidden by the band or bars | REQ-UI-220, 221 |
| 2.5.1, 2.5.2, 2.5.7 | no gesture needed; actions on release; every drag has a click and keyboard path | REQ-UI-223 |
| 2.5.3 | accessible names hold the visible label | REQ-UI-236 |
| 2.5.8 | 24 CSS px targets or an exception | REQ-UI-222 |
| 3.1.1, 3.1.2 | the string table's language; transcript text has an indeterminate language, marked `lang=""` | REQ-UI-211 |
| 3.2.1, 3.2.2 | selecting a session changes content, not context; settings apply without moving focus | REQ-UI-203, 225 |
| 3.3.1 to 3.3.4 | errors name the item and the fix; Restore Defaults asks first; nothing stored is deleted (P9) | REQ-UI-209, 227 |
| 3.3.7 | no flow asks for the same information twice | none |
| 3.3.8 | no sign-in | none |
| 4.1.3 | status messages | REQ-UI-210 |

### Testing accessibility

- **Automated check**: axe-core (Deque, MPL-2.0), injected into each view
  of the Electron app through Playwright's `_electron` API with
  `page.evaluate(axe.source)` and run with the tags that mark REQ-UI-236's
  rules in axe-core: `wcag2a`, `wcag2aa`, `wcag21a`, `wcag21aa` and
  `wcag22aa` (S9). `@axe-core/playwright` is not used: its `analyze()`
  opens a new page, which Electron does not support (S10). axe-core's one
  WCAG 2.2 rule, `target-size`, is off by default, so the check asserts it
  ran, and colour contrast it cannot decide lands in `incomplete`, which
  REQ-UI-236 does not let pass silently (S9). axe-core is approved as a
  test-only dependency (D7141-115; its
  [tool-evaluation record](../docs/engineering/tool-evaluations/axe-core.md)
  passed Phase 2 in pull request 17).
- **Dark and forced colours**: Playwright's `electron.launch` defaults to
  `colorScheme: 'light'` (S11), and renderer emulation does not move
  `nativeTheme`, so the dark run sets both the launch option and the
  Appearance setting; forced colours and reduced motion use
  `page.emulateMedia` (S11).
- **Structure**: Playwright's `toMatchAriaSnapshot` (S11) fixes each
  view's accessibility tree, names and roles included.
- **Contrast**: the token-pair unit test (REQ-UI-229) covers what axe
  cannot see: states, focus rings, the band and non-text contrast.
- **Manual, per release**: a checklist pass with VoiceOver on macOS, NVDA
  and Narrator on Windows and Orca on Ubuntu, recorded in the release's
  validation report; Electron documents no Linux screen-reader support
  (S4), so the Orca pass is the evidence.

Automated checks find part of the issues (S9), so REQ-UI-235 rests on the
whole test plan, not on the automated check alone.

### User paths and recovery cases

Each major UI capability pairs one user path with one recovery case:

| Capability | Path or recovery case | Platform and version | Requirement IDs | Test layer | Remaining owner |
| --- | --- | --- | --- | --- | --- |
| Folder intake and navigation | Path: open empty library, choose or drop a folder, pause 300 ms on one session, and open it with focus kept in the list | macOS, Windows, Linux; v0.1 | REQ-UI-201, 203, 210; RFC-0001 REQ-UI-001, 013 | DOM, E2E | #204, #205, #263, #305 |
| Folder intake and navigation | Recovery: invalid `library` setting or declined synced/unknown confirmation opens no library, shows an error, and offers another folder | macOS, Windows, Linux; v0.1 | REQ-UI-209, 226; RFC-0001 REQ-STO-051 to 053; RFC-0013 REQ-SEC-515, 534, 537 | Unit, E2E | #204, #205, #212 |
| Inert rendering and raw toggle | Path: render Markdown, code blocks and tool calls via the allow-listed renderer, switch Raw Text or open the detail panel, and restore focus | macOS, Windows, Linux; v0.1 | REQ-UI-204, 211; RFC-0001 REQ-UI-007, 024 to 027, 060, 093 | DOM, Property, E2E | #205, #261, #262 |
| Inert rendering and raw toggle | Recovery: hostile HTML, active URLs, nesting past 32 levels, or invalid UTF-8/bidi bytes show inert text and markers with zero leakage | macOS, Windows, Linux; v0.1 | REQ-SEC-351; RFC-0001 REQ-UI-026, 027, 091 to 094, REQ-SEC-011 | Property, Lint, E2E | #205, #221, #261 |
| Provenance band and scroll sync | Path: toggle the band, move through records by keyboard or scroll, and copy a plain-text reference or jump via Go to Record | macOS, Windows, Linux; v0.1 | REQ-UI-205, 221, 238, 239; RFC-0001 REQ-UI-003, 034, 106, 107, 120 | DOM, E2E, Ref Mac | #205, #212 |
| Provenance band and scroll sync | Recovery: when rows lag scroll input or a blob mismatches its hash, the band shows its updating or mismatch marker clear of content | macOS, Windows, Linux; v0.1 | REQ-UI-221; RFC-0001 REQ-UI-040, 055, 078, 079, 089, 106, 107 | DOM, E2E, Screenshot | #205 |
| Accessibility, forced colours and keyboard | Path: walk regions with F6/Tab, enter a record with Enter, scroll code blocks, switch Appearance or zoom to 400% at 320 CSS px, and pass the check | macOS, Windows, Linux; v0.1 | REQ-UI-215 to 224, 228 to 236 | Unit, DOM, E2E, Manual SR | #205, #212, #214 |
| Accessibility, forced colours and keyboard | Recovery: Windows forced colours keep borders and 3:1 focus rings visible without motion; any REQ-UI-236 failure exits non-zero naming rule, view, theme and selector | Windows (forced colours); all OSes (check); v0.1 | REQ-UI-220, 229 to 231, 236, 237 | Unit, E2E, Manual | #205, #214 |
| v0.2 single-file import boundary | Path: v0.1 single-file intake runs via CLI (`viewsesh ingest <file>`, D65ce-006); v0.2 (#210) extends desktop File commands and dialog tokens | macOS, Windows, Linux; v0.1 CLI / v0.2 UI | REQ-UI-201, 212; RFC-0001 REQ-UI-001, 013, REQ-SEC-024 | CLI (v0.1); E2E (v0.2) | #210 |
| v0.2 single-file import boundary | Recovery: dropping a single file on v0.1 desktop or sending a raw IPC path is refused with string-table guidance and zero untokenized reads | macOS, Windows, Linux; v0.1 | REQ-UI-209, REQ-SEC-352; RFC-0001 REQ-UI-015, REQ-SEC-024, 401 | Unit, IPC, E2E | #204, #263, #210 |

### v0.2 UI extension boundaries

Two v0.1 release items stay separate from v0.2 deferrals:

- **Accessibility release gate (D65ce-017, #214):** Hold v0.1 release
  until REQ-UI-236 passes across every view in light and dark token sets.
- **Bundled documents (D65ce-004, #204, #306):** Replace #142's
  stand-in summaries with build-time HTML for `docs/methodology.md` and
  "Preserving agent sessions" over `app://` (RFC-0001 REQ-UI-056, 111).

Future v0.2 work extends the shell through bounded points, each needing
its own RFC before implementation:

- **Single-file import (#210, D65ce-001, D65ce-006):** Extends
  REQ-UI-212's File commands and RFC-0001 REQ-SEC-024's token flow; v0.1
  desktop ingests folders only while the v0.1 CLI ingests single files.
- **Cursor desktop apps (#211, D65ce-002):** Renders Cursor Agents and
  IDE transcripts in the existing library, session view and band under
  `RenderValue` and REQ-SEC-351; v0.1 covers Cursor agent CLI only.
- **Redaction overlays (#363, P9, D7141-043):** Layers non-destructive
  redaction views over sessions and exports while keeping stored bytes
  and raw detail inspection (REQ-UI-204) intact.
- **Content deletion (#367, P9, D7141-114):** Places authorized deletion
  behind explicit confirmation separate from REQ-UI-227's Restore
  Defaults, writing RFC-0002 custody entries.
- **Search results layout (#369, D7141-148):** Swaps only REQ-UI-240's
  presentation component over unchanged RFC-0012 REQ-SRC-337 models.
- **Custom tokens and languages (D7141-032, REQ-UI-211, 229):** Loads
  checked user token files from RFC-0013's config role and adds string
  tables beyond v0.1 English.

## Alternatives

- A separate Settings window, as macOS suggests: rejected for v0.1; a
  second window type needs its own IPC grants (RFC-0001 REQ-SEC-002) and
  focus handling, and a view keeps one keyboard model on every OS. The
  Settings item stays in the macOS app menu (S5).
- Electron's default menu: rejected; it exposes developer tools and a
  link to a web site (REQ-SEC-350).
- An auto-hidden menu bar on Windows and Linux: rejected; commands shown
  only after Alt are harder to discover.
- A GNOME header-bar menu on Linux: rejected for v0.1; one menu bar on
  Windows and Linux keeps one command table and one set of tests.
- Each code block in the window's tab order: rejected; hundreds of stops
  per session. Enter moves into a record instead.
- Single-key shortcuts (`j`, `k`, `/`): rejected; WCAG 2.1.4 would need a
  setting to turn them off or remap them.
- Session titles or native IDs in window titles: rejected; OS chrome
  shows no markers for hidden characters (REQ-SEC-351).
- `@axe-core/playwright` and screen-reader automation (Guidepup) in CI:
  rejected for v0.1; the first fails under Electron (S10), the second has
  a sole maintainer, needs OS-level permissions and a desktop session,
  and pull requests gate only on Linux checks (D7141-095).

## Security and privacy

What the OS draws sits outside the renderer and its markers (RFC-0001
REQ-UI-026), so a bidirectional or invisible character in a window title,
menu or native dialog would mislead unseen; no transcript-derived value
reaches them (REQ-SEC-351). A menu is a path to developer tools and to the
network, which release builds close (REQ-SEC-350). Settings cross IPC only
as known keys with checked values, never as paths (REQ-SEC-352).
`settings.json` holds preferences, no transcript data, outside the
library.

The app sends no usage data about its interface (D7141-024) and registers
no global shortcut. The accessibility tree gives transcript text to the
assistive technology the user runs, as the screen does.

RFC-0004 maps REQ-SEC-350 to threats T2 and T3, REQ-SEC-351 to T8 and
REQ-SEC-352 and 353 to T2, as its REQ-SEC-150 requires.

## Test plan

| Layer | Proves |
| --- | --- |
| DOM tests over a fixture library: the regions and their labels, the empty state with its button and drop text, the first-run view and Help > Notices, the detail panel returning focus, each view opening inside the main window and Escape restoring the view and focus | REQ-UI-200 to 202, 204, 206 |
| E2E: a session selected for 300 ms opens with focus kept in the list, and arrowing past sessions faster opens none of them; selecting three keeps the open session and shows "3 selected"; each View command hides and shows its pane; the window title with and without a session | REQ-UI-203, 205, 207 |
| DOM tests: the status bar's library name and variable, the queue with cancel controls, the re-parse count and command, the update notice and restart control, the indexing progress with Pause Indexing or Resume Indexing, `Indexing paused` while paused, and the warning for a library in a synced or unknown location | REQ-UI-208 |
| Unit over every error of the string table: names its item, says what happened and what to do, passes RFC-0001 REQ-UI-104's blocklist, holds no stack trace; lint finds no literal interface text outside the string table; the document's `lang`, and `lang=""` on every element that holds transcript content | REQ-UI-209, 211 |
| E2E with an accessibility-tree probe: ingest progress, outcomes, the job queue, export progress, update notices, search counts, indexing progress and `Indexing paused` arrive as `status` or `alert` and focus does not move; a notice with an action stays until dismissed | REQ-UI-210 |
| Unit over the command table per OS: every entry has a label and an enabled condition, every command a menu place; no key shared where both entries can act; no reserved shortcut; every shortcut holds Command or Control or is a function key; no shortcut or key binding is a character key alone or with only Shift; the built menus and context menu match Design, "Menus" and "Commands"; disabled commands show disabled | REQ-UI-212 to 214 |
| E2E per OS, generated from the command table: each command invoked from its menu by keyboard and by its shortcut, each key binding in its region; a Tab and F6 walk of every view reaches every control and returns to its start; Escape closes each dialog and returns focus | REQ-UI-215, 216 |
| E2E over a 100,000-record fixture: each session-view key moves as REQ-UI-217 says; subtrees collapse and expand through the spawning row's disclosure button and its `aria-expanded`; every row's name, `aria-posinset` and `aria-setsize`; the focused row stays in the DOM after scrolling 10,000 rows away and back; a code block takes focus inside its record and scrolls with the arrows | REQ-UI-217 to 219 |
| Screenshot and computed-style tests: the focus indicator's thickness and contrast in every token set; after focus moves to each row, control and code block, with the band on each edge, its box lies inside the visible area clear of the band, bars and notices | REQ-UI-220, 221 |
| DOM measurement of every pointer target in every view against 24 by 24 CSS px and the exceptions | REQ-UI-222 |
| E2E: adding a folder, resizing a pane, reordering band fields and scrolling, each by clicks only and by keyboard only | REQ-UI-223 |
| DOM tests: each hover element appears on focus, stays under the pointer and closes with Escape; lint finds no information in `title` attributes | REQ-UI-224 |
| E2E: each setting changes the app at once with focus kept; a schema-invalid value of each key but `library` (including malformed `confirmedLocations` on disk) falls back to its default (`[]` for `confirmedLocations`), is reported and stays in the file, while an invalid `library` is treated as a location that holds no library: no library opens and the app asks for a location (RFC-0001 REQ-STO-051, 052); Clear Confirmations and Library Restore Defaults ask for confirmation, reset `confirmedLocations` to `[]` without changing `library`, keep an open library open for the current session with RFC-0013 REQ-SEC-516's warning, and require confirmation again at next open; Restore Defaults in other sections asks and resets its section and never the library | REQ-UI-225 to 227 |
| E2E: each Appearance value sets `themeSource`; under System, an emulated OS change switches token sets within 1 s | REQ-UI-228 |
| Unit over every declared token pair in the light and dark sets with the WCAG formula; a pair at 2.999:1 fails | REQ-UI-229 |
| E2E with forced colours emulated, and a manual pass on Windows with a contrast theme: focus indicators, control boundaries and the band and gutter borders visible | REQ-UI-230 |
| E2E with reduced motion: no running animation or transition (`document.getAnimations()` empty); otherwise none loops or lasts over 1 s; ingest progress is a count, and a determinate bar once the entry count is known | REQ-UI-231 |
| E2E: each zoom command steps through Design, "Zoom" and persists; an export after zooming has the fixed scale | REQ-UI-232 |
| Screenshot and DOM tests at 100%, 200% and 400% zoom and at 320, 720 and 1280 CSS px: no clipped text or control, the narrow layout, wrapped message text, scrolling code blocks, a left or right band moved to the top, the band at most a third of the height | REQ-UI-233 |
| DOM tests with the text-spacing style injected through a test hook: no clipped text, rows re-measured | REQ-UI-234 |
| The automated check over every view in light and dark: no violation, `target-size` ran, no unlisted `incomplete` result for contrast or target size; a seeded violation and a seeded dark-only contrast failure exit non-zero naming rule ID, view, theme and selector | REQ-UI-236 |
| `toMatchAriaSnapshot` per view, the automated check, the tests of this table and the manual screen-reader checklist per release, mapped criterion by criterion as Design, "WCAG 2.2 AA" lists | REQ-UI-235 |
| String-table and documentation test: no "conforms", "compliant" or "compliance" beside "WCAG", and every string, document and release note that mentions accessibility or WCAG states "designed and tested against WCAG 2.2 AA" and links how it is tested | REQ-UI-237 |
| E2E: Copy Record Reference puts the labelled values as plain text only, equal to the gutter's and band's; Go to Record… with a locator, a unique prefix, a shared prefix and an unknown value moves, lists or says none matches | REQ-UI-238, 239 |
| DOM tests over recorded result models with no search process: the view draws every field, label and statement of each model, a heading before each non-empty group in the relevance order and none in the other orders, each group a `group` named by its heading (accessibility-tree probe), the late-results notice, and Back restoring the previous model; a bundle check finds that the component imports no leg, search-index, store or IPC module, only the result model's types, the text and `RenderValue` renderers, the string table, the design tokens and the UI framework; a second, test-only component replaces it through the same inputs and the view draws it with no other change | REQ-UI-240 to 242 |
| Unit: the menu is set before the first window; in a release build no `reload`, `forceReload`, `toggleDevTools`, `services` or `about` role and no item that opens a URL, a path or a window, Show Logs Folder aside; a spy on `shell` during a walk of every menu item records no call but Show Logs Folder's one `showItemInFolder` call, with the newest log file of the paths module's log directory | REQ-SEC-350, 353 |
| Property over fixtures whose native IDs, file names, paths and content hold bidirectional, invisible and control characters: every window title, menu label, native dialog text, notification and `accessibleTitle` holds none of their bytes | REQ-SEC-351 |
| IPC contract test: the settings channel rejects and logs unknown keys, schema-invalid values, non-empty `confirmedLocations` arrays (valid 64-hex hashes included) while accepting `[]`, path strings and messages from other frames | REQ-SEC-352 |

### Implementation and evidence status (3a14a95d)

At `3a14a95d`, specification, acceptance, implementation, test existence,
execution, proof and operational verification stay distinct (D2882-019):

- **Specification and acceptance:** RFC-0011 is Accepted (D717a-008;
  REQ-UI-200 to 242, REQ-SEC-350 to 353 frozen; REQ-UI-243 to 259
  reserved for #204). All five RFC-0011 features (`F-UI-200`, `F-UI-215`,
  `F-UI-225`, `F-UI-238`, `F-SEC-350`) and four RFC-0001 UI features
  (`F-UI-001`, `F-UI-002`, `F-UI-003`, `F-UI-010`) remain `failing` in
  `docs/features.json`.
- **Tested unit/DOM slices (credited strictly for exercised scopes):**
  - `#133`: provenance band, scroll-controller and renderer examples
    (`provenance-band.test.ts`, `session-view.test.ts`).
  - `#142` (`260b5842`): screen, command, notice, token, accessibility,
    search-results and UI-security examples (`window-screens.test.ts`,
    `commands-menus.test.ts`, `notices.test.ts`,
    `appearance-tokens.test.ts`, `accessibility.test.ts`,
    `search-results-view.test.ts`, `ui-security.test.ts`), with D65ce-004
    stand-in document summaries.
  - `#293` (`2ffb6410`): folder intake, dialog results, IPC handlers and
    job drains (`ingest-main.test.ts`); real drop tokens/bounds (#263)
    and second-job ownership (#305) remain open.
  - `#304` (`9c4c7b42`): per-node source ranges and gutter markers
    (`content-ast-ranges.test.ts`, `session-view.test.ts`); byte
    inversion and fine tool-call ranges (#261) and Phase 3's title-only
    squash incident (#385, `F-HRN-010`) remain distinct and open.
- **Remaining proof and operational verification:**
  - Live wiring, real bundled HTML documents and `REQ-UI-243` to `259`
    (#204, #306).
  - Cross-platform Electron E2E (REQ-UI-207 title, focus walks, painted
    band sync, settings, themes, zoom/reflow, forced colours, clipboard,
    Go to Record, connected search results, shared export rendering)
    (#205, #212, #262).
  - Property proofs for REQ-UI-229, REQ-SEC-351, REQ-SEC-352 and byte
    inversion (#221, #261).
  - v0.1 release gate for REQ-UI-236 (D65ce-017), manual screen-reader
    and OS drag passes, and reference-machine runs (D7141-149) (#214,
    #205).

## Unresolved questions

Closed: how axe-core is approved (approved as a test-only dependency at
4.14.0, moving to 4.14.1 on or after 2026-12-16; D7141-115,
[tool-evaluation record](../docs/engineering/tool-evaluations/axe-core.md)
in pull request 17).

- Which session-view role and keys? Suggested answer: `feed` with
  `article` rows, as Design says. WAI-ARIA's feed pattern moves by an
  article with Page Up and Page Down and leaves the feed with
  Control+Home and Control+End, and screen readers in browse mode take
  the arrow keys themselves (S12); the first manual screen-reader pass
  checks REQ-UI-217's keys with each reader, and `treegrid` is the
  fallback.
- Does `page.emulateMedia` reach an Electron window for forced colours
  and reduced motion on Windows and Linux? Suggested answer: macOS arm64
  passed in the axe-core tool evaluation (pull request 17); confirm
  Windows and Linux in the v0.1 automated accessibility test setup, and if
  it does not take effect there under `_electron`, run those tests in the
  Windows and Linux jobs with the OS settings changed.
- A high-contrast token set for macOS "Increase contrast"
  (`prefers-contrast: more`)? Suggested answer: v0.2 if users ask; in v0.1
  the AA sets and the forced-colours path serve.
- User-made token sets (D7141-032, "styling that can change later")?
  Suggested answer: v0.2, as token files checked against the token
  schema and REQ-UI-229, loaded only from the config role's directory
  (RFC-0013), never as CSS beyond custom-property values.
- Interface languages? Suggested answer: English in v0.1; additional
  languages in v0.2, each adding a string table (REQ-UI-211).
- Can Orca read the menu bar Electron draws on Linux? Unknown (S4).
  Suggested answer: the first Orca pass records it; any command it
  cannot reach also gets a toolbar or status-bar path.
- How will v0.2 lay out search results? Suggested answer: as replacement
  presentation components over the same result models (REQ-UI-240),
  studied as RFC-0012 Unresolved question 10 plans.

## Changes other documents need

Made with this RFC: [rfcs/README.md](README.md) (its index row and
ranges), [RFC-0004](0004-threat-model.md) v1.16 (T2, T3 and T8 map
REQ-SEC-350 to 352) and v1.18 (T2 maps REQ-SEC-353), and
[RFC-0001](0001-architecture.md) v1.13 (its band test row enters overscan
rows with Enter, as REQ-UI-217 says).
[RFC-0009](0009-session-exports.md) v1.7 made its REQ-EXP-200 to 202
test row follow REQ-UI-236's check (mission 7141-72). `docs/features.json`
registers this RFC's feature groups (`F-UI-200`, `F-UI-215`, `F-UI-225`,
`F-UI-238`, `F-SEC-350`), all `failing` at `3a14a95d` while
issues #204, #205, #212, #214, #221 and #306 stay open.

## Sources

Read on 2026-12-09 with the chrome-devtools MCP by research delegates
c3b4-1 to c3b4-3 of mission 7141-66, whose records stay in the mission's
scratch directory (not committed); the Electron pages were also read as
their v45.6.2 sources.

- S1: WCAG 2.2, W3C Recommendation, <https://www.w3.org/TR/WCAG22/>
- S2: WCAG2ICT, W3C Group Note, <https://www.w3.org/TR/wcag2ict-22/>
- S3: Understanding WCAG 2.2,
  <https://www.w3.org/WAI/WCAG22/Understanding/> (Reflow, Focus Not
  Obscured (Minimum), Target Size (Minimum), Dragging Movements,
  Character Key Shortcuts, Status Messages)
- S4: Electron documentation, <https://www.electronjs.org/docs/latest/>:
  `api/menu`, `api/menu-item`, `tutorial/application-menu`,
  `tutorial/menus`, `tutorial/keyboard-shortcuts`, `api/native-theme`,
  `tutorial/dark-mode`, `tutorial/accessibility`, `api/app`,
  `api/web-contents`, `api/web-frame`, `api/dialog`
- S5: Apple Human Interface Guidelines,
  <https://developer.apple.com/design/human-interface-guidelines/the-menu-bar>,
  `/settings` and `/keyboards`
- S6: Microsoft Learn,
  <https://learn.microsoft.com/en-us/windows/apps/design/app-settings/guidelines-for-app-settings>
  and, under `/windows/apps/develop/input/`, `keyboard-accelerators`,
  `access-keys` and `keyboard-interactions`
- S7: GNOME Human Interface Guidelines,
  <https://developer.gnome.org/hig/patterns/controls/menus.html> and
  <https://developer.gnome.org/hig/reference/keyboard.html>
- S8: MDN, `@media` features `prefers-color-scheme`, `forced-colors`,
  `prefers-contrast`, `prefers-reduced-motion`,
  <https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/At-rules/@media>
- S9: axe-core, <https://github.com/dequelabs/axe-core> (`doc/API.md`,
  `doc/rule-descriptions.md`) and its npm metadata
- S10: <https://github.com/dequelabs/axe-core-npm/issues/1141>
- S11: Playwright, <https://playwright.dev/docs/api/class-electron>,
  <https://playwright.dev/docs/api/class-page#page-emulate-media> and
  <https://playwright.dev/docs/release-notes> (`toMatchAriaSnapshot`
  since 1.49)
- S12: WAI-ARIA Authoring Practices, Feed pattern,
  <https://www.w3.org/WAI/ARIA/apg/patterns/feed/>, read by design
  reviewer c3b4-4
