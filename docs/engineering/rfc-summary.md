<!-- Generated from rfcs/ (REQ-HRN-258);
     edit the source and run npm run agents:sync. -->

# RFC summary

## RFC-0000: RFC-lite process

Status: Accepted | Version: v1.1 | Size: 5143 chars | Open questions: none

Requirements: none

Links out: none | Linked by: 0008, 0010, 0012, 0015, 0016, 0017, 0021, 0023

Non-trivial changes start as a short RFC: a numbered Markdown file in `rfcs/`
that states testable requirements before any code is written.

## RFC-0001: Architecture

Status: Accepted (2026-12-10, D7141-158) | Version: v1.19 | Size: 114567 chars |
Open questions: 6

Requirements: REQ-CLI-001, 003 to 028; REQ-EXP-001 to 009, 011 to 025;
REQ-SEC-001 to 049, 400 to 401; REQ-STO-001 to 009, 050 to 057; REQ-UI-001 to
010, 013 to 121

Links out: 0009, 0010, 0012, 0013 | Linked by: 0003, 0004, 0005, 0006, 0008,
0009, 0010, 0011, 0012, 0013, 0021

viewsesh is an Electron desktop app and a command-line tool over one TypeScript
core (D7141-046). The core parses, deduplicates, stores and verifies transcripts
in one SQLite library (RFC-0002). The app renders sessions from the stored bytes
with React and a virtualized list, formats message Markdown through an
allow-list of elements, and shows provenance on every line and in an on-screen
band for screenshots. Fetching updates from the project's GitHub Releases is the
one network access the product makes (D7141-061): one update process does it
([RFC-0010](../../rfcs/0010-updates.md)), and the CLI never touches the network.

- Does `webUtils.getPathForFile` return a dropped directory's path?
- Are 1 s and 500 ms right for the reference machine?
- When does the app move to Electron 46?
- Which Markdown parser does the content renderer use?
- Where do message text, tool name, arguments, command line, result, command
  output and a field's tab width come from?
- Which fonts does the app bundle?

## RFC-0002: Data model, provenance and dedup

Status: Accepted (2026-12-10, D7141-159) | Version: v1.17 | Size: 113856 chars |
Open questions: 11

Requirements: REQ-DED-001 to 012; REQ-PRV-001 to 094; REQ-SEC-050 to 098;
REQ-STO-010 to 049, 100 to 102

Links out: 0008, 0009, 0010, 0012, 0013 | Linked by: 0003, 0004, 0006, 0009,
0011, 0012, 0013

viewsesh keeps the exact bytes of every source once, content-addressed by
SHA-256, and can rebuild every source byte for byte. Every source line or native
record becomes exactly one record, bound to its place by a hash. Every copy is
kept and every place it was found is recorded. Two roots answer two questions:

- Should a build re-parse versions it could not parse before (no parse, or "not
  parsed: `<limit>`"), and versions parsed under other limits by its own
  adapter...
- Should a reparse also re-route files a newer router would claim, or give to
  another adapter?
- Show an older parse in the view?
- A change to an adapter's identity rule, such as v0.2's decryption of `.pb`
  files (D7141-025), which turns a `preserved:` identity into a real one?
- Page-level checks of rendered exports (a page's text against its data, missing
  or reordered pages)?
- Per-line Brotli or packed groups?
- Matters and legal holds in v0.1?
- Parse-limit defaults (4 MiB line, 1,000,000 values, nesting 256)?

## RFC-0003: Ingest adapters

Status: Accepted (2026-12-10, D7141-160) | Version: v1.7 | Size: 40539 chars |
Open questions: 6

Requirements: REQ-ING-001 to 040; REQ-SEC-100 to 109

Links out: 0001, 0002, 0007, 0012 | Linked by: 0004, 0005, 0008, 0012

An adapter turns one harness's files into the records of
[RFC-0002](../../rfcs/0002-data-model-provenance-dedup.md). viewsesh v0.1 ships
four: Claude Code, the Cursor agent CLI (1.x and 2.x), Antigravity and Codex
CLI. Path rules decide which files are claimed, without opening any; content
decides which adapter parses a claimed file. Each adapter maps every line or
SQLite row to exactly one record, derives transcript identity from content,
publishes a field catalog, verifies the hashes its harness writes, and keeps
what it cannot interpret. Adapters open no path, decrypt nothing and call no
harness.

- Records for compressed Codex rollouts?
- Two plain transcripts that begin with the same line share an anonymous
  identity.
- Sidecar text (Claude Code tool results, Antigravity step outputs) is stored
  but not searchable.
- Rows SQLite no longer returns are kept as bytes but are not records.
- Key fields such as `blobEncryptionKey` show on screen and in exports in v0.1
  (D7141-013, D7141-043).
- Agent CLI and Antigravity store paths on Windows and Linux are inferred.

## RFC-0004: Threat model

Status: Accepted (2026-12-10, D7141-161) | Version: v1.26 | Size: 65428 chars |
Open questions: 2

Requirements: REQ-SEC-150 to 156, 158 to 166, 199

Links out: 0001, 0002, 0003, 0005, 0006, 0007, 0008, 0009, 0010, 0011, 0012,
0013, 0014, 0016 | Linked by: 0005, 0008, 0010, 0011, 0012, 0013, 0014, 0015,
0016, 0021

One table names every threat to viewsesh, its users and the repository, and maps
each to the requirements that defend against it or to the risk that remains. It
cross-checks the security requirements of
[RFC-0001](../../rfcs/0001-architecture.md),
[RFC-0002](../../rfcs/0002-data-model-provenance-dedup.md),
[RFC-0003](../../rfcs/0003-ingest-adapters.md),
[RFC-0006](../../rfcs/0006-exports-and-bates-numbering.md),
[RFC-0009](../../rfcs/0009-session-exports.md),
[RFC-0010](../../rfcs/0010-updates.md),
[RFC-0011](../../rfcs/0011-user-interface.md),
[RFC-0012](../../rfcs/0012-search.md) and
[RFC-0013](../../rfcs/0013-application-files-and-logging.md), maps the
repository requirements of [RFC-0005](../../rfcs/0005-agent-harness.md),
[RFC-0007](../../rfcs/0007-agent-attestation.md),
[RFC-0008](../../rfcs/0008-repository-build-release.md),
[RFC-0014](../../rfcs/0014-harness-evaluation.md) and
[RFC-0016](../../rfcs/0016-change-delivery-lifecycle.md), and adds requirements
for two areas they leave open: the supply chain, and the agents that build
viewsesh.

- Should issue and PR comments be scanned for transcript content (T15)?
- Should the workflow lint that proves REQ-SEC-161 also fail a `workflow_run` or
  `issue_comment` workflow that checks out, downloads artifacts of or runs the
  t...

## RFC-0005: Agent harness

Status: Accepted (2026-12-09, D7141-098) | Version: v1.20 | Size: 194363 chars |
Open questions: 11

Requirements: REQ-HRN-001 to 017, 025 to 074, 080 to 082, 250 to 292, 306 to 307

Links out: 0001, 0003, 0004, 0007, 0008, 0010, 0012, 0013, 0014, 0015, 0016,
0023 | Linked by: 0004, 0007, 0008, 0014, 0015, 0016, 0023

Repo-level and directory-level guides, path-scoped rules, hooks and saved doc,
code and compliance reviewers keep every coding agent (Claude Code, Cursor,
Antigravity and others) on the project's process. An area rule per product area
brings that area's RFCs, decisions, principles and invariants into context when
an agent touches its files, and names the check that holds each invariant.
Rules, skills and saved prompts are written once in `agents/` and generated for
each tool. Hooks are TypeScript, tested like product code; a `test-first` hook
watches for source written before its test. Each kind of agent has a context
profile that says what it reads in full and what it searches, within a budget;
orchestrators read a generated summary of every RFC in place of the RFCs
themselves. Each gate that starts in observe mode has a decision trigger that
opens an issue with its action, owner and due date.

- When does the `test-first` hook move to `enforce`?
- What makes room next when always-loaded text approaches 36,000 characters?
- When does Antigravity's `trigger: glob` replace `trigger: model_decision` for
  `.agents/rules/<area>.md`?
- Are the profile budgets right?
- When does role-based reading replace D7141-074's every-RFC reading?
- Is 4,000 characters the right area-rule budget?
- Should the guides drop boosters and negations, as Anthropic now advises?
- Should the Cursor code-reviewer subagent set `readonly: true`?

## RFC-0006: Exports and Bates numbering

Status: Proposed | Version: v1.2 | Size: 12343 chars | Open questions: 2

Requirements: REQ-EXP-100 to 108; REQ-SEC-200 to 201

Links out: 0001, 0002 | Linked by: 0004

viewsesh v0.2 adds productions: a numbered package of PDFs and native files with
a load file, in the form e-discovery platforms take in. Every page carries a
Bates number, every native file gets a number and a slip sheet, and the custody
log records the numbers used. Exports also gain page-level checks: each page's
canonical text is hashed into the export's content root, and `viewsesh verify`
reports a page that was edited, dropped, repeated or reordered.

- Which PDF text extractor?
- Does Chromium's `printToPDF` output extract back to the canonical page text on
  every OS?

## RFC-0007: Agent provenance attestation

Status: Accepted (2026-12-09, D7141-078) | Version: v1.6 | Size: 54787 chars |
Open questions: 4

Requirements: REQ-HRN-018 to 024, 100 to 105

Links out: 0005, 0008, 0016 | Linked by: 0003, 0004, 0005, 0008, 0014, 0015,
0016, 0023

Every commit an agent writes carries the same three git trailers, whatever the
model, harness or environment: `Assisted-by` (the Linux kernel's form, for
interoperability), `Agent-Session`, and a versioned, extensible
`Agent-Attestation` that records harness, model, settings such as effort,
environment and OS. A `commit-msg` hook fills them from what the harness exposes
and marks every value the agent only declared. People commit under their own
address with `Signed-off-by` instead, and allow-listed bots carry neither. Pull
requests merge by squash, through CLI `attest squash-body`, GitHub web's
`COMMIT_MESSAGES` default, or the curated `.github/workflows/merge.yml`
workflow; agent pull request bodies record prerequisite pull requests and the
filing agent's full session ID, and post-merge CI verifies every squash commit
on `main`. viewsesh reads the same trailers to link commits to the sessions that
produced them.

- Which values does each harness expose to hooks (model, effort, mode, session
  ID)?
- Where does the standard live for repositories other than viewsesh?
- How does the `commit-msg` hook tell an agent's commit from a person's?
- Which address does GitHub accept as `gh pr merge --author-email`?

## RFC-0008: Repository, build and release

Status: Accepted (2026-12-09, D7141-107) | Version: v1.29 | Size: 325874 chars |
Open questions: 11

Requirements: REQ-BLD-001 to 104, 110 to 139, 180 to 185, 190 to 194, 200 to
203, 210 to 218

Links out: 0000, 0001, 0003, 0004, 0005, 0007, 0010, 0012, 0013, 0014, 0016 |
Linked by: 0002, 0004, 0005, 0007, 0010, 0011, 0012, 0013, 0014, 0015, 0016,
0021

viewsesh is one git repository of npm workspaces (D7141-057): the core, the CLI,
the desktop app and the repository tools, installed from one lockfile with one
pinned Node and npm. Its code is TypeScript; independent test oracles may be
Python 3 with the standard library only (D7141-058). One set of npm scripts runs
every check the same way on a laptop, in an agent hook and in CI. CI proves each
change on Linux before it merges and on macOS and Windows after (D7141-095),
enforces test-first work and requirement traceability, and guards `main` with
committed rulesets. Automated pull requests move every exact pin as new releases
qualify (D7141-094). One desktop app builds every OS's artifacts. Releases carry
one version for the whole repository, a build identity that names the commit,
and an artifact set per supported OS and architecture, published only with the
maintainer's approval. This RFC fixes the project's naming conventions and
amends the accepted [RFC-0000](../../rfcs/0000-rfc-process.md), which by its own
rule changes only through a new RFC (Design, "Amendments to RFC-0000"): how an
RFC is accepted, the requirement area `BLD` (repository, build, CI and release),
and the traceability rule (REQ-BLD-041, 042).

- Which installers ship in v0.1?
- How does the Linux `.zip` start with Chromium's sandbox on, since a zip cannot
  make `chrome-sandbox` root-owned with mode 4755 ("Builds")?
- Who owns the `CODEOWNERS` paths?
- Should a required check prove the reviewer's verdict (D7141-016)?
- Windows 11 on x64 has no standard GitHub runner.
- How does the maintainer commit under his own address in a checkout whose local
  identity is `info@nobul.tech` (D7141-022, D7141-077)?
- Which mutation tool, and with what exception?
- Should mutation testing reach the other tier-3 paths (`apps/desktop` main and
  preload, `tools/agent-hooks`)?

## RFC-0009: Session exports

Status: Accepted (2026-12-09, D7141-099) | Version: v1.10 | Size: 58060 chars |
Open questions: 11

Requirements: REQ-EXP-200 to 226; REQ-SEC-250 to 265

Links out: 0001, 0002 | Linked by: 0001, 0002, 0004, 0011

File > Export writes one or many whole sessions as HTML, Markdown or JSON. One
session becomes one folder; several become one folder inside one zip file.
Inside, every session is one file, all in one directory, with each session's
data and custody files in a `data/` subdirectory. Each session is its own export
in the sense of [RFC-0002](../../rfcs/0002-data-model-provenance-dedup.md), so a
session file with its `data/` files verifies without the rest. HTML and Markdown
show message content formatted by the app's own renderer (D7141-072); Markdown
carries it as Markdown that cannot run, load or forge anything in the viewers
this RFC's tests cover. The CLI writes the same session, data and index files as
the app, byte for byte (REQ-EXP-220). File and entry names come only from fixed
parts and computed values (REQ-SEC-250), and every format carries the provenance
and custody fields it can hold.

- Which zip writer?
- Export every version of a session, not only the shown ones?
- Session titles (such as a harness's generated title) in the H1?
- Verify a zip without extracting it?
- PDF and PNG in File > Export?
- An HTML file of a 100,000-record session holds every record in base64 and may
  be slow to open in a browser.
- Owner-only permissions on macOS and Linux may surprise a user who shares the
  folder.
- A data file of several GiB is one JSON document.

## RFC-0010: Updates

Status: Accepted (2026-12-09, D7141-097) | Version: v1.9 | Size: 63029 chars |
Open questions: 3

Requirements: REQ-SEC-300 to 316; REQ-UPD-001 to 019

Links out: 0000, 0001, 0004, 0008, 0013 | Linked by: 0001, 0002, 0004, 0005,
0008, 0011, 0012, 0013, 0014, 0016, 0021

The desktop app keeps itself up to date from the project's GitHub Releases
(D7141-061). One short-lived update process, the product's only network client,
talks only to GitHub; every file it fetches is checked against an update
manifest signed with the project's one Ed25519 key, kept on the maintainer's
machine (D7141-090), so an update is verified whether or not its build is
signed. No other hosting is needed: no Amazon S3, Azure Blob or Google Cloud
storage.

- Squirrel.Windows has had no release since 2.0.1 in 2020 and asks for
  maintainers (S8).
- Should updates default to automatic?
- What if GitHub moves release assets to another host?

## RFC-0011: User interface

Status: Accepted (2026-12-12, D717a-008) | Version: v1.8 | Size: 66949 chars |
Open questions: 7

Requirements: REQ-SEC-350 to 353; REQ-UI-200 to 242

Links out: 0001, 0002, 0004, 0008, 0009, 0010, 0012, 0013 | Linked by: 0004,
0012, 0013

The desktop app is one main window: a library pane that lists sessions, the
session view with its provenance band
([RFC-0001](../../rfcs/0001-architecture.md)), a detail panel for a record's
provenance and raw bytes, a toolbar and a status bar. This RFC names the screens
and how the user moves between them, the application menu on each OS, the
keyboard model, the settings and where they are kept, light, dark and
forced-colours theming, and how the app meets WCAG 2.2 AA (D7141-060), read for
desktop software through W3C's WCAG2ICT note.

- Which session-view role and keys?
- Does `page.emulateMedia` reach an Electron window for forced colours and
  reduced motion on Windows and Linux?
- A high-contrast token set for macOS "Increase contrast" (`prefers-contrast:
  more`)?
- User-made token sets (D7141-032, "styling that can change later")?
- Interface languages?
- Can Orca read the menu bar Electron draws on Linux?
- How will v0.2 lay out search results?

## RFC-0012: Search

Status: Accepted (2026-12-12, D717a-009) | Version: v1.20 | Size: 237225 chars |
Open questions: 10

Requirements: REQ-SEC-450 to 473; REQ-SRC-001 to 033, 040 to 053, 060 to 066,
070 to 074, 080 to 084, 090 to 095, 100 to 107, 110 to 160, 162 to 255, 258 to
356

Links out: 0000, 0001, 0002, 0003, 0004, 0008, 0010, 0011, 0013 | Linked by:
0001, 0002, 0003, 0004, 0005, 0008, 0011, 0013, 0014, 0021

The app and the CLI search a library in two legs. The keyword leg is
Google-style and forgiving: exact words first, then accent and word-form
variants, then spelling corrections, with filters by harness, session, kind,
role, time and any catalogued field, all inside the SQLite that `node:sqlite`
bundles. The semantic leg, an alpha in v0.1 that a setting, on by default, turns
on or off for queries (D7141-108, 123, 147), finds records near the query in
meaning with a bundled open-source BERT-class model,
granite-embedding-97m-multilingual-r2 (D7141-109), run by `onnxruntime-web`'s
WebAssembly build (D7141-110). The two ranked lists merge by reciprocal rank
fusion, exact keyword matches always first, and every result names the methods
that found it. A result opens in its session, in context.

- **Pause on battery?**
- **The 30-day age rule for model weights.**
- **The mirror's form.**
- **Chinese, Japanese and Thai word search.**
- **Which RFC designs v0.2 content deletion?**
- **The keyword index's growth from harness text** (about double; Design,
  "Scale").
- **blink-8M as a fast first pass?**
- **Index workers or runtime threads, and REQ-SEC-466's bound?**

## RFC-0013: Application files and logging

Status: Accepted (2026-12-10, D7141-162) | Version: v1.6 | Size: 98322 chars |
Open questions: 14

Requirements: REQ-CLI-100 to 113; REQ-LOG-001 to 041; REQ-PTH-001 to 037;
REQ-SEC-500 to 537

Links out: 0001, 0002, 0004, 0008, 0010, 0011, 0012 | Linked by: 0001, 0002,
0004, 0005, 0008, 0010, 0011, 0012

Besides a library the user places, viewsesh writes four kinds of file: settings,
data (the default library and pending custody entries), logs written while no
library is open, and rebuildable caches. This RFC names each kind's place as a
role (`config`, `data`, `state`, `cache`), gives one directory per role on each
OS, following each OS's own guidance, and puts the table in one paths module in
`packages/core` that the app and the CLI share. It specifies product logging:
JSON Lines records of typed events with no free text, written by three processes
and relayed by the others, capped and kept for 30 days. It sets the CLI's output
rules, where SQLite and Chromium put their own files, what backups and OS search
indexes skip, which library locations viewsesh refuses or asks about, and how
lint rules, a file-tree probe and generated documents keep every platform
uniform.

- **Question 3, first part: does a mapped network drive resolve to a `\\`
  path?**
- **Question 13, macOS indexing.**
- **How does iCloud's Desktop and Documents option show on disk?**
- **Which variables does OneDrive set?**
- **Does a drive mapped in Explorer by a standard user resolve to a `\\` path?**
- **What ACL does a standard user's `%LOCALAPPDATA%` pass down?**
- **Do Windows 11 26H2's default Windows Search rules exclude `AppData`?**
- **Squirrel's layout and its own files.**

## RFC-0014: Harness evaluation

Status: Accepted (2026-12-12, D717a-010) | Version: v1.9 | Size: 140105 chars |
Open questions: 8

Requirements: REQ-HRN-150 to 152, 200 to 249, 310

Links out: 0004, 0005, 0007, 0008, 0010, 0012 | Linked by: 0004, 0005, 0008,
0015, 0016, 0023

The harness artifacts of [RFC-0005](../../rfcs/0005-agent-harness.md) (guides,
area rules, hooks, skills, saved prompts, permission rules) are tested in three
tiers. A deterministic tier runs in `npm run check` on every pull request,
offline: golden files, a must-fail proof per guard rule, permission-rule
examples, skill lint and a size budget for the text every session loads. A
live-loading tier runs real headless Claude Code, agent CLI and Antigravity
(`agy -p`) sessions in a throwaway repository and checks which instructions and
hooks loaded for which file. A behavioural tier runs scripted tasks several
times per harness and model, grades them by code, and compares each changed rule
with its previous version. The live and behavioural tiers run each harness's
command-line tool in print mode on the maintainer's machine and subscriptions,
with the most cost-efficient model that serves the case, after every change to a
harness artifact and weekly (D7141-124, D40ff-001). Claude Code's also run in
CI, signed in through GitHub OIDC workload identity federation, since CI holds
no subscription token (D7141-142, D7141-143).

- Budget, cadence and credentials (RFI 05fc-2, asked as RFI 7141-112).
- Anthropic's advice to "Avoid boosters (IMPORTANT, MUST, CRITICAL)"
  ([unhobbling](https://claude.dev/blog/unhobbling-agent-harnesses/)) against
  the commander'...
- Harnesses beyond Claude Code and Cursor.
- May the live and behavioural tiers run in CI with the maintainer's
  subscription tokens as repository secrets (RFI 7141-118, from design review
  e44a-3's findi...
- At what local time does the LaunchAgent run, and who installs it?
- Does the `harness-eval` label exist before the first scheduled run?
- How are cost figures shown, in a public status issue?
- Can a Cursor probe learn which rules loaded without asking the model?

## RFC-0015: Agentic development process

Status: Accepted (2026-12-12, D717a-011) | Version: v1.6 | Size: 86618 chars |
Open questions: 3

Requirements: REQ-PRC-001 to 027, 080 to 083, 095 to 106, 120

Links out: 0000, 0004, 0005, 0007, 0008, 0014, 0016 | Linked by: 0005, 0016,
0021, 0023

This RFC formalizes viewsesh's binding agentic engineering workflow as testable
EARS requirements under the new `PRC` requirement area (amending
[RFC-0000](../../rfcs/0000-rfc-process.md)'s area list). It replaces the
informal authority of [agentic development](agentic-development.md), which
becomes non-authoritative reference material (D40ff-006). It covers pull request
provenance and metadata, risk tiers with raised soft size thresholds,
independent review and compliance verification gates, actionable failure
conditions, oracle discipline, delegation, worktree isolation, progress logging,
session handoff and the work queue of GitHub issues, while linking to
[RFC-0005](../../rfcs/0005-agent-harness.md),
[RFC-0007](../../rfcs/0007-agent-attestation.md),
[RFC-0008](../../rfcs/0008-repository-build-release.md) and
[RFC-0014](../../rfcs/0014-harness-evaluation.md) for harness, attestation, CI
and evaluation mechanics.

- Should `ci:pr-metadata` (REQ-PRC-001 to 004) and `ci:doc-review` (RFC-0005
  REQ-HRN-016, REQ-HRN-278 and REQ-PRC-026, in
  `tools/md-lint/src/pr-review-check.ts...
- Should REQ-PRC-002 accept a top-level session ID in `Agent-Session:` when
  commits carry child delegate session IDs?
- Should REQ-PRC-026's CI `Compliance review` check expand beyond governance and
  harness paths to all product code PRs?

## RFC-0016: Change delivery lifecycle

Status: Proposed | Version: v1.2 | Size: 88290 chars | Open questions: 2

Requirements: REQ-DLV-001 to 007, 010 to 014, 020 to 023, 030 to 032, 040 to
044, 050 to 052, 060 to 062, 070 to 075, 080

Links out: 0000, 0004, 0005, 0007, 0008, 0010, 0014, 0015, 0021 | Linked by:
0004, 0005, 0007, 0008, 0015

This RFC specifies how a viewsesh change travels from a branch to `main` and how
its worktree and branch are retired afterwards: the software development life
cycle (SDLC), the commander's "document it, test it, ship it". It holds the one
pull request contract that CI code and four RFCs held in pieces, a local
pre-flight and a hook that run CI's body checks before a pull request opens, the
merge path, worktree and branch maintenance, how a decision rolls out into
artifacts, how a gate moves from observe to enforce, and a limited automated
pull request review through the Anthropic API.

- What monthly ceiling should the API review stay under?
- Should the `pr-preflight` hook also check `gh pr merge`, and the MCP merge
  tool be denied?

## RFC-0017: Harness engineering template and boundary

Status: Proposed | Version: v1.2 | Size: 34802 chars | Open questions: 4

Requirements: REQ-HEN-001 to 012

Links out: 0000, 0023 | Linked by: none

Each supported development harness gets its own engineering RFC, and this RFC is
their template and boundary: what a harness RFC holds, the Design sections it
has, the per-harness JSON file the generated harness matrix is built from, the
exact evaluation launch each harness records, and the coverage check that holds
every Accepted requirement in scope to a test or a declared check.

- Should the coverage scope grow to every Accepted RFC?
- Should the check compare the values of a harness RFC's "Evaluation launch"
  table with its harness file?
- Should `review` and `release-gate` refs resolve to IDs?
- What status does a removed harness's RFC take?

## RFC-0021: Developer experience, development builds and releases

Status: Proposed | Version: v1.0 | Size: 44924 chars | Open questions: 8

Requirements: REQ-DEV-001 to 007, 020 to 024; REQ-DOC-001 to 012

Links out: 0000, 0001, 0004, 0008, 0010, 0012, 0015 | Linked by: 0016

This RFC defines viewsesh's developer experience (DX) for the people and coding
agents who build it: one command, `npm run dev`, that builds the desktop app in
watch mode and runs it through the same `app://` loading path as a release; how
development builds differ from general releases; the release channels a
`release` build can belong to (`stable` in v0.1, release candidates as GitHub
prereleases, `beta` in v0.2, nightlies only as workflow artifacts); and one
standard for storing, indexing and citing the sources that research notes, tool
evaluations and RFCs rely on. It declares the requirement area `DEV` (developer
experience, development builds and release channels), beside the areas of
[RFC-0000](../../rfcs/0000-rfc-process.md#requirements), and takes `REQ-DOC-001`
to `049` of RFC-0000's `DOC` area.

- **RFI 65ce-14-1: answer the Vite record's RFI 8097-3-1 with this RFC's
  development loop?**
- **RFI 65ce-14-2: ship `npm run dev` with Wave 5F-5a's first runnable host
  entry (v0.1) rather than now?**
- **RFI 65ce-14-3: is the v0.2 beta a side-by-side app (own name, application
  ID, data and library) rather than the stable app switched to a beta feed?**
- **RFI 65ce-14-4: what happens to RFC-0010's v0.2 staged rollouts?**
- **RFI 65ce-14-5: reserve `S<n>` for sources in all new text (REQ-DOC-011)?**
- **RFI 65ce-14-6: send cited public URLs to the Internet Archive for archive
  copies (REQ-DOC-005)?**
- **RFI 65ce-14-7: link checks as TypeScript in `tools/md-lint/` (offline in
  `npm run check`, online on a schedule) rather than lychee?**
- **RFI 65ce-14-8: when is this RFC accepted?**

## RFC-0023: Codex harness

Status: Proposed | Version: v1.1 | Size: 23862 chars | Open questions: none

Requirements: REQ-HCD-001 to 019

Links out: 0000, 0005, 0007, 0014, 0015 | Linked by: 0005, 0017

Codex joins the development harnesses under the key `codex`. A local fixture
sends fixed responses to the installed CLI. This lets contributors check
instruction delivery, child results and isolation without signing in or paying
for inference. Desktop and hosted behaviour need separate proof.
