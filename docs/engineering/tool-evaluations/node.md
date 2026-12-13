# Node.js tool evaluation: 26.15.0 and the 24.x floor

**Intent**: **Purpose**: Record one `/tool-eval` evaluation of the Node.js
releases viewsesh pins: `.node-version` 26.15.0, the December 2026
security release that replaces 26.13.1, and the floor job's 24.x release,
24.24.0, approved in place of RFC-0008 v1.4's 24.22.3 (D7141-112), so each
pull request that adds or moves a pin can name it (REQ-SEC-151,
D7141-080, RFC-0008 REQ-BLD-088). **Scope**: The official Node.js release
binaries: facts, the age rule and its security-release exception,
advisories in Node and in what it bundles (npm, undici, SQLite, OpenSSL),
platforms, the CI install and the Phase 2 test. NOT `actions/setup-node`
([github-actions.md](github-actions.md)). NOT the Node inside Electron
([electron.md](electron.md)). NOT the npm that `packageManager` pins
([npm-sbom.md](npm-sbom.md)). **Audience**: The commander, who approved
Node 26 at the Phase 2 gate (D7141-082) and the 24 line for the floor, at
24.24.0 (D7141-112); the authors and reviewers of the pull requests that
add or move the pins.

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
v1.5 (2026-12-09), mission 6126-1-node-python: `.node-version` moves from
26.13.1 to 26.15.0, the December 2026 security release, under D7141-070
and D7141-094 ("Age rule"); the record recommends 24.24.0 for the floor in
place of 24.22.3, which the same day's 24.x release makes a
known-vulnerable release (RFI 7141-64-1); "Facts", "Advisories", "Hard
blocks", "Platforms" and "Recommended method" describe the new releases,
and the facts of 26.13.1, 24.15.0 and 24.22.3 move to "Earlier pins";
Phase 2 passed for 26.15.0 on macOS arm64.
v1.6 (2026-12-09): independent doc review 6126-4 (wording and wrapping
in "Age rule", "Install methods", "Platforms" and "Phase 2 test").
v1.7 (2026-12-09), mission 6126-11-approvals: the floor is 24.24.0,
approved (D7141-112; the commander, "94) yes", RFI 7141-94, which asked
RFI 7141-64-1): the Intent, Status, "Verdict", "Use in viewsesh", "Age
rule", the disclosure, "Recommended method" and "Earlier pins" say so;
RFC-0008 and RFC-0001 still name 24.22.3, and `ci.yml`'s header comment
names 24.24.0 since pull request #9; "Use in viewsesh" adds `trailers`
to the jobs that run Node today (doc review 6126-7).
v1.8 (2026-12-09): independent doc review 6126-12-rereview (wording in
the Status, "Use in viewsesh", "Age rule", the disclosure and
"Recommended method"; RFC-0001's "Versions and patches" cited as a
section).
v1.9 (2026-12-09), mission 305f-12-types-node: the CI runs of 26.15.0
on all four runners, after the Status (approved by the session commander).
v1.10 (2026-12-10), mission 305f-7-records-v2: those CI runs count as
partial Phase 2 evidence on Linux and Windows (the session commander,
2026-12-10): the tests ran under 26.15.0, while CI checked neither the
archive's SHA-256 nor SQLite; the Status, "Platforms", its gaps and
"Phase 2 test" say so.
v1.11 (2026-12-10): independent doc review 305f-7-docrev3-np (the CI
claims checked against both runs and pull request #47's branch; "CI runs"
says #47's setup action takes the archive from nodejs.org; "Recommended
method" names #47's `ci:versions`; "Phase 2 test" scopes the local
result's "Not run" and says "Pass in part" for CI).
v1.12 (2026-12-12), mission 717a-17-accept-rfcs: updates tense in "CI
runs" and "Platforms" to note that pull request #47 (`23d9bdb`) merged
the SHA-256 archive check and `ci:versions` SQLite check.
v1.13 (2026-12-12): independent doc review 39bc-5-docrev-toolevals ("Use
in viewsesh", "Install methods" and "Recommended method" updated for pull
request #47 landing `./.github/actions/setup-node`, `.github/tool-pins.json`
and `ci:versions`, and for RFC-0008 and RFC-0001 naming 24.24.0; version
block joined).

Status: Node 26 approved at the Phase 2 gate (D7141-082, the commander,
2026-12-09: "49-1) approved."), first at 26.13.1 with an explicit
exception for that release's advisories; 26.15.0, a security release of
the same line, is pinned under D7141-070, as D7141-082 provides. The
floor: the Node 24 line is approved for it, at 24.24.0 under
D7141-070 (D7141-112, the commander, 2026-12-09: "94) yes", RFI
7141-94), in place of the 24.22.3 that RFC-0008 v1.4 pins (RFI 7141-49-2,
decided by the session commander). Phase 2 test: 26.15.0 passed on macOS
arm64 on 2026-12-09, its signature not verified. On Linux x64 and
Windows x64 it passed in part, in CI (the runs below): the version and
the tests, without the SHA-256, SQLite, OpenSSL and capability checks.
Not run on Linux or Windows arm64, or for any floor release (section
"Phase 2 test").

CI runs: the repository's tests passed under 26.15.0, as
`actions/setup-node` installs it, on `ubuntu-24.04` and `ubuntu-26.04`
(ci run 48380175616) and on `xcode-27` and `windows-2025` (platforms run
48380175236), for `main` at e3c01b5 on 2026-12-09: 362 of 362 on each.
`setup-node` took the binary from `actions/node-versions` and printed
`node: v26.15.0`; CI checked neither the archive's SHA-256 nor the
SQLite version. Both checks landed in pull request #47 (`23d9bdb`): its
setup action downloads the official archive from nodejs.org and checks it
against the SHA-256 `.github/tool-pins.json` records, and `ci:versions`
prints SQLite and compares it with the pins.

## Verdict

Pin 26.15.0, and 24.24.0 as the floor (D7141-112).

- **26.15.0** is the Node 26 LTS line's December 2026 security release,
  published 2026-12-09T08:56:45Z: 9 hours old at 2026-12-09T18:20Z, the
  time every age in this record is counted to, and 30 days old at
  2027-01-08T08:56:45Z. D7141-070's exception fits it on every condition
  (section "Age rule"). It fixes 17 Node CVEs, 4 of them High, each of
  which the vendor says affects all users of the 26.x line, so 26.13.1 is
  now a known-vulnerable release. It also bundles OpenSSL 3.5.10, which
  fixes the 13 OpenSSL advisories behind 26.13.1's explicit exception
  (S2, S5, S9). No advisory names 26.15.0 or what it bundles on
  2026-12-09 (section "Advisories").
- **24.24.0** is the 24.x line's release of the same day
  (2026-12-09T08:56:39Z), with 16 of those fixes, OpenSSL 3.5.10 and
  SQLite 3.54.1. 24.22.3, the floor RFC-0008 v1.4 names, meets
  REQ-SEC-151's age from 2026-12-11T16:44:08Z, but those 16 CVEs and
  OpenSSL 3.5.9's 13 advisories affect it: a hard block since 24.24.0
  shipped. 24.24.0 meets the age by itself from 2027-01-08T08:56:39Z;
  with the 24 line approved for the floor (D7141-112), D7141-070 covers
  it now (section "Age rule"). 24.15.0, the floor before RFC-0008 v1.4,
  stays a hard block ("Earlier pins").

## Use in viewsesh

| Pin | Where | Jobs | Requirements |
|-----|-------|------|--------------|
| 26.15.0 | `.node-version` (26.13.1 from mission 7141-45 until this record's v1.5) | every CI job that runs Node: `guard`, `test` and `trailers` today; `check`, `electron` (setup only), `capability`, `e2e`, `package` and the first half of `floor` later | REQ-BLD-008, 009, 010, 012; RFC-0001 REQ-STO-005; RFC-0002 REQ-PRV-022 |
| 24.24.0, approved (D7141-112); replaced RFC-0008 v1.4's 24.22.3 | the floor job's Node, kept in `.github/tool-pins.json` (RFC-0008, "Toolchain pins"), which REQ-BLD-011 and 013 and RFC-0001 REQ-CLI-006 name instead of a number | `floor`: the tests of `packages/core` and `packages/cli` after `npm ci` under 26.15.0 | REQ-BLD-011, 013; RFC-0001 REQ-CLI-006 |

RFC-0008 explains both pins ("Toolchain"): the release is exact because
the SQLite that `node:sqlite` bundles changes between Node releases and
content roots record it (RFC-0002 REQ-PRV-022), and the core and CLI keep
a 24.x floor, 24.22.3 at RFC-0008 v1.4 and 24.24.0 since D7141-112.
RFC-0008 ("Toolchain", "Toolchain pins") and RFC-0001 ("Versions and
patches", on REQ-CLI-006's floor) now name 24.24.0. Research 7141-4 had
chosen 24.15.0, the release in which `node:sqlite` became a release
candidate (its section 7, item 3); this record's first version found it
affected by advisories. On `docs/7141-64-pins-records` at 4be661f,
`ci.yml` and `platforms.yml` read `.node-version` through
`actions/setup-node`'s `node-version-file`, and `ci.yml`'s header comment
named 24.22.3 at 4be661f and 24.24.0 in pull request #9 on the same branch
(S12). Pull request #47 (`23d9bdb`) later replaced `actions/setup-node`
with `./.github/actions/setup-node` and added `.github/tool-pins.json`;
the `floor` job still arrives with the scaffolding. D7141-009: Node.js is
MIT.

## Facts

| Field | 26.15.0 | 24.24.0 | Source |
|-------|---------|---------|--------|
| Release line | 26 "Lithium": Active LTS from 2026-10-28, maintenance from 2027-10-20, end of life 2029-04-30 | 24 "Krypton": maintenance LTS since 2026-10-20, end of life 2028-04-30 | S3 |
| Date in the release index (`index.json`) | 2026-12-07, `security: true` | 2026-12-07, `security: true` | S1 |
| Published | files on nodejs.org/dist 2026-12-09 08:19, `SHASUMS256.txt.asc` 08:24 (listing clock); GitHub release 2026-12-09T08:56:45Z | GitHub release 2026-12-09T08:56:39Z | S2, S4 |
| Age at 2026-12-09T18:20Z, to the GitHub release | 9 h 23 min; 30 days old at 2027-01-08T08:56:45Z | 9 h 23 min; 30 days old at 2027-01-08T08:56:39Z | S2 |
| Release notes | begin "This is a security release."; 17 CVE IDs: 4 High, 12 Medium, 1 Low | begin "This is a security release."; 16 CVE IDs: 4 High, 11 Medium, 1 Low (not CVE-2026-143946, which affects 26.x only) | S2, S5 |
| Tag | `v26.15.0`, annotated tag `62cdb58465fd40145bfcb2deb29dfe75932d5836`, by Antoine du Hamel (26.13.1's releaser), tagger date 2026-12-09T08:05:02Z, GitHub "verified" | `v24.24.0`, `e7b6cdd8fb6247ca395ced01144e34bc4072bb65`, same tagger, 2026-12-09T08:04:39Z, "verified" | S2, S6 |
| Newer releases on the line | none at 2026-12-09T18:19Z | none | S2 |
| Bundled SQLite (`deps/sqlite/sqlite3.h`) | 3.54.1 | 3.54.1 | S7 |
| Bundled OpenSSL | 3.5.10 | 3.5.10 | S1, S7 |
| Bundled npm | 11.21.3 | 11.21.3 | S1, S7 |
| Bundled undici | 8.14.1 | 7.30.4 | S7 |
| Other updates the release notes list | llhttp 9.5.0, libffi 3.8.2, simdjson 5.3.0, nbytes 0.1.5, zstd 1.6.0 | llhttp 9.5.0, simdjson 5.3.0, nbytes 0.1.5, zlib 1.4-401d185, corepack 0.37.0, zstd 1.6.0 | S2 |
| Licence, publisher | MIT terms for Node.js itself, with bundled components under their own licences listed in `LICENSE`; the `nodejs` organization on GitHub (123,718 stars, pushed 2026-12-09T16:17:08Z); binaries on nodejs.org | same | S6 |
| Checksums and signatures | `SHASUMS256.txt`, signed as `SHASUMS256.txt.asc` and `.sig` by the releaser's GPG key; keyring in `nodejs/release-keys` | same | S4, S6 |

The SQLite of each release is read from the Node source at its tag, so
it describes the official binaries, which build the bundled copy
(RFC-0008, "Toolchain"); the Phase 2 test confirmed it for 26.15.0's
`darwin-arm64` binary. For contrast, this Mac's Node is Homebrew's
26.3.1, which links Homebrew's shared SQLite: `node -p
process.versions.sqlite` prints 3.53.2 and `process.versions.openssl`
3.6.2 (S11). That describes this machine, not either pin.

Release binaries per platform of RFC-0008, "Supported platforms" (S4):

| Platform | 26.15.0 asset | SHA-256 |
|----------|---------------|---------|
| macOS arm64 | `node-v26.15.0-darwin-arm64.tar.xz` | `301ba5407ac685098145d542eebcba79937595064d4b65a57a94321821c2cf1f` |
| Windows x64 | `node-v26.15.0-win-x64.zip` | `879421a4c4fc4c77a55c8e12ac1e1dadb3c4d4a52292d89d86a853468ba97f53` |
| Windows arm64 | `node-v26.15.0-win-arm64.zip` | `bc314197252db356d936f0e3d9c5e6f7fe3440769d1e34360994dae99cbdf32b` |
| Linux x64 | `node-v26.15.0-linux-x64.tar.xz` | `8cca2e7a67e8e7d21ba7929638b18c5ad1c77a3229c1105b687dd1522b7c3fc6` |
| Linux arm64 | `node-v26.15.0-linux-arm64.tar.xz` | `9e5b85bcf94d014fa1790a3215f9d72974ad5832fa9f9b9459fa01d415fd30af` |

| Platform | 24.24.0 asset | SHA-256 |
|----------|---------------|---------|
| macOS arm64 | `node-v24.24.0-darwin-arm64.tar.xz` | `b44dda7ea8b483f634fc68905757ce3f75f20a52467d748a12dfc364eb605960` |
| Windows x64 | `node-v24.24.0-win-x64.zip` | `97cde0e6f2bfc44422cdb37ea507ca06f257b8bd70852ee532d44684e46561fc` |
| Windows arm64 | `node-v24.24.0-win-arm64.zip` | `e182bd1026a6811c5ef22d8380dcc0bbb78006f752ee911f830f9b418e0da22f` |
| Linux x64 | `node-v24.24.0-linux-x64.tar.xz` | `e18f625c59096773a08eabc889e41a9b44a265478ca3ad36441b66f8216dde17` |
| Linux arm64 | `node-v24.24.0-linux-arm64.tar.xz` | `1d72b6c0f94bed300f455af7a57c373b1b899cf6768c51176b336a200db5de31` |

The values are copied from each release's signed `SHASUMS256.txt.asc`.
The 26.15.0 `darwin-arm64` value also matches the archive and the
`SHASUMS256.txt.asc` the Phase 2 test downloaded; the signature itself
was not verified (no `gpgv` on this Mac).

## Age rule

RFC-0008 v1.4 ("Toolchain pins") counts a Node pin's age from "the
`published_at` of its GitHub release", and its REQ-BLD-088 "from its
publication"; ages here are counted to the timestamp, as in the earlier
records. That answers RFI 7141-49-3, which this record raised when
RFC-0008 counted from "its date in the Node.js release index". The index
gives 26.15.0 and 24.24.0 the date 2026-12-07, two days before their
files reached nodejs.org (2026-12-09 08:19) and their GitHub releases
(08:56Z) (S1, S2, S4); it gave 26.13.1 a date a day early too ("Earlier
pins").

D7141-070's exception, checked for 26.15.0 against its wording:

| Condition | 26.15.0 | Evidence |
|-----------|---------|----------|
| A patch or minor release | yes: minor, after 26.14.0. D7141-082 says "security patch releases" but puts them "under D7141-070", whose words are "patch or minor" | S1, S2 |
| Same major version | yes: 26 | S1 |
| Same publisher | yes: the Node.js release team; tag by 26.13.1's releaser, GitHub "verified" | S2, S6 |
| A published advisory or its release notes name a security fix | yes: the release notes begin "This is a security release." and list 17 CVE IDs, 4 of them High (CVE-2026-143941, 143942, 143943, 143948); the vendor's post "Wednesday, December 9, 2026 Security Releases" names v26.15.0 | S2, S5 |
| Of an already-approved package | yes: Node 26 (D7141-082) | D7141-082 |

The pull request that moves the pin cites the release notes (S2) and the
post (S5).

24.24.0 meets the first four conditions as 26.15.0 does (a minor release
of the 24 line, by the same tagger; its release notes list 16 CVE IDs,
and the same post names v24.24.0). The last, approval, was open:
D7141-082 approved Node 26 at its record's pins, while the 24.x floor
was the session commander's choice (RFI 7141-49-2), written into
RFC-0008 v1.4, which also says "A new major line needs its own
evaluation and approval first." This record asked whether that made 24.x
an approved line (RFI 7141-64-1, put to the commander as RFI 7141-94).
His answer, "94) yes", is D7141-112: the Node 24 line is approved for
the floor, at 24.24.0 under D7141-070, so every condition is met.
Without it, 24.24.0 would have met the age by itself only from
2027-01-08T08:56:39Z, and 24.22.3 from 2026-12-11T16:44:08Z, though
known-vulnerable.

## Advisories

Both advisory sources were queried: the GitHub advisory database (the
bundled npm packages; the `nodejs/node` repository-advisory query
returned none) and the vendor's own pages (the nodejs.org vulnerability
post and release notes), plus the OpenSSL and SQLite projects' lists
(S5, S8, S9, S10).

| Component | 26.15.0 | 24.24.0 |
|-----------|---------|---------|
| Node itself | none published against it | none published against it |
| undici | 8.14.1: none | 7.30.4: none |
| npm | 11.21.3: none | 11.21.3: none |
| OpenSSL | 3.5.10: none; the newest OpenSSL advisories (published 2026-12-01) affect 3.5.x only before 3.5.10 | 3.5.10: none |
| SQLite | 3.54.1: none listed (list last updated 2026-11-18) | 3.54.1: none listed |

What the December releases fix (S2, S5):

- The vendor's post lists 17 CVEs and says each "affects all users" of
  the 26.x line, and 16 of them all users of the 24.x line too
  (CVE-2026-143946, in `fs`, affects 26.x only). The four High ones: a
  use-after-free in HTTP/2 file responses that lets a remote client
  crash a server; a TLS client keeping `authorized: true` after
  renegotiating to an untrusted certificate; a bracketed IPv6 literal
  that skips IP address matching in certificate checks; and a PEM public
  key with encryption headers that makes OpenSSL wait for a pass phrase,
  blocking the event loop.
- With OpenSSL 3.5.10 they also clear OpenSSL 3.5.9's 13 low-severity
  advisories (QUIC, CRL, DANE, AES-SIV, PEM reading, TLS 1.3 key share),
  which affect 26.13.1, 26.14.0, 24.22.3 and 24.23.0 (S1, S9).
- Reachability in CI, read from the summaries only: the HTTP/2, TLS,
  HTTPS and proxy fixes need a hostile server or client, and the PEM one
  untrusted key material. CI's tests use synthetic fixtures and make no
  network calls (RFC-0001 REQ-SEC-009 bans them in product code); `npm
  ci` uses TLS to the npm registry. Not verified in code.

## Hard blocks and yellow flags

Hard blocks, against aitools `reference/tool-evaluation-criteria.md`:
none for 26.15.0 or 24.24.0 on 2026-12-09, since no advisory names them
or what they bundle (section "Advisories"). Known security advisories
block 26.13.1 and 24.22.3 (the CVEs the December releases fix, and
OpenSSL 3.5.9's) and 24.15.0 ("Earlier pins"). No other hard block: the
publisher is the project's own organization, the repository is active,
and the binaries are the project's own.

Yellow flags: none of the criteria's.

> I'd suggest Node.js 26.15.0 for this, with 24.24.0 as the floor; note:
>
> - Note: both are under 30 days old until 2027-01-08 (08:56:45Z and
>   08:56:39Z); 26.15.0 is pinned under D7141-070 (S2)
> - Note: 24.24.0 can be pinned before then under D7141-070, the 24 line
>   being approved for the floor (D7141-112, RFI 7141-94)
> - Hard block: 26.13.1 and 24.22.3 are affected by the CVEs these
>   releases fix (S2, S5)
>
> Want to proceed, or should I look for alternatives?

## Install methods

| Method | Official | macOS | Windows | Linux | GitHub-hosted CI | Notes |
|--------|----------|-------|---------|-------|------------------|-------|
| Release archive or installer from nodejs.org, checked against the signed `SHASUMS256.txt.asc` | Yes (README, "Verifying binaries") | `.tar.xz`, `.pkg` | `.zip`, `.msi` | `.tar.xz` | Chosen (landed in pull request #47, `23d9bdb`): CI's `./.github/actions/setup-node` downloads the official archive and checks its SHA-256 against `.github/tool-pins.json` (RFC-0008 REQ-BLD-010, D7141-093) | The binaries evaluated here (S4, S6) |
| `actions/setup-node` with `node-version-file: .node-version` | GitHub's Action; its archives come from `actions/node-versions` | n/a | n/a | n/a | Used until pull request #47 (`23d9bdb`), approved by exception (D7141-093) | Re-packs the official archives (below); its record: [github-actions.md](github-actions.md) |
| Homebrew (`brew install node`) | No (built from source by Homebrew) | Yes | n/a | Yes | n/a | 26.14.0 on 2026-12-09 at 04:30Z; links Homebrew's SQLite and `openssl@4`, so `node:sqlite` is not the SQLite Node bundles (S11, S13) |
| Version managers (nvm, fnm, Volta) | No | Yes | Some | Yes | n/a | Not evaluated |

`actions/node-versions` builds its archives by downloading the official
archive from `https://nodejs.org/download/release`, extracting it and
packing it again as `.tar.gz` or `.7z`; its builder code checks no
`SHASUMS256.txt` (S14). Its manifest lists 26.15.0 (released there
2026-12-09T15:40:12Z, `26.15.0-48338673724`) and 24.24.0
(2026-12-09T15:40:24Z, `24.24.0-48338632632`) for darwin, linux and
win32, x64 and arm64 (S14), so setup-node installs the new pin today.
The executable therefore comes from nodejs.org, but nothing in that path
checks it against the release's signed checksums, and REQ-BLD-010's
"official Node.js release binaries" held only as far as GitHub's build is
trusted (RFI 7141-49-4). D7141-093 settled RFI 7141-49-4: with the
scaffolding, setup-node gives way to a checksum-verified download of the
official binaries, which RFC-0008 v1.4's REQ-BLD-010 requires.

## Platforms

This section meets RFC-0008 REQ-BLD-081 for the platforms of D7141-085,
which amends D7141-059. Node's `BUILDING.md` at v26.15.0 supports macOS
13.5 and later (arm64 Tier 1), Windows 10 and later (x64 Tier 1, arm64
Tier 2) and Linux with kernel 4.18 and glibc 2.28 or later (x64 and arm64
Tier 1). Since Node 25 the official Linux binaries also need the
`libatomic` runtime (`libatomic1` on Ubuntu), which 24.x releases do not
(S15). The arm64 runners belong to RFC-0008's platform matrix ("CI
workflows").

| OS | Binaries (both pins) | CI runners | Phase 2 test |
|----|---------------------|------------|--------------|
| macOS | `darwin-arm64` (and `x64`) | `xcode-27`, macOS 27.0.1 arm64 | 26.15.0 passed on this Mac (macOS 27.0.1, arm64), 2026-12-09, signature not verified; the tests passed in CI on `xcode-27` (platforms run 48380175236); no floor release run |
| Windows | `win-x64`, `win-arm64` | `windows-2025` (x64); `windows-11-arm` (arm64) | In part, in CI, 2026-12-09: version and tests passed on `windows-2025` x64 (platforms run 48380175236); SHA-256 and SQLite not checked then (added in pull request #47); arm64 not run |
| Linux | `linux-x64`, `linux-arm64`; Ubuntu 24.04 (glibc 2.39) is above the 2.28 floor; 26.04's glibc was not checked | `ubuntu-26.04`, `ubuntu-24.04` (x64); `ubuntu-26.04-arm`, `ubuntu-24.04-arm` (arm64) | In part, in CI, 2026-12-09: version and tests passed on `ubuntu-24.04` and `ubuntu-26.04` x64 (ci run 48380175616); SHA-256 and SQLite not checked then (added in pull request #47); arm64 not run |

Gaps: on Linux and Windows, only CI's runs on x64, without the SHA-256,
SQLite, OpenSSL and capability checks (pull request #47 added the first
two); no arm64 run, and none of a floor release; whether
`libatomic1` is present on a stock Ubuntu 26.04 or 24.04 install, and on
GitHub's runner images, is unknown; the Ubuntu 24.04 glibc version above
is the release's published version, not checked here. Ubuntu 22.04, in
this record's first version, left the platforms with D7141-085.

## Recommended method

- **CI**: as RFC-0008 has it, the official archive of the `.node-version`
  release, checked against its SHA-256 in `.github/tool-pins.json`, in
  every Node job (landed in pull request #47, `23d9bdb`, replacing
  `actions/setup-node`, REQ-BLD-010, D7141-093), with the `floor` job
  switching to the `tool-pins.json` floor after `npm ci` once that job
  arrives (REQ-BLD-013, 093). One step after each setup prints
  `node --version` and `process.versions.sqlite` and fails unless the
  version equals `.node-version` (or the floor pin), so each run records
  the SQLite that content roots name (REQ-PRV-022); pull request #47
  (`23d9bdb`) added it to the `test` jobs as `npm run ci:versions`.
- **Workstations**: the official archive or installer from nodejs.org,
  checked against `SHASUMS256.txt.asc` as the Node README describes. Not
  Homebrew: its Node links Homebrew's SQLite and OpenSSL, so tests that
  compare content roots or `process.versions.sqlite` see another engine
  (S11, S13). The bootstrap scripts already refuse any release but
  `.node-version`'s and name the official download page (REQ-BLD-071).
- **Pins**:
  - `.node-version`: 26.15.0 under D7141-070, citing its release notes
    (S2) and the vendor's post (S5); it meets the age by itself from
    2027-01-08T08:56:45Z;
  - floor: 24.24.0 under D7141-070, the 24 line being approved for the
    floor (D7141-112; RFI 7141-94, answered), recorded in
    `.github/tool-pins.json` (pull request #47, `23d9bdb`; RFC-0008
    REQ-BLD-094). Not 24.22.3, though it meets the age from
    2026-12-11T16:44:08Z: the 16 CVEs 24.24.0 fixes affect it. RFC-0008
    ("Toolchain", "Toolchain pins") and RFC-0001 ("Versions and patches")
    now name 24.24.0;
  - each later 26.x and 24.x security release moves the same way, by an
    automated pull request once `pins.yml` runs and by an agent until
    then (D7141-094).

## Phase 2 test

For a runtime, the Phase 2 test is the version check and the repository's
own tests on each OS (the session commander's brief); RFI 7141-46-4
covers the CI runs. Pass: the archive's SHA-256 matches the value above,
`node --version` prints the pin, the SQLite and OpenSSL versions match
"Facts", the capability line prints `{"v":"<SQLite>","j":"blob"}`, and
`npm test` in a checkout of this repository passes. Fail: any of these
differs.

macOS (Linux: `linux-x64` or `linux-arm64` in place of `darwin-arm64`,
and `sha256sum` in place of `shasum -a 256`):

```sh
V=26.15.0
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
cd /path/to/a/checkout/of/viewsesh && npm test
```

The floor: the same lines with `V=24.24.0` up to the capability line;
expected SQLite 3.54.1 and OpenSSL 3.5.10. Its `npm test` waits for the
`packages/core` and `packages/cli` tests (REQ-BLD-013).

Windows (PowerShell 7; `win-arm64` on Arm):

```powershell
$V = '26.15.0'
New-Item -ItemType Directory -Force "$HOME\viewsesh-eval\node" | Set-Location
Invoke-WebRequest "https://nodejs.org/dist/v$V/node-v$V-win-x64.zip" -OutFile "node-v$V-win-x64.zip"
(Get-FileHash "node-v$V-win-x64.zip" -Algorithm SHA256).Hash.ToLower()
Expand-Archive "node-v$V-win-x64.zip" -DestinationPath .
$env:PATH = "$PWD\node-v$V-win-x64;$env:PATH"
node --version
node -p "process.versions.sqlite + ' ' + process.versions.openssl"
```

Then the capability line and `npm test` as on macOS. The printed hash
must equal the matching Windows row of "Facts".

Result, mission 6126-1-node-python on macOS 27.0.1 arm64,
2026-12-09T18:22Z (S11):

- `node-v26.15.0-darwin-arm64.tar.xz`, downloaded from nodejs.org, has
  the SHA-256 in "Facts", which the downloaded `SHASUMS256.txt.asc` also
  lists; `gpgv` is not installed, so the signature was not verified;
- `node --version` printed `v26.15.0`, with SQLite 3.54.1 and OpenSSL
  3.5.10 as in "Facts", undici 8.14.1 and npm 11.21.3;
- the capability line printed `{"v":"3.54.1","j":"blob"}`;
- `npm test` on `docs/7141-64-pins-records` at 4be661f, under this Node
  and the Mac's Homebrew Python 3.14.6: 362 tests, 362 passed, 0 failed,
  0 skipped, REQ-ING-016's Python oracle test included; with CPython
  3.15.3 first on `PATH` the result was the same
  ([python.md](python.md), "Phase 2 test").

Pass on macOS arm64. Not run in this test: the signature check, a floor
release, Windows, Linux (CI's runs, below, cover the last two in part).
Nothing was installed on the machine; the download stays in the mission's
untracked scratch directory. Earlier, mission 7141-49 ran the command
forms under this Mac's Homebrew Node 26.3.1 over
`chore/7141-45-repo-sync` at d81c47c (capability line
`{"v":"3.53.2","j":"blob"}`; 277 of 277 tests passed), with no pin
installed.

Result in CI, 2026-12-09 ("CI runs", after the Status): `setup-node`
printed `node: v26.15.0` and `npm test` passed, 362 of 362, on
`ubuntu-24.04`, `ubuntu-26.04` (ci run 48380175616), `windows-2025` and
`xcode-27` (platforms run 48380175236). Two Pass conditions held: the
version and the tests. The SHA-256, SQLite, OpenSSL and capability checks
did not run. Pass in part on Linux x64 and Windows x64.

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
- **26.13.1**, the pin until this version: meets the age from
  2026-12-11T16:44:25Z, but the 17 CVEs 26.15.0 fixes affect it.
- **26.14.0**: not a security release; bundles OpenSSL 3.5.9 and lacks
  the December fixes.
- **24.22.3 as the floor**, as RFC-0008 v1.4 has it: see "Verdict".

## Earlier pins

Kept for the history of the pins (this record's v1.0 to v1.4, whose git
history holds their archive SHA-256s):

- **26.13.1**, `.node-version` from mission 7141-45 until v1.5: a
  security release published 2026-11-11T16:44:25Z (index date
  2026-11-10), tag `d3edf5cd184a21ddd238f7c4090fc5b5bed0c9bd`; bundled
  SQLite 3.54.1, OpenSSL 3.5.9, npm 11.20.0 and undici 8.12.4. Its
  D7141-070 check met every condition but approval (RFI 7141-49-1), which
  D7141-082 then gave, with an explicit exception for OpenSSL 3.5.9's 13
  low-severity advisories.
- **24.15.0**, the floor of research 7141-4 until RFC-0008 v1.4: 236 days
  old on 2026-12-09, but affected by 45 Node CVEs fixed in 24.17.0 (11),
  24.18.1 (11), 24.22.1 (7) and 24.22.3 (16), at least 12 of them High;
  by its bundled undici 7.24.4 (29 advisories, 10 high; first fixed
  7.30.1) and OpenSSL 3.5.5 (58 advisories: 2 High, 8 Moderate, 48 Low);
  and by SQLite 3.51.3, which predates 12 CVEs the SQLite project lists
  as fixed in 3.53.2 (2) and 3.54.0 (10). Several of the 3.54.0 bugs are
  reached by opening an attacker's database file, which RFC-0004 T6 and
  RFC-0002 REQ-SEC-059 treat as viewsesh's input; the two 3.53.2 CVEs
  need defensive mode off, which REQ-SEC-059 keeps on (S2, S7 to S10).
- **24.22.3**, the floor of RFC-0008 v1.4 until D7141-112 approved
  24.24.0: the first 24.x release that bundles SQLite 3.54.1, published
  2026-11-11T16:44:08Z, with OpenSSL 3.5.9 and undici 7.30.2; the 16
  CVEs 24.24.0 fixes affect it.

The 24.x line after 24.15.0, by bundled SQLite and undici (S7):

| Releases | SQLite | undici |
|----------|--------|--------|
| 24.17.0 | 3.53.0 | 7.28.0 |
| 24.18.1 | 3.53.1 | 7.29.0 |
| 24.20.0 to 24.22.2 | 3.53.4 | 7.29.0 to 7.30.1 |
| 24.22.3, 24.23.0 | 3.54.1 | 7.30.2 |
| 24.24.0 | 3.54.1 | 7.30.4 |

## Sources

Accessed 2026-12-09: for the earlier pins between 04:25Z and 04:50Z
(mission 7141-49), for 26.15.0 and 24.24.0 between 18:19Z and 18:30Z
(mission 6126-1).

- S1: <https://nodejs.org/dist/index.json>, read with chrome-devtools:
  `date`, `lts`, `security`, `npm`, `openssl` and `files` of every 24.x
  and 26.x entry, and at 18:20Z of v26.15.0, v26.14.0, v24.24.0, v24.23.0
  and v24.22.3.
- S2: `gh api repos/nodejs/node/releases/tags/<tag>` for v26.15.0,
  v24.24.0, v26.14.0, v24.23.0, v26.13.1, v26.13.0, v24.15.0, v24.17.0,
  v24.18.1, v24.22.1 and v24.22.3 (publication times, release notes, CVE
  lines), and `gh api "repos/nodejs/node/releases?per_page=30"` (and
  `per_page=12` at 18:19Z).
- S3: `schedule.json` of `nodejs/Release`, read with `gh api` (re-read
  at 18:20Z, unchanged for v24 and v26).
- S4: <https://nodejs.org/dist/v26.15.0/> (file times),
  <https://nodejs.org/dist/v26.15.0/SHASUMS256.txt.asc>,
  <https://nodejs.org/dist/v24.24.0/SHASUMS256.txt.asc>, and for the
  earlier pins <https://nodejs.org/dist/v26.13.1/> and the `.asc` files
  of v26.13.1 and v24.15.0, read with chrome-devtools.
- S5: <https://nodejs.org/en/blog/vulnerability>,
  <https://nodejs.org/en/blog/vulnerability/december-2026-security-releases>
  ("Wednesday, December 9, 2026 Security Releases", which links v22.24.0,
  v24.24.0 and v26.15.0; first read when it only announced them) and
  <https://nodejs.org/en/blog/vulnerability/november-2026-security-releases>,
  read with chrome-devtools.
- S6: `README.md` of `nodejs/node` at v26.13.1, sections "Verifying
  binaries" and "Release keys"; `LICENSE` at v26.13.1;
  `gh api repos/nodejs/node` (stars, last push);
  `gh api repos/nodejs/node/git/tags/<sha>` for the tag signatures of
  v26.15.0, v24.24.0, v26.13.1 and v24.15.0.
- S7: `deps/sqlite/sqlite3.h`, `deps/undici/src/package.json`,
  `deps/npm/package.json` and `deps/openssl/openssl/VERSION.dat` of
  `nodejs/node` at each tag named in this record (`gh api`).
- S8: `gh api "advisories?ecosystem=npm&affects=<package>@<version>"` for
  `undici@8.14.1`, `undici@7.30.4`, `npm@11.21.3`, `undici@8.12.4`,
  `undici@7.24.4`, `npm@11.20.0` and `npm@11.12.1`;
  `gh api repos/nodejs/node/security-advisories` (none).
- S9: <https://openssl-library.org/news/vulnerabilities/>, read with
  chrome-devtools, each entry's "from 3.5.x before 3.5.y" range checked
  against 3.5.5, 3.5.9 and 3.5.10; the GitHub release `openssl-3.5.10` of
  `openssl/openssl` (`gh api`), published 2026-12-01T14:29:51Z.
- S10: <https://www.sqlite.org/cves.html> ("last updated on
  2026-11-18"), read with chrome-devtools.
- S11: this Mac, 2026-12-09: `node -p process.versions...` (Homebrew Node
  26.3.1) and `python3 --version` (3.14.6); mission 7141-49's
  `phase2_local.sh` and `phase2-npm-test.log`; mission 6126-1's
  `phase2-node.sh`, `phase2-node.log` and `phase2-node-npm-test.log`; all
  in the missions' scratch directories, not committed.
- S12: `docs/7141-64-pins-records` at 4be661f: `.node-version`,
  `.github/workflows/ci.yml` and `platforms.yml`; in pull request #9,
  `ci.yml`'s header comment and `trailers` job; earlier,
  `chore/7141-45-repo-sync` at d81c47c (`git -C <repo> show` and
  `ls-tree`).
- S13: <https://formulae.brew.sh/api/formula/node.json> (version 26.14.0
  at 04:30Z; dependencies include `sqlite` and `openssl@4`), read with
  chrome-devtools; [research 7141-32](../../research/7141-32-node-perm-spike.md)
  section 5 (Homebrew's Node runs Homebrew's SQLite).
- S14: `actions/node-versions`: `versions-manifest.json`, the releases
  `26.15.0-48338673724`, `24.24.0-48338632632`, `26.13.1-43134154182`
  and `24.15.0-24511264946`, and `builders/node-builder.psm1`,
  `nix-node-builder.psm1` and `win-node-builder.psm1` (`gh api`).
- S15: `BUILDING.md` of `nodejs/node` at v26.15.0, v26.13.1 and v24.15.0,
  "Supported platforms" and the `libatomic` paragraph (`gh api`).
- [RFC-0008](../../../rfcs/0008-repository-build-release.md) "Toolchain",
  "Toolchain pins", "CI workflows", "Supported platforms" and its test
  plan; [RFC-0001](../../../rfcs/0001-architecture.md) REQ-CLI-006,
  REQ-STO-005, REQ-SEC-009 and "Versions and patches";
  [RFC-0002](../../../rfcs/0002-data-model-provenance-dedup.md)
  REQ-PRV-022 and REQ-SEC-059; [RFC-0004](../../../rfcs/0004-threat-model.md)
  REQ-SEC-151 and T6;
  [research 7141-4](../../research/7141-4-stack-app-stack.md) section 7.
