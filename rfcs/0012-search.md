# RFC-0012: Search

- Status: Proposed
- Created: 2026-12-09
- Authors: mission 2e00-1-rfc12-write for orchestrator 7141-68-search-rfc
  and session commander 7141 (Claude Code), for the maintainer
- Supersedes:
- Superseded by:

Versions:

- v1.7 (2026-12-09, orchestrator 7141-68-search-rfc): doc review
  2e00-6's author items: the `batch` schema gains the tokenizer library,
  its version and the thread count, as REQ-SRC-060 already says;
  Motivation places the search index in its own subdirectory (D7141-116);
  Unresolved question 1 reads 25 to 28 hours (70.4 million tokens at 710
  a second); one paragraph refilled; the `rfcs/README.md` row and ranges
  are made in pull request 11 itself, and "Changes other documents need"
  says so.
- v1.6 (2026-12-09, doc review 2e00-6-docrev-r2): wording only, no
  requirement, decision, quotation or number changed: "CLI" states the
  load medians once, "Entitlements" says "This RFC", Unresolved
  question 1 names the rate it calls pessimistic, "Keyword leg" is
  refilled, and spike S1 sits beside S6 in "Sources".
- v1.5 (2026-12-09, mission 2e00-1-rfc12-write): design review 2e00-3,
  round 2 (pass with 7 minor findings and 5 nits), applied with
  orchestrator 7141-68's rulings. An old generation answers by runtime
  epoch alone, and each batch records the tokenizer library's version
  (REQ-SRC-060, 062, 066); the semantic leg's 2 s starts after a model
  load, itself bounded (new REQ-SRC-117); the macOS `allow-jit`
  entitlement is Electron's, per spike S1's note, and the signed release
  smoke embeds (new REQ-SRC-118); the search process checks the binding
  (new REQ-SRC-119); a library change restarts the search process (new
  REQ-SRC-120); filters alone can continue past 2 s (REQ-SRC-104);
  Unresolved question 1 notes today's estimate; `index` follows
  `search.semantic` (REQ-SRC-093); named locks (REQ-SRC-111); Find Next
  and Previous shortcuts; a WAL checkpoint in REQ-SRC-074's test.
- v1.4 (2026-12-09, doc review 2e00-4-docrev-rfc12): wording only, no
  requirement, decision, quotation or number changed. Design prose that
  restated requirements or "Security and privacy" is cut ("Processes",
  "The search index file", "Semantic leg", "Deletion in v0.2", "CLI"),
  as is the Security subsection's repeated ID range; spike S1's row
  points to "Security and privacy", the "Search role" term to the
  RFC-0003 item below, and the `PRIVACY.md` and `docs/` items link their
  files.
- v1.3 (2026-12-09, mission 2e00-1-rfc12-write): spike S1 of mission
  7141-67 passed with conditions, so the runtime is run, not only
  documented, on every target; the question "if S1 fails" closes.
  Embeddings were bit-identical across platforms at one thread, so
  REQ-SRC-065 compares SHA-256s first and each batch records its thread
  count (REQ-SRC-060, 066). The app's utility processes are not confined
  by Node's permission model, and Node 24's does not block network
  connects (Security and privacy; REQ-SEC-452's test). The macOS JIT
  entitlement goes to RFC-0008. The `.wasm` is 14.8 MB; build time uses
  S1's smoke.
- v1.2 (2026-12-09, mission 2e00-1-rfc12-write): the search index moves
  to its own subdirectory, `index/` (D7141-116 as amended in `4fa26c2`),
  so backups and indexers can skip it; the markers that make them skip it
  are left to the directories and logging RFC of mission 7141-69, as is
  whether the search and index processes relay their log records
  (REQ-SRC-111, REQ-SEC-455, and two new unresolved questions).
- v1.1 (2026-12-09, mission 2e00-1-rfc12-write): design review 2e00-2,
  round 1 (2 blocking, 17 minor), applied with orchestrator 7141-68's
  rulings. B1: a read-only search process answers every app search
  (REQ-SRC-110 to 115). B2: a `harness` keyword column and filters,
  catalogued fields included (REQ-SRC-100 to 105). Minor: REQ-SRC-003, 006,
  029, 030, 032, 033, 051, 062, 070, 074, 083, 092 to 095, 106, 107, 116,
  REQ-SEC-452, 454, 455, wording of build times and claims, D7141-116 for
  `search.db` and D7141-117 for the model pin. "Changes other documents
  need" follows `main` as merged; Design prose that restated requirements
  is cut.
- v1.0 (2026-12-09, mission 2e00-1-rfc12-write): first version, from
  research [7141-61](../docs/research/7141-61-search-research.md), spike
  S6 of mission 7141-67 and decisions D7141-105 to 114.

## Summary

The app and the CLI search a library in two legs. The keyword leg is
Google-style and forgiving: exact words first, then accent and word-form
variants, then spelling corrections, with filters by harness, session,
kind, role, time and any catalogued field, all inside the SQLite that
`node:sqlite` bundles. The semantic leg, an alpha in v0.1 that a setting
turns on or off (D7141-108), finds records near the query in meaning with
a bundled open-source BERT-class model, granite-embedding-97m-multilingual-r2
(D7141-109), run by `onnxruntime-web`'s WebAssembly build (D7141-110). The
two ranked lists merge by reciprocal rank fusion, exact keyword matches
always first, and every result names the methods that found it. A result
opens in its session, in context.

Searches run in a read-only search process, so an ingest never holds them
up. Keyword indexing happens inside each ingest; embedding happens later,
in a lowest-priority index process, above a high-water mark, and searches
answer from what is indexed so far, saying how much. The model is frozen
per release: only a model change re-embeds, as a new generation built
while the old one answers. Vectors and helpers live in a derived
`index/search.db` in the library (D7141-116), keyed for v0.2 deletion;
the design targets tens of GB in v0.1 and hundreds later (D7141-114).

This RFC declares the requirement area `SRC` (search), beside the areas
of [RFC-0000](0000-rfc-process.md#requirements).

## Motivation

The commander asked (2026-12-09): "The cli/app need to support BERT
semantic search and google type keyword search.  it needs to be forgiving
of spelling errors and return results for similar words/meaning or
adjacent items." (D7141-105). After research 7141-61 he answered its
questions, "87) i want semantic search on v0.1.  it can be an alpha
version of semantic search.  there should be a toggle to enable/disable
semantic search." and "91) yes 92) i want semantic search day 1, runtime i
defer to you based on that 93) yes" (D7141-108 to 111), and set the scale
and the never-hang rule as a decision (D7141-114). Each of his questions
has its answer here:

| The commander's words | Answered by |
|-----------------------|-------------|
| "BERT semantic search" | REQ-SRC-020 to 029, 116; Design, "Semantic leg" |
| "google type keyword search" | REQ-SRC-001 to 009, 100 to 105; Design, "Keyword leg" |
| "forgiving of spelling errors" | REQ-SRC-004 to 006 |
| "similar words/meaning or adjacent items" | REQ-SRC-003 (word forms), 020 (meaning), 014 (neighbouring records), 015 (more like this) |
| "a toggle to enable/disable semantic search" | REQ-SRC-021; "Unresolved questions" (its default) |
| "how are results aggregated from semantic and keyword search?" | REQ-SRC-030 to 033; Design, "Fusion" |
| "forgiving and show in context for sure" | REQ-SRC-004 to 006, 010 to 019, 106, 107 |
| "how does the model handle incremental ingests of sessions?" | REQ-SRC-044 to 049; Design, "Indexing" |
| "how does it support deletions?" | REQ-SRC-070 to 074; Design, "Deletion in v0.2" |
| "does the entire model have to be reproduced?" | No: REQ-SRC-060 to 066; Design, "Generations" |
| "we cant hang ... still need to return search results while indexing/embeddings are calculating" | REQ-SRC-042, 046, 047, 081, 110 to 115, 117, 119, 120; Design, "Processes" |
| "support 10s or 100s of GBs ... v0.1 can be 10s of GBs" | REQ-SRC-080 to 084; Design, "Scale" |
| "runtime i defer to you" | D7141-110; Design, "Model supply" |

Before this RFC, search was [RFC-0001](0001-architecture.md)'s REQ-UI-030,
031, 032 and 046 over [RFC-0002](0002-data-model-provenance-dedup.md)'s
contentless `record_fts`, with a 2 s bound (REQ-SEC-060); RFC-0002
REQ-PRV-061 asks that every catalogued field be searchable or filterable.
Research 7141-61 section 11 lists what each decision implies for search;
"Changes other documents need" carries each implication. Also built on:
D7141-024 and 061 (no network but updates), 038 (claims), 047 and 116
(one library; a derived search index in its own subdirectory), 058 and
083 (TypeScript only), 060 (WCAG 2.2 AA), 069 and 070 (approval and age
rule), 094 and 117 (pins; the model's pin moves only by a release
decision), 009 and 002 (open source, MIT) and 088 (a handful of real
sessions for local QA).

Numbers below are labelled **measured** (with the note and section that
measured them), **estimate** (arithmetic on measured figures) or
**target** (a bound this RFC sets, with the spike that confirms or moves
it, Design, "Spikes").

## Requirements

IDs are `REQ-SRC-001` and up, an area this RFC declares, and `REQ-SEC-450`
to `499` (approved by the session commander, 2026-12-09). Every
requirement is for v0.1 unless it names v0.2.

Terms:

| Term | Meaning |
|------|---------|
| Searchable record | a record of a newest parse (RFC-0002 REQ-PRV-043) that is present in `viewsesh.db` |
| Search role | what a field of an adapter's field map holds for search (the RFC-0003 item of "Changes other documents need"): `text` (user and assistant message text, thinking text), `tool` (tool-call arguments and tool output), `harness` (harness payloads: system, attachment, progress and API-log text) or `none` (IDs, hashes, numbers, base64 and binary values, and metadata, which filters reach) |
| Record text, tool text, harness text | the text of a record's fields of that search role, joined in field order with one blank line |
| Base64 run | 256 or more consecutive characters of the base64 or base64url alphabet, padding included |
| Keyword index | RFC-0002's `record_fts`, in `viewsesh.db` |
| Search index | `index/search.db` and `index/search.lock`, with their journal files, in the library's `index/` subdirectory: derived data (D7141-116; Design, "The search index file") |
| Search process, query worker | the app process that answers every search, and its worker thread that runs the semantic leg (Design, "Processes") |
| Index process | the app process that embeds records and builds the keyword helpers |
| Core utility process | RFC-0001's utility process, which runs the core's writing jobs |
| Generation | the vectors of one embedding model, tokenizer and input rule (Design, "Generations") |
| Mark | a generation's high-water record ID: every record with a lower or equal ID has been examined for it |
| Coverage | of a generation, the searchable records it has examined, of all searchable records |
| Floor | a generation's lowest rescored score that a semantic result may have, set from spike S4 |
| Runtime epoch | an integer in the model manifest that a pull request raises when a runtime change moves vectors past REQ-SRC-065's tolerance |
| Tiers | T0 exact, T1 variants, T2 spelling, T2' near spellings (Design, "Keyword leg") |
| Leg | the keyword leg (tiers and filters) or the semantic leg |
| Reference machine | RFC-0001's |

### Keyword search

| ID | Requirement (EARS) |
|----|--------------------|
| REQ-SRC-001 | When a user searches, viewsesh shall run tier T0: the query's terms, each an FTS5 string literal, against the keyword index (`unicode61 remove_diacritics 0`, case folded), over searchable records only. [property] |
| REQ-SRC-002 | The query mapper shall accept quoted phrases, `-word` exclusion, `OR` or `\|` between terms, `word*` prefixes and the filter operators of REQ-SRC-100 and 101, turn every other character into string-literal text, strip C0 control characters, and drop each term that holds no token; if no positive term or filter remains, then it shall refuse the query with a message and run nothing. [property] |
| REQ-SRC-003 | When T0 runs and the vocabulary helpers are built (REQ-SRC-008), viewsesh shall also run tier T1, in which each query word matches the vocabulary terms sharing its accent-folded key or its Porter-stemmed key, at most 32 of them, chosen by document count descending, then by term, and shall label each result found only by T1 with the variants it matched. [property] |
| REQ-SRC-004 | For each query word of 4 or more characters that is not a vocabulary term, tier T2 shall find the vocabulary terms of 4 or more characters with no digit within an edit distance, transpositions counted as one edit, of 1 for a word of 4 to 7 characters and 2 for a longer word, ordered by edit distance, then by document count descending, then by term. [property] |
| REQ-SRC-005 | If T0 and T1 find nothing and T2 has a suggestion for a word, then viewsesh shall run the query with each such word replaced by its first suggestion and say `Showing results for <corrected query>. Search instead for <query>`, the second part a control that runs the query as typed; if T0 or T1 found results and T2 has a suggestion, then it shall offer `Did you mean: <corrected query>?` as a control. [example] |
| REQ-SRC-006 | Where the setting `search.nearSpellings` is on, viewsesh shall add to the query, as tier T2', the T2 candidates of every query word of 4 or more characters with no digit, whether or not the word is a vocabulary term, and label each result found only by T2' with the spellings it matched. [example] |
| REQ-SRC-007 | The keyword index shall hold each record's record text, tool text and harness text in three columns, `text`, `tool` and `harness`, each with every base64 run removed, and an `unparsed` record's bytes, decoded as UTF-8 with invalid sequences skipped and base64 runs removed, in its `harness` column. [property] |
| REQ-SRC-008 | The index process shall build the vocabulary helpers in the search index (terms of at most 63 bytes, their accent-folded and stemmed keys and document counts, and a trigram index of the terms of 4 or more characters with no digit), and bring them up to date after each change to the keyword index; until they are first built, a search shall run T0 alone and say that word forms and spelling suggestions are not yet available. [example] |
| REQ-SRC-009 | While the user types in the search field, the app shall offer at most 8 completions of the last word, vocabulary terms of 4 or more characters with no digit, by document count, and never a past query. [example] |

### Filters

| ID | Requirement (EARS) |
|----|--------------------|
| REQ-SRC-100 | The search shall offer filters by harness, session, kind, role, parsed instant (after and before, in the display zone of RFC-0001 REQ-UI-043) and keyword-index column, as controls and as the operators `harness:`, `session:`, `kind:`, `role:`, `after:`, `before:` and `in:` (`text`, `tool` or `harness`). [example] |
| REQ-SRC-101 | Where a query term has the form `<field>:<value>` and `<field>` is the ID of a field its adapter catalogues (RFC-0002 REQ-PRV-017), viewsesh shall keep only records in which that field is present with that value: equal or, for `<value>*`, starting with it, for a value stored as written, and equal by SHA-256 for a value stored as its hash (RFC-0002 REQ-STO-033). [property] |
| REQ-SRC-102 | A term of the form `<name>:<value>` whose name is neither an operator of REQ-SRC-100 nor a catalogued field ID shall be searched as text. [property] |
| REQ-SRC-103 | Filters shall apply to both legs, and each result list shall state the filters applied and, where a filter removed semantic candidates, that it did. [example] |
| REQ-SRC-104 | A query of filters alone shall list matching records most recently added first, reading record-ID chunks within REQ-SRC-084's bound; at the bound it shall say how far back it has read and offer Continue, each continuation a further step within that bound. [example] |
| REQ-SRC-105 | Every catalogued field present in a searchable record shall be found by a keyword search for its text, where its search role is `text`, `tool` or `harness`, or by REQ-SRC-101's filter. [property] |

### Results and show in context

| ID | Requirement (EARS) |
|----|--------------------|
| REQ-SRC-010 | Each result shall show its session's harness and native session ID (or `none`), the record's locator, kind and role, its time as RFC-0001 REQ-UI-020 shows it, a snippet, and one label per method that found it, each a `RenderValue` (RFC-0001 REQ-UI-008), the labels derived values with their method IDs (Design, "Fusion"). [example] |
| REQ-SRC-011 | A snippet shall show at most 200 characters of the record's text, tool text or harness text around its first keyword match, or of its best semantic window, as plain text through the text renderer with the markers of RFC-0001 REQ-UI-026, 027 and 051, never as Markdown or HTML, and shall mark each matched word with a design-token style and with text that assistive technology reads. [property] |
| REQ-SRC-012 | Records that share a record hash in versions of one session shall be one result, pointing at the version the session view opens (RFC-0001 REQ-UI-052), else at the version with the smallest version key, and stating how many other versions hold it. [property] |
| REQ-SRC-013 | When a user opens a result, the app shall open its session at the result's version with the record in view and focused, mark its matched words or its semantic window, and offer Next Result and Previous Result commands that move through the result list in the session view. [example] |
| REQ-SRC-014 | Each result shall offer Context, which shows in the result list the k records before and after it in its transcript and version, in source order, as snippets, k from 1 to 10 (default 2). [example] |
| REQ-SRC-015 | Where semantic search is on and a result's record has a vector, the result shall offer More Like This, which runs the semantic leg with the vector of the record's first window as the query and labels each result it finds "more like this". [example] |
| REQ-SRC-016 | The search shall offer a scope, the library (the default) or the open session, and an order, relevance (the default) or newest first by parsed instant, records with no parsed instant last, ties by record row hash. [example] |
| REQ-SRC-017 | If a search finds nothing, then the app shall say `no match by <methods>`, naming each method that ran and, where semantic search is on, the coverage of the generation that answered, and never that the text is absent. [example] |
| REQ-SRC-018 | Each result list shall state, as a status message (RFC-0011 REQ-UI-210), its number of results and the methods that ran and, where semantic search is on, `semantic index: <n> of <N> records (<p>%)` for the generation that answered. [example] |
| REQ-SRC-019 | Every search control (the field, filters, scope, order, each result, Context, More Like This, the "did you mean" and "search instead" controls, Next Result and Previous Result) shall be operable by keyboard alone, and every method label shall be text, never colour alone. [example] |
| REQ-SRC-106 | The search field's completions shall follow the WAI-ARIA combobox pattern with a listbox popup: Down and Up move through them, Enter takes one, Escape closes them, and focus stays in the field. [example] |
| REQ-SRC-107 | When the user ranks late semantic results in (REQ-SRC-032) or runs More Like This, focus shall move to the first result of the new list, and Back or Escape shall restore the previous list with focus on the result that had it. [example] |

### Semantic search (alpha)

| ID | Requirement (EARS) |
|----|--------------------|
| REQ-SRC-020 | Where the setting `search.semantic` is on, viewsesh shall run the semantic leg for each search: embed the query with the bundled model, take the answering generation's candidate count of vectors (400 until spike S4 sets it) nearest to it by Hamming distance between binary codes, rescore them by the dot product of int8 vectors, and keep at most 200 searchable records whose best window's score is at or above the generation's floor. [example] |
| REQ-SRC-021 | While `search.semantic` is off, viewsesh shall load no model, embed nothing, run no semantic leg and show no semantic label, and shall keep the search index's vectors as they are; a change of the setting shall take effect without a restart. [example] |
| REQ-SRC-022 | Every semantic result, More Like This control and coverage statement shall carry the label "semantic (alpha)". [example] |
| REQ-SRC-023 | viewsesh shall embed only record text, never tool text, harness text, base64 runs or a record's bytes, and a record with no record text shall get no vector. [property] |
| REQ-SRC-024 | A record text of at most 512 model tokens shall be one input; a longer one shall be split into consecutive windows of 256 tokens, at most 64 per record, and a record cut at 64 windows shall be labelled "partly embedded" in its results. [property] |
| REQ-SRC-025 | viewsesh shall embed each distinct record text once per generation, keyed by the SHA-256 of its UTF-8 bytes, and map every record with that text to those vectors. [property] |
| REQ-SRC-026 | viewsesh shall embed at most the first 128 tokens of a query and, when it cuts a query, say so in the result list. [example] |
| REQ-SRC-027 | If the bundled model, tokenizer or runtime fails to load or fails its check (REQ-SEC-450), then viewsesh shall run the keyword leg alone, say that semantic search is unavailable and why, and keep every other function working. [example] |
| REQ-SRC-028 | The About view and `viewsesh --version` shall name the bundled model's repository and commit, its licence, the tokenizer and the runtime with their versions. [example] |
| REQ-SRC-029 | The Settings view shall show the search index's size on disk and offer Remove Search Index, which after confirmation deletes the `index/search.db` files and, while the app runs, builds a new search index. [example] |
| REQ-SRC-116 | While `search.semantic` is on, the search process shall load the model when it starts and when the setting turns on, not at the first search. [example] |
| REQ-SRC-118 | The macOS release smoke (RFC-0008 REQ-BLD-062), on the artifact REQ-BLD-065 signs and notarizes, shall embed the committed synthetic set with each bundled model in the app's utility process, fail unless every embedding has its golden SHA-256, and run one semantic search. [example] |

### Ranking

| ID | Requirement (EARS) |
|----|--------------------|
| REQ-SRC-030 | viewsesh shall rank results in two groups, the records found by T0 first, then every other record, each group ordered by the reciprocal rank fusion score, the sum over the keyword list (T0, then T1, then T2' or the corrected query of REQ-SRC-005, by BM25 with Design's column weights within each tier) and the semantic list of 1/(60 + rank), where rank is a record's place in that list among the group's records only, a record absent from a list adding nothing for it, ties by record row hash. [property] |
| REQ-SRC-031 | viewsesh shall show and store no BM25, similarity or fusion score; a result shows its labels and its place in the list. [example] |
| REQ-SRC-032 | The keyword leg shall never wait for the semantic leg: the app shall show results at the earlier of 250 ms (target) after the keyword leg completes and REQ-UI-032's 500 ms deadline; when semantic results arrive later, it shall offer them in a status message, "Results by meaning ready", whose control ranks them in, and shall never reorder results already shown without the user's action. [example] |
| REQ-SRC-033 | For the same query, options, library snapshot and search index, the completed fused list (both legs finished) shall hold the same results in the same order on every run. [property] |

### Search process

| ID | Requirement (EARS) |
|----|--------------------|
| REQ-SRC-110 | In the app, every search (both legs, filters, fusion, snippets, Context and More Like This) shall run in the search process, an Electron `utilityProcess` at normal priority that the main process starts with the app, and the core utility process shall answer no search. [example] |
| REQ-SRC-111 | The search process shall open `viewsesh.db` and the search index read-only, on connections of its own, take neither `viewsesh.lock` nor `index/search.lock`, read only committed snapshots, and write no file other than the product log records that RFC-0001 REQ-SEC-020 routes. [example] |
| REQ-SRC-112 | While an ingest, reparse, migration or other writing job runs, or the index process embeds, a search shall read a committed snapshot on the search process's own read-only connection, and RFC-0001 REQ-UI-032's first-page bound shall hold. [example] |
| REQ-SRC-113 | The search process shall run the semantic leg (query embedding, scan and rescoring) in its query worker, a worker thread, so that the keyword leg never waits on WebAssembly; embedding records shall never run in the search process. [example] |
| REQ-SRC-114 | If the search process exits unexpectedly, then the main process shall report the search that was running as failed and start a new search process, and after three unexpected exits within 60 s stop and say that search is unavailable; such an exit shall write no custody entry and interrupt no writing job. [example] |
| REQ-SRC-115 | If the query worker exits or fails, then the search process shall run the keyword leg alone, say that semantic search is unavailable and why, and start a new query worker, at most three times within 10 min. [example] |
| REQ-SRC-119 | The search process shall compare the first custody entry hash the search index records with `viewsesh.db`'s when it opens the index and whenever `PRAGMA data_version` on either changes; if they differ, it shall run T0 and the filters alone, use no vector and no vocabulary helper, and say why, until the index process records the new binding (REQ-SRC-051). [example] |
| REQ-SRC-120 | When the app opens another library (a location change, RFC-0001 REQ-UI-018; an opened hand-over, REQ-UI-062 and 071; a library first created at another location, REQ-UI-067 and REQ-STO-001), the main process shall stop the index process and start the search process on the new library before the next search runs. [example] |

### Index and indexing

| ID | Requirement (EARS) |
|----|--------------------|
| REQ-SRC-040 | viewsesh shall keep vectors and vocabulary helpers only in the search index, never in `viewsesh.db`, whose only search structure is the keyword index. [example] |
| REQ-SRC-041 | The search index shall be in no content root, custody root, custody entry, hand-over, export or verification, and deleting it shall lose nothing that viewsesh cannot rebuild from `viewsesh.db`. [example] |
| REQ-SRC-042 | In the app, embedding records and building vocabulary helpers shall run only in the index process, an Electron `utilityProcess` that the main process starts at the lowest OS priority, never in the main process, a renderer, the core utility process or the search process. [example] |
| REQ-SRC-043 | The index process shall open `viewsesh.db` read-only, take no writer lock (RFC-0002 REQ-STO-020), read only in short read transactions (REQ-STO-024), and write the search index only while it holds `index/search.lock`. [example] |
| REQ-SRC-044 | The index process shall examine records in ascending record ID above the generation's mark, in batches, and commit each batch's vectors, text map and new mark in one transaction, so that a stop at any point loses at most one batch and stores no vector twice. [property] |
| REQ-SRC-045 | The index process shall look for records to index when it starts and when the main process reports that a writing job finished or that the search process saw another process's commit (`PRAGMA data_version` on `viewsesh.db`, checked every 10 s); with nothing to index for 60 s, it shall exit, and the main process shall start it again at the next such report, at Resume or when `search.semantic` turns on. [example] |
| REQ-SRC-046 | The index process shall size each batch so that its embedding takes at most 2 s (target, spike S2) on the machine that runs it, and pause, quit and a setting change shall take effect within one batch. [example] |
| REQ-SRC-047 | While a generation builds, searches shall use it and state its coverage, and no search shall wait for indexing. [example] |
| REQ-SRC-048 | The app shall show indexing progress as a status message (RFC-0011 REQ-UI-210), records examined of searchable records for the generation that builds, with Pause and Resume; a pause shall persist across restarts in the setting `search.indexingPaused` and stop embedding within one batch. [example] |
| REQ-SRC-049 | When a reparse writes a new parse (RFC-0002 REQ-PRV-042, 065), its records shall be indexed as new records, each record text already embedded reusing its vectors (REQ-SRC-025). [property] |
| REQ-SRC-050 | Every result shall be a searchable record at the search's read snapshot of `viewsesh.db`; search-index rows of any other record shall never become results. [property] |
| REQ-SRC-051 | The search index shall record the hash of the library's first custody entry and, with each committed batch, the custody head it read; if, when the index process or `viewsesh index` opens it, the library's custody log lacks that first entry or that head, or the largest record ID in `viewsesh.db` is below a generation's mark, then that process shall, under `index/search.lock`, keep the vectors and codes of every generation whose key equals the build's, rebuild the text map, marks and helpers, embed only texts a generation lacks, and log why. [example] |
| REQ-SRC-052 | If the index process exits unexpectedly, then the main process shall start it again after 5 s, 30 s and 5 min, and after a third unexpected exit within 10 min stop, say that indexing stopped, keep search working on the index as built, and write no custody entry. [example] |
| REQ-SRC-053 | A CLI `ingest` or `reparse` shall write the keyword index (REQ-SRC-007) and embed nothing; the app's index process or the CLI `index` command embeds what it added. [example] |

### Generations

| ID | Requirement (EARS) |
|----|--------------------|
| REQ-SRC-060 | Each generation shall record its model repository and full commit, the path, size and SHA-256 of each model file, the tokenizer file's SHA-256, the quantization, the dimensions, the input rule, the chunking rule, the query and document templates, the floor, the runtime epoch, its state (`building`, `ready`, `retired`) and its creation time; each batch shall record the runtime's name and version, the tokenizer library's name and version, and the runtime's thread count. [example] |
| REQ-SRC-061 | viewsesh shall start a new generation only when the build's generation key (Design, "Generations") differs from that of every generation in the search index, never for a runtime version alone. [example] |
| REQ-SRC-062 | Searches shall use the newest `ready` generation whose model files the build carries and whose runtime epoch equals the build's, else the newest `building` one, with its coverage. [example] |
| REQ-SRC-063 | When a generation becomes `ready`, viewsesh shall mark every older generation `retired` and delete its vectors in the background. [example] |
| REQ-SRC-064 | A release that changes the generation key by a new model shall also bundle the previous release's model files, so that the previous generation keeps answering while the new one builds; a library whose only generation the build cannot use (REQ-SRC-062) shall be answered by the new generation, with its coverage. [example] |
| REQ-SRC-065 | If a pull request changes the runtime's or the tokenizer's version, then CI shall embed the committed synthetic set at one thread and fail unless every embedding has its golden vector's SHA-256 or, where one differs, every embedding has a cosine similarity of at least 0.999 (target, spike S5) with its golden vector, or the pull request raises the runtime epoch. [example] |
| REQ-SRC-066 | A record's provenance panel (RFC-0001 REQ-UI-022) shall name, for each of its vectors, the generation and the runtime version, tokenizer library version and thread count of the batch that embedded it. [example] |

### Deletion readiness

| ID | Requirement (EARS) |
|----|--------------------|
| REQ-SRC-070 | The search index shall key each vector by generation, text SHA-256 and window, map each record ID to its text SHA-256, and index both the map by text and the binary-code slots by text and window, so that removing a record takes its map row and, when no record still uses that text, its vectors and code slots, each by index lookup, with no rebuild and no scan. [property] |
| REQ-SRC-071 | The vector index shall offer add, delete, search and compact; delete and compact shall pass their tests in v0.1, where viewsesh uses them only for retired generations and for records of superseded parses. [property] |
| REQ-SRC-072 | The search index shall keep, per generation, a deletion mark (0 in v0.1); where the library keeps a log of deleted records (v0.2), the index process shall apply each deletion above the mark in the transaction that raises it. [example] |
| REQ-SRC-073 | When a record leaves the keyword index (FTS5 contentless delete), the next update of the vocabulary helpers shall drop each term whose document count is 0. [property] |
| REQ-SRC-074 | The search index shall be written with `PRAGMA secure_delete` on, so a deleted row's bytes do not stay in free pages. [example] |

### Scale and responsiveness

| ID | Requirement (EARS) |
|----|--------------------|
| REQ-SRC-080 | viewsesh shall meet this RFC's requirements on a library of 50 GB of distinct-line content (target for v0.1's tens of GB, D7141-114), tested on a generated library with the text shares of spike S6. [example] |
| REQ-SRC-081 | While the index process embeds, RFC-0001 REQ-STO-002's main-process lag bound and REQ-UI-032's first-page bound shall hold. [example] |
| REQ-SRC-082 | On the reference machine with 2,000,000 vectors in the answering generation and the index process embedding, the semantic leg (query embedding, scan and rescoring) shall finish within 1 s at p95 (target, spike S3). [example] |
| REQ-SRC-083 | If a keyword query's estimated match count, the smallest document count among its required terms, exceeds 20,000 (target, set on the reference machine), then viewsesh shall show the 50 matches most recently added first, labelled "most recently added, ranking", rank the matches in record-ID chunks until REQ-SRC-084's bound, then say the ranking is incomplete and offer Continue Ranking, each continuation a further step within that bound. [example] |
| REQ-SRC-084 | A search shall check its clock between bounded steps (record-ID chunks of the keyword leg, blocks of binary codes) and, at RFC-0002 REQ-SEC-060's 2 s bound, stop, show the results found so far and name each leg that did not finish. [example] |
| REQ-SRC-117 | When a search's semantic leg must first load the model (the CLI's `search`, or an app search before REQ-SRC-116's load ends), the leg's 2 s bound (REQ-SRC-084) shall start when the load ends; a load that takes more than 10 s (target, spike S3) shall leave that search's semantic leg unavailable, saying why; `search` shall state the load time on standard error. [example] |

### Command line

| ID | Requirement (EARS) |
|----|--------------------|
| REQ-SRC-090 | The CLI shall provide `search <query>` with `--semantic`, `--no-semantic`, `--session <selector>` (RFC-0002, "Adapter upgrades"), `--newest`, `--limit <n>` (default 20, at most 1,000), `--context <k>`, `--near-spellings`, `--model-dir <dir>` and `--json`, and `index` with `--model-dir <dir>` and `--wait <seconds>`; the query takes REQ-SRC-100's and 101's operators. [example] |
| REQ-SRC-091 | `search` shall print each result's fields of REQ-SRC-010, its snippet under RFC-0001 REQ-CLI-005, and the statements of REQ-SRC-017, 018 and 103, and with `--json` JSON lines with a versioned schema. [example] |
| REQ-SRC-092 | Without `--semantic` or `--no-semantic`, `search` shall follow `search.semantic` in `settings.json`; with semantic search on, it shall embed the query in its own process, wait for both legs within REQ-SRC-084's bound, answer from the search index as built, state its coverage, and embed no record. [example] |
| REQ-SRC-093 | `index` shall bring the vocabulary helpers up to date and, while `search.semantic` in `settings.json` is on, embed every searchable record the answering generation has not examined, holding `index/search.lock`; if it cannot take that lock within `--wait <seconds>` (default 0), then it shall exit 4 and change nothing; if that setting is on and no checked model is available, then it shall update the helpers, exit 3 and name the reason. [example] |
| REQ-SRC-094 | The packaged CLI shall use the app's bundled model; the npm CLI shall use a model only from `--model-dir <dir>` after checking every file against the model manifest it carries (REQ-SEC-450), its `--help` naming the two sources (the mirror prerelease's assets, or an installed app's model directory); with no checked model, `--semantic` shall exit 3 naming the reason, while a search without it runs the keyword leg and says on standard error that semantic search is unavailable. [example] |
| REQ-SRC-095 | `search` shall exit 0 whether or not it finds a result, 2 for a usage error or a refused query (REQ-SRC-002), and otherwise as RFC-0001 REQ-CLI-004 says, and shall write nothing to the library or the search index; if the search index fails its checks, it shall run T0 and the filters alone and say why. [example] |

### Security

| ID | Requirement (EARS) |
|----|--------------------|
| REQ-SEC-450 | Before it uses a model, viewsesh shall check each model and tokenizer file's size and SHA-256 against the model manifest compiled into the build, and refuse a model with any difference or a missing or extra file. [example] |
| REQ-SEC-451 | The build shall fetch model files only from the manifest's Hugging Face `resolve` URL at its full commit or from the project's mirror release asset, stream each through SHA-256, fail on any difference, and fetch no file the manifest does not list. [example] |
| REQ-SEC-452 | Model, tokenizer and WebAssembly files shall load only from paths inside the app bundle or a CLI `--model-dir`, the runtime receiving its WebAssembly module as bytes read from there, never from a URL; each worker thread shall replace the network globals before it loads other code (RFC-0001 REQ-SEC-032); and indexing and searching shall open no network connection and make no DNS query. [example] |
| REQ-SEC-453 | No product module shall import `onnxruntime-node`, `@huggingface/transformers` or any other native inference addon in v0.1 (D7141-110). [example] |
| REQ-SEC-454 | For any record, viewsesh shall tokenize at most the first 1 MiB of its record text and embed at most 64 windows, and the index process and the query worker shall each stay under the memory bound spike S2 records here (target 1 GiB). [property] |
| REQ-SEC-455 | The `SearchIndex` module shall open the search index with defensive mode on and `trusted_schema` off; if its `application_id` is not `0x76737263` (ASCII `vsrc`) or its schema differs from the one its migrations build, then the search process and `search` shall not use it (REQ-SRC-095), and only the index process or `index`, under `index/search.lock`, shall set it aside as `index/search.db.refused`, in place of any earlier one, log it, and build a new one. [example] |
| REQ-SEC-456 | viewsesh shall write no query text, snippet, record text or vector to a product log, `settings.json` or the search index, other than the vectors and vocabulary helpers REQ-SRC-040 places there; logs name a search only by its legs' counts and durations. [example] |
| REQ-SEC-457 | The query mapper's output shall reach FTS5 only as one bound `MATCH` parameter built from quoted string literals and the operators of REQ-SRC-002, and filter values only as bound parameters. [property] |

## Design

### Processes

```text
main process     starts the search and index processes, sets the index
                 process's priority, reports finished writing jobs
core utility     writing jobs (RFC-0001, RFC-0002); answers no search
search process   normal priority, read-only: keyword leg, filters,
                 fusion, snippets, Context; restarted on exit
  query worker   worker thread: query embedding, binary scan, rescoring
index process    lowest priority: vocabulary helpers and embeddings;
                 reads viewsesh.db read-only; the only index/search.db writer
CLI search       both legs in its own process; writes nothing
CLI index        the index process's work, under index/search.lock
```

**Why a search process.** The core utility process runs ingests on
synchronous `node:sqlite`, and an FTS5 insert can run an automatic segment
merge that grows with the index (inferred from FTS5's `automerge` and
`crisismerge`; not measured), which no yield between steps can bound. A
process of its own reads committed WAL snapshots, which a writer never
blocks (RFC-0002 REQ-STO-040, 041), so a search during an ingest, reparse
or migration costs what it costs on an idle library (REQ-SRC-112), and
spike S3 sets latency targets only. Its crash touches no custody record
and stops no writing job (REQ-SRC-114).

**Bulk and query embedding.** Records embed in the index process at the
lowest OS priority (REQ-SRC-042); a query must embed where it is
answered, at normal priority: OS priority is per process, so a query
embedded in the index process would wait at the lowest priority under
load, and the index process could not exit when idle. The query worker
keeps WebAssembly off the keyword leg's thread (REQ-SRC-113, 115). The
cost is a second model copy while the index process runs (estimate: the
97.9 MB int8 file plus the runtime's arena, measured by spike S2); the
index process exits when idle (REQ-SRC-045). The main process sets it
to the lowest priority `os.setPriority` offers on each OS (REQ-SRC-042's
test reads it back). It embeds at one thread, at which spike S1
measured bit-identical embeddings across platforms, unless S2 shows more
threads worth it and S5 shows they keep the bits; never more than half
the logical CPUs, and 1 under the CLI's permission model (RFC-0001
REQ-SEC-021).

### The search index file

`index/search.db` sits in the library's own `index/` subdirectory, in WAL
mode, with `application_id` `0x76737263` (ASCII `vsrc`), its own
`user_version` and migrations, `secure_delete` on, and its own writer
lock, `index/search.lock`, locked as RFC-0002's `viewsesh.lock` is. Only
the `SearchIndex` module in `packages/core` opens them, through SQLite,
with RFC-0002 REQ-SEC-061's owner-only modes. One directory holds all
derived index files, so backups and content indexers can skip it while
every evidence file stays backed up; which markers tell them to (Linux
`CACHEDIR.TAG`, a macOS backup exclusion, Windows' not-content-indexed
attribute) is the directories and logging RFC's decision (mission
7141-69; Unresolved question 8), not this RFC's.

**D7141-047 and P3.** D7141-047 makes the library one SQLite database that
stores each distinct line once; D7141-116 reads it as the evidence store
and lets a derived, rebuildable search index live in a separate file
(REQ-SRC-041). `index/search.db` is that file: it holds vectors, keys and
vocabulary terms of at most 63 bytes (within RFC-0002 REQ-STO-014 and
033), no line and no record, so nothing is stored twice (P3).

Tables in `viewsesh.db` would need the library writer lock for each batch
(RFC-0002 REQ-STO-020), tie each index change to an evidence-schema
migration the user confirms (REQ-SEC-087), and put derived data into
hand-overs. The costs of a second file: its own checks (REQ-SEC-455), and
rows that refer to `viewsesh.db` record IDs, filtered at query time
(REQ-SRC-050) and re-mapped, vectors kept, when the binding check fails
(REQ-SRC-051).

```text
meta(key PRIMARY KEY, value)           first custody entry hash, schema
generation(id, key_hash UNIQUE, model_repo, model_commit, files,
           tokenizer_sha256, quantization, dims, input_rule, chunk_rule,
           query_template, doc_template, floor, runtime_epoch, state,
           created_utc, mark, deletion_mark)
batch(generation_id, seq, mark, custody_seq, custody_hash, runtime,
      runtime_version, tokenizer_lib, tokenizer_lib_version, threads,
      examined, embedded, utc)
text_map(generation_id, record_id, text_sha256 NULL, windows, partial,
         PRIMARY KEY (generation_id, record_id))
         INDEX (generation_id, text_sha256)
vector(generation_id, text_sha256, window, int8,
       PRIMARY KEY (generation_id, text_sha256, window))
code_block(generation_id, block, codes, live,
           PRIMARY KEY (generation_id, block))
code_slot(generation_id, text_sha256, window, block, slot,
          PRIMARY KEY (generation_id, text_sha256, window))
term(term PRIMARY KEY, docs, folded, stem)
term_trigram(trigram, term)
helper_state(record_id_max, built_utc)
```

Binary codes (48 bytes for 384 dimensions) are packed 4,096 to a
`code_block` with a live bitmap; int8 vectors (384 bytes) are read only
for a query's candidates.

### Keyword leg

Research 7141-61 section 8 designed the tiers and probed them on both
runtimes (measured, synthetic text); 20,000 hostile generated inputs to
the mapper gave 0 errors.

| Tier | Forgives | How | Label (method ID) |
|------|----------|-----|-------------------|
| T0 exact | capitalization (Unicode 6.1 case folding) | the mapped query on `record_fts` | "exact" (`search-exact-v1`) |
| T1 variants | accents (`cafe`, `café`) and English word forms (`connect`, `connected`) | each word becomes an `OR` of at most 32 terms sharing its folded or Porter-stemmed key | `word forms: <terms>` (`search-variants-v1`) |
| T2 spelling | `recieve` to `receive` | trigram candidates from `term_trigram`, then edit distance (REQ-SRC-004) | `spelling: <term> (<n> edits)` (`search-spelling-v1`) |
| T2' near spellings, opt-in | records that themselves misspell a word | T2's candidates for every word added to the query (REQ-SRC-006) | `near spellings: <terms>` (`search-near-spelling-v1`) |

- **Columns.** `record_fts` gets `text`, `tool` and `harness` columns
  (REQ-SRC-007): `in:` filters by column, and BM25 weighs them 2.0, 1.0
  and 0.5 (target, tuned on synthetic relevance fixtures), since harness
  payloads repeat system prompts and tool definitions that would crowd out
  message text. Base64 runs are left out: base64 is 9.4% of line bytes
  (measured, spike S6 section 3) and splits into random terms (inferred,
  S6 section 8).
- **Helpers.** The index process builds `term` and `term_trigram` from
  `fts5vocab` and keeps them current by a merge of the sorted vocabulary
  with `term` (REQ-SRC-008, 073); 548,040 terms took 0.9 s and 35 MB
  (measured, research 7141-61 section 8, synthetic), and S6 estimates
  130,000 to 400,000 terms of message and tool text for the corpus
  (estimate). Over half of the tool-text terms hold a digit (measured, S6
  section 5), so T2 and completions use only terms of 4 or more characters
  without one, which also keeps most secret-like tokens out of
  completions (D7141-043).
- **Filters.** Built-in filters read the matched records' `record` and
  `session` columns; `<field>:<value>` reads the catalogued value from the
  record's columns or `record.meta`, by hash for values stored as hashes
  (REQ-SRC-101). Alone, filters read record-ID chunks newest first and,
  at tens of GB, reach the 2 s bound and offer Continue (REQ-SRC-104);
  spike S3 times a rare value over 50 GB, and a field index in
  `index/search.db` is a v0.2 option. The semantic leg filters its
  candidates, so a narrow filter can leave few semantic results
  (REQ-SRC-103).
- **Limits.** Unicode 6.1 simple folding (`Straße` and `STRASSE` stay
  different); no word search inside Chinese, Japanese or Thai runs;
  Porter stems English only; suggestions come only from the library's own
  vocabulary (research 7141-61 section 8). RFC-0001's raw FTS5 "advanced
  syntax" is dropped (Alternatives).

### Semantic leg

- **Model.** granite-embedding-97m-multilingual-r2, int8, 384
  dimensions, Apache-2.0 with a LICENSE file in its repository, 97.9 MB
  (measured, research 7141-61 section 4); granite-embedding-small-english-r2
  (52.5 MB) is the fallback if spike S2 shows it too slow (D7141-109).
- **Runtime.** `onnxruntime-web` 1.31.1's Node build, WebAssembly only,
  one thread, with `@huggingface/tokenizers` 0.2.0 (D7141-110). Spike S1
  of mission 7141-67 (research 7141-67, in its pull request) ran all three
  models with it under `node --permission` on Node 24.22.3 and 26.13.1
  and in Electron 45.6.2's utility process, on macOS 27 (M5 Max), Ubuntu
  24.04 and 26.04 (x64 and arm64), `windows-2025` and `windows-11-arm`,
  and saw 0 network sockets on macOS and Linux (measured). Its `.wasm` is
  14.8 MB. Each package needs its tool evaluation and Phase 2 approval
  (D7141-069, RFC-0004 REQ-SEC-151); `onnxruntime-web` declares two stale
  dependencies it does not use, a yellow flag for its record (S1).
- **Input and chunking.** Natural-language text is 2.8% of line bytes;
  tool output 24.8%, tool-call arguments 3.4%, base64 9.4%, harness
  payloads 28.2% (measured, S6 section 1), so embedding record text alone
  keeps the work small. Half of all texts have 44 tokens or fewer, 13%
  exceed 512, the longest 12,713 (measured, S6 section 4). Spike S4 may
  add window overlap or case folding (the model is cased), which changes
  the generation key.
- **Candidates.** Binary codes keep 93.79% of retrieval quality for
  all-MiniLM-L6-v2 but 74.77% for e5-base-v2 when rescoring the top 400
  (measured by Hugging Face, research 7141-61 section 7), so S4 sets the
  candidate count and the floor for the chosen model. The query worker
  keeps the answering generation's code blocks in memory (96 MB for
  2,000,000 vectors, estimate), re-reading newer blocks when
  `data_version` on `index/search.db` changes.
- **Reproducibility.** At one thread, embeddings had identical SHA-256s
  across all 83 runs per model on every platform S1 ran (measured), so
  the same text embeds to the same vector there; across thread counts it
  is unknown until spike S5. Each vector names the runtime and thread
  count that made it (REQ-SRC-066). Nothing more is claimed ("Security
  and privacy", "Claims").

### Fusion

Reciprocal rank fusion (Cormack, Clarke and Büttcher, SIGIR 2009; 60 is
Elasticsearch's documented default; research 7141-61 section 8) uses ranks
only, so BM25's scale, which changed between SQLite 3.53.2 and 3.54.1 for
the same row (measured, research 7141-61 section 8), never meets the
similarity scale. T0's records form the first group, so literal hits lead
for evidence work (research 7141-61 section 12, D7141-038); ranks in the
second group are counted among that group only, so word forms are not
pushed below every semantic result by the T0 hits above them. The labels
are derived values whose method IDs the methodology lists, with
`search-filter-v1`, `search-semantic-v1`, `search-more-like-this-v1`,
`search-fusion-rrf-v1` and `search-collapse-v1` (REQ-SRC-012) beside the
tiers'.

### Show in context

Snippets are built in TypeScript from record bytes, since `snippet()`
returns NULL on a contentless table (research 7141-61 section 8); matches
are marked as an overlay that changes no rendered text. Context reads
neighbouring records by `seq` with no index; More Like This finds records
near in meaning; T1 and T2 find words near in form and spelling. A grown
session's versions share most lines (RFC-0002 REQ-DED-002), so each
record hash appears once per session (REQ-SRC-012).

### Indexing

Keyword indexing is part of each ingest and reparse transaction, so a
committed record is at once found by T0. On waking (REQ-SRC-045) the index
process checks the binding (REQ-SRC-051), merges the vocabulary when
`record_fts` changed, and, while semantic search is on and not paused,
embeds batches above the mark (REQ-SRC-044), skipping records not in a
newest parse and texts already held. The first time the mark reaches the
largest record ID seen at a wake, the generation becomes `ready`.

Record IDs rise with each commit: one process writes at a time (RFC-0002
REQ-STO-020), and SQLite gives a new row a larger ID than any in the
table. On `main` the column is `id` with no stated rule, which holds while
nothing is deleted (v0.1); SQLite may reuse the largest ID once deleted,
so RFC-0002 is asked to declare `record.id` `INTEGER PRIMARY KEY
AUTOINCREMENT` and that no migration changes it. A reparse's records get
new IDs, but texts already embedded cost nothing (REQ-SRC-025, 049); a
grown copy of a session likewise embeds only its new lines.

### Generations

"Does the entire model have to be reproduced?" No. The model is
pretrained, bundled and frozen per release: viewsesh never trains it.

- **Key**: SHA-256 of the canonical JSON of the model files' hashes, the
  tokenizer's hash, quantization, dimensions, input and chunking rules,
  templates and runtime epoch (REQ-SRC-061).
- **Runtime versions.** A bump of `onnxruntime-web` or the tokenizer
  (D7141-094) keeps the key unless REQ-SRC-065's drift test fails and the
  pull request raises the runtime epoch; an old generation then stops
  answering, since the build would embed its queries with the new runtime
  (REQ-SRC-062).
- **Model change.** A release decision made by pull request, never an
  automated pin move (D7141-117). The release bundles the previous model
  too (REQ-SRC-064), so the old generation answers while the new one
  builds, as RFC-0002 keeps an older parse until a reparse completes. The
  model and the 14.8 MB `.wasm` (S1) add about 113 MB to every release
  and update package (67 MB with the English fallback; RFC-0010 has no
  delta packages), about 211 MB to a transition release, about 165 MB if
  the new model is the English one (estimate, from the measured file
  sizes): worth it against hours or days of partial coverage.
- **Retirement** (REQ-SRC-063) uses the delete and compact paths v0.2
  deletion uses (REQ-SRC-071).

### Deletion in v0.2

v0.1 deletes no stored content (RFC-0002 REQ-STO-016, D7141-013); v0.2
does (D7141-114). Its custody design (what is deleted, who asked, what the
custody log and content roots then say) is a v0.2 change to RFC-0002,
named here, not specified. It must give the index an ordered log of
deleted record IDs (REQ-SRC-072), and turn `secure_delete` on for
`viewsesh.db` or vacuum it, since SQLite otherwise keeps a deleted row's
bytes in free pages.

The index side is ready in v0.1: `record_fts` is contentless with
`contentless_delete=1` and `fts5vocab` follows deletes (research 7141-61
section 8), and the search index deletes by index lookup, compacts in
the background, overwrites freed bytes and skips absent records, with
delete and compact already run in v0.1 (REQ-SRC-050, 070, 071, 074).

Remove Search Index deletes the files after the main process stops the
index process and the search process's use of them, since Windows cannot
delete a file another process holds open.

### Scale

Spike S6 measured natural-language text at 2.8% of line bytes, giving
75,000 to 84,000 vectors for the 2.16 GB corpus (S6 section 1). Linear in
bytes (estimate):

| Content | Vectors | Binary codes in memory | Search index on disk | Keyword index |
|---------|--------:|-----------------------:|---------------------:|--------------:|
| 2.16 GB (the corpus) | 75,000 to 84,000 | 4 MB | 45 MB | 0.52 to 0.56 GB |
| 10 GB | 350,000 to 390,000 | 19 MB | 0.2 GB | 2.4 to 2.6 GB |
| 50 GB (REQ-SRC-080) | 1.7 to 1.9 million | 90 MB | 1 GB | 12 to 13 GB |
| 500 GB | 17 to 19 million | 0.9 GB | 10 GB | 120 to 130 GB |

The search index takes about 530 bytes per vector (int8, code, keys and
map rows). The keyword index takes S6's 262 to 294 MB for the corpus's
message and tool text (S6 section 6), plus harness text, 28.2% of line
bytes, at S6's 0.43 to 0.44 index bytes per text byte: the `harness`
column about doubles it (Unresolved questions).

A binary scan took 13.6 ns per 384-bit vector on one M5 Max core
(measured, research 7141-61 section 7); at the research's assumed 3 to 4
times slower reference machine, 2,000,000 vectors scan in 82 to 109 ms
(estimate). **Approximate index.** When the scan's p95 would pass 250 ms
of the semantic leg's 1 s, at about 4.6 to 6.1 million vectors or 120 to
175 GB of content (estimate), beyond v0.1's tens of GB, IVF over the
binary codes in TypeScript replaces it behind REQ-SRC-071's interface,
keeping the stored vectors: a v0.2 change to this RFC, from spike
7141-67's scale projection.

**Keyword ranking.** Ranking a word found in nearly every record costs
about 370 ms per GB of indexed text (measured, extrapolated, research
7141-61 section 8). With harness text, indexed text is 56 to 59% of
content bytes (estimate), so a common word over 50 GB takes 10 to 11 s
(estimate). REQ-SRC-083 therefore shows the most recently added matches
first (FTS5 can return matches in rowid order unranked; inferred) and
ranks in chunks, each continuation its own step under RFC-0002
REQ-SEC-060's 2 s.

**Build time.** Spike S1's smoke, not S2: the granite models took about
4.3 s per 6 texts of 512 tokens at one thread on the M5 Max, 5 s on x64
runners and 10 s on arm64 runners (measured), about 710, 610 and 310
tokens a second. S6 counts 13.7 to 15.2 million multilingual tokens for
the corpus (estimate, S6 section 6), so a first build of the corpus takes
about 5 to 6 hours on the M5 Max, 6 to 7 on x64 and 12 to 14 on arm64,
and 50 GB of content about 5 to 7 days on the first two and 12 to 13 days
on arm64, at one thread (estimate). The 512-token rate is pessimistic:
half of all texts have 44 tokens or fewer (S6 section 4), and repeated
texts embed once (REQ-SRC-025). Searches answer throughout
(REQ-SRC-047); S2 sets the batch size, the thread count, the toggle's
default and whether the fallback model ships.

### Model supply

- **Manifest.** `packages/core/src/search/models.json`: per model, the
  Hugging Face repository, the full 40-hex commit, each file's path, size
  and SHA-256 (ONNX weights, external data, `tokenizer.json`,
  configuration, licence), the runtime epoch and the mirror asset names.
  The build compiles it in; the npm CLI carries it.
- **Fetch.** `npm run models:fetch` (a `tools/` script) streams each file
  from `https://huggingface.co/<repo>/resolve/<commit>/<path>` or the
  mirror through SHA-256 (REQ-SEC-451), with no Python and no token
  (research 7141-61 section 5).
- **Mirror.** A Hugging Face commit can vanish (`super_squash_history`),
  so the files are also assets of a project prerelease that RFC-0010's
  feed never reads as latest (D7141-111). An npm CLI user takes the model
  from there or from an installed app (REQ-SRC-094); the CLI downloads
  nothing (D7141-106).
- **Repository.** `onnx-community/granite-embedding-97m-multilingual-r2-ONNX`,
  a third party's conversion, not IBM's (research 7141-61 section 12);
  spike S6 read its tokenizer at commit
  `536a9f241cb3f02a9c5995a1e708c784bd274859`. The pin is a commit at least
  30 days old (RFC-0004 REQ-SEC-151, by inference; Unresolved questions).
- **Licence.** Apache-2.0, shipped in the third-party notices and shown in
  About (REQ-SRC-028).

### CLI

`viewsesh search` and `viewsesh index` work as "Processes" shows; `index`
indexes where the app is not running, for example (REQ-SRC-093, 095).
Under Node's permission model both need read grants for the model
directory and run `onnxruntime-web` with one thread, which starts no
worker (research 7141-61 section 3), so `search` embeds its query after
its keyword leg.

`search` loads the model on every run. Spike S1 measured median
granite-97m loads of 507 to 563 ms on the M5 Max and 1,280 to 2,404 ms on
the 3- and 4-CPU runners (S1 section 3), most of a 2 s bound. RFC-0002
REQ-SEC-060's "A search shall stop after 2 s" is read as bounding the
search's own steps: loading the model is setup before the semantic leg
starts, bounded and reported on its own (REQ-SRC-117).

### Spikes

Spikes S1 to S6 are research 7141-61 section 14's, run by mission
7141-67. D7141-108 puts semantic search in v0.1 whatever they find; each
outcome sets a target or picks an option this design allows, and one that
would change a requirement's text goes through RFC-0000.

| Spike | Sets |
|-------|------|
| S1 runtime (passed; research 7141-67, in its pull request) | the design runs on every target S1 ran, under `node --permission` on Node 24 and 26 and in Electron's utility process, with bit-identical embeddings at one thread; its conditions: Electron's macOS JIT entitlement (RFC-0008 change; REQ-SRC-118), no permission model in the app's utility processes and none for network connects on Node 24 ("Security and privacy"), the 14.8 MB `.wasm`, and a yellow flag in `onnxruntime-web`'s record; REQ-SRC-027 stays the fallback |
| S2 throughput and memory | batch size, thread count, memory bounds (REQ-SEC-454), the toggle's default, the fallback model |
| S3 query latency, also during ingest and embedding (7141-67's added run), the CLI's cold start, and a rare-value filter alone over the generated 50 GB library | REQ-SRC-032's, 082's and 117's targets; how far back REQ-SRC-104's first step reads |
| S4 retrieval quality | candidate count, floor, case folding, window overlap |
| S5 bit-identity across thread counts | REQ-SRC-065's tolerance; whether the index process may use more than one thread |
| S6 text shares and vocabulary (done, v1.3) | chunking, input, sizing |
| Scale projection (7141-67's added run) | the approximate index's takeover point |

## Alternatives

- Vectors in `viewsesh.db`: rejected (Design, "The search index file").
- Searches in the core utility process (v1.0): rejected; they would wait
  on an ingest's synchronous statements (Design, "Processes").
- Query embedding in the index process between batches: rejected (Design,
  "Processes").
- `sqlite-vec`, `hnswlib-node`, `usearch`, `vectorlite`: rejected for
  v0.1; no Windows arm64 build, extensions or addons the permission model
  refuses, or no recent commit (research 7141-61 section 7).
- transformers.js or `onnxruntime-node`: rejected for v0.1; addons the
  CLI's permission model blocks, and native builds send telemetry by
  default (D7141-110; research 7141-61 section 3).
- Downloading the model at run time: rejected; hosts beyond RFC-0010
  REQ-SEC-301's (D7141-024, 061, 106, 111).
- Score fusion (normalized BM25 plus cosine): rejected; BM25's scale moves
  between SQLite versions (research 7141-61 section 8).
- Semantic results above exact ones, or tiers interleaved: rejected;
  literal hits lead (research 7141-61 section 12, D7141-038).
- Leaving harness text out of the keyword index: rejected; harness
  records the session view shows could not be found (RFC-0002
  REQ-PRV-061).
- A persistent trigram index for typos: rejected for v0.1; 6.5 times
  today's index (research 7141-61 section 8); a v0.2 opt-in for Chinese,
  Japanese and Thai.
- Helpers built in memory at the first forgiving search (research 7141-61
  section 8): rejected at tens of GB; it would stall that search.
- Embedding tool or harness text: rejected; two thirds of line bytes (S6)
  and little prose.
- Embedding during `ingest`: rejected; hours under the writer lock.
- A new generation for every runtime bump: rejected; REQ-SRC-065 tests
  drift instead.
- RFC-0001's raw FTS5 "advanced syntax": dropped; input could change the
  query (RFC-0004 T9).
- macOS-only semantic search: not needed; the WebAssembly path runs on
  every platform (spike S1; research 7141-61 section 10).

## Security and privacy

- **Hostile text** is tokenized and embedded, never followed (P10,
  D7141-029), within REQ-SEC-454's bounds (RFC-0004 T5); snippets render
  as text with every marker (REQ-SRC-011; T1, T8); queries reach FTS5 only
  as bound literals (REQ-SEC-457; T9). A record crafted to rank high, by
  keyword stuffing or text tuned to sit near many query vectors, can push
  others down a list; every keyword match stays listed, while the
  semantic leg keeps at most 200 (residual risk, T9).
- **Supply chain.** Model files are pinned, fetched only from Hugging Face
  or the mirror and checked at every load (REQ-SEC-450, 451; T13); pinning
  stops a changed file, not one bad when pinned, and the ONNX conversion
  is a third party's (research 7141-61 section 12).
- **Network and confinement.** None (REQ-SEC-452, 453; T3). The app's
  search and index processes are not confined by Node's permission model,
  which Electron's utility process accepts but does not enforce (S1);
  their confinement is RFC-0001 REQ-SEC-009 and 032, REQ-SEC-452 and the
  OS-level network test, which also covers the CLI on the Node 24 floor,
  whose `--permission` does not block network connects (S1).
- **Entitlements.** This RFC adds none. Under the macOS hardened runtime,
  V8 needs `com.apple.security.cs.allow-jit` in every process that runs
  Node, search or not, as `@electron/osx-sign`'s defaults grant (S1
  section 4): an Electron need, which RFC-0008's signing step owns, with
  its residual risk in RFC-0004 T2 ("Changes other documents need").
  REQ-SRC-118 checks that the signed, notarized app embeds.
- **Stored data.** Vectors are derived from record text and may reveal
  some of it (not measured); they sit unencrypted in the owner-only
  library like everything else (D7141-028). No query is logged or kept
  (REQ-SEC-456; T12).
- **A tampered index** is refused (REQ-SEC-455; T6); it is in no root,
  hand-over, export or verification (REQ-SRC-041), so altering it can
  mislead a search but not what `verify` attests.
- **Claims.** A semantic miss is never absence, and nothing claims search
  finds everything relevant (REQ-SRC-017, 022; D7141-038).

## Test plan

Fixtures are synthetic (D7141-010); spike S6's counts shape the
generated libraries. Pull requests wait only on the fast Linux checks; the
macOS and Windows rows run after a merge or nightly (D7141-095).

| Layer | Proves |
|-------|--------|
| Property over generated libraries and queries: T0 results equal an oracle that tokenizes with the same tokenizer; only searchable records are returned | REQ-SRC-001, 050 |
| Property over 20,000 generated hostile inputs (quotes, `-`, `OR`, `\|`, `*`, NUL and other C0, FTS5 keywords, column filters, `NEAR`, operators with hostile values): no error, operators as REQ-SRC-002 maps them, a query with no positive term or filter refused and nothing run; a spy shows one bound `MATCH` parameter and filter values bound | REQ-SRC-002, REQ-SEC-457 |
| Property over generated vocabularies: T1 matches the terms sharing a folded or stemmed key, the 32 with the highest document counts, ties by term; T2 candidates equal a brute-force edit-distance oracle with transpositions, in the stated order; terms under 4 characters or with a digit never suggested | REQ-SRC-003, 004 |
| DOM tests: "Showing results for", "Search instead for" and "Did you mean" in each case; with the setting on, a vocabulary holding `receive` and `recieve` finds records with either for either query, labelled | REQ-SRC-005, 006 |
| Property over generated records with each search role, base64 runs at 255 and 256 characters, and unparsed lines with invalid UTF-8: each column holds exactly the specified text | REQ-SRC-007 |
| Integration: before the helpers are built a search runs T0 alone and says so; after an ingest the merge adds new terms; after a contentless delete in a test build a term at 0 documents is dropped; completions come from the vocabulary only, no past query and no term with a digit appears | REQ-SRC-008, 009, 073 |
| Property over generated records and filters: each built-in filter and operator keeps exactly the matching records; `<field>:<value>` matches equal and prefixed values and hashed values by SHA-256; an unknown name is searched as text; the list names its filters and any semantic candidates removed; filters alone list most recently added first, stop at an injected bound saying how far back they read, and Continue takes a further bounded step from there | REQ-SRC-100 to 104 |
| Property: every catalogued field present in a generated record of each adapter's fixtures is found by a keyword search for its text or by its `<field>:<value>` filter | REQ-SRC-105 |
| DOM tests over fixtures: result fields, labels as `RenderValue`s with method IDs, snippets with REQ-UI-026, 027 and 051 markers and no element built from content, match marks with accessible text | REQ-SRC-010, 011 |
| Property over generated extends chains: one result per record hash per session, at the version REQ-UI-052 opens, with the right count of other versions | REQ-SRC-012 |
| E2E: opening a result focuses its record in its version with the band matching; Next and Previous Result; Context shows k records before and after in source order for k 1 and 10; More Like This runs without embedding (spy) and labels its results; scope and order, ties by row hash | REQ-SRC-013 to 016 |
| DOM tests: "no match by" names each method run and the coverage; result counts, methods and coverage arrive as status messages (accessibility-tree probe); every search control by keyboard alone; labels present as text with colours removed; completions as a combobox with a listbox, operated by keys with focus in the field; after ranking in and after More Like This, focus on the first new result, and Back restoring the list and its focus | REQ-SRC-017 to 019, 106, 107 |
| Integration with an injected deterministic test embedder, and with the real model in the nightly job: candidates, rescoring, floor and the 200 limit as specified; with the setting off, no model file is opened (spy), nothing embeds, no semantic label shows, and the vectors stay; the setting takes effect without a restart; with it on, the model loads at process start (spy) | REQ-SRC-020, 021, 116 |
| DOM tests: every semantic element carries "semantic (alpha)" | REQ-SRC-022 |
| Property over generated records: only record text is embedded; tool and harness text and base64 never reach the tokenizer (spy); texts of 512 and 513 tokens give 1 and 3 inputs; a 20,000-token text gives 64 windows and "partly embedded"; identical texts in two records are embedded once | REQ-SRC-023 to 025 |
| Unit: a 500-token query is cut to 128 tokens and the list says so | REQ-SRC-026 |
| Fault injection: a model file with one changed byte, a missing tokenizer, a `.wasm` that fails to instantiate: keyword search works and the reason shows; About and `--version` name model, commit, licence, tokenizer and runtime | REQ-SRC-027, 028, REQ-SEC-450 |
| E2E: Settings shows the index size; Remove Search Index asks, the `index/search.db` files are gone, and a new index builds | REQ-SRC-029 |
| Property over generated keyword and semantic lists: order equals a reference implementation of the two groups, ranks counted within each group and the fusion formula, ties by row hash; repeated runs give an identical completed list; no score appears in the DOM, the JSON output or the search index | REQ-SRC-030, 031, 033 |
| E2E with a semantic leg delayed by a test hook and keyword legs of 100 and 400 ms: results show by the earlier deadline, a status message offers the fused list, and shown rows do not move until it is used | REQ-SRC-032 |
| E2E: search 100 times during the ingest of a generated 1 GB tree, during a reparse and during a migration: every first page within REQ-UI-032's 500 ms on the reference machine, results only from committed sets; a spy shows the search process's own read-only connections, neither `viewsesh.lock` nor `index/search.lock` opened, and no file written other than the product log records REQ-SEC-020 routes, and the core utility process answering no search | REQ-SRC-110 to 112 |
| Unit: the semantic leg runs on the worker thread and the keyword leg completes while the worker is blocked; no record-embedding module loads in the search process (bundle check) | REQ-SRC-113 |
| Fault injection: kill the search process mid-search three times within 60 s: the search is reported failed, a new process starts until the limit, then search is unavailable with a message; no custody entry is written and a running ingest continues; kill and fail the query worker: keyword results with the reason, a new worker, at most three in 10 min | REQ-SRC-114, 115 |
| Schema test: `viewsesh.db` holds no vector or helper table; a hand-over, an export and `verify` read no search-index file (spy); deleting `index/search.db` and restarting rebuilds it with equal results | REQ-SRC-040, 041 |
| Bundle and process checks: the embedding and helper modules load only in the index process and the query worker; the index process's priority reads as the lowest on each OS; its `viewsesh.db` connection is read-only and never opens `viewsesh.lock` | REQ-SRC-042, 043 |
| Kill the index process at injected points in a batch (SIGKILL; Windows `TerminateProcess`): after restart no vector is stored twice, at most one batch is lost, and the mark equals the last committed batch's | REQ-SRC-044 |
| Integration with an injected clock: indexing starts at start, after a reported writing job, and after a commit by a second process seen through `data_version`; the process exits after 60 s idle and starts again on the next report, at Resume and when the setting turns on | REQ-SRC-045 |
| Integration with an injected slow model: batches stay under the bound, and pause, quit and the setting act within one batch; the pause survives a restart | REQ-SRC-046, 048 |
| E2E: searches during a build return results with coverage below 100% and never wait; progress shows records examined of searchable records as a status message | REQ-SRC-047, 048 |
| Unit with a test adapter at 1.0.0 and 1.1.0: after a reparse the new parse's records are indexed, unchanged texts reuse their vectors (spy: no embedding), and the 1.0.0 records never appear in results | REQ-SRC-049, 050 |
| Integration: a `viewsesh.db` replaced by an older copy, one from another library, and one whose largest record ID is below the mark: the index process keeps the vectors of matching generations, rebuilds map, marks and helpers, embeds only missing texts (spy) and logs why; `search` meanwhile writes nothing; from the swap until the new binding is recorded, the search process (checked at open and after a `data_version` change) runs T0 and filters alone, returns no semantic result and no word form, and says why | REQ-SRC-051, 095, 119 |
| E2E on each OS: change the library location, open a hand-over into a new location, and create a library at another location on first run: the index process stops, the next search runs in a search process opened on the new library, and on Windows the old library's `index/` files are no longer held open | REQ-SRC-120 |
| Fault injection: three index-process crashes within 10 min stop restarts with a message after the stated backoff; search still answers; no custody entry is written | REQ-SRC-052 |
| CLI test: `ingest` writes keyword rows and opens no model (spy) | REQ-SRC-053 |
| Unit over generated generation records: every field of REQ-SRC-060 present; a key change starts a generation and a runtime version alone does not; queries pick the newest ready generation whose model is bundled and whose runtime epoch equals the build's, else the building one, and in a transition build the previous model's generation answers although its `tokenizer.json` differs; a new ready generation retires the old and deletes its rows | REQ-SRC-060 to 063 |
| Packaging test: a build with a new model bundles both models; an integration test over a library with only an old generation the build cannot use answers from the new one with coverage | REQ-SRC-064 |
| CI check on a pull request that bumps `onnxruntime-web` or the tokenizer: the committed synthetic set is embedded at one thread; equal SHA-256s pass, a set within the cosine tolerance passes, and a drift below it fails unless the runtime epoch rises; the same set embedded on each OS of the platform jobs gives the golden SHA-256s | REQ-SRC-065 |
| DOM test: a record's provenance panel names each vector's generation, runtime version, tokenizer library version and thread count | REQ-SRC-066 |
| Property over generated add and delete sequences in a test build: deleting a record removes its map row, and its text's vectors and code slots only when no record maps to it; results equal those of a fresh index built without the deleted records, also after compaction; `EXPLAIN QUERY PLAN` of each delete statement uses an index, never a scan | REQ-SRC-070, 071 |
| Unit with a test deletion log: deletions above the mark apply in the transaction that raises it; v0.1 libraries keep the mark at 0 | REQ-SRC-072 |
| Unit: `PRAGMA secure_delete` reads 1 on every `index/search.db` connection; after `PRAGMA wal_checkpoint(TRUNCATE)`, a deleted sentinel vector's bytes are absent from `index/search.db` and its `-wal` file | REQ-SRC-074 |
| Performance job on the reference machine, in a dedicated job as RFC-0001's REQ-UI-032 row runs, with 2,000,000 generated vectors and the index process embedding: the semantic leg's p95 is within 1 s, and REQ-STO-002's lag and REQ-UI-032's first page hold; a local run on a generated 50 GB library before each release checks every bound of this RFC | REQ-SRC-080 to 082 |
| Integration with a generated library where one word is in every record: the 50 most recently added show first, labelled; ranking proceeds in chunks, stops at an injected 2 s bound saying it is incomplete, and Continue Ranking takes a further bounded step; the stop names the unfinished leg | REQ-SRC-083, 084 |
| CLI tests with an injected model load of 3 s and of 11 s: at 3 s the semantic leg still gets its full 2 s after the load and standard error states the load time; at 11 s the search returns its keyword results and says the semantic leg was unavailable and why | REQ-SRC-117 |
| Release smoke on the signed, notarized macOS artifact (RFC-0008 REQ-BLD-062, 065): the app's utility process embeds the committed synthetic set with each bundled model, every SHA-256 equals its golden value, and one semantic search returns results | REQ-SRC-118 |
| CLI tests on three OSes under Node, the floor Node and packaged `--cli` mode: every flag and operator, `--help` naming the model sources, plain and JSON lines output with markers, the settings default, both legs awaited, coverage stated, nothing written (file hashes unchanged), exit codes 0, 2, 3 and 4; `index` with the lock held exits 4 and waits with `--wait`, follows `search.semantic` (with it off, it updates the helpers and embeds nothing), and with no checked model updates the helpers and exits 3; the npm CLI with no model, a bad `--model-dir` and a good one; a failed index check gives T0 and filters with the reason | REQ-SRC-090 to 095 |
| Unit with a local test server: the fetch script takes only listed files from the pinned commit or the mirror, fails on a changed byte or an unlisted file, and leaves no file on failure | REQ-SEC-451 |
| OS-level network accounting (RFC-0001 REQ-SEC-010's test) over a scripted session with semantic search on, indexing and searching: no connection and no DNS query by the search, index or CLI processes, the CLI run both under the `tool-pins.json` floor Node (Node 24, whose `--permission` does not block network connects, S1) and under the current release; a loader spy shows every model and `.wasm` byte read from the bundle; in each worker thread `fetch` throws before any module loads | REQ-SEC-452 |
| Bundle scan and lint: no import of `onnxruntime-node`, `@huggingface/transformers` or a native inference addon | REQ-SEC-453 |
| Property over generated hostile texts (a 4 MiB line of one repeated character, 10 MB of mixed scripts, deep Unicode combining sequences, 100,000 short words): tokenization reads at most 1 MiB, at most 64 windows are embedded, and the index process and query worker stay under their bounds | REQ-SEC-454 |
| Integration: an `index/search.db` with another `application_id`, an extra trigger, or an unknown `user_version`: the search process and `search` run T0 and filters and say why; the index process sets it aside as `index/search.db.refused`, logs it and builds a new one; a second refusal replaces the first | REQ-SEC-455 |
| Scripted session with sentinel strings in records and queries: no sentinel in product logs, `settings.json` or `index/search.db` outside vectors and helpers | REQ-SEC-456 |

## Unresolved questions

Closed: the model pin stays out of D7141-094's automated moves (v1.1;
the commander answered "97) yes" to RFI 7141-97, recorded as D7141-117);
and what to do if the runtime fails on a platform (v1.3; spike S1 passed
on every target it ran, and REQ-SRC-027 stays the fallback).

1. **Toggle default.** Suggested answer: on, labelled alpha, unless spike
   S2 shows indexing too heavy for a laptop (for example, more than a day
   to index 10 GB on S2's smallest Mac); then off, with a first-run line
   offering it. Today's smoke estimate already meets that "off"
   condition: 63 to 70 million tokens for 10 GB at about 710 a second is
   25 to 28 hours on the M5 Max (estimate, Design, "Scale"), but that
   rate, for 512-token texts, is pessimistic, so S2's measured rate on
   short texts decides.
2. **Pause on battery?** Suggested answer: not in v0.1; the lowest
   priority, the batch bound and Pause serve; revisit after S2.
3. **The 30-day age rule for model weights.** Suggested answer: apply
   RFC-0004 REQ-SEC-151 to the pinned commit's date (research 7141-61
   section 11); the tool-evaluation record reads the date of `536a9f24`.
4. **The mirror's form.** Suggested answer: one immutable prerelease per
   model commit, never latest, tagged
   `models-<model slug>-<first 12 hex of the commit>`; RFC-0008 adds the
   name and a check.
5. **Chinese, Japanese and Thai word search.** Suggested answer: a v0.2
   opt-in trigram index that shows its size (research 7141-61 section 13,
   question 7); the multilingual semantic leg covers them in meaning.
6. **Which RFC designs v0.2 content deletion?** Suggested answer: a v0.2
   change to RFC-0002: custody events, the ordered log REQ-SRC-072 reads,
   and `secure_delete` or a vacuum for `viewsesh.db`.
7. **The keyword index's growth from harness text** (about double;
   Design, "Scale"). Suggested answer: keep the `harness` column in v0.1,
   since RFC-0002 REQ-PRV-061 asks for it and filters cannot find harness
   text; if users report the size, a v0.2 setting leaves it out and says
   harness records are then found only by filters.
8. **Which markers keep backups and content indexers out of `index/`?**
   Suggested answer: the directories and logging RFC (mission 7141-69)
   decides them for every derived directory at once; RFC-0012 sets none.
9. **Do the search and index processes write their own product logs or
   relay them to the main process?** Suggested answer: follow the
   directories and logging RFC (mission 7141-69); REQ-SRC-111 already
   allows either.

## Changes other documents need

PR 2 of mission 7141-68 makes these; every owner's pull request has
merged except where a file says otherwise. Old texts are from `main` at
`ba5ed05` as merged into this branch (RFC-0001 v1.12, RFC-0002 v1.11,
RFC-0004, accepted RFC-0008, RFC-0011 v1.3, `rfcs/README.md`, the
methodology). D7141-105 to 114 are on `main`; D7141-116 and 117 on this
branch (`f0ec72e`, `646dbad`; D7141-116 amended in `4fa26c2`).

**[rfcs/README.md](README.md)** (made in this RFC's own pull request,
11, once 7141-62's had merged):

```text
new row after "| [0011](0011-user-interface.md) | User interface | Proposed |": | [0012](0012-search.md) | Search | Proposed |
after "| `REQ-SEC-350` to `399` | 0011 (user interface) |" add: | `REQ-SEC-450` to `499` | 0012 (search) |
after "| `REQ-UPD-001` and up | 0010 (updates; the area is declared there) |" add: | `REQ-SRC-001` and up | 0012 (search; the area is declared there) |
```

**[RFC-0008](0008-repository-build-release.md)** (owner 7141-62;
Accepted, so by pull request under D7141-056):

```text
old: - **Areas.** `BLD` (repository, build, CI and release) joins RFC-0000's
       requirement areas.
new: - **Areas.** `BLD` (repository, build, CI and release) and `SRC`
       (search, RFC-0012) join RFC-0000's requirement areas.
old (Naming conventions, Library row): its files (`viewsesh.db`, `viewsesh.lock`, `work/`, `logs/`) are named in RFC-0002, "Library files"
new: its files (`viewsesh.db`, `viewsesh.lock`, `index/search.db`, `index/search.lock`, `work/`, `logs/`) are named in RFC-0002, "Library files"
new rows after "Update feed":
| Model mirror | a prerelease tagged `models-<model slug>-<first 12 hex of the commit>`, never latest, its assets named after the model's files with `/` as `-` | RFC-0012, "Model supply"; a new REQ-BLD requirement fails a model release that is not a prerelease or names a file the manifest does not list |
| Model manifest | `packages/core/src/search/models.json` | RFC-0012 REQ-SEC-450, 451 |
| npm script | `models:fetch` | RFC-0012 REQ-SEC-451 |
new Design note in "Toolchain pins" (REQ-BLD-094 is frozen and unchanged): The search model's manifest is not a pin the `pin-bump` job moves; a model change is a release decision made by pull request, with RFC-0012's transition (D7141-117).
new text in "Release artifacts": The app bundles the model files (97.9 MB) and the onnxruntime-web `.wasm` (14.8 MB): about 113 MB more per release and update package (67 MB with the English fallback; estimate), about 211 MB in a release that changes the model (about 165 MB if the new model is the English one; RFC-0012 REQ-SRC-064); the third-party notices carry the model's Apache-2.0 licence.
new Design note after the paragraph ending "silicon build ("Builds") does not set it." (RFC-0008 has no entitlements text yet): Under the hardened runtime, Electron's V8 needs `com.apple.security.cs.allow-jit` in every process that runs Node, or it does not start (spike S1 of mission 7141-67, section 4): the signing step grants it to the app and to every helper as `@electron/osx-sign`'s defaults do (the app and plain helper `allow-jit` with device entitlements; GPU and Renderer helpers `allow-jit`; the Plugin helper also `allow-unsigned-executable-memory` and `disable-library-validation`). S1's ad-hoc signed copies also needed `disable-library-validation` on the app and helpers to launch; a Developer ID signature, which gives the app and framework one Team ID, was not tested. RFC-0012 REQ-SRC-118 makes the macOS release smoke embed in the signed, notarized app.
```

**[RFC-0004](0004-threat-model.md)** (owner 7141-62): the Summary, T2's
residual risk, and the Requirements cells of six threats (old, new;
residual risk added):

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
    new: REQ-SEC-003, 009, 010, 021, 031, 032, 300, 301, 309, 314, 350, 400, 452, 453, REQ-BLD-062
T5  old: REQ-SEC-012, 018, 033, 047, 054, 055, 056, 057, 066, 077, 078, 079, 080, 081, 260, REQ-UI-094
    new: REQ-SEC-012, 018, 033, 047, 054, 055, 056, 057, 066, 077, 078, 079, 080, 081, 260, 454, REQ-UI-094
    residual, appended: "; embedding a library of tens of GB takes hours (RFC-0012, spike S2), during which semantic coverage is partial and labelled"
T6  old: REQ-SEC-021, 059, 060, 065, 084, 085, 086, 087, 088, 400
    new: REQ-SEC-021, 059, 060, 065, 084, 085, 086, 087, 088, 400, 455
T9  old: REQ-UI-030 | none known
    new: REQ-SEC-457, REQ-UI-030, REQ-SRC-002 | a record crafted to rank high (keyword stuffing, text tuned to sit near many query vectors) can push others down a result list; every keyword match stays listed, while the semantic leg keeps at most 200 (RFC-0012)
T12 old: REQ-SEC-020, 048, 049, 101, 102, 261, REQ-PRV-011, 012, 054, 056, 057, REQ-BLD-025
    new: REQ-SEC-020, 048, 049, 101, 102, 261, 456, REQ-PRV-011, 012, 054, 056, 057, REQ-BLD-025
    residual, appended: "; the semantic index's vectors, derived from record text, sit unencrypted in the library folder and may reveal some of it (D7141-028, RFC-0012)"
T13 old: REQ-SEC-014, 151, 152, 153, REQ-BLD-010,
    new: REQ-SEC-014, 151, 152, 153, 450, 451, REQ-BLD-010,
    residual, appended: "; the bundled model's ONNX conversion is a third party's, pinned by SHA-256, which stops a changed file but not one that was bad when pinned (RFC-0012, "Model supply")"
```

**[RFC-0001](0001-architecture.md)** (owner 7141-63, merged; PR 2 at any
time):

```text
old: | REQ-UI-030 | When a user searches, the app shall pass the query as an FTS5 string literal unless advanced syntax is on, link each result to its record, and label results derived with the tokenizer named (`unicode61 remove_diacritics 0`). [example] |
new: | REQ-UI-030 | When a user searches, the app shall search as RFC-0012 specifies, link each result to its record, and label each result derived with the method or methods that found it (RFC-0012 REQ-SRC-010). [example] |
old: | REQ-UI-031 | If a search finds nothing, then the app shall say "no match by <method>", never that the text is absent. [example] |
new: | REQ-UI-031 | If a search finds nothing, then the app shall say "no match by <methods>", naming each method that ran (RFC-0012 REQ-SRC-017), never that the text is absent. [example] |
old: | REQ-UI-046 | If a search reaches its time bound (RFC-0002 REQ-SEC-060), then the app shall say the search was incomplete and show the results found so far, never "no match". [example] |
new: | REQ-UI-046 | If a search reaches its time bound (RFC-0002 REQ-SEC-060), then the app shall say the search was incomplete, naming each leg that did not finish (RFC-0012 REQ-SRC-084), and show the results found so far, never "no match". [example] |
old (REQ-CLI-001): `handover` and `export` (RFC-0009 REQ-EXP-221: HTML, Markdown and JSON; PNG and PDF stay in the app). [example] |
new: `handover`, `export` (RFC-0009 REQ-EXP-221: HTML, Markdown and JSON; PNG and PDF stay in the app), `search` and `index` (RFC-0012 REQ-SRC-090). [example] |
old (REQ-STO-005): with `node:sqlite` providing FTS5, contentless delete, JSONB and WAL. [example] |
new: with `node:sqlite` providing FTS5, contentless delete, JSONB and WAL, and `onnxruntime-web`'s WebAssembly build running the bundled model (RFC-0012). [example] |
old (REQ-STO-007): so the utility process does every database read and write (RFC-0002, "One writer"). [example] |
new: so the utility process does every write to `viewsesh.db`, and it and RFC-0012's search and index processes every read (RFC-0002, "One writer"). [example] |
old (REQ-SEC-009): Main, utility, update, preload and CLI code shall import
new: Main, utility, search, index, update, preload and CLI code shall import
old: | REQ-SEC-032 | Each Node process but the update process shall replace the `fetch`, `WebSocket` and `EventSource` globals at startup with functions that throw and log. [example] |
new: | REQ-SEC-032 | Each Node process but the update process, and each worker thread, shall replace the `fetch`, `WebSocket` and `EventSource` globals at startup, before it loads other code, with functions that throw and log. [example] |
old (REQ-SEC-021): the library and the command's input (the chosen root of `ingest`, the target of `verify`),
new: the library and the command's input (the chosen root of `ingest`, the target of `verify`, the model directory of `search` and `index`),
old (Components): utility process  core: ingest, store, search, verify, session exports;
new: utility process  core: ingest, store, verify, session exports; no
                      search in the app (RFC-0012);
new lines after the update process's entry:
  search process   answers every search, read-only, normal priority; a
                   query worker thread embeds queries (RFC-0012)
  index process    lowest priority: embeddings and keyword helpers; reads
                   viewsesh.db read-only; writes index/search.db (RFC-0012)
old (Components): "Process"). "The utility process" in this RFC means the core's.
new: "Process"). "The utility process" in this RFC means the core's; the search and index processes are not it, and their exits write no custody entry (RFC-0012 REQ-SRC-052, 114).
```

**[RFC-0002](0002-data-model-provenance-dedup.md)** (owner 7141-63,
merged; PR 2 at any time). REQ-PRV-061 stays as it is; RFC-0012 meets it
(REQ-SRC-105).

```text
old (Storage): record(id, row_hash, version_id, locator_kind, locator, record_sha256, seq,
new:           record(id INTEGER PRIMARY KEY AUTOINCREMENT, row_hash, version_id, locator_kind, locator, record_sha256, seq,
old (Storage): record_fts USING fts5(text, content='', contentless_delete=1, detail=full,
new:           record_fts USING fts5(text, tool, harness, content='', contentless_delete=1, detail=full,
new bullet under Storage: - `record.id` is never reused, even after a v0.2 deletion, no migration changes it, and it rises with each commit under the one writer, so RFC-0012's high-water marks follow it. `record_fts`'s rowid is the record's `id`, and its columns hold the texts RFC-0012 REQ-SRC-007 defines.
new row in "Library files":
| `index/search.db`, `index/search.db-wal`, `index/search.db-shm`; `index/search.lock`, `index/search.lock-journal` | RFC-0012's search index and its writer lock: derived data, rebuildable from `viewsesh.db`, in no root, hand-over or verification (RFC-0012 REQ-SRC-041, D7141-116); `application_id` `0x76737263` (ASCII `vsrc`) |
old: | REQ-STO-029 | No code but the `Store` module shall open `viewsesh.db`, its `-wal` and `-shm` files, `viewsesh.lock` or a working directory's `owner.lock`. [example] |
new: | REQ-STO-029 | No code but the `Store` module shall open `viewsesh.db`, its `-wal` and `-shm` files, `viewsesh.lock` or a working directory's `owner.lock`, and no code but RFC-0012's `SearchIndex` module shall open `index/search.db`, its `-wal` and `-shm` files or `index/search.lock`. [example] |
old: | REQ-STO-049 | The `Store` module shall open `viewsesh.db`, its `-wal` and `-shm` files, `viewsesh.lock` and a working directory's `owner.lock` only through SQLite connections. [example] |
new: | REQ-STO-049 | The `Store` and `SearchIndex` modules shall open the files of REQ-STO-029 only through SQLite connections. [example] |
old (One writer, Readers): A WAL checkpoint, whoever runs it, changes no row.
new: A WAL checkpoint, whoever runs it, changes no row. RFC-0012's search and index processes are such readers: they never take the writer lock, and only the index process writes, to `index/search.db`, under `index/search.lock`.
new last bullet of "Unresolved questions": - v0.2 content deletion? Suggested answer: its own change to this RFC, defining its custody events, an ordered log of deleted record IDs that RFC-0012 REQ-SRC-072 reads, and `secure_delete` or a vacuum for `viewsesh.db`.
```

**[RFC-0003](0003-ingest-adapters.md)** (no other owner; PR 2 at any
time):

```text
old (REQ-ING-001): its claim rules, its field map and field catalog,
new: its claim rules, its field map, with each field's search role (`text`, `tool`, `harness` or `none`, RFC-0012 REQ-SRC-007, 023, 105), and field catalog,
```

**[RFC-0011](0011-user-interface.md)** (owner 7141-66, merged; PR 2 at
any time):

```text
old: the whole section "### Search (placeholder)" (its heading and the paragraph from "The toolbar keeps a search field" to "this RFC adds none.")
new: ### Search

     The toolbar keeps a search field and the Find command (Command or
     Control+F), with the filters, scope and order of RFC-0012 REQ-SRC-016
     and 100. While a search is active, the library pane lists its results;
     RFC-0012 specifies search's behaviour and results (D7141-105, 108).
new rows in the Screens table (Design, "Screens"):
| Search results | Find, or typing in the search field | results with labels and snippets, Context, More Like This, filters, "did you mean", Results by meaning ready | RFC-0012 REQ-SRC-005, 010 to 019, 100 to 107 |
| Indexing status | the status bar | progress, Pause, Resume | RFC-0012 REQ-SRC-048 |
new Settings rows after "Updates":
| Search | `search.semantic` | `true`, `false` (default per RFC-0012 Unresolved question 1, until answered) | RFC-0012 REQ-SRC-021, 116 |
| Search | `search.nearSpellings` | `true`, `false` (`false`) | RFC-0012 REQ-SRC-006 |
| Search | `search.indexingPaused` | `true`, `false` (`false`) | RFC-0012 REQ-SRC-048 |
and in the Settings view's search section: the index size and Remove Search Index (RFC-0012 REQ-SRC-029).
old (REQ-UI-210): update notices; search result counts)
new: update notices; search result counts and indexing progress, RFC-0012 REQ-SRC-018, 048)
old (REQ-UI-208): and the update notice and restart control (RFC-0010 REQ-UPD-008, 010).
new: the update notice and restart control (RFC-0010 REQ-UPD-008, 010); and search indexing progress with Pause and Resume (RFC-0012 REQ-SRC-048).
new commands (Edit menu, after Find): Find Next and Find Previous, RFC-0012 REQ-SRC-013's Next Result and Previous Result.
new row in "Shortcuts", after "| Find | Command+F | Ctrl+F |": | Find Next, Find Previous | Command+G, Shift+Command+G | F3, Shift+F3 |
```

**[docs/methodology.md](../docs/methodology.md)** (owner 7141-63, merged;
PR 2 at any time):

```text
new rows in "Derived values and their methods", after markdown-export-v1's:
| `search-exact-v1`, `search-variants-v1`, `search-spelling-v1`, `search-near-spelling-v1` | Keyword results by tier: exact words, accent and word-form variants, a spelling correction, near spellings | RFC-0012 REQ-SRC-001 to 006 |
| `search-filter-v1` | Records kept by a filter or a `<field>:<value>` operator | RFC-0012 REQ-SRC-100 to 104 |
| `search-semantic-v1`, `search-more-like-this-v1` | Semantic results from the named generation's model, and from a record's own vector | RFC-0012 REQ-SRC-015, 020 |
| `search-fusion-rrf-v1` | The order of a result list: exact matches first, then reciprocal rank fusion with k = 60 within each group | RFC-0012 REQ-SRC-030 |
| `search-collapse-v1` | One result per record hash per session | RFC-0012 REQ-SRC-012 |
new bullets at the end of "Known limitations":
- A search that finds nothing shows no match by the methods it ran, not that the text is absent; semantic search, an alpha, can miss relevant records, and its results may differ between platforms (RFC-0012).
- Keyword search folds case by Unicode 6.1, stems English only, and does not split Chinese, Japanese or Thai runs into words (RFC-0012).
```

**[PRIVACY.md](../PRIVACY.md)** (no other owner; PR 2 at any time): a
paragraph saying that semantic search runs on the user's machine with a
bundled model, sends nothing anywhere, keeps vectors derived from
transcript text in `index/search.db` in the library folder, keeps no
query history, and that Remove Search Index deletes those files.

**[docs/features.json](../docs/features.json) and
[docs/progress.md](../docs/progress.md)** (owner 7141-62): this RFC's
features and progress entry when it is accepted (D7141-071).

## Sources

- Research [7141-61](../docs/research/7141-61-search-research.md),
  sections 1 to 14, read 2026-12-09. Its own sources (Node, ONNX Runtime,
  model cards, SQLite, reciprocal rank fusion) were read through a browser
  by its delegates on 2026-12-09; this RFC quotes none of them directly.
- Spike S6 of mission 7141-67, `docs/research/7141-67-s6-corpus-counts.md`
  v1.3 (in that mission's pull request), sections 1 to 8: text shares,
  token lengths, vocabulary and sizing for eight real sessions, counts
  only.
- Spike S1 of mission 7141-67, `docs/research/7141-67-s1-wasm-runtime.md`
  v1.2 (in that mission's pull request), sections 1 to 9: runtime,
  permission model, macOS hardened runtime, load and embed timings,
  embedding hashes.
- [docs/decisions.md](../docs/decisions.md): D7141-105 to 114, 116 and
  117, and the decisions named in Motivation.
- The commander's prompts of 2026-12-09, quoted in Motivation, from
  session 64a39e81's transcript.
- Design reviews 2e00-2 (round 1) and 2e00-3 (round 2) of pull request
  11, and orchestrator 7141-68's rulings on them.
- [RFC-0001](0001-architecture.md) v1.12,
  [RFC-0002](0002-data-model-provenance-dedup.md) v1.11,
  [RFC-0003](0003-ingest-adapters.md), [RFC-0004](0004-threat-model.md),
  [RFC-0008](0008-repository-build-release.md),
  [RFC-0010](0010-updates.md) and
  [RFC-0011](0011-user-interface.md) v1.3 at `ba5ed05`.
