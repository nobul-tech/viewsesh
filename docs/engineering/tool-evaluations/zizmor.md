# zizmor tool evaluation

**Intent**: **Purpose**: Record the `/tool-eval` evaluation of zizmor as
the workflow security linter for viewsesh, approved at the Phase 2 gate
(D7141-063), so each pull request that moves its pin or changes how CI runs
it can cite this record (REQ-SEC-151, RFC-0008 REQ-BLD-088).
**Scope**: the zizmor CLI (PyPI, Homebrew and the other official channels)
and the `zizmorcore/zizmor-action` GitHub Action. NOT integration code.
NOT actionlint ([actionlint.md](actionlint.md)). **Audience**: Pull
requests that move zizmor's pin or change its `workflow-lint` step
(REQ-SEC-151, REQ-SEC-152), and the commander.

v1.0 (2026-12-09), mission 7141-29-leak-tools-eval, delegate
0e27-2-wf-linters.
v1.1 (2026-12-09), mission 7141-42-record-fixes (delegate c324-1-lint-recs):
the Phase 2 result, and the pedantic persona in the gate and the test,
which the one-job fixture's `excessive-permissions` finding needs; then
(delegate c324-19-ff-guards) the Intent after approval, RFC-0004 v1.6's
closed linter question, RFC-0008 v1.1's workflows, script and runner
rules, and the removal note marked as history.
v1.2 (2026-12-09), mission 7141-46-followups (delegate 4305-2-plat-b):
section "Platforms" (RFC-0008 REQ-BLD-081), from mission 7141-40's run,
mission 7141-45's `ci.yml` and the record's sources (S7, S8, S11 and
S14 re-read for their file lists); S26 and S27.
v1.3 (2026-12-09), mission 7141-46-followups: RFC-0008 v1.2 settles the
REQ-BLD-030 choice in "Recommended method": CI runs zizmor as its
SHA-pinned Action, an exempt step, whose `version` input must equal
`.github/tool-pins.json` (REQ-BLD-093); `ci:workflow-lint` runs zizmor
`--offline --persona pedantic` only outside CI.
v1.4 (2026-12-09), mission 7141-58-rfc8-followup: the "Platforms" Linux
rows name Ubuntu 26.04 and 24.04 (D7141-085 dropped 22.04), and the Linux
x64 row's CI cell records the `workflow-lint` pass on `main` (S28); doc
review 3fff-3 (wording, table layout).
v1.5 (2026-12-09), mission 6126-3-zizmor-since (for 7141-64-pins-records):
the record follows `main` at `3c72cad` and RFC-0008 v1.8. The Intent names
the pull requests that move the pin; S26 cites `ci.yml` on `main`; "Use in
viewsesh" and "Recommended method" describe the exempt Action step, its
`version` input equal to `.github/tool-pins.json`, and `ci:workflow-lint`
skipping zizmor under `CI`, in place of v1.3's open choice; the
GitHub-hosted CI health flag is green from the `ci` runs on `main`, and
Linux stays yellow for its workstation install; the re-pin dates are
re-checked to the second (S8 to S11); S29.

Status: approved by the commander on 2026-12-09 (D7141-063), at the
version this record pins. Phase 2 test: run by mission 7141-40 on macOS
arm64 on 2026-12-09, passed with `--persona pedantic`; without a persona
it missed `excessive-permissions`; not run on Windows or Linux (section
"Phase 2 test command"). CI runs zizmor 1.32.0 on `ubuntu-24.04` for
every pull request to `main` and every push to it (S26), with no findings
on `main` (S28, S29).

## Verdict

Recommend, as the workflow security linter that REQ-SEC-152 needs: the
zizmor CLI pinned at 1.32.0, installed with `uv tool install` on macOS,
Windows and Linux, and in CI `zizmorcore/zizmor-action` v0.8.1, pinned by
commit SHA and set to zizmor 1.32.0 with `advanced-security: false`, so
that a finding fails the job, and `persona: pedantic`, so that it reports
the top-level permissions of a one-job workflow. Of the two candidates it
is the only one that checks what the REQ-SEC-152 test plan names: an
unpinned Action, a `pull_request_target` checkout and a write token or
secret in a job a fork can trigger (S3; actionlint has no such check, see
[actionlint.md](actionlint.md)).

Which workflow linter (asked in RFC-0004 v1.5, "Unresolved questions"):
both, with different jobs. zizmor is the security gate for REQ-SEC-152;
actionlint checks that workflows are valid (syntax, expression types,
`run:` scripts through shellcheck) and is recommended with disclosure. If
only one is adopted, it is zizmor. D7141-063 approved both, RFC-0004 v1.6
closed the question, and RFC-0008 v1.1 runs both in one `workflow-lint`
job.

## Use in viewsesh

REQ-SEC-152 ([RFC-0004](../../../rfcs/0004-threat-model.md)): every Action
pinned by full commit SHA, a read-only token and no secrets for fork pull
requests, no checkout of a fork's code under `pull_request_target`. Its
test plan maps onto offline zizmor audits:

| REQ-SEC-152 test case | zizmor audit (all work offline) | Source |
|-----------------------|---------------------------------|--------|
| An unpinned Action fails | `unpinned-uses`: by default (since 1.20.0) every `uses:` must be pinned by SHA, first-party actions included; no configuration file needed | S3 |
| A `pull_request_target` checkout of the head fails | `dangerous-triggers` flags `pull_request_target`, `workflow_run` and `issue_comment`; `dangerous-checkout` (1.33.0 and later, not in the 1.32.0 pin) flags `allow-unsafe-pr-checkout: true` | S3, S6 |
| A write token or secret in a fork job fails | `dangerous-triggers` (these triggers run "in the context of the target repository" while a fork can trigger them); `excessive-permissions` flags over-scoped workflow and job permissions; a one-job workflow's top-level permissions only in the pedantic persona | S3, S24, S25 |

- RFC-0008 v1.8 ("CI workflows") runs zizmor in `ci.yml`'s
  `workflow-lint` job as its pinned Action with the pedantic persona,
  "gating by exit code", beside actionlint; the Action is a step exempt
  from REQ-BLD-030. The `ci:workflow-lint` script runs actionlint, and
  zizmor `--offline --persona pedantic` where it is installed, but skips
  zizmor under `CI` ("Script contract"). The Action's `version` input
  equals zizmor's pin in `.github/tool-pins.json` ("Toolchain pins"), and
  a check compares the two (REQ-BLD-093). On `main` the job runs today
  with actionlint in its own `run:` step, before `tool-pins.json` and
  `ci:workflow-lint` exist (S26). OpenSSF Scorecard and the docs site come
  later, each after its evaluation.
- Research 7141-5 section 4.2 workflow rules, each an offline audit:
  top-level `permissions` (`excessive-permissions`), untrusted values passed
  through `env:` (`template-injection`), `persist-credentials: false`
  (`artipacked`), no `pull_request_target` (`dangerous-triggers`) (S3;
  [research 7141-5](../../research/7141-5-oss-devops-plan.md)).
- It also audits `.github/dependabot.yml`, including its cooldown
  (`dependabot-cooldown`, S3), which REQ-BLD-068 sets to REQ-SEC-151's
  30 days; CI audits that file on `main` (S29).
- Online audits, run in CI with the job's token, add `impostor-commit` (a
  SHA pin that resolves only to a commit in a fork of the action's
  repository) and `known-vulnerable-actions` (S2, S3).
- D7141-009 (open-source and free tooling): MIT licence.
- Not a REQ-SEC-152 control on its own: repository settings (default
  workflow token read-only, research 7141-5 section 9.4; RFC-0008's
  `.github/settings.json`) are outside what a linter reads.

## Facts

| Field | Value | Source |
|-------|-------|--------|
| Latest version | CLI 1.33.1, released 2026-11-22 (GitHub release and PyPI upload the same day) | S7, S8 |
| Newest version at least 30 days old (REQ-SEC-151) | CLI 1.32.0, released 2026-11-02 (37 days old on 2026-12-09) | S7, S8 |
| Action latest | `zizmorcore/zizmor-action` v0.9.2, 2026-11-24, commit `1b4550e929643b8b26a62303c6bd64814271a4f1`, default zizmor 1.33.1; v0.10.0-rc1 (2026-11-27) is a prerelease | S9, S10 |
| Action at least 30 days old (REQ-SEC-151) | v0.8.1, 2026-11-03 (36 days), lightweight tag on commit `45d7276c9ca790aabd705e31ca99c6185c3e76dd`; its `latest` lock pins zizmor 1.32.0 | S9, S10, S11 |
| Licence | MIT (CLI repository and PyPI metadata; action repository) | S8, S12 |
| Publisher | GitHub organization `zizmorcore` (created 2025-05-07, site zizmor.sh, not domain-verified on GitHub); the PyPI project links to github.com/zizmorcore/zizmor; the Homebrew formula builds the zizmorcore tag tarball | S8, S12, S14 |
| Maintainers | CLI: `woodruffw` 1,181 commits, next human 26 (`ubiratansoares`); action: `woodruffw` 86, next human 1 | S13 |
| Adoption | 7,272 stars, 301 forks; Homebrew 5,896 installs in 30 days; PyPI 3,390,815 downloads in the last week (pypistats, read by 7141-29 at 2026-12-09T00:47Z; rate-limited on re-check); action 191 stars | S12, S14, S15 |
| Release cadence | 1.28.0 (07-21), 1.29.0 (08-01), 1.30.0 (08-30), 1.31.0 (10-15), 1.32.0 (11-02), 1.33.0 (11-22), patch releases between; last commit on `main` 2026-12-08 | S7, S13 |
| Advisories | GHSA-f42p-wjw5-97qh (CVE-2026-102289), "Debug logging prints available GitHub credentials in cleartext": affects 1.27.0 only, fixed in 1.28.0; high in the global database, medium in the repository advisory. The 1.32.0 pin is not affected. Action: none | S6, S16, S17 |
| Security policy | No SECURITY.md in the repository; the organization default (`zizmorcore/.github` SECURITY.md) applies; private vulnerability reporting enabled | S18 |
| Install-time scripts | Not an npm package (`npm view zizmor`: 404); the PyPI wheels contain the executable only | S11, S19 |
| Provenance | Release assets carry GitHub attestations (SLSA provenance v1 and release v0.2, checked for the 1.32.0 Linux x86_64 tarball); PyPI files carry no PEP 740 attestation (the publish workflow uses trusted publishing and has attestations commented out); the action fetches the wheel with `pip download --require-hashes` from a lock in its own tree | S11, S20, S21 |

## Hard blocks and yellow flags

Hard blocks: none against aitools `reference/tool-evaluation-criteria.md`.
The one advisory is patched and outside the recommended pin; the publisher
is the project's own organization; the repository is active, not a fork,
not a typosquat; the action asks only for the token permissions the job
grants.

Yellow flags, in the criteria's disclosure format:

> I'd suggest zizmor for this, but note:
>
> - Yellow flag: maintenance is concentrated in one person (`woodruffw`
>   wrote 1,181 commits, the next human 26), mitigated by the `zizmorcore`
>   organization owning the repositories (S12, S13)
> - Yellow flag: the action has fewer than 500 stars (191) and its README
>   says it "is still in early development" with possible "backwards
>   incompatible changes"; mitigated by pinning a SHA (S5, S12)
> - Yellow flag: the Python wheels are "provided on a best-effort basis",
>   and PyPI files carry no attestation (S1, S21)
>
> Want to proceed, or should I look for alternatives?

## Install methods

| Method | Official | macOS | Windows | Linux | GitHub-hosted CI | Notes |
|--------|----------|-------|---------|-------|------------------|-------|
| `uv tool install zizmor==1.32.0` (PyPI) | yes (PyPI tab: pip, pipx, uv) | yes (arm64, x86_64 wheels) | yes (win32, win_amd64, win_arm64 wheels) | yes (manylinux, musllinux) | yes | exact version pin; needs Python >=3.11; uv is an aitools managed tool |
| `pip` or `pipx install` (PyPI) | yes | yes | yes | yes | yes | same wheels; no advantage over uv here |
| `brew install zizmor` | yes | yes (homebrew-core bottles) | no | yes (Homebrew on Linux bottles) | not used | installs the latest only (1.33.1, under 30 days old) |
| `cargo install --locked zizmor` | yes | yes | yes | yes | yes | builds from source |
| Docker `ghcr.io/zizmorcore/zizmor` | yes | with Docker | with Docker | yes | yes | docs show `:latest`; a digest pin was not resolved here |
| GitHub release binaries | listed, but docs say "Most ordinary users should not install" them | aarch64, x86_64 | x86_64 zip | aarch64, x86_64 (gnu) | yes | attested; no checksums file; "libc and other compatibility issues" |
| conda-forge, Nix, Arch, Alpine, Chimera | community packages | varies | varies | varies | no | not maintained by the project |
| winget `zizmor.zizmor` | no (not in the docs) | no | yes | no | no | community manifest, 1.19.0 to 1.33.1 |
| `zizmorcore/zizmor-action` | yes (docs: "The easiest way") | n/a | n/a | n/a | yes (warns on non-Linux runners) | composite action; hash-verified wheel; SARIF by default |

Sources for the table: S1 and S4 (methods, quotes, community packages),
S8 (wheels), S14 (Homebrew), S7 and S20 (release assets, attestations),
S22 (winget), S5 and S11 (the action).

Health flags (per `/tool-eval` criteria; a platform stays yellow for
"version unverified" until zizmor 1.32.0 has run there):

- macOS: green. 1.32.0 verified by the Phase 2 run on macOS arm64 (S25);
  official PyPI wheels for arm64 and x86_64 and a homebrew-core formula
  built from the official tag.
- Windows: yellow. Official delivery is PyPI wheels only, which the docs
  call best-effort; the action warns on non-Linux runners; no trial yet.
- Linux: yellow for "version unverified" on workstations: neither
  `uv tool install zizmor==1.32.0` nor the Phase 2 test has run on Ubuntu,
  x64 or arm64. Otherwise green: official manylinux and musllinux wheels
  and Homebrew bottles; GitHub-hosted Ubuntu runners are the action's
  target.
- GitHub-hosted CI: green. Official action, SHA-pinned, installs a
  hash-verified wheel; zizmor 1.32.0 verified on `ubuntu-24.04` x64 by the
  `ci` runs on `main`, which audit the repository's own workflows and
  `dependabot.yml` with no findings (S28, S29). The REQ-SEC-152 must-fail
  cases (the Phase 2 fixture) have run on macOS only.

## Recommended method

- macOS, Windows, Linux: `uv tool install zizmor==1.32.0`. Ranked against
  the evaluation principles: official (the PyPI tab of the installation
  page names uv), provenance (PyPI project of the official repository,
  trusted publishing), latest stable that REQ-SEC-151 allows, one upstream
  distribution on every platform, automated with an exact pin, user-level
  install with no elevation. Homebrew is official too but cannot hold a pin.
- GitHub-hosted CI: the action, pinned by SHA, with an explicit version,
  as `ci.yml` runs it on `main` (excerpt, S26; the actionlint steps
  follow):

  ```yaml
  permissions: {}
  jobs:
    workflow-lint:
      name: workflow-lint
      runs-on: ubuntu-24.04
      timeout-minutes: 10
      permissions: {}
      steps:
        - uses: actions/checkout@3d3c42e5aac5ba805825da76410c181273ba90b1 # v7.0.1
          with:
            persist-credentials: false
        - name: zizmor 1.32.0
          uses: zizmorcore/zizmor-action@45d7276c9ca790aabd705e31ca99c6185c3e76dd # v0.8.1
          with:
            version: 1.32.0
            persona: pedantic
            advanced-security: false
  ```

  `advanced-security: false` prints findings and keeps zizmor's exit code
  (11 to 14 when findings exist), so the job fails and can feed `ci-ok`.
  The default SARIF mode "will not fail when zizmor produces findings" and
  needs a code-scanning ruleset to block a merge (S2, S5, S11). This
  departs from research 7141-5 section 9.2 ("SARIF to code scanning"),
  because REQ-SEC-152's test plan wants each bad case to "fail". With
  `advanced-security: false` a public repository needs `permissions: {}`
  only, and the action passes the job's token for online audits by default
  (S5).
- RFC-0008 v1.8 and this job: runners are named by version, never
  `-latest`; the job is `workflow-lint`, shared with actionlint; the
  pinned Action is one of the steps exempt from REQ-BLD-030 ("CI
  workflows"), so `ci:workflow-lint` skips zizmor under `CI` ("Script
  contract"); the Action's `version` input equals zizmor's pin in
  `.github/tool-pins.json`, a check compares them (REQ-BLD-093), and a
  `pin-bump` pull request moves both together (REQ-BLD-094). The Action
  runs `pip` only to download the wheel by hash, then unpacks it, so it
  installs nothing into a Python environment (S11). `tool-pins.json`, the
  REQ-BLD-093 check and `ci:workflow-lint` arrive with the scaffolding;
  until then `ci.yml` alone holds the pin (S26).
- `persona: pedantic` (an input of the action at v0.8.1, S11): zizmor
  files a workflow's top-level permissions under the pedantic persona,
  hidden from the regular one, when the workflow has one job, when every
  job sets its own permissions, or when it is a reusable workflow with one
  trigger; no persona flags explicit job-level scopes (S24). In the
  Phase 2 run the regular persona missed `permissions: write-all` in the
  one-job fixture, and the pedantic persona reported it (S25). A
  fork-triggered workflow with one job is an ordinary shape, so the gap is
  in the gate, not the fixture: giving the fixture job-level permissions
  would pass the test and keep the gap. The cost: pedantic also reports
  style findings; in the run, `anonymous-definition` (a job without
  `name:`) and `concurrency-limits` (no `concurrency:`). Each viewsesh
  workflow names its jobs and sets `concurrency:` (RFC-0008 "CI workflows"
  already cancels superseded runs) so that the gate passes on its own
  files.
- Re-pin (re-checked 2026-12-09, S7 to S11): nothing newer than zizmor
  1.33.1 and action v0.9.2 is released (v0.10.0-rc1 is a prerelease).
  The `version` input must be one the action's lock holds: v0.8.1 holds no
  1.33.x, v0.9.0 holds 1.33.0, and v0.9.2 holds 1.33.0 and 1.33.1. So the
  action's age decides: v0.9.0 (commit
  `bd12b495c90993a4301c73398142281a61499af3`, published
  2026-11-22T17:52:47Z) with zizmor 1.33.0 (on PyPI by
  2026-11-22T16:37:07Z) is eligible from 2026-12-22T17:52:47Z, and v0.9.2
  (published 2026-11-24T04:40:56Z) with zizmor 1.33.1 (on PyPI by
  2026-11-22T22:27:13Z) from 2026-12-24T04:40:56Z. 1.33.0 adds
  `dangerous-checkout` (S6, S9). Dependabot moves the action's commit but
  not its `version` input (`.github/dependabot.yml`), and `pins.yml` does
  not run yet, so the pull request that moves the action also moves the
  input and this record, by hand (RFC-0008 "Toolchain pins").
- Invocation (D7141-035): a TypeScript check script or the git hook runs
  `zizmor --offline --persona pedantic` with explicit paths, the same
  persona as CI. Since 1.32.0 `zizmor .` collects only inputs GitHub would
  use (S6), so REQ-SEC-152's bad-workflow fixtures must live outside
  `.github/workflows/` and be passed by path.

## Platforms

zizmor 1.32.0 is a native executable built per OS and architecture. The
PyPI wheels that `uv tool install` takes hold only that executable (S11)
and need Python 3.11 or later (S8).

| OS (D7141-059, D7141-085) | Architecture | Workstation install (`uv tool install zizmor==1.32.0`) | Phase 2 test | CI |
|---------------------------|--------------|----------------------------------------------------------|--------------|----|
| macOS 27 | arm64 | wheel `macosx_11_0_arm64` | passed: mission 7141-40, Darwin 27.0.0 on arm64 (S27), uv 0.13.13 `aarch64-apple-darwin` (S25, `zizmor.log` line 3) | none |
| Windows 11 | x64 | wheel `win_amd64` | not run | none |
| Windows 11 | arm64 | wheel `win_arm64` | not run | none |
| Linux (Ubuntu 26.04, 24.04) | x64 | wheel `manylinux_2_28_x86_64` | not run | `workflow-lint` on `ubuntu-24.04`: `zizmorcore/zizmor-action` v0.8.1 at its commit SHA, zizmor 1.32.0, `persona: pedantic` (S26); passes on `main` (S28, S29) |
| Linux (Ubuntu 26.04, 24.04) | arm64 | wheel `manylinux_2_24_aarch64` | not run | none |

- CI runs zizmor on Linux x64 only, and that run is the REQ-SEC-152
  gate. The action warns "Unsupported runner OS" on a runner that is not
  Linux, needs `python3` on the runner, and installs the wheel matching
  the runner with `pip download --require-hashes` from the lock in its
  own tree (S11). Workstations run the same version and persona from the
  git hook or a check script ("Recommended method").
- The wheels are "provided on a best-effort basis" (S1). Whether the
  Windows and Linux wheels give the findings of the macOS run is unknown
  until the Phase 2 commands below run there. The manylinux tags set a
  glibc floor (PEP 600: 2.28 for x86_64, 2.24 for aarch64); Ubuntu's
  glibc was not checked against it here.
- Other channels: the 1.32.0 release binaries cover macOS and Linux on
  aarch64 and x86_64 but Windows on x86_64 only (S7), and the docs
  discourage them (S1); homebrew-core has bottles for macOS arm64 and for
  Linux x86_64 and arm64, for the latest version only (1.33.1 on
  2026-12-09, S14); the community winget package is Windows only (S22).

## Phase 2 test command

Run by mission 7141-40 on macOS arm64 on 2026-12-09 (result below, S25);
not run on Windows or Linux. Expected results come from the docs (S2, S3)
and that run.

Fixture `bad.yml`, a workflow that breaks each REQ-SEC-152 case:

```yaml
name: bad
on:
  pull_request_target:
permissions: write-all
jobs:
  build:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
        with:
          ref: ${{ github.event.pull_request.head.sha }}
      - run: echo "${{ github.event.pull_request.title }}"
        env:
          NPM_TOKEN: ${{ secrets.NPM_TOKEN }}
```

macOS and Linux (bash or zsh):

```sh
uv tool install zizmor==1.32.0
zizmor --version
mkdir -p /tmp/zizmor-test
# save the fixture above as /tmp/zizmor-test/bad.yml, then:
zizmor --offline --persona pedantic /tmp/zizmor-test/bad.yml
echo "exit code: $?"
```

Windows (PowerShell):

```powershell
uv tool install zizmor==1.32.0
zizmor --version
New-Item -ItemType Directory -Force "$env:TEMP\zizmor-test" | Out-Null
# save the fixture above as $env:TEMP\zizmor-test\bad.yml, then:
zizmor --offline --persona pedantic "$env:TEMP\zizmor-test\bad.yml"
"exit code: $LASTEXITCODE"
```

Expected: `zizmor --version` prints 1.32.0; findings from at least
`unpinned-uses`, `dangerous-triggers`, `excessive-permissions` and
`template-injection`; an exit code from 11 to 14. Exit code 0 means the
test failed. Optional online run (adds `impostor-commit` and the other
online audits): `zizmor --gh-token "$(gh auth token)" <path>` (bash).

Result, mission 7141-40 (S25), with the fixture in a scratch directory in
place of `/tmp/zizmor-test`:

- `uv tool install zizmor==1.32.0` exit 0; `zizmor --version` prints
  `zizmor 1.32.0`.
- As first written, without `--persona`: `unpinned-uses`,
  `dangerous-triggers` and `template-injection` (errors) and `artipacked`
  (warning); "8 findings (4 suppressed, 2 unsafe fixes)"; exit 14; no
  `excessive-permissions`.
- With `--persona pedantic`: the same four, `excessive-permissions` on
  `permissions: write-all` (line 4), `anonymous-definition` and
  `concurrency-limits`; "8 findings (1 suppressed, 2 unsafe fixes)";
  exit 14.
- With `--persona auditor`: the pedantic findings and
  `secrets-outside-env` on the `NPM_TOKEN` secret (line 14); exit 14.

Removal, had the gate rejected it (D7141-063 approved it):
`uv tool uninstall zizmor` (all platforms), then delete the `zizmor-test`
directory.

## Alternatives

- actionlint: checks syntax, expression types and `run:` scripts, but has
  no SHA-pin, `pull_request_target` or least-privilege check, so it cannot
  meet REQ-SEC-152 alone ([actionlint.md](actionlint.md)). Recommended
  alongside zizmor, not instead of it.
- CodeQL `actions` language (research 7141-5 section 9.2): planned anyway
  for SAST; its workflow coverage against REQ-SEC-152 was not evaluated
  here. zizmor is the dedicated, offline-capable linter that runs locally
  too.
- zizmor in SARIF mode: rejected for the gate, kept as an option, see
  "Recommended method".
- Homebrew, cargo, Docker, release binaries: see "Install methods"; each
  loses the exact pin, builds from source, needs Docker, or is discouraged
  by the docs.

## Sources

Accessed 2026-12-09 (UTC); S7 to S11, S16, S17, S26 and S28 re-read and
S29 read by mission 6126-3-zizmor-since at about 18:20Z.

- S1: <https://docs.zizmor.sh/installation/> (read with chrome-devtools)
- S2: <https://docs.zizmor.sh/usage/> (operating modes, token permissions,
  exit codes; chrome-devtools)
- S3: <https://docs.zizmor.sh/audits/> (each audit's legend row and text;
  chrome-devtools)
- S4: <https://docs.zizmor.sh/integrations/> (chrome-devtools)
- S5: <https://github.com/zizmorcore/zizmor-action/blob/main/README.md>
  (inputs, permissions, failure behaviour; chrome-devtools)
- S6: <https://docs.zizmor.sh/release-notes/> (1.28.0 to 1.33.1;
  chrome-devtools)
- S7: `gh api "repos/zizmorcore/zizmor/releases?per_page=30"` and
  `gh api repos/zizmorcore/zizmor/releases/tags/v1.32.0`
- S8: <https://pypi.org/pypi/zizmor/json> and
  <https://pypi.org/pypi/zizmor/1.32.0/json>, and for v1.5 `.../1.33.0/json`
  and `.../1.33.1/json` (each file's `upload_time_iso_8601`; PyPI JSON
  API, `curl`)
- S9: `gh api repos/zizmorcore/zizmor-action/releases --paginate` and the
  v0.8.1, v0.9.0 and v0.9.2 release bodies
- S10: `gh api repos/zizmorcore/zizmor-action/git/ref/tags/v0.8.1`,
  `.../v0.9.0` and `.../v0.9.2` (lightweight tags on commits)
- S11: `gh api repos/zizmorcore/zizmor-action/contents/<path>` for
  `action.yml`, `action.sh` and `support/locks/`, at ref
  `45d7276c9ca790aabd705e31ca99c6185c3e76dd` (v0.8.1); for v1.5, the
  `support/locks/` listings at `v0.9.0` and `v0.9.2`
- S12: `gh api repos/zizmorcore/zizmor`, `repos/zizmorcore/zizmor-action`,
  `orgs/zizmorcore`
- S13: `gh api repos/zizmorcore/zizmor/contributors`,
  `repos/zizmorcore/zizmor-action/contributors`,
  `repos/zizmorcore/zizmor/commits`
- S14: <https://formulae.brew.sh/api/formula/zizmor.json> (`curl`)
- S15: pypistats recent downloads, from mission 7141-29's `meta.json`
  (2026-12-09T00:47Z); re-check returned HTTP 429
- S16: `gh api "/advisories?ecosystem=pip&affects=zizmor"`, `ecosystem=rust`
  (none), `ecosystem=actions&affects=zizmorcore/zizmor-action` (none)
- S17: `gh api repos/zizmorcore/zizmor/security-advisories` and
  `repos/zizmorcore/zizmor-action/security-advisories` (none)
- S18: `gh api repos/zizmorcore/zizmor/community/profile`,
  `repos/zizmorcore/.github/contents`,
  `repos/zizmorcore/zizmor/private-vulnerability-reporting`
- S19: `npm view zizmor` (E404)
- S20: `gh api repos/zizmorcore/zizmor/attestations/sha256:<digest>` for
  the 1.32.0 Linux x86_64 archive, digest
  `bb110cc765eca9cd7efb2e284a956be5974c60027b0970f16397d86208a9957b`
- S21: <https://pypi.org/simple/zizmor/> (JSON, `provenance` null on every
  1.32.0 and 1.33.1 file) and
  `gh api repos/zizmorcore/zizmor/contents/.github/workflows/release-pypi.yml`
- S22: `gh api repos/microsoft/winget-pkgs/contents/manifests/z/zizmor/zizmor`
- S23: [RFC-0004](../../../rfcs/0004-threat-model.md) REQ-SEC-151,
  REQ-SEC-152, "Unresolved questions" (v1.5; v1.6 closed the linter
  question);
  [research 7141-5](../../research/7141-5-oss-devops-plan.md) sections 3,
  4.2 and 9.2
- S24: `crates/zizmor/src/audit/excessive_permissions.rs` at tag v1.32.0
  (`gh api repos/zizmorcore/zizmor/contents/<path>?ref=v1.32.0`): "Top-level
  permissions are a pedantic finding" under the three conditions above
- S25: mission 7141-40 Phase 2 run: `zizmor.log` lines 5-84 (install,
  version, the run without `--persona`) in the session scratch
  `.scratch/session-7141-40p2/`; the auditor and pedantic reruns in
  mission 7141-40's transcript (agent a0c76ead14b130959, entries 339 to
  344); neither committed
- S26: `.github/workflows/ci.yml` on `main` at `3c72cad`
  (`git show origin/main:.github/workflows/ci.yml`), job `workflow-lint`;
  its zizmor step is unchanged since `main`'s first commit, `d505f5d`
  (`git log -L`). v1.2 to v1.4 cited the same job on branch
  `chore/7141-45-repo-sync` at d81c47c
- S27: mission 7141-40's report, `7141-40-phase2-report.md` in
  `.scratch/session-64a39e81-cc5b-4a6b-a030-ea2c80787141/`, its header
  (macOS arm64, Darwin 27.0.0); not committed
- S28: `gh run view 48255772051 --repo nobul-tech/viewsesh` (read
  2026-12-09): the `ci` run of the push of `main` at `1165455`, whose
  `workflow-lint` job passed
- S29: `gh run view --job 148545382785 --log --repo nobul-tech/viewsesh`,
  the `workflow-lint` job of `ci` run 48371701703 (push of `main` at
  `3c72cad`, 2026-12-09T18:16Z), which passed: runner image `ubuntu-24.04`
  version 20261129.29.1 (Ubuntu 24.04.5 LTS); `zizmor v1.32.0`, online
  audits on, over `.github/dependabot.yml`, `ci.yml` and `platforms.yml`;
  "No findings to report. Good job!"
