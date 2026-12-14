# Tool evaluation: Electron Forge

**Intent**: **Purpose**: Record the `/tool-eval` evaluation of Electron Forge
for viewsesh, approved at the Phase 2 gate with its `tar` override (D7141-069),
so the pull request that adds it can cite this record (REQ-SEC-151). **Scope**:
`@electron-forge/cli`, `@electron-forge/plugin-vite`,
`@electron-forge/plugin-fuses`, `@electron-forge/maker-zip`,
`@electron-forge/maker-squirrel`, `@electron-forge/maker-dmg`,
`@electron-forge/maker-deb` and `@electron-forge/maker-rpm` at 8.0.1, the
packages they pull in, and the choice between Forge and electron-builder. NOT
Electron itself or `@electron/fuses` ([electron.md](electron.md),
[electron-fuses.md](electron-fuses.md)). NOT Vite ([vite.md](vite.md)). NOT
TypeScript ([typescript.md](typescript.md)). **Audience**: The commander, the
scaffolding mission and the dependency's PR reviewers.

v1.0 (2026-12-09), mission 7141-31-stack-eval (delegate 8097-2-packaging).
v1.1 (2026-12-09), mission 7141-42-record-fixes (delegate
c324-3-forge-electron): test A sets `skipLibCheck`, serves the renderer over
`app://`, checks the renderer's text, re-signs the finished bundle, pins
Electron 45.6.2 and runs `./node_modules/.bin/electron-forge`; section
"Phase 2 result" records mission 7141-40's run. Then delegate
c324-18-ff-electron: RFI 8097-2-1's answer qualified on signing and
updates; RFIs 8097-2-2 and 8097-2-3 and the install-script policy checked
against RFC-0008 v1.1; RFC-0001 v1.7's Forge wording.
v1.2 (2026-12-14), mission 65ce-27-wave-5f-6-forge: section "D65ce-018
install" records the repository install that D65ce-018 allowed, its
resolved tree and advisory checks, and the first `npm run make` of the
app with its fuse read-back.

Status: approved by the commander on 2026-12-09 (D7141-069), with its
`tar` override, at the version this record pins. Phase 2 test: test A, as
v1.0 wrote it, run by mission 7141-40 on macOS arm64 on 2026-12-09, with
three results against expectation, whose causes diagnostic runs found and
v1.1 fixes; the v1.1 test has not run yet; test B not run; not run on
Windows or Linux (section "Phase 2 result"). Installed in the repository
on 2026-12-14 under D65ce-018 (section "D65ce-018 install").

## Summary

| Field | Value |
| --- | --- |
| Packages | `@electron-forge/cli`, `@electron-forge/plugin-vite`, `@electron-forge/plugin-fuses`, `@electron-forge/maker-zip`; installers on request: `@electron-forge/maker-dmg`, `@electron-forge/maker-squirrel`, `@electron-forge/maker-deb`, `@electron-forge/maker-rpm` (all 8.0.1) |
| Role in viewsesh | Bundles main, preload and renderer with Vite and packages the app (RFC-0001 "Versions and patches": "Vite 8 through Electron Forge 8"); flips the release fuses and writes the ASAR integrity hash (REQ-SEC-014); produces the release artifacts the packaging test runs (REQ-CLI-008, REQ-SEC-019) |
| Latest stable | 8.0.1, published 2026-09-29 (npm `latest`) |
| Eligible today (REQ-SEC-151) | 8.0.1 (71 days old) |
| Licence | MIT (npm and repository agree) |
| Publisher | GitHub `electron/forge`, owner type Organization (the Electron org); npm maintainers: 5 (`malept`, `marshallofsound`, `erickzhao`, `georgexu99`, `vertedinde`) |
| Adoption | 1,502,181 npm downloads of `@electron-forge/cli` in 2026-12-01..07; 7,182 GitHub stars |
| Activity | last release 8.0.1 on 2026-09-29; repository last pushed 2026-12-08; archived: no |
| Advisories | none for any `@electron-forge` package. Transitive: `tar` 7.5.24 (22 advisories, 21 high, fixed in 8.0.0 to 8.0.2) in every install; `glob` 7.2.3 (1 medium) with maker-squirrel, maker-deb or maker-rpm; `image-size` 0.7.5 (1 high) with maker-dmg |
| Platforms | macOS, Windows, Linux; x64 and arm64 packaging. No official AppImage or NSIS maker; maker-wix has no arm64 |
| Hard blocks | transitive advisories (above) until an npm `overrides` entry clears them in the Phase 2 test; the `tar` override cleared the `tar` advisories in mission 7141-40's test A (`npm audit` 0, section "Phase 2 result") |
| Yellow flags | maker-dmg only: `appdmg` 0.6.6, no release since 2023-02-03 (12+ months), with a native install script |
| Verdict | recommend, conditional on the Phase 2 test passing with `overrides` for `tar` (and `glob`, `image-size` for the installer makers) |

## Evaluation

### Provenance

The packages come from the `electron/forge` repository of the Electron
organisation (S3). Every `@electron-forge` 8.0.1 package queried carries an
npm SLSA provenance attestation (`dist.attestations`, predicate
`https://slsa.dev/provenance/v1`) (S1); the 8.0 release notes list "ci: set
up npm trusted publishing" (#4070) (S7). No `@electron-forge` package
declares an install script (S1).

Install scripts in the tree (S6):

- `electron-winstaller` 5.4.4 (optional dependency of maker-squirrel):
  `install: node ./script/select-7z-arch.js`.
- `appdmg` 0.6.6 (optional dependency of `electron-installer-dmg`, which
  maker-dmg uses) depends on `fs-xattr` ^0.3.0. The latest `fs-xattr`,
  0.4.0, declares `install: node-gyp rebuild`; the 0.3.x script was not
  checked.

Electron 42 and later have no install script ([electron.md](electron.md),
"Provenance"). Each install script above needs an explicit decision in
`allowScripts` under npm's install-script policy (research 7141-5 C16).
RFC-0008 v1.1 ("Toolchain") makes that policy the repository's:
`.npmrc` sets `strict-allow-scripts=true`, `allowScripts` lists lefthook
and cites this section for Electron, which needs no entry, and `npm ci`
fails on any other install script (REQ-BLD-015). The pull request that adds
maker-squirrel or maker-dmg adds the entry its script needs.

What Forge 8 is made of: `@electron-forge/core` 8.0.1 depends on
`@electron/packager` ^20.3.0, `@electron/get` ^5.1.0, `jiti` ^2.4.2 and
`listr2` ^11.1.0; `@electron-forge/core-utils` on `@electron/rebuild`
^4.2.0 (S1). `@electron/packager` 20.3.1 uses the current majors of the
Electron org's tools: `@electron/asar` ^4.0.1, `@electron/osx-sign`
^2.2.0, `@electron/notarize` ^3.1.0, `@electron/universal` ^3.0.1,
`@electron/windows-sign` ^2.0.2 (S6). The release notes say Forge 8
replaced `got`, `fs-extra`, `fast-glob`, `find-up`, `chalk`, `lodash` and
`rechoir` with Node built-ins (S7).

### Versions and support

- 8.0.1 is npm `latest` for every package; all were published 2026-09-29
  between 20:34Z and 20:37Z. The `alpha` tag is 8.0.0-alpha.10 (S1). The
  previous line ended at 7.11.2 (2026-05-20) (S1).
- No support window is published on the pages read.
- REQ-SEC-151: 8.0.1 is 71 days old, so it is eligible. Pin it exactly.
- Node: npm `engines` says `>= 22.13.0` (S1); the release notes say
  "Node.js 22.17.0 or newer is required" (S7). viewsesh develops on Node
  26 (research 7141-5 section 3), above both.
- Forge 8 is ESM-only; the CLI needs no changes; `forge.config.ts` is
  loaded with `jiti`; only `forge.config.{js,mjs,cjs,ts,mts,cts}` are read;
  main and preload bundles are emitted as `.cjs` (`"main":
  ".vite/build/main.cjs"`) (S7, S12).
- The Vite plugin: "The Vite plugin is promoted to stable.
  `@electron-forge/plugin-vite` is no longer experimental and is covered
  by semver. It now targets Vite 8" (S7). The electronforge.io Vite page
  still carries the Forge 7.5 "marked as experimental" notice, and its
  Fuses page still calls `@electron/fuses` v1.x "the latest major"; the
  8.0 release notes supersede both ("`@electron-forge/plugin-fuses`
  requires `@electron/fuses` 2.x") (S7, S12).

Transitive versions that the lockfile would resolve today (S5):
`@electron/packager` 20.3.1 (published 2026-11-27, under 30 days; 20.3.0
of 2026-08-11 also satisfies `^20.3.0`); `tar` 7.5.24 (2026-11-26);
`glob` 14.0.9 under `@electron/asar` 4 (2026-12-08). Whether REQ-SEC-151's
30-day rule covers transitive versions was RFI 8097-2-2, which RFC-0008
v1.1 answers: `.npmrc` `min-release-age=30` covers them (RFI below).

### Advisories

GitHub Advisory Database (`gh api "/advisories?ecosystem=npm&affects=<pkg>"`,
2026-12-09T00:56Z): none for `@electron-forge/cli`, `@electron-forge/core`
or `@electron-forge/plugin-vite`. Repository advisories
(`gh api repos/electron/forge/security-advisories`, same time): none (S3,
S4).

Transitive advisories, from the ranges each package declares resolved to
the newest matching version (S5), checked against the database (S4). This
is a static reading; `npm audit` needs an install and was not run
(research 7141-4 section 6.3 has the 2026-12-08 lockfile figures):

| Package and version | Reached through | Advisories affecting it | Fixed in (published) |
| --- | --- | --- | --- |
| `tar` 7.5.24 | `core-utils` > `@electron/rebuild` 4.2.1 > `node-gyp` 12.4.0 (`tar` ^7.5.4): every install | 22 published 2026-12-01..07 (21 high, 1 medium), for example GHSA-mpg7-vg3p-wc3m, GHSA-mhqm-9wj8-w7r4, GHSA-7c32-79xj-j3jp | 8.0.0 (2026-11-28); GHSA-7c32-79xj-j3jp needs 8.0.2 (2026-11-28) |
| `glob` 7.2.3 | maker-squirrel > `electron-winstaller` > `@electron/asar` 3.4.1; maker-deb and maker-rpm > `electron-installer-common` 0.10.4 | GHSA-c6wh-w8c3-cv3g (medium, `glob <= 14.0.5`) | 14.0.6 (2026-11-12) |
| `image-size` 0.7.5 | maker-dmg > `electron-installer-dmg` 5.0.1 > `appdmg` 0.6.6 | GHSA-w3rx-r6r6-pgpr (high, ICNS parser loop) | 2.0.3 (2026-09-14) |
| `glob` 14.0.9, `minimatch` 11.0.12 | `@electron/packager` > `@electron/asar` 4.3.4 | none | n/a |

The `tar` and `glob` 7 code paths are build-time only: `node-gyp`
downloads Electron headers for native rebuilds, and viewsesh has no native
module (RFC-0001 uses `node:sqlite`). The criteria list known advisories
as a hard block without a reachability exception, so the plan stays
7141-4's: npm `overrides` and an `npm audit` gate, proven by a packaging
build. Every `tar` fix is under 30 days old today; `tar` 8.0.2 turns 30
days old on 2026-12-28.

### Platforms

- Packaging: `@electron/packager` builds for macOS, Windows and Linux;
  Forge 8 guards against the architectures Electron 44 dropped (win32/ia32,
  linux/armv7l) (S7).
- Official makers (electronforge.io Makers page): AppX, deb, DMG, Flatpak,
  MSIX, pkg, RPM, Snapcraft, Squirrel.Windows, WiX MSI, ZIP (S12). There is
  no official AppImage maker (`npm view @electron-forge/maker-appimage`:
  E404) and no NSIS maker (S1).
- maker-deb accepts `ia32`, `x64`, `arm64`, `armv7l`, `mips64el`;
  maker-wix builds only `x64`, `ia64` and `x86` (S7).
- maker-dmg runs on macOS; `appdmg` needs its native `fs-xattr` build
  (S6). Whether Squirrel.Windows builds arm64 installers: unknown.
- electron-builder publishes Forge makers for targets Forge lacks:
  `electron-forge-maker-nsis`, `-nsis-web`, `-appimage` and `-snap`
  26.18.0, thin wrappers over `app-builder-lib` (S16). They bring
  electron-builder's dependency tree
  ([electron-builder.md](electron-builder.md)) and, per electron-builder,
  no publishing, auto-update or signing through the maker (S16).

### Fit with viewsesh

- RFC-0001 "Versions and patches" names "Vite 8 through Electron Forge 8";
  plugin-vite 8 targets Vite 8 and is under semver (S7). Since D7141-069
  approved Forge, RFC-0001 v1.7 adds "(with its `tar` override)".
- REQ-SEC-014: `@electron-forge/plugin-fuses` flips the RunAsNode,
  EnableNodeOptionsEnvironmentVariable, EnableNodeCliInspectArguments and
  GrantFileProtocolExtraPrivileges fuses off and ASAR integrity and
  only-load-from-ASAR on, through `@electron/fuses` 2.x (peer `^2.1.3`)
  (S1, S10, S12). Electron's ASAR integrity page: "Electron Forge and
  Electron Packager do this setup automatically for you with no additional
  configuration whenever asar is enabled" (S11).
- D7141-012 (unsigned builds): after flipping fuses, `FusesPlugin` passes
  `resetAdHocDarwinSignature: true` when there is no `osxSign` config and
  the target is darwin or mas on arm64 (source, S13), so the Electron
  binary of an unsigned Apple silicon build keeps an ad-hoc signature it
  launches with. The finished bundle still failed `codesign --verify` in
  Phase 2 ("invalid Info.plist"), so test A re-signs it after packaging
  (section "Phase 2 result"). Signing later:
  `packagerConfig.osxSign` and `osxNotarize` (Electron tutorial, S8);
  Windows signing through `@electron/windows-sign`, a dependency of
  `@electron/packager` 20 (S6).
- D7141-040 and REQ-CLI-008: the `viewsesh` launcher must ship inside the
  package. How Forge places it (for example through the packager's extra
  resources) was not read in this mission: unknown, settled by the
  packaging test.
- RFC-0001 E2E against "an unfused build of the same commit": the docs
  recommend a JavaScript or TypeScript config "since it enables conditional
  logic" (S12), so one config can drop `FusesPlugin` for the E2E flavour.
- REQ-SEC-003 and REQ-SEC-004 (only `app:`, `data:`, `blob:`; `app://`
  CSP): `electron-forge start` serves the renderer from a Vite dev server
  over http, and packaged renderers are files under
  `.vite/renderer/<name>/` with Vite `base` set to `./` (S12). The release
  build serves those files through `app://`, which the relative base
  allows; dev-server mode needs its own exception in development builds
  only. With GrantFileProtocolExtraPrivileges off (REQ-SEC-014), `loadFile`
  of the renderer from the ASAR failed in Phase 2, so `app://` is
  required, not a choice (section "Phase 2 result").
- Research 7141-5 section 9.3 release flow: `electron-forge make` builds
  without publishing (publishing is the separate `release` command, S7),
  in place of `electron-builder --publish never`. SHA256SUMS, the SBOM and
  artifact attestations are workflow steps that do not depend on the
  packager. Output paths: `out/make/<maker>/<platform>/<arch>/` (DMG moved
  there in 8.0, S7).
- TypeScript 7: Forge loads `forge.config.ts` with `jiti`, not the
  TypeScript compiler API, so TypeScript 7.0's missing API does not affect
  it (S7, S12). The Forge 8 repository itself moved to "TypeScript 7
  stable" (#4322) (S7).

### Install method

Exact-pinned devDependencies in `apps/desktop` (npm workspaces, research
7141-5 section 3):

```sh
npm install --save-dev --save-exact @electron-forge/cli@8.0.1 @electron-forge/plugin-vite@8.0.1 @electron-forge/plugin-fuses@8.0.1 @electron-forge/maker-zip@8.0.1
```

Plus `@electron/fuses` (peer of plugin-fuses; version from
[electron-fuses.md](electron-fuses.md)) and `vite` ([vite.md](vite.md)).
Installer makers are added only after RFI 8097-2-3, which RFC-0008 v1.1
keeps open (below). Root `package.json` `overrides`, once each target
meets REQ-SEC-151 and the repository's `min-release-age=30`
(RFI 8097-2-2):

```json
{
  "overrides": {
    "tar": "8.0.2",
    "glob@7": "14.0.6",
    "image-size@0.7": "2.0.3"
  }
}
```

npm reads `overrides` only from the root `package.json`, not from workspaces,
and "The key of an override can also include a version, or range of versions"
(S17), which the `glob@7` and `image-size@0.7` keys use. The `glob` and
`image-size` entries matter only with the installer makers. Each override is a
major-version jump for its callers; the Phase 2 test decides whether they still
work. Install scripts: none from Forge; `electron-winstaller` and `fs-xattr`
need `allowScripts` entries if their makers are used (REQ-BLD-015). Platform
gaps: no AppImage or NSIS without electron-builder's makers.

### Flags

```text
I'd suggest Electron Forge 8.0.1 for this, but note:
- Hard block until overridden: every install resolves tar 7.5.24 (22 advisories, fixed in tar 8.0.2, which is under 30 days old until 2026-12-28).
- maker-squirrel, maker-deb and maker-rpm add glob 7.2.3 (GHSA-c6wh-w8c3-cv3g, medium).
- maker-dmg adds appdmg 0.6.6 (no release since 2023-02-03), its native fs-xattr build, and image-size 0.7.5 (GHSA-w3rx-r6r6-pgpr, high).
- No official AppImage or NSIS maker.
Want to proceed, or should I look for alternatives?
```

Evidence: S4, S5, S6 for the first three; S1, S12 for the fourth.

### Recommendation

Recommend Forge 8.0.1, conditional on the Phase 2 test passing with the
`tar` override; electron-builder is the evaluated alternative
([electron-builder.md](electron-builder.md)). Against the ranked principles:

1. Official endorsement: Electron's packaging tutorial teaches Forge, and
   its Application Packaging page says "We recommend using Electron Forge"
   (S8, S9). Electron's fuses and ASAR integrity pages name Forge's plugin
   and packager (S10, S11).
2. Provenance and security: Electron org, npm provenance on every package,
   no advisory of its own; the base set carries one transitive problem
   (`tar`), against three for electron-builder
   ([electron-builder.md](electron-builder.md)).
3. Latest stable: 8.0.1, eligible under REQ-SEC-151.
4. Cross-platform delivery: macOS, Windows and Linux, x64 and arm64; zip
   on all three, with installers per OS through separate makers.
5. Same upstream distribution: one npm distribution on every OS.
6. Automation: `electron-forge make` in the CI matrix; the release
   workflow attaches checksums, SBOM and attestations.
7. Maintenance: 5 npm maintainers, pushed 2026-12-08, Vite plugin under
   semver since 8.0.
8. Build time: not measured.

#### RFI 8097-2-1: Electron Forge or electron-builder?

Answered by D7141-069: Forge is approved with its `tar` override, and
electron-builder is not adopted. The question as v1.0 put it:

RFC-0001 says "Vite 8 through Electron Forge 8"; research 7141-5 section 3
recommends electron-builder ("One config for dmg/zip, NSIS, AppImage and
deb; built-in notarization and Windows signing hooks"). The RFC changes
only through the session commander.

| Criterion | Electron Forge 8.0.1 | electron-builder 26.18.1 | Sources |
| --- | --- | --- | --- |
| Official endorsement (principle 1) | Electron's tutorial and "We recommend using Electron Forge"; Electron org | Not named in Electron's packaging pages; electron-userland org | S8, S9; EB S3 |
| Vite 8 | plugin-vite stable, targets Vite 8, under semver | No bundler integration; plain Vite builds wired by hand, or `electron-vite` (personal account, yellow) | S7; EB S9; 7141-4 6.4 |
| Own advisories | none | GHSA-p2f4-r6v6-j797, GHSA-7g7r-gx96-252g (high, 2026-06-16); neither affects 26.18.x | S3, S4; EB S4 |
| Transitive advisories (base set) | `tar` 7.5.24 | `tar` 7.5.24, `glob` 7.2.3, `minimatch` 10.2.6 and 9.0.9 | S5; EB S5 |
| Electron tooling majors | `@electron/asar` 4, `osx-sign` 2, `notarize` 3, `universal` 3, `@electron/fuses` 2 | `@electron/asar` 3.4.1, `osx-sign` 1.3.3, `notarize` 2.5.0, `universal` 2.0.3, `@electron/fuses` ^1.8.0 (1.8.0, 2024-03-25) | S6; EB S1 |
| Fuses (REQ-SEC-014) | plugin-fuses, any `@electron/fuses` option | `electronFuses` with the 8 named V1 options, or an `afterPack` hook | S12; EB S10 |
| Unsigned Apple silicon (D7141-012) | ad-hoc re-sign after fuses automatic when no `osxSign`; the finished bundle needs one more re-sign (Phase 2) | `resetAdHocDarwinSignature` must be set by hand; with no identity "signing is skipped" | S13, S18; EB S11, S12 |
| ASAR integrity header | automatic (Electron's page) | computed by `app-builder-lib` 26.18.1 (`computeData`); not in Electron's page | S11; EB S12 |
| Installers | zip, dmg, Squirrel, MSI, MSIX, deb, rpm, Flatpak, Snap, pkg; no AppImage or NSIS | dmg, zip, pkg, NSIS, MSI, AppX, portable, AppImage, deb, rpm, Snap, Flatpak and more | S12; EB S7 |
| Signing later | `osxSign`, `osxNotarize`, `@electron/windows-sign` | `CSC_LINK`, notarization, Azure Trusted Signing, `forceCodeSigning` | S8, S6; EB S11 |
| Release step | `electron-forge make` (never publishes) | `electron-builder --publish never` | S7; EB S8 |
| TypeScript config | `forge.config.ts` through `jiti` | `jiti` in `app-builder-lib`; TS config support not read | S12; EB S1 |
| Adoption | 1.5 M downloads a week (cli), 7,182 stars | 10.1 M a week, 14,736 stars | S2, S3; EB S2, S3 |
| Maintainers | 5 npm; 264 open issues | 3 npm; 42 open issues | S1, S3; EB S1, S3 |
| Next major | none announced in what was read | 27.0.0-alpha.17 (2026-12-06), docs default to "next (v27)" | EB S1, S9 |

"EB Sn" are the sources of [electron-builder.md](electron-builder.md).

Suggested answer: **Electron Forge 8.0.1; RFC-0001 stays as written.**
Use plugin-vite, plugin-fuses and maker-zip on macOS, Windows and Linux
(x64 and arm64) for v0.1, and decide installers in RFI 8097-2-3. Why:
Forge wins the highest-ranked principle (official endorsement), matches
the RFC's Vite 8 wording with a plugin now under semver, keeps the
Electron org's current packaging tools, handles the unsigned Apple
silicon case of D7141-012 by itself, and carries one transitive advisory
family where electron-builder carries three. electron-builder's real
advantages (NSIS, AppImage, built-in signing and update plumbing) matter
most once builds are signed and auto-update exists; D7141-012 and 7141-5
section 3 leave both for later. If a later decision needs NSIS or
AppImage, electron-builder's Forge makers add them without leaving Forge.

v1.1: two parts of that v1.0 answer no longer hold as written. Forge
handles the unsigned Apple silicon case only for the Electron binary: in
mission 7141-40's run the finished bundle still failed
`codesign --verify`, so test A now re-signs it in a `postPackage` hook
(section "Phase 2 result", item 2). And auto-update is no longer for later:
under D7141-061, RFC-0010 puts the update check in v0.1 and installs
updates automatically only on Windows, through Electron's `autoUpdater`
and Forge's Squirrel maker, if its spikes pass; it rejects
electron-updater, which needs electron-builder (RFC-0010, "Summary",
"Install routes" and "Alternatives").

#### Other open questions

- RFI 8097-2-2: does REQ-SEC-151's 30-day rule cover `overrides` targets
  and transitive versions? Every `tar` fix is under 30 days old, and so
  are the resolved `tar` 7.5.24 and `@electron/packager` 20.3.1. Suggested
  answer: the rule covers direct dependencies and every `overrides` entry;
  other transitive versions follow `.npmrc` `min-release-age` (7141-5
  section 3); the packager PR lands on or after 2026-12-28, when `tar`
  8.0.2 is 30 days old, and spikes use Forge in throwaway directories
  meanwhile.

  v1.1: RFC-0008 v1.1 answers it. Its `.npmrc` sets `min-release-age=30`,
  matching REQ-SEC-151, and that age "also governs transitive
  dependencies" ("Toolchain"); npm then installs only versions published
  more than 30 days before, and fails when none meets a range (S24).
  Mission 7141-40's run set no age (S24) and resolved `glob` 14.0.9 and
  `minimatch` 11.0.12, both published 2026-12-08, under `@electron/asar`
  4.3.4 (S18 lines 54-68). With the age set, npm would resolve older
  versions on 2026-12-09: `@electron/packager` 20.3.0 and
  `@electron/asar` 4.3.1, whose ranges give `glob` 13.0.7 and
  `minimatch` 10.2.6, both held by advisories
  ([electron-asar.md](electron-asar.md), "Advisories"; S25). By that
  table only `glob` 14.0.9 and `minimatch` 11.0.12 are held by none, and
  they turn 30 days old on 2027-01-07, after `tar` 8.0.2 (2026-12-28).
  Whether D7141-070's exception can reach a package Forge pulls in,
  rather than one approved by name, is not settled.

- RFI 8097-2-3: which installers ship in v0.1? Suggested answer: zip on
  all three OSes now; dmg, Squirrel.Windows and deb only after test B
  passes with their overrides; NSIS and AppImage (through electron-builder's
  Forge makers) only if users ask, since unsigned installers (D7141-012)
  still meet Gatekeeper and SmartScreen warnings
  ([electron-builder.md](electron-builder.md), EB S11).

  v1.1: RFC-0008 v1.1 keeps this question open with this suggested
  answer, adding whatever format RFC-0010's updater needs, and ships no
  `.rpm`, since Ubuntu is the only supported Linux (D7141-059; RFC-0008,
  "Release artifacts" and "Unresolved questions").

## Phase 2 test

Run after approval in an empty directory outside the repository. On
Windows, use Git Bash. `electron` 45.6.2 is the version
[electron.md](electron.md) pins (D7141-070); v1.0 named 45.2.3. `vite`
8.3.7 is the newest that REQ-SEC-151 allowed at 2026-12-09T01:05Z (S14).
Use the pins of [electron.md](electron.md) and [vite.md](vite.md) if they
change. Forge runs as `./node_modules/.bin/electron-forge`, never through
`npm exec` or `npx`. Test A is the recommended set on every OS; test B adds
the installer makers for RFI 8097-2-3. The test sets no `min-release-age`;
the repository's `.npmrc` does (RFC-0008 v1.1), so the scaffolding's
lockfile can resolve older versions than this test (RFI 8097-2-2).

Files to write first (with the Write tool), in `$HOME/viewsesh-eval/forge`:

`forge.config.ts`:

```ts
import { execFileSync } from 'node:child_process';
import { readdirSync } from 'node:fs';
import path from 'node:path';
import type { ForgeConfig } from '@electron-forge/shared-types';
import { FusesPlugin } from '@electron-forge/plugin-fuses';
import { FuseV1Options, FuseVersion } from '@electron/fuses';

const config: ForgeConfig = {
  packagerConfig: { asar: true },
  makers: [
    { name: '@electron-forge/maker-zip', platforms: ['darwin', 'win32', 'linux'], config: {} },
  ],
  plugins: [
    {
      name: '@electron-forge/plugin-vite',
      config: {
        build: [{ entry: 'src/main.ts', config: 'vite.main.config.mts' }],
        renderer: [{ name: 'main_window', config: 'vite.renderer.config.mts' }],
      },
    },
    new FusesPlugin({
      version: FuseVersion.V1,
      [FuseV1Options.RunAsNode]: false,
      [FuseV1Options.EnableNodeOptionsEnvironmentVariable]: false,
      [FuseV1Options.EnableNodeCliInspectArguments]: false,
      [FuseV1Options.GrantFileProtocolExtraPrivileges]: false,
      [FuseV1Options.EnableEmbeddedAsarIntegrityValidation]: true,
      [FuseV1Options.OnlyLoadAppFromAsar]: true,
    }),
  ],
  hooks: {
    // Unsigned Apple silicon builds (D7141-012): re-sign the finished bundle ad hoc,
    // with the codesign arguments of @electron/fuses' resetAdHocDarwinSignature.
    postPackage: async (_forgeConfig, { platform, arch, outputPaths }) => {
      if (platform !== 'darwin' || arch !== 'arm64') return;
      for (const dir of outputPaths) {
        for (const name of readdirSync(dir).filter((n) => n.endsWith('.app'))) {
          execFileSync('codesign', [
            '--sign', '-', '--force',
            '--preserve-metadata=entitlements,requirements,flags,runtime',
            '--deep', path.join(dir, name),
          ]);
        }
      }
    },
  },
};

export default config;
```

`vite.main.config.mts` and `vite.renderer.config.mts`, the same content:

```ts
import { defineConfig } from 'vite';

export default defineConfig({});
```

`index.html`:

```html
<!doctype html>
<html>
  <head><meta charset="utf-8"><title>phase2</title></head>
  <body><p id="out">renderer</p><script type="module" src="/src/renderer.ts"></script></body>
</html>
```

`src/renderer.ts`:

```ts
const out = document.getElementById('out');
if (out !== null) out.textContent = 'renderer ok';
```

`src/main.ts`:

```ts
import { readFile, realpath } from 'node:fs/promises';
import path from 'node:path';
import { app, BrowserWindow, protocol } from 'electron';

declare const MAIN_WINDOW_VITE_DEV_SERVER_URL: string | undefined;
declare const MAIN_WINDOW_VITE_NAME: string;

const smoke = process.env.PHASE2_SMOKE === '1';
// RFC-0001 REQ-SEC-004: the CSP goes out as a response header.
const csp = "default-src 'none'; script-src 'self'; style-src 'self'; img-src 'self' data: blob:; font-src 'self'; connect-src 'none'; object-src 'none'; frame-src 'none'; base-uri 'none'; form-action 'none'";
const types: Record<string, string> = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css' };

// Before the ready event. REQ-SEC-006: never bypassCSP.
protocol.registerSchemesAsPrivileged([
  { scheme: 'app', privileges: { standard: true, secure: true, supportFetchAPI: true } },
]);

function fail(reason: string): void {
  console.error(`phase2 FAIL ${reason}`);
  app.exit(1);
}

// REQ-SEC-006: serve only files whose real path is inside the renderer directory; 404 otherwise.
async function serve(root: string, request: Request): Promise<Response> {
  const notFound = new Response('not found', { status: 404 });
  try {
    const url = new URL(request.url);
    if (url.host !== 'viewsesh') return notFound;
    const file = await realpath(path.join(root, decodeURIComponent(url.pathname)));
    const rel = path.relative(root, file);
    if (rel === '' || rel === '..' || rel.startsWith(`..${path.sep}`) || path.isAbsolute(rel)) return notFound;
    const body = new Uint8Array(await readFile(file));
    return new Response(body, {
      headers: { 'content-type': types[path.extname(file)] ?? 'application/octet-stream', 'content-security-policy': csp },
    });
  } catch {
    return notFound;
  }
}

app.whenReady().then(async () => {
  const win = new BrowserWindow({
    show: !smoke,
    webPreferences: { contextIsolation: true, sandbox: true, nodeIntegration: false },
  });
  if (smoke) {
    setTimeout(() => fail('timeout'), 30_000);
    // did-finish-load also fires after a failed load (Phase 2), so fail on did-fail-load
    // and require the text the renderer script sets.
    win.webContents.on('did-fail-load', (_event, code, description, url, isMainFrame) => {
      if (isMainFrame) fail(`did-fail-load ${code} ${description} ${url}`);
    });
    win.webContents.once('did-finish-load', async () => {
      const text: unknown = await win.webContents.executeJavaScript("document.getElementById('out')?.textContent");
      if (text !== 'renderer ok') return fail(`renderer text ${JSON.stringify(text)}`);
      console.log(`phase2 ok electron ${process.versions.electron}`);
      app.quit();
    });
  }
  if (MAIN_WINDOW_VITE_DEV_SERVER_URL) {
    await win.loadURL(MAIN_WINDOW_VITE_DEV_SERVER_URL);
  } else {
    // GrantFileProtocolExtraPrivileges is off (REQ-SEC-014): loadFile from the ASAR fails.
    const root = await realpath(path.join(app.getAppPath(), `.vite/renderer/${MAIN_WINDOW_VITE_NAME}`));
    protocol.handle('app', (request) => serve(root, request));
    // A failed load also rejects; did-fail-load reports it.
    await win.loadURL('app://viewsesh/index.html').catch(() => undefined);
  }
});
```

`tsconfig.json`:

```json
{
  "compilerOptions": {
    "strict": true,
    "module": "esnext",
    "moduleResolution": "bundler",
    "types": ["node"],
    "skipLibCheck": true,
    "noEmit": true
  },
  "include": ["src", "forge.config.ts", "vite.main.config.mts", "vite.renderer.config.mts"]
}
```

Test A, macOS arm64 (one command per line):

```sh
mkdir -p $HOME/viewsesh-eval/forge
cd $HOME/viewsesh-eval/forge
npm init -y
npm pkg set name=phase2forge type=module main=.vite/build/main.cjs
npm pkg set overrides.tar=8.0.2
npm install --save-dev --save-exact --ignore-scripts electron@45.6.2 vite@8.3.7 typescript@7.0.2 @electron/fuses@2.1.3 @electron-forge/cli@8.0.1 @electron-forge/plugin-vite@8.0.1 @electron-forge/plugin-fuses@8.0.1 @electron-forge/maker-zip@8.0.1
npm audit signatures
npm ls tar glob minimatch
npm audit
node node_modules/electron/install.js
./node_modules/.bin/tsc --version
./node_modules/.bin/tsc -p tsconfig.json
./node_modules/.bin/electron-forge package
./node_modules/.bin/electron-forge make
./node_modules/.bin/electron-fuses read --app out/phase2forge-darwin-arm64/phase2forge.app
codesign --verify --deep --verbose=2 out/phase2forge-darwin-arm64/phase2forge.app
plutil -p out/phase2forge-darwin-arm64/phase2forge.app/Contents/Info.plist
PHASE2_SMOKE=1 out/phase2forge-darwin-arm64/phase2forge.app/Contents/MacOS/phase2forge
echo "exit $?"
ls out/make/zip/darwin/arm64
```

On Linux and Windows, run the same lines up to `make`, then
`electron-fuses read --app` on the packaged binary
(`out/phase2forge-linux-x64/phase2forge`; Windows:
`out/phase2forge-win32-x64/phase2forge.exe`), and run that binary with
`PHASE2_SMOKE=1` set.

Test B (installers, each on its own OS): add the maker and its line to
`makers`, then run `make` again.

```sh
npm install --save-dev --save-exact --ignore-scripts @electron-forge/maker-dmg@8.0.1 @electron-forge/maker-deb@8.0.1 @electron-forge/maker-squirrel@8.0.1
npm pkg set "overrides.glob@7=14.0.6" "overrides.image-size@0.7=2.0.3"
npm audit
./node_modules/.bin/electron-forge make
```

Expected result: `npm audit signatures` verifies every package; `npm ls` shows
`tar` 8.0.2 and no `glob` 7; `npm audit` reports no packager finding (test A,
and test B after its overrides; an Electron finding belongs to
[electron.md](electron.md)); `tsc --version` prints `Version 7.0.2` and
`tsc` exits 0 (`skipLibCheck` leaves out two errors inside dependencies'
declaration files, section "Phase 2 result"); `electron-fuses read` shows
RunAsNode, EnableNodeOptionsEnvironmentVariable,
EnableNodeCliInspectArguments and GrantFileProtocolExtraPrivileges disabled
and EnableEmbeddedAsarIntegrityValidation and OnlyLoadAppFromAsar enabled;
`codesign --verify --deep` reports the bundle "valid on disk" (the
`postPackage` re-sign); `Info.plist` holds an `ElectronAsarIntegrity` entry;
the smoke run prints `phase2 ok electron 45.6.2` and `exit 0`, which shows
the renderer loaded from the ASAR over `app://` with the release fuses and
set its text; a failed load, a missing text or 30 s without either prints
`phase2 FAIL <reason>` and `exit 1`; a zip exists in
`out/make/zip/darwin/arm64`. In test B, a maker that fails with an override
in place is recorded as a finding for RFI 8097-2-3 (for example maker-dmg
if `fs-xattr` was not built under `--ignore-scripts`).

If rejected: delete `$HOME/viewsesh-eval/forge`; nothing else was
installed (Electron's download cache aside).

## Phase 2 result

Mission 7141-40 ran test A as v1.0 wrote it on 2026-12-09, on macOS arm64
(Darwin 27.0.0, Node 26.3.1, npm 11.16.0; S23), with `electron@45.6.2`
(D7141-070) and `./node_modules/.bin/electron-forge` in place of
`npm exec --` (S18). Two diagnostic runs followed, mostly on copies of the
packaged app (S19, S20). Test B, Windows and Linux: not run.

### As expected

- Install, `npm audit signatures` ("148 packages have verified registry
  signatures", "50 packages have verified attestations") and `npm audit`
  ("found 0 vulnerabilities"), all rc=0; `npm ls`: `tar@8.0.2 overridden`,
  `glob` 14.0.9 and `minimatch` 11.0.12, no `glob` 7 (S18 lines 36-71).
- `tsc --version`: `Version 7.0.2` (S18 lines 74-76).
- `package` and `make` rc=0; the zip
  `phase2forge-darwin-arm64-1.0.0.zip`, 119,068,148 bytes (S18 lines
  82-174, 249-254).
- `electron-fuses read`: the four fuses Disabled and the two Enabled that
  REQ-SEC-014 names; `Info.plist` holds `ElectronAsarIntegrity` for
  `Resources/app.asar`, algorithm SHA256 (S18 lines 175-239).

### Against expectation, each fixed in v1.1

1. `tsc -p tsconfig.json` rc=1 with two errors, both inside dependencies'
   declaration files: TS7016 in `@electron/osx-sign/dist/util.d.ts` (no
   types for `debug`) and TS2305 in `listr2/dist/index.d.mts` (`node:util`
   has no `InspectColor` in the `@types/node` 24.19.4 that Electron
   brings) (S18 lines 77-81; the `@types/node` version from the run's
   `node_modules`, S21). With `--skipLibCheck`: rc=0 (S19 lines 36-37).
   v1.1 sets `skipLibCheck: true`. The alternative 7141-40 named,
   `@types/debug` and a newer `@types/node`, was not tried.
2. `codesign --verify` and `codesign --verify --deep` on the packaged app:
   "invalid Info.plist (plist or signature have been modified)", rc=1 (S18
   lines 188-195); the app still launched (item 3). FusesPlugin resets
   the ad-hoc signature in its `packageAfterCopy` hook, before packaging
   ends (S13, S21), and the finished bundle failed anyway. On a copy of
   the finished app, `flipFuses` with `resetAdHocDarwinSignature`, which
   re-signs the bundle ad hoc with `codesign` (the arguments are in the
   `postPackage` hook above; S21), left it "valid on disk" and "satisfies
   its Designated Requirement" (S20 lines 3-44). v1.1 re-signs the
   finished bundle in a `postPackage` hook with the same arguments.
   `osxSign`, the other option 7141-40 named, was not tried.
3. The smoke run printed `phase2 ok electron 45.6.2` and exited 0, but the
   renderer never loaded: "Failed to load URL:
   file:///.../app.asar/.vite/renderer/main_window/index.html with error:
   ERR_FILE_NOT_FOUND", then an unhandled rejection of `loadFile` (S18
   lines 240-248). The load failure is logged before `phase2 ok`:
   `did-finish-load` fired after the failed load, so v1.0's check passed
   falsely. v1.1's check fails on `did-fail-load` and requires the text
   `renderer ok`.

Diagnosis of item 3:

- The `electron-fuses write` CLI turned GrantFileProtocolExtraPrivileges
  back on with no signature reset: the copy was killed at launch
  ("Killed: 9", rc=137) (S19 lines 1-25).
- `flipFuses` with `resetAdHocDarwinSignature` turned the same fuse on:
  the smoke run printed `phase2 ok electron 45.6.2` with no load error
  (S20 lines 5-47). The untouched release-fused app failed as before (S19
  lines 26-35).

So the file is in the ASAR, and with GrantFileProtocolExtraPrivileges off,
as REQ-SEC-014 requires, `loadFile` cannot load it. The release fuse set
stands; v1.1's `main.ts` serves the renderer over `app://viewsesh`, as
RFC-0001 designs it (REQ-SEC-004, REQ-SEC-006).

### Not yet run

The v1.1 `forge.config.ts` hook, `main.ts` and `tsconfig.json` have not
run. They rest on the evidence above and on these sources: Electron 45's
`protocol.handle` and `registerSchemesAsPrivileged`, with the privileges
of its example (S21, S22); Electron 45.6.2's ASAR support for
`fs.readFile` and `fs.promises.realpath` (S21, S22); and Forge's
`postPackage` hook signature (S21). The first v1.1 run settles them: a
renderer that does not load prints `phase2 FAIL`.

## D65ce-018 install

D65ce-018 (the commander, 2026-12-13: "make an exception approving the
dependencies of the forge version we have pinned so we can ship the app
whenever we want, not wait until next year") approves every package of the
tree that Forge 8.0.1 resolves at install, at the exact versions the
lockfile pins. Mission 65ce-27-wave-5f-6-forge installed it on 2026-12-14
(UTC) on macOS arm64 (Node 26.15.0, npm 12.2.2), into `apps/desktop`'s
devDependencies, with the `tar` override of "Install method":

```sh
npm install -w @viewsesh/desktop --save-dev --save-exact --ignore-scripts @electron-forge/cli@8.0.1 @electron-forge/plugin-vite@8.0.1 @electron-forge/plugin-fuses@8.0.1 @electron-forge/maker-zip@8.0.1 @electron/fuses@2.1.3
npm install --ignore-scripts --min-release-age-exclude=tar --min-release-age-exclude=cross-spawn --min-release-age-exclude=minimatch
```

The repository's `min-release-age=30` stayed on (S26). Under it alone, npm
resolved `cross-spawn` 7.0.6 (GHSA-ghv9-86vm-4v8m, critical;
GHSA-m6qr-m48x-3xhh and GHSA-w3gc-668g-rf8f, high) and `minimatch` 11.0.8
(GHSA-3924-r96c-gp9w, low, which holds 11.0.6 to 11.0.9), and could not
resolve the `tar` override at all, so the age was lifted for those three
names only. With the age lifted for the whole install instead, 14
versions would have been under 30 days old; with the three exclusions,
three are:

| Package | Version | Published (UTC) | Age on 2026-12-14 |
| --- | --- | --- | --- |
| `tar` | 8.0.2 | 2026-11-28T06:01Z | 15 days |
| `cross-spawn` | 7.1.2 | 2026-11-29T03:57Z | 14 days |
| `minimatch` | 11.0.13 | 2026-12-12T22:12Z | 1 day |

`minimatch` 11.0.13 is the newest release, which `--min-release-age-exclude`
takes; 11.0.10 (2026-11-30) is the oldest one no advisory holds (S26).

The install added 113 lockfile entries (103 names, 112 name-version pairs),
besides `playwright` 1.65.0 and `playwright-core`, which the same pull
request adds for mission 65ce-24. `.github/tool-pins.json` holds a
version-scoped `approvedPackages` entry for 97 of the names, citing this
record and D65ce-018 (RFC-0008 REQ-BLD-191); the other six
(`@electron-forge/cli`, `maker-zip`, `plugin-fuses`, `plugin-vite`,
`@electron/fuses` and `tar`) were already approved by name.
`ci:dependency-gate` accepts the listed versions and no other version of
those 97 packages younger than 30 days (REQ-BLD-190, 194); it passed
against `origin/main` ("OK (npm: 115, pins: 0)").

Checks of the resolved tree (S26):

- GitHub Advisory Database, each new entry by name and exact version
  (`gh api "/advisories?ecosystem=npm&affects=<name>@<version>"`,
  2026-12-14T00:06Z): no advisory for any of the 112 name-version pairs.
- `npm audit`: only the four low findings the base already had (`katex`
  through `markdownlint-cli2`).
- `npm audit signatures`, before `playwright` was added: "248 packages
  have verified registry signatures", "63 packages have verified
  attestations" (250 and 65 with `playwright` and `playwright-core`).
- Install scripts: none ran (`--ignore-scripts`); `allowScripts` is
  unchanged, since the Forge base set declares none ("Provenance").

### First make

`npm run make` (the root script runs `electron-forge make` in
`apps/desktop`) built `apps/desktop/out/make/zip/darwin/arm64/viewsesh-darwin-arm64-0.0.0.zip`
(119,181,895 bytes, SHA-256
`4b8b4ddfd21900e7516a7c1da1f5a549c40bdc4189853dde515aed71eb840ec7`) with
no signing configuration (S27):

- `electron-fuses read`, on the packaged app and on the app inside the zip:
  RunAsNode, EnableCookieEncryption, EnableNodeOptionsEnvironmentVariable,
  EnableNodeCliInspectArguments, LoadBrowserProcessSpecificV8Snapshot and
  GrantFileProtocolExtraPrivileges Disabled;
  EnableEmbeddedAsarIntegrityValidation, OnlyLoadAppFromAsar and
  WasmTrapHandlers Enabled, as RFC-0008 ("Design", "Builds") sets them.
- `Info.plist`: `CFBundleIdentifier` `tech.nobul.viewsesh`, `CFBundleName`
  and `CFBundleExecutable` `viewsesh`, and an `ElectronAsarIntegrity` entry
  for `Resources/app.asar` (SHA256).
- `app.asar` holds `/.vite/build/`, `/.vite/renderer/` and `package.json`
  only; no `.ts`, `.DS_Store` or `._*` file is in the app or the zip.
- `codesign --verify --deep`: "invalid Info.plist (plist or signature have
  been modified)", as in Phase 2 item 2. The `postPackage` re-sign of test
  A is not in the repository configuration yet; issue #168 tracks it,
  target v0.1.

## Sources

Accessed 2026-12-09 (UTC). Registry and API queries are read-only; the
scripts are in the mission scratch directory, not committed.

- S1: `npm view @electron-forge/<pkg> <fields> --json`, fields `version`,
  `dist-tags`, `dependencies`, `peerDependencies`, `optionalDependencies`,
  `scripts`, `dist.attestations`, `engines`, for `cli`, `core`,
  `core-utils`, `shared-types`, `plugin-vite`, `plugin-fuses`,
  `plugin-base`, `maker-base`, `maker-zip`, `maker-squirrel`, `maker-dmg`,
  `maker-deb`, `maker-rpm`, `maker-wix`, `maker-flatpak`, `maker-snap`,
  `maker-pkg`, `maker-appx`, `maker-msix`, `maker-appimage` (E404),
  `template-vite-typescript`, `publisher-github`;
  `npm view @electron-forge/cli time --json`; 00:55:54Z to 00:56:21Z.
  Maintainers: probe of 7141-31, 00:47:39Z.
- S2: `https://api.npmjs.org/downloads/point/last-week/<pkg>` for `cli`,
  `core`, `plugin-vite`, `plugin-fuses` and the makers, 00:58Z.
- S3: `gh api repos/electron/forge`, `.../releases?per_page=5`,
  `.../security-advisories?per_page=100`, 00:56Z.
- S4: `gh api "/advisories?ecosystem=npm&affects=<pkg>&per_page=100"` for
  `@electron-forge/cli`, `@electron-forge/core`,
  `@electron-forge/plugin-vite`, `tar`, `glob`, `image-size`, `minimatch`,
  00:56Z.
- S5: `npm view <pkg>@<range> version --json` for the ranges in the table,
  01:01:31Z; `npm view <pkg> time --json` for the fixed versions,
  01:01:59Z.
- S6: `npm view <pkg> <fields> --json`, fields `version`, `dependencies`,
  `optionalDependencies`, `scripts`, `engines`, for `@electron/packager`,
  `@electron/rebuild`, `@electron/osx-sign`, `@electron/universal`,
  `@electron/windows-sign`, `@electron/get`, `electron-winstaller`,
  `electron-installer-debian`, `electron-installer-redhat`,
  `electron-installer-dmg`, `electron-installer-common`, `appdmg` (and
  its `time`), `fs-xattr`, `node-gyp@12`, `cross-zip`; 00:56Z and 00:58Z.
- S7: <https://github.com/electron/forge/releases/tag/v8.0.1>, read with
  the chrome-devtools MCP (also `gh api .../releases/tags/v8.0.1`)
- S8: chrome-devtools MCP,
  <https://www.electronjs.org/docs/latest/tutorial/tutorial-packaging>
- S9: chrome-devtools MCP,
  <https://www.electronjs.org/docs/latest/tutorial/application-distribution>
- S10: <https://www.electronjs.org/docs/latest/tutorial/fuses>,
  chrome-devtools MCP
- S11: <https://www.electronjs.org/docs/latest/tutorial/asar-integrity>,
  chrome-devtools MCP
- S12: <https://www.electronforge.io/config/configuration>,
  <https://www.electronforge.io/config/typescript-configuration>,
  <https://www.electronforge.io/config/plugins/vite>,
  <https://www.electronforge.io/config/plugins/fuses>,
  <https://www.electronforge.io/config/makers>, chrome-devtools MCP
- S13: `gh api repos/electron/forge/contents/<path>` for
  `packages/plugin/fuses/src/FusesPlugin.ts` on the default branch, found
  with `gh search code resetAdHocDarwinSignature` in `electron/forge`
- S14: `npm view <pkg> time --json` for `electron`, `vite`,
  `@electron/fuses` and the packagers, newest stable version published by
  2026-11-09T23:59Z, 01:05:09Z
- S15: research [7141-4](../../research/7141-4-stack-app-stack.md)
  sections 6.3, 6.4 and 7.9;
  [7141-5](../../research/7141-5-oss-devops-plan.md) sections 3 and 9.3
- S16: <https://www.electron.build/v26/docs/features/electron-forge/>,
  chrome-devtools MCP; `npm view electron-forge-maker-appimage` and
  `electron-forge-maker-nsis`, 01:00Z
- S17: <https://docs.npmjs.com/cli/v11/configuring-npm/package-json#overrides>,
  chrome-devtools MCP

Mission 7141-40's Phase 2 run, 2026-12-09T02:19Z to 02:20Z, macOS arm64,
in the session scratch (not committed):

- S18: `.scratch/session-7141-40p2/electron-forge.log`, the run of
  `t-forge.sh` over the v1.0 files in `src-forge/`
- S19: `.scratch/session-7141-40p2/electron-forge-diag.log`, the run of
  `t-forge-diag.sh`
- S20: `.scratch/session-7141-40p2/electron-forge-diag2.log`, the run of
  `t-forge-diag2.sh` with `src-forge-grant.mjs`
- S21: the packages that run installed, in
  `.scratch/session-7141-40p2/electron-forge/node_modules/`, read
  2026-12-09: `@electron-forge/plugin-fuses/src/FusesPlugin.ts` lines
  22-56; `@electron/fuses/dist/index.js` lines 190-203;
  `@electron-forge/shared-types/dist/index.d.ts` lines 40-46
  (`postPackage`); `electron/electron.d.ts` (45.6.2), `Protocol` and
  `Privileges`; `@types/node/package.json` (24.19.4). Also `gh api` of
  `repos/electron/electron/contents/lib/node/asar-fs-wrapper.ts` at
  `ref=v45.6.2`: `fs.realpath` and `fs.promises.realpath` are wrapped for
  ASAR paths
- S22: <https://www.electronjs.org/docs/latest/api/protocol> and
  <https://www.electronjs.org/docs/latest/tutorial/asar-archives>,
  chrome-devtools MCP, 2026-12-09
- S23: mission 7141-40's report, `7141-40-phase2-report.md` in
  `.scratch/session-64a39e81-cc5b-4a6b-a030-ea2c80787141/`: its header
  (machine, Node, npm) and section 10

Read by delegate c324-18-ff-electron on 2026-12-09, 03:00Z to 03:12Z:

- S24: npm 11.16.0's own documentation of the `min-release-age` setting,
  `docs/content/using-npm/config.md` in the installed npm package (the
  page `npm help config` shows); `npm config get min-release-age` on the
  machine of mission 7141-40's run, at 03:10Z: `null`; `t-forge.sh` (S18)
  sets no age and writes no `.npmrc`
- S25: `npm view glob time`, `npm view minimatch time`,
  `npm view @electron/asar time`,
  `npm view @electron/asar@4.3.1 dependencies`,
  `npm view @electron/asar@4.3.4 dependencies` and
  `npm view @electron/packager@20.3.0 dependencies`

Run by mission 65ce-27-wave-5f-6-forge on 2026-12-14 (UTC), in its session
scratch (not committed):

- S26: the install above under npm 12.2.2; `npm audit` before and after
  each exclusion; `npm audit signatures`; a script listing each lockfile
  entry added or changed against `origin/main` with its npm `time` entry,
  and one querying the GitHub Advisory Database for each name and version;
  `npm view minimatch time`
- S27: `npm run make`, then `electron-fuses read --app`, `codesign
  --verify --deep --verbose=2`, `plutil -extract` and `asar list` on the
  packaged app and on the app extracted from the zip with `ditto -x -k`
