# Research notes: version history

This archive preserves earlier version entries and index rows from the
[research notes index](README.md) under D2f16-048. The index keeps its
latest three version entries inline and moves its oldest rows here when its
generated summary nears its cap. Entries and rows appear newest first,
verbatim as written.

## Earlier index rows

The index moved these rows here in its v1.44. Its [Index](README.md#index)
section explains the columns and the verification counts.

| Note | Mission | Date | What it is | Verification | Corrections in the text | Cited by |
| ---- | ------- | ---- | ---------- | ------------ | ----------------------- | -------- |
| [7141-12](7141-12-critic-gaps.md) | 7141-12-critic | 2026-12-08 | Critic: merges the verified sweeps 7141-7 to 7141-10 into ranked changes for agentic development v1.2, product gaps and RFIs | none; built from verified findings only, and lists the claims still unverified | `Since` for D7141-029 to 033 and 052, RFC-0005 and RFC-0007 | D7141-029 to 033 (answers to its RFIs), [agentic development][agentic] v1.2, [RFC-0003][rfc3] |
| [7141-10](7141-10-sweep-forensic-findings.md) | 7141-10-sweep-forensic | 2026-12-08 | Forensic and legal fitness: rules of evidence, forensic standards and e-discovery practice; not legal advice | 7141-11-verify-10: 31 / 0 / 0; 4 downgraded | none | D7141-038, [methodology][method], [RFC-0002][rfc2], [RFC-0006][rfc6]; agentic development v1.2, through 7141-12 |
| [7141-9](7141-9-sweep-practice-findings.md) | 7141-9-sweep-practice | 2026-12-08 | Practitioner and open-source practice for agentic development | 7141-11-verify-9: 30 / 1 / 3; 8 downgraded | Errata for V23 and V31; `Since` for D7141-029, 030, 031, 033 and 052, RFC-0000, RFC-0005, RFC-0007 and leak check 7141-27 | [RFC-0004][rfc4], [RFC-0007][rfc7]; agentic development v1.2, through 7141-12 |
| [7141-8](7141-8-sweep-academic-findings.md) | 7141-8-sweep-academic | 2026-12-08 | 2025-2026 research on agentic software engineering | 7141-11-verify-8: 31 / 2 / 0; 6 downgraded | Errata for V7, V33 and two older sources left unflagged; `Since` for D7141-029 and 033 and the `AGENTS.md` tool rule | [RFC-0004][rfc4]; agentic development v1.2, through 7141-12 |
| [7141-7](7141-7-sweep-vendor-findings.md) | 7141-7-sweep-vendor | 2026-12-08 | Agentic development guidance published by AI coding tool vendors | 7141-11-verify-7: 23 / 0 / 1; 7 downgraded | `Since` for D7141-052, leak check 7141-27, and 7141-71's Codex review heading (V-03) and loaded harness-engineering page (C-24) | [Agentic development][agentic] v1.2, through 7141-12 |
| [7141-5](7141-5-oss-devops-plan.md) | 7141-5-oss-devops | 2026-12-08 | Plan for repository scaffolding, CI/CD, release, supply chain and the transcript leak guard | 7141-6-verify-5: 25 / 1 / 1 | Errata for V27 and sections 9.1 and 10 (Electron has no install script since 42); `Since` for D7141-031 and 035, RFC-0000, RFC-0007, the RFC template, leak check 7141-27, RFC-0008's 30-day `min-release-age` and `npm@12.2.2`, Dependabot's cooldown and groups (REQ-BLD-272, which replaced REQ-BLD-129; D7141-094), and CI's zizmor-action v0.8.1 | D7141-035, [RFC-0004][rfc4], [RFC-0005][rfc5], [RFC-0008][rfc8], [RFC-0010][rfc10]. Seventeen [tool-evaluation records][tools] cite the note, namely [actionlint][actionlint], [attest Action][attest-action], [Biome][biome], [CodeQL Action][codeql-action], [electron-builder][electron-builder], [Electron Forge][electron-forge], [GitHub Actions][github-actions], [Gitleaks][gitleaks], [lefthook][lefthook], [npm sbom][npm-sbom], [Playwright][playwright], [React][react], [secretlint][secretlint], [TypeScript][typescript], [Vite][vite], [Vitest][vitest] and [zizmor][zizmor]. |
| [7141-4](7141-4-stack-app-stack.md) | 7141-4-stack | 2026-12-08 | Application stack for RFC-0001 (desktop shell, UI framework, storage, test and build tools), with tool evaluations | 7141-6-verify-4: 21 / 1 / 1 | Errata for claims 6 (v1.1 its scope; v1.2 its cause, Electron's install script) and 18; `Since` for D7141-028 and leak check 7141-27 | [RFC-0001][rfc1], [RFC-0002][rfc2], [RFC-0008][rfc8]. Eleven [tool-evaluation records][tools] cite the note, namely [Electron ASAR][electron-asar], [electron-builder][electron-builder], [Electron Forge][electron-forge], [Electron][electron], [Node][node], [Playwright][playwright], [React][react], [TanStack Virtual][tanstack], [TypeScript][typescript], [Vite][vite] and [Vitest][vitest]. |
| [7141-3](7141-3-other-harness-formats.md) | 7141-3-other-harness | 2026-12-08 | Transcript formats of other harnesses (Antigravity in depth, Codex CLI, Gemini CLI and more) and the adapter ranking | 7141-6-verify-3: 26 / 1 / 6 | Erratum for row 4; `Since` for 7141-17's Antigravity CLI findings, D7141-025 and 026, and the Codex shapes at `openai/codex` 4355728b (7141-41's fixtures, compared by 4305-5-errata-b) | [RFC-0003][rfc3] |
| [7141-2](7141-2-cursor-db-cursor-agent-store.md) | 7141-2-cursor-db | 2026-12-08 | Cursor agent CLI 1.x chat store (`store.db`): SQLite schema, blob encoding, record graph, per-message metadata, fixture builder | 7141-6-verify-2: 19 / 4 / 2 | Errata for claims 20 to 23 | [RFC-0002][rfc2], [RFC-0003][rfc3] |
| [7141-1 field catalog](7141-1-cc-format-field-catalog.json) | 7141-1-cc-format | 2026-12-08 | Machine-readable companion of 7141-1: every fixed-schema field path with presence, value types and formats | in 7141-1's section (V19 and its privacy check) | none | [RFC-0003][rfc3] |
| [7141-1](7141-1-cc-format-claude-code-format.md) | 7141-1-cc-format | 2026-12-08 | Claude Code JSONL transcripts in the seed corpus: record types, field paths, provenance fields, duplication, parser edge cases | 7141-6-verify-1: 17 / 4 / 7 | Errata for V4 (blob hash rule), V7, V8 and V21; `Since` for D7141-010, 013, 014 and 027 and for 7141-41-fixtures' workflow journal keys | [RFC-0002][rfc2], [RFC-0003][rfc3], [guard exceptions](../../.guard-allow) |

## Version history

v1.41 (2026-12-29, Mff61-004) removes retired `#357` CSV references and cleans
superseded, undefined and session-relative citations (`#424`, `P25`), moving
v1.38 to [version history](README-history.md) (D8326-007). See
[version history](#version-history).

v1.40 (2026-12-28, M27c5-003-housekeeping-research-exports) recovers and
indexes [65ce-13-3](65ce-13-3-agent-cli-2-probes.md) (Cursor agent CLI 2.x
live probes from commit `34f37b3e`) and moves v1.37 to
[version history](README-history.md) (D8326-007).

v1.39 (2026-12-27, M2ffd-004-2ffd-decisions-research-plan) indexes
[2ffd-1](2ffd-1-rfc-frontmatter-adr-sdlc.md) (61-source study of RFC YAML
frontmatter, compact passive indexes, ADR guardrails and five-entity SDLC
integration for `#424` and `#425`) and moves v1.36 to
[version history](README-history.md) (D8326-007).

v1.38 (2026-12-22, M8326-037-rfc-reviewer-adversarial-redesign) indexes
[8326-21](8326-21-rfc-reviewer.md) (v2.0 contemporary RFC review practice and
adversarial subagent-orchestrating `rfc-reviewer` redesign).

v1.37 (2026-12-21, Mf65f-004-histories-and-plans) moves v1.34 and earlier
into [version history](README-history.md) under D8326-007 and updates
`[plan65]` to `../plans/completed/226-65ce-work-plan.md`.

v1.36 (2026-12-19, mission 560b-3-specification-governance) updates
citations for pull requests, maintenance, the queue, proof and attestation.
Mission 6105-9-research-index-review also links tool evaluations, harness
records and progress reports. See [version history](#version-history).

v1.35 (2026-12-16, mission 2882-101) indexes the CLI and Desktop
recovery trials. See [history](#version-history).

v1.34 (2026-12-15, mission 2882-100-reading-recovery) indexes the
recovery comparison. See [history](#version-history).

v1.33 (2026-12-15, mission 2882-93) indexes the Desktop guide and skill
trials. See [history](#version-history).

v1.32 (2026-12-15, mission 2882-53) records acceptance of the sources
standard. See [history](#version-history).

v1.31 (2026-12-15), session 2882, indexes the Codex root cause analysis
and project trust experiments. See [history](#version-history).

v1.30 (2026-12-15), session 2882, adds the Codex capability study and
links its tool evaluation and recovery plan. The previous entry moved
to [version history](#version-history).

Earlier entries, newest first, as written.

v1.29 (2026-12-13): row for 65ce-14 (mission
65ce-14-dx-dev-environment-and-releases, written by its delegate
65ce-14-4-write-note from delegates 65ce-14-1 to 65ce-14-3), cited by the
proposed RFC-0021; a "Sources" bullet under "How to read a note" points to
RFC-0021's proposed sources standard. 65ce-14-4-write-note checked every
row's Cited by cell against mission 65ce-14's cited-by script and a search
by note ID on `origin/main` at `41de637`, and added RFC-0008 and eleven
tool-evaluation records to 7141-4; RFC-0005, RFC-0008, RFC-0010 and
seventeen records to 7141-5; RFC-0014 to 7141-13 and 7141-14; RFC-0008,
RFC-0013 and the Electron and Node records to 7141-32; RFC-0005's area
rules, RFC-0011 and the search area rule to 7141-61; RFC-0008 to the 7141-65
drop path; RFC-0002 to 7141-67 S8; agentic resources to 7141-71; RFC-0005 to
7141-80; the credential deny rules to 40ff-1; RFC-0007, RFC-0008 and
RFC-0014 to 717a-5 (no longer "none yet"); the decision log to 65ce-6; and
named the answered RFIs in the 65ce-6, 65ce-7 and 65ce-9 rows. Earlier
version entries moved, as written, to "Version history" at the end, where
mission 65ce-14 also wrote v1.26, the entry mission 65ce-16 asked for, and
renumbered 65ce-15's entry v1.27 and 65ce-22's v1.28 to follow merge order
(#154, #156, #158); it credited c678-4-docrev-note, 65ce-14-6-docrev-note
and 65ce-22-1-docrev-note among those who touched the notes, and added the
design principles to the 65ce-9 row's Cited by cell. Doc review
65ce-14-7-docrev-index added the RFCs, template and record note 65ce-14
plans to its Cited by cell, named the 65ce-16 note's doc reviewer once in
that row's Verification cell, and named the index's checks in "Sources".

v1.28 (2026-12-13): row for 65ce-22 (mission 65ce-22-attestation-leak-rca);
doc review 65ce-22-2-docrev-index added the note's RFIs to the row's summary,
named the author in its Verification cell, as in the other rows, added
RFC-0007 and RFI 65ce-22-2 to its Cited by cell and set each reserved ID range
beside its RFC.
v1.27 (2026-12-13): row for 65ce-15 (mission
65ce-15-progress-tracking-research, delegates c678-1 to c678-3); doc review
c678-5-docrev-index wrote the row's delegates as a range, as in the other rows,
named its split as one between whoever finds a to-do and the `maintainer`,
credited c678-4-docrev-note and the re-read repository facts in its
Verification cell, added RFC-0005 and RFC-0008 to its Cited by cell, as the
note's T4, T5 and T8 plan, and cited only RFIs 65ce-15-1 to 65ce-15-5 there,
as RFI 65ce-15-6 plans no RFC text.
v1.26 (2026-12-13): row for 65ce-16 (mission
65ce-16-rca-shipped-broken-harness); doc review 65ce-16-2-docrev-index named
the timeline's sessions and seven PRs, the reviewers in its summary, the
section 9 re-runs and 65ce-16-1-docrev-note's fact check in its Verification
cell and every RFC section 6 plans for in its Cited by cell.
v1.25 (2026-12-13): row for 65ce-9 (mission 65ce-9-maintenance-and-worktrees,
delegates 65ce-9-a to 65ce-9-e); doc review 65ce-9-g-docrev-index added
65ce-9-f-docrev-note among those who touched the notes, counted the row's
fifteen regular maintenance items apart from its proposals M1 to M12, added
the doc review to its Verification cell and refilled the paragraph on who
touched the notes.
v1.24 (2026-12-13): row for 65ce-7 (mission 65ce-7-investigate-pr-process,
delegates 65ce-7-1 to 65ce-7-3); doc review 65ce-7-5-docrev-index added
65ce-7-4-docrev-note among those who touched the notes, tightened the row's
summary, added 65ce-7-2's check runs and the doc review to its Verification
cell, and added RFC-0007 and RFIs 65ce-7-4 to 65ce-7-6 to its Cited by cell,
as the note's design plans.
v1.23 (2026-12-13): row for 65ce-6 (mission 65ce-6-research-hidden-chars);
doc review 10a3-2-docrev-index added 10a3-1-docrev-note among those who
touched the notes, matched the row's Verification and Cited by cells to the
other rows' and noted that mission 65ce-4 records D65ce-012.
v1.22 (2026-12-12): row for 717a-5 (mission 717a-5-age-gated-dep-research,
verified by 2435-4-fact-verifier, doc-reviewed by 2435-5-doc-reviewer-note and
2435-8-doc-reviewer-note); doc review 2435-9-doc-reviewer-readme added
delegates 2435-1 to 2435-3 and matched the 717a-5 row's ID and punctuation
style to the rest of the table.
v1.21 (2026-12-12): the 7141-78 row is cited by RFC-0011 v1.7 and RFC-0012
v1.18 (missions 7141-78-results-arch and 717a-3-results-rfc); doc review
72a9-6-docrev-rindex added 7141-78's v1.3 `Since` markers and
7141-78-results-arch among those who added markers, updated the 40ff-1 row's
Cited by for RFC-0004 v1.21, RFC-0005 v1.9, RFC-0007 v1.4 and RFC-0014 v1.3,
and refilled this paragraph. v1.20 (2026-12-10): row for 40ff-1 (mission
40ff-1-agy-mech); doc review e995-2-docrev-readme added e995-1-docrev-mech
among those who touched the notes and refilled this paragraph. v1.19
(2026-12-10): the 7141-67 S2, S3, S4, S5 and S8 rows and the 7141-79 row are
cited by RFC-0012 v1.17 (missions 8070-14-rfc12-pr and 8070-17-pr42-mac,
PR #42); doc review 8070-14-7-doc-readme added the pull request to the 7141-67
rows, as in the 7141-65 rows, and 8070-17-pr42-mac gave the 7141-79 row its
Cited by; missions 8070-16-pr42-fix and 8070-17-pr42-mac numbered this entry
after main's. v1.18: row for 7141-79 (mission 7141-79-mac-perf), and
ddbc-5-review among those who touched the notes. v1.17: the 7141-65 export
memory row names the note's v1.3, job 148598447763's result, its evidence check
and its markers (mission 7141-75-spike-amendments, delegate 8070-15-export-v13),
and 8070-15-1-evidence and 8070-15-3-docrev-note join those who touched the
notes; doc review 8070-15-2-docrev-index added 7141-75-spike-amendments among
those who added markers and refilled this paragraph. v1.16 (2026-12-09): row
for 7141-78 (mission 7141-78-results-arch, written by its delegate
f899-1-research, verified by f899-2-verify); doc review f899-4-docrev-index
numbered this entry after main's v1.15, added f899-2-verify and
f899-3-docrev-note among those who touched the notes, made the row's Cited by
cell say that no RFC cites the note yet, and refilled this paragraph. v1.15
(2026-12-09): row for 7141-80's Cursor context probe (mission
7141-80-cursor-context). v1.14 (2026-12-10): rows for the seven 7141-67 search
spike notes; doc review 43b2-8-docrev added their evidence and doc reviewers
among those who touched the notes, gave the S3 and S8 rows the versions their
fixes landed in and named the S4 row for its topic, retrieval quality. v1.13
(2026-12-09): the 7141-74 row covers spikes S7 and S8 of the note's v1.3
(mission 7141-74); doc review fef5-15 refilled this paragraph. v1.12: the six
7141-65 rows name where their text landed (mission 7141-75-spike-amendments,
PR #33). v1.11: row for 7141-74's runner spikes; the 7141-69 row cites RFC-0013
(mission 7141-74); doc review fef5-6 refilled this paragraph, gave the new row a
link text like the other rows', added S3's temporary directories to its summary
and stated the Intent's scope positively (D7141-125). v1.10: rows for the six
7141-65 spike notes; doc review 4647-19 added their reviewers 4647-7 to 4647-12
among those who touched the notes and made the writer lock, drop path and export
memory rows match their notes. v1.9: mission 7141-73's `Since` markers in
7141-7, 7141-13 and 7141-14, from 7141-71; the 7141-71 row cites RFC-0005,
RFC-0008 and RFC-0014, and the 7141-61 row cites RFC-0012; doc review e44a-5e
added agentic development v1.15 to the 7141-71 row and 7141-73 among those who
touched the notes. v1.8: mission 7141-72's `Since` markers in 7141-5 for
`npm@12.2.2` and CI's zizmor-action v0.8.1, and 7141-72 among those who touched
the notes; doc review 7084-4 grouped the 7141-5 row's RFC-0008 markers. v1.7:
rows for 7141-69 and 7141-71. v1.6: mission 7141-64's `Since` markers in 7141-5
and 7141-14. v1.5: row for 7141-61. v1.4: doc review 806b-4: who added the later
markers; the 7141-3 row credits 4305-5-errata-b. v1.3: mission 7141-46's markers
in six notes; an Erratum may point to a later record. v1.2: leak check 7141-27's
markers and the privacy-fix exception. v1.1: row for 7141-32. v1.0 (2026-12-09),
mission 7141-28-research-index, from the notes on `main` at commit 281dd88.

[rfc2]: ../../rfcs/0002-data-model-provenance-dedup.md
[rfc3]: ../../rfcs/0003-ingest-adapters.md
[rfc1]: ../../rfcs/0001-architecture.md
[rfc8]: ../../rfcs/0008-repository-build-release.md
[tools]: ../engineering/tool-evaluations/README.md
[electron-asar]: ../engineering/tool-evaluations/electron-asar.md
[electron-builder]: ../engineering/tool-evaluations/electron-builder.md
[electron-forge]: ../engineering/tool-evaluations/electron-forge.md
[electron]: ../engineering/tool-evaluations/electron.md
[node]: ../engineering/tool-evaluations/node.md
[playwright]: ../engineering/tool-evaluations/playwright.md
[react]: ../engineering/tool-evaluations/react.md
[tanstack]: ../engineering/tool-evaluations/tanstack-react-virtual.md
[typescript]: ../engineering/tool-evaluations/typescript.md
[vite]: ../engineering/tool-evaluations/vite.md
[vitest]: ../engineering/tool-evaluations/vitest.md
[rfc4]: ../../rfcs/0004-threat-model.md
[rfc5]: ../../rfcs/0005-agent-harness.md
[rfc10]: ../../rfcs/0010-updates.md
[actionlint]: ../engineering/tool-evaluations/actionlint.md
[attest-action]: ../engineering/tool-evaluations/attest-action.md
[biome]: ../engineering/tool-evaluations/biome.md
[codeql-action]: ../engineering/tool-evaluations/codeql-action.md
[github-actions]: ../engineering/tool-evaluations/github-actions.md
[gitleaks]: ../engineering/tool-evaluations/gitleaks.md
[lefthook]: ../engineering/tool-evaluations/lefthook.md
[npm-sbom]: ../engineering/tool-evaluations/npm-sbom.md
[secretlint]: ../engineering/tool-evaluations/secretlint.md
[zizmor]: ../engineering/tool-evaluations/zizmor.md
[agentic]: ../engineering/agentic-development.md
[rfc7]: ../../rfcs/0007-agent-attestation.md
[method]: ../methodology.md
[rfc6]: ../../rfcs/0006-exports-and-bates-numbering.md
