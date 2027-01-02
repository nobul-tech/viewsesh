# RFC Review Report Template (`RRR-TEMPLATE`)

Canonical single-source schema for persisted `rfc-reviewer` reports (`P17`,
`D8efc-002`, `D1062-001`, [RFC-0000](../../../rfcs/0000-rfc-process.md)
`REQ-GOV-030` to `033`). Specifications, prompts, skills, hooks and linters
reference this file rather than duplicating format definitions.
`tools/repo-check/src/review-reports.ts` (`npm run check:review`,
`npm run audit:reviews`) reads the required `REV-<NNNN>-<NN>` H2 headings
directly from the one four-backtick `markdown` fence under
[Report skeleton](#report-skeleton).

## Filename and location

Persist every `rfc-reviewer` run that resolves its target RFC under
`docs/engineering/reviews/rfcs/` using UTC hour and minute without numeric
collision suffixes:

```text
docs/engineering/reviews/rfcs/<NNNN>-<slug>-review-v<M.N>-<YYYY>-<MM>-<DD>-<HH>-<MM>.md
```

- `<NNNN>`: four-digit RFC number matching `rfcs/<NNNN>-<slug>.md`.
- `<slug>`: lowercase ASCII slug (`[a-z0-9-]+`) matching the RFC file.
- `v<M.N>`: reviewed RFC version (`<major>.<minor>`).
- `<YYYY>-<MM>-<DD>-<HH>-<MM>`: valid UTC calendar date (`MM` `01`–`12`, valid
  day for that month/year) and 24-hour UTC time (`HH` `00`–`23`, `MM`
  `00`–`59`).

A report path is written once, at a UTC minute whose path holds no file.
Repair in place only the current round's uncommitted reports, within the two
edits step 4 of the [workflow](#persistence-and-validation-workflow) allows,
and leave committed and earlier-round reports as committed
([RFC-0000](../../../rfcs/0000-rfc-process.md#report-immutability)).
`rfcs/` also holds applied held files, named and checked as
[HELD-TEMPLATE.md](HELD-TEMPLATE.md) states (`REQ-GOV-035`).

## Non-normative header and boundaries

Every persisted RFC review report opens with this exact three-line
non-normative header, followed by `## REV-<NNNN>-<NN>: <Title>` sections
whose `<NNNN>` matches the filename and whose numbers, titles and order equal
the skeleton's. The H1 `(v<M.N>)` and the `<NNNN>-<slug>` of the `Review of:`
link equal those of the filename, every other H2 outside a code fence is a
defect, every code fence closes, and outside code fences a report holds no
line with the HTML comment opener `<!--` at any position, no HTML block (a
line whose first non-space characters are `<` and a letter, `/`, `!` or `?`)
and no setext heading (a line of only `=` or only `-`, apart from leading or
trailing spaces or tabs, under a non-blank line):

1. `# RFC-<NNNN> Review: <Title> (v<M.N>)`
2. `- Review of: [RFC-<NNNN>](../../../../rfcs/<NNNN>-<slug>.md)`
3. `- Normative status: Non-normative review record (requirements live
   exclusively in RFC-<NNNN>)` (may wrap at 80 characters per `MD013`)

A code fence here is the one the checker scans, line by line, without
tracking list items or block quotes; a line ends at a line feed or at a
carriage return and line feed. Outside a fence, a line of up to three
spaces, then a run of three or more backticks or of three or more tildes,
then any or no text opens one. A backtick run followed by text that holds a
backtick opens nothing, and neither does a run followed by text that holds a
carriage return or a U+2028 or U+2029 separator. Inside a fence, the next
line of up to three spaces, then a run of the opening character at least as
long as the opening run, then only spaces or tabs closes it. Open each fence
of a report at the start of a line, outside list items and block quotes.

Keep every review report strictly non-normative: omit normative
`REQ-<AREA>-<NNN>` requirement tables and first-column `REQ-*` table rows
outside fenced code blocks (matching `RFC-0000` `REQ-GOV-019`). Keep all
fields `P11`-sanitized (repo-relative POSIX paths, commit SHAs, permanent IDs
and sanitized summaries only; zero local home paths, personal emails or raw
transcript content).

## Report skeleton

`tools/repo-check/src/review-reports.ts` reads every
`## REV-<NNNN>-<NN>: <Title>` line from the fenced `markdown` block below as
the authoritative list of required sections. Keep exactly one four-backtick
`markdown` fence under this heading, closed, with section numbers that start
at `01`, rise by one and appear once each; any other shape stops the linter
with exit `2`. A change to a skeleton H2 applies to every committed report,
so the same pull request migrates their headings and those of the fixture
reports in tests that load this template.

````markdown
# RFC-<NNNN> Review: <Title> (v<M.N>)

- Review of: [RFC-<NNNN>](../../../../rfcs/<NNNN>-<slug>.md)
- Normative status: Non-normative review record (requirements live exclusively
  in RFC-<NNNN>)

## REV-<NNNN>-01: Round summary and verdict

```text
VERDICT: pass | fail | needs-author
TARGET: <PR number, commit range/SHA, or rfcs/NNNN-*.md paths>
ROUND: <positive integer>
PASSES: 0, 1, 2, 3, 4
SUBAGENTS: <n dispatched, n completed | sequential-fallback>
OBJECTIONS: <non-negative integer>
CORRECTIONS: <non-negative integer>
RISKS: <total> (<resolved> resolved, <unresolved> unresolved)
RECOMMENDATIONS: <total> (<resolved> resolved, <unresolved> unresolved)
UNRESOLVED-FEEDBACK: <unresolved(RISKS) + unresolved(RECOMMENDATIONS)>
DISPOSITION-LEDGER: complete | incomplete | none
BLOCKING: <single line of open OBJ/COR IDs and summaries> | none
EVIDENCE: <files, commit SHAs, sibling RFCs, D* IDs and checks inspected>
REPORT: <comma-separated docs/engineering/reviews/rfcs/... paths of this round>
```

## REV-<NNNN>-02: Subagent dispatch and consolidation

Record the pinned commit SHA, pass worker dispatch and completion counts (or
`sequential-fallback` disclosure), duplicates merged, prose nits routed to
`doc-reviewer` and cross-pass trade-off resolutions.

## REV-<NNNN>-03: Consolidated findings

Group consolidated findings by pass (Pass 0 through Pass 4) using the
four-code finding format below, or write `None` when zero findings remain.

## REV-<NNNN>-04: Disposition Ledger

On Round 1, write `None (Round 1)`. On Round 2+, include the complete
`ID | Code | Disposition | Evidence` audit table verifying every prior-round
finding directly on disk; for an RFC that entered the pull request after
Round 1, state that it has no earlier round.

## REV-<NNNN>-05: Verification evidence

Record sanitized commands run, files inspected, commit SHAs verified and check
results (`P11` clean).
````

## Verdict block grammar (14 fields)

A verdict block is fourteen consecutive lines (bare or in a `text` code
fence) with zero placeholder values: a value that is empty, is only `TBD`,
`TODO`, `N/A`, `NA`, dashes or three or more dots in any letter case, holds
an angle-bracket template such as `<path>`, or holds a free-standing
ellipsis. It appears in two places:

- **Per-round block:** `## REV-<NNNN>-01` of every persisted report holds
  that round's block for that RFC, as the section's only block: exactly one
  line of the section starts with `VERDICT:`, lines inside code fences
  included. Its verdict may be `pass`, `fail` or
  `needs-author`, its counts are that RFC's, and its `REPORT:` names every
  report of the round, its own path included.
- **Pull request block:** `## RFC review` in the pull request body holds
  exactly one block: the combined passing block for the round in which every
  reviewed RFC passed. A block there is a run of non-blank lines that a
  blank line, a fence line or a heading ends; within one run a repeated
  field takes its last value and a `VERDICT:` other than `pass` stays, so a
  blank line separates blocks.
  Its `REPORT:` names exactly one report per reviewed RFC, all from that
  round, and its `RISKS:` and `RECOMMENDATIONS:` figures are the sums over
  those reports. Reports of earlier, non-passing rounds stay committed and
  uncited.

A pull request that changes several RFCs runs one synchronized round per
round number over all of them
([RFC-0000](../../../rfcs/0000-rfc-process.md#synchronized-rounds)). A run
that halts before resolving its target RFC returns a `needs-author` block to
its caller with `REPORT: none` and persists no file. Eligible mechanical
edits to existing RFCs may instead record a single
`EXEMPT: mechanical — <reason>` line (`>= 5` non-placeholder characters) per
[RFC-0000](../../../rfcs/0000-rfc-process.md#rfc-review-contract).

| Field | Value grammar and cross-field invariants |
| --- | --- |
| `VERDICT:` | `pass`, `fail` or `needs-author` (PR CI requires `pass`) |
| `TARGET:` | Non-empty sanitized PR number, commit range/SHA or repo-relative `rfcs/NNNN-*.md` paths (`P11`) |
| `ROUND:` | Positive integer `>= 1` |
| `PASSES:` | Comma-separated ascending pass numbers from `0` to `4`; `VERDICT: pass` requires `0, 1, 2, 3, 4` |
| `SUBAGENTS:` | `<d> dispatched, <c> completed` (`d >= 1`, `c >= 0`) or `sequential-fallback`; `VERDICT: pass` requires `c === d` or `sequential-fallback` |
| `OBJECTIONS:` | Non-negative integer (`0` required on `VERDICT: pass`) |
| `CORRECTIONS:` | Non-negative integer (`0` required on `VERDICT: pass`) |
| `RISKS:` | `<total> (<resolved> resolved, <unresolved> unresolved)` with `resolved + unresolved === total` |
| `RECOMMENDATIONS:` | `<total> (<resolved> resolved, <unresolved> unresolved)` with `resolved + unresolved === total` |
| `UNRESOLVED-FEEDBACK:` | Non-negative integer equal to `unresolved(RISKS) + unresolved(RECOMMENDATIONS)` (`0` required on `VERDICT: pass`) |
| `DISPOSITION-LEDGER:` | `none`, `complete` or `incomplete`; on `VERDICT: pass`, Round `1` requires `none` and Round `>= 2` requires `complete` |
| `BLOCKING:` | `none` on `VERDICT: pass`, or single-line list of open `OBJ`/`COR` IDs and summaries |
| `EVIDENCE:` | Non-empty repo-relative paths, commit SHA(s), `D*` IDs and checks inspected (`P11` clean) |
| `REPORT:` | One to 64 comma-separated repo-relative paths under `docs/engineering/reviews/rfcs/` matching the filename grammar above, written with forward slashes (a backslash is a defect) and listed once each, naming every report of the round; in a pull request block each path is committed on the branch (`<head>` under `--range` or workspace `root` under `--files`), exactly one covers each reviewed RFC number, and each passes `npm run check:review` and the passing-report checks of [RFC-0000](../../../rfcs/0000-rfc-process.md#pull-request-gate) (`REQ-GOV-033`, `P11` clean); `none` solely in a `needs-author` block returned for an unresolved target |

## Four-code finding format

Assign every consolidated finding a stable origin ID
`R<origin-round>-<OBJ|COR|RISK|REC|OBS>-<NN>` using `01`-based per-category
numbering (`R1-OBJ-01`, `R1-COR-01`, `R1-RISK-01`, `R1-REC-01`,
`R1-OBS-01`), retaining that origin ID verbatim across follow-up rounds
while open (`REQ-GOV-022`; `REQ-GOV-035` adds `OBS`):

```text
[R<origin-round>-<OBJ|COR|RISK|REC|OBS>-<NN>] Pass <0..4> | <file>:<line or section> | Authority: <D*/P*/REQ-*/engineering>
Finding: <[ambiguity] | [ears] | [late-catch] prefix when applicable> <concrete defect, risk or recommendation>
Evidence: <exact line, arithmetic or contradiction>
Resolution condition: <observable condition that closes this item>
```

| Category | Code | Class | Allowed author dispositions |
| --- | --- | --- | --- |
| `Objection` | `OBJ` | Blocking | `Fixed` in RFC text, or `Ruled` citing Commander or Session Commander `D*` |
| `Correction` | `COR` | Blocking | `Fixed` in RFC text (factual, EARS, citation, ID or arithmetic error) |
| `Risk` | `RISK` | Mandatory disposition | `Fixed` with mitigation, or `Residual risk recorded` with owner and revisit trigger |
| `Recommendation` | `REC` | Mandatory disposition | `Fixed`, `Adopted`, `Answered` with written technical rationale (noting viable pivots in `## Alternatives`), or `Deferred` to a tracked `#NNN` issue or `## Unresolved questions` bullet |
| `Observation` | `OBS` | Non-blocking, on text outside the reviewed change, counted in no verdict field | `Fixed`, `Answered`, or `Deferred` to a tracked `#NNN` issue |

A finding of any class that a `REQ-GOV-023` ruling settles may instead be
`Ruled`, citing the ruling's `D*` ID (`D2f16-023`). A `RISK`, `REC` or `OBS`
whose fix is a text-only edit of its RFC's own files may instead be `Held`
in the RFC's held file ([HELD-TEMPLATE.md](HELD-TEMPLATE.md),
`REQ-GOV-035`). A held `RISK` or `REC` counts as resolved in `RISKS:` or
`RECOMMENDATIONS:` (`D2f16-036`); an `OBS` stays uncounted.

## Disposition Ledger schema

Between rounds, the RFC author answers every prior-round finding in a
`P11`-sanitized Markdown table (`REQ-GOV-024`), carried forward verbatim or
retained cumulatively until every ID closes:

| ID | Code | Disposition | Evidence |
| --- | --- | --- | --- |
| `R1-OBJ-01` | `OBJ` | `Fixed` | `<delta-sha>`, `<file>:<line>` |

Required `Evidence` by disposition:

- `Fixed`: delta commit SHA and exact `file:line`.
- `Ruled`: adopted `D*` decision ID.
- `Residual risk recorded`: responsible owner, revisit trigger and RFC section.
- `Deferred`: tracked issue `#NNN` or `## Unresolved questions` bullet.
- `Held`: the held file path and the row's `Key`.
- `Adopted`: updated RFC section.
- `Answered`: direct written technical rationale (plus `## Alternatives`
  pointer for viable pivots).

## Persistence and validation workflow

1. The calling session or mission assigns one report path per reviewed RFC
   for the round and passes every path of the round to each `rfc-reviewer`
   orchestrator.
2. Each orchestrator writes its completed report directly at its assigned
   path and changes no other file (`D8efc-002`, `RFC-0005` `REQ-HRN-183`). An
   orchestrator without a working file-write tool returns the full report
   text, stating in `REV-<NNNN>-05` that the calling session persists it, and
   the calling session writes that text unchanged at the assigned path.
3. The calling session dispatches a round from a clean tree
   (`git status --porcelain` prints nothing) or records that output at
   dispatch, with the object hash of each dirty file (for example
   `git hash-object`), and compares against it. Before staging a round's
   reports, it runs `git status --porcelain` and `git diff --stat` over the
   whole tree. A change is a difference from that dispatch record. It
   reverts any change other than the assigned report paths (a committed
   report with `git restore`), counts the run that made it as failed (every
   concurrent run when the source is unknown), lists the reverted paths in
   its hand-back, removes that run's report and any report left by a run
   that handed nothing back, and reruns the failed run once at a
   later-minute path; a second such failure for one RFC in a round holds
   the round for a ruling (`RFC-0000` `REQ-GOV-003`).
4. The calling session verifies each report with
   `npm run check:review -- <path>`. It edits an uncommitted report of the
   round only to make a repair that command names and that changes no
   finding, verdict or count (`D40ff-008`, `D1062-001`) or, after a path of
   the round is reassigned, to correct the `REPORT:` line so every report of
   the round names the final path set, and it lists each such edit in
   `REV-<NNNN>-05`. Any other defect, truncated content included, goes back
   to the reviewer for a rerun at a later-minute path: the calling session
   removes the defective uncommitted report, and the rerun counts against
   the one-rerun cap of step 3. Once their `REPORT:` sets agree, it commits
   the round's reports together and pushes.
5. Persisted reports are exempt from the per-file `## Doc review` listing
   (`RFC-0005` `REQ-HRN-185`); this template and
   [README.md](README.md) stay listed. Reports still pass `npm run lint:md`.
6. Once a round passes for every reviewed RFC, the calling session records
   the combined block with that round's paths in `REPORT:` under
   `## RFC review` (`REQ-GOV-033`).
7. `npm run audit:reviews` (inside `npm run check`) checks the layout of
   `docs/engineering/reviews/` and validates every report under `rfcs/`
   against this template and the applied held files there against
   [HELD-TEMPLATE.md](HELD-TEMPLATE.md).
