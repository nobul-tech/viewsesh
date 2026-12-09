# Spike S3: the semantic query path end to end, and where exact scan stops

**Intent**: **Purpose**: Answer spike S3 of
[research 7141-61](7141-61-search-research.md) (section 14), "Query
embedding plus binary scan and rescoring end to end on the reference
runner", against RFC-0001 REQ-UI-032 and RFC-0002 REQ-SEC-060, and the
query-time and index-size half of the session commander's scale question:
where a binary scan stops meeting 500 ms and an approximate index is
needed. **Scope**: random vectors and synthetic queries, 84,000 to
12,000,000 vectors, the reference runner and this Mac, 2026-12-09. NOT
retrieval quality (S4), build time (S2), queries during indexing (S8).
NOT an RFC: section 7 proposes text. **Audience**: Orchestrator
7141-67-search-spikes and session commander 7141, who writes RFC-0012.

v1.3 (2026-12-09): doc review ade7-2-s3-docrev (wrapping, harness paths,
wording; no figure changed). v1.2: evidence review round 2: the gap between
runner VMs is not put down to the CPU alone, the IVF total, the half-budget
caveat on the 2,000,000 limit, nits. v1.1: evidence review ade7-1-s3-evidence
found that each query of runs 1 and 2 fetched the int8 rows for k = 100, 400
and 1,000 in turn, so the larger depths re-read cached rows and their totals
were optimistic. Run 3 fetches one depth per query; its numbers replace runs
1 and 2 for every total, threshold and proposal; counts, labels and sizes
corrected. v1.0, mission 43b2-3-s3-query (7141-67).

Conventions:

- **Labels**: **verified** (run here), **inferred** (reasoned from
  verified figures, not run), **unknown**.
- **Requirements as read.** REQ-UI-032 asks for the first 50 results
  painted within 500 ms on the reference machine for keyword queries,
  with a 100,000-record session open. This note applies its 500 ms to
  semantic search over the whole library, as the session commander's
  question does. REQ-SEC-060 stops any search after 2 s.
- **Harness**: `spike/search/s3/` on branch
  `docs/7141-67-search-spike-runs-s3`, never merged, on S1's harness
  (`spike/search/embed.ts`, `spike/search/synthetic.ts`). `$S` is the
  mission's scratch directory (`.scratch/session-43b2-3-s3/`), which holds
  every log named below.
- **Variants**: `1t-read` (one thread, binary codes read from `node:sqlite`
  on every query, under `node --permission`: the CLI's path); `1t-resident`
  (one thread, codes loaded into memory once, `--permission`); `4w-read` and
  `4w-resident` (the scan split over four worker threads, without
  `--permission`, as the app's utility process could run it). Query
  embedding always runs on one thread.
- **Scale**: 35,000 to 39,000 vectors per GB of transcript, derived from
  S6's 75,000 to 84,000 vectors for the 2.16 GB corpus
  ([S6](7141-67-s6-corpus-counts.md) section 1, an estimate from eight
  sessions). So 370,000 vectors stand for 10 GB, 1,900,000 for 50 GB,
  5,000,000 for 128 to 143 GB and 12,000,000 for 308 to 343 GB.
- **p50 and p95**: nearest rank. In run 3 each process runs 24 queries
  whose rescoring depth rotates in blocks of three (400, 100, 1,000); the
  first, at k = 400, is the cold one. A warm cell holds 24 queries at
  k = 400, 27 at k = 100 and 18 at k = 1,000 (three processes), so a p95
  is the second-highest or highest value: one slow query moves it. The
  warm k = 400 set has two 8-token queries per process and three each of
  16 and 32 tokens, as the cold query is one of its 8-token ones.

## 1. Answer: pass; exact scan good to about 5 to 8 million vectors

**S3 passes** on the reference runner (verified, run [48404154915][run3], two
`ubuntu-24.04` VMs; runs 1 and 2, on an earlier harness, agree that S3 passes:
section 3). The whole path (embed a 6- to 32-token query with
granite-embedding-97m-multilingual-r2 at one thread, take its binary code,
scan the codes read from `node:sqlite` BLOBs, rescore the top 400 with int8
vectors from the database, return the top 50) takes, warm, at p95
(VM 1 / VM 2):

| Content | Vectors | One thread, codes read per query | Four workers, codes in memory |
|---------|--------:|---------------------------------:|------------------------------:|
| the corpus (2.16 GB) | 84,000 | 78 / 82 ms | 84 / 89 ms |
| 10 GB | 370,000 | 108 / 113 ms | 97 / 95 ms |
| 50 GB | 1,900,000 | 210 / 179 ms | 126 / 166 ms |
| 128 to 143 GB | 5,000,000 | 383 / 331 ms | 208 / 187 ms |
| 308 to 343 GB | 12,000,000 | 764 / 699 ms | 329 / 312 ms |

1. **REQ-UI-032 (500 ms).** The semantic stage fits with two to six times
   headroom at v0.1's tens of gigabytes (D7141-114). The 500 ms covers
   painting too, which S3 did not measure, and keyword search shares the
   budget.
2. **REQ-SEC-060 (2 s).** Every warm query finished within 0.86 s in run 3
   (the slowest, 852 ms, at 12,000,000 vectors, one thread reading, k = 1,000).
   Cold cases can pass 2 s (finding 4).
3. **Where exact scan stops** (least-squares fit of the p95 at k = 400,
   section 5). One thread reading per query crosses 500 ms at 7.2 / 8.2
   million vectors (186 to 233 GB of transcript). Runs 1 and 2, on two
   other VMs, give about 4.9 and 5.0 million once their fetch is corrected
   (inferred, section 3). One thread with codes in memory: 11.1 / 14.8
   million (284 to 424 GB). Four workers with codes in memory: 20.0 / 22.4
   million (514 to 639 GB). An approximate index is needed for hundreds of
   gigabytes; IVF fits the decisions better than HNSW (section 6).
4. **Conditions** (verified unless marked):
   - **Load the model before the first query.** Loading granite-97m
     takes 1.17 to 1.42 s on run 3's VMs and up to 1.76 s on run 2's
     (medians). Process start to the first results, one thread, is 1.44 /
     1.39 s at 84,000 vectors, 1.51 / 1.51 s at 370,000 and 2.07 / 1.96 s
     at 1,900,000, so a search that loads the model reaches 2 s at about
     50 GB.
   - **A cold page cache** makes the first one-thread query read every
     code from disk: 1.09 / 1.41 s at 5,000,000 vectors, 2.37 / 3.24 s at
     12,000,000 (0.88 / 2.33 s on four workers). Loading the codes into
     memory takes 2.05 / 2.92 s at 12,000,000 on one thread and 0.69 /
     2.23 s on four workers; doing that in the background, off the query
     path, would avoid the cold read (inferred: not run).
   - **Rescoring depth 400.** Rescoring reads k int8 rows at random. On
     the runner, whose page cache was dropped before each process, the
     warm fetch took 2.0 to 21 ms for 100 rows, 8.9 to 64 ms for 400 and
     28 to 164 ms for 1,000 (p50); on the Mac, with the file cached, 0.4 to
     0.6, 1.4 to 1.9 and 3.4 to 13 ms.
5. **Same results everywhere.** All 360 query processes of the six logs
   (four runner VMs and two Mac runs; 72 per count, all four variants)
   returned the same top 50 for each query and depth they ran (top-50
   hashes equal, `s3-report.ts` over all six logs). Exact search over the
   same stored vectors gives one ranking on both platforms tested.
6. **Size.** The store takes 459 bytes per vector on disk (48.1 for the
   packed binary code, 410.7 for the int8 row), about 16 to 18 MB per GB
   of transcript: 170 MB at 10 GB, 872 MB at 50 GB, 5.5 GB at 12,000,000
   vectors. Codes held in memory take 48 bytes per vector (576 MB at
   12,000,000).
7. **Memory.** A one-thread process's resident set is 0.83 to 0.97 GB up
   to 370,000 vectors, most of it the WebAssembly model runtime (inferred:
   it barely moves with the count), 1.05 to 1.18 GB on four workers, and
   1.8 to 2.0 GB at 12,000,000 vectors on four workers with codes in
   memory.

## 2. What ran

### Machines and software

| Item | Reference runner | This Mac |
|------|------------------|----------|
| Machine | GitHub `ubuntu-24.04`, image 20261129.29.1, Ubuntu 24.04.5, 4 vCPU, 16 GB. Run 3: Intel Xeon 6975P-C (VM 1), AMD EPYC 9V45 (VM 2). Runs 1 and 2: AMD EPYC 9V74, EPYC 7763 | Apple M5 Max (18 cores), 128 GB, macOS 27.0.1 (26A434) |
| Node | 24.22.3 (`actions/setup-node`) | 24.22.3 (S1's checked archive) |
| SQLite (`node:sqlite`) | 3.54.1 | 3.54.1 |
| Page cache | dropped before each query process (`sudo -n`) | not dropped (no `sudo`); the database files stayed cached |
| Load (one-minute average before each process) | run 3: 0.36 to 2.97 (VM 1), 0.44 to 2.92 (VM 2) | 7.60 to 10.3 (median 9.52) in Mac run 2: other delegates ran work |
| Runs | [48404154915][run3], head `7d0194d`, jobs 21:00 to 21:09Z; earlier harness: [48389150314][run1] (`fef74a5`), [48399861192][run2] (`4bc21a6`) | `$S/runs-mac-2.log` (one depth per query); `$S/runs-mac-1.log` (earlier harness) |

Packages and model are S1's pins, read from its copies on the Mac and
fetched by its SHA-256-checking script on the runner (S1 note section 2):
`onnxruntime-web` 1.31.1 and `@huggingface/tokenizers` 0.2.0 (S1's
lockfile); `onnx-community/granite-embedding-97m-multilingual-r2-ONNX` at
`536a9f241cb3f02a9c5995a1e708c784bd274859`, `onnx/model_int8.onnx`
(SHA-256 `704c1ebca5fbb7cd83ced41827658ac4c9990c64f7f2874d22b78044e5022e22`)
and `tokenizer.json`
(`51947676cae1f991fa51c6b9a24e14ee5460e5f0b9f692f13bb3159829d1592a`). This
mission downloaded nothing.

### The store

`s3-build.ts` writes one database per count, in WAL mode, page size 4096,
as research 7141-61 section 7 proposes:

```text
code_block(block INTEGER PRIMARY KEY, first_id, n, codes BLOB)  -- 4,096 codes of 48 bytes per BLOB
vec_i8(id INTEGER PRIMARY KEY, v BLOB)                           -- one 384-byte int8 vector per row
meta(key TEXT PRIMARY KEY, value)
```

Vectors are seeded random int8 values (xorshift32, seed 7141); a code bit
is set where the value is above zero. Every build wrote files and tables
of the same size on every machine. A product table would also key each
vector by record or chunk and model ID (not built).

### The query (`s3-query.ts`)

One process per run. It loads the model (`numThreads = 1`), opens the
database read-only, loads the codes or starts the workers, then embeds 24
synthetic queries of 8, 16 and 32 input tokens in turn (`makeText`, seeds
71410300 to 71410323; 6 to 32 tokens with the two special tokens). Per
query, timed apart:

| Stage | What it times |
|-------|---------------|
| Embed | tokenize, run the model, CLS pooling, L2 normalisation |
| Read | `SELECT codes FROM code_block` over every block (read variants) |
| Scan | Hamming distance to every code, with a histogram of distances |
| Select | the top 1,000 by (distance, id) from the histogram threshold; on workers, the slowest worker's selection plus the merge |
| Scan stage | read, scan and select together (wall time on workers) |
| Fetch | the query's k int8 rows by `SELECT v FROM vec_i8 WHERE id = ?`, in id order |
| Score | dot product of the float32 query with each int8 row; top 50 by (score, id) |

Total = embed + binary code + scan stage + fetch + score, for the one
depth the query ran. `s3-check.ts` compared every kernel with a naive
oracle on the smallest store (stored codes, Hamming distances, top k for
k = 1, 50, 100, 400 and 1,000 over 20 random queries, the four-way merge
over whole code blocks as the workers split them, rescoring): it passed
in every run on both machines.

### Command lines

Runner, from `.github/workflows/spike-search-s3.yml` (two jobs, `vm` 1
and 2):

```sh
node spike/search/s3/s3-runner.ts --models-dir "$RUNNER_TEMP/models" \
  --work-dir "$RUNNER_TEMP/s3" --label "ubuntu-24.04-vm<n>" --reps 3 \
  --queries 24 --delete-after
```

The Mac ran the same runner (`$S/mac-run.sh`) without `--delete-after`,
with `SPIKE_NODE_MODULES` pointing at S1's npm tree. The runner starts
each `1t` variant as `node --permission --allow-fs-read=<harness>
--allow-fs-read=<models> --allow-fs-read=<work dir> s3-query.ts ...`, and
each `4w` variant without `--permission`. Summaries:
`node spike/search/s3/s3-report.ts <log>...`.

## 3. Results on the reference runner

### Warm queries, run 3

VM 1 (Xeon 6975P-C), p50 / p95 in ms; in brackets the range of the three
processes' p50s.

| Vectors | Variant | Embed | Read | Scan | Select | Scan stage | Fetch k=100/400/1000 (p50) | Total k=100 | Total k=400 | Total k=1000 |
|--------:|---------|------:|-----:|-----:|-------:|-----------:|------------------------:|------------:|------------:|-------------:|
| 84,000 | 1t-read | 23.5 / 41.4 | 1.31 / 2.43 | 2.26 / 2.65 | 0.31 / 0.45 | 3.95 / 5.53 | 2.44 / 9.02 / 34.0 | 29.3 / 43.6 [28.1-30.8] | 37.8 / 77.8 [37.4-39.9] | 69.6 / 101 [62.7-79.2] |
| 84,000 | 1t-resident | 23.4 / 46.2 | - | 2.45 / 3.54 | 0.33 / 0.47 | 2.83 / 4.05 | 2.60 / 10.0 / 35.6 | 29.4 / 43.8 [27.1-32.5] | 37.8 / 78.8 [37.7-40.9] | 57.0 / 90.7 [63.6-64.5] |
| 84,000 | 4w-read | 22.3 / 40.0 | 0.71 / 1.63 | 1.25 / 3.44 | 0.46 / 1.07 | 2.92 / 7.39 | 2.72 / 9.12 / 27.7 | 27.5 / 42.3 [26.8-29.9] | 35.9 / 81.7 [36.0-36.6] | 55.3 / 87.5 [63.0-63.9] |
| 84,000 | 4w-resident | 22.4 / 39.4 | - | 1.26 / 1.96 | 0.44 / 1.55 | 2.06 / 5.15 | 1.97 / 8.92 / 27.9 | 26.7 / 39.7 [25.6-27.0] | 33.8 / 83.9 [33.7-34.4] | 54.3 / 89.2 [59.2-62.6] |
| 370,000 | 1t-read | 23.2 / 40.5 | 4.94 / 10.9 | 9.90 / 13.5 | 0.71 / 1.39 | 15.5 / 24.0 | 7.48 / 33.6 / 77.8 | 54.0 / 95.2 [50.5-55.2] | 72.8 / 108 [68.6-78.2] | 120 / 172 [114-132] |
| 370,000 | 1t-resident | 22.8 / 41.2 | - | 10.3 / 13.2 | 0.67 / 0.86 | 11.0 / 14.0 | 7.05 / 27.9 / 72.9 | 41.5 / 66.5 [40.3-42.3] | 62.8 / 91.4 [62.0-64.5] | 107 / 141 [107-118] |
| 370,000 | 4w-read | 23.6 / 46.6 | 3.25 / 7.01 | 4.81 / 10.3 | 0.71 / 2.84 | 10.3 / 16.1 | 7.00 / 29.7 / 75.0 | 41.8 / 58.7 [39.2-46.4] | 63.2 / 104 [58.5-67.4] | 109 / 138 [106-125] |
| 370,000 | 4w-resident | 22.9 / 40.6 | - | 4.89 / 9.21 | 0.64 / 2.89 | 5.90 / 11.5 | 7.36 / 28.5 / 73.5 | 35.9 / 49.4 [35.8-36.9] | 58.7 / 96.8 [58.0-60.5] | 106 / 135 [105-114] |
| 1,900,000 | 1t-read | 24.0 / 39.7 | 29.8 / 53.5 | 59.8 / 66.0 | 6.48 / 18.0 | 102 / 124 | 10.6 / 40.2 / 90.8 | 139 / 155 [137-149] | 165 / 210 [165-167] | 221 / 243 [216-226] |
| 1,900,000 | 1t-resident | 24.1 / 41.2 | - | 66.2 / 69.2 | 2.85 / 3.42 | 69.1 / 72.1 | 8.59 / 34.1 / 86.0 | 101 / 115 [100-102] | 127 / 158 [126-132] | 180 / 199 [178-183] |
| 1,900,000 | 4w-read | 23.7 / 41.9 | 12.0 / 27.6 | 23.8 / 45.3 | 2.32 / 7.40 | 39.1 / 69.3 | 9.72 / 35.7 / 88.3 | 76.7 / 97.7 [70.7-78.5] | 101 / 159 [101-102] | 157 / 180 [154-161] |
| 1,900,000 | 4w-resident | 24.9 / 43.9 | - | 25.1 / 39.2 | 1.54 / 3.74 | 27.6 / 42.2 | 8.94 / 35.0 / 84.5 | 67.9 / 79.3 [65.0-71.2] | 90.3 / 126 [86.6-96.8] | 141 / 158 [135-145] |
| 5,000,000 | 1t-read | 23.6 / 41.9 | 91.6 / 129 | 168 / 176 | 10.3 / 37.7 | 275 / 333 | 11.8 / 40.2 / 98.3 | 306 / 402 [302-334] | 345 / 383 [334-369] | 396 / 475 [390-448] |
| 5,000,000 | 1t-resident | 23.4 / 40.3 | - | 160 / 174 | 6.65 / 7.49 | 166 / 181 | 9.40 / 39.0 / 95.8 | 201 / 214 [194-205] | 231 / 271 [227-232] | 288 / 333 [274-314] |
| 5,000,000 | 4w-read | 23.3 / 40.1 | 36.4 / 53.7 | 63.3 / 76.0 | 4.38 / 12.9 | 101 / 121 | 10.2 / 37.6 / 93.1 | 136 / 162 [132-138] | 167 / 230 [160-172] | 229 / 245 [225-233] |
| 5,000,000 | 4w-resident | 23.5 / 42.6 | - | 65.5 / 96.2 | 3.11 / 4.41 | 68.7 / 101 | 10.7 / 40.9 / 104 | 103 / 126 [99.9-110] | 144 / 208 [133-145] | 197 / 221 [194-206] |
| 12,000,000 | 1t-read | 24.7 / 41.2 | 219 / 243 | 400 / 407 | 28.9 / 44.2 | 649 / 674 | 13.4 / 45.4 / 119 | 687 / 726 [678-689] | 718 / 764 [717-722] | 795 / 831 [792-811] |
| 12,000,000 | 1t-resident | 23.9 / 43.2 | - | 409 / 428 | 16.5 / 21.3 | 427 / 447 | 10.7 / 42.7 / 109 | 467 / 497 [435-470] | 486 / 534 [438-504] | 561 / 627 [556-568] |
| 12,000,000 | 4w-read | 23.4 / 41.0 | 83.3 / 130 | 151 / 166 | 14.5 / 20.9 | 239 / 297 | 11.0 / 44.4 / 112 | 274 / 329 [260-276] | 308 / 399 [297-355] | 373 / 466 [373-407] |
| 12,000,000 | 4w-resident | 23.2 / 41.6 | - | 157 / 177 | 6.78 / 9.94 | 164 / 183 | 10.5 / 43.1 / 108 | 199 / 218 [193-204] | 233 / 329 [226-241] | 305 / 332 [302-316] |

VM 2 (AMD EPYC 9V45), total p95 in ms at k = 100 / 400 / 1,000:

| Vectors | 1t-read | 1t-resident | 4w-read | 4w-resident |
|--------:|--------:|------------:|--------:|------------:|
| 84,000 | 43.2 / 81.9 / 115 | 39.5 / 91.7 / 112 | 34.8 / 87.1 / 116 | 33.2 / 89.1 / 115 |
| 370,000 | 67.5 / 113 / 181 | 43.4 / 86.5 / 158 | 49.7 / 91.1 / 198 | 41.8 / 95.1 / 159 |
| 1,900,000 | 126 / 179 / 237 | 88.2 / 147 / 215 | 74.4 / 138 / 213 | 85.9 / 166 / 227 |
| 5,000,000 | 284 / 331 / 386 | 161 / 223 / 294 | 134 / 197 / 495 | 95.2 / 187 / 221 |
| 12,000,000 | 639 / 699 / 852 | 351 / 420 / 552 | 253 / 341 / 521 | 221 / 312 / 358 |

Scoring 1,000 int8 rows took 0.51 to 0.99 ms (p50) in every cell of
both VMs. The one-thread scan over codes in memory costs 34 ns per vector
at 12,000,000 on VM 1 (409 ms) and 24 ns on VM 2 (290 ms), against 17 ns
on the loaded Mac and the 13.6 ns research 7141-61 section 7 measured on
one M5 Max core with its own kernel. Reading the codes from SQLite adds
219 ms (VM 1) and 172 ms (VM 2) for 577 MB at 12,000,000.

### Query embedding

Warm, one thread, p50 / p95 in ms:

| Input tokens | VM 1 | VM 2 | Mac (run 2) | Queries per machine |
|-------------:|-----:|-----:|------------:|--------------------:|
| 6 to 7 | 15.8 / 20.2 | 10.2 / 12.0 | 12.7 / 14.4 | 420 |
| 12 to 16 | 23.2 / 29.1 | 15.2 / 18.6 | 23.6 / 26.4 | 480 |
| 24 to 32 | 37.2 / 47.1 | 24.8 / 30.9 | 42.4 / 46.9 | 480 |

### Cold start, run 3

Median over three processes, ms, VM 1 / VM 2. "Ready" runs from process
start to the model loaded, the database open and the codes loaded or the
workers started; "first query" is the first query's total (k = 400) from
a dropped page cache.

| Vectors | Variant | Model load | Setup | Ready | First query | Ready + first query |
|--------:|---------|-----------:|------:|------:|------------:|--------------------:|
| 84,000 | 1t-read | 1228 / 1194 | 0.03 / 0.02 | 1338 / 1268 | 107 / 120 | 1444 / 1385 |
| 370,000 | 1t-read | 1243 / 1205 | 0.08 / 0.03 | 1345 / 1300 | 163 / 214 | 1508 / 1514 |
| 1,900,000 | 1t-read | 1420 / 1202 | 0.38 / 0.09 | 1532 / 1278 | 530 / 678 | 2072 / 1962 |
| 1,900,000 | 4w-resident | 1413 / 1216 | 180 / 342 | 1705 / 1629 | 180 / 182 | 1897 / 1801 |
| 5,000,000 | 1t-read | 1349 / 1168 | 0.63 / 0.44 | 1460 / 1242 | 1090 / 1408 | 2517 / 2650 |
| 5,000,000 | 4w-read | 1253 / 1175 | 85 / 59 | 1450 / 1308 | 465 / 908 | 1930 / 2218 |
| 5,000,000 | 4w-resident | 1293 / 1176 | 322 / 815 | 1715 / 2079 | 238 / 235 | 1955 / 2314 |
| 12,000,000 | 1t-read | 1332 / 1206 | 0.70 / 0.45 | 1438 / 1279 | 2369 / 3241 | 3862 / 4520 |
| 12,000,000 | 1t-resident | 1299 / 1220 | 2046 / 2921 | 3472 / 4193 | 590 / 468 | 4045 / 4661 |
| 12,000,000 | 4w-read | 1395 / 1238 | 93 / 65 | 1610 / 1376 | 881 / 2332 | 2492 / 3709 |
| 12,000,000 | 4w-resident | 1310 / 1239 | 687 / 2233 | 2099 / 3543 | 369 / 364 | 2468 / 3927 |

Rows not shown, and the ranges, are in the logs (`s3-report.ts` prints
all 20 per VM). Resident set at the end of each process (median, run 3):
0.83 to 0.97 GB for the one-thread variants and 1.05 to 1.18 GB on four
workers up to 370,000 vectors; 1.43 to 1.44 GB (one thread) and 1.79 to
2.02 GB (four workers) with codes in memory at 12,000,000.

### Runs 1 and 2 (earlier harness)

Runs [48389150314][run1] and [48399861192][run2] ran 12 queries per
process and fetched the rows for k = 100, then 400, then 1,000 within one
query, so the k = 400 and 1,000 fetches re-read rows the smaller depth
had just cached, and their totals are optimistic. Their embed, read, scan
and select stages are unaffected. Scan stage p95 at 12,000,000 vectors,
one thread reading: 824 and 971 ms (run 3: 674 and 603); with codes in
memory: 433 and 513 ms (run 3: 447 and 313). The evidence reviewer
estimated a standalone k = 400 total from each query's own k = 100 fetch
(inferred): the 500 ms crossings become about 4.9 and 5.0 million vectors
(one thread reading), 8.9 and 9.1 million (one thread, in memory) and 9.2
and 15.6 million (four workers, in memory), and the p95 at 1,900,000
vectors about 262 and 244 ms (one thread reading).

## 4. Results on this Mac

Mac run 2 (one depth per query), warm total at k = 400, p50 / p95 in ms
(verified, `$S/runs-mac-2.log`):

| Vectors | 1t-read | 1t-resident | 4w-read | 4w-resident |
|--------:|--------:|------------:|--------:|------------:|
| 84,000 | 30.1 / 52.4 | 28.3 / 49.5 | 28.1 / 49.3 | 27.1 / 48.7 |
| 370,000 | 43.2 / 80.0 | 32.1 / 54.3 | 30.3 / 53.6 | 29.1 / 51.2 |
| 1,900,000 | 99.6 / 158 | 64.4 / 85.8 | 50.0 / 71.2 | 38.7 / 59.7 |
| 5,000,000 | 191 / 269 | 124 / 145 | 88.9 / 118 | 54.8 / 77.8 |
| 12,000,000 | 379 / 430 | 247 / 271 | 167 / 184 | 90.7 / 113 |

Model load 0.58 to 0.67 s (medians); process start to the first results,
one thread reading, 0.76 s at 84,000 vectors and 1.06 s at 12,000,000
(one of three processes took 5.8 s there). The Mac's page cache was not
dropped, so its cold figures are those of a new process over a cached
file. The slowest warm query took 490 ms (12,000,000 vectors, one thread
reading, k = 1,000).

## 5. Scale: size, query time and the threshold

Store sizes are exact for the synthetic store; content in GB uses the
vectors per GB above; query times are run 3's VM 1 (the slower of its two
VMs on the one-thread paths from 1,900,000 vectors up); above 12,000,000
vectors they are VM 1's linear fit (inferred).

| Content | Vectors | Store on disk | Codes in memory | 1t-read p95 | 1t-resident p95 | 4w-resident p95 |
|---------|--------:|--------------:|----------------:|------------:|----------------:|----------------:|
| corpus, 2.16 GB | 84,000 | 38.6 MB | 4.0 MB | 78 ms | 79 ms | 84 ms |
| 10 GB | 370,000 | 170 MB | 17.8 MB | 108 ms | 91 ms | 97 ms |
| 50 GB | 1,900,000 | 872 MB | 91 MB | 210 ms | 158 ms | 126 ms |
| 128 to 143 GB | 5,000,000 | 2.29 GB | 240 MB | 383 ms | 271 ms | 208 ms |
| 308 to 343 GB | 12,000,000 | 5.51 GB | 576 MB | 764 ms | 534 ms | 329 ms |
| 500 GB (fit) | 17.5 to 19.5 million | 8.0 to 9.0 GB | 0.84 to 0.94 GB | 1.08 to 1.20 s | 0.74 to 0.82 s | 0.45 to 0.49 s |
| 1 TB (fit) | 35 to 39 million | 16 to 18 GB | 1.7 to 1.9 GB | 2.08 to 2.30 s | 1.41 to 1.56 s | 0.81 to 0.89 s |

Least-squares fits of the warm p95 at k = 400 against the vector count,
over the five counts (`s3-report.ts`):

| Machine | Variant | Intercept ms | ns per vector | Vectors at 500 ms | GB of transcript |
|---------|---------|-------------:|--------------:|------------------:|-----------------:|
| run 3, VM 1 | 1t-read | 88.7 | 56.8 | 7.2 million | 186 to 207 |
| run 3, VM 1 | 1t-resident | 79.6 | 38.0 | 11.1 million | 284 to 316 |
| run 3, VM 1 | 4w-read | 95.2 | 25.7 | 15.7 million | 404 to 450 |
| run 3, VM 1 | 4w-resident | 89.5 | 20.5 | 20.0 million | 514 to 573 |
| run 3, VM 2 | 1t-read | 83.2 | 51.1 | 8.2 million | 209 to 233 |
| run 3, VM 2 | 1t-resident | 85.8 | 27.9 | 14.8 million | 381 to 424 |
| run 3, VM 2 | 4w-read | 88.7 | 21.2 | 19.4 million | 497 to 554 |
| run 3, VM 2 | 4w-resident | 101 | 17.9 | 22.4 million | 573 to 639 |
| Mac, run 2 | 1t-read | 78.9 | 30.8 | 13.7 million | 351 to 391 |
| Mac, run 2 | 1t-resident | 49.0 | 18.6 | 24.2 million | 621 to 692 |
| Mac, run 2 | 4w-read | 51.1 | 11.4 | 39.3 million | 1,008 to 1,123 |
| Mac, run 2 | 4w-resident | 49.4 | 5.3 | 84.4 million | 2,165 to 2,413 |

The scan stage alone, one thread reading, crosses 500 ms at p95 at 7.3,
6.2, 8.6 and 10.0 million vectors on the four runner VMs (runs 1, 2, 3
VM 1, 3 VM 2; the scan stage was measured the same way in every run).

Reading (inferred from the tables):

- **v0.1 (tens of gigabytes)** needs no approximate index: at 50 GB the
  one-thread path's p95 is 179 to 210 ms on run 3's VMs and about 244 to
  262 ms on runs 1 and 2's VMs (section 3).
- **The threshold depends on the runner VM.** On the one-thread path
  that reads the codes on every query (the CLI's), 500 ms at p95 falls at
  about 5 million vectors on runs 1 and 2's VMs and 7 to 8 million on run
  3's (about 125 to 233 GB). The VMs differ in CPU and in disk and
  page-cache speed: run 1's VM scanned codes in memory as fast as run 3's
  VM 1 (34 ns per vector) but read the codes from SQLite more slowly (274
  against 219 ms at 12,000,000), and runs 1 and 2's figures are
  estimates from the earlier harness. With the codes in memory it falls
  at about 9 to 15 million on one thread and 9 to 22 million on four
  workers.
- **Leave room for the rest of REQ-UI-032.** Keyword search, IPC and
  painting share the 500 ms. If the semantic stage gets half of it, the
  one-thread path reaches about 2.8 million vectors on VM 1 ((250 − 88.7)
  ms / 56.8 ns) and 3.3 million on VM 2, and about 1.6 to 1.9 million on
  runs 1 and 2's VMs (inferred from the reviewer's estimate).
- **The int8 rows are 90% of the store.** Rescoring needs only k of them
  per query, so they can stay on disk; the codes, 10%, are what a fast
  scan keeps in memory. Their random reads on a cold cache cost 28 to
  164 µs per row on the runner (the k = 1,000 fetch), which also sets the
  floor for an approximate index (section 6).

## 6. What an approximate index would need (sketch, not built)

Research 7141-61 section 7 rules out addons and HNSW libraries, so an
index would be plain TypeScript over `node:sqlite` tables. Figures are
inferred from section 3's per-vector costs on the runner.

**IVF (inverted file), suggested.**

- **Layout.** k-means centroids in one table, float32 (4,096 × 384 is
  6.3 MB) or binary (196,608 bytes); each vector assigned to its nearest
  centroid; the code blocks grouped by list, so a probe reads a few BLOBs
  in sequence. The int8 rows and the rescoring stay as they are.
- **Query.** Score the 4,096 centroids (about 2 to 4 ms as float32, at
  the 0.5 to 1.0 µs per dot product that scoring took on the runner;
  about 0.1 to 0.16 ms as binary codes at 24 to 40 ns), scan the codes of
  the nearest 32 lists (about 94,000 vectors at 12 million: 2 to 4 ms in
  memory), then fetch and rescore 400 rows as today (43 to 64 ms at 12
  million on the runner's cold cache). About 70 to 90 ms with the
  embedding (the sum of run 3's p50 stages), nearly flat in the vector
  count; nprobe trades recall for time.
- **Build and incremental ingest.** Train on a sample in a background
  job: binary k-means (majority-vote centroids, Hamming distance at 24 to
  40 ns) over 100,000 sampled codes and 4,096 centroids takes about 10 to
  16 s per iteration. Each new vector costs one centroid assignment (0.1
  to 4 ms), small beside its embedding (S2). Retrain in the background
  when the lists drift.
- **Deletion** (v0.2, D7141-114): remove the vector from its list's block
  or mark it in a per-list tombstone bitmap; no graph to repair.
- **Labels.** Results are approximate and must say so with the nprobe
  used (D7141-038; REQ-UI-031, 046). With the centroids stored, the same
  library gives the same results on every platform (inferred).

**HNSW, not suggested.** Each hop reads a vector's neighbours at random:
on the runner's cold disk a random row cost 28 to 164 µs (the rescoring
fetch), so a search of a few thousand hops needs the graph and codes in
memory (about 128 bytes of links per vector at M = 16, plus the codes).
Deletion, which D7141-114 makes a v0.2 requirement, needs tombstones and
periodic rebuilds, and the graph depends on insertion order, so two
libraries holding the same vectors can rank differently (inferred).

**When.** Exact scan for v0.1. IVF before libraries reach about 2 to 5
million vectors (51 to 143 GB); exact scan stays the default below that
and for any library small enough to scan within the budget.

## 7. Proposed RFC-0012 text

For the session commander; requirement IDs are the RFC's to assign.

- Semantic search shall embed the query with the bundled model on one
  thread, scan binary codes packed in `node:sqlite` BLOBs, rescore the
  top 400 candidates with the stored int8 vectors, and return the top
  results ordered by score, ties broken by vector ID.
- While a library holds up to 2,000,000 vectors, semantic search shall be
  exact (every code scanned); above that, it may use an IVF index whose
  results are labelled approximate with the lists probed. (At 2,000,000
  the one-thread path stays within half the 500 ms on run 3's VMs, not on
  runs 1 and 2's, where half is reached at about 1.6 to 1.9 million; it
  stays within the full 500 ms on all four.)
- The utility process shall load the embedding model when it starts with
  semantic search on, or when the user turns it on, never on the first
  query; until the model is loaded, search returns keyword results and
  says semantic results are pending.
- The app may hold the binary codes in memory and split the scan over
  worker threads; it shall load them in the background, and a search
  before they are loaded shall read them from the database.
- Performance requirement, with REQ-UI-032's method: on the reference
  machine, with 1,900,000 synthetic vectors, the semantic stage (query
  embedding, scan, rescoring at k = 400) shall return its top 50 within
  300 ms at p95 of warm queries.
- Sizing to state: 459 bytes per vector on disk, about 16 to 18 MB per GB
  of transcript at S6's vector density; 48 bytes per vector in memory for
  codes.
- RFC-0002 REQ-SEC-060's 2 s bound applies to semantic search; a search
  that reaches it reports itself incomplete (RFC-0001 REQ-UI-046) and
  returns the keyword results it has.

## 8. Not run

- Painting the results (REQ-UI-032 measures to the paint); IPC between
  the utility process and the renderer.
- Electron's utility process: Node 24.22.3 ran the query (Electron 45.6.2
  runs Node 24.23.0, S1); Node 26.
- Retrieval quality of binary codes and the depth of rescoring (S4); the
  depths 100, 400 and 1,000 were timed only.
- Real embeddings: the stored vectors are random, so the Hamming
  distances cluster near 192 bits; a real distribution changes the
  selection's tie set, not the scan's cost (inferred).
- Loading the codes in the background while queries run.
- A cold page cache on the Mac (needs `sudo purge`); Windows and arm64
  runners; an 8 or 16 GB Mac.
- The IVF and HNSW sketches of section 6: no index was built.
- `mmap_size` or a larger SQLite page cache for the reads; int8 rows
  packed in blocks.
- A network audit (S1 covered the runtime; S3 added no network code).

## Sources

Read and run 2026-12-09.

| Topic | Source |
|-------|--------|
| Harness, workflow | branch `docs/7141-67-search-spike-runs-s3`: `spike/search/s3/`, `.github/workflows/spike-search-s3.yml`, at `7d0194d` (run 3), `fef74a5` (run 1) and `4bc21a6` (run 2, adds only `s3-report.ts`) |
| Runner logs | [run 48404154915][run3] (jobs 148661689827, VM 1, and 148661689444, VM 2), [run 48389150314][run1], [run 48399861192][run2]; copies `$S/ci-<run>[-vm<n>]-raw.log` and `$S/ci-<run>[-vm<n>].log` (line prefixes stripped); summaries `$S/report-ci-*.json` |
| Mac logs | `$S/runs-mac-2.log`, `$S/runs-mac-1.log`, `$S/mac-env-mac-1.txt`, `$S/mac-env-mac-2.txt`; summaries `$S/report-mac-*.json` |
| Evidence review | ade7-1-s3-evidence, scripts and outputs in `.scratch/session-ade7-1-s3e/` |
| Shared harness, pins | [S1](7141-67-s1-wasm-runtime.md) section 2 |
| Vectors per GB | [S6](7141-67-s6-corpus-counts.md) sections 1 and 6 |
| Requirements | [RFC-0001](../../rfcs/0001-architecture.md) REQ-UI-032, REQ-UI-046, "Reference machine"; [RFC-0002](../../rfcs/0002-data-model-provenance-dedup.md) REQ-SEC-060, "One writer" |
| Proposed store | [research 7141-61](7141-61-search-research.md) sections 7 and 14 |
| Decisions | [D7141-038, D7141-108 to 114](../decisions.md) |

[run1]: https://github.com/nobul-tech/viewsesh/actions/runs/48389150314
[run2]: https://github.com/nobul-tech/viewsesh/actions/runs/48399861192
[run3]: https://github.com/nobul-tech/viewsesh/actions/runs/48404154915
