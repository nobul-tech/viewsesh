# Tool evaluation: Playwright

**Intent**: **Purpose**: Record the `/tool-eval` evaluation of Playwright for
viewsesh, approved at the Phase 2 gate (D7141-069), so the pull request that
adds it can cite this record (REQ-SEC-151). **Scope**: the npm
packages `@playwright/test`, `playwright` and `playwright-core`, the
experimental Electron API (`_electron`), and the Chromium build
`playwright install` downloads for tests outside Electron. NOT Electron
itself ([electron.md](electron.md)) or its fuses
([electron-fuses.md](electron-fuses.md)). NOT axe-core
([axe-core.md](axe-core.md)). **Audience**: The commander, the scaffolding
mission and the dependency's PR reviewers.

v1.0 (2026-12-09), mission 7141-31-stack-eval (delegate 8097-4-test-lint).
v1.1 (2026-12-09), mission 7141-42-record-fixes (delegate
c324-4-playwright): the Phase 2 test waits for the first screencast frame,
passes the files to the bridge as an array and runs
`./node_modules/.bin/playwright`; section "Phase 2 result" records mission
7141-40's run and the REQ-UI-001 evidence. Then delegate
c324-18-ff-electron: the product's one network exception (D7141-061) and
REQ-SEC-151's security-fix exception (RFC-0004 v1.6) checked against the
pin; the `e2e` job as RFC-0008 v1.1 defines it.
v1.2 (2026-12-09), mission 305f-7-records-v2: the Intent points to
[axe-core.md](axe-core.md), the record that replaced "a later
evaluation".

Status: approved by the commander on 2026-12-09 (D7141-069), at the
version this record pins. Phase 2 test: run by mission 7141-40 on macOS
arm64 on 2026-12-09; the export project passed, the Electron project
failed as v1.0 wrote it, diagnostic runs passed with the v1.1 screencast
wait and with `File`s passed to the bridge in an array, and the v1.1
test has not run yet; not run on Windows or Linux (section "Phase 2
result").

## Summary

| Field | Value |
|-------|-------|
| Packages | `@playwright/test` (depends on `playwright` at the same version, which depends on `playwright-core` at the same version) |
| Role in viewsesh | E2E tests of the Electron app, screenshot baselines per OS, frame capture for the provenance band, drop and dialog tests, and HTML-export tests in Chromium outside Electron (RFC-0001 test plan: REQ-UI-001, 009, 032, 034, 050, 055, REQ-EXP-006, 007, 009, REQ-SEC-002 to 004; [agentic development](../agentic-development.md#d-test-strategy-tests-are-the-oracle) section D, "E2E" and "Visual regression") |
| Latest stable | 1.65.2, published 2026-12-01 (npm `latest`, all three packages) |
| Eligible today (REQ-SEC-151) | 1.65.0 (`@playwright/test` published 2026-11-05T18:30Z, `playwright` 18:28Z, `playwright-core` 20:17Z); 1.65.1 becomes eligible 2026-12-13T21:36Z (`playwright-core`, the last of the three), 1.65.2 on 2026-12-31T18:46Z |
| Licence | Apache-2.0 (npm and the GitHub repository agree) |
| Publisher | `microsoft` (GitHub organization); npm maintainers: 5 (pavelfeldman, yurys, dgozman-ms, microsoft-oss-releases, microsoft1es) |
| Adoption | 148,476,396 npm downloads of `@playwright/test` in 2026-12-01..07; 102,119 GitHub stars |
| Activity | last release 1.65.2 on 2026-12-01; repository last pushed 2026-12-09; archived: no |
| Advisories | none affecting 1.65.x; GHSA-7mvr-c777-76hp (high) affected `playwright < 1.55.1` |
| Platforms | test runner: Node 22, 24 or 26 on Windows 11+, macOS 14+, Debian 12 and 13, Ubuntu 22.04, 24.04 and 26.04 (x86-64 or arm64); Windows arm64 and the macOS architectures are not stated (unknown); Electron tests follow Electron's platforms |
| Hard blocks | none |
| Yellow flags | none under the criteria; two disclosures (section "Flags") |
| Verdict | recommend with disclosure |

## Evaluation

### Provenance

The repository is `github.com/microsoft/playwright`, owned by an
organization (`gh api repos/microsoft/playwright`). Each of the three
packages at 1.65.0 and 1.65.2 carries an npm provenance attestation with
predicate `https://slsa.dev/provenance/v1` and a registry signature
(`npm view <pkg>@<v> dist.attestations dist.signatures`).

Install scripts: `@playwright/test` publishes an empty `scripts` object;
`playwright` and `playwright-core` publish none. So `npm install` runs
nothing and downloads no browser. `playwright-core` has no dependencies;
`playwright` depends only on `playwright-core`, `@playwright/test` only on
`playwright`.

Browsers are a separate, explicit step. The browsers page
(playwright.dev/docs/browsers) says "By default, Playwright downloads
browsers from Microsoft's CDN", into `~/Library/Caches/ms-playwright` on
macOS (the page names one cache folder per OS), or into
`node_modules/playwright-core/.local-browsers` with
`PLAYWRIGHT_BROWSERS_PATH=0` ("Hermetic install"). The host can be
replaced with `PLAYWRIGHT_DOWNLOAD_HOST`. The page does not say how a
download is verified (checksum or signature): unknown. Electron tests
need no download: `electron.launch()` starts the app's own Electron
binary.

### Versions and support

`latest` is 1.65.2 (2026-12-01). `next` is a daily 1.66.0 alpha; `beta`
is `1.65.1-beta-1796146691000`. No support window is published; the
release notes say 1.65 "no longer tests on Node.js 20".

What the eligible version lacks (GitHub release notes):

- 1.65.1 (2026-11-13) fixes a regression where "decorated class with a
  static field fails to load in 1.65" with `useDefineForClassFields:
  false`, and test locations under Bun; it moves to Chromium
  159.0.8154.6.
- 1.65.2 (2026-12-01) has one entry, "bump dependencies with advisories".
  Its pull request (#44468) changes only the repository's root
  `package-lock.json` (`cross-spawn` 7.0.6 to 7.1.0 for
  GHSA-ghv9-86vm-4v8m); whether any published package carried the old
  `cross-spawn` is unknown. The `npm audit` step of the Phase 2 test
  answers it for 1.65.0.

1.65.0 breaking changes that bear on viewsesh: class fields follow
`useDefineForClassFields` from `tsconfig.json`; actions wait for elements
to be not `inert`; `test.skip()` and its kin accept only a description.

Pin for the scaffolding PR: `@playwright/test@1.65.0`, the newest version
REQ-SEC-151 accepts today, with `playwright` and `playwright-core`
resolved to 1.65.0 by the lockfile; move to 1.65.1 from 2026-12-14.
REQ-SEC-151's security-fix exception (D7141-070, RFC-0004 v1.6) is not
used for 1.65.2: its one note bumps a dependency of the repository's own
lockfile, and `npm audit` found no vulnerability in the tree 1.65.0
installs (section "Phase 2 result").

### Advisories

GitHub Advisory Database, queried 2026-12-09T00:55Z
(`gh api "/advisories?ecosystem=npm&affects=<pkg>"`): `playwright` has
one, GHSA-7mvr-c777-76hp (high, 2025-10-14, `< 1.55.1`, fixed in 1.55.1).
Its text: installer scripts used "`curl` with the `-k` (or `--insecure`)
flag" to fetch branded Google Chrome and Microsoft Edge installers on
macOS (`reinstall_chrome_stable_mac.sh` and others). It does not affect
1.65.x, and it concerns branded-browser installs, not the bundled
Chromium download. `@playwright/test` and `playwright-core`: none.

Repository advisories, queried 2026-12-09T00:55Z
(`gh api repos/microsoft/playwright/security-advisories`): none
published. The advisory above says it was first reported privately as
GHSA-gx27-2j22-qcx8, which is not public.

### Platforms

The installation page (playwright.dev/docs/intro, "System requirements")
lists Node.js "latest 22.x, 24.x or 26.x"; "Windows 11+, Windows Server
2019+ or Windows Subsystem for Linux (WSL)"; "macOS 14 (Sonoma) or
later"; "Debian 12 / 13, Ubuntu 22.04 / 24.04 / 26.04 (x86-64 or arm64)".
Windows arm64 and the macOS architectures are not stated: unknown.

These limits are for Playwright's browsers. The test runner is
JavaScript; an Electron test runs the app's Electron binary, so it runs
where that Electron build runs ([electron.md](electron.md)). On Linux, a
headed browser "requires Xvfb", and the CI page gives
`xvfb-run npx playwright test` (playwright.dev/docs/ci); Electron
windows are headed, so the Linux E2E job runs under `xvfb-run`
([7141-5](../../research/7141-5-oss-devops-plan.md) section 9.1), with
`./node_modules/.bin/playwright` in place of `npx playwright`, the form
mission 7141-40 ran on macOS (S1).

### Fit with viewsesh

Electron (D7141-046), from playwright.dev/docs/api/class-electron:

- Status: listed under "Experimental"; "Playwright has experimental
  support for Electron automation". Supported versions: "v21+", which
  covers Electron 45 and 46. The Phase 2 run used Electron 45.6.2
  (section "Phase 2 result"); 46 is untested.
- Fuse (verified): "Ensure that nodeCliInspect
  (FuseV1Options.EnableNodeCliInspectArguments) fuse is not set to
  false". Release builds turn that fuse off (REQ-SEC-014), so E2E runs
  against the unfused build of the same commit, as RFC-0001 ("CLI in
  packaged builds") already says. The same build must not apply
  REQ-SEC-019's exit on debugging switches, which RFC-0001 scopes to
  release builds.
- Sandbox: `electron.launch()` has `chromiumSandbox`, "Enable Chromium
  sandboxing. Defaults to false." viewsesh's windows run sandboxed
  (REQ-SEC-001), so every launch passes `chromiumSandbox: true`, or E2E
  tests exercise a configuration users never get.
- `bypassCSP` defaults to `false`; it stays `false`, since the CSP tests
  (REQ-SEC-003, 004) depend on it.
- Native dialogs: Playwright "does not intercept the native Electron
  dialog API"; the page shows stubbing `dialog.showOpenDialog` through
  `electronApplication.evaluate()`. That is the route for the
  folder-dialog test (REQ-UI-013).

Test-plan rows of RFC-0001:

- Drop path (REQ-UI-001, 013, 015): `locator.setInputFiles()` "For inputs
  with a [webkitdirectory] attribute, only a single directory path is
  supported", and the page shows "Select a directory". The `File`
  objects it creates in Electron resolve to disk paths through
  `webUtils.getPathForFile` on macOS, when they cross `contextBridge` in
  an array (section "Phase 2 result", "REQ-UI-001 evidence"); a dropped
  directory's own path, the RFC-0001 spike's question, is not shown.
- Band frame checks (REQ-UI-034, 050): `browserContext.newCDPSession()`
  ("CDP sessions are only supported on Chromium-based browsers") gives
  raw CDP, and `electronApplication.context()` returns the app's
  `BrowserContext`, so `Page.startScreencast` frames are reachable. 1.65
  adds `timeout` and `signal` to `cdpSession.send()`. `page.screencast`
  (since 1.59) streams frames through `onFrame`, and since 1.61 "The
  onFrame callback in screencast.start() now receives a timestamp of when
  the frame was presented by the browser" (release notes). Neither is
  documented for Electron pages. CDP screencast delivered frames from the
  Electron window in the Phase 2 run once the test waited for the first
  one (S2).
- Tracing (REQ-UI-009, 032): `electron.launch()` takes `tracesDir`, and
  `browserContext.tracing` records Playwright traces. Chromium
  performance traces need `browser.startTracing()`, but
  `ElectronApplication` exposes no `Browser` (its documented methods are
  `browserWindow`, `close`, `context`, `evaluate`, `evaluateHandle`,
  `firstWindow`, `process`, `waitForEvent` and `windows`). The routes are
  CDP `Tracing.start` through a CDP session or Electron's own tracing in
  the main process through `evaluate()`; both untested, a task for the
  100k-row spike.
- Screenshot baselines per OS (section D, "Visual regression";
  REQ-UI-055): `toHaveScreenshot()` names baselines with the project and
  platform (example `example-test-1-chromium-darwin.png`), and the page
  warns that "Browser rendering can vary based on the host OS, version,
  settings, hardware" (playwright.dev/docs/test-snapshots). Baselines are
  generated and compared per OS, never across OSes
  ([7141-4](../../research/7141-4-stack-app-stack.md) section 7.8).
- HTML exports in Chromium outside Electron (REQ-EXP-006, 007, 009):
  needs one browser download (`playwright install --only-shell
  chromium`; the browsers page says `--only-shell` skips the full browser
  when tests run headless). 1.65.0 ships Chromium 158.0.8127.18, while
  Electron 45 bundles Chromium 156
  ([7141-4](../../research/7141-4-stack-app-stack.md) section 2): the
  export tests run in a newer Chromium than the app. The browsers page
  also offers `channel: 'chrome'` for an installed Google Chrome, which
  needs no download (RFI 8097-4-4).

Other decisions:

- No network in the product but the update process (D7141-024, amended by
  D7141-061; RFC-0010): Playwright is a dev dependency; its only network
  use is the explicit browser download above.
- Three OSes (D7141-004): the `e2e` job runs on all three, Linux under a
  virtual display (RFC-0008 v1.1, "CI workflows"; 7141-5 section 9.1).
- TypeScript 7: the test runner transpiles test files itself (the 1.65
  notes contrast Bun, where "Playwright does not use Babel"), so `tsc`
  takes no part; 1.65 reads `useDefineForClassFields` from
  `tsconfig.json`. Whether it reads every TypeScript 7 `tsconfig.json`
  option correctly: unknown.

### Install method

The scaffolding adds `@playwright/test` as an exact dev dependency of the
desktop app (or the root), with Electron from [electron.md](electron.md):

```sh
npm install --save-exact --save-dev @playwright/test@1.65.0
```

No install script runs, so `allowScripts` needs no entry (RFC-0008 v1.1,
REQ-BLD-015). RFC-0008 v1.1 ("CI workflows") names no separate export
job, so the `e2e` job, which runs Playwright, adds one explicit step for
the HTML-export tests,
`./node_modules/.bin/playwright install --only-shell chromium` (with
`--with-deps` on Linux CI), and caches the result keyed by the Playwright
version; on macOS the step also downloaded FFmpeg (S1). Local
`npm run check` never downloads a browser; only `check:full` or the
`e2e` job does.

### Flags

No hard blocks and no yellow flags under the criteria (organization
publisher, 5 maintainers, a release 8 days before this record,
provenance attestations, Apache-2.0, no advisory against 1.65.x). Two
disclosures:

```text
I'd suggest Playwright for this, but note:
- Its Electron support is experimental (class-electron page) and needs
  the EnableNodeCliInspectArguments fuse on, so E2E tests drive an
  unfused build, and chromiumSandbox: true must be passed on every launch.
- Tests outside Electron need a Chromium build downloaded from Microsoft's
  CDN; the docs state no checksum or signature check for that download.
Want to proceed, or should I look for alternatives?
```

### Recommendation

Recommend with disclosure: `@playwright/test@1.65.0` now, 1.65.1 from
2026-12-14.

Against the ranked principles: (1) official endorsement: Microsoft's own
project, and the only Electron driver RFC-0001 names; (2) provenance and
security: SLSA provenance, no install scripts, no advisory against
1.65.x, but the browser download's integrity check is undocumented;
(3) latest stable: two patches behind only because of REQ-SEC-151;
(4) and (5) one npm distribution on every platform; (6) automation:
`playwright test` with projects and per-OS baselines; (7) maintenance:
a minor release about monthly (1.64.0 2026-10-07, 1.65.0 2026-11-05) and
daily `next` builds; (8) build time: no build step.

### Open questions

Raised with the session commander; it needs his answer.

- RFI 8097-4-4: which browser runs the HTML-export tests (REQ-EXP-006,
  007, 009)? Suggested answer: in CI only, Playwright's Chromium headless
  shell from its download host, cached by Playwright version; it pins the
  engine, though the docs state no integrity check for the download. The
  alternative, `channel: 'chrome'`, needs no download but is unpinned.

## Phase 2 test

Run after approval in an empty directory outside the repository. On
Windows, use Git Bash. `electron@45.6.2` is the version
[electron.md](electron.md) pins (D7141-070); v1.0 named 45.2.3, the newest
45.x REQ-SEC-151 accepted before D7141-070. Use electron.md's pin if it
changes. Electron 42 and later have no install script
([electron.md](electron.md), "Provenance"), so the binary is fetched with
its own `install.js`. `REQ-TST-*` are throwaway test names; RFC-0000
defines no TST area. Playwright runs as `./node_modules/.bin/playwright`,
never through `npm exec` or `npx`.

```sh
mkdir playwright-eval
cd playwright-eval
npm init -y
npm install --save-exact --save-dev @playwright/test@1.65.0 electron@45.6.2
node node_modules/electron/install.js
npm audit
npm audit signatures
mkdir tests
cat > main.cjs <<'EOF'
const { app, BrowserWindow } = require('electron');
const path = require('node:path');
app.whenReady().then(() => {
  const win = new BrowserWindow({
    width: 800,
    height: 600,
    webPreferences: {
      sandbox: true,
      contextIsolation: true,
      nodeIntegration: false,
      preload: path.join(__dirname, 'preload.cjs'),
    },
  });
  win.loadFile('index.html');
});
EOF
cat > preload.cjs <<'EOF'
const { contextBridge, webUtils } = require('electron');
contextBridge.exposeInMainWorld('vs', {
  paths: (files) => Array.from(files, (f) => webUtils.getPathForFile(f)),
});
EOF
cat > index.html <<'EOF'
<!doctype html>
<title>pw-eval</title>
<input id="dir" type="file" webkitdirectory>
<p id="n">0</p>
<p id="p"></p>
<script>
  document.getElementById('dir').addEventListener('change', (e) => {
    document.getElementById('n').textContent = String(e.target.files.length);
    document.getElementById('p').textContent = window.vs.paths(Array.from(e.target.files)).join('|');
  });
</script>
EOF
cat > playwright.config.ts <<'EOF'
import { defineConfig } from '@playwright/test';
export default defineConfig({
  testDir: 'tests',
  workers: 1,
  projects: [
    { name: 'electron', testMatch: /electron\.spec\.ts/ },
    { name: 'export', testMatch: /export\.spec\.ts/, use: { browserName: 'chromium' } },
  ],
});
EOF
cat > tests/electron.spec.ts <<'EOF'
import { test, expect } from '@playwright/test';
import { _electron as electron } from 'playwright';
import { mkdirSync, writeFileSync } from 'node:fs';
test('REQ-TST-101 launch, CDP screencast, directory input, screenshot, trace', async () => {
  const app = await electron.launch({ args: ['main.cjs'], chromiumSandbox: true });
  const win = await app.firstWindow();
  await expect(win).toHaveTitle('pw-eval');
  await app.context().tracing.start({ screenshots: true, snapshots: true });
  const cdp = await app.context().newCDPSession(win);
  let frames = 0;
  cdp.on('Page.screencastFrame', async (f) => {
    frames += 1;
    await cdp.send('Page.screencastFrameAck', { sessionId: f.sessionId });
  });
  await cdp.send('Page.startScreencast', { format: 'png' });
  mkdirSync('fixture-dir/sub', { recursive: true });
  writeFileSync('fixture-dir/a.txt', 'a');
  writeFileSync('fixture-dir/sub/b.txt', 'b');
  await win.locator('#dir').setInputFiles('fixture-dir');
  await expect(win.locator('#n')).toHaveText('2');
  console.log('resolved paths:', JSON.stringify(await win.locator('#p').textContent()));
  await expect.poll(() => frames, { timeout: 5000 }).toBeGreaterThan(0);
  await cdp.send('Page.stopScreencast');
  await expect(win).toHaveScreenshot('window.png');
  await app.context().tracing.stop({ path: 'trace.zip' });
  await app.close();
});
EOF
cat > tests/export.spec.ts <<'EOF'
import { test, expect } from '@playwright/test';
import { writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
test('REQ-TST-102 a CSP in an exported file blocks its inline script', async ({ page }) => {
  const file = resolve('export.html');
  writeFileSync(file, `<!doctype html><meta http-equiv="Content-Security-Policy" content="default-src 'none'"><title>x</title><p id="p">static</p><script>document.getElementById('p').textContent = 'ran';</script>`);
  await page.goto(pathToFileURL(file).href);
  await expect(page.locator('#p')).toHaveText('static');
});
EOF
./node_modules/.bin/playwright test --project electron --update-snapshots
./node_modules/.bin/playwright test --project electron
echo "exit $?"
PLAYWRIGHT_BROWSERS_PATH=0 ./node_modules/.bin/playwright install --only-shell chromium
PLAYWRIGHT_BROWSERS_PATH=0 ./node_modules/.bin/playwright test --project export
echo "exit $?"
```

Expected result: both audits pass, with no vulnerability and every
signature and attestation verified. The first electron run writes the per-OS
baseline (`window-electron-darwin.png`, by the snapshot naming rule); the
second passes with exit 0: the sandboxed Electron 45 window launches, the
directory input yields two files, the CDP screencast delivers at least one
frame within 5 s, the screenshot matches and `trace.zip` is written. The
`resolved paths:` line is evidence for the REQ-UI-001 spike: two absolute
paths joined by `|`, ending in `fixture-dir/a.txt` and
`fixture-dir/sub/b.txt`, mean `setInputFiles` gives disk-backed files; an
empty value does not reject Playwright but changes that test-plan row. The
browser install writes Chromium (and FFmpeg) under
`node_modules/playwright-core/.local-browsers` (deleted with the
directory), and the export test passes with exit 0: the inline script did
not run.

## Phase 2 result

Mission 7141-40 ran the v1.0 test on 2026-12-09 on macOS arm64 (Darwin
27.0.0, Node 26.3.1, npm 11.16.0; S4), with `electron@45.6.2`,
`npm pkg set name=phase2-playwright` after `npm init -y`, and
`./node_modules/.bin/playwright` in place of `npm exec --`
(S1 lines 1-68). Two diagnostic runs then added one test file each to the
same directory. Windows and Linux: not run.

### As v1.0 wrote it

- Install and audits, all rc=0: "found 0 vulnerabilities"; "16 packages
  have verified registry signatures" and "9 packages have verified
  attestations". `npm ls`: `@playwright/test`, `playwright` and
  `playwright-core` 1.65.0, `electron` 45.6.2 (S1 lines 23-53).
- Electron project: both runs rc=1 at `expect(frames).toBeGreaterThan(0)`,
  "Received: 0", after the two-file check had passed; the
  `resolved paths:` line was empty; no baseline PNG and no `trace.zip`
  were written (S1 lines 69-137).
- Export project: `playwright install --only-shell chromium` downloaded
  Chrome Headless Shell 158.0.8127.18 (100.1 MiB) and FFmpeg v1013
  (1.4 MiB) from `cdn.playwright.dev` into
  `node_modules/playwright-core/.local-browsers`; the CSP test passed,
  rc=0 (S1 lines 138-177).

### Diagnosis

- Screencast (S2): the v1.0 test with one change, a wait of up to 5 s for
  the first frame (`expect.poll`) before `Page.stopScreencast`. Both runs
  passed, rc=0: first frame after 0 ms and 104 ms (1 and 2 frames); the
  first run wrote `window-diag-electron-darwin.png` and the second matched
  it; `trace-diag.zip` was written, 9,693 bytes (S2 lines 3-29). So v1.0
  stopped the screencast before the first frame arrived: a race in the
  test, not a Playwright fault. v1.1 carries the wait.
- Paths (S3): after the same directory input, the test called the bridge
  from the page once per file, as `vs.paths([f])`. Each call returned one
  absolute path, for `fixture-dir/a.txt` and `fixture-dir/sub/b.txt`; no
  page error was raised, and the one console message was Electron's
  insecure-CSP warning (the test page sets no CSP) (S3 lines 3-11). The
  v1.0 page passed the `FileList` itself and got an empty line. S3 did not
  call the bridge with the `FileList`, so why that yields nothing is
  inferred, not isolated. v1.1 passes `Array.from(e.target.files)`.
- Not run: the v1.1 test as a whole. S2 ran its screencast wait; S3
  called the bridge from the page with a one-`File` array, not v1.1's
  `Array.from(e.target.files)` in the change handler.

### REQ-UI-001 evidence

Shown on macOS arm64 only, with Electron 45.6.2 in a sandboxed,
context-isolated window and Playwright 1.65.0 (S1, S3):

- `setInputFiles` with a directory, on the record's visible
  `webkitdirectory` input, gives the page one `File` per file in the tree
  (two, one of them in a subdirectory).
- Those files are disk-backed: `webUtils.getPathForFile` in the preload
  returns each file's absolute path when the `File`s cross
  `contextBridge` inside an array.

Not shown:

- the path of a dropped directory itself: RFC-0001's gate is
  "`webUtils.getPathForFile` on a dropped directory on three OSes" (test
  plan), and its unresolved question on it stays open;
- a real drag and drop (a `drop` event's `DataTransfer`), or the hidden
  input RFC-0001's integration row names;
- Windows and Linux;
- the v1.1 page end to end.

REQ-SEC-015 says the preload's drop API "shall accept only `File`
objects, resolve each with `webUtils.getPathForFile`, discard empty
results", and that "no bridge function shall accept a path string from
the main world". The test's bridge follows its shape (`File`s in, one
`getPathForFile` call per file, no path-string parameter), but it is a
probe, not that API: it checks no type, keeps empty results and returns
raw paths to the page, where RFC-0001 sends them on the drop-resolution
channel and gives the page only tokens (REQ-SEC-007). What carries over to
the product's preload is that `File`s passed in an array resolve.

## Sources

- <https://playwright.dev/docs/api/class-electron>, read with the
  chrome-devtools MCP, 2026-12-09
- <https://playwright.dev/docs/api/class-electronapplication>, read with
  the chrome-devtools MCP, 2026-12-09
- <https://playwright.dev/docs/api/class-cdpsession>, read with the
  chrome-devtools MCP, 2026-12-09
- <https://playwright.dev/docs/api/class-browsercontext>, read with the
  chrome-devtools MCP, 2026-12-09
- <https://playwright.dev/docs/api/class-locator>, read with the
  chrome-devtools MCP, 2026-12-09
- <https://playwright.dev/docs/browsers>, read with the chrome-devtools
  MCP, 2026-12-09
- <https://playwright.dev/docs/test-snapshots>, read with the
  chrome-devtools MCP, 2026-12-09
- <https://playwright.dev/docs/release-notes>, read with the
  chrome-devtools MCP, 2026-12-09
- <https://playwright.dev/docs/intro>, read with the chrome-devtools MCP,
  2026-12-09
- <https://playwright.dev/docs/ci>, read with the chrome-devtools MCP,
  2026-12-09
- `npm view <pkg>@<v> version license engines dependencies scripts bin
  dist.attestations dist.signatures maintainers repository.url` and
  `npm view <pkg> time dist-tags` for `@playwright/test`, `playwright`
  and `playwright-core` at 1.65.0 and 1.65.2, 2026-12-09T00:55Z (script
  `probe-tst.py` in the mission scratch directory); `npm view
  @playwright/test time`, 2026-12-09T01:03Z
- `https://api.npmjs.org/downloads/point/last-week/<pkg>`,
  2026-12-09T00:55Z
- `gh api repos/microsoft/playwright` and
  `gh api repos/microsoft/playwright/security-advisories`,
  2026-12-09T00:55Z
- `gh api "/advisories?ecosystem=npm&affects=<pkg>"` for the three
  packages, 2026-12-09T00:55Z; `gh api /advisories/GHSA-7mvr-c777-76hp`,
  2026-12-09T01:00Z
- `gh api "repos/microsoft/playwright/releases?per_page=4"`,
  `gh api repos/microsoft/playwright/pulls/44468` and `.../files`,
  2026-12-09T01:02Z
- `npm view electron time`, 2026-12-09T01:06Z

Mission 7141-40's Phase 2 run, 2026-12-09T02:21Z to 02:22Z, macOS arm64,
in the session scratch (not committed):

- S1: `.scratch/session-7141-40p2/playwright.log`, the run of
  `t-playwright.sh` over the inputs in `src-playwright/`
- S2: `.scratch/session-7141-40p2/playwright-diag.log`, the run of
  `t-playwright-diag.sh` with `src-playwright-diag.spec.ts`
- S3: `.scratch/session-7141-40p2/playwright-diag2.log`, the run of
  `t-playwright-diag2.sh` with `src-playwright-diag2.spec.ts`
- S4: mission 7141-40's report, `7141-40-phase2-report.md` in
  `.scratch/session-64a39e81-cc5b-4a6b-a030-ea2c80787141/`: its header
  (machine, Node, npm) and section 16
