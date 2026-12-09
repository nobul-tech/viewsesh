# Node.js tool evaluation: 26.13.1 and the 24.22.3 floor

**Intent**: **Purpose**: Record one `/tool-eval` evaluation of the two
Node.js releases that mission 7141-45 pins, `.node-version` 26.13.1 and
the floor job's 24.15.0, and of 24.22.3, the floor that replaces 24.15.0,
so each pull request that adds or moves a pin can name it (REQ-SEC-151,
D7141-080, RFC-0008 REQ-BLD-088). **Scope**: The official Node.js release
binaries: facts, the age rule and its security-release exception,
advisories in Node and in what it bundles (npm, undici, SQLite, OpenSSL),
platforms, the CI install and the Phase 2 test. NOT `actions/setup-node`
([github-actions.md](github-actions.md)). NOT the Node inside Electron
([electron.md](electron.md)). NOT the npm that `packageManager` pins
([npm-sbom.md](npm-sbom.md)). **Audience**: The commander, who approved
Node 26 at the Phase 2 gate (D7141-082); the authors and reviewers of the
pull requests that add or move the pins.

v1.0 (2026-12-09), mission 7141-49-runtime-eval.
v1.1 (2026-12-09): independent doc review bbae-1 (wording, the 24.x
bundle list as a table, 26.13.0 moved to "Alternatives"); "Age rule"
cites REQ-BLD-088.
v1.2 (2026-12-09): approved (D7141-082).
v1.3 (2026-12-09), mission 7141-54-followups: the title and "Use in
viewsesh" name the 24.22.3 floor, which RFC-0008 v1.4 pins in
`tool-pins.json`; "Age rule" quotes RFC-0008 v1.4's publication rule and
marks RFI 7141-49-3 answered; D7141-093 settles RFI 7141-49-4
("Install methods", "Recommended method", "Alternatives"); "Platforms"
follows D7141-085 (Ubuntu 26.04 and 24.04); "Recommended method" moves
the floor by a change to `tool-pins.json` (RFI 7141-51-1).
v1.4 (2026-12-09): independent doc review 2c6d-4 (the Intent and
"Verdict" after the approval; the Status line names who moved the floor;
"Platforms" names RFC-0008's platform matrix; the v1.3 note lists its
floor change; wording and wrapping).

Status: Node 26 approved at the Phase 2 gate, at 26.13.1, with an explicit
exception for the advisories this record lists (D7141-082, the
commander, 2026-12-09: "49-1) approved."); its later security releases
fall under D7141-070. The floor moves from 24.15.0 to 24.22.3 (RFI
7141-49-2, decided by the session commander; RFC-0008 v1.4). Phase 2
test: not run; neither pin is installed on any machine (section "Phase 2
test").

## Verdict

Approve Node 26 only by explicit exception, and re-pin it soon; replace
the 24.15.0 floor.

- **26.13.1** is a security release of the Node 26 LTS line, published
  2026-11-11T16:44:25Z: 27 days old at 2026-12-09T04:30Z, the time every
  age in this record is counted to. It meets REQ-SEC-151's age by itself
  from 2026-12-11T16:44:25Z. Until then, D7141-070's exception fits every
  condition but one, which D7141-082 has since met: Node was not yet an
  approved package (section "Age rule"). No advisory names 26.13.1, but
  the OpenSSL 3.5.9 it bundles is affected by 13 low-severity OpenSSL
  advisories, and Node has announced security releases of 26.x and 24.x
  "on or shortly after Wednesday, December 9th, 2026", the highest
  severity HIGH (S5). Once those ship, 26.13.1 is a known-vulnerable
  release: re-pin to the new 26.x release under D7141-070, citing its
  release notes.
- **24.15.0** is 236 days old, so it meets the age, but four later 24.x
  security releases fixed 45 Node CVEs in it, at least 12 of them high,
  and it bundles undici 7.24.4 (29 advisories), OpenSSL 3.5.5 (58
  advisories) and SQLite 3.51.3, which predates fixes for 12 SQLite CVEs.
  Some of those SQLite bugs are reached through crafted database files,
  which is the input viewsesh ingests (RFC-0004 T6). That is a hard block.
  The floor is a claim made to CLI users (RFC-0001 REQ-CLI-006), so moving
  it is an RFC change: 24.22.3, the first 24.x release that bundles SQLite
  3.54.1, meets the age from 2026-12-11T16:44:08Z (RFI 7141-49-2).

## Use in viewsesh

| Pin | Where | Jobs | Requirements |
|-----|-------|------|--------------|
| 26.13.1 | `.node-version` (7141-45) | every CI job that runs Node: `guard` and `test` today; `check`, `electron` (setup only), `capability`, `e2e`, `package` and the first half of `floor` later | REQ-BLD-008, 009, 010, 012; RFC-0001 REQ-STO-005; RFC-0002 REQ-PRV-022 |
| 24.22.3, replacing 24.15.0 | the floor job's Node, kept in `.github/tool-pins.json` (RFC-0008, "Toolchain pins"), which REQ-BLD-011 and 013 and RFC-0001 REQ-CLI-006 name instead of a number | `floor`: the tests of `packages/core` and `packages/cli` after `npm ci` under 26.13.1 | REQ-BLD-011, 013; RFC-0001 REQ-CLI-006 |

RFC-0008 explains both pins ("Toolchain"): the release is exact because
the SQLite that `node:sqlite` bundles changes between Node releases and
content roots record it (RFC-0002 REQ-PRV-022), and the core and CLI keep
a 24.x floor, 24.22.3 since RFC-0008 v1.4. Research 7141-4 had chosen
24.15.0, the release in which `node:sqlite` became a release candidate
(its section 7, item 3); this record found it affected by advisories
("Verdict"). The rest of this record evaluates 24.15.0, as pinned when it
was written; the floor's 24.22.3 facts are in "Advisories" and
"Recommended method", and its archive hashes enter this record with the
pull request that pins it (RFC-0008 REQ-BLD-093, 094).
`ci.yml` on `chore/7141-45-repo-sync` at d81c47c has no `floor` job yet,
and no `tool-pins.json` exists on that branch (S12). D7141-009: Node.js
is MIT.

## Facts

| Field | 26.13.1 | 24.15.0 | Source |
|-------|---------|---------|--------|
| Release line | 26 "Lithium": Active LTS from 2026-10-28, maintenance from 2027-10-20, end of life 2029-04-30 | 24 "Krypton": maintenance LTS since 2026-10-20, end of life 2028-04-30 | S3 |
| Date in the release index (`index.json`) | 2026-11-10, `security: true` | 2026-04-15, `security: false` | S1 |
| Published | files on nodejs.org/dist 2026-11-11 16:41 (listing clock); GitHub release 2026-11-11T16:44:25Z | GitHub release 2026-04-16T07:16:28Z | S2, S4 |
| Age at 2026-12-09T04:30Z, to the GitHub release | 27 days 11 h; 30 days old at 2026-12-11T16:44:25Z | 236 days | S2 |
| Tag | `v26.13.1`, annotated tag `d3edf5cd184a21ddd238f7c4090fc5b5bed0c9bd`, signed by Antoine du Hamel (a listed releaser), GitHub "verified" | `v24.15.0`, `a20a24415694b80361d661d6ecc1ea0e260d9c32`, same signer, "verified" | S2, S6 |
| Newer releases on the line | 26.14.0 (2026-11-30T23:07:33Z, not a security release, 8 days old) | 24.16.0 to 24.23.0; security releases 24.17.0, 24.18.1, 24.22.1 and 24.22.3 | S1, S2 |
| Bundled SQLite (`deps/sqlite/sqlite3.h`) | 3.54.1 | 3.51.3 | S7 |
| Bundled OpenSSL | 3.5.9 | 3.5.5 | S1, S7 |
| Bundled npm | 11.20.0 | 11.12.1 | S1, S7 |
| Bundled undici | 8.12.4 | 7.24.4 | S7 |
| Licence, publisher | MIT terms for Node.js itself, with bundled components under their own licences listed in `LICENSE`; the `nodejs` organization on GitHub (123,764 stars, pushed 2026-12-09); binaries on nodejs.org | same | S6 |
| Checksums and signatures | `SHASUMS256.txt`, signed as `SHASUMS256.txt.asc` and `.sig` by the releaser's GPG key; keyring in `nodejs/release-keys` | same | S4, S6 |

The SQLite of each pin is read from the Node source at its tag, so it
describes the official binaries, which build the bundled copy (RFC-0008,
"Toolchain"). For contrast, this Mac's Node is Homebrew's 26.3.1, which
links Homebrew's shared SQLite: `node -p process.versions.sqlite` prints
3.53.2 and `process.versions.openssl` 3.6.2 (S11). That describes this
machine, not either pin.

Release binaries per platform of RFC-0008, "Supported platforms" (S4):

| Platform | 26.13.1 asset | SHA-256 |
|----------|---------------|---------|
| macOS arm64 | `node-v26.13.1-darwin-arm64.tar.xz` | `af6202f5370a3a5209e85dc543758dfd9f44c8726626a236730cd603a67a8559` |
| Windows x64 | `node-v26.13.1-win-x64.zip` | `e2edda75bfb089654705cf65a13b58933bfd5f57148e8ebda916f58a2474f1f7` |
| Windows arm64 | `node-v26.13.1-win-arm64.zip` | `181ebe431b90787113a9e4fc80d38ce86d37888a353a0386de44d2872e48cb97` |
| Linux x64 | `node-v26.13.1-linux-x64.tar.xz` | `5c063e46bab0fbc1c17cc445d7ff129cbdcd0471be6ed83b6ab864f8143bc864` |
| Linux arm64 | `node-v26.13.1-linux-arm64.tar.xz` | `89e1853138db51e8b82d3e98ba9c0d3f2956a28e5e55ea1b7e12d25aae92d5dd` |

| Platform | 24.15.0 asset | SHA-256 |
|----------|---------------|---------|
| macOS arm64 | `node-v24.15.0-darwin-arm64.tar.xz` | `af5cfaeafe603aaf7599f287fd9d100bb41f16794f49788fa59dd3f25546930f` |
| Windows x64 | `node-v24.15.0-win-x64.zip` | `cc5149eabd53779ce1e7bdc5401643622d0c7e6800ade18928a767e940bb0e62` |
| Windows arm64 | `node-v24.15.0-win-arm64.zip` | `c9eb7402eda26e2ba7e44b6727fc85a8de56c5095b1f71ebd3062892211aa116` |
| Linux x64 | `node-v24.15.0-linux-x64.tar.xz` | `472655581fb851559730c48763e0c9d3bc25975c59d518003fc0849d3e4ba0f6` |
| Linux arm64 | `node-v24.15.0-linux-arm64.tar.xz` | `f3d5a797b5d210ce8e2cb265544c8e482eaedcb8aa409a8b46da7e8595d0dda0` |

The values are copied from each release's signed `SHASUMS256.txt.asc`;
the signature itself was not verified here (no `gpgv` on this Mac).

## Age rule

RFC-0008 v1.4 ("Toolchain pins") counts a Node pin's age from "the
`published_at` of its GitHub release", and its REQ-BLD-088 "from its
publication"; ages here are counted to the timestamp, as in the earlier
records. That answers RFI 7141-49-3, which this record raised when
RFC-0008 counted from "its date in the Node.js release index". The index
gives 26.13.1 the date 2026-11-10, but its files reached nodejs.org on
2026-11-11 at 16:41 and its GitHub release at 16:44:25Z (S1, S2, S4).
Counted from the index date, the age would have been met at
2026-12-10T00:00Z, about 40 hours before the release was 30 days public.

D7141-070's exception, checked for 26.13.1 against its wording:

| Condition | 26.13.1 | Evidence |
|-----------|---------|----------|
| A patch or minor release | yes: patch of 26.13.0 | S1 |
| Same major version | yes: 26 | S1 |
| Same publisher | yes: the Node.js release team; tag signed by a listed releaser | S2, S6 |
| A published advisory or its release notes name a security fix | yes: the release notes begin "This is a security release." and list 18 fixes under 16 CVE IDs, 7 of them rated High (CVE-2026-123863 to 123866, 123872, 123874, 126051); the vendor's post "Wednesday, November 11, 2026 Security Releases" names 26.13.1 | S2, S5 |
| Of an already-approved package | no: Node has no approval yet; this record is its first evaluation | D7141-063, D7141-069 |

Two readings, flagged as RFI 7141-49-1: as D7141-070 is written, the
exception does not apply until the commander approves Node (the reading
mission 7141-47 took for the Actions); D7141-080's source reads it as
applying ("Node 26.13.1 is a security release under 30 days old"). Either
way the question ends at 2026-12-11T16:44:25Z, when the age rule is met
on its own. The pull request that adds the pin cites the release notes
(S2) if it merges earlier. D7141-082 has since approved Node 26 and put
its later security releases under D7141-070.

## Advisories

Both advisory sources were queried: the GitHub advisory database (the
bundled npm packages; the `nodejs/node` repository-advisory query
returned none) and the vendor's own pages (nodejs.org vulnerability
posts and release notes), plus the OpenSSL and SQLite projects' lists
(S5, S8, S9, S10).

| Component | 26.13.1 | 24.15.0 |
|-----------|---------|---------|
| Node itself | none published against it; security releases of 26.x announced for on or shortly after 2026-12-09, highest severity HIGH, details unpublished | 45 CVE IDs fixed in 24.17.0 (11), 24.18.1 (11), 24.22.1 (7) and 24.22.3 (16); at least 12 rated High (24.22.1's notes give no ratings) |
| undici | 8.12.4: none (the newest 8.x advisories are fixed in 8.12.2) | 7.24.4: 29 advisories, 10 high, published 2026-06-18 to 2026-10-27; first fixed 7.30.1 |
| npm | 11.20.0: none | 11.12.1: none |
| OpenSSL | 3.5.9: 13 advisories, all Low (QUIC, CRL, DANE, AES-SIV, PEM reading, TLS 1.3 key share), published 2026-11-10 to 2026-12-01, fixed in 3.5.10 (released 2026-12-01) | 3.5.5: 58 advisories fixed in 3.5.6 to 3.5.10: 2 High, 8 Moderate, 48 Low |
| SQLite | 3.54.1: none listed | 3.51.3: the SQLite project lists 12 CVEs as fixed in 3.53.2 (2) and 3.54.0 (10), both later releases; whether each bug is present in 3.51.3 is not stated |

Notes:

- The SQLite fixes in 3.54.0 include heap overflows in FTS5 and the
  session extension, a use-after-free in R-Tree, stack exhaustion past
  `SQLITE_LIMIT_EXPR_DEPTH`, and uninitialized page-cache reads through a
  crafted WAL file; several are reached by opening an attacker's database
  file, which RFC-0004 T6 and RFC-0002 REQ-SEC-059 treat as viewsesh's
  input. The two 3.53.2 CVEs need defensive mode off, which REQ-SEC-059
  keeps on (S10).
- Reachability in CI, read from the summaries only: undici, OpenSSL's TLS
  and QUIC code, and Node's `http2`, `tls` and `https` fixes need a
  hostile server or client. CI's tests use synthetic fixtures and make no
  network calls (RFC-0001 REQ-SEC-009 bans them in product code); `npm ci`
  uses TLS to the npm registry. Not verified in code.

The 24.x line after 24.15.0, by bundled SQLite and undici (S7):

| Releases | SQLite | undici |
|----------|--------|--------|
| 24.17.0 | 3.53.0 | 7.28.0 |
| 24.18.1 | 3.53.1 | 7.29.0 |
| 24.20.0 to 24.22.2 | 3.53.4 | 7.29.0 to 7.30.1 |
| 24.22.3, 24.23.0 | 3.54.1 | 7.30.2 |

## Hard blocks and yellow flags

Hard blocks, against aitools `reference/tool-evaluation-criteria.md`:
known security advisories, in 24.15.0 itself and in what it bundles, and
in 26.13.1's bundled OpenSSL 3.5.9 (13 low-severity advisories). No Node
release on 2026-12-09 avoids them: 26.14.0 and 24.23.0 bundle OpenSSL
3.5.9 too (S1). No other hard block: the publisher is the project's own
organization, the repository is active, and the binaries are the
project's own.

Yellow flags: none of the criteria's.

> I'd suggest Node.js 26.13.1 for this, but note:
>
> - Hard block: its bundled OpenSSL 3.5.9 has 13 low-severity advisories,
>   fixed in OpenSSL 3.5.10, which no Node release bundled on 2026-12-09
>   (S1, S9)
> - Note: Node announced 26.x and 24.x security releases, highest severity
>   HIGH, for on or shortly after 2026-12-09; re-pin when they ship (S5)
> - Note: it is under 30 days old until 2026-12-11T16:44:25Z (S2)
> - Hard block, floor: 24.15.0 is affected by 45 Node CVEs and by
>   advisories in its bundled undici, OpenSSL and SQLite (S2, S8, S9, S10)
>
> Want to proceed, or should I look for alternatives?

## Install methods

| Method | Official | macOS | Windows | Linux | GitHub-hosted CI | Notes |
|--------|----------|-------|---------|-------|------------------|-------|
| Release archive or installer from nodejs.org, checked against the signed `SHASUMS256.txt.asc` | Yes (README, "Verifying binaries") | `.tar.xz`, `.pkg` | `.zip`, `.msi` | `.tar.xz` | Chosen, from the scaffolding on: CI's Node setup step downloads the official archive and checks its SHA-256 against `tool-pins.json` (RFC-0008 v1.4 REQ-BLD-010, D7141-093) | The binaries evaluated here (S4, S6) |
| `actions/setup-node` with `node-version-file: .node-version` | GitHub's Action; its archives come from `actions/node-versions` | n/a | n/a | n/a | Used until the scaffolding, approved by exception (D7141-093) | Re-packs the official archives (below); its record: [github-actions.md](github-actions.md) |
| Homebrew (`brew install node`) | No (built from source by Homebrew) | Yes | n/a | Yes | n/a | 26.14.0 on 2026-12-09; links Homebrew's SQLite and `openssl@4`, so `node:sqlite` is not the SQLite Node bundles (S11, S13) |
| Version managers (nvm, fnm, Volta) | No | Yes | Some | Yes | n/a | Not evaluated |

`actions/node-versions` builds its archives by downloading the official
archive from `https://nodejs.org/download/release`, extracting it and
packing it again as `.tar.gz` or `.7z`; its builder code checks no
`SHASUMS256.txt` (S14). Its manifest lists 26.13.1 (released there
2026-11-12T01:26:03Z) and 24.15.0 for darwin, linux and win32, x64 and
arm64 (S14). So the executable comes from nodejs.org, but nothing in that
path checks it against the release's signed checksums, and REQ-BLD-010's
"official Node.js release binaries" held only as far as GitHub's build
is trusted (RFI 7141-49-4). D7141-093 settled RFI 7141-49-4: with the
scaffolding, setup-node gives way to a checksum-verified download of the
official binaries, which RFC-0008 v1.4's REQ-BLD-010 requires.

## Platforms

RFC-0008 REQ-BLD-081, for the platforms of D7141-085, which amends
D7141-059. Node's `BUILDING.md` at each tag supports macOS 13.5 and later
(arm64 Tier 1), Windows 10 and later (x64 Tier 1, arm64 Tier 2) and Linux
with kernel 4.18 and glibc 2.28 or later (x64 and arm64 Tier 1). Since
Node 25 the official Linux binaries also need the `libatomic` runtime
(`libatomic1` on Ubuntu), which 24.15.0 does not (S15). The arm64 runners
belong to RFC-0008's platform matrix ("CI workflows").

| OS | Binaries (both pins) | CI runners | Phase 2 test |
|----|---------------------|------------|--------------|
| macOS | `darwin-arm64` (and `x64`) | `xcode-27`, macOS 27.0.1 arm64 | Not run. The command forms in "Phase 2 test" ran on this Mac (macOS 27.0.1, arm64) under its Homebrew Node 26.3.1, not a pin |
| Windows | `win-x64`, `win-arm64` | `windows-2025` (x64); `windows-11-arm` (arm64) | Not run |
| Linux | `linux-x64`, `linux-arm64`; Ubuntu 24.04 (glibc 2.39) is above the 2.28 floor; 26.04's glibc was not checked | `ubuntu-26.04`, `ubuntu-24.04` (x64); `ubuntu-26.04-arm`, `ubuntu-24.04-arm` (arm64) | Not run |

Gaps: no run of either pin on any OS; whether `libatomic1` is present on
a stock Ubuntu 26.04 or 24.04 install, and on GitHub's runner images, is
unknown; the Ubuntu 24.04 glibc version above is the release's published
version, not checked here. Ubuntu 22.04, in this record's first version,
left the platforms with D7141-085.

## Recommended method

- **CI**: as RFC-0008 v1.4 has it, the official archive of the
  `.node-version` release, checked against its SHA-256 in
  `tool-pins.json`, in every Node job from the scaffolding on, with
  `actions/setup-node` at its pinned commit until then (REQ-BLD-010,
  D7141-093), and the floor job switching to the `tool-pins.json` floor
  after `npm ci` (REQ-BLD-013, 093). Add one step after each setup that prints
  `node --version` and `process.versions.sqlite` and fails unless the
  version equals `.node-version` (or the floor pin), so each run records
  the SQLite that content roots name (REQ-PRV-022).
- **Workstations**: the official archive or installer from nodejs.org,
  checked against `SHASUMS256.txt.asc` as the Node README describes. Not
  Homebrew: its Node links Homebrew's SQLite and OpenSSL, so tests that
  compare content roots or `process.versions.sqlite` see another engine
  (S11, S13). The bootstrap scripts already refuse any release but
  `.node-version`'s and name the official download page (REQ-BLD-071).
- **Pins**:
  - keep 26.13.1 for 7141-45 by the commander's explicit exception for
    OpenSSL 3.5.9's low-severity advisories; it meets the age by itself
    from 2026-12-11T16:44:25Z;
  - when the December 2026 26.x security release ships, re-pin
    `.node-version` to it under D7141-070, citing its release notes, and
    update this record;
  - floor: 24.22.3 (bundles SQLite 3.54.1 and undici 7.30.2, age met from
    2026-12-11T16:44:08Z), then the December 24.x security release, each
    by a change to `tool-pins.json` and this record, which REQ-CLI-006,
    REQ-BLD-011 and REQ-BLD-013 name in place of a number (RFC-0008
    REQ-BLD-094; RFIs 7141-49-2 and 7141-51-1).

## Phase 2 test

For a runtime, the Phase 2 test is the version check and the repository's
own tests on each OS (the session commander's brief); RFI 7141-46-4
covers the CI runs. Pass: the archive's SHA-256 matches the value above,
`node --version` prints the pin, the SQLite and OpenSSL versions match
"Facts", the capability line prints `{"v":"<SQLite>","j":"blob"}`, and
`npm test` in a checkout of `chore/7141-45-repo-sync` passes. Fail: any
of these differs.

macOS (Linux: `linux-x64` or `linux-arm64` in place of `darwin-arm64`,
and `sha256sum` in place of `shasum -a 256`):

```sh
V=26.13.1
mkdir -p "$HOME/viewsesh-eval/node" && cd "$HOME/viewsesh-eval/node"
curl -fsSLO "https://nodejs.org/dist/v$V/node-v$V-darwin-arm64.tar.xz"
curl -fsSLO "https://nodejs.org/dist/v$V/SHASUMS256.txt.asc"
curl -fsSLo nodejs-keyring.kbx "https://github.com/nodejs/release-keys/raw/HEAD/gpg/pubring.kbx"
gpgv --keyring="$PWD/nodejs-keyring.kbx" --output SHASUMS256.txt < SHASUMS256.txt.asc
grep "node-v$V-darwin-arm64.tar.xz" SHASUMS256.txt | shasum -a 256 --check
tar -xJf "node-v$V-darwin-arm64.tar.xz"
export PATH="$PWD/node-v$V-darwin-arm64/bin:$PATH"
node --version
node -p "process.versions.sqlite + ' ' + process.versions.openssl"
node -e "const {DatabaseSync}=require('node:sqlite'); const db=new DatabaseSync(':memory:'); db.exec(\"CREATE VIRTUAL TABLE t USING fts5(x, content='', contentless_delete=1)\"); db.exec(\"INSERT INTO t(rowid,x) VALUES (1,'synthetic')\"); db.exec('DELETE FROM t WHERE rowid=1'); console.log(JSON.stringify(db.prepare('SELECT sqlite_version() AS v, typeof(jsonb(1)) AS j').get()))"
cd /path/to/a/checkout/of/chore-7141-45-repo-sync && npm test
```

The floor: the same lines with `V=24.15.0` up to the capability line;
expected SQLite 3.51.3 and OpenSSL 3.5.5. Its `npm test` waits for the
`packages/core` and `packages/cli` tests (REQ-BLD-013).

Windows (PowerShell 7; `win-arm64` on Arm):

```powershell
$V = '26.13.1'
New-Item -ItemType Directory -Force "$HOME\viewsesh-eval\node" | Set-Location
Invoke-WebRequest "https://nodejs.org/dist/v$V/node-v$V-win-x64.zip" -OutFile "node-v$V-win-x64.zip"
(Get-FileHash "node-v$V-win-x64.zip" -Algorithm SHA256).Hash.ToLower()
Expand-Archive "node-v$V-win-x64.zip" -DestinationPath .
$env:PATH = "$PWD\node-v$V-win-x64;$env:PATH"
node --version
node -p "process.versions.sqlite + ' ' + process.versions.openssl"
```

Then the capability line and `npm test` as on macOS. The printed hash
must equal the Windows row of "Facts".

Result, mission 7141-49 on macOS 27.0.1 arm64, 2026-12-09: the pins were
not installed (installing is outside the mission). The command forms ran
under this Mac's Homebrew Node 26.3.1 and Python 3.14.6, over the tree of
`chore/7141-45-repo-sync` at d81c47c exported with `git archive` (S11):

- the capability line printed `{"v":"3.53.2","j":"blob"}`;
- `npm test`: 277 tests, 277 passed, 0 skipped, the Python oracle test
  REQ-ING-016 included.

This proves the commands, not the pins. Not run: the download, signature
and checksum lines; any pin; Windows; Linux. Nothing local needs removing
if the commander rejects Node: delete `$HOME/viewsesh-eval/node`.

## Alternatives

- **`ci:fetch-tool node`**: download the official archive in CI and check
  it against a SHA-256 in `tool-pins.json` (REQ-BLD-091), as the release
  binaries of gitleaks and actionlint are. It meets REQ-BLD-010 as written
  and drops setup-node's npm packages, but RFC-0008's test plan for
  REQ-BLD-009 and 010 said every Node job "uses `actions/setup-node`" and
  "installs Node no other way", so the RFC would change (RFI 7141-49-4).
  D7141-093 took it in another form: RFC-0008 v1.4's Node setup step
  downloads the archive and checks it (REQ-BLD-010) as an exempt step,
  not `ci:fetch-tool`, because it runs before Node exists.
- **Node 24 as the main pin**: not chosen; RFC-0008 ("Toolchain") pins
  Node 26, the Active LTS line, which runs `.ts` files directly.
- **26.13.0**: the newest 26.x release that met the age on 2026-12-09;
  every fix of 26.13.1 is missing from it.
- **26.14.0**: newest 26.x, not a security release, 8 days old and
  bundling the same OpenSSL 3.5.9; outside D7141-070.

## Sources

Accessed 2026-12-09 between 04:25Z and 04:50Z.

- S1: <https://nodejs.org/dist/index.json>, read with chrome-devtools:
  `date`, `lts`, `security`, `npm`, `openssl` and `files` of every 24.x
  and 26.x entry.
- S2: `gh api repos/nodejs/node/releases/tags/<tag>` for v26.13.1,
  v26.13.0, v26.14.0, v24.15.0, v24.17.0, v24.18.1, v24.22.1 and
  v24.22.3 (publication times, release notes, CVE lines), and
  `gh api "repos/nodejs/node/releases?per_page=30"`.
- S3: `schedule.json` of `nodejs/Release` (last changed
  2026-10-31T04:22:42Z), read with `gh api`.
- S4: <https://nodejs.org/dist/v26.13.1/> (file times),
  <https://nodejs.org/dist/v26.13.1/SHASUMS256.txt.asc> and
  <https://nodejs.org/dist/v24.15.0/SHASUMS256.txt.asc>, read with
  chrome-devtools.
- S5: <https://nodejs.org/en/blog/vulnerability>,
  <https://nodejs.org/en/blog/vulnerability/december-2026-security-releases>
  (posted 2026-12-02) and
  <https://nodejs.org/en/blog/vulnerability/november-2026-security-releases>,
  read with chrome-devtools.
- S6: `README.md` of `nodejs/node` at v26.13.1, sections "Verifying
  binaries" and "Release keys"; `LICENSE` at v26.13.1;
  `gh api repos/nodejs/node` (stars, last push);
  `gh api repos/nodejs/node/git/tags/<sha>` for the tag signatures.
- S7: `deps/sqlite/sqlite3.h`, `deps/undici/src/package.json`,
  `deps/npm/package.json` and `deps/openssl/openssl/VERSION.dat` of
  `nodejs/node` at each tag named in this record (`gh api`).
- S8: `gh api "advisories?ecosystem=npm&affects=<package>@<version>"` for
  `undici@8.12.4`, `undici@7.24.4`, `npm@11.20.0` and `npm@11.12.1`;
  `gh api repos/nodejs/node/security-advisories` (none).
- S9: <https://openssl-library.org/news/vulnerabilities/>, read with
  chrome-devtools, each entry's "from 3.5.x before 3.5.y" range checked
  against 3.5.5 and 3.5.9; the GitHub release `openssl-3.5.10` of
  `openssl/openssl` (`gh api`), published 2026-12-01T14:29:51Z.
- S10: <https://www.sqlite.org/cves.html>, read with chrome-devtools.
- S11: this Mac, 2026-12-09: `node -p process.versions...` (Homebrew Node
  26.3.1), `python3 --version` (3.14.6), and the script
  `phase2_local.sh` with its log `phase2-npm-test.log` in the mission's
  scratch directory, not committed.
- S12: `chore/7141-45-repo-sync` at d81c47c: `.node-version`,
  `.github/workflows/ci.yml`, the `.github/` file list
  (`git -C <repo> show` and `ls-tree`).
- S13: <https://formulae.brew.sh/api/formula/node.json> (version 26.14.0;
  dependencies include `sqlite` and `openssl@4`), read with
  chrome-devtools; [research 7141-32](../../research/7141-32-node-perm-spike.md)
  section 5 (Homebrew's Node runs Homebrew's SQLite).
- S14: `actions/node-versions`: `versions-manifest.json`, the releases
  `26.13.1-43134154182` and `24.15.0-24511264946`, and
  `builders/node-builder.psm1`, `nix-node-builder.psm1` and
  `win-node-builder.psm1` (`gh api`).
- S15: `BUILDING.md` of `nodejs/node` at v26.13.1 and v24.15.0,
  "Supported platforms" and the `libatomic` paragraph (`gh api`).
- [RFC-0008](../../../rfcs/0008-repository-build-release.md) "Toolchain",
  "Toolchain pins", "CI workflows", "Supported platforms" and its test
  plan; [RFC-0001](../../../rfcs/0001-architecture.md) REQ-CLI-006,
  REQ-STO-005 and REQ-SEC-009;
  [RFC-0002](../../../rfcs/0002-data-model-provenance-dedup.md)
  REQ-PRV-022 and REQ-SEC-059; [RFC-0004](../../../rfcs/0004-threat-model.md)
  REQ-SEC-151 and T6;
  [research 7141-4](../../research/7141-4-stack-app-stack.md) section 7.
