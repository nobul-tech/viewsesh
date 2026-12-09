# Does `webUtils.getPathForFile` return a dropped directory's path?

**Intent**: **Purpose**: Answer, by experiment, RFC-0001's unresolved
question "Does `webUtils.getPathForFile` return a dropped directory's
path?", which gates REQ-UI-001, on macOS, Linux and Windows, and propose
the RFC-0001 text that records the answer. **Scope**: Electron 45.6.2 in
a sandboxed, context-isolated window, driven by Playwright 1.65.0 with
`chromiumSandbox: true`; drops sent through the Chrome DevTools Protocol
(CDP) `Input.dispatchDragEvent`; synthetic fixtures only. NOT a drag by
hand from Finder, Explorer or a Linux file manager (waits for the
commander's machines). NOT Windows 11 desktop (the runner is Windows
Server 2025). NOT RFC edits (mission 7141-63 owns RFC-0001; this note
proposes text only). NOT the product's preload, which this spike's probe
only resembles. **Audience**: Mission 7141-65-spikes, then mission
7141-63, which updates RFC-0001.

v1.2 (2026-12-09), doc review 4647-14-dr-drop: section 4's size table
names its cases in full, section 6 says where the kit file is, one
paragraph rewrapped; no finding changed. v1.1, evidence review by
4647-8-rv-drop: finding 5 narrowed, the Linux sandbox output quoted in
full, the proposed RFC-0001 text brought to v1.14 on `main`, and section
"Verification" added. v1.0 (2026-12-09), spike 4647-2-drop of mission
7141-65-spikes.

## Conventions

- **Environment**:
  - macOS: macOS 27.0.1 on arm64 (Darwin 27.0.0), Node v26.3.1,
    npm 11.16.0, run locally.
  - Linux: GitHub-hosted `ubuntu-24.04` (Ubuntu 24.04.5 LTS, image
    20261129.29.1) and `ubuntu-26.04` (Ubuntu 26.04.1 LTS, image
    20261129.15.1), the Electron window under `xvfb-run -a`.
  - Windows: GitHub-hosted `windows-2025` (Windows Server 2025,
    10.0.26100, image `windows-2025-vs2026` 20261129.326.1), Git Bash.
  - Runners: Node v26.13.1 from `.node-version`, npm 11.20.0.
  - Everywhere: Electron 45.6.2, its Node 24.23.0 and Chromium
    156.0.8078.129 (printed by the test, `DROP-ENV` lines); Playwright
    1.65.0; the 7141-65 spike kit's lockfile. SQLite is not used.
- **Placeholders**: `$S` is the spike's scratch directory, `$W` its
  worktree, `$FIX` the temporary fixture directory the test creates
  (under `$S/local/fix` on macOS, under the runner's temporary directory
  on the runners). The test itself replaces the fixture path with `$FIX`
  in every line it prints; nothing else in the outputs below is edited.
- **Data**: synthetic directories and one-byte files made by the test;
  no transcript, corpus or harness store was opened.
- **Confidence labels**: **verified** (run here), **documented**
  (documentation or source read in a browser), **inferred**,
  **unknown**.

## 1. Summary

| # | Finding | Confidence |
|---|---------|------------|
| 1 | A CDP drop of a directory gives the page one `File` per dropped item, with `File.name` the directory's name, `type` `""` and `size` 128, 96 or 64 on macOS, 4096 on Linux and 0 on Windows; `DataTransferItem.webkitGetAsEntry()` gives `isDirectory: true`. | verified (4 OS images) |
| 2 | `webUtils.getPathForFile` on that `File`, in the sandboxed preload, returns the dropped directory's absolute path, equal to the path sent, for a directory, a nested and an inner directory, an empty one, one whose name has spaces and non-ASCII characters, an unreadable one (macOS and Linux) and each of two directories dropped together. | verified (macOS twice, ubuntu-24.04 twice, ubuntu-26.04 once, windows-2025 twice) |
| 3 | It does so on both routes the spike tried: the preload's own `drop` listener in the isolated world, and main-world code passing the `File`s in an array across `contextBridge`. The main process received both on the drop-resolution channel from the main frame. | verified |
| 4 | A `File` built in the page with `new File()` resolves to `""` on every OS, as REQ-SEC-015 expects; no exception. (Since 2026-12-09: RFC-0001 v1.12 split REQ-SEC-015; discarding an empty result is now REQ-SEC-401.) | verified |
| 5 | A dropped path that does not exist still gives the page a `File` (size 0) and `getPathForFile` returns the path; only `webkitGetAsEntry()` returns `null`. An unreadable directory resolves like a readable one. So the resolved path does not tell REQ-UI-015's cases apart, and the page sees an empty or unreadable directory as it sees a readable one (only a dropped file, `isFile: true`, and a missing path, a `null` entry, look different); the main process must check each path. | verified |
| 6 | `setInputFiles` on a `webkitdirectory` input gives the files inside the directory (two, each resolving to its own path), never the directory itself: a different shape from a drop. | verified |
| 7 | CDP `Input.dispatchDragEvent` enters Chromium's browser process and reaches `RenderWidgetHostImpl::DragTargetDrop`, the same function an OS drag reaches on Aura (Windows, Linux); that function grants the renderer access to the dropped files and builds the drag data. What CDP skips is the OS step that turns the platform's drag data into `DropData` file names. | documented (Chromium 156.0.8078.129 source); macOS view path inferred |
| 8 | On both Ubuntu images, a sandboxed Electron window does not start until `chrome-sandbox` is owned by root with mode 4755: Chromium aborts with "The SUID sandbox helper binary was found, but is not configured correctly". `kernel.apparmor_restrict_unprivileged_userns` is 1 on both. | verified |

## 2. Answer: yes

`webUtils.getPathForFile` returns a dropped directory's path in
Electron 45.6.2 on macOS 27 (arm64), Ubuntu 24.04 and 26.04 (x64) and
Windows Server 2025 (x64), in a window with the sandbox and context
isolation on, for every directory case tried, and returns `""` for a
`File` built in the page. The drops were real Chromium drops sent through
CDP, which enter the browser process at the same function an OS drag
reaches, so the gate on REQ-UI-001 passes for the part of the path from
Chromium's drop data to the preload (finding 7). The OS's own drag
conversion was not exercised: RFC-0001's "one manual drag per OS" closes
that, and it waits for the commander's machines. D7141-005 needs no new
decision.

## 3. Method

1. Spike code at spike branch commit `b0280cf`, workflow change at
   `6ad1264` (branch `docs/7141-65-spike-runs`, never merged), under
   `spikes/drop/`:
   - `main.cjs`: one `BrowserWindow` with `sandbox: true`,
     `contextIsolation: true`, `nodeIntegration: false`,
     `spellcheck: false`; logs each message on the `drop-resolution`
     channel with whether it came from the window's main frame.
   - `preload.cjs`: `resolveFiles` calls `webUtils.getPathForFile` on each
     `File`, records `name`, `instanceof File`, the path and any error,
     and sends them on `drop-resolution`. It runs from the preload's own
     capturing `drop` listener and from a `contextBridge` function
     `vs.resolve(files)`. Unlike REQ-SEC-015's API it keeps empty results
     and returns paths to the page, so the spike can record them. (Since
     2026-12-09: RFC-0001 v1.12 moved the discard of empty results to
     REQ-SEC-401.)
   - `page.js`, `index.html`, `page.css`: a full-window drop zone whose
     `dragenter` and `dragover` handlers call `preventDefault`; on `drop`
     it records `DataTransfer.types`, each item's `kind`, `type` and
     `webkitGetAsEntry()` (`isDirectory`, `isFile`, `name`, `fullPath`),
     each `File`'s `name`, `size` and `type`, and what `vs.resolve`
     returned. A `webkitdirectory` input and a `new File()` helper do the
     same for the comparison cases.
   - `drop.spec.mjs`: builds the fixtures, launches the app with
     `_electron.launch({ args: [main.cjs], chromiumSandbox: true })`,
     opens `app.context().newCDPSession(win)`, and for each case sends
     `Input.dispatchDragEvent` `dragEnter`, `dragOver` and `drop` at
     (200, 200) with `data: { items: [], files: [<paths>],
     dragOperationsMask: 1 }`. It waits up to 5 s for the page's record
     and the main process's two messages, then prints one `DROP-RESULT`
     line per case and a `DROP-ENV` line (versions, the window's
     `webPreferences`, the renderer's `sandboxed` metric). It fails if any
     drop but the missing path's is not delivered.
   - `package.json`, `package-lock.json`, `.npmrc`: the kit's, unchanged.
2. Cases: `directory` (`dir/` with `a.txt` and `sub/b.txt`);
   `nested-directory` (`nested/`, four levels deep); `inner-directory`
   (`nested/l1/l2`); `empty-directory`; `unicode-spaces-directory`
   (`Spaced dir ñé 日本 Ω/`); `single-file`; `two-directories`;
   `missing-path`; `unreadable-directory` (mode 000, macOS and Linux
   only); `new-file-in-page`; `setInputFiles-webkitdirectory` (on
   `dir/`).
3. macOS, locally (`$S/setup-local.sh`, `$S/run-local.sh`): the spike
   files and kit files copied into `$S/local/run`, `npm ci`, then
   `electron_config_cache=$S/electron-cache node
   node_modules/electron/install.js`, then
   `./node_modules/.bin/playwright test` with `DROP_FIXTURES` and
   `DROP_OUT` set. Run 1 at 2026-12-09T18:29:59Z, run 2 at 18:31:10Z.
4. Linux and Windows: `.github/workflows/spike-drop.yml` on push to the
   spike branch: checkout and setup-node pinned by SHA, `npm ci`,
   `install.js`, runner facts, then the test. On Linux the first attempt
   runs as installed under `xvfb-run -a` (`continue-on-error`); only if
   it fails does the job make `chrome-sandbox` root-owned with mode 4755
   (`sudo chown root:root`, `sudo chmod 4755`) and run the test again.
   On Windows the test runs once.

| Run | Commit | Date (UTC) | Jobs |
|-----|--------|------------|------|
| [48374744356](https://github.com/nobul-tech/viewsesh/actions/runs/48374744356) | `b0280cf` | 2026-12-09T18:31Z | ubuntu-24.04 148556284557, windows-2025 148556285466; both success |
| [48375055838](https://github.com/nobul-tech/viewsesh/actions/runs/48375055838) | `6ad1264` | 2026-12-09T18:32Z | ubuntu-24.04 148557397688, ubuntu-26.04 148557398459, windows-2025 148557398510; all success |

Run 2 added `ubuntu-26.04`, the other supported Ubuntu (D7141-085), and
`DEBUG=pw:browser` on the first Linux attempt, to log the launch error.

## 4. Results

Path returned by `getPathForFile` for each case, on every route the
case used (preload listener, bridge, and the main process's copy): `=`
means equal to the path sent; `n/a` means the case did not run there.
Each cell holds in every run listed in section 3.

| Case | macOS 27 | Ubuntu 24.04 | Ubuntu 26.04 | Windows Server 2025 |
|------|----------|--------------|--------------|---------------------|
| directory | = | = | = | = |
| nested-directory | = | = | = | = |
| inner-directory | = | = | = | = |
| empty-directory | = | = | = | = |
| unicode-spaces-directory | = | = | = | = |
| single-file | = | = | = | = |
| two-directories (both) | = | = | = | = |
| missing-path | = | = | = | = |
| unreadable-directory | = | = | = | n/a |
| new-file-in-page | `""` | `""` | `""` | `""` |
| setInputFiles-webkitdirectory | the two files' paths | same | same | same |

Sources: `$S/macos-run1.log`, `$S/macos-run2.log` (11 `DROP-RESULT`
lines each, 9 with every `match` true); `$S/ci-linux-run1.log`,
`$S/ci-linux2404-run2.log`, `$S/ci-linux2604-run2.log` (the same);
`$S/ci-windows-run1.log`, `$S/ci-windows-run2.log` (10 lines each, 8
with every `match` true; no unreadable case). `$S/check-routes.pl` over
those seven logs compared every path the bridge, the preload listener and
the main process recorded with the path sent: `ok=204 bad=0`; no message
came from anything but the main frame (`"fromMainFrame":false` 0 times in
each). `missing-path` counts as equal because the path came back; see
finding 5.

What the page sees for a dropped directory (`files[0].size`; `type` was
`""` and `webkitGetAsEntry().isDirectory` `true` everywhere):

| Case | macOS | Linux (both) | Windows |
|------|-------|--------------|---------|
| directory | 128 | 4096 | 0 |
| nested-directory, inner-directory, unicode-spaces-directory, two-directories (`two1`) | 96 | 4096 | 0 |
| empty-directory, unreadable-directory | 64 | 4096 | 0 (no unreadable case) |
| missing-path (entry `null`) | 0 | 0 | 0 |

The `directory` case on macOS, run 1 (`$S/macos-run1.log`), verbatim:

```text
DROP-RESULT {"case":"directory","sent":["$FIX/dir"],"expectDir":[true],"page":{"via":"drop","types":["Files"],"items":[{"kind":"file","type":"","entry":{"isDirectory":true,"isFile":false,"name":"dir","fullPath":"/dir"}}],"files":[{"name":"dir","size":128,"type":""}],"bridge":[{"name":"dir","isFile":true,"path":"$FIX/dir","error":null}]},"main":[{"fromMainFrame":true,"msg":{"via":"preload-listener","results":[{"name":"dir","isFile":true,"path":"$FIX/dir","error":null}]}},{"fromMainFrame":true,"msg":{"via":"bridge","results":[{"name":"dir","isFile":true,"path":"$FIX/dir","error":null}]}}],"match":[true]}
```

The same case on Windows, run 2 (`$S/ci-windows-run2.log`, job
148557398510), path part: `"bridge":[{"name":"dir","isFile":true,
"path":"$FIX\\dir","error":null}]`, `"size":0`, `"match":[true]`.

The page-built `File`, every OS:

```text
DROP-RESULT {"case":"new-file-in-page","bridge":[{"name":"synthetic.txt","isFile":true,"path":"","error":null}],"main":[{"fromMainFrame":true,"msg":{"via":"bridge","results":[{"name":"synthetic.txt","isFile":true,"path":"","error":null}]}}]}
```

Environment lines (`DROP-ENV`), macOS and Windows; Linux prints
`"rendererMetrics":[{"type":"Tab"}]`, since Electron documents
`sandboxed` for macOS and Windows only:

```text
DROP-ENV {"platform":"darwin-arm64","versions":{"electron":"45.6.2","chrome":"156.0.8078.129","node":"24.23.0"},"webPreferences":{"sandbox":true,"contextIsolation":true,"nodeIntegration":false},"rendererMetrics":[{"type":"Tab","sandboxed":true}]}
DROP-ENV {"platform":"win32-x64","versions":{"electron":"45.6.2","chrome":"156.0.8078.129","node":"24.23.0"},"webPreferences":{"sandbox":true,"contextIsolation":true,"nodeIntegration":false},"rendererMetrics":[{"type":"Tab","sandboxed":true}]}
```

Linux sandbox (finding 8), `ubuntu-24.04`, run 2, first attempt
(`$S/ci-linux2404-run2.log`, job 148557397688; the same message on
`ubuntu-26.04`, job 148557398459, from process 2409); the runner path is
shortened to `<spike>`:

```text
apparmor_restrict_unprivileged_userns=1
-rwxr-xr-x 1 runner runner 15216 Jan  1  1980 node_modules/electron/dist/chrome-sandbox
  pw:browser [pid=2623][err] [2623:1209/183251.951340:FATAL:sandbox/linux/suid/client/setuid_sandbox_host.cc:172] The SUID sandbox helper binary was found, but is not configured correctly. Rather than run without sandboxing I'm aborting now. You need to make sure that <spike>/node_modules/electron/dist/chrome-sandbox is owned by root and has mode 4755. +284ms
    Error: Process failed to launch!
```

After `chown root:root` and `chmod 4755` (`-rwsr-xr-x 1 root root`), the
second attempt passed on both images (`1 passed`).

CDP and the OS drag (finding 7), from the Chromium source at tag
156.0.8078.129, read in the browser:

- `content/browser/devtools/protocol/input_handler.cc`,
  `InputHandler::DispatchDragEvent`: refuses file data with "Not allowed"
  when the client lacks file access; otherwise
  `OnWidgetForDispatchDragEvent` builds `DropData` from the protocol's
  `files` (`drop_data.filenames.emplace_back(...)`), calls
  `widget_host->FilterDropData`, and for `drop` calls
  `widget_host->DragTargetDrop(*drop_data, point, point,
  event_modifiers, base::DoNothing())`.
- `content/browser/renderer_host/render_widget_host_impl.cc`,
  `RenderWidgetHostImpl::DragTargetDrop`: copies the data,
  `GrantFileAccessFromDropData(&drop_data_with_permissions)`, and sends
  `DropDataToDragData(...)` to the renderer's frame widget.
- `content/browser/web_contents/web_contents_view_aura.cc` (Windows,
  Linux): `OnDragEntered` calls `PrepareDropData(drop_data.get(),
  event.data())`, which takes `data.GetFilenames()` from the OS's
  `ui::OSExchangeData` into `drop_data->filenames`; the drop calls
  `drop_context.target_rwh.get()->DragTargetDrop(...)`.

So both routes meet at `DragTargetDrop`, where the file-access grant
and the renderer's drag data are made; CDP replaces `PrepareDropData`'s
reading of the OS data. The macOS view (`web_drag_dest_mac`) was not
read; that it also ends in `DragTargetDrop` is inferred.

## 5. Proposed RFC text

For mission 7141-63 (RFC-0001 owner). Each passage: the current text of
RFC-0001 v1.14 on `main` (commit `a6cf8b4`), then the text proposed. v1.0
of this note quoted v1.11; v1.12 split REQ-UI-015 into 015 and 065 and
REQ-SEC-015 into 015, 026 to 028 and 401, which changed the second
test-plan row and the data-flow paragraph below.

**RFC-0001, "Unresolved questions", first bullet.** Current (unchanged
since v1.11):

```text
- Does `webUtils.getPathForFile` return a dropped directory's path? Suggested
  answer: the spike gates REQ-UI-001. If it does not, D7141-005 needs a
  decision, because the dialog alone does not meet it.
```

Proposed:

```text
- Does `webUtils.getPathForFile` return a dropped directory's path?
  Answered by [spike 7141-65](../docs/research/7141-65-drop-path.md): yes.
  In Electron 45.6.2, sandboxed and context-isolated, it returned each
  dropped directory's path on macOS, Ubuntu 24.04 and 26.04 and Windows
  Server 2025, for CDP drops that reach Chromium's own drop handling, and
  `""` for a page-built `File`. A dropped path that does not exist, or an
  unreadable folder, resolves too, so the main process checks each path
  (REQ-UI-015, 065). Open until the manual drag per OS (test plan) is
  recorded: the OS's own drag data, which CDP does not exercise.
```

**RFC-0001, "Test plan", first row.** Current (unchanged since v1.11):

```text
| Spike before acceptance: `webUtils.getPathForFile` on a dropped directory on three OSes | REQ-UI-001 (gate) |
```

Proposed:

```text
| Spike 7141-65 (drop path): `webUtils.getPathForFile` returned dropped directories' paths through CDP drops on macOS, Ubuntu and Windows; a manual drag per OS before release (next row) | REQ-UI-001 (gate, passed for CDP drops) |
```

**RFC-0001, "Test plan", second row.** Current:

```text
| Integration: Playwright `setInputFiles` on a hidden `webkitdirectory` input feeds disk-backed `File`s to the preload resolver; a DOM test proves the drop handler forwards to the same function; one manual drag per OS recorded in the validation report; the dialog path; a file, an empty and an unreadable folder | REQ-UI-001, 013, 015, 065 |
```

Proposed:

```text
| E2E through Playwright on the three OSes: CDP `Input.dispatchDragEvent` drops of a folder, two folders, a file, an empty, an unreadable and a missing folder reach the preload's drop API, which resolves each with `webUtils.getPathForFile`; a page-built `new File()` gets no token; one manual drag per OS recorded in the validation report; the dialog path | REQ-UI-001, 013, 015, 065, REQ-SEC-015, 026, 401 |
```

Reason: `setInputFiles` on a `webkitdirectory` input gives the files
inside a folder, never the folder (finding 6), so it does not test the
drop path; CDP drops do, on every OS in CI (findings 2, 7). The RFC's
IPC E2E row already says "a synthetic `new File()` gets no token"
(REQ-SEC-015, 401), as v1.11 did; this row repeats it for the drop API.

**RFC-0001, Design, "Components", the data-flow paragraph.** Current:

```text
Data flow: the preload resolves dropped `File` objects to paths and sends
them on the drop-resolution channel, the one channel that takes raw paths;
the main process answers with single-use tokens (REQ-SEC-007, 015, 023,
024, 026, 027), and every other request carries tokens, never paths. The
main process cannot tell preload code from main-world code in the same
frame, so the guarantee rests on context isolation and on no bridge
function taking a path string.
```

Proposed (one sentence added):

```text
Data flow: the preload resolves dropped `File` objects to paths and sends
them on the drop-resolution channel, the one channel that takes raw paths;
the main process answers with single-use tokens (REQ-SEC-007, 015, 023,
024, 026, 027), and every other request carries tokens, never paths. The
main process cannot tell preload code from main-world code in the same
frame, so the guarantee rests on context isolation and on no bridge
function taking a path string. A dropped path that no longer exists, or a
folder that cannot be read, still resolves, so the main process checks
each path before it issues a token (REQ-UI-015, 065).
```

Not proposed here, for the owners of RFC-0008 (mission 7141-62) and the
`e2e` job: with `chromiumSandbox: true` (REQ-SEC-001), Linux E2E jobs on
GitHub's Ubuntu images need `chrome-sandbox` root-owned with mode 4755
before Electron starts (finding 8), and Linux packages must install it
that way. A test that disabled the sandbox instead would test a
configuration users never get.

## 6. Downloads

- The 7141-65 spike kit at the versions and SHA-256 in its kit file
  (`7141-65-spikes-kit.md`, "Versions", in mission 7141-65's scratch; not
  committed), installed by `npm ci` from the kit lockfile on macOS and on
  each runner; locally "added 59 packages", on the runners "added 58
  packages", "found 0 vulnerabilities" each.
- `electron-v45.6.2-darwin-arm64.zip` from GitHub Releases through
  Electron's `install.js`, into `$S/electron-cache`, 2026-12-09:
  SHA-256 `6b09fcc666a880fa5431730b71c7cf4c8149b02603c025c2e827bc6f8a54f50d`,
  the value in the kit file. The runners fetched the linux-x64 and
  win32-x64 zips the same way; `install.js` checks each against
  `checksums.json` (kit file).
- Nothing else.

## 7. Not run

- A drag by hand from Finder, Explorer, GNOME Files or another file
  manager, on any OS (RFC-0001 test plan: "one manual drag per OS"):
  waits for the commander's machines.
- Windows 11 desktop: the runner is Windows Server 2025.
- Linux on arm64, Windows on arm64, Wayland (the Linux runs used Xvfb).
- Electron 46.
- The macOS `web_drag_dest_mac` source path (finding 7 is inferred for
  macOS).
- The product's preload API, tokens and path checks (REQ-SEC-007, 015,
  REQ-UI-015): the probe returns raw paths to the page.
- Symbolic links, network shares, removable media and paths longer than
  260 characters on Windows.
- The Linux sandbox through unprivileged user namespaces in place of the
  SUID helper (`kernel.apparmor_restrict_unprivileged_userns` stayed 1).

## 8. Sources

Read in the browser (chrome-devtools MCP), 2026-12-09:

- <https://www.electronjs.org/docs/latest/api/web-utils> (the latest
  line; the site offered no 45.x page): `getPathForFile` "Returns
  `string` - The file system path that this File object points to. In
  the case where the object passed in is not a File object an exception
  is thrown. In the case where the File object passed in was constructed
  in JS and is not backed by a file on disk an empty string is returned."
- <https://www.electronjs.org/docs/latest/tutorial/sandbox>: a sandboxed
  preload's `require` loads "the renderer process modules:
  contextBridge, crashReporter, ipcRenderer, nativeImage, webFrame and
  webUtils."
- <https://www.electronjs.org/docs/latest/api/structures/process-metric>:
  `sandboxed` is "macOS Windows".
- <https://chromedevtools.github.io/devtools-protocol/tot/Input/>
  (tip of tree): `Input.dispatchDragEvent` (experimental) "Dispatches a
  drag event into the page", `type` one of `dragEnter`, `dragOver`,
  `drop`, `dragCancel`; `Input.DragData.files`: "List of filenames that
  should be included when dropping".
- Chromium source at tag 156.0.8078.129 on
  `chromium.googlesource.com`:
  `content/browser/devtools/protocol/input_handler.cc`,
  `content/browser/renderer_host/render_widget_host_impl.cc`,
  `content/browser/web_contents/web_contents_view_aura.cc`,
  `docs/linux/suid_sandbox_development.md` (marked "mostly out-of-date";
  its `chown root:root` and `chmod 4755` steps are the ones used here).
- Playwright record
  ([playwright.md](../engineering/tool-evaluations/playwright.md)),
  "Fit with viewsesh" and "REQ-UI-001 evidence": the earlier macOS-only
  evidence that `setInputFiles` files resolve, which this spike repeats
  on every OS.

Runs and logs:

- <https://github.com/nobul-tech/viewsesh/actions/runs/48374744356>
- <https://github.com/nobul-tech/viewsesh/actions/runs/48375055838>
- Local logs and job logs in `$S` (not committed): `macos-run1.log`,
  `macos-run2.log`, `ci-linux-run1.log`, `ci-windows-run1.log`,
  `ci-linux2404-run2.log`, `ci-linux2604-run2.log`, `ci-windows-run2.log`,
  `setup-local.log`.

## Verification (4647-8-rv-drop, v1.0)

v1.0 (2026-12-09), reviewer 4647-8-rv-drop of mission 7141-65-spikes: an
independent check of this note's v1.0 against its run evidence. The
author's working notes and report were not read. The note's v1.1 made the
fixes listed here.

### Method

- Run metadata from `gh run view`, and the five job logs from the GitHub
  API (`actions/jobs/<id>/logs`), fetched 2026-12-09T22:20Z; each job log
  was byte for byte the author's saved copy. The two macOS logs and
  `setup-local.log` were read in the author's scratch directory.
- A reviewer script parsed every `DROP-RESULT` and `DROP-ENV` line of the
  seven logs and compared each path on each route with the path sent:
  204 equal, 0 different, and no message from a frame other than the
  main frame. A second script matched each quoted output line in section
  4 against the logs.
- Spike code read at `b0280cf` and the workflow at `6ad1264` on the spike
  branch; the spike's `package.json`, `package-lock.json` and `.npmrc`
  have the same SHA-256 as the kit's.
- The Chromium source files at tag 156.0.8078.129 and the web pages of
  section 8 were read in the browser (chrome-devtools MCP) on 2026-12-09,
  and each quote matched the page text; the Playwright record was read on
  `main`.
- RFC-0001 read on `main` at `a6cf8b4` (v1.14), and at `d505f5d` (v1.11)
  for the text v1.0 quoted.

Result: confirmed=43 refuted=3 unverifiable=2 (48 claims).

### Refuted and unverifiable claims

| # | Section | Claim checked | Verdict | What the evidence shows; fix |
|---|---------|---------------|---------|------------------------------|
| V1 | 1, finding 5 | "the renderer cannot tell REQ-UI-015's cases apart" | refuted (overstated) | In every run the page saw `isFile: true` and type `text/plain` for the dropped file and a `null` entry for the missing path; only an empty or unreadable folder looked like a readable one. Narrowed to that; the conclusion, that the main process checks each path, stands |
| V2 | 4, Linux sandbox | the `FATAL` line is quoted as logged, but for the shortened path | refuted | The logged line starts with two spaces and ends with ` +284ms` (Playwright's debug timer); both restored |
| V3 | 4, Linux sandbox | "the same line on `ubuntu-26.04`" | refuted | Job 148557398459 logs the same message from process 2409 at `183243.735200`, not process 2623 at `183251.951340`; now "the same message" |
| V4 | 4, CDP and the OS drag | the macOS view also ends in `DragTargetDrop` | unverifiable | Marked inferred by the author; `web_drag_dest_mac` was not read in this review either |
| V5 | 8 | the Electron site "offered no 45.x page" | unverifiable | Not checked; the quoted text matched the `latest` pages |

Also clarified, not refuted: the per-log counts in section 4 now say how
many lines each log holds and how many have every `match` true.

### RFC-0001 passages (section 5)

All four "Current" quotes matched v1.11 word for word. On `main` (v1.14):

- "Unresolved questions", first bullet, and the test plan's first row:
  unchanged. The proposed bullet now cites REQ-UI-015 and 065.
- The test plan's integration row: v1.12 added REQ-UI-065. Current text
  replaced; the proposed row adds REQ-UI-065 and, for the split
  REQ-SEC-015, REQ-SEC-026 (resolve each `File`) and 401 (discard an
  empty result). Its "a page-built `new File()` gets no token" is already
  in the RFC's IPC E2E row, as it was in v1.11; the note now says so.
- The data-flow paragraph: v1.12 cites REQ-SEC-007, 015, 023, 024, 026
  and 027 and adds two sentences on context isolation. Current text
  replaced; the proposed sentence is appended to it, citing REQ-UI-015
  and 065.
- Finding 4 and section 3 cite REQ-SEC-015 as v1.11 wrote it; a `Since`
  marker at each names REQ-SEC-401.

Verdict: publish. Every finding stands on the logs, the spike code and
the source read; the three refuted claims were wording, not results.
