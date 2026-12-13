# RFC-0012: Search

- Status: Accepted (2026-12-12, D717a-009)
- Created: 2026-12-09
- Authors: mission 2e00-1-rfc12-write for orchestrator 7141-68-search-rfc
  and session commander 7141 (Claude Code), for the maintainer
- Supersedes:
- Superseded by:

Versions:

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
  [RFC-0013](0013-application-files-and-logging.md), "Changes other
  documents need": REQ-SRC-182 lets the search process write files only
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
  research [7141-61](../docs/research/7141-61-search-research.md), spike
  S6 of mission 7141-67 and decisions D7141-105 to 114.

## Summary

The app and the CLI search a library in two legs. The keyword leg is
Google-style and forgiving: exact words first, then accent and word-form
variants, then spelling corrections, with filters by harness, session,
kind, role, time and any catalogued field, all inside the SQLite that
`node:sqlite` bundles. The semantic leg, an alpha in v0.1 that a setting,
on by default, turns on or off for queries (D7141-108, 123, 147), finds
records near the query in meaning with a bundled open-source BERT-class
model, granite-embedding-97m-multilingual-r2 (D7141-109), run by
`onnxruntime-web`'s WebAssembly build (D7141-110). The two ranked lists
merge by reciprocal rank fusion, exact keyword matches always first, and
every result names the methods that found it. A result opens in its
session, in context.

Searches run in a read-only search process, so an ingest never holds them
up. Keyword indexing happens inside each ingest; embedding happens later,
in a lowest-priority index process, above a high-water mark, whether or
not the setting is on, and searches answer from what is indexed so far,
saying how much. Index workers embed batches in parallel, one runtime
thread and one input per inference; an index run continues through
ingests and deletions; Pause, Resume and Reindex control it (D7141-126).
The model is frozen per release: only a model change or a Reindex
re-embeds, as a new generation built while the old one answers. Vectors
and helpers live in a derived `index/search.db` in the library
(D7141-116), keyed for v0.2 deletion; the design targets tens of GB in
v0.1 and hundreds in v0.2 (D7141-114).

This RFC declares the requirement area `SRC` (search), beside the areas
of [RFC-0000](0000-rfc-process.md#requirements).

## Motivation

On 2026-12-09 the commander asked for local open-source BERT semantic
search and forgiving Google-style keyword search returning similar
words, meanings and adjacent items ([D7141-105](../docs/decisions.md)).
After research 7141-61 he answered its questions, "87) i want semantic
search on v0.1.  it can be an alpha version of semantic search.  there
should be a toggle to enable/disable semantic search." and "91) yes 92) i
want semantic search day 1, runtime i defer to you based on that 93) yes"
(D7141-108 to 111), and set the scale and the never-hang rule as a
decision (D7141-114). Later he ordered that the setting gate queries only,
with embedding and the index always maintained (D7141-123). He then
answered RFI 7141-114 with "114) pause/resume/reindex should all be
supported actions on embeddings.  what about sqlite3 fts?" (D7141-126) and
asked how indexing uses threads and behaves when sessions arrive or leave
mid-run. Each of his questions has its answer here:

| The commander's words | Answered by |
|-----------------------|-------------|
| "BERT semantic search" | REQ-SRC-020 to 029, 116, 155 to 160, 162 to 172, 321 to 324; Design, "Semantic leg" |
| "google type keyword search" | REQ-SRC-001 to 009, 100 to 105, 121 to 140; Design, "Keyword leg" |
| "forgiving of spelling errors" | REQ-SRC-004 to 006, 127 to 130 |
| "similar words/meaning or adjacent items" | REQ-SRC-003 and 126 (word forms), 020 and 155 to 157 (meaning), 014 (neighbouring records), 015 and 148 (more like this) |
| "a toggle to enable/disable semantic search" | REQ-SRC-021, 158 to 160, 162; D7141-147 (on by default, alpha) |
| "semantic search backend services available for queries always.  the toggle ... is for queries only" | REQ-SRC-021, 116, 158 to 160, 162, 203, 204, 246, 249, 250; D7141-123; Design, "Indexing" |
| "how are results aggregated from semantic and keyword search?" | REQ-SRC-030 to 033, 175 to 177; Design, "Fusion" |
| "... how semantic and text search results will be aggregated and presented ... v.1 should plan for this with proper architecture/modularity/scaffolding." | REQ-SRC-327 to 354, 356; D7141-148; Design, "Fusion"; Unresolved question 10; RFC-0011 REQ-UI-240 to 242 |
| "forgiving and show in context for sure" | REQ-SRC-004 to 006, 010 to 019, 106, 107, 127 to 130, 141 to 154 |
| "how does the model handle incremental ingests of sessions?" | REQ-SRC-044 to 049, 201 to 210; Design, "Indexing" |
| "how does it support deletions?" | REQ-SRC-070 to 074, 225 to 228; Design, "Deletion in v0.2" |
| "does the entire model have to be reproduced?" | No: REQ-SRC-060 to 066, 221 to 224; Design, "Generations" |
| "we cant hang ... still need to return search results while indexing/embeddings are calculating" | REQ-SRC-042, 046, 047, 081, 110 to 115, 117, 119, 120, 178 to 195, 197, 204 to 206, 229, 235 to 237; Design, "Processes" |
| "support 10s or 100s of GBs ... v0.1 can be 10s of GBs" | REQ-SRC-080 to 084, 229 to 234, 355; Design, "Scale" |
| "pause/resume/reindex should all be supported actions on embeddings" | REQ-SRC-048, 207 to 209, 263 to 285, 316, 317; D7141-126; Design, "Indexing" |
| "what about sqlite3 fts?" | REQ-SRC-007, 053, 131, 286 to 299; Design, "Keyword index maintenance" |
| "is indexing multithreated?" | REQ-SRC-113, 300 to 304, 320, 325, 326; Design, "Processes" and "Indexing" |
| "what will be ghe behavior when we are in the middle of an index and we ingest or delete sessiins?" | REQ-SRC-305 to 316; Design, "Changes during an index run" |
| "runtime i defer to you" | D7141-110; Design, "Model supply" |

Before this RFC, search was [RFC-0001](0001-architecture.md)'s REQ-UI-030,
031, 032 and 046 over [RFC-0002](0002-data-model-provenance-dedup.md)'s
contentless `record_fts`, with a 2 s bound (REQ-SEC-096); RFC-0002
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
| Index worker | a worker thread of the index process that embeds whole batches, one runtime thread each (Design, "Indexing") |
| Batch | the records an index worker, or `index`, embeds one input per inference (REQ-SRC-320) and commits in one transaction (REQ-SRC-201); never several inputs in one inference |
| Index run | the index process's work from its start until it exits, or `index`'s work from start to exit |
| Paused | `search.indexingPaused` is on: set by Pause or `index --pause`, ended by Resume or `index --resume` |
| Keyword-index merge | FTS5 `merge` steps that the core utility process runs on the keyword index (Design, "Keyword index maintenance") |
| Core utility process | RFC-0001's utility process, which runs the core's writing jobs |
| Generation | the vectors of one embedding model, tokenizer and input rule (Design, "Generations") |
| Mark | a generation's high-water record ID: every record with a lower or equal ID has been examined for it |
| Coverage | of a generation, the searchable records it has examined, of all searchable records |
| Floor | a generation's lowest rescored score that a semantic result may have, still to be set by a measurement (spike S4 set none) |
| Runtime epoch | an integer in the model manifest that a pull request raises when a runtime change moves vectors past REQ-SRC-224's tolerance |
| Tiers | T0 exact, T1 variants, T2 spelling, T2' near spellings (Design, "Keyword leg") |
| Leg | the keyword leg (tiers and filters) or the semantic leg |
| Reference machine | the commander's Mac, an Apple M5 Max with 128 GB, where RFC-0012's performance targets are set and checked, never on CI runners (D7141-149); a spike's runner figures are data, not targets |

### Keyword search

| ID | Requirement (EARS) |
|----|--------------------|
| REQ-SRC-001 | When a user searches, viewsesh shall run tier T0: the query's terms, each an FTS5 string literal, against the keyword index (`unicode61 remove_diacritics 0`, case folded), over searchable records only. [property] |
| REQ-SRC-002 | The query mapper shall accept quoted phrases, `-word` exclusion, `OR` or `\|` between terms, `word*` prefixes and the filter operators of REQ-SRC-101 and 136. [property] |
| REQ-SRC-121 | The query mapper shall turn every character that REQ-SRC-002 does not accept as syntax into string-literal text. [property] |
| REQ-SRC-122 | The query mapper shall strip C0 control characters. [property] |
| REQ-SRC-123 | The query mapper shall drop each term that holds no token. [property] |
| REQ-SRC-124 | If no positive term or filter remains, then the query mapper shall refuse the query with a message. [property] |
| REQ-SRC-125 | If no positive term or filter remains, then the query mapper shall run nothing. [property] |
| REQ-SRC-003 | When T0 runs and the vocabulary helpers are built (REQ-SRC-008), viewsesh shall also run tier T1, in which each query word matches the vocabulary terms sharing its accent-folded key or its Porter-stemmed key, at most 32 of them, chosen by document count descending, then by term. [property] |
| REQ-SRC-126 | When T0 runs and the vocabulary helpers are built (REQ-SRC-008), viewsesh shall label each result found only by T1 (REQ-SRC-003) with the variants it matched. [example] |
| REQ-SRC-004 | For each query word of 4 or more characters that is not a vocabulary term, tier T2 shall find the vocabulary terms of 4 or more characters with no digit within an edit distance, transpositions counted as one edit, of 1 for a word of 4 to 7 characters and 2 for a longer word, ordered by edit distance, then by document count descending, then by term. [property] |
| REQ-SRC-005 | If T0 and T1 find nothing and T2 has a suggestion for a word, then viewsesh shall run the query with each such word replaced by its first suggestion. [example] |
| REQ-SRC-127 | If T0 and T1 find nothing and T2 has a suggestion for a word, then viewsesh shall say `Showing results for <corrected query>. Search instead for <query>`. [example] |
| REQ-SRC-128 | If T0 and T1 find nothing and T2 has a suggestion for a word, then the second part of REQ-SRC-127's message, `Search instead for <query>`, shall be a control that runs the query as typed. [example] |
| REQ-SRC-129 | If T0 or T1 found results and T2 has a suggestion, then viewsesh shall offer `Did you mean: <corrected query>?` as a control. [example] |
| REQ-SRC-006 | Where the setting `search.nearSpellings` is on, viewsesh shall add to the query, as tier T2', the T2 candidates of every query word of 4 or more characters with no digit, whether or not the word is a vocabulary term. [example] |
| REQ-SRC-130 | Where the setting `search.nearSpellings` is on, viewsesh shall label each result found only by T2' (REQ-SRC-006) with the spellings it matched. [example] |
| REQ-SRC-007 | The keyword index shall hold each record's record text, tool text and harness text in three columns, `text`, `tool` and `harness`, each with every base64 run removed. [property] |
| REQ-SRC-131 | The keyword index shall hold an `unparsed` record's bytes, decoded as UTF-8 with invalid sequences skipped and base64 runs removed, in its `harness` column. [property] |
| REQ-SRC-008 | The index process shall build the vocabulary helpers in the search index (terms of at most 63 bytes, their accent-folded and stemmed keys and document counts, and a trigram index of the terms of 4 or more characters with no digit). [example] |
| REQ-SRC-132 | The index process shall bring the vocabulary helpers (REQ-SRC-008) up to date after each change to the keyword index. [example] |
| REQ-SRC-133 | While the vocabulary helpers (REQ-SRC-008) have not yet been built, a search shall run T0 alone. [example] |
| REQ-SRC-134 | While the vocabulary helpers (REQ-SRC-008) have not yet been built, a search shall say that word forms and spelling suggestions are not yet available. [example] |
| REQ-SRC-009 | While the user types in the search field, the app shall offer at most 8 completions of the last word, vocabulary terms of 4 or more characters with no digit, by document count. [example] |
| REQ-SRC-135 | While the user types in the search field, the app shall never offer a past query as a completion. [example] |

### Filters

| ID | Requirement (EARS) |
|----|--------------------|
| REQ-SRC-100 | The search shall offer filters by harness, session, kind, role, parsed instant (after and before, in the display zone of RFC-0001 REQ-UI-043) and keyword-index column, as controls. [property] |
| REQ-SRC-136 | The search shall offer the filters of REQ-SRC-100 as the operators `harness:`, `session:`, `kind:`, `role:`, `after:`, `before:` and `in:` (`text`, `tool` or `harness`). [property] |
| REQ-SRC-101 | Where a query term has the form `<field>:<value>` and `<field>` is the ID of a field its adapter catalogues (RFC-0002 REQ-PRV-017), viewsesh shall keep only records in which that field is present with that value: equal or, for `<value>*`, starting with it, for a value stored as written, and equal by SHA-256 for a value stored as its hash (RFC-0002 REQ-STO-033). [property] |
| REQ-SRC-102 | A term of the form `<name>:<value>` whose name is neither an operator of REQ-SRC-136 nor a catalogued field ID shall be searched as text. [property] |
| REQ-SRC-103 | Filters shall apply to both legs. [property] |
| REQ-SRC-137 | Each result list shall state the filters applied. [property] |
| REQ-SRC-138 | If a filter removed semantic candidates from a search, then its result list shall state that it did. [property] |
| REQ-SRC-104 | A query of filters alone shall list matching records most recently added first, reading record-ID chunks within REQ-SRC-084's bound. [property] |
| REQ-SRC-139 | When a query of filters alone reaches REQ-SRC-084's bound, it shall say how far back it has read. [property] |
| REQ-SRC-140 | When a query of filters alone reaches REQ-SRC-084's bound, it shall offer Continue, each continuation a further step within that bound. [property] |
| REQ-SRC-105 | Every catalogued field present in a searchable record shall be found by a keyword search for its text, where its search role is `text`, `tool` or `harness`, or by REQ-SRC-101's filter. [property] |

### Results and show in context

| ID | Requirement (EARS) |
|----|--------------------|
| REQ-SRC-010 | Each result shall show its session's harness and native session ID (or `none`), the record's locator, kind and role, its time as RFC-0001 REQ-UI-020 shows it, a snippet, and one label per method that found it. [example] |
| REQ-SRC-141 | Each method label of a result (REQ-SRC-010) shall be a `RenderValue` (RFC-0001 REQ-UI-008), a derived value with its method ID (Design, "Fusion"). [example] |
| REQ-SRC-011 | A snippet shall show at most 200 characters of the record's text, tool text or harness text around its first keyword match, or of its best semantic window. [example] |
| REQ-SRC-142 | A snippet shall show its text as plain text through the text renderer with the markers of RFC-0001 REQ-UI-026, 027 and 051, never as Markdown or HTML. [example] |
| REQ-SRC-143 | A snippet shall mark each matched word with a design-token style and with text that assistive technology reads. [example] |
| REQ-SRC-012 | Records that share a record hash in versions of one session shall be one result. [property] |
| REQ-SRC-144 | The one result for records that share a record hash in versions of one session (REQ-SRC-012) shall point at the version the session view opens (RFC-0001 REQ-UI-052), else at the version with the smallest version key. [property] |
| REQ-SRC-145 | The one result for records that share a record hash in versions of one session (REQ-SRC-012) shall state how many other versions hold it. [property] |
| REQ-SRC-013 | When a user opens a result, the app shall open its session at the result's version with the record in view and focused. [example] |
| REQ-SRC-146 | When a user opens a result, the app shall mark its matched words or its semantic window. [example] |
| REQ-SRC-147 | When a user opens a result, the app shall offer Next Result and Previous Result commands that move through the result list in the session view. [example] |
| REQ-SRC-014 | Each result shall offer Context, which shows in the result list the k records before and after it in its transcript and version, in source order, as snippets, k from 1 to 10 (default 2). [example] |
| REQ-SRC-015 | Where semantic search is on and a result's record has a vector, the result shall offer More Like This, which runs the semantic leg with the vector of the record's first window as the query. [example] |
| REQ-SRC-148 | More Like This (REQ-SRC-015) shall label each result it finds "more like this". [example] |
| REQ-SRC-016 | The search shall offer a scope, the library (the default) or the open session. [example] |
| REQ-SRC-149 | The search shall offer an order, relevance (the default) or newest first by parsed instant, records with no parsed instant last, ties by record row hash. [example] |
| REQ-SRC-017 | If a search finds nothing, then the app shall say `no match by <methods>`, naming each method that ran. [example] |
| REQ-SRC-150 | If a search finds nothing and semantic search is on, then the app shall name, in its `no match by <methods>` message (REQ-SRC-017), the coverage of the generation that answered. [example] |
| REQ-SRC-151 | If a search finds nothing, then the app shall never say that the text is absent. [example] |
| REQ-SRC-018 | Each result list shall state, as a status message (RFC-0011 REQ-UI-210), its number of results and the methods that ran. [example] |
| REQ-SRC-152 | Where semantic search is on, each result list shall state, as a status message (RFC-0011 REQ-UI-210), `semantic index: <n> of <N> records (<p>%)` for the generation that answered. [example] |
| REQ-SRC-019 | Every search control (the field, filters, scope, order, each result, Context, More Like This, the "did you mean" and "search instead" controls, Next Result and Previous Result) shall be operable by keyboard alone. [example] |
| REQ-SRC-153 | Every method label shall be text, never colour alone. [example] |
| REQ-SRC-106 | The search field's completions shall follow the WAI-ARIA combobox pattern with a listbox popup: Down and Up move through them, Enter takes one, Escape closes them, and focus stays in the field. [example] |
| REQ-SRC-107 | When the user ranks late semantic results in (REQ-SRC-176) or runs More Like This, focus shall move to the first result of the new list. [example] |
| REQ-SRC-154 | When the user presses Back or Escape on a list made by ranking late semantic results in (REQ-SRC-176) or by More Like This, the app shall restore the previous list with focus on the result that had it. [example] |

### Semantic search (alpha)

| ID | Requirement (EARS) |
|----|--------------------|
| REQ-SRC-020 | Where the setting `search.semantic` is on, viewsesh shall run the semantic leg for each search, embedding the query with the bundled model. [example] |
| REQ-SRC-155 | Where the setting `search.semantic` is on, the semantic leg shall take the k vectors of the answering generation nearest to the query by Hamming distance between binary codes, ties by text SHA-256 and then window, where k is 400 × (N / 20,000)^(2/3) for the generation's N vectors, rounded up, at least 400 and at most 1,000. [example] |
| REQ-SRC-156 | Where the setting `search.semantic` is on, the semantic leg shall rescore the candidates of REQ-SRC-155 by the dot product of the float32 query with each candidate's dequantized int8 vector, never by an integer dot product of int8 codes. [example] |
| REQ-SRC-323 | Each semantic result's method label shall say that the result is approximate, found among binary candidates rescored with int8 vectors (REQ-SRC-155, 156). [example] |
| REQ-SRC-324 | Each generation shall quantize its int8 vectors with per-dimension ranges fixed for its model at build time, each dimension's minimum and maximum over at least 1,000 synthetic calibration texts, clamping values outside them. [example] |
| REQ-SRC-321 | When a query has at least one upper-case letter and no lower-case letter, the semantic leg shall embed it lower-cased. [example] |
| REQ-SRC-322 | When viewsesh runs a query with T2's corrections (REQ-SRC-005), the semantic leg shall embed the corrected query. [example] |
| REQ-SRC-157 | Where the setting `search.semantic` is on, the semantic leg shall keep at most 200 searchable records whose best window's score is at or above the generation's floor. [example] |
| REQ-SRC-021 | While `search.semantic` is off, viewsesh shall run no semantic leg for a query. [example] |
| REQ-SRC-160 | While `search.semantic` is off, viewsesh shall show no semantic label, More Like This control or semantic coverage. [example] |
| REQ-SRC-158 | While `search.semantic` is off, embedding and index maintenance shall continue as when it is on. [example] |
| REQ-SRC-159 | While `search.semantic` is off, the search process shall keep its model loaded, as when it is on. [example] |
| REQ-SRC-162 | When the setting `search.semantic` changes, the change shall take effect at the next query without a restart. [example] |
| REQ-SRC-022 | Every semantic result, More Like This control and coverage statement shall carry the label "semantic (alpha)". [example] |
| REQ-SRC-023 | viewsesh shall embed only record text, never tool text, harness text, base64 runs or a record's bytes. [property] |
| REQ-SRC-163 | A record with no record text shall get no vector. [property] |
| REQ-SRC-024 | A record text of at most 512 model tokens shall be one input. [property] |
| REQ-SRC-164 | A record text longer than 512 model tokens shall be split into consecutive windows of 256 tokens, at most 64 per record. [property] |
| REQ-SRC-165 | A record cut at 64 windows (REQ-SRC-164) shall be labelled "partly embedded" in its results. [property] |
| REQ-SRC-025 | viewsesh shall embed each distinct record text once per generation, keyed by the SHA-256 of its UTF-8 bytes. [property] |
| REQ-SRC-166 | viewsesh shall map every record with a record text that REQ-SRC-025 embedded to that text's vectors. [property] |
| REQ-SRC-026 | viewsesh shall embed at most the first 128 tokens of a query. [example] |
| REQ-SRC-167 | When viewsesh cuts a query (REQ-SRC-026), it shall say so in the result list. [example] |
| REQ-SRC-027 | If the bundled model, tokenizer or runtime fails to load or fails its check (REQ-SEC-450, 458), then viewsesh shall run the keyword leg alone. [example] |
| REQ-SRC-168 | If the bundled model, tokenizer or runtime fails to load or fails its check (REQ-SEC-450, 458), then viewsesh shall say that semantic search is unavailable and why. [example] |
| REQ-SRC-169 | If the bundled model, tokenizer or runtime fails to load or fails its check (REQ-SEC-450, 458), then viewsesh shall keep every other function working. [example] |
| REQ-SRC-028 | The About view shall name the bundled model's repository and commit, its licence, the tokenizer and the runtime with their versions. [example] |
| REQ-SRC-170 | `viewsesh --version` shall name the bundled model's repository and commit, its licence, the tokenizer and the runtime with their versions. [example] |
| REQ-SRC-029 | The Settings view shall show the search index's size on disk. [example] |
| REQ-SRC-171 | The Settings view shall offer Remove Search Index, which after confirmation deletes the `index/search.db` files. [example] |
| REQ-SRC-172 | When Remove Search Index (REQ-SRC-171) has deleted the `index/search.db` files, the app shall build a new search index while it runs. [example] |
| REQ-SRC-116 | The search process shall load the model when it starts, whatever `search.semantic` says, not at the first search. [example] |
| REQ-SRC-118 | The macOS release smoke (RFC-0008 REQ-BLD-062), on the artifact REQ-BLD-124 and 125 sign and notarize, shall embed the committed synthetic set with each bundled model in the app's utility process. [example] |
| REQ-SRC-173 | If any embedding of REQ-SRC-118 differs from its golden SHA-256, then the macOS release smoke (RFC-0008 REQ-BLD-062, on the artifact REQ-BLD-124 and 125 sign and notarize) shall exit non-zero, print the differing model and text IDs, and block publishing the artifact until the discrepancy is resolved. [example] |
| REQ-SRC-174 | The macOS release smoke (RFC-0008 REQ-BLD-062), on the artifact REQ-BLD-124 and 125 sign and notarize, shall run one semantic search. [example] |

### Ranking

| ID | Requirement (EARS) |
|----|--------------------|
| REQ-SRC-030 | viewsesh shall rank results in two groups, the records found by T0 first, then every other record, each group ordered by the reciprocal rank fusion score, the sum over the keyword list (T0, then T1, then T2' or the corrected query of REQ-SRC-005, by BM25 with Design's column weights within each tier) and the semantic list of 1/(60 + rank), where rank is a record's place, counted from 1, in that list among the group's records only, a record absent from a list adding nothing for it, ties by record row hash. [property] |
| REQ-SRC-031 | viewsesh shall show no BM25, similarity or fusion score; a result shows its labels and its place in the list. [property] |
| REQ-SRC-175 | viewsesh shall store no BM25, similarity or fusion score. [property] |
| REQ-SRC-032 | The keyword leg shall never wait for the semantic leg: the app shall show results at the earlier of 250 ms (target) after the keyword leg completes and REQ-UI-032's 500 ms deadline. [example] |
| REQ-SRC-176 | When semantic results arrive after the app shows results (REQ-SRC-032), the app shall offer them in a status message, "Results by meaning ready", whose control ranks them in. [example] |
| REQ-SRC-177 | When semantic results arrive after the app shows results (REQ-SRC-032), the app shall never reorder results already shown without the user's action. [example] |
| REQ-SRC-033 | For the same query, options, library snapshot and search index, the completed fused list (both legs finished) shall hold the same results in the same order on every run. [property] |

### Fusion strategies

| ID | Requirement (EARS) |
|----|--------------------|
| REQ-SRC-327 | Before assigning leg places or handing lists to grouping and fusion, each leg shall collapse records sharing a record hash per session (REQ-SRC-012, 144, 145) and deduplicate to at most one entry per canonical record (highest matching tier T0, then T1, then T2' or T2 in the keyword leg), then hand fusion its whole list in leg order (the keyword leg every collapsed record it found within REQ-SRC-084's bound, the semantic leg at most REQ-SRC-157's 200), each entry holding the canonical record, its place in that list counted from 1, the method IDs of the tiers or methods that found it, its evidence (the matched terms, variants or spellings, or the semantic window) and its BM25 or similarity score oriented higher-is-better (negating FTS5 `bm25()`), the score held in memory only (REQ-SRC-031, 175). [property] |
| REQ-SRC-328 | When a search orders by relevance (REQ-SRC-149), viewsesh shall order each group of REQ-SRC-330 with a fusion strategy, except a query of filters alone (REQ-SRC-104) and the most recently added matches of REQ-SRC-083: a pure function registered under a versioned method ID that receives that group's records, the legs' whole lists of REQ-SRC-327 and the query's options and returns those group records in one ordered list, reading no file, database, setting, clock or random source and keeping no state between calls. [property] |
| REQ-SRC-329 | A fusion strategy shall return a total order, ties by record row hash, so that the same lists and options give the same list (REQ-SRC-033). [property] |
| REQ-SRC-330 | The search shall place the collapsed records found by T0 in the first group and every other collapsed record in the second before a fusion strategy runs. [property] |
| REQ-SRC-331 | A fusion strategy shall order records within each group only. [property] |
| REQ-SRC-332 | viewsesh shall register one fusion strategy in v0.1, `search-fusion-rrf-v1`: REQ-SRC-030's order with k = 60, where a record's rank in a leg's list is its place, counted from 1, among that group's records in the list REQ-SRC-327 hands over. [property] |
| REQ-SRC-333 | When a fusion strategy's order or parameters change, the changed strategy shall take a new method ID. [example] |
| REQ-SRC-334 | A fusion strategy replaced under REQ-SRC-333 shall stay in the registry the relevance harness reads. [example] |
| REQ-SRC-356 | The app and `search` shall use only the fusion strategy the build names. [example] |
| REQ-SRC-335 | The search shall pass the fused list through a re-ranking stage that returns its input unchanged in v0.1. [property] |
| REQ-SRC-336 | The re-ranking stage shall move no record between groups. [property] |

### Result model

| ID | Requirement (EARS) |
|----|--------------------|
| REQ-SRC-337 | The search process and `search` shall give each answer as a result model, a typed value with a schema version that holds the list's scope and `order` (`relevance`, `newest-first` by parsed instant, or `most-recently-added` for REQ-SRC-083 and 104; REQ-SRC-016, 083, 104, 149) and, for `relevance`, the fusion strategy's method ID and the re-ranking stage's method ID when it is not the identity; an opaque IPC request ID in the app (excluded from `--json` output); `totalResults` (total collapsed matches for REQ-SRC-018) and window bounds (`offset`, `limit`); each leg that ran, with its method IDs and its state (complete, pending, unavailable with its reason, or stopped at REQ-SRC-084's bound); the answering generation and its coverage; the filters applied; the statements of REQ-SRC-017, 018, 083, 127 to 129, 134, 138 to 140, 150 to 152, 167, 194, 231, 232, 234, 260 and 262, each as its kind and parameters with the state its control needs, never as display text; and the requested window's results (REQ-SRC-338). [example] |
| REQ-SRC-338 | Each result of a result model shall hold its record reference (session, version, record ID, record row hash and locator), REQ-SRC-010's harness, native session ID or `none`, kind, role and time fields (REQ-SRC-010, RFC-0001 REQ-UI-020: raw time as written, precision, time source, zone source and parsed instant), its group when `order` is `relevance` (absent otherwise), its place from 1, its labels by method ID, each leg's place from 1 in its whole list (REQ-SRC-327) and evidence, its snippet with its match ranges, its count of other versions (REQ-SRC-145), its flags (REQ-SRC-165, 323), whether it offers More Like This (REQ-SRC-015) and, when Context is asked for (REQ-SRC-014, `--context`), its context records as snippets. [example] |
| REQ-SRC-339 | The result model shall hold no BM25, similarity or fusion score. [property] |
| REQ-SRC-340 | The app's search results view and the CLI's plain and `--json` output shall each be built from the result model alone, reading no leg's list and no search index. [example] |
| REQ-SRC-341 | `search --json` shall print the result model as REQ-SRC-240's JSON lines: a first line with the schema version and every field that is not per result (omitting IPC request IDs), then one line per result. [example] |
| REQ-SRC-342 | When a field of the result model is removed or changes meaning, the model's schema version shall rise. [example] |
| REQ-SRC-343 | When semantic results arrive after the app shows a result model whose semantic leg is pending (REQ-SRC-032), the search process shall send the completed list as a new result model carrying the same IPC request ID, and the renderer shall discard any late model whose request ID does not match the active search. [example] |

### Relevance evaluation

| ID | Requirement (EARS) |
|----|--------------------|
| REQ-SRC-344 | The repository shall hold a relevance set in `fixtures/synthetic`: generated records, queries in seven categories (exact identifiers, word forms, typos, paraphrases, questions, other languages, and queries with no relevant record) and their judgments graded 0 to 3, in TREC qrels form keyed by record row hash, with a version. [example] |
| REQ-SRC-345 | For each query of the relevance set, the relevance harness shall run the legs once through the core's search API and give their lists, in memory, to each strategy of the registry, taking each strategy's result model in `search --json`'s line form (REQ-SRC-341). [example] |
| REQ-SRC-346 | The relevance harness shall run with the bundled model in the nightly job and on demand, and with an injected deterministic test embedder in the pull request checks. [example] |
| REQ-SRC-347 | The relevance harness shall compute, per strategy over its first 100 results with `grade >= 1` counted as relevant, nDCG@10 with gain equal to the grade and discount log2(place + 1), Recall@10, Recall@100, Success@10 and reciprocal rank for each query with at least one relevant record, their means over those queries, the count of queries with none, and, for each pair of strategies, a two-sided paired randomization test of the mean nDCG@10 difference over 10,000 sign assignments drawn from the seeded generator Design, "Fusion" specifies. [property] |
| REQ-SRC-348 | A standard-library Python oracle shall compute REQ-SRC-347's figures from the same judgments and runs. [property] |
| REQ-SRC-349 | If any figure computed by the relevance harness differs from the Python oracle's (REQ-SRC-348) by more than 1e-9, then the relevance harness shall exit non-zero, print the strategy method ID, metric name, harness value and oracle value, and block the check until the discrepancy is fixed. [property] |
| REQ-SRC-350 | If a strategy places a record not found by T0 above one found by T0 in the same list, then the relevance harness shall exit non-zero, print the strategy method ID, query ID and offending record pair, and block adoption until the strategy or exact-first grouping is fixed. [property] |
| REQ-SRC-351 | If two runs of the relevance harness over the same input give different lists, then the relevance harness shall exit non-zero, print the strategy method ID, query ID and first differing place, and block adoption until the non-determinism is fixed. [property] |
| REQ-SRC-352 | The relevance harness shall record, with its figures, each strategy's method ID, the generation, the relevance set's version, the build and the test's seed. [example] |
| REQ-SRC-353 | When the relevance harness runs over a real library (the opt-in corpus tier), it shall print counts and figures only. [example] |
| REQ-SRC-354 | When the relevance harness runs over a real library, it shall write its judgments and runs only to an explicit output directory outside the repository (D7141-029, D7141-088; REQ-SEC-456); if the output path is omitted or its real path (following symlinks) lies inside the repository, then the harness shall exit non-zero without writing any file and state the reason. [example] |

### Search process

| ID | Requirement (EARS) |
|----|--------------------|
| REQ-SRC-110 | In the app, every search (both legs, filters, fusion, snippets, Context and More Like This) shall run in the search process, an Electron `utilityProcess`. [example] |
| REQ-SRC-178 | The main process shall start the search process with the app, at normal priority. [example] |
| REQ-SRC-179 | The core utility process shall answer no search. [example] |
| REQ-SRC-111 | The search process shall open `viewsesh.db` and the search index read-only, on connections of its own. [example] |
| REQ-SRC-180 | The search process shall take neither `viewsesh.lock` nor `index/search.lock`. [example] |
| REQ-SRC-181 | The search process shall read only committed snapshots. [example] |
| REQ-SRC-182 | The search process shall write no file outside its own `work/<id>/` directory under RFC-0013's cache role (RFC-0013 REQ-SEC-506, REQ-PTH-032, 036). [example] |
| REQ-SRC-112 | While an ingest, reparse, migration or other writing job runs, or the index process embeds, a search shall read a committed snapshot on the search process's own read-only connection. [example] |
| REQ-SRC-183 | While an ingest, reparse, migration or other writing job runs, or the index process embeds, RFC-0001 REQ-UI-032's first-page bound shall hold. [example] |
| REQ-SRC-113 | The search process shall run the semantic leg (query embedding, scan and rescoring) in its query worker, a worker thread, so that the keyword leg never waits on WebAssembly. [example] |
| REQ-SRC-184 | Embedding records shall never run in the search process. [example] |
| REQ-SRC-114 | If the search process exits unexpectedly, then the main process shall report the search that was running as failed. [example] |
| REQ-SRC-185 | If the search process exits unexpectedly and has not exited unexpectedly three times within 60 s, then the main process shall start a new search process. [example] |
| REQ-SRC-186 | If the search process has exited unexpectedly three times within 60 s, then the main process shall stop starting a new search process. [example] |
| REQ-SRC-187 | If the search process has exited unexpectedly three times within 60 s, then the main process shall say that search is unavailable. [example] |
| REQ-SRC-188 | If the search process exits unexpectedly, then that exit shall write no custody entry. [example] |
| REQ-SRC-189 | If the search process exits unexpectedly, then that exit shall interrupt no writing job. [example] |
| REQ-SRC-115 | If the query worker exits or fails, then the search process shall run the keyword leg alone. [example] |
| REQ-SRC-190 | If the query worker exits or fails, then the search process shall say that semantic search is unavailable and why. [example] |
| REQ-SRC-191 | If the query worker exits or fails, then the search process shall start a new query worker, at most three times within 10 min. [example] |
| REQ-SRC-119 | The search process shall compare the first custody entry hash the search index records with `viewsesh.db`'s when it opens the index and whenever `PRAGMA data_version` on either changes. [example] |
| REQ-SRC-192 | If the hashes REQ-SRC-119 compares differ, then the search process shall run T0 and the filters alone until the index process records the new binding (REQ-SRC-051). [example] |
| REQ-SRC-193 | If the hashes REQ-SRC-119 compares differ, then the search process shall use no vector and no vocabulary helper until the index process records the new binding (REQ-SRC-051). [example] |
| REQ-SRC-194 | If the hashes REQ-SRC-119 compares differ, then the search process shall say why until the index process records the new binding (REQ-SRC-051). [example] |
| REQ-SRC-261 | If the search index fails its checks (REQ-SEC-467), then the search process shall run T0 and the filters alone. [example] |
| REQ-SRC-262 | If the search index fails its checks (REQ-SEC-467), then the search process shall say why. [example] |
| REQ-SRC-120 | When the app opens another library (a location change, RFC-0001 REQ-UI-018; an opened hand-over, REQ-UI-062 and 071; a library first created at another location, REQ-UI-067 and REQ-STO-001), the main process shall stop the index process. [example] |
| REQ-SRC-195 | When the app opens another library (a location change, RFC-0001 REQ-UI-018; an opened hand-over, REQ-UI-062 and 071; a library first created at another location, REQ-UI-067 and REQ-STO-001), the main process shall start the search process on the new library before the next search runs. [example] |

### Index and indexing

| ID | Requirement (EARS) |
|----|--------------------|
| REQ-SRC-040 | viewsesh shall keep vectors and vocabulary helpers only in the search index, never in `viewsesh.db`, whose only search structure is the keyword index. [example] |
| REQ-SRC-041 | The search index shall be in no content root, custody root, custody entry, hand-over, export or verification. [example] |
| REQ-SRC-196 | Deleting the search index shall lose nothing that viewsesh cannot rebuild from `viewsesh.db`. [example] |
| REQ-SRC-042 | In the app, embedding records and building vocabulary helpers shall run only in the index process, an Electron `utilityProcess`, never in the main process, a renderer, the core utility process or the search process. [example] |
| REQ-SRC-197 | The index process shall set its own OS priority to the lowest that `os.setPriority` offers, 19 on macOS and Linux, before it loads a model or starts an index worker. [example] |
| REQ-SRC-043 | The index process shall open `viewsesh.db` read-only. [example] |
| REQ-SRC-198 | The index process shall take no writer lock (RFC-0002 REQ-STO-020). [example] |
| REQ-SRC-199 | The index process shall read only in short read transactions (RFC-0002 REQ-STO-024). [example] |
| REQ-SRC-200 | The index process shall write the search index only while it holds `index/search.lock`. [example] |
| REQ-SRC-318 | If the index process cannot take `index/search.lock`, then it shall try again every 10 s. [example] |
| REQ-SRC-319 | While the index process waits for `index/search.lock`, the app shall say that another viewsesh process is indexing. [example] |
| REQ-SRC-044 | The index process shall examine records in ascending record ID above the generation's mark, in batches. [example] |
| REQ-SRC-201 | The index process shall commit each batch's vectors, text map and new mark in one transaction, so that a stop at any point loses at most one batch per index worker and stores no vector twice. [example] |
| REQ-SRC-045 | The index process shall look for records to index when it starts and when the main process reports that a writing job finished or that the search process saw another process's commit (`PRAGMA data_version` on `viewsesh.db`, checked every 10 s). [example] |
| REQ-SRC-202 | When the index process has had nothing to index for 60 s, it shall exit. [example] |
| REQ-SRC-203 | When the index process has exited with nothing to index (REQ-SRC-202), the main process shall start it again at the next report that REQ-SRC-045 names or at Resume. [example] |
| REQ-SRC-046 | The index process shall end each batch at 32 vectors or when its embedding has taken 2 s (target) on the machine that runs it, with every index worker running, whichever comes first. [example] |
| REQ-SRC-204 | Pause and quit shall take effect in the index process within one batch. [example] |
| REQ-SRC-047 | While a generation builds and the build has no `ready` generation it can use (REQ-SRC-062), the semantic leg shall use it. [example] |
| REQ-SRC-205 | While a generation builds and `search.semantic` is on, searches shall state the coverage of the generation that answers them (REQ-SRC-062). [example] |
| REQ-SRC-206 | While a generation builds, no search shall wait for indexing. [example] |
| REQ-SRC-048 | The app shall show indexing progress as a status message (RFC-0011 REQ-UI-210), records examined of searchable records for the generation that builds. [example] |
| REQ-SRC-207 | The app shall show the indexing progress of REQ-SRC-048 with Pause and Resume. [example] |
| REQ-SRC-208 | A pause (REQ-SRC-207) shall persist across restarts in the setting `search.indexingPaused`. [example] |
| REQ-SRC-209 | A pause (REQ-SRC-207) shall stop embedding within one batch. [example] |
| REQ-SRC-049 | When a reparse writes a new parse (RFC-0002 REQ-PRV-042, 065), its records shall be indexed as new records. [example] |
| REQ-SRC-210 | When a reparse writes a new parse (RFC-0002 REQ-PRV-042, 065), each of its record texts already embedded shall reuse its vectors (REQ-SRC-025, 166). [example] |
| REQ-SRC-050 | Every result shall be a searchable record at the search's read snapshot of `viewsesh.db`; search-index rows of any other record shall never become results. [property] |
| REQ-SRC-051 | The search index shall record the hash of the library's first custody entry. [example] |
| REQ-SRC-211 | The search index shall record, with each committed batch, the custody head it read. [example] |
| REQ-SRC-212 | If, when the index process or `viewsesh index` opens the search index, the library's custody log lacks the first entry that REQ-SRC-051 records or the head that REQ-SRC-211 records, or the largest record ID in `viewsesh.db` is below a generation's mark, then that process shall, under `index/search.lock`, keep the vectors and codes of every generation whose key equals the build's. [example] |
| REQ-SRC-213 | If, when the index process or `viewsesh index` opens the search index, the library's custody log lacks the first entry that REQ-SRC-051 records or the head that REQ-SRC-211 records, or the largest record ID in `viewsesh.db` is below a generation's mark, then that process shall, under `index/search.lock`, rebuild the text map, marks and helpers. [example] |
| REQ-SRC-214 | If, when the index process or `viewsesh index` opens the search index, the library's custody log lacks the first entry that REQ-SRC-051 records or the head that REQ-SRC-211 records, or the largest record ID in `viewsesh.db` is below a generation's mark, then that process shall, under `index/search.lock`, embed only texts a generation lacks. [example] |
| REQ-SRC-215 | If, when the index process or `viewsesh index` opens the search index, the library's custody log lacks the first entry that REQ-SRC-051 records or the head that REQ-SRC-211 records, or the largest record ID in `viewsesh.db` is below a generation's mark, then that process shall, under `index/search.lock`, log why. [example] |
| REQ-SRC-052 | If the index process exits unexpectedly and has not exited unexpectedly three times within 10 min, then the main process shall start it again after 5 s, 30 s and 5 min. [example] |
| REQ-SRC-216 | If the index process exits unexpectedly a third time within 10 min, then the main process shall stop starting it again. [example] |
| REQ-SRC-217 | If the index process exits unexpectedly a third time within 10 min, then the main process shall say that indexing stopped. [example] |
| REQ-SRC-218 | If the index process exits unexpectedly a third time within 10 min, then the main process shall keep search working on the index as built. [example] |
| REQ-SRC-219 | If the index process exits unexpectedly, then that exit shall write no custody entry. [example] |
| REQ-SRC-053 | A CLI `ingest` or `reparse` shall write the keyword index (REQ-SRC-007, 131). [example] |
| REQ-SRC-220 | A CLI `ingest` or `reparse` shall embed nothing; the app's index process or the CLI `index` command embeds what it added. [example] |

### Pause, Resume and Reindex

| ID | Requirement (EARS) |
|----|--------------------|
| REQ-SRC-263 | The Settings view shall offer Pause and Resume for indexing, as the status bar does (REQ-SRC-207). [example] |
| REQ-SRC-264 | While `search.indexingPaused` is on, the app shall show `Indexing paused` as a status message (RFC-0011 REQ-UI-210) with Resume, whether or not records wait to be embedded. [example] |
| REQ-SRC-265 | A pause shall last until the user chooses Resume, in the app or with `index --resume`, through restarts, Reindex, Remove Search Index, an update and a change of library. [example] |
| REQ-SRC-266 | While `search.indexingPaused` is on, the index process shall keep the vocabulary helpers up to date (REQ-SRC-132). [example] |
| REQ-SRC-267 | Where the library keeps a log of deleted records (v0.2), while `search.indexingPaused` is on, the index process shall apply deletions as REQ-SRC-228 says. [example] |
| REQ-SRC-268 | While `search.indexingPaused` is on, records that wait only to be embedded shall count as nothing to index for REQ-SRC-202. [example] |
| REQ-SRC-269 | The index process shall read `search.indexingPaused` from `settings.json` before each batch. [example] |
| REQ-SRC-270 | When `search.indexingPaused` turns off in `settings.json`, by Resume or by `index --resume`, embedding shall start again within 10 s. [example] |
| REQ-SRC-271 | When the app writes a change to `settings.json` (RFC-0001 REQ-STO-009), it shall keep the `search.indexingPaused` value the file holds at that moment, unless the change is to that setting. [example] |
| REQ-SRC-317 | While the app runs, the main process shall read `search.indexingPaused` from `settings.json` every 10 s. [example] |
| REQ-SRC-272 | The Settings view shall offer Reindex, which after confirmation starts a new generation with the build's generation key. [example] |
| REQ-SRC-273 | A generation that Reindex starts shall get its vectors by embedding every text anew, copying no vector from another generation. [example] |
| REQ-SRC-274 | When Reindex starts a generation, viewsesh shall mark every other `building` generation of the build's key `retired`. [example] |
| REQ-SRC-275 | When Reindex starts a generation, the index process shall rebuild the vocabulary helpers from the keyword index, replacing them in one transaction. [example] |
| REQ-SRC-276 | When Reindex starts a generation while the index process embeds, the index process shall embed for the new generation from its next batch. [example] |
| REQ-SRC-316 | While a generation that Reindex started builds and the answering generation has the build's key, the index process and `index` shall embed the records above the answering generation's mark for the answering generation before each batch of the new one. [example] |

### Keyword index maintenance

| ID | Requirement (EARS) |
|----|--------------------|
| REQ-SRC-286 | An ingest or reparse, in the app or the CLI, shall write each record's keyword-index row in the transaction that writes the record. [property] |
| REQ-SRC-287 | While `search.indexingPaused` is on, ingests and reparses shall write the keyword index as when it is off. [property] |
| REQ-SRC-288 | The Settings view shall offer Rebuild Keyword Index, which after confirmation queues a writing job (RFC-0002, "One writer") that rebuilds the keyword index from stored records. [example] |
| REQ-SRC-289 | Rebuild Keyword Index shall empty the keyword index with FTS5's `delete-all` command and insert every record's row again as REQ-SRC-007 and 131 define it. [example] |
| REQ-SRC-290 | Rebuild Keyword Index shall run in one transaction under the writer lock, so a search reads the previous keyword index until it commits and a stop before its commit leaves the previous one whole. [example] |
| REQ-SRC-291 | Rebuild Keyword Index shall run FTS5's `optimize` command as the last statement of its transaction. [example] |
| REQ-SRC-292 | Rebuild Keyword Index shall write no custody entry. [example] |
| REQ-SRC-293 | Rebuild Keyword Index shall log its record count and duration to the product log. [example] |
| REQ-SRC-294 | When an ingest or reparse, the app's or another process's (REQ-SRC-045), has committed and no writing job is queued, the core utility process shall run a keyword-index merge: FTS5 `merge` steps with a positive page count (500, target). [example] |
| REQ-SRC-295 | Each step of a keyword-index merge shall be one transaction, holding the writer lock for that transaction only. [example] |
| REQ-SRC-296 | A keyword-index merge shall stop after a step that raises `sqlite3_total_changes()` by less than 2. [example] |
| REQ-SRC-297 | When another writing job is queued, a keyword-index merge shall stop before its next step. [example] |
| REQ-SRC-298 | A keyword-index merge shall write no custody entry. [example] |
| REQ-SRC-299 | viewsesh shall run FTS5's `optimize` command, and `merge` with a negative page count, only within Rebuild Keyword Index. [example] |

### Index workers

| ID | Requirement (EARS) |
|----|--------------------|
| REQ-SRC-300 | viewsesh shall run each embedding, of records or of a query, with one runtime thread (`numThreads` 1). [example] |
| REQ-SRC-320 | viewsesh shall run each inference on one input alone: a record text, one window of it, or a query. [example] |
| REQ-SRC-301 | The index process shall embed in index workers, worker threads that each embed whole batches: 1 on a machine with 4 or fewer logical CPUs, else the smaller of 4 and a quarter of the logical CPUs rounded down. [example] |
| REQ-SRC-325 | Where the setting `search.indexWorkers` holds an integer from 1 to 4, the index process shall run that many index workers in place of REQ-SRC-301's number. [example] |
| REQ-SRC-326 | Each thread that embeds records (an index worker, or `index`'s main thread) shall yield a macrotask between inferences. [example] |
| REQ-SRC-302 | The index process shall commit a batch only after every batch of lower record IDs for the same generation has committed. [property] |
| REQ-SRC-303 | An index worker shall start a batch only after its previous batch has committed. [example] |
| REQ-SRC-304 | `index` shall embed one batch at a time on its main thread. [example] |

### Changes during an index run

| ID | Requirement (EARS) |
|----|--------------------|
| REQ-SRC-305 | When an ingest or reparse commits while the index process embeds, the index process shall examine the new records in later batches of the same run, without a restart. [example] |
| REQ-SRC-306 | When an ingest or reparse commits while the index process embeds, the index process shall bring the vocabulary helpers up to date before its next batch. [example] |
| REQ-SRC-307 | Where the library keeps a log of deleted records (v0.2), while the index process embeds, it shall apply the deletions above the deletion mark (REQ-SRC-228) before its next batch. [example] |
| REQ-SRC-308 | Where the library keeps a log of deleted records (v0.2), the transaction that commits a batch shall store no map row and no vector for a record the log lists at or below the generation's deletion mark. [example] |
| REQ-SRC-309 | If `viewsesh.db`'s `user_version` changes while the index process embeds, then the index process shall exit after its current batch. [example] |
| REQ-SRC-310 | When the index process exits for a changed `user_version` (REQ-SRC-309), the main process shall start it again. [example] |
| REQ-SRC-311 | An exit of the index process for a changed `user_version` (REQ-SRC-309) shall count as an expected exit, outside REQ-SRC-052 and 216. [example] |
| REQ-SRC-312 | When a location change starts (RFC-0001 REQ-UI-018), the main process shall stop the index process. [example] |
| REQ-SRC-313 | Between batches, when `PRAGMA data_version` on `viewsesh.db` has changed, the index process shall check the conditions of REQ-SRC-212. [example] |
| REQ-SRC-314 | If a check of REQ-SRC-313 finds one of REQ-SRC-212's conditions, then the index process shall act as REQ-SRC-212 to 215 say before its next batch. [example] |
| REQ-SRC-315 | Remove Search Index (REQ-SRC-171) shall delete the `index/search.db` files only after the index process has stopped and the search process has closed them. [example] |

### Generations

| ID | Requirement (EARS) |
|----|--------------------|
| REQ-SRC-060 | Each generation shall record its model repository and full commit, the path, size and SHA-256 of each model file, the tokenizer file's SHA-256, the quantization, the dimensions, the input rule, the chunking rule, the query and document templates, the floor, the int8 ranges (REQ-SRC-324), the runtime epoch, its state (`building`, `ready`, `retired`) and its creation time. [example] |
| REQ-SRC-221 | Each batch shall record the runtime's name and version, the tokenizer library's name and version, and the runtime's thread count. [example] |
| REQ-SRC-061 | viewsesh shall start a new generation only when the build's generation key (Design, "Generations") differs from that of every generation in the search index, or when the user chooses Reindex (REQ-SRC-272), never for a runtime version alone. [example] |
| REQ-SRC-062 | The semantic leg shall use the newest `ready` generation whose model files the build carries and whose runtime epoch equals the build's, else the newest `building` one, with its coverage. [example] |
| REQ-SRC-063 | When a generation becomes `ready`, viewsesh shall mark every older generation `retired`. [example] |
| REQ-SRC-222 | When a generation becomes `ready`, viewsesh shall delete the vectors of every older generation in the background. [example] |
| REQ-SRC-064 | A release that changes the generation key by a new model shall also bundle the previous release's model files, so that the previous generation keeps answering while the new one builds. [example] |
| REQ-SRC-223 | In a library whose only generation the build cannot use (REQ-SRC-062), the semantic leg shall use the new generation, with its coverage. [example] |
| REQ-SRC-065 | If a pull request changes the runtime's or the tokenizer's version, then CI shall embed the committed synthetic set, one input per inference, at one runtime thread and at the largest runtime thread count viewsesh uses, under the floor Node, the `.node-version` Node and Electron's utility process. [example] |
| REQ-SRC-224 | If a pull request changes the runtime's or the tokenizer's version and any embedding of REQ-SRC-065 differs from its golden vector's SHA-256 with a cosine similarity below 0.999 (target) while the pull request keeps the same runtime epoch, then CI shall exit non-zero, print the differing text IDs and lowest cosine similarity, and block merge until the pull request raises the runtime epoch or reverts the dependency change. [example] |
| REQ-SRC-066 | A record's provenance panel (RFC-0001 REQ-UI-022) shall name, for each of its vectors, the generation and the runtime version, tokenizer library version and thread count of the batch that embedded it. [example] |

### Deletion readiness

| ID | Requirement (EARS) |
|----|--------------------|
| REQ-SRC-070 | The search index shall key each vector by generation, text SHA-256 and window. [property] |
| REQ-SRC-225 | The search index shall map each record ID to its text SHA-256. [property] |
| REQ-SRC-226 | The search index shall index both the map by text and the binary-code slots by text and window, so that removing a record takes its map row and, when no record still uses that text, its vectors and code slots, each by index lookup, with no rebuild and no scan. [property] |
| REQ-SRC-071 | The vector index shall offer add, delete, search and compact. [property] |
| REQ-SRC-227 | Delete and compact (REQ-SRC-071) shall pass their tests in v0.1, where viewsesh uses them only for retired generations and for records of superseded parses. [property] |
| REQ-SRC-072 | The search index shall keep, per generation, a deletion mark (0 in v0.1). [example] |
| REQ-SRC-228 | Where the library keeps a log of deleted records (v0.2), the index process shall apply each deletion above the deletion mark (REQ-SRC-072) in the transaction that raises it. [example] |
| REQ-SRC-073 | When a record leaves the keyword index (FTS5 contentless delete), the next update of the vocabulary helpers shall drop each term whose document count is 0. [example] |
| REQ-SRC-074 | The search index shall be written with `PRAGMA secure_delete` on, so a deleted row's bytes do not stay in free pages. [example] |

### Scale and responsiveness

| ID | Requirement (EARS) |
|----|--------------------|
| REQ-SRC-080 | viewsesh shall meet this RFC's requirements on a library of 50 GB of distinct-line content (target for v0.1's tens of GB, D7141-114), tested on a generated library with the text shares of spike S6. [example] |
| REQ-SRC-081 | While the index process embeds, RFC-0001 REQ-STO-002's main-process lag bound shall hold. [example] |
| REQ-SRC-229 | While the index process embeds, RFC-0001 REQ-UI-032's first-page bound shall hold. [example] |
| REQ-SRC-082 | On the reference machine with 1,900,000 vectors in the answering generation and the index process embedding, the semantic leg (query embedding, scan and rescoring) shall finish within 150 ms at p95 of warm queries (target, set on the reference machine from mission 7141-79's measurement). [example] |
| REQ-SRC-083 | If a keyword query's estimated match count, the smallest document count among its required terms, exceeds 300,000 (target, set on the reference machine from mission 7141-79's measurement), then viewsesh shall show the 50 matches most recently added first, labelled "most recently added, ranking". [example] |
| REQ-SRC-230 | If a keyword query's estimated match count, the smallest document count among its required terms, exceeds 300,000 (target, set on the reference machine from mission 7141-79's measurement), then viewsesh shall rank the matches in record-ID chunks until REQ-SRC-084's bound. [example] |
| REQ-SRC-355 | When viewsesh estimates a keyword query's match count for REQ-SRC-083 and 230, it shall count a required term written as a `word*` prefix as the sum of the document counts of the keyword index's terms that start with that prefix. [example] |
| REQ-SRC-231 | When the ranking of REQ-SRC-230 reaches REQ-SRC-084's bound, viewsesh shall say the ranking is incomplete. [example] |
| REQ-SRC-232 | When the ranking of REQ-SRC-230 reaches REQ-SRC-084's bound, viewsesh shall offer Continue Ranking, each continuation a further step within that bound. [example] |
| REQ-SRC-084 | A search shall check its clock between bounded steps (record-ID chunks of the keyword leg, blocks of binary codes) and, at RFC-0002 REQ-SEC-096's 2 s bound, stop. [example] |
| REQ-SRC-233 | When a search stops at RFC-0002 REQ-SEC-096's 2 s bound (REQ-SRC-084), it shall show the results found so far. [example] |
| REQ-SRC-234 | When a search stops at RFC-0002 REQ-SEC-096's 2 s bound (REQ-SRC-084), it shall name each leg that did not finish in its report that it is incomplete (RFC-0002 REQ-SEC-097). [example] |
| REQ-SRC-117 | When a search's semantic leg must first load the model (the CLI's `search`, or an app search before REQ-SRC-116's load ends), the leg's 2 s bound (REQ-SRC-084) shall start when the load ends. [example] |
| REQ-SRC-235 | If a model load of REQ-SRC-117 takes more than 10 s (target), then viewsesh shall leave that search's semantic leg unavailable. [example] |
| REQ-SRC-236 | If a model load of REQ-SRC-117 takes more than 10 s (target), then viewsesh shall say why that search's semantic leg is unavailable. [example] |
| REQ-SRC-237 | When `search` loads the model, it shall state the load time on standard error. [example] |

### Command line

| ID | Requirement (EARS) |
|----|--------------------|
| REQ-SRC-090 | The CLI shall provide `search <query>` with `--semantic`, `--no-semantic`, `--session <selector>` (RFC-0002, "Adapter upgrades"), `--newest`, `--limit <n>` (default 20, at most 1,000), `--context <k>`, `--near-spellings`, `--model-dir <dir>` and `--json`. [example] |
| REQ-SRC-238 | The CLI shall provide `index` with `--model-dir <dir>`, `--wait <seconds>`, `--pause`, `--resume`, `--reindex` and `--rebuild-keyword-index`. [example] |
| REQ-SRC-239 | The query of `search` shall take REQ-SRC-136's and 101's operators. [example] |
| REQ-SRC-091 | `search` shall print each result's fields of REQ-SRC-010, its snippet under RFC-0001 REQ-CLI-005, and the statements of REQ-SRC-017, 018, 137, 138 and 150 to 152. [example] |
| REQ-SRC-240 | When `search` runs with `--json`, it shall print JSON lines with a versioned schema. [example] |
| REQ-SRC-092 | Without `--semantic` or `--no-semantic`, `search` shall follow `search.semantic` in `settings.json`. [example] |
| REQ-SRC-241 | While semantic search is on, `search` shall embed the query in its own process. [example] |
| REQ-SRC-242 | While semantic search is on, `search` shall wait for both legs within REQ-SRC-084's bound. [example] |
| REQ-SRC-243 | While semantic search is on, `search` shall answer from the search index as built. [example] |
| REQ-SRC-244 | While semantic search is on, `search` shall state its coverage. [example] |
| REQ-SRC-245 | While semantic search is on, `search` shall embed no record. [example] |
| REQ-SRC-093 | `index` shall bring the vocabulary helpers up to date, holding `index/search.lock`. [example] |
| REQ-SRC-246 | While `search.indexingPaused` is off, `index` shall embed every searchable record that the generation it builds (the newest `building` one of the build's key, else the answering one; REQ-SRC-316) has not examined, holding `index/search.lock`. [example] |
| REQ-SRC-247 | If `index` without `--pause`, `--resume` or `--rebuild-keyword-index` cannot take `index/search.lock` within `--wait <seconds>` (default 0), then it shall exit 4. [example] |
| REQ-SRC-248 | If `index` without `--pause`, `--resume` or `--rebuild-keyword-index` cannot take `index/search.lock` within `--wait <seconds>` (default 0), then it shall change nothing. [example] |
| REQ-SRC-249 | If no checked model is available, then `index` shall update the vocabulary helpers. [example] |
| REQ-SRC-250 | If no checked model is available, then `index` shall exit 3 and name the reason. [example] |
| REQ-SRC-277 | `index --pause` shall turn `search.indexingPaused` on in `settings.json`, writing the file as RFC-0001 REQ-STO-009 and 050 say the app writes it. [example] |
| REQ-SRC-278 | `index --resume` shall turn `search.indexingPaused` off in `settings.json`, writing the file as RFC-0001 REQ-STO-009 and 050 say the app writes it. [example] |
| REQ-SRC-279 | Where a checked model is available, `index --reindex` shall start a new generation as Reindex does (REQ-SRC-272 to 275) before it embeds. [example] |
| REQ-SRC-280 | `index --rebuild-keyword-index` shall run Rebuild Keyword Index (REQ-SRC-289 to 293) as a writing job (RFC-0002 REQ-STO-020, 021). [example] |
| REQ-SRC-281 | `index` shall read `search.indexingPaused` from `settings.json` before each batch. [example] |
| REQ-SRC-282 | While `search.indexingPaused` is on, `index` shall embed nothing. [example] |
| REQ-SRC-283 | While `search.indexingPaused` is on, `index` shall say on standard error that indexing is paused and that `index --resume` resumes it. [example] |
| REQ-SRC-284 | If `index` is given more than one of `--pause`, `--resume`, `--reindex` and `--rebuild-keyword-index`, then it shall exit 2. [example] |
| REQ-SRC-285 | `index` with `--pause`, `--resume` or `--rebuild-keyword-index` shall do only what that flag names (REQ-SRC-277, 278, 280), loading no model. [example] |
| REQ-SRC-094 | The packaged CLI shall use the app's bundled model. [example] |
| REQ-SRC-251 | The npm CLI shall use a model only from `--model-dir <dir>` after checking every file against the model manifest it carries (REQ-SEC-450). [example] |
| REQ-SRC-252 | The npm CLI's `--help` shall name the two model sources (the mirror prerelease's assets, or an installed app's model directory). [example] |
| REQ-SRC-253 | If the CLI has no checked model, then `search --semantic` shall exit 3 naming the reason. [example] |
| REQ-SRC-254 | If the CLI has no checked model, then a search without `--semantic` shall run the keyword leg. [example] |
| REQ-SRC-255 | If the CLI has no checked model, then a search without `--semantic` shall say on standard error that semantic search is unavailable. [example] |
| REQ-SRC-095 | `search` shall exit 0 whether or not it finds a result, 2 for a usage error or a refused query (REQ-SRC-124), and otherwise as RFC-0001 REQ-CLI-004 says. [example] |
| REQ-SRC-258 | `search` shall write nothing to the library or the search index. [example] |
| REQ-SRC-259 | If the search index fails its checks, then `search` shall run T0 and the filters alone. [example] |
| REQ-SRC-260 | If the search index fails its checks, then `search` shall say why. [example] |

### Security

| ID | Requirement (EARS) |
|----|--------------------|
| REQ-SEC-450 | Before it uses a model, viewsesh shall check each model and tokenizer file's size and SHA-256 against the model manifest compiled into the build. [example] |
| REQ-SEC-458 | Before it uses a model, viewsesh shall refuse a model with any difference from the model manifest (REQ-SEC-450) or a missing or extra file. [example] |
| REQ-SEC-451 | The build shall fetch model files only from the manifest's Hugging Face `resolve` URL at its full commit or from the project's mirror release asset. [example] |
| REQ-SEC-459 | The build shall stream each model file it fetches through SHA-256. [example] |
| REQ-SEC-460 | If a model file the build fetches differs from the manifest (REQ-SEC-459), then the build shall exit non-zero, print the file path and expected versus actual SHA-256, remove any partial file, and abort packaging. [example] |
| REQ-SEC-461 | The build shall fetch no file the manifest does not list. [example] |
| REQ-SEC-452 | Model, tokenizer and WebAssembly files shall load only from paths inside the app bundle or a CLI `--model-dir`. [example] |
| REQ-SEC-462 | The runtime shall receive its WebAssembly module as bytes read from the paths of REQ-SEC-452, never from a URL. [example] |
| REQ-SEC-463 | Each worker thread shall replace the network globals before it loads other code (RFC-0001 REQ-SEC-032). [example] |
| REQ-SEC-464 | Indexing and searching shall open no network connection and make no DNS query. [example] |
| REQ-SEC-453 | No product module shall import `onnxruntime-node`, `@huggingface/transformers` or any other native inference addon in v0.1 (D7141-110). [example] |
| REQ-SEC-454 | For any record, viewsesh shall tokenize at most the first 1 MiB of its record text. [property] |
| REQ-SEC-465 | For any record, viewsesh shall embed at most 64 windows. [property] |
| REQ-SEC-466 | The index process, with all its index workers, and the query worker shall each stay under the memory bound recorded here (target 1 GiB; Unresolved question 8); if a host test or benchmark exceeds the bound, it shall exit non-zero, print peak RSS and worker count, and block release until concurrency is reduced or the bound is amended from reference-machine measurements. [property] |
| REQ-SEC-455 | The `SearchIndex` module shall open the search index with defensive mode on and `trusted_schema` off. [example] |
| REQ-SEC-467 | If the search index's `application_id` is not `0x76737263` (ASCII `vsrc`) or its schema differs from the one its migrations build, then the search process shall not use it. [example] |
| REQ-SEC-468 | If the search index's `application_id` is not `0x76737263` (ASCII `vsrc`) or its schema differs from the one its migrations build, then `search` shall not use it (REQ-SRC-259, 260). [example] |
| REQ-SEC-469 | If the search index's `application_id` is not `0x76737263` (ASCII `vsrc`) or its schema differs from the one its migrations build, then only the index process or `index`, under `index/search.lock`, shall set it aside as `index/search.db.refused`, in place of any earlier one. [example] |
| REQ-SEC-470 | When the index process or `index` sets the search index aside (REQ-SEC-469), it shall log it. [example] |
| REQ-SEC-471 | When the index process or `index` sets the search index aside (REQ-SEC-469), it shall build a new one. [example] |
| REQ-SEC-456 | viewsesh shall write no query text, snippet, record text or vector to a product log, `settings.json` or the search index, other than the vectors and vocabulary helpers REQ-SRC-040 places there. [example] |
| REQ-SEC-472 | Logs shall name a search only by its legs' counts and durations. [example] |
| REQ-SEC-457 | The query mapper's output shall reach FTS5 only as one bound `MATCH` parameter built from quoted string literals and the operators of REQ-SRC-002. [property] |
| REQ-SEC-473 | Filter values shall reach SQLite only as bound parameters. [property] |

## Design

### Processes

```text
main process     starts the search and index processes, reports
                 finished writing jobs
core utility     writing jobs (RFC-0001, RFC-0002), keyword-index merges
                 and Rebuild Keyword Index; answers no search
search process   normal priority, read-only: keyword leg, filters,
                 fusion, snippets, Context; restarted on exit
  query worker   worker thread: query embedding, binary scan, rescoring
index process    lowest priority, set by itself: vocabulary helpers,
                 batch commits; reads viewsesh.db read-only; the only
                 index/search.db writer
  index workers  worker threads: each embeds whole batches, one runtime
                 thread and one input per inference
CLI search       both legs in its own process; writes nothing
CLI index        the index process's work on one thread, and --reindex,
                 under index/search.lock; --pause, --resume and
                 --rebuild-keyword-index without that lock
```

**Why a search process.** The core utility process runs ingests on
synchronous `node:sqlite`, and an FTS5 insert can run an automatic segment
merge that grows with the index (inferred from FTS5's `automerge` and
`crisismerge`; not measured), which no yield between steps can bound. A
process of its own reads committed WAL snapshots, which a writer never
blocks (RFC-0002 REQ-STO-040, 041), so a search during an ingest, reparse
or migration costs what it costs on an idle library (REQ-SRC-112, 183);
spike S8 timed searches beside an embedding process that also wrote FTS5
rows in batches of 32 and 256, not beside an ingest job ("Priority"
below). Its crash touches no custody record and stops no writing job
(REQ-SRC-188, 189).

**Bulk and query embedding.** Records embed in the index process at the
lowest OS priority (REQ-SRC-042, 197); a query must embed where it is
answered, at normal priority: OS priority is per process, so a query
embedded in the index process would wait at the lowest priority under
load, and the index process could not exit when idle. The query worker
keeps WebAssembly off the keyword leg's thread (REQ-SRC-113, 115). The
cost is a model copy per index worker beside the query worker's while the
index process runs: loading granite-97m added about 0.65 to 0.8 GB of
resident memory per process in spike S8 (inferred per copy,
[S8][s8] section 5.4); the index process exits when idle (REQ-SRC-202).

**Priority.** The index process sets its own priority to the lowest
`os.setPriority` offers, 19 on macOS and Linux, before it loads the model
or starts an index worker (REQ-SRC-197): on the Linux runner, the threads
started after `os.setPriority` ran at nice 19, while the 6 threads Node
had started before stayed at nice 0 (S8 section 2). S8 timed queries to
their 50th result, unpainted, on a 200,000-record synthetic library on
`ubuntu-24.04` (runs 48393831701, 48401839346 and 48409655656): with the
embedding process at priority 19 and one runtime thread, no repeat's p99
passed 325 ms and the semantic p99 was 57 to 65 ms against 55 ms idle in
run 48393831701 (44 against 43 ms and 49 to 50 against 39 ms in the two
later runs, through a 256-record commit); the same process at four
threads and priority 0 put 63 of 104 prefix queries over 500 ms
(p99 710 ms); embedding in the query process gave p95 of 1.8 to 8.0 s
with inference groups of 8 texts, and with one text per inference at
four threads still put 21 of 94 prefix queries over 500 ms, the slowest
808 ms (S8 sections 1 and 3). Write transactions of 32 records took at
most 71.4 ms per repeat and no query met `SQLITE_BUSY` (S8 section 3).
S8 did not run Windows' priority class, Electron's utility process or a
library beyond about 214,000 records (S8 section 8). "Indexing"
describes the index workers.

### The search index file

`index/search.db` sits in the library's own `index/` subdirectory, in WAL
mode, with `application_id` `0x76737263` (ASCII `vsrc`), its own
`user_version` and migrations, `secure_delete` on, and its own writer
lock, `index/search.lock`, locked as RFC-0002's `viewsesh.lock` is. Only
the `SearchIndex` module in `packages/core` opens them, through SQLite,
with the permissions of RFC-0002 REQ-SEC-061 and 094. One directory holds
all derived index files, so backups and OS indexers skip it while every
evidence file stays backed up: derived data, `index/` and `work/`
included, is excluded from backups and OS indexers with uniform names,
and the library is marked for indexers to skip (D7141-133). The markers
that do it follow [RFC-0013](0013-application-files-and-logging.md),
which sets them for every derived directory at once: the `SearchIndex`
module writes `index/CACHEDIR.TAG` when it creates `index/` (RFC-0013
REQ-SEC-518), and at each library open the app's main process, or the
CLI outside Node's permission model, excludes `index/` from Time Machine
on macOS and marks the whole library, `index/` included, not to be
content-indexed on Windows (RFC-0013 REQ-SEC-520, 521).

**D7141-047 and P3.** D7141-047 makes the library one SQLite database that
stores each distinct line once; D7141-116 reads it as the evidence store
and lets a derived, rebuildable search index live in a separate file
(REQ-SRC-041, 196). `index/search.db` is that file: it holds vectors,
keys and vocabulary terms of at most 63 bytes (within RFC-0002
REQ-STO-014 and 033), no line and no record, so nothing is stored twice
(P3).

Tables in `viewsesh.db` would need the library writer lock for each batch
(RFC-0002 REQ-STO-020), tie each index change to an evidence-schema
migration the user confirms (REQ-SEC-087), and put derived data into
hand-overs. The costs of a second file: its own checks (REQ-SEC-455, 467
to 471), and rows that refer to `viewsesh.db` record IDs, filtered at
query time (REQ-SRC-050) and re-mapped, vectors kept, when the binding
check fails (REQ-SRC-051, 211 to 215).

```text
meta(key PRIMARY KEY, value)           first custody entry hash, schema
generation(id, key_hash, model_repo, model_commit, files,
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
  with `term` (REQ-SRC-008, 073, 132); 548,040 terms took 0.9 s and 35 MB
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
  at tens of GB, reach the 2 s bound and offer Continue (REQ-SRC-104,
  140); no spike has yet timed a rare value alone over 50 GB (S3 timed
  the semantic path only), and a field index in `index/search.db` is a
  v0.2 option. The semantic leg filters its candidates, so a narrow
  filter can leave few semantic results (REQ-SRC-103).
- **Limits.** Unicode 6.1 simple folding (`Straße` and `STRASSE` stay
  different); no word search inside Chinese, Japanese or Thai runs;
  Porter stems English only; suggestions come only from the library's own
  vocabulary (research 7141-61 section 8). RFC-0001's raw FTS5 "advanced
  syntax" is dropped (Alternatives).

### Semantic leg

- **Model.** granite-embedding-97m-multilingual-r2, int8, 384
  dimensions, Apache-2.0 with a LICENSE file in its repository, 97.9 MB
  (measured, research 7141-61 section 4); granite-embedding-small-english-r2
  (52.5 MB) was the fallback if spike S2 showed it too slow (D7141-109),
  and S2 showed no speed reason to fall back (Design, "Scale").
- **Runtime.** `onnxruntime-web` 1.31.1's Node build, WebAssembly only,
  one thread, with `@huggingface/tokenizers` 0.2.0 (D7141-110). Spike S1
  of mission 7141-67 ([research 7141-67 S1][s1]) ran all three models
  with it under `node --permission` on Node 24.22.3 and 26.13.1 and in
  Electron 45.6.2's utility process, on macOS 27 (M5 Max), Ubuntu 24.04
  and 26.04 (x64 and arm64), `windows-2025` and `windows-11-arm`, and saw
  0 network sockets on macOS and Linux (measured). Its `.wasm` is 14.8 MB.
  Each package needs its tool evaluation and Phase 2 approval (D7141-069,
  RFC-0004 REQ-SEC-166); `onnxruntime-web` declares two stale dependencies
  it does not use, a yellow flag for its record (S1).
- **Input and chunking.** Natural-language text is 2.8% of line bytes;
  tool output 24.8%, tool-call arguments 3.4%, base64 9.4%, harness
  payloads 28.2% (measured, S6 section 1), so embedding record text alone
  keeps the work small. Half of all texts have 44 tokens or fewer, 13%
  exceed 512, the longest 12,713 (measured, S6 section 4). Spike S4 did
  not test window overlap.
- **Candidates.** Spike S4 measured retrieval on 20,000 synthetic texts
  in S6's length mix and 1,830 labelled synthetic queries, embedded on
  the M5 Max ([S4][s4] sections 1 and 5). For granite-97m, Hamming
  distance alone kept 22% to 23% of the exact float32 top 10 and lost
  36% to 41% of its nDCG@10; the binary top 400 rescored with int8 kept
  0.80 to 0.81 of the exact top 10, and 0.905 at depth 1,000, with no
  nDCG@10 change it could measure (+0.5% to +0.8%, ±1.6% to ±1.7%, at
  depth 400). The depth at which the binary candidates hold 90% of the
  float32 top 10 grew from about 344 to 564 to 860 at 5,000, 10,000 and
  20,000 vectors, roughly as N^(2/3) (inferred from three points; the
  step exponents fall, so 2/3 errs deep, S4 section 5). From a dropped
  page cache on the runner, fetching the int8 rows took 8.9 to 64 ms for
  400 and 28 to 164 ms for 1,000 (p50, [S3][s3] section 1). So k starts
  at 400 and grows as (N / 20,000)^(2/3) up to 1,000 (REQ-SRC-155); above
  about 79,000 vectors it stays at 1,000 (estimate), library sizes S4 did
  not measure, so how much of the exact top 10 the candidates hold there
  is unknown. Results say they are approximate (REQ-SRC-323). S4 set no
  floor (REQ-SRC-157). The query worker keeps the answering generation's
  code blocks in memory (48 bytes a vector, 91 MB at 1,900,000 vectors,
  S3 section 5), loading them in the background after it starts and
  reading them from `index/search.db` for a search that comes first,
  since a first query from a cold page cache read every code from disk
  (Design, "Scale"; loading in the background was not run, S3 section
  8); it re-reads newer blocks when `data_version` on `index/search.db`
  changes.
- **Scoring.** The float32 query is scored against each candidate's
  dequantized int8 row (REQ-SRC-156), computed as
  `sum_d (q_d * step_d) * code_d`, which keeps the ranking of the
  dequantized row. In S4, granite-97m's int8 rows scored so kept 0.97 to
  0.98 of the exact top 10 with no nDCG@10 loss it could measure, while
  an integer dot product of int8 query and row codes kept 0.20 to 0.37 of
  it and lost 42% to 57% of nDCG@10 over both models (S4 sections 1, 4
  and 5). The int8 ranges are each dimension's minimum and maximum over
  a calibration set of at least 1,000 synthetic texts, fixed per model at
  build time, kept in the model manifest and part of the generation key,
  so an incremental ingest never requantizes a stored row; values
  outside are clamped (REQ-SRC-324; S4 clamped 0.16% of the 97m corpus
  values).
- **Queries.** Both granite models are cased, and neither forgave typos
  or capitals in S4: about one word in three misspelt kept 25% to 39% of
  the clean query's float32 top 10, upper case 16% to 25%, lower case 77%
  to 87% (S4 section 6). So the semantic leg lower-cases an all-capitals
  query before it embeds it, part of the input rule and so of the
  generation key (REQ-SRC-321), and embeds a query that T2 corrected as
  corrected (REQ-SRC-322); S4 did not run either as a rule (S4 section
  8). S4 also suggests embedding the query as typed as well and fusing
  both lists, which the fusion design of D7141-148 can take up.
- **Reproducibility.** One input per inference gave identical float32
  vectors, int8 codes and binary codes in spike S5's 90 runs, on every
  platform, runtime and thread count S5 ran (Design, "Indexing"). S1's 83
  runs per model, each one padded batch of the same six texts at one
  thread, had identical SHA-256s too, so a fixed batch repeats as well; a
  text embedded in a batch with others gets another vector (S4 section 2,
  S5 section 1). Each vector names the runtime and thread count that made
  it (REQ-SRC-066). Nothing more is claimed ("Security and privacy",
  "Claims").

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

The pipeline, in the search process and in `search` alike:

```text
keyword leg  -> collapse/dedup -+
                                +-> groups -> strategy -> re-rank -> window
semantic leg -> collapse/dedup -+   (T0       (method ID, (identity  (offset,
                                    first)    pure, per   in v0.1)   limit)
                                              group)                    |
  +---------------------------------------------------------------------+
  v
result model (typed, versioned, no score)
  +-> app: presentation component (RFC-0011)
  +-> CLI: plain lines, --json
```

Each leg collapses identical record hashes per session (`search-collapse-v1`,
REQ-SRC-012, 144, 145) and deduplicates to at most one entry per canonical
record (highest matching tier T0 > T1 > T2' or T2 in the keyword leg) before
assigning leg places from 1, applying REQ-SRC-157's 200-record cap and
handing lists to grouping and fusion (REQ-SRC-327). Each stage is a seam
v0.2 can replace alone (D7141-148; research 7141-78 section 7). The legs
hand fusion their higher-is-better scores (negating FTS5 `bm25()`) as well
as their places (REQ-SRC-327), because the score fusions v0.2 will try, a
convex combination of normalized scores and distribution-based
normalization, need them (research 7141-78 section 3.2); the scores never
leave the query's memory. A leg's place counts its whole collapsed list;
`search-fusion-rrf-v1` counts each record's rank among its group's records,
as REQ-SRC-030 always has (REQ-SRC-332). The exact-first groups sit outside
every strategy (REQ-SRC-330, 331), and each strategy runs per group with
access to the whole collapsed leg lists for global normalization, so a
strategy can change the order inside a group, never the evidence rule
(D7141-038); the re-ranking stage obeys the same rule (REQ-SRC-336). A
strategy's parameters belong to its method ID (REQ-SRC-332, 333), so a
result list, a screenshot or a `--json` line names exactly how it was
ordered. The `newest-first` order, filters alone and REQ-SRC-083's
`most-recently-added` matches are not relevance orders and use no strategy
(REQ-SRC-328).

The result model is the one contract between search and everything that
shows results: the app's results view (RFC-0011 REQ-UI-240), the CLI's
plain lines and `--json` (REQ-SRC-340, 341), and in v0.2 the MCP server
(D7141-118). Fusion runs over full collapsed lists in memory, while
snippets and REQ-SRC-338 result entries materialize only for the requested
window (`offset`, `limit`: app page size, CLI `--limit` of REQ-SRC-090, or
top 100 for REQ-SRC-347), alongside `totalResults` for REQ-SRC-018, keeping
50 GB queries within RFC-0001 REQ-UI-032 and REQ-SEC-466. Its statements
are typed values, so the app and the CLI each take their words from their
own string tables (RFC-0011 REQ-UI-211). Per-leg places and evidence are
places and matches, not scores (REQ-SRC-031), and they are what a v0.2 "why
this result" view reads (research 7141-78 section 4.4).

The relevance harness compares strategies offline, never from use, running
the legs once per query and every strategy over the same lists in memory,
so that only the strategy differs and no score leaves the process
(REQ-SRC-345): the product has no telemetry (D7141-024), and interleaving
needs clicks (research 7141-78 section 4.3). Its relevance set starts from
spike S4's labelled synthetic queries ([7141-67 S4][s4]) and grows by the
categories of REQ-SRC-344, with `grade >= 1` counted as relevant. Recall at
a depth is reported beside nDCG, since a miss is never absence
(REQ-SRC-151; D7141-038).

The paired randomization test follows Smucker, Allan and Carterette (CIKM
2007; research 7141-78 section 5). Both the TypeScript harness and the
standard-library Python oracle iterate queries with at least one relevant
record in ascending query-ID order and draw sign assignments from
SplitMix64 (`state = (state + 0x9e3779b97f4a7c15) mod 2^64`; `z = state`;
`z = ((z ^ (z >> 30)) * 0xbf58476d1ce4e5b9) mod 2^64`;
`z = ((z ^ (z >> 27)) * 0x94d049bb133111eb) mod 2^64`;
`out = z ^ (z >> 31)`), one 64-bit output per query per trial with LSB 0
mapping to `+1` and LSB 1 mapping to `-1`, initialized from a fixed 64-bit
seed that the harness records. Over 10,000 trials, the two-sided p-value is
`count / 10000`, where `count` is the number of trials whose absolute mean
nDCG@10 difference is at least the observed absolute mean difference, so
both implementations agree within 1e-9 (REQ-SRC-349; D7141-058).

### Show in context

Snippets are built in TypeScript from record bytes, since `snippet()`
returns NULL on a contentless table (research 7141-61 section 8); matches
are marked as an overlay that changes no rendered text. Context reads
neighbouring records by `seq` with no index; More Like This finds records
near in meaning; T1 and T2 find words near in form and spelling. A grown
session's versions share most lines (RFC-0002 REQ-DED-002), so each
record hash appears once per session (REQ-SRC-012).

### Indexing

Keyword indexing is part of each ingest and reparse transaction
(REQ-SRC-286), so a committed record is at once found by T0, paused or
not (REQ-SRC-287; "Keyword index maintenance"). On waking (REQ-SRC-045)
the index process checks the binding (REQ-SRC-051, 211 to 215), merges the
vocabulary when `record_fts` changed, and, unless paused, embeds batches
above the mark (REQ-SRC-044), skipping records not in a newest parse and
texts already held, whatever `search.semantic` says: the setting gates
only queries (REQ-SRC-021, 158, 159; D7141-123). Indexing progress
(REQ-SRC-048) is the index's state, not a search's semantic coverage, so
it shows with the setting off too. The first time the mark reaches the
largest record ID seen at a wake, the generation becomes `ready`.

Record IDs rise with each commit: one process writes at a time (RFC-0002
REQ-STO-020), and SQLite gives a new row a larger ID than any in the
table. On `main` the column is `id` with no stated rule, which holds while
nothing is deleted (v0.1); SQLite may reuse the largest ID once deleted,
so RFC-0002 is asked to declare `record.id`
`INTEGER PRIMARY KEY AUTOINCREMENT` and that no migration changes it. A
reparse's records get new IDs, but texts already embedded cost nothing
(REQ-SRC-025, 210); a grown copy of a session likewise embeds only its
new lines.

**One input per inference.** Spike S5 embedded synthetic texts alone and
in batches with each model on 7 runner images and the M5 Max, at 1, 2 and
4 runtime threads under Node 26.13.1, and at 1 and 4 in Electron 45.6.2's
utility process on 3 of those 8 machines (run 48389253582). One text per
inference gave identical float32 vectors, int8 codes and binary codes in
all 90 runs, 36,000 vectors (47,520 with the batched layouts, which each
run also reproduced bit for bit); the same text in a batch of 8, or beside
a text of 510 to 512 tokens, never matched its vector alone (0 of 96 per
granite model; cosine 0.916 to 0.984 for granite-97m; 4.7% to 12.8% of
binary bits flipped over both granite models) ([S5][s5] sections 1, 3 and
4). Both granite int8 files contain the operator name
`DynamicQuantizeLinear` 48 times (a string count, not a parsed graph), an
operator whose activation scale spans the whole input tensor, here the
batch (the inferred cause, S5 section 5). S4 saw the same: none of 1,830
queries kept its vector when embedded alone instead of in padded batches,
and the exact float32 top 10 of the two embeddings agreed on 34.9%
([S4][s4] section 2). So every inference takes one input (REQ-SRC-320),
and a batch is a commit unit, never an inference's input ("Terms"). One
input costs nothing: on S6's length mix, batch 1 was the fastest batch
size on every machine spike S2 ran but `xcode-27` at four threads, since
batches of 8 and 32 add 9% and 42% padding tokens ([S2][s2] section 4). A
later model may batch inputs only after it passes a batch-invariance test
with production padding (S5 section 7), a change to this RFC. A batch ends
at 32 vectors or 2 s of embedding (REQ-SRC-046): S8's write transactions
of 32 records took at most 71.4 ms per repeat, and its batches of 256 at
one thread on the runner became searchable 66 to 75 s after they started
(inferred, [S8][s8] section 3).

**Index workers.** Every embedding runs at one runtime thread
(REQ-SRC-300), and the index process gets its parallelism from index
workers: worker threads that each embed whole batches, 1 on a machine with
4 or fewer logical CPUs, else the smaller of 4 and a quarter of the
logical CPUs, unless `search.indexWorkers` sets the number (REQ-SRC-301,
325). The number is S2's: on four logical CPUs, four runtime threads took
every core for 1.86 to 1.89 times one thread's rate on the x64 runners
(3.62 to 3.66 times on arm64), and 1.10 times on the 3-vCPU `xcode-27`,
for granite-97m on S6's length mix (S2 section 6), while beside four
threads on `ubuntu-24.04` S8 measured keyword p99 1.4 to 1.7 times and
semantic p99 2.5 to 2.8 times higher than idle (S8 section 1). On four-CPU
arm64 machines, where four threads gained about 3.7 times and the
one-worker rule costs most, whether to run more is open: no query
contention was measured there (S2 sections 6 and 10). S2 and S8 ran
runtime threads within one inference session; index workers, each holding
a model session of its own, were timed for embedding speed only, by
mission 7141-79 on the reference machine, with no queries beside them
(Design, "Scale"; Unresolved question 8). Each thread that embeds yields
a macrotask between inferences (REQ-SRC-326): in S8 a loop awaiting
`onnxruntime-web` inferences kept a 100 ms timer in its own thread from
firing until the loop ended (10.1 to 11.0 s), and a `setImmediate` after
each inference call let it fire after one or two calls (verified on the
runner and the M5 Max; I/O and IPC callbacks inferred to wait alike, S8
section 5.1).

The index process's main thread reads each batch's records in a short read
transaction, hands the batches out in ascending record ID and commits them
in that order (REQ-SRC-302): a batch that finishes before a lower one
waits, and a worker starts its next batch once its previous one has
committed (REQ-SRC-303). So the mark covers a prefix of record IDs with no
gap, a stop loses at most one batch per worker (REQ-SRC-201), and pause
and quit take effect within one batch (REQ-SRC-204, 209), each worker
finishing the batch it holds. A text that two batches in flight both hold
may be embedded twice; it is stored once (REQ-SRC-025). The search process
embeds queries in its own query worker (REQ-SRC-113). The CLI's `index`
embeds one batch at a time on its main thread in every mode (REQ-SRC-304):
under Node's permission model it has no `--allow-worker` grant (RFC-0001
REQ-SEC-021), and one path serves the floor Node and packaged `--cli` mode
alike.

The index process holds `index/search.lock` from its start until it
exits, and `index` from its start to its exit. So while the app's index
process runs, `index` and `index --reindex` exit 4 (REQ-SRC-247) unless
`--wait` outlasts it, and the app's Reindex serves instead;
`index --pause`, `--resume` and `--rebuild-keyword-index` take no
`index/search.lock` and work while the app indexes. While `index` holds
the lock, the index process tries again every 10 s and the app says that
another viewsesh process is indexing (REQ-SRC-318, 319).

**Pause, Resume and Reindex** (D7141-126). Pause is the user's choice: it
lasts in `search.indexingPaused` until Resume, in the app or with
`index --resume`, through restarts and every other action (REQ-SRC-208,
265), and the status bar shows it (REQ-SRC-264). It stops embedding only:
ingests still write the keyword index (REQ-SRC-287), and the index
process still merges the vocabulary and, in v0.2, applies deletions, then
exits when idle (REQ-SRC-266 to 268). The app and `index --pause` and
`--resume` all write the setting to `settings.json`; the index process
and `index` read it before each batch, a resume starts embedding within
10 s, and the app's own writes keep a value another process wrote
(REQ-SRC-269 to 271, 277, 278, 281). The main process reads the setting
every 10 s, so a pause or resume another process writes reaches the
status bar, and a resume starts an index process that has exited
(REQ-SRC-203, 264, 270, 317). Reindex builds a new generation of
the build's key from scratch: the index process embeds every text again
(REQ-SRC-273) while the newest `ready` generation keeps answering
(REQ-SRC-047, 062) and stays current, newly ingested records embedded for
it first (REQ-SRC-316). The index process also rebuilds the vocabulary
helpers in one transaction (REQ-SRC-275). When the new generation becomes
`ready`, the old one is retired and its vectors deleted in the background
(REQ-SRC-063, 222). During a first build no `ready` generation answers,
so Reindex there restarts the build (REQ-SRC-062, 274). Reindex serves a
user who doubts the vectors, for example after a disk fault; while
paused, the new generation waits for Resume. Remove Search Index stays
the hard reset: it deletes the files and builds anew (REQ-SRC-171, 172,
315). RFC-0011's command table holds these actions as Pause Indexing,
Resume Indexing, Reindex and Rebuild Keyword Index, in the File menu,
the status bar's indexing control offering Pause Indexing or Resume
Indexing, and Reindex enabled while semantic search is available
(REQ-SRC-027, 168; "Changes other documents need").

### Keyword index maintenance

The keyword index, `record_fts` in `viewsesh.db`, is written in the
transaction of each ingest and reparse (REQ-SRC-286), so nothing pauses it
and it is current at every commit. The FTS5 facts below are from SQLite's
[FTS5 page](https://www.sqlite.org/fts5.html), sections 4.4 and 6, read
2026-12-09.

- **Merges inside writes.** FTS5 keeps the index as b-trees, one more
  per committed transaction, and merges smaller ones "automatically within
  INSERT, UPDATE or DELETE statements" (`automerge`, default 4). Once
  `crisismerge` b-trees (default 16) share a level, it merges them at
  once, and such a write "may take a long time to complete". viewsesh
  keeps both defaults. Such a merge lengthens an ingest; a search reads
  its own snapshot meanwhile (REQ-SRC-112).
- **Keyword-index merge.** An automerge only begins a merge; most of its
  work "is performed as part of subsequent INSERT, UPDATE or DELETE
  operations", so a merge can stay partial once ingests stop, and queries
  then read more b-trees (inferred). After an ingest or reparse, when no
  writing job waits, the core utility process runs FTS5's `merge` command
  with a positive page count N, which "merges b-tree structures together
  until roughly N pages of merged data have been written": one step per
  transaction under the writer lock, until a step does no work (a rise of
  less than 2 in `sqlite3_total_changes()`, as FTS5 documents) or another
  writing job is queued (REQ-SRC-294 to 297). A positive N merges b-trees
  the `usermerge` option makes eligible and merges already begun. Spike
  S8 measured the fragmentation it serves: on its M5 Max library, after
  15,040 inserts and 1,160 deletes in batches of 32 and 256, idle ranked
  and prefix queries took 48% and 63% longer at p50 than on the new
  library, until an `optimize` of 2.84 s restored them ([S8][s8] section
  5.3). No spike has timed a `merge` step (S3 timed the semantic path
  only; S8 ran `optimize`, not `merge`), so N stays a target.
- **`optimize`** "merges all individual b-trees that currently make up
  the full-text index into a single large b-tree" and "can take a long
  time to run", since it reorganizes the entire index. viewsesh runs it
  only at the end of Rebuild Keyword Index, and `merge` with a negative
  page count, its stepwise form, only there as well (REQ-SRC-291, 299).
- **Rebuild Keyword Index.** FTS5's `rebuild` command "is not available
  with contentless tables", and `record_fts` is one (`content=''`,
  `contentless_delete=1`). Its `delete-all` command works "with external
  content and contentless tables (including contentless-delete tables)"
  and "deletes all entries from the full-text index". So Rebuild Keyword
  Index, a writing job under the writer lock, runs `delete-all`,
  re-inserts every record's columns from stored records (REQ-SRC-007, 131)
  and runs `optimize`, in one transaction (REQ-SRC-288 to 291): searches
  read the previous index until the commit, and a crash leaves it whole.
  It repairs an index that FTS5's `integrity-check` rejects; for a
  contentless table that check covers "that the index data structures are
  not corrupt". It costs a WAL about the size of the keyword index until
  the next checkpoint (estimate) and the writer lock for the whole job,
  with ingests queued meanwhile (RFC-0002 REQ-STO-022); no spike has
  measured either yet. The index process then merges the vocabulary at
  its next wake (REQ-SRC-045, 132).
- **Custody.** The keyword index is in no content or custody root
  (RFC-0002, "Manifest"), so a merge or a rebuild changes no root and
  writes no custody entry; a rebuild logs its record count and duration
  to the product log (REQ-SRC-292, 293, 298).
- **The CLI** runs no merge after its own `ingest`; the app merges once it
  sees the commit (REQ-SRC-045, 294). `index --rebuild-keyword-index` runs
  the rebuild as a CLI writing job (REQ-SRC-280).

### Generations

"Does the entire model have to be reproduced?" No. The model is
pretrained, bundled and frozen per release: viewsesh never trains it.

- **Key**: SHA-256 of the canonical JSON of the model files' hashes, the
  tokenizer's hash, quantization and its int8 ranges, dimensions, input
  rule (query case included, REQ-SRC-321) and chunking rule, templates
  and runtime epoch (REQ-SRC-061).
- **Runtime versions.** A bump of `onnxruntime-web` or the tokenizer
  (D7141-094) keeps the key unless REQ-SRC-224's drift test fails and the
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
- **Retirement** (REQ-SRC-063, 222) uses the delete and compact paths
  v0.2 deletion uses (REQ-SRC-071).
- **Reindex** (D7141-126) starts a generation of the build's key
  (REQ-SRC-061, 272), so two generations can share a key, the older
  `ready` one answering until the new one is ready; `key_hash` carries no
  `UNIQUE` for that reason. A building generation of the same key is
  retired at once (REQ-SRC-274).

### Deletion in v0.2

v0.1 deletes no stored content (RFC-0002 REQ-STO-016, D7141-013); v0.2
does (D7141-114). Its custody design (what is deleted, who asked, what the
custody log and content roots then say) is a v0.2 change to RFC-0002,
named here, not specified. It must give the index an ordered log of
deleted record IDs (REQ-SRC-228), and turn `secure_delete` on for
`viewsesh.db` or vacuum it, since SQLite otherwise keeps a deleted row's
bytes in free pages.

The index side is ready in v0.1: `record_fts` is contentless with
`contentless_delete=1` and `fts5vocab` follows deletes (research 7141-61
section 8), and the search index deletes by index lookup, compacts in
the background, overwrites freed bytes and skips absent records, with
delete and compact already run in v0.1 (REQ-SRC-050, 070, 071, 074, 225
to 227). In a contentless-delete table such as `record_fts`, a deleted
row's entries stay in their b-tree beside a "tombstone" marker until a
merge discards both, and FTS5's `secure-delete` option "may not be set
on contentless-delete tables" (SQLite's FTS5 page, sections 6.5 and 6.13,
read 2026-12-09); so v0.2 deletion also needs a merge that reaches those
b-trees, designed with RFC-0002's change.

Remove Search Index deletes the files after the main process stops the
index process and the search process's use of them, since Windows cannot
delete a file another process holds open (REQ-SRC-315).

### Changes during an index run

The commander assumed an ingest or deletion mid-run would "stop the
current index run and restart it". The design continues the run instead,
since each batch stands on its own:

- a batch reads its records in a short read transaction of its own, so
  it sees every commit made before it (REQ-SRC-199);
- record IDs rise with each commit ("Indexing"), so a newly ingested
  record sits above every batch already handed out;
- a batch commits its vectors, map rows and mark in one transaction, in
  record-ID order (REQ-SRC-201, 302);
- a result is a searchable record at the search's snapshot, whatever
  rows the search index holds (REQ-SRC-050).

A restart would discard the batches in flight and load the model again
(medians of 507 to 2,404 ms per load, spike S1) for no gain. "Within one
batch" below means within the time a batch takes (2 s, target,
REQ-SRC-046).

| Event during a run | The run | Takes effect |
|--------------------|---------|--------------|
| An ingest or reparse commits | continues: the new records join later batches of this run (REQ-SRC-305), or the next run if this one has ended (REQ-SRC-045); the vocabulary helpers merge before the next batch (REQ-SRC-306); a reparse's superseded records already in a batch get vectors no search returns (REQ-SRC-050) | the next batch |
| Sessions are deleted (v0.2) | continues: deletions above the deletion mark apply between batches (REQ-SRC-307), and a batch commit stores nothing for a record deleted after the batch read it (REQ-SRC-308); until then REQ-SRC-050 keeps it out of results | the next batch |
| A migration commits | the index process exits after its current batch and the main process starts it again, as an expected exit; it continues from its mark (REQ-SRC-309 to 311) | within one batch |
| A hand-over runs | continues: a hand-over adds a custody entry and changes no record | at once |
| A location change starts, or another library opens | stops; new index and search processes start on the library that opens (REQ-SRC-120, 195, 312) | within one batch |
| The binding changes (another `viewsesh.db` in place) | continues after re-mapping: the vectors of the build's key stay, and the text map, marks and helpers are rebuilt before the next batch (REQ-SRC-212 to 215, 313, 314) | the next batch |
| Pause | embedding stops; the helpers and v0.2 deletions stay current (REQ-SRC-204, 209, 266, 267) | within one batch |
| Resume | embedding starts again from the mark (REQ-SRC-203, 270) | within 10 s |
| `search.indexWorkers` changes | index worker count adjusts up or down without restarting the app (REQ-SRC-325; RFC-0011 REQ-UI-225); excess workers stop after committing their current batch | within one batch |
| Reindex | continues for the new generation; the one it built is retired (REQ-SRC-274, 276); records ingested meanwhile are embedded for the answering generation first (REQ-SRC-316) | the next batch |
| Remove Search Index | stops; the files are deleted and a new index builds (REQ-SRC-171, 172, 315) | within one batch |
| A model change | the release that changes the model starts a new generation at the restart that installs it (REQ-SRC-061, 064) | at that restart |

So a library change, a migration, Remove Search Index and the restart
that installs a model change stop the run, and the next run starts from
what the search index then holds; a binding change and a Reindex redirect
the running process; an ingest, a reparse or a deletion adds work to the
run in progress.

### Scale

The reference machine is the commander's Mac, an Apple M5 Max with 128 GB
(D7141-149; "Terms"). Mission 7141-79 timed the query path and embedding
there ([research 7141-79][m79]); its figures below are labelled
"measured on the reference machine" and share its conditions: Node
26.13.1, `onnxruntime-web` 1.31.1 and SQLite 3.54.1, a warm page cache (a
cold one not measured), synthetic data, each timed cell started at a
one-minute load average of at most 4.0, and the median of 3 repeats
unless a figure says otherwise; arithmetic on them is labelled estimate.
Runner figures are data, not targets; the other figures are the spikes'
measurements and estimates from them.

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
map rows; estimate). Spike S3's store, a packed binary code and an int8
row per vector with no keys or map rows, took 459 bytes per vector on
disk and the codes 48 bytes per vector in memory (measured, [S3][s3]
section 1), about 16 to 18 MB per GB of transcript at S6's vector
density (estimate). The keyword index takes S6's 262 to 294 MB for the
corpus's message and tool text (S6 section 6), plus harness text, 28.2%
of line bytes, at S6's 0.43 to 0.44 index bytes per text byte: the
`harness` column about doubles it (Unresolved questions).

**Query time.** Mission 7141-79 timed the semantic path: a 6- to 32-token
query embedded at one thread, a binary scan and int8 rescoring of k =
1,000 candidates, REQ-SRC-155's k at every size below, over spike S3's
random-vector stores. Each cell ran three processes of 14 warm queries;
the table gives the median over them of each process's p50 / p95, in ms
(measured on the reference machine):

| Content | Vectors | One thread, codes read per query | One thread, codes in memory | Four workers, codes read per query | Four workers, codes in memory |
|---------|--------:|---------------------------------:|----------------------------:|-----------------------------------:|------------------------------:|
| the corpus (2.16 GB) | 84,000 | 24.0 / 44.6 | 23.1 / 44.9 | 22.7 / 41.3 | 22.4 / 40.6 |
| 10 GB | 370,000 | 33.4 / 49.0 | 28.1 / 47.5 | 27.2 / 46.4 | 24.1 / 45.7 |
| 50 GB | 1,900,000 | 72.4 / 109 | 52.5 / 73.9 | 40.8 / 60.4 | 34.5 / 51.7 |
| 128 to 143 GB | 5,000,000 | 161 / 181 | 106 / 125 | 70.1 / 96.5 | 46.9 / 69.0 |

The worst p95 at any size is 181 ms. At 5,000,000 vectors on one thread
reading codes, the query's embedding took 21.0 / 40.4 ms, the scan 129 /
144 and rescoring 4.36 / 13.9; query embedding took 10.8 ms at p50 for 6
to 8 tokens, 19.8 for 12 to 16 and 36.7 for 24 to 32. At k = 400 the
totals are 0.6 to 7 ms below k = 1,000 at p50 at every size (5,000,000
vectors: 154 / 179 on one thread reading codes, 44.9 / 64.1 with four
workers and codes in memory). S4's uncapped depth, max(400, 400 × (N /
20,000)^(2/3)) with no cap, 15,874 at 5,000,000 vectors, cost 206 / 233 ms
on one thread reading codes and 104 / 121 with four workers and codes in
memory (all measured on the reference machine). REQ-SRC-155 keeps the cap
of 1,000 for v0.1, which answers RFI ddbc-3-1 of mission 7141-79 from
these figures.

The query worker reads codes per query only until their background load
ends (Design, "Semantic leg"), so one thread reading codes is the slowest
path the design runs: 109 ms at p95 at 1,900,000 vectors (96 to 122 ms
over the three processes). REQ-SRC-082's 150 ms, about 1.4 times that,
leaves room for the index process embedding beside the queries. Mission
7141-79 did not run that; in spike S8 on the M5 Max, the index process, a
separate process at priority 19, left semantic latency at its idle level
([S8][s8] section 1).

Spike S3 timed the same path at k = 400 on two `ubuntu-24.04` runner VMs,
run 48404154915 (S3 sections 1 and 2); like every runner figure here,
these are data, not targets (D7141-149). Warm p95 over both VMs:

| Content | Vectors | One thread, codes read from `node:sqlite` per query | Four worker threads, codes in memory |
|---------|--------:|----------------------------------------------------:|-------------------------------------:|
| the corpus (2.16 GB) | 84,000 | 78 to 82 ms | 84 to 89 ms |
| 10 GB | 370,000 | 108 to 113 ms | 95 to 97 ms |
| 50 GB | 1,900,000 | 179 to 210 ms | 126 to 166 ms |
| 128 to 143 GB | 5,000,000 | 331 to 383 ms | 187 to 208 ms |
| 308 to 343 GB | 12,000,000 | 699 to 764 ms | 312 to 329 ms |

The slowest warm query took 852 ms (12,000,000 vectors, one thread, k of
1,000), within RFC-0002 REQ-SEC-096's 2 s. At REQ-SRC-155's k of 1,000,
run 48404154915's VMs took 237 to 243 ms at p95 at 1,900,000 vectors on
the one-thread path (measured), and two earlier runs on other VMs about
244 to 262 ms at k = 400 (inferred by S3's evidence review; S3 section 3).
That path crosses 500 ms at p95 at about 4.9 to 8.2 million vectors, about
125 to 233 GB of transcript, depending on the runner VM (7.2 and 8.2
million by a fit to run 48404154915's VMs; about 4.9 and 5.0 million
inferred for the earlier runs' VMs; S3 section 5). From a cold page cache,
which 7141-79 did not measure, the runners' first one-thread query read
every code from disk: 1.09 to 1.41 s at 5,000,000 vectors and 2.37 to 3.24
s at 12,000,000 (measured), which loading the codes in the background
avoids (inferred; Design, "Semantic leg"). Neither S3 nor 7141-79 timed
these legs with painting, IPC or Electron's utility process, which share
RFC-0001 REQ-UI-032's 500 ms (S3 section 8); 7141-79 painted a first page
of 50 results in 4.6 to 16.9 ms in spike 7141-65's rendering harness over
one 100,000-record session, outside the search process (measured on the
reference machine). Every query process of both missions returned the same
top 50 for each query and depth (S3 section 1; 7141-79's 72 processes).

**Approximate index.** Exact scan serves v0.1's tens of GB. Above about
2 million vectors, and by 5 million (about 51 to 143 GB), IVF over the
binary codes in TypeScript replaces it behind REQ-SRC-071's interface,
keeping the stored vectors, its results labelled approximate with the
lists probed: a v0.2 change to this RFC, from S3's sketch (S3 section 6;
no index was built). On the reference machine the exact scan stayed
within 181 ms at p95 at 5,000,000 vectors (above), so that change sets
its takeover point from measurements there (D7141-149).

**Keyword ranking.** Mission 7141-79 timed the first page (`LIMIT 50`) of
spike S8's keyword queries over RFC-0002's `record_fts`, after
`optimize`, on synthetic libraries of S8's records, as many records as
S3's stores have vectors, so their record counts are not those of a real
library of the sizes above. Each cell ran three processes of 15 rounds;
the table gives the median over them of each process's p50 / p95, in ms
(measured on the reference machine):

| Records | Rare token | Common token, ranked | Common token, most recently added first | Prefix, ranked |
|--------:|-----------:|---------------------:|----------------------------------------:|---------------:|
| 84,000 | 0.08 / 0.10 | 26.8 / 29.5 | 0.05 / 0.07 | 41.4 / 44.2 |
| 370,000 | 0.10 / 0.33 | 125 / 129 | 0.07 / 0.08 | 189 / 196 |
| 1,900,000 | 0.11 / 0.36 | 652 / 670 | 0.08 / 0.12 | 971 / 1,000 |
| 5,000,000 | 0.11 / 0.34 | 1,708 / 1,732 | 0.08 / 0.10 | 2,554 / 2,623 |

The common token matched 64,808, 285,458, 1,467,175 and 3,858,723 records,
and the prefix 68,890, 303,271, 1,559,468 and 4,103,741. A ranked query
costs about 0.44 µs and a prefix query about 0.62 µs per matching record
(estimate, 7141-79's linear fit), so library-wide a ranked common token
passes 500 ms near 1.45 million records and a prefix near 1.0 million
(estimate). Research 7141-61 section 8 found the same kind of growth on
synthetic text of 80,000 documents: ranking a word found in nearly every
record costs about 370 ms per GB of indexed text (measured, extrapolated),
10 to 11 s over 50 GB with harness text, which is 56 to 59% of content
bytes (estimate). So above a threshold of estimated matches, REQ-SRC-083
and 230 to 232 show the 50 matches most recently added first, which took
at most 0.12 ms at p95 at every size for the common token, and rank in
chunks, each continuation its own step under RFC-0002 REQ-SEC-096's 2 s.

The threshold is 300,000 matches (REQ-SRC-083, 230), so that a ranked
first page stays within RFC-0001 REQ-UI-032's 500 ms on the reference
machine. A prefix query, the costlier kind, ranks 300,000 matches in about
0.62 µs × 300,000 = 186 ms (196 ms measured at p95 for 303,271), and a
ranked token in about 0.44 µs × 300,000 = 132 ms (129 ms at p95 for
285,458). Spike S8's factors on the M5 Max, keyword p99 up to 1.2 times
higher while the index process embeds and prefix queries 63% slower
(ranked 48%) before an `optimize` ([S8][s8] section 1), bring the prefix
to about 196 × 1.2 × 1.63 = 383 ms (estimate), leaving about 117 ms for
the mapper, the other tiers, IPC and painting, which no run timed with
these legs. A `word*` prefix counts as the sum of the document counts of
its terms (REQ-SRC-355), an upper bound on its matches; in every library
above, the prefix matched more records than the common token. Mission
7141-79 timed the most-recently-added order for the common token only, so
a prefix's first page in that order above the threshold is Unresolved
question 9.

**Build time.** Spike S2 timed granite-97m at one input per inference on
S6's length mix, in one process with one or four runtime threads (run
48388602661 and three M5 Max repeats; [S2][s2] sections 2 and 3).
Vectors per second:

| Machine | 1 thread | 4 threads |
|---------|---------:|----------:|
| `ubuntu-24.04` (median of 3 jobs, range) | 4.76 (4.10 to 4.77) | 8.85 (7.65 to 9.04) |
| `windows-2025` (Windows Server 2025) | 3.74 | 7.07 |
| `ubuntu-24.04-arm`, `windows-11-arm` | 1.64, 1.62 | 6.00, 5.87 |
| `xcode-27` (a 3-vCPU M1 VM, standing in for an 8 or 16 GB Mac) | 2.40 | 2.65 |
| M5 Max, 18 cores, the reference machine (median of 3 repeats) | 4.78 | 14.7 |
| M5 Max, mission 7141-79 (measured on the reference machine) | 4.80 (4.80 to 4.83) | 15.2 (15.0 to 15.5) |

From S6's vector counts, a first build of natural-language text on
`ubuntu-24.04` takes, at one / four threads: the corpus 4.4 to 4.9 h / 2.4
to 2.6 h; 10 GB 20 to 23 h / 11 to 12 h; 50 GB 4.3 to 4.7 days / 2.3 to
2.5 days; 300 GB 25 to 28 days / 14 to 15 days; the M5 Max builds 10 GB at
four threads in 6.6 to 7.3 h (estimate, S2 section 5). The runner figures
are data, not targets (D7141-149). The four-thread figures are four
runtime threads in one session, which REQ-SRC-300 does not run: on four
logical CPUs viewsesh runs one index worker (REQ-SRC-301), so the
one-thread column is its build time there. On the reference machine, where
REQ-SRC-301 gives four, mission 7141-79 timed four index workers of one
runtime thread each at 15.9 vectors per second (15.5 to 16.5) and eight at
29.0 (27.9 to 30.0, under other missions' load), and four runtime threads
in one session at 15.6 in a second cell (batch 1, S6's length mix;
measured on the reference machine). At that 15.6, a first build takes 6.2
to 6.9 h for 10 GB, 31 to 35 h for 50 GB and 7.8 to 8.6 days for 300 GB
(estimate, from S6's vector counts). Four index workers held 3.2 GB
resident after loading, their peak not recorded (measured on the reference
machine; Unresolved question 8). Embedding tool output and tool-call
arguments too would make each build about 10 to 11.2 times longer
(estimate, from bytes), which REQ-SRC-023 avoids. Searches answer
throughout (REQ-SRC-047, 205, 206), and a first build runs whatever
`search.semantic` says (REQ-SRC-158).

**The model stays.** granite-embedding-small-english-r2 is no faster
(within 5%, 11% slower on `xcode-27` at four threads), needs about 6% more
vectors, and has a file about half the size (52.5 against 97.9 MB) and
about 40% less memory at one input per inference (0.58 against 0.98 GiB
peak on the M5 Max; S2 sections 1, 5 and 7); of the two, only granite-97m
found relevant texts from S4's German and Japanese queries ([S4][s4]
sections 1 and 7). So granite-97m stays the model, with no fallback
shipped (D7141-109). No operating system is the slow one: per thread,
Linux x64 matches the M5 Max (4.76 against 4.78 vectors per second),
Windows x64 is about a fifth slower (3.74), and the arm64 runners of both
run at about a third of its rate (1.6), so at REQ-SRC-301's one index
worker the four-CPU arm64 runners build 10 GB in 59 to 66 h (estimate;
runner data, not targets, D7141-149). Granite at hundreds of GB is slow on
every CPU, so a macOS-only accelerator (spike S7) does not arise for v0.1
(S2 sections 1, 5 and 7, inferred). Whether a faster model builds a first
index is Unresolved question 7.

### Model supply

- **Manifest.** `packages/core/src/search/models.json`: per model, the
  Hugging Face repository, the full 40-hex commit, each file's path, size
  and SHA-256 (ONNX weights, external data, `tokenizer.json`,
  configuration, licence), the runtime epoch, the mirror asset names and
  the int8 ranges, computed once per model at build time from a committed
  synthetic calibration set of at least 1,000 texts (REQ-SRC-324). The
  build compiles it in; the npm CLI carries it.
- **Fetch.** `npm run models:fetch` (a `tools/` script) streams each file
  from `https://huggingface.co/<repo>/resolve/<commit>/<path>` or the
  mirror through SHA-256 (REQ-SEC-451, 459 to 461), with no Python and no
  token (research 7141-61 section 5).
- **Mirror.** A Hugging Face commit can vanish (`super_squash_history`),
  so the files are also assets of a project prerelease that RFC-0010's
  feed never reads as latest (D7141-111). An npm CLI user takes the model
  from there or from an installed app (REQ-SRC-251, 252); the CLI
  downloads nothing (D7141-106).
- **Repository.** `onnx-community/granite-embedding-97m-multilingual-r2-ONNX`,
  a third party's conversion, not IBM's (research 7141-61 section 12);
  spike S6 read its tokenizer at commit
  `536a9f241cb3f02a9c5995a1e708c784bd274859`. The pin is a commit at least
  30 days old (RFC-0004 REQ-SEC-166, by inference; Unresolved question 2).
- **Licence.** Apache-2.0, shipped in the third-party notices and shown in
  About (REQ-SRC-028).

### CLI

`viewsesh search` and `viewsesh index` work as "Processes" shows; `index`
indexes where the app is not running, for example (REQ-SRC-093, 095, 246
to 250, 258 to 260). Under Node's permission model both need read grants
for the model directory and `settings.json` (REQ-SRC-092, 281) and run
`onnxruntime-web` with one thread, which starts no worker (research
7141-61 section 3), so `search` embeds its query after its keyword leg.

`index --pause`, `--resume`, `--reindex` and `--rebuild-keyword-index`
give the CLI the app's actions (REQ-SRC-238, 277 to 285). They are flags
of `index`, so RFC-0001's command list keeps its `search` and `index`
entries as "Changes other documents need" gives them. `--pause` and
`--resume` write `settings.json`, which takes a write grant under Node's
permission model (the RFC-0001 REQ-SEC-021 item there).

`search` loads the model on every run. Spike S1 measured median
granite-97m loads of 507 to 563 ms on the M5 Max and 1,280 to 2,404 ms on
the 3- and 4-CPU runners (S1 section 3), most of a 2 s bound. Spike S3
measured median loads of 1.17 to 1.42 s on its final run's
`ubuntu-24.04` VMs and up to 1.76 s on an earlier run's, and process
start to the first results, one thread, of 1.39 to 1.44 s at 84,000
vectors and 1.96 to 2.07 s at 1,900,000 ([S3][s3] section 1): there a
search that loads the model reaches 2 s at about 50 GB. On the reference
machine, mission 7141-79 measured a median load of 528 ms (496 to 622 ms
over 48 processes), process start to ready in 557 to 632 ms, and ready
plus the first query in 601 to 630 ms up to 370,000 vectors, 657 to 660
ms at 1,900,000 and 670 to 761 ms at 5,000,000 (measured on the
reference machine; [research 7141-79][m79] section 7). The app loads the
model at start (REQ-SRC-116), and REQ-SRC-235's 10 s is a generous cap.
RFC-0002 REQ-SEC-096's 2 s bound counts the search's own steps and starts
a semantic leg's share when a model load ends: loading the model is setup
before the semantic leg starts, bounded and reported on its own
(REQ-SRC-117, 235 to 237).

### Spikes

Spikes S1 to S6 are research 7141-61 section 14's, run by mission
7141-67, which added S8 and the scale projection. D7141-108 puts semantic
search in v0.1 whatever they find; each outcome sets a target or picks an
option this design allows, and one that would change a requirement's text
goes through RFC-0000. v1.17 applies S2 to S5, S8, the scale projection
and mission 7141-79's run on the reference machine (D7141-149, 150).

| Spike | Sets |
|-------|------|
| S1 runtime (passed; [research 7141-67 S1][s1]) | the design runs on every target S1 ran, under `node --permission` on Node 24 and 26 and in Electron's utility process, with bit-identical embeddings at one thread; its conditions: Electron's macOS JIT entitlement (RFC-0008 change; REQ-SRC-118, 173, 174), no permission model in the app's utility processes and none for network connects on Node 24 ("Security and privacy"), the 14.8 MB `.wasm`, and a yellow flag in `onnxruntime-web`'s record; REQ-SRC-027, 168 and 169 stay the fallback |
| S2 throughput and memory (done, v1.17; [research 7141-67 S2][s2]) | one input per inference costs nothing on S6's length mix, except on `xcode-27` at four threads (REQ-SRC-320); the number of index workers (REQ-SRC-301), from runtime-thread scaling; build times as data (Design, "Scale"); granite-97m stays, no fallback (D7141-109); its peak memory at one input per inference, 0.98 to 0.99 GiB on the M5 Max, under REQ-SEC-466's 1 GiB target with little room, while S8's embedding process on the runner, in inference groups of 8 texts, reached 1,079 MB, above it, so none is left for a second index worker (Unresolved question 8); the batch size is S8's |
| S3 query path and scale (done, v1.17; [research 7141-67 S3][s3]) | the semantic path REQ-SRC-082 bounds, whose value mission 7141-79's run sets; REQ-SRC-235's cap, kept; the code blocks loaded in the background (Design, "Semantic leg"); sizes and query times (Design, "Scale"). It timed the semantic path only: REQ-SRC-032's target, how far back REQ-SRC-104's first step reads, REQ-SRC-294's page count and Rebuild Keyword Index's time and WAL growth stay open |
| S4 retrieval quality (done, v1.17; [research 7141-67 S4][s4]) | one input per inference, with S2 and S5 (REQ-SRC-320); the candidate count (REQ-SRC-155), int8 scoring and ranges (REQ-SRC-156, 324), the approximate label (REQ-SRC-323); lower-cased all-capitals queries (REQ-SRC-321) and T2's correction in the semantic query (REQ-SRC-322), inferred from its measurements, not run as rules; no floor and no window overlap tested |
| S5 bit-identity across platforms, threads and batches (done, v1.17; [research 7141-67 S5][s5]) | one input per inference (REQ-SRC-320); identity at 1, 2 and 4 threads under Node 26.13.1 and at 1 and 4 in Electron's utility process (3 of 8 machines), so REQ-SRC-065 embeds at one thread and at the largest count viewsesh uses, under each runtime; REQ-SRC-224's tolerance stays a target, since S5 ran one runtime version |
| S8 queries while embedding (done, v1.17; [research 7141-67 S8][s8]) | the index process's own priority (REQ-SRC-197), batches of at most 32 vectors (REQ-SRC-046), a yield between inferences (REQ-SRC-326), the keyword-index merge's need (Design, "Keyword index maintenance"), and RFC-0002's BigInt reads |
| S6 text shares and vocabulary (done, v1.3; [research 7141-67 S6][s6]) | chunking, input, sizing |
| Scale projection (7141-67's added run, in S3) | the approximate index's takeover point: above about 2 million vectors and by 5 million, in v0.2 (Design, "Scale") |
| Reference-machine run (mission 7141-79, [research 7141-79][m79]) | REQ-SRC-082's 150 ms and REQ-SRC-083 and 230's 300,000 matches, set on the commander's Mac (D7141-149); REQ-SRC-355, a prefix's estimate; the query, keyword and build times and the cap of REQ-SRC-155 kept (Design, "Scale"); blink-8M's speed and quality (Unresolved question 7, D7141-150); a prefix's first page in most-recently-added order left open (Unresolved question 9) |

The commander's rulings on RFIs 44f6-1 and 44f6-2 (yes to both) are
carried by REQ-SRC-118, 173 and 174, the embed smoke on the signed and
notarized macOS artifact on RFC-0008's macOS smoke runner, `xcode-27`,
and by REQ-SEC-464's test row, which runs the CLI under the Node 24
floor.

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
- Embedding, index maintenance and the model load only while
  `search.semantic` is on (v1.0 to v1.9): rejected (D7141-123); the
  setting gates queries only, so turning it on never waits for a build.
- A local HTTP search API: rejected; a listening socket goes against
  D7141-024 and 061, and other local processes and web pages could query
  the library.
- An MCP server over stdio (`viewsesh mcp`) for agents: scheduled for its
  own v0.2 RFC (D7141-118); v0.1's programmatic interface is the CLI's
  `search --json` (REQ-SRC-240).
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
- A new generation for every runtime bump: rejected; REQ-SRC-065 and 224
  test drift instead.
- Restarting an index run at each ingest or deletion (the commander's
  first assumption): rejected; the run continues within one batch
  (Design, "Changes during an index run").
- Several runtime threads in one embedding: not chosen for v0.1; S5 found
  1, 2 and 4 threads bit-identical, so whether index workers or runtime
  threads parallelize indexing is Unresolved question 8 (Design,
  "Indexing").
- Several inputs in one inference: rejected; a granite int8 vector then
  depends on its batch-mates, and on S6's length mix batching was slower
  (spikes S2, S4, S5; Design, "Indexing").
- An integer dot product of int8 codes: rejected; it lost 42% to 57% of
  nDCG@10 in spike S4 (Design, "Semantic leg").
- A Pause that resets at restart (v1.10's suggestion for RFI 7141-114):
  rejected; Pause lasts until Resume (D7141-126).
- FTS5 `optimize` after each ingest: rejected; it reorganizes the whole
  keyword index (Design, "Keyword index maintenance").
- RFC-0001's raw FTS5 "advanced syntax": dropped; input could change the
  query (RFC-0004 T9).
- macOS-only semantic search: not needed; the WebAssembly path runs on
  every platform (spike S1; research 7141-61 section 10).

## Security and privacy

- **Hostile text** is tokenized and embedded, never followed (P10,
  D7141-029), within the bounds of REQ-SEC-454, 465 and 466 (RFC-0004
  T5); snippets render as text with every marker (REQ-SRC-142; T1, T8);
  queries reach FTS5 only as bound literals (REQ-SEC-457; T9). A record
  crafted to rank high, by keyword stuffing or text tuned to sit near many
  query vectors, can push others down a list; every keyword match stays
  listed, while the semantic leg keeps at most 200 (residual risk, T9).
- **Supply chain.** Model files are pinned, fetched only from Hugging Face
  or the mirror and checked at every load (REQ-SEC-450, 451, 458 to 461;
  T13); pinning stops a changed file, not one bad when pinned, and the
  ONNX conversion is a third party's (research 7141-61 section 12).
- **Network and confinement.** None (REQ-SEC-452, 453, 462 to 464; T3).
  The app's search and index processes are not confined by Node's
  permission model, which Electron's utility process accepts but does not
  enforce (S1); their confinement is RFC-0001 REQ-SEC-009 and 032,
  REQ-SEC-452 and 462 to 464 and the OS-level network test, which also
  covers the CLI on the Node 24 floor, whose `--permission` does not block
  network connects (S1).
- **Entitlements.** This RFC adds none. Under the macOS hardened runtime,
  V8 needs `com.apple.security.cs.allow-jit` in every process that runs
  Node, search or not, as `@electron/osx-sign`'s defaults grant (S1
  section 4): an Electron need, which RFC-0008's signing step owns, with
  its residual risk in RFC-0004 T2 ("Changes other documents need").
  REQ-SRC-118 and 173 check that the signed, notarized app embeds.
- **Stored data.** Vectors are derived from record text and may reveal
  some of it (not measured); they sit unencrypted in the library like
  everything else, whether or not `search.semantic` is on (D7141-028,
  REQ-SRC-158), owner-only on macOS and Linux and under the folder's
  inherited ACL on Windows (RFC-0002 REQ-SEC-061, 094). `index/` is
  excluded from backups and OS indexers, and the library is marked for
  indexers to skip (D7141-133; RFC-0013 REQ-SEC-518 to 523); on macOS no
  marker keeps Spotlight out, so it may index the library's file names
  and sizes, though it extracts no text (D7141-146; RFC-0004 T25). No
  query is logged or kept (REQ-SEC-456, 472; T12); logs are capped, with
  30-day retention (D7141-129).
- **A tampered index** is refused (REQ-SEC-455, 467 to 471; T6); it is in
  no root, hand-over, export or verification (REQ-SRC-041), so altering it
  can mislead a search but not what `verify` attests.
- **Claims.** A semantic miss is never absence, and nothing claims search
  finds everything relevant (REQ-SRC-017, 022, 150, 151; D7141-038).

## Test plan

Fixtures are synthetic (D7141-010); spike S6's counts shape the
generated libraries. Pull requests wait only on the fast Linux checks; the
macOS and Windows rows run after a merge or nightly (D7141-095).

| Layer | Proves |
|-------|--------|
| Property over generated libraries and queries: T0 results equal an oracle that tokenizes with the same tokenizer; only searchable records are returned | REQ-SRC-001, 050 |
| Property over 20,000 generated hostile inputs (quotes, `-`, `OR`, `\|`, `*`, NUL and other C0, FTS5 keywords, column filters, `NEAR`, operators with hostile values): no error, operators as REQ-SRC-002 maps them, a query with no positive term or filter refused and nothing run; a spy shows one bound `MATCH` parameter and filter values bound | REQ-SRC-002, 121 to 125, REQ-SEC-457, 473 |
| Property over generated vocabularies: T1 matches the terms sharing a folded or stemmed key, the 32 with the highest document counts, ties by term; T2 candidates equal a brute-force edit-distance oracle with transpositions, in the stated order; terms under 4 characters or with a digit never suggested | REQ-SRC-003, 004 |
| DOM tests: "Showing results for", "Search instead for" and "Did you mean" in each case; with the setting on, a vocabulary holding `receive` and `recieve` finds records with either for either query, labelled | REQ-SRC-005, 006, 127 to 130 |
| Property over generated records with each search role, base64 runs at 255 and 256 characters, and unparsed lines with invalid UTF-8: each column holds exactly the specified text | REQ-SRC-007, 131 |
| Integration: before the helpers are built a search runs T0 alone and says so; after an ingest the merge adds new terms; after a contentless delete in a test build a term at 0 documents is dropped; completions come from the vocabulary only, no past query and no term with a digit appears | REQ-SRC-008, 009, 073, 132 to 135 |
| Property over generated records and filters: each built-in filter and operator keeps exactly the matching records; `<field>:<value>` matches equal and prefixed values and hashed values by SHA-256; an unknown name is searched as text; the list names its filters and any semantic candidates removed; filters alone list most recently added first, stop at an injected bound saying how far back they read, and Continue takes a further bounded step from there | REQ-SRC-100 to 104, 136 to 140 |
| Property: every catalogued field present in a generated record of each adapter's fixtures is found by a keyword search for its text or by its `<field>:<value>` filter | REQ-SRC-105 |
| DOM tests over fixtures: result fields, labels as `RenderValue`s with method IDs, snippets with REQ-UI-026, 027 and 051 markers and no element built from content, match marks with accessible text | REQ-SRC-010, 011, 126, 141 to 143 |
| Property over generated extends chains: one result per record hash per session, at the version REQ-UI-052 opens, with the right count of other versions | REQ-SRC-012, 144, 145 |
| E2E: opening a result focuses its record in its version with the band matching; Next and Previous Result; Context shows k records before and after in source order for k 1 and 10; More Like This runs without embedding (spy) and labels its results; scope and order, ties by row hash | REQ-SRC-013 to 016, 146 to 149 |
| DOM tests: "no match by" names each method run and the coverage; result counts, methods and coverage arrive as status messages (accessibility-tree probe); every search control by keyboard alone; labels present as text with colours removed; completions as a combobox with a listbox, operated by keys with focus in the field; after ranking in and after More Like This, focus on the first new result, and Back restoring the list and its focus | REQ-SRC-017 to 019, 106, 107, 150 to 154 |
| Integration with an injected deterministic test embedder, and with the real model in the nightly job: candidates, rescoring, floor and the 200 limit as specified, k equal to REQ-SRC-155's formula at 1,000, 20,000, 50,000 and 1,900,000 vectors with ties by text SHA-256 and window, rescoring equal to the float query against the dequantized rows and no integer dot product of codes (spy); with the setting off, no query runs the semantic leg (spy) and no semantic label, More Like This control or coverage shows, while the index process embeds and maintains the index as with it on and the search process keeps its model loaded (spy); a change takes effect at the next query without a restart; with the setting on and with it off, the model loads at process start (spy) | REQ-SRC-020, 021, 116, 155 to 160, 162 |
| Unit with an injected test embedder: an all-capitals query is embedded lower-cased and a mixed-case one as typed (spy); a query that REQ-SRC-005 corrects is embedded as corrected; every semantic result's label says it is approximate; int8 codes use the manifest's ranges with a value outside them clamped, and an ingest after a first build leaves every stored int8 row's bytes unchanged; the build's range step, given the injected embedder's vectors for a calibration set, writes each dimension's minimum and maximum and refuses a set of fewer than 1,000 texts | REQ-SRC-321 to 324 |
| DOM tests: every semantic element carries "semantic (alpha)" | REQ-SRC-022 |
| Property over generated records: only record text is embedded; tool and harness text and base64 never reach the tokenizer (spy); texts of 512 and 513 tokens give 1 and 3 inputs; a 20,000-token text gives 64 windows and "partly embedded"; identical texts in two records are embedded once | REQ-SRC-023 to 025, 163 to 166 |
| Unit: a 500-token query is cut to 128 tokens and the list says so | REQ-SRC-026, 167 |
| Fault injection: a model file with one changed byte, a missing tokenizer, a `.wasm` that fails to instantiate: keyword search works and the reason shows; About and `--version` name model, commit, licence, tokenizer and runtime | REQ-SRC-027, 028, 168 to 170, REQ-SEC-450, 458 |
| E2E: Settings shows the index size; Remove Search Index asks, the `index/search.db` files are gone, deleted only after the index process stopped and the search process closed them (spy), and a new index builds | REQ-SRC-029, 171, 172, 315 |
| Property over generated keyword and semantic lists: order equals a reference implementation of the two groups, ranks counted within each group and the fusion formula, ties by row hash; repeated runs give an identical completed list; no score appears in the DOM, the JSON output or the search index | REQ-SRC-030, 031, 033, 175 |
| Property over generated legs' lists and options: each leg collapses identical record hashes per session and deduplicates to one entry per canonical record (highest tier in keyword leg) before places from 1, cap and fusion, with higher-is-better in-memory scores; every registered strategy runs per group, returns a total order, the same list on repeated calls and in a fresh process, reads no file, database, setting, clock or random source (spy and a sandboxed call), and keeps every T0 record above every other; `search-fusion-rrf-v1` equals the reference implementation of REQ-SRC-030 with ranks from 1 within each group; `newest-first`, filters alone and REQ-SRC-083's `most-recently-added` list call no strategy (spy); the re-ranking stage returns its input and moves no record between groups; a registry test fails when a strategy's output changes under its old method ID (golden lists per ID), replaced strategies stay in the harness registry, and the app and `search` use only the strategy the build names | REQ-SRC-327 to 336, 356 |
| Schema test: every result model the app and `search --json` produce over the fixture library validates against the model's JSON Schema for its version and holds `order` (`relevance`, `newest-first` or `most-recently-added`), `totalResults`, window bounds (`offset`, `limit`), every field (including record row hash, RFC-0001 REQ-UI-020 time fields, and `group` present only for `relevance`) and statement kind of REQ-SRC-337 and 338 that the case calls for (194, 260, 262 included); no field named or holding a BM25, similarity or fusion score, and no IPC request ID in `--json`; a schema change that removes or renames a field fails unless the version rises; a renderer and CLI bundle check finds no import of a leg or search-index module; with a semantic leg delayed by a test hook the first model says the leg is pending, the completed list arrives as a second model with the same IPC request ID, and a stale late model with a mismatched request ID is discarded; with sentinel strings in records and queries, no sentinel from a result model reaches a product log, also when a model fails validation or its send fails | REQ-SRC-337 to 343, REQ-SEC-456, 472 |
| Harness test in the pull request checks with the injected test embedder, and with the bundled model nightly: the legs run once per query (spy) and every strategy receives the same lists; the TypeScript figures (`grade >= 1` relevant) and SplitMix64 p-values equal the Python oracle's within 1e-9 over the relevance set and over generated qrels and runs (ties, empty runs, queries with no relevant record, runs shorter than 100), and a seeded > 1e-9 delta exits non-zero naming strategy, metric and both values; a seeded strategy that lifts a semantic result above a T0 result, and one that varies between runs, exit non-zero printing the offending strategy, query ID and record pair or differing place; each report names strategy, generation, set version, build and seed; a corpus-tier run writes nothing under the repository, exits non-zero without writing when the output path is omitted or resolves (including via symlink) inside the repository, and prints no query text | REQ-SRC-344 to 354 |
| E2E with a semantic leg delayed by a test hook and keyword legs of 100 and 400 ms: results show by the earlier deadline, a status message offers the fused list, and shown rows do not move until it is used | REQ-SRC-032, 176, 177 |
| E2E: search 100 times during the ingest of a generated 1 GB tree, during a reparse, during a migration, during a keyword-index merge and during a Rebuild Keyword Index: every first page within REQ-UI-032's 500 ms on the reference machine, results only from committed sets; a spy shows the search process's own read-only connections, neither `viewsesh.lock` nor `index/search.lock` opened, and no file written outside its own `work/<id>/` under RFC-0013's cache role (its `owner.lock` and SQLite's temporary files), no other process's stale `work/<id>/` deleted (RFC-0013 REQ-PTH-017), its log records relayed to the main process (RFC-0013 REQ-LOG-011), and the core utility process answering no search; the search process starts with the app and its priority reads as normal on each OS | REQ-SRC-110 to 112, 178 to 183 |
| Unit: the semantic leg runs on the worker thread and the keyword leg completes while the worker is blocked; no record-embedding module loads in the search process (bundle check) | REQ-SRC-113, 184 |
| Fault injection: kill the search process mid-search three times within 60 s: the search is reported failed, a new process starts until the limit, then search is unavailable with a message; no custody entry is written and a running ingest continues; kill and fail the query worker: keyword results with the reason, a new worker, at most three in 10 min | REQ-SRC-114, 115, 185 to 191 |
| Schema test: `viewsesh.db` holds no vector or helper table; a hand-over, an export and `verify` read no search-index file (spy); deleting `index/search.db` and restarting rebuilds it with equal results | REQ-SRC-040, 041, 196 |
| Bundle and process checks: the embedding and helper modules load only in the index process and the query worker; the index process sets its priority before the model loads (spy), and its priority, and on Linux that of each thread it starts after, reads as the lowest on each OS; its `viewsesh.db` connection is read-only and never opens `viewsesh.lock`; it writes `index/search.db` only while it holds `index/search.lock` (spy) | REQ-SRC-042, 043, 197 to 200 |
| Kill the index process at injected points in a batch (SIGKILL; Windows `TerminateProcess`), with one and with four index workers: after restart no vector is stored twice, at most one batch per index worker is lost, and the mark equals the last committed batch's | REQ-SRC-044, 201 |
| Integration with an injected clock, with `search.semantic` on and with it off: indexing starts at start, after a reported writing job, and after a commit by a second process seen through `data_version`; the process exits after 60 s idle and starts again on the next report and at Resume; while a CLI `index` holds `index/search.lock`, the index process tries again every 10 s and the app says that another viewsesh process is indexing | REQ-SRC-045, 202, 203, 318, 319 |
| Integration with an injected slow model, with one and with four index workers: batches end at 32 vectors or at the 2 s bound with every worker running, and pause and quit act within one batch; the pause survives a restart | REQ-SRC-046, 204, 208, 209 |
| E2E: with `search.semantic` on, searches during a first build return results with coverage below 100% and never wait, and during a Reindex state the answering generation's coverage; with it on and with it off, progress shows records examined of searchable records as a status message | REQ-SRC-047, 048, 205 to 207 |
| Unit with a test adapter at 1.0.0 and 1.1.0: after a reparse the new parse's records are indexed, unchanged texts reuse their vectors (spy: no embedding), and the 1.0.0 records never appear in results | REQ-SRC-049, 050, 210 |
| Integration: a `viewsesh.db` replaced by an older copy, one from another library, and one whose largest record ID is below the mark: the index process keeps the vectors of matching generations, rebuilds map, marks and helpers, embeds only missing texts (spy) and logs why; `search` meanwhile writes nothing; from the swap until the new binding is recorded, the search process (checked at open and after a `data_version` change) runs T0 and filters alone, returns no semantic result and no word form, and says why | REQ-SRC-051, 119, 192 to 194, 211 to 215, 258 |
| E2E on each OS: change the library location, open a hand-over into a new location, and create a library at another location on first run: the index process stops, the next search runs in a search process opened on the new library, and on Windows the old library's `index/` files are no longer held open | REQ-SRC-120, 195 |
| Fault injection: three index-process crashes within 10 min stop restarts with a message after the stated backoff; search still answers; no custody entry is written | REQ-SRC-052, 216 to 219 |
| CLI test: `ingest` writes keyword rows and opens no model (spy) | REQ-SRC-053, 220 |
| E2E and integration with an injected clock: Settings offers Pause and Resume; while paused the status bar says `Indexing paused` with Resume, also with nothing to index; a pause lasts through a restart, Reindex, Remove Search Index, an update and a change of library, and ends at Resume in the app and at `index --resume`; while paused the helpers follow an ingest, a test deletion log is applied, and the index process exits after 60 s idle; a pause written by a second process stops embedding within one batch, and a resume written by it starts embedding within 10 s, with the index process running and with it exited; the main process reads the setting every 10 s, so the status bar shows a pause or resume another process wrote within 10 s; a settings change the app writes keeps a pause another process wrote meanwhile | REQ-SRC-263 to 271, 317 |
| Integration with an injected test embedder: Reindex asks for confirmation, then starts a generation with the build's key while the old `ready` one answers every search (spy); every text is embedded again (spy: no vector copied); a `building` generation of the same key is retired; the helpers are replaced in one transaction; a running index process embeds for the new generation from its next batch; a session ingested meanwhile is embedded for the answering generation before the next batch of the new one; at `ready` the old generation is retired and its vectors deleted | REQ-SRC-047, 061, 063, 222, 272 to 276, 316 |
| Property over generated libraries: after each ingest and reparse, in the app and the CLI, the keyword index holds every new record's row in the same transaction (a kill before the commit leaves neither); with `search.indexingPaused` on, ingests write the same rows as with it off | REQ-SRC-286, 287 |
| Integration over a generated library: Rebuild Keyword Index asks, runs as a queued writing job under the writer lock, and leaves the keyword index equal, row for row and term for term (`fts5vocab`), to a fresh build; a search during it returns the previous index's results; a kill before the commit leaves the previous index whole and passing FTS5's `integrity-check`; `optimize` is its last statement (spy); no custody entry is written; the product log holds its record count and duration | REQ-SRC-288 to 293 |
| Integration with a statement spy: after an ingest, with no job queued, the keyword-index merge runs `merge` steps with a positive page count, each its own transaction holding the writer lock; it stops at a step that changes fewer than 2 rows, and before its next step when a writing job is queued; it writes no custody entry; `optimize` and a negative `merge` appear only inside Rebuild Keyword Index | REQ-SRC-294 to 299 |
| Unit, and property over random worker delays, with an injected test embedder: every runtime session is created with one thread and every inference gets one input (spy), in the index workers, the query worker and `search`; with an injected logical CPU count, the number of index workers is 1 at 1 to 7 CPUs, 2 at 8, 4 at 16 and 64, and `search.indexWorkers` from 1 to 4 replaces it; a 100 ms timer armed in an index worker and in `index`'s main thread fires before the next inference after it is due; with workers delayed in random order, batches commit in record-ID order, a worker holds at most one uncommitted batch, and the mark never passes an uncommitted batch; `index` embeds on its main thread, under `--permission` and in packaged `--cli` mode | REQ-SRC-300 to 304, 320, 325, 326 |
| Integration with an injected test embedder and generated libraries: during a run, an ingest and a reparse commit; their records are examined in later batches of the same run with no restart (spy: one model load), and the helpers hold their terms before the next batch; with a test deletion log, deletions apply before the next batch and a record deleted after its batch read it has no map row or vector after the commit; a migration that changes `user_version` makes the index process exit after its batch and start again, continuing from its mark, with no unexpected exit counted; a location change stops the index process at its start; a `viewsesh.db` swapped mid-run, from another library or an older copy of the same one, is re-mapped before the next batch | REQ-SRC-305 to 314 |
| Unit over generated generation records: every field of REQ-SRC-060 and 221 present; a key change starts a generation and a runtime version alone does not; queries pick the newest ready generation whose model is bundled and whose runtime epoch equals the build's, else the building one, and in a transition build the previous model's generation answers although its `tokenizer.json` differs; a new ready generation retires the old and deletes its rows | REQ-SRC-060 to 063, 221, 222 |
| Packaging test: a build with a new model bundles both models; an integration test over a library with only an old generation the build cannot use answers from the new one with coverage | REQ-SRC-064, 223 |
| CI check on a pull request that bumps `onnxruntime-web` or the tokenizer: the committed synthetic set is embedded one input per inference, under the floor Node, the `.node-version` Node and Electron's utility process, at one runtime thread and at the largest count viewsesh uses; equal SHA-256s pass, a set within the cosine tolerance passes, and a seeded drift below 0.999 without a runtime-epoch bump exits non-zero printing the differing text IDs and lowest cosine similarity; the same set embedded on each OS of the platform jobs gives the golden SHA-256s | REQ-SRC-065, 224 |
| DOM test: a record's provenance panel names each vector's generation, runtime version, tokenizer library version and thread count | REQ-SRC-066 |
| Property over generated add and delete sequences in a test build: deleting a record removes its map row, and its text's vectors and code slots only when no record maps to it; results equal those of a fresh index built without the deleted records, also after compaction; `EXPLAIN QUERY PLAN` of each delete statement uses an index, never a scan | REQ-SRC-070, 071, 225 to 227 |
| Unit with a test deletion log: deletions above the mark apply in the transaction that raises it; v0.1 libraries keep the mark at 0 | REQ-SRC-072, 228 |
| Unit: `PRAGMA secure_delete` reads 1 on every `index/search.db` connection; after `PRAGMA wal_checkpoint(TRUNCATE)`, a deleted sentinel vector's bytes are absent from `index/search.db` and its `-wal` file | REQ-SRC-074 |
| Performance run on the reference machine, the commander's Mac (D7141-149), never a CI runner, with 1,900,000 generated vectors and the index process embedding with its largest number of index workers: the semantic leg's p95 over warm queries is within 150 ms, and REQ-STO-002's lag and REQ-UI-032's first page hold; a local run on a generated 50 GB library before each release checks every bound of this RFC | REQ-SRC-080 to 082, 229 |
| Integration with a generated library where one word is in every record: the 50 most recently added show first, labelled; ranking proceeds in chunks, stops at an injected 2 s bound saying it is incomplete, and Continue Ranking takes a further bounded step; the stop names the unfinished leg; a `word*` prefix whose terms each have fewer documents than REQ-SRC-083's threshold while their counts sum above it shows the 50 most recently added first | REQ-SRC-083, 084, 230 to 234, 355 |
| CLI tests with an injected model load of 3 s and of 11 s: at 3 s the semantic leg still gets its full 2 s after the load and standard error states the load time; at 11 s the search returns its keyword results and says the semantic leg was unavailable and why | REQ-SRC-117, 235 to 237 |
| Release smoke on the signed, notarized macOS artifact (RFC-0008 REQ-BLD-062, 124, 125, 127): the app's utility process embeds the committed synthetic set with each bundled model, every SHA-256 equals its golden value, one semantic search returns results, and a seeded SHA-256 mismatch exits non-zero printing the differing model and text IDs | REQ-SRC-118, 173, 174 |
| CLI tests on three OSes under Node, the floor Node and packaged `--cli` mode: every flag and operator, `--help` naming the model sources, plain and JSON lines output with markers, the settings default, both legs awaited, coverage stated, nothing written (file hashes unchanged), exit codes 0, 2, 3 and 4; `index` with the lock held exits 4, changes nothing and waits with `--wait`, updates the helpers and embeds with `search.semantic` on and with it off, and with no checked model updates the helpers and exits 3; the npm CLI with no model, a bad `--model-dir` and a good one; a failed index check gives T0 and filters with the reason | REQ-SRC-090 to 095, 238 to 255, 258 to 260 |
| CLI tests on three OSes under Node, the floor Node and packaged `--cli` mode: `index --pause` and `--resume` turn `search.indexingPaused` on and off in `settings.json`, by a new file renamed over the old one, keeping unknown keys, and load no model; `index --reindex` with a checked model starts a generation of the build's key and embeds it; with `index --reindex`, a session ingested meanwhile is embedded for the answering generation first; `index --rebuild-keyword-index` rebuilds the keyword index, exits 4 while another process holds the writer lock, and loads no model; `index --pause`, `--resume` and `--rebuild-keyword-index` succeed while another process holds `index/search.lock`; a pause written while `index` embeds stops it within one batch; while paused `index` embeds nothing and says so on standard error; two of the four flags together exit 2 | REQ-SRC-238, 247, 277 to 285, 316 |
| Unit with a local test server: the fetch script takes only listed files from the pinned commit or the mirror, and on a changed byte or an unlisted file exits non-zero printing the file path and expected versus actual SHA-256, removes any partial file, and aborts packaging | REQ-SEC-451, 459 to 461 |
| OS-level network accounting (RFC-0001 REQ-SEC-010's test) over a scripted session with semantic search on, indexing and searching: no connection and no DNS query by the search, index or CLI processes, the CLI run both under the `tool-pins.json` floor Node (Node 24, whose `--permission` does not block network connects, S1) and under the current release; a loader spy shows every model and `.wasm` byte read from the bundle; in each worker thread `fetch` throws before any module loads | REQ-SEC-452, 462 to 464 |
| Bundle scan and lint: no import of `onnxruntime-node`, `@huggingface/transformers` or a native inference addon | REQ-SEC-453 |
| Property over generated hostile texts (a 4 MiB line of one repeated character, 10 MB of mixed scripts, deep Unicode combining sequences, 100,000 short words): tokenization reads at most 1 MiB, at most 64 windows are embedded, and the index process, with its largest number of index workers running, and the query worker stay under their bounds; a seeded over-bound run exits non-zero printing peak RSS and worker count | REQ-SEC-454, 465, 466 |
| Integration: an `index/search.db` with another `application_id`, an extra trigger, or an unknown `user_version`: the search process and `search` run T0 and filters and say why; the index process sets it aside as `index/search.db.refused`, logs it and builds a new one; a second refusal replaces the first | REQ-SRC-261, 262, REQ-SEC-455, 467 to 471 |
| Scripted session with sentinel strings in records and queries: no sentinel in product logs, `settings.json` or `index/search.db` outside vectors and helpers | REQ-SEC-456, 472 |

## Unresolved questions

Closed: the model pin stays out of D7141-094's automated moves (v1.1;
the commander answered "97) yes" to RFI 7141-97, recorded as D7141-117);
what to do if the runtime fails on a platform (v1.3; spike S1 passed on
every target it ran, and REQ-SRC-027, 168 and 169 stay the fallback); and
whether Pause stays, given that embedding always runs (v1.12; the
commander answered RFI 7141-114 with "114) pause/resume/reindex should
all be supported actions on embeddings", and Pause lasts until Resume,
D7141-126; REQ-SRC-207 to 209 and 263 to 285). Closed in v1.13 by
decisions D7141-129, 131 and 133: which markers keep backups and content
indexers out of `index/` (derived data, `index/` and `work/` included, is
excluded from backups and OS indexers with uniform names, and the library
is marked for indexers to skip, D7141-133; the markers follow RFC-0013
REQ-SEC-518 to 523); and whether the search and index processes write
their own product logs or relay them to the main process (logs with no
library go to the `state` location, D7141-131; logs are capped, with
30-day retention, D7141-129; both processes relay, RFC-0013 REQ-LOG-011,
which REQ-SRC-182's test row checks for the search process). Closed in
v1.17 by D7141-147: the toggle default (`search.semantic` is on by
default in v0.1, labelled alpha; the commander answered RFI 7141-124
with "124) yes, labled alpha"). The default decides only whether
queries use the semantic leg; indexing runs whatever the setting says
(REQ-SRC-158, 159; D7141-123). No first-run line offers semantic search
(the RFC-0011 item of "Changes other documents need").

1. **Pause on battery?** Suggested answer: v0.2 if users ask (spike S2 is
   done; v0.1 uses the lowest priority, the batch bound and Pause, which
   lasts until Resume, D7141-126).
2. **The 30-day age rule for model weights.** Suggested answer: in v0.1,
   apply RFC-0004 REQ-SEC-166 through `ci:dependency-gate` to enforce the
   30-day Hugging Face commit age on manual `models.json` pull requests
   (research 7141-61 section 11; the tool-evaluation record reads the date of
   `536a9f24`), while `ci:pin-bump` leaves `models.json` untouched
   (D7141-117, D717a-013, RFC-0008 REQ-BLD-133).
3. **The mirror's form.** Suggested answer: in v0.1, one immutable
   prerelease per model commit, never latest, tagged
   `models-<model slug>-<first 12 hex of the commit>`; RFC-0008 names it
   ("Naming conventions") and checks it (REQ-BLD-103).
4. **Chinese, Japanese and Thai word search.** Suggested answer: a v0.2
   opt-in trigram index that shows its size (research 7141-61 section 13,
   question 7); the multilingual semantic leg covers them in meaning.
5. **Which RFC designs v0.2 content deletion?** Suggested answer: a v0.2
   change to RFC-0002: custody events, the ordered log REQ-SRC-228 reads,
   and `secure_delete` or a vacuum for `viewsesh.db`.
6. **The keyword index's growth from harness text** (about double;
   Design, "Scale"). Suggested answer: keep the `harness` column in v0.1,
   since RFC-0002 REQ-PRV-061 asks for it and filters cannot find harness
   text; if users report the size, a v0.2 setting leaves it out and says
   harness records are then found only by filters.
7. **blink-8M as a fast first pass?** On the reference machine mission
   7141-79 measured blink-8M at 7,620 vectors a second on one thread and
   32,553 at four workers (33,710 in a second cell) on S6's length mix, all
   of 300 GB in 5 to 6 min at four workers against granite-97m's 7.8 to 8.6
   days at four runtime threads (estimate, at granite-97m's vector counts),
   with a 0.09 s load and 155 MB resident (measured on the reference
   machine; batch 1). S2 had measured 2,900 to 7,300 vectors a second on
   GitHub's runners and the M5 Max ([S2][s2] sections 1, 3 and 5). On S4's
   1,830 labelled synthetic queries, one text per inference (measured on the
   reference machine), blink-8M alone with exact float32 scores scored
   nDCG@10 0.5% below granite-97m (±10.6%), and 5.0% below (±10.2%) with
   binary codes and int8 rescoring of the top 400; on the 1,750 English
   queries it scored 0.085 against 0.081, on the 40 foreign ones 0 against
   0.146, and it ignores case. Mixing the two while
   granite catches up cost nDCG@10: at 50% granite coverage, reciprocal rank
   fusion (RRF) of the disjoint lists scored 5.1% below granite alone, a
   per-query z-score 12.8% and raw cosine 35%. Fused by RRF with full
   granite, blink-8M over every text scored 24.8% above granite alone
   (±7.8%). Mission 7141-79 proposes blink-8M as the fast first index for
   very large libraries, answering alone until granite covers about 75%,
   then fused by RRF; its adoption needs a tool evaluation, a licence check,
   a pin and a decision (D7141-150). Suggested answer: not in v0.1. Ship
   granite-97m only: the 50 GB first build takes 31 to 35 h on the reference
   machine (estimate; Design, "Scale"), in the background with search
   answering throughout, and D7141-114 targets tens of GB. For v0.2's
   hundreds of GB, decide on 7141-79's proposal (also candidate (2) in
   Unresolved question 10) once its tool evaluation, licence check, pin,
   mirror and REQ-SRC-347 paired randomization test are done; if any check
   fails or shows no significant gain, keep granite-97m alone.
8. **Index workers or runtime threads, and REQ-SEC-466's bound?** Spike S2
   measured parallelism as runtime threads within one inference session, and
   spike S5 found 1, 2 and 4 runtime threads bit-identical under Node
   26.13.1, and 1 and 4 in Electron's utility process on 3 of its 8
   machines; 3 threads, REQ-SRC-301's number on 12 to 15 logical CPUs, were
   not run, nor more than 4. Each index worker loads a model copy, about
   0.65 to 0.8 GB of resident memory (S8 section 5.4, inferred per copy);
   one granite-97m process peaked at 0.98 to 0.99 GiB at one input per
   inference (S2 section 5, M5 Max) and at up to 1,079 MB in S8's embedding
   process on the runner, in inference groups of 8 texts (S8 sections 2 and
   5.4), so REQ-SEC-466's 1 GiB target leaves no room for a second index
   worker. On four-CPU arm64 machines S2 leaves open whether to run more
   than one thread (S2 sections 6 and 10). On the reference machine, mission
   7141-79 timed four and eight index workers of one runtime thread each at
   15.9 and 29.0 vectors a second (29.0 under other missions' load), against
   15.2 and 15.6 for four runtime threads in one session (two cells); four
   workers held 3.2 GB resident after loading, their peak not recorded, and
   no identity check or queries ran beside them (measured on the reference
   machine; Design, "Scale"). Suggested answer: before building the v0.1
   index process, run a reference-machine spike comparing one index worker
   running REQ-SRC-301's runtime threads (limited to counts verified by
   REQ-SRC-065) against multi-worker sessions beside queries; if multi-worker
   RSS exceeds REQ-SEC-466's bound, switch to one index worker with
   REQ-SRC-301's runtime threads (narrowing REQ-SRC-300 to queries and CLI
   `index`) and amend REQ-SEC-466 to a measured bound with headroom (for
   example 1.5 GiB per process), confirming it in its test row, and measure
   the four-CPU arm64 default on a maintainer's arm64 machine (D7141-149).
9. **A prefix's first page in most-recently-added order, and how variants
   and `OR` groups count?** Mission 7141-79 timed the most-recently-added
   order for one common token only, at most 0.12 ms at p95 at every size
   (measured on the reference machine). How long a `word*` prefix's first
   page takes in that order above REQ-SRC-083's threshold was not measured;
   ranked, the prefix took 971 / 1,000 ms at 1,900,000 records and
   2,554 / 2,623 ms at 5,000,000 (measured on the reference machine; Design,
   "Scale"). REQ-SRC-355 sums a prefix's document counts, but a word's T1
   variants (REQ-SRC-003) and an `OR` group (REQ-SRC-002) also match the
   records of every term in them, and no requirement says how they count.
   Suggested answer: before the v0.1 keyword leg is built, time a prefix
   query's first page in most-recently-added order at 1,900,000 and
   5,000,000 records on the reference machine; if it exceeds RFC-0001
   REQ-UI-032's 500 ms, add an FTS5 prefix index (the `prefix` option) to
   RFC-0002's `record_fts` via an RFC-0002 pull request and time it again,
   leaving REQ-UI-032 as it is; and extend REQ-SRC-355's sum to T1's
   variants and `OR` groups in v0.1.
10. **v0.2's aggregation and presentation work** (D7141-148). Suggested
    answer, from research [7141-78][r78] section 8, each step a v0.2
    decision and an amendment to this RFC and RFC-0011: (1) grow the
    relevance set (REQ-SRC-344) with transcript-like queries and record
    v0.1's figures as the baseline; (2) try fusion strategies as new method
    IDs: RRF with k swept, weighted RRF, a convex combination of min-max
    normalized scores, distribution-based normalization, CombMNZ, and
    embedding the query as typed alongside T2's correction (REQ-SRC-322)
    and fusing both lists, each kept only on a significant paired gain that
    leaves the exact group as it is (any candidate that regresses or breaks
    exact-first is rejected and not shipped); (3) try local re-rankers in
    the re-ranking stage (REQ-SRC-335), each bundled and evaluated first
    (P13), with its CPU latency on the reference machine and its determinism
    checked; (4) study layouts as replacement presentation components
    (RFC-0011 REQ-UI-240): sections for exact and other matches, results
    grouped by session, a "why this result" view from per-leg places and
    evidence, a "found by" filter and passage snippets for semantic matches,
    in local sessions with the commander and a few reviewers, with no
    telemetry; (5) specify what wins. One more v0.2 candidate for step (2),
    from research [7141-79][m79] sections 5 and 6 (RFI ddbc-2-1, the session
    commander's ruling, review after; full figures in Unresolved question
    7): keep blink-8M vectors for every text and fuse them with granite-97m
    by RRF, which measured +24.8% (±7.8%) nDCG@10 over granite alone on
    S4's set on the commander's Mac (below granite on question queries),
    with blink-8M alone as a fast first pass until granite covers about 75%;
    it fails across languages and ignores case, so adoption waits on a
    licence check, tool evaluation, pin, mirror and decision (D7141-106,
    111).

## Changes other documents need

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

**[rfcs/README.md](README.md)** (made in this RFC's own pull request,
11, once 7141-62's had merged):

```text
new row after "| [0011](0011-user-interface.md) | User interface | Proposed |": | [0012](0012-search.md) | Search | Proposed |
after "| `REQ-SEC-350` to `399` | 0011 (user interface) |" add: | `REQ-SEC-450` to `499` | 0012 (search) |
after "| `REQ-UPD-001` and up | 0010 (updates; the area is declared there) |" add: | `REQ-SRC-001` and up | 0012 (search; the area is declared there) |
```

**[RFC-0008](0008-repository-build-release.md)** (no other owner since
7141-62 finished; mission 7141-70 may also edit its Design text, and
whichever pull request merges second merges `main` in, with trailers;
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
| Model manifest | `packages/core/src/search/models.json` | RFC-0012 REQ-SEC-450, 451, 458 to 461 |
| npm script | `models:fetch` | RFC-0012 REQ-SEC-451, 459 to 461 |
new Design note in "Toolchain pins" (REQ-BLD-094 is frozen and unchanged): The search model's manifest is not a pin the `pin-bump` job moves; a model change is a release decision made by pull request, with RFC-0012's transition (D7141-117).
new text in "Release artifacts": The app bundles the model files (97.9 MB) and the onnxruntime-web `.wasm` (14.8 MB): about 113 MB more per release and update package (67 MB with the English fallback; estimate), about 211 MB in a release that changes the model (about 165 MB if the new model is the English one; RFC-0012 REQ-SRC-064); the third-party notices carry the model's Apache-2.0 licence.
new Design note after the paragraph ending "silicon build ("Builds") does not set it." (RFC-0008 has no entitlements text yet): Under the hardened runtime, Electron's V8 needs `com.apple.security.cs.allow-jit` in every process that runs Node, or it does not start (spike S1 of mission 7141-67, section 4): the signing step grants it to the app and to every helper as `@electron/osx-sign`'s defaults do (the app and plain helper `allow-jit` with device entitlements; GPU and Renderer helpers `allow-jit`; the Plugin helper also `allow-unsigned-executable-memory` and `disable-library-validation`). S1's ad-hoc signed copies also needed `disable-library-validation` on the app and helpers to launch; a Developer ID signature, which gives the app and framework one Team ID, was not tested. RFC-0012 REQ-SRC-118 makes the macOS release smoke embed in the signed, notarized app.
```

**[RFC-0004](0004-threat-model.md)** (no other owner since 7141-62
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

**[RFC-0001](0001-architecture.md)** (owner 7141-63, merged; PR 2 at any
time):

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

**[RFC-0002](0002-data-model-provenance-dedup.md)** (owner 7141-63,
merged; PR 2 at any time). REQ-PRV-061 stays as it is; RFC-0012 meets it
(REQ-SRC-105).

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

**[RFC-0011](0011-user-interface.md), v1.17's items.** D7141-147
closes the toggle-default question, and RFC-0011 v1.6 (pull request 41)
already made its three items: the `search.semantic` row ("`true`, shown
with the label "alpha", D7141-147"), REQ-UI-202 without the first-run
line and its test row. REQ-SRC-325's setting is made in RFC-0011 v1.7 in
this pull request:

```text
new Settings row after `search.indexingPaused`: | Search | `search.indexWorkers` | unset, or 1 to 4 (unset: RFC-0012 REQ-SRC-301's number); the number of index workers | RFC-0012 REQ-SRC-301, 325 |
```

**[RFC-0011](0011-user-interface.md) v1.7 and
[docs/methodology.md](../docs/methodology.md) v0.13 (v1.18's items, made
in this pull request):** RFC-0011 v1.7 renders search results through one
presentation component over result models (new REQ-UI-240 to 242), with its
test row and Design, "Search", and adds the `search.indexWorkers` settings
row above. The methodology's `search-fusion-rrf-v1` row keeps its meaning;
its requirements cell becomes "RFC-0012 REQ-SRC-030, 327 to 332".
[docs/research/README.md](../docs/research/README.md) v1.21 cites RFC-0011
v1.7 and RFC-0012 v1.18 on the 7141-78 row.

**[docs/methodology.md](../docs/methodology.md)** (owner 7141-63, merged;
PR 2 at any time):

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

**[PRIVACY.md](../PRIVACY.md)** (no other owner; PR 2 at any time): a
paragraph saying that semantic search runs on the user's machine with a
bundled model, sends nothing anywhere, keeps vectors derived from
transcript text in `index/search.db` in the library folder whether or not
semantic search is on, keeps no query history, and that Remove Search
Index deletes those files.

**Follow-ups, not this RFC's edits:** when this RFC is accepted
(D7141-071), mission 7141-70, which owns
[docs/features.json](../docs/features.json), adds its features, and docs
mission 7141-72, which owns [docs/progress.md](../docs/progress.md), its
entry.

## Sources

- Research [7141-61](../docs/research/7141-61-search-research.md),
  sections 1 to 14, read 2026-12-09. Its own sources (Node, ONNX Runtime,
  model cards, SQLite, reciprocal rank fusion) were read through a browser
  by its delegates on 2026-12-09; this RFC quotes none of them directly.
- Spike S6 of mission 7141-67, [research 7141-67 S6][s6] v1.3, sections
  1 to 8: text shares, token lengths, vocabulary and sizing for eight real
  sessions, counts only.
- Spike S1 of mission 7141-67, [research 7141-67 S1][s1] v1.2, sections 1
  to 9: runtime, permission model, macOS hardened runtime, load and embed
  timings, embedding hashes.
- [docs/decisions.md](../docs/decisions.md): D7141-105 to 114, 116 to
  118, 123, and the decisions named in Motivation (D7141-118: an MCP
  server over stdio in its own v0.2 RFC, RFI 7141-102; D7141-123: the
  setting gates queries only).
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
- SQLite, [FTS5 extension](https://www.sqlite.org/fts5.html), sections
  4.4 (contentless and contentless-delete tables) and 6.1 to 6.14 (the
  `automerge`, `crisismerge`, `delete-all`, `deletemerge`,
  `integrity-check`, `merge`, `optimize`, `rebuild`, `secure-delete` and
  `usermerge` commands and options), read 2026-12-09 through a browser by
  mission 2e00-11-v112; quoted in Design, "Keyword index maintenance" and
  "Deletion in v0.2".
- D7141-126 (Pause, Resume and Reindex; Pause lasts until Resume), in
  [docs/decisions.md](../docs/decisions.md).
- D7141-129 (logs capped, 30-day retention), D7141-131 (logs with no
  library go to the `state` location) and D7141-133 (derived data,
  `index/` and `work/` included, excluded from backups and OS indexers;
  the library marked for indexers to skip), in the decision log;
  [RFC-0013](0013-application-files-and-logging.md) v1.5, application
  files and logging.
- Re-review 2e00-12 of v1.12 (findings F1 to F11) and orchestrator
  7141-68's rulings on it.
- Spikes of mission 7141-67, read 2026-12-09 and 10: [S2][s2] v1.3,
  sections 1 to 10 (throughput, build time, threads, model choice);
  [S3][s3] v1.3, sections 1 to 8 (query path, sizes, scale, approximate
  index); [S4][s4] v1.2, sections 1 to 8 (codes, depth, queries); [S5][s5]
  v1.2, sections 1 to 8 (bit-identity, batches); [S8][s8] v1.2, sections 1
  to 8 (queries while embedding, starvation, BigInt reads, fragmentation,
  memory); with mission 7141-67's proposals as relayed by orchestrator
  7141-75-spike-amendments.
- D7141-147 (`search.semantic` on by default in v0.1, labelled alpha),
  D7141-149 (performance targets set and checked on the commander's Mac,
  never on CI runners; it supersedes the session commander's ruling on
  RFI ade7-1, which checked targets against the slowest runner CPU class)
  and D7141-150 (blink-8M tested on his Mac by mission 7141-79), in
  [docs/decisions.md](../docs/decisions.md); the commander's rulings on
  RFIs 44f6-1 and 44f6-2 (yes), from session 64a39e81's transcript.
- Mission 7141-79's measurements on the commander's Mac (semantic and
  keyword legs, model load, embedding speed, blink-8M's speed and
  quality, RFI ddbc-3-1), as relayed by orchestrator
  7141-75-spike-amendments on 2026-12-10, and [research 7141-79][m79]
  v1.1 (pull request 49), sections 1 to 8 and Verification.
- [RFC-0002](0002-data-model-provenance-dedup.md) v1.16 and
  [RFC-0013](0013-application-files-and-logging.md) as accepted by pull
  request 50 (D7141-159, 162): REQ-SEC-096 and 097, REQ-STO-102,
  REQ-PTH-017 and 036.
- Research [7141-78][r78] v1.3 (mission 7141-78-results-arch, 2026-12-09,
  verified by f899-2-verify).
- D7141-148 (modular v0.1 result architecture; deep aggregation and
  presentation work in v0.2), D40ff-008 (actionable failure conditions in
  every decision and requirement), D717a-005 (explicit target versions on
  every planned item) and D717a-009 (acceptance of this RFC) in
  [docs/decisions.md](../docs/decisions.md).
- [RFC-0008](0008-repository-build-release.md) v1.21 (REQ-BLD-124, 125
  and 127, local macOS signing, notarization and Stage 2 smoke,
  D7141-153, D7141-156).
- D717a-013 in [docs/decisions.md](../docs/decisions.md),
  [RFC-0004](0004-threat-model.md) v1.24 (REQ-SEC-166 superseding
  REQ-SEC-151) and [RFC-0008](0008-repository-build-release.md) v1.22
  (REQ-BLD-133, `ci:pin-bump` leaving `models.json` untouched).

[s1]: ../docs/research/7141-67-s1-wasm-runtime.md
[s2]: ../docs/research/7141-67-s2-throughput.md
[s3]: ../docs/research/7141-67-s3-query-path.md
[s4]: ../docs/research/7141-67-s4-code-quality.md
[s5]: ../docs/research/7141-67-s5-bit-identity.md
[s6]: ../docs/research/7141-67-s6-corpus-counts.md
[s8]: ../docs/research/7141-67-s8-background-indexing.md
[m79]: ../docs/research/7141-79-mac-perf.md
[r78]: ../docs/research/7141-78-results-arch.md
