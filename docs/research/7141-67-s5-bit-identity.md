# Spike S5: bit-identity of embeddings across platforms, threads and batches

**Intent**: **Purpose**: Answer spike S5 of
[research 7141-61](7141-61-search-research.md) (section 14), "bit-identity
of embeddings across platforms and thread counts", so the search RFC
(RFC-0012) knows what a semantic result's provenance label may claim.
**Scope**: The three models of spike S1 (the two granite int8 files on
`onnxruntime-web` 1.31.1's WebAssembly build, and the static blink-8M
model), the float32 vectors and the int8 and binary codes derived from
them, under Node 26.13.1 at 1, 2 and 4 threads and Electron 45.6.2's
utility process at 1 and 4, in four batch layouts, on S1's runner matrix
and this Mac, 2026-12-09; synthetic text only. NOT timing (S2). NOT
retrieval quality (S4). NOT an RFC: section 7 proposes text. **Audience**:
Orchestrator 7141-67-search-spikes and session commander 7141, who writes
RFC-0012.

v1.2 (2026-12-09): evidence review becc-1-s5-evrev applied (Electron on 2
of 7 runner images, padding token, target counts, two medians, load
attribution, thread-count and batch-invariance wording in sections 1 and
7; no verdict changed). v1.1: doc review becc-2-s5-docrev (wording and
layout; no finding changed). v1.0: mission 43b2-5-s5-bitid (7141-67).

Conventions:

- **Labels**: **verified** (run here), **documented** (read in the cited
  source on 2026-12-09), **inferred**, **unknown**.
- **Harness**: S1's `spike/search/` with this spike's `spike/search/s5/`,
  on branch `docs/7141-67-search-spike-runs-s5`, never merged. The
  workflow run used commit `d4f8382`; the analysis scripts are in
  `99d42a6`. `$S` is the mission's scratch directory
  (`.scratch/session-43b2-5-s5/`), which holds every log and result file
  named below.
- **Identical** means the SHA-256 of the float32 bytes (little-endian on
  every target), or of the int8 or binary code, is equal.

## 1. Answer

**Embedding one text at a time is bit-identical everywhere tested; batching
is not.**

1. **Platforms, runtimes and threads: identical** (verified). For each of
   the three models, 30 runs (7 runner images and this Mac; Node 26.13.1
   at 1, 2 and 4 threads everywhere, Electron 45.6.2's utility process at
   1 and 4 threads on 3 of them) gave the same float32 vector, int8 code
   and binary code for every text in every batch layout: 528 vectors per
   run, 47,520 in all, no difference. A text embedded twice in one process
   was identical too.
2. **Batch composition: not identical for the two granite models**
   (verified). The same text embedded alone, in a batch of 8, or padded
   beside a 510- to 512-token text gave a different vector every time
   (0 of 96 identical per model), and the int8 and binary codes differed
   too. The
   differences are large: cosine to the alone vector 0.916 to 0.984
   (granite-97m) and 0.984 to 0.997 (granite-small), 4.7% to 12.8% of
   binary bits flipped. A text twice in one batch equalled the text alone.
   blink-8M, a lookup table, was identical in every layout.
3. **Cause** (inferred): both granite int8 files quantize activations with
   ONNX `DynamicQuantizeLinear`, whose scale comes from the minimum and
   maximum of the whole input tensor, so every text in a batch, and its
   padding, shifts every other text's quantization grid (section 5).
4. **Rankings change** (verified, 20,000 synthetic vectors): a store built
   in batches of 8 against one built one text at a time shared on average
   36 of the top 50 results for granite-97m and 44 for granite-small, and
   the same top result for 77 and 111 of 200 queries (section 6).
5. **Batched results are still repeatable** (verified, point 1): a given
   batch gave the same bits on every platform, runtime and thread count.
   But a record's vector then depends on which other records shared its
   batch, so it is not a function of the record.

So the provenance label may claim that a vector recomputes bit for bit
from the record's text, the pinned model files and runtime, on the tested
platforms, only if every text is embedded in a batch of its own at both
index and query time, or the model passes the batch-invariance test of
section 7 (shown here only for blink-8M, a lookup table; whether a float
or statically quantized transformer passes is unknown, not run). Section
7 proposes the wording.

## 2. What ran

### Machines

| Machine | Image (version) | Kernel or OS build | CPUs | Runs per model |
|---------|-----------------|--------------------|------|----------------|
| this Mac | macOS 27.0.1 (26A434) | 27.0.0 | 18: Apple M5 Max | Node t1, t2, t4; Electron t1, t4 |
| `ubuntu-24.04` | `ubuntu24` 20261129.29.1 | 7.0.0-1020-azure | 4: AMD EPYC 9V74 (granite-97m job), Intel Xeon Platinum 8573C (other job) | Node t1, t2, t4; Electron t1, t4 |
| `ubuntu-24.04-arm` | `ubuntu24-arm64` 20261129.199.1 | 7.0.0-1020-azure | 4, model not reported | Node t1, t2, t4 |
| `ubuntu-26.04` | `ubuntu26` 20261129.15.1 (granite-97m job), 20261207.23.1 (other job) | 7.0.0-1020-azure, 7.0.0-1021-aws | 4: AMD EPYC 9V74, Intel Xeon 6975P-C | Node t1, t2, t4 |
| `ubuntu-26.04-arm` | `ubuntu26-arm64` 20261129.201.1 | 7.0.0-1020-azure | 4, model not reported | Node t1, t2, t4 |
| `windows-2025` | `win25-vs2026` 20261129.326.1 | 10.0.26100 | 4: AMD EPYC 9V74, AMD EPYC 9V45 | Node t1, t2, t4 |
| `windows-11-arm` | `win11-vs2026-arm64` 20261127.230.1 | 10.0.26200 | 4: Cobalt 100, Cobalt 200 | Node t1, t2, t4; Electron t1, t4 |
| `xcode-27` | `macos27` 20261207.0423.1 | 27.2.0 | 3: Apple M1 (Virtual) | Node t1, t2, t4 |

Workflow run [48389253582][run] (head `d4f8382`), 14 jobs (each runner
twice: granite-97m; granite-small and blink-8M), all passed, 2026-12-09
19:43 to 20:40 UTC. Each machine ran each model in 3 or 5 processes, one
per thread count and runtime: 30 runs per model. Node 26.13.1 is the
branch's `.node-version` (`actions/setup-node` on runners, S1's
checksum-checked archive on the Mac). Electron 45.6.2 reports Node 24.23.0
and V8 15.6.75.95; Node 26.13.1 reports V8 14.6.202.34. The Mac's
one-minute load average was 7.0 at the start and 19.3 at the end: this
mission's own granite-97m ranking run (section 6) overlapped it, beside
other delegates' work (`$S/runs/mac-full.meta`, `$S/rank/rank.meta`).

**Threads took effect** (verified): CPU time over wall time for the
granite "alone" pass was 0.96 to 1.03 at one thread, 1.96 to 2.07 at two,
and 3.30 to 4.03 at four (2.56 and 2.72 on the 3-CPU `xcode-27`); the
`stats` of each `S5-HEAD` line in `$S/runs/mac-full.log` and
`$S/ci/48389253582/*.log`.
More than one thread starts worker threads, so the Node runs used no
`--permission` (S1 ran under it at one thread).

### Downloads

None by this mission. The Mac used S1's local, checked copies (npm tree,
models, Node 26.13.1, Electron 45.6.2); runners fetched the same pinned
files through S1's `fetch-models.ts` and `fetch-electron.ts`, which check
each SHA-256 ([S1 note](7141-67-s1-wasm-runtime.md), section 2).

### Text and configurations

Per model, 200 synthetic texts from S1's `synthetic.ts`, with target
lengths in the model's own tokens drawn to S6's mix
([S6 note](7141-67-s6-corpus-counts.md), section 4). Targets: 132 texts
of up to 64 tokens, 12 of 65 to 128, 13 of 129 to 256, 16 of 257 to 512,
and 27 of 256 tokens standing for the 13.3% of S6's texts over 512
tokens, which S6's proposed chunking embeds as 256-token windows. A
generated text has the largest length not above its target, so actual
lengths fall a little short (granite-97m: 133 texts of up to 64 tokens,
11 of 65 to 128; the "256-token" texts 242 to 256 across the models).
Granite counts include the two special tokens, which S6 excludes.
granite-97m's set: median 45.5 tokens, mean 103.5, maximum 511. The
SHA-256 of each model's text set was the same on every machine.

| Configuration | Texts | Batch |
|---------------|------:|-------|
| alone | 200 | the text alone |
| alone-again | 200 | the same, a second time in the same process |
| batch8 | first 64 | 8 consecutive texts, padded to the longest with token id 0 and attention mask 0 (the models' own pad ids are 179935 and 50283) |
| padded | first 32 | the text beside a fixed text of 510 to 512 tokens, padded as batch8 |
| dup2 | first 32 | the text twice |

Codes, from the L2-normalised vector `u` (granite-small's vectors are
normalised for this; its `modules.json` has no `Normalize` module):
binary bit `i` is `u[i] > 0`; int8 is `round(127 * u[i] / max|u|)`, a
symmetric per-vector scale. Scripts: `s5-bitid.ts` (embeds and hashes),
`s5-runner.ts` (one process per thread count and runtime),
`s5-matrix.ts`, `s5-compare.ts` and `s5-cosine.ts` (comparison),
`s5-rank.ts` with `s5-codes.ts` (section 6).

## 3. Platforms, runtimes and threads

Reference: this Mac, Node 26.13.1, one thread. Every run is compared with
the reference's same configuration and text (`$S/ci/48389253582/matrix.md`):

| Model | Runs | alone | alone-again | batch8 | padded | dup2 |
|-------|-----:|-------|-------------|--------|--------|------|
| granite-97m-multilingual-r2 | 30 | 200 of 200 | 200 of 200 | 64 of 64 | 32 of 32 | 32 of 32 |
| granite-small-english-r2 | 30 | 200 of 200 | 200 of 200 | 64 of 64 | 32 of 32 | 32 of 32 |
| blink-8M | 30 | 200 of 200 | 200 of 200 | 64 of 64 | 32 of 32 | 32 of 32 |

Each cell holds in every one of the 30 runs, for the float32 vector, the
int8 code and the binary code alike. The largest difference from the
reference was 0.

This extends S1, which found the same at one thread for six texts in one
batch. Nothing here bounds what other runtimes, Node or V8 versions,
`onnxruntime-web` releases or CPUs would do (inferred).

## 4. Batch composition

Within each run, each configuration is compared with the same run's
"alone" vector of the same text. The numbers are this Mac's; every other
run gave the same bits (section 3).

| Model | Configuration | Identical (float32 / int8 / binary) | Binary bits flipped | Max absolute difference | Max int8 step | Cosine to alone: min, median, max |
|-------|---------------|-----------------------|-------------------|------:|-----:|------------------|
| granite-97m | batch8 | 0 / 0 / 0 of 64 | 3,136 of 24,576 (12.8%) | 0.138 | 25 | 0.9155, 0.9568, 0.9818 |
| granite-97m | padded | 0 / 0 / 0 of 32 | 1,415 of 12,288 (11.5%) | 0.109 | 16 | 0.9449, 0.9686, 0.9838 |
| granite-97m | dup2 | 32 / 32 / 32 of 32 | 0 | 0 | 0 | 1, 1, 1 |
| granite-small | batch8 | 0 / 0 / 0 of 64 | 1,267 of 24,576 (5.2%) | 0.492 | 5 | 0.9844, 0.9933, 0.9972 |
| granite-small | padded | 0 / 0 / 0 of 32 | 580 of 12,288 (4.7%) | 0.423 | 5 | 0.9891, 0.9933, 0.9974 |
| granite-small | dup2 | 32 / 32 / 32 of 32 | 0 | 0 | 0 | 1, 1, 1 |
| blink-8M | each | all | 0 | 0 | 0 | 1, 1, 1 |
| each model | alone-again | 200 / 200 / 200 of 200 | 0 | 0 | 0 | 1, 1, 1 |

- Every component of every differing vector differed (24,576 of 24,576
  and 12,288 of 12,288), and binary bits flipped, so the largest
  difference in units in the last place (ULP) spans a sign change and
  means nothing; the absolute difference and cosine are the measures
  here.
- granite-small's absolute differences are of its raw, unnormalised
  vector; its cosine and codes use the normalised one.
- The longest text of each batch of 8, which gets no padding, changed
  too: cosine to alone 0.949 to 0.982 (granite-97m) and 0.993 to 0.997
  (granite-small) over the 8 batches, sometimes less than its batch-mates
  (`$S/runs/mac-full.log` through `$S/longest.ts`; also recomputed by
  becc-1-s5-evrev).
- Padding used token id 0 with attention mask 0, not each model's own pad
  id. Padding rows enter the tensor-wide minimum and maximum (section 5),
  so the batch8 and padded magnitudes may depend on that choice; the
  verdict does not, since dup2 and the unpadded longest texts show the
  effect without it.

## 5. Why batches differ

- Both granite files hold 48 occurrences of the operator name
  `DynamicQuantizeLinear` (string count over the file, not a parsed graph;
  verified with `grep -a -o`), beside `MatMulInteger`.
- ONNX defines its scale over the whole input tensor `x` (documented,
  [operator page][dql]): "y_scale = (maximum(0, max(x)) - minimum(0,
  min(x))) / (qmax - qmin)".
- So the activations of every row of a batch, padding rows included, set
  the 8-bit grid of every other row (inferred). The observations fit: a
  text twice in one batch leaves the minimum and maximum unchanged and the
  vector equal; a text beside others changes them, unpadded or not.
- blink-8M has no runtime and no quantization; each vector is a mean of
  table rows for that text only (documented: `embed.ts` `loadStatic`;
  [S1 note](7141-67-s1-wasm-runtime.md), section 2).
- Which layout is nearer the unquantized model is unknown: no float32 or
  float16 granite file was run (section 8). S4 measures quality.

## 6. Do top-50 rankings change?

`s5-rank.ts` on this Mac (4 threads; one-minute load average 9.5 to
13.7 in its start and end samples; the granite-97m run overlapped the
Mac run of section 3): 20,000
synthetic texts in the same length mix, embedded twice: "alone" (each text
by itself) and "batch8" (sorted by length, then batches of 8, as a
throughput-minded indexer would). 200 queries of 4 to 24 tokens, each
embedded alone, ranked against both stores, ties broken by text index.
"Pipeline" is the design of research 7141-61 section 7: binary Hamming
scan for 400 candidates, rescored by the float32 query against the int8
codes times their scale. Results: `$S/rank/rank-*-full.json`.

| Model | Store vectors identical | Binary bits flipped | Cosine alone to batch8: min, median, max |
|-------|------:|------|------|
| granite-97m | 0 of 20,000 | 10.3% | 0.9268, 0.9756, 0.9942 |
| granite-small | 0 of 20,000 | 4.3% | 0.9880, 0.9956, 0.9988 |

| Model | Comparison | Identical top 50 | Same top 1 | Top-50 overlap: mean (min) | Top-10 overlap: mean (min) |
|-------|------------|------:|------:|------|------|
| granite-97m | exact, alone vs batch8 | 0 of 200 | 77 | 36.1 (19) | 6.2 (0) |
| granite-97m | pipeline, alone vs batch8 | 0 of 200 | 79 | 35.2 (19) | 6.1 (0) |
| granite-97m | for scale: pipeline vs exact, alone | 21 of 200 | 185 | 46.2 (32) | 9.6 (7) |
| granite-small | exact, alone vs batch8 | 0 of 200 | 111 | 43.7 (9) | 6.9 (0) |
| granite-small | pipeline, alone vs batch8 | 0 of 200 | 108 | 42.2 (8) | 6.8 (0) |
| granite-small | for scale: pipeline vs exact, alone | 32 of 200 | 192 | 46.1 (29) | 9.6 (7) |

- Batching moves the rankings more than the binary-and-int8 pipeline
  does: for granite-97m the pipeline keeps the exact top result for 185
  queries, batching for 77.
- The synthetic texts draw on a few hundred words, so many neighbours are
  near ties and a small change reorders them; real text would likely
  reorder less (inferred). The comparison is between two stores, not
  against relevance judgements.
- Across platforms no ranking test was needed: the vectors were identical
  (section 3), and a scan in JavaScript doubles with ties broken by ID
  gives the same order for the same vectors (inferred, research 7141-61
  section 7).
- Context, not a timing result: under that load, embedding the 20,000
  texts took 930 s alone (with the 200 queries) and 832 s in sorted
  batches of 8 (granite-97m), 905 s and 823 s (granite-small). S2 owns
  throughput.

## 7. Proposed RFC-0012 text

For the session commander; requirement IDs are the RFC's to assign.

- **One text per inference.** The core shall embed each input (a record's
  text or one window of it) in an inference run of its own, at index time
  and at query time, so that a vector depends only on its input, the
  model files and the runtime. Batching inputs is allowed only for a model
  whose embedding of one input does not depend on the others in its batch,
  shown by the capability test below (S5: granite int8 files fail it,
  blink-8M passes).
- **What a vector records.** Each stored vector shall reference an
  embedding-model row holding the model repository, 40-hex commit and the
  SHA-256 of every file the embedder reads (ONNX, external data,
  `tokenizer.json`, pooling and normalisation configuration), the runtime
  package version and the SHA-256 of its `.wasm` file, and the input
  recipe (fields embedded, role label, window size and stride, truncation
  rule, one input per inference). Per vector it shall record the record
  hash, the window's token offsets and the SHA-256 of the float32 vector
  (little-endian). The thread count need not be recorded while the app
  and CLI use only thread counts the capability test runs: 1, 2 and 4
  threads gave identical vectors (S5); more were not tested.
- **What the label may claim.** A semantic result shall be labelled
  derived, naming the model (short commit) and the method ("cosine over
  int8, binary candidates" or as built), and may say that its vector
  recomputes bit for bit from the record's text with the recorded model
  files and runtime. It shall not claim more: not that the result set is
  complete or that a miss means absence (RFC-0001 REQ-UI-031), not
  "authentic" or "verified evidence" (REQ-UI-029) nor "verified" alone
  (proposed here), and not identity on a
  platform, runtime or `onnxruntime-web` version the capability test did
  not run.
- **Capability test** (RFC-0001 REQ-STO-005, extending S1's proposal):
  on every runner of the platform matrix, under the floor Node, the
  `.node-version` Node and Electron's utility process, at 1 thread and at
  the largest thread count the app or CLI uses, embed a fixed synthetic
  set one input per inference with each bundled model and fail unless
  every vector's SHA-256, and its int8 and binary codes' SHA-256, equal
  the recorded values; and, for any model the build batches, fail unless
  an input's vector alone equals its vector in a batch of 8 mixed lengths
  padded as production pads.
- **Recompute check** (optional, for `viewsesh verify`): re-embed a
  sample of stored inputs and compare each vector's SHA-256 with the
  recorded one, reporting a mismatch as derived data that did not
  recompute, never as a change to a source.
- **Model or runtime change**: a new model file, commit, runtime version
  or input recipe is a new embedding-model row, and its vectors are new
  derived rows (append-only by model ID, research 7141-61 section 11).

## 8. Not run

- Node 24 (the CLI floor, 24.22.3 then 24.24.0) at more than one thread or
  in batches; S1 ran it at one thread and one batch. Electron's Node
  24.23.0 was run.
- Node with `--permission` at more than one thread (it would need
  `--allow-worker`).
- More than 4 threads; batch sizes other than 1, 2 and 8; other orders
  within a batch; inputs over 512 tokens (all inputs here are 512 or
  fewer).
- A float32, float16 or statically quantized granite file, which would
  show whether batch sensitivity is the int8 file's alone; none was
  downloaded (it would need a tool evaluation first).
- Electron's utility process on 5 of the 7 runner images; Windows 11 x64
  and Windows 11 26H2 (no hosted runner; S1 note section 9).
- A ranking test on runners (vectors were identical); a quality judgement
  of the two layouts (S4). The query vectors of section 6 were not saved,
  so its ranking figures can be rechecked only by re-embedding; the store
  vectors were saved and rechecked (`$S/rank/*.f32`).
- Padding with each model's own pad id.
- Real transcript text: all text was synthetic, from a small vocabulary.
- A parsed ONNX graph: the operator count is a string count.
- A network audit of the Electron runs, of the Windows and macOS runners
  and of this Mac's runs. On the Linux runners every Node run went under
  `strace`; each of the 8 jobs' positive control (a loopback connect)
  counted 1 `AF_INET` call and each of their 24 Node runs counted 0
  (`strace:` lines in `$S/ci/48389253582/*.log`).

One relay artefact, not an embedding difference: in the Mac's Electron
one-thread run, the main process wrote "utility exit" into the middle of
one relayed line; `s5-compare.ts` rejoins such lines, and the rejoined
hash equals the other runs' (`$S/runs/mac-full.log`).

## Sources

Read 2026-12-09.

| Topic | Source |
|-------|--------|
| Harness, workflow | branch `docs/7141-67-search-spike-runs-s5`: `spike/search/s5/`, `.github/workflows/spike-search-s5.yml` at `d4f8382` (run) and `99d42a6` (analysis) |
| Runner logs | [run 48389253582][run]; copies in `$S/ci/48389253582/`, identity matrix `matrix.md` and `matrix.json` there |
| Mac logs | `$S/runs/mac-full.log`, `mac-full.meta`, `mac-full-matrix.json`, `mac-full-cosine.json`; ranking `$S/rank/` |
| `DynamicQuantizeLinear` | [ONNX operator page][dql] (browser) |
| viewsesh notes and RFC | [research 7141-61](7141-61-search-research.md) sections 7, 11, 12 and 14; [S1 note](7141-67-s1-wasm-runtime.md); [S6 note](7141-67-s6-corpus-counts.md); [RFC-0001](../../rfcs/0001-architecture.md) REQ-STO-005, REQ-UI-029, REQ-UI-031 |

[run]: https://github.com/nobul-tech/viewsesh/actions/runs/48389253582
[dql]: https://onnx.ai/onnx/operators/onnx__DynamicQuantizeLinear.html
