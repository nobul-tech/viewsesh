# Spike S1: the WebAssembly embedding path on every target

**Intent**: **Purpose**: Answer spike S1 of
[research 7141-61](7141-61-search-research.md) (section 14), "does the
WASM path run everywhere": `onnxruntime-web`'s Node build with one thread
and `@huggingface/tokenizers`, under `node --permission` on Node 24.22.3
and 26, and in Electron 45.6.2's utility process, on all five targets,
macOS hardened runtime included. **Scope**: three pinned models, synthetic
text, this Mac and GitHub-hosted runners, 2026-12-09; the shared harness
the later spikes use. NOT throughput (S2), the query path (S3), retrieval
quality (S4) or a bit-identity analysis (S5): embedding hashes are only
recorded. NOT an RFC: section 8 proposes text. **Audience**: Orchestrator
7141-67-search-spikes and session commander 7141, who writes RFC-0012.

v1.2 (2026-12-09): doc review 44f6-2 (wrapping, wording; section 9 names
both runner Nodes, as section 2 does). v1.1: independent evidence review
44f6-1 (run and model-run counts, macOS version, hardened-runtime and audit
scope, Windows gap in section 1). v1.0 (2026-12-09), mission
43b2-1-s1-wasm (7141-67).

Conventions:

- **Labels**: **verified** (run here), **documented** (read in the cited
  source on 2026-12-09), **inferred**, **unknown**.
- **Harness**: `spike/search/` on branch `docs/7141-67-search-spike-runs`
  at `f8fa030`, never merged. `$S` is the mission's scratch directory
  (`.scratch/session-43b2-1-s1/`), which holds every log named below.
- **Text**: six synthetic texts of 5, 20, 50, 100, 200 and 400 words
  (`synthetic.ts`, seed 7141), embedded in one batch padded to the longest
  text, cut at 512 tokens, one thread. No real transcript was read.
- **Pass**: all three models embed the six texts, the process exits 0,
  and each embedding's SHA-256 equals every other run's.

## 1. Answer: yes, on all five targets

| Target | Machines | Node 24.22.3 `--permission` | Node 26.13.1 `--permission` | Electron 45.6.2 utility process |
|--------|----------|-----------------------------|-----------------------------|---------------------------------|
| macOS arm64 | this Mac (macOS 27.0.1, M5 Max); `xcode-27` (macOS 27.0.1) | pass | pass | pass; hardened runtime, ad-hoc signed: passes with `allow-jit` and `disable-library-validation`; Developer ID not tested (section 4) |
| Windows x64 | `windows-2025` (Windows Server 2025, 10.0.26100) | pass | pass | pass |
| Windows arm64 | `windows-11-arm` (Windows 11, 10.0.26200) | pass | pass | pass |
| Linux x64 | `ubuntu-24.04` (24.04.5), `ubuntu-26.04` (26.04.1) | pass | pass | pass with `--no-sandbox` (section 7) |
| Linux arm64 | `ubuntu-24.04-arm` (24.04.5), `ubuntu-26.04-arm` (26.04.1) | pass | pass | pass with `--no-sandbox` (section 7) |

All verified, with two gaps: Windows x64 ran on Windows Server 2025, not
Windows 11, and only one Windows 11 feature update (25H2, build 26200,
arm64) was tested, while D7141-101 names the two newest, x64 and arm64
(section 9). Conditions and findings:

1. **macOS hardened runtime** needs `com.apple.security.cs.allow-jit` on
   `Electron.app` and on the plain `Electron Helper.app` that hosts the
   utility process, as `@electron/osx-sign`'s default entitlements grant.
   Without it V8 does not start at all, in the main or the utility
   process, so the need is Electron's, not WebAssembly's. The ad-hoc
   signed copies also needed `disable-library-validation` to launch; a
   Developer ID signature was not tested (section 4).
2. **Node 24.22.3's permission model does not block the network**
   (macOS): a loopback connect under `--permission` was attempted
   (`ECONNREFUSED`), while Node 26.13.1 refused it
   (`ERR_ACCESS_DENIED`). Both block reads outside the grants and workers
   (section 5).
3. **Electron's utility process ignores `--permission`** in its
   `execArgv` (macOS): the flags appear in `process.execArgv`, but
   `process.permission` is undefined, and a read outside the grant, a
   worker and a connect are not blocked (section 5).
4. **No network**: no audited run opened an internet socket; Windows and
   the `xcode-27` runner were not audited (section 6).
5. **Same bits everywhere**: each model's six embedding hashes were
   identical in all 83 runs of each model (249 model runs), across every
   platform, architecture and runtime, at one thread (section 3).
   Bit-identity at more threads is S5's question.

## 2. What ran

### Downloads

Each in its own new directory under `$S/dl/`, read 2026-12-09.

| Item | Version or commit | Source | SHA-256 |
|------|-------------------|--------|---------|
| `onnxruntime-web` tarball | 1.31.1 (published 2026-10-26) | registry.npmjs.org | `bdccdb9fbb9ab537247c0c734e9b1d2b1b338b4f2a09faa58f0dc1cfa27c312c` |
| `onnxruntime-common` tarball | 1.31.1 | registry.npmjs.org | `967acac0c2a22122461e526aeda07305da7289d94f276920d8a6919483f07bfc` |
| `@huggingface/tokenizers` tarball | 0.2.0 (published 2026-09-07) | registry.npmjs.org | `2800014c83b8186b2e4210c20672f1fb65a12cef85d7e95e0f2003e022611b4a` |
| granite 97m: `onnx/model_int8.onnx` | `onnx-community/granite-embedding-97m-multilingual-r2-ONNX` @ `536a9f241cb3f02a9c5995a1e708c784bd274859` (2026-06-21) | huggingface.co | `704c1ebca5fbb7cd83ced41827658ac4c9990c64f7f2874d22b78044e5022e22` |
| granite 97m: `tokenizer.json` | same | huggingface.co | `51947676cae1f991fa51c6b9a24e14ee5460e5f0b9f692f13bb3159829d1592a` |
| granite small: `onnx/model_quantized.onnx` | `onnx-community/granite-embedding-small-english-r2-ONNX` @ `1dc7835ba0cb9c76a3618d0bf0c427c97671b3c8` (2025-09-29) | huggingface.co | `a3fad524afc3f060216a8ddbb1ac89c9b6498fba8995b5718bde879076a2e9ba` |
| granite small: `onnx/model_quantized.onnx_data` | same | huggingface.co | `1f4cf47e4adec7f7ae09db03d071ba8667e07f9a4203142c7efa8d37fe453597` |
| granite small: `tokenizer.json` | same | huggingface.co | `feeb83348dcb033bc6b9d2e1f7906ca9eb2d122845000c9416d894d7c2927149` |
| blink-8M: `model.safetensors` | `minishlab/blink-8M` @ `7a2065decd4a9b969165b360794a603d2845b0eb` (2026-11-09) | huggingface.co | `fa49bc09b0d6856bf29bda135a49b45b20b642aa3b1ce492a13c5ead25e73422` |
| blink-8M: `tokenizer.json` | same | huggingface.co | `87dc695b5052b2bddc9dbe396fa4e3bbe28c557f2c8c7374476f183f54f9edfc` |
| Node, `node-v24.22.3-darwin-arm64.tar.xz` | 24.22.3 | nodejs.org/dist | `1d64136c8a43d648d1b3bad10797a4c995b1ca032d2bde8799de43b37f058fe5` |
| Node, `node-v26.13.1-darwin-arm64.tar.xz` | 26.13.1 | nodejs.org/dist | `af6202f5370a3a5209e85dc543758dfd9f44c8726626a236730cd603a67a8559` |
| Electron, `electron-v45.6.2-darwin-arm64.zip` | 45.6.2 | github.com/electron/electron releases | `6b09fcc666a880fa5431730b71c7cf4c8149b02603c025c2e827bc6f8a54f50d` |
| Electron, `linux-x64` zip | 45.6.2 | same (runners) | `4beccc1630912fadb849df005f950a19c521d2f4bac5be0627e3c70d665d0203` |
| Electron, `linux-arm64` zip | 45.6.2 | same (runners) | `d2435015db705c1a464ed696937704d2c4b70b0c489e170b739f79012fbc9f40` |
| Electron, `win32-x64` zip | 45.6.2 | same (runners) | `0aa6bf239dec143cff672ff7e86ff8c1d4ff27b6539f604758d0607403905290` |
| Electron, `win32-arm64` zip | 45.6.2 | same (runners) | `504b744c8cdadc3360917e2bfd12e40f24fc92a576e59249d58f0c189513d4d7` |

How each was checked (verified):

- **npm**: `package-lock.json` (in the harness) pins 19 packages, each
  published at least 30 days before 2026-12-09; the GitHub advisory
  database lists none for any of them or for `electron@45.6.2`;
  `npm ci --ignore-scripts` then `npm audit` (0 vulnerabilities) and
  `npm audit signatures` (19 verified registry signatures, 3 verified
  attestations). Each tarball's SHA-512 equals the lockfile's
  `integrity`.
- **Models**: `models.json` pins repository, 40-hex commit, path, size
  and SHA-256 per file; the SHA-256 of an LFS file is the Hub tree API's
  `lfs.oid`, and a plain git file's blob SHA-1 was checked against the
  tree API before its SHA-256 was recorded. `fetch-models.ts` refuses a
  size or SHA-256 mismatch. The remaining small files (configs, pooling)
  are pinned in `models.json`.
- **Node**: each archive's SHA-256 matched its line in
  `SHASUMS256.txt.asc`; the signature was not checked (no `gpgv`). Both
  bundle SQLite 3.54.1 and OpenSSL 3.5.9. On runners `actions/setup-node`
  installed both (D7141-093).
- **Electron**: each zip's SHA-256 matched the release's `SHASUMS256.txt`
  and `checksums.json` in the signed `electron` 45.6.2 npm package, read
  in mission 7141-65's installed copy (`.scratch/session-7141-65-sp/kit/`,
  untracked). Electron reports Node 24.23.0. The zip's own signature is
  ad-hoc and linker-signed, with no Team ID (`codesign -dv`:
  `flags=0x20002(adhoc,linker-signed)`).

Choices the pins rest on:

- **blink-8M at `7a2065d`**, the newest commit at least 30 days old
  (2026-11-09T13:51Z), as research 7141-61 reads the age rule for weights
  ("the pinned commit's own date counts"). Its weights are float16
  (15.36 MB). Later commits changed the weights: `a3fa6b9` (2026-11-10,
  "Float32 weights and updated MTEB table") and, by its title,
  `ba77620` (2026-12-08, the head, "smallify weights", whose
  `model.safetensors` is 30,720,088 bytes); the card's scores may
  describe a later commit (inferred from commit titles and sizes).
- **Pooling files from IBM's repositories**: neither `onnx-community`
  repository holds `modules.json` or `1_Pooling/config.json`, so they
  come from `ibm-granite/granite-embedding-97m-multilingual-r2` at
  `835ad140` (2026-05-18) and
  `ibm-granite/granite-embedding-small-english-r2` at `2ab6fa8e`
  (2026-01-21). The 97m repository's tree at `835ad140` has no `LICENSE`
  file; it appears at `d0638e6c` (2026-12-02).

### Pooling and normalisation (from each model's own files)

| Model | Dims | Pooling | Normalised | Source |
|-------|-----:|---------|------------|--------|
| granite-97m-multilingual-r2 | 384 | first token (CLS) | yes, L2 | `1_Pooling/config.json`; `modules.json` lists `Normalize` |
| granite-small-english-r2 | 384 | first token (CLS) | no | `1_Pooling/config.json`; `modules.json` has no `Normalize` |
| blink-8M | 256 | mean of token rows, no special tokens, `[UNK]` dropped | yes, L2 | `config.json` (`"normalize": true`); model2vec's `StaticModel` at `main` |

A text over 512 tokens keeps its first and last special token. The
embeddings were not compared with a reference implementation such as
sentence-transformers (Not run).

### Runtime facts

- `onnxruntime-web`'s Node entry `dist/ort.node.min.mjs` imports only
  `module` and `onnxruntime-common`; its declared dependencies
  `protobufjs`, `flatbuffers`, `long`, `guid-typescript` and `platform`
  are installed but not imported by that entry (verified by reading its
  imports; not traced at run time). `platform` 1.3.6 was last published
  2020-07-04 and `guid-typescript` 1.0.9 on 2018-10-28 (`npm view`): no
  release in 12 months, a yellow flag for the tool evaluation.
- The WebAssembly binary `ort-wasm-simd-threaded.wasm` is 14,848,852
  bytes, the size research 7141-61 section 5 left unknown. SHA-256:
  `4b884c203b0fa48d057be3332c65513ff85aa3c5bddd6946acc0fab7ecda001d`.
- Node's type stripping runs the TypeScript harness on Node 24.22.3,
  26.13.1 and in Electron 45.6.2's main and utility processes, so no
  `.mjs` file was needed.
- A utility process stays alive while its parent port is open:
  `s1-smoke.ts` calls `process.exit` after its output drains, else the
  app never quits.

### Command lines

This Mac (verified), with `$H` the harness directory:

```sh
SPIKE_NODE_MODULES=$S/dl/npm/node_modules \
  $S/dl/node-24.22.3/node-v24.22.3-darwin-arm64/bin/node --permission \
  --allow-fs-read=$H --allow-fs-read=$S/dl/npm/node_modules \
  --allow-fs-read=$S/dl/models \
  $H/s1-smoke.ts --models-dir $S/dl/models --threads 1 --label mac-...
```

The same with Node 26.13.1 and with Homebrew's Node 26.3.1. Runners: the
same flags with `node_modules` inside `$H` (one `--allow-fs-read` fewer),
run by `s1-runner.ts` from `.github/workflows/spike-search-s1.yml`. No
`--allow-worker`, `--allow-net`, `--allow-addons`, `--allow-wasi` or
`--allow-child-process`. Electron: `Electron <app dir>`, whose `main.ts`
calls `utilityProcess.fork` on `s1-smoke.ts` with the same arguments.

## 3. Results

### Runners

Runs [48379592277][run1] (head `fdf8e57`) and [48382518955][run2]
(head `f8fa030`), 2026-12-09. Every job passed both times, except run 1's
`xcode-27` job, which no runner picked up ("The job was not acquired by
Runner of type hosted even after multiple attempts"). Each runner has 4
CPUs (`xcode-27`: 3).

| Runner | Image | CPU |
|--------|-------|-----|
| `ubuntu-24.04` | `ubuntu-24.04` 20261129.29.1 | AMD EPYC 7763 (run 1), 9V74 (run 2) |
| `ubuntu-24.04-arm` | `ubuntu-24.04-arm` 20261129.199.1 | not reported |
| `ubuntu-26.04` | `ubuntu-26.04` 20261129.15.1 | AMD EPYC 7763 (run 1), Intel Xeon 6975P-C (run 2) |
| `ubuntu-26.04-arm` | `ubuntu-26.04-arm` 20261129.201.1 | not reported |
| `windows-2025` | `windows-2025-vs2026` 20261129.326.1 | AMD EPYC 7763 (run 1), 9V74 (run 2) |
| `windows-11-arm` | `windows-11-vs2026-arm64` 20261127.230.1 | Cobalt 200 |
| `xcode-27` | `xcode-27-arm64` 20261123.0387.2 | Apple M1 (Virtual) |

Variants per runner: Node 24.22.3 and 26.13.1 under `--permission`, and
the Electron utility process with and without `--permission` in its
`execArgv`; on Linux under `xvfb-run` and under
`--ozone-platform=headless`, both with `--no-sandbox` (the utility
`--permission` variant under `xvfb-run` only). Milliseconds for one batch
of the six texts, median (range) over every passing variant of both runs;
an even count's median is rounded to the millisecond:

| Runner | Model | Runs | Load ms | Embed ms |
|--------|-------|-----:|--------:|---------:|
| `ubuntu-24.04` | granite-97m | 10 | 2250 (1586-2798) | 5254 (4823-5769) |
| `ubuntu-24.04` | granite-small | 10 | 412 (270-539) | 5192 (4711-5564) |
| `ubuntu-24.04` | blink-8M | 10 | 256 (220-302) | 8 (6-12) |
| `ubuntu-24.04-arm` | granite-97m | 10 | 1760 (1148-2473) | 10585 (9532-11516) |
| `ubuntu-24.04-arm` | granite-small | 10 | 294 (177-409) | 10612 (9665-11556) |
| `ubuntu-24.04-arm` | blink-8M | 10 | 222 (176-261) | 6 (4-9) |
| `ubuntu-26.04` | granite-97m | 10 | 1660 (1266-2797) | 5012 (4593-5728) |
| `ubuntu-26.04` | granite-small | 10 | 271 (240-480) | 4982 (4513-5423) |
| `ubuntu-26.04` | blink-8M | 10 | 239 (181-284) | 8 (6-11) |
| `ubuntu-26.04-arm` | granite-97m | 10 | 1720 (1126-2452) | 10551 (9577-11500) |
| `ubuntu-26.04-arm` | granite-small | 10 | 294 (197-400) | 10578 (9646-11559) |
| `ubuntu-26.04-arm` | blink-8M | 10 | 215 (178-255) | 6 (4-8) |
| `windows-2025` | granite-97m | 8 | 1398 (1109-1563) | 5099 (4664-6900) |
| `windows-2025` | granite-small | 8 | 237 (190-302) | 5221 (4659-5599) |
| `windows-2025` | blink-8M | 8 | 242 (211-289) | 6 (5-12) |
| `windows-11-arm` | granite-97m | 8 | 1280 (1136-1397) | 9686 (9615-9787) |
| `windows-11-arm` | granite-small | 8 | 201 (171-247) | 9816 (9755-10143) |
| `windows-11-arm` | blink-8M | 8 | 174 (165-181) | 4 (4-6) |
| `xcode-27` | granite-97m | 4 | 2404 (2052-3425) | 9856 (8866-10636) |
| `xcode-27` | granite-small | 4 | 633 (382-1070) | 9587 (8839-9879) |
| `xcode-27` | blink-8M | 4 | 334 (230-389) | 10 (7-12) |

These are smoke timings, not throughput: one batch of 6 texts, which for
the granite models is 6 rows padded to 512 tokens (the longest text, 711
or 845 tokens, is cut at 512). S2 measures throughput.

### This Mac

macOS 27.0.1 (`sw_vers`; the logs record kernel release 27.0.0), M5 Max,
18 cores; other delegates ran work at the same time (one-minute load
average 3.1 to 4.9 before each run). Three repeats per runtime; median
(range) in milliseconds:

| Runtime | Model | Load ms | Embed ms |
|---------|-------|--------:|---------:|
| Node 24.22.3 `--permission` | granite-97m | 548 (514-562) | 4193 (4054-4381) |
| Node 24.22.3 `--permission` | granite-small | 103 (100-115) | 4301 (4067-4458) |
| Node 24.22.3 `--permission` | blink-8M | 85 (81-89) | 3 (2-3) |
| Node 26.13.1 `--permission` | granite-97m | 563 (535-565) | 4356 (4064-4450) |
| Node 26.13.1 `--permission` | granite-small | 93 (89-99) | 4268 (4093-4320) |
| Node 26.13.1 `--permission` | blink-8M | 93 (89-93) | 3 (2-3) |
| Electron utility, unsigned zip | granite-97m | 512 (489-557) | 4384 (4019-4553) |
| Electron utility, unsigned zip | granite-small | 97 (82-100) | 4376 (4038-4393) |
| Electron utility, unsigned zip | blink-8M | 88 (85-92) | 2 (2-3) |
| Electron utility, hardened runtime | granite-97m | 507 (504-514) | 4339 (4321-4497) |
| Electron utility, hardened runtime | granite-small | 88 (87-96) | 4327 (4318-4550) |
| Electron utility, hardened runtime | blink-8M | 91 (91-93) | 2 (2-2) |

Homebrew's Node 26.3.1 under the same flags also passed (3 repeats).
Logs: `$S/runs/perm-*.log`, `electron-unsigned-*.log`,
`electron-osxsign-dlv-*.log`, `runner-local-1.log`.

### Embedding hashes

All 83 runs of each model, 249 model runs in all (both runner runs, this
Mac, every runtime), gave one list of six SHA-256 values per model, over
each embedding's float32 bytes in the platform's byte order, which is
little-endian on every target tested. The first four values of
granite-97m's embedding of text 1:
`[-0.03421902284026146, -0.027644306421279907, -0.01349362451583147,
0.010094515979290009]`, SHA-256 prefix `45e37bffaffe`. The full lists are
in every `S1-SMOKE` block of the logs.

## 4. macOS hardened runtime

Each variant is an ad-hoc signed copy of Electron 45.6.2's `Electron.app`,
signed inside out with `codesign --sign - --options runtime`. Entitlements
follow `@electron/osx-sign`'s mapping at `575d276` (2026-12-01): the app
and the plain helper get `default.darwin.plist` (`allow-jit` and device
entitlements), the GPU and Renderer helpers `allow-jit`, the Plugin
helper `allow-jit`, `allow-unsigned-executable-memory` and
`disable-library-validation`. The utility process runs in the plain
`Electron Helper.app`.

| Variant | Change from osx-sign's defaults | Runs | Result |
|---------|---------------------------------|-----:|--------|
| unsigned zip | none signed; Electron ships it ad-hoc, linker-signed, no runtime flag | 3 | pass |
| `osxsign` | none | 1 | does not launch (exit 134): dyld refuses `Electron Framework`, "mapping process and mapped file (non-platform) have different Team IDs" |
| `osxsign-dlv` | `disable-library-validation` on app and helpers | 3 | pass |
| `nojit-dlv` | the above, `allow-jit` removed everywhere | 3 | main process aborts: "Fatal process out of memory: Failed to reserve virtual memory for CodeRange" (exit 133) |
| `nojit-helper-dlv` | `disable-library-validation`; `allow-jit` removed from `Electron Helper.app` only | 3, and 1 with `--jitless` | main starts; the utility process aborts with the same message (exit 5); `--jitless` in its `execArgv` does not help |

Reading (inferred): with an ad-hoc signature there is no Team ID, so
library validation rejects the framework; a Developer ID signature gives
the app and framework one Team ID, as the release build will
(D7141-090), and should not need `disable-library-validation`. That was
not tested here. V8 needs `allow-jit` in every process that runs Node,
so osx-sign's `allow-jit` entitlements are needed for Electron to run,
and with them (and, ad-hoc signed, `disable-library-validation`) the
WebAssembly path works.

## 5. The permission model

Probe `$S/probe/probe-perm.ts`, run with `--permission` and a read grant
for its own directory only (verified, `$S/runs/probe-perm.log`):

| Check | Node 24.22.3 | Node 26.13.1 | Electron 45.6.2 utility, `--permission` in `execArgv` |
|-------|--------------|--------------|------------------------------------------------------|
| `process.permission` | present | present | undefined |
| Read outside the grant | `ERR_ACCESS_DENIED` | `ERR_ACCESS_DENIED` | allowed |
| `new Worker` | `ERR_ACCESS_DENIED` | `ERR_ACCESS_DENIED` | allowed |
| TCP connect to 127.0.0.1:9 | attempted (`ECONNREFUSED`) | `ERR_ACCESS_DENIED` | attempted (`ECONNREFUSED`) |
| `process.permission.has("net")` | `false` | `false` | n/a |
| `WebAssembly.compile` | works | works | works (the smoke passes) |

On Node 24.22.3, `has("net")` returns `false` although the connect is
attempted, so a CLI on the 24.x floor cannot rely on the model for
REQ-SEC-010 (verified on macOS only). On the runners, `s1-smoke.ts`
reported the same `has()` values on every Node and `process.permission`
undefined in every utility process.

## 6. Network audit

- **This Mac**: `$S/audit.sh` lists the internet sockets of the run's
  process tree with `lsof -i` every 0.1 s. A positive control (a
  listening socket held for 1 s) showed in 6 samples. 16 audit sessions
  covered 22 runs (15 passing S1 runs: 9 under Node, 3 in the unsigned
  and 3 in the hardened Electron; and 7 hardened-runtime attempts that
  failed) and showed no socket. Not audited: `runner-local-1`, the first
  unaudited runs, the `--jitless` attempt and the probe. Sampling can miss
  a socket shorter than 0.1 s.
- **Linux runners**: every run under `strace -f -qq -e
  trace=connect,sendto,sendmsg`; calls with `AF_INET` or `AF_INET6` were
  counted. Run 2's positive control (a loopback connect) counted 1; every
  S1 run on every Linux runner, in both runs, counted 0.
- **Windows and the `xcode-27` runner**: no OS-level audit (Not run).
  Node 26.13.1's permission model refuses a connect (section 5); Node
  24.22.3's and the utility process's do not.

No runtime, model load or embedding opened a connection where audited.

## 7. Linux: Chromium's sandbox

Electron from the release zip aborts under `xvfb-run` with the sandbox
on: "The SUID sandbox helper binary was found, but is not configured
correctly. ... You need to make sure that .../chrome-sandbox is owned by
root and has mode 4755." (exit 133, all four Linux runners, both runs).
With `--no-sandbox` the utility process ran under `xvfb-run` and with
`--ozone-platform=headless` (no display). `--no-sandbox` is a spike
setting, not a product one: packaging must set up the sandbox (inferred;
RFC-0008's `.deb` maker).

## 8. Proposed RFC-0012 text

For the session commander; requirement IDs are the RFC's to assign.

- The embedding runtime shall be `onnxruntime-web`'s Node build with the
  `wasm` backend only and `@huggingface/tokenizers`; the core shall load
  no native addon for search.
- In the CLI, embedding shall run with `numThreads = 1`, starting no
  worker; the app's utility process may use more threads (S2 sets how
  many).
- The capability test (RFC-0001 REQ-STO-005) shall embed a fixed
  synthetic set with each bundled model on every runner of the platform
  matrix, under the floor Node, the `.node-version` Node and Electron's
  utility process, and fail unless each embedding's SHA-256 equals the
  recorded value.
- The macOS signing step shall grant `com.apple.security.cs.allow-jit` to
  the app and to every helper that runs Node, as `@electron/osx-sign`'s
  defaults do, and the release smoke shall embed in the signed,
  notarized app.
- RFC-0001 changes this spike calls for: REQ-SEC-021 should say that on
  Node 24 the permission model does not restrict the network, so
  REQ-SEC-010's network test covers the CLI on the floor Node; and its
  open question on the app is answered: Electron 45.6.2's utility process
  does not enforce `--permission`.
- Embedding shall open no network connection; REQ-SEC-010's test covers
  a model load and an embedding run.

## 9. Not run

- A Developer ID signed and notarized build; the hardened runtime was
  tested with ad-hoc signatures only.
- Windows 11 x64 (no GitHub-hosted runner runs it; `windows-2025` is
  Windows Server) and Windows 11 26H2.
- An OS-level network audit on Windows and on the `xcode-27` runner.
- More than one thread; batch sizes other than one batch of six texts.
- A check of the embeddings against a reference implementation
  (sentence-transformers or transformers.js): the values are repeatable,
  not shown correct.
- Node 24.22.3 and 26.13.1 were installed on runners by
  `actions/setup-node`, not from the checksum-checked archives.

## Sources

Read 2026-12-09.

| Topic | Source |
|-------|--------|
| Harness, workflow | branch `docs/7141-67-search-spike-runs` at `f8fa030`: `spike/search/`, `.github/workflows/spike-search-s1.yml` |
| Runner logs | [run 48379592277][run1], [run 48382518955][run2]; copies in `$S/ci/` |
| Mac logs | `$S/runs/`, `$S/dl-node.log`, `$S/dl-electron.log`, `$S/npm-ci.log`, `$S/advisories.log`, `$S/tarball-sha.log` |
| npm metadata | `npm view` for each locked package; `gh api "advisories?ecosystem=npm&affects=<pkg>@<version>"` |
| Hub | `https://huggingface.co/api/models/<repo>/tree/<commit>?recursive=true` and `/commits/main` for the five repositories above |
| Node | <https://nodejs.org/dist/v24.22.3/SHASUMS256.txt.asc>, <https://nodejs.org/dist/v26.13.1/SHASUMS256.txt.asc> |
| Electron | <https://github.com/electron/electron/releases/tag/v45.6.2> (`SHASUMS256.txt`) |
| osx-sign | <https://github.com/electron/osx-sign/blob/main/entitlements/default.darwin.plist> (browser); `entitlements/*.plist` and `src/sign.ts` at `575d276` (`gh api`) |
| model2vec | `model2vec/model.py` and `base.py` of `MinishLab/model2vec` at `main` (`gh api`) |
| viewsesh | [research 7141-61](7141-61-search-research.md); [RFC-0001](../../rfcs/0001-architecture.md) REQ-SEC-010, REQ-SEC-021, REQ-STO-005; [RFC-0008](../../rfcs/0008-repository-build-release.md) "Supported platforms"; [Node record](../engineering/tool-evaluations/node.md) |

[run1]: https://github.com/nobul-tech/viewsesh/actions/runs/48379592277
[run2]: https://github.com/nobul-tech/viewsesh/actions/runs/48382518955
