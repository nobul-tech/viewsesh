# Tool evaluations

This index covers the `/tool-eval` records of the tools and packages used
to build viewsesh and the harnesses used to develop it. A pull
request that adds a dependency can name its record (REQ-SEC-199), and the
commander can see what awaits his Phase 2 approval. Contributors and agents
can follow each link for the evidence behind the verdict and status.
The records apply the criteria in aitools `reference/tool-evaluation-criteria.md`.

v1.26 (2026-12-31, M469f-003-tool-eval-records) adds the CI runner
infrastructure section for #474, with desk evaluations of Tart, Anka, UTM,
VMware Fusion and Tartelet, and moves v1.23 into version history.

v1.25 (2026-12-21, Mf65f-004-histories-and-plans) moves v1.22 and earlier
into [version history](README-history.md) under D8326-007.

v1.24 (2026-12-15), mission 2882-7-tool-eval, adds the Codex development
harness, updates the dependency gate reference and aligns table separators
with the Markdown lint rule.

See [version history](README-history.md) for v1.23 through v1.0.

Each record holds at least this content, in one of two section orders:
verdict, use in viewsesh, sourced facts, hard blocks and yellow flags,
install methods per platform and for GitHub-hosted CI, the recommended
method, the Phase 2 test command, a Platforms section naming the evidence
on macOS, Windows and Linux (RFC-0008 REQ-BLD-081) and the alternatives.
For a dependency, "Pinned" gives the newest version that REQ-SEC-199's
30-day minimum allowed on the record's date, unless the record gives a
reason for another. A tool is approved only when the commander says so at
its Phase 2 gate (aitools tool-lifecycle rule); its status says whether its
Phase 2 test has run and how it went.

## Development harnesses

| Tool | Pinned | Verdict | Use | Date | Status |
| ---- | ------ | ------- | --- | ---- | ------ |
| [Codex](codex.md) | none | recommend with disclosure | Desktop and CLI for development from v0.0 (D2882-001) | 2026-12-15 | Phase 2 partial on macOS arm64 with the bundled CLI 0.178.0-alpha.5. Windows, Linux and standalone CLI 0.177.4 untested. Engineering RFC pending under [#216](https://github.com/nobul-tech/viewsesh/issues/216). |

## Leak guards and first CI

| Tool | Pinned | Verdict | Use | Date | Status |
| ---- | ------ | ------- | --- | ---- | ------ |
| [gitleaks](gitleaks.md) | 8.30.1 | recommend with disclosure | Secret scan in CI and the first-push leak check (D7141-010, REQ-SEC-154) | 2026-12-09 | approved (D7141-063); Phase 2 passed 2026-12-09 (session commander 7141) |
| [secretlint](secretlint.md) | 13.1.0, preset 13.1.0 | recommend with disclosure | Pre-commit secret scan (REQ-SEC-154) | 2026-12-09 | approved (D7141-063); Phase 2 passed 2026-12-09 (7141-40) |
| [lefthook](lefthook.md) | 2.2.1 | recommend with disclosure | Git hooks (REQ-HRN-017) | 2026-12-09 | approved (D7141-063); Phase 2 passed 2026-12-09 (7141-40) |
| [markdownlint-cli2](markdownlint-cli2.md) | 0.24.0 | recommend with disclosure | Markdown lint (REQ-HRN-013) | 2026-12-09 | approved (D7141-063); Phase 2 passed 2026-12-09 with the `re2js` 2.8.7 override (7141-40); record fixes applied (7141-42) |
| [zizmor](zizmor.md) | 1.32.0; action v0.8.1 | recommend | Workflow security lint (REQ-SEC-152) | 2026-12-09 | approved (D7141-063); Phase 2 passed 2026-12-09 with `--persona pedantic` (7141-40); record fixes applied (7141-42) |
| [actionlint](actionlint.md) | 1.7.12 | recommend with disclosure | Workflow syntax and type lint, beside zizmor | 2026-12-09 | approved (D7141-063); Phase 2 passed 2026-12-09 (7141-40) |
| [GitHub Actions](github-actions.md) | checkout v7.0.1, setup-node v7.1.0, setup-python v7.1.0 (SHA-pinned) | approve only by explicit exception (advisories in bundled npm packages) | CI checkout, Node and Python setup (REQ-SEC-199, 152; REQ-BLD-009, 010, 078) | 2026-12-09 | approved by explicit exception (D7141-093), re-pinned when fixed releases ship (no new release at the 18:25Z re-check; setup-node v7.2.0, which fixes only its five `undici` advisories, meets the age from 2027-01-01T02:48:31Z); `setup-node` gave way to a checksum-verified Node download in pull request #47 (`23d9bdb`); Phase 2 passed in CI on 2026-12-09 with Node 26.13.1 and Python 3.15.2 (6126-2), and with 26.15.0 and 3.15.3 on all four (pull request #9 and the runs after its merge; 305f-7-docrev-a154) |
| [GitHub CLI (`gh`)](gh.md) | 2.106.0 (security release; age met from 2026-12-25T22:48:46Z) | recommend: the SHA-256-pinned release archive, not the runner image's copy | The `gh api` call of `attest check-commit` in the `trailers` job (REQ-HRN-102) | 2026-12-09 | approved at 2.106.0 (D7141-113), named because D7141-070 covers only approved packages and 2.103.3, the newest release old enough, has the seven advisories 2.106.0 fixes; pinned in `ci.yml`'s `trailers` job since pull request #9; Phase 2 passed 2026-12-09 on macOS arm64 (6126-2), not run on Windows or Linux; the pinned step passed in CI on `ubuntu-24.04` on pull request #9's merge (305f-7-docrev-a154) |
| [Node.js](node.md) | 26.15.0 (security release, D7141-070; age met from 2027-01-08T08:56:45Z); floor 24.24.0 (security release, D7141-070, D7141-112; age met from 2027-01-08T08:56:39Z), in place of RFC-0008 v1.4's 24.22.3, known-vulnerable since 24.24.0 shipped | pin 26.15.0 (no advisory known) and 24.24.0 as the floor; 26.13.1 and 24.22.3 are hard blocks (December CVEs) | `.node-version`, every CI Node job, the floor job (REQ-BLD-008 to 013, 131; REQ-CLI-006) | 2026-12-09 | approved (D7141-082); 26.15.0 pinned under D7141-070 (7141-64); the 24 line approved for the floor at 24.24.0 (D7141-112); Phase 2 passed 2026-12-09 for 26.15.0 on macOS arm64 (6126-1, signature not verified); on Linux and Windows x64 in part, in CI (runs 48380175616, 48380175236): version and tests, without the SHA-256, SQLite, OpenSSL and capability checks (pull request #47, `23d9bdb`, added the first two); not run on arm64 Linux or Windows or for the floor |
| [Python](python.md) | 3.15.3 (security release, D7141-070; age met from 2027-01-07T15:34:24Z) | pin 3.15.3; its Windows builds' SQLite 3.53.4 stays under the explicit exception | Standard-library test oracles in CI (REQ-BLD-076 to 078; D7141-058) | 2026-12-09 | approved (D7141-082), with explicit exception for the advisories the record lists; 3.15.3 pinned under D7141-070 (7141-64); Phase 2 passed 2026-12-09 on macOS arm64 in Astral's build (6126-1), and in CI in GitHub's build on Linux x64, Windows x64 and macOS arm64 (runs 48380175616, 48380175236); not run on arm64 Linux or Windows |
| [CodeQL Action](codeql-action.md) | v4.39.3 (SHA-pinned), default bundle 2.27.4 (`tools: linked`) | approve only by explicit exception (advisories in bundled npm packages); proprietary CodeQL bundle, free for open-source code | `codeql.yml`: CodeQL for `javascript-typescript` and `actions` (RFC-0008 "CI workflows") | 2026-12-09 | approved by explicit exception (D7141-119); Phase 2 passed 2026-12-09 on `ubuntu-24.04` with no upload to code scanning (run 48383477310, 305f-1-records-ci); not run on macOS or Windows, where viewsesh does not run it; `codeql.yml` landed in pull request #51 (`2525ff3`), uploading to code scanning with the three `fixtures/synthetic/generators` findings triaged (Df9cf-005, the session commander's, review after) |
| [yaml](yaml.md) | 2.9.1 | recommend with disclosure | YAML parser for the `tools/repo-check` workflow and Dependabot checks (RFC-0008 "Test plan") | 2026-12-09 | approved (D7141-136), which supersedes D7141-121's tentative approval, and pinned at 2.9.1 in `tools/repo-check` in pull request #47 (`23d9bdb`); Phase 2 passed 2026-12-09 on macOS arm64 under Node 26.3.1 (305f-2-records-yaml), not run under Node 24, on Windows or Linux |

## Releases and exports

| Tool | Pinned | Verdict | Use | Date | Status |
| ---- | ------ | ------- | --- | ---- | ------ |
| [npm sbom](npm-sbom.md) | npm 12.2.2 | recommend with disclosure | Release SBOM (REQ-SEC-153) | 2026-12-09 | approved (D7141-063); Phase 2 passed 2026-12-09 with npm 11.16.0 (7141-40); 12.2.2 untested |
| [pdfjs-dist](pdfjs-dist.md) | 6.5.438 | recommend with disclosure | PDF text extraction for `verify`, v0.2 (RFC-0006: REQ-EXP-108, REQ-SEC-200) | 2026-12-09 | approved (D7141-063); Phase 2 passed with `@napi-rs/canvas` 1.2.1 (7141-40); 1.1.0 untested |
| [Attestation Action](attest-action.md) | `actions/attest` v4.2.2 (SHA-pinned) | approve only by explicit exception (advisories in bundled npm packages) | `release.yml`: SLSA provenance and SBOM attestations (REQ-SEC-153) | 2026-12-09 | approved by explicit exception (D7141-119); Phase 2 passed 2026-12-09 on `ubuntu-24.04` (D7141-120: run 48400269212, transparency-log entry 4316975267), verified again on macOS arm64 with `gh` 2.106.0 (305f-7-records-v2); verification not run on Windows |
| [release-please](release-please.md) | CLI 17.11.2 (integration on or after 2026-12-17T21:28:38Z); Action not recommended | recommend with disclosure (CLI); Action a hard block (bundled advisories) | Release PR, CHANGELOG and draft releases with forced tags (RFC-0008 "Versions and changelog"; REQ-BLD-059, 060) | 2026-12-09 | the chosen release tool (D7141-122): the CLI, run by the contract script `ci:release` with the GitHub App token the maintainer creates; Phase 2 held for that token; install and audits ran on macOS arm64 (305f-2-records-yaml) |

## Application stack

Records by mission 7141-31-stack-eval; axe-core's by 305f-5-axe-core;
`@types/node`'s by 305f-12-types-node.

| Tool | Pinned | Verdict | Use | Date | Status |
| ---- | ------ | ------- | --- | ---- | ------ |
| [Electron](electron.md) | 45.6.2 (security-release exception, D7141-070) | recommend | Desktop shell; `node:sqlite` (RFC-0001, REQ-STO-005) | 2026-12-09 | approved (D7141-069); Phase 2 passed 2026-12-09 (7141-40) |
| [@electron/fuses](electron-fuses.md) | 2.1.3 | recommend with disclosure | Release fuses and the packaging test (REQ-SEC-014) | 2026-12-09 | approved (D7141-069); Phase 2 passed 2026-12-09 (7141-40) |
| [@electron/asar](electron-asar.md) | none direct (4.3.1 eligible) | not recommended as a direct dependency | Comes in through the packager | 2026-12-09 | not named in D7141-069; comes in through Electron Forge |
| [Electron Forge](electron-forge.md) | 8.0.1 (cli, plugin-vite, plugin-fuses, maker-zip) | recommend, if Phase 2 passes with the `tar` 8.0.2 override | Packaging and Vite wiring (RFC-0001) | 2026-12-09 | approved (D7141-069); test A missed three expectations (7141-40); fixed in record v1.1 (7141-42), not yet re-run; test B not run |
| [electron-builder](electron-builder.md) | 26.18.1 | not recommended for v0.1 (the evaluated alternative) | Packaging alternative | 2026-12-09 | not adopted (D7141-069) |
| [TypeScript](typescript.md) | 7.0.2 | recommend with disclosure | Type checking, `strict` | 2026-12-09 | approved (D7141-069); Phase 2 passed with 7.0.2 alone (7141-40); record fixes applied (7141-42) |
| [@types/node](types-node.md) | 26.6.6 (26.6.7 from 2026-12-24T19:34:51Z) | recommend with disclosure | Node's types for `npm run typecheck` (REQ-BLD-017) | 2026-12-09 | approved as an exact root dev dependency (D7141-144) and pinned at 26.6.6 in pull request #25 (`589619f`, wiring `npm run typecheck` into `npm run check`); Phase 2 passed 2026-12-09 on macOS arm64 with TypeScript 7.0.2 (0 errors across the three projects of `feature/305f-typescript`, 305f-12-types-node), and `npm run typecheck` passed 2026-12-11 on macOS arm64 across pull request #25's four projects (0 errors, 40ff-9-pr25); not run on Windows or Linux |
| [React](react.md) | 19.3.1 (`@types/react`, `@types/react-dom` 19.3.0) | recommend | Renderer UI | 2026-12-09 | approved (D7141-069); Phase 2 passed 2026-12-09 (7141-40) |
| [TanStack Virtual](tanstack-react-virtual.md) | 3.14.26 | recommend with disclosure (the 100k-row spike is the gate) | Virtualized session list (REQ-UI-009, 034, 050) | 2026-12-09 | approved (D7141-069); Phase 2 passed 2026-12-09 (7141-40); the 100k-row spike still gates it |
| [Vite](vite.md) | 8.3.7, `@vitejs/plugin-react` 6.3.0 | recommend with disclosure | Bundler | 2026-12-09 | approved (D7141-069); Phase 2 passed 2026-12-09 (7141-40); whether `fsevents`' install script ran is unknown |
| [Vitest](vitest.md) | 5.1.0, `@vitest/coverage-v8` 5.1.0 | recommend | Unit, integration and conformance tests, coverage | 2026-12-09 | approved (D7141-069); Phase 2 passed 2026-12-09 (7141-40) |
| [Playwright](playwright.md) | 1.65.0 | recommend with disclosure (Electron API is experimental) | E2E, screenshots, HTML-export tests | 2026-12-09 | approved (D7141-069); export project passed, Electron project failed as v1.0 wrote it (7141-40); fixed in record v1.1 (7141-42), not yet re-run |
| [axe-core](axe-core.md) | 4.14.0 (4.14.1 from 2026-12-16T11:56:28Z) | recommend with disclosure (MPL-2.0; bundled code npm audit cannot see) | Test-only: the automated accessibility check, `axe.source` injected into each view (RFC-0011 REQ-UI-236) | 2026-12-09 | approved (D7141-115); Phase 2 passed 2026-12-09 on macOS arm64 with Electron 45.6.2, injected by `executeJavaScript` and by Playwright 1.65.0's `page.evaluate` (305f-5-axe-core); not run on Windows or Linux |
| [Biome](biome.md) | 2.6.6 (2.6.7 from 2026-12-11T21:44Z) | recommend with disclosure | Lint and format for TypeScript, JSON and CSS | 2026-12-09 | approved (D7141-069); Phase 2 passed 2026-12-09 once v1.1 enabled `noDangerouslySetInnerHtml` explicitly (7141-40, rerun by 7141-42); record fixes applied (7141-42) |

## CI runner infrastructure

Records for [#474](https://github.com/nobul-tech/viewsesh/issues/474):
the hypervisor and orchestrator for throwaway macOS GitHub Actions runners
that live in one virtual machine per job on the maintainer's Apple-silicon
Mac. The evaluation recommends Tart, and the commander chose it
(D2f16-005). It runs macOS 27 guests on Apple's Virtualization.framework,
scripts the whole lifecycle from its command line (clone, headless boot,
run, stop, delete), pins images by OCI digest and releases monthly; its
source-available licence (FSL-1.1-ALv2) is accepted for internal CI
(D2f16-006). VMware Fusion runs no macOS guest on Apple silicon, so it is
excluded; Anka is the paid fallback if Tart hits a roadblock.
The Tart record also covers [Apple's limits](tart.md#apples-limits),
including the licence's two extra macOS guests per Mac, and the
alternatives without a record of their own: Orchard, Parallels Desktop,
Lume, VirtualBuddy and GitHub-hosted larger runners.

| Tool | Pinned | Verdict | Use | Date | Status |
| ---- | ------ | ------- | --- | ---- | ------ |
| [Tart](tart.md) | none (2.42.0 eligible; 2.43.0 from 2027-01-09T00:09:00Z) | recommend with disclosure (FSL-1.1-ALv2 licence, OpenAI ownership change, default image credentials, no security policy, logged-in user needed) | Hypervisor for one-job macOS runner VMs (#474) | 2026-12-31 | chosen by the commander (D2f16-005); desk evaluation; awaiting Phase 2 (not run; nothing installed) |
| [Anka](anka.md) | none | recommend with disclosure, as the paid fallback (macOS 27 host unlisted) | Hypervisor if Tart hits a roadblock (#474, D2f16-005) | 2026-12-31 | desk evaluation; awaiting Phase 2, which runs only if Tart hits a roadblock; nothing installed |
| [UTM](utm.md) | none | not recommended (command line wraps AppleScript; no image pinning) | Considered as hypervisor (#474) | 2026-12-31 | desk evaluation; awaiting Phase 2 verdict, with no test proposed; nothing installed |
| [VMware Fusion](vmware-fusion.md) | none | not recommended: excluded (no macOS guest on Apple silicon) | Named in #474; considered as hypervisor | 2026-12-31 | desk evaluation; awaiting Phase 2 verdict, with no test proposed; nothing installed |
| [Tartelet](tartelet.md) | none | not recommended as a dependency; reference design | Considered as orchestrator (#474) | 2026-12-31 | desk evaluation; awaiting Phase 2 verdict, with no test proposed; nothing installed |
