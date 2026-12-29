---
rfc: "0036"
status: Proposed
created: "2026-12-19"
version: "1.4"
target:
  - v0.0
description: "Local RFC reader CLI providing compact headers, addressable section and requirement slices, --list/--query index filtering, JSON output and supplement guards."
authors:
  - "mission 0471-rfc-reader"
  - "v1.1 by mission M8326-011-rfc0036-reader-v2"
requires:
  - "0000"
  - "0008"
  - "0040"
supersedes: []
superseded_by: []
---

# RFC-0036: Reading RFCs without the change log

Versions:

- v1.4 (2026-12-29, missions Mdc3a-002-rfcs-0036-0040-0041-cleanup and
  Mbc4f-001-slice-a-rfc0036-templates-plan) syncs the Proposed specification
  with shipped `#424` implementation in
  `tools/governance/src/{rfc-reader,trace}.ts` (`RFC-0040` `REQ-GOV-061`,
  `REQ-GOV-064`, `REQ-GOV-070`, `REQ-GOV-072`): cuts `REQ-RDR-006` over to
  canonical `TC-` permanent IDs (`RFC-0000 REQ-GOV-018`); aligns `REQ-RDR-001`
  (`Target`), `REQ-RDR-005` (`ENOTCONN`) and `REQ-RDR-010` (direct-read vs.
  catalog `--json`); documents YAML header compaction with version-bullet
  verification, `--list`/`--query` over `docs/engineering/rfc-index.json`,
  uniform `4 MiB` bounded `O_NOFOLLOW | O_NONBLOCK` descriptor reads, lazy
  supplement discovery, zero raw CLI echo on stderr, expanded `## Alternatives`,
  residual UX/TOCTOU risks and paired `REQ-GOV-029` test controls; and
  archives `v1.1` in `0036-rfc-reader-history.md` (`REQ-GOV-016`).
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
- Older versions (v1.0 to v1.1): see
  [version history](../docs/engineering/rfcs/0036-rfc-reader-history.md#versions).

## Summary

Read RFCs and companion supplements losslessly via compact headers, addressable
slices, `--list`/`--query` index filtering, deterministic JSON output, and a
zero-REQ supplement table guard.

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
| REQ-RDR-001 | When given a numbered RFC, the reader shall print its title, status, latest listed version, target releases (`- Target: <targets>` for YAML frontmatter RFCs), populated supersession fields and a header recovery hint with the original Summary line number, followed by every byte from the Summary heading to EOF. [example] [environment] |
| REQ-RDR-002 | When given `--header` or `--full`, the reader shall print the exact bytes before Summary or the entire source respectively. [example] [environment] |
| REQ-RDR-003 | If the reader cannot recognize the header safely, then it shall return the entire file for the default view and report the fallback on stderr. [example] [environment] |
| REQ-RDR-004 | If arguments are invalid, a file is missing, ambiguous or unreadable, or a requested header boundary is missing, then the reader shall exit nonzero with empty stdout and recovery guidance on stderr. [example] [environment] |
| REQ-RDR-005 | When a downstream reader closes stdout early and a write to stdout returns `EPIPE` or `ENOTCONN`, the reader shall exit zero with empty stderr without reporting the pipe error. [example] [environment] |
| REQ-RDR-006 | When given `--toc` for one or more RFCs, the reader shall print each heading (`H1` to `H4`) with its 1-based start line, line count and character count, together with any companion supplements under `docs/engineering/rfcs/<NNNN>-<slug>-<kind>.md` (`diagrams`, `examples`, `reference`, `rollout`, `history`, `test-plan`) and their permanent H2 IDs (`FIG-`, `EX-`, `REF-`, `TC-`, per `RFC-0000 REQ-GOV-018` and Accepted `RFC-0040 REQ-GOV-064`). [example] [environment] |
| REQ-RDR-007 | When given one or more `--section <query>` flags, the reader shall match headings case-insensitively by heading text, GitHub anchor slug or permanent supplement H2 ID across the target RFC and its companion supplements, print each matched section verbatim through its child subsections, and exit nonzero with candidate headings on stderr when a query is missing or ambiguous. [example] [environment] |
| REQ-RDR-008 | When given `--req <ID[,ID...]>` (with or without an RFC number) or `--reqs` (optionally with `--active`), the reader shall print the verbatim requirement table rows with their governing section heading and 1-based line number, omit `Superseded by` rows under `--active` with a count of omitted rows, and exit nonzero with recovery guidance when a requested ID is absent. [example] [environment] |
| REQ-RDR-009 | When given `--range <start>:<end>`, the reader shall print lines `start` through `end` (1-based inclusive) verbatim from the target RFC, and when given `--lines` alongside any text view, prefix each emitted line with its original 1-based source line number (`L<n>:` followed by a space), exiting nonzero with recovery guidance on stderr on malformed or out-of-bounds ranges. [example] [environment] |
| REQ-RDR-010 | When given `--json` in a direct RFC-reading mode (default, `--header`, `--full`, `--toc`, `--section`, `--req`, `--reqs` or `--range`), the reader shall emit a single deterministic UTF-8 JSON object (`schemaVersion: 1`) containing `targets` (per-target RFC ID, file path, line count, character count and companion supplements) and verbatim `slices` (`kind`, `file`, `heading`, `startLine`, `endLine`, `chars`, `text`) with no extra prose on stdout, while `--list --json` and `--query --json` emit the Accepted `RFC-0040 REQ-GOV-064` catalog envelope (`{ schemaVersion: 1, mode, filters, count, rfcs }`). [example] [environment] |
| REQ-RDR-011 | When invoked from any working directory or with `--root <dir>`, the reader shall resolve `--root` explicitly (or `cwd` when `rfcs/` exists there, falling back to the repository root from `import.meta.dirname`) and accept multiple distinct RFC numbers while rejecting duplicate RFC arguments with recovery guidance. [example] [environment] |
| REQ-RDR-012 | When an RFC `Versions:` block ends with one canonical archive pointer (`- Older versions (...):` or `- v<oldest> to v<cutoff>:`, with optional 2-space continuation lines linking to `../docs/engineering/rfcs/<NNNN>-<slug>-history.md`), the reader shall compact the header safely, while triggering the REQ-RDR-003 fallback for misplaced, duplicate or arbitrary non-version bullets. [example] [environment] |
| REQ-RDR-013 | When `npm run trace` or `npm run trace -- --check` scans `docs/engineering/rfcs/*.md`, if any companion supplement contains a normative requirement table (`\| ID \| Requirement ... \|`) or a table row whose first cell is a `REQ-<AREA>-<NNN>` identifier outside fenced code blocks, then `trace` shall exit nonzero with a `REQ-RDR-013` finding naming the file, line and recovery action while ignoring prose mentions, fenced blocks and non-first-column citations. [example] [environment] |

## Design

### CLI surface and root resolution

Keep the `package.json` script name `"rfc"`, backed by
`tools/governance/src/rfc-reader.ts` (`npm run --silent rfc -- ...`, relocated
under Accepted [RFC-0040](0040-governance-lifecycle.md) `REQ-GOV-070`). Accept
one or more distinct RFC identifiers (`[RFC-]<1-4 digits>`), or zero RFC
identifiers when `--req <ID[,ID...]>`, `--list` or `--query` runs across the
repository. Reject duplicate RFC numbers, conflicting mutually exclusive modes
(`--header`, `--full`, `--toc`, `--section`, `--req`, `--reqs`, `--range`,
`--list`, `--query`), positional RFC numbers or `--lines` with `--list` or
`--query`, query filter flags without `--query`, `--active` without `--reqs`,
or malformed `--req` identifiers (failing `/^REQ-[A-Z]+-\d+$/` after
uppercasing) with exit code `2`, empty stdout and actionable stderr
(`REQ-RDR-004`, `REQ-RDR-011`, `RFC-0040 REQ-GOV-064`). Exit code `3` reports
missing, ambiguous, unreadable, oversized (`> 4 MiB`), malformed-index or
path-containment failures. Use `--help` for syntax. Treat `EPIPE` and
`ENOTCONN` on stdout as a clean stop (`REQ-RDR-005`).

Resolve the repository root in order: explicit `--root <dir>` when passed;
otherwise `process.cwd()` when `rfcs/` exists there (`lstatSync`, preserving
permission errors when `cwd` is unreadable); otherwise the repository root
resolved from `import.meta.dirname` inside `tools/governance/src/`
(`REQ-RDR-011`), then canonicalize with `fs.realpathSync` before reading files
(`RFC-0040 REQ-GOV-064`).

### Header compaction and archive pointers

The header ends just before the first level-two heading outside fences and HTML
comments, which must be `## Summary`. Only `--header` requires this boundary.
Preserve line endings and the final newline state (`REQ-RDR-002`).

The default view shortens recognized headers (`REQ-RDR-001`). For strict YAML
frontmatter RFCs beginning at byte 0 with `---` (`RFC-0040` `REQ-GOV-060`,
`REQ-GOV-061`, `REQ-GOV-064`), `compactYamlHeader` parses the block with
`tools/governance/src/frontmatter.ts`, checks filename-matching `rfc`, the H1
title `# RFC-<NNNN>: <title>`, and that `v<frontmatter.version>` matches the
leading `Versions:` bullet before printing:

- the H1 title, `- Status: <status>` (with `(<accepted_date>, <accepted_by>)`
  when present), `- Version: v<version>` and `- Target: <targets>`,
- `- Supersedes: RFC-...` and `- Superseded by: RFC-...` when populated, and
- the `## Summary` line number and `--header` recovery hint.

Legacy bullet-metadata headers (`Status`, `Created`, `Authors` with plain
continuations, optional `Supersedes` and `Superseded by`) remain recognized
alongside `Versions:` lists (including parenthetical introductions and blank
lines between entries) intentionally for reading pre-`#424` historical Git
checkouts and legacy test fixtures, while live repository validation in
`npm run governance:sync` enforces strict YAML-only frontmatter
([RFC-0040](0040-governance-lifecycle.md) Rollout Milestone 3). Accept one
optional trailing archive pointer bullet in either canonical form
(`REQ-RDR-012`):

- `- Older versions (v<oldest>[–|-| to ]v<cutoff>): ...` or `(v<oldest>): ...`
- `- v<oldest> to v<cutoff>: ...`

Join 2-space indented continuation lines before validating that the trailing
pointer links to `../docs/engineering/rfcs/<NNNN>-<slug>-history.md` (with an
optional `#fragment`). Malformed YAML frontmatter, version-bullet divergence
(`v<frontmatter.version>` differing from the leading `Versions:` entry),
unfamiliar fields, stray prose, misplaced or duplicate archive pointers, or
arbitrary non-version bullets trigger the `REQ-RDR-003` full-file fallback with
a stderr notice.

### Addressable slices and companion supplements

Discover companion supplements for `rfcs/<NNNN>-<slug>.md` at
`docs/engineering/rfcs/<NNNN>-<slug>-<kind>.md` where `<kind>` is one of the
six closed D8326-004 and D8326-010 kinds: `diagrams`, `examples`, `reference`,
`rollout`, `history`, `test-plan`. Plain-text non-supplement modes (default,
`--header`, `--full`, `--range`, `--req`, `--reqs`) skip supplement discovery
completely; `--toc` and `--section` (plus `--json` outside `--req`) load
supplements eagerly, and `--req --json` hydrates supplements lazily only for
matched targets (`RFC-0040 REQ-GOV-064`). `tools/governance/src/rfc-reader.ts`
(`RFC-0040` `REQ-GOV-064`, `REQ-GOV-070`, `D2ffd-004`, `D1062-002`, S3)
matches canonical permanent H2 IDs via `PERMANENT_ID_RE`
(`/^((?:FIG|EX|REF|TC)-\d{4}-\d{2})\b/`, matching `RFC-0000 REQ-GOV-018`) and
retires legacy `TP-` prefix matching while keeping `REQ-RDR-001` to `013`
passing (`F-RDR-001`, `F-RDR-002`). Both heading and requirement scanners skip
YAML frontmatter and fenced code blocks.

- `--toc`: emit `H1` to `H4` headings outside fenced code blocks with 1-based
  start line, line count and character count, plus a `Supplements` listing of
  each companion file and its permanent H2 IDs (`REQ-RDR-006`).
- `--section <query>` (repeatable): match headings case-insensitively by exact
  heading text, GitHub anchor slug, or permanent H2 ID across the RFC and its
  supplements. Emit each matched section verbatim from its heading line through
  its child subsections. Exit `3` with static diagnostics listing candidate
  headings from repository files on stderr when absent or ambiguous, omitting
  raw untrusted CLI query tokens (`REQ-RDR-007`, `RFC-0040 REQ-GOV-064`).
- `--req <ID[,ID...]>` (repeatable) and `--reqs [--active]`: validate every
  `--req` token against `/^REQ-[A-Z]+-\d+$/` after uppercasing (exit `2` with
  static syntax guidance when invalid), then scan normative requirement tables
  outside fenced code blocks. Emit verbatim table rows with governing section
  heading and 1-based line number. Under `--active`, skip rows whose
  requirement cell starts with `Superseded by` and report the omitted count
  (`REQ-RDR-008`, `RFC-0040 REQ-GOV-064`).
- `--range <start>:<end>` and `--lines`: slice 1-based inclusive line ranges
  verbatim, and optionally prefix each emitted line in text views with
  `L<n>:` and a space (`REQ-RDR-009`).
- `--json`: in direct RFC-reading modes, emit deterministic UTF-8 JSON
  (`schemaVersion: 1`) with `targets` (`rfc`, `file`, `lineCount`, `charCount`,
  `supplements`) and `slices` (`kind`, `file`, `heading`, `startLine`,
  `endLine`, `chars`, `text`) using POSIX-relative paths (`REQ-RDR-010`);
  `--list --json` and `--query --json` emit the catalog envelope below
  (`RFC-0040 REQ-GOV-064`).

### Index listing and filtered queries

In addition to direct RFC reads, `tools/governance/src/rfc-reader.ts` exposes
two read-only catalog views backed by `docs/engineering/rfc-index.json`
(`RFC-0040` `REQ-GOV-064`, `REQ-GOV-072`, `P5`):

- `--list [--json]`: load `docs/engineering/rfc-index.json` (`schemaVersion: 1`,
  at most `4 MiB`) and emit every indexed RFC ordered by ascending integer RFC
  number.
- `--query [--json]`: filter indexed RFCs with exact, case-sensitive literal
  comparisons (never compiling user-supplied regular expressions) across five
  repeatable flags accepted as `--flag value` or `--flag=value`:
  `--status <val>`, `--req-area <AREA>` (matching `requirements_by_domain`
  keys), `--target <v0.x>`, `--decision <D*>` (matching `decisions` or
  `accepted_by`) and `--requires <NNNN>`. Distinct filter flags combine with
  logical AND; repeated occurrences of the same flag combine with logical OR.
- **Exact-case and 4-digit-padded value contract:** Every `--query` filter
  requires exact casing and formatting — pass title-cased statuses
  (`Accepted`, `Proposed`, `Implemented`, `Rejected`, `Superseded`), uppercase
  requirement areas (`GOV`, `HRN`, `BLD`), lowercase targets (`v0.0`, `v0.1`,
  `v0.2`), canonical `D<sid4>-<nnn>` decision IDs and 4-digit zero-padded RFC
  numbers (`0040`, never `40`). Unmatched filters exit `0` with empty text
  stdout (or `count: 0` under `--json`).
- Output format: text mode writes one pipe-delimited line per match
  (`RFC-<NNNN> | <status> | v<version> | <targets> | <title>`, or empty stdout
  when no RFC matches); `--json` writes deterministic JSON carrying top-level
  keys `count`, `filters` (`{}` for `--list`), `mode` (`"list"` or `"query"`),
  `rfcs` (full `rfc-index.json` entry objects) and `schemaVersion: 1`.
- **Residual UX risk (silent empty-match `--query` calls):** Because Accepted
  `RFC-0040` `REQ-GOV-064` mandates exact literal matching for `--query` — in
  contrast to case-insensitive `--section`/`--req` and unpadded positional RFC
  arguments (`40` -> `0040`) — a caller passing `--status accepted`,
  `--req-area gov`, `--target V0.0` or `--requires 40` receives an empty exit-0
  result indistinguishable from a legitimate zero-match query and could miss a
  governing RFC. Owner: `session commander`; compensating control: the exact
  callout above and `--help` examples; revisit trigger: if `RFC-0014`
  agent-eval logs record empty `--query` calls caused by casing or unpadded
  values, propose an `RFC-0040` amendment adding closed-enum validation or
  advisory stderr hints.

### Zero-REQ supplement table guard

To enforce the non-normative boundary of D8326-004 and D8326-010,
`tools/governance/src/trace.ts` (relocated alongside `rfc-reader.ts` into the
acyclic `@viewsesh/governance` workspace under Accepted
[RFC-0040](0040-governance-lifecycle.md) `REQ-GOV-070`) scans every `*.md` file
in `docs/engineering/rfcs/` outside fenced code blocks during `npm run trace`
and `npm run trace -- --check`. Any normative requirement table header
(`| ID | Requirement ... |` followed by a separator row) or any table row whose
first cell matches `REQ-<AREA>-<NNN>` produces a `REQ-RDR-013` finding naming
the file, 1-based line number and action to move the normative row into the
owning RFC. Prose mentions, fenced diagrams and non-first-column reference
citations stay allowed (`REQ-RDR-013`).

## Alternatives

- **Synopses, whitespace compaction or abbreviation dictionaries (v1.1):** A
  generated synopsis helps select RFCs but loses original wording. Bijective
  whitespace compaction saves under 3% while hurting readability, and custom
  abbreviation dictionaries degrade language-model tokenization (S2). Moving
  non-normative material to `docs/engineering/rfcs/` under D8326-004 and
  D8326-010 paired with lossless addressable slicing delivers 94% to 97% token
  reduction on targeted reads with 100% verbatim fidelity (S2).
- **Do Nothing for catalog queries (`jq` over `docs/engineering/rfc-index.json`
  or passive `docs/engineering/rfc-summary.md` vs. `--list`/`--query`):**
  Rejected (`RFC-0040`
  [Alternatives](0040-governance-lifecycle.md#alternatives), `REQ-GOV-064`,
  `P5`). Relying on ad-hoc `jq` commands breaks cross-OS portability where `jq`
  is absent on stock Windows 11, duplicates predicate logic across agents and
  bypasses the reader's `realpath`/symlink and `4 MiB` index guards; passive
  `rfc-summary.md` cannot filter by `requires`, `decision` or `target`.
- **Single-format YAML-only header compaction (retiring legacy bullet-header
  compaction immediately after `#424`):** Rejected for `rfc-reader.ts`. While
  `npm run governance:sync` enforces YAML-only on live tracked RFCs (`RFC-0040`
  Milestone 3), keeping the small legacy bullet-metadata branch in
  `compactHeader` lets developers and agents read pre-`#424` Git checkouts and
  existing legacy fixtures cleanly without breaking `REQ-RDR-001` or
  `REQ-RDR-012`.
- **Drawbacks and reversal triggers (owner: `session commander`):**
  Maintaining dual YAML + legacy compaction adds a second header branch;
  `--list`/`--query` couples catalog accuracy to `rfc-index.json` freshness
  (`npm run governance:sync`); and exact-case `--query` matching introduces
  empty-match friction for unpadded or wrong-case inputs. Reversal triggers:
  retire the legacy bullet-header branch in a follow-up PR if dual-parser
  maintenance causes `>= 2` regression bugs in 90 days or once no active
  maintenance branch predates `#424`; revisit `--query` ergonomics via an
  `RFC-0040` amendment if `RFC-0014` agent evaluations observe repeated silent
  empty-match queries from casing or unpadded RFC numbers.

## Security and privacy

Treat every local RFC, companion supplement, compiled index and CLI argument as
untrusted input (`P10`, `P11`, Accepted
[RFC-0040](0040-governance-lifecycle.md) `REQ-GOV-061`, `REQ-GOV-064`):

- **Containment, descriptor reads and uniform `4 MiB` bound:** Resolve
  `repoRoot` with `fs.realpathSync`, validate every traversed directory segment
  and leaf file (`rfcs/`, `docs/engineering/rfcs/`,
  `docs/engineering/rfc-index.json`) via `fs.lstatSync` plus `fs.realpathSync`
  containment checks, and read every RFC, companion supplement and index
  through `readBoundedSafeFile`: open with `O_RDONLY | O_NOFOLLOW | O_NONBLOCK`
  (where supported), verify `fs.fstatSync(fd).isFile()`, and read in bounded
  `64 KiB` `fs.readSync` chunks capped at `4 MiB` (`4,194,304` bytes), closing
  `fd` in `finally`. Reject intermediate or leaf symlinks, non-regular files,
  escaping paths, files exceeding `4 MiB`, invalid UTF-8/JSON or
  `schemaVersion !== 1` index entries with exit code `3`, empty stdout and
  repo-relative recovery stderr.
- **Lazy supplement discovery and literal queries:** Skip `discoverSupplements`
  completely in plain-text non-supplement modes (default, `--header`, `--full`,
  `--range`, `--req`, `--reqs`) and hydrate supplements lazily on
  `--req --json` only for matched targets, bounding memory on cross-RFC
  lookups. Evaluate `--query` predicates with literal string comparisons only
  (zero user-supplied `RegExp`).
- **Zero raw untrusted CLI echo on stderr (`REQ-GOV-064`, `P11`):** Validate
  every `--req` token strictly against `VALID_REQ_ID` (`/^REQ-[A-Z]+-\d+$/`)
  after uppercasing, exiting `2` with static usage stderr on invalid syntax and
  naming only validated canonical `REQ-*` IDs on lookup miss (exit `3`). On
  missing or ambiguous `--section` queries, exit `3` with static diagnostics
  listing candidate headings from repository files without echoing the raw
  untrusted query token. Strip `RFC-0007` `REQ-HRN-108` disallowed control, C1,
  zero-width and bidirectional code points (`stripDisallowedCodePoints`) across
  every stderr line and emit repo-relative paths only.
- **Read-only access:** Keep source files, indexes and reading receipts
  unchanged.
- **Residual TOCTOU risk:** Even with `O_NOFOLLOW | O_NONBLOCK` and
  `fstatSync(fd).isFile()`, a POSIX intermediate directory swap between
  `realpathSync` and `openSync` remains theoretically possible, and Windows
  lacks `O_NOFOLLOW` leaf protection in Node `fs.openSync`. Owner:
  `session commander`; compensating controls: `RFC-0004` same-user local
  checkout boundary and `RFC-0040` `REQ-GOV-080` `1 MiB` active text cap in
  `check:refs`/`audit:refs`; revisit trigger: Node.js adding Windows
  `O_NOFOLLOW` or `openat` support, or any future multi-tenant exposure of
  `rfc-reader.ts`.

## Test plan

Run `tools/governance/src/rfc-reader.ts` as an isolated child process across
`tools/governance/test/rfc-reader.test.ts`, `rfc-reader-v2.test.ts` and
`rfc-pipe.test.ts`, plus `trace-supplements.test.ts` for `REQ-RDR-013`,
cross-referenced with Accepted `RFC-0040`
[TC-0040-01](../docs/engineering/rfcs/0040-governance-lifecycle-test-plan.md#tc-0040-01)
and
[TC-0040-02](../docs/engineering/rfcs/0040-governance-lifecycle-test-plan.md#tc-0040-02)
(`REQ-GOV-029`). On Windows 11 without Developer Mode, symlink-rejection tests
use directory junctions (`fs.symlinkSync(..., 'junction')`, as in
`rfc-reader.test.ts`) or fall back to the repository's `RFC-0008` `REQ-BLD-080`
platform-skip helper recording OS and reason.

| Scope and positive control | Negative / boundary control (`REQ-GOV-029`) | Expected outcome | Proves |
| --- | --- | --- | --- |
| Compact YAML (`Status`, `Version`, `Target`, supersession, line number) and legacy headers; byte-exact `--header` and `--full` | Malformed YAML (`# comment`, unquoted `rfc: 0099`), diverged `version: "1.5"` vs. leading `- v1.4`, extra/mixed-ending legacy headers, or misplaced/duplicate `Versions:` archive pointers | Exit `0`, full unmodified source bytes on stdout, stderr fallback notice naming `RFC-<NNNN>` | `REQ-RDR-001`–`003`, `REQ-RDR-012`, `REQ-GOV-064` |
| Valid CLI flags, `--help`, `--root`, multi-RFC queries | Mode conflicts (`--list --full`, `--query --toc`, `--toc --reqs`), RFC/`--lines` with `--list`/`--query`, filter without `--query`, duplicate RFC (`42 RFC-0042`), unknown option (`--SYNTHETIC_BAD_FLAG_CANARY`), or invalid `--req` (path-like, email-like or `BAD_CANARY_TOKEN`) | Exit `2`, empty stdout, static `P11`-sanitized usage stderr (zero raw CLI echo, zero absolute paths) | `REQ-RDR-004`, `REQ-RDR-011`, `REQ-GOV-064` |
| Early stdout close raising `EPIPE` or simulated macOS `ENOTCONN` exits `0` with empty stderr (`rfc-pipe.test.ts`) | Non-pipe stdout write failure (read-only stdout descriptor or simulated `EIO`) | Exit `3` (nonzero), stderr naming write failure and `"Check the destination."` | `REQ-RDR-005` |
| `--toc` (text and `--json`) lists `H1`–`H4` headings and all six closed supplement kinds with `FIG-`/`EX-`/`REF-`/`TC-` IDs | Supplement with `## TC-0040-01 Environment verification` and retired `## TP-0040-01 Retired prefix heading`: `--toc` vs. `--section TP-0040-01` | `--toc` exits `0` excluding `TP-0040-01` from permanent H2 IDs (text and `--json`); `--section TP-0040-01` exits `3`, empty stdout, stderr listing repo candidate headings with zero raw query echo | `REQ-RDR-006`, `REQ-GOV-064` |
| Repeatable `--section` matches case-insensitive heading text, GitHub slug and permanent H2 ID verbatim | Missing path-like query or ambiguous mixed-case heading (`rElEaSe-NoTeS` matching duplicate `### Release Notes`) | Exit `3`, empty stdout, static stderr listing candidate headings from repo files (zero raw query echo, zero absolute paths) | `REQ-RDR-007`, `REQ-GOV-064` |
| Cross-RFC `--req`, `--reqs --active` omission count, `--range`/`--lines`, direct-read `--json` (`{ schemaVersion: 1, targets, slices }`) | Missing valid `REQ-<AREA>-<NNN>` ID or out-of-bounds `--range 1:9999`; `--active` without `--reqs` or malformed `--range` (`0:5`, `6:3`, `abc:5`) | Exit `3` with empty stdout naming the canonical missing ID or line bounds; exit `2` with empty stdout and format stderr for invalid flags/ranges | `REQ-RDR-008`–`010`, `REQ-GOV-064` |
| `--list` and `--query` literal AND/OR filtering, `{ schemaVersion: 1, mode, filters, count, rfcs }` `--json`, literal ReDoS input (`(a+)+$` -> exit `0`, `count: 0`) | Missing `docs/engineering/rfc-index.json`, invalid UTF-8/JSON, `schemaVersion: 2`, malformed entry, or `4,194,305`-byte (`> 4 MiB`) index | Exit `3`, empty stdout, recovery stderr directing `npm run governance:sync` or size reduction | `REQ-GOV-064`, `REQ-GOV-072` |
| Exact `4 MiB` (`4,194,304`-byte) RFC (`--full`) and supplement (`--toc`) succeed; plain-text non-supplement modes skip `discoverSupplements` | Leaf symlink RFC/supplement/index, intermediate symlink dir (`rfcs/`, `docs/engineering/`), non-regular file at `rfc-index.json`, or `4,194,305`-byte RFC or supplement | Exit `3`, empty stdout, `P11`-sanitized repo-relative stderr naming containment or `4 MiB` bound (zero absolute root/outside leaks) | `REQ-GOV-064` |
| Prose mentions, fenced blocks and non-first-column citations pass `trace -- --check` (`trace-supplements.test.ts`) | Normative `\| ID \| Requirement ... \|` table or first-column `REQ-<AREA>-<NNN>` row in `docs/engineering/rfcs/*.md` outside fences | Nonzero exit with `REQ-RDR-013` finding naming repo-relative file, 1-based line and move-to-RFC recovery action | `REQ-RDR-013`, `REQ-GOV-070` |

## Unresolved questions

None.

## Supplements

- [0036-rfc-reader-history.md](../docs/engineering/rfcs/0036-rfc-reader-history.md):
  archived `Versions:` entries (`v1.0` to `v1.1`, `REQ-GOV-016`).

## Sources

- S1: `rfcs/0008-repository-build-release.md` at `257a7795`.
- S2: Commander decisions D8326-003, D8326-004, D8326-005 and D8326-010
  (`docs/decisions.md` at `315e94bf`).
- S3: `docs/decisions.md` v1.78 (`9ae8974d` plus `D1062-002`, listing
  `D2ffd-004` and `D1062-002`), Accepted `RFC-0040` (`REQ-GOV-061`,
  `REQ-GOV-064`, `REQ-GOV-070`, `REQ-GOV-072`),
  `docs/plans/424-unified-governance-lifecycle.md` and
  `tools/governance/src/{rfc-reader,trace,frontmatter}.ts`.
