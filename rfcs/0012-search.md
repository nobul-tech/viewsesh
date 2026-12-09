# RFC-0012: Search

- Status: Proposed
- Created: 2026-12-09
- Authors: mission 2e00-1-rfc12-write for orchestrator 7141-68-search-rfc
  and session commander 7141 (Claude Code), for the maintainer
- Supersedes:
- Superseded by:

Versions:

- v1.0 (2026-12-09, mission 2e00-1-rfc12-write): first version, from
  research [7141-61](../docs/research/7141-61-search-research.md), spike
  S6 of mission 7141-67 and decisions D7141-105 to 114.

## Summary

The app and the CLI search a library in two legs. The keyword leg is
Google-style and forgiving: exact words first, then accent and word-form
variants, then spelling corrections, all inside the SQLite that
`node:sqlite` bundles. The semantic leg, an alpha in v0.1 that a setting
turns on or off (D7141-108), finds records near the query in meaning with
a bundled open-source BERT-class model, granite-embedding-97m-multilingual-r2
(D7141-109), run by `onnxruntime-web`'s WebAssembly build (D7141-110). The
two ranked lists merge by reciprocal rank fusion, exact keyword matches
always first, and every result names the methods that found it. A result
opens in its session, in context.

Keyword indexing happens inside each ingest. Embedding happens later, in
the background, in an index process of its own at the lowest OS priority,
batch by batch above a high-water mark, so the app never waits for it and
searches answer from what is indexed so far, saying how much that is. The
model is frozen per release: new content is embedded incrementally, and
only a model change re-embeds the library, as a new generation built
while the old one keeps answering. Vectors and keyword helpers live in a
derived, rebuildable `search.db` beside `viewsesh.db`, keyed so that v0.2
can delete a record's entries without a rebuild (D7141-114). The design
targets libraries of tens of GB in v0.1 and names where an approximate
index takes over for hundreds (D7141-114).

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
| "BERT semantic search" | REQ-SRC-020 to 029; Design, "Semantic leg" |
| "google type keyword search" | REQ-SRC-001 to 009; Design, "Keyword leg" |
| "forgiving of spelling errors" | REQ-SRC-004 to 006 |
| "similar words/meaning or adjacent items" | REQ-SRC-003 (word forms), 020 (meaning), 014 (neighbouring records), 015 (more like this) |
| "a toggle to enable/disable semantic search" | REQ-SRC-021; "Unresolved questions" (its default) |
| "how are results aggregated from semantic and keyword search?" | REQ-SRC-030 to 033; Design, "Fusion" |
| "forgiving and show in context for sure" | REQ-SRC-004 to 006, 010 to 019 |
| "how does the model handle incremental ingests of sessions?" | REQ-SRC-044 to 049; Design, "Indexing" |
| "how does it support deletions?" | REQ-SRC-070 to 073; Design, "Deletion in v0.2" |
| "does the entire model have to be reproduced?" | No: REQ-SRC-060 to 066; Design, "Generations" |
| "we cant hang ... still need to return search results while indexing/embeddings are calculating" | REQ-SRC-042, 046, 047, 081; Design, "Processes" |
| "support 10s or 100s of GBs ... v0.1 can be 10s of GBs" | REQ-SRC-080 to 084; Design, "Scale" |
| "runtime i defer to you" | D7141-110; Design, "Model supply" |

Before this RFC, search was four requirements of
[RFC-0001](0001-architecture.md) (REQ-UI-030, 031, 032 and 046) over
[RFC-0002](0002-data-model-provenance-dedup.md)'s contentless `record_fts`
(REQ-STO-012), with a 2 s bound (REQ-SEC-060). Research 7141-61 section 11
lists what each decision and requirement implies for search; this RFC
follows it, and "Changes other documents need" carries each implication to
its document. Other decisions this builds on: D7141-024 and 061 (no network
but updates), 038 (claims), 047 (one library), 058 and 083 (TypeScript
only), 060 (WCAG 2.2 AA), 069 and 070 (approval and age rule), 009 and 002
(open source, MIT) and 088 (a handful of real sessions for local QA).

Numbers below are labelled **measured** (with the note and section that
measured them), **estimate** (arithmetic on measured figures) or
**target** (a bound this RFC sets, with the spike that confirms or moves
it, Design, "Spikes").

## Requirements

IDs are `REQ-SRC-001` and up, an area this RFC declares, and `REQ-SEC-450`
to `499` (approved by the session commander, 2026-12-09). Every
requirement is for v0.1 unless it names v0.2.

Terms:

- **Searchable record**: a record of a newest parse (RFC-0002
  REQ-PRV-043) that is present in `viewsesh.db`.
- **Record text**: the text of a record's fields whose search role in its
  adapter's field map (RFC-0003, "Changes other documents need") is
  `text`: user and assistant message text and thinking text, joined in
  field order with one blank line.
- **Tool text**: the text of fields whose search role is `tool`:
  tool-call arguments and tool output.
- **Base64 run**: 256 or more consecutive characters of the base64 or
  base64url alphabet, padding included.
- **Keyword index**: RFC-0002's `record_fts`, in `viewsesh.db`.
- **Search index**: `search.db` and its lock in the library directory
  (Design, "The search index file"): derived data.
- **Index process**: the app process that embeds records and builds the
  keyword helpers (Design, "Processes").
- **Core utility process**: RFC-0001's utility process, which runs the
  core and answers searches.
- **Generation**: the vectors of one embedding model, tokenizer and input
  rule (Design, "Generations").
- **Mark**: a generation's high-water record ID: every record with a
  lower or equal ID has been examined for it.
- **Floor**: a generation's lowest rescored score that a semantic result
  may have, set from spike S4.
- **Runtime epoch**: an integer in the model manifest that a pull request
  raises when a runtime change moves vectors past REQ-SRC-065's
  tolerance.
- **Coverage**: of a generation, the searchable records it has examined,
  of all searchable records.
- **Tiers**: T0 exact, T1 variants, T2 spelling, T2' near spellings
  (Design, "Keyword leg").
- **Leg**: the keyword leg (tiers) or the semantic leg of one search.
- **Reference machine**: RFC-0001's.

### Keyword search

| ID | Requirement (EARS) |
|----|--------------------|
| REQ-SRC-001 | When a user searches, viewsesh shall run tier T0: the query's terms, each an FTS5 string literal, against the keyword index (`unicode61 remove_diacritics 0`, case folded), over searchable records only. [property] |
| REQ-SRC-002 | The query mapper shall accept quoted phrases, `-word` exclusion, `OR` or `\|` between terms and `word*` prefixes, turn every other character into string-literal text, strip C0 control characters, and drop each term that holds no token; if no positive term remains, then it shall refuse the query with a message and run nothing. [property] |
| REQ-SRC-003 | When T0 runs and the vocabulary helpers are built (REQ-SRC-008), viewsesh shall also run tier T1, in which each query word matches any of at most 32 vocabulary terms sharing its accent-folded key or its Porter-stemmed key, and shall label each result found only by T1 with the variants it matched. [property] |
| REQ-SRC-004 | For each query word of 4 or more characters that is not a vocabulary term, tier T2 shall find the vocabulary terms of 4 or more characters with no digit within an edit distance, transpositions counted as one edit, of 1 for a word of 4 to 7 characters and 2 for a longer word, ordered by edit distance, then by document count descending, then by term. [property] |
| REQ-SRC-005 | If T0 and T1 find nothing and T2 has a suggestion for a word, then viewsesh shall run the query with each such word replaced by its first suggestion and say `Showing results for <corrected query>. Search instead for <query>`, the second part a control that runs the query as typed; if T0 or T1 found results and T2 has a suggestion, then it shall offer `Did you mean: <corrected query>?` as a control. [example] |
| REQ-SRC-006 | Where the setting `search.nearSpellings` is on, viewsesh shall add each query word's T2 candidates to the query as tier T2' and label each result found only by T2' with the spellings it matched. [example] |
| REQ-SRC-007 | The keyword index shall hold, for each record, its record text and tool text with every base64 run removed, and for an `unparsed` record its record bytes decoded as UTF-8, invalid sequences skipped, with every base64 run removed. [property] |
| REQ-SRC-008 | The index process shall build the vocabulary helpers in the search index (terms of at most 63 bytes, their accent-folded and stemmed keys and document counts, and a trigram index of the terms of 4 or more characters with no digit), and bring them up to date after each change to the keyword index; until they are first built, a search shall run T0 alone and say that word forms and spelling suggestions are not yet available. [example] |
| REQ-SRC-009 | While the user types in the search field, the app shall offer at most 8 completions of the last word, vocabulary terms of 4 or more characters with no digit, by document count, and never a past query. [example] |

### Results and show in context

| ID | Requirement (EARS) |
|----|--------------------|
| REQ-SRC-010 | Each result shall show its session's harness and native session ID (or `none`), the record's locator, kind and role, its time as RFC-0001 REQ-UI-020 shows it, a snippet, and one label per method that found it, each a `RenderValue` (RFC-0001 REQ-UI-008), the labels derived values with their method IDs (Design, "Fusion"). [example] |
| REQ-SRC-011 | A snippet shall show at most 200 characters of the record's text or tool text around its first keyword match, or of its best semantic window, as plain text through the text renderer with the markers of RFC-0001 REQ-UI-026, 027 and 051, never as Markdown or HTML, and shall mark each matched word with a design-token style and with text that assistive technology reads. [property] |
| REQ-SRC-012 | Records that share a record hash in versions of one session shall be one result, pointing at the version the session view opens (RFC-0001 REQ-UI-052), else at the version with the smallest version key, and stating how many other versions hold it. [property] |
| REQ-SRC-013 | When a user opens a result, the app shall open its session at the result's version with the record in view and focused, mark its matched words or its semantic window, and offer Next Result and Previous Result commands that move through the result list in the session view. [example] |
| REQ-SRC-014 | Each result shall offer Context, which shows in the result list the k records before and after it in its transcript and version, in source order, as snippets, k from 1 to 10 (default 2). [example] |
| REQ-SRC-015 | Where semantic search is on and a result's record has a vector, the result shall offer More Like This, which runs the semantic leg with the vector of the record's first window as the query and labels each result it finds "more like this". [example] |
| REQ-SRC-016 | The search shall offer a scope, the library (the default) or the open session, and an order, relevance (the default) or newest first by parsed instant, records with no parsed instant last, ties by record row hash. [example] |
| REQ-SRC-017 | If a search finds nothing, then the app shall say `no match by <methods>`, naming each method that ran and, where semantic search is on, the coverage of the generation that answered, and never that the text is absent. [example] |
| REQ-SRC-018 | Each result list shall state, as a status message (RFC-0011 REQ-UI-210), its number of results and the methods that ran and, where semantic search is on, `semantic index: <n> of <N> records (<p>%)` for the generation that answered. [example] |
| REQ-SRC-019 | Every search control (the field, scope, order, each result, Context, More Like This, the "did you mean" and "search instead" controls, Next Result and Previous Result) shall be operable by keyboard alone, and every method label shall be text, never colour alone. [example] |

### Semantic search (alpha)

| ID | Requirement (EARS) |
|----|--------------------|
| REQ-SRC-020 | Where the setting `search.semantic` is on, viewsesh shall run the semantic leg for each search: embed the query with the bundled model, take the answering generation's candidate count of vectors (400 until spike S4 sets it) nearest to it by Hamming distance between binary codes, rescore them by the dot product of int8 vectors, and keep at most 200 searchable records whose best window's score is at or above the generation's floor. [example] |
| REQ-SRC-021 | While `search.semantic` is off, viewsesh shall load no model, embed nothing, run no semantic leg and show no semantic label, and shall keep the search index as it is; a change of the setting shall take effect without a restart. [example] |
| REQ-SRC-022 | Every semantic result, More Like This control and coverage statement shall carry the label "semantic (alpha)". [example] |
| REQ-SRC-023 | viewsesh shall embed only record text, never tool text, base64 runs, harness payloads or a record's bytes, and a record with no record text shall get no vector. [property] |
| REQ-SRC-024 | A record text of at most 512 model tokens shall be one input; a longer one shall be split into consecutive windows of 256 tokens, at most 64 per record, and a record cut at 64 windows shall be labelled "partly embedded" in its results. [property] |
| REQ-SRC-025 | viewsesh shall embed each distinct record text once per generation, keyed by the SHA-256 of its UTF-8 bytes, and map every record with that text to those vectors. [property] |
| REQ-SRC-026 | viewsesh shall embed at most the first 128 tokens of a query and, when it cuts a query, say so in the result list. [example] |
| REQ-SRC-027 | If the bundled model, tokenizer or runtime fails to load or fails its check (REQ-SEC-450), then viewsesh shall run the keyword leg alone, say that semantic search is unavailable and why, and keep every other function working. [example] |
| REQ-SRC-028 | The About view and `viewsesh --version` shall name the bundled model's repository and commit, its licence, the tokenizer and the runtime with their versions. [example] |
| REQ-SRC-029 | The Settings view shall show the search index's size on disk and offer Remove Semantic Index, which after confirmation deletes every generation's vectors and, while `search.semantic` is on, starts a new generation. [example] |

### Ranking

| ID | Requirement (EARS) |
|----|--------------------|
| REQ-SRC-030 | viewsesh shall rank results in two groups, the records found by T0 first, then every other record, and within each group by the reciprocal rank fusion score, the sum over the keyword list (T0, then T1, then T2' or the corrected query of REQ-SRC-005, by BM25 within each tier) and the semantic list of 1/(60 + rank), a record absent from a list adding nothing for it, ties by record row hash. [property] |
| REQ-SRC-031 | viewsesh shall show and store no BM25, similarity or fusion score; a result shows its labels and its place in the list. [example] |
| REQ-SRC-032 | The keyword leg shall never wait for the semantic leg: the app shall wait at most 250 ms (target) after the keyword leg completes, then show the results it has; when the semantic results arrive later, it shall offer them in a status message, "Results by meaning ready", whose control ranks them in, and shall never reorder results already shown without the user's action. [example] |
| REQ-SRC-033 | For the same query, options, library snapshot and search index, viewsesh shall return the same results in the same order on every run. [property] |

### Index and indexing

| ID | Requirement (EARS) |
|----|--------------------|
| REQ-SRC-040 | viewsesh shall keep vectors and vocabulary helpers only in the search index, never in `viewsesh.db`, whose only search structure is the keyword index. [example] |
| REQ-SRC-041 | The search index shall be in no content root, custody root, custody entry, hand-over, export or verification, and deleting it shall lose nothing that viewsesh cannot rebuild from `viewsesh.db`. [example] |
| REQ-SRC-042 | In the app, embedding records and building vocabulary helpers shall run only in the index process, an Electron `utilityProcess` that the main process starts at the lowest OS priority, never in the main process, a renderer or the core utility process. [example] |
| REQ-SRC-043 | The index process shall open `viewsesh.db` read-only, take no writer lock (RFC-0002 REQ-STO-020), read only in short read transactions (REQ-STO-024), and write the search index only while it holds `search.lock`. [example] |
| REQ-SRC-044 | The index process shall examine records in ascending record ID above the generation's mark, in batches, and commit each batch's vectors, text map and new mark in one transaction, so that a stop at any point loses at most one batch and stores no vector twice. [property] |
| REQ-SRC-045 | The index process shall look for records to index when it starts and when the main process reports that a writing job finished or that the core utility process saw another process's commit (`PRAGMA data_version` on `viewsesh.db`, checked every 10 s); with nothing to index for 60 s, it shall exit, and the main process shall start it again at the next such report, at Resume or when `search.semantic` turns on. [example] |
| REQ-SRC-046 | The index process shall size each batch so that its embedding takes at most 2 s (target, spike S2) on the machine that runs it, and pause, quit and a setting change shall take effect within one batch. [example] |
| REQ-SRC-047 | While a generation builds, searches shall use it and state its coverage, and no search shall wait for indexing. [example] |
| REQ-SRC-048 | The app shall show indexing progress as a status message (RFC-0011 REQ-UI-210), records examined of searchable records for the generation that builds, with Pause and Resume; a pause shall persist across restarts in the setting `search.indexingPaused` and stop embedding within one batch. [example] |
| REQ-SRC-049 | When a reparse writes a new parse (RFC-0002 REQ-PRV-042), its records shall be indexed as new records, each record text already embedded reusing its vectors (REQ-SRC-025). [property] |
| REQ-SRC-050 | Every result shall be a searchable record at the search's read snapshot of `viewsesh.db`; search-index rows of any other record shall never become results. [property] |
| REQ-SRC-051 | The search index shall record the hash of the library's first custody entry and, with each committed batch, the custody head it read; if, when the search index opens, the library's custody log lacks that first entry or that head, or the largest record ID in `viewsesh.db` is below a generation's mark, then viewsesh shall set the search index aside (REQ-SEC-455), log why, and build a new one. [example] |
| REQ-SRC-052 | If the index process exits unexpectedly, then the main process shall start it again after 5 s, 30 s and 5 min, and after a third unexpected exit within 10 min stop, say that indexing stopped, keep search working on the index as built, and write no custody entry. [example] |
| REQ-SRC-053 | A CLI `ingest` or `reparse` shall write the keyword index (REQ-SRC-007) and embed nothing; the app's index process or the CLI `index` command embeds what it added. [example] |

### Generations

| ID | Requirement (EARS) |
|----|--------------------|
| REQ-SRC-060 | Each generation shall record its model repository and full commit, the path, size and SHA-256 of each model file, the tokenizer file's SHA-256, the quantization, the dimensions, the input rule, the chunking rule, the query and document templates, the floor, the runtime epoch, its state (`building`, `ready`, `retired`) and its creation time; each batch shall record the runtime's name and version. [example] |
| REQ-SRC-061 | viewsesh shall start a new generation only when the build's generation key (Design, "Generations") differs from that of every generation in the search index, never for a runtime version alone. [example] |
| REQ-SRC-062 | Searches shall use the newest `ready` generation whose model files the build carries, else the newest `building` one, with its coverage. [example] |
| REQ-SRC-063 | When a generation becomes `ready`, viewsesh shall mark every older generation `retired` and delete its vectors in the background. [example] |
| REQ-SRC-064 | A release that changes the generation key shall also bundle the previous release's model files, so that the previous generation keeps answering while the new one builds; a library whose only generation's model the build does not carry shall be answered by the new generation, with its coverage. [example] |
| REQ-SRC-065 | If a pull request changes the runtime's or the tokenizer's version, then CI shall fail unless every embedding of the committed synthetic set has a cosine similarity of at least 0.999 (target, spike S5) with its golden vector, or the pull request raises the runtime epoch. [example] |
| REQ-SRC-066 | A record's provenance panel (RFC-0001 REQ-UI-022) shall name, for each of its vectors, the generation and the runtime version of the batch that embedded it. [example] |

### Deletion readiness

| ID | Requirement (EARS) |
|----|--------------------|
| REQ-SRC-070 | The search index shall key each vector by generation, text SHA-256 and window, and map each record ID to its text SHA-256, so that removing a record takes its map row and, when no record still uses that text, its vectors and binary codes, with no rebuild. [property] |
| REQ-SRC-071 | The vector index shall offer add, delete, search and compact; delete and compact shall pass their tests in v0.1, where viewsesh uses them only for retired generations and for records of superseded parses. [property] |
| REQ-SRC-072 | The search index shall keep, per generation, a deletion mark (0 in v0.1); where the library keeps a log of deleted records (v0.2), the index process shall apply each deletion above the mark in the transaction that raises it. [example] |
| REQ-SRC-073 | When a record leaves the keyword index (FTS5 contentless delete), the next update of the vocabulary helpers shall drop each term whose document count is 0. [property] |

### Scale and responsiveness

| ID | Requirement (EARS) |
|----|--------------------|
| REQ-SRC-080 | viewsesh shall meet this RFC's requirements on a library of 50 GB of distinct-line content (target for v0.1's tens of GB, D7141-114), tested on a generated library with the text shares of spike S6. [example] |
| REQ-SRC-081 | While the index process embeds, RFC-0001 REQ-STO-002's main-process lag bound and REQ-UI-032's first-page bound shall hold. [example] |
| REQ-SRC-082 | On the reference machine with 2,000,000 vectors in the answering generation and the index process embedding, the semantic leg (query embedding, scan and rescoring) shall finish within 1 s at p95 (target, spike S3). [example] |
| REQ-SRC-083 | If a keyword query's estimated match count, the smallest document count among its required terms, exceeds 20,000 (target, set on the reference machine), then viewsesh shall show the newest 50 matches first, labelled "newest first, ranking", rank all matches in record-ID chunks, and replace them with the ranked list only within REQ-SRC-032's rule. [example] |
| REQ-SRC-084 | A search shall check its clock between bounded steps (record-ID chunks of the keyword leg, blocks of binary codes) and, at RFC-0002 REQ-SEC-060's 2 s bound, stop, show the results found so far and name each leg that did not finish. [example] |

### Command line

| ID | Requirement (EARS) |
|----|--------------------|
| REQ-SRC-090 | The CLI shall provide `search <query>` with `--semantic`, `--no-semantic`, `--session <selector>` (RFC-0002, "Adapter upgrades"), `--newest`, `--limit <n>` (default 20, at most 1,000), `--context <k>`, `--near-spellings` and `--json`, and `index` with `--wait <seconds>`. [example] |
| REQ-SRC-091 | `search` shall print each result's fields of REQ-SRC-010, its snippet under RFC-0001 REQ-CLI-005, and the statements of REQ-SRC-017 and 018, and with `--json` JSON lines with a versioned schema. [example] |
| REQ-SRC-092 | Without `--semantic` or `--no-semantic`, `search` shall follow `search.semantic` in `settings.json`; with semantic search on, it shall embed the query in its own process, answer from the search index as built, state its coverage, and embed no record. [example] |
| REQ-SRC-093 | `index` shall bring the vocabulary helpers up to date and, while semantic search is on, embed every searchable record the answering generation has not examined, holding `search.lock`; if it cannot take that lock within `--wait <seconds>` (default 0), then it shall exit 4 and change nothing. [example] |
| REQ-SRC-094 | The packaged CLI shall use the app's bundled model; the npm CLI shall use a model only from `--model-dir <dir>` after checking every file against the model manifest it carries (REQ-SEC-450), and with no checked model, `--semantic` shall exit 3 naming the reason, while a search without it runs the keyword leg and says on standard error that semantic search is unavailable. [example] |
| REQ-SRC-095 | `search` shall exit 0 whether or not it finds a result, 2 for a usage error or a refused query (REQ-SRC-002), and otherwise as RFC-0001 REQ-CLI-004 says, and shall write nothing to the library or the search index. [example] |

### Security

IDs REQ-SEC-450 to 499.

| ID | Requirement (EARS) |
|----|--------------------|
| REQ-SEC-450 | Before it uses a model, viewsesh shall check each model and tokenizer file's size and SHA-256 against the model manifest compiled into the build, and refuse a model with any difference or a missing or extra file. [example] |
| REQ-SEC-451 | The build shall fetch model files only from the manifest's Hugging Face `resolve` URL at its full commit or from the project's mirror release asset, stream each through SHA-256, fail on any difference, and fetch no file the manifest does not list. [example] |
| REQ-SEC-452 | Model, tokenizer and WebAssembly files shall load only from paths inside the app bundle or a CLI `--model-dir`, never from a URL, and indexing and searching shall open no network connection and make no DNS query. [example] |
| REQ-SEC-453 | No product module shall import `onnxruntime-node`, `@huggingface/transformers` or any other native inference addon in v0.1 (D7141-110). [example] |
| REQ-SEC-454 | For any record, viewsesh shall tokenize at most the first 1 MiB of its record text, embed at most 64 windows, and keep the index process's memory under the bound spike S2 records here (target 1 GiB). [property] |
| REQ-SEC-455 | The `SearchIndex` module shall open the search index with defensive mode on and `trusted_schema` off, and shall set aside, as `search.db.refused` in place of any earlier one, and log a search index whose `application_id` is not `0x76737263` (ASCII `vsrc`) or whose schema differs from the one its migrations build, before it builds a new one. [example] |
| REQ-SEC-456 | viewsesh shall write no query text, snippet, record text or vector to a product log, `settings.json` or the search index, other than the vectors and vocabulary helpers REQ-SRC-040 places there; logs name a search only by its legs' counts and durations. [example] |
| REQ-SEC-457 | The query mapper's output shall reach FTS5 only as one bound `MATCH` parameter built from quoted string literals and the operators of REQ-SRC-002. [property] |

## Design

### Processes

```text
main process      starts, stops and re-prioritizes the index process;
                  tells it when a writing job finished; holds no handle
core utility      keyword leg, filters, fusion, snippets (RFC-0001);
  query worker    a worker thread: query embedding, binary scan,
                  rescoring; loads the model at the first semantic search
index process     Electron utilityProcess at the lowest OS priority:
                  vocabulary helpers and embeddings; reads viewsesh.db
                  without the writer lock; the app's only search.db writer
CLI search        both legs in its own process; writes nothing
CLI index         the index process's work, under search.lock
```

The main process sets the index process to the lowest priority that
`os.setPriority` offers; spike S1 records what that is on each OS. Its
thread count comes from spike S2, at most half the logical
CPUs; under the CLI's permission model it is 1 (RFC-0001 REQ-SEC-021).
An update restart (RFC-0010 REQ-UPD-009) or a quit stops it within a
batch, losing at most that batch (REQ-SRC-044).

Query embedding runs in a worker thread of the core utility process, at
normal priority, so the synchronous `node:sqlite` work of that process
never waits on WebAssembly and a query never waits behind the index
process's batches. The cost is a second copy of the model in memory
while the index process runs (estimate: the 97.9 MB int8 file plus the
runtime's arena, measured by spike S2). The index process exits when idle
(REQ-SRC-045), so a library that is caught up holds one copy.

The keyword leg runs in the core utility process, which also runs
ingests. An ingest commits one source set per transaction (RFC-0002
REQ-STO-013); a search during an ingest interleaves with it only if the
ingest yields to the event loop between bounded steps, which RFC-0002
does not yet say. Spike S3's run under load measures the first page then
(Unresolved questions).

### The search index file

`search.db` sits in the library directory beside `viewsesh.db`, in WAL
mode, with `application_id` `0x76737263` (ASCII `vsrc`), its own
`user_version` and migrations, and its own writer lock, `search.lock`, a
SQLite file locked as RFC-0002's `viewsesh.lock` is. Only the
`SearchIndex` module in `packages/core` opens these files, through
SQLite. They take RFC-0002 REQ-SEC-061's owner-only modes.

Why a separate file, not tables in `viewsesh.db`:

- Writing vectors into `viewsesh.db` needs the library writer lock for
  each batch (RFC-0002 REQ-STO-020), so a long embedding run would queue
  behind ingests and the CLI, or hold them up.
- REQ-SEC-065's exact schema check would tie every change to the index
  to an evidence-schema migration that the user must confirm (REQ-STO-026).
- A hand-over (`VACUUM INTO`, REQ-PRV-036) and verification need not
  carry derived data.

The costs: a second file to check (REQ-SEC-455), and index rows that
refer to `viewsesh.db` record IDs, so a search filters them at query time
(REQ-SRC-050) and the index checks that it still belongs to its library
(REQ-SRC-051). A library restored from a backup, or a `viewsesh.db`
copied in from elsewhere, fails that check and is re-indexed. Losing the
file loses nothing: the next start rebuilds it.

```text
meta(key PRIMARY KEY, value)           first custody entry hash, schema
generation(id, key_hash UNIQUE, model_repo, model_commit, files,
           tokenizer_sha256, quantization, dims, input_rule, chunk_rule,
           query_template, doc_template, floor, runtime_epoch, state,
           created_utc, mark, deletion_mark)
batch(generation_id, seq, mark, custody_seq, custody_hash, runtime,
      runtime_version, examined, embedded, utc)
text_map(generation_id, record_id, text_sha256 NULL, windows, partial,
         PRIMARY KEY (generation_id, record_id))
vector(generation_id, text_sha256, window, int8,
       PRIMARY KEY (generation_id, text_sha256, window))
code_block(generation_id, block, codes, live, PRIMARY KEY
           (generation_id, block))
code_slot(generation_id, block, slot, text_sha256, window)
term(term PRIMARY KEY, docs, folded, stem)
term_trigram(trigram, term)
helper_state(record_id_max, built_utc)
```

Terms longer than 63 bytes are left out of `term`, so no search-index
table holds 64 or more bytes copied from a source (RFC-0002 REQ-STO-014);
such a term is still found by T0. Binary codes (48 bytes for 384
dimensions) are packed 4,096 to a `code_block` with a live bitmap; int8
vectors (384 bytes) are read only for a query's candidates.

### Keyword leg

Research 7141-61 section 8 designed the tiers and probed them on both
runtimes (measured, synthetic text):

| Tier | Forgives | How | Label (method ID) |
|------|----------|-----|-------------------|
| T0 exact | capitalization (Unicode 6.1 case folding) | the mapped query on `record_fts` | "exact" (`search-exact-v1`) |
| T1 variants | accents (`cafe`, `café`) and English word forms (`connect`, `connected`) | each word becomes an `OR` of at most 32 terms sharing its folded or Porter-stemmed key | `word forms: <terms>` (`search-variants-v1`) |
| T2 spelling | `recieve` to `receive` | trigram candidates from `term_trigram`, then edit distance (REQ-SRC-004) | `spelling: <term> (<n> edits)` (`search-spelling-v1`) |
| T2' near spellings, opt-in | records that themselves misspell a word | T2's candidates added to the query | `near spellings: <terms>` (`search-near-spelling-v1`) |

- **Syntax.** The mapper turns Google-style input (`"phrase"`, `-word`,
  `OR` or `|`, `word*`) into FTS5 string literals; a NUL would end an
  FTS5 string, so C0 controls go (REQ-SRC-002). 20,000 hostile generated
  inputs gave 0 errors on both runtimes (measured, research 7141-61
  section 8). RFC-0001's "advanced syntax" mode, raw FTS5 queries, is
  dropped (Alternatives).
- **Helpers.** The index process builds `term` and `term_trigram` from
  `fts5vocab` over `record_fts`, read on a read-only connection, and
  brings them up to date by a merge of the sorted vocabulary with `term`:
  new terms are added and terms whose document count fell to 0 dropped
  (REQ-SRC-073). Building helpers for 548,040 terms took 0.9 s and 35 MB
  in memory (measured, research 7141-61 section 8, synthetic); S6
  estimates 130,000 to 400,000 terms for the commander's corpus
  (estimate), more at tens of GB. Built in the background, they never
  stall the synchronous core utility process.
- **What is indexed.** Record text and tool text, without base64 runs
  (REQ-SRC-007): base64 is 9.4% of line bytes and splits into random
  terms (measured, spike S6 section 3). Over half of the tool-text terms
  hold a digit (measured, S6 section 5), so T2 draws candidates only from
  terms of 4 or more characters without one.
- **"Did you mean".** As REQ-SRC-005 says; a corrected query's results
  carry the spelling label.
- **Limits.** Unicode 6.1 simple folding (`Straße` and `STRASSE` stay
  different); no word search inside Chinese, Japanese or Thai runs, which
  `unicode61` keeps as one token; Porter stems English only; suggestions
  come only from the library's own vocabulary (research 7141-61 section
  8). The methodology lists them.

### Semantic leg

- **Model.** granite-embedding-97m-multilingual-r2, int8, 384
  dimensions, Apache-2.0 with a LICENSE file in its repository, 97.9 MB
  (measured, research 7141-61 section 4), with
  granite-embedding-small-english-r2 (52.5 MB) as the fallback if spike S2
  shows it too slow (D7141-109).
- **Runtime.** `onnxruntime-web`'s Node build, WebAssembly only, with
  `@huggingface/tokenizers` (D7141-110): the one path that runs on every
  supported platform and in the CLI under Node's permission model
  (research 7141-61 section 3). Each needs its tool evaluation and Phase 2
  approval (D7141-069, RFC-0004 REQ-SEC-151) before it enters a
  `package.json`.
- **Input.** Record text only (REQ-SRC-023). Natural-language text is
  2.8% of line bytes; tool output is 24.8%, tool-call arguments 3.4%,
  base64 9.4%, harness payloads 28.2% (measured, S6 section 1), so
  embedding record text alone keeps the work small. The record's role is
  not part of the input; it stays in `viewsesh.db` for labels.
- **Chunking.** Whole text to 512 tokens, else 256-token windows
  (REQ-SRC-024): half of all texts have 44 tokens or fewer, 13% exceed
  512, the longest 12,713 (measured, S6 section 4), under the 64-window
  cap. Spike S4 may add window overlap or case folding (the model is
  cased); either changes the input or chunking rule, and so the
  generation key.
- **Query.** The worker embeds at most 128 tokens with the query
  template, finds the nearest binary codes by Hamming distance (400 until
  spike S4 sets the candidate count), reads their int8 vectors, rescores,
  takes each record's best window, drops records under the floor and
  keeps 200 (REQ-SRC-020). Binary codes keep
  93.79% of retrieval quality for all-MiniLM-L6-v2 but 74.77% for
  e5-base-v2 when rescoring the top 400 (measured by Hugging Face, quoted
  in research 7141-61 section 7), so spike S4 measures the chosen model
  and sets the candidate count and the floor.
- **Cache.** The worker keeps the answering generation's code blocks in
  memory (48 bytes per vector: 96 MB for 2,000,000, estimate) and
  re-reads the blocks of batches committed since, when `data_version` on
  `search.db` changes.
- **More like this.** The record's first-window vector is the query; no
  embedding runs (REQ-SRC-015).
- **Claims.** A semantic result is labelled "semantic (alpha)"; a
  semantic miss is never absence (REQ-SRC-017, RFC-0001 REQ-UI-029,
  D7141-038). Whether embeddings are bit-identical across platforms and
  thread counts is unknown until spike S5; ranking is repeatable for
  stored vectors (REQ-SRC-033), and each vector names the runtime that
  made it (REQ-SRC-066).

### Fusion

Each leg gives a ranked list. The keyword list holds T0's records by
BM25, then T1's, then those of T2' or of the corrected query, tiers never
interleaved; the semantic list holds records by their best window's score.
Reciprocal rank fusion scores a record Σ 1/(60 + rank) over the lists
that hold it (Cormack, Clarke and Büttcher, SIGIR 2009; 60 is
Elasticsearch's documented default; research 7141-61 section 8). It uses
ranks only, so BM25's scale, which changed between SQLite 3.53.2 and
3.54.1 for the same row (measured, research 7141-61 section 8), and the
similarity scale never mix. Records found by T0 form the first group, so
an exact match always outranks a record found only by meaning
(REQ-SRC-030): exact keyword search stays the first tier, as research
7141-61 section 12 advises under D7141-038, since a semantic miss is not
absence.

With semantic search off, fusion leaves the keyword order unchanged. Each
result keeps one label per method that found it; the labels are derived
values with method IDs in the methodology (`search-exact-v1`,
`search-variants-v1`, `search-spelling-v1`, `search-near-spelling-v1`,
`search-semantic-v1`, `search-more-like-this-v1`, `search-fusion-rrf-v1`
and `search-collapse-v1` for REQ-SRC-012). No score is shown or stored
(REQ-SRC-031).

The semantic leg may finish after the keyword leg: the app waits up to
250 ms (target) and otherwise shows the keyword results, then offers the
fused list in a status message (REQ-SRC-032), so the rows a user is
reading never move under them.

### Show in context

- **Results.** While a search is active, the library pane lists results
  (RFC-0011's layout), each with REQ-SRC-010's fields and a snippet built
  in TypeScript from the record's bytes: `record_fts` is contentless and
  `snippet()` returns NULL on it (research 7141-61 section 8).
- **Open.** Opening a result opens its session at its record, focused,
  the band describing the rows on screen (RFC-0001 REQ-UI-034), the
  matched words or semantic window marked as an overlay that changes no
  rendered text; Next Result and Previous Result walk the list
  (REQ-SRC-013).
- **Adjacent items.** Context shows neighbouring records of the same
  transcript and version from RFC-0002's `record` rows by `seq`, with no
  index (REQ-SRC-014); More Like This finds records near in meaning
  (REQ-SRC-015); T1 and T2 find words near in form and spelling.
- **One result per record text in a session.** A session that grew
  between acquisitions has versions that share most lines (RFC-0002
  REQ-DED-002), so the same record hash would appear once per version;
  REQ-SRC-012 shows it once, at the version the session view opens.

### Indexing

Keyword indexing is part of each ingest and reparse transaction
(REQ-SRC-007), so a committed record is at once found by T0. The rest is
the index process's:

1. **Wake** (REQ-SRC-045): at start, on the main process's report of a
   finished writing job, or when `data_version` shows a commit by another
   process (a CLI ingest).
2. **Check the binding** (REQ-SRC-051).
3. **Helpers**: when `record_fts` changed since `helper_state`, merge the
   vocabulary (REQ-SRC-008).
4. **Embed**, while `search.semantic` is on and indexing is not paused:
   in one read transaction take the next records above the mark in ID
   order; skip records not in a newest parse; compute each record text's
   SHA-256; embed only texts the generation lacks; then in one
   `search.db` transaction under `search.lock` write the vectors, codes,
   text map rows, the batch row with the custody head it read, and the
   new mark (REQ-SRC-044).
5. **Mark ready**: the first time the mark reaches the largest record ID
   seen at a wake, the generation becomes `ready`.

Record IDs rise with each commit, because one process writes at a time
(RFC-0002 REQ-STO-020) and SQLite gives each new row a larger ID than any
row before it; RFC-0002 is asked to declare `record.id` `INTEGER PRIMARY
KEY AUTOINCREMENT`, so that an ID is never reused after a v0.2 deletion
("Changes other documents need"). On `main` the column is `id` with no
stated rule: rowids rise as long as no row is deleted, which holds in
v0.1, and SQLite may reuse the largest ID once it is deleted, which v0.2
must rule out.

A reparse adds a parse beside the old one (RFC-0002 REQ-STO-028); its
records have new IDs above the mark and are indexed as new, but texts
already embedded cost nothing (REQ-SRC-025, 049). The older parse's rows
stay until compaction and never become results (REQ-SRC-050). Ingesting
a grown copy of a session likewise embeds only its new lines' texts.

Ingest is incremental and so is indexing: new content costs only its own
embedding, never a rebuild, and searches use whatever is indexed so far
(REQ-SRC-047), saying how much (REQ-SRC-018).

### Generations

"Does the entire model have to be reproduced?" No. The model is
pretrained, bundled and frozen per release: viewsesh never trains it.

- **Generation key**: SHA-256 of the canonical JSON of the model files'
  hashes, the tokenizer's hash, quantization, dimensions, input rule,
  chunking rule, templates and runtime epoch. Only a change of key, which
  a release makes on purpose, re-embeds the library (REQ-SRC-061).
- **Runtime versions.** A dependency bump of `onnxruntime-web` or the
  tokenizer (D7141-094) does not change the key; REQ-SRC-065's drift test
  decides whether old and new vectors may mix. If they drift, the pull
  request raises the runtime epoch, which makes a new generation.
- **Model change.** A release that changes the key bundles the previous
  model as well (REQ-SRC-064), so the old generation keeps answering with
  its own model while the new one builds in the background, as RFC-0002
  keeps an older parse until a reparse completes. A user who skips that
  release gets the new generation's partial coverage until it is ready.
  The transition release's installer is larger by the old model (estimate:
  97.9 MB).
- **Retirement.** When the new generation is `ready`, the old one is
  retired and its rows deleted in the background (REQ-SRC-063), through
  the same delete and compact paths v0.2 deletion uses (REQ-SRC-071).

### Deletion in v0.2

v0.1 deletes no stored content (RFC-0002 REQ-STO-016, D7141-013); v0.2
does (D7141-114). Deleting content needs its own custody design: what is
deleted, who asked, what the custody log and every content root then say.
That design is a v0.2 change to RFC-0002, not yet numbered, which this RFC
names and does not specify. What it must give the index is a log of
deleted record IDs, ordered, which the index process reads above its
deletion mark (REQ-SRC-072).

The index side is ready in v0.1:

- `record_fts` is created with `contentless_delete=1`, so deleting a
  record's keyword rows needs no rebuild, and `fts5vocab` follows deletes
  (research 7141-61 section 8); the helpers drop terms that reach 0
  (REQ-SRC-073).
- Each vector is keyed by its text and each record maps to a text
  (REQ-SRC-070): deleting a record removes its map row; when no record
  still maps to a text, its int8 rows go and its binary-code slots are
  cleared in their blocks' live bitmaps; compaction rewrites blocks with
  many cleared slots in the background.
- Results already skip records that are not present (REQ-SRC-050), so a
  deleted record never shows while the index catches up.
- v0.1 exercises delete and compact for retired generations and
  superseded parses (REQ-SRC-071), so v0.2 adds a caller, not a code path.

### Scale

D7141-114 sets tens of GB in v0.1 and hundreds later. Spike S6 measured
natural-language text at 2.8% of line bytes, giving 75,000 to 84,000
vectors for the 2.16 GB corpus (measured shares, estimated count, S6
section 1). Linear in bytes (estimate):

| Content | Vectors | Binary codes in memory | Search index on disk |
|---------|--------:|-----------------------:|---------------------:|
| 2.16 GB (the corpus) | 75,000 to 84,000 | 4 MB | 45 MB |
| 10 GB | 350,000 to 390,000 | 19 MB | 0.2 GB |
| 50 GB (REQ-SRC-080) | 1.7 to 1.9 million | 90 MB | 1 GB |
| 500 GB | 17 to 19 million | 0.9 GB | 10 GB |

The on-disk column assumes about 530 bytes per vector (int8, code, keys
and map rows; estimate). A binary scan took 13.6 ns per 384-bit vector on
one M5 Max core (measured, research 7141-61 section 7); assuming the
reference machine is 3 to 4 times slower per core (research's
assumption), 2,000,000 vectors scan in 82 to 109 ms (estimate), inside
REQ-SRC-082's 1 s.

**Where an approximate index takes over.** v0.1 scans exactly, behind
the vector index interface of REQ-SRC-071. When the scan's p95 on the
reference machine would exceed 250 ms of the semantic leg's 1 s budget,
an approximate index replaces it: at 41 to 54 ns per vector (estimate),
about 4.6 to 6.1 million vectors, or 120 to 175 GB of content (estimate).
That is beyond v0.1's tens of GB. The approximate index, IVF over the
binary codes in TypeScript (no addon, research 7141-61 section 7), is a
v0.2 change to this RFC, from the scale projection spike 7141-67 adds.
It keeps the stored vectors, so it needs no new generation.

**Keyword ranking at scale.** Ranking a word found in nearly every record
costs about 370 ms per GB of indexed text (measured, extrapolated,
research 7141-61 section 8). Record text and tool text are about 28 to 31%
of content bytes (estimate, S6 section 6), so a common word over 50 GB of
content would take 5 to 6 s to rank (estimate), past the 2 s bound.
REQ-SRC-083 shows the newest matches first (FTS5 can return matches in
rowid order without ranking them; inferred) and ranks in record-ID
chunks, checking the clock between chunks, since `node:sqlite` cannot
interrupt a running statement (RFC-0002, "SQLite limits"). The
20,000-match threshold is set on the reference machine.

**Build time.** Unknown until spike S2. At 1.9 to 231 embeddings a second
(the published range, research 7141-61 section 6), 80,000 vectors take
about 6 minutes to 12 hours, and 50 GB of content 2 to 280 hours
(estimate). Searches answer throughout (REQ-SRC-047); S2's numbers decide
the toggle's default and whether the fallback model ships (Unresolved
questions).

### Model supply

- **Manifest.** `packages/core/src/search/models.json` lists, per bundled
  model, the Hugging Face repository, the full 40-hex commit, each file's
  path, size and SHA-256 (ONNX weights, external data, `tokenizer.json`,
  the configuration and the licence), and the mirror asset names. The
  build compiles it in (REQ-SEC-450); the npm CLI carries it for
  `--model-dir` (REQ-SRC-094).
- **Fetch.** A `tools/` script, `npm run models:fetch`, streams each file
  from `https://huggingface.co/<repo>/resolve/<commit>/<path>` or from the
  mirror through SHA-256 and fails on a difference (REQ-SEC-451): no
  Python and no token for a public repository (research 7141-61 section
  5). It fetches only listed files, never pickle weights.
- **Mirror.** A Hugging Face commit can vanish (`super_squash_history`;
  research 7141-61 section 5), so the verified files are also published
  as assets of a project prerelease that RFC-0010's feed never reads as
  latest (D7141-111); RFC-0008 names it ("Changes other documents need").
- **Which repository.** The ONNX conversion is
  `onnx-community/granite-embedding-97m-multilingual-r2-ONNX`, a third
  party's, not IBM's (research 7141-61 section 12); spike S6 read its
  tokenizer at commit `536a9f241cb3f02a9c5995a1e708c784bd274859`. The pin
  is a commit at least 30 days old (RFC-0004 REQ-SEC-151, applied to
  weights by inference; Unresolved questions).
- **Approval.** The model, `onnxruntime-web` and `@huggingface/tokenizers`
  each get a tool-evaluation record and Phase 2 approval before they enter
  the build (D7141-069, 110).
- **Licence.** The model's Apache-2.0 licence ships with the app's
  third-party notices and shows in About (REQ-SRC-028).
- **Never at run time.** The app and the CLI never download a model
  (D7141-106, 111); the model reaches users only inside the app or a
  directory the user gives the npm CLI.

### CLI

`viewsesh search` runs both legs in its own process, as RFC-0001 runs
the core in `--cli` mode, and writes nothing (REQ-SRC-095). `viewsesh
index` does the index process's work for a library the app is not
indexing, for example on a machine without the app's window, under
`search.lock` (REQ-SRC-093); while the app's index process holds the
lock, `index` exits 4 or waits with `--wait`. `ingest` stays bounded by
bytes and embeds nothing (REQ-SRC-053). Under Node's permission model
(RFC-0001 REQ-SEC-021) both commands need read grants for the model
directory and run `onnxruntime-web` with one thread, which starts no
worker (research 7141-61 section 3); `search` there embeds the query on
its main thread.

### Spikes

Spikes S1 to S6 are research 7141-61 section 14's, run by mission
7141-67. D7141-108 puts semantic search in v0.1 whatever they find; each
outcome sets a target or picks an option this design allows. An outcome
that would change a requirement's text goes through RFC-0000.

| Spike | Sets | If it fails |
|-------|------|-------------|
| S1 runtime on every target, the CLI's permission model, the utility process and a worker thread in it; the lowest process priority per OS | that the design runs as written | the platform shows semantic search unavailable (REQ-SRC-027) and the session commander raises an RFI |
| S2 throughput and memory | batch size (REQ-SRC-046), thread count, the memory bound (REQ-SEC-454), the toggle's default, the fallback model | the English model, then a static model, as research 7141-61 section 4 lists |
| S3 query latency, also with the index process embedding (7141-67's added run) | REQ-SRC-082's target; the 250 ms wait of REQ-SRC-032 | a smaller candidate count; a separate query process (Alternatives) |
| S4 retrieval quality of binary and int8 codes | candidate count, floor, case folding, window overlap | more candidates for rescoring |
| S5 bit-identity across platforms and thread counts | REQ-SRC-065's tolerance; how provenance words cross-platform results | results name their runtime and platform |
| S6 text shares and vocabulary (done, v1.3) | chunking, input, sizing | none |
| Scale projection (7141-67's added run) | the approximate index's takeover point | v0.2's change |

## Alternatives

- Vectors in `viewsesh.db`: rejected; the writer lock, the evidence
  schema check and hand-overs would all carry derived data (Design, "The
  search index file").
- `sqlite-vec`, `hnswlib-node`, `usearch`, `vectorlite`: rejected for
  v0.1; no Windows arm64 build, loadable extensions or addons the
  permission model refuses, or no recent commit (research 7141-61 section
  7).
- transformers.js or `onnxruntime-node`: rejected for v0.1; native addons
  the CLI's permission model blocks, and ONNX Runtime's native builds send
  telemetry by default (D7141-110; research 7141-61 section 3).
- Downloading the model at run time: rejected; it adds hosts beyond
  RFC-0010 REQ-SEC-301's (D7141-024, 061, 106, 111).
- Query embedding in the index process, in a priority lane between
  batches: rejected; OS priority is per process, so a query would run at
  the lowest priority under load, and the index process could not exit
  when idle. Kept: one model copy fewer while indexing runs.
- A separate query process: not chosen; the worker thread isolates the
  WebAssembly work without a fourth process. The fallback if spike S1 or
  S3 finds the worker inadequate.
- Score fusion (normalized BM25 plus cosine): rejected; BM25's scale moves
  between SQLite versions (research 7141-61 section 8), and a weight would
  need tuning per library.
- Semantic results above exact ones, or tiers interleaved: rejected;
  exact matches lead so a user doing evidence work sees literal hits first
  (research 7141-61 section 12, D7141-038).
- A persistent trigram FTS index for typos: rejected for v0.1; 6.5 times
  the size of today's index (research 7141-61 section 8). A v0.2 opt-in
  for Chinese, Japanese and Thai.
- Keyword helpers built in memory at the first forgiving search (research
  7141-61 section 8): rejected at tens of GB; the build would stall the
  synchronous core utility process.
- Embedding tool output: rejected; two thirds of line bytes (S6) and
  little prose; it stays in the keyword index.
- Embedding during `ingest`: rejected; ingest would take hours and hold
  the writer lock (RFC-0002 REQ-STO-020).
- A new generation for every runtime bump: rejected; a full re-embed per
  dependency update. REQ-SRC-065 tests drift instead.
- RFC-0001's raw FTS5 "advanced syntax": dropped; the mapper covers
  Google-style syntax, and raw FTS5 lets input change the query (RFC-0004
  T9).
- macOS-only semantic search: not needed; the WebAssembly path runs on
  every platform (research 7141-61 section 10).

## Security and privacy

- **Hostile text.** Record text is tokenized and embedded, never
  followed (P10, D7141-029). Tokenization reads at most 1 MiB per record
  and embeds at most 64 windows, so a crafted line cannot exhaust memory
  or time (REQ-SEC-454; RFC-0004 T5). Snippets render as text with every
  marker, never as Markdown or HTML (REQ-SRC-011; T1, T8).
- **Query input.** Reaches FTS5 only as quoted literals in one bound
  parameter (REQ-SEC-457, REQ-SRC-002; T9).
- **Supply chain.** Model files are pinned by commit and SHA-256, fetched
  only from Hugging Face or the project's mirror, checked again at every
  load (REQ-SEC-450, 451; T13). Pinning stops a changed file, not a file
  that was bad when pinned; the ONNX conversion is a third party's
  (research 7141-61 section 12). ONNX files carry no Python code (research
  7141-61 section 12); pickle files are never fetched.
- **Network.** None: models, tokenizer and `.wasm` load from the bundle
  (REQ-SEC-452), and no native runtime with telemetry is loaded in v0.1
  (REQ-SEC-453; T3). RFC-0001 REQ-SEC-010's OS-level network test covers a
  session with semantic search on.
- **Stored data.** Vectors are derived from record text and may reveal
  some of it (how much is not measured); they sit unencrypted in the
  owner-only library folder like everything else (D7141-028, RFC-0002
  REQ-SEC-061). No query is logged or kept (REQ-SEC-456; T12). Remove
  Semantic Index deletes the vectors (REQ-SRC-029).
- **A tampered index.** `search.db` is opened defensively and checked,
  and a mismatch is set aside, never trusted (REQ-SEC-455; T6). It is not
  evidence: it is in no root, hand-over, export or verification
  (REQ-SRC-041), so altering it can mislead a search but cannot alter what
  `verify` attests.
- **Claims.** A semantic miss is never absence; results name their
  methods; nothing claims that search finds everything relevant
  (REQ-SRC-017, 022; D7141-038).

## Test plan

Fixtures are synthetic (D7141-010); spike S6's counts shape the
generated libraries. Pull requests wait only on the fast Linux checks; the
macOS and Windows rows run after a merge or nightly (D7141-095).

| Layer | Proves |
|-------|--------|
| Property over generated libraries and queries: T0 results equal an oracle that tokenizes with the same tokenizer; only searchable records are returned | REQ-SRC-001, 050 |
| Property over 20,000 generated hostile inputs (quotes, `-`, `OR`, `\|`, `*`, NUL and other C0, FTS5 keywords, column filters, `NEAR`): no error, operators as REQ-SRC-002 maps them, a query with no positive term refused and nothing run; a spy shows one bound `MATCH` parameter | REQ-SRC-002, REQ-SEC-457 |
| Property over generated vocabularies: T1 matches exactly the terms sharing a folded or stemmed key, at most 32; T2 candidates equal a brute-force edit-distance oracle with transpositions, in the stated order; terms under 4 characters or with a digit never suggested | REQ-SRC-003, 004 |
| DOM tests: "Showing results for", "Search instead for" and "Did you mean" in each case; the setting turns T2' on and its labels appear | REQ-SRC-005, 006 |
| Property over generated records with each search role, base64 runs at 255 and 256 characters, and unparsed lines with invalid UTF-8: the keyword index holds exactly the specified text | REQ-SRC-007 |
| Integration: before the helpers are built a search runs T0 alone and says so; after an ingest the merge adds new terms; after a contentless delete in a test build a term at 0 documents is dropped; completions come from the vocabulary only and a past query never appears | REQ-SRC-008, 009, 073 |
| DOM tests over fixtures: result fields, labels as `RenderValue`s with method IDs, snippets with REQ-UI-026, 027 and 051 markers and no element built from content, match marks with accessible text | REQ-SRC-010, 011 |
| Property over generated extends chains: one result per record hash per session, at the version REQ-UI-052 opens, with the right count of other versions | REQ-SRC-012 |
| E2E: opening a result focuses its record in its version with the band matching; Next and Previous Result; Context shows k records before and after in source order for k 1 and 10; More Like This runs without embedding (spy) and labels its results; scope and order, ties by row hash | REQ-SRC-013 to 016 |
| DOM tests: "no match by" names each method run and the coverage; result counts, methods and coverage arrive as status messages (accessibility-tree probe); every search control by keyboard alone; labels present as text with colours removed | REQ-SRC-017 to 019 |
| Integration with an injected deterministic test embedder, and with the real model in the nightly job: candidates, rescoring, floor and the 200 limit as specified; with the setting off, no model file is opened (spy), no worker or index process embeds, no semantic label shows; switching the setting takes effect without a restart | REQ-SRC-020, 021 |
| DOM tests: every semantic element carries "semantic (alpha)" | REQ-SRC-022 |
| Property over generated records: only record text is embedded; tool text, base64 and harness payloads never reach the tokenizer (spy); texts of 512 and 513 tokens give 1 and 3 inputs; a 20,000-token text gives 64 windows and "partly embedded"; identical texts in two records are embedded once | REQ-SRC-023 to 025 |
| Unit: a 500-token query is cut to 128 tokens and the list says so | REQ-SRC-026 |
| Fault injection: a model file with one changed byte, a missing tokenizer, a `.wasm` that fails to instantiate: keyword search works and the reason shows; About and `--version` name model, commit, licence, tokenizer and runtime | REQ-SRC-027, 028, REQ-SEC-450 |
| E2E: Settings shows the index size; Remove Semantic Index asks, deletes the vectors and starts a new generation while the setting is on | REQ-SRC-029 |
| Property over generated keyword and semantic lists: order equals a reference implementation of the two groups and the fusion formula, ties by row hash; repeated runs give identical output; no score appears in the DOM, the JSON output or the search index | REQ-SRC-030, 031, 033 |
| E2E with a semantic leg delayed by a test hook: keyword results show at 250 ms, a status message offers the fused list, and shown rows do not move until it is used | REQ-SRC-032 |
| Schema test: `viewsesh.db` holds no vector or helper table; a hand-over, an export and `verify` read no search-index file (spy); deleting `search.db` and restarting rebuilds it with equal results | REQ-SRC-040, 041 |
| Bundle and process checks: the embedding and helper modules load only in the index process and the query worker; the index process's priority reads as the lowest on each OS; its `viewsesh.db` connection is read-only and never opens `viewsesh.lock` | REQ-SRC-042, 043 |
| Kill the index process at injected points in a batch (SIGKILL; Windows `TerminateProcess`): after restart no vector is stored twice, at most one batch is lost, and the mark equals the last committed batch's | REQ-SRC-044 |
| Integration with an injected clock: indexing starts at start, after a reported writing job, and after a commit by a second process seen through `data_version`; the process exits after 60 s idle and starts again on the next report | REQ-SRC-045 |
| Integration with an injected slow model: batches stay under the bound, and pause, quit and the setting act within one batch; the pause survives a restart | REQ-SRC-046, 048 |
| E2E: searches during a build return results with coverage below 100% and never wait; progress shows records examined of searchable records as a status message | REQ-SRC-047, 048 |
| Unit with a test adapter at 1.0.0 and 1.1.0: after a reparse the new parse's records are indexed, unchanged texts reuse their vectors (spy: no embedding), and the 1.0.0 records never appear in results | REQ-SRC-049, 050 |
| Integration: a `viewsesh.db` replaced by an older copy, one from another library, and one whose largest record ID is below the mark each make the index set aside and rebuilt, with a log line | REQ-SRC-051 |
| Fault injection: three index-process crashes within 10 min stop restarts with a message after the stated backoff; search still answers; no custody entry is written | REQ-SRC-052 |
| CLI test: `ingest` writes keyword rows and opens no model (spy) | REQ-SRC-053 |
| Unit over generated generation records: every field of REQ-SRC-060 present; a key change starts a generation and a runtime version alone does not; queries pick the newest ready generation whose model is bundled, else the building one; a new ready generation retires the old and deletes its rows | REQ-SRC-060 to 063 |
| Packaging test: a build whose key differs from the previous release's bundles both models; an integration test over a library with only an old generation whose model is absent answers from the new one with coverage | REQ-SRC-064 |
| CI check on a pull request that bumps `onnxruntime-web` or the tokenizer: the committed synthetic set is embedded and compared with golden vectors; a drift below the tolerance fails unless the runtime epoch rises | REQ-SRC-065 |
| DOM test: a record's provenance panel names each vector's generation and runtime version | REQ-SRC-066 |
| Property over generated add and delete sequences in a test build: deleting a record removes its map row, and its text's vectors and code slots only when no record maps to it; search results equal those of a fresh index built without the deleted records; compaction keeps them equal | REQ-SRC-070, 071 |
| Unit with a test deletion log: deletions above the mark apply in the transaction that raises it; v0.1 libraries keep the mark at 0 | REQ-SRC-072 |
| Performance job on the reference machine, in a dedicated job as RFC-0001's REQ-UI-032 row runs, with 2,000,000 generated vectors and the index process embedding: the semantic leg's p95 is within 1 s, and REQ-STO-002's lag and REQ-UI-032's first page hold; a local run on a generated 50 GB library before each release checks every bound of this RFC | REQ-SRC-080 to 082 |
| Integration with a generated library where one word is in every record: the newest 50 show first, labelled; ranking proceeds in chunks; at an injected 2 s bound the search stops, shows what it has and names the unfinished leg | REQ-SRC-083, 084 |
| CLI tests on three OSes under Node, the floor Node and packaged `--cli` mode: every flag, `--help`, plain and JSON lines output with markers, the settings default, coverage stated, nothing written (file hashes unchanged), exit codes 0, 2, 3 and 4; `index` with the lock held exits 4 and waits with `--wait`; the npm CLI with no model, a bad `--model-dir` and a good one | REQ-SRC-090 to 095 |
| Unit with a local test server: the fetch script takes only listed files from the pinned commit or the mirror, fails on a changed byte or an unlisted file, and leaves no file on failure | REQ-SEC-451 |
| OS-level network accounting (RFC-0001 REQ-SEC-010's test) over a scripted session with semantic search on, indexing and searching: no connection and no DNS query by the index process, the worker or the CLI; a loader spy shows every model and `.wasm` path inside the bundle | REQ-SEC-452 |
| Bundle scan and lint: no import of `onnxruntime-node`, `@huggingface/transformers` or a native inference addon | REQ-SEC-453 |
| Property over generated hostile texts (a 4 MiB line of one repeated character, 10 MB of mixed scripts, deep Unicode combining sequences, 100,000 short words): tokenization reads at most 1 MiB, at most 64 windows are embedded, and the index process stays under the bound | REQ-SEC-454 |
| Integration: a `search.db` with another `application_id`, an extra trigger, or an unknown `user_version` is set aside as `search.db.refused`, logged and rebuilt; a second refusal replaces the first | REQ-SEC-455 |
| Scripted session with sentinel strings in records and queries: no sentinel in product logs, `settings.json` or `search.db` outside vectors and helpers | REQ-SEC-456 |

## Unresolved questions

1. **Toggle default.** Suggested answer: on, labelled alpha, unless spike
   S2 shows indexing too heavy for a laptop (for example, more than a day
   to index 10 GB of content on S2's smallest Mac); then off, with a
   first-run line offering it.
2. **Pause on battery?** Suggested answer: not in v0.1; the lowest OS
   priority, the batch bound and Pause serve; revisit after S2 measures a
   laptop.
3. **Does the model pin follow D7141-094's automated pin moves?** A new
   model commit means a new generation key and a full re-embed in every
   library. Suggested answer: no; the model manifest is outside
   REQ-BLD-094's automatic pull requests, and a model change is a release
   decision made by pull request with REQ-SRC-064's transition. This
   narrows D7141-094, so it needs the commander's word.
4. **The 30-day age rule for model weights.** Suggested answer: apply
   RFC-0004 REQ-SEC-151 to the pinned commit's date, as research 7141-61
   section 11 infers; the date of commit `536a9f24` is not yet read, so
   the tool-evaluation record reads it.
5. **Searches during a long ingest.** Suggested answer: keep queries in
   the core utility process with ingest yielding between bounded steps;
   if S3's run under load shows the first page over REQ-UI-032's 500 ms,
   move queries to a read-only search process.
6. **The mirror's form.** Suggested answer: one prerelease per model
   commit, tagged `models-<model slug>-<first 12 hex of the commit>`,
   immutable, never latest, its assets named after the model's files;
   RFC-0008 adds the name and a check ("Changes other documents need").
7. **If S1 fails on a platform.** Suggested answer: that platform shows
   semantic search unavailable (REQ-SRC-027) while the others ship it;
   the session commander raises an RFI before v0.1, since D7141-108 puts
   semantic search in v0.1 and P4 asks for every platform.
8. **Chinese, Japanese and Thai word search.** Suggested answer: a v0.2
   opt-in trigram index that shows its size, `MATCH` only (research
   7141-61 section 13, question 7); the semantic leg, multilingual,
   covers them in meaning in v0.1.
9. **Which RFC designs v0.2 content deletion?** Suggested answer: a v0.2
   change to RFC-0002 that defines deletion's custody events and the
   ordered log of deleted record IDs REQ-SRC-072 reads.

## Changes other documents need

PR 2 of mission 7141-68 makes these changes after each owner's pull
request merges, rewriting each old text against `main` as it then stands.
The old texts below are from `main` at `3c72cad`, except RFC-0011's, from
pull request 8 at `97d3c67`. Mission 7141-63 renumbers RFC-0001 and
RFC-0002 requirements (new ranges REQ-SEC-400 to 449 and REQ-STO-100 to
149); the IDs here are `main`'s.

**[rfcs/README.md](README.md)** (owner 7141-62): an index row and the
ranges.

```text
new row after 0011's: | [0012](0012-search.md) | Search | Proposed |
old: | `REQ-SEC-300` to `349` | 0010 |
new: | `REQ-SEC-300` to `349` | 0010 |
     | `REQ-SEC-450` to `499` | 0012 (search) |
old: | `REQ-UPD-001` and up | 0010 (updates; the area is declared there) |
new: | `REQ-UPD-001` and up | 0010 (updates; the area is declared there) |
     | `REQ-SRC-001` and up | 0012 (search; the area is declared there) |
```

**[RFC-0008](0008-repository-build-release.md)** (owner 7141-62;
Accepted, so by pull request under D7141-056): the area, the names, the
fetch and the mirror.

```text
old: - **Areas.** `BLD` (repository, build, CI and release) joins RFC-0000's
       requirement areas.
new: - **Areas.** `BLD` (repository, build, CI and release) and `SRC`
       (search, RFC-0012) join RFC-0000's requirement areas.

old (Naming conventions, Library row): its files (`viewsesh.db`,
     `viewsesh.lock`, `work/`, `logs/`) are named in RFC-0002, "Library files"
new: its files (`viewsesh.db`, `viewsesh.lock`, `search.db`, `search.lock`,
     `work/`, `logs/`) are named in RFC-0002, "Library files"

new row after "Update feed":
| Model mirror | a prerelease tagged `models-<model slug>-<first 12 hex of the commit>`, never latest, its assets named after the model's files with `/` as `-` | RFC-0012, "Model supply"; a new REQ-BLD requirement fails a model release that is not a prerelease or names a file the manifest does not list |
new row: | Model manifest | `packages/core/src/search/models.json` | RFC-0012 REQ-SEC-450, 451 |
new row: | npm script | `models:fetch` | RFC-0012 REQ-SEC-451 |

new text in "Toolchain pins": The model manifest is not a pin REQ-BLD-094
moves; a model change is a release decision (RFC-0012, Unresolved
question 3, pending the commander's word).
new text in "Release artifacts": the app bundles the model files and the
onnxruntime-web .wasm (installer about 98 MB larger, estimate; about
150 MB in a release that changes the model, RFC-0012 REQ-SRC-064), and
the third-party notices carry the model's Apache-2.0 licence.
```

**[RFC-0004](0004-threat-model.md)** (owner 7141-62): the Summary's list
of cross-checked RFCs gains RFC-0012, and these threat rows map its
`REQ-SEC` IDs (Requirements cell old, new; residual risk additions):

```text
T3  old: REQ-SEC-003, 009, 010, 021, 300, 301, 309, 314
    new: REQ-SEC-003, 009, 010, 021, 300, 301, 309, 314, 452, 453
T5  old: REQ-SEC-012, 018, 054, 055, 056, 057, 066, 260, REQ-UI-057
    new: REQ-SEC-012, 018, 054, 055, 056, 057, 066, 260, 454, REQ-UI-057
    residual risk, appended: "; embedding a library of tens of GB takes
    hours (RFC-0012, spike S2), during which semantic coverage is partial
    and labelled"
T6  old: REQ-SEC-021, 059, 060, 065
    new: REQ-SEC-021, 059, 060, 065, 455
T9  old: REQ-UI-030
    new: REQ-SEC-457, REQ-UI-030, REQ-SRC-002
T12 old: REQ-SEC-020, 101, 102, 261, REQ-PRV-011, 012
    new: REQ-SEC-020, 101, 102, 261, 456, REQ-PRV-011, 012
    residual risk, appended: "; the semantic index's vectors, derived
    from record text, sit unencrypted in the library folder and may
    reveal some of it (D7141-028, RFC-0012)"
T13 old: REQ-SEC-014, 151, 152, 153, REQ-BLD-010,
    new: REQ-SEC-014, 151, 152, 153, 450, 451, REQ-BLD-010,
    residual risk, appended: "; the bundled model's ONNX conversion is a
    third party's, pinned by SHA-256, which stops a changed file but not
    one that was bad when pinned (RFC-0012, "Model supply")"
```

**[RFC-0001](0001-architecture.md)** (owner 7141-63; after its splits
merge):

```text
old: | REQ-UI-030 | When a user searches, the app shall pass the query as an FTS5 string literal unless advanced syntax is on, link each result to its record, and label results derived with the tokenizer named (`unicode61 remove_diacritics 0`). [example] |
new: | REQ-UI-030 | When a user searches, the app shall search as RFC-0012 specifies, link each result to its record, and label each result derived with the method or methods that found it (RFC-0012 REQ-SRC-010). [example] |

old: | REQ-UI-031 | If a search finds nothing, then the app shall say "no match by <method>", never that the text is absent. [example] |
new: | REQ-UI-031 | If a search finds nothing, then the app shall say "no match by <methods>", naming each method that ran (RFC-0012 REQ-SRC-017), never that the text is absent. [example] |

old: | REQ-UI-046 | If a search reaches its time bound (RFC-0002 REQ-SEC-060), then the app shall say the search was incomplete and show the results found so far, never "no match". [example] |
new: | REQ-UI-046 | If a search reaches its time bound (RFC-0002 REQ-SEC-060), then the app shall say the search was incomplete, naming each leg that did not finish (RFC-0012 REQ-SRC-084), and show the results found so far, never "no match". [example] |

old (REQ-CLI-001): `handover` and `export` (RFC-0009 REQ-EXP-221: HTML, Markdown and JSON; PNG and PDF stay in the app);
new: `handover`, `export` (RFC-0009 REQ-EXP-221: HTML, Markdown and JSON; PNG and PDF stay in the app), `search` and `index` (RFC-0012 REQ-SRC-090);

old (REQ-STO-005): with `node:sqlite` providing FTS5, contentless delete, JSONB and WAL.
new: with `node:sqlite` providing FTS5, contentless delete, JSONB and WAL, and `onnxruntime-web`'s WebAssembly build running the bundled model with one thread (RFC-0012).

old (REQ-SEC-009): Main, utility, update, preload and CLI code shall import
new: Main, utility, index, update, preload and CLI code shall import

old (REQ-SEC-013, end): writes no custody entry (RFC-0010 REQ-UPD-011). [example] |
new: writes no custody entry (RFC-0010 REQ-UPD-011), and the index process's exit follows RFC-0012 REQ-SRC-052 and writes none. [example] |

old (REQ-SEC-021): the library and the command's input (the chosen root of `ingest`, the target of `verify`),
new: the library and the command's input (the chosen root of `ingest`, the target of `verify`, the model directory of `search` and `index`),

old (Components): utility process  core: ingest, store, search, verify, session exports;
new: utility process  core: ingest, store, search, verify, session exports;
                      semantic queries in a worker thread (RFC-0012);
new lines after the update process's entry:
  index process    started by the main process at the lowest OS priority:
                   embeddings and keyword helpers (RFC-0012); reads
                   viewsesh.db without the writer lock; writes search.db
```

**[RFC-0002](0002-data-model-provenance-dedup.md)** (owner 7141-63;
after its splits merge):

```text
old (Storage): record(id, row_hash, version_id, locator_kind, locator, record_sha256, seq,
new:           record(id INTEGER PRIMARY KEY AUTOINCREMENT, row_hash, version_id,
               locator_kind, locator, record_sha256, seq,
new bullet under Storage: - `record.id` is never reused, even after a v0.2
  deletion, and rises with each commit under the one writer, so RFC-0012's
  high-water marks follow it; `record_fts`'s rowid is the record's `id`,
  and its `text` is the text RFC-0012 REQ-SRC-007 defines.

new row in "Library files":
| `search.db`, `search.db-wal`, `search.db-shm`; `search.lock`, `search.lock-journal` | RFC-0012's search index and its writer lock: derived data, rebuildable from `viewsesh.db`, in no root, hand-over or verification (RFC-0012 REQ-SRC-041); `application_id` `0x76737263` (ASCII `vsrc`) |

old: | REQ-STO-029 | No code but the `Store` module shall open `viewsesh.db`, its `-wal` and `-shm` files, `viewsesh.lock` or a working directory's `owner.lock`, and the `Store` module shall open them only through SQLite connections. [example] |
new: | REQ-STO-029 | No code but the `Store` module shall open `viewsesh.db`, its `-wal` and `-shm` files, `viewsesh.lock` or a working directory's `owner.lock`, no code but RFC-0012's `SearchIndex` module shall open `search.db`, its `-wal` and `-shm` files or `search.lock`, and each shall open them only through SQLite connections. [example] |

new sentence at the end of "One writer", Readers: RFC-0012's index
process is such a reader: it never takes the writer lock, and writes only
`search.db`, under `search.lock`.

new bullet in "Unresolved questions": v0.2 content deletion needs its own
change to this RFC: its custody events, and an ordered log of deleted
record IDs that RFC-0012 REQ-SRC-072 reads.
```

**[RFC-0003](0003-ingest-adapters.md)** (no other owner; PR 2 at any
time):

```text
old (REQ-ING-001): its claim rules, its field map and field catalog,
new: its claim rules, its field map, with each field's search role (`text`, `tool` or `none`, RFC-0012 REQ-SRC-007, 023), and field catalog,
```

**RFC-0011** (owner 7141-66; not yet on `main`; after pull request 8
merges):

```text
old: ### Search (placeholder)

     The toolbar keeps a search field and the Find command (Command or
     Control+F). RFC-0012, written after research 7141-61, specifies search's
     screens and behaviour (D7141-105); until it is accepted, RFC-0001
     REQ-UI-030 to 032 and 046 are the search requirements, and this RFC adds
     none.
new: ### Search

     The toolbar keeps a search field and the Find command (Command or
     Control+F), with the scope and order of RFC-0012 REQ-SRC-016. While a
     search is active, the library pane lists its results; RFC-0012
     specifies search's behaviour and results (D7141-105, 108).

new Settings rows after "Updates":
| Search | `search.semantic` | `true`, `false` (`true`, RFC-0012 Unresolved question 1) | RFC-0012 REQ-SRC-021 |
| Search | `search.nearSpellings` | `true`, `false` (`false`) | RFC-0012 REQ-SRC-006 |
| Search | `search.indexingPaused` | `true`, `false` (`false`) | RFC-0012 REQ-SRC-048 |

old (REQ-UI-210): update notices; search result counts)
new: update notices; search result counts and indexing progress, RFC-0012 REQ-SRC-018, 048)

old (REQ-UI-208): and the update notice and restart control (RFC-0010 REQ-UPD-008, 010).
new: the update notice and restart control (RFC-0010 REQ-UPD-008, 010); and search indexing progress with Pause and Resume (RFC-0012 REQ-SRC-048).

new commands (Edit menu, after Find): Find Next and Find Previous, RFC-0012
REQ-SRC-013's Next Result and Previous Result: Command+G and
Shift+Command+G on macOS, F3 and Shift+F3 on Windows and Linux.
```

**[docs/methodology.md](../docs/methodology.md)** (owner 7141-63):

```text
new rows in "Derived values and their methods":
| `search-exact-v1`, `search-variants-v1`, `search-spelling-v1`, `search-near-spelling-v1` | Keyword results by tier: exact words, accent and word-form variants, a spelling correction, near spellings | RFC-0012 REQ-SRC-001 to 006 |
| `search-semantic-v1`, `search-more-like-this-v1` | Semantic results from the named generation's model, and from a record's own vector | RFC-0012 REQ-SRC-015, 020 |
| `search-fusion-rrf-v1` | The order of a result list: exact matches first, then reciprocal rank fusion with k = 60 | RFC-0012 REQ-SRC-030 |
| `search-collapse-v1` | One result per record hash per session | RFC-0012 REQ-SRC-012 |
new bullets in "Known limitations":
- A search that finds nothing shows no match by the methods it ran, not
  that the text is absent; semantic search, an alpha, can miss relevant
  records, and its results may differ between platforms (RFC-0012).
- Keyword search folds case by Unicode 6.1, stems English only, and does
  not split Chinese, Japanese or Thai runs into words (RFC-0012).
```

**`PRIVACY.md`** (no other owner; PR 2 at any time): a paragraph saying
that semantic search runs on the user's machine with a bundled model,
sends nothing anywhere, keeps vectors derived from transcript text in
`search.db` in the library folder, keeps no query history, and that
Remove Semantic Index deletes the vectors.

**`docs/features.json` and `docs/progress.md`** (owner 7141-62): this
RFC's features and progress entry when it is accepted (D7141-071).

## Sources

- Research [7141-61](../docs/research/7141-61-search-research.md),
  sections 1 to 14, read 2026-12-09: runtimes, models, licences, Hugging
  Face, index sizes, vector storage and its measurements, forgiving
  keyword tiers and their probes, fusion, the macOS option, implications
  and spikes. Its own sources (Node, ONNX Runtime, model cards, SQLite,
  reciprocal rank fusion) were read through a browser by its delegates on
  2026-12-09; this RFC quotes none of them directly.
- Spike S6 of mission 7141-67, `docs/research/7141-67-s6-corpus-counts.md`
  v1.3 (in that mission's pull request), sections 1 to 8: text shares,
  token lengths, vocabulary and sizing for eight real sessions, counts
  only.
- [docs/decisions.md](../docs/decisions.md): D7141-105 to 114 as mission
  7141-62 records them (in its pull request, not yet on `main`), and the
  decisions named in Motivation.
- The commander's prompts of 2026-12-09, quoted in Motivation, from
  session 64a39e81's transcript.
- [RFC-0001](0001-architecture.md),
  [RFC-0002](0002-data-model-provenance-dedup.md),
  [RFC-0003](0003-ingest-adapters.md), [RFC-0004](0004-threat-model.md),
  [RFC-0008](0008-repository-build-release.md) and
  [RFC-0010](0010-updates.md) at `3c72cad`, and RFC-0011 v1.2 (pull
  request 8, `97d3c67`).
