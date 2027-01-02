# RFC-0040 Review: Unified governance lifecycle (v1.15)

- Review of: [RFC-0040](../../../../rfcs/0040-governance-lifecycle.md)
- Normative status: Non-normative review record (requirements live exclusively
  in RFC-0040)

## REV-0040-01: Round summary and verdict

```text
VERDICT: fail
TARGET: rfcs/0040-governance-lifecycle.md (v1.15, #525) at commit 29b0302b, delta 5936d04e..29b0302b
ROUND: 2
PASSES: 0, 1, 2, 3, 4
SUBAGENTS: 5 dispatched, 5 completed
OBJECTIONS: 1
CORRECTIONS: 3
RISKS: 7 (2 resolved, 5 unresolved)
RECOMMENDATIONS: 7 (4 resolved, 3 unresolved)
UNRESOLVED-FEEDBACK: 8
DISPOSITION-LEDGER: incomplete
BLOCKING: R1-OBJ-01 a held row holding a relative link still breaks check:refs after the move; R1-COR-01 --held usage controls and text-versus-json byte identity and the reader's held entry shape undefined; R1-COR-02 zero-row outcome and --held --json file path format undefined; R2-COR-01 Security says governance:sync rejects REQ-HRN-108 characters but REQ-GOV-096 does not
EVIDENCE: pinned commit 29b0302b0a43e8d10551b7bba3baab638e720ba842b967541a98ceeb6d809c03, delta 5936d04e..29b0302b (no rewrite, 5936d04e is an ancestor); rfcs/0040-governance-lifecycle.md (REQ-GOV-095, 096, 064, 072, 087, Design reader contract and doc-refs exemptions, Rollout, Security and privacy, Alternatives, Unresolved questions); docs/engineering/rfcs/0040-governance-lifecycle-test-plan.md TC-0040-02; rfcs/0000-rfc-process.md (REQ-GOV-035, Held findings, Tool boundaries, Hostile-input bounds, cutover and rollback, Held queue integrity); docs/engineering/reviews/HELD-TEMPLATE.md; docs/engineering/reviews/RRR-TEMPLATE.md; docs/design-principles.md P12, P16; agents/prompts/rfc-writer.md; agents/rules/rfcs.md; rfcs/AGENTS.md; REVIEW.md; docs/plans/525-held-findings.md; Round 1 Disposition Ledger; D2f16-035, D2ffd-004, D40ff-008, D1062-001 present in git show 29b0302b:docs/decisions.md; governance:sync --check, trace --check and agents:sync --check exit 0; npm run check:review on this report
REPORT: docs/engineering/reviews/rfcs/0000-rfc-process-review-v1.14-2027-01-02-00-30.md, docs/engineering/reviews/rfcs/0040-governance-lifecycle-review-v1.15-2027-01-02-00-30.md
```

## REV-0040-02: Subagent dispatch and consolidation

- **Scope.** Round 2 of the synchronized two-RFC round over the pull
  request for `#525`. This report covers RFC-0040 only: the Round 1
  Disposition Ledger, the delta `5936d04e..29b0302b` and its ripple effects
  on the principles, guides and templates the delta touches. Out of scope:
  `#531`, `#558`, `#526`, and test code and implementation.
- **Pinned commit:**
  `29b0302b0a43e8d10551b7bba3baab638e720ba842b967541a98ceeb6d809c03`. The
  worktree was clean before dispatch and after every worker returned. The
  delta holds six commits on top of `5936d04e`, so no rewrite is flagged.
- **Base rules (`REQ-HRN-181`).** The delta edits the `rfc-reviewer`
  prompt and skill, so this run followed their `origin/main` copies (prompt
  v2.8, skill and profile as committed there).
- **Dispatch:** `5 dispatched, 5 completed`, no retry. Each pass ran as a
  general-purpose worker on Opus under read-only instructions, with only
  its Round 1 findings, rubric, the ledger and the delta.
- **Raw totals:** Pass 0 two met, three partly met, three new `COR`;
  Pass 1 three met, three partly met, one not met (`OBS`), two new `COR`
  and one `REC` on principles and guides; Pass 2 two met, six partly met,
  one ledger defect, two new `COR`, one new `REC`; Pass 3 three partly met,
  one new `COR`, one new `REC`; Pass 4 three partly met, no new finding.
- **Merged duplicates:**
  - The `## Security and privacy` claim that `governance:sync` rejects
    `REQ-HRN-108` characters came from Pass 0, Pass 2 and Pass 3
    (`R2-COR-01`).
  - Pass 0's `--section --json` byte-identity contradiction and missing
    held entry shape in the reader's listing fall inside the Round 1
    resolution condition of `R1-COR-01` (byte identity in text and `--json`
    forms), so they stay under that origin ID.
  - Pass 2's unpinned `file` format in `--held --json` falls inside
    `R1-COR-02` (JSON types of `file`), so it stays under that origin ID.
  - Pass 0's proof-tag `COR` and Pass 4's tag audit are the open half of
    `R1-REC-03` and stay there at their Round 1 class.
  - The `REQ-GOV-072` property generator (Pass 2 on `R1-REC-02`, Pass 4 on
    `R1-REC-03`) is kept under `R1-REC-03` only.
- **Closed on judgment.** `R1-RISK-01`: the header view degrades to
  `Held: unreadable` with sanitized stderr; exit `0` rather than non-zero
  is a choice between compliant designs, not an open risk. `R1-COR-03`:
  the remaining points (size measured before reading, no write on exit
  `3`) are carried by the `REQ-GOV-064` bounds the row cites and the
  `REQ-GOV-075` staging and rollback. `R1-REC-02`: the `--list` and
  `--query` carriage of `rows` follows from the full entry objects of the
  reader contract; its generator point moves to `R1-REC-03`. `R1-REC-06`:
  the rfc-writer prompt step 7 and `rfcs/AGENTS.md` now run `--held` before
  an amendment, which is the discovery path the finding asked for.
- **Dropped:** Pass 2's request for a `mode` key in the `--held` envelope
  is a preference between compliant designs that does not matter enough to
  raise in Round 2 (`D2f16-036`).
- **Routed to `doc-reviewer`:** `.github/PULL_REQUEST_TEMPLATE.md` lost the
  blank line between the closing comment of `## RFC review` and
  `## AI assistance`.
- **For the RFC-0000 report of this round:** Pass 1 found that the
  `REQ-GOV-035` failure clause and several short restatements of the duty
  carry no verdict-block scope (`R2-OBS-01`), and that the principles
  v1.74 entry omits the clause it removes (`R2-OBS-02`). They fix text
  outside RFC-0040 and count in no field of this block.
- **Deadlock check.** `openTotal` falls from 19 in Round 1 to 12 here, so
  the no-decrease halt does not apply. Every open Round 1 ID reaches
  `origin + 2` in Round 3, where any still open halts this RFC with
  `needs-author` (`REQ-GOV-023`).

## REV-0040-03: Consolidated findings

### Still open from Round 1

```text
[R1-OBJ-01] Pass 3 | docs/engineering/reviews/HELD-TEMPLATE.md:58 (Change rule); rfcs/0040-governance-lifecycle.md:169 (REQ-GOV-096), :561-564 (doc-refs archives) | Authority: REQ-GOV-089; RFC-0000 REQ-GOV-035 ("unchanged"); P6; P25; D40ff-008
Finding: Partly met. The applied-file header now links with four ../
(HELD-TEMPLATE.md:40; TC-0000-03 HP2). Rows still may carry a relative
Markdown link: the Change rule asks for permanent identifiers and the
edit in its own words, and a canonical path counts as a permanent
identifier. A link valid from docs/engineering/rfcs/ passes check:refs
while held, then breaks after the unchanged move into
docs/engineering/reviews/rfcs/, and the only repair edits a row that
TC-0000-03 HN12 requires to stay unchanged.
Evidence: HELD-TEMPLATE.md:33 and :58; RFC-0040:169 keeps REQ-GOV-089
link checks on held files and says nothing of applied files; the test
plan :59 covers only an already-broken link.
Resolution condition: The Change rule (or REQ-GOV-096) states that a
row holds no Markdown link, with an audit:reviews or check:refs negative
control for a held row holding one; or REQ-GOV-096 states how links in
applied files are checked, with a test case moving a row that holds a
valid link.
```

```text
[R1-COR-01] Pass 0 | rfcs/0040-governance-lifecycle.md:154 (REQ-GOV-095); :454-461 (Design); docs/engineering/rfcs/0040-governance-lifecycle-test-plan.md:51 | Authority: RFC-0000 REQ-GOV-020, REQ-GOV-029; REQ-GOV-064; P5; D40ff-008
Finding: Partly met. The views that read the file, the --held mode and
the exit-3 scope are now defined. Still open: (a) the test row claims
--full, --section and --req output is byte-identical with and without a
held file, yet REQ-GOV-095 adds held to the --json supplement listings
those views already emit (targets[].supplements), so the claim is false
for --json; (b) the held entry shape in the reader's listing, which
lists the file "without reading it", is not given (permanentIds [] or
absent; rows absent); (c) the zero-RFC and --held --list usage
controls and a control showing --section and --full unchanged over a
malformed held file are still missing.
Evidence: :154 "in its --json supplement listings without reading it";
test plan :51 byte-identity sentence with no text-only scope; existing
entries are { kind, file, permanentIds }.
Resolution condition: REQ-GOV-095 or Design :454-461 states the reader's
held entry (for example { kind: "held", file, permanentIds: [] } without
rows); test plan :51 limits byte identity to text output, adds a control
that the --section --json and --req --json supplement arrays gain exactly
that entry, and adds the zero-RFC, --held --list and malformed-file
controls.
```

```text
[R1-COR-02] Pass 0 | rfcs/0040-governance-lifecycle.md:154 (REQ-GOV-095 outputs); docs/engineering/rfcs/0040-governance-lifecycle-test-plan.md:51 | Authority: RFC-0000 REQ-GOV-020, REQ-GOV-029; REQ-GOV-064; REQ-GOV-072 (no local paths); P5; P11
Finding: Partly met. Line format, file order, unescaping, the Held line
text and position, and the rfc type are now fixed. Still open: a held
file holding the header and separator but no data row is neither "no
row table" (exit 3) nor clearly "Held: 0 rows", and no header-only
control exists; and the file value under --held --json is "the held
file's path" with no form, while --toc lists "by file name".
Evidence: :154; HELD-TEMPLATE.md:14-15 (1 to 12 rows) binds audit:reviews,
not the reader; test plan :51 pins no file string and has no
header-only control.
Resolution condition: REQ-GOV-095 states the zero-row outcome (for
example, exit 3 under --held and Held: unreadable in the header view)
and that file is the repo-relative POSIX path; test plan :51 adds a
header-only-table control and asserts the exact file string.
```

```text
[R1-RISK-02] Pass 2 | rfcs/0040-governance-lifecycle.md:154, :169; :454-461 | Authority: P22; REQ-GOV-070; RFC-0000 REQ-GOV-032
Finding: Partly met. One held-row parser in review-schema.ts is now
named by both rows and RFC-0000 Tool boundaries. Still open: --held
enforces neither the 12-row cap, the 200-character Change nor the code
set, so an unreviewed branch can print up to 1,048,576 bytes of row text
into an agent's context; the ledger assigns those rules to
audit:reviews, but no RFC text says so or records the gap.
Evidence: :154 failure clause lists bounds, no table and REQ-HRN-108
characters only; ledger entry for R1-RISK-02.
Resolution condition: A Design sentence states that the reader leaves
the cap, length and code rules to audit:reviews and records the
context-size residual risk with owner and revisit trigger (disposition
Residual risk recorded), or --held enforces those rules with negative
controls.
Proposed held row: rfcs/0040-governance-lifecycle.md#security-and-privacy | Record a residual risk: --held prints held rows without the 12-row, 200-character and code rules audit:reviews enforces; owner session commander.
```

```text
[R1-RISK-03] Pass 3 | docs/engineering/rfcs/0040-governance-lifecycle-test-plan.md:51 | Authority: P10; RFC-0007 REQ-HRN-108; REQ-GOV-029
Finding: Partly met. Security and privacy now names held rows as data,
and REQ-GOV-095 rejects REQ-HRN-108 characters, whose C0 and C1 ranges
cover every ANSI escape introducer. The test row still has only "a bidi
character in a cell": no U+202E named and no ESC-sequence control.
Evidence: test plan :51; TC-0000-03 HN8 also covers only bidi and
zero-width characters.
Resolution condition: Test plan :51 names U+202E and adds a Change cell
holding an ESC sequence (for example ESC [2J) that makes --held exit 3
and the header view end with Held: unreadable.
Proposed held row: docs/engineering/rfcs/0040-governance-lifecycle-test-plan.md#tc-0040-02 | In the REQ-GOV-095 row, name U+202E for the bidi control and add an ESC-sequence cell control with the same outcome.
```

```text
[R1-RISK-04] Pass 3 | rfcs/0040-governance-lifecycle.md:571-576 (Design exemption sentence); ## Security and privacy; ## Alternatives; rfcs/0000-rfc-process.md (Held queue integrity) | Authority: P19; P25; REQ-GOV-087; REQ-GOV-085; D2f16-035
Finding: Partly met, and the ledger's Fixed is contradicted on disk. The
Design sentence weighs a file-wide exemption against per-line waivers
and says the held-queue integrity residual risk of RFC-0000 "covers a
row that misuses it", but that residual risk names only unproven moved
changes, missing Held rows, double moves, applied-file immutability and
the template gate; it does not mention the superseded-ID exemption or
stale citations. No held-file residual risk with owner, compensating
controls and trigger exists in RFC-0040, and ## Alternatives is
unchanged (lineage syntax, the narrower option named in Round 1, is not
weighed).
Evidence: RFC-0040:571-576; RFC-0000 Held queue integrity bullet;
RFC-0040 ## Alternatives has no held entry.
Resolution condition: RFC-0040 ## Security and privacy records a
held-file exemption residual risk (owner, compensating controls:
12-row cap, nonexistent-ID and link checks kept, check:refs on rfcs/ at
application; revisit trigger), ## Alternatives records the lineage and
per-line waiver options, and the Design sentence points to that risk.
Proposed held row: rfcs/0040-governance-lifecycle.md#security-and-privacy | Add a residual risk for the held-file superseded-ID exemption with owner, the kept checks as controls and a revisit trigger; point the Design exemption sentence to it.
```

```text
[R1-RISK-05] Pass 2 | rfcs/0040-governance-lifecycle.md:169 (REQ-GOV-096), :574; docs/engineering/reviews/HELD-TEMPLATE.md:58 | Authority: REQ-GOV-088; REQ-GOV-094; RRR-TEMPLATE.md allowed dispositions
Finding: Ledger defect: Answered is not an allowed disposition for a
RISK. The rationale is sound (a Change cell written in permanent
identifiers never needs an RFI tag or shorthand token, and REQ-GOV-088
permits the generic noun), but no RFC or template text states this
path, the Design at :574 says rows "quote the ID a cleanup replaces"
while the Change rule says rows do not quote the RFC, and no test
covers an RFI tag in a held row.
Evidence: ledger entry; :169 keeps REQ-GOV-088 and 094; test plan :59
covers shorthand only.
Resolution condition: Disposition Fixed, with one sentence in the Design
or the Change rule stating that RFI and shorthand cleanups are held and
described without the token, and that naming a permanent ID is not
quoting the RFC, plus a test plan :59 control where a held row holding
an RFI tag makes check:refs exit 1; or Residual risk recorded with owner
and trigger.
Proposed held row: rfcs/0040-governance-lifecycle.md#design | State that held rows describe RFI and shorthand cleanups without the token and that naming a permanent ID is not quoting the RFC.
```

```text
[R1-RISK-06] Pass 4 | rfcs/0040-governance-lifecycle.md:628-770 (Implementation rollout and rollback); rfcs/0000-rfc-process.md (Cutover and rollback of REQ-GOV-035) | Authority: P24; D2432-008; D40ff-008
Finding: Partly met. Sequencing is covered (RFC-0000 cutover bullet and
plan steps 3 and 4), and the plan's test files now match TC-0040-02. No
text covers rolling back the REQ-GOV-095 and REQ-GOV-096 support (reader
--held and header line, governance:sync held kind and orphan check,
doc-refs.ts exemption) while held files exist: reverting the exemption
while a held row names a superseded ID fails audit:refs on main. The
RFC-0000 rollback bullet covers only review-reports.ts and
pr-review-check.ts.
Evidence: no held text between RFC-0040:628 and :780; RFC-0000 cutover
bullet.
Resolution condition: RFC-0040 rollout and rollback (or the RFC-0000
cutover bullet) states that rolling back REQ-GOV-095 or REQ-GOV-096
support first applies or deletes every held file, then reruns
governance:sync and npm run check; or the gap is recorded as a residual
risk with owner and trigger.
Proposed held row: rfcs/0040-governance-lifecycle.md#implementation-rollout-and-rollback-424 | Add a held-file step: rolling back REQ-GOV-095 or 096 support first applies or deletes every held file, then reruns governance:sync and npm run check.
```

```text
[R1-REC-01] Pass 1 | rfcs/0040-governance-lifecycle.md:169 (REQ-GOV-096 rows key); :454-461; ## Alternatives | Authority: P17; Pass 1 rubric (no unmotivated choices)
Finding: Partly met; the ledger's Fixed evidence ("rows consumer") is
contradicted on disk. The Design now tells a pull request that adds or
applies rows to rerun governance:sync, but no text names a reader of
the rows count: --toc and the --json listings name the file without
reading it, and --held and the header line parse the file directly. The
key stays, and ## Alternatives records no option.
Evidence: :154 "no other view reads it"; :454-461; ## Alternatives has
no held entry.
Resolution condition: The Design names the consumer of rows (for
example agents and tools reading rfc-index.json for queue sizes without
opening files), or REQ-GOV-096 drops the key; or the finding is Answered
with a reason for keeping the count and an ## Alternatives pointer.
Proposed held row: rfcs/0040-governance-lifecycle.md#rfc-reader-yaml-and-query-contract | Name who reads the rows count of held entries in rfc-index.json, and record keeping it in Alternatives.
```

```text
[R1-REC-03] Pass 4 | rfcs/0040-governance-lifecycle.md:154, :169 (tags [example]); docs/engineering/rfcs/0040-governance-lifecycle-test-plan.md:51, :56, :66 | Authority: RFC-0000 Proof tags; D65ce-039; P8; REQ-GOV-029
Finding: Partly met. The requested controls are now in the test rows
(directory, symlinked directory, 1,048,576 boundary, CRLF on Windows,
slug mismatch). The tags are unchanged: both rows stay [example] while
the REQ-GOV-095 row runs on macOS, Windows 11 with CRLF and Ubuntu LTS
and extends REQ-GOV-064 ([example] [environment]); no Design sentence
justifies [example]; the REQ-GOV-072 and REQ-GOV-087 property rows
(:56, :66) generate no held file, and the REQ-GOV-087 row's closed
exemption list omits held files that Design :571-576 now adds.
Evidence: :152 REQ-GOV-064 tags; :154, :169; test plan :51, :56, :66.
Resolution condition: REQ-GOV-095 and 096 carry [environment] (an
[environment]-only retag keeps the ID), or a Design sentence justifies
[example] for each; and the REQ-GOV-072 and 087 property rows include
held files or the finding is Answered for them.
```

### New in Round 2

```text
[R2-COR-01] Pass 2 | rfcs/0040-governance-lifecycle.md:864-868 (## Security and privacy "Held rows"); :169 (REQ-GOV-096); docs/engineering/rfcs/0040-governance-lifecycle-test-plan.md:59 | Authority: P8; P10; RFC-0000 REQ-GOV-029; D40ff-008
Finding: The Held rows bullet says "the reader and governance:sync ...
reject REQ-HRN-108 characters", but REQ-GOV-096 gives governance:sync no
REQ-HRN-108 check and no outcome, and its test row has no such control.
A held row with a bidi character is then counted into rfc-index.json by
governance:sync while --held exits 3 on the same file, and two test
authors would disagree on governance:sync's exit code.
Evidence: REQ-GOV-096 failure clause lists slug mismatch, no parseable
row table and bounds only; REQ-GOV-095 places the rejection in the
reader's failure clause, not the shared parser; test plan :59.
Resolution condition: REQ-GOV-096 states that governance:sync and
--check exit 1 without writing, naming the file, on a held cell holding
a REQ-HRN-108 code point, and test plan :59 adds that control; or the
bullet names only npm run rfc and audit:reviews as the rejecting tools.
```

```text
[R2-REC-01] Pass 3 | rfcs/0040-governance-lifecycle.md:154 (REQ-GOV-095 "a character RFC-0007 REQ-HRN-108 disallows") | Authority: RFC-0000 REQ-GOV-020; P10
Finding: REQ-HRN-108 disallows code points and also context-bound
characters and privacy patterns in attestation fields, so "a character
REQ-HRN-108 disallows" can be read to reject ordinary Change prose, and
two test authors may derive different oracles.
Evidence: REQ-GOV-074 already phrases the same check as a "REQ-HRN-108
disallowed code point".
Resolution condition: REQ-GOV-095 says a code point in the REQ-HRN-108
disallowed code-point set (C0, C1, directional and invisible), or the
finding is Answered.
```

### Observations (counted in no verdict field)

```text
[R2-OBS-01] Pass 1 | rfcs/0000-rfc-process.md:170 (REQ-GOV-035 failure clause); docs/design-principles.md P12; agents/rules/rfcs.md RFC-9 body line; rfcs/AGENTS.md held bullet | Authority: RFC-0000 REQ-GOV-029; P17; P19
Finding: For the RFC-0000 report of this round. REQ-GOV-035 scopes the
apply-all duty to a pull request that REQ-GOV-025 requires to carry a
verdict block, but its failure clause fires on a pull request that
"amends the RFC while a <mergeBase> row stays", and P12 ("the next
amendment applies whole"), the RFC-9 body line ("Amendments apply every
pending held row") and the rfcs/AGENTS.md bullet drop the scope. An
agent making an EXEMPT: mechanical sweep may apply rows, ending the
exemption, or ci:doc-review may fail a mechanical pull request.
Evidence: RFC-0000 Held findings paragraph ("mechanical edits leave rows
pending"); HELD-TEMPLATE.md Applying the queue; the RFC-9 frontmatter
invariant and REVIEW.md carry the scope correctly.
Resolution condition: The failure clause and the three restatements
name the verdict-block scope, with a TC-0000-03 control where a
mechanical pull request with pending rows exits 0.
```

```text
[R2-OBS-02] Pass 1 | docs/design-principles.md:8-11 (v1.74 entry) | Authority: P17; docs/AGENTS.md (latest entry describes the change)
Finding: The v1.74 entry says it adds held files to P12 and P16 but not
that it lifts the "rfc-reader.ts unchanged" clause from P12's #426
clause, which reverses a standing rule.
Evidence: diff of docs/design-principles.md P12.
Resolution condition: The v1.74 entry names the removal.
```

## REV-0040-04: Disposition Ledger

`DISPOSITION-LEDGER: incomplete`: `R1-RISK-05` uses `Answered`, which the
`RISK` row of the disposition table does not allow; the `Fixed` entries of
`R1-REC-01` and `R1-RISK-04` cite text that does not exist on disk; and no
`Fixed` entry gives the exact `file:line` that `Fixed` evidence requires.

| ID | Code | Disposition | Evidence |
| --- | --- | --- | --- |
| `R1-OBJ-01` | `OBJ` | `Fixed` (partly met; open) | Applied header at `HELD-TEMPLATE.md:40` verified; relative links in rows still break after the move |
| `R1-COR-01` | `COR` | `Fixed` (partly met; open) | View scope and `--held` mode at RFC-0040:154 verified; `--json` byte identity, held entry shape and usage controls open |
| `R1-COR-02` | `COR` | `Fixed` (partly met; open) | Formats at :154 and test plan :51 verified; zero-row outcome and `file` form open |
| `R1-COR-03` | `COR` | `Fixed` (closed) | RFC-0040:169 parser count, `REQ-GOV-064` bounds, exit `1` and `3`; test plan :59 controls |
| `R1-COR-04` | `COR` | `Fixed` (closed) | Test plan :35-37 reads 32 requirements with `F-GOV-006` |
| `R1-COR-05` | `COR` | `Fixed` (closed) | RFC-0040:571-576 predicate and scope; :169 kept checks |
| `R1-RISK-01` | `RISK` | `Fixed` (closed) | RFC-0040:154 `Held: unreadable` with stderr; test plan :51 |
| `R1-RISK-02` | `RISK` | `Fixed` (partly met; open) | One parser named at :154, :169 and RFC-0000 Tool boundaries; reader caps unrecorded |
| `R1-RISK-03` | `RISK` | `Fixed` (partly met; open) | RFC-0040:864-868 and :154 verified; ESC and U+202E controls missing |
| `R1-RISK-04` | `RISK` | `Fixed` (contradicted; open) | RFC-0000 residual risk does not cover the exemption; `## Alternatives` unchanged |
| `R1-RISK-05` | `RISK` | `Answered` (not allowed; open) | Rationale sound but unstated in text; no RFI control |
| `R1-RISK-06` | `RISK` | `Fixed` (partly met; open) | Sequencing and plan verified; RFC-0040 support rollback uncovered |
| `R1-RISK-07` | `RISK` | `Fixed` (closed) | RFC-0000 `REQ-GOV-035` verdict-block scope and Held findings paragraph |
| `R1-REC-01` | `REC` | `Fixed` (contradicted; open) | Rerun sentence at RFC-0040:459-461; no `rows` consumer, no `## Alternatives` entry |
| `R1-REC-02` | `REC` | `Fixed` (closed) | RFC-0040:454-457 `rows` on `held` only, `schemaVersion` 1; generator point moved to `R1-REC-03` |
| `R1-REC-03` | `REC` | `Fixed` (partly met; open) | Controls at test plan :51, :59 verified; tags and property generators unchanged |
| `R1-REC-04` | `REC` | `Deferred` (closed) | RFC-0040:985-988 `## Unresolved questions` bullet with a suggested answer |
| `R1-REC-05` | `REC` | `Fixed` (closed) | `docs/design-principles.md` P12 and P16 edited under `D2f16-035` and the session commander ruling |
| `R1-REC-06` | `REC` | `Fixed` (closed) | RFC-0040:457-458; `agents/prompts/rfc-writer.md` step 7 and `rfcs/AGENTS.md` run `--held` first |
| `R1-OBS-01` | `OBS` | `Fixed` (closed) | RFC-0040:34-40 Versions entry |
| `R1-OBS-02` | `OBS` | `Answered` (closed; note) | Allowed; `compliance-verifier.md` and `doc-reviewer.md` still say six kinds and are not in the plan |
| `R1-OBS-03` | `OBS` | `Fixed` (closed) | RFC-0000 Tool boundaries cites `REQ-GOV-095` |
| `R1-OBS-04` | `OBS` | `Fixed` (closed) | RFC-0000 Hostile-input bounds, security row and untrusted-inputs sentence |
| `R1-OBS-05` | `OBS` | `Fixed` (closed) | RFC-0000 Held findings paragraph states the `P19` reading |
| `R1-OBS-06` | `OBS` | `Answered` (closed; note) | Allowed; the `#525` comment the ledger promises is not posted yet |
| `R1-OBS-07` | `OBS` | `Answered` (closed) | Orphans of the six kinds are outside this amendment |

## REV-0040-05: Verification evidence

- `git rev-parse HEAD` in the worktree printed the pinned commit
  `29b0302b0a43e8d10551b7bba3baab638e720ba842b967541a98ceeb6d809c03`;
  `git log 5936d04e..29b0302b` listed six commits with `5936d04e` as an
  ancestor; `git status --porcelain` printed nothing before dispatch.
- The delta was read with `git diff 5936d04e..29b0302b` over
  `rfcs/0040-governance-lifecycle.md`, its test plan, `rfc-index.json`,
  `rfcs/0000-rfc-process.md`, both review templates, the principles and
  the agent sources; frontmatter `version: "1.15"` was confirmed.
- The orchestrator read on disk the `HELD-TEMPLATE.md` Change rule, the
  `REQ-GOV-096` failure clause and test plan :59 (no `REQ-HRN-108`
  control), and searched RFC-0040 for a `rows` consumer (none).
- Pass 0 confirmed `D2f16-035`, `D40ff-008`, `D2ffd-004` and `D1062-001`
  in `git show 29b0302b:docs/decisions.md` (`REQ-GOV-034`).
- Pass 4 ran, read-only: `npm run governance:sync -- --check` exit `0`
  (advisory: `active-decisions.md` size); `npm run trace -- --check` exit
  `0` (`REQ-GOV-095` and `096` untested, as expected before tests);
  `npm run agents:sync -- --check` clean (soft `rfc-reviewer` overflow
  recorded under `D2f16-048`). `git status --porcelain` printed nothing
  afterwards.
- Pass 1 read issue `#525` read-only.
- This report was written at its assigned path, and no other repository
  file was changed. It was then checked with `npm run check:review` on
  this path.
