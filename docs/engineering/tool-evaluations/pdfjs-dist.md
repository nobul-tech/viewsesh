# pdfjs-dist tool evaluation

**Intent**: **Purpose**: Record the `/tool-eval` evaluation of pdf.js
(npm package `pdfjs-dist`) as the PDF text extractor of `viewsesh verify`
(RFC-0006, v0.2), approved at the Phase 2 gate (D7141-063), so the PR that
adds it can cite this record (REQ-SEC-151). **Scope**: the `pdfjs-dist`
npm package, its optional dependency `@napi-rs/canvas`, and the
`getDocument` options REQ-SEC-200 depends on. NOT integration code. NOT
the extraction spike (RFC-0006, second unresolved question). NOT the
pdf.js viewer. **Audience**: The PR that adds `pdfjs-dist`, and the
commander.

v1.0 (2026-12-09), mission 7141-29-leak-tools-eval, delegate
0e27-3-sbom-pdfjs.
v1.1 (2026-12-09), mission 7141-42-record-fixes (delegate c324-8-ci-pdf):
status after the Phase 2 gate (D7141-063) and mission 7141-40's result;
then (delegate c324-19-ff-guards) the Intent after approval, the status
qualified by the canvas version tested, D7141-024 as D7141-061 amends it,
and RFC-0006 v1.2's suggested answer.
v1.2 (2026-12-09), mission 7141-46-followups (delegate 4305-3-plat-c):
section "Platforms" names macOS, Windows and Linux (REQ-BLD-081), with
the `@napi-rs/canvas` package npm installs on each.

Status: approved by the commander on 2026-12-09 (D7141-063), at the
version this record pins. Phase 2 test: run by mission 7141-40 on macOS
arm64 on 2026-12-09, passed with `@napi-rs/canvas` 1.2.1, the version a
plain install chose (1.1.0, the lockfile pin of "Recommended method", is
untested); not run on Windows or Linux (section "Phase 2 test command").

## Verdict

Recommend with disclosure: `pdfjs-dist` 6.5.438 from npm, for v0.2, used
only through `getDocument` and `getTextContent` in the process REQ-SEC-200
confines. It is Mozilla's library, Apache-2.0, released monthly with SLSA
provenance (S1, S2), and 6.5.438 is outside every advisory range (S4). Four
findings changed RFC-0006 v1.1's suggested answer (v1.2 carries them, S12):

1. "At least 4.2.67" is no longer enough: GHSA-hq66-cqwq-w95j affects
   `>= 5.6.83, < 6.2.108` (S4). Safe versions are 4.2.67 to 5.6.82 and
   6.2.108 or later; pin 6.5.438.
2. The `isEvalSupported` option no longer exists. pdf.js 5.7 removed it
   with its last use of `eval` (PR #21005, S7); 6.5.438 has no such option
   (S5). "Code evaluation off" now holds by construction, and the
   embedded-JavaScript fixture of RFC-0006's test plan still checks it.
3. Font-face and fetch defaults follow pdf.js's own Node.js detection,
   which counts an Electron process as Node.js only when it is the main
   process (S6). viewsesh sets every option explicitly.
4. No `getDocument` option limits pages, decompressed stream size or
   memory (S5): viewsesh enforces REQ-SEC-200's limits itself.

## Use in viewsesh

- RFC-0006 v1.1 "Unresolved questions" (S12): "evaluate pdf.js through
  `/tool-eval` (code evaluation off, font faces off, at least 4.2.67, the
  fix for CVE-2024-4367), and keep the extractor version in the manifest."
  RFC-0006 v1.2 suggests `pdfjs-dist` 6.5.438 from this record as the
  answer; the question stays open there.
- REQ-EXP-108 (S12): `viewsesh verify` extracts each page's text from a
  PDF export and compares it with the export data.
- REQ-SEC-200 (S12): the extraction runs in a separate process with no
  library handle, "evaluating no code and loading no embedded font", within
  limits.
- RFC-0004 T18 (S12): "a flaw in the pinned extractor" is the residual
  risk.
- D7141-024, amended by D7141-061: the product's one network access is the
  update process fetching from GitHub Releases (RFC-0010), so the
  extractor makes none (RFC-0001 v1.7, REQ-SEC-010).

## Facts

| Field | Value | Source |
|-------|-------|--------|
| Latest version | 6.5.438, released 2026-11-01 | S1 |
| Newest version at least 30 days old (REQ-SEC-151) | 6.5.438 (2026-11-01), the latest itself | S1 |
| Licence | Apache-2.0 | S1, S2 |
| Publisher | `mozilla/pdf.js`, owned by the GitHub organization `mozilla`; npm maintainers include `pdfjs-release-automation` and mozilla.com addresses | S1, S2 |
| Maintainers | 5 npm maintainers: yurydelendik, pdfjsbot, brendandahl, calixteman, pdfjs-release-automation | S1 |
| Adoption | 68,062,070 downloads in the week 2026-12-01 to 2026-12-07; 54,259 stars | S2, S3 |
| Release cadence | about monthly: 6.0.227 (2026-05-30), 6.1.200 (06-27), 6.2.108 (07-28), 6.3.289 (08-29), 6.4.299 (10-03), 6.5.438 (11-01) | S1 |
| Advisories | GHSA-hq66-cqwq-w95j, CVE-2026-16633, high: `>= 5.6.83, < 6.2.108`, fixed in 6.2.108. GHSA-wgrm-67xf-hhpq, CVE-2024-4367, high: `<= 4.1.392`, fixed in 4.2.67. GHSA-7jg2-jgv3-fmr4, CVE-2018-5158: `< 1.10.100` and `>= 2.0.0, < 2.0.550`. None affects 6.5.438 | S4 |
| Security policy | `.github/SECURITY.md` | S2 |
| Install-time scripts | none (`scripts` is empty) | S1 |
| npm provenance | SLSA v1 provenance attestation present | S1 |
| Dependencies | none required; optional `@napi-rs/canvas` `^1.0.13` | S1 |
| Engines | node `>=22.13.0 \|\| >=24` | S1 |
| Size | 37,616,588 bytes unpacked, 570 files | S1 |
| Bundled resources | `cmaps/`, `iccs/`, `standard_fonts/`, `wasm/`, and `pdf.sandbox.mjs` (the scripting sandbox, unused here) | S10 |
| Node.js entry point | `pdfjs-dist/legacy/build/pdf.mjs` (the project's Node example) | S9 |

`@napi-rs/canvas`, the optional dependency (S11): version 1.2.1
(2026-11-25), newest at least 30 days old 1.1.0 (2026-10-30), MIT, from
the personal GitHub account Brooooooklyn (2,380 stars, 40 contributors),
64,643,152 weekly downloads, SLSA provenance on 1.1.0, no install-time
scripts; it ships prebuilt native binaries as per-platform packages
(macOS x64 and arm64, Linux x64, arm64 and others, Windows x64 and arm64).
pdf.js loads it in Node.js to polyfill `DOMMatrix` and `Path2D` and to
create canvases; when it is missing, loading pdf.js only warns (S6).

## Hard blocks and yellow flags

Hard blocks: none against `reference/tool-evaluation-criteria.md`
(aitools). Mozilla organization, active (last push 2026-12-08, S2), no
advisory on 6.5.438 (S4), no fork, no typosquat, no permissions.

Yellow flags on the criteria's list: none. Other disclosures, in the
criteria's disclosure format:

> I'd suggest `pdfjs-dist` 6.5.438 for this, but note:
>
> - Yellow flag: two high-severity "arbitrary JavaScript execution"
>   advisories in 2024 and 2026 (S4). The 2026 one needs `enableScripting`,
>   an option of the pdf.js viewer that `getDocument` does not have (S4,
>   S5); viewsesh uses no viewer, and 6.5.438 is patched either way.
> - Yellow flag: the optional dependency `@napi-rs/canvas` brings native
>   code from a personal account (Brooooooklyn, 40 contributors, MIT,
>   provenance present) onto every platform (S11). Whether text extraction
>   works without it is unknown: the spike tests it.
> - Yellow flag: fonts are still parsed to extract text. `disableFontFace`
>   stops loading them through the Font Loading API or `@font-face` and
>   draws glyphs "with primitive path commands" instead (S5); the parsing
>   stays inside the confined process (inference from the option text).
>
> Want to proceed, or should I look for alternatives?

## Install methods

| Method | Official | macOS | Windows | Linux | GitHub-hosted CI | Notes |
|--------|----------|-------|---------|-------|------------------|-------|
| npm: `npm install --save-exact pdfjs-dist@6.5.438` | yes: the README supplies "pre-built versions for usage with NPM under the pdfjs-dist name" (S8) | yes | yes | yes | yes (`npm ci`) | `@napi-rs/canvas` binaries exist for each target (S11) |
| CDN (jsDelivr, cdnjs, unpkg) | listed in the README (S8) | n/a | n/a | n/a | n/a | a network fetch at run time; excluded by D7141-024 and RFC-0001 REQ-SEC-010 |
| Build from source (`npx gulp generic`) | README (S8) | possible | possible | possible | possible | not chosen: the npm build carries provenance (S1) |

macOS, Windows, Linux and GitHub-hosted CI: green. One official npm
package on every platform, latest stable, SLSA provenance, no install
scripts, no advisory on the pinned version (S1, S4).

## Platforms

`pdfjs-dist` itself is JavaScript: it declares no `os` or `cpu` field,
only `engines.node` `>=22.13.0 || >=24` (S1, S14). Its optional
dependency `@napi-rs/canvas` is native: npm installs the one per-platform
package whose `os`, `cpu` and, on Linux, `libc` match the machine.
Versions 1.1.0 and 1.2.1 of `@napi-rs/canvas` list the same eleven
packages, five of which match the supported platforms (D7141-059; `os`,
`cpu` and `libc` read from the 1.1.0 manifests, S14):

| OS | Versions and architectures | `@napi-rs/canvas` package | Phase 2 test |
|----|----------------------------|---------------------------|--------------|
| macOS | the latest release, arm64 | `@napi-rs/canvas-darwin-arm64` | passed: mission 7141-40, macOS arm64 (Darwin 27.0.0), Node 26.3.1, canvas 1.2.1; the install added only this platform package (S13) |
| Windows | 11, x64 | `@napi-rs/canvas-win32-x64-msvc` | not run |
| Windows | 11, arm64 | `@napi-rs/canvas-win32-arm64-msvc` | not run |
| Linux | Ubuntu 24.04 and 22.04 LTS, x64 | `@napi-rs/canvas-linux-x64-gnu` (`libc` glibc) | not run |
| Linux | Ubuntu 24.04 and 22.04 LTS, arm64 | `@napi-rs/canvas-linux-arm64-gnu` (`libc` glibc) | not run |

Unknown: which glibc release the Linux binaries need, so whether they
load on Ubuntu 22.04; and whether text extraction works where no canvas
package loads (section "Hard blocks and yellow flags": the spike tests
it).

## Recommended method

npm, pinned exactly in the workspace that implements `viewsesh verify` (v0.2):
`pdfjs-dist` 6.5.438, and in the lockfile `@napi-rs/canvas` 1.1.0, the newest
release at least 30 days old within `^1.0.13` (S11); a plain install picks
1.2.1, so the PR holds it at 1.1.0 until a newer release qualifies. Record
`pdfjs-dist`'s version in the export manifest's extractor field (RFC-0006, "Page
text and page hashes"). Ranking: official endorsement (Mozilla's own package),
provenance (SLSA), latest stable, one distribution on every platform. D7141-035
does not apply (a library, not a script).

How the options meet REQ-SEC-200 and D7141-024 in 6.5.438:

| Need | What pdf.js 6.5.438 does | What viewsesh sets or does |
|------|--------------------------|----------------------------|
| No code evaluation | no `eval` and no `isEvalSupported` option since 5.7 (S5, S7); `enableScripting` is a viewer option (S4), not a `getDocument` one (S5) | use `getDocument` and `getTextContent` only; never load the viewer or `pdf.sandbox.mjs` |
| No embedded font loaded | `disableFontFace` defaults to `true` only when pdf.js detects Node.js; `useSystemFonts` follows it (S5) | set `disableFontFace: true` and `useSystemFonts: false` |
| Correct defaults in Electron | Node.js detection is false in an Electron process whose `process.type` is not `browser`, such as a utility process (S6) | set every option below explicitly; never rely on defaults |
| No network | `url` loads through Fetch; CMaps, standard fonts, Wasm and ICC profiles load from `cMapUrl`, `standardFontDataUrl`, `wasmUrl` and `iccUrl`, read with `fs.readFile` under Node.js (S5, S6); each needs a trailing `/` (S6) | pass the bytes as `data`, never `url`; point the four resource options at the package's own folders; set `useWorkerFetch: false`; never set `httpHeaders`, `withCredentials` or `docBaseUrl`; test with the network denied |
| No XFA | `enableXfa` defaults to `false` (S5) | set `enableXfa: false` |
| Report, do not guess | `stopAtErrors: true` rejects `getTextContent` when data cannot be parsed (S5) | set it; a rejection reports "not checked" |
| At most 100,000 pages | no option (S5) | read `numPages` before any page |
| Memory, 64 MiB per stream | no option (S5) | process memory limit; how to cap one stream's decompressed size is unknown: the spike decides |

## Phase 2 test command

Install into a throwaway folder and extract the text of a one-page PDF the
script builds itself. Mission 7141-29 installed nothing (Phase 2 gate);
mission 7141-40 ran the commands on macOS on 2026-12-09 (Phase 2 result,
below).

macOS and Linux (zsh or bash):

```sh
mkdir -p ~/tmp/pdfjs-phase2
cd ~/tmp/pdfjs-phase2
npm init -y
npm install --save-exact pdfjs-dist@6.5.438
node phase2.mjs
```

Windows (pwsh 7):

```powershell
New-Item -ItemType Directory -Force "$env:TEMP\pdfjs-phase2" | Out-Null
Set-Location "$env:TEMP\pdfjs-phase2"
npm init -y
npm install --save-exact pdfjs-dist@6.5.438
node phase2.mjs
```

Save this as `phase2.mjs` in the folder before the last command:

```js
// Extract the text of a generated one-page PDF with pdfjs-dist.
import path from "node:path";
import { getDocument, version } from "pdfjs-dist/legacy/build/pdf.mjs";

const text = "viewsesh phase 2 sample";
const content = `BT /F1 12 Tf 20 100 Td (${text}) Tj ET`;
const objects = [
  "<< /Type /Catalog /Pages 2 0 R >>",
  "<< /Type /Pages /Kids [3 0 R] /Count 1 >>",
  "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 300 144] " +
    "/Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >>",
  `<< /Length ${content.length} >>\nstream\n${content}\nendstream`,
  "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>",
];
let pdf = "%PDF-1.4\n";
const offsets = objects.map((body, i) => {
  const at = pdf.length;
  pdf += `${i + 1} 0 obj\n${body}\nendobj\n`;
  return at;
});
const xref = pdf.length;
pdf += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
for (const at of offsets) pdf += `${String(at).padStart(10, "0")} 00000 n \n`;
pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\n`;
pdf += `startxref\n${xref}\n%%EOF\n`;

// Resource folders as forward-slash paths ending in "/" (pdf.js requires it).
const dist =
  path.join(process.cwd(), "node_modules", "pdfjs-dist").split(path.sep).join("/") + "/";
const task = getDocument({
  data: new TextEncoder().encode(pdf),
  disableFontFace: true,
  useSystemFonts: false,
  useWorkerFetch: false,
  enableXfa: false,
  stopAtErrors: true,
  cMapUrl: `${dist}cmaps/`,
  standardFontDataUrl: `${dist}standard_fonts/`,
  wasmUrl: `${dist}wasm/`,
  iccUrl: `${dist}iccs/`,
});
const doc = await task.promise;
const page = await doc.getPage(1);
const { items } = await page.getTextContent();
const extracted = items.map((item) => item.str).join("");
console.log(`pdfjs-dist ${version}: pages=${doc.numPages} text="${extracted}"`);
await task.destroy();
```

Expected: `pdfjs-dist 6.5.438: pages=1 text="viewsesh phase 2 sample"`, and
`npm ls @napi-rs/canvas` shows which canvas version npm chose. A missing
canvas package prints only warnings (S6).

Phase 2 result, mission 7141-40, macOS arm64, Node 26.3.1, npm 11.16.0
(2026-12-09, S13):

- `npm install --save-exact pdfjs-dist@6.5.438` (exit 0) added 3
  packages (`pdfjs-dist`, `@napi-rs/canvas` and
  `@napi-rs/canvas-darwin-arm64`, as the test directory's `node_modules`
  shows) and found 0 vulnerabilities (lines 21-29); `npm audit` also
  found 0 (lines 39-41).
- `npm audit signatures` (exit 0): 3 packages with verified registry
  signatures and 3 with verified attestations (lines 30-38).
- `npm ls @napi-rs/canvas`: `@napi-rs/canvas@1.2.1` (lines 42-47), the
  version "Recommended method" predicts for a plain install. The run did
  not hold it at 1.1.0, the lockfile pin of "Recommended method", so 1.1.0
  is untested.
- `node phase2.mjs` (exit 0) printed the expected line,
  `pdfjs-dist 6.5.438: pages=1 text="viewsesh phase 2 sample"`
  (lines 50-52).
- Departures from the commands above (`t-pdfjs.sh`): the test directory
  was `.scratch/session-7141-40p2/pdfjs-dist/`, not `~/tmp/pdfjs-phase2`,
  so `npm init -y` named the test package after its dependency (line 6),
  which npm accepted; `phase2.mjs` was the script above, copied from
  `src-pdfjs-phase2.mjs`; the script added `npm audit signatures` and
  `npm audit`.
- Not run: Windows, Linux and the removal below.

Removal: delete the folder (`rm -rf ~/tmp/pdfjs-phase2`, or
`Remove-Item -Recurse -Force "$env:TEMP\pdfjs-phase2"`). Nothing is
installed globally.

## Alternatives

None evaluated. RFC-0006 names pdf.js, which runs as JavaScript inside
the confined process REQ-SEC-200 describes, on all three OSes. Native
extractors, such as Poppler's `pdftotext` or MuPDF, would add a binary per
platform; their versions, licences and advisories are unknown (not
checked). They remain options if the spike finds pdf.js text that
`page-text-v1` cannot normalize.

## Sources

Accessed 2026-12-09 (UTC).

- S1: `npm view pdfjs-dist --json`, `npm view pdfjs-dist time --json`,
  `npm view pdfjs-dist@6.5.438 dist.unpackedSize dist.fileCount`
  (`npm view`)
- S2: `gh api repos/mozilla/pdf.js`;
  `gh api repos/mozilla/pdf.js/contents/.github/SECURITY.md` (`gh api`)
- S3: <https://api.npmjs.org/downloads/point/last-week/pdfjs-dist> (curl,
  JSON)
- S4: `gh api "/advisories?ecosystem=npm&affects=pdfjs-dist"`,
  `gh api /advisories/GHSA-hq66-cqwq-w95j` ("configured with
  `enableScripting` set to true"), `gh api /advisories/GHSA-wgrm-67xf-hhpq`,
  `gh api repos/mozilla/pdf.js/security-advisories` (`gh api`)
- S5: pdf.js `src/display/api.js` at tag v6.5.438: the
  `DocumentInitParameters` typedef and `getDocument` (`gh api`, raw file)
- S6: pdf.js `src/shared/util.js` (`isNodeJS`), `src/display/node_utils.js`
  (`fs.readFile`, `@napi-rs/canvas`), `src/display/api_utils.js`
  (`getFactoryUrlProp`, trailing slash) at tag v6.5.438 (`gh api`, raw
  files)
- S7: `gh api repos/mozilla/pdf.js/pulls/21005`, merged 2026-04-04: "Also
  removes the `isEvalSupported` API option" (`gh api`)
- S8: <https://github.com/mozilla/pdf.js/blob/master/README.md> (read with
  chrome-devtools)
- S9: pdf.js `examples/node/getinfo.mjs` at tag v6.5.438 (`gh api`, raw
  file)
- S10: pdf.js `gulpfile.mjs` at tag v6.5.438, the `dist` task's copied
  folders and files (`gh api`, raw file)
- S11: `npm view @napi-rs/canvas` (version, licence, scripts,
  optional dependencies, `time`), `npm view @napi-rs/canvas@1.1.0`
  and `@napi-rs/canvas-darwin-arm64@1.1.0` (provenance, scripts);
  `gh api repos/Brooooooklyn/canvas` and its `contributors`;
  <https://api.npmjs.org/downloads/point/last-week/@napi-rs/canvas>
- S12: [RFC-0006](../../../rfcs/0006-exports-and-bates-numbering.md) and
  [RFC-0004](../../../rfcs/0004-threat-model.md) (this repository)
- S13: mission 7141-40 Phase 2 run: `pdfjs-dist.log` (lines cited in
  "Phase 2 test command"), the script `t-pdfjs.sh`,
  `src-pdfjs-phase2.mjs` (the `phase2.mjs` it ran) and the test directory
  `pdfjs-dist/`, in the session scratch `.scratch/session-7141-40p2/`;
  the platform, Node and npm from the header of its report,
  `7141-40-phase2-report.md` in
  `.scratch/session-64a39e81-cc5b-4a6b-a030-ea2c80787141/`; none
  committed
- S14: for section "Platforms", 2026-12-09T03:35Z:
  `npm view pdfjs-dist@6.5.438 os cpu engines optionalDependencies --json`;
  `npm view @napi-rs/canvas@<version> optionalDependencies --json` for
  1.1.0 and 1.2.1;
  `npm view @napi-rs/canvas-<platform>@1.1.0 os cpu libc --json` for
  `darwin-arm64`, `win32-x64-msvc`, `win32-arm64-msvc`, `linux-x64-gnu`
  and `linux-arm64-gnu` (`npm view`)
