# secretlint tool evaluation

**Intent**: **Purpose**: Record the `/tool-eval` evaluation of secretlint,
with its recommended rule preset, for the pre-commit secret scan of
REQ-SEC-154, approved at the Phase 2 gate (D7141-063), so the PR that adds
it can cite this record (REQ-SEC-151). **Scope**: The npm packages
`secretlint` and `@secretlint/secretlint-rule-preset-recommend`, and the
other delivery methods upstream documents. NOT integration code. NOT gitleaks
([gitleaks.md](gitleaks.md)). **Audience**: The PR that adds secretlint, and
the commander.

v1.0 (2026-12-09), mission 7141-29-leak-tools-eval, delegate
0e27-1-npm-hooks.
v1.1 (2026-12-09), mission 7141-42-record-fixes (delegate
c324-7-leak-guards): status after the Phase 2 gate (D7141-063) and mission
7141-40's result; then (delegate c324-19-ff-guards) the Intent after
approval, RFC-0008 v1.1's `.npmrc` cited for the install scripts, and the
removal note marked as history.
v1.2 (2026-12-09), mission 7141-46-followups (delegate 4305-1-plat-a): a
"Platforms" section (RFC-0008 REQ-BLD-081), from this record's facts,
mission 7141-40's install and S14.

Status: approved by the commander on 2026-12-09 (D7141-063), at the
version this record pins. Phase 2 test: run by mission 7141-40 on macOS
arm64 on 2026-12-09, passed; not run on Windows or Linux (section "Phase 2
test command").

## Verdict

Recommend with disclosure. Install `secretlint` 13.1.0 and
`@secretlint/secretlint-rule-preset-recommend` 13.1.0 as exact-pinned npm
devDependencies on every platform and in CI. Run it from the pre-commit hook
on staged files and from CI through the same npm script. One yellow flag:
one maintainer in practice. Upgrade to 14.x, which folds the preset into
`secretlint`, once 14.1.0 is 30 days old (2026-12-22).

## Use in viewsesh

- REQ-SEC-154: the pre-commit hook and CI scan every added or changed file
  for secrets and fail on a finding, except tokens on the scanner's
  allow-list ([RFC-0004](../../../rfcs/0004-threat-model.md)).
- [Research 7141-5](../../research/7141-5-oss-devops-plan.md) section 8.4:
  `secretlint {staged_files}` in the lefthook `pre-commit`; section 3: it
  installs with `npm ci` on every OS, while gitleaks runs in CI.
- RFC-0008 v1.1, "Bring-up", step 4: lefthook's pre-commit hook also runs
  gitleaks once lefthook lands ([gitleaks.md](gitleaks.md)); secretlint
  stays the scan every contributor gets through `npm ci`.
- D7141-010: leak guards precede the first push.

## Facts

| Field | Value | Source |
|-------|-------|--------|
| Latest version | `secretlint` 14.1.0, 2026-11-22; preset 13.1.0, 2026-10-26 (the preset is not published from v14) | S1, S9 |
| Newest version at least 30 days old (REQ-SEC-151) | `secretlint` 13.1.0 (2026-10-26, 44 days); preset 13.1.0 (2026-10-26). 14.0.0 qualifies on 2026-12-15, 14.1.0 on 2026-12-22 | S1 |
| Licence | MIT (both packages and the repository) | S1, S2 |
| Publisher | GitHub org `secretlint` (not domain-verified); npm `repository.url` is `secretlint/secretlint`; npm SLSA provenance links each package to that repository | S1, S2 |
| Maintainers | npm: `azu` only. Org public members: `azu`, `eccentricexit`. Commits: `azu` 799, next human 19 | S1, S2 |
| Adoption | 1,513 stars; 2,091,541 weekly downloads (`secretlint`), 3,214,079 (preset), week 2026-12-01 to 12-07; no Homebrew formula | S2, S3, S12 |
| Release cadence | 14.1.0 (11-22), 14.0.1 (11-16), 14.0.0 (11-15), 13.1.0 (10-26), 13.0.7 (10-03), 13.0.6 (09-25), all 2026 | S1, S2 |
| Advisories | none: GitHub advisory database (npm, `secretlint`, preset, `@secretlint/core`) and the repository's security advisories | S4 |
| Security policy | no repository `SECURITY.md`; the org default `secretlint/.github/SECURITY.md` asks for reports by email to the maintainer | S11 |
| Install-time scripts | none in either package (only `prepublish`, `build`, `test`) | S1 |
| npm provenance | SLSA provenance v1 on `secretlint` 13.1.0, 13.0.7 and 14.1.0, and on preset 13.1.0 | S1 |
| Runtime | Node.js 22 or later (`engines`); 13.1.0 with the preset pulls 69 third-party runtime packages (14.x: 16) | S1, S9 |

## Hard blocks and yellow flags

Hard blocks: none against aitools `reference/tool-evaluation-criteria.md`.
The publisher is the project's own org, not a personal fork; the repository
was last pushed on 2026-12-09 (S2); no advisories (S4); no lookalike name.

Yellow flags, in the criteria's disclosure format:

> I'd suggest secretlint for this, but note:
>
> - Yellow flag: sole maintainer in practice (npm maintainer `azu` only;
>   799 commits against 19 for the next human contributor; the org has two
>   public members). Research 7141-5 section 4.1 listed no flag; this
>   record corrects it.
>
> Want to proceed, or should I look for alternatives?

Also disclosed, not criteria flags: the release binaries are not
code-signed (S10); 13.1.0 is the last release that needs the separate
preset package (S9).

## Install methods

| Method | Official | macOS | Windows | Linux | GitHub-hosted CI | Notes |
|--------|----------|-------|---------|-------|------------------|-------|
| npm devDependency, `npm install secretlint @secretlint/secretlint-rule-preset-recommend --save-dev` | yes, v13.1.0 README | yes | yes | yes | yes, `npm ci` | Pure JavaScript, Node 22+; no install scripts; provenance |
| npm global (`--global`) | documented, "We do not recommend it" | yes | yes | yes | n/a | Upstream says some rules may break globally |
| Single-executable binary from GitHub Releases | yes | x64, arm64 | x64 only | x64, arm64 | yes | Built with Bun; bundles the preset; not code-signed; `sha256sum.txt` per release |
| Docker image `secretlint/secretlint` | yes | needs Docker | needs Docker | needs Docker | Linux runners | Not evaluated in depth: Docker is not in the toolchain |
| `npx secretlint` without install | README quick start | yes | yes | yes | yes | Unpinned; not used |
| Homebrew | none (formula API 404) | n/a | n/a | n/a | n/a | |

Methods from the README (S5, S6), the binary README (S10) and the Homebrew
formula API (S12).

Health flags (`/tool-eval` criteria): macOS green since the Phase 2 test
passed there on 2026-12-09 with the npm method: official, provenance
verified, no workaround (S13). Windows and Linux: yellow until the test
passes on them. Windows on arm64 has no binary; the npm method covers it.

## Platforms

Added in v1.2 for RFC-0008 REQ-BLD-081 (D7141-058). D7141-059 supports
the latest macOS, on arm64 (RFC-0008, "Supported platforms"), and Windows
11 and Ubuntu 24.04 and 22.04 on x64 and arm64.

The recommended npm packages are pure JavaScript. `secretlint` 13.1.0
declares no `os` or `cpu` and needs Node.js 22 or later (`engines`; S1,
S14). In mission 7141-40's install of both packages, no package manifest
under `node_modules` declares `os`, `cpu`, `libc`, `gypfile` or an
install script, and no `.node` or `binding.gyp` file is present (S14). So
npm installs the same files on every OS and CPU where Node 22 or later
runs; whether they work there is what the Phase 2 test checks.

| OS | Delivery | x64 | arm64 | Phase 2 test |
|----|----------|-----|-------|--------------|
| macOS | npm devDependency (recommended); release binary | npm; binary | npm; binary | Passed on arm64 with the npm method (S13) |
| Windows | npm devDependency (recommended); release binary x64 only | npm; binary | npm only (no binary) | Not run |
| Linux | npm devDependency (recommended); release binary | npm; binary | npm; binary | Not run |

The binary entries repeat "Install methods" (S10).

Gaps:

- No Phase 2 run on Windows or Linux, on any CPU, or on macOS x64.
- Windows: untested how `--no-glob` treats Windows paths, and the
  `secretlint.cmd` shim of the Windows test command.
- Windows 11 and Ubuntu 22.04 and 24.04 are unknown until the test runs
  there.

## Recommended method

macOS, Windows, Linux, Claude Code web, Cursor cloud (Ubuntu VMs) and
GitHub-hosted CI: the npm devDependencies, exact-pinned in `package.json` and
the lockfile, `secretlint@13.1.0` and
`@secretlint/secretlint-rule-preset-recommend@13.1.0`. Ranked against the
evaluation principles: (1) the upstream README's documented Node.js method; (2)
npm provenance on both packages, checked by `npm audit signatures`, and no
install scripts, so npm 12 `strict-allow-scripts` (set in RFC-0008 v1.1's
`.npmrc`) needs no `allowScripts` entry (REQ-BLD-015); (3) the newest version
REQ-SEC-151 allows; (4, 5) one npm distribution on every OS; (6) installed by
`npm ci` with the rest of the project; (7) active releases. The binary loses on
provenance (unsigned, checksums only) and skips Windows on arm64.

Invocation (D7141-035: scripts are TypeScript run by Node):

- One npm script, for example `lint:secrets`, runs
  `secretlint --no-glob --no-gitignore` on the files it is given. The
  pre-commit job passes `{staged_files}`; CI passes the PR's changed files
  and scans the full tree on `main`. `--no-glob` treats paths literally
  (S6); `--no-gitignore` stops `.gitignore` from hiding a force-added file
  (whether an explicit path is skipped without it: not verified).
- 13.1.0 needs a `.secretlintrc.json` (without one it exits 2, S9); it lists
  the preset. Synthetic tokens for REQ-SEC-154 go in the `allows` option of
  the rule that matches them, nested under the preset (S7, S8). Give every
  synthetic token one marker, such as `viewseshsynthetic`, so one pattern
  allows it here and in the gitleaks allow-list.
- Output masks secret values by default (S6), in line with D7141-043.
- Upgrade path: 14.x reads the same rule ids and needs no preset package
  (S9); remove the preset in that PR.

## Phase 2 test command

Everything happens in a throwaway directory outside the repository;
nothing is installed globally. The fake token is built at run time, so no
token-shaped string is stored in this file.

macOS and Linux (zsh or bash):

```bash
mkdir -p $HOME/viewsesh-eval/secretlint
cd $HOME/viewsesh-eval/secretlint
npm init -y
npm install --save-dev --save-exact secretlint@13.1.0 @secretlint/secretlint-rule-preset-recommend@13.1.0
npm audit signatures
./node_modules/.bin/secretlint --version
node -e "require('fs').writeFileSync('.secretlintrc.json', JSON.stringify({rules:[{id:'@secretlint/secretlint-rule-preset-recommend'}]}))"
node -e "require('fs').writeFileSync('planted.txt', 'token=ghp' + '_' + 'viewseshsynthetic'.padEnd(36, '0') + '\n')"
./node_modules/.bin/secretlint --no-glob planted.txt
echo $?
node -e "require('fs').writeFileSync('.secretlintrc.json', JSON.stringify({rules:[{id:'@secretlint/secretlint-rule-preset-recommend',rules:[{id:'@secretlint/secretlint-rule-github',options:{allows:['/viewseshsynthetic/']}}]}]}))"
./node_modules/.bin/secretlint --no-glob planted.txt
echo $?
```

Windows (PowerShell 7):

```powershell
New-Item -ItemType Directory -Force -Path $HOME/viewsesh-eval/secretlint
Set-Location $HOME/viewsesh-eval/secretlint
npm init -y
npm install --save-dev --save-exact secretlint@13.1.0 @secretlint/secretlint-rule-preset-recommend@13.1.0
npm audit signatures
.\node_modules\.bin\secretlint.cmd --version
node -e "require('fs').writeFileSync('.secretlintrc.json', JSON.stringify({rules:[{id:'@secretlint/secretlint-rule-preset-recommend'}]}))"
node -e "require('fs').writeFileSync('planted.txt', 'token=ghp' + '_' + 'viewseshsynthetic'.padEnd(36, '0') + '\n')"
.\node_modules\.bin\secretlint.cmd --no-glob planted.txt
$LASTEXITCODE
node -e "require('fs').writeFileSync('.secretlintrc.json', JSON.stringify({rules:[{id:'@secretlint/secretlint-rule-preset-recommend',rules:[{id:'@secretlint/secretlint-rule-github',options:{allows:['/viewseshsynthetic/']}}]}]}))"
.\node_modules\.bin\secretlint.cmd --no-glob planted.txt
$LASTEXITCODE
```

Expected: `npm audit signatures` reports verified signatures and
attestations; `--version` prints 13.1.0; the first scan reports a GitHub
token (`GITHUB_TOKEN`) in `planted.txt`, masked, and exits 1; the second
scan, with the allow-list, exits 0. The GitHub rule does not check the
token's checksum (S8), so the fake token matches.

Result, mission 7141-40 on macOS arm64, 2026-12-09 (S13), in a new
directory under that mission's scratch in place of
`$HOME/viewsesh-eval/secretlint`, with `npm audit` added after
`npm audit signatures`:

- `npm install`: exit 0, 85 packages, "found 0 vulnerabilities". npm
  warned that the preset is deprecated: "Built into secretlint v14 and
  later. Remove this package; the rule id still works." The upgrade path
  under "Recommended method" removes it.
- `npm audit signatures`: exit 0, "85 packages have verified registry
  signatures", "26 packages have verified attestations". `npm audit`:
  exit 0, 0 vulnerabilities.
- `--version` printed `13.1.0`.
- First scan: `[GITHUB_TOKEN] found GitHub Token` at `planted.txt` line 1,
  the value masked, from `@secretlint/secretlint-rule-github` under the
  preset; exit 1.
- Second scan, with the allow-list: no finding, exit 0.
- Not run: Windows and Linux.

Removal, had the gate rejected it (D7141-063 approved it): delete
`$HOME/viewsesh-eval/secretlint` (`rm -rf` on macOS and Linux,
`Remove-Item -Recurse -Force` on Windows). Nothing else was installed.

## Alternatives

- gitleaks in pre-commit as well as CI: one scanner and one allow-list, but
  a Go binary each contributor must fetch and verify outside `npm ci`; it
  stays the CI scanner, and runs in pre-commit only beside secretlint
  (RFC-0008 v1.1; [gitleaks.md](gitleaks.md)).
- secretlint 14.1.0 now: faster, 16 third-party packages, no preset package
  (S9), but 17 days old, so REQ-SEC-151 rejects it until 2026-12-22.
- The secretlint binary: no Node needed, but unsigned and no Windows arm64
  build (S10).
- TruffleHog: AGPL-3.0 (research 7141-5 section 3).

## Sources

Accessed 2026-12-09 (UTC).

- S1: `npm view secretlint --json`,
  `npm view @secretlint/secretlint-rule-preset-recommend --json`,
  `npm view secretlint@13.1.0 --json` and
  `npm view <pkg>@<version> dist.attestations.provenance.predicateType`
  (`time`, `maintainers`, `scripts`, `engines`, `dist`)
- S2: `gh api repos/secretlint/secretlint` and its `/releases`,
  `/contributors` and `/tags`; `gh api orgs/secretlint` and
  `orgs/secretlint/public_members`
- S3: `https://api.npmjs.org/downloads/point/last-week/<pkg>` (JSON API)
- S4: `gh api "/advisories?ecosystem=npm&affects=<pkg>"`;
  `gh api repos/secretlint/secretlint/security-advisories`
- S5: <https://github.com/secretlint/secretlint> README on the default
  branch (chrome-devtools)
- S6: <https://github.com/secretlint/secretlint/blob/v13.1.0/README.md>
  (chrome-devtools)
- S7: <https://github.com/secretlint/secretlint/blob/v13.1.0/docs/configuration.md>
  (chrome-devtools)
- S8: <https://github.com/secretlint/secretlint/blob/v13.1.0/packages/@secretlint/secretlint-rule-github/README.md>
  (chrome-devtools) and its `src/index.ts` at v13.1.0 (`gh api`)
- S9: `gh api repos/secretlint/secretlint/releases/tags/v14.0.0` (release
  notes)
- S10: `publish/binary-compiler/README.md` at v13.1.0 (`gh api`)
- S11: `gh api repos/secretlint/.github/contents/SECURITY.md`; repository
  `SECURITY.md`, `.github/SECURITY.md`, `docs/SECURITY.md` absent (`gh api`)
- S12: `https://formulae.brew.sh/api/formula/secretlint.json` (HTTP 404)
- S13: mission 7141-40 Phase 2 run, `secretlint.log` lines 1-62
  (deprecation warning line 22, signatures lines 31-39, `npm audit` lines
  40-42, scans lines 50-61) and its script `t-secretlint.sh`, in the
  session scratch `.scratch/session-7141-40p2/`, not committed
- S14: mission 7141-46-followups (delegate 4305-1-plat-a), 2026-12-09:
  `npm view secretlint@13.1.0 os cpu engines`, and a standard-library
  Python probe over every `package.json` under
  `.scratch/session-7141-40p2/secretlint/node_modules/` (102 files, 86 of
  them package manifests with a name and version; none with `os`, `cpu`,
  `libc`, `gypfile` or an install script) plus a `find` for `*.node`,
  `binding.gyp` and `*.exe` files (none); the probe `probe-oscpu.py` is
  in that mission's scratch, not committed
