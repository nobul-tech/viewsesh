# RFC-0040 Review: Unified governance lifecycle (v1.15)

- Review of: [RFC-0040](../../../../rfcs/0040-governance-lifecycle.md)
- Normative status: Non-normative review record (requirements live exclusively
  in RFC-0040)

## REV-0040-01: Round summary and verdict

```text
VERDICT: fail
TARGET: rfcs/0040-governance-lifecycle.md (v1.15, #525) at commit 5936d04e, diff origin/main (a11a2167)..5936d04e
ROUND: 1
PASSES: 0, 1, 2, 3, 4
SUBAGENTS: 5 dispatched, 5 completed
OBJECTIONS: 1
CORRECTIONS: 5
RISKS: 7 (0 resolved, 7 unresolved)
RECOMMENDATIONS: 6 (0 resolved, 6 unresolved)
UNRESOLVED-FEEDBACK: 13
DISPOSITION-LEDGER: none
BLOCKING: R1-OBJ-01 applied held files break the offline link check; R1-COR-01 npm run rfc views that read and validate the held file are undefined; R1-COR-02 held-row parse and output formats are undefined; R1-COR-03 governance:sync row count, bounds and malformed-file outcome are undefined; R1-COR-04 TC-0040-02 intro still counts 30 requirements without F-GOV-006; R1-COR-05 doc-refs Design closed exemption set omits held files
EVIDENCE: pinned commit 5936d04ea94382a505f94afd89a15ae0fc6fafcd7fa723cef202f995b486d5ab against origin/main a11a21677186c53762ad22c5cadf01f8d723511636b8c94b5540810311d59a24; rfcs/0040-governance-lifecycle.md (REQ-GOV-063, 064, 072, 075, 085, 087 to 089, 094 to 096, Design reader contract and doc-refs exemptions, Security and privacy); docs/engineering/rfcs/0040-governance-lifecycle-test-plan.md; rfcs/0000-rfc-process.md (REQ-GOV-030, 032, 035, Tool boundaries, Hostile-input bounds); docs/engineering/reviews/HELD-TEMPLATE.md; docs/engineering/reviews/RRR-TEMPLATE.md; docs/features.json F-GOV-006; rfcs/0036-rfc-reader.md REQ-RDR-006; tools/governance/src/rfc-reader.ts and governance-sync.ts; tools/repo-check/src/doc-refs.ts; issue #525; docs/plans/525-held-findings.md; D2f16-032, D2f16-035, D2f16-036, D40ff-008 present in git show 5936d04e:docs/decisions.md; governance:sync --check, trace --check and agents:sync --check exit 0; check:refs on the three changed RFC-0040 files 0 blocking; npm run check:review on this report
REPORT: docs/engineering/reviews/rfcs/0000-rfc-process-review-v1.14-2027-01-02-00-05.md, docs/engineering/reviews/rfcs/0040-governance-lifecycle-review-v1.15-2027-01-02-00-05.md
```

## REV-0040-02: Subagent dispatch and consolidation

- **Scope.** Round 1 of a synchronized two-RFC round over the pull request
  for `#525`, which adds `REQ-GOV-095` and `REQ-GOV-096` to RFC-0040 and
  `REQ-GOV-035` to RFC-0000, with `HELD-TEMPLATE.md` as the shared layout.
  This report covers RFC-0040 only. It is a narrow-amendment review: changed
  behavior and its ripple effects. Out of scope: verdict forms for
  verification-only and capped rounds (`#531`), supplement sections cited
  as design (`#558`), the `201-recovery.csv` removal (`#526`), and test
  code and implementation, which follow this review.
- **Pinned commit:**
  `5936d04ea94382a505f94afd89a15ae0fc6fafcd7fa723cef202f995b486d5ab`
  (`HEAD`), base `origin/main` at `a11a2167`. The worktree was clean before
  dispatch and after every worker returned.
- **Dispatch:** `5 dispatched, 5 completed`, no retry. Pass 0 ran first and
  found no pervasive ambiguity, so Passes 1 to 4 ran in parallel, each with
  only the target, its rubric and its authorities. The harness offers no
  `research` worker type, so each pass ran as a general-purpose worker under
  read-only instructions on Opus.
- **Raw totals:** Pass 0 4 `COR`, 4 `REC`, 2 `OBS`; Pass 1 1 `COR`,
  1 `RISK`, 4 `REC`, 3 `OBS`; Pass 2 5 `COR`, 5 `RISK`, 1 `REC`, 3 `OBS`;
  Pass 3 1 `OBJ`, 3 `RISK`, 1 `REC`, 1 `OBS`; Pass 4 1 `COR`, 2 `RISK`,
  3 `REC`, 2 `OBS`.
- **Merged duplicates:**
  - The stale TC-0040-02 count was found by Passes 0, 1 and 4
    (`R1-COR-04`).
  - The view scope of the held-file read and of the exit-3 clause came from
    Pass 0 `COR-01`, Pass 2 `COR-01` and `COR-04`, and Pass 4 `RISK-02`
    (`R1-COR-01`).
  - Output formats and parse rules came from Pass 0 `COR-02`, Pass 2
    `COR-02` and `OBS-03`, and Pass 1 `OBS-02` (`R1-COR-02`).
  - The `governance:sync` read came from Pass 0 `COR-03`, Pass 2 `RISK-01`
    and Pass 3 `REC-01` (`R1-COR-03`).
  - The shared parser came from Pass 2 `RISK-02` and Pass 3 `RISK-01`
    (`R1-RISK-02`).
  - The exemption's unrecorded risk and missing alternatives came from
    Pass 3 `RISK-03` and Pass 1 `REC-01` part (a) (`R1-RISK-04`).
  - The `rows` key came from Pass 1 `REC-01` part (b) and Pass 4 `REC-01`
    (`R1-REC-01`); the index schema from Pass 0 `REC-04`, Pass 2 `REC-01`
    and Pass 4 `REC-03` (`R1-REC-02`); the test coverage from Pass 0
    `REC-01` to `REC-03` and Pass 4 `REC-02` (`R1-REC-03`).
  - The stale principles came from Pass 1 `REC-03` and Pass 2 `OBS-02`
    (`R1-REC-05`); the mechanical-exemption interaction from Pass 1
    `RISK-01` and Pass 4 `OBS-02` (`R1-RISK-07`); the six-kinds guidance
    from Pass 0 `OBS-02` and Pass 4 `OBS-01` (`R1-OBS-02`).
- **Reclassified:** Pass 2 `COR-05` (RFC-0000 Tool boundaries still says
  the reader stays unchanged) and Pass 2 `RISK-05` with Pass 3 `OBS-01`
  (RFC-0000 hostile-input bounds and security table) fix only RFC-0000
  text, so they are recorded here as `R1-OBS-03` and `R1-OBS-04` for the
  RFC-0000 report of this round, and count in no field of this block.
- **Orchestrator verification:** the stale count at test plan line 36, the
  closed exemption set at RFC-0040 line 536, the offline link checks kept on
  `docs/engineering/reviews/**` at lines 549 to 551, the unchanged-reader
  text at RFC-0000 line 399, and the three-`../` `Supplement to:` link at
  `HELD-TEMPLATE.md` line 21 were each read on disk at the pinned commit.
- **Trade-offs:** `R1-RISK-01` (keep the header view readable over a bad
  held file) and `R1-COR-01` (name the views that fail closed) pull the same
  way: fail closed on `--held`, and degrade the header view with a marker.
  Both resolutions are left to the author as long as the test plan pins the
  chosen behavior.
- **Routed to `doc-reviewer`:** none.
- **Brief ambiguity (D2f16-035 "RFC amendment").** Passes 1 and 4 judge the
  author's reading acceptable for RFC-0040: any change to
  `rfcs/<NNNN>-<slug>.md`, mechanical edits included, applies the queue, and
  rows the same pull request adds and names stay held. It matches the
  commander's words "whenever an agent is tasked with amending an rfc, all
  pending findings musy be part of its scope" and is checkable from the
  diff. Its one cost for RFC-0040 is `R1-RISK-07`. That same-PR named rows
  stay in place is a reading of the decision's failure clause, not its text
  (`R1-OBS-05`).

## REV-0040-03: Consolidated findings

### Pass 0

```text
[R1-COR-01] Pass 0 | rfcs/0040-governance-lifecycle.md:151 (REQ-GOV-095); Design "RFC reader YAML and query contract" (:428-449); docs/engineering/rfcs/0040-governance-lifecycle-test-plan.md:51 | Authority: RFC-0000 REQ-GOV-020, REQ-GOV-029; REQ-GOV-064; P5; D40ff-008
Finding: [ambiguity] The row does not fix which npm run rfc views open and
validate the held file, so the exit-3 clause has no scope and two test
authors would write different tests. It also gives --held no place in the
mode contract.
Evidence: The row says it lists the file "under --toc" and reads it "in no
other view", while its failure clause names no view. The reader discovers
supplements eagerly for --toc, --section and every --json mode except --req
(tools/governance/src/rfc-reader.ts:1277), hydrates them for --req --json
(:1198) and emits targets[].supplements in JSON (:928). Adding held to that
discovery, as the plan does, changes --section and the --json envelopes and
makes a malformed held file fail --section. Design :441-443 states mode
exclusions for --list and --query only; the --held envelope holds one rfc,
so two positional RFCs, zero RFCs, or --held with --list, --toc, --section
or --full are undefined. The byte-identity claim in the test row names
--full, --section and --req but not --header, --reqs, --range or the --json
forms.
Resolution condition: REQ-GOV-095, or a Design bullet it cites, names the
exact views that read the held file and the views the exit-3 clause covers;
states the --toc line for a held file and whether other views' JSON
supplements list held; defines --held as taking exactly one positional RFC
and names the flags it excludes with exit 2. The test row adds exit-2
controls (two RFCs, zero RFCs, --held --list), a control showing --section
and --full unchanged over a malformed held file, and byte identity for every
view the row leaves unchanged, in text and --json forms.
```

```text
[R1-COR-02] Pass 0 | rfcs/0040-governance-lifecycle.md:151 (REQ-GOV-095 outputs) | Authority: RFC-0000 REQ-GOV-020, REQ-GOV-029; REQ-GOV-064; P5; docs/engineering/reviews/HELD-TEMPLATE.md
Finding: [ambiguity] The parse and the outputs are not fixed, so --json, the
only programmatic interface, cannot be written against.
Evidence: "holds no row table in the HELD-TEMPLATE.md layout" does not say
whether the exact header row and separator, a column count, or the whole
layout is checked, nor whether a header with zero data rows exits 3 or
prints "Held: 0 rows", nor how an escaped pipe inside Change is split. The
plain --held line format and its empty-case output, the position of the
Held line in the header view, and the JSON types of rfc (40, "0040" or
"RFC-0040") and file (repo-relative POSIX path) are unstated. With one row
the literal form prints "Held: 1 rows". The existing --json shapes are
{ schemaVersion, targets, slices } and { schemaVersion, mode, filters,
count, rfcs }; the new one has no mode field and the row does not say why.
Resolution condition: REQ-GOV-095 or the Design defines the parsed table
(header string, rows counted below the separator, pipe-unescape rule), the
zero-row outcome, the plain line format and empty output, the Held line's
position and exact text for n = 1, and the JSON types of rfc, file and each
row field. The test row pins these outputs and adds a header-only-table
control.
```

```text
[R1-COR-03] Pass 0 | rfcs/0040-governance-lifecycle.md:166 (REQ-GOV-096); :162 (REQ-GOV-075); docs/engineering/rfcs/0040-governance-lifecycle-test-plan.md:59 | Authority: RFC-0000 REQ-GOV-029, Hostile-input bounds; REQ-GOV-075; D40ff-008
Finding: [ambiguity] governance:sync emits rows "with its row count" but the
count, the read bounds and the outcome for a malformed held file are
undefined, so the failure clause covers only an orphan file.
Evidence: governance-sync.ts reads inputs with an unbounded readFileSync
(:493-505). REQ-GOV-096 names no size bound, containment or symlink check,
counting rule, or outcome for a file with no row table, a 13th row or a
duplicate key. The same file then gets three behaviors: npm run rfc exits 3
above 1,048,576 bytes, audit:reviews exits 1 under RFC-0000's bound, and
governance:sync has none. The test row has no malformed, oversized or
symlinked control.
Resolution condition: REQ-GOV-096 defines rows by the REQ-GOV-095 parse,
applies the REQ-GOV-075 containment, symlink and regular-file checks and the
1,048,576-byte bound measured before reading, and states the exit code,
diagnostic, owner and retest for a held file that fails them or the parse.
The test row adds symlinked, 1,048,577-byte and no-table controls.
```

```text
[R1-COR-04] Pass 0 | docs/engineering/rfcs/0040-governance-lifecycle-test-plan.md:35-37 (TC-0040-02 intro) | Authority: RFC-0000 REQ-GOV-029; P8; P17; D8326-010
Finding: The TC-0040-02 intro still says "all 30 requirements of RFC-0040
(F-GOV-003 and F-GOV-005 v0.0 and F-GOV-004 v0.1)", though the amendment
adds REQ-GOV-095 and 096 to this table under F-GOV-006.
Evidence: F-GOV-003 26 + F-GOV-005 3 + F-GOV-004 1 = 30; adding 2 gives 32,
and rfc-index.json at 5936d04e moves RFC-0040 GOV active from 30 to 32. The
file intro (lines 7 to 11) and RFC-0040 ## Test plan were updated; line 36
was not.
Resolution condition: Line 36 reads 32 requirements (or drops the count) and
names F-GOV-006 as a v0.0 feature, matching lines 7 to 11.
```

### Pass 1

```text
[R1-REC-01] Pass 1 | rfcs/0040-governance-lifecycle.md:166 (REQ-GOV-096 rows key); ## Alternatives; docs/engineering/reviews/HELD-TEMPLATE.md "Who adds rows" | Authority: Pass 1 rubric (no unmotivated choices); P17; D2f16-035
Finding: REQ-GOV-096 indexes held files in rfc-index.json with a rows count
that no consumer reads, and neither the RFC nor HELD-TEMPLATE tells a pull
request that adds, applies or deletes rows to rerun governance:sync.
Evidence: D2f16-035 asks only for the reader's listing and header flag.
--held and --toc read the file directly (REQ-GOV-095), and rfc-summary.md,
--list and --query use nothing from the count. Every row change therefore
changes a generated index, and the author learns it from a failing
governance:sync --check.
Resolution condition: REQ-GOV-096 names the consumer of rows, or drops the
key; and either REQ-GOV-096 or HELD-TEMPLATE tells that pull request to run
npm run governance:sync and commit rfc-index.json, or the finding is Answered
citing the --check drift gate. ## Alternatives records the option chosen.
```

```text
[R1-REC-04] Pass 1 | rfcs/0036-rfc-reader.md REQ-RDR-006 and Design "Addressable slices"; rfcs/0040-governance-lifecycle.md:151 | Authority: P17; P19; REQ-GOV-064
Finding: Placing the reader rows in RFC-0040 is sound (it owns rfc-reader.ts,
the index and doc-refs.ts; RFC-0036 is Proposed). But RFC-0036, which
rfcs/AGENTS.md and the rfcs area rule still cite for slicing, lists "the six
closed" supplement kinds and says the plain default view skips supplement
discovery, which REQ-GOV-095 now changes.
Evidence: REQ-RDR-006 names diagrams, examples, reference, rollout, history
and test-plan only.
Resolution condition: RFC-0040 ## Unresolved questions or a tracked issue
records that RFC-0036 must follow REQ-GOV-095 before it is accepted.
```

```text
[R1-REC-05] Pass 1 | docs/design-principles.md P12, P16; rfcs/0040-governance-lifecycle.md:30-32 (v1.15 Versions) | Authority: P12; P16; P19; D2f16-035
Finding: REQ-GOV-095 changes the reader, which the always-loaded P12 clause
"rfc-reader.ts unchanged, #426" still reads as frozen, and P16's "One
GitHub issue queue" lacks the held-file carve-out D2f16-035 names. P19 makes
the amendment lawful, since D2f16-035 is newer, but every agent reads the
stale text each turn.
Evidence: The diff leaves docs/design-principles.md unchanged.
docs/plans/525-held-findings.md plans the P16 edit and no P12 edit.
Resolution condition: This pull request or a tracked issue cited in the plan
or progress updates P12 (reader clause scoped to #426 or narrowed by
D2f16-035) and P16 (held-file carve-out), with the commander's order that
principle edits need.
```

```text
[R1-REC-06] Pass 1 | rfcs/0040-governance-lifecycle.md:151 ("reading the file in no other view") | Authority: P22; D2f16-035 (rfc-writer duty)
Finding: The context cost is lean (one header line; --held bounded by 12
rows of 200 characters), but agents told to read through --section, --req
and --reqs --active never see held rows, so an rfc-writer slicing its target
learns of pending rows only when ci:doc-review fails.
Evidence: The test row asserts --section and --req output is byte-identical
with and without a held file; AGENTS.md and rfcs/AGENTS.md direct agents to
those views.
Resolution condition: Either a stderr notice on --section and --reqs when a
held file exists (stdout unchanged), or a Design sentence stating that
discovery runs through --toc, the header view and the rfc-writer and
rfc-reviewer guides, with #525 listing those guide updates as a condition
for F-GOV-006 reaching passing.
```

```text
[R1-RISK-07] Pass 1 | rfcs/0040-governance-lifecycle.md:148 (REQ-GOV-063 mechanical exemption) with RFC-0000 REQ-GOV-035 | Authority: REQ-GOV-063; D2f16-035
Finding: Under the author's reading of D2f16-035, a citation-only sweep (as
in #528) or a D2f16-032 cleanup that touches an RFC with held rows must
apply every row. A row whose Location lies outside the REQ-GOV-063
allowlisted sections then removes EXEMPT: mechanical and forces a full
rfc-reviewer round. Neither RFC says so.
Evidence: REQ-GOV-063 (c) disqualifies any edit outside ## Motivation,
## Alternatives, ## Unresolved questions, ## Supplements and ## Sources;
HELD-TEMPLATE allows any file and anchor of the RFC as Location.
Resolution condition: RFC-0040 Design beside REQ-GOV-063 (or RFC-0000's
held-findings paragraph) states the interaction, or a residual risk is
recorded with owner (session commander) and a revisit trigger.
```

### Pass 2

```text
[R1-COR-05] Pass 2 | rfcs/0040-governance-lifecycle.md:536-559 (Design, doc-refs exemptions); :166 (REQ-GOV-096) | Authority: REQ-GOV-087; REQ-GOV-096; P17
Finding: The Design calls its list "The full closed exemption set" and the
list omits held files, so an implementer working from the Design ships no
exemption. REQ-GOV-096 also gives no path predicate for a held file.
Evidence: Line 536 opens the closed set; lines 538 to 559 name no -held.md
file. The amendment changed no Design line.
Resolution condition: The Design exemption text adds held files with an
explicit predicate (for example ^docs/engineering/rfcs/\d{4}-[^/]+-held\.md$),
names the exempted rule family (REQ-GOV-087 superseded, retired, Rejected)
and the rules that stay on (nonexistent ID, REQ-GOV-088, REQ-GOV-094,
REQ-GOV-089).
```

```text
[R1-RISK-01] Pass 2 | rfcs/0040-governance-lifecycle.md:151 (default header view) | Authority: P22; REQ-GOV-064
Finding: One malformed or oversized held file makes the default
npm run rfc -- <N> exit 3 with empty stdout, so agents cannot read the
header of the normative RFC until the non-normative queue is repaired.
Evidence: REQ-GOV-095 adds the Held line to the default header view and
requires exit 3 with empty stdout on any held-file failure; the header is
the entry point AGENTS.md directs agents to.
Resolution condition: REQ-GOV-095 either degrades the header view (prints the
header with a fixed marker such as "Held: unreadable", writes sanitized
stderr directing npm run audit:reviews, and exits non-zero after output) or
records why failing closed is preferred; the test row asserts the choice.
```

```text
[R1-RISK-02] Pass 2 | rfcs/0040-governance-lifecycle.md:151, :166; rfcs/0000-rfc-process.md:398-407 (Tool boundaries) | Authority: REQ-GOV-070; RFC-0000 REQ-GOV-032; P17; P10
Finding: Three consumers parse held rows (rfc-reader.ts, governance:sync,
audit:reviews) and no row names a shared parser. The reader's bounds are
also weaker than the template's: it accepts up to 1 MiB with any row table
and does not enforce the 12-row cap, the one-line 200-character Change or
the REC, RISK, OBS code set.
Evidence: RFC-0000 places pure review parsers in leaf
tools/governance/src/review-schema.ts; REQ-GOV-070 bars tools/governance from
importing tools/repo-check. Parsers that differ on escaped pipes, CRLF,
fences or setext lines can hide a row from audit:reviews that --held prints,
or count it differently in rfc-index.json, and an unreviewed branch can pour
up to 1 MiB of row text into an agent's context. REQ-GOV-095 does not say
whether HELD-TEMPLATE.md is read at runtime.
Resolution condition: REQ-GOV-095 and REQ-GOV-096 (or a Design bullet) name
one pure held-row parser export in review-schema.ts that all three import
one way, with layout constants built in or the template read bounded; size
measured before reading; --held exiting 3 on a 13th row, an over-long or
multi-line Change or a code outside REC, RISK and OBS. The test plan adds
those controls plus escaped-pipe and CRLF cases parsed identically by all
three consumers.
```

```text
[R1-RISK-05] Pass 2 | rfcs/0040-governance-lifecycle.md:166 (REQ-GOV-096 exemption scope) | Authority: REQ-GOV-085; REQ-GOV-088; REQ-GOV-094; D1062-001
Finding: A queued cleanup of a legacy RFI or shorthand citation cannot be
held: its Change must name the token it removes, and REQ-GOV-096 keeps the
REQ-GOV-088 and REQ-GOV-094 checks on held files, with REQ-GOV-088 not
waivable under REQ-GOV-085.
Evidence: REQ-GOV-096 justifies its exemption because "a queued citation
cleanup names the ID it replaces" but exempts only the REQ-GOV-087 checks;
D1062-001-class RFI cleanups are text-only edits HELD-TEMPLATE permits.
Resolution condition: REQ-GOV-096 either extends the held-file exemption to
REQ-GOV-088 and REQ-GOV-094 (keeping nonexistent-ID and link checks) or
states that such cleanups go to an issue; a test-plan case covers the
chosen path.
```

```text
[R1-REC-02] Pass 2 | rfcs/0040-governance-lifecycle.md:159 (REQ-GOV-072); Design :444-449; docs/engineering/rfcs/0040-governance-lifecycle-test-plan.md:56; EX-0040-02, EX-0040-03 | Authority: REQ-GOV-072 [property]; P17; P24
Finding: rfc-index.json supplement entries become uneven (only held entries
carry rows), --list and --query JSON pass them through, and neither the
REQ-GOV-072 property generator, the Design nor the EX samples cover held
entries or say that schemaVersion stays 1.
Evidence: REQ-GOV-072 fixes supplements as (kind, file, permanentIds);
rfc-reader.ts:119 types them the same way and :978-985 emits index entries
raw. Consumers checked: agent-sync indexedRfcs, issue-lint and trace read no
supplement field that breaks.
Resolution condition: One Design sentence or EX sample states that rows
appears only on kind held, that --list and --query JSON carry it and that
schemaVersion stays 1; and the REQ-GOV-072 property generator includes held
files, or the finding is Answered.
```

### Pass 3

```text
[R1-OBJ-01] Pass 3 | docs/engineering/reviews/HELD-TEMPLATE.md:21, :59-68; rfcs/0040-governance-lifecycle.md:549-551 (doc-refs archives), :166 (REQ-GOV-096) | Authority: REQ-GOV-089; RFC-0000 REQ-GOV-035 ("stays as committed"); P6; P25; D40ff-008
Finding: The first pull request that applies a held queue fails the offline
link check, and the only repair edits a file that must stay as committed.
Rows move "unchanged and in the layout above" from docs/engineering/rfcs/ to
docs/engineering/reviews/rfcs/, one directory deeper. The layout's
Supplement to link then resolves to docs/rfcs/<NNNN>-<slug>.md, which does
not exist, and RFC-0040 keeps offline link checks on
docs/engineering/reviews/**. A row whose Change holds a relative link passes
while held (REQ-GOV-096 keeps link checks) and breaks after the move.
Evidence: HELD-TEMPLATE.md:21 is "- Supplement to:
[RFC-<NNNN>](../../../rfcs/<NNNN>-<slug>.md)". Reports in
docs/engineering/reviews/rfcs/ link with four ../ (for example the v1.14
report of 2027-01-01-19-38, line 3). RFC-0040:549-551 lists
docs/engineering/reviews/** among archives "while still checking all other
offline links". No text says whether audit:reviews accepts an applied file
whose header link differs from the held layout.
Resolution condition: HELD-TEMPLATE and RFC-0000 REQ-GOV-035 define the
applied file's header link (four ../, or no link) and audit:reviews accepts
it; rows either carry no relative links or REQ-GOV-096 states how links in
applied files are treated; TC-0040-02 adds a case where an applied file made
by the move passes check:refs and a control for a held row holding a
relative link. The fix may land in RFC-0000's files; this item closes when
the combined text leaves no failing move.
```

```text
[R1-RISK-03] Pass 3 | rfcs/0040-governance-lifecycle.md:151 (REQ-GOV-095 --held output); ## Security and privacy (:872-877) | Authority: P10; RFC-0004 T8, T16; D7141-029; RFC-0007 REQ-HRN-108; RFC-0041 REQ-ISS-015
Finding: --held prints raw Change text into an agent's context, and that
text is an instruction the next amending agent must carry out (D2f16-035,
RFC-0000 REQ-GOV-035). A row's key is checked only for existence, not that
its Change matches the keyed finding or decision, and no layer rejects C0,
C1, ANSI, bidi or zero-width characters in rows. ## Security and privacy
was not amended; its trust-boundary bullet names only the compiled indexes.
Evidence: :872-877 name rfc-summary.md, rfc-index.json, active-decisions.md
and governance-index.json only. The issue viewer frames its output in a
nonce untrusted-data fence and sanitizes per T8; --held has neither.
Resolution condition: ## Security and privacy names held files and --held
output as untrusted input and states that the applying agent checks each
row's Change against its keyed finding or D* item and treats it as data;
REQ-GOV-095 (or the shared parser of R1-RISK-02) escapes or rejects the
REQ-HRN-108 character set and ANSI escapes; TC-0040-02 adds a control row
holding U+202E and an ESC sequence.
```

```text
[R1-RISK-04] Pass 3 | rfcs/0040-governance-lifecycle.md:166 (REQ-GOV-096); ## Alternatives; ## Security and privacy residual risks (:900-915) | Authority: P19; P25; REQ-GOV-087; REQ-GOV-085; D2f16-035
Finding: REQ-GOV-096 adds a file-wide exemption from the superseded, retired
and Rejected checks that D2f16-035 does not mention, P19 does not list, and
the RFC neither records as a residual risk nor weighs against narrower
options. With "Rows carry no time-based warning", a stale citation can sit
in a tracked active file until the RFC is next amended.
Evidence: The stated reason needs only the replaced ID. Narrower options
exist: lineage syntax REQ-GOV-087 already accepts ("cite REQ-GOV-077,
replacing REQ-GOV-071"), or per-row REQ-GOV-085 waivers. The earlier
tool-evaluation archive exemption is recorded at :900-915 with owner,
compensating controls and revisit trigger. Exposure is bounded: 12 rows of
200 characters, nonexistent-ID and link checks kept, and check:refs runs on
rfcs/ at application.
Resolution condition: Either REQ-GOV-096 narrows the exemption to lineage
or waived citations, or ## Security and privacy records a held-file residual
risk with owner, the compensating controls above and a revisit trigger, and
## Alternatives records the options. TC-0040-02 adds controls showing a held
row citing a session RFI or shorthand still exits 1 under check:refs.
```

### Pass 4

```text
[R1-RISK-06] Pass 4 | rfcs/0040-governance-lifecycle.md:611-757 (Implementation rollout and rollback), :151, :166; docs/plans/525-held-findings.md:126-136 | Authority: P24; D2432-008; D40ff-008; RFC-0016 definition of done; P8
Finding: The amendment states no sequencing or rollback for held-file
support. At the pinned commit a held file committed before the REQ-GOV-095
and 096 code is ignored by the indexer and reader and checked by doc-refs.ts
as an active document, so a queued cleanup naming a superseded ID fails
npm run check. Reverting the support later while held files exist fails
audit:refs again.
Evidence: governance-sync.ts:95 and rfc-reader.ts:8 list six kinds;
governance-sync.ts:673-686 skips a -held.md name silently; doc-refs.ts
exempts supplements only for Rejected or Superseded RFCs (:1370-1393). Plan
step 4 omits the REQ-GOV-096 exemption and orphan check and names a
REQ-GOV-097 this amendment does not add; plan step 3 names test files
(rfc-reader.test.ts, governance-sync.test.ts, doc-refs.test.ts) that differ
from TC-0040-02 (rfc-reader-held.test.ts, governance-sync-held.test.ts,
doc-refs-held.test.ts). The only rollback text (item 5, :752-757) covers
#424.
Resolution condition: RFC-0040 Design or the plan cited by S6 states that no
docs/engineering/rfcs/*-held.md lands before, or except in the same pull
request as, the code that passes the REQ-GOV-095, 096 and RFC-0000
REQ-GOV-035 tests, and that a rollback first applies or deletes every held
file and reruns governance:sync and npm run check; plan steps 3 and 4 match
TC-0040-02 and REQ-GOV-096.
```

```text
[R1-REC-03] Pass 4 | docs/engineering/rfcs/0040-governance-lifecycle-test-plan.md:51, :59; TC-0040-01 REQ-GOV-064 row; rfcs/0040-governance-lifecycle.md:151, :166 (proof tags) | Authority: RFC-0000 REQ-GOV-029, Proof tags; D65ce-039; RFC-0008 REQ-BLD-080, REQ-BLD-236; Design "Latency targets and cross-OS operability" (:602-609)
Finding: The negative controls meet the one-per-clause minimum but leave
named conditions untested, and the proof tags may not match their subjects.
Evidence: REQ-GOV-095 names regular-file and containment checks but its
controls are a leaf symlink, 1,048,577 bytes and no table: no directory at
the held path, no symlinked intermediate directory, no positive case at
exactly 1,048,576 bytes, no CRLF held file and no Windows junction or
REQ-BLD-080 skip for the symlink control, though it extends REQ-GOV-064
([example] [environment]) and is tagged [example] only. The REQ-GOV-096
orphan control covers a missing number but not a slug mismatch
(rfcs/0098-other.md beside 0098-missing-held.md), the case its rename
direction targets. REQ-GOV-096 extends [property] rows REQ-GOV-072 and 087
whose generators include no held file.
Resolution condition: The test rows add those controls and cases, and
either the tags gain [environment] or [property] coverage (generators
including held files) or a Design sentence justifies [example] for each.
```

### Observations (counted in no verdict field)

```text
[R1-OBS-01] Pass 0 | rfcs/0040-governance-lifecycle.md:29-37 (Versions v1.15) | Authority: REQ-GOV-016; rfcs area rule RFC-5
Finding: The v1.15 entry omits the ## Test plan paragraph edit adding
F-GOV-006 and the ## Supplements range update.
Evidence: The diff changes ## Test plan (about line 950) and ## Supplements.
Resolution condition: The entry names both edits.
```

```text
[R1-OBS-02] Pass 4 | agents/rules/rfcs.md (RFC-9), rfcs/AGENTS.md, agents/prompts/doc-reviewer.md:64, agents/prompts/compliance-verifier.md:230; tools/governance/src/rfc-reader.ts:8 | Authority: P24; P16
Finding: Guidance and SUPPLEMENT_KINDS still say six closed kinds, so an
agent could flag a valid -held.md as a violation. Plan step 5 schedules the
guidance update outside this pull request.
Evidence: RFC-9 reads "in the six kinds"; SUPPLEMENT_KINDS holds six names.
Resolution condition: The #525 implementation updates these sources and runs
npm run agents:sync, or a tracked issue defers it.
```

```text
[R1-OBS-03] Pass 2 | rfcs/0000-rfc-process.md:399 (Design, Tool boundaries); REQ-GOV-030 | Authority: P19; D2f16-035
Finding: For the RFC-0000 report of this round: RFC-0000 Design still says
"tools/governance/src/rfc-reader.ts (npm run rfc) stays unchanged", while
RFC-0040 v1.15 narrows that clause. RFC-0000 v1.14's Versions entry and
held-findings paragraph never mention the narrowing, so an agent reading
RFC-0000 alone gets the old contract.
Evidence: RFC-0000:399; RFC-0040:30-32, :151.
Resolution condition: RFC-0000 Tool boundaries (and its v1.14 entry) names
RFC-0040 REQ-GOV-095 as the exception.
```

```text
[R1-OBS-04] Pass 2 | rfcs/0000-rfc-process.md:479-485 (Hostile-input bounds), :731-746 (## Security and privacy) | Authority: RFC-0000 REQ-GOV-032, REQ-GOV-033, REQ-GOV-035; P10
Finding: For the RFC-0000 report of this round: the hostile-input bounds
cover only the reads of REQ-GOV-032 and 033, not the held files, applied
files and merge-base held blobs REQ-GOV-035 adds; the security table still
lists "five untrusted inputs"; and HELD-TEMPLATE.md has neither merge-base
template authority nor a compliance gate, so a pull request could weaken
the template that judges its own rows. REQ-GOV-095 restates 1,048,576
bytes instead of citing the bound.
Evidence: RFC-0000:481-483 and :731, :741 (RRR-TEMPLATE.md only).
Resolution condition: RFC-0000 extends the bounds and security table to held
and applied files and HELD-TEMPLATE.md, or a tracked issue records the gap;
REQ-GOV-095 cites the bound.
```

```text
[R1-OBS-05] Pass 1 | docs/engineering/reviews/HELD-TEMPLATE.md:67-74; RFC-0000 REQ-GOV-035 | Authority: D2f16-035; P19
Finding: D2f16-035's failure clause fails an amendment that lands "while a
row of that RFC stays pending or its held file stays in place"; the template
keeps the held file when the same pull request adds and names rows. The
reading is sound (equivalent to moving the file and starting a new one, and
D2f16-036 round-3 leftovers need a home), but it is a reading, not the text.
Evidence: HELD-TEMPLATE "The held file keeps only the rows the same pull
request names on Held added:".
Resolution condition: The session commander records the reading in a D* row,
or RFC-0000 states it as an interpretation for review.
```

```text
[R1-OBS-06] Pass 1 | issue #525 body | Authority: P16; D2f16-035
Finding: #525's Problem still describes superseded D2f16-031 (rows "deleted
by the pull request that applies it") and its specification list names no
RFC-0040 rows.
Evidence: #525 body; its later comment records the change but the body does
not.
Resolution condition: #525 reflects D2f16-035 and lists REQ-GOV-095 and 096.
```

```text
[R1-OBS-07] Pass 2 | tools/governance/src/governance-sync.ts:671-692 | Authority: engineering
Finding: REQ-GOV-096 adds an orphan check for held files only; a supplement
of the six existing kinds whose stem matches no RFC is still dropped
silently.
Evidence: The byStem map is never read back for stems with no RFC.
Resolution condition: Deferred to an issue, or Answered.
```

## REV-0040-04: Disposition Ledger

None (Round 1)

## REV-0040-05: Verification evidence

- `git rev-parse HEAD` in the worktree printed the pinned commit
  `5936d04ea94382a505f94afd89a15ae0fc6fafcd7fa723cef202f995b486d5ab`;
  `origin/main` resolved to
  `a11a21677186c53762ad22c5cadf01f8d723511636b8c94b5540810311d59a24`.
- `git diff --stat origin/main..5936d04e` listed 15 files;
  `git diff origin/main..5936d04e` over the RFC, supplement, template,
  index and feature files was read in full.
- `git grep` at `5936d04e` over `docs/decisions.md` found `D2f16-032`
  (line 493), `D2f16-035` (line 496) and `D2f16-036` (line 497); Pass 0
  confirmed `D40ff-008` (line 211). Every `D*` ID cited in the changed
  RFC-0040 text is present (`REQ-GOV-034`).
- `git grep` at `5936d04e` confirmed test plan line 36 ("all 30
  requirements"), RFC-0040 line 536 ("The full closed exemption set") and
  lines 549 to 551 (offline links still checked under
  `docs/engineering/reviews/**`), and RFC-0000 line 399 ("stays
  unchanged"). `HELD-TEMPLATE.md` line 21 was read on disk.
- Pass 4 ran, read-only: `npm run governance:sync -- --check` exit `0`
  (4 outputs; advisory: `active-decisions.md` 209,005 bytes, over the
  204,800-byte threshold); `npm run trace -- --check` exit `0`
  (`REQ-GOV-035`, `095` and `096` untested, as expected before tests);
  `npm run agents:sync -- --check` clean (soft-budget warning: the
  `rfc-reviewer` profile at 362,603 characters against 360,000, recorded
  under `D2f16-048`); `npm run check:refs` over the three changed RFC-0040
  files 0 blocking (6 shorthand warnings on untouched `docs/features.json`
  lines). `git status --short` printed nothing afterwards.
- Issue `#525` was read with `npm run issue:view -- 525`.
- The report was written at its assigned path, and no other repository file
  was changed. It was then checked with `npm run check:review` on this path.
