<!-- Generated from rfcs/ (REQ-HRN-258);
     edit the source and run npm run agents:sync. -->

# RFC summary

## RFC-0000: RFC-lite process

Status: Accepted (2026-12-08, D7141-076) | Version: v1.3 | Size: 20826 chars |
Open questions: 1

Requirements: REQ-GOV-001 to 015

Links out: 0005, 0008, 0015, 0016, 0017, 0021, 0036 | Linked by: 0005, 0008,
0010, 0012, 0013, 0015, 0016, 0017, 0018, 0019, 0020, 0021, 0022, 0023, 0026,
0027, 0028, 0029, 0032, 0034, 0035

Write testable requirements before code. Use this RFC to propose, accept, amend
and trace each obligation through implementation and proof.

- How should [RFC-0017](../../rfcs/0017-harness-engineering.md#coverage-check)
  retain a release review when its requirement gains a named test?

## RFC-0001: Architecture

Status: Accepted (2026-12-10, D7141-158) | Version: v1.21 | Size: 117622 chars |
Open questions: 6

Requirements: REQ-CLI-001, 003 to 028; REQ-EXP-001 to 009, 011 to 025;
REQ-SEC-001 to 049, 400 to 401; REQ-STO-001 to 009, 050 to 057; REQ-UI-001 to
010, 013 to 121

Links out: 0002, 0009, 0010, 0012, 0013, 0021 | Linked by: 0003, 0004, 0005,
0006, 0008, 0009, 0010, 0011, 0012, 0013, 0021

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

Status: Accepted (2026-12-10, D7141-159) | Version: v1.18 | Size: 128514 chars |
Open questions: 12

Requirements: REQ-DED-001 to 012; REQ-PRV-001 to 094; REQ-SEC-050 to 098;
REQ-STO-010 to 049, 100 to 102

Links out: 0008, 0009, 0010, 0012, 0013 | Linked by: 0001, 0003, 0004, 0006,
0009, 0011, 0012, 0013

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

Status: Accepted (2026-12-10, D7141-160) | Version: v1.8 | Size: 46030 chars |
Open questions: 8

Requirements: REQ-ING-001 to 041; REQ-SEC-100 to 109

Links out: 0001, 0002, 0007, 0012 | Linked by: 0004, 0005, 0012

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
- Four shared identity readings and CR-only fixture (#231)?
- Escaped field-path grammar migration (#233)?

## RFC-0004: Threat model

Status: Accepted (2026-12-10, D7141-161) | Version: v1.29 | Size: 69607 chars |
Open questions: 2

Requirements: REQ-SEC-150 to 156, 158 to 166, 199

Links out: 0001, 0002, 0003, 0005, 0006, 0007, 0008, 0009, 0010, 0011, 0012,
0013, 0014, 0016, 0021 | Linked by: 0005, 0008, 0010, 0011, 0012, 0013, 0014,
0015, 0021, 0022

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

Status: Accepted (2026-12-09, D7141-098) | Version: v1.27 | Size: 179161 chars |
Open questions: 5

Requirements: REQ-HRN-001 to 017, 025 to 074, 080 to 082, 171 to 178, 250 to
292, 306 to 307

Links out: 0000, 0001, 0003, 0004, 0007, 0008, 0012, 0013, 0014, 0015, 0016,
0017, 0021, 0023 | Linked by: 0000, 0004, 0007, 0008, 0014, 0015, 0016, 0017,
0019, 0020, 0022, 0023

Guides, rules, hooks, skills, profiles and saved reviewers keep Claude Code,
Cursor agent CLI 2.x, Antigravity and Codex on the project's process. This RFC
owns shared capabilities; [RFC-0014](../../rfcs/0014-harness-evaluation.md) owns
evaluation, [RFC-0017](../../rfcs/0017-harness-engineering.md) owns lifecycles,
templates and qualification, harness RFCs own surface mechanics, and Phase 8
RFCs (`0024` to `0035`) own per-hook contracts. Canonical sources in `agents/`
generate per-harness outputs (`hook-writer` is the sole non-reviewer agent
exception), area guidance migrates to `area-context` (`0025`), reading selects
before measuring with truncation recovery, and observe-mode gates carry
actionable decision triggers.

- When does Antigravity's `trigger: glob` replace `trigger: model_decision` for
  `.agents/rules/<area>.md`?
- Are the profile budgets right?
- Is 4,000 characters the right area-rule budget?
- Should the Cursor code-reviewer subagent set `readonly: true`?
- When does `hook-writer` (`REQ-HRN-174`) activate on each supported harness?

## RFC-0006: Exports and Bates numbering

Status: Proposed | Version: v1.3 | Size: 17254 chars | Open questions: 2

Requirements: REQ-EXP-100 to 108; REQ-SEC-200 to 201

Links out: 0001, 0002, 0009 | Linked by: 0004, 0009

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

Status: Accepted (2026-12-09, D7141-078) | Version: v1.7 | Size: 58961 chars |
Open questions: 4

Requirements: REQ-HRN-018 to 024, 100 to 105

Links out: 0005, 0008, 0016, 0023 | Linked by: 0003, 0004, 0005, 0008, 0014,
0015, 0016, 0020, 0023, 0033

Record agent work with three Git trailers, `Assisted-by`, `Agent-Session` and
`Agent-Attestation`. Keep the source attestations through squash and check the
resulting commit on `main`.

- Which values does each harness expose to hooks (model, effort, mode, session
  ID)?
- Where does the standard live for repositories other than viewsesh?
- How does the `commit-msg` hook tell an agent's commit from a person's?
- Which address does GitHub accept as `gh pr merge --author-email`?

## RFC-0008: Repository, build and release

Status: Accepted (2026-12-09, D7141-107) | Version: v1.35 | Size: 290811 chars |
Open questions: 11

Requirements: REQ-BLD-001 to 104, 110 to 141, 180 to 185, 190 to 194, 200 to
203, 210 to 233

Links out: 0000, 0001, 0004, 0005, 0007, 0010, 0013, 0014, 0015, 0016, 0017,
0021, 0022 | Linked by: 0000, 0002, 0004, 0005, 0007, 0010, 0011, 0012, 0013,
0014, 0015, 0016, 0021, 0022

This RFC specifies how viewsesh organizes, checks, builds and releases the core,
CLI, desktop app and repository tools. Their npm workspaces share one Git
repository, lockfile and pinned Node and npm versions (D7141-057). The code is
TypeScript. Independent test oracles may use Python 3 with its standard library
only (D7141-058). Common npm scripts support local checks, hooks and CI,
including test-first checks and [RFC-0000's traceability
rules](../../rfcs/0000-rfc-process.md#traceability). Linux jobs gate merges to
`main` under committed rulesets. macOS and Windows jobs run after merges
(D7141-095). Automated pull requests move eligible pins (D7141-094). The naming
conventions cover one desktop app for every supported OS. Each release has one
version, a build identity that names the commit and artifacts for each supported
OS and architecture. Publication requires the maintainer's approval.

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

Status: Accepted (2026-12-09, D7141-099) | Version: v1.11 | Size: 64787 chars |
Open questions: 11

Requirements: REQ-EXP-200 to 226; REQ-SEC-250 to 265

Links out: 0001, 0002, 0006 | Linked by: 0001, 0002, 0004, 0006, 0011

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

Status: Accepted (2026-12-09, D7141-097) | Version: v1.11 | Size: 72771 chars |
Open questions: 3

Requirements: REQ-SEC-300 to 316; REQ-UPD-001 to 020

Links out: 0000, 0001, 0004, 0008, 0013, 0021 | Linked by: 0001, 0002, 0004,
0008, 0011, 0012, 0013, 0016, 0021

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

Status: Accepted (2026-12-12, D717a-008) | Version: v1.9 | Size: 74904 chars |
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

Status: Accepted (2026-12-12, D717a-009) | Version: v1.21 | Size: 215642 chars |
Open questions: 10

Requirements: REQ-SEC-450 to 474; REQ-SRC-001 to 033, 040 to 053, 060 to 066,
070 to 074, 080 to 084, 090 to 095, 100 to 107, 110 to 160, 162 to 255, 258 to
357

Links out: 0000, 0001, 0002, 0003, 0004, 0008, 0010, 0011, 0013 | Linked by:
0001, 0002, 0003, 0004, 0005, 0011, 0013, 0014, 0021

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

Status: Accepted (2026-12-10, D7141-162) | Version: v1.9 | Size: 104053 chars |
Open questions: 12

Requirements: REQ-CLI-100 to 113; REQ-LOG-001 to 041; REQ-PTH-001 to 037;
REQ-SEC-500 to 537

Links out: 0000, 0001, 0002, 0004, 0008, 0010, 0011, 0012 | Linked by: 0001,
0002, 0004, 0005, 0008, 0010, 0011, 0012, 0020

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

- **How does iCloud's Desktop and Documents option show on disk?**
- **Which variables does OneDrive set?**
- **Does a drive mapped in Explorer by a standard user resolve to a `\\` path?**
- **What ACL does a standard user's `%LOCALAPPDATA%` pass down?**
- **Do Windows 11 26H2's default Windows Search rules exclude `AppData`?**
- **Squirrel's layout and its own files.**
- **Does a main-process crash on Linux leave a Crashpad dump** when
  `crashReporter.start()` was never called, given `Crashpad/client_id` exists?
- **Do working copies get a Spotlight importer** by their names?

## RFC-0014: Harness evaluation

Status: Accepted (2026-12-12, D717a-010) | Version: v1.11 | Size: 154694 chars |
Open questions: 8

Requirements: REQ-HRN-150 to 153, 156 to 165, 200 to 249, 310

Links out: 0004, 0005, 0007, 0008, 0012, 0017, 0023 | Linked by: 0004, 0005,
0008, 0015, 0016, 0017, 0019, 0020, 0022, 0023, 0034

The harness artifacts of [RFC-0005](../../rfcs/0005-agent-harness.md) (guides,
area rules, hooks, skills, saved prompts, permission rules) are tested in three
tiers. A deterministic tier runs in `npm run check` on every pull request,
offline: golden files, a must-fail proof per guard rule, permission-rule
examples, skill lint and a size budget for the text every session loads. A
live-loading tier runs real headless Claude Code, Cursor agent CLI, Antigravity
(`agy -p`) and Codex sessions in a throwaway repository and checks which
instructions and hooks loaded for which file. A behavioural tier runs scripted
tasks several times per harness and model, grades them by code, and compares
each changed rule with its previous version. The live and behavioural tiers run
each harness's command-line tool in print mode on the maintainer's machine and
subscriptions, with the most cost-efficient model that serves the case, after
every change to a harness artifact and weekly (D7141-124, D40ff-001). Claude
Code's also run in CI, signed in through GitHub OIDC workload identity
federation, since CI holds no subscription token (D7141-142, D7141-143).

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

Status: Accepted (2026-12-12, D717a-011) | Version: v1.9 | Size: 98625 chars |
Open questions: 2

Requirements: REQ-PRC-001 to 027, 080 to 083, 095 to 106, 120 to 132

Links out: 0000, 0004, 0005, 0007, 0008, 0014, 0016 | Linked by: 0000, 0005,
0008, 0016, 0017, 0021, 0023, 0034

This RFC sets the engineering process for agents working on viewsesh. It covers
pull request provenance, metadata and size thresholds by risk tier, independent
reviews, compliance checks, failure actions, test oracles, delegation, worktree
isolation, progress, handoffs and the GitHub issue queue. [Agentic
development](agentic-development.md) provides background (D40ff-006).

- How should a filing agent without a matching commit proceed?
- Should REQ-PRC-026's CI `Compliance review` check expand beyond governance and
  harness paths to all product code PRs?

## RFC-0016: Change delivery lifecycle

Status: Accepted (2026-12-19, D0ea4-001) | Version: v1.4 | Size: 98649 chars |
Open questions: 2

Requirements: REQ-DLV-001 to 007, 010 to 015, 020 to 023, 030 to 032, 040 to
044, 050 to 051, 053 to 056, 060 to 064, 070 to 076, 080 to 082

Links out: 0000, 0005, 0007, 0008, 0010, 0014, 0015, 0017, 0021, 0023 | Linked
by: 0000, 0004, 0005, 0007, 0008, 0015, 0017, 0021, 0022, 0023, 0035

Follow a change from its branch through review, verified squash on `main` and
worktree retirement. This RFC defines the PR contract, maintenance, decision
rollout, gate transitions and independent audit.

- Which surfaces supply reliable interception?
- Which provider limits apply on activation?

## RFC-0017: Harness and hook engineering standards

Status: Proposed | Version: v1.6 | Size: 43109 chars | Open questions: 4

Requirements: REQ-HEN-001 to 022

Links out: 0000, 0005, 0014, 0015, 0016, 0023 | Linked by: 0000, 0005, 0008,
0014, 0016, 0018, 0019, 0020, 0023, 0024, 0025, 0026, 0027, 0028, 0029, 0030,
0031, 0032, 0034, 0035

This RFC establishes the engineering standard for supported development
harnesses and repository hooks: boundaries across shared, per-harness and
per-hook specifications, lifecycles and RFC templates for both, ten artifact
categories, individual artifact registration joined to the repository inventory,
shared hook architecture and shims, pre-emission validation, member-level
qualification, evaluation launches, generated matrices and requirement coverage
checks.

- **Compliance log retention and storage:** Finalize with Phase 8 before
  implementation (`REQ-HEN-019`, S2).
- **Automated launch table value comparison:** Suggest: keep row-label
  (`REQ-HEN-003`), field (`REQ-HEN-006`) and compliance-verifier checks in v0.1;
  automate...
- **Stable IDs for `review`/`release-gate` refs:** Suggest: enforce ID
  resolution in v0.1 once `RFC-0016` checklist items have stable IDs.
- **Status for a removed harness RFC:** Suggest: keep existing status and log
  removal in the version list (`REQ-HEN-011`).

## RFC-0018: Claude Code harness engineering

Status: Proposed | Version: v1.1 | Size: 49166 chars | Open questions: 5

Requirements: REQ-HCC-001 to 007

Links out: 0000, 0017 | Linked by: none

This RFC specifies Claude Code's native harness engineering under
[RFC-0017](../../rfcs/0017-harness-engineering.md): execution surfaces, loading
order, sign-in, permissions, subagent channel, attestation adapter, ten-category
artifact delivery (including all twelve Phase 8 hooks via `-cc` shims),
evaluation launch configuration, and gaps with compensating controls. Its seven
requirements (`REQ-HCC-001` to `007`) govern `claude -p` invocation arguments
and environment isolation, per-session and outer CI timeouts,
authentication-failure precedence, `InstructionsLoaded` probe logging, and
Claude Code commit attestation reconciled with `RFC-0033`.

- **Excluding user instructions on Mac:** Probe once after `#151` sign-in
  whether `CLAUDE_CONFIG_DIR` set to an empty temporary directory preserves
  macOS subsc...
- **Permission prompt handling in `-p`:** Suggest: keep `--permission-mode
  default` until the first live run; add `--permission-prompts none` in v0.1
  only if a...
- **Live probe for project skills:** Suggest: add a v0.1 live probe reading the
  `system/init` skill list once a recorded stream confirms its schema.
- **Asynchronous `InstructionsLoaded` flush race:** Suggest: compare the probe
  log against stream `Read` calls on the first live run and add a bounded
  2-second...
- **Minimum version enforcement (`2.1.295`):** Suggest: rely on `REQ-HRN-217`
  startup notices in v0.1 and add a hard version gate only if an older build
  appear...

## RFC-0019: Cursor agent CLI harness engineering

Status: Proposed | Version: v1.1 | Size: 53428 chars | Open questions: 7

Requirements: REQ-HCU-001 to 016

Links out: 0000, 0005, 0014, 0017 | Linked by: none

This RFC specifies Cursor agent CLI 2.x as the supported and evaluated Cursor
development harness (`D65ce-035`), while the product's `cursor-cli` ingest
adapter continues reading 1.x and 2.x transcripts (`D65ce-002`) and Cursor
editor `.cursor/` files remain unevaluated (`D65ce-066`). It defines how 2.x
delivers viewsesh's ten artifact categories and twelve Phase 8 hooks, how
`tools/harness-eval` launches `agent -p` on the maintainer's Mac with isolated
user state, and each native gap paired with its compensating control and failure
action.

- **Keeping `[compat.cursor] rules = false` in development**: suggest adding a
  note to root `AGENTS.md` once `REQ-HCU-008` lands so principles load once.
- **Calibrating 300-second timeout and 40-turn cap**: suggest keeping both until
  the first harness review measures durations (`REQ-HRN-224`), then setting
  twic...
- **Allow-list syntax `Bash(gh pr create:*)`**: unverified in 2.x; suggest
  adding an allowed example in the first `REQ-HRN-157` run and adding 2.x twins
  in RFC...
- **Keeping evaluation sessions out of `GROK_HOME` without copying
  `auth.json`**: suggest probing `GROK_AUTH_PATH` with an empty temporary
  `GROK_HOME` in v0.1...
- **2.x quota/usage-limit signature**: unobserved; suggest recording the first
  stderr and exit code under `REQ-HRN-160` (`#271`) and adding the signature
  here...
- **Pinning reviewer subagent models**: run `p5b` picked `fast` over `model:
  inherit`; suggest probing concrete `model:` frontmatter in v0.1.
- **Skills and subagent loading in SHA-256 repositories**: suggest confirming
  during the first `REQ-HCU-013` and `REQ-HRN-156` runs under `REQ-HRN-158`.

## RFC-0020: Antigravity harness engineering

Status: Proposed | Version: v1.1 | Size: 46545 chars | Open questions: 4

Requirements: REQ-HAG-001 to 010

Links out: 0000, 0005, 0007, 0013, 0014, 0017 | Linked by: none

This RFC specifies Antigravity's engineering integration across both the
Antigravity App (`Antigravity 2.0`) and the Antigravity CLI (`agy`): native
loading order, sign-in, permissions, subagent channels, attestation, delivery of
all ten `RFC-0017` artifact categories and twelve Phase 8 hooks, exact `agy -p`
evaluation launch parameters on the maintainer's Mac, verified per-surface
evidence, outstanding qualification and compensating controls.

- **Empty-`HOME` isolation (`#274`):** Once `REQ-HAG-008` runs after quota reset
  and returns `loaded`, suggest adopting empty `HOME` in `evaluationLaunch`
  and...
- **`invoke_subagent` allow-list necessity:** Suggest letting the first
  `REQ-HRN-156(b)` run on the maintainer's Mac determine whether
  `request-review` require...
- **Session and run timeout calibration:** Suggest keeping 900s per session and
  4h per run until the first harness review inspects recorded durations
  (`REQ-HRN...
- **Parent `stream-json` visibility of child tool steps on `agy` 1.5.30:**
  Suggest verifying during the first `REQ-HRN-156(b)` run; until confirmed,
  profile pr...

## RFC-0021: Developer experience, development builds and releases

Status: Accepted (2026-12-15, D65ce-063, D7141-071) | Version: v1.4 | Size:
45368 chars | Open questions: none

Requirements: REQ-DEV-001 to 007, 020 to 024; REQ-DOC-001 to 012

Links out: 0000, 0001, 0004, 0008, 0010, 0012, 0015, 0016, 0022 | Linked by:
0000, 0001, 0004, 0005, 0008, 0010, 0016, 0022

This RFC specifies `npm run dev` for watch builds through the release `app://`
loading path and explains how those builds differ from releases. It defines
stable releases in v0.1, candidates as GitHub prereleases, a separate beta in
v0.2 and nightlies as workflow artifacts only. It also sets the standard for
storing, indexing and citing sources in research notes, tool evaluations and
RFCs.

## RFC-0022: Shared API policy and budgets

Status: Proposed | Version: v1.0 | Size: 39552 chars | Open questions: 3

Requirements: REQ-API-001 to 003, 010 to 013, 020 to 024, 030 to 032, 040 to 043

Links out: 0000, 0004, 0005, 0008, 0014, 0016, 0021 | Linked by: 0008, 0021

This RFC specifies the shared policy for metered external AI provider APIs used
in viewsesh engineering workflows, keeping all paid API integration outside the
offline product. It establishes adjustable monthly planning estimates paired
with provider-enforced spending controls, stateless per-operation checks for
pricing, input size and worst-case cost, safe stop-and-continue recovery when
pricing is missing or funds run out, adoption of Anthropic's `/claude-api` skill
by reference, the contract for the harness-independent `viewsesh-api` skill and
reconciliation with the inactive Haiku 5.5 advisory PR review.

- Which repository path should hold the shared dated price table and policy
  helper (`tools/ci/src/api-policy.ts` versus a dedicated `tools/api-policy/`
  workspa...
- What authentication method should future OpenAI CI workloads use once an
  OpenAI CI job is proposed?
- When should `pr.yml` add `ready_for_review` for draft PRs (`#315`)?

## RFC-0023: Codex harness

Status: Proposed | Version: v1.9 | Size: 42807 chars | Open questions: none

Requirements: REQ-HCD-001 to 026

Links out: 0000, 0005, 0007, 0014, 0015, 0016, 0017 | Linked by: 0005, 0007,
0014, 0016, 0017, 0026, 0028, 0029, 0032, 0033

Codex joins the development harnesses under the key `codex`. A local fixture
sends fixed responses to the installed CLI. This lets contributors check
instruction delivery, child results and isolation without signing in or paying
for inference. Desktop and hosted behaviour need separate proof.

## RFC-0024: Hook — required-context

Status: Proposed | Version: v1.0 | Size: 25169 chars | Open questions: 2

Requirements: REQ-HOK-001 to 015

Links out: 0017, 0025 | Linked by: 0025

Specifies the `required-context` hook across all four harnesses: three reading
scopes, lifecycle triggers, model-directed fresh retrieval, pre-emission
validation and v0.0 migration.

- **Codex `PostCompact` event:** Owner: Phase 9 (`RFC-0023`).
- **Cursor `subagentStart` injection:** Owner: Phase 9 (`RFC-0019`).

## RFC-0025: Hook — area-context

Status: Proposed | Version: v1.0 | Size: 22425 chars | Open questions: 2

Requirements: REQ-HOK-050 to 063

Links out: 0017, 0024 | Linked by: 0024

Specifies the `area-context` hook across all four harnesses: co-located JSON and
Markdown definitions for fourteen areas plus Markdown, static shell matching,
late-guidance reporting and v0.0 migration.

- **Session promotion UX:** Owner: `#354` owner.
- **Directory guides (`**/AGENTS.md`):** Owner: Phase 10 (`#356`).

## RFC-0026: Hook — dependency-check

Status: Proposed | Version: v1.0 | Size: 19646 chars | Open questions: 2

Requirements: REQ-HOK-100 to 110

Links out: 0000, 0017, 0023 | Linked by: none

Specifies the `dependency-check` startup hook (`REQ-HOK-100`–`110`, v0.1) for
pinned Node, npm, Python oracle and `node_modules/` freshness checks while
keeping bootstrap scripts independent.

- **Python oracle strictness:** Owner: harness engineering.
- **Compliance log retention:** Owner: harness engineering.

## RFC-0027: Hook — credential-guard

Status: Proposed | Version: v1.0 | Size: 20920 chars | Open questions: 2

Requirements: REQ-HOK-150 to 160

Links out: 0000, 0017 | Linked by: none

Specifies the `credential-guard` pre-tool hook (`REQ-HOK-150`–`160`, v0.1)
blocking credential access across file, shell, patch and MCP tools with
fail-closed handling and bypass isolation.

- **Cursor 2.x `.grok/config.toml` rules:** Owner: Phase 9 (`RFC-0019`, `#308`).
- **Unapproved Codex hook fallback:** Owner: Codex owner (`#216`).

## RFC-0028: Hook — corpus-guard

Status: Proposed | Version: v1.0 | Size: 20220 chars | Open questions: 1

Requirements: REQ-HOK-200 to 211

Links out: 0000, 0017, 0023 | Linked by: none

This RFC specifies the `corpus-guard` hook (`REQ-HOK-200`–`211`), preventing
real transcripts, private identities and hidden bidirectional or zero-width
characters from entering the repository across agent pre-write hooks, Git hooks
and pull-request CI.

- **`RFI 2432-10` (`#355`) — External writes outside the repository:** Owner:
  Commander (ruling pending).

## RFC-0029: Hook — test-first

Status: Proposed | Version: v1.0 | Size: 20732 chars | Open questions: 2

Requirements: REQ-HOK-250 to 261

Links out: 0000, 0017, 0023 | Linked by: none

This RFC specifies the `test-first` hook (`REQ-HOK-250`–`261`), enforcing
requirement-named tests before source edits across four supported harnesses with
merge-base mode resolution, git common-directory scoping, reasoned bypasses and
worktree-local audit logs.

- **`RFI 2432-11` (`#284`/`#285`) — Diagnostics for verified foreign
  repositories:** Owner: Commander (ruling pending).
- **`#375` — Checked-write logging when a matching workspace test exists:**
  Owner: Commander (ruling pending).

## RFC-0030: Hook — format-on-edit

Status: Proposed | Version: v1.0 | Size: 16387 chars | Open questions: 2

Requirements: REQ-HOK-300 to 309

Links out: 0017, 0031, 0032 | Linked by: 0031, 0032

Specifies `format-on-edit`, a post-edit hook formatting eligible repository
files with Biome across all four harnesses while preserving neighboring files
and native tool results.

- **Multi-file edit payloads:** Owner: Phase 9/hook owner.
- **Compliance log sink:** Owner: harness engineering.

## RFC-0031: Hook — lint-on-edit

Status: Proposed | Version: v1.0 | Size: 16844 chars | Open questions: 2

Requirements: REQ-HOK-350 to 359

Links out: 0017, 0030, 0032 | Linked by: 0030, 0032

Specifies `lint-on-edit`, a read-only post-edit hook reporting Biome and
Markdown diagnostics through each harness's native context channel without
mutating files or altering tool results.

- **Antigravity `overwriteResult` protojson:** Owner: Phase 9 (`RFC-0020`).
- **Lint compliance log sink:** Owner: harness engineering.

## RFC-0032: Hook — decision-consistency

Status: Proposed | Version: v1.0 | Size: 14316 chars | Open questions: 1

Requirements: REQ-HOK-400 to 406

Links out: 0000, 0017, 0023, 0030, 0031 | Linked by: 0030, 0031

Specify the single-purpose `decision-consistency` hook that emits a plain,
positive reciprocal reminder whenever an agent writes `docs/decisions.md` or
`docs/design-principles.md`, separated from formatting and linting under P20 and
P23.

- **Codex post-write advisory channel:** Owner: Phase 9 Codex author
  (`RFC-0023`).

## RFC-0033: Hook — session-attestation

Status: Proposed | Version: v1.0 | Size: 17194 chars | Open questions: 1

Requirements: REQ-HOK-450 to 459

Links out: 0007, 0023 | Linked by: none

Specify the single-purpose `session-attestation` hook that captures
harness-reported session identity and metadata into the common Git directory for
RFC-0007 commit attestation, with write-free probe mode, strict UUID filtering
and safe diagnostics.

- **Cursor `sessionStart` session ID format:** Owner: Phase 9 Cursor author
  (`RFC-0019`, note `65ce-22` P2).

## RFC-0034: Hook — engineering-status

Status: Proposed | Version: v1.0 | Size: 17807 chars | Open questions: 2

Requirements: REQ-HOK-500 to 509

Links out: 0000, 0014, 0015, 0017 | Linked by: none

Specifies `engineering-status`, an offline session-start hook reporting open
issues per milestone from `#202`'s local snapshot without blocking startup or
mixing required reading and evaluation status.

- **Snapshot path and command (`#202`):** Owner: `#202` owner.
- **Overdue pins source (`REQ-HOK-503`):** Owner: harness maintainers.

## RFC-0035: Hook — pr-preflight

Status: Proposed | Version: v1.0 | Size: 18948 chars | Open questions: 2

Requirements: REQ-HOK-550 to 560

Links out: 0000, 0016, 0017 | Linked by: none

Specifies `pr-preflight`, a pre-tool hook gating `gh pr create` and `gh pr edit`
with offline title/body checks and MCP PR-mutation denials while failing open
with a warning to CI on internal errors.

- **GitHub MCP tool names (`#309`):** Owner: `#309` owner.
- **Codex Desktop shell reach:** Owner: Phase 9 (`RFC-0023`).

## RFC-0036: Reading RFCs without the change log

Status: Proposed | Version: v1.1 | Size: 12024 chars | Open questions: none

Requirements: REQ-RDR-001 to 013

Links out: none | Linked by: 0000

Read RFCs and companion supplements losslessly via compact headers, addressable
slices, JSON output, and a zero-REQ supplement table guard.

## RFC-0037: Read-only stdio MCP server

Status: Proposed | Version: v1.0 | Size: 35162 chars | Open questions: 4

Requirements: REQ-MCP-001 to 020

Links out: none | Linked by: none

This RFC specifies `viewsesh mcp`, a read-only Model Context Protocol (MCP)
server over standard input and standard output (`stdio`) that lets coding agents
list, inspect and search transcripts in a local viewsesh library without opening
a local HTTP, TCP or WebSocket port (D7141-118, D7141-024). It defines the CLI
entry point, JSON-RPC 2.0 stdio framing, strict read-only access to
`viewsesh.db` and `index/search.db`, five read-only tools (`list_sessions`,
`get_session`, `get_record`, `search_records` and `library_status`),
hostile-data envelopes with provenance and escaping, bounded responses and 2 s
search limits, aggregate-only logging (D8326-002) and v0.2 redaction and
deletion awareness (#363, #367).

- Should `viewsesh mcp` implement its JSON-RPC 2.0 stdio transport with zero
  third-party runtime dependencies or adopt the official
  `@modelcontextprotocol/sdk`...
- Should `viewsesh mcp` expose MCP `resources` (for example
  `viewsesh://session/<id>`) alongside the five tools in v0.2?
- Should a future v0.2 redaction amendment (`#363`) add an explicit CLI opt-in
  flag for unredacted MCP reads, or keep `viewsesh mcp` permanently redacted?
- How should multiple concurrent `viewsesh mcp` processes behave against a
  library in SQLite WAL mode while the desktop app writes?
