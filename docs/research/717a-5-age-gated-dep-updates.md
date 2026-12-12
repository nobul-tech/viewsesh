# 30-day age-gated dependency and toolchain pin automation for viewsesh

**Intent**: **Purpose**: Research how viewsesh can automate and enforce
30-day age-gated updates (`REQ-SEC-151`, `D7141-070`, `D7141-080`, `D7141-094`,
`D7141-117`) across every pinned asset class, audit existing RFCs and
repository artifacts against live 2026 ecosystem behavior, and propose concrete,
version-targeted RFC amendments (`D717a-005`) with actionable failure
conditions (`D40ff-008`), server-side RBAC boundaries (`D717a-002`), and
cross-harness parity (`D717a-003`). **Scope**: Repository and RFC audit at
`fc359a6`, live primary-source verification of Dependabot, npm 12, Renovate,
advisory APIs, upstream runtime/CLI release feeds, and GitHub App mechanics,
plus target architecture and RFC amendment proposals. Settled project rules
remain in [docs/decisions.md](../decisions.md) and [rfcs/](../../rfcs/README.md)
until amended by pull request. **Audience**: The commander, Session Commander
`717a`, and follow-up RFC and implementation missions.

v1.4 (2026-12-12), doc review `2435-8-doc-reviewer-note`: harmonized
`RFC-0008` amendment rows from `REQ-BLD-1xx` to `REQ-BLD-117+`, aligned
`b8fb38b` notes (past tense in baseline callout, `RFC-0008` v1.19 scope in
section 6.1, `viewsesh-bot[bot]` PR #69 in section 5.3, and 3 vs 4
devDependencies in RFI-3), and added missing `[S28]` citations in sections 1.1,
5.2, and 6.2 (no finding changed). v1.3 (2026-12-12): aligned
`actionlint`/`gitleaks` 5-platform `tool-pins.json` entries to `v0.0` Wave 1,
updated follow-up `RFC-0008` IDs to `REQ-BLD-117+` after PR #71 (`3f1e784`)
allocated `REQ-BLD-116`, added owner and 7-day deadline to the `pins.yml`
overdue alert (`D7141-152`), and noted PRs #69-#72 merging through `b8fb38b`.
v1.2 (2026-12-12), doc review `2435-5-doc-reviewer-note`: wrapped lines to 80
columns (MD013), renumbered section 3.2 (MD029), split table `<br>` bullets
into rows (MD033), wrapped bare URLs in angle brackets (MD034), normalized
headings and ASCII punctuation, and fixed `[S8]`/`[S10]`/`[S26]`/`[S31]`
citations (no finding changed). v1.1 (2026-12-12): corrected the four refuted
claims (V3, V12, V13, V51) and three precision items (V10, V25, V35) from
independent verification `2435-4-fact-verifier` (50 confirmed / 4 refuted / 1
unverifiable) and added [section 10](#10-verification). v1.0 (2026-12-12),
mission `717a-5-age-gated-dep-research` (synthesizing parallel delegates
`2435-1-repo-rfc-audit`, `2435-2-web-dependabot-npm`, and
`2435-3-web-renovate-upstreams`). Repository baseline: `origin/main` commit
`fc359a6`. All external web pages were read directly in a real browser
(`chrome-devtools-mcp`) on `2026-12-12`; GitHub REST API JSON payloads were
verified via authenticated `gh api`; local npm behavior was probed in an
isolated temporary directory under `Node.js v26.15.0` and `npm 11.21.3`
alongside live `npm/cli` `v12.2.2` and `v12.2.3` source inspection.

> **Parallel-mission baseline note (`fc359a6`)**: Two sibling missions were
> landing changes concurrently with this research and were not yet on disk at
> `fc359a6`: `717a-1-bot-authors` (adding `viewsesh-bot[bot]` with
> `"merge_app": true` to `.github/bot-authors.json`) and
> `717a-2-decisions-allow-rules` (recording `D717a-001` through `D717a-007` in
> `docs/decisions.md`, including `D717a-002` server-side RBAC, `D717a-003`
> harness parity, and `D717a-005` explicit `v0.0`/`v0.1`/`v0.2` version
> targets). Recommendations below honor those decisions while citing exact
> on-disk lines at `fc359a6`. Since the `fc359a6` audit, PRs #69-#72 merged to
> `main` (through `b8fb38b`), landing `viewsesh-bot[bot]`, `tools/md-lint`,
> `D717a-001` through `D717a-007` (allocating `REQ-BLD-116`), and
> `RFC-0011`/`RFC-0012` updates.

Confidence labels: **verified** = observed directly in repository files at
`fc359a6`, live upstream source/APIs, or local empirical probes on
`2026-12-12`; **documented** = stated verbatim in official vendor docs read in
a real browser on `2026-12-12`; **inferred** = reasoned directly from verified
facts; **unknown** = open pending commander decision. Bracketed keys
(`[S1]`, `[S2]`, ...) refer to [section 9](#9-sources).

## 1. Executive summary and architectural verdict

1. **Keep Dependabot plus custom TypeScript `ci:pin-bump` (`pins.yml`) and
   fail-closed `ci:dependency-gate` (`pr.yml`); do not adopt Renovate.** Live
   inspection of Renovate 42+ docs and source (`[S17]`-`[S24]`) shows four
   disqualifying gaps for viewsesh: (a) `lockFileMaintenance` has no timestamp
   checking and Renovate silently retries `npm` without `--before` on
   `ETARGET`; (b) `vulnerabilityAlerts` clashes with `.npmrc`
   `min-release-age=30` (causing artifact errors because Renovate has no npm
   exclude override); (c) Renovate's `python-version` datasource lacks release
   timestamps and its `github-actions` manager defaults to force-push-vulnerable
   `github-tags` (`committedDate`); and (d) Renovate cannot natively fetch
   multi-platform `SHASUMS256.txt`/`*_checksums.txt` hashes, extract Node's
   bundled SQLite version, or update structured records without privileged
   `postUpgradeTasks` executing custom code under Renovate's write token.
   Renovate OSS is also AGPL-3.0-only while Mend's hosted App is closed-source
   SaaS (`[S17]`-`[S19]`). Any future reconsideration requires a Phase 2
   `/tool-eval` (`P13`, `D7141-009`).
2. **Amend `RFC-0008` and `RFC-0004` (plus targeted sync edits in `RFC-0001`,
   `RFC-0005`, `RFC-0007`, `RFC-0012`, `RFC-0014`, `RFC-0015`) rather than
   creating a new `RFC-0016` (recommended).** `D7141-094` explicitly assigns
   the automated pin-bump rule to `RFC-0008`. Section 6 weighs extracting a
   dedicated `RFC-0016` (`RFC-0008` is already 2,639 lines) and recommends
   amending `RFC-0008` + `RFC-0004` to preserve single-source authority unless
   the commander decides to supersede `D7141-094`'s placement.
3. **Replace `--min-release-age=0` plus manual `overrides` with
   `--min-release-age-exclude=<pkg>` (already in pinned `npm@12.2.2`).**
   Source inspection of `npm/cli` `v12.2.2` (`[S9]`, `[S10]`) and an isolated
   5-case local probe confirm `npm@12.2.2` already ships
   `min-release-age-exclude`, which exempts only the named security-fixed
   package while enforcing 30-day age on every transitive dependency.
4. **Decouple machine-checked current pins from human Markdown evaluation
   prose.** Today `REQ-BLD-094` forces `pin-bump` to edit
   `docs/engineering/tool-evaluations/*.md`, which deadlocks against
   `REQ-HRN-016` / `REQ-PRC-011` doc review, risks `markdownlint` MD013 breaks,
   and relies on brittle `text.includes(...)` checks in `pins.ts`. Meanwhile
   `docs/engineering/tool-evaluations/README.md` uses human display names
   instead of exact npm package names or Action `owner/repo` strings, breaking
   `RFC-0008` line 1652's Dependabot lookup. Moving live pin metadata and
   package-to-record mappings into a single machine-validated JSON manifest
   fixes all three defects at once.
5. **Keep `ci:dependency-gate` as the sole authoritative security boundary.**
   Live `dependabot-core` source inspection (`[S5]`-`[S8]`) proved that
   Dependabot's `github-actions` cooldown uses author-forgable git
   `%(creatordate:iso)` on tag-backed SHA pins and fails open on errors, while
   Dependabot's npm security updater injects global `--min-release-age=0`,
   allowing unrelated transitive dependencies under 30 days old into security
   PRs.

### 1.1 Resolved open unknowns from `RFC-0008`

| Unknown in `RFC-0008` / brief | Verified answer (`2026-12-12`) | Confidence | Source |
| ----------------------------- | ------------------------------ | ---------- | ------ |
| Does `npm ci` (or synced `npm install`) enforce `.npmrc` `min-release-age=30` on already-locked `<30d` packages? (`RFC-0008` L1143-1146) | **No.** `ci.js` loads the virtual lockfile tree; valid locked edges never call `#fetchManifest`, and `reify.js` never checks `before`/`minReleaseAge`. Confirmed by `npm/cli` `v12.2.2` source and 5-case isolated probe (`minimatch@11.0.12`). | verified | `[S9]`, `[S10]`, local probe |
| Does `.npmrc` `min-release-age=30` block Dependabot security updates? (`RFC-0008` L1230-1232) | **No.** `NpmLockfileUpdater#effective_min_release_age_arg` explicitly passes `--min-release-age=0` when `security_updates_only?` is true, overriding `.npmrc` (and lifting the gate globally for transitives in that run). | verified | `[S7]` |
| Does Dependabot `cooldown` cover transitive npm deps and `github-actions` SHA pins? | **Npm transitives: yes** on version updates (passes `--min-release-age=<days>` using `max(cooldown, .npmrc)`). **Actions SHA pins: scheduling only**; tag-backed SHAs use git `creatordate`, not Release `published_at`, and both paths fail open on errors. | verified | `[S1]`, `[S5]`, `[S6]`, `[S7]` |
| How can `ci:pin-bump` discover Node's bundled `sqlite` version (`REQ-BLD-104`)? | Not in `index.json` or `SHASUMS256.txt`; deterministically readable from `raw.githubusercontent.com/nodejs/node/v<ver>/deps/sqlite/sqlite3.h` (`#define SQLITE_VERSION "3.54.1"`) and verified at runtime via `process.versions.sqlite`. | verified | `[S25]`-`[S28]` |
| Does `nodejs.org/dist/index.json` still publish `"security": true/false` and does `actions/python-versions` lag `python.org`? | **Yes to both.** `index.json` has `"security": true` on `v26.15.0`/`v24.24.0`, but its `date` (`2026-12-07`) was 2 days earlier than GitHub Release `published_at` (`2026-12-09T08:56:45Z`). `actions/python-versions` lagged `python.org` by 9h 10m on `3.15.3`. | verified | `[S25]`, `[S28]`-`[S30]` |
| Can GitHub Releases REST API supply binary SHA-256 digests directly? | **Yes.** In late 2026, `/repos/{o}/{r}/releases` returns a GitHub-computed `asset.digest` (`"sha256:<64-hex>"`) matching `.github/tool-pins.json` byte-for-byte across `gh`, `gitleaks`, and `actionlint` (and also populated on `zizmorcore/zizmor` release assets), cross-checkable against `*_checksums.txt`. | verified | `[S28]` |

## 2. Current state vs specification across all five asset classes

At `fc359a6`, viewsesh has built the static foundation (`.npmrc`,
`.node-version`, `.python-version`, `.github/dependabot.yml`,
`.github/tool-pins.json`, `.github/actions/setup-node/action.yml`,
`tools/ci/src/{fetch-tool,pins,versions,workflow-lint,merge}.ts`,
`tools/repo-check/src/{pins,toolchain,workflows}.ts`,
`tools/agent-hooks/src/attest/**`, and 30 tool-evaluation records: 28
recommended or approved, 2 not adopted). The enforcement and update engines
remain unbuilt: `pr.yml`, `pins.yml`, `release.yml`,
`tools/ci/src/dependency-gate.ts`, `tools/ci/src/pin-bump.ts`,
`tools/repo-check/src/dependabot.ts`, `tools/ci/src/trailers.ts` (PR-range
half), `tools/md-lint` / `ci:doc-review`, `.github/rulesets/`,
`.github/settings.json`, and `.github/CODEOWNERS`.

| Asset class | Specified (`REQ-*` / `D*`) | Built at `fc359a6` | Primary gaps & edge cases |
| ----------- | -------------------------- | ------------------ | ------------------------- |
| **(a) Direct & transitive npm packages** (`@biomejs/biome`, `typescript`, `@types/node`, future app/test/search packages) | `REQ-SEC-151`, `REQ-BLD-014`, `015`, `068`, `081`, `087`, `D7141-070`, `D7141-094` | `.npmrc` (`min-release-age=30`, `save-exact=true`, `strict-allow-scripts=true`), `.github/dependabot.yml`, `toolchain.ts` (`REQ-BLD-014`), 30 eval records | `README.md` index uses display names (breaks `RFC-0008` L1652 lookup); no `semver-major` ignore in `dependabot.yml`; wildcard `*` group blast radius; Dependabot security PRs inject global `--min-release-age=0`; `D7141-070` vs transitive CVEs deadlock; `dependency-gate` & `allowScripts` unbuilt; `RFC-0001` Electron 45->46 contradiction |
| **(b) GitHub Actions SHA pins & Action-bundled tools** (`checkout`, `setup-python`, `codeql-action` + bundle, `zizmor-action` + `version`, future `attest`/`cache`/`upload-artifact`/`download-artifact`) | `REQ-SEC-152`, `REQ-BLD-068`, `088`, `093`, `094`, `D7141-080`, `D7141-093`, `D7141-119` | `.github/dependabot.yml`, `tool-pins.json` (`actions.zizmor`), `workflows.ts` & `zizmor --persona pedantic` (`REQ-SEC-152`), `pins.ts` (`zizmor` version check) | Split-brain ownership on `zizmor-action` (Dependabot) vs `zizmor` CLI (`pin-bump`) breaks `support/locks/`; `RFC-0014` L1326-1330 assigns `actions/{cache,upload-artifact,download-artifact}` to `pin-bump`; Dependabot uses forgable git `creatordate` & fails open; `codeql-action` bundle age can lag Action tag; `pins.ts` omits Action SHA-to-record check |
| **(c) Toolchain runtimes** (Node 26 `.node-version`, floor Node 24 `tool-pins.json`, Python 3.15 `.python-version`, npm `packageManager`) | `REQ-BLD-008`-`013`, `078`, `088`, `093`, `094`, `104`, `D7141-080`, `D7141-082`, `D7141-112` | `.node-version` (`26.15.0`), `.python-version` (`3.15.3`), `packageManager` (`npm@12.2.2`), `tool-pins.json` (`node`), `.github/actions/setup-node`, `ci:versions` (`F-BLD-104` passing) | `setup-node/action.yml` L113 runs `npm install -g` under `.npmrc` `min-release-age=30` (blocks `<30d` npm security fixes) and lacks `floor` input (`REQ-BLD-013`); Node `sqlite` version discovery unspecified; `actions/python-versions` 9h+ lag omitted from `REQ-BLD-094`; Python absent from `tool-pins.json`; `pins.ts` `checkNode` never checks Node version or `sqlite` in `node.md`; `pin-bump` `.md` edits deadlock `REQ-HRN-016` |
| **(d) SHA-256 pinned CI CLI tools** (`gh`, `gitleaks`, `actionlint`, future CLI tools) | `REQ-BLD-088`, `091`, `093`, `094`, `D7141-063`, `D7141-113` | `tool-pins.json` (`actionlint`, `gh`, `gitleaks`), `ci:fetch-tool` (tests passing), `pins.ts` | `actionlint` pins `linux-x64` only (fails macOS/Windows local fetch); `gitleaks` omits `linux-arm64`/`win32-arm64`; `tool-pins.json` lacks `pin-bump` schema metadata (`repo`, `approvedLine`, `checksumAsset`, `pathTemplate`); `gh` Unix archive `path` embeds version (`gh_2.106.0_.../bin/gh`) and `pins.ts` omits `path` checks; repo-only GHSAs (`cli/cli`) invisible to global `/advisories` |
| **(e) Excluded / manual assets** (`granite-embedding-97m-multilingual-r2` in `models.json`; `tools/harness-eval/models.json`) | `D7141-117`, `REQ-BLD-103`, `RFC-0012` `REQ-SEC-450`, `451`, `458`-`461` | Neither `models.json` file exists yet at `fc359a6` | `RFC-0012` Unresolved Question 2 leaves 30-day Hugging Face commit age open; `models.json` absent from `RFC-0008` "Toolchain pins" table (`REQ-BLD-088` blind spot on manual PRs); `REQ-BLD-103` omitted from `docs/features.json`; `pin-bump` needs explicit exclusion test asserting `models.json` stays untouched |

## 3. Audit of existing RFC contradictions, blockers, and edge cases

All findings below are verified against exact lines at `fc359a6` (audit
delegate `2435-1-repo-rfc-audit`).

### 3.1 Direct specification contradictions

1. **Electron 45 to 46 major upgrade (`RFC-0001` vs `D7141-070` and
   `RFC-0008`).** `rfcs/0001-architecture.md` L970-972 and L1158-1159 state
   that Electron `45.6.2` is *"moved to 46 by the automated pin pull request
   once 46 is 30 days old (D7141-094), or at once for a security release
   (D7141-070)"*. That contradicts `D7141-070` (*"in the same major version"*),
   `RFC-0008` L1246 (*"A new major line needs its own evaluation and approval
   first"*), and `REQ-BLD-094` (*"newest release of its approved line"*).
   Electron is also an npm package (Dependabot), not a `pin-bump` asset.
2. **GitHub Actions ownership (`RFC-0014` vs `RFC-0008`).**
   `rfcs/0014-harness-evaluation.md` L1326-1330 assigns `actions/cache`,
   `actions/upload-artifact`, and `actions/download-artifact` to `pin-bump`
   (`REQ-BLD-094`) instead of Dependabot (`REQ-BLD-068`).
3. **Evaluation index machine lookup (`RFC-0008` L1652 vs
   `docs/engineering/tool-evaluations/README.md`).** `RFC-0008` L1652 requires
   `dependency-gate` on Dependabot PRs to locate a record *"by package name, or
   an Action's by its `owner/repo`, in the evaluation index"*. In reality,
   `README.md` L87-131 uses human display names for at least 11 rows (`Biome`
   instead of `@biomejs/biome`, `TanStack Virtual` instead of
   `@tanstack/react-virtual`, `Electron Forge` instead of
   `@electron-forge/{cli,plugin-vite,plugin-fuses,maker-zip}`, `GitHub Actions`
   instead of `actions/{checkout,setup-node,setup-python}`, `CodeQL Action`
   instead of `github/codeql-action`, `zizmor` instead of
   `zizmorcore/zizmor-action`, `Playwright` instead of `@playwright/test`,
   `secretlint` instead of `@secretlint/secretlint-rule-preset-recommend`, plus
   `React`, `Vite`, and `Vitest` companion packages).

### 3.2 Architectural and technical blockers

1. **`pin-bump` Markdown edits deadlock `REQ-HRN-016` / `REQ-PRC-011` and rely
   on brittle checks.** `REQ-BLD-094` requires `pin-bump` to edit
   `docs/engineering/tool-evaluations/<tool>.md` in the same PR so
   `REQ-BLD-093` passes, yet `REQ-HRN-016` (`RFC-0005` L270) and `REQ-PRC-011`
   (`RFC-0015` L151, L247-249) exempt only generated files and release-tool
   `CHANGELOG.md`, never bot-edited evaluation docs. Every `pin-bump` PR
   therefore stalls on `ci:doc-review` until an agent reviews the record and
   edits the PR body. Furthermore, records lack a machine-owned block (risking
   `markdownlint` MD013 failures), and `tools/repo-check/src/pins.ts` uses
   plain `text.includes(...)` (matching stale historical versions), omits
   `node` version and `sqlite` checks in `checkNode` (L250-280), omits archive
   `path` validation, and omits Action SHA-to-record checks.
2. **`.github/actions/setup-node/action.yml` L113 vs `.npmrc`
   `min-release-age=30` and floor Node.** Line 113 runs
   `npm install --global "npm@$version"` inside the repository root, where
   `.npmrc` enforces `min-release-age=30`. Any `<30d` npm security bump under
   `D7141-070` will fail inside Node setup before tests even start. The action
   also hardcodes `.node-version` (L42-43) with no `floor` input for
   `REQ-BLD-013`.
3. **Split-brain ownership on `zizmor-action` and `zizmor` CLI.** As
   `docs/engineering/tool-evaluations/zizmor.md` L259-270 documents,
   `zizmorcore/zizmor-action` locks permitted CLI versions inside its internal
   `support/locks/` (`v0.8.1` rejects `zizmor 1.33.x`). Dependabot bumps the
   Action SHA without touching `with.version` or `tool-pins.json`, while
   `pin-bump` bumps `with.version` and `tool-pins.json` without touching the
   Action SHA; moving either independently breaks `workflow-lint`.
4. **Missing `semver-major` ignore and wildcard group blast radius in
   `.github/dependabot.yml`.** `.github/dependabot.yml` has no `ignore` rule
   for `version-update:semver-major` (allowing unapproved major upgrades that
   violate `RFC-0008` L1246), and puts every npm package and every Action in
   wildcard groups (`patterns: ["*"]`), so one failing dependency (a `<30d`
   transitive or lagging CodeQL bundle) blocks the entire group PR.
5. **Transitive `min-release-age=30` vs `npm audit` paradox (`D7141-070`).**
   `electron-forge.md` L353-367 and `electron-asar.md` L83-97 document that
   `min-release-age=30` resolves older vulnerable transitives (`glob 13.0.7`,
   `minimatch 10.2.6`) while blocking patched versions (`14.0.9`, `11.0.12`)
   for 30 days. Meanwhile `RFC-0008` L2583-2588 bars `D7141-070` on unapproved
   transitives, creating a direct collision whenever Dependabot opens a
   security update for a transitive dependency in `package-lock.json`.
6. **Repository-only GHSAs invisible to global `/advisories`.** Tool records
   (`gh.md` L158-160, `release-please.md` L139, `electron-asar.md` L87-88)
   already hit repository-only GHSAs (`cli/cli`, `nodeca/js-yaml`
   `GHSA-2xrw-5p2q-h55j`, `isaacs/node-glob` `GHSA-c2rc-mfgr-7g6v`,
   `isaacs/minimatch` `GHSA-49wm-jrhm-7jr8`) before they entered the global
   GitHub Advisory Database or `npm audit`.
7. **Upstream runtime and bundle lags omitted from `REQ-BLD-094` / `088`.**
   Node's `index.json` prep `date` precedes GitHub Release `published_at` by
   up to 2 days (`2026-12-07` vs `2026-12-09` on `v26.15.0`); Python's
   `actions/python-versions` lags `python.org` (`9h 10m` on `3.15.3`); and
   `github/codeql-action`'s `src/defaults.json` `codeql-bundle` release age
   can differ from the Action tag release age, causing Dependabot PRs to fail
   `REQ-BLD-088` (`[S25]`, `[S28]`-`[S31]`).
8. **`pins.yml` omitted from 60-day schedule-disablement monitoring.**
   `RFC-0014` L579-584 and `RFC-0008` L2626-2635 monitor `harness-eval.yml`
   and `gates.yml` against GitHub's 60-day public-repo inactivity cutoff
   (`[S32]`), omitting `pins.yml`. Silent disablement stops security pin bumps.
9. **Undocumented `workflows: write` permission and mixed bot + human merge
   crash.** Editing workflow-repeated pins (`REQ-BLD-094`) requires GitHub App
   permission `Workflows: write` (`[S33]`), undocumented in `RFC-0008` and
   `release-please.md`. Separately, in `tools/ci/src/merge.ts` L642 and
   `tools/agent-hooks/src/attest/squash.ts` L135, if a human adds a
   `Signed-off-by` fix commit onto a bot PR (`authors.size === 2`, zero
   `Agent-Attestation`), `attest squash-body` exits 1.
10. **Governance and feature-tracker drift (`fc359a6`).** `REQ-SEC-151` and
    `REQ-BLD-068`, `081`, `087`, `088`, `094`, `103` lack `D40ff-008` failure
    remedies; unbuilt `RFC-0008` pin/gate deliverables lack `D717a-005`
    `v0.0`/`v0.1`/`v0.2` targets; `docs/features.json` omits `REQ-BLD-103`,
    still cites superseded `REQ-BLD-036` in `F-BLD-029`, and bundles passing
    `REQ-BLD-091`/`093` with unbuilt `REQ-BLD-094` in `F-BLD-091`;
    `tools/repo-check/src/workflows.ts` L63-116 omits `actions/cache@` and six
    contract scripts (`harness:scheduled`, `harness:status`, `gates:review`,
    `ci:pr-provenance`, `ci:pr-metadata`, `ci:pr-size`).

## 4. Verified 2026 ecosystem capabilities and tooling comparison

### 4.1 GitHub Dependabot (`npm` and `github-actions`)

Verified directly in GitHub Docs (`[S1]`-`[S4]`) and
`dependabot/dependabot-core` source (`[S5]`-`[S8]`) on `2026-12-12`:

- **Cooldown syntax and defaults (`[S1]`, `[S2]`):** `default-days` accepts
  `1`-`90` (default `3` even when omitted). `semver-major-days`,
  `semver-minor-days`, and `semver-patch-days` work on `npm` (explicitly
  supporting **`npm` v7-v12**), and are **not supported** on `github-actions`.
  `include` and `exclude` accept up to 150 patterns each; `exclude` always
  overrides `include`.
- **npm version updates cover transitives (`[S7]`):** Dependabot does not open
  standalone *version* update PRs for transitive npm dependencies
  (`dependency-type: indirect` is unsupported for npm), but on every regular
  version update `NpmLockfileUpdater#effective_min_release_age_arg`
  (`npm_lockfile_updater.rb` L451-473) passes `--min-release-age=<days>` to
  `npm install --package-lock-only` / `npm update` using `max(dependabot.yml
  cooldown, .npmrc min-release-age)` (requires `npm >= 11.10`, met by pinned
  `npm@12.2.2`). `versioning-strategy: lockfile-only` also enforces cooldown.
- **Security updates bypass cooldown AND `.npmrc` (`[S1]`, `[S7]`):**
  Dependabot Docs state *"The `cooldown` option is only available for version
  updates, not security updates."* In code (`npm_lockfile_updater.rb`
  L451-473), when `security_updates_only?` is true, Dependabot explicitly
  injects global **`--min-release-age=0`** to override `.npmrc`. Because this
  is global (not `--min-release-age-exclude`), unrelated transitive packages
  resolved in a Dependabot security PR can land under 30 days old unless
  blocked by `ci:dependency-gate` (`REQ-BLD-087`).
- **`groups` + `cooldown.exclude` trap (`[S8]`):** In `file_updater.rb`
  L473-511, Dependabot applies the *minimum* cooldown across a group and skips
  `--min-release-age` entirely if *any* package in the group matches
  `cooldown.exclude`. Keeping uniform `default-days: 30` with no `exclude`
  avoids this trap.
- **`github-actions` SHA-pin weakness (`[S5]`, `[S6]`):** Cooldown works on
  SHA-pinned Actions, but on tag-backed SHA pins (the viewsesh pattern),
  `PackageDetailsFetcher` calls `git for-each-ref --format="%(refname:short)
  %(creatordate:iso)" refs/tags` (author-forgable git tagger/committer date,
  not GitHub Release `published_at`). Only bare untagged SHAs consult
  `published_at`. Both paths rescue `StandardError` and **fail open**. Thus
  Dependabot cooldown is a scheduling aid, while `ci:dependency-gate`
  (`REQ-BLD-088`) is the fail-closed security control.
- **Workflow triggering (`[S3]`, `[S4]`):** Dependabot PRs run with a read-only
  `GITHUB_TOKEN` and no GitHub Actions secrets (only Dependabot secrets). PRs
  created or updated via `GITHUB_TOKEN` in custom workflows enter an
  **"Approve workflows to run"** banner state and suppress `push` workflows; a
  **GitHub App installation token** (`D7141-122`) runs `on: pull_request` CI
  automatically and triggers post-merge `on: push` (`platforms.yml`,
  `trailers`).

### 4.2 npm 12 CLI (`min-release-age`, `min-release-age-exclude`, `npm ci`)

Verified in npm v12 Docs (`[S9]`), `npm/cli` `v12.2.2` / `v12.2.3` source
(`[S10]`), live registry packuments (`[S11]`, `[S12]`), and an isolated 5-case
local probe (`2026-12-12`):

- **Exact `min-release-age` formula (`v12.2.2` `definitions.js` L1570-1576):**
  `Date.now() - 86400000 * age` (exact 24-hour days). Setting
  `--min-release-age=0` clears `flatOptions.before = null` for the entire
  dependency graph.
- **`min-release-age-exclude` ships in `npm@12.2.2` (`definitions.js`
  L1579-1617, `build-ideal-tree.js` L1462-1479):** Accepts package names or
  `minimatch` globs; *"Only the named package is exempt; its own dependencies
  still follow the release-age policy"*, keyed on unwrapped registry identity
  (defeating `npm:` alias bypasses).
- **Empirical 5-case probe (`minimatch@11.0.12`, published `2026-12-08`, 4 days
  old on `2026-12-12`, `.npmrc` `save-exact=true` + `min-release-age=30`):**
  1. `npm install minimatch@11.0.12 --package-lock-only --ignore-scripts`:
     **blocked** (`ETARGET`).
  2. `npm install minimatch@11.0.12 --min-release-age-exclude=minimatch
     --package-lock-only --ignore-scripts`: **passed** (locked `11.0.12` while
     keeping transitives `brace-expansion@5.0.13`, `balanced-match@4.0.4`, and
     `@isaacs/nonrecursive-glob-match@1.1.0` under the 30-day rule).
  3. `npm ci --dry-run --ignore-scripts` (no exclude flag): **passed**.
  4. Plain `npm install --dry-run --ignore-scripts` (no exclude flag):
     **passed**.
  5. Adding unrelated `ms@2.1.3` with plain `npm install --package-lock-only
     --ignore-scripts` while `minimatch@11.0.12` remained locked: **passed**.
- **Registry metadata and OIDC Trusted Publishing (`[S11]`, `[S12]`):**
  `ci:dependency-gate` must fetch the **full** packument
  (`GET https://registry.npmjs.org/<pkg>`, `Accept: application/json`), because
  both abbreviated packuments and single-version endpoints omit `time`. Live
  inspection of `sigstore@5.0.2` shows npm Trusted Publishing sets
  `_npmUser: { name: "GitHub Actions", trustedPublisher: { id: "github",
  oidcConfigId: "..." } }` (with GitHub's `npm-oidc-no-reply` email) plus
  `dist.attestations` (`predicateType: "https://slsa.dev/provenance/v1"`).
  Checking `D7141-070` "same publisher" via `_npmUser.name` alone would
  false-fail on multi-maintainer or OIDC migrations and false-pass across
  unrelated GitHub Actions repos.

### 4.3 Renovate comparison (why viewsesh keeps Dependabot + `ci:pin-bump`)

| Criterion | Dependabot + custom `ci:pin-bump` (recommended) | Renovate (OSS AGPL-3.0 / Mend Hosted App) |
| --------- | ----------------------------------------------- | ----------------------------------------- |
| **License & trust boundary (`D7141-002`, `D7141-009`)** | Built into GitHub (zero third-party SaaS); `ci:pin-bump` is first-party MIT TypeScript in `tools/ci` (`D7141-058`) | OSS CLI & `renovatebot/github-action` are **AGPL-3.0-only**; Mend Hosted App & Self-Hosted CE/EE are closed-source SaaS/EULA (`[S17]`-`[S19]`) |
| **30-day age on npm direct & transitive** | Dependabot passes `--min-release-age=30` on version updates; `ci:dependency-gate` fails closed on all lockfile diffs | `lockFileMaintenance` has **no timestamp check**; default mode **silently retries without `--before` on `ETARGET`** (`[S20]`) |
| **Security-fix fast-track + `.npmrc` `min-release-age=30`** | Dependabot overrides `.npmrc` (`--min-release-age=0`); `ci:dependency-gate` catches any `<30d` transitive leaks | `vulnerabilityAlerts` clashes with `.npmrc` `min-release-age=30` and fails with an **artifact error** (no npm exclude override, `[S20]`, `[S21]`) |
| **GitHub Actions SHA pins & `published_at`** | Dependabot schedules bumps; `ci:dependency-gate` enforces immutable Release `published_at` + `codeql-action` bundle age | Defaults to `github-tags` (`committedDate`), which Renovate docs warn **cannot detect force-pushed tags** (`[S20]`) |
| **Python `.python-version` + `actions/python-versions` readiness** | `ci:pin-bump` checks `python.org` UTC `release_date` + `actions/python-versions` `versions-manifest.json` | `python-version` datasource has **no release timestamps**; built-in `pyenv` reads Docker Hub `python` tags (`[S20]`, `[S22]`) |
| **Multi-platform SHA-256 checksums, Node `sqlite`, & records** | Native deterministic TypeScript in `ci:pin-bump` (cross-verifies `SHASUMS256.txt` / `*_checksums.txt` / `asset.digest` + `sqlite3.h`) | **Unsupported natively** (`regex`/`jsonata` bump version strings only); requires self-hosted `postUpgradeTasks` under privileged write token, explicitly excluded from Renovate CVEs (`[S19]`, `[S23]`, `[S24]`) |
| **Tool evaluation overhead** | Zero new external tools for `v0.0` (Dependabot already adopted, `D7141-075`, `D7141-094`) | Requires full Phase 2 `/tool-eval` (`P13`) plus maintaining custom scripts anyway |

### 4.4 Security advisory APIs and `actions/dependency-review-action`

- **GitHub Advisory Database REST API (`[S13]`):** `GET /advisories` and
  `GET /advisories/{ghsa_id}` work unauthenticated for public advisories (or
  with `GITHUB_TOKEN`, zero extra permissions), cover `npm` and `actions`, and
  expose `withdrawn_at`, `type` (`reviewed`, `malware`, `unreviewed`),
  `vulnerable_version_range`, and `first_patched_version`. **Gap:**
  repository-only GHSAs (`cli/cli`, `nodeca/js-yaml`) do not appear until
  promoted globally; `ci:dependency-gate` and `ci:pin-bump` must also check
  `GET /repos/{owner}/{repo}/security-advisories/{ghsa_id}` (public read) when
  a PR cites a repository-level GHSA.
- **OSV.dev API (`[S14]`):** `POST /v1/query`, `POST /v1/querybatch` (returns
  `id` + `modified` only; follow up with `GET /v1/vulns/{id}`), and
  `GET /v1/vulns/{id}` require no auth, have no rate limits, and cover `npm`,
  `GitHub Actions`, `PyPI`, `Go`, `crates.io`, and `GIT` commits/tags: an ideal
  secondary verification source for CLI binaries and Node/Python CVEs.
- **`actions/dependency-review-action` (`[S15]`, `[S16]`):** MIT licensed,
  free on public repos, v5 runs on `node24`, needs `contents: read` only.
  Verified all 22 inputs in `action.yml`: **no release-age or cooldown
  support**. It cannot replace `ci:dependency-gate`, though it can serve as an
  optional additive SPDX license and OpenSSF Scorecard check in `v0.1` after a
  Phase 2 `/tool-eval` (`P13`).

## 5. Target architecture for viewsesh 30-day age-gated updates

### 5.1 Single-source machine manifest

To fix all three structural defects at once (`README.md` display-name lookup
breakage in `RFC-0008` L1652, `pin-bump` `.md` edits deadlocking `REQ-HRN-016`
/ `REQ-PRC-011`, and brittle `text.includes(...)` checks in `pins.ts`),
evaluate two designs:

- **Option A (Recommended): extend `.github/tool-pins.json` into the single
  machine source of truth for live pins and approved package/Action records.**
  - `.github/tool-pins.json` holds (1) `approvedPackages` (mapping exact npm
    package names and GitHub Action `owner/repo` identifiers to their
    `approvedMajor`, `record` path, and optional explicit exception metadata),
    (2) `node` (exact `26.x` + floor `24.x` releases, 5-platform archive
    SHA-256s, bundled `sqlite`, `approvedLine`), (3) `python` (exact `3.15.x`,
    `approvedLine`, `record`), (4) `npm` (`approvedLine`, `record`),
    (5) `actions` (`zizmor` coupling Action SHA + `with.version` + `record`,
    `codeql` `bundleVersion` tracking), and (6) `tools` (`gh`, `gitleaks`,
    `actionlint` with `repo`, `approvedLine`, `checksumAsset`,
    `versionedPathTemplate`, all 5 platforms, `record`).
  - Human-written `docs/engineering/tool-evaluations/<tool>.md` records remain
    the Phase 2 evaluation and major-line approval record (initial pin,
    `Platforms` evidence, hard blocks/yellow flags, alternatives) and are
    **not** edited by `ci:pin-bump` on routine patch/minor updates.
  - Result: `ci:pin-bump` touches only JSON/version/workflow files (zero `.md`
    edits -> zero `REQ-HRN-016`/`REQ-PRC-011` deadlock, zero `markdownlint`
    breakage), `ci:dependency-gate` resolves every Dependabot package/Action
    deterministically by exact key, and `tools/repo-check/src/pins.ts` validates
    exact structured fields instead of `text.includes(...)`.
- **Option B: keep live pins inside `.md` records via a fenced machine block
  plus a narrow `REQ-HRN-016` exemption.**
  - Keep updating `<tool>.md`, wrap the live pin table between
    `<!-- pin-bump:start -->` and `<!-- pin-bump:end -->`, add a narrow
    `REQ-HRN-016`/`REQ-PRC-011` exemption when a bot PR's `.md` diff stays
    strictly inside that marker block, and add an explicit `Packages / Actions`
    code-span column to `README.md`.
  - Higher parser complexity and keeps duplicate state in two files (tension
    with `P17` single source).

**Recommendation:** Adopt **Option A** (requires a narrow commander decision
amending `REQ-BLD-093` and `REQ-BLD-094`'s "move the matching pin in the
tool-evaluation record" clause; surfaced as RFI-1 in section 8).

### 5.2 Deterministic rules per asset class

| Asset class | Updater | Age & readiness rule | Security fast-track (`D7141-070`) | Authoritative gate (`ci:dependency-gate`) |
| ----------- | ------- | -------------------- | --------------------------------- | ----------------------------------------- |
| **(a) Direct & transitive npm packages** | Dependabot (`daily`, `cooldown.default-days: 30`, `ignore: semver-major`, split groups: `dev-tooling`, `app-runtime`, `test-stack`, `search-runtime`) | Registry full packument `time[<ver>] >= 30d` (both direct and every added/changed lockfile transitive) | Dependabot security PRs (instant) or agent manual bump via `npm install <pkg>@<ver> --min-release-age-exclude=<pkg>` (`npm@12.2.2`) | Fail-closed on every added/changed `package-lock.json` entry: check registry existence, `time[<ver>]`, exact version (`REQ-BLD-014`), `approvedPackages` record + `Platforms` (`REQ-BLD-081`), and on `<30d` verify same major + publisher hierarchy (SLSA provenance repo / `trustedPublisher.oidcConfigId` -> prior-version `maintainers` overlap) + GHSA/repo-GHSA/OSV or cited release notes |
| **(b) GitHub Actions & bundled tools** | Dependabot (`daily`, `cooldown.default-days: 30`, `ignore: semver-major`, **`zizmorcore/zizmor-action` excluded**); **`ci:pin-bump` owns `zizmor-action` + `zizmor` CLI atomically** | Peel tag to commit SHA; check GitHub Release `published_at >= 30d` (reject untagged commits); for `codeql-action`, `max(action.published_at, bundle.published_at) >= 30d` (`src/defaults.json`, `[S31]`); for `zizmor`, require compatible `support/locks/` + `max(action.published_at, pypi_upload_time) >= 30d` (`[S28]`, `[S31]`) | Dependabot security update or `ci:pin-bump` citing advisory/release notes; same major line only | `REQ-SEC-152` SHA pin + `REQ-BLD-088` Release `published_at` + `codeql-action` bundle check + `zizmor` lock compatibility |
| **(c) Toolchain runtimes** (Node 26, floor Node 24, Python 3.15, npm) | `ci:pin-bump` (`pins.yml`, daily off-hour cron e.g. `23 6 * * *` UTC + `workflow_dispatch`) | **Node**: `max(index.json date 23:59:59Z, nodejs/node published_at) >= 30d`, `SHASUMS256.txt` for all 5 platforms, `deps/sqlite/sqlite3.h` for `sqlite`. **Python**: `max(git tagger date, python.org release_date) >= 30d` **AND** `actions/python-versions` `versions-manifest.json` lists all CI platforms. **npm**: registry `time[<ver>] >= 30d` | **Node**: `index.json` `"security": true` corroborated by `nodejs/security-wg/main/vuln/core/` (`[S26]`) or Release body CVEs. **Python**: `release_notes_url` changelog `Security` section CVEs (not slow `psf/advisory-database`). **npm**: GHSA/OSV/release notes; `.github/actions/setup-node` uses `--min-release-age-exclude=npm` | `REQ-BLD-088` + `REQ-BLD-093` + `REQ-BLD-104` (`ci:versions` verifies `process.versions.sqlite` at runtime) |
| **(d) SHA-256 pinned CI CLI tools** (`gh`, `gitleaks`, `actionlint`) | `ci:pin-bump` (`pins.yml`, daily) | GitHub Releases (`draft: false && prerelease: false`) `published_at >= 30d`; cross-verify `asset.digest` against `*_checksums.txt` across all platforms; render versioned archive `path` templates (`gh_<v>_.../bin/gh`) | GitHub repo advisories (`/repos/{o}/{r}/security-advisories`), global `/advisories`, OSV, or release notes | `REQ-BLD-088` + `REQ-BLD-091` (`ci:fetch-tool` SHA-256 fail-closed) + `REQ-BLD-093` (including `path` check) |
| **(e) Excluded / manual assets** (`models.json`, `tools/harness-eval/models.json`) | Manual PR only (`D7141-117`); `ci:pin-bump` explicitly skips | Manual release PR; settle `RFC-0012` Q2 to enforce 30-day Hugging Face commit age in `ci:dependency-gate` | Manual maintainer decision | `REQ-BLD-103` (`models-*` prerelease & manifest match) + `ci:dependency-gate` HF commit age check (`v0.1`) |

### 5.3 Server-side RBAC, `viewsesh-bot`, merge flow, and harness parity

- **Server-side least-privilege RBAC (`D717a-002`):** Rather than relying on
  client-side agent deny rules, enforce privilege boundaries in GitHub App
  token minting and GitHub rulesets:
  1. `viewsesh-bot` (`D7141-122`, registered in `.github/bot-authors.json` as
     `viewsesh-bot[bot]` with `"merge_app": true` by `717a-1-bot-authors`, PR
     #69) mints short-lived installation tokens scoped **per workflow** via the
     GitHub App `/app/installations/{id}/access_tokens` `permissions` request
     parameter:
     - `merge.yml`: `contents: write`, `pull-requests: write` (never
       `workflows: write`).
     - `release.yml`: `contents: write`, `pull-requests: write` (never
       `workflows: write`; `publish` gated by `release` environment required
       reviewer `REQ-BLD-064`).
     - `pins.yml`: `contents: write`, `pull-requests: write`,
       `workflows: write` (strictly limited to `on: schedule` and
       `workflow_dispatch` on `main`, `ref: main`, `persist-credentials: false`,
       zero untrusted inputs, passing `zizmor --persona pedantic`).
  2. In `v0.2`, if stricter separation is desired, split `pins.yml` onto a
     dedicated `viewsesh-pins-bot` App so `viewsesh-bot` never holds
     `workflows: write` at the App installation level.
  3. **Merge flow (`D7141-087`, `D40ff-009`):** Bot PRs from Dependabot and
     `pins.yml` trigger `on: pull_request` CI automatically (no manual approval
     banner because `pins.yml` uses the App token, `[S3]`). Agents (or the
     maintainer via one-tap `merge.yml` `ready-to-merge` / `/merge`)
     squash-merge after `ci-ok`, `pr-ok`, CodeQL, and any required review pass,
     firing post-merge `platforms.yml` and `trailers`. Fix `attest squash-body`
     (`tools/agent-hooks/src/attest/squash.ts`) so a bot PR with an added human
     `Signed-off-by` fix commit builds a valid squash body instead of exiting
     1. Keep GitHub native `allow_auto_merge` off in `v0.0` and `v0.1` because
     it skips `attest squash-body` and independent review (`D7141-016`,
     `[S34]`).
- **First-class cross-harness parity (`D717a-003`):**
  - `npm run ci:dependency-gate` and `npm run ci:pin-bump -- --dry-run` live as
    plain TypeScript contract scripts (`REQ-BLD-030`, `D7141-058`), executing
    identically on macOS, Windows, and Linux and across Claude Code, Cursor,
    and Antigravity (App and `agy` CLI).
  - `harness:status` (`status.json`) and `session-context` surface disabled or
    overdue `pins.yml` schedules (>48 hours since last successful run, catching
    GitHub's 60-day inactivity auto-disablement, `[S32]`) uniformly across
    Claude Code, Cursor, and Antigravity sessions.

### 5.4 Actionable failure conditions matrix (`D40ff-008`)

Every new or superseding requirement must specify its triggered remediation:

| Triggered failure condition | Check / job | Exit behavior | Required remediation printed / taken (`D40ff-008`) |
| --------------------------- | ----------- | ------------- | -------------------------------------------------- |
| Added/changed npm package (direct or transitive) `<30d` without valid `D7141-070` exception | `ci:dependency-gate` (`REQ-BLD-087`, `REQ-SEC-151`) | Exit 1 (fail PR) | Print package, version, published UTC, exact 30-day eligibility UTC; instruct author to wait until eligibility date, or cite `D7141-070` advisory/release notes and re-install with `npm install <pkg>@<ver> --min-release-age-exclude=<pkg>` (or pin back transitive via `overrides`) |
| `<30d` security exception fails major-line, publisher (SLSA/OIDC/`maintainers`), or advisory (`withdrawn_at`/version-range) check | `ci:dependency-gate` (`REQ-SEC-151`, `REQ-BLD-087`) | Exit 1 (fail PR) | Name exact failed criterion (e.g., new major line requires Phase 2 `/tool-eval`; withdrawn GHSA; unverified publisher change) and instruct author to revert or open a commander approval RFI |
| Missing `approvedPackages` entry or missing `Platforms` OS in eval record | `ci:dependency-gate` (`REQ-SEC-151`, `REQ-BLD-081`) | Exit 1 (fail PR) | Print exact missing package/Action key and instruct author to run `/tool-eval`, record macOS/Windows/Linux evidence, and register the key in `.github/tool-pins.json` |
| Action SHA untagged, release `<30d`, or `codeql-action` `bundleVersion` `<30d` | `ci:dependency-gate` (`REQ-BLD-088`) | Exit 1 (fail PR) | Print Action `owner/repo`, SHA, tag, release/bundle `published_at`, and eligibility UTC; instruct author to pin an eligible release or wait |
| Registry, GitHub API, or OSV transient error / rate limit | `ci:dependency-gate` | Retry 3x with backoff, then exit 2 (fail closed) | Print failing endpoint/HTTP status and instruct author to re-run `pr.yml` once upstream recovers (never fail open) |
| `VIEWSESH_APP_ID` / `VIEWSESH_APP_PRIVATE_KEY` unset in `pins.yml` | `ci:pin-bump` (`REQ-BLD-094`) | Exit 0 cleanly (mirroring `REQ-BLD-113`) | Print notice that `pins.yml` is inactive until the GitHub App secrets (`D7141-122`) are configured and list eligible pending bumps in the job summary |
| Upstream feed/checksum fetch error, `asset.digest` vs `*_checksums.txt` mismatch, or `actions/python-versions` missing a CI platform | `ci:pin-bump` (`REQ-BLD-094`) | Skip offending pin, open/update other clean pins, exit non-zero on checksum mismatch | On checksum mismatch: fail loudly naming expected vs actual SHA-256 and do not open a PR. On `python-versions` lag: log wait reason and exit 0 to retry next day. On `workflows: write` 403: print App permission remediation |
| `pins.yml` >48h without a successful run (including 60-day schedule disablement) | `harness:status` + `session-context` | Surface in `status.json` & session banner | Assign owner (`session commander`) and 7-day deadline (`D7141-152`); print `gh workflow enable pins.yml` and `gh workflow run pins.yml` commands |
| `.github/dependabot.yml` missing 30d cooldown, daily schedule, `semver-major` ignore, or `zizmor-action` exclusion | `tools/repo-check` (`REQ-BLD-068`) | Exit 1 (`npm run check`) | Print offending ecosystem/field and exact required YAML snippet |
| `models-*` release non-prerelease or unlisted asset | `release.yml` (`REQ-BLD-103`) | Exit 1 before publishing | Print mismatched asset list and `packages/core/src/search/models.json` path to reconcile |

## 6. Concrete RFC amendment and new-RFC recommendation matrix

### 6.1 Amend existing RFCs vs create a new `RFC-0016`

- **Recommended path: Amend `RFC-0008` and `RFC-0004` (plus sync fixes in
  `RFC-0001`, `RFC-0005`, `RFC-0007`, `RFC-0012`, `RFC-0014`, `RFC-0015`).**
  `D7141-094` explicitly settled *"RFC-0008 holds the rule"*. All existing
  pinning requirements (`REQ-BLD-008`-`015`, `068`, `081`, `087`, `088`, `091`,
  `093`, `094`, `103`, `104`) and supply-chain threat rules (`REQ-SEC-151`,
  `152`, T13, T14) already live in `RFC-0008` and `RFC-0004`. Amending via
  superseding `REQ-BLD-117+` and `REQ-SEC-165+` keeps one authoritative home
  (`P17`) and preserves frozen accepted IDs (`D7141-041`).
- **Alternative (dedicated `RFC-0016: Dependency and toolchain pin
  automation`):** `RFC-0008` v1.19 at `fc359a6` is already 2,639 lines across
  110 requirements (IDs up to `REQ-BLD-115`; PR #71 added `REQ-BLD-116`).
  Extracting dependency/pin lifecycle (`REQ-BLD-068`, `081`, `087`, `088`,
  `091`, `093`, `094`, `103`, `104` -> new `DEP` area or carved `BLD` range)
  into `RFC-0016` would reduce `RFC-0008`'s reading cost for delegates, at the
  cost of superseding `D7141-094`'s placement and adding another RFC to
  cross-reference. Raise as RFI-2 in section 8 if the commander wants the split.

### 6.2 Version-targeted RFC amendment matrix (`D717a-005`)

Every item carries an explicit target version (`v0.0`, `v0.1`, or `v0.2` per
`D717a-005`), respects frozen accepted IDs (`D7141-041`), and respects reserved
ID ranges in [rfcs/README.md](../../rfcs/README.md) (`REQ-BLD-117+` after
`RFC-0008` v1.19's `115` and PR #71's `REQ-BLD-116`, noting `7141-84` macOS
signing may also allocate from `117+`; `REQ-SEC-165+` in `RFC-0004`'s
`150`-`199` range; `REQ-HRN-105+` in `RFC-0007`'s `100`-`149` range).

| Target version | RFC & section | Proposed change (exact IDs & scope) | Governing decisions |
| -------------- | ------------- | ----------------------------------- | ------------------- |
| **`v0.0`** | **`RFC-0008`** ("Maintenance") | Supersede `REQ-BLD-068` (new `REQ-BLD-117+`): require daily Dependabot, 30d cooldown, `ignore: version-update:semver-major`, exclude `zizmorcore/zizmor-action`, split groups (`dev-tooling`, `app-runtime`, `test-stack`, `search-runtime`), and `D40ff-008` remediation. | `D7141-094`, `D40ff-008`, `D717a-005` |
| **`v0.0`** | **`RFC-0008`** ("Toolchain pins", "Bot pull requests") | Supersede `REQ-BLD-087` & `REQ-BLD-088` (new `REQ-BLD-117+`): add `D40ff-008` failure remedies, OIDC Trusted Publishing / SLSA provenance publisher check, repository-only GHSA + OSV verification, `codeql-action` `src/defaults.json` bundle age, and fail-closed API error handling. | `D7141-070`, `D7141-080`, `D40ff-008`, `D717a-005` |
| **`v0.0`** | **`RFC-0008`** ("Toolchain pins") | Supersede `REQ-BLD-093` (new `REQ-BLD-117+`): validate exact structured fields in `.github/tool-pins.json` (`approvedPackages`, Node version + `sqlite`, Python, Action SHAs, binary `path`, and complete 5-platform entries for `actionlint` and `gitleaks`) instead of `text.includes(...)` in `.md` prose. | `D7141-080`, `D7141-094`, `D717a-005` |
| **`v0.0`** | **`RFC-0008`** ("Toolchain pins", "CI workflows") | Supersede `REQ-BLD-094` (new `REQ-BLD-117+`): `ci:pin-bump` updates `.node-version`, floor Node, `.python-version`, `packageManager`, `tool-pins.json`, and `zizmor-action` SHA + `with.version` atomically; reads `max(index.json date, published_at)` + `deps/sqlite/sqlite3.h` for Node, `python.org` + `actions/python-versions` readiness for Python, `asset.digest` + `*_checksums.txt` cross-check for CLI binaries; uses per-workflow scoped App token (`workflows: write` in `pins.yml` only); exits 0 cleanly when App secrets are unset; under Option A edits JSON/workflows only (no `.md` record edits). | `D7141-070`, `D7141-080`, `D7141-094`, `D7141-122`, `D40ff-008`, `D717a-002`, `D717a-003`, `D717a-005` |
| **`v0.0`** | **`RFC-0008`** ("Toolchain") | Update security-fix procedure to `npm install <pkg>@<ver> --min-release-age-exclude=<pkg>` (`npm@12.2.2`), recording `RFC-0008` L1143 and L1230 unknowns as resolved; update `.github/actions/setup-node` spec to pass `--min-release-age-exclude=npm` on L113 and add `floor` input (`REQ-BLD-013`). | `D7141-070`, `D7141-094`, `D717a-005` |
| **`v0.0`** | **`RFC-0008`** ("CI workflows", "Still needed") | Add `pins.yml` to 60-day schedule health monitoring and add explicit `v0.0`/`v0.1`/`v0.2` target versions to "Still needed". | `D40ff-008`, `D717a-003`, `D717a-005` |
| **`v0.0`** | **`RFC-0004`** ("Requirements") | Supersede `REQ-SEC-151` (new `REQ-SEC-165` in `150`-`199`): require exact lookup in `.github/tool-pins.json` `approvedPackages` (replacing display-name `README.md` lookup), codify OIDC Trusted Publishing / SLSA provenance publisher verification, and add `D40ff-008` failure remedies. | `D7141-070`, `D7141-080`, `D40ff-008` |
| **`v0.0`** | **`RFC-0004`** ("Threats" T13 & T14) | Update T13 & T14 residual risks: record `pins.yml` `workflows: write` App-token boundary (`D717a-002`), Dependabot `github-actions` `creatordate`/fail-open weakness, Dependabot security-PR global `--min-release-age=0` transitive leak, and `zizmor-action` atomic coupling. | `D7141-070`, `D7141-080`, `D717a-002` |
| **`v0.0`** | **`RFC-0001`** (L970-972, L1158-1159) | Remove the contradiction claiming automated pin PRs move Electron `45.6.2` -> `46` (major upgrade requires a new Phase 2 evaluation and approval per `D7141-070` and `RFC-0008` L1246). | `D7141-070`, `D7141-094` |
| **`v0.0`** | **`RFC-0005`** & **`RFC-0015`** (`REQ-HRN-016`, `REQ-PRC-011`) | Align doc-review scope with Option A (bot pin PRs edit JSON/workflows only, zero `.md` edits) or Option B (exempt machine-owned pin block); ensure `session-context` alerts on overdue `pins.yml` across Claude Code, Cursor, and Antigravity. | `D7141-021`, `D717a-003` |
| **`v0.0`** | **`RFC-0007`** (`REQ-HRN-100`, "Squash merges") | Add/clarify `REQ-HRN-105` (or amend `squash-body` design) so a bot PR containing an additional human `Signed-off-by` fix commit builds a valid squash body instead of exiting 1. | `D7141-103`, `D40ff-009` |
| **`v0.0`** | **`RFC-0014`** (L579-584, L1326-1330) | Fix L1326-1330 contradiction (assign `actions/{cache,upload-artifact,download-artifact}` to Dependabot `REQ-BLD-068`, not `pin-bump`); add `pins.yml` last-success age check (>48h alert with owner `session commander` and 7-day deadline) to `harness:status` (`status.json` + `session-context`). | `D7141-094`, `D7141-152`, `D717a-003` |
| **`v0.1`** | **`RFC-0012`** (Unresolved Question 2) & **`RFC-0008`** | Settle `RFC-0012` Q2: enforce 30-day Hugging Face commit age in `ci:dependency-gate` on manual `models.json` PRs while keeping `models.json` excluded from `pin-bump` (`D7141-117`); register `REQ-BLD-103` in `docs/features.json`. | `D7141-117`, `D717a-005` |
| **`v0.1`** | **`RFC-0008`** ("CI workflows", "Toolchain") | Wire `floor` job (`REQ-BLD-013`) in `platforms.yml`; add `allowScripts` (`REQ-BLD-015`) + tests; add `npm audit signatures` check in `ci.yml`; run Phase 2 `/tool-eval` for `actions/dependency-review-action` (SPDX license allow-list + Scorecard). | `D7141-009`, `D7141-058`, `D717a-005` |
| **`v0.2`** | **`RFC-0008`** & **`RFC-0004`** | Add `gh attestation verify` inside `ci:pin-bump` and `ci:fetch-tool` for attested CLI binaries (`gh`, `actionlint`, `zizmor`, handling both `bundle` and `bundle_url`, `[S28]`); evaluate splitting `pins.yml` onto a dedicated `viewsesh-pins-bot` App so `viewsesh-bot` drops `workflows: write`; evaluate scoped transitive CVE exception rules if `D7141-070` deadlocks recur. | `D717a-002`, `D717a-005` |

## 7. Test-driven implementation plan (phased by target version)

Every step follows `AGENTS.md` (failing requirement-named test committed first,
then implementation, offline recorded fixtures for all network APIs, cross-OS
verification):

1. **`v0.0` Wave 1: RFC amendments & static repo fixes**
   - Land the `v0.0` RFC amendments above (after commander resolves RFI-1 to
     RFI-4 in section 8) plus `.github/tool-pins.json` schema extension
     (`approvedPackages`, `python`, `npm`, `actions.zizmor` Action SHA +
     version, `pin-bump` feed metadata, full `actionlint`/`gitleaks`
     platforms).
   - Fix `.github/actions/setup-node/action.yml`
     (`--min-release-age-exclude=npm` and `floor` input), fix
     `.github/dependabot.yml` (`semver-major` ignore,
     `zizmorcore/zizmor-action` exclude, split groups), fix `docs/features.json`
     (`REQ-BLD-103`, `F-BLD-029` -> `REQ-BLD-110`, split `F-BLD-091` passing
     checks from unbuilt `REQ-BLD-094`), and fix `squash.ts` mixed bot + human
     handling.
   - Red-first tests: `tools/repo-check/test/dependabot.test.ts`
     (`REQ-BLD-068`), expanded `tools/repo-check/test/pins.test.ts`
     (`REQ-BLD-093`), `tools/agent-hooks/test/attest-squash.test.ts` (mixed
     bot + human).
2. **`v0.0` Wave 2: `ci:dependency-gate` & `pr.yml`**
   - Red-first unit suite `tools/ci/test/dependency-gate.test.ts` (zero network,
     recorded npm packuments with traditional and OIDC `trustedPublisher`,
     recorded GHSA global + repo-only + OSV payloads, recorded peeled/unpeeled
     Action tags, `codeql-action` `defaults.json` + bundle release, Node/Python
     timestamps, and `D40ff-008` remediation text assertions).
   - Implement `tools/ci/src/dependency-gate.ts` and wire `pr.yml`
     (`dependency-gate`, `pr-ok`) + `tools/repo-check/src/workflows.ts` updates.
3. **`v0.0` Wave 3: `ci:pin-bump` & `pins.yml`**
   - Red-first unit suite `tools/ci/test/pin-bump.test.ts` (injected clock,
     recorded `index.json` + `SHASUMS256.txt` + `sqlite3.h` + `security-wg`,
     recorded `python.org` + lagging vs ready `versions-manifest.json`,
     recorded GitHub Releases `asset.digest` + `*_checksums.txt` mismatch
     fail-closed test, atomic `zizmor-action` + `zizmor` bump test, explicit
     `models.json` untouched assertion per `D7141-117`, unset-App exit-0 test).
   - Implement `tools/ci/src/pin-bump.ts` and `.github/workflows/pins.yml`
     (scoped App token with `workflows: write`, `ref: main`, off-hour daily cron
     `23 6 * * *` UTC + `workflow_dispatch`, passing `zizmor --persona
     pedantic`), plus `pins.yml` overdue monitoring in `harness:status`.
4. **`v0.1` Wave 4: Packaging & supply-chain hardening**
   - Add `floor` job in `platforms.yml` (`REQ-BLD-013`), `allowScripts`
     (`REQ-BLD-015`), `npm audit signatures` in `ci.yml`, `models.json` 30-day
     commit age check in `ci:dependency-gate` (`RFC-0012` Q2), and Phase 2
     `/tool-eval` for `actions/dependency-review-action`.
5. **`v0.2` Wave 5: Attestation verification & App split**
   - Wire `gh attestation verify` in `ci:pin-bump` / `ci:fetch-tool`, evaluate
     dedicated `viewsesh-pins-bot` App, and revisit transitive `D7141-070` rules
     from `v0.1` operational evidence.

## 8. Open decisions (RFIs for commander)

1. **RFI-1: Single-source JSON manifest vs bot-edited `.md` records.** Should
   `ci:pin-bump` update `.github/tool-pins.json` (plus `.node-version`,
   `.python-version`, `package.json`, and workflows) only, leaving
   `docs/engineering/tool-evaluations/*.md` as human-authored Phase 2 /
   major-line records (Option A), or keep editing `.md` records via a fenced
   machine block exempted from `REQ-HRN-016` (Option B)? **Suggest:** Option A
   (eliminates `doc-review` deadlocks, `markdownlint` drift, `README.md` lookup
   bugs, and duplicate pin state under `P17`).
2. **RFI-2: Amend `RFC-0008` + `RFC-0004` vs extract `RFC-0016`.** Should the
   recommended requirements land as amendments to `RFC-0008` and `RFC-0004`
   (keeping `D7141-094`) or be extracted into a new `RFC-0016`? **Suggest:**
   Amend `RFC-0008` and `RFC-0004` (preserves `D7141-094` and single-source
   CI/build authority).
3. **RFI-3: Transitive CVE fast-track policy under `D7141-070`.** When
   Dependabot opens a security update patching an unapproved *transitive* npm
   dependency younger than 30 days (e.g., `glob` or `minimatch`), should
   `ci:dependency-gate` keep rejecting it until 30 days or explicit commander
   approval (`RFC-0008` L2583-2588), or allow it automatically when a reviewed
   high/critical GHSA names `first_patched_version` within the same major line
   and publisher? **Suggest:** Keep strict commander approval in `v0.0` (only 3
   devDependencies existed at `fc359a6`, 4 at `b8fb38b` after PR #70 added
   `markdownlint-cli2`), and revisit in `v0.1` once Electron Forge lands.
4. **RFI-4: `workflows: write` App scoping.** Should `pins.yml` reuse
   `viewsesh-bot` (`D7141-122`) with per-workflow token down-scoping (only
   `pins.yml` requests `workflows: write`), or create a second GitHub App
   (`viewsesh-pins-bot`)? **Suggest:** Reuse `viewsesh-bot` with per-workflow
   down-scoping in `v0.0`, with optional App split in `v0.2`.

## 9. Sources

### 9.1 Live web sources (read in real browser on `2026-12-12`)

- `[S1]` GitHub Docs, *Dependabot options reference* (`cooldown`, `allow`,
  `groups`, supported ecosystems):
  <https://docs.github.com/en/code-security/reference/supply-chain-security/dependabot-options-reference>
- `[S2]` GitHub Docs, *Optimizing the creation of pull requests for Dependabot
  version updates*:
  <https://docs.github.com/en/code-security/tutorials/secure-your-dependencies/optimizing-pr-creation-version-updates>
- `[S3]` GitHub Docs, *Triggering a workflow from a workflow*:
  <https://docs.github.com/en/actions/how-tos/write-workflows/choose-when-workflows-run/trigger-a-workflow#triggering-a-workflow-from-a-workflow>
- `[S4]` GitHub Docs, *Automating Dependabot with GitHub Actions* and
  *Troubleshooting Dependabot on GitHub Actions*:
  <https://docs.github.com/en/code-security/tutorials/secure-your-dependencies/automate-dependabot-with-actions>
  and
  <https://docs.github.com/en/code-security/reference/supply-chain-security/troubleshoot-dependabot/dependabot-on-actions>
- `[S5]` `dependabot/dependabot-core` `github_actions` updater
  (`update_checker.rb`, `latest_version_finder.rb`,
  `package_details_fetcher.rb`):
  <https://raw.githubusercontent.com/dependabot/dependabot-core/main/github_actions/lib/dependabot/github_actions/update_checker/latest_version_finder.rb>
- `[S6]` `dependabot/dependabot-core` git metadata fetcher (`creatordate`):
  <https://raw.githubusercontent.com/dependabot/dependabot-core/main/common/lib/dependabot/git_metadata_fetcher.rb>
- `[S7]` `dependabot/dependabot-core` `npm_and_yarn` updater (`file_updater.rb`,
  `npm_lockfile_updater.rb`, `npmrc_builder.rb`, `latest_version_finder.rb`):
  <https://raw.githubusercontent.com/dependabot/dependabot-core/main/npm_and_yarn/lib/dependabot/npm_and_yarn/file_updater/npm_lockfile_updater.rb>
- `[S8]` `dependabot/dependabot-core` `npm_and_yarn/file_updater.rb` (grouped
  cooldown logic):
  <https://raw.githubusercontent.com/dependabot/dependabot-core/main/npm_and_yarn/lib/dependabot/npm_and_yarn/file_updater.rb>
- `[S9]` npm Docs v12, *Config*, *`npm-ci`*, *`npm-install`*, *`npm-update`*,
  *`package.json#overrides`*:
  <https://docs.npmjs.com/cli/v12/using-npm/config> and
  <https://docs.npmjs.com/cli/v12/commands/npm-ci>
- `[S10]` `npm/cli` `v12.2.2` and `latest` source (`definitions.js`, `ci.js`,
  `build-ideal-tree.js`, `reify.js`):
  <https://raw.githubusercontent.com/npm/cli/v12.2.2/workspaces/config/lib/definitions/definitions.js>
  and <https://raw.githubusercontent.com/npm/cli/v12.2.2/lib/commands/ci.js>
- `[S11]` npm Registry API & package metadata docs + live packuments
  (`npm/12.2.2`, `sigstore/latest`):
  <https://github.com/npm/registry/blob/main/docs/responses/package-metadata.md>
  and <https://registry.npmjs.org/sigstore/latest>
- `[S12]` npm Docs, *Generating provenance statements* and *Trusted publishing*:
  <https://docs.npmjs.com/generating-provenance-statements> and
  <https://docs.npmjs.com/trusted-publishers>
- `[S13]` GitHub Docs, *REST API endpoints for global security advisories*
  (`apiVersion=2026-03-10`):
  <https://docs.github.com/en/rest/security-advisories/global-advisories?apiVersion=2026-03-10>
- `[S14]` OSV.dev API 1.0 docs (`/v1/query`, `/v1/querybatch`, `/v1/vulns`):
  <https://google.github.io/osv.dev/api/>
- `[S15]` `actions/dependency-review-action` README:
  <https://github.com/actions/dependency-review-action>
- `[S16]` `actions/dependency-review-action` `action.yml` (22 inputs verified):
  <https://raw.githubusercontent.com/actions/dependency-review-action/main/action.yml>
- `[S17]` Renovate OSS & Action licenses (AGPL-3.0):
  <https://raw.githubusercontent.com/renovatebot/renovate/main/license> and
  <https://raw.githubusercontent.com/renovatebot/github-action/main/license>
- `[S18]` Renovate Docs, *Running Renovate* (Mend CE/EE EULA):
  <https://docs.renovatebot.com/getting-started/running/>
- `[S19]` Renovate Docs, *Security and Permissions*:
  <https://docs.renovatebot.com/security-and-permissions/>
- `[S20]` Renovate Docs, *Minimum Release Age* (`timestamp-required`,
  `lockFileMaintenance`, `ETARGET` retry, `github-tags`, `python-version`):
  <https://docs.renovatebot.com/key-concepts/minimum-release-age/>
- `[S21]` Renovate Docs, *Configuration Options* (`vulnerabilityAlerts`,
  `internalChecksFilter`, `postUpgradeTasks`):
  <https://docs.renovatebot.com/configuration-options/>
- `[S22]` Renovate Docs, *`nodenv`*, *`pyenv`*, and *`github-actions`* managers:
  <https://docs.renovatebot.com/modules/manager/pyenv/> and
  <https://docs.renovatebot.com/modules/manager/github-actions/>
- `[S23]` Renovate Docs, *`regex`*, *`jsonata`*, and
  *`github-release-attachments`*:
  <https://docs.renovatebot.com/modules/manager/jsonata/> and
  <https://docs.renovatebot.com/modules/datasource/github-release-attachments/>
- `[S24]` Renovate Docs, *Self-Hosted Configuration* (`allowedCommands`):
  <https://docs.renovatebot.com/self-hosted-configuration/>
- `[S25]` Node.js official release index, checksums, and `sqlite3.h`:
  <https://nodejs.org/dist/index.json>,
  <https://nodejs.org/dist/v26.15.0/SHASUMS256.txt>, and
  <https://raw.githubusercontent.com/nodejs/node/v26.15.0/deps/sqlite/sqlite3.h>
- `[S26]` Node.js Security WG core vulnerability database:
  <https://raw.githubusercontent.com/nodejs/security-wg/main/vuln/core/236.json>
- `[S27]` Node.js `process.versions` documentation:
  <https://nodejs.org/api/process.html#processversions>
- `[S28]` GitHub REST API (`gh api` live on `2026-12-12`): `nodejs/node`,
  `python/cpython`, `actions/python-versions`, `cli/cli`, `gitleaks/gitleaks`,
  `rhysd/actionlint`, `zizmorcore/zizmor`, `zizmorcore/zizmor-action`,
  `actions/checkout`, `actions/attest`, `github/codeql-action` (releases, git
  refs/tags, artifact attestations).
- `[S29]` CPython official release API and 3.15.3 changelog (`Security`):
  <https://www.python.org/api/v2/downloads/release/> and
  <https://docs.python.org/release/3.15.3/whatsnew/changelog.html>
- `[S30]` `actions/python-versions` manifest and `psf/advisory-database`:
  <https://raw.githubusercontent.com/actions/python-versions/main/versions-manifest.json>
  and <https://github.com/psf/advisory-database>
- `[S31]` `github/codeql-action` `src/defaults.json` and PyPI `zizmor` JSON:
  <https://raw.githubusercontent.com/github/codeql-action/main/src/defaults.json>
  and <https://pypi.org/pypi/zizmor/json>
- `[S32]` GitHub Docs, *Events that trigger workflows (`schedule`)* and
  *Disabling and enabling a workflow*:
  <https://docs.github.com/en/actions/reference/workflows-and-actions/events-that-trigger-workflows#schedule>
- `[S33]` GitHub Docs, *Permissions required for GitHub Apps* and *Create or
  update file contents* (`Workflows: write`):
  <https://docs.github.com/en/rest/authentication/permissions-required-for-github-apps?apiVersion=2026-03-10>
- `[S34]` GitHub Docs, *Automatically merging a pull request*:
  <https://docs.github.com/en/pull-requests/how-tos/merge-and-close-pull-requests/automatically-merging-a-pull-request>

### 9.2 Repository artifacts audited (`origin/main` at `fc359a6`)

- RFCs: [RFC-0001](../../rfcs/0001-architecture.md),
  [RFC-0004](../../rfcs/0004-threat-model.md),
  [RFC-0005](../../rfcs/0005-agent-harness.md),
  [RFC-0007](../../rfcs/0007-agent-attestation.md),
  [RFC-0008](../../rfcs/0008-repository-build-release.md),
  [RFC-0010](../../rfcs/0010-updates.md),
  [RFC-0012](../../rfcs/0012-search.md),
  [RFC-0014](../../rfcs/0014-harness-evaluation.md),
  [RFC-0015](../../rfcs/0015-agentic-development.md), and
  [rfcs/README.md](../../rfcs/README.md).
- Config, workflows, and tools: `.npmrc`, `.node-version`, `.python-version`,
  `package.json`, `.github/dependabot.yml`, `.github/tool-pins.json`,
  `.github/bot-authors.json`, `.github/actions/setup-node/action.yml`,
  `.github/workflows/{ci,codeql,merge,platforms}.yml`,
  `tools/ci/src/{fetch-tool,pins,versions,workflow-lint,merge}.ts`,
  `tools/repo-check/src/{pins,toolchain,workflows}.ts`,
  `tools/agent-hooks/src/attest/{check-commit,squash,trailers,cli}.ts`,
  `docs/features.json`, `docs/decisions.md`, `docs/design-principles.md`, and
  [docs/engineering/tool-evaluations/README.md](../engineering/tool-evaluations/README.md)
  (with 15 of the 30 individual tool records inspected).

## 10. Verification

Verified independently on `2026-12-12` by `2435-4-fact-verifier` without
consulting the author's working notes (`2435-1` to `2435-3`), checking
repository claims directly against worktree files at `fc359a6` and external
claims directly against live primary sources in Chrome (`chrome-devtools-mcp`)
and authenticated `gh api`.

**Counts (against v1.0):** 50 confirmed / 4 refuted / 1 unverifiable (55 claims
checked). All four refuted claims (V3, V12, V13, V51) and three precision notes
(V10, V25, V35) were corrected in v1.1.

| ID | v1.0 area | Claim (abridged) | Verdict (v1.0) | Direct evidence and v1.1 resolution |
| -- | --------- | ---------------- | -------------- | ----------------------------------- |
| V1-V2 | Header, section 2 | Baseline `fc359a6`, Node `v26.15.0`, npm `11.21.3`, built static files present | confirmed | `git rev-parse --short HEAD`, `node -v`, `npm -v`, directory listings |
| V3 | section 2 | Repository holds 27 tool-evaluation records | refuted | `docs/engineering/tool-evaluations/` holds **30** `.md` records (28 recommended/approved, 2 not adopted) matching `README.md` L87-131; fixed in v1.1 |
| V4-V9 | sections 2, 3 | Unbuilt files absent; `.npmrc`/version pins/`dependabot.yml`/`tool-pins.json`; `setup-node/action.yml` L42-43 & L113; `pins.ts` `text.includes` & `checkNode` L250-280 | confirmed | Direct file reads at `fc359a6` |
| V10 | sections 3, 5.3, 6.2 | `merge.ts` L642 / `squash.ts` L135 fail when a human adds a `Signed-off-by` commit to a bot PR | confirmed | `merge.ts` L642, `squash.ts` L131-139; sections 5.3 & 6.2 tightened in v1.1 to human `Signed-off-by` commits (`squash.ts` L131 already accepts agent commits) |
| V11 | sections 2, 3 | `docs/features.json` marks `F-BLD-104` passing, omits `REQ-BLD-103`, cites `REQ-BLD-036` in `F-BLD-029`, bundles `091`/`093`/`094` in `F-BLD-091` | confirmed | `docs/features.json` L327-330, L465-483 |
| V12 | section 3 | `workflows.ts` L63-116 omits `actions/cache@` and seven contract scripts | refuted | `ALLOWED_USES` omits `actions/cache@`; `CONTRACT_SCRIPTS` omits **6** scripts (4 `RFC-0008` + 2 `RFC-0015`), not 7; fixed in v1.1 |
| V13 | section 6.1 | `RFC-0008` is 2,639 lines across 115 requirements | refuted | 2,639 lines and highest ID `REQ-BLD-115` confirmed, but `RFC-0008` holds **110** requirement rows (`REQ-BLD-105`-`109` unused); fixed in v1.1 |
| V14-V24 | sections 1, 3 | `RFC-0008` L1143/1230 unknowns; `RFC-0001` Electron 45->46 & `RFC-0014` L1326-1330 contradictions; `README.md` display names; `REQ-HRN-016` deadlock; `zizmor.md` `support/locks/`; Forge/`asar` transitive paradox; repo-only GHSAs; `pins.yml` 60d omission; undocumented `workflows: write` | confirmed | Direct reads of `RFC-0001`, `0005`, `0008`, `0014`, `0015`, `README.md`, `zizmor.md`, `electron-forge.md`, `electron-asar.md`, `gh.md`, `release-please.md`, and live `gh api` |
| V25-V27 | sections 2, 3, 6.2 | `RFC-0012` Q2 open & `models.json` absent from "Toolchain pins"; missing `D40ff-008` & `D717a-005` targets; next free IDs `REQ-BLD-116+`, `REQ-SEC-165+`, `REQ-HRN-105+` | confirmed | `rfcs/0012-search.md`, `rfcs/0008`, `rfcs/0004`, `rfcs/README.md`; section 2 tightened in v1.1 to `REQ-SEC-450`, `451`, `458`-`461` |
| V28-V33 | sections 1, 4.1 | Dependabot `cooldown` syntax (`1`-`90`, default `3`, npm v7-v12), `npm_lockfile_updater.rb` `--min-release-age=<days>` and security `--min-release-age=0`, `file_updater.rb` group exclude trap, `github-actions` `%(creatordate:iso)` + fail-open, `GITHUB_TOKEN` workflow approval | confirmed | Live Chrome reads of `[S1]`-`[S8]` on `2026-12-12` |
| V34-V36 | sections 1, 4.2 | `npm/cli` `v12.2.2` `min-release-age` formula, `min-release-age-exclude` shipping in `v12.2.2`, and `npm ci` / `reify.js` not re-checking `min-release-age` on locked packages | confirmed | Live Chrome/`gh api` reads of `[S10]`; line spans tightened in v1.1 (`definitions.js` L1579-1617, `build-ideal-tree.js` L1462-1479) |
| V37 | section 4.2 | Exact outputs of the author's 5-case local npm probe (`minimatch@11.0.12`) | unverifiable | Publish date (`2026-12-08T18:07:54.116Z`), deps, local `npm 11.21.3` flag support, and `v12.2.2` code confirmed; exact run outputs not re-executed by read-only verifier |
| V38-V47 | sections 4.2-4.4 | Full vs single-version npm packument & `sigstore@5.0.2` OIDC `trustedPublisher`; Renovate AGPL-3.0, `lockFileMaintenance`, `ETARGET` retry, `.npmrc` clash, `github-tags`, `python-version`, `postUpgradeTasks`; GHSA global vs repo API; OSV API; `dependency-review-action` (MIT, `node24`, 22 inputs, no cooldown) | confirmed | Live Chrome reads and `gh api` calls across `[S11]`-`[S24]` |
| V48-V50 | sections 1, 3 | Node `index.json` `"security": true` & 2-day `date` vs `published_at` skew, `deps/sqlite/sqlite3.h` `"3.54.1"`, `security-wg/236.json`; CPython `3.15.3` `python.org` UTC date, changelog CVEs, and `actions/python-versions` 9h 10m lag | confirmed | Live Chrome reads and `gh api` calls across `[S25]`-`[S30]` |
| V51 | section 1 | GitHub Releases `asset.digest` matching `.github/tool-pins.json` across `gh`, `gitleaks`, `actionlint`, and `zizmor` (cited `[S31]`) | refuted | `gh`, `gitleaks`, `actionlint` match `tool-pins.json` and `zizmorcore/zizmor` exposes `asset.digest`, but `tool-pins.json` has no `zizmor` binary SHA-256 entries; source is `[S28]`; fixed in v1.1 |
| V52-V55 | sections 3, 5.3 | `codeql-action` `src/defaults.json` `bundleVersion`; 60-day schedule disablement; `Workflows: write` requirement; `allow_auto_merge` skipping `attest squash-body` and review | confirmed | Live Chrome reads and `gh api` calls across `[S28]`, `[S31]`-`[S34]` |
