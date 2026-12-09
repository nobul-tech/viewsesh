# Tool evaluation: TanStack Virtual for React

**Intent**: **Purpose**: Record the `/tool-eval` evaluation of TanStack Virtual
for viewsesh, approved at the Phase 2 gate (D7141-069), and how it supports a
session list that is not a native scroll container, so the 100k-row spike knows
what it must prove and the pull request that adds it can cite this record
(REQ-SEC-151). **Scope**: `@tanstack/react-virtual` and its one
dependency `@tanstack/virtual-core`. NOT React ([react.md](react.md)). NOT the
bundler ([vite.md](vite.md)). NOT the spike's results. **Audience**: The
commander, the scaffolding mission, the 100k-row spike mission and the
dependency's PR reviewers.

v1.0 (2026-12-09), mission 7141-31-stack-eval (delegate 8097-3-ui).
v1.1 (2026-12-09), mission 7141-42-record-fixes (delegate
c324-6-electron-kin): status after the Phase 2 gate (D7141-069) and mission
7141-40's result. Then delegate c324-18-ff-electron: the Intent line after
the gate.

Status: approved by the commander on 2026-12-09 (D7141-069), at the version
this record pins. Phase 2 test: run by mission 7141-40 on macOS arm64 on
2026-12-09, passed; not run on Windows or Linux (section "Phase 2 result").
The 100k-row spike still gates it (section "Recommendation").

## Summary

| Field | Value |
|-------|-------|
| Packages | `@tanstack/react-virtual`, which depends on one exact version of `@tanstack/virtual-core` |
| Role in viewsesh | Windowing of the session list: RFC-0001 "Components" (renderer), "Session view rendering" and "Provenance band"; REQ-UI-009, REQ-UI-032, REQ-UI-034, REQ-UI-050 |
| Latest stable | 3.14.32, published 2026-12-03, with `@tanstack/virtual-core` 3.19.17 (npm `latest`) |
| Eligible today (REQ-SEC-151) | 3.14.26, published 2026-11-03, with `@tanstack/virtual-core` 3.19.11 (2026-11-03) |
| Licence | MIT (npm and GitHub agree) |
| Publisher | `TanStack/virtual` (Organization); npm maintainers: 3 (`tannerlinsley`, `alemtuzlak`, `kevinvandy`) |
| Adoption | 50,142,110 npm downloads (`@tanstack/virtual-core` 61,925,324) in 2026-12-01..07; 7,231 GitHub stars |
| Activity | last release 3.14.32 2026-12-03; repository last pushed 2026-12-07; archived: no; ten patch releases from 3.14.23 (2026-10-26) to 3.14.32 |
| Advisories | none in either source |
| Platforms | macOS, Windows, Linux; x64 and arm64: supported (pure JavaScript, no native dependency) |
| Hard blocks | none |
| Yellow flags | none |
| Verdict | recommend with disclosure: its fit with script-owned scrolling is unproven until the 100k-row spike |

## Evaluation

### Provenance

- 3.14.26 and 3.14.32, and `@tanstack/virtual-core` 3.19.11 and 3.19.17,
  carry npm provenance attestations (`https://slsa.dev/provenance/v1`) and
  registry signatures.
- Install scripts: none; the declared scripts are build and test only.
- `@tanstack/react-virtual` 3.14.26 depends on `@tanstack/virtual-core`
  `3.19.11` exactly, so the lockfile resolves one core version.
- Peers: `react` and `react-dom` `^16.8.0 || ^17.0.0 || ^18.0.0 ||
  ^19.0.0`, which covers 19.3.1.
- The package ships its own types (`types: dist/esm/index.d.ts`, and typed
  `import` and `require` exports).

### Versions and support

- dist-tags: `latest` 3.14.32; `beta` 3.0.0-beta.68 and `alpha`
  3.0.0-alpha.2 are 3.0 pre-releases. No support window is published
  (unknown).
- REQ-SEC-151: 3.14.26 is eligible; 3.14.32 becomes eligible on
  2027-01-02.
- Fixes after 3.14.26 that bear on viewsesh (`@tanstack/virtual-core`
  release notes): 3.19.13 rebuilds the layout once per ResizeObserver
  batch, so dragging the scrollbar on large lists of measured rows no
  longer drops frames; 3.19.17 keeps observing a measured element that
  comes back under a new key; 3.19.14 fixes WebKit wheel handling (not
  Chromium).
- Pin 3.14.26 exactly in the scaffolding. The spike measures 3.14.26 and
  3.14.32, and the pull request that moves to 3.14.32 after 2027-01-02
  cites this record.

### Advisories

- GitHub Advisory Database, `gh api /advisories?ecosystem=npm&affects=<pkg>`
  at 2026-12-09T00:55Z: none for `@tanstack/react-virtual` or
  `@tanstack/virtual-core`.
- Repository, `gh api repos/TanStack/virtual/security-advisories` at
  2026-12-09T00:55Z: none.

### Platforms

Both packages are JavaScript with no native code: no `os` or `cpu` field
and no native dependency in the registry metadata. They run wherever the
renderer runs (Electron's Chromium on macOS, Windows and Linux, x64 and
arm64). No TanStack page read states a platform list.

### Fit with viewsesh

- RFC-0001 names TanStack Virtual for the renderer. It is headless: viewsesh
  owns every element and style, which keeps the screenshot view under its
  control (research 7141-4 section 4).
- REQ-UI-009 (100,000 records, p99 line 70 KB, ten 2 MB lines): rows have
  variable heights, so viewsesh gives `estimateSize` and measures each
  rendered row with `measureElement` (a ResizeObserver reading
  `borderBoxSize`; `data-index` on each row). The docs state no limit on an
  item's size or on `count` (unknown).
- REQ-UI-006: virtualization of whole rows is exempt from the hidden-size
  marker, which this library's windowing is.
- REQ-UI-032: a search result is reached by a scroll command, which has a
  gap in viewsesh's design (gap 1 below).
- TypeScript 7: the shipped `.d.ts` files have not been checked under
  TypeScript 7 (unknown until the scaffolding's type check).
- What it cannot do: fetch rows. viewsesh pages records over IPC
  (REQ-SEC-012) and renders a placeholder for a row not yet loaded.

### Script-owned scrolling (REQ-UI-034, REQ-UI-050)

RFC-0001 "Provenance band": the session list is not a scroll container
(`overflow: clip`, `scrollTop` held at 0); viewsesh's wheel, trackpad,
keyboard, focus and scrollbar handlers set the offset, and the rows move
by a transform in the same React commit as the band.

What the library provides, with its source:

1. Override points. `useVirtualizer` accepts `observeElementRect`,
   `observeElementOffset` and `scrollToFn` as optional options (React
   adapter page). In the 3.14.26 source, `useVirtualizer` spreads the
   caller's options after its defaults (`observeElementRect`,
   `observeElementOffset`, `elementScroll`), so the caller's functions
   replace them.
2. `observeElementOffset(instance, cb)`: viewsesh subscribes `cb` to its
   own offset store and returns the unsubscribe function. The API page
   shows `cb(offset)`; the 3.19.11 source types it `cb(offset,
   isScrolling)`. viewsesh passes `true` while input continues and `false`
   when it stops, because a clip container fires no `scroll` or
   `scrollend` event for the default debounce to use.
3. `scrollToFn(offset, { adjustments, behavior }, instance)`: in 3.19.11
   every position change the core makes goes through
   `options.scrollToFn`; the only `scrollTo` call is in the default
   `elementScroll`, and the core writes no `scrollTop` itself. viewsesh's
   function writes `offset + adjustments` to its store and reports the new
   offset back through the `observeElementOffset` callback, so `scrollTop`
   stays 0.
4. `initialOffset`: the starting offset, from the store.
5. `observeElementRect`: the default reads `clientWidth` and
   `clientHeight` and watches them with a ResizeObserver, which works on
   an element that does not scroll; viewsesh keeps it.
6. Re-render: the React adapter re-renders on the core's `onChange`, and
   with `useFlushSync` (default `true`) it flushes a synchronous change
   with `flushSync`. The core calls `onChange` only when `isScrolling` or
   the visible range's first or last index changes (`maybeNotify` in the
   3.19.11 source), so a scroll within one range does not re-render.
   viewsesh therefore re-renders the list's transform and the band from
   its own store on every offset change, reading `getVirtualItems()` in
   that same render.
7. `directDomUpdates` (default `false`) writes row positions outside
   React; it stays off, because the band must change in the same commit.
8. Layout: the API page recommends block translation (one transform on
   the rendered block, from the first item's start) over positioning each
   row, which is the RFC's design.

Gaps the spike must close, each from the 3.19.11 source:

1. Clamping. `scrollToIndex`, `scrollToOffset`, `scrollBy`, `scrollToEnd`
   and `getOffsetForIndex` clamp their target to `getMaxScrollOffset()`,
   which reads the scroll element's `scrollHeight - clientHeight`, not
   `getTotalSize()`. What Chromium reports for an `overflow: clip`
   container is unverified; if it is 0, every scroll command lands at 0.
   Either keep a sizer of `getTotalSize()` height inside the container (if
   Chromium counts it in `scrollHeight`), or compute targets in viewsesh
   from the measurements and write the store directly.
2. Corrections. When a row above the viewport is re-measured, the core
   corrects the position through `scrollToFn` with `adjustments`. The
   store must apply the correction in the same commit as the new sizes,
   or that frame shows the "updating" marker (REQ-UI-034).
3. Touch. The core attaches touch listeners to the scroll element. Outside
   iOS, a touch fling followed by a scroll command can call
   `_stopMomentum`, which sets `overflow-y: hidden !important` on the
   scroll element for two frames, replacing `overflow: clip`. The spike
   tests touch input (a Windows touchscreen, or CDP touch emulation) and
   shows that `scrollTop` stays 0.
4. Scale. Time from the open-session request to painted rows with
   100,000 estimated items (REQ-UI-009: 1 s), the measurement cache's
   memory, the total size for the corpus profile, and whether rows near
   the end of a very tall list paint in place (Chromium's largest layout
   offset was not checked here).
5. React 19. The adapter page warns that `flushSync` can log "flushSync
   was called from inside a lifecycle method" under React 19; the 3.14.26
   source skips `flushSync` while `measureElement` runs. The spike records
   any warning.
6. Version. 3.14.26 lacks 3.19.13's scrollbar-drag fix; the spike runs
   both versions.

If the spike fails: an in-repo windowing helper (prefix sums over measured
heights, binary search for the first visible row), which the dependency
gate of [agentic development](../agentic-development.md) section I
prefers to a dependency anyway. react-virtuoso was rejected in 7141-4
section 6.5; no other virtualizer was evaluated.

### Install method

The scaffolding adds, to `apps/desktop`:

```sh
npm install --save-exact @tanstack/react-virtual@3.14.26
```

`@tanstack/virtual-core` 3.19.11 comes with it at its exact version. No
install script runs, so npm's install-script policy needs no entry. No
platform gap is known.

### Flags

No hard blocks and no yellow flags by the criteria: organization
publisher, three npm maintainers, 50 million weekly downloads, 7,231
stars, MIT, a release on 2026-12-03 and no advisory in either source.
Disclosure (not a flag by the criteria), in the criteria's format:

```text
I'd suggest @tanstack/react-virtual 3.14.26 for this, but note:
- viewsesh uses it without a native scroll container, a use its
  documentation shows only through the override options
- gaps 1 to 6 above are open until the 100k-row spike closes them
Want to proceed, or should I look for alternatives?
```

### Recommendation

Recommend with disclosure: adopt 3.14.26 for the scaffolding and the
100k-row spike, and keep it only if the spike closes the six gaps.
Against the ranked principles:

1. Official endorsement: the TanStack organization's own package, named
   in RFC-0001.
2. Provenance and security: provenance attestations; no advisory.
3. Latest stable: 3.14.32 is too new for REQ-SEC-151 until 2027-01-02;
   3.14.26 is the newest eligible.
4. Cross-platform delivery: pure JavaScript on every OS.
5. Same upstream distribution: one npm package everywhere.
6. Automation: npm lockfile, Dependabot (7141-5 section 3).
7. Maintenance: ten patch releases from 2026-10-26 to 2026-12-03.
8. Build time: no native build.

## Phase 2 test

Run after approval in an empty directory outside the repository. On Windows, use
Git Bash. The `node` line drives the core headless with script-owned offset and
size functions over 100,000 items; it proves the option plumbing only, and the
spike proves the rest in Electron.

```sh
mkdir viewsesh-phase2-virtual
cd viewsesh-phase2-virtual
npm init -y
npm install --save-exact react@19.3.1 react-dom@19.3.1 @tanstack/react-virtual@3.14.26
npm ls --all @tanstack/react-virtual @tanstack/virtual-core react react-dom
npm audit
npm audit signatures
node --input-type=module -e "import { Virtualizer } from '@tanstack/react-virtual'; let push = null; const el = { scrollTop: 0, scrollHeight: 5000000, clientHeight: 600, clientWidth: 800 }; const t0 = performance.now(); const v = new Virtualizer({ count: 100000, getScrollElement: () => el, estimateSize: () => 50, observeElementRect: (i, cb) => { cb({ width: 800, height: 600 }); return () => {}; }, observeElementOffset: (i, cb) => { push = cb; cb(0, false); return () => {}; }, scrollToFn: (offset, o) => { push(offset + (o.adjustments || 0), false); } }); v._willUpdate(); push(500000, true); const items = v.getVirtualItems(); const first = items[0].index; const last = items[items.length - 1].index; console.log({ first, last, total: v.getTotalSize(), offset: v.scrollOffset, scrollTop: el.scrollTop, ms: Math.round(performance.now() - t0) }); process.exit(first >= 9998 && first <= 10000 && last >= 10011 && last <= 10014 && v.getTotalSize() === 5000000 && el.scrollTop === 0 ? 0 : 1)"
```

Expected result: `npm ls` shows `@tanstack/react-virtual` 3.14.26 with
`@tanstack/virtual-core` 3.19.11; `npm audit` reports 0 vulnerabilities;
`npm audit signatures` verifies every signature and attestation; the
`node` line prints a first index near 10,000 (9,999 with the default
overscan of 1), a total of 5,000,000, an offset of 500,000 and a
`scrollTop` of 0, and exits 0. If it fails on a browser-only API instead,
the plumbing claim is untested and moves to the spike.

## Phase 2 result

Mission 7141-40 ran the test above on 2026-12-09 on macOS arm64, with one
addition: `npm pkg set name=phase2-virtual` after `npm init -y`
(`tanstack-react-virtual.log` lines 2-22). Every step exited 0, as
expected:

- `npm install`: 5 packages added, "found 0 vulnerabilities" (lines 23-31).
- `npm ls`: `@tanstack/react-virtual@3.14.26` with
  `@tanstack/virtual-core@3.19.11`, and `react` and `react-dom` 19.3.1
  (lines 32-42).
- `npm audit`: "found 0 vulnerabilities"; `npm audit signatures`: "5
  packages have verified registry signatures" and "5 packages have
  verified attestations" (lines 43-54).
- The `node` line printed `first: 9999, last: 10012, total: 5000000,
  offset: 500000, scrollTop: 0, ms: 3` (lines 55-64). It ran under plain
  Node, so it proves the option plumbing only; `ms` is that machine's time,
  not a REQ-UI-009 measurement.

Not run: Windows, Linux, and anything in Electron or a browser. Gaps 1 to
6 stay open for the 100k-row spike.

## Sources

- <https://tanstack.com/virtual/latest/docs/api/virtualizer>, read with
  the chrome-devtools MCP, 2026-12-09
- <https://tanstack.com/virtual/latest/docs/framework/react/react-virtual>,
  read with the chrome-devtools MCP, 2026-12-09
- Source of `@tanstack/react-virtual@3.14.26`,
  `packages/react-virtual/src/index.tsx`, at the tag
  `@tanstack/react-virtual@3.14.26` of `TanStack/virtual` on
  raw.githubusercontent.com, read with the chrome-devtools MCP, 2026-12-09
- Source of `@tanstack/virtual-core@3.19.11`,
  `packages/virtual-core/src/index.ts` and `ios-gesture.ts`, at the tag
  `@tanstack/virtual-core@3.19.11` on raw.githubusercontent.com, read with
  the chrome-devtools MCP, 2026-12-09
- `gh api "repos/TanStack/virtual/releases?per_page=100"` (virtual-core
  3.19.11 to 3.19.17 release notes), 2026-12-09T01:00Z
- `npm view <pkg> time dist-tags` and `npm view <pkg>@<version> version
  license repository.url maintainers peerDependencies dependencies scripts
  dist.attestations dist.signatures` for both packages (probe
  `probe-ui.py`), 2026-12-09T00:55Z
- `npm view @tanstack/react-virtual@3.14.26 types module main exports`,
  2026-12-09T01:00Z
- `https://api.npmjs.org/downloads/point/last-week/<pkg>`,
  2026-12-09T00:55Z
- `gh api /advisories?ecosystem=npm&affects=<pkg>&per_page=100`,
  `gh api repos/TanStack/virtual/security-advisories`,
  `gh api repos/TanStack/virtual`, 2026-12-09T00:55Z
- Research [7141-4](../../research/7141-4-stack-app-stack.md) sections 4
  and 6.5; [RFC-0001](../../../rfcs/0001-architecture.md) "Provenance
  band"
- Mission 7141-40's Phase 2 run, 2026-12-09T02:18Z:
  `.scratch/session-7141-40p2/tanstack-react-virtual.log`, the run of
  `t-tanstack.sh`, in the session scratch (not committed)
