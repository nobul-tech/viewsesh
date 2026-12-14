# Tool evaluations

**Intent**: **Purpose**: Index the `/tool-eval` records of the tools,
packages and agent skills viewsesh depends on, so each dependency a pull
request adds can point to its record (REQ-SEC-166) and the commander can see
what awaits his Phase 2 approval. **Scope**: One row per record in this
directory: tool, pinned version, verdict, use, date and status. NOT the
evaluations themselves (each `<tool>.md`). NOT the evaluation criteria
(aitools `reference/tool-evaluation-criteria.md`). **Audience**: The
commander, contributors and agents adding a dependency.

v1.24 (2026-12-13), mission 65ce-12-4-1-tool-eval: section "Agent skills"
with the `claude-api` skill row (D65ce-024, adopted by reference); table
separator rows in the compact style markdownlint's MD060 asks for; doc
review 65ce-12-4-5-doc-review-readme: REQ-SEC-166 in place of REQ-SEC-151,
which it supersedes (D717a-013); the Intent names agent skills; "Agent
skills" says what "Pinned" holds for a skill. v1.23
(2026-12-12), independent doc review 39bc-5-docrev-toolevals: the
GitHub Actions row records `setup-node` giving way in pull request #47
(`23d9bdb`); the Node.js row scopes 24.22.3 to RFC-0008 v1.4 and cites
`23d9bdb`; the yaml row records its pull request #47 pin in `tools/repo-check`;
the Attestation Action row cites D7141-120; this paragraph refilled. v1.22
(2026-12-12), mission 717a-17-accept-rfcs: updates the Node.js row to record
that pull request #47 (`23d9bdb`) merged the SHA-256 and SQLite checks. v1.21
(2026-12-11), independent doc review 9e2d-6-docrev-tool-evals: the
`@types/node` row scopes the four type-checked projects to pull request #25
(five now exist) and matches the file's `<date> on <platform>` order; code
names and RFC section titles formatted consistently; this paragraph refilled.
v1.20 (2026-12-11), mission 40ff-18-progress-followups: the CodeQL Action row
records `codeql.yml` landing in pull request #51 (`2525ff3`) with the generator
findings triaged, and the `@types/node` row records 26.6.6 landing in pull
request #25 (`589619f`). v1.19 (2026-12-10), independent doc review
305f-7-docrev3-ci: the Node.js row says which checks CI left out, as `node.md`'s
Status does; the Python row names each CI platform with its architecture; the
CodeQL Action, Attestation Action, yaml, release-please, axe-core and
`@types/node` rows cite their decision rows (D7141-115, 119, 121, 122, 136,
144); the yaml and `@types/node` rows say they are approved; v1.17 and v1.18
refilled. v1.18, mission 305f-7-records-v2: the Node.js and Python rows count
the CI runs of 2026-12-09, Python's as Phase 2 evidence on Linux and Windows,
Node's in part. v1.17, mission 305f-12-types-node: the `@types/node` row, in
"Application stack" after TypeScript, which it serves; it awaits the commander
(RFI 305f-10). v1.16, independent doc review 305f-7-docrev-index: the CodeQL
Action row says `codeql.yml` is not yet written and RFI 305f-5 is the session
commander's decision, without repeating `tools: linked`; the Attestation Action
row says verification is what has not run on Windows; the release-please row's
status no longer repeats its integration date; the v1.15 entry names RFI 305f-5;
this paragraph refilled. v1.15, mission 305f-7-records-v2: the commander's
answers to RFIs 7141-98 to 101 (the CodeQL Action and Attestation Action rows
approved by explicit exception, the latter's Phase 2 passed; release-please
chosen; yaml tentatively approved) and the session commander's RFI 305f-5 (the
CodeQL Action row: upload to code scanning, its findings triaged first). v1.14,
independent doc review 305f-7-docrev-a154 of commit `a154a15`: the GitHub
Actions row records Phase 2 with 26.15.0 and 3.15.3 on all four runners (pull
request #9 and the runs after its merge); the GitHub CLI row records the pinned
step's first run in CI; this paragraph refilled. v1.13, mission 305f-5-axe-core:
the axe-core row, in "Application stack" after Vitest and Playwright, the test
tools it works with (approved, RFI 7141-96); the CodeQL Action and yaml rows in
"Leak guards and first CI" and the Attestation Action and release-please rows in
"Releases and exports", for the records that pull requests #14 and #15 merged,
their statuses naming the RFIs that await the commander; doc review
305f-5-docrev-index: this entry's wording, this paragraph refilled. v1.12,
mission 7141-64-pins-records: the GitHub Actions row records Phase 2 with
26.15.0 and 3.15.3 on Linux (pull request #9). v1.11, mission 6126-11-approvals:
the Node.js row's floor is 24.24.0, approved (D7141-112), its Phase 2 test not
run; the GitHub CLI row approved at 2.106.0 (D7141-113) and pinned in `ci.yml`
(pull request #9). v1.10: doc review 6126-9-docrev-index: the GitHub Actions row
says what setup-node v7.2.0 fixes; the GitHub CLI row names 2.103.3, the release
the age rule allows, as the one the seven advisories affect, and the OSes its
Phase 2 test has not run on; the Node.js and Python rows date their Phase 2
runs; this paragraph refilled. v1.9, mission 7141-64-pins-records: the GitHub
CLI row (6126-2-gh-actions); the GitHub Actions row's status after the afternoon
re-check and the first CI runs; the Node.js and Python rows after the re-pins to
26.15.0 and 3.15.3 (6126-1-node-python). v1.8: doc review 6868-2: the Python row
cites REQ-BLD-076, as its record does; records hold at least the listed content;
re-review 6868-8 of the Node.js, Python and GitHub Actions statuses (wording,
wrapping). v1.7: the Node.js and Python rows (mission 7141-49, D7141-080), added
by mission 7141-51, both approved (D7141-082), with the 24.22.3 floor; the three
GitHub Actions approved by explicit exception (D7141-093). v1.6: doc review
806b-4: statuses name what each Phase 2 run left out, with the mission that ran
it; approval is at the Phase 2 gate. v1.5: every record has a Platforms section
(REQ-BLD-081, mission 7141-46). v1.4: statuses after the record fixes (7141-42).
v1.3: Phase 2 results from mission 7141-40. v1.2: the ten app-stack tools
approved (D7141-069); Electron at 45.6.2 (D7141-070). v1.1: the app-stack rows
(7141-31); the leak-guard, release and export tools approved by the commander
(D7141-063). v1.0 (2026-12-09), mission 7141-29-leak-tools-eval.

Each record holds at least this content, in one of two section orders:
verdict, use in viewsesh, sourced facts, hard blocks and yellow flags,
install methods per platform and for GitHub-hosted CI, the recommended
method, the Phase 2 test command, a Platforms section naming the evidence
on macOS, Windows and Linux (RFC-0008 REQ-BLD-081) and the alternatives.
"Pinned" is the version a PR should add: the newest one that REQ-SEC-166's
30-day minimum allowed on the record's date, unless the record gives a
reason for another. A tool is approved only when the commander says so at
its Phase 2 gate (aitools tool-lifecycle rule); its status says whether its
Phase 2 test has run and how it went.

## Leak guards and first CI

| Tool | Pinned | Verdict | Use | Date | Status |
| --- | --- | --- | --- | --- | --- |
| [gitleaks](gitleaks.md) | 8.30.1 | recommend with disclosure | Secret scan in CI and the first-push leak check (D7141-010, REQ-SEC-154) | 2026-12-09 | approved (D7141-063); Phase 2 passed 2026-12-09 (session commander 7141) |
| [secretlint](secretlint.md) | 13.1.0, preset 13.1.0 | recommend with disclosure | Pre-commit secret scan (REQ-SEC-154) | 2026-12-09 | approved (D7141-063); Phase 2 passed 2026-12-09 (7141-40) |
| [lefthook](lefthook.md) | 2.2.1 | recommend with disclosure | Git hooks (REQ-HRN-017) | 2026-12-09 | approved (D7141-063); Phase 2 passed 2026-12-09 (7141-40) |
| [markdownlint-cli2](markdownlint-cli2.md) | 0.24.0 | recommend with disclosure | Markdown lint (REQ-HRN-013) | 2026-12-09 | approved (D7141-063); Phase 2 passed 2026-12-09 with the `re2js` 2.8.7 override (7141-40); record fixes applied (7141-42) |
| [zizmor](zizmor.md) | 1.32.0; action v0.8.1 | recommend | Workflow security lint (REQ-SEC-152) | 2026-12-09 | approved (D7141-063); Phase 2 passed 2026-12-09 with `--persona pedantic` (7141-40); record fixes applied (7141-42) |
| [actionlint](actionlint.md) | 1.7.12 | recommend with disclosure | Workflow syntax and type lint, beside zizmor | 2026-12-09 | approved (D7141-063); Phase 2 passed 2026-12-09 (7141-40) |
| [GitHub Actions](github-actions.md) | checkout v7.0.1, setup-node v7.1.0, setup-python v7.1.0 (SHA-pinned) | approve only by explicit exception (advisories in bundled npm packages) | CI checkout, Node and Python setup (REQ-SEC-151, 152; REQ-BLD-009, 010, 078) | 2026-12-09 | approved by explicit exception (D7141-093), re-pinned when fixed releases ship (no new release at the 18:25Z re-check; setup-node v7.2.0, which fixes only its five `undici` advisories, meets the age from 2027-01-01T02:48:31Z); `setup-node` gave way to a checksum-verified Node download in pull request #47 (`23d9bdb`); Phase 2 passed in CI on 2026-12-09 with Node 26.13.1 and Python 3.15.2 (6126-2), and with 26.15.0 and 3.15.3 on all four (pull request #9 and the runs after its merge; 305f-7-docrev-a154) |
| [GitHub CLI (`gh`)](gh.md) | 2.106.0 (security release; age met from 2026-12-25T22:48:46Z) | recommend: the SHA-256-pinned release archive, not the runner image's copy | The `gh api` call of `attest check-commit` in the `trailers` job (REQ-HRN-101) | 2026-12-09 | approved at 2.106.0 (D7141-113), named because D7141-070 covers only approved packages and 2.103.3, the newest release old enough, has the seven advisories 2.106.0 fixes; pinned in `ci.yml`'s `trailers` job since pull request #9; Phase 2 passed 2026-12-09 on macOS arm64 (6126-2), not run on Windows or Linux; the pinned step passed in CI on `ubuntu-24.04` on pull request #9's merge (305f-7-docrev-a154) |
| [Node.js](node.md) | 26.15.0 (security release, D7141-070; age met from 2027-01-08T08:56:45Z); floor 24.24.0 (security release, D7141-070, D7141-112; age met from 2027-01-08T08:56:39Z), in place of RFC-0008 v1.4's 24.22.3, known-vulnerable since 24.24.0 shipped | pin 26.15.0 (no advisory known) and 24.24.0 as the floor; 26.13.1 and 24.22.3 are hard blocks (December CVEs) | `.node-version`, every CI Node job, the floor job (REQ-BLD-008 to 013, 088; REQ-CLI-006) | 2026-12-09 | approved (D7141-082); 26.15.0 pinned under D7141-070 (7141-64); the 24 line approved for the floor at 24.24.0 (D7141-112); Phase 2 passed 2026-12-09 for 26.15.0 on macOS arm64 (6126-1, signature not verified); on Linux and Windows x64 in part, in CI (runs 48380175616, 48380175236): version and tests, without the SHA-256, SQLite, OpenSSL and capability checks (pull request #47, `23d9bdb`, added the first two); not run on arm64 Linux or Windows or for the floor |
| [Python](python.md) | 3.15.3 (security release, D7141-070; age met from 2027-01-07T15:34:24Z) | pin 3.15.3; its Windows builds' SQLite 3.53.4 stays under the explicit exception | Standard-library test oracles in CI (REQ-BLD-076 to 078; D7141-058) | 2026-12-09 | approved (D7141-082), with explicit exception for the advisories the record lists; 3.15.3 pinned under D7141-070 (7141-64); Phase 2 passed 2026-12-09 on macOS arm64 in Astral's build (6126-1), and in CI in GitHub's build on Linux x64, Windows x64 and macOS arm64 (runs 48380175616, 48380175236); not run on arm64 Linux or Windows |
| [CodeQL Action](codeql-action.md) | v4.39.3 (SHA-pinned), default bundle 2.27.4 (`tools: linked`) | approve only by explicit exception (advisories in bundled npm packages); proprietary CodeQL bundle, free for open-source code | `codeql.yml`: CodeQL for `javascript-typescript` and `actions` (RFC-0008 "CI workflows") | 2026-12-09 | approved by explicit exception (D7141-119, RFI 7141-98); Phase 2 passed 2026-12-09 on `ubuntu-24.04` with no upload to code scanning (run 48383477310, 305f-1-records-ci); not run on macOS or Windows, where viewsesh does not run it; `codeql.yml` landed in pull request #51 (`2525ff3`), uploading to code scanning with the three `fixtures/synthetic/generators` findings triaged (RFI 305f-5, the session commander's, review after) |
| [yaml](yaml.md) | 2.9.1 | recommend with disclosure | YAML parser for the `tools/repo-check` workflow and Dependabot checks (RFC-0008 "Test plan") | 2026-12-09 | approved (D7141-136), confirming the tentative approval of RFI 7141-100 (D7141-121), and pinned at 2.9.1 in `tools/repo-check` in pull request #47 (`23d9bdb`); Phase 2 passed 2026-12-09 on macOS arm64 under Node 26.3.1 (305f-2-records-yaml), not run under Node 24, on Windows or Linux |

## Releases and exports

| Tool | Pinned | Verdict | Use | Date | Status |
| --- | --- | --- | --- | --- | --- |
| [npm sbom](npm-sbom.md) | npm 12.2.2 | recommend with disclosure | Release SBOM (REQ-SEC-153) | 2026-12-09 | approved (D7141-063); Phase 2 passed 2026-12-09 with npm 11.16.0 (7141-40); 12.2.2 untested |
| [pdfjs-dist](pdfjs-dist.md) | 6.5.438 | recommend with disclosure | PDF text extraction for `verify`, v0.2 (RFC-0006: REQ-EXP-108, REQ-SEC-200) | 2026-12-09 | approved (D7141-063); Phase 2 passed with `@napi-rs/canvas` 1.2.1 (7141-40); 1.1.0 untested |
| [Attestation Action](attest-action.md) | `actions/attest` v4.2.2 (SHA-pinned) | approve only by explicit exception (advisories in bundled npm packages) | `release.yml`: SLSA provenance and SBOM attestations (REQ-SEC-153) | 2026-12-09 | approved by explicit exception (D7141-119, RFI 7141-98); Phase 2 passed 2026-12-09 on `ubuntu-24.04` (D7141-120, RFI 7141-99: run 48400269212, transparency-log entry 4316975267), verified again on macOS arm64 with `gh` 2.106.0 (305f-7-records-v2); verification not run on Windows |
| [release-please](release-please.md) | CLI 17.11.2 (integration on or after 2026-12-17T21:28:38Z); Action not recommended | recommend with disclosure (CLI); Action a hard block (bundled advisories) | Release PR, CHANGELOG and draft releases with forced tags (RFC-0008 "Versions and changelog"; REQ-BLD-059, 060) | 2026-12-09 | the chosen release tool (D7141-122, RFI 7141-101): the CLI, run by the contract script `ci:release` with the GitHub App token the maintainer creates; Phase 2 held for that token; install and audits ran on macOS arm64 (305f-2-records-yaml) |

## Application stack

Records by mission 7141-31-stack-eval; axe-core's by 305f-5-axe-core;
`@types/node`'s by 305f-12-types-node.

| Tool | Pinned | Verdict | Use | Date | Status |
| --- | --- | --- | --- | --- | --- |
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
| [axe-core](axe-core.md) | 4.14.0 (4.14.1 from 2026-12-16T11:56:28Z) | recommend with disclosure (MPL-2.0; bundled code npm audit cannot see) | Test-only: the automated accessibility check, `axe.source` injected into each view (RFC-0011 REQ-UI-236) | 2026-12-09 | approved (D7141-115, RFI 7141-96); Phase 2 passed 2026-12-09 on macOS arm64 with Electron 45.6.2, injected by `executeJavaScript` and by Playwright 1.65.0's `page.evaluate` (305f-5-axe-core); not run on Windows or Linux |
| [Biome](biome.md) | 2.6.6 (2.6.7 from 2026-12-11T21:44Z) | recommend with disclosure | Lint and format for TypeScript, JSON and CSS | 2026-12-09 | approved (D7141-069); Phase 2 passed 2026-12-09 once v1.1 enabled `noDangerouslySetInnerHtml` explicitly (7141-40, rerun by 7141-42); record fixes applied (7141-42) |

## Agent skills

Skills that agents load from outside the repository. None is a package
dependency; "Pinned" names the copy each harness loads.

| Tool | Pinned | Verdict | Use | Date | Status |
| --- | --- | --- | --- | --- | --- |
| [`claude-api` skill](claude-api-skill.md) | Claude Code bundled copy; public copy `anthropics/skills` at `c82f95b` (Apache-2.0) for Cursor and Antigravity | adopt by reference; vendor no copy (repository gates fail and a project copy would replace Claude Code's bundled skill) | Reference for agents writing Anthropic API code, starting with the API review job (D65ce-024, RFC-0016) | 2026-12-13 | adopted by reference under D65ce-024 (65ce-12-4-1); loaded in Claude Code 2.1.345 on macOS arm64; not run in Cursor or Antigravity, or on Windows or Linux; vendoring awaits the commander |
