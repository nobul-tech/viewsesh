# Tool evaluation: electron-builder

**Intent**: **Purpose**: Record the `/tool-eval` evaluation of electron-builder
for viewsesh, the alternative to Electron Forge that D7141-069 did not adopt,
so a later decision that needs its installers starts from this evidence and a
pull request that adds it can cite this record (REQ-SEC-151). **Scope**:
`electron-builder` 26 with the packages it pulls in (`app-builder-lib`,
`builder-util`, `builder-util-runtime`, `dmg-builder`,
`electron-builder-squirrel-windows`, `electron-publish`), and its Forge makers
(`electron-forge-maker-nsis`, `electron-forge-maker-appimage`). NOT
`electron-updater` (research 7141-5 section 3 left auto-update out of v0.1;
RFC-0010, written for D7141-061, rejects it). NOT Electron Forge or the
choice between the two ([electron-forge.md](electron-forge.md), RFI 8097-2-1).
NOT Electron or `@electron/fuses` ([electron.md](electron.md),
[electron-fuses.md](electron-fuses.md)). **Audience**: The commander, the
scaffolding mission and the dependency's PR reviewers.

v1.0 (2026-12-09), mission 7141-31-stack-eval (delegate 8097-2-packaging).
v1.1 (2026-12-09), mission 7141-42-record-fixes (delegate
c324-6-electron-kin): status after the Phase 2 gate (D7141-069), and the
Phase 2 test pins Electron 45.6.2 (D7141-070). Then delegate
c324-18-ff-electron: RFC-0001 v1.7's "not adopted", RFI 8097-2-1
answered, and Forge's signing qualified by its Phase 2 result.

Status: not adopted (D7141-069); no Phase 2 test was run.

## Summary

| Field | Value |
|-------|-------|
| Packages | `electron-builder` (pulls `app-builder-lib`, `builder-util`, `builder-util-runtime`, `dmg-builder`, `electron-publish`, and the peer `electron-builder-squirrel-windows`); for use under Forge: `electron-forge-maker-nsis`, `electron-forge-maker-appimage` (26.18.0) |
| Role in viewsesh | Alternative packager to Electron Forge: installers per OS, fuses, ASAR integrity, signing hooks for later (research 7141-5 sections 3 and 9.3); not adopted (D7141-069; RFC-0001 v1.7 "Versions and patches", RFC-0008 v1.1 "Toolchain") |
| Latest stable | npm `latest` 26.18.0, published 2026-10-20; dist-tag `v26` 26.18.1, published 2026-10-26 (a stable GitHub release, dependency bumps only) |
| Eligible today (REQ-SEC-151) | 26.18.1 (44 days old) and 26.18.0 |
| Licence | MIT (npm and repository agree) |
| Publisher | GitHub `electron-userland/electron-builder`, owner type Organization (not the Electron org); npm maintainers: 3 (`stefanjudis`, `develar`, `onegoldfishh`) |
| Adoption | 10,083,921 npm downloads in 2026-12-01..07; 14,736 GitHub stars |
| Activity | last stable release 26.18.1 on 2026-10-26; 27.0.0-alpha.17 on 2026-12-06; repository last pushed 2026-12-08; archived: no |
| Advisories | own: GHSA-p2f4-r6v6-j797 and GHSA-7g7r-gx96-252g (high, 2026-06-16); neither affects 26.18.x. Transitive: `tar` 7.5.24 (22 advisories), `glob` 7.2.3 (1 medium), `minimatch` 10.2.6 and 9.0.9 (2 medium each) |
| Platforms | macOS, Windows, Linux; x64 and arm64; dmg, zip, pkg, NSIS, MSI, AppX, portable, AppImage, deb, rpm, Snap, Flatpak and more |
| Hard blocks | transitive advisories (above) until `overrides` clear them; `minimatch` and `glob` 7 need major-version overrides |
| Yellow flags | not the officially endorsed packager; bundles older majors of Electron tools (`@electron/fuses` 1.8.0 of 2024-03-25, `@electron/asar` 3.4.1); npm `latest` lags the `v26` tag; v27 in alpha |
| Verdict | not recommended for v0.1 (Electron Forge is recommended); recommend with disclosure, pinned to 26.18.1, if the commander chooses it in RFI 8097-2-1; D7141-069 chose Forge |

## Evaluation

### Provenance

Repository `electron-userland/electron-builder`, an organisation account
distinct from the `electron` org that publishes Electron and Forge (S3).
`electron-builder`, `app-builder-lib`, `builder-util`, `dmg-builder`,
`electron-builder-squirrel-windows` and `electron-publish` carry npm SLSA
provenance attestations (predicate `https://slsa.dev/provenance/v1`) at
26.18.x (S1). Neither `electron-builder` 26.18.1 nor `app-builder-lib`
26.18.1 declares an install script (S1).

`app-builder-lib` 26.18.1 declares `dmg-builder` and
`electron-builder-squirrel-windows` as peer dependencies with no
`peerDependenciesMeta` (S1), and npm "As of npm v7, peerDependencies are
installed by default" (S17). So every install also pulls
`electron-winstaller` 5.4.0, which declares `install: node
./script/select-7z-arch.js` (S6), even for builds without Squirrel.

Electron tooling it bundles (`app-builder-lib` 26.18.1 dependencies, S1):
`@electron/asar` 3.4.1, `@electron/fuses` ^1.8.0 (resolves to 1.8.0,
published 2024-03-25), `@electron/get` ^3.0.0, `@electron/notarize`
2.5.0, `@electron/osx-sign` 1.3.3, `@electron/universal` 2.0.3,
`@electron/rebuild` ^4.2.1, plus `tar` ^7.5.7, `minimatch` ^10.2.5 and
`jiti` ^2.4.2 (S1, S5). Forge 8 uses the newer majors of the same tools
([electron-forge.md](electron-forge.md), Provenance).

### Versions and support

- dist-tags: `latest` 26.18.0 (2026-10-20T21:24Z), `v26` 26.18.1
  (2026-10-26T12:34Z), `next` 27.0.0-alpha.17 (2026-12-06) (S1). The
  GitHub release `electron-builder@26.18.1` is not a pre-release; its
  notes list only updated dependencies (`builder-util-runtime@9.7.1`,
  `app-builder-lib@26.18.1`, `builder-util@26.18.1`,
  `dmg-builder@26.18.1`) (S6). Why `latest` was not moved: unknown.
- The documentation site defaults to "next (v27)" and keeps a "v26
  documentation" switch (S9); every page cited here is the v26 one.
- Release pace: 26.10.0 to 26.18.1 between 2026-05-11 and 2026-10-26,
  alphas of 27 from 2026-06-11 (S1).
- No support window is published on the pages read.
- REQ-SEC-151: both 26.18.0 and 26.18.1 are eligible. Pin 26.18.1, which
  carries `builder-util-runtime` 9.7.1 and the newest `app-builder-lib`.
- `engines`: Node `>=14.0.0` (S1).

### Advisories

Repository advisories (`gh api repos/<repo>/security-advisories` for
`electron-userland/electron-builder`, 2026-12-09T00:56Z) (S3):

| GHSA | Severity, published | Affected | Patched | 26.18.1 |
|------|--------------------|----------|---------|---------|
| GHSA-p2f4-r6v6-j797 | high, 2026-06-16 | `builder-util-runtime` < 9.7.0 (credential leak on cross-origin redirect) | 9.7.0 | not affected (9.7.1) |
| GHSA-7g7r-gx96-252g | high, 2026-06-16 | `app-builder-lib` < 26.15.0 (search path in built AppImages) | 26.15.0 | not affected |
| GHSA-9jxc-qjr9-vjxq | high, 2024-07-09 | `electron-updater` <= 6.3.0-alpha.5 | 6.3.0-alpha.6 | not in the tree |
| GHSA-r4pf-3v7r-hh55 | high, 2024-03-02 | `app-builder-lib` < 24.13.1 (NSIS) | 24.13.2 | not affected |

GitHub Advisory Database (`gh api "/advisories?ecosystem=npm&affects=<pkg>"`,
00:56Z) (S4): none under `electron-builder` or `builder-util`. The two 2026
advisories are in the database under `app-builder-lib` and
`builder-util-runtime`, published there on 2026-07-24, 38 days after the
repository advisories. A query by the top-level package name misses them.

Transitive advisories, from declared ranges resolved to the newest
matching version (S5) and checked against the database (S4); a static
reading, since `npm audit` needs an install (research 7141-4 section 6.3
measured 1 high and 11 moderate on 2026-12-08):

| Package and version | Reached through | Advisories affecting it | Fixed in (published) |
|---------------------|-----------------|-------------------------|----------------------|
| `tar` 7.5.24 | `app-builder-lib` (`tar` ^7.5.7); `@electron/rebuild` > `node-gyp` 12.4.0 | 22 published 2026-12-01..07 (21 high, 1 medium) | 8.0.0; GHSA-7c32-79xj-j3jp needs 8.0.2 (both 2026-11-28) |
| `glob` 7.2.3 | `@electron/asar` 3.4.1; `electron-winstaller` 5.4.0 > `@electron/asar` ^3.2.1 | GHSA-c6wh-w8c3-cv3g (medium) | 14.0.6 (2026-11-12) |
| `minimatch` 10.2.6 | `app-builder-lib` (`minimatch` ^10.2.5) | GHSA-c859-jr93-m5j4, GHSA-g3hv-75wg-m249 (medium) | 11.0.8 and 11.0.1 |
| `minimatch` 9.0.9 | `@electron/universal` 2.0.3 | the same two | the same |

Every fix is a new major for its caller, and every `tar` fix is under 30
days old today (RFI 8097-2-2, in [electron-forge.md](electron-forge.md)).

### Platforms

Targets from the v26 Target Selection Guide (S7): Windows `nsis`,
`nsis-web`, `portable`, `appx`, `msi`, `msi-wrapped`, `squirrel.windows`;
macOS `dmg`, `pkg`, `zip`, `mas`, `mas-dev`, `dir`; Linux `AppImage`,
`deb`, `rpm`, `snap`, `flatpak`, `pacman`, `apk`, `freebsd`, `p5p`, `zip`,
`tar.gz`. "The default targets are AppImage and Snap" on Linux (S7).
arm64 per target: not read for every target; unknown beyond what the
Phase 2 test builds. Whether electron-builder downloads helper tools at
build time: not stated in the pages read; unknown.

### Fit with viewsesh

- RFC-0001 names Forge, and since D7141-069 its "Versions and patches"
  (v1.7) says electron-builder is not adopted.
- Vite: no bundler integration in the pages read. The main, preload and
  renderer builds would be wired by hand with Vite, or through
  `electron-vite` (repository on a personal account, sole npm maintainer:
  yellow, research 7141-4 section 6.4).
- REQ-SEC-014: the `electronFuses` option takes the eight named V1 fuses
  (`runAsNode`, `enableNodeOptionsEnvironmentVariable`,
  `enableNodeCliInspectArguments`, `grantFileProtocolExtraPrivileges`,
  `enableEmbeddedAsarIntegrityValidation`, `onlyLoadAppFromAsar` and
  two others), or an `afterPack` hook for any other (S10). In 26.18.1 the
  fuses are flipped through `@electron/fuses` imported by `app-builder-lib`
  (1.8.0), and the ASAR integrity data is computed at packaging time
  (`computeData` in `platformPackager.ts`) (S12).
- D7141-012 (unsigned): with no certificate, "signing is skipped for all
  architectures — electron-builder does not apply an ad-hoc signature
  automatically" (S11). After a fuse flip on Apple silicon the
  `resetAdHocDarwinSignature` option must be set in `electronFuses`
  (passed through in 26.18.1, S12); Forge sets it by itself for the
  Electron binary, though its finished bundle still needed a re-sign in
  mission 7141-40's run ([electron-forge.md](electron-forge.md), "Phase 2
  result"). "On Apple Silicon, unsigned apps can still be run locally by
  approving them in System Settings → Privacy & Security" (S11).
- Signing later: `CSC_LINK` and related variables, notarization, Azure
  Trusted Signing and `forceCodeSigning` (S11).
- Release flow of 7141-5 section 9.3: `electron-builder --publish never`
  (S8).
- Forge interop: electron-builder publishes Forge makers for NSIS,
  NSIS-web, AppImage and Snap; "Publishing, Auto Update, and Code Signing
  are only available when using electron-builder as your primary build
  tool" (S13).
- TypeScript 7: electron-builder has no `typescript` dependency; it loads
  config with `jiti` (S1). Whether it reads a TypeScript config file: not
  read; unknown.

### Install method

If chosen:

```sh
npm install --save-dev --save-exact electron-builder@26.18.1
```

Root `package.json` `overrides` (each once REQ-SEC-151 eligible,
RFI 8097-2-2):

```json
{
  "overrides": {
    "tar": "8.0.2",
    "glob@7": "14.0.6",
    "minimatch@9": "11.0.10",
    "minimatch@10": "11.0.10"
  }
}
```

`minimatch` 11.0.10 (2026-11-30) is the first release past both medium
advisories and the low GHSA-3924-r96c-gp9w (11.0.6 to 11.0.9); it turns
30 days old on 2026-12-30 (S5). `electron-winstaller` 5.4.0 needs an
`allowScripts` decision. Platform gaps: none for the targets viewsesh
plans.

### Flags

```text
I'd suggest electron-builder 26.18.1 for this, but note:
- Not the officially endorsed packager: Electron's docs recommend Electron Forge.
- Hard block until overridden: tar 7.5.24 (22 advisories), glob 7.2.3 (1 medium), minimatch 10.2.6 and 9.0.9 (2 medium each); every fix is a major jump, and the tar and minimatch fixes are under 30 days old.
- Bundles older majors of Electron tools (@electron/fuses 1.8.0 of 2024-03-25, @electron/asar 3.4.1, @electron/osx-sign 1.3.3).
- npm latest (26.18.0) lags the v26 tag (26.18.1); v27 is in alpha.
Want to proceed, or should I look for alternatives?
```

Evidence: S1, S9 for the first and fourth (with
[electron-forge.md](electron-forge.md) S8, S9); S4, S5 for the second; S1, S5
for the third.

### Recommendation

Not recommended for v0.1: Electron Forge 8.0.1 is recommended instead
([electron-forge.md](electron-forge.md), RFI 8097-2-1). Against the ranked
principles:

1. Official endorsement: Electron's packaging pages recommend Forge, not
   electron-builder ([electron-forge.md](electron-forge.md) S8, S9).
2. Provenance and security: provenance attestations and patched own
   advisories, but three transitive families against Forge's one, and
   older majors of Electron's own tools.
3. Latest stable: 26.18.1 is eligible; v27 is in alpha, so a major
   migration follows soon after adoption.
4. Cross-platform delivery: its strongest point, one config for every
   installer on every OS.
5. Same upstream distribution: one npm package on every OS.
6. Automation: `--publish never` in CI, signing from secrets when they
   exist.
7. Maintenance: 3 npm maintainers, frequent releases, 42 open issues.
8. Build time: not measured.

Suggested answer to RFI 8097-2-1 (in full in
[electron-forge.md](electron-forge.md)): Electron Forge 8.0.1, RFC-0001
unchanged; electron-builder's Forge makers remain the route to NSIS or AppImage
if a later decision needs them. D7141-069 took that answer.

## Phase 2 test

Run only if electron-builder is chosen, in an empty directory outside the
repository. On Windows, use Git Bash. `electron` is pinned at 45.6.2 under
D7141-070, the pin of [electron.md](electron.md); v1.0 named 45.2.3, the
newest version REQ-SEC-151 allowed at 2026-12-09T01:05Z (S14). The test
packages a plain CommonJS app, so it does not cover the Vite wiring.

Files to write first (with the Write tool), in
`$HOME/viewsesh-eval/builder`:

`main.cjs`:

```js
const path = require('node:path');
const { app, BrowserWindow } = require('electron');

app.whenReady().then(async () => {
  const win = new BrowserWindow({
    show: process.env.PHASE2_SMOKE !== '1',
    webPreferences: { contextIsolation: true, sandbox: true, nodeIntegration: false },
  });
  win.webContents.once('did-finish-load', () => {
    if (process.env.PHASE2_SMOKE === '1') {
      console.log(`phase2 ok electron ${process.versions.electron}`);
      app.quit();
    }
  });
  await win.loadFile(path.join(__dirname, 'index.html'));
});
```

`index.html`:

```html
<!doctype html>
<html>
  <head><meta charset="utf-8"><title>phase2</title></head>
  <body><p>renderer ok</p></body>
</html>
```

`electron-builder.json`:

```json
{
  "appId": "com.example.phase2builder",
  "productName": "phase2builder",
  "directories": { "output": "dist" },
  "files": ["main.cjs", "index.html", "package.json"],
  "asar": true,
  "mac": { "identity": null, "target": ["zip", "dmg"] },
  "win": { "target": ["nsis", "zip"] },
  "linux": { "target": ["AppImage", "deb"] },
  "electronFuses": {
    "runAsNode": false,
    "enableNodeOptionsEnvironmentVariable": false,
    "enableNodeCliInspectArguments": false,
    "grantFileProtocolExtraPrivileges": false,
    "enableEmbeddedAsarIntegrityValidation": true,
    "onlyLoadAppFromAsar": true,
    "resetAdHocDarwinSignature": true
  }
}
```

macOS arm64 (one command per line):

```sh
mkdir -p $HOME/viewsesh-eval/builder
cd $HOME/viewsesh-eval/builder
npm init -y
npm pkg set name=phase2builder main=main.cjs description=phase2 "author=phase2 <phase2@example.invalid>"
npm pkg set overrides.tar=8.0.2
npm install --save-dev --save-exact --ignore-scripts electron@45.6.2 electron-builder@26.18.1
npm audit signatures
npm ls tar glob minimatch electron-winstaller @electron/fuses
npm audit
node node_modules/electron/install.js
npm exec -- electron-builder --config electron-builder.json --mac --publish never
npm exec --package=@electron/fuses@2.1.3 -- electron-fuses read --app dist/mac-arm64/phase2builder.app
codesign --verify --verbose=2 dist/mac-arm64/phase2builder.app
plutil -p dist/mac-arm64/phase2builder.app/Contents/Info.plist
PHASE2_SMOKE=1 dist/mac-arm64/phase2builder.app/Contents/MacOS/phase2builder
ls dist
```

Linux: the same with `--linux`, then read fuses on
`dist/linux-unpacked/phase2builder` and run it with `PHASE2_SMOKE=1`.
Windows: `--win`, `dist/win-unpacked/phase2builder.exe`.

Expected result: `npm ls` shows `electron-winstaller` present (the peer is
installed by default) and `@electron/fuses` 1.8.0 under
`app-builder-lib`; `npm audit` still reports the `glob` and `minimatch`
findings (only `tar` is overridden here), which confirms the hard block;
the build writes a zip and a dmg (Linux: AppImage and deb; Windows: NSIS
and zip); `electron-fuses read` shows the four fuses off and ASAR
integrity and only-load-from-ASAR on; `Info.plist` holds
`ElectronAsarIntegrity`; the smoke run prints `phase2 ok electron 45.6.2`
and exits 0, which on Apple silicon shows `resetAdHocDarwinSignature`
worked (record what `codesign --verify` says about the whole bundle).

If rejected: delete `$HOME/viewsesh-eval/builder`; nothing else was
installed (Electron's download cache aside).

## Sources

Accessed 2026-12-09 (UTC). Registry and API queries are read-only;
`<repo>` is `electron-userland/electron-builder`.

- S1: `npm view electron-builder@26.18.0` and `@26.18.1`,
  `app-builder-lib@26.18.0` and `@26.18.1`, `builder-util@26.18.1`,
  `dmg-builder@26.18.0` and `@26.18.1`,
  `electron-builder-squirrel-windows@26.18.0`, `electron-publish@26.18.0`
  (fields `version`, `dependencies`, `peerDependencies`,
  `optionalDependencies`, `scripts`, `dist.attestations`, `engines`);
  `npm view electron-builder time --json`; dist-tags and maintainers from
  the 7141-31 probe (00:47:39Z); 00:55:54Z to 00:58:25Z;
  `npm view app-builder-lib@26.18.1 peerDependencies peerDependenciesMeta`,
  01:10Z
- S2: `https://api.npmjs.org/downloads/point/last-week/electron-builder`
  and `.../app-builder-lib` (10,870,142), 00:58Z
- S3: `gh api repos/electron-userland/electron-builder`,
  `.../releases?per_page=15`, `.../security-advisories?per_page=100`,
  00:56Z
- S4: `gh api "/advisories?ecosystem=npm&affects=<pkg>&per_page=100"` for
  `electron-builder`, `app-builder-lib`, `builder-util`,
  `builder-util-runtime`, `electron-updater`, `tar`, `glob`, `minimatch`,
  00:56Z
- S5: `npm view <pkg>@<range> version --json` for `tar`, `glob`,
  `minimatch`, `@electron/asar`, `@electron/fuses`, `node-gyp`, 01:01:31Z;
  `npm view <pkg> time --json` for the fixed versions, 01:01:59Z
  (`minimatch` 11.0.8 to 11.0.12 at about 01:12Z)
- S6: `gh api repos/<repo>/releases/tags/electron-builder@26.18.1`;
  `npm view electron-winstaller@5.4.0 dependencies scripts`,
  `@electron/universal@2.0.3`, `@electron/osx-sign@1.3.3`,
  `@electron/notarize@2.5.0` (`dependencies`), 00:58Z
- S7: <https://www.electron.build/v26/docs/targets/> and
  <https://www.electron.build/v26/docs/linux/>, chrome-devtools MCP
- S8: research [7141-5](../../research/7141-5-oss-devops-plan.md)
  sections 3 and 9.3
- S9: <https://www.electron.build/> and <https://www.electron.build/v26/>,
  chrome-devtools MCP
- S10: <https://www.electron.build/v26/docs/tutorials/adding-electron-fuses/>
  and <https://www.electron.build/v26/docs/configuration/>,
  chrome-devtools MCP
- S11: <https://www.electron.build/v26/docs/features/code-signing/> and
  <https://www.electron.build/v26/docs/features/code-signing/code-signing-mac/>,
  chrome-devtools MCP
- S12: `gh api "repos/<repo>/contents/<path>?ref=electron-builder@26.18.1"`
  for `packages/app-builder-lib/src/platformPackager.ts` (lines 322 to
  432); `gh search code asarIntegrity` in the repository (default branch)
- S13: <https://www.electron.build/v26/docs/features/electron-forge/>,
  chrome-devtools MCP; `npm view electron-forge-maker-appimage` and
  `electron-forge-maker-nsis` (26.18.0, provenance on the AppImage maker),
  01:00Z
- S14: `npm view electron time --json` (and the packagers), newest stable
  version published by 2026-11-09T23:59Z, 01:05:09Z
- S15: research [7141-4](../../research/7141-4-stack-app-stack.md)
  sections 6.2, 6.3 and 6.5
- S16: Electron's packaging pages, as listed in
  [electron-forge.md](electron-forge.md) (S8 to S11 there)
- S17: <https://docs.npmjs.com/cli/v11/configuring-npm/package-json#overrides>
  and its `peerDependencies` section, chrome-devtools MCP
