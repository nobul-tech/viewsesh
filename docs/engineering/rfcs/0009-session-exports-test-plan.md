# RFC-0009 Test plan: Session exports

- Supplement to: [RFC-0009](../../../rfcs/0009-session-exports.md)
- Normative status: Non-normative reference (requirements live exclusively in
  RFC-0009)

## TC-0009-01

Verification matrix for `RFC-0009` (`REQ-EXP-200` to `226`, `REQ-SEC-250` to
`256` and `REQ-SEC-258` to `265`).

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

## TC-0009-02

Implementation and evidence status.

Evidence separated per D2882-019 at revision `3a14a95d`:

- **Specification and acceptance:** Accepted at v1.5 (D7141-099) and
  consolidated at v1.11 with all active `REQ-EXP-200` to `226`,
  `REQ-SEC-250` to `256` and `REQ-SEC-258` to `265` IDs intact
  (`REQ-SEC-265` superseding `REQ-SEC-257`).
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
