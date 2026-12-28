# RFC-0040: Unified governance lifecycle

- Status: Proposed
- Created: 2026-12-27
- Authors: mission M2ffd-006-rfc0040-governance-lifecycle for session commander
  2ffd (OpenCode), for the maintainer
- Supersedes:
- Superseded by:

Versions:

- v1.0 (2026-12-27, mission M2ffd-006-rfc0040-governance-lifecycle) specifies
  the unified five-entity governance lifecycle, zero-dependency RFC YAML
  frontmatter, `tools/governance/` workspace and compiled indexes,
  `check:refs`/`audit:refs` integrity checks, and diff-derived pull request
  transitions (`D2ffd-001` to `D2ffd-005`, `D8efc-001`, `D8efc-004`, `#424`).

## Summary

Unify Decisions, Principles, Requirements, Features and Pull Requests through
single-arrow inline links, strict RFC YAML frontmatter, `tools/governance/`
compiled indexes (`rfc-summary.md`, `rfc-index.json`, `governance-index.json`,
`active-decisions.md`), `check:refs`/`audit:refs` validation and diff-derived
pull request transition checks, retiring all six `docs/engineering/357-*.csv`
shadow ledgers.

## Motivation

Independent repository audits and external ecosystem research at `origin/main`
identified four structural governance failures blocking `#424`, `#425`, `#426`
and `#431` (S1, S2, S3):

- **Shadow CSV decay and zero agent visibility.** All six
  `docs/engineering/357-*.csv` files (3,511 rows, 1.42 MB) carry zero citations
  in `AGENTS.md`, `agents/**` or `tools/**`, hold 171 out-of-bounds
  `path:line` pointers, drift immediately after landing (`#432` supersessions
  missing), duplicate over 98% of inline canonical sources and hardcode
  obsolete references into `RFC-0008 REQ-BLD-226` (S2).
- **Context-cap exhaustion and duplicated RFC parsing.** Live
  `docs/engineering/rfc-summary.md` stands at 34,895 of 40,000 characters
  (`REQ-HRN-260`, leaving 5,105 characters before adding `RFC-0039` to `0042`),
  while `docs/decisions.md` consumes 238,373 characters across full-read
  profiles and `tools/agent-sync/` mixes harness generation with RFC header
  parsing (S1, S4).
- **Two-file principle churn and unvalidated references.** Maintaining
  hundreds of parenthetical `(D*)` lists inside `docs/design-principles.md`
  crowded Antigravity's 24,000-byte rule cap (`REQ-HRN-276`), while 52 active
  specific `RFI` lines (including cross-line wraps), 17 stale superseded
  `REQ-*` citations and context-free session shorthand remained unflagged by
  `npm run check` (S2, S3).
- **Manual pull request governance bookkeeping.** Recording governance impacts
  by hand invited omissions without automating diff-derived verification or
  guarding against accidental auto-acceptance on merge (S1, S3).

Commander rulings `D8efc-001`, `D8efc-004` and `D2ffd-001` through `D2ffd-005`
settle the unified architecture specified below across all five `v0.0`
development harnesses: Claude Code, Cursor agent CLI 2.x, Antigravity, Codex
and OpenCode (S3). GitHub issue authoring and the `issue-preflight` hook live
separately in `Proposed` `RFC-0041` and `RFC-0042` (`#425`); durable review
report storage lives in `#426` (`D8efc-002`) (S4).

## Requirements

Reserve range `REQ-GOV-050` to `149` belongs exclusively to this RFC
([RFC index](README.md#requirement-id-ranges), S4). While this specification
holds `Proposed` status, this file retains the pre-migration `# RFC-0040:` and
`- Status: Proposed` header so existing `npm run agents:sync` and
`npm run trace` checks pass until the atomic Stage 2 parser and codemod land
(`REQ-GOV-065`).

### Single-arrow canonical five-entity model

| ID | Requirement (EARS) | Target |
| --- | --- | --- |
| REQ-GOV-050 | The repository shall maintain `docs/design-principles.md` as a standalone always-loaded constitution free of parenthetical `(D*)` decision citation walls within `RFC-0005 REQ-HRN-276`'s 24,000-byte `.agents/rules/design-principles.md` cap while permitting informal principle mentions inside `docs/decisions.md` `Decision` or `rationale` prose with zero dedicated `principles` column and zero mandatory two-file edit parity reminder (`D2ffd-002`); if `.agents/rules/design-principles.md` exceeds 24,000 bytes or `docs/design-principles.md` cites a nonexistent or superseded `D*` ID, then `npm run agents:sync -- --check` or `npm run check:refs` shall exit non-zero naming file, line or byte count and direct the author to tighten the prose or remove the citation and rerun the failing check (`D40ff-008`). [example] | v0.0 |
| REQ-GOV-051 | Every decision row appended to `docs/decisions.md` after `D8efc-001` shall carry `ID` (`D<sid4>-<nnn>`), `Decision`, `Date` (`YYYY-MM-DD`), `By`, `Source`, a concise 1-to-3-sentence non-placeholder `rationale` of at least 20 non-whitespace characters (grandfathering blank `rationale` strictly on untouched rows predating `D8efc-001`), and `superseded_by` holding either blank or one single chronologically non-earlier `D<sid4>-<nnn>` ID representing all-or-nothing replacement carrying forward every preserved clause, with zero partial-supersession markers, zero self-references and zero cycles (`D8efc-001`, `D2ffd-001`); if any row violates this schema or chain invariant, then `npm run check:refs` and `npm run governance:sync -- --check` shall exit 1 naming the row ID, line, defect and owner and direct the author to repair `docs/decisions.md` and rerun both checks (`D40ff-008`). [property] | v0.0 |
| REQ-GOV-052 | The governance model shall store every canonical cross-entity relationship once in one upward direction at its source (`REQ-<AREA>-<NNN>` rows in `rfcs/*.md` citing `D<sid4>-<nnn>` decisions, non-RFC operational decisions tracing to `#<n>` GitHub issues in `docs/decisions.md`, `docs/features.json` mapping `F-*` to `requirements[]`, and test names leading with `REQ-<AREA>-<NNN>` binding proof) while keeping specification, acceptance, implementation, test existence, execution, proof and operational verification recorded separately (`D2ffd-001`, `D2882-019`); if an active Accepted requirement lacks a feature mapping or any upward link targets an undefined ID, then `npm run governance:sync -- --check` and `npm run audit:refs` shall exit 1 naming the offending ID, file and owner and direct the owner to restore the canonical link, run `npm run governance:sync` and rerun checks (`D40ff-008`). [example] | v0.0 |
| REQ-GOV-053 | `docs/features.json` shall restrict each feature's `status` to the closed enum `"passing"`, `"failing"`, `"superseded"` or `"retired"`, where `"passing"` satisfies `RFC-0008 REQ-BLD-049`, `138`, `139` and `201` across all active listed requirements, `"failing"` records open tracking issue(s) in `note`, `"superseded"` requires non-empty `supersededBy` naming active feature ID(s) with zero unreplaced active requirements, and `"retired"` requires non-empty `retiredReason` citing an active `D<sid4>-<nnn>` decision with zero active requirements (`D2ffd-001`, `P8`); if any feature entry violates its status invariants, then `npm run features:check` and `npm run check:refs` shall exit 1 naming the feature ID, offending field and owner and direct the author to correct `docs/features.json` and rerun (`D40ff-008`). [example] | v0.0 |
| REQ-GOV-054 | When new obligations enter an Accepted RFC or tracked implementation, the responsible owner shall extend an existing `failing` feature only within the same subsystem and verification milestone, open a fresh `failing` `F-<AREA>-<NNN>` group rather than adding unproved obligations to a `passing` feature, and move obsolete groups to `"superseded"` or `"retired"` instead of deleting IDs silently while declaring modified feature entries in `## Test changes` (`RFC-0008 REQ-BLD-048`, `D2ffd-001`, `P8`); if a change removes a feature silently or leaves an active requirement unmapped, then `ci:features-diff` and `npm run governance:sync -- --check` shall exit 1 naming the feature or requirement ID and direct the author to restore or declare the lifecycle transition and rerun (`D40ff-008`). [example] | v0.0 |
| REQ-GOV-055 | Once Stage 2 migration completes (backfilling verified historical full supersessions and consolidating active partial-amendment chains in `docs/decisions.md`, resolving the eight historical `REQ-GOV-003` amendment dates and confirming `#316` covers `compliance-verifier.md`), all six `docs/engineering/357-*.csv` shadow ledgers (`357-{replacements,endpoints,artifacts,decisions,impact,requirements}.csv`) shall be removed from the repository while `docs/engineering/357-baseline.md` and `docs/engineering/357-consolidation-report.md` remain as immutable historical prose snapshots (`D2ffd-001`, `D8326-023`); if any tracked `docs/engineering/357-*.csv` file or active normative link to one persists after migration, then `npm run audit:refs` shall exit 1 naming file, line and owner and direct the author to delete the CSV or replace the link and rerun `npm run audit:refs` (`D40ff-008`). [example] | v0.0 |
| REQ-GOV-056 | When a reviewed amendment pull request merges to an already-Accepted RFC (`D7141-056`), its squash-merge UTC timestamp on `main` paired with its pull request number (and governing `D*` IDs where recorded) shall serve as the authoritative adoption timestamp for added or amended rows, closing the eight historical `REQ-GOV-003` endpoints (`#23`, `#34`, `#44`, `#77`) (`D2ffd-001`); if an amendment record holds an unresolvable or disputed adoption timestamp, then `npm run governance:sync -- --check` shall exit 1 naming the requirement ID and direct the owner to verify the squash-merge UTC or escalate for a ruling under `RFC-0000 REQ-GOV-003` and recheck (`D40ff-008`). [example] | v0.0 |

### Strict inline RFC YAML frontmatter and parser

| ID | Requirement (EARS) | Target |
| --- | --- | --- |
| REQ-GOV-060 | After Stage 2 migration completes, every numbered RFC `rfcs/NNNN-*.md` shall start at byte 0 with a `---` YAML frontmatter block holding strictly keys from the closed allowlist: required `rfc` (4-digit quoted string matching filename prefix `NNNN`), `status` (`Proposed`, `Accepted`, `Implemented`, `Rejected` or `Superseded`), `created` (`"YYYY-MM-DD"`), `version` (`"<major>.<minor>"` matching the leading `Versions:` entry), `target` (`v0.0`, `v0.1` or `v0.2`, or a list thereof), `description` (plain single-line string of 10 to 250 UTF-16 code units with zero Markdown link syntax, zero `<` or `>` characters and zero control or bidirectional characters), `authors` (non-empty string list), `requires`, `supersedes` and `superseded_by` (each a list of 4-digit RFC strings, empty `[]` permitted), plus conditional `accepted_date` (`"YYYY-MM-DD"`) and `accepted_by` (`D<sid4>-<nnn>`) required iff `status` is `Accepted` or `Implemented` and omitted otherwise, while omitting `title:`, `decisions:` and `not_for:` and keeping `# RFC-NNNN: <Title>` as the sole level-1 heading below closing `---` and `## Summary` intact (`D2ffd-004`); if any RFC violates this schema, then `npm run governance:sync -- --check` shall exit 1 naming file, line, key and owner and direct the author to repair the header and rerun (`D40ff-008`). [property] | v0.0 |
| REQ-GOV-061 | `tools/governance/src/frontmatter.ts` shall parse RFC frontmatter with zero third-party YAML packages and zero dynamic code evaluation (`P10`, `P13`), requiring byte-0 `^---\r?\n`, closing `^---(?:\r?\n\|$)` within a 16,384-byte and 256-line cap, identical results on LF and CRLF inputs, strict string preservation for scalars (zero YAML 1.1 boolean, octal, float or `Date` coercion), and 1-level string sequences only, while rejecting unknown keys, duplicate keys, tab indentation, YAML anchors, aliases, tags, nested mappings, unclosed quotes and invalid UTF-8 (`D2ffd-004`); if input fails any syntax or bound rule, then the parser shall fail closed with exit 1 naming file, line, column, defect and owner and direct the author to fix the frontmatter and rerun `npm run governance:sync -- --check` (`D40ff-008`). [property] | v0.0 |
| REQ-GOV-062 | `npm run governance:sync -- --check` and `npm run check:refs` shall enforce cross-RFC frontmatter invariants: unique integer RFC numbers (`0040 == 40`) matching filename prefixes, non-empty reciprocal `superseded_by` on `status: Superseded` RFCs, hard failure (exit 1) when an `Accepted` or `Implemented` RFC lists a `Rejected` or `Superseded` RFC in `requires`, advisory notice when `Accepted` or `Implemented` lists a `Proposed` RFC in `requires`, and status-scoped severity rules downgrading future non-structural schema additions to warnings on archived `Rejected` and `Superseded` RFCs (`D2ffd-003`, `D2ffd-004`); if a blocking cross-RFC invariant fails, then the checker shall exit 1 naming source RFC, target RFC, status defect and owner and direct repair and recheck (`D40ff-008`). [example] | v0.0 |
| REQ-GOV-063 | `tools/md-lint/src/pr-review-check.ts` shall inspect both legacy `- Status:` lines and YAML frontmatter blocks in `git diff` under `RFC-0000 REQ-GOV-025`, disqualifying `EXEMPT: mechanical` whenever a pull request adds, deletes or retypes any `rfcs/NNNN-*.md` file or modifies any normative frontmatter key (`rfc`, `status`, `accepted_date`, `accepted_by`, `target`, `requires`, `supersedes`, `superseded_by`), any `\| REQ-* \|` table row or any normative section (`## Requirements`, `## Design`, `## Security and privacy`, `## Test plan`) (`D2ffd-004`); if a PR claims `EXEMPT: mechanical` without `--range` or with any disqualifying diff, then `npm run ci:doc-review` shall exit 1 naming file and disqualifier and direct the author to run `rfc-reviewer`, record a passing `## RFC review` block and rerun `npm run ci:doc-review` (`D40ff-008`). [example] [environment] | v0.0 |
| REQ-GOV-064 | `tools/governance/src/rfc-reader.ts` (`npm run rfc`) shall parse YAML frontmatter to emit compact default headers (displaying RFC number, title, status, conditional acceptance fields, version, target, populated supersession lists and original `## Summary` line number) while preserving byte-exact `--header` and `--full` outputs and safe full-file fallback on unrecognized headers, match `TC-<NNNN>-<NN>` alongside `FIG-`, `EX-` and `REF-` in `PERMANENT_ID_RE` (`RFC-0000 REQ-GOV-018`), and support `--list` and `--query` filtering over `docs/engineering/rfc-index.json` (`D2ffd-004`); if arguments, ranges, RFC IDs or queries are invalid or unreadable, then `npm run rfc` shall exit non-zero with empty stdout and recovery guidance on stderr directing the caller to correct the invocation and rerun (`D40ff-008`). [example] [environment] | v0.0 |
| REQ-GOV-065 | Migrating existing `rfcs/NNNN-*.md` files to strict YAML frontmatter shall run through a deterministic TypeScript codemod verified first in a disposable repository copy, guaranteeing byte-for-byte SHA-256 parity on every RFC from `## Summary` through EOF and landing atomically with updated `rfcs/TEMPLATE.md`, `tools/governance/`, `tools/agent-sync/` and `tools/md-lint/src/pr-review-check.ts` (`D2ffd-004`, `P6`); if any migrated RFC alters body bytes from `## Summary` to EOF or fails `npm run governance:sync -- --check` or `npm run lint:md`, then the verification check shall exit 1 naming file and byte offset and direct the author to fix the codemod and rerun before merge (`D40ff-008`). [example] [environment] | v0.0 |

### Governance workspace and compiled derived indexes

| ID | Requirement (EARS) | Target |
| --- | --- | --- |
| REQ-GOV-070 | The repository shall rename workspace `tools/trace/` (`@viewsesh/trace`) to `tools/governance/` (`@viewsesh/governance`) owning `npm run governance:sync` (and `--check`), `npm run rfc` and `npm run trace` (and `--check`), decouple all RFC header parsing and `docs/engineering/rfc-summary.md` generation out of `tools/agent-sync/` so `npm run agents:sync` strictly synchronizes harness files and `research-summary.md`, and run `npm run governance:sync -- --check` inside `npm run check` and Linux PR CI ahead of `npm run agents:sync -- --check` (`D2ffd-004`, `P23`); if any script, workspace import or CI workflow omits `governance:sync -- --check` or retains stale `tools/trace/` paths after migration, then `npm run check` shall exit non-zero naming the offending file, owner and repair step and direct a rerun (`D40ff-008`). [example] [environment] | v0.0 |
| REQ-GOV-071 | `npm run governance:sync` shall compile `docs/engineering/rfc-summary.md` (marked `linguist-generated=true` in `.gitattributes`) as a passive 5-column Markdown routing table (`\| RFC \| Status \| Ver \| Requirements \| Description \|`) sorted by ascending integer RFC number with one row per RFC, displaying every requirement domain and disjoint range defined in that RFC (including `SEC-*`) or `—` when none, combining bold title and plain-text `description` (`<= 250` chars), omitting `Size`, `Q`, `Out:`/`In:` and inline question bullets, and staying within 40,000 characters total and 1,000 characters per row (`D2ffd-004`, `D8326-013`); if total size exceeds 40,000 characters, any row exceeds 1,000 characters or `--check` detects drift, then `npm run governance:sync` shall exit 1 printing offending row sizes or drift and direct the author to tighten descriptions or rerun `npm run governance:sync` and recheck (`D40ff-008`). [example] | v0.0 |
| REQ-GOV-072 | `npm run governance:sync` shall compile `docs/engineering/rfc-index.json` (`schemaVersion: 1`, UTF-8, 2-space indent, LF, trailing newline, byte-order sorted keys and arrays, zero timestamps or local paths, `linguist-generated=true`) holding per-RFC frontmatter fields, `file`, `title`, `chars`, `open_questions`, `requirements_by_domain`, derived `decisions`, `requires`, derived inverse `required_by`, `supersedes`, `superseded_by`, `supplements` (`kind`, `file`, `permanentIds`), `out_links` and `in_links` (`D2ffd-004`); if `--check` detects drift, missing output or schema invalidity, then `npm run governance:sync -- --check` shall exit 1 without writing and direct the author to run `npm run governance:sync`, review the diff and rerun `--check` (`D40ff-008`). [property] | v0.0 |
| REQ-GOV-073 | `npm run governance:sync` shall compile `docs/engineering/governance-index.json` (`schemaVersion: 1`, UTF-8, 2-space indent, LF, trailing newline, byte-order sorted, zero timestamps or local paths, `linguist-generated=true`) representing the full bidirectional five-entity graph across `decisions`, `principles`, `requirements` (carrying separate specification, acceptance, test-existence and passing-feature evidence stages per `D2882-019`), `features` (with derived `decisions[]`) and `rfcs` (`D2ffd-001`, `D2ffd-004`); if any canonical source contains invalid references, cycles or drift from the committed file, then `npm run governance:sync -- --check` shall exit 1 without writing a partial index, naming each offending record, location, owner and repair and directing regeneration and recheck (`D40ff-008`). [property] | v0.0 |
| REQ-GOV-074 | `npm run governance:sync` shall compile `docs/engineering/active-decisions.md` (`linguist-generated=true`, UTF-8, LF, trailing newline) containing strictly active decisions (`superseded_by` empty) from `docs/decisions.md` in a compact table (`\| ID \| Date \| By \| Decision \| Rationale \|`, omitting verbatim `Source` quotes and superseded rows) with active/superseded counts and a canonical pointer to `docs/decisions.md` (`D2ffd-001`, `P22`); if `--check` detects drift or missing output, then `npm run governance:sync -- --check` shall exit 1 without writing and direct the author to run `npm run governance:sync` and rerun `--check` (`D40ff-008`). [example] | v0.0 |
| REQ-GOV-075 | `npm run governance:sync` shall validate every canonical input completely before writing any file, commit regenerated outputs via same-directory temporary file plus atomic rename only on zero validation errors, leave disk untouched under `--check`, and exit `0` clean, `1` findings or drift, `2` CLI usage error or `3` I/O/internal error (`D2ffd-001`, `D2ffd-004`); if validation or I/O fails, then prior committed files shall remain byte-identical and stderr shall name the failing path, error, owner and recovery command to fix and rerun (`D40ff-008`). [example] [environment] | v0.0 |
| REQ-GOV-076 | `npm run governance:sync -- --check` shall verify that `rfcs/README.md`'s RFC table lists every `rfcs/NNNN-*.md` file once in ascending order with matching filename link, title and `status` matching frontmatter (`D2ffd-004`, `P17`); if any row is missing, orphaned or mismatched, then `npm run governance:sync -- --check` shall exit 1 naming the RFC number and differing field and direct the author to align `rfcs/README.md` with the RFC frontmatter and rerun (`D40ff-008`). [example] | v0.0 |

### Reference integrity checker (`doc-refs.ts`)

| ID | Requirement (EARS) | Target |
| --- | --- | --- |
| REQ-GOV-080 | `tools/repo-check/src/doc-refs.ts` shall expose targeted `npm run check:refs -- <file...>` (supporting `--staged`, `--diff <range>`, `--strict`, `--json`, `--root <dir>`, `--help`) and repo-wide `npm run audit:refs` (supporting `--strict`, `--json`, `--root <dir>`, `--help`), scanning active tracked Markdown (`rfcs/**`, `docs/**`, `agents/**`, root and directory `AGENTS.md`/`CLAUDE.md`, `README.md`), `docs/features.json` and source/test code (`packages/**`, `apps/**`, `tools/**`, `fixtures/synthetic/generators/**`) up to a 1 MiB per-file cap while skipping binary files (with skipped count reported per `RFC-0005 REQ-HRN-071`), `linguist-generated=true` outputs, `.scratch/` and `.DS_Store`/`._*`, wired into `npm run check` (`audit:refs`) with exit codes `0` clean/advisory-only, `1` blocking findings, `2` usage error and `3` internal/I/O error (`D2ffd-003`); if an unreadable, missing, symlink-escaping or oversized (>1 MiB) target is encountered, then the command shall report the safe repo-relative path, reason and recovery action and exit non-zero (`D40ff-008`). [example] [environment] | v0.0 |
| REQ-GOV-081 | `doc-refs.ts` shall exit 1 whenever an active non-exempt file cites a nonexistent `D<sid4>-<nnn>`, `P<N>`, `REQ-<AREA>-<NNN>`, `F-<AREA>-<NNN>` or `RFC-<NNNN>` identifier, or cites a `superseded`, `retired` or `Rejected` `D*`, `REQ-*`, `F-*` or `RFC-*` identifier outside the closed exemption set (immutable historical archives, `docs/decisions.md` `Source`/`superseded_by` and superseded rows, RFC `Versions:`/`## Sources`/frozen `Superseded by` rows, `rfcs/TEMPLATE.md`, `rfcs/README.md` reserved-range and historical sections), automatic lineage syntax (`supersedes`, `superseding`, `superseded by`, `replaces`, `replacing`, `folded into` immediately preceding the ID) or a valid `REQ-GOV-085` waiver (`D2ffd-003`); on any violation, `doc-refs.ts` shall print `Found:`, `Fix:` (naming the active successor when recorded) and `Retest:` instructions directing the author to update the citation or record a valid waiver and rerun (`D40ff-008`). [property] | v0.0 |
| REQ-GOV-082 | `doc-refs.ts` shall scan across wrapped line boundaries and exit 1 on every specific `RFI <id>` or `RFIs <id>` citation (session-prefixed or numeric identifiers including cross-line wraps such as `RFI\n7141-82`) anywhere outside `docs/decisions.md` `Source` cells and the immutable archive/provenance exemptions of `REQ-GOV-081`, while allowing generic process nouns (`"a session RFI"`, `"open RFIs"`, `"raise an RFI"`, `` `rfi` `` label) (`D2ffd-003`, `D8326-024`); on any violation, `doc-refs.ts` shall print `Found:`, `Fix:` directing replacement with a permanent `D*` or `#<n>` ID and `Retest: npm run check:refs -- <file>` (`D40ff-008`). [property] | v0.0 |
| REQ-GOV-083 | `doc-refs.ts` shall exit 1 on any broken offline relative file link or heading anchor link (including permanent supplement H2 IDs `FIG-`, `EX-`, `REF-`, `TC-`, keeping external `http(s)://` URLs out of blocking PR checks per `RFC-0021 REQ-DOC-009`–`010`), any `D8efc-001` violation in `docs/decisions.md` (missing/placeholder `rationale` on post-`D8efc-001` rows, or invalid, partial, cyclic or date-inverted `superseded_by`), or any `Accepted`/`Implemented` RFC whose `requires` lists a `Rejected` or `Superseded` RFC (`D2ffd-003`, `D8efc-001`); on any violation, `doc-refs.ts` shall emit `Found:`/`Fix:`/`Retest:` diagnostics directing repair and rerun (`D40ff-008`). [example] | v0.0 |
| REQ-GOV-084 | `doc-refs.ts` shall detect context-free session-relative shorthand outside fenced code blocks, canonical `docs/research/`/`docs/plans/` paths, explicit formatting examples and `REQ-GOV-081` historical exemptions — matching bare `Option [A-D]`, `Option \([a-d]\)`, `Wave (?:[A-D]\|5F-[A-Za-z0-9-]+\|\d+)`, `turn \d+`, `session [0-9a-f]{4} step \d+`, `Phase (?:[13-9]\|1\d)` (excluding tool-evaluation `Phase 2` and bare `step \d+`), retired CSV tokens `R\d{3}`/`A\d{4}` and unanchored `TBD`/`TODO` placeholders — emitting advisory warnings (exit 0) on untouched legacy lines in default `audit:refs` and hard-failing (exit 1) on newly added or modified lines (`--staged`/`--diff`), newly added files or `--strict` unless waived via `REQ-GOV-085` (`D2ffd-003`, `D8326-024`); every warning and error shall print `Found:`/`Fix:`/`Retest:` directing replacement with permanent identifiers and rerun (`D40ff-008`). [property] | v0.0 |
| REQ-GOV-085 | `doc-refs.ts` shall honor one-line remediation waivers in exact comment form `check-refs-allow: <target-token> — <reason>` (accepting `—` or `--` on the same line or immediately preceding line) strictly when `<target-token>` is a concrete non-wildcard ID or shorthand match and `<reason>` holds at least 10 non-whitespace non-placeholder characters, reporting total active waivers in its summary, and shall exit 1 on malformed syntax, wildcard `*`, short/placeholder reasons or stale waivers matching zero findings (`D2ffd-003`); on any waiver defect, `doc-refs.ts` shall print `Found:`/`Fix:`/`Retest:` directing the author to supply a valid specific reason or delete the stale waiver and rerun (`D40ff-008`). [example] | v0.0 |
| REQ-GOV-086 | Every diagnostic emitted by `doc-refs.ts` shall strip absolute home paths, personal emails, raw transcript text and unescaped control or bidirectional characters (`P11`) and print repo-relative `Found: <file>:<line> [<rule>] <detail>`, `Fix: <owner and action>` and `Retest: npm run check:refs -- <file>` (or `npm run audit:refs`), with deterministic `schemaVersion: 1` JSON parity under `--json` (`D2ffd-003`, `D40ff-008`); if any formatter test detects an omitted field or unsafe byte leak, then unit and property tests shall fail naming the rule and formatter function and direct repair and rerun (`D40ff-008`). [property] | v0.0 |

### Diff-derived PR transitions and five-harness visibility

| ID | Requirement (EARS) | Target |
| --- | --- | --- |
| REQ-GOV-090 | `tools/ci/src/governance-diff.ts`, invoked by `ci:pr-metadata` (when `--range` is supplied), `npm run pr:preflight` and `npm run check`, shall derive five-entity transitions automatically from `git diff --no-renames` across `docs/design-principles.md`, `docs/decisions.md`, `rfcs/NNNN-*.md`, `docs/features.json` and generated governance indexes without adding any new always-required level-2 heading to `.github/PULL_REQUEST_TEMPLATE.md`, verifying conditional `## Decision rollout` when `docs/decisions.md` changes (`RFC-0016 REQ-DLV-065`, allowing `None — <reason>` of at least 10 non-placeholder characters for zero-impact rulings), fresh regenerated outputs (`governance:sync -- --check`, `trace -- --check`) and clean `check:refs --diff <range>` (`D2ffd-005`); if any transition requirement fails, then the check shall exit 1 naming the changed entity, missing artifact or section and exact repair command (`D40ff-008`). [example] [environment] | v0.0 |
| REQ-GOV-091 | Merging a pull request shall neither auto-promote any RFC from `Proposed` to `Accepted` or `Implemented` nor auto-populate `superseded_by` or `Superseded by` (`D2ffd-005`, `RFC-0000 REQ-GOV-001`); `governance-diff.ts` shall exit 1 if any PR promotes an RFC `status` to `Accepted` or `Implemented` without `accepted_date` and `accepted_by` resolving to a commander or delegated `D7141-071` session-commander decision row present at head, or marks an Accepted requirement `Superseded by` an unaccepted or undefined ID, naming the RFC or requirement and directing the author to retain `Proposed` status or record the adoption decision first and rerun `npm run pr:preflight` (`D40ff-008`). [example] | v0.0 |
| REQ-GOV-092 | `governance-diff.ts` shall handle all seven PR transition edge cases deterministically: (1) paired `D`+`A` renames/moves matched by RFC number or content identity without dropping review checks; (2) hard-failing any deletion of existing `docs/decisions.md` rows (`D7141-051`) and requiring `## Test changes`/`## Review after` disclosure on RFC or feature retirements; (3) allowing `superseded_by`-only historical backfills on pre-`D8efc-001` decision rows without failing grandfathered blank `rationale` cells; (4) validating atomic multi-entity PRs against the head tree; (5) exiting 3 fail-closed on shallow clones unable to resolve merge base, naming `git fetch --unshallow` / `fetch-depth: 0`; (6) exempting allow-listed bots (`RFC-0008 REQ-BLD-055`) only when zero governance files change; and (7) running identical deterministic checks on Draft PRs while honoring Draft holds (`D2ffd-005`); on any edge-case failure, the checker shall exit non-zero naming the case, file, owner and recovery command (`D40ff-008`). [example] [environment] | v0.0 |
| REQ-GOV-093 | When Stage 2 ships, `AGENTS.md`, `docs/AGENTS.md`, `rfcs/AGENTS.md`, `agents/rules/{rfcs,harness,build}.md`, `agents/profiles/{session-commander,mission-commander,rfc-writer,rfc-reviewer,code-agent}.md` and `agents/prompts/{rfc-writer,compliance-verifier}.md` shall document the five-entity lifecycle, `npm run governance:sync`, `npm run check:refs`, `npm run audit:refs` and compact `active-decisions.md`/`rfc-summary.md` across all five `v0.0` harnesses (Claude Code, Cursor agent CLI 2.x, Antigravity, Codex and OpenCode) with zero `357-*.csv` instructions (`D8efc-004`, `D2ffd-001`, `D2ffd-004`); if any guide, rule, profile or synced harness file omits or drifts from this contract, then `npm run agents:sync -- --check` or `npm run audit:refs` shall exit 1 naming the file and directing repair and resync (`D40ff-008`). [example] [environment] | v0.0 |

### Optional v0.1 staleness hardening

| ID | Requirement (EARS) | Target |
| --- | --- | --- |
| REQ-GOV-100 | Where enabled in `v0.1`, `docs/engineering/governance-index.json` may store normalized SHA-256 content fingerprints of upstream `D*` and `REQ-*` texts so `npm run audit:refs` emits advisory suspect-link notices when upstream normative text changes without downstream review, remaining advisory until promoted by a separate gate decision (`RFC-0016 REQ-DLV-061`, S1); if fingerprint calculation fails on an unreadable source, then `npm run governance:sync` shall exit 3 naming the path and recovery command (`D40ff-008`). [example] | v0.1 |

## Design

### Five-entity canonical graph and derived artifacts

Figure [FIG-0040-01][fig1] shows the single-arrow canonical graph and its four
compiled outputs. Every cross-entity edge lives in exactly one canonical file
at the lower-level artifact, eliminating multi-file sync churn and shadow CSV
ledgers (S1, S2, S3):

| Entity | Canonical home | Upward canonical edge | Lifecycle states |
| --- | --- | --- | --- |
| Principles | `docs/design-principles.md` (`P1`–`P24`) | None (standalone constitution, `D2ffd-002`) | Active constitution |
| Decisions | `docs/decisions.md` (`D<sid4>-<nnn>`) | `superseded_by` -> single later `D*`; optional prose `P*` or `#<n>` | Active (`superseded_by == ""`) / Superseded (`superseded_by != ""`) |
| RFCs & Requirements | `rfcs/NNNN-*.md` (`REQ-<AREA>-<NNN>`) | `REQ-*` row -> `D*`; frontmatter `requires`/`supersedes`/`superseded_by` -> RFC | RFC: `Proposed`, `Accepted`, `Implemented`, `Rejected`, `Superseded`; Row: Active / `Superseded by` |
| Features | `docs/features.json` (`F-<AREA>-<NNN>`) | `requirements[]` -> `REQ-*`; `supersededBy` -> `F-*` | `passing`, `failing`, `superseded`, `retired` |
| Tests & Pull Requests | `**/test/**/*.test.ts`, `git diff`, PR body | Leading test-name `REQ-*`, `Fixes #<n>`, diff-derived transitions | Verification & transition boundary |

**Separate evidence stages (`D2882-019`).** Each requirement record in
`docs/engineering/governance-index.json` carries independent fields for
`rfcStatus` (specification vs. acceptance), `featureStatus` (`passing`,
`failing`, `superseded`, `retired`), `testFiles` (test existence with proof
kinds `example`, `property`, `environment`), and `operationalAudit` pointers,
never collapsing specification, test existence and passing proof into one
boolean.

**`tools/governance/` workspace ownership (`D2ffd-004`).** Figure
[FIG-0040-02][fig2] shows the decoupled tooling boundaries:

| Workspace / module | Commands | Owns |
| --- | --- | --- |
| `tools/governance/` (renamed from `tools/trace/`) | `npm run governance:sync [--check]`, `npm run rfc`, `npm run trace [--check]` | `frontmatter.ts` parser, `sync.ts` index compiler (`rfc-summary.md`, `rfc-index.json`, `governance-index.json`, `active-decisions.md`), `rfc-reader.ts`, `trace.ts` |
| `tools/agent-sync/` | `npm run agents:sync [--check]` | Harness rules, profiles, prompts, skills, subagents, hooks, `context-profiles.md`, `research-summary.md` (zero RFC header parsing) |
| `tools/repo-check/src/doc-refs.ts` | `npm run check:refs -- <file...>`, `npm run audit:refs` | Targeted and repo-wide reference integrity, `RFI` ban, `D8efc-001` checks, offline link checks, shorthand severity split, waivers |
| `tools/ci/src/governance-diff.ts` | Invoked by `ci:pr-metadata`, `pr:preflight`, `check` | Diff-derived five-entity PR transitions, `## Decision rollout` conditionality, anti-auto-acceptance checks |
| `tools/md-lint/src/pr-review-check.ts` | `npm run ci:doc-review` | Updated mechanical-exemption guard covering YAML frontmatter keys (`REQ-GOV-063`) |

### Strict RFC YAML frontmatter and zero-dependency parser

Concrete valid and rejected frontmatter samples live in
[EX-0040-01][ex1]. Adopting Ember's omitted-`title:` pattern keeps
`# RFC-NNNN: <Title>` as the sole level-1 heading, passing viewsesh's pinned
`markdownlint-cli2 v0.24.2` `MD025` rule with zero configuration changes (S1).
Omitting `decisions:` and `not_for:` keeps frontmatter minimal while deriving
decision back-links mechanically from `REQ-*` rows (`REQ-GOV-052`, `D2ffd-004`).

`tools/governance/src/frontmatter.ts` parses strictly a flat subset of YAML
1.2.2 with zero third-party packages:

- Opening delimiter: exact `---\n` or `---\r\n` starting at byte 0; closing
  delimiter `---` followed by `\r?\n` or EOF within 16,384 bytes and 256 lines.
- Keys: lowercase ASCII `[a-z_]+`, checked against the closed 12-key allowlist
  (`rfc`, `status`, `accepted_date`, `accepted_by`, `created`, `version`,
  `target`, `description`, `authors`, `requires`, `supersedes`,
  `superseded_by`); duplicate or unknown keys exit 1.
- Values: single-line double-quoted strings (standard JSON escape subset
  `\"`, `\\`, `\n` disallowed inside single-line `description`), safe plain
  scalars (always kept as literal JS strings — zero octal/float/boolean/`Date`
  coercion), inline empty/string arrays (`[]`, `["0000", "0005"]`), or
  two-space-indented block string sequences (`- "item"`).
- Hostile constructs rejected fail-closed: tabs, `&anchor`, `*alias`, `!tag`,
  nested objects, multi-line block scalars (`|`, `>`), unescaped control or
  bidirectional code points (`U+0000`–`U+001F`, `U+007F`, `U+202A`–`U+202E`,
  `U+2066`–`U+2069`, `U+200E`, `U+200F`, `U+061C`), and invalid UTF-8.

### Compact passive `rfc-summary.md` and derived index sizing

Concrete generated snapshots live in [EX-0040-02][ex2]. Retaining
`docs/engineering/rfc-summary.md` as a passive routing table rather than an
active skill lookup follows Vercel's 2026 empirical benchmark (100% passive
index vs. 53% default skill pass rate) and shrinking harness skill budgets
(S1).

**Redoable size arithmetic against `REQ-HRN-260`'s 40,000-character cap (S1):**

- Baseline at `80595d0d` (39 RFCs): `34,895` chars (`895` chars/RFC; `46.8%`
  multi-sentence `## Summary`, `31.2%` inline `## Unresolved questions`).
- New 5-column row layout (`RFC`, `Status`, `Ver`, `Requirements` and
  `**Title** — Description`):
  - Fixed syntax + link + status + version: `~75` chars.
  - Multi-domain `Requirements` cell (all areas including `SEC-*`): average
    `~35` chars (worst case `~115` chars on five-domain `RFC-0001`).
  - `**Title** — Description` (`description <= 250` chars): average `~170`
    chars (worst case `~310` chars).
  - Average row: `75 + 35 + 170 = 280` chars; worst-case row: `~500` chars
    (per-row cap `1,000` chars).
- Totals (`+ 350` chars generated header and table header):
  - At 43 RFCs (`39` existing + `0039`–`0042`): `43 × 280 + 350 = 12,390`
    chars (`31.0%` of `40,000`, saving `~22.5 KB` across `session-commander`,
    `mission-commander`, `rfc-writer` and `code-agent`).
  - At 100 RFCs: `100 × 280 + 350 = 28,350` chars (`70.9%` of `40,000`,
    `11,650` chars headroom).
  - At worst-case 500 chars/row: fits `79` RFCs under `40,000` chars without
    raising `D8326-013`'s cap.

### `doc-refs.ts` architecture, exemptions and diagnostics

Concrete diagnostic and waiver samples live in [EX-0040-03][ex3].

- **Single-pass bounded scanning:** `doc-refs.ts` loads canonical registries
  once (`docs/decisions.md`, `docs/design-principles.md`, `rfcs/*.md`,
  `docs/features.json`), builds O(1) lookup maps, skips files exceeding 1 MiB
  or containing NUL bytes in the first 8 KiB (reporting skipped counts per
  `REQ-HRN-071`), and scans each file with linear-time non-backtracking
  expressions.
- **Cross-line `RFI` detection:** Strip fenced code blocks and inline code
  spans, then join consecutive non-blank prose lines with a single space while
  retaining a character-offset-to-line-number map so line-wrapped hits such as
  `RFI\n7141-82` report their exact starting line number (S2).
- **Exact exemption boundaries (`REQ-GOV-081`):**
  - Immutable archives (exempt from superseded/RFI/shorthand checks; offline
    links still checked): `docs/engineering/rfcs/*-history.md`,
    `docs/*-history.md`, `docs/research/README-history.md`,
    `docs/engineering/tool-evaluations/README-history.md`,
    `docs/progress-history/**`, `docs/research/**`, `docs/plans/completed/**`,
    `docs/engineering/357-baseline.md`,
    `docs/engineering/357-consolidation-report.md`,
    `docs/engineering/reviews/**`.
  - Structural/template exemptions: `rfcs/TEMPLATE.md`, `rfcs/README.md`
    (`## Requirement ID ranges` and below), `docs/decisions.md` `Source` and
    `superseded_by` columns plus rows with non-empty `superseded_by`, RFC
    `Versions:`, `## Sources`, and rows prefixed `Superseded by`.
  - Automatic lineage phrases: `supersedes`, `superseding`, `superseded by`,
    `replaces`, `replacing` and `folded into` (case-insensitive) immediately
    preceding a superseded or folded ID exempt that specific token.
- **Waivers (`REQ-GOV-085`):** Same-line or immediately-preceding-line comment
  `check-refs-allow: <target> — <reason >= 10 chars>`. Waivers are never
  wildcarded and fail CI as soon as the underlying finding disappears, keeping
  technical debt self-cleaning.

### Diff-derived PR transitions and rollout sequence

`tools/ci/src/governance-diff.ts` inspects `git diff --no-renames` over
`<base>...<head>` (strictly stripping `GIT_*` environment variables per
`TST-6`):

- Reads `## Decision rollout` from `tools/ci/src/pr-body.ts` only when
  `docs/decisions.md` appears in the diff, keeping `.github/PULL_REQUEST_TEMPLATE.md`
  free of new always-required headings (`D2ffd-005`).
- Pairs deleted (`D`) and added (`A`) files by RFC number or normalized content
  to classify moves without letting a rename bypass `REQ-GOV-025` or
  `REQ-GOV-063`.
- Cross-checks all modified governance files against the PR's head tree so
  atomic multi-entity PRs (`decisions.md` + `rfcs/` + `features.json` +
  regenerated indexes) pass cleanly in one pull request.
- Fails closed with exit 3 on shallow clones lacking merge-base history so CI
  workflows always configure `fetch-depth: 0` cleanly.

**Stage 2 rollout and rollback contract (`D40ff-008`, `P24`):**

1. **Acceptance gate:** Converge this RFC through `rfc-reviewer` to
   `VERDICT: pass`, then record acceptance under `D7141-071` and flip pending
   `Superseded by` markers in `RFC-0000` (`REQ-GOV-006`–`015`) and `RFC-0005`
   (`REQ-HRN-258`–`260`).
2. **Tooling and migration PRs:** Land `tools/governance/` + decoupled
   `tools/agent-sync/` + updated `pr-review-check.ts` + atomic frontmatter
   codemod (`REQ-GOV-065`) + `doc-refs.ts` (`REQ-GOV-080`–`086`) +
   `governance-diff.ts` (`REQ-GOV-090`–`092`), apply `M2ffd-002`'s audited
   historical decision backfills and citation refreshes (`RFC-0000
   REQ-GOV-026`), update five-harness guidance (`REQ-GOV-093`), delete all six
   `docs/engineering/357-*.csv` files (`REQ-GOV-055`) and retire
   `docs/plans/357-rfc-consolidation.md` to `docs/plans/completed/`.
3. **Rollback:** If any Stage 2 change introduces a parser, sync or false-block
   regression on `main`, the session commander reverts the offending squash
   commit via a fix PR (restoring prior `tools/trace/` or bullet headers
   cleanly from Git), opens a tracking issue naming the failing fixture, fixes
   the defect with a regression test and reruns `npm run check` across macOS,
   Windows and Linux.

## Alternatives

- **Do Nothing (retain six `docs/engineering/357-*.csv` shadow ledgers and
  current `rfc-summary.md`):** rejected (`D2ffd-001`, `D2ffd-004`); shadow CSVs
  suffered zero agent visibility, 171 OOB pointers and immediate drift, while
  `rfc-summary.md` hits `REQ-HRN-260`'s 40,000-char cap within four new RFCs.
- **Sidecar `kep.yaml` files beside each RFC (Kubernetes KEP-617 pattern):**
  rejected (`D2ffd-004`, S1); doubles top-level files in viewsesh's flat
  `rfcs/` directory without directory-encapsulation benefits.
- **Third-party YAML parser (`gray-matter` or `js-yaml`):** rejected
  (`D2ffd-004`, `P10`, `P13`, S1); `gray-matter` enables `eval()` by default
  and pins EOL `js-yaml`, whereas a hardened zero-dependency strict subset
  parser eliminates YAML 1.1 implicit-typing and RCE risks cleanly.
- **Keep mandatory `decisions.md` <-> `design-principles.md` bidirectional
  linking (`REQ-HRN-028` / Proposed `RFC-0032`):** rejected (`D2ffd-002`);
  parenthetical `(D*)` citation walls consumed scarce always-loaded context
  against `REQ-HRN-276`'s 24,000-byte cap with low engineering return.
- **Replace `rfc-summary.md` with an active on-demand lookup skill:** rejected
  (S1); empirical benchmarks show 56% non-invocation for active skills versus
  100% reliability for a compact passive index.
- **Require a new always-present PR template section for every entity
  transition:** rejected (`D2ffd-005`); adds boilerplate friction on routine
  PRs when `git diff` already establishes entity transitions deterministically.
- **Concrete drawbacks and reversal triggers:** Adding four generated files
  under `docs/engineering/` increases merge-conflict surface on concurrent
  governance PRs, and compacting `rfc-summary.md` removes inline open-question
  bullets and `Out:`/`In:` links from the Markdown view. Reversal triggers:
  (a) if `RFC-0014` harness evaluations show `> 10%` wrong-RFC selection due
  to missing `Out:`/`In:` links, promote `rfc-summary.md` to a compact card
  layout retaining `Out:`/`In:` (`~13 KB` at 43 RFCs); (b) if concurrent RFC
  PRs hit generated-index merge conflicts on `> 20%` of merges over 30 days,
  move derived index regeneration to a post-merge bot workflow (S1).

## Security and privacy

- **Hostile input isolation (`P10`):** Treat all Markdown files, YAML
  frontmatter, PR bodies, git diffs and filenames as untrusted data. Zero
  `eval()`, zero `shell: true` subprocesses, explicit byte/line caps (`16 KiB`
  frontmatter, `1 MiB` file scan), linear-time non-backtracking regexes,
  `lstat` symlink and repo-root containment checks (`path.resolve`), and
  stripped `GIT_*` environment variables (`TST-6`).
- **Offline and zero-telemetry invariant (`P4`):** All `tools/governance/`,
  `doc-refs.ts` and `governance-diff.ts` commands operate strictly offline;
  external `http(s)://` URLs are excluded from blocking checks.
- **Public repository hygiene (`P11`):** Every diagnostic, error message and
  compiled JSON/Markdown index outputs only repo-relative POSIX paths,
  permanent IDs and counts — omitting home-directory paths, personal emails,
  wall-clock timestamps, raw transcript text and unescaped control/bidi
  characters.
- **Authority separation (`P18`, `REQ-GOV-001`):** Tooling proposes, indexes
  and validates; no script or merge workflow promotes an RFC to `Accepted` or
  mutates `superseded_by` automatically.
- **Residual risks:** Heuristic shorthand detection (`REQ-GOV-084`) can still
  miss novel informal phrasing or flag an unforeseen technical phrase;
  mitigated by default advisory severity on legacy lines, strict enforcement on
  newly added lines and audited `check-refs-allow:` waivers (`REQ-GOV-085`).

## Test plan

Detailed verification tables for all 32 requirements (`REQ-GOV-050` through
`REQ-GOV-100`) — covering real-environment CLI/Git tests (`TC-0040-01`) and
unit, property, integration and negative-control suites (`TC-0040-02`) — live
in
[0040-governance-lifecycle-test-plan.md](../docs/engineering/rfcs/0040-governance-lifecycle-test-plan.md)
under failing feature `F-GOV-003` (`#424`, `P8`).

## Unresolved questions

- None. Commander rulings `D2ffd-001` through `D2ffd-005` settle every design
  question for `#424` (S3).

## Supplements

- [0040-governance-lifecycle-diagrams.md](../docs/engineering/rfcs/0040-governance-lifecycle-diagrams.md):
  single-arrow five-entity graph (`FIG-0040-01`) and `tools/governance/`
  tooling boundary and PR transition flow (`FIG-0040-02`).
- [0040-governance-lifecycle-examples.md](../docs/engineering/rfcs/0040-governance-lifecycle-examples.md):
  strict YAML frontmatter fixtures (`EX-0040-01`), compiled derived index
  snapshots (`EX-0040-02`) and `check:refs`/waiver/PR-transition examples
  (`EX-0040-03`).
- [0040-governance-lifecycle-test-plan.md](../docs/engineering/rfcs/0040-governance-lifecycle-test-plan.md):
  environment verification cases (`TC-0040-01`) and unit, property and
  negative-control verification matrix (`TC-0040-02`).

## Sources

- S1: `docs/research/2ffd-1-rfc-frontmatter-adr-sdlc.md` v1.0 at `ea587bde`
  (61 primary sources, live `markdownlint-cli2 v0.24.2` probes and byte
  measurements executed against `80595d0d`, 2026-12-27).
- S2: Local forensic audit of `docs/engineering/357-*.csv`, 16 `#357` PRs,
  eight `REQ-GOV-003` endpoints (`#23`, `#34`, `#44`, `#77`), 417
  `docs/decisions.md` rows and 96 active repository files at `80595d0d`
  (2026-12-27; findings summarized in
  `docs/plans/424-unified-governance-lifecycle.md` at `ea587bde`).
- S3: `docs/decisions.md` v1.74 at `ea587bde` (`D7141-041`, `D7141-051`,
  `D7141-056`, `D7141-071`, `D40ff-008`, `D65ce-064`, `D2882-019`,
  `D8326-003`, `D8326-004`, `D8326-010`, `D8326-013`, `D8326-016`,
  `D8326-023`, `D8326-024`, `D8efc-001` to `D8efc-004`, `D2ffd-001` to
  `D2ffd-005`).
- S4: Repository governance and tooling files at `ea587bde`:
  `docs/design-principles.md` v1.67, `docs/plans/424-unified-governance-lifecycle.md`,
  `rfcs/README.md`, `rfcs/0000-rfc-process.md`, `rfcs/0005-agent-harness.md`,
  `rfcs/0008-repository-build-release.md`, `rfcs/0015-agentic-development.md`,
  `rfcs/0016-change-delivery-lifecycle.md`, `rfcs/0036-rfc-reader.md`,
  `tools/trace/src/trace.ts`, `tools/trace/src/rfc-reader.ts`,
  `tools/agent-sync/src/sync.ts`, `tools/md-lint/src/pr-review-check.ts` and
  `tools/features/src/features-check.ts`.

[fig1]: ../docs/engineering/rfcs/0040-governance-lifecycle-diagrams.md#fig-0040-01
[fig2]: ../docs/engineering/rfcs/0040-governance-lifecycle-diagrams.md#fig-0040-02
[ex1]: ../docs/engineering/rfcs/0040-governance-lifecycle-examples.md#ex-0040-01
[ex2]: ../docs/engineering/rfcs/0040-governance-lifecycle-examples.md#ex-0040-02
[ex3]: ../docs/engineering/rfcs/0040-governance-lifecycle-examples.md#ex-0040-03
