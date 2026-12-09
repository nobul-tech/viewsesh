# Tool evaluation: @electron/asar

**Intent**: **Purpose**: Record the `/tool-eval` evaluation of `@electron/asar`
for viewsesh, so the scaffolding mission knows why viewsesh does not depend on
it directly, and a pull request that adds it can cite this record
(REQ-SEC-151). **Scope**: the npm package `@electron/asar` and its two
dependencies, `glob` and `minimatch`, as a direct dependency for ASAR integrity
(REQ-SEC-014). NOT the packagers that already depend on it
([electron-forge.md](electron-forge.md),
[electron-builder.md](electron-builder.md)). NOT the fuses
([electron-fuses.md](electron-fuses.md)). NOT Electron
([electron.md](electron.md)). **Audience**: The commander, the scaffolding
mission and the dependency's PR reviewers.

v1.0 (2026-12-09), mission 7141-31-stack-eval (delegate 8097-1-electron).
v1.1 (2026-12-09), mission 7141-42-record-fixes (delegate
c324-6-electron-kin): status after the Phase 2 gate (D7141-069), and the
version mission 7141-40's Electron Forge test resolved. Then delegate
c324-18-ff-electron: REQ-SEC-151's exception (RFC-0004 v1.6) and the
repository's `min-release-age` (RFC-0008 v1.1) applied to the
dependencies; electron-builder is not adopted.
v1.2 (2026-12-09), mission 7141-46-followups (delegate 4305-3-plat-c):
section "Platforms" names macOS, Windows and Linux (REQ-BLD-081), with
each version's `engines` and what the Electron Forge test showed on macOS.

Status: D7141-069 does not name `@electron/asar`. It approves Electron
Forge (with its `tar` override), through whose packager `@electron/asar`
comes in (section "Fit with viewsesh"). No Phase 2 test was run for
`@electron/asar` itself. The verdict below stands: not recommended as a
direct dependency.

## Summary

| Field | Value |
|-------|-------|
| Packages | `@electron/asar` (dependencies `glob`, `minimatch`) |
| Role in viewsesh | None needed directly: the packager builds `app.asar` and writes its integrity hash (REQ-SEC-014). Candidate use: a packaging test that recomputes the header hash |
| Latest stable | 4.3.4, published 2026-11-24 (npm `latest`) |
| Eligible today (REQ-SEC-151) | 4.3.1, published 2026-09-26 |
| Licence | MIT (npm and repository agree); `glob` 14.0.9 and `minimatch` 11.0.12 are BlueOak-1.0.0 (other versions not checked) |
| Publisher | GitHub `electron` (Organization); npm maintainers: 1 (`electron-cfa`, the Electron organization's publishing account) |
| Adoption | 14,020,999 npm downloads in 2026-12-01..07; 2,900 GitHub stars |
| Activity | last release 2026-11-24; repository last pushed 2026-12-08; archived: no; 43 contributors |
| Advisories | none against the package; its dependency ranges resolve to `glob` and `minimatch` versions with advisories, except the fixes published 2026-12-08, which REQ-SEC-151 refuses until 2027-01-07 (see Advisories) |
| Platforms | macOS, Windows, Linux; x64 and arm64 (pure JavaScript) |
| Hard blocks | known advisories in the dependencies of both 4.3.1 and 4.3.4 as resolvable under REQ-SEC-151 today |
| Yellow flags | none |
| Verdict | not recommended as a direct dependency; it arrives through the packager |

## Evaluation

### Provenance

The repository is `electron/asar`, owned by the `electron` GitHub
organization, MIT, not archived, 43 contributors. Versions 4.3.1 and 4.3.4
were published by "GitHub Actions" with npm provenance attestations (SLSA
provenance v1) and registry signatures, and declare no install script
(registry manifests at 2026-12-09T00:59Z). The executable is `asar`.

### Versions and support

| Version | Published | `glob` range | `minimatch` range |
|---------|-----------|--------------|-------------------|
| 4.3.1 (eligible today) | 2026-09-26 | `^13.0.2` (newest 13.0.7, 2026-11-06) | `^10.0.1` (newest 10.2.6, 2026-07-27) |
| 4.3.4 (npm `latest`) | 2026-11-24 | `^14.0.2` (newest 14.0.9, 2026-12-08) | `^11.0.1` (newest 11.0.12, 2026-12-08) |

4.3.4 becomes eligible on 2026-12-24; the clean `glob` 14.0.9 and
`minimatch` 11.0.12 on 2027-01-07. The project publishes no support
window. Requires Node `>=22.12.0`.

### Advisories

The package itself: none.
`gh api /advisories?ecosystem=npm&affects=@electron/asar` and
`gh api repos/electron/asar/security-advisories` at 2026-12-09T00:55Z both
returned none.

Its dependencies, from the GitHub Advisory Database
(`gh api /advisories?ecosystem=npm&affects=<pkg>`) and the repository
advisories of `isaacs/node-glob` and `isaacs/minimatch`, at
2026-12-09T00:55Z:

| Resolves to | Advisories that hold it |
|-------------|-------------------------|
| `glob` 13.0.7 (from 4.3.1) | GHSA-c6wh-w8c3-cv3g (absolute `ignore` pattern bypassed when the root path holds braces; medium in the database, low in the repository); GHSA-qxr8-q827-836c (`ignore` patterns lack the brace-expansion limit); the repository copy of GHSA-3g3m-2fjr-6pw4 also lists it, the database copy does not |
| `minimatch` 10.2.6 (from 4.3.1) | GHSA-c859-jr93-m5j4 (`minimatch.escape()` output matches more or less than the literal input, medium); GHSA-g3hv-75wg-m249 (denial of service through globparts amplification, medium) |
| `glob` 14.0.2 to 14.0.8 (from 4.3.4) | GHSA-c2rc-mfgr-7g6v (repository only, published 2026-12-08, low; `< 14.0.9`); 14.0.6 and 14.0.7 also GHSA-hp5p-9wvv-f553; 14.0.5 and earlier also GHSA-c6wh-w8c3-cv3g and GHSA-qxr8-q827-836c |
| `minimatch` 11.0.1 to 11.0.11 (from 4.3.4) | 11.0.1 to 11.0.7: GHSA-c859-jr93-m5j4, and 11.0.1 to 11.0.6 GHSA-cf2h-pxjq-68xw (high in the database); 11.0.3 to 11.0.11: GHSA-49wm-jrhm-7jr8 (repository only, published 2026-12-08, low), plus GHSA-2mvf-44v5-7m6v, GHSA-3924-r96c-gp9w or GHSA-hqmv-qgp3-jx75 in parts of that range |
| `glob` 14.0.9, `minimatch` 11.0.12 | none in either source; both published 2026-12-08 |

They concern patterns and paths given to the library, so their risk at
build time, on viewsesh's own source tree, is low. The criteria still
count them as known advisories, and the clean versions are one day old,
so REQ-SEC-151 refuses them until 2027-01-07: its D7141-070 exception
(RFC-0004 v1.6) covers only already-approved packages. Under Forge, the
repository's `.npmrc` `min-release-age=30` holds them back until then too
(RFC-0008 v1.1; [electron-forge.md](electron-forge.md), RFI 8097-2-2).

### Platforms

Pure JavaScript (ES module), no native code, no platform-specific code
path named in its manifest: 4.3.1 and 4.3.4 declare no `os` or `cpu`
field, only `engines.node` `>=22.12.0`. No source states a gap on any OS.
Per supported platform (D7141-059):

- macOS (the latest release, arm64): mission 7141-40's Electron Forge test
  on macOS arm64 (Darwin 27.0.0) resolved `@electron/asar` 4.3.4 under
  the packager, which wrote an `ElectronAsarIntegrity` SHA-256 hash for
  `Resources/app.asar` into the app's `Info.plist` (`electron-forge.log`
  lines 63 and 212-217). No test ran `@electron/asar` alone.
- Windows (11, x64 and arm64): not tested.
- Linux (Ubuntu 24.04 and 22.04 LTS, x64 and arm64): not tested; ASAR
  integrity has no effect on Linux (RFC-0001 "Security and privacy").

### Fit with viewsesh

REQ-SEC-014 turns on ASAR integrity. Electron's ASAR integrity page:
"Electron Forge and Electron Packager do this setup automatically for you
with no additional configuration whenever asar is enabled", from
`@electron/packager` 18.3.1 and `@electron/forge` 7.4.0. Forge 8.0.1's
core depends on `@electron/packager` `^20.3.0` (latest 20.3.1), which
depends on `@electron/asar` `^4.0.1`; electron-builder 26.18.0's
`app-builder-lib` pins `@electron/asar` 3.4.1, but electron-builder is not
adopted (D7141-069). Forge brings it, so the shipped app needs no direct
dependency. Mission 7141-40's Electron Forge test resolved
`@electron/asar` 4.3.4 under `@electron/packager` 20.3.1, with `glob`
14.0.9 and `minimatch` 11.0.12, and `npm audit` found 0 vulnerabilities
(`electron-forge.log` lines 54-71); section "Advisories" gives those
versions' ages. That run set no `min-release-age`; with the repository's
30 days, npm would have resolved 4.3.1 and its dependencies on 2026-12-09
([electron-forge.md](electron-forge.md), RFI 8097-2-2).

The one direct use: RFC-0001's packaging test could recompute the header
hash. The page says "The @electron/asar package exposes a getRawHeader
method whose result can then be hashed" (in 4.3.4, `getRawHeader` returns
`headerString`, `header` and `headerSize`). RFC-0001's test plan does not
ask for that: it reads the fuses with `@electron/fuses` and checks
behaviour. A behavioural check needs no new dependency: change one byte of
a file inside the release build's `app.asar` and see the app refuse to
start (macOS and Windows; ASAR integrity does nothing on Linux, RFC-0001
"Security and privacy"). This record suggests that test for the packaging
mission; it is not tested here.

If a direct dependency is wanted later, add it no earlier than 2027-01-07,
pinned at 4.3.4 with `glob` 14.0.9 and `minimatch` 11.0.12 in the
lockfile (npm `overrides` if the ranges do not pick them).

### Install method

None proposed. If the commander wants it anyway, a development dependency,
exact version:

```sh
npm install --save-exact --save-dev @electron/asar@4.3.1
```

No install script, no platform gap; `npm audit` will then report the
`glob` and `minimatch` advisories above.

### Flags

Hard block: known security advisories in the dependency ranges, with the
fixes one day old. No yellow flags: Electron organization, 43
contributors, 2,900 stars, provenance attestations, recent releases.

### Recommendation

Not recommended as a direct dependency. The packager it comes with is the
endorsed way to build and hash `app.asar` (principle 1), so a direct
dependency adds advisories (principle 2) without a requirement that needs
it. Keep it transitive; the packaging records own the advisory gate for
it (`npm audit` and `overrides`, research 7141-4 section 6.3).

## Phase 2 test

No Phase 2 test is proposed, since no direct dependency is. To try it
anyway, in an empty directory outside the repository, save `app/main.js`
(any one line of JavaScript) and this file as `hash.mjs`:

```js
// Hash of the ASAR header, as Info.plist ElectronAsarIntegrity holds it.
import { getRawHeader } from '@electron/asar';
import { createHash } from 'node:crypto';

const { headerString } = getRawHeader(process.argv[2]);
console.log(createHash('sha256').update(headerString).digest('hex'));
```

```sh
npm init -y
npm install --save-exact --save-dev @electron/asar@4.3.1
./node_modules/.bin/asar pack app app.asar
node hash.mjs app.asar
npm audit
```

Expected result: a 64-character hex hash; `npm audit` lists the `glob`
and `minimatch` advisories above, which is the reason for the verdict.

## Sources

- <https://www.electronjs.org/docs/latest/tutorial/asar-integrity>, read
  with the chrome-devtools MCP, 2026-12-09
- `npm view @electron/asar --json` and `npm view @electron/asar time`,
  2026-12-09T00:55Z and about 01:00Z; registry manifests of 4.3.1 and 4.3.4,
  2026-12-09T00:59Z; `npm view @electron/asar@4.3.4 type exports bin`,
  2026-12-09T01:04Z and 01:08Z
- `https://api.npmjs.org/downloads/point/2026-12-01:2026-12-07/@electron/asar`,
  2026-12-09T00:55Z
- `npm view glob time`, `npm view minimatch time`, `npm view glob@14
  version`, `npm view minimatch@11 version`, 2026-12-09T00:58Z
- `gh api /advisories?ecosystem=npm&affects=<pkg>` for `@electron/asar`,
  `glob` and `minimatch`, and `gh api repos/<repo>/security-advisories`
  for `electron/asar`, `isaacs/node-glob` and `isaacs/minimatch`,
  2026-12-09T00:55Z
- `gh api repos/electron/asar/contents/src/asar.ts?ref=v4.3.4` and
  `src/disk.ts?ref=v4.3.4`, 2026-12-09T01:05Z
- `gh api repos/electron/asar`, `.../releases` and `.../contributors`,
  2026-12-09T01:00Z to 01:08Z
- `npm view @electron-forge/core@8.0.1 dependencies`,
  `npm view @electron/packager version dependencies` and
  `npm view app-builder-lib@26.18.0 dependencies`, 2026-12-09T01:04Z to
  01:07Z
- [Research 7141-4](../../research/7141-4-stack-app-stack.md), section 6.3
  (`npm audit` per packager set, 2026-12-08)
- Mission 7141-40's Phase 2 run of Electron Forge test A,
  2026-12-09T02:19Z: `.scratch/session-7141-40p2/electron-forge.log`, the
  run of `t-forge.sh`, in the session scratch (not committed); its
  platform from line 4 of the mission's report, `7141-40-phase2-report.md`
  in `.scratch/session-64a39e81-cc5b-4a6b-a030-ea2c80787141/` (not
  committed)
- `npm view @electron/asar@4.3.1 os cpu engines --json` and the same for
  4.3.4, 2026-12-09T03:35Z (section "Platforms")
