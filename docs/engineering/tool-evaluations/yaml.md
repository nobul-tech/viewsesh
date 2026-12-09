# yaml tool evaluation

**Intent**: **Purpose**: Record the `/tool-eval` evaluation of a YAML
parser for the `tools/repo-check` checks that read the workflows and the
Dependabot file (RFC-0008, "Test plan"), so the commander can decide at
the Phase 2 gate and the pull request that adds it can cite this record
(REQ-SEC-151). **Scope**: The npm package `yaml` (eemeli/yaml), the
compared `js-yaml`, and a parser written in the repository. NOT
integration code (the checks themselves). NOT the YAML that
release-please reads ([release-please.md](release-please.md)).
**Audience**: The commander, and the agents who build
`tools/repo-check`.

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

Status: awaiting the commander's approval at the Phase 2 gate. Phase 2
test: run on macOS arm64 under Node 26.3.1 on 2026-12-09, passed; not run
under Node 24, on Windows or on Linux (section "Phase 2 test command").

## Verdict

Recommend with disclosure: `yaml` 2.9.1, the newest release, published
89 days before this record, as an exact-pinned dependency of the
`tools/repo-check` workspace. It has no runtime dependency, no install
script and no advisory that affects 2.9.1; it parses YAML 1.2 with the
core schema by default, reports each error with its line and column, and
refuses duplicate keys. Disclosed: one maintainer on a personal account,
no npm provenance, no security policy file. `js-yaml` 5.5.0 meets the
requirements too but carries a runtime dependency and ten advisories
since November 2025; a parser written in the repository would be the
larger risk ([Alternatives](#alternatives)).

## Use in viewsesh

- RFC-0008 "Test plan": the workflow and Dependabot checks parse YAML.
  They read `.github/workflows/*.yml` for the test plan's workflow checks
  (for example REQ-BLD-030, 035, 050, 053, 093 and 095) and
  `.github/dependabot.yml` for REQ-BLD-068. The rulesets
  (`.github/rulesets/*.json`) are JSON and need no YAML parser.
- AGENTS.md allows no new dependency without a tool evaluation, and the
  commander approves each tool at its Phase 2 gate
  ([records index](README.md)); this record asks for that approval.
- release-please, if adopted, depends on `yaml` `^2.2.2`, which resolves
  to the same 2.9.1 ([release-please.md](release-please.md)).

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
| Security policy | no `SECURITY.md`; GHSA-48c2-rrv3-qjmp was published through the repository's advisories | no `SECURITY.md` | S3, S4 |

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
> - Disclosure: no npm provenance attestation and no security policy
>   file (evaluation principle 2; not on the criteria's list), so a
>   tarball cannot be traced to a CI build; the lockfile's integrity hash
>   and the registry signature are the controls.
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

- No workflow runs the checks yet: `tools/repo-check` comes with the
  scaffolding.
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
  2026-12-09T19:07Z to 19:10Z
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
