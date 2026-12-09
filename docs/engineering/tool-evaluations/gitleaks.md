# gitleaks tool evaluation

**Intent**: **Purpose**: Record the `/tool-eval` evaluation of gitleaks,
the secret scanner that D7141-010 names for the leak guards, approved at
the Phase 2 gate (D7141-063), so the PR that adds it can cite this record
(REQ-SEC-151). **Scope**: The MIT `gitleaks` binary, run locally (the leak
check before the first push) and in GitHub-hosted CI. NOT
`gitleaks/gitleaks-action`, which needs a licence key for organizations.
NOT integration code. **Audience**: The PR that adds gitleaks to CI, and
the commander.

v1.0 (2026-12-09), mission 7141-29-leak-tools-eval.
v1.1 (2026-12-09), mission 7141-42-record-fixes (delegate
c324-7-leak-guards): status after the Phase 2 gate (D7141-063) and the
session commander's Phase 2 result; then (delegate c324-19-ff-guards) the
Intent after approval, RFC-0008 v1.1's `guard` job and pre-commit run,
its script and runner rules for the CI step, and the removal note marked
as history.
v1.2 (2026-12-09), mission 7141-46-followups (delegate 4305-1-plat-a): a
"Platforms" section (RFC-0008 REQ-BLD-081). The CI step is corrected: v1.1
ran one `gitleaks git --log-opts="${BASE_SHA}..${HEAD_SHA}"` scan, which
misses a secret added only in a merge commit; the history scans now pass
`--full-history --diff-merges=first-parent` and the config, one per event,
and a `gitleaks dir` scan of the tree follows, as mission 7141-45's
`ci.yml` does (S17 to S19). The repository scan in "Phase 2 test command"
gains a note on the same gap.
v1.3 (2026-12-09), mission 7141-46-followups: RFC-0008 v1.2 answers the
CI step's open choices. The download runs through the contract script
`ci:fetch-tool` against `.github/tool-pins.json` (REQ-BLD-091, 093); the
scans run as `ci:secret-scan` (REQ-BLD-090), whose tree scan reads a
checkout of the commit's tracked files only, since `gitleaks dir` reads
no `.gitignore` (S20); pre-commit runs `secret-scan` over the staged changes
(REQ-BLD-092). The CI step below stays as this record's evidence.

Status: approved by the commander on 2026-12-09 (D7141-063), at the
version this record pins. Phase 2 test: run by session commander 7141 (not
mission 7141-40) on macOS arm64 on 2026-12-09, passed; not run on Windows
or Linux (section "Phase 2 test command").

## Verdict

Recommend with disclosure: gitleaks 8.30.1, the binary, for CI on every
pull request and push to `main`, and on the commander's machine for the
full-tree leak check before the first push (research 7141-5 section 8.8).
It is the most adopted open-source secret scanner evaluated here, MIT,
org-owned, with no advisories. The disclosures are about provenance and
pace: the release binaries are uploaded by a maintainer account with a
checksums file only, and the newest release is 8.6 months old.

## Use in viewsesh

- REQ-SEC-154: CI scans every added or changed file for secrets and fails
  on a finding, except tokens on the scanner's allow-list. The pre-commit
  half is secretlint's ([secretlint.md](secretlint.md)), which every
  contributor gets through `npm ci`, and gitleaks' where it is installed
  (the RFC-0008 item below).
- D7141-010: gitleaks is a named leak guard; research 7141-5 section 8.5
  runs `gitleaks git` over the PR range in CI and the full history on
  `main`, and section 8.8 runs `gitleaks dir` over the whole working tree
  before the first push.
- RFC-0008 v1.1: the `guard` job of `ci.yml` runs gitleaks on every pull
  request and push to `main` ("CI workflows"), and lefthook's pre-commit
  hook runs it locally once lefthook lands ("Bring-up", step 4). On a
  machine without gitleaks, secretlint stays the pre-commit scan (this
  record, "Recommended method").
- D7141-043: findings are reported as count and file, never the value, so
  every invocation uses `--redact`.

## Facts

| Field | Value | Source |
|-------|-------|--------|
| Latest version | 8.30.1, released 2026-03-21; tag `v8.30.1` at commit `83d9cd684c87d95d656c1458ef04895a7f1cbd8e` | S2, S4 |
| Newest version at least 30 days old (REQ-SEC-151) | 8.30.1 (2026-03-21) | S4 |
| Licence | MIT (binary and repository) | S3 |
| Publisher | GitHub organization `gitleaks`; release assets uploaded by the account `zricethezav`, the project's creator and top contributor | S3, S4 |
| Maintainers | `zricethezav` 671 commits, `rgmz` 126, then 21 and fewer; 2026 merges on `master` by `bryanbeverly` | S3, S5 |
| Adoption | 31,664 stars, 2,468 forks; Homebrew 21,941 installs in 30 days | S3, S7 |
| Release cadence | 8.27.2 (2025-06-09), 8.28.0 (2025-07-20), 8.29.0 (2025-11-04), 8.29.1 (2025-11-19), 8.30.0 (2025-11-26), 8.30.1 (2026-03-21) | S4 |
| Recent activity | Last commit on `master` 2026-10-23; the commits since June 2026 are dependency updates and a supply-chain hardening merge (2026-06-01) | S5 |
| Advisories | None: no repository advisories; none in the GitHub advisory database for `github.com/zricethezav/gitleaks/v8` | S6 |
| Security policy | `SECURITY.md` present: private vulnerability reporting; only the latest version is supported | S8 |
| Build and signing | Binaries built with GoReleaser (`.goreleaser.yml`, build tag `gore2regex`); the repository's `release.yml` workflow builds only the Docker images; no GitHub artifact attestation for the assets; no signature; one `gitleaks_8.30.1_checksums.txt` beside them | S4, S9, S10 |
| Regex engine | Release binaries (tag `gore2regex`) use `github.com/wasilibs/go-re2`; a plain `go build`, as Homebrew does, uses Go's `regexp`. Both take RE2 syntax; whether their findings can differ is unknown | S7, S9, S11 |
| Platforms | darwin arm64 and x64; linux arm64, armv6, armv7, x32, x64; windows arm64, x32, x64 | S4 |
| Install-time scripts | None (a single static binary) | S4 |
| gitleaks-action | Not MIT since v2.0.0; `GITLEAKS_LICENSE` "required for organizations"; out of scope (research 7141-5 C18, re-verified) | S12 |

Asset digests (SHA-256, as GitHub records them) for the pins below:

| Asset | SHA-256 |
|-------|---------|
| `gitleaks_8.30.1_linux_x64.tar.gz` | `551f6fc83ea457d62a0d98237cbad105af8d557003051f41f3e7ca7b3f2470eb` |
| `gitleaks_8.30.1_darwin_arm64.tar.gz` | `b40ab0ae55c505963e365f271a8d3846efbc170aa17f2607f13df610a9aeb6a5` |
| `gitleaks_8.30.1_windows_x64.zip` | `d29144deff3a68aa93ced33dddf84b7fdc26070add4aa0f4513094c8332afc4e` |

## Hard blocks and yellow flags

Hard blocks: none. Verified publisher (organization `gitleaks`), active
within 24 months, no known advisories, the official repository, no
typosquat, no permissions beyond reading the files it scans.

Yellow flags on the criteria's list: none. Other disclosures, in the
criteria's disclosure format, bear on provenance and maintenance:

> I'd suggest gitleaks for this, but note:
>
> - Yellow flag (provenance): the release binaries are uploaded by a
>   maintainer account, not built by a workflow in the repository, and
>   carry no attestation or signature; the checksums file comes from the
>   same upload, so it proves only that a download is intact (S4, S9, S10).
>   Mitigation: CI pins the SHA-256 recorded above, so it runs exactly the
>   bytes evaluated here.
> - Yellow flag (pace): no release since 2026-03-21 and only dependency
>   updates on `master` since June 2026 (S4, S5). It becomes the criteria's
>   "no release in 12+ months" flag on 2027-03-21.
>
> Want to proceed, or should I look for alternatives?

## Install methods

| Method | Official | macOS | Windows | Linux | GitHub-hosted CI | Notes |
|--------|----------|-------|---------|-------|------------------|-------|
| Homebrew (`brew install gitleaks`) | Yes (README) | Yes | n/a | Yes (Homebrew on Linux) | Possible, not chosen | homebrew-core 8.30.1, built from the `v8.30.1` source tarball by Homebrew CI, network denied at build time; no `gore2regex` tag (S7) |
| Release archive, SHA-256 pinned | Yes (README: "binary form ... on the releases page") | Yes | Yes | Yes | Chosen | The bytes evaluated here; no installer, no PATH change (S2, S4) |
| winget (`Gitleaks.Gitleaks`) | Community manifest | n/a | Yes | n/a | n/a | 8.30.1 manifest wraps the release zip as a portable app; its x64 SHA-256 equals the release asset's (S13) |
| Scoop (`main/gitleaks`) | Community manifest | n/a | Yes | n/a | n/a | Listed in Scoop's main bucket; version not checked (S13) |
| Docker (`ghcr.io/gitleaks/gitleaks`, `zricethezav/gitleaks`) | Yes (README) | With Docker | With Docker | With Docker | Possible, not chosen | Built by `release.yml` with `actions/checkout@v2` (tag, not SHA); `linux/amd64` and `linux/arm64` (S2, S9) |
| From source (`make build` or `go install`) | Yes (README) | Yes | Yes | Yes | Possible, not chosen | Needs Go; Go's checksum database fixes the source; add `-tags gore2regex` to match the release binary (S2, S9) |
| Ubuntu apt (`gitleaks`) | No (distribution) | n/a | n/a | 24.04: 8.16.0; 22.04: none | n/a | Stale; not recommended (S14) |
| pre-commit framework hook | Yes (README) | Yes | Yes | Yes | n/a | Needs Python's `pre-commit`; the project's hooks run through lefthook ([lefthook.md](lefthook.md)) instead (S2) |

Health flags (`/tool-eval` criteria):

- macOS (Homebrew): green on provenance and version; the Phase 2 run
  verified the installed version, 8.30.1 (S16).
- Windows (winget): yellow. Provenance rests on the release zip (no
  attestation); version unverified, since Phase 2 did not run on Windows.
- Linux and CI (pinned archive): yellow. Provenance rests on the
  maintainer's upload; the pinned SHA-256 prevents substitution after this
  evaluation. Version unverified, since Phase 2 did not run on Linux.

## Platforms

Added in v1.2 for RFC-0008 REQ-BLD-081 (D7141-058). D7141-059 supports
the latest macOS, on arm64 (RFC-0008, "Supported platforms"), and Windows
11 and Ubuntu 24.04 and 22.04 on x64 and arm64. gitleaks is one Go binary
per OS and CPU; the evidence per OS:

| OS | Delivery | x64 | arm64 | Phase 2 test |
|----|----------|-----|-------|--------------|
| macOS | Homebrew, built from source (recommended); release archives `darwin_x64`, `darwin_arm64` | archive; Homebrew bottle `sonoma` only | archive; Homebrew bottles `arm64_golden_gate`, `arm64_tahoe`, `arm64_sequoia`, `arm64_sonoma` | Passed on arm64 with Homebrew's build (S16); the Mac that ran it reports macOS 27.0.1 (`sw_vers`, 2026-12-09) |
| Windows | Release zips `windows_x64`, `windows_arm64` (and `x32`); winget wraps them | zip; winget `x64` installer | zip; winget `arm64` installer | Not run |
| Linux | Release archives `linux_x64`, `linux_arm64` (and `armv6`, `armv7`, `x32`), pinned in CI; Homebrew on Linux | archive (CI pins it); bottle `x86_64_linux` | archive; bottle `arm64_linux` | Not run |

Sources: the release's assets (S4), the winget manifest's `Installers`
(S13) and the Homebrew formula's bottle list (S7), each read again on
2026-12-09 by this version.

Gaps:

- No Phase 2 run on Windows or Linux, on any CPU, and none of the release
  binary that Windows, Linux and CI use: the macOS run used Homebrew's
  build, whose regex engine differs (Facts, "Regex engine").
- No source names a minimum Windows release or glibc version, so Windows
  11 and Ubuntu 22.04 and 24.04 are unknown until tested; the apt package
  is stale on 24.04 and absent on 22.04 (S14).
- Which macOS release each Homebrew bottle name stands for is not
  recorded here.

## Recommended method

Ranked against the evaluation principles (official endorsement first, then
provenance, latest stable, cross-platform delivery):

- **GitHub-hosted CI (`ubuntu-24.04`)**: the official linux x64 archive,
  downloaded from the `v8.30.1` release URL and checked against the
  SHA-256 pinned in the workflow (above), before it runs. This keeps the
  release binary the README offers, needs no added GitHub Action
  (REQ-SEC-152) and no Go toolchain, and fails closed if the asset ever
  changes. Scan with `--redact` and `--no-banner`; check out with
  `fetch-depth: 0`.
- **macOS** (the commander's machine, for the first-push check):
  `brew install gitleaks`. Homebrew is the README's first method and builds
  from source in its own CI, which is stronger provenance than the
  uploaded binary.
- **Windows**:
  `winget install --id Gitleaks.Gitleaks --exact --version 8.30.1`. The
  manifest wraps the official zip and its hash matches.
- **Linux workstations**: the pinned archive, as in CI, into
  `~/.local/bin` (Homebrew on Linux also works).
- **Invocation** (D7141-035): one TypeScript script run by Node calls
  `gitleaks` with the same flags locally and in CI, so there is no CI-only
  logic (agentic development,
  [section E](../agentic-development.md#e-fast-deterministic-feedback-loops)).
  Contributors without gitleaks rely on secretlint in the pre-commit hook;
  CI runs both.
- **Allow-list for synthetic tokens** (REQ-SEC-154): a tracked
  `.gitleaks.toml` that extends the default rules and allows one shared
  marker, which secretlint's `allows` option uses too
  ([secretlint.md](secretlint.md)):

  ```toml
  [extend]
  useDefault = true

  [[allowlists]]
  description = "synthetic test tokens (REQ-SEC-154)"
  regexes = ['''viewseshsynthetic''']
  ```

- **CI step** (for the integration PR; the guard job of research 7141-5
  section 8.5). RFC-0008 v1.1 has every checking step run an npm script
  of its "Script contract" (REQ-BLD-030) and names runners by version, so
  the PR runs the scans below through the script of "Invocation", on
  `ubuntu-24.04`. The contract's `guard` script is the corpus guard and
  no script names gitleaks, so the PR adds the scans to `guard` or RFC-0008
  adds a script. Its list of steps exempt from REQ-BLD-030 does not yet
  name a download like the first one, so the download runs from that
  script too, or RFC-0008 adds it to the list:

  ```yaml
  - name: Install gitleaks 8.30.1 (SHA-256 pinned)
    env:
      GITLEAKS_VERSION: "8.30.1"
      GITLEAKS_SHA256: "551f6fc83ea457d62a0d98237cbad105af8d557003051f41f3e7ca7b3f2470eb"
    run: |
      curl -fsSLo "$RUNNER_TEMP/gitleaks.tar.gz" \
        "https://github.com/gitleaks/gitleaks/releases/download/v${GITLEAKS_VERSION}/gitleaks_${GITLEAKS_VERSION}_linux_x64.tar.gz"
      echo "${GITLEAKS_SHA256}  $RUNNER_TEMP/gitleaks.tar.gz" | sha256sum --check --strict
      tar -xzf "$RUNNER_TEMP/gitleaks.tar.gz" -C "$RUNNER_TEMP" gitleaks
  - name: Scan every commit of the pull request
    if: github.event_name == 'pull_request'
    env:
      BASE_SHA: ${{ github.event.pull_request.base.sha }}
      HEAD_SHA: ${{ github.event.pull_request.head.sha }}
    run: >-
      "$RUNNER_TEMP/gitleaks" git --no-banner --redact
      --config .gitleaks.toml
      --log-opts="--full-history --diff-merges=first-parent ${BASE_SHA}..${HEAD_SHA}" .
  - name: Scan the history of the pushed commit
    if: github.event_name == 'push'
    env:
      AFTER_SHA: ${{ github.sha }}
    run: >-
      "$RUNNER_TEMP/gitleaks" git --no-banner --redact
      --config .gitleaks.toml
      --log-opts="--full-history --diff-merges=first-parent ${AFTER_SHA}" .
  - name: Scan the tree
    run: >-
      "$RUNNER_TEMP/gitleaks" dir --no-banner --redact
      --config .gitleaks.toml .
  ```

  Why the merge options (v1.2): given `--log-opts`, gitleaks 8.30.1 runs
  `git -C <source> log -p -U0` followed by those options, split at spaces
  (S17). `git log` shows no patch for a merge commit unless a
  `--diff-merges` option asks for one (S19), so a secret added only in a
  merge, for example while resolving a conflict, never reaches the
  scanner. `--diff-merges=first-parent` shows each merge's changes
  against its first parent, and the `gitleaks dir` step scans the
  checked-out files whatever the history holds. Mission 7141-45's review
  reproduced the gap: a fake token added only in a merge commit passed
  v1.1's command (exit 0) and failed the pull-request, push and tree
  scans above (exit 1 each) (S18).

## Phase 2 test command

Install, check the version, then prove three behaviours in a throwaway
folder: a planted fake token fails, a synthetic token on the allow-list
passes, and a staged token fails the pre-commit mode (`--staged`, S15).
The fake tokens are assembled at run time, so no token-shaped string sits
in this record. Expected (S2): `gitleaks version` prints `8.30.1`; the
exits are 1, 0 and 1; findings print `REDACTED` in place of the secret.

macOS:

```sh
brew install gitleaks
gitleaks version
mkdir -p "$HOME/viewsesh-eval/gitleaks" && cd "$HOME/viewsesh-eval/gitleaks"
git init -q
node -e "require('fs').writeFileSync('planted.env','GITHUB_TOKEN=ghp_'+'Zx9Kq2Lm8Np4Rt6Vw1Yb3Cd5Ef7Gh0Jk2Mn4'+'\n')"
node -e "require('fs').writeFileSync('synthetic.env','GITHUB_TOKEN=ghp_'+'viewseshsynthetic'+'Q7w8E9r0T1y2U3i4O5p'+'\n')"
printf '%s\n' '[extend]' 'useDefault = true' '[[allowlists]]' \
  'description = "synthetic test tokens"' "regexes = ['viewseshsynthetic']" > .gitleaks.toml
gitleaks dir --no-banner --redact -v --config .gitleaks.toml planted.env; echo "exit $?"
gitleaks dir --no-banner --redact --config .gitleaks.toml synthetic.env; echo "exit $?"
git add planted.env
gitleaks git --staged --no-banner --redact --config .gitleaks.toml .; echo "exit $?"
```

Linux (pinned archive; then run the macOS lines from `gitleaks version`
on):

```sh
curl -fsSLO https://github.com/gitleaks/gitleaks/releases/download/v8.30.1/gitleaks_8.30.1_linux_x64.tar.gz
echo "551f6fc83ea457d62a0d98237cbad105af8d557003051f41f3e7ca7b3f2470eb  gitleaks_8.30.1_linux_x64.tar.gz" | sha256sum --check --strict
tar -tzf gitleaks_8.30.1_linux_x64.tar.gz
tar -xzf gitleaks_8.30.1_linux_x64.tar.gz gitleaks
install -D -m 0755 gitleaks "$HOME/.local/bin/gitleaks"
```

Windows (PowerShell 7):

```powershell
winget install --id Gitleaks.Gitleaks --exact --version 8.30.1
gitleaks version
New-Item -ItemType Directory -Force "$HOME\viewsesh-eval\gitleaks" | Set-Location
git init -q
node -e "require('fs').writeFileSync('planted.env','GITHUB_TOKEN=ghp_'+'Zx9Kq2Lm8Np4Rt6Vw1Yb3Cd5Ef7Gh0Jk2Mn4'+'\n')"
node -e "require('fs').writeFileSync('synthetic.env','GITHUB_TOKEN=ghp_'+'viewseshsynthetic'+'Q7w8E9r0T1y2U3i4O5p'+'\n')"
Set-Content .gitleaks.toml -Value @('[extend]','useDefault = true','[[allowlists]]','description = "synthetic test tokens"',"regexes = ['viewseshsynthetic']")
gitleaks dir --no-banner --redact -v --config .gitleaks.toml planted.env; "exit $LASTEXITCODE"
gitleaks dir --no-banner --redact --config .gitleaks.toml synthetic.env; "exit $LASTEXITCODE"
git add planted.env
gitleaks git --staged --no-banner --redact --config .gitleaks.toml .; "exit $LASTEXITCODE"
```

Result, session commander 7141 on macOS arm64, 2026-12-09 (S16). After
`brew install gitleaks`, a script ran the other macOS lines above in a
throwaway repository under the session scratch, in place of
`$HOME/viewsesh-eval/gitleaks`, with two changes: no `-v` on the first
scan, and every scan's output discarded, so only the exit codes were kept.

- `brew install gitleaks` poured the Homebrew bottle of 8.30.1;
  `gitleaks version` printed `8.30.1`.
- `planted.env`: exit 1. `synthetic.env` with the allow-list: exit 0.
  `planted.env` staged, `gitleaks git --staged`: exit 1. All three as
  expected.
- Not shown: the findings with `REDACTED` in place of the secret, since
  the output was discarded.
- Not run: Windows, Linux and the release archive CI pins. The binary
  tested is Homebrew's build, which uses Go's `regexp`, not the release
  binary's `go-re2` (Facts, "Regex engine").

Right after the test, the same binary scanned the viewsesh repository with
`--redact`: `gitleaks git` over its history, "48 commits scanned" and "no
leaks found"; `gitleaks dir` over `docs/` only, "no leaks found"; both
JSON reports are empty (S16). The `docs/` scan is not the whole-tree check
before the first push (research 7141-5 section 8.8). (v1.2: without
`--log-opts`, gitleaks runs
`git log -p -U0 --full-history --all --diff-filter=tuxdb`, S17, which
shows no patch for merge commits, S19; so this history scan did not read
what merge commits alone added.)

Removal, had the gate rejected it (D7141-063 approved it):
`brew uninstall gitleaks` (macOS),
`winget uninstall --id Gitleaks.Gitleaks` (Windows),
`rm "$HOME/.local/bin/gitleaks"` (Linux), and delete
`$HOME/viewsesh-eval/gitleaks`.

## Alternatives

| Tool | Why not chosen |
|------|----------------|
| `gitleaks/gitleaks-action` | Not MIT since v2.0.0; needs `GITLEAKS_LICENSE` for an organization's repositories (S12) |
| secretlint alone | Kept for the pre-commit hook; a second engine in CI catches what one rule set misses, and D7141-010 names gitleaks |
| TruffleHog | AGPL-3.0 (research 7141-5 section 4.1); its value is live verification of credentials over the network, which the leak guards do not need |
| GitHub secret scanning and push protection | Free on public repositories and turned on as well (research 7141-5 section 8.5); it runs only after a push, too late for a public repository (research 7141-5 finding 3) |

## Sources

Accessed 2026-12-09 (UTC).

- S1: [research 7141-5](../../research/7141-5-oss-devops-plan.md),
  sections 3, 4.1, 4.2, 8.5 and 8.8 (2026-12-08 starting figures).
- S2: `README.md` at tag `v8.30.1`,
  <https://github.com/gitleaks/gitleaks/blob/v8.30.1/README.md> (read
  with chrome-devtools): install methods, commands, flags, configuration,
  allow-lists, exit codes.
- S3: `gh api repos/gitleaks/gitleaks` and `.../contributors`: owner type,
  licence, stars, forks, contributors.
- S4: `gh api repos/gitleaks/gitleaks/releases/tags/v8.30.1`,
  `.../releases?per_page=6` and `.../git/ref/tags/v8.30.1`: dates, assets,
  digests, uploader, tag commit.
- S5: `gh api "repos/gitleaks/gitleaks/commits?sha=master&per_page=15"`:
  recent `master` activity.
- S6: `gh api repos/gitleaks/gitleaks/security-advisories` and the GitHub
  advisory database query
  `gh api "/advisories?ecosystem=go&affects=github.com/zricethezav/gitleaks/v8"`
  both return no advisories.
- S7: <https://formulae.brew.sh/api/formula/gitleaks.json> and
  `Formula/g/gitleaks.rb` in `Homebrew/homebrew-core`: version, source
  URL, build, install count.
- S8: `SECURITY.md` on `master` (`gh api .../contents/SECURITY.md`).
- S9: `.goreleaser.yml` and `.github/workflows/` at `v8.30.1`
  (`gh api .../contents/...?ref=v8.30.1`): GoReleaser build, workflow
  list, `release.yml` builds Docker images only.
- S10: `gh api repos/gitleaks/gitleaks/attestations/sha256:<digest>` for
  the checksums file and the darwin arm64, linux x64 and windows x64
  assets: HTTP 404, no attestation.
- S11: `regexp/stdlib_regex.go` and `regexp/wasilibs_regex.go` at
  `v8.30.1`: build tags and engines.
- S12: `gitleaks/gitleaks-action` `README.md` on its default branch
  (`gh api .../contents/README.md`): licence-key and licence-change
  sections.
- S13: `microsoft/winget-pkgs`
  `manifests/g/Gitleaks/Gitleaks/8.30.1/Gitleaks.Gitleaks.installer.yaml`;
  `ScoopInstaller/Main` `bucket/gitleaks.json` (presence only).
- S14: Launchpad `getPublishedSources` for source `gitleaks`: Ubuntu
  24.04 (noble) 8.16.0; no 22.04 (jammy) package.
- S15: `cmd/git.go` at `v8.30.1`: the `--staged` and `--pre-commit` flags.
- S16: session commander 7141's Phase 2 run and repository scans,
  2026-12-09T01:44Z: the script `gitleaks_phase2.sh`, its throwaway
  repository `gitleaks-phase2/` and the reports `gitleaks-history.json`
  and `gitleaks-tree.json` (each `[]`), in the session scratch
  `.scratch/session-64a39e81-cc5b-4a6b-a030-ea2c80787141/`; the printed
  output in the session commander's transcript (session 64a39e81),
  entries 18279 to 18309. Not committed.
- S17: `sources/git.go` at `v8.30.1`
  (`gh api "repos/gitleaks/gitleaks/contents/sources/git.go?ref=v8.30.1"`),
  `NewGitLogCmdContext`: with `--log-opts`, `git -C <source> log -p -U0`
  plus the options split at spaces; without,
  `log -p -U0 --full-history --all --diff-filter=tuxdb`. Read 2026-12-09
  for v1.2.
- S18: mission 7141-45's `.github/workflows/ci.yml`, `guard` job, at
  commit `8d9ea81` ("fix(ci): scan merge commits and the tree with
  gitleaks") on branch `chore/7141-45-repo-sync`, and its CI reviewer's
  verdict `d7dd-1-ci-review-verdict.md` ("Blocking findings", 1, and
  "EVIDENCE") in that worktree's scratch
  `.scratch/session-d7dd-1-cr/`, not committed.
- S19: git 2.54.0 manual, `man git-log`, "Diff Formatting": merge commits
  show no diff, even with `--patch`, unless a `--diff-merges` variant is
  given or `--first-parent` is in use.
- S20: `sources/files.go` at `v8.30.1`
  (`gh api "repos/gitleaks/gitleaks/contents/sources/files.go?ref=v8.30.1"`),
  `DirectoryTargets`: it walks the tree with `filepath.WalkDir` and skips
  only allow-listed paths, symlinks, empty and oversized files; it never
  reads `.gitignore`. Read 2026-12-09 for v1.3 by doc reviewer 4305-12,
  whose probe the same day (macOS arm64) found a planted fake token in a
  git-ignored file.
