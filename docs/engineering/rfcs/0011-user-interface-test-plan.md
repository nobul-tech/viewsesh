# RFC-0011 Test plan: User interface

- Supplement to: [RFC-0011](../../../rfcs/0011-user-interface.md)
- Normative status: Non-normative reference (requirements live exclusively in
  RFC-0011)

## TC-0011-01

Verification matrix for `RFC-0011` (`REQ-UI-200` to `242` and `REQ-SEC-350` to
`353`).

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

## TC-0011-02

Implementation and evidence status (`3a14a95d`).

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
