# Tool evaluation: React

**Intent**: **Purpose**: Record the `/tool-eval` evaluation of React for
viewsesh, on which the commander approved it at the Phase 2 gate (D7141-069), so
the pull request that adds it can cite this record (REQ-SEC-151). **Scope**:
`react`, `react-dom` (with its dependency `scheduler`) and the type packages
`@types/react` and `@types/react-dom`. NOT the virtualizer
([tanstack-react-virtual.md](tanstack-react-virtual.md)). NOT the bundler or
`@vitejs/plugin-react` ([vite.md](vite.md)). NOT TypeScript itself
([typescript.md](typescript.md)). **Audience**: The commander, the scaffolding
mission and the dependency's PR reviewers.

v1.0 (2026-12-09), mission 7141-31-stack-eval (delegate 8097-3-ui).
v1.1 (2026-12-09), mission 7141-42-record-fixes (delegate
c324-5-web-stack): status after the Phase 2 gate (D7141-069) and mission
7141-40's result, which type-checked the test file under TypeScript 7.0.2;
"Fit with viewsesh" follows D7141-061 (update fetch) and D7141-072 (safe
renderer). Delegate c324-17-ff-web: the Intent and the Phase 2 test's
TypeScript step no longer wait on an approval.

Status: approved by the commander on 2026-12-09 (D7141-069), at the
version this record pins. Phase 2 test: run by mission 7141-40 on macOS
arm64 on 2026-12-09, passed; not run on Windows or Linux (section "Phase 2
test").

## Summary

| Field | Value |
|-------|-------|
| Packages | `react`, `react-dom` (depends on `scheduler`); dev: `@types/react`, `@types/react-dom` |
| Role in viewsesh | Renderer UI library: RFC-0001 "Components" (renderer: React 19 and TanStack Virtual) and "Versions and patches" (React 19.3); session view, provenance band, library view |
| Latest stable | `react` and `react-dom` 19.3.1, published 2026-10-14; `@types/react` 19.3.3 (2026-11-25); `@types/react-dom` 19.3.0 (2026-09-09) |
| Eligible today (REQ-SEC-151) | `react` and `react-dom` 19.3.1 (2026-10-14); `scheduler` 0.28.0 (2026-09-09); `@types/react` 19.3.0 (2026-09-09); `@types/react-dom` 19.3.0 (2026-09-09) |
| Licence | MIT on npm for all five packages; GitHub reports MIT for `react/react` and NOASSERTION for `DefinitelyTyped/DefinitelyTyped` |
| Publisher | `react/react` (Organization; `facebook/react` redirects to it); npm maintainers: 2 (`fb`, `react-bot`). Types: `DefinitelyTyped/DefinitelyTyped` (Organization); npm maintainers: 1 (`types`, a Microsoft account) |
| Adoption | `react` 291,185,175, `react-dom` 275,465,014, `@types/react` 265,232,803 npm downloads in 2026-12-01..07; 252,536 GitHub stars |
| Activity | last release v19.3.1 2026-10-14; repository last pushed 2026-12-08; archived: no |
| Advisories | None affecting 19.3.1 in either source. Database: 3, on React 0.x and react-dom 16.0 to 16.4 (2019-2020). Repository: 10, all on `react-server-dom-*`, which viewsesh does not install |
| Platforms | macOS, Windows, Linux; x64 and arm64: supported (pure JavaScript, no `os` or `cpu` restriction, no native dependency) |
| Hard blocks | none |
| Yellow flags | none |
| Verdict | recommend |

## Evaluation

### Provenance

- `react@19.3.1`, `react-dom@19.3.1` and `scheduler@0.28.0` carry npm
  provenance attestations (`dist.attestations.provenance.predicateType`
  `https://slsa.dev/provenance/v1`) and registry signatures. `@types/react`
  19.3.0 and 19.3.3 carry registry signatures and no provenance
  attestation.
- Install scripts: none. `react` declares no scripts and no dependencies;
  `react-dom` declares only `start`; `scheduler` and the type packages
  declare none.
- The repository is `react/react`: npm's `repository.url` names it, and
  `gh api repos/facebook/react` returns it.
- `react` declares no `types` field, so its types come from
  DefinitelyTyped (`@types/react`, `@types/react-dom`).

### Versions and support

- 19.3.1 is npm `latest` and the latest GitHub release. Its release notes
  list one change, to the React Server Components transport protocol.
- react.dev/versions states "Latest version: 19.3" and lists v19.3.0
  (September 9, 2026); 19.3.1 appears only in the GitHub release.
- Pre-release lines: `canary` (19.3.0-canary-ec57b8ff-20261207),
  `experimental` and `next`; a `backport` tag points to 19.1.10.
- Support window: none published on the pages read (unknown). The October
  advisory GHSA-xqc2-xf4c-x3h3 was patched in 19.0.9, 19.1.10, 19.2.9 and
  19.3.1, so security fixes reached three earlier minors.
- REQ-SEC-151: 19.3.1 is 56 days old on 2026-12-09. Pin `react` and
  `react-dom` 19.3.1 exactly (react-dom's peer is `react ^19.3.1`). Pin
  `@types/react` and `@types/react-dom` 19.3.0 (the latter's peer is
  `@types/react ^19.3.0`). `@types/react` 19.3.3, the version the `ts7.0`
  dist-tag names, becomes eligible on 2026-12-25.

### Advisories

GitHub Advisory Database, `gh api /advisories?ecosystem=npm&affects=<pkg>`
at 2026-12-09T00:55Z:

- `react`: 2, GHSA-g53w-52xc-2j85 (medium, below 0.4.2 and 0.5.2) and
  GHSA-hg79-j56m-fxgv (high, below 0.14.0), both published 2020-09-04.
- `react-dom`: 1, GHSA-mvjj-gqq2-p4hw (medium, 16.0.0 to 16.4.1),
  published 2019-01-04.
- `scheduler`, `@types/react`, `@types/react-dom`: none.

Repository advisories, `gh api repos/react/react/security-advisories` at
2026-12-09T00:55Z: 10, published 2025-12-03 to 2026-10-14 (2 critical,
7 high, 1 medium). Every one names only `react-server-dom-parcel`,
`react-server-dom-turbopack` and `react-server-dom-webpack`. The newest,
GHSA-xqc2-xf4c-x3h3 (critical, remote code execution in React Server
Components), says an app whose React code uses no server is not affected.
viewsesh is client-only and installs none of those packages; the React
Server Components advisories of `vitejs/vite-plugin-react` are on
`@vitejs/plugin-rsc`, which it does not install either ([vite.md](vite.md)).
`DefinitelyTyped/DefinitelyTyped` has no repository advisories.

### Platforms

React is JavaScript with no native code: no `os` or `cpu` field and no
native dependency in the registry metadata, so it runs wherever the
renderer runs (Electron's Chromium on macOS, Windows and Linux, x64 and
arm64). No React page read states a platform list.

### Fit with viewsesh

- RFC-0001 "Components" names "React 19 + TanStack Virtual" for the
  renderer, and research 7141-4 section 4 chose React for its contributor
  pool and because TSX type-checks with TypeScript 7.
- Client-only: viewsesh renders in the renderer process and runs no
  server; its one network access is fetching its own updates from GitHub
  Releases (D7141-024, D7141-061, REQ-SEC-010), so the Server Components
  advisories above do not apply.
- REQ-UI-007, REQ-SEC-011 and D7141-072: transcript text reaches the DOM
  only as text, inside the allow-listed elements that the safe renderer
  builds from its Markdown, never as raw HTML. React's HTML sink is
  `dangerouslySetInnerHTML`, which react.dev describes as overriding the
  DOM node's `innerHTML`. REQ-SEC-011 bans it in renderer code except one
  allow-listed module for bundled documents (REQ-UI-056). RFC-0001's test
  plan lints first-party source only, because bundled libraries such as
  React contain the banned sinks, so a bundle scan must not count React's
  own `innerHTML` use. How the linter enforces the ban is
  [biome.md](biome.md)'s question.
- REQ-UI-034 and REQ-UI-050 need the band and the rows in one commit;
  `react-dom`'s `flushSync` is what TanStack Virtual's adapter uses for
  that ([tanstack-react-virtual.md](tanstack-react-virtual.md)).
- HTML exports (REQ-EXP-005, 009): if the export viewer reuses the React
  components (7141-4 section 5.5), React's bundle is inlined in every
  export under the export CSP (REQ-EXP-007). The added size is unknown
  until the viewer is built.
- TypeScript 7: the `@types/react` dist-tags `ts7.0` and `ts7.1` name
  19.3.3, so DefinitelyTyped supports TypeScript 7 from that version.
  In the Phase 2 run, the 19.3.0 type packages type-checked the test's
  `check.tsx` under TypeScript 7.0.2 with exit 0; wider code is untested
  (section "Phase 2 result").
- React Compiler: not needed; it would add Babel or Oxc peers
  ([vite.md](vite.md)).
- What it cannot do: windowing of 100,000 rows (TanStack Virtual does
  that).

### Install method

The scaffolding adds, to `apps/desktop`:

```sh
npm install --save-exact react@19.3.1 react-dom@19.3.1
npm install --save-exact --save-dev @types/react@19.3.0 @types/react-dom@19.3.0
```

No package runs an install script, so npm's install-script policy
(`allow-scripts`, `strict-allow-scripts`: research 7141-5 C16) needs no
entry for them. No platform gap is known.

### Flags

No hard blocks and no yellow flags. Evidence: organization publisher, an
active repository (pushed 2026-12-08), 291 million weekly downloads, MIT,
a release on 2026-10-14, and no advisory on 19.3.1 in either source.

### Recommendation

Recommend `react` and `react-dom` 19.3.1 with `@types/react` and
`@types/react-dom` 19.3.0, against the ranked principles:

1. Official endorsement: the React organization's own packages, the only
   distribution.
2. Provenance and security: provenance attestations on `react`,
   `react-dom` and `scheduler`; no advisory on 19.3.1; the 2026 advisories
   concern server packages viewsesh does not install.
3. Latest stable: 19.3.1 is both the latest and eligible today.
4. Cross-platform delivery: one npm package of pure JavaScript on every
   OS.
5. Same upstream distribution: that one package everywhere.
6. Automation: npm lockfile, Dependabot (7141-5 section 3).
7. Maintenance: release 2026-10-14 with backports to three earlier minors.
8. Build time: no native build.

## Phase 2 test

Run after approval in an empty directory outside the repository. On Windows, use
Git Bash:

```sh
mkdir viewsesh-phase2-react
cd viewsesh-phase2-react
npm init -y
npm install --save-exact react@19.3.1 react-dom@19.3.1
npm install --save-exact --save-dev @types/react@19.3.0 @types/react-dom@19.3.0
npm ls --all react react-dom scheduler @types/react @types/react-dom
npm audit
npm audit signatures
node --input-type=module -e "import { createElement as h } from 'react'; import { renderToString } from 'react-dom/server'; const html = renderToString(h('pre', null, '<img src=x onerror=alert(1)>')); console.log(html); process.exit(html.includes('&lt;img') ? 0 : 1)"
```

Then, with the version [typescript.md](typescript.md) pins (approved,
D7141-069):

```sh
npm install --save-exact --save-dev typescript@<version from typescript.md>
printf '%s\n' "import { createRoot } from 'react-dom/client';" "export const mount = (el: HTMLElement): void => createRoot(el).render(<pre>{'text'}</pre>);" > check.tsx
./node_modules/.bin/tsc --noEmit --strict --jsx react-jsx --module nodenext --lib dom,esnext check.tsx
```

Expected result: `npm ls` shows `react` and `react-dom` 19.3.1,
`scheduler` 0.28.0 and both type packages at 19.3.0; `npm audit` reports
0 vulnerabilities; `npm audit signatures` verifies every signature and
attestation; the `node` line prints the image tag escaped as text
(`&lt;img ... &gt;` inside `<pre>`) and exits 0; `tsc` exits 0.

### Phase 2 result

Mission 7141-40 ran the test on 2026-12-09 at 02:18Z, on macOS arm64 with
Node 26.3.1 and npm 11.16.0, the TypeScript part with `typescript@7.0.2`
(approved, D7141-069), and it passed. Log:
`.scratch/session-7141-40p2/react.log` (commands in `t-react.sh`, same
directory); the line numbers below are that log's.

- Installs: `react` and `react-dom` 19.3.1, then both type packages, each
  with 0 vulnerabilities (lines 23-34). `npm ls` showed `react` and
  `react-dom` 19.3.1, `scheduler` 0.28.0, and `@types/react` and
  `@types/react-dom` 19.3.0 (lines 35-45).
- `npm audit`: 0 vulnerabilities (lines 46-48). `npm audit signatures`:
  6 packages with verified registry signatures, 3 with verified
  attestations, exit 0 (lines 49-57).
- The `node` line printed `<pre>&lt;img src=x onerror=alert(1)&gt;</pre>`
  and exited 0 (lines 58-60).
- TypeScript: `typescript@7.0.2` added 2 packages (lines 61-66), and
  `tsc --noEmit --strict --jsx react-jsx --module nodenext --lib
  dom,esnext check.tsx` exited 0 with no output (lines 73-74). The log
  does not print `tsc --version`. In the test directory the run left,
  `node_modules/.bin/tsc` links to `../typescript/bin/tsc`, and
  `typescript` and `@typescript/typescript-darwin-arm64` are both 7.0.2,
  so TypeScript 7 did the check.
- Deviations from the commands above: 7141-40 ran them in a new directory
  named `react` under the repository's ignored `.scratch/`, not
  `viewsesh-phase2-react` outside the repository; set the package name
  with `npm pkg set name=phase2-react` (lines 21-22); and printed
  `check.tsx` with `cat` to show what `tsc` checked (lines 69-72).
- Not run: Windows (Git Bash) and Linux.

## Sources

- <https://react.dev/versions>, read with the chrome-devtools MCP,
  2026-12-09
- <https://react.dev/reference/react-dom/components/common>
  (`dangerouslySetInnerHTML`), read with the chrome-devtools MCP,
  2026-12-09
- <https://github.com/facebook/react/security/advisories/GHSA-xqc2-xf4c-x3h3>
  (redirects to `react/react`), read with the chrome-devtools MCP,
  2026-12-09
- `npm view <pkg> time dist-tags` and `npm view <pkg>@<version> version
  license repository.url maintainers peerDependencies dependencies scripts
  dist.attestations dist.signatures` for `react`, `react-dom`,
  `scheduler`, `@types/react`, `@types/react-dom` (probe `probe-ui.py`),
  2026-12-09T00:55Z
- `npm view react@19.3.1 types typings`, `npm view @types/react-dom@19.3.0
  peerDependencies maintainers`, 2026-12-09T01:00Z
- `https://api.npmjs.org/downloads/point/last-week/<pkg>`,
  2026-12-09T00:55Z
- `gh api /advisories?ecosystem=npm&affects=<pkg>&per_page=100`,
  2026-12-09T00:55Z
- `gh api repos/react/react/security-advisories`, `gh api
  repos/DefinitelyTyped/DefinitelyTyped/security-advisories`,
  `gh api repos/<repo>` (stars, owner type, pushed, licence),
  2026-12-09T00:55Z
- `gh api repos/react/react/releases/tags/v19.3.1`,
  `gh api repos/facebook/react`, 2026-12-09T01:00Z
- Research [7141-4](../../research/7141-4-stack-app-stack.md) sections 4,
  5.5 and 6; [7141-5](../../research/7141-5-oss-devops-plan.md) C16 and
  section 3; [RFC-0001](../../../rfcs/0001-architecture.md)
- Mission 7141-40's Phase 2 run, in the session scratch
  `.scratch/session-7141-40p2/` (not committed): `react.log`,
  `t-react.sh`, and the test directory `react/` it left
  (`node_modules/.bin/tsc` and the `version` fields of `typescript` and
  `@typescript/typescript-darwin-arm64`); read by mission
  7141-42-record-fixes, 2026-12-09T02:45Z
- Mission 7141-40's report, `7141-40-phase2-report.md` in the session
  commander's scratch directory (not committed): its header (machine,
  Node, npm) and section 12
