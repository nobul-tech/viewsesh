# npm sbom tool evaluation

**Intent**: **Purpose**: Record the `/tool-eval` evaluation of `npm sbom`
as the tool that writes the SBOM each viewsesh release publishes
(REQ-SEC-153), approved at the Phase 2 gate (D7141-063), so the PR that
adds it can cite this record (REQ-SEC-151). **Scope**: the `sbom` command
built into the npm CLI, with `@cyclonedx/cyclonedx-npm` and syft evaluated
as alternatives. NOT integration code (the release workflow). NOT the
attestation action that signs the SBOM. **Audience**: The PR that adds the
release SBOM step, and the commander.

v1.0 (2026-12-09), mission 7141-29-leak-tools-eval, delegate
0e27-3-sbom-pdfjs.
v1.1 (2026-12-09), mission 7141-42-record-fixes (delegate c324-1-lint-recs):
the test pins `electron@45.6.2`, and the Phase 2 result is recorded; then
(delegate c324-19-ff-guards) the Intent after approval, RFC-0004 v1.6's
closed SBOM question, RFC-0008 v1.1's npm pin and its SBOM asset name.
v1.2 (2026-12-09), mission 7141-46-followups (delegate 4305-3-plat-c):
section "Platforms" names macOS, Windows and Linux (REQ-BLD-081).
v1.3 (2026-12-09), mission 7141-46-followups: RFC-0008 v1.2's SBOM asset
names, in "Recommended method".

Status: approved by the commander on 2026-12-09 (D7141-063), at the
version this record pins. Phase 2 test: run by mission 7141-40 on macOS
arm64 on 2026-12-09 with npm 11.16.0, passed; not run with npm 12.2.2, on
Windows or on Linux (section "Phase 2 test command").

## Verdict

Recommend with disclosure: `npm sbom`, run in the release workflow after
`npm ci`, once per shipped workspace, in CycloneDX and SPDX. It is part of
npm, which the project already uses, so it adds no dependency (S1, S5). Its
limits, none a criteria flag: it lists npm packages, not the Chromium and
Node.js binaries inside the Electron installers, and no candidate lists
those today (S11, S16); it writes CycloneDX 1.5 only; and two runs never
produce identical bytes (random serial number and timestamp, S4).

## Use in viewsesh

- REQ-SEC-153 ([RFC-0004](../../../rfcs/0004-threat-model.md)): each
  release publishes "an SBOM for its artifacts", attested; the release dry
  run proves "the SBOM lists every npm dependency, Electron included"
  (RFC-0004 test plan).
- RFC-0004 v1.5 "Unresolved questions": which SBOM tool, evaluated among
  the research 7141-5 candidates (section 3 SBOM row, section 4.1; S19).
  D7141-063 approved `npm sbom`, RFC-0004 v1.6 closed the question, and
  its threat T13 cites this record for the binaries the SBOM leaves out.
- D7141-009: open-source and free tooling first.
- Research 7141-5 section 9.3, step 4: `npm sbom --sbom-format cyclonedx`
  (and SPDX) in the release assembly job (S19).

## Facts

| Field | Value | Source |
|-------|-------|--------|
| Latest version | npm 12.2.3, released 2026-11-18 | S1 |
| Newest version at least 30 days old (REQ-SEC-151) | 12.2.2 (2026-11-04); 12.2.3 qualifies from 2026-12-18. The `sbom` command and its CycloneDX writer are byte-identical in 12.2.2 and 12.2.3 | S1, S4 |
| npm bundled with Node.js | Node 26.14.0 (2026-11-30) bundles npm 11.21.3; only Node 27 alphas bundle npm 12 | S7 |
| Same command in npm 11 | `lib/commands/sbom.js` of 11.16.0 (the local npm) differs from 12.2.2 only in one error message | S4 |
| Licence | Artistic-2.0 (GitHub reports NOASSERTION for the repository) | S1, S2 |
| Publisher | `npm/cli`, owned by the GitHub organization `npm`; npm maintainers include the `npm-cli-ops` bot | S1, S2 |
| Maintainers | 4 npm maintainers: saquibkhan, npm-cli-ops, reggi, martinrrm | S1 |
| Adoption | 25,582,789 downloads in the week 2026-12-01 to 2026-12-07; 10,305 stars | S2, S3 |
| Release cadence | 12.1.0 (2026-09-22), 12.2.0 (09-30), 12.2.1 (10-15), 12.2.2 (11-04), 12.2.3 (11-18), with 10.x and 11.x maintenance releases alongside | S1 |
| Advisories | none affecting 12.x. The newest in force, GHSA-hj9c-8jmm-8c52, covers `>= 7.9.0, < 8.11.0`; GHSA-3966-f6p6-2qr9 (`<= 11.8.0`) was withdrawn on 2026-02-06 as a duplicate | S6 |
| Security policy | `SECURITY.md` at the repository root | S2 |
| Install-time scripts | none (no `preinstall`, `install` or `postinstall` in the manifest) | S1 |
| npm provenance | no SLSA provenance attestation on the `npm` package; registry signatures present | S1 |
| Output formats | CycloneDX 1.5 JSON (`--sbom-format cyclonedx`) and SPDX 2.3 JSON (`--sbom-format spdx`); the format flag is required | S4, S5 |
| What it lists | the installed `node_modules` tree, or only `package-lock.json` with `--package-lock-only`; dev dependencies unless `--omit dev` (the default when `NODE_ENV=production`); dev components carry the CycloneDX property `cdx:npm:package:development` | S4, S5 |
| Workspaces | `--workspace <name or path>` selects a workspace and its dependencies; `--workspaces` selects all | S4, S5 |
| Failure mode | exits with `ESBOMPROBLEMS` when a non-optional dependency is missing or invalid | S4 |

## Hard blocks and yellow flags

Hard blocks: none against `reference/tool-evaluation-criteria.md`
(aitools): official organization, active (last push 2026-12-08, S2), no
advisory on 12.x (S6), no fork, no typosquat, no permissions.

Yellow flags on the criteria's list: none. Other disclosures, in the
criteria's disclosure format:

> I'd suggest `npm sbom` for this, but note:
>
> - Yellow flag: it describes npm packages only. The installers also carry
>   Chromium, Node.js and other binaries inside Electron. Electron appears
>   as one package, `electron@<version>`, which names them only through its
>   version (S5, S9). syft does not catalog Electron apps yet either (S16).
> - Yellow flag: Electron's docs prefer installing it as a dev dependency
>   (S9), so `--omit dev` drops it; the desktop SBOM keeps dev dependencies
>   and marks them, so it also lists build tools that do not ship (S4).
> - Yellow flag: CycloneDX 1.5 only, no schema validation, and output that
>   differs on every run (S4).
> - Yellow flag: the `npm` package carries no SLSA provenance attestation
>   (S1).
>
> Want to proceed, or should I look for alternatives?

## Install methods

| Method | Official | macOS | Windows | Linux | GitHub-hosted CI | Notes |
|--------|----------|-------|---------|-------|------------------|-------|
| Bundled with Node.js | yes | yes | yes | yes | yes (`actions/setup-node`) | Node 26.14.0 brings npm 11.21.3, which already has `npm sbom` (S4, S7) |
| `npm install --global npm@12.2.2` | yes (npm docs) | yes | yes, with a PATH fix | yes (may need `sudo`) | yes | npm docs: on Windows the Node installer's PATH keeps the bundled npm first (S8) |

macOS: green. The official upgrade path delivers the latest stable npm; no
advisory applies (S6, S8). The Phase 2 run verified `npm sbom` with npm
11.16.0 on macOS arm64 (S20).

Linux: green. Same method; a system-wide Node may need `sudo` for a global
install (S8).

Windows: yellow. npm docs state the installer "will always use the version of
npm installed with node instead of the version of npm you installed using npm -g
install npm@<version>" until PATH is edited or the bundled shims are removed
(S8): an active workaround, which the health criteria mark yellow. It matters
only for a local npm 12; CI runs on Linux.

GitHub-hosted CI: green. The Linux method on the release runner:
`actions/setup-node`, then `npm install --global npm@12.2.2`.

## Platforms

`npm sbom` is a command of the npm CLI, so it runs wherever npm runs. The
pinned `npm` 12.2.2 declares no `os` or `cpu` field, only `engines.node`
`^22.22.2 || ^24.15.0 || >=26.0.0` (S21). Node.js 26.14.0, which bundles npm
11.21.3, has official binaries for macOS arm64, Windows x64 and arm64, and
Linux x64 and arm64 (S7, S21). No source read names an OS or architecture
on which `npm sbom` does not run. Per supported platform (D7141-059):

| OS | Versions and architectures | Delivery | Phase 2 test |
|----|----------------------------|----------|--------------|
| macOS | the latest release, arm64 | npm bundled with Node.js; npm 12 by `npm install --global` (S8) | passed: mission 7141-40, macOS arm64 (Darwin 27.0.0), npm 11.16.0, 2026-12-09 (S20, S21) |
| Windows | 11, x64 and arm64 | the same; a global npm 12 needs the PATH fix in "Install methods" (S8) | not run |
| Linux | Ubuntu 24.04 and 22.04 LTS, x64 and arm64 | the same; a system-wide Node may need `sudo` for a global npm 12 (S8) | not run |

## Recommended method

- **CI, release job (Linux runner)**: install the npm version the
  scaffolding pins in `packageManager` (`npm install --global npm@12.2.2`
  until 12.2.3 is 30 days old; RFC-0008 v1.1, "Toolchain", asks for an
  exact 12.2 release and cites this 12.2.2 pin), run `npm ci`, then per
  shipped workspace:

  ```sh
  npm sbom --workspace apps/desktop --sbom-format cyclonedx \
    --sbom-type application > viewsesh-desktop.cdx.json
  npm sbom --workspace apps/desktop --sbom-format spdx \
    --sbom-type application > viewsesh-desktop.spdx.json
  ```

  Keep dev dependencies in the desktop SBOM so Electron stays in it (S9);
  a published CLI package gets its own SBOM with `--omit dev`. Attach both
  files to the release and attest them with the release's other assets
  (research 7141-5 section 9.3, S19). `actions/attest-sbom` is being replaced by
  `actions/attest` (S17); the release PR evaluates the attestation action.
  RFC-0008 v1.1 names one SBOM asset, `viewsesh-<version>-sbom.json`
  ("Naming conventions"), and REQ-BLD-084 fails the release before
  publishing when an asset follows none of that section's names. The file
  names above are this evaluation's: the release PR fits them to that
  name, or RFC-0008 adds names for each format and workspace. (v1.3:
  RFC-0008 v1.2 adds them, `viewsesh-<version>-<workspace>-sbom.<format>.json`
  with `<workspace>` `desktop` or `cli` and `<format>` `cdx` or `spdx`, so
  the release step writes the files above under those names.)
- **Local (macOS, Windows, Linux)**: nothing to install; developers do not
  generate release SBOMs.
- **Ranking**: official endorsement (part of npm, the chosen package
  manager), provenance (npm organization; no new supply-chain entry), same
  distribution on every platform, automation (one command, no download in
  CI). D7141-035: the step is a single command, run from the workflow or
  from the TypeScript release script through `child_process`.

## Phase 2 test command

No install is needed: npm 11.16.0, the npm on the commander's Mac, runs the
same `sbom` code as 12.2.x (S4); other npm 11 releases were not compared.
The test builds a lockfile without running any install script
(`--package-lock-only`), then writes both SBOMs. It pins Electron at
45.6.2, the approved version (D7141-069, D7141-070).

macOS and Linux (zsh or bash):

```sh
mkdir -p ~/tmp/sbom-phase2
cd ~/tmp/sbom-phase2
npm init -y
npm install --package-lock-only --save-exact is-number@7.0.0
npm install --package-lock-only --save-dev --save-exact electron@45.6.2
npm sbom --package-lock-only --sbom-format cyclonedx --sbom-type application > sbom.cdx.json
npm sbom --package-lock-only --sbom-format spdx --sbom-type application > sbom.spdx.json
node -e "const b=require('./sbom.cdx.json');console.log(b.specVersion,b.components.length);for(const c of b.components)console.log(c.name,c.version,c.properties.map(p=>p.name).join(','))"
```

Windows (pwsh 7, which writes `>` output as UTF-8 without a BOM):

```powershell
New-Item -ItemType Directory -Force "$env:TEMP\sbom-phase2" | Out-Null
Set-Location "$env:TEMP\sbom-phase2"
npm init -y
npm install --package-lock-only --save-exact is-number@7.0.0
npm install --package-lock-only --save-dev --save-exact electron@45.6.2
npm sbom --package-lock-only --sbom-format cyclonedx --sbom-type application > sbom.cdx.json
npm sbom --package-lock-only --sbom-format spdx --sbom-type application > sbom.spdx.json
node -e "const b=require('./sbom.cdx.json');console.log(b.specVersion,b.components.length);for(const c of b.components)console.log(c.name,c.version,c.properties.map(p=>p.name).join(','))"
```

Expected: `1.5` and a component count on the first line; `is-number 7.0.0` with
no property; `electron` and its dependencies with `cdx:npm:package:development`.
`sbom.spdx.json` holds `"spdxVersion": "SPDX-2.3"`. Running the CycloneDX line
again with `--omit dev` drops Electron, which shows why the desktop SBOM keeps
dev dependencies.

Result, mission 7141-40, macOS arm64, npm 11.16.0 (2026-12-09, S20): every
step exit 0, and both lockfile installs "found 0 vulnerabilities".
CycloneDX `1.5 14`: `is-number 7.0.0` with no property, `electron 45.6.2`
and its 12 dependencies with `cdx:npm:package:development`. SPDX:
`SPDX-2.3`, 15 packages (the root included). With `--omit dev`: 1
component, `is-number`. Not run: the optional npm 12.2.2 install below,
and Windows and Linux.

Optional, npm 12 itself (all platforms): `npm install --global npm@12.2.2`,
`npm --version` prints `12.2.2`, rerun the commands above. Revert with
`npm install --global npm@11.16.0`; on Windows mind the PATH caveat (S8).

Removal: delete the test folder (`rm -rf ~/tmp/sbom-phase2`, or
`Remove-Item -Recurse -Force "$env:TEMP\sbom-phase2"`). Nothing else was
installed.

## Alternatives

- **`@cyclonedx/cyclonedx-npm` 7.0.1** (2026-11-13; Apache-2.0; GitHub
  organization CycloneDX, 154 stars, 12 contributors; 692,590 weekly
  downloads; SLSA provenance; no install-time scripts; organization-level
  `SECURITY.md`; S10, S12). Richer output: CycloneDX 1.2 to 1.7 (default
  1.7), JSON or XML, `--output-reproducible`, `--validate`, licence texts
  as evidence (S11). Not chosen: it adds a dependency for what npm already
  does; it shells out to npm to read the tree (S11); its workspace options
  are marked experimental (S11); and its `--workspace` argument had two
  high shell-injection advisories in 2026, GHSA-v75r-vx73-82pj
  (`>= 2.1.0, < 5.0.0`) and GHSA-q69g-4hcv-6jg4 (`< 6.0.0`, Windows), both
  fixed (S12). Yellow flag: fewer than 500 stars, mitigated by the
  CycloneDX organization. REQ-SEC-151 pin if chosen: 6.0.1 (2026-08-11);
  7.0.0 (2026-11-09T13:46Z) qualifies from 2026-12-09T13:46Z (S10). Choose
  it if the project needs CycloneDX 1.6 or later, reproducible bytes or
  schema validation.
- **syft 1.57.2** (2026-11-16; Apache-2.0; GitHub organization anchore,
  10,041 stars; homebrew-core, 4,428 installs in 30 days; S13, S15). Go
  binary for macOS, Windows and Linux; release assets carry a checksums
  file with a Sigstore bundle and one SBOM per asset (S13); installs by
  script, GitHub release, Homebrew, WinGet, Scoop and others, most of them
  community packages (S14); in CI through `anchore/sbom-action` v0.24.4
  (Apache-2.0, 268 stars, S18). Advisories: GHSA-jp7v-3587-2956
  (`>= 0.69.0, < 0.70.0`), GHSA-rjcw-vg7j-m9rc (`< 1.42.3`) and
  GHSA-mw2c-m758-9v5q (`< 1.52.0`, memory exhaustion), all fixed (S13).
  REQ-SEC-151 pin if chosen: v1.57.0 (2026-11-05, S13). Not chosen: it
  would add a binary download to CI, and it does not close the gap that
  would justify one: Electron app cataloging is an open issue (#4011) with
  a draft pull request (#4679) (S16). It also checks for updates on every
  start unless `SYFT_CHECK_FOR_APP_UPDATE=false` (S14). Revisit when #4011
  ships.

## Sources

Accessed 2026-12-09 (UTC).

- S1: `npm view npm --json`, `npm view npm time --json` (`npm view`)
- S2: `gh api repos/npm/cli`; `gh api repos/npm/cli/contents/SECURITY.md`
  (`gh api`)
- S3: <https://api.npmjs.org/downloads/point/last-week/npm> (curl, JSON)
- S4: npm/cli `lib/commands/sbom.js` at v11.16.0, v12.2.2 and v12.2.3, and
  `lib/utils/sbom-cyclonedx.js` at v12.2.2 and v12.2.3, fetched with
  `gh api repos/npm/cli/contents/<path>?ref=<tag>` and compared with
  `diff` (`gh api`)
- S5: <https://docs.npmjs.com/cli/v12/commands/npm-sbom>, "Version 12.2.3
  (Latest)" (read with chrome-devtools)
- S6: `gh api "/advisories?ecosystem=npm&affects=npm"`,
  `gh api /advisories/GHSA-3966-f6p6-2qr9`,
  `gh api repos/npm/cli/security-advisories` (`gh api`)
- S7: <https://nodejs.org/dist/index.json> (Python `urllib`, JSON)
- S8: <https://docs.npmjs.com/try-the-latest-stable-version-of-npm> (read
  with chrome-devtools)
- S9: <https://www.electronjs.org/docs/latest/tutorial/installation>: "The
  preferred method is to install Electron as a development dependency"
  (read with chrome-devtools)
- S10: `npm view @cyclonedx/cyclonedx-npm --json` and `time --json`
  (`npm view`); weekly downloads from
  <https://api.npmjs.org/downloads/point/last-week/@cyclonedx/cyclonedx-npm>
- S11: <https://github.com/CycloneDX/cyclonedx-node-npm/blob/main/README.md>
  (read with chrome-devtools)
- S12: `gh api repos/CycloneDX/cyclonedx-node-npm`, its `contributors` and
  `security-advisories`, `gh api repos/CycloneDX/.github/contents/SECURITY.md`,
  `gh api "/advisories?ecosystem=npm&affects=@cyclonedx/cyclonedx-npm"`
  (`gh api`)
- S13: `gh api repos/anchore/syft`, `.../releases`,
  `.../security-advisories`; `gh api /advisories/GHSA-rjcw-vg7j-m9rc` and
  `/advisories/GHSA-jp7v-3587-2956` (`gh api`)
- S14: <https://github.com/anchore/syft/blob/main/README.md>,
  <https://oss.anchore.com/docs/installation/syft/>,
  <https://oss.anchore.com/docs/reference/syft/configuration/> (read with
  chrome-devtools)
- S15: <https://formulae.brew.sh/api/formula/syft.json> (curl, JSON)
- S16: `gh api repos/anchore/syft/issues/4011` (open, "Add ability to
  catalog Electron applications"), `gh api repos/anchore/syft/pulls/4679`
  (open draft, "added electron cataloger & bin classifier") (`gh api`)
- S17: <https://github.com/actions/attest-sbom/blob/main/README.md>: "This
  action is being deprecated in favor of actions/attest" (read with
  chrome-devtools)
- S18: `gh api repos/anchore/sbom-action`, `.../releases` (`gh api`)
- S19: [research 7141-5](../../research/7141-5-oss-devops-plan.md), C16,
  section 3 SBOM row, section 4.1, section 9.3 (2026-12-08 figures,
  re-checked above)
- S20: mission 7141-40 Phase 2 run: `npm-sbom.log` lines 2-79, in the
  session scratch `.scratch/session-7141-40p2/`, not committed
- S21: for section "Platforms", 2026-12-09T03:35Z:
  `npm view npm@12.2.2 os cpu engines --json` (`npm view`); the `files`
  of v26.14.0 in <https://nodejs.org/dist/index.json> (Python `urllib`,
  JSON); the platform of the Phase 2 run from line 4 of mission 7141-40's
  report, `7141-40-phase2-report.md` in
  `.scratch/session-64a39e81-cc5b-4a6b-a030-ea2c80787141/`, not committed
