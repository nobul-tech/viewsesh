---
rfc: "0036"
status: Proposed
created: "2026-12-19"
version: "1.3"
target:
  - v0.0
description: "Local RFC reader CLI providing compact headers, addressable section and requirement slices, JSON output and supplement guards."
authors:
  - "mission 0471-rfc-reader"
  - "v1.1 by mission M8326-011-rfc0036-reader-v2"
requires:
  - "0000"
  - "0008"
supersedes: []
superseded_by: []
---

# RFC-0036: Reading RFCs without the change log

Versions:

- v1.3 (2026-12-28, mission M1062-005-accept-rfcs-0040-0041-0042) updates
  `RFC-0040` references from `Proposed` to `Accepted` (`D1062-002`; zero
  normative behavior changes) and archives `v1.0` in
  `0036-rfc-reader-history.md` (`REQ-GOV-016`).
- v1.2 (2026-12-27, mission M2ffd-006-rfc0040-governance-lifecycle) preserves
  passing `REQ-RDR-006` (`F-RDR-002`, live `FIG-`/`EX-`/`REF-`/`TP-` matching
  per `P8`) while linking Proposed `RFC-0040` (`REQ-GOV-064`, `REQ-GOV-070`,
  `D2ffd-004`) for `#424`'s cutover to canonical `TC-` (`RFC-0000 REQ-GOV-018`),
  YAML frontmatter header compaction, `--list`/`--query` over
  `docs/engineering/rfc-index.json` and the `tools/trace/` ->
  `tools/governance/` workspace rename.
- v1.1 (2026-12-21, mission M8326-011-rfc0036-reader-v2) specifies `npm run rfc`
  v2 lossless addressable slicing (`--toc`, `--section`, `--req`, `--reqs` with
  `--active`, `--range`, `--lines`, `--json`, `--root`, multi-RFC queries),
  native awareness of all six D8326-004 and D8326-010 companion supplement kinds
  and permanent H2 IDs (`FIG-`, `EX-`, `REF-`, `TP-`), resilient `Versions:`
  archive-pointer parsing, and the automated zero-`REQ-*` supplement table guard
  in `tools/trace/` (`REQ-RDR-006` to `REQ-RDR-013`, D8326-003, D8326-005).
- Older versions (v1.0): see
  [version history](../docs/engineering/rfcs/0036-rfc-reader-history.md#versions).

## Summary

Read RFCs and companion supplements losslessly via compact headers, addressable
slices, JSON output, and a zero-REQ supplement table guard.

## Motivation

RFC-0008 originally had 791 lines before Summary (S1), and even after D8326-004
and D8326-010 cap inline `Versions:` at three entries and move bulky
non-normative material to `docs/engineering/rfcs/`, full RFC bodies still span
hundreds of kilobytes (S2). Readers working on a single section or requirement
can retrieve exact verbatim slices while keeping full wording, dependencies and
proof tags. Use `--full` whenever an assignment requires the complete file,
including for adoption history and precedence
([D2432-001 and D2432-003](../docs/decisions.md)).

## Requirements

| ID | Requirement (EARS) |
| --- | --- |
| REQ-RDR-001 | When given a numbered RFC, the reader shall print its title, status, populated supersession fields, latest listed version and a header recovery hint with the original Summary line number, followed by every byte from the Summary heading to EOF. [example] [environment] |
| REQ-RDR-002 | When given `--header` or `--full`, the reader shall print the exact bytes before Summary or the entire source respectively. [example] [environment] |
| REQ-RDR-003 | If the reader cannot recognize the header safely, then it shall return the entire file for the default view and report the fallback on stderr. [example] [environment] |
| REQ-RDR-004 | If arguments are invalid, a file is missing, ambiguous or unreadable, or a requested header boundary is missing, then the reader shall exit nonzero with empty stdout and recovery guidance on stderr. [example] [environment] |
| REQ-RDR-005 | When a downstream reader closes the pipe early and a write to stdout returns `EPIPE`, the reader shall exit zero without reporting the pipe error. [example] [environment] |
| REQ-RDR-006 | When given `--toc` for one or more RFCs, the reader shall print each heading (`H1` to `H4`) with its 1-based start line, line count and character count, together with any companion supplements under `docs/engineering/rfcs/<NNNN>-<slug>-<kind>.md` (`diagrams`, `examples`, `reference`, `rollout`, `history`, `test-plan`) and their permanent H2 IDs (`FIG-`, `EX-`, `REF-`, `TP-`, with `#424` cutover to canonical `TC-` per `RFC-0000 REQ-GOV-018` specified in Design and Accepted `RFC-0040 REQ-GOV-064`). [example] [environment] |
| REQ-RDR-007 | When given one or more `--section <query>` flags, the reader shall match headings case-insensitively by heading text, GitHub anchor slug or permanent supplement H2 ID across the target RFC and its companion supplements, print each matched section verbatim through its child subsections, and exit nonzero with candidate headings on stderr when a query is missing or ambiguous. [example] [environment] |
| REQ-RDR-008 | When given `--req <ID[,ID...]>` (with or without an RFC number) or `--reqs` (optionally with `--active`), the reader shall print the verbatim requirement table rows with their governing section heading and 1-based line number, omit `Superseded by` rows under `--active` with a count of omitted rows, and exit nonzero with recovery guidance when a requested ID is absent. [example] [environment] |
| REQ-RDR-009 | When given `--range <start>:<end>`, the reader shall print lines `start` through `end` (1-based inclusive) verbatim from the target RFC, and when given `--lines` alongside any text view, prefix each emitted line with its original 1-based source line number (`L<n>:` followed by a space), exiting nonzero with recovery guidance on stderr on malformed or out-of-bounds ranges. [example] [environment] |
| REQ-RDR-010 | When given `--json`, the reader shall emit a single deterministic UTF-8 JSON object (`schemaVersion: 1`) containing per-target file path, line count, character count, companion supplements and verbatim slices (`kind`, `file`, `heading`, `startLine`, `endLine`, `chars`, `text`) with no extra prose on stdout. [example] [environment] |
| REQ-RDR-011 | When invoked from any working directory or with `--root <dir>`, the reader shall resolve `--root` explicitly (or `cwd` when `rfcs/` exists there, falling back to the repository root from `import.meta.dirname`) and accept multiple distinct RFC numbers while rejecting duplicate RFC arguments with recovery guidance. [example] [environment] |
| REQ-RDR-012 | When an RFC `Versions:` block ends with one canonical archive pointer (`- Older versions (...):` or `- v<oldest> to v<cutoff>:`, with optional 2-space continuation lines linking to `../docs/engineering/rfcs/<NNNN>-<slug>-history.md`), the reader shall compact the header safely, while triggering the REQ-RDR-003 fallback for misplaced, duplicate or arbitrary non-version bullets. [example] [environment] |
| REQ-RDR-013 | When `npm run trace` or `npm run trace -- --check` scans `docs/engineering/rfcs/*.md`, if any companion supplement contains a normative requirement table (`\| ID \| Requirement ... \|`) or a table row whose first cell is a `REQ-<AREA>-<NNN>` identifier outside fenced code blocks, then `trace` shall exit nonzero with a `REQ-RDR-013` finding naming the file, line and recovery action while ignoring prose mentions, fenced blocks and non-first-column citations. [example] [environment] |

## Design

### CLI surface and root resolution

Keep the `package.json` script name `"rfc"` (`npm run --silent rfc -- ...`).
Accept one or more distinct RFC identifiers (`[RFC-]<1-4 digits>`), or zero RFC
identifiers when `--req <ID[,ID...]>` searches across all RFCs. Reject duplicate
RFC numbers, conflicting mutually exclusive modes (`--header`, `--full`,
`--toc`, `--section`, `--req`, `--reqs`, `--range`), or `--active` without
`--reqs` with nonzero exit, empty stdout and actionable stderr (`REQ-RDR-004`,
`REQ-RDR-011`). Use `--help` for syntax. Treat `EPIPE` on stdout as a clean stop
(`REQ-RDR-005`).

Resolve the repository root in order: explicit `--root <dir>` when passed;
otherwise `process.cwd()` when `rfcs/` exists there (preserving permission
errors when `cwd` is unreadable); otherwise the repository root resolved from
`import.meta.dirname` (`REQ-RDR-011`).

### Header compaction and archive pointers

The header ends just before the first level-two heading outside fences and HTML
comments, which must be `## Summary`. Only `--header` requires this boundary.
Preserve line endings and the final newline state (`REQ-RDR-002`).

The default view shortens recognized headers (`REQ-RDR-001`). Recognize the
template fields (`Status`, `Created`, `Authors` with plain continuations,
optional `Supersedes` and `Superseded by`) and the `Versions:` list (including
parenthetical introductions and blank lines between version entries). Accept
one optional trailing archive pointer bullet in either canonical form
(`REQ-RDR-012`):

- `- Older versions (v<oldest>[–|-| to ]v<cutoff>): ...` or `(v<oldest>): ...`
- `- v<oldest> to v<cutoff>: ...`

Join 2-space indented continuation lines before validating that the trailing
pointer links to `../docs/engineering/rfcs/<NNNN>-<slug>-history.md` (with an
optional `#fragment`). Unfamiliar fields, stray prose, misplaced or duplicate
archive pointers, or arbitrary non-version bullets trigger the `REQ-RDR-003`
fallback.

### Addressable slices and companion supplements

Discover companion supplements for `rfcs/<NNNN>-<slug>.md` at
`docs/engineering/rfcs/<NNNN>-<slug>-<kind>.md` where `<kind>` is one of the six
closed D8326-004 and D8326-010 kinds: `diagrams`, `examples`, `reference`,
`rollout`, `history`, `test-plan`. `#424` implementation under Accepted
[RFC-0040](0040-governance-lifecycle.md) (`REQ-GOV-064`, `REQ-GOV-070`,
`D2ffd-004`, `D1062-002`, S3) renames `tools/trace/` to `tools/governance/`,
switches `PERMANENT_ID_RE` from legacy `TP-` to canonical `TC-`
(`/^((?:FIG|EX|REF|TC)-\d{4}-\d{2})\b/`, matching `RFC-0000 REQ-GOV-018`),
adds YAML frontmatter compaction for default headers and adds `--list` and
`--query` over `docs/engineering/rfc-index.json` while keeping `REQ-RDR-001` to
`013` passing (`F-RDR-001`, `F-RDR-002`).

- `--toc`: emit `H1` to `H4` headings outside fenced code blocks with 1-based
  start line, line count and character count, plus a `Supplements` listing of
  each companion file and its permanent H2 IDs (`REQ-RDR-006`).
- `--section <query>` (repeatable): match headings case-insensitively by exact
  heading text, GitHub anchor slug, or permanent H2 ID across the RFC and its
  supplements. Emit each matched section verbatim from its heading line through
  its child subsections. Exit nonzero with matching candidates on stderr when
  absent or ambiguous (`REQ-RDR-007`).
- `--req <ID[,ID...]>` (repeatable) and `--reqs [--active]`: scan normative
  requirement tables outside fenced code blocks. Emit verbatim table rows with
  governing section heading and 1-based line number. Under `--active`, skip rows
  whose requirement cell starts with `Superseded by` and report the omitted
  count (`REQ-RDR-008`).
- `--range <start>:<end>` and `--lines`: slice 1-based inclusive line ranges
  verbatim, and optionally prefix each emitted line in text views with
  `L<n>:` and a space (`REQ-RDR-009`).
- `--json`: emit deterministic UTF-8 JSON (`schemaVersion: 1`) with `targets`
  (`rfc`, `file`, `lineCount`, `charCount`, `supplements`) and `slices`
  (`kind`, `file`, `heading`, `startLine`, `endLine`, `chars`, `text`) using
  POSIX-relative paths (`REQ-RDR-010`).

### Zero-REQ supplement table guard

To enforce the non-normative boundary of D8326-004 and D8326-010,
`tools/trace/src/trace.ts` (renamed to `tools/governance/src/trace.ts` in `#424`
under Accepted [RFC-0040](0040-governance-lifecycle.md) `REQ-GOV-070`) scans
every `*.md` file in `docs/engineering/rfcs/` outside fenced code blocks during
`npm run trace` and `npm run trace -- --check`. Any normative requirement table
header (`| ID | Requirement ... |` followed by a separator row) or any table row
whose first cell matches `REQ-<AREA>-<NNN>` produces a `REQ-RDR-013` finding
naming the file, 1-based line number and action to move the normative row into
the owning RFC. Prose mentions, fenced diagrams and non-first-column reference
citations stay allowed (`REQ-RDR-013`).

## Alternatives

A generated synopsis helps select RFCs but loses original wording. Bijective
whitespace compaction saves under 3% while hurting readability, and custom
abbreviation dictionaries degrade language-model tokenization (S2). Moving
non-normative material to `docs/engineering/rfcs/` under D8326-004 and
D8326-010 paired with lossless addressable slicing delivers 94% to 97% token
reduction on targeted reads with 100% verbatim fidelity (S2).

## Security and privacy

Read local RFCs and companion supplements under the resolved repository root.
Keep source files and reading receipts unchanged.

## Test plan

Run the CLI as a separate process and compare compact bodies (`REQ-RDR-001`),
`--header` and `--full` (`REQ-RDR-002`), fallback (`REQ-RDR-003`), error paths
(`REQ-RDR-004`) and `EPIPE` handling (`REQ-RDR-005`) against source bytes.
Verify `--toc` and all six supplement kinds with permanent H2 IDs
(`REQ-RDR-006`), repeatable `--section` matching and ambiguity failures
(`REQ-RDR-007`), cross-RFC `--req` and `--reqs --active` (`REQ-RDR-008`),
`--range` and `--lines` (`REQ-RDR-009`), deterministic `--json` envelopes
(`REQ-RDR-010`), `--root` and multi-RFC queries with duplicate rejection
(`REQ-RDR-011`), both `Versions:` archive-pointer forms plus misplaced and
duplicate rejection (`REQ-RDR-012`), and the `tools/trace/` (`#424`:
`tools/governance/`) zero-`REQ-*` supplement guard with positive and negative
controls (`REQ-RDR-013`).

## Unresolved questions

None.

## Supplements

- [0036-rfc-reader-history.md](../docs/engineering/rfcs/0036-rfc-reader-history.md):
  archived `Versions:` entries (`v1.0`, `REQ-GOV-016`).

## Sources

- S1: `rfcs/0008-repository-build-release.md` at `257a7795`.
- S2: Commander decisions D8326-003, D8326-004, D8326-005 and D8326-010
  (`docs/decisions.md` at `315e94bf`).
- S3: `docs/decisions.md` v1.78 (`9ae8974d` plus `D1062-002`, listing
  `D2ffd-004` and `D1062-002`).
