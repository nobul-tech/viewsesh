# viewsesh: open-source scaffolding, devops and CI/CD plan

**Intent**: **Purpose**: Give the session commander a concrete, evaluated
plan for the repository layout, governance files, CI/CD, release, supply
chain and leak guard of viewsesh, using free and open-source tooling, so
the scaffolding and RFC-0000 can be written from it directly. **Scope**:
Monorepo layout, package manager, lint and format, git hooks, commit
conventions, GitHub Actions, release automation, Electron packaging, code
signing, auto-update, dependency updates, security tooling, coverage, docs
site, governance files, RFC-lite process, DCO, rulesets, and the guard that
keeps real transcripts out of the repository. NOT the application stack
(Electron vs Tauri, storage, UI framework, test frameworks: mission
7141-4). NOT transcript formats (missions 7141-1 to 7141-3). **Audience**:
Session commander 7141 and the agents that scaffold the repository.

v1.0 (2026-12-08), mission 7141-5-oss-devops.
v1.1 (2026-12-08), errata markers (7141-18).
v1.2 (2026-12-09), errata markers in sections 9.1 and 10 (4305-5-errata-b,
for mission 7141-46-followups).
v1.3 (2026-12-09), `Since` markers for the 30-day `min-release-age` and
Dependabot cooldown in sections 3, 6 and 10 (6126-3-zizmor-since, for
mission 7141-64-pins-records); section 6's also gives Dependabot's groups
(doc review 6126-10-docrev-research).
v1.4 (2026-12-09), `Since` markers for RFC-0008's `npm@12.2.2` and CI's
zizmor-action v0.8.1 in sections 3, 4.1, 4.2 and 5
(7084-1-rfc-research-fixes, for mission 7141-72-docs-followups).

Method: every version, date, licence, owner and star count below was read on
2026-12-08 with `npm view` and `gh api` (read-only probes; raw output kept in
the mission scratch directory, not committed). Web pages were read with the
chrome-devtools MCP (no WebFetch fallback was needed). Quotes are verbatim
from the cited page. Where a fact could not be verified it says "unknown" or
"verify". Nothing in this document comes from the seed corpus.

Settled decisions this plan builds on (`docs/decisions.md`):

- D7141-002 MIT; D7141-003 RFC-lite and TDD; D7141-004 three OSes;
  D7141-009 prefer free/open source.
- D7141-010 public from day 1, with leak guards before the first push.
- D7141-011 offline hash manifest in v0.1.
- D7141-012 desktop builds unsigned for now; SignPath Foundation once public.
- D7141-014 real transcripts local only.
- D7141-015 the practices in `docs/engineering/agentic-development.md` (npm,
  `npm run check`, lefthook, `fixtures/synthetic/`, `VIEWSESH_CORPUS`,
  `.sh`/`.ps1` twins, AGENTS.md).

## 1. Key findings

1. **Public repo on GitHub Free gets almost everything free.** GitHub Free
   for organizations gives "unlimited public repositories with a full feature
   set"; Actions is "free for standard GitHub-hosted runners in public
   repositories"; rulesets, artifact attestations and secret-scanning push
   protection are available for public repositories. D7141-010 (public) removes
   every cost and feature blocker found in this mission.
2. **Server-side push blocking is not available to us.** Push rulesets are
   Team-plan, private/internal only; custom secret-scanning patterns need
   GitHub Secret Protection (paid). So the transcript guard cannot be
   enforced by GitHub at push time.
3. **On a public repo, CI is too late for a leak.** A pushed branch or PR is
   public the moment it lands, and GitHub documents that removing sensitive
   data later breaks PR diffs and leaves cached views and clones. The guard's
   last reliable barrier is the local pre-commit and pre-push hook (plus a
   Claude Code agent hook); CI is the backstop that protects `main`.
4. **GitHub's new workflow lockfile (`gh actions-lock`) is Enterprise Cloud
   only.** We pin Actions by full commit SHA, as GitHub's secure-use guide
   still recommends; Dependabot keeps the SHAs current.
5. **npm, not pnpm.** GitHub documents that a pnpm 12 lockfile in its default
   two-document format (projects that pin a pnpm version) is not read by the
   dependency graph, so Dependabot alerts, security updates and
   dependency-review silently stop. npm 12 (latest 12.2.3, 2026-11-18) has
   `min-release-age`, `allowScripts` (unreviewed install scripts are
   "blocked with a warning" by default; `strict-allow-scripts` makes that an
   error) and a built-in `npm sbom`. This also matches the
   agentic-development doc (`npm ci`, `npm run check`).
6. **Biome, not ESLint, while TypeScript 7 is current.** `typescript-eslint`
   8.75.0 declares `typescript: ">=4.8.4 <6.1.0"`, while `typescript@latest`
   is 7.0.2. Biome has no TypeScript peer dependency. If 7141-4 settles on
   TypeScript 6.0.x, ESLint becomes a viable alternative again.
7. **Do not use `gitleaks-action`.** Since v2 it is not MIT and "If you are
   scanning repos that belong to an organization account, you will need to
   obtain a free license key". Run the MIT `gitleaks` binary (checksummed
   release asset) instead.
8. **Release flow fits immutable releases.** release-please supports
   `"draft": true` with `"force-tag-creation": true`; GitHub recommends
   "Create the release as a draft. Attach all associated assets ... Publish".
   Enabling immutable releases also generates a release attestation for free.
9. **npm trusted publishing (OIDC) produces provenance automatically** and
   supports staged publishing (`npm stage publish`, approved by a maintainer
   with 2FA), which keeps a human gate on every npm release. The package must
   exist before a trusted publisher can be configured, so the first publish
   is manual.
10. **Signing (D7141-012):** Apple Developer Program is "99 USD per membership
    year"; macOS auto-update needs a signed app ("This is a requirement of
    Squirrel.Mac"). SignPath Foundation is free for OSS but requires the
    project to be "already ... released in the form that should be signed"
    and makes SignPath Foundation the publisher. Azure Artifact Signing Basic
    is $9.99/month.
11. **Husky and VitePress carry yellow flags** (husky: last release
    2024-11-18, personal account; VitePress: last stable 1.6.4 on
    2025-08-05, 2.0 still alpha). Lefthook and Starlight are recommended.
12. **Synthetic SQLite and protobuf fixtures should be generated at test
    time from text sources**, never committed as binaries: diffable,
    reviewable, guardable, and they keep Scorecard's Binary-Artifacts check
    clean.
13. **Node 26 is Active LTS (since 2026-10-28) and runs `.ts` files
    directly** (verified locally: `node v26.3.1 ran TypeScript directly`), so
    the guard and repo scripts can be one cross-platform TypeScript file
    each, invoked by lefthook, agent hooks and CI alike.

## 2. Verified constraints that shape the plan

| # | Fact | Source |
|---|------|--------|
| C1 | "With GitHub Free for organizations, you can work with unlimited collaborators on unlimited public repositories with a full feature set, or unlimited private repositories with a limited feature set." Protected branches and code owners in private repos are listed under GitHub Team. | docs.github.com/en/get-started/learning-about-github/githubs-plans |
| C2 | "GitHub Actions usage is free for standard GitHub-hosted runners in public repositories". Free orgs get "$12 USD of included compute usage per month" for private repos; macOS runners cost $0.062/min, Windows $0.010/min. | same; docs.github.com/en/billing/reference/actions-runner-pricing |
| C3 | "Rulesets are available in public repositories with GitHub Free and GitHub Free for organizations". "Push rulesets are available for the GitHub Team plan in internal and private repositories". | docs.github.com/en/repositories/configuring-branches-and-merges-in-your-repository/managing-rulesets/about-rulesets |
| C4 | Push protection "Stops you from pushing secrets to public repositories on GitHub"; custom patterns "Requires GitHub Secret Protection to be enabled". | docs.github.com/en/code-security/concepts/secret-security/push-protection |
| C5 | Heading "Pin actions to a full-length commit SHA": "This helps mitigate the risk of a bad actor adding a backdoor to the action's repository". The same page calls a lockfile "the strongest protection available, and supersedes SHA pinning", but the lockfile how-to lists under "Who can use this feature?" only "GitHub Enterprise Cloud". | docs.github.com/en/actions/reference/security/secure-use; .../how-tos/secure-your-work/lock-workflow-dependencies |
| C6 | "Dependabot only creates alerts for vulnerable actions that use semantic versioning and will not create alerts for actions pinned to SHA values." | docs.github.com/en/actions/reference/security/secure-use |
| C7 | pnpm: "When pnpm writes pnpm-lock.yaml as two YAML documents, the dependency graph does not detect the dependencies in that file. This is the default format for pnpm 12 projects that pin a pnpm version." | docs.github.com/en/code-security/reference/supply-chain-security/supported-ecosystems-and-repositories |
| C8 | Dependabot `cooldown`: "If not specified, Dependabot applies a default cooldown of 3 days." | docs.github.com/en/code-security/reference/supply-chain-security/dependabot-options-reference |
| C9 | Artifact attestations: "If you are on a GitHub Free, GitHub Pro, or GitHub Team plan, artifact attestations are only available for public repositories." | github.com/actions/attest-build-provenance README |
| C10 | Immutable releases: "the assets and associated Git tag cannot be changed after publication"; "creating an immutable release automatically generates a release attestation"; enabled per repo under Settings, Releases. No plan restriction stated on the page (verify in settings). | docs.github.com/en/code-security/concepts/supply-chain-security/immutable-releases |
| C11 | Apple: "The Apple Developer Program is 99 USD per membership year." Notarization requires a "Developer ID" certificate. | developer.apple.com/programs/enroll/; developer.apple.com/documentation/security/notarizing-macos-software-before-distribution |
| C12 | SignPath Foundation: "For OSS projects, our services are free of charge." Conditions include "OSS License ... without commercial dual-licensing", "Released: The project must already be released in the form that should be signed", "The code signing certificate is issued to SignPath Foundation", and "No hacking tools ... circumvent security measures". | signpath.org; signpath.org/terms |
| C13 | Azure Artifact Signing: Basic "$9.99" per month, 5,000 signatures. Eligibility rules: unknown (not read). | azure.microsoft.com/en-us/pricing/details/artifact-signing/ |
| C14 | Electron autoUpdater: "Your application must be signed for automatic updates on macOS." "There is no built-in support for auto-updater on Linux". update.electronjs.org requires a public GitHub repo, builds on GitHub Releases, and "Builds are code-signed (macOS only)". | electronjs.org/docs/latest/api/auto-updater; electronjs.org/docs/latest/tutorial/updates |
| C15 | npm trusted publishing "requires npm CLI version 11.5.1 or later and Node version 22.14.0 or higher"; "npm automatically generates and publishes provenance attestations"; configurations created after Sep 03, 2026 "are automatically set to allow npm stage publish". `npm trust`: "Package must exist". | docs.npmjs.com/trusted-publishers; npm 11.16.0 `docs/content/commands/npm-trust.md` |
| C16 | npm 11.16.0 config: `min-release-age` ("only versions that were available more than the given number of days ago will be installed"); `strict-allow-scripts` ("turn the install-script policy from a warning into a hard error"); `npm sbom` emits SPDX or CycloneDX; `npm audit signatures` "will also verify the provenance attestations". In 11.16 the `allowScripts` field "is advisory: install scripts still run by default", and `npm approve-scripts` "is unaware of workspaces". npm 12.2.3 defines the same options; its `strict-allow-scripts` text says an uncovered dependency "will fail the install instead of being blocked with a warning", i.e. npm 12 blocks unreviewed install scripts by default. npm 12.2.3 engines: `node: "^22.22.2 \|\| ^24.15.0 \|\| >=26.0.0"`; licence Artistic-2.0. | local npm 11.16.0 docs (`docs/content/using-npm/config.md`, `commands/npm-sbom.md`, `commands/npm-audit.md`, `commands/npm-approve-scripts.md`); `gh api repos/npm/cli/contents/workspaces/config/lib/definitions/definitions.js?ref=v12.2.3`; `npm view npm` |
| C17 | `typescript-eslint@8.75.0` peerDependencies: `"typescript": ">=4.8.4 <6.1.0"`; `typescript` dist-tags: latest 7.0.2, 6.x latest 6.0.3. | `npm view` |
| C18 | gitleaks-action: "GITLEAKS_LICENSE (required for organizations, not required for user accounts)"; "Since v2.0.0 of Gitleaks-Action, the license has changed from MIT". | github.com/gitleaks/gitleaks-action |
| C19 | Contributor Covenant latest is 3.0, "licensed under CC BY-SA 4.0". | contributor-covenant.org/version/3/0/code_of_conduct/ |
| C20 | Node release schedule: v26 LTS from 2026-10-28, end 2029-04-30; v24 maintenance, end 2028-04-30. | github.com/nodejs/Release `schedule.json` |
| C21 | release-please manifest options `"draft": true` and `"force-tag-creation": true` (tag created immediately so the next run finds the previous release); `node-workspace` plugin. | github.com/googleapis/release-please `docs/manifest-releaser.md` |
| C22 | Removing sensitive data: side effects include "Broken diff view for closed pull requests" and data remaining "Directly via their commit hashes in cached views on GitHub" and "Through any pull requests that reference them". | docs.github.com/en/authentication/keeping-your-account-and-data-secure/removing-sensitive-data-from-a-repository |
| C23 | OpenSSF Scorecard checks: Binary-Artifacts, Branch-Protection, CI-Tests, CII-Best-Practices, Code-Review, Contributors, Dangerous-Workflow, Dependency-Update-Tool, Fuzzing, License, Maintained, Packaging, Pinned-Dependencies, SAST, SBOM, Security-Policy, Signed-Releases, Token-Permissions, Vulnerabilities, Webhooks. | github.com/ossf/scorecard `docs/checks.md` |
| C24 | Org `nobul-tech`: plan `free`, 2FA required `true`, default repo permission `read`. `nobul-tech/viewsesh` does not exist yet; npm name `viewsesh` returns 404 (unclaimed). | `gh api orgs/nobul-tech`, `gh api repos/nobul-tech/viewsesh`, `npm view viewsesh` |

## 3. Recommended toolset (objective 1)

One recommendation and one alternative per area. The evaluation of each
tool (version, licence, owner, flags) is in section 4.

| Area | Recommended | Alternative | Why the recommendation wins |
|------|-------------|-------------|-----------------------------|
| Runtime | Node 26 LTS (`.node-version` = `26`); unit matrix also runs the CLI and core on Node 24 (Linux only) | Node 24 only | 26 is Active LTS to 2029-04-30 (C20) and runs `.ts` scripts natively; 24 stays supported for CLI users until 2028-04-30 |
| Package manager and workspaces | npm 12.2 workspaces, pinned in `packageManager` (`npm@12.2.3`) (Since 2026-12-09: RFC-0008 "Toolchain" pins `npm@12.2.2`, which meets RFC-0004 REQ-SEC-151's 30-day age.) and installed explicitly in CI (the npm bundled with Node 26: unknown); `.npmrc`: `min-release-age=7`, `strict-allow-scripts=true`, `engine-strict=true`, `save-exact=true` (Since 2026-12-09: `min-release-age=30`, RFC-0004 REQ-SEC-151's age, per RFC-0008 "Toolchain".) | pnpm 12 | Full GitHub dependency-graph support (C7), native trusted publishing and `npm sbom` (C15, C16), no extra bootstrap tool on Windows, matches D7141-015. pnpm's stricter linking is the main loss |
| Task running | Root `package.json` scripts with `--workspaces` (`npm run check`, `check:full`, `test:corpus`) | Turborepo 2.11 (MIT, vercel org, 31k stars) | Three or four packages do not need a task graph or remote cache; one less tool. Revisit if CI exceeds 10 minutes |
| Lint and format (TS, JSON, CSS) | Biome 2.6 (`biome ci` in CI, `biome check --write` locally) | ESLint 10 + typescript-eslint 8 + Prettier 3 | One fast binary, no TypeScript peer cap (C17). Electron security lint rules that ESLint plugins offer must be replaced by tests (agentic doc section I already does this) (Erratum v1.1: agentic doc section I enforces Electron hardening by lint rules and tests; it does not replace the lint rules with tests; see Verification V27.) |
| Markdown lint | markdownlint-cli2 0.24 | Prettier `--check` for Markdown | Biome 2.6 Markdown support: unknown (not verified), so a dedicated linter; RFCs and docs are first-class artefacts |
| Git hooks | lefthook 2.3 | husky 9 + lint-staged | Single Go binary shipped through npm, parallel hooks, native Windows; husky carries yellow flags (section 4) |
| Commit convention | Conventional Commits, enforced by commitlint 21 (`commit-msg` hook and PR-title check in CI), with `trailer-exists` rules for `Signed-off-by` (DCO) and `Agent-Session` on agent commits (Since 2026-12-08: D7141-031 and RFC-0007 "DCO": agents never add `Signed-off-by`; outside human contributors do.) | commitizen (interactive prompt) | Drives release-please changelogs; commitlint verified to have `trailer-exists` |
| Merge strategy | Squash merge only; PR title = commit subject | Merge commits | Intermediate commits of a PR never reach `main`; linear, readable history |
| Release automation | release-please (action v5.0.0, `node-workspace` plugin, linked single version, `draft: true`, `force-tag-creation: true`) | Changesets 3.1 | Release PR is a human gate, versions and changelog from commit history, fits immutable releases (C10, C21) |
| Desktop packaging | electron-builder 26 (`--publish never`; the release job uploads) | Electron Forge 8 (Electron org) | One config for dmg/zip, NSIS, AppImage and deb; built-in notarization and Windows signing hooks for when D7141-012 lifts; electron-updater supports Linux AppImage. Coordinate with 7141-4 |
| Auto-update | None in v0.1 (manual download; release notes link). Later: electron-updater with the GitHub Releases provider, opt-in | update-electron-app via update.electronjs.org | macOS auto-update needs signing (C14) and D7141-012 ships unsigned; an update check is also a network call in an offline legal tool, which the commander should opt into |
| macOS signing | Unsigned for now (D7141-012); CI wired for Developer ID signing and notarization via electron-builder when secrets exist | Apple Developer Program, 99 USD/yr (C11) | Free; users clear quarantine by hand (document it). Verify that electron-builder ad-hoc signs arm64 builds so they launch on Apple silicon |
| Windows signing | Unsigned for now; apply to SignPath Foundation after the first public release (D7141-012, C12) | Azure Artifact Signing, $9.99/month (C13) | Free for OSS; first release must exist unsigned anyway |
| Linux integrity | SHA256SUMS + GitHub artifact attestations for every asset | GPG-signed SHA256SUMS | Attestations are free on public repos (C9), keyless, verifiable with `gh attestation verify` |
| Dependency updates | Dependabot version + security updates for `npm` and `github-actions`, weekly, grouped, `cooldown` 7 days (Since 2026-12-09: daily, with a cooldown equal to REQ-SEC-151's 30 days, per RFC-0008 REQ-BLD-068, D7141-094 and `.github/dependabot.yml`.) | Renovate (AGPL-3.0; Mend-hosted app) | Native, no third-party app; updates SHA-pinned actions; cooldown aligns with `min-release-age` |
| Dependency review | `actions/dependency-review-action` on PRs (fail on moderate+, licence allowlist) | osv-scanner (Google, Apache-2.0) | Native to the dependency graph npm feeds; licence gate keeps MIT-compatible deps |
| SAST | CodeQL (`javascript-typescript` and `actions` languages) on PR, push and weekly | Semgrep CE (LGPL-2.1; not evaluated in depth) | Free on public repos, results in code scanning, satisfies Scorecard SAST |
| Workflow security | zizmor (action v0.9.2) on every workflow change (Since 2026-12-09: `ci.yml` pins action v0.8.1 with zizmor 1.32.0, which meet RFC-0004 REQ-SEC-151's 30-day age, per the zizmor tool-evaluation record v1.5; v0.9.2 becomes eligible on 2026-12-24.) | actionlint 1.7 | zizmor finds injection, excessive permissions, unpinned actions; actionlint is a syntax linter with a sole maintainer |
| Supply-chain posture | OpenSSF Scorecard action (weekly + push to main, results published, badge) and the OpenSSF Best Practices badge | Scorecard CLI run by hand | Public score; its checks (C23) map one-to-one onto this plan |
| Secret scanning | GitHub secret scanning + push protection (free, public); `gitleaks` 8.30 binary in CI (full history on main, PR range on PRs); `secretlint` in pre-commit | TruffleHog (AGPL-3.0) | gitleaks binary is MIT (the action is not, C18); secretlint installs with `npm ci`, so every contributor gets it on every OS |
| Transcript leak guard | `scripts/guard-corpus.ts` (project code, section 8) in pre-commit, pre-push, the Claude Code agent hook and CI | gitleaks custom rules only | Transcript shape, identity and fixture-manifest checks are beyond a secret scanner |
| SBOM | `npm sbom --sbom-format cyclonedx` per release, attached to the release and attested | `@cyclonedx/cyclonedx-npm` 7.0 or syft (anchore/sbom-action) | Built into npm (C16); no extra dependency. Use syft later if the packaged app needs a file-level SBOM |
| Build provenance | `actions/attest-build-provenance` v4.2.2 for every release asset; immutable releases enabled | Sigstore cosign by hand (not evaluated) | SLSA provenance verifiable with `gh attestation verify`; matches the product's own provenance story |
| npm publishing | Trusted publishing (OIDC) with `npm stage publish`; commander approves with 2FA | Token publish with `--provenance` | No long-lived token; provenance automatic (C15); human gate stays |
| Coverage | Vitest v8 coverage with per-package thresholds, summary written to the job summary, HTML report as artifact | Codecov (SaaS, Sentry; action MIT) | No third-party service, no upload of code paths; thresholds fail the build locally and in CI |
| Docs site | Starlight 0.43 (Astro), deployed to GitHub Pages with `actions/deploy-pages` | VitePress | Active releases; VitePress has no stable release in 16 months (yellow). Starlight is pre-1.0: pin exact versions |
| API reference | TypeDoc 0.28 for `packages/core` (when the API is public) | none until 1.0 | Generated from TSDoc; Apache-2.0, TypeStrong org |
| Spell check (optional) | `crate-ci/typos` action 1.53 in CI | cspell 10 | Low false-positive rate, zero config; add only if docs typos become noise |
| Dead code (optional) | knip 6 in `check:full` | none | Finds unused files, exports and dependencies agents leave behind |
| Contributor licence | DCO 1.1 (`Signed-off-by`), checked by commitlint `trailer-exists` in the `commit-msg` hook and by a CI step over every PR commit; org setting "require sign-off on web-based commits" (Since 2026-12-08: D7141-031 and RFC-0007 "DCO": agents never sign off, outside humans do; CI fails a commit with both or neither of `Agent-Attestation` and `Signed-off-by`.) | CLA (CLA Assistant) | Lightweight, no contributor-licence database, records who certified each contribution (fits a provenance tool); MIT inbound = outbound |
| Branch protection | Repository rulesets on `main` and `v*` tags | Classic branch protection | Rulesets are free on public repos (C3), layer, and can be exported as JSON and committed |

## 4. Tool evaluation (objective 3)

Criteria, from the tool-evaluation rule (aitools
`reference/tool-evaluation-criteria.md`):

- Hard blocks: unverified publisher, inactive 2+ years, known advisories,
  personal fork, typosquat, excessive permissions.
- Yellow flags: <1K weekly downloads or <500 stars, sole maintainer, no
  release in 12+ months, excessive permissions, no licence, archived.

No recommended tool hits a hard block. "Released" is the date of the latest
version as published.

Known-advisory check: not run per package in this mission (would need
`npm audit` against a lockfile that does not exist yet). The first scaffold
PR runs `npm audit` and `npm audit signatures`; treat the advisory column as
"unknown until then".

### 4.1 npm packages and CLI tools

| Tool | Version | Released | Weekly dl | Licence | Owner (type) | Stars | Flags | Verdict |
|------|---------|----------|-----------|---------|--------------|-------|-------|---------|
| npm | 12.2.3 (local is 11.16.0) (Since 2026-12-09: RFC-0008 "Toolchain" pins 12.2.2, which meets RFC-0004 REQ-SEC-151's 30-day age.) | 2026-11-18 | n/a | Artistic-2.0 | npm (GitHub) | n/a | none | recommend |
| @biomejs/biome | 2.6.10 | 2026-12-03 | 31.7M | MIT OR Apache-2.0 | biomejs (org) | 26.4k | none | recommend |
| lefthook | 2.3.2 | 2026-12-07 | 11.0M | MIT | evilmartians (org) | 9.1k | none | recommend |
| @commitlint/cli, config-conventional | 21.3.0 | 2026-11-28 | 17.6M | MIT | conventional-changelog (org) | 18.9k | none | recommend |
| release-please (CLI, used by the action) | 17.12.0 | 2026-12-03 | 667k | Apache-2.0 | googleapis (org) | 7.8k | none | recommend |
| markdownlint-cli2 | 0.24.2 | 2026-11-20 | 3.37M | MIT | DavidAnson (user) | 1.0k | yellow: sole maintainer, personal account | recommend with disclosure |
| secretlint + preset-recommend | 14.1.0 / 13.1.0 | 2026-11-22 / 2026-10-26 | 2.09M / 3.21M | MIT | secretlint (org) | 1.5k | none | recommend |
| gitleaks (binary) | 8.30.1 | 2026-03-21 | n/a | MIT | gitleaks (org) | 31.7k | none (release 8.5 months old) | recommend (CI) |
| zizmor (via action) | 1.33.1 (Since 2026-12-09: CI runs 1.32.0 through action v0.8.1, per the zizmor tool-evaluation record v1.5.) | 2026-11-22 | n/a | MIT | zizmorcore (org) | 7.3k | none | recommend |
| electron-builder / electron-updater | 26.18.0 / 6.8.11 | 2026-10-20 | 10.1M / 7.87M | MIT | electron-userland (org) | 14.7k | none; its docs site already shows "next (v27)" | recommend (coordinate 7141-4) |
| @electron/notarize, @electron/osx-sign | 3.1.2 / 2.7.2 | 2026-10-09 / 2026-10-25 | 13.1M / 13.0M | MIT / BSD-2-Clause | electron (org) | 197 / 637 | yellow (notarize): <500 stars, mitigated by Electron org | later (signing) |
| @astrojs/starlight | 0.43.2 | 2026-11-26 | 3.09M | MIT | withastro (org) | 9.7k | none; pre-1.0 | recommend |
| typedoc | 0.28.20 | 2026-07-05 | 6.99M | Apache-2.0 | TypeStrong (org) | 8.5k | none | later |
| knip | 6.53.0 | 2026-12-06 | 36.8M | ISC | webpro-nl (org) | 12.8k | none | optional |
| typos (action) | 1.53.0 | 2026-12-01 | n/a | Apache-2.0 | crate-ci (org) | 4.2k | none | optional |
| Vitest, @vitest/coverage-v8 | 5.1.2 | 2026-11-25 | 206M / 73.7M | MIT | vitest-dev (org) | 17.7k | none | 7141-4 owns |
| @playwright/test | 1.65.2 | 2026-12-01 | 148M | Apache-2.0 | microsoft (org) | 102k | none | 7141-4 owns |
| TypeScript | 7.0.2 (6.0.3 on 6.x) | 2026-07-08 | 480M | Apache-2.0 | microsoft (org) | n/a | none; see C17 | 7141-4 owns |

Alternatives evaluated (not recommended as primary):

| Tool | Version | Released | Licence | Owner | Flags / reason not chosen |
|------|---------|----------|---------|-------|---------------------------|
| pnpm | 12.26.0 | 2026-12-02 | MIT | pnpm (org), 37.2k stars | none; dependency-graph gap (C7) |
| ESLint / typescript-eslint / Prettier | 10.16.0 / 8.75.0 / 3.10.2 | 2026-11-27 / 2026-12-07 / 2026-12-03 | MIT | orgs | none; TS peer cap (C17) |
| husky | 9.1.7 | 2024-11-18 | MIT | typicode (user), 35.4k stars | yellow: no release in 12+ months; sole maintainer |
| lint-staged | 17.7.0 | 2026-12-06 | MIT | lint-staged (org) | none; not needed with lefthook `{staged_files}` |
| @changesets/cli | 3.1.0 | 2026-11-27 | MIT | changesets (org) | none |
| semantic-release | 26.0.2 | 2026-12-07 | MIT | semantic-release (org) | none; no release-PR gate, monorepo needs plugins |
| @electron-forge/cli | 8.0.1 | 2026-09-29 | MIT | electron (org) | none |
| update-electron-app | 3.3.0 | 2026-06-28 | MIT | electron (org) | none; needs signed macOS builds (C14) |
| VitePress | 1.6.4 stable (2.0.0-alpha.21) | 2025-08-05 | MIT | vuejs (org) | yellow: no stable release in 12+ months |
| @cyclonedx/cyclonedx-npm | 7.0.1 | 2026-11-13 | Apache-2.0 | CycloneDX (org) | none; `npm sbom` makes it redundant |
| syft | 1.57.2 | 2026-11-16 | Apache-2.0 | anchore (org) | none |
| osv-scanner | 2.7.1 | 2026-11-09 | Apache-2.0 | google (org) | none |
| cspell | 10.7.0 | 2026-12-02 | MIT | streetsidesoftware (org) | none |
| Turborepo | 2.11.14 | 2026-12-06 | MIT | vercel (org) | none; not needed yet |
| Renovate | 45.22.0 | 2026-12-08 | AGPL-3.0 | renovatebot (org) | none for use; AGPL only matters if self-hosted and modified |
| TruffleHog | 3.100.1 | 2026-11-23 | AGPL-3.0 | trufflesecurity (org) | none |
| Semgrep | 1.188.0 | 2026-12-02 | LGPL-2.1 | semgrep (org) | none; CodeQL suffices |
| actionlint | 1.7.12 | 2026-03-30 | MIT | rhysd (user) | yellow: sole maintainer |
| gitleaks-action | 3.0.0 | 2026-05-30 | not MIT (C18) | gitleaks (org) | blocker for us: licence key required for orgs |
| gh-actions-lock | 0.5.1 | 2026-11-19 | MIT | github (org) | not usable: GitHub Enterprise Cloud only (C5) |
| license-checker-rseidelsohn | 5.0.1 | 2026-05-27 | BSD-3-Clause | RSeidelsohn (user), 204 stars | yellow: sole maintainer, <500 stars; use `npm sbom` licence data instead |
| electron-vite | 6.0.0 | 2026-10-14 | MIT | alex8088 (user), 5.7k stars | yellow: sole maintainer (7141-4's call) |
| @electron/fuses | 2.1.3 | 2026-06-29 | MIT | electron (org), 58 stars | yellow: <500 stars, mitigated by Electron org (7141-4: fuses and ASAR integrity for release hardening) |

### 4.2 GitHub Actions, pinned by full commit SHA

Policy: every `uses:` names a full 40-character commit SHA followed by the
version as a comment, for example
`uses: actions/checkout@3d3c42e5aac5ba805825da76410c181273ba90b1 # v7.0.1`.
Dependabot (`github-actions` ecosystem) proposes SHA bumps and keeps the
comment in step; zizmor's `unpinned-uses` audit, configured to require hash
pins for every action (first-party ones included), fails any other
reference; Scorecard checks it (Pinned-Dependencies). Each SHA below was
resolved with `gh api` from the release tag in the action's own repository
(dereferencing annotated tags); two were re-checked with
`gh api repos/<repo>/commits/<tag>` and matched. Re-resolve at scaffold
time: these are 2026-12-08 values.

| Action | Version | Commit SHA | Released | Licence | Owner | Stars | Flags | Use |
|--------|---------|-----------|----------|---------|-------|-------|-------|-----|
| actions/checkout | v7.0.1 | 3d3c42e5aac5ba805825da76410c181273ba90b1 | 2026-07-20 | MIT | actions | 9.1k | none | all jobs (`persist-credentials: false`) |
| actions/setup-node | v7.2.0 | 8fccf151e3ba8038c300f83b40c8fd1e94f9c5ce | 2026-12-02 | MIT | actions | 5.0k | none | all Node jobs (`node-version-file`, npm cache) |
| actions/upload-artifact | v7.0.2 | cf430e030ddbb5b0abf93d22962f4752f3646cd9 | 2026-10-07 | MIT | actions | 4.3k | none | test reports, builds |
| actions/download-artifact | v8.0.2 | 9000827ccba6bdab643e8b6fd33ac0654aef8333 | 2026-10-07 | MIT | actions | 1.9k | none | release assembly |
| github/codeql-action (init, analyze, upload-sarif) | v4.39.5 | 915412ff23e8b7659517e607487dbeae018f2934 | 2026-11-24 | MIT | github | 1.7k | none | CodeQL, Scorecard SARIF, zizmor SARIF |
| actions/dependency-review-action | v5.0.1 | bbc44d14a204704ccc493733616cd1e93a0321ec | 2026-11-17 | MIT | actions | 939 | none | PRs |
| ossf/scorecard-action | v2.6.0 | 23f22cd43608bae7a1f1fa2603d7314dee9538a5 | 2026-11-19 | Apache-2.0 | ossf | 437 | yellow: <500 stars, mitigated by OpenSSF org | weekly |
| zizmorcore/zizmor-action | v0.9.2 (Since 2026-12-09: `ci.yml` pins v0.8.1, commit `45d7276c9ca790aabd705e31ca99c6185c3e76dd`, per the zizmor tool-evaluation record v1.5; v0.9.2 becomes eligible on 2026-12-24.) | 1b4550e929643b8b26a62303c6bd64814271a4f1 | 2026-11-24 | MIT | zizmorcore | 191 | yellow: <500 stars, mitigated by tool's own org (7.3k-star tool) | workflow changes |
| googleapis/release-please-action | v5.0.0 | 45996ed1f6d02564a971a2fa1b5860e934307cf7 | 2026-04-22 | Apache-2.0 | googleapis | 2.6k | none | release |
| actions/attest-build-provenance | v4.2.2 | 4d101475d8b20a2381f78447822ac1eab6504dd8 | 2026-08-06 | MIT | actions | 1.1k | none | release assets, SBOM |
| actions/configure-pages | v6.0.0 | 45bfe0192ca1faeb007ade9deae92b16b8254a0d | 2026-03-25 | MIT | actions | 257 | yellow: <500 stars, mitigated by GitHub org | docs |
| actions/upload-pages-artifact | v5.0.0 | fc324d3547104276b827a68afc52ff2a11cc49c9 | 2026-04-10 | MIT | actions | 535 | none | docs |
| actions/deploy-pages | v5.0.1 | 368f82528645a54fb793d4d04e342629a3f51346 | 2026-09-01 | MIT | actions | 975 | none | docs |
| crate-ci/typos (optional) | v1.53.0 | 530a344fe896d73d3051f14d9985d10463c95fba | 2026-12-01 | Apache-2.0 | crate-ci | 4.2k | none | lint (optional) |
| SignPath/github-action-submit-signing-request (later) | v3.2 | a2c5b60d9c75f073142b653c354b632eedce097b | 2026-11-20 (commit date; tags, no GitHub Release) | none found | SignPath (org) | 15 | yellow: no LICENSE file, <500 stars | only once SignPath approves (D7141-012) |

Not used, with reason: `pnpm/action-setup` (npm chosen), `actions/cache`
(setup-node caches npm), `gitleaks/gitleaks-action` (C18; run the binary),
`codecov/codecov-action` (local coverage), `anchore/sbom-action`
(`npm sbom`), `amannn/action-semantic-pull-request` (personal account; the
PR title is checked with commitlint instead), `step-security/harden-runner`
(Apache-2.0, 1.3k stars; optional egress auditing, can be added later),
`dcoapp/app` (hosted app, last release 2022-01-18: yellow; replaced by a CI
step), `github/gh-actions-lock` (C5).

Third-party binaries downloaded in CI (gitleaks) are fetched from the
pinned GitHub release and verified against the release's
`gitleaks_8.30.1_checksums.txt` before use.

Workflow-level rules (enforced by zizmor): top-level `permissions: {}` or
`contents: read`, widened per job only; no `pull_request_target`; untrusted
values (PR title, branch names) passed through `env:` and never interpolated
into `run:`; `persist-credentials: false` on checkout; `id-token: write` only
in the release, attestation and Scorecard jobs.

## 5. Repository layout (objective 2)

```text
viewsesh/
├── .github/
│   ├── workflows/
│   │   ├── ci.yml               # guard, lint, typecheck, unit (3 OS), e2e (3 OS), build (3 OS), dependency review, ci-ok
│   │   ├── codeql.yml           # javascript-typescript + actions; PR, main, weekly
│   │   ├── scorecard.yml        # weekly + push to main; publishes results
│   │   ├── zizmor.yml           # on changes under .github/
│   │   ├── release.yml          # release-please; build, attest, SBOM, upload, publish draft; npm stage publish
│   │   └── docs.yml             # build Starlight, deploy to GitHub Pages
│   ├── ISSUE_TEMPLATE/
│   │   ├── config.yml           # blank issues off; security and discussions links
│   │   ├── bug_report.yml
│   │   ├── feature_request.yml
│   │   └── harness_support.yml  # request support for a new AI CLI harness
│   ├── PULL_REQUEST_TEMPLATE.md
│   ├── CODEOWNERS
│   ├── dependabot.yml
│   └── rulesets/                # exported ruleset JSON (main, tags), applied with gh api
├── .claude/                     # project skills, hooks, settings (D7141-015)
├── .cursor/                     # Cursor equivalents
├── apps/
│   └── desktop/                 # Electron app
│       ├── src/{main,preload,renderer}/
│       ├── e2e/                 # Playwright Electron tests (synthetic fixtures only)
│       ├── build/               # icons, entitlements, installer assets
│       ├── electron-builder.yml
│       ├── AGENTS.md
│       └── package.json
├── packages/
│   ├── core/                    # parsers, normalized model, dedup, store, hash manifest
│   │   ├── src/
│   │   ├── test/{unit,integration,conformance,corpus}/
│   │   ├── AGENTS.md
│   │   └── package.json
│   └── cli/                     # `viewsesh` command
│       ├── src/
│       ├── test/
│       └── package.json
├── docs/                        # Starlight site workspace (published) + internal docs (not published)
│   ├── src/content/docs/        # user and contributor guides (published)
│   ├── astro.config.mjs
│   ├── package.json
│   ├── decisions.md             # decision log (exists)
│   ├── engineering/             # agentic-development.md (exists)
│   ├── research/                # mission research (exists)
│   ├── features.json            # feature list (D7141-015)
│   ├── progress.md              # progress log (D7141-015)
│   └── traceability.md          # generated requirement -> test map
├── rfcs/
│   ├── README.md                # process summary and index table
│   ├── 0000-template.md         # (Since 2026-12-08: the template is rfcs/TEMPLATE.md.)
│   └── NNNN-<slug>.md           # RFC-0000 is the RFC process itself
├── fixtures/
│   └── synthetic/
│       ├── README.md            # fixtures policy (section 8.3)
│       ├── MANIFEST.json        # every fixture: path, sha256, generator, harness, synthetic: true
│       ├── generators/          # TypeScript generators, seeded, deterministic
│       ├── claude-code/         # *.jsonl text fixtures
│       ├── cursor/              # *.sql text; store.db built at test time
│       ├── antigravity/         # text sources; *.pb built at test time (if decodable, mission 7141-3)
│       └── codex/  gemini/      # per harness, as supported
├── scripts/
│   ├── guard-corpus.ts          # transcript leak guard (section 8)
│   ├── check-dco.ts
│   ├── trace.ts                 # requirement traceability
│   ├── features-check.ts
│   ├── bootstrap.sh
│   └── bootstrap.ps1            # .sh/.ps1 twins only where a shell is required (D7141-015); logic lives in .ts
├── .editorconfig
├── .gitattributes
├── .gitignore
├── .gitleaks.toml               # extends default rules; transcript markers
├── .node-version
├── .npmrc
├── .markdownlint-cli2.jsonc
├── .release-please-manifest.json
├── AGENTS.md
├── CHANGELOG.md                 # release-please managed
├── CITATION.cff
├── CLAUDE.md                    # imports @AGENTS.md
├── CODE_OF_CONDUCT.md
├── CONTRIBUTING.md
├── GOVERNANCE.md
├── LICENSE
├── PRIVACY.md
├── README.md
├── SECURITY.md
├── SUPPORT.md
├── biome.json
├── commitlint.config.ts
├── lefthook.yml
├── package.json                 # workspaces: packages/*, apps/*, docs; packageManager npm@12.2.3 (Since 2026-12-09: npm@12.2.2, RFC-0008 "Toolchain".)
├── package-lock.json
├── release-please-config.json
├── tsconfig.base.json
└── vitest.config.ts             # projects: unit, integration, conformance; corpus only when VIEWSESH_CORPUS is set
```

Layout decisions:

- `apps/` holds deployables, `packages/` holds libraries; the CLI is a
  package because it is published to npm.
- `docs/` is both the Starlight workspace and the home of internal
  documents; only `docs/src/content/docs/` is published, so `research/`,
  `engineering/` and `decisions.md` stay where they already are.
- Tests sit beside each package (`test/`), split by tier so Vitest projects
  select them by directory. Requirement IDs go in test names (D7141-015).
- Fixtures are top-level because every package and the E2E suite share them.
- Repo scripts are TypeScript run by Node 26 directly (one file, every OS).
  `.sh`/`.ps1` twins remain only for `bootstrap`, which must run before Node
  is installed. This narrows D7141-015's "every script has twins"; see open
  question Q7. (Since 2026-12-08: Q7 is answered by D7141-035; root `AGENTS.md`
  puts repo scripts and agent hooks in `tools/`; see Verification,
  Observations.)

`.gitattributes`:

```text
* text=auto eol=lf
fixtures/synthetic/** -text
*.png binary
*.icns binary
*.ico binary
```

`fixtures/synthetic/** -text` keeps fixture bytes identical on Windows
checkouts, so SHA-256 values in `MANIFEST.json` and lossless round-trip tests
hold on every OS.

## 6. Governance files and what each contains

| File | Contents outline |
|------|------------------|
| `LICENSE` | MIT licence text, `Copyright (c) 2026 <holder>` (holder: Q1) |
| `README.md` | One-line purpose; badges (CI, Scorecard, OpenSSF Best Practices, licence, latest release); screenshot from synthetic data; supported harnesses table (Claude Code, Cursor agent CLI, Antigravity, others, with status); install per OS with the unsigned-build steps (Gatekeeper quarantine removal on macOS, SmartScreen "More info, Run anyway" on Windows); quick start (drag a folder; CLI `viewsesh ingest <dir>`); privacy in one paragraph (offline, no telemetry, local store path); integrity model summary (D7141-011) with a link to the RFC; links to docs, CONTRIBUTING, SECURITY; licence |
| `CONTRIBUTING.md` | Bootstrap (`scripts/bootstrap.sh` / `.ps1`); the TDD rule (failing test committed first; requirement IDs in test names); `npm run check` and `check:full`; Conventional Commits with examples; DCO sign-off (`git commit -s`) and why; `Agent-Session` trailer for AI-assisted commits; AI-assisted contribution policy (disclose, the human submitter is responsible, same review bar); when an RFC is needed; fixtures policy summary with a link to `fixtures/synthetic/README.md` and the hard rule "never attach or commit a real transcript"; PR size (<400 lines) and checklist; how releases happen |
| `CODE_OF_CONDUCT.md` | Contributor Covenant 3.0, with its CC BY-SA 4.0 attribution (C19); enforcement contact (Q2) |
| `SECURITY.md` | Supported versions; report through GitHub private vulnerability reporting (enable it in settings); what is in scope (hostile transcript input, renderer escape, path traversal, integrity-manifest bypass, supply chain); "never send real transcripts: send a minimal synthetic reproduction"; response targets (acknowledge in 3 business days, triage in 10); disclosure policy; how releases are verified (`gh attestation verify`, SHA256SUMS) |
| `GOVERNANCE.md` | Model: maintainer-led (the commander is lead maintainer); roles (lead maintainer, maintainers, contributors, agent contributors); decisions: `docs/decisions.md` for project decisions, RFCs for design, lazy consensus on PRs; how a contributor becomes a maintainer; how governance itself changes (an RFC) |
| `SUPPORT.md` | Where to ask (GitHub Discussions), where to file bugs, what is not supported (recovering other people's sessions, legal advice) |
| `PRIVACY.md` | What viewsesh reads (only folders the user drops or names), what it stores and where (per OS app-data path), that it makes no network calls (and, if update checks are ever added, that they are opt-in), how to delete the store. Required anyway by SignPath's conditions for software that transfers data; valuable for legal users |
| `CITATION.cff` | Citation metadata (title, version, licence, repository URL, authors) so the tool can be cited in reports and filings |
| `CHANGELOG.md` | Generated by release-please from Conventional Commits |
| `AGENTS.md`, `CLAUDE.md` | Per D7141-015: commands, layout, rules, definition of done; `CLAUDE.md` imports `@AGENTS.md` |
| `.github/CODEOWNERS` | `*` -> lead maintainer; explicit lines for `packages/core/src/{hash,manifest,store}/**`, `scripts/guard-corpus.ts`, `fixtures/**`, `.github/**`, `.gitleaks.toml`, `.gitignore`, `.gitattributes` |
| `.github/PULL_REQUEST_TEMPLATE.md` | Summary; requirement IDs / RFC link; tests (red commit, green commit); "Test changes" (any weakened assertion); evidence (test output, synthetic screenshots for UI); "Review after" (old -> new); checklist: no real transcript data, DCO sign-off, docs updated, `npm run check` passed (Since 2026-12-08: D7141-031 and RFC-0007 "DCO": DCO sign-off applies to outside human contributors only; agent commits carry `Agent-Attestation`.) |
| `.github/ISSUE_TEMPLATE/bug_report.yml` | Issue form: version, OS, harness and its version, steps, expected/actual, a required checkbox "I have not pasted real transcript content; my repro uses synthetic data", log excerpt field with the same warning |
| `.github/ISSUE_TEMPLATE/feature_request.yml` | Problem, proposed behaviour, alternatives, "needs an RFC?" |
| `.github/ISSUE_TEMPLATE/harness_support.yml` | Harness name, version, OS, where it stores sessions, format (JSONL, SQLite, protobuf, other), public documentation links; asks for a description of the schema, never sample data |
| `.github/ISSUE_TEMPLATE/config.yml` | `blank_issues_enabled: false`; contact links: security policy, Discussions |
| `.github/dependabot.yml` | `npm` (directory `/`, weekly, `cooldown.default-days: 7`, groups: dev tooling, electron, production deps) and `github-actions` (weekly, grouped) (Since 2026-12-09: daily, with a 30-day cooldown and one group per ecosystem, per `.github/dependabot.yml`; see section 3, "Dependency updates".) |
| `rfcs/README.md`, `rfcs/0000-template.md` (Since 2026-12-08: the template is `rfcs/TEMPLATE.md`; see Verification, Observations.) | Section 7 |

## 7. RFC-lite process (input to RFC-0000)

Modelled on the Rust and React RFC processes, reduced for a project with one
lead maintainer and agent contributors. The agentic-development doc already
fixes the template sections (it adds Requirements and Security and privacy to
the brief's list); this plan keeps them.

- **When an RFC is required**: a new harness adapter; any change to the
  stored data model, hashing or the integrity manifest (D7141-011); a new
  dependency in `packages/core`; a change to what leaves the machine; a
  change to the process itself. Bug fixes, refactors and docs do not need one.
- **File and number**: `rfcs/NNNN-<slug>.md`, four-digit sequential numbers
  assigned by the author at PR time (next free number); RFC-0000 is the
  process.
- **Template** (`rfcs/0000-template.md`): front matter (RFC number, title,
  status, authors, created, updated, tracking issue, supersedes); Summary;
  Motivation; Requirements (EARS form, IDs such as `REQ-ING-003`); Design;
  Alternatives; Security and privacy (including leak and integrity impact);
  Test plan (which requirement each test proves; fixtures needed);
  Unresolved questions; Version history. (Since 2026-12-08: the template
  is `rfcs/TEMPLATE.md`, not `rfcs/0000-template.md`.)
- **Statuses**: Draft -> Proposed (PR open) -> Accepted (merged) ->
  Implemented (all requirements have passing tests) | Rejected | Withdrawn |
  Superseded by RFC-NNNN. (Since 2026-12-08: RFC-0000 "Lifecycle" has no
  Draft or Withdrawn status; see `rfcs/0000-rfc-process.md`.)
- **Flow**: open a PR adding the RFC as Proposed; comment period of at least
  2 working days (lead maintainer may shorten for urgent fixes and says
  why); lead maintainer merges as Accepted or closes as Rejected with
  reasons; implementation PRs cite requirement IDs; `scripts/trace.ts` flips
  an RFC to Implemented only when every requirement has a test.
- **Index**: `rfcs/README.md` holds a table (number, title, status, link),
  checked by a CI step so it cannot drift.
- RFCs are versioned documents (v1.0, v1.1 ...) with a version history
  section, matching the commander's versions-not-drafts practice.

## 8. Transcript leak guard (objective 4)

Threat: a real transcript, or a fragment of one, reaches the public repo.
Routes: a corpus file copied into `fixtures/`; a test snapshot, log or
Playwright trace generated from real data; a pasted excerpt in docs, an
issue or an RFC; a research artefact; an exported HTML/JSON file; a
`.db`/`.vscdb`/`.pb` file; a commit made with `--no-verify`.

Defence in depth (Swiss-cheese): five layers, each catching what the one
before misses.

### 8.1 Layer 1: `.gitignore`

```gitignore
# real data and anything derived from it
/corpus/
/.corpus-out/
*.viewsesh
.viewsesh/
.viewsesh-guard.local
# transcript-shaped and database files anywhere except synthetic fixtures
*.jsonl
*.ndjson
*.db
*.db-wal
*.db-shm
*.sqlite
*.sqlite3
*.vscdb
*.pb
!/fixtures/synthetic/**/*.jsonl
# test output
coverage/
test-results/
playwright-report/
blob-report/
# build output
dist/
out/
release/
node_modules/
.scratch/
```

Synthetic `.sql` sources are text and need no exception; databases and
protobuf files are built at test time into the OS temp directory.

### 8.2 Layer 2: `scripts/guard-corpus.ts`

One TypeScript script, run by Node 26, used by every layer below. Modes:
`--staged` (pre-commit), `--pre-push` (refs from git's pre-push stdin),
`--range <base>..<head>` (PR: every commit, not just the final tree),
`--tree` (CI on `main`). Placeholders in angle brackets (`/Users/<name>/`)
never match the identity rule, so documentation can describe the patterns.
Exit 1 with file, line, rule and the command to reproduce; never prints the
matched content (prints a SHA-256 prefix and a byte offset instead), so the
guard's own output can be pasted into an issue safely.

| Rule | Check |
|------|-------|
| G1 Path | Files with transcript or database extensions (`.jsonl`, `.ndjson`, `.db`, `.db-wal`, `.db-shm`, `.sqlite`, `.sqlite3`, `.vscdb`, `.pb`) are rejected anywhere except `.jsonl` under `fixtures/synthetic/`; binary databases are rejected everywhere |
| G2 Manifest | Every file under `fixtures/synthetic/` is listed in `MANIFEST.json` with its SHA-256, generator and `synthetic: true`; any mismatch or unlisted file fails. In CI, the generators are re-run and must reproduce every fixture byte for byte |
| G3 Marker | Every synthetic session carries the marker `viewsesh-synthetic-fixture` in a designated field per harness (for Claude Code: the working-directory field is `/synthetic/viewsesh-fixture/...`; exact fields per harness from missions 7141-1 to 7141-3). Transcript-shaped content without the marker fails |
| G4 Shape | Any tracked text file (including docs, RFCs, research, test files, `__snapshots__/`) containing a JSON object that has three or more of a harness's envelope keys (list generated from the 7141-1 field catalog; for Claude Code, keys such as `sessionId`, `parentUuid`, `uuid`, `cwd`, `gitBranch`) fails unless G3's marker is present |
| G5 Identity | Home-directory paths (`/Users/<name>/`, `/home/<name>/`, `C:\Users\<name>\`) other than the reserved fixture user, and email addresses outside reserved domains (`example.com`, `example.org`, `example.net`, `.test`, `.invalid`, `.example`) fail. Exceptions go in `.guard-allow` (tracked, CODEOWNERS-protected), each with a reason |
| G6 Size | New files over 1 MiB fail (unless allowlisted with a reason); fixtures over 256 KiB fail |
| G7 Local denylist | Terms in `.viewsesh-guard.local` (gitignored: client and matter names, the developer's own user name, corpus paths) fail. Local only; never committed, never sent to CI |
| G8 Corpus path | Any staged path inside `$VIEWSESH_CORPUS`, and any file containing that path string, fails |
| G9 Tier hygiene | No workflow file sets `VIEWSESH_CORPUS`; no corpus-tier test file uses snapshot matchers |

`gitleaks` (secrets) and `secretlint` complement G1 to G9; they do not
replace them.

### 8.3 Layer 3: fixtures policy (`fixtures/synthetic/README.md`)

1. Every fixture is synthetic and produced by a checked-in, seeded generator
   in `fixtures/synthetic/generators/`. Hand-written fixtures are allowed
   only for malformed-input cases and still need a manifest entry.
2. Fixtures mirror the structure of real formats (from the field catalogs of
   missions 7141-1 to 7141-3), never their content. Agents may read the real
   corpus locally to learn a structure, then write a generator from the
   structure; they never copy a value.
3. Reserved values only: users `fixture-user`, emails at `example.com`,
   paths under `/synthetic/viewsesh-fixture/`, UUIDs derived from a fixed
   namespace and the seed, timestamps from a fixed epoch, prompts and model
   output from a small lorem-style vocabulary.
4. Binary formats (SQLite, protobuf) are committed as text sources (`.sql`,
   JSON/textproto) and built at test time.
5. New fixtures need CODEOWNERS review.

### 8.4 Layer 4: hooks (local and agent)

`lefthook.yml`:

- `pre-commit` (parallel): `biome check --write {staged_files}`;
  `node scripts/guard-corpus.ts --staged`; `secretlint {staged_files}`.
- `commit-msg`: `commitlint --edit` (Conventional Commits, `Signed-off-by`,
  `Agent-Session` for agent commits). (Since 2026-12-08: D7141-031 and RFC-0007
  "DCO": agents never add `Signed-off-by`; outside human contributors do.)
- `pre-push`: `node scripts/guard-corpus.ts --pre-push`, which reads the
  refs git passes on stdin and scans every commit being pushed (remote SHA
  to local SHA; for a new branch, `origin/main` to local SHA), so commits
  made with `--no-verify` are still caught; then `npm run check`.

Claude Code project hook (`.claude/settings.json`): a `PreToolUse` hook on
`Bash` commands matching `git commit` or `git push` runs the same guard and
blocks on failure. Agents cannot skip it with `--no-verify`, and it runs even
in worktrees where lefthook was not installed. Cursor gets the equivalent in
`.cursor/` where its hooks allow.

### 8.5 Layer 5: CI (backstop for `main`)

`ci.yml` job `guard` (ubuntu, first job, required check):
`guard-corpus.ts --range` over all PR commits plus `--tree`; regenerate
fixtures and `git diff --exit-code`; `gitleaks git --log-opts=<base>..<head>`
on PRs and full history on `main`. A failing `guard` blocks merge through the
ruleset. Squash-only merging keeps intermediate PR commits out of `main`
history.

GitHub-native: secret scanning and push protection on (free, public).

### 8.6 Opt-in corpus test tier

- Enabled only when `VIEWSESH_CORPUS` names a directory (D7141-015).
  `npm run test:corpus` runs the Vitest `corpus` project; the default
  `npm test` never includes it.
- Refuses to run when `CI` is set (fails, not skips, so a misconfigured
  workflow is loud).
- Reads the corpus read-only; ingests into a temporary store under the OS
  temp directory, deleted at the end; or into `VIEWSESH_CORPUS_OUT`
  (default `.corpus-out/`, gitignored).
- Output is metrics only: file and record counts, parse-error classes,
  dedup ratio, timings, and per-file SHA-256 prefixes with line numbers for
  failures. Assertion helpers never include record content in messages;
  Vitest diff truncation is set low as a second net.
- No snapshot matchers in corpus tests (G9); snapshot updating disabled for
  the project.
- E2E runs against the corpus (manual, local) write traces and screenshots
  under `.corpus-out/` only.
- The metrics report doubles as the tool-validation record for legal use
  (agentic doc, section D); it is stored privately, never committed.

### 8.7 If a leak happens anyway

Runbook in `SECURITY.md` (maintainers section): delete the branch or close
the PR at once; if it reached `main`, rewrite history with `git filter-repo`;
contact GitHub Support to purge cached views and PR refs (C22); notify
anyone whose data leaked, as the maintainers' obligations require; record an
incident and add a guard rule that would have caught it. (Since 2026-12-09:
the notification step made neutral by leak check 7141-27.)

### 8.8 Before the first push (D7141-010)

1. Scaffold with the guard, `.gitignore`, `.gitattributes`, lefthook and the
   agent hook in the first commit.
2. Run `guard-corpus.ts --tree` and `gitleaks dir` over the whole working
   tree, including `docs/research/`: the research artefacts were produced
   by analysing the real corpus and are the largest input no guard has
   checked yet.
3. Run the full check locally (`npm run check:full`) and push only after
   the leak check passes, as D7141-010 requires. A private staging repo adds no
   protection here: the same commits become public on the first push to
   the public repo.

## 9. CI/CD design

### 9.1 `ci.yml` (on `pull_request`, `push` to `main`)

| Job | Runner | What | Required |
|-----|--------|------|----------|
| guard | ubuntu-latest | Section 8.5 | yes |
| lint | ubuntu-latest | `biome ci`; markdownlint-cli2; commitlint on the PR title (from `env:`); DCO check over PR commits; `rfcs/README.md` index check | yes |
| typecheck | ubuntu-latest | `tsc -b` | yes |
| unit | matrix: ubuntu-latest, windows-latest, macos-latest (Node 26) + ubuntu Node 24 | `npm ci`; Vitest unit, integration and conformance projects; coverage with thresholds on ubuntu; JUnit and coverage HTML as artifacts | yes |
| e2e | matrix: the three OSes | build the app; Playwright Electron tests (Linux under `xvfb-run`); traces and screenshots uploaded on failure; per-OS visual baselines | yes |
| build | matrix: the three OSes | `electron-builder --publish never`; installers as artifacts (7-day retention) | yes |
| dependency-review | ubuntu-latest, PR only | fail on moderate+; licence allowlist (MIT, ISC, BSD-2/3-Clause, Apache-2.0, 0BSD, BlueOak-1.0.0, CC0-1.0, Python-2.0, Unlicense; Electron's bundled licences reviewed once) | yes |
| ci-ok | ubuntu-latest | `needs:` all of the above; the one required status from this workflow (the ruleset also requires CodeQL, section 9.4) | yes |

Settings: `concurrency` cancels superseded PR runs; `timeout-minutes` on
every job; `npm ci` with `--ignore-scripts` is not possible (Electron needs
its postinstall), so `strict-allow-scripts` plus `allowScripts` in
`package.json` is the control. (Erratum v1.2: Electron 42 and later have
no install script, so Electron does not stop `npm ci --ignore-scripts`; it
fetches its binary with `install-electron` or at first run; see the
[Electron record](../engineering/tool-evaluations/electron.md),
"Provenance" and "Install method".) Verify at scaffold time that
`allowScripts` in the root `package.json` governs workspace installs (C16
notes `approve-scripts` is "unaware of workspaces").

Cost: public repo, standard runners: free (C2). If the repo ever goes
private, the macOS matrix alone would exhaust the $12 credit in about 190
minutes a month.

### 9.2 Other workflows

- `codeql.yml`: languages `javascript-typescript` and `actions`; PR, `main`,
  weekly cron.
- `scorecard.yml`: weekly and on push to `main`; `publish_results: true`;
  SARIF to code scanning; needs `id-token: write` and
  `security-events: write`.
- `zizmor.yml`: on PRs touching `.github/**`; SARIF to code scanning.
- `docs.yml`: on `main` changes under `docs/`; build Starlight; deploy with
  configure-pages, upload-pages-artifact, deploy-pages.

### 9.3 `release.yml`

1. On push to `main`: release-please opens or updates the release PR
   (version bump, CHANGELOG). The commander merging it is the release gate.
2. On merge: release-please creates the tag and a draft GitHub Release
   (`draft: true`, `force-tag-creation: true`).
3. Build matrix (three OSes): `electron-builder --publish never`; signing
   steps run only when their secrets exist (macOS: `CSC_LINK`,
   `APPLE_API_KEY` ...; Windows: SignPath submission), so D7141-012 can lift
   without workflow surgery.
4. Assemble: SHA256SUMS, `npm sbom --sbom-format cyclonedx` (and SPDX),
   `actions/attest-build-provenance` over every asset and the SBOM; upload
   with `gh release upload`.
5. npm: `npm stage publish` for the CLI (and core, if published: Q4) using
   trusted publishing (provenance automatic); the commander approves with
   `npm stage approve` and 2FA.
6. Publish the draft (`gh release edit --draft=false`); with immutable
   releases enabled the tag and assets lock and GitHub adds a release
   attestation.

First-time steps: publish `viewsesh` once by hand (2FA) so the package
exists, then `npm trust github viewsesh --file release.yml` (C15).

Targets: macOS dmg and zip (arm64 and x64, or universal: 7141-4), Windows
NSIS (x64; arm64 if the stack supports it), Linux AppImage and deb (x64,
arm64).

### 9.4 Repository settings (applied by script from `.github/rulesets/`)

- Ruleset `main`: require PR; required statuses `ci-ok` (which depends on
  `guard`) and the CodeQL analysis; require conversation resolution; squash
  only; block force-push and deletion; required approvals 0 while there is
  one maintainer (agents push as the commander's account and GitHub refuses
  self-approval), raised to 1 when a second maintainer joins (Q5).
- Ruleset `v*` tags: only the release workflow (GitHub Actions bypass) may
  create; no update or delete.
- Settings: secret scanning and push protection on; private vulnerability
  reporting on; Dependabot alerts and security updates on; immutable
  releases on; Discussions on; wiki off; squash merge only with "PR title"
  as default message; auto-delete head branches; Actions "require approval
  for first-time contributors"; workflow permissions default read-only.
- Org: "Require contributors to sign off on web-based commits"; 2FA already
  required (C24).

## 10. Implications for viewsesh

1. Scaffold on npm 12.2 workspaces with Node 26 LTS; write `.npmrc` with
   `min-release-age=7`, `strict-allow-scripts=true`, `engine-strict=true`,
   `save-exact=true`, and `allowScripts` for Electron (and any native module
   7141-4 picks). (Erratum v1.2: Electron needs no `allowScripts` entry,
   having no install script since Electron 42; see the
   [Electron record](../engineering/tool-evaluations/electron.md),
   "Install method".) (Since 2026-12-09: `min-release-age=30`; see
   section 3, "Package manager and workspaces".)
2. Use Biome for lint and format. Ask 7141-4 to state the TypeScript major;
   if it is 6.0.x and ESLint-only rules are needed, revisit.
3. Make the first commit carry the whole leak guard (section 8): `.gitignore`,
   `.gitattributes`, `scripts/guard-corpus.ts` with tests (TDD: the guard is
   the first feature with failing tests), lefthook, the Claude Code hook, and
   the CI `guard` job. Treat the guard as product code with requirement IDs.
4. Build fixtures from generators with markers and a manifest; commit SQLite
   and protobuf fixtures as text sources only.
5. Pin every Action by SHA from section 4.2 (re-resolved at scaffold time);
   run zizmor from day one; never use `gitleaks-action`.
6. Use release-please with draft releases and forced tags, attest every
   asset, attach SBOM and SHA256SUMS, and enable immutable releases before
   the first tag.
7. Ship unsigned (D7141-012) with clear install instructions; keep signing
   steps secret-gated; apply to SignPath Foundation after v0.1.0 is public;
   settle the "No hacking tools" clause first (Q6).
8. Leave auto-update out of v0.1 (C14, offline principle); decide later (Q3).
9. Publish only the CLI to npm at first, via staged trusted publishing; the
   name `viewsesh` was unclaimed on 2026-12-08: claim it early (Q4).
10. Write RFC-0000 from section 7 and the governance files from section 6;
    add `PRIVACY.md` and `CITATION.cff`, which a legal-use tool benefits from.
11. Apply rulesets and settings from committed JSON with a script, so the
    repo configuration is itself reviewable and reproducible.
12. Coordinate with 7141-4 on: electron-builder vs Forge, TypeScript major,
    Playwright Electron on three OSes, visual baselines per OS, Electron
    fuses and ASAR integrity.

## 11. Open questions for the commander

| # | Question | Suggested answer |
|---|----------|------------------|
| Q1 | Who is the copyright holder in `LICENSE` and `CITATION.cff`? | `Copyright (c) 2026 nobul-tech and viewsesh contributors` (DCO sign-offs record each contributor), unless nobul-tech has a registered legal entity name you want instead |
| Q2 | Which contact receives Code of Conduct reports and security reports? | GitHub private vulnerability reporting for security; a project address (for example a `conduct@` alias on a domain you control) for conduct, so no personal address is published |
| Q3 | Should viewsesh ever check for updates over the network? | Not in v0.1. Later, an opt-in "check for updates" that only reads the GitHub Releases API, off by default, documented in `PRIVACY.md`; full auto-update only after macOS signing |
| Q4 | Which npm packages are published, and under which names? | Publish only the CLI as `viewsesh` (unclaimed today; publish a 0.0.0 placeholder by hand now to reserve it and enable trusted publishing); keep `core` unpublished until its API is stable |
| Q5 | Required PR approvals while you are the only maintainer? | 0 required approvals, with required checks, CODEOWNERS paths and an independent agent reviewer's PR comment (D7141-015) as the review evidence; raise to 1 when a second maintainer joins |
| Q6 | SignPath Foundation forbids software that circumvents "security measures of their execution environment". If an adapter decrypts or decodes a harness's protected store (mission 7141-3 is checking Antigravity), is that acceptable for your signing plan? | Keep any decryption out of the signed default build, or ask SignPath before applying; reading files the user owns and points viewsesh at is likely fine, but confirm with SignPath in the application |
| Q7 | D7141-015 says every script has `.sh` and `.ps1` twins. May repo scripts instead be single TypeScript files run by Node 26 (verified to run `.ts` directly), with twins only for `bootstrap`? | Yes: one implementation cannot drift between shells, and Node is already a hard requirement (Since 2026-12-08: answered by D7141-035.) |
| Q8 | Apply for the OpenSSF Best Practices badge at v0.1? | Yes; it is free and most criteria are met by this plan |
| Q9 | Enable GitHub Discussions for support? | Yes; keeps issues for actionable bugs |

## 12. Sources

Accessed 2026-12-08 with the chrome-devtools MCP unless marked.

- GitHub's plans:
  <https://docs.github.com/en/get-started/learning-about-github/githubs-plans>
- Actions runner pricing:
  <https://docs.github.com/en/billing/reference/actions-runner-pricing>
- About rulesets:
  <https://docs.github.com/en/repositories/configuring-branches-and-merges-in-your-repository/managing-rulesets/about-rulesets>
- Push protection:
  <https://docs.github.com/en/code-security/concepts/secret-security/push-protection>
- Secure use reference:
  <https://docs.github.com/en/actions/reference/security/secure-use>
- Workflow dependency lockfiles:
  <https://docs.github.com/en/actions/concepts/security/workflow-dependency-lockfiles>
- Locking action dependencies:
  <https://docs.github.com/en/actions/how-tos/secure-your-work/lock-workflow-dependencies>
- Dependabot supported ecosystems:
  <https://docs.github.com/en/code-security/reference/supply-chain-security/supported-ecosystems-and-repositories>
- Dependabot options reference:
  <https://docs.github.com/en/code-security/reference/supply-chain-security/dependabot-options-reference>
- Immutable releases:
  <https://docs.github.com/en/code-security/concepts/supply-chain-security/immutable-releases>
- Preventing changes to releases:
  <https://docs.github.com/en/code-security/how-tos/secure-your-supply-chain/establish-provenance-and-integrity/prevent-release-changes>
- Removing sensitive data:
  <https://docs.github.com/en/authentication/keeping-your-account-and-data-secure/removing-sensitive-data-from-a-repository>
- Apple Developer Program enrolment:
  <https://developer.apple.com/programs/enroll/>
- Apple notarization:
  <https://developer.apple.com/documentation/security/notarizing-macos-software-before-distribution>
- SignPath Foundation: <https://signpath.org/> and <https://signpath.org/terms>
- Azure Artifact Signing pricing:
  <https://azure.microsoft.com/en-us/pricing/details/artifact-signing/>
- Electron updates:
  <https://www.electronjs.org/docs/latest/tutorial/updates>
- Electron autoUpdater:
  <https://www.electronjs.org/docs/latest/api/auto-updater>
- Electron Forge overview:
  <https://www.electronjs.org/docs/latest/tutorial/forge-overview>
- electron-builder: <https://www.electron.build/>
- npm trusted publishing: <https://docs.npmjs.com/trusted-publishers>
- Contributor Covenant 3.0:
  <https://www.contributor-covenant.org/version/3/0/code_of_conduct/>
- Codecov pricing (read; not used): <https://about.codecov.io/pricing/>
- gitleaks-action README: <https://github.com/gitleaks/gitleaks-action>
- Via `gh api` (read-only): repository metadata, latest releases and tag
  SHAs for every repository in section 4; `actions/attest-build-provenance`
  and `actions/attest` READMEs; `googleapis/release-please`
  `docs/manifest-releaser.md`; `conventional-changelog/commitlint`
  `docs/reference/rules.md`; `ossf/scorecard` `docs/checks.md`;
  `gitleaks/gitleaks` README and v8.30.1 release assets; `pnpm/pnpm` v12.0.0
  release notes; `nodejs/Release` `schedule.json`; `orgs/nobul-tech`.
- Via `npm view` (read-only): versions, publish dates, licences, repository
  URLs, peer dependencies and dist-tags for every npm package in section 4;
  weekly downloads from `api.npmjs.org/downloads/point/last-week/<pkg>`.
- Local npm 11.16.0 documentation under the global npm install
  (`docs/content/using-npm/config.md`, `docs/content/commands/npm-*.md`);
  npm 12.2.3 config definitions via `gh api` (`npm/cli`, tag `v12.2.3`).
- Local verification: `node v26.3.1` executed a `.ts` file directly.

## Verification (7141-6-verify-5, v1.0)

Independent adversarial check, 2026-12-08, by mission 7141-6-verify-5. The
author's notes and AAR were not read. Probes: read-only `npm view` and
`gh api` scripts and a re-run of the `.ts` check, all in the verifier's
scratch directory (not committed); web pages read with the chrome-devtools
MCP (no WebFetch fallback). Nothing above this section was changed.

Result: 27 claims checked: 25 confirmed, 1 refuted, 1 unverifiable. Leaks
found: 0.

### Claims checked

| # | Claim (section) | Evidence | Verdict |
|---|-----------------|----------|---------|
| V1 | `typescript-eslint@8.75.0` peer `typescript ">=4.8.4 <6.1.0"`; `typescript` latest 7.0.2, released 2026-07-08 (C17, 4.1) | `npm view typescript-eslint@8.75.0 peerDependencies`; `npm view typescript dist-tags`, `time` | confirmed |
| V2 | npm 12.2.3 is latest, 2026-11-18, Artistic-2.0, engines `^22.22.2 \|\| ^24.15.0 \|\| >=26.0.0`; local npm 11.16.0 (C16, 4.1) | `npm view npm dist-tags`, `time`, `engines`; `npm --version` | confirmed |
| V3 | npm 12.2.3 `strict-allow-scripts` text "will fail the install instead of being blocked with a warning" (C16, finding 5) | `definitions.js?ref=v12.2.3` lines 2497-2504 via `gh api` | confirmed |
| V4 | pnpm 12 two-document lockfile not read by the dependency graph (C7) | supported-ecosystems page: "This is the default format for pnpm 12 projects that pin a pnpm version." | confirmed |
| V5 | Finding 5: with that lockfile "dependency-review silently stop[s]" | The page names only "Dependabot alerts and Dependabot security updates are not created ... and existing alerts for them may close"; dependency review is not mentioned | unverifiable (inference beyond source) |
| V6 | Workflow lockfile is Enterprise Cloud only (C5, finding 4) | lock-workflow-dependencies page, "Who can use this feature?": "GitHub Enterprise Cloud" | confirmed |
| V7 | Seven Action SHAs in 4.2 (checkout, setup-node, codeql-action, scorecard-action, zizmor-action, release-please-action, attest-build-provenance) | `gh api repos/<repo>/commits/<tag>`: all seven match; checkout v7.0.1 and zizmor-action v0.9.2 release `published_at` match the "Released" column | confirmed |
| V8 | gitleaks v8.30.1, 2026-03-21, MIT, org owner, 31.7k stars, asset `gitleaks_8.30.1_checksums.txt` (4.1, 4.2) | `gh api repos/gitleaks/gitleaks` and `releases/latest`, release assets | confirmed |
| V9 | gitleaks-action: licence key for organizations; not MIT since v2 (C18, finding 7) | README lines 75, 88, 116; repo licence `NOASSERTION` | confirmed |
| V10 | Node 26 LTS from 2026-10-28, end 2029-04-30; Node 24 end 2028-04-30 (C20) | `nodejs/Release` `schedule.json` | confirmed |
| V11 | Node v26.3.1 runs a `.ts` file directly (finding 13) | Re-run: a typed `.ts` file printed its output, exit 0 | confirmed |
| V12 | Org plan `free`, 2FA required, default permission `read`; `nobul-tech/viewsesh` and npm `viewsesh` do not exist (C24) | `gh api orgs/nobul-tech`; `gh api repos/nobul-tech/viewsesh` 404; `npm view viewsesh` E404 | confirmed |
| V13 | husky 9.1.7 released 2024-11-18, personal account, 35.4k stars (finding 11, 4.1) | `npm view husky time`; `gh api repos/typicode/husky` owner type `User` | confirmed |
| V14 | VitePress latest 1.6.4 (2025-08-05), next 2.0.0-alpha.21 (finding 11) | `npm view vitepress dist-tags`, `time` | confirmed |
| V15 | Apple Developer Program "99 USD per membership year" (C11) | developer.apple.com/programs/enroll/, verbatim | confirmed |
| V16 | Rulesets free on public repos; push rulesets Team plan, private/internal (C3) | about-rulesets page, both sentences verbatim | confirmed |
| V17 | macOS runner $0.062/min, Windows $0.010/min; $12 lasts about 190 macOS minutes (C2, 9.1) | runner-pricing page rows; 12 / 0.062 = 193.5. The $12 credit (plans page) not re-read | confirmed |
| V18 | Dependabot default cooldown 3 days (C8) | options reference: "If not specified, Dependabot applies a default cooldown of 3" | confirmed |
| V19 | release-please `"draft": true`, `"force-tag-creation": true`, `node-workspace` (C21) | `docs/manifest-releaser.md` lines 157, 200, 221, 527 | confirmed |
| V20 | Scorecard's 20 checks (C23) | `ossf/scorecard` `docs/checks.md` headings: same 20, same names | confirmed |
| V21 | commitlint has a `trailer-exists` rule (3) | `docs/reference/rules.md` line 400 | confirmed |
| V22 | Attestations on Free/Pro/Team only for public repos (C9) | `actions/attest-build-provenance` README line 29 | confirmed |
| V23 | Contributor Covenant 3.0 is latest, CC BY-SA 4.0 (C19) | contributor-covenant.org 3.0 page: "Latest Version"; "licensed under CC BY-SA 4.0" | confirmed |
| V24 | Renovate AGPL-3.0; scorecard-action 437 stars; SignPath action no licence, 15 stars; actionlint personal account (4.1, 4.2) | `gh api` repo metadata | confirmed |
| V25 | lefthook 2.3.2 (2026-12-07, MIT); Biome 2.6.10 (2026-12-03, MIT OR Apache-2.0); commitlint 21.3.0; markdownlint-cli2 0.24.2 under DavidAnson; Starlight 0.43.2; electron-builder 26.18.0; release-please 17.12.0 Apache-2.0 (4.1) | `npm view` | confirmed |
| V26 | Decisions D7141-002, D7141-003, D7141-004, D7141-009 to D7141-012, D7141-014, D7141-015 say what the header says | `docs/decisions.md` rows 14-27 | confirmed |
| V27 | Section 3, lint row: Electron security lint rules "must be replaced by tests (agentic doc section I already does this)" | `docs/engineering/agentic-development.md` section I, "Electron hardening": enforced by "lint rules, tests". Section I relies on lint rules too; it does not replace them with tests | refuted |

V27 matters: choosing Biome drops the ESLint Electron security plugins that
section I names as an enforcement mechanism. Either the plan adds the tests
that replace them, or section I is amended (7141-4 and the commander).

### Leak check

Scanned the whole file for email addresses, home-directory paths, UUIDs,
token prefixes (`ghp_`, `github_pat_`, `sk-`, `xox`, `AKIA`, private keys),
the commander's names and user name, and legal terms (client, matter,
case, court). No leak: the only home paths are the placeholders
`/Users/<name>/` and `C:\Users\<name>\` in section 8.2; "client" and
"matter" appear only in generic guard and runbook text; `nobul-tech` is the
public org the commander named. No redaction was needed. (Since 2026-12-09:
leak check 7141-27 made the runbook's notification step in section 8.7 neutral.)

### Gaps against the mission brief

1. Objective 3, hard block "known security advisories": not checked for any
   tool (section 4 says so). `gh api /advisories` per package would have
   answered it without a lockfile.
2. Objective 3, "every recommended tool": `git filter-repo` (8.7), the
   CodeQL CLI and `@commitlint/config-conventional` (in a combined row),
   and the OpenSSF Best Practices badge service have no evaluation row.
3. Assumption A2: the plan shows the 99 USD fee and that notarization needs
   a Developer ID certificate. It does not cite the page that ties Developer
   ID to the paid programme, and it leaves the free route's key risk open:
   whether unsigned (ad-hoc signed) arm64 builds launch on Apple silicon
   ("verify", section 3).
4. Code-signing costs: Azure Artifact Signing eligibility is "unknown (not
   read)" (C13); immutable-releases plan availability is "verify in
   settings" (C10).
5. Coverage, "Codecov free tier vs local": the Codecov pricing page is
   listed as read but its free-tier terms are not quoted, so the comparison
   is one-sided.

### Observations (newer repo files, outside the brief)

- The root `AGENTS.md`, written after this plan, puts repo scripts and
  agent hooks in `tools/` and names `rfcs/0000-rfc-process.md`. Section 5
  uses `scripts/` and `rfcs/0000-template.md`. Reconcile at scaffold time.
- Section 8.8 runs the G5 identity rule over `docs/research/`. Other
  research notes legitimately contain `/Users/<user>/...` store paths, so
  G5 needs an allowlist for them, or the step fails on day one.
