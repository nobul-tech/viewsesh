# CodeQL Action tool evaluation: `github/codeql-action`

**Intent**: **Purpose**: Record the `/tool-eval` evaluation of GitHub's
CodeQL Action and the CodeQL bundle it runs, approved at the Phase 2 gate
by explicit exception (D7141-119), at the version and commit SHA pinned in
`codeql.yml`, so pull request #51 and later pin-update pull requests can
cite this record (REQ-SEC-151, REQ-BLD-088, D7141-080; RFI 9deb-3-1).
**Scope**: `github/codeql-action` v4.39.3 (`init` and `analyze`) and its
default CodeQL bundle 2.27.4: facts, the age rule, advisories, licences,
token permissions, the pin and the Phase 2 run. NOT `codeql.yml` itself.
NOT zizmor, the workflow linter ([zizmor.md](zizmor.md)). **Audience**:
Pull requests that add or move the CodeQL pin in `codeql.yml`, and the
commander.

v1.0 (2026-12-09), mission 305f-1-records-ci.
v1.1 (2026-12-09): independent doc review 305f-1-docrev-1 (wording and
layout; the `minimatch` row shows that GHSA-c859-jr93-m5j4 affects both
locked versions, and the `cross-spawn` row which release fixes which
advisory, both re-checked with `gh api`).
v1.2 (2026-12-09), mission 305f-1-records-ci: the review's author items
(the upload RFI's ID; D7141-092 covers merged branches only).
v1.3 (2026-12-09), mission 305f-7-records-v2: approved by explicit
exception (RFI 7141-98); "Recommended method" records the upload
decision (RFI 305f-5); the spike branch's cleanup follows the session
commander's decision.
v1.4 (2026-12-09): independent doc review 305f-7-docrev-codeql (RFI
7141-98 tied to RFI 305f-1; "Use in viewsesh", "Advisories" and "Hard
blocks and yellow flags" say the approval is given; the upload bullet of
"Recommended method" reworded; the Verdict and Status rewrapped).
v1.5 (2026-12-10), mission 305f-7-records-v2: "Recommended method" quotes
the "Toolchain pins" row RFC-0008 v1.17 added for the bundle's age, which
arrived with pull request #47 (doc review 305f-15-11's finding).
v1.6 (2026-12-10): independent doc review 305f-7-docrev3-ci (the Status
and "Verdict" cite D7141-119, the approval's decision row; the bundle's
age gets its own bullet in "Recommended method", its quote cited as S16,
pull request #47's branch).
v1.7 (2026-12-11), mission 40ff-7-pr51: updated the renumbered RFC-0008
v1.15 citations to v1.17 (pull request #47 merged on `main`), "Use in
viewshesh" and "Recommended method" for pull request #51 shipping
`codeql.yml` and triaging the three Phase 2 findings, the fork-token
citation to REQ-SEC-160, and S16 (`77c7-1-docrev-rfc8` follow-up).
v1.8 (2026-12-11): independent doc review 1cdc-2-docrev-codeql ("Facts"
newer-releases age phrasing fixed to "none meets REQ-SEC-151's age";
Intent updated for approval and pull request #51; "Recommended method"
workflow snippet aligned with `.github/workflows/codeql.yml`; "Phase 2
test" triage note, `GitHub.com` capitalization, D7141-119 citations and
number style made consistent).

Status: approved by explicit exception for the advisories in the npm
packages the Action locks (RFI 7141-98, raised as RFI 305f-1; the
commander, 2026-12-09: "98) approved"; section "Advisories"), recorded
as D7141-119. Phase 2 test: passed on 2026-12-09 on `ubuntu-24.04`, in
run 48383477310 of a throwaway workflow on branch `spike/305f-1-codeql`,
for `javascript-typescript` and `actions`, with nothing uploaded to the
repository's code scanning (section "Phase 2 test"). Not run on macOS or
Windows, where viewsesh does not run it.

## Verdict

Approved by explicit exception (D7141-119, RFI 7141-98). The CodeQL
Action is GitHub's own (the verified `github` organization), MIT, very
active, and the only way to run the CodeQL analysis that RFC-0008's
`codeql.yml` names for `javascript-typescript` and `actions`. No
advisory naming the Action affects v4.39.3. But its lockfile holds 16
published advisories in 6 npm packages it ships, 1 critical
(`cross-spawn`, Windows only) and 4 high. v4.39.6 locks none of them,
only one new low one, but is not 30 days old until 2027-01-08 (section
"Advisories"). Two disclosures go with it:

- The CodeQL bundle it runs is not open source, and its terms allow it
  only for open-source code, in CI only on GitHub.com (section "Facts").
- On GitHub.com, GitHub's server-side flags choose the CodeQL version
  unless the workflow pins it with `tools: linked` (section "Recommended
  method").

## Use in viewsesh

- RFC-0008 "CI workflows": `codeql.yml` runs "CodeQL for
  `javascript-typescript` and `actions`" on Linux, for pull requests,
  pushes to `main` and weekly; pull requests wait on it, and the pinned
  CodeQL Action is one of the steps exempt from REQ-BLD-030 (S12).
- RFC-0008 "Rulesets": the `main` ruleset requires `ci-ok`, `pr-ok` and
  CodeQL (S12); the Action has this record and the commander's approval
  by explicit exception (D7141-080, D7141-119, P13; RFI 7141-98), and
  pull request #51 ships `.github/workflows/codeql.yml` after triaging
  the three Phase 2 findings.
- Research 7141-5 chose CodeQL for SAST, "results in code scanning", and
  listed v4.39.5 in its section 4.2 table; v4.39.5 is under REQ-SEC-151's
  age on 2026-12-09, so this record pins v4.39.3 (S14).
- The zizmor record lists CodeQL's `actions` language as an alternative
  it did not evaluate against REQ-SEC-152; zizmor stays the gate
  ([zizmor.md](zizmor.md), "Alternatives").
- D7141-009: the Action is MIT; the CodeQL bundle is free for this
  repository but not open source ("Facts").

## Facts

| Field | Value | Source |
|-------|-------|--------|
| Pinned release | v4.39.3, published 2026-11-04T16:49:20Z, immutable release; notes: one fix to diff-informed alert filtering | S1 |
| Age on 2026-12-09 (REQ-SEC-151) | 35 days; 30 days old since 2026-12-04T16:49:20Z | S1 |
| Tag and commit | annotated tag object `f3bbb05694c2f74569081c28664c0866d64dec21` (tagger date 2026-11-04T16:49:16Z, signature not verified by GitHub) on commit `33d7b85da1a04171e211befe2c739303b9a4c066` (committed 2026-11-04T16:47:01Z); in the history of `main` (`compare`: `ahead`, `behind_by` 0) | S2, S3 |
| Newer releases | v4.39.4 (2026-11-20T10:06:18Z, bundle 2.27.5), v4.39.5 (2026-11-24T14:58:24Z, bundle 2.27.6), v4.39.6 (2026-12-09T11:04:59Z, "No user facing changes"); none meets REQ-SEC-151's age; the v3 line is released in step | S1 |
| Default CodeQL bundle | `codeql-bundle-v2.27.4` (`src/defaults.json` at the pin), a release of the same repository published 2026-11-02T16:13:49Z, immutable: 37 days old; 30 days old since 2026-12-02T16:13:49Z | S4, S1 |
| Bundle assets the run used | `codeql-bundle-javascript-linux64.tar.zst` (SHA-256 `082e798c97831283a2a5f69e9198c51270e5767013d5333daeeab6520af9ce72`) and `codeql-bundle-actions-linux64.tar.zst` (`f12b84c1ed3540c54691257ddea1b72b62f785c8bb3eca907562c6a8a2361d32`), digests from the release; whether the Action checks them was not read | S1, S15 |
| Runtime | `node24` (`analyze/action.yml`, `init/action.yml`) | S5 |
| Licence | Action: MIT (S6, S10). CodeQL bundle: the "GitHub CodeQL Terms and Conditions", not an open-source licence (S11) | S6, S10, S11 |
| Publisher | organization `github`, verified on GitHub, created 2008-05-11 | S6 |
| Adoption | 1,690 stars, 507 forks | S6 |
| Maintainers (commits, humans) | `henrymercer` 2,792, `mbg` 2,177, `aeisenberg` 674, `robertbrignull` 489, `edoardopirovano` 337, `cklin` 302 | S7 |
| Last commit on `main` | 2026-12-09 | S7 |
| Security policy | no `SECURITY.md` in the repository's community profile; private vulnerability reporting on | S8 |
| Advisories naming the Action | GHSA-vqf5-2xx6-9wfm (high, 2025-01-24, "GitHub PAT written to debug artifacts": v3.26.11 to v3.28.2 and v2) and GHSA-g36v-2xff-pv5m (medium, 2021, the retired CodeQL runner); neither affects v4.39.3 | S8 |
| Advisories in its locked npm packages | 16 in 6 packages (228 non-dev packages checked) | S9 |
| Token permissions the README requires | "All advanced setup code scanning workflows must have the security-events: write permission. Workflows in private repositories must additionally have the contents: read permission." | S10 |
| How the CodeQL version is chosen on GitHub.com | from server-side feature flags `default_codeql_version_*_enabled`, read from `GET /repos/{owner}/{repo}/code-scanning/codeql-action/features`, which needs `security-events: read`; without them, the bundle in `defaults.json` | S4 |

The CodeQL bundle's terms, quoted (S11, read 2026-12-09):

> Here's what you may also do with the Software, but only with an Open
> Source Codebase and subject to the License Restrictions provisions
> below:
>
> Perform analysis on the Open Source Codebase.
>
> If the Open Source Codebase is hosted and maintained on GitHub.com,
> generate CodeQL databases for or during automated analysis, CI, or CD.

An "Open Source Codebase" is "a codebase that is released under an
OSI-approved License" (S11). viewsesh is MIT and public on GitHub.com
(D7141-002, D7141-010), so `codeql.yml` is within these terms; a private
or non-OSI fork would not be. The README says the same: the action "may
be used on open source projects hosted on GitHub" (S10).

The README also advises against what viewsesh does (S10): "we recommend
referencing the CodeQL Action using a major version tag (e.g. v4)", and
"If you pin to a specific commit SHA or patch version tag, ensure you keep
it updated (e.g. via Dependabot). Some CodeQL Action features are enabled
by server-side flags that may be removed over time, which can cause old
versions to lose functionality." REQ-SEC-152 requires the SHA pin;
Dependabot's daily `github-actions` updates keep it moving (D7141-094).

## Advisories

Every non-dev package of `package-lock.json` at the pinned commit,
against GitHub's advisory database (S9). The Action bundles its code in
`lib/`; whether each package is bundled and reached was not checked.

| Package (locked version) | Advisories (severity) | First patched |
|--------------------------|-----------------------|---------------|
| `cross-spawn` 7.0.6 | GHSA-ghv9-86vm-4v8m (critical), GHSA-w3gc-668g-rf8f, GHSA-m6qr-m48x-3xhh (high): command and argument injection on Windows; published 2026-12-01 and 12-04 | 7.1.0 (GHSA-w3gc-668g-rf8f: 7.1.1) |
| `follow-redirects` 1.16.1 | GHSA-mrwp-f3q8-3g9p (high): custom credentials can follow redirects | 1.16.2 |
| `minimatch` 10.2.5, 11.0.2 | GHSA-cf2h-pxjq-68xw (high, 11.0.2 only); GHSA-c859-jr93-m5j4 (medium, both); GHSA-g3hv-75wg-m249 (medium, 10.2.5 only) | 11.0.7, 11.0.8, 11.0.1 |
| `glob` 14.0.3 | GHSA-c6wh-w8c3-cv3g, GHSA-qxr8-q827-836c (medium) | 14.0.6 |
| `fast-xml-parser` 5.7.1 | GHSA-7cfw-w2rf-f3jc (medium); GHSA-474x-hrwr-fgx4 (low) | 5.12.1, 5.12.0 |
| `node-forge` 1.4.1 | GHSA-w4xr-hqv8-ch44, GHSA-6cv4-p8m7-4r25, GHSA-j8rw-jp99-435v (medium); GHSA-w73w-hhm4-q25p, GHSA-6889-vf6x-f3g5 (low) | 1.4.3 (GHSA-w73w-hhm4-q25p: 1.4.4) |

- By severity: 1 critical, 4 high, 8 medium, 3 low. Published 2026-10-30
  to 2026-12-04: GHSA-mrwp-f3q8-3g9p and GHSA-g3hv-75wg-m249 before
  v4.39.3, the others after it (S9).
- Later releases (S9): v4.39.4 locks 6 of them (`glob` 2, `minimatch` 3,
  `node-forge` GHSA-w73w-hhm4-q25p); v4.39.5 locks 3 (`glob` 2,
  `node-forge` GHSA-w73w-hhm4-q25p) and a new low one, GHSA-3924-r96c-gp9w
  (`minimatch` 11.0.8, published 2026-12-04); v4.39.6 locks only
  GHSA-3924-r96c-gp9w. None of the three names a security fix in its
  release notes (S1).
- Reachability, from the advisory summaries only and not verified in the
  code: `cross-spawn`'s three need Windows, and viewsesh runs the Action
  on Linux ("Platforms"); the others need hostile glob patterns, XML,
  keys, TLS peers or redirects, where the Action reads the repository and
  talks to GitHub.
- D7141-070 now covers the Action, approved (D7141-119, RFI 7141-98), but
  cannot move the pin early: no newer release names a security fix.

## Hard blocks and yellow flags

Hard blocks, against aitools `reference/tool-evaluation-criteria.md`:
known security advisories, in the npm packages the Action locks (section
"Advisories"). No other: GitHub's verified organization, a very active
repository with several maintainers, not a fork, not a typosquat.

Yellow flags, in the criteria's disclosure format:

> I'd suggest `github/codeql-action` v4.39.3 for this, but note:
>
> - Hard block: 16 published advisories, 1 critical (Windows only) and
>   4 high, in the npm packages it locks; approval needs the commander's
>   explicit exception, as D7141-093 gave checkout and the setup Actions;
>   v4.39.6, with one low advisory, meets the age rule on 2027-01-08 (S9)
> - Yellow flag: the CodeQL bundle is proprietary, free only for
>   OSI-licensed code on GitHub.com; D7141-009 prefers open source, and
>   the terms would end the use if viewsesh's code stopped being an "Open
>   Source Codebase" (S11)
> - Note: with `security-events: read` or `write`, GitHub's server-side
>   flags choose the CodeQL version and turn on experimental features, so
>   the SHA pin alone does not pin the analysis; `tools: linked` does (S4)
> - Note: the README recommends a major-version tag, not a SHA pin (S10)
> - Note: the Action downloads the CodeQL bundle from GitHub Releases at
>   run time, and its analysis sends status reports to GitHub's code
>   scanning API when the token allows it (S4, S15)
>
> Want to proceed, or should I look for alternatives?

The commander gave the explicit exception on 2026-12-09 (D7141-119,
RFI 7141-98).

## Install method

An Action has one install method: a `uses:` line naming its full commit
SHA, with the version as a comment, which GitHub-hosted runners fetch at
run time (REQ-SEC-152). `init` and `analyze` are subdirectories of one
repository and take the same SHA. Nothing is installed on a workstation.

The SHA was resolved on 2026-12-09 (S2, S3):

- `gh api repos/github/codeql-action/git/ref/tags/v4.39.3` returns an
  object of type `tag` (an annotated tag); `gh api
  repos/github/codeql-action/git/tags/<tag sha>` points it at commit
  `33d7b85da1a04171e211befe2c739303b9a4c066`, which is the pin.
- `gh api repos/github/codeql-action/commits/v4.39.3` returns the same
  commit.
- `gh api repos/github/codeql-action/compare/<sha>...main` reports
  `ahead`, `behind_by` 0: the pin is in the Action's own history.

### Platforms

For REQ-BLD-081: the Action runs only on GitHub-hosted runners, and
viewsesh runs it on Linux only (RFC-0008 "CI workflows"). The bundle
release also carries macOS (`osx64`) and Windows (`win64`) bundles (S1),
unused here.

| OS | Runner | Phase 2 | Health |
|----|--------|---------|--------|
| macOS | none | not run; viewsesh does not run CodeQL there | n/a |
| Windows | none | not run; viewsesh does not run CodeQL there | n/a |
| Linux | `ubuntu-24.04` (x64), the `codeql.yml` runner | passed, run 48383477310 (image 20261129.29.1) | green for v4.39.3 with bundle 2.27.4 |

No workstation install was evaluated: running the CodeQL CLI locally is
allowed by its terms for an open-source codebase (S11), but no local
check uses it.

## Recommended method

[.github/workflows/codeql.yml](../../../.github/workflows/codeql.yml),
shipped in pull request #51 with the pins above:

```yaml
name: codeql

on:
  pull_request:
    branches: [main]
  push:
    branches: [main]
  schedule:
    - cron: "41 4 * * 1"

permissions: {}

concurrency:
  group: codeql-${{ github.ref }}
  cancel-in-progress: ${{ github.event_name == 'pull_request' }}

jobs:
  codeql:
    name: codeql (${{ matrix.language }})
    runs-on: ubuntu-24.04
    timeout-minutes: 30
    permissions:
      contents: read
      security-events: write # upload results to code scanning (see below)
    strategy:
      fail-fast: false
      matrix:
        language: [javascript-typescript, actions]
    steps:
      - uses: actions/checkout@3d3c42e5aac5ba805825da76410c181273ba90b1 # v7.0.1
        with:
          persist-credentials: false
      - uses: github/codeql-action/init@33d7b85da1a04171e211befe2c739303b9a4c066 # v4.39.3
        with:
          languages: ${{ matrix.language }}
          build-mode: none
          tools: linked
      - uses: github/codeql-action/analyze@33d7b85da1a04171e211befe2c739303b9a4c066 # v4.39.3
        with:
          category: /language:${{ matrix.language }}
```

- `tools: linked`: init's documented value that "uses the version of the
  CodeQL tools that the Action has been bundled with" (S5), so the bundle
  is the one `defaults.json` names (2.27.4) and moves only with the
  Action's SHA. Not exercised: the Phase 2 run reached the same bundle
  because its token could not read the flags (section "Phase 2 test").
- `build-mode: none`: the README says "Interpreted languages must use
  none for the build mode" (S10).
- Upload to code scanning, decided by the session commander (RFI
  305f-5, review after): "upload to code scanning with `tools: linked`,
  once the commander approves CodeQL (RFI 305f-1); triage the three
  findings in fixtures/synthetic/generators before codeql.yml joins the
  required checks." The commander has approved CodeQL (RFI 7141-98,
  raised as RFI 305f-1), so `codeql.yml` runs as above: with
  `security-events: write`, `analyze` uploads the results to code
  scanning, the route the README documents ("uploads the results to Code
  Scanning", S10). A run for a pull request from a fork must still get a
  read-only token (REQ-SEC-160). The Phase 2 run's three findings
  (section "Phase 2 test") are triaged in pull request #51 before
  `codeql.yml` becomes a required check. The route not taken,
  `contents: read` only with `upload: never` and `upload-database: false`
  as in the Phase 2 run, passed with those 3 results, so a gate on it
  would have needed a contract script over the SARIF file (REQ-BLD-030).
- Default setup is off on the repository (`not-configured`, S13); it
  stays off while `codeql.yml` exists.
- Re-pin when a release meets the age rule: v4.39.4 from
  2026-12-20T10:06:18Z, v4.39.5 from 2026-12-24T14:58:24Z and v4.39.6,
  the one with a single low advisory, from 2027-01-08T11:04:59Z.
  Dependabot moves the SHA (D7141-094); `tools: linked` then moves the
  bundle with it, and the pull request names this record (REQ-BLD-088).
- The bundle's age: each bundle is a release of the same repository, and
  with `tools: linked` it is older than the Action that ships it (2.27.4
  is 2 days older than v4.39.3). RFC-0008 v1.17 (merged in pull request
  #47) covers it in "Toolchain pins": "A version an Action installs by
  default (the CodeQL bundle under `tools: linked`)", pinned by "the
  Action's `src/defaults.json` at its pinned commit", its age counted
  from "the `published_at` of the bundle's GitHub release, in the
  Action's repository" (S16).

## Phase 2 test

For an Action the Phase 2 test is a workflow run on GitHub's runners.

Test: `.github/workflows/spike-305f-1-codeql.yml` on branch
`spike/305f-1-codeql` (commit `eeda0628`, off `main` at `346b9bd`),
pushed and never merged, with no pull request. It runs `init` and
`analyze` at the pin for `javascript-typescript` and `actions` on
`ubuntu-24.04` with `permissions: contents: read` only and
`trap-caching: false`, `dependency-caching: false`, then prints a summary
of each SARIF file with `jq`. Its `analyze` step sets `upload: never`,
the input the Action documents for this (S5, quoted):

> 'never' avoids uploading the SARIF file to Code Scanning, even if the
> code scanning run fails.

It also sets `upload-database: false` ("Whether to upload the resulting
CodeQL database", S5), and the job has no `security-events` permission,
so an upload could not succeed even by mistake.

zizmor 1.32.0 (`--offline --persona pedantic`) reports no findings and
actionlint 1.7.12 prints nothing for the workflow, on macOS arm64.

Pass: both jobs succeed; `analyze` writes a SARIF file per language;
code scanning holds no analysis afterwards. Fail: a job fails, or an
analysis appears.

Result, run 48383477310, 2026-12-09T19:14:20Z to 19:16:35Z (S15):

- Both jobs passed, `codeql (javascript-typescript)` and
  `codeql (actions)`, on runner image `ubuntu-24.04` version
  20261129.29.1, with the token permissions `Contents: read` and
  `Metadata: read`.
- Each `init` logged "Feature flags do not specify a default CLI version.
  Falling back to the CLI version shipped with the Action. This is
  2.27.4.", then downloaded that version's per-language bundle from the
  `codeql-bundle-v2.27.4` release, and deleted the runner's cached
  CodeQL 2.27.6 "to free up disk space". Overlay databases: "none without
  caching".
- `javascript-typescript`: CodeQL 2.27.4, `javascript.sarif` with 3
  results, all warnings in the fixture generators:
  `js/weak-cryptographic-algorithm` at
  `fixtures/synthetic/generators/lib/values.ts:28` (SHA-1 inside the
  UUID version 5 recipe), `js/insufficient-password-hash` at
  `fixtures/synthetic/generators/lib/manifest.ts:20` (a file's SHA-256
  for `MANIFEST.json`), and `js/incomplete-sanitization` at
  `fixtures/synthetic/generators/test/claude-code.test.ts:670` (a test's
  regular expression). Not triaged in the Phase 2 run; triaged in pull
  request #51 before `codeql.yml` joins the required checks (RFI 305f-5).
- `actions`: CodeQL 2.27.4, `actions.sarif` with 0 results.
- 14 warnings, of two kinds only: 12 times "This run of the CodeQL
  Action does not have permission to access the CodeQL Action API
  endpoints" (the feature-flag reads and status reports, refused with 403
  for want of `security-events`), and the 2 fallbacks above.
- Code scanning afterwards: `gh api
  repos/nobul-tech/viewsesh/code-scanning/analyses` answers "no analysis
  found" (HTTP 404), as before the run (S13).

The workflow lives only on the spike branch, which is never merged, so
nothing on `main` came from the test. D7141-092's end-of-session cleanup
covers merged branches; the session commander added the unmerged spike
branches to it (2026-12-09, review after; RFI 305f-6, raised as RFI
305f-1-3 of mission 305f-1-records-ci).

## Alternatives

- No CodeQL: RFC-0008's ruleset names a CodeQL check, so dropping it
  changes RFC-0008; zizmor and actionlint already gate the workflows
  ([zizmor.md](zizmor.md)), and Biome's lint covers some JavaScript and
  TypeScript patterns ([biome.md](biome.md)). Not evaluated against
  CodeQL's queries.
- Code scanning default setup: GitHub's own configuration of the same
  Action, set in the repository's settings rather than a reviewed
  workflow file; its languages and permissions are not under the
  repository's review, against RFC-0008's "Repository settings changed by
  hand in the web UI: rejected after bring-up". Not chosen.
- The CodeQL CLI in a `run:` step: the same proprietary bundle, with a
  download REQ-BLD-091 would have to pin by hand, and no exemption in
  REQ-BLD-030. Not chosen.
- Semgrep or another open-source SAST tool: open source, which D7141-009
  prefers, but not what RFC-0008 names. Not evaluated.

## Sources

Accessed 2026-12-09 (UTC), S16 on 2026-12-10 and re-checked 2026-12-11.

- S1: `gh api "repos/github/codeql-action/releases?per_page=40"` and
  `gh api repos/github/codeql-action/releases/tags/<tag>` for v4.39.3 to
  v4.39.6 and `codeql-bundle-v2.27.4` (dates, notes, immutability, asset
  digests)
- S2: `gh api repos/github/codeql-action/git/ref/tags/v4.39.3`,
  `gh api repos/github/codeql-action/git/tags/f3bbb05694c2f74569081c28664c0866d64dec21`
  and `gh api repos/github/codeql-action/commits/v4.39.3`
- S3: `gh api repos/github/codeql-action/compare/33d7b85da1a04171e211befe2c739303b9a4c066...main`
- S4: at the pinned commit, `src/defaults.json`, `src/feature-flags.ts`
  (`getEnabledDefaultCliVersionsFromFlags` and the features request),
  `src/status-report.ts` (`sendStatusReport`) and
  `src/database-upload.ts`, read with
  `gh api repos/github/codeql-action/contents/<path>?ref=<sha>`
- S5: `analyze/action.yml` (inputs `upload`, `upload-database`) read with
  chrome-devtools at
  <https://raw.githubusercontent.com/github/codeql-action/33d7b85da1a04171e211befe2c739303b9a4c066/analyze/action.yml>,
  and `init/action.yml` (inputs `tools`, `build-mode`) at the same commit
- S6: `gh api repos/github/codeql-action` and `gh api orgs/github`
- S7: `gh api repos/github/codeql-action/contributors` and
  `gh api repos/github/codeql-action/commits`
- S8: `gh api repos/github/codeql-action/community/profile`,
  `gh api repos/github/codeql-action/private-vulnerability-reporting`,
  `gh api repos/github/codeql-action/security-advisories` and
  `gh api "advisories?ecosystem=actions&affects=github/codeql-action"`
- S9: every non-dev package of `package-lock.json` at the pinned commit
  and at v4.39.4, v4.39.5 and v4.39.6, queried with
  `gh api "advisories?ecosystem=npm&affects=<package>@<version>"`, by the
  script `lockscan.py` in the mission's scratch directory
  (`.scratch/session-305f-1/` of its worktree; not committed)
- S10: the README at the pinned commit, read with chrome-devtools:
  <https://github.com/github/codeql-action/blob/33d7b85da1a04171e211befe2c739303b9a4c066/README.md>
  (sections "License", "Workflow Permissions", "Build Modes", "Keeping
  the CodeQL Action up to date in advanced setups")
- S11: "GitHub CodeQL Terms and Conditions",
  <https://github.com/github/codeql-cli-binaries/blob/main/LICENSE.md>
  (chrome-devtools), sections "Definitions" and "Use Rights; Scope of
  License"
- S12: [RFC-0008](../../../rfcs/0008-repository-build-release.md) "CI
  workflows", "Rulesets", "Toolchain pins" and "Alternatives";
  [RFC-0004](../../../rfcs/0004-threat-model.md) REQ-SEC-151, 152 and 160
- S13: `gh api repos/nobul-tech/viewsesh/code-scanning/default-setup`
  (`state`: `not-configured`) and
  `gh api repos/nobul-tech/viewsesh/code-scanning/analyses` before and
  after the run ("no analysis found")
- S14: [research 7141-5](../../research/7141-5-oss-devops-plan.md)
  sections 3 (the SAST row), 4.2 (the `github/codeql-action` row) and 9.2
- S15: `nobul-tech/viewsesh` run 48383477310, read with
  `gh run view 48383477310 --log` (runner image, token permissions,
  `init` and `analyze` lines, the SARIF summary step)
- S16: [RFC-0008](../../../rfcs/0008-repository-build-release.md) v1.17
  (merged in pull request #47, commit `23d9bdb`; "Versions" and the
  "Toolchain pins" table)
