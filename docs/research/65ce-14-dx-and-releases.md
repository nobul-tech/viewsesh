# DX, development builds, release channels and a sources standard

**Intent**: **Purpose**: Record what developer experience (DX) means for
viewsesh, where projects define their development environment, development
builds and release channels and what practice they share, whether viewsesh
should ship a `dev` script, how the repository should store, index and cite
its sources, and how all of it fits the queued work, with RFIs. **Scope**:
Three delegates' findings of 2026-12-13 (developer environment and the
Electron and Vite development loop; release channels and general releases;
storing and citing sources), the repository at `origin/main` `8a736cd`, and
the proposals [RFC-0021](../../rfcs/0021-developer-experience-and-releases.md)
takes up. The pull-request lifecycle belongs to RFC-0016 (mission 65ce-12),
the harness engineering RFCs to mission 65ce-13 and Forge packaging to Wave
5F-6; they are linked, not repeated. **Audience**: The commander, who
decides, and the missions that write RFC-0021 and build what it requires.

v1.0 (2026-12-13), mission 65ce-14-dx-dev-environment-and-releases,
delegated by Session Commander 65ce, written by its delegate
65ce-14-4-write-note from the findings of delegates 65ce-14-1-research-dx-env
(web sources S1 to S31), 65ce-14-2-research-release-channels (S32 to S62)
and 65ce-14-3-research-sources-standard (S63 to S83); the repository files
and commands they and the author read are S84 to S115. It is the first
note written to the sources standard RFC-0021 proposes (section 6.9). No
independent verifier: each web source was read by its delegate in a real
browser; the author made no web reads and re-ran the repository checks
(S112, S113), which contradicted no repository fact the findings state.

Evidence, not instructions: this note records what the sources said on the
date read. What the project settles is in the decision log and the RFCs;
where this note disagrees with them, they win.

## 1. Summary

The commander's questions (session 65ce, 2026-12-13), answered in order:

- **What is DX?** The lived experience of developers and the friction they
  meet in daily work, reduced by research to three dimensions: feedback
  loops, cognitive load and flow state, measured by combining developers'
  perceptions with data from their systems (S1). Productivity has no single
  metric (S2). DORA ties delivery performance to capabilities that are DX
  levers: CI feedback within minutes, environments reproducible from version
  control and documentation quality (S3 to S5). viewsesh's developers are
  people and coding agents, so its DX includes agent DX: always-loaded
  context budgets and agent configuration under version control (S4;
  inference, section 3.1).
- **Where is this typically done?** The four Electron projects read keep
  the development loop in a how-to (a contributing guide or wiki) beside
  `package.json` scripts or a launcher, with per-OS prerequisites and a
  pinned Node version file; none specifies it in an RFC or ADR (S10 to S14).
  A specification appears only where the environment is itself a product
  (S9). Release channels live in each project's release-process documents
  and release tooling (S32 to S41). viewsesh specifies tested behaviour in
  RFCs (P12), so requirements go in RFC-0021 and a short how-to links them
  (section 3.4).
- **Best practice.** One bootstrap command and normalized script names,
  one pinned toolchain file read by people and CI, a frozen install, the
  same commands locally and in CI, development kept close to production,
  and a separate identity and data directory for development builds
  (sections 3 and 4). For releases: a ladder of channels fed by one
  integration branch, SemVer pre-releases, a separate identity for any
  pre-release channel that may change stored data, and short-lived static
  release toggles (section 5).
- **Development builds versus general releases.** viewsesh already tells
  them apart by build flavour (`release`, `dev`, `test`). A channel applies
  only to `release` builds that update: `stable` is the one v0.1 channel; a
  release candidate is a `release` build tagged `vX.Y.Z-rc.N`, published as
  a GitHub prerelease, installed by hand and offered the stable release; a
  "nightly" can only be an unsigned, updates-off workflow artifact; a beta
  channel is a v0.2 design, best as a side-by-side app (section 5).
- **Should we define and ship a dev script that runs the Vite builds plus
  `electron .`?** Yes: define `npm run dev` now in RFC-0021 and ship it in
  v0.1 with Wave 5F-5a's first runnable Electron host entry. It runs three
  `vite build --watch` processes and the pinned Electron on `apps/desktop`
  with the `dev` flavour, loading the renderer through `app://` with no dev
  server. Today it would have nothing to run (section 7).
- **How we store, index and cite sources.** Twelve `REQ-DOC` requirements
  in RFC-0021: a `## Sources` section with `S<n>` IDs and fixed fields,
  checks for undefined IDs, branch links, index rows and relative links,
  archive copies for RFCs and tool evaluations and a scheduled external
  link check in v0.1, and a `CITATION.cff` before the first general
  release (section 6.9).
- **How it fits the to-dos.** D65ce-018 (recorded by mission 65ce-11)
  removes the 2027-01-07 date gate on Wave 5F-6, so a `v0.1.0-rc.N`
  prerelease and `v0.1.0` can follow as soon as packaging, the update
  wiring, the release workflow's `publish` job, the manifest signing key
  and the v0.1 release checklist land; the `dev` script rides on Wave
  5F-5a and the sources checks on the Markdown cleanup (section 8).

## 2. Method and scope

- **Delegates.** Mission 65ce-14 launched three research delegates on
  2026-12-13: 65ce-14-1-research-dx-env (DX, the developer environment, the
  Electron and Vite loop; browser page 9), 65ce-14-2-research-release-channels
  (channels, pre-releases, updaters, beta programs; page 10) and
  65ce-14-3-research-sources-standard (citation practice, link rot, link
  checkers, quoting; page 11).
- **Reading.** Every web page was opened in Chrome DevTools MCP in the
  delegate's own tab (`pageId` on every call), its rendered text saved with
  `evaluate_script` to a snapshot in the session scratch directory and
  searched there. No `WebFetch` and no search summaries were used. Quotes
  are copied from those snapshots, at most one per source and under 15
  words; everything else is paraphrase.
- **Repository.** Facts come from `origin/main` at `8a736cd`, fetched
  2026-12-13, through `git show` and `git grep`, cited by path. The author
  re-ran the repository spot checks at `8a736cd` (S113) and the cited-by
  audit on `origin/main` at `41de637` (S112).
- **Unreadable.** Mozilla's ESR support article served a bot challenge
  that a 15-second wait did not clear (S62; S37 replaced it). The Harvard
  Law Review Forum paper on link rot served a bot challenge on both hosts,
  and its archive route was refused by the session's permission classifier
  (S72); its headline figure is cited only secondhand through S73. No bot
  check was bypassed. One Cloudflare check on S2 cleared on a second
  navigation a minute later; two guessed electron-vite URLs answered 404
  and the real page (S18) was found from the guide's navigation.
- **Out of scope.** The pull-request lifecycle, Definition of Done and
  delivery pipeline (RFC-0016, mission 65ce-12); the harness engineering
  RFCs (mission 65ce-13); Forge packaging itself (Wave 5F-6); any tool
  recommendation, which would need `/tool-eval`. electron-vite and lychee
  are described, not recommended; research 7141-4 keeps electron-vite only
  as a fallback with yellow flags, and D7141-069 approved Forge and Vite
  (S100).

## 3. Developer experience and the development environment

### 3.1 What DX means

- Research defines DevEx by developers' lived experience and its friction,
  shaped by more than 25 sociotechnical factors, and reduces it to feedback
  loops, cognitive load and flow state; feedback loops name build and test
  processes and environment setup as places to speed up (S1).
- SPACE gives productivity five dimensions (satisfaction and well-being,
  performance, activity, communication and collaboration, efficiency and
  flow) and warns against rewarding or penalizing by activity metrics alone
  (S2).
- DORA's capabilities that predict delivery performance include continuous
  integration, documentation quality, test automation, version control and
  small batches (S3). Version control should hold everything needed to
  provision any environment identically, agent configuration files and
  prompts included (S4). CI needs an automated build and a test suite that
  gives feedback within minutes; slower tests are run less often (S5).
- GitHub frames DX as the systems, process and culture around development,
  with consistency across environments and automation of tedious steps as
  benefits (S6).
- For viewsesh: the inner loop is edit, build, run, test (today
  `npm run check`, under 60 s per `AGENTS.md` "Commands", with no "run the
  app" step); the outer loop is PR checks, review and merge; cognitive load
  includes the always-loaded agent context that RFC-0005 and RFC-0014
  budget (S114). Treating agents as developers is this note's inference,
  supported by S4 putting agent configuration under reproducibility.

### 3.2 Where projects define the development environment and loop

| Project or source | Where the loop is written | Command to start a development build | Specification or how-to |
| ----------------- | ------------------------- | ------------------------------------ | ----------------------- |
| GitHub guidance (S7) | `CONTRIBUTING.md` in `.github/`, the root or `docs/` | not prescribed | how-to (content suggestions) |
| Scripts To Rule Them All (S8) | the `script/*` files, named by convention | `script/bootstrap`, then `script/server` | convention |
| Dev Containers (S9) | `.devcontainer/devcontainer.json` | the tool opens the container | specification |
| Electron itself (S10) | docs site, "Build Instructions" | `e init --bootstrap`, `e build`, `e start` | how-to over one tool |
| VS Code (S11) | wiki "How to Contribute" | `pnpm install`, `npm run watch`, `./scripts/code.sh` | how-to |
| GitHub Desktop (S12, S13) | `docs/contributing/setup.md` and per-OS pages | `npm ci`, `npm run build:dev`, `npm start` | how-to backed by `package.json` scripts |
| Signal Desktop (S14) | `CONTRIBUTING.md`, "Developer Setup" | `pnpm install`, `pnpm run generate`, `pnpm start` | how-to |
| viewsesh today (S97, S98) | `AGENTS.md` "Commands"; `CONTRIBUTING.md` defers to it; bootstrap is specified and tested (RFC-0008 REQ-BLD-071, 072 in `platforms.yml`) | none: bootstrap checks Node per `.node-version`, runs `npm ci` and the smoke test; nothing runs the app | requirements for bootstrap and checks; no development-run requirement or how-to |

All four Electron projects keep the loop in a how-to next to scripts or a
launcher, with per-OS prerequisites; VS Code, GitHub Desktop and Signal pin
Node with `.nvmrc` (S11, S12, S14). GitHub picks a contributing guide from
`.github/`, then the root, then `docs/`, and prescribes no
development-environment section (S7).

### 3.3 What makes an environment reproducible across macOS, Windows and Linux

- Everything needed to build is in version control, so environments are
  provisioned automatically and every dependency version is traceable (S4).
- One pinned toolchain file read by people and CI (S11, S12, S14);
  `actions/setup-node` reads `.nvmrc`, `.node-version` and others through
  `node-version-file` (S29). viewsesh pins `.node-version` 26.15.0,
  `packageManager` `npm@12.2.2` and `engines.node` `>=26` (S89, S113), and
  CI installs Node from the pinned archive checked by SHA-256 (S98).
- A frozen install: `npm ci` fails on a lockfile mismatch and never
  rewrites it (S28). `devEngines` with `onFail: error` stops `install`,
  `ci` and `run` on the wrong runtime or package manager, while `engines`
  only warns without `engine-strict` (S31).
- One bootstrap command and normalized script names (S8), the same
  commands locally and in CI (S5; Signal's `pnpm run ready` mirrors CI,
  S14). viewsesh has the bootstrap twins tested on three OSes and
  `npm run check` run by `lefthook` `pre-push` and CI (S97, S98, S114).
- Documented per-OS prerequisites and pitfalls: native toolchains, Python
  for `node-gyp`, Windows paths without spaces or non-ASCII profile names
  (S11, S12, S14).
- Containers as an option, not the default, for desktop apps: VS Code
  offers a dev container beside native instructions (S11); the
  specification makes the environment deterministic (S9). A GUI Electron
  app and a developer's local real corpus (D7141-014, D7141-029) both sit
  awkwardly in a container, so no source here argues for a viewsesh dev
  container now (inference).
- Keep development and production as similar as possible (S27).

### 3.4 Fit with viewsesh

Requirements for the development environment and loop belong in RFC-0021
(P12: requirement IDs for tested behaviour); a "Development" section of
`CONTRIBUTING.md`, where contributors look (S7), links them once
`npm run dev` ships in v0.1, and `AGENTS.md` "Commands" lists the command
then. Release-process facts stay in RFC-0008 and RFC-0010; RFC-0021 holds
the channel model and links to them. If RFC-0021 grows more detail than
contributors read, `lint:dupes` flags the repeated text.

## 4. Development builds in Electron and Vite

### 4.1 Dev server or `app://`

- The template default is a Vite dev server over `http://localhost`: the
  Forge Vite plugin (S16) and electron-vite (S18, S19) start one for the
  renderer and have the main process `loadURL` it, switching on a generated
  global (`MAIN_WINDOW_VITE_DEV_SERVER_URL`) or on `ELECTRON_RENDERER_URL`
  with `!app.isPackaged`. Main and preload are rebuilt and the app
  restarted (`rs` in `electron-forge start`, S15; `--watch` in
  electron-vite, S18). The dev server's safe defaults and its dangerous
  settings (`allowedHosts` or `cors` set to `true`) are in S22.
  electron-vite's conventional layout is `src/main`, `src/preload` and
  `src/renderer` with one config file, and preload scripts are sandboxed
  by default since Electron 20 (S17).
- In production, Forge loads packaged renderers from `file://` with
  `base: './'` (S16); electron-vite uses `loadFile`, and its `preview` runs
  the built app with no dev server (S18, S19).
- Electron's security checklist prefers a custom protocol to `file://`,
  wants the CSP as a response header (which `file://` cannot carry) and
  rejects plain HTTP for resources not shipped with the app (S24). viewsesh
  already chose the custom protocol: RFC-0001 REQ-SEC-003 cancels any
  request whose scheme is not `app:`, `data:` or `blob:`, REQ-SEC-004 sends
  the CSP with `connect-src 'none'` as a header on `app://`, and REQ-SEC-006
  serves only files inside the renderer directory (S86). A window that
  meets them cannot load from a dev server or open its hot-reload
  WebSocket, as the Vite record also states (S92).

### 4.2 Watch builds without a dev server

`vite build --watch` rebuilds bundled files on change with the Rolldown
watcher; a config change needs a restart of the command (S23). Two mature
Electron apps work this way: VS Code runs `npm run watch`, launches its
development build with a script and picks up changes with Reload Window
(S11); GitHub Desktop and Signal compile in the background and reload the
window (S12, S14). Signal keeps its one dev server behind an explicit
environment variable (S14). Electron's tutorial runs the `main` entry with
`"start": "electron ."` (S30); with the Forge layout `main` is
`.vite/build/main.js` (S16), so `electron .` in `apps/desktop` runs the
watch output once it exists. viewsesh's Vite configs already write
`.vite/build` (main, preload) and `.vite/renderer` (S96, S113).

Whether `electron-forge start` can run the Vite plugin without its dev
server is stated in neither S15 nor S16: unknown. Forge is not installed
on `main` to test it.

### 4.3 Flavours, not `app.isPackaged`

- Vite fixes `import.meta.env.MODE`, `DEV` and `PROD` at build time and
  keeps mode and `NODE_ENV` apart (S21); electron-vite maps `dev` to
  development and `build` or `preview` to production, with per-process
  `.env` prefixes (S20). GitHub Desktop selects development or production
  webpack configs by `NODE_ENV` and runs its scripts as TypeScript files
  (S13).
- `app.isPackaged` is Electron's documented switch between development and
  production (S25), and electron-vite uses it to choose the dev server
  (S18). It would misclassify viewsesh's packaged, unfused end-to-end
  build. RFC-0001 REQ-STO-003 embeds the flavour (`dev`, `test`,
  `release`) in the build instead (S86), and the code reads it as
  `BuildFlavour`: `hasForbiddenDebugSwitch` checks switches only for
  `release` (S93).

### 4.4 Fuses

Fuses are package-time toggles in the Electron binary (for example
`runAsNode`, `nodeOptions`, `nodeCliInspect`, `onlyLoadAppFromAsar`, ASAR
integrity), flipped before code signing (S26). An unpackaged `electron .`
run uses the stock binary with default fuses, so a development build
differs from a release in exactly those toggles, and Electron prints its
security warnings only in that unpackaged case (S24).

### 4.5 Separate data and identity

Signal's development build uses its own data directory and staging servers,
with `NODE_APP_INSTANCE` profiles (S14); VS Code's is a distinct "Code -
OSS" with its own icon (S11). viewsesh's REQ-STO-003 does the same for the
library: `VIEWSESH_DATA_DIR` when set, else `.viewsesh-dev/` under the
source root (S86). GitHub Desktop runs its end-to-end tests against
packaged and unpackaged production builds (S13); viewsesh's end-to-end
tests use an unfused build of the same commit (S99).

## 5. Release channels and general releases

### 5.1 How major projects define channels

| Project | Channels, least to most stable | Cadence | How a user gets a pre-release | Sources |
| ------- | ------------------------------ | ------- | ----------------------------- | ------- |
| Electron | nightly (separate npm package), alpha, beta, stable | major every 8 weeks: 4 weeks alpha, 4 weeks beta | npm versions with `-alpha.N`, `-beta.N`; nightlies as `electron-nightly` | S32, S33 |
| Chrome | Canary, Dev, Beta, Stable | Canary twice daily; Stable major every 4 weeks | separate installs, side by side, own user data | S34 |
| Firefox | Nightly, Beta (and Developer Edition), Release; ESR beside them | a release every 2 weeks from 2027; about 2 weeks Nightly, 3 weeks Beta | separate downloads; ESR a long-lived branch overlapping the previous one | S35, S36, S37 |
| VS Code | Insiders, Stable | Insiders daily | separate app, side by side | S38 |
| Rust | nightly, beta, stable | nightly daily; beta and stable every 6 weeks | `rustup` toolchains, per-project override | S39 |
| Node.js | Alpha (from v27), Current, Active LTS, Maintenance (to v26) | a major a year from v27 | versioned releases; Alpha not for production | S40, S41 |

Common traits (S32, S33, S34, S39, S41, S59): one integration branch feeds
nightly or canary builds automatically, and promotion is time-based (the
train); stabilization branches take only backported fixes and never merge
back; unfinished features ride the train behind flags that only the least
stable channel can turn on; pre-releases are SemVer pre-releases; support
covers few lines. Development builds (Canary, nightly, Insiders) are built
automatically, tested by automation only (S34), may break (S38), carry a
distinct identity or package (S33, S34, S38) and are opted into; general
releases are promoted, fully tested, versioned without a pre-release part
(S42) and are what default installs receive.

### 5.2 SemVer pre-releases

- A pre-release is the normal version, a hyphen and dot-separated
  identifiers; it signals instability (S42, item 9). Build metadata after
  `+` is ignored for precedence (item 10). Precedence compares major,
  minor and patch numerically; a pre-release sorts below its normal
  version; pre-release identifiers compare left to right, numeric ones
  numerically and below alphanumeric ones (item 11). `0.y.z` is initial
  development (item 4).
- RFC-0010 REQ-SEC-305 already requires a manifest version greater than
  the running one under SemVer 2.0.0 (S84), so item 11 governs channel
  moves: `0.1.0-rc.1` to `0.1.0` is an upgrade; `0.2.0-beta.1` to `0.1.3`
  is a downgrade and is refused.
- Identifiers should be `alpha`, `beta` or `rc`, a dot and a number
  (`-beta.2`): a non-numeric identifier compares in ASCII order, so
  `-beta11` sorts below `-beta2` (S42). release-please's `prerelease`
  strategy writes `-beta01`-style numbers (S52), so its output needs
  checking against this convention before a beta line is configured.

### 5.3 GitHub releases: prerelease and latest

- The release form has a pre-release box and a "Set as latest" box; left
  unset, GitHub assigns latest by semantic versioning (S43). The REST API
  has `prerelease` and `make_latest` (`true`, `false`, `legacy`); drafts
  and prereleases cannot be latest; `make_latest` defaults to true for a
  newly published release (S44).
- "Get the latest release" returns the most recent non-prerelease,
  non-draft release sorted by `created_at`, the date of the release's
  commit (S44). So `/releases/latest`, which RFC-0010's feed reads (S84),
  never points at a prerelease, and RFC-0010 states that v0.1 therefore
  has one channel (S84, lines 410 to 411; S113).
- With immutable releases on, assets and tag lock at publication but the
  pre-release and latest marks can still change (S43). RFC-0008 turns
  immutable releases on (S85).
- GitHub's documents describe latest selection three ways (the form by
  SemVer, the API by `created_at`, `legacy` by date and SemVer); RFC-0010
  sidesteps this by setting `make_latest` explicitly (S84). `release.yml`
  on `main` does not set it yet (S88).

### 5.4 Electron updaters and release-please

- `autoUpdater` has no channel option: Squirrel.Mac installs the version
  the server names, Squirrel.Windows reads a `RELEASES` file, and Electron
  names separate channels and percentage rollouts as reasons to run your
  own Squirrel-compatible server (S45, S46, S48). macOS updates need a
  signed app (S46). Current docs add per-entry `sha256`, `size` and a
  binary `delta` (S46, S48).
- Squirrel.Windows staged rollouts are percentage comments in `RELEASES`,
  raised by re-uploading it; a bad release is pulled and superseded by a
  higher version (S47).
- electron-builder and electron-updater (read only; not adopted,
  D7141-069): channels `latest`, `beta`, `alpha` follow the version suffix,
  and a channel's users also get the more stable ones (S49);
  `allowPrerelease` defaults to true when the running version has a
  pre-release part (S51); setting `channel` turns `allowDowngrade` on, and
  a signed manifest does not stop a downgrade (S49, S51);
  `stagingPercentage` sits inside the signed channel file, so each rollout
  change means re-signing, and staging sends an `x-user-staging-id` header
  (S50).
- release-please 17.11.2, the version RFC-0008 pins (S90): the
  `prerelease` strategy applies only when the manifest's `prerelease` is
  true (S52), and `prerelease: true` publishes pre-major (`0.x`) versions
  as GitHub prereleases (S53). viewsesh stays `0.x` until its first stable
  release (S85), so turning it on for the root package would hide every
  release from `/releases/latest` and leave RFC-0010 REQ-UPD-001 with
  nothing to read. This is read from the documentation; release-please was
  not run.
- Forge's GitHub publisher has a `prerelease` option (S61); viewsesh
  publishes through `release.yml`, not Forge (S88).

### 5.5 Beta programs of desktop apps

| App | Opt-in | Identity and data | Update path | Sources |
| --- | ------ | ----------------- | ----------- | ------- |
| GitHub Desktop | separate beta download per OS | separate beta builds (shared identity or data: not stated) | early builds; new features behind flags turned on for beta first | S54, S55, S56 |
| Signal Desktop | separate install; separate `apt` package | separate app, own data directory, no history carried over | in-app banner; leaving means deleting the beta and its data | S57 |
| Slack | an opt-in link moves the installed app to the beta channel | same app and data | the installed app gets beta builds first | S58 |
| Chrome, VS Code Insiders | separate download | separate app and user data | each channel updates itself | S34, S38 |

When a pre-release may change stored data, the projects give it its own
identity and data directory (S34, S38, S57). viewsesh's library migrates
forward only (RFC-0010 REQ-UPD-018, S84), which puts it in that group.

### 5.6 Feature flags with channels

- Release toggles let unfinished code ship turned off and decouple release
  from deployment; they should live days to weeks, be static and kept in
  source control, be tested in the production configuration, its fallback
  and all-on, and carry expiry dates or tests that fail after them (S59).
- Channels and flags complement each other: Rust gates unstable features
  to nightly (S39), Electron requires flags that separate old and new
  paths fully and are removed after release (S33), and GitHub Desktop
  ships features behind flags turned on for beta first (S55, S56).
- Canary and percentage rollouts depend on watching a cohort's metrics and
  are harder for installed software (S60). viewsesh has no usage
  telemetry (P4, D7141-024) and allows no network access but the update
  check (D7141-061), so only static, build-time toggles in a committed
  file fit it.

### 5.7 What the repository already says and does

- **Channels in the RFCs.** The latest release is the newest
  non-prerelease, non-draft release, and the release workflow sets
  `make_latest` explicitly; prereleases and drafts are never latest, so
  v0.1 has one channel; v0.2 plans delta
  packages, in-app attestation checks, staged rollouts and a beta channel,
  each by its own change to RFC-0010; electron-updater is rejected (S84,
  S113). Model mirror releases are prereleases, never latest (RFC-0008
  REQ-BLD-103); one SemVer version and `v<version>` tags for the
  repository (REQ-BLD-059); `0.x` until the first stable release, with
  release-please draft releases and forced tag creation (S85).
- **Build flavours.** The build identity holds `flavour` (`release`,
  `dev`, `test`); a release build fails on a dirty tree (REQ-BLD-028);
  `signedBuild` is false for development, test and unsigned release builds
  (REQ-BLD-120) (S85). Development and test builds use `VIEWSESH_DATA_DIR`
  or `.viewsesh-dev/` (REQ-STO-003, S86) and have updates off, except a
  test build given a test feed (RFC-0010 REQ-UPD-015, REQ-SEC-303, S84).
  `release.yml` builds identity with `--flavour release` (S88). A flavour
  is not a channel: channels apply only to `release` builds that update.
- **The signing constraint.** Manifests are signed only on the
  maintainer's machine, and keys never reach CI (REQ-SEC-311, D7141-090);
  release builds embed one manifest key (REQ-SEC-312); the key as a
  `release` environment secret is rejected (S84). `npm run release:sign`
  signs, notarizes and staples on the Mac and refuses to run when `CI` is
  set or off macOS (RFC-0008 REQ-BLD-122, 126, D7141-156); no workflow may
  hold Apple signing credentials (REQ-BLD-119) (S85, S87).
- **What follows.** A self-updating nightly is impossible under these
  decisions: it needs a Mac-signed manifest and, on macOS, a Mac-made
  signature and notarization, and Squirrel.Mac would not update an
  unsigned app anyway (S46). A nightly can only be an unsigned workflow
  artifact with updates off, like the `dev` and `test` flavours. A beta is
  feasible at the cost of a stable release (one `release:sign` per beta),
  with three design points for its v0.2 change: discovery, since
  `/releases/latest` skips prereleases (S44) and RFC-0010 rejects the REST
  API's 60-requests-an-hour limit (S84); identity and data, since a beta
  that migrates the library cannot hand it back (REQ-UPD-018); and
  leaving, which REQ-SEC-305 turns into waiting for stable to pass the
  beta's version unless the beta is a separate app (S57).
- **Release candidate in v0.1.** A prerelease tagged `v0.1.0-rc.N`, built
  and signed like a release, reads `/releases/latest` and is offered
  `v0.1.0` when it ships (S42, REQ-SEC-305); stable installs never see it
  (S44). It needs no new channel mechanism, only the release workflow's
  prerelease and latest marks.
- **Staged rollouts (v0.2 plan).** Squirrel's and electron-builder's
  rollouts edit the feed after publication (S47, S50). Immutable releases
  (S43) and a manifest signed per release (REQ-SEC-311) rule that out, and
  with no telemetry there is no cohort metric to gate it (S60). A
  percentage could only be decided on the client from fields fixed in the
  signed manifest, sending no identifier (REQ-SEC-302 allows no extra
  header): this note's inference, not a source's design (RFI 65ce-14-4).
- **Code today.** `release.yml` runs on tags `v*.*.*` and on dispatch;
  `tools/ci/src/release.ts`'s tag pattern accepts SemVer pre-releases, so
  `v0.1.0-rc.1` passes validation (S88, S113). Whether GitHub's `v*.*.*`
  tag filter matches a hyphenated tag is likely but was not verified. No
  step sets `prerelease` or `make_latest`; the `publish` job ends at
  rendering release notes. The root version is `0.0.0` and no
  release-please configuration file exists yet (S89).

### 5.8 D65ce-018 and the first general release

D65ce-018 (recorded by mission 65ce-11) approves every dependency Electron
Forge 8.0.1 resolves at install, so Wave 5F-6 (plan item 4) starts now
instead of on 2027-01-07. The first artifact of any channel then needs, in
order: 5F-6 packaging; Wave 5F-5a's update wiring (plan item 2); the
`publish` job of `release.yml`; the manifest signing key (plan item 6);
and the v0.1 release checklist (plan item 13, D65ce-017). None is
date-gated any more, so `v0.1.0`, and a `v0.1.0-rc.N` prerelease before
it, can follow as soon as they land (S91).

## 6. Storing, indexing and citing sources

### 6.1 How standards bodies and design processes handle references

- Only the standards body sets a format. RFC 7322 requires a references
  section holding entries only, one style used consistently, normative and
  informative lists ordered by tag, the most stable URI (dated where one
  exists, verified while editing) and never a URI alone (S63).
- Design-process templates give sources a place, not a format: Rust's
  "Prior art" (S64), PEP 12's closing "Footnotes" with inline links
  preferred (S65), MADR's "More Information" (S68). Kubernetes KEPs keep
  machine-readable metadata in `kep.yaml` and ask for permalinks at a
  commit SHA as test evidence (S66). Nygard's ADRs cite nothing but fix the
  ID discipline the repository follows: sequential IDs never reused,
  superseded records kept (S67).
- Sources live in the same repository and file as the design (S64 to S68),
  at its end (S63, S65), with page-level provenance (S65).
- viewsesh's `S<n>` tags in note 717a-5, RFC-0010 and the tool evaluations
  already match S63's tag-per-entry model; what the repository lacks is one
  style per document, stable URIs, never a URI alone, and a sources slot
  in `rfcs/TEMPLATE.md` (S107, S113).

### 6.2 Fields of a web citation and pages that change

- Fields: URL, author, title, website, publisher, publication date,
  locator, access date; for archived pages archive URL, archive date and
  URL status; an optional brief quote (S69, S70). Access date means the URL
  was checked and still supports the text, and is required when the page
  shows no date (S70).
- Changing pages: prefer persistent identifiers and permalinks; archive
  when citing; never delete a citation for a dead link; repair by moved
  URL, then the archive copy nearest the access date; mark `deviated` when
  the live page no longer supports the text; tag dead links with a date;
  say where you read it when secondhand (S69, S70).
- viewsesh needs two fields the wiki model lacks: how read (browser,
  `gh api`, `npm view`, a file at a commit), on which `web-sources.md` and
  the research index's verification practice rely, and the version or
  revision the page shows, as note 65ce-6 records (S106).

### 6.3 Link rot and its mitigation

- A quarter of pages seen from 2013 to 2023 were gone by October 2023, 38%
  of 2013 pages, and 54% of Wikipedia pages hold a dead reference link
  (S71). Perma.cc reports about 70% of legal-journal citation links no
  longer pointing to the same material (S73, secondhand for S72). S71
  counts only hard errors, so pages that changed under a citation come on
  top.
- Mitigations, in the sources' order: a stable or versioned identifier
  (S63, S69, S83: a GitHub permalink pins a commit); an archive copy made
  when citing (S69, S73, S74); access date and version recorded so a
  repair can pick the nearest snapshot (S69, S70, S75); a short quote that
  lets a reader re-find the passage (S69, S70); periodic checking with
  repair, never deletion (S69), helped by archive lookups (S75, S80).
- Services: Wayback Save Page Now is free, keeps no submitter IP address
  and saves one page at a time (S74), with an availability API for lookups
  (S75); Perma.cc is free only to academic institutions and courts (S73).
- Repository exposure (S111, approximate regex counts): 1,415 URL
  occurrences, 886 unique, in `docs/`, `rfcs/`, `agents/`, `AGENTS.md` and
  `README.md`; no archive copies; 28 GitHub URLs on a moving branch against
  7 pinned to a 40-hex SHA; 82 URLs with `/latest/` paths that move with
  releases.
- Archiving sends the URL to a third party, so only public pages qualify;
  URLs found in transcript text never do (D7141-029, P10).

### 6.4 Machine-readable citations

`CITATION.cff` (Citation File Format 1.2.0, YAML at the root) gives a
"Cite this repository" link with APA and BibTeX; Zenodo and Zotero reuse
it; its `references` key can list works the software builds on, with
`url` and `date-accessed` (S76, S77, S78). It tells others how to cite the
repository; no source read shows a software project using CFF, CSL-JSON
or BibTeX as the bibliography of its design documents, so CSL-JSON and
BibTeX were not researched. viewsesh has no `CITATION.cff`; note 7141-5
recommended one, and RFC-0008 leaves it to a separate governance change
(D717a-005) (S101, S85). The in-repository source list stays Markdown.

### 6.5 Link checking (facts only; any install needs `/tool-eval`)

| | lychee (S79, S80) | markdown-link-check (S81) |
| --- | --- | --- |
| Language, delivery | Rust; prebuilt binaries for Linux, macOS, Windows; GitHub Action; library | Node; npm package; Docker image |
| Inputs | Markdown, HTML, other formats, websites | Markdown |
| Offline mode | `--offline`: local files only, network blocked | none documented |
| Anchors | `--include-fragments` | none documented |
| Rate limits | 10 per host, 50 ms adaptive interval, 128 global, 3 retries, `GITHUB_TOKEN` | retry on 429 (2 retries, 60 s fallback), 10 s timeout |
| Cache | `.lycheecache`, `--max-cache-age` (1 day) | none documented |
| Archive help | `--suggest` with `--archive wayback` | none |
| Licence | MIT or Apache-2.0 | not read |
| Release seen | `lychee-v0.24.2` | v3.15.0 |

The repository has no link checker: nothing in `package.json`,
`.github/workflows/` or `tools/` checks links, and
`.markdownlint-cli2.jsonc` sets only MD013 and MD024 on top of the
defaults (S110). Checking relative links and anchors needs no network and
no new dependency, so a TypeScript check in `tools/md-lint/` fits
`npm run check` (D7141-058); an online run with a cache and per-host
limits fits a scheduled job (RFI 65ce-14-7).

### 6.6 Quoting

U.S. fair use is judged case by case on four factors; no fixed amount is
safe, and taking a work's "heart" can fail (S82). Wikipedia's citation
template allows only brief quotations (S70). The session's rule of one
quote per source, under 15 words, is therefore a project policy stricter
than any legal line, not a legal threshold; the standard says so and
leaves legal judgment to others (D7141-038). It agrees with P17 and
D7141-053, and a short quote helps a later reader re-find the passage
(S69).

### 6.7 Repository audit

| File | Sources heading | ID scheme | Fields per entry | Inline form | Gaps |
| ---- | --------------- | --------- | ---------------- | ----------- | ---- |
| `docs/research/7141-5-oss-devops-plan.md` (S101) | `## 12. Sources` | none in the list; inline IDs C2 to C24 | label, URL; `gh api` and `npm view` groups | `(C17)` | inline IDs resolve to no entry (no C1, C4 or C6); one access line for the whole list; no versions or archives; `vite.md` cites "7141-5 C16", inheriting the dangling ID |
| `docs/research/7141-61-search-research.md` (S102) | `## Sources` | none | topic table of bare URLs, some at tags | per-section "Read" lines; one reference-style link | no per-claim link; how read given once; `latest-v26.x` URLs move |
| `docs/research/717a-5-age-gated-dep-updates.md` (S103) | `## 9. Sources` (9.1 web, 9.2 repository at `fc359a6`) | `[S1]` to `[S34]` | publisher, title, scope, URLs | `[S1]` | date and how read only in the 9.1 heading; `raw.githubusercontent.com/.../main/` URLs; grouped entries; no archives; best ID discipline among the notes |
| `docs/research/65ce-7-pr-process.md` (S104) | `## 2. Method and sources` | none | `gh` commands with run IDs, transcripts by session, repository at `260b584` | `(SC L2025)`, `path:line`, run IDs | no web sources; transcripts are local, so a public reader cannot resolve them |
| `docs/engineering/tool-evaluations/electron-forge.md` (S99) | `## Sources` | `S1` to `S16` | command or URL, how read, UTC time per query | `(S7)` | `/latest/` URLs; no page versions; no archives; closest to a complete entry |
| `docs/engineering/tool-evaluations/vite.md` (S92) | `## Sources` | none | URL or command, how read and date per entry | none | cites the dangling "7141-5 C16"; untracked scratch files named as sources |
| `rfcs/0010-updates.md` (S84) | `## Sources` | `S1` to `S27` | URL; method for non-browser entries; who read some | `(S1)` | bare URLs without titles; one date for all; no versions or archives |
| `rfcs/0012-search.md` (S105) | `## Sources` | none; `S1` to `S8` in its text name spikes | prose: document, version, sections, date, who read | links to notes and decisions | `S<n>` means spikes here but sources elsewhere |

Beyond the sample (S106, S107, S108, S115): note 65ce-6's `## 10. Sources`
gives author, title, version and URL per entry with one read line, the
best web entries in the notes but without IDs; note 65ce-9 also uses
"Method and sources", 7141-12 "Sources added by this mission", and
7141-1, 7141-67 S6 and 7141-80 have no sources heading (their evidence is
the corpus and local probes); `rfcs/TEMPLATE.md` has no sources section
and 4 of 16 RFCs (0010, 0011, 0012, 0013) add one by hand; RFC-0000 names
area `DOC` and `rfcs/README.md` shows `REQ-DOC` with none yet; the
research index covered all 41 notes on `main` and states no citation
format.

### 6.8 What is required and enforced today

- `docs/AGENTS.md`, `research/` row: notes are dated, by named missions,
  indexed, read as evidence; keep every citation; another mission's
  findings only as a `Verification` section, corrections only as `Erratum`
  and `Since` markers; a new note's row in the same change (S108).
- `docs/research/README.md`, "How to read a note": a note records what
  one mission found on its date, with its sources (S108).
- The tool-evaluation README asks for sourced facts with no entry format;
  the doc-reviewer prompt reports research-note claims without a source
  under `NEEDS AUTHOR` and keeps every citation (S109).
- No entry format (fields, IDs, dates, how read, archives) is required
  anywhere, and nothing mechanical checks one: `tools/md-lint/src/` reads
  no sources section, ID or URL (S110). The only control is the
  doc-reviewer, a model review per changed file.
- The brief's assumption ("notes cite sources in a `Sources` section with
  URL, how read and date read, but no format is required and no check
  enforces it") is verified for the format and the check, and falsified in
  part for the rest: not every note has a `Sources` section, how read and
  date read are usually given once per list, 7141-61's entries are bare
  URLs, and 7141-5's inline IDs resolve to no entry.

### 6.9 The proposed standard

RFC-0021 proposes `REQ-DOC-001` to `012`; the RFC holds their wording,
EARS form, proof tags and failure actions. In short:

- v0.0: a `## Sources` section with `S<n>` IDs unique in the file in each
  research note, tool-evaluation record and RFC created or versioned after
  RFC-0021's acceptance that relies on an outside source (REQ-DOC-001);
  entry fields by kind: web, repository, command, transcript and
  unreadable (REQ-DOC-002, the form this note's section 10 follows); checks
  that fail on an undefined `S<n>` (REQ-DOC-003), a GitHub link on a branch
  (REQ-DOC-004), a note with no index row (REQ-DOC-007) and a broken
  relative link or anchor (REQ-DOC-009); at most one quote per source under
  15 words, a project policy (REQ-DOC-006); `S<n>` names sources only in
  new text, RFC-0012 keeping its spike names (REQ-DOC-011).
- v0.1: an archive copy, or `archive: none (<reason>)`, for each web entry
  of an RFC or tool-evaluation record, never for a URL found in transcript
  text (REQ-DOC-005); a cited-by check between notes and the files that
  link them (REQ-DOC-008); a scheduled external link check that opens or
  updates one issue for a dead or redirected link and edits no file
  (REQ-DOC-010); `CITATION.cff` before the first general release
  (REQ-DOC-012).
- The checks live in `tools/md-lint/` and run in `npm run check`; their
  legacy list exempts files that predate RFC-0021, which keep their form
  and take corrections only as `Erratum` and `Since` markers. The research
  index points to the standard from "How to read a note", and an accepted
  RFC-0021 adds a `## Sources` section to `rfcs/TEMPLATE.md`.
- A generated JSON index of every sources entry (14-3's option P9) is not
  proposed: the checks above need only each file's own section.

## 7. The `dev` script

**Answer: yes, define it now in RFC-0021 (REQ-DEV-001 to 007) and ship it
in v0.1 with Wave 5F-5a's first runnable Electron host entry (plan item
2).**

- **Why not now.** It has nothing to run: no file under `apps/desktop/`
  imports `electron`; `apps/desktop/src/main/index.ts` exports
  `bootstrapMainProcess` with injected Electron primitives and no
  `app.whenReady`, `BrowserWindow` or top-level call; and
  `apps/desktop/package.json` has no `main` field (S94, S95, S113). A
  script added today would start an Electron that opens no window. The
  root `package.json` has no `build`, `dev`, `start` or `package` script
  (S89, S113).
- **Design.** Three `vite build --watch` processes (main, preload,
  renderer) write `apps/desktop/.vite/`, then the pinned Electron starts on
  `apps/desktop` with the embedded `dev` flavour. The renderer loads only
  through `app://` under RFC-0001 REQ-SEC-003, 004 and 006, unchanged: no
  dev server and no `http://localhost`. A renderer change shows after a
  window reload; a main or preload change restarts Electron. The script is
  TypeScript run by Node, adds no dependency (Vite 8.3.7 and Electron
  45.6.2 are already development dependencies, S95) and runs on macOS,
  Windows and Linux.
- **Evidence.** It is the one loop that meets REQ-SEC-003, 004 and 006
  without a development exception (S24, S92); it matches VS Code's and
  GitHub Desktop's practice (S11, S12) and dev/prod parity (S27); it is
  the answer RFI 8097-3-1 suggests (S92; RFI 65ce-14-1). The library stays
  in the REQ-STO-003 development location (S86), and the build is told
  apart by its flavour, not `app.isPackaged` (section 4.3).
- **Feedback-loop measure.** `--timings` prints the time to the first
  window and each rebuild's duration, the DX feedback loop of S1, judged
  on the commander's Mac only (D7141-149).
- **Forge.** No conflict with D65ce-018 and Wave 5F-6: RFC-0008's script
  contract names behaviour, not a tool. `electron-forge start` runs the
  renderer from a Vite dev server over `http` (S15, S16), which
  REQ-SEC-003 and 004 block, so `dev` keeps its own watch path and Forge
  serves `package` and `make`. If Forge later proves able to start without
  its dev server (unknown, section 4.2), `dev` may switch to it with no
  change to the requirements.
- **Cost if wrong.** If the lost hot module replacement hurts, a later
  RFC-0021 change can add a `dev`-flavour-only, opt-in dev server in
  Signal's manner (S14) with S22's safe settings. If the commander wants
  the script now (RFI 65ce-14-2), it is one small script added with 5F-5a
  either way.
- **Also proposed by 14-1, not in RFC-0021 v1.0.** Time from clone to a
  running development build as a second DX measure; `devEngines` with
  `onFail: error` (S31), not verified on npm 12.2.2 (section 9.2).

## 8. Fit with queued work

Plan items are those of the session 65ce work plan draft, which mission
65ce-11 commits as `docs/plans/65ce-work-plan.md` (S91).

| Work | Target | Trigger | Owner | Plan item |
| ---- | ------ | ------- | ----- | --------- |
| RFC-0021 accepted, then RFC-0008 (REQ-BLD-140 to 159) and RFC-0010 (REQ-UPD-020 to 029) cross-links | v0.0 | PR review closes (RFI 65ce-14-8) | mission 65ce-14 | new item |
| `npm run dev` with its tests (REQ-DEV-001 to 006), a "Development" section in `CONTRIBUTING.md`, the `AGENTS.md` "Commands" row | v0.1 | Wave 5F-5a's first runnable host entry | Wave 5F-5a mission | joins 2 |
| Check that only `release.yml` publishes releases or `viewsesh-update.json` (REQ-DEV-007) | v0.1 | with RFC-0021's acceptance | next build-tools mission | new item |
| Release workflow sets `prerelease` and `make_latest` by tag; pre-release identifiers checked (REQ-DEV-020, 023) | v0.1 | `release.yml`'s `publish` job | Wave 5F-6 or release mission | joins 4 |
| release-please `prerelease` guard while below `1.0.0` (REQ-DEV-021) | v0.1 | the first release-please configuration | release mission | new item |
| Update precedence property test, release candidate to stable (REQ-DEV-022) | v0.1 | 5F-5a's update wiring | Wave 5F-5a mission | joins 2 |
| `v0.1.0-rc.N` prerelease installed by hand on each platform and offered `v0.1.0` | v0.1 | items 2, 4, 6 and the `publish` job land (D65ce-018) | session commander | joins 13 (release checklist) |
| `CITATION.cff` with a key check (REQ-DOC-012) | v0.1 | before the first general release | release mission | joins 13 |
| Sources checks in `tools/md-lint/` (REQ-DOC-001 to 004, 006, 007, 009) and the `rfcs/TEMPLATE.md` sources section | v0.0 | RFC-0021 accepted | Markdown tooling mission | joins 7 |
| Cited-by check (REQ-DOC-008) and archive copies (REQ-DOC-005) | v0.1 | after the v0.0 checks | Markdown tooling mission | joins 7 |
| Scheduled external link check (REQ-DOC-010) | v0.1 | after the v0.0 checks | maintenance | joins 1 (scheduled maintenance) |
| Beta channel as a side-by-side app (REQ-DEV-024) in RFC-0010's v0.2 change | v0.2 | v0.2 planning | v0.2 RFC mission | new item |
| Staged rollouts re-decided (RFI 65ce-14-4) | v0.2 | RFC-0010's v0.2 change | v0.2 RFC mission | new item |
| RFI 8097-3-1 recorded as answered in the Vite record | v0.0 | RFI 65ce-14-1 answered | mission 65ce-14 | new item |

## 9. Recommendations and RFIs

### 9.1 RFIs

- **RFI 65ce-14-1: Answer RFI 8097-3-1 with watch builds through
  `app://`?** The Vite record's open RFI asks how development builds load
  the renderer (S92). Proposed answer: "development builds load
  `vite build --watch` output through `app://`, no dev server, no hot
  module replacement". Suggest: yes (REQ-SEC-003, 004 and 006 hold without
  an exception; VS Code and GitHub Desktop work this way, S11, S12).
- **RFI 65ce-14-2: Ship `npm run dev` with Wave 5F-5a, not now?** Nothing
  can run today (section 7). Suggest: yes, ship it with Wave 5F-5a's first
  runnable host entry in v0.1.
- **RFI 65ce-14-3: Make the v0.2 beta channel a side-by-side app?** The
  alternative is the same app switched to a beta feed (S58). Suggest:
  side-by-side, with its own name, app ID, data and library (library
  migrations are forward-only, REQ-UPD-018, and REQ-SEC-305 forbids moving
  back to stable; S34, S38, S57).
- **RFI 65ce-14-4: Drop or redesign RFC-0010's v0.2 staged rollouts?**
  They cannot work by editing the feed: releases are immutable, each
  manifest is signed per release and there is no telemetry (section 5.7).
  Suggest: drop them from RFC-0010's v0.2 plan, or replace them with a
  client-side hold-back decided from signed-manifest fields that sends no
  identifier; decide in RFC-0010's v0.2 change.
- **RFI 65ce-14-5: Reserve `S<n>` for sources in all new text
  (REQ-DOC-011)?** RFC-0012 uses `S1` to `S8` for spikes and keeps them
  (section 6.7). Suggest: yes.
- **RFI 65ce-14-6: Send cited public URLs to the Internet Archive
  (REQ-DOC-005)?** Archive copies send each URL to a third party (S74).
  Suggest: yes, in v0.1, public pages only, never URLs found in
  transcripts (D7141-029).
- **RFI 65ce-14-7: Check links with TypeScript in `tools/md-lint/` rather
  than adopt lychee?** Offline in `npm run check`, online on a schedule
  (section 6.5). Suggest: yes (no new dependency; revisit with
  `/tool-eval` if the check grows).
- **RFI 65ce-14-8: Accept RFC-0021 under D7141-071 after its design review
  and compliance pass?** Recorded by the Session Commander. Suggest:
  accept once PR review closes, then amend RFC-0008 (REQ-BLD-140 to 159)
  and RFC-0010 (REQ-UPD-020 to 029) cross-links in the same mission.

### 9.2 Observations for later missions

- **Forge's Vite plugin status.** The Forge docs page still calls Vite
  support experimental as of 7.5.0 and was "Last updated 3 months ago"
  (S16); the Vite record says Forge 8.0.1's release notes promote it to
  stable (S92). The 8.0.1 notes were not re-read.
- **`devEngines`.** npm 12's `devEngines` could fail `npm ci` and
  `npm run` on the wrong Node or package manager directly (S31); viewsesh
  relies on bootstrap's Node check and `engines`. Not verified on npm
  12.2.2.
- **Dangling IDs.** Note 7141-5's inline `C<n>` IDs resolve to no entry,
  and the Vite record inherits "7141-5 C16" (S101, S92). REQ-DOC-003's
  legacy list exempts both; a fix would be a `Since` marker in each.
- **Feature flags.** 14-2 proposed static release toggles in one committed
  file, each with owner and expiry and a test that fails after it (S33,
  S56, S59). RFC-0021 v1.0 rejects remote or dynamic flags and leaves
  static toggles keyed by build flavour open, with no requirement; one fits
  a later RFC-0021 or RFC-0008 change once a feature needs it.
- **Delta updates.** Electron's `autoUpdater` and Squirrel.Mac now document
  `sha256`, `size` and binary `delta` entries (S46, S48), relevant to
  RFC-0010's v0.2 delta packages and its electron-updater alternative.
- **release-please `make-latest`.** The option arrives in 17.12.0 and is
  not needed with draft releases (S90).

## 10. Sources

Entries follow the REQ-DOC-002 fields RFC-0021 proposes. "Browser" means
Chrome DevTools MCP in the delegate's own tab, rendered page text saved by
`evaluate_script`. Each web entry names the delegate's findings ID (14-1
`D<n>`, 14-2 `R<n>` or `U<n>`, 14-3 `C<n>`). No archive copies were made:
REQ-DOC-005 asks them of RFCs and tool-evaluation records from v0.1, and
this note made no new web reads.

### Core sources

The 24 top-ranked sources, each delegate's top 8 in its own order.

| Rank | Area | Source | Why |
| ---- | ---- | ------ | --- |
| 1 | Environment | S24 | Electron's security checklist decides the development loop: custom protocol over `file://`, CSP header, no plain HTTP |
| 2 | Environment | S16 | The approved toolchain's Vite plugin: `.vite/build`, the renderer base and the dev-server switch viewsesh overrides |
| 3 | Environment | S11 | The closest mature precedent: watch build, launcher script, Reload Window, distinct development identity, no dev server |
| 4 | Environment | S1 | The research definition of DX and its three dimensions |
| 5 | Environment | S21 | Vite's build-time mode semantics, apart from `NODE_ENV` |
| 6 | Environment | S14 | A dev server gated behind a variable, separate development data, a CI-like local gate |
| 7 | Environment | S12, S13 | A TypeScript-scripted development and production split, with end-to-end tests on both |
| 8 | Environment | S8 | The de facto names for bootstrap, setup, server, test and CI commands |
| 1 | Releases | S44 | `prerelease`, `make_latest` and what `/releases/latest` returns, the ground RFC-0010's feed stands on |
| 2 | Releases | S42 | Pre-release syntax and precedence decide every channel move under REQ-SEC-305 |
| 3 | Releases | S48 | The feed, not the client, decides versions, rollouts and channels |
| 4 | Releases | S45 | Electron's update options; channels and rollouts belong to the update server |
| 5 | Releases | S39 | The clearest account of the train model and nightly-only feature flags |
| 6 | Releases | S59 | The standard taxonomy of feature flags, with static configuration and carrying cost |
| 7 | Releases | S49, S51 | A worked Electron channel design and its downgrade hazard under signed manifests |
| 8 | Releases | S53 | The pinned release tool's prerelease behaviour, including the `0.x` trap |
| 1 | Sources | S70 | The fullest field set for a web citation that survives page change |
| 2 | Sources | S63 | A standards body's reference rules: one style, stable dated URIs, never a URI alone |
| 3 | Sources | S69 | Consistency, saying where you read it, and repair instead of deletion |
| 4 | Sources | S71 | The measured size of link rot |
| 5 | Sources | S80 | Offline, cached, rate-limited and archive-aware link checking |
| 6 | Sources | S83 | How to pin a repository citation to a commit |
| 7 | Sources | S74 | The free archive step for cited pages |
| 8 | Sources | S82 | Why quotes stay short and no word count is a legal safe harbour |

### 10.1 Developer experience and environment (14-1)

- `S1` Abi Noda, Margaret-Anne Storey, Nicole Forsgren, Michaela Greiler;
  ACM Queue. *DevEx: What Actually Drives Productivity*. Queue vol. 21
  no. 2, 2023-05-03.
  <https://queue.acm.org/detail.cfm?id=3595878> (served at
  <https://queue.acm.org/doi/10.1145/3595878>). Read 2026-12-13, browser
  (D1). Quote: "Developer experience encompasses how developers feel about,
  think about, and value their work."
- `S2` Nicole Forsgren, Margaret-Anne Storey, Chandra Maddila, Thomas
  Zimmermann, Brian Houck, Jenna Butler; ACM Queue. *The SPACE of
  Developer Productivity*. Queue vol. 19 no. 1, 2021-03-06.
  <https://queue.acm.org/detail.cfm?id=3454124> (served at
  <https://queue.acm.org/doi/10.1145/3454122.3454124>). Read 2026-12-13,
  browser, after a Cloudflare check cleared on a second navigation (D2).
- `S3` DORA (Google Cloud). *Capabilities: Catalog*. Not versioned.
  <https://dora.dev/capabilities/>. Read 2026-12-13, browser (D3).
- `S4` DORA. *Capabilities: Version control*. Not versioned.
  <https://dora.dev/capabilities/version-control/>. Read 2026-12-13,
  browser (D4).
- `S5` DORA. *Capabilities: Continuous integration*. Not versioned.
  <https://dora.dev/capabilities/continuous-integration/>. Read
  2026-12-13, browser (D5).
- `S6` Gwen Davis; The GitHub Blog. *Developer experience: What is it and
  why should you care?* 2023-06-08, updated 2023-09-12.
  <https://github.blog/enterprise-software/collaboration/developer-experience-what-is-it-and-why-should-you-care/>.
  Read 2026-12-13, browser (D6).
- `S7` GitHub Docs. *Setting guidelines for repository contributors*. Not
  versioned.
  <https://docs.github.com/en/communities/setting-up-your-project-for-healthy-contributions/setting-guidelines-for-repository-contributors>.
  Read 2026-12-13, browser (D7).
- `S8` GitHub, `github/scripts-to-rule-them-all`. *Scripts To Rule Them
  All* (README). Branch `main`, last commit `2e68071` (2021-06-14).
  <https://github.com/github/scripts-to-rule-them-all>. Read 2026-12-13,
  browser (D8). Quote: "your contributors only need to know the pattern".
- `S9` containers.dev. *Development Container Specification*. Not
  versioned on the page. <https://containers.dev/implementors/spec/>. Read
  2026-12-13, browser (D9).
- `S10` Electron. *Build Instructions*. Docs "latest" as served.
  <https://www.electronjs.org/docs/latest/development/build-instructions-gn>.
  Read 2026-12-13, browser (D10).
- `S11` Microsoft, `microsoft/vscode` wiki. *How to Contribute*. 295
  revisions, last edited 2026-11-25T01:22:17Z.
  <https://github.com/microsoft/vscode/wiki/How-to-Contribute>. Read
  2026-12-13, browser (D11).
- `S12` GitHub Desktop, `desktop/desktop`. *Development Environment Setup*
  (`docs/contributing/setup.md`). Branch `development` at commit
  `a8f9eea5177bf3bb0456d6b65b6563498c408bd3`.
  <https://github.com/desktop/desktop/blob/development/docs/contributing/setup.md>.
  Read 2026-12-13, browser (D12).
- `S13` GitHub Desktop, `desktop/desktop`. `package.json` scripts. Commit
  `a8f9eea`.
  <https://raw.githubusercontent.com/desktop/desktop/a8f9eea5177bf3bb0456d6b65b6563498c408bd3/package.json>.
  Read 2026-12-13, browser, `scripts` object returned by
  `evaluate_script` (D13).
- `S14` Signal, `signalapp/Signal-Desktop`. *Contributor Guidelines*
  (`CONTRIBUTING.md`). Branch `main` at commit
  `e68b9d81a68c01b618a9c4d8a67e798bd58a3746`.
  <https://github.com/signalapp/Signal-Desktop/blob/main/CONTRIBUTING.md>.
  Read 2026-12-13, browser (D14).
- `S15` Electron Forge. *CLI*. Not versioned on the page.
  <https://www.electronforge.io/cli>. Read 2026-12-13, browser (D15).
- `S16` Electron Forge. *Vite Plugin*. "Last updated 3 months ago".
  <https://www.electronforge.io/config/plugins/vite>. Read 2026-12-13,
  browser (D16).
- `S17` electron-vite. *Development*. Not versioned.
  <https://electron-vite.org/guide/dev>. Read 2026-12-13, browser (D17).
- `S18` electron-vite. *HMR and Hot Reloading*. Not versioned.
  <https://electron-vite.org/guide/hmr-and-hot-reloading>. Read
  2026-12-13, browser (D18).
- `S19` electron-vite. *Command Line Interface*. Not versioned.
  <https://electron-vite.org/guide/cli>. Read 2026-12-13, browser (D19).
- `S20` electron-vite. *Env Variables and Modes*. Not versioned.
  <https://electron-vite.org/guide/env-and-mode>. Read 2026-12-13, browser
  (D20).
- `S21` Vite. *Env Variables and Modes*. Docs site v8.4.2 (viewsesh pins
  8.3.7). <https://vite.dev/guide/env-and-mode>. Read 2026-12-13, browser
  (D21). Quote: "NODE_ENV (process.env.NODE_ENV) and modes are two
  different concepts".
- `S22` Vite. *Server Options*. Docs v8.4.2.
  <https://vite.dev/config/server-options>. Read 2026-12-13, browser (D22).
- `S23` Vite. *Building for Production* ("Rebuild on Files Changes"). Docs
  v8.4.2. <https://vite.dev/guide/build>. Read 2026-12-13, browser (D23).
- `S24` Electron. *Security* (checklist). Docs "latest" as served.
  <https://www.electronjs.org/docs/latest/tutorial/security>. Read
  2026-12-13, browser (D24). Quote: "You should serve local pages from a
  custom protocol instead of the file:// protocol."
- `S25` Electron. *app* API (`app.isPackaged`, `app.getAppPath`). Docs
  "latest". <https://www.electronjs.org/docs/latest/api/app>. Read
  2026-12-13, browser, two sections returned by `evaluate_script` (D25).
  Quote: "this property can be used to distinguish development and
  production environments."
- `S26` Electron. *Electron Fuses*. Docs "latest".
  <https://www.electronjs.org/docs/latest/tutorial/fuses>. Read
  2026-12-13, browser (D26).
- `S27` Adam Wiggins and others, The Twelve-Factor App. *X. Dev/prod
  parity*. Not versioned. <https://12factor.net/dev-prod-parity>. Read
  2026-12-13, browser (D27). Quote: "Keep development, staging, and
  production as similar as possible".
- `S28` npm Docs. *npm-ci*. npm 12.2.3 (Latest).
  <https://docs.npmjs.com/cli/commands/npm-ci> (served at
  `/cli/v12/commands/npm-ci/`). Read 2026-12-13, browser (D28).
- `S29` GitHub, `actions/setup-node`. `docs/advanced-usage.md`, "Node
  version file". Branch `main` at commit
  `387287a7d32bdc8b6ab6db35e67b89becb1ef1b0`.
  <https://github.com/actions/setup-node/blob/main/docs/advanced-usage.md>.
  Read 2026-12-13, browser, section returned by `evaluate_script` (D29).
- `S30` Electron. *Building your First App*. Docs "latest".
  <https://www.electronjs.org/docs/latest/tutorial/tutorial-first-app>.
  Read 2026-12-13, browser (D30).
- `S31` npm Docs. *package.json* (`engines`, `devEngines`). npm 12.2.3
  (Latest).
  <https://docs.npmjs.com/cli/configuring-npm/package-json> (served at
  `/cli/v12/...`). Read 2026-12-13, browser (D31).

### 10.2 Release channels (14-2)

- `S32` Electron project (OpenJS). *Electron Releases*. Docs "latest", no
  version shown.
  <https://www.electronjs.org/docs/latest/tutorial/electron-timelines>.
  Read 2026-12-13, browser (R1). Quote: "a four-week alpha phase and a
  four-week beta phase".
- `S33` Electron project. *Electron Versioning*. Docs "latest".
  <https://www.electronjs.org/docs/latest/tutorial/electron-versioning>.
  Read 2026-12-13, browser (R2). Quote: "Unstable nightly releases of main
  are released under the electron-nightly package on npm."
- `S34` The Chromium Projects. *Chrome Release Channels*. No version shown.
  <https://www.chromium.org/getting-involved/chrome-release-channels/>
  (redirected from `/dev-channel/`). Read 2026-12-13, browser (R3). Quote:
  "All channels may be run in parallel".
- `S35` Mozilla. *Download and test future releases of Firefox*. No
  version shown. <https://www.firefox.com/en-US/channel/desktop/>
  (redirected from mozilla.org). Read 2026-12-13, browser (R4). Quote:
  "Firefox Nightly will update approximately once or twice a day".
- `S36` Mozilla Release Management. *Firefox Release Calendar*. Schedule
  as of 2026-12-13. <https://whattrainisitnow.com/calendar/>. Read
  2026-12-13, browser (R5).
- `S37` Mozilla Release Management. *Firefox ESR schedule*. ESR 153.9.0
  current. <https://whattrainisitnow.com/release/?version=esr>. Read
  2026-12-13, browser (R6).
- `S38` Microsoft. *Download Visual Studio Code Insiders*. No version
  shown. <https://code.visualstudio.com/insiders/>. Read 2026-12-13,
  browser (R7). Quote: "Runs next to the Stable build, so you can use
  either."
- `S39` The Rust Programming Language book. *Appendix G: How Rust is Made
  and "Nightly Rust"*. No version shown.
  <https://doc.rust-lang.org/book/appendix-07-nightly-rust.html>. Read
  2026-12-13, browser (R8). Quote: "you should never have to fear
  upgrading to a new version of stable Rust".
- `S40` Node.js project (OpenJS). *Node.js Releases*. Table as of
  2026-12-13 (v27 Alpha, v26 LTS).
  <https://nodejs.org/en/about/previous-releases>. Read 2026-12-13,
  browser (R9).
- `S41` Node.js Release Working Group. *nodejs/Release* README. Branch
  `main`, commit not shown.
  <https://github.com/nodejs/Release/blob/main/README.md>. Read
  2026-12-13, browser (R10). Quote: "They are intended for library authors
  and CI pipelines, not for production use."
- `S42` Tom Preston-Werner, semver.org. *Semantic Versioning 2.0.0*.
  Version 2.0.0. <https://semver.org/spec/v2.0.0.html>. Read 2026-12-13,
  browser (R11). Quote: "Pre-release versions have a lower precedence than
  the associated normal version."
- `S43` GitHub Docs. *Managing releases in a repository*. No version
  shown.
  <https://docs.github.com/en/repositories/releasing-projects-on-github/managing-releases-in-a-repository>.
  Read 2026-12-13, browser (R12). Quote: "the latest release label will
  automatically be assigned based on semantic versioning".
- `S44` GitHub Docs. *REST API endpoints for releases*. API version
  2026-03-10. <https://docs.github.com/en/rest/releases/releases>. Read
  2026-12-13, browser (R13). Quote: "Drafts and prereleases cannot be set
  as latest."
- `S45` Electron project. *Updating Applications*. Docs "latest".
  <https://www.electronjs.org/docs/latest/tutorial/updates>. Read
  2026-12-13, browser (R14). Quote: "distribute your app through separate
  release channels".
- `S46` Electron project. *autoUpdater*. Docs "latest".
  <https://www.electronjs.org/docs/latest/api/auto-updater>. Read
  2026-12-13, browser (R15). Quote: "Your application must be signed for
  automatic updates on macOS."
- `S47` Squirrel project. *Staged Rollouts* (Squirrel.Windows docs).
  Branch `develop`, commit not shown.
  <https://github.com/Squirrel/Squirrel.Windows/blob/develop/docs/using/staged-rollouts.md>.
  Read 2026-12-13, browser (R16).
- `S48` Squirrel project. *Squirrel.Mac* README. Branch `main` (redirected
  from `master`), commit not shown.
  <https://github.com/Squirrel/Squirrel.Mac/blob/main/README.md>. Read
  2026-12-13, browser (R17). Quote: "Squirrel updates to the version your
  server tells it to."
- `S49` electron-builder. *Release Using Channels*. Unversioned docs site.
  <https://www.electron.build/docs/tutorials/release-using-channels/>.
  Read 2026-12-13, browser (R18). Quote: "a signed update manifest does not
  stop a downgrade."
- `S50` electron-builder. *Auto Update*. Unversioned docs site.
  <https://www.electron.build/docs/features/auto-update/>. Read
  2026-12-13, browser (R19).
- `S51` electron-builder (electron-updater API). *Abstract Class:
  AppUpdater*. Unversioned docs site.
  <https://www.electron.build/docs/api/electron-updater.Class.AppUpdater>.
  Read 2026-12-13, browser (R20).
- `S52` Google, `googleapis/release-please`. *Customizing release-please*.
  Tag `v17.11.2`.
  <https://github.com/googleapis/release-please/blob/v17.11.2/docs/customizing.md>.
  Read 2026-12-13, browser (R21).
- `S53` Google, `googleapis/release-please`. *Manifest Driven
  release-please*. Tag `v17.11.2`.
  <https://github.com/googleapis/release-please/blob/v17.11.2/docs/manifest-releaser.md>.
  Read 2026-12-13, browser (R22). Quote: "create those as "Prerelease"
  releases that have pre-major or prerelease versions."
- `S54` GitHub, `desktop/desktop`. *GitHub Desktop* README. Branch
  `development`, commit not shown.
  <https://github.com/desktop/desktop/blob/development/README.md>. Read
  2026-12-13, browser (R23).
- `S55` GitHub, `desktop/desktop`. *Release Planning*. Branch
  `development`, commit not shown.
  <https://github.com/desktop/desktop/blob/development/docs/process/release-planning.md>.
  Read 2026-12-13, browser (R24). Quote: "Pull requests for new features
  should leverage feature flags".
- `S56` GitHub, `desktop/desktop`. *Feature Flagging*. Branch
  `development`, commit not shown.
  <https://github.com/desktop/desktop/blob/development/docs/technical/feature-flagging.md>.
  Read 2026-12-13, browser (R25).
- `S57` Signal support. *Signal Beta*. No version shown.
  <https://support.signal.org/hc/en-us/articles/360007318471-Signal-Beta>.
  Read 2026-12-13, browser (R26). Quote: "separate from the production
  version of Signal Desktop".
- `S58` Slack. *Slack for Mac Beta*. Beta 4.53.304 named.
  <https://slack.com/downloads/mac?channel=beta> (redirected from
  `/beta/desktop`). Read 2026-12-13, browser (R27). Quote: "simply opt into
  the Beta release channel with the link below".
- `S59` Pete Hodgson, on martinfowler.com. *Feature Toggles (aka Feature
  Flags)*. 2017-10-09.
  <https://martinfowler.com/articles/feature-toggles.html>. Read
  2026-12-13, browser (R28). Quote: "Savvy teams view their Feature
  Toggles as inventory which comes with a carrying cost".
- `S60` Danilo Sato, on martinfowler.com. *Canary Release*. 2014-06-25.
  <https://martinfowler.com/bliki/CanaryRelease.html>. Read 2026-12-13,
  browser (R29). Quote: "you have less control over when the upgrade to
  the new version happens".
- `S61` Electron Forge. *GitHub publisher*. No version shown.
  <https://www.electronforge.io/config/publishers/github>. Read
  2026-12-13, browser (R30).
- `S62` Unreadable. Mozilla Support. *Switch to Firefox Extended Support
  Release (ESR)*.
  <https://support.mozilla.org/en-US/kb/switch-to-firefox-extended-support-release-esr>.
  Tried 2026-12-13, browser: the page served a "Client Challenge" bot
  check and a 15-second wait for the article timed out; not bypassed, not
  cited as read; S37 replaced it (U1).

### 10.3 Storing and citing sources (14-3)

- `S63` H. Flanagan, S. Ginoza; RFC Editor (IAB stream). *RFC 7322, RFC
  Style Guide*, section 4.8.6 "References Section". September 2014.
  <https://www.rfc-editor.org/rfc/rfc7322.html>. Read 2026-12-13, browser
  (C1). Quote: "Note that URIs may not be the sole information provided for
  a reference entry."
- `S64` Rust project, `rust-lang/rfcs`. *0000-template.md*. Branch head on
  2026-12-13 (`master` redirects to `main`), no version shown.
  <https://github.com/rust-lang/rfcs/blob/master/0000-template.md>. Read
  2026-12-13, browser (C2).
- `S65` D. Goodger, B. Warsaw, B. Cannon; Python Software Foundation. *PEP
  12, Sample reStructuredText PEP Template*. Active, created 2002-08-05;
  page last modified 2026-03-04 18:59:10 UTC.
  <https://peps.python.org/pep-0012/>. Read 2026-12-13, browser (C3).
- `S66` Kubernetes, `kubernetes/enhancements`. KEP template
  `keps/NNNN-kep-template/README.md`. Branch `master` on 2026-12-13.
  <https://raw.githubusercontent.com/kubernetes/enhancements/master/keps/NNNN-kep-template/README.md>.
  Read 2026-12-13, browser on the raw file, since the rendered view showed
  only 5,292 of 32,574 characters (C4).
- `S67` Michael Nygard, Cognitect blog. *Documenting Architecture
  Decisions*. 2011-11-15.
  <https://www.cognitect.com/blog/2011/11/15/documenting-architecture-decisions>.
  Read 2026-12-13, browser (C5).
- `S68` MADR project, `adr/madr`. `template/adr-template.md`. Branch
  `main` on 2026-12-13.
  <https://raw.githubusercontent.com/adr/madr/main/template/adr-template.md>.
  Read 2026-12-13, browser on the raw file (C6).
- `S69` Wikipedia editors. *Wikipedia:Citing sources* (WP:CITEWEB,
  WP:CITEVAR, WP:SAYWHERE, WP:DEADREF, text-source integrity). Last edited
  2026-11-24. <https://en.wikipedia.org/wiki/Wikipedia:Citing_sources>.
  Read 2026-12-13, browser (C7).
- `S70` Wikipedia editors. *Template:Cite web* (documentation). Template
  page last edited 2016-12-05; the transcluded documentation's date not
  captured. <https://en.wikipedia.org/wiki/Template:Cite_web>. Read
  2026-12-13, browser (C8). Quote: "found to be working and to support the
  text being cited".
- `S71` A. Chapekis, S. Bestvater, E. Remy, G. Rivero; Pew Research Center
  (Data Labs). *When Online Content Disappears*. 2024-05-17.
  <https://www.pewresearch.org/data-labs/2024/05/17/when-online-content-disappears/>.
  Read 2026-12-13, browser (C9). Quote: "38% of webpages that existed in
  2013 are no longer accessible a decade later".
- `S72` Unreadable. J. Zittrain, K. Albert, L. Lessig. *Perma: Scoping and
  Addressing the Problem of Link and Reference Rot in Legal Citations*, 127
  Harv. L. Rev. F. 176 (2014).
  <https://harvardlawreview.org/forum/vol-127/perma-scoping-and-addressing-the-problem-of-link-and-reference-rot-in-legal-citations/>;
  also tried <https://papers.ssrn.com/sol3/papers.cfm?abstract_id=2329161>.
  Tried 2026-12-13, browser: both hosts served a Cloudflare bot challenge
  after one reload each, and a Wayback Machine copy was refused by the
  session's permission classifier; not cited as read (C10).
- `S73` Harvard Law School Library (Library Innovation Lab). *About
  Perma.cc*. No date shown. <https://perma.cc/about>. Read 2026-12-13,
  browser (C11). Quote: "approximately 70% of all links in citations
  published between 1999 and 2011".
- `S74` Internet Archive Help Center. *Save Pages in the Wayback Machine*.
  No date shown.
  <https://help.archive.org/help/save-pages-in-the-wayback-machine/>. Read
  2026-12-13, browser (C12).
- `S75` Internet Archive. *Wayback Machine APIs*. Updated 2013-09-24.
  <https://archive.org/help/wayback_api.php>. Read 2026-12-13, browser
  (C13).
- `S76` GitHub Docs. *About CITATION files*. No date shown.
  <https://docs.github.com/en/repositories/managing-your-repositorys-settings-and-features/customizing-your-repository/about-citation-files>.
  Read 2026-12-13, browser (C14).
- `S77` CFF project, `citation-file-format`. *Citation File Format* (home
  page). No date shown. <https://citation-file-format.github.io/>. Read
  2026-12-13, browser (C15).
- `S78` CFF project. *Guide to Citation File Format schema version 1.2.0*
  (`schema-guide.md`). Schema 1.2.0, branch `main`.
  <https://raw.githubusercontent.com/citation-file-format/citation-file-format/main/schema-guide.md>.
  Read 2026-12-13, browser on the raw file (C16).
- `S79` lycheeverse (M. Endler and 125 other contributors). *lychee*
  README. Latest release `lychee-v0.24.2`, 63 releases.
  <https://github.com/lycheeverse/lychee>. Read 2026-12-13, browser (C17).
- `S80` lychee docs. *Command-Line Flags*. No version shown.
  <https://lychee.cli.rs/guides/cli/>. Read 2026-12-13, browser (C18).
- `S81` T. Cort and 58 contributors, `tcort/markdown-link-check`. README.
  Latest release v3.15.0, 28 releases.
  <https://github.com/tcort/markdown-link-check>. Read 2026-12-13, browser
  (C19).
- `S82` U.S. Copyright Office. *Fair Use Index* (home page, "About Fair
  Use"). Index last updated November 2026.
  <https://www.copyright.gov/fair-use/>. Read 2026-12-13, browser (C20).
  Quote: "no formula to ensure that a predetermined percentage or amount of
  a work".
- `S83` GitHub Docs. *Getting permanent links to files*. No date shown.
  <https://docs.github.com/en/repositories/working-with-files/using-files/getting-permanent-links-to-files>.
  Read 2026-12-13, browser (C21).

### 10.4 Repository files and commands

Repository files at `8a736cd` unless stated, read with `git show` and
`git grep` on 2026-12-13.

- `S84` `rfcs/0010-updates.md` v1.9: Feed, Versions, Signing keys,
  Process, requirements, Alternatives, Unresolved questions (14-2 R31).
- `S85` `rfcs/0008-repository-build-release.md`: versions and releases
  requirements, Build identity, Versions and changelog, Release artifacts,
  Naming conventions, settings (14-2 R32).
- `S86` `rfcs/0001-architecture.md`: REQ-STO-003 (line 380) and
  REQ-SEC-003, 004 and 006 (lines 583 to 601) (14-2 R33, 14-1).
- `S87` `docs/decisions.md`: D7141-061, 069, 090, 094, 122, 156 (14-2
  R34).
- `S88` `.github/workflows/release.yml`, `.github/release-config.json` and
  `tools/ci/src/release.ts` (14-2 R35).
- `S89` `package.json` (root): version `0.0.0`, `packageManager`, scripts
  (14-2 R36, 14-1 A3).
- `S90` `docs/engineering/tool-evaluations/release-please.md`, line 100
  (14-2 R37).
- `S91` Session 65ce work plan draft,
  `.scratch/session-00401494-29b9-4f51-a7ad-c2526cd165ce/65ce-work-plan-draft.md`
  v1.0 (untracked; mission 65ce-11 commits it as
  `docs/plans/65ce-work-plan.md`), "Queued" items (14-2 R38).
- `S92` `docs/engineering/tool-evaluations/vite.md`: "Fit with viewsesh",
  "Open questions" (RFI 8097-3-1), "Sources" (14-1, 14-3).
- `S93` `apps/desktop/src/main/security.ts`, line 47
  (`hasForbiddenDebugSwitch`) (14-1).
- `S94` `apps/desktop/src/main/index.ts` (`bootstrapMainProcess`) (14-1
  A2).
- `S95` `apps/desktop/package.json`: development dependencies `electron`
  45.6.2 and `vite` 8.3.7, no `main` field (14-1 A1, A2).
- `S96` `apps/desktop/vite.main.config.mts`, `vite.preload.config.mts`,
  `vite.renderer.config.mts`: `outDir` (14-1 A4).
- `S97` `AGENTS.md` "Commands", `CONTRIBUTING.md` and `.node-version`
  (14-1).
- `S98` `.github/workflows/ci.yml` (header: Node install checked by
  SHA-256) and `.github/workflows/platforms.yml` (bootstrap on three OSes)
  (14-1).
- `S99` `docs/engineering/tool-evaluations/electron-forge.md` (14-1, 14-3).
- `S100` `docs/research/7141-4-stack-app-stack.md` (electron-vite kept as a
  fallback with yellow flags) (14-1 ruling R5).
- `S101` `docs/research/7141-5-oss-devops-plan.md` (14-3 audit).
- `S102` `docs/research/7141-61-search-research.md` (14-3 audit).
- `S103` `docs/research/717a-5-age-gated-dep-updates.md` (14-3 audit).
- `S104` `docs/research/65ce-7-pr-process.md` (14-3 audit).
- `S105` `rfcs/0012-search.md`, "Sources" (14-3 audit).
- `S106` `docs/research/65ce-6-hidden-characters.md`, section 10 (14-3
  audit).
- `S107` `rfcs/TEMPLATE.md`, `rfcs/0000-rfc-process.md` and
  `rfcs/README.md` (14-3 audit).
- `S108` `docs/research/README.md` and `docs/AGENTS.md` (14-3 audit).
- `S109` `docs/engineering/tool-evaluations/README.md` and
  `agents/prompts/doc-reviewer.md` (14-3 audit).
- `S110` `tools/md-lint/src/`, `package.json`, `.github/workflows/` and
  `.markdownlint-cli2.jsonc`, searched with
  `git grep -i "sources|citation|link-?check|lychee|markdown-link"` (14-3
  audit).
- `S111` Command: 14-3's scratch script `url-stats.sh`, regex counts of
  URLs in `docs/`, `rfcs/`, `agents/`, `AGENTS.md` and `README.md` on
  `origin/main` `8a736cd`; UTC time not recorded.
- `S112` Command: `bash 65ce-14-citedby-audit.sh` (mission 65ce-14's
  cited-by audit, in the session scratch directory) on `origin/main`
  `41de637`, 2026-12-14T00:03:45Z.
- `S113` Command: `bash 65ce-14-4-spotcheck.sh` (this note's spot check of
  the repository facts in sections 4, 5 and 7, in the session scratch
  directory) at `8a736cd`, 2026-12-14T00:03:47Z.
- `S114` `rfcs/0005-agent-harness.md` and `rfcs/0014-harness-evaluation.md`
  (context budgets) and `.claude/rules/build.md` (BLD-5) (14-1).
- `S115` Notes `docs/research/65ce-9-maintenance.md`,
  `7141-12-critic-gaps.md`, `7141-1-cc-format-claude-code-format.md`,
  `7141-67-s6-corpus-counts.md` and `7141-80-cursor-context.md`, sources
  headings only (14-3 audit).
