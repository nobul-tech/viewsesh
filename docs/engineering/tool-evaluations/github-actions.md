# GitHub Actions tool evaluation: checkout, setup-node, setup-python

**Intent**: **Purpose**: Record one `/tool-eval` evaluation of the three
first-party GitHub Actions the CI workflows use, at the versions and commit
SHAs that mission 7141-45 pinned, so the pull request that adds the
workflows can cite it (REQ-SEC-151, D7141-080). **Scope**:
`actions/checkout` v7.0.1, `actions/setup-node` v7.1.0 and
`actions/setup-python` v7.1.0: facts, the age rule, advisories, token
permissions, pins and the Phase 2 test. NOT `zizmorcore/zizmor-action`
([zizmor.md](zizmor.md)). NOT the workflows themselves. **Audience**: The
commander, who approved the three Actions by exception (D7141-093), and
reviewers of the CI pull request.

v1.0 (2026-12-09), mission 7141-47-actions-eval.
v1.1 (2026-12-09, mission 7141-53-ci-remediate): approved by explicit
exception (D7141-093); the jobs follow D7141-085 and D7141-095 (Linux in
`ci.yml`, macOS and Windows in `platforms.yml`); setup-python's Ubuntu
26.04 builds; the setup-node follow-up.
v1.2 (2026-12-09): independent doc review 1949-5-docrev-actions (the
runners in "Platforms", D7141-070 after D7141-093, the Dependabot re-pin,
D7141-095's local Phase 2 tests).
v1.3 (2026-12-09, mission 6126-2-gh-actions): releases and lockfiles
re-checked in the afternoon, no fixed release yet (section "Advisories",
"Re-check"); the runtimes are Node 26.15.0 and Python 3.15.3 (mission
6126-1's moves of `.node-version` and `.python-version`); the `trailers`
job added; Phase 2 passed in the first CI runs.
v1.4 (2026-12-09): independent doc review 6126-7-docrev-actions (which
3.15.2 build mission 7141-53 re-read; "both runtimes" in "Platforms").
v1.5 (2026-12-09), mission 6126-11-approvals: the "Phase 2 test" Pass
criteria add `trailers` on the push to `main` (doc review 6126-7).
v1.6 (2026-12-09): independent doc review 6126-12-rereview (the Pass
criteria's wording and wrapping).
v1.7 (2026-12-09), mission 7141-64-pins-records: Phase 2 with Node
26.15.0 and Python 3.15.3 passed on the Linux runners (pull request #9's
`ci` run 48378682094); macOS and Windows wait for `platforms.yml` after
the merge.
v1.8 (2026-12-09): independent doc review 305f-7-docrev-a154 of commit
a154a15: with 26.15.0 and 3.15.3, Phase 2 also passed on macOS and
Windows (`platforms.yml` run 48380175236) and `trailers` on the push to
`main` (`ci.yml` run 48380175616); the Status, "Platforms" and "Phase 2
test" say so; the 26.15.0 results get their own list; S15.

Status: approved by explicit exception for the advisories in the npm
packages each Action bundles (D7141-093, the commander, 2026-12-09: "79)
approved as suggested"), at the pins below, and re-pinned when fixed
releases ship ("Recommended method"). With the scaffolding, setup-node
gives way to a checksum-verified download of the official Node binaries
(follow-up; "Alternatives"). Phase 2 test: passed in CI on 2026-12-09 on
all four runners, with Node 26.13.1 and Python 3.15.2, and again with
26.15.0 and 3.15.3 (section "Phase 2 test").

## Verdict

Approve only by explicit exception. The three Actions are GitHub's own
(the verified `actions` organization), MIT, active, and the official way
to check out the repository and install the exact Node and Python
releases RFC-0008 names on GitHub-hosted runners. No advisory names the
Actions themselves. But each locks, as runtime dependencies, npm packages
that published advisories affect (section "Advisories"): `undici` in all
three, high severity included, and `fast-xml-parser`, `minimatch` and
`smol-toml` in the two setup Actions. No release of `actions/checkout`
locks a fixed `undici`, so no version of it avoids the hard block. With
the exception, keep 7141-45's pins and re-pin as "Recommended method"
says.

## Use in viewsesh

| Action | Pin | Jobs in `ci.yml` and `platforms.yml` | Requirements |
|--------|-----|--------------------------------------|--------------|
| `actions/checkout` | v7.0.1, `3d3c42e5aac5ba805825da76410c181273ba90b1` | `ci.yml`: `guard` (`fetch-depth: 0`), `test`, `trailers`, `workflow-lint`; `platforms.yml`: `test`; each with `persist-credentials: false` | REQ-SEC-152 |
| `actions/setup-node` | v7.1.0, `949feb2413d6458794dcd2491c4babbbce0c15c1` | `ci.yml`: `guard`, `test`, `trailers`; `platforms.yml`: `test`; `node-version-file: .node-version` (26.15.0) | REQ-BLD-009, 010 |
| `actions/setup-python` | v7.1.0, `6d4fd22b20465ccc0f7354476588e8df7c9ca0e0` | `test` in both; `python-version-file: .python-version` (3.15.3) | REQ-BLD-078 |

Mission 7141-45 pinned all three in `ci.yml`. Since D7141-095, pull
requests run `ci.yml`'s Linux jobs only, and `platforms.yml` runs the
`test` job on macOS and Windows after each merge to `main` and nightly
(mission 7141-53). Mission 7141-60 added the `trailers` job (PR #6), on
pushes to `main` only, with the same checkout and setup-node pins. Mission
6126-1 moved `.node-version` from 26.13.1 to 26.15.0 and `.python-version`
from 3.15.2 to 3.15.3 on 2026-12-09 ([node.md](node.md),
[python.md](python.md)).

RFC-0008 v1.1 lists checkout, Node setup and Python setup among the setup
steps exempt from REQ-BLD-030 ("CI workflows"), and names
`actions/setup-python`, pinned by commit SHA, for the test oracles ("Toolchain")
(S12). D7141-080 puts GitHub Actions under REQ-SEC-151's age rule and
D7141-070's exception, and requires this record. D7141-009: all three are MIT.

## Facts

| Field | checkout | setup-node | setup-python | Source |
|-------|----------|------------|--------------|--------|
| Pinned release published | 2026-07-20T15:10:05Z | 2026-10-08T02:52:34Z | 2026-10-22T02:56:04Z | S1 |
| Age on 2026-12-09T03:34Z, to the timestamp (REQ-SEC-151) | 141 days; 30 days old since 2026-08-19T15:10:05Z | 62 days; 30 days old since 2026-11-07T02:52:34Z | 48 days; 30 days old since 2026-11-21T02:56:04Z | S1 |
| Tag and commit | lightweight tag on the pinned commit (committed 2026-07-17T18:45:11Z); release not immutable | lightweight tag on the pinned commit (committed 2026-10-08T02:43:26Z); release immutable | lightweight tag on the pinned commit (committed 2026-10-22T02:33:06Z); release immutable | S1, S2 |
| Newest release (unchanged at the v1.3 re-check, 2026-12-09T18:25Z) | v7.0.1 is the newest v7; v6.1.0 to v2.8.0, published the same day after it, backport `allow-unsafe-pr-checkout` to older majors | v7.2.0, 2026-12-02T02:48:31Z, commit `8fccf151e3ba8038c300f83b40c8fd1e94f9c5ce`: 7 days old | v7.1.0 | S1, S2 |
| Runtime | `node24` | `node24` | `node24` | S4 |
| Licence | MIT | MIT | MIT | S5 |
| Publisher | organization `actions` ("GitHub Actions"), verified on GitHub, created 2018-10-10 | same | same | S5 |
| Adoption | 9,069 stars, 2,747 forks | 5,040 stars, 1,736 forks | 2,266 stars, 759 forks | S5 |
| Maintainers (commits, top humans) | `ericsciple` 68, `jww3` 13, `cory-miller` 12, `thboop` 12 | `dmitry-shibanov` 48, `aminya` 27, `jef` 21, `maxim-lobanov` 20 | `konradpabjan` 45, `dmitry-shibanov` 42, `marko-zivic-93` 27, `dsame` 23 | S6 |
| Last commit on `main` | 2026-07-20 | 2026-12-08 | 2026-11-19 | S6 |
| Security policy | none in the repository's community profile; the organization default (`actions/.github` SECURITY.md) applies; private vulnerability reporting on | same | same | S7 |
| Advisories naming the Action | none | none | none | S8 |
| Advisories in its locked runtime npm packages | 11, all `undici` 6.27.0 (24 packages checked) | 10: `undici` 6.29.0 (5), `fast-xml-parser` 5.7.2 (2), `minimatch` 10.2.6 (2), `smol-toml` 1.7.1 (1) (59 checked) | 9: `undici` 6.29.0 (5), `fast-xml-parser` 5.11.2 (2), `minimatch` 10.2.5 (2) (46 checked) | S9 |
| Token permissions the README recommends | `contents: read`, unless the `token` or `ssh-key` input is given | `contents: read` | `contents: read` | S10 |
| Token use | `token` defaults to `github.token` and fetches the repository; `persist-credentials: false` keeps it out of the git configuration | `token` defaults to `github.token` on github.com and pulls Node from `actions/node-versions` | `token` defaults likewise and pulls Python from `actions/python-versions` | S4 |
| Where the runtime comes from | n/a | the runner's tool cache, then `actions/node-versions` releases, then Node.js dist "on miss or failure"; 26.15.0 is listed for darwin, linux and win32, x64 and arm64 (its release published 2026-12-09T15:40:12Z; 26.13.1 before it) | the tool cache, then `actions/python-versions` GitHub Releases; 3.15.3 is listed for darwin, win32 and Linux 22.04, 24.04 and 26.04, x64 and arm64 (its release published 2026-12-09T00:44:26Z; 3.15.2 before it, whose 26.04 build mission 7141-53 re-read) | S10, S11 |

Since v7, checkout refuses to check out a fork pull request's code under
`pull_request_target` or `workflow_run` unless `allow-unsafe-pr-checkout`
is `true` (S10), which backs REQ-SEC-152's third clause. Its README also
says the project is "not taking contributions" but will "still provide
security updates" (S10).

## Advisories

Each Action's `package-lock.json` at its pinned commit, non-dev packages
only, against GitHub's advisory database (S9):

| Advisory | Severity | Package: vulnerable range (first patched) | Published | Locked by |
|----------|----------|-------------------------------------------|-----------|-----------|
| GHSA-2m5v-pch6-74hx (CVE-2026-109383): TLS certificate validation bypass via dropped `tls` options in `Agent` | high | `undici` >=4.0.0, <6.29.1 (6.29.1) | 2026-10-27 | all three |
| GHSA-qrxm-fqhp-jwvm (CVE-2026-87018): denial of service via TLS 1.2 certificate-changing renegotiation | high | `undici` >=4.2.1, <6.29.1 (6.29.1) | 2026-10-27 | all three |
| GHSA-xjj6-f33q-929c (CVE-2026-109869): denial of service via excessive content-encodings | high | `undici` >=6.23.0, <6.29.1 (6.29.1) | 2026-10-23 | all three |
| GHSA-9fm3-97px-rjf6 (CVE-2026-109932): WebSocket client denial of service via PONG buffering | medium | `undici` >=5.15.0, <6.29.1 (6.29.1) | 2026-10-27 | all three |
| GHSA-4qv8-2p9j-2685 (CVE-2026-109924): denial of service via the `EventSource` parser | medium | `undici` >=6.5.0, <6.29.1 (6.29.1) | 2026-10-23 | all three |
| GHSA-rfgv-xxqx-mfg5 (CVE-2026-19534): denial of service via an unrequested WebSocket subprotocol | high | `undici` >=6.7.0, <6.28.1 (6.28.1) | 2026-09-29 | checkout |
| GHSA-3wwx-pv8p-q78v (CVE-2026-85024): denial of service in WebSocket permessage-deflate | medium | `undici` >=6.25.0, <6.28.1 (6.28.1) | 2026-09-28 | checkout |
| GHSA-r53p-7pc4-xj5r (CVE-2026-18540): response splitting via the retry interceptor | low | `undici` <6.28.1 (6.28.1) | 2026-09-29 | checkout |
| GHSA-8xcm-r25x-g524 (CVE-2026-16728): response desynchronization via the retry interceptor | medium | `undici` <6.28.0 (6.28.0) | 2026-08-03 | checkout |
| GHSA-m8rv-5g2x-5cg5 (CVE-2026-15157): CRLF injection via a blob-like body `type` | medium | `undici` <6.28.0 (6.28.0) | 2026-08-03 | checkout |
| GHSA-v3r7-h72x-cjcm (CVE-2026-16729): cookie attribute injection | medium | `undici` <6.28.0 (6.28.0) | 2026-08-03 | checkout |
| GHSA-7cfw-w2rf-f3jc (CVE-2026-141469): quadratic-time validator scan | medium | `fast-xml-parser` <=5.12.0 (5.12.1) | 2026-12-01 | setup-node, setup-python |
| GHSA-474x-hrwr-fgx4 (CVE-2026-126066): quadratic CPU on unterminated stop-node tags | low | `fast-xml-parser` <=5.11.2 (5.12.0) | 2026-11-10 | setup-node, setup-python |
| GHSA-g3hv-75wg-m249 (CVE-2026-118764): denial of service via glob-part amplification | medium | `minimatch` >=7.0.0, <11.0.1 (11.0.1) | 2026-10-30 | setup-node, setup-python |
| GHSA-c859-jr93-m5j4 (CVE-2026-140006): `minimatch.escape()` output does not match its input | medium | `minimatch` >=7.4.0, <=11.0.7 (11.0.8) | 2026-12-01 | setup-node, setup-python |
| GHSA-r4xh-jqrq-34v2 (no CVE): quadratic-time `parse()` | medium | `smol-toml` <=1.8.0 (1.9.0) | 2026-10-05 | setup-node |

- Every advisory but GHSA-r4xh-jqrq-34v2 was published after the release
  that locks it; that one came three days before setup-node v7.1.0.
- Later code (S9): setup-node v7.2.0 locks `undici` 6.29.1 and keeps the
  other three packages; setup-node's `main` also has `fast-xml-parser`
  5.12.1 and `smol-toml` 1.9.1; setup-python's `main` has `undici`
  6.29.1, not yet released; checkout's `main` still locks `undici`
  6.27.0. No `minimatch` 10.x is listed as patched.
- Reachability, read from the advisory summaries only and not verified in
  the Actions' code: each advisory needs a hostile server, or hostile
  glob, XML or TOML input. On GitHub-hosted runners these Actions talk to
  GitHub's hosts (Node.js dist on a fallback) and read files the
  repository controls (`.node-version`, `.python-version`). Whether each
  package is in the bundled `dist/` and reached was not checked.
- D7141-070 did not cover a younger re-pin when this record was first
  written: the Actions were not yet approved packages (they are since
  D7141-093), and setup-node v7.2.0's release notes name an `undici`
  bump, not a security fix (S1).

### Re-check, 2026-12-09 afternoon (v1.3)

Every non-dev package of each pinned commit's lockfile, and of setup-node
v7.2.0's, was queried again at 18:25Z (S9, S13):

- The same advisories as the table above: 11 for checkout (24 packages),
  10 for setup-node (59), 9 for setup-python (46); no new advisory and
  none withdrawn.
- No new release of any of the three: checkout's newest is still v7.0.1
  and its `main` (last commit 2026-07-20) still locks `undici` 6.27.0;
  setup-python's newest is still v7.1.0 and its `main` (last commit
  2026-11-19) locks `undici` 6.29.1 but still `fast-xml-parser` 5.11.2
  and `minimatch` 10.2.5; setup-node's newest is still v7.2.0, whose
  lockfile has 5 advisories (`fast-xml-parser` 2, `minimatch` 2,
  `smol-toml` 1), and its `main` (last commit 2026-12-08) has 2
  (`minimatch` 10.2.6), not yet released.
- v7.2.0's release notes, read again, name an `undici` bump ("Bump undici
  from 6.29.0 to 6.29.1") and "send GitHub token instead of mirror-token
  to GitHub endpoints", but no security fix, so D7141-070 does not reach
  it as written and it waits for its 30 days (S1).

## Hard blocks and yellow flags

Hard blocks, against aitools `reference/tool-evaluation-criteria.md`:
known security advisories, in each Action's locked npm packages (section
"Advisories"). No other: the publisher is GitHub's verified organization,
each repository is active, not a fork and not a typosquat, and the Actions
use only the token permissions each job grants.

Yellow flags: none of the criteria's (adoption, maintainers, release age,
licence and archive state all pass). Disclosed, in the criteria's format:

> I'd suggest these three Actions for this, but note:
>
> - Hard block: published advisories, four of them high, in the npm
>   packages each Action locks; approval needs the commander's explicit
>   exception (S9)
> - Note: checkout takes no contributions, and its `main` still locks an
>   `undici` that the earliest of these advisories (2026-08-03) affects
>   (S6, S10)
> - Note: setup-node turns npm caching on by itself once `package.json`
>   names npm in `packageManager`, which RFC-0008 REQ-BLD-008 requires
>   (S10)
>
> Want to proceed, or should I look for alternatives?

## Install method

An Action has one install method: a `uses:` line naming its full commit
SHA, with the version as a comment, which GitHub-hosted runners fetch at
run time (REQ-SEC-152). Nothing is installed on a workstation.

Each SHA was re-resolved on 2026-12-09, and all three match 7141-45's
`ci.yml` (S2, S3):

- `gh api repos/<owner>/<name>/git/ref/tags/<tag>` returns an object of
  type `commit`: each tag is lightweight, and its SHA is the pin.
- `gh api repos/<owner>/<name>/commits/<tag>` returns the same SHA.
- `gh api repos/<owner>/<name>/compare/<sha>...main` reports status
  `ahead` and `behind_by` 0: each pin is in the history of the Action's
  own default branch, not a commit from a fork.

Research 7141-5 section 4.2 (2026-12-08 values), re-checked (S12): its
checkout row matches (SHA, 2026-07-20, MIT, 9.1k stars). Its setup-node
row names v7.2.0 at `8fccf151e3ba8038c300f83b40c8fd1e94f9c5ce` (SHA
confirmed), which is under 30 days old, so 7141-45 pinned v7.1.0.
setup-python is not in that table.

### Platforms

The GitHub-hosted runners of `ci.yml` and `platforms.yml` (REQ-BLD-081).
Neither workflow runs the arm64 runners of D7141-085 for Ubuntu and
Windows 11 yet; S11 lists arm64 builds of both runtimes for win32 and
Linux 24.04 and 26.04.

| OS | Runner | What the pins need there | Health |
|----|--------|--------------------------|--------|
| macOS | `xcode-27` (arm64), `platforms.yml` `test` | Node 26.15.0 and Python 3.15.3 darwin arm64 builds: listed (S11) | green for 26.13.1 and 3.15.2 (CI, S14) and for 26.15.0 and 3.15.3 (CI, S15) |
| Windows | `windows-2025` (x64; the label ran on the `windows-2025-vs2026` image), `platforms.yml` `test` | win32 x64 builds: listed | green for 26.13.1 and 3.15.2 (CI, S14) and for 26.15.0 and 3.15.3 (CI, S15) |
| Linux | `ubuntu-24.04` (x64), every `ci.yml` job; `ubuntu-26.04` (x64), `ci.yml` `test` | linux x64 builds, Python's for 24.04 and 26.04: listed | green for 26.13.1 and 3.15.2 (CI, S14) and for 26.15.0 and 3.15.3 (CI, S15) |

## Recommended method

The pins above, with:

- `persist-credentials: false` on every checkout, as `ci.yml` has it.
- `permissions: contents: read` in each job that uses an Action, as each
  README recommends (S10). The `workflow-lint` job grants none and runs
  checkout; on the public repository that fetch works (the job passed in
  the runs of S14).
- `package-manager-cache: false` on setup-node in `release.yml` and every
  job that builds release artifacts, as the README advises for workflows
  "with elevated privileges" (S10). `package.json` has no
  `packageManager` field yet, so caching is off in `ci.yml` today.
- Re-pin each when a fixed release is at least 30 days old, and update
  this record; Dependabot's `github-actions` updates
  (`.github/dependabot.yml`, 30-day cooldown) open that pull request
  (D7141-094):
  - setup-node v7.2.0 (`8fccf151e3ba8038c300f83b40c8fd1e94f9c5ce`) on or
    after 2027-01-01T02:48:31Z: it fixes the five `undici` advisories,
    not the others;
  - setup-python and checkout: their first release that locks `undici`
    6.29.1 or later, once 30 days old; none exists on 2026-12-09
    (re-checked at 18:25Z, v1.3).
- Node's source: setup-node takes Node from the runner's tool cache or
  `actions/node-versions` first, and Node.js dist only on a miss or
  failure (S10), so whether its archives count as "the official Node.js
  release binaries" of REQ-BLD-010 stays open. D7141-093 settles it for
  later: with the scaffolding, setup-node gives way to the
  checksum-verified download in "Alternatives", which meets REQ-BLD-010
  as written (follow-up).

## Phase 2 test

For an Action the Phase 2 test is the CI run itself: nothing installs on
a workstation, and the Actions run only on GitHub's runners. It runs on
the first CI pull request after the first push (RFC-0008, "Bring-up").
D7141-095 runs Phase 2 tool tests locally, on the commander's Mac, his
Windows machine and an Ubuntu container; for these Actions only the
checks below run locally, and so far they have run on macOS only.

Pass: `ci.yml`'s `guard`, `test` (both Linux runners), `workflow-lint`
and `ci-ok` jobs pass on the pull request, its `trailers` job on the push
to `main`, and `platforms.yml`'s `test` (macOS and Windows) after the
merge; each checkout step checks out the commit under test; setup-node
reports the `.node-version` release (26.15.0 since v1.3) and setup-python
the `.python-version` release (3.15.3) on every runner that uses them.
Fail: any of these steps fails, or another version is installed.

Result in CI, 2026-12-09, with Node 26.13.1 and Python 3.15.2 (S14),
read by mission 6126-2-gh-actions:

- `ci.yml` run 48367580954 on PR #6's head (`d8f9a92b3e53`): `guard`,
  `test` on `ubuntu-24.04` (image 20261129.29.1) and `ubuntu-26.04`
  (20261129.15.1), `workflow-lint` and `ci-ok` passed; `trailers` was
  skipped, as it is on pull requests. setup-node printed `node: v26.13.1`
  from the tool cache, and setup-python `Successfully set up CPython
  (3.15.2)`.
- `ci.yml` run 48368434523 on the push of `4be661f` to `main`: every job
  passed, `trailers` included.
- `platforms.yml` run 48368434429 after that merge: `test (xcode-27)`
  (image `xcode-27-arm64` 20261207.0423.1) and `test (windows-2025)`
  (image `windows-2025-vs2026` 20261129.326.1) passed; setup-node
  downloaded 26.13.1 from `actions/node-versions` on both and printed
  `node: v26.13.1`; setup-python printed CPython 3.15.2.

Result in CI, 2026-12-09, with Node 26.15.0 and Python 3.15.3 (S15):

- `ci.yml` run 48378682094 on pull request #9, which lands mission
  6126-1's moves: `guard`, `test (ubuntu-24.04)`, `test (ubuntu-26.04)`,
  `workflow-lint` and `ci-ok` passed, `trailers` skipped as on every pull
  request; setup-node printed `node: v26.15.0` and setup-python
  "Successfully set up CPython (3.15.3)" (job 148570372806, read by
  review 6126-12).
- `ci.yml` run 48380175616 on the push of `e3c01b5`, pull request #9's
  merge, to `main`: every job passed, `trailers` included; the `test`
  jobs ran on `ubuntu-24.04` (image 20261129.29.1) and `ubuntu-26.04`
  (20261129.15.1), setup-node downloaded 26.15.0 from
  `actions/node-versions` and printed `node: v26.15.0`, and setup-python
  printed "Successfully set up CPython (3.15.3)".
- `platforms.yml` run 48380175236 after that merge: `test (xcode-27)`
  (image `xcode-27-arm64` 20261123.0387.2) and `test (windows-2025)`
  (image `windows-2025-vs2026` 20261207.335.1) passed, `report-failure`
  skipped; setup-node downloaded 26.15.0 from `actions/node-versions` on
  both and printed `node: v26.15.0`; setup-python printed "Successfully
  set up CPython (3.15.3)".

In both, the checkout steps' commits were not compared with the commit
under test beyond each run's head SHA.

Checks that run now (macOS, Linux; the same commands in PowerShell on
Windows), from the root of a checkout of the CI branch:

```sh
zizmor --offline --persona pedantic .github/workflows/ .github/dependabot.yml
actionlint -no-color
gh api repos/actions/checkout/compare/3d3c42e5aac5ba805825da76410c181273ba90b1...main --jq '.status, .behind_by'
gh api repos/actions/setup-node/compare/949feb2413d6458794dcd2491c4babbbce0c15c1...main --jq '.status, .behind_by'
gh api repos/actions/setup-python/compare/6d4fd22b20465ccc0f7354476588e8df7c9ca0e0...main --jq '.status, .behind_by'
```

Expected: zizmor prints "No findings to report" and exits 0; actionlint
prints nothing and exits 0 (it reads `.github/actionlint.yaml`, which
declares the `xcode-27` and `ubuntu-26.04` labels); each `gh api` call
prints `ahead` and `0`. In CI, the zizmor action also runs the online
audits with the job's token, `impostor-commit` and
`known-vulnerable-actions` included ([zizmor.md](zizmor.md)).

Result, mission 7141-47 on macOS arm64, 2026-12-09, over `ci.yml` and
`.github/actionlint.yaml` of `chore/7141-45-repo-sync` at d81c47c, copied
to a scratch directory:

- zizmor 1.32.0: "No findings to report", exit 0.
- actionlint 1.7.12, with `-config-file` pointing at the copied
  `actionlint.yaml`: no output, exit 0. Without the file it reports
  `xcode-27` as an unknown label.
- The three ancestry checks: as expected.

Re-run by mission 7141-53 on macOS arm64, 2026-12-09, in its worktree
over `ci.yml`, `platforms.yml` and `.github/dependabot.yml`: zizmor 1.32.0
"No findings to report", exit 0; actionlint 1.7.12 no output, exit 0,
with `.github/actionlint.yaml` declaring `xcode-27` and `ubuntu-26.04`.

If the exception is withdrawn, nothing local needs removing; the CI
workflows then need the alternatives below.

## Alternatives

- setup-node: download the Node release archive from nodejs.org and
  check it against the release's `SHASUMS256.txt`, as `ci.yml` installs
  gitleaks. It meets REQ-BLD-010 as written and carries none of
  setup-node's npm packages, but it is a `run:` step REQ-BLD-030's
  exempt list would have to name, with one archive format per OS to
  handle. Chosen for the scaffolding (D7141-093).
- checkout and setup-python: no alternative evaluated. Fetching with
  `git` or installing Python by hand would replace GitHub's maintained
  code with the project's own, and checkout's v7 fork protection with
  nothing.
- A younger setup-node now: v7.2.0 under D7141-070, which can apply
  since D7141-093 approved the Action, but only if a cited advisory or
  its release notes name a security fix (section "Advisories"); it still
  locks `fast-xml-parser`, `minimatch` and `smol-toml` with advisories.

## Sources

Accessed 2026-12-09 (UTC). `<name>` is `checkout`, `setup-node` or
`setup-python`, each under the `actions` organization.

- S1: `gh api --paginate "repos/actions/<name>/releases?per_page=100"`
  and `gh api repos/actions/<name>/releases/tags/<tag>` (dates, release
  notes, immutability)
- S2: `gh api repos/actions/<name>/git/ref/tags/<tag>` and
  `gh api repos/actions/<name>/commits/<tag>`
- S3: `gh api repos/actions/<name>/compare/<sha>...main`
- S4: `action.yml` at each pinned tag
  (`gh api repos/actions/<name>/contents/action.yml?ref=<tag>`)
- S5: `gh api repos/actions/<name>` and `gh api orgs/actions`
- S6: `gh api repos/actions/<name>/contributors` and
  `gh api repos/actions/<name>/commits`
- S7: `gh api repos/actions/<name>/community/profile`,
  `gh api repos/actions/.github/contents` and
  `gh api repos/actions/<name>/private-vulnerability-reporting`
- S8: `gh api "advisories?ecosystem=actions&affects=actions/<name>"`,
  also with `type=unreviewed` and `type=malware`, and
  `gh api repos/actions/<name>/security-advisories`; the same query for
  `tj-actions/changed-files` returned its two advisories, so the query
  form works
- S9: every non-dev package of `package-lock.json` at each pinned commit,
  queried with `gh api "advisories?ecosystem=npm&affects=<package>@<version>"`,
  then `gh api advisories/<GHSA ID>` for each hit; the same lockfiles at
  each `main` and at setup-node v7.2.0 for the later versions
- S10: each README at its pinned commit, read with chrome-devtools:
  <https://github.com/actions/checkout/blob/3d3c42e5aac5ba805825da76410c181273ba90b1/README.md>,
  <https://github.com/actions/setup-node/blob/949feb2413d6458794dcd2491c4babbbce0c15c1/README.md>,
  <https://github.com/actions/setup-python/blob/6d4fd22b20465ccc0f7354476588e8df7c9ca0e0/README.md>
- S11: `versions-manifest.json` of `actions/node-versions` and
  `actions/python-versions` (`gh api`)
- S12: [research 7141-5](../../research/7141-5-oss-devops-plan.md)
  section 4.2; [RFC-0008](../../../rfcs/0008-repository-build-release.md)
  "Toolchain" and "CI workflows"; [RFC-0004](../../../rfcs/0004-threat-model.md)
  REQ-SEC-151 and 152; `ci.yml` and `.github/actionlint.yaml` on
  `chore/7141-45-repo-sync` at d81c47c
- S13 (v1.3): the S1, S6 and S9 queries again on 2026-12-09 at 18:25Z,
  by the scripts `actions-recheck.py` and `actions-fullscan.py` with their
  logs, and `versions-manifest.json` of both version repositories for
  26.15.0 and 3.15.3 (`manifests.py`), in the scratch directory
  `.scratch/session-6126-2gha/` of the 7141-64-pins-records worktree; not
  committed
- S14 (v1.3): `nobul-tech/viewsesh` CI runs 48367580954, 48368434523 and
  48368434429, read with `gh run view <run> --json jobs` and
  `gh run view --log --job <id>` (runner image, setup-node and
  setup-python lines)
- S15 (v1.8): `nobul-tech/viewsesh` CI runs 48378682094 (read by
  review 6126-12), 48380175616 and 48380175236 (read by doc review
  305f-7-docrev-a154 at 20:40Z), the same way as S14
