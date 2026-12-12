# Tool evaluation: axe-core

**Intent**: **Purpose**: Record the `/tool-eval` evaluation of axe-core
for viewsesh and its Phase 2 test, so the pull request that adds the first
test using it can cite this record (REQ-SEC-151). **Scope**: the npm
package `axe-core`, a test-only dependency injected into the app's views by
RFC-0011's automated accessibility check, and the third-party code its
build bundles. NOT `@axe-core/playwright` (not used; section "Fit with
viewsesh"). NOT Playwright ([playwright.md](playwright.md)) or Electron
([electron.md](electron.md)). NOT the accessibility design
([RFC-0011](../../../rfcs/0011-user-interface.md)). **Audience**: The
commander, the agent that writes RFC-0011's first accessibility test, and
the dependency's PR reviewers.

v1.0 (2026-12-09), mission 305f-5-axe-core (delegate of
7141-70-scaffolding). v1.1 (2026-12-09): independent doc review
305f-5-docrev-record (wording, wrapping, the RFC-0011 link, part A's
expected `RESULT` line). v1.2 (2026-12-12), mission 717a-17-accept-rfcs:
updates Status to cite recorded decision D7141-115. v1.3 (2026-12-12):
independent doc review 39bc-5-docrev-toolevals ("Fit with viewsesh" and
"Open questions" reflect RFC-0011 v1.8 acceptance under D717a-008 and v1.7
resolutions; version block joined).

Status: approved (D7141-115, RFI 7141-96). The commander's answer of
2026-12-09, "96) yes", approves axe-core as a test-only dependency for
RFC-0011's automated accessibility check once this record and its Phase 2
test exist. Phase 2 test: run on macOS arm64 on 2026-12-09, passed
(section "Phase 2 result"); not run on Windows or Linux. axe-core enters a
`package.json` only with the first test that uses it.

## Summary

| Field | Value |
|-------|-------|
| Package | `axe-core`: no dependencies; its build bundles third-party code (section "Provenance") |
| Role in viewsesh | Test-only: the automated accessibility check over every view in the light and dark token sets (RFC-0011 REQ-UI-236, part of REQ-UI-235's evidence; D7141-060), which RFC-0009's REQ-EXP-200 to 202 test row follows |
| Latest stable | 4.14.1, published 2026-11-16T11:56:28Z (npm `latest`); `next` is `4.14.1-canary.d505a96` (2026-12-09) |
| Eligible today (REQ-SEC-151) | 4.14.0, published 2026-10-05T17:43:36Z; 4.14.1 from 2026-12-16T11:56:28Z |
| Licence | MPL-2.0 (npm, the GitHub repository and the tarball's `LICENSE` agree); the bundled code is MIT and ISC |
| Publisher | `dequelabs` (GitHub organization); npm maintainers: 4 (`dylanb`, `wilcofiers`, `dqlabs`, `npmdeque`) |
| Adoption | 128,045,528 npm downloads in 2026-12-01..07; 8,000 GitHub stars |
| Activity | last release 4.14.1 on 2026-11-16; canary builds to 2026-12-09; repository last pushed 2026-12-09; archived: no |
| Advisories | none against `axe-core`; none against the bundled packages at their bundled versions, except that the bundled doT fork's applicability is unknown (section "Advisories") |
| Platforms | JavaScript that runs inside the page under test, so wherever Electron runs; Phase 2 evidence on macOS arm64 only |
| Hard blocks | none |
| Yellow flags | none under the criteria; three disclosures (section "Flags") |
| Verdict | recommend with disclosure; pin 4.14.0 |

## Evaluation

### Provenance

The repository is `github.com/dequelabs/axe-core`, owned by an
organization, default branch `develop`, not archived
(`gh api repos/dequelabs/axe-core`). The 4.14.0 tarball carries an npm
provenance attestation (predicate `https://slsa.dev/provenance/v1`) and
two registry signatures (`npm view axe-core@4.14.0 dist.attestations
dist.signatures`).

The registry manifest of 4.14.0 declares no `dependencies` and no
`preinstall`, `install`, `postinstall` or `prepare` script; its other
scripts (build, test, release) run only in axe-core's own repository. So
an install runs nothing and fetches nothing else. The tarball holds
`axe.js`, `axe.min.js`, `axe.d.ts`, `gather-internals.js`, `locales/`
(21 JSON files and a README), `sri-history.json`, the licence files and
the README.

The build bundles third-party code into `axe.js`; `LICENSE-3RD-PARTY.txt`
lists it. MIT: `colorjs.io`, `core-js-pure`, `css-selector-parser`, doT.js,
`emoji-regex`, `es6-iterator`, `es6-promise`, `event-emitter`,
`is-promise`, `lru-queue`, `typedarray`, `weakmap-polyfill`. ISC: `d`,
`es5-ext`, `es6-symbol`, `es6-weak-map`, `ext`, `memoizee`, `next-tick`,
`timers-ext`, `type`. The versions come from `pnpm-lock.yaml` at tag
v4.14.0; doT.js is the fork `@deque/dot` 1.1.5
(`github.com/dequelabs/doT`). `npm audit` cannot see bundled code, so the
section "Advisories" checks each package by name.

`require('axe-core')` in Node returns the API with a `source` property:
the whole library as one string, `(<function>)(window)`
(`axe.js` lines 31 to 33). RFC-0011 plans to inject that string into the
app's views.

### Versions and support

| Version | Published (npm) | Notes (GitHub release) |
|---------|-----------------|------------------------|
| 4.13.0 | 2026-08-05T16:53:07Z | ElementInternals support; "one of the bigger changes we've done in a few years" |
| 4.14.0 | 2026-10-05T17:43:36Z | enables `label-content-name-mismatch` by default; adds EN 301 549 v4 tags to `target-size`; false-positive fixes; "20% - 40%" faster runs |
| 4.14.1 | 2026-11-16T11:56:28Z | "only bug fixes", most removing false positives (`target-size`, `link-in-text-block`, `empty-table-header`, `aria-valid-attr-value`); absolute and fixed elements now placed correctly, which "can change color-contrast and target-size results in either direction" |

Pin 4.14.0, the newest release REQ-SEC-151 accepts on 2026-12-09 (65 days
old). 4.14.1 meets the age at 2026-12-16T11:56:28Z, 30 days after its
publication, and the automated pin pull request moves to it then
(D7141-094). D7141-070's exception does not apply earlier: its release
notes name no security fix. When the pin moves, the check's
`color-contrast` and `target-size` results may change; the seeded tests of
REQ-UI-236 catch a version that stops finding a planted violation. No
support window is published; releases come about every two months, with
canary builds in between.

### Advisories

GitHub Advisory Database, queried 2026-12-09T19:38Z
(`gh api "/advisories?ecosystem=npm&affects=<pkg>"`): none for
`axe-core`. Repository advisories
(`gh api repos/dequelabs/axe-core/security-advisories`): none published.

The bundled packages at their bundled versions, by the same query:

- none for `colorjs.io` 0.7.1, `core-js-pure` 3.50.0,
  `css-selector-parser` 1.4.1, `emoji-regex` 11.0.0, `es6-iterator`
  2.0.3, `es6-promise` 4.2.8, `event-emitter` 0.3.5, `is-promise` 2.2.2,
  `lru-queue` 0.1.0, `typedarray` 0.0.7, `weakmap-polyfill` 2.0.4, `d`
  1.0.2, `es6-symbol` 3.1.4, `es6-weak-map` 2.0.3, `ext` 1.7.0,
  `memoizee` 0.4.17, `next-tick` 1.1.0, `timers-ext` 0.1.8 and `type`
  2.7.3;
- `es5-ext` 0.10.64: GHSA-4gmj-3p3h-gm8h (low) affects `>= 0.10.0,
  < 0.10.63`, so not the bundled version;
- doT.js: no advisory names the fork `@deque/dot`. The original `dot`
  package has two, GHSA-297x-8xj4-vcxv (high, CVE-2020-8141, "Improper
  Control of Generation of Code in doT", fixed in 1.1.3) and
  GHSA-4859-gpc7-4j66 (medium, "Command Injection in dot"), both for
  `<= 1.1.2`. Whether the fork carries their fixes: unknown. Both concern
  templates an attacker controls. In `axe.js`, `new Function` turns a
  string into code only where `axe.configure` receives a check or message
  as function source (lines 33449 and 34142) and inside the bundled
  helpers; viewsesh's check passes no such strings, and its pages are the
  app's own views.

### Platforms

axe-core is JavaScript with no native code and no install step; the check
injects it into the renderer of the app under test, so it runs wherever
that Electron build runs ([electron.md](electron.md), "Platforms": macOS,
Windows and Linux, x64 and arm64). `engines` asks for Node `>=4`, which
only matters for `require('axe-core')` in the test runner. Evidence:
macOS arm64 (section "Phase 2 result"). Windows and Linux: not run; the
first check in the `e2e` job runs there (RFC-0008, "CI workflows";
D7141-095 puts macOS and Windows after the merge).

### Fit with viewsesh

RFC-0011 (Accepted, D717a-008; Proposed at the time of this evaluation),
Design, "Testing accessibility", plans axe-core injected into each view
through Playwright's `_electron` API with `page.evaluate(axe.source)` and
run with the tags `wcag2a`, `wcag2aa`, `wcag21a`, `wcag21aa` and `wcag22aa`.
REQ-UI-236 asks the check to run "every rule its checker maps to a WCAG
2.0, 2.1 or 2.2 level A or AA criterion, rules its checker turns off by
default included", and to fail on any violation and on any undecided
contrast or target-size result its exception list does not name.

- **Injection, not `@axe-core/playwright`.** dequelabs/axe-core-npm#1141
  (open since 2024-11-27, no comments; read 2026-12-09) reports, for
  `@axe-core/playwright` 4.10.1 on an Electron Forge app on macOS:
  "Error: browserContext.newPage: Protocol error (Target.createTarget):
  Not supported": `analyze()` opens a new page, which Electron does not
  support (RFC-0011, S10). The reporter adds that it was "Able to run in
  Legacy Mode". Direct injection needs no second package; this record
  neither tests nor evaluates the legacy mode.
- **Rules that are off by default.** At 4.14.0, `axe.getRules()` for the
  five tags returns 70 rules, seven of them off by default:
  `target-size` (WCAG 2.2 2.5.8, the one WCAG 2.2 rule), four
  experimental rules (`css-orientation-lock`, `p-as-heading`,
  `table-fake-caption`, `td-has-header`) and two deprecated ones
  (`aria-roledescription`, `audio-caption`). The Phase 2 run showed that
  `runOnly` with the tags alone ran `target-size` but none of the other
  six. So the check enables, by `rules: { <id>: { enabled: true } }`,
  every rule `axe.getRules(tags)` reports with `enabled: false`, computed
  at run time so a new version's list follows, and asserts that
  `target-size` ran. RFC-0011 names only `target-size` as off by default;
  the other six are a finding for it (section "Open questions").
- **`incomplete` results fail.** axe's API documentation: "The incomplete
  array (also referred to as the "review items") indicates which nodes
  could neither be determined to definitively pass or definitively fail".
  The check fails on any of them unless the reviewed exception list names
  it (REQ-UI-236 requires this for contrast and target size).
- **CSP, sandbox and context isolation.** The test pages carried
  `default-src 'none'; style-src 'unsafe-inline'; img-src data:`, a
  policy that allows no script at all, in a window with `sandbox`,
  `contextIsolation` and no `nodeIntegration`. Injected both through
  `webContents.executeJavaScript` and through Playwright's
  `page.evaluate`, axe ran and no console message or page error was
  reported (section "Phase 2 result").
- **Dark runs.** In plain Electron, `nativeTheme.themeSource = 'dark'`
  turned `prefers-color-scheme: dark` on. Under Playwright's `_electron`
  it did not, as RFC-0011 expects: `electron.launch` defaults to
  `colorScheme: 'light'` (RFC-0011, S11). The launch option
  `colorScheme: 'dark'` did, which supports RFC-0011's plan to set both.
- **`page.emulateMedia`** reached the Electron window: after
  `emulateMedia({ forcedColors: 'active', reducedMotion: 'reduce',
  colorScheme: 'dark' })`, the three media queries matched. That answers
  RFC-0011's open question for media queries on macOS; whether forced
  colours render as Windows draws them is not shown.
- **No network.** axe-core makes no network call in the check: it is one
  injected script, and the pages load nothing (D7141-024).

### Licence

axe-core is MPL-2.0; viewsesh is MIT (D7141-002). MPL-2.0 is a file-level
copyleft whose duties attach to distribution: "If You distribute Covered
Software in Executable Form then: such Covered Software must also be made
available in Source Code Form" (section 3.2), and section 3.3 lets a
"Larger Work", which combines it with other material "in a separate file
or files", be distributed "under terms of Your choice". As a test-only
dependency, axe-core is downloaded by `npm ci` from the registry, never
modified, never committed and never shipped in a viewsesh package or
installer, so viewsesh's code stays MIT and the licence asks nothing of
the project. Two conditions keep it so: axe-core stays a
`devDependency` that the packaging does not copy into the app, and any
copy of axe-core ever distributed keeps its notices (section 3.4) with its
source available. When RFC-0008's planned dependency review with a
licence allowlist arrives, MPL-2.0 needs an entry for development
dependencies.

### Install method

With the first test that uses it, in the workspace that holds the
end-to-end tests (`apps/desktop`), exact version (REQ-BLD-014):

```sh
npm install --save-exact --save-dev axe-core@4.14.0
```

No install script runs, so `allowScripts` needs no entry (REQ-BLD-015);
the package meets REQ-SEC-151's age without an exception, so the
repository's `min-release-age` needs no override. The test loads it with
`require('axe-core').source` (or the ES import of the same package) in
the test process and injects the string; nothing is added to the app's
own code or bundle. The same npm package serves every OS.

### Flags

No hard blocks and no yellow flags under the criteria (organization
publisher, four maintainers, a release 23 days before this record, SLSA
provenance, no advisory, a clear licence). Three disclosures:

```text
I'd suggest axe-core for this, but note:
- MPL-2.0, a weak copyleft: fine for an unmodified test-only dependency
  that never ships; a copy that ships must keep its notices and source.
- Its build bundles 21 packages that npm audit cannot see; one is a fork
  of doT.js whose original has two advisories, and whether the fork
  carries their fixes is unknown.
- @axe-core/playwright fails under Electron (dequelabs/axe-core-npm#1141),
  so the check injects axe.source itself and enables the rules that are
  off by default itself.
Want to proceed, or should I look for alternatives?
```

### Recommendation

Recommend with disclosure: `axe-core@4.14.0` now, 4.14.1 from
2026-12-16T11:56:28Z.

Against the ranked principles: (1) official endorsement: Deque's own
package, the engine RFC-0011 names; (2) provenance and security: SLSA
provenance, registry signatures, no install script, no dependency, no
advisory, with the bundled doT fork unknown; (3) latest stable: one patch
behind only because of REQ-SEC-151; (4) and (5) one npm package on every
platform; (6) automation: one string injected by the Playwright
end-to-end tests; (7) maintenance: a minor release about every two
months and frequent canary builds; (8) build time: none.

### Open questions

For the orchestrator and the session commander: changing RFC text is
outside this record's mission.

- RFC-0011 Design, "Testing accessibility", says "axe-core's one WCAG 2.2
  rule, `target-size`, is off by default". At 4.14.0 six more A and AA
  rules are off by default (four experimental, two deprecated), and
  REQ-UI-236 already requires running them. Suggested answer: the RFC
  adds that the check enables every rule `axe.getRules(tags)` reports as
  off, and asserts `target-size` ran.
- RFC-0011 Unresolved questions, "How is axe-core approved?" and "Does
  `page.emulateMedia` reach an Electron window": this record answered both
  for macOS arm64. RFC-0011 v1.7 (accepted as v1.8, D717a-008) updated
  Design to cite D7141-115 and this record, closed the approval question,
  and narrowed `page.emulateMedia` to Windows and Linux (keeping the
  Windows forced-colours manual pass).

## Phase 2 test

Run in new empty directories outside any tracked path, every install
with `--ignore-scripts`. Part A is the test the mission's brief set:
plain Electron, `axe.source` injected with
`webContents.executeJavaScript`. Part B repeats it the way RFC-0011
plans, through Playwright 1.65.0's `_electron` and `page.evaluate`, and
probes the dark run and `page.emulateMedia`. Electron 45.6.2 and
Playwright 1.65.0 are approved at their records' pins (D7141-069,
D7141-070). On Windows, use Git Bash.

Part A, install (`p2a` is a new empty directory):

```sh
cd p2a
npm init -y
npm install --save-exact --save-dev --ignore-scripts axe-core@4.14.0
npm install --save-exact --save-dev --ignore-scripts --min-release-age=0 electron@45.6.2
npm ls --all
npm audit
npm audit signatures
./node_modules/.bin/install-electron
cd ..
AXE_CORE_DIR="$PWD/p2a/node_modules/axe-core" ./p2a/node_modules/.bin/electron main.cjs
echo "exit $?"
```

`main.cjs`, saved outside `p2a`:

```js
'use strict';
const { app, BrowserWindow, nativeTheme } = require('electron');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

const axe = require(process.env.AXE_CORE_DIR);
const TAGS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'];
const CSP = "default-src 'none'; style-src 'unsafe-inline'; img-src data:";
const PNG =
  'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=';

const HEAD = (title, extra) => `<!doctype html>
<html lang="en"><head><meta charset="utf-8">
<meta http-equiv="Content-Security-Policy" content="${CSP}">
<title>${title}</title>
<style>
body { font: 16px sans-serif; color: #000; background: #fff; margin: 16px; }
@media (prefers-color-scheme: dark) { body { color: #fff; background: #000; } }
${extra}
</style></head>`;

const BAD =
  HEAD(
    'bad',
    `.low { color: #bbbbbb; background: #ffffff; }
.d { color: #000000; background: #ffffff; }
@media (prefers-color-scheme: dark) { .d { color: #333333; background: #000000; } }
.t { display: inline-block; width: 18px; height: 18px; padding: 0; margin: 0;
  border: 1px solid #000; background: #fff; color: #000; }`,
  ) +
  `<body><main><h1>Planted violations</h1>
<img src="${PNG}" width="32" height="32">
<p class="low">Low contrast text in both themes.</p>
<p class="d">Low contrast text in the dark theme only.</p>
<div><button class="t" aria-label="First"></button><button class="t" aria-label="Second"></button></div>
</main></body></html>`;

const CLEAN =
  HEAD(
    'clean',
    `.b { width: 44px; height: 44px; color: #000; background: #fff; border: 1px solid #000; }`,
  ) +
  `<body><main><h1>No violations</h1>
<img src="${PNG}" width="32" height="32" alt="A one-pixel sample image">
<p>Text with enough contrast in both themes.</p>
<button class="b">OK</button>
</main></body></html>`;

const RESULT_KEYS = ['violations', 'incomplete', 'passes', 'inapplicable'];

function out(obj) {
  process.stdout.write(`RESULT ${JSON.stringify(obj)}\n`);
}

async function inject(win) {
  return win.webContents.executeJavaScript(
    `${axe.source}\n;(window.axe ? window.axe.version : 'missing')`,
  );
}

async function run(win, label, file, enable) {
  await win.loadFile(file);
  const version = await inject(win);
  const options = { runOnly: { type: 'tag', values: TAGS } };
  if (enable.length > 0) {
    options.rules = Object.fromEntries(enable.map((id) => [id, { enabled: true }]));
  }
  const summary = await win.webContents.executeJavaScript(`(async () => {
    const r = await axe.run(document, ${JSON.stringify(options)});
    const pick = (list) => list.map((x) => ({ id: x.id, nodes: x.nodes.map((n) => n.target.join(' ')) }));
    return {
      dark: matchMedia('(prefers-color-scheme: dark)').matches,
      violations: pick(r.violations),
      incomplete: pick(r.incomplete),
      passes: r.passes.map((x) => x.id),
      inapplicable: r.inapplicable.map((x) => x.id),
      toolOptions: r.toolOptions,
    };
  })()`);
  const ran = (id) =>
    RESULT_KEYS.some((k) => summary[k].some((x) => (typeof x === 'string' ? x : x.id) === id));
  const res = { label, version, ...summary, targetSizeRan: ran('target-size') };
  out(res);
  return res;
}

async function main() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'axe-p2-'));
  const bad = path.join(dir, 'bad.html');
  const clean = path.join(dir, 'clean.html');
  fs.writeFileSync(bad, BAD);
  fs.writeFileSync(clean, CLEAN);

  const win = new BrowserWindow({
    show: false,
    width: 1024,
    height: 768,
    webPreferences: { sandbox: true, contextIsolation: true, nodeIntegration: false },
  });
  win.webContents.on('console-message', (e) => {
    out({ console: { level: e.level, message: e.message } });
  });

  out({
    env: {
      electron: process.versions.electron,
      chrome: process.versions.chrome,
      node: process.versions.node,
      platform: `${process.platform}-${process.arch}`,
      axeNode: axe.version,
    },
  });

  // Which A and AA rules are off by default?
  nativeTheme.themeSource = 'light';
  await win.loadFile(clean);
  await inject(win);
  const rules = await win.webContents.executeJavaScript(
    `axe.getRules(${JSON.stringify(TAGS)}).map((r) => ({ id: r.ruleId, enabled: r.enabled, tags: r.tags }))`,
  );
  const disabled = rules.filter((r) => r.enabled === false);
  out({ rulesForTags: rules.length, disabled });
  const enable = disabled.map((r) => r.id);

  const checks = [];
  // Information, not a pass condition: does runOnly with tags alone run
  // the rules that are off by default?
  const tagsOnly = await run(win, 'bad-light-tags-only', bad, []);
  out({ info: `tags only: target-size ran=${tagsOnly.targetSizeRan}` });

  const badLight = await run(win, 'bad-light', bad, enable);
  const clLight = await run(win, 'clean-light', clean, enable);
  nativeTheme.themeSource = 'dark';
  const badDark = await run(win, 'bad-dark', bad, enable);
  const clDark = await run(win, 'clean-dark', clean, enable);

  const ids = (r) => r.violations.map((v) => v.id);
  const contrastNodes = (r) => (r.violations.find((v) => v.id === 'color-contrast') || { nodes: [] }).nodes;
  for (const r of [badLight, clLight, badDark, clDark]) {
    checks.push([`${r.label}: axe ${r.version} injected`, r.version === '4.14.0']);
    checks.push([`${r.label}: target-size ran`, r.targetSizeRan]);
  }
  for (const r of [badLight, badDark]) {
    for (const id of ['image-alt', 'color-contrast', 'target-size']) {
      checks.push([`${r.label}: ${id} violation`, ids(r).includes(id)]);
    }
  }
  checks.push(['bad-light: theme light', badLight.dark === false]);
  checks.push(['bad-dark: theme dark', badDark.dark === true]);
  checks.push(['bad-light: dark-only text not flagged', !contrastNodes(badLight).includes('.d')]);
  checks.push(['bad-dark: dark-only text flagged', contrastNodes(badDark).includes('.d')]);
  for (const r of [clLight, clDark]) {
    checks.push([`${r.label}: no violation`, r.violations.length === 0]);
    checks.push([`${r.label}: no incomplete`, r.incomplete.length === 0]);
  }
  const failed = checks.filter(([, ok]) => !ok).map(([name]) => name);
  out({ checks: checks.map(([name, ok]) => `${ok ? 'PASS' : 'FAIL'} ${name}`) });
  out({ verdict: failed.length === 0 ? 'pass' : 'fail', failed });
  fs.rmSync(dir, { recursive: true, force: true });
  return failed.length === 0 ? 0 : 1;
}

const guard = setTimeout(() => {
  out({ verdict: 'fail', failed: ['timeout after 120 s'] });
  app.exit(3);
}, 120000);

app.whenReady().then(
  () =>
    main().then(
      (code) => {
        clearTimeout(guard);
        app.exit(code);
      },
      (err) => {
        out({ verdict: 'fail', failed: [`error: ${err && err.stack ? err.stack : String(err)}`] });
        app.exit(3);
      },
    ),
);
```

Expected result of part A: both audits pass;
`RESULT {"verdict":"pass","failed":[]}` and exit 0. The bad page reports
`image-alt`, `color-contrast` (`.low`) and `target-size` (both 18-pixel
buttons) in the light and the dark theme, and `.d` only in the dark; the
clean page reports no violation and no `incomplete` result in either
theme; `target-size` runs in every run.

Part B, in a second new empty directory `p2b`: the same two install
commands with `@playwright/test@1.65.0` added to the first, then
`./node_modules/.bin/install-electron`, a `playwright.config.ts` with
`testDir: 'tests'`, `workers: 1` and `timeout: 120000`, the main script
below saved outside `p2b`, and
`AXE_P2_MAIN=<path of main-pw.cjs> ./node_modules/.bin/playwright test`.

`main-pw.cjs`:

```js
'use strict';
const { app, BrowserWindow } = require('electron');

app.whenReady().then(() => {
  const win = new BrowserWindow({
    show: false,
    width: 1024,
    height: 768,
    webPreferences: { sandbox: true, contextIsolation: true, nodeIntegration: false },
  });
  win.loadURL('about:blank');
});
```

`tests/axe.spec.ts`, whose `CSP`, `PNG`, `head`, `BAD` and `CLEAN` are
the same as part A's (`head` is part A's `HEAD`):

```ts
import { test, expect, type Page } from '@playwright/test';
import { _electron as electron, type ElectronApplication } from 'playwright';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';

// The package is CommonJS (no "type" field), so the test runner provides require.
const axe = require('axe-core') as { source: string; version: string };
const MAIN = process.env.AXE_P2_MAIN as string;
const TAGS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'];
// CSP, PNG, head, BAD and CLEAN as in part A.

type Summary = {
  version: string;
  dark: boolean;
  violations: { id: string; nodes: string[] }[];
  incomplete: { id: string; nodes: string[] }[];
  ran: string[];
};

let dir = '';
let bad = '';
let clean = '';
test.beforeAll(() => {
  dir = mkdtempSync(join(tmpdir(), 'axe-p2b-'));
  bad = pathToFileURL(join(dir, 'bad.html')).href;
  clean = pathToFileURL(join(dir, 'clean.html')).href;
  writeFileSync(join(dir, 'bad.html'), BAD);
  writeFileSync(join(dir, 'clean.html'), CLEAN);
});
test.afterAll(() => rmSync(dir, { recursive: true, force: true }));

async function check(page: Page, url: string): Promise<Summary> {
  await page.goto(url);
  await page.evaluate(axe.source);
  return page.evaluate(async (tags) => {
    const a = (window as unknown as { axe: any }).axe;
    const off = a.getRules(tags).filter((r: any) => r.enabled === false).map((r: any) => r.ruleId);
    const r = await a.run(document, {
      runOnly: { type: 'tag', values: tags },
      rules: Object.fromEntries(off.map((id: string) => [id, { enabled: true }])),
    });
    const pick = (list: any[]) => list.map((x) => ({ id: x.id, nodes: x.nodes.map((n: any) => n.target.join(' ')) }));
    return {
      version: a.version,
      dark: matchMedia('(prefers-color-scheme: dark)').matches,
      violations: pick(r.violations),
      incomplete: pick(r.incomplete),
      ran: [...r.violations, ...r.incomplete, ...r.passes, ...r.inapplicable].map((x: any) => x.id),
    };
  }, TAGS);
}

async function launch(options: Record<string, unknown> = {}): Promise<{ app: ElectronApplication; page: Page }> {
  const app = await electron.launch({ args: [MAIN], chromiumSandbox: true, ...options });
  const page = await app.firstWindow();
  page.on('console', (m) => console.log(`console ${m.type()}: ${m.text()}`));
  page.on('pageerror', (e) => console.log(`pageerror: ${e.message}`));
  return { app, page };
}

const ids = (s: Summary) => s.violations.map((v) => v.id);
const contrast = (s: Summary) => s.violations.find((v) => v.id === 'color-contrast')?.nodes ?? [];

test('REQ-TST-201 light: planted violations found, clean page passes', async () => {
  const { app, page } = await launch();
  const b = await check(page, bad);
  const c = await check(page, clean);
  console.log('bad-light', JSON.stringify(b));
  console.log('clean-light', JSON.stringify(c));
  expect(b.version).toBe('4.14.0');
  expect(b.dark).toBe(false);
  expect(ids(b)).toEqual(expect.arrayContaining(['image-alt', 'color-contrast', 'target-size']));
  expect(contrast(b)).not.toContain('.d');
  expect(c.ran).toContain('target-size');
  expect(c.violations).toEqual([]);
  expect(c.incomplete).toEqual([]);
  await app.close();
});

test('REQ-TST-202 dark: colorScheme launch option and nativeTheme', async () => {
  const launched = await launch({ colorScheme: 'dark' });
  const viaLaunch = await check(launched.page, bad);
  console.log('bad-dark-launch-option', JSON.stringify(viaLaunch));
  await launched.app.evaluate(({ nativeTheme }) => {
    nativeTheme.themeSource = 'dark';
  });
  const viaBoth = await check(launched.page, bad);
  const cleanBoth = await check(launched.page, clean);
  console.log('bad-dark-launch-option-and-nativeTheme', JSON.stringify(viaBoth));
  console.log('clean-dark-launch-option-and-nativeTheme', JSON.stringify(cleanBoth));
  await launched.app.close();

  const plain = await launch();
  await plain.app.evaluate(({ nativeTheme }) => {
    nativeTheme.themeSource = 'dark';
  });
  const viaTheme = await check(plain.page, bad);
  console.log('bad-dark-nativeTheme-only', JSON.stringify(viaTheme));
  await plain.app.close();

  expect.soft(viaLaunch.dark, 'colorScheme launch option alone').toBe(true);
  // Run 1 showed nativeTheme alone does not reach the page under _electron:
  // the launch option's default, colorScheme 'light', is emulated instead.
  expect.soft(viaTheme.dark, 'nativeTheme alone').toBe(false);
  expect(viaBoth.dark).toBe(true);
  expect(contrast(viaBoth)).toContain('.d');
  expect(cleanBoth.violations).toEqual([]);
  expect(cleanBoth.incomplete).toEqual([]);
});

test('REQ-TST-203 page.emulateMedia reaches the Electron window', async () => {
  const { app, page } = await launch();
  await page.goto(clean);
  const before = await page.evaluate(() => ({
    forced: matchMedia('(forced-colors: active)').matches,
    reduced: matchMedia('(prefers-reduced-motion: reduce)').matches,
    dark: matchMedia('(prefers-color-scheme: dark)').matches,
  }));
  await page.emulateMedia({ forcedColors: 'active', reducedMotion: 'reduce', colorScheme: 'dark' });
  const after = await page.evaluate(() => ({
    forced: matchMedia('(forced-colors: active)').matches,
    reduced: matchMedia('(prefers-reduced-motion: reduce)').matches,
    dark: matchMedia('(prefers-color-scheme: dark)').matches,
  }));
  console.log('emulateMedia before', JSON.stringify(before), 'after', JSON.stringify(after));
  await app.close();
  expect(after).toEqual({ forced: true, reduced: true, dark: true });
});
```

`REQ-TST-*` are throwaway test names; RFC-0000 defines no TST area.
Expected result of part B: three tests pass, exit 0.

## Phase 2 result

Mission 305f-5-axe-core ran both parts on 2026-12-09 between 19:40Z and
19:44Z on macOS arm64 (Darwin 27.0.0, Node 26.3.1, npm 11.16.0), with
axe-core 4.14.0, Electron 45.6.2 (Chromium 156.0.8078.129, Node 24.23.0)
and Playwright 1.65.0, from scripts that ran the commands above with
absolute paths and set each directory's package name after `npm init -y`.
Windows and Linux: not run. Result: passed.

Downloads:

- `axe-core-4.14.0.tgz` from `registry.npmjs.org`, also fetched alone for
  this record. Its SHA-512 equals the registry's `dist.integrity` and the
  lockfile's, and its SHA-1 the registry's `dist.shasum`:

  ```text
  SHA-256   2277b0a3ef47af9b52497faa3e71598e86e0a0e5e6eb295207a5657ede4709af
  integrity sha512-9WTZxEjsZ7b13TH8JPmbV2z8CHbl80/2hm3XPEG4JgNdQLK81IBRXmSxHfMAOkSqQeRxT/0dwNDz2GOm3zzpcQ==
  SHA-1     a9819d3932a8198fbe935d8cbd8afcdfecbcf31d
  ```

- Electron 45.6.2, Playwright 1.65.0 and their dependencies from the
  registry, each checked by npm against the lockfile's SHA-512.
- The Electron binary came from the local cache an earlier run had
  filled on 2026-12-08: `electron-v45.6.2-darwin-arm64.zip`, SHA-256
  `6b09fcc666a880fa5431730b71c7cf4c8149b02603c025c2e827bc6f8a54f50d`,
  equal to the value in the package's own `checksums.json`.

Part A (S1, S2):

- Installs: "found 0 vulnerabilities" after each; `npm ls --all`:
  `axe-core@4.14.0`, and `electron@45.6.2` with 12 packages under it;
  `npm audit` rc=0; `npm audit signatures` rc=0, "14 packages have
  verified registry signatures" and "7 packages have verified
  attestations".
- Rules: 70 for the five tags, seven off by default (section "Fit with
  viewsesh"). With the tags alone, `target-size` ran and found both
  buttons; the experimental and deprecated rules did not run.
- With the seven rules enabled:

  | Run | Theme | Violations (nodes) | `incomplete` | `target-size` ran |
  |-----|-------|--------------------|--------------|-------------------|
  | bad | light | `color-contrast` (`.low`), `image-alt` (`img`), `target-size` (both buttons) | none | yes |
  | clean | light | none | none | yes (passed) |
  | bad | dark | `color-contrast` (`.low`, `.d`), `image-alt` (`img`), `target-size` (both buttons) | none | yes |
  | clean | dark | none | none | yes (passed) |

- All 22 checks passed, `RESULT {"verdict":"pass","failed":[]}`, Electron
  rc=0. No console message from the pages.

Part B (S3 to S5):

- Install: "found 0 vulnerabilities"; `npm audit` rc=0; `npm audit
  signatures` rc=0, "17 packages have verified registry signatures" and
  "10 packages have verified attestations".
- Run 1, rc=1: REQ-TST-201 and 203 passed; REQ-TST-202 failed on one soft
  expectation, which assumed that `nativeTheme.themeSource = 'dark'`
  alone would turn the page dark under `_electron`; it did not
  (`"dark":false`). Its other expectations held. The axe results equal
  part A's.
- Run 2, the test above (that expectation set to `false`): three passed,
  rc=0. `colorScheme: 'dark'` at launch turned the page dark, alone and
  with `nativeTheme`, and the dark run flagged `.d`; `page.emulateMedia`
  turned `forced-colors: active`, `prefers-reduced-motion: reduce` and
  `prefers-color-scheme: dark` from false to true. No console message
  and no page error.

## Sources

- <https://github.com/dequelabs/axe-core-npm/issues/1141>, read with the
  chrome-devtools MCP, 2026-12-09; `gh api
  repos/dequelabs/axe-core-npm/issues/1141` (state, dates, comments),
  2026-12-09T19:39Z
- <https://github.com/dequelabs/axe-core/blob/v4.14.0/doc/rule-descriptions.md>
  and <https://github.com/dequelabs/axe-core/blob/v4.14.0/doc/API.md>,
  read with the chrome-devtools MCP, 2026-12-09
- <https://www.mozilla.org/en-US/MPL/2.0/>, sections 1.7 and 3.2 to 3.4,
  read with the chrome-devtools MCP, 2026-12-09
- `npm view axe-core@4.14.0 version license engines dependencies scripts
  bin dist.attestations dist.signatures dist.integrity dist.shasum
  maintainers repository.url` and `npm view axe-core time dist-tags`,
  2026-12-09T19:37Z; `npm view @deque/dot@1.1.5 description
  repository.url`, 2026-12-09T19:39Z
- `https://api.npmjs.org/downloads/point/2026-12-01:2026-12-07/axe-core`,
  2026-12-09T19:37Z
- `gh api repos/dequelabs/axe-core`,
  `gh api repos/dequelabs/axe-core/security-advisories` and
  `gh api "repos/dequelabs/axe-core/releases?per_page=4"`,
  2026-12-09T19:37Z
- `gh api "/advisories?ecosystem=npm&affects=<pkg>"` for `axe-core` and
  each bundled package, and `gh api /advisories/<id>` for
  GHSA-297x-8xj4-vcxv and GHSA-4859-gpc7-4j66, 2026-12-09T19:38Z
- The 4.14.0 tarball's `package.json`, `LICENSE-3RD-PARTY.txt` and
  `axe.js` (lines 31 to 33, 33449, 34142); `pnpm-lock.yaml` at tag
  v4.14.0 from `raw.githubusercontent.com`, 2026-12-09T19:39Z
- RFC-0011 v1.3, Design, "Testing accessibility", the REQ-UI-236 row and
  Unresolved questions; RFC-0004 REQ-SEC-151; RFC-0008 REQ-BLD-014, 015
  and 081

Mission 305f-5-axe-core's Phase 2 run, 2026-12-09T19:40Z to 19:44Z, in its
scratch directory (not committed):

- S1: `logs/p2-install.log`, the run of `p2-install.sh`
- S2: `logs/p2-run-1.log`, the run of `p2-run.sh` with `src/main.cjs`
- S3: `logs/p2b-install.log`, the run of `p2b-install.sh`
- S4: `logs/p2b-run-1.log`, part B run 1
- S5: `logs/p2b-run-2.log`, part B run 2, with `src/main-pw.cjs` and
  `p2b/tests/axe.spec.ts`
