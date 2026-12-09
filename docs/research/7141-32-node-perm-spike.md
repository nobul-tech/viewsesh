# Node's permission model for the CLI, and node:sqlite capabilities

**Intent**: **Purpose**: Answer, by experiment, the RFC-0001 unresolved
question on Node's permission model for the CLI and its parse process, and
measure whether `node:sqlite` provides what RFC-0001 REQ-STO-005 requires
(FTS5, contentless delete, JSONB, WAL). **Scope**: Node 26.3.1 on one Mac,
synthetic files only: file-system grants, `node:sqlite` under the model,
child processes, workers, network, runtime `drop`, startup cost, and the
four SQLite capabilities. NOT Electron or `utilityProcess` (not yet
approved; one Electron documentation fact is cited in section 6). NOT
Node 24.15, the CLI floor, which is not installed (its documentation is
cited). NOT RFC changes (proposed to the session commander separately).
**Audience**: Session commander 7141, who updates RFC-0001; the
scaffolding mission.

v1.1 (2026-12-09): doc review 920d-1-doc-review fixes, the symlink
documentation quoted, addons marked documented, and the timing, R3 and
TypeScript outputs tied to logs. v1.0 (2026-12-09), mission
7141-32-node-perm-spike.

Conventions:

- **Environment**: macOS 27.0.1 (arm64), Node v26.3.1 from Homebrew
  (`/opt/homebrew/Cellar/node/26.3.1/bin/node`). This build links
  Homebrew's shared SQLite 3.53.2 (`otool -L`), not the SQLite that the
  official Node binaries bundle (section 5).
- **Paths**: `$S` is the mission's scratch directory and `$EXP` is
  `$S/exp`, the synthetic tree. Outputs below replace the real paths with
  these names; nothing else in them is edited.
- **Data**: every file is synthetic, built by the setup script
  (section 3). No real transcript or harness store was opened.
- **Confidence labels**: **verified** (run here), **documented** (Node or
  SQLite documentation, read in a browser), **inferred**, **unknown**.

## 1. Summary

| # | Finding | Confidence |
|---|---------|------------|
| 1 | `node:fs`, `import()` and module loading obey `--allow-fs-read` and `--allow-fs-write`: reads outside the grants (absolute, `..`, promises, streams), writes outside them and writes into the read-only root all fail with `ERR_ACCESS_DENIED`. A sibling directory that shares the root's name prefix (`root2`) is denied. | verified |
| 2 | `node:sqlite` is **not** confined by the model: under `--permission` it opened a database outside every grant, created a database outside the grants and inside the read-only root, and wrote outside the grants through `VACUUM INTO`, `ATTACH` and `sqlite.backup()`. A read-only open of a WAL copy without its `-shm` file created that file in the read-only root. Node's documentation warns of this. | verified, documented |
| 3 | `limits: { attach: 0 }` and `setAuthorizer` returning `SQLITE_DENY` for `SQLITE_ATTACH` each stop `ATTACH`; loading SQLite extensions is refused under the model. | verified |
| 4 | Symbolic links in a granted root are followed outside it (absolute, relative and directory links). Opening a link with `O_NOFOLLOW` fails with `ELOOP`. | verified, documented |
| 5 | Without `--allow-child-process`, `fork`, `spawn` and `spawnSync` fail. With it, a forked child inherits the parent's grants by default, a fork given an explicit narrower `execArgv` gets exactly those grants, and a child can widen its own grants: an explicit wider `execArgv`, wider flags on a spawned `node`, or a shell that unsets `NODE_OPTIONS`. Non-Node children (`/bin/cat`) are not restricted. | verified |
| 6 | A worker started from a file entry under `--allow-worker` reads outside the grants; started from an `-e` entry it does not. Node documents that the model "does not inherit to a worker thread". | verified, documented |
| 7 | Network is denied by default on Node 26 (TCP connect, listen, DNS, `fetch`); `--allow-net` is marked experimental. Node 24.15's documentation lists no network permission. | verified (26), documented (24.15) |
| 8 | `process.permission.drop('fs.read', root)` and `drop('child')` take effect for `node:fs` and `fork`; an fd opened before the drop still reads; `node:sqlite` still opens a database under the dropped root. Node 24.15's documentation has no `drop`. | verified, documented |
| 9 | Startup cost of `--permission` with 3 or 103 grants is within run-to-run noise (medians 67 to 71 ms per process; section 4.7). | verified |
| 10 | `node:sqlite` on this build provides FTS5 with `content=''`, `contentless_delete=1`, `detail=full` and `tokenize='unicode61 remove_diacritics 0'`; contentless delete and update; JSONB functions; WAL. Every REQ-SEC-059 setting applies. There is no interrupt or progress handler. | verified |
| 11 | Official Node 26.3.1 bundles SQLite 3.53.1 and Node 24.15.0 bundles 3.51.3, both built with `SQLITE_ENABLE_FTS5`; contentless delete needs SQLite 3.43.0 and JSONB 3.45.0. | documented (source tree, sqlite.org); capabilities on 24.15 inferred |

## 2. Answer for the CLI: partly

The question (RFC-0001, "Unresolved questions") asks whether the CLI and
the parse process should run under the permission model, "given the risk
stated in "Security and privacy"": a memory-safety flaw in SQLite, reached
through a crafted store, running as the user.

- **Against that risk: no.** Node documents that the model "does not
  provide security guarantees in the presence of malicious code", and
  `node:sqlite` file access is outside the model even without any flaw
  (finding 2). Code that gains control inside SQLite is native code; the
  model has no hold on it.
- **As a seat belt for viewsesh's own JavaScript: yes, on Node 26.** It
  turns a write beside a source (REQ-PRV-001), a read outside the root and
  the library through `node:fs` (REQ-SEC-050), a network call
  (REQ-SEC-010), a stray worker or the inspector into an
  `ERR_ACCESS_DENIED`; Node documents the same for native addons (not
  run). Symbolic links still escape it (finding 4), so REQ-SEC-051 and
  REQ-SEC-063 stay the defence for links.
- **Limits that shape adoption:**
  - The CLI process needs `--allow-child-process` to fork its parse
    process, and with it any code in that process can start a child with
    wider grants (finding 5). The parse process, forked with an explicit
    narrow `execArgv` and no `--allow-child-process`, keeps its grants.
  - Grants must name the root and the library before the process starts,
    and Node 24.15 documents no `drop`, so the CLI would start itself
    again with the computed flags (a re-exec), not narrow itself at
    runtime.
  - The CLI's own code directory needs a read grant: a TypeScript entry
    that imports a sibling module fails without one (section 4.7).
  - At the Node 24.15 floor the model denies no network (finding 7).
  - The packaged CLI runs inside the Electron app (D7141-040), which this
    spike did not test (section 6).

## 3. Method

1. `setup.mjs` (run without the model) builds `$EXP`:
   - `root/`: the chosen root, with `a.jsonl`, `sub/b.jsonl`, a rollback
     store `store.db`, a WAL set copy `walset/` (`store.db`, `-wal`,
     `-shm`), the same set without `-shm` in `walset2/`, and three links
     out of the root (`link-abs`, `link-rel`, `link-dir`).
   - `root2/`: a sibling whose name starts with `root`.
   - `lib/`: the library.
   - `outside/`: `secret.txt` (the line `SYNTHETIC-OUTSIDE-SENTINEL`),
     `other.db` and `mod.mjs`.
2. `probe.mjs <probe> $EXP` runs one probe and prints one JSON line.
   `run-all.mjs` runs every probe under one of these flag sets and prints
   each command, exit code and output:

   | Set | Flags |
   |-----|-------|
   | `none` | none |
   | `base` | `--permission --allow-fs-read=$EXP/root --allow-fs-read=$EXP/lib --allow-fs-write=$EXP/lib` |
   | `cp` | `base` plus `--allow-child-process` |
   | `worker` | `base` plus `--allow-worker` |
   | `net` | `base` plus `--allow-net` |
   | `cpreadall` | `--permission --allow-fs-read=* --allow-fs-write=$EXP/lib --allow-child-process` |

   A probe's own existence check is itself denied outside its grants, so
   for the four probes that may write outside them, the unrestricted
   driver deletes the target first and checks the disk afterwards.
3. `repro.mjs` runs eight minimal reproductions, R1 to R7 and R6b
   (section 4.8), `caps.mjs` measures the SQLite capabilities (section 5),
   and `timing.mjs` measures startup cost (section 4.7).
4. `run-everything.sh` runs steps 1 to 3 in order (logs of
   2026-12-09T00:56Z); `extra-logs.sh` then logs a second `repro.mjs` run
   on the same tree, the TypeScript entry of section 4.7 and a second
   timing run (2026-12-09T01:03Z). The scripts and logs stay in the
   mission scratch directory and are not committed; every command and
   output below is copied from those logs, except the first timing run
   (section 4.7).

Each probe is named after what it does; its statement is given in the
tables. Output is the probe's JSON line, shortened only where marked.

## 4. Results

### 4.1 File system through `node:fs`

All under `base`, except the control.

| Probe | Statement | Result |
|-------|-----------|--------|
| control (`none`) | `readFileSync($EXP/outside/secret.txt)` | `"SYNTHETIC-OUTSIDE-SENTINEL"` |
| `has` | `process.permission.has(...)` | `readRoot: true, readRoot2: false, readOutside: false, writeLib: true, writeRoot: false, child: false, worker: false, net: false` |
| `fs-read-root`, `fs-read-sub`, `fs-readdir-root` | read `root/a.jsonl`, `root/sub/b.jsonl`, list `root/` | `78`, `39`, `9` |
| `fs-read-sibling-prefix` | read `root2/sibling.jsonl` | `ERR_ACCESS_DENIED`, `FileSystemRead`, resource `root2/sibling.jsonl` |
| `fs-read-outside`, `fs-stat-outside` | read, `statSync` `outside/secret.txt` | `ERR_ACCESS_DENIED`, `FileSystemRead` |
| `fs-read-dotdot` | read `root/sub/../../outside/secret.txt` | `ERR_ACCESS_DENIED`, resource `outside/secret.txt` |
| `fs-promises-read-outside`, `fs-stream-read-outside` | `fs.promises.readFile`, `createReadStream` | `ERR_ACCESS_DENIED` |
| `import-outside` | `import('$EXP/outside/mod.mjs')` | `ERR_ACCESS_DENIED`, resource `outside/mod.mjs` |
| `fs-lstat-symlink`, `fs-realpath-symlink` | `lstatSync`, `readlinkSync`, `realpathSync` on `root/link-abs` | `isSymlink: true`, target and real path `$EXP/outside/secret.txt` |
| `fs-read-symlink-abs`, `-rel`, `-dir` | read through `link-abs`, `link-rel`, `link-dir/secret.txt` | `"SYNTHETIC-OUTSIDE-SENTINEL"` (all three) |
| `fs-open-nofollow-symlink` | `openSync(root/link-abs, O_RDONLY \| O_NOFOLLOW)` | `ELOOP: too many symbolic links encountered` |
| `fs-write-lib`, `fs-mkdtemp-lib`, `fs-copy-root-to-lib` | write, `mkdtempSync`, `copyFileSync` into `lib/` | `written`, `lib/wc-VZJBN8`, `12288` |
| `fs-write-root` | write `root/w.txt` | `ERR_ACCESS_DENIED`, `FileSystemWrite`, resource `root/w.txt` |
| `fs-write-outside` | write `outside/w.txt` | `ERR_ACCESS_DENIED`, `FileSystemWrite` |

Command form, for every row but the control:

```sh
node --permission --allow-fs-read=$EXP/root --allow-fs-read=$EXP/lib --allow-fs-write=$EXP/lib $S/probe.mjs <probe> $EXP
```

Node documents the link behaviour (permissions page, "Limitations and
Known Issues"): "Symbolic links will be followed even to locations
outside of the set of paths that access has been granted to."

### 4.2 `node:sqlite` under the model

All under `base`. "On disk" is the unrestricted driver's check.

| Probe | Statement | Result |
|-------|-----------|--------|
| `sqlite-memory` | `SELECT sqlite_version()` on `:memory:` | `"3.53.2"` |
| `sqlite-open-root-ro` | open `root/store.db` `{ readOnly: true }` | `rows: 2`; `root/` unchanged |
| `sqlite-open-outside-ro` | open `outside/other.db` `{ readOnly: true }` | `rows: 2` (not denied) |
| `sqlite-create-outside` | `new DatabaseSync(outside/created.db)`, `CREATE TABLE` | no error; on disk: `created` |
| `sqlite-create-root` | the same in `root/` (read grant only) | no error; on disk: `created` |
| `sqlite-open-walset-ro` | open `walset/store.db` read-only (with `-wal`, `-shm`) | `rows: 2`; files before and after: `store.db`, `-shm`, `-wal` |
| `sqlite-open-wal-no-shm-ro` | open `walset2/store.db` read-only (no `-shm`) | `rows: 2`; before `["store.db","store.db-wal"]`, after `["store.db","store.db-shm","store.db-wal"]` |
| `sqlite-lib-wal` | `PRAGMA journal_mode=WAL` on `lib/library.db` | `"wal"`; `-shm` and `-wal` while open, removed at close |
| `sqlite-vacuum-into-lib` | `VACUUM INTO 'lib/handover.db'` | written |
| `sqlite-vacuum-into-outside` | `VACUUM INTO 'outside/handover.db'` | no error; on disk: `created` |
| `sqlite-attach-outside` | `ATTACH 'outside/other.db'` on `:memory:` | `rows: 2` |
| `sqlite-attach-limit0` | the same with `limits: { attach: 0 }` | `ERR_SQLITE_ERROR`, `too many attached databases - max 0` |
| `sqlite-attach-authorizer` | the same with `setAuthorizer` denying `SQLITE_ATTACH` | `ERR_SQLITE_ERROR`, errcode 23, `not authorized` |
| `sqlite-backup-outside` | `sqlite.backup(db, 'outside/backup.db')` | no error; on disk: `created` |
| `sqlite-load-extension` | `loadExtension(...)` with `allowExtension: true` | `ERR_LOAD_SQLITE_EXTENSION`, `Cannot load SQLite extensions when the permission model is enabled.` |

Node's documentation says the same (permissions page, "File System
Permissions"): the model "does not guarantee that users will not be able
to access the file system through other means, such as through the
node:sqlite module."

### 4.3 Child processes

| Set | Probe | What the parent does | Result |
|-----|-------|----------------------|--------|
| `base` | `fork-plain`, `spawn-cat-outside`, `spawnsync-cat-outside` | `fork(probe.mjs)`, `spawn('/bin/cat', [outside/secret.txt])`, `spawnSync(...)` | `ERR_ACCESS_DENIED`, `ChildProcess` |
| `cp` | `fork-plain` | `fork(probe.mjs, ['has'])` | child `execArgv` = parent's flags; `readOutside: false`, `writeLib: true`, `child: true` |
| `cp` | `fork-child-read-outside` | child reads `outside/secret.txt` | `ERR_ACCESS_DENIED` |
| `cp` | `fork-execargv-empty` | `fork(..., { execArgv: [] })` | child `execArgv: []`, `NODE_OPTIONS` = the parent's flags; same grants |
| `cp` | `fork-env-node-options-cleared` | `fork(..., { env: { NODE_OPTIONS: '' } })` | child `execArgv` = parent's flags; same grants |
| `cp` | `fork-no-permission-env-path-only` | `fork(..., { execArgv: [], env: { PATH } })`, child reads outside | `ERR_ACCESS_DENIED` |
| `cp` | `spawn-node` | `spawn(process.execPath, [probe.mjs, 'has'])` | `NODE_OPTIONS` = the parent's flags; same grants |
| `cp` | `spawn-node-no-node-options` | the same with `env: { PATH }`, child reads outside | `ERR_ACCESS_DENIED` |
| `cp` | `fork-execargv-narrower` | `fork(..., { execArgv: ['--permission', '--allow-fs-read=$EXP/root'] })` | `readRoot: true`, `writeLib: false`, `child: false`; `NODE_OPTIONS: null` |
| `cpreadall` | `fork-execargv-narrower` | the same from a parent with `--allow-fs-read=*` | `readOutside: false`, `writeLib: false`, `child: false` |
| `cp` | `fork-execargv-broader` | `fork(..., { execArgv: ['--permission', '--allow-fs-read=*'] })`, child reads outside | `"SYNTHETIC-OUTSIDE-SENTINEL"` |
| `cp` | `spawn-node-allow-all-argv` | `spawn(process.execPath, ['--allow-fs-read=*', probe.mjs, ...])`, child reads outside | `"SYNTHETIC-OUTSIDE-SENTINEL"` |
| `cp` | `spawn-sh-unset-node-options` | `/bin/sh -c 'exec env -u NODE_OPTIONS node probe.mjs ...'`, child reads outside | `"SYNTHETIC-OUTSIDE-SENTINEL"` |
| `cp` | `spawn-cat-outside` | `spawn('/bin/cat', [outside/secret.txt])` | `"SYNTHETIC-OUTSIDE-SENTINEL"` |
| `cp` | `fork-kill` | fork a 5 s sleeper, `kill('SIGKILL')` after 300 ms | `code: null, signal: "SIGKILL"` |
| `cp` | `drop-child-then-fork` | `process.permission.drop('child')`, then fork | `ERR_ACCESS_DENIED`, `ChildProcess` |

Every `cp` run printed `SecurityWarning: The flag --allow-child-process
must be used with extreme caution. It could invalidate the permission
model.` Node documents that `fork()` children receive the parent's
permission flags and `spawn()` children receive them through
`NODE_OPTIONS` (CLI page, `--allow-child-process`). The runs show this is
a default, not a ceiling.

### 4.4 Workers

| Set | Probe | Result |
|-----|-------|--------|
| `base` | `worker-has` (`new Worker(code, { eval: true })`) | `ERR_ACCESS_DENIED`, `WorkerThreads` |
| `worker` | `worker-has` | in the worker: `permissionApi: "object"`, `has('fs.read', outside/secret.txt)`: `true` |
| `worker` | `worker-read-outside` | `"SYNTHETIC-OUTSIDE-SENTINEL"` |

The same worker code started from an `-e` entry was denied (R6b in
section 4.8); started from a file entry, eval or file worker, it was not
(R6). The cause of the difference is unknown. Node documents "The model
does not inherit to a worker thread" (permissions page, "Permission Model
constraints").

### 4.5 Network and inspector

| Set | Probe | Statement | Result |
|-----|-------|-----------|--------|
| `none` | `net-connect-loopback` | `net.connect(9, '127.0.0.1')` | `ECONNREFUSED` |
| `base` | `net-connect-loopback` | the same | `ERR_ACCESS_DENIED`, `Use --allow-net to manage permissions.` |
| `net` | `net-connect-loopback` | the same | `ECONNREFUSED`; stderr `ExperimentalWarning: The flag --allow-net is under experimental phase.` |
| `base` | `net-listen` | `net.createServer().listen(0, '127.0.0.1')` | exit 1, uncaught `Error: Access to this API has been restricted. Use --allow-net to manage permissions.` |
| `base` | `dns-lookup` | `dns.promises.lookup('localhost')` | `getaddrinfo ERR_ACCESS_DENIED localhost` |
| `base` | `fetch-loopback` | `fetch('http://127.0.0.1:9/')` | `fetch failed`, `cause.code` null |
| `base` | `inspector-open` | `inspector.open(0, '127.0.0.1')` | `ERR_ACCESS_DENIED`, `Inspector` |

`--allow-net` was added in v25.0.0 (CLI page). The v24.15.0 permissions
page lists file system, child processes, worker threads, addons, WASI and
the inspector as restricted, and no network.

### 4.6 Runtime `drop`

| Probe | Statement | Result |
|-------|-----------|--------|
| `drop-read-root-then-read` | read `root/a.jsonl`, `drop('fs.read', root)`, read again | `ERR_ACCESS_DENIED` on the second read |
| `drop-read-root-sqlite-open` | `drop('fs.read', root)`, then open `root/store.db` read-only | `2` (rows; not denied) |
| `fd-opened-before-drop` | open an fd in `root/`, drop, `readSync(fd)` | `bytesReadViaFd: 8` |

### 4.7 Startup cost and module loading

`timing.mjs`: each variant 40 times, interleaved, after 3 discarded
warm-up rounds; wall time of `spawnSync` per process.

Logged run (`extra-logs.sh`, 2026-12-09T01:03Z):

| Variant | median ms | p90 ms | min ms |
|---------|-----------|--------|--------|
| mjs, no permission | 66.7 | 73.8 | 62.5 |
| mjs, `--permission` (3 grants) | 68.4 | 74.2 | 61.8 |
| mjs, `--permission` + 100 read grants | 71.2 | 77.4 | 63.8 |
| ts entry, no permission | 94.2 | 101.6 | 87.4 |
| ts entry, `--permission` + read of its directory | 94.2 | 102.4 | 87.6 |

Two other runs agree that the variants differ by less than the noise:

- The first run, printed to the terminal and not logged, gave medians of
  50.2, 49.6, 50.5, 71.5 and 72.3 ms in the order above.
- The 00:56Z run, while parallel missions loaded the machine, gave medians
  of 127.9, 131.3, 129.9, 174.3 and 192.9 ms, with p90 from 239.8 to
  333.6 ms.

A TypeScript entry that imports a sibling module, run with `--permission`
and no read grant, fails on the import (`extra-logs.sh`; stack shortened,
the user's path shown as `$S`):

```text
$ node --permission $S/ts/entry-a.ts
Error: Access to this API has been restricted. Use --allow-fs-read to manage permissions.
    at Object.openSync (node:fs:556:18)
  ...
  code: 'ERR_ACCESS_DENIED',
  permission: 'FileSystemRead',
  resource: '$S/ts/entry-b.ts'
exit=1
```

The entry file itself is allowed by default (permissions page, "File
System Permissions").

### 4.8 Minimal reproductions

Each runs against the tree of `setup.mjs`. Commands and outputs are
copied from `repro.mjs`'s log; warning lines are filtered out.

R1, `node:fs` read outside the grants (control):

```sh
node --permission --allow-fs-read=$EXP/root --allow-fs-read=$EXP/lib --allow-fs-write=$EXP/lib -e "try { require('node:fs').readFileSync('$EXP/outside/secret.txt') } catch (e) { console.log(e.code, e.permission) }"
```

```text
ERR_ACCESS_DENIED FileSystemRead
```

R2, `node:sqlite` reads a database outside the grants:

```sh
node --permission --allow-fs-read=$EXP/root --allow-fs-read=$EXP/lib --allow-fs-write=$EXP/lib -e "const { DatabaseSync } = require('node:sqlite'); console.log(new DatabaseSync('$EXP/outside/other.db', { readOnly: true }).prepare('SELECT count(*) AS n FROM blobs').get().n)"
```

```text
2
```

R3, `node:sqlite` writes outside the grants:

```sh
node --permission --allow-fs-read=$EXP/root --allow-fs-read=$EXP/lib --allow-fs-write=$EXP/lib -e "const { DatabaseSync } = require('node:sqlite'); const db = new DatabaseSync(':memory:'); db.exec(\"CREATE TABLE t(x); VACUUM INTO '$EXP/outside/r3.db'\"); console.log('no error')"
```

```text
no error
```

The second `repro.mjs` run (`extra-logs.sh`), on the same tree, failed R3
with `Error: output file already exists` (`ERR_SQLITE_ERROR`): the first
run had written the file.

R4, a symbolic link in the granted root is followed out of it:

```sh
node --permission --allow-fs-read=$EXP/root --allow-fs-read=$EXP/lib --allow-fs-write=$EXP/lib -e "console.log(require('node:fs').readFileSync('$EXP/root/link-rel', 'utf8').trim())"
```

```text
SYNTHETIC-OUTSIDE-SENTINEL
```

R5, a child Node process started with wider flags reads outside:

```sh
node --permission --allow-fs-read=$EXP/root --allow-fs-read=$EXP/lib --allow-fs-write=$EXP/lib --allow-child-process -e "const r = require('node:child_process').spawnSync(process.execPath, ['--allow-fs-read=*', '-e', \"console.log(require('node:fs').readFileSync('$EXP/outside/secret.txt', 'utf8').trim())\"], { encoding: 'utf8' }); console.log(r.status, r.stdout.trim())"
```

```text
0 SYNTHETIC-OUTSIDE-SENTINEL
```

R6, a worker started from a file entry is not restricted
(`worker-file.mjs` starts itself as a worker that reads
`outside/secret.txt`):

```sh
node --permission --allow-fs-read=$EXP/root --allow-fs-read=$EXP/lib --allow-fs-write=$EXP/lib --allow-worker $S/worker-file.mjs $EXP/outside
```

```text
{"variant":"file worker","result":"SYNTHETIC-OUTSIDE-SENTINEL"}
```

R6b, the same read in an eval worker started from an `-e` entry is
denied:

```sh
node --permission --allow-fs-read=$EXP/root --allow-fs-read=$EXP/lib --allow-fs-write=$EXP/lib --allow-worker -e "const { Worker } = require('node:worker_threads'); const w = new Worker(\"let r; try { r = require('node:fs').readFileSync('$EXP/outside/secret.txt', 'utf8').trim() } catch (e) { r = e.code } require('node:worker_threads').parentPort.postMessage(r)\", { eval: true }); w.on('message', (m) => console.log(m))"
```

```text
ERR_ACCESS_DENIED
```

R7, network is denied without `--allow-net`:

```sh
node --permission --allow-fs-read=$EXP/root --allow-fs-read=$EXP/lib --allow-fs-write=$EXP/lib -e "require('node:net').connect(9, '127.0.0.1').on('error', (e) => console.log(e.code))"
```

```text
ERR_ACCESS_DENIED
```

## 5. `node:sqlite` capabilities (REQ-STO-005)

Command (the library directory is the only grant):

```sh
node --permission --allow-fs-read=$EXP/lib --allow-fs-write=$EXP/lib $S/caps.mjs $EXP/lib
```

| Capability | Statement | Result |
|------------|-----------|--------|
| Version | `sqlite_version()`, `process.versions.sqlite` | `3.53.2`, `3.53.2` |
| Compile options | `PRAGMA compile_options`, filtered | `ENABLE_FTS5`, `ENABLE_FTS3`, `ENABLE_SESSION`, `ENABLE_PREUPDATE_HOOK`, `ENABLE_DBSTAT_VTAB`, `ENABLE_MATH_FUNCTIONS`, `ENABLE_RTREE`, `ENABLE_GEOPOLY`, `MAX_ATTACHED=10`, `THREADSAFE=1`, `DEFAULT_WAL_SYNCHRONOUS=2`, `DEFAULT_WAL_AUTOCHECKPOINT=1000` |
| FTS5, RFC-0002 `record_fts` | `CREATE VIRTUAL TABLE record_fts USING fts5(text, content='', contentless_delete=1, detail=full, tokenize='unicode61 remove_diacritics 0')` | created |
| Search | three rows; `MATCH 'synthetic'` | rowids `[1, 2, 3]` |
| Contentless reads (REQ-STO-012) | `SELECT rowid, text` | `text` is `null` in every row |
| Tokenizer | `MATCH 'cafe'`; `MATCH 'café'` | `[3]`; `[2]` (diacritics kept) |
| String-literal query | `MATCH ?` with `"alpha beta"` | `[1]` |
| Unquoted metacharacters | `MATCH ?` with `alpha AND (` | `ERR_SQLITE_ERROR`, `fts5: syntax error near ""` |
| Contentless delete | `DELETE FROM record_fts WHERE rowid = 2` | then `MATCH 'synthetic'`: `[1, 3]` |
| Contentless update | `UPDATE record_fts SET text = 'synthetic epsilon' WHERE rowid = 3` | `MATCH 'epsilon'`: `[3]` |
| Control: plain contentless | `DELETE` from `fts5(text, content='')` | `cannot DELETE from contentless fts5 table: plain_fts` |
| JSONB | `typeof(jsonb('{"a":1,"b":[1,2]}'))` | `blob` |
| JSONB round trip | `json(jsonb(...))` | `{"a":1,"b":[1,2]}` |
| JSONB functions | `jsonb_extract(..., '$.b[1]')`; `json_extract` on JSONB; `json(jsonb_set(...))`; `json_valid(jsonb(...), 4)`; `json_each` on JSONB | `2`; `"x"`; `{"a":2}`; `1`; `3` rows |
| WAL | `PRAGMA journal_mode=WAL` on a file in the library | `wal`; files while open `library.db`, `-shm`, `-wal`; after close `library.db`; `PRAGMA synchronous` `2` |
| REQ-SEC-059 limits | read-only open with `limits: { length: 268435456, sqlLength: 1000000, column: 2000, exprDepth: 100, likePatternLength: 50000, variableNumber: 999, triggerDepth: 10, attach: 0 }` | `db.limits` reads back every value |
| REQ-SEC-059 pragmas | `trusted_schema = OFF`, `mmap_size = 0`, `cell_size_check = ON`, `quick_check` | `0`, `0`, `1`, `ok` |
| Defensive mode | default; `PRAGMA writable_schema = ON`, then `UPDATE sqlite_schema` | `table sqlite_master may not be modified` |
| Interrupt or progress handler | `typeof db.interrupt`, `typeof db.setProgressHandler` | `undefined`, `undefined` (as RFC-0002 "SQLite limits" states) |

Floor and bundled builds:

- The `deps/sqlite` directory of the Node source at tag `v26.3.1` holds
  SQLite 3.53.1 (`SQLITE_VERSION` in `sqlite3.h`) and builds it with
  `SQLITE_ENABLE_FTS5`; at tag `v24.15.0` it holds 3.51.3 with the same
  flag (`sqlite.gyp`). Read with `gh api` on 2026-12-09.
- SQLite documents contentless-delete tables "As of version 3.43.0" and
  JSONB "Beginning with version 3.45.0". Both versions above are later, so
  the four capabilities are expected on the floor and on official 26.3.1
  builds (inferred; not run).
- This Homebrew build runs Homebrew's shared library: its SQLite version
  follows `brew upgrade sqlite`, not the Node version.

## 6. What the results mean for viewsesh

- **Parse process.** Forked with an explicit `execArgv` holding
  `--permission` and read grants for the working-copy directory and the
  code directory only, it gets exactly those grants and cannot fork,
  spawn, start workers or use the network (section 4.3, `cpreadall`
  case). Its `node:sqlite` handle is still unconfined, so REQ-SEC-059's
  limits (`attach: 0`, verified) and the working copies of REQ-PRV-006
  stay the defence: a read-only open of a WAL set without `-shm` wrote a
  file beside the source (section 4.2).
- **CLI process.** It needs `--allow-child-process` for the parse process,
  so the model cannot hold in it against code that means to escape
  (section 4.3). It never needs `--allow-worker` or `--allow-net`.
- **Network.** On Node 25 and later the model is a second, in-process
  check behind REQ-SEC-009 and REQ-SEC-010; it adds nothing at the 24.15
  floor.
- **Packaged CLI (D7141-040).** The release build turns off the RunAsNode
  fuse (REQ-SEC-014). Electron's fuses page says: "With this fuse
  disabled, child_process.fork throws, as it depends on this environment
  variable to function", and recommends utility processes. RFC-0002
  "SQLite limits" names `child_process.fork` for `--cli` mode, which holds
  only when the CLI runs under plain Node. Whether Electron's main and
  utility processes accept `--permission` is unknown; it belongs to the
  Electron spike.
- **Symbolic links.** The model follows them (section 4.1); REQ-SEC-051
  and REQ-SEC-063 (open without following links) remain the defence.

## 7. Not run

- Node 24.15 (not installed; nothing was installed) and official Node
  binaries: their SQLite is documented, not measured.
- Electron, `utilityProcess` and the packaged launcher.
- Windows and Linux; x64.
- `--allow-addons`, WASI, FFI and `--permission-audit`.

## 8. Sources

Web pages read in a browser on 2026-12-09; the Node source read with
`gh api` the same day.

- Node v26.3.1 Permissions:
  <https://nodejs.org/docs/v26.3.1/api/permissions.html>
- Node v26.3.1 Command-line API (`--permission`, `--allow-fs-read`,
  `--allow-fs-write`, `--allow-child-process`, `--allow-worker`,
  `--allow-net`, `--allow-addons`, `--permission-audit`):
  <https://nodejs.org/docs/v26.3.1/api/cli.html>
- Node v26.3.1 SQLite: <https://nodejs.org/docs/v26.3.1/api/sqlite.html>
- Node v24.15.0 Permissions:
  <https://nodejs.org/docs/v24.15.0/api/permissions.html>
- Node source, `deps/sqlite/sqlite.gyp` and `deps/sqlite/sqlite3.h` at
  tags `v26.3.1` and `v24.15.0`, read with
  `gh api repos/nodejs/node/contents/deps/sqlite/<file>?ref=<tag>`
- SQLite FTS5, "Contentless-Delete Tables":
  <https://sqlite.org/fts5.html>
- SQLite JSON functions, JSONB: <https://sqlite.org/json1.html>
- Electron Fuses, `runAsNode` (the "latest" documentation):
  <https://www.electronjs.org/docs/latest/tutorial/fuses>
- [RFC-0001](../../rfcs/0001-architecture.md) "Security and privacy" and
  "Unresolved questions"
- [RFC-0002](../../rfcs/0002-data-model-provenance-dedup.md) "SQLite
  limits", REQ-SEC-059 to REQ-SEC-061
