# RFC-0012 Rollout: Search

- Supplement to: [RFC-0012](../../../rfcs/0012-search.md)
- Normative status: Non-normative reference (requirements live exclusively in
  RFC-0012)

Completed cross-document rollout diffs and historical follow-up notes
separated from
[RFC-0012](../../../rfcs/0012-search.md#changes-other-documents-need)
(`REF-0012-04`).

## REF-0012-04

Completed cross-document change records from RFC-0012 (pull requests 2, 11,
26, 36, 41, 50 and 72).

Pull request 11 made the `rfcs/README.md` item; PR 2 of mission 7141-68
(`docs/7141-68-search-amend`) made every other item below, with the
deviations that the files' version entries list, and added RFC-0008
REQ-BLD-103 for the model mirror. The texts stay here as the record of
what was asked. Old texts are from `main` at `ba5ed05` as merged into
this branch (RFC-0001 v1.12, RFC-0002 v1.11, RFC-0004, accepted RFC-0008,
RFC-0011 v1.3, `rfcs/README.md`, the methodology). D7141-105 to 114 are
on `main`, D7141-116 and 117 since pull request 11, and D7141-118, 123,
125, 126, 129, 131 and 133 since pull request 26. v1.17 set the RFC-0011
texts below to the default of D7141-147, on `main` since pull request 36;
"RFC-0011, v1.17's items" lists what RFC-0011 needed (now made in v1.6 and
v1.7). The texts keep the IDs they had: since pull request 50, RFC-0002's
2 s bound of REQ-SEC-060 is REQ-SEC-096 (and 097 for the incomplete
report), REQ-STO-029's `SearchIndex` clause is REQ-STO-102, and RFC-0001
REQ-UI-046 cites REQ-SEC-096 and 097.

**[rfcs/README.md](../../../rfcs/README.md)** (made in this RFC's own pull
request, 11, once 7141-62's had merged):

```text
new row after "| [0011](0011-user-interface.md) | User interface | Proposed |": | [0012](0012-search.md) | Search | Proposed |
after "| `REQ-SEC-350` to `399` | 0011 (user interface) |" add: | `REQ-SEC-450` to `499` | 0012 (search) |
after "| `REQ-UPD-001` and up | 0010 (updates; the area is declared there) |" add: | `REQ-SRC-001` and up | 0012 (search; the area is declared there) |
```

**[RFC-0008](../../../rfcs/0008-repository-build-release.md)** (no other owner
since 7141-62 finished; mission 7141-70 may also edit its Design text, and
whichever pull request merges second merges `main` in, with trailers; Accepted,
so by pull request under D7141-056):

```text
old: - **Areas.** `BLD` (repository, build, CI and release) joins RFC-0000's
       requirement areas.
new: - **Areas.** `BLD` (repository, build, CI and release) and `SRC`
       (search, RFC-0012) join RFC-0000's requirement areas.
old (Naming conventions, Library row): its files (`viewsesh.db`, `viewsesh.lock`, `work/`, `logs/`) are named in RFC-0002, "Library files"
new: its files (`viewsesh.db`, `viewsesh.lock`, `index/search.db`, `index/search.lock`, `work/`, `logs/`) are named in RFC-0002, "Library files"
new rows after "Update feed":
| Model mirror | a prerelease tagged `models-<model slug>-<first 12 hex of the commit>`, never latest, its assets named after the model's files with `/` as `-` | RFC-0012, "Model supply"; a new REQ-BLD requirement fails a model release that is not a prerelease or names a file the manifest does not list |
| Model manifest | `packages/core/src/search/models.json` | RFC-0012 REQ-SEC-450, 451, 458 to 461 |
| npm script | `models:fetch` | RFC-0012 REQ-SEC-451, 459 to 461 |
new Design note in "Toolchain pins" (REQ-BLD-094 is frozen and unchanged): The search model's manifest is not a pin the `pin-bump` job moves; a model change is a release decision made by pull request, with RFC-0012's transition (D7141-117).
new text in "Release artifacts": The app bundles the model files (97.9 MB) and the onnxruntime-web `.wasm` (14.8 MB): about 113 MB more per release and update package (67 MB with the English fallback; estimate), about 211 MB in a release that changes the model (about 165 MB if the new model is the English one; RFC-0012 REQ-SRC-064); the third-party notices carry the model's Apache-2.0 licence.
new Design note after the paragraph ending "silicon build ("Builds") does not set it." (RFC-0008 has no entitlements text yet): Under the hardened runtime, Electron's V8 needs `com.apple.security.cs.allow-jit` in every process that runs Node, or it does not start (spike S1 of mission 7141-67, section 4): the signing step grants it to the app and to every helper as `@electron/osx-sign`'s defaults do (the app and plain helper `allow-jit` with device entitlements; GPU and Renderer helpers `allow-jit`; the Plugin helper also `allow-unsigned-executable-memory` and `disable-library-validation`). S1's ad-hoc signed copies also needed `disable-library-validation` on the app and helpers to launch; a Developer ID signature, which gives the app and framework one Team ID, was not tested. RFC-0012 REQ-SRC-118 makes the macOS release smoke embed in the signed, notarized app.
```

**[RFC-0004](../../../rfcs/0004-threat-model.md)** (no other owner since 7141-62
finished; PR 2 at any time): the Summary, T2's residual risk, and the
Requirements cells of six threats (old, new; residual risk added):

```text
Summary old: [RFC-0009](0009-session-exports.md), [RFC-0010](0010-updates.md) and
             [RFC-0011](0011-user-interface.md), maps the repository requirements of
        new: [RFC-0009](0009-session-exports.md), [RFC-0010](0010-updates.md),
             [RFC-0011](0011-user-interface.md) and [RFC-0012](0012-search.md), maps the
             repository requirements of
Motivation old: RFC-0001 to RFC-0003, RFC-0006 and RFC-0009 to RFC-0011 each
           new: RFC-0001 to RFC-0003, RFC-0006 and RFC-0009 to RFC-0012 each
T2  residual "none known" becomes: "under the macOS hardened runtime every process that runs Node holds `allow-jit`, as Electron's V8 needs (RFC-0008, spike S1 of mission 7141-67), which widens what an exploited flaw in one could do"
T3  old: REQ-SEC-003, 009, 010, 021, 031, 032, 300, 301, 309, 314, 350, 400, REQ-BLD-062
    new: REQ-SEC-003, 009, 010, 021, 031, 032, 300, 301, 309, 314, 350, 400, 452, 453, 462, 463, 464, REQ-BLD-062
T5  old: REQ-SEC-012, 018, 033, 047, 054, 055, 056, 057, 066, 077, 078, 079, 080, 081, 260, REQ-UI-094
    new: REQ-SEC-012, 018, 033, 047, 054, 055, 056, 057, 066, 077, 078, 079, 080, 081, 260, 454, 465, 466, REQ-UI-094
    residual, appended: "; embedding a library of tens of GB takes hours (RFC-0012, spike S2), during which semantic coverage is partial and labelled"
T6  old: REQ-SEC-021, 059, 060, 065, 084, 085, 086, 087, 088, 400
    new: REQ-SEC-021, 059, 060, 065, 084, 085, 086, 087, 088, 400, 455, 467, 468, 469, 470, 471
T9  old: REQ-UI-030 | none known
    new: REQ-SEC-457, 473, REQ-UI-030, REQ-SRC-002, 121, 122, 123, 124, 125 | a record crafted to rank high (keyword stuffing, text tuned to sit near many query vectors) can push others down a result list; every keyword match stays listed, while the semantic leg keeps at most 200 (RFC-0012)
T12 old: REQ-SEC-020, 048, 049, 101, 102, 261, REQ-PRV-011, 012, 054, 056, 057, REQ-BLD-025
    new: REQ-SEC-020, 048, 049, 101, 102, 261, 456, 472, REQ-PRV-011, 012, 054, 056, 057, REQ-BLD-025
    residual, appended: "; the semantic index's vectors, derived from record text, sit unencrypted in the library folder and may reveal some of it (D7141-028, RFC-0012)"
T13 old: REQ-SEC-014, 151, 152, 153, REQ-BLD-010,
    new: REQ-SEC-014, 151, 152, 153, 450, 451, 458, 459, 460, 461, REQ-BLD-010,
    residual, appended: "; the bundled model's ONNX conversion is a third party's, pinned by SHA-256, which stops a changed file but not one that was bad when pinned (RFC-0012, "Model supply")"
```

**[RFC-0001](../../../rfcs/0001-architecture.md)** (owner 7141-63, merged; PR 2
at any time):

```text
old: | REQ-UI-030 | When a user searches, the app shall pass the query as an FTS5 string literal unless advanced syntax is on, link each result to its record, and label results derived with the tokenizer named (`unicode61 remove_diacritics 0`). [example] |
new: | REQ-UI-030 | When a user searches, the app shall search as RFC-0012 specifies, link each result to its record, and label each result derived with the method or methods that found it (RFC-0012 REQ-SRC-010, 141). [example] |
old: | REQ-UI-031 | If a search finds nothing, then the app shall say "no match by <method>", never that the text is absent. [example] |
new: | REQ-UI-031 | If a search finds nothing, then the app shall say "no match by <methods>", naming each method that ran (RFC-0012 REQ-SRC-017), never that the text is absent. [example] |
old: | REQ-UI-046 | If a search reaches its time bound (RFC-0002 REQ-SEC-060), then the app shall say the search was incomplete and show the results found so far, never "no match". [example] |
new: | REQ-UI-046 | If a search reaches its time bound (RFC-0002 REQ-SEC-060), then the app shall say the search was incomplete, naming each leg that did not finish (RFC-0012 REQ-SRC-234), and show the results found so far, never "no match". [example] |
old (REQ-CLI-001): `handover` and `export` (RFC-0009 REQ-EXP-221: HTML, Markdown and JSON; PNG and PDF stay in the app). [example] |
new: `handover`, `export` (RFC-0009 REQ-EXP-221: HTML, Markdown and JSON; PNG and PDF stay in the app), `search` and `index` (RFC-0012 REQ-SRC-090, 238). [example] |
old (REQ-STO-005): with `node:sqlite` providing FTS5, contentless delete, JSONB and WAL. [example] |
new: with `node:sqlite` providing FTS5, contentless delete, JSONB and WAL, and `onnxruntime-web`'s WebAssembly build running the bundled model (RFC-0012). [example] |
old (REQ-STO-007): so the utility process does every database read and write (RFC-0002, "One writer"). [example] |
new: so the utility process does every write to `viewsesh.db`, and it and RFC-0012's search and index processes every read (RFC-0002, "One writer"). [example] |
old (REQ-SEC-009): Main, utility, update, preload and CLI code shall import
new: Main, utility, search, index, update, preload and CLI code shall import
old: | REQ-SEC-032 | Each Node process but the update process shall replace the `fetch`, `WebSocket` and `EventSource` globals at startup with functions that throw and log. [example] |
new: | REQ-SEC-032 | Each Node process but the update process, and each worker thread, shall replace the `fetch`, `WebSocket` and `EventSource` globals at startup, before it loads other code, with functions that throw and log. [example] |
old (REQ-SEC-021): the library and the command's input (the chosen root of `ingest`, the target of `verify`),
new: the library and the command's input (the chosen root of `ingest`, the target of `verify`, the model directory of `search` and `index`), `settings.json` for `search` and `index` (RFC-0012 REQ-SRC-092, 281),
old (REQ-SEC-021): the outputs the command names (`export --out`, `handover <dest>`, `verify --log`) and,
new: the outputs the command names (`export --out`, `handover <dest>`, `verify --log`), `settings.json` and the file it is written through for `index --pause` and `--resume` (RFC-0012 REQ-SRC-277, 278) and,
old (Components): utility process  core: ingest, store, search, verify, session exports;
new: utility process  core: ingest, store, verify, session exports; no
                      search in the app (RFC-0012);
new lines after the update process's entry:
  search process   answers every search, read-only, normal priority; a
                   query worker thread embeds queries (RFC-0012)
  index process    lowest priority: embeddings, in index worker threads,
                   and keyword helpers; reads viewsesh.db read-only;
                   writes index/search.db (RFC-0012)
old (Components): "Process"). "The utility process" in this RFC means the core's.
new: "Process"). "The utility process" in this RFC means the core's; the search and index processes are not it, and their exits write no custody entry (RFC-0012 REQ-SRC-188, 219).
```

**[RFC-0002](../../../rfcs/0002-data-model-provenance-dedup.md)** (owner
7141-63, merged; PR 2 at any time). REQ-PRV-061 stays as it is; RFC-0012 meets
it (REQ-SRC-105).

```text
old (Storage): record(id, row_hash, version_id, locator_kind, locator, record_sha256, seq,
new:           record(id INTEGER PRIMARY KEY AUTOINCREMENT, row_hash, version_id, locator_kind, locator, record_sha256, seq,
old (Storage): record_fts USING fts5(text, content='', contentless_delete=1, detail=full,
new:           record_fts USING fts5(text, tool, harness, content='', contentless_delete=1, detail=full,
new bullet under Storage: - `record.id` is never reused, even after a v0.2 deletion, no migration changes it, and it rises with each commit under the one writer, so RFC-0012's high-water marks follow it. `record_fts`'s rowid is the record's `id`, and its columns hold the texts RFC-0012 REQ-SRC-007 and 131 define.
new row in "Library files":
| `index/search.db`, `index/search.db-wal`, `index/search.db-shm`; `index/search.lock`, `index/search.lock-journal` | RFC-0012's search index and its writer lock: derived data, rebuildable from `viewsesh.db`, in no root, hand-over or verification (RFC-0012 REQ-SRC-041, 196, D7141-116); `application_id` `0x76737263` (ASCII `vsrc`) |
old: | REQ-STO-029 | No code but the `Store` module shall open `viewsesh.db`, its `-wal` and `-shm` files, `viewsesh.lock` or a working directory's `owner.lock`. [example] |
new: | REQ-STO-029 | No code but the `Store` module shall open `viewsesh.db`, its `-wal` and `-shm` files, `viewsesh.lock` or a working directory's `owner.lock`, and no code but RFC-0012's `SearchIndex` module shall open `index/search.db`, its `-wal` and `-shm` files or `index/search.lock`. [example] |
old: | REQ-STO-049 | The `Store` module shall open `viewsesh.db`, its `-wal` and `-shm` files, `viewsesh.lock` and a working directory's `owner.lock` only through SQLite connections. [example] |
new: | REQ-STO-049 | The `Store` and `SearchIndex` modules shall open the files of REQ-STO-029 only through SQLite connections. [example] |
old (REQ-STO-021): (`ingest`, `reparse`, `export`, `verify`, `handover`)
new: (`ingest`, `reparse`, `export`, `verify`, `handover`, `index --rebuild-keyword-index`)
old (REQ-STO-036): (`ingest`, `reparse`, `export`, `verify`, `handover`)
new: (`ingest`, `reparse`, `export`, `verify`, `handover`, `index --rebuild-keyword-index`)
old (One writer, Readers): A WAL checkpoint, whoever runs it, changes no row.
new: A WAL checkpoint, whoever runs it, changes no row. RFC-0012's search and index processes are such readers: they never take the writer lock, and only the index process writes, to `index/search.db`, under `index/search.lock`.
new last bullet of "Unresolved questions": - v0.2 content deletion? Suggested answer: its own change to this RFC, defining its custody events, an ordered log of deleted record IDs that RFC-0012 REQ-SRC-228 reads, and `secure_delete` or a vacuum for `viewsesh.db`.
new rows in "One writer", "Writing jobs", after "| `process-exit` entry | For that entry's transaction |":
| Keyword-index merge (RFC-0012 REQ-SRC-294) | For each `merge` step's transaction |
| Rebuild Keyword Index (RFC-0012 REQ-SRC-288) | For the whole job, one transaction |
new text after that table: The two RFC-0012 jobs change only `record_fts`, which is in no content or custody root, and write no custody entry (RFC-0012 REQ-SRC-292, 298).
```

**[RFC-0003](../../../rfcs/0003-ingest-adapters.md)** (no other owner; PR 2 at
any time):

```text
old (REQ-ING-001): its claim rules, its field map and field catalog,
new: its claim rules, its field map, with each field's search role (`text`, `tool`, `harness` or `none`, RFC-0012 REQ-SRC-007, 023, 105), and field catalog,
```

**[RFC-0011](../../../rfcs/0011-user-interface.md)** (owner 7141-66, merged; PR
2 at any time):

```text
old: the whole section "### Search (placeholder)" (its heading and the paragraph from "The toolbar keeps a search field" to "this RFC adds none.")
new: ### Search

     The toolbar keeps a search field and the Find command (Command or
     Control+F), with the filters, scope and order of RFC-0012 REQ-SRC-016,
     100 and 149. While a search is active, the library pane lists its results;
     RFC-0012 specifies search's behaviour and results (D7141-105, 108).
new rows in the Screens table (Design, "Screens"):
| Search results | Find, or typing in the search field | results with labels and snippets, Context, More Like This, filters, "did you mean", Results by meaning ready | RFC-0012 REQ-SRC-005, 010 to 019, 100 to 107, 127 to 129, 136 to 154 |
| Indexing status | the status bar | progress, Pause Indexing or Resume Indexing, `Indexing paused` | RFC-0012 REQ-SRC-048, 207, 264 |
new Settings rows after "Updates":
| Search | `search.semantic` | `true`, `false` (`true`, shown with the label "alpha", D7141-147); semantic results in searches (indexing always runs) | RFC-0012 REQ-SRC-021, 116, 158 to 160, 162 |
| Search | `search.nearSpellings` | `true`, `false` (`false`) | RFC-0012 REQ-SRC-006, 130 |
| Search | `search.indexingPaused` | `true`, `false` (`false`); set by Pause or `viewsesh index --pause`, and lasting until Resume or `viewsesh index --resume` | RFC-0012 REQ-SRC-208, 265, 277, 278 |
and in the Settings view's search section: the index size, Pause Indexing and Resume Indexing, Reindex, Rebuild Keyword Index and Remove Search Index (RFC-0012 REQ-SRC-029, 171, 172, 263, 272, 288; D7141-126).
old (REQ-UI-210): update notices; search result counts)
new: update notices; search result counts, indexing progress and `Indexing paused`, RFC-0012 REQ-SRC-018, 048, 264)
old (REQ-UI-208): and the update notice and restart control (RFC-0010 REQ-UPD-008, 010).
new: the update notice and restart control (RFC-0010 REQ-UPD-008, 010); and search indexing progress with Pause Indexing or Resume Indexing, and `Indexing paused` while paused (RFC-0012 REQ-SRC-048, 207, 264).
REQ-UI-202 and its test row: unchanged; `search.semantic` is on by default (D7141-147), so no first-run line offers semantic search.
new commands (Edit menu, after Find): Find Next and Find Previous, RFC-0012 REQ-SRC-147's Next Result and Previous Result.
new commands (File menu, after Re-parse Sessions…), each with no keys: Pause Indexing, enabled while `search.indexingPaused` is off, and Resume Indexing, enabled while it is on, both also in the status bar's indexing control (RFC-0012 REQ-SRC-207, 263, 264; D7141-126); Reindex, enabled while semantic search is available (RFC-0012 REQ-SRC-027, 168, 272; D7141-126), and Rebuild Keyword Index (RFC-0012 REQ-SRC-288), each asking for confirmation.
old (Menus, File row): Verify Library; Re-parse Sessions…; Close Window
new: Verify Library; Re-parse Sessions…; Pause Indexing; Resume Indexing; Reindex; Rebuild Keyword Index; Close Window
old (Keyboard model, Status bar): the queue's cancel controls, Re-parse and the update
new: the queue's cancel controls, Re-parse, Pause Indexing or Resume Indexing, and the update
new row in "Shortcuts", after "| Find | Command+F | Ctrl+F |": | Find Next, Find Previous | Command+G, Shift+Command+G | F3, Shift+F3 |
```

**[RFC-0011](../../../rfcs/0011-user-interface.md), v1.17's items.** D7141-147
closes the toggle-default question, and RFC-0011 v1.6 (pull request 41) already
made its three items: the `search.semantic` row ("`true`, shown with the label
"alpha", D7141-147"), REQ-UI-202 without the first-run line and its test row.
REQ-SRC-325's setting is made in RFC-0011 v1.7 in this pull request:

```text
new Settings row after `search.indexingPaused`: | Search | `search.indexWorkers` | unset, or 1 to 4 (unset: RFC-0012 REQ-SRC-301's number); the number of index workers | RFC-0012 REQ-SRC-301, 325 |
```

**[RFC-0011](../../../rfcs/0011-user-interface.md) v1.7 and
[docs/methodology.md](../../methodology.md) v0.13 (v1.18's items, made in this
pull request):** RFC-0011 v1.7 renders search results through one presentation
component over result models (new REQ-UI-240 to 242), with its test row and
Design, "Search", and adds the `search.indexWorkers` settings row above. The
methodology's `search-fusion-rrf-v1` row keeps its meaning; its requirements
cell becomes "RFC-0012 REQ-SRC-030, 327 to 332".
[docs/research/README.md](../../research/README.md) v1.21 cites RFC-0011 v1.7
and RFC-0012 v1.18 on the 7141-78 row.

**[docs/methodology.md](../../methodology.md)** (owner 7141-63, merged; PR 2 at
any time):

```text
new rows in "Derived values and their methods", after markdown-export-v1's:
| `search-exact-v1`, `search-variants-v1`, `search-spelling-v1`, `search-near-spelling-v1` | Keyword results by tier: exact words, accent and word-form variants, a spelling correction, near spellings | RFC-0012 REQ-SRC-001 to 006, 121 to 130 |
| `search-filter-v1` | Records kept by a filter or a `<field>:<value>` operator | RFC-0012 REQ-SRC-100 to 104, 136 to 140 |
| `search-semantic-v1`, `search-more-like-this-v1` | Semantic results from the named generation's model, and from a record's own vector | RFC-0012 REQ-SRC-015, 020, 148, 155 to 157 |
| `search-fusion-rrf-v1` | The order of a result list: exact matches first, then reciprocal rank fusion with k = 60 within each group | RFC-0012 REQ-SRC-030 |
| `search-collapse-v1` | One result per record hash per session | RFC-0012 REQ-SRC-012 |
new bullets at the end of "Known limitations":
- A search that finds nothing shows no match by the methods it ran, not that the text is absent; semantic search, an alpha, can miss relevant records, and its results may differ between platforms (RFC-0012).
- Keyword search folds case by Unicode 6.1, stems English only, and does not split Chinese, Japanese or Thai runs into words (RFC-0012).
```

**[PRIVACY.md](../../../PRIVACY.md)** (no other owner; PR 2 at any time): a
paragraph saying that semantic search runs on the user's machine with a bundled
model, sends nothing anywhere, keeps vectors derived from transcript text in
`index/search.db` in the library folder whether or not semantic search is on,
keeps no query history, and that Remove Search Index deletes those files.

**Follow-ups, not this RFC's edits:** when this RFC is accepted (D7141-071),
mission 7141-70, which owns [docs/features.json](../../features.json), adds its
features, and docs mission 7141-72, which owns
[docs/progress.md](../../progress.md), its entry.
