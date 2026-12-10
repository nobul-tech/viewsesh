# blink-8M and granite-97m on the commander's Mac, and the Mac reference numbers

**Intent**: **Purpose**: Answer RFI 7141-126 (should blink-8M serve as a fast
first pass for very large libraries) with speed and retrieval quality measured
on the commander's Mac, and give RFC-0012 and RFC-0001 the Mac reference
numbers their performance targets need now that GitHub runners never judge
performance (D7141-149). **Scope**: blink-8M and
granite-embedding-97m-multilingual-r2 (int8) on this Mac on 2026-12-09 and
2026-12-10: embedding speed and load time, first-build projections, quality on
7141-67's S4 labelled synthetic set and on a handful of real sessions (counts
and scores only), a first-pass index, the semantic and keyword legs of the
query path at four library sizes, and RFC-0001's rendering targets for a
100,000-record session. Requirement text stays in the RFCs; section 10 lists
what this note offers them. **Audience**: The commander, session commander
7141 and the missions that set RFC-0012's and RFC-0001's targets.

v1.1 (2026-12-10): evidence and doc review ddbc-5-review applied (section
Verification). v1.0 (2026-12-10), mission 7141-79-mac-perf, from its
delegates ddbc-1-speed, ddbc-2-quality, ddbc-3-ref and ddbc-4-ui.

Conventions:

- **Labels**: **verified** (measured here), **estimate** (arithmetic on
  measured rates), **inferred** (reasoned, not measured), **unknown**.
- **Rate**: vectors per second, one text per inference call (batch 1), model
  loaded and warmed up. "Mix" is S6's real length mix as S2 rebuilt it
  ([S2](7141-67-s2-throughput.md) section 2).
- **Cells**: median over three repeats, range in parentheses, unless a row
  says otherwise.
- `$W` is this mission's worktree scratch,
  `.scratch/worktrees/7141-79-mac-perf/.scratch/`; every log named below is
  under it, never tracked.

## 1. Answer

1. **RFI 7141-126: propose blink-8M as the fast first index; adopt nothing
   yet.** It embeds 300 GB in 5 to 6 minutes at four workers (granite-97m
   needs 7.8 to 8.6 days at the worker rule) and, over S4's 1,830 labelled
   queries, ranks as well as granite-97m (nDCG@10 -0.5%, 95% interval
   +/-10.6%; on the 1,750 English queries 0.085 against 0.081). It fails
   across languages (foreign queries: nDCG@10 0 against 0.146) and
   ignores case (verified, sections 3, 5).
2. **Do not mix partial granite coverage into blink's ranking by score.** At
   50% granite coverage the best merge measured, reciprocal rank fusion (RRF)
   of the two disjoint lists, is 5.1% below granite alone, and a raw-cosine
   merge 35% below; blink alone is 0.5% below. So blink answers alone until
   granite covers about 75% (verified, section 6).
3. **The best design measured keeps blink for every text and fuses it with
   granite by RRF once granite covers the library**: +24.8% (+/-7.8%) nDCG@10
   over granite alone on S4's set, and on real known items best in three
   of six cells and within the intervals in the rest (verified, section 6).
   This is a proposal for RFC-0012, resting on a synthetic set with low
   absolute scores (section 5).
4. **The semantic leg stays under 200 ms at p95 to 5,000,000 vectors** at
   the candidate depth this mission was given (k = 1,000): 181 ms reading
   codes from disk on one thread, 69 ms with four workers and resident codes
   (verified,
   section 7).
5. **The keyword leg does not.** Library-wide ranked and prefix queries over
   very common terms grow with the match count: past 500 ms from about 1.0 to
   1.45 million records, and 1.7 to 2.6 s at 5 million. Rare-token and
   newest-first queries stay under 0.4 ms (verified, section 8).
6. **Model load**: granite-97m loads in 0.51 to 0.53 s and answers its first
   query 0.6 to 0.76 s after process start; blink-8M loads in 0.09 s
   (verified, sections 4, 7).
7. **RFC-0001's rendering targets pass on the Mac at 120 Hz** with 7141-65's
   100,000-record spike: the session opens in 185 ms (REQ-UI-009, 1 s),
   main-thread work per frame is 0.6 ms at p95 (REQ-UI-105, 16 ms), at most
   3 of about 1,200 frames drop in a 10 s scroll (REQ-UI-114, 1%), and the
   first 50 results paint in 4.6 to 16.9 ms (REQ-UI-032, 500 ms). The
   display runs at up to 120 Hz, so frames are 8.3 ms apart, not the 16.7
   ms REQ-UI-105's text assumes (verified, sections 2, 9).

## 2. What ran

| Item | Value |
|------|-------|
| Machine | Apple M5 Max, 18 logical CPUs (6 performance, 12 efficiency), 128 GB, macOS 27.0.1 (26A434) |
| Display | built-in Liquid Retina XDR, AppKit `NSScreen.maximumFramesPerSecond` 120, refresh interval 8.33 to 41.7 ms (adaptive) |
| Runtime | Node 26.13.1 (S1's checksum-checked archive), `onnxruntime-web` 1.31.1 (`wasm` backend), `@huggingface/tokenizers` 0.2.0, SQLite 3.54.1 (`node:sqlite`) |
| Models | S1's pinned files, SHA-256 checked: granite-97m `model_int8.onnx` `704c1ebc...5022e22`, `tokenizer.json` `51947676...1592a`; blink-8M `model.safetensors` `fa49bc09...73422`, `tokenizer.json` `87dc695b...edfc` |
| Downloads | none new; everything came from 7141-67's S1 download directory |
| Times | speed 2026-12-09T23:49Z to 2026-12-10T00:33Z, and one rerun at about 00:48Z; quality 2026-12-09T23:39Z to 23:47Z; query path 2026-12-10T00:34Z to 00:44Z; rendering 00:54Z to 01:03Z |
| Data | synthetic, except the real-session check of section 5.3, which stayed local and is reported as counts and scores only (D7141-029, D7141-088) |

**Load control.** Other missions ran on this Mac throughout. Before each
timed cell a gate waited until the one-minute load average fell below 4; the
load before and after each cell is logged. Every timed cell started at 1.7 to
4.0, so none needed a rerun for load. The keyword libraries' builds (section
8) were not gated and started at 4.2 to 4.8; their build times are
indicative only. One cell, the first repeat of granite at
eight workers, crashed at start (exit 132, no output) and was rerun once by
hand under the same gate. Quality runs used one thread at `nice -n 19` beside
the speed runs; their timing is not reported. The page cache was warm for the
query-path runs; a cold cache needs `sudo purge`, which was not run.

**Harnesses.** Copies of 7141-67's spike code, unchanged except where noted:
S2's `s2-bench.ts` with a minimum mix time (blink-8M's mix cell runs at least
5 s, so timer resolution no longer sets its spread) and a new `pool-bench.ts`
(N `worker_threads`, each with its own model, one text per call); S4's data and
`embed-run.ts` with a new `quality.ts` (S4's `analyze.ts` assumes 384
dimensions); S3's `s3-query.ts` at `7d0194d` under a new load-gated driver; a
new `kw-build.ts` that builds S8's synthetic records and RFC-0002's
`record_fts` table without vector tables; 7141-65's rendering spike as it
stands.

## 3. Embedding speed

Vectors per second at batch 1 (verified, `$W/session-ddbc-1-spd/runs/`).
granite-97m's threads are `onnxruntime-web`'s; "workers" are separate worker
threads with one runtime thread each. blink-8M is plain TypeScript, so its
multi-core rows use workers. The worker rule of S2 (one thread on four or
fewer logical CPUs, else min(4, floor(CPUs / 4))) gives four on this Mac.

| Model | Config | 64 | 256 | 512 | Mix | CPU / wall |
|-------|--------|---:|----:|----:|----:|-----------:|
| granite-97m | 1 thread | 14.4 (14.3-14.4) | 3.44 (3.43-3.46) | 1.58 (1.58-1.60) | 4.80 (4.80-4.83) | 1.00 |
| granite-97m | 2 threads | 27.1 (26.8-27.7) | 6.48 (6.42-6.68) | 3.00 (2.98-3.05) | 8.91 (8.80-8.93) | 1.99 |
| granite-97m | 4 threads | 45.8 (44.3-46.1) | 11.1 (11.1-11.3) | 5.17 (5.15-5.24) | 15.2 (15.0-15.5) | 3.99 |
| granite-97m | 8 threads | 58.5 (58.4-59.6) | 16.4 (16.4-16.4) | 7.86 (7.86-7.90) | 22.2 (22.1-22.2) | 7.94 |
| granite-97m | worker rule (4 threads) | 46.3 (43.1-47.2) | 11.4 (10.7-11.5) | 5.22 (4.89-5.31) | 15.6 (15.0-15.9) | 4.00 |
| granite-97m | 4 workers x 1 thread | 50.1 (48.2-51.8) | 11.4 (11.4-12.1) | 5.28 (5.23-5.45) | 15.9 (15.5-16.5) | 4.00 |
| granite-97m | 8 workers x 1 thread | 93.2 to 96.8 | 20.3 to 21.9 | 7.33 to 9.75 | 29.0 (27.9-30.0) | 7.98 |
| blink-8M | 1 thread (main thread) | 22,064 (21,834-22,358) | 5,529 (5,455-5,566) | 3,290 (3,140-3,294) | 7,620 (7,564-7,687) | 1.00 |
| blink-8M | 2 workers | 42,439 (32,653-43,561) | 10,304 (9,566-10,957) | 5,240 (4,784-5,460) | 18,852 (17,627-19,310) | 2.01 |
| blink-8M | 4 workers | 77,605 (74,666-81,068) | 18,813 (18,157-19,795) | 9,236 (9,041-9,675) | 32,553 (30,631-34,525) | 4.02 |
| blink-8M | 8 workers | 133,616 (132,758-133,774) | 31,875 (30,832-32,528) | 15,764 (15,650-16,032) | 53,641 (52,807-53,940) | 8.02 |
| blink-8M | worker rule (4 workers) | 78,922 (77,426-81,723) | 19,198 (18,764-19,318) | 9,321 (9,035-9,757) | 33,710 (32,177-34,224) | 4.02 |

- The eight-worker granite row is the range of its three valid runs (two
  from the driver, one rerun); its rerun's length-128 cell ran at a CPU /
  wall of 6.1, so the row carries other missions' load.
- granite-97m at one and four threads matches S2's Mac figures (4.78 and
  14.7 on the mix), now measured under the load gate.
- Eight runtime threads gain 1.46 times over four; eight one-thread workers
  gain 1.86 times over the worker rule (1.91 over four threads), at 5.5 GB
  resident against 0.9 GB for one process (verified, section 4).
- blink-8M scales almost linearly with workers (CPU / wall 2.01, 4.02, 8.02).

## 4. First build, load time and memory

**First build** (estimate): 34,900 to 38,700 vectors per GB of transcript
(whole texts to 512 tokens, else 256-token windows, granite tokenizer; S2
section 5, from S6's counts) divided by the mix rate. blink-8M's rows reuse
granite's vector counts (its own windowing was not counted).

| Model | Config | Mix rate | Corpus, 2.16 GB | 10 GB | 50 GB | 300 GB |
|-------|--------|---------:|----------------:|------:|------:|-------:|
| granite-97m | 1 thread | 4.80 | 4.4 to 4.8 h | 20.2 to 22.4 h | 4.2 to 4.7 days | 25.2 to 28.0 days |
| granite-97m | worker rule (4 threads) | 15.6 | 81 to 90 min | 6.2 to 6.9 h | 31.1 to 34.5 h | 7.8 to 8.6 days |
| granite-97m | 8 threads | 22.2 | 57 to 63 min | 4.4 to 4.8 h | 21.9 to 24.2 h | 5.5 to 6.1 days |
| granite-97m | 8 workers x 1 thread | 29.0 | 43 to 48 min | 3.3 to 3.7 h | 16.7 to 18.5 h | 4.2 to 4.6 days |
| blink-8M | 1 thread | 7,620 | 10 to 11 s | 46 to 51 s | about 4 min | 23 to 25 min |
| blink-8M | worker rule (4 workers) | 33,710 | about 2 s | 10 to 11 s | 52 to 57 s | 5 to 6 min |

Natural-language text only, as S6 proposes; embedding tool output too
multiplies each row by about 11 (S2 section 5).

**Load and memory** (verified):

| Model | Load, median (range) | RSS after load | Peak RSS |
|-------|---------------------:|---------------:|---------:|
| granite-97m, one process, 1 to 8 threads | 0.51 s (0.50-0.54), 15 loads | 873 MB (856-906) | 972 to 1,026 MB |
| granite-97m, per worker in pools of 2 to 8 | 0.79 s (0.58-0.96), 34 loads | pools: 1.7 GB (2), 3.2 GB (4), 5.5 to 5.6 GB (8) | n/a |
| granite-97m, query process (section 7) | 528 ms (496-622), 48 loads | 0.83 to 1.13 GB at the end of a one-thread process | 1.55 GB |
| blink-8M, one process | 0.09 s (0.09-0.09) | 155 MB | 230 MB |
| blink-8M, per worker | 0.10 s (0.09-0.11), 57 loads | pools: 0.19 GB (1) to 0.88 GB (8) | 1.25 GB |

## 5. Retrieval quality

### 5.1 S4's labelled synthetic set

S4's 20,000 texts, 1,830 labelled queries and 1,000 calibration texts
([S4](7141-67-s4-code-quality.md)), embedded by blink-8M one text per call
and compared with S4's batch-1 granite vectors (verified,
`$W/session-ddbc-2-qua/runs/quality-syn-v2.log` and
`$W/session-ddbc-2-qua/data/quality-syn.json`). blink-8M has 256
dimensions, unit length; 3 of the 20,000 texts give a zero vector. The
change in nDCG@10 is paired per query and given as a share of granite's
mean, with its 95% interval.

| Method | nDCG@10 | Change against granite | Overlap with granite's exact top 10 | Overlap with blink's own exact top 10 |
|--------|--------:|-----------------------:|-------------------------:|------------------------------:|
| granite-97m, float32 | 0.081 | 0 | 1.000 | n/a |
| blink-8M, float32 | 0.081 | -0.5% +/-10.6% | 0.050 | 1.000 |
| blink-8M, int8 per dimension, float query | 0.081 | -0.2% +/-10.7% | 0.050 | 0.976 |
| blink-8M, binary codes only | 0.039 | -51.8% +/-9.6% | 0.028 | 0.154 |
| blink-8M, binary top 400, then int8 | 0.077 | -5.0% +/-10.2% | 0.049 | 0.657 |

- **Absolute scores are low on this set**: granite's nDCG@10 is 0.081 and
  its recall@10 0.095, as S4 found, so a few queries move the shares; read
  them with their intervals.
- **The two models agree on scores, not on texts**: their top 10s share 5%
  of texts (24% on the texts' own words, class K), so near ties dominate.
  Judge by nDCG and known items, not by overlap alone (inferred).
- **blink-8M's own codes**: int8 rows keep 97.6% of its exact top 10; binary
  codes rescored from the top 400 keep 65.7%, against granite's 81% in S4.
  Its 256 dimensions need int8 rows or a deeper rescoring.

nDCG@10 by S4's query class, granite / blink-8M: K (the texts' own words)
0.447 / 0.357; P (paraphrase) 0.033 / 0.060; Q (question) 0.023 / 0.011; M
(P with typos) 0.016 / 0.040; MQ (Q with typos) 0.007 / 0.004; Cl (lower
case) 0.030 / 0.060; Cu (all caps) 0.013 / 0.060; foreign (40 queries) 0.146
/ 0.000.

### 5.2 Typos and capitals

Each perturbed query against its clean twin: cosine between the two query
vectors, and the share of the clean query's top 10 kept.

| Change | granite cosine | granite top 10 kept | blink cosine | blink top 10 kept |
|--------|---------------:|--------------------:|-------------:|------------------:|
| typos (M against P) | 0.924 | 0.266 | 0.693 | 0.250 |
| typos (MQ against Q) | 0.925 | 0.321 | 0.666 | 0.191 |
| lower case (Cl against P) | 0.990 | 0.802 | 1.000 | 1.000 |
| all caps (Cu against P) | 0.912 | 0.213 | 1.000 | 1.000 |

blink-8M's tokenizer lower-cases (a BertNormalizer with `"lowercase": true`
in its `tokenizer.json`), so case never changes its vector. granite-97m is
case-sensitive, which supports S4's proposal to lower-case all-caps queries.

### 5.3 Real sessions (local only)

Six of the commander's sessions with their subagent transcripts: 1,748
deduplicated natural-language records (263 user, 1,485 assistant), 170
prompt queries and 190 known items in three variants (570 queries). Text,
vectors and per-query results stayed in a local scratch subdirectory and are
not reported (D7141-029, D7141-088).

- **The sessions' own prompts as queries** (each prompt's own record
  excluded): blink-8M's top 10 shares 0.401 (+/-0.037) of granite's.
- **Known items**: the query is a record's first words (at most 24, at most
  half the record), as is, with one typo, or in capitals. Share ranked first
  / share in the top 10; the 95% interval is about +/-0.06 for the first and
  +/-0.025 near 0.97 for the second:

| Variant | granite | blink-8M | 50% coverage, per-query z | 50% coverage, RRF disjoint | blink for all + granite, RRF |
|---------|---------|----------|---------------------------|----------------------------|------------------------------|
| first words | 0.832 / 0.968 | 0.789 / 0.974 | 0.789 / 0.953 | 0.426 / 0.968 | 0.826 / 0.984 |
| first words, one typo | 0.789 / 0.968 | 0.805 / 0.958 | 0.763 / 0.937 | 0.410 / 0.968 | 0.826 / 0.974 |
| first words, capitals | 0.647 / 0.905 | 0.789 / 0.974 | 0.653 / 0.889 | 0.390 / 0.937 | 0.779 / 0.968 |

Known items built from a record's own words favour a lexical model such as
blink-8M; they test recall of a remembered phrase, not paraphrase
(inferred).

## 6. First pass: blink-8M answers while granite replaces it

A query is embedded by both models. Texts granite covers are scored with the
granite query vector, the rest with the blink-8M one, and the two lists are
merged. The covered share is a seeded random part of S4's corpus (seed 7979);
S4's corpus has no time order, so "newest first" could not be tested, and a
split by id order gave the same picture. The two models' scores sit on
different scales (calibration pairs: granite mean 0.80, sd 0.046; blink-8M
mean 0.46, sd 0.18).

Change in nDCG@10 against granite at full coverage, S4's set (verified):

| Merge | 25% | 50% | 75% | 100% |
|-------|----:|----:|----:|-----:|
| raw cosine | -56.0% | -35.0% | -17.1% | 0 |
| z-score from the calibration pairs | -33.8% | -22.4% | -9.0% | 0 |
| z-score per query, against the calibration rows | -10.7% | -12.8% +/-6.9% | -6.6% | 0 |
| linear map, blink to granite | -42.1% | -28.3% | -12.7% | 0 |
| quantile map, blink to granite | -35.4% | -23.1% | -9.4% | 0 |
| RRF (k = 60), disjoint lists | -10.9% | -5.1% +/-6.6% | -2.1% | 0 |
| RRF, blink over all texts plus granite over covered texts | -29.8% | -13.3% | +3.2% | +24.8% +/-7.8% |

At 0% coverage every merge is blink-8M alone, -0.5%.

- During the switch-over, the safest answer is blink-8M alone, or RRF of the
  disjoint lists, until granite covers about 75%. A summed RRF over one full
  list and one partial list favours the texts in both, so it only helps once
  granite covers nearly everything.
- At 100% coverage the blink-plus-granite fusion is above granite in every
  English class but Q (K 0.480 against 0.447; Q 0.019 against 0.023), and
  on real known items best in three of six cells and within the intervals
  in the rest (section 5.3). On the sessions' own prompts it shares 0.621
  of granite's top 10.
- Its query cost is one blink-8M embedding and one more scan of blink's
  codes; neither was timed here.

## 7. Semantic leg

Query embedding, binary scan and int8 rescoring over S3's random-vector
stores ([S3](7141-67-s3-query-path.md)). The candidate depth is the one the
session commander gave this mission from 7141-67's work, k = clamp(400 x (N /
20,000)^(2/3), 400, 1,000), which is 1,000 at all four sizes (84,000 gives
1,041 before the clamp); RFC-0012's REQ-SRC-155 still reads 400 until S4 sets
it, and the 1,000 cap appears in no note on `main`. Variants as S3's: one
thread or four workers, int8 rows read from disk or held resident. Three
processes per cell, 14 warm queries each at k = 1,000 and 15 at k = 400; ms,
median over the three processes of each process's p50 / p95 (verified,
`$W/session-ddbc-3-ref/runs/s3-main-summary.txt`).

| Vectors (transcript) | Variant | Embed p50 / p95 | Scan p50 / p95 | Rescore p50 / p95 | Total p50 | Total p95 |
|----------------------|---------|-----------------|----------------|-------------------|----------:|----------:|
| 84,000 (corpus, 2.16 GB) | 1t-read | 18.9 / 39.1 | 2.14 / 2.46 | 2.90 / 3.64 | 24.0 (23.4-24.6) | 44.6 (41.7-45.2) |
| 84,000 | 4w-resident | 19.0 / 37.0 | 0.65 / 1.83 | 2.90 / 3.15 | 22.4 (22.1-22.4) | 40.6 (40.4-42.9) |
| 370,000 (10 GB) | 1t-read | 18.9 / 37.1 | 8.58 / 9.90 | 3.10 / 14.5 | 33.4 (32.7-35.3) | 49.0 (48.7-53.6) |
| 370,000 | 4w-resident | 19.3 / 39.7 | 1.98 / 5.44 | 3.18 / 5.64 | 24.1 (23.7-25.4) | 45.7 (42.3-46.1) |
| 1,900,000 (50 GB) | 1t-read | 20.3 / 42.1 | 48.8 / 61.7 | 3.64 / 12.6 | 72.4 (71.3-72.7) | 109 (96.0-122) |
| 1,900,000 | 1t-resident | 19.1 / 37.7 | 30.4 / 33.1 | 3.54 / 3.90 | 52.5 (52.4-53.9) | 73.9 (72.9-74.7) |
| 1,900,000 | 4w-read | 20.2 / 38.5 | 17.1 / 18.5 | 3.67 / 3.95 | 40.8 (40.0-41.0) | 60.4 (59.5-63.7) |
| 1,900,000 | 4w-resident | 20.0 / 38.8 | 8.32 / 18.8 | 3.64 / 3.95 | 34.5 (31.5-37.7) | 51.7 (49.4-54.9) |
| 5,000,000 (128 to 143 GB) | 1t-read | 21.0 / 40.4 | 129 / 144 | 4.36 / 13.9 | 161 (154-163) | 181 (179-192) |
| 5,000,000 | 1t-resident | 20.0 / 38.8 | 82.0 / 88.2 | 3.89 / 4.27 | 106 (103-108) | 125 (122-132) |
| 5,000,000 | 4w-read | 21.1 / 40.9 | 43.5 / 54.3 | 4.04 / 4.69 | 70.1 (65.3-70.7) | 96.5 (90.8-99.5) |
| 5,000,000 | 4w-resident | 20.6 / 41.0 | 22.6 / 24.9 | 4.12 / 4.39 | 46.9 (44.6-48.4) | 69.0 (64.0-70.1) |

- At 84,000 and 370,000 vectors the other variants lie between the two rows
  shown (the summary file holds all sixteen).
- **k = 400** totals are 0.6 to 7 ms below k = 1,000 at p50 at every size
  (5,000,000, 1t-read 154 / 179; 4w-resident 44.9 / 64.1): rescoring 1,000
  int8 rows
  costs 3 to 4 ms here.
- **S4's uncapped depth**, D = max(400, 400 x (N / 20,000)^(2/3)) with no cap
  (S4 lines 475 to 476): 1,041, 2,798, 8,328 and 15,874. At 5,000,000 it
  costs 206 / 233 ms on one thread reading and 104 / 121 ms with four workers
  and resident codes. Which formula RFC-0012 takes is open (section 10).
- **Query embedding** by input length (special tokens included), p50 / p95:
  6 to 8 tokens 10.8 / 11.9 ms, 12 to 16 tokens 19.8 / 22.2, 24 to 32 tokens
  36.7 / 40.7.
- **Cold start** in the query process: Node start 31 to 36 ms, model load 528
  ms (496-622), ready 557 to 632 ms; ready plus the first query (k = 1,000)
  601 to 630 ms up to 370,000 vectors, 657 to 660 ms at 1,900,000, 670 to 761
  ms at 5,000,000.
- All 72 processes returned the same top 50 for each query, variant and depth
  of a size.
- S3's Mac run 2 ran at load 7.6 to 10.3; these runs, at 3.5 to 4.0, embed a
  6 to 8 token query in 10.8 ms against S3's 12.7.

## 8. Keyword leg

First page (`LIMIT 50`) of S8's four keyword queries
([S8](7141-67-s8-background-indexing.md) section 2) over synthetic libraries
of S8's records at S3's sizes (one record per vector), with RFC-0002's
`record_fts` table, after `optimize`. Fifteen rounds per process, three
processes per library; ms, median over processes of each process's p50 / p95
(verified, `$W/session-ddbc-3-ref/runs/kw-main-summary.txt`).

| Records | Query | Matches | Warm p50 | Warm p95 |
|--------:|-------|--------:|---------:|---------:|
| 84,000 | rare token | 4 | 0.08 | 0.10 |
| 84,000 | common token, ranked | 64,808 | 26.8 | 29.5 |
| 84,000 | common token, newest first | 64,808 | 0.05 | 0.07 |
| 84,000 | prefix, ranked | 68,890 | 41.4 | 44.2 |
| 370,000 | rare token | 7 | 0.10 | 0.33 |
| 370,000 | common token, ranked | 285,458 | 125 | 129 |
| 370,000 | common token, newest first | 285,458 | 0.07 | 0.08 |
| 370,000 | prefix, ranked | 303,271 | 189 | 196 |
| 1,900,000 | rare token | 7 | 0.11 | 0.36 |
| 1,900,000 | common token, ranked | 1,467,175 | 652 | 670 (667-891) |
| 1,900,000 | common token, newest first | 1,467,175 | 0.08 | 0.12 |
| 1,900,000 | prefix, ranked | 1,559,468 | 971 | 1,000 (992-1,172) |
| 5,000,000 | rare token | 7 | 0.11 | 0.34 |
| 5,000,000 | common token, ranked | 3,858,723 | 1,708 | 1,732 |
| 5,000,000 | common token, newest first | 3,858,723 | 0.08 | 0.10 |
| 5,000,000 | prefix, ranked | 4,103,741 | 2,554 | 2,623 |

| Records | On disk after `optimize` | Synthetic text | Build | `optimize` | Query process RSS |
|--------:|-------------------------:|---------------:|------:|-----------:|------------------:|
| 84,000 | 45.8 MB | 119 MB | 2.1 s | 0.29 s | 92 MB |
| 370,000 | 184 MB | 526 MB | 10.4 s | 1.1 s | 98 MB |
| 1,900,000 | 938 MB | 2.70 GB | 62 s | 5.7 s | 434 MB |
| 5,000,000 | 2.47 GB | 7.12 GB | 178 s | 15.5 s | 552 MB |

- Ranked queries cost about 0.44 us and prefix queries about 0.62 us per
  matching record (estimate, a linear fit): a ranked common token passes 500
  ms near 1.45 million records and a prefix near 1.0 million.
- These are library-wide queries. RFC-0001's REQ-UI-032 times a
  100,000-record session, which lies between the first two sizes: ranked and
  prefix queries about 30 to 60 ms there (estimate). Painting and IPC were
  not measured.
- The libraries hold no vector tables; that saves about 2 GB and build time
  at 5,000,000 records and is not expected to change keyword timings
  (inferred).

## 9. Rendering a 100,000-record session

RFC-0001's REQ-UI-009, 032, 105 and 114 with
[7141-65's spike](7141-65-100k-rows.md), unchanged (`spikes/rows/` and its
prebuilt renderer from worktree `4647-4-rows`): Electron 45.6.2 (Chromium
156.0.8078.129, Node 24.23.0, SQLite 3.54.1; archive SHA-256
`6b09fcc6...4f50d`, matching its `.sha256` file), GPU compositing on, content
area 1280 by 800 CSS px, device pixel ratio 2, Electron's `displayFrequency`
120.0 Hz. The session is the runners' (seed 4647, SHA-256
`ea870483...4117c`; line sizes p50 1,700 B, p99 70,440 B, ten 2,000,000-byte
lines) in a 936 MB library. Three repeats on 2026-12-10, 00:54 to 01:03Z, each
one discarded launch and then five; a repeat's figure is the median of its
five launches, and the table gives the median of the three repeats with
their range. The one-minute load was 1.7 to 3.5 at each start. All repeats
ran traced, so one protocol covers the four requirements; the open and the
searches are timed outside the trace (verified,
`$W/session-ddbc-4-ui/out/`).

| Requirement | Measure | Mac | Threshold |
|-------------|---------|----:|----------:|
| REQ-UI-009 | open to rows painted with gutters and band | 185 ms (184-187) | 1 s |
| REQ-UI-105 | main-thread work per frame, p95, 10 s scroll at 5,000 px/s from the top | 0.6 ms (0.6-0.6) | 16 ms |
| REQ-UI-105 | the same, scrolling through a 2 MB line | 0.6 ms (0.6-0.6) | 16 ms |
| REQ-UI-114 | compositor's dropped frames, scroll from the top | 2 of about 1,200, 0.17% (1-2) | 1% |
| REQ-UI-114 | the same, through the 2 MB line | 1, 0.08% (1-2) | 1% |
| REQ-UI-032 | rare token, first 50 results painted | 4.6 ms (3.8-4.9) | 500 ms |
| REQ-UI-032 | common token | 9.7 ms (5.7-10.1) | 500 ms |
| REQ-UI-032 | prefix | 16.9 ms (10.7-17.6) | 500 ms |

- **Frames**: the `requestAnimationFrame` interval was 8.3 ms at p50 and 8.9
  to 9.0 ms at p95, about 1,200 frames per scroll; the longest frame's work,
  median over repeats, was 10.7 ms from the top (12.5 ms at most in any
  launch) and 3.8 ms through the 2 MB line. Intervals over 1.5 times the
  median: 0 to 2 per scroll. The band disagreed with the DOM in one frame of
  3 of the 30 scrolls, all from the top, at a half-pixel offset, the tie
  7141-65 says needs rounding to whole device pixels; the other scrolls
  matched in every frame.
- **Partial frames**: Chromium's trace also marks 115 to 685 frames per
  scroll as presented partially, with pipeline latency 20 ms at p95; every
  frame was presented. Whether a partial frame should count against
  REQ-UI-114 is unknown; the table counts dropped frames only, as 7141-65
  did.
- **Against the runners**: the open took 185 ms here against 304 to 312 ms
  on the runners, and the warm-up launch showed no multi-second start delay.
  One repeat's searches ran about 40% faster than the other two, at no lower
  load; the cause is unknown.
- At 120 Hz, REQ-UI-105's 16 ms is two frames; a budget of one frame, 8.3
  ms, is also met by the 0.6 ms p95.

## 10. For RFC-0012 and RFC-0001

Offered, not adopted; the RFC owners decide.

- **blink-8M** (RFI 7141-126): a proposal to bundle blink-8M as the first
  index of very large libraries, answering alone until granite covers about
  75%, then fused with granite by RRF, keeping blink's vectors as int8 rows.
  Adoption needs its licence read, a tool evaluation, a pin, its size in the
  app, a mirror under D7141-106 and D7141-111, and a decision; its
  cross-language failure needs a decision of its own (sections 5, 6).
- **Reference numbers** for targets on the reference machine: the semantic
  leg's p95 to 5,000,000 vectors (section 7), model load and first query
  (sections 4, 7), embedding rates and first-build times at the worker rule
  (sections 3, 4), and the rendering figures (section 9). Sent to missions
  7141-75 (RFC-0012), 7141-76 and 7141-83 (RFC-0001) and the session
  commander on 2026-12-10.
- **Keyword target**: library-wide ranked and prefix queries need a bound
  before the keyword leg meets 500 ms beyond about one million records, for
  example a candidate cap, a session scope, or newest-first order for very
  common terms (section 8).
- **Candidate depth**: whether the 1,000 cap or S4's uncapped formula holds
  is open; on this Mac the uncapped depth costs about 50 ms at p50 at
  5,000,000 vectors (section 7).
- **Frame budget**: REQ-UI-105's 16 ms assumes a 60 Hz display; this Mac runs
  at up to 120 Hz. A target set here should state the rate the run records
  (sections 2, 9).

## 11. Not run

- The search legs inside the app: section 9's searches ran in the spike's
  unranked FTS5 path over one session, not RFC-0012's search process, and
  sections 7 and 8 time the legs without painting or IPC.
- Electron's utility process for embedding; a cold page cache; the
  12,000,000-vector store; k = 100.
- blink-8M's own vector counts per GB and its query cost in the fused
  design; a labelled real-query set; a time-ordered first pass.

## Sources

Read or run 2026-12-09 and 2026-12-10.

| Topic | Source |
|-------|--------|
| Speed, load, projections | `$W/session-ddbc-1-spd/`: `run-all.sh`, `h/s2/s2-bench.ts`, `h/s2/pool-bench.ts`, `h/analyze.ts`; `runs/driver.log`, `runs/ledger.tsv`, `runs/ddbc-1-speed-tables.md`, `runs/rep1rr-g-p8x1.log` |
| Quality, first pass | `$W/session-ddbc-2-qua/`: `spike/quality.ts`, `spike/real-quality.ts`; `runs/quality-syn-v2.log`, `data/quality-syn.json`, `runs/real-quality.log`; S4's data in `.scratch/session-43b2-4-s4/` |
| Query path | `$W/session-ddbc-3-ref/`: `tools/ref-driver.ts`, `tools/kw-build.ts`, `tools/kw-query.ts`; `runs/s3-main-summary.txt`, `runs/s3-deep-summary.txt`, `runs/kw-main-summary.txt`, `runs/mac-env.txt` |
| Rendering | `$W/session-ddbc-4-ui/`: `repeat.sh`, `aggregate.py`; `out/rep-{1,2,3}.log`, `out/rep-N/run-K.json`, traces `out/rep-N/trace-run-K-*.json`; 7141-65's `spikes/rows/` in worktree `.scratch/worktrees/4647-4-rows` |
| Display rate | AppKit `NSScreen.mainScreen` `maximumFramesPerSecond`, `minimumRefreshInterval`, `maximumRefreshInterval`, read with `osascript -l JavaScript` |
| Earlier spikes | [S1](7141-67-s1-wasm-runtime.md), [S2](7141-67-s2-throughput.md), [S3](7141-67-s3-query-path.md), [S4](7141-67-s4-code-quality.md), [S6](7141-67-s6-corpus-counts.md), [S8](7141-67-s8-background-indexing.md) |
| viewsesh | [research 7141-61](7141-61-search-research.md) section 4; [RFC-0012](../../rfcs/0012-search.md); [RFC-0001](../../rfcs/0001-architecture.md) "Reference machine", REQ-UI-009, 032, 105, 114; [decisions](../decisions.md) D7141-029, 088, 106, 109, 111, 149 and 150 |

## Verification

Independent evidence review and doc review ddbc-5-review, 2026-12-10, of
v1.0 against the logs and the documents on `main`
([PR #49 comment](https://github.com/nobul-tech/viewsesh/pull/49#issuecomment-7571425217)):
102 claims, 81 confirmed, 14 refuted, 7 unverifiable. v1.1 corrects 13 of the
refuted claims in place:

- Section 1: the -0.5% is over all 1,830 queries, the 40 foreign ones
  included; the English figure is added. The fused design is best in three
  of six known-item cells, not "best or tied". Dropped frames read "at most
  3", the largest launch count.
- Section 2: the hand rerun at about 00:48Z and the ungated keyword builds
  are named.
- Sections 3 and 4: the eight-worker granite row (64-token range, CPU /
  wall), its pool memory (5.5 to 5.6 GB) and the one-thread query process's
  RSS (to 1.13 GB) are corrected; the 1.86 gain names its baseline; the
  vectors per GB cite S2.
- Section 6: the fusion is below granite in class Q.
- Sections 7 and 8: "ready" spans 557 to 632 ms; the k = 400 saving holds at
  p50; S8's queries are in its section 2; a section reference is fixed; the
  candidate depth's source is named, since the 1,000 cap is in no note on
  `main` and RFC-0012's REQ-SRC-155 still reads 400.
- Section 9: the band disagreed with the DOM in one frame of 3 scrolls; the
  fast searches are not tied to a repeat; the longest frame's maximum is
  given.

Not applied: the reviewer read REQ-UI-114's rows as 0 (0-1) and 1 (1-1).
Those are the `requestAnimationFrame` interval counts, which section 9's
bullet gives; the table counts the compositor's dropped frames from the
trace, whose repeat medians are 2, 2 and 1 from the top and 2, 1 and 1
through the 2 MB line (`aggregate.py` over `out/rep-1` to `rep-3`, re-run
by the mission). Unverifiable as logged: the AppKit display values, the
seed of the random half, the 1,000 cap's source, the keyword rounds per
process, the session and archive SHA-256s with the library size, the
rendering start loads and the partial-frame counts, which are in the traces
only.
