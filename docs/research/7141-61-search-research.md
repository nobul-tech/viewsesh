# Local semantic search and forgiving keyword search for viewsesh

**Intent**: **Purpose**: Answer whether viewsesh's app and CLI can offer
semantic search with open-source BERT-class models run locally on every
supported platform, and how forgiving keyword search can be of misspellings,
capitalization and word forms; recommend a design that fits every decision,
for the search RFC to follow. **Scope**: embedding runtimes, models and
licences, vector storage and sizing for the commander's corpus, forgiving
keyword search in `node:sqlite`, Hugging Face as a model source, and a
macOS-only option on Apple silicon, as read and probed on 2026-12-09. NOT
an RFC or a decision. NOT product code. Nothing was installed and no model
was downloaded. **Audience**: Session commander 7141, who writes the search
RFC from it.

v1.0 (2026-12-09), mission 7141-61-search-research, from the findings of
delegates d8bc-1 to d8bc-5, checked by verifier d8bc-6
([Verification](#verification)).

Conventions:

- **Labels**: **verified** (read in the cited source on 2026-12-09, or run
  here), **inferred** (reasoned from verified facts, not run), **unknown**.
- **Probes**: synthetic text only, in memory, on one Mac (M5 Max, macOS
  27): Homebrew Node 26.3.1 (SQLite 3.53.2) and the Electron 45.6.2 binary
  another mission had already downloaded (Node 24.23.0, SQLite 3.54.1,
  `ELECTRON_RUN_AS_NODE=1`). No Windows or Linux run.
- **Corpus**: 442,846 distinct lines at the latest count; 2.16 GB as
  distinct lines, measured at 439,083 lines and not re-measured (research
  [7141-1](7141-1-cc-format-claude-code-format.md), lines 76 and 721).
- **Commander's answers** of 2026-12-09 to RFIs 7141-86 to 88, relayed by
  the session commander: "86) yes.  also is hugging face an option? 87)
  lets wait until results from search research mission return 88) english
  only is fine, multi preferred.  I am also open to the idea of only
  supporting semantic search on Mac OS X."

## 1. Answer: is it possible?

**Yes, with conditions.** Open-source (Apache-2.0 or MIT) BERT-class
embedding models run locally from TypeScript on macOS arm64, Windows x64
and arm64, and Linux x64 and arm64, with no Python and no network. The
conditions:

1. **Runtime.** Only a WebAssembly runtime runs everywhere viewsesh runs,
   the npm CLI under Node's permission model included: `onnxruntime-web`'s
   Node build (WASM only) with one thread, plus a plain-JavaScript
   tokenizer. Native ONNX Runtime (`onnxruntime-node`, and transformers.js,
   which loads it) is a native addon the permission model blocks, and its
   official builds send telemetry by default (section 3).
2. **Speed is not measured.** No source measures a small BERT model in
   Node on a CPU. Published figures span about 2 to 230 embeddings per
   second, which puts indexing the corpus between about half an hour and
   nearly three days (section 6). A spike decides (section 14).
3. **Approvals.** The runtime, tokenizer and model each need a tool
   evaluation and Phase 2 approval (D7141-069, REQ-SEC-151).

**Forgiving keyword search is possible now**, inside the SQLite that
`node:sqlite` bundles, with no extension and no new table on disk:
capitalization is already forgiven, and accents, word forms and spelling
mistakes are forgiven by labelled tiers after the exact match (section 8).

**Recommendation (RFI 7141-87):** forgiving keyword search and "show in
context" in v0.1; semantic search in v0.2, on every platform, with one
bundled multilingual model; semantic search moves into v0.1 only if spikes
S1 to S3 pass before v0.1's feature freeze. No macOS-only split now
(section 10).

## 2. What the commander asked, and how this note reads it

| Words | Read as | Served by |
|-------|---------|-----------|
| "BERT semantic search" | any open-source BERT-class sentence-embedding model (MiniLM, BGE, E5, GTE, Granite, Arctic, Nomic), not only Google's BERT | sections 3 to 7 |
| "google type keyword search" | ranked results, quoted phrases, `-word` exclusion, `OR`, case- and accent-insensitive matching, word forms, typo tolerance, "did you mean" | section 8 |
| "forgiving of spelling errors" | keyword tier T2 (edit distance over the library's vocabulary); semantic models are not measured for typo robustness (unknown) | sections 5, 8 |
| "similar words/meaning" | keyword tier T1 (word forms, accents) and semantic search | sections 7, 8 |
| "adjacent items" | records next to a hit in the same transcript, and records near a hit in meaning | section 9 |
| "open source and run local on mac/linux/windows" | OSI licence on the weights; no network at run time; the five supported targets (D7141-085, 101) | sections 3, 5 |

## 3. Runtimes

Read 2026-12-09 (d8bc-1). "Perm." means it runs in the npm CLI under
RFC-0001 REQ-SEC-021: `--permission` with no `--allow-addons`,
`--allow-worker` or `--allow-net`. Platforms: macOS arm64 / Windows x64 /
Windows arm64 / Linux x64 / Linux arm64.

| Runtime | Licence | Version (date) | Kind | Platforms | Perm. | Network | Fit |
|---------|---------|----------------|------|-----------|-------|---------|-----|
| `onnxruntime-web`, Node build | MIT | 1.31.1 (2026-10-26) | WASM (SIMD) | one `.wasm` for all | yes with `numThreads = 1` (documented; not run) | none; no telemetry in WASM builds | **recommended** |
| `onnxruntime-node` | MIT | 1.31.1 (2026-10-26) | native, N-API v6 | all five prebuilt | no (addon) | telemetry ON by default; `postinstall` downloads the CUDA provider from NuGet on Linux x64 | app only, as an accelerator (section 10) |
| transformers.js (`@huggingface/transformers`) | Apache-2.0 | 4.3.2 (2026-10-27) | loads `onnxruntime-node` and `sharp` at import | via its dependencies | no | Hugging Face Hub by default (can be turned off) | not as published |
| `node-llama-cpp` | MIT | 3.22.4 (2026-11-25; 3.22.3 is the newest 30 days old) | native | all five | no | `postinstall` may download and build llama.cpp | Electron main process only, as documented |
| fastembed | MIT | 3.0.0 (2026-09-24) | native | no Windows arm64, no Linux arm64 (Verification V14) | no | Hugging Face by default | no |
| `@huggingface/tokenizers` | Apache-2.0 | 0.2.0 (2026-09-07) | plain JavaScript, no dependencies | all | yes | none | **recommended** tokenizer |

Facts behind the recommendation:

- Node 24 and 26 restrict "use native addons" and WASI under
  `--permission`, and do not list WebAssembly ([Node 24.23
  permissions][node-perm]; verified). An addon without `--allow-addons` throws
  `ERR_DLOPEN_DISABLED` (Node 26 `cli.html`; verified). A probe ran
  `WebAssembly.instantiate` under `--permission` on Node 26.3.1 (verified).
- transformers.js 4.3.2 in Node has a top-level `import sharp from
  "sharp"` and requires `onnxruntime-node` at module load; it offers no
  `wasm` device in Node (source at tag 4.3.2; verified). So it cannot load
  in the npm CLI under the permission model (inferred).
- `onnxruntime-web` 1.31.1 has a Node entry (`dist/ort.node.min.mjs`) that
  registers only the `cpu` and `wasm` backends; its default thread count
  in Node is `min(4, ceil(cpus / 2))`, and `numThreads = 1` starts no
  worker (source; verified). The app's utility process, which does not run
  under the permission model, may use more threads (inferred).
- ONNX Runtime's `docs/Privacy.md` at v1.31.1: "Telemetry is turned **ON**
  by default in the official builds", sent over HTTPS by the 1DS SDK on
  Linux, macOS and official Windows releases; WebAssembly builds include
  none; `ORT_DISABLE_TELEMETRY=1` "before ONNX Runtime initializes" turns
  1DS off (verified). Native code is outside REQ-SEC-009's replacement of
  JavaScript network globals (inferred).
- RFC-0001 REQ-SEC-021 applies the permission model "Where the CLI runs
  under plain Node 25 or later", while the CLI's floor is Node 24.22.3. On
  Node 24 the npm CLI runs without the model and could load an addon or
  extension; designing for the strictest case keeps one code path
  (inferred).

## 4. Models

Read 2026-12-09 (d8bc-2, d8bc-5). Sizes are the int8 ONNX file in the
transformers.js layout (bytes / 10^6). Retrieval scores are
publisher-reported; benchmarks differ between rows, so compare within a
column only with care. None of the small model repositories holds a
LICENSE file except granite-97m-multilingual-r2; the licence is the model
card's (verified).

| Model | Licence | Date | Params | Dims | Max tokens | Languages | int8 MB | Retrieval (benchmark) | Notes |
|-------|---------|------|-------:|-----:|-----------:|-----------|--------:|------------------------|-------|
| ibm-granite/granite-embedding-small-english-r2 | Apache-2.0 | 2025-07 | 47.7M | 384 | 8,192 | English | 52.5 | 53.9 MTEB(eng, v2) retrieval; CoIR (code) 53.4 | no MS MARCO in training; ONNX by `onnx-community`, not IBM |
| ibm-granite/granite-embedding-97m-multilingual-r2 | Apache-2.0 (LICENSE file) | 2026-04 | 97.4M | 384 | 32,768 | 52 listed, "200+" claimed | 97.9 | 59.6 multilingual retrieval; 50.1 MTEB(eng, v2) retrieval; 60.5 MTEB Code | permissive training data |
| MongoDB/mdbr-leaf-ir | Apache-2.0 | 2025-08 | 22.6M | 384 (MRL) | 512 | English | 23.2 | 53.55 BEIR average | 6 layers; query prefix |
| BAAI/bge-small-en-v1.5 | MIT | 2023-09 | 33.4M | 384 | 512 | English | 33.8 | 51.68 MTEB v1 retrieval | longest track record |
| intfloat/multilingual-e5-small | MIT | 2023-06 | 117.7M | 384 | 512 | 94 | 118.1 | 47.40 MTEB v1 retrieval (computed, 14 tasks) | prefixes; MS MARCO |
| sentence-transformers/all-MiniLM-L6-v2 | Apache-2.0 | 2022-03 (Hub) | 22.7M | 384 | 256 | English | 23.0 | 41.95 MTEB v1 retrieval | weakest retrieval |
| minishlab/blink-8M (static) | MIT | 2026-11-08 | 7.7M | 256 | 8,192 | English | 7.7 (safetensors) | 38.86 MTEB(eng, v2) retrieval | no transformer: lookup and mean; no ONNX |
| minishlab/blink-multilingual-64M (static) | MIT | 2026-11-17 | 64.0M | 256 | n/a | 117 | 64.0 (safetensors) | 47.52 MMTEB retrieval | under 30 days old |
| Qwen/Qwen3-Embedding-0.6B | Apache-2.0 | 2025-06 | 595.8M | 1,024 (MRL) | 32K | 100+ | 613.5 | 61.83 English retrieval; 64.64 MMTEB retrieval | Mac-only candidate (section 10) |

Flagged, not shippable in an MIT app without a decision (verified):
EmbeddingGemma 300m (Gemma Terms, which reserve Google's right to restrict
use), EmbeddingGemma 2 (Apache-2.0 plus a card sentence requiring the
Gemma Prohibited Use Policy), jina v3 and v5 (CC-BY-NC-4.0),
LFM2.5-Embedding (revenue threshold), harrier-oss-v1 (MIT tag on a Gemma 3
architecture with no stated base model).

**Picks (RFI 7141-88: "english only is fine, multi preferred").**

- **Bundled default: granite-embedding-97m-multilingual-r2.** It is the
  one small model with a LICENSE file in its repository, permissive
  training data, multilingual and code scores in one table, and an int8
  file smaller than multilingual-e5-small's (97.9 against 118.1 MB). Its
  English retrieval (50.1) is close to the English-only pick (53.9).
- **English-only alternative: granite-embedding-small-english-r2**, with
  a file about half the size (52.5 against 97.9 MB), if spike S2 shows the
  multilingual model too slow. Whether it is faster per token is unknown:
  both are 12-layer ModernBERT models, and much of the multilingual
  model's size is its 180,000-token vocabulary table (d8bc-2).
- **Static fallback: blink-8M or blink-multilingual-64M**, tens to
  hundreds of times faster on CPU than a transformer (Sentence
  Transformers report "397x faster on CPU" for a static model against
  all-mpnet-base-v2; verified), about 10 to 15 retrieval points lower
  (inferred, two publishers' tables). It runs in plain TypeScript with no
  runtime (inferred). On 2026-12-09 only blink-8M was 30 days old.

Unknowns: CPU throughput of every model (no card gives one); typo and
capitalization robustness of any model (no card measures it; granite r2 is
cased, so `Error` and `error` tokenize differently, inferred); whether
weights trained on MS MARCO, whose terms are non-commercial, carry that
restriction (legal question; IBM avoids the dataset).

## 5. How the model reaches the user

RFI 7141-86 is answered: one model bundled in the app. The CLI never
touches the network (RFC-0001 REQ-SEC-010; RFC-0010 REQ-UPD-014).

| Route | Fit with the decisions | What it needs |
|-------|-------|---------------|
| **Bundled in the app** (decided) | fits D7141-024 and 061: no new network access | installer grows by the model file (52.5 or 97.9 MB int8) and the `.wasm` runtime (size not read: unknown) |
| Bundled in the npm CLI package | fits | the package grows the same; the npm registry's size limit was not read (unknown); alternative: the CLI takes `--model <dir>` or reads the app's bundled copy |
| **Hugging Face as the build-time source** | fits: the release build fetches, users never do | a tracked manifest of repo, full 40-hex commit, path, size and SHA-256; CI streams `https://huggingface.co/<repo>/resolve/<commit>/<path>` through SHA-256 and fails on a mismatch; no Python, no token for a public repo |
| Hugging Face as a **runtime** download | ruled out: adds `huggingface.co` and its CDN hosts beyond REQ-SEC-301's two GitHub hosts | a new decision amending D7141-024 and 061, and RFC-0010 |
| Larger models as **GitHub Release assets**, fetched by the update process | allowed hosts, but RFC-0010 fetches only update files for the installer | an RFC-0010 change: a model role in the signed manifest and a models directory beside `updates/` |

Hugging Face facts (d8bc-5; verified unless marked):

- A file is addressable by commit; the tree API lists each LFS file's
  SHA-256 and size, and a `HEAD` of the `resolve` URL returns the same hash
  in `X-Linked-Etag`. Example: repository
  `onnx-community/granite-embedding-small-english-r2-ONNX` at commit
  `1dc7835ba0cb9c76a3618d0bf0c427c97671b3c8`, file
  `onnx/model_quantized.onnx_data`, 51,885,568 bytes, SHA-256
  `1f4cf47e4adec7f7ae09db03d071ba8667e07f9a4203142c7efa8d37fe453597`
  (re-read by the verifier and by this mission).
- A commit can vanish: `super_squash_history` says "Once squashed, the
  commit history cannot be retrieved", and repositories can be gated or
  deleted. So the verified files should also be published as a project
  GitHub Release asset, which later builds fetch and check (inferred).
- Some repositories keep pickle weights beside the ONNX files (bge-m3 holds
  `pytorch_model.bin`); fetch only the pinned ONNX files. Hugging Face's
  security record: malicious pickle models (2024, 2025) and a Spaces
  secrets breach (May 2024); none involved ONNX or safetensors files.
- The Python Hub client's Xet transfer sends telemetry by default; plain
  `fetch` or `curl` of the `resolve` URL does not use it (inferred).
- A runtime download would gain a smaller installer, models chosen per
  machine, and model updates without a release; it would cost a third party
  seeing each user's IP address and model choice, rate limits (3,000
  resolver requests per 300 s unauthenticated, observed in headers), and
  availability outside the project's control (inferred, d8bc-5 section B).

## 6. Index size and build time for the corpus

Vector counts and sizes (d8bc-3; arithmetic on the corpus figures).
"Chunks" splits each line's text into 256-token pieces, assuming 4 bytes
per token and a share of each line's bytes that is natural-language text
(not measured: 10 to 50 percent). Each range runs from whole chunks only
to one more chunk per line.

| Vectors | Count | int8, 384 dims | binary, 384 bits | float32, 384 dims |
|---------|------:|---------------:|-----------------:|------------------:|
| one per distinct line | 442,846 | 170 MB | 21 MB | 680 MB |
| 256-token chunks, 25% text | 527,344 to 970,190 | 203 to 373 MB | 25 to 47 MB | 810 MB to 1.49 GB |
| 256-token chunks, 50% text | 1,054,688 to 1,497,534 | 405 to 575 MB | 51 to 72 MB | 1.62 to 2.30 GB |

The proposed store keeps binary codes and int8 vectors (section 7): about
191 MB for one vector per line, against a line store of about 0.83 GB
compressed (7141-1, estimate).

**Build time is unknown until spike S2.** What exists (d8bc-1, d8bc-5;
none measured in Node):

| Evidence | Rate | 442,846 vectors at that rate (inferred) |
|----------|-----:|---------------------:|
| WASM in a browser, all-MiniLM-L6-v2, sequence length 512, batch 32 | about 1.9 per s | about 65 hours |
| Vendor WASM runtime (Tract), Node 20, sequential | about 2.5 per s | about 49 hours |
| Native ONNX Runtime (C++), all-MiniLM-L12-v2, 16 cores | 70 to 230 per s | 32 to 105 minutes |
| WebGPU in a browser on M3 Max, arctic-embed-xs fp16, sequence 512 | about 231 per s | about 32 minutes |

Most transcript lines are far shorter than 512 tokens, and cost falls with
length, so the WASM figures are pessimistic (inferred). Indexing would run
in the background after ingest, resumable, a batch per writing job, so a
long first build does not block the app (inferred; RFC-0002 "One writer").

## 7. Vector storage and query

Recommended (d8bc-3): **ordinary tables, scanned in TypeScript.**

- Store binary codes (d/8 bytes per vector), packed many to a BLOB, for a
  candidate scan, and int8 vectors for rescoring the top candidates; key
  them by record (or chunk) and by an embedding-model ID. The tables come
  from a schema migration, so REQ-SEC-065's schema check expects them.
- Measured in plain JavaScript on one M5 Max core, top 50: binary Hamming
  13.6 ns per 384-bit vector, float32 dot product 230 ns per 384-dim
  vector, int8 228 ns (no faster, only 4x smaller). At 1.5 million vectors
  that is 20 ms (binary) and 344 ms (float32); on the reference runner,
  assumed 3x to 4x slower per core, 61 to 81 ms and 1.0 to 1.4 s
  (verified on the Mac; runner inferred).
- Binary codes need rescoring, and their quality depends on the model:
  Hugging Face's table keeps 93.79% of retrieval quality for
  all-MiniLM-L6-v2 but 74.77% for e5-base-v2, rescoring the top 400
  (verified). The chosen model must be measured (spike S4).
- Exact search with ties broken by record ID gives the same ranking on
  every platform for the same stored vectors (inferred).

Rejected for v0.1 (verified facts):

- **sqlite-vec** 0.1.9 (2026-03-31; MIT or Apache-2.0; pre-v1; brute force
  only, ANN in alphas): no Windows arm64 build, and Node's permissions page
  says "Run-Time Loadable Extensions cannot be loaded when the Permission
  Model is enabled". Its WASM build cannot load into another SQLite.
- **HNSW libraries**: `hnswlib-node` 3.0.0 compiles at install and stores
  its index in a separate file; `usearch` 2.26.5 has no Windows arm64
  prebuild; both are addons; `hnswlib-wasm` has had no commit since
  2023-07 (a hard block); `vectorlite` 0.2.0 is beta with no arm64 Linux
  or Windows build.

## 8. Forgiving keyword search

What the bundled SQLite provides (d8bc-4; probed on both runtimes,
verified): FTS5 with `unicode61`, `porter` and `trigram` tokenizers,
`fts5vocab` (on contentless-delete tables too, following deletes),
`fts3tokenize`, `bm25()`, and JavaScript scalar functions. Absent:
spellfix1 ("not a part of any standard SQLite build", sqlite.org),
`editdist3`, `soundex`, ICU. `highlight()` and `snippet()` return NULL on a
contentless table, so snippets are built in TypeScript.

**Design (d8bc-4 section 6).** RFC-0002's `record_fts` stays the one
persistent index, unchanged. Helpers live in the `temp` schema in memory
(`temp_store = MEMORY`), built at the first forgiving search, so nothing
new reaches the library file.

| Tier | Forgives | How | Label shown (example) |
|------|----------|-----|-----------------------|
| T0 exact | capitalization (Unicode 6.1 case folding) | the query on `record_fts`, accents kept | exact words (unicode61, accents kept) |
| T1 variants | accents (`cafe`, `café`) and English word forms (`connect`, `connected`, `connection`) | each word becomes an `OR` of the vocabulary terms sharing its folded or Porter-stemmed key, at most 32 | also matched accent and word-form variants: … |
| T2 spelling | `recieve` → `receive` | vocabulary candidates from an in-memory trigram index plus a length-filtered scan; edit distance (with transpositions) 1 for 4 to 7 letters, 2 for 8 or more | spelling suggestion: receive (1 edit) |
| T2' near spellings (opt-in) | records that themselves misspell a typed word | the same candidates added to the query | also matched near spellings in the records: … |
| Suggest | as-you-type completion | `fts5vocab` term range by document count | none (input aid) |

- **Query syntax.** A mapper turns Google-style input (`"phrase"`,
  `-word`, `OR` or `|`, `word*`) into FTS5 string literals only, strips C0
  controls (a NUL ends an FTS5 string), drops terms with no tokens (an
  empty phrase makes an `AND` match nothing) and refuses a query with no
  positive term. 20,000 hostile generated inputs gave 0 errors on both
  runtimes (probe; verified).
- **"Did you mean".** When T0 and T1 find nothing and T2 has a suggestion,
  show "Showing results for *receive*. Search instead for *recieve*";
  otherwise "Did you mean: *receive*?".
- **Ranking.** BM25 within a tier; tiers never interleaved, so exact hits
  lead. Above about 20,000 matches, paint the newest 50 first, labelled,
  and rank in the background (a threshold to set on the reference
  machine). BM25 values are never stored or shown: the same row scored
  −0.61 on SQLite 3.53.2 and −0.0000011 on 3.54.1 after a contentless
  delete (probe; verified).
- **Hybrid with semantic search.** Reciprocal rank fusion, score = Σ
  1/(60 + rank) (Cormack, Clarke and Büttcher, SIGIR 2009; 60 is
  Elasticsearch's documented default). It uses ranks only, so BM25's scale
  does not matter; each fused result keeps every source label.

Measured on synthetic text (80,000 documents, 114.7 MB; d8bc-4):

| Item | Value |
|------|-------|
| Extra disk for T0 to T2 | 0 bytes; today's index is 0.40 bytes per byte of text |
| Spelling candidates for 4 words, 548,040 vocabulary terms | 41 ms (trigram helper, 35 MB in memory, 0.9 s to build) |
| Variant keys from SQLite's own tokenizers | 598 ms per 500,000 terms |
| A persistent trigram index (not proposed for v0.1) | 2.6 bytes per byte of text, 6.5x today's index |
| Ranking a word found in nearly every record (extrapolated) | about 370 ms per GB of indexed text |

**Limits.** Unicode 6.1 simple folding (`Straße` and `STRASSE` stay
different; no Turkish `i`; Greek accents kept); no word search inside
Chinese, Japanese or Thai runs, which `unicode61` keeps as one token,
without a trigram index (a v0.2 opt-in candidate; on a contentless trigram
table `LIKE` and `GLOB` silently return no rows, verified); Porter stems
English only; suggestions come only from the library's own vocabulary and
skip words under 4 letters; phrases are matched exactly; all measurements
are synthetic and on one Mac.

## 9. "Adjacent items"

- **Neighbouring records**: "show in context" opens a hit in its session
  view with the records before and after it, from RFC-0002's `record`
  rows (`version_id`, `seq`); no index is needed (d8bc-3; inferred).
- **Near in meaning**: semantic results, and "more like this" from a
  record's own stored vector (inferred).
- **Near in spelling or form**: keyword tiers T1 and T2 (section 8).

## 10. A macOS-only option on Apple silicon

The commander is "open to the idea of only supporting semantic search on
Mac OS X". Findings (d8bc-5):

| Path | From TypeScript | In the utility process | In the npm CLI | Throughput on M-series |
|------|-----------------|------------------------|----------------|------------------------|
| `onnxruntime-node` Core ML provider | `executionProviders: ['coreml']` | inferred yes (N-API; not run) | no (addon) | unknown |
| `onnxruntime-node` native WebGPU (Dawn on Metal) | `executionProviders: ['webgpu']` | inferred yes (not run) | no | unknown |
| WebGPU in Electron's renderer | `onnxruntime-web/webgpu` | no: `navigator.gpu` is absent in the utility and main processes (probe, Electron 45.6.2; verified) | no | browser: about 231 per s (M3 Max), 38 per s (M1 Air) |
| `node-llama-cpp` with Metal | `createEmbeddingContext()` | undocumented; main process only documented | no | unknown |
| MLX | no official JavaScript binding; third-party bindings 0.0.x or stale | n/a | no | unknown |
| Swift helper (Core ML, NaturalLanguage) | child process | yes | needs `--allow-child-process` | unknown; a second language (D7141-058), and Apple's own models are not open source |

- The macOS arm64 Node package of ONNX Runtime 1.30.0 and 1.31.1 is built
  with `--use_coreml --use_webgpu` (pipeline YAML; verified), though its
  README names GPU providers for Windows and Linux only. The Core ML
  provider's op list lacks `DequantizeLinear`, `MatMulInteger` and
  `Gather`, so int8 files would run partly on CPU; fp16 files suit it
  better (inferred). Telemetry rules of section 3 still apply.
- Larger open models a Mac allows (all Apache-2.0 or MIT; sizes verified,
  fit inferred): **8 GB Macs**, files up to about 0.6 GB (Qwen3-Embedding-0.6B
  int8 613.5 MB, granite-embedding-311m-multilingual-r2 int8 312.6 MB);
  **16 GB**, up to about 2.5 GB (Qwen3-Embedding-4B Q4_K_M GGUF 2,496.7 MB);
  **128 GB** (the commander's machine; Metal working set measured at
  107.5 GiB), everything up to Qwen3-Embedding-8B f16 (15,141.2 MB).
  Qwen3 English retrieval rises 61.83, 68.46, 69.44 for 0.6B, 4B, 8B, and
  vector size with it (4,096 dims, 7.26 GB float32 for 442,846 vectors at
  8B).

**Recommendation: no split now.** The WASM path runs everywhere (section
3), so semantic search need not be macOS-only. Apple-silicon acceleration
and larger models are additive v0.2+ options on Macs, delivered as GitHub
Release assets (section 5). A macOS-only semantic search would need a
decision amending principle P4 and D7141-004, 085 and 101 (all platforms);
take it only if spike S2 shows CPU indexing on Windows and Linux too slow.
The 128 GB machine suits benchmarks and QA, not user sizing.

## 11. What each decision and requirement implies

| Decision or requirement | Implication for the search RFC |
|-------------------------|--------------------------------|
| D7141-004, 085, 101; P4 | One design on all five targets: WASM runtime, TypeScript scan; a Mac-only feature needs a decision |
| D7141-009, 002 | Apache-2.0 or MIT weights only; the flagged models stay out; each shipped model carries its licence notice (most repos have no LICENSE file: use the card and the upstream code repository's notice) |
| D7141-024, 061; RFC-0010 REQ-SEC-301 | Model bundled; any runtime fetch only from GitHub Release assets through the update process; native ONNX Runtime only with `ORT_DISABLE_TELEMETRY=1` set before load and REQ-SEC-010's network test covering it |
| D7141-028 | Vectors sit unencrypted in the owner-only library, like everything else |
| D7141-038; REQ-UI-029, 031 | Semantic and forgiving results are labelled derived with their method; "no match by <methods>", never "absent"; no claim that semantic search finds everything relevant |
| D7141-047; P3 | Vectors in the one database, as derived, rebuildable data, never a second copy of text |
| D7141-058, 083 | TypeScript only; a dependency's `.wasm` is a compiled artefact like any package; a hand-written WASM kernel or Swift helper needs a decision |
| D7141-060 | Tier labels, "did you mean" and result sources are text a screen reader reads, reachable by keyboard |
| D7141-069; REQ-SEC-151; D7141-070 | Tool evaluations and Phase 2 approval for `onnxruntime-web`, `@huggingface/tokenizers` and the model; versions at least 30 days old (onnxruntime-web 1.31.1 and tokenizers 0.2.0 are; the 97m multilingual model's repository last changed on 2026-12-02, so the pinned commit's own date counts; applying the age rule to model weights is inferred) |
| RFC-0001 REQ-UI-030 | Amend: exact query first, then labelled forgiving tiers; a new "did you mean" requirement; the property test covers the mapper |
| RFC-0001 REQ-UI-032; RFC-0002 REQ-SEC-060 | Binary candidates and rescoring fit 2 s and 500 ms at corpus scale (section 7); query embedding time must fit too (spike S3) |
| RFC-0001 REQ-STO-005, 006 | The capability test adds the runtime and model on every platform; search stays in the utility process, never the renderer |
| RFC-0002 REQ-STO-012, 014 | Unchanged for keyword search (helpers in `temp`); say that a vector is derived, not "copied from a source" |
| RFC-0002 REQ-SEC-065; triggers | Vector tables in the migrations; they are append-only by model ID, or exempt from the no-delete triggers as `record_fts` is |
| RFC-0002 REQ-PRV-043 | Search, semantic included, uses newest parses; a reparse embeds the new parse's records |
| RFC-0003 field catalogs | Which fields are embedded (message text by role) comes from the field maps; tool output and base64 are not embedded |
| RFC-0004 | New threat rows: model file supply chain (T13), native runtime telemetry (T3), long or crafted text into the model (T5), embeddings as a derived copy of content (T12) |

## 12. Risks

- **Supply chain.** Weights from `onnx-community` conversions, not the
  original publisher; who operates `onnx-community` is unknown. Pinning by
  SHA-256 stops a changed file, not a file that was bad when pinned. ONNX
  files carry no Python code, but the Python `onnx` package has 18
  advisories (path traversal, out-of-bounds reads); none is listed for
  ONNX Runtime (verified, d8bc-5). `onnxruntime-node` is 307 MB with a
  download at install; the WASM path avoids both.
- **Hostile input.** Transcript text is tokenized and embedded, never
  followed (P10); cap tokens per input so a crafted line cannot exhaust
  memory or time (RFC-0004 T5; inferred).
- **Privacy.** Embeddings are derived from record text and may reveal some
  of it; how much is not measured here (inferred). They stay in the
  library. Native ONNX Runtime telemetry must be off before load.
- **Determinism and provenance.** Results are derived, never part of a
  content root. Each vector records the model repository, commit and file
  SHA-256, the runtime version and the quantization, so a result names its
  method. Whether WASM embeddings are bit-identical across platforms and
  thread counts is unknown (spike S5); ranking is repeatable for stored
  vectors.
- **Legal-use expectations.** A semantic miss is not absence; exact
  keyword search stays the first tier and the default (D7141-038).

## 13. Open questions, with suggested answers

1. **Semantic search in v0.1 or v0.2?** Suggested: v0.2, moved into v0.1
   only if S1 to S3 pass before v0.1's feature freeze.
2. **Bundled model?** Suggested: granite-embedding-97m-multilingual-r2
   int8; fall back to the English small r2 if S2 shows it too slow.
3. **Native ONNX Runtime in the app?** Suggested: not in v0.1; in v0.2 only
   as a macOS accelerator in the utility process, with telemetry disabled
   before load and the network test covering it.
4. **Hugging Face?** Suggested: yes as the build-time source, pinned and
   mirrored to a GitHub Release asset; no runtime download unless the
   commander amends D7141-024 and 061.
5. **macOS-only semantic search?** Suggested: no; decide only if S2 shows
   Windows and Linux CPU indexing too slow.
6. **Forgiving tiers change REQ-UI-030's "string literal" wording?**
   Suggested: yes; exact stays the default and every other tier is
   labelled.
7. **A trigram index for Chinese, Japanese and Thai?** Suggested: a v0.2
   opt-in setting that shows its size, `MATCH` only.
8. **REQ-SEC-021's "Node 25 or later" against the 24.22.3 floor?**
   Suggested: design for the permission model on every Node version; the
   RFC owner decides whether the requirement should say so.

## 14. Spikes needed

| ID | Spike | Answers |
|----|-------|---------|
| S1 | `onnxruntime-web` Node build, `numThreads = 1`, with `@huggingface/tokenizers`, under `node --permission` on Node 24.22.3 and 26, and in Electron 45.6.2's utility process, on all five targets (macOS hardened runtime included) | does the WASM path run everywhere |
| S2 | Throughput of granite-97m-multilingual-r2 and granite-small-english-r2 int8, and blink-8M, at sequence lengths 64, 128 and 512, one thread and four, on the reference runner, an 8 or 16 GB Mac and the 128 GB Mac | build time for the corpus; model choice; the Mac-only question |
| S3 | Query embedding plus binary scan and rescoring end to end on the reference runner | REQ-UI-032 and REQ-SEC-060 |
| S4 | Retrieval quality of binary and int8 codes for the chosen model on synthetic transcript-like text | precision and rescoring depth |
| S5 | Bit-identity of embeddings across platforms and thread counts | provenance labelling |
| S6 | Text share and vocabulary size of a handful of real sessions, writing counts only (D7141-088) | chunking, index size, keyword thresholds |
| S7 | `onnxruntime-node` Core ML and WebGPU providers in the utility process on the 128 GB Mac and an 8 GB Mac, telemetry off, under an OS-level network audit | the macOS accelerator |

## Verification

Independent verifier d8bc-6-verify, who did not see this note, re-read 62
claims of the five findings files from their sources on 2026-12-09: 60
confirmed, 2 refuted, 0 unverifiable; every must-check claim confirmed,
and the d8bc-4 probe re-run matched its recorded output on all 35 keys.

| ID | Claim | Verdict | Effect here |
|----|-------|---------|-------------|
| V14 | fastembed's tokenizer has Linux arm64 binaries | refuted: fastembed 3.0.0 pins `@anush008/tokenizers` `^0.0.0`, which resolves to 0.0.0 with Linux x64, Windows x64 and macOS binaries only | section 3 lists no Linux arm64 either; the verdict on fastembed stands |
| V5 | transformers.js's Node bundle "starts with" `import sharp` | refuted in wording: the import is top-level at line 18,840 | section 3 says "top-level"; substance unchanged |

This mission also re-read, on 2026-12-09: the `onnxruntime-web` 1.31.1
publish date (`npm view`), ONNX Runtime's `Privacy.md` at v1.31.1, the
sqlite-vec v0.1.9 asset list (no Windows arm64), the granite small r2
licence and LFS hash on the Hub, the spellfix1 page and Node 24.23's
permissions page: all as recorded.

## Sources

Read 2026-12-09 through the browser, `gh api` at the named tags, or
`npm view`, by the delegates named; the full per-fact tables, quotes and
probe scripts are in the mission's scratch findings (not tracked).

| Topic | Sources |
|-------|---------|
| Node permission model, CLI, `node:sqlite` | <https://nodejs.org/docs/v24.23.0/api/permissions.html>, <https://nodejs.org/docs/latest-v26.x/api/permissions.html>, <https://nodejs.org/docs/latest-v26.x/api/cli.html>, <https://nodejs.org/docs/v24.23.0/api/sqlite.html> |
| ONNX Runtime at v1.31.1 | <https://github.com/microsoft/onnxruntime>: `docs/Privacy.md`, `js/node/README.md`, `js/node/script/install.js`, `js/web/package.json`, `js/web/lib/backend-wasm.ts`, `tools/ci_build/github/azure-pipelines/templates/mac-cpu-packing-jobs.yml`; <https://onnxruntime.ai/docs/execution-providers/CoreML-ExecutionProvider.html> |
| transformers.js 4.3.2 | <https://github.com/huggingface/transformers.js>: `packages/transformers/src/backends/onnx.js`, `onnx-node.js`, `env.js` |
| node-llama-cpp | <https://node-llama-cpp.withcat.ai/guide/electron> |
| Models | model cards and file trees on <https://huggingface.co> for every model in sections 4 and 10, at the commits the findings record |
| Hugging Face Hub | <https://huggingface.co/docs/huggingface_hub/guides/download>, <https://huggingface.co/docs/hub/security-pickle>, <https://huggingface.co/docs/hub/security-malware>, <https://huggingface.co/docs/hub/xet/telemetry>, <https://huggingface.co/blog/space-secrets-disclosure> |
| Quantization quality | <https://huggingface.co/blog/embedding-quantization> |
| sqlite-vec | <https://github.com/asg017/sqlite-vec/releases/tag/v0.1.9>, <https://alexgarcia.xyz/sqlite-vec/wasm.html> |
| SQLite | <https://www.sqlite.org/fts5.html>, <https://www.sqlite.org/spellfix1.html>, <https://www.sqlite.org/changes.html> |
| Reciprocal rank fusion | <https://dl.acm.org/doi/10.1145/1571941.1572114>, <https://www.elastic.co/docs/reference/elasticsearch/rest-apis/reciprocal-rank-fusion> |
| Throughput evidence | <https://huggingface.co/spaces/Xenova/webgpu-embedding-benchmark/discussions/1>, <https://huggingface.co/spaces/Xenova/webgpu-embedding-benchmark/discussions/102>, <https://manticoresearch.com/blog/onnx-embeddings-speedup> |
| viewsesh | [RFC-0001][rfc1], [RFC-0002][rfc2], [RFC-0003][rfc3], [RFC-0004][rfc4], [RFC-0010][rfc10], [`docs/decisions.md`][decisions]; research [7141-1](7141-1-cc-format-claude-code-format.md), [7141-4](7141-4-stack-app-stack.md), [7141-32](7141-32-node-perm-spike.md) |

[node-perm]: https://nodejs.org/docs/v24.23.0/api/permissions.html
[rfc1]: ../../rfcs/0001-architecture.md
[rfc2]: ../../rfcs/0002-data-model-provenance-dedup.md
[rfc3]: ../../rfcs/0003-ingest-adapters.md
[rfc4]: ../../rfcs/0004-threat-model.md
[rfc10]: ../../rfcs/0010-updates.md
[decisions]: ../decisions.md
