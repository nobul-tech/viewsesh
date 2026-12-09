# Tool evaluation: @electron/fuses

**Intent**: **Purpose**: Record the `/tool-eval` evaluation of `@electron/fuses`
for viewsesh, approved at the Phase 2 gate (D7141-069), so the pull request
that adds it can cite this record (REQ-SEC-151). **Scope**: the
npm package `@electron/fuses`: the fuses REQ-SEC-014 names, the read API
RFC-0001's packaging test uses, and Playwright's fuse caveat. NOT Electron
itself ([electron.md](electron.md)). NOT `@electron-forge/plugin-fuses` or
electron-builder's fuse settings ([electron-forge.md](electron-forge.md),
[electron-builder.md](electron-builder.md)). NOT ASAR archives
([electron-asar.md](electron-asar.md)). **Audience**: The commander, the
scaffolding mission and the dependency's PR reviewers.

v1.0 (2026-12-09), mission 7141-31-stack-eval (delegate 8097-1-electron).
v1.1 (2026-12-09), mission 7141-42-record-fixes (delegate
c324-6-electron-kin): status after the Phase 2 gate (D7141-069) and mission
7141-40's result, and its evidence that the `electron-fuses write` CLI
resets no macOS signature (section "Platforms"); the `codesign` arguments
of `resetAdHocDarwinSignature`; Electron 45.6.2 in the Phase 2 test
(D7141-070). Then delegate c324-18-ff-electron: the release binary's
runs include RFC-0010's network run (RFC-0008 v1.1); electron-builder is
not adopted.

Status: approved by the commander on 2026-12-09 (D7141-069), at the version
this record pins. Phase 2 test: run by mission 7141-40 on macOS arm64 on
2026-12-09, passed; not run on Windows or Linux (section "Phase 2 result").

## Summary

| Field | Value |
|-------|-------|
| Packages | `@electron/fuses` (no dependencies) |
| Role in viewsesh | Sets the release fuses of REQ-SEC-014 (through the packager's fuse plugin or directly) and reads them back in RFC-0001's packaging test (REQ-SEC-014, 019, D7141-040) |
| Latest stable | 2.1.3, published 2026-06-29 (npm `latest`) |
| Eligible today (REQ-SEC-151) | 2.1.3 |
| Licence | MIT (npm and repository agree) |
| Publisher | GitHub `electron` (Organization); npm maintainers: 1 (`electron-cfa`, the Electron organization's publishing account) |
| Adoption | 11,532,094 npm downloads in 2026-12-01..07; 58 GitHub stars |
| Activity | last release 2026-06-29; repository last pushed 2026-12-06; archived: no; 13 contributors |
| Advisories | none in either source |
| Platforms | macOS, Windows, Linux; x64 and arm64 (pure JavaScript; it edits the Electron binary of any platform) |
| Hard blocks | none |
| Yellow flags | under 500 GitHub stars (58), mitigated by the Electron organization |
| Verdict | recommend with disclosure |

## Evaluation

### Provenance

The repository is `electron/fuses`, owned by the `electron` GitHub
organization, MIT, not archived, 13 contributors. Version 2.1.3 was
published by "GitHub Actions" with an npm provenance attestation (SLSA
provenance v1) and registry signatures. It has no runtime dependencies and
no install script (registry manifest at 2026-12-09T00:59Z). Its one
executable, `electron-fuses`, reads and writes the fuse wire of an
Electron binary.

### Versions and support

2.1.3 is the newest release (GitHub release v2.1.3, 2026-06-29), 163 days
old, so REQ-SEC-151 allows it. The scaffolding PR should pin 2.1.3. The
project publishes no support window; the 2.x line has shipped five
releases since 2025-08-01. Requires Node `>=22.12.0`.

The fuse schema is fixed per Electron version in Electron's
`build/fuses/fuses.json5`. At tags v45.6.2 and v46.0.0-beta.1 it holds the
same nine fuses, schema version 1. `FuseV1Options` in 2.1.3 maps the same
nine, in the same order, so 2.1.3 covers both Electron lines. Version
1.8.0 (2024-03-25) lacks `WasmTrapHandlers` (index 8); electron-builder
26.18.0 depends on `@electron/fuses` `^1.8.0` through `app-builder-lib`,
as electron-builder's record notes; electron-builder is not adopted
(D7141-069).

### Advisories

GitHub Advisory Database,
`gh api /advisories?ecosystem=npm&affects=@electron/fuses` at
2026-12-09T00:55Z: none. Repository advisories,
`gh api repos/electron/fuses/security-advisories` at the same time: none.

### Platforms

The package is TypeScript compiled to JavaScript, with no native code. It
finds the fuse wire by a sentinel string in the binary: on macOS in
`Contents/Frameworks/Electron Framework.framework/Electron Framework`,
elsewhere in the executable itself, and in both slices of a universal
macOS binary (`src/index.ts` at v2.1.3). Flipping a fuse breaks the
ad-hoc signature of a macOS app, so on Apple silicon `flipFuses` must be
called with `resetAdHocDarwinSignature: true`. That option runs
`codesign` on the app bundle (macOS only) with the arguments `--sign -`,
`--force`, `--preserve-metadata=entitlements,requirements,flags,runtime`
and `--deep` (2.1.3's `dist/index.js` lines 190-203).

The `electron-fuses write` CLI has no such option and resets no
signature: it takes only `--app` and the fuse settings, and passes on the
configuration `getCurrentFuseWire` read, which holds no signature setting
(`dist/bin.js` lines 68-139, `dist/index.js` lines 156-180). In mission
7141-40's Phase 2 run, an Apple silicon copy of a packaged app whose fuse
was written with the CLI was killed at launch, while the same flip through
`flipFuses` with the reset left the bundle "valid on disk" and the app
started (section "Phase 2 result"). So on macOS flip fuses with
`flipFuses` and `resetAdHocDarwinSignature`, or re-sign the bundle
afterwards; never with the CLI alone. No source states a gap on Windows or
Linux.

### Fit with viewsesh

REQ-SEC-014 names six fuse settings. Each exists by this name in 2.1.3 and
in Electron 45 and 46:

| REQ-SEC-014 | `FuseV1Options` (index) | Electron default | Release setting |
|-------------|-------------------------|------------------|-----------------|
| RunAsNode off | `RunAsNode` (0) | on | off |
| EnableNodeOptionsEnvironmentVariable off | `EnableNodeOptionsEnvironmentVariable` (2) | on | off |
| EnableNodeCliInspectArguments off | `EnableNodeCliInspectArguments` (3) | on | off |
| ASAR integrity on | `EnableEmbeddedAsarIntegrityValidation` (4) | off | on |
| Only load from ASAR on | `OnlyLoadAppFromAsar` (5) | off | on |
| GrantFileProtocolExtraPrivileges off | `GrantFileProtocolExtraPrivileges` (7) | on | off |

The other three fuses (`EnableCookieEncryption`,
`LoadBrowserProcessSpecificV8Snapshot`, `WasmTrapHandlers`) stay at
Electron's defaults. With `strictlyRequireAllFuses: true` the build fails
when a later Electron adds a fuse the configuration does not set; the
scaffolding should set it and list all nine.

What the fuses do, by the names on Electron's fuses page:

- `runAsNode` off: `ELECTRON_RUN_AS_NODE` is ignored and
  "child_process.fork throws" (D7141-040), so RFC-0002 runs the packaged
  `--cli` parse process as a `utilityProcess` ([electron.md](electron.md)).
- `nodeOptions` off: `NODE_OPTIONS` and `NODE_EXTRA_CA_CERTS` are ignored.
- `nodeCliInspect` off: `--inspect` and `--inspect-brk` are ignored, and
  `SIGUSR1` does not start the inspector. REQ-SEC-019's other switches
  (`--remote-debugging-port`, `--remote-debugging-pipe`, `--js-flags`) need
  the app's own check.
- `embeddedAsarIntegrityValidation` on: works on macOS and Windows only.
  With it on, `onlyLoadAppFromAsar` on means "it is impossible to load
  non-validated code".
- `grantFileProtocolExtraPrivileges` off: matches serving pages from
  `app://` (REQ-SEC-004, 006).

Fuses rely on code signing: they are "flipped at package time before you
code sign your app", and the OS's signature checks (Gatekeeper on macOS,
AppLocker on Windows) keep them from being flipped back. Builds ship
unsigned (D7141-012), so anyone who can write the installed binary can
flip them back; RFC-0001 states the same limit for ASAR integrity.

The read API for RFC-0001's packaging test:
`getCurrentFuseWire(pathToElectron)` returns the fuse version and each
fuse's state by index, as a `FuseState` byte: `ENABLE` (0x31), `DISABLE`
(0x30), `REMOVED` (0x72), `INHERIT` (0x90). The CLI prints the same with
`electron-fuses read --app <path>`.

Playwright's caveat (its Electron page, under "Known issues"): "Ensure
that nodeCliInspect (FuseV1Options.EnableNodeCliInspectArguments) fuse is
not set to false." The release build sets it to false, so E2E tests run
against an unfused build of the same commit, as RFC-0001 "CLI in packaged
builds" already says, and the release binary runs only the smoke suite,
the packaging test and RFC-0010's network run (RFC-0008 v1.1,
REQ-BLD-062).

TypeScript 7: the package ships its own type declarations (built with
`tsc`); not tested with TypeScript 7 here. It is an ES module
(`"type": "module"`).

### Install method

A development dependency, exact version:

```sh
npm install --save-exact --save-dev @electron/fuses@2.1.3
```

No install script, no platform gap. If the packager sets the fuses (Forge's
`@electron-forge/plugin-fuses` declares the peer dependency
`@electron/fuses` `^2.1.3`), the packaging test still imports it directly
to read them, so it belongs in `package.json` either way. Forge's plugin
resets the ad-hoc signature in its `packageAfterCopy` hook, before
packaging ends, and 7141-40's finished Forge bundle still failed
`codesign --verify`, so the Forge record re-signs the bundle after
packaging ([electron-forge.md](electron-forge.md), section "Phase 2
result").

### Flags

```text
I'd suggest @electron/fuses for this, but note:
- 58 GitHub stars, under the 500-star threshold; mitigated: owned by the
  Electron organization, 13 contributors, 11.5 million npm downloads a
  week, npm provenance attestation, and Electron's own docs point to it.
Want to proceed, or should I look for alternatives?
```

### Recommendation

Recommend with disclosure. It is the tool Electron's fuses page names for
flipping fuses (principle 1), published from CI with provenance and no
dependencies (principle 2), its latest release is eligible today
(principle 3), and one JavaScript package handles every platform's binary
(principles 4 and 5). The low star count is the only flag.

## Phase 2 test

Run after approval on macOS (arm64), in an empty directory outside the
repository. Save this file as `flip.mjs` first:

```js
// Flip the REQ-SEC-014 fuses on a copy of Electron, then read them back.
import { flipFuses, getCurrentFuseWire, FuseVersion, FuseV1Options, FuseState } from '@electron/fuses';

const app = process.argv[2];
const want = {
  [FuseV1Options.RunAsNode]: false,
  [FuseV1Options.EnableCookieEncryption]: false,
  [FuseV1Options.EnableNodeOptionsEnvironmentVariable]: false,
  [FuseV1Options.EnableNodeCliInspectArguments]: false,
  [FuseV1Options.EnableEmbeddedAsarIntegrityValidation]: true,
  [FuseV1Options.OnlyLoadAppFromAsar]: true,
  [FuseV1Options.LoadBrowserProcessSpecificV8Snapshot]: false,
  [FuseV1Options.GrantFileProtocolExtraPrivileges]: false,
  [FuseV1Options.WasmTrapHandlers]: true,
};
await flipFuses(app, {
  version: FuseVersion.V1,
  strictlyRequireAllFuses: true,
  resetAdHocDarwinSignature: process.platform === 'darwin',
  ...want,
});
const wire = await getCurrentFuseWire(app);
const bad = Object.entries(want).filter(
  ([i, on]) => wire[i] !== (on ? FuseState.ENABLE : FuseState.DISABLE),
);
console.log(JSON.stringify({ version: wire.version, mismatches: bad.map(([i]) => FuseV1Options[i]) }));
process.exit(bad.length === 0 ? 0 : 1);
```

```sh
npm init -y
npm install --save-exact --save-dev --ignore-scripts electron@45.6.2 @electron/fuses@2.1.3
./node_modules/.bin/install-electron
cp -R node_modules/electron/dist/Electron.app ./Probe.app
node flip.mjs ./Probe.app
./node_modules/.bin/electron-fuses read --app ./Probe.app
codesign --verify --deep ./Probe.app
```

Use the Electron version that [electron.md](electron.md) pins: 45.6.2,
under D7141-070.

Expected result: `flip.mjs` prints `{"version":"1","mismatches":[]}` and
exits 0; `electron-fuses read` shows `RunAsNode`,
`EnableNodeOptionsEnvironmentVariable`, `EnableNodeCliInspectArguments`
and `GrantFileProtocolExtraPrivileges` as Disabled and
`EnableEmbeddedAsarIntegrityValidation` and `OnlyLoadAppFromAsar` as
Enabled; `codesign --verify` exits 0 (the ad-hoc signature was reset).
This proves the configuration REQ-SEC-014 needs and the read API the
packaging test will use.

## Phase 2 result

Mission 7141-40 ran the test above on 2026-12-09 on macOS arm64, with
three additions (`t-fuses.sh`): `npm pkg set name=phase2-fuses` after
`npm init -y` (`electron-fuses.log` lines 2-22), `npm audit signatures`
and `npm audit` after the install, and a second `codesign` run with
`--verbose=2`. Every step exited 0, as expected:

- `npm install`: 14 packages added, "found 0 vulnerabilities"; `npm audit
  signatures`: "14 packages have verified registry signatures" and "7
  packages have verified attestations"; `npm audit`: "found 0
  vulnerabilities" (lines 23-43).
- `flip.mjs` printed `{"version":"1","mismatches":[]}` (lines 50-52).
- `electron-fuses read`: `RunAsNode`,
  `EnableNodeOptionsEnvironmentVariable`, `EnableNodeCliInspectArguments`
  and `GrantFileProtocolExtraPrivileges` Disabled;
  `EnableEmbeddedAsarIntegrityValidation` and `OnlyLoadAppFromAsar`
  Enabled; the other three as `flip.mjs` sets them (lines 53-65).
- `codesign --verify --deep` exited 0; the `--verbose=2` run printed
  "valid on disk" and "satisfies its Designated Requirement" (lines
  66-91).

Diagnostic runs for the Electron Forge test, on copies of its packaged
Apple silicon app (whose bundle already failed `codesign --verify` but
started), bear on section "Platforms":

- `electron-fuses write --app <copy> GrantFileProtocolExtraPrivileges=on`
  printed "Fuses written to disk", and the copy was killed at launch
  ("Killed: 9", rc=137) (`electron-forge-diag.log` lines 1-25).
- `flipFuses` with `resetAdHocDarwinSignature`, setting the same fuse:
  `codesign --verify --deep --verbose=2` printed "valid on disk" and
  "satisfies its Designated Requirement", and the copy started and exited
  0 (`electron-forge-diag2.log` lines 1-47).

Not run: Windows and Linux.

## Sources

- <https://www.electronjs.org/docs/latest/tutorial/fuses>, read with the
  chrome-devtools MCP, 2026-12-09
- <https://www.electronjs.org/docs/latest/tutorial/asar-integrity>,
  chrome-devtools MCP, 2026-12-09
- <https://playwright.dev/docs/api/class-electron>, chrome-devtools MCP,
  2026-12-09
- `npm view @electron/fuses --json` and `npm view @electron/fuses time`,
  2026-12-09T00:55Z and about 01:00Z; registry manifest of 2.1.3,
  2026-12-09T00:59Z; `npm view @electron/fuses@2.1.3 type exports`,
  2026-12-09T01:04Z
- `https://api.npmjs.org/downloads/point/2026-12-01:2026-12-07/@electron/fuses`,
  2026-12-09T00:55Z
- `gh api /advisories?ecosystem=npm&affects=@electron/fuses` and
  `gh api repos/electron/fuses/security-advisories`, 2026-12-09T00:55Z
- `gh api repos/electron/fuses/contents/src/<file>?ref=v2.1.3` for
  `config.ts`, `index.ts`, `bin.ts` and `constants.ts`, and `src/config.ts`
  at v1.8.0, 2026-12-09T01:00Z to 01:04Z
- `gh api repos/electron/electron/contents/build/fuses/fuses.json5?ref=<tag>`
  at v45.6.2 and v46.0.0-beta.1, 2026-12-09T01:00Z
- `gh api repos/electron/fuses`, `.../releases` and `.../contributors`,
  2026-12-09T01:00Z
- `npm view @electron-forge/plugin-fuses peerDependencies` (summary in
  `meta-summary-2026-12-09.txt`, 2026-12-09T00:47Z) and
  `npm view app-builder-lib@26.18.0 dependencies`, 2026-12-09T01:04Z
- Mission 7141-40's Phase 2 run, in the session scratch
  `.scratch/session-7141-40p2/` (not committed): `electron-fuses.log`, the
  run of `t-fuses.sh` with `src-fuses-flip.mjs`, 2026-12-09T02:18Z; and
  `electron-forge-diag.log` and `electron-forge-diag2.log`, the runs of
  `t-forge-diag.sh` and of `t-forge-diag2.sh` with `src-forge-grant.mjs`,
  2026-12-09T02:20Z
- The packages that run installed, in the same scratch directory, read
  2026-12-09: `@electron/fuses` 2.1.3 in
  `electron-fuses/node_modules/`, `dist/index.js` lines 156-203
  (`getCurrentFuseWire`, the `codesign` call) and `dist/bin.js` lines
  68-139 (the `write` command); `@electron-forge/plugin-fuses` 8.0.1 in
  `electron-forge/node_modules/`, `src/FusesPlugin.ts` lines 20-58
  (`packageAfterCopy`)
