# markdownlint-cli2 tool evaluation

**Intent**: **Purpose**: Record the `/tool-eval` evaluation of
markdownlint-cli2 for the Markdown lint of REQ-HRN-013, approved at the
Phase 2 gate (D7141-063), so the PR that adds it can cite this record
(REQ-SEC-151). **Scope**: The npm package `markdownlint-cli2`, its
engine `markdownlint`, and the other install methods upstream offers.
NOT integration code (the lint configuration file, `lint:dupes`). NOT
Biome, which mission 7141-31 evaluates. **Audience**: The PR that adds
markdownlint-cli2, and the commander.

v1.0 (2026-12-09), mission 7141-29-leak-tools-eval, delegate
0e27-1-npm-hooks.
v1.1 (2026-12-09), mission 7141-42-record-fixes (delegate c324-1-lint-recs):
the Phase 2 result, the transitive `re2js` and `katex` advisories, the
`overrides.re2js` 2.8.7 fix and `npm audit` in the test; then (delegate
c324-19-ff-guards) the Intent after approval and the removal note marked
as history.
v1.2 (2026-12-09), mission 7141-46-followups (delegate 4305-2-plat-b):
section "Platforms" (RFC-0008 REQ-BLD-081), from mission 7141-40's run,
its installed tree and lockfile, and the record's sources; S12 and S13.
v1.3 (2026-12-09), mission 7141-54-followups: MD013 skips code blocks as
well as tables, as RFC-0005 v1.4 requires ("Use in viewsesh",
"Recommended method"); the Phase 2 test keeps the configuration it ran.
v1.4 (2026-12-09): independent doc review 2c6d-4: "Platforms" follows
D7141-085 (Ubuntu 26.04 and 24.04) and RFC-0008 v1.4's `ci.yml` and
`platforms.yml` (D7141-095); one list item rewrapped.

Status: approved by the commander on 2026-12-09 (D7141-063), at the
version this record pins. Phase 2 test: run by mission 7141-40 on macOS
arm64 on 2026-12-09, passed for the lint; `npm audit` found the transitive
`re2js` high and `katex` low, and the `re2js` 2.8.7 override cleared the
high; not run on Windows or Linux (section "Phase 2 test command").

## Verdict

Recommend with disclosure. Install `markdownlint-cli2` 0.24.0 as an
exact-pinned npm devDependency on every platform and in CI; it pins its
engine, `markdownlint` 0.42.0, exactly. It supports both settings RFC-0005
needs. Install it with the root `package.json` override
`"re2js": "2.8.7"`, which clears the high advisory GHSA-gg6h-894w-4m9c in
the engine's `re2js` pin; the low `katex` advisory GHSA-238p-pmpm-9mq7 is
tracked ([Transitive advisories](#transitive-advisories)). Disclosed: one
maintainer on a personal account, and no npm provenance on any version
checked.

## Use in viewsesh

- REQ-HRN-013: every Markdown file passes markdownlint with the repository
  configuration, and `npm run lint:md -- <file>` checks one file
  (RFC-0005).
- RFC-0005, Hooks: MD041 off for `**/CLAUDE.md` (its first line is the
  `@AGENTS.md` import) and MD013 skipping tables and code blocks (RFC-0005
  v1.4); git hooks (lefthook) run markdownlint on staged files, and CI on
  every pull request.
- D7141-021 and D7141-049: Markdown is standards-compliant and cosmetic
  fixes are made.
- Research 7141-5 section 3: markdownlint-cli2 0.24, because Biome's
  Markdown support was not verified.

## Facts

| Field | Value | Source |
|-------|-------|--------|
| Latest version | 0.24.2, 2026-11-20 (engine `markdownlint` 0.42.2, 2026-11-18) | S1 |
| Newest version at least 30 days old (REQ-SEC-151) | 0.24.0 (2026-10-21, 49 days), with `markdownlint` 0.42.0 (2026-10-15). 0.24.1 qualifies on 2026-12-12, 0.24.2 on 2026-12-20 | S1 |
| Licence | MIT (package and repository) | S1, S2 |
| Publisher | personal GitHub account `DavidAnson`, also the author and maintainer of the `markdownlint` engine (6,469 stars); npm `repository.url` is `DavidAnson/markdownlint-cli2` | S1, S2 |
| Maintainers | npm: `davidanson` only. Commits: `DavidAnson` 734, next human 4 | S1, S2 |
| Adoption | 1,000 stars; 3,370,148 weekly downloads (engine: 5,575,930), week 2026-12-01 to 12-07; Homebrew 2,684 installs in 30 days | S2, S3, S8 |
| Release cadence | 0.24.2 (11-20), 0.24.1 (11-12), 0.24.0 (10-21), 0.23.3 (09-20), 0.23.2 (07-27), all 2026; git tags, no GitHub Releases | S1, S2 |
| Advisories | none on the two packages: GitHub advisory database (npm `markdownlint-cli2`, `markdownlint`) and both repositories' security advisories. Transitive, found by `npm audit` in the Phase 2 run: GHSA-gg6h-894w-4m9c (high, `re2js`) and GHSA-238p-pmpm-9mq7 (low, `katex`), see [Transitive advisories](#transitive-advisories) | S4, S9, S10 |
| Security policy | none: no `SECURITY.md` in either repository | S2 |
| Install-time scripts | none (0.24.0, 0.24.2, `markdownlint` 0.42.0) | S1 |
| npm provenance | none on 0.23.3, 0.24.0, 0.24.2, nor on `markdownlint` 0.42.0 to 0.42.2; registry signature present (0.24.2 and 0.42.2 checked) | S1 |
| Dependencies | nine, every one pinned to an exact version in 0.24.0 (`markdownlint` 0.42.0, `globby` 16.2.4, `js-yaml` 5.4.3, ...); Node.js 22 or later | S1 |

## Hard blocks and yellow flags

Hard blocks: none against aitools `reference/tool-evaluation-criteria.md`.
The personal account is the canonical upstream, not a fork of an org
project; both repositories were pushed on 2026-12-08; no advisories on the
two packages. Of the transitive advisories, the `re2js` override clears the
high one, and the low one is tracked
([Transitive advisories](#transitive-advisories)).

Yellow flags, in the criteria's disclosure format:

> I'd suggest markdownlint-cli2 for this, but note:
>
> - Yellow flag: sole maintainer on a personal account, no org backing
>   (`DavidAnson`: 734 commits, next human 4; npm maintainer `davidanson`
>   only).
> - Yellow flag: no npm provenance attestation and no security policy
>   (evaluation principle 2; not on the criteria's list), so a tarball
>   cannot be traced to a CI build.
>
> Want to proceed, or should I look for alternatives?

## Transitive advisories

Neither advisory names markdownlint-cli2 or `markdownlint`, so the
advisory check above (S4) did not find them; `npm audit` in the Phase 2
run did (S9).

| Advisory | Package and path | Severity | Fixed in | Handling |
|----------|------------------|----------|----------|----------|
| GHSA-gg6h-894w-4m9c (CVE-2026-116795): quadratic-time denial of service in `re2js` lookbehind matching | `re2js` 2.8.6, pinned exactly by `markdownlint` 0.42.0 | high, CVSS 7.5 | 2.8.7 | Root `package.json` override `"re2js": "2.8.7"` |
| GHSA-238p-pmpm-9mq7 (CVE-2026-103923): KaTeX prototype pollution can bypass its trust restrictions | `katex` 0.16.47 under `micromark-extension-math` 3.1.0, under `markdownlint` 0.42.0 | low | 0.18.2, a 0.x minor jump | Tracked: accepted for now, re-checked at the next pin review |

Table sources: S9, S10. Each is the only advisory for its package in the
GitHub advisory database and in its repository's advisories (S10).

The `re2js` override:

- `re2js` 2.8.7 was published 2026-10-17T19:21Z, 52 days before
  2026-12-09, so REQ-SEC-151 allows it with no D7141-070 exception. It is
  a patch of the same major, MIT, with npm SLSA provenance and no install
  scripts (S10).
- The override names an exact version (REQ-BLD-014) and sits in the root
  `package.json`, the only place npm reads `overrides` (see
  [electron-forge.md](electron-forge.md), "Install method").
- With it, `npm ls` shows `re2js@2.8.7 overridden`, the high findings are
  gone, 4 low (`katex`) findings remain, and the lint results do not
  change (S9).
- 7141-40 also offered `markdownlint-cli2` 0.24.2 under D7141-070, whose
  `markdownlint` 0.42.2 pins `re2js` 2.9.1 (S11). The session commander
  chose the override (resolution of 7141-40's proposal 1): it is old
  enough for REQ-SEC-151 and changes one package.

The tracked `katex` finding:

- No `markdownlint` release clears it: `micromark-extension-math` 3.1.0,
  its latest version, requires `katex` `^0.16.0` (S11).
- What in viewsesh reaches it: nothing calls KaTeX. `markdownlint` 0.42.0
  imports only the `math` syntax extension of `micromark-extension-math`;
  KaTeX's `renderToString` is called only by that package's `mathHtml`
  HTML extension, which `markdownlint` does not import (S11). The lint
  writes diagnostics, not HTML, and runs as a devDependency that does not
  ship. The advisory also needs an existing prototype pollution and KaTeX
  output inserted into a page (S10).
- `npm audit` exits 1 on it, so an audit step at npm's default level fails
  while it stands (S9). The integration PR decides the audit level.

## Install methods

| Method | Official | macOS | Windows | Linux | GitHub-hosted CI | Notes |
|--------|----------|-------|---------|-------|------------------|-------|
| npm devDependency `npm install markdownlint-cli2 --save-dev` | yes, README | yes | yes | yes | yes, `npm ci` | Pure JavaScript, Node 22+; exact dependency pins; no install scripts |
| npm global `--global` | yes, README | yes | yes | yes | n/a | Not pinned per repository |
| Homebrew `brew install markdownlint-cli2` | yes, README | yes | n/a | yes | n/a | homebrew-core 0.24.2, built from the npm tarball, depends on Homebrew `node` |
| Docker `davidanson/markdownlint-cli2:v<version>` | yes, README | needs Docker | needs Docker | needs Docker | Linux runners | Docker is not in the toolchain |
| GitHub Action `DavidAnson/markdownlint-cli2-action` | yes, README | n/a | n/a | n/a | yes | v25.1.0 (2026-11-21); personal account, 195 stars (under 500); a second pin of the same tool |
| pre-commit framework hook | yes, README | yes | yes | yes | n/a | The project uses lefthook, not the pre-commit framework |

Methods from the README (S6), the action's repository (S2) and the
Homebrew formula API (S8).

Health flags (`/tool-eval` criteria): macOS is green, with 0.24.0 verified
by the Phase 2 run on macOS arm64 (S9). Windows and Linux stay yellow
until the test runs there. The sole-maintainer flag is a standing risk,
not a platform flag.

## Recommended method

macOS, Windows, Linux, Claude Code web and Cursor cloud (Ubuntu VMs) and
GitHub-hosted CI: the npm devDependency `markdownlint-cli2@0.24.0`,
exact-pinned in `package.json` and the lockfile, with the `re2js` override
above. Ranked against the evaluation principles: (1) the README's
development-dependency method; (2) no method has provenance (the Homebrew
formula is built from the same npm tarball; the Docker image's build was
not checked), so the lockfile integrity hash and the registry signature
are the controls; (3) the newest version REQ-SEC-151 allows; (4, 5) one
npm distribution on every OS; (6) installed by `npm ci`; (7) frequent
releases. The action and the Docker image would add a second version pin
that can drift from the hook's.

Configuration and invocation:

- Root `package.json`: `"overrides": { "re2js": "2.8.7" }`
  ([Transitive advisories](#transitive-advisories)).
- One configuration file at the root, `.markdownlint-cli2.jsonc`:
  `config` sets MD013 `tables: false` and `code_blocks: false`, as
  RFC-0005 v1.4 requires, and an `overrides` entry with
  `filter: ["**/CLAUDE.md"]` sets MD041 to `false` (S6, S7). `overrides`
  was added in 0.23.0 (S5).
- `npm run lint:md -- <file>` maps to `markdownlint-cli2 <file>`; the
  lefthook job passes `{staged_files}` filtered to `*.md`. Exit codes: 0
  clean, 1 errors, 2 failure (S6).

## Platforms

markdownlint-cli2 0.24.0 and its engine are JavaScript that needs Node 22
or later (`engines.node` is `>=22` in both). Nothing in its tree is tied
to an OS or a CPU: of the 89 packages mission 7141-40 installed with the
`re2js` override, none declares `os`, `cpu`, an install script or a
`gypfile`, none holds a `binding.gyp` or a compiled `.node` file, and the
lockfile, which would also list packages meant for other OSes, holds none
(S9, S12). One `npm ci` installs the same files on every platform; the
Node that RFC-0008 pins ("Toolchain") is the only part that differs by OS.

| OS (D7141-085) | Architectures | Delivery | Phase 2 test | CI (RFC-0008) |
|----------------|---------------|----------|--------------|---------------|
| macOS 27 | arm64 | npm devDependency 0.24.0 with the `re2js` override | passed: mission 7141-40, Darwin 27.0.0 on arm64, Node 26.3.1, npm 11.16.0 (S9) | planned: `lint:md` in the `check` job of `platforms.yml` on `xcode-27` (macOS 27, arm64), after each merge (D7141-095) |
| Windows 11 | x64, arm64 | the same npm package | not run | planned: the `check` job of `platforms.yml` on `windows-2025` (Windows Server 2025, x64), not Windows 11; none on arm64 |
| Linux (Ubuntu 26.04, 24.04) | x64, arm64 | the same npm package | not run | planned: the `check` job of `ci.yml` on `ubuntu-24.04` (x64), before each merge (REQ-BLD-036, D7141-095); none on arm64 |

- No workflow runs markdownlint yet: the `check` job comes with the
  scaffolding, after mission 7141-45's `ci.yml` (S13).
- Its banner says that "UNIX and Windows shells expand globs according to
  different rules", recommends quoted arguments (double quotes on Windows)
  and takes forward slash as the path separator on every OS (S9,
  `markdownlint-cli2.log` lines 111-117).
- Homebrew has one bottle for all platforms (`all`), on macOS and Linux
  only, and installs only the latest version (0.24.2 on 2026-12-09), so it
  cannot hold the pin (S8).
- Unknown: whether the lint gives the macOS results on Windows and Linux,
  until the Phase 2 commands below run there.

## Phase 2 test command

The test runs in a scratch folder under `$HOME/viewsesh-eval`, with a local
install only, and writes its test files at run time.

macOS and Linux (zsh or bash):

```bash
mkdir -p $HOME/viewsesh-eval/markdownlint-cli2
cd $HOME/viewsesh-eval/markdownlint-cli2
npm init -y
npm pkg set overrides.re2js=2.8.7
npm install --save-dev --save-exact markdownlint-cli2@0.24.0
npm ls --all re2js katex
npm audit signatures
npm audit
./node_modules/.bin/markdownlint-cli2 --help
node -e "require('fs').writeFileSync('.markdownlint-cli2.jsonc', JSON.stringify({config:{MD013:{tables:false}},overrides:[{filter:['**/CLAUDE.md'],config:{MD041:false},combine:'merge'}]}))"
node -e "require('fs').writeFileSync('bad.md', 'no heading here\n\n' + 'word '.repeat(20).trim() + '\n')"
node -e "require('fs').writeFileSync('CLAUDE.md', '@AGENTS.md\n')"
node -e "require('fs').writeFileSync('good.md', '# Title\n\n| a | b |\n| --- | --- |\n| ' + 'long cell '.repeat(9) + 'end | y |\n')"
./node_modules/.bin/markdownlint-cli2 bad.md
echo $?
./node_modules/.bin/markdownlint-cli2 CLAUDE.md good.md
echo $?
```

Windows (PowerShell 7):

```powershell
New-Item -ItemType Directory -Force -Path $HOME/viewsesh-eval/markdownlint-cli2
Set-Location $HOME/viewsesh-eval/markdownlint-cli2
npm init -y
npm pkg set overrides.re2js=2.8.7
npm install --save-dev --save-exact markdownlint-cli2@0.24.0
npm ls --all re2js katex
npm audit signatures
npm audit
.\node_modules\.bin\markdownlint-cli2.cmd --help
node -e "require('fs').writeFileSync('.markdownlint-cli2.jsonc', JSON.stringify({config:{MD013:{tables:false}},overrides:[{filter:['**/CLAUDE.md'],config:{MD041:false},combine:'merge'}]}))"
node -e "require('fs').writeFileSync('bad.md', 'no heading here\n\n' + 'word '.repeat(20).trim() + '\n')"
node -e "require('fs').writeFileSync('CLAUDE.md', '@AGENTS.md\n')"
node -e "require('fs').writeFileSync('good.md', '# Title\n\n| a | b |\n| --- | --- |\n| ' + 'long cell '.repeat(9) + 'end | y |\n')"
.\node_modules\.bin\markdownlint-cli2.cmd bad.md
$LASTEXITCODE
.\node_modules\.bin\markdownlint-cli2.cmd CLAUDE.md good.md
$LASTEXITCODE
```

Expected: `npm ls` shows `re2js@2.8.7 overridden` and `katex@0.16.47`;
`npm audit signatures` reports verified registry signatures, and no
attestations for the two markdownlint packages; `npm audit` exits 1 with
4 low findings, all on the `katex` path, and no high one; the `--help`
banner names markdownlint-cli2 v0.24.0 and markdownlint v0.42.0 (`--help`
exits 2); `bad.md` fails with MD041 on line 1 and MD013 on line 3 (exit
1); `CLAUDE.md` and `good.md` pass (exit 0): the configuration's
`overrides` entry turns MD041 off for `CLAUDE.md`, and the table row over
80 columns is skipped. The table uses the compact style, which MD060
accepts (S7).

Result, mission 7141-40, macOS arm64, Node 26.3.1, npm 11.16.0
(2026-12-09, S9):

- As first written (no override; `npm audit` added by 7141-40):
  `npm audit signatures` 89 verified, 3 attested (exit 0); `npm audit`
  5 vulnerabilities, 3 high and 2 low (exit 1); the banner as expected
  (exit 2); `bad.md` MD041 line 1 and MD013 line 3, "Expected: 80;
  Actual: 99" (exit 1); `CLAUDE.md good.md` 0 issues (exit 0).
- With the override (the commands above, less `--help`):
  `re2js@2.8.7 overridden`; 89 verified, 4 attested (exit 0); `npm audit`
  4 low (exit 1); the lint results identical (exit 1, then 0).
- Windows and Linux: not run.

Removal, had the gate rejected it (D7141-063 approved it): delete
`$HOME/viewsesh-eval/markdownlint-cli2` (`rm -rf` on macOS and Linux,
`Remove-Item -Recurse -Force` on Windows). Nothing else was installed.

## Alternatives

- markdownlint-cli 0.50.1 (`igorshubovych/markdownlint-cli`, personal
  account; npm maintainers `davidanson`, `igorshubovych`,
  `rubenvereecken`): the same engine with a range pin (`~0.42.2`), so the
  engine version can move without a lockfile change; no npm provenance
  found on 0.50.1. The two-tool comparison is in the cli2 README,
  "Compatibility".
- Prettier `--check` for Markdown: formats, but does not implement the MD
  rules REQ-HRN-013 and RFC-0005 name (research 7141-5 section 3).
- Biome: its Markdown support is unverified (research 7141-5 section 3);
  mission 7141-31 owns the Biome evaluation.
- markdownlint-cli2 0.24.2: current, but 19 days old; REQ-SEC-151 rejects
  it until 2026-12-20. Not taken under D7141-070 either: the `re2js`
  override fixes the same advisory without an exception
  ([Transitive advisories](#transitive-advisories)).

## Sources

Accessed 2026-12-09 (UTC).

- S1: `npm view markdownlint-cli2 --json`,
  `npm view markdownlint-cli2@0.24.0 --json`, `npm view markdownlint --json`,
  `npm view markdownlint@0.42.0 --json`, `npm view markdownlint@0.42.1 --json`,
  `npm view markdownlint-cli2@<v> dist.attestations.provenance.predicateType`
  for each version `<v>`,
  and `npm view markdownlint-cli <field>` for `version`, `maintainers`,
  `repository.url`, `dependencies.markdownlint` and
  `dist.attestations.provenance.predicateType`
- S2: `gh api repos/DavidAnson/markdownlint-cli2` and
  `repos/DavidAnson/markdownlint` with their `/releases`, `/tags`,
  `/contributors` and `contents/SECURITY.md` (also `.github/` and `docs/`);
  `gh api repos/DavidAnson/markdownlint-cli2-action` and its `/releases`
- S3: `https://api.npmjs.org/downloads/point/last-week/<pkg>` (JSON API)
- S4: `gh api "/advisories?ecosystem=npm&affects=<pkg>"`;
  `gh api repos/DavidAnson/<repo>/security-advisories`
- S5: `CHANGELOG.md` at v0.24.2 (`gh api`)
- S6: <https://github.com/DavidAnson/markdownlint-cli2> README
  (chrome-devtools); `README.md` at v0.24.0 (`gh api`), lines on
  `overrides`, `combine` and `noBanner`
- S7: `doc/md013.md` and `doc/md060.md` of `markdownlint` at v0.42.0
  (`gh api`)
- S8: `https://formulae.brew.sh/api/formula/markdownlint-cli2.json`
  (JSON API)
- S9: mission 7141-40 Phase 2 run: `markdownlint-cli2.log` lines 21-143
  (`npm audit` at lines 44-74) and `markdownlint-cli2-override.log`
  lines 21-99, in the session scratch `.scratch/session-7141-40p2/`, and
  the Node and npm versions in the header of its report,
  `7141-40-phase2-report.md` in
  `.scratch/session-64a39e81-cc5b-4a6b-a030-ea2c80787141/`; neither
  committed
- S10: `gh api /advisories/GHSA-gg6h-894w-4m9c`,
  `gh api /advisories/GHSA-238p-pmpm-9mq7`,
  `gh api "/advisories?ecosystem=npm&affects=re2js"`,
  `gh api repos/le0pard/re2js/security-advisories`,
  `gh api repos/KaTeX/KaTeX/security-advisories`; `npm view re2js time`
  and `npm view re2js@2.8.7` (`repository.url`, `license`, `scripts`,
  `dist.attestations.provenance.predicateType`)
- S11: `lib/micromark-parse.mjs` of `markdownlint` at v0.42.0, and
  `dev/index.js` and `dev/lib/html.js` of `micromark-extension-math` at
  3.1.0 (`gh api`); `npm view micromark-extension-math dependencies`;
  `npm view markdownlint@0.42.2 dependencies`
- S12: read by mission 4305-2-plat-b on 2026-12-09: every `package.json`
  under mission 7141-40's `markdownlint-cli2-override/node_modules`
  (`os`, `cpu`, `gypfile`, `engines` and install scripts), the
  `binding.gyp` and `.node` files there, and the `os`, `cpu` and
  `optional` fields of its `package-lock.json`, in the session scratch
  `.scratch/session-7141-40p2/`; not committed
- S13: `.github/workflows/ci.yml` on branch `chore/7141-45-repo-sync` at
  d81c47c (`git show`), not on `main` on 2026-12-09
