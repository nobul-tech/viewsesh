# Runner spikes for RFC-0013: flushes, temporary files and file trees

**Intent**: **Purpose**: Record what GitHub-hosted runners showed for the six
spikes that RFC-0013 ("Application files and logging") needs from research
7141-69 (sections 3, 6 and 9), and give, per spike, the text its result
proposes for RFC-0013. **Scope**: run 48409986532 of the throwaway workflow
on branch `docs/7141-74-spike-runs`, on synthetic data: S1 flush calls under
Node's permission model, S2 where `node:sqlite` puts its temporary files, S3
Windows ACLs, attributes, temporary directories and Windows Search, S4
macOS Time Machine and Spotlight, S5 Linux file systems, S6 the files
Electron 45.6.2 writes under the proposed layout. NOT the RFC itself
(mission 7141-74 writes it). NOT a decision. NOT the checks that need the
commander's machine (section 9). **Audience**: Mission
7141-74-files-logging-rfc, RFC-0013's design reviewers, and the agents that
build the paths module and the logger.

v1.2 (2026-12-09): mission 7141-74 labels the S6 dictionary download
inferred (doc review fef5-4's question). v1.1: doc review fef5-4 defined
assumptions A1 to A3, cited
RFC-0002, D7141-132 and D7141-135 in the proposed text, and named sections
3, 6 and 9 of research 7141-69 as the spikes' source; no value changed.
v1.0 (2026-12-09), mission fef5-1-runner-spikes for 7141-74-files-logging-rfc.

Conventions:

- **Labels**: **verified** (printed in a job log of run 48409986532),
  **documented** (read in the cited source on 2026-12-09), **inferred**
  (reasoned from verified facts, not run), **unknown**.
- **Quotes** from job logs are verbatim. Paths are the runners' own.
- **Jobs**: each result names its job; the links are in
  [Sources](#sources). Job names have the form `s1 s2 node <version>
  (<runner>)`, `s3 s4 s5 os probes (<runner>)` and `s6 electron
  (<runner>)`.
- **Assumptions** the mission set out to check: A1 Node's permission model
  refuses `fsync` (research 7141-69 section 3.4); A2 `SQLITE_TMPDIR` in a
  child's environment steers `node:sqlite`'s temporary files on macOS and
  Linux, and `TMP` does on Windows; A3 `windows-11-arm` runs Windows 11
  25H2, build 26200 (RFC-0008 "Supported platforms").
- **Proposed text** is this mission's wording for RFC-0013, never a
  decision. The commander's decisions D7141-127 to 135 (research 7141-69
  questions Q1 to Q9, answered "yes") are the frame it fits.

## 1. Summary

| Spike | Question | Answer | Assumption |
|-------|----------|--------|------------|
| S1 | Which flush calls work under `--permission`? | None. Every fsync and fdatasync form, `FileHandle.sync()` and `datasync()`, and every `flush: true` option fail with `ERR_ACCESS_DENIED` on Node 26.15.0 and 24.24.0 on all five runners; `renameSync` and `statfsSync` inside the grant work | A1 verified, wider than stated |
| S2 | Where do `node:sqlite`'s temporary files go? | macOS `$TMPDIR`; Linux `/var/tmp` (not `/tmp`); Windows `%TMP%`. `SQLITE_TMPDIR` or `TMPDIR` steer them on macOS and Linux, `TMP` on Windows (not `TEMP`, not `SQLITE_TMPDIR`); the deprecated pragma steers them everywhere; `temp_store = MEMORY` writes none | A2 verified |
| S3 | Windows ACL, attribute, `TMP`/`TEMP`, Windows Search | Node-created entries inherit `%LOCALAPPDATA%`'s three Full-control ACEs; `+I` is inherited two levels down; Node reads `TEMP`, PowerShell reads `TMP`; Windows 11 25H2's default crawl rules exclude `Users\*\AppData\` | A3 verified (build 26200, 25H2) |
| S4 | Time Machine exclusion and Spotlight on macOS 27.0.1 | `tmutil addexclusion` works without `-p` and covers items created later; the attribute written alone is also reported excluded; `.log` gets the RichText importer, `.jsonl` none; Spotlight is on | n/a |
| S5 | Linux file system of `/tmp` and `$HOME` | ext4 on both Ubuntu runners (`0xef53`); the 26.04 image masks `tmp.mount`, so stock 26.04's tmpfs `/tmp` is not shown | n/a |
| S6 | What Electron 45.6.2 writes under the layout | macOS and Windows: nothing outside `userData` and `sessionData` under the fresh roots. Linux: fontconfig, Mesa and NSS files under the XDG roots and `Crashpad/client_id`. macOS: `com.github.Electron.plist` in the real `~/Library/Preferences`. `Local State` lands in `sessionData` on all three, also with no window. Linux needs `--no-sandbox` for the unzipped build | n/a |

## 2. What ran

- **Workflow**: `.github/workflows/spike-7141-74.yml` on branch
  `docs/7141-74-spike-runs`, commit `635f08e4`
  (`635f08e44b3afb2b6d638a5ea9d1a11ade1897f43f533ba939f6605474a13e1f`),
  `permissions: contents: read`, Actions pinned by the commit SHAs `ci.yml`
  uses. Spike code: `spikes/7141-74/` on that branch, TypeScript run by
  Node's type stripping, plus shell and PowerShell steps in the workflow.
  Never merged; no pull request.
- **Run**: [48409986532][run], 18 jobs, all `success`, 2026-12-09 from
  21:30:54Z to 21:37:25Z. No job was cancelled or rerun.
- **Smoke test**: S1 and S2 ran first on the mission's Mac (Homebrew Node
  26.3.1); those results are not used below except in section 10.

Runners (image and version from each job's "Runner Image" group; the
Windows images changed between jobs of the same run):

| Runner label | Image, version | OS as the job printed it | Arch |
|--------------|----------------|--------------------------|------|
| `ubuntu-24.04` | ubuntu-24.04, 20261129.29.1 | `Ubuntu 24.04.5 LTS`, kernel `7.0.0-1020-azure` | x64 |
| `ubuntu-26.04` | ubuntu-26.04, 20261129.15.1 | `Ubuntu 26.04.1 LTS`, kernel `7.0.0-1020-azure` | x64 |
| `xcode-27` | xcode-27-arm64, 20261123.0387.2 | macOS `27.0.1`, build `26A434` | arm64 |
| `windows-2025` | windows-2025-vs2026, 20261129.326.1 (node jobs), 20261207.335.1 (os and electron jobs) | `Windows Server 2025 Datacenter`, `DisplayVersion=24H2`, `CurrentBuild=26100`, `UBR=33828` | x64 |
| `windows-11-arm` | windows-11-vs2026-arm64, 20261127.230.1 (node jobs), 20261207.238.1 (os job) | `ProductName=Windows 10 Enterprise`, `DisplayVersion=25H2`, `CurrentBuild=26200`, `UBR=9974` | arm64 |

Downloads (approved by RFI 7141-90; Electron also by D7141-069 and
D7141-070). Each went into the runner's tool cache or a new empty
directory under `$RUNNER_TEMP`; none entered a tracked file.

| What | Version | From | SHA-256 | Date |
|------|---------|------|---------|------|
| Node (setup-node) | 26.15.0 | `https://github.com/actions/node-versions/releases/download/26.15.0-48338673724/node-26.15.0-<os>-<arch>.tar.gz` (`.7z` on Windows) | of the installed executable: linux-x64 `8d6c23efd53826dd23137d83c44b504c0909357067947bfc3245513ad42027c6`; darwin-arm64 `01664f317e265db40aafb46abcc7c3800fda6f315a07349219d9041da0722e8b`; win32-x64 `0f5adbd4ce3862a1e2105a32f0eeef8343ce57292547ca2e41b2f82ffb86dc73`; win32-arm64 `f685d121a87ce4effdea6380a064e50f209f315d31894e32d65a425e9e52a971` | 2026-12-09 |
| Node (setup-node) | 24.24.0 | `https://github.com/actions/node-versions/releases/download/24.24.0-48338632632/node-24.24.0-<os>-<arch>.tar.gz` (`.7z` on Windows) | of the installed executable: linux-x64 `33a44002e9325102d5c6b62ded489d780fa5de598991538bc3c83187718ce48f`; darwin-arm64 `83f766c7d54f39f0f8f99bf6ae4364c1db505399c2fb270155d3d975d2789c37`; win32-x64 `48d1892809ac34d21aed7b21b3fbf6d6a4273b34a6637215e02f2d8fcefcb38e`; win32-arm64 `d195496fd982b3eb399836039a4e94a110c887aa500d33ac3e4c0a4f347de096` | 2026-12-09 |
| Electron | 45.6.2 | `https://github.com/electron/electron/releases/download/v45.6.2/electron-v45.6.2-darwin-arm64.zip` (121,036,836 bytes) | `6b09fcc666a880fa5431730b71c7cf4c8149b02603c025c2e827bc6f8a54f50d` | 2026-12-09T21:31:53Z |
| Electron | 45.6.2 | `.../electron-v45.6.2-linux-x64.zip` (124,039,516 bytes) | `4beccc1630912fadb849df005f950a19c521d2f4bac5be0627e3c70d665d0203` | 2026-12-09T21:31:27Z |
| Electron | 45.6.2 | `.../electron-v45.6.2-win32-x64.zip` (158,448,164 bytes) | `0aa6bf239dec143cff672ff7e86ff8c1d4ff27b6539f604758d0607403905290` | 2026-12-09T21:31:18Z |

The Electron script checked each zip against the release asset's digest,
read with `gh api repos/electron/electron/releases/tags/v45.6.2` on
2026-12-09 (release published 2026-12-08T16:38:42Z); the digests equal the
pins of mission 7141-67's spike. setup-node printed the archive URL but no
archive checksum, so the Node hashes above are of the executables it
installed. Every runner's Node reported `sqlite 3.54.1`. Electron 45.6.2
reported `node 24.23.0`.

## 3. S1: flush calls under Node's permission model

**Question.** Under `--permission` with `--allow-fs-read` and
`--allow-fs-write` granted on one scratch directory, which of the flush,
rename and statfs calls work, on Node 26.15.0 and 24.24.0?

**Method.** `s1-runner.ts` makes a new directory under the job's
`work/s1/` and runs `s1-probe.ts` in it twice: once as
`node --permission --allow-fs-read=<dir> --allow-fs-write=<dir>
s1-probe.ts <dir> permission`, once with no flags as the control, each in
its own new directory. Ten jobs: both Node versions on all five runners.

**Results** (verified; the ten jobs gave the same result for every call):

| Call | Under the model | Control |
|------|-----------------|---------|
| `process.permission.has` | read and write on the directory `true`, read on `os.tmpdir()` `false` | n/a |
| `fs.openSync(p, 'w')`, `writeSync`, `closeSync` | works | works |
| `fs.fsyncSync`, `fs.fsync` | `ERR_ACCESS_DENIED`: `fsync API is disabled when Permission Model is enabled.` | works |
| `fs.fdatasyncSync`, `fs.fdatasync` | `ERR_ACCESS_DENIED`: `fdatasync API is disabled when Permission Model is enabled.` | works |
| `FileHandle.sync()` | `ERR_ACCESS_DENIED`, the fsync message | works |
| `FileHandle.datasync()` | `ERR_ACCESS_DENIED`, the fdatasync message | works |
| `fs.writeFileSync(p, d, { flush: true })` | `ERR_ACCESS_DENIED`, the fsync message | works |
| `fs.appendFileSync(p, d, { flush: true })` | `ERR_ACCESS_DENIED`, the fsync message | works |
| `fs.promises.writeFile(p, d, { flush: true })` | `ERR_ACCESS_DENIED`, the fsync message | works |
| `fs.createWriteStream(p, { flush: true })` | `ERR_ACCESS_DENIED`, the fsync message | works |
| `fs.renameSync` within the directory | works | works |
| `fs.statfsSync(<dir>)` | works | works |
| `fs.statfsSync(os.tmpdir())` | `ERR_ACCESS_DENIED`, permission `FileSystemRead`: `Access to this API has been restricted. Use --allow-fs-read to manage permissions.` | works |

The fsync-family errors carry an empty `permission` field. `fs.statfsSync`
fields, control run of Node 26.15.0, on the job's directory (verified):

| Runner | `type` (hex) | `bsize` | `blocks` | `bfree` | `bavail` | `files` | `ffree` |
|--------|--------------|---------|----------|---------|----------|---------|---------|
| ubuntu-24.04 | 61267 (`0xef53`) | 4096 | 37815964 | 22085540 | 22081444 | 19529728 | 18396365 |
| ubuntu-26.04 | 61267 (`0xef53`) | 4096 | 37840252 | 22613346 | 22609250 | 18690560 | 17642449 |
| xcode-27 | 26 (`0x1a`) | 4096 | 49679360 | 11752274 | 11752274 | 471500530 | 470090960 |
| windows-2025 | 0 (`0x0`) | 4096 | 57667327 | 57605088 | 57605088 | 0 | 0 |
| windows-11-arm | 0 (`0x0`) | 4096 | 39321087 | 38501714 | 38501714 | 0 | 0 |

`os.tmpdir()` gave the same `type` on each runner: `/tmp` on Linux, the
`/var/folders/.../T` directory on macOS, `C:\Users\RUNNER~1\AppData\Local\Temp`
on Windows (on drive C:, while the job's directory is on D:).

**Against the question.** Pass: every call has a result on every runner
and version. A1 ("the permission model refuses fsync") is verified and is
wider than stated: the model refuses every flush path Node offers, the
promise and stream forms included. Nothing a process under the model can
call flushes a file.

**Proposed RFC-0013 text.**

> A process that runs under Node's permission model cannot flush a file:
> on Node 24.24.0 and 26.15.0, `fs.fsync`, `fs.fdatasync`, their `Sync`
> forms, `FileHandle.sync()`, `FileHandle.datasync()` and the
> `flush: true` option of `writeFile`, `appendFile`, their `Sync` and
> promise forms and `createWriteStream` each fail with
> `ERR_ACCESS_DENIED`, while `rename` inside a write grant works.
> viewsesh's writers (the logger, the settings writer, pending custody
> entries) write through one helper in `packages/core` that writes the
> file, tries to flush it, closes it and renames it into place. A flush
> refused with `ERR_ACCESS_DENIED` is logged once per process as a `warn`
> record and the write goes on unflushed; any other flush error fails the
> write. A file whose loss on power failure would lose evidence is
> written by a process outside the model. `fs.statfsSync(path)` needs a
> read grant on `path`.

## 4. S2: SQLite's temporary files

**Question.** Which directory receives `node:sqlite`'s temporary files, and
what steers them: `SQLITE_TMPDIR` or `TMPDIR` (macOS, Linux), `TMP` and
`TEMP` (Windows), `PRAGMA temp_store_directory`, or
`PRAGMA temp_store = MEMORY`?

**Method.** Node 26.15.0 on all five runners. For each variant,
`s2-runner.ts` makes a new empty directory X and starts `s2-child.ts` with
the variant's environment. The child builds 300,000 rows of
`hex(randomblob(512))` (1,024 characters of random hex text) in a file
database in its own directory, sets `PRAGMA cache_size = -512` and reads
`SELECT x FROM t ORDER BY x` (no index) to the end. The parent watches X,
`os.tmpdir()` and, on macOS and Linux, `/tmp` and `/var/tmp` (on Windows
the inherited `%TMP%` and `%TEMP%`) with `fs.watch` and a listing every
25 ms, and reads the child's open files: `/proc/<pid>/fd` every 25 ms on
Linux, `lsof -p <pid>` every 250 ms on macOS. The child prints
`process.resourceUsage().maxRSS` after the sort.

`sqlite_version()` was `3.54.1` on every runner. `PRAGMA compile_options`
included `TEMP_STORE=1`, `DEFAULT_CACHE_SIZE=-2000`,
`DEFAULT_WORKER_THREADS=0` and `MAX_WORKER_THREADS=8` on every runner (the
full list is in the `none` variant's lines of each job log).

**Results** (verified; the two Linux runners agree, and so do the two
Windows runners):

| Variant | macOS (xcode-27) | Linux (ubuntu-24.04, ubuntu-26.04) | Windows (windows-2025, windows-11-arm) |
|---------|------------------|------------------------------------|----------------------------------------|
| none | `$TMPDIR` (`/private/var/folders/5n/5t77mfb93jd7q8v9s6f0dn0m0000gn/T`): two `etilqs_*` files, seen by `fs.watch` and `lsof` | `/var/tmp`: no name in any listing; `fs.watch` reported `change` events named `#4919` and `#4920`, and `/proc` showed `/var/tmp/#4919 (deleted)` and `/var/tmp/#4920 (deleted)` (ubuntu-24.04) | `%TMP%` (`C:\Users\RUNNER~1\AppData\Local\Temp`): `etilqs_*` files visible in the listing while open |
| `SQLITE_TMPDIR=X` | X | X (`/proc`: `X/#4739053 (deleted)`, ubuntu-24.04) | `%TMP%`: ignored |
| `TMPDIR=X` (and no `SQLITE_TMPDIR`) | X | X | not run |
| `TMP=X`, `TEMP=X` | not run | not run | X |
| `TMP=X` only | not run | not run | X |
| `TEMP=X` only | not run | not run | `%TMP%`, not X |
| `PRAGMA temp_store_directory = 'X'` | accepted, reads back X; files in X | accepted, reads back X; files in X | accepted, reads back X; files in X |
| `PRAGMA temp_store = MEMORY` (reads back 2) | no file in X or any watched directory | no file | no file |

X was empty after every child exited. With no variable set, the Linux
runners' `TMPDIR` was unset: Node's `os.tmpdir()` was `/tmp` while SQLite
wrote to `/var/tmp`.

Peak resident memory of the child after the sort (`maxRSS`, KiB) and sort
time:

| Runner | none | `temp_store = MEMORY` |
|--------|------|-----------------------|
| xcode-27 | 87,824 KiB, 3,051 ms | 487,296 KiB, 1,344 ms |
| ubuntu-24.04 | 85,880 KiB, 1,694 ms | 397,008 KiB, 846 ms |
| ubuntu-26.04 | 87,160 KiB, 1,580 ms | 398,868 KiB, 849 ms |
| windows-2025 | 61,704 KiB, 2,876 ms | 382,976 KiB, 947 ms |
| windows-11-arm | 63,012 KiB, 2,517 ms | 383,420 KiB, 967 ms |

SQLite's documentation of `temp_store_directory` (documented,
[pragma page][sqlite-pragma]): it sets the process-wide
`sqlite3_temp_directory` variable, which no mutex protects; changing it
while another connection in the process is open is undefined; some OS
interfaces may ignore it; and "This pragma is deprecated and exists for
backwards compatibility only."

**Against the question.** Pass: every variant has a result on every runner.
A2 is verified: `SQLITE_TMPDIR` in a child's environment steers its
temporary files on macOS and Linux, and `TMP` does on Windows. Two
findings go beyond A2: Windows ignores `SQLITE_TMPDIR` and `TEMP`, and
Linux's default is `/var/tmp`, which no viewsesh setting names today.

**Proposed RFC-0013 text.**

> SQLite's temporary files (sort spills and transient indexes) can hold
> record text. Every process that opens a viewsesh database with
> `node:sqlite` is started by a parent that sets, in its environment, the
> process's own `work/<id>/` directory as `SQLITE_TMPDIR` and `TMPDIR`
> on macOS and Linux, and as both `TMP` and `TEMP` on Windows: SQLite
> 3.54.1 on Windows follows `TMP` and ignores `SQLITE_TMPDIR` and `TEMP`,
> while Node's `os.tmpdir()` follows `TEMP`. Without them SQLite writes to
> `$TMPDIR` on macOS, to `/var/tmp` on Linux when `TMPDIR` is unset, and
> to `%TMP%` on Windows. viewsesh does not use
> `PRAGMA temp_store_directory` (deprecated, process-wide and not
> thread-safe) and does not set `temp_store = MEMORY` by default (peak
> memory rose from 60 to 86 MiB to 374 to 476 MiB for a 300,000-row sort).
> A test runs a spilling sort in each such process and fails if a
> temporary file appears outside its `work/<id>/`.

## 5. S3: Windows

**Question.** (a) What ACL does a directory and file that Node creates under
`%LOCALAPPDATA%\nobul\viewsesh\` get, and is each entry inherited? (b) Is
the not-content-indexed attribute inherited by what Node creates below a
marked directory? (c) What do Node and PowerShell report as the temporary
directory in a child whose parent set `TMP` and `TEMP`? (d) On
`windows-11-arm`, is Windows Search running, and do its default crawl rules
exclude `AppData`?

**Runner account** (verified, both runners): `whoami` is
`<runner host>\runneradmin`, a member of `BUILTIN\Administrators`, with
`Mandatory Label\High Mandatory Level` and
`IsInRole(Administrator)=True`: an elevated administrator, not a standard
user. OS builds as in section 2: 26100.33828 (Windows Server 2025, 24H2)
and 26200.9974 (25H2).

**(a) ACLs** (verified, identical on both runners; `<user>` is
`<runner host>\runneradmin`). `%LOCALAPPDATA%\nobul` did not exist before
the step. `s3-fs.ts layout` created the directories with
`fs.mkdirSync(dir, { recursive: true, mode: 0o700 })` and the file with
`fs.writeFileSync(file, data, { mode: 0o600 })`.

| Path | `icacls` | `Get-Acl` `IsInherited` | Owner |
|------|----------|-------------------------|-------|
| `C:\Users\runneradmin\AppData\Local` | `NT AUTHORITY\SYSTEM:(OI)(CI)(F)`, `BUILTIN\Administrators:(OI)(CI)(F)`, `<user>:(OI)(CI)(F)` | `True` for all three | `BUILTIN\Administrators` |
| `...\Local\nobul` | the same three ACEs | `True` for all three | `BUILTIN\Administrators` |
| `...\Local\nobul\viewsesh` | the same three ACEs | `True` for all three | `BUILTIN\Administrators` |
| `...\nobul\viewsesh\probe.txt` | `NT AUTHORITY\SYSTEM:(F)`, `BUILTIN\Administrators:(F)`, `<user>:(F)` | `True` for all three | `BUILTIN\Administrators` |

The `mode` arguments left no trace in the ACL. `icacls` printed no `(I)`
flag on these lines, while `Get-Acl` reported every ACE inherited.

**(b) Attribute inheritance** (verified, identical on both runners).
`attrib +I <viewsesh>\index` exited 0; then `s3-fs.ts children` created a
file, a subdirectory and a file in it with Node:

| Path | `attrib` | `(Get-Item).Attributes` |
|------|----------|-------------------------|
| `index` | `I` | `Directory, NotContentIndexed` |
| `index\child.txt` | `A I` | `Archive, NotContentIndexed` |
| `index\sub` | `I` | `Directory, NotContentIndexed` |
| `index\sub\grandchild.txt` | `A I` | `Archive, NotContentIndexed` |

**(c) `TMP` and `TEMP` in a child** (verified, identical on both runners;
`a` and `b` are two new directories under the job's `work\s3c\`; pwsh
7.6.10):

| Parent sets | Node `os.tmpdir()` | pwsh `GetTempPath()` | Windows PowerShell `GetTempPath()` |
|-------------|--------------------|----------------------|------------------------------------|
| nothing (inherited) | `C:\Users\RUNNER~1\AppData\Local\Temp` | `C:\Users\runneradmin\AppData\Local\Temp\` | `C:\Users\runneradmin\AppData\Local\Temp\` |
| `TMP=a`, `TEMP=a` | `a` | `a\` | `a\` |
| `TMP=a`, `TEMP=b` | `b` | `a\` | `a\` |

**(d) Windows Search** (verified). `windows-11-arm`: `WSearch
Status=Running StartType=Automatic`, and this key holds `ItemCount 0x12`
and 18 rules:

```text
HKLM\SOFTWARE\Microsoft\Windows Search\CrawlScopeManager\Windows\SystemIndex\DefaultRules
```

The rules on user profiles (`<v>` is the volume prefix
`C:\[54855808-da2d-4e11-ae7d-b1012610268f]`):

| Rule | `URL` | `Include` |
|------|-------|-----------|
| 11 | `file:///<v>\Users\` | `0x1` |
| 7 | `file:///<v>\Users\*\AppData\` | `0x0` |
| 5 | `file:///<v>\Users\runneradmin\AppData\` | `0x0` |
| 4 | `file:///<v>\Users\Default\AppData\` | `0x0` |
| 1 | `file:///<v>\Users\*\AppData\Local\Temp\` | `0x0` |
| 0 | `file:///<v>\Users\*\AppData\Local\Microsoft\Windows\Temporary Internet Files\` | `0x0` |
| 6 | `file:///<v>\Users\runneradmin\MicrosoftEdgeBackups\` | `0x0` |

The other rules exclude `ProgramData\`, `ProgramData\Microsoft\Search\Data\`,
`Windows\`, `Windows.*\`, `Windows\*\temp\`, `Windows\CSC\`,
`*\$RECYCLE.BIN\`, `*\DfsrPrivate\` and `*\System Volume Information\`,
include `ProgramData\Microsoft\Windows\Start Menu\`, and include a
`winrt://` scope for the account's SID. `windows-2025` (run as well):
`WSearch Status=Stopped StartType=Disabled`, and the `DefaultRules` key
does not exist (`reg query` exit 1).

**Against the question.** Pass on (a) to (d). A3 is verified:
`windows-11-arm` runs 25H2, build 26200. On Windows 11 25H2's default
rules, `%LOCALAPPDATA%\nobul\viewsesh` is outside the index (rule 7). The
ACL was seen only under an elevated administrator (section 9).

**Proposed RFC-0013 text.**

> On Windows, viewsesh creates `%LOCALAPPDATA%\nobul\viewsesh` and
> everything below it with Node's `fs` and sets no ACL: each entry
> inherits `%LOCALAPPDATA%`'s entries (on the runners: SYSTEM,
> Administrators and the user, each Full control), and the `mode`
> arguments do not change the ACL. This is how RFC-0002 REQ-SEC-061 and
> REQ-SEC-068 hold on Windows (D7141-135, the commander's decision on the
> inherited profile ACL); viewsesh neither sets nor checks an ACL there.
>
> The main process marks `index\` and `work\` not to be content-indexed
> once, when it creates them (`attrib +I`, a child process the CLI does
> not start): files and directories created below a marked directory
> inherit the attribute. On Windows 11 25H2 the default Windows Search
> rules already exclude `C:\Users\*\AppData\`, so the attribute matters
> for a library the user places elsewhere.
>
> Every child process gets `TMP` and `TEMP` set to the same directory:
> Node's `os.tmpdir()` reads `TEMP`, while .NET, Windows PowerShell and
> SQLite read `TMP`. Node can return the inherited 8.3 short form
> (`C:\Users\RUNNER~1\...`) where .NET returns the long form, so the
> paths module never compares temporary paths as strings.

## 6. S4: macOS Time Machine and Spotlight

**Question.** On macOS 27.0.1 (`xcode-27`, as user `runner`, uid 501):
(a) does `tmutil addexclusion <dir>` without `-p` work, and does it cover
items created in the directory later? (b) does writing the exclusion
attribute alone exclude a directory? (c) which Spotlight importer does a
`.log` and a `.jsonl` file of the same JSON Lines text get? (d) is
Spotlight on?

**Results** (verified, job `s3 s4 s5 os probes (xcode-27)`):

- **(a)** `tmutil addexclusion "$base/excl"` exited 0 after 11 s
  (21:37:11.39Z to 21:37:22.55Z). `tmutil isexcluded` printed
  `[Excluded]  /Users/runner/work/_temp/s4/excl`. `xattr -l` printed
  `com.apple.metadata:com_apple_backup_excludeItem:
  bplist00_com.apple.backupd`; its bytes are a 61-byte binary property
  list holding the string `com.apple.backupd`. A file and a directory
  created in it afterwards printed `[Excluded]` too; the file carried no
  extended attribute of its own.
- **(b)** `xattr -w com.apple.metadata:com_apple_backup_excludeItem
  com.apple.backupd <dir2>` exited 0, and `tmutil isexcluded` printed
  `[Excluded]` with the attribute holding the plain text
  `com.apple.backupd`. Writing tmutil's own bytes with `xattr -wx` gave
  `[Excluded]` as well.
- **(c)** `.log`: `Imported '/Users/runner/work/_temp/s4/sample.log' of
  type 'com.apple.log' with plugIn
  /System/Library/Spotlight/RichText.mdimporter.` (29 attributes).
  `.jsonl`: `Imported '/Users/runner/work/_temp/s4/sample.jsonl' of type
  'dyn.ah62d4rv4ge80y65tr30a' with no plugIn.` (27 attributes).
- **(d)** `mdutil -s /` and `mdutil -s /System/Volumes/Data` each printed
  `Indexing enabled.`

**Against the question.** Pass on (a) to (d). `tmutil isexcluded` is the
evidence; no backup ran (section 9).

**Proposed RFC-0013 text.**

> On macOS the main process excludes `index/`, `work/` and the cache role
> from Time Machine once, when it creates each, with
> `tmutil addexclusion <dir>` (no `-p`, no administrator rights), run in
> the background because it took 11 s on a CI runner; items created inside
> later are reported excluded. The CLI, which starts no child process,
> leaves this to the app. Product log files are JSON Lines named `*.jsonl`:
> Spotlight extracts the text of a `.log` file with its RichText importer
> and has no importer for `.jsonl`.

## 7. S5: Linux file systems

**Question.** On `ubuntu-24.04` and `ubuntu-26.04`, what file system holds
`/tmp` and `$HOME`, by `findmnt`, `stat -f` and Node's
`fs.statfsSync().type`?

**Results** (verified; `$HOME` is `/home/runner`, `TMPDIR` unset):

| Path | `findmnt -no FSTYPE,OPTIONS` | `findmnt -T` target, type | `stat -f -c %T` | `statfsSync().type` |
|------|------------------------------|---------------------------|-----------------|---------------------|
| `/tmp` | no output (not a mount point) | `/`, `ext4` | `ext2/ext3` | `0xef53` |
| `$HOME` | no output (not a mount point) | `/`, `ext4` | `ext2/ext3` | `0xef53` |
| `/var/tmp` | no output (not a mount point) | `/`, `ext4` | `ext2/ext3` | `0xef53` |
| `$RUNNER_TEMP` | no output (not a mount point) | `/`, `ext4` | `ext2/ext3` | `0xef53` |

Both runners gave the same values; the step printed its own fallback text
where `findmnt` printed nothing. The root's options were:

```text
rw,relatime,discard,journal_async_commit,nobarrier,errors=remount-ro,commit=30,data=writeback
```

`systemctl is-enabled tmp.mount`: `not-found` on ubuntu-24.04, `masked` on
ubuntu-26.04 (inactive on both).

**Against the question.** Pass for the runners. The ubuntu-26.04 image
masks `tmp.mount`, so this run does not show the tmpfs `/tmp` that stock
Ubuntu 26.04 mounts (research 7141-69 section 3.3); that check stays open
(section 9).

**Proposed RFC-0013 text.**

> On Linux `fs.statfsSync(path).type` gives the file-system type that
> `stat -f` reports (`0xef53`, which `stat` names `ext2/ext3`, for ext4 on
> Ubuntu 24.04 and 26.04), so the paths module can refuse a library on a
> network file system (D7141-132, the commander's decision on network file
> systems) by that number, with the list of network types taken from the
> kernel's `linux/magic.h` when the check is built. On macOS `type` was 26
> (`0x1a`) and on Windows 0, with `files` 0, so those OSes need another
> check. No viewsesh file goes to `/tmp`, which is RAM on a stock Ubuntu
> 26.04.

## 8. S6: Electron 45.6.2's file tree

**Question.** With fresh `HOME`, `APPDATA`, `LOCALAPPDATA`, `XDG_*` and
`TMPDIR`/`TMP`/`TEMP` under the job's workspace, and a main script that
sets the app name, `userData` and `sessionData` as the proposed layout says
before `ready`, what does Electron create, where, and does anything land
outside those two directories? Runs: r1 (one hidden `BrowserWindow` on a
`data:` page, quit after 5 s), r2 (no window, quit when `whenReady`
resolves, as `--cli` mode would), r3 (r1 plus
`webContents.forcefullyCrashRenderer()`).

**Method.** `s6-runner.ts` gives each run new roots under
`$GITHUB_WORKSPACE/s6-roots/<run>/`, starts Electron on `s6-app/` (package
name `viewsesh`), waits 3 s after it exits, lists every entry under the
roots with sizes, and compares top-level entries of the real profile
directories before and after. The main script creates `userData` and
`sessionData` with mode 0700, sets them, calls
`app.requestSingleInstanceLock()` (it returned `true` in every run) and
never calls `app.getPath('logs')` or `crashReporter.start()`. On Linux the
whole runner ran under `xvfb-run -a`, and r1 ran first with Chromium's
sandbox on.

| Runner | `userData` | `sessionData` |
|--------|------------|---------------|
| xcode-27 | `<HOME>/Library/Application Support/viewsesh` | `<HOME>/Library/Caches/viewsesh/chromium` |
| windows-2025 | `<LOCALAPPDATA>\nobul\viewsesh` | `<LOCALAPPDATA>\nobul\viewsesh\cache\chromium` |
| ubuntu-24.04 | `<XDG_CONFIG_HOME>/viewsesh` | `<XDG_CACHE_HOME>/viewsesh/chromium` |

**Results** (verified):

| Runner, run | Exit | Entries, bytes | Outside `userData` and `sessionData` | Flagged names |
|-------------|------|----------------|---------------------------------------|---------------|
| ubuntu-24.04, r1 with sandbox | `SIGTRAP` after 241 ms | 8 (the empty roots), 0 | none | none |
| ubuntu-24.04, r1 `--no-sandbox` | 0 | 121, 4,248,086 | `<XDG_CACHE_HOME>/fontconfig/` (7 caches, `CACHEDIR.TAG`); `<XDG_CACHE_HOME>/mesa_shader_cache/` (`index` 1,310,728 bytes); `<XDG_DATA_HOME>/pki/nssdb/` (`cert9.db`, `key4.db`, `pkcs11.txt`) | `userData/Crashpad/client_id` (36 bytes); `sessionData/Local State` (57) |
| ubuntu-24.04, r2 `--no-sandbox` | 0 | 29, 114,717 | `<XDG_CACHE_HOME>/fontconfig/` | `userData/Crashpad/client_id`; `sessionData/Local State` |
| ubuntu-24.04, r3 `--no-sandbox` | 0 | 121, 4,248,086 | as r1 | as r1 |
| xcode-27, r1 | 0 | 92, 7,662,653 | none under the roots | `sessionData/Local State` (57) |
| xcode-27, r2 | 0 | 21, 57 | none under the roots | `sessionData/Local State` |
| xcode-27, r3 | 0 | 92, 7,662,653 | none under the roots | `sessionData/Local State` |
| windows-2025, r1 | 0 | 98, 2,940,726 | none | `sessionData\Local State` (490) |
| windows-2025, r2 | 0 | 25, 557,914 | none | `sessionData\Local State` |
| windows-2025, r3 | 0 | 98, 2,940,724 | none | `sessionData\Local State` |

Details (verified):

- **Linux sandbox.** With the sandbox on, Electron aborted with
  `FATAL:sandbox/linux/suid/client/setuid_sandbox_host.cc:172] The SUID
  sandbox helper binary was found, but is not configured correctly.`,
  asking for `chrome-sandbox` "owned by root" with "mode 4755".
  `kernel.apparmor_restrict_unprivileged_userns = 1` on the runner.
- **Crashpad.** On Linux, `userData/Crashpad/client_id` appeared in r1,
  r2 and r3 although nothing called `crashReporter.start()`; no dump file
  appeared anywhere after r3's renderer crash. macOS and Windows created
  no `Crashpad` directory, and `C:\Users\runneradmin\AppData\Local\CrashDumps`
  did not change.
- **No `logs/` and no `electron_debug.log`** on any runner. No
  `Singleton*` file or `lockfile` remained after exit, and the fresh
  temporary directory was empty after every run.
- **r3** reported `render-process-gone` with `reason` `crashed` on Linux
  and Windows and `killed` on macOS, `exitCode` 2 on all three; each app
  then quit with exit 0.
- **Spelling dictionary.** On Linux r1 and r3,
  `sessionData/Dictionaries/en-US-10-2.bdic` (451,982 bytes) appeared, as
  the spike left spellcheck at Electron's default. That it was downloaded
  is inferred: the run recorded no network request, and research 7141-69
  section 11 says Electron downloads dictionaries on Linux by default.
  macOS and Windows created no `Dictionaries` directory.
- **`app.getPath`.** Linux: `home`, `appData` and `temp` followed the
  fresh `HOME`, `XDG_CONFIG_HOME` and `TMPDIR`. macOS: `home`
  `/Users/runner`, `appData` `/Users/runner/Library/Application Support`
  and `temp` `/var/folders/5n/5t77mfb93jd7q8v9s6f0dn0m0000gn/T/`: the real
  ones. Windows: `home` `C:\Users\runneradmin` and `appData`
  `C:\Users\runneradmin\AppData\Roaming` (real), `temp` the fresh `TMP`.
- **Real profile.** macOS r1 added `com.github.Electron.plist` to the real
  `~/Library/Preferences`, and r2 and r3 changed it; other changed entries
  there and in `$TMPDIR` belong to macOS services (`com.apple.*`) and
  cannot be tied to the app. Windows and Linux: no change in the real
  profile directories watched.

**Against the question.** Pass: all nine runs (and the Linux sandbox probe)
have results. The layout holds on macOS and Windows under the fresh roots;
Linux and macOS each add files outside it that the layout must name.
`--no-sandbox` is needed for the unzipped Linux build on ubuntu-24.04.

**Proposed RFC-0013 text.**

> The main process sets the app name, creates `userData` and
> `sessionData` and sets both before `ready`, as the table says; Electron
> 45.6.2 then writes `Local State` and Chromium's caches under
> `sessionData` on macOS, Windows and Linux, in `--cli` mode too, where no
> window opens. The table also lists the files viewsesh's processes cause
> but viewsesh does not write: on Linux `$XDG_CACHE_HOME/fontconfig/`,
> `$XDG_CACHE_HOME/mesa_shader_cache/`, `$XDG_DATA_HOME/pki/nssdb/` and
> `<userData>/Crashpad/client_id` (created without
> `crashReporter.start()`); on macOS `~/Library/Preferences/<bundle
> id>.plist` in the real home. The file-tree probe allows these by name
> and fails on any other path outside the table. The resolver takes its
> inputs from the environment and `os.homedir()`, in the app and the CLI
> alike, because on macOS and Windows `app.getPath('home')` and
> `app.getPath('appData')` (and on macOS `temp`) ignore `HOME`, `APPDATA`
> and `TMPDIR`. On Linux the release package installs `chrome-sandbox`
> owned by root with mode 4755; CI runs the unzipped build with
> `--no-sandbox`. Spellcheck stays off (RFC-0001 REQ-SEC-001): left on,
> Electron on Linux downloaded a dictionary into `sessionData` within
> 5 s.

## 9. Not run, and why

The first two need the commander's machine and the third a packaged
build; the others need a setup the runners lack, or a later run:

- **Windows 11 x64 26H2: Windows Search exclusions.** No GitHub-hosted
  runner runs 26H2; `windows-11-arm` is 25H2 on arm64, and
  `windows-2025` has Windows Search disabled.
- **A real non-administrator Windows 11 profile's ACL.** Both runners run
  as an elevated member of Administrators; the ACL a standard user's
  `%LOCALAPPDATA%` passes down is unknown.
- **Squirrel's install layout**: the package ID Electron Forge makes for
  viewsesh and what Squirrel writes under `%LOCALAPPDATA%`; no packaged
  build exists yet.
- **A Time Machine backup** honouring the exclusion: the runner has no
  backup destination; only `tmutil isexcluded` was read.
- **Stock Ubuntu 26.04's tmpfs `/tmp`**: the runner image masks
  `tmp.mount`.
- **A main-process crash** with the crash reporter off (whether Crashpad,
  whose `client_id` exists on Linux, writes a dump), and whether Crashpad
  pre-empts Windows Error Reporting.
- **S1 and S2 inside Electron's utility process** (Node 24.23.0), and S6
  on `windows-11-arm` and `ubuntu-26.04`: not in this mission's runner
  list.
- **A network file system**: no NFS or SMB mount on the runners, so the
  `statfs` values for one are unknown.

## 10. Observations outside the spikes

- **Homebrew Node 26.3.1** on the mission's Mac (smoke test, log not
  committed) let `FileHandle.sync()`, `FileHandle.datasync()` and
  `fs.promises.writeFile({ flush: true })` through under the model, where
  the official 26.15.0 refused them. Inferred: a release between the two
  closed the gap; a test of the flush helper should run on the pinned
  Node, not a system one.
- **`ProductName`** in the Windows 11 runner's registry reads
  `Windows 10 Enterprise` for build 26200 (25H2); a platform check reads
  `CurrentBuild`, not `ProductName`.
- **Runner images moved within one run** (two windows-2025 and two
  windows-11-arm image versions), so a platform job records the image
  version it ran on.
- **Electron downloads a spelling dictionary on Linux** when spellcheck is
  left on, a network call the product must not make (D7141-024);
  RFC-0001 REQ-SEC-001's network test (REQ-SEC-010) can use this as its
  must-fail case.

## Sources

Job logs of run [48409986532][run] (all read with `gh api
repos/nobul-tech/viewsesh/actions/jobs/<id>/logs` on 2026-12-09):

| Job | Link |
|-----|------|
| s1 s2 node 26.15.0 (ubuntu-24.04) | <https://github.com/nobul-tech/viewsesh/actions/runs/48409986532/job/148682607095> |
| s1 s2 node 26.15.0 (ubuntu-26.04) | <https://github.com/nobul-tech/viewsesh/actions/runs/48409986532/job/148682607177> |
| s1 s2 node 26.15.0 (xcode-27) | <https://github.com/nobul-tech/viewsesh/actions/runs/48409986532/job/148682606905> |
| s1 s2 node 26.15.0 (windows-2025) | <https://github.com/nobul-tech/viewsesh/actions/runs/48409986532/job/148682607137> |
| s1 s2 node 26.15.0 (windows-11-arm) | <https://github.com/nobul-tech/viewsesh/actions/runs/48409986532/job/148682607072> |
| s1 s2 node 24.24.0 (ubuntu-24.04) | <https://github.com/nobul-tech/viewsesh/actions/runs/48409986532/job/148682607229> |
| s1 s2 node 24.24.0 (ubuntu-26.04) | <https://github.com/nobul-tech/viewsesh/actions/runs/48409986532/job/148682606888> |
| s1 s2 node 24.24.0 (xcode-27) | <https://github.com/nobul-tech/viewsesh/actions/runs/48409986532/job/148682607041> |
| s1 s2 node 24.24.0 (windows-2025) | <https://github.com/nobul-tech/viewsesh/actions/runs/48409986532/job/148682607031> |
| s1 s2 node 24.24.0 (windows-11-arm) | <https://github.com/nobul-tech/viewsesh/actions/runs/48409986532/job/148682606985> |
| s3 s4 s5 os probes (ubuntu-24.04) | <https://github.com/nobul-tech/viewsesh/actions/runs/48409986532/job/148682607060> |
| s3 s4 s5 os probes (ubuntu-26.04) | <https://github.com/nobul-tech/viewsesh/actions/runs/48409986532/job/148682607016> |
| s3 s4 s5 os probes (xcode-27) | <https://github.com/nobul-tech/viewsesh/actions/runs/48409986532/job/148682607272> |
| s3 s4 s5 os probes (windows-2025) | <https://github.com/nobul-tech/viewsesh/actions/runs/48409986532/job/148682607051> |
| s3 s4 s5 os probes (windows-11-arm) | <https://github.com/nobul-tech/viewsesh/actions/runs/48409986532/job/148682606897> |
| s6 electron (ubuntu-24.04) | <https://github.com/nobul-tech/viewsesh/actions/runs/48409986532/job/148682607074> |
| s6 electron (xcode-27) | <https://github.com/nobul-tech/viewsesh/actions/runs/48409986532/job/148682607079> |
| s6 electron (windows-2025) | <https://github.com/nobul-tech/viewsesh/actions/runs/48409986532/job/148682606450> |

Other sources:

- Spike code and workflow: branch `docs/7141-74-spike-runs`, commit
  `635f08e4`, `spikes/7141-74/` and
  `.github/workflows/spike-7141-74.yml`.
- Electron 45.6.2 release assets and digests: `gh api
  repos/electron/electron/releases/tags/v45.6.2`, read 2026-12-09.
- SQLite pragmas, `temp_store_directory` and `temp_store`: read in a
  browser on 2026-12-09 ([pragma page][sqlite-pragma]).
- [Research 7141-69](7141-69-paths-logging.md), sections 3, 6 and 9: the
  layout and the spike list.
- [Research 7141-32](7141-32-node-perm-spike.md): the earlier permission
  model spike on Node 26.3.1.

[run]: https://github.com/nobul-tech/viewsesh/actions/runs/48409986532
[sqlite-pragma]: https://www.sqlite.org/pragma.html
