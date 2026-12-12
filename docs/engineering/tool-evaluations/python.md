# Python tool evaluation: CPython 3.15.3

**Intent**: **Purpose**: Record one `/tool-eval` evaluation of CPython
3.15.3, the release `.python-version` pins for the standard-library test
oracles in place of mission 7141-45's 3.15.2, so each pull request that
adds or moves the pin can name it (REQ-SEC-151, D7141-080, RFC-0008
REQ-BLD-088). **Scope**: CPython as the test oracles use it (D7141-058):
facts, the age rule, advisories in CPython and in what its builds bundle,
platforms, the CI install and the Phase 2 test. NOT `actions/setup-python`
([github-actions.md](github-actions.md)). NOT Python packages, which
viewsesh never installs (REQ-BLD-077). **Audience**: The commander, who
approved Python 3.15 at the Phase 2 gate (D7141-082); the authors and
reviewers of the pull requests that add or move the pin.

v1.0 (2026-12-09), mission 7141-49-runtime-eval.
v1.1 (2026-12-09): independent doc review bbae-2 (wording, one code span
rewrapped, a citation added); "Hard blocks" names every advisory group
3.15.3 clears.
v1.2 (2026-12-09): approved (D7141-082).
v1.3 (2026-12-09), mission 7141-54-followups: "Age rule" quotes RFC-0008
v1.4's publication rule and marks RFI 7141-49-3 answered; "Use in
viewsesh" and "Platforms" follow D7141-085 and `ci.yml` (Ubuntu 26.04 and
24.04).
v1.4 (2026-12-09): independent doc review 2c6d-4 (the Intent after the
approval; "Use in viewsesh" names the workflow of each runner; "Age rule"
no longer attributes timestamp counting to REQ-SEC-151; "Verdict" and
"Recommended method" no longer wait for the approval D7141-082 gave;
wording and wrapping).
v1.5 (2026-12-09), mission 6126-1-node-python: `.python-version` moves
from 3.15.2 to 3.15.3 under D7141-070 and D7141-094, now that
`actions/python-versions` offers it (S7); "Verdict", "Facts", "Age
rule", "Hard blocks", "Install methods", "Platforms", "Recommended
method" and "Phase 2 test" describe 3.15.3, which passed on macOS arm64;
3.15.2's facts stay where they explain the move.
v1.6 (2026-12-09): independent doc review 6126-5 (wording in the Intent,
"Status", "Advisories", "Recommended method", "Phase 2 test" and
"Alternatives"; no fact changed).
v1.7 (2026-12-09), mission 305f-12-types-node: the CI runs of 3.15.3 on
all four runners, after the Status (approved by the session commander).
v1.8 (2026-12-10), mission 305f-7-records-v2: those CI runs count as
Phase 2 evidence for GitHub's build on Linux and Windows (the session
commander, 2026-12-10); the Status, "Platforms", its gaps and "Phase 2
test" say so.
v1.9 (2026-12-10): independent doc review 305f-7-docrev3-np (the CI
claims checked against both runs and pull request #47's branch;
"Platforms" and its gaps say GitHub's Windows build is python.org's
package; "Phase 2 test" drops "the first CI run" for the result, scopes
the local result's "Not run", and says the CI version is `setup-python`'s
report until #47's `ci:versions`).

Status: Python 3.15 approved at the Phase 2 gate (D7141-082, the
commander, 2026-12-09: "49-1) approved."), first at 3.15.2 with an
explicit exception for the advisories this record lists; 3.15.3, a
security release of the same line, is pinned under D7141-070, as
D7141-082 provides, since `actions/python-versions` lists it
(2026-12-09T00:44:26Z). D7141-082's exception still covers the one
advisory group 3.15.3 leaves, the SQLite 3.53.4 of its Windows builds.
Phase 2 test: 3.15.3 passed on macOS arm64 on 2026-12-09, in Astral's
build, and in CI the same day, in GitHub's build, on Linux x64, Windows
x64 and macOS arm64 (the runs below); not run on Linux or Windows arm64
(section "Phase 2 test").

CI runs: the repository's tests, REQ-ING-016's oracle test included,
passed under 3.15.3, as `actions/setup-python` installs it, on
`ubuntu-24.04` and `ubuntu-26.04` (ci run 48380175616) and on `xcode-27`
and `windows-2025` (platforms run 48380175236), for `main` at e3c01b5 on
2026-12-09: 362 of 362 on each.

## Verdict

Pin 3.15.3.

- 3.15.3 was published 2026-12-08T15:34:24Z (python.org's
  `release_date`, the later of that and its tag): 1 day 2 h old at
  2026-12-09T18:20Z, the time every age in this record is counted to
  (04:30Z in v1.0 to v1.4), and 30 days old at 2027-01-07T15:34:24Z.
  D7141-070's exception fits it on every condition (section "Age rule").
- It fixes advisories that affect 3.15.2: six CPython CVEs announced on
  the Python security list (severities Low and Medium), seven CVEs in the
  bundled libexpat, one in the zstd of the Windows builds, and fixes
  without a CVE, among them a buffer overflow when a `bytearray` is built
  from an iterator (S3, S4). So 3.15.2 is a hard block now that 3.15.3 is
  installable.
- What 3.15.3 leaves: the SQLite 3.53.4 of its Windows builds predates
  the 10 CVEs fixed in SQLite 3.54.0, and two CVEs announced in the same
  period are not named in its changelog (section "Advisories"). None of
  the affected modules is one the oracles need: they hash bytes and parse
  JSON (RFC-0002, "Hash definitions"), run with `-I` and read only
  synthetic fixtures, with no network, no archives and no XML
  (REQ-BLD-077, 078). The one oracle on the branch imports `argparse`,
  `hashlib`, `json`, `sys` and `typing` (S10).
- `actions/python-versions` lists 3.15.3 (release `3.15.3-48195386273`,
  2026-12-09T00:44:26Z) for darwin, win32 and Ubuntu 22.04, 24.04 and
  26.04, x64 and arm64, so `actions/setup-python` installs it (S7).

## Use in viewsesh

| Pin | Where | Jobs | Requirements |
|-----|-------|------|--------------|
| 3.15.3 | `.python-version` (3.15.2 from mission 7141-45 until this record's v1.5) | `test`, on `ubuntu-24.04` and `ubuntu-26.04` in `ci.yml` and on `xcode-27` and `windows-2025` in `platforms.yml`, through `actions/setup-python` with `python-version-file: .python-version` | REQ-BLD-076, 077, 078; D7141-058 |

D7141-058 allows independent test oracles in Python 3 with the standard
library only. Each oracle runs from the TypeScript test that uses it, in
isolated mode (`-I`), under the exact release `.python-version` names, on
macOS, Windows and Linux (REQ-BLD-078). On `docs/7141-64-pins-records`
at 4be661f the one oracle is
`fixtures/synthetic/generators/test/oracles/cc_api_blob_hash.py`, and
RFC-0002's line-hash recipe is the next; both workflows read
`.python-version` through `python-version-file`, so the move changes no
workflow (S10). D7141-009: CPython is open source under the PSF licence.

## Facts

| Field | Value | Source |
|-------|-------|--------|
| Release line | 3.15, "bugfix" status; first release 2026-10-09; end of life 2031-10 (PEP 790) | S5 |
| 3.15.3 published | python.org `release_date` 2026-12-08T15:34:24Z, `is_latest: true`; tag `v3.15.3` (object `fc794b278040b2d6dc305aa53c4e02c6981017f0`) by the release manager Hugo van Kemenade, tagger date 2026-12-08T12:07:03Z; the tag is not signed in git (GitHub: "unsigned") | S1, S6 |
| Age at 2026-12-09T18:20Z | 1 day 2 h 45 min, counted from python.org's `release_date`, the later of the two times; 30 days old at 2027-01-07T15:34:24Z | S1, S6 |
| What 3.15.3 is | "the third maintenance release of 3.15", with about 423 bugfixes, build improvements and documentation changes since 3.15.2; its changelog's "Security" section has 14 entries | S2, S3 |
| 3.15.2, the earlier pin | python.org `release_date` 2026-10-25T04:15:38Z; tag `v3.15.2` (object `a4ed3466611d5941876ff91610601eb29543a5ff`), tagger date 2026-10-25T16:57:52Z; "an expedited security release to address the compromised eMudhra intermediate CA keys" | S1, S2, S6 |
| Newer release | none on 2026-12-09; 3.15.3 is python.org's "latest" | S1 |
| Files on python.org | source tarballs; macOS installer "for macOS 10.15 and later"; Windows installers and embeddable packages for 64-bit, 32-bit and ARM64; the Python install manager; Android and iOS packages; no Linux binary | S2 |
| Checksums and signatures | a SHA-256 and a Sigstore bundle per file; SPDX SBOMs for the source and Windows files | S2 |
| Bundled in every build | libexpat 2.11.0 (`Modules/expat`; 2.9.0 in 3.15.2) | S8 |
| Bundled in the Windows builds | OpenSSL 3.5.10, SQLite 3.53.4, zstd 1.6.0, zlib-ng 2.2.5, xz 5.8.1, libffi 3.4.4, Tcl/Tk 9.0.5 (`PCbuild/get_externals.bat`; 3.15.2: OpenSSL 3.5.9, zstd 1.5.7, zlib-ng 2.2.4, Tcl/Tk 9.0.4) | S8 |
| `ensurepip`'s pip | 26.2.2 since 3.15.1, so CVE-2026-133949 (pip before 26.2.2) does not apply | S3, S4 |
| Licence, publisher | Python Software Foundation License Version 2, with other terms for parts, in `LICENSE`; the `python` organization on GitHub (77,996 stars, pushed 2026-12-09T17:47:13Z) | S6 |

This Mac's `python3` is Homebrew's 3.14.6 (`sqlite3.sqlite_version`
3.53.2, OpenSSL 3.6.2, expat 2.7.4). That describes this machine, not the
pin (S9).

## Age rule

RFC-0008 v1.4 ("Toolchain pins") counts a Python pin's age from "the
later of its git tag's tagger date and its `release_date` on python.org";
ages here are counted to the timestamp, as in [node.md](node.md). That
answers RFI 7141-49-3, which this record raised when RFC-0008 counted
from "its date on python.org". The order of the two times varies: for
3.15.2, python.org's `release_date` (04:15:38Z) came about 12.7 hours
before the tag (16:57:52Z), so its age counted from the tag; for 3.15.3
the tag (12:07:03Z) came about 3.5 hours before the `release_date`
(15:34:24Z), so its age counts from the `release_date` (S1, S6).

D7141-070's exception, checked for 3.15.3 against its wording:

| Condition | 3.15.3 | Evidence |
|-----------|--------|----------|
| A patch or minor release | yes: patch of 3.15.2 | S1 |
| Same major version | yes: 3, and the same 3.15 line | S1 |
| Same publisher | yes: python.org's files, tagged by the release manager who tagged 3.15.2 | S2, S6 |
| A published advisory or its release notes name a security fix | yes: the changelog's "Security" section names CVE-2026-115791, 124249, 116566, 115559, 107784 and 16052, libexpat 2.10.0 and 2.11.0 for seven CVEs, and zstd 1.6.0 for CVE-2026-124851; the CPython CVEs were announced on the `security-announce` list | S3, S4 |
| Of an already-approved package | yes: Python 3.15 (D7141-082) | D7141-082 |

The pull request that moves the pin cites the changelog's "Security"
section (S3).

## Advisories

Both advisory sources were queried: the GitHub advisory database
(`python/cpython` has no repository advisories; one CVE below is also an
unreviewed global advisory) and the vendor's own pages: the Python
`security-announce` list, the 3.15.3 changelog and release page (S2, S3,
S4, S11). None lists 3.15.3 as affected.

Affecting 3.15.2, fixed in 3.15.3 (from the 3.15.3 changelog's
"Security" section, severities from the announcements):

| CVE or issue | Severity | What |
|--------------|----------|------|
| CVE-2026-115791 | Medium | `gzip`, `tarfile` and `zipfile` command-line interfaces could import a module the archive just wrote |
| CVE-2026-124249 | Medium | `http.cookiejar` let an unrelated host delete a stored cookie |
| CVE-2026-116566 | Medium | `socket.getaddrinfo()` accepted null bytes in host and port |
| CVE-2026-115559 | Medium | `imaplib` STARTTLS treated buffered plaintext as protected |
| CVE-2026-107784 | Medium | Windows: `tarfile` filters accepted drive-relative paths |
| CVE-2026-16052 | Low | `http.cookies` allowed `;` in attribute values |
| CVE-2026-113351, 115506, 117610, 118370 | not stated by CPython | libexpat, fixed by 2.10.0 |
| CVE-2026-124317, 128241, 134703 | not stated by CPython | libexpat, fixed by 2.11.0 |
| CVE-2026-124851 | not stated by CPython | zstd in the Android, iOS and Windows builds, fixed by 1.6.0 |
| gh-158928, gh-160506, gh-160420, gh-158907, gh-160499 | no CVE | `bytearray` buffer overflow; Windows `realpath` and `zoneinfo` path escapes; proxy credentials sent to an origin; asyncio TLS memory growth |

Also:

- 3.15.3's Windows builds bundle OpenSSL 3.5.10 and zstd 1.6.0 but still
  SQLite 3.53.4 (S8). So 3.15.2's Windows OpenSSL 3.5.9 carries the 13
  low-severity OpenSSL advisories fixed in 3.5.10, and both releases'
  Windows SQLite predates the 10 CVEs the SQLite project lists as fixed in
  3.54.0 ([node.md](node.md), "Earlier pins"). The oracles do not import
  `sqlite3` (S10).
- CVE-2026-19552 (`ssl.get_server_certificate`, Low) and CVE-2026-103995
  (HTTP chunk parsing, Low) were announced in the same period; the 3.15.3
  changelog does not name them, so whether they affect 3.15.2 or 3.15.3 is
  unknown.
- CI's Python is not python.org's build on macOS and Linux (section
  "Install methods"): there OpenSSL and SQLite come from the runner image,
  and their versions are unknown.

## Hard blocks and yellow flags

Hard blocks, against aitools `reference/tool-evaluation-criteria.md`:
known security advisories in 3.15.2 and in what it bundles (section
"Advisories"), which block it now that 3.15.3 is installable. 3.15.3
clears the CPython, libexpat and Windows zstd ones and, in its Windows
builds, OpenSSL 3.5.9's, but not the Windows SQLite 3.53.4's, which
D7141-082's explicit exception covers. No other hard block: the
publisher is the PSF, the repository is active, and the files are the
project's own.

Yellow flags: none of the criteria's.

> I'd suggest CPython 3.15.3 for the test oracles; note:
>
> - Hard block, Windows builds only: their SQLite 3.53.4 predates 10
>   SQLite CVEs fixed in 3.54.0; the oracles do not use `sqlite3` (S8,
>   S10)
> - Note: under 30 days old until 2027-01-07T15:34:24Z; pinned under
>   D7141-070, citing its changelog (S1, S3)
> - Hard block: 3.15.2 is affected by the advisories 3.15.3 fixes (S3,
>   S4)
>
> Want to proceed, or should I look for alternatives?

## Install methods

| Method | Official | macOS | Windows | Linux | GitHub-hosted CI | Notes |
|--------|----------|-------|---------|-------|------------------|-------|
| `actions/setup-python` with `python-version-file: .python-version` | GitHub's Action; builds from `actions/python-versions` | n/a | n/a | n/a | Chosen (RFC-0008, "Toolchain", "Python") | 3.15.3 listed for darwin, win32, Ubuntu 22.04, 24.04 and 26.04, x64 and arm64; released there 2026-12-09T00:44:26Z (S7) |
| python.org installers | Yes | `.pkg`, macOS 10.15 and later | installer, embeddable package, install manager | none (source only) | n/a | The release manager's files, with Sigstore bundles (S2) |
| uv (`uv python install 3.15.3`) | No (Astral's `python-build-standalone` builds) | Yes | Yes | Yes | n/a | aitools' managed method on the commander's machines; 3.15.3 is in `python-build-standalone`'s release 20261208 (published 2026-12-09T03:19:51Z), which uv 0.13.13, this Mac's Homebrew build of 2026-12-04, does not yet offer (S9, S12) |
| Homebrew, Linux distributions, deadsnakes | No | Homebrew | n/a | distribution packages | n/a | Not evaluated |

How `actions/python-versions` makes its builds, read from its builder
code (S7): on Windows it takes python.org's packages and checks their
SHA-256 against python.org's Windows release manifest; on macOS and Linux
it builds from python.org's source tarball on GitHub's runners, against
the runner's OpenSSL (on macOS, Homebrew's `openssl@3`). So CI on macOS
and Linux runs a GitHub build of the release, not a python.org binary.
RFC-0008 asks only for the exact release (REQ-BLD-078), which this meets.

## Platforms

RFC-0008 REQ-BLD-081, for the platforms of D7141-085, which amends
D7141-059: Ubuntu 26.04 and 24.04, with 22.04, in this record's first
version, dropped.

| OS | Builds of 3.15.3 | CI runner | Phase 2 test |
|----|------------------|-----------|--------------|
| macOS | python.org `.pkg` (macOS 10.15 and later); `python-versions` darwin arm64 and x64; `python-build-standalone` (uv) | `xcode-27` (macOS 27.0.1, arm64) | Passed on this Mac (macOS 27.0.1, arm64), 2026-12-09, in `python-build-standalone`'s build; passed in CI, GitHub's build, on `xcode-27` (platforms run 48380175236) |
| Windows | python.org installer and embeddable package, x64 and ARM64; `python-versions` win32 x64 and arm64; `python-build-standalone` | `windows-2025` (x64) | Passed in CI, 2026-12-09, GitHub's build (python.org's package), on `windows-2025` x64 (platforms run 48380175236); arm64 not run |
| Linux | no python.org binary; `python-versions` Ubuntu 26.04 and 24.04, x64 and arm64; `python-build-standalone` | `ubuntu-24.04` and `ubuntu-26.04` (x64) | Passed in CI, 2026-12-09, GitHub's build, on `ubuntu-24.04` and `ubuntu-26.04` x64 (ci run 48380175616); arm64 not run |

Gaps: no run on Linux or Windows arm64, and none of python.org's macOS
build (GitHub's Windows build is python.org's package, section "Install
methods"; Linux has no python.org binary). The three builds (python.org,
GitHub's, Astral's) are of one source release but, outside Windows,
different binaries; an oracle's result is expected not to depend on
which, since it hashes and parses JSON with the standard library, and
Astral's and GitHub's both passed.

## Recommended method

- **CI**: as RFC-0008 has it, `actions/setup-python` at its pinned commit
  with `python-version-file: .python-version`, in the `test` job only.
  The oracle runner starts the interpreter with `-I` and fails naming the
  release when it finds none of the pinned minor version (REQ-BLD-078).
  Add a step after setup that prints
  `python -I -c "import sys; print(sys.version)"` and fails unless it
  starts with the pin.
- **Workstations**: any CPython 3.15 release, since the runner checks the
  minor version locally and the exact release only in CI: python.org's
  installer on macOS and Windows, or uv on every OS, which reads
  `.python-version` once a uv release offers the pin.
- **Pin**: 3.15.3 under D7141-070, citing the 3.15.3 changelog's
  "Security" section (S3); it meets the age by itself from
  2027-01-07T15:34:24Z. Each later 3.15 security release moves the same
  way, by an automated pull request once `pins.yml` runs and by an agent
  until then, once `actions/python-versions` lists it (D7141-094).

## Phase 2 test

For a runtime, the Phase 2 test is the version check and the repository's
own tests on each OS (the session commander's brief); RFI 7141-46-4
covers the CI runs. Pass: the interpreter prints 3.15.3, and `npm test`
in a checkout of this repository passes with REQ-ING-016's oracle test
run under it. Fail: another version, or a failing or skipped oracle test.

macOS and Linux (uv; aitools installs it, and it needs a uv release that
offers 3.15.3):

```sh
uv python install 3.15.3
PY="$(uv python find 3.15.3)"
"$PY" -I -c "import sys; print(sys.version.split()[0])"
"$PY" -I -c "import sqlite3, ssl, pyexpat; print(sqlite3.sqlite_version, ssl.OPENSSL_VERSION, pyexpat.EXPAT_VERSION)"
cd /path/to/a/checkout/of/viewsesh
PATH="$(dirname "$PY"):$PATH" npm test
```

Windows (PowerShell 7):

```powershell
uv python install 3.15.3
$PY = uv python find 3.15.3
& $PY -I -c "import sys; print(sys.version.split()[0])"
& $PY -I -c "import sqlite3, ssl, pyexpat; print(sqlite3.sqlite_version, ssl.OPENSSL_VERSION, pyexpat.EXPAT_VERSION)"
Set-Location C:\path\to\a\checkout\of\viewsesh
$env:PATH = "$(Split-Path $PY);$env:PATH"
npm test
```

uv installs Astral's build, not python.org's or GitHub's (section
"Install methods"); CI tests GitHub's build ("Result in CI", below).

Result, mission 6126-1-node-python on macOS 27.0.1 arm64,
2026-12-09T18:23Z (S9):

- `uv python install 3.15.3` with uv 0.13.13 failed: "No download found
  for request: cpython-3.15.3-macos-aarch64-none". The build uv would
  install was taken instead from `python-build-standalone`'s release
  20261208: `cpython-3.15.3+20261208-aarch64-apple-darwin-install_only.tar.gz`,
  SHA-256 `2e5873741d304c5fabb56083789af1888fd2a8320cc231ab4dbeb7a131b74253`,
  which matches the release's `SHA256SUMS` and GitHub's asset digest;
- the interpreter printed 3.15.3 (`3.15.3 (main, Dec  8 2026, 22:22:32)
  [Clang 23.1.3 ]`), with SQLite 3.55.0, OpenSSL 3.5.10 and expat 2.11.0;
- `npm test` on `docs/7141-64-pins-records` at 4be661f, with this
  interpreter first on `PATH` and Node 26.15.0: 362 tests, 362 passed,
  0 failed, 0 skipped, REQ-ING-016's oracle test included.

Pass on macOS arm64, for Astral's build. Not run in this test:
python.org's and GitHub's builds, Windows, Linux (CI's runs, below, cover
GitHub's build on all three OSes). Nothing was installed on the machine;
the archive stays in the mission's untracked scratch directory. Earlier,
mission 7141-49 ran the command forms under this Mac's Homebrew Python
3.14.6 over `chore/7141-45-repo-sync` at d81c47c (277 of 277 tests
passed), with no pin installed; the oracle test does not yet check the
minor version (RFC-0008, "Changes other documents need").

Result in CI, 2026-12-09, GitHub's build as `actions/setup-python`
installs it ("CI runs", after the Status): `setup-python` printed
"Successfully set up CPython (3.15.3)" and `npm test` passed, 362 of 362
with REQ-ING-016's oracle test, on `ubuntu-24.04` and `ubuntu-26.04`
(ci run 48380175616), `windows-2025` and `xcode-27` (platforms run
48380175236). Pass on Linux x64, Windows x64 and macOS arm64 for
GitHub's build. The version is `setup-python`'s report: no step printed
the interpreter's own version, which arrives with pull request #47's
`ci:versions`.

## Alternatives

- **3.15.2**, the pin until this record's v1.5: meets the age, but the
  advisories 3.15.3 fixes affect it.
- **3.14.10** (2026-10-25) or **3.14.11** (2026-12-08, in
  `actions/python-versions` since 2026-12-09T00:39:26Z): the 3.14 line is
  also in bugfix status; their security content was not checked (S1, S5,
  S7).
- **No Python**: oracles in TypeScript; rejected by RFC-0008
  ("Languages"), since an oracle in the language of the code it checks is
  less independent (RFC-0002 REQ-PRV-029).

## Sources

Accessed 2026-12-09: for 3.15.2 between 04:25Z and 04:50Z (mission
7141-49), for 3.15.3 between 18:19Z and 18:30Z (mission 6126-1).

- S1: <https://www.python.org/api/v2/downloads/release/?is_published=true>,
  read with chrome-devtools: `release_date` and `is_latest` of every
  release since 2026-09-01, and at 18:25Z of 3.15.3, 3.15.2 and 3.14.11.
- S2: <https://www.python.org/downloads/release/python-3152/> and
  <https://www.python.org/downloads/release/python-3153/>, read with
  chrome-devtools: release notes, security content, files, Sigstore and
  SBOM columns.
- S3: <https://docs.python.org/release/3.15.3/whatsnew/changelog.html>,
  "Security" sections of 3.15.3, 3.15.2 and 3.15.1, read with
  chrome-devtools (3.15.3's re-read at 18:25Z).
- S4: the archive of Python's `security-announce` mailing list on
  <https://mail.python.org/archives/> ("latest" view), read with
  chrome-devtools: the announcements of 2026-10-27 to 2026-11-23 and
  their severities.
- S5: <https://devguide.python.org/versions/>, read with chrome-devtools.
- S6: `gh api repos/python/cpython/git/ref/tags/<tag>` and
  `.../git/tags/<sha>` for v3.15.2 and v3.15.3; `LICENSE` at v3.15.2;
  `gh api repos/python/cpython` (stars, last push).
- S7: `actions/python-versions`: `versions-manifest.json` (3.15.3 not
  listed at 04:30Z, listed at 18:19Z), the releases
  `3.15.3-48195386273`, `3.14.11-48195171397` and `3.15.2-40340363276`,
  and `builders/win-python-builder.psm1`, `nix-python-builder.psm1`,
  `macos-python-builder.psm1` and `python-builder.psm1` (`gh api`).
- S8: `PCbuild/get_externals.bat` and `Modules/expat/expat.h` of
  `python/cpython` at v3.15.2 and v3.15.3 (`gh api`).
- S9: this Mac, 2026-12-09: `python3 -I -c ...` (Homebrew 3.14.6);
  mission 7141-49's `phase2_local.sh` and `phase2-npm-test.log`; mission
  6126-1's `phase2-python.sh`, `phase2-python-pbs.sh`,
  `phase2-python.log` and `phase2-python-npm-test.log`; all in the
  missions' scratch directories, not committed.
- S10: `docs/7141-64-pins-records` at 4be661f: `.python-version`,
  `.github/workflows/ci.yml` and `platforms.yml`, and the oracle's
  imports; earlier, `chore/7141-45-repo-sync` at d81c47c (`git -C <repo>
  show` and `ls-tree`).
- S11: `gh api "repos/python/cpython/security-advisories"` (none) and
  `gh api "advisories?cve_id=CVE-2026-115791"` (GHSA-mcvr-4p4q-h9hh,
  unreviewed).
- S12: `gh api "repos/astral-sh/python-build-standalone/releases?per_page=3"`
  and `.../releases/tags/20261208`, asset names, digests and
  `SHA256SUMS`; aitools `registries/tool-registry.json`, entry `python`,
  at `origin/main`.
- [RFC-0008](../../../rfcs/0008-repository-build-release.md) "Languages",
  "Toolchain", "Toolchain pins" and "CI workflows";
  [RFC-0002](../../../rfcs/0002-data-model-provenance-dedup.md) "Hash
  definitions" and REQ-PRV-029; [RFC-0004](../../../rfcs/0004-threat-model.md)
  REQ-SEC-151.
