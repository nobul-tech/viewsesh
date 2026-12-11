# Spike S4: retrieval quality of binary and int8 codes

**Intent**: **Purpose**: Answer spike S4 of
[research 7141-61](7141-61-search-research.md) (section 14), "Retrieval
quality of binary and int8 codes for the chosen model on synthetic
transcript-like text": how much quality binary and int8 codes keep for
granite-embedding-97m-multilingual-r2, how deep binary candidates must be
rescored, and how typos and capitalization change results. **Scope**:
20,000 synthetic texts in S6's length mix and 1,830 labelled synthetic
queries, embedded on this Mac with S1's harness, models and runtime;
granite-embedding-small-english-r2 for comparison; 2026-12-09. NOT real
sessions. NOT timing (S2, S3). NOT an RFC: section 7 proposes text.
**Audience**: Orchestrator 7141-67-search-spikes and session commander
7141, who writes RFC-0012.

v1.2 (2026-12-09): evidence review ea19-1-s4-evidence applied: a text's
vector depends on its batch (section 2), so the 97m runs were repeated
one text at a time; nDCG changes are paired per query; corrections to
the first corpus's figures, the query topic count, a hash source and
the depth exponent. Doc review ea19-2-s4-docrev, second pass: wrapping,
"batched and one at a time" in answer items 1 and 3, the path of
`ranges.ts`, `$S/data-b1/` in Sources. v1.1: doc review ea19-2-s4-docrev
(the measure research 7141-61 section 7 cites is the nDCG ratio, not
overlap@10; "capitalization" as research 7141-61 spells it; no number,
finding or label changed). v1.0 (2026-12-09), mission 43b2-4-s4-quality
(7141-67).

Conventions:

- **Labels**: **verified** (run here), **documented** (read in the cited
  source on 2026-12-09), **inferred**, **unknown**.
- **Overlap@10**: the share of the exact float32 top 10 that a method also
  returns in its top 10, averaged over queries. Ties break by text id,
  lower first.
- **Recall@10, nDCG@10**: against the generator's known relevant texts
  (section 3); recall@10 divides by the smaller of 10 and the number of
  relevant texts. "nDCG ratio" is a method's mean nDCG@10 over float32's
  (the measure research 7141-61 section 7 cites).
- `$S` is the mission's scratch directory, `.scratch/session-43b2-4-s4/`
  (untracked), which holds every script, data file and log named below.

## 1. Answer

Verified on the synthetic set unless marked inferred; the absolute
recall figures describe that set, not the models on real transcripts
(section 3).

1. **int8 keeps the quality.** Per-dimension int8 codes, scored as the
   float32 query against the dequantised row, return 97.2% to 97.6%
   (97m) and 96.9% (small) of float32's top 10. nDCG@10 does not drop:
   +0.5% ±0.7% and +0.8% ±0.9% (97m batched and one at a time, paired
   per query), +1.0% ±0.7% (small). float16 returns 99.1% to 99.2%.
2. **Binary codes alone do not.** Hamming distance alone returns 19% to
   23% of float32's top 10 and loses 36% to 41% of its nDCG@10.
   Rescoring the binary top 400 with the float query against the binary
   code itself, as Hugging Face's experiments do, still loses 19% to 25%
   (Hugging Face report 74.77% of float32 for e5-base-v2 that way).
3. **Binary scan plus int8 rescoring recovers it.** At rescoring depth
   200, nDCG@10 differs from float32's by 0.0% and -0.8% (97m batched
   and one at a time) and -1.4% (small), each ±2.5%; at 400 by +0.8%,
   +0.5% and -1.2%, each ±1.6% to ±2.0%: no measurable loss. Agreement
   with the exact top 10 rises more slowly: 0.80 to 0.81 at depth 400,
   0.905 at 1,000, 0.95 at 2,000, up to int8's own 0.97 to 0.98 (97m).
   The texts that differ are near-ties: rank 10 and rank 11 differ by
   0.0007 in cosine on average.
4. **Depth grows with the library.** The binary top 400 holds 92% of
   float32's top 10 at 5,000 vectors, 87% at 10,000 and 81% at 20,000
   (97m, batched; 91%, 87% and 82% one at a time). The depth that holds
   90% of it grows from about 340 to 560 to 860, roughly as N^(2/3) (the
   exponent is inferred from three points).
5. **Never take a plain integer dot product of int8 codes.** The
   sentence-transformers scheme stores codes offset per dimension; a raw
   int8 x int8 dot product of query and row codes returns only 20% to 37%
   of the top 10 and loses 42% to 57% of nDCG@10. The float query
   against the int8 row costs the same and loses nothing.
6. **Neither model is typo-robust.** About one word in three misspelt
   moves the query vector to cosine 0.92 (97m) and 0.94 (small) of the
   clean one, and only 25% to 39% of the clean query's top 10 survive.
   Lower case changes little (cosine 0.99, 77% to 87% survive); UPPER
   CASE costs the most (cosine 0.90 to 0.93, 16% to 25% survive).
   Recall@10 falls by 32% to 70% with typos and 53% to 73% in upper case,
   but those figures are noisy (section 6).
7. **The multilingual model works across languages; the English one does
   not.** Spanish, French, German and Japanese queries found English texts
   with recall@10 0.145 to 0.195 (97m) against 0.025 (small; 0 in German
   and Japanese).
8. **A text's vector depends on what it is batched with.** Embedded one
   at a time instead of in padded batches of up to 64, none of the 20,000
   texts or 1,830 queries kept its vector (97m: mean cosine 0.97 to the
   batched one), and the exact float32 top 10 of the two embeddings agree
   on only 35%: far more than int8 or binary rescoring moves it. Every
   conclusion above holds for both embeddings (section 5).

**Recommendation** (section 7): embed every text and query alone (a
batch of one); store a binary code (48 bytes) and an int8 row (384
bytes) per vector, the int8 ranges fixed per model at build time; scan
binary, rescore the top 400 with the float query against the int8 rows,
the depth rising as (N / 20,000)^(2/3) above 20,000 vectors (inferred);
lower-case an all-capitals query before embedding it; and feed keyword
tier T2's spelling correction into the semantic query.

## 2. What ran

### Machine, runtime and inputs

Verified (`$S/runs/evidence.log`):

| Item | Value |
|------|-------|
| Machine | Apple M5 Max, 18 cores, 128 GB, macOS 27.0.1 (26A434); other delegates ran work at the same time |
| Node | 26.13.1 (S1's checksum-checked archive) |
| Harness | `spike/search/embed.ts` and `synthetic.ts` of branch `docs/7141-67-search-spike-runs` at `f8fa030`, a read-only detached worktree |
| `onnxruntime-web` | 1.31.1; `ort-wasm-simd-threaded.wasm` SHA-256 `4b884c203b0fa48d057be3332c65513ff85aa3c5bddd6946acc0fab7ecda001d` |
| `@huggingface/tokenizers` | 0.2.0; `dist/tokenizers.mjs` SHA-256 `1c4a848f86156201c033d6cd08c4cf81ae1088552acec3367f31ef086edf5af0` |
| granite 97m | `onnx-community/granite-embedding-97m-multilingual-r2-ONNX` @ `536a9f241cb3f02a9c5995a1e708c784bd274859`; `onnx/model_int8.onnx` `704c1ebca5fbb7cd83ced41827658ac4c9990c64f7f2874d22b78044e5022e22`; `tokenizer.json` `51947676cae1f991fa51c6b9a24e14ee5460e5f0b9f692f13bb3159829d1592a` |
| granite small | `onnx-community/granite-embedding-small-english-r2-ONNX` @ `1dc7835ba0cb9c76a3618d0bf0c427c97671b3c8`; `onnx/model_quantized.onnx` `a3fad524afc3f060216a8ddbb1ac89c9b6498fba8995b5718bde879076a2e9ba`; `.onnx_data` `1f4cf47e4adec7f7ae09db03d071ba8667e07f9a4203142c7efa8d37fe453597`; `tokenizer.json` `feeb83348dcb033bc6b9d2e1f7906ca9eb2d122845000c9416d894d7c2927149` |

Every model and runtime hash equals the one S1 recorded
([S1 section 2](7141-67-s1-wasm-runtime.md#downloads)); S1 recorded the
tokenizers tarball, and `dist/tokenizers.mjs` equals the prefix S6
records ([S6 section 2](7141-67-s6-corpus-counts.md)). This mission
downloaded nothing; it read S1's copies.

Pooling follows S1: CLS for both models; the 97m model's vectors come
L2-normalised; the small model's CLS vectors are not (norms 17.17 to
17.82), so `embed-run.ts` L2-normalised them before any code was made.

### Scripts and commands

Scripts in `$S/spike/search/s4/` (TypeScript, Node type stripping), with
SHA-256 prefixes: `topics.ts` `b5c6ee5d` (slot vocabulary), `gen.ts`
`8ec5291e` (corpus, calibration set, queries, labels), `embed-run.ts`
`73f59af9`, `analyze.ts` `56f0d79b` (codes, search, metrics; it checks
its top-k and Hamming selection against a full sort on five queries),
`report.ts` `5f519e46`, `recall-table.ts` `ffca6bf2`, `cmp-batch.ts`
`8943ab71`, `cross-batch.ts` `c49af9e1`, `diag.ts`. Data:
`$S/data/corpus.jsonl` (`319df9b2`), `calib.jsonl` (`4a874e17`),
`queries.jsonl` (`fe999653`).

Embedding ran with four threads under Node's permission model, network
not granted:

```sh
SPIKE_NODE_MODULES=$DL/npm/node_modules $DL/node-26.13.1/.../bin/node \
  --permission --allow-worker --allow-fs-read=$S --allow-fs-read=$H \
  --allow-fs-read=$DL/npm/node_modules --allow-fs-read=$DL/models \
  --allow-fs-write=$S/data \
  $S/spike/search/s4/embed-run.ts --models-dir $DL/models \
  --model <id> --in $S/data/<set>.jsonl --out $S/data/<set>.<id> \
  --threads 4
```

`$DL` is S1's download directory, `$H` the harness directory. Texts were
sorted by token count and batched up to 8,192 padded tokens or 64 texts,
cut at 512 tokens. Analysis: `node analyze.ts --data $S/data --model <id>`
(one thread). Logs: `$S/runs/embed-v2.log`, `analyze-v3.log`,
`report-v3.log` (`analyze-v2.log` and `report-v2.log` are the same run
before the paired nDCG figures were added); results:
`$S/data/s4-results.<id>.json`.

Incidental throughput, not a benchmark (S2 owns throughput; load average
6.8 to 7.4 at the start): the 97m model embedded the 20,000 texts
(3,681,757 tokens) in 1,313 s, 2,804 tokens per second; the small model
4,280,748 tokens in 1,630 s, 2,626 per second. One text at a time (next
section), the 97m model took 1,298 s for the same texts.

### A text's vector depends on its batch

Found by the evidence review (ea19-1-s4-evidence) and reproduced here
(`cmp-batch.ts`, `cross-batch.ts`):

- The 97m model's 1,830 queries embedded one at a time
  (`embed-run.ts --max-batch 1`) against the same queries in padded
  batches of up to 64: 0 of 1,830 vectors identical, mean cosine 0.971
  (lowest 0.922), 43.5 of 384 sign bits different per vector. The
  20,000 corpus texts: 0 identical, mean cosine 0.972 (lowest 0.913).
- The exact float32 top 10 of the two embeddings agree on 34.9% of
  results, over all 1,830 queries.
- The small model's queries: mean cosine 0.992 (lowest 0.981), 21.7 bits
  (evidence review's figures, not re-run here).
- The same batching repeated gives bit-identical vectors (evidence
  review; S1 at one batch of six texts).
- Likely cause (inferred, not traced): both int8 graphs contain
  `DynamicQuantizeLinear` nodes (48 each, evidence review), whose
  activation scale is computed over the whole batch tensor, padding and
  the other texts included.

So the 97m model's corpus, calibration set and queries were embedded
again one text at a time (`$S/data-b1/`, `$S/runs/embed-b1.log`) and
analysed the same way (`$S/runs/analyze-v3.log`, `report-b1.log`).
Section 5 reports both; the small model ran batched only.

### A first corpus, discarded

The first corpus put each topic statement inside unrelated filler. There
float32 itself found almost nothing (recall@10 0.026 for the 97m model):
over 60 queries in the texts' own words, relevant 256-token windows
ranked at median 1,903 (`diag.ts`), so recall-based ratios were noise.
The generator was changed to topic-coherent paragraphs (section 3) and
everything was re-run. The first run's code comparisons pointed the same
way (int8 0.962 to 0.969 overlap; binary then int8 at depth 1,000: 0.78
to 0.90); its files are in `$S/data-v1/`.

## 3. Corpus and queries

All synthetic, from `gen.ts` (seeds 4301, 4343, 9191, 7777).

**Length mix.** Each text stands for one embedding input under S6's
chunking (whole text up to 512 tokens, else 256-token windows), drawn to
the vector mix derived from S6's counts (589, 55, 60, 69, 1,158 and 119
of 2,050 vectors; [S6 section 4](7141-67-s6-corpus-counts.md)), counted
in granite-97m content tokens:

| Input kind | S6 share of vectors | Texts here | Share here |
|------------|--------------------:|-----------:|-----------:|
| whole, 3 to 64 tokens | 28.7% | 5,682 | 28.4% |
| whole, 65 to 128 | 2.7% | 552 | 2.8% |
| whole, 129 to 256 | 2.9% | 583 | 2.9% |
| whole, 257 to 512 | 3.4% | 675 | 3.4% |
| 256-token window | 56.5% | 11,363 | 56.8% |
| last, partial window | 5.8% | 1,145 | 5.7% |

3,641,763 content tokens in all, median 254 per text. 169 texts ran a
few tokens over their target when joined; the longest have 512 content
tokens, so up to two tokens were cut at the 512-token limit.

**Topics.** A topic is a subject, a problem, a condition and a fix (30,
30, 20 and 20 values in `topics.ts`) plus a file path; 5,000 distinct
topics were drawn. Each slot value has three wordings: two appear in
texts, the third only in queries and shares few content words with them.
Topics share slots often, so most texts have near neighbours that differ
in one or two slots.

**Texts.** A text up to 64 tokens holds one topic statement (85%, when
it fits) or only filler. A longer one holds zero (15% of whole texts,
25% of windows), one or two topic paragraphs: a statement such as "The
import job froze without finishing on a fresh install; I closed the
handle in a finally block.", then sentences about the same topic
(symptom, condition, path, a command on the path, the fix), with S1's
`synthetic.ts` filler mixed in and filling the rest. 16,931 statements
in all, 1,338 of them short (no fix) for lack of room; 5,285 texts have
no topic. A 1,000-text calibration set comes from the same generator
with another seed.

**Queries.** 250 topics, each with at least one full statement, give
seven English variants; 40 more queries, on 37 topics (one also among
the 250), are in Spanish, French, German or Japanese (10 each), each
with an English twin:

| Variant | Example form | Mentions |
|---------|--------------|----------|
| K, texts' own words | "The SQLite store crashed with SQLITE_BUSY when two writers opened the library; I moved all writes to one queue." | all four slots |
| P, paraphrase | third wordings, for example "how we made saving happen one at a time after the on-disk data file stopped because another program held the data ..." | all four |
| Q, question | "what happened when the on-disk data file stopped because another program held the data ...?" | subject, problem, condition |
| M, MQ | P and Q with typos: about one word in three of four or more letters gets a swap, deletion, doubling or substituted letter | as P, Q |
| Cl, Cu | P in lower case, P in upper case | as P |
| X-es, fr, de, ja | Q's meaning in the language, written for this spike | subject, problem, condition |

**Relevance.** A text is relevant when one of its topics matches every
slot the query mentions (grade 2), or matches subject, problem and
condition while the query also names a fix that the text's short
statement lacks (grade 1). Relevant texts per query: 1 to 19, median 3.

**What the absolute figures mean.** The set is hard on purpose: thousands
of near-neighbour topics, and paraphrases that avoid the texts' words.
float32's own recall@10, by variant:

| Variant | 97m recall@10 | 97m nDCG@10 | small recall@10 | small nDCG@10 |
|---------|-----:|-----:|-----:|-----:|
| K | 0.503 | 0.455 | 0.597 | 0.540 |
| P | 0.042 | 0.030 | 0.108 | 0.095 |
| Q | 0.027 | 0.022 | 0.083 | 0.064 |
| M | 0.028 | 0.021 | 0.062 | 0.053 |
| MQ | 0.013 | 0.010 | 0.035 | 0.029 |
| Cl | 0.042 | 0.031 | 0.106 | 0.094 |
| Cu | 0.016 | 0.013 | 0.029 | 0.017 |
| foreign (40) | 0.145 | 0.119 | 0.025 | 0.027 |
| English twins (40) | 0.018 | 0.009 | 0.056 | 0.056 |
| all 1,830 | 0.095 | 0.082 | 0.141 | 0.124 |

One text at a time, the 97m model's float32 recall@10 is 0.095 over all
queries (K 0.505, P 0.040, foreign 0.195; `$S/runs/report-b1.log`).

So label-based ratios are noisy for the weak variants; overlap@10 needs
no labels and is the steadier measure. On this English set the small
model ranks paraphrases better than the 97m model; the foreign queries
are not word-for-word translations of their English twins, so those two
rows compare the models, not the languages.

## 4. Codes and scoring

| Name | Stored per vector | How a candidate is scored |
|------|-------------------|---------------------------|
| float32 | 1,536 B | dot product (vectors are unit length) |
| float16 | 768 B | float32 query against the row rounded to float16 (`Float16Array`) |
| int8 per dimension | 384 B | float32 query against the dequantised row; codes `round((x - min_d) / step_d) - 128`, `step_d = (max_d - min_d) / 255` |
| int8, global scale | 384 B | float32 query against `round(x / s)`, `s` = largest absolute calibration value / 127 |
| int8, raw dot | 384 B | int8 query codes (same ranges) against int8 row codes, integer dot product |
| binary | 48 B | Hamming distance; bit set when the value is above 0 |

- **The int8 ranges** are each dimension's minimum and maximum over the
  1,000-text calibration set (embedded separately), the scheme Hugging
  Face's blog describes for sentence-transformers. 0.16% (97m) and 0.19%
  (small) of the corpus values fell outside and were clamped. A second
  variant took the ranges from the 20,000 corpus vectors themselves.
- **The float query against the int8 row** is computed as
  `sum_d (q_d * step_d) * code_d`: the per-query constant is dropped, so
  the ranking equals that of the dequantised row at the cost of one
  multiply-add per dimension.
- **Rescoring.** The binary top D by Hamming distance (ties by id) is
  re-ranked by int8 (as above), float16, float32, or the float query
  against the binary code as +1 and -1 per bit. That last one ranks as
  Hugging Face's float query against the unpacked 0/1 bits does, since
  the two differ by a per-query constant.

## 5. Results

### All 1,830 queries

Overlap@10 with exact float32 (95% confidence half-widths 0.001 to
0.012), and the change in nDCG@10 against float32, paired per query, as
a share of float32's mean nDCG@10 with its 95% half-width ("97m, one at
a time": the batch-of-one embedding of section 2):

| Method | 97m overlap | 97m nDCG@10 | 97m one at a time: overlap | 97m one at a time: nDCG@10 | small overlap | small nDCG@10 |
|--------|-----:|-----:|-----:|-----:|-----:|-----:|
| float32 | 1.000 | 0 | 1.000 | 0 | 1.000 | 0 |
| float16 | 0.992 | +0.0% ±0.4% | 0.992 | -0.1% ±0.2% | 0.991 | +0.1% ±0.3% |
| int8 per dimension, calibration set | 0.976 | +0.5% ±0.7% | 0.972 | +0.8% ±0.9% | 0.969 | +1.0% ±0.7% |
| int8 per dimension, corpus ranges | 0.981 | +0.4% ±0.7% | 0.983 | -0.3% ±0.5% | 0.984 | +0.2% ±0.4% |
| int8, global scale | 0.885 | +0.7% ±1.8% | 0.886 | +1.0% ±1.3% | 0.879 | -1.2% ±1.3% |
| int8, raw dot | 0.198 | -56.8% ±8.1% | 0.265 | -50.1% ±7.2% | 0.373 | -42.1% ±5.1% |
| binary, Hamming only | 0.222 | -40.9% ±7.1% | 0.227 | -35.9% ±6.7% | 0.191 | -37.1% ±5.3% |
| binary top 400, float query x binary code | 0.329 | -25.2% ±6.2% | 0.336 | -19.3% ±5.2% | 0.287 | -19.3% ±4.2% |
| binary top 50, then int8 | 0.461 | -9.1% ±4.2% | 0.474 | -7.3% ±3.8% | 0.397 | -5.1% ±3.4% |
| binary top 100, then int8 | 0.582 | -4.1% ±3.4% | 0.596 | -4.6% ±3.1% | 0.501 | -3.3% ±2.9% |
| binary top 200, then int8 | 0.697 | 0.0% ±2.5% | 0.711 | -0.8% ±2.5% | 0.605 | -1.4% ±2.5% |
| binary top 400, then int8 | 0.802 | +0.8% ±1.6% | 0.813 | +0.5% ±1.7% | 0.708 | -1.2% ±2.0% |
| binary top 1,000, then int8 | 0.905 | -0.1% ±1.3% | 0.906 | +0.7% ±1.1% | 0.830 | -0.1% ±1.4% |
| binary top 2,000, then int8 | 0.950 | +0.4% ±0.9% | 0.947 | +0.7% ±0.9% | 0.895 | +0.3% ±1.1% |
| binary top 4,000, then int8 | 0.969 | +0.3% ±0.8% | 0.965 | +0.8% ±0.9% | 0.942 | +0.7% ±0.9% |
| binary top 1,000, then float32 | 0.918 | -0.8% ±1.1% | 0.923 | 0.0% ±0.8% | 0.840 | -1.1% ±1.3% |
| binary top 4,000, then float32 | 0.991 | -0.3% ±0.3% | 0.991 | +0.1% ±0.2% | 0.966 | -0.4% ±0.6% |

The small model's int8 is about 1% better than its float32 by nDCG@10,
just outside the interval; elsewhere int8 and deep enough rescoring show
no measurable change. Rescoring with float16 gave within 0.004 of
float32's overlap at every depth up to 1,000 (`$S/runs/report-v3.log`,
`report-b1.log`). Rescoring with the raw int8 dot product stayed at 0.20
to 0.30 (97m) whatever the depth.

Hugging Face report 90.79% to 97% of float32's nDCG@10 for int8 scored
by plain dot product, far more than the 43% and 58% here. The ranges
suggest why (inferred, from the evidence review's script
`.scratch/session-ea19-1-ev/ranges.ts`, re-run): some dimensions sit far
from zero for their range (the range's centre is up to 7.8 half-ranges
from zero for 97m and 12.8 for small; medians 0.21 and 0.26), and the
steps differ 3.9-fold and 2.9-fold across dimensions, so the offset
codes weight dimensions unevenly. Query values also fall outside the
ranges more often than corpus values (0.87% and 1.0% against 0.16% and
0.19%); the float query against the int8 row is not affected, since the
query is never quantised.

### Candidate recall by depth

Share of float32's top 10 inside the binary top D, and share of all
relevant texts inside it:

| Depth D | 97m: of float32 top 10 | 97m: of relevant | small: of float32 top 10 | small: of relevant |
|--------:|-----:|-----:|-----:|-----:|
| 10 | 0.222 | 0.058 | 0.191 | 0.093 |
| 50 | 0.462 | 0.109 | 0.397 | 0.165 |
| 100 | 0.584 | 0.134 | 0.503 | 0.206 |
| 200 | 0.702 | 0.176 | 0.608 | 0.259 |
| 400 | 0.809 | 0.232 | 0.713 | 0.326 |
| 1,000 | 0.918 | 0.346 | 0.840 | 0.446 |
| 2,000 | 0.969 | 0.462 | 0.912 | 0.565 |
| 4,000 | 0.991 | 0.619 | 0.966 | 0.698 |

One text at a time, the 97m model's candidates hold 0.821 at D = 400 and
0.923 at 1,000; its library-size figures below differ from the batched
ones by at most 0.014 (`$S/runs/report-b1.log`).

### Library size

The same queries over the first 5,000, 10,000 and 20,000 texts
(label-free), 97m model:

| Depth D | 5,000: candidates | 5,000: then int8 | 10,000: candidates | 10,000: then int8 | 20,000: candidates | 20,000: then int8 |
|--------:|-----:|-----:|-----:|-----:|-----:|-----:|
| 200 | 0.828 | 0.822 | 0.763 | 0.758 | 0.702 | 0.697 |
| 400 | 0.920 | 0.909 | 0.866 | 0.856 | 0.809 | 0.802 |
| 1,000 | 0.982 | 0.964 | 0.957 | 0.940 | 0.918 | 0.905 |
| 2,000 | 0.998 | 0.977 | 0.989 | 0.968 | 0.969 | 0.950 |

int8 alone: 0.979, 0.976, 0.976. The small model follows the same
pattern, lower (0.824, 0.760, 0.713 at D = 400). Interpolating in log
depth, the 97m depth that keeps 90% of float32's top 10 among the
candidates is about 344, 564 and 860: about x1.6 per doubling of the
library, an exponent near 0.66 (inferred from three points). The step
exponents fall (0.71, then 0.61), and at the 81% level the depths 181,
273 and 400 give about 0.57, so an exponent of 2/3 overstates the depth
needed, increasingly so as the library grows (inferred). The depth for
95% at 20,000 is about 1,540.

## 6. Typos, capitalization and languages

Each perturbed query against its clean twin (same topic): mean cosine of
the two query vectors, Hamming distance of their binary codes (of 384
bits), and the share of the clean query's float32 top 10 that the
perturbed one also returns; recall@10 change from section 3's table:

| Change | 97m cosine | 97m bits | 97m top-10 shared | 97m recall@10 | small cosine | small bits | small top-10 shared | small recall@10 |
|--------|-----:|-----:|-----:|-----:|-----:|-----:|-----:|-----:|
| typos in P (M) | 0.920 | 72.8 | 0.250 | -32% | 0.942 | 58.7 | 0.344 | -43% |
| typos in Q (MQ) | 0.919 | 72.5 | 0.280 | -52% | 0.937 | 60.0 | 0.394 | -58% |
| lower case (Cl) | 0.988 | 20.8 | 0.770 | +1% | 0.996 | 11.6 | 0.870 | -2% |
| upper case (Cu) | 0.902 | 82.2 | 0.165 | -60% | 0.927 | 68.1 | 0.250 | -73% |

- The 97m model one text at a time: cosine 0.924, 0.925, 0.990 and
  0.912; top 10 shared 0.266, 0.321, 0.802 and 0.213; recall@10 -57%,
  -70%, -10% and -54% (same row order). The recall changes differ that
  much between two embeddings of the same queries because float32 finds
  few relevant texts for these variants (recall@10 0.01 to 0.04), so
  they are noisy; the cosines and shared top 10 are stable.
- Recall changes are computed from the unrounded means
  (`recall-table.ts`); the lowest cosines were 0.77 (typos) and 0.84
  (upper case) for 97m, batched.
- Both models are cased: an all-capitals query is a different input, and
  lower case is close to the mostly lower-case query it came from.
- Codes do not change the picture: for every 250-query variant, int8
  overlap stays 0.965 to 0.982 (`$S/runs/report-v3.log` and
  `report-b1.log`, "by group").
- Foreign queries against their English twins: cosine 0.81 (es), 0.79
  (fr), 0.80 (de), 0.82 (ja) for 97m; 0.74 to 0.76 for small, which
  found no relevant text for the German and Japanese queries.

Research 7141-61 section 4 left typo and capitalization robustness
unknown: on this synthetic set, semantic search does not forgive typos
or upper case; keyword tier T2 and case folding have to.

## 7. Recommendation and proposed RFC-0012 text

For the session commander; requirement IDs are the RFC's to assign.

- **One text per inference.** Ingest and search shall embed each text
  and each query alone (a batch of one), never padded together with
  other texts, so a vector depends only on its own text, model and
  runtime. (Batching changed every vector, mean cosine 0.97, and moved
  65% of the exact top 10, section 2; one at a time was not slower here,
  1,298 s against 1,313 s for the 20,000 texts, incidental.) Spike S5's
  bit-identity check and S2's throughput should cover batch size as well
  as thread count.
- **Stored codes.** Each vector shall be stored as a binary code (one
  bit per dimension, set when the value is above zero; 48 bytes for 384
  dimensions) and an int8 row (384 bytes) with per-dimension ranges.
  float32 and float16 are not stored. (int8: no measurable nDCG loss and
  0.97 to 0.98 of the exact top 10; float16 would gain 0.016 to 0.022
  overlap for twice the bytes.)
- **Fixed ranges.** The int8 ranges shall be computed once per model at
  build time, as each dimension's minimum and maximum over a calibration
  set of at least 1,000 synthetic texts, stored with the model ID, and
  never recomputed for a library, so incremental ingest (D7141-114) never
  requantises stored rows; values outside are clamped. (Fixed ranges from
  1,000 texts cost 0.5 to 1.5 points of overlap against ranges from the
  library itself, with 0.2% of values clamped.)
- **Scoring int8.** A query shall be scored against an int8 row as the
  float32 query times the dequantised row, `sum_d (q_d * step_d) *
  code_d`; never as an integer dot product of int8 codes (20% to 37% of
  the exact top 10).
- **Binary is a candidate stage only.** Results shall never be ranked by
  Hamming distance alone or by the float query against binary codes
  (19% to 41% below float32's nDCG@10).
- **Rescoring depth.** The binary scan shall pass its top
  D = max(400, 400 x (N / 20,000)^(2/3)) vectors, ties broken by vector
  id, to int8 rescoring: 400 up to 20,000 vectors, about 1,000 at the
  80,000 of the commander's 2.16 GB corpus (S6), about 2,800 at 10 GB
  (370,000 vectors) and 8,300 at 50 GB (1,900,000 vectors, S3; inferred
  from three library sizes, synthetic text, the 97m model; the 2/3
  exponent errs towards too deep, section 5). At 20,000 vectors depth 400
  matched float32's nDCG@10 and 80% to 81% of its exact top 10. S3 timed
  the fetch of 400 int8 rows at 8.9 to 64 ms (p50, runner with its page
  cache dropped); the larger depths need the int8 rows in memory or an
  approximate index (S3 section 6).
- **Query case.** A query written entirely in capitals shall be
  lower-cased before it is embedded (upper case kept only 16% to 25% of
  the clean query's top 10, lower case 77% to 87%; inferred from those
  measurements, not run as a rule).
- **Typos.** When keyword tier T2 corrects a word (research 7141-61
  section 8), semantic search shall embed the corrected query as well and
  fuse both result lists (typos kept only 25% to 39% of the clean
  query's top 10; fusing is inferred, not run).
- **Labels.** Semantic results shall be labelled with the codes and depth
  used ("binary candidates, int8 rescoring of the top D"), as an
  approximation of exact search.
- **Model.** D7141-109's choice holds on this evidence: only the 97m
  model found relevant texts from the German and Japanese queries. The
  English small model ranked English paraphrases better here (recall@10
  0.108 against 0.040 to 0.042); a check on real sessions (D7141-088)
  would show whether that holds.

## 8. Not run

- Real sessions: everything here is synthetic, one generator, one domain,
  a small vocabulary. Recall on real transcripts is unknown, and so is
  whether real texts have the near-ties seen here.
- Libraries above 20,000 vectors; the depth formula is extrapolated.
- Real-data calibration: the clamped share of fixed ranges on real text.
- Other thread counts: all embeddings used four threads (bit-identity is
  S5's question); no embedding was compared with a reference
  implementation, so which batching matches the model's float weights
  best is unknown.
- The small model one text at a time; batch sizes between 1 and 64.
- The cause of the batch dependence (`DynamicQuantizeLinear` is the
  likely one) was not traced.
- blink-8M, other models, Matryoshka truncation, product quantization,
  approximate indexes (IVF, HNSW).
- Any timing beyond the incidental throughput in section 2; any platform
  other than this Mac (codes and ranking are platform-independent for the
  same stored vectors, S3; inferred for quality).
- The proposed query rules (lower-casing, T2 fusion) as implemented
  rules.
- An OS-level network audit; embedding ran under Node 26.13.1's
  permission model without `--allow-net`, which S1 found refuses
  connections.

## Sources

Read or run 2026-12-09.

| Topic | Source |
|-------|--------|
| Scripts, data, logs | `$S/spike/search/s4/`, `$S/data/`, `$S/data-b1/`, `$S/runs/` (untracked scratch of mission 43b2-4-s4-quality); `.scratch/session-ea19-1-ev/ranges.ts` (evidence review) |
| Harness, models, runtime | [S1 note](7141-67-s1-wasm-runtime.md); branch `docs/7141-67-search-spike-runs` at `f8fa030` |
| Length mix | [S6 note](7141-67-s6-corpus-counts.md), sections 4 and 6 |
| Query path timing | [S3 note](7141-67-s3-query-path.md), sections 1 and 6 |
| Hugging Face quantization experiments | <https://huggingface.co/blog/embedding-quantization> (browser, 2026-12-09): per-dimension min and max from a calibration set; top 100 retrieved with `rescore_multiplier` 4, so 400 rescored with the float32 query; int8 scored by plain dot product; e5-base-v2 binary 74.77% and all-MiniLM-L6-v2 binary 93.79% of float32 nDCG@10; int8 90.79% (all-MiniLM-L6-v2), 94.68% (e5-base-v2) and 97% (mxbai-embed-large-v1) |
| viewsesh | [research 7141-61](7141-61-search-research.md) sections 4, 7, 8 and 14; [decisions](../decisions.md) D7141-088, 109, 114 |
