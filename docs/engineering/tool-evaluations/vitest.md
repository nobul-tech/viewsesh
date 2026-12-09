# Tool evaluation: Vitest

**Intent**: **Purpose**: Record the `/tool-eval` evaluation of Vitest for
viewsesh, on which the commander approved it at the Phase 2 gate (D7141-069), so
the pull request that adds it can cite this record (REQ-SEC-151). **Scope**: the
npm packages `vitest` and `@vitest/coverage-v8`, and `@vitest/mocker`, which
`vitest` pins as a dependency. NOT `vite`, its required peer
([vite.md](vite.md)). NOT `@vitest/ui` and `@vitest/browser`, which viewsesh
does not add. NOT fast-check or Stryker (later evaluations). **Audience**: The
commander, the scaffolding mission and the dependency's PR reviewers.

v1.0 (2026-12-09), mission 7141-31-stack-eval (delegate 8097-4-test-lint).
v1.1 (2026-12-09), mission 7141-42-record-fixes (delegate
c324-5-web-stack): status after the Phase 2 gate (D7141-069) and mission
7141-40's result. Delegate c324-17-ff-web: the runner's scope and the
coverage example follow RFC-0008 v1.1 (`tools/` keeps `node --test`), and
the network line follows D7141-061. Re-review c324-20-rr-web: RFI
8097-4-5 notes RFC-0008 v1.1's `electron` job. v1.2 (2026-12-09), mission
7141-75-spike-amendments: spike 7141-65 answers RFI 8097-4-5 ("Open
questions"), and the "Fit with viewsesh" bullet on running under Electron
says the route is tested; doc review 8070-10-dr-vitest: that bullet's
wording, with the fallback named as RFC-0008 v1.12 names it; "Platforms"
gives the floor as 24.24.0 (D7141-112).

Status: approved by the commander on 2026-12-09 (D7141-069), at the
version this record pins. Phase 2 test: run by mission 7141-40 on macOS
arm64 on 2026-12-09, passed; not run on Windows or Linux (section "Phase 2
test").

## Summary

| Field | Value |
|-------|-------|
| Packages | `vitest`, `@vitest/coverage-v8` (same version; `vitest` pins `@vitest/mocker` to its own version) |
| Role in viewsesh | Test runner for unit, property, integration and adapter-conformance tests in `packages/` and `apps/` ([agentic development](../agentic-development.md#d-test-strategy-tests-are-the-oracle) section D; the test plans of RFC-0001 to RFC-0007; RFC-0008 v1.1 "Script contract", where `tools/` keeps `node --test`); V8 coverage with per-package thresholds ([7141-5](../../research/7141-5-oss-devops-plan.md) section 3, "Coverage") |
| Latest stable | 5.1.2, published 2026-11-25 (npm `latest`, both packages) |
| Eligible today (REQ-SEC-151) | 5.1.0 (`vitest` published 2026-11-02T16:12Z, `@vitest/coverage-v8` 2026-11-02T16:11Z); 5.1.1 becomes eligible 2026-12-18T07:35Z, 5.1.2 on 2026-12-25T11:52Z |
| Licence | MIT (npm and the GitHub repository agree) |
| Publisher | `vitest-dev` (GitHub organization); npm maintainers: 5 (ariperkkio, antfu, hiogawa, oreanno, yyx990803) |
| Adoption | 206,475,349 npm downloads of `vitest` and 73,701,009 of `@vitest/coverage-v8` in 2026-12-01..07; 17,727 GitHub stars |
| Activity | last release 5.1.2 on 2026-11-25; repository last pushed 2026-12-08; archived: no |
| Advisories | none affecting 5.1.0 or 5.1.2 (section "Advisories") |
| Platforms | macOS, Windows, Linux: pure JavaScript on Node `^22.12.0 \|\| ^24.0.0 \|\| >=26.0.0`; x64 and arm64 follow Node (native code arrives only through `vite`, [vite.md](vite.md)) |
| Hard blocks | none |
| Yellow flags | none |
| Verdict | recommend |

## Evaluation

### Provenance

The repository is `github.com/vitest-dev/vitest`, owned by an organization
(`gh api repos/vitest-dev/vitest`, owner type `Organization`). Every
version checked (`vitest`, `@vitest/coverage-v8` and `@vitest/mocker` at
5.1.0 and 5.1.2) carries an npm provenance attestation with predicate
`https://slsa.dev/provenance/v1` and a registry signature
(`npm view <pkg>@<v> dist.attestations dist.signatures`). The published
`scripts` hold only `dev` and `build`; there is no `preinstall`,
`install` or `postinstall`, so npm runs nothing at install time and
nothing is downloaded beyond the tarballs.

`vitest` 5.1.0 has 13 runtime dependencies, among them `@vitest/mocker`
pinned to `5.1.0` and `why-is-node-running` pinned to `3.2.1`;
`@vitest/coverage-v8` 5.1.0 has 8, among them `@bcoe/v8-coverage` and
`ast-v8-to-istanbul`. `vite` (`^6.4.0 || ^7.0.0 || ^8.0.0`) is a required
peer (`peerDependenciesMeta.vite.optional` is `false`); every other peer
is optional.

### Versions and support

`latest` is 5.1.2 (2026-11-25). Other dist-tags: `beta` 5.2.0-beta.1,
`rc` 5.0.0-rc.4, `V4` 4.1.12 (published 2026-10-15), `V3` 3.2.7: the
older lines keep tags of their own. No published support window was
found.

The GitHub release notes of 5.1.1 (2026-11-17) and 5.1.2 (2026-11-25)
list bug fixes and performance work and no security fix; 5.1.1 includes
coverage fixes ("Transform untested files with correct project", "V8 to
handle sub process script coverages separately") and "Reset local expect
state between retries for `expect.assertions/hasAssertions`".

Pin for the scaffolding PR: `vitest@5.1.0` and `@vitest/coverage-v8@5.1.0`,
the newest versions REQ-SEC-151 accepts today. Move to 5.1.1 from
2026-12-18 and 5.1.2 from 2026-12-25 through the dependency-update flow,
since both carry coverage fixes.

### Advisories

GitHub Advisory Database, queried 2026-12-09T00:55Z
(`gh api "/advisories?ecosystem=npm&affects=<pkg>"`):

- `vitest`: 3 advisories, none affecting 5.1.x.
  GHSA-82fw-gwwq-j7x9 (medium, 2026-09-08, path traversal through the
  `@vitest/mocker` redirect mock) affects `>= 5.0.0-beta.1, < 5.0.0-rc.2`
  on the 5.x line; GHSA-5xrq-8626-4rwp (critical, UI server) affects
  `< 3.2.6` and `>= 4.0.0, < 4.1.0`; GHSA-9crc-q9x8-hgqq (critical, API
  server) affects `< 3.0.5`.
- `@vitest/mocker`: 3 advisories. Two of them are filed only against
  `@vitest/mocker`, so the `affects=vitest` query does not return them:
  GHSA-qxg6-89mg-rqv8 (medium, code injection through unauthenticated
  manual mock registration) and GHSA-xp26-3454-mjgp (medium, Windows
  backslash traversal), both fixed on the 5.x line in 5.0.3. 5.1.0 is
  outside every range.
- `@vitest/coverage-v8`: none.

Repository advisories, queried 2026-12-09T00:55Z
(`gh api repos/vitest-dev/vitest/security-advisories`): 10 published,
newest 2026-10-16. Besides the five above they cover `@vitest/browser`
(browser mode, four advisories, two critical) and `@vitest/ui` and
`@vitest/browser` together (GHSA-p458-7748-mcp3, `server.fs.deny`
misapplied, fixed in 5.0.5). None affects `vitest`,
`@vitest/coverage-v8` or `@vitest/mocker` at 5.1.0 or 5.1.2.

Every advisory with a high or critical rating concerns a server Vitest
opens: the UI server, the API server or browser mode. The safe settings
for viewsesh follow from that and from the `api` option's documentation
(vitest.dev/config/api: default `false`; "Vitest does not expose the API
to the internet by default and only listens on localhost"):

- never add `@vitest/ui` or `@vitest/browser`, and never pass `--ui`,
  `--api` or `--browser`;
- leave `test.api` unset (`false`);
- run DOM tests in a Node DOM environment or in Playwright
  ([playwright.md](playwright.md)), not in Vitest browser mode.

The scaffolding can enforce the first rule with the REQ-SEC-151
dependency gate (no tool-evaluation record exists for those packages).

### Platforms

`vitest` 5.1.0 declares `engines.node` `^22.12.0 || ^24.0.0 || >=26.0.0`
(`npm view vitest@5.1.0 engines`), which covers the CLI's Node floor of
24.24.0 (REQ-CLI-006; 24.15 when this record was written, D7141-112),
Node 26 for development
([7141-5](../../research/7141-5-oss-devops-plan.md) section 3) and the
Node 24.23.0 inside Electron 45. Neither package declares `os` or `cpu`
and neither ships native code, so they run wherever Node runs: macOS,
Windows and Linux, x64 and arm64. The V8 provider needs a V8 runtime: the
coverage guide (vitest.dev/guide/coverage) says it "requires Javascript
runtime that's implemented on top of V8 engine, such as NodeJS".
Whether the project runs its own CI on Windows arm64: unknown.

### Fit with viewsesh

- Test-driven development (D7141-003) and requirement IDs in test names
  (RFC-0000, "Traceability"): Vitest test names are free text, and
  `vitest run -t <pattern>` filters by name (exercised by the Phase 2
  test), which the `red-first` job can use with the PR's requirement IDs.
- Three OSes (D7141-004): pure JavaScript; the CI unit matrix
  ([7141-5](../../research/7141-5-oss-devops-plan.md) section 9.1) runs it
  on all three.
- Projects for unit, integration and conformance (7141-5 section 9.1):
  `test.projects` defines several projects in one process, and
  `--project <name>` filters them, with `*` wildcards and `!` exclusions
  (vitest.dev/guide/projects). Coverage is process-wide: the projects
  guide lists `coverage` among the options a project config may not set
  ("coverage is done for the whole process").
- Per-package coverage thresholds: `coverage.thresholds[glob-pattern]`
  sets thresholds for the files a glob matches, each glob with its own
  `perFile`, and Vitest "counts all files, including those covered by
  glob-patterns, into the global coverage thresholds"
  (vitest.dev/config/coverage). So `packages/core/**` and
  `apps/desktop/**` can each carry their own thresholds in the root
  config; `tools/` is not among them, since its tests run under
  `node --test` (RFC-0008 v1.1, "Script contract").
- Coverage of changed lines (agentic development section D, "Removal is
  tested", plan): Vitest reports per-file and per-line coverage; the
  changed-line check itself is a repository script, not a Vitest feature.
- Deterministic tests (section D): the 5.1.1 notes fix "Sort test files
  before the seeded shuffle", one more reason to move to 5.1.1 when it is
  eligible.
- Exemplar and assertion rules (section D): Vitest does not enforce them;
  the lint rules are in [biome.md](biome.md) (`noConsole`, `useExpect`,
  `noFocusedTests`, `noSkippedTests`).
- Golden files and snapshots (section D, "Golden / approval", eval):
  snapshots are part of Vitest; the 5.1.2 notes fix "Remove new snapshots
  of a failed retry", so 5.1.0 can keep a snapshot written by a failed
  retry. Review new snapshot files in the PR until 5.1.2 is pinned.
- Running the conformance suite "under Node and Electron" (RFC-0003 test
  plan) and the JSONL fixture "by the app under Electron" (RFC-0002 test
  plan, REQ-PRV-022): Vitest runs under Node. The unfused test build's
  Node (`ELECTRON_RUN_AS_NODE=1`; Node 24.23.0 in Electron 45) satisfies
  Vitest's engine range. Running Vitest there is documented nowhere;
  spike 7141-65 tested it with the npm `electron` binary, unfused like the
  test build (RFI 8097-4-5, "Open questions"). The fallback stays
  RFC-0008's ingest-and-compare through the unfused app's `--cli` mode
  ("Toolchain").
- TypeScript 7 (RFC-0001, "Versions and patches"): the coverage guide
  says TypeScript sources "are transpiled using esbuild", so the
  TypeScript 7 compiler takes no part in running tests; viewsesh
  type-checks with `tsc` separately
  ([7141-4](../../research/7141-4-stack-app-stack.md) section 6.4).
  Vitest's typecheck mode was not evaluated and is not needed.
- The product's network rule, no network access but the update fetch
  from GitHub Releases (D7141-024, D7141-061), concerns the product, not
  the test runner; with the safe settings above Vitest opens no listening
  port.

### Install method

The scaffolding adds both packages to the root `package.json` as exact dev
dependencies, with the `vite` version that [vite.md](vite.md) pins:

```sh
npm install --save-exact --save-dev vitest@5.1.0 @vitest/coverage-v8@5.1.0
```

Neither package has an install script, so npm's install-script policy
(`allow-scripts`, `strict-allow-scripts`) needs no entry for them. No
platform gap.

### Flags

No hard blocks and no yellow flags: organization publisher, 5 npm
maintainers, a release 14 days before this record, provenance
attestations on every checked version, MIT licence, no advisory against
the pinned version. The advisory history of its UI, API and browser-mode
servers is a usage condition, stated under "Advisories", not a flag.

### Recommendation

Recommend `vitest` and `@vitest/coverage-v8` at 5.1.0 now, moving to
5.1.2 once it is 30 days old, under the safe settings above.

Against the ranked principles: (1) official endorsement: Vitest is
published by its own organization and builds on Vite, the bundler
RFC-0001 names (`vite` is its required peer); (2) provenance and
security: SLSA provenance on each tarball, no install scripts, no
advisory against 5.1.x; (3) latest stable: 5.1.0 is two patches behind
`latest` only because of REQ-SEC-151; (4) and (5) one npm distribution
for every platform; (6) automation: one config, `vitest run` in CI and in
`npm run check`; (7) maintenance: nine stable 5.x releases from 5.0.0
(2026-09-03) to 5.1.2 (2026-11-25), 5 maintainers; (8) build time: no
build step.

### Open questions

None open. Answered:

- RFI 8097-4-5: RFC-0003's conformance suite and RFC-0002's REQ-PRV-022
  fixture run under Node and Electron, and running Vitest inside
  Electron's Node is not documented. Answered by spike 7141-65
  ([research 7141-65](../../research/7141-65-vitest-electron.md)):
  `vitest run` with `ELECTRON_RUN_AS_NODE=1` passes under the unfused
  Electron 45.6.2 with all four pools on macOS, Linux and Windows;
  RFC-0008 v1.12 keeps the route and its fallback ("Toolchain").

## Phase 2 test

Run after approval in an empty directory outside the repository. On Windows, use
Git Bash. `vite@8.3.7` is the newest 8.x that REQ-SEC-151 accepts today
(published 2026-11-09T10:25Z, `npm view vite time`); use the version
[vite.md](vite.md) pins if it differs. `REQ-TST-*` are throwaway test
names; RFC-0000 defines no TST area.

```sh
mkdir vitest-eval
cd vitest-eval
npm init -y
npm pkg set type=module
npm install --save-exact --save-dev vitest@5.1.0 @vitest/coverage-v8@5.1.0 vite@8.3.7
npm audit
npm audit signatures
mkdir src test
cat > src/sign.ts <<'EOF'
export function sign(n: number): string {
  if (n < 0) return 'negative';
  return 'non-negative';
}
EOF
cat > test/sign.test.ts <<'EOF'
import { describe, expect, it } from 'vitest';
import { sign } from '../src/sign.ts';
describe('sign', () => {
  it('REQ-TST-001 labels zero as non-negative', () => {
    expect(sign(0)).toBe('non-negative');
  });
});
EOF
cat > vitest.config.ts <<'EOF'
import { defineConfig } from 'vitest/config';
export default defineConfig({
  test: {
    projects: [{ test: { name: 'unit', include: ['test/**/*.test.ts'] } }],
    coverage: {
      provider: 'v8',
      include: ['src/**/*.ts'],
      thresholds: { 'src/**': { branches: 100, perFile: true } },
    },
  },
});
EOF
./node_modules/.bin/vitest run --project unit -t REQ-TST-001 --coverage
echo "exit $?"
cat >> test/sign.test.ts <<'EOF'
it('REQ-TST-002 labels -1 as negative', () => {
  expect(sign(-1)).toBe('negative');
});
EOF
./node_modules/.bin/vitest run --coverage
echo "exit $?"
```

Expected result: both audits report no vulnerability and verified
signatures and attestations. The first run passes its test, then fails
the `src/**` branch threshold (the negative branch is uncovered) and
prints a non-zero exit. The second run passes with exit 0. That proves
the runner, name filtering by requirement ID, projects and per-glob
coverage thresholds that fail the build.

### Phase 2 result

Mission 7141-40 ran the test on 2026-12-09 at 02:21Z, on macOS arm64
(`vitest/5.1.0 darwin-arm64 node-v26.3.1`) with npm 11.16.0, and it
passed. Log: `.scratch/session-7141-40p2/vitest.log` (commands in
`t-vitest.sh`, same directory); the line numbers below are that log's.

- Install: 47 packages added, 0 vulnerabilities (lines 25-33).
  `npm audit`: 0 vulnerabilities (lines 34-36). `npm audit signatures`:
  47 packages with verified registry signatures, 28 with verified
  attestations, exit 0 (lines 37-45). `npm ls` showed `vitest`,
  `@vitest/coverage-v8` and `@vitest/mocker` at 5.1.0, and `vite` 8.3.7
  (lines 46-57).
- First run (`--project unit -t REQ-TST-001 --coverage`): 1 test passed,
  branch coverage 50%, then `ERROR: Coverage for branches (50%) does not
  meet "src/**" threshold (100%) for src/sign.ts` and exit 1 (lines
  63-89).
- Second run, after appending `REQ-TST-002`: 2 tests passed, 100% of
  statements, branches, functions and lines, exit 0 (lines 92-113).
- Deviations from the commands above: 7141-40 ran them in a new directory
  named `vitest` under the repository's ignored `.scratch/`, not
  `vitest-eval` outside the repository; set the package name with
  `npm pkg set name=phase2-vitest` (lines 21-22); wrote the heredoc files
  beforehand with the same content and copied them in, appending the
  second test from a file (lines 58-59 and 90-91); added `npm ls` and
  `vitest --version` (lines 46-57 and 60-62); and read each exit code
  from the run's `[EXIT] rc=` lines instead of `echo "exit $?"`.
- Not run: Windows (Git Bash) and Linux.

## Sources

- <https://vitest.dev/guide/coverage>, read with the chrome-devtools MCP,
  2026-12-09
- <https://vitest.dev/config/coverage>, read with the chrome-devtools MCP,
  2026-12-09
- <https://vitest.dev/config/api>, read with the chrome-devtools MCP,
  2026-12-09
- <https://vitest.dev/guide/projects>, read with the chrome-devtools MCP,
  2026-12-09
- `npm view <pkg>@<v> version license engines peerDependencies
  peerDependenciesMeta dependencies scripts bin os cpu dist.attestations
  dist.signatures maintainers repository.url` and `npm view <pkg> time
  dist-tags` for `vitest`, `@vitest/coverage-v8` and `@vitest/mocker` at
  5.1.0 and 5.1.2, 2026-12-09T00:55Z (script `probe-tst.py` in the
  mission scratch directory)
- `https://api.npmjs.org/downloads/point/last-week/<pkg>`,
  2026-12-09T00:55Z
- `gh api repos/vitest-dev/vitest` and
  `gh api repos/vitest-dev/vitest/security-advisories`, 2026-12-09T00:55Z
- `gh api "/advisories?ecosystem=npm&affects=<pkg>"` for `vitest`,
  `@vitest/coverage-v8`, `@vitest/mocker`, `@vitest/ui` and
  `@vitest/browser`, 2026-12-09T00:55Z
- `gh api repos/vitest-dev/vitest/releases/tags/v5.1.1` and `.../v5.1.2`,
  2026-12-09T01:01Z
- `npm view vite time`, 2026-12-09T01:05Z
- [RFC-0008](../../../rfcs/0008-repository-build-release.md) v1.1,
  "Script contract"
- Mission 7141-40's Phase 2 run, in the session scratch
  `.scratch/session-7141-40p2/` (not committed): `vitest.log`,
  `t-vitest.sh`, `src-vitest/`, `src-vitest-append.txt`, and
  `npm-sbom.log` line 3 (`npm --version`: 11.16.0); read by mission
  7141-42-record-fixes, 2026-12-09T02:45Z
