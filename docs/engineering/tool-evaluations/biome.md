# Tool evaluation: Biome

**Intent**: **Purpose**: Record the `/tool-eval` evaluation of Biome for
viewsesh, and test whether it can enforce every lint rule the repository's
documents assigned to ESLint, on which the commander approved it at the Phase 2
gate (D7141-069), so the pull request that adds it can cite this record
(REQ-SEC-151). **Scope**: the npm package `@biomejs/biome` and the platform
packages it installs (`@biomejs/cli-<os>-<cpu>`), its formatter and linter for
TypeScript, JSON and CSS, and its GritQL plugins. NOT Markdown lint
([markdownlint-cli2.md](markdownlint-cli2.md), mission 7141-29). NOT TypeScript
([typescript.md](typescript.md)). **Audience**: The commander, the scaffolding
mission and the dependency's PR reviewers.

v1.0 (2026-12-09), mission 7141-31-stack-eval (delegate 8097-4-test-lint).
v1.1 (2026-12-09), mission 7141-42-record-fixes (delegate c324-2-ts-biome):
the renderer override enables `noDangerouslySetInnerHtml` explicitly and
the configuration uses `preset`, after mission 7141-40's Phase 2 run.
Delegate c324-17-ff-web: the six proposals are marked applied on `main`,
and the REQ-SEC-009 rows follow RFC-0001 v1.7. Re-review c324-20-rr-web:
in "Install method", tests generate the must-fail fixtures, as RFC-0008
v1.1 requires.
v1.2 (2026-12-10), mission 305f-7-records-v2: "Install method" names the
configuration file `biome.jsonc` (pull request #25) and says why
`files.includes` lists extensions (mission 305f-11-biome's finding).
v1.3 (2026-12-10), independent doc review 305f-7-docrev3-eb: the
`files.includes` bullet names example variants in place of "siblings" and
joins the list of settings without a blank line.

Status: approved by the commander on 2026-12-09 (D7141-069), at the
version this record pins. Phase 2 test: run by mission 7141-40 on macOS
arm64 on 2026-12-09; as v1.0 wrote it, every expected diagnostic but
`noDangerouslySetInnerHtml` appeared, and v1.1's configuration, which
enables that rule explicitly, passed when mission 7141-42 reran it on the
same install; not run on Windows or Linux (section "Phase 2 test").

## Summary

| Field | Value |
|-------|-------|
| Packages | `@biomejs/biome`, which installs exactly one of ten platform packages (`@biomejs/cli-darwin-arm64` and its siblings) as an optional dependency |
| Role in viewsesh | Formatter and linter for TypeScript, TSX, JSON and CSS (`biome ci` in CI, `biome check --write` locally and in the format-on-edit hook, REQ-HRN-008); the lint rules of the RFC-0001 test plan and [agentic development](../agentic-development.md) sections D, E and I ([7141-5](../../research/7141-5-oss-devops-plan.md) section 3, "Lint and format") |
| Latest stable | 2.6.10, published 2026-12-03 (npm `latest`) |
| Eligible today (REQ-SEC-151) | 2.6.6 (published 2026-11-06T13:28Z); 2.6.7 becomes eligible 2026-12-11T21:44Z, 2.6.10 on 2027-01-02T09:22Z |
| Licence | `MIT OR Apache-2.0` on npm; GitHub's detector reports Apache-2.0, and the repository root holds both `LICENSE-APACHE` and `LICENSE-MIT`: one dual licence |
| Publisher | `biomejs` (GitHub organization); npm maintainers: 6 at 2.6.10 (dyc3, nhedger, dominionl, conaclos, ematipico, siketyan), 5 at 2.6.6 |
| Adoption | 31,692,466 npm downloads in 2026-12-01..07; 26,415 GitHub stars |
| Activity | last release 2.6.10 on 2026-12-03; repository last pushed 2026-12-08; archived: no |
| Advisories | none in the GitHub Advisory Database or the repository |
| Platforms | macOS, Windows and Linux (glibc and musl), x64 and arm64, plus Android; no gap |
| Hard blocks | none |
| Yellow flags | none under the criteria; two disclosures (section "Flags") |
| Verdict | recommend with disclosure |

## Evaluation

### Provenance

The repository is `github.com/biomejs/biome`, owned by an organization
(`gh api repos/biomejs/biome`). `@biomejs/biome` at 2.6.6 and 2.6.10 and
each of the eight desktop platform packages at 2.6.10 carry an npm
provenance attestation with predicate `https://slsa.dev/provenance/v1`
(`npm view <pkg>@<v> dist.attestations`); the main package also carries
a registry signature.

How the binary is delivered: `@biomejs/biome` 2.6.10 has no
`dependencies`, no `scripts` and a `bin` entry `biome` ->
`bin/biome`, and lists ten `optionalDependencies` pinned to its own
version: `@biomejs/cli-darwin-arm64`, `-darwin-x64`, `-linux-x64`,
`-linux-arm64`, `-linux-x64-musl`, `-linux-arm64-musl`, `-win32-x64`,
`-win32-arm64`, `-android-x64` and `-android-arm64`. Each platform
package declares its `os`, `cpu` and, on Linux, `libc` (`glibc` or
`musl`), so npm installs only the one that matches the host. None of
them publishes `scripts`. So no install script runs and nothing is
downloaded beyond npm tarballs; 2.6.6 has the same layout
(`npm view @biomejs/biome@2.6.6 optionalDependencies scripts`).

The installation page (biomejs.dev/installation/install-biome) installs
the npm package with `npm i -D -E @biomejs/biome` and also offers a
standalone binary through an install script piped from
`https://biomejs.dev/install` into `bash`. viewsesh uses the npm package
only; the CLI reference says `biome upgrade` "cannot update Biome
binaries installed through npm", so versions change only through
`package.json` and the lockfile.

### Versions and support

`latest` is 2.6.10 (2026-12-03). Other dist-tags are old (`beta`
2.0.0-beta.6, `nightly` 1.9.5). Releases come about weekly: 2.6.0 on
2026-10-21, then ten patches to 2.6.10. No support window is published.

What the eligible version lacks, from the GitHub release notes of 2.6.7
to 2.6.10:

- 2.6.7 (2026-11-11): "Fixed an issue where Biome could silently skip
  configured plugins. Biome now reports an error when those plugins are
  unavailable during analysis." viewsesh's security lint depends on
  plugins, so 2.6.6 can pass a check whose plugin never ran.
- 2.6.8: `biome lint --suppress` covers plugin diagnostics; an error for
  plugin file names with invalid characters.
- 2.6.9: faster GritQL plugins; new JavaScript-plugin APIs.
- 2.6.10: fixes in the Markdown formatter and the Tailwind CSS rules.

Pin for the scaffolding PR: `@biomejs/biome@2.6.7` if the PR is opened on
or after 2026-12-11T21:44Z; `2.6.6` before that, with the must-fail
fixtures below, which catch a skipped plugin either way.

### Advisories

GitHub Advisory Database, queried 2026-12-09T00:55Z
(`gh api "/advisories?ecosystem=npm&affects=@biomejs/biome"`): none.
Repository advisories, queried 2026-12-09T00:55Z
(`gh api repos/biomejs/biome/security-advisories`): none published.

### Platforms

The installation page's table of supported platforms lists Windows
`win32-arm64` and `win32-x64`, macOS `darwin-arm64 (Apple silicon)` and
`darwin-x64`, Linux `linux-arm64` and `linux-x64`, Linux (musl)
`linux-arm64-musl` and `linux-x64-musl`, and Android `android-arm64` and
`android-x64`; it says to "Use the Linux variant inside Windows Subsystem
for Linux (WSL)". The npm platform packages match the table. All three
OSes on x64 and arm64 are covered (D7141-004). `engines.node` is
`>=14.21.3`, met by every Node viewsesh uses.

### Fit with viewsesh

Formatter and languages: the language-support page
(biomejs.dev/introduction/language-support) marks parsing, formatting and
linting "Supported" for JavaScript, TypeScript, JSX, TSX, JSON, JSONC and
CSS, and GritQL plugins "Supported" for all of these. The same page says
"Biome supports TypeScript version 5.9". Whether Biome parses every
TypeScript 6 or 7 construct is unknown; the Phase 2 test and the
scaffolding's first `biome ci` over the strict code base answer it. Biome
has no TypeScript peer dependency (`peerDependencies` is empty), which is
why [7141-5](../../research/7141-5-oss-devops-plan.md) chose it over
`typescript-eslint`, whose peer range ends below TypeScript 6.1 (C17).

CI behaviour: `biome ci` "Runs formatting checks, linting checks, and
assist actions in CI without modifying files"; `--error-on-warnings`
"Exits with an error status if any warning diagnostics are emitted";
`--reporter=github` writes GitHub annotations; `--max-diagnostics=none`
removes the default limit of 20 (biomejs.dev/reference/cli). Several of
the rules below default to severity "information", which
`--error-on-warnings` does not cover, so viewsesh sets each to `"error"`.

Plugins (biomejs.dev/guides/plugins): GritQL plugins "describe the code you want
to find by showing what it looks like" and report through
`register_diagnostic()`; they "cannot use information such as the semantic model
or the path of the file", but each plugin entry takes an `includes` list of
globs, negations included, which scopes it to paths. JavaScript plugins can use
"the syntax tree, the semantic model, and the path of the file" but are in
"Developer Preview": "Breaking changes can happen in patch releases". viewsesh
uses GritQL plugins only. Path scoping of rules uses `overrides[].includes`
(biomejs.dev/reference/configuration). `includes` on plugins exists since 2.5.0,
and globs are matched against paths relative to the configuration file since
2.6.2 (release notes).

#### Assumption T1, rule by rule

T1 (brief): "Biome can stand in for every ESLint rule the repository's
documents name". Result: **partly falsified**. Biome's built-in rules
cover the import, global, console, test-focus, lines-per-function and
warning-gate rules; the syntax bans of `no-restricted-syntax` need GritQL
plugins written by the project; the complexity metric differs; and the
`RenderValue` rule (REQ-UI-008) is not a lint rule Biome can express.
Biome's ESLint-to-Biome mapping table (biomejs.dev/linter/rules, ESLint
section) maps `no-restricted-imports`, `no-restricted-globals`,
`no-restricted-properties` and `no-console` to Biome rules and has no row
for `no-restricted-syntax`.

| # | Required by | ESLint mechanism named | Biome equivalent (group, since) | Status | Notes |
|---|-------------|------------------------|---------------------------------|--------|-------|
| 1 | REQ-SEC-009: main, utility, update, preload and CLI code import no `node:http`, `https`, `http2`, `net`, `tls`, `dgram`, `dns`, `undici`, Electron `net` or `autoUpdater`, except the modules RFC-0010 REQ-SEC-309 names (RFC-0001 v1.7 and its test plan) | `no-restricted-imports` | `style/noRestrictedImports` (1.6.0), `paths` per module and `importNames` for `electron`; covers static and dynamic `import`, `require` and re-exports | met | Scope with `overrides[].includes`, negating the modules RFC-0010 REQ-SEC-309 names. List both `http` and `node:http` forms (the rule matches module names as written; inferred from the examples, checked by the Phase 2 test) |
| 2 | REQ-SEC-009: no reference to `fetch`, `WebSocket` or `EventSource`, with the same exception | `no-restricted-globals` | `style/noRestrictedGlobals` (1.0.0), `deniedGlobals` with a message each | met for bare names | A member access such as `globalThis.fetch` is a property, not a global name: ban it with the nursery rule `nursery/noJsRestrictedProperties` (2.5.6, "experimental") or a GritQL plugin. The startup replacement of the globals (REQ-SEC-009, second clause) and the bundle scan stay the backstop |
| 3 | REQ-SEC-011: no `dangerouslySetInnerHTML` in renderer code | `no-restricted-syntax` | `security/noDangerouslySetInnerHtml` (1.0.0, recommended, error) | met when enabled explicitly | A `react`-domain rule: in the Phase 2 run it did not report in a package that declares no `react` until the configuration enabled it, so the renderer override sets it to `"error"` (section "Install method"; S10, S11, S13) |
| 4 | REQ-SEC-011: no `innerHTML`, `outerHTML`, `insertAdjacentHTML`, `document.write`, `srcdoc`, `DOMParser` or `createContextualFragment`, except in one allow-listed module (REQ-UI-056) | `no-restricted-syntax` | no built-in rule; GritQL plugins, one per sink, scoped to renderer paths with the allow-listed module negated in `includes` | met with plugins | Plugins are project code: each needs a must-fail fixture (agentic development, Backlog, "Harness canaries"). `nursery/noJsRestrictedProperties` could ban the properties, but nursery rules "can change at any time" |
| 5 | REQ-SEC-011: no `<webview>` | `no-restricted-syntax` | `correctness/noRestrictedElements` (2.0.0), `elements` option, "Same as react/forbid-elements" | met | |
| 6 | Agentic development section I: renderer code imports no Node built-in | `no-restricted-imports` | `correctness/noNodejsModules` (1.5.0); "Type-only imports are ignored" | met | The rule "doesn't trigger if there are dependencies declared in the package.json that match the name of a built-in Node.js module": keep such packages out of the renderer's `package.json` |
| 7 | Section I and RFC-0001 Components: `packages/core` imports no Electron, DOM or network module | `no-restricted-imports` | `noRestrictedImports` in an override for `packages/core/**`; DOM globals (`window`, `document`, `navigator`) through `noRestrictedGlobals` | met | Also leave `DOM` out of the core package's TypeScript `lib`, so the type checker rejects DOM types |
| 8 | Section I: only the provenance module imports the hash API | `no-restricted-imports` | `noRestrictedImports` with `importNames` (`createHash`) for `node:crypto`, in an override that excludes the provenance module | met | |
| 9 | RFC-0003 REQ-SEC-100: adapter modules import no file-system, network, process or worker API and no `createDecipheriv` ("Static rule") | not named | `noRestrictedImports` (`node:fs`, `node:fs/promises`, `node:child_process`, `node:worker_threads`, network modules; `importNames` `createDecipheriv`) plus `noRestrictedGlobals` (`process`) | met | |
| 10 | Section D "Assertion strength": no `console` in test files | `no-console` for tests | `suspicious/noConsole` (1.6.0) in an override for test globs | met | |
| 11 | Section D: "an assertion rule" (eval) | not named | `suspicious/useExpect` (2.4.2): "Ensure that test functions contain at least one expect() or similar assertion" | met | Allows `assert`, `expectTypeOf` and `assertType` |
| 12 | Section D test-integrity rules: no `.only`, `.skip` | (CI job) | `suspicious/noFocusedTests` (1.6.0), `suspicious/noSkippedTests` (1.6.0) | met | The `test-integrity` CI job stays the gate; the lint gives earlier feedback |
| 13 | Section E "Quality ratchet": the built-in `complexity` rule | `complexity` | `complexity/noExcessiveCognitiveComplexity` (1.0.0); Biome lists it as "Inspired from complexity", not "Same as"; it scores Cognitive Complexity (SonarSource's algorithm), default maximum 15 | partial | A different metric: thresholds do not carry over. Biome's mapping table has no rule that is "Same as" `complexity` |
| 14 | Section E: `max-lines-per-function` | `max-lines-per-function` | `complexity/noExcessiveLinesPerFunction` (2.0.0), "Inspired from max-lines-per-function"; counts lines of the function body; `maxLines` default 50, `skipBlankLines`, `skipIifes` | met | Counts the body only, not the declaration |
| 15 | Section E: `--max-warnings 0` | `--max-warnings 0` | `biome ci --error-on-warnings` | met | Rules that default to "information" are set to `"error"` |
| 16 | RFC-0001 Theming and REQ-UI-005: "a lint rule bans literal colours, sizes and font names in components" | not named (ESLint implied by the lint stack) | CSS: `style/noHexColors` (2.3.14) bans hex colours only; GritQL plugins with `language css;` for colour functions, sizes and `font-family` outside the tokens file; a GritQL plugin for inline `style` objects in TSX | met with plugins | Only hex colours have a built-in rule |
| 17 | RFC-0001 v1.6 Session view rendering and REQ-UI-008: "Every rendered value is a typed `RenderValue` ... enforced by a lint rule"; test plan "Lint: every rendered value is a `RenderValue`" | not named | none: the rule needs the type of each rendered expression; GritQL plugins see syntax only, and JavaScript plugins (Developer Preview) list a semantic model, not type information | not met | The documents name no ESLint rule for it; a custom type-aware rule would need `typescript-eslint`, whose TypeScript peer range ends below 6.1 (7141-5 C17). Proposal 5 below, applied in RFC-0001 v1.7: the type checker and a GritQL rule enforce it |
| 18 | RFC-0001 v1.6 test plan: "every method and registry ID resolves in the bundled methodology" (REQ-UI-028), filed under "Lint" | not named | not a lint concern: a unit test reads the registry and the methodology's headings | n/a | Proposal 5 below, applied in RFC-0001 v1.7: a unit test |

Agentic development section I, before v1.6, named "ESLint built-in
`no-restricted-imports` and `no-restricted-syntax`" plus unit tests; no
ESLint Electron plugin is named anywhere in the repository's documents
(7141-5 Verification V27 concerned section I's "lint rules", which rows
1 to 9 cover).

#### Proposals for the session commander (old -> new)

These are the document changes Biome needed once approved (D7141-069);
the record made none itself. All six are applied on `main`:
1 to 3 in [agentic development](../agentic-development.md) v1.6 (sections
D, E and I), 4 and 5 in RFC-0001 v1.7 (the test plan's lint row, "Session
view rendering" and the REQ-UI-008 and 028 test row), and 6 needs no text.
The old and new texts below are kept as the proposals were made.

1. [agentic development](../agentic-development.md), section D,
   "Assertion strength", "Enforced by": old "ESLint `no-console` for
   tests; an assertion rule; a weak-assertion report in the PR body" ->
   new "Biome `noConsole` for tests; Biome `useExpect` as the assertion
   rule; a weak-assertion report in the PR body". Status: old "adopt
   (`no-console`); eval (rule); plan (report)" -> new "adopt (`noConsole`,
   `useExpect`); plan (report)".
2. Section E, "Quality ratchet": old "ESLint with `--max-warnings 0` and
   the built-in `complexity` and `max-lines-per-function` rules" -> new
   "Biome (`biome ci --error-on-warnings`) with `noExcessiveCognitiveComplexity`
   and `noExcessiveLinesPerFunction` at level error".
3. Section I, "Architecture boundaries", "Enforced by": old "ESLint
   built-in `no-restricted-imports` and `no-restricted-syntax`; a unit
   test asserts every `BrowserWindow`'s `webPreferences` and the CSP" ->
   new "Biome `noRestrictedImports`, `noRestrictedGlobals` and
   `noNodejsModules`, and GritQL plugins with must-fail fixtures; a unit
   test asserts every `BrowserWindow`'s `webPreferences` and the CSP".
4. RFC-0001 test plan, row for REQ-SEC-009 and 011: old "Lint over
   first-party source (`no-restricted-imports`, `no-restricted-globals`,
   `no-restricted-syntax`), since bundled libraries such as React contain
   the banned sinks" -> new "Lint over first-party source (Biome
   `noRestrictedImports`, `noRestrictedGlobals`,
   `noDangerouslySetInnerHtml`, `noRestrictedElements` and GritQL
   plugins, each with a must-fail fixture), since bundled libraries such
   as React contain the banned sinks".
5. RFC-0001 "Session view rendering": old "Every rendered value is a
   typed `RenderValue` (field, computed or derived), enforced by a lint
   rule (REQ-UI-008)." -> new "Every rendered value is a typed
   `RenderValue` (field, computed or derived), enforced by the type
   checker: gutter, band, library and panel components take only
   `RenderValue` props and render them through one component, and a
   GritQL rule bans any other JSX expression child in those components
   (REQ-UI-008)." Test plan row: old "Lint: every rendered value is a
   `RenderValue`; every method and registry ID resolves in the bundled
   methodology" -> new "Typecheck and lint: every rendered value is a
   `RenderValue`; unit: every method and registry ID resolves in the
   bundled methodology".
6. RFC-0001 "Theming and fonts": no text change; the scaffolding PR
   names `noHexColors` and the GritQL style plugins as "the lint rule".

### Install method

The scaffolding adds `@biomejs/biome` to the root `package.json` as an
exact dev dependency, `biome.jsonc` at the root (pull request #25), and
the GritQL plugins under `tools/`, each with a test that generates its
must-fail fixture in a temporary directory (RFC-0008 v1.1, REQ-BLD-021):

```sh
npm install --save-exact --save-dev @biomejs/biome@2.6.7
```

No install script runs (none published), so npm's install-script policy
needs no entry; npm picks the platform package by `os`, `cpu` and `libc`.
No platform gap.

Three settings of the scaffolding's `biome.jsonc` follow from the Phase 2
run (section "Phase 2 test") and from pull request #25:

- **`files.includes` lists file extensions.** Biome 2.6.6 also formats
  Markdown and YAML (mission 305f-11-biome's finding), so `files.includes`
  names the extensions of the languages Biome serves in viewsesh,
  TypeScript, JavaScript, JSON and CSS (`**/*.ts`, `**/*.json`,
  `**/*.css` and their variants such as `**/*.tsx` and `**/*.jsonc`), and
  leaves Markdown and YAML out; markdownlint lints the Markdown
  ([markdownlint-cli2.md](markdownlint-cli2.md)).
- **`noDangerouslySetInnerHtml` set explicitly.** Biome lists the rule as
  recommended and in the `react` domain, and turns on a domain's
  recommended rules "automatically when your project depends on it", for
  `react` from `>=16.0.0` (S13). In the Phase 2 run, in a package with no
  `react` dependency, the rule did not report until the configuration
  enabled it (S10, S11). The renderer override sets
  `"security": { "noDangerouslySetInnerHtml": "error" }`, so REQ-SEC-011's
  check does not depend on Biome detecting a `react` dependency. Setting
  `linter.domains.react` to `"recommended"` also made the rule report
  (S11), but it turns on every recommended React rule in every file: a
  separate choice for the scaffolding, not needed for REQ-SEC-011.
- **`preset` in place of `recommended`.** 2.6.6 reports
  `"recommended": true` under `linter.rules` as deprecated: "Use preset
  instead" (S10). Its schema gives `linter.rules.preset` the values
  `recommended`, `all` and `none`, default `recommended` (S14). Write
  `"preset": "recommended"` by hand: `biome migrate` in 2.6.6 rewrites
  `"recommended": true` as `"preset": "none"`, which turns the recommended
  rules off (S12), a bug its 2.6.10 release notes record as fixed (S15).

### Flags

No hard blocks and no yellow flags under the criteria (organization
publisher, 6 maintainers, a release 6 days before this record,
provenance attestations, dual MIT and Apache-2.0 licence, no advisory).
Two disclosures:

```text
I'd suggest Biome for this, but note:
- It does not cover every rule the documents give ESLint: the
  no-restricted-syntax bans need project-written GritQL plugins with
  must-fail fixtures, its complexity rule scores Cognitive Complexity and
  is only "inspired from" ESLint's complexity, and REQ-UI-008's
  RenderValue rule needs the type checker instead (proposals 1 to 5).
- 2.6.6, the newest release old enough today, can silently skip a
  configured plugin (fixed in 2.6.7, eligible 2026-12-11).
Want to proceed, or should I look for alternatives?
```

Proposals 1 to 5 are now applied on `main` (section "Proposals for the
session commander").

### Recommendation

Recommend with disclosure: `@biomejs/biome@2.6.7` (or 2.6.6 before
2026-12-11T21:44Z), with GritQL plugins for the syntax bans and the
document changes above, now applied.

Against the ranked principles: (1) official endorsement: Biome's own
organization publishes it; it is the lint and format tool 7141-5 recommends,
since `typescript-eslint`'s peer range stops below TypeScript 6.1 (C17); (2)
provenance and security: SLSA provenance on the main and platform packages, no
install scripts, no advisory; (3) latest stable: one to four patches behind only
because of REQ-SEC-151; (4) cross-platform delivery: prebuilt binaries for every
OS and CPU viewsesh targets; (5) the same npm distribution everywhere; (6)
automation: `biome ci` in CI, `biome check --write` in hooks; (7) maintenance:
ten 2.6 patches in six weeks, 6 maintainers; (8) build time: no build step.

## Phase 2 test

Run after approval in an empty directory outside the repository. On Windows, use
Git Bash. Use 2.6.7 in place of 2.6.6 from 2026-12-11T21:44Z. `REQ-TST-*`
are throwaway test names; RFC-0000 defines no TST area.

```sh
mkdir biome-eval
cd biome-eval
npm init -y
npm view @biomejs/biome@2.6.6 scripts optionalDependencies
npm install --save-exact --save-dev @biomejs/biome@2.6.6
ls node_modules/@biomejs
npm audit
npm audit signatures
./node_modules/.bin/biome --version
mkdir -p plugins src/main src/renderer src/core styles test
cat > plugins/no-inner-html.grit <<'EOF'
`$target.innerHTML = $value` where {
  register_diagnostic(span = $target, message = "REQ-SEC-011: render transcript text as text, never innerHTML")
}
EOF
cat > plugins/no-dom-parser.grit <<'EOF'
`new DOMParser()` as $call where {
  register_diagnostic(span = $call, message = "REQ-SEC-011: no DOMParser in renderer code")
}
EOF
cat > biome.json <<'EOF'
{
  "plugins": [
    { "path": "./plugins/no-inner-html.grit", "includes": ["src/renderer/**", "!src/renderer/bundled-doc.tsx"] },
    { "path": "./plugins/no-dom-parser.grit", "includes": ["src/renderer/**"] }
  ],
  "formatter": { "indentStyle": "space", "indentWidth": 2 },
  "javascript": { "formatter": { "quoteStyle": "single" } },
  "linter": { "rules": { "preset": "recommended" } },
  "overrides": [
    {
      "includes": ["src/main/**"],
      "linter": { "rules": { "style": {
        "noRestrictedImports": { "level": "error", "options": { "paths": {
          "node:http": "REQ-SEC-009: no network modules",
          "http": "REQ-SEC-009: no network modules",
          "electron": { "importNames": ["net", "autoUpdater"] }
        } } },
        "noRestrictedGlobals": { "level": "error", "options": { "deniedGlobals": {
          "fetch": "REQ-SEC-009", "WebSocket": "REQ-SEC-009", "EventSource": "REQ-SEC-009"
        } } }
      } } }
    },
    {
      "includes": ["src/renderer/**"],
      "linter": { "rules": {
        "correctness": {
          "noNodejsModules": "error",
          "noRestrictedElements": { "level": "error", "options": { "elements": { "webview": "REQ-SEC-011" } } }
        },
        "security": { "noDangerouslySetInnerHtml": "error" }
      } }
    },
    {
      "includes": ["test/**"],
      "linter": { "rules": { "suspicious": {
        "noConsole": "error", "useExpect": "error", "noSkippedTests": "error", "noFocusedTests": "error"
      } } }
    },
    {
      "includes": ["src/core/**"],
      "linter": { "rules": { "complexity": {
        "noExcessiveCognitiveComplexity": { "level": "error", "options": { "maxAllowedComplexity": 1 } },
        "noExcessiveLinesPerFunction": { "level": "error", "options": { "maxLines": 3 } }
      } } }
    },
    {
      "includes": ["styles/**"],
      "linter": { "rules": { "style": { "noHexColors": "error" } } }
    }
  ]
}
EOF
cat > src/main/net.ts <<'EOF'
import http from 'node:http';
import { net } from 'electron';
export const refs = [http, net];
export const get = () => fetch('https://example.invalid');
EOF
cat > src/renderer/view.tsx <<'EOF'
import fs from 'node:fs';
export function View(p: { html: string }) {
  const d = document.createElement('div');
  d.innerHTML = p.html;
  const parser = new DOMParser();
  return <section data-x={String([fs, d, parser].length)}><div dangerouslySetInnerHTML={{ __html: p.html }} /><webview src="about:blank" /></section>;
}
EOF
cat > src/renderer/bundled-doc.tsx <<'EOF'
export function insertBundledDoc(el: HTMLElement, html: string): void {
  el.innerHTML = html;
}
EOF
cat > src/core/complex.ts <<'EOF'
export function pick(a: number, b: number): number {
  if (a > 0) {
    if (b > 0) return 1;
  }
  const c = a + b;
  return c;
}
EOF
cat > test/a.test.ts <<'EOF'
import { test } from 'vitest';
test('REQ-TST-201 logs and asserts nothing', () => {
  console.log('x');
});
test.skip('REQ-TST-202 skipped', () => {});
EOF
printf 'a { color: #fff; }\n' > styles/a.css
printf '{"a":1,   "b":[1,2]}\n' > src/data.json
./node_modules/.bin/biome inspect plugins
./node_modules/.bin/biome ci --error-on-warnings --max-diagnostics=none .
echo "exit $?"
rm -r src/main src/core styles test src/data.json src/renderer/view.tsx
./node_modules/.bin/biome ci --error-on-warnings --max-diagnostics=none src
echo "exit $?"
```

Expected result: the `npm view` output shows no `scripts` and the ten platform
packages; `node_modules/@biomejs` holds `biome` and only the host's platform
package (`cli-darwin-arm64` on the commander's Mac); both audits are clean.
No command prints a `DEPRECATED` notice for `biome.json`.
`biome inspect plugins` lists both plugins and their `includes`. The first
`biome ci` exits non-zero and reports at least: `noRestrictedImports` for
`node:http` and for `net` from `electron`; `noRestrictedGlobals` for `fetch`;
`noNodejsModules` for `node:fs`; the `no-inner-html` and `no-dom-parser` plugins
in `view.tsx`; `noDangerouslySetInnerHtml`; `noRestrictedElements` for
`webview`; `noConsole`, `useExpect` and `noSkippedTests` in the test file;
`noExcessiveCognitiveComplexity` and `noExcessiveLinesPerFunction` in
`complex.ts`; `noHexColors`; and a formatting difference in `data.json`. It
reports no plugin diagnostic for `bundled-doc.tsx` (formatting differences in
`biome.json`, the two `.grit` files, `view.tsx` and `a.css`, and an
`organizeImports` finding in the test file, also appear and do not matter).
The second run, over `src`, which now holds only the allow-listed module,
exits 0. Any expected diagnostic that does not appear is a finding: a plugin
pattern to fix, or a T1 row to correct before the scaffolding PR.

### Result on macOS arm64 (mission 7141-40)

Run 2026-12-09 on macOS arm64 (Darwin 27.0.0, Node 26.3.1, npm 11.16.0)
with 2.6.6 and v1.0's configuration. Windows and Linux were not run.

- `npm view` showed no `scripts` and the ten platform packages;
  `node_modules/@biomejs` held `biome` and `cli-darwin-arm64`; `npm audit`
  found 0 vulnerabilities; `npm audit signatures` verified 2 registry
  signatures and 2 attestations; `--version` printed 2.6.6;
  `biome inspect plugins` listed both plugins with their `includes` (S10,
  lines 23-115).
- The first `biome ci` exited 1 with 21 errors: every expected diagnostic
  but `noDangerouslySetInnerHtml`, and the formatting and `organizeImports`
  findings above; no plugin diagnostic for `bundled-doc.tsx`. The second
  run, over `src`, exited 0 (S10, lines 116-576).
- Each command that read the configuration printed a `DEPRECATED` notice
  for `"recommended": true` under `linter.rules` (S10, lines 89, 117 and
  559).
- Diagnosis: `biome lint` of `view.tsx` found 4 errors with v1.0's
  configuration, and 5, `lint/security/noDangerouslySetInnerHtml` among
  them, with the rule set in the renderer override or with
  `linter.domains.react` set to `"recommended"` (S11, lines 34-318).

v1.1's configuration was checked by mission 7141-42 with the same 2.6.6
binary, on copies of the test files in its own scratch directory, with no
install: no `DEPRECATED` notice; the first `biome ci` exited 1 with 22
errors, `noDangerouslySetInnerHtml` among them; the second exited 0. In
the same check, `biome migrate` without `--write` proposed
`"preset": "none"` for `"recommended": true`, and on a file holding
`debugger;` the recommended rule `noDebugger` reported under
`"recommended": true` and `"preset": "recommended"` but not under
`"preset": "none"` (S12).

## Sources

- S1: <https://biomejs.dev/linter/rules/> (the JavaScript, CSS and ESLint
  mapping sections), read with the chrome-devtools MCP, 2026-12-09
- S2: <https://biomejs.dev/linter/rules/no-restricted-imports/> and
  <https://biomejs.dev/linter/rules/no-restricted-globals/>, read with the
  chrome-devtools MCP, 2026-12-09
- S3: rule pages for `noConsole`, `noExcessiveCognitiveComplexity`,
  `noExcessiveLinesPerFunction`, `noJsRestrictedProperties`,
  `noDangerouslySetInnerHtml`, `noNodejsModules`, `useExpect`,
  `noFocusedTests`, `noSkippedTests`, `noRestrictedElements` and
  `noHexColors` under <https://biomejs.dev/linter/rules/>, fetched inside
  the chrome-devtools MCP browser page, 2026-12-09
- S4: <https://biomejs.dev/guides/plugins/>,
  <https://biomejs.dev/reference/cli/>,
  <https://biomejs.dev/installation/install-biome/>,
  <https://biomejs.dev/installation/upgrade-biome/> and
  <https://biomejs.dev/reference/configuration/>, fetched inside the
  chrome-devtools MCP browser page, 2026-12-09
- S5: <https://biomejs.dev/introduction/language-support/>, read with the
  chrome-devtools MCP (status icons read from the table), 2026-12-09
- S6: `npm view @biomejs/biome@<v>` with the fields `version`, `license`,
  `engines`, `dependencies`, `optionalDependencies`, `scripts`, `bin`,
  `dist.attestations`, `dist.signatures`, `maintainers` and
  `repository.url`, at 2.6.6 and 2.6.10;
  `npm view @biomejs/biome time dist-tags`; and
  `npm view <platform package>@2.6.10` with `os`, `cpu`, `libc`,
  `scripts`, `license` and `dist.attestations` for eight platform
  packages; 2026-12-09T00:55Z (script `probe-tst.py` in the mission
  scratch directory)
- S7: `https://api.npmjs.org/downloads/point/last-week/@biomejs/biome`,
  2026-12-09T00:55Z
- S8: `gh api repos/biomejs/biome`,
  `gh api repos/biomejs/biome/security-advisories` and
  `gh api "/advisories?ecosystem=npm&affects=@biomejs/biome"`,
  2026-12-09T00:55Z; `gh api repos/biomejs/biome/contents/`,
  2026-12-09T01:04Z
- S9: `gh api "repos/biomejs/biome/releases?per_page=100"` (release notes
  of 2.5.0 to 2.6.10) and `gh api repos/biomejs/biome/pulls/12955`,
  2026-12-09T01:04Z
- S10: mission 7141-40 Phase 2 run, `biome.log` (script `t-biome.sh`,
  inputs `src-biome/`), in the session scratch
  `.scratch/session-7141-40p2/`, not committed
- S11: the same run's diagnosis, `biome-diag.log` (script
  `t-biome-diag.sh`), same directory, not committed
- S12: mission 7141-42's check of v1.1's configuration with 7141-40's
  installed 2.6.6, `verify-biome.log` and `verify-preset.log` (scripts
  `verify-biome.sh`, `verify-preset.sh`, configuration `biome-new.json`),
  in `.scratch/worktrees/7141-42-record-fixes/.scratch/session-c324-2/`,
  not committed, 2026-12-09T02:34Z
- S13: <https://biomejs.dev/linter/rules/no-dangerously-set-inner-html/>
  and <https://biomejs.dev/linter/domains/> (the introduction and the
  React section), read with the chrome-devtools MCP, 2026-12-09
- S14: `configuration_schema.json` of `@biomejs/biome` 2.6.6, read from
  7141-40's installed copy (definitions `Rules`, `PresetConfig`,
  `LinterConfiguration` and `RuleDomainValue`), 2026-12-09
- S15: `gh api "repos/biomejs/biome/releases?per_page=12"`, release notes
  of 2.6.10 (pull request 13595, issue 10716), 2026-12-09T02:35Z
