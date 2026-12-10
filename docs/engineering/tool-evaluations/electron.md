# Tool evaluation: Electron

**Intent**: **Purpose**: Record the `/tool-eval` evaluation of Electron for
viewsesh, approved at the Phase 2 gate (D7141-069), so the pull request that
adds it can cite this record (REQ-SEC-151). **Scope**: the npm package
`electron`: the 45 line (stable) and the 46 line (beta today, the
planned upgrade), with the Chromium, Node and SQLite each bundles and what
`node:sqlite` offers there (RFC-0001 REQ-STO-005). NOT the fuses library
([electron-fuses.md](electron-fuses.md)). NOT the ASAR library
([electron-asar.md](electron-asar.md)). NOT the packagers
([electron-forge.md](electron-forge.md),
[electron-builder.md](electron-builder.md)). NOT Node's permission model
([spike 7141-32](../../research/7141-32-node-perm-spike.md)). **Audience**: The
commander, the scaffolding mission and the dependency's PR reviewers.

v1.0 (2026-12-09), mission 7141-31-stack-eval (delegate 8097-1-electron).
v1.1 (2026-12-09), mission 7141-42-record-fixes (delegate
c324-3-forge-electron): the Phase 2 test drops the 45.2.3 run (D7141-070)
and skips the 46 run until Electron 46 is stable; section "Phase 2 result"
records mission 7141-40's 45.6.2 run. Then delegate c324-18-ff-electron:
REQ-SEC-151 as RFC-0004 v1.6 words it, RFC-0001 v1.7's 45.6.2, the
repository's `min-release-age` (RFC-0008 v1.1) in the install command, and
the update process in Electron's role.
v1.2 (2026-12-10), mission 305f-7-records-v2: "Fit with viewsesh" names
the CLI's Node floor as 24.24.0, the release `.github/tool-pins.json`
names (D7141-112), in place of 24.15, and says REQ-STO-005, not
REQ-CLI-006, covers Electron's own Node (session commander's ruling).
v1.3 (2026-12-10), independent doc review 305f-7-docrev3-eb: the "Node
floor" bullet says `.github/tool-pins.json` arrives with pull request #47,
cites RFC-0001 v1.18 (where REQ-CLI-006 holds under plain Node), and says
packaged `--cli` mode runs on Electron's Node, below the floor.

Status: approved by the commander on 2026-12-09 (D7141-069), at the version
this record pins: 45.6.2, under D7141-070. Phase 2 test: run by mission
7141-40 on macOS arm64 on 2026-12-09 at 45.6.2, passed; not run on Windows
or Linux, and the 46 run waits for a stable 46 (section "Phase 2 result").

## Summary

| Field | Value |
|-------|-------|
| Packages | `electron` (its dependencies `@electron/get`, `@electron-internal/extract-zip` and `@types/node` come with it) |
| Role in viewsesh | Desktop shell (D7141-046; RFC-0001 "Versions and patches"); its bundled Node runs the core and `node:sqlite` (REQ-STO-005); `utilityProcess` runs the store, parse and update processes (RFC-0002 "SQLite limits", RFC-0010 "Process"); `autoUpdater` applies verified updates where RFC-0010 gives an automatic route; `webUtils.getPathForFile` resolves dropped files (REQ-SEC-015) |
| Latest stable | 45.6.2, published 2026-12-08 (npm `latest`); 46.0.0-beta.1, published 2026-12-07 (npm `beta`) |
| Eligible today (REQ-SEC-151) | 45.2.3, published 2026-11-04 (the newest stable at or before the 2026-11-09 cut-off); 45.6.2 under D7141-070, the security-fix exception RFC-0004 v1.6 writes into REQ-SEC-151 |
| Licence | MIT (npm and repository agree) |
| Publisher | GitHub `electron` (Organization); npm maintainers: 2 (`electronhq`, `electron-nightly`) |
| Adoption | 14,515,689 npm downloads in 2026-12-01..07; 124,378 GitHub stars |
| Activity | last release 2026-12-08 (45.6.2); repository last pushed 2026-12-09; archived: no |
| Advisories | None affecting 45.2.3, 45.6.2 or 46.0.0-beta.1 (both sources; see Advisories) |
| Platforms | macOS 13 and later, Windows 10 and later, Linux; x64 and arm64 on each |
| Hard blocks | none |
| Yellow flags | none under the criteria; two notes in Flags (no npm provenance attestation; binary downloaded on first run) |
| Verdict | recommend; pin 45.6.2 (D7141-070 answers RFI 8097-1-1 with a security-release exception to REQ-SEC-151) |

## Evaluation

### Provenance

The repository is `electron/electron`, owned by the `electron` GitHub
organization, MIT, not archived. The npm package is published by the npm
user `electron-nightly` (maintainers `electronhq` and `electron-nightly`).
The registry signs the tarball (`dist.signatures` present), but the
package carries no npm provenance attestation (`dist.attestations`
absent for 45.2.3, 45.6.2 and 46.0.0-beta.1).

The package holds no binary. Since Electron 42 it has no install script:
the registry manifests of 42.11.18 to 46.0.0-beta.1 declare no `scripts`,
while 41.10.7 and earlier declare `"postinstall": "node install.js"`. The
Electron 42 breaking-changes entry says the binary is now downloaded "the
first time that its main `bin` script is run", so Electron works "with
the npm `--ignore-scripts` flag", and `install-electron` "contains the
exact same code from the former `postinstall` script". `install.js` (at
tag v45.6.2) downloads the platform zip with `@electron/get` from the
GitHub release of that exact version and checks it against the SHA-256
values in the package's own `checksums.json`, unless
`electron_use_remote_checksums` is set. `index.js` runs the same download
when the binary is missing at first `require('electron')`.

### Versions and support

| Line | Version | Published (npm) | Chromium | Node | V8 | Support |
|------|---------|-----------------|----------|------|----|---------|
| 45 | 45.2.3 (eligible today) | 2026-11-04 | 156.0.8078.80 | 24.22.2 | 15.6.75.27 | stable since 2026-10-20; end of life Apr 27, 2027 (tentative) |
| 45 | 45.6.2 (npm `latest`) | 2026-12-08 | 156.0.8078.129 | 24.23.0 | 15.6.75.95-electron.23d08d86105e8756 | as above |
| 46 | 46.0.0-beta.1 (npm `beta`) | 2026-12-07 | 160.0.8195.11 | 26.14.0 | 16.0.141-electron.f1994a41713a7baf | stable Jan 5, 2027, end of life Jun 22, 2027 (both tentative) |

Electron supports "the latest 3 stable releases" (electron-timelines
page). Every 45 release after 45.2.3 carries Chromium updates or
backported upstream fixes: 45.3.0, 45.3.2, 45.4.1 and 45.6.1 each list
"Backported fixes from upstream" Chromium and V8 (and other components),
and 45.3.1 stops trusting revoked eMudhra intermediates. Pinning 45.2.3
leaves those five weeks of fixes out.

That is the conflict RFI 8097-1-1 named when v1.0 was written:
REQ-SEC-151 (RFC-0004 v1.5) refused any version younger than 30 days,
while RFC-0001 asks for a security release within 14 days of each
Electron security patch. Under REQ-SEC-151 as v1.5 wrote it, the
scaffolding would pin 45.2.3 and could not take 45.6.2 before 2027-01-07;
Electron 46.0.0 (stable Jan 5, 2027) would become eligible on 2027-02-04,
before 45 reaches end of life.

D7141-070 grants the exception RFI 8097-1-1 suggested, and RFC-0004 v1.6
writes it into REQ-SEC-151: a patch or minor release of an
already-approved package, in the same major version and from the same
publisher, may be younger than 30 days when its advisory or release notes
name a security fix that the pull request cites. So the scaffolding PR
pins 45.6.2 with `--save-exact` and cites the advisory or release notes
that name its security fix. Electron 46 is the planned upgrade (RFC-0001,
"When does the app move to Electron 46?"), not a pin.

### Bundled Node and SQLite (REQ-STO-005)

| Electron | Chromium | Node | SQLite | FTS5 | Contentless delete | JSONB | WAL |
|----------|----------|------|--------|------|--------------------|-------|-----|
| 45.2.3 | 156.0.8078.80 | 24.22.2 | 3.53.4 | yes | yes | yes | yes |
| 45.6.2 | 156.0.8078.129 | 24.23.0 | 3.54.1 | yes | yes | yes | yes |
| 46.0.0-beta.1 | 160.0.8195.11 | 26.14.0 | 3.54.1 | yes | yes | yes | yes |

How each cell was found:

- Node: the `node_version` in Electron's `DEPS` at the release tag, and the
  release page of the same version.
- SQLite: `SQLITE_VERSION` in `deps/sqlite/sqlite3.h` at the bundled Node
  tag.
- Build options: Electron builds Node with GN. Node's
  `deps/sqlite/unofficial.gni`, at each of the three Node tags, defines
  `SQLITE_ENABLE_FTS5` (also `FTS3`, `RTREE`, `SESSION`, `DBSTAT_VTAB`,
  `MATH_FUNCTIONS` and others), and `node.gni` keeps
  `node_use_sqlite = true` and `node_shared_sqlite = false`.
- Electron's changes: its `BUILD.gn` and `build/args` files name no SQLite
  option. Its Node patches at each tag touch SQLite only to adapt
  `node_sqlite.cc` to V8 API changes and, in one patch, to add two casts
  in `sqlite3.c` that silence sign-compare warnings, "preserving
  behavior".
- Contentless delete needs SQLite 3.43.0 or later and JSONB 3.45.0 or
  later; every version above meets both, and `sqlite3.c` at each Node tag
  holds the `contentless_delete` option and the JSONB functions.
- WAL: the only `SQLITE_OMIT_WAL` define in `sqlite3.c` sits under
  `SQLITE_OS_KV`, the key-value VFS, which no option above enables.

Runtime proof exists for the 45.6.2 row on macOS arm64 only: mission
7141-40's Phase 2 run (section "Phase 2 result"), after research 7141-4's
probe in Electron 45.6.1 (Node 24.23.0, SQLite 3.54.1) with FTS5, JSONB and
WAL working. The table is otherwise built from source. Windows and Linux
are left to RFC-0001's capability test on the CI matrix, and the 46 line
to that test and the Phase 2 test below once 46 is stable.
`node:sqlite` is "Stability: 1.2 - Release candidate" in the Node 24.22.2
and 26.14.0 docs.

### Advisories

GitHub Advisory Database,
`gh api /advisories?ecosystem=npm&affects=electron` at 2026-12-09T00:55Z:
79 advisories, the newest published 2026-10-23. None has a range that
holds 45.2.3, 45.6.2 or 46.0.0-beta.1. GHSA-6h98-cf9g-vmg2 shows no
range for the lowercase package name; it affects "Electron" 1.7.0 to
1.7.5 only.

Repository advisories,
`gh api repos/electron/electron/security-advisories` at the same time: 75.
Five were published on 2026-11-30 and are missing from the database
query: GHSA-xg9c-2ch6-w8pq, GHSA-9qg3-w338-qgj3, GHSA-9vrx-2w5f-5mw4,
GHSA-5q23-9fhh-mfv4 and GHSA-296p-m29w-w257 ("ASAR integrity validation
can be bypassed on macOS"). All five are fixed in 45.1.0 or earlier on the
45 line, so none affects the versions above. Two repository entries match
by range only:

- GHSA-vv43-5jgx-7qv8 (Squirrel.Mac update race, medium): the repository
  copy lists an open range `>= 40.0.0-alpha.1` with no patched version,
  while its text names fixed versions 42.0.0-beta.2, 41.10.5 and 39.8.10
  and the database copy bounds that range at `< 41.10.5`. It applies only
  to apps that ship Squirrel.Mac auto-updates. viewsesh v0.1 ships none:
  RFC-0001 bars `autoUpdater` outside RFC-0010's install module
  (REQ-SEC-009), and RFC-0010 (D7141-061) keeps macOS on the notify
  route until builds are signed.
- GHSA-2hfc-r8fq-92h7: a workflow in Electron's own repository, not the
  npm package.

### Platforms

The README at tags v45.6.2 and v46.0.0-beta.1: "Each Electron release
provides binaries for macOS, Windows, and Linux": macOS Ventura and up
(Intel and Apple silicon), Windows 10 and up (`x64` and `arm64`), Linux
`x64` and `arm64`, "built on Ubuntu". Electron 44 removed macOS 12 and
the 32-bit Windows (`ia32`) and 32-bit ARM Linux (`armv7l`) builds
(breaking-changes page). This covers D7141-004 on x64 and arm64, and
every platform D7141-059 supports (RFC-0008 v1.1, "Supported platforms").

### Fit with viewsesh

- D7141-046 chooses Electron; RFC-0001 v1.7 "Versions and patches" names
  45.6.2 (Node 24.23, Chromium 156; pinned under D7141-070), moving to 46
  when it is stable.
- Node floor: REQ-CLI-006 sets the CLI's floor under plain Node, the
  release `.github/tool-pins.json` names (pull request #47, open when
  written): 24.24.0 (D7141-112; RFC-0001 v1.18, "Versions and patches").
  In packaged `--cli` mode the CLI runs on Electron 45.6.2's own Node,
  24.23.0, below that floor until an Electron release carries 24.24.0 or
  later; REQ-STO-005 covers it, running the core under the bundled
  Electron Node.
- REQ-STO-005: see the table above.
- REQ-SEC-015: `webUtils.getPathForFile(file)` exists (renderer and
  preload); for a `File` "constructed in JS and is not backed by a file on
  disk an empty string is returned". Whether it returns a dropped
  directory's path is the REQ-UI-001 spike.
- RFC-0002 "SQLite limits": `utilityProcess.fork` is a main-process API
  with `execArgv`, `env`, `stdio` and `serviceName` options.
- REQ-SEC-014 and D7141-040: all six fuses exist
  ([electron-fuses.md](electron-fuses.md)). The fuses page says that with
  RunAsNode off, "child_process.fork throws". RFC-0002 v1.6 (after spike
  7141-32) therefore runs the parse process as a `utilityProcess` in the
  packaged `--cli` mode, and with `child_process.fork` only under plain
  Node. The packaging test should ingest a foreign SQLite store through the
  `viewsesh` launcher to prove it.
- REQ-SEC-060 on Electron 46: "`utilityProcess` `child.kill()` no longer
  force-kills the child"; it now sends only `SIGTERM` on POSIX. Electron
  45 sends `SIGTERM`, then `SIGKILL` two seconds later. The watchdog must
  not rely on `kill()` to stop a busy parse process: RFI 8097-1-3.
- REQ-EXP-001 on Electron 46: `capturePage()` images now carry the page's
  scale factor, so `getSize()` returns DIPs; the PNG pixel data is
  unchanged.
- REQ-SEC-010: in development the binary downloads on first use. Tests
  that account for network use must run after `install-electron`, or they
  see the download.
- TypeScript 7: the package ships `electron.d.ts` and depends on
  `@types/node` `^24.9.0` (46: `^26.6.5`). In mission 7141-40's Forge
  run, `tsc` 7.0.2 with `strict` reported no error inside `electron.d.ts`
  or `@types/node` 24.19.4; its two errors were inside other packages'
  declarations (S4; [electron-forge.md](electron-forge.md), section
  "Phase 2 result"). The 46 line's types were not tested.

### Install method

The scaffolding adds it as a development dependency, exact version, with
install scripts off, then downloads the binary explicitly. The
repository's `.npmrc` sets `min-release-age=30`, which 45.6.2 does not
meet, so this one install lifts the age rule on its command line, as
RFC-0008 v1.1 ("Toolchain") prescribes for a D7141-070 exception. The
flag lifts it for every package the install newly resolves: on
2026-12-09, Electron's `@types/node` and `@electron-internal/extract-zip`
ranges resolve to 24.19.4 and 1.0.11, both under 30 days old.
RFC-0004's REQ-SEC-151 test checks that `npm ci` then installs the locked
version; if `npm ci` also applies the age, the scaffolding records how the
exception reaches it (RFC-0008, "Toolchain"):

```sh
npm install --save-exact --save-dev --ignore-scripts --min-release-age=0 electron@45.6.2
./node_modules/.bin/install-electron
```

No `allowScripts` entry is needed for Electron: none of `electron` and its
three direct dependencies declares an install script (registry manifests at
2026-12-09T00:59Z and 01:05Z). This corrects research 7141-5 section 9.1
("`npm ci` with `--ignore-scripts` is not possible (Electron needs its
postinstall)") and the cause given in 7141-4 Verification claim 6. CI
caches the download with `electron_config_cache`. Electron publishes the
same npm package and the same GitHub release zips for every OS.

### Flags

No hard blocks and no yellow flags under the criteria. Two notes for the
commander:

```text
I'd suggest electron for this, but note:
- The npm package carries no provenance attestation; the binary is
  checked only against the SHA-256 list inside the signed npm tarball.
- The binary downloads from GitHub Releases on first use, not at install:
  CI and offline machines must run install-electron or provide a cache.
Want to proceed, or should I look for alternatives?
```

### Recommendation

Recommend. Electron is the official, endorsed distribution of itself
(principle 1); one npm package and one checksum-verified GitHub release
per version serve all three OSes and both architectures (principles 4 and
5); the 45 line is supported until April 2027 and has no open advisory
(principle 2). The version was the open point: the newest 45 release that
REQ-SEC-151 allowed before D7141-070 (45.2.3) lacks five weeks of Chromium
security backports (principle 3), hence RFI 8097-1-1, which D7141-070
settles with 45.6.2.

### Open questions

Raised with the session commander. D7141-070 answers RFI 8097-1-1 with
the suggested exemption, worded for an already-approved package (45.6.2
pinned), and RFC-0004 v1.6 writes it into REQ-SEC-151; RFI 8097-1-3 needs
his answer.

- RFI 8097-1-1 (answered): how to reconcile REQ-SEC-151's 30 days with
  RFC-0001's 14-day security releases ("Versions and support" above)?
  Suggested answer: REQ-SEC-151 (RFC-0004 is Proposed) exempts a patch
  or minor release of an already-evaluated package, in the same major and
  from the same publisher, when its release notes or an advisory name a
  security fix that the pull request cites; pin 45.6.2. If refused, pin
  45.2.3 and count RFC-0001's 14 days from the day the release turns 30
  days old.
- RFI 8097-1-3: on Electron 46, `utilityProcess` `kill()` sends only
  `SIGTERM`. Suggested answer: the REQ-SEC-060 watchdog kills the parse
  process with `process.kill(pid, 'SIGKILL')`, the parse process installs
  no `SIGTERM` handler, and the watchdog test runs on 45 and 46 before the
  upgrade. This and the `capturePage()` change answer RFC-0001's "When
  does the app move to Electron 46?".

## Phase 2 test

Run after approval in an empty directory outside the repository. On Windows, use
Git Bash. Save this file as `probe.cjs` first:

```js
// node:sqlite capabilities for RFC-0001 REQ-STO-005
const { DatabaseSync } = require('node:sqlite');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

const out = {
  electron: process.versions.electron ?? null,
  chrome: process.versions.chrome ?? null,
  node: process.versions.node,
  platform: `${process.platform}-${process.arch}`,
};
const mem = new DatabaseSync(':memory:');
out.sqlite = mem.prepare('select sqlite_version() as v').get().v;
const opts = mem.prepare('pragma compile_options').all();
out.fts5 = opts.some((r) => r.compile_options === 'ENABLE_FTS5');
mem.exec("create virtual table t using fts5(text, content='', contentless_delete=1)");
mem.exec("insert into t(rowid, text) values (1, 'alpha beta')");
out.match = mem.prepare("select rowid from t where t match 'alpha'").all().length === 1;
out.contentlessNull = mem.prepare('select text from t where rowid = 1').get().text === null;
mem.exec('delete from t where rowid = 1');
out.contentlessDelete = mem.prepare("select rowid from t where t match 'alpha'").all().length === 0;
out.jsonb = mem.prepare(`select typeof(jsonb('{"a":1}')) as t, json(jsonb('{"a":1}')) as j`).get();
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'probe-'));
const db = new DatabaseSync(path.join(dir, 'p.db'));
out.wal = db.prepare('pragma journal_mode = wal').get().journal_mode;
db.close();
console.log(JSON.stringify(out));
if (process.versions.electron) {
  const { app } = require('electron');
  app.whenReady().then(() => app.quit());
}
```

```sh
npm init -y
npm install --save-exact --save-dev --ignore-scripts electron@45.6.2
./node_modules/.bin/install-electron
./node_modules/.bin/electron probe.cjs
```

The 45.2.3 run of v1.0 is dropped: D7141-070 pins 45.6.2. The
46.0.0-beta.1 run is skipped until Electron 46 is stable (the session
commander's resolution 3 of mission 7141-40's RFIs, 2026-12-09). Then
repeat the four commands, with a copy of `probe.cjs`, in a second new
directory with that stable 46 release, and add its values to the tables
above.

Expected result: one JSON line per run with `"fts5":true`,
`"match":true`, `"contentlessNull":true`, `"contentlessDelete":true`,
`"jsonb":{"t":"blob","j":"{\"a\":1}"}` and `"wal":"wal"`, and the
`sqlite`, `node` and `chrome` values of the table above. This proves
REQ-STO-005 on the commander's Mac; Windows and Linux follow from
RFC-0001's capability test on the CI matrix.

## Phase 2 result

Mission 7141-40 ran the test on 2026-12-09, on macOS arm64 (Darwin 27.0.0,
Node 26.3.1, npm 11.16.0; S3), at `electron@45.6.2` only (S1, S2). It
added `npm audit signatures`, `npm audit` and a run of the probe under
plain Node (S2). Windows, Linux and the 46 line: not run.

- Install, `npm audit signatures` ("13 packages have verified registry
  signatures", "6 packages have verified attestations"), `npm audit`
  ("found 0 vulnerabilities") and `install-electron`: all rc=0 (S1 lines
  23-45).
- The probe under Electron, rc=0 (S1 lines 48-50):

  ```json
  {"electron":"45.6.2","chrome":"156.0.8078.129","node":"24.23.0","platform":"darwin-arm64","sqlite":"3.54.1","fts5":true,"match":true,"contentlessNull":true,"contentlessDelete":true,"jsonb":{"t":"blob","j":"{\"a\":1}"},"wal":"wal"}
  ```

  Chromium, Node and SQLite equal the 45.6.2 rows of the tables above,
  and every REQ-STO-005 capability holds: passed.
- The same probe under plain Node 26.3.1: the same capabilities, with
  SQLite 3.53.2, rc=0 (S1 lines 51-53).

## Sources

- <https://releases.electronjs.org/release/v45.6.2> and
  <https://releases.electronjs.org/release/v45.2.3>, read with the
  chrome-devtools MCP, 2026-12-09; the release pages of v45.3.0 to v45.6.1
  and v46.0.0-beta.1 read in the same page with `fetch`, 2026-12-09
- <https://releases.electronjs.org/schedule>, chrome-devtools MCP,
  2026-12-09
- <https://www.electronjs.org/docs/latest/tutorial/electron-timelines>,
  <https://www.electronjs.org/docs/latest/tutorial/installation>,
  <https://www.electronjs.org/docs/latest/tutorial/fuses>,
  <https://www.electronjs.org/docs/latest/api/utility-process>,
  <https://www.electronjs.org/docs/latest/api/web-utils>,
  <https://www.electronjs.org/docs/latest/breaking-changes>,
  chrome-devtools MCP, 2026-12-09
- `npm view electron --json` (versions, times, dist-tags, maintainers),
  2026-12-09T00:55Z; registry manifests
  `https://registry.npmjs.org/electron/<version>` for 39.8.10 to
  46.0.0-beta.1, 2026-12-09T00:59Z and 01:02Z
- `https://api.npmjs.org/downloads/point/2026-12-01:2026-12-07/electron`,
  2026-12-09T00:55Z
- `gh api /advisories?ecosystem=npm&affects=electron` and
  `gh api repos/electron/electron/security-advisories` (paginated),
  2026-12-09T00:55Z
- `gh api repos/electron/electron/security-advisories/<id>` for
  GHSA-vv43-5jgx-7qv8 and GHSA-2hfc-r8fq-92h7, and
  `gh api /advisories/GHSA-6h98-cf9g-vmg2`, 2026-12-09T01:01Z
- `gh api repos/electron/electron/contents/DEPS?ref=<tag>`,
  `.../patches/node?ref=<tag>` (each patch searched for SQLite),
  `BUILD.gn`, `build/args/*.gn`, `README.md`, `docs/breaking-changes.md`
  and `npm/{package.json,install.js,index.js,cli.js}` at v45.2.3, v45.6.2
  and v46.0.0-beta.1, 2026-12-09T00:56Z to 01:05Z
- `gh api repos/nodejs/node/contents/<path>?ref=<tag>` for
  `deps/sqlite/` (`sqlite3.h`, `sqlite3.c`, `unofficial.gni`, `BUILD.gn`,
  `sqlite.gyp`), `node.gni` and `doc/api/sqlite.md` at v24.22.2, v24.23.0
  and v26.14.0, 2026-12-09T00:56Z to 01:03Z
- `gh api repos/electron/electron` (stars, owner, archived, pushed),
  2026-12-09T01:00Z
- [Research 7141-4](../../research/7141-4-stack-app-stack.md), section 5.1
  and Verification claims 4 and 6 (runtime probe, 2026-12-08)
- `npm view electron@45.6.2 dependencies` and `npm view <pkg> time --json`
  for `@types/node` and `@electron-internal/extract-zip`, 2026-12-09
  about 03:25Z; npm 11.16.0's `min-release-age` documentation
  (`docs/content/using-npm/config.md` in the installed npm package)

Mission 7141-40's Phase 2 run, 2026-12-09T02:17Z to 02:20Z, macOS arm64,
in the session scratch (not committed):

- S1: `.scratch/session-7141-40p2/electron.log`, the run of
  `t-electron.sh`; its `src-electron-probe.cjs` is the `probe.cjs` above
- S2: `.scratch/session-7141-40p2/t-electron.sh`, the exact commands
- S3: mission 7141-40's report, `7141-40-phase2-report.md` in
  `.scratch/session-64a39e81-cc5b-4a6b-a030-ea2c80787141/`: its header
  (machine, Node, npm) and section 8
- S4: `.scratch/session-7141-40p2/electron-forge.log` lines 74-81
  (`tsc` 7.0.2 over Electron 45.6.2's types, in the Forge test)
