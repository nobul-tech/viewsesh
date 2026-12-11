# Tool evaluation: @types/node

**Intent**: **Purpose**: Record the `/tool-eval` evaluation of `@types/node`,
the Node.js type declarations that `npm run typecheck` needs (RFC-0008
REQ-BLD-017), approved at the Phase 2 gate (D7141-144) and pinned at 26.6.6
in pull request #25 so the pull request and later pin updates can cite this
record (REQ-SEC-151). **Scope**: The npm package `@types/node` on the 26.x
line that `.node-version` sets, its one dependency `undici-types`, how the
pin follows Node, the 24.x floor of `packages/core` and `packages/cli`, and
the second copy that Electron brings. Node itself has its own record
([node.md](node.md)), as do TypeScript ([typescript.md](typescript.md)) and
Electron ([electron.md](electron.md)). **Audience**: The commander, pull
requests that wire or move the pin, and their reviewers.

v1.0 (2026-12-09), mission 305f-12-types-node, for mission
7141-70-scaffolding: evaluation and Phase 2 test on macOS arm64.
v1.1 (2026-12-11), mission 40ff-9-pr25: records approval (D7141-144),
pinning at 26.6.6 in pull request #25 (`tsconfig.base.json` `"types":
["node"]` and `npm run typecheck` wired into `npm run check`), and
`tools/ci` joining the type-checked projects (four projects, 0 errors).
v1.2 (2026-12-11), independent doc review 9860-1-docrev-types-node: updated
"The version line" to note `.github/dependabot.yml` already exists without
the `@types/node` major-update `ignore` entry and that all four projects in
pull request #25 type-check cleanly; aligned "Alternatives" with the
three-project Phase 2 baseline; matched the full section title in "Open
questions"; wrapped S5's URL within 80 columns.

Status: approved as an exact root dev dependency by the commander on
2026-12-09 (D7141-144), pinned at 26.6.6 in pull request #25 (resolving
`undici-types` 8.9.0 under `.npmrc` `min-release-age=30`, with
`"types": ["node"]` in `tsconfig.base.json` and `npm run typecheck` wired
into `npm run check`). Phase 2 test: passed on macOS arm64 on 2026-12-09
(section "Phase 2 test"); `npm run typecheck` passed on macOS arm64 on
2026-12-11 over all four projects (`tools/agent-hooks`, `tools/ci`,
`tools/repo-check` and `fixtures/synthetic/generators`, 0 errors); not run
on Windows or Linux.

## Summary

| Field | Value |
|-------|-------|
| Package | `@types/node`, with its dependency `undici-types` |
| Role in viewsesh | Node's types for `tsc`: `npm run typecheck` checks `tools/agent-hooks`, `tools/ci`, `tools/repo-check` and `fixtures/synthetic/generators` with 0 errors at 26.6.6 (in the Phase 2 test, the three pre-`tools/ci` projects reported 707 errors without them and 0 with them; section "Phase 2 test") |
| Latest | 26.6.11, published 2026-11-26T00:49:59Z (npm `latest`, `ts7.0` and `ts7.1` tags) |
| Eligible today (REQ-SEC-151) | 26.6.6, published 2026-10-28T18:36:36Z: the newest 26.x at least 30 days old on 2026-12-09T21:13Z (42 days) |
| Dependency | `undici-types` `~8.9.0`, which resolves to 8.9.0 only, published 2026-07-24T12:32:56Z (138 days) |
| Licence | MIT (both packages) |
| Publisher | The npm user `types`, which DefinitelyTyped's tools publish under; source `types/node` in `DefinitelyTyped/DefinitelyTyped`, a GitHub organization's repository |
| Adoption | 728,721,252 npm downloads in 2026-12-01..07 (`undici-types`: 570,540,173); 51,530 GitHub stars |
| Activity | 12 releases of 26.6.x since 2026-09-15; repository pushed 2026-12-08T22:49:30Z; not archived |
| Advisories | none for `@types/node` or `undici-types` |
| Install scripts | none |
| Platforms | declarations only: one tarball for every OS |
| Hard blocks | none |
| Yellow flags | none in the criteria's sense; four disclosures (section "Flags") |
| Verdict | recommend with disclosure: `@types/node` 26.6.6, exact, a development dependency at the root |

## Evaluation

### Provenance

DefinitelyTyped's README says "The master branch is automatically
published to the @types scope on npm thanks to DefinitelyTyped-tools",
and that packages "should update within an hour" of a merge (S5). The npm
user `types`, the package's only maintainer, published 26.6.6 and 26.6.11
(S1). The registry signs the tarballs of `@types/node` 26.6.6 and
`undici-types` 8.9.0; `@types/node` carries no npm provenance attestation,
while `undici-types` 8.9.0 does (SLSA provenance, published from GitHub
Actions; S1, S6).

The source is `types/node` in `DefinitelyTyped/DefinitelyTyped`, owned by
the `DefinitelyTyped` GitHub organization (S3). Its `package.json` lists 21
owners, among them entries named "Microsoft TypeScript" and "NodeJS
Contributors", and marks the package `"nonNpm": "conflict"`, which the
README uses for packages that "define an environment like @types/node"
(S3, S5). DefinitelyTyped's README says changes to Node's declarations
"require both a sign-off from a DT maintainer and enthusiastic support
from the module owners" (S5).

`undici-types` comes from `nodejs/undici`, owned by the `nodejs`
organization, MIT (S3).

The 26.6.6 tarball holds 109 files: declaration files (`.d.ts`),
`package.json`, `README.md` and `LICENSE`. `undici-types` 8.9.0 holds the
same kinds of file. Neither holds code that runs or declares an install
script (S1, S7).

### Versions and the age rule

- DefinitelyTyped keeps the major and minor of the library it describes
  and counts patches itself: "only the major and minor release numbers are
  aligned between library packages and type declaration packages" (S5).
  `types/node` on `master` is `26.6.9999`, so the 26.6.x releases describe
  Node 26.6 (S3).
- 26.x releases: 26.0.0 (2026-06-19) to 26.6.11 (2026-11-26). After 26.6.6
  come 26.6.7 (2026-11-24T19:34:51Z) to 26.6.11, all under 30 days old
  (S1).
- REQ-SEC-151: 26.6.6 is eligible; 26.6.7 meets the age from
  2026-12-24T19:34:51Z and 26.6.11 from 2026-12-26T00:49:59Z. D7141-070's
  exception is not needed and does not apply: no release names a security
  fix.
- `undici-types` `~8.9.0` allows 8.9.x, and 8.9.0 is the only one, so the
  age rule leaves the transitive tree as it is: `@types/node` 26.6.6 and
  `undici-types` 8.9.0 (S1, Phase 2).
- TypeScript 7: the package's `typesVersions` sends TypeScript 5.6 and 5.7
  to older folders, and its `typeScriptVersion`, the oldest TypeScript it
  supports, is 5.6; TypeScript 7.0.2 reads the root `index.d.ts`, and
  the `ts7.0` tag points at 26.6.11 (S1).

### Advisories

GitHub Advisory Database (`gh api`, 2026-12-09T21:10Z): none for
`@types/node` and none for `undici-types`; DefinitelyTyped has no
repository advisories (S4). The database lists 18 advisories against the
runtime package `undici` at 8.9.0 (published 2026-09-28 to 2026-10-27);
they concern its code, which `undici-types` does not contain, and the
undici that runs in viewsesh is the one Node bundles (8.14.1 in 26.15.0,
[node.md](node.md), "Facts").

### The version line: 26.x, following `.node-version`

The pin follows `.node-version`'s major: 26.x while Node 26 is pinned, and
a pull request that moves `.node-version` to a new major moves this pin to
that major too. The declarations' minor (26.6) trails the runtime's
(26.15.0): an API that Node added in 26.7 to 26.15 may have no declaration
yet. The three projects of the Phase 2 test, and all four projects in pull
request #25 (`tools/ci` included), type-check with no declaration missing.

Dependabot's daily version updates (RFC-0008 REQ-BLD-068) propose the
newest release that meets the age, whatever its major, so once
`@types/node` 27 exists it would propose 27 for a Node 26 runtime. An
`ignore` entry for major updates of `@types/node` in
`.github/dependabot.yml` keeps the pin on the runtime's line (the file
does not hold that entry yet).

### The 24.x floor of `packages/core` and `packages/cli`

The core and the CLI also run on the floor release, 24.24.0 (D7141-112;
RFC-0001 REQ-CLI-006). Checked against Node 26.6's declarations, their
code can call an API that Node 24 lacks and still type-check; the floor
job (RFC-0008 REQ-BLD-013) finds it only when a test runs that call under
24.24.0. For the pull request that creates those workspaces there are two
ways:

1. One copy, 26.x, at the root, with the floor job's tests as the guard:
   one version in the lockfile, nothing more to pin.
2. A second exact pin, of the 24 line, in the development dependencies of
   `packages/core` and `packages/cli`, so their own type check sees Node
   24's API. The newest 24.x at least 30 days old is 24.19.2 (2026-10-09;
   its `undici-types` range resolves to 7.24.6, 2026-03-25) (S1). Not
   tested: whether each workspace's type check resolves its own copy, and
   which copy the app's type check uses for the core's declarations.

This record pins the first; RFI 305f-12-1 asks about the second.

### With Electron

Electron 45.6.2 depends on `@types/node` `^24.9.0`
([electron.md](electron.md), "Fit with viewsesh"), so beside the root
26.6.6 npm installs a second copy under
`node_modules/electron/node_modules/`: 24.19.4 when the install lifts the
age rule, as the Electron record's command does. Phase 2 checked a program
that imports `electron` and `node:fs` with TypeScript 7.0.2 in two layouts
(section "Phase 2 test", runs C and D):

- as npm resolves it: two copies installed, only the root 26.6.6 loaded
  by `tsc` (`--listFiles`), 0 errors;
- with `"overrides": { "electron": { "@types/node": "$@types/node" } }`:
  one copy, 26.6.6, which `npm ls` shows as deduped, 0 errors. This also
  keeps 24.19.4, under 30 days old, out of the lockfile, which the
  `dependency-gate` job checks (RFC-0008 REQ-BLD-087).

Electron 46 depends on `^26.6.5` ([electron.md](electron.md)), which
26.6.6 meets, so with 46 npm can keep one hoisted copy without an
override (not tested). Electron's declarations themselves need the DOM
library: in runs A and B, configured without it, `electron.d.ts` gave 11
errors for names such as `HTMLElement` in both layouts.

### Install method

At the repository root, wired in pull request #25 (D7141-144; no flag
needed: the repository's `min-release-age=30`, RFC-0008 "Toolchain", allows
26.6.6):

```sh
npm install --save-dev --save-exact @types/node@26.6.6
```

and `"types": ["node"]` in `tsconfig.base.json` in place of `"types": []`;
a renderer configuration sets its own `types`. CI installs it with `npm ci`
from the lockfile, the same on every OS.

| Method | Official | macOS | Windows | Linux | GitHub-hosted CI | Notes |
|--------|----------|-------|---------|-------|------------------|-------|
| npm registry, `@types/node` | Yes (DefinitelyTyped's README: `npm install --save-dev @types/node`) | Yes | Yes | Yes | `npm ci` | Chosen |
| Through Electron's dependency | No | Yes | Yes | Yes | `npm ci` | Arrives only with Electron, on the 24 line for Electron 45, at a range |
| Declarations written in the repository | No | n/a | n/a | n/a | n/a | Rebuilds what exists (evaluation principle 4) |

### Flags

No hard blocks and no yellow flags under the criteria. Disclosed for the
decision, in the criteria's format:

```text
I'd suggest @types/node 26.6.6 for this, but note:
- @types/node carries a registry signature but no npm provenance
  attestation; undici-types 8.9.0 carries both.
- The declarations describe Node 26.6; APIs that Node 26.7 to 26.15
  added may lack declarations.
- The core's and CLI's 24.x floor is checked by the floor job's tests,
  not by the type checker (RFI 305f-12-1).
- Dependabot will propose the next major once it exists; an ignore entry
  keeps the pin on the runtime's line.
Want to proceed, or should I look for alternatives?
```

Evidence: S1 and Phase 2 for the first; S3 and S5 for the second;
RFC-0008 REQ-BLD-013 for the third; REQ-BLD-068 for the fourth.

### Recommendation

Recommend with disclosure: `@types/node` 26.6.6, exact, as a development
dependency at the root. Against the ranked principles:

1. Official endorsement: TypeScript's error TS2591 tells the user to
   install `@types/node` (Phase 2), and DefinitelyTyped's README gives
   `npm install --save-dev @types/node` (S5).
2. Provenance and security: an organization's repository, reviewed
   changes, registry signatures, no advisories, no code that runs.
3. Latest stable: 26.6.6 is the newest the age rule allows; Dependabot
   moves it.
4. Cross-platform delivery: one npm tarball for every OS.
5. Same upstream distribution: the npm registry everywhere.
6. Automation: `npm ci` and Dependabot; no install scripts.
7. Maintenance: 12 releases of 26.6.x in under three months.
8. Build time: 2.6 MB unpacked; in Phase 2 the three projects' checks
   ran in about a second together.

## Platforms

Declarations are the same files on every OS (RFC-0008 REQ-BLD-081):

| OS | Package | CI runners | Phase 2 test |
|----|---------|------------|--------------|
| macOS | the one tarball | `xcode-27` | Passed on macOS arm64 (Darwin 27.0.0), 2026-12-09 |
| Windows | the one tarball | `windows-2025` | Not run |
| Linux | the one tarball | `ubuntu-24.04`, `ubuntu-26.04` | Not run |

`npm run typecheck` runs inside `npm run check` locally before every push,
and `tools/repo-check/test/typecheck-lint-format.test.ts` runs in the Linux
pull-request `test` job and on macOS and Windows after the merge
(D7141-095).

## Phase 2 test

Run after approval in an empty directory outside the repository; on
Windows, use Git Bash.

```sh
mkdir -p $HOME/viewsesh-eval/types-node
cd $HOME/viewsesh-eval/types-node
npm init -y
npm pkg set type=module
npm install --save-dev --save-exact --ignore-scripts --min-release-age=30 typescript@7.0.2 @types/node@26.6.6
npm ls --all
npm audit signatures
npm audit
```

Then write these files with the Write tool, in the same directory.

`tsconfig.json`:

```json
{
  "compilerOptions": {
    "strict": true,
    "noEmit": true,
    "module": "nodenext",
    "target": "esnext",
    "lib": ["esnext"],
    "types": ["node"]
  },
  "include": ["*.ts"]
}
```

`ok.ts`:

```ts
import { readFileSync } from "node:fs";

export const size: number = Buffer.byteLength(process.version);
export const text: string = readFileSync(import.meta.filename, "utf8");
```

Commands:

```sh
ls -la node_modules/.bin
./node_modules/.bin/tsc --version
./node_modules/.bin/tsc -p tsconfig.json
echo $?
```

Then write `bad.ts`:

```ts
import { readFileSync } from "node:fs";

export const n: number = readFileSync("x.txt", "utf8");
```

and check again:

```sh
./node_modules/.bin/tsc -p tsconfig.json
echo $?
```

Expected result: `npm ls` shows `@types/node@26.6.6` with `undici-types@8.9.0`
and `typescript@7.0.2`; `npm audit signatures` verifies every package;
`npm audit` finds 0 vulnerabilities; `node_modules/.bin` holds
`tsc -> ../typescript/bin/tsc`; `tsc --version` prints `Version 7.0.2`;
the first check exits 0; after `bad.ts` is written, `tsc` reports error
TS2322 and exits non-zero.

If rejected: delete `$HOME/viewsesh-eval/types-node`; nothing else was
installed.

### Result on macOS arm64 (mission 305f-12-types-node)

Run 2026-12-09 between 21:11Z and 21:16Z on macOS arm64 (Darwin 27.0.0,
Node 26.3.1), with npm 12.2.2 run from its registry tarball, checked
against the registry's `dist.integrity` (S8). Windows and Linux were not
run.

- Run 1, the install alone: 2 packages added, `@types/node@26.6.6` with
  `undici-types@8.9.0`; "2 packages have verified registry signatures",
  "1 package has a verified attestation"; 0 vulnerabilities. The
  tarballs' SHA-256: `@types/node` 26.6.6
  `7ef006842f7a647868e9d53588148cb058008b107aea6a728143730bee020456`,
  `undici-types` 8.9.0
  `3a587851ccbf1021b20eac8a38eb819d7e2a1ab77aa477cb24cae5473a3e78c6`; their
  `sha512` values equal the lockfile's `integrity` (S8).
- Run 2, the three projects of `feature/305f-typescript` at 58d2a67,
  checked with that branch's TypeScript 7.0.2. Before: their own
  configurations, whose `tsconfig.base.json` sets `"types": []`. After:
  one scratch configuration per project that extends it and sets
  `"types": ["node"]` with `typeRoots` at run 1's install (S8).

  | Project | Before | After |
  |---------|--------|-------|
  | `tools/agent-hooks` | 167 errors (138 TS2591) | 0 |
  | `tools/repo-check` | 181 errors (57 TS2591, 119 TS7006) | 0 |
  | `fixtures/synthetic/generators` | 359 errors (288 TS2591) | 0 |

  TS2591 reads "Cannot find name 'node:fs'. Do you need to install type
  definitions for node?"; every other code, TS7006 (implicit `any`)
  included, also went with the types. In the `tools/repo-check` after
  run, `--listFiles` shows 83 files of `@types/node` and 44 of
  `undici-types`, all from run 1's install, and no other copy of
  `@types/node`. A must-fail file assigning `readFileSync(..., "utf8")` to a
  `number` gave TS2322 with exit code 1. Mission 305f-10-ts-code counted
  687 errors at an earlier commit of that branch.
- Runs A to D, beside Electron 45.6.2 (section "With Electron"): each in a
  new directory, `@types/node@26.6.6` installed under the age rule, then
  `electron@45.6.2` with `--ignore-scripts --min-release-age=0`, as the
  Electron record installs it. A and C as npm resolves it (`npm ls`:
  `electron@45.6.2` with `@types/node@24.19.4` beside the root
  `@types/node@26.6.6`); B and D with the `overrides` entry
  (`@types/node@26.6.6 deduped`). A and B, a CommonJS package checked
  without the DOM library: 14 errors each, the same in both layouts: 11
  TS2304 in `electron.d.ts` and 3 in the probe from its package type
  (TS1295, TS1287). C and D, with `"type": "module"` and the DOM library:
  0 errors each, the root `index.d.ts` the only copy loaded.
- Run 3, the test above as written: `npm ls` as expected; "4 packages have
  verified registry signatures", "1 package has a verified attestation";
  0 vulnerabilities; `tsc -> ../typescript/bin/tsc`; `Version 7.0.2`; the
  first check exit 0; `bad.ts` gave TS2322 with exit 1: passed.

## Alternatives

- **No Node types**: the check reported 707 errors over the three projects
  of the Phase 2 test, so REQ-BLD-017 cannot pass.
- **`@types/node` 26.6.11**, the latest: meets the age from
  2026-12-26T00:49:59Z; Dependabot moves the pin then.
- **The 24 line as the only copy**: the tools and the fixture generators
  run on Node 26 (RFC-0008 REQ-BLD-012) and would be checked against
  Node 24's API.
- **Electron's copy**: arrives only with Electron, at a range, on the 24
  line for Electron 45.
- **Declarations written in the repository**: rebuilds what
  DefinitelyTyped maintains.

## Open questions

- RFI 305f-12-1: should `packages/core` and `packages/cli` type-check
  against Node 24's declarations as well (section "The 24.x floor of
  `packages/core` and `packages/cli`")? Suggested answer: one 26.x copy
  now; the pull request that creates those workspaces tries the second pin
  with a must-fail test (a 26-only API in the core) and adopts it only if
  each workspace resolves its own copy and the app's check still passes.

## Sources

Accessed 2026-12-09 (UTC). Registry and API queries are read-only.

- S1: `npm view @types/node dist-tags time --json`;
  `npm view @types/node@26.6.6` (`name`, `version`, `license`,
  `repository`, `dependencies`, `scripts`, `dist`, `dist.attestations`,
  `maintainers`, `_npmUser`, `types`, `typesVersions`,
  `typeScriptVersion`); the same fields of 26.6.11 and 24.19.2;
  `npm view "@types/node@>=24.0.0 <25.0.0" version`;
  `npm view undici-types dist-tags time --json` and
  `npm view "undici-types@~8.9.0" version`; 21:09Z to 21:10Z
- S2: `https://api.npmjs.org/downloads/point/2026-12-01:2026-12-07/@types/node`
  and `.../undici-types`, 21:09Z
- S3: `gh api repos/DefinitelyTyped/DefinitelyTyped` (owner, stars, last
  push, archived; licence reported `NOASSERTION`),
  `.../contents/types/node/package.json` on `master`,
  `.../commits?path=types/node&since=2026-11-01T00:00:00Z` (7 commits),
  and `gh api repos/nodejs/undici`, 21:10Z
- S4: `gh api "/advisories?ecosystem=npm&affects=@types/node"`,
  `...&affects=undici-types` and `...&affects=undici-types@8.9.0` (none),
  `...&affects=undici@8.9.0` (18), and
  `gh api repos/DefinitelyTyped/DefinitelyTyped/security-advisories`
  (none), 21:10Z
- S5:
  <https://github.com/DefinitelyTyped/DefinitelyTyped/blob/master/README.md>,
  read with the chrome-devtools MCP, 21:10Z: the relationship to the
  `@types` packages, publishing time, versioning, `nonNpm`, the bar for
  changes to popular packages, and "This project is licensed under the MIT
  license."
- S6: `npm audit signatures` in the Phase 2 runs
- S7: the installed packages: `find` for every file that is not a
  declaration, `README.md` or `LICENSE` (only the two `package.json`
  files), `package.json` `scripts`, and the README's "Last updated: Wed,
  28 Oct 2026 18:34:16 GMT"
- S8: mission 305f-12-types-node's scratch directory (not committed):
  `p2-npm.sh` and `.log` (npm 12.2.2), `p2-install.sh` and `.log` (run 1),
  `p2-sha.sh` and `.log`, `p2-typecheck.sh` and `.log` with the
  `p2-tsconfig/` configurations (run 2), `p2-electron.sh` and
  `p2-electron2.sh` with their logs (runs A to D), `p2-record.sh` and
  `.log` (run 3)
- [RFC-0008](../../../rfcs/0008-repository-build-release.md)
  REQ-BLD-012, 013, 016, 017, 068, 081, 087 and "Toolchain";
  [RFC-0004](../../../rfcs/0004-threat-model.md) REQ-SEC-151;
  [RFC-0001](../../../rfcs/0001-architecture.md) REQ-CLI-006
