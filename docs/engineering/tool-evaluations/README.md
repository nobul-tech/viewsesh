# Tool evaluations

**Intent**: **Purpose**: Index the `/tool-eval` records of the tools and
packages viewsesh depends on, so a pull request that adds a dependency can name
its record (REQ-SEC-151) and the commander can see what awaits his Phase 2
approval. **Scope**: One row per record in this directory: tool, pinned version,
verdict, use, date and status. NOT the evaluations themselves (each
`<tool>.md`). NOT the evaluation criteria (aitools
`reference/tool-evaluation-criteria.md`). **Audience**: The commander,
contributors and agents adding a dependency.

v1.8 (2026-12-09): doc review 6868-2: the Python row cites REQ-BLD-076,
as its record does; records hold at least the listed content; re-review
6868-8 of the Node.js, Python and GitHub Actions statuses (wording,
wrapping). v1.7: the Node.js and Python rows (mission 7141-49,
D7141-080), added by mission 7141-51, both approved (D7141-082), with the
24.22.3 floor; the three GitHub Actions approved by explicit exception
(D7141-093). v1.6: doc review 806b-4: statuses name what each Phase 2 run
left out, with the mission that ran it; approval is at the Phase 2 gate.
v1.5: every record has a Platforms section (REQ-BLD-081, mission 7141-46).
v1.4: statuses after the record fixes (7141-42). v1.3: Phase 2 results
from mission 7141-40. v1.2: the ten app-stack tools approved (D7141-069);
Electron at 45.6.2 (D7141-070). v1.1: the app-stack rows (7141-31); the
leak-guard, release and export tools approved by the commander (D7141-063).
v1.0 (2026-12-09), mission 7141-29-leak-tools-eval.

Each record holds at least this content, in one of two section orders:
verdict, use in viewsesh, sourced facts, hard blocks and yellow flags,
install methods per platform and for GitHub-hosted CI, the recommended
method, the Phase 2 test command, a Platforms section naming the evidence
on macOS, Windows and Linux (RFC-0008 REQ-BLD-081) and the alternatives.
"Pinned" is the version a PR should add: the newest one that REQ-SEC-151's
30-day minimum allowed on the record's date, unless the record gives a
reason for another. A tool is approved only when the commander says so at
its Phase 2 gate (aitools tool-lifecycle rule); its status says whether its
Phase 2 test has run and how it went.

## Leak guards and first CI

| Tool | Pinned | Verdict | Use | Date | Status |
|------|--------|---------|-----|------|--------|
| [gitleaks](gitleaks.md) | 8.30.1 | recommend with disclosure | Secret scan in CI and the first-push leak check (D7141-010, REQ-SEC-154) | 2026-12-09 | approved (D7141-063); Phase 2 passed 2026-12-09 (session commander 7141) |
| [secretlint](secretlint.md) | 13.1.0, preset 13.1.0 | recommend with disclosure | Pre-commit secret scan (REQ-SEC-154) | 2026-12-09 | approved (D7141-063); Phase 2 passed 2026-12-09 (7141-40) |
| [lefthook](lefthook.md) | 2.2.1 | recommend with disclosure | Git hooks (REQ-HRN-017) | 2026-12-09 | approved (D7141-063); Phase 2 passed 2026-12-09 (7141-40) |
| [markdownlint-cli2](markdownlint-cli2.md) | 0.24.0 | recommend with disclosure | Markdown lint (REQ-HRN-013) | 2026-12-09 | approved (D7141-063); Phase 2 passed 2026-12-09 with the `re2js` 2.8.7 override (7141-40); record fixes applied (7141-42) |
| [zizmor](zizmor.md) | 1.32.0; action v0.8.1 | recommend | Workflow security lint (REQ-SEC-152) | 2026-12-09 | approved (D7141-063); Phase 2 passed 2026-12-09 with `--persona pedantic` (7141-40); record fixes applied (7141-42) |
| [actionlint](actionlint.md) | 1.7.12 | recommend with disclosure | Workflow syntax and type lint, beside zizmor | 2026-12-09 | approved (D7141-063); Phase 2 passed 2026-12-09 (7141-40) |
| [GitHub Actions](github-actions.md) | checkout v7.0.1, setup-node v7.1.0, setup-python v7.1.0 (SHA-pinned) | approve only by explicit exception (advisories in bundled npm packages) | CI checkout, Node and Python setup (REQ-SEC-151, 152; REQ-BLD-009, 010, 078) | 2026-12-09 | approved by explicit exception (D7141-093), re-pinned when fixed releases ship; `setup-node` gives way to a checksum-verified Node download with the scaffolding; Phase 2 is the first CI run |
| [Node.js](node.md) | 26.13.1 (security release; age met from 2026-12-11T16:44:25Z); floor 24.22.3 (age met from 2026-12-11T16:44:08Z) | approve 26 only by explicit exception (bundled OpenSSL 3.5.9 advisories); replace the 24.15.0 floor (hard block) | `.node-version`, every CI Node job, the floor job (REQ-BLD-008 to 013, 088; REQ-CLI-006) | 2026-12-09 | approved (D7141-082), with explicit exception for the advisories the record lists; the floor moves from 24.15.0 to 24.22.3 (RFI 7141-49-2, RFC-0008 v1.4); Phase 2 not run |
| [Python](python.md) | 3.15.2 | approve only by explicit exception; re-pin to 3.15.3 | Standard-library test oracles in CI (REQ-BLD-076 to 078; D7141-058) | 2026-12-09 | approved (D7141-082), with explicit exception for the advisories the record lists; Phase 2 not run |

## Releases and exports

| Tool | Pinned | Verdict | Use | Date | Status |
|------|--------|---------|-----|------|--------|
| [npm sbom](npm-sbom.md) | npm 12.2.2 | recommend with disclosure | Release SBOM (REQ-SEC-153) | 2026-12-09 | approved (D7141-063); Phase 2 passed 2026-12-09 with npm 11.16.0 (7141-40); 12.2.2 untested |
| [pdfjs-dist](pdfjs-dist.md) | 6.5.438 | recommend with disclosure | PDF text extraction for `verify`, v0.2 (RFC-0006: REQ-EXP-108, REQ-SEC-200) | 2026-12-09 | approved (D7141-063); Phase 2 passed with @napi-rs/canvas 1.2.1 (7141-40); 1.1.0 untested |

## Application stack

Records by mission 7141-31-stack-eval.

| Tool | Pinned | Verdict | Use | Date | Status |
|------|--------|---------|-----|------|--------|
| [Electron](electron.md) | 45.6.2 (security-release exception, D7141-070) | recommend | Desktop shell; `node:sqlite` (RFC-0001, REQ-STO-005) | 2026-12-09 | approved (D7141-069); Phase 2 passed 2026-12-09 (7141-40) |
| [@electron/fuses](electron-fuses.md) | 2.1.3 | recommend with disclosure | Release fuses and the packaging test (REQ-SEC-014) | 2026-12-09 | approved (D7141-069); Phase 2 passed 2026-12-09 (7141-40) |
| [@electron/asar](electron-asar.md) | none direct (4.3.1 eligible) | not recommended as a direct dependency | Comes in through the packager | 2026-12-09 | not named in D7141-069; comes in through Electron Forge |
| [Electron Forge](electron-forge.md) | 8.0.1 (cli, plugin-vite, plugin-fuses, maker-zip) | recommend, if Phase 2 passes with the `tar` 8.0.2 override | Packaging and Vite wiring (RFC-0001) | 2026-12-09 | approved (D7141-069); test A missed three expectations (7141-40); fixed in record v1.1 (7141-42), not yet re-run; test B not run |
| [electron-builder](electron-builder.md) | 26.18.1 | not recommended for v0.1 (the evaluated alternative) | Packaging alternative | 2026-12-09 | not adopted (D7141-069) |
| [TypeScript](typescript.md) | 7.0.2 | recommend with disclosure | Type checking, `strict` | 2026-12-09 | approved (D7141-069); Phase 2 passed with 7.0.2 alone (7141-40); record fixes applied (7141-42) |
| [React](react.md) | 19.3.1 (`@types/react`, `@types/react-dom` 19.3.0) | recommend | Renderer UI | 2026-12-09 | approved (D7141-069); Phase 2 passed 2026-12-09 (7141-40) |
| [TanStack Virtual](tanstack-react-virtual.md) | 3.14.26 | recommend with disclosure (the 100k-row spike is the gate) | Virtualized session list (REQ-UI-009, 034, 050) | 2026-12-09 | approved (D7141-069); Phase 2 passed 2026-12-09 (7141-40); the 100k-row spike still gates it |
| [Vite](vite.md) | 8.3.7, `@vitejs/plugin-react` 6.3.0 | recommend with disclosure | Bundler | 2026-12-09 | approved (D7141-069); Phase 2 passed 2026-12-09 (7141-40); whether `fsevents`' install script ran is unknown |
| [Vitest](vitest.md) | 5.1.0, `@vitest/coverage-v8` 5.1.0 | recommend | Unit, integration and conformance tests, coverage | 2026-12-09 | approved (D7141-069); Phase 2 passed 2026-12-09 (7141-40) |
| [Playwright](playwright.md) | 1.65.0 | recommend with disclosure (Electron API is experimental) | E2E, screenshots, HTML-export tests | 2026-12-09 | approved (D7141-069); export project passed, Electron project failed as v1.0 wrote it (7141-40); fixed in record v1.1 (7141-42), not yet re-run |
| [Biome](biome.md) | 2.6.6 (2.6.7 from 2026-12-11T21:44Z) | recommend with disclosure | Lint and format for TypeScript, JSON and CSS | 2026-12-09 | approved (D7141-069); Phase 2 passed 2026-12-09 once v1.1 enabled `noDangerouslySetInnerHtml` explicitly (7141-40, rerun by 7141-42); record fixes applied (7141-42) |
