# Spike S2: embedding throughput and first-build time

**Intent**: **Purpose**: Answer spike S2 of
[research 7141-61](7141-61-search-research.md) (section 14): the
throughput of granite-embedding-97m-multilingual-r2,
granite-embedding-small-english-r2 (both int8) and blink-8M at several
sequence lengths, one thread and four, on the reference runner, a small
Mac and the 128 GB Mac; and from it the first-build time of the vector
index for the commander's corpus and for 10, 50 and 300 GB of
transcripts, the model choice and the Mac-only question. **Scope**: the
WebAssembly runtime of [S1](7141-67-s1-wasm-runtime.md), synthetic
text, GitHub-hosted runners and this Mac, 2026-12-09. NOT query latency
(S3, S8), retrieval quality (S4) or bit-identity (S5). NOT an RFC:
section 9 proposes text. **Audience**: Orchestrator
7141-67-search-spikes and session commander 7141, who writes RFC-0012.

v1.3 (2026-12-10, orchestrator 7141-67-search-spikes): every runner
figure is data, never a target (the commander's order, D7141-149);
targets are set on the commander's Mac (mission 7141-79); the arm64
thread default is an open question for a maintainer-owned machine, not a
runner contention run. v1.2 (2026-12-09): evidence review 0cbb-1 applied (the arm64 runners stay
slower than x64 at four threads; CPU-time ratios per machine; memory in
GiB and about 40% less for granite-small at batch 1; blink-8M up to 7,300;
the arm64 cost of the one-thread default; rounding); S8's thread figures
read from its note (1.0 to 1.4x, batched). v1.1: doc review 0cbb-2
(wrapping, wording; "Thr" defined;
the arm64 runners' blink-8M rates named; S4, S5 and S8 linked in
Sources; no finding changed). v1.0 (2026-12-09), mission
43b2-2-s2-speed (7141-67).

Conventions:

- **Labels**: **verified** (measured here), **estimate** (arithmetic on
  measured rates and S6's counts), **inferred** (reasoned, not measured),
  **unknown**.
- **Rate**: embeddings (vectors) per second, one process, model loaded
  and warmed up. "Batch 1" embeds one text per inference call.
- **Length**: for the granite models, the model input in tokens, the two
  special tokens included; for blink-8M, tokens (it adds none). "Mix" is
  S6's real length mix (section 2).
- **Runner figures are data, not targets.** The commander ordered on
  2026-12-10 that GitHub-hosted CI runners never be used to judge
  performance (D7141-149). Every rate, time and projection measured on a
  runner here, "the reference runner" and "the reference machine"
  included, is evidence of how the code behaves, never a target or a pass
  mark; targets are set on the commander's Mac (mission 7141-79).
- **Harness**: `spike/search/s2/` on branch
  `docs/7141-67-search-spike-runs-s2`, never merged. `$S` is the
  mission's scratch directory (`.scratch/session-43b2-2-s2/`), which holds
  every log named below.

## 1. Answer

1. **One text per inference costs nothing on real lengths.** S4 and S5
   found that a granite vector depends on its batch-mates (section 4), so
   batch 1 is the policy rate here. On S6's mix, batch 1 is the fastest
   batch size on every machine but `xcode-27` at four threads; padding
   makes larger batches slower (verified, section 4).
2. **granite-97m at batch 1, mix** (verified, section 3): the reference
   runner embeds 4.76 vectors per second on one thread (range over three
   jobs 4.10 to 4.77) and 8.85 on four (7.65 to 9.04); this Mac 4.78 and
   14.7; Windows x64 3.74 and 7.07; the arm64 runners 1.6 and 5.9 to 6.0;
   the small-Mac proxy 2.40 and 2.65.
3. **First build** of the natural-language index (estimate, section 5),
   reference runner, one thread / four threads: the corpus (2.16 GB) in
   4.4 to 4.9 h / 2.4 to 2.6 h; 10 GB in 20 to 23 h / 11 to 12 h; 50 GB in
   4.3 to 4.7 days / 2.3 to 2.5 days; 300 GB in 25 to 28 days / 14 to 15
   days. Embedding tool output and tool-call arguments too multiplies each
   by about 11.
4. **Model choice**: granite-97m stays. The English small r2 is no faster
   (within 5% of granite-97m on the mix everywhere but `xcode-27` at four
   threads, where it is 11% slower) and needs about 6% more vectors (S6).
   Its file is about half the size (52.5 against 97.9 MB) and it uses
   about 40% less memory at batch 1 (0.58 against 0.98 GiB). blink-8M
   embeds 2,900 to 7,300 vectors per second at batch 1 on the mix, 775 to
   1,900 times granite-97m's one-thread rate: 300 GB in at most 1.1 h.
5. **Threads**: on four logical CPUs, four threads take every core for
   1.9x (x64) to 3.7x (arm64); on 3 vCPUs they gain 1.1x; on this Mac
   they take 4 of 18 cores for 3.1x. Default the background build to one
   thread on four logical CPUs or fewer (section 6). On the 4-CPU arm64
   runners that default costs most: 10 GB takes 59 to 66 h instead of 16
   to 18 h, and their query contention was not measured.
6. **The Mac-only question does not arise from S2.** Per thread, Linux
   x64 matches this Mac (4.76 against 4.78 vectors per second), Windows
   x64 is about a fifth slower (3.74) and the arm64 runners run at about a
   third of its rate (1.6). What is slow is granite on any CPU at hundreds
   of gigabytes, on every platform, and a macOS accelerator (S7) would not
   change that for Windows and Linux (section 7).

## 2. What ran

### Machines

| Machine | Stands for | Hardware, as reported | Image | Runs |
|---------|------------|-----------------------|-------|-----:|
| `ubuntu-24.04` | the reference machine (RFC-0001: 4 vCPU, 16 GB) | 4 vCPU, 15.3 to 15.6 GB; job 1 Intel Xeon 6975P-C, job 2 AMD EPYC 9V74, job 3 AMD EPYC 7763 | ubuntu24 20261129.29.1 | 3 jobs |
| `ubuntu-24.04-arm` | Linux arm64 | 4 vCPU, 15.6 GB; CPU not reported | ubuntu24-arm64 20261207.207.1 | 1 job |
| `windows-2025` | Windows x64 (Windows Server 2025, not Windows 11) | 4 vCPU, 16 GB, AMD EPYC 7763 | win25-vs2026 20261129.326.1 | 1 job |
| `windows-11-arm` | Windows 11 arm64 | 4 vCPU, 16 GB, Cobalt 100 | win11-vs2026-arm64 20261127.230.1 | 1 job |
| `xcode-27` | the 8 or 16 GB Mac (proxy) | 3 vCPU, 7 GB, Apple M1 (Virtual) | macos27 20261123.0387.2 | 1 job |
| this Mac | the 128 GB Mac | Apple M5 Max, 18 cores (`hw.perflevel0` 6, `hw.perflevel1` 12), 128 GB, macOS 27.0.1 (26A434) | n/a | 3 repeats |

No 8 or 16 GB Mac was available. `xcode-27`, a 3-vCPU M1 virtual machine
with 7 GB, stands in for it; a physical M1 or later with 8 or 16 GB and
four or more performance cores would likely be faster (inferred).

Runner jobs: run [48388602661][run], 2026-12-09, at branch head
`b650f9dfd3b37e7fca0b58e1542350e13055bc24c3194307d6244e848b001339`
(the repository uses SHA-256 object IDs); jobs 148605833297,
148605833435 and 148605832996 (`ubuntu-24.04` jobs 1 to 3), 148605833193
(`ubuntu-24.04-arm`), 148605833287 (`windows-2025`), 148605833284
(`windows-11-arm`), 148605832454 (`xcode-27`); all passed. Logs: `$S/ci/`.
This Mac: three repeats, 22:46 to 23:23 UTC, logs `$S/runs/mac-rep*.log`;
one-minute load average 2.6 to 8.7 before each model's run, other
delegates' work running at the same time.

### Software

- Node 26.13.1, the `.node-version` pin of the spike's base: on runners
  from `actions/setup-node`, on this Mac from S1's checksum-checked
  archive. The spikes keep the pins of their base; `main` now pins
  26.15.0.
- `onnxruntime-web` 1.31.1 (`wasm` backend) and `@huggingface/tokenizers`
  0.2.0 from S1's lockfile (`npm ci --ignore-scripts`); the models at
  S1's pinned commits, size and SHA-256 checked by `fetch-models.ts`
  (S1 section 2). S2 downloaded nothing new.
- Pooling as S1: granite-97m CLS and L2-normalized; granite-small CLS,
  not normalized (S2 times the model, not the normalization); blink-8M
  the mean of token rows.

### Method

- `s2-runner.ts` runs `s2-bench.ts` once per model and thread count, each
  in its own process: one thread under `node --permission` with read
  grants for the harness and the models only (the CLI's case); four
  threads without `--permission`, because `onnxruntime-web` then starts
  worker threads (the app's case: its utility process runs the core and
  does not enforce `--permission`, S1 section 5). blink-8M is plain
  TypeScript with no threads and runs once.
- Each process loads its model, embeds one short warm-up text, then times
  lengths 64, 128, 256 and 512 and the mix, each at batch sizes 1, 8 and
  32. A fixed-length cell embeds a pool of 32 synthetic texts of exactly
  that length (`synthetic.ts`), batch after batch, for at least 5 s and two
  batches. The CPU time of a four-thread cell was 3.85 to 4.0 times its
  wall time on the Linux runners, `windows-11-arm` and this Mac, and 2.7
  to 3.9 on `windows-2025` (section 3), so four threads ran (verified).
- **The mix** rebuilds S6's 2,050 vectors (whole texts of at most 512
  tokens, longer texts cut into 256-token windows) from the aggregates S6
  published, by the granite-97m tokenizer: 446 vectors of 3 to 44 content
  tokens, 143 of 45 to 64, 55 of 65 to 128, 60 of 129 to 256, 69 of 257
  to 512, 119 last windows of 1 to 256 and 1,158 full windows of 256. Its
  token total is within 0.3% of S6's measured 372,504. The bench takes
  128 vectors at evenly spaced quantiles (mean 182 tokens with the special
  tokens), sorted by length, and embeds all of them at each batch size.
- Text is synthetic only; no real transcript was read.

## 3. Throughput at batch 1

Vectors per second, median over the three reference jobs and the three
Mac repeats (range in parentheses), one job elsewhere. "Thr" is the
thread count; "tok/s" is the mix's tokens per second.

| Machine | Model | Thr | 64 | 128 | 256 | 512 | Mix | Mix tok/s |
|---------|-------|----:|---:|----:|----:|----:|----:|----------:|
| `ubuntu-24.04` | granite-97m | 1 | 15.3 (13.3-15.6) | 7.53 (6.56-7.70) | 3.43 (2.93-3.43) | 1.38 (1.18-1.43) | 4.76 (4.10-4.77) | 866 |
| `ubuntu-24.04` | granite-97m | 4 | 24.7 (20.6-25.1) | 13.4 (11.8-14.0) | 6.20 (5.62-6.59) | 2.82 (2.40-2.92) | 8.85 (7.65-9.04) | 1,609 |
| `ubuntu-24.04` | granite-small | 1 | 14.8 (12.8-15.0) | 7.26 (6.23-7.29) | 3.23 (2.77-3.33) | 1.31 (1.13-1.39) | 4.54 (3.87-4.64) | 824 |
| `ubuntu-24.04` | granite-small | 4 | 23.7 (20.3-24.1) | 13.3 (11.5-13.4) | 6.30 (5.48-6.40) | 2.76 (2.37-2.84) | 8.51 (7.39-8.76) | 1,545 |
| `ubuntu-24.04-arm` | granite-97m | 1 | 4.91 | 2.44 | 1.17 | 0.53 | 1.64 | 298 |
| `ubuntu-24.04-arm` | granite-97m | 4 | 15.7 | 8.76 | 4.35 | 2.02 | 6.00 | 1,091 |
| `ubuntu-24.04-arm` | granite-small | 1 | 4.84 | 2.42 | 1.15 | 0.53 | 1.61 | 292 |
| `ubuntu-24.04-arm` | granite-small | 4 | 15.2 | 8.74 | 4.30 | 1.99 | 5.89 | 1,070 |
| `windows-2025` | granite-97m | 1 | 12.0 | 6.38 | 2.84 | 1.16 | 3.74 | 680 |
| `windows-2025` | granite-97m | 4 | 17.8 | 11.0 | 5.30 | 0.73 | 7.07 | 1,285 |
| `windows-2025` | granite-small | 1 | 12.3 | 6.06 | 2.69 | 1.10 | 3.78 | 687 |
| `windows-2025` | granite-small | 4 | 18.4 | 10.7 | 5.15 | 2.28 | 7.07 | 1,284 |
| `windows-11-arm` | granite-97m | 1 | 4.83 | 2.43 | 1.16 | 0.53 | 1.62 | 295 |
| `windows-11-arm` | granite-97m | 4 | 14.6 | 8.65 | 4.26 | 1.99 | 5.87 | 1,068 |
| `windows-11-arm` | granite-small | 1 | 4.78 | 2.38 | 1.14 | 0.52 | 1.60 | 290 |
| `windows-11-arm` | granite-small | 4 | 14.8 | 8.67 | 4.27 | 1.98 | 5.91 | 1,074 |
| `xcode-27` | granite-97m | 1 | 7.04 | 3.16 | 1.62 | 0.81 | 2.40 | 436 |
| `xcode-27` | granite-97m | 4 | 4.58 | 2.99 | 1.59 | 1.06 | 2.65 | 482 |
| `xcode-27` | granite-small | 1 | 7.59 | 3.82 | 1.76 | 0.69 | 2.43 | 442 |
| `xcode-27` | granite-small | 4 | 5.71 | 3.11 | 1.78 | 0.86 | 2.35 | 426 |
| this Mac | granite-97m | 1 | 14.1 (14.0-14.5) | 7.19 (6.75-7.27) | 3.36 (3.18-3.46) | 1.57 (1.41-1.60) | 4.78 (4.16-4.83) | 869 |
| this Mac | granite-97m | 4 | 43.9 (35.2-44.0) | 21.3 (18.6-22.3) | 10.7 (9.39-11.0) | 4.95 (4.49-5.02) | 14.7 (14.4-15.0) | 2,674 |
| this Mac | granite-small | 1 | 13.9 (13.4-13.9) | 6.70 (6.03-7.09) | 3.34 (3.20-3.39) | 1.53 (1.41-1.55) | 4.70 (4.59-4.73) | 854 |
| this Mac | granite-small | 4 | 47.3 (43.6-47.6) | 22.9 (21.6-23.2) | 11.0 (10.6-11.1) | 5.09 (4.99-5.12) | 15.2 (14.8-15.2) | 2,756 |

blink-8M, one thread, batch 1, vectors per second: 1,032 to 2,717 at
length 512 and 7,776 to 21,690 at 64; on the mix 3,689 (2,876-3,947) on
the reference runner, 3,056 on `ubuntu-24.04-arm`, 2,874 on
`windows-11-arm`, 2,945 on `windows-2025`, 3,391 on `xcode-27` and 7,325
(5,162-7,595) on this Mac. A blink-8M mix cell is one pass of 17 to
45 ms, too short to time steadily.

Notes:

- The three reference jobs ran on three CPU models; the EPYC 7763 job was
  the slowest (granite-97m mix 4.10 and 7.65 against 4.76 to 4.77 and
  8.85 to 9.04).
- `windows-2025`'s four-thread granite-97m cell at 512 (0.73, with CPU
  time only 2.7 times wall time) is an outlier in a single job; its
  neighbours and granite-small's 512 cell (2.28) are not.
- `xcode-27` started its first model at a load average of 67 (the
  virtual machine was still starting); the other `xcode-27` rows started
  below 7.
- Mac repeat 1 ran under the network audit (section 8), whose `lsof`
  sampling (about one call every 0.19 s) may explain its lower one-thread
  rows (granite-97m mix 4.16 against 4.78 and 4.83).

## 4. Batch size, and why batch 1 is the policy rate

S4 (43b2-4) and S5 (43b2-5) found that the granite int8 files quantize
activations with `DynamicQuantizeLinear`, whose scale is computed over
the whole batch tensor, so a text's vector changes with its batch-mates
(none of their vectors were identical alone and batched; cosine 0.92 to
0.98). RFC-0012 is likely to require one text per inference; the
projections here use batch 1. Each granite file holds the operator name
48 times (counted here with `grep`; S4 and S5 also count 48 each).
blink-8M has no batch dependence.

granite-97m, vectors per second at batch 1 / 8 / 32 (median):

| Machine | Thr | 64 | 512 | Mix |
|---------|----:|----|-----|-----|
| `ubuntu-24.04` | 1 | 15.3 / 15.9 / 15.5 | 1.38 / 1.33 / 1.21 | 4.76 / 4.19 / 2.79 |
| `ubuntu-24.04` | 4 | 24.7 / 31.2 / 30.6 | 2.82 / 2.74 / 2.57 | 8.85 / 8.28 / 5.81 |
| this Mac | 1 | 14.1 / 14.7 / 14.2 | 1.57 / 1.54 / 1.47 | 4.78 / 4.29 / 2.96 |
| this Mac | 4 | 43.9 / 46.8 / 46.2 | 4.95 / 4.96 / 4.71 | 14.7 / 13.8 / 10.1 |
| `xcode-27` | 4 | 4.58 / 10.5 / 9.47 | 1.06 / 1.29 / 1.57 | 2.65 / 4.48 / 3.40 |

- On equal short lengths batching helps. At length 64 the best of
  batches 8 and 32 gains up to 5% at one thread (16% on
  `windows-2025`), 22% to 42% at four threads on the 4-CPU runners, 7%
  on this Mac, and 2.3 times on `xcode-27`. At 512 it gains little or
  loses, except on `xcode-27` at four threads and in `windows-2025`'s
  outlier cell.
- On the mix, batches of 8 and 32 add 9% and 42% padding tokens even when
  sorted by length (25,408 and 33,056 tokens against 23,281), and are
  slower than batch 1 on every machine but `xcode-27` at four threads,
  where one text cannot keep four threads busy on three vCPUs.
- So one text per inference, which S4 and S5 call for, costs nothing on
  S6's lengths (verified, every machine with four or more CPUs).

## 5. First-build time

Estimate: vectors from S6 section 6 (whole texts to 512 tokens, else
256-token windows: 75,430 to 83,678 for the corpus, 34,900 to 38,700 per
GB of transcript with the granite-97m tokenizer, about 6% more with the
English one), divided by the batch-1 mix rate. Natural-language text only
(user and assistant messages and thinking), as S6 proposes.

granite-97m:

| Machine | Thr | Mix rate | Corpus, 2.16 GB | 10 GB | 50 GB | 300 GB |
|---------|----:|---------:|----------------:|------:|------:|-------:|
| `ubuntu-24.04` | 1 | 4.76 | 4.4 to 4.9 h | 20 to 23 h | 102 to 113 h | 25 to 28 days |
| `ubuntu-24.04` | 4 | 8.85 | 2.4 to 2.6 h | 11 to 12 h | 55 to 61 h | 14 to 15 days |
| `ubuntu-24.04-arm` | 1 | 1.64 | 13 to 14 h | 59 to 66 h | 296 to 328 h | 74 to 82 days |
| `ubuntu-24.04-arm` | 4 | 6.00 | 3.5 to 3.9 h | 16 to 18 h | 81 to 90 h | 20 to 22 days |
| `windows-2025` | 1 | 3.74 | 5.6 to 6.2 h | 26 to 29 h | 130 to 144 h | 32 to 36 days |
| `windows-2025` | 4 | 7.07 | 3.0 to 3.3 h | 14 to 15 h | 69 to 76 h | 17 to 19 days |
| `windows-11-arm` | 1 | 1.62 | 13 to 14 h | 60 to 66 h | 299 to 332 h | 75 to 83 days |
| `windows-11-arm` | 4 | 5.87 | 3.6 to 4.0 h | 17 to 18 h | 83 to 92 h | 21 to 23 days |
| `xcode-27` | 1 | 2.40 | 8.7 to 9.7 h | 40 to 45 h | 202 to 224 h | 51 to 56 days |
| `xcode-27` | 4 | 2.65 | 7.9 to 8.8 h | 37 to 41 h | 183 to 203 h | 46 to 51 days |
| this Mac | 1 | 4.78 | 4.4 to 4.9 h | 20 to 23 h | 101 to 113 h | 25 to 28 days |
| this Mac | 4 | 14.7 | 1.4 to 1.6 h | 6.6 to 7.3 h | 33 to 37 h | 8 to 9 days |

- **granite-small** takes 2% to 19% longer than granite-97m on every row:
  its rate is within 5% (11% lower on `xcode-27` at four threads) and it
  needs about 6% more vectors (S6).
- **blink-8M** builds 300 GB in 47 min to 1.1 h on the runners and 24 to
  26 min on this Mac; 10 GB in about 2 min.
- **Tool text.** S6 found tool output 9.0 times, and tool output plus
  tool-call arguments 10.2 times, the bytes of the natural-language text.
  Embedding them too, at the same bytes per token and vector mix, makes
  each build about 10 to 11.2 times longer: 10 GB on the reference runner
  in 9.5 to 10.6 days at one thread and 5.1 to 5.7 days at four (estimate;
  tool output is not natural language, and its token mix was not
  measured).
- **In the background**: at one thread the reference runner indexes
  about 17,000 vectors an hour, about half a gigabyte of transcript
  (estimate), so search over the newest sessions can start within minutes
  if the build goes newest first, while older content follows over hours
  or days (D7141-114; inferred).

### Load time and memory

Medians per process, over all machines. Load is the model, tokenizer
and ONNX session; RSS in GiB (the bench logs MiB). "Peak, whole bench"
is the process's peak RSS with batch 32 at 512 tokens included; "peak at
batch 1" comes from a separate run on this Mac of lengths 512 and the mix
at batch 1 only, every process without `--permission`
(`$S/runs/mac-mem-b1.log`).

| Model | Load, this Mac | Load, runners | RSS after load | Peak, whole bench | Peak at batch 1, this Mac (1 / 4 threads) |
|-------|---------------:|--------------:|---------------:|------------------:|-------------------------------------------:|
| granite-97m | 0.55 to 0.57 s | 1.3 to 2.3 s | 0.67 to 0.88 GiB | 1.53 to 2.08 GiB | 0.98 / 0.99 GiB |
| granite-small | 0.21 to 0.22 s | 0.5 to 0.9 s | 0.26 to 0.38 GiB | 2.20 to 2.55 GiB | 0.58 / 0.60 GiB |
| blink-8M | 0.10 s | 0.21 to 0.28 s | 0.12 to 0.15 GiB | 0.19 to 0.23 GiB | not run |

granite-97m's resident size after load (0.67 to 0.88 GiB for a 97.9 MB
model file) comes mostly from its 25 MB, 180,000-token tokenizer
(inferred, not profiled).

## 6. Threads and the background build

Four threads against one, batch 1, granite-97m, median rate ratio
(granite-small within 0.3 in these columns, except at `windows-2025`'s
outlier, where it gains 2.07):

| Machine | Logical CPUs | 64 | 256 | 512 | Mix | Cores the build takes at four threads |
|---------|-------------:|---:|----:|----:|----:|---------------------------------------|
| `ubuntu-24.04` | 4 | 1.61 | 1.81 | 2.04 | 1.86 | all 4 |
| `windows-2025` | 4 | 1.49 | 1.87 | 0.63 (outlier) | 1.89 | all 4 |
| `ubuntu-24.04-arm` | 4 | 3.20 | 3.72 | 3.81 | 3.66 | all 4 |
| `windows-11-arm` | 4 | 3.02 | 3.67 | 3.75 | 3.62 | all 4 |
| `xcode-27` | 3 | 0.65 | 0.98 | 1.31 | 1.10 | more than all 3 |
| this Mac | 18 | 3.12 | 3.18 | 3.15 | 3.08 | 4 of 18 (22%) |

- On the x64 runners four threads give under twice one thread's rate
  while occupying all four vCPUs; the arm64 runners scale almost
  linearly. Why the x64 runners scale less was not measured (SMT
  siblings are one possible cause; unknown).
- S8 (section 3, "The writer side") ran the embedding process at
  priority 19 beside a query load on `ubuntu-24.04`, in batches of 32
  and 256: four threads gave 1.0 to 1.4 times the one-thread rate (1.4x
  at batch 32: 3.30 against 2.32 vectors per second), while keyword p99
  rose 1.4 to 1.7 times and semantic p99 2.5 to 2.8 times. Its rates are
  batched, so they compare with this note's only roughly; its thread gain
  is below this note's 1.86x, as contention with queries would predict
  (inferred).
- So on four logical CPUs or fewer, four threads cost the user every
  core and query latency (S8, x64) for at most 1.9x on x64. Default the
  background build to one thread there, as S8 also proposes, and use more
  only on machines with spare cores (section 9). On the 4-CPU arm64
  runners four threads gain 3.7x, and the one-thread default makes them
  the slowest machines measured (10 GB in 59 to 66 h); their query cost
  at four threads was not measured, so the arm64 default is open
  (section 10).

## 7. Model choice and the Mac-only question

- **granite-97m is fast enough for v0.1's tens of gigabytes**, if the
  build runs in the background, resumable and newest first: 10 GB in
  about a day at one thread on the reference runner, about half that at
  four threads. It is not fast enough for hundreds of gigabytes on any
  CPU: weeks to months (section 5).
- **granite-small-english-r2** is not faster; choose it only for its
  smaller memory at batch 1 (0.58 against 0.98 GiB; with batches of 32
  its peak is higher) and file (52.5 against 97.9 MB, `models.json`), at
  the cost of multilingual text (D7141-109 keeps it as the
  fallback if S2 showed granite-97m too slow; S2 shows no speed reason to
  fall back).
- **blink-8M** is the model that scales: 300 GB in about an hour on a
  runner. Its retrieval is about 10 to 15 points lower than a transformer
  (research 7141-61 section 4), so it fits a first, fast index that
  granite refines in the background, if S4 shows its quality is useful
  (inferred; not measured here).
- **Mac-only (S7)**: research 7141-61 section 10 takes a macOS-only split
  only if CPU indexing on Windows and Linux is too slow. Per thread,
  Linux x64 matches this Mac, Windows x64 is about a fifth slower and the
  arm64 runners run at about a third of its rate; with four threads the
  arm64 runners close most of the gap (6.0 and 5.9 against 7.1 and 8.9 on
  the mix) but stay slower than the x64 ones. The slow case is arm64 at
  one thread, on Windows and Linux alike, and a Core ML or WebGPU
  accelerator on Macs would not help it. The scale problem is the same
  everywhere; S7 can wait for v0.2 as an accelerator (inferred).

## 8. Network audit

- This Mac, repeat 1: S1's `audit.sh` listed the internet sockets of the
  runner and every `s2-bench.ts` process with `lsof -i` every 0.1 s:
  4,086 samples over 12.6 min, six processes, no socket (verified,
  `$S/runs/mac-rep1-audit.log`). This run had no positive control of its
  own; S1's showed the method sees a held socket (S1 section 6).
- One-thread runs ran under Node 26.13.1's permission model, which
  refuses a connect (S1 section 5). The four-thread runs on runners were
  not audited: `strace` would slow every thread.

## 9. Proposed RFC-0012 text

For the session commander; requirement IDs are the RFC's to assign.

- Indexing shall embed one text per inference call (S4, S5: the int8
  model's dynamic quantization makes a vector depend on its batch-mates;
  S2: on real lengths batch 1 is also the fastest).
- Indexing shall run in the utility process as a background job, newest
  sessions first, resumable after a restart and after Pause, writing
  vectors as it goes, so search answers from what is indexed (D7141-114,
  D7141-123, D7141-126).
- A model change or a Reindex rebuilds every vector (D7141-117,
  D7141-126), so it takes as long as a first build: the old index shall
  answer queries until the new one is complete.
- The indexing job shall use one embedding thread on machines with four
  logical CPUs or fewer, and at most min(4, floor(logical CPUs / 4))
  threads otherwise, with a setting to change it (S2: four threads take
  every core of a 4-CPU machine for at most 1.9x on x64; S8: keyword p99
  rises 1.4 to 1.7x and semantic p99 2.5 to 2.8x, and S8 proposes the
  same one-thread rule). Whether 4-CPU arm64 machines, where four threads
  gain 3.7x, should use more is an open question, to be measured on a
  maintainer-owned arm64 machine, not a runner (D7141-149).
- The app shall show indexing progress and an estimate of the time left,
  from the measured rate, so a first build of hours to days is visible
  (S2: 10 GB in 20 to 23 h at one thread on the reference machine).
- Sizing data for the RFC, not targets (D7141-149): on the
  `ubuntu-24.04` runner, granite-97m embeds 4.8 vectors per second at one
  thread on S6's length mix (8.9 at four); the commander's corpus builds
  in about 5 h, 10 GB in about a day, 50 GB in 4 to 5 days, at one thread
  (S2, estimate). Targets come from the commander's Mac (mission 7141-79).
- Embedding shall cover the natural-language text S6 names; embedding
  tool output would multiply the build by about 11 (S2, S6).
- RFC-0012 should decide, after S4, whether blink-8M builds a first index
  for libraries of hundreds of gigabytes; granite-97m alone needs weeks
  there on every platform.

## 10. Not run

- A physical 8 or 16 GB Mac; `xcode-27` stood in for it.
- Windows 11 x64 (no GitHub-hosted runner runs it) and repeats on the
  runners other than `ubuntu-24.04`.
- More than four threads; thread counts between one and four.
- An embedding job beside query load or at low priority (S8 did, on
  `ubuntu-24.04` and this Mac); query contention on an arm64 machine.
- A network audit of the runner jobs.
- Tool-output text: its rate and token mix were not measured; the
  factor of 11 is bytes-based.
- The English model with its own tokenizer's length mix: its mix cells
  used lengths from the granite-97m tokenizer's distribution.
- Electron's utility process: the four-thread runs used plain Node, as
  S1 showed the utility process runs the same WebAssembly.

## Sources

Read or run 2026-12-09.

| Topic | Source |
|-------|--------|
| Harness, workflow | branch `docs/7141-67-search-spike-runs-s2`: `spike/search/s2/s2-bench.ts`, `s2-runner.ts`, `s2-analyze.ts`; `.github/workflows/spike-search-s2.yml`; S1's `embed.ts`, `synthetic.ts`, `models.json`, `fetch-models.ts` |
| Runner logs | [run 48388602661][run], job logs copied to `$S/ci/` |
| Mac logs | `$S/runs/mac-rep1.log` to `mac-rep3.log`, `mac-rep1-audit.log`, `mac-mem-b1.log`; tables `$S/tables-final.log` |
| Length mix, vector counts, tool text share | [S6](7141-67-s6-corpus-counts.md) sections 3, 4 and 6 |
| Runtime, models, pins | [S1](7141-67-s1-wasm-runtime.md) section 2 |
| Batch dependence | spikes [S4](7141-67-s4-code-quality.md) (43b2-4) and [S5](7141-67-s5-bit-identity.md) (43b2-5) section 1 (cosine to the alone vector 0.916 to 0.984); operator count checked here |
| Thread contention | spike [S8](7141-67-s8-background-indexing.md) (43b2-7) sections 1 and 3 |
| File sizes | S1's `models.json` (97,858,099 bytes; 598,902 plus 51,885,568 bytes) |
| viewsesh | [research 7141-61](7141-61-search-research.md) sections 4, 6, 10 and 14; [RFC-0001](../../rfcs/0001-architecture.md) "Reference machine"; [decisions](../decisions.md) D7141-109, 114, 117, 123 and 126 |

[run]: https://github.com/nobul-tech/viewsesh/actions/runs/48388602661
