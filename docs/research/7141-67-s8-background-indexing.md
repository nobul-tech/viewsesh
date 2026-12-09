# Spike S8: query latency while the embedding job runs

**Intent**: **Purpose**: Answer spike S8, the session commander's added
measurement (a) for mission 7141-67: "query latency (keyword and
semantic) while an embedding job runs in a separate process at low
priority, on the reference runner and this Mac", so that RFC-0012 can
keep search answering during incremental ingest and deletion (the
commander's answer to RFI 7141-87, D7141-114). **Scope**: a 200,000-record
synthetic library in one `node:sqlite` database, a query process, an
embedding process and a one-process layout, on GitHub's `ubuntu-24.04`
runner and one Mac, 2026-12-09. NOT the scale limits of the vector scan
(S3), embedding throughput (S2) or retrieval quality (S4). NOT an RFC:
section 7 proposes text. **Audience**: Orchestrator 7141-67-search-spikes
and session commander 7141, who writes RFC-0012.

v1.2 (2026-12-09): doc review da58-2-s8-docrev (wrapping; section 1's
latency ranges written as from and to; ranges are in parentheses, not
brackets; run 3 added to the machines table; the library build cites
every runner log); the author then cited S6 and research 7141-32 in
section 2. v1.1: independent evidence review da58-1-s8-evidence
applied (thread cost and rate like for like, the Mac's keyword effect,
labels of the probes, memory per model copy, load-time and refresh
ranges); the FTS5 probe now checks what a throwing `run()` did, and
runner run 3 is added. v1.0: mission 43b2-7-s8-bgidx (7141-67).

Conventions:

- **Labels**: **verified** (run here), **inferred** (reasoned from
  verified facts, not run), **unknown**.
- **Harness**: `spike/search/s8/` and
  `.github/workflows/spike-search-s8.yml` on branch
  `docs/7141-67-search-spike-runs-s8`, never merged, on top of S1's
  harness ([S1 note](7141-67-s1-wasm-runtime.md)). `$S` is the mission's
  scratch directory (`.scratch/session-43b2-7-s8/`), which holds every log
  named below.
- **Latency**: from the moment a query was due (the end of a 100 ms gap
  after the previous query) to its 50th result in the query process, so
  time the process could not start it counts. Painting (REQ-UI-032 says
  "painted") is not included.
- **Statistics**: each condition ran 3 times. "p99" is the median over
  the 3 repeats of each repeat's p99, with the range over repeats in
  parentheses; where a repeat has under 100 samples, its p99 is its maximum.
  Tables give milliseconds.

## 1. Answer: yes, in a separate low-priority process

Verified on the reference runner (`ubuntu-24.04`, 4 vCPU):

1. **Separate process at priority 19 keeps every query under 500 ms.**
   With the embedding process at `os.setPriority` 19, 1 or 4 threads,
   write batches of 32 or 256, with and without deletes, no query of any
   kind took more than 426 ms in 3 repeats (section 3), and there was no
   `SQLITE_BUSY` or other query error in any condition.
2. **Four threads cost the queries more than they gain on 4 vCPU**, even
   at priority 19: keyword p99 rose 1.4 to 1.7 times (prefix from 263 to
   375-392 ms, ranked common token from 182 to 269-304 ms) and semantic
   p99 2.5 to 2.8 times (from 55 to 140-152 ms), for 1.0 to 1.4 times the
   embedding rate (section 3, "The writer side"). With 1 thread no
   repeat's p99 exceeded 325 ms.
3. **Priority matters.** The same 4-thread process at priority 0 put 63
   of 104 prefix queries over 500 ms (p99 710 ms).
4. **One process fails.** When the query process also embeds, a query
   waits for the inference call in progress: groups of 8 texts gave p95 of
   1.8 to 8.0 s; groups of 1 text at 4 threads still put 21 of 94 prefix
   and 21 of 94 ranked common-token queries over 500 ms (slowest 808 ms).
5. **No sign that writes delay readers.** Writer transactions took up
   to 302 ms, yet no rare-token or newest-first query (about 1 ms each)
   took more than 44 ms in any separate-process condition. The samples
   carry no timestamps, so this does not show a query overlapping a long
   write; that readers do not wait rests on WAL's design (REQ-STO-024),
   which nothing here contradicts.

On this Mac (M5 Max, 18 cores) a separate process at priority 19 left
semantic latency at its idle level and raised keyword p99 at most 1.2
times; one process with 8-text groups failed as on the runner, and with
1-text groups stayed under 500 ms (section 4).

Findings for RFC-0012 beyond the question (section 5):

- A loop that awaits `onnxruntime-web` embeddings keeps a timer from
  firing until the loop ends, unless it yields (verified on both
  machines; I/O and IPC callbacks are inferred to wait the same way).
- On Node 26.13.1, after a DELETE on a contentless-delete FTS5 table,
  `run()` on later statements of that connection throws `RangeError`
  although the statement took effect; Node 24.22.3 does not throw.
- Many small write batches fragment the FTS5 index: on the Mac, idle
  ranked and prefix queries ran 48% and 63% slower than on the new
  library until an `optimize`.
- A second model copy costs about 0.65 to 0.8 GB of resident memory.

## 2. What ran

### Library

Built by `s8-build.ts` (verified, `$S/runs/mac-full-1.log` and every
runner log):

- **Records**: 200,000 synthetic records composed from a pool of 1,500
  texts of S1's generator (`synthetic.ts`, about 40 words each), at 30,
  120, 400 and 1,200 words with shares of 55, 25, 15 and 5%, a long tail
  chosen by this mission to resemble the text lengths of
  [S6](7141-67-s6-corpus-counts.md) (half of its texts at most 44
  tokens, 13% over 512); each record ends with one unique hex token, and
  7 records hold the rare token `quokkazeta`. In all: 34,470,727 words,
  283,422,823 bytes of text.
- **Schema**: `record_fts` exactly as RFC-0002 "Storage" declares it
  (`content=''`, `contentless_delete=1`, `detail=full`,
  `unicode61 remove_diacritics 0`); a `record` table; `vec_bin` (one
  48-byte binary code per vector, the sign of each of 384 dimensions);
  `vec_i8` (384 int8 values and a scale); `vec_tombstone` (one row per
  deleted vector). Binary and int8 codes follow research 7141-61
  section 7; the contentless delete and WAL that the schema relies on are
  the `node:sqlite` capabilities
  [research 7141-32](7141-32-node-perm-spike.md) section 5 verified.
- **Vectors**: one per base record, seeded random unit vectors, not model
  output: the scan and rescoring cost depends on the count and size of the
  codes, not on their values. Records the embedding process adds carry
  real granite-97m embeddings.
- **Files**: WAL mode, busy timeout 5 s on every connection (RFC-0002 "One
  writer"), default `synchronous`. 195,768,320 bytes after the build's
  checkpoint; built in 8.7 s on the Mac and 16.4 s on the runner.

### Processes

- **Query process** (`s8-query.ts`, standing in for the app's utility
  process): loads granite-embedding-97m-multilingual-r2 with 1 thread,
  loads every binary code into memory, then repeats rounds of four keyword
  queries and two semantic queries, each for its first 50 results:

  | Kind | Query |
  |------|-------|
  | `kw-rare` | `MATCH '"quokkazeta"' ORDER BY rank LIMIT 50` (7 base records) |
  | `kw-common-rank` | `MATCH '"the"' ORDER BY rank LIMIT 50` (ranked by bm25; 165,172 of the Mac library's 213,880 records at its end match) |
  | `kw-common-newest` | `MATCH '"the"' ORDER BY rowid DESC LIMIT 50` (the same token, newest first, unranked) |
  | `kw-prefix` | `MATCH '"pars"*' ORDER BY rank LIMIT 50` (175,561 of 213,880 records) |
  | `semantic` | embed the query (at most 64 tokens); in one read transaction, add new `vec_bin` rows and apply new tombstones to the in-memory codes; Hamming scan of every live code for 400 candidates; rescore them with their int8 vectors read from SQLite; keep 50 |

- **Embedding process** (`s8-writer.ts`): first sets its own priority
  (`os.setPriority(0, 19)`, or 0 for the `-p0` condition), then loads
  granite-97m with 1 or 4 WebAssembly threads and loops: make a write
  batch of 32 or 256 new synthetic records with the same length mix, embed
  them in inference groups of 8 texts sorted by length (cut at 512 tokens;
  no 256-token windows), then in one `BEGIN IMMEDIATE` transaction insert
  their `record_fts`, `record`, `vec_bin` and `vec_i8` rows; deleting
  conditions also delete the oldest 25% of a batch's count of records
  (FTS5 delete, both vector rows, one tombstone each).
- **One process** (`one` conditions): the query process runs the same
  embedding loop on its own model copy, model use serialised by a lock,
  and yields one macrotask (`setImmediate`) after each inference group.

Conditions, each run for 60 s of querying, started 3 s after the
embedding process reported its model loaded:

| Condition | Embedding work |
|-----------|----------------|
| `idle` | none |
| `bg-t<T>-b<B>` | separate process, priority 19, T threads, write batches of B |
| `del-t<T>-b<B>` | the same, deleting 25% of B per batch |
| `bg-t4-b32-p0` | separate process at priority 0 |
| `one-t<T>-b32` | one process, inference groups of 8 texts |
| `one-t4-b32-i1` | one process, inference groups of 1 text |
| `onedel-t4-b32` | one process, with deletes |

A 1-thread batch of 256 took longer than 60 s to embed on both machines,
so `bg-t1-b256` committed nothing in run 1. Run 2 and the Mac supplement
ran `bg-t1-b256` and `del-t1-b256` until one batch had committed
(`--cover-commit`), with an `idle` baseline in run 2.

### Machines and inputs

| Machine | Runs | Hardware | OS | Node, SQLite |
|---------|------|----------|----|--------------|
| `ubuntu-24.04` runner | [48393831701][run1] at `5f4d776` (run 1, all conditions); [48401839346][run2] at `50f6489` (run 2, `--cover-commit`); [48409655656][run3] at `f9d3c1e` (run 3, as run 2) | AMD EPYC 9V74, 4 vCPU, 15,983 MB | image 20261129.29.1, kernel 7.0.0-1020-azure | 26.13.1 (`actions/setup-node`, `.node-version`), 3.54.1 |
| This Mac | full run at `5f4d776`; supplement and `optimize` follow-up with `50f6489`'s `s8/` code | Apple M5 Max, 18 cores, 128 GB | macOS 27.0.1 (26A434) | 26.13.1 from S1's checksum-checked archive (binary SHA-256 `266dec4dce3a…`), 3.54.1 |

- **Mac load**: other delegates ran work at the same time; the
  one-minute load average before each condition was 8.2 to 14.6 in the
  full run, 6.0 to 7.5 in the supplement and 6.5 to 10.3 in the follow-up.
  The runner's was 0.9 to 5.6.
- **Inputs**, all from S1, nothing downloaded by this mission:
  `onnxruntime-web` 1.31.1 and `@huggingface/tokenizers` 0.2.0 from S1's
  lockfile (`npm ci --ignore-scripts` on the runner; S1's installed tree
  on the Mac); granite-97m `onnx/model_int8.onnx` SHA-256
  `704c1ebca5fbb7cd83ced41827658ac4c9990c64f7f2874d22b78044e5022e22` and
  `tokenizer.json`
  `51947676cae1f991fa51c6b9a24e14ee5460e5f0b9f692f13bb3159829d1592a` at
  commit `536a9f241cb3f02a9c5995a1e708c784bd274859`, checked with
  `shasum -a 256` on the Mac (`$S/runs/inputs-sha256-mac.log`, with both
  Node binaries) and by `fetch-models.ts` on the runner.
- **Priority** (verified on the runner, `/proc/self/task/*/stat`): the
  embedding process's main thread, and with 4 WebAssembly threads the 3
  threads that appear only then (ONNX Runtime's, inferred), ran at nice
  19; 6 threads Node had started before `setPriority` stayed at nice 0.

## 3. Results on the reference runner

### Separate process (run 1)

p99 in ms (median of 3 repeats, range over repeats); vectors per second
of the embedding process, one value per repeat.

| Condition | `kw-rare` | `kw-common-rank` | `kw-common-newest` | `kw-prefix` | `semantic` | Vectors/s |
|-----------|----------:|-----------------:|-------------------:|------------:|-----------:|-----------|
| `idle` | 1.3 (1.2-1.4) | 182 (169-189) | 0.9 (0.8-10.8) | 263 (240-289) | 55 (49-59) | - |
| `bg-t1-b32` | 1.4 (1.4-1.5) | 214 (210-217) | 1.0 (0.9-1.2) | 287 (256-308) | 64 (63-65) | 2.27, 2.32, 2.32 |
| `bg-t1-b256` (no commit) | 1.3 (1.2-1.8) | 237 (211-248) | 1.0 (0.8-1.0) | 280 (252-309) | 65 (57-86) | 0, 0, 0 |
| `del-t1-b32` | 1.4 (1.2-2.3) | 224 (221-244) | 1.4 (1.0-1.9) | 277 (257-325) | 57 (54-69) | 2.44, 1.77, 2.39 |
| `bg-t4-b32` | 1.4 (1.3-2.3) | 293 (259-313) | 1.4 (0.9-17.3) | 392 (356-404) | 140 (139-157) | 3.31, 3.30, 2.86 |
| `bg-t4-b256` | 1.7 (1.2-1.9) | 269 (268-282) | 1.3 (1.3-26.4) | 375 (355-411) | 152 (140-156) | 3.69, 3.80, 3.82 |
| `del-t4-b256` | 1.8 (1.7-3.5) | 304 (262-335) | 2.2 (0.9-2.8) | 384 (372-426) | 144 (135-145) | 3.77, 3.68, 3.81 |
| `bg-t4-b32-p0` | 4.8 (2.4-43.1) | 526 (503-561) | 2.9 (1.7-6.2) | 710 (710-736) | 278 (241-288) | 3.18, 3.63, 3.70 |

p50 for the same conditions: `kw-common-rank` 172 (idle), 174 to 176 (1
thread), 261 to 263 (4 threads), 392 (priority 0); `kw-prefix` 246,
249 to 252, 365 to 367, 525; `semantic` 35, 35, 57, 113; `kw-rare` and
`kw-common-newest` stayed at 0.6 to 1.0. Over 500 ms: none in any
priority-19 condition; at priority 0, 6 of 104 ranked common-token and 63
of 104 prefix queries.

Semantic query parts, p50 / p99 (median of repeats): embedding 20 / 27
idle, 32 / 102 to 33 / 110 with 4 threads, 64 / 199 at priority 0;
Hamming scan of about 200,000 codes 13 / 21 idle, 21 / 45 to 21 / 51
with 4 threads; cache refresh at most 0.1 / 1.9 (single repeats up to
3.4 ms at p99); rescoring 1.8 / 2.8 idle, at most 5.0 / 15.8.

### Through a commit of a 1-thread batch of 256 (run 2)

| Condition | `kw-rare` | `kw-common-rank` | `kw-common-newest` | `kw-prefix` | `semantic` | Vectors/s |
|-----------|----------:|-----------------:|-------------------:|------------:|-----------:|-----------|
| `idle` | 1.1 (1.0-1.1) | 143 (135-165) | 0.8 (0.7-1.7) | 208 (203-222) | 43 (38-51) | - |
| `bg-t1-b256` | 1.7 (1.2-20.3) | 161 (160-174) | 0.9 (0.8-1.4) | 227 (199-254) | 44 (43-52) | 3.48, 3.90, 3.60 |
| `del-t1-b256` | 1.5 (1.2-1.7) | 162 (161-174) | 0.8 (0.8-1.7) | 226 (202-231) | 44 (43-55) | 3.47, 3.62, 3.41 |

Run 2's runner had the same CPU model and image as run 1's, but its idle
queries were about 20% faster: compare conditions within a run, not
across runs. Run 3 ([48409655656][run3], at `f9d3c1e`, the same
conditions) agreed: p99 for ranked common token, prefix and semantic
128 / 191 / 39 ms idle, 148 / 211 / 49 with `bg-t1-b256` and
142 / 212 / 50 with `del-t1-b256`.

### One process (run 1)

Few queries complete in 60 s, so these are pooled over the 3 repeats:
p50 / p95 / maximum in ms, and the count over 500 ms.

| Condition | `kw-rare` | `kw-common-rank` | `kw-prefix` | `semantic` |
|-----------|-----------|------------------|-------------|------------|
| `one-t1-b32` | 3141 / 3175 / 3175; 9 of 9 | 7815 / 8032 / 8032; 9 of 9 | 1407 / 7968 / 7968; 9 of 9 | 2852 / 7741 / 7741; 18 of 18 |
| `one-t4-b32` | 3433 / 3626 / 3626; 16 of 19 | 611 / 2126 / 2126; 19 of 19 | 1386 / 1801 / 1801; 19 of 19 | 638 / 3530 / 3624; 28 of 38 |
| `onedel-t4-b32` | 3429 / 3701 / 3701; 16 of 19 | 659 / 2127 / 2127; 19 of 19 | 1378 / 1770 / 1770; 19 of 19 | 643 / 3578 / 3587; 30 of 38 |
| `one-t4-b32-i1` | 74 / 372 / 397; 0 of 94 | 274 / 564 / 605; 21 of 94 | 347 / 633 / 808; 21 of 94 | 113 / 401 / 485; 0 of 188 |

The wait is the inference call in progress: the semantic queries'
median start delay was 2,810 ms (1 thread), 598 ms (4 threads) and 80 ms
(1-text groups), and the longest inference call 7.7 to 8.0 s, 3.6 to
3.7 s and 0.5 to 0.6 s.

### The writer side (runs 1 and 2)

- **Transactions**: the longest write transaction was 124 ms in run 1
  (`del-t4-b256`) and 302 ms in run 2 (`del-t1-b256`, one repeat; the
  others 12 to 67 ms); the longest batch-of-32 transaction of each
  repeat took 4.8 to 71.4 ms.
- **Errors**: 0 `SQLITE_BUSY` and 0 errors in every writer and every
  query; every process exited 0.
- **Rates**: a rate counts committed vectors over the whole run,
  including an unfinished last batch, so batch-32 rates read low and
  rates compare only at equal batch size. Like for like, 4 threads gave
  1.4 times the 1-thread rate at batch 32 (median 3.30 against 2.32
  vectors per second, run 1) and 1.0 to 1.3 times at batch 256 (3.69 to
  3.82 in run 1 against 3.41 to 3.90 in run 2, whose runner was about
  20% faster).
- **Visibility**: a batch is searchable only after its commit; at the
  measured rates that is about 14 s after it started with 32 records at
  1 thread on the runner, and 66 to 75 s with 256 (inferred).
- **Load times**: model 1.6 to 3.9 s in run 1 and 1.3 to 1.6 s in run 2;
  the cache of about 200,000 codes 0.42 to 0.89 s and 0.32 to 0.36 s.

## 4. Results on this Mac

Full run at `5f4d776`, 3 repeats; p99 in ms (median, range). Vectors per
second of the embedding process: 2.0 to 2.8 (1 thread) and 7.8 to 9.4
(4 threads).

| Condition | `kw-rare` | `kw-common-rank` | `kw-common-newest` | `kw-prefix` | `semantic` |
|-----------|----------:|-----------------:|-------------------:|------------:|-----------:|
| `idle` | 2.5 (2.5-2.7) | 98 (95-104) | 2.5 (2.4-2.5) | 142 (135-156) | 38 (35-40) |
| `bg-t1-b32` | 2.7 (2.5-4.6) | 96 (96-124) | 2.5 (2.4-2.9) | 147 (134-178) | 38 (35-50) |
| `bg-t1-b256` (no commit) | 2.6 (2.5-3.0) | 94 (92-121) | 2.4 (2.4-2.5) | 156 (133-165) | 37 (34-41) |
| `bg-t4-b32` | 2.9 (2.8-3.0) | 121 (110-134) | 2.6 (2.5-2.7) | 153 (132-181) | 38 (38-42) |
| `bg-t4-b256` | 2.6 (2.5-2.6) | 101 (99-111) | 2.6 (2.5-3.0) | 148 (131-174) | 36 (35-42) |
| `del-t1-b32` | 2.7 (2.5-2.8) | 95 (95-105) | 2.4 (2.4-2.5) | 137 (134-168) | 37 (36-40) |
| `del-t4-b256` | 2.8 (2.7-7.1) | 113 (107-137) | 3.1 (2.5-3.3) | 167 (150-180) | 37 (36-43) |
| `bg-t4-b32-p0` | 5.9 (2.9-12.4) | 177 (104-223) | 6.6 (2.5-11.0) | 211 (161-245) | 40 (36-59) |

One process on the Mac, pooled p50 / maximum and count over 500 ms:
`one-t1-b32` semantic 2,525 / 6,669 ms, 22 of 22; `one-t4-b32` 515 /
1,807 ms, 39 of 72; `one-t4-b32-i1` 56 / 182 ms, none, with every query
kind's maximum at most 332 ms.

The supplement (`--cover-commit`, one 256-record commit per repeat) gave
`bg-t1-b256` p99 124 / 192 / 35 ms and `del-t1-b256` 121 / 193 / 36 ms
for ranked common token, prefix and semantic. Its keyword times are
higher than the full run's because the library had grown and fragmented
(inferred; section 5.3 measures the effect).

The library grows during a run (212,056 vectors at the start of the
Mac's last condition, 206,192 on the runner's), so later conditions run
on a larger, more fragmented index; the Mac's `bg-t4-b32-p0` and
`del-t4-b256` rows carry some of that drift.

## 5. Findings beyond the question

### 5.1 An embedding loop starves its own process

`s8-starve.ts` embeds 8 texts of 128 tokens per call in an awaited loop
for 10 s with a 100 ms timer armed at the start (verified, runner runs 1
and 2, `$S/runs/starve-mac-1.log`):

| Machine | Threads | Yield after each call | Timer fired at | Calls before it |
|---------|--------:|-----------------------|---------------:|----------------:|
| runner, run 1 | 1 | no | 11,001 ms | 8 (all) |
| runner, run 1 | 1 | `setImmediate` | 1,460 ms | 1 |
| runner, run 1 | 4 | no | 10,119 ms | 14 (all) |
| runner, run 1 | 4 | `setImmediate` | 1,891 ms | 2 |
| Mac | 1 | no | 10,896 ms | 7 (all) |
| Mac | 4 | `setImmediate` | 881 ms | 2 |

Without a yield the timer fired only when the loop ended (verified).
The cause is inferred: `InferenceSession.run` appears to resolve without
a macrotask turn, so I/O callbacks and IPC messages would wait the same
way (not tested). The first one-process smoke run hung for 10 minutes at
100% CPU this way before the harness added the yield. Even with it, a
timer waited for one or two whole calls.

### 5.2 `node:sqlite` after a contentless-delete FTS5 DELETE

`s8-fts-rowid-probe.ts`, 100 synthetic rows in memory (verified: runner
runs 1 and 2, `$S/runs/probe-rowid-mac.log`; the checks of what took
effect were added at `f9d3c1e` and ran in runner run 3 and
`$S/runs/probe-rowid-mac-2.log`):

- The first DELETE left `last_insert_rowid()` at 10; the second left it
  at 9,009,398,277,996,544, above 2^53 (a rowid of the index's `%_data`
  table, inferred).
- Node 26.13.1: a later `run()` on that connection without BigInt
  results throws
  `RangeError: Value is too large to be represented as a JavaScript number`,
  yet its statement took effect: the `UPDATE` set its value and the
  DELETE removed its row (97 of 100 rows left). A caller that treats the
  error as a failure and rolls back loses the work; one that does not,
  cannot tell.
- Node 24.22.3 returns the value as a Number (this one, 2^53 + 2^41,
  happens to be exact) and throws nothing.
- `setReadBigInts(true)` on each write statement avoids it; the embedding
  process uses it after its first smoke run failed this way.

### 5.3 Incremental writes fragment the FTS5 index

On the Mac library after the full run and the supplement (213,880
records after 15,040 inserts and 1,160 deletes in batches of 32 and 256;
verified, `$S/runs/mac-optimize-1.log`), idle queries, 3 repeats each,
p50 / p99:

| State | `kw-common-rank` | `kw-prefix` | `semantic` |
|-------|-----------------:|------------:|-----------:|
| grown, before `optimize` | 129 / 145 | 210 / 235 | 28 / 40 |
| after `INSERT INTO record_fts(record_fts) VALUES('optimize')` | 83 / 88 | 124 / 128 | 26 / 36 |
| new library, full run `idle` | 87 / 98 | 129 / 142 | 28 / 38 |

`optimize` took 2.84 s and cut the index's `%_data` rows from 24,857 to
23,901. It is a write transaction, so it is a writing job.

### 5.4 Memory of a second model copy

Resident memory after loading granite-97m (verified): the query process
730 to 855 MB on the runner and 874 to 908 MB on the Mac (87 to 89 MB
before loading, in the Mac smoke runs); the embedding process
737 to 856 MB on the runner, up to 1,079 MB when it stopped. Loading the
model added about 0.65 to 0.78 GB on the runner and 0.79 to 0.82 GB on
the Mac, so a second process with its own copy costs about that much
more (inferred). The int8 model file is 97.9 MB, so most of it is the
runtime's own memory (what it holds is unknown).

### 5.5 Network

`$S/audit-run.sh` ran S1's `lsof` audit (every 0.1 s, every `s8-run`,
`s8-writer` and `s8-query` process) over a short Mac run with a separate
writer, a deleting writer and one process: 1,182 samples of 6 processes,
no internet socket (`$S/runs/audit-mac-1.audit`). The S8 runner jobs were
not audited.

## 6. Verdict

S8's measurement (a): on the reference runner, keyword and semantic
queries stay within REQ-UI-032's 500 ms while an embedding job runs,
provided the job runs in its own process at priority 19. With one
thread no repeat's p99 exceeded 325 ms and the semantic p99 stayed at 57
to 65 ms against 55 ms idle. Four threads raise keyword p99 1.4 to 1.7
times and semantic p99 2.5 to 2.8 times, slowest query 426 ms, for 1.0
to 1.4 times the embedding rate. In the query process itself, embedding
is not acceptable on the reference machine at any thread count or group
size measured. Writes and deletes, in batches of 32 or 256, caused no
`SQLITE_BUSY`, and query p99 did not differ between the two batch sizes.

## 7. Proposed RFC-0012 text

For the session commander; requirement IDs are the RFC's to assign.

- **Embedding process.** Embedding shall run in its own utility process,
  never in the process that answers queries, the main process or a
  renderer (S8: in one process, queries waited for the inference call in
  progress, p95 1.8 to 8.0 s on the reference machine).
- **Priority.** The embedding process shall lower its own priority to
  the lowest an unprivileged process can set (`os.setPriority` 19 on
  macOS and Linux) before it loads a model or starts a thread, so the
  runtime's threads inherit it (S8: at priority 0, 63 of 104 prefix
  queries over 500 ms). Windows' class is to be verified.
- **Threads.** It shall use 1 WebAssembly thread on a machine with at
  most 4 logical CPUs and at most 4 threads otherwise (S8: 4 threads on 4
  vCPU raised keyword p99 1.4 to 1.7 times and semantic p99 2.5 to 2.8
  times for 1.0 to 1.4 times the rate; on 18 cores, semantic p99
  unchanged and keyword p99 at most 1.2 times; 2 threads were not
  measured).
- **Write batches.** It shall commit at most 32 records' vectors per
  transaction, each a writing job under RFC-0002's writer lock taken for
  that transaction only, so ingest and the CLI interleave and new records
  become searchable within seconds (S8: batches of 32 took at most 71 ms;
  of 256, up to 302 ms and over a minute of embedding before they were
  searchable).
- **Searching while indexing.** Semantic search shall answer from the
  vectors committed so far, read from one WAL snapshot (REQ-STO-024), and
  shall label its results with the share of records it covers ("semantic
  search covers N of M records; indexing continues"), as REQ-UI-046 does
  for a stopped search; keyword search is complete as soon as ingest
  commits. The query process keeps the binary codes in memory and, before
  each semantic query, adds new vector rows and drops deleted ones (S8:
  refresh p99 at most 3.4 ms in any repeat with a separate process;
  loading about 200,000 codes 0.3 to 0.9 s).
- **Deletion** (v0.2, D7141-114). Deleting a record shall delete its
  `record_fts` row and its vector rows in one transaction and record each
  deleted vector where readers can apply it to their codes.
- **Index upkeep.** The embedding process shall merge the FTS5 index as a
  writing job when it has written enough to fragment it, in steps short
  enough not to hold the writer lock long (S8: after about 15,000
  incremental inserts, ranked and prefix queries slowed 48% and 63%;
  `optimize` took 2.8 s and restored them).
- **Store.** The `Store` module shall read every write statement's
  result as BigInt (`setReadBigInts(true)`), since after a contentless
  FTS5 DELETE `last_insert_rowid()` exceeds 2^53 and Node 26 then throws
  from `run()` after the statement has run (section 5.2).
- **Event loop.** Any process that awaits embedding calls in a loop and
  also serves IPC or timers shall yield a macrotask between calls
  (section 5.1).
- **Memory.** The query process shall load the model only while semantic
  search is on (D7141-108's setting); the second copy costs about 0.65
  to 0.8 GB (section 5.4).

## 8. Not run

- Windows (the below-normal or idle priority class), Linux arm64, a macOS
  runner and an 8 or 16 GB Mac.
- Electron's utility process: plain Node processes stood in for it, and
  queries were timed in the process, not painted.
- RFC-0002's writer lock file, a concurrent ingest job, and a second
  writer: one writer ran with `BEGIN IMMEDIATE`.
- 2 or 3 embedding threads; a query process with more than 1 thread;
  256-token windows for long texts; macOS QoS classes beyond `nice`.
- Libraries beyond about 214,000 records (S3 sizes the scan) and real
  embeddings for the base library.
- FTS5 `merge` in steps, or `automerge` settings, as an alternative to
  `optimize`.
- REQ-SEC-060's 2 s search bound; WAL growth under constant readers (the
  separate-process runs left no WAL file after they closed).
- An OS-level network audit on the runner.

## Sources

Read or run 2026-12-09.

| Topic | Source |
|-------|--------|
| Harness, workflow | branch `docs/7141-67-search-spike-runs-s8` at `5f4d776`, `50f6489` and `f9d3c1e`: `spike/search/s8/`, `.github/workflows/spike-search-s8.yml` |
| Runner logs | [run 48393831701][run1], [run 48401839346][run2], [run 48409655656][run3]; copies `$S/runs/runner-run1.log` to `runner-run3.log`, and their analyses `runner-run1-analysis.log` to `runner-run3-analysis.log` |
| Mac logs | `$S/runs/mac-full-1.log`, `mac-supp-1.log`, `mac-optimize-1.log`, `starve-mac-1.log`, `probe-rowid-mac.log`, `probe-rowid-mac-2.log`, `matchcounts-mac.log`, `inputs-sha256-mac.log`, `audit-mac-1.audit`, `smoke-1.log` to `smoke-4.log`, and the `*-analysis.log` files from `$S/analyze.ts` |
| Spikes | [S1](7141-67-s1-wasm-runtime.md) (harness, downloads, hashes); [S6](7141-67-s6-corpus-counts.md) (text lengths) |
| viewsesh | [research 7141-61](7141-61-search-research.md) sections 7, 8 and 14; [research 7141-32](7141-32-node-perm-spike.md); [RFC-0001](../../rfcs/0001-architecture.md) REQ-UI-032, REQ-UI-046; [RFC-0002](../../rfcs/0002-data-model-provenance-dedup.md) "Storage", "One writer", REQ-STO-024, REQ-SEC-060; [decisions](../decisions.md) D7141-108, D7141-114 |

[run1]: https://github.com/nobul-tech/viewsesh/actions/runs/48393831701
[run2]: https://github.com/nobul-tech/viewsesh/actions/runs/48401839346
[run3]: https://github.com/nobul-tech/viewsesh/actions/runs/48409655656
