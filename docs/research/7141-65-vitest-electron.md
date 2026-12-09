# Vitest under Electron's Node with `ELECTRON_RUN_AS_NODE=1`

**Intent**: **Purpose**: Answer, by experiment, RFI 8097-4-5 for
RFC-0008's `electron` job: does `vitest run` work under Electron 45.6.2's
Node with `ELECTRON_RUN_AS_NODE=1` against an unfused build, and do its
workers run there too? Propose the RFC-0008 text that follows. **Scope**:
Vitest 5.1.0 with Vite 8.3.7 under the npm `electron` 45.6.2 binary
(Node 24.23.0), unfused, on macOS 27 arm64 locally and on GitHub-hosted
runners of RFC-0008's platform matrix; Vitest's four pools; a must-fail
run; RFC-0001's REQ-STO-005 capability probe as a test; the same command
on a copy with the RunAsNode fuse off. Synthetic tests only. NOT
coverage (`@vitest/coverage-v8` is not in the spike kit; not run). NOT
the packaged app or Forge. NOT RFC edits (proposed only, section 7).
**Audience**: Mission 7141-65-spikes, then mission 7141-62, owner of
RFC-0008; the scaffolding mission that writes the `electron` job.

v1.2 (2026-12-09), doc review 4647-18-dr-vitest: wording and layout, and
the `<tmpdir>` placeholder named under Conventions; no finding changed.
v1.1 (2026-12-09), independent evidence review 4647-12-rv-vitest: three
claims corrected (section 3's run start, section 4's `SUMMARY` lines,
section 8's package count on `xcode-27`); finding 4 and section 9 note
RFC-0001 v1.14's REQ-STO-005; section 7 re-checked against RFC-0008
v1.11 on `main`; Verification section added. v1.0 (2026-12-09), mission
7141-65-spikes, delegate 4647-6-vitest.

Conventions:

- **Environment**: Electron 45.6.2 (Node 24.23.0, Chromium
  156.0.8078.129, SQLite 3.54.1) from the spike kit's lockfile; Vitest
  5.1.0, Vite 8.3.7, `@electron/fuses` 2.1.3. Local: macOS 27.0.1 arm64,
  Node 26.3.1 (Homebrew) and npm 11.16.0 for the driver. Runners: Node
  26.13.1 and npm 11.20.0 from `.node-version`; images in section 3.
- **Placeholders**: `$S` is the delegate's local scratch directory.
  Local outputs below replace its real path with `$S`, Linux runner
  outputs replace the runner's workspace path with `$GITHUB_WORKSPACE`,
  and the `xcode-27` output in section 5 shows the runner's temporary
  directory as `<tmpdir>`; Windows runner paths (`D:\a\viewsesh\viewsesh`)
  are shown as logged. Nothing else in the outputs is edited.
- **Confidence labels**: **verified** (run here, log cited),
  **documented** (vendor documentation read in a browser or at the
  release tag), **inferred**, **unknown**.

## 1. Summary

| # | Finding | Confidence |
|---|---------|------------|
| 1 | `ELECTRON_RUN_AS_NODE=1 <electron> node_modules/vitest/vitest.mjs run` passes 7 of 7 tests in 4 files with exit 0 under the `forks` (default), `threads`, `vmForks` and `vmThreads` pools, on macOS arm64 (locally and on `xcode-27`), `ubuntu-24.04`, `ubuntu-26.04`, `windows-2025`, `ubuntu-24.04-arm`, `ubuntu-26.04-arm` and `windows-11-arm`: every runner of RFC-0008's platform matrix. | verified |
| 2 | Vitest's main process and every worker report Electron 45.6.2, Node 24.23.0, SQLite 3.54.1, `ELECTRON_RUN_AS_NODE=1` and no `process.type`; `process.execPath` of each worker is the Electron binary. `forks` and `vmForks` workers are child processes of the Electron process the driver started; `threads` and `vmThreads` workers are threads inside it. | verified |
| 3 | A run whose only test fails exits 1 under `forks` and `threads`, on every OS run. | verified |
| 4 | The REQ-STO-005 probe passes as a Vitest test in Electron's Node on every OS run: FTS5 with `contentless_delete=1`, contentless delete, JSONB, WAL, and `sqlite_version()` equal to `process.versions.sqlite`. (Review 4647-12: this is REQ-STO-005's `node:sqlite` part; since RFC-0001 v1.14 the requirement also names `onnxruntime-web`'s WebAssembly build running the bundled model, which this spike did not run.) | verified |
| 5 | A `.ts` test importing a `.ts` module, a `.mjs` test using `createRequire`, and a `vitest.config.ts` all load in Electron's Node (the config's main-process record is written on every run). That Vite loads the config through its native `rolldown` binding there is inferred, not traced. | verified; binding inferred |
| 6 | The npm `electron` binary is unfused: `RunAsNode`, `EnableNodeOptionsEnvironmentVariable`, `EnableNodeCliInspectArguments` and `GrantFileProtocolExtraPrivileges` read `ENABLE` on every OS run. | verified |
| 7 | On a copy with only `RunAsNode` off, Electron ignores the variable and runs `vitest.mjs` as its main process (`process.type` `browser`). On macOS and Windows the `forks` pool then fails to start ("child_process.fork() is not supported when the runAsNode fuse is disabled"), exit 1; the `threads` pool passes after a 10 s close timeout. On Linux the copy aborts on its sandbox helper before any JavaScript runs (SIGTRAP). | verified |
| 8 | Unfused runs on Linux need no display and no `xvfb-run`. | verified |
| 9 | Electron documents that `ELECTRON_RUN_AS_NODE` "Starts the process as a normal Node.js process" and is ignored when the `runAsNode` fuse is disabled; Vitest's `pool` page names no runtime other than Node and does not mention Electron. | documented |
| 10 | `xcode-27` capacity is uneven: the job's first attempt was cancelled after about 15 minutes in the queue ("The job was not acquired by Runner of type hosted even after multiple attempts"); the re-run started within a minute and passed. | verified |

## 2. Answer: pass

`vitest run` works under Electron 45.6.2's Node with
`ELECTRON_RUN_AS_NODE=1` against the unfused binary, with every pool, on
every runner of RFC-0008's platform matrix: macOS 27 arm64 (`xcode-27`,
and locally), Ubuntu 24.04 and 26.04 on x64 and arm64, Windows Server
2025 x64 and Windows 11 arm64 (findings 1 to 5). The workers are
Electron's Node, not the runner's: each records Electron's version and
`process.execPath`, and the driver checks that forked workers are
children of the Electron process it started (finding 2). Failures fail
the run (finding 3). RFC-0008's `electron` job can rely on this route,
and the `--cli` fallback is not needed for Electron 45.6.2 and Vitest
5.1.0. The route needs the unfused test build: with `RunAsNode` off, as
in release builds (REQ-SEC-014), the same command does not run Vitest
in Node mode at all (finding 7).

## 3. Method

Spike code, throwaway and never merged, on branch
`docs/7141-65-spike-runs` of `nobul-tech/viewsesh`, commit
`bbfed2279fb3fc90ce525caa3475c0c0108a6e1ccfa4dd6415f6bee5283e5a49`,
directory `spikes/vitest/`:

| File | What it does |
|------|--------------|
| `package.json`, `package-lock.json`, `.npmrc` | The spike kit's files, copied unchanged from `spikes/kit/` (`min-release-age=30`, `ignore-scripts=true`) |
| `vitest.config.ts` | Writes a record of Vitest's main process (runtime, `execPath`, pid, `process.type`) to `$SPIKE_OUT`; sets `include: ['**/*.test.{ts,mjs}']`, `api: false`, `watch: false` |
| `test/env.test.ts` | Writes a record of the worker (pid, ppid, thread ID, versions, `execPath`, `process.type`, `ELECTRON_RUN_AS_NODE`, `execArgv`); asserts Electron 45.6.2, Node 24.23.0, `ELECTRON_RUN_AS_NODE` `1`, no `process.type` and `execPath` equal to the binary started, or, in the control, no Electron |
| `test/capability.test.ts` | REQ-STO-005 through `node:sqlite`: FTS5 `record_fts` with `content=''`, `contentless_delete=1`, `detail=full`, `tokenize='unicode61 remove_diacritics 0'`; contentless read and delete; JSONB; WAL file set; `sqlite_version()` |
| `test/sign.test.ts`, `src/sign.ts` | A TypeScript test importing a `.ts` module with a type import |
| `test/plain.test.mjs` | A JavaScript test using `createRequire` |
| `failing/fail.test.ts` | One test that fails on purpose (`expect(1 + 1).toBe(3)`) |
| `run.mjs` | The driver, run under the `.node-version` Node (below) |

`node run.mjs unfused` resolves the binary with `require('electron')`,
reads its fuses with `getCurrentFuseWire`, runs a one-line probe that
prints `process.type`, then these cases, each with its own `$SPIKE_OUT`:

```sh
node node_modules/vitest/vitest.mjs run --pool forks --dir test --reporter verbose
ELECTRON_RUN_AS_NODE=1 <electron> node_modules/vitest/vitest.mjs run --pool <pool> --dir test --reporter verbose
ELECTRON_RUN_AS_NODE=1 <electron> node_modules/vitest/vitest.mjs run --pool <pool> --dir failing --reporter verbose
```

The first is the plain-Node control; the second runs for `forks`,
`threads`, `vmForks` and `vmThreads`; the third for `forks` and
`threads`. A case is `ok` when its exit code is the expected one (0 or
1), exactly one main-process record carries the pid of the process the
driver started, and every worker record is a child of that process
(`forks`, `vmForks`) or a thread in it (`threads`, `vmThreads`). The
driver exits 1 if any unfused case is not `ok`.

`node run.mjs fused` copies `node_modules/electron/dist` to
`<os.tmpdir()>/vitest-spike-out/fused-dist` (locally
`$S/out-fused/fused-dist`; `fs.cpSync`, symbolic links kept), flips only
`RunAsNode` off with `flipFuses` (on macOS with
`resetAdHocDarwinSignature: true`, as the fuses record requires), reads
the fuses back, and runs the probe and the `forks` and `threads` pass
cases against the copy. It observes and always exits 0. The installed
kit binary was never modified.

Runs:

- Local, macOS 27.0.1 arm64, 2026-12-09T18:30Z: `local-setup.sh`
  (copy of `spikes/vitest` into `$S/local`, `npm ci`, Electron installed
  with `electron_config_cache=$S/electron-cache`), then `local-run.sh
  unfused` and `local-run.sh fused`. Logs `$S/local-setup.log`,
  `$S/local-unfused-1.log`, `$S/local-fused-1.log` (not committed).
- GitHub Actions, workflow `spike-vitest` (`.github/workflows/spike-vitest.yml`
  at the same commit), run 48375076041 (URL in section 10), started
  2026-12-09T18:32:33Z, push trigger; attempt 2 (`gh run rerun
  --failed`, 2026-12-09T18:48Z) re-ran only the cancelled `xcode-27`
  job, and the run concluded `success`. Steps: checkout and
  setup-node pinned by the kit's SHAs, `npm ci`,
  `node node_modules/electron/install.js`, `node run.mjs unfused`, then
  `node run.mjs fused` (on Linux under `xvfb-run -a`). Job logs saved as
  `$S/run-48375076041/<job id>.log` (not committed).

| Runner | Image (`ImageOS`, `ImageVersion`) | OS | Job ID | Result |
|--------|-----------------------------------|----|--------|--------|
| `ubuntu-24.04` | ubuntu24, 20261129.29.1 | Ubuntu 24.04.5 LTS, kernel 7.0.0-1018-aws, x86_64 | 148557466177 | success |
| `ubuntu-26.04` | ubuntu26, 20261129.15.1 | Ubuntu 26.04.1 LTS, kernel 7.0.0-1020-azure, x86_64 | 148557466293 | success |
| `windows-2025` | win25-vs2026, 20261207.335.1 | Windows 10.0.26100, x64 | 148557466577 | success |
| `ubuntu-24.04-arm` | ubuntu24-arm64, 20261129.199.1 | Ubuntu 24.04.5 LTS, aarch64 | 148557466741 | success |
| `ubuntu-26.04-arm` | ubuntu26-arm64, 20261129.201.1 | Ubuntu 26.04.1 LTS, aarch64 | 148557465409 | success |
| `windows-11-arm` | win11-vs2026-arm64, 20261127.230.1 | Windows 10.0.26200, ARM64 | 148557466679 | success |
| `xcode-27` | macos27, 20261123.0387.2 | macOS 27.0.1, Darwin 27.0.0, arm64 | 148568795833 (attempt 2) | success |
| `xcode-27` | none | none | 148557466489 (attempt 1) | cancelled: not acquired by a runner |

Each Linux and Windows runner reported 4 CPUs and about 16 GB (`nproc`,
`MemTotal`); the macOS runner's step printed neither. The three arm64
runners and `xcode-27` extend the brief's three runners to RFC-0008's
whole platform matrix.

## 4. Results: unfused binary

Every unfused case on every runner was `ok`; each unfused `SUMMARY`
line reads `"failures":[]` (the fused runs' lines list the cases they
observed failing, section 5). Wall time per case in ms (the driver's
`ms`, process start to close), from the `RESULT` lines of each log:

| Case | macOS arm64 (local) | xcode-27 | ubuntu-24.04 | ubuntu-26.04 | windows-2025 | ubuntu-24.04-arm | ubuntu-26.04-arm | windows-11-arm |
|------|---|---|---|---|---|---|---|---|
| `node-forks-pass` (control, exit 0) | 484 | 888 | 577 | 681 | 754 | 538 | 390 | 1099 |
| `electron-forks-pass` (exit 0) | 267 | 1054 | 512 | 877 | 750 | 587 | 442 | 791 |
| `electron-threads-pass` (exit 0) | 215 | 607 | 382 | 514 | 640 | 502 | 330 | 683 |
| `electron-vmForks-pass` (exit 0) | 229 | 763 | 447 | 617 | 652 | 500 | 322 | 669 |
| `electron-vmThreads-pass` (exit 0) | 250 | 506 | 392 | 541 | 645 | 518 | 333 | 704 |
| `electron-forks-fail` (exit 1) | 241 | 487 | 344 | 469 | 535 | 424 | 291 | 566 |
| `electron-threads-fail` (exit 1) | 164 | 520 | 289 | 399 | 514 | 370 | 237 | 513 |

Each pass case printed `Test Files  4 passed (4)` and
`Tests  7 passed (7)`; each fail case printed
`AssertionError: expected 2 to be 3 // Object.is equality`,
`Test Files  1 failed (1)` and `Tests  1 failed (1)`. Timings are single
runs on a four-file suite: they show the route adds no startup cost of
note, not how a real conformance tier will perform.

Main process and worker of `electron-forks-pass` on `ubuntu-24.04` (log
of job 148557466177, line 247, the `main` and `workers` entries of its
`RESULT` line):

```json
{"kind":"main","execPath":"$GITHUB_WORKSPACE/spikes/vitest/node_modules/electron/dist/electron","pid":2399,"ppid":2328,"processType":null,"runAsNode":"1","versions":{"electron":"45.6.2","node":"24.23.0","chrome":"156.0.8078.129","sqlite":"3.54.1"},"execArgv":[],"platform":"linux-x64"}
{"kind":"worker","pool":"forks","execPath":"$GITHUB_WORKSPACE/spikes/vitest/node_modules/electron/dist/electron","pid":2424,"ppid":2399,"isMainThread":true,"threadId":0,"processType":null,"runAsNode":"1","versions":{"electron":"45.6.2","node":"24.23.0","chrome":"156.0.8078.129","sqlite":"3.54.1"},"execArgv":["--experimental-import-meta-resolve","--require","$GITHUB_WORKSPACE/spikes/vitest/node_modules/vitest/suppress-warnings.cjs","--conditions","node","--conditions","development"],"platform":"linux-x64","vitestPoolId":"2"}
```

The worker's parent, pid 2399, is the Electron process the driver
started. Vitest forks its workers with `child_process.fork`, which
uses `process.execPath` and passes the environment, so they inherit
`ELECTRON_RUN_AS_NODE` (Vitest 5.1.0 `dist/chunks/index.Di8au7q4.js`
lines 5490-5495, read in the installed kit). The `vmForks` and
`vmThreads` workers add `--experimental-vm-modules` to `execArgv`, and
Electron's Node accepts it (same file, lines 5828-5831; worker records
in every log).

Worker summary per runner (all `ok`):

| Runner | `forks` worker | `threads` worker | Worker SQLite |
|--------|----------------|------------------|---------------|
| macOS arm64 (local) | pid 25949, ppid 25944 = Vitest main | thread 2 in pid 25962 = Vitest main | 3.54.1 |
| xcode-27 | pid 1647, ppid 1642 = main | thread 2 in pid 1649 = main | 3.54.1 |
| ubuntu-24.04 | pid 2424, ppid 2399 = main | thread 2 in pid 2467 = main | 3.54.1 |
| ubuntu-26.04 | pid 3180, ppid 3155 = main | thread 3 in pid 3223 = main | 3.54.1 |
| windows-2025 | pid 7772, ppid 8756 = main | thread 2 in pid 6740 = main | 3.54.1 |
| ubuntu-24.04-arm | pid 2513, ppid 2485 = main | thread 3 in pid 2556 = main | 3.54.1 |
| ubuntu-26.04-arm | pid 2430, ppid 2402 = main | thread 2 in pid 2474 = main | 3.54.1 |
| windows-11-arm | pid 6280, ppid 7852 = main | thread 2 in pid 8712 = main | 3.54.1 |

The plain-Node control reported Node 26.3.1 with SQLite 3.53.2 locally
(Homebrew's shared library, as research 7141-32 found) and Node 26.13.1
with SQLite 3.54.1 on every runner (the official binaries).

Fuses of the npm binary, identical on every OS run (`FUSES` line;
`ubuntu-24.04` log line 204):

```json
{"RunAsNode":"ENABLE","EnableCookieEncryption":"DISABLE","EnableNodeOptionsEnvironmentVariable":"ENABLE","EnableNodeCliInspectArguments":"ENABLE","EnableEmbeddedAsarIntegrityValidation":"DISABLE","OnlyLoadAppFromAsar":"DISABLE","LoadBrowserProcessSpecificV8Snapshot":"DISABLE","GrantFileProtocolExtraPrivileges":"ENABLE","WasmTrapHandlers":"ENABLE"}
```

The probe under the unfused binary printed, on every OS run:
`PROBE {"type":null,"electron":"45.6.2","node":"24.23.0","runAsNode":"1"}`.

## 5. Results: RunAsNode off

After the flip the copy's fuse line read `"RunAsNode":"DISABLE"`, every
other fuse unchanged, on every OS run.

| Runner | Probe | `forks` pass case | `threads` pass case |
|--------|-------|-------------------|---------------------|
| macOS arm64 (local) | exit 0, `"type":"browser"` | exit 1, no tests run, 10216 ms | exit 0, 7 passed, 10279 ms |
| xcode-27 | exit 0, `"type":"browser"` | exit 1, no tests run, 11539 ms | exit 0, 7 passed, 11202 ms |
| windows-2025 | exit 0, `"type":"browser"` | exit 1, no tests run, 10495 ms | exit 0, 7 passed, 10711 ms |
| windows-11-arm | exit 0, `"type":"browser"` | exit 1, no tests run, 10485 ms | exit 0, 7 passed, 10756 ms |
| ubuntu-24.04, ubuntu-26.04, ubuntu-24.04-arm, ubuntu-26.04-arm | signal SIGTRAP, no output from the probe | signal SIGTRAP | signal SIGTRAP |

On macOS and Windows the `forks` case printed, for each test file
(`windows-2025`, job 148557466577):

```text
Error: [vitest-pool]: Failed to start forks worker for test files D:/a/viewsesh/viewsesh/spikes/vitest/test/capability.test.ts.
Caused by: Error: child_process.fork() is not supported when the runAsNode fuse is disabled; use utilityProcess.fork() instead
```

then `Test Files  no tests`, `Errors  4 errors`, and both cases ended
with `close timed out after 10000ms` and `Tests closed successfully but
something prevents 2 Vite servers from exiting`: Vitest ran inside
Electron's main process, which does not exit when its event loop
empties, until Vitest's close timeout forced the exit (inferred from
these messages). On Linux every run of the copy aborted at start
(`ubuntu-24.04`, job 148557466177):

```text
FATAL:sandbox/linux/suid/client/setuid_sandbox_host.cc:172] The SUID sandbox helper binary was found, but is not configured correctly. Rather than run without sandboxing I'm aborting now. You need to make sure that /tmp/vitest-spike-out/fused-dist/chrome-sandbox is owned by root and has mode 4755.
```

This is the expected outcome for an unpackaged copy started as an
Electron app on Linux, not a Vitest result. On `xcode-27` the copy also
printed `sandbox_extension_issue_file_to_process failed for
<tmpdir>/vitest-spike-out/fused-dist/Electron.app: 1 (Operation not
permitted)` in each run of the copy; the outcomes matched the local
run's. The `threads` pass on macOS and Windows is no route for CI: it
runs tests in the main process of a release-like binary, depends on a
timeout to exit, and fails on Linux.

## 6. Documentation read

- Electron, "Environment Variables", `ELECTRON_RUN_AS_NODE` (latest
  documentation, read in the browser 2026-12-09; the same text in
  `docs/api/environment-variables.md` at tag `v45.6.2`): "Starts the
  process as a normal Node.js process." and "If the `runAsNode` fuse is
  disabled, `ELECTRON_RUN_AS_NODE` will be ignored."
- Electron, "Electron Fuses", `runAsNode` (latest; the site offers no
  45.x version of the page): with the fuse disabled
  "child_process.fork throws", which the RunAsNode-off runs reproduce.
- Vitest, `pool` configuration (site version v5.1.2, read 2026-12-09):
  four pools, default `forks`; the page does not mention Electron, and
  RFI 8097-4-5's "documented nowhere" still holds for 5.1.

## 7. Proposed RFC text

### RFC-0008 v1.11, Design, "Toolchain", Node bullet (owner 7141-62)

Current text, from "Electron bundles" to the end of the bullet (lines
783-792 of v1.11 on `main` at a6cf8b4; the same words as lines 681-690
of v1.8, which the author read). RFC-0008 has been Accepted since v1.9
(D7141-107), so the change goes through a pull request (D7141-056):

```text
Electron bundles its own Node (24.23 in Electron 45,
  RFC-0001); the `electron` job runs the core's conformance tier and the
  capability test under it on the platform matrix, through `vitest run`
  with `ELECTRON_RUN_AS_NODE=1` against the unfused test build. Vitest
  does not document running there, so a scaffolding spike tries it first
  ([Vitest record](../docs/engineering/tool-evaluations/vitest.md), RFI
  8097-4-5). If it fails, the `electron` job instead ingests the
  conformance fixtures through the unfused app's `--cli` mode and compares
  the records and content roots with the tier's golden outputs, and runs
  RFC-0001's REQ-STO-005 capability probe through the same mode.
```

Proposed text:

```text
Electron bundles its own Node (24.23 in Electron 45,
  RFC-0001); the `electron` job runs the core's conformance tier and the
  capability test under it on the platform matrix, through `vitest run`
  with `ELECTRON_RUN_AS_NODE=1` against the unfused test build. Vitest
  does not document running there; spike 7141-65 ran Vitest 5.1.0 that
  way under Electron 45.6.2 on macOS arm64, on Ubuntu 24.04 and 26.04
  x64 and arm64, on Windows Server 2025 x64 and on Windows 11 arm64:
  every pool's workers ran in Electron's Node and a failing test failed
  the run
  ([research 7141-65](../docs/research/7141-65-vitest-electron.md);
  closes RFI 8097-4-5). The job runs the default `forks` pool, and one
  of its tests fails unless `process.versions.electron` is the pinned
  Electron release, so a run that silently used the runner's Node fails.
  A build with the RunAsNode fuse off cannot host the job: Electron then
  ignores the variable and refuses `child_process.fork`. If a later
  Electron or Vitest release breaks the route, the `electron` job instead
  ingests the conformance fixtures through the unfused app's `--cli` mode
  and compares the records and content roots with the tier's golden
  outputs, and runs RFC-0001's REQ-STO-005 capability probe through the
  same mode.
```

The scaffolding should expect `xcode-27` jobs to be cancelled now and
then for want of a runner (finding 10; `platforms.yml` run 48371701605
on `main` shows the same), and re-run them rather than read the
cancellation as a failure of this route.

### RFC-0008, REQ-BLD-009 and its test row

REQ-BLD-009 exempts "the test steps of the `electron` job (Electron's own
Node)" and names no route, so it needs no change. Its test-plan row says
"the `electron` job's test steps run under Electron" (both unchanged at
v1.11); proposed addition at the end of that clause, so the row names
how it is checked:

```text
the `electron` job's test steps run under Electron, checked by a test
that fails unless `process.versions.electron` is the pinned release
```

### Vitest record, "Open questions" and "Fit with viewsesh" (owner 7141-64)

RFI 8097-4-5 can be marked answered: "Answered by spike 7141-65
(research 7141-65): `vitest run` with `ELECTRON_RUN_AS_NODE=1` passes
under the unfused Electron 45.6.2 with all four pools on macOS, Linux
and Windows; RFC-0008 keeps the route and its fallback." Its "Fit with
viewsesh" bullet that calls the route "documented nowhere and untested"
would then say "documented nowhere; tested by spike 7141-65".

## 8. Downloads

- The spike kit's packages and Electron zips, by reference to the kit
  file of mission 7141-65 (`7141-65-spikes-kit.md`, "Versions", in its
  scratch; not committed), installed from
  `spikes/vitest/package-lock.json` (identical to `spikes/kit/`).
  Locally: `npm ci` added 59 packages, 0 vulnerabilities;
  `electron-v45.6.2-darwin-arm64.zip` SHA-256
  `6b09fcc666a880fa5431730b71c7cf4c8149b02603c025c2e827bc6f8a54f50d`,
  matching the kit's table (`$S/local-setup.log` lines 3-9).
- On the Linux and Windows runners `npm ci` added 58 packages
  (`ubuntu-24.04` log line 187), and on `xcode-27` 59, as locally (log
  line 189); `install.js` checked each zip against `checksums.json` in the
  electron 45.6.2 tarball; `xcode-27` downloaded the same darwin-arm64
  zip as the local run. The arm64 Linux and Windows runners downloaded
  `electron-v45.6.2-linux-arm64.zip` and
  `electron-v45.6.2-win32-arm64.zip` and the arm64 builds of the kit's
  native packages (`@rolldown/binding-*`, `lightningcss-*`), the same
  approved versions as the kit; their SHA-256 values were not recorded
  (section 9).
- Nothing else was downloaded.

## 9. Not run

- Coverage: `@vitest/coverage-v8` is not in the spike kit.
- An unfused build packaged by Electron Forge (the real test build):
  the spike used the npm `electron` binary, which is unfused in the same
  way (finding 6); a Forge test build that sets no fuse is inferred to
  behave the same.
- Vitest projects, `--project`, `-t` filtering and a real conformance
  tier under Electron: only the four-file synthetic suite ran.
- RunAsNode-off copy on Linux with `--no-sandbox` or a root-owned
  `chrome-sandbox`: not run; the job does not need that build.
- SHA-256 of the arm64 Electron zips and native packages that runners
  downloaded; repeated timing runs.
- Electron 46.
- `onnxruntime-web` under Electron's Node and Vitest, which REQ-STO-005
  names since RFC-0001 v1.14 (added by review 4647-12).

## 10. Sources

- <https://www.electronjs.org/docs/latest/api/environment-variables>,
  read with the chrome-devtools MCP, 2026-12-09
- <https://www.electronjs.org/docs/latest/tutorial/fuses>, read with the
  chrome-devtools MCP, 2026-12-09
- `docs/api/environment-variables.md` at Electron tag `v45.6.2`, read
  with `gh api repos/electron/electron/contents/...?ref=v45.6.2`,
  2026-12-09
- <https://vitest.dev/config/pool>, read with the chrome-devtools MCP,
  2026-12-09 (site version v5.1.2)
- <https://github.com/actions/runner-images> README (runner labels
  `ubuntu-26.04-arm`, `windows-11-arm`, `xcode-27`), read with `gh api`,
  2026-12-09
- Vitest 5.1.0 `dist/chunks/index.Di8au7q4.js` lines 5459-5608 and
  5823-5856 (pool workers), and `@electron/fuses` 2.1.3
  `dist/index.js` lines 39-47 and 156-207, in the installed kit
- Run <https://github.com/nobul-tech/viewsesh/actions/runs/48375076041>,
  jobs 148557466177, 148557466293, 148557466577, 148557466741,
  148557465409, 148557466679, 148557466489 (cancelled) and 148568795833
  (attempt 2); its annotation for 148557466489 read with
  `gh api repos/nobul-tech/viewsesh/check-runs/148557466489/annotations`
- `platforms.yml` run
  <https://github.com/nobul-tech/viewsesh/actions/runs/48371701605>,
  job `test (xcode-27)` cancelled, read with `gh run view`, 2026-12-09
- [RFC-0008](../../rfcs/0008-repository-build-release.md) v1.8,
  re-checked at v1.11 by review 4647-12, "Toolchain", "CI workflows",
  REQ-BLD-009; [RFC-0001](../../rfcs/0001-architecture.md) REQ-STO-005
  (v1.14 for review 4647-12);
  [Vitest record](../engineering/tool-evaluations/vitest.md),
  [Electron record](../engineering/tool-evaluations/electron.md),
  [@electron/fuses record](../engineering/tool-evaluations/electron-fuses.md);
  research [7141-32](7141-32-node-perm-spike.md)

## Verification

Reviewer: 4647-12-rv-vitest, delegated by 7141-65-spikes, independent
of the author: it read the spike code, the run's job logs and the
author's local logs, not the author's working notes or report. Date:
2026-12-09.

Method:

- Spike code (`spikes/vitest/`, `spike-vitest.yml`) read at commit
  bbfed22 with `git show`; its three kit files have the same blob IDs as
  `spikes/kit/`'s.
- Every job log of run 48375076041 fetched again with `gh api
  .../actions/jobs/<id>/logs` (job 148557466489 has none: HTTP 404), and
  the run's attempts, jobs and annotation read with `gh run view` and
  `gh api`; run 48371701605 read the same way. The author's local logs
  read: `local-setup.log`, `local-unfused-1.log`, `local-fused-1.log`.
- A script compared every number of sections 3 to 5 (times, pids,
  thread IDs, exit codes, signals, versions, `execArgv`, fuse lines,
  printed counts and errors) with the logs' `RESULT`, `FUSES`, `PROBE`
  and `SUMMARY` lines; it found no difference. The `$GITHUB_WORKSPACE`
  substitution in Linux paths is the note's own convention.
- The cited lines of Vitest 5.1.0 and `@electron/fuses` 2.1.3 read in
  the installed kit; research 7141-32 for Homebrew's SQLite 3.53.2.
- Section 6's three pages read with the chrome-devtools MCP, and the
  tag-v45.6.2 file and the runner-images README with `gh api`, on
  2026-12-09.
- Section 7's quotations compared with RFC-0008 v1.8 (83f2e02) and v1.11
  on `main` (a6cf8b4), and with the Vitest record on `main`.

Counts: 52 claims; 47 confirmed, 3 refuted, 2 unverifiable.

Refuted, corrected in v1.1:

- Section 3: run 48375076041 started at 2026-12-09T18:32:33Z (attempt
  1's `run_started_at`), not 18:32:34Z, when its first jobs started.
- Section 4: "each `SUMMARY` line reads `"failures":[]`" holds for the
  unfused runs only; each fused run's line lists `fused-forks-pass`, and
  on Linux `fused-threads-pass` too.
- Section 8: `npm ci` added 58 packages on the Linux and Windows
  runners, but 59 on `xcode-27` (log line 189), as locally.

Unverifiable:

- Section 8: that `install.js` checked each zip against
  `checksums.json`, that `xcode-27` fetched the local run's zip, and
  that the arm64 runners fetched the arm64 zips and native packages. No
  job log prints what `install.js` or `npm ci` fetched; the workers'
  `platform` records (`darwin-arm64`, `linux-arm64`, `win32-arm64`) and
  the spike kit's account of `install.js` agree with the claim.
- Section 8: "Nothing else was downloaded". The logs show no other
  download by the spike's steps, but no record states the absence.

Changed on `main` since the author wrote, not errors: RFC-0001 v1.14
adds `onnxruntime-web`'s WebAssembly build to REQ-STO-005 (finding 4,
section 9); RFC-0008 is at v1.11 and Accepted, and its "Toolchain"
passage and REQ-BLD-009 test row read word for word as at v1.8
(section 7).
