# Python tool evaluation: CPython 3.15.2

**Intent**: **Purpose**: Record one `/tool-eval` evaluation of CPython
3.15.2, the release that mission 7141-45 pins in `.python-version` for
the standard-library test oracles, so each pull request that adds or
moves the pin can name it (REQ-SEC-151, D7141-080, RFC-0008 REQ-BLD-088).
**Scope**: CPython as the test oracles use it (D7141-058): facts, the age
rule, advisories in CPython and in what its builds bundle, platforms, the
CI install and the Phase 2 test. NOT `actions/setup-python`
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

Status: Python 3.15 approved at the Phase 2 gate, at 3.15.2, with an
explicit exception for the advisories this record lists (D7141-082, the
commander, 2026-12-09: "49-1) approved."); 3.15.3 and later security
releases fall under D7141-070, and the pin moves to 3.15.3 once
`actions/python-versions` offers it. Phase 2 test: not run; 3.15.2 is not
installed on any machine (section "Phase 2 test").

## Verdict

Approve only by explicit exception, then re-pin to 3.15.3.

- 3.15.2 meets REQ-SEC-151's age: 44 days old at 2026-12-09T04:30Z, the
  time every age in this record is counted to. It was itself an expedited
  security release (S2).
- 3.15.3, published 2026-12-08T15:34:24Z, fixes advisories that affect
  3.15.2: six CPython CVEs announced on the Python security list
  (severities Low and Medium), seven CVEs in the bundled libexpat, one in
  the zstd of the Windows builds, and fixes without a CVE, among them a
  buffer overflow when a `bytearray` is built from an iterator (S3, S4).
  That is a hard block for 3.15.2.
- None of the affected modules is one the oracles need: they hash bytes
  and parse JSON (RFC-0002, "Hash definitions"), run with `-I` and read
  only synthetic fixtures, with no network, no archives and no XML
  (REQ-BLD-077, 078). The one oracle on 7141-45's branch imports
  `argparse`, `hashlib`, `json`, `sys` and `typing` (S10); whether the
  `bytearray` overflow is reachable through them was not checked.
- 3.15.3 is a patch release of the same minor, from the same release
  manager, and its changelog names security fixes, so D7141-070's
  exception fits it once Python is an approved package (RFI 7141-49-1,
  explained in [node.md](node.md), "Age rule"), as it is since D7141-082.
  It is not yet in `actions/python-versions`, so `actions/setup-python`
  cannot install it (S7). Re-pin when it is listed there, or from
  2027-01-07T15:34:24Z by the age rule alone.

## Use in viewsesh

| Pin | Where | Jobs | Requirements |
|-----|-------|------|--------------|
| 3.15.2 | `.python-version` (7141-45) | `test`, on `ubuntu-24.04` and `ubuntu-26.04` in `ci.yml` and on `xcode-27` and `windows-2025` in `platforms.yml`, through `actions/setup-python` with `python-version-file: .python-version` | REQ-BLD-076, 077, 078; D7141-058 |

D7141-058 allows independent test oracles in Python 3 with the standard
library only. Each oracle runs from the TypeScript test that uses it, in
isolated mode (`-I`), under the exact release `.python-version` names, on
macOS, Windows and Linux (REQ-BLD-078). On 7141-45's branch the one
oracle is `fixtures/synthetic/generators/test/oracles/cc_api_blob_hash.py`,
and RFC-0002's line-hash recipe is the next (S10). D7141-009: CPython is
open source under the PSF licence.

## Facts

| Field | Value | Source |
|-------|-------|--------|
| Release line | 3.15, "bugfix" status; first release 2026-10-09; end of life 2031-10 (PEP 790) | S5 |
| 3.15.2 published | python.org `release_date` 2026-10-25T04:15:38Z; tag `v3.15.2` (object `a4ed3466611d5941876ff91610601eb29543a5ff`) by the release manager Hugo van Kemenade, tagger date 2026-10-25T16:57:52Z | S1, S6 |
| Age at 2026-12-09T04:30Z | 44 days 11 h counted from the tag, the later of the two times; 30 days old since 2026-11-24T16:57:52Z | S1, S6 |
| What 3.15.2 was | "an expedited security release to address the compromised eMudhra intermediate CA keys": CVE-2026-115557 and CVE-2026-114583, and a `http.cookiejar` fix | S2 |
| Newer release | 3.15.3, python.org `release_date` 2026-12-08T15:34:24Z (tag 2026-12-08T12:07:03Z); python.org's "latest"; 30 days old at 2027-01-07T15:34:24Z | S1, S6 |
| Files on python.org | source tarballs; macOS installer "for macOS 10.15 and later"; Windows installers and embeddable packages for 64-bit, 32-bit and ARM64; the Python install manager; Android and iOS packages; no Linux binary | S2 |
| Checksums and signatures | a SHA-256 and a Sigstore bundle per file; SPDX SBOMs for the source and Windows files | S2 |
| Bundled in every build | libexpat 2.9.0 (`Modules/expat`) | S8 |
| Bundled in the Windows builds | OpenSSL 3.5.9, SQLite 3.53.4, zstd 1.5.7, zlib-ng 2.2.4, xz 5.8.1, libffi 3.4.4, Tcl/Tk 9.0.4 (`PCbuild/get_externals.bat`) | S8 |
| `ensurepip`'s pip | 26.2.2 since 3.15.1, so CVE-2026-133949 (pip before 26.2.2) does not apply | S3, S4 |
| Licence, publisher | Python Software Foundation License Version 2, with other terms for parts, in `LICENSE`; the `python` organization on GitHub (78,065 stars, pushed 2026-12-08) | S6 |

This Mac's `python3` is Homebrew's 3.14.6 (`sqlite3.sqlite_version`
3.53.2, OpenSSL 3.6.2, expat 2.7.4). That describes this machine, not the
pin (S9).

## Age rule

RFC-0008 v1.4 ("Toolchain pins") counts a Python pin's age from "the
later of its git tag's tagger date and its `release_date` on python.org";
ages here are counted to the timestamp, as in [node.md](node.md). That
answers RFI 7141-49-3, which this record raised when RFC-0008 counted
from "its date on python.org". For 3.15.2, python.org's `release_date`
(04:15:38Z) is about 12.7 hours before the tag was made (16:57:52Z), so
the field is not a publication time, and the rule counts from the tag.
Either way 3.15.2 meets the age.

## Advisories

Both advisory sources were queried: the GitHub advisory database
(`python/cpython` has no repository advisories; one CVE below is also an
unreviewed global advisory) and the vendor's own pages: the Python
`security-announce` list, the 3.15.3 changelog and release page (S2, S3,
S4, S11).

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
  3.54.0 ([node.md](node.md), "Advisories").
- CVE-2026-19552 (`ssl.get_server_certificate`, Low) and CVE-2026-103995
  (HTTP chunk parsing, Low) were announced in the same period; the 3.15.3
  changelog does not name them, so whether they affect 3.15.2 or 3.15.3 is
  unknown.
- CI's Python is not python.org's build on macOS and Linux (section
  "Install methods"): there OpenSSL and SQLite come from the runner image,
  and their versions are unknown.

## Hard blocks and yellow flags

Hard blocks, against aitools `reference/tool-evaluation-criteria.md`:
known security advisories, in 3.15.2 and in what it bundles (section
"Advisories"). 3.15.3 clears the CPython, libexpat and Windows zstd ones
and, in its Windows builds, OpenSSL 3.5.9's, but not the Windows SQLite
3.53.4's; it is 0 days old and not yet installable by
`actions/setup-python`. No other hard block: the publisher is the PSF, the
repository is active, and the files are the project's own.

Yellow flags: none of the criteria's.

> I'd suggest CPython 3.15.2 for the test oracles, but note:
>
> - Hard block: 3.15.3 (2026-12-08) fixes six CPython CVEs, seven libexpat
>   CVEs and a Windows zstd CVE that affect 3.15.2 (S3, S4)
> - Note: the one oracle on 7141-45's branch imports none of the affected
>   modules (S10)
> - Note: re-pin to 3.15.3 once `actions/python-versions` lists it and
>   Python is approved (D7141-070), or from 2027-01-07T15:34:24Z (S1, S7)
>
> Want to proceed, or should I look for alternatives?

## Install methods

| Method | Official | macOS | Windows | Linux | GitHub-hosted CI | Notes |
|--------|----------|-------|---------|-------|------------------|-------|
| `actions/setup-python` with `python-version-file: .python-version` | GitHub's Action; builds from `actions/python-versions` | n/a | n/a | n/a | Chosen (RFC-0008, "Toolchain", "Python") | 3.15.2 listed for darwin, win32, Ubuntu 22.04, 24.04 and 26.04, x64 and arm64; released there 2026-10-26T14:51:09Z (S7) |
| python.org installers | Yes | `.pkg`, macOS 10.15 and later | installer, embeddable package, install manager | none (source only) | n/a | The release manager's files, with Sigstore bundles (S2) |
| uv (`uv python install 3.15.2`) | No (Astral's `python-build-standalone` builds) | Yes | Yes | Yes | n/a | aitools' managed method on the commander's machines; 3.15.2 in its releases of 2026-11-24 and 2026-12-01, 3.15.3 in 2026-12-08's (S12) |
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

| OS | Builds of 3.15.2 | CI runner | Phase 2 test |
|----|------------------|-----------|--------------|
| macOS | python.org `.pkg` (macOS 10.15 and later); `python-versions` darwin arm64 and x64; uv | `xcode-27` (macOS 27.0.1, arm64) | Not run. The command forms ran on this Mac (macOS 27.0.1, arm64) under its Homebrew Python 3.14.6, not the pin |
| Windows | python.org installer and embeddable package, x64 and ARM64; `python-versions` win32 x64 and arm64; uv | `windows-2025` (x64) | Not run |
| Linux | no python.org binary; `python-versions` Ubuntu 26.04 and 24.04, x64 and arm64; uv | `ubuntu-24.04` and `ubuntu-26.04` (x64) | Not run |

Gaps: no run of 3.15.2 on any OS. The three builds (python.org, GitHub's,
Astral's) are of one source release but are different binaries; an
oracle's result is expected not to depend on which, since it hashes and
parses JSON with the standard library, but that is not tested.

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
  `.python-version`.
- **Pin**: keep 3.15.2 for 7141-45 by the commander's explicit exception
  (D7141-082); re-pin `.python-version` to 3.15.3 under D7141-070 once
  `actions/python-versions` lists it, citing the 3.15.3 changelog's
  "Security" section, or by the age rule from 2027-01-07T15:34:24Z.

## Phase 2 test

For a runtime, the Phase 2 test is the version check and the repository's
own tests on each OS (the session commander's brief); RFI 7141-46-4
covers the CI runs. Pass: the interpreter prints 3.15.2, and `npm test`
in a checkout of `chore/7141-45-repo-sync` passes with REQ-ING-016's
oracle test run under it. Fail: another version, or a failing or skipped
oracle test.

macOS and Linux (uv; aitools installs it):

```sh
uv python install 3.15.2
PY="$(uv python find 3.15.2)"
"$PY" -I -c "import sys; print(sys.version.split()[0])"
"$PY" -I -c "import sqlite3, ssl, pyexpat; print(sqlite3.sqlite_version, ssl.OPENSSL_VERSION, pyexpat.EXPAT_VERSION)"
cd /path/to/a/checkout/of/chore-7141-45-repo-sync
PATH="$(dirname "$PY"):$PATH" npm test
```

Windows (PowerShell 7):

```powershell
uv python install 3.15.2
$PY = uv python find 3.15.2
& $PY -I -c "import sys; print(sys.version.split()[0])"
& $PY -I -c "import sqlite3, ssl, pyexpat; print(sqlite3.sqlite_version, ssl.OPENSSL_VERSION, pyexpat.EXPAT_VERSION)"
Set-Location C:\path\to\a\checkout\of\chore-7141-45-repo-sync
$env:PATH = "$(Split-Path $PY);$env:PATH"
npm test
```

uv installs Astral's build, not python.org's or GitHub's (section
"Install methods"); the first CI run tests GitHub's build on all three
OSes.

Result, mission 7141-49 on macOS 27.0.1 arm64, 2026-12-09: 3.15.2 was not
installed (installing is outside the mission). `npm test` over the tree
of `chore/7141-45-repo-sync` at d81c47c, exported with `git archive`, ran
with this Mac's Homebrew Python 3.14.6 and Node 26.3.1: 277 tests, 277
passed, REQ-ING-016's oracle test included (S9). That proves the
commands, not the pin; the oracle test does not yet check the minor
version (RFC-0008, "Changes other documents need"). Not run: 3.15.2,
Windows, Linux. If the commander rejects the pin, remove it with
`uv python uninstall 3.15.2`.

## Alternatives

- **3.15.3 now**: fixes the advisories above, but is under 30 days old
  and not yet installable by `actions/setup-python` (S7).
- **3.14.10** (2026-10-25) or **3.14.11** (2026-12-08): the 3.14 line is
  also in bugfix status. 3.14.10 came out with 3.15.2, before 3.15.3's
  fixes, and 3.14.11 is as young as 3.15.3; their security content was
  not checked (S1, S5).
- **No Python**: oracles in TypeScript; rejected by RFC-0008
  ("Languages"), since an oracle in the language of the code it checks is
  less independent (RFC-0002 REQ-PRV-029).

## Sources

Accessed 2026-12-09 between 04:25Z and 04:50Z.

- S1: <https://www.python.org/api/v2/downloads/release/?is_published=true>,
  read with chrome-devtools: `release_date` and `is_latest` of every
  release since 2026-09-01.
- S2: <https://www.python.org/downloads/release/python-3152/> and
  <https://www.python.org/downloads/release/python-3153/>, read with
  chrome-devtools: release notes, security content, files, Sigstore and
  SBOM columns.
- S3: <https://docs.python.org/release/3.15.3/whatsnew/changelog.html>,
  "Security" sections of 3.15.3, 3.15.2 and 3.15.1, read with
  chrome-devtools.
- S4: the archive of Python's `security-announce` mailing list on
  <https://mail.python.org/archives/> ("latest" view), read with
  chrome-devtools: the announcements of 2026-10-27 to 2026-11-23 and
  their severities.
- S5: <https://devguide.python.org/versions/>, read with chrome-devtools.
- S6: `gh api repos/python/cpython/git/ref/tags/<tag>` and
  `.../git/tags/<sha>` for v3.15.2 and v3.15.3; `LICENSE` at v3.15.2;
  `gh api repos/python/cpython` (stars, last push).
- S7: `actions/python-versions`: `versions-manifest.json` (3.15.2 listed,
  3.15.3 not, on 2026-12-09), the release `3.15.2-40340363276`, and
  `builders/win-python-builder.psm1`, `nix-python-builder.psm1`,
  `macos-python-builder.psm1` and `python-builder.psm1` (`gh api`).
- S8: `PCbuild/get_externals.bat` and `Modules/expat/expat.h` of
  `python/cpython` at v3.15.2 and v3.15.3 (`gh api`).
- S9: this Mac, 2026-12-09: `python3 -I -c ...` (Homebrew 3.14.6), and
  the script `phase2_local.sh` with its log `phase2-npm-test.log` in the
  mission's scratch directory, not committed.
- S10: `chore/7141-45-repo-sync` at d81c47c: `.python-version`,
  `.github/workflows/ci.yml` and the oracle file list (`git -C <repo>
  show` and `ls-tree`).
- S11: `gh api "repos/python/cpython/security-advisories"` (none) and
  `gh api "advisories?cve_id=CVE-2026-115791"` (GHSA-mcvr-4p4q-h9hh,
  unreviewed).
- S12: `gh api "repos/astral-sh/python-build-standalone/releases?per_page=3"`,
  asset names; aitools `registries/tool-registry.json`, entry `python`, at
  `origin/main`.
- [RFC-0008](../../../rfcs/0008-repository-build-release.md) "Languages",
  "Toolchain", "Toolchain pins" and "CI workflows";
  [RFC-0002](../../../rfcs/0002-data-model-provenance-dedup.md) "Hash
  definitions" and REQ-PRV-029; [RFC-0004](../../../rfcs/0004-threat-model.md)
  REQ-SEC-151.
