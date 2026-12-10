# 7141-78-results-arch: RFC-0012 v1.18 and RFC-0011 v1.7 texts (v1.1)

v1.1 applies design review f899-5-design-r1 (round 1: 5 blocking, 10 minor
findings, all taken). Texts to insert once PR #42 (RFC-0012 v1.17) has
merged. IDs start after PR #42's REQ-SRC-326.

## RFC-0012

### REQ-SRC-030, amended in place

"... of 1/(60 + rank), where rank is a record's place, counted from 1, in
that list among the group's records only, ..."

### Version entry (top of Versions)

- v1.18 (2026-12-10, mission 7141-78-results-arch): the architecture that
  lets v0.2 redesign how keyword and semantic results are combined and
  shown without reworking the search legs or the store (D7141-148),
  from [research 7141-78][r78]. v0.1's order is unchanged: REQ-SRC-030
  stands, now as the one fusion strategy.
  - New: REQ-SRC-327, the leg contract (places from 1, method IDs,
    evidence, scores in memory only); 328 to 336, fusion strategies (for
    the relevance order, pure, a total order, the exact-first groups
    outside every strategy, `search-fusion-rrf-v1` the one v0.1 strategy,
    a new method ID for any change, a re-ranking stage that is the
    identity in v0.1); 337 to 343, the result model (typed and versioned,
    with every field its consumers show, statements as typed values, no
    score, the one input of the app's results view and of the CLI's plain
    and `--json` output, a new model when late semantic results arrive);
    344 to 354, the relevance harness (a synthetic graded set, the legs
    run once and every strategy over the same lists in memory, defined
    figures with a seeded randomization test, a standard-library Python
    oracle, the exact-first and determinism checks, and the corpus tier's
    limits).
  - Meanings made explicit (old -> new), from the gaps research 7141-78
    found (section 6.4): REQ-SRC-030 "rank is a record's place in that
    list among the group's records only" -> its place counted from 1
    among the group's records only, as Cormack et al. and Elasticsearch
    count it (REQ-SRC-030, 332); "the keyword list", depth unstated ->
    every record the keyword leg found within REQ-SRC-084's bound
    (REQ-SRC-327); the group boundary, unshown -> a heading per group in
    the relevance order (RFC-0011 REQ-UI-242). REQ-SRC-240 "JSON lines
    with a versioned schema" -> the result model's lines (REQ-SRC-341);
    the per-leg places in them are places, not the scores REQ-SRC-031
    keeps from view. The per-leg places and the heading per group are the
    session commander's rulings on this mission's questions (review
    after). Unresolved question 10 also lists research 7141-79's
    blink-8M-plus-granite fusion as a proposal (RFI ddbc-2-1).
  - Design, "Fusion" gains the pipeline and the reasons; the test plan,
    Motivation, Unresolved question 10, "Changes other documents need"
    (RFC-0011 v1.7 made in this pull request; the methodology's
    `search-fusion-rrf-v1` row cites the new requirements) and Sources
    follow. Design review f899-5-design-r1 (round 1) applied: leg places
    over the whole list with group-local ranks inside the strategy; the
    fusion strategy for the relevance order only; every field the
    consumers show in the model; the harness running strategies in
    memory with defined figures and a seeded test; one obligation per
    requirement.

### Motivation table, new row after the aggregation row

| "have we defined how semantic and text search results will be aggregated and presented to users? ... v.1 should plan for this with proper architecture/modularity/scaffolding." | REQ-SRC-327 to 354; D7141-148; Design, "Fusion"; Unresolved question 10; RFC-0011 REQ-UI-240 to 242 |

### New sections after "Ranking"

### Fusion strategies

| ID | Requirement (EARS) |
|----|--------------------|
| REQ-SRC-327 | Each leg shall hand fusion its whole list in leg order (the keyword leg every record it found within REQ-SRC-084's bound, the semantic leg at most REQ-SRC-157's 200), each entry holding the record, its place in that list counted from 1, the method IDs of the tiers or methods that found it, its evidence (the matched terms, variants or spellings, or the semantic window) and its BM25 or similarity score, the score held in memory only (REQ-SRC-031, 175). [property] |
| REQ-SRC-328 | When a search orders by relevance (REQ-SRC-149), viewsesh shall order its result list with a fusion strategy, except a query of filters alone (REQ-SRC-104) and the most recently added matches of REQ-SRC-083: a function registered under a versioned method ID that maps the legs' lists of REQ-SRC-327 and the query's options to one ordered list, reading no file, database, setting, clock or random source and keeping no state between calls. [property] |
| REQ-SRC-329 | A fusion strategy shall return a total order, ties by record row hash, so that the same lists and options give the same list (REQ-SRC-033). [property] |
| REQ-SRC-330 | The search shall place the records found by T0 in the first group and every other record in the second before a fusion strategy runs. [property] |
| REQ-SRC-331 | A fusion strategy shall order records within each group only. [property] |
| REQ-SRC-332 | viewsesh shall register one fusion strategy in v0.1, `search-fusion-rrf-v1`: REQ-SRC-030's order with k = 60, where a record's rank in a leg's list is its place, counted from 1, among that group's records in the list REQ-SRC-327 hands over. [property] |
| REQ-SRC-333 | When a fusion strategy's order or parameters change, the changed strategy shall take a new method ID. [example] |
| REQ-SRC-334 | A fusion strategy replaced under REQ-SRC-333 shall stay in the registry the relevance harness reads, while the app and `search` use only the strategy the build names. [example] |
| REQ-SRC-335 | The search shall pass the fused list through a re-ranking stage that returns its input unchanged in v0.1. [property] |
| REQ-SRC-336 | The re-ranking stage shall move no record between groups. [property] |

### Result model

| ID | Requirement (EARS) |
|----|--------------------|
| REQ-SRC-337 | The search process and `search` shall give each answer as a result model, a typed value with a schema version that holds the list's scope and order (REQ-SRC-016, 149) and, for a relevance order, the fusion strategy's method ID and the re-ranking stage's method ID when it is not the identity; each leg that ran, with its method IDs and its state (complete, pending, unavailable with its reason, or stopped at REQ-SRC-084's bound); the answering generation and its coverage; the filters applied; the statements of REQ-SRC-017, 018, 083, 127 to 129, 134, 138 to 140, 150 to 152, 167, 231, 232 and 234, each as its kind and parameters with the state its control needs, never as display text; and its results (REQ-SRC-338). [example] |
| REQ-SRC-338 | Each result of a result model shall hold its record reference (session, version, record ID and locator), REQ-SRC-010's harness, native session ID or `none`, kind, role and parsed instant, its group, its place from 1, its labels by method ID, each leg's place from 1 in its whole list (REQ-SRC-327) and evidence, its snippet with its match ranges, its count of other versions (REQ-SRC-145), its flags (REQ-SRC-165, 323), whether it offers More Like This (REQ-SRC-015) and, when Context is asked for (REQ-SRC-014, `--context`), its context records as snippets. [example] |
| REQ-SRC-339 | The result model shall hold no BM25, similarity or fusion score. [property] |
| REQ-SRC-340 | The app's search results view and the CLI's plain and `--json` output shall each be built from the result model alone, reading no leg's list and no search index. [example] |
| REQ-SRC-341 | `search --json` shall print the result model as REQ-SRC-240's JSON lines: a first line with the schema version and every field that is not per result, then one line per result. [example] |
| REQ-SRC-342 | When a field of the result model is removed or changes meaning, the model's schema version shall rise. [example] |
| REQ-SRC-343 | When semantic results arrive after the app shows a result model whose semantic leg is pending (REQ-SRC-032), the search process shall send the completed list as a new result model. [example] |

### Relevance evaluation

| ID | Requirement (EARS) |
|----|--------------------|
| REQ-SRC-344 | The repository shall hold a relevance set in `fixtures/synthetic`: generated records, queries in the categories of Design, "Fusion" (exact identifiers, word forms, typos, paraphrases, questions, other languages, and queries with no relevant record) and their judgments graded 0 to 3, in TREC qrels form, with a version. [example] |
| REQ-SRC-345 | For each query of the relevance set, the relevance harness shall run the legs once through the core's search API and give their lists, in memory, to each strategy of the registry, taking each strategy's result model in `search --json`'s line form (REQ-SRC-341). [example] |
| REQ-SRC-346 | The relevance harness shall run with the bundled model in the nightly job and on demand, and with an injected deterministic test embedder in the pull request checks. [example] |
| REQ-SRC-347 | The relevance harness shall compute, per strategy over its first 100 results, nDCG@10 with gain equal to the grade and discount log2(place + 1), Recall@10, Recall@100, Success@10 and reciprocal rank for each query with at least one relevant record, their means over those queries, the count of queries with none, and, for each pair of strategies, a two-sided paired randomization test of the mean nDCG@10 difference over 10,000 sign assignments drawn from the seeded generator Design, "Fusion" names. [property] |
| REQ-SRC-348 | A standard-library Python oracle shall compute REQ-SRC-347's figures from the same judgments and runs. [property] |
| REQ-SRC-349 | The relevance harness shall fail when any figure differs from the oracle's by more than 1e-9. [property] |
| REQ-SRC-350 | The relevance harness shall fail when a strategy places a record not found by T0 above one found by T0 in the same list. [property] |
| REQ-SRC-351 | The relevance harness shall fail when two runs over the same input give different lists. [property] |
| REQ-SRC-352 | The relevance harness shall record, with its figures, each strategy's method ID, the generation, the relevance set's version, the build and the test's seed. [example] |
| REQ-SRC-353 | When the relevance harness runs over a real library (the opt-in corpus tier), it shall print counts and figures only. [example] |
| REQ-SRC-354 | When the relevance harness runs over a real library, it shall write its judgments and runs outside the repository (D7141-029, D7141-088; REQ-SEC-456). [example] |

### Design, "Fusion": text appended after the existing paragraph

The pipeline, in the search process and in `search` alike:

```text
keyword leg  -+                                        +-> app: presentation
              +-> groups -> strategy -> re-rank -> result model     component (RFC-0011)
semantic leg -+   (T0      (method ID,  (identity   (typed,         +-> CLI: plain lines,
                  first)   pure, per    in v0.1)    versioned,           --json
                           group)                   no score)
```

Each stage is a seam v0.2 can replace alone (D7141-148; research 7141-78
section 7). The legs hand fusion their scores as well as their places
(REQ-SRC-327), because the score fusions v0.2 will try, a convex
combination of normalized scores and distribution-based normalization,
need them (research 7141-78 section 3.2); the scores never leave the
query's memory. A leg's place counts its whole list; `search-fusion-rrf-v1`
counts each record's rank among its group's records, as REQ-SRC-030 always
has (REQ-SRC-332). The exact-first groups sit outside every strategy
(REQ-SRC-330, 331), so a strategy can change the order inside a group,
never the evidence rule (D7141-038); the re-ranking stage obeys the same
rule (REQ-SRC-336). A strategy's parameters belong to its method ID
(REQ-SRC-332, 333), so a result list, a screenshot or a `--json` line names
exactly how it was ordered. The newest-first order, filters alone and
REQ-SRC-083's most recently added matches are not relevance orders and use
no strategy (REQ-SRC-328).

The result model is the one contract between search and everything that
shows results: the app's results view (RFC-0011 REQ-UI-240), the CLI's
plain lines and `--json` (REQ-SRC-340, 341), and in v0.2 the MCP server
(D7141-118). Its statements are typed values, so the app and the CLI each
take their words from their own string tables (RFC-0011 REQ-UI-211).
Per-leg places and evidence are places and matches, not scores
(REQ-SRC-031), and they are what a v0.2 "why this result" view reads
(research 7141-78 section 4.4).

The relevance harness compares strategies offline, never from use, running
the legs once per query and every strategy over the same lists in memory,
so that only the strategy differs and no score leaves the process
(REQ-SRC-345): the product has no telemetry (D7141-024), and interleaving
needs clicks (research 7141-78 section 4.3). Its relevance set starts from
spike S4's labelled synthetic queries ([7141-67 S4][s4]) and grows by the
categories of REQ-SRC-344. Recall at a depth is reported beside nDCG, since
a miss is never absence (REQ-SRC-151; D7141-038). The paired randomization
test follows Smucker, Allan and Carterette (CIKM 2007; research 7141-78
section 5); it draws its sign assignments from SplitMix64 with a fixed seed
that the harness records, implemented alike in the TypeScript harness and
the oracle, so the oracle repeats every p-value (D7141-058).

### Test plan rows (after the REQ-SRC-030 row)

| Property over generated legs' lists and options: every registered strategy returns a total order, the same list on repeated calls and in a fresh process, reads no file, database, setting, clock or random source (spy and a sandboxed call), and keeps every T0 record above every other; `search-fusion-rrf-v1` equals the reference implementation of REQ-SRC-030 with ranks from 1 within each group; newest first, filters alone and REQ-SRC-083's list call no strategy (spy); the re-ranking stage returns its input and moves no record between groups; a registry test fails when a strategy's output changes under its old method ID (golden lists per ID), and the app and `search` use only the strategy the build names | REQ-SRC-327 to 336 |
| Schema test: every result model the app and `search --json` produce over the fixture library validates against the model's JSON Schema for its version and holds every field and statement kind of REQ-SRC-337 and 338 that the case calls for; no field named or holding a BM25, similarity or fusion score; a schema change that removes or renames a field fails unless the version rises; a renderer and CLI bundle check finds no import of a leg or search-index module; with a semantic leg delayed by a test hook the first model says the leg is pending and the completed list arrives as a second model; with sentinel strings in records and queries, no sentinel from a result model reaches a product log, also when a model fails validation or its send fails | REQ-SRC-337 to 343, REQ-SEC-456, 472 |
| Harness test in the pull request checks with the injected test embedder, and with the bundled model nightly: the legs run once per query (spy) and every strategy receives the same lists; the TypeScript figures and p-values equal the Python oracle's within 1e-9 over the relevance set and over generated qrels and runs (ties, empty runs, queries with no relevant record, runs shorter than 100); a seeded strategy that lifts a semantic result above a T0 result, and one that varies between runs, fail; each report names strategy, generation, set version, build and seed; a corpus-tier run writes nothing under the repository and prints no query text | REQ-SRC-344 to 354 |

### Unresolved questions, new item

10. **v0.2's aggregation and presentation work** (D7141-148). Suggested
    answer, from research 7141-78 section 8, each step a decision and an
    amendment to this RFC and RFC-0011: (1) grow the relevance set
    (REQ-SRC-344) with transcript-like queries and record v0.1's figures
    as the baseline; (2) try fusion strategies as new method IDs: RRF
    with k swept, weighted RRF, a convex combination of min-max
    normalized scores, distribution-based normalization, CombMNZ, and
    the semantic leg fed T2's correction (REQ-SRC-322), each kept only
    on a significant paired gain that leaves the exact group as it is;
    (3) try local re-rankers in the re-ranking stage (REQ-SRC-335), each
    bundled and evaluated first (P13), with its CPU latency on the
    reference machine and its determinism checked; (4) study layouts as
    replacement presentation components (RFC-0011 REQ-UI-240): sections
    for exact and other matches, results grouped by session, a "why this
    result" view from per-leg places and evidence, a "found by" filter
    and passage snippets for semantic matches, in local sessions with the
    commander and a few reviewers, with no telemetry; (5) specify what
    wins. One more candidate for step (2), a proposal from research
    [7141-79](../docs/research/7141-79-mac-perf.md) sections 5 and 6 (RFI
    ddbc-2-1, the session commander's ruling, review after): keep
    blink-8M vectors for every text and fuse them with granite-97m by
    RRF. On the commander's Mac, over S4's synthetic set, this measured
    +24.8% (±7.8%) nDCG@10 over granite alone, though below granite on
    question queries; blink-8M alone could answer as a fast first pass
    until granite covers about 75% of the library. blink-8M fails across
    languages and ignores case. Adopting it needs a licence check, a tool
    evaluation, a pin, a mirror and a decision (D7141-106, 111).

### Changes other documents need, new item

- [RFC-0011](0011-user-interface.md) v1.7 (made in this pull request):
  the search results view renders result models through one presentation
  component (new REQ-UI-240 to 242), with its test row and Design,
  "Search". The [methodology](../docs/methodology.md)'s
  `search-fusion-rrf-v1` row keeps its meaning; its requirements cell
  becomes "RFC-0012 REQ-SRC-030, 327, 330 to 332" (methodology v0.12,
  made in this pull request).

### Sources, new entry

- Research [7141-78][r78], `docs/research/7141-78-results-arch.md`
  (mission 7141-78-results-arch, 2026-12-09, verified by f899-2-verify).

[r78]: ../docs/research/7141-78-results-arch.md

## RFC-0011

### Version entry

- v1.7 (2026-12-10, mission 7141-78-results-arch): follows RFC-0012
  v1.18: new section "Search results" with REQ-UI-240, which renders
  search results through one presentation component whose inputs are
  RFC-0012's result models (REQ-SRC-337), so a v0.2 layout replaces it
  alone (D7141-148), and REQ-UI-241 and 242, v0.1's layout with a heading
  per group in the relevance order; Design, "Screens" (the Search results
  row's requirements, now with REQ-SRC-176 and 177, which its Holds column
  names) and "Search", the test plan and Unresolved questions follow.
  Design review f899-5-design-r1 (round 1) applied.

### New section after "Records"

### Search results

| ID | Requirement (EARS) |
|----|--------------------|
| REQ-UI-240 | The search results view shall render results only through one presentation component whose inputs are result models of RFC-0012 REQ-SRC-337: the one shown, the completed one of REQ-SRC-343 when it has arrived, and the previous one that Back restores (REQ-SRC-154); the component holds the layout, the snippets, the method labels and the "Results by meaning ready" notice. [example] |
| REQ-UI-241 | v0.1's presentation component shall show the results as one list in the result model's order, each with RFC-0012 REQ-SRC-010's fields. [example] |
| REQ-UI-242 | When the result model's order is relevance, v0.1's presentation component shall show a heading before each group that holds results. [example] |

### Screens table, Search results row: requirements cell

RFC-0012 REQ-SRC-005, 010 to 019, 100 to 107, 127 to 129, 136 to 154, 176, 177, 337, 338, 340, 343; REQ-UI-240 to 242

### Design, "Search": appended paragraph

Results reach the renderer as RFC-0012's result models and nothing else
(RFC-0012 REQ-SRC-340). One presentation component draws them
(REQ-UI-240), so the layout is a part v0.2 can replace alone: sections,
grouping by session, a "why this result" view or passage snippets
(RFC-0012 Unresolved question 10; research 7141-78 section 4). In the
relevance order, v0.1's layout heads its two groups "Exact matches" and
"Other matches" (string table, REQ-UI-211), so the list reads as the
sections RFC-0012 REQ-SRC-030 makes and the exact-first rule shows
(REQ-UI-242; research 7141-78 sections 4.2 and 6.4). In the list box each
group is a `group` whose accessible name is its heading, so assistive
technology announces "Exact matches" and "Other matches" as it does the
visible headings. The component's tests feed it recorded result models,
with no search process.

### Test plan row

| DOM tests over recorded result models with no search process: the view draws every field, label and statement of each model, a heading before each non-empty group in the relevance order and none in the other orders, each group a `group` named by its heading (accessibility-tree probe), the late-results notice, and Back restoring the previous model; a bundle check finds that the component imports no leg, search-index, store or IPC module, only the result model's types, the text and `RenderValue` renderers, the string table, the design tokens and the UI framework; a second, test-only component replaces it through the same inputs and the view draws it with no other change | REQ-UI-240 to 242 |

### Unresolved questions, new item

- How will v0.2 lay out search results? Suggested answer: as replacement
  presentation components over the same result models (REQ-UI-240),
  studied as RFC-0012 Unresolved question 10 plans.
