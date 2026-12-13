# viewsesh methodology

How viewsesh acquires, preserves, verifies and presents AI-agent
transcripts, written so an examiner or expert can describe and reproduce it.
Not legal advice.

v0.14 (2026-12-13, mission 717a-35-core-session-exports): adds the
`min-max-parsed-ts` row to "Derived values and their methods" (RFC-0009
REQ-EXP-209, 219) with its first export test. Doc review 0f91-5-doc-review:
fixes table separator spacing (MD060), links RFC-0009 at first body use,
and cites REQ-EXP-219 beside REQ-EXP-209.
v0.13 (2026-12-12, missions 7141-78-results-arch and 717a-3-results-rfc):
the `search-fusion-rrf-v1` row cites RFC-0012 v1.18's fusion-strategy
requirements beside REQ-SRC-030; its meaning is unchanged.
v0.12 (2026-12-10, mission 7141-83-accept): the app asks the user to
confirm a synced or unknown library location at every open until
confirmed, and the CLI refuses it without that confirmation or
`--allow-synced` (D7141-154; RFC-0013 v1.6). Doc review 745c-11: the
confirmation hashes the real path, and the paragraph is split into
sentences.
v0.11 (2026-12-09, mission 7141-74-files-logging-rfc): "Files, logs and
copies of a library", from
[RFC-0013](../rfcs/0013-application-files-and-logging.md), "Changes other
documents need": where viewsesh keeps its files, product logs as
non-evidence with their caps and retention, the hand-over as the
supported copy of a library and what its hash covers, and derived data
kept out of backups. Like v0.10, it records RFC designs ahead of the
code. Doc review fef5-14 added unknown file systems and the CLI's
warning, that the path hashes are plain, and what stays in backups;
conformance review fef5-11: the confirmation covers the sync folders
viewsesh detects, not every one.
v0.10 (2026-12-09, mission 2e00-15-amend-rfc2): search's derived values
(the `search-*-v1` methods) and two known limitations of search, from
[RFC-0012](../rfcs/0012-search.md), "Changes other documents need". They
record RFC-0012's design ahead of the code, which does not exist yet.
v0.9 (2026-12-09): citations follow the requirement splits of RFC-0001 v1.12
and RFC-0002 v1.11, one obligation per ID (mission 7141-63-req-splits).
v0.8 (2026-12-09): builds that change between acquisitions (RFC-0010),
parses, reparses and one writer per library (RFC-0002 v1.9), the
transformations and method IDs of the renderers (RFC-0001 REQ-UI-028, 057
to 061), and the `markdown-export-v1` method with its closed language list
(RFC-0009). v0.7: the build hash names a commit; `SHA256SUMS` identifies
an artifact (RFC-0008). v0.6 (2026-12-08): a known-limitations section
(confusable characters, screenshot bands). v0.5: the acquisition record
follows RFC-0002 v1.6 and states the clock and build limits. v0.4: the
acquisition record and custody log follow RFC-0002 v1.5. v0.3: principles 4
and 5 follow RFC-0001 and RFC-0002 v1.2. v0.2: principles 2 to 4 follow
RFC-0002 v1.1. v0.1: states what is decided.

[RFC-0002](../rfcs/0002-data-model-provenance-dedup.md) and the forensic
research ([mission 7141-10](research/7141-10-sweep-forensic-findings.md))
complete this document in v1.0. When to read and update it:
[AGENTS.md](../AGENTS.md) and [docs/AGENTS.md](AGENTS.md)
([D7141-018](decisions.md)).

## Principles

1. **Originals are preserved byte for byte.** viewsesh stores the exact
   bytes it read and can reproduce every source file (lossless round trip,
   proven by a SHA-256 match).
2. **Sources are read, never written.** Ingest creates, deletes and modifies
   nothing in a source tree. SQLite sources are copied as a file set and
   only a working copy rebuilt from the stored bytes is ever opened. Access
   times are not preserved and not claimed.
3. **Every displayed record traces to its source**: file, locator (line
   number and byte offset, or native locator), and record hash.
4. **Integrity can be checked offline** with the CLI and no network
   (D7141-011), and independently of viewsesh: the hashes are defined byte for
   byte (RFC-0002). A check shows no change since ingest only against a
   content root and custody anchor (RFC-0002,
   [Manifest](../rfcs/0002-data-model-provenance-dedup.md#manifest))
   recorded outside the library. A 12-hex lookup prefix finds a record; it
   does not verify it.
5. **The tool is validated.** Each release publishes the results of its test
   suite. The opt-in corpus tier documents results on real corpora (parse
   errors, dedup ratio, round-trip failures). End-to-end tests run on an
   unfused build; the release binary runs a forensic smoke suite, and the
   fuse settings are the only difference
   ([RFC-0001](../rfcs/0001-architecture.md) REQ-CLI-008, 027).

## Acquisition record

In summary, each ingest records, per directory entry:

- source path, size at start and end, link count and file system type
- owner, permission mode, file and volume IDs, and extended attributes
  (names, with the hash of each value) where the OS provides them
- file timestamps as raw OS values: modified, changed, created where the OS
  provides it, and accessed (recorded, never claimed as preserved)
- SHA-256 at start, of the copy and at end

and, per ingest: start and end time (UTC), host, OS, the user who ran it,
custodian, viewsesh version and build hash. The full lists are RFC-0002's
`acquisition` and `occurrence` row forms; the end time is that of the
ingest's outcome entry in the custody log.

Every acquisition and custody time comes from the clock of the machine
that recorded it, which viewsesh does not verify. Builds are not yet
reproducible: the build hash names the commit a build was made from, and
the release's `SHA256SUMS` identifies each artifact
([RFC-0008](../rfcs/0008-repository-build-release.md), "Build identity").

The custody log is hash-chained: each entry includes the hash of the
previous entry. It records ingests, reparses, exports and export sets,
verifications, migrations, hand-overs, library moves and unexpected process
exits (D7141-011 calls it the ingest log). One process writes to a library
at a time, under a lock, so the log has one order whatever process wrote
it (RFC-0002, "One writer").

## Builds that change between acquisitions

The desktop app updates itself from the project's GitHub Releases
(D7141-061, [RFC-0010](../rfcs/0010-updates.md)), so one library can hold
acquisitions made by several builds:

- Each acquisition, reparse and custody entry records the viewsesh version
  and build hash that made it, so each record stays attributable to the
  build that read it. When the app starts as a new version, it writes the
  old and new version and build hash to its product log, which is not
  evidence (RFC-0010 REQ-UPD-013; RFC-0002, "Library files").
- A new build migrates the library's schema only after the user confirms,
  logging each step with the library's content root before and after; no
  step changes a row hash (RFC-0002 REQ-STO-026, 043 to 045, REQ-PRV-037,
  091).
- A newer adapter re-parses stored sources only when the user asks. Its
  records, a new parse, sit beside the older ones, which are never
  replaced; the reparse is logged with each session's content root before
  and after, so a root recorded before an update still verifies
  (RFC-0002, "Adapter upgrades"). Every view, search, export and content
  root uses each version's newest parse (REQ-PRV-043).
- A lab that must keep one version for a matter turns updates off
  (RFC-0010 REQ-UPD-003, 004).

## Files, logs and copies of a library

viewsesh keeps the default library, its settings, logs written while no
library is open, and rebuildable caches where
[RFC-0013](../rfcs/0013-application-files-and-logging.md) names them for
each OS ("Locations"). A library the user places elsewhere is refused on
a network file system. For one in a sync client's folder that viewsesh
detects, or on a file system it does not recognise, the app asks the
user to confirm it at every open until the user does, and records the
confirmation as the SHA-256 of the location's checked path (RFC-0013
REQ-SEC-534); declining opens no library there. The CLI refuses such a
location unless the app has confirmed it or the command is given
`--allow-synced`, and warns when it uses one (D7141-132, D7141-154;
RFC-0013 REQ-SEC-515 to 517, 534 to 537). viewsesh does not yet detect
every sync client's folders, and the first-run notice names those it
misses (RFC-0013, "Location checks").

- **Product logs are not evidence.** They record what viewsesh did as
  typed events (counts, hashes, codes), with no record text and paths
  only as plain SHA-256 hashes, which anyone who guesses a path can match
  (D7141-134). Each log file and each log directory is capped, and files
  older than 30 days are deleted, each deletion logged (D7141-129). The
  custody log in `viewsesh.db` is the record of what happened to the
  evidence; a product log helps diagnose a failure.
- **Copying a library.** A backup or file copy taken while viewsesh runs
  can hold `viewsesh.db` and its write-ahead log from different moments
  and then may not open
  ([SQLite, "How To Corrupt"](https://www.sqlite.org/howtocorrupt.html)).
  The supported copy is a hand-over (`viewsesh handover`, RFC-0002
  REQ-PRV-036), one file that SQLite's `VACUUM INTO` writes with the
  library's logical content. Its SHA-256 covers that file, a logical
  copy, not the bytes of the library's own files; the content roots and
  custody entries it holds verify as they do in the library.
- **Derived data stays out of backups.** The search index (`index/`) and
  working copies (`work/`) are marked for backups and OS indexers to skip,
  as far as each OS's tools allow, and viewsesh rebuilds them from
  `viewsesh.db`. `viewsesh.db` and `logs/` stay in backups (D7141-133;
  RFC-0013 REQ-SEC-523); RFC-0013, "Backups and indexers", lists what
  each OS still backs up or indexes.

## Integrity manifest (D7141-011)

- SHA-256 per record, per source file and per session.
- A manifest in JSON beside every export (RFC-0001 REQ-EXP-004). Every PDF
  page, and the static footer or front matter of every HTML and Markdown
  export, prints its content roots and custody anchor (RFC-0001
  REQ-EXP-003; [RFC-0009](../rfcs/0009-session-exports.md) REQ-EXP-215).
- `viewsesh verify <export or store>` recomputes every hash and reports each
  mismatch. In v0.1 it checks a PDF or HTML export's data, not its rendered
  pages, which [RFC-0006](../rfcs/0006-exports-and-bates-numbering.md) will
  check; it re-renders a Markdown export ("Markdown export" below). It
  re-derives records only with the adapter versions its build carries; it
  checks older parses by their hashes and roots and reports them as not
  re-derived (RFC-0002 REQ-PRV-035, 081).

## Rendering and its transformations

Every value in the gutter, band, library view and panels, and in a session
export file, is a record field, a computed identifier or a derived value
with a method ID (RFC-0001 REQ-UI-008; RFC-0009 REQ-EXP-219). Content
renders from the record bytes through two renderers: the text renderer,
which decodes and marks, and the content renderer, which lays decoded
content out (RFC-0001, "Content rendering", D7141-072). Each transformation
below is a registry entry (RFC-0001 REQ-UI-028, 102, 103); a transformation
that the code applies and this section does not describe fails the build's
tests. Shown text, with each transformation undone, gives back the record
bytes; a property test checks it (RFC-0001 REQ-UI-024 to 028, 102).

### Text renderer

- **json-unescape**: a JSON string value is shown decoded. The escape
  sequences stay in the record bytes, and the raw panel shows them.
- **code-point-marker**: each code point RFC-0001 REQ-UI-026 lists, after
  any decoding, shows as a labelled marker, never as itself, except the ESC
  of an allow-listed SGR sequence (**sgr-style** below).
- **invalid-byte-marker**: invalid UTF-8 bytes and unpaired surrogates show
  as hex markers, never as U+FFFD (REQ-UI-027).

A run of identical marked code points or invalid bytes is one marker
stating the count and byte range (REQ-UI-051).

### Content renderer

The registry IDs are RFC-0001's:

- **markdown**: message text parses as CommonMark with GFM tables and
  strikethrough into a syntax tree, and only the allow-listed elements are
  built from it (RFC-0001 REQ-UI-057). The entry records the parser and
  its version and the allow-list. Consumed syntax, such as emphasis
  markers, is recorded by source range; the raw toggle shows it. Markdown
  nested deeper than 32 levels shows as one code block that says why
  (REQ-UI-094).
- **html-as-text**: raw HTML shows as text; an HTML block as a code block
  (REQ-UI-092).
- **link-inert**: a link, autolink or image shows as its text, then its
  target in code style; nothing is fetched, opened or made clickable
  (REQ-UI-093).
- **tab-stop**: in a code block, a tab advances to the next stop of the
  width the adapter's field catalog states, else 8 columns; the text keeps
  its tab characters (REQ-UI-058, 095).
- **pdf-line-continuation**: in a PDF, a line wider than the page continues
  on the next printed line after a continuation mark that is not part of
  the text (REQ-UI-098).
- **sgr-style**: in command output, an SGR sequence whose parameters are
  all on RFC-0001's allow-list shows as a style from design tokens instead
  of a marker; every other escape sequence shows its markers (REQ-UI-059,
  099).
- **json-indent**: tool-call arguments show as indented JSON with keys in
  source order, duplicates kept, and every token's text as written; only
  whitespace between tokens changes (REQ-UI-061).

The raw toggle shows a record's decoded text as one code block, with every
marker and without Markdown rendering or SGR styles (REQ-UI-060). A PDF or
HTML export's manifest names the session's form and each record whose form
differs (RFC-0001 REQ-EXP-025).

## Derived values and their methods

| Method ID | What it derives | Where specified |
| --------- | --------------- | --------------- |
| `usage-last-of-group` | The token usage of an API response split over several Claude Code records: the last record of its `message.id` group | RFC-0002 REQ-PRV-038 |
| `id`, `sidecar-id`, `path-id`, `position` | Links between transcripts and between records: by an ID in the record, an ID in a sidecar, an ID in the occurrence path, or by position | [RFC-0003](../rfcs/0003-ingest-adapters.md) REQ-ING-014 |
| `markdown-export-v1` | A session's Markdown file from its export data file | RFC-0009; "Markdown export" below |
| `min-max-parsed-ts` | A session's time range in a multi-session export index: earliest and latest parsed record timestamps (`ts_utc`) | RFC-0009 REQ-EXP-209, 219 |
| `search-exact-v1`, `search-variants-v1`, `search-spelling-v1`, `search-near-spelling-v1` | Keyword results by tier: exact words, accent and word-form variants, a spelling correction, near spellings | [RFC-0012](../rfcs/0012-search.md) REQ-SRC-001 to 006, 121 to 130 |
| `search-filter-v1` | Records kept by a filter or a `<field>:<value>` operator | RFC-0012 REQ-SRC-100 to 104, 136 to 140 |
| `search-semantic-v1`, `search-more-like-this-v1` | Semantic results from the named generation's model, and from a record's own vector | RFC-0012 REQ-SRC-015, 020, 148, 155 to 157 |
| `search-fusion-rrf-v1` | The order of a result list: exact matches first, then reciprocal rank fusion with k = 60 within each group | RFC-0012 REQ-SRC-030, 327 to 332 |
| `search-collapse-v1` | One result per record hash per session | RFC-0012 REQ-SRC-012 |

Each other derived value, such as a count or a time range in the library
view, gets its row here with its first test (RFC-0001 REQ-UI-008, 103).

## Markdown export

`markdown-export-v1` turns a session's JSON data file
([RFC-0009](../rfcs/0009-session-exports.md), "JSON data file") into its
Markdown file:

- Layout: front matter of computed values only, one H1 for the session, one
  H2 per transcript, one H3 per record in source order with its provenance
  list, then "About this export" (RFC-0009 REQ-EXP-212 to 215, "Markdown
  file").
- Each record's content is the content renderer's output, serialized by
  RFC-0009's "Message content" table inside a block quote, so it cannot
  imitate the file's own headings, and in the viewers its tests cover
  (CommonMark, GFM, and markdown-it with linkify-it) it cannot run, load
  or link anything (REQ-SEC-252 to 254, 264). Tabs in quoted fenced lines
  become spaces at the renderer's tab stops.
- A marker below each record's content counts the record's bytes that the
  renderer did not read. The data file holds every byte; the Markdown file
  also prints a record's bytes whole in a fenced block when the renderer
  shows no content for it, and for every record with "include full
  records" on (REQ-EXP-213).
- The front matter names the method and the renderer version. The renderer
  version changes with the renderer's code, its Markdown parser, any width
  table, linkify-it's top-level-domain list and the language list below.
- `viewsesh verify` re-renders the file from its data file with the same
  method, renderer version, tzdata and ICU, and reports the first differing
  byte offset, or "not checked" with the reason (REQ-EXP-224).

**Closed language list.** A fence's info string keeps its first word,
lowercased in ASCII, only if it is one of these; any other name is written
as an escaped label above a `text` fence (REQ-SEC-264):

`bash`, `c`, `cpp`, `csharp`, `css`, `diff`, `go`, `html`, `ini`, `java`,
`javascript`, `js`, `json`, `jsonc`, `jsx`, `kotlin`, `lua`, `markdown`,
`md`, `php`, `powershell`, `ps1`, `py`, `python`, `ruby`, `rust`, `scss`,
`sh`, `shell`, `sql`, `swift`, `text`, `toml`, `ts`, `tsx`, `typescript`,
`xml`, `yaml`, `yml`, `zsh`.

No diagram, map, 3-D model or maths language is on it, such as `mermaid`,
`plantuml`, `dot`, `kroki`, `geojson`, `topojson`, `stl` or `math`: some
Markdown viewers render those blocks by loading resources or making links.
v0.1 has no syntax highlighter (RFC-0001, "Content rendering"), so this
list is fixed here rather than taken from one.

## Known limitations

- Confusable characters from mixed scripts, such as a Cyrillic letter in a
  Latin word, are not marked: two records can look alike while their bytes
  and hashes differ. The raw panel's hex view shows the difference
  ([RFC-0001](../rfcs/0001-architecture.md) REQ-UI-025).
- A screenshot's provenance band shows what the screen showed; it is not a
  check. Its values are verified against the store or an export with
  `viewsesh verify`, never read off the image.
- A search that finds nothing shows no match by the methods it ran, not
  that the text is absent; semantic search, an alpha, can miss relevant
  records, and its results may differ between platforms (RFC-0012).
- Keyword search folds case by Unicode 6.1, stems English only, and does
  not split Chinese, Japanese or Thai runs into words (RFC-0012).

## Planned additions

| Topic | Where |
| ----- | ----- |
| Data model, dedup rules and their proofs | RFC-0002 |
| Time zones and clock sources | RFC-0002 |
| Bates numbering, export formats and the `page-text-v1` method | RFC-0006 |
| Trusted timestamps (RFC 3161) | v0.2 RFC (D7141-011) |
| Non-destructive redaction | v0.2 RFC (D7141-013) |
| Applicable standards and how viewsesh meets them | v1.0 of this document, from mission 7141-10 |
