# Tool evaluation: TypeScript

**Intent**: **Purpose**: Record the `/tool-eval` evaluation of TypeScript 7 for
viewsesh, and what each other tool of the stack needs from it, on which the
commander approved it at the Phase 2 gate (D7141-069), so the pull request that
adds it can cite this record (REQ-SEC-151). **Scope**: `typescript` 7.0 with its
per-platform native packages, and `@typescript/typescript6` for tools that need
the TypeScript 6.0 API. NOT the tools that consume it, each evaluated in its own
record ([vite.md](vite.md), [vitest.md](vitest.md),
[playwright.md](playwright.md), [biome.md](biome.md),
[electron-forge.md](electron-forge.md), [react.md](react.md)). **Audience**: The
commander, the scaffolding mission and the dependency's PR reviewers.

v1.0 (2026-12-09), mission 7141-31-stack-eval (delegate 8097-2-packaging).
v1.1 (2026-12-09), mission 7141-42-record-fixes (delegate c324-2-ts-biome):
TypeScript 7 is tested alone with a `tsc --version` check, and
`@typescript/typescript6` is kept out of any package that holds
TypeScript 7, after mission 7141-40's Phase 2 run. Delegate c324-17-ff-web:
the record follows RFC-0008 v1.1, which needs no TypeScript 6 pin.

Status: approved by the commander on 2026-12-09 (D7141-069), at the
version this record pins. Phase 2 test: run by mission 7141-40 on macOS
arm64 on 2026-12-09; as v1.0 wrote it, the test ran under TypeScript 6.0.3,
which took the `tsc` link, and with 7.0.2 alone it passed; not run on
Windows or Linux (section "Phase 2 test").

## Summary

| Field | Value |
|-------|-------|
| Packages | `typescript` (and its optional `@typescript/typescript-<os>-<cpu>` binaries); `@typescript/typescript6` only in a workspace whose tool needs the 6.0 API, never beside `typescript` 7 in one package |
| Role in viewsesh | The language of the core, CLI, app and repository scripts (RFC-0001 "Versions and patches": "TypeScript 7 (`strict`)"; D7141-035); type checking with `tsc -b` in CI (research 7141-5 section 9.1) |
| Latest stable | 7.0.2, published 2026-07-08 (npm `latest`); `rc` 7.1.1-rc (2026-12-04), `beta` 7.1.0-beta (2026-10-20) |
| Eligible today (REQ-SEC-151) | 7.0.2 (154 days old); `@typescript/typescript6` 6.0.2 (156 days) |
| Licence | Apache-2.0 (npm and repository agree) |
| Publisher | GitHub `microsoft/TypeScript`, owner type Organization; npm maintainers: 7 (`microsoft1es`, `typescript-bot`, `weswigham`, `andrewbranch`, `typescript-deploys`, `microsoft-oss-releases`, `jakebailey`) |
| Adoption | 480,139,770 npm downloads in 2026-12-01..07 (`@typescript/typescript6`: 18,497,408); 112,040 GitHub stars |
| Activity | last stable 7.0.2 (npm 2026-07-08; GitHub release 2026-08-20); 7.1 RC 2026-12-04; repository last pushed 2026-12-08; archived: no |
| Advisories | none (database and repository) |
| Platforms | macOS, Windows, Linux; x64 and arm64, each a native binary package |
| Hard blocks | none |
| Yellow flags | none in the criteria's sense; disclosed: no stable compiler API in 7.0, no npm provenance attestation on 7.0.2 |
| Verdict | recommend with disclosure: `typescript` 7.0.2 now, 7.1.x once it is 30 days old; `@typescript/typescript6` only in a workspace that needs it |

## Evaluation

### Provenance

`typescript` is published from the `microsoft/TypeScript` repository of
the Microsoft organisation (S3). The Go port's repository,
`microsoft/typescript-go`, is archived (last pushed 2026-08-31) (S3).
`typescript` 7.0.2 ships a small wrapper plus one optional native package
per platform, `@typescript/typescript-<os>-<cpu>`, each limited by `os`
and `cpu` (for example `darwin`, `arm64`) (S1). Neither the wrapper nor
the platform packages declare install scripts (S1). npm holds a registry
signature for `typescript@7.0.2` but no provenance attestation
(`dist.attestations` is empty) (S1).

`@typescript/typescript6` 6.0.2 provides a `tsc6` binary and depends on
`"@typescript/old": "npm:typescript@^6"`, which resolves to `typescript`
6.0.3 (S1, S2). In Microsoft's words, it "re-exports the TypeScript 6.0
API, so that you can use tsc for TypeScript 7, while other tooling can
continue to rely on 6.0" (S5). `@typescript/old` is not a package of its
own (`npm view @typescript/old` answers 404): it is the name under which
`@typescript/typescript6` installs `typescript` 6.0.3, whose `bin` holds
`tsc` and `tsserver`. `typescript` 7.0.2's only `bin` entry is also `tsc`
(S12).

### Versions and support

- Stable 7.x on npm: only 7.0.2 (2026-07-08T15:55Z); 7.0.1-rc preceded it
  (2026-06-18). Stable 6.x: 6.0.2 (2026-03-23) and 6.0.3 (2026-04-16)
  (S1, S2).
- 7.1: beta 2026-10-20, RC 2026-12-04. The RC post: "TypeScript 7.1 is
  feature-complete, and we anticipate very few changes apart from critical
  bug fixes ahead of the stable release in the next two weeks" (S6). A
  7.1 stable published by about 2026-12-18 meets REQ-SEC-151 about 30 days
  later.
- No support window is published on the pages read.
- REQ-SEC-151: 7.0.2 is eligible. Pin it exactly.
- `engines`: Node `>=16.20.0` (S1).
- TypeScript 7 adopts 6.0's defaults and turns 6.0's deprecations into
  errors. Defaults that matter here: "strict is true by default", "module
  defaults to esnext", "target defaults to the current stable ECMAScript
  version immediately preceding esnext", `noUncheckedSideEffectImports`
  true, `rootDir` `./`, `types` `[]`. Hard errors include `target: es5`,
  `moduleResolution: node`/`node10` and `module: amd`, `umd`, `systemjs`,
  `none` (S5). viewsesh's `tsconfig` files, not yet written, are to set
  `strict: true` anyway (RFC-0001) and list `types` explicitly.

### Advisories

GitHub Advisory Database
(`gh api "/advisories?ecosystem=npm&affects=typescript"`,
2026-12-09T00:56Z): none. Repository advisories
(`gh api repos/microsoft/TypeScript/security-advisories`, same time): none
(S4).

### Platforms

Native binary packages for 7.0.2 cover darwin arm64 and x64, win32 arm64
and x64, linux x64, arm64, arm and other architectures, and the BSDs and
SunOS (S1). The 7.1 RC adds `android-arm64` and an experimental
WebAssembly entry point (S1, S6). macOS, Windows and Linux on x64 and
arm64 are all covered (D7141-004).

### Fit with viewsesh

TypeScript 7.0 "does not ship with an API. We expect TypeScript 7.1 to
ship with a new (and different) API" (S5). The 7.0.2 package does export
`typescript/unstable/sync`, `unstable/async`, `unstable/ast` and related
paths (S1); the 7.1 RC documents the stable entry points
`typescript/sync`, `async`, `fs`, `ast`, `ast/is`, `ast/factory` and
`wasm` (S6). Tools written against the 6.0 API need
`@typescript/typescript6` until they move.

What each tool of the stack needs from TypeScript (objective 5 of mission
8097-2-packaging):

| Tool (record) | What it needs from TypeScript | Under TypeScript 7.0.2 | Sources |
|---------------|-------------------------------|------------------------|---------|
| Vite 8 ([vite.md](vite.md)) | nothing: transpiles TypeScript itself; `typescript` is not among its peers | works; no type checking | S7 |
| `@vitejs/plugin-react` 6 ([react.md](react.md), [vite.md](vite.md)) | nothing: peers are `vite` and optional transforms | works | S7 |
| Vitest 5.1 ([vitest.md](vitest.md)) | transpiles through Vite; `--typecheck` spawns `tsc` (default checker) and reads output in the form of `tsc --noEmit --pretty false` | unit tests unaffected; typecheck mode with TypeScript 7's `tsc`: not verified | S7, S8 |
| Playwright 1.65 ([playwright.md](playwright.md)) | nothing: `@playwright/test` depends only on `playwright` | works | S7 |
| Biome 2.6 ([biome.md](biome.md)) | nothing: no peer dependencies | not affected; whether any Biome rule needs type information: see [biome.md](biome.md) | S7 |
| Electron Forge 8 ([electron-forge.md](electron-forge.md)) | loads `forge.config.ts` with `jiti`, not the compiler API | works; Forge's own repository moved to "TypeScript 7 stable" | [electron-forge.md](electron-forge.md) S7, S12 |
| electron-builder 26 ([electron-builder.md](electron-builder.md)) | no `typescript` dependency | not affected | [electron-builder.md](electron-builder.md) S1 |
| Node 26 for repository scripts (D7141-035) | runs `.ts` files directly | `tsc` only type-checks them | research 7141-5 finding 13 |
| `tsc -b` with project references (7141-5 section 9.1) | the compiler | supported; 7.0 adds `--builders` to build references in parallel | S5 |
| typescript-eslint 8.75 (not in the stack) | the 6.0 API; peer `typescript` `>=4.8.4 <6.1.0` | would need `@typescript/typescript6` through an npm alias, in a workspace of its own (Install method); not adopted: RFC-0008 v1.1 needs neither ESLint nor a TypeScript 6 pin ("Toolchain") | S7, S5 |
| TypeDoc 0.28.20 (later, 7141-5 section 3) | the 6.0 API; peer `typescript` 5.0.x to 6.0.x | needs `@typescript/typescript6` through an npm alias, in a workspace of its own (Install method) | S7 |
| knip 6.54 (optional, 7141-5 section 3) | no `typescript` peer; parses with `oxc-parser` | not affected; not run | S7 |
| VS Code | language server | "VS Code has a dedicated extension for TypeScript 7"; the "Disable TypeScript 7 Language Server" command reverts to 6.0 | S5 |
| Cursor | language server | unknown | none read |
| Svelte, Vue, Astro, MDX (rejected in RFC-0001) | embedded-language tooling on the 6.0 API | "will need to continue using TypeScript 6.0 for now" | S5 |

The npm alias Microsoft gives for tools that import `typescript` through a
peer dependency (S5):

```json
{
  "devDependencies": {
    "@typescript/native": "npm:typescript@^7.0.2",
    "typescript": "npm:@typescript/typescript6@^6.0.2"
  }
}
```

With it, `typescript` resolves to the 6.0 API for those tools; Microsoft
writes that `@typescript/typescript6` installs beside TypeScript 7
"without naming conflicts" and that with this alias "npx tsc will just
work with 7.0" (S5). viewsesh does not use the alias as given, because it
puts both majors in one package: in mission 7141-40's Phase 2 run, the
`@typescript/old` that `@typescript/typescript6` brings took the
`node_modules/.bin/tsc` link from `typescript` 7.0.2 (section "Phase 2
test"; S10, S11). RFC-0008 v1.1 ("Toolchain", "The approved stack") says
"neither ESLint nor a TypeScript 6 pin is needed", and none of the v0.1
tools above needs the 6.0 API; viewsesh would need it only if it later
adds TypeDoc (7141-5 section 3).

### Install method

At the repository root (npm workspaces, research 7141-5 section 3):

```sh
npm install --save-dev --save-exact typescript@7.0.2
```

No install scripts; npm installs only the native package that matches the
host's `os` and `cpu` (S1). CI on three OSes gets its own binary per
runner.

RFC-0008 v1.1 needs no TypeScript 6 pin. If a later tool needs the 6.0
API (TypeDoc), `@typescript/typescript6` is added with an exact pin, in
the PR that adds that tool, and only to the `package.json` of the
workspace that runs that tool, never beside `typescript` 7 in one
package: its `@typescript/old` declares a `tsc` binary too, and in the
7141-40 run it took `node_modules/.bin/tsc` (S10, S11). Whether npm
hoists `@typescript/old` from such a workspace to the root
`node_modules`, where it would take the root `.bin/tsc` link the same way,
is unknown: no workspace layout was run. The run makes it likely, since
`@typescript/old` took the link there although no `package.json` named
it. So the scaffolding asserts that `tsc --version` prints a 7.x version,
and a script that must run TypeScript 7 whatever the link says calls
`node node_modules/typescript/bin/tsc` (S11).

### Flags

No hard blocks and no yellow flags under the criteria. Disclosed for the
decision, in the criteria's format:

```text
I'd suggest TypeScript 7.0.2 for this, but note:
- TypeScript 7.0 has no stable compiler API; TypeDoc and typescript-eslint
  need @typescript/typescript6, in a workspace of their own, until they
  adopt the 7.1 API.
- npm shows a registry signature but no provenance attestation for
  typescript@7.0.2.
- Editor support outside VS Code (Cursor in particular) was not verified.
- Vitest's typecheck mode with TypeScript 7's tsc was not verified.
Want to proceed, or should I look for alternatives?
```

Evidence: S5, S6, S7 for the first; S1 for the second; S5 for the third;
S8 for the fourth.

### Recommendation

Recommend with disclosure: `typescript` 7.0.2, `strict`, exact pin; move
to 7.1.x when it is 30 days old (REQ-SEC-151), since it brings the stable
API that typed tooling will need. Against the ranked principles:

1. Official endorsement: Microsoft's own package and the RFC's choice.
2. Provenance and security: Microsoft organisation, no advisories,
   registry signature (no provenance attestation).
3. Latest stable: 7.0.2 is `latest` and eligible.
4. Cross-platform delivery: native binaries for every target OS and
   architecture.
5. Same upstream distribution: one npm distribution on every OS.
6. Automation: `tsc -b` in CI; no install scripts.
7. Maintenance: daily dev builds on npm `next`, 7.1 RC out (S1, S6).
8. Build time: Microsoft reports large speed-ups for 7.0 (S5); not
   measured here.

TypeScript 6.0.3 alone, the alternative, keeps every 6.0 API tool working
but gives up 7.0's compiler and language server; nothing in the v0.1 stack
needs 6.0 (table above).

## Phase 2 test

Run after approval in an empty directory outside the repository, on macOS,
Windows and Linux; on Windows, use Git Bash. The Electron and Forge types are
also checked under TypeScript 7.0.2 by the Phase 2 test in
[electron-forge.md](electron-forge.md).

Files to write first (with the Write tool), in
`$HOME/viewsesh-eval/typescript`:

`tsconfig.json`:

```json
{
  "files": [],
  "references": [{ "path": "packages/core" }, { "path": "packages/cli" }]
}
```

`packages/core/tsconfig.json`:

```json
{
  "compilerOptions": {
    "composite": true,
    "strict": true,
    "module": "nodenext",
    "rootDir": "src",
    "outDir": "dist",
    "types": []
  },
  "include": ["src"]
}
```

`packages/cli/tsconfig.json`: the same, plus
`"references": [{ "path": "../core" }]` after `"include"`.

`packages/core/src/index.ts`:

```ts
export function add(a: number, b: number): number {
  return a + b;
}
```

`packages/cli/src/main.ts`:

```ts
export const answer: number = 42;
```

Commands (one per line):

```sh
mkdir -p $HOME/viewsesh-eval/typescript
cd $HOME/viewsesh-eval/typescript
npm init -y
npm install --save-dev --save-exact --ignore-scripts typescript@7.0.2
npm audit signatures
npm audit
npm ls typescript
ls -la node_modules/.bin
./node_modules/.bin/tsc --version
./node_modules/.bin/tsc -b --verbose
node -e "require('fs').writeFileSync('packages/core/src/bad.ts', 'export const n: number = \"x\";\n')"
./node_modules/.bin/tsc -b
echo $?
```

Expected result: `npm audit signatures` verifies the packages; `npm audit`
reports 0 vulnerabilities; `npm ls` shows `typescript` 7.0.2;
`node_modules/.bin` holds `tsc -> ../typescript/bin/tsc`; `tsc --version`
prints `Version 7.0.2`, and any other version fails the test; the first
`tsc -b` builds both projects in reference order and exits 0; after
`bad.ts` is written, `tsc -b` reports error TS2322 and exits non-zero.
The PR that adds `@typescript/typescript6` (Install method) repeats the
`tsc --version` check at the root and in the workspace it changes.

If rejected: delete `$HOME/viewsesh-eval/typescript`; nothing else was
installed.

### Result on macOS arm64 (mission 7141-40)

Run 2026-12-09 on macOS arm64 (Darwin 27.0.0, Node 26.3.1, npm 11.16.0).
Windows and Linux were not run.

- v1.0's test, with `@typescript/typescript6@6.0.2` installed beside
  `typescript@7.0.2`, did not test TypeScript 7. `npm ls` showed
  `typescript@7.0.2` and, under `@typescript/typescript6@6.0.2`,
  `@typescript/old@npm:typescript@6.0.3`, and
  `./node_modules/.bin/tsc --version` printed `Version 6.0.3`, so the
  `tsc -b` build (exit 0) and the TS2322 failure (exit 2) both ran under
  6.0.3 (S10, lines 33-89).
- The test above, `typescript@7.0.2` alone, every command but
  `npm ls typescript`: 2 packages with verified registry signatures, 0
  vulnerabilities, the link `tsc -> ../typescript/bin/tsc`,
  `Version 7.0.2`; `tsc -b --verbose` built `packages/core`, then
  `packages/cli` (exit 0); `bad.ts` gave error TS2322 with exit 2 (S11,
  lines 33-85).
- Adding `@typescript/typescript6@6.0.2` to that directory relinked
  `tsc -> ../@typescript/old/bin/tsc` and added `tsc6` and `tsserver`.
  `./node_modules/.bin/tsc --version` then printed `Version 6.0.3`,
  `node node_modules/typescript/bin/tsc --version` `Version 7.0.2`, and
  `./node_modules/.bin/tsc6 --version` `Version 6.0.3` (S11, lines
  87-109).

## Sources

Accessed 2026-12-09 (UTC). Registry and API queries are read-only.

- S1: `npm view <pkg>@<version> <fields> --json` for `typescript@7.0.2`
  (`bin`, `dependencies`, `optionalDependencies`, `scripts`,
  `dist.attestations`, `dist.signatures`, `engines`, `main`, `exports`),
  `typescript@7.1.1-rc` (`bin`, `main`, `exports`, `dependencies`,
  `optionalDependencies`), `@typescript/typescript-darwin-arm64@7.0.2`
  (`dist.attestations`, `os`, `cpu`, `scripts`) and
  `@typescript/typescript6@6.0.2` (`dist.attestations`, `scripts`, `bin`,
  `dependencies`); `npm view typescript time --json` and `dist-tags`;
  00:55:54Z to 01:08Z. Maintainers: probe of 7141-31, 00:47:39Z.
- S2: `npm view "typescript@>=6.0.0 <7.2.0-0" version --json`,
  `npm view @typescript/typescript6 time dist-tags bin dependencies --json`;
  downloads from `https://api.npmjs.org/downloads/point/last-week/typescript`
  and `.../@typescript/typescript6`, 00:58Z
- S3: `gh api repos/microsoft/TypeScript`, `.../releases?per_page=8`,
  `gh api repos/microsoft/typescript-go`, 00:56Z
- S4: `gh api "/advisories?ecosystem=npm&affects=typescript&per_page=100"`,
  `gh api repos/microsoft/TypeScript/security-advisories?per_page=100`,
  00:56Z
- S5: <https://devblogs.microsoft.com/typescript/announcing-typescript-7-0/>
  (2026-07-08), chrome-devtools MCP
- S6: <https://devblogs.microsoft.com/typescript/announcing-typescript-7-1-rc/>
  (2026-12-04), chrome-devtools MCP
- S7: `npm view` of `vite@8.4.2 peerDependencies`,
  `@vitejs/plugin-react peerDependencies`,
  `@playwright/test@1.65.2 peerDependencies dependencies`,
  `@biomejs/biome peerDependencies`, `typescript-eslint` and
  `@typescript-eslint/parser` (`version peerDependencies`), `typedoc`
  (`version peerDependencies`), `knip` (`version`, `peerDependencies`,
  `dependencies`), `vitest@5.1.2 peerDependencies`, 00:56Z
- S8: <https://vitest.dev/config/typecheck>, chrome-devtools MCP
- S9: research [7141-4](../../research/7141-4-stack-app-stack.md)
  sections 4 and 6.4; [7141-5](../../research/7141-5-oss-devops-plan.md)
  section 1 findings 6 and 13, C17, sections 3 and 9.1
- S10: mission 7141-40 Phase 2 run, `typescript.log` (script
  `t-typescript.sh`), in the session scratch `.scratch/session-7141-40p2/`,
  not committed
- S11: the same run's supplementary `typescript-7only.log` (script
  `t-typescript7.sh`), same directory, not committed
- S12: `npm view @typescript/typescript6@6.0.2` (`name`, `version`,
  `bin`, `dependencies`), `npm view @typescript/old versions --json` (E404),
  `npm view typescript@7.0.2 bin --json` and
  `npm view typescript@6.0.3 bin --json`, 2026-12-09T02:35Z
