# Hidden bidirectional and zero-width code points in tracked files

**Intent**: **Purpose**: Give the commander strategies for one repository
standard on hidden bidirectional and zero-width code points in tracked files,
with what each blocks, allows, keeps and loses, and a recommendation (RFI
65ce-1-2, D65ce-012). **Scope**: The literal code points U+200B to U+200D,
U+202A to U+202E, U+2066 to U+2069 and U+FEFF in tracked files; the
repository at `e3a9fdb`; external practice read on 2026-12-13; and how the
Claude Code Write and Edit tools handle typed escapes. Building the check,
amending the RFCs and recording the decision belong to the missions that
follow the commander's choice. **Audience**: The commander, who chooses a
strategy, and the mission that writes the requirement afterwards.

v1.1 (2026-12-13), doc review 10a3-1-docrev-note: REQ-UI-026's wider set
names its Cc controls, the `.guard-allow` format matches REQ-HRN-038, section
7 notes that `--hook` runs G1, G3 and G4 today, and section 10.2 lists the
RFC-0005 sources the body cites (no finding changed).
v1.0 (2026-12-13), mission 65ce-6-research-hidden-chars, delegated by
Session Commander 65ce. Repository base: `origin/main` at `e3a9fdb`. Every
web page in section 4 was read in a real browser (`chrome-devtools-mcp`) on
2026-12-13. No independent verifier: the author re-ran each scan of section
3 and the tool probe of section 5, and the figures come from those runs.
Code points are written by their `U+XXXX` names throughout; the note itself
holds none of them.

## 1. Summary

- **A blanket rejection loses one thing today.** At `e3a9fdb`, one of 778
  tracked files holds a literal code point of the set: the UTF-8 byte-order
  mark (U+FEFF) at byte 0 of
  `fixtures/synthetic/claude-code/crlf-bom/input/cc-crlf-bom.jsonl`, the
  fixture of REQ-PRV-013's BOM case. A blanket rule fails `npm run check` on
  `main` the day it lands, unless that fixture stops being committed.
- **The hazard is real, and practice varies.** Trojan Source
  (CVE-2021-42574) hides code behind bidirectional controls. Rust denies the
  nine explicit bidirectional controls by default, GCC warns on unpaired ones
  by default, GitHub warns on any, and Unicode's own source-code standard
  (UTS #55) advises languages to keep the controls legal and warn instead.
- **The agent tools write the hazard themselves.** The Claude Code Write and
  Edit tools turn a typed backslash-u escape with four hex digits into the
  literal code point (section 5). An escape-based standard has to name the
  escape forms the tools keep, and its check has to catch the decoded
  literal, best at write time.
- **Recommendation: strategy B, target v0.1.** Reject the literal code
  points in every tracked file except the generated fixtures that
  `fixtures/synthetic/MANIFEST.json` lists, whose bytes the generators and
  the corpus guard's G2 already hold to account. Enforce it in the corpus
  guard, so agent writes, commits, pushes, pull requests and `npm run check`
  all see it. It loses nothing measured at `e3a9fdb`. RFI 65ce-6-1 asks the
  commander to choose; RFI 65ce-6-2 asks whether to add three directional
  marks the set leaves out (section 9).

## 2. The question

RFI 65ce-1-2 asked whether `npm run check` should reject literal U+200B to
U+200D, U+202A to U+202E, U+2066 to U+2069 and U+FEFF in tracked source, as
an RFC-0008 amendment against RFC-0004 T8, in v0.1. The commander answered
in session 65ce on 2026-12-13:

> 1-2) we need to standardize.  if we are not losing anythinf wirh this
> rejextion then it is accepted.  if there is a loss of fidelity or value in
> style or other areas then this topic should be explored further in a
> mission to auggest alternative strategies

Mission 65ce-4 records this as D65ce-012 (not yet on `main` at `e3a9fdb`).
RFC-0004 T8 names deceptive text, bidirectional and invisible characters
among it, and its mitigations today are in the viewer (REQ-UI-026's markers,
REQ-CLI-005 and others). This note is about the repository's own files, not
about the transcript text viewsesh shows.

| Code points | Names | What they do |
| ----------- | ----- | ------------ |
| U+200B | zero width space (ZWSP) | Invisible break opportunity; makes two strings that look equal compare unequal |
| U+200C, U+200D | zero width non-joiner (ZWNJ), zero width joiner (ZWJ) | Control shaping and ligatures; part of the orthography of some languages; ZWJ joins emoji sequences |
| U+202A to U+202E | LRE, RLE, PDF, LRO, RLO | Explicit embeddings and overrides, ended by PDF; the Trojan Source reordering characters |
| U+2066 to U+2069 | LRI, RLI, FSI, PDI | Explicit isolates, ended by PDI |
| U+FEFF | byte-order mark; zero width no-break space when not first | At byte 0 of UTF-8, a signature; elsewhere, an invisible character |

The set leaves out the three implicit directional marks that UAX #9 lists
with the explicit controls (LRM U+200E, RLM U+200F, ALM U+061C) and the
wider set REQ-UI-026 marks in the viewer (Cc controls other than tab and
line feed, every Cf code point, U+2028, U+2029, variation selectors, tag
characters, Hangul fillers and spaces other than U+0020). RFI 65ce-6-2
takes up the three marks.

## 3. What the repository holds at `e3a9fdb`

The Session Commander's script `65ce-scan-hidden-chars.py` and three probes
of this mission read every tracked file at `e3a9fdb` through `git show` and
report paths and counts only, never content (D7141-029). The probes stay in
this mission's untracked scratch directory.

| Measure | Result |
| ------- | ------ |
| Tracked files | 778, 283 of them under `fixtures/synthetic/` |
| Files holding a literal code point of the set | 1: `cc-crlf-bom.jsonl`, one U+FEFF, at byte 0 (the Session Commander's script and the probe agree) |
| Files holding a literal LRM, RLM, ALM or other code point of REQ-UI-026's wider set, its Cc controls aside | 0 |
| Files holding right-to-left letters (bidirectional class R or AL) | 0 |
| Files holding emoji or ZWJ | 1: `apps/desktop/test/session-view.test.ts`, two U+1F600, no ZWJ |
| Files that are not valid UTF-8 | 1: `cc-broken-record.jsonl`, invalid on purpose. The Session Commander's script skips such files; decoded with replacement characters, it holds no code point of the set. A check has to read such files too |
| Escaped spellings of the set (backslash-u forms, braced forms, `0x` numbers and `U+` names) | 150 in 12 files: tests in `apps/desktop`, `packages/cli` and `packages/core`; two product files that write escapes (`packages/cli/src/output.ts`, `packages/core/src/export/render.ts`); RFC-0001; research note 7141-65 export memory |
| Fixture cases (`case.json` files) | 68. One emits a code point of the set: `claude-code/crlf-bom`, whose generator (`generators/claude-code/bytes.ts`, `crlfBom()`) passes `bom: true` to `lib/jsonl.ts`, which writes the three bytes EF BB BF from a byte array. No generator source holds a literal |

Three facts follow:

- The hostile-text tests of the renderer and the CLI (D7141-072, P10)
  already build their inputs from escapes at run time; no rule on literals
  touches them.
- The one committed hidden byte is generated. `generate.ts --check`, run by
  `npm test`, and the corpus guard's G2 (RFC-0005 REQ-HRN-030) fail if it
  differs from the generator's output or from its SHA-256 in
  `MANIFEST.json`.
- The repository already treats fixtures this way for line endings:
  REQ-BLD-006 keeps every file under `fixtures/synthetic/` byte for byte, and
  REQ-BLD-007 requires LF in every other tracked text file
  (`tools/repo-check/src/line-endings.ts`).

## 4. External practice

All pages read in a real browser on 2026-12-13; section 10 gives the URLs.
Findings are paraphrased, with one short quotation.

| Source | What it says | Bearing on a repository standard |
| ------ | ------------ | -------------------------------- |
| Boucher and Anderson, "Trojan Source: Invisible Vulnerabilities", arXiv 2111.00169 v2 (USENIX Security 2023) | Its Table 1 lists the nine explicit controls (LRE, RLE, LRO, RLO, LRI, RLI, FSI, PDF, PDI). The simplest defence bans them in languages and compilers, and a program that prints bidirectional text writes them as escape sequences. A finer defence bans only unterminated controls in strings and comments. Build pipelines can scan for any control, or for unterminated ones, and break the build. Zero width spaces in string literals make comparisons fail with no visible change | Supports rejection of literals with escapes as the author's path, and pipeline scanning as the enforcement |
| trojansource.codes | Names CVE-2021-42574 (reordering) and CVE-2021-42694 (homoglyphs); asks compilers and pipelines for errors or warnings on unterminated controls, and editors and repository front ends to make the controls visible | Same |
| NVD, CVE-2021-42574 (published 2021-10-31) | Describes the reordering attack; the Unicode Consortium's note points to UTR #36, UTS #39, UAX #31 and higher-level protocol HL4 of UAX #9 | Names the standards below |
| UAX #9, Unicode Bidirectional Algorithm (Unicode 18.0.0, revision 52) | Groups the formatting characters as implicit marks (LRM, RLM, ALM), explicit embeddings and overrides (LRE, RLE, LRO, RLO, PDF) and explicit isolates (LRI, RLI, FSI, PDI) | The RFI's set holds the explicit controls, not the implicit marks (RFI 65ce-6-2) |
| UTR #36, Unicode Security Considerations | Stabilized: not maintained since 2014, partly superseded by UTS #39, UTS #55 and UAX #31 | Read the newer standards instead |
| UTS #55, Unicode Source Code Handling (version 2, revision 5, 2024-01-29) | Section 5.1.6: "Implementations should not prohibit the use of the directional formatting characters"; it suggests a warning when a control's effect crosses lexical elements. Sections 4.2 and 4.2.1 ask editors to offer to show default-ignorable code points, and note that ZWNJ, ZWJ and variation selectors occur inside words and identifiers | Written for language and compiler designers; it weighs against a ban on what a language accepts, not against a repository's own rule on its files |
| UTS #39, Unicode Security Mechanisms (18.0.0, revision 34) | Gives default-ignorable code points the identifier status Restricted | Identifiers only; the RFI's code points are all default-ignorable |
| GitHub changelog, 2021-10-31 | GitHub shows a warning on a file whose content holds bidirectional text; intentional use may ignore it | A warning, not a block; it already shows on any tracked file holding such a control |
| Rust security advisory, 2021-11-01 | Rust 1.56.1 added two deny-by-default lints, for string literals and comments, on U+202A to U+202E and U+2066 to U+2069; legitimate uses take escapes, which the errors suggest; other code bases should scan for the same nine. A scan of every crate on crates.io found 5 with the code points, none malicious | A deny-by-default precedent with escapes as the path; ZWSP, ZWNJ, ZWJ and U+FEFF are outside its list |
| GCC warning options, `-Wbidi-chars=[none,unpaired,any,ucn]` | Default `unpaired` warns on improperly terminated controls; `any` warns on every control; universal character names are checked only with `ucn` | The pairing refinement of strategy G |
| Biome, `noIrregularWhitespace` (JavaScript and CSS) | In Biome's recommended set, so on in this repository's preset, where REQ-BLD-019 fails on warnings. The pages read do not list the code points it covers, and the CSS page says it skips strings and comments | Not a check for these code points; no evidence that it covers them |
| Unicode FAQ, UTF-8, UTF-16, UTF-32 and BOM | A UTF-8 stream may start with a BOM as a signature; some consumers do not expect one; U+FEFF elsewhere is treated as zero width no-break space, and U+2060 word joiner is preferred for that use | The BOM at byte 0 is an encoding signature real tools write, the case `crlf-bom` covers |

No source asks a repository to ban every code point of the set in every file.
The security sources (the paper, Rust, GitHub) target the nine bidirectional
controls; the zero width characters are a comparison and display hazard; the
BOM at byte 0 is an encoding signature.

## 5. How the Claude Code tools handle typed escapes

Mission 65ce-1 found that the Write and Edit tools decoded typed escapes into
literal U+202E, U+200B and U+FFFD in a test and a commit message;
`npm run check` missed them and reviewers caught them. This mission reproduced
it on 2026-12-13 in a TypeScript file in its scratch directory, checking the
file for bytes above 0x7F after each write. `claude --version` on this Mac
reported 2.1.346; whether the Desktop session runs the same build was not
checked.

| Typed in the tool call | Write | Edit |
| ---------------------- | ----- | ---- |
| Backslash-u and four hex digits (202E, 200B and FEFF with Write; 2067 with Edit), in single, double and back quotes | Became the literal code point | Became the literal code point |
| The braced form `\u{2066}` (Write), `\u{2067}` (Edit) | Kept as typed | Kept as typed |
| `String.fromCodePoint(0x202e)` | Kept as typed | Not tried |
| The numeric character reference `&#x202E;` in Markdown, in and out of a code span | Kept as typed | Not tried |

What follows:

- An agent told to "write an escape" in the four-digit form writes the
  literal code point. A standard needs to name the forms the tools keep:
  `\u{XXXX}` or `String.fromCodePoint(0xXXXX)` in TypeScript, a numeric
  character reference in a code span in Markdown, and a generator for data.
- JSON has only the four-digit escape, so tracked JSON that needs one of
  these code points comes from a generator or script, as fixtures already
  do.
- A check at write time (the corpus guard's `--hook` mode) stops the decoded
  literal before it reaches a commit; the tree scan in `npm run check`
  catches it later.
- Not tested: Cursor's and Antigravity's file tools, other file types, and
  commit messages written with `git commit -F` from a file the Write tool
  wrote (the 65ce-1 case), which no tracked-file rule reads.

## 6. Strategies

Each strategy answers the same questions. "The set" is the RFI's thirteen
code points. Every rejecting strategy can sit in the corpus guard (modes
`--hook`, `--staged`, `--pre-push`, `--range` and `--tree`, RFC-0005
"Corpus guard") or in `tools/repo-check` beside the line-ending check (tree
only, in `npm run check`). Its failure action (D40ff-008) is the same: the
check fails and names the file, line, byte offset and the code point's
`U+XXXX` name, with no surrounding text (as REQ-HRN-039 keeps guard
findings today); the author replaces the literal with an escape form from
section 5, or moves the byte into a fixture generator; in `--hook` mode the
agent's write is denied with that message and the agent writes it again.

### A. Blanket rejection

- **Blocks:** every literal code point of the set in every tracked file.
- **Allows:** escapes, numeric character references and run-time values.
- **Keeps:** the renderer and CLI hostile-text tests; every document and
  UI string today.
- **Loses:** the committed BOM fixture, so the rule cannot land on `main`
  without changing that case (it then becomes strategy D). Later, any
  committed fixture of real harness output with a BOM written by a Windows
  tool, a ZWJ emoji sequence or right-to-left text with isolates (P6, P15),
  and literal ZWJ emoji or ZWNJ in UI strings (none today).
- **Enforcement and upkeep:** the simplest rule; no exceptions to keep.

### B. Rejection outside the generated fixtures

- **Blocks:** every literal code point of the set in every tracked file
  except the files `fixtures/synthetic/MANIFEST.json` lists. Generator
  sources under `fixtures/synthetic/generators/`, the fixture guides and
  `MANIFEST.json` itself stay in scope.
- **Allows:** hidden bytes in generated fixtures, which only a reviewed
  generator can produce: `generate.ts --check` and G2 fail on any byte that
  differs from the generator's output or from the manifest's SHA-256.
- **Keeps:** the BOM fixture byte for byte (REQ-BLD-006, P6, P15) and room for
  later fixtures with a BOM, ZWJ or isolates; the hostile-text tests.
- **Loses:** nothing measured at `e3a9fdb`. The residual risk is a generator
  change that emits a control into a fixture: the generator is reviewed code
  under the rule, GitHub warns on the fixture's diff, tests read fixtures as
  data, and viewsesh shows them with REQ-UI-026's markers.
- **Enforcement and upkeep:** one rule whose exempt list is the manifest the
  generators already maintain, the same split REQ-BLD-006 and REQ-BLD-007
  make for line endings.

### C. Rejection with an allow-list and reasons

- **Blocks:** every literal code point of the set except where an entry of an
  allow file covers it, in the format of `.guard-allow` (RFC-0005
  REQ-HRN-038: `<rule> <path-glob> <value or *> -- <reason>`), for example one
  entry naming the BOM fixture, U+FEFF and REQ-PRV-013.
- **Keeps:** the BOM fixture, with a reviewed reason beside it.
- **Loses:** nothing today; each later fixture with a hidden byte needs an
  entry, reviewed like code.
- **Enforcement and upkeep:** entries drift when generators rename cases, and
  a broad glob quietly widens the exception. Useful as an addition to B if a
  file outside the fixtures ever needs a literal.

### D. Rejection everywhere, hidden bytes built at test time

- **Blocks:** every literal code point of the set in every committed file.
  Generators write such bytes only into a temporary directory at test time,
  through the `builtAtTest` mechanism the fixtures use for compressed and
  random-byte inputs (fixtures README, rule 5).
- **Keeps:** the BOM case's test coverage, since its bytes exist when the
  tests run.
- **Loses:** the committed, browsable input of that case and its byte-for-byte
  checkout (REQ-BLD-006) for that file; one-time changes to the generator, the
  manifest and the case's tests; the same detour for every later fixture with
  a hidden byte.
- **Enforcement and upkeep:** as A, plus a `builtAtTest` entry per such case.
  This is strategy A made able to land.

### E. Warn instead of block

- **Blocks:** nothing; the check prints a warning or a CI annotation.
- **Keeps:** everything.
- **Loses:** the guarantee: a warning nobody has to act on, which GitHub's
  page already shows for the bidirectional controls. It does not standardize,
  which the commander asked for.

### F. Scope by file type

- **Blocks:** literals in code, configuration and documentation extensions
  (`.ts`, `.tsx`, `.js`, `.json`, `.css`, `.yml`, `.md` and others); allows
  them in data extensions (`.jsonl`, `.sql`, `.txt`, `.pbtxt`).
- **Keeps and loses:** the corpus guard already keeps `.jsonl` files inside
  `fixtures/synthetic/` (G1, REQ-HRN-029), so the allowed set is close to
  B's, with a scope that drifts with extension lists: a `.json` fixture with
  a BOM is rejected, and a `.txt` file outside the fixtures is allowed.
- **Enforcement and upkeep:** two extension lists to keep in step with the
  repository.

### G. Unpaired bidirectional controls only

- **Blocks:** an explicit control whose embedding, override or isolate is not
  closed within its line or literal (GCC's default, the paper's finer
  defence); ZWSP, ZWNJ, ZWJ and U+FEFF need a separate rule.
- **Keeps:** paired controls in documents (none today).
- **Loses:** protection against paired controls that still mislead; it adds
  pairing logic per line and literal, and leaves the zero width characters to
  another strategy.

### Comparison

| Strategy | BOM fixture | Hostile-text tests | Later fixtures with BOM, ZWJ or isolates | Catches the tools' decoded literals | Lands on `main` as it is | Upkeep |
| -------- | ----------- | ------------------ | ---------------------------------------- | ----------------------------------- | ------------------------ | ------ |
| A Blanket | Lost | Kept | Lost | Yes | No | Lowest |
| B Outside generated fixtures | Kept | Kept | Kept, through generators | Yes | Yes | Low: the manifest already exists |
| C Allow-list | Kept | Kept | Kept, one entry each | Yes | Yes, with one entry | Entries to review and keep current |
| D Built at test time | Moved to test time | Kept | Built at test time | Yes | After the case changes | One-time change, then per case |
| E Warn | Kept | Kept | Kept | Warns only | Yes | Low, enforces nothing |
| F By file type | Kept | Kept | Kept for data extensions | Yes, in listed types | Yes | Extension lists |
| G Unpaired only | Kept | Kept | Kept | Bidirectional controls only, when unpaired | Yes | Pairing logic, plus a second rule |

## 7. Recommendation

Strategy B, in v0.1:

1. **Rule.** No tracked file outside the files
   `fixtures/synthetic/MANIFEST.json` lists holds a literal code point of
   the set, read as UTF-8 with replacement for invalid sequences, so a file
   like `cc-broken-record.jsonl` is still scanned.
2. **Enforcement.** A new corpus-guard rule in all five modes: `--hook`
   denies an agent's write that holds such a code point (the decoding of
   section 5 is caught when it happens), `--staged` and `--pre-push` catch
   hand edits, `--range` catches one added and removed inside a pull
   request, and `--tree` runs in `npm run check`. `--hook` runs only G1, G3
   and G4 today (RFC-0005 "Corpus guard"), so the rule joins that list.
3. **Failure action (D40ff-008).** As in section 6: the finding names the
   file, line, byte offset and `U+XXXX` name; the author writes an escape form
   the tools keep (`\u{XXXX}` or `String.fromCodePoint(0xXXXX)` in
   TypeScript, a numeric character reference in a Markdown code span) or
   moves the byte into a generator.
4. **Requirements.** An RFC-0008 requirement for the repository rule, beside
   REQ-BLD-006 and REQ-BLD-007, mapped in RFC-0004's T8 row; RFC-0005's
   "Corpus guard" adds the rule and its modes. Tests first, with must-fail
   inputs built from escapes at run time (P12).

Why B: it is the only rejecting strategy that keeps every fidelity the
commander named, lands on `main` without changing a fixture, and adds no list
to maintain. The fixtures' generator and manifest already make every hidden
fixture byte reviewed code.

Fallbacks: C on top of B if a file outside the fixtures ever needs a literal;
D if the commander wants no hidden byte in any committed file at all.

## 8. Observations

- **Commit messages and pull request bodies** are outside tracked files.
  Mission 65ce-1's decoded U+202E reached a commit message. Whether the
  corpus guard's `--range` mode or RFC-0007's trailer checks read commit
  messages for these code points was not checked; the amending mission can
  decide whether the rule covers them.
- **Other harnesses.** Cursor's and Antigravity's file tools were not tested
  for escape decoding (P16 treats them as first-class). The corpus guard
  already runs before writes in all three harnesses (RFC-0005 "Hooks":
  Claude Code `Write` and `Edit`, Cursor `Write`, Antigravity `write_file`
  and `edit_file`), so B's write-time check covers them whatever their tools
  do.
- **Biome.** `noIrregularWhitespace` is on but is not a check for these code
  points (section 4).

## 9. Requests for information

RFI 65ce-6-1: One standard for hidden code points in tracked files

D65ce-012 asks for one standard that blanket rejection settles only if
nothing is lost. At `e3a9fdb`, blanket rejection loses the committed UTF-8
BOM fixture of REQ-PRV-013 (`claude-code/crlf-bom`) and would fail on `main`
at once. The options, from section 6: A blanket rejection; B rejection
outside the generated fixtures `MANIFEST.json` lists; C rejection with an
allow-list and reasons; D rejection everywhere with hidden fixture bytes
built at test time; E warn only; F scope by file type; G unpaired
bidirectional controls only.

Suggest: B, target v0.1, enforced by a new corpus-guard rule in all five
modes with the failure action of section 7, written as an RFC-0008
requirement mapped in RFC-0004 T8 and specified in RFC-0005's corpus guard
(why: it keeps every fidelity named, lands as it is, catches the agent
tools' decoded escapes at write time, and adds no list to maintain).

RFI 65ce-6-2: Add LRM, RLM and ALM to the set

The RFI's set holds UAX #9's explicit controls but not its three implicit
directional marks, LRM (U+200E), RLM (U+200F) and ALM (U+061C), which are
invisible and change how the neutral characters beside them are ordered. No
tracked file holds one at `e3a9fdb`.

Suggest: add them to the set in the same requirement, target v0.1 (why: no
file changes, and the rule then covers every directional formatting
character UAX #9 lists).

## 10. Sources

### 10.1 Web pages (read in a real browser on 2026-12-13)

- Trojan Source site: <https://trojansource.codes/>
- N. Boucher and R. Anderson, "Trojan Source: Invisible Vulnerabilities",
  arXiv 2111.00169 v2 (revised 2023-03-08):
  <https://arxiv.org/abs/2111.00169>, HTML
  <https://arxiv.org/html/2111.00169v2>
- NVD, CVE-2021-42574: <https://nvd.nist.gov/vuln/detail/CVE-2021-42574>
- UAX #9, Unicode Bidirectional Algorithm, Unicode 18.0.0, revision 52:
  <https://www.unicode.org/reports/tr9/>
- UTR #36, Unicode Security Considerations (stabilized):
  <https://www.unicode.org/reports/tr36/>
- UTS #55, Unicode Source Code Handling, version 2, revision 5:
  <https://www.unicode.org/reports/tr55/>
- UTS #39, Unicode Security Mechanisms, version 18.0.0, revision 34:
  <https://www.unicode.org/reports/tr39/>
- GitHub changelog, "Warning about bidirectional Unicode text":
  <https://github.blog/changelog/2021-10-31-warning-about-bidirectional-unicode-text/>
- Rust blog, "Security advisory for rustc (CVE-2021-42574)":
  <https://blog.rust-lang.org/2021/11/01/cve-2021-42574.html>
- GCC manual, Warning Options (`-Wbidi-chars`):
  <https://gcc.gnu.org/onlinedocs/gcc/Warning-Options.html>
- Biome, `noIrregularWhitespace`:
  <https://biomejs.dev/linter/rules/no-irregular-whitespace/javascript/> and
  <https://biomejs.dev/linter/rules/no-irregular-whitespace/css/>
- Unicode FAQ, UTF-8, UTF-16, UTF-32 and BOM:
  <https://www.unicode.org/faq/utf_bom.html>

### 10.2 Repository at `e3a9fdb`

- [RFC-0004](../../rfcs/0004-threat-model.md), threat T8;
  [RFC-0001](../../rfcs/0001-architecture.md) REQ-UI-026 and REQ-CLI-005;
  [RFC-0002](../../rfcs/0002-data-model-provenance-dedup.md) REQ-PRV-013
- [RFC-0005](../../rfcs/0005-agent-harness.md), "Corpus guard" and
  "Hooks", REQ-HRN-029, REQ-HRN-030, REQ-HRN-038 and REQ-HRN-039;
  [`.guard-allow`](../../.guard-allow)
- [RFC-0008](../../rfcs/0008-repository-build-release.md), REQ-BLD-006,
  REQ-BLD-007, REQ-BLD-019 and "Script contract";
  `tools/repo-check/src/line-endings.ts`; `biome.jsonc`; `.gitattributes`
- [Fixtures guide](../../fixtures/synthetic/README.md) and
  [fixtures AGENTS.md](../../fixtures/AGENTS.md);
  `fixtures/synthetic/MANIFEST.json`;
  `fixtures/synthetic/generators/claude-code/bytes.ts` and
  `fixtures/synthetic/generators/lib/jsonl.ts`
- [Decision log](../decisions.md): D7141-029, D7141-072, D7141-125,
  D40ff-008; D65ce-012 (mission 65ce-4)
