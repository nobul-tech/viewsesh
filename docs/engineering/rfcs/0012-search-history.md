# RFC-0012 Version history: Search

- Supplement to: [RFC-0012](../../../rfcs/0012-search.md)
- Normative status: Non-normative reference (requirements live exclusively in
  RFC-0012)

Archived `Versions:` entries (`v1.20` down to `v1.0`) moved from
[RFC-0012](../../../rfcs/0012-search.md) (`D8326-004`). The latest three
versions stay in RFC-0012.

## Versions

- v1.20 (2026-12-13, mission 717a-26-unified-rfc-amendments-and-decisions):
  updates Unresolved question 2 to cite RFC-0004 REQ-SEC-166 and record that
  v0.1 `ci:dependency-gate` checks the 30-day Hugging Face commit age on
  manual `models.json` pull requests while `ci:pin-bump` leaves `models.json`
  untouched (D7141-117, D717a-013, RFC-0008 REQ-BLD-133; zero requirement
  changes). Doc review 4dfd-14-docrev-rfc12: reconciles two superseded
  RFC-0004 REQ-SEC-151 citations in Design ("Semantic leg", "Model supply")
  to REQ-SEC-166, drops backticks on v0.1 and filler wording in Unresolved
  question 2, and adds D717a-013, RFC-0004 v1.24 and RFC-0008 v1.22 to
  Sources.
- v1.19 (2026-12-12, mission 717a-17-accept-rfcs): reconciles superseded
  RFC-0008 REQ-BLD-065 citations in REQ-SRC-118, 173, 174 and the Test
  plan to RFC-0008 v1.21 REQ-BLD-124, 125 and 127 (D7141-153, D7141-156),
  adds explicit `v0.1` target-version notes to Unresolved questions 2 and
  3 (D717a-005), and accepts this RFC under D7141-071 (D717a-009, review
  after) after round-1 (`f899-5-design-r1`) and round-2
  (`72a9-1-design-r2`, D7141-086 cap) design reviews; all requirements
  are now frozen (D7141-041). Doc review 39bc-1-docrev-rfcs-a: removes two
  REQ-HRN-014 duplicate quotes in Motivation (linking D7141-105 and
  D7141-148) and updates Sources for recorded D717a-005, D717a-009 and
  RFC-0008 v1.21.
- v1.18 (2026-12-12, missions 7141-78-results-arch and
  717a-3-results-rfc): the architecture that lets v0.2 redesign how
  keyword and semantic results are combined and shown without reworking
  the search legs or the store (D7141-148), from [research 7141-78][r78],
  plus #42 follow-ups, D40ff-008 failure actions and explicit target
  versions (session 717a commander decision, to be recorded as D717a-005
  by mission 717a-2). v0.1's order is unchanged: REQ-SRC-030 stands, now
  as the one fusion strategy.
  - New: REQ-SRC-327, the leg contract (collapse and within-leg dedup
    before places from 1, method IDs, evidence, higher-is-better scores in
    memory only); 328 to 336 and 356, fusion strategies (for the relevance
    order, pure, invoked per group, a total order, the exact-first groups
    outside every strategy, `search-fusion-rrf-v1` the one v0.1 strategy,
    a new method ID for any change, replaced strategies kept for the
    harness while the app and `search` use only the build-named strategy,
    and a re-ranking stage that is the identity in v0.1); 337 to 343, the
    result model (typed and versioned, with `order` in `relevance`,
    `newest-first` or `most-recently-added`, `totalResults` and window
    bounds, every field its consumers show including RFC-0001 REQ-UI-020
    time fields and record row hash, statements as typed values, no
    score, the one input of the app's results view and of the CLI's plain
    and `--json` output, and a new model matched by IPC request ID when
    late semantic results arrive); 344 to 354, the relevance harness (a
    synthetic graded set with `grade >= 1` relevant, the legs run once and
    every strategy over the same lists in memory, defined figures with a
    SplitMix64 paired randomization test, a standard-library Python oracle,
    exact-first, determinism and corpus-tier path checks with D40ff-008
    failure actions).
  - Meanings made explicit (old -> new), from the gaps research 7141-78
    found (section 6.4): REQ-SRC-030 "rank is a record's place in that
    list among the group's records only" -> its place counted from 1
    among the group's records only, as Cormack et al. and Elasticsearch
    count it (REQ-SRC-030, 332); "the keyword list", depth unstated ->
    every collapsed record the keyword leg found within REQ-SRC-084's
    bound (REQ-SRC-327); the group boundary, unshown -> a heading per
    group in the relevance order (RFC-0011 REQ-UI-242). REQ-SRC-240 "JSON
    lines with a versioned schema" -> the result model's lines
    (REQ-SRC-341); the per-leg places in them are places, not the scores
    REQ-SRC-031 keeps from view. The per-leg places and the heading per
    group are the session commander's rulings on mission 7141-78's
    questions (review after). REQ-SRC-173, 224, REQ-SEC-460 and 466 state
    explicit failure actions (D40ff-008); REQ-SRC-325 specifies an integer
    1 to 4 and Design, "Changes during an index run" covers live updates;
    Summary, Alternatives and Unresolved questions 1 and 7 to 10 assign
    explicit `v0.1` or `v0.2` target versions (session 717a commander
    decision, to be recorded as D717a-005 by mission 717a-2). Unresolved
    question 10 also lists research 7141-79's blink-8M-plus-granite fusion
    as a v0.2 proposal (RFI ddbc-2-1, cross-linked with question 7).
  - Design, "Fusion" gains the pipeline, SplitMix64 constants and reasons;
    the test plan, Motivation, Unresolved questions 1 and 7 to 10, "Changes
    other documents need" (RFC-0011 v1.7 made in this pull request,
    including `search.indexWorkers` from v1.17; the methodology's
    `search-fusion-rrf-v1` row cites REQ-SRC-030 and 327 to 332 in v0.13)
    and Sources follow. Design reviews f899-5-design-r1 (round 1) and
    72a9-1-design-r2 (round 2, D7141-086 cap: B1 to B6, M1 to M9, N1 to
    N4) applied. Doc review 72a9-3-docrev-rfc12: realigned Fusion
    pipeline diagram, consistent spelling and citation style, refilled
    ragged paragraph and updated Sources.
- v1.17 (2026-12-10, mission 8070-14-rfc12-pr for orchestrator
  7141-75-spike-amendments): spikes S2 to S5, S8 and the scale
  projection of mission 7141-67, from its proposals checked against its
  notes, D7141-147, and D7141-149 and 150 where they bear on them.
  - New: REQ-SRC-320, one input per inference (S2, S4, S5); 321,
    all-capitals queries lower-cased (S4); 322, T2's correction embedded
    (S4); 323, the approximate label (S4); 324, int8 ranges fixed per
    model at build time (S4); 325, `search.indexWorkers` (S2); 326, a
    yield between inferences (S8). The term "Batch": a commit unit,
    never an inference's input.
  - Meanings changed (old -> new): REQ-SRC-046 "size each batch so that its
    embedding takes at most 2 s (target, spike S2)" -> end each batch at 32
    vectors (S8) or 2 s (target, set by no spike), whichever comes first;
    060 also records the int8 ranges; 065 "at one thread" -> one input per
    inference, at one runtime thread and at the largest count viewsesh uses,
    under the floor Node, the `.node-version` Node and Electron's utility
    process (S5); 082 "2,000,000 vectors ... within 1 s at p95 (target,
    spike S3)" -> 1,900,000 vectors within 150 ms at p95 of warm queries, on
    the reference machine, which "Terms" now defines as the commander's Mac
    (D7141-149), set from mission 7141-79's measurement there; 083 and 230
    "exceeds 20,000 (target, set on the reference machine)" -> 300,000, from
    the same measurement; 155 "candidate count of vectors (400 until spike
    S4 sets it)" -> k = 400 × (N / 20,000)^(2/3), rounded up, from 400 to
    1,000, ties by text SHA-256 and window (S4's depths and S3's fetch
    times; the rounding, the cap and the tie rule are design choices); 156
    "the dot product of int8 vectors" -> the float32 query against the
    dequantized int8 vector, never an integer dot product of codes (S4); 197
    "The main process shall start the index process at the lowest OS
    priority" -> the index process sets its own lowest priority before it
    loads a model or starts an index worker (S8); 301 "at least 1 and at
    most half the logical CPUs (target, spike S2)" -> 1 on 4 or fewer
    logical CPUs, else the smaller of 4 and a quarter of them (from S2's
    runtime-thread scaling; index workers not measured, Unresolved question
    8). The targets of 224, 235, 236, 294 and REQ-SEC-466 no longer name a
    spike that did not set them; their values are unchanged.
  - D7141-147 closes the toggle-default question: `search.semantic` is
    on by default, labelled alpha. Summary, Motivation and the RFC-0011
    texts of "Changes other documents need" follow, and a new item there
    notes that RFC-0011 v1.6 (pull request 41) made D7141-147's items and
    that `search.indexWorkers`'s row is still to make.
  - Design follows: "Processes" (priority), "Semantic leg" (candidates,
    scoring, queries, reproducibility), "Indexing" (one input per
    inference, index workers), "Keyword index maintenance" (S8's
    fragmentation; no spike has timed a merge step or a rebuild),
    "Scale" (S3's sizes and query times; the approximate index from
    about 2 million vectors, in v0.2; S2's build times as data, not
    targets, D7141-149; the model stays), "Generations", "Model supply",
    "CLI" and "Spikes", with Alternatives, the test plan and Sources. New
    Unresolved questions: 7, blink-8M as a first pass, which mission
    7141-79 tests (D7141-150); 8, index workers or runtime threads, and
    REQ-SEC-466's bound. The commander's rulings on RFIs 44f6-1 and
    44f6-2 are carried by REQ-SRC-118, 173 and 174 and REQ-SEC-464's
    test row ("Spikes"). RFC-0002 v1.17 adds REQ-STO-101 (S8).
  - Where a proposal and its note differ, the note's verified figures are
    used: the 300 ms target (150 ms since mission 7141-79's run, as the
    8070-17 item says) at 1,900,000 vectors, the count S3 measured;
    32-record write transactions of at most 71.4 ms (124 ms was a batch of
    256); 42% to 57% of nDCG@10 lost by an integer dot product; the 500 ms
    crossing at about 125 to 233 GB; Windows' priority class not run.
  - Fidelity reviews 8070-14-1 to 8070-14-4 (one check per changed
    requirement) applied: scope and labels of S2, S3, S5 and S8 figures,
    S2 v1.3's memory in GiB and blink-8M's 7,300, and REQ-STO-101's test
    row repeating S8's sequence. Re-review 8070-14-8: the M5 Max query
    time is at k = 400 only, the arm64 build time is the runners'
    estimate, and S8's 1,079 MB is its runner process with inference
    groups of 8. Doc review 8070-14-5: wrapping and wording.
  - Mission 8070-16-pr42-fix: the toggle-default question moves to the
    closed questions, questions 2 to 9 become 1 to 8, and every citation
    follows; "Scale" opens by naming the reference machine, the
    commander's Mac (D7141-149), and keeps its figures as estimates
    until mission 7141-79's measurements on that Mac arrive. Review
    8070-16-1-review: the D7141-147 item above names the toggle-default
    question, not its old number; "Scale"'s opening is reworded, its
    meaning unchanged.
  - Mission 8070-17-pr42-mac: mission 7141-79's measurements on the
    reference machine ([research 7141-79][m79]) set REQ-SRC-082's 150 ms
    and REQ-SRC-083 and 230's 300,000 matches (Meanings changed above);
    new REQ-SRC-355 counts a `word*` prefix as the sum of its terms'
    document counts, the next ID after 327 to 354, which mission
    7141-78's branch `docs/7141-78-results-rfc` uses. "Scale" gives the
    Mac's semantic, keyword, load and build times, the runner figures
    kept as data; "Indexing" and "CLI" cite them; "Spikes" adds the run.
    Unresolved question 7 gains 7141-79's blink-8M speed, quality and
    recommendation as evidence and stays open (D7141-150); question 8
    gains its index-worker rates; new question 9 asks how long a prefix's
    first page takes in most-recently-added order and how variants and
    `OR` groups count. RFI ddbc-3-1 of mission 7141-79 (the cap of 1,000
    or S4's uncapped depth) is answered with the cap, which REQ-SRC-155
    already has: at 5,000,000 vectors the uncapped depth cost
    206 / 233 ms at p50 / p95 on one thread reading codes, the cap
    161 / 181. RFC-0002's entry for REQ-STO-101 becomes v1.17, since
    mission 7141-83 takes v1.16. Doc review 8070-17-2-docrev: REQ-SRC-355
    in EARS form; 7141-79's "newest first" order named "most recently
    added first", REQ-SRC-083's words, apart from REQ-SRC-149's newest
    first by parsed instant; wording and wrapping. Fidelity review
    8070-17-1-fidelity applied: labels and conditions on every 7141-79
    figure (quality on S4's set, blink-8M's float32 and rescored rows,
    the workers' memory after loading, the run's eight-worker load), the
    first query at 1,900,000 and 5,000,000 vectors from the note, S4's
    depth as max(400, ...), 7141-61's growth measured on synthetic text,
    and 7141-79's first-page painting in spike 7141-65's harness. After
    pull requests 49 and 50 merged: 7141-79's note is linked and its v1.1
    followed (the 0.5% over all 1,830 queries, 0.085 against 0.081 on the
    English ones; ready at 557 to 632 ms; the k = 400 saving at p50); the
    2 s bound is RFC-0002 REQ-SEC-096 in Motivation, REQ-SRC-084, 233 and
    234, "Scale" and "CLI", whose old reading REQ-SEC-096's own text now
    states; REQ-SRC-234 cites REQ-SEC-097 for the incomplete report;
    REQ-SRC-182 adds RFC-0013 REQ-PTH-036 for the lock, and its test row
    checks REQ-PTH-017's exemption; "Changes other documents need" keeps
    its texts and notes the new IDs.
- v1.16 (2026-12-10, mission 7141-67-search-spikes): citations only, no
  requirement changed: spikes S1 and S6, cited as "in that mission's pull
  request", now link to their notes, [7141-67 S1][s1] and [7141-67 S6][s6],
  in Design ("Semantic leg" and "Spikes") and Sources. Doc review
  43b2-8-docrev refilled this entry and the "Semantic leg" Runtime item.
- v1.15 (2026-12-09, mission 7141-74-files-logging-rfc): follows
  [RFC-0013](../../../rfcs/0013-application-files-and-logging.md), "Changes
  other documents need": REQ-SRC-182 lets the search process write files only
  in its own `work/<id>/` under the cache role (RFC-0013 REQ-SEC-506,
  REQ-PTH-032), and its test row checks that directory's `owner.lock`
  and SQLite's temporary files, and the search process's log records
  relayed to the main process (RFC-0013 REQ-LOG-011); "The search index
  file" names the markers on `index/` (RFC-0013 REQ-SEC-518, 520, 521),
  with the `SearchIndex` module writing `index/CACHEDIR.TAG`; the closed
  questions on markers and the log relay, "Security and privacy" and
  Sources cite RFC-0013, now written. Doc review fef5-14: "The search
  index file" names the CLI beside the main process and, on Windows, the
  whole library, as REQ-SEC-520 and 521 say; a paragraph of "Security
  and privacy" refilled. Conformance review fef5-11: REQ-SRC-182 holds
  one obligation, and the log relay is checked in its test row; "The
  search index file" and "Security and privacy" cite RFC-0002's
  REQ-SEC-061 and 094 for the library's permissions, and "Security and
  privacy" says that Spotlight may index the library's file names and
  sizes and extracts no text (D7141-146). Doc review 2cd1-6: wording
  only.
- v1.14 (2026-12-09, orchestrator 7141-68-search-rfc, pull request 2 of
  mission 7141-68): status text only, no requirement changed: "Changes
  other documents need" records that its items are made (pull request 11
  for `rfcs/README.md`, PR 2 for the rest); Unresolved question 4 cites
  RFC-0008 REQ-BLD-103, which PR 2 adds. Doc review 2e00-19 refilled
  that section's lead and reworded its clause on deviations. D7141-118,
  123, 125, 126, 129, 131 and 133 are cited as recorded (pull request
  26).
- v1.13 (2026-12-09, mission 2e00-13-v113): re-review 2e00-12 of v1.12
  (R) and session commander 7141's items on decisions D7141-126, 129, 131
  and 133 (S).
  - R, re-review 2e00-12, applied with orchestrator 7141-68's rulings:
    F1, REQ-SRC-205 states the answering generation's coverage, and its
    test row checks it during a Reindex; F2, REQ-SRC-247 and 248 leave out
    `--pause`, `--resume` and `--rebuild-keyword-index`, Design,
    "Indexing", says how long each process holds `index/search.lock`, and
    new REQ-SRC-318 and 319 make the index process try the lock again
    every 10 s while the app says another viewsesh process is indexing;
    F3, the RFC-0001 REQ-SEC-021 text grants `settings.json` to `search`
    and `index`, which both read it (REQ-SRC-092, 281); F4, new
    REQ-SRC-317: the main process reads the pause every 10 s; F5, the
    RFC-0002 REQ-STO-021 text, and that of its split sibling REQ-STO-036,
    add `index --rebuild-keyword-index`; F6, REQ-SRC-316 holds while the
    answering generation has the build's key and binds `index` too; F7,
    REQ-SRC-313 and 314 check every condition of REQ-SRC-212; F8,
    REQ-SRC-287 becomes `[property]`; F9, REQ-SRC-304 holds in every mode,
    and Design, "Indexing", follows; F10, the
    performance row runs the largest number of index workers; F11,
    "(inferred)" in Design, "Keyword index maintenance". Design,
    "Indexing", adds that Reindex during a first build restarts the build;
    the code span `INTEGER PRIMARY KEY AUTOINCREMENT` is on one line.
  - S, the session commander's items: Unresolved questions 8 and 9 close
    (D7141-133, 131 and 129; the markers and the log relay follow
    RFC-0013, directories and logging, being written); Design, "The
    search index file", and Security and privacy, "Stored data", follow.
    The RFC-0011 text of "Changes other documents need" adds the commands
    Pause Indexing, Resume Indexing, Reindex and Rebuild Keyword Index (the
    File menu, the status bar's indexing control, the Keyboard model's
    status bar), and its Settings, Screens and REQ-UI-208 texts name them;
    Design, "Indexing", names them too. D7141-129, 131 and 133 are cited
    as to be recorded by mission 7141-72.
  - Meanings changed (old -> new): REQ-SRC-205 "searches shall state its
    coverage" -> the coverage of the generation that answers them; 247
    and 248 "If `index` cannot take `index/search.lock`" -> `index`
    without `--pause`, `--resume` or `--rebuild-keyword-index`; 304 "Where
    the CLI runs under Node's permission model ..., `index` shall embed
    one batch at a time on its main thread" -> in every mode; 313 "compare
    the hashes that REQ-SRC-119 compares" -> check the conditions of
    REQ-SRC-212; 314 "If the comparison of REQ-SRC-313 finds a difference"
    -> if a check finds one of REQ-SRC-212's conditions; 316 "While a
    generation that Reindex started builds, the index process shall
    embed" -> while it builds and the answering generation has the
    build's key, the index process and `index` shall embed. "Processes",
    Design ("Indexing", "CLI"), Motivation, the test plan and Sources
    follow.
- v1.12 (2026-12-09, mission 2e00-11-v112): the commander's answer to RFI
  7141-114 and his questions on threads and on change during an index run,
  as items 1 to 4 of session commander 7141 (D7141-126).
  - 1, Pause, Resume and Reindex (D7141-126): the Settings view offers
    Pause and Resume (new REQ-SRC-263); the status bar shows a pause
    (264); a pause lasts until Resume (265), while the helpers and v0.2
    deletions stay current (266, 267) and an idle index process exits
    (268); the index process reads the pause from `settings.json` before
    each batch (269), a resume takes effect within 10 s (270), and the
    app's own writes keep a pause another process wrote (271);
    Reindex starts a generation of the build's key that embeds every text
    anew while the old one answers, retires a building one of that key,
    rebuilds the helpers and takes over within one batch (272 to 276),
    while the answering generation embeds new records first (316);
    `index --pause`, `--resume`, `--reindex` and `--rebuild-keyword-index`
    (277 to 285). Unresolved question 10 closes.
  - 2, the keyword index: written in each ingest and reparse transaction,
    paused or not (286, 287); Rebuild Keyword Index (288 to 293); a
    keyword-index merge after ingests and reparses, and `optimize` only in
    a rebuild (294 to 299); Design, "Keyword index maintenance", from
    SQLite's FTS5 page.
  - 3, threads: one runtime thread per embedding (300), index workers (301
    to 303), the CLI's `index` on one thread (304); Design, "Processes"
    and "Indexing".
  - 4, change during an index run: Design, "Changes during an index run",
    and REQ-SRC-305 to 316.
  - Meanings changed (old -> new): REQ-SRC-047 "While a generation builds,
    the semantic leg shall use it" -> while the build has no `ready`
    generation it can use (REQ-SRC-062); 061 a new generation "only when
    the build's generation key ... differs" -> also when the user chooses
    Reindex; 046 "at most 2 s ... on the machine that runs it" -> with
    every index worker running; 201 "loses at most one batch" -> at most
    one batch per index worker (the clause v1.8 moved from 044 to 201); 238
    "`index` with `--model-dir <dir>` and `--wait <seconds>`" -> also
    `--pause`, `--resume`, `--reindex` and `--rebuild-keyword-index`; 246
    "`index` shall embed every searchable record the answering generation
    has not examined" -> while not paused, the records the generation it
    builds (the newest `building` one of the build's key, else the
    answering one) has not examined; REQ-SEC-466 "The index process and
    the query worker shall each stay under the memory bound" -> the index
    process with all its index workers, and the query worker. The
    `generation` table's `key_hash` drops `UNIQUE`. Summary, Motivation,
    Terms, Design ("Processes", "Indexing", "Generations", "Deletion in
    v0.2", "Scale", "CLI"), spikes S2, S3 and S5, Alternatives, the test
    plan, Unresolved question 2, Sources, and the RFC-0001, RFC-0002 and
    RFC-0011 texts of "Changes other documents need" follow. D7141-126 is
    cited before docs mission 7141-72 records it.
- v1.11 (2026-12-09, orchestrator 7141-68-search-rfc): re-review 2e00-9
  (R1-1, R1-2, R3-1): REQ-SRC-205 states coverage only while
  `search.semantic` is on, so it no longer contradicts REQ-SRC-160;
  REQ-SRC-047, 062 and 223 name the semantic leg, not searches, as the
  user of a generation; its test row checks progress with the setting on
  and off; the RFC-0011 REQ-UI-202 text cites Design, "Settings", and
  RFC-0011's first-run test row gains the line offering semantic search.
- v1.10 (2026-12-09, mission 2e00-10-v110): three sets of changes.
  - A, equivalence review 2e00-8: REQ-SRC-185 and 052 restart only below
    their exit limits (F1, F2); REQ-SRC-093 updates the helpers under
    `index/search.lock` (F3); REQ-SRC-256 and 257 are merged back into
    095, one exit mapping, and stay unused (F4); REQ-SRC-172 builds after
    the confirmed deletion (F5); v1.9's "as RFC-0001's Components text
    already says" should read "as the new text this RFC gives RFC-0001's
    Components ("Changes other documents need") already says" (F6); new
    REQ-SRC-261 and 262, the search process's fallback on a refused
    index, join REQ-SEC-467's test row; the rows of REQ-SRC-178 and 200
    now assert them; REQ-SRC-044 and 201 become `[example]`, as their row
    is.
  - B, the commander's order that `search.semantic` gate queries only
    (D7141-123): REQ-SRC-021 is re-cut into 021, 160, 158, 159 and 162,
    and 161 stays unused. Meanings changed (old -> new): 021 "load no
    model" -> "run no semantic leg for a query"; 160 "show no semantic
    label" -> also no More Like This control or semantic coverage; 158
    "embed nothing" -> embedding and index maintenance continue as when
    on; 159 "run no semantic leg" -> the search process keeps its model
    loaded; 161 "keep the search index's vectors as they are" -> unused,
    covered by 158; 162 "take effect without a restart" -> at the next
    query without a restart; 116 loads the model at start and when the
    setting turns on, while it is on -> at start whatever the setting;
    203 also restarts the index process when the setting turns on -> not;
    204 "Pause, quit and a setting change" -> "Pause and quit"; 246, 249
    and 250 lose their `search.semantic` condition. Summary, Motivation,
    Design ("Indexing", "Scale"), spike S2, Alternatives, Security and
    privacy, the test plan, RFC-0011's `search.semantic` row, the
    `PRIVACY.md` item, the decisions note of "Changes other documents
    need" and Sources follow; Unresolved question 1 is reworded and
    question 10 (Pause, RFI 7141-114) added.
  - C, the session commander's additions: RFC-0011 REQ-UI-202's
    first-run view gains the line offering semantic search when it ships
    off; RFC-0004 and RFC-0008 have no other owner, and
    `docs/features.json` and `docs/progress.md` are follow-ups of
    missions 7141-70 and 7141-72; Alternatives add a local HTTP search
    API (rejected) and an MCP server over stdio (deferred, D7141-118).
- v1.9 (2026-12-09, orchestrator 7141-68-search-rfc): two meanings fixed
  that the split exposed (RFIs 2e00-7-1 and 2e00-7-2): REQ-SRC-219, every
  unexpected exit of the index process writes no custody entry, not only
  the third within 10 min, as RFC-0001's Components text already says;
  REQ-SEC-473, filter values reach SQLite, not FTS5, only as bound
  parameters, since filters read record and session columns.
- v1.8 (2026-12-09, mission 2e00-7-splits): one obligation per
  requirement, as RFC-0001 and RFC-0002 were split; each first part keeps
  its ID, and no obligation is added, dropped or changed. REQ-SRC-002
  into 002 and 121 to 125, 003 into 003 and 126, 005 into 005 and 127 to
  129, 006 into 006 and 130, 007 into 007 and 131, 008 into 008 and 132
  to 134, 009 into 009 and 135, 100 into 100 and 136, 103 into 103, 137
  and 138, 104 into 104, 139 and 140, 010 into 010 and 141, 011 into 011,
  142 and 143, 012 into 012, 144 and 145, 013 into 013, 146 and 147, 015
  into 015 and 148, 016 into 016 and 149, 017 into 017, 150 and 151, 018
  into 018 and 152, 019 into 019 and 153, 107 into 107 and 154, 020 into
  020 and 155 to 157, 021 into 021 and 158 to 162, 023 into 023 and 163,
  024 into 024, 164 and 165, 025 into 025 and 166, 026 into 026 and 167,
  027 into 027, 168 and 169, 028 into 028 and 170, 029 into 029, 171 and
  172, 118 into 118, 173 and 174, 031 into 031 and 175, 032 into 032, 176
  and 177, 110 into 110, 178 and 179, 111 into 111 and 180 to 182, 112
  into 112 and 183, 113 into 113 and 184, 114 into 114 and 185 to 189,
  115 into 115, 190 and 191, 119 into 119 and 192 to 194, 120 into 120
  and 195, 041 into 041 and 196, 042 into 042 and 197, 043 into 043 and
  198 to 200, 044 into 044 and 201, 045 into 045, 202 and 203, 046 into
  046 and 204, 047 into 047, 205 and 206, 048 into 048 and 207 to 209,
  049 into 049 and 210, 051 into 051 and 211 to 215, 052 into 052 and 216
  to 219, 053 into 053 and 220, 060 into 060 and 221, 063 into 063 and
  222, 064 into 064 and 223, 065 into 065 and 224, 070 into 070, 225 and
  226, 071 into 071 and 227, 072 into 072 and 228, 081 into 081 and 229,
  083 into 083 and 230 to 232, 084 into 084, 233 and 234, 117 into 117
  and 235 to 237, 090 into 090, 238 and 239, 091 into 091 and 240, 092
  into 092 and 241 to 245, 093 into 093 and 246 to 250, 094 into 094 and
  251 to 255, 095 into 095 and 256 to 260; REQ-SEC-450 into 450 and 458,
  451 into 451 and 459 to 461, 452 into 452 and 462 to 464, 454 into 454,
  465 and 466, 455 into 455 and 467 to 471, 456 into 456 and 472, 457
  into 457 and 473. Tags match their test rows: REQ-SRC-011, 049 and 073
  become `[example]`, REQ-SRC-031, 100, 103 and 104 `[property]`. The
  slow-model test row proves REQ-SRC-046, 204, 208 and 209 in place of
  048, and the binding row 258 in place of 095; REQ-SRC-126 and 207 go to
  the closest rows. Citations of split IDs follow the splits, in this
  file and in the new texts of "Changes other documents need".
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
  research [7141-61](../../research/7141-61-search-research.md), spike
  S6 of mission 7141-67 and decisions D7141-105 to 114.

[s1]: ../../research/7141-67-s1-wasm-runtime.md
[s6]: ../../research/7141-67-s6-corpus-counts.md
[m79]: ../../research/7141-79-mac-perf.md
[r78]: ../../research/7141-78-results-arch.md
