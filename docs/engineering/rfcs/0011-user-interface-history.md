# RFC-0011 Version history: User interface

- Supplement to: [RFC-0011](../../../rfcs/0011-user-interface.md)
- Normative status: Non-normative reference (requirements live exclusively in
  RFC-0011)

## Versions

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
  [RFC-0013](../../../rfcs/0013-application-files-and-logging.md), "Changes
  other documents need": the Help menu gains Show Logs Folder, Copy Diagnostics
  and Verbose Logging (RFC-0013 REQ-LOG-009, 029, 031); new REQ-SEC-353 makes
  Show Logs Folder the one menu item that calls `shell`, through
  `showItemInFolder` with the newest log file of the paths module's log
  directory, beside an unchanged REQ-SEC-350, and their test row follows;
  REQ-UI-202's first-run view shows RFC-0001's new REQ-UI-115 to 118;
  REQ-UI-208's status bar shows RFC-0013 REQ-SEC-516's warning; the library
  dialogs gain RFC-0013's refusal of a network file system and confirmations of
  synced, unknown and out-of-profile locations (REQ-SEC-504, 512, 513, 515); the
  Summary names RFC-0013. Doc review fef5-14 moved the Help items' citations
  from the "Menus" table into a bullet that says what each item does; its
  questions led to the newest log file, the cited REQ-SEC-504, 512, 513 and 515,
  REQ-UI-208's warning, the Show Logs Folder exception in the test row and the
  Summary's RFC-0013 clause. Conformance review fef5-11 led to REQ-SEC-353 as an
  ID of its own, one obligation, in place of a clause added to REQ-SEC-350 (M8),
  and to the data role's directory for the `library` setting's default and the
  config role's for user-made token sets, in place of the user-data directory
  (M10). Doc review 2cd1-7-docrev-c: wording of REQ-UI-208's test row.
- v1.4 (2026-12-09, mission 2e00-17-amend-rfc11): the RFC-0011 block of
  [RFC-0012](../../../rfcs/0012-search.md)'s "Changes other documents need"
  (RFC-0012 v1.13). Design, "Search (placeholder)" becomes "Search", which
  points to RFC-0012's filters, scope, order and results; "Screens" gains the
  Search results and Indexing status views; "Settings" gains the
  `search.semantic`, `search.nearSpellings` and `search.indexingPaused` rows and
  the search section's actions; the Edit menu gains Find Next and Find Previous
  (Command+G and Shift+Command+G, F3 and Shift+F3), and the File menu Pause
  Indexing, Resume Indexing, Reindex and Rebuild Keyword Index, with their
  enabled conditions in "Menus"; the Keyboard model's status bar gains Pause
  Indexing or Resume Indexing. REQ-UI-202's first-run view offers semantic
  search where `search.semantic` ships off; REQ-UI-208's status bar shows
  indexing progress with Pause Indexing or Resume Indexing and
  `Indexing paused`; REQ-UI-210's status messages add indexing progress and
  `Indexing paused`. The test rows of REQ-UI-200 to 202, 208 and 210 follow. The
  RFC is Proposed, so the three IDs keep their numbers. Beyond the block: Find
  Next and Find Previous are enabled while a search result is open (RFC-0012
  REQ-SRC-147), as REQ-UI-212 asks of every command, and of the File menu's
  indexing commands only Reindex and Rebuild Keyword Index ask for confirmation
  (RFC-0012 REQ-SRC-272, 288). Doc review 2e00-20 reordered "filters, scope and
  order" in Design, "Search" as "scope, filters and order", the order of its
  citations. Its author items: the Summary gives search its place, its commands,
  shortcuts and settings here, and the "Screens" diagram's status bar shows jobs
  and indexing.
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
