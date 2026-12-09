# lefthook tool evaluation

**Intent**: **Purpose**: Record the `/tool-eval` evaluation of lefthook for
running the git hooks of REQ-HRN-017 and REQ-SEC-154, approved at the
Phase 2 gate (D7141-063), so the PR that adds it can cite this record
(REQ-SEC-151). **Scope**: The npm package `lefthook` with its per-platform
binary packages, the other delivery methods upstream documents, and the
alternative of plain `core.hooksPath`. NOT integration code
(`lefthook.yml`). NOT the agent hooks of RFC-0005. **Audience**: The PR
that adds lefthook, and the commander.

v1.0 (2026-12-09), mission 7141-29-leak-tools-eval, delegate
0e27-1-npm-hooks.
v1.1 (2026-12-09), mission 7141-42-record-fixes (delegate
c324-7-leak-guards): status after the Phase 2 gate (D7141-063) and mission
7141-40's result; then (delegate c324-19-ff-guards) the Intent after
approval, the "Git hooks" row's status in agentic development v1.6,
RFC-0008 v1.1's `allowScripts` entry and pre-commit gitleaks run, and the
removal note marked as history.
v1.2 (2026-12-09), mission 7141-46-followups (delegate 4305-1-plat-a): a
"Platforms" section (RFC-0008 REQ-BLD-081), from this record's facts,
mission 7141-40's install and S14.

Status: approved by the commander on 2026-12-09 (D7141-063), at the
version this record pins. Phase 2 test: run by mission 7141-40 on macOS
arm64 on 2026-12-09, passed; not run on Windows or Linux (section "Phase 2
test command").

## Verdict

Recommend with disclosure, pinned to 2.2.1. Install `lefthook` as an
exact-pinned npm devDependency on every platform; CI does not need it. 2.2.2 is
the newest version REQ-SEC-151 allows, but its npm wrapper has no provenance:
the upstream release job's npm publish step failed, and the wrapper appeared on
npm about 20 minutes after its platform packages, without an attestation (S5,
S6). 2.2.1 has provenance on every package. Its known defects are avoided by
configuration: no `stage_fixed`, no quoted `{staged_files}`. Move to 2.2.4 or
later once it is 30 days old (2026-12-26).

## Use in viewsesh

- REQ-HRN-017: git hooks reject a transcript-shaped file outside
  `fixtures/synthetic/`, whether or not agent hooks ran
  ([RFC-0005, Hooks](../../../rfcs/0005-agent-harness.md#hooks): "git hooks
  (lefthook) run `corpus-guard` and markdownlint").
- REQ-SEC-154: the pre-commit secret scan
  ([secretlint.md](secretlint.md)), and gitleaks once lefthook lands
  (RFC-0008 v1.1, "Bring-up", step 4; [gitleaks.md](gitleaks.md)).
- [Agentic practices
  section E](../agentic-development.md#e-fast-deterministic-feedback-loops),
  "Git hooks": pre-commit, commit-msg (RFC-0007 attestation) and pre-push
  (`npm run check`), status "adopt; lefthook approved (D7141-063)" since
  agentic development v1.6 ("eval" before).
- [Research 7141-5](../../research/7141-5-oss-devops-plan.md) sections 3
  and 8.4: lefthook 2.3 over husky.

## Facts

| Field | Value | Source |
|-------|-------|--------|
| Latest version | 2.3.2, 2026-12-07 (GitHub 2.3.0 of 2026-12-04 was never on npm) | S1, S2 |
| Newest version at least 30 days old (REQ-SEC-151) | 2.2.2 (2026-10-13, 57 days), wrapper without provenance; 2.2.1 (2026-10-08, 62 days) is the newest with provenance on every package. 2.2.3 qualifies on 2026-12-25, 2.2.4 on 2026-12-26 | S1, S5 |
| Licence | MIT | S1, S2 |
| Publisher | GitHub org `evilmartians` (Evil Martians, verified org, 30 public members); npm `repository.url` is `evilmartians/lefthook` | S1, S2 |
| Maintainers | npm: `mrexox` (an `evilmartians.com` address). Commits: `mrexox` 714, next 41 | S1, S2 |
| Adoption | 9,091 stars; 11,023,608 weekly downloads (week 2026-12-01 to 12-07); Homebrew 4,061 installs in 30 days | S2, S3, S9 |
| Release cadence | 2.3.2 (12-07), 2.3.1 (12-04), 2.2.4 (11-26), 2.2.3 (11-25), 2.2.2 (10-13), 2.2.1 (10-08), 2.2.0 (10-07), all 2026 | S1 |
| Advisories | none: GitHub advisory database (npm `lefthook` and three platform packages) and the repository's security advisories. PR #1659 (in 2.2.4) fixes a quoting issue it calls a security concern; no advisory was published | S4, S7 |
| Security policy | `SECURITY.md`: 2.x supported, reports by email to `lefthook@evilmartians.com`; notes that lefthook runs arbitrary commands from its config by design | S10 |
| Install-time scripts | `postinstall: node postinstall.js`: runs `lefthook install` in `INIT_CWD`, skipped when `CI` is set unless `LEFTHOOK` is set; a failure only warns | S1, S8 |
| npm provenance | SLSA provenance v1 on wrappers 2.2.0, 2.2.1, 2.2.3, 2.2.4, 2.3.1, 2.3.2, on all ten 2.2.1 platform packages and on the 2.2.2 platform packages checked; none on wrapper 2.2.2 | S5 |
| Delivery through npm | Wrapper (about 28 KB) plus one optional binary package per platform: darwin, linux, windows, freebsd, openbsd (x64, arm64 each); android arm64 from 2.2.2 | S1 |

Defects fixed after 2.2.1, from the release notes and pull requests:

- 2.2.2, PR #1597 (issue #1587): lefthook dropped every backup stash it
  had made, so runs in parallel worktrees could drop each other's backup.
  The issue reproduces it with `stage_fixed: true` (S7).
- 2.2.4, PR #1659: escaping of file paths in quoted `{staged_files}`
  templates on Windows. The PR states that all commands run with `sh -c`
  (S7).

## Hard blocks and yellow flags

Hard blocks: none against aitools `reference/tool-evaluation-criteria.md`.
Official company org, active (pushed 2026-12-08), no advisories, MIT.

Yellow flags on the criteria's list: none. Other disclosures, in the
criteria's disclosure format:

> I'd suggest lefthook for this, but note:
>
> - Yellow flag: the newest version REQ-SEC-151 allows (2.2.2) has an npm
>   wrapper without provenance; the upstream release run's "Publish to
>   NPM" step failed (run 38374933526).
> - Yellow flag: the npm package runs a `postinstall` script, which npm 12
>   with `strict-allow-scripts=true` refuses until `allowScripts` covers
>   it.
>
> Want to proceed, or should I look for alternatives?

## Install methods

| Method | Official | macOS | Windows | Linux | GitHub-hosted CI | Notes |
|--------|----------|-------|---------|-------|------------------|-------|
| npm `npm install --save-dev lefthook` | yes, lefthook.dev | x64, arm64 | x64, arm64 | x64, arm64 | not needed | Binary from a per-platform optional package; `postinstall` installs the hooks |
| Homebrew `brew install lefthook` | yes | yes | n/a | yes | n/a | homebrew-core 2.3.2, built from the GitHub tag archive; upstream's release workflow has a `publish-homebrew` job |
| winget `winget install evilmartians.lefthook` | yes | n/a | yes | n/a | n/a | Upstream's release workflow has a `publish-winget` job |
| APT through Cloudsmith | yes | n/a | n/a | Ubuntu | n/a | Setup pipes a remote script into `sudo -E bash` |
| RPM, AUR, Alpine packages | yes | n/a | n/a | other distros | n/a | Outside the supported Linux (Ubuntu) |
| `go install github.com/evilmartians/lefthook/v2@<version>` | yes, Go 1.27+ | yes | yes | yes | n/a | Builds from source |
| gem, pipx | yes | yes | yes | yes | n/a | Ruby and Python ecosystems |
| Binary from GitHub Releases | yes, "download just the binary" | yes | yes | yes | n/a | `lefthook_checksums.txt` per release; `lefthook self-update` |

Methods from the README and lefthook.dev (S12), release assets (S2), the
release workflow's jobs (S6) and the Homebrew formula API (S9).

Health flags (`/tool-eval` criteria): macOS green since the Phase 2 test
passed there on 2026-12-09 (S13). Linux yellow until the test passes
there. Windows stays yellow on 2.2.1 for an active workaround (no quoted
`{staged_files}` templates, PR #1659) until 2.2.4 or later is adopted; the
test has not run there either.

## Platforms

Added in v1.2 for RFC-0008 REQ-BLD-081 (D7141-058). D7141-059 supports
the latest macOS, on arm64 (RFC-0008, "Supported platforms"), and Windows
11 and Ubuntu 24.04 and 22.04 on x64 and arm64.

lefthook is a Go binary. Through npm, the `lefthook` 2.2.1 wrapper lists
one optional package per OS and CPU, each pinned to 2.2.1:
`lefthook-darwin-x64`, `-darwin-arm64`, `-windows-x64`, `-windows-arm64`,
`-linux-x64` and `-linux-arm64`, plus FreeBSD and OpenBSD (S14). Each
declares its `os` and `cpu` (for example `win32` and `arm64`), so npm
installs only the host's. The wrapper's `get-exe.js` resolves
`lefthook-<os>-<arch>/bin/lefthook` from Node's `process.platform` and
`process.arch`, mapping `win32` (and `cygwin`) to `windows` and adding
`.exe` (S14). Mission 7141-40's install on macOS arm64 held exactly
`lefthook` and `lefthook-darwin-arm64` (S14).

| OS | Delivery | x64 | arm64 | Phase 2 test |
|----|----------|-----|-------|--------------|
| macOS | npm wrapper and platform package (recommended); Homebrew | `lefthook-darwin-x64` | `lefthook-darwin-arm64` | Passed on arm64 (S13) |
| Windows | npm wrapper and platform package (recommended); winget | `lefthook-windows-x64` | `lefthook-windows-arm64` | Not run |
| Linux | npm wrapper and platform package (recommended); APT through Cloudsmith | `lefthook-linux-x64` | `lefthook-linux-arm64` | Not run |

Gaps:

- No Phase 2 run on Windows or Linux, on any CPU, or on macOS x64.
- Windows: commands run through `sh -c` (S7); which `sh` that is, and
  whether hooks run without Git for Windows' shell, is unknown. On 2.2.1,
  quoted `{staged_files}` templates are avoided (PR #1659). Whether the
  binary runs on Windows 11 is unknown until tested.
- Linux: the platform packages declare no `libc`; whether the binary runs
  on Ubuntu 22.04 and 24.04 is unknown until tested.

## Recommended method

macOS, Windows, Linux, Claude Code web and Cursor cloud (Ubuntu VMs): the
npm devDependency `lefthook@2.2.1`, exact-pinned in `package.json` and the
lockfile. Ranked against the evaluation principles: (1) documented by
upstream; (2) provenance on the wrapper and on every binary package, which
2.2.2 lacks; (3) the newest version that meets (2) and REQ-SEC-151; (4, 5)
one npm distribution on every OS, so contributors need nothing beyond
`npm ci`; (6) installed with the project; (7) a company-backed project with
frequent releases. Homebrew, winget and APT install one global binary per
machine, not a version pinned per repository.

GitHub-hosted CI: none. The `postinstall` skips the hook install when `CI`
is set (S8), and CI runs the same npm scripts directly (agentic practices
section E, "Same checks everywhere").

Configuration and invocation:

- Approve the reviewed script for the pinned version only:
  `npm approve-scripts lefthook` writes `lefthook@2.2.1` to `allowScripts`
  (S11), the entry RFC-0008 v1.1 lists ("Toolchain": "`allowScripts`
  lists lefthook, approved (D7141-063)"; REQ-BLD-015). The script runs
  `lefthook install`, so `npm ci` installs the hooks. Without the entry,
  npm 12 with `strict-allow-scripts=true` fails the install (npm 12.2.3
  definitions, research 7141-5 C16); with `"lefthook": false` it skips
  the script, and the hooks then need an explicit `lefthook install` (S11,
  S12).
- `lefthook install` stops when `core.hooksPath` is set (S12). It is not
  set on the commander's Mac (`git config --get-all core.hooksPath`
  returned nothing on 2026-12-09).
- In `lefthook.yml`, jobs call npm scripts or `node <script>.ts`
  (D7141-035), never `npx`. Leave `stage_fixed` off and `{staged_files}`
  unquoted while on 2.2.1. Commands run through `sh -c` on every OS (S7).
  Which `sh` runs on Windows (presumably Git for Windows') is not
  verified.

## Phase 2 test command

Everything happens in a throwaway repository outside viewsesh; nothing is
installed globally. `--ignore-scripts` keeps the `postinstall` from running,
so the hook install is visible as its own step.

macOS and Linux (zsh or bash):

```bash
mkdir -p $HOME/viewsesh-eval/lefthook
cd $HOME/viewsesh-eval/lefthook
git init -q
npm init -y
npm install --save-dev --save-exact --ignore-scripts lefthook@2.2.1
npm audit signatures
./node_modules/.bin/lefthook version
node -e "require('fs').writeFileSync('lefthook.yml', 'pre-commit:\n  jobs:\n    - name: whitespace\n      run: git diff --cached --check\n')"
./node_modules/.bin/lefthook install
node -e "require('fs').writeFileSync('a.txt', 'trailing space \n')"
git add a.txt lefthook.yml
git -c user.name=eval -c user.email=eval@example.invalid commit -m bad
echo $?
node -e "require('fs').writeFileSync('a.txt', 'clean\n')"
git add a.txt
git -c user.name=eval -c user.email=eval@example.invalid commit -m good
echo $?
./node_modules/.bin/lefthook uninstall
```

Windows (PowerShell 7, with Git for Windows):

```powershell
New-Item -ItemType Directory -Force -Path $HOME/viewsesh-eval/lefthook
Set-Location $HOME/viewsesh-eval/lefthook
git init -q
npm init -y
npm install --save-dev --save-exact --ignore-scripts lefthook@2.2.1
npm audit signatures
.\node_modules\.bin\lefthook.cmd version
node -e "require('fs').writeFileSync('lefthook.yml', 'pre-commit:\n  jobs:\n    - name: whitespace\n      run: git diff --cached --check\n')"
.\node_modules\.bin\lefthook.cmd install
node -e "require('fs').writeFileSync('a.txt', 'trailing space \n')"
git add a.txt lefthook.yml
git -c user.name=eval -c user.email=eval@example.invalid commit -m bad
$LASTEXITCODE
node -e "require('fs').writeFileSync('a.txt', 'clean\n')"
git add a.txt
git -c user.name=eval -c user.email=eval@example.invalid commit -m good
$LASTEXITCODE
.\node_modules\.bin\lefthook.cmd uninstall
```

Expected: `npm audit signatures` reports verified signatures and
attestations; `version` prints 2.2.1; the first commit is refused (the
`whitespace` job fails on the trailing space, exit 1); the second commit
succeeds (exit 0); `uninstall` removes the hooks.

Result, mission 7141-40 on macOS arm64, 2026-12-09 (S13), in a new
directory under that mission's scratch in place of
`$HOME/viewsesh-eval/lefthook`. The run added a safety check after
`git init`: unless `git rev-parse --show-toplevel` named the throwaway
repository itself, the script stopped, so `lefthook install` could never
touch the viewsesh repository's hooks. It also added `npm audit` and
listed `.git/hooks` after `install` and after `uninstall`.

- The toplevel check named the throwaway repository.
- `npm install --ignore-scripts`: exit 0, 2 packages, "found 0
  vulnerabilities". `npm audit signatures`: exit 0, "2 packages have
  verified registry signatures", "2 packages have verified attestations".
  `npm audit`: exit 0.
- `version` printed `2.2.1`; `install` synced the `pre-commit` hook and
  wrote `.git/hooks/pre-commit`.
- Commit `bad`: the `whitespace` job reported `a.txt:1: trailing
  whitespace.` and "exit status 2"; the commit exited 1.
- Commit `good`: the job passed and the commit was made; exit 0.
- `uninstall`: exit 0; `.git/hooks/pre-commit` was gone and only the
  `.sample` files remained.
- Not run: Windows and Linux.

Removal, had the gate rejected it (D7141-063 approved it): delete
`$HOME/viewsesh-eval/lefthook` (`rm -rf` on macOS and Linux,
`Remove-Item -Recurse -Force` on Windows). Nothing else was installed.

## Alternatives

- Plain `core.hooksPath` with TypeScript hook runners: no dependency, no
  binary, no install script. Costs: each clone must run
  `git config core.hooksPath <dir>` (bootstrap); git runs hook files
  directly, so each hook needs a small shell stub that calls
  `node <hook>.ts`, a non-bootstrap shell file at odds with D7141-035's
  wording; and the project writes and tests what lefthook already does
  (staged-file lists, glob filters, parallel jobs, pre-push stdin). Issue
  #1587 shows how easily partial-staging logic goes wrong. Worth it only
  if lefthook's supply chain becomes the larger risk.
- lefthook 2.2.2: has the worktree stash fix, but its npm wrapper has no
  provenance (S5, S6).
- lefthook 2.3.2: current, with the Windows quoting fix and provenance;
  2 days old, so REQ-SEC-151 rejects it until 2027-01-06.
- husky 9 with lint-staged: husky 9.1.7 is the latest, last published
  2024-11-18 per research 7141-5 section 4.1 (yellow: no release in 12+
  months, one maintainer).

## Sources

Accessed 2026-12-09 (UTC).

- S1: `npm view lefthook --json`, `npm view lefthook@2.2.2 --json`,
  `npm view lefthook-darwin-arm64 --json` (also `linux-x64`,
  `windows-x64`); `npm view lefthook@2.3.0 version` (E404)
- S2: `gh api repos/evilmartians/lefthook` and its `/releases`, `/tags`
  and `/contributors`; `gh api orgs/evilmartians` and
  `orgs/evilmartians/public_members`
- S3: `https://api.npmjs.org/downloads/point/last-week/lefthook` (JSON API)
- S4: `gh api "/advisories?ecosystem=npm&affects=<pkg>"`;
  `gh api repos/evilmartians/lefthook/security-advisories`
- S5: `npm view <pkg>@<version> dist.attestations.provenance.predicateType`
  for wrappers 2.2.0 to 2.3.1, the ten 2.2.1 platform packages
  (`npm view lefthook@2.2.1 optionalDependencies`) and the 2.2.2 platform
  packages for darwin-arm64, linux-x64 and windows-x64
- S6:
  `gh api "repos/evilmartians/lefthook/actions/runs?event=push&branch=v2.2.2"`
  and `.../actions/runs/38374933526/jobs` (job `publish-npm`, step
  "Publish to NPM": failure); npm publish times of `lefthook@2.2.2`
  (09:47Z) and its platform packages (09:21Z to 09:27Z)
- S7: `gh api repos/evilmartians/lefthook/releases/tags/v2.2.2`,
  `.../pulls/1597`, `.../issues/1587`, `.../pulls/1659`, and
  `.../compare/v2.2.2...v2.3.2`
- S8: `packaging/registries/npm/lefthook/postinstall.js` at v2.2.2
  (`gh api`); unchanged from v2.2.1
  (`gh api repos/evilmartians/lefthook/compare/v2.2.1...v2.2.2`)
- S9: `https://formulae.brew.sh/api/formula/lefthook.json` (JSON API)
- S10: `SECURITY.md` on the default branch (`gh api`)
- S11: npm 11.16.0 documentation installed locally,
  `docs/content/commands/npm-approve-scripts.md` and
  `docs/content/using-npm/config.md` (`strict-allow-scripts`)
- S12: <https://github.com/evilmartians/lefthook> README,
  <https://lefthook.dev/install/>, <https://lefthook.dev/installation/node/>,
  `/installation/winget/`, `/installation/homebrew/`, `/installation/deb/`,
  `/usage/commands/install/`, `/usage/envs/CI/`, `/usage/envs/LEFTHOOK/`,
  `/configuration/stage_fixed/`, `/configuration/jobs/` (chrome-devtools)
- S13: mission 7141-40 Phase 2 run, `lefthook.log` lines 1-129 (toplevel
  check line 4, signatures lines 30-38, `install` lines 47-69, commits
  lines 74-104, `uninstall` lines 108-128) and its script
  `t-lefthook.sh` (the check, lines 9-14), in the session scratch
  `.scratch/session-7141-40p2/`, not committed
- S14: mission 7141-46-followups (delegate 4305-1-plat-a), 2026-12-09:
  `npm view lefthook@2.2.1 optionalDependencies` and
  `npm view lefthook-<os>-<cpu>@2.2.1 os cpu` for darwin, windows and
  linux on x64 and arm64 (`libc` too for both linux packages: none); in
  mission 7141-40's install
  (`.scratch/session-7141-40p2/lefthook/node_modules/`), the package
  list, each `package.json` (`lefthook-darwin-arm64` declares `os` and
  `cpu`; the wrapper declares neither) and `lefthook/get-exe.js`; not
  committed
