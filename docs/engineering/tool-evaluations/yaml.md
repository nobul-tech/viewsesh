# yaml tool evaluation

**Intent**: **Purpose**: Record the `/tool-eval` evaluation of a YAML
parser for the `tools/repo-check` checks that read the workflows and the
Dependabot file (RFC-0008, "Test plan"), and answer the commander's
questions on it (RFI 7141-100; approved in D7141-136), so pull requests
that add or move the pin can cite this record (REQ-SEC-151). **Scope**:
The npm package `yaml` (eemeli/yaml), the compared `js-yaml` and
`@std/yaml`, and the options without a parser package, a parser written in
the repository included. NOT integration code (the checks themselves). NOT
the YAML that release-please reads ([release-please.md](release-please.md)).
**Audience**: The commander, and the agents who build `tools/repo-check`.

v1.0 (2026-12-09), mission 305f-2-records-yaml (delegate of
7141-70-scaffolding).
v1.1 (2026-12-09): independent doc review 305f-2-docrev-1: the
Requirements lead-in names every source its rows cite; the Phase 2 test
says what replaces `<viewsesh checkout>`; one paragraph rewrapped. Then
the author: "Alternatives" cites D7141-058 only for the language of a
parser written in the repository, and REQ-BLD-093 for REQ-SEC-152.
v1.2 (2026-12-09), the author, after doc review 305f-2-docrev-2 of
[release-please.md](release-please.md): S8 names where Darwin 27.0.0
comes from.
v1.3 (2026-12-09), mission 305f-8-yaml-answers (delegate of
7141-70-scaffolding): section "The commander's questions (RFI
7141-100)"; status tentatively approved; `yaml`'s security policy found
in `docs/SECURITY.md` and `js-yaml`'s in its organization's `.github`
repository, so the Verdict, Facts and yellow flags no longer say there
is none; two disclosures added; the verdict is otherwise unchanged;
sources S10 to S17.
v1.4 (2026-12-09): independent doc review 305f-8-docrev: links to
AGENTS.md and to the sections "Alternatives" and "Alternatives
compared"; `@stoplight/yaml`'s fork named; S17 and one bullet rewrapped.
Then the author, on the review's two findings: the first answer gives
the median issue reply, not "most issues within a day", and "Maintenance"
names the three issues of October and November 2026 with no reply.
v1.5 (2026-12-12), mission 717a-17-accept-rfcs: updates Status to record the
confirmed approval (D7141-136, confirming tentative approval D7141-121 /
RFI 7141-100).
v1.6 (2026-12-12): independent doc review 39bc-5-docrev-toolevals (Intent
and "Use in viewsesh" reflect D7141-136 and D7141-122; "Platforms" notes
pull request #47's pin and tests in `tools/repo-check`; version block
joined).

Status: approved (D7141-136, confirming tentative approval D7141-121 /
RFI 7141-100). Phase 2 test: run on macOS arm64 under Node 26.3.1 on
2026-12-09, passed; not run under Node 24, on Windows or on Linux (section
"Phase 2 test command").

## The commander's questions (RFI 7141-100)

The commander: "100) tentatively approve.  is the repo well maintained?
audited? is there no better option?" Each answer comes first, then its
evidence, gathered on 2026-12-09 (S4, S10 to S17).

### Answers

1. **Well maintained?** Yes, actively, by one person: a release every one
   to four months and a median first reply to issues of 0.9 days, but one
   account writes most commits and alone can publish, and nothing has been
   committed since 2026-09-23.
2. **Audited?** No third-party security audit was found, but the project
   scores 7.3 of 10 on the OpenSSF Scorecard, runs property-based fuzz
   tests, CodeQL and the YAML and JSON test suites in CI, and has had two
   advisories since 2018, each fixed in a patch release before it was
   published.
3. **No better option?** None was found: `js-yaml` has thirteen
   advisories and a runtime dependency, `@std/yaml` is a JSR-only port of
   an old `js-yaml`, GitHub's own TypeScript workflow parser uses `yaml`,
   and the options without a parser package either still need one, give
   up comments and duplicate-key errors, or must match GitHub's parser by
   hand.

### Maintenance

- Releases from 2024-12-09 to 2026-12-09: nine of 2.x (2.7.0 on
  2024-12-31 to 2.9.1 on 2026-09-11), 1.10.3 (a security backport,
  2026-03-21) and three 3.0.0 prereleases, each with a GitHub Release; the
  longest wait between 2.x releases was 123 days, 2.9.0 to 2.9.1 (S10).
- Commits on `main` since 2024-12-01: 174, in 20 of the 24 months (none
  in February and October 2025 or in October and November 2026); the last
  on 2026-09-23 (S10).
- Response, over every issue and pull request opened since 2025-12-01 by
  someone other than the maintainer: he answered 25 of 30 issues, median
  first reply 0.9 days, and 30 of 44 pull requests, median 4 days; 18
  issues closed, median 15.9 days; 13 of the 30 got a reply within a day.
  Of the six issues opened in October and November 2026, three were
  answered within a day (#735, #739, #743) and three have no reply (#729,
  #733, #740); 13 of the 15 pull requests opened since 2026-10-10 have no
  reply (S11).
- Open: 30 issues and 20 pull requests, the oldest from 2021-06-14 (S11).
- Bus factor: `eemeli` wrote 137 of the 174 commits (79 %) and `43081j`
  26 (15 %); all time, 1,587 commits against 26 for the next contributor.
  The npm package has one maintainer, `eemeli`, so no one else can
  publish a fix (S10). If he stops, the exact pin keeps working, and a
  fork or a switch of parser touches only `tools/repo-check`.
- Support policy, `docs/SECURITY.md` (since 2022-04-03, last updated
  2026-09-12): "Security updates will be provided for the most recent
  minor v1 and v2 releases of `yaml`"; reports go through GitHub's private
  vulnerability reporting, which is on, with a reply "within two weeks"
  for reports written by people (S10).
- CI (`nodejs.yml`): the tests on Ubuntu, Windows and macOS under Node
  20.19.0, 22.12.0, 24.0.0 and the latest, with the yaml-test-suite (the
  maintainer's fork) and the JSONTestSuite as submodules; four sub-tests
  of three suite cases are skipped, each with its reason
  (`tests/yaml-test-suite.ts`). Its workflows pin Actions by tag
  (`actions/checkout@v4`), not by SHA (S13).

### Audits

- Third-party audit: none found. OSTIF's site search for "yaml" finds only
  its audit of Symfony YAML (PHP); neither repository's code holds
  "audit" or "pentest" except `js-yaml`'s changelog, and the one issue
  matching "security audit", `js-yaml` #476, asks about an `npm audit`
  warning (S14).
- OpenSSF Scorecard (API, Scorecard v5.7.0): `eemeli/yaml` 7.3 of 10 on
  2026-12-07, with 10 for Maintained, Security-Policy, Dangerous-Workflow,
  Binary-Artifacts, License and Fuzzing, 9 for SAST and Token-Permissions,
  and low scores for Code-Review 1 (4 of 26 changesets approved),
  Pinned-Dependencies 2, Branch-Protection 3 and CII-Best-Practices 0;
  `nodeca/js-yaml` 6.7 on 2026-11-30 (S12).
- Fuzzing: no OSS-Fuzz project for `yaml`; `tests/properties.ts` runs
  fast-check property tests (random values stringified, then parsed back
  and compared), which Scorecard counts as fuzzing. `js-yaml` has an
  OSS-Fuzz project (a Jazzer.js target from 2023) (S13).
- Advisories, all time, two, both denial of service by crafted input,
  neither affecting 2.9.1: GHSA-f9xv-q969-pqx4 (high, CVE-2023-2251, an
  uncaught exception), fixed in 2.2.2 on 2023-04-24 and published the
  same day; GHSA-48c2-rrv3-qjmp (medium, CVE-2026-33532, a stack overflow
  on deeply nested collections), fixed in 2.8.3 and in 1.10.3 on
  2026-03-21 and published on 2026-03-23. When each was reported is not
  public (S4).
- What a crafted input could do here: the checks parse only the
  repository's own workflow and Dependabot files, which pull requests
  review, so such a crash fails a check; it reaches no user.

### Alternatives compared

What the checks need (RFC-0008 "Test plan" for REQ-BLD-010, 030, 050,
053, 068, 078, 079, 093 and 095): every key and scalar of
`.github/workflows/*.yml` and `.github/dependabot.yml` read as GitHub
reads it (events, jobs, runners, permissions, each step's `uses`, `run`,
`with` and `env`; Dependabot's schedule, cooldown and groups), values
compared as written, and malformed files and duplicate keys reported with
their file.

| Option | Reads what the checks need | Releases; commits (24 months) | Publishers; top author | Median first reply since 2025-12-01 | Advisories; Scorecard; fuzzing | Dependencies; registry |
|--------|----------------------------|-------------------------------|------------------------|-------------------------------------|--------------------------------|------------------------|
| `yaml` 2.9.1 | yes: YAML 1.2 core, errors with line and column, duplicate keys refused (S5, S8) | 9 of 2.x, 1 backport, 3 prereleases; 174 | npm `eemeli` only; 79 % | issues 0.9 days (25 of 30), pull requests 4 days (30 of 44) | 2; 7.3; fast-check property tests | none; npm |
| `js-yaml` 5.5.0 | yes: YAML 1.2 core by default (S6); errors and duplicate keys not tested here | 25 (14 of 5.x), the first on 2025-11-12; 331, all since November 2025 | npm `vitaly` only; 98 % (`puzrin`) | issues 0.5 days (30 of 34), pull requests 0.2 days (29 of 31), all closed | 12 in the database and 1 in the repository only, 10 of them since 2025-11-14; 6.7; OSS-Fuzz | `argparse`; npm |
| `@std/yaml` 1.3.0 (Deno standard library) | "generally supports" YAML 1.2, as a port of `js-yaml` 3.13.1; not tested | 12 (1.0.6 on 2025-04-24 to 1.3.0 on 2026-09-24); 41 to `yaml/` | organization `denoland`; 44 % (`timreichen`) | not measured: one tracker for the whole library, 334 open | none listed; no Scorecard result; not checked | not checked; JSR only, so npm needs `@jsr:registry=https://npm.jsr.io` in `.npmrc` |
| actionlint 1.7.12 output (approved, D7141-063) | no: `-format` renders "a sequence of error objects", and none of its 13 flags prints the parsed workflow | see [actionlint.md](actionlint.md) | see its record | see its record | see its record | already planned for CI |
| SchemaStore `github-workflow.json` and `dependabot-2.0.json` | no: a JSON Schema checks a file's shape, not this repository's values, and validating YAML against one still needs a YAML parser | n/a | n/a | n/a | n/a | a JSON Schema validator, not evaluated |
| Workflows written as JSON, read by `JSON.parse` | partly: YAML 1.2 is "a strict superset of JSON", but JSON has no comments (94 comment lines in the three files today), `JSON.parse` keeps the last of two duplicate keys with no error, and whether GitHub and Dependabot accept such files was not tested | n/a | n/a | n/a | n/a | none |
| A parser for the subset, in `tools/repo-check` | only if it reads every file as GitHub does: the three files use flow mappings and sequences, 8 block scalars, 24 lines with `${{ }}` expressions, comments and quoted strings; `yaml`'s `src/` holds 79 files | ours | ours | n/a | its own tests only | none |

Sources for the table: S1, S4 to S6, S8, S10 to S17.

- GitHub's TypeScript workflow parser, `@actions/workflow-parser` 0.3.62
  (repository `actions/languageservices`), depends on `yaml` `^2.0.0-8`
  (S15).
- `js-yaml` answers faster today, but it had no commit from December 2024
  to October 2025, and ten advisories in the thirteen months since
  ([Alternatives](#alternatives)).
- Not compared further: `yaml-ast-parser` 0.0.43, whose registry entry
  last changed on 2022-06-29 (inactive more than two years, a hard
  block), and `@stoplight/yaml` 4.3.0, a wrapper over Stoplight's fork of
  `yaml-ast-parser` with four runtime dependencies (S15).

### Effect on the verdict

The evidence leaves the verdict as it was. It corrects v1.2 on one point:
`yaml` has a security policy and private vulnerability reporting, and
`js-yaml` takes its policy from its organization's `.github` repository;
GitHub's community profile API reports neither, and v1.2 relied on it.
It adds two disclosures: no commit since 2026-09-23, with 13 pull
requests unanswered, and no third-party audit.

## Verdict

Recommend with disclosure: `yaml` 2.9.1, the newest release, published
89 days before this record, as an exact-pinned dependency of the
`tools/repo-check` workspace. It has no runtime dependency, no install
script and no advisory that affects 2.9.1; it parses YAML 1.2 with the
core schema by default, reports each error with its line and column, and
refuses duplicate keys. Disclosed: one maintainer on a personal account,
no npm provenance, no third-party audit, and no commit since 2026-09-23
([the commander's questions](#the-commanders-questions-rfi-7141-100)).
`js-yaml` 5.5.0 meets the requirements too but carries a runtime
dependency and ten advisories since November 2025; a parser written in
the repository would be the larger risk ([Alternatives](#alternatives)).

## Use in viewsesh

- RFC-0008 "Test plan": the workflow and Dependabot checks parse YAML.
  They read `.github/workflows/*.yml` for the test plan's workflow checks
  (for example REQ-BLD-030, 035, 050, 053, 093 and 095) and
  `.github/dependabot.yml` for REQ-BLD-068. The rulesets
  (`.github/rulesets/*.json`) are JSON and need no YAML parser.
- [AGENTS.md](../../../AGENTS.md#hard-rules) allows no new dependency
  without a tool evaluation, and the commander approves each tool at its
  Phase 2 gate ([records index](README.md)); this record asked for that
  approval, given tentatively (D7141-121, RFI 7141-100) and confirmed in
  D7141-136.
- release-please (chosen in D7141-122) depends on `yaml` `^2.2.2`, which
  resolves to the same 2.9.1 ([release-please.md](release-please.md)).

## Requirements

The requirements come from the mission brief of 305f-2-records-yaml.
Each row cites what checked it: the package metadata (S1), the
repository (S3), the documentation (S5), the installed code (S7) or the
Phase 2 run (S8).

| Requirement | `yaml` 2.9.1 |
|-------------|--------------|
| YAML 1.2, core schema | the default: version 1.2, schema `core` (S5); `on` stays the string `on`, `yes` stays `yes` (S8) |
| Values kept exactly | no date or YAML 1.1 octal coercion: `2026-12-09` stays a string, `0777` is the integer 777; numbers are numbers (`1.10` becomes `1.1`), so a check that compares values as written reads each scalar's `source` (`1.10`, `0777`) or parses with `schema: 'failsafe'`, where every scalar is a string (S7, S8) |
| No install script | none: no `preinstall`, `install` or `postinstall` (S1, S8) |
| Runtime dependencies | none (S1, S8) |
| ESM | importable from ES modules, named exports included; its Node entry point is CommonJS (`dist/index.js`), its browser entry ESM (S1, S7, S8) |
| Types | bundled: `dist/index.d.ts`; typings need TypeScript 3.9 or later (S1, S5) |
| Node 26 and 24 | `engines.node` is `>= 14.6`; passed under 26.3.1, not run under 24 (S1, S8) |
| Licence | ISC, MIT-compatible (S1, S3) |
| Malformed input | `parse` throws `YAMLParseError` with `code` and one-based `linePos` (S5, S8) |

Parser options that matter for the checks (S5): `uniqueKeys` (default
true: a duplicate key is an error), `prettyErrors` (default true: line
and column in each error), `strict` (default true), `merge` (off under
YAML 1.2), `maxAliasCount` (default 100, against alias expansion) and
`resolveKnownTags` (default true: an explicit `!!timestamp` tag still
makes a date; plain dates stay strings).

## Facts

| Field | `yaml` | `js-yaml` | Source |
|-------|--------|-----------|--------|
| Latest version | 2.9.1 (2026-09-11T20:30:10Z); `next` is 3.0.0-2, an ESM-only prerelease | 5.6.0 (2026-12-09T16:32:04Z) | S1 |
| Newest version at least 30 days old (REQ-SEC-151) | 2.9.1, 89 days | 5.5.0 (2026-10-15T23:28:37Z, 54 days); 5.5.1 qualifies on 2027-01-05 | S1 |
| Licence | ISC | MIT | S1, S3 |
| Publisher | personal account `eemeli`; npm maintainer `eemeli` only | organization `nodeca`; npm maintainer `vitaly` only | S1, S3 |
| Contributors | `eemeli` 1,587 commits, next 26 | `ixti` 424, `puzrin` 323, next 74 | S3 |
| Adoption | 1,716 stars; 343,864,738 downloads, week 2026-12-02 to 08 | 6,642 stars; 428,082,504 downloads, same week | S2, S3 |
| Release cadence | 2.8.3 (03-21), 2.8.4 (05-02), 2.9.0 (05-11), 2.9.1 (09-11), all 2026; GitHub Releases | 14 releases of 5.x since 2026-06-20, with 4.x and 3.x maintained beside it; no GitHub Releases | S1, S3 |
| Runtime dependencies | none | `argparse` `^3.0.3` | S1 |
| Default schema | YAML 1.2 core | YAML 1.2 core (`CORE_SCHEMA`) | S5, S6 |
| Conformance | passes the yaml-test-suite (its documentation) | passes the YAML Test Suite (its README) | S5, S6 |
| Install-time scripts | none | none | S1 |
| npm provenance | none on 2.9.1 or 3.0.0-2; registry signature present | none on 5.5.0 to 5.6.0; registry signature present | S1, S8 |
| Unpacked size | 686,297 bytes, 233 files | 1,626,579 bytes, 13 files (5.5.0) | S1 |
| Advisories, all time | 2: GHSA-f9xv-q969-pqx4 (high, fixed 2.2.2), GHSA-48c2-rrv3-qjmp (medium, fixed 2.8.3) | 12 in the advisory database, 9 of them since 2025-11-14; one more published only in the repository on 2026-12-06 (GHSA-2xrw-5p2q-h55j, 3.x and 4.x) | S4 |
| Advisories affecting the pin | none | none (each 5.x range ends at 5.4.0 or earlier) | S4 |
| Security policy | `docs/SECURITY.md` (since 2022-04-03): security updates for the newest v1 and v2 minor releases; private vulnerability reporting on; GHSA-48c2-rrv3-qjmp was published through the repository's advisories | `SECURITY.md` of the organization's `nodeca/.github` repository; private vulnerability reporting on | S4, S10 |

## Hard blocks and yellow flags

Hard blocks: none against aitools `reference/tool-evaluation-criteria.md`.
`eemeli/yaml` is the canonical upstream, not a fork; it was last pushed on
2026-09-23 and released on 2026-09-11; no advisory affects 2.9.1.

Yellow flags, in the criteria's disclosure format:

> I'd suggest `yaml` for this, but note:
>
> - Yellow flag: sole maintainer on a personal account, no organization
>   backing (`eemeli`: 1,587 commits, next 26; npm maintainer `eemeli`
>   only).
> - Disclosure: no npm provenance attestation (evaluation principle 2;
>   not on the criteria's list), so a tarball cannot be traced to a CI
>   build; the lockfile's integrity hash and the registry signature are
>   the controls.
> - Disclosure: no commit since 2026-09-23, with 13 of the 15 pull
>   requests opened since 2026-10-10 unanswered, and no third-party
>   security audit (section "The commander's questions (RFI 7141-100)").
>
> Want to proceed, or should I look for alternatives?

## Install methods

| Method | Official | macOS | Windows | Linux | GitHub-hosted CI | Notes |
|--------|----------|-------|---------|-------|------------------|-------|
| npm dependency `npm install yaml` | yes, documentation | yes | yes | yes | yes, `npm ci` | Pure JavaScript, no dependencies, no install script |
| JSR `deno add jsr:@eemeli/yaml` | yes, documentation | n/a | n/a | n/a | n/a | Deno only; viewsesh runs Node |
| Browser build (`browser/` in the package) | yes, same package | n/a | n/a | n/a | n/a | Selected by the `exports` map outside Node |

Methods from the documentation's install section (S5) and the package's
`exports` map (S1).

Health flags (`/tool-eval` criteria): macOS is green, verified by the
Phase 2 run (S8). Windows and Linux stay yellow until the test runs
there. The sole-maintainer flag is a standing risk, not a platform flag.

## Recommended method

Every platform, Claude Code web, Cursor cloud and GitHub-hosted CI: the
npm package `yaml@2.9.1`, exact-pinned in `tools/repo-check/package.json`
and the root lockfile. Ranked against the evaluation principles: (1) the
documented npm install; (2) no provenance, so the lockfile integrity hash
(`sha512-3NxN8+78...Eb2yFw==`) and the registry signature are the
controls; (3) the newest release, also the newest REQ-SEC-151 allows;
(4, 5) one npm tarball on every OS; (6) installed by `npm ci`; (7) a
release every few months, advisories fixed in patch releases; (8) no
build step.

Use in the checks:

- `parseDocument(text)`, then fail on any entry of `doc.errors` or
  `doc.warnings`, naming the file and `linePos`; `toJS()` for the
  structure.
- Compare pinned values (versions, SHA-256, `runs-on` labels) as
  written: read the `Scalar` node's `source`, for example
  `doc.get('version', true).source`, or parse with `schema: 'failsafe'`.
- Keep the defaults `uniqueKeys`, `prettyErrors` and `strict`.

## Platforms

`yaml` 2.9.1 is JavaScript with no dependencies. Its `package.json`
declares no `os`, `cpu` or `gypfile` and no install script, and the
install holds no `binding.gyp` or compiled `.node` file (S8). One `npm ci`
installs the same files on every platform; the Node that RFC-0008 pins
("Toolchain") is the only part that differs by OS.

| OS (D7141-085) | Architectures | Delivery | Phase 2 test | CI (RFC-0008) |
|----------------|---------------|----------|--------------|---------------|
| macOS 27 | arm64 | npm dependency 2.9.1 | passed: Darwin 27.0.0 on arm64, Node 26.3.1, npm 11.16.0 (S8) | planned: the `check` job of `platforms.yml` on `xcode-27` (macOS 27, arm64), after each merge (D7141-095) |
| Windows 11 | x64, arm64 | the same npm package | not run | planned: the `check` job of `platforms.yml` on `windows-2025` (Windows Server 2025, x64), not Windows 11; none on arm64 |
| Linux (Ubuntu 26.04, 24.04) | x64, arm64 | the same npm package | not run | planned: the `check` job of `ci.yml` on `ubuntu-24.04` (x64), before each merge (REQ-BLD-036, D7141-095); none on arm64 |

- Pull request #47 (`23d9bdb`) pinned `yaml` 2.9.1 in
  `tools/repo-check/package.json` and runs its workflow and pin tests under
  `npm test` in `ci.yml` and `platforms.yml`; the `check` job still arrives
  with the scaffolding.
- Under Node 24 the test was not run: running another mission's Node
  24.22.3 binary was refused by this session's permission check.
- Unknown: whether the results match on Windows and Linux and under Node
  24, until the commands below run there.

## Phase 2 test command

The test installs the pinned package with no install scripts in an empty
folder, then runs a TypeScript script from a second folder, outside the
install, against a viewsesh checkout. Node runs the script directly
(type stripping). Replace `<viewsesh checkout>` with that checkout's
path.

macOS and Linux (zsh or bash):

```bash
mkdir -p $HOME/viewsesh-eval/yaml/pkg $HOME/viewsesh-eval/yaml/test
cd $HOME/viewsesh-eval/yaml/pkg
npm init -y
npm install --save-exact --ignore-scripts yaml@2.9.1
npm ls --all
npm audit
npm audit signatures
cd $HOME/viewsesh-eval/yaml/test
# save the script below as parse-yaml.ts here
node parse-yaml.ts $HOME/viewsesh-eval/yaml/pkg <viewsesh checkout>
echo $?
```

Windows (PowerShell 7):

```powershell
New-Item -ItemType Directory -Force -Path $HOME/viewsesh-eval/yaml/pkg, $HOME/viewsesh-eval/yaml/test
Set-Location $HOME/viewsesh-eval/yaml/pkg
npm init -y
npm install --save-exact --ignore-scripts yaml@2.9.1
npm ls --all
npm audit
npm audit signatures
Set-Location $HOME/viewsesh-eval/yaml/test
# save the script below as parse-yaml.ts here
node parse-yaml.ts $HOME/viewsesh-eval/yaml/pkg <viewsesh checkout>
$LASTEXITCODE
```

`parse-yaml.ts`:

```typescript
// Phase 2 test of yaml for tools/repo-check: node parse-yaml.ts <install dir> <viewsesh checkout>
import { createRequire } from "node:module";
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";

const [installDir, repoRoot] = process.argv.slice(2);
const require = createRequire(join(installDir, "package.json"));
const YAML = await import(pathToFileURL(require.resolve("yaml")).href);
console.log(`node ${process.version}, yaml ${require("yaml/package.json").version}`);
let failed = 0;
const check = (ok: boolean, what: string): void => {
  console.log(`${ok ? "PASS" : "FAIL"} ${what}`);
  if (!ok) failed += 1;
};

const files = [".github/dependabot.yml", ".github/actionlint.yaml"];
for (const dir of [".github/workflows", ".github/ISSUE_TEMPLATE"]) {
  for (const f of readdirSync(join(repoRoot, dir)).sort()) {
    if (/\.ya?ml$/.test(f)) files.push(`${dir}/${f}`);
  }
}
const docs = new Map<string, any>();
for (const f of files) {
  const doc = YAML.parseDocument(readFileSync(join(repoRoot, f), "utf8"));
  check(doc.errors.length === 0 && doc.warnings.length === 0, `parse ${f}`);
  docs.set(f, doc.toJS());
}
for (const f of [".github/workflows/ci.yml", ".github/workflows/platforms.yml"]) {
  const wf = docs.get(f);
  check(Object.keys(wf).includes("on"), `${f}: the key "on" is the string "on"`);
  for (const [id, job] of Object.entries<any>(wf.jobs)) {
    console.log(`${f} job ${id}: name ${JSON.stringify(job.name)}, runs-on ${JSON.stringify(job["runs-on"])}`);
    for (const step of job.steps ?? []) if (step.uses) console.log(`  uses: ${step.uses}`);
  }
}

const tricky = "version: 1.10\nmode: 0777\ndate: 2026-12-09\nflag: yes\n";
const core = YAML.parseDocument(tricky);
const js = core.toJS();
check(js.version === 1.1 && js.mode === 777 && js.date === "2026-12-09" && js.flag === "yes", `core schema: ${JSON.stringify(js)}`);
check(core.get("version", true).source === "1.10" && core.get("mode", true).source === "0777", "Scalar.source keeps 1.10 and 0777 as written");
const safe = YAML.parse(tricky, { schema: "failsafe" });
check(safe.version === "1.10" && safe.mode === "0777", `failsafe schema: ${JSON.stringify(safe)}`);

const mustFail = [
  ["malformed", "jobs:\n  test:\n    runs-on: a\n   steps: [b\n", 4],
  ["duplicate key", "jobs:\n  test:\n    runs-on: a\n    runs-on: b\n", 4],
] as const;
for (const [name, text, line] of mustFail) {
  try {
    YAML.parse(text);
    check(false, `${name} raises an error`);
  } catch (e: any) {
    check(e instanceof YAML.YAMLParseError && e.linePos?.[0].line === line, `${name}: ${e.code} at line ${e.linePos?.[0].line}`);
  }
}
console.log(failed === 0 ? "RESULT: pass" : `RESULT: ${failed} failed`);
process.exit(failed === 0 ? 0 : 1);
```

Expected: `npm ls` shows `yaml@2.9.1` alone; `npm audit` finds 0
vulnerabilities; `npm audit signatures` verifies 1 registry signature and
no attestation; every line of the script prints `PASS`, it lists the jobs
and `uses:` lines of `ci.yml` and `platforms.yml`, ends with
`RESULT: pass` and exits 0. The malformed document fails with
`BAD_INDENT` and the duplicate key with `DUPLICATE_KEY`, both at line 4.

Result on macOS arm64 (Darwin 27.0.0, Node 26.3.1, npm 11.16.0),
2026-12-09, in the mission's scratch folder instead of
`$HOME/viewsesh-eval` (S8):

- Install: 1 package added; `npm audit` 0 vulnerabilities (exit 0);
  `npm audit signatures` 1 verified registry signature (exit 0); no
  `os`, `cpu`, install script, `.node` or `binding.gyp`. The tarball
  `yaml-2.9.1.tgz` (`npm pack`) has SHA-256
  `4ef6c54cf559b8a207b7b518378230805a1c84af239b14960e8c67c7d59de5d3`.
- Script, against this branch at `origin/main` e3c01b5: the eight files
  parsed with no error or warning; `ci.yml` lists the jobs `guard`,
  `test`, `trailers`, `workflow-lint` and `ci-ok`, `platforms.yml` the
  jobs `test` and `report-failure`, with their `runs-on` values and the
  SHA-pinned `uses:` lines; core schema
  `{"version":1.1,"mode":777,"date":"2026-12-09","flag":"yes"}`; the
  `source` and failsafe checks passed; `BAD_INDENT` and `DUPLICATE_KEY`
  at line 4; `RESULT: pass`, exit 0.
- A longer script from the same run also found: block scalars kept and
  folded as YAML 1.2 says, and an alias-expansion document refused with
  a `ReferenceError` once it passed `maxAliasCount` (S8).
- Node 24, Windows and Linux: not run (section "Platforms").

Removal, if the gate rejects it: delete `$HOME/viewsesh-eval/yaml`
(`rm -rf` on macOS and Linux, `Remove-Item -Recurse -Force` on Windows).
Nothing else was installed.

## Alternatives

- `js-yaml` 5.5.0 (`nodeca/js-yaml`): YAML 1.2 core by default, ESM and
  types, MIT. Not chosen: a runtime dependency (`argparse`, whose own
  repository advisory GHSA-gh4w-rw27-p87x was fixed in 3.0.3), and ten
  advisories since 2025-11-14: one prototype pollution and nine denial
  of service (merge keys, `!!omap`, flow collections, complex keys), the
  last a 2026-12-06 repository advisory for 3.x and 4.x that the
  advisory database did not yet list (S4). markdownlint-cli2 already
  brings in a `js-yaml` 5 ([markdownlint-cli2.md](markdownlint-cli2.md)),
  which does not make it the better parser to call directly.
- A parser written in the repository, in TypeScript (D7141-058), as the
  commander's preference for the standard library over a third-party
  package when the gap is small would suggest. Not chosen: the gap is not
  small. The workflows alone use block and flow mappings and sequences
  (`permissions: {}`, `branches: [main]`), double-quoted, plain and block
  scalars (`|`, `>-`), comments and `${{ }}` expressions inside plain
  scalars (S9). The checks gate security requirements (REQ-BLD-053,
  REQ-BLD-093), so a parser that reads one file differently from GitHub
  lets a bad workflow pass; matching the YAML 1.2 spec and reporting line
  numbers would take a test suite of its own, where `yaml` passes the
  yaml-test-suite with no dependency.
- `yaml` 3.0.0-2: a prerelease, ESM only, `engines.node`
  `^20.19 || ^22.12 || >=24`; not stable (S1).
- Converting YAML to JSON with another tool in CI: the checks run in
  `npm run check` on every machine (RFC-0008 "Alternatives", check logic
  is not written into workflows), so they need a parser in Node.
- `@std/yaml`, actionlint's output, the SchemaStore schemas and
  workflows written as JSON: compared in
  [Alternatives compared](#alternatives-compared).

## Sources

Accessed 2026-12-09 (UTC).

- S1: `npm view yaml --json`, `npm view yaml time --json`,
  `npm view yaml@2.9.1 --json`, `npm view yaml@3.0.0-2 --json`, and the
  same for `js-yaml` (`--json`, `time`, `@5.5.0`, `@5.5.1`, `@5.6.0`) and
  `npm view argparse time --json`, 2026-12-09T19:07Z
- S2: `https://api.npmjs.org/downloads/point/last-week/<pkg>` for `yaml`
  and `js-yaml` (JSON API), 2026-12-09T19:07Z
- S3: `gh api repos/eemeli/yaml`, `repos/nodeca/js-yaml` and
  `repos/nodeca/argparse`, each with `/releases`, `/contributors`,
  `/security-advisories` and `contents/SECURITY.md`;
  `gh api repos/eemeli/yaml/contents/.github`, 2026-12-09T19:07Z
- S4: `gh api "/advisories?ecosystem=npm&affects=<pkg>"` for `yaml`,
  `js-yaml` and `argparse`;
  `gh api repos/nodeca/js-yaml/security-advisories/GHSA-2xrw-5p2q-h55j`;
  `gh api repos/nodeca/argparse/security-advisories/GHSA-gh4w-rw27-p87x`;
  2026-12-09T19:07Z to 19:10Z; re-run for v1.3 at 20:43Z, with
  `gh api /advisories/<id>` for both `yaml` advisories and
  `npm view yaml time --json` for the dates of their fixes
- S5: <https://eemeli.org/yaml/> (introduction, Options, Parse Options,
  Schema Options, Errors), read with the chrome-devtools MCP
- S6: <https://github.com/nodeca/js-yaml> README and
  <https://nodeca.github.io/js-yaml/doc/documents/Schemas_info.html>,
  read with the chrome-devtools MCP
- S7: the installed `yaml` 2.9.1: `dist/index.js` (the exports),
  `dist/compose/compose-scalar.js` line 36 (`scalar.source`) and
  `dist/nodes/Scalar.d.ts` lines 40 and 41
- S8: the Phase 2 run, in the scratch folder
  `.scratch/worktrees/305f-2-records-yaml/.scratch/session-305f-2/`:
  `p2-yaml-install.log` (install, audits, `npm pack`, SHA-256),
  `p2-yaml-record.log` (the script above) and `p2-yaml-node26.log` (the
  longer script, `p2-yaml/parse-yaml.ts`); not committed. The install
  log records `Darwin arm64`; `uname -rsm` on the same machine printed
  `Darwin 27.0.0 arm64`
- S9: `.github/workflows/ci.yml` and `platforms.yml` at e3c01b5
- S10: maintenance, 2026-12-09T20:40Z to 20:50Z: `gh api` on
  `repos/eemeli/yaml` and `repos/nodeca/js-yaml`, each with `/releases`,
  `/tags`, `/commits?since=2024-12-01T00:00:00Z` (every page, counted by
  month and author), `/contributors`, `/community/profile` and
  `/private-vulnerability-reporting`; `repos/eemeli/yaml/contents/docs`,
  `contents/docs/SECURITY.md` and `commits?path=docs/SECURITY.md`;
  `repos/nodeca/.github/contents`; `npm view <pkg> maintainers` and
  `npm view <pkg> time --json` for `yaml` and `js-yaml`
- S11: response, 2026-12-09T20:42Z: every issue and pull request opened
  from 2025-12-01 by an account other than the maintainers (`eemeli`;
  `puzrin`, `ixti` and `rlidwka` for `js-yaml`) and not a bot; first
  reply = the first maintainer comment or review, or a maintainer's
  close; `gh api` on `/issues`, `/issues/<n>/comments` and
  `/pulls/<n>/reviews`, and `/issues?state=open` for the open lists; the
  script `issues.mjs` in the mission's scratch folder
  `.scratch/worktrees/305f-8-yaml-answers/.scratch/session-305f-8/`, not
  committed
- S12: OpenSSF Scorecard API,
  `https://api.securityscorecards.dev/projects/github.com/<repo>` for
  `eemeli/yaml`, `nodeca/js-yaml` and `denoland/std` (`curl`, JSON),
  2026-12-09T20:43Z
- S13: tests and fuzzing: `gh api` on `repos/eemeli/yaml/contents/` for
  `.github/workflows` (`nodejs.yml`, `codeql-analysis.yml` and four
  more), `.gitmodules`, `package.json`, `tests/properties.ts` and
  `tests/yaml-test-suite.ts`; `repos/google/oss-fuzz/contents/projects/`
  for `yaml`, `eemeli-yaml` (none) and `js-yaml` (`project.yaml`,
  `fuzz.js`); `search/code` for `fuzz` and `fast-check` in
  `eemeli/yaml`, 2026-12-09T20:44Z
- S14: audits: <https://ostif.org/?s=yaml>, read with the chrome-devtools
  MCP; `gh api search/code` for `audit` and `pentest` and
  `search/issues` for "security audit" in both repositories;
  `gh api repos/nodeca/js-yaml/issues/476`, 2026-12-09T20:46Z to 20:55Z
- S15: alternatives: `npm view` for `@stoplight/yaml`, `yaml-ast-parser`,
  `@std/yaml` (404 Not Found) and `@actions/workflow-parser`;
  `gh api repos/actions/languageservices/contents/workflow-parser/package.json`;
  `https://jsr.io/@std/yaml/meta.json` (`curl`, JSON); `gh api` on
  `repos/denoland/std`, `contents/yaml/mod.ts` and
  `commits?path=yaml&since=2024-12-01T00:00:00Z`;
  `gh api "/advisories?affects=@std/yaml"` (it listed only other `@std`
  packages); <https://jsr.io/docs/npm-compatibility>, read with the
  chrome-devtools MCP; 2026-12-09T20:45Z to 21:00Z
- S16: actionlint: <https://github.com/rhysd/actionlint/blob/main/docs/usage.md>
  ("Format error messages"), read with the chrome-devtools MCP;
  `gh api "repos/rhysd/actionlint/contents/command.go?ref=v1.7.12"` (13
  flags: `-ignore`, `-shellcheck`, `-pyflakes`, `-oneline`, `-format`,
  `-config-file`, `-init-config`, `-no-color`, `-color`, `-verbose`,
  `-debug`, `-version`, `-stdin-filename`)
- S17: no parser package: <https://yaml.org/spec/1.2.2/> (section 1.2,
  "YAML History"), read with the chrome-devtools MCP; `gh api` on
  `repos/SchemaStore/schemastore/contents/src/schemas/json/` for
  `github-workflow.json` (120,408 bytes, last changed 2026-11-19) and
  `dependabot-2.0.json`; `node -e` with
  `JSON.parse('{"runs-on":"a","runs-on":"b"}')`, which returned
  `{"runs-on":"b"}`; line counts by `grep` of `ci.yml`, `platforms.yml`
  and `.github/dependabot.yml` at 4465763: comment lines 57, 26 and 11;
  block scalars 7, 1 and 0; lines with `${{` 15, 9 and 0;
  `gh api "repos/eemeli/yaml/git/trees/main?recursive=1"` (79 files under
  `src/`)
