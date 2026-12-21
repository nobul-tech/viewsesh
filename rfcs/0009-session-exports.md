# RFC-0009: Session exports

- Status: Accepted (2026-12-09, D7141-099)
- Created: 2026-12-09
- Authors: mission 7141-36-export-rfc for session commander 7141 (Claude
  Code), for the maintainer
- Supersedes:
- Superseded by:

Versions:

- v1.11 (2026-12-21, mission Mb3e6-003-consolidate-rfc0006-0009-0010), by pull
  request (D7141-056); no requirement ID or obligation changed: reconciles v0.1
  release gates (`#380`, `#247`, `#249`, `#250`) against v0.2 design choices
  (direct zip verification, whole-session PDF/PNG, all-versions export, `#361`
  productions and `#363` `REDACTED` overlays), adds a multi-session user path
  and `.partial`/concurrent-ingest recovery case, and records implementation
  and evidence status at `3a14a95d` (D2882-019).
- v1.10 (2026-12-13, mission 717a-30-merge-only-and-features-sync), by pull
  request (D7141-056); no requirement changed: updates the unresolved-question
  citation from superseded REQ-SEC-151 to REQ-SEC-166 per RFC-0004 v1.24 and
  fixes MD060 table-separator spacing (D7141-049). Doc review
  57de-8-docrev-rfc-0009: replaces the duplicated turn-45 D7141-068 quote in
  "Motivation" with a link to `docs/decisions.md` (REQ-HRN-014), names
  RFC-0004 beside REQ-SEC-166 in "Unresolved questions", and reflows a
  ragged line break in "Security and privacy".
- v1.9 (2026-12-10, mission 7141-83-accept), by pull request (D7141-056);
  no requirement changed. The E2E row for a large export samples and
  reports main-process lag, and holds it to RFC-0001 REQ-STO-002 only in
  the performance run on the reference machine (RFC-0001 v1.18, session
  commander ruling 745c-2, D7141-149). "Relation to other RFCs" and
  "Message content" cite RFC-0001's new REQ-UI-119, the code block's edge
  marker split from REQ-UI-097.
- v1.8 (2026-12-09, mission 7141-76-oidc-docs), by pull request
  (D7141-056): new REQ-SEC-265 supersedes REQ-SEC-257 (D7141-041). Since
  RFC-0002 split its permissions requirement, REQ-SEC-061 covers macOS
  and Linux and REQ-SEC-094 Windows' inherited ACL, so an export on
  Windows keeps the ACL it inherits from the destination, as the library
  does (D7141-135; the session commander's ruling on RFI 2cd1-77-1,
  review after). The rest of REQ-SEC-257 is unchanged, its test row
  proves REQ-SEC-265, and "Custody" and "Security and privacy" cite
  REQ-SEC-265. RFC-0002's `export` entry row cites it too. Doc review
  a464-6: the threat paragraph of "Security and privacy" cites
  REQ-SEC-265 in place of 257; "Relation to other RFCs" names RFC-0002
  v1.14 for REQ-SEC-094; "Flow" says the export folder is owner-only on
  macOS and Linux and keeps its inherited ACL on Windows, and the
  owner-only question names macOS and Linux.
- v1.7 (2026-12-09, mission 7141-72-docs-followups), by pull request
  (D7141-056), no requirement ID or obligation changed: the build-hash
  placeholders in "Markdown file" and "JSON data file" are 64 hex, as
  RFC-0008's "Build identity" has them (SHA-256 object names); the
  REQ-EXP-200 to 202 test row runs RFC-0011 REQ-UI-236's automated
  accessibility check; each citation of a requirement that RFC-0001 v1.12
  or RFC-0002 v1.11 split now names the parts it means: in Motivation,
  REQ-EXP-205, 206, 214, 216, 219, 222, REQ-SEC-250, 255, 257, 258, 262
  and 263, "Relation to other RFCs", "Transcript order", "Message content"
  and "Alternatives".
- v1.6 (2026-12-09, mission 7141-59-accepted-fixes), by pull request
  (D7141-056), no requirement changed: the v1.5 line names session
  commander 7141, and the linkify-it question points to the test-only
  dependency question above it.
- v1.5 (2026-12-09, session commander 7141): the linkify-it question joins
  "Unresolved questions" (RFI 7141-51-5); accepted (D7141-099).
- v1.4 (2026-12-09, mission 7141-51-accept-fixes): requirement fixes from
  acceptance review 7141-50 (RFI 7141-50-4). `viewsesh export` exits in
  RFC-0001 REQ-CLI-004's order, so a busy writer lock gives 4, not 1
  (REQ-EXP-222); only Markdown and HTML session files label the anchor
  (REQ-EXP-226); "Transcript order" breaks every tie, cycles included,
  and puts a transcript with several parents under one that holds its
  spawning record; `--version` is `--shown-version`, clear of
  `viewsesh --version` (REQ-EXP-221); REQ-EXP-220 is an EARS sentence
  over the same library rows and custody head; a zipped folder that
  cannot be removed is reported (REQ-SEC-258). Design: lists and task
  items keep their numbers and boxes as escaped text; a heading level
  past 6 becomes 6; how the writer detects linkable text; one session's
  folder moves from the questions to "Layout" (D7141-068); the CLI's Node
  floor is cited, not copied (RFI 7141-49-2); the closed language list
  cites D7141-091. Design reviews 6868-1 and 6868-3. Doc review 6868-5
  made wording fixes to the list and heading rows of "Message content",
  the zip writer's Node floor and a CLI test row.
- v1.3 (2026-12-09, mission 7141-50-accept-review): wording fixes from
  acceptance review 806b-2, no requirement changed. The Summary and
  "Security and privacy" claim inert Markdown only in the viewers the
  tests cover (P8); the EXP range is 200 to 299; the references to
  RFC-0001, RFC-0002 and RFC-0004 name the first version of each that
  holds what this RFC uses (v1.8, v1.7 and v1.6), and `viewsesh export`
  takes REQ-CLI-001's `--wait` and `--migrate`; zip bytes match only for
  the same zlib build and runtime, since each sidecar holds its `runtime`.
  Doc review 806b-8 made the wording fixes: the Summary says the CLI
  matches the app in session, data and index files (REQ-EXP-220), and the
  stored-entries alternative no longer promises identical zips.
- v1.2 (2026-12-09, mission 7141-48-cross-sync): agrees with RFC-0001
  v1.8 and RFC-0002 v1.9, which closes three open questions:
  - RFC-0001 and RFC-0002 changes: RFC-0002 has the set anchor and
    `export-batch`, and RFC-0001 lets the CLI write HTML and Markdown,
    grants `--out`, and keeps the sidecar in `data/`.
  - the renderer gate: "message renderer" is now RFC-0001's "content
    renderer", and the "Message content" table is checked against its
    allow-list: inline HTML becomes a code span, as the renderer shows it.
    REQ-SEC-254 follows RFC-0001, which never decodes character
    references.
  - the language list: the closed list is the methodology's (v0.1 has no
    syntax highlighter).
  - also: `--session` takes RFC-0002's selector, and a reparse's effect on
    selectors and stems is stated (REQ-EXP-208, 221); exit codes follow
    RFC-0001 REQ-CLI-004 (REQ-EXP-222); RFC-0004 v1.6 maps this RFC's
    threats.
- v1.1 (2026-12-09): message content in Markdown and HTML exports is
  formatted by the app's renderer (D7141-072); Markdown carries it as
  neutralized Markdown inside a block quote. Design review 19b3-2 fixes:
  - round 1: padded code spans, front matter of computed values only, the
    set's chain in each custody sidecar, tzdata and ICU recorded, secret
    counts over the exported records, verify's index and completeness
    checks, `--version` in the CLI.
  - round 2: the Markdown writer's element table, a closed list of fence
    languages, linkify-it coverage, markers after every decoding step, the
    hidden-size count for formatted content, tabs in quoted fences, and
    acceptance gated on RFC-0001's renderer.
  - round 3: markers for character references that CommonMark maps to
    U+FFFD, a renderer version that covers the top-level-domain and
    language lists, and the renderer gate's owner.
- v1.0 (2026-12-09): first version, for v0.1.

## Summary

File > Export writes one or many whole sessions as HTML, Markdown or JSON.
One session becomes one folder; several become one folder inside one zip
file. Inside, every session is one file, all in one directory, with each
session's data and custody files in a `data/` subdirectory. Each session is
its own export in the sense of [RFC-0002](0002-data-model-provenance-dedup.md),
so a session file with its `data/` files verifies without the rest. HTML
and Markdown show message content formatted by the app's own renderer
(D7141-072); Markdown carries it as Markdown that cannot run, load or
forge anything in the viewers this RFC's tests cover. The CLI writes the
same session, data and index files as the app, byte for byte
(REQ-EXP-220). File and entry names come only from fixed parts and
computed values (REQ-SEC-250), and every format carries the provenance
and custody fields it can hold.

## Motivation

In turn 45 (2026-12-09), the commander asked for File > Export of one or
many sessions (as a zip when several are selected) in HTML, Markdown and
JSON ([D7141-068](../docs/decisions.md), which holds his exact words). He
showed another tool's Markdown export, with one directory per conversation,
and rejected that layout: "it shouldnt be one directory per markdown, more
like a single directory that stores all markdown files, single markdown
file per session".

That sample was measured for structure only; its content was not read. It
holds 109 directories, one per conversation. Each directory holds one `.md`
file and sometimes code files the conversation produced. A file has no
front matter, one H1 title, one H2 heading per message turn, fenced code
blocks and plain list syntax. viewsesh keeps the readable shape and drops
the directory per file.

In turn 46 he settled how message content renders (D7141-072): formatted,
through a safe renderer that builds only allow-listed elements, passes no
raw HTML and shows links and images as inert text, with code and command
output keeping their layout in code blocks; and, as the decision records,
exports use the same renderer.

[RFC-0001](0001-architecture.md) exports a range of the open session
(REQ-EXP-001 to 009, 011 to 022, 024 and 025: PNG, PDF, one-file HTML,
CLI JSON). It leaves whole sessions, several sessions, Markdown and the
CLI's rendered formats to this RFC (REQ-CLI-001 points its `export`
here). This RFC adds those exports and reuses RFC-0001's definitions
instead of restating them.

It builds on D7141-008 and D7141-047 (no rendered output stored), D7141-011
(manifest in exports, offline re-verification), D7141-024 and D7141-061
(no network but updates), D7141-038 (claims), D7141-043 (secrets reported,
never removed), D7141-058 (one TypeScript implementation, tested on three
OSes) and D7141-060 (WCAG 2.2 AA).

## Requirements

Terms:

- **Shown version**: for each transcript of a session, the version the
  session view shows (RFC-0001 REQ-UI-052), or the default one when no
  view is open or the CLI names none.
- **Session export**: the export (RFC-0002, "Manifest", scope export) of
  every record of a session's shown versions.
- **Export set**: everything one File > Export or one `viewsesh export`
  writes: K session exports in one export folder, plus an index when K is
  more than 1.
- **Stem**: a session's generated file stem (REQ-EXP-208).
- **Set anchor**: the custody log's head when the export set starts.
- **Content renderer**: the app's renderer of record content
  (D7141-072), which RFC-0001 specifies ("Content rendering"); its parser
  and syntax tree, and the text renderer's transformations, are in
  `packages/core`, so the app and the CLI share them.

### Choosing an export

IDs REQ-EXP-200 to 299 ([ranges](README.md#requirement-id-ranges)).

| ID | Requirement (EARS) |
| ---- | -------------------- |
| REQ-EXP-200 | When a user chooses File > Export, by menu or keyboard shortcut, with one or more sessions selected in the library view or a session open, the app shall open the export dialog for those sessions; while none is selected or open, the menu item shall be disabled. [example] |
| REQ-EXP-201 | The library view shall let the user select several sessions with the pointer (Shift and the platform's toggle modifier) and with the keyboard (Shift with the arrow keys, and select all), and shall show how many are selected. [example] |
| REQ-EXP-202 | The export dialog shall offer the formats HTML, Markdown and JSON, a destination folder chosen in the OS folder dialog, and for Markdown the option "include full records", off by default; every control shall be reachable and operable by keyboard. [example] |
| REQ-EXP-203 | When an export of one session completes, the destination shall hold one new folder, the export folder (Design, "Layout"); when an export of several sessions completes, it shall hold one new zip file holding that folder, and no folder. [example] |
| REQ-EXP-204 | The export folder shall be named `viewsesh-export-<stamp>`, the stamp being the export time in UTC as `YYYYMMDDTHHMMSSZ`, with `-<n>` appended for the smallest n from 2 to 99 for which the folder name, the zip name `<folder>.zip` and their `.partial` names are all new in the destination; if none is new, then the export shall fail and write nothing. [example] |

### What an export holds

| ID | Requirement (EARS) |
| ---- | -------------------- |
| REQ-EXP-205 | A session export shall hold every transcript of the session in the order of Design, "Transcript order", and for each its shown version with every record in source order, unparsed records included (RFC-0001 REQ-UI-002 and 075). [property] |
| REQ-EXP-206 | Each session export shall be one RFC-0002 export, with its own export manifest whose anchor is the set anchor, and one `export` custody entry that names the SHA-256 of each of its files (RFC-0001 REQ-EXP-021). [example] |
| REQ-EXP-207 | Each session export shall write a data file, `<stem>.json` in the form of Design, "JSON data file", holding the data of RFC-0002 REQ-PRV-030, and a custody sidecar `data/<stem>.custody.json`; for HTML and Markdown the data file is `data/<stem>.json`, and for JSON it is the session file itself. [example] |
| REQ-EXP-208 | The sessions of an export set shall be numbered k = 1 to K in order of their earliest parsed instant, sessions with none last, ties broken by session content root in byte order; a session's stem shall be k zero-padded to the greater of 4 and the number of digits of K, then `-`, its harness name, `-` and the lookup prefix of its session content root at export time, the root of its newest parses (RFC-0002 REQ-PRV-043). [property] |
| REQ-EXP-209 | When an export of several sessions completes, the export folder shall hold an index (`index.html`, `index.md` or `index.json`, in the export's format) listing each session in order with its session file, harness, native session ID, transcript and record counts, time range (derived), session content root, export content root and its `export` entry's seq. [example] |
| REQ-EXP-210 | When an export of several sessions completes, viewsesh shall write an `export-batch` custody entry (Design, "Custody") naming each session export's `export` entry by seq and entry hash, the index's SHA-256, and the zip file's name, SHA-256 and size; the app and the CLI shall show the zip's SHA-256. [example] |
| REQ-EXP-211 | No export shall store rendered output in the library; an export's only library writes shall be its custody entries (D7141-008, D7141-047). [example] |
| REQ-EXP-226 | Each custody sidecar shall hold its session's `export` entry and the seq, entry hash and prev hash of every earlier entry of its export set, so that its entry chains to the set anchor; each Markdown and HTML session file shall label that anchor "log seq N (before this export set)" and print its own entry's seq. [example] |

### Formats

| ID | Requirement (EARS) |
| ---- | -------------------- |
| REQ-EXP-212 | A Markdown session file shall be UTF-8 without a byte-order mark, with LF line endings, laid out as Design, "Markdown file": front matter, one H1 for the session, one H2 per transcript, one H3 per record in source order with its provenance list and content, then a closing H2 "About this export". [example] |
| REQ-EXP-213 | For each record, the Markdown file shall show the content the content renderer shows for it, serialized by Design, "Message content" inside a block quote, followed by a REQ-UI-006 marker stating the bytes and lines of the record outside the byte ranges of the values the renderer read; for a record the renderer shows no content for, and for every record when "include full records" is on, it shall also show the record bytes rendered whole in a fenced block. [property] |
| REQ-EXP-214 | Each record's provenance list in a Markdown file shall show its locator, record hash (64 hex), kind and role, time as of REQ-EXP-218, model, and the class marks and markers the session view shows for it (RFC-0001 REQ-UI-019 to 021, 040, 041, 053, 078, 081 to 084 and 113). [example] |
| REQ-EXP-215 | Every Markdown and HTML session file shall carry, in its front matter or static footer, the fields of RFC-0001 REQ-EXP-003 except page numbers, with "session k of K" in place of "file k of K", the anchor and seq of REQ-EXP-226, "version k of n" for each transcript's shown version, the name and SHA-256 of its data file, and the REQ-PRV-027 statement. [example] |
| REQ-EXP-216 | An HTML session file shall be an RFC-0001 HTML export (REQ-EXP-005 to 009, 014, 017 and 025) of every record of the session export, its viewer showing record content through the content renderer in the formatted form, which its manifest names; a session export takes no view's raw toggle (REQ-UI-060), so the app and the CLI write the same form (REQ-EXP-220). [example] |
| REQ-EXP-217 | A JSON data file shall carry every byte of every exported record (RFC-0001 REQ-EXP-012), as a JSON string when the bytes are valid UTF-8 and as base64 otherwise, so that decoding gives the record bytes exactly. [property] |
| REQ-EXP-218 | Session files shall show each record's time as written with its precision, time source and zone source, and its parsed instant in the export zone (in the app the display zone of REQ-UI-043; in the CLI `--zone`, default UTC), and shall name that zone and the tzdata and ICU versions used. [example] |
| REQ-EXP-219 | Every value in a session or index file shall be a field, computed or derived value as RFC-0001 REQ-UI-008 defines them, each derived value labelled with its method, and the wording shall meet REQ-UI-029 and 104 (D7141-038). [example] |

### Determinism, command line and verification

| ID | Requirement (EARS) |
| ---- | -------------------- |
| REQ-EXP-220 | An export shall write byte-identical session, data and index files, whether the app or the CLI writes it, for the same library rows and custody head, sessions, shown versions, format, options, zone, export time, build identity, and tzdata and ICU versions; its custody entries shall be equal in every key except `runtime` and the hashes that depend on it. [property] |
| REQ-EXP-221 | The CLI shall provide `viewsesh export --format html\|markdown\|json --session <selector> [--session <selector> ...] [--shown-version <identity>=<key prefix> ...] --out <folder> [--full-records] [--zone <IANA zone>]`, a selector being one of RFC-0002, "Adapter upgrades" (`<harness>:<native session ID>`, a lookup prefix of a current session content root, or a session content root that a reparse outcome entry records as before it), and write what REQ-EXP-203 to 219 and 226 require; if a selector or version key matches nothing or several, a selector is repeated, or `--out` is not an existing folder, then it shall exit 2 and write nothing. [example] |
| REQ-EXP-222 | `viewsesh export` shall exit 0 once the export is written and print as JSON lines (REQ-CLI-003) the output path, each file's name and SHA-256, each custody entry's seq and entry hash, and for several sessions the zip's SHA-256; otherwise it shall exit as RFC-0001 REQ-CLI-004 and 014 to 021 order, among them 3 when the library cannot be opened, 5 or 6 when its schema version differs, 4 when the writer lock is busy, and 1 when the export fails after it starts. [example] |
| REQ-EXP-223 | `viewsesh verify` on an export folder, or on one `<stem>.json` data file with its sidecar, shall verify each session's data as RFC-0002 REQ-PRV-030 requires, check each file against the SHA-256 its sidecar lists and each sidecar's chain from the set anchor to its entry, check that the sessions present are exactly k = 1 to K under one K, check every index value against the data files and sidecars, and report each mismatch by file name. [example] |
| REQ-EXP-224 | `viewsesh verify` shall re-render each Markdown session file from its data file by the method and renderer version its front matter names, and report the first differing byte offset; if it does not implement that method or renderer version, or its tzdata or ICU version differs from the file's, then it shall report "not checked: `<reason>`" for that file. [example] |
| REQ-EXP-225 | The app shall run an export outside the main and renderer processes, show its progress by session and record, and let the user cancel it until its custody entries commit; a cancelled export is a failed export (REQ-SEC-258). [example] |

### Security

IDs REQ-SEC-250 to 299 ([ranges](README.md#requirement-id-ranges)).

| ID | Requirement (EARS) |
| ---- | -------------------- |
| REQ-SEC-250 | Every folder, file and zip entry name an export writes shall be built only from the fixed names of Design, "Layout", stems, the stamp and the suffix of REQ-EXP-204, never from a stored path or a record value (RFC-0002 REQ-SEC-093); each path component shall match `^[A-Za-z0-9][A-Za-z0-9.-]{0,99}$`, and no two names in an export set shall differ only in case. [property] |
| REQ-SEC-251 | Every zip entry shall be a regular file whose ASCII name has the export folder's final name as its first component and no empty, `.` or `..` component, no leading `/`, no `\` and no `:`; the zip shall hold no directory, link or device entry, no comment, and no extra field other than Zip64. [property] |
| REQ-SEC-252 | Outside a record's block quote (REQ-SEC-264), a Markdown file shall show a value that is not viewsesh's own fixed text (record bytes, kinds, field paths, identities, native IDs, natural keys, times as written, models) only in a fenced code block whose backtick fence is at least 3 long and longer than any backtick run in the block, or in a code span in a heading or list item, padded with one U+0020 on each side, whose delimiter is longer than any backtick run in the value and in which U+000A shows as a marker; an empty or all-space value shall show as a marker; no such value shall go in a table. [property] |
| REQ-SEC-264 | Inside a record's block quote, the Markdown writer shall emit only the elements Design, "Message content" lists, writing any other element of the renderer's tree as escaped text; prefix every line with `>` and follow the quote with a blank line; backslash-escape every ASCII punctuation character of text; write inline HTML as a code span and block HTML as a fenced block, as the renderer shows them (RFC-0001, "Content rendering"); write each link, image or autolink as its text followed by its target in a code span; put in a code span every substring that the GFM autolink extension or linkify-it in its fuzzy modes would link; demote headings to levels 4 to 6; and put code, HTML, command output and tool-call arguments in fenced blocks as REQ-SEC-252 requires, with an info string only from the closed language list of `markdown-export-v1`, else `text`. [property] |
| REQ-SEC-253 | The Markdown front matter shall hold only computed values, each written as a JSON number, boolean or string whose characters all match `[A-Za-z0-9 ._:/()+-]`. [property] |
| REQ-SEC-254 | Markdown and HTML session files shall show the markers of RFC-0001 REQ-UI-026, 027 and 051 after every decoding step the content renderer applies (JSON unescaping, backslash escapes); a character reference, which the renderer never decodes (RFC-0001, "Content rendering"), shall show as written, and no Markdown viewer shall decode it either (in text its `&` is backslash-escaped, REQ-SEC-264; code spans and fences decode no reference); every Markdown file shall be valid UTF-8 and hold no code point that REQ-UI-026 lists. [property] |
| REQ-SEC-255 | Every JSON file an export writes shall escape `<`, `>`, `&`, U+2028, U+2029 and every code point REQ-UI-026 lists as `\uXXXX` (RFC-0001 REQ-EXP-006, REQ-CLI-023). [property] |
| REQ-SEC-256 | `index.html` shall be static escaped text with no script, carry the CSP of RFC-0001 REQ-EXP-007 without its `script-src` source, and link only to the session files by their names. [example] |
| REQ-SEC-257 | Superseded by REQ-SEC-265 (v1.8). An export shall write only inside the destination the user chose (in the app a dialog token, RFC-0001 REQ-SEC-024; in the CLI `--out`): it shall create its folder or zip file exclusively, create each file exclusively inside the folder it created, overwrite nothing, and give everything it writes owner-only permissions (the modes of RFC-0002 REQ-SEC-061); if the destination's file system cannot hold them, then it shall say so, record it in each `export` entry, and continue. [example] |
| REQ-SEC-265 | An export shall write only inside the destination the user chose (in the app a dialog token, RFC-0001 REQ-SEC-024; in the CLI `--out`): it shall create its folder or zip file exclusively, create each file exclusively inside the folder it created, and overwrite nothing; on macOS and Linux it shall give everything it writes owner-only permissions (the modes of RFC-0002 REQ-SEC-061), and on Windows everything it writes shall keep the ACL it inherits from the destination (RFC-0002 REQ-SEC-094, D7141-135); if the destination's file system cannot hold the macOS and Linux modes, then it shall say so, record it in each `export` entry, and continue. [example] |
| REQ-SEC-258 | An export shall write under names ending in `.partial` and rename them to their final names only after its custody entries commit; if it fails or is cancelled before that commit, then it shall write no custody entry, delete its `.partial` files, leave nothing under a final name, report any path it could not delete, and write a product log line naming the failure without content (RFC-0001 REQ-SEC-020, 048 and 049); if a rename, or the removal of the folder it zipped, fails after the commit, then it shall report the `.partial` path. [example] |
| REQ-SEC-259 | An export shall append all its custody entries in one transaction, with `utc` the export time; if the custody log's head differs from the set anchor when a session starts or when the transaction begins, then the export shall fail (REQ-SEC-258). [example] |
| REQ-SEC-260 | Writing an export shall stream, with peak memory under 512 MiB whatever the size of any session or record (RFC-0002 REQ-SEC-066), and the zip shall carry Zip64 records wherever a size, offset or count reaches its APPNOTE field limit. [example] |
| REQ-SEC-261 | Before an export starts, the export dialog, and the CLI on standard error, shall show the counts of secret-like strings in the exported records' bytes, counted at export time with the REQ-PRV-012 patterns and naming the pattern-list version, never a value, and state that the export carries the host, OS user, chosen root, custodian and source paths of each acquisition; neither shall block the export (D7141-043). [example] |
| REQ-SEC-262 | The renderer shall send an export request only as a session selection, format, options and a single-use destination token (RFC-0001 REQ-SEC-024); it shall never send a path or a file name. [example] |
| REQ-SEC-263 | `viewsesh verify` shall treat an export folder as hostile: it shall accept from the folder's listing only names that match the fixed names and stem grammar of Design, "Layout"; open each with the checks of RFC-0002 REQ-SEC-063 and 072; parse its JSON by streaming into null-prototype objects (REQ-SEC-058), within REQ-SEC-055's limits applied to each array element and to every value except `bytes`, which it decodes and hashes by streaming in bounded memory (REQ-SEC-066); and never use a value read from the export as a path. [property] |

## Design

### Relation to other RFCs

- **RFC-0001** keeps the range exports of the session view. A session
  export reuses its HTML export (REQ-EXP-005 to 009 and 017), footer
  fields (REQ-EXP-003), custody entry (REQ-EXP-021) and JSON escapes
  (REQ-EXP-006, REQ-CLI-023), and the content renderer and code-block
  layout of D7141-072 (REQ-UI-007, 057 to 061, 091 to 101 and 119). Since its
  v1.8, RFC-0001 allows what session exports add: the sidecar sits in
  `data/` and carries the set's chain (REQ-EXP-023), and the CLI writes
  HTML and Markdown to a folder outside the library (REQ-CLI-001,
  REQ-SEC-021). `viewsesh export` also takes REQ-CLI-009's `--wait` and
  REQ-CLI-010's `--migrate`.
- **RFC-0002** defines the export manifest, the data an export carries
  (REQ-PRV-030) and the custody chain. Since its v1.7 it holds what this
  RFC needs: the set anchor ("Manifest"), the `export-batch` event and the
  keys of the `export` event ("Custody chain"); since its v1.14,
  REQ-SEC-094, the inherited ACL that REQ-SEC-265 keeps on Windows.
- **RFC-0006** (v0.2) keeps productions and page checks.

### v0.1 release gates and v0.2 design choices

This section separates v0.1 release-blocking obligations from v0.2 design
choices so implementation and evidence stay scoped cleanly:

- **v0.1 release gates:** Whole-session exports in HTML, Markdown and JSON
  (REQ-EXP-200 to 226), single-session folder and multi-session zip output
  (REQ-EXP-203, 204), byte-identical session, data and index files across the
  app, Node CLI and packaged `--cli` (REQ-EXP-220), shared content rendering
  (`#262`, D7141-072), streaming peak memory under 512 MiB with bounded
  selected-session reads avoiding whole-library scans (REQ-SEC-260, `#247`),
  atomic `.partial` staging and single-transaction custody commits
  (REQ-SEC-258, 259), platform-specific permissions (REQ-SEC-265), structured
  CLI JSON lines, logging and diagnostics (REQ-EXP-222, `#249`, `#250`), and
  offline verification of extracted export folders and handover evidence
  (REQ-EXP-223, 224, `#380`, `#204`, `#205`).
- **v0.2 design choices (outside v0.1 release gates):** Direct verification of
  `.zip` files without extraction inside RFC-0006 REQ-SEC-200 limits (v0.1
  compares the zip SHA-256 with `export-batch` and verifies the extracted
  folder); whole-session PDF and PNG from `File > Export` (v0.1 keeps range
  PDF/PNG in RFC-0001); all-versions session export (v0.1 exports shown
  versions only and prints `version k of n`); Bates-numbered productions, load
  files and `page-text-v1` page checks ([RFC-0006](0006-exports-and-bates-numbering.md),
  `#361`); non-destructive `REDACTED` and privilege overlays in exports
  (`#363`, D7141-013); and offline-first RFC 3161 `.tsr` timestamp sidecars
  (`#362`, [RFC-0002](0002-data-model-provenance-dedup.md#trusted-timestamp-interface-v02)).

### User path and recovery case

- **User path — Multi-session zip export and offline `viewsesh verify`.**
  - *Platform and version:* macOS (Apple silicon), Windows 11 and Ubuntu 26.04
    and 24.04 LTS; v0.1.
  - *Flow:* The user selects multiple sessions in the library view
    (REQ-EXP-201), chooses `File > Export` (REQ-EXP-200), selects HTML,
    Markdown or JSON and a destination folder (REQ-EXP-202), reviews the
    non-blocking secret-count and custody-data notice (REQ-SEC-261) and starts
    the utility-process export (REQ-EXP-225, REQ-SEC-262) — or runs
    `viewsesh export --format ... --session ... --out ...` (REQ-EXP-221).
    viewsesh streams each data file, session file and custody sidecar into
    `viewsesh-export-<stamp>.partial/` using bounded selected-session reads
    (`#247`, REQ-SEC-260), writes `index.*`, builds the zip with Zip64 where
    needed (REQ-SEC-251), commits all `export` entries and the `export-batch`
    entry in one transaction (REQ-SEC-259), renames the `.partial` zip to its
    final name, removes the staging folder and outputs the zip SHA-256
    (REQ-EXP-210, 222). On an offline host with no library, the recipient
    extracts the zip and runs `viewsesh verify` on the folder: every data file,
    sidecar hash, set chain, index row and Markdown re-render verifies
    (REQ-EXP-223, 224, REQ-SEC-263).
  - *Requirement IDs and test layer:* REQ-EXP-200 to 226 and REQ-SEC-250 to
    256, 258 to 265; core/CLI unit and property tests, Python `zipfile` and
    `json` oracles, Playwright HTML checks and cross-OS E2E
    ([Test plan](#test-plan)).
  - *Remaining owner:* `#380` (with `#204`, `#205`, `#247`, `#249`, `#250` and
    `#262`).
- **Recovery case — Interrupted `.partial` export or mid-export ingest
  custody-head advance.**
  - *Platform and version:* macOS (Apple silicon), Windows 11 and Ubuntu 26.04
    and 24.04 LTS; v0.1.
  - *Flow and recovery:* When an export is cancelled (REQ-EXP-225), encounters
    a write fault or sees the custody log head move past the set anchor during
    a concurrent ingest (REQ-SEC-259) before custody commits, viewsesh appends
    zero custody entries, deletes `.partial` files, leaves zero final names,
    writes a content-free diagnostic log line (`#249`, `#250`) and exits `1` in
    the CLI (REQ-EXP-222, REQ-SEC-258); any `.partial` path it cannot delete is
    reported explicitly. If a rename or staging-folder removal fails after the
    custody commit, viewsesh reports the `.partial` path so the user can
    inspect or finish cleanup while keeping the committed custody record
    (REQ-SEC-258). To recover, let the concurrent ingest complete or resolve
    destination space and permissions, remove any reported leftover `.partial`
    path and re-run the export under a fresh set anchor and timestamp
    (REQ-EXP-204).
  - *Requirement IDs and test layer:* REQ-EXP-204, 222, 225, REQ-SEC-258 and
    259; step-by-step fault-injection, concurrent-ingest and CLI exit-code
    tests ([Test plan](#test-plan)).
  - *Remaining owner:* `#380` (with `#249` and `#250` for CLI log and
    diagnostic coverage).

### Flow

1. The renderer sends the selection, format, options and a destination
   token (REQ-SEC-262); the main process passes them to the utility
   process, which writes the export (REQ-EXP-225).
2. viewsesh fixes the export time and reads the set anchor. It numbers the
   sessions (REQ-EXP-208) and computes each session export's manifest
   against the set anchor.
3. It creates the export folder exclusively, under its `.partial` name.
   For each session in order, after checking the head is still the set
   anchor, it writes the data file, then the session file (which names the
   data file's hash), then the `export` entry, chained after the set's
   earlier entries, and the sidecar. Then it writes the index. For several
   sessions it writes the zip from the folder, entries named under the
   folder's final name, and hashes it.
4. In one transaction, under the writer lock (RFC-0002, "One writer"), it
   checks that the head is still the set anchor, then appends the K
   `export` entries and, for several sessions, the `export-batch` entry
   (REQ-SEC-259).
5. It renames the `.partial` folder or zip to its final name and, for
   several sessions, removes the folder it zipped.

The set anchor is the head before every entry of the set, and RFC-0002
makes it the anchor of each session export of the set ("Manifest"). For
session k > 1 the set's earlier entries lie between the set anchor and its
own entry, and the sidecar carries them (REQ-EXP-226). Sharing the anchor
keeps each data file independent of the set's own entries, whose `runtime`
differs between the app and the CLI (REQ-EXP-220).

A reparse that changes a session's content root (RFC-0002, "Adapter
upgrades") changes the stem of a later export of that session, since the
stem names the root of its newest parses (REQ-EXP-208). An earlier
export keeps its stem and verifies as it was written, and a selector
holding the earlier root still selects the session (REQ-EXP-221); the
reparse outcome entry names both roots.

Exclusive creation is `O_EXCL`, which Node offers on every OS; Node has no
`O_NOFOLLOW` on Windows ([Node `fs` docs](https://nodejs.org/api/fs.html),
"File open constants"). Files are created only inside a folder viewsesh
has just created. On macOS and Linux that folder is owner-only, so no link
can be waiting there except one planted by a process of the same user,
which RFC-0004 puts out of scope; on Windows it keeps the ACL it inherits
from the destination (REQ-SEC-265), so another user who may write there
can plant a name in it. `O_EXCL` still fails on any name that exists,
link or not, so the export stops on that file and writes through
nothing (REQ-SEC-258).

### Transcript order

A session's transcripts follow its derived parent links (subagent, fork;
RFC-0003 REQ-ING-014), depth first. Transcripts with no parent link to a
transcript of the session come first, in identity byte order. Under each
transcript come its children, in order of the seq of the record that
spawned them, then in identity byte order. A transcript with several
parent links sits under the first parent, in identity byte order, whose
shown version holds the record that spawned it. The transcripts this walk
does not reach come last, in identity byte order: among them those with
no spawning record in any parent's shown version, those whose chosen
parents form a cycle, and their descendants. RFC-0001 REQ-UI-077 orders
the session view's transcripts the same way.

### Layout

```text
viewsesh-export-20261209T021000Z/      export folder; zipped when K > 1
  index.md                             K > 1 only (index.html, index.json)
  0001-claude-code-3f9a1c2b7d4e.md     one session file per session
  0002-cursor-cli-9b0e44a1c3d2.md
  data/
    0001-claude-code-3f9a1c2b7d4e.json           data file
    0001-claude-code-3f9a1c2b7d4e.custody.json   custody sidecar
    0002-cursor-cli-9b0e44a1c3d2.json
    0002-cursor-cli-9b0e44a1c3d2.custody.json
```

- The extension is `.md`, `.html` or `.json` by format. For JSON the
  session file is the data file, so `data/` holds only custody sidecars.
- Harness names are adapter names (RFC-0003, "Adapters"), lowercase ASCII.
  The lookup prefix is the first 12 hex characters of the session content
  root (RFC-0001, "Terms").
- Session titles and native IDs never reach a name (REQ-SEC-250); the
  index and each file's H1 show them, escaped.
- The Markdown files sit together in one directory, as D7141-068 asks;
  `data/` keeps the machine files out of it. One session also gives that
  directory, never a lone `.md` file, so the file travels with what
  verifies it.
- The sidecar is `{"entry": <the export entry>, "set_chain": [{"seq",
  "entry_hash", "prev_hash"}]}`, the chain listing the set's earlier
  entries in order.

### Markdown file

One method, `markdown-export-v1`, turns a session's data file into its
Markdown file. The [methodology](../docs/methodology.md) documents it,
with its closed language list ("Markdown export", D7141-018), and verify
re-runs it (REQ-EXP-224). A synthetic example:

````markdown
---
format: "viewsesh-markdown-export"
method: "markdown-export-v1"
renderer: "1"
session: "1 of 2"
harness: "claude-code"
session_content_root: "(64 hex)"
export_content_root: "(64 hex)"
custody_anchor: "log seq 41 (before this export set)"
export_entry_seq: 42
data_file: "data/0001-claude-code-3f9a1c2b7d4e.json"
data_file_sha256: "(64 hex)"
viewsesh: "0.1.0 (64 hex build hash)"
exported: "2026-12-09T02:10:00.000Z"
zone: "UTC"
tzdata: "2026a"
icu: "77.1"
full_records: false
---

# Session 1 of 2: claude-code ` 0b5e7c1a-synthetic `

## Transcript 1 of 1: ` claude-code:0b5e7c1a-synthetic:main `

Version 1 of 1; 1 record.

### 1. user · ` user `

- locator: line 1, offset 0
- record hash: ` <64 hex> `
- time as written: ` 2026-12-01T10:00:00.000Z ` (ms, zone written,
  recorded); 2026-12-01 10:00:00.000 UTC

> Print the numbers 1 to 3 with **Python**\.
>
> ```python
> for n in range(1, 4):
>     print(n)
> ```

[not shown: 402 bytes, 1 line of this record; full bytes in the data file]

## About this export

Fields of RFC-0001 REQ-EXP-003, then the REQ-PRV-027 statement.
````

- Front matter keys are fixed, and each value is computed by viewsesh
  (REQ-SEC-253). A renderer without front-matter support shows it as a
  thematic break and plain text; its character set holds nothing that
  CommonMark turns into markup there. Writer-asserted values such as the
  native session ID appear only in the body, in code spans.
- Fences and code spans follow
  [CommonMark 0.31.2](https://spec.commonmark.org/0.31.2/). A closing
  fence must be at least as long as the opening one, so a fence longer than
  any backtick run in its block cannot be closed from inside it. A code
  span ends at a backtick string of equal length; the padding space keeps a
  value that starts or ends with a backtick from joining the delimiter, and
  CommonMark strips one space from each side, so the shown value is exact.
  A code span cannot hold a line break safely, because block structure is
  parsed first and the next line could start a heading; so U+000A is a
  marker there. GFM tables split cells at pipes even inside code spans
  ([GFM 0.29](https://github.github.com/gfm/)), so no transcript value goes
  in a viewsesh table.

### Message content

D7141-072 gives one content renderer for the app and every export. One
implementation in `packages/core` parses a record's message content into a
tree of the renderer's allow-listed elements and lays out tool calls and
command output. The app and the HTML viewer draw that tree as DOM; the
Markdown writer serializes it. RFC-0001 specifies the renderer and its
allow-list ("Content rendering", REQ-UI-007, 057 to 061, 091 to 101 and 119);
this RFC fixes what the Markdown writer emits from it (REQ-SEC-264). Each
row below maps an element of that allow-list or of the renderer's
tool-call and command layout:

| Tree element | Markdown written |
| -------------- | ------------------ |
| Paragraph, emphasis, strong, strikethrough, hard break | viewsesh's own syntax around escaped text |
| Bullet and ordered list, task item | a bullet list (`-`); an ordered item begins with its number and a task item with its box, as written and escaped (`3\.`, `\[x\]`), since viewers renumber ordered lists and draw task boxes |
| Block quote, thematic break | viewsesh's own syntax |
| Table | GFM table, escaped cell text; a pipe in a cell is backslash-escaped, inside code spans too |
| Heading | demoted by three levels and capped at 6, so content cannot imitate the file's H1 to H3 |
| Inline code | a padded code span (REQ-SEC-252) |
| Code block, block HTML, command output, tool-call arguments | a fenced block (REQ-SEC-252) keeping indentation and column alignment as the renderer lays them out |
| Inline HTML | a padded code span of its source, matching the renderer's inline code, so `<img>` shows and loads nothing |
| Link, image, autolink | its text (for an image, `image:` and its alt text), then its target in a code span; no link or image syntax |
| Any other element | its text, escaped |

- Text: every ASCII punctuation character is backslash-escaped, so no text
  becomes markup. Each substring that the GFM autolink extension or
  linkify-it in its fuzzy modes would link (a scheme, `www.`, an e-mail
  address, an IP address, a host name with a known top-level domain) goes
  in a code span, which no linkifier enters. The writer finds them with
  linkify-it as a product dependency, after its tool evaluation, or with
  an in-repo detector over linkify-it's top-level-domain list, proven
  against linkify-it in the tests.
- Info strings: only names on the closed language list of
  `markdown-export-v1`, which the methodology fixes (programming, markup,
  data and shell languages), since v0.1 has no syntax highlighter to take
  one from (D7141-091; RFC-0001, "Content rendering"). Diagram, map and
  maths languages, whose blocks some viewers render by loading resources
  or making links, are never on it; another name is written as an escaped
  label above a `text` fence.
- Tabs in quoted fenced lines are expanded to spaces at the renderer's tab
  stops, because a `>` marker consumes part of a leading tab. Terminal
  escape sequences appear as the raw form shows them (RFC-0001
  REQ-UI-060), each ESC a marker; a fenced block carries no colour.
- The whole content sits in a block quote, every line prefixed with `>`
  and a blank line after it, so it is set apart from viewsesh's headings
  and provenance lists, and no content line can end the quote or run into
  the marker below it.
- The renderer version in the front matter and the data file changes with
  the renderer's code, its Markdown parser's version, any width table it
  uses for alignment, linkify-it's top-level-domain list and the closed
  language list, so verify re-renders only with the same renderer
  (REQ-EXP-224).
- The marker below the quote counts the record bytes outside the byte
  ranges of the values the renderer read (REQ-EXP-213), so shown plus
  hidden still equals the record (RFC-0001 REQ-UI-006).

In the viewers the tests cover (CommonMark, GFM, and markdown-it with
linkify-it), the file shows the conversation formatted, while nothing in
it runs, loads or links. The full record bytes stay in the data file, and
"include full records" prints them too.

### JSON data file

One JSON document per session, written in this key order, with a line
break after each top-level member and after each element of every array,
so it streams and greps line by line:

```json
{"format": "viewsesh-session-export", "v": 1,
 "statement": "<REQ-PRV-027 text>",
 "producer": {"version": "0.1.0", "build_hash": "<64 hex>",
              "exported": "2026-12-09T02:10:00.000Z", "zone": "UTC",
              "tzdata": "2026a", "icu": "77.1", "renderer": "1",
              "format": "markdown", "full_records": false},
 "session": {"k": 1, "of": 2, "harness": "claude-code",
             "native_id": {"hex": "<hex>", "text": "<escaped>"},
             "content_root": "<64 hex>"},
 "shown_versions": [{"transcript": "<identity>", "key": {"file": "<hash>"},
                     "k": 1, "n": 1}],
 "manifest": {"v": 1, "scope": "export", "content": {}, "custody": {}},
 "content_root": "<64 hex>", "custody_root": "<64 hex>",
 "rows": [{"v": 1}],
 "custody_entries": [{"seq": 1}],
 "records": [{"row": "<row hash>", "record": "<64 hex>",
              "bytes": {"utf8": "<string>"}}]}
```

- `manifest` is RFC-0002's export manifest with the set anchor; `rows`
  holds the row forms it lists, in its order; `custody_entries` holds what
  RFC-0002, "Custody chain", requires an export to carry.
- `bytes` is `{"utf8": ...}` when the record bytes are valid UTF-8, else
  `{"base64": ...}` (REQ-EXP-217). `native_id.text` appears only when the
  ID is valid UTF-8.
- An HTML session file's data blocks hold the same records; the data file
  beside it is what verify reads in v0.1.

### Custody

RFC-0002's "Custody chain" table holds the outputs of the `export` entry
and of the `export-batch` entry (REQ-EXP-210), and its REQ-PRV-020 lists
both events. In a session export's `export` entry, pages are null (HTML,
Markdown and JSON have none) and `permissions` comes from REQ-SEC-265.

The `export-batch` entry cannot travel inside the zip it describes, since
it holds the zip's hash; the app and the CLI show that hash (REQ-EXP-210),
and `viewsesh verify` of the library checks the entry.

### Zip file

- DEFLATE through `node:zlib` at one fixed level, CRC-32 by `zlib.crc32`
  (added in Node 22.2.0 and 20.15.0,
  [Node `zlib` docs](https://nodejs.org/api/zlib.html), so the CLI's
  Node floor of RFC-0001 REQ-CLI-006 has it). The writer is chosen under
  Unresolved questions.
- Entries in name byte order; ASCII names, so the UTF-8 flag (bit 11) is
  clear; "version made by" 3 (UNIX), with mode 0600 in the high 16 bits of
  the external attributes, the convention CPython and Info-ZIP follow.
- DOS date and time are the stamp's UTC wall time. They carry no zone, and
  readers such as Python's `zipfile` take them as local time; the stamp in
  the folder name says UTC.
- Zip64 records where APPNOTE 6.3.10 requires them (sizes and offsets at
  0xFFFFFFFF, entry counts at 0xFFFF), with the thresholds injectable in
  test builds.
- Zip bytes are the same for the same zlib build and runtime, since each
  custody sidecar inside holds its entry's `runtime`; otherwise only the
  session, data and index files inside are guaranteed identical
  (REQ-EXP-220). Integrity rests on the files' hashes in their custody
  entries.

## Alternatives

- One directory per session, as the sample tool writes: rejected by the
  commander (D7141-068).
- Message text fenced as plain text (this RFC's v1.0): replaced by
  D7141-072, which formats it with the app's renderer.
- Message Markdown copied verbatim: rejected; content could forge headings
  and provenance lines, and load images or run raw HTML in other people's
  Markdown viewers. The writer serializes the renderer's tree instead.
- One file holding every session: rejected; D7141-068 asks for one file
  per session.
- One export (one manifest, one entry) for the whole set: rejected; a
  session file handed on could not be verified without the rest.
- Each session anchored at the entry before its own: rejected; data files
  would then hold hashes that depend on the writing runtime, and the app
  and the CLI would differ (REQ-EXP-220).
- Data and custody files beside each session file: rejected; they would
  triple the files in the directory meant for Markdown files.
- File names from titles, native IDs or source paths: rejected (RFC-0002
  REQ-SEC-093).
- A zip for one session: rejected; the commander asked for a zip when
  several are selected.
- Stored (uncompressed) zip entries, so that zip bytes do not depend on
  the zlib build: rejected; JSON and base64 data compress well, the
  custody sidecars differ by runtime anyway, and the inner files carry the
  integrity.
- JSON Lines instead of JSON: rejected for v0.1; the commander named JSON,
  and one element per line streams nearly as well.

## Security and privacy

Exports leave viewsesh for other people's browsers, Markdown viewers,
front-matter parsers, JSON tools and unzip programs. Each format keeps
transcript text inert in its readers: the content renderer, escaped data
and a strict CSP in HTML (RFC-0001, D7141-072); escaped, quoted and fenced
Markdown (REQ-SEC-252 to 254, 264); escaped strings in JSON (REQ-SEC-255).
Names never come from stored values, and zip entries cannot point outside
their folder on extract (REQ-SEC-250, 251). An export writes only in the
folder the user chose, never overwrites, and leaves nothing behind on
failure (REQ-SEC-258, 259, 265).

An export copies sensitive data out of the owner-only library: the
transcript text with any secrets in it (D7141-043; redaction is v0.2,
D7141-013), and custody data naming hosts, OS users, roots, custodians and
paths (RFC-0002, "Security and privacy"). The dialog counts the secrets in
what will leave and says what the custody data names (REQ-SEC-261), and
files are written owner-only on macOS and Linux where the file system
allows, and under the destination's inherited ACL on Windows (REQ-SEC-265).
Exports make no network request; the HTML loads nothing remote, and neither
does the Markdown in the viewers the tests cover. `viewsesh verify` treats
an export from another party as hostile (REQ-SEC-263).

Since its v1.6, RFC-0004 maps these threats, as REQ-SEC-150 requires of
every RFC with a `REQ-SEC` range: a hostile name or zip entry writes
outside the destination (REQ-SEC-250, 251, 265); transcript text
deceives, loads or runs in a reader of an export (REQ-SEC-252 to 256,
264); an export discloses more than the user meant (REQ-SEC-261;
residual: secrets and personal data stay in exports until the v0.2
redaction overlays); a failed or concurrent export leaves a partial
export or a broken chain (REQ-SEC-258, 259); export memory
(REQ-SEC-260); the renderer names a file (REQ-SEC-262); a hostile export
attacks `verify` (REQ-SEC-263).

## Test plan

| Layer | Proves |
| ------- | -------- |
| E2E: the menu item is disabled with nothing selected; pointer and keyboard multi-selection show the count; every dialog control works by keyboard; the automated accessibility check of RFC-0011 REQ-UI-236 passes in light and dark themes | REQ-EXP-200 to 202 |
| E2E and CLI over a synthetic library of three sessions: one session gives one folder and three give one zip holding one folder; a pre-existing folder name, zip name or `.partial` name gives `-2`; with names up to `-99` taken the export fails and writes nothing | REQ-EXP-203, 204 |
| Property over generated sessions with subagents, several versions, unparsed lines, children spawned outside the shown version, siblings spawned by one record, transcripts with several parent links and cycles of parent links: a transcript with two parent links, only the later of which in identity order holds its spawning record, sits under that one; a session whose main transcript is absent has its subagents as roots; each transcript's shown version is exported whole, in source order and in "Transcript order"; stems and numbering follow the ordering rule | REQ-EXP-205, 208 |
| `viewsesh verify` with no library over a golden export of three sessions: each data file verifies as RFC-0002's golden export does; each sidecar's file hashes match and its chain runs from the set anchor to its entry; the index matches the data files; the `export-batch` entry in the library names the zip's hash | REQ-EXP-206, 207, 209, 210, 223, 226 |
| A scan of the library after an export: only custody entries were added, and no table holds rendered output | REQ-EXP-211 |
| Golden Markdown files per adapter fixture: front matter, one H1, one H2 per transcript, one H3 per record; quoted content with its hidden-size marker; full records when the option is on and for records with no content; provenance lists with class marks, inversion, mismatch and observation markers on tampered and damaged fixtures; the closing fields, anchor label, own seq and statement | REQ-EXP-212 to 215, 218, 226 |
| RFC-0001's HTML export tests (Playwright Chromium outside Electron) run over whole-session exports, the static footer and the content renderer's output included | REQ-EXP-215, 216 |
| Property: generated record bytes (invalid UTF-8, lone surrogates, every REQ-UI-026 code point) decode from the data file to the same bytes, and Python's `json` module, standard library only (D7141-058), reads every data file | REQ-EXP-217, REQ-SEC-255 |
| String-table test and the RFC-0001 `RenderValue` lint over the export writers | REQ-EXP-219 |
| The same export from the app (E2E, with the session view in raw form) and from the CLI under Node and in packaged `--cli` mode, with an injected clock and build identity, on three OSes: every session, data and index file is byte-identical, and the custody entries differ only in `runtime` and the hashes that follow from it; a non-UTC zone gives the same bytes under one tzdata and ICU | REQ-EXP-216, 220 |
| CLI tests on three OSes: usage, unknown and ambiguous selectors and version keys, a repeated selector and a missing `--out` exit 2 and write nothing; each selector form selects its session, a session content root from before a reparse included, which then exports under its current root and stem; `--shown-version` exports the named version; success prints the JSON lines; an unopenable library exits 3, a library that needs `--migrate` 5 and one that needs a newer viewsesh 6, a writer lock held by another process at the start, and one held from before the commit until the wait expires, each 4; an export that fails because the log's head moved (REQ-SEC-259) and an injected failure after the export starts each 1 | REQ-EXP-208, 221, 222 |
| Verify over tampered exports: one byte changed in a Markdown file gives its offset; a changed data file, a changed index value, a removed session with its index row, a sidecar whose chain skips an entry, and an unknown method, renderer version or tzdata are each reported | REQ-EXP-223, 224 |
| E2E: progress events per session and record; cancel mid-export leaves nothing; main-process lag sampled during a 100,000-record export and reported, held to RFC-0001 REQ-STO-002 only in the performance run on the reference machine (D7141-149) | REQ-EXP-225, REQ-SEC-258 |
| Property over generated sessions whose native IDs, titles, field values and source paths hold `/`, `\`, `..`, `:`, reserved Windows names, NUL and non-ASCII text: every name matches the pattern and no two differ only in case | REQ-SEC-250 |
| Python's `zipfile` (standard library) as oracle over generated exports: `testzip()` returns None, every entry is a regular file under the export folder with mode 0600, extraction into an empty folder creates nothing outside it; Zip64 with injected thresholds | REQ-SEC-251, 260 |
| Hostile Markdown fixtures in content and in every other transcript value: backtick runs of every length to 1,000, values that begin or end with backticks or spaces, empty and all-space values, fence lines of backticks and tildes, `#` and setext headings, `---`, `<script>`, `<img src>`, links, images, autolinks, bare URLs, reference definitions, HTML comments, entities, pipes in tables, emphasis characters, `>`, LF, leading tabs in code, bare domains, e-mail and IP addresses, and fences tagged `mermaid`, `geojson`, `topojson`, `stl`, `math`, `plantuml`, `dot` and `kroki`: the whole file, front matter included, parsed as plain CommonMark, as GFM and by markdown-it with linkify-it in its fuzzy modes, holds no HTML, link or image node, no heading above level 3 from content and no fence tagged with a language off the list; every value outside the quotes is code text equal to its source; code lines keep their indentation | REQ-SEC-252, 253, 264 |
| Property: Markdown files from generated bytes, and from content holding every REQ-UI-026 code point and decimal and hex character references to each of them, to U+0000, to a surrogate and to 0x110000 (`&#x110000;`), in text, code spans and fences, are valid UTF-8, hold no REQ-UI-026 code point, show every reference as written, which no viewer the tests cover decodes, and show every marker; for each record, the bytes the renderer read plus the marker's count equal the record bytes | REQ-SEC-254, REQ-EXP-213 |
| Playwright on `index.html`: no script element, the CSP asserted, every link resolves to a session file in the folder | REQ-SEC-256 |
| On three OSes: a read-only destination fails cleanly; a file or link planted with the folder's name is never written through; on macOS and Linux every written file and folder has owner-only permissions, and on a FAT32 volume the export says so, records `not supported` and completes; on Windows every written file and folder carries exactly the ACL inherited from the destination | REQ-SEC-265 |
| Fault injection at each step of Design, "Flow" (data write, zip write, commit, rename) and an undeletable `.partial` file: no final name and no custody entry on failure before the commit, the undeleted path reported and a log line written; after it, the `.partial` path reported for a failed rename and for a zipped folder that cannot be removed; an ingest that appends to the log mid-export makes it fail at the next session | REQ-SEC-258, 259 |
| Export of a session with a 1 GiB line and of the 100,000-record profile: the export process stays under 512 MiB | REQ-SEC-260 |
| Two sessions sharing a line with fake tokens, each exported alone: the dialog and the CLI's standard error count the tokens for each, with the pattern-list version and the custody-data notice, never a token; the export proceeds without input | REQ-SEC-261 |
| IPC contract test: the export channel rejects path strings and file names and accepts only a dialog token | REQ-SEC-262 |
| Verify over hostile export folders: names outside the stem grammar, deep nesting, huge strings, `__proto__` keys, index values with `..` and absolute paths, a data file replaced by a link, and a valid 100,000-record export with a 1 GiB record: limits hold, the valid export verifies, no prototype is polluted, no path outside the folder is opened | REQ-SEC-263 |

### Implementation and evidence status

Evidence separated per D2882-019 at revision `3a14a95d`:

- **Specification and acceptance:** Accepted at v1.5 (D7141-099) and
  consolidated at v1.11 with all active `REQ-EXP-200` to `226` and
  `REQ-SEC-250` to `265` IDs intact (`REQ-SEC-257` superseded by
  `REQ-SEC-265`).
- **Implementation and named tests:** PRs `#113` and `#120` added initial core
  and CLI export code and examples exercised by
  `packages/core/test/export.test.ts`,
  `packages/cli/test/cli-commands.test.ts`,
  `packages/cli/test/cli-logging.test.ts`,
  `packages/core/test/logging-events.test.ts` and
  `packages/core/test/render-perf.test.ts`.
- **Execution, proof and open gaps:** All five RFC-0009 features (`F-EXP-200`,
  `F-EXP-203`, `F-EXP-212`, `F-EXP-220`, `F-SEC-250`) remain `failing` in
  `docs/features.json`. Remaining proof and operational verification are
  tracked under `#380` (independent export/Markdown verification, cross-runtime
  byte-identical app/CLI/packaged proof, property tests, destination/permission
  checks and peak memory), `#247` (bounded selected-session reads), `#249`
  (CLI log output), `#250` (diagnostics), `#262` (shared content renderer) and
  `#204`/`#205` (desktop selection, export dialog, keyboard/accessibility,
  progress/cancel and cross-OS E2E).

## Unresolved questions

- Which zip writer? Suggested answer: a small in-repo writer over
  `node:zlib` (raw DEFLATE and `zlib.crc32`), proven against Python's
  `zipfile` as oracle. It adds no dependency, and the dependency gate
  prefers built-ins and in-repo helpers
  ([agentic development](../docs/engineering/agentic-development.md),
  section I). A zip library from npm would need a tool evaluation and
  RFC-0004 REQ-SEC-166's gate; choose one only if the writer grows past a
  few hundred lines.
- Export every version of a session, not only the shown ones? Suggested
  answer: not in v0.1; the data file lists the shown versions and each
  file names "version k of n", so the reader knows others exist. An "all
  versions" option in v0.2.
- Session titles (such as a harness's generated title) in the H1?
  Suggested answer: once RFC-0003 catalogs a title field, the H1 shows it
  in a code span; titles never reach a name.
- Verify a zip without extracting it? Suggested answer: v0.2, inside the
  limits of RFC-0006 REQ-SEC-200; in v0.1 the user compares the zip's
  SHA-256 with the `export-batch` entry and verifies the extracted folder.
- PDF and PNG in File > Export? Suggested answer: not in v0.1; a
  whole-session PDF reuses RFC-0001's export window in a later version.
- An HTML file of a 100,000-record session holds every record in base64
  and may be slow to open in a browser. Suggested answer: keep one file
  per session (RFC-0001 REQ-EXP-005); the export spike measures opening
  the REQ-UI-009 profile, and the dialog warns above the measured size.
- Owner-only permissions on macOS and Linux may surprise a user who
  shares the folder. Suggested answer: keep them; exports hold secrets
  and custody data, and the user widens access knowingly.
- A data file of several GiB is one JSON document. Suggested answer: keep
  it, one element per line; offer JSON Lines only if users ask.
- The REQ-PRV-027 statement says viewsesh does not check that a rendered
  page matches its data, but verify does check Markdown files
  (REQ-EXP-224). Suggested answer: keep the statement word for word in
  v0.1; RFC-0006's page checks revise it for every format at once.
- The Markdown tests need CommonMark, GFM and linkify-it parsers.
  Suggested answer: the parser the content renderer adopts, after its tool
  evaluation, also serves the tests, and markdown-it with linkify-it is
  evaluated as a test-only dependency; until then an in-repo check of
  fence, span and quote structure proves REQ-SEC-252 and 264.
- How does the Markdown writer find linkable text ("Message content",
  "Text"): with linkify-it as a product dependency, or an in-repo
  detector? Suggested answer: an in-repo detector, proven against
  linkify-it's fuzzy modes in the tests, so the product adds no
  dependency; linkify-it joins the product only after its tool evaluation.
  In the tests it is a test-only dependency, evaluated under the question
  above, "The Markdown tests need CommonMark, GFM and linkify-it parsers".
