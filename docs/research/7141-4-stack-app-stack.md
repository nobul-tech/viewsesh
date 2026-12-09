# viewsesh application stack: research and recommendation

Recommends the viewsesh application stack for RFC-0001 (architecture), with
the version, probe and tool-evaluation evidence behind each choice.

- Document: research note
- Version: v1.2 (2026-12-09): errata markers on the cause in Verification
  claim 6 (4305-5-errata-b, for mission 7141-46-followups). v1.1
  (2026-12-08): errata markers (7141-18). v1.0 (2026-12-08): first version.
- Author: mission 7141-4-stack (delegate of session commander 7141)
- Scope: desktop shell, UI framework, storage engine and on-disk layout, test
  frameworks, build and packaging tool, tool evaluation of each recommended
  tool, current versions. Not in scope: CI pipelines, repository governance,
  release automation (mission 7141-5).
- Evidence: every version and claim below cites the page read (in a real
  browser through the Chrome DevTools MCP), an `npm view` / `gh api` /
  `api.npmjs.org` query, or a local probe run on 2026-12-08 on macOS arm64.
  Where something was not verified it says so.

## 1. Summary

| Decision | Recommendation | Main reason |
|---|---|---|
| Desktop shell | **Electron 45** (move to 46 after it ships stable, projected 2027-01-05) | Same Chromium engine and version on macOS, Windows and Linux; built-in page capture and PDF export; Node built in, so the TypeScript core runs unchanged |
| UI framework | **React 19.3** with **@tanstack/react-virtual 3** for long sessions | Largest contributor pool; TSX works with TypeScript 7 today, Svelte editor tooling does not yet |
| Storage | **One SQLite database through the built-in `node:sqlite`** (no native module), line-level content-addressed blobs compressed with Brotli, contentless FTS5 index | Verified: Electron 45.6.1 exposes `node:sqlite` with FTS5; byte-exact reconstruction of originals; 56% dedup on the seed corpus |
| HTML export | One self-contained file: viewer code + one JSON copy of the data, rendered at view time | Content is stored once in the file, never twice (data plus pre-rendered markup) |
| Build and packaging | **Electron Forge 8** with `@electron-forge/plugin-vite` (official Electron org) | Official tool recommended in the Electron docs; needs npm `overrides` to clear transitive advisories (section 6.3) |
| Bundler | **Vite 8.4** (via Forge's Vite plugin) | Official, very high adoption |
| Unit and integration tests | **Vitest 5.1** (core runs in plain Node, no Electron needed) | Shares Vite config; no browser-mode or UI server needed |
| End-to-end tests | **Playwright 1.65** `_electron` (experimental API) | Drives the real app, takes screenshots |
| Language | **TypeScript 7.0** `strict` (`tsc --noEmit` for type checks) | Commander's TypeScript-over-JS default; note TS 7 ships no compiler API yet |

Assumption A1 ("Electron gives pixel-consistent rendering across OSes; Tauri
does not") is **partly falsified**: Electron gives the same engine and version
everywhere, but pixels still differ by OS font stack, GPU and display scale
(section 3.3). Assumption A2 ("Electron's bundled Node supports `node:sqlite`
with FTS5") is **verified** on macOS arm64 (section 5.1); Windows and Linux
remain to be verified in CI.

## 2. Current stable versions (objective 4, as of 2026-12-08)

| Component | Current stable | Released | Source read |
|---|---|---|---|
| Electron | **45.6.2** ("Latest Stable"); npm `latest` was still **45.6.1** at 17:36Z | 2026-12-08 (45.6.1: 2026-12-03) | <https://releases.electronjs.org/release/v45.6.2>; <https://releases.electronjs.org/>; `npm view electron dist-tags` |
| Electron's Chromium | **156.0.8078.129** | (with 45.6.2 and 45.6.1) | <https://releases.electronjs.org/release/v45.6.2> |
| Electron's Node.js | **24.23.0** | (with 45.6.2 and 45.6.1) | same page; confirmed at runtime by `process.versions.node` in 45.6.1 |
| Electron's V8 | 15.6.75.95-electron.23d08d86105e8756 | | same page |
| Vite | **v8.4.2** ("Latest") | 2026-12-08 | <https://github.com/vitejs/vite/releases> |
| Vitest | **v5.1.2** ("Latest"; v5.2.0-beta.1 is a pre-release) | 2026-11-25 | <https://github.com/vitest-dev/vitest/releases> |
| Playwright | **v1.65.2** ("Latest") | 2026-12-01 | <https://github.com/microsoft/playwright/releases> |
| TypeScript | **7.0.2** ("Latest"; 7.1.1 RC is a pre-release) | GitHub release 2026-08-20; npm publish 2026-07-08 | <https://github.com/microsoft/TypeScript/releases>; <https://devblogs.microsoft.com/typescript/announcing-typescript-7-0/> |
| React (chosen UI framework) | **19.3.1** (react.dev: "Latest version: 19.3", lists v19.3.0 of September 9, 2026; GitHub latest release v19.3.1) | 2026-10-14 | <https://react.dev/versions>; `gh api repos/facebook/react/releases/latest`; `npm view react` |
| @tanstack/react-virtual | 3.14.32 | 2026-12-03 | `npm view @tanstack/react-virtual` |
| Electron Forge | 8.0.1 | 2026-09-29 | `npm view @electron-forge/cli`; `gh api repos/electron/forge/releases/latest` |

Electron support window (<https://releases.electronjs.org/schedule>, read
2026-12-08): 45.0.0 stable Oct 20, 2026, end of life "Apr 27, 2027†"; 46.0.0
beta Dec 7, 2026, stable "Jan 5, 2027†" with "M160" and "v26.14.0" (dates
marked † on the page are read here as projected, not yet reached). The
releases page lists three stable branches (45, 44, 43).

## 3. Desktop shell (objective 1)

### 3.1 Options compared

| | Electron 45 | Tauri 2 | Local web server + user's browser |
|---|---|---|---|
| Rendering engine | Bundled Chromium 156, same on all three OSes | WebView2 (Chromium) on Windows, WKWebView (WebKit) on macOS, WebKitGTK on Linux | Whatever browser the user has |
| Engine version control | Pinned by the app | Windows: "WebView2 can update itself"; macOS: "updated with the regular OS updates" | None |
| Page capture to PNG | `webContents.capturePage([rect, opts])` returns a `NativeImage` | Not found in the Tauri pages read; not verified | Browser's own tools only |
| PDF export | `webContents.printToPDF(options)` with header/footer templates | Not verified | Browser print dialog |
| Drag and drop of a folder to a path | `webUtils.getPathForFile(file)` (preload, renderer) | Not evaluated | No file-system path (browser sandbox) |
| Language of the shell | TypeScript/Node (same as core) | Rust plus TypeScript | TypeScript |
| Size | "most apps are >100MB" (Electron docs) | Small (uses system webview) | Smallest |

Sources:

- Tauri engine per OS, quoted from
  <https://v2.tauri.app/reference/webview-versions/>: "Tauri uses WebView2
  which is based on Microsoft Edge and therefore Chromium. WebView2 can
  update itself" and "Tauri uses WebKit on macOS (through WKWebView) and
  Linux (through webkit2gtk)" and, for macOS, "It is considered a core
  component and is therefore updated with the regular OS updates."
- Electron rationale, quoted from
  <https://www.electronjs.org/docs/latest/why-electron>: "Electron delivers
  the best experience on all target platforms (macOS, Windows, Linux) by
  bundling the latest version of Chromium, V8, and Node.js directly with the
  application binary" and "When using an operating system's built-in web
  view, you're limited by the browser version included in the oldest
  operating system version you need to support."
- Capture and PDF APIs:
  <https://www.electronjs.org/docs/latest/api/web-contents>.
- Folder paths: <https://www.electronjs.org/docs/latest/api/web-utils>.

### 3.2 Recommendation: Electron

The commander's own preference ("I am thikning Electron for the UI but I defer
to you") holds up on the evidence:

1. **Screenshots for legal use** need one rendering engine at one version on
   every OS. Tauri renders with three different engines (Blink on Windows,
   WebKit on macOS and Linux) whose versions follow the OS, so the same
   session would lay out differently per machine. (Erratum v1.1: three
   platform webviews from two engine families, Chromium-based WebView2 on
   Windows and WebKit on macOS and Linux, not three engines; the conclusion
   stands; see Verification claim 18.) Electron pins one Chromium.
2. **The app can export evidence itself**: `capturePage` (visible area to
   PNG) and `printToPDF` (full document, with `headerTemplate` and
   `footerTemplate` that accept `date`, `title`, `url`, `pageNumber` and
   `totalPages` classes) are built in.
3. **One language and one core**: Electron's main process is Node 24.23.0, so
   the shared TypeScript core (parsers, store, dedup) runs unchanged in the
   CLI (plain Node) and the app, and its storage needs no native module
   (section 5.1).
4. **Drag and drop**: `webUtils.getPathForFile(file)` returns the file-system
   path of a dropped `File` from the preload script. The docs do not say
   whether a dropped **directory** yields its path; this needs a spike
   (open question Q5). A "Choose folder" button using Electron's open dialog
   is the fallback either way.

Rejected: **Tauri** (three engines, Rust second language) (Erratum v1.1:
three webviews from two engine families; see Verification claim 18);
**local web server + browser** (no engine control, no file-system paths
from drag and drop; it stays useful as the static HTML export viewer,
section 5.5).

### 3.3 What "consistent screenshots" can and cannot mean (A1)

Same engine does not mean same pixels. Playwright's documentation, which
exists to compare screenshots, warns: "Browser rendering can vary based on the
host OS, version, settings, hardware, power source (battery vs. power
adapter), headless mode, and other factors. For consistent screenshots, run
tests in the same environment where the baseline screenshots were generated."
(<https://playwright.dev/docs/test-snapshots>). So A1 is partly falsified:
Electron removes engine and version differences, not font rasterization, GPU
and display-scale differences.

Mitigations to put in RFC-0001 (each still to be proven by a cross-OS
screenshot test in CI):

- Bundle the UI and monospace fonts with the app (WOFF2, OFL-licensed;
  candidates to evaluate: Inter, JetBrains Mono, IBM Plex) and never fall
  back to system fonts. Font candidates were not evaluated in this mission.
- Export through a dedicated hidden export window with a fixed CSS width,
  zoom factor 1 and fixed device scale factor, not through the user's
  window.
- Treat the **data** as the evidence and the image as a rendering of it:
  every export carries, in a visible footer and a JSON sidecar, the session
  id, the SHA-256 of each source file, the line range, the viewsesh version,
  the Electron/Chromium version and the UTC export time, so any party can
  re-render and compare.

### 3.4 "Can be screenshotted" (brief ambiguity: both readings covered)

- **(a) A clean UI a person can screenshot**: one session per view, every line
  with a visible metadata gutter (timestamp UTC, line number, source file
  short hash, role, model, tool), stable light theme for exports, no
  animation.
- **(b) The app exports by itself**:
  - visible area: `webContents.capturePage()` to PNG;
  - a whole session or a selected range: render the range in the export
    window **without virtualization** and call `printToPDF` with provenance
    in the header and footer (`displayHeaderFooter`, `headerTemplate`,
    `footerTemplate`), `printBackground: true`, a fixed `pageSize`; very
    long sessions export in page-range chunks;
  - a single tall PNG of a range: Chrome DevTools Protocol
    `Page.captureScreenshot` with `captureBeyondViewport` through
    `webContents.debugger` is a candidate; **not verified** in Electron 45.

Virtualized lists only keep visible rows in the DOM, so the export path must
not reuse the virtualized view; this is a design constraint, not a defect.

### 3.5 Electron hardening (feeds RFC-0001)

From the Electron security checklist
(<https://www.electronjs.org/docs/latest/tutorial/security>), the items that
apply to an offline viewer: "Enable context isolation in all renderers",
"Enable process sandboxing", "Define a Content-Security-Policy and use
restrictive rules (i.e. script-src 'self')", "Disable or limit navigation",
"Disable or limit creation of new windows", "Do not use shell.openExternal
with untrusted content", "Validate the sender of all IPC messages", "Avoid
usage of the file:// protocol and prefer usage of custom protocols", "Check
which fuses you can change". Transcript content is untrusted input (it holds
arbitrary model output and tool results): render it as text, never as HTML.

Fuse caveat for E2E tests: Playwright's Electron page says "Ensure that
nodeCliInspect (FuseV1Options.EnableNodeCliInspectArguments) fuse is not set
to false" (<https://playwright.dev/docs/api/class-electron>). The release build
can flip that fuse; E2E tests then run against an unfused test build of the
same commit.

## 4. UI framework

| | React 19.3 | Svelte 5.60 | Solid 2.0 | Lit 3.3 |
|---|---|---|---|---|
| Weekly npm downloads (2026-12-01..07) | 291,185,175 | 11,297,223 | 14,003,051 | 11,110,339 |
| GitHub stars | 252,531 | 90,338 | 37,119 | 21,922 |
| npm maintainers | 2 (org accounts) | 3 | 1 (`ryansolid`) | 8 |
| Latest release | 19.3.1, 2026-10-14 | 5.60.2, 2026-12-04 | 2.0.5, 2026-12-06 | 3.3.3, 2026-05-14 |
| Virtualizer | @tanstack/react-virtual (50,142,110/week) | TanStack Virtual adapter (not verified) | TanStack Virtual adapter (not verified) | @lit-labs/virtualizer (labs; not verified) |
| TypeScript 7 editor support | Yes (TSX) | **No, needs TS 6** | Not listed as needing TS 6 | Not listed as needing TS 6 |

Sources: `npm view`, `api.npmjs.org/downloads/point/last-week/<pkg>`,
`gh api repos/<owner>/<repo>` (all run 2026-12-08). TypeScript 7 note, quoted
from <https://devblogs.microsoft.com/typescript/announcing-typescript-7-0/>:
"Projects using Vue, MDX, Astro, Svelte, and others will need to continue
using TypeScript 6.0 for now."

**Recommendation: React 19 + @tanstack/react-virtual.** Reasons: the largest
contributor pool for an open-source project; TSX type-checks with
TypeScript 7 today; TanStack Virtual is headless (we own the markup, which
keeps screenshots under our control; its handling of variable row heights
for very long rows was not tested here, see the spike below). React
Server Components are not used (the app is client-only), so React's recent
advisories, all in Server Components or Server Functions (section 6.2), do
not apply; `npm audit` on the stack is clean (section 6.3). Runner-up: Svelte
5 (smaller runtime), held back only by the TypeScript 7 editor gap.

Lists of 100k lines: only the virtualizer keeps DOM size bounded; rows are
fetched from SQLite in pages by `seq` range over IPC. This design was not
load-tested in this mission (a spike for RFC-0001: 100k synthetic rows,
scroll and search latency).

## 5. Storage engine and on-disk layout (objective 2)

The commander: "it should keep its own copy of transcript sessions either in
some format, either html or json or sqlite, whatever makes the most sense.
ideally it doesn't duplicate the content when rendering in HTML for space
efficiency".

### 5.1 Engine: SQLite through built-in `node:sqlite` (A2 verified)

Probe (`probe-sqlite.cjs`, run in the Electron 45.6.1 main process and with
`ELECTRON_RUN_AS_NODE=1`, macOS arm64, 2026-12-08):

| Check | Electron 45.6.1 (Node 24.23.0, Chromium 156.0.8078.129) | Local Node 26.3.1 |
|---|---|---|
| `require('node:sqlite')` | works, no flag | works, no flag |
| `sqlite_version()` | 3.54.1 | 3.53.2 |
| compile options | `ENABLE_FTS5`, `ENABLE_FTS3`, `ENABLE_RTREE`, `ENABLE_SESSION`, `ENABLE_DBSTAT_VTAB`, `ENABLE_MATH_FUNCTIONS` | same |
| FTS5 `MATCH`, `bm25()`, `snippet()` | work | work |
| FTS5 `trigram` tokenizer | works | works |
| JSON (`json_extract`) and JSONB (`jsonb()`) | work | work |
| WAL journal mode on a file | works | works |
| `node:zlib` zstd round trip | works | works |
| `node:crypto` SHA-256 | works; BLAKE3 not in `getHashes()` | same |

Stability: the Node 24 docs mark `node:sqlite` "Stability: 1.2 - Release
candidate", with history "v24.15.0 SQLite is now a release candidate" and
"v23.4.0, v22.13.0 SQLite is no longer behind --experimental-sqlite but still
experimental" (<https://nodejs.org/docs/latest-v24.x/api/sqlite.html>). A
release candidate is a yellow flag (API may still change); the core wraps it
behind one small `Store` module so a swap stays local.

Why not better-sqlite3 (13.2.0, MIT, 18,664,370 downloads/week): it is a
native addon, so every Electron upgrade needs a rebuild against Electron's
ABI and every install runs native build scripts; its npm package has one
maintainer (`joshuawise`). The built-in module covers the need: the
commander's "standard library over third-party when the gap is small" rule
decides it. Observation: npm 11.16.0 on this machine has
`allow-scripts = [""]`, and `npm install electron` did not run Electron's
postinstall (the binary was missing until `install.js` was run by hand);
avoiding native modules avoids more of this. (Erratum v1.1:
`allow-scripts = [""]` is npm 11.16.0's built-in default, not a setting on
this machine, so every contributor and CI runner on npm 11.16 skips
Electron's postinstall; see Verification claim 6.) (Erratum v1.2:
Electron 42 and later, 45.6.1 included, declare no install script, so
there was no postinstall to skip and `allow-scripts` does not explain the
missing binary: Electron downloads it at the first run of its `electron`
or `install-electron` command, or at the first `require('electron')`; see
the [Electron record](../engineering/tool-evaluations/electron.md),
"Provenance".)

Why not JSON or HTML files as the store: SQLite reads and writes small blobs
"35% faster" than individual files, and "a single SQLite database holding
10-kilobyte blobs uses about 20% less disk space than storing the blobs in
individual files" (<https://www.sqlite.org/fasterthanfs.html>); one file is one
unit to hash, back up and hand over; FTS5 gives search without a second
engine.

### 5.2 Seed corpus measurements (numbers only, no content)

Run on the commander's Claude Code session archive (the seed corpus),
2026-12-08 (`probe-corpus.mjs`, `probe-perline.mjs`):

| Measure | Value |
|---|---|
| Files | 1,642 (1,641 `.jsonl`) |
| Total size | 4,598,046,950 bytes (4.6 GB) |
| Largest files | 32.1 MB, 31.8 MB, 31.6 MB, 20.5 MB, 20.0 MB |
| JSONL lines | 883,553 |
| Unique lines (SHA-256) | 407,181 |
| Bytes after line-level dedup | 2,009,117,488 (**56.3% saved**) |
| Largest single line | 2,118,379 bytes |
| Line size p50 / p90 / p99 (sampled) | 1,688 / 8,256 / 70,553 bytes |
| Whole-file compression (40 largest files) | gzip 3.34x, Brotli q5 7.39x, zstd default 6.56x |
| Per-line compression of unique lines (sample of 66 files) | Brotli q5 2.99x, zstd 2.75x, deflate 2.69x |
| Same lines packed in 1 MiB groups | Brotli q5 6.68x, zstd 6.13x |

Estimate for the corpus: 4.6 GB raw becomes about 0.67 GB with line dedup
plus per-line Brotli (2.01 GB / 2.99), or about 0.30 GB with packed groups
(2.01 GB / 6.68), before indexes.

### 5.3 Layout

One directory, the **library**, holding:

```text
<library>/
  viewsesh.db        SQLite, WAL mode: the canonical copy of every ingested source
  viewsesh.db-wal    (SQLite)
  exports/           PNG, PDF and HTML exports, each with a .json provenance sidecar
```

Default location: `path.join(app.getPath('userData'), 'library')` for the app
and the same computed path for the CLI, overridable by a setting and a
`VIEWSESH_HOME` environment variable. Electron's docs warn about this
directory: "it is not recommended to write large files here because some
environments may backup this directory to cloud storage" and recommend a
subdirectory "to avoid naming conflicts with Chromium's own subdirectories"
(<https://www.electronjs.org/docs/latest/api/app>); hence open question Q2.

Illustrative v1 schema (validated: DDL runs, and a byte-exact round trip of a
synthetic file with a repeated line, a CRLF line and no final newline passes,
in Electron 45.6.1's `node:sqlite`, `probe-schema.cjs`):

```sql
CREATE TABLE blob (                 -- content-addressed: one row per unique line (or whole file for non-line formats)
  sha256 TEXT PRIMARY KEY,          -- of the uncompressed bytes
  size   INTEGER NOT NULL,
  codec  TEXT NOT NULL CHECK (codec IN ('none', 'br')),
  data   BLOB NOT NULL
) STRICT;
CREATE TABLE source_file (          -- one row per unique source file content
  id INTEGER PRIMARY KEY, sha256 TEXT NOT NULL UNIQUE, size INTEGER NOT NULL,
  format TEXT NOT NULL, line_count INTEGER NOT NULL
) STRICT;
CREATE TABLE source_line (          -- file bytes = concat(blob(line_sha256) || eol) in line_no order
  file_id INTEGER NOT NULL REFERENCES source_file(id), line_no INTEGER NOT NULL,
  byte_offset INTEGER NOT NULL, line_sha256 TEXT NOT NULL REFERENCES blob(sha256),
  eol TEXT NOT NULL CHECK (eol IN ('', '\n', '\r\n')),
  PRIMARY KEY (file_id, line_no)
) STRICT, WITHOUT ROWID;
CREATE TABLE acquisition (          -- chain of custody: every time a file was seen, even if its bytes were already stored
  id INTEGER PRIMARY KEY, file_id INTEGER NOT NULL REFERENCES source_file(id),
  original_path TEXT NOT NULL, host TEXT, os_user TEXT, mtime_ms INTEGER,
  acquired_at TEXT NOT NULL, tool_version TEXT NOT NULL, method TEXT NOT NULL
) STRICT;
CREATE TABLE session (id INTEGER PRIMARY KEY, harness TEXT NOT NULL, native_id TEXT NOT NULL,
  UNIQUE (harness, native_id)) STRICT;
CREATE TABLE event (                -- normalized view; points back to the exact source line
  id INTEGER PRIMARY KEY, session_id INTEGER NOT NULL REFERENCES session(id),
  natural_key TEXT NOT NULL,        -- defined per parser (missions 7141-1/2/3)
  seq INTEGER NOT NULL, ts TEXT, kind TEXT NOT NULL, role TEXT,
  file_id INTEGER REFERENCES source_file(id), line_no INTEGER,
  line_sha256 TEXT REFERENCES blob(sha256), meta BLOB,   -- meta: SQLite JSONB
  UNIQUE (session_id, natural_key)
) STRICT;
CREATE VIRTUAL TABLE event_fts USING fts5(text, content='', contentless_delete=1,
  tokenize='unicode61 remove_diacritics 2');
```

Design points:

- **No content is stored twice.** Raw bytes live once in `blob`. The FTS5
  index is contentless: "A contentless FTS5 table is created by setting the
  "content" option to an empty string" and "Attempting to read any column
  value except the rowid from a contentless FTS5 table returns an SQL NULL
  value"; "As of version 3.43.0, also available are contentless-delete
  tables" (<https://www.sqlite.org/fts5.html>). Search snippets are built in
  TypeScript from the decompressed line. The probe confirmed the column reads
  back as `null` and that delete works.
- **Dedup at three levels**: identical file bytes (`source_file.sha256`),
  identical lines across files (`blob.sha256`; a session file that grew since
  the last ingest only adds its new lines), and identical sessions or events
  (`session (harness, native_id)`, `event (session_id, natural_key)`).
  Re-ingesting a folder is idempotent; each sighting is still recorded in
  `acquisition`.
- **Exact originals**: any source file is reconstructed byte for byte and its
  SHA-256 re-verified on export (`viewsesh export --original`). This is a
  first TDD test.
- **Non-line sources** (Cursor's SQLite `store.db`, other binary stores): the
  whole file is one blob (the original), and its extracted records become
  events with their own natural keys. The exact shape is for missions
  7141-2 and 7141-3.
- **Compression**: Brotli per line for v1. On the Node 24 zlib page the
  module is "Stability: 2 - Stable" and `brotliCompressSync` carries no
  stability marker ("Added in: v11.7.0, v10.16.0"), while the zstd functions
  are marked "Stability: 1 - Experimental", "Added in: v23.8.0, v22.15.0"
  (<https://nodejs.org/docs/latest-v24.x/api/zlib.html>).
  The `codec` column leaves room for a later `pack` codec (1 MiB groups,
  about 2.2x smaller again on the measurements above) if size matters.
- **Hash**: SHA-256 from `node:crypto` (standard library; BLAKE3 is not
  available there).
- **Ingest off the UI thread**: `node:sqlite` is synchronous ("All APIs
  exposed by this class execute synchronously"), so ingest and search run in
  an Electron utility process or worker, not in the renderer and not blocking
  the main process. Not prototyped in this mission.

### 5.4 Encryption at rest

`node:sqlite` has no built-in encryption: the
`new DatabaseSync(path[, options])` options on the Node 24 page are `open`,
`readOnly`, `enableForeignKeyConstraints`, `enableDoubleQuotedStringLiterals`,
`allowExtension`, `timeout`, `readBigInts`, `returnArrays`,
`allowBareNamedParameters`, `allowUnknownNamedParameters`, `defensive` and
`limits`, and the page contains neither "encrypt" nor "cipher"
(<https://nodejs.org/docs/latest-v24.x/api/sqlite.html>). The corpus may
hold confidential material, so this is open question Q3. (Since 2026-12-08:
answered by [D7141-028](../decisions.md); see Q3.) (Since 2026-12-09: the
description of the corpus made neutral by leak check 7141-27.)

Two of those options matter for ingest: `limits` exists "to prevent excessive
resource consumption when handling potentially malicious input" (use it when
opening third-party SQLite stores such as Cursor's), and `readOnly`. For
forensic soundness the ingester copies a third-party database file first and
opens the copy, so the original is never touched; whether a read-only open
can still create `-wal`/`-shm` files beside the original was not tested.

### 5.5 HTML export without duplication

The export is one self-contained `.html` file: the viewer bundle (inline JS
and CSS, the same React components) plus **one** JSON data block (events and
the raw lines they need), rendered in the browser when opened. The transcript
text appears once in the file, as data, never again as pre-rendered markup.
A PDF (section 3.4) covers consumers who need a fixed image. The HTML export
renders with the reader's browser, so it is a convenience copy, not the
evidence-grade rendering; it carries the same provenance block.

## 6. Tool evaluation (objective 3)

Criteria: `/tool-eval` skill and
`~/.aitools/reference/tool-evaluation-criteria.md` (hard blocks: unverified
publisher, repo inactive 2+ years, known security advisories, personal fork
when official exists, typosquatting; yellow flags: low adoption, sole
maintainer, no release in 12+ months, excessive permissions, no license,
archived). Data from `npm view` (17:36Z), `gh api repos/...` and
`api.npmjs.org` (17:41Z), all 2026-12-08. All recommended tools are open
source and free.

### 6.1 Recommended tools

| Tool | Version | License | Publisher / repo | Stars | Downloads / week | Last release | Hard blocks | Yellow flags |
|---|---|---|---|---|---|---|---|---|
| electron | 45.6.1 (npm) / 45.6.2 | MIT | electron org | 124,370 | 14,515,689 | 2026-12-08 (GitHub) | None: `npm audit` clean at 45.6.1 (section 6.3) | None |
| @electron-forge/cli + plugin-vite, plugin-fuses, makers | 8.0.1 | MIT | electron org (electron/forge) | 7,182 | 1,502,181 (cli) | 2026-09-29 | **Transitive advisories as resolved today** (section 6.3); cleared at lockfile level with `overrides` | plugin-vite "marked as experimental" |
| @electron/fuses | 2.1.3 | (not queried) | electron org | | | 2026-06-29 (npm modified) | None found by `npm audit` | License not queried |
| vite | 8.4.2 | MIT | vitejs org | 84,542 | 312,239,098 | 2026-12-08 | None: audit clean at 8.4.2 (past advisories are dev-server issues, patched) | None |
| @vitejs/plugin-react | 6.3.1 | MIT | vitejs org | | | 2026-12-02 | None | None |
| vitest | 5.1.2 | MIT | vitest-dev org | 17,723 | 206,475,349 | 2026-11-25 | None: audit clean at 5.1.2 | Past advisories in Browser Mode and the UI server: do not use `--ui` or browser mode on a network-reachable host |
| @playwright/test | 1.65.2 | Apache-2.0 | microsoft org | 102,095 | 148,476,396 | 2026-12-01 | None (no published repo advisories) | `_electron` API is "Experimental" |
| typescript | 7.0.2 | Apache-2.0 | microsoft org | 112,030 | 480,139,770 | 2026-08-20 (GitHub) | None | No compiler API in 7.0 (section 6.4) |
| react, react-dom | 19.3.1 | MIT | react org (repo now `react/react`; `facebook/react` redirects) | 252,531 | 291,185,175 | 2026-10-14 | None for client-only use: recent advisories are in Server Components / Server Functions; audit clean | None |
| @tanstack/react-virtual | 3.14.32 | MIT | TanStack org | 7,231 | 50,142,110 | 2026-12-03 | None | None |
| node:sqlite (built in) | Node 24.23.0 / SQLite 3.54.1 | (Node.js) | nodejs | | | | None | "Release candidate" stability |
| node:zlib Brotli, node:crypto (built in) | | | nodejs | | | | None | None |

### 6.2 Advisory review

`gh api repos/<repo>/security-advisories` lists every published advisory,
including patched ones. Recent ones, and why they do not block:

- **Electron**: several advisories published 2026-11-30 (for example
  GHSA-5q23-9fhh-mfv4 "protocol.registerSource allows cross-origin reads
  without corsEnabled", GHSA-296p-m29w-w257 "ASAR integrity validation can be
  bypassed on macOS"). `npm audit` reports none for 45.6.1, so 45.6.1 is
  outside the affected ranges in the advisory database. Track Electron patch
  releases closely (a security-sensitive app).
- **Vite**: GHSA-p4f5-76q4-ffq7 (critical, 2026-11-10, "Remote code
  execution using `__vite-browser-external` virtual module"); audit clean at
  8.4.2.
- **Vitest**: Browser Mode and UI server advisories (several critical,
  2025-2026); audit clean at 5.1.2.
- **React**: GHSA-xqc2-xf4c-x3h3 (critical, 2026-10-14, "Unauthenticated
  Remote Code Execution in React Server Components") and Server Functions DoS
  advisories; viewsesh uses no server components.
- **electron-builder** (not recommended): GHSA-p2f4-r6v6-j797 and
  GHSA-7g7r-gx96-252g (high, 2026-06-16).
- **Tauri** (not recommended): GHSA-w28w-mhc8-qvjv (high, 2026-09-26).

### 6.3 `npm audit` per candidate set (lockfile only, `--ignore-scripts`)

Core = electron 45.6.1, vite 8.4.2, @vitejs/plugin-react 6.3.1, vitest
5.1.2, @playwright/test 1.65.2, typescript 7.0.2, react/react-dom 19.3.1,
@tanstack/react-virtual 3.14.32 (`probe-audit2.mjs`, `probe-audit3.mjs`):

| Set | Packages | Advisories (high / moderate) | Detail |
|---|---|---|---|
| Core only | 105 | **0 / 0** | clean |
| Core + Forge cli, plugin-vite, plugin-fuses, fuses, maker-zip | 225 | 1 / 0 | `tar@7.5.24` (22 advisories, all fixed in tar 8.x) |
| Core + Forge + maker-squirrel (Windows) | 252 | 1 / 6 | tar; `glob` GHSA-c6wh-w8c3-cv3g via @electron/asar, electron-winstaller |
| Core + Forge + maker-dmg (macOS) | 273 | 5 / 0 | tar; `image-size` GHSA-w3rx-r6r6-pgpr ("ICNS parser allows denial of service through an infinite loop") via appdmg, no fix in range |
| Core + Forge + maker-deb, maker-rpm (Linux) | 260 | 1 / 7 | tar; glob via electron-installer-common |
| Core + Forge + maker-wix, maker-flatpak | 285 | 1 / 5 | tar; glob |
| Core + electron-builder 26.18.0 | 372 | 1 / 11 | tar; glob; minimatch |
| Core + electron-vite 6.0.0 | 167 | 0 / 0 | clean |
| Core + svelte 5.60.2 | 123 | 0 / 0 | clean |
| Core + all Forge makers above + `overrides` `{"tar":"^8.1.5","glob":"^15.0.2","image-size":"^2.3.0"}` | | **0 / 0** | clean at lockfile level; **build compatibility with the overridden versions not tested** |

Reading of the hard block: every packager available today (Forge and
electron-builder alike) pulls in packages with open advisories. They are
build-time dev dependencies whose attack surface is malicious archives or
icon files fed to the build, not the shipped app. The recommendation is Forge
with the `overrides` above and a CI gate of `npm audit` clean, provided a
packaging test proves the overridden versions work (open question Q4).

### 6.4 Notes on specific tools

- **TypeScript 7** "does not ship with an API. We expect TypeScript 7.1 to
  ship with a new (and different) API" and offers "@typescript/typescript6"
  with a `tsc6` executable for tools that need it, "such as typescript-eslint"
  (<https://devblogs.microsoft.com/typescript/announcing-typescript-7-0/>).
  Vite and Vitest transpile without `tsc`; type checking is `tsc --noEmit`
  (TS 7). Lint tooling is mission 7141-5's call; it will need `tsc6`.
- **Forge's Vite plugin**: "As of Electron Forge v7.5.0, Vite support for
  Electron Forge has been marked as experimental ... Future minor releases may
  contain breaking changes"
  (<https://www.electronforge.io/config/plugins/vite>). Pin exact versions.
  Fallback if it breaks: electron-vite 6.0.0 (MIT, 3,103,890 downloads/week,
  5,654 stars, audit clean) carries yellow flags: repository owned by a
  personal account (`alex8088`, owner type User) and a sole npm maintainer.
- **Electron docs on packaging**: "Electron does not have any tooling for
  packaging and distribution bundled into its core modules" and "Electron
  Forge is an all-in-one tool that handles the packaging and distribution of
  Electron apps"
  (<https://www.electronjs.org/docs/latest/tutorial/tutorial-packaging>).
  That makes Forge the officially endorsed option (evaluation principle 1).

### 6.5 Rejected candidates

| Candidate | Version | Why not |
|---|---|---|
| Tauri (@tauri-apps/cli) | 2.13.0 | Three rendering engines (section 3.1) (Erratum v1.1: three webviews from two engine families, Chromium and WebKit; see Verification claim 18); Rust; healthy otherwise (113,656 stars, Apache-2.0 OR MIT) |
| electron-builder | 26.18.0 | 12 audit findings today; electron-userland org, not the electron org; Forge is the endorsed tool |
| electron-vite | 6.0.0 | Yellow flags (personal account, sole npm maintainer); kept as fallback |
| better-sqlite3 | 13.2.0 | Native addon, rebuild per Electron ABI; sole npm maintainer; built-in `node:sqlite` suffices |
| react-virtuoso | 4.18.24 | Sole maintainer, personal account, GitHub reports no license (`license: null`; npm says MIT) |
| Svelte | 5.60.2 | Healthy; TypeScript 7 editor gap |
| Solid | 2.0.5 | Sole npm maintainer; 2.0 is a new major |
| Lit | 3.3.3 | Healthy; virtualizer only in `@lit-labs` |

### 6.6 Registry candidates (for the aitools registry, not filed)

Per the mission's override of `/tool-eval`, no issue was opened and no
registry was edited. These are project dependencies, not managed CLI tools,
so none needs a managed-tool entry; if the commander wants them tracked, the
candidates are electron, @electron-forge/cli, vite, vitest, @playwright/test,
typescript.

## 7. Implications for viewsesh (concrete recommendations for RFC-0001)

1. **Shell**: Electron 45.6.x now; upgrade to 46 once it is stable (projected
   2027-01-05) and the 45 line nears end of life (projected 2027-04-27).
   Context isolation, sandbox, strict CSP, custom `app://` protocol, no
   navigation, no new windows, IPC sender validation, fuses on in release
   builds.
2. **Code layout** (the folders are mission 7141-5's to scaffold): a
   `core` package with no Electron import (parsers, store, dedup, export
   model), a `cli` package (Node), and the desktop app (main, preload,
   renderer). The core's tests run in plain Node under Vitest.
3. **Runtime floor**: CLI `engines.node >= 24.15.0` (the release in which
   `node:sqlite` became a release candidate); the desktop build also ships
   the CLI, runnable through the app binary with `ELECTRON_RUN_AS_NODE=1`, so
   users without Node can still script ingest.
4. **Storage**: one SQLite library through `node:sqlite`, WAL, `STRICT`
   tables, line-level content-addressed Brotli blobs, contentless FTS5, an
   `acquisition` table for chain of custody; schema in section 5.3.
5. **First TDD tests** (red first): byte-exact reconstruction with SHA-256
   equality (CRLF, no final newline, 2 MB lines); idempotent re-ingest of the
   same folder (no new blobs, one new acquisition row); grown-file ingest adds
   only new lines; contentless FTS search returns the right event ids;
   `node:sqlite` with FTS5 available on all three CI operating systems
   (guards A2 on Windows and Linux).
6. **UI**: React 19 + TanStack Virtual; rows paged from SQLite by `seq`;
   metadata gutter on every line; bundled fonts; a fixed export theme.
7. **Exports**: PNG (`capturePage`), PDF (`printToPDF`, non-virtualized
   export window, provenance header and footer), self-contained HTML (one
   data copy), each with a JSON provenance sidecar holding SHA-256 of the
   export and of every source.
8. **Tests**: Vitest 5.1 for core and UI units; Playwright 1.65 `_electron`
   for E2E and screenshot baselines generated per OS in CI (never compared
   across OSes).
9. **Packaging**: Electron Forge 8.0.1 with plugin-vite, plugin-fuses,
   maker-squirrel, maker-zip, maker-dmg, maker-deb, maker-rpm; npm
   `overrides` for tar, glob and image-size; pin exact versions; make sure
   Electron's install script runs under npm 11 (observed
   `allow-scripts = [""]` and a skipped Electron postinstall on this machine;
   the npm documentation for `allow-scripts` was not read, so mission 7141-5
   should confirm the exact setting). (Erratum v1.1: the setting is npm
   11.16.0's built-in default, not particular to this machine, so it affects
   every contributor and CI runner; see Verification claim 6.)
   (Erratum v1.2: Electron 42 and later have no install script, so there is
   none to run and Electron needs no `allowScripts` entry; the
   [Electron record](../engineering/tool-evaluations/electron.md) installs it
   with `--ignore-scripts`, then fetches the binary with `install-electron`;
   see its sections "Provenance" and "Install method".)
10. **Spikes before RFC-0001 is final**: folder drag and drop path
    (`webUtils.getPathForFile` on a directory); 100k-line scroll and search
    latency; tall-PNG capture via CDP; Forge packaging with the overrides on
    all three OSes; cross-OS screenshot diff with bundled fonts.

## 8. Open questions for the commander

- **Q1. Electron line**: start on 45.6.x (stable today, Node 24) or on 46
  (beta, Node 26, stable projected 2027-01-05)? Suggested answer: 45.6.x now,
  46 in January once stable; the store code is the same on both.
- **Q2. Library location**: Electron's `userData` may be backed up to cloud
  storage in some environments, which matters for privileged material.
  Suggested answer: default to a `library` folder under `userData`, ask on
  first run, allow `VIEWSESH_HOME` and a setting to move it.
- **Q3. Encryption at rest**: `node:sqlite` offers none. Suggested answer: rely
  on OS full-disk encryption (FileVault, BitLocker, LUKS) for v1 and say so
  in the docs; revisit application-level encryption after v1. (Since
  2026-12-08: answered by [D7141-028](../decisions.md), no application-level
  encryption at rest.)
- **Q4. Advisories in build-only dependencies**: every packager carries open
  advisories today. Suggested answer: accept Forge with npm `overrides` and an
  `npm audit` must-be-clean CI gate, conditional on a passing packaging test;
  if the overrides break packaging, ship v0.1 without installers (zip only)
  and wait for upstream fixes.
- **Q5. Folder drag and drop**: if `webUtils.getPathForFile` does not return a
  directory path, is a "Choose folder" dialog plus dropping individual files
  acceptable? Suggested answer: yes for v0.1; the spike decides.
- **Q6. Evidence-grade export**: is PDF (with provenance header and footer and
  a JSON sidecar of hashes) the primary legal export, with PNG secondary?
  Suggested answer: yes; PDF pages are stable, paginated and carry the
  provenance on every page.
- **Q7. Packed compression**: per-line Brotli gives about 0.67 GB for the 4.6
  GB seed corpus; packed groups about 0.30 GB at more complexity. Suggested
  answer: per-line for v1, packing only if users report size problems.

## 9. Sources

Pages read in a browser (Chrome DevTools MCP), 2026-12-08:

- <https://releases.electronjs.org/>
- <https://releases.electronjs.org/release/v45.6.2>
- <https://releases.electronjs.org/release/v45.6.1>
- <https://releases.electronjs.org/schedule>
- <https://www.electronjs.org/docs/latest/why-electron>
- <https://www.electronjs.org/docs/latest/api/web-contents>
- <https://www.electronjs.org/docs/latest/api/web-utils>
- <https://www.electronjs.org/docs/latest/api/app>
- <https://www.electronjs.org/docs/latest/tutorial/security>
- <https://www.electronjs.org/docs/latest/tutorial/tutorial-packaging>
- <https://www.electronforge.io/config/plugins/vite>
- <https://v2.tauri.app/reference/webview-versions/>
- <https://nodejs.org/docs/latest-v24.x/api/sqlite.html>
- <https://nodejs.org/docs/latest-v24.x/api/zlib.html>
- <https://nodejs.org/en/about/previous-releases>
- <https://www.sqlite.org/fts5.html>
- <https://www.sqlite.org/fasterthanfs.html>
- <https://playwright.dev/docs/test-snapshots>
- <https://playwright.dev/docs/api/class-electron>
- <https://github.com/vitejs/vite/releases>
- <https://github.com/vitest-dev/vitest/releases>
- <https://github.com/microsoft/playwright/releases>
- <https://github.com/microsoft/TypeScript/releases>
- <https://github.com/microsoft/TypeScript/releases/tag/v7.0.2>
- <https://devblogs.microsoft.com/typescript/announcing-typescript-7-0/>
- <https://react.dev/versions>

Registry and API queries (read-only), 2026-12-08:
`npm view <pkg> version license repository.url time.modified maintainers`,
`npm view electron dist-tags`, `gh api repos/<owner>/<repo>` (stars, owner
type, license, releases/latest, security-advisories, contributors),
`https://api.npmjs.org/downloads/point/last-week/<pkg>` (JSON API, fetched
with `curl`), `npm audit` on lockfile-only probe manifests.

Local probes (macOS arm64; scripts kept in the mission scratch directory,
not committed): `probe-sqlite.cjs`, `probe-schema.cjs` (Electron 45.6.1 and
Node 26.3.1), `probe-corpus.mjs`, `probe-perline.mjs` (aggregate numbers
only), `probe-audit2.mjs`, `probe-audit3.mjs`.

## Verification (7141-6-verify-4, v1.0)

- Verifier: 7141-6-verify-4, an independent adversarial verifier (did not
  read the author's notes or AAR). Run 2026-12-08, 17:51Z to 18:10Z, macOS
  arm64.
- Method: the cited PoC scripts were copied to the verifier's scratch
  directory and re-run there (probe outputs and lockfiles in a separate
  directory from the author's); Electron 45.6.1 was installed independently;
  web pages were read in a browser through the Chrome DevTools MCP and quotes
  were matched as exact strings; `npm view`, `npm config ls -l`, `gh api` and
  `api.npmjs.org` queries were read-only.
- Result: **confirmed 21, refuted 1, unverifiable 1; leaks 0.**

### Claims checked

| # | Claim (section) | Verdict | Evidence |
|---|---|---|---|
| 1 | Electron 45.6.2 is "Latest Stable", released 2026-12-08, with Chromium 156.0.8078.129, Node.js 24.23.0, V8 15.6.75.95-electron.23d08d86105e8756 (2) | confirmed | <https://releases.electronjs.org/release/v45.6.2> shows "Electron v45.6.2", "Latest Stable", "Released Dec 8, 2026", "Chromium 156.0.8078.129", "Node.js 24.23.0" and that V8 string |
| 2 | npm `latest` is still 45.6.1 (2) | confirmed | `npm view electron dist-tags` at 17:53Z: `"latest":"45.6.1"`, `"beta":"46.0.0-beta.1"`; 45.6.1 published 2026-12-03T14:57:50Z |
| 3 | Schedule: 45.0.0 stable Oct 20, 2026, EOL "Apr 27, 2027†"; 46.0.0 beta Dec 7, 2026, stable "Jan 5, 2027†", M160, v26.14.0 (2) | confirmed | <https://releases.electronjs.org/schedule> row for 46.0.0: "Oct 23, 2026 Dec 7, 2026 Jan 5, 2027† Jun 22, 2027† M160 v26.14.0"; row for 45.0.0: "Oct 20, 2026 Apr 27, 2027†"; "† Tentative date" |
| 4 | A2: `node:sqlite` works without a flag in Electron 45.6.1 (main process and `ELECTRON_RUN_AS_NODE=1`), SQLite 3.54.1, FTS5 with `bm25`, `snippet`, `trigram`, JSON/JSONB, WAL, zstd round trip, SHA-256 yes, BLAKE3 not in `getHashes()`; Node 26.3.1 has SQLite 3.53.2 (5.1) | confirmed (macOS arm64 only) | Re-run of `probe-sqlite.cjs` against an independent `npm install electron@45.6.1`: `"runtime": "electron 45.6.1"`, `"node": "24.23.0"`, `"chrome": "156.0.8078.129"`, `"sqlite_version": "3.54.1"`, `ENABLE_FTS5` present, `"fts5_trigram": true`, `"journal_mode": "wal"`, `"zstd_roundtrip": true`, `"blake3": "not in getHashes"`; local Node: `"sqlite_version": "3.53.2"`. Windows and Linux not run (the deliverable says so too) |
| 5 | Illustrative schema DDL runs; byte-exact round trip of a synthetic file (repeated line, CRLF, no final newline); contentless FTS5 column reads back `null`; delete works (5.3) | confirmed | Re-run of `probe-schema.cjs` in Electron 45.6.1 and Node 26.3.1: `"lines":4,"uniqueBlobs":3,"byteExactRoundTrip":true,"ftsHit":[{"rowid":1}],"ftsAfterDelete":[],"ftsColumnRead":{"text":null}` |
| 6 | npm 11.16.0 has `allow-scripts = [""]` and `npm install electron` does not run Electron's postinstall (5.1, 7.9) | confirmed, with a correction of scope | Independent install: binary missing after `npm install`, present only after running `install.js` by hand. `npm config ls -l --json` shows `"allow-scripts": [""]` and `npm config list` shows no user or project setting for it, so it is npm 11.16.0's **built-in default**, not something particular to "this machine": every contributor and CI runner on npm 11.16 hits it (Erratum v1.2: the observation stands, its cause does not: Electron 42 and later, 45.6.1 included, declare no install script, so `allow-scripts` skipped nothing; the binary comes at first run or from `install-electron`; see the [Electron record](../engineering/tool-evaluations/electron.md), "Provenance".) |
| 7 | Seed corpus: 1,642 files (1,641 `.jsonl`), 4,598,046,950 bytes, largest 32.1/31.8/31.6/20.5/20.0 MB, 883,553 lines, 407,181 unique, 2,009,117,488 bytes after line dedup (56.3% saved), largest line 2,118,379 bytes, whole-file gzip 3.34x / Brotli q5 7.39x / zstd 6.56x (5.2) | confirmed (exact) | Re-run of `probe-corpus.mjs`: identical numbers. Note: the 56.3% excludes newline bytes from the deduped side (about 0.9 MB of 4.6 GB; immaterial) |
| 8 | Per-line compression on unique lines of a 66-file sample: p50/p90/p99 1,688/8,256/70,553 bytes; Brotli q5 2.99x, zstd 2.75x, deflate 2.69x; 1 MiB packs Brotli 6.68x, zstd 6.13x (5.2) | confirmed (exact) | Re-run of `probe-perline.mjs`: identical numbers. The 0.67 GB / 0.30 GB estimates apply a 66-file sample ratio to the whole corpus and exclude `source_line`/`event` rows and indexes (the deliverable says "before indexes") |
| 9 | `npm audit` table: core 105 packages 0/0; Forge no makers 225, 1/0 (`tar@7.5.24`); +squirrel 252, 1/6; +dmg 273, 5/0 (`image-size`, no fix); +deb/rpm 260, 1/7; +wix/flatpak 285, 1/5; electron-builder 372, 1/11; electron-vite 167, 0/0; svelte 123, 0/0 (6.3) | confirmed | Re-run of `probe-audit2.mjs` in the verifier's scratch: identical package counts and severities; `tar` via 3 listed advisories "(+19)" = 22; `image-size` `fix=false`. Extra finding: audit offers a fix for the squirrel set only as `@electron-forge/maker-squirrel` 7.3.0, a SemVer-major downgrade |
| 10 | "Core + all Forge makers above + `overrides`" audits 0/0 (6.3) | confirmed, but not by the author's own evidence | The author's `probe-audit3.mjs` covers zip, squirrel, deb, rpm and dmg only, **not wix or flatpak**, although the row says "all Forge makers above". The verifier added a set with dmg, wix and flatpak plus the same overrides (`tar ^8.1.5`, `glob ^15.0.2`, `image-size ^2.3.0`): `{"total":0}`. Build compatibility with the overrides remains untested |
| 11 | Electron advisories GHSA-5q23-9fhh-mfv4 and GHSA-296p-m29w-w257 published 2026-11-30 do not affect 45.6.1 (6.2) | confirmed | `gh api .../security-advisories/<id>`: both vulnerable `< 45.1.0`, patched `45.1.0` (and 44.10.0; 43.8.4 for the ASAR one). Severities: high and medium. Five Electron advisories were published that day |
| 12 | Vite GHSA-p4f5-76q4-ffq7 critical 2026-11-10; React GHSA-xqc2-xf4c-x3h3 critical 2026-10-14 (Server Components); electron-builder GHSA-p2f4-r6v6-j797 and GHSA-7g7r-gx96-252g high 2026-06-16; Tauri GHSA-w28w-mhc8-qvjv high 2026-09-26 (6.2) | confirmed | `gh api repos/<repo>/security-advisories`: titles, severities and dates as stated |
| 13 | Registry numbers (6.1, 6.4, 6.5): electron 124,370 stars / 14,515,689 per week; forge 7,182; vite 84,542; vitest 17,723; TypeScript 112,030; react 252,531 / 291,185,175; TanStack Virtual 7,231 / 50,142,110; better-sqlite3 18,664,370, one npm maintainer; electron-vite 5,654 stars, 3,103,890 per week, owner type User, one npm maintainer; react-virtuoso GitHub `license: null`, owner type User, one npm maintainer; solid-js one npm maintainer; Tauri 113,656; Svelte 90,338 | confirmed | `gh api repos/<repo>` and `api.npmjs.org/downloads/point/last-week/<pkg>` (window 2026-12-01..07) at about 17:53Z. Playwright read 102,097 stars against the stated 102,095 (normal drift) |
| 14 | Versions and dates (2, 6.1): vite 8.4.2 (2026-12-08), vitest 5.1.2 (2026-11-25), @playwright/test 1.65.2 (2026-12-01), typescript 7.0.2 (npm 2026-07-08, GitHub release 2026-08-20), react 19.3.1 (2026-10-14), @tanstack/react-virtual 3.14.32 (2026-12-03), forge 8.0.1 (2026-09-29), svelte 5.60.2, solid-js 2.0.5, lit 3.3.3 | confirmed | `npm view <pkg> time --json` publish times match each date; `gh api repos/microsoft/TypeScript/releases/tags/v7.0.2`: `published_at 2026-08-20T18:09:49Z`; `gh api repos/electron/forge/releases/latest`: v8.0.1, 2026-09-29 |
| 15 | react.dev says "Latest version: 19.3" and lists v19.3.0 of September 9, 2026 (2) | confirmed | <https://react.dev/versions>: "Latest version: 19.3" and "v19.3.0 (September 9, 2026)" |
| 16 | Node 24 `node:sqlite` is "Stability: 1.2 - Release candidate", history "v24.15.0 SQLite is now a release candidate", "v23.4.0, v22.13.0 SQLite is no longer behind --experimental-sqlite but still experimental"; "All APIs exposed by this class execute synchronously"; `limits` quote; no "encrypt" or "cipher" on the page (5.1, 5.3, 5.4) | confirmed | <https://nodejs.org/docs/latest-v24.x/api/sqlite.html> (the page title names "Node.js v24.23.0 Documentation"); the history lines are inside a collapsed History block; case-insensitive search for "encrypt" and "cipher": not found |
| 17 | Tauri webview quotes (3.1) | confirmed | <https://v2.tauri.app/reference/webview-versions/> contains each quoted sentence exactly |
| 18 | "Tauri renders with three different engines (Blink on Windows, WebKit on macOS and Linux)" (3.2; also "Three rendering engines", 6.5) | **refuted (wording)** | The same Tauri page names two engine families: WebView2 "based on Microsoft Edge and therefore Chromium", and "WebKit on macOS (through WKWebView) and Linux (through webkit2gtk)". The deliverable's own parenthesis lists two. Correct statement: three platform webviews from two engine families, each at an OS-dependent version. The conclusion (no single pinned engine) is unaffected |
| 19 | TypeScript 7 blog quotes: Svelte and others "will need to continue using TypeScript 6.0 for now"; "does not ship with an API"; TS 7.1 API; `@typescript/typescript6`, `tsc6`, typescript-eslint (4, 6.4) | confirmed | <https://devblogs.microsoft.com/typescript/announcing-typescript-7-0/> contains each quoted string exactly |
| 20 | Forge Vite plugin "marked as experimental ... Future minor releases may contain breaking changes" (6.4) | confirmed | <https://www.electronforge.io/config/plugins/vite>, exact text |
| 21 | Electron APIs and docs quotes: `contents.capturePage([rect, opts])`, `contents.printToPDF(options)`, `headerTemplate` classes `date`, `title`, `url`, `pageNumber`, `totalPages`; `webUtils.getPathForFile(file)` docs say nothing about directories; `userData` cloud-backup and "Chromium's own subdirectories" quotes (3.1, 3.2, 5.3) | confirmed | <https://www.electronjs.org/docs/latest/api/web-contents>, <https://www.electronjs.org/docs/latest/api/web-utils> (only "The file system path that this File object points to"; no mention of directories), <https://www.electronjs.org/docs/latest/api/app> |
| 22 | Playwright quotes: screenshot variance sentence; "Ensure that nodeCliInspect (FuseV1Options.EnableNodeCliInspectArguments) fuse is not set to false"; Electron API is experimental; SQLite "35% faster" and "about 20% less disk space" (3.3, 3.5, 5.1) | confirmed | <https://playwright.dev/docs/test-snapshots> and <https://playwright.dev/docs/api/class-electron> (Electron listed under "Experimental" in the API navigation); <https://www.sqlite.org/fasterthanfs.html> |
| 23 | Tauri size "Small (uses system webview)" and Electron "most apps are >100MB" (3.1) | unverifiable | The Tauri cell cites no source; the Electron quote was not re-read by the verifier. Neither affects the recommendation |

### Privacy leak check

Result: **no leak found; no redaction made.** The file was read in full and
searched (`grep -i`) for home paths, e-mail patterns, the commander's names
and organisation, key and token prefixes (`sk-`, `ghp_`), "password",
"secret", "bearer", "client", "case", "matter", "court", "plaintiff",
"defendant", UUID-shaped session ids, `.jsonl` file names and `sessions/`
paths. Hits were only technical words ("Server Components", "tokenizer",
"privileged material"). Section 5.2 gives aggregate numbers only; the
schema probe text is synthetic. The npm handles named in sections 5.1 and
6.4 (`joshuawise`, `ryansolid`, `alex8088`) are public package-maintainer
accounts, not personal data from the corpus.

### Gaps against the mission brief (completeness)

1. **Objective 3, "every recommended tool"**: section 7.9 recommends
   `@electron-forge/plugin-vite`, `plugin-fuses`, `maker-squirrel`,
   `maker-zip`, `maker-dmg`, `maker-deb` and `maker-rpm`, but section 6.1
   evaluates only `@electron-forge/cli` (no per-package version, license or
   maintainer rows for the makers and plugins). `@electron/fuses` has
   "License not queried" (npm reports MIT; one npm maintainer, the Electron
   org account `electron-cfa`); `@vitejs/plugin-react` and `@electron/fuses`
   have no adoption numbers. The repo activity date (hard block "inactive 2+
   years") is not shown for any tool (all checked repos were pushed within
   the last two months, per `gh api`).
2. **maker-dmg risk**: `image-size` via `appdmg` has no fix in range; the
   override to `image-size ^2.3.0` (a major jump) may break DMG builds. The
   deliverable flags build compatibility as untested (Q4) but does not name
   an alternative macOS maker if `appdmg` fails.
3. **A2 on Windows and Linux**: verified on macOS arm64 only (stated by the
   deliverable). The brief asks to verify A2; two of three target OSes are
   open, and so is Windows on arm64.
4. **A1 / Tauri side of the comparison**: Tauri's page capture, PDF export
   and folder drag and drop are marked "Not verified" or "Not evaluated", so
   the brief's "built-in capture" and "drag & drop of folders" comparison is
   one-sided; the rejection rests on the engine argument alone (sufficient,
   but not the full comparison the brief scoped).
5. **Drag and drop of folders** (`webUtils.getPathForFile` on a directory):
   left to a spike (Q5); no PoC, although the brief scoped it explicitly.
6. **Virtualized lists for 100k-line sessions**: no PoC or measurement;
   TanStack Virtual's variable-height handling untested (stated in the
   deliverable).
7. **Packaging for three OSes**: code signing and notarization (macOS
   Gatekeeper, Windows SmartScreen) are not mentioned anywhere in the file,
   though they decide whether an unsigned Electron build runs for the
   commander's users. This may belong to mission 7141-5 (release
   automation); the deliverable does not say whose it is.
8. **E2E**: Playwright `_electron` was not run against Electron 45.6.1, and
   the fuse caveat (3.5) was not tested; the recommendation rests on
   documentation only.
9. **TypeScript `strict`**: named in the summary only; no `tsconfig`
   baseline or check that the recommended stack's types compile under
   TypeScript 7 strict.
