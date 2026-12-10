# RFC-0002's writer lock on macOS, Linux and Windows

**Intent**: **Purpose**: Answer, by experiment,
[RFC-0002](../../rfcs/0002-data-model-provenance-dedup.md)'s first two
unresolved questions: does the writer lock of "One writer" behave on
Windows and Linux as design review dcbb-1's probe showed on macOS, and
which network file system types each OS reports. Propose the RFC text
that follows. **Scope**: The lock and owner-lock probes of mission
7141-44-rfc-sync (design review dcbb-1) rerun on
GitHub's `ubuntu-24.04`, `ubuntu-26.04` and `windows-2025` runners and on
one Mac; kill-release latency; the holder and the taker under plain Node
and under Electron's Node, in every pairing; what `fs.statfsSync` and the
OS report for local disks and, on Windows, a mapped SMB share. Synthetic
lock files only. NOT RFC edits (mission 7141-63 owns RFC-0002; text is
proposed in section 7). NOT the app's job queue, the packaged app's
`utilityProcess` or real network mounts (section 9). **Audience**:
Orchestrator 7141-65-spikes, then mission 7141-63, which updates RFC-0002.

v1.1 (2026-12-09): independent evidence review by 4647-7-rv-lock (section
11): four claims corrected, RFC-0002 citations and quotes brought to v1.12
on `main`, D7141-132 cited. v1.0: mission 7141-65-spikes, spike delegate
4647-1-lock.

## 1. Conventions

- **Environment**:

  | Where | OS and image | Node | Electron's Node (`ELECTRON_RUN_AS_NODE=1`) |
  |-------|--------------|------|---------------------------------------------|
  | Local | macOS 27.0.1 (arm64), APFS | 26.3.1 (Homebrew; shared SQLite 3.53.2) | Electron 45.6.2: Node 24.23.0, SQLite 3.54.1 |
  | `ubuntu-24.04` | Ubuntu 24.04.5 LTS, image `ubuntu24` 20261129.29.1, x64, ext4 | 26.13.1 (SQLite 3.54.1) | the same Electron build for `linux-x64` |
  | `ubuntu-26.04` | Ubuntu 26.04.1 LTS, image `ubuntu26` 20261129.15.1, x64, ext4 | 26.13.1 (SQLite 3.54.1) | the same |
  | `windows-2025` | Windows Server 2025 10.0.26100, image `win25-vs2026` 20261129.326.1, x64, NTFS | 26.13.1 (SQLite 3.54.1) | the same for `win32-x64` |

  Chromium is not involved: every Electron process ran as Node.
- **Placeholders**: `$S` is the delegate's scratch directory and `$W` its
  worktree of the spike branch. Outputs below are copied from logs, whole
  except the two-line Ubuntu excerpt in 5.1; only timestamps, ANSI colour
  codes and the scripts' echoed source lines are left out, and local paths
  are replaced by these names.
- **Data**: every lock file is an empty SQLite file created by the probe
  in the OS temporary directory. No transcript or corpus was opened.
- **Terms**: the *holder* takes the lock (`BEGIN EXCLUSIVE`, busy timeout
  0) and keeps it; the *taker* tries the same from another process.
- **Confidence labels**: **verified** (run here), **documented** (vendor
  documentation or source, read on 2026-12-09), **inferred**,
  **unknown**.

## 2. Summary

| # | Finding | Confidence |
|---|---------|------------|
| 1 | On all four OS images, under both runtimes and across them, a held lock blocks a second process (`database is locked`), and a second SQLite connection opened and closed in the holder leaves it held. | verified |
| 2 | Killing the holder (SIGKILL; on Windows Node's `kill` is `TerminateProcess`) frees the lock: in 160 kills per OS image, another process took it within 5.9 ms on macOS, 6.5 ms on Linux and 40 ms on Windows. RFC-0002's test bound is 10 s. | verified; `TerminateProcess` documented |
| 3 | On Windows a try with busy timeout 0 is not instant: SQLite's Windows VFS tries the lock three times with a 1 ms sleep between tries, and a failed try took 3.1 to 30.6 ms on the runner (0.007 to 1.5 ms on macOS and Linux). | verified, documented |
| 4 | Opening and closing the lock file with `fs` in the holder loses the lock on macOS and Linux (POSIX), and keeps it on Windows, where locks belong to the file handle. | verified, documented |
| 5 | The owner-lock cleanup of REQ-SEC-091 (part of REQ-SEC-068 until RFC-0002 v1.11) behaves the same on every OS: it never deletes a held owner's directory, deletes a killed owner's, and deletes a directory whose creator has not yet taken its lock (the case v1.9's 60 s rule guards). | verified |
| 6 | `fs.statfsSync(path).type` is the `statfs(2)` magic number on Linux (`0xef53` for ext4), the numeric `f_type` on macOS (`0x1a` for APFS) and 0 on Windows, for local drives and for a mapped SMB share alike. Windows' own `GetDriveType` (through .NET `DriveInfo`) reports that share as `Network`. | verified, documented |
| 7 | Node exposes a network-type check on Linux only. macOS names the type in `f_fstypename` and marks local mounts with `MNT_LOCAL`; Windows reports `DRIVE_REMOTE`; Node exposes neither. | documented, verified for Windows |

## 3. Answer: pass

The lock behaves the same on Windows and Linux as on macOS in every
respect RFC-0002 relies on, so the fallback lock file of the suggested
answer is not needed. A held lock blocks every other process, survives a
second SQLite connection in the holder, and frees after a kill well
within the test plan's 10 s: within 6.5 ms on Linux and 40 ms on Windows
(finding 2). Two differences need wording, not design: on Windows a busy
try can block up to about 30 ms inside SQLite (finding 3), and an `fs`
close does not drop the lock there (finding 4), which changes nothing
because REQ-STO-029 forbids that open on every OS. The network question
is answered for Linux by Node's `statfs` type; macOS and Windows need a
check Node does not expose (finding 7).

## 4. Method

Scripts are in `spikes/lock/` on branch `docs/7141-65-spike-runs` at
commit `0358b533819e` (the first version at `bca9883f9ba4`, which lacks
the extra timings of `kill-latency.mjs` and the workflow's SMB step):

| Script | Does | Origin |
|--------|------|--------|
| `lock-holder.mjs`, `lock-try.mjs` | Hold the lock and obey stdin commands; try the lock once | 7141-44, unchanged (a comment line added) |
| `lock-run.mjs` | Holder and taker under one runtime: try while held, after a second SQLite connection in the holder, after the holder's `fs.openSync`/`closeSync` of the lock file, after SIGKILL | 7141-44; `here` now from `fileURLToPath(import.meta.url)` |
| `owner-holder.mjs`, `owner-run.mjs` | `work/<id>/owner.lock` cleanup cases (REQ-SEC-091) | 7141-44; `owner-holder.mjs` takes the parent directory with `path.dirname` instead of a `/`-only regex; `owner-run.mjs` as `lock-run.mjs` |
| `lock-cross.mjs` | `lock-run.mjs`'s steps with the holder and the taker under two given runtimes | new |
| `kill-latency.mjs` | 20 kills: per kill, one failed try while held (`heldTryMs`), the kill call (`killCallMs`), then a try every 1 ms (`setTimeout(1)`) until acquired (`acquiredMs`, `attempts`, `firstTryMs`) and the child's `exit` event (`exitEventMs`); `acquiredMs` and `exitEventMs` count from `performance.now()` at the kill, while `heldTryMs`, `killCallMs` and `firstTryMs` each time one call; p95 is the nearest rank (the 19th of 20) | new |
| `fs-types.mjs` | `fs.statfsSync` of the temporary directory and given paths | new |
| `run-all.sh` | Runs every script above under Node and Electron's Node, each kill pairing 20 times | new |

The two path fixes and those comment lines are the only changes to the
7141-44 probes; their logic is unchanged.

Commands:

```sh
# Local baseline (Electron from the installed kit, used read-only)
NODE_BIN=<Homebrew node 26.3.1> ELECTRON_BIN=<kit>/node_modules/electron/dist/Electron.app/Contents/MacOS/Electron \
  bash $W/spikes/lock/run-all.sh "scratch=$S"

# Runners (.github/workflows/spike-lock.yml, step "Lock probes")
NODE_BIN="$(node -p process.execPath)"
ELECTRON_BIN="$(cd spikes/kit && node -p "require('electron')")"
bash spikes/lock/run-all.sh "workspace=$GITHUB_WORKSPACE" "runner_temp=$RUNNER_TEMP"
```

The workflow installs the kit (`npm ci` in `spikes/kit`, then
`node node_modules/electron/install.js`), prints the OS's own view of
the file systems (`stat -f`, `findmnt` on Linux; .NET `DriveInfo` on
Windows) and, on Windows only, maps a loopback SMB share as `Z:` and runs
`fs-types.mjs` on it (`New-SmbShare`, `net use`; `continue-on-error`).

Runs (both green, every job `success`):

| Run | Commit | Started (UTC) | Jobs: `ubuntu-24.04`, `ubuntu-26.04`, `windows-2025` |
|-----|--------|---------------|------------------------------------------------------|
| [48374542495](https://github.com/nobul-tech/viewsesh/actions/runs/48374542495) | `bca9883f9ba4` | 2026-12-09T18:30:02Z | 148555611944, 148555612026, 148555611345 |
| [48375186219](https://github.com/nobul-tech/viewsesh/actions/runs/48375186219) | `0358b533819e` | 2026-12-09T18:33:06Z | 148557868136, 148557867182, 148557867836 |

Local runs: 2026-12-09T18:29:10Z (with `bca9883f9ba4`'s scripts) and
18:32:44Z (with `0358b533819e`'s), logs `$S/local-run-*.log`.

## 5. Results

### 5.1 Lock cases

`lock-run.mjs` under Node on `windows-2025` (run 48375186219):

```text
holder> held journal_mode={"journal_mode":"delete"}
files after hold: ["viewsesh.lock","viewsesh.lock-journal"] size 0
while held: TRY: failed database is locked
holder> second-conn read err database is locked
holder> done second-conn
after holder opened+closed a 2nd sqlite connection: TRY: failed database is locked
holder> done fs-open-close
after holder fs.open+close of the lock file: TRY: failed database is locked
after SIGKILL of holder (3 ms): TRY: acquired
files at end: ["viewsesh.lock"]
```

The same on `ubuntu-24.04` (same run), where the `fs` close drops the
lock:

```text
after holder fs.open+close of the lock file: TRY: acquired
after SIGKILL of holder (4 ms): TRY: acquired
```

Every case, each run (two runner runs, two local runs), each of the four
holder and taker pairings (`lock-run.mjs` under Node and under Electron,
`lock-cross.mjs` both ways):

| Case | macOS | Ubuntu 24.04 | Ubuntu 26.04 | Windows Server 2025 |
|------|-------|--------------|--------------|---------------------|
| While held | blocked | blocked | blocked | blocked |
| After a 2nd SQLite connection in the holder | blocked | blocked | blocked | blocked |
| After the holder's `fs` open and close | **taken** | **taken** | **taken** | blocked |
| After SIGKILL (`exit` event, then a new process tries) | taken | taken | taken | taken |

Every busy try reported `database is locked`. The holder's own second
connection could not read either (`second-conn read err database is
locked`). The lock file's journal exists while the lock is held and is
gone after the kill. A count of the expected lines gave 22 of 22 in each
runner log.

The Windows row matches Microsoft's description of `LockFileEx`, which
SQLite's Windows VFS calls (`winLockFile` in `src/os_win.c`): "If the
locking process opens the file a second time, it cannot access the
specified region through this second handle until it unlocks the
region." The POSIX rows match SQLite's: "the close() system call will
cancel all POSIX advisory locks on the same file for all threads and all
file descriptors in the process."

### 5.2 Owner-lock cleanup (REQ-SEC-091)

`owner-run.mjs`, identical on every OS and runtime (here
`windows-2025`, Node, run 48375186219):

```text
owner> owner held
files in work dir: ["copy.sqlite","owner.lock","owner.lock-journal"]
other-process cleanup while owner alive: owner lock free=false, dir exists after=true
owner> done self-scan acquired=false
other-process cleanup after owner's own SQLite self-scan: owner lock free=false, dir exists after=true
owner> done fs-stat-readdir
other-process cleanup after owner's fs.stat + readdir: owner lock free=false, dir exists after=true
other-process cleanup after owner SIGKILL: owner lock free=true, dir exists after=false
cleanup between creator's mkdir+create and its BEGIN EXCLUSIVE: owner lock free=true, dir exists after=false
```

The cleaner in this probe follows v1.8, with no 60 s age check, so the
last line is the race that v1.9's rule (`owner.lock` at least 60 s old)
closes; the spike did not test the age check.

### 5.3 Kill-release latency

`acquiredMs`, milliseconds from the kill call to the taker holding the
lock, 20 kills per row (run 48375186219; macOS: the 18:32:44Z run).
min / median / p95 / max:

| Taker / holder | macOS | Ubuntu 24.04 | Ubuntu 26.04 | Windows Server 2025 |
|----------------|-------|--------------|--------------|---------------------|
| Node / Node | 1.06 / 1.27 / 1.53 / 2.12 | 2.23 / 3.49 / 3.77 / 3.79 | 1.96 / 2.60 / 3.74 / 3.75 | 2.24 / 14.42 / 16.58 / 39.84 |
| Node / Electron | 2.85 / 4.43 / 5.06 / 5.81 | 3.58 / 3.93 / 5.03 / 5.05 | 1.72 / 4.31 / 5.92 / 6.01 | 2.56 / 9.44 / 16.28 / 16.50 |
| Electron / Node | 1.03 / 1.19 / 1.46 / 1.52 | 2.69 / 3.92 / 4.22 / 4.23 | 2.24 / 2.44 / 3.52 / 3.84 | 2.63 / 12.22 / 16.88 / 17.60 |
| Electron / Electron | 3.19 / 4.37 / 4.65 / 4.95 | 0.67 / 4.42 / 4.93 / 5.42 | 0.49 / 4.41 / 6.08 / 6.45 | 2.21 / 14.09 / 16.50 / 16.55 |

The earlier runs agree: maxima of 4.93 ms (macOS, 18:29:10Z), 3.91 ms
(Ubuntu 24.04), 6.38 ms (Ubuntu 26.04) and 33.98 ms (Windows) in run
48374542495. No kill in either run left the lock held for 10 s
(`notAcquiredWithin10s: 0` in all 24 runner summaries and 8 local ones).

On macOS and Linux the taker needed 1 to 7 tries 1 ms apart. On Windows
every acquisition came on the first try (`attempts` 1 in all 160 kills),
and that try alone lasted as long as the whole wait (`firstTryMs` 2.08
to 39.71 ms against `acquiredMs` 2.21 to 39.84 ms in run 48375186219),
while the kill call took 0.10 to 0.69 ms. The time is spent inside
SQLite's lock call: SQLite 3.54.1's `winLock` tries the lock's pending
byte three times and calls `osSleep(1)` between tries ("Try 3 times to get
the pending lock. This is needed to work around problems caused by
indexing and/or anti-virus software on Windows systems.", `src/os_win.c`
at tag `version-3.54.1`). So the Windows numbers bound the release from
above; how much sooner the OS released the lock is not measured.

A failed try while the lock is held (`heldTryMs`), min / median / max
over each row's 20 tries:

| Taker / holder | macOS | Ubuntu 24.04 | Ubuntu 26.04 | Windows Server 2025 |
|----------------|-------|--------------|--------------|---------------------|
| Node / Node | 0.014 / 0.017 / 0.058 | 0.029 / 0.037 / 0.117 | 0.035 / 0.043 / 0.110 | 3.17 / 8.53 / 18.46 |
| Node / Electron | 0.014 / 0.021 / 0.051 | 0.043 / 0.046 / 0.170 | 0.050 / 0.058 / 0.134 | 3.12 / 9.34 / 17.31 |
| Electron / Node | 0.013 / 0.017 / 0.070 | 0.026 / 0.032 / 1.023 | 0.030 / 0.037 / 1.312 | 3.47 / 12.06 / 27.28 |
| Electron / Electron | 0.007 / 0.012 / 0.060 | 0.024 / 0.033 / 0.989 | 0.026 / 0.035 / 1.459 | 3.36 / 10.25 / 30.56 |

Node documents that on Windows "Sending SIGINT, SIGTERM, and SIGKILL will
cause the unconditional termination of the target process" (process
page, v26.13.1). In the libuv that Node bundles (`deps/uv/src/win/process.c`
at tags `v26.13.1` and `v24.23.0`) the `SIGKILL` case calls
`TerminateProcess(process_handle, 1)`.

### 5.4 File system types

`fs-types.mjs` printed the same under Node and Electron's Node on each
OS (the SMB share was read under Node only):

| OS | Paths | `fs.statfsSync().type` | The OS's own view |
|----|-------|------------------------|-------------------|
| macOS | temp dir, `$S` | 26 (`0x1a`) | `mount`: `apfs, local, journaled` |
| Ubuntu 24.04 | temp dir, workspace, `RUNNER_TEMP` | 61267 (`0xef53`) | `stat -f`: `type ext2/ext3, magic 0xef53`; `findmnt`: `ext4` |
| Ubuntu 26.04 | the same | 61267 (`0xef53`) | the same |
| Windows | temp dir, workspace, `RUNNER_TEMP` (`D:`) | 0 | `DriveInfo`: `C:\` and `D:\` `Fixed NTFS` |
| Windows | `\\localhost\spikelock`, and the same share mapped as `Z:\` | 0 | `DriveInfo`: `Z:\    Network NTFS` |

What each OS and Node document:

- **Node** (`fs` page, v26.13.1, `statfs.type`): "A platform-specific
  numeric identifier for the type of file system. This value corresponds
  to the f_type field returned by statfs(2) on POSIX systems (for example,
  0xEF53 for ext4 on Linux). Its meaning is OS-dependent and is not
  guaranteed to be consistent across platforms." libuv, which implements
  it: "Any fields in the resulting uv_statfs_t that are not supported by
  the underlying operating system are set to zero."
- **Linux** (`statfs(2)`, man-pages 6.19): the network types among the
  listed magic numbers are `NFS_SUPER_MAGIC` `0x6969`, `SMB_SUPER_MAGIC`
  `0x517b`, `SMB2_MAGIC_NUMBER` `0xfe534d42`, `CIFS_MAGIC_NUMBER`
  `0xff534d42`, `AFS_SUPER_MAGIC` `0x5346414f`, `CODA_SUPER_MAGIC`
  `0x73757245`, `NCP_SUPER_MAGIC` `0x564c` and `V9FS_MAGIC` `0x01021997`.
  `FUSE_SUPER_MAGIC` `0x65735546` covers local and network FUSE file
  systems alike (inferred). Node exposes all of them as `type`.
- **macOS** (`man 2 statfs` on macOS 27.0.1): `f_type` is "type of
  filesystem" with no list of values, `f_fstypename` the "fs type name"
  (for example `nfs`, `smbfs`; names inferred, not listed in the page), and
  `f_flags` may hold `MNT_LOCAL`, "File system is stored locally". Node
  exposes only `f_type`, as `type`; which numbers network mounts give is
  not measured.
- **Windows** (`GetDriveType`, Microsoft Learn): `DRIVE_REMOTE` (4), "The
  drive is a remote (network) drive." Node exposes no drive type; .NET
  `DriveInfo.DriveType` reported the mapped share as `Network`. The same
  page's remarks list SMB 3.0 among the technologies the function does
  not support ("SMB does not support volume management functions"); on
  the runner it still reported the mapped loopback share as remote.

## 6. What the results mean for viewsesh

- The design of "One writer" holds on every OS tested (Windows 11 itself
  was not; section 9). The CLI under Node 26 and the app's Electron Node
  24 lock one file compatibly in both directions (inferred for the
  packaged `utilityProcess`, which runs the same Electron Node and
  SQLite).
- REQ-STO-021's `--wait 0` and REQ-STO-037's one-second retries are
  unaffected by finding 3; a busy CLI would exit 4 within about 30 ms on
  Windows (inferred).
- REQ-STO-029 stays necessary on macOS and Linux and is harmless on
  Windows.
- The network check is a new requirement; on Linux Node gives it
  directly. (Since 2026-12-09: D7141-132 decides that viewsesh refuses a
  library on a network file system; RFC-0002 v1.12 does not yet say so.)
  RFC-0002's `occurrence.fs_type` (`ascii`, observed) would be 0 for
  every Windows file if taken from `statfs.type`; 7141-63 may want to say
  where its value comes from (observation; not part of this spike's
  question).

## 7. Proposed RFC text

For mission 7141-63 (RFC-0002, Design, "One writer"; Test plan;
Unresolved questions). Each quote is the text of RFC-0002 v1.12 on `main`
(a6cf8b4); review 4647-7 brought the quotes up from v1.10, of which only
"Only SQLite opens these files" had changed.

**"The lock."** Current:

```text
- **The lock.** `viewsesh.lock` is a SQLite database in rollback-journal
  mode that holds no table. A process holds the writer lock while it holds
  an open `BEGIN EXCLUSIVE` transaction on it, taken with busy timeout 0;
  a working directory's `owner.lock` works the same way. The OS drops a
  process's file locks when the process ends, so a killed holder leaves no
  stale lock: on macOS another process took it within 2 ms (design review
  dcbb-1's probe, 2026-12-09). On Windows the release can lag: the time it
  takes "depends upon available system resources"
  ([LockFileEx](https://learn.microsoft.com/en-us/windows/win32/api/fileapi/nf-fileapi-lockfileex)).
```

Proposed:

```text
- **The lock.** `viewsesh.lock` is a SQLite database in rollback-journal
  mode that holds no table. A process holds the writer lock while it holds
  an open `BEGIN EXCLUSIVE` transaction on it, taken with busy timeout 0;
  a working directory's `owner.lock` works the same way. The OS drops a
  process's file locks when the process ends, so a killed holder leaves no
  stale lock: after a SIGKILL (Windows `TerminateProcess`) another process
  took it within 7 ms on macOS and Linux and within 40 ms on Windows,
  under Node and under Electron's Node in every pairing
  ([spike 7141-65](../docs/research/7141-65-writer-lock.md)). Windows
  documents that the release "depends upon available system resources"
  ([LockFileEx](https://learn.microsoft.com/en-us/windows/win32/api/fileapi/nf-fileapi-lockfileex)),
  and SQLite's Windows build tries a busy lock three times, sleeping 1 ms
  between tries, so a try there can take about 30 ms before it reports
  the lock busy.
```

**"Only SQLite opens these files."** Current:

```text
- **Only SQLite opens these files.** On POSIX, `close()` "will cancel all
  POSIX advisory locks on the same file" for the whole process
  ([SQLite](https://www.sqlite.org/howtocorrupt.html)), and the same probe
  showed it on macOS: a holder that opened and closed `viewsesh.lock` with `fs`
  lost the lock without knowing. So only the `Store` module opens the
  database, the locks and their journals, and only RFC-0012's
  `SearchIndex` module opens the search index's files, each through
  SQLite (REQ-STO-029, 049).
```

Proposed:

```text
- **Only SQLite opens these files.** On POSIX, `close()` "will cancel all
  POSIX advisory locks on the same file" for the whole process
  ([SQLite](https://www.sqlite.org/howtocorrupt.html)), and spike 7141-65
  showed it on macOS and Linux: a holder that opened and closed
  `viewsesh.lock` with `fs` lost the lock without knowing. Windows ties a
  lock to its file handle, and there the holder kept it. On every OS only
  the `Store` module opens the database, the locks and their journals, and
  only RFC-0012's `SearchIndex` module opens the search index's files,
  each through SQLite (REQ-STO-029, 049).
```

**"Local disks only."** Current:

```text
- **Local disks only.** SQLite's documentation says "WAL does not work over
  a network filesystem" ([WAL](https://www.sqlite.org/wal.html), read
  2026-12-09), and the lock relies on local file locks (Unresolved
  questions).
```

Proposed (the requirement ID is 7141-63's to assign):

```text
- **Local disks only.** SQLite's documentation says "WAL does not work over
  a network filesystem" ([WAL](https://www.sqlite.org/wal.html), read
  2026-12-09), and the lock relies on local file locks, so viewsesh refuses
  a library on a network file system (D7141-132) and names the type it
  found (REQ-STO-0xx). On Linux it reads `fs.statfs().type`, the `statfs(2)`
  magic number: NFS `0x6969`, SMB `0x517b`, SMB2 `0xfe534d42`, CIFS
  `0xff534d42`, AFS `0x5346414f`, Coda `0x73757245`, NCP `0x564c` and 9P
  `0x01021997` are refused. Node gives no usable type on macOS (a bare
  `f_type` number) or Windows (0, a mapped network drive included), where
  the check reads the mount's `MNT_LOCAL` flag and `GetDriveType`'s
  `DRIVE_REMOTE`, and refuses a UNC path
  ([spike 7141-65](../docs/research/7141-65-writer-lock.md); Unresolved
  questions).
```

New requirement, in "Library, writers and schema":

```text
| REQ-STO-0xx | If the library's directory is on a network file system (Design, "One writer", "Local disks only"), then viewsesh shall refuse to create or open the library there, name the file system type it found, and change nothing in the directory. [example] |
```

**Test plan**, row of REQ-STO-020 to 022: replace "Spike before
acceptance, then integration on three OSes" with "Integration on three
OSes (spike 7141-65 ran the lock's cases on each before acceptance)".
New row:

```text
| On three OSes: a library on a network file system is refused, naming its type, and the directory is unchanged (Linux: an injected `statfs` type for each listed magic number; macOS: an injected mount without `MNT_LOCAL`; Windows: a loopback SMB share mapped as a drive letter, which GitHub's runners allow, and its UNC path) | REQ-STO-0xx |
```

**Unresolved questions**, first bullet ("Does the lock of "One writer"
behave the same on Windows and Linux? ..."): delete it; "The lock" and
"Only SQLite opens these files" carry the answer.

Second bullet, whose suggested answer D7141-132 has since decided.
Current:

```text
- A library on a network file system? Suggested answer: refuse it at open,
  naming the file system type, since WAL and the lock need local file
  locks; the spike lists the network types each OS reports.
```

Proposed:

```text
- How do the app and the CLI read a mount's `MNT_LOCAL` flag on macOS and
  `GetDriveType` on Windows, which Node does not expose? Suggested
  answer: the scaffolding chooses between a small native module (a new
  dependency with its tool evaluation) and an OS tool run without a shell,
  with a test on each OS; a FUSE file system on Linux (`0x65735546`) is
  allowed, since its type does not say whether it is local.
```

## 8. Downloads

Only the spike kit, at the versions and SHA-256s of orchestrator
7141-65-spikes' kit file (`7141-65-spikes-kit.md`, "Versions", in
mission 7141-65's scratch; not committed; the pins themselves are
tracked in `spikes/kit/package-lock.json` on branch
`docs/7141-65-spike-runs`): on each
runner `npm ci` from `spikes/kit/package-lock.json` and Electron's
`install.js`, which checks the Electron zip against the `checksums.json`
in the npm tarball. Locally nothing was downloaded: the Electron binary
of the already installed kit was run, read-only. Node 26.13.1 came from
`actions/setup-node` with `.node-version`. Source files were read with
`gh api` (section 10), not installed.

## 9. Not run

- The packaged app's `utilityProcess` as holder, and the RunAsNode fuse
  turned off: Electron ran only as Node (`ELECTRON_RUN_AS_NODE=1`).
- Windows 11 (the runners are Windows Server 2025) and any arm64 runner;
  macOS other than one arm64 Mac running macOS 27.0.1.
- Antivirus or indexing load on Windows, which SQLite's retry exists for.
- Real network mounts: NFS, SMB or AFP on Linux and macOS; the lock and
  WAL over the Windows SMB share (only its types were read).
- The `f_type` numbers macOS gives network mounts; how much sooner than
  the measured bound Windows releases a killed holder's lock.
- The v1.9 cleanup rule's 60 s age check, the app's job queue, `--wait`
  and exit 4.
- Official Node binaries on macOS: the local Node links Homebrew's SQLite
  3.53.2, the runners' Node bundles 3.54.1.

## 10. Sources

Read in a browser (Chrome DevTools MCP) on 2026-12-09 unless marked:

- Node v26.13.1 Process, "Signal events" and `process.kill`:
  <https://nodejs.org/docs/v26.13.1/api/process.html>
- Node v26.13.1 File system, `fs.statfsSync` and `fs.StatFs`:
  <https://nodejs.org/docs/v26.13.1/api/fs.html>
- libuv File system operations, `uv_fs_statfs`:
  <https://docs.libuv.org/en/v1.x/fs.html>; Process handle,
  `uv_process_kill`: <https://docs.libuv.org/en/v1.x/process.html>
- Linux `statfs(2)`, man-pages 6.19:
  <https://man7.org/linux/man-pages/man2/statfs.2.html>
- macOS `statfs(2)`: `man 2 statfs` on macOS 27.0.1 (local manual page)
- Microsoft Learn, `GetDriveTypeW`:
  <https://learn.microsoft.com/en-us/windows/win32/api/fileapi/nf-fileapi-getdrivetypew>;
  `LockFileEx`:
  <https://learn.microsoft.com/en-us/windows/win32/api/fileapi/nf-fileapi-lockfileex>
- SQLite, How To Corrupt An SQLite Database File:
  <https://www.sqlite.org/howtocorrupt.html>; SQLite Over a Network:
  <https://www.sqlite.org/useovernet.html>
- Source read with `gh api` (sqlite.org's source browser showed a bot
  check, which was not attempted): `src/os_win.c` of `sqlite/sqlite` at
  tag `version-3.54.1` (`winLock`); `deps/uv/src/win/process.c` of
  `nodejs/node` at tags `v26.13.1` and `v24.23.0` (its `SIGKILL` case)
- Runs: <https://github.com/nobul-tech/viewsesh/actions/runs/48374542495>,
  <https://github.com/nobul-tech/viewsesh/actions/runs/48375186219>
- [RFC-0002](../../rfcs/0002-data-model-provenance-dedup.md) v1.10,
  "One writer", "Test plan", "Unresolved questions"; v1.12 on `main`
  (a6cf8b4) for section 7's quotes (review 4647-7)
- [Decision log](../decisions.md), D7141-132 (network file systems)

## 11. Verification

- **Reviewer**: 4647-7-rv-lock, an independent reviewer delegate of
  mission 7141-65-spikes that did not see the author's working notes or
  report; 2026-12-09.
- **Method**: the six job logs of runs 48374542495 and 48375186219,
  fetched again with `gh api .../actions/jobs/<job>/logs`, and the
  author's two local logs. Every `rep` line of `kill-latency.mjs` was
  recomputed (min, median, nearest-rank p95, max) and matched the
  script's own 32 `summary` lines; the case, owner and `statfs` lines were
  counted in all eight logs. The probes at `0358b533819e` were compared
  with the 7141-44 copies, and `src/os_win.c` at `version-3.54.1` and
  `deps/uv/src/win/process.c` at Node `v26.13.1` and `v24.23.0` read with
  `gh api`. The Node, libuv, man7, Microsoft Learn and SQLite pages of
  section 10 were read in a browser, where every quote was found word for
  word, and `man 2 statfs` and `otool -L` of the local Node on the same
  Mac. Section 7 was compared with RFC-0002 v1.12 and the decision log on
  `main` at a6cf8b4.
- **Counts**: 59 claims: 53 confirmed, 4 refuted, 2 unverifiable.
- Refuted, section 1, "Placeholders": section 5.2's output had left out
  its first two lines (`owner> owner held` and the work directory
  listing). v1.1 restores them and names the one excerpt, in 5.1.
- Refuted, section 4, `kill-latency.mjs` row: not every time counts from
  the kill. `heldTryMs` is timed before it, and `killCallMs` and
  `firstTryMs` each time one call (`spikes/lock/kill-latency.mjs` at
  `0358b533819e`); the row now says so.
- Refuted, section 5.1, Ubuntu 24.04 excerpt: run 48375186219 (job
  148557868136) printed `after SIGKILL of holder (4 ms)`; the `(2 ms)`
  line is from run 48374542495. Fixed to 4 ms.
- Refuted, section 5.4: the workflow's SMB step runs `fs-types.mjs` under
  Node only, so the share was not read under Electron's Node. The lead-in
  now says so; the value, 0, stands.
- Unverifiable, section 5.1, "22 of 22": the note does not say which
  lines were counted. The 16 `TRY:` lines, 4 `second-conn read err` lines
  and 2 `files at end` lines make 22 in each of the six runner logs, each
  as the case table shows.
- Unverifiable, section 10: that sqlite.org's source browser showed a bot
  check (not retried); the file was read from GitHub's `sqlite/sqlite`,
  as the note says.
- Completed, section 4: `bca9883f9ba4` also lacks the workflow's SMB
  step, which `0358b533819e` added; run 48374542495 has no SMB step.
- Brought to `main`: RFC-0002 v1.11 split REQ-SEC-068 into 068 and 090 to
  092, so the owner-lock cleanup is REQ-SEC-091 (finding 5, sections 4
  and 5.2), and REQ-STO-022 into 022, 037 and 038, so the one-second
  retries are REQ-STO-037 (section 6).
- Section 7 against v1.12: "The lock", "Local disks only", the test plan
  row and both Unresolved questions bullets match word for word. "Only
  SQLite opens these files" gained RFC-0012's `SearchIndex` clause and
  REQ-STO-049 in v1.12; the current text is now v1.12's and the proposal
  keeps the clause. D7141-132 decided the refusal of a library on a
  network file system after v1.0, and no RFC holds it yet; the proposed
  "Local disks only" text cites it. RFC-0002 says none of section 7's
  proposals already.
- Confirmed, among others: every cell of both latency tables, the earlier
  run's maxima, `notAcquiredWithin10s` 0 in all 24 runner and 8 local
  summaries, 1 to 7 tries on macOS and Linux, `attempts` 1 in all 160
  Windows kills, the `firstTryMs`, `acquiredMs` and kill-call ranges,
  every lock case and owner line in all eight logs, every `statfs` type,
  the environment table, the run and job IDs, commits and start times,
  and every quoted source.
