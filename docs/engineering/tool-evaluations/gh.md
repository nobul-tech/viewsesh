# GitHub CLI (`gh`) tool evaluation

**Intent**: **Purpose**: Record the `/tool-eval` evaluation of the GitHub
CLI, `gh`, which the `trailers` job of `ci.yml` runs through
`attest check-commit` (RFC-0007 REQ-HRN-101), and why CI pins it rather
than using the runner image's copy (P13, D7141-080). **Scope**: The `gh`
binary as CI runs it, the release archives, the runner images' copies
and the workstation install methods. NOT the `attest` tool. NOT the
agents' own `gh` sign-in (D7141-084). NOT the workflows themselves.
**Audience**: The commander, who approved `gh` at 2.106.0 at its Phase 2
gate (D7141-113), and the reviewers of the pull request that pins it.

v1.0 (2026-12-09), mission 6126-2-gh-actions (orchestrator
7141-64-pins-records), the follow-up of mission 7141-60.
v1.1 (2026-12-09), mission 6126-11-approvals: approved at 2.106.0
(D7141-113; the commander, "95) yes", RFI 7141-95): the Intent, Status,
"Verdict", "Facts", the disclosure, "Recommended method" and "Phase 2
test" say so, and "Use in viewsesh" and "Recommended method" describe
the `trailers` job's pinned step, added by pull request #9, as done; the
"Verdict" and "Hard blocks" no longer say every release old enough has
all seven advisories (doc review 6126-9).
v1.2 (2026-12-09): independent doc review 6126-12-rereview (the
"Recommended method" CI paragraph cites pull request #9's lint; "Install
methods" no longer calls the image's copy today's; wording).
v1.3 (2026-12-09), mission 7141-64-pins-records: "Use in viewsesh" says
the other CI uses of `gh` keep the image's copy until a later pull
request (review 6126-12's finding).
v1.4 (2026-12-09): independent doc review 305f-7-docrev-a154 of commit
a154a15: "Use in viewsesh" names the job that runs the pinned `gh` on
`main` and says `report-failure` is to move to it under D7141-113 in
the scaffolding's CI pull request; "Install methods" names `report-failure`
as the image copy's user; the Status, "Phase 2 test" and "Platforms"
record the pinned step's first CI run (S9).

Status: approved at the Phase 2 gate at 2.106.0 (D7141-113, the
commander, 2026-12-09: "95) yes", RFI 7141-95); its later security
releases fall under D7141-070. Phase 2 test: run by mission
6126-2-gh-actions on macOS arm64 on 2026-12-09, passed; not run on
Windows, nor on Linux outside CI, where the pinned step passed on the
push that merged pull request #9 (section "Phase 2 test"). Since pull
request #9, `ci.yml`'s `trailers` job installs the pinned archive (the
step "Install gh 2.106.0 (SHA-256 pinned)"); before it merged, the job
ran the image's copy, 2.106.0 on 2026-12-09 (S9, S10).

## Verdict

Recommend, and approved (D7141-113): the official `linux_amd64` release
archive of `gh` 2.106.0, pinned in the `trailers` job by version and
SHA-256 as `ci.yml` installs gitleaks and actionlint, and put first on
`PATH`; not the copy the runner image preinstalls. `gh` is GitHub's own
CLI, MIT, very widely adopted, built and attested by a workflow in its
repository, and published as immutable releases. The runner image
installs whatever release is newest when the image is built and changes
it weekly (S3, S10), so CI would run a version no pull request chose,
younger than REQ-SEC-151's 30 days whenever the image is new enough:
unpinned, against P13.

The version is the commander's: 2.106.0 (D7141-113, "95) yes", RFI
7141-95). 2.103.3, the newest release at least 30 days old on
2026-12-09, has all seven advisories that 2.106.0 fixes, and every older
release at least four of them (section "Advisories", column
"Affected"), a hard block. 2.106.0, 13 days old, is a minor release in
the same major version, from the same publisher, whose release notes
name the seven security fixes. It met every condition of D7141-070 but
one, that `gh` be an approved package, so the approval names it.

## Use in viewsesh

- `ci.yml`, job `trailers`, on every push to `main`: `npm run attest --
  check-commit "$AFTER_SHA" --author-login "$ACTOR"` with `GH_TOKEN` set
  to the job's token (`contents: read`). The tool spawns `gh` from
  `PATH` with an argument array (`processIo` in
  `tools/agent-hooks/src/attest/cli.ts`) and, when the commit carries
  `Agent-Attestation` and is not by the agent identity, runs one
  read-only call: `gh api repos/{owner}/{repo}/commits/<sha> --jq
  .author.login` (REQ-HRN-101; RFC-0007 "Squash merges"). Since pull
  request #9, the job's step "Install gh 2.106.0 (SHA-256 pinned)" puts the
  pinned archive's `gh` first on `PATH` before that call; before it, the
  job ran the image's `gh` (S9).
- `attest squash-body` runs `gh pr view` and `gh api` on the merging
  agent's machine, under the commander's signed-in `gh` (D7141-084), not
  in CI.
- RFC-0008 ("CI workflows") names "GitHub's preinstalled `gh`" for
  `platforms.yml`'s `report-failure` step, its release steps call `gh`,
  and REQ-BLD-073's deny rules name `gh` commands. On `main` on
  2026-12-09, only the `trailers` job installs the pinned `gh`;
  `report-failure` runs the runner image's copy, and no release workflow
  exists yet. D7141-113 has CI install the pinned release instead of the
  image's copy: `report-failure` is to move to it through `ci:fetch-tool`
  in the scaffolding's CI pull request, and the release workflow falls
  under the same decision.
- RFC-0008 "Toolchain pins": release binaries of approved tools are
  pinned by version, URL and SHA-256 per OS and architecture in
  `.github/tool-pins.json`, read by `ci:fetch-tool` (REQ-BLD-091); until
  the scaffolding adds them, a workflow step downloads and checks the
  archive, as for gitleaks and actionlint.

## Facts

Read 2026-12-09 between 18:20Z and 18:30Z.

| Field | Value | Source |
|-------|-------|--------|
| Newest release | 2.106.1, published 2026-12-04T00:13:44Z (5 days old); tag on commit `9171e63e7e6028db976bd064d9f65ce62c93d2ff`; release notes name features, bug fixes and dependency updates, no security fix | S1 |
| Pin (approved, D7141-113) | 2.106.0, published 2026-11-25T22:48:46Z (13 days old; 30 days old from 2026-12-25T22:48:46Z); lightweight tag on commit `529111a21612ff1e29dc45e567a157df24e0e243`; release notes: "Seven security vulnerabilities have been identified and fixed in this release" | S1 |
| Newest release at least 30 days old (REQ-SEC-151) | 2.103.3, published 2026-10-26T19:20:08Z (43 days old), commit `63837fb778d6a39f02be0ce76ff89f2bc8d74bdc`; affected by the seven advisories 2.106.0 fixes | S1, S4 |
| Next releases to meet the age | 2.104.0 from 2026-12-12T19:03:51Z, 2.105.0 from 2026-12-18T00:18:35Z, 2.106.0 from 2026-12-25T22:48:46Z, 2.106.1 from 2027-01-03T00:13:44Z | S1 |
| Release cadence | 25 releases from 2.88.0 (2026-03-10) to 2.106.1 (2026-12-04): a minor release every one to four weeks, patch releases between | S1 |
| Releases | Published by `github-actions[bot]`; immutable since 2.93.0 (2026-05-27), as the README says; each has a `gh_<version>_checksums.txt` | S1, S3 |
| Build and attestation | Built by `.github/workflows/deployment.yml` on `trunk`; SLSA provenance v1 attestations signed through Sigstore with the Actions OIDC issuer; `gh attestation verify` passes for the 2.106.0 macOS arm64 zip and `linux_amd64` archive; the checksums file has none | S2, S3, S11 |
| macOS binary signing | Signed with a Developer ID, hardened runtime, `TeamIdentifier=VEKTX9H2N7` (whose team that is was not looked up) | S11 |
| Licence | MIT ("Copyright (c) 2019 GitHub Inc.", the archive's `LICENSE`) | S5, S11 |
| Publisher | Organization `cli` ("GitHub CLI", site `https://cli.github.com/`), created 2020-01-09; not marked verified on GitHub (`is_verified: false`), unlike the `actions` organization | S5 |
| Repository | `cli/cli`, created 2019-10-03, not a fork, not archived, default branch `trunk`, last push 2026-12-09T16:54:35Z | S5 |
| Adoption | 47,634 stars, 9,485 forks; Homebrew 368,721 installs in 30 days; preinstalled on every GitHub-hosted runner image | S5, S7, S10 |
| Maintainers (commits) | `mislav` 2,061, `BagToad` 1,219, `williammartin` 991, `babakks` 926, then five more people with 368 to 487, and Dependabot; `trunk` commits on 2026-12-07 to 09 by `BagToad`, `babakks` and Dependabot | S6 |
| Security policy | `.github/SECURITY.md` present; private vulnerability reporting on | S5 |
| Advisories naming `gh` | 24 repository advisories, 2020 to 2026; none affects 2.106.0 or 2.106.1 (section "Advisories") | S4 |
| Advisories in its Go modules | 2.106.0's `go.mod` requires 168 modules (58 direct); none matches an advisory in GitHub's database. Built with `toolchain go1.27.4`; Go standard library advisories not checked | S8 |
| Platforms | Archives: macOS `amd64`, `arm64` (zip) and a universal `.pkg`; Linux `386`, `amd64`, `arm64`, `armv6` (tar.gz, `.deb`, `.rpm`); Windows `386`, `amd64`, `arm64` (zip, `.msi`) | S1 |
| Install-time scripts | None in the archives: the binary, man pages and `LICENSE` | S11 |

SHA-256 digests for 2.106.0, from the release's checksums file and equal
to the digests GitHub records for each asset (S1, S11):

| Asset | SHA-256 |
|-------|---------|
| `gh_2.106.0_linux_amd64.tar.gz` | `a476449fa9625413c54a3734eded62e9e480e49f421ff08e7f3b3879c059a033` |
| `gh_2.106.0_linux_arm64.tar.gz` | `5e8a0c51e1a8345f36bd0b8bb88604b6a5388df16f3ab3e3b9b6d794fa223a67` |
| `gh_2.106.0_macOS_arm64.zip` | `22b2b723dfbc69b6022b1b08604ff51c0db5aa8b6774b4ced1a47b8413a995d6` |
| `gh_2.106.0_windows_amd64.zip` | `d406f442ca0baa3d3e9c695e9cded1aa48e67dad3294b8947e5ab84f980b4844` |
| `gh_2.106.0_windows_arm64.zip` | `6099b15d88eb96b7955050e84bd002432f9572857402d7f342c87cfaeaa83082` |
| `gh_2.106.0_checksums.txt` | `1822d8b8c11a6df22d90f4d3b81312aa7b1c3a45a38d6c22407f00ec0ad09a5f` |

### The runner images' copies

Each image installs the newest `gh` release when it is built (on Ubuntu,
the `.deb` of the "latest" release, checked against that release's
checksums file), and the README says the copy "is updated weekly" (S3,
S10). Versions on 2026-12-09, from each image's software list on
`actions/runner-images` and its newest releases (S10):

| Runner label | Image in use | `gh` | Next image (pre-release, 2026-12-08) |
|--------------|--------------|------|--------------------------------------|
| `ubuntu-24.04` | 20261129.29.1 | 2.106.0 | none listed yet for x64 |
| `ubuntu-26.04` | 20261129.15.1 | 2.106.0 | 20261207.23: 2.106.1 |
| `xcode-27` (arm64) | 20261123.0387.2 in the software list; `platforms.yml` ran on 20261207.0423.1 | 2.105.0; 2.106.1 on 20261207 | 20261207.0423: 2.106.1 |
| `windows-2025` | `windows-2025-vs2026` image 20261129.326.1 (the label ran on it, S9) | 2.106.0 | win25 20261207.357: 2.106.1 |

The `trailers` job of run 48371701703 (push of `3c72cad` to `main`,
2026-12-09T18:16Z) ran on `ubuntu-24.04` image 20261129.29.1, whose list
names `gh` 2.106.0 (S9, S10). If its next image follows the other
20261207 images, the job's copy becomes 2.106.1, then 5 days old, with
no change to the repository.

## Advisories

Repository advisories (S4); the GitHub advisory database lists the older
ones for `github.com/cli/cli/v2` too, but none published from 2026-08-20
on. The seven that 2.106.0 fixes, all published 2026-11-25:

| Advisory | Severity | Affected | Summary (abridged) |
|----------|----------|----------|--------------------|
| GHSA-45h6-2fh4-pr93 | low | <= 2.105.0 | The escape-sequence check of `gh repo read-file`, `gh api` and others misses C1 control characters |
| GHSA-4946-22jg-pg7m | low | 2.97.0 to 2.105.0 | Verbose and debug HTTP logging bypasses the escape-sequence check |
| GHSA-5v78-vjjq-j2fj | low | <= 2.105.0 | Escape-sequence injection in `gh codespace ports` |
| GHSA-3j6c-526c-w465 | low | <= 2.105.0 | Escape-sequence injection in `gh agent-task view --log` |
| GHSA-q2rq-2r2v-2jm5 | low | 2.90.0 to 2.105.0 | `gh skill update` can install a skill from another repository |
| GHSA-mjfw-qpmw-c8p9 | low | <= 2.105.0 | Escape-sequence injection in `gh skill install` and `search` |
| GHSA-mrhx-xw2w-4289 | low | >= 2.10.0, fixed in 2.106.0 | `gh codespace jupyter` exposes localhost cookies to a malicious Codespace |

- Earlier advisories each name a fixed release at or before 2.102.0; the
  newest, four of 2026-09-30 (one medium: file operations writing outside
  their destination through symlinks), are fixed in 2.102.0, and the
  high-severity GHSA-8xvp-7hj6-mcj9 (TUF mirror authorization header) in
  2.93.0 (S4).
- Reachability in CI, read from the summaries only: the `trailers` job
  runs `gh api` and writes to a job log, not a terminal, and uses none of
  the other commands, so only GHSA-45h6-2fh4-pr93 touches a command it
  runs. The criteria block a version with an open advisory whatever its
  reach (aitools `reference/tool-evaluation-criteria.md`).
- No advisory affects 2.106.0 or 2.106.1 on 2026-12-09.

## Hard blocks and yellow flags

Hard blocks, against aitools `reference/tool-evaluation-criteria.md`: at
2.106.0, none. The repository is active, official (GitHub's CLI, named
in GitHub's runner images and its own README), not a fork, not a
typosquat, and in CI it runs only with the job's read-only token. Every
release that meets REQ-SEC-151's age on 2026-12-09 has at least four of
the seven open advisories above, and the age-rule pin, 2.103.3, all
seven: it would need an explicit exception.

Yellow flags on the criteria's list: none (adoption, maintainers, release
age, licence and archive state all pass). Disclosed, in the criteria's
format:

> I'd suggest `gh` 2.106.0, pinned by SHA-256, for this, but note:
>
> - Note: 2.106.0 is under REQ-SEC-151's 30 days; it is a security
>   release, but D7141-070 covers only approved packages, so the approval
>   names it (D7141-113; S1, S4)
> - Note (provenance): the `cli` organization is not marked verified on
>   GitHub; the release's SLSA provenance, signed by the repository's
>   `deployment.yml` on `trunk`, and the immutable release carry the
>   provenance instead (S2, S5)
> - Note: a release every one to four weeks, and frequent advisories
>   (seven in one release), so the pin moves often (S1, S4)
>
> Want to proceed, or should I look for alternatives?

## Install methods

| Method | Official | macOS | Windows | Linux | GitHub-hosted CI | Notes |
|--------|----------|-------|---------|-------|------------------|-------|
| Release archive, SHA-256 pinned | Yes (README: "Precompiled binaries on releases page") | Yes | Yes | Yes | Chosen | Exact version; attested; no installer, no `PATH` change outside the job (S1, S2, S3) |
| Runner image's preinstalled copy | Yes (README, "GitHub Actions") | `xcode-27` | `windows-2025` | `ubuntu-24.04`, `ubuntu-26.04` | Not chosen; `report-failure`'s copy on 2026-12-09 (moves under D7141-113), the `trailers` job's until pull request #9 | Version moves with each weekly image; the README: "If a specific version is needed, your GitHub Actions workflow will need to install it" (S3, S10) |
| Homebrew (`brew install gh`) | Yes (README) | Yes | n/a | Yes (Homebrew on Linux) | Possible, not chosen | homebrew-core 2.106.1, built from the `v2.106.1` source tarball; bottles `arm64_golden_gate`, `arm64_tahoe`, `arm64_sequoia`, `arm64_linux`, `x86_64_linux`; installs the newest only (S7) |
| winget (`GitHub.cli`) | Yes (README) | n/a | Yes | n/a | Possible, not chosen | Manifest 2.106.0 wraps the release `.msi` and zip; each SHA-256 equals the release asset's (S12) |
| apt (`https://cli.github.com/packages`) | Yes (`docs/install_linux.md`, "Recommended (Official)") | n/a | n/a | Yes | Possible, not chosen | Signed repository; needs its keyring added; the page: "updates powered by GitHub CLI deployment workflow" (S13) |
| From source | Yes (README) | Yes | Yes | Yes | Not chosen | Needs Go 1.27; not the attested binary |

The aitools registry manages `gh` on the commander's machines (Homebrew,
winget, apt; entry `gh-cli`), so workstations follow that, not this pin;
`attest` needs only `gh api --jq` and `gh pr view --json`, which every
2.x release offers.

## Recommended method

Ranked against the evaluation principles (official endorsement,
provenance, latest stable, cross-platform delivery):

- **GitHub-hosted CI (`trailers`, `ubuntu-24.04`)**: the official
  `linux_amd64` archive of 2.106.0, downloaded from its release URL,
  checked against the SHA-256 above before it runs, and put first on
  `PATH` for the `attest` step. zizmor 1.32.0 `--persona pedantic` and
  actionlint 1.7.12 found nothing in a copy of `ci.yml` with the step
  (S11), nor in `ci.yml` as pull request #9 changed it (its commit
  message records both runs); that pull request added the step after
  `setup-node` in the `trailers` job:

  ```yaml
  # gh for check-commit's `gh api` call: the official release archive,
  # checked against the SHA-256 its evaluation record pins
  # (docs/engineering/tool-evaluations/gh.md) and put first on PATH, in
  # place of the runner image's copy, which moves with each weekly image.
  - name: Install gh 2.106.0 (SHA-256 pinned)
    env:
      GH_CLI_VERSION: "2.106.0"
      GH_CLI_SHA256: "a476449fa9625413c54a3734eded62e9e480e49f421ff08e7f3b3879c059a033"
    run: |
      curl -fsSLo "$RUNNER_TEMP/gh.tar.gz" \
        "https://github.com/cli/cli/releases/download/v${GH_CLI_VERSION}/gh_${GH_CLI_VERSION}_linux_amd64.tar.gz"
      echo "${GH_CLI_SHA256}  $RUNNER_TEMP/gh.tar.gz" | sha256sum --check --strict
      mkdir "$RUNNER_TEMP/gh-cli"
      tar -xzf "$RUNNER_TEMP/gh.tar.gz" -C "$RUNNER_TEMP/gh-cli" --strip-components=2 "gh_${GH_CLI_VERSION}_linux_amd64/bin/gh"
      "$RUNNER_TEMP/gh-cli/gh" --version
      echo "$RUNNER_TEMP/gh-cli" >> "$GITHUB_PATH"
  ```

  The step's variables avoid the names `gh` reads from its environment
  (`GH_TOKEN`, `GH_REPO` and others) and are set for this step only. With
  the scaffolding, the pin moves to `.github/tool-pins.json` and the step
  to `ci:fetch-tool` (REQ-BLD-091, 093), and the pin moves by pull request
  under D7141-094.
- **Why not the image's copy**: it is the newest release at image build
  time, not one a pull request chose, so it runs releases under 30 days
  old (2.106.1 on the 20261207 images, 5 days old) and changes CI without
  a commit. The case for it: GitHub builds and checks it, it costs no
  download, and RFC-0008 already relies on it for `report-failure` and the
  release steps. P13's "pinned exactly" and REQ-BLD-093's check of every
  pinned value outweigh that for a check that gates `main`.
- **Pin**: 2.106.0, approved at the Phase 2 gate (D7141-113; the
  commander, 2026-12-09: "95) yes", RFI 7141-95). The other route, to
  approve 2.103.3 by explicit exception for the seven advisories and then
  re-pin to 2.106.0 under D7141-070, was not needed.
- **Next moves**: 2.106.1 meets the age from 2027-01-03T00:13:44Z; a later
  release that fixes a published advisory may move it earlier, under
  D7141-070 now that `gh` is approved (D7141-113), by pull request
  (D7141-094).
- **Workstations**: the aitools-managed `gh` (Homebrew on macOS, winget on
  Windows, apt from `cli.github.com` on Linux), signed in by the commander
  (D7141-084).

## Phase 2 test

Download the pinned release's archive into an empty directory, check it
against the SHA-256 above and its attestation, then run the binary's
`--version` and the one call the `trailers` job makes, from a viewsesh
checkout signed in with `gh`. `<sha>` is a commit on `main` carrying
`Agent-Attestation`, for example `83f2e02`'s full SHA. Expected: the
hash check prints `OK` (`True` on Windows); `gh attestation verify`
exits 0; `--version` prints `gh version 2.106.0 (2026-11-25)`; the
`gh api` call prints a GitHub login and exits 0. The attestation check
uses an installed `gh`, the README's first option; its second is
Sigstore `cosign` (S3).

macOS (arm64):

```sh
mkdir gh-eval && cd gh-eval
curl -fsSLO https://github.com/cli/cli/releases/download/v2.106.0/gh_2.106.0_macOS_arm64.zip
echo "22b2b723dfbc69b6022b1b08604ff51c0db5aa8b6774b4ced1a47b8413a995d6  gh_2.106.0_macOS_arm64.zip" | shasum -a 256 --check --strict
gh attestation verify gh_2.106.0_macOS_arm64.zip --repo cli/cli
unzip -q gh_2.106.0_macOS_arm64.zip
"$PWD/gh_2.106.0_macOS_arm64/bin/gh" --version
cd <viewsesh checkout>
<gh-eval path>/gh_2.106.0_macOS_arm64/bin/gh api 'repos/{owner}/{repo}/commits/<sha>' --jq .author.login
```

Linux (x64; arm64 likewise with the `linux_arm64` archive and its hash):

```sh
mkdir gh-eval && cd gh-eval
curl -fsSLO https://github.com/cli/cli/releases/download/v2.106.0/gh_2.106.0_linux_amd64.tar.gz
echo "a476449fa9625413c54a3734eded62e9e480e49f421ff08e7f3b3879c059a033  gh_2.106.0_linux_amd64.tar.gz" | sha256sum --check --strict
gh attestation verify gh_2.106.0_linux_amd64.tar.gz --repo cli/cli
tar -xzf gh_2.106.0_linux_amd64.tar.gz
"$PWD/gh_2.106.0_linux_amd64/bin/gh" --version
cd <viewsesh checkout>
<gh-eval path>/gh_2.106.0_linux_amd64/bin/gh api 'repos/{owner}/{repo}/commits/<sha>' --jq .author.login
```

Windows (PowerShell 7, x64):

```powershell
New-Item -ItemType Directory gh-eval | Set-Location
Invoke-WebRequest https://github.com/cli/cli/releases/download/v2.106.0/gh_2.106.0_windows_amd64.zip -OutFile gh_2.106.0_windows_amd64.zip
(Get-FileHash gh_2.106.0_windows_amd64.zip -Algorithm SHA256).Hash -eq 'D406F442CA0BAA3D3E9C695E9CDED1AA48E67DAD3294B8947E5AB84F980B4844'
gh attestation verify gh_2.106.0_windows_amd64.zip --repo cli/cli
Expand-Archive gh_2.106.0_windows_amd64.zip -DestinationPath gh
& "$PWD\gh\bin\gh.exe" --version
Set-Location <viewsesh checkout>
& "<gh-eval path>\gh\bin\gh.exe" api 'repos/{owner}/{repo}/commits/<sha>' --jq .author.login
```

Result, mission 6126-2-gh-actions on macOS arm64 (27.0.1), 2026-12-09
from 18:21Z (S11), by scratch scripts in place of the macOS lines, each
download in its own new empty directory:

- `gh_2.106.0_macOS_arm64.zip` and the checksums file downloaded from
  the release URLs; the zip's SHA-256 matched the checksums file and the
  value above (`OK`).
- `gh attestation verify --repo cli/cli`, run with the installed `gh`
  2.106.1 (Homebrew): exit 0, SLSA provenance v1 signed by
  `cli/cli/.github/workflows/deployment.yml@refs/heads/trunk` for source
  commit `529111a2`. The checksums file has no attestation ("no
  attestations found").
- Extracted `bin/gh`: a Mach-O arm64 executable, Developer ID signed;
  `--version` printed `gh version 2.106.0 (2026-11-25)`.
- From the worktree of branch `docs/7141-64-pins-records`, `gh api
  'repos/{owner}/{repo}/commits/<sha>' --jq .author.login`, `<sha>` being
  `83f2e02`'s full SHA, exited 0 and printed a non-empty login, the same
  one the installed `gh` prints.
- The `linux_amd64` archive was also downloaded, matched the pinned
  SHA-256 and the checksums file, passed `gh attestation verify`, and the
  CI step's `tar` command extracted `bin/gh` alone (an x86-64 ELF). It was
  not run.
- Not run: Windows, and Linux outside CI (no Ubuntu container run,
  D7141-095).
- In CI, the pinned step's first run (the `trailers` job runs on pushes
  to `main` only): `ci.yml` run 48380175616 on the push of `e3c01b5`,
  pull request #9's merge, job `trailers` on `ubuntu-24.04` image
  20261129.29.1. The hash check printed `OK`, `--version` printed
  `gh version 2.106.0 (2026-11-25)`, and the `attest check-commit` step
  passed. That commit is attested and not by the agent identity, so the
  step made the `gh api` call (`needsLogin` in
  `tools/agent-hooks/src/attest/check-commit.ts`); the log does not
  print the call. CI does not run `gh attestation verify` (S9).

The gate approved `gh` (D7141-113). The test installed nothing.

## Platforms

For RFC-0008 REQ-BLD-081 (D7141-058). Supported platforms (RFC-0008,
"Supported platforms"): macOS on arm64, Windows 11 and Ubuntu 24.04 and
26.04 on x64 and arm64 (D7141-059, D7141-085). `gh` is one Go binary per
OS and CPU.

| OS | Delivery | x64 | arm64 | Phase 2 test |
|----|----------|-----|-------|--------------|
| macOS | Release zip; Homebrew; on `xcode-27` preinstalled | zip `macOS_amd64` | zip `macOS_arm64`; Homebrew bottles | Passed on arm64 (S11) |
| Windows | Release zip and `.msi`; winget; on `windows-2025` preinstalled | zip, `.msi`, winget `x64` | zip, `.msi`, winget `arm64` | Not run |
| Linux | Release archive (CI pins `linux_amd64`); `.deb` from the apt repository; on `ubuntu-24.04` and `ubuntu-26.04` preinstalled | archive, `.deb` | archive, `.deb` | Archive checked and attested on macOS; not run on Linux, except the pinned CI step on `ubuntu-24.04` x64 (S9) |

Health (`/tool-eval` criteria): macOS green (endorsed method, verified
provenance, version verified on 2026-12-09); Windows and Linux yellow
(version unverified on Windows; on Linux only the CI step has run it,
S9). No source names a minimum Windows release or glibc version; the
Linux binary is statically linked (`file`, S11).

## Alternatives

| Option | Why not chosen |
|--------|----------------|
| The runner image's `gh` | Unpinned, changes weekly; see "Recommended method" |
| The `attest` tool calling the REST API itself (Node's `fetch`) | Removes the binary from CI, but D7141-084 keeps `gh` as the one sign-in to switch to an agent token later, and the tool would need its own HTTP and auth code |
| An Octokit npm package | A new dependency with its own record, for one call |
| The apt repository in CI | Needs the keyring step and `apt` per job; fed by the same deployment workflow as the archive, with no gain in provenance |

## Sources

Accessed 2026-12-09 (UTC), 18:15Z to 18:30Z.

- S1: `gh api "repos/cli/cli/releases?per_page=25"`,
  `gh api repos/cli/cli/releases/tags/<tag>` (notes, assets, digests,
  immutability) and `gh api repos/cli/cli/git/ref/tags/<tag>` for
  v2.106.1, v2.106.0, v2.104.0 and v2.103.3.
- S2: `gh attestation verify <file> --repo cli/cli --format json`, and
  `gh api repos/cli/cli/attestations/sha256:<digest>` (2 attestations for
  the `linux_amd64` archive).
- S3: `README.md` and `docs/install_linux.md` at `v2.106.0`, read with
  chrome-devtools:
  <https://github.com/cli/cli/blob/v2.106.0/README.md> ("GitHub Actions":
  "GitHub-hosted runners have the GitHub CLI pre-installed, which is
  updated weekly."; "Verification of binaries"),
  <https://github.com/cli/cli/blob/v2.106.0/docs/install_linux.md>.
- S4: `gh api "repos/cli/cli/security-advisories?per_page=100"`, and
  `gh api "advisories?ecosystem=go&affects=github.com/cli/cli/v2"` and
  `...&affects=github.com/cli/cli`.
- S5: `gh api repos/cli/cli`, `gh api orgs/cli`,
  `gh api repos/cli/cli/contents/.github/SECURITY.md`,
  `gh api repos/cli/cli/private-vulnerability-reporting`.
- S6: `gh api "repos/cli/cli/contributors?per_page=10"` and
  `gh api "repos/cli/cli/commits?per_page=8"`.
- S7: <https://formulae.brew.sh/api/formula/gh.json>, read with
  chrome-devtools: version, source URL, bottles, licence, installs.
- S8: `go.mod` at `v2.106.0`; each required module queried with
  `gh api "advisories?ecosystem=go&affects=<module>@<version>"`, 0 hits
  (the same query for `golang.org/x/crypto@0.1.0` returns advisories, so
  the form works). Script `gh-gomod.py`.
- S9: CI runs of `nobul-tech/viewsesh`: `ci.yml` run 48371701703 (job
  `trailers`, image `ubuntu-24.04` 20261129.29.1) and `platforms.yml` run
  48368434429 (`xcode-27-arm64` 20261207.0423.1, `windows-2025-vs2026`
  20261129.326.1), read with `gh run view --log --job <id>`; `ci.yml` and
  `tools/agent-hooks/src/attest/cli.ts` on branch `docs/7141-64-pins-records`.
  v1.4: `ci.yml` run 48380175616 (job `trailers` 148575862244), read the
  same way by doc review 305f-7-docrev-a154 at 20:40Z;
  `.github/workflows/` and `tools/agent-hooks/src/attest/check-commit.ts`
  on `main` at 4465763.
- S10: `actions/runner-images`: `images/ubuntu/Ubuntu2404-Readme.md`,
  `Ubuntu2604-Readme.md`, `images/macos/xcode-27-arm64-Readme.md`,
  `images/windows/Windows2025-Readme.md` and `Windows2025-VS2026-Readme.md`
  ("GitHub CLI" and "Image Version" lines),
  `images/ubuntu/scripts/build/install-github-cli.sh`, and the GitHub CLI
  lines of the image releases' notes (`gh api .../releases`).
- S11: mission 6126-2-gh-actions's Phase 2 run: scripts
  `gh-phase2-download.sh`, `gh-phase2-run.sh`, `gh-linux-check.sh` and
  `ci-test.sh`, with their logs, in the scratch directory
  `.scratch/session-6126-2gha/` of the 7141-64-pins-records worktree; not
  committed.
- S12: `microsoft/winget-pkgs`
  `manifests/g/GitHub/cli/2.106.0/GitHub.cli.installer.yaml`.
- S13: <https://github.com/cli/cli/blob/v2.106.0/docs/install_linux.md>
  ("Debian"), read with chrome-devtools.
