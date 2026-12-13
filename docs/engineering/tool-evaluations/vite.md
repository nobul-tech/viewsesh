# Tool evaluation: Vite

**Intent**: **Purpose**: Record the `/tool-eval` evaluation of Vite and its
React plugin for viewsesh, on which the commander approved them at the Phase 2
gate (D7141-069), so the pull request that adds them can cite this record
(REQ-SEC-151). **Scope**: `vite` and `@vitejs/plugin-react`, with the
dependencies that matter for security and platforms (`rolldown`, `lightningcss`,
`postcss`, `fsevents`). NOT the packagers or Electron Forge's Vite plugin
([electron-forge.md](electron-forge.md),
[electron-builder.md](electron-builder.md)). NOT TypeScript
([typescript.md](typescript.md)). NOT Vitest ([vitest.md](vitest.md)). NOT React
([react.md](react.md)). **Audience**: The commander, the scaffolding mission and
the dependency's PR reviewers.

v1.0 (2026-12-09), mission 7141-31-stack-eval (delegate 8097-3-ui).
v1.1 (2026-12-09), mission 7141-42-record-fixes (delegate
c324-5-web-stack): status after the Phase 2 gate (D7141-069) and mission
7141-40's result, with the `fsevents` install-script warning it showed.
Delegate c324-17-ff-web: RFI 8097-3-2 is marked answered by RFC-0008
v1.1, and the `fsevents` result states its inference from research 7141-5
C16. Re-review c324-20-rr-web: "Install method" notes that RFC-0008
v1.1's `allowScripts` omits `fsevents`.
v1.2 (2026-12-13), mission 717a-49-wave5f1-desktop-shell-and-security:
names macOS explicitly beside Windows and Linux in "Platforms" to satisfy
REQ-BLD-081 (`ci:dependency-gate`).

Status: approved by the commander on 2026-12-09 (D7141-069), at the
version this record pins. Phase 2 test: run by mission 7141-40 on macOS
arm64 on 2026-12-09, passed, except that npm's output did not show whether
`fsevents`' install script ran; not run on Windows or Linux (section
"Phase 2 test").

## Summary

| Field | Value |
| ----- | ----- |
| Packages | dev: `vite`, `@vitejs/plugin-react`; through them `rolldown` and `lightningcss` (native, as per-platform optional packages), `postcss`, and on macOS the optional `fsevents` |
| Role in viewsesh | Bundler for the renderer (RFC-0001 "Versions and patches": "Vite 8 through Electron Forge 8"), and for the main, utility and preload bundles where the packager does not build them; the dev server is a development tool only |
| Latest stable | `vite` 8.4.2, published 2026-12-08; `@vitejs/plugin-react` 6.3.1, published 2026-12-02 (npm `latest`) |
| Eligible today (REQ-SEC-151) | `vite` 8.3.7 (2026-11-09T10:25Z); `@vitejs/plugin-react` 6.3.0 (2026-11-09T06:12Z) |
| Licence | MIT (npm and GitHub agree, both packages) |
| Publisher | `vitejs/vite` and `vitejs/vite-plugin-react` (Organization); npm maintainers: 3 on the latest versions (`sapphi-red`, `yyx990803`, `vitebot`), 2 on the eligible versions (`yyx990803`, `vitebot`) |
| Adoption | `vite` 312,239,098 and `@vitejs/plugin-react` 154,735,749 npm downloads in 2026-12-01..07; 84,553 and 1,194 GitHub stars |
| Activity | `vite` 8.4.2 2026-12-08, repository pushed 2026-12-08; `@vitejs/plugin-react` 6.3.1 2026-12-02, repository pushed 2026-12-08; archived: no |
| Advisories | None affecting 8.3.7 or 8.4.2. `vite`: database 30 (2022 to 2026-12-01), repository 25 (2023 to 2026-11-26), all but one on the dev server (GHSA-64vr-g452-qvp3, 2024, built scripts, fixed in 5.4.6); the critical GHSA-p4f5-76q4-ffq7 (every line from 4.0.0; on 8.3, 8.3.0 to 8.3.6, fixed in 8.3.7) is only in the repository. `@vitejs/plugin-react`: none; its repository's 12 are all on `@vitejs/plugin-rsc` |
| Platforms | macOS, Windows, Linux; x64 and arm64: supported (native bindings published for all six) |
| Hard blocks | none |
| Yellow flags | none by the criteria; disclosures below (dev-server advisories, dev server against REQ-SEC-003) |
| Verdict | recommend with disclosure |

## Evaluation

### Provenance

- `vite` 8.3.7 and 8.4.2 and `@vitejs/plugin-react` 6.3.0 and 6.3.1 carry
  npm provenance attestations (`https://slsa.dev/provenance/v1`) and
  registry signatures.
- Install scripts: none in `vite` or `@vitejs/plugin-react` (build, test
  and `prepublishOnly` only), and none in `rolldown` or `lightningcss`,
  whose native code comes as one optional package per platform
  (`@rolldown/binding-*`, `lightningcss-*`).
- `fsevents` 2.3.3, an optional dependency of `vite` on macOS
  (`os: darwin`), declares `install: node-gyp rebuild`. Under npm 12 with
  `strict-allow-scripts=true` (research 7141-5 C16), an install script
  that `allowScripts` does not cover fails the install, so the scaffolding
  must list `fsevents` there. Whether Vite needs that script to run is
  unknown: the Phase 2 run on macOS (npm 11.16.0) only warned that no
  `allowScripts` entry covered it, and did not show whether it ran
  (section "Phase 2 result").
- `vite` 8.4 adds an optional Windows-only dependency,
  `napi-windows-process-start-time` 0.1.0 (MIT, repository
  `sapphi-red/napi-windows-process-start-time`, one npm maintainer, a Vite
  maintainer's personal account). It is not in 8.3.7. The pull request
  that moves to 8.4 discloses it as a yellow flag (personal account, sole
  maintainer).

### Versions and support

- Vite's release page: regular patches go to `vite@8.4`; "Important fixes
  and security patches are backported to vite@7.3 and vite@8.3"; security
  patches also reach 6.4 and 8.2. 8.3 is a supported line.
- 8.3.7's only fix is an update to Rolldown 1.2.18 (release notes); the
  GHSA-p4f5-76q4-ffq7 advisory says 8.3.7 relies on the fix in Rolldown
  1.2.17. 8.3.8 (2026-11-11, bug fixes only) is eligible from 2026-12-11;
  8.4.2 from 2027-01-07.
- `@vitejs/plugin-react` 6.3.1 (eligible 2027-01-01) changes one thing: it
  registers the refresh runtime for `server.fs.strict: 'extended'`, a Vite
  8.4 setting. 6.3.0 is enough for Vite 8.3.
- REQ-SEC-151 counts 30 days: `vite` 8.3.7 reaches it at
  2026-12-09T10:25Z and `@vitejs/plugin-react` 6.3.0 at
  2026-12-09T06:12Z.
- Pin `vite` 8.3.7 and `@vitejs/plugin-react` 6.3.0 exactly; the release
  page warns that TypeScript definitions may change between minors. Move
  to 8.4 when it is eligible, for `server.fs.strict: 'extended'`.
- Transitive versions are younger than 30 days today: `vite` 8.3.7's
  ranges `rolldown ~1.2.18` and `postcss ^8.5.32` resolve to 1.2.19
  (2026-11-11) and 8.5.34 (2026-11-27), and `@vitejs/plugin-react` 6.3.0's
  `@rolldown/pluginutils ^1.0.1` to 1.1.1 (2026-11-13). RFC-0008 v1.1
  answers RFI 8097-3-2: its `.npmrc` `min-release-age=30` "also governs
  transitive dependencies" ("Toolchain"). Each of those ranges holds a
  version at least 30 days old from 2026-12-09T10:25Z (`rolldown` 1.2.18,
  `postcss` 8.5.32, `@rolldown/pluginutils` 1.1.0), so npm can resolve
  them under that setting; computed from the registry's publish times,
  not run.
- Engines: both packages `node ^20.19.0 || >=22.12.0`; the guide says
  "Vite requires Node.js version 20.19+, 22.12+". viewsesh's Node 26
  (7141-5 section 3) meets it.
- Peers: every `vite` peer is optional (`peerDependenciesMeta`).
  `@vitejs/plugin-react` needs `vite ^8.0.0`; its other peers,
  `@rolldown/plugin-babel`, `babel-plugin-react-compiler` and
  `oxc-transform-react`, are optional (`peerDependenciesMeta`) and serve
  only the React Compiler (plugin README). viewsesh needs none of them.

### Advisories

GitHub Advisory Database, `gh api /advisories?ecosystem=npm&affects=<pkg>`
at 2026-12-09T00:55Z, and repository advisories, `gh api
repos/<owner>/<repo>/security-advisories` at the same time:

- `vite`, database: 30, published 2022-08-19 to 2026-12-01. Repository:
  25, published 2023-06-01 to 2026-11-26. Thirteen distinct advisories
  name Vite 8 versions and none affects 8.3.7 or 8.4.2: the twelve on
  stable releases are patched at or below 8.3.7, and GHSA-qppr-rxr4-jjq2
  affects only 8.4.0-beta.1. They concern the dev server:
  `server.fs.allow` and `server.fs.deny` bypasses, file reads through the
  dev server's WebSocket and optimized-deps maps, cross-origin script
  execution through custom middleware, and `launch-editor` (the dev
  server's open-in-editor handler).
- GHSA-p4f5-76q4-ffq7 (critical, CVE-2026-140097, published 2026-11-10): remote
  code execution through the `__vite-browser-external` virtual module, in 8.3.0
  to 8.3.6 (fixed in 8.3.7), 8.2.0 to 8.2.4 (8.2.5), 8.0.0 to 8.1.6 (8.1.7),
  7.0.0 to 7.3.7 (7.3.8) and 4.0.0 to 6.4.5 (6.4.6), and in `vite-plus` up to
  1.5.0 (the repository advisory, read with `gh api` at 2026-12-09T01:25Z by
  mission 7141-31-stack-eval). It affects only a dev server exposed to the
  network with `--host` or `server.host` (advisory page). The repository lists
  it; the database query did not return it, which confirms that both sources
  must be queried.
- `rolldown`, `lightningcss`, `tinyglobby`, `@rolldown/pluginutils`:
  none in the database. `postcss`: 7, all fixed at or below 8.5.23.
  `picomatch`: 3, fixed in 4.0.4 or withdrawn (GHSA-fc5q-39xc-vjpf,
  withdrawn 2026-11-18); Vite resolves 4.0.7.
- `@vitejs/plugin-react`: none in the database. The repository
  `vitejs/vite-plugin-react` lists 12 (2025-12-03 to 2026-12-01), all on
  `@vitejs/plugin-rsc`, which viewsesh does not install.

Verified: every Vite 8 advisory is a dev-server issue, and
production loads built files from `app://` with no dev server (REQ-SEC-004,
REQ-SEC-006). The dev server still runs on developer machines, which hold
the real corpus (D7141-029).

### Platforms

Vite is JavaScript; its native parts are Rolldown and Lightning CSS, each
published as one optional package per platform. Rolldown 1.2.18 has
bindings for macOS (`darwin-x64`, `darwin-arm64`), Linux (`linux-x64-gnu`,
`linux-arm64-gnu` and musl) and Windows (`win32-x64-msvc` and
`win32-arm64-msvc`); Lightning CSS 1.33.0 covers the same six. No Vite
page read states a platform list beyond the Node versions; Windows arm64
and Linux arm64 are unverified in practice.

### Fit with viewsesh

- Renderer build: one HTML entry built to static files that the `app://`
  handler serves (REQ-SEC-006). The CSP `script-src 'self'` (REQ-SEC-004)
  forbids inline scripts, so the built `index.html` must load its code
  from files only; the Phase 2 test checks the build output. The default
  `build.target` (`'baseline-widely-available'`: Chrome 111 and up) is
  below Electron 45's Chromium 156.
- Main, utility and preload bundles without electron-vite, three ways:
  - Electron Forge's Vite plugin builds them with one Vite config per
    target ([electron-forge.md](electron-forge.md)). Research 7141-4
    section 6.4 calls the plugin experimental; the Forge 8.0.1 release
    notes promote it to stable, under semver.
  - Plain Vite, one config per target: library mode (`build.lib`, with
    `formats` and `fileName`) and `build.rolldownOptions.external` for
    `electron` and the Node built-ins, or an SSR-oriented build
    (`build.ssr`). `vite build --watch` rebuilds on change. The Phase 2
    test builds a Node entry this way.
  - Electron-specific limits, such as the module format a sandboxed
    preload may use, are [electron.md](electron.md)'s.
- The dev server against RFC-0001: Vite's dev server serves the renderer
  over `http://localhost` with a WebSocket for hot reload. REQ-SEC-003
  cancels every request whose scheme is not `app:`, `data:` or `blob:`,
  and the CSP has `connect-src 'none'`, so a window that meets RFC-0001
  cannot load from the dev server. Either development builds also load
  `vite build --watch` output through `app://` (no dev server, no hot
  reload, none of the dev-server advisories), or RFC-0001 gains a
  development-flavour exception (REQ-STO-003 defines the flavours): RFI
  8097-3-1.
- If the dev server is used, the safe settings (server options page):
  - `server.host` stays at its default, `'localhost'`; never `--host`.
  - `server.allowedHosts` and `server.cors` are never `true` (the page
    marks both DANGER).
  - `server.fs.strict` stays at its default, `true`.
  - `server.fs.allow` defaults to the workspace root, which in a viewsesh
    checkout holds `.viewsesh-dev/` (the development library, REQ-STO-003)
    and `.scratch/`. Add both to `server.fs.deny`, keeping its default
    patterns, since a custom list replaces the defaults.
  - The deny list does not apply to the public directory, so no data goes
    in `publicDir`.
  - `server.fs.strict: 'extended'` exists only from Vite 8.4.
- Vitest 5.1.2 accepts `vite ^6.4.0 || ^7.0.0 || ^8.0.0` as a peer
  ([vitest.md](vitest.md)).
- TypeScript 7: Vite transforms TypeScript with the Oxc transformer
  (build options page), so the build runs no `tsc`; type checking stays a
  separate `tsc --noEmit`. Whether Vite's own type definitions check under
  TypeScript 7 is unknown.
- What it cannot do: package or sign the app (the packager's job).

### Install method

The scaffolding adds, as root or `apps/desktop` dev dependencies:

```sh
npm install --save-exact --save-dev vite@8.3.7 @vitejs/plugin-react@6.3.0
```

`allowScripts` in `package.json` must cover `fsevents` on macOS (allow or
deny). The Phase 2 run did not decide which (section "Phase 2 result").
RFC-0008 v1.1 ("Toolchain") lists only lefthook there, so until it also
covers `fsevents`, `npm ci` on macOS fails under REQ-BLD-015. No other
install script runs.

### Flags

No hard blocks and no yellow flags by the criteria: organization
publishers, three npm maintainers, 312 million weekly downloads, 84,553
stars, MIT, a release on 2026-12-08, and no advisory on 8.3.7 or 8.4.2.
Disclosures, in the criteria's format:

```text
I'd suggest Vite 8.3.7 with @vitejs/plugin-react 6.3.0 for this, but note:
- Vite has 30 advisories in the database and 25 in its repository since
  2022, all but one on the dev server or its editor launcher; none affects
  8.3.7 or 8.4.2, and the critical GHSA-p4f5-76q4-ffq7 is in the
  repository only
- the dev server serves over http://localhost, which RFC-0001 REQ-SEC-003
  and REQ-SEC-004 block in every window
- the latest, 8.4.2, is too new for REQ-SEC-151 until 2027-01-07, and the
  8.4 line adds an optional Windows dependency from a personal account
Want to proceed, or should I look for alternatives?
```

### Recommendation

Recommend with disclosure: `vite` 8.3.7 and `@vitejs/plugin-react` 6.3.0,
with the development renderer loaded from `vite build --watch` output
over `app://` unless the commander chooses a dev-server exception.
Against the ranked principles:

1. Official endorsement: the Vite organization's packages; RFC-0001 and
   7141-4 name Vite, and Electron Forge's Vite plugin builds on it.
2. Provenance and security: provenance attestations; no advisory on the
   pinned version; the advisory history is confined to the dev server,
   which production does not ship.
3. Latest stable: 8.4.2 is not eligible yet; 8.3 receives important fixes
   and security backports.
4. Cross-platform delivery: native bindings for all six targets.
5. Same upstream distribution: one npm package everywhere.
6. Automation: npm lockfile, Dependabot (7141-5 section 3).
7. Maintenance: patch releases usually every week (release page).
8. Build time: native Rolldown bundler; not measured here.

### Open questions

Raised with the session commander. RFI 8097-3-1 still needs his answer;
RFC-0008 v1.1 answers RFI 8097-3-2.

- RFI 8097-3-1: Vite's dev server (`http://localhost` and a WebSocket)
  cannot serve a window that meets REQ-SEC-003 and REQ-SEC-004. Suggested
  answer: development builds load `vite build --watch` output through
  `app://`, with no dev server and no hot reload; revisit only if the lost
  hot reload hurts.
- RFI 8097-3-2, answered by RFC-0008 v1.1 ("Toolchain"): `.npmrc` sets
  `min-release-age=30`, which "also governs transitive dependencies", not
  the 7 days suggested below. v1.0's text, kept as history: (the same
  question as RFI 8097-2-2 in
  [electron-forge.md](electron-forge.md), which also covers `overrides`
  targets): does REQ-SEC-151's 30-day rule apply to transitive versions?
  Suggested answer: to direct dependencies only, as worded ("adds or
  changes a dependency"), with npm `min-release-age=7` (research 7141-5
  section 3) and `npm audit` for transitive ones; RFC-0004 is amended to
  say so.

## Phase 2 test

Run after approval in an empty directory outside the repository, on macOS (and
in CI on Windows and Linux once scaffolded). First create five files.

`index.html`:

```html
<!doctype html>
<html><head><meta charset="utf-8"></head>
<body><div id="root"></div><script type="module" src="/main.jsx"></script></body></html>
```

`main.jsx`:

```jsx
import { createRoot } from 'react-dom/client'
createRoot(document.getElementById('root')).render(<pre>{'<b>text</b>'}</pre>)
```

`vite.config.mjs`:

```js
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
export default defineConfig({ base: './', plugins: [react()], build: { outDir: 'dist/renderer' } })
```

`vite.node.config.mjs` and its entry `main.mjs`:

```js
import { builtinModules } from 'node:module'
import { defineConfig } from 'vite'
export default defineConfig({
  build: {
    outDir: 'dist/main', emptyOutDir: true, minify: false,
    lib: { entry: 'main.mjs', formats: ['cjs'], fileName: () => 'main.cjs' },
    rolldownOptions: { external: ['electron', ...builtinModules, ...builtinModules.map((m) => 'node:' + m)] },
  },
})
```

```js
import { join } from 'node:path'
console.log(join('a', 'b'))
```

Then:

```sh
npm init -y
npm install --save-exact --save-dev vite@8.3.7 @vitejs/plugin-react@6.3.0
npm install --save-exact react@19.3.1 react-dom@19.3.1
npm ls --all vite rolldown @vitejs/plugin-react fsevents
npm audit
npm audit signatures
./node_modules/.bin/vite --version
./node_modules/.bin/vite build
grep -n "<script" dist/renderer/index.html
./node_modules/.bin/vite build --config vite.node.config.mjs
node dist/main/main.cjs
```

Expected result: `npm ls` shows `vite` 8.3.7 with `rolldown` 1.2.18 or
later within 1.2, and `@vitejs/plugin-react` 6.3.0; `npm audit` reports 0
vulnerabilities; `npm audit signatures` verifies every signature and
attestation; npm's output shows whether `fsevents`' install script ran or
was skipped; `vite --version` prints 8.3.7; both builds exit 0; every
`<script` line in `dist/renderer/index.html` has a `src` (no inline
script, as the `app://` CSP requires); `node dist/main/main.cjs` prints
`a/b` (`a\b` on Windows).

### Phase 2 result

Mission 7141-40 ran the test on 2026-12-09 at 02:21Z, on macOS arm64
(`vite/8.3.7 darwin-arm64 node-v26.3.1`) with npm 11.16.0. Every step
gave the expected result except the `fsevents` observation, which npm's
output did not show. Log: `.scratch/session-7141-40p2/vite.log` (commands
in `t-vite.sh`, same directory); the line numbers below are that log's.

- Installs: both `npm install` steps exited 0 with "found 0
  vulnerabilities" (lines 25-46). `npm ls` showed `vite` 8.3.7 with
  `rolldown` 1.2.19 and `fsevents` 2.3.3, and `@vitejs/plugin-react` 6.3.0
  (lines 47-55).
- `npm audit`: 0 vulnerabilities (lines 56-58). `npm audit signatures`:
  20 packages with verified registry signatures, 13 with verified
  attestations, exit 0 (lines 59-67).
- `vite --version` printed `vite/8.3.7` (line 69). The renderer build
  exited 0 (lines 71-81); `dist/renderer/index.html` has one `<script`
  line, which loads `./assets/index-Ckuwt28B.js` by `src`, so no inline
  script (lines 82-84). The Node build exited 0, and `node
  dist/main/main.cjs` printed `a/b` (lines 85-97).
- `fsevents`: the second `npm install` (React) printed `npm warn
  allow-scripts 1 package has install scripts not yet covered by
  allowScripts:` and `fsevents@2.3.3 (install: (install scripts
  present))`, then exited 0 (lines 42-46). The output does not show
  whether npm 11.16.0 ran or skipped the script: unknown. In the test
  directory the run left, `vite/node_modules/fsevents/` holds the
  prebuilt `fsevents.node` and no `binding.gyp` or `build/` directory, and
  its `package.json` declares no `install` script, while the registry
  metadata lists `install: node-gyp rebuild`. Inference, not shown by the
  output: npm 11.16 still runs install scripts by default, `allowScripts`
  being advisory (research 7141-5 C16), but the installed package has no
  `install` script to run and no `binding.gyp` to build from, so
  `fsevents.node` is the prebuilt binary the tarball ships. npm 12 with
  `strict-allow-scripts=true` was not run.
- Deviations from the commands above: 7141-40 ran them in a new directory
  under the repository's ignored `.scratch/`, not outside the repository;
  copied in the five files, written beforehand with the same content
  (`src-vite/`, lines 2-3); and set the package name with `npm pkg set
  name=phase2-vite` after `npm init -y` (lines 23-24).
- Not run: Windows and Linux.

## Sources

- <https://vite.dev/releases>, read with the chrome-devtools MCP,
  2026-12-09
- <https://vite.dev/config/server-options>, read with the chrome-devtools
  MCP, 2026-12-09
- <https://vite.dev/guide/build> (library mode, multi-page, rebuild on
  change, customizing the build), read with the chrome-devtools MCP,
  2026-12-09
- <https://vite.dev/config/build-options> (`build.target`, `build.ssr`,
  `build.rolldownOptions`, `build.modulePreload`), read with the
  chrome-devtools MCP, 2026-12-09
- <https://vite.dev/guide/> (Node.js requirement), read with the
  chrome-devtools MCP, 2026-12-09
- <https://github.com/vitejs/vite/security/advisories/GHSA-p4f5-76q4-ffq7>,
  read with the chrome-devtools MCP, 2026-12-09
- `packages/plugin-react/README.md` at the tag `plugin-react@6.3.0` of
  <https://github.com/vitejs/vite-plugin-react>, read with the
  chrome-devtools MCP, 2026-12-09
- `gh api repos/vitejs/vite/releases/tags/v8.3.7` and `v8.3.8`;
  `gh api "repos/vitejs/vite-plugin-react/releases?per_page=40"`,
  2026-12-09T01:00Z
- `npm view <pkg> time dist-tags` and `npm view <pkg>@<version> version
  license repository.url maintainers peerDependencies peerDependenciesMeta
  engines dependencies optionalDependencies scripts dist.attestations
  dist.signatures` for `vite`, `@vitejs/plugin-react`, `rolldown`,
  `@rolldown/pluginutils`, `lightningcss`, `postcss`, `picomatch`,
  `tinyglobby` and the React Compiler peers (probe `probe-ui.py`),
  2026-12-09T00:55Z
- `npm view rolldown@1.2.18 optionalDependencies scripts dependencies
  engines`, `npm view rolldown time`, `npm view lightningcss@1.33.0
  optionalDependencies`, `npm view fsevents@2.3.3 scripts os`,
  `npm view napi-windows-process-start-time@0.1`, 2026-12-09T01:00Z
- `npm view vitest@5.1.2 peerDependencies` (7141-31 metadata probe),
  2026-12-09T00:47Z
- `https://api.npmjs.org/downloads/point/last-week/<pkg>`,
  2026-12-09T00:55Z
- `gh api /advisories?ecosystem=npm&affects=<pkg>&per_page=100`;
  `gh api repos/vitejs/vite/security-advisories`,
  `gh api repos/vitejs/vite-plugin-react/security-advisories`,
  `gh api repos/<repo>`, 2026-12-09T00:55Z
- Research [7141-4](../../research/7141-4-stack-app-stack.md) section 6;
  [7141-5](../../research/7141-5-oss-devops-plan.md) C16 and section 3;
  [RFC-0001](../../../rfcs/0001-architecture.md)
- Mission 7141-40's Phase 2 run, in the session scratch
  `.scratch/session-7141-40p2/` (not committed): `vite.log`, `t-vite.sh`,
  `src-vite/`, the test directory `vite/` it left
  (`node_modules/fsevents/` and `package-lock.json`), and `npm-sbom.log`
  line 3 (`npm --version`: 11.16.0); read by mission 7141-42-record-fixes,
  2026-12-09T02:45Z
- `npm view fsevents@2.3.3 scripts gypfile dist.fileCount --json`,
  2026-12-09T02:45Z (mission 7141-42-record-fixes)
- `npm view rolldown time --json`,
  `npm view postcss@">=8.5.32" time --json` and
  `npm view @rolldown/pluginutils time --json`, 2026-12-09 (mission
  7141-42-record-fixes, delegate c324-17-ff-web)
- [RFC-0008](../../../rfcs/0008-repository-build-release.md) v1.1,
  "Toolchain"
