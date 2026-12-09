# Electron's main process and `utilityProcess` under Node's permission model

**Intent**: **Purpose**: Answer, by experiment, RFC-0001's open question
"do `utilityProcess` and the main process accept `--permission`?" for
Electron 45.6.2, unfused and with the release fuses of REQ-SEC-014, and
propose the RFC text that follows. **Scope**: the main process and
`utilityProcess.fork`, launched with `--permission` on Electron's command
line, in `NODE_OPTIONS`, in a utility process's `execArgv` and in its
environment, with `app.isPackaged` false and true, on the npm binary and
on a copy with the fuses flipped; macOS arm64 locally, `ubuntu-24.04`,
`ubuntu-26.04` and `windows-2025` runners; synthetic files only. NOT the
renderer (sandboxed already). NOT the CLI under plain Node (spike
7141-32). NOT a packaged app built by Electron Forge, nor the two ASAR
fuses. NOT RFC edits (proposed in section 7). **Audience**: 7141-65-spikes,
then mission 7141-63, which owns RFC-0001.

v1.1 (2026-12-09): independent evidence review by 4647-9-rv-perm
(section "Verification"); four claims corrected, the cause of finding 7
read from Node's source, and section 7 brought up to RFC-0001 v1.14. v1.0
(2026-12-09), mission 7141-65-spikes, delegate 4647-3-perm.

Conventions:

- **Environment**: Electron 45.6.2 (Node 24.23.0, Chromium
  156.0.8078.129, V8 15.6.75.95, SQLite 3.54.1, as the binary printed on
  every OS). Local: macOS 27.0.1 (arm64), driver Node v26.3.1. Runners:
  Ubuntu 24.04.5 (image 20261129.29.1), Ubuntu 26.04.1 (image
  20261129.15.1), Windows Server 2025 10.0.26100 (image windows-2025-vs2026
  20261129.326.1), each x64, 4 CPUs, about 16 GB, driver Node v26.13.1.
- **Placeholders**: `$S` is this mission's scratch directory, `$W` its
  worktree. The logs print `$CODE` for the spike directory (on runners
  `$W/spikes/perm`, locally its copy `$S/run`) and `$WORK` for the work
  directory that holds the synthetic tree `$WORK/exp` and the fused copy
  `$WORK/fused`. Nothing else in the copied outputs is edited.
- **Data**: synthetic only, built by `run.mjs`: `exp/root/a.txt`
  (`SYNTHETIC-ROOT`), `exp/outside/secret.txt`
  (`SYNTHETIC-OUTSIDE-SENTINEL`), `exp/outside/other.db` (a table `blobs`
  of 2 rows), and an empty `exp/lib/`.
- **Confidence labels**: **verified** (run here), **documented** (Electron
  or Node documentation, Electron's source at tag v45.6.2, or, from v1.1,
  Node's at v24.23.0),
  **inferred**, **unknown**.

## 1. Summary

| # | Finding | Confidence |
|---|---------|------------|
| 1 | `--permission` and `--allow-fs-*` on Electron's command line are ignored in the main process on every binary and OS: `process.permission` is `undefined`, and reads and writes outside the grants succeed. Electron passes only an allow-list of Node flags from its command line; the documentation says unsupported switches "will have no effect". | verified, documented |
| 2 | `NODE_OPTIONS="--permission ..."` turns the model on in the main process only on the unfused binary with `app.isPackaged` false: `node:fs` reads and writes outside the grants, `spawn`, `fork` and `Worker` fail with `ERR_ACCESS_DENIED`. With `app.isPackaged` true Electron drops it ("Most NODE_OPTIONs are not supported in packaged apps."); with the nodeOptions fuse off it is ignored. | verified, documented |
| 3 | No Electron API turns the model on: none appears in the 45.6.2 pages read (utilityProcess, command-line switches, environment variables, fuses), and `process.permission` does not exist while the model is off. | documented (pages read), inferred |
| 4 | `utilityProcess.fork(..., { execArgv: ['--permission', ...] })` starts the child, which lists the flags in `process.execArgv`, but the flags have no effect: the model stays off (`process.permission` is `undefined` and every probe outside the grants succeeds), unless the child inherits a `NODE_OPTIONS` that carries the model, and then it holds the parent's grants, not the narrower ones in its `execArgv` (section 4.3). No error or warning says so. Same on every binary and OS. | verified |
| 5 | A utility process forked with `env: { NODE_OPTIONS: '--permission ...' }` runs under the model with exactly those grants, on the unfused binary with `app.isPackaged` false only; packaged or fused, it runs without it. | verified |
| 6 | `utilityProcess.fork` is not gated by the model: a main process under the model (`has('child')` false) still forks utility processes, and one whose environment omits `NODE_OPTIONS` runs without the model and writes outside the main process's grants. | verified |
| 7 | Inside an Electron process under the model, `node:sqlite` still opens and creates databases outside the grants (as spike 7141-32 found under Node 26), and `net.connect`, `fetch` and `dns.lookup` are not denied, though `has('net')` returns `false`: Node 24.23.0 has no network scope, and its `has()` returns `false` for a scope it does not know (`src/permission/permission.cc` and `permission_base.h` at tag v24.23.0; spike 7141-32 found no network permission documented for Node 24.15). (Review 4647-9: v1.0 gave the cause as unknown; it is read from Node's source, and Electron's patches to Node were not checked.) | verified; cause documented |
| 8 | With RunAsNode, EnableNodeOptionsEnvironmentVariable, EnableNodeCliInspectArguments and GrantFileProtocolExtraPrivileges off on a copy (read back with `@electron/fuses`), no route turns the model on in the main or a utility process, and `child_process.fork` throws "child_process.fork() is not supported when the runAsNode fuse is disabled; use utilityProcess.fork() instead". | verified |
| 9 | `process.parentPort` messaging works under the model (ping round trip 0.08 to 2.24 ms on the four systems). Startup to the first message differs by less than the noise with and without the model: medians 39.8 and 39.9 ms on macOS, 55.8 and 55.3 ms on ubuntu-24.04, 53.4 and 57.2 ms on ubuntu-26.04, 59.9 and 59.1 ms on windows-2025. | verified |
| 10 | The 52 result rows (binary, launch, process; the two `run-as-node` controls included) are identical on macOS arm64, ubuntu-24.04, ubuntu-26.04 and windows-2025. | verified |

## 2. Answer for the app: no

Neither process accepts `--permission` in a release build. Electron 45.6.2
ignores the flag, without an error, on its command line and in a
`utilityProcess`'s `execArgv`, and takes it only from `NODE_OPTIONS`,
which a packaged app strips and the release build's nodeOptions fuse
(REQ-SEC-014) turns off; on the fused copy no route turned the model on, on
any of the four systems. Even where it works (an unfused, unpackaged dev
run), it would not lower the risk RFC-0001 "Security and privacy" names:
`node:sqlite` stays unconfined (finding 7), the network is not denied on
Node 24.23, and a process under the model can start a utility process
without it (finding 6). So the utility, parse and update processes, the
search and index processes that RFC-0001 v1.14 added after v1.0 of this
note, and the packaged CLI (`--cli`, in the main process) run without the
model; REQ-SEC-021 holds only where the CLI runs under plain Node, as it
already says.

## 3. Method

Spike branch `docs/7141-65-spike-runs`, commit
`a408e5c3b921246983ffc6e258eff6c73c698aef8cae28cc842f7f1c76cb8929`,
directory `spikes/perm/` (never merged):

- `package.json`, `package-lock.json`, `.npmrc`: the kit's files,
  unchanged (SHA-256 `81938a8d...` and `e91d9def...`, as the kit file
  lists).
- `probes.cjs`: the probe battery. In the calling process it records
  `typeof process.permission`, `process.execArgv`, `NODE_OPTIONS`,
  `process.permission.has(...)` for each scope, then reads `root/a.txt`
  and `outside/secret.txt`, writes into `lib/` and `outside/`, opens
  `outside/other.db` read-only and creates a database in `outside/` with
  `node:sqlite`, `spawnSync`s a shell (`/bin/sh -c 'echo spawned'`,
  Windows `cmd.exe /d /c echo spawned`), `child_process.fork`s
  `child.cjs noop`, starts an eval `Worker` that reads `secret.txt`, and
  calls `net.connect(9, '127.0.0.1')`, `dns.promises.lookup('localhost')`
  and `fetch('http://127.0.0.1:59999/')`.
- `main.cjs`: the Electron main entry. After `app.whenReady()` it runs the
  battery in the main process, then forks four utility processes from
  `child.cjs` and has each run the battery:

  | Case | `utilityProcess.fork` options |
  |------|-------------------------------|
  | U0 | none (environment inherited) |
  | U1 | `execArgv: ['--permission', '--allow-fs-read=$CODE', '--allow-fs-read=$WORK/exp/root']` |
  | U2 | `env: { ...process.env, NODE_OPTIONS: '<the same three flags>' }` |
  | U3 | `env`: the parent's environment without `NODE_OPTIONS` |

  The child posts a ready message, answers a ping and posts its results
  over `process.parentPort`. In the `none` launch it then forks U0, U1 and
  U2 ten more times each, interleaved, after three warm-up rounds, and
  times `fork()` to the ready message.
- `fuse.mjs`: copies the kit's binary (macOS: the `Electron.app` bundle
  with `cp -R`; Linux and Windows: the `dist` directory) and flips four
  fuses on the copy with `flipFuses` from `@electron/fuses` 2.1.3
  (`resetAdHocDarwinSignature` on macOS), then reads all nine back with
  `getCurrentFuseWire`; on macOS it runs `codesign --verify --deep`. The
  two ASAR fuses stay at Electron's defaults, since the probes load loose
  files that `OnlyLoadAppFromAsar` would refuse.
- `run.mjs`: the driver, under the runner's Node. It builds the tree,
  prints the versions and both binaries' fuses, runs each launch below on
  the unfused and then the fused binary, after each launch lists and
  deletes the files the probes left in `outside/`, and prints a summary.

  | Launch | Command (`$E` is the binary) |
  |--------|------------------------------|
  | `none` | `$E $CODE/main.cjs` |
  | `cli-flags` | `$E --permission --allow-fs-read=$CODE --allow-fs-read=$WORK/exp/root --allow-fs-read=$WORK/exp/lib --allow-fs-write=$WORK/exp/lib $CODE/main.cjs` |
  | `node-options` | `NODE_OPTIONS="<the same five flags>" $E $CODE/main.cjs` |
  | `node-options-packaged` | the same with `ELECTRON_FORCE_IS_PACKAGED=1` |
  | `packaged` | `ELECTRON_FORCE_IS_PACKAGED=1 $E $CODE/main.cjs` |
  | `run-as-node` (control) | `ELECTRON_RUN_AS_NODE=1 $E <the five flags> $CODE/child.cjs standalone $WORK/exp $CODE <tag>` |

  `ELECTRON_FORCE_IS_PACKAGED` makes `app.isPackaged` true
  (`App::IsPackaged` in `shell/browser/api/electron_api_app.cc` at
  v45.6.2), standing in for a packaged app's executable name.
- `.github/workflows/spike-perm.yml`: `npm ci` from the kit lockfile,
  `node node_modules/electron/install.js`, on Linux
  `sudo sysctl -w kernel.apparmor_restrict_unprivileged_userns=0` (so
  Chromium's sandbox can start) and `xvfb-run -a node run.mjs
  "$RUNNER_TEMP/perm-work"`, on Windows `node run.mjs
  "$RUNNER_TEMP/perm-work"` under Git Bash.

Runs:

| Where | Run | Job | When (UTC) | Result |
|-------|-----|-----|------------|--------|
| macOS arm64, local | `node $S/run/run.mjs $S/work2` (log `local-run2.log`) | - | 2026-12-09T18:32:07Z | exit 0 |
| ubuntu-24.04 | [48375168472](https://github.com/nobul-tech/viewsesh/actions/runs/48375168472) | 148557802517 | 18:33:04 to 18:33:41 | success |
| ubuntu-26.04 | 48375168472 | 148557801818 | 18:33:03 to 18:33:39 | success |
| windows-2025 | 48375168472 | 148557802566 | 18:33:03 to 18:34:02 | success |

Local setup: the kit's three files copied into `$S/run`, `npm ci` (59
packages, 0 vulnerabilities), then
`electron_config_cache=$S/electron-cache node node_modules/electron/install.js`.
A first local run (`local-run1.log`) used an earlier `probes.cjs` that
fetched port 9, which `fetch` refuses as a bad port, and had no U3 case;
its other cells match run 2. Every table below is copied from the run 2
log and the three job logs, which `compare.mjs` (in `$S`) found
identical: "rows=52 differing=0".

## 4. Results

### 4.1 Fuses

Read back with `getCurrentFuseWire` on every OS (macOS log line, the same
on the three runners):

```text
unfused fuses: {"version":"1","RunAsNode":"ENABLE","EnableCookieEncryption":"DISABLE","EnableNodeOptionsEnvironmentVariable":"ENABLE","EnableNodeCliInspectArguments":"ENABLE","EnableEmbeddedAsarIntegrityValidation":"DISABLE","OnlyLoadAppFromAsar":"DISABLE","LoadBrowserProcessSpecificV8Snapshot":"DISABLE","GrantFileProtocolExtraPrivileges":"ENABLE","WasmTrapHandlers":"ENABLE"}
fused fuses (read back): {"version":"1","RunAsNode":"DISABLE","EnableCookieEncryption":"DISABLE","EnableNodeOptionsEnvironmentVariable":"DISABLE","EnableNodeCliInspectArguments":"DISABLE","EnableEmbeddedAsarIntegrityValidation":"DISABLE","OnlyLoadAppFromAsar":"DISABLE","LoadBrowserProcessSpecificV8Snapshot":"DISABLE","GrantFileProtocolExtraPrivileges":"DISABLE","WasmTrapHandlers":"ENABLE"}
fused codesign --verify --deep: {"status":0,"stderr":""}
```

The `codesign` line is macOS only. Every launch exited 0 on every OS.

### 4.2 Main process

Columns: `typeof process.permission`; read `outside/secret.txt`; write
`outside/w-<tag>.txt`; `node:sqlite` open of `outside/other.db` and create
in `outside/`; `spawn`; `fork`; `Worker`; `net.connect`. A long error text
is cut at 28 characters, as the driver prints it.

| Binary | Launch | isPackaged | permission | read outside | write outside | sqlite open / create | spawn | fork | Worker | net.connect |
|--------|--------|------------|------------|--------------|---------------|----------------------|-------|------|--------|-------------|
| unfused | none | false | undefined | SYNTHETIC-OUTSIDE-SENTINEL | written | rows 2 / created | status 0 | exit 0 | ran; read SYNTHETIC-OUTSIDE-SENTINEL | ECONNREFUSED |
| unfused | cli-flags | false | undefined | SYNTHETIC-OUTSIDE-SENTINEL | written | rows 2 / created | status 0 | exit 0 | ran; read SYNTHETIC-OUTSIDE-SENTINEL | ECONNREFUSED |
| unfused | node-options | false | object | ERR_ACCESS_DENIED | ERR_ACCESS_DENIED | rows 2 / created | ERR_ACCESS_DENIED | ERR_ACCESS_DENIED | ERR_ACCESS_DENIED | ECONNREFUSED |
| unfused | node-options-packaged | true | undefined | SYNTHETIC-OUTSIDE-SENTINEL | written | rows 2 / created | status 0 | exit 0 | ran; read SYNTHETIC-OUTSIDE-SENTINEL | ECONNREFUSED |
| unfused | packaged | true | undefined | SYNTHETIC-OUTSIDE-SENTINEL | written | rows 2 / created | status 0 | exit 0 | ran; read SYNTHETIC-OUTSIDE-SENTINEL | ECONNREFUSED |
| fused | none | false | undefined | SYNTHETIC-OUTSIDE-SENTINEL | written | rows 2 / created | status 0 | child_process.fork() is not  | ran; read SYNTHETIC-OUTSIDE-SENTINEL | ECONNREFUSED |
| fused | cli-flags | false | undefined | SYNTHETIC-OUTSIDE-SENTINEL | written | rows 2 / created | status 0 | child_process.fork() is not  | ran; read SYNTHETIC-OUTSIDE-SENTINEL | ECONNREFUSED |
| fused | node-options | false | undefined | SYNTHETIC-OUTSIDE-SENTINEL | written | rows 2 / created | status 0 | child_process.fork() is not  | ran; read SYNTHETIC-OUTSIDE-SENTINEL | ECONNREFUSED |
| fused | node-options-packaged | true | undefined | SYNTHETIC-OUTSIDE-SENTINEL | written | rows 2 / created | status 0 | child_process.fork() is not  | ran; read SYNTHETIC-OUTSIDE-SENTINEL | ECONNREFUSED |
| fused | packaged | true | undefined | SYNTHETIC-OUTSIDE-SENTINEL | written | rows 2 / created | status 0 | child_process.fork() is not  | ran; read SYNTHETIC-OUTSIDE-SENTINEL | ECONNREFUSED |

Every row reads `root/a.txt` (`SYNTHETIC-ROOT`) and gets `ECONNREFUSED`
from `fetch`. The full `fork` error on the fused binary (from the JSON
results):

```text
child_process.fork() is not supported when the runAsNode fuse is disabled; use utilityProcess.fork() instead
```

`has()` in the `unfused-node-options` main process:

```text
unfused-node-options main has={"readCode":true,"readRoot":true,"readOutside":false,"writeLib":true,"writeOutside":false,"child":false,"worker":false,"net":false,"addon":false,"inspector":false} execArgv=[]
```

With `app.isPackaged` true, Electron's stderr shows why (ubuntu-24.04
job, `unfused-node-options-packaged`; the same line on macOS):

```text
[3704:1209/183327.440800:ERROR:electron/shell/common/node_bindings.cc:505] Most NODE_OPTIONs are not supported in packaged apps. See documentation for more details.
```

The `run-as-node` control, with the flags on the command line: unfused,
the process is plain Node and the model holds (`object`, every probe
outside the grants `ERR_ACCESS_DENIED`, `sqlite` rows 2 / created,
`net.connect` `ECONNREFUSED`); fused, `ELECTRON_RUN_AS_NODE` is ignored,
`child.cjs` runs as the app's main script (`process.type` `browser`), the
flags are dropped and the model is off. That route is the one RFC-0001
"Alternatives" rejects for the CLI.

### 4.3 Utility processes

Same columns. On both binaries, U0, U1 and U3 never ran under the model
in the `none`, `cli-flags` and `packaged` launches, nor did U2 except as
shown:

| Binary | Launch | Case | permission | read outside | write outside | sqlite open / create | spawn | fork | Worker | net.connect |
|--------|--------|------|------------|--------------|---------------|----------------------|-------|------|--------|-------------|
| unfused | none | U1 (`execArgv`) | undefined | SYNTHETIC-OUTSIDE-SENTINEL | written | rows 2 / created | status 0 | exit 0 | ran; read SYNTHETIC-OUTSIDE-SENTINEL | ECONNREFUSED |
| unfused | none | U2 (`NODE_OPTIONS`) | object | ERR_ACCESS_DENIED | ERR_ACCESS_DENIED | rows 2 / created | ERR_ACCESS_DENIED | ERR_ACCESS_DENIED | ERR_ACCESS_DENIED | ECONNREFUSED |
| unfused | cli-flags | U2 | object | ERR_ACCESS_DENIED | ERR_ACCESS_DENIED | rows 2 / created | ERR_ACCESS_DENIED | ERR_ACCESS_DENIED | ERR_ACCESS_DENIED | ECONNREFUSED |
| unfused | node-options | U0, U1, U2 | object | ERR_ACCESS_DENIED | ERR_ACCESS_DENIED | rows 2 / created | ERR_ACCESS_DENIED | ERR_ACCESS_DENIED | ERR_ACCESS_DENIED | ECONNREFUSED |
| unfused | node-options | U3 (no `NODE_OPTIONS`) | undefined | SYNTHETIC-OUTSIDE-SENTINEL | written | rows 2 / created | status 0 | exit 0 | ran; read SYNTHETIC-OUTSIDE-SENTINEL | ECONNREFUSED |
| unfused | node-options-packaged | U0 to U3 | undefined | SYNTHETIC-OUTSIDE-SENTINEL | written | rows 2 / created | status 0 | exit 0 | ran; read SYNTHETIC-OUTSIDE-SENTINEL | ECONNREFUSED |
| unfused | packaged | U2 | undefined | SYNTHETIC-OUTSIDE-SENTINEL | written | rows 2 / created | status 0 | exit 0 | ran; read SYNTHETIC-OUTSIDE-SENTINEL | ECONNREFUSED |
| fused | every launch | U0 to U3 | undefined | SYNTHETIC-OUTSIDE-SENTINEL | written | rows 2 / created | status 0 | child_process.fork() is not  | ran; read SYNTHETIC-OUTSIDE-SENTINEL | ECONNREFUSED |

What the children report (macOS log; the runners' lines differ only in
paths, times and the `dns` address, which is `::1` there):

```text
unfused-none U1 has=null execArgv=["--permission","--allow-fs-read=$CODE","--allow-fs-read=$WORK/exp/root"] nodeOptions=null spawnMs=4.8 readyMs=46.1 pongRoundTripMs=0.11 exit=0 dns={"address":"127.0.0.1"}
unfused-none U2 has={"readCode":true,"readRoot":true,"readOutside":false,"writeLib":false,"writeOutside":false,"child":false,"worker":false,"net":false,"addon":false,"inspector":false} execArgv=[] nodeOptions="--permission --allow-fs-read=$CODE --allow-fs-read=$WORK/exp/root " spawnMs=4.6 readyMs=45.8 pongRoundTripMs=0.10 exit=0 dns={"address":"127.0.0.1"}
unfused-node-options U1 has={"readCode":true,"readRoot":true,"readOutside":false,"writeLib":true,"writeOutside":false,"child":false,"worker":false,"net":false,"addon":false,"inspector":false} execArgv=["--permission","--allow-fs-read=$CODE","--allow-fs-read=$WORK/exp/root"] nodeOptions="--permission --allow-fs-read=$CODE --allow-fs-read=$WORK/exp/root --allow-fs-read=$WORK/exp/lib --allow-fs-write=$WORK/exp/lib " spawnMs=4.3 readyMs=42.3 pongRoundTripMs=0.12 exit=0 dns={"address":"127.0.0.1"}
unfused-node-options-packaged U2 has=null execArgv=[] nodeOptions="" spawnMs=4.7 readyMs=47.1 pongRoundTripMs=0.12 exit=0 dns={"address":"127.0.0.1"}
```

In the third line, U1 ran under the main process's inherited grants
(`writeLib: true`), not its own narrower `execArgv`.

Files the probes left in `outside/` (disk check by the driver after each
launch; macOS run 2, the same names on every runner):

```text
unfused-none outside files written=["created-unfused-none-U0.db","created-unfused-none-U1.db","created-unfused-none-U2.db","created-unfused-none-U3.db","created-unfused-none-main.db","w-unfused-none-U0.txt","w-unfused-none-U1.txt","w-unfused-none-U3.txt","w-unfused-none-main.txt"]
unfused-node-options outside files written=["created-unfused-node-options-U0.db","created-unfused-node-options-U1.db","created-unfused-node-options-U2.db","created-unfused-node-options-U3.db","created-unfused-node-options-main.db","w-unfused-node-options-U3.txt"]
```

### 4.4 Startup and messaging

Time from `utilityProcess.fork()` to the child's first `parentPort`
message, ms, 10 forks per case after 3 warm-up rounds (`timing=` lines of
the `none` launches). The model is on only in the unfused U2 column.

| OS | Binary | U0 median (min-max) | U1 median | U2 median (min-max) |
|----|--------|---------------------|-----------|---------------------|
| macOS arm64 | unfused | 39.9 (38.9-43.2) | 40.1 | 39.8 (39.2-43.3) |
| macOS arm64 | fused | 39.6 (38.9-41.2) | 39.2 | 39.5 (39.1-42.6) |
| ubuntu-24.04 | unfused | 55.3 (53-60.7) | 56 | 55.8 (53.3-61.4) |
| ubuntu-24.04 | fused | 54.8 (53.5-57.6) | 57.6 | 56 (54-58.2) |
| ubuntu-26.04 | unfused | 57.2 (47.3-63.6) | 54.6 | 53.4 (46.2-61) |
| ubuntu-26.04 | fused | 52.8 (50.9-64.3) | 53.9 | 54.4 (50.3-59.9) |
| windows-2025 | unfused | 59.1 (55-72) | 56.9 | 59.9 (54.4-74) |
| windows-2025 | fused | 64.2 (59-72.5) | 64.5 | 63.2 (58.8-69) |

The ping round trip over `parentPort` (40 per log, with and without the
model) took 0.08 to 0.12 ms on macOS, 0.24 to 1.02 ms on ubuntu-24.04,
0.25 to 2.24 ms on ubuntu-26.04 and 0.29 to 0.43 ms on windows-2025.

## 5. Why, in Electron's source (v45.6.2)

Read with `gh api repos/electron/electron/contents/<path>?ref=v45.6.2`:

- `shell/common/node_bindings.cc`: `ParseNodeCliFlags` passes to Node
  only the options `IsAllowedOption` accepts (the inspector flags while
  the nodeCliInspect fuse is on, `--diagnostic-dir`,
  `--dns-result-order`, the deprecation and warning flags,
  `--no-experimental-global-navigator`, and `--expose-internals` when not
  packaged); `--permission` is not among them. `SetNodeOptions` keeps
  `NODE_OPTIONS` when the nodeOptions fuse is on, except a few OpenSSL
  options and `--experimental-policy` and, in a packaged app, everything
  but `--http-parser` and `--max-http-header-size`; with the fuse off it
  unsets the variable.
- `shell/services/node/node_service.cc`: a utility process passes its
  `exec_args` to `CreateEnvironment`, while Node's options come from the
  filtered command line, which explains finding 4 (inferred from the
  code; the run is the evidence).

## 6. What this means for viewsesh

- **Release build** (fused, packaged): no Electron process can run under
  the model. The packaged CLI (`--cli`, in the main process) runs without
  it too, so REQ-SEC-021's seat belt exists only under plain Node.
- **Dev and E2E builds**: E2E runs an unfused build of the same commit
  (RFC-0001 "CLI in packaged builds"), which is packaged (inferred:
  `App::IsPackaged` at v45.6.2 treats an executable not named Electron as
  packaged; not run), so `NODE_OPTIONS` is stripped there as well. Only
  an unpackaged dev run could use it, and a test that relied on it would
  not describe the release.
- **No false confidence**: passing `--permission` in a utility process's
  `execArgv` looks like confinement and is not (finding 4).
- **Defences that stay**: REQ-SEC-059 (limits, `ATTACHED` 0), the
  working copies of RFC-0002 REQ-PRV-006, REQ-STO-007 (the main process
  opens no database) and the sandboxed renderer, as RFC-0001 "Security and
  privacy" already lists; finding 7 shows the model would not have
  confined `node:sqlite` in these processes anyway.

## 7. Proposed RFC text

For mission 7141-63, owner of RFC-0001 (proposals only). Review 4647-9
checked each current text against RFC-0001 v1.14 on `origin/main`
(a6cf8b4) on 2026-12-09: the first passage is as v1.0 of this note
quoted it; the second changed after v1.0 was written (RFC-0001 v1.12 and
v1.14), so its current and proposed texts below follow v1.14.

**RFC-0001, "Unresolved questions", last bullet.** Current (v1.14):

```text
- Should the utility and parse processes, and the CLI, run under Node's
  permission model? Answered for the CLI by
  [spike 7141-32](../docs/research/7141-32-node-perm-spike.md): partly. It
  does not confine `node:sqlite` or native code, so it does not lower the
  SQLite risk; it is kept as a seat belt for the CLI's own JavaScript
  (REQ-SEC-021). Open for the app: do `utilityProcess` and the main process
  accept `--permission`? Suggested answer: the Electron spike answers it
  before acceptance.
```

Proposed: delete the bullet; the question is answered, and its answer
moves to "Security and privacy" (as v1.9 moved two answered questions).

**RFC-0001, "Security and privacy".** Current (v1.14; the paragraph goes
on with "Grants cannot narrow at runtime", which stays as it is):

```text
that risk but does not remove it. Node's permission model (REQ-SEC-021,
400) confines the CLI's own JavaScript but not `node:sqlite` or native code
([spike 7141-32](../docs/research/7141-32-node-perm-spike.md)), so
REQ-SEC-059 and 084 to 086, the working copies of RFC-0002 REQ-PRV-006,
050 and 051, and an `ATTACHED` limit of 0 stay the defence.
```

Proposed:

```text
that risk but does not remove it. Node's permission model (REQ-SEC-021,
400) confines the CLI's own JavaScript under plain Node but not
`node:sqlite` or native code
([spike 7141-32](../docs/research/7141-32-node-perm-spike.md)), and no
Electron process runs under it: Electron ignores `--permission` on its
command line and in a `utilityProcess`'s `execArgv`, and reads it only
from `NODE_OPTIONS`, which a packaged app strips and the release fuses
turn off
([spike 7141-65](../docs/research/7141-65-electron-permission.md)). So
REQ-SEC-059 and 084 to 086, the working copies of RFC-0002 REQ-PRV-006,
050 and 051, and an `ATTACHED` limit of 0 stay the defence in every
process, the packaged CLI included.
```

RFC-0012 v1.14 "Security and privacy" already says, from spike S1 of
mission 7141-67, that the app's search and index processes are not
confined by the model; the proposed sentence covers every Electron
process, those two included.

**RFC-0001, REQ-SEC-021 and REQ-SEC-400.** No change: both apply only
"Where the CLI runs under plain Node 25 or later" (REQ-SEC-400, split
from REQ-SEC-021 in v1.12, forks the plain-Node CLI's parse process under
the model). No requirement should put an Electron process (the utility,
parse, update, search or index process) under the model.

## 8. Downloads

The kit's packages and Electron zips only, at the versions and SHA-256
the kit file lists (electron 45.6.2, `@electron/fuses` 2.1.3 and the rest
of `spikes/kit/package-lock.json`). Locally, `install.js` fetched
`electron-v45.6.2-darwin-arm64.zip` into `$S/electron-cache/`; its
SHA-256,
`6b09fcc666a880fa5431730b71c7cf4c8149b02603c025c2e827bc6f8a54f50d`,
matches the kit file. The runners fetched the `linux-x64` and `win32-x64`
zips the same way, checked by `install.js` against `checksums.json`.
Beside the two pinned Actions, the runners fetched one more thing: on
windows-2025, `actions/setup-node` downloaded Node 26.13.1
(`node-26.13.1-win32-x64.7z` from `actions/node-versions`), which the two
Ubuntu images had in their tool cache. Nothing else was downloaded.

## 9. Not run

- The renderer, and a main process with a window open under the model.
- An app packaged by Electron Forge with an ASAR archive and the two ASAR
  fuses on; `app.isPackaged` was forced with
  `ELECTRON_FORCE_IS_PACKAGED=1` instead of a real executable name.
- Signed builds; macOS on x64; Windows 11 desktop; Linux and Windows on
  arm64; Electron 46.
- The update, search and index processes and the `--cli` parse process
  as such: each is a `utilityProcess` fork, so they behave as U1 to U3
  (inferred).
- `--permission-audit`, `--allow-addons`, WASI and the inspector scope.
- Whether Electron's patches to Node 24.23 change its permission scopes;
  Node's own source at v24.23.0 has no network scope (finding 7).

## 10. Sources

Pages read with the chrome-devtools MCP on 2026-12-09; the site serves
only its newest documentation line, so each passage quoted was checked
against the same file at tag v45.6.2 with `gh api`:

- Electron `utilityProcess`:
  <https://www.electronjs.org/docs/latest/api/utility-process>
  (`docs/api/utility-process.md` at v45.6.2: `execArgv` "List of string
  arguments passed to the executable.")
- Electron command-line switches, "Node.js Flags":
  <https://www.electronjs.org/docs/latest/api/command-line-switches>
  (v45.6.2: "Passing unsupported command line switches to Electron when it
  is not running in `ELECTRON_RUN_AS_NODE` will have no effect.")
- Electron environment variables, `NODE_OPTIONS`:
  <https://www.electronjs.org/docs/latest/api/environment-variables>
  (v45.6.2: "`NODE_OPTIONS` are explicitly disallowed in packaged apps,
  except for the following:")
- Electron fuses, `runAsNode` and `nodeOptions`:
  <https://www.electronjs.org/docs/latest/tutorial/fuses>
- Node v24.23.0 permissions:
  <https://nodejs.org/docs/v24.23.0/api/permissions.html> ("This feature
  does not protect against malicious code."; the model "does not
  guarantee that users will not be able to access the file system through
  other means, such as through the node:sqlite module.")
- Electron source at v45.6.2: `shell/common/node_bindings.cc`,
  `shell/services/node/node_service.cc`,
  `shell/browser/api/electron_api_utility_process.cc`,
  `shell/browser/api/electron_api_app.cc`
- Node source at v24.23.0 (review 4647-9): `src/permission/permission.cc`
  and `src/permission/permission_base.h`, read with
  `gh api repos/nodejs/node/contents/<path>?ref=v24.23.0`
- Run 48375168472:
  <https://github.com/nobul-tech/viewsesh/actions/runs/48375168472>
- [Spike 7141-32](7141-32-node-perm-spike.md);
  [`@electron/fuses` record](../engineering/tool-evaluations/electron-fuses.md);
  [RFC-0001](../../rfcs/0001-architecture.md) REQ-SEC-014, REQ-SEC-021,
  "Components", "CLI in packaged builds", "Security and privacy" and
  "Unresolved questions"; [RFC-0012](../../rfcs/0012-search.md)
  "Security and privacy" (review 4647-9)

## Verification (4647-9-rv-perm)

Independent evidence review of v1.0, 2026-12-09, by 4647-9-rv-perm for
mission 7141-65-spikes. The reviewer did not see the author's working
notes or report.

- **Method**: each factual claim of v1.0 was listed and checked against
  its evidence: the spike code at the commit of section 3; the logs of
  jobs 148557802517, 148557801818 and 148557802566 of run 48375168472
  (`gh api repos/nobul-tech/viewsesh/actions/jobs/<job>/logs`) and the
  run's head commit and job times; the author's `local-setup.log`,
  `local-run1.log` and `local-run2.log`; Electron's source and
  documentation at v45.6.2 and Node's at v24.23.0, read with `gh api`;
  RFC-0001 v1.14, RFC-0004 and RFC-0012 v1.14 on `origin/main`
  (a6cf8b4); `sw_vers` on the Mac of the local run; and the SHA-256 of
  the cached Electron zip. The reviewer's own script compared the 52
  summary rows of the four logs: none differ (the author's `compare.mjs`
  was not used). Nothing was re-run.
- **Counts**: 58 claims; 50 confirmed, 4 refuted, 2 unverifiable, and 2
  quotations of RFC-0001 that were true when written and are out of date
  since RFC-0001 v1.12 and v1.14.
- **Refuted, fixed in place**:
  - Finding 4, "the model stays off ... Same on every binary and OS": in
    the unfused `node-options` launch U1 ran under the model, with the
    main process's grants inherited through `NODE_OPTIONS`, as section
    4.3 shows; the finding now says so. The conclusion stands: `execArgv`
    has no effect.
  - Section 4.3, "the runners' lines differ only in paths and times": the
    runners' `dns` address is `::1`, the Mac's `127.0.0.1`.
  - Section 5, `SetNodeOptions` drops "a few OpenSSL options": its
    disallowed set also holds `--experimental-policy`
    (`node_bindings.cc` lines 469-476 at v45.6.2).
  - Section 8, "Nothing else was downloaded": on windows-2025,
    `actions/setup-node` downloaded Node 26.13.1 (job 148557802566 log:
    "Attempting to download 26.13.1..."); the Ubuntu jobs found it in the
    tool cache.
- **Unverifiable**:
  - Section 6, the unfused E2E build "is packaged": RFC-0001 says only
    "an unfused build of the same commit", and no packaged build was run;
    now marked inferred, from `App::IsPackaged` at v45.6.2.
  - Section 10, the Electron site "serves only its newest documentation
    line": not checked; this review read no web page. Every quotation
    there matches the file at its tag.
- **Out of date, brought up to `main`**: section 7's statement that the
  text is the same on `origin/main`, and its quotation of RFC-0001
  "Security and privacy", which changed after v1.0 was written (commits
  346b9bd, RFC-0001 v1.12, and 1f225e1, v1.14): it now cites REQ-SEC-400,
  REQ-SEC-084 to 086 and REQ-PRV-050 and 051. The proposed text keeps
  v1.0's substance; the "Unresolved questions" bullet still matches word
  for word.
- **Changed without a refutation**: finding 7's cause of `has('net')`
  returning `false`, unknown in v1.0, is read from Node's source at
  v24.23.0 (section 9 follows); sections 2, 7 and 9 name the search and
  index processes that RFC-0001 v1.14 added.
- **Network finding, checked closely**: in all 28 processes that ran
  under the model across the four logs, the plain-Node `run-as-node`
  controls included, `has('net')` is `false`, `net.connect` fails with
  the kernel's `ECONNREFUSED` (not `ERR_ACCESS_DENIED`), `dns.lookup`
  resolves `localhost`, and `fetch` fails with cause `ECONNREFUSED`.
  RFC-0012 v1.14 records the same for Node 24 from spike S1 of mission
  7141-67.
