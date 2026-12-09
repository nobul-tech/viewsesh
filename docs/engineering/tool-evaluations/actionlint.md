# actionlint tool evaluation

**Intent**: **Purpose**: Record the `/tool-eval` evaluation of actionlint
as the workflow correctness linter for viewsesh, approved at the Phase 2
gate (D7141-063), so the PR that adds it can cite this record
(REQ-SEC-151). **Scope**: the actionlint binary (Homebrew, winget,
release archives and the other official channels) locally and in
GitHub-hosted CI. NOT integration code. NOT zizmor
([zizmor.md](zizmor.md)). **Audience**: The PR that adds actionlint, and
the commander.

v1.0 (2026-12-09), mission 7141-29-leak-tools-eval, delegate
0e27-2-wf-linters.
v1.1 (2026-12-09), mission 7141-42-record-fixes (delegate c324-8-ci-pdf):
status after the Phase 2 gate (D7141-063) and mission 7141-40's result;
then (delegate c324-19-ff-guards) the Intent after approval, RFC-0004
v1.6's closed linter question, RFC-0008 v1.1's workflows, script and
runner rules, and the removal note marked as history.
v1.2 (2026-12-09), mission 7141-46-followups (delegate 4305-2-plat-b):
section "Platforms" (RFC-0008 REQ-BLD-081), from mission 7141-40's run,
mission 7141-45's `ci.yml` and `actionlint.yaml`, and the record's
sources (S4 and S7 re-read for their file lists); S17.
v1.3 (2026-12-09), mission 7141-46-followups: RFC-0008 v1.2 settles the
CI download in "Recommended method": `ci:fetch-tool` fetches the archive
and checks its SHA-256 against `.github/tool-pins.json` (REQ-BLD-091,
093), then `ci:workflow-lint` runs it; no exempt download step remains.
The RFC asks for the SHA-256 check only, not this record's
`gh attestation verify`.

Status: approved by the commander on 2026-12-09 (D7141-063), at the
version this record pins. Phase 2 test: run by mission 7141-40 on macOS
arm64 on 2026-12-09, passed; not run on Windows or Linux (section "Phase 2
test command").

## Verdict

Recommend with disclosure, as a second workflow linter next to zizmor, not
instead of it: actionlint 1.7.12, from Homebrew on macOS, winget on Windows, and
the attested release archive on Linux and in CI. It catches workflows that are
wrong (YAML keys, expression syntax and types, `needs:` graphs, runner labels,
`run:` scripts through shellcheck) before GitHub rejects or misruns them, which
matters when agents write the workflows. It has no check for SHA pinning,
`pull_request_target` or least-privilege permissions (S2), so it cannot meet
REQ-SEC-152; zizmor can ([zizmor.md](zizmor.md)). Yellow flags include one
maintainer on a personal account, no security policy and no commit on `main`
since 2026-04-19.

RFC-0004 v1.5 asked which workflow linter to use; the answer (both,
zizmor first) is in [zizmor.md](zizmor.md#verdict). D7141-063 approved
both, and RFC-0004 v1.6 closed the question.

## Use in viewsesh

- Workflow correctness for the CI that research 7141-5 section 9 plans
  (`ci.yml`, `codeql.yml`, `scorecard.yml`, `zizmor.yml`, `docs.yml`,
  `release.yml`): unexpected or missing keys, `${{ }}` syntax and type
  checks, `needs:` validation, webhook event and cron validation, runner
  labels, action input validation, shellcheck over `run:` (S2;
  [research 7141-5](../../research/7141-5-oss-devops-plan.md)).
- RFC-0008 v1.1 ("CI workflows") plans `ci.yml`, `pr.yml`, `codeql.yml`
  and `release.yml`; actionlint runs beside zizmor in `ci.yml`'s
  `workflow-lint` job, through the `ci:workflow-lint` script ("Script
  contract"). OpenSSF Scorecard and the docs site come later, each after
  its evaluation.
- Partial overlap with zizmor: actionlint also reports untrusted inputs
  used in `run:` and hardcoded credentials (S2); zizmor covers these too
  (`template-injection`, `hardcoded-container-credentials`; zizmor's
  `docs/audits.md`, found with `gh api search/code`, 2026-12-09).
- Not REQ-SEC-152: its "Action format in uses:" check accepts
  `owner/repo@ref` with any ref, and its "Permissions" check validates
  scope names and access levels, not least privilege (S2).
- D7141-009 (open-source and free tooling): MIT licence.

## Facts

| Field | Value | Source |
|-------|-------|--------|
| Latest version | 1.7.12, released 2026-03-30 | S4 |
| Newest version at least 30 days old (REQ-SEC-151) | 1.7.12 (2026-03-30; 254 days old on 2026-12-09) | S4 |
| Licence | MIT | S5 |
| Publisher | Personal GitHub account `rhysd` (type User, created 2011-06-01, 1,952 followers); the original repository, not a fork. Homebrew builds the `rhysd/actionlint` tag tarball; the winget manifest points at the official release archives with matching SHA-256 and is submitted by the project's own release workflow | S5, S7, S8, S9 |
| Maintainers | `rhysd` 2,030 commits, next human 19 (`muzimuzhi`) | S6 |
| Adoption | 4,473 stars, 309 forks; Homebrew 26,265 installs in 30 days | S5, S7 |
| Release cadence | 1.7.9 (2025-11-21), 1.7.10 (2025-12-30), 1.7.11 (2026-02-14), 1.7.12 (2026-03-30); last commit on `main` 2026-04-19 | S4, S6 |
| Advisories | None (global database, Go ecosystem; repository advisories) | S10 |
| Security policy | No SECURITY.md (community profile); private vulnerability reporting disabled | S11 |
| Install-time scripts | n/a (Go binary). The npm package named `actionlint` (2.0.6, maintainer `hops-release`, last modified 2022-12-07) is not this project: do not install it | S12 |
| Provenance | Each release has `actionlint_1.7.12_checksums.txt` and GitHub attestations (SLSA provenance v1, checked for the Linux x86_64 archive; the docs say attestations start at 1.7.11); built by GoReleaser in the release workflow; Docker Hub image `rhysd/actionlint:1.7.12` index digest `sha256:b1934ee5f1c509618f2508e6eb47ee0d3520686341fec936f3b79331f9315667` | S1, S4, S9, S13, S14 |

## Hard blocks and yellow flags

Hard blocks: none against aitools `reference/tool-evaluation-criteria.md`.
A personal account is a hard block only for a fork when an official
package exists; this is the original project. The last commit
(2026-04-19) is well within the 2-year inactivity limit. No advisories.

Yellow flags, in the criteria's disclosure format:

> I'd suggest actionlint for this, but note:
>
> - Yellow flag: sole maintainer, personal account with no org backing
>   (`rhysd` 2,030 commits, next human 19) (S5, S6)
> - Yellow flag: no commit on `main` since 2026-04-19 and no release since
>   2026-03-30 (8 months; the 12-month flag is not yet reached) (S4, S6)
> - Yellow flag: no SECURITY.md and private vulnerability reporting
>   disabled (S11)
> - Yellow flag: its own release workflow pins actions by tag, one of them
>   by branch (`vedantmgoyal9/winget-releaser@main`, holding a winget token
>   secret); the archives are still attested and checksummed (S9)
>
> Want to proceed, or should I look for alternatives?

## Install methods

| Method | Official | macOS | Windows | Linux | GitHub-hosted CI | Notes |
|--------|----------|-------|---------|-------|------------------|-------|
| `brew install actionlint` | yes ("provided by Homebrew officially") | yes (bottles) | no | yes (Homebrew on Linux bottles) | not used | homebrew-core 1.7.12; depends on shellcheck, so the shellcheck check works |
| `brew install --cask actionlint` (project tap) | yes | yes | no | no | no | docs warn the binary is unsigned and macOS asks for permission |
| `winget install --id rhysd.actionlint --exact --version 1.7.12` | yes (docs: `winget install actionlint`) | no | yes (x86, x64, arm64) | no | no | portable zip from the official release; shellcheck not included |
| `choco install actionlint`, `scoop install actionlint` | listed (community and main bucket) | no | yes | no | no | not maintained by the project |
| Release archive + checksums + `gh attestation verify` | yes ("Prebuilt binaries") | yes | yes | yes | yes | exact version, verifiable; manual placement on `PATH` |
| `download-actionlint.bash` script | yes | yes | yes (bash) | yes | yes (docs' CI example) | fetched from `main` and run with `bash <(curl ...)`: unpinned, not chosen |
| `go install github.com/rhysd/actionlint/cmd/actionlint@v1.7.12` | yes ("Build from source") | yes | yes | yes | yes | Go is an aitools managed tool; builds from source |
| Docker `rhysd/actionlint:1.7.12` | yes | with Docker | with Docker | yes | yes (`docker://`) | includes shellcheck and pyflakes; pin by the digest above |
| pacman, Nix, asdf, mise | listed | varies | varies | varies | no | Linux distributions other than Ubuntu are unsupported by aitools |
| npm `actionlint` | no (unrelated package) | n/a | n/a | n/a | n/a | do not use |

Health flags (per `/tool-eval` criteria; every platform but macOS also
carries "version unverified": mission 7141-40's Phase 2 run verified
1.7.12 on macOS arm64 only, S16):

- macOS: yellow. Official homebrew-core formula from the official tag,
  with shellcheck; yellow only for the sole maintainer with no commit on
  `main` for about 8 months.
- Windows: yellow. Same maintainer flag; winget installs the official
  archive, but shellcheck is not included, so `run:` scripts are not
  shell-checked unless shellcheck is installed separately (S3).
- Linux: yellow. Same maintainer flag; no apt package is documented, so
  the release archive is placed by hand (or by a script).
- GitHub-hosted CI: yellow. Same maintainer flag; the docs say shellcheck
  is pre-installed on Ubuntu runners (S3).

## Recommended method

- macOS: `brew install actionlint`. Official per the install docs,
  homebrew-core builds from the official tag, the latest stable (1.7.12)
  is also the REQ-SEC-151 pin, and it brings shellcheck.
- Windows: `winget install --id rhysd.actionlint --exact --version 1.7.12`.
  Listed in the install docs; the manifest's URLs and SHA-256 values match
  the official release assets; the version is pinned.
- Linux (Ubuntu): the release archive, verified by checksum and
  attestation, into `~/.local/bin` (commands below). Official, pinned,
  attested. Homebrew on Linux is the alternative where Homebrew is already
  present.
- GitHub-hosted CI: the same archive steps on `ubuntu-24.04` (RFC-0008
  v1.1 names runners by version, never `ubuntu-latest`), with
  `GH_TOKEN: ${{ github.token }}` for `gh`; whether `gh attestation verify`
  needs a token permission beyond the default read is unknown, to check in
  the integration PR. Per D7141-035 and RFC-0008 REQ-BLD-030 the run lives
  in the `ci:workflow-lint` script; RFC-0008's list of steps exempt from
  REQ-BLD-030 does not yet name the download and verification, so they
  run from that script too, or the RFC adds them. Not the download script
  (unpinned, from `main`) and not `docker://rhysd/actionlint:latest`.
- Ranking against the evaluation principles: official channels first
  (Homebrew, winget, release archives are all on the install page),
  provenance (attestations and checksums on the archives that every channel
  repackages), latest stable (1.7.12), the same upstream archives on every
  platform, automation by exact version.

## Platforms

actionlint 1.7.12 is a Go executable released per OS and architecture.
Its release holds archives for macOS (`darwin_arm64`, `darwin_amd64`),
Windows (`windows_amd64`, `windows_arm64`) and Linux (`linux_amd64`,
`linux_arm64`), among others, each listed in
`actionlint_1.7.12_checksums.txt` (S4).

| OS (D7141-059) | Architecture | Workstation install ("Recommended method") | Phase 2 test | CI |
|----------------|--------------|--------------------------------------------|--------------|----|
| macOS 27 | arm64 | `brew install actionlint`: the homebrew-core bottle `arm64_golden_gate`, with shellcheck | passed: mission 7141-40, Darwin 27.0.0 on arm64, Homebrew 7.0.20; `actionlint -version` says "built with go1.27.1 compiler for darwin/arm64" (S16, `actionlint.log` lines 22-52) | none |
| Windows 11 | x64 | winget `rhysd.actionlint` 1.7.12: the official `windows_amd64` archive (S8), without shellcheck | not run | none |
| Windows 11 | arm64 | winget: the official `windows_arm64` archive (S8), without shellcheck | not run | none |
| Linux (Ubuntu 24.04, 22.04) | x64 | release archive `linux_amd64`, checked by checksum and attestation | not run | `workflow-lint` on `ubuntu-24.04`: the same archive with its SHA-256 pinned and checked by `sha256sum --check --strict`, no attestation check (S17); not yet run |
| Linux (Ubuntu 24.04, 22.04) | arm64 | release archive `linux_arm64` | not run | none |

- CI runs actionlint on Linux x64 only.
- Runner labels: in the Phase 2 run, actionlint 1.7.12 listed the labels
  it knows, among them `windows-2025`, `windows-11-arm`, `ubuntu-24.04`,
  `ubuntu-24.04-arm`, `ubuntu-22.04` and `ubuntu-22.04-arm`, but not
  `xcode-27`, RFC-0008's macOS 27 runner (S16, `actionlint.log` line 60).
  Mission 7141-45's `.github/actionlint.yaml` lists `xcode-27` so that its
  `ci.yml` passes (S17).
- shellcheck: Homebrew installs it with actionlint (S16); the winget
  package and the archives do not, so on Windows and on a Linux
  workstation `run:` scripts are shell-checked only where shellcheck is
  installed separately; GitHub's Ubuntu runners have it (S3).
- homebrew-core also has 1.7.12 bottles for macOS x86_64 and for Linux
  x86_64 and arm64 (S7); Homebrew installs the latest version only.
- Unknown: whether actionlint gives the macOS results on Windows and
  Linux, until the Phase 2 commands below run there.

## Phase 2 test command

This evaluation installed nothing (Phase 2 gate), so its expected results
come from the docs (S2, S3). Mission 7141-40 ran the macOS commands on
2026-12-09; the Phase 2 result below records what it found.

Fixture `bad.yml`: one workflow with correctness errors and with the
security problems actionlint does not look for:

```yaml
name: bad
on:
  pull_request_target:
permissions: write-all
jobs:
  build:
    runs-on: ubuntu-latst
    needs: lint
    steps:
      - uses: actions/checkout@v5
      - run: echo "${{ github.event.pull_request.title }}"
```

macOS:

```sh
brew install actionlint
actionlint -version
mkdir -p /tmp/actionlint-test
# save the fixture above as /tmp/actionlint-test/bad.yml, then:
actionlint /tmp/actionlint-test/bad.yml
echo "exit code: $?"
```

Windows (PowerShell):

```powershell
winget install --id rhysd.actionlint --exact --version 1.7.12
actionlint -version
New-Item -ItemType Directory -Force "$env:TEMP\actionlint-test" | Out-Null
# save the fixture above as $env:TEMP\actionlint-test\bad.yml, then:
actionlint "$env:TEMP\actionlint-test\bad.yml"
"exit code: $LASTEXITCODE"
```

Linux (Ubuntu, x86_64; use `linux_arm64` on arm64):

```sh
mkdir -p /tmp/actionlint-dl ~/.local/bin
cd /tmp/actionlint-dl
gh release download v1.7.12 --repo rhysd/actionlint --pattern 'actionlint_1.7.12_linux_amd64.tar.gz' --pattern 'actionlint_1.7.12_checksums.txt'
sha256sum --check --ignore-missing actionlint_1.7.12_checksums.txt
gh attestation verify -R rhysd/actionlint actionlint_1.7.12_linux_amd64.tar.gz
tar -xzf actionlint_1.7.12_linux_amd64.tar.gz actionlint
install -m 0755 actionlint ~/.local/bin/actionlint
actionlint -version
# save the fixture above as /tmp/actionlint-dl/bad.yml, then:
actionlint /tmp/actionlint-dl/bad.yml
echo "exit code: $?"
```

Expected: `actionlint -version` prints 1.7.12; errors for the unknown
runner label `ubuntu-latst`, the missing job `lint` in `needs:`, and the
untrusted `github.event.pull_request.title` in `run:`; exit code 1 ("some
problem was found"). Expected silence on the unpinned `actions/checkout@v5`,
on `pull_request_target` and on `write-all`: the evidence that zizmor,
not actionlint, covers REQ-SEC-152. A report that `checkout@v5` is
outdated would come from the "Outdated popular actions" check (S2), not
from a pin check, and does not change that conclusion. The checksums file
format was not opened in this evaluation (GoReleaser output); if
`sha256sum --check` reports no line for the archive, compare with the
digest from `gh api repos/rhysd/actionlint/releases/tags/v1.7.12`.

Phase 2 result, mission 7141-40, macOS arm64, Homebrew 7.0.20 (2026-12-09,
S16):

- `brew install actionlint` (exit 0) installed actionlint 1.7.12 and its
  dependency shellcheck 0.12.0, both from bottles (lines 22-41). Both stay
  installed machine-wide (mission 7141-40's report, "Machine-wide
  installs").
- `actionlint -version` (exit 0) printed `1.7.12` and "installed from
  Homebrew" (lines 48-52).
- `actionlint bad.yml` exited 1 with three errors (lines 55-68):
  `job-needs` (job `lint` does not exist), `runner-label` (`ubuntu-latst`
  is unknown) and `expression` (`github.event.pull_request.title` is
  potentially untrusted in an inline script).
- As expected, it stayed silent on `actions/checkout@v5` (no
  outdated-action report either), on `pull_request_target` and on
  `write-all`.
- Departures from the commands above (`t-actionlint.sh`): the test
  directory was `.scratch/session-7141-40p2/actionlint/`, not
  `/tmp/actionlint-test`; the fixture above was copied in from
  `src-actionlint-bad.yml`; the script added `brew --version`,
  `brew info actionlint` and `command -v` for both binaries, and logged
  each exit code in place of `echo`.
- Not run: the Windows and Linux commands, and the removal below.

Removal, had the gate rejected it (D7141-063 approved it):
`brew uninstall actionlint` (macOS),
`winget uninstall --id rhysd.actionlint` (Windows),
`rm ~/.local/bin/actionlint` (Linux); then delete the test directory.

## Alternatives

- zizmor ([zizmor.md](zizmor.md)): the security linter REQ-SEC-152 needs.
  Research 7141-5 sections 3 and 4.1 list actionlint as zizmor's
  alternative; on the checks above they do different jobs, so this record
  recommends both rather than one or the other.
- Relying on GitHub to reject a broken workflow at run time: no cost, but
  errors surface only after a push, and some (a wrong `needs:`, a shell
  bug) only when that path runs.
- `reviewdog/action-actionlint` and super-linter: wrappers around the same
  binary that add a third-party action; not needed.

## Sources

Accessed 2026-12-09 (UTC).

- S1: <https://github.com/rhysd/actionlint/blob/main/docs/install.md>
  (read with chrome-devtools)
- S2: <https://github.com/rhysd/actionlint/blob/main/docs/checks.md>
  (section list; "Script injection", "Action format in uses:",
  "Outdated popular actions", "Permissions"; chrome-devtools)
- S3: <https://github.com/rhysd/actionlint/blob/main/docs/usage.md> (exit
  status, GitHub Actions usage, Docker image; chrome-devtools)
- S4: `gh api "repos/rhysd/actionlint/releases?per_page=8"` and
  `gh api repos/rhysd/actionlint/releases/tags/v1.7.12` (assets, digests)
- S5: `gh api repos/rhysd/actionlint` and `gh api users/rhysd`
- S6: `gh api repos/rhysd/actionlint/contributors` and
  `gh api "repos/rhysd/actionlint/commits?per_page=3"`
- S7: <https://formulae.brew.sh/api/formula/actionlint.json> (`curl`)
- S8: `gh api repos/microsoft/winget-pkgs/contents/<path>` for
  `manifests/r/rhysd/actionlint/1.7.12/rhysd.actionlint.installer.yaml`
- S9: `gh api repos/rhysd/actionlint/contents/.github/workflows/release.yaml`
- S10: `gh api "/advisories?ecosystem=go&affects=github.com/rhysd/actionlint"`
  and `gh api repos/rhysd/actionlint/security-advisories` (none)
- S11: `gh api repos/rhysd/actionlint/community/profile` and
  `gh api repos/rhysd/actionlint/private-vulnerability-reporting`
- S12: `npm view actionlint name version repository.url maintainers`
  and `npm view actionlint time.modified`
- S13: `gh api repos/rhysd/actionlint/attestations/sha256:<digest>` for the
  1.7.12 Linux x86_64 archive, digest
  `8aca8db96f1b94770f1b0d72b6dddcb1ebb8123cb3712530b08cc387b349a3d8`
- S14: <https://hub.docker.com/v2/repositories/rhysd/actionlint/tags/1.7.12>
  (Docker Hub JSON API, `curl`)
- S15: [RFC-0004](../../../rfcs/0004-threat-model.md) REQ-SEC-151,
  REQ-SEC-152, "Unresolved questions" (v1.5; v1.6 closed the linter
  question);
  [research 7141-5](../../research/7141-5-oss-devops-plan.md) sections 3,
  4.1 and 9
- S16: mission 7141-40 Phase 2 run: `actionlint.log` (lines cited in
  "Phase 2 test command"), the script `t-actionlint.sh` and the fixture
  `src-actionlint-bad.yml`, in the session scratch
  `.scratch/session-7141-40p2/`; its report, `7141-40-phase2-report.md`
  in `.scratch/session-64a39e81-cc5b-4a6b-a030-ea2c80787141/`: its
  header (Homebrew version) and section "Machine-wide installs"; none
  committed
- S17: `.github/workflows/ci.yml` (job `workflow-lint`) and
  `.github/actionlint.yaml` on branch `chore/7141-45-repo-sync` at d81c47c
  (`git show`); not on `main` on 2026-12-09
