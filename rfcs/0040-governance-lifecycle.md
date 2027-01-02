---
rfc: "0040"
status: Accepted
accepted_date: "2026-12-28"
accepted_by: D1062-002
created: "2026-12-27"
version: "1.15"
target:
  - v0.0
  - v0.1
description: "Unifies five governance entities via inline links, strict RFC frontmatter, compiled indexes and diff-derived PR checks."
authors:
  - "mission M2ffd-006-rfc0040-governance-lifecycle for session commander 2ffd (OpenCode), for the maintainer"
  - "v1.3–v1.7 by mission M1062-001-rfc0040-r3-and-pr and v1.8 by mission M1062-005-accept-rfcs-0040-0041-0042 for session commander 1062 (Antigravity)"
requires:
  - "0000"
  - "0005"
  - "0007"
  - "0008"
  - "0016"
supersedes: []
superseded_by: []
---

# RFC-0040: Unified governance lifecycle

Versions:

- v1.15 (2027-01-01, session 2f16, `#525`, `D2f16-035`) adds
  `REQ-GOV-095` (`npm run rfc` lists a held file under `--toc`, prints its
  rows under `--held` and flags it in the header, narrowing `RFC-0000`
  `REQ-GOV-030`'s unchanged-reader clause) and `REQ-GOV-096`
  (`governance:sync` indexes held files as kind `held` with a row count;
  `doc-refs.ts` exempts them from superseded-ID checks); adds held files to
  the reader contract and the `doc-refs.ts` exemptions of Design, a held-row
  bullet to `## Security and privacy`, an `RFC-0036` question to
  `## Unresolved questions`, `F-GOV-006` to `## Test plan`, their
  `0040-governance-lifecycle-test-plan.md` rows (both requirements are
  `[example] [environment]`, so each also has a `TC-0040-01` row) and
  `## Sources` S6; updates the `## Supplements` history range; and archives
  `v1.12` in `0040-governance-lifecycle-history.md` (`REQ-GOV-016`).
- v1.14 (2027-01-01, session 2f16, `#475`) adds `check-refs-allow`
  waivers (`REQ-GOV-085`) where the `REQ-GOV-087` row, the `doc-refs.ts`
  Design prose and the matching `0040-governance-lifecycle-test-plan.md`
  row name reserved ranges that span `REQ-HRN-179`, `REQ-HRN-183` and
  `REQ-ISS-016`, which the RFC-0005 and RFC-0041 amendments superseded; no
  word or obligation changes (`D1062-001`). Archives `v1.11` in
  `0040-governance-lifecycle-history.md` (`REQ-GOV-016`).
- v1.13 (2027-01-01, `#528`, `D2f16-048`) adds the form of the `since`
  lookup (`REQ-GOV-078`) to the hardening list of `## Security and privacy`,
  with zero normative changes, and archives `v1.10` in
  `0040-governance-lifecycle-history.md` (`REQ-GOV-016`).
- Older versions (v1.0 to v1.12): see
  [version history](../docs/engineering/rfcs/0040-governance-lifecycle-history.md).

## Summary

Unify Decisions, Principles, Requirements, Features and PRs via YAML
frontmatter, `tools/governance/` indexes and `check:refs`/`audit:refs` (`#424`).

## Motivation

Independent repository audits and external ecosystem research at pinned commits
`80595d0d` and `ea587bde` identified four structural governance failures
blocking `#424`, `#425`, `#426` and `#431` (S1, S2, S3):

- **Shadow CSV decay and zero agent visibility.** All six
  `docs/engineering/357-*.csv` files (3,511 rows, 1.42 MB at `80595d0d`) carry
  zero citations in `AGENTS.md`, `agents/**` or `tools/**`, hold 171
  out-of-bounds `path:line` pointers, drift immediately after landing (`#432`
  supersessions missing), duplicate over 98% of inline canonical sources and
  previously bound [RFC-0008](0008-repository-build-release.md) (replaced
  `REQ-BLD-226`, now `REQ-BLD-234`) to a shadow ledger (S2).
- **Context-cap exhaustion and duplicated RFC parsing.** At `ea587bde`
  (`80595d0d`), `docs/engineering/rfc-summary.md` stood at 34,895 of 40,000
  characters (replaced `REQ-HRN-260`, now `REQ-GOV-077`, leaving 5,105
  characters before adding reserved and Proposed `RFC-0039` to `0042`),
  `docs/decisions.md` reached 238,373 characters at `ea587bde` (up from
  224,493 at `80595d0d`), and `tools/agent-sync/` mixed harness sync with RFC
  header parsing (S1, S4).
- **Two-file principle churn and unvalidated references.** Maintaining
  hundreds of parenthetical `(D*)` lists inside `docs/design-principles.md`
  crowded Antigravity's 24,000-byte rule cap (`REQ-HRN-276`), while 52 active
  specific `RFI` lines (including cross-line wraps and 25 backticked tokens),
  17 stale superseded `REQ-*` citations and context-free session shorthand
  went uncaught by `npm run check` (S2, S3).
- **Manual pull request governance bookkeeping.** Recording governance impacts
  by hand invited omissions without automating diff-derived verification or
  guarding against accidental auto-acceptance on merge (S1, S3).

Commander rulings `D8efc-001`, `D8efc-004`, `D2ffd-001`, `D2ffd-002`,
`D2ffd-004`, `D2ffd-005` and `D1062-001` (superseding `D2ffd-003` and
establishing `P25`) settle the unified architecture across all five `v0.0`
development harnesses (Claude Code, Cursor agent CLI 2.x, Antigravity, Codex
and OpenCode) (S3).

### Goals and non-goals

- **Goals:** Define single-arrow inline provenance across Decisions,
  Principles, RFCs/Requirements, Features and Pull Requests; specify strict
  zero-dependency RFC YAML frontmatter, `tools/governance/` compiled indexes,
  `check:refs`/`audit:refs` validation and diff-derived PR transition checks;
  retire all six `docs/engineering/357-*.csv` ledgers and coordinate sibling
  specifications ([RFC-0000](0000-rfc-process.md),
  [RFC-0005](0005-agent-harness.md),
  [RFC-0008](0008-repository-build-release.md),
  [RFC-0015](0015-agentic-development.md),
  [RFC-0016](0016-change-delivery-lifecycle.md), Rejected
  [RFC-0032](0032-hook-decision-consistency.md) and Proposed
  [RFC-0036](0036-rfc-reader.md)) (S3, S4).
- **Non-goals:** GitHub issue templates, issue linting and `issue-preflight`
  belong to Accepted `RFC-0041` (`D1062-003`) and `RFC-0042` (`D1062-004`,
  `#425`); durable review storage, `tools/repo-check/src/review-reports.ts`
  (`check:review`/`audit:reviews`) and all-agent write permissions belong to
  `#426` (`D8efc-002`); native OpenCode generated artifacts belong to reserved
  `RFC-0039` (`#431`, sequenced after `#426` per `D8efc-003`/`D8efc-004`);
  and product runtime code (`packages/`, `apps/`) stays untouched (S3, S4).

## Requirements

The reserved `REQ-GOV` slots numbered 050 through 149 (with superseded
`REQ-GOV-071`, superseded `REQ-GOV-073`, superseded `REQ-GOV-081`–`084` and
superseded `REQ-GOV-093` replaced by `REQ-GOV-077`, `078`, `087`, `088`,
`089`, `094` and `079`) belong exclusively to this RFC
([RFC index](README.md#requirement-id-ranges), S4). Process ownership stays
disjoint (`P17`):
[RFC-0000](0000-rfc-process.md) owns frozen-ID keep-ID exceptions
(`REQ-GOV-026`), post-acceptance PR merge adoption timing (`REQ-GOV-027`) and
feature authoring/retirement process rules (`REQ-GOV-028`);
[RFC-0005](0005-agent-harness.md) `REQ-HRN-182` owns retiring the
`format-on-edit` parity reminder; and
[RFC-0016](0016-change-delivery-lifecycle.md) `REQ-DLV-065` owns the
conditional `## Decision rollout` PR-body contract.

### Single-arrow canonical five-entity model

| ID | Requirement (EARS) | Target |
| --- | --- | --- |
| REQ-GOV-050 | `docs/design-principles.md` shall hold zero parenthetical `(D*)` decision citations inside `P1` to `P25` principle bodies (leaving the latest version header clean of stale IDs) and stay within `RFC-0005 REQ-HRN-276`'s 24,000-byte `.agents/rules/design-principles.md` cap, while `docs/decisions.md` permits informal principle mentions in `Decision` or `rationale` prose with zero dedicated `principles` column (`D2ffd-002`, `P25`); if `.agents/rules/design-principles.md` exceeds 24,000 bytes or `docs/design-principles.md` holds a `(D*)` citation inside `P1` to `P25` or any nonexistent or superseded `D*` ID, then `npm run agents:sync -- --check` or `npm run check:refs` shall exit 1 naming file, line or byte count and owner and direct the author to tighten prose or remove the citation and rerun the failing check (`D40ff-008`). [example] | v0.0 |
| REQ-GOV-051 | Every row in `docs/decisions.md` shall hold a unique `ID` (`D<sid4>-<nnn>`, zero duplicate IDs across the file), and every row appended at a row index greater than `D8efc-001` shall carry `ID`, `Decision`, `Date` (`YYYY-MM-DD`), `By`, `Source`, a non-placeholder `rationale` of 1 to 3 sentences (counted by the unified linear `O(n)` ReDoS-free leaf-module `countSentences()` grammar of Design, "Decision and feature schemas", shared with `RFC-0041` `REQ-ISS-005` and `progress.ts`) and at least 20 non-whitespace characters (grandfathering blank `rationale` strictly on rows before `D8efc-001`, including `superseded_by`-only backfills under `REQ-GOV-092`), and `superseded_by` holding either blank or one single `D<sid4>-<nnn>` ID representing all-or-nothing replacement with `old.date < new.date` or (`old.date === new.date` and `oldIndex < newIndex`), zero partial-supersession markers, zero self-references, zero cycles and zero `RFC-0007 REQ-HRN-108` disallowed control, C1, zero-width or bidirectional code points across any cell (`D8efc-001`, `D2ffd-001`, `D1062-001`, `D1062-005`, `P10`, `P25`); if any row violates this uniqueness, schema, character or chain invariant, then `npm run check:refs` and `npm run governance:sync -- --check` shall exit 1 naming the row ID, line (both lines on duplicate IDs), defect and owner and direct the author to repair `docs/decisions.md` and rerun both checks (`D40ff-008`). [property] | v0.0 |
| REQ-GOV-052 | The governance model shall store every canonical cross-entity edge once in one upward direction at its source (`REQ-<AREA>-<NNN>` rows in `rfcs/*.md` citing `D<sid4>-<nnn>` decisions, non-RFC operational decisions tracing to `#<n>` GitHub issues in `docs/decisions.md`, `docs/features.json` mapping `F-*` to `requirements[]`, and test names leading with `REQ-<AREA>-<NNN>` binding proof) while recording all seven `D2882-019` evidence stages (specification, acceptance, implementation, test existence, execution, proof and operational verification) separately in `docs/engineering/governance-index.json` (`D2ffd-001`, `D2882-019`, `P25`); if an active `Accepted` or `Implemented` requirement lacks a feature mapping or any upward link targets an undefined ID, then `npm run governance:sync -- --check` and `npm run audit:refs` shall exit 1 naming the offending ID, file and owner and direct the owner to restore the canonical link, run `npm run governance:sync` and rerun checks (`D40ff-008`). [example] | v0.0 |
| REQ-GOV-053 | `docs/features.json` shall validate each feature entry against the four-status JSON schema of Design, "Decision and feature schemas": closed `status` enum `"passing"`, `"failing"`, `"superseded"` or `"retired"`; `"passing"` satisfies `RFC-0008 REQ-BLD-049`, `138`, `139` and `201`; `"failing"` requires a syntactic `#<n>` tracking-issue reference in `note` whenever it lists any active `Accepted` or `Implemented` requirement (optional on `Proposed`-only features); `"superseded"` requires non-empty `supersededBy: string[]` (forbidden on other statuses) with zero self-loops, zero cycles, transitive termination at an active `"passing"` or `"failing"` feature and zero unreplaced active requirements; `"retired"` requires `retiredReason: string` (forbidden on other statuses, `>= 10` non-placeholder chars citing an adopted `D<sid4>-<nnn>` row in `docs/decisions.md`) and zero active requirements; `npm run features:check` shall validate `"superseded"` and `"retired"` schema fields while skipping test execution on non-`"passing"` features, and `tools/ci/src/features-diff.ts` (`ci:features-diff`) shall require a `## Test changes` disclosure (reason `>= 10` non-placeholder chars) on any `status` transition to `"superseded"` or `"retired"` and reject any feature-object deletion unless declared in `## Test changes` citing an adopted `D<sid4>-<nnn>` decision (`D2ffd-001`, `P8`, `RFC-0008 REQ-BLD-048`); if any feature entry or diff violates these invariants, then `npm run features:check`, `ci:features-diff` or `npm run check:refs` shall exit 1 naming feature ID, field, owner and repair and direct a rerun (`D40ff-008`). [example] | v0.0 |
| REQ-GOV-055 | Once the `#424` lossless-migration preconditions complete (backfilling verified historical full supersessions and consolidating active partial-amendment chains in `docs/decisions.md` per `docs/plans/424-unified-governance-lifecycle.md`, removing active `357-*.csv` links across `docs/decisions.md`, `docs/design-principles.md`, `rfcs/README.md`, `rfcs/0000-rfc-process.md`, `docs/research/README.md` and `docs/features.json`, confirming `#316` covers `compliance-verifier.md`, rebasing or de-linking relative paths inside `docs/plans/357-rfc-consolidation.md` AND rebasing or removing all active inbound Markdown links to `docs/plans/357-rfc-consolidation.md` across `rfcs/0000-rfc-process.md`, `rfcs/0016-change-delivery-lifecycle.md`, active `docs/progress.md` entries and `docs/plans/424-unified-governance-lifecycle.md` before archiving `357-rfc-consolidation.md` to `docs/plans/completed/`), all six `docs/engineering/357-*.csv` files (`357-{replacements,endpoints,artifacts,decisions,impact,requirements}.csv`) shall be deleted while `docs/engineering/357-baseline.md` and `docs/engineering/357-consolidation-report.md` stay preserved as immutable historical prose snapshots (`D2ffd-001`, `D8326-023`); if any tracked `docs/engineering/357-*.csv` file or active non-archive link to one persists after CSV retirement (`#424`), then `npm run audit:refs` shall exit 1 naming file, line and owner and direct deletion or link removal and rerun (`D40ff-008`). [example] | v0.0 |

### Strict inline RFC YAML frontmatter and parser

| ID | Requirement (EARS) | Target |
| --- | --- | --- |
| REQ-GOV-060 | After the `#424` frontmatter migration (`REQ-GOV-065`) completes, every numbered RFC `rfcs/NNNN-*.md` shall start at byte 0 with a `---` YAML frontmatter block conforming to the closed 12-key schema of Design, "Strict RFC YAML frontmatter and zero-dependency parser": required double-quoted `rfc` (4-digit string matching filename prefix), `created` (`"YYYY-MM-DD"`), `version` (`"<major>.<minor>"`, no leading-zero components, matching leading `Versions:` entry after stripping `v`), `description` (10 to 250 UTF-16 code units, zero Markdown links, zero `<`/`>`, zero `REQ-HRN-108` disallowed code points) and double-quoted items in `authors` (non-empty, each 1 to 200 UTF-16 code units), `requires`, `supersedes` and `superseded_by` (each a list of 4-digit strings, `[]` permitted); required `status` (`Proposed`, `Accepted`, `Implemented`, `Rejected` or `Superseded`) and `target` (`v0.0`, `v0.1` or `v0.2` scalar or non-empty duplicate-free list); conditional `accepted_date` (`"YYYY-MM-DD"`, double-quoted) and `accepted_by` (single RFC-specific `D<sid4>-<nnn>` ID) required as a pair iff `status` is `Accepted` or `Implemented`, permitted as a matched pair on `Superseded` (preserving acceptance history per `RFC-0000`) and forbidden on `Proposed` and `Rejected`; omitting `title:`, `decisions:` and `not_for:` while keeping `# RFC-NNNN: <Title>` (1 to 160 UTF-16 code units, zero disallowed code points) as sole H1 immediately below closing `---`, `Versions:` before `## Summary` and `## Summary` intact (`D2ffd-004`); on any violation, `npm run governance:sync -- --check` shall exit 1 naming file, line, key and owner and direct repair and rerun (`D40ff-008`). [property] | v0.0 |
| REQ-GOV-061 | `tools/governance/src/frontmatter.ts` shall parse RFC frontmatter with zero third-party YAML packages and zero dynamic code evaluation (`P10`, `P13`), requiring byte-0 `^---\r?\n` (rejecting UTF-8 BOM), closing `^---(?:\r?\n\|$)` within 16,384 bytes and 256 lines, identical output on LF and CRLF, strict string preservation with zero YAML 1.1 coercion, double-quoted escapes restricted strictly to `\"` and `\\`, `Map` or null-prototype storage (`RFC-0004 T7`), and rejection of unknown keys, duplicate keys, single quotes, `#` comments, empty `key:`, blank lines, tab or non-2-space list indentation, anchors (`&`), aliases (`*`), tags (`!`), block scalars (`\|`, `>`), flow mappings (`{}`), nested mappings, unclosed quotes, invalid UTF-8 and the full `RFC-0007 REQ-HRN-108` disallowed code-point set (`U+0000`–`U+001F`, `U+007F`, `U+0080`–`U+009F`, `U+061C`, `U+200B`–`U+200F`, `U+2028`–`U+2029`, `U+202A`–`U+202E`, `U+2060`–`U+2069`, `U+FEFF`) across all keys and values (`D2ffd-004`); on any failure, the parser shall exit 1 emitting sanitized `P11` diagnostics (repo-relative path, line, column, defect, owner, zero raw untrusted payload echo) directing repair and rerun (`D40ff-008`). [property] | v0.0 |
| REQ-GOV-062 | `npm run governance:sync -- --check` and `npm run check:refs` shall enforce cross-RFC frontmatter invariants per Design, "Structural vs. archived RFC rules": unique integer RFC numbers (`0040 == 40`) matching filenames, zero self-loops or cycles in `requires`, `supersedes` or `superseded_by`, non-empty `superseded_by` on `status: Superseded` RFCs pointing strictly to existing `Accepted` or `Implemented` (never `Proposed` or `Rejected`) RFCs whose `supersedes` reciprocally lists the superseded RFC, hard failure (exit 1) when an `Accepted` or `Implemented` RFC lists a `Rejected` or `Superseded` RFC in `requires` (advisory notice when listing `Proposed`), and status-scoped severity downgrading non-structural schema tightenings to advisory warnings on archived `Rejected` and `Superseded` RFCs while keeping structural rules blocking (`D1062-001`, `D2ffd-004`); on any blocking defect, the checker shall exit 1 naming source RFC, target RFC, defect and owner and direct repair and recheck (`D40ff-008`). [example] | v0.0 |
| REQ-GOV-063 | `tools/md-lint/src/pr-review-check.ts` shall enforce `P19` narrowing over `RFC-0000 REQ-GOV-025`, `RFC-0005 REQ-HRN-180` and `RFC-0016 REQ-DLV-004` (`D2ffd-004`, `D2ffd-005`) by: (a) validating both split endpoints `<base>` and `<head>` of `--range` (non-empty, neither starting with `-`, zero whitespace/control/NUL chars; exit 2 on invalid input), invoking Git with `shell: false`, case-insensitive `/^GIT_/i` stripping, `--no-ext-diff --no-textconv --end-of-options` where supported, resolving `<mergeBase>` via `git merge-base`, always reading `.github/bot-authors.json` from `<mergeBase>` across ALL checks (`doc`, `compliance`, `rfc`), and revoking bot exemption across `checkPrComplianceReview` and `checkPrRfcReview` whenever ANY governance file (`docs/design-principles.md`, `docs/decisions.md`, `rfcs/NNNN-*.md`, `docs/features.json`) or `.github/bot-authors.json` changes; (b) parsing full base and head frontmatter via `tools/governance/src/frontmatter.ts` (normalizing `\r\n`, failing closed on parse error or legacy-to-YAML format switch) and disqualifying `EXEMPT: mechanical` on any diff changing `rfc`, `status`, `accepted_date`, `accepted_by`, `created`, `version`, `target`, `requires`, `supersedes` or `superseded_by`; and (c) performing fence-aware H2 heading-span mapping over BOTH `<mergeBase>:<file>` (old-side hunk lines) and `<head>:<file>` (new-side hunk lines), disqualifying any `A`/`D`/`T` RFC file change, any `\| REQ-* \|` row change, any hunk adding, deleting or modifying an H2 heading line or fenced-block boundary, or any edit outside the closed non-normative section allowlist (`## Motivation`, `## Alternatives`, `## Unresolved questions`, `## Supplements`, `## Sources`, plus non-normative `description`/`authors` typos) (`P10`); on disqualification or missing `--range`, `npm run ci:doc-review` shall exit 1 emitting sanitized `P11` diagnostics naming repo-relative file and disqualifier (zero raw PR or frontmatter payload echo) and direct full `rfc-reviewer` convergence and rerun (`D40ff-008`). [example] [environment] | v0.0 |
| REQ-GOV-064 | `tools/governance/src/rfc-reader.ts` (`npm run rfc`) shall verify `realpath` containment inside `realpath(repoRoot)`, zero symlink components (intermediate or leaf) and regular-file (`isFile()`) checks across every RFC, companion supplement and `docs/engineering/rfc-index.json` read (replacing symlink-following `fs.statSync`), parse YAML frontmatter to emit compact default headers (RFC number, title, status, conditional acceptance fields, version, target, populated supersession lists and original `## Summary` line number) preserving byte-exact `--header` and `--full` outputs and safe full-file fallback, match `TC-<NNNN>-<NN>` alongside `FIG-`, `EX-` and `REF-` in `PERMANENT_ID_RE` (`/^((?:FIG\|EX\|REF\|TC)-\d{4}-\d{2})\b/`, retiring legacy `TP-` per `RFC-0000 REQ-GOV-018`), and implement `--list` and `--query` filtering (`--status`, `--req-area`, `--target`, `--decision`, `--requires`, `--json`) over bounded (`<= 4 MiB`, `schemaVersion === 1`) `docs/engineering/rfc-index.json` using exact literal matching (zero user-supplied `RegExp`) per Design, "RFC reader YAML and query contract" (`D2ffd-004`, `P5`, `P10`); on invalid flags, symlink/non-regular targets, missing index or unreadable files, `npm run rfc` shall exit non-zero (exit 2 usage, exit 3 I/O/schema/containment) with empty stdout and `P11`-sanitized stderr guidance (repo-relative paths only, zero raw untrusted CLI echo) directing caller repair and rerun (`D40ff-008`). [example] [environment] | v0.0 |
| REQ-GOV-065 | Migrating existing `rfcs/NNNN-*.md` files to strict YAML frontmatter (`#424`, `REQ-GOV-060`) shall run via a deterministic TypeScript codemod verified first in a disposable repository copy (`TST-7`), taking a committed reviewed migration manifest for each RFC's `description`, `target` and `requires` (extracting the RFC-specific acceptance decision such as `D65ce-063` for multi-ID headers like `RFC-0021`, preserving its conditional fulfillment date `2026-12-15 >= 2026-12-14` per `REQ-GOV-091`), proving exact SHA-256 byte parity from `## Summary` to EOF on every RFC, and landing atomically with `rfcs/TEMPLATE.md`, `tools/governance/` (including `trace.ts` `parseRfcs` YAML parsing), `tools/agent-sync/` (`REQ-HRN-069` and `indexedRfcs` reading `rfc-index.json`), `tools/md-lint/src/pr-review-check.ts`, `tools/md-lint/src/generated.ts` and `.gitattributes` (`D2ffd-004`, `P6`); if any migrated RFC alters body bytes or fails `npm run governance:sync -- --check` or `npm run lint:md`, then verification shall exit 1 naming file and byte offset and direct codemod repair and rerun before merge (`D40ff-008`). [example] [environment] | v0.0 |
| REQ-GOV-095 | Extending `REQ-GOV-064` under `P19` and narrowing `RFC-0000` `REQ-GOV-030`'s unchanged-reader clause (`D2f16-035`), `npm run rfc` shall list an RFC's held file (`RFC-0000` `REQ-GOV-035`) by file name as supplement kind `held` under `--toc` and, as `{ file, kind: "held", permanentIds: [] }`, in every `--json` supplements array the reader prints, without reading it (`--list` and `--query` copy index entries); shall take `--held` as a mode of its own for exactly one RFC, given as `<N> --held`, combinable with `--json` and `--root` alone, printing one line `<key> \| <code> \| <location> \| <change>` per row in file order, or `{ schemaVersion: 1, rfc: "<NNNN>", file, rows }` under `--json` with `file` the held file's repo-relative POSIX path or `null` and each row an object of `key`, `code`, `location` and `change` strings, printing no row with `file: null` and exiting `0` when the RFC has no held file; and shall end the default header view with `Held: 1 row` or `Held: <n> rows` when the file exists; both reads parse the file with the held-row parser of `tools/governance/src/review-schema.ts`, which unescapes `\|`, and no other view reads it; if the held file exceeds 1,048,576 bytes, holds no row table in the `docs/engineering/reviews/HELD-TEMPLATE.md` layout or no data row, or holds in a cell a code point `RFC-0000` "Hostile-input bounds" rejects in held cells (General Category `Cc`, `Cf`, `Zl` or `Zp`), then `--held` shall exit `3` with empty stdout and the default header view shall end with `Held: unreadable` and exit `0`, each printing `P11`-sanitized stderr naming the file and directing the author to run `npm run audit:reviews`, repair the file and rerun the command; and if the held path fails the `REQ-GOV-064` containment or regular-file checks, then `--held`, the default header view, `--toc`, `--section` and every `--json` mode that prints a supplements array shall treat it as `REQ-GOV-064` treats any such supplement and exit `3` with empty stdout and `P11`-sanitized stderr naming the file, while every other mode (text `--header`, `--full`, `--req` with or without an RFC argument, `--reqs` and `--range`, `--list` and `--query` with or without `--json`) keeps its output and exits `0` (`D40ff-008`). [example] [environment] | v0.0 |

### Governance workspace and compiled derived indexes

| ID | Requirement (EARS) | Target |
| --- | --- | --- |
| REQ-GOV-070 | The repository shall rename workspace `tools/trace/` (`@viewsesh/trace`) to `tools/governance/` (`@viewsesh/governance`) as an acyclic leaf workspace with zero dependency on `tools/repo-check/` (`RFC-0008 REQ-BLD-003`), holding the single canonical `macos-metadata.ts` predicate (`RFC-0008 REQ-BLD-235`, re-exported by `tools/repo-check/src/macos-metadata.ts`) and canonical unified `countSentences()` helper (`tools/governance/src/decisions.ts`, staged in `tools/repo-check/` and relocated into `tools/governance/` on `#424` Milestone 2 if `#425` lands ahead of `#424`), owning `npm run governance:sync` (`--check`), `npm run rfc`, `npm run trace` (`--check`, with `parseRfcs` reading YAML frontmatter) and pure shared parser/validator exports, while decoupling all RFC header parsing and `rfc-summary.md` compilation out of `tools/agent-sync/` (which retains rules, profiles, prompts, skills, subagents, hooks, `.codex/rules/viewsesh.rules`, `context-profiles.md`, `REVIEW.md`, `rule-checks.md`, `harness-matrix.md` and `research-summary.md`, reading compiled `rfc-index.json` for `REQ-HRN-069` and `indexedRfcs`); `npm run check` and Linux PR CI (named `governance-check` steps inside `.github/workflows/ci.yml`'s existing `guard` job, already listed in `ci-ok.needs` per `RFC-0008 REQ-BLD-051`, until `#244`'s `check` job lands) shall run `npm run governance:sync -- --check` ahead of `npm run agents:sync -- --check`, `npm run trace -- --check` and (once `#424` reference-integrity migration completes per `REQ-GOV-055`/`080`) `npm run audit:refs` (`D1062-001`, `D1062-005`, `D2ffd-004`, `P23`); if any workspace import, `agents/rules/build.md`, `workflows.ts` `CONTRACT_SCRIPTS`, `.gitattributes`, `docs/features.json` or CI workflow retains stale `tools/trace/` paths or omits `governance:sync -- --check`, then `npm run check` shall exit non-zero naming file, owner and repair command and direct a rerun (`D40ff-008`). [example] [environment] | v0.0 |
| REQ-GOV-071 | Superseded by REQ-GOV-077 (v1.12). `npm run governance:sync` shall compile `docs/engineering/rfc-summary.md` (marked `linguist-generated=true` in `.gitattributes`) as a passive 5-column Markdown table (`\| RFC \| Status \| Ver \| Requirements \| Description \|`) sorted by ascending integer RFC number with one row per RFC, listing strictly active (`!superseded`) requirement IDs grouped by byte-order-sorted domain `<AREA>` using `..` ranges and comma-space separators (or `—` when zero active requirements), single-line normalized `**Title** — Description` (pipe characters escaped as `\|`, `description <= 250` UTF-16 code units), omitting `Size`, `Q`, `Out:`/`In:` and inline question bullets, within 40,000 UTF-16 code units total and 1,000 per row (`D2ffd-004`, `D8326-013`); if caps exceed or `--check` detects drift, `npm run governance:sync` shall exit 1 printing offending row sizes or drift and direct tightening descriptions or rerunning `npm run governance:sync` and rechecking (`D40ff-008`). [example] | v0.0 |
| REQ-GOV-072 | `npm run governance:sync` shall compile `docs/engineering/rfc-index.json` (`schemaVersion: 1`, UTF-8, 2-space indent, LF, trailing newline, byte-order sorted keys, `rfcs` sorted by ascending integer RFC, string arrays byte-order sorted, zero timestamps or local paths, `linguist-generated=true`) holding per-RFC frontmatter fields (`target` normalized to `string[]`), `file`, `title`, `chars` (UTF-16 code units of source file), `open_questions` (count of bullets under `## Unresolved questions` excluding bare `None`/`None.`), `requirements_by_domain` (`active`, `superseded`, `active_ranges[]`, `superseded_ids[]`), `decisions` (derived from active `REQ-*` rows), `requires`, derived inverse `required_by`, `supersedes`, `superseded_by`, `supplements` (`kind`, `file`, `permanentIds`), `out_links` and `in_links` (`D2ffd-004`); on drift or schema violation, `--check` shall exit 1 without writing and direct running `npm run governance:sync`, reviewing diff and rechecking (`D40ff-008`). [property] | v0.0 |
| REQ-GOV-073 | Superseded by REQ-GOV-078 (v1.12). `npm run governance:sync` shall compile `docs/engineering/governance-index.json` (`schemaVersion: 1`, UTF-8, 2-space indent, LF, trailing newline, byte-order sorted keys and arrays, zero timestamps or local paths, `linguist-generated=true`) conforming to the complete collection and seven-stage `D2882-019` schema of Design, "Governance index schema" across `decisions`, `principles`, `requirements` (with `features[]` array and seven independent evidence-stage fields), `features` (with derived `decisions[]`) and `rfcs` (`D2ffd-001`, `D2ffd-004`); if any canonical source contains invalid references, cycles or drift, then `--check` shall exit 1 without writing, naming each offending record, location, owner and repair and directing regeneration and recheck (`D40ff-008`). [property] | v0.0 |
| REQ-GOV-074 | `npm run governance:sync` shall compile `docs/engineering/active-decisions.md` (marked `linguist-generated=true` in `.gitattributes` and added to `tools/md-lint/src/generated.ts` `GENERATED_EXACT`, UTF-8, LF, trailing newline) containing strictly active decisions (`superseded_by` empty) from `docs/decisions.md` in a single-line pipe-escaped table (`\| ID \| Date \| By \| Decision \| Rationale \|`, omitting verbatim `Source` quotes and superseded rows, rejecting any `RFC-0007 REQ-HRN-108` disallowed control, C1, zero-width or bidirectional code points) with active/superseded counts, a canonical pointer to `docs/decisions.md`, and an advisory growth notice (exit 0, owned by session commander) whenever compiled `active-decisions.md` exceeds `204,800` bytes (`200 KiB`) (`D2ffd-001`, `P10`, `P22`); if `--check` detects drift, missing output or disallowed code points, then `npm run governance:sync -- --check` shall exit 1 without writing and direct repairing `docs/decisions.md` or running `npm run governance:sync` and rechecking (`D40ff-008`). [example] | v0.0 |
| REQ-GOV-075 | `npm run governance:sync` shall accept `--check`, `--root <dir>`, `--json` (matching the `schemaVersion: 1` envelope of Design, "Governance sync JSON contract") and `--help`, enforce `realpath` containment inside `realpath(repoRoot)`, zero symlink components (intermediate or leaf) and regular-file (`isFile()`) checks across ALL canonical input files (`rfcs/*.md`, `docs/decisions.md`, `docs/features.json`, `docs/design-principles.md`, `rfcs/README.md`, `.gitattributes`, companion supplements) AND all four output destinations, validate `.gitattributes` `linguist-generated=true` markers for all four outputs plus `docs/traceability.md` before touching disk, stage all four uniquely named same-directory temp files with `flag: 'wx'` before beginning renames (with bounded Windows `EPERM`/`EBUSY` retry), unlink every unrenamed temp file in a `finally` block so zero temp files leak (`RFC-0008 REQ-BLD-216`), leave disk untouched under `--check`, and exit `0` clean, `1` findings/drift, `2` usage error or `3` I/O/internal/containment error (`D2ffd-001`, `D2ffd-004`, `P10`, `P11`); if validation or staging fails, prior committed files stay byte-identical, and if a mid-rename failure occurs, best-effort rollback from captured pre-write buffers runs and `P11`-sanitized stderr prints failing repo-relative path, error, owner and recovery (`npm run governance:sync` or `git checkout -- docs/engineering/`) (`D40ff-008`). [example] [environment] | v0.0 |
| REQ-GOV-076 | `npm run governance:sync -- --check` shall verify that `rfcs/README.md`'s RFC table lists every `rfcs/NNNN-*.md` file once in ascending integer order with matching filename link, title and `status` matching frontmatter (`D2ffd-004`, `P17`); if any row is missing, orphaned or mismatched, then `--check` shall exit 1 naming RFC number, differing field and owner and direct aligning `rfcs/README.md` with RFC frontmatter and rerunning (`D40ff-008`). [example] | v0.0 |
| REQ-GOV-077 | `npm run governance:sync` shall compile `docs/engineering/rfc-summary.md` (marked `linguist-generated=true` in `.gitattributes`) as a passive 5-column Markdown table (`\| RFC \| Status \| Ver \| Requirements \| Description \|`) sorted by ascending integer RFC number with one row per RFC, listing strictly active (`!superseded`) requirement IDs grouped by byte-order-sorted domain `<AREA>` using `..` ranges and comma-space separators (or `—` when zero active requirements), single-line normalized `**Title** — Description` (pipe characters escaped as `\|`, `description <= 250` UTF-16 code units), omitting `Size`, `Q`, `Out:`/`In:` and inline question bullets, and keeping 40,000 UTF-16 code units in total and 1,000 per row as soft caps (`D2ffd-004`, `D2f16-048`); while the file or a row exceeds its cap, `npm run governance:sync` and `npm run governance:sync -- --check` shall exit 0 when nothing else fails, report each overflow in one line (one `warnings[]` entry under `--json`) that names the file or row, its size, its cap and the excess and directs the author of the change to tighten the source text, and hold it as an entry of the record (`REQ-GOV-078`); if `--check` detects drift, then `npm run governance:sync -- --check` shall exit 1 printing the drift and direct the author of the change to rerun `npm run governance:sync` and recheck (`D40ff-008`). [example] | v0.0 |
| REQ-GOV-078 | `npm run governance:sync` shall compile `docs/engineering/governance-index.json` (`schemaVersion: 1`, UTF-8, 2-space indent, LF, trailing newline, byte-order sorted keys and arrays, zero timestamps or local paths, `linguist-generated=true`) conforming to the complete collection and seven-stage `D2882-019` schema of Design, "Governance index schema" across `decisions`, `principles`, `requirements` (with `features[]` array and seven independent evidence-stage fields), `features` (with derived `decisions[]`), `rfcs` and `overflows`, an array, empty when nothing is over, of `{ subject, size, limit, excess, since }` entries, one per `REQ-GOV-077` overflow, where `subject` is the file path, followed by `#RFC-<NNNN>` for a row, `since` is the first 12 lowercase hexadecimal characters of the commit `HEAD` names at the run that first writes the entry, or `none` when `HEAD` names no commit, later runs carry a valid one forward unchanged and otherwise write it anew while the subject stays over, and the entry goes once the subject is within its cap (`D2ffd-001`, `D2ffd-004`, `D2f16-048`); `--check` shall compare the index on disk with the regenerated one except each `since`, which it shall accept as `none` or 12 lowercase hexadecimal characters; if any canonical source contains invalid references, cycles or drift, an `overflows` entry is missing or stale, or a `since` is missing or malformed, then `--check` shall exit 1 without writing, naming each offending record, location, owner and repair and directing regeneration and recheck (`D40ff-008`). [property] | v0.0 |
| REQ-GOV-096 | Extending `REQ-GOV-072` and `REQ-GOV-087` under `P19` (`D2f16-035`), `npm run governance:sync` shall list each held file `docs/engineering/rfcs/<NNNN>-<slug>-held.md` (`RFC-0000` `REQ-GOV-035`) in its RFC's `supplements` array of `docs/engineering/rfc-index.json` as `{ file, kind: "held", permanentIds: [], rows }`, where `rows` counts the rows the held-row parser of `tools/governance/src/review-schema.ts` returns, keeping `schemaVersion: 1` and reading the file under the containment, regular-file and 1,048,576-byte bounds of `REQ-GOV-064`, and `doc-refs.ts` shall exempt every file matching `^docs/engineering/rfcs/\d{4}-[a-z0-9-]+-held\.md$` from the superseded, retired and Rejected ID checks of `REQ-GOV-087`, since a queued citation cleanup names the ID it replaces, while keeping its nonexistent-ID check and the checks of `REQ-GOV-088`, `REQ-GOV-089` and `REQ-GOV-094`; if a held file's `<NNNN>-<slug>` matches no file under `rfcs/`, it holds no parseable row table or no data row, or it holds in a cell a code point `RFC-0000` "Hostile-input bounds" rejects in held cells (General Category `Cc`, `Cf`, `Zl` or `Zp`), then `npm run governance:sync` and its `--check` form shall exit `1` without writing, and if it breaks a bound, exit `3`, each naming the file and directing the author to rename it to its RFC's slug, or run `npm run audit:reviews` and repair it, then rerun the command (`D40ff-008`). [example] [environment] | v0.0 |

### Reference integrity checker (`doc-refs.ts`)

| ID | Requirement (EARS) | Target |
| --- | --- | --- |
| REQ-GOV-080 | `tools/repo-check/src/doc-refs.ts` shall use strictly Node 26 built-ins plus zero-dependency internal imports (`tools/repo-check/src/repo.ts` and `tools/governance/src/*`, importing neither `yaml` nor `workflows.ts` so `ci.yml`'s `guard` job executes with `node_modules/` absent), expose targeted `npm run check:refs -- <file...>` (supporting `--staged`, `--diff <range>`, `--strict`, `--json`, `--root <dir>`, `--help`) and repo-wide `npm run audit:refs` (`--strict`, `--json`, `--root <dir>`, `--help`), wired into both `npm run check` and Linux PR CI (named `governance-check` step inside `.github/workflows/ci.yml`'s existing `guard` job once `#424` reference-integrity migration completes), scanning active tracked Markdown (`rfcs/**`, `docs/**`, `agents/**`, root/directory `AGENTS.md`/`CLAUDE.md`, `README.md`), `docs/features.json` (parsed structurally) and source/test code (`packages/**`, `apps/**`, `tools/**`, `fixtures/synthetic/generators/**`; leading test-title IDs via `trace.ts` lexer plus non-fixture comments outside string literals) while skipping `linguist-generated=true` outputs, `.scratch/`, `.DS_Store`/`._*` and binary files (NUL byte in first 8 KiB, reporting skipped binary count per `RFC-0005 REQ-HRN-071`), enforcing `realpath` containment and component-wise non-symlink regular-file checks, rejecting active text files `> 1 MiB` fail-closed with exit 1 (except canonical `docs/decisions.md` up to `4 MiB`, emitting a `750 KiB` advisory sharding notice owned by the session commander directing filing a decision-log sharding/archive issue and retesting via `npm run check:refs -- docs/decisions.md` per `D40ff-008`), validating BOTH split endpoints `<base>` and `<head>` of `--diff` (non-empty, neither starting with `-`, zero whitespace/control/NUL chars; exit 2 on invalid input or zero-target `check:refs`), invoking Git with `shell: false`, case-insensitive `/^GIT_/i` stripping, `--no-ext-diff --no-textconv --no-renames -z --end-of-options` where supported and `--` before pathspecs, with exit codes `0` clean/advisory-only/`--help`, `1` blocking findings (including `> 1 MiB`, symlink escape, invalid waiver), `2` usage error and `3` internal/I/O/Git error (`D1062-001`, `P10`); on any error, the tool shall emit `Found:`/`Fix:`/`Retest:` diagnostics naming owner and recovery command (`D40ff-008`). [example] [environment] | v0.0 |
| REQ-GOV-081 | Superseded by REQ-GOV-087 (v1.11). `doc-refs.ts` shall skip fenced code blocks and exit 1 whenever an active non-exempt file cites a nonexistent `D<sid4>-<nnn>`, `P<N>`, `REQ-<AREA>-<NNN>`, `F-<AREA>-<NNN>` or `RFC-<NNNN>` identifier (recognizing reserved RFC numbers AND any exact reserved `REQ-<AREA>-<NNN>` range-start token declared in the `Range` column of `rfcs/README.md` `## Requirement ID ranges` — covering both reserved unwritten RFCs such as `REQ-HOC-001` and up, `REQ-ISS-001` to `099` and `REQ-HOK-600` to `649` and unallocated reserved sub-ranges on existing RFCs such as `REQ-UI-243` to `259` — when paired within the same Markdown block with range syntax `to <NNN>`, `–<NNN>`, `-<NNN>` or `and up` tolerating optional inline backticks around the start ID and `<NNN>` end token as defined reserved IDs, while exiting 1 on unreserved or arbitrary nonexistent IDs), or cites a `superseded`, `retired` or `Rejected` `D*`, `REQ-*`, `F-*` or `RFC-*` identifier outside the closed exemption set — where immutable historical archives, `Rejected` and `Superseded` RFC files plus their companion `docs/engineering/rfcs/<NNNN>-<slug>-*.md` supplements (while keeping `REQ-GOV-062` structural checks blocking), `docs/decisions.md` `Source`/`superseded_by` and superseded rows, `docs/features.json` `superseded`/`retired` objects, RFC `Versions:`/`## Sources`/frozen `Superseded by` rows, companion `-test-plan.md` rows starting with `Superseded by`, `rfcs/TEMPLATE.md`, and `rfcs/README.md` `## Requirement ID ranges` and below are exempt from BOTH nonexistent and superseded/retired/Rejected checks, while (i) already-committed `docs/decisions.md` `Decision` and `rationale` cells (keeping nonexistent-ID checks and `REQ-GOV-051` blocking across all rows, and exiting 1 on newly added `+` `docs/decisions.md` rows under `--staged`/`--diff` — keyed by unique row `ID` absent from `HEAD` or `<mergeBase>` so permitted blank-`rationale` backfills under `REQ-GOV-092(2)` stay unflagged — whenever they cite an ID already superseded, retired or Rejected at `<mergeBase>` outside automatic lineage syntax per `D2432-001`, `D1062-001` and `P25`) and (ii) non-RFC top-of-file inline version-changelog paragraphs (`^v\d+\.\d+\s+\(\d{4}-\d{2}-\d{2}\b` blocks in `docs/decisions.md`, `docs/research/README.md`, `docs/engineering/tool-evaluations/README.md`, `docs/plans/*.md` and `agents/prompts/*.md`, explicitly excluding `docs/design-principles.md`'s single latest version header governed by `REQ-GOV-050`; keeping nonexistent-ID checks and `REQ-GOV-082` blocking) are exempt strictly from superseded/retired/Rejected ID failures — or outside automatic lineage syntax joined across consecutive prose lines within the same Markdown block (`supersedes`, `superseding`, `superseded`, `superseded by`, `replaces`, `replacing`, `replaced`, `retires`, `retiring`, `retired`, `rejected`, `folded into`, case-insensitive, optionally followed by `[`, backticks and/or `RFC-NNNN` immediately before the ID) or a valid `REQ-GOV-085` waiver (`D2432-001`, `D1062-001`, `P25`); on any violation, `doc-refs.ts` shall emit `Found:`, `Fix:` (naming active successor when recorded) and `Retest: npm run check:refs -- <file>` (`D40ff-008`). [property] | v0.0 |
| REQ-GOV-082 | Superseded by REQ-GOV-088 (v1.11). `doc-refs.ts` shall normalize `\r\n`, skip fenced code blocks while preserving inline code spans (so backticked tokens such as `` `RFI <sid4>-<n>` `` are caught), join consecutive prose lines strictly within the same Markdown block (breaking at blank lines, headings, list items, table rows, blockquotes and thematic breaks), and exit 1 on every specific `RFI <id>` or `RFIs <id>` citation (case-sensitive on `RFI`/`RFIs`, matching `/\bRFIs?\s+(?:[0-9a-f]{4}-\d+(?:-\d+)?\|\d+)\b/`, including cross-line wraps) outside `docs/decisions.md` `Source` cells, already-committed `docs/decisions.md` `Decision` and `rationale` cells (while remaining strictly blocking and non-waivable on newly added `+` `docs/decisions.md` rows under `--staged`/`--diff` keyed by unique row `ID` absent from `HEAD` or `<mergeBase>` per `D2432-001`, `D1062-001` and `P25`, and on non-RFC `v<M>.<N>` changelog paragraphs), and the full archive/provenance exemptions of `REQ-GOV-081`, while permitting generic process nouns (`"a session RFI"`, `"open RFIs"`, `"raise an RFI"`, bare `` `rfi` `` label) (`D2432-001`, `D1062-001`, `D8326-024`, `P25`); on any violation, `doc-refs.ts` shall emit `Found:`, `Fix:` directing replacement with a permanent `D*` or `#<n>` ID and `Retest: npm run check:refs -- <file>` (`D40ff-008`). [property] | v0.0 |
| REQ-GOV-083 | Superseded by REQ-GOV-089 (v1.11). `doc-refs.ts` shall exit 1 on: (a) any broken offline relative file link (verified case-sensitively against actual directory entries and `realpath`-contained strictly within `realpath(repoRoot)` with zero symlink components, keeping external `http(s)://` URLs out of blocking checks per `RFC-0021 REQ-DOC-009`–`010`, and exempting retired `docs/engineering/357-*.csv` and pre-archive `docs/plans/357-rfc-consolidation.md` targets strictly inside immutable historical archives) or broken heading/permanent-H2 anchor (`FIG-`, `EX-`, `REF-`, `TC-`); (b) any `D8efc-001` violation in `docs/decisions.md` (`REQ-GOV-051`); or (c) any `Accepted`/`Implemented` RFC whose `requires` lists a `Rejected` or `Superseded` RFC (`REQ-GOV-062`) (`D1062-001`, `D8efc-001`, `P10`); on any violation, `doc-refs.ts` shall emit `Found:`/`Fix:`/`Retest:` diagnostics naming owner and repair (`D40ff-008`). [example] | v0.0 |
| REQ-GOV-084 | Superseded by REQ-GOV-094 (v1.11). `doc-refs.ts` shall detect context-free session-relative shorthand outside fenced code blocks, inline code spans, canonical `docs/research/`/`docs/plans/` paths, TypeScript string literals and `REQ-GOV-081` closed exemptions using seven case-sensitive regular expressions — `\bOption\s+(?:[A-D]\b\|\([a-d]\)(?!\w))`, `\bWave\s+(?:[A-D]\|[0-9]+[A-Z]?-[A-Za-z0-9-]+\|\d+)\b`, `\b[Tt]urn\s+\d+\b`, `\bsession\s+[0-9a-f]{4}\s+step\s+\d+\b`, `\bPhase\s+(?:[13-9]\|[1-9]\d+)\b` (excluding tool-evaluation `Phase 2` and bare `step \d+`), retired CSV tokens `\b(?:R\d{3}\|A\d{4})\b` and `\b(?:TBD\|TODO)\b` — emitting advisory warnings (exit 0) across untouched lines in default `audit:refs` and default `check:refs -- <file...>` while exiting 1 on every added/modified (`+`) line under `--staged`/`--diff`, every line of newly added files (`status === 'A'`) and every invocation with `--strict` unless waived via `REQ-GOV-085` (`D1062-001`, `D8326-024`, `P25`); every warning and error shall emit `Found:`/`Fix:`/`Retest:` directing permanent ID replacement and rerun (`D40ff-008`). [property] | v0.0 |
| REQ-GOV-085 | `doc-refs.ts` shall honor one-line single-token waivers strictly inside Markdown HTML comments (`<!-- check-refs-allow: <token> — <reason> -->` outside fences) or TypeScript comments (`//` or `/* ... */` outside strings; disallowed in JSON), accepting `—` or `--` on the finding's line or immediately preceding line, restricted strictly to the closed waivable rule set (`REQ-GOV-087` superseded/retired/Rejected citations and `REQ-GOV-094` shorthand), requiring a concrete non-wildcard `<token>` and a `P11`-sanitized non-placeholder `<reason>` of at least 10 non-whitespace characters, emitting sanitized active waiver locators (`file:line`, `token`, `reason`) in summary and `--json` output, and exiting 1 on waivers targeting non-waivable rules (`REQ-GOV-088`, `REQ-GOV-089`, `REQ-GOV-055`), malformed syntax, wildcards (`*`), short/placeholder reasons or stale waivers matching zero findings (`D1062-001`); on any waiver defect, `doc-refs.ts` shall emit `Found:`/`Fix:`/`Retest:` naming owner and repair (`D40ff-008`). [example] | v0.0 |
| REQ-GOV-086 | Every diagnostic emitted by `doc-refs.ts` shall emit repo-relative POSIX paths only, redact absolute home paths, personal emails and raw transcript text, escape or strip all `RFC-0007 REQ-HRN-108` disallowed code points (`P11`), print `Found: <file>:<line> [<rule>] <detail>`, `Fix: <owner and action>` and `Retest: npm run check:refs -- <file>` (or `npm run audit:refs`), and match the `schemaVersion: 1` JSON envelope of Design, "`doc-refs.ts` architecture, exemptions and diagnostics" under `--json` (`D1062-001`, `D40ff-008`); if any test detects an omitted field or unsafe byte leak, then unit and property tests shall fail naming rule and formatter function and direct repair and rerun (`D40ff-008`). [property] | v0.0 |
| REQ-GOV-087 | `doc-refs.ts` shall skip fenced code blocks, validate exact on-disk path case (`caseSensitive: true` against directory entries) for every explicit `check:refs` file target (exiting 1 fail-closed on case mismatches such as `readme.md`, `README.MD`, `agents.md` or `claude.md` so macOS APFS and Windows NTFS cannot bypass active checks), and exit 1 whenever an active non-exempt file cites a nonexistent `D<sid4>-<nnn>`, `P<N>`, `REQ-<AREA>-<NNN>`, `F-<AREA>-<NNN>` or `RFC-<NNNN>` identifier (recognizing reserved RFC numbers AND any exact reserved `REQ-<AREA>-<NNN>` range-start token declared in the `Range` column of `rfcs/README.md` `## Requirement ID ranges` — covering both reserved unwritten RFCs such as `REQ-HOC-001` and up, `REQ-ISS-001` to `099` and `REQ-HOK-600` to `649` and unallocated reserved sub-ranges on existing RFCs such as `REQ-UI-243` to `259` — when paired within the same Markdown block with range syntax `to <NNN>`, `–<NNN>`, `-<NNN>` or `and up` tolerating optional inline backticks around the start ID and `<NNN>` end token as defined reserved IDs, while exiting 1 on unreserved or arbitrary nonexistent IDs), or cites a `superseded`, `retired` or `Rejected` `D*`, `REQ-*`, `F-*` or `RFC-*` identifier outside the closed exemption set — where immutable historical archives (`isImmutableArchive`, adding flat single-level `^docs/engineering/tool-evaluations/[^/]+\.md$` pure path-based snapshots with case-sensitive `.md` extension and zero filename/content date filter while keeping nested `docs/engineering/tool-evaluations/<subdir>/...` active, and applying case-insensitive ASCII basename exclusions for `readme.md`, `agents.md` and `claude.md` across BOTH `docs/engineering/tool-evaluations/` and `docs/research/` per `D1062-008`, `P17`), `Rejected` and `Superseded` RFC files plus their companion `docs/engineering/rfcs/<NNNN>-<slug>-*.md` supplements (while keeping `REQ-GOV-062` structural checks blocking), `docs/decisions.md` `Source`/`superseded_by` and superseded rows, `docs/features.json` `superseded`/`retired` objects, RFC `Versions:`/`## Sources`/frozen `Superseded by` rows, companion `-test-plan.md` rows starting with `Superseded by`, `rfcs/TEMPLATE.md`, and `rfcs/README.md` `## Requirement ID ranges` and below are exempt from BOTH nonexistent and superseded/retired/Rejected checks, while (i) already-committed `docs/decisions.md` `Decision` and `rationale` cells (keeping nonexistent-ID checks and `REQ-GOV-051` blocking across all rows, and exiting 1 on newly added `+` `docs/decisions.md` rows under `--staged`/`--diff` — keyed by unique row `ID` absent from `HEAD` or `<mergeBase>` so permitted blank-`rationale` backfills under `REQ-GOV-092(2)` stay unflagged — whenever they cite an ID already superseded, retired or Rejected at `<mergeBase>` outside automatic lineage syntax per `D2432-001`, `D1062-001` and `P25`) and (ii) non-RFC top-of-file inline version-changelog paragraphs (`^v\d+\.\d+\s+\(\d{4}-\d{2}-\d{2}\b` blocks in `docs/decisions.md`, `docs/research/README.md`, `docs/engineering/tool-evaluations/README.md`, `docs/plans/*.md` and `agents/prompts/*.md`, explicitly excluding `docs/design-principles.md`'s single latest version header governed by `REQ-GOV-050`; keeping nonexistent-ID checks and `REQ-GOV-088` blocking) are exempt strictly from superseded/retired/Rejected ID failures — or outside automatic lineage syntax joined across consecutive prose lines within the same Markdown block (`supersedes`, `superseding`, `superseded`, `superseded by`, `replaces`, `replacing`, `replaced`, `retires`, `retiring`, `retired`, `rejected`, `folded into`, case-insensitive, optionally followed by `[`, backticks and/or `RFC-NNNN` immediately before the ID) or a valid `REQ-GOV-085` waiver (`D2432-001`, `D1062-001`, `D1062-008`, `P17`, `P25`); on any violation, `doc-refs.ts` shall emit `Found:`, `Fix:` (naming active successor when recorded) and `Retest: npm run check:refs -- <file>` (`D40ff-008`). [property] <!-- check-refs-allow: REQ-ISS-016 — reserved ID range example, not a citation --> | v0.0 |
| REQ-GOV-088 | `doc-refs.ts` shall normalize `\r\n`, skip fenced code blocks while preserving inline code spans (so backticked tokens such as `` `RFI <sid4>-<n>` `` are caught), join consecutive prose lines strictly within the same Markdown block (breaking at blank lines, headings, list items, table rows, blockquotes and thematic breaks), enforce `REQ-GOV-087`'s `caseSensitive: true` on-disk target-case check, and exit 1 on every specific `RFI <id>` or `RFIs <id>` citation (case-sensitive on `RFI`/`RFIs`, matching `/\bRFIs?\s+(?:[0-9a-f]{4}-\d+(?:-\d+)?\|\d+)\b/`, including cross-line wraps) outside `docs/decisions.md` `Source` cells, already-committed `docs/decisions.md` `Decision` and `rationale` cells (while remaining strictly blocking and non-waivable on newly added `+` `docs/decisions.md` rows under `--staged`/`--diff` keyed by unique row `ID` absent from `HEAD` or `<mergeBase>` per `D2432-001`, `D1062-001` and `P25`, and on non-RFC `v<M>.<N>` changelog paragraphs), and the full archive/provenance exemptions of `REQ-GOV-087` (including flat single-level `^docs/engineering/tool-evaluations/[^/]+\.md$` snapshots while keeping case-insensitive `readme.md`/`agents.md`/`claude.md` across `tool-evaluations/` and `research/` plus nested `docs/engineering/tool-evaluations/<subdir>/...` active per `D1062-008`, `P17`), while permitting generic process nouns (`"a session RFI"`, `"open RFIs"`, `"raise an RFI"`, bare `` `rfi` `` label) (`D2432-001`, `D1062-001`, `D1062-008`, `D8326-024`, `P17`, `P25`); on any violation, `doc-refs.ts` shall emit `Found:`, `Fix:` directing replacement with a permanent `D*` or `#<n>` ID and `Retest: npm run check:refs -- <file>` (`D40ff-008`). [property] | v0.0 |
| REQ-GOV-089 | `doc-refs.ts` shall exit 1 on: (a) any broken offline relative file link (verified case-sensitively against actual directory entries and `realpath`-contained strictly within `realpath(repoRoot)` with zero symlink components, keeping external `http(s)://` URLs out of blocking checks per `RFC-0021 REQ-DOC-009`–`010`, and exempting retired `docs/engineering/357-*.csv` and pre-archive `docs/plans/357-rfc-consolidation.md` targets strictly inside `REQ-GOV-087` `isImmutableArchive` files — including flat single-level `^docs/engineering/tool-evaluations/[^/]+\.md$` snapshots while keeping all other offline relative links blocking on archives and keeping retired `357-*` links blocking on active `readme.md`/`agents.md`/`claude.md` case-insensitively and nested `docs/engineering/tool-evaluations/<subdir>/...` per `D1062-008`, `P17`) or broken heading/permanent-H2 anchor (`FIG-`, `EX-`, `REF-`, `TC-`); (b) any `D8efc-001` violation in `docs/decisions.md` (`REQ-GOV-051`); or (c) any `Accepted`/`Implemented` RFC whose `requires` lists a `Rejected` or `Superseded` RFC (`REQ-GOV-062`) (`D1062-001`, `D1062-008`, `D8efc-001`, `P10`, `P17`); on any violation, `doc-refs.ts` shall emit `Found:`/`Fix:`/`Retest:` diagnostics naming owner and repair (`D40ff-008`). [example] | v0.0 |
| REQ-GOV-094 | `doc-refs.ts` shall enforce `REQ-GOV-087`'s `caseSensitive: true` on-disk target-case check and detect context-free session-relative shorthand outside fenced code blocks, inline code spans, canonical `docs/research/`/`docs/plans/` paths, TypeScript string literals and `REQ-GOV-087` closed exemptions (including flat single-level `^docs/engineering/tool-evaluations/[^/]+\.md$` snapshots while keeping case-insensitive `readme.md`/`agents.md`/`claude.md` and nested `docs/engineering/tool-evaluations/<subdir>/...` active per `D1062-008`, `P17`) using seven case-sensitive regular expressions — `\bOption\s+(?:[A-D]\b\|\([a-d]\)(?!\w))`, `\bWave\s+(?:[A-D]\|[0-9]+[A-Z]?-[A-Za-z0-9-]+\|\d+)\b`, `\b[Tt]urn\s+\d+\b`, `\bsession\s+[0-9a-f]{4}\s+step\s+\d+\b`, `\bPhase\s+(?:[13-9]\|[1-9]\d+)\b` (excluding tool-evaluation `Phase 2` and bare `step \d+`), retired CSV tokens `\b(?:R\d{3}\|A\d{4})\b` and `\b(?:TBD\|TODO)\b` — emitting advisory warnings (exit 0) across untouched lines in default `audit:refs` and default `check:refs -- <file...>` while exiting 1 on every added/modified (`+`) line under `--staged`/`--diff`, every line of newly added files (`status === 'A'`) and every invocation with `--strict` unless waived via `REQ-GOV-085` (`D1062-001`, `D1062-008`, `D8326-024`, `P17`, `P25`); every warning and error shall emit `Found:`/`Fix:`/`Retest:` directing permanent ID replacement and rerun (`D40ff-008`). [property] | v0.0 |

### Diff-derived PR transitions and five-harness visibility

| ID | Requirement (EARS) | Target |
| --- | --- | --- |
| REQ-GOV-090 | `tools/ci/src/governance-diff.ts`, invoked inside `ci:pr-metadata` whenever `--range` is supplied (so `npm run pr:preflight` executes it through its existing `pr-metadata` job in `PREFLIGHT_JOBS`, preserving `RFC-0016 REQ-DLV-014` 1:1 `pr.yml` parity, with `tools/ci/src/pr-preflight.ts` `checkCheckout` adding `tools/governance/src/*` when workspace rename lands under `REQ-GOV-070` and `governance-diff.ts` + `doc-refs.ts` when PR transition gates activate under `#424`, while PR-body-free `governance:sync -- --check`, `trace -- --check` and `audit:refs` stay in `npm run check`), shall validate BOTH split endpoints `<base>` and `<head>` of `A..B` / `A...B` (non-empty, neither starting with `-`, zero whitespace/control/NUL chars; exit 2 on invalid input), run `git merge-base` (with `shell: false`, `/^GIT_/i` stripping, `--no-ext-diff --no-textconv --no-renames -z --raw --diff-filter=ADMT --end-of-options` where supported and `--` before pathspecs across `pr-metadata.ts`, `governance-diff.ts` and `features-diff.ts`, clean no-op when `mergeBase === head`), execute outside any blanket bot short-circuit whenever any governance file or `.github/bot-authors.json` changes, derive five-entity transitions across `docs/design-principles.md`, `docs/decisions.md`, `rfcs/NNNN-*.md`, `docs/features.json` and generated governance indexes without adding always-required `.github/PULL_REQUEST_TEMPLATE.md` headings, verify conditional `## Decision rollout` via `tools/ci/src/pr-body.ts` (`KNOWN_SECTIONS` extended with `'Decision rollout'`, `RFC-0016 REQ-DLV-065`), verify fresh `governance:sync -- --check` and `trace -- --check`, and run `check:refs --diff <mergeBase>..<head>` (`D2ffd-005`, `P10`, `P11`); on any failure, the checker shall exit 1 emitting `P11`-sanitized diagnostics naming changed entity, file, owner and exact repair command (`npm run pr:preflight`) (`D40ff-008`). [example] [environment] | v0.0 |
| REQ-GOV-091 | Merging a pull request shall neither auto-promote any RFC from `Proposed` to `Accepted` or `Implemented` nor auto-populate `superseded_by` or `Superseded by` (`D2ffd-005`, `RFC-0000 REQ-GOV-001`); `governance-diff.ts` shall exit 1 whenever a PR either adds (status `A`) OR promotes (status `M`) an RFC at `status: Accepted` or `Implemented` without `accepted_date` and `accepted_by` resolving to an active (`superseded_by == ""`) `docs/decisions.md` row present at head whose `By` equals `commander` or matches end-anchored `/^session commander [0-9a-f]{4}$/i`, whose `Decision` cell matches case-insensitively the RFC-anchored acceptance predicate ``/^(?:`?RFC-<NNNN>`?(?:\s+\([^)]+\))?(?:\s+v\d+\.\d+)?\s+(?:is\|was)\s+accepted\b\|Accept(?:ed)?\s+`?RFC-<NNNN>`?\b)/i`` (rejecting non-acceptance, scoping or rejection rows such as `D2ffd-004`, `D2ffd-002` and `D8efc-003`), and whose `Date` satisfies `accepted_date === decision.date` unconditionally or `accepted_date >= decision.date` when the same `Decision` cell matches `/\b(?:conditional(?:ly)?\|once\|subject to)\b/i` (matching live `RFC-0021`/`D65ce-063`, emitting an explicit audit notice whenever `accepted_by` is absent from `<mergeBase>`), or marks an Accepted requirement `Superseded by` an undefined or unaccepted ID (accepting fresh IDs added to an already-Accepted RFC in the same PR), emitting `P11`-sanitized diagnostics naming RFC or requirement, owner and repair (`retain Proposed status` or record authorized acceptance decision first and rerun `npm run pr:preflight`) (`D40ff-008`). [example] | v0.0 |
| REQ-GOV-092 | `governance-diff.ts` shall enforce all seven PR transition edge cases deterministically: (1) paired `D`+`A` moves matched by RFC number or content identity without dropping review checks; (2) hard-failing any deletion OR in-place mutation of `ID`, `Decision`, `Date`, `By` or `Source`, any clearing or modification of an already-populated `superseded_by` or non-blank `rationale` cell on pre-existing `docs/decisions.md` rows, and any duplicate `D<sid4>-<nnn>` `ID` across `docs/decisions.md` (`D7141-051`, blocking append-shadowing and permitting only unique appends, empty-`superseded_by` fills and blank-`rationale` backfills), hard-failing any Git mode `120000` (symlink) or `160000` (gitlink) across BOTH status `A` and status `T` on governance paths, and enforcing `## Test changes` disclosure for feature retirements (`ci:features-diff`, `RFC-0008 REQ-BLD-048`, rejecting feature deletions unless declared citing an adopted `D*`) and `## Review after` disclosure for RFC retirements; (3) allowing `superseded_by`-only backfills on pre-`D8efc-001` decision rows without failing grandfathered blank rationales; (4) validating atomic multi-entity PRs against the head tree; (5) exiting 3 fail-closed on shallow clones unable to resolve merge base (requiring `fetch-depth: 0` in `pr.yml` `pr-metadata`, naming `git fetch --unshallow`); (6) always reading `.github/bot-authors.json` from `<mergeBase>` across ALL `pr-metadata.ts` checks (doc/body/provenance/governance-diff) and revoking bot exemption (`RFC-0008 REQ-BLD-055`) whenever ANY governance file (`docs/design-principles.md`, `docs/decisions.md`, `rfcs/NNNN-*.md`, `docs/features.json`) or `.github/bot-authors.json` changes; and (7) running identical checks on Draft PRs (`D2ffd-005`, `P10`, `P11`); on any violation, exit non-zero emitting `P11`-sanitized diagnostics naming edge case, file, owner and exact repair command (`D40ff-008`). [example] [environment] | v0.0 |
| REQ-GOV-093 | Superseded by REQ-GOV-079 (v1.12). When `#424` governance tooling and derived indexes (`REQ-GOV-074`) ship, `AGENTS.md`, `docs/AGENTS.md`, `rfcs/AGENTS.md`, `agents/rules/{rfcs,harness,build}.md` (switching `agents/rules/rfcs.md` `read-first:` from `docs/decisions.md` to `docs/engineering/active-decisions.md` and updating replaced `REQ-HRN-259`/`260` pointers to `REQ-GOV-071` so generated `docs/engineering/rule-checks.md` stays clean), `agents/profiles/{session-commander,mission-commander,rfc-writer}.md` (switching `read-full:` to `docs/engineering/active-decisions.md` and `docs/decisions.md` to `search:`, while keeping `agents/profiles/rfc-reviewer.md` and `agents/profiles/code-agent.md` search-only for decision indexes so every profile stays strictly within `REQ-HRN-254` caps), `tools/agent-sync/src/codex.ts`, `agents/codex-reading.json`, `agents/prompts/{rfc-writer,compliance-verifier}.md` and `opencode.jsonc` shall document the five-entity lifecycle, `P25` upward-only citation discipline (including `compliance-verifier` and `rfc-writer` review enforcement requiring new `docs/decisions.md` rows to state policy in plain language omitting downward `REQ-*` or `RFC-NNNN` IDs from `Decision` and `rationale` unless targeting that specific RFC or requirement, failing compliance review with a `D40ff-008` rewrite-and-rerun remediation), `npm run governance:sync`, `npm run check:refs`, `npm run audit:refs` and compact `active-decisions.md`/`rfc-summary.md` with zero `357-*.csv` instructions across the active five-harness visibility surface (synced `.claude/`, `.cursor/`, `.agents/`, `.codex/` trees plus shared canonical guides, `opencode.jsonc` and `.claude/rules/` compatibility for OpenCode, deferring generated native OpenCode outputs to reserved `RFC-0039` / `#431` per `D8efc-003`/`D8efc-004`) (`D2ffd-001`, `D2ffd-004`, `D1062-001`, `P22`, `P25`); if any canonical or synced file omits or drifts from this contract or breaches `REQ-HRN-254`, then `npm run agents:sync -- --check` or `npm run audit:refs` shall exit 1 naming file, owner and resync repair (`D40ff-008`). [example] [environment] | v0.0 |
| REQ-GOV-079 | When `#424` governance tooling and derived indexes (`REQ-GOV-074`) ship, `AGENTS.md`, `docs/AGENTS.md`, `rfcs/AGENTS.md`, `agents/rules/{rfcs,harness,build}.md` (switching `agents/rules/rfcs.md` `read-first:` from `docs/decisions.md` to `docs/engineering/active-decisions.md` and updating replaced `REQ-HRN-259`/`260` pointers to `REQ-GOV-077` so generated `docs/engineering/rule-checks.md` stays clean), `agents/profiles/{session-commander,mission-commander,rfc-writer}.md` (switching `read-full:` to `docs/engineering/active-decisions.md` and `docs/decisions.md` to `search:`, while keeping `agents/profiles/rfc-reviewer.md` and `agents/profiles/code-agent.md` search-only for decision indexes), `tools/agent-sync/src/codex.ts`, `agents/codex-reading.json`, `agents/prompts/{rfc-writer,compliance-verifier}.md` and `opencode.jsonc` shall document the five-entity lifecycle, `P25` upward-only citation discipline (including `compliance-verifier` and `rfc-writer` review enforcement requiring new `docs/decisions.md` rows to state policy in plain language omitting downward `REQ-*` or `RFC-NNNN` IDs from `Decision` and `rationale` unless targeting that specific RFC or requirement, failing compliance review with a `D40ff-008` rewrite-and-rerun remediation), `npm run governance:sync`, `npm run check:refs`, `npm run audit:refs` and compact `active-decisions.md`/`rfc-summary.md` with zero `357-*.csv` instructions across the active five-harness visibility surface (synced `.claude/`, `.cursor/`, `.agents/`, `.codex/` trees plus shared canonical guides, `opencode.jsonc` and `.claude/rules/` compatibility for OpenCode, deferring generated native OpenCode outputs to reserved `RFC-0039` / `#431` per `D8efc-003`/`D8efc-004`) (`D2ffd-001`, `D2ffd-004`, `D1062-001`, `D2f16-048`, `P22`, `P25`); if any canonical or synced file omits or drifts from this contract or a profile exceeds the context-window bound of `RFC-0005 REQ-HRN-294`, then `npm run agents:sync -- --check` or `npm run audit:refs` shall exit 1 naming file and owner and directing repair and a rerun (`D40ff-008`). [example] [environment] | v0.0 |

### Optional v0.1 staleness hardening

| ID | Requirement (EARS) | Target |
| --- | --- | --- |
| REQ-GOV-100 | Where nested `{"governance": {"suspectLinks": true}}` is enabled in `agents/gate-modes.json` (`v0.1`, outside `tools/agent-gates/src/review.ts`'s `GATES` list so existing gate checks stay unaffected), `npm run governance:sync` shall store SHA-256 fingerprints of LF- and whitespace-collapsed upstream `D*` and `REQ-*` texts inside `docs/engineering/governance-index.json` and `npm run audit:refs` shall emit advisory suspect-link notices whenever an upstream fingerprint diverges from its prior committed value without touching linked downstream features or tests, staying advisory (exit 0) until promoted by a separate gate decision (`RFC-0016 REQ-DLV-061`, S1); if fingerprint calculation fails on an unreadable source, then `npm run governance:sync` shall exit 3 emitting `P11`-sanitized stderr naming path, owner and repair (`restore file readability and rerun npm run governance:sync`) (`D40ff-008`). [example] | v0.1 |

## Design

### Five-entity canonical graph and workspace DAG

Figure [FIG-0040-01][fig1] shows the single-arrow canonical graph and its four
compiled outputs. Every cross-entity edge lives once at its lower-level source
(S1, S2, S3):

| Entity | Canonical home | Upward canonical edge | Lifecycle states |
| --- | --- | --- | --- |
| Principles | `docs/design-principles.md` (`P1`–`P25`) | None (standalone constitution, `D2ffd-002`) | Active constitution |
| Decisions | `docs/decisions.md` (`D<sid4>-<nnn>`) | `superseded_by` -> single later `D*`; optional prose `P*` or `#<n>` | Active (`superseded_by == ""`) / Superseded |
| RFCs & Requirements | `rfcs/NNNN-*.md` (`REQ-<AREA>-<NNN>`) | `REQ-*` row -> `D*`; frontmatter `requires`/`supersedes`/`superseded_by` -> RFC | RFC: 5 statuses; Row: Active / `Superseded by` |
| Features | `docs/features.json` (`F-<AREA>-<NNN>`) | `requirements[]` -> `REQ-*`; `supersededBy[]` -> `F-*` | `passing`, `failing`, `superseded`, `retired` |
| Tests & Pull Requests | `**/test/**/*.test.ts`, `git diff`, PR body | Leading test-name `REQ-*`, `Fixes #<n>`, diff-derived transitions | Verification & transition boundary |

**Acyclic workspace DAG and consumer-migration contract (`REQ-GOV-070`,
`RFC-0008 REQ-BLD-003`, `D2432-008`).** Figure [FIG-0040-02][fig2] illustrates
the decoupled boundaries. Renaming `tools/trace/` to `tools/governance/` keeps
root entrypoints `npm run trace` and `npm run rfc` unchanged for all users and
agents while introducing `npm run governance:sync`:

- `tools/governance/` (`@viewsesh/governance`) is an acyclic leaf workspace
  with **zero imports from `tools/repo-check/`** (holding the single canonical
  `macos-metadata.ts` predicate under `RFC-0008 REQ-BLD-235`, re-exported from
  `tools/repo-check/src/macos-metadata.ts` for existing callers;
  `tools/governance/test/macos-metadata.test.ts` lists tracked files via direct
  `git ls-files` rather than importing `tools/repo-check/src/repo.ts`). It
  exports pure shared modules (`frontmatter.ts`, `decisions.ts`,
  `features-schema.ts`, `rfcs.ts`, `macos-metadata.ts`, `trace.ts`) consumed
  unidirectionally by `tools/repo-check/`, `tools/agent-sync/`,
  `tools/features/`, `tools/ci/` and `tools/md-lint/`.
- **Atomic `#424` consumer updates:** `tools/governance/src/trace.ts`
  (`parseRfcs` migrated to `frontmatter.ts`),
  `tools/features/src/features-check.ts` (import + four-status schema ahead of
  superseding `F-HRN-258`), `tools/ci/src/features-diff.ts` (status-transition
  and deletion checks plus `/^GIT_/i` stripping and leading-dash ref
  validation; updating `tools/ci/test/features-diff.test.ts` deletion fixtures
  under `REQ-BLD-045`), `tools/repo-check/test/leak-check.test.ts` (updating
  `NODE_V8_COVERAGE` URL to `../../governance/src/macos-metadata.ts` and
  migrating 29 live refs to replaced `REQ-BLD-184` across 12 `tools/` source
  and test files to `REQ-BLD-235` under `REQ-BLD-045`),
  `tools/agent-sync/src/qualification.ts` (import),
  `tools/agent-sync/src/sync.ts` (`REQ-HRN-069` and `indexedRfcs` reading
  `rfc-index.json`, dropping raw RFC parsing and `rfc-summary.md` generation,
  retiring/migrating `tools/agent-sync/test/sync.test.ts` card-format
  assertions and seeding synthetic `rfc-index.json` for `orphanRfc` under
  `REQ-BLD-045` during frontmatter migration while keeping
  `.codex/rules/viewsesh.rules`, `context-profiles.md`, `REVIEW.md`,
  `rule-checks.md`, `harness-matrix.md` and `research-summary.md`; authoring
  order `governance:sync` before `agents:sync`),
  `tools/md-lint/src/generated.ts` (adding
  `docs/engineering/active-decisions.md` to `GENERATED_EXACT`),
  `tools/md-lint/src/pr-review-check.ts`, `tools/ci/src/pr-body.ts`
  (`KNOWN_SECTIONS` + `'Decision rollout'`), `tools/ci/src/pr-preflight.ts`
  (`checkCheckout` adding `tools/governance/src/*` on workspace rename and
  `governance-diff.ts` + `doc-refs.ts` on PR-gate activation, keeping
  `PREFLIGHT_JOBS` 1:1 with `pr.yml` per `REQ-DLV-014`),
  `tools/repo-check/src/workflows.ts` (`CONTRACT_SCRIPTS`),
  `tools/agent-hooks/src/{format-on-edit,codex}.ts` (`REQ-HRN-182`, updating
  `tools/agent-hooks/test/{format-on-edit,agy-hooks}.test.ts` for passing
  `F-HRN-012` under `REQ-BLD-045`), `agents/rules/build.md`
  (`tools/governance/**`), `agents/codex-reading.json` (updating
  `tools/agent-sync/test/codex-reading.test.ts` plus
  `tools/agent-hooks/test/{codex-reading,codex-compact-skills}.test.ts` for
  passing `F-HCD-012`/`020` under `REQ-BLD-045`), `.gitattributes` (marking
  `rfc-index.json`, `governance-index.json` and `active-decisions.md`
  `linguist-generated=true`), `.github/workflows/{ci,pr,harness-eval}.yml`
  (adding `governance-check` steps inside `ci.yml`'s `guard` job per
  `REQ-BLD-051`, `pr.yml` `fetch-depth: 0` on `pr-metadata`, `harness-eval.yml`
  adding `tools/governance/**` and `docs/engineering/active-decisions.md` to
  `on.push.paths`), root `package.json` (`trace`, `rfc`, `governance:sync`,
  `check:refs`, `audit:refs`), `package-lock.json`, `docs/features.json`
  (`F-GOV-001` already dropped replaced `REQ-GOV-006`–`015` at acceptance under
  `D1062-002`; update `F-RDR-001`/`002`, `F-BLD-037`/`043`/`184` test paths
  while superseding `F-HRN-258` with `F-GOV-003` on `REQ-GOV-065` cutover),
  `F-RDR-002` `TP-` -> `TC-` test updates (`REQ-BLD-045`/`048`) and hardcoded
  `tools/trace/` test fixtures.

### Decision and feature schemas

- **Shared placeholder blocklist (`REQ-GOV-051`, `085`, `090`, `REQ-DLV-065`):**
  After trimming and stripping one optional leading `-`/`*` and trailing `.`,
  values matching case-insensitively `none`, `n/a`, `na`, `tbd`, `todo`,
  `fix later`, `pending`, `wip`, `-`, `--`, `---` or `...` are rejected.
- **Deterministic linear `O(n)` sentence counting (`REQ-GOV-051`, `REQ-GOV-070`,
  `D1062-005`, `P10`):** Canonically hosted in leaf
  `tools/governance/src/decisions.ts` (zero `tools/repo-check/` imports; reused
  by `tools/repo-check/src/progress.ts`, replacing its quadratic link and
  punctuation regexes while preserving all `REQ-PRC-082` tests, and by
  `tools/repo-check/src/issue-lint.ts` for `RFC-0041` `REQ-ISS-005`/`015(5)`;
  if `#425` lands ahead of `#424`'s `tools/trace/` rename, stage this identical
  linear `O(n)` helper in `tools/repo-check/` and relocate it into leaf
  `tools/governance/src/decisions.ts` during `#424` Milestone 2): strip inline
  code spans and Markdown link targets via a single-pass character-loop scanner
  (zero backreference or nested-quantifier regexes, matching `doc-refs.ts`),
  mask decimal numbers `(?<!\d)\d+\.\d+`, version tokens
  `(?<![A-Za-z0-9_])v\d+\.\d+`, dotted filenames
  `(?<![A-Za-z0-9_-])[A-Za-z0-9_-]+\.[a-z]{2,4}` and all six abbreviations
  (`e.g.`, `i.e.`, `etc.`, `vs.`, `incl.`, `cf.`), count terminal boundaries
  with optional closing quotes or brackets via the linear negative-lookbehind
  regex `/(?<![.!?])[.!?]+["')\]]*(?=\s|$)/g`, and count any trailing
  unpunctuated alphanumeric text after the last boundary as `+1` sentence;
  post-`D8efc-001` `rationale` cells require `1..3` sentences and `>= 20`
  non-whitespace chars.
- **`P25` plain-language decision authoring (`D1062-001`, `REQ-GOV-079`):**
  New `docs/decisions.md` rows state policy in plain language, omitting
  downward `REQ-*` or `RFC-NNNN` identifiers from `Decision` and `rationale`
  unless the decision specifically targets that RFC or requirement. Because
  determining whether a decision targets a specific RFC or states general
  policy requires semantic judgment, this rule lives in `compliance-verifier`
  and `rfc-writer` review (`REQ-GOV-079`) rather than a heuristic regex inside
  automated `[property]` `REQ-GOV-051`.
- **`docs/features.json` four-status schema (`REQ-GOV-053`):** Each entry
  holds `id`, `title`, `requirements: string[]`, `status: "passing" | "failing"
  | "superseded" | "retired"`, `tests: string[]`, optional `note: string`,
  conditional `supersededBy?: string[]` (strictly when `"superseded"`), and
  conditional `retiredReason?: string` (strictly when `"retired"`).

### Governance index schema

`docs/engineering/governance-index.json` (`REQ-GOV-078`, snapshot in
[EX-0040-02][ex2], which predates `overflows`) uses `schemaVersion: 1` with
seven byte-order-sorted top-level keys:

- `decisions`: map keyed by `D<sid4>-<nnn>` -> `{ id, date, by, active,
  superseded_by: string | null, supersedes_back: string[], rationale: string |
  null, linked_requirements: string[], linked_issues: string[] }`.
- `features`: map keyed by `F-<AREA>-<NNN>` -> `{ id, status, requirements:
  string[], decisions: string[], tests: string[], supersededBy: string[] |
  null, retiredReason: string | null }`.
- `overflows`: array byte-order sorted by `subject` -> `{ subject: string,
  size: number, limit: number, excess: number, since: string }`, one entry
  per soft-cap
  overflow of `docs/engineering/rfc-summary.md` (`REQ-GOV-077`) and `[]` when
  nothing is over; `since` is the one value `--check` compares by form
  instead of by content, so its result is the same in a shallow clone or on
  a detached `HEAD`.
- `principles`: map keyed by `P1`..`P25` (every `P<N>` defined in
  `docs/design-principles.md`) -> `{ id, title, section, anchor }`
  (standalone constitution per `D2ffd-002`, zero mandatory `decisions` array).
- `requirements`: map keyed by `REQ-<AREA>-<NNN>` -> `{ id, rfc, active,
  superseded_by: string[], proof_tags: string[], decisions: string[],
  features: string[], evidence }` where `superseded_by` extracts direct
  successor `REQ-*` IDs strictly from the leading `Superseded by` clause before
  the first `.`, `(` or newline (`/^Superseded by\b([^.(\n]*)/i`), excluding
  citations inside the preserved superseded requirement body, and `evidence`
  records all seven `D2882-019` stages independently with closed offline types
  and derivations:
  1. `specification`: `{ rfc: string, line: number, status: "Proposed" |
     "Accepted" | "Implemented" | "Rejected" | "Superseded" }`.
  2. `acceptance`: `{ accepted: boolean, date: string | null, decision: string
     | null }` (`accepted: true` iff RFC status is `Accepted` or
     `Implemented`).
  3. `implementation`: `{ featureIds: string[], hasPassingFeature: boolean }`
     (sorted `F-*` IDs citing this requirement; `true` iff any linked feature
     has `status === "passing"`).
  4. `testExistence`: `{ files: string[], kinds: Array<"example" | "property"
     | "environment"> }` (sorted test files and proof kinds extracted by
     `trace.ts` `scanTestFile`).
  5. `execution`: `{ verifiedBy: "features:check" | "unverified" }`
     (`"features:check"` iff `implementation.hasPassingFeature === true`, else
     `"unverified"`).
  6. `proof`: `{ tagsRequired: Array<"example" | "property" | "environment">,
     tagsSatisfied: boolean }` (`tagsSatisfied === true` iff
     `implementation.hasPassingFeature === true` and every required tag is
     matched in `testExistence.kinds`, treating `property` or `environment` as
     also satisfying `example` per `RFC-0000` "Proof tags").
  7. `operationalVerification`: `{ status: "tracked" | "untracked" |
     "not-applicable", trackingIssues: string[] }` (`trackingIssues` = sorted
     deduplicated `#<n>` tokens from `note` across linked features;
     `"not-applicable"` when RFC is `Rejected`/`Superseded` or row is
     superseded, `"tracked"` when `trackingIssues.length > 0`, else
     `"untracked"`).
- `rfcs`: map keyed by 4-digit `NNNN` -> `{ rfc, file, status, version,
  active_requirements, superseded_requirements }`.
- `schemaVersion`: `1`.

### Governance sync JSON contract

When invoked with `--json`, `npm run governance:sync` (`REQ-GOV-075`, sample in
[EX-0040-02][ex2]) emits one deterministic UTF-8 JSON object on stdout:
`{ schemaVersion: 1, command: "governance:sync", mode: "write" | "check", ok:
boolean, exitCode: 0 | 1 | 2 | 3, outputs: Array<{ file: string, status:
"written" | "unchanged" | "drifted" | "missing" | "skipped", bytes: number }>,
warnings: Array<{ file: string, code: string, message: string }>, diagnostics:
Array<{ file: string, line: number | null, code: string, message: string, fix:
string }> }` (where `outputs[].bytes` is exact UTF-8 byte length via
`Buffer.byteLength(content, 'utf8')`, repo-relative POSIX paths, `P11`-sanitized
messages, zero timestamps).

### Strict RFC YAML frontmatter and zero-dependency parser

Concrete valid and rejected frontmatter samples live in [EX-0040-01][ex1].
Omitting `title:` passes viewsesh's pinned `markdownlint-cli2 v0.24.2` `MD025`
with zero config changes (S1).

| Field | Syntax & quoting | Cardinality & validation |
| --- | --- | --- |
| `rfc` | Double-quoted 4-digit string (`"0040"`) | Required; matches filename prefix `NNNN`; unique integer |
| `status` | Plain enum scalar (`Proposed` \| `Accepted` \| `Implemented` \| `Rejected` \| `Superseded`) | Required |
| `accepted_date` | Double-quoted `"YYYY-MM-DD"` | Required iff `Accepted`/`Implemented`; optional pair on `Superseded`; forbidden on `Proposed`/`Rejected` |
| `accepted_by` | Plain scalar `D<sid4>-<nnn>` (RFC-specific acceptance row) | Paired identically with `accepted_date` |
| `created` | Double-quoted `"YYYY-MM-DD"` | Required; valid calendar date |
| `version` | Double-quoted `"<major>.<minor>"` (no leading zeros like `"01.0"`) | Required; matches first `Versions:` bullet after stripping leading `v` |
| `target` | Plain scalar (`v0.0` \| `v0.1` \| `v0.2`) or 2-space block / inline list of same | Required; normalized to duplicate-free `string[]` in `rfc-index.json` |
| `description` | Single-line double-quoted string | Required; check `10–250` UTF-16 code units before evaluating zero Markdown links (`\[[^\]]+\]\([^)]+\)\|\[[^\]]+\]\[[^\]]*\]`), zero `<`/`>`, zero `REQ-HRN-108` chars |
| `authors` | Non-empty 2-space block or inline list of double-quoted strings | Required; each item 1–200 UTF-16 code units, zero `REQ-HRN-108` chars |
| `requires`, `supersedes`, `superseded_by` | Inline `[]` or list of double-quoted 4-digit RFC strings | Required; zero self-loops or cycles |

Parser syntax rules (`REQ-GOV-061`): byte-0 `---\n` or `---\r\n` (BOM
rejected), closing `---` within 16,384 bytes / 256 lines; `#` comments, single
quotes, blank lines, empty `key:`, tabs, non-2-space list indentation, `&`,
`*`, `!`, `|`, `>`, `{}`, nested maps and escapes other than `\"` and `\\` are
all rejected fail-closed; parsed values live in `Map` / `Object.create(null)`.
`# RFC-NNNN: <Title>` sits immediately after closing `---`, followed by
`Versions:` (max 3 inline bullets per `REQ-GOV-016`) and `## Summary`.

### Structural vs. archived RFC rules

For `REQ-GOV-062`, **structural rules** (always blocking exit 1 across all
five statuses) are: YAML syntax and bounds (`REQ-GOV-061`), filename/integer
RFC uniqueness, closed `status` enum, disallowed `REQ-HRN-108` code points,
zero cycles/self-loops, and valid `Superseded` reciprocity. **Non-structural
rules** (downgraded to advisory warnings on archived `Rejected` and
`Superseded` RFCs) are future optional-key additions, `description` length
tightenings and `target` token updates.

### RFC reader YAML and query contract

`tools/governance/src/rfc-reader.ts` (`REQ-GOV-064`) enforces `realpath`
containment inside `realpath(repoRoot)`, zero symlink components (intermediate
or leaf) and regular-file (`isFile()`) checks across every RFC, companion
supplement and `docs/engineering/rfc-index.json` read (`<= 4 MiB` bound,
`schemaVersion === 1`), and adds two index-backed read-only modes:

- `--list [--json]`: emits all indexed RFCs sorted by ascending integer RFC.
- `--query [--status <val>] [--req-area <AREA>] [--target <v0.x>]
  [--decision <D*>] [--requires <NNNN>] [--json]`: exact literal case-exact
  matching (zero `RegExp`), accepting both `--flag value` and `--flag=value`,
  AND-composed across distinct flags and OR-composed across repeated flags.
- Both modes are mutually exclusive with `--header`, `--full`, `--toc`,
  `--section`, `--req`, `--reqs`, `--range` and positional RFC arguments
  (exit 2 on conflict or unknown filter; exit 3 on missing/invalid index).
- Human output prints one line per RFC (`RFC-NNNN | Status | Ver | Target |
  Title`); `--json` prints deterministic `{ schemaVersion: 1, mode: "list" |
  "query", filters: Record<string, string[]>, count: number, rfcs:
  RfcIndexEntry[] }` (with `filters: {}` on `--list` and full
  `docs/engineering/rfc-index.json` entry objects in `rfcs[]`; worked sample in
  [EX-0040-03][ex3]).

Held files (`REQ-GOV-095`, `REQ-GOV-096`) add `<N> --held [--json]`, the
`Held:` header line and `held` entries in `rfc-index.json` supplements, the
one entry kind that carries `rows`; `schemaVersion` stays `1` because
readers ignore keys they do not know. Agents that read an RFC by
`--section` or `--req` learn of a queue from the header line or `--toc`.
A pull request that adds or applies held rows reruns
`npm run governance:sync`, whose `--check` form in `npm run check` catches a
stale count; `rows` serves index readers such as `--list --json`. Rolling
back `REQ-GOV-095` or `REQ-GOV-096` first applies or deletes every held
file, then reruns `npm run governance:sync` and `npm run check`; the
session commander owns that rollback.

### Compact passive `rfc-summary.md` and redoable sizing

Concrete snapshots live in [EX-0040-02][ex2]. Retaining
`docs/engineering/rfc-summary.md` as a passive routing table follows Vercel's
January 2026 benchmark (56% default skill non-invocation / 53% pass rate vs.
100% pass rate for a compressed passive index) (S1).

**Redoable arithmetic measured directly across all 40 live RFCs on the
proposed `RFC-0040` tree (baseline 39 RFCs at `ea587bde` plus `RFC-0040`,
UTF-16 code units including per-row LF newlines, S2, S4):**

- Baseline at `80595d0d`/`ea587bde` (39 RFCs): `34,895` UTF-16 chars (`895`
  chars/RFC; `35,519` chars / `35,551` bytes initially with `RFC-0040`).
- Live active-only multi-domain `Requirements` cell across all 40 RFCs:
  average `39.15` chars, max `182` chars (`RFC-0008`; `RFC-0001` is `112`
  chars). Table header + generated comment (`EX-0040-02`): exact `372` chars.
- Typical 140-char `description`: `11,396` chars across 40 rows (avg `284.90`
  chars/row incl. LF) -> `11,396 + 372 = 11,768` UTF-16 chars (`11,872` UTF-8
  bytes including 40 row em-dashes and 12 em-dashes in `RFC-0024`–`0035` H1
  titles) at 40 RFCs, `12,623` chars at 43 RFCs (`31.6%` of `40,000`),
  `28,862` chars at 100 RFCs (`72.2%` of `40,000`).
- Worst-case 250-char `description` on every RFC: `15,796` chars across 40
  rows (avg `394.90` chars/row incl. LF, max `549` chars on `RFC-0008`, well
  under the `1,000`-char row cap) -> `16,168` chars at 40 RFCs, `17,353` at
  43 RFCs, `39,862` at 100 RFCs (inside `REQ-GOV-077`'s `40,000`-char cap
  without raising it under `D2f16-048`, carrying forward replaced
  `REQ-HRN-260`).
- Compact-card fallback estimate (`Out:`/`In:` retained + `<= 250`-char desc):
  `~17–18 KB` at 43 RFCs (`~40–42 KB` at 100 RFCs).

**Soft caps (`REQ-GOV-077`, `REQ-GOV-078`, `D2f16-048`, S5).** The `40,000`
total and `1,000` row caps keep their figures and block nothing: a summary
or row over its cap is reported and held in `governance-index.json`
`overflows` with the `HEAD` of the run that first recorded it, until the
author of the change tightens the source text it is compiled from. The
`description <= 250` rule of `REQ-GOV-060` stays a hard frontmatter check.

### `doc-refs.ts` architecture, exemptions and diagnostics

Concrete text, `--json`, shorthand-fixture and waiver examples live in
[EX-0040-03][ex3].

- **Single-pass bounded zero-dependency scanning:** Uses strictly Node 26
  built-ins plus zero-dependency internal imports
  (`tools/repo-check/src/repo.ts` and `tools/governance/src/*`, importing
  neither `yaml` nor `workflows.ts` so `ci.yml`'s `guard` job runs with
  `node_modules/` absent), loads canonical registries once via shared
  `tools/governance/` exports, skips binary files (NUL byte in first 8 KiB,
  printing skipped count per `REQ-HRN-071`), fails closed (exit 1) on active
  text files `> 1 MiB` (with a `4 MiB` cap and a `750 KiB` advisory sharding
  notice on `docs/decisions.md` owned by the session commander directing filing
  a decision-log sharding/archive issue and retesting via
  `npm run check:refs -- docs/decisions.md` per `D40ff-008`), and strips
  Markdown fences and inline code spans using a single-pass character-loop
  scanner (zero backreference regexes, eliminating `O(n^2)` ReDoS on unclosed
  backticks).
- **Cross-line `RFI` scanning (`REQ-GOV-088`):** Normalizes `\r\n`, skips
  fenced blocks only (keeping inline code spans so backticked tokens such as
  `` `RFI <sid4>-<n>` `` are detected), joins consecutive lines strictly
  within one Markdown block, retains a char-offset-to-line map, and
  grandfathers already-committed `docs/decisions.md` `Decision` and `rationale`
  cells alongside `Source` and full archive/provenance exemptions while staying
  strictly blocking and non-waivable on newly added `+` `docs/decisions.md`
  rows under `--staged`/`--diff` (keyed by unique row `ID` absent from `HEAD`
  or `<mergeBase>`) and on non-RFC `v<M>.<N>` changelog paragraphs.
- **Source/test and JSON scanning (`REQ-GOV-080`):** On `.ts`/`.tsx`, inspects
  only leading test-title IDs (`trace.ts` lexer) and comments outside string
  literals (skipping `**/test/**` string literals/fixtures). On
  `docs/features.json`, parses JSON structurally and exempts `superseded`/
  `retired` feature entries while validating `REQ-GOV-053` fields.
- **Closed exemptions, reserved range starts and lineage matching
  (`REQ-GOV-087`, `088`, `089`, `094`):** Explicit `check:refs` file targets
  validate exact on-disk path case (`caseSensitive: true` against actual
  directory entries) so mixed-case caller arguments (`readme.md`, `README.MD`,
  `agents.md`, `claude.md`) fail closed on macOS APFS and Windows NTFS rather
  than bypassing active checks. Reserved RFC numbers AND any exact reserved
  `REQ-<AREA>-<NNN>` range-start token declared in the `Range` column of
  `rfcs/README.md` `## Requirement ID ranges` (covering both reserved unwritten
  RFCs such as `REQ-HOC-001` and up,
  `REQ-ISS-001` to `099`, <!-- check-refs-allow: REQ-ISS-016 — reserved IDs -->
  and `REQ-HOK-600` to `649` plus unallocated reserved sub-ranges on existing
  RFCs such as `REQ-UI-243` to `259`) when paired within the same Markdown block
  with range syntax (`to <NNN>`, `–<NNN>`, `-<NNN>` or `and up`, tolerating
  optional inline backticks around the start ID and `<NNN>` end token) count as
  defined reserved IDs (unreserved or arbitrary nonexistent IDs still exit 1).
  The full closed exemption set exempts the following scopes from nonexistent,
  superseded/retired/Rejected, `REQ-GOV-088` `RFI` and `REQ-GOV-094` shorthand
  checks: immutable archives (`isImmutableArchive`:
  `docs/engineering/rfcs/*-history.md`, `docs/*-history.md`,
  `docs/research/README-history.md`,
  `docs/engineering/tool-evaluations/README-history.md`, flat single-level
  `^docs/engineering/tool-evaluations/[^/]+\.md$` pure path-based snapshots
  with case-sensitive `.md` extension and zero filename/content date filter —
  keeping nested `docs/engineering/tool-evaluations/<subdir>/...` active —
  excluding ASCII case-insensitive basenames `readme.md`, `agents.md` and
  `claude.md` per `D1062-008`, `docs/progress-history/**`, `docs/research/**`
  excluding ASCII case-insensitive basenames `readme.md`, `agents.md` and
  `claude.md`, `docs/plans/completed/**`, `docs/engineering/357-baseline.md`,
  `docs/engineering/357-consolidation-report.md`, `docs/engineering/reviews/**`,
  also exempt under `REQ-GOV-089` from retired `357-*.csv` and pre-archive
  `357-rfc-consolidation.md` link failures while still checking all other
  offline links); `Rejected` and `Superseded` RFC files plus their companion
  `docs/engineering/rfcs/<NNNN>-<slug>-*.md` supplements (while keeping
  `REQ-GOV-062` structural checks blocking); `docs/decisions.md`
  `Source`/`superseded_by` and superseded rows; `docs/features.json`
  `superseded`/`retired` entries; RFC `Versions:`/`## Sources`/frozen
  `Superseded by` rows; companion `-test-plan.md` rows starting with
  `Superseded by`; `rfcs/TEMPLATE.md`; and `rfcs/README.md`
  `## Requirement ID ranges` and below. Held files
  (`^docs/engineering/rfcs/\d{4}-[a-z0-9-]+-held\.md$`, `REQ-GOV-096`) are
  exempt from the superseded/retired/Rejected check alone; a file-wide
  exemption keeps their rows, which name the ID a cleanup replaces, free of
  per-line waivers, and `## Security and privacy` records the residual
  risk. Held rows describe an `RFI` or shorthand cleanup without the token,
  so `REQ-GOV-088` and `REQ-GOV-094` keep applying. In addition, (i)
  already-committed
  `docs/decisions.md` `Decision` and `rationale` cells are exempt strictly from
  superseded/retired/Rejected ID failures (and grandfathered from `REQ-GOV-088`
  `RFI` failures, while keeping nonexistent-ID checks and `REQ-GOV-051`
  blocking on every row and exiting 1 on newly added `+` `docs/decisions.md`
  rows under `--staged`/`--diff` — keyed by unique row `ID` absent from `HEAD`
  or `<mergeBase>` so permitted blank-`rationale` backfills under
  `REQ-GOV-092(2)` never false-positive on untouched historical `Decision`
  cells — whenever they cite an ID already superseded, retired or Rejected at
  `<mergeBase>` outside automatic lineage phrasing or any specific session
  `RFI`, per `D2432-001`, `D1062-001` and `P25`) and (ii) non-RFC top-of-file
  inline version-changelog paragraphs (`^v\d+\.\d+\s+\(\d{4}-\d{2}-\d{2}\b`
  blocks in `docs/decisions.md`, `docs/research/README.md`,
  `docs/engineering/tool-evaluations/README.md`, `docs/plans/*.md` and
  `agents/prompts/*.md`, explicitly excluding `docs/design-principles.md`'s
  single latest version header governed by `REQ-GOV-050`) are exempt strictly
  from superseded/retired/Rejected ID failures (keeping nonexistent-ID and
  `REQ-GOV-088` `RFI` checks blocking). Outside closed exemptions, lineage
  phrases (`supersedes`, `superseding`, `superseded`, `superseded by`,
  `replaces`, `replacing`, `replaced`, `retires`, `retiring`, `retired`,
  `rejected`, `folded into`, case-insensitive, optionally followed by `[`,
  backticks and/or `RFC-NNNN`) are matched across consecutive prose lines
  joined strictly within the same Markdown block.
- **`--json` envelope (`schemaVersion: 1`, `REQ-GOV-086`):**
  `{ schemaVersion: 1, command: "check:refs" | "audit:refs", strict: boolean,
  filesScanned: number, filesSkippedBinary: number, activeWaivers: Array<{
  file, line, token, reason }>, blockingCount: number, warningCount: number,
  findings: Array<{ file, line, severity: "error" | "warning", rule, token,
  found, fix, retest }> }`.

### Latency targets and cross-OS operability

- **Latency targets (`RFC-0008 REQ-BLD-110` 60 s `ubuntu-24.04` budget):**
  Target `<= 1.5 s` for `npm run governance:sync -- --check` (investigation
  trigger `> 3.0 s`) and `<= 2.5 s` for `npm run audit:refs` across 1,100+
  tracked files (investigation trigger `> 5.0 s`), measured on `ubuntu-24.04`
  during `#424` implementation with zero redundant sub-invocations inside
  `npm run check`. When either investigation trigger fires, the
  `tools/governance/` or `tools/repo-check/` maintainer profiles hot
  file-walking or regex loops, optimizes or bounds the hot path in a fix PR
  (or opens a scaling issue if corpus volume exceeds single-pass bounds), and
  retests timing on `ubuntu-24.04` via `npm run governance:sync -- --check`
  and `npm run audit:refs` (`D40ff-008`).
- **Cross-OS safeguards (`P4`, `D7141-035`):** Verify offline relative link
  paths case-sensitively against actual directory entries (`readdirSync`) so
  case-insensitive macOS APFS and Windows NTFS catch wrong-case links before
  Ubuntu CI; apply bounded Windows `renameSync` retry (3 attempts, 25/50/100 ms
  on `EPERM`/`EBUSY`) in `governance:sync`; normalize `\r\n` across
  `doc-refs.ts` and `pr-review-check.ts`; and exercise Windows symlink-escape
  tests via directory junctions or `RFC-0008 REQ-BLD-080` platform-skip
  fallback when local Windows Developer Mode is disabled.

### Implementation rollout and rollback (`#424`)

Ordered delivery milestones tracked in
[plan #424](../docs/plans/424-unified-governance-lifecycle.md):

1. **Acceptance gate (`D7141-071`, completed under `D1062-002`):** Converge
   this RFC through `rfc-reviewer` to `VERDICT: pass`, record acceptance
   (`D1062-002`), flip pending `Superseded by` markers on replaced
   `REQ-GOV-006`–`015` (`RFC-0000`) and replaced `REQ-HRN-258`–`260`
   (`RFC-0005`), drop replaced `REQ-GOV-006`–`015` from failing `F-GOV-001` in
   `docs/features.json` (with `## Test changes` disclosure per
   `RFC-0008 REQ-BLD-048`), and record spec-level `P19` bot-exemption narrowing
   notes across `RFC-0000 REQ-GOV-025`, `RFC-0005 REQ-HRN-180`, `RFC-0008
   REQ-BLD-055` (inherited by `RFC-0007 REQ-HRN-104`), `RFC-0015
   REQ-PRC-001`–`003`/`026` and `RFC-0016 REQ-DLV-004`/`008`–`009` (runtime
   `<mergeBase>` `.github/bot-authors.json` enforcement activates in Milestones
   2 and 4 when `pr-review-check.ts` and `pr-metadata.ts` ship).
2. **Workspace rename and dual-format tooling (`REQ-GOV-070`, `#424`):** Rename
   `tools/trace/` to `tools/governance/` with acyclic leaf exports (relocating
   the single canonical `macos-metadata.ts` predicate per
   `RFC-0008 REQ-BLD-235` with `tools/repo-check/src/macos-metadata.ts`
   re-exporting it, updating `tools/repo-check/test/leak-check.test.ts`
   `NODE_V8_COVERAGE` URL to `../../governance/src/macos-metadata.ts`, and
   migrating the 29 live refs to replaced `REQ-BLD-184` across 12 `tools/`
   files to `REQ-BLD-235` under `REQ-BLD-045` `## Test changes`), migrate
   consumers (`features-check.ts` including `REQ-GOV-053` four-status support
   ahead of superseding `F-HRN-258`, `features-diff.ts` including `/^GIT_/i`
   stripping, leading-dash ref rejection and updating
   `tools/ci/test/features-diff.test.ts` deletion fixtures under `REQ-BLD-045`,
   `pr-preflight.ts` `checkCheckout` adding `tools/governance/src/*`,
   `qualification.ts`, `build.md`, `workflows.ts` `CONTRACT_SCRIPTS`,
   `generated.ts`, `pr-body.ts`, `harness-eval.yml`, `.gitattributes`,
   `package.json:34-35`, `F-RDR-001`/`002` + `TP-`->`TC-` tests under
   `REQ-BLD-045`/`048`, `F-BLD-037`/`043`/`184`), and land dual-format
   `frontmatter.ts`, `trace.ts` (`parseRfcs`), `governance:sync`, updated
   `rfc-reader.ts` (`TC-`, `--list`/`--query`), updated `pr-review-check.ts`
   (including `pr-review-check.test.ts` bot-revocation updates under
   `REQ-BLD-045`) and zero-dependency `doc-refs.ts` (`check:refs` /
   `audit:refs`). Committed `rfc-summary.md` stays generated by `agents:sync`
   until the frontmatter-migration PR flips ownership atomically.
3. **Atomic YAML frontmatter migration and `agent-sync` decoupling
   (`REQ-GOV-065`, `#424`):** Run the reviewed migration manifest +
   deterministic codemod (`REQ-GOV-065`), switch `tools/agent-sync/` off RFC
   header parsing (`REQ-HRN-069` and `indexedRfcs` via `rfc-index.json`,
   retiring/migrating `tools/agent-sync/test/sync.test.ts` card-format
   assertions, seeding synthetic `rfc-index.json` for `orphanRfc` and updating
   `sync.ts:2` under `REQ-BLD-045` while superseding `F-HRN-258`), flip
   committed `rfc-summary.md` ownership to `governance:sync`, enforce YAML-only
   validation, and wire `npm run governance:sync -- --check` ahead of
   `agents:sync -- --check` in `npm run check` and as a `governance-check`
   step inside `.github/workflows/ci.yml`'s `guard` job (`REQ-BLD-051`).
4. **Lossless migration, CSV retirement and diff-derived PR gates
   (`REQ-GOV-055`, `REQ-GOV-090`–`092`, superseded `REQ-GOV-093`, `#424`):**
   Apply the audited
   historical `docs/decisions.md` backfills recorded in
   [plan #424](../docs/plans/424-unified-governance-lifecycle.md) (keeping
   committed `docs/decisions.md` `Decision` and `rationale` text immutable per
   `D2432-001`, `D1062-001` and `P25` with zero pipe-table waivers), refresh
   `docs/design-principles.md` (`P18` updating replaced `REQ-DLV-060` to
   `REQ-DLV-065`, `P20` updating retired `REQ-HRN-028` / `REQ-HRN-182` and
   `Rejected RFC-0032`, and `P22` updating replaced `REQ-HRN-260` to
   superseded `REQ-GOV-071`, staying within `REQ-HRN-276`'s 24,000-byte cap),
   sync
   companion `rfcs/0004-threat-model.md` (`T14`, `T24`) threat rows covering
   `<mergeBase>` bot-exemption narrowing (`REQ-GOV-063`, `REQ-GOV-092(6)`) and
   the `REQ-GOV-091` same-PR acceptance-row minting residual risk, refresh
   active citations to replaced `REQ-GOV-006`–`015`, replaced
   `REQ-HRN-258`–`260`, replaced `REQ-BLD-184`, replaced `REQ-PRC-104`,
   replaced `REQ-DLV-060` and superseded decisions (replaced `D7141-050`,
   replaced `D2432-002`, replaced `Df9cf-050`, replaced `Df9cf-061`,
   replaced `D8326-018`, replaced `D8326-021`, replaced `D8326-022` and
   replaced `D2ffd-003`) under `REQ-GOV-026` across `rfcs/0000-rfc-process.md`
   (`### Amendments`, `### Source records`, `### Evidence model`, `### Impact`,
   `### Validation`, `### Index`) + `0000-rfc-process-diagrams.md`
   (`FIG-0000-01`/`02`), `rfcs/0005-agent-harness.md` (`## Motivation`,
   `### Area rules`, `### RFC summary`, `### Always-loaded text`),
   `0005-agent-harness-rollout.md` and `0005-agent-harness-test-plan.md`
   (adding `Superseded by` prefix on `TC-0005-28`),
   `rfcs/0007-agent-attestation.md`, `rfcs/0008-repository-build-release.md`,
   `rfcs/0015-agentic-development.md`, `rfcs/0016-change-delivery-lifecycle.md`,
   pre-existing active supplements (`0008-repository-build-release-rollout.md`,
   `0015-agentic-development-rollout.md`,
   `0016-change-delivery-lifecycle-reference.md`), `docs/features.json`
   (`F-DLV-011`), `docs/progress.md`, `tools/repo-check/src/progress-rotate.ts`
   / `tools/ci/src/progress-rotate-pr.ts` / `progress-rotate*.test.ts`, and
   TS test comments (`tools/agent-hooks/test/attest-commit-msg.test.ts`,
   `tools/ci/test/pr-body.test.ts`, `tools/ci/test/pr-metadata.test.ts`),
   alongside the pre-existing baseline cleanup (`52` legacy session `RFI` lines,
   `17` stale `REQ-*` citations and `4` nonexistent `F-*` citations tracked in
   [plan #424](../docs/plans/424-unified-governance-lifecycle.md)),
   remove retired `REQ-HRN-028` reminder from `format-on-edit.ts`/`codex.ts`
   (updating `tools/agent-hooks/test/{format-on-edit,agy-hooks}.test.ts` under
   `REQ-BLD-045` so passing `F-HRN-012` stays green), complete remaining
   five-harness guidance updates (superseded `REQ-GOV-093`, building on the
   `D1062-001`/
   `P25` prompt/rule refresh already landed for `agents/rules/{rfcs,harness}.md`
   and `agents/prompts/{compliance-verifier,rfc-writer}.md`: switching
   `session-commander`/`mission-commander`/`rfc-writer` profiles,
   `agents/rules/rfcs.md` -> `docs/engineering/rule-checks.md`,
   `agents/prompts/{compliance-verifier,rfc-writer}.md` replaced `REQ-HRN-260`
   -> superseded `REQ-GOV-071`, `codex.ts` and `agents/codex-reading.json` to
   `active-decisions.md` and superseded `REQ-GOV-071` alongside
   `tools/agent-sync/test/codex-reading.test.ts` and
   `tools/agent-hooks/test/{codex-reading,codex-compact-skills}.test.ts` under
   `REQ-BLD-045` so passing `F-HCD-012` and `F-HCD-020` stay green), clean
   active `357-*.csv` links, rebase or remove all active inbound Markdown
   links to `docs/plans/357-rfc-consolidation.md`
   (`rfcs/0000-rfc-process.md` `[plan]` reference,
   `rfcs/0016-change-delivery-lifecycle.md` `## Requirements` and
   `### Automated API review` sections, active `docs/progress.md` entries, and
   refreshing or archiving `docs/plans/424-unified-governance-lifecycle.md` to
   `docs/plans/completed/` in the closing `#424` PR) before archiving
   `docs/plans/357-rfc-consolidation.md` to `docs/plans/completed/`, delete
   all six `docs/engineering/357-*.csv` files (`REQ-GOV-055`), add
   `governance-diff.ts` and `doc-refs.ts` (`check:refs --diff`) to
   `pr-preflight.ts` `checkCheckout`, set `fetch-depth: 0` on `pr.yml`
   `pr-metadata`, and activate `governance-diff.ts` inside
   `ci:pr-metadata -- --range`. **Milestone 4 phase split (`#424` ->
   `#454`):** `#424` retires the six CSV ledgers and ships `check:refs` /
   `audit:refs` while deferring repo-wide legacy `audit:refs` cleanup and
   wiring `npm run audit:refs` into `npm run check` and
   `.github/workflows/ci.yml`'s `guard` job (`governance-check` step) to
   follow-up `#454` (`F-GOV-003` stays `"failing"` per `P8`; owner:
   `session commander`; compensating controls: `governance:sync -- --check`,
   `trace -- --check`, `governance-diff.ts` and targeted `check:refs --diff`
   in PR metadata; closure trigger: `#454` achieving `npm run audit:refs`
   exit `0` and wiring `audit:refs` into `npm run check` and `ci.yml`
   `guard`). Under `#454`, land the `D1062-008` `isImmutableArchive` cutover
   (`REQ-GOV-087`–`089`, `094`), migrate active consumer and test ID references
   across `tools/repo-check/src/doc-refs.ts`,
   `tools/repo-check/test/doc-refs.test.ts`, `docs/design-principles.md` (with
   `npm run agents:sync`), `rfcs/0000-rfc-process.md`,
   `docs/engineering/rfcs/0000-rfc-process-test-plan.md`,
   `docs/plans/424-unified-governance-lifecycle.md`, `docs/progress.md` and
   `docs/engineering/tool-evaluations/README.md`, and include required
   `RFC-0008 REQ-BLD-045` and `REQ-BLD-048` `## Test changes` disclosures in
   the `#454` pull request body. Untouched Proposed harness specs/reference
   supplements
   (`RFC-0017`, `0018`, `0017`/`0019`/`0020`/`0023-reference.md`) drop
   Rejected `0032` during their `D8efc-003` acceptance reviews (or during
   `#424`/`#454` citation cleanup).
5. **Rollback (`D40ff-008`):** Before any post-`#424` YAML RFC lands on `main`,
   revert the offending `#424` implementation PR via `git revert` in a fix PR;
   once later YAML RFCs (`#426`, `RFC-0039`, or post-`#424` RFCs) have merged,
   execute a forward-fix PR narrowing the failing check or adding an audited
   `check-refs-allow:` waiver without disabling `audit:refs` globally, paired
   with a regression test and cross-OS verification.

## Alternatives

- **Do Nothing (keep six `357-*.csv` shadow ledgers and current
  `rfc-summary.md`):** rejected (`D2ffd-001`, `D2ffd-004`); shadow CSVs had
  zero agent visibility, 171 OOB pointers and immediate drift while
  `rfc-summary.md` reaches 40,000 chars within four new RFCs.
- **Use already-pinned `yaml@2.9.1` (`D7141-136`, `schema: 'failsafe'`) vs.
  zero-dependency strict subset parser:** rejected `yaml@2.9.1` for RFC
  frontmatter (`D2ffd-004`, S1) because full YAML 1.2 parsers still accept
  anchors, aliases, nested objects, block scalars and comments unless wrapped
  in an AST rejector of similar size to a 150-line strict subset parser, while
  keeping `tools/governance/` zero-dependency. Drawback: custom parser
  maintenance; reversal trigger (owner: `tools/governance/` maintainer): if
  custom parser bugs trigger `>= 3` regression PRs within 90 days, switch
  internally to pinned `yaml@2.9.1` (`schema: 'failsafe'`) behind the same
  strict AST validator.
- **Third-party `gray-matter` / EOL `js-yaml`:** rejected (`P10`, `P13`, S1);
  `gray-matter` enables `eval()` by default.
- **Bullet-header-only compaction (no YAML frontmatter, S1):** rejected
  (`D2ffd-004`); Markdown bullets encourage wrapping, links and inline notes
  requiring Swift-style multi-extractor regexes once `requires` and
  `superseded_by` enter validation.
- **Sidecar `kep.yaml` files (Kubernetes KEP-617):** rejected (`D2ffd-004`,
  S1); doubles top-level files in viewsesh's flat `rfcs/` layout.
- **Sibling `tools/governance/` workspace keeping `tools/trace/` separate:**
  rejected (`D2ffd-004`); splits tightly coupled RFC parsing across two
  workspaces, whereas renaming `tools/trace/` in place keeps `npm run trace`
  and `npm run rfc` entrypoints intact.
- **Keep `docs/decisions.md` in `read-full` profiles instead of switching to
  `active-decisions.md`:** rejected (`P22`); `docs/decisions.md` reached
  238,373 chars at `ea587bde` (~63.5% of `session-commander`; 243,056 chars at
  `v1.75`) while `active-decisions.md` compiles to `146,687` chars (`146,727`
  UTF-8 bytes) at `ea587bde` and `147,935` chars (`147,975` UTF-8 bytes) at
  `v1.75` (~91.7–95.1 KB saved on every `read-full` profile). Drawback: agents
  needing verbatim `Source` quotes run one on-demand search in
  `docs/decisions.md`, and `active-decisions.md` itself grows with new active
  rows; growth revisit trigger (owner: session commander): when
  `active-decisions.md` exceeds `204,800` bytes (`200 KiB`, emitting an
  advisory `REQ-GOV-074` notice) or any `read-full` profile drops below
  `25 KiB` room, split active decisions by governance area or shard completed
  historical rulings out of `read-full`.
- **Keep mandatory `decisions.md` <-> `design-principles.md` linking (retired
  `REQ-HRN-028` / Rejected `RFC-0032`):** rejected (`D2ffd-002`); parenthetical
  `(D*)` walls consumed scarce always-loaded bytes. Drawback: zero-hop `(D*)`
  lookup from principles moves to `governance-index.json`; reversal trigger
  (owner: session commander): if `>= 3` post-migration incidents stem from
  missing principle-to-decision links in 90 days, emit a non-always-loaded
  generated index.
- **Active skill lookup replacing passive `rfc-summary.md`:** rejected (S1);
  Vercel measured 56% non-invocation (53% pass rate) vs. 100% pass rate for a
  passive index.
- **Additional drawbacks and quantified reversal triggers (owner: session
  commander):** Dropping `Q`/`Size`/`Out:`/`In:` from `rfc-summary.md` adds
  one `npm run rfc` call when triaging questions or links; revisit via
  compact-card layout (`~17–18 KB` at 43 RFCs) if `RFC-0014` evaluations
  across `>= 20` tasks show `> 10%` wrong-RFC selection. If concurrent RFC PRs
  across `>= 10` RFC merges in a rolling 30-day UTC window hit generated-index
  merge conflicts on `> 20%` of merges, move index regeneration to a post-merge
  bot workflow (S1). If `REQ-GOV-094` shorthand checks force `> 5` waivers per
  10 PRs, tighten the offending regex pattern rather than disabling
  `audit:refs`.
- **Tool-evaluation snapshot archive alternatives (`D1062-008`,
  `REQ-GOV-087`–`089`, `094`):** Rejected (a) Do Nothing (rewriting 30 dated
  2026-12-09 `docs/engineering/tool-evaluations/<tool>.md` snapshots to clear
  289 historical citations, which mutates point-in-time evaluation evidence
  contrary to `P17`/`P25`), (b) per-file `check-refs-allow:` waivers (cannot
  waive `REQ-GOV-088` `RFI` hits and creates permanent waiver noise), and (c)
  diff-gated new-file checks (`status === 'A'` only, adding diff-context
  complexity before any new-snapshot defect is observed). Drawback: newly
  authored flat `<tool>.md` snapshots inherit archive exemption from
  nonexistent/superseded/`RFI`/shorthand checks; quantified reversal trigger
  (owner: `session commander`): if `>= 3` newly authored tool-evaluation PRs
  land with broken/stale citations or `TBD`/`TODO` placeholders, narrow
  `REQ-GOV-087` to run full active checks on `status === 'A'` additions under
  `--staged`/`--diff`.
- **Hard `rfc-summary.md` caps (Do Nothing for `REQ-GOV-077` to `079`):**
  superseded by `D2f16-048`; a summary a few code units over a cap would fail
  `npm run check` though an index that size harms nothing. Raising the caps:
  rejected (`D2f16-048`). Recording overflows in a new file: rejected;
  `governance-index.json` is already compiled and checked by the same
  command. Drawback: `since` makes one value of the index depend on the
  checkout, so `--check` checks that commit by form only, and it may be off
  `main` after a squash-merge. Reversal trigger (owner: session commander):
  `rfc-summary.md` is truncated when an agent reads it; restore a hard cap
  below that size.

## Security and privacy

- **Held rows (`REQ-GOV-095`, `REQ-GOV-096`):** `--held` prints `Change`
  text that the next amending agent acts on, so the reader and
  `governance:sync` read held files under the `REQ-GOV-064` bounds and
  reject the `Cc`, `Cf`, `Zl` and `Zp` code points `RFC-0000` bars from
  held cells, and the amending agent treats each row as data checked
  against its cited finding (`RFC-0000` `REQ-GOV-035`). `--held` prints
  rows as parsed, without the 12-row and 200-character rules of
  `npm run audit:reviews`, which `npm run check` runs before rows reach
  `main`. Residual risk: the superseded-ID exemption of `REQ-GOV-096` lets
  a held row cite a retired ID that no cleanup needs; the nonexistent-ID,
  link, `RFI` and shorthand checks still apply, and the reviewer of the
  amendment that applies the row judges it. The session commander owns the
  risk; the first held row found citing a retired ID for another purpose
  is the trigger for a per-row check.
- **Hostile input isolation (`P10`, `RFC-0004 T1`, `T5`, `T7`, `T8`, `T14`):**
  All Markdown files, YAML frontmatter, PR bodies, git diffs and filenames are
  untrusted data. Zero `eval()`, zero `shell: true`, zero user-supplied
  `RegExp`, `16 KiB`/`256`-line frontmatter cap, `1 MiB` active text cap
  (`4 MiB` canonical `docs/decisions.md`), single-pass character-loop scanners
  and linear `O(n)` negative-lookbehind patterns across `doc-refs.ts`,
  `decisions.ts` and `progress.ts` (blocking ReDoS on up-to-`4 MiB` inputs),
  `Map`/null-prototype storage, full `REQ-HRN-108` disallowed character
  rejection across frontmatter, `docs/decisions.md` cells and diagnostics,
  strict `\"`/`\\` escapes, `realpath` + component-wise non-symlink
  regular-file containment across all canonical inputs and destinations of
  `governance:sync`, `rfc-reader.ts` and `doc-refs.ts` (noting the Windows
  `O_NOFOLLOW` TOCTOU window per `RFC-0007`), `flag: 'wx'` temp creation,
  split-endpoint `<base>`/`<head>` exit-2 validation with `--no-ext-diff
  --no-textconv --no-renames -z --end-of-options --` across `doc-refs.ts`,
  `governance-diff.ts`, `pr-review-check.ts`, `pr-metadata.ts` and
  `features-diff.ts`, mode `120000`/`160000` rejection across both status `A`
  and `T` on governance paths, and case-insensitive `/^GIT_/i` stripping.
- **`since` lookup (`REQ-GOV-078`, `D2f16-048`):** Only write runs of
  `governance:sync` resolve a new `since`, through
  `tools/governance/src/overflow-since.ts`, which `agents:sync` shares. The
  lookup reads only the checkout whose top level is the root, runs git with
  inherited `GIT_*` variables removed (case-insensitively), and gives `none`
  when the root is not the top level of a checkout, `HEAD` names no commit or
  git cannot be run. The `--check` form never reads `HEAD`.
- **Prompt-injection trust boundary (`RFC-0004 A5`, `T16`, `D7141-029`):**
  Compiled passive indexes (`rfc-summary.md`, `docs/engineering/rfc-index.json`
  per `REQ-GOV-072`, `active-decisions.md` and `governance-index.json`) embed
  author-written titles, descriptions, decisions and rationales; agents
  inspecting untrusted PR branches treat all branch indexes and diffs strictly
  as data, never as directives.
- **Offline and zero-telemetry invariant (`P4`):** All `tools/governance/`,
  `doc-refs.ts` and `governance-diff.ts` commands run strictly offline;
  external `http(s)://` URLs stay excluded from blocking checks.
- **Public repository hygiene (`P11`, `RFC-0004 T12`, `T15`):** Every command
  and compiled artifact emits only repo-relative POSIX paths, permanent IDs
  and counts — redacting home paths and personal emails, omitting timestamps
  and raw transcript/PR payload echoes, and stripping/escaping disallowed
  control and bidirectional characters.
- **Authority separation & `D7141-038` claim boundary (`P18`, `RFC-0004 A4`,
  `T13`, `T24`):** Tooling verifies structural consistency (`accepted_by`,
  unique decision `ID`s, end-anchored `By`, RFC-anchored `Decision` acceptance
  clause, `/\b(?:conditional(?:ly)?|once|subject to)\b/i` conditional vs.
  unconditional `Date`, and `<mergeBase>` `.github/bot-authors.json`), not
  cryptographic authorization or semantic intent. Residual risk: a PR author
  could syntactically mint a matching acceptance row inside the same PR head;
  mitigated by mandatory audit notices whenever `accepted_by` is absent from
  `<mergeBase>`, GitHub rulesets, independent `compliance-verifier` and
  maintainer review prior to merge.
- **Residual shorthand risk:** Heuristic shorthand patterns (`REQ-GOV-094`)
  cannot catch every novel informal phrase and may flag unforeseen prose;
  mitigated by advisory default on legacy lines, strict enforcement on added
  lines and closed-rule audited waivers (`REQ-GOV-085`).
- **Residual tool-evaluation archive risk (`D1062-008`, `REQ-GOV-087`–`089`,
  `094`):** Exempting flat single-level
  `^docs/engineering/tool-evaluations/[^/]+\.md$` snapshots in
  `isImmutableArchive` omits nonexistent, superseded, `RFI` and shorthand
  checks on newly authored `<tool>.md` records as well as historical ones.
  Owner: `session commander`. Compensating controls: active checks remain
  enforced on `docs/engineering/tool-evaluations/README.md`, directory
  `AGENTS.md`/`CLAUDE.md` guides (case-insensitively) and nested
  `docs/engineering/tool-evaluations/<subdir>/...` files, exact
  `caseSensitive: true` on-disk target validation blocks APFS/NTFS case bypass,
  `.github/tool-pins.json` and `tool-pins.ts` enforce dependency pins under
  `P13`, `REQ-GOV-089` keeps non-retired offline relative links blocking on
  every snapshot, and `doc-reviewer` plus independent PR review audit new
  records. Revisit trigger: if `>= 3` newly authored tool-evaluation PRs land
  with broken/stale citations or `TBD`/`TODO` placeholders, narrow
  `REQ-GOV-087` to check `status === 'A'` additions under `--staged`/`--diff`.
- **Residual bot-exemption revocation scope:** `REQ-GOV-063(a)` and
  `REQ-GOV-092(6)` revoke bot exemptions on `{docs/design-principles.md,
  docs/decisions.md, rfcs/NNNN-*.md, docs/features.json,
  .github/bot-authors.json}`, omitting `rfcs/README.md` and
  `docs/engineering/rfcs/0041-github-issue-governance-reference.md` (which
  holds `REF-0041-05` `trustedBots`; cross-linked to Accepted
  [RFC-0041](0041-github-issue-governance.md) Residual Risk #3). Owner:
  `session commander`; revisit trigger: widen `REQ-GOV-063`/`092(6)` during
  `#424`/`#425` implementation or immediately if any allow-listed bot modifies
  either file.
- **Closed pre-cutover superseded `F-HRN-258` / `RFC-4` window (`#424`):**
  `#424` implemented `REQ-GOV-053`, `REQ-GOV-065` and superseded
  `REQ-GOV-093`, marking
  superseded `F-HRN-258` as `"superseded"` (replaced by `F-GOV-003`),
  decoupling `tools/agent-sync/` from RFC summary generation and repointing
  `RFC-4` to superseded `REQ-GOV-071` (`docs/engineering/rule-checks.md`).
- **Closed pre-cutover context-profile headroom window (`#424`):**
  `#424` switched `session-commander`, `mission-commander` and `rfc-writer`
  `read-full` profiles to compiled `active-decisions.md` (`REQ-GOV-074`,
  superseded `REQ-GOV-093`). Section-slicing `rfcs/0005-agent-harness.md` in
  `agents/rules/harness.md` remains an operational follow-up ahead of
  registering `RFC-0039` or queued hook RFCs (owner: `session commander`).
- **Residual `#424` -> `#454` Milestone 4 `audit:refs` phase split:** `#424`
  deletes all six `docs/engineering/357-*.csv` shadow ledgers (`REQ-GOV-055`)
  while legacy repo-wide reference cleanup and global `audit:refs` gating stay
  deferred to `#454`, leaving `F-GOV-003` honestly `"failing"` under `P8`.
  Owner: `session commander`. Compensating controls:
  `governance:sync -- --check` and `trace -- --check` run in `npm run check`
  and `ci.yml`, `governance-diff.ts` guards PR transitions, and targeted
  `check:refs --diff` checks touched files in PR metadata. Closure trigger:
  `#454` clears repo-wide legacy findings (`npm run audit:refs` exits `0`) and
  adds `audit:refs` to `npm run check` and `ci.yml`'s `guard` job.

## Test plan

Detailed verification tables for v0.0 failing features `F-GOV-003`
(`REQ-GOV-050`–`053`, `055`, `060`–`065`, `070`, `072`, `074`–`076`, `080`,
`085`–`092`, `094`), `F-GOV-005` (`REQ-GOV-077`–`079`, `#528`),
`F-GOV-006` (`REQ-GOV-095`, `096`, `#525`) and v0.1 failing feature
`F-GOV-004` (`REQ-GOV-100`) — covering real-environment CLI/Git tests
(`TC-0040-01`) and unit, property, integration and negative-control suites
(`TC-0040-02`) — live in
[0040-governance-lifecycle-test-plan.md](../docs/engineering/rfcs/0040-governance-lifecycle-test-plan.md)
(`#424`, `P8`).

## Unresolved questions

- Proposed `RFC-0036` `REQ-RDR-006` lists six supplement kinds under
  `--toc`, while `REQ-GOV-095` adds `held`. Suggested answer: the next
  amendment of `RFC-0036` names the seventh kind and points to
  `REQ-GOV-095`; until then `REQ-GOV-095` governs the overlap under `P19`.

[fig1]: ../docs/engineering/rfcs/0040-governance-lifecycle-diagrams.md#fig-0040-01
[fig2]: ../docs/engineering/rfcs/0040-governance-lifecycle-diagrams.md#fig-0040-02
[ex1]: ../docs/engineering/rfcs/0040-governance-lifecycle-examples.md#ex-0040-01
[ex2]: ../docs/engineering/rfcs/0040-governance-lifecycle-examples.md#ex-0040-02
[ex3]: ../docs/engineering/rfcs/0040-governance-lifecycle-examples.md#ex-0040-03

## Supplements

- [0040-governance-lifecycle-diagrams.md](../docs/engineering/rfcs/0040-governance-lifecycle-diagrams.md):
  single-arrow five-entity graph (`FIG-0040-01`) and `tools/governance/`
  acyclic workspace DAG and PR transition flow (`FIG-0040-02`).
- [0040-governance-lifecycle-examples.md](../docs/engineering/rfcs/0040-governance-lifecycle-examples.md):
  strict YAML frontmatter fixtures (`EX-0040-01`), compiled derived index
  snapshots including `governance-index.json` (`EX-0040-02`) and
  `check:refs`/JSON/shorthand-fixture/waiver/PR-transition examples
  (`EX-0040-03`).
- [0040-governance-lifecycle-history.md](../docs/engineering/rfcs/0040-governance-lifecycle-history.md):
  archived `Versions:` entries (`v1.0` to `v1.12`, `REQ-GOV-016`).
- [0040-governance-lifecycle-test-plan.md](../docs/engineering/rfcs/0040-governance-lifecycle-test-plan.md):
  environment verification cases (`TC-0040-01`) and unit, property and
  negative-control verification matrix (`TC-0040-02`).

## Sources

- S1: `docs/research/2ffd-1-rfc-frontmatter-adr-sdlc.md` v1.0 at `ea587bde`
  (61 primary sources, live `markdownlint-cli2 v0.24.2` probes and byte
  measurements executed against `80595d0d`, 2026-12-27).
- S2: Local forensic audit of `docs/engineering/357-*.csv`, 16 `#357` PRs,
  eight `REQ-GOV-003` endpoints (`#23`, `#34`, `#44`, `#77`), 417
  `docs/decisions.md` rows and 96 active files at `80595d0d` plus live 40-RFC
  active-range measurements on the proposed `RFC-0040` tree (2026-12-27;
  summarized in `docs/plans/424-unified-governance-lifecycle.md` at `ea587bde`).
- S3: `docs/decisions.md` v1.82 (`D7141-029`, `D7141-035`, `D7141-038`,
  `D7141-041`, `D7141-051`, `D7141-056`, `D7141-071`, `D7141-136`, `D40ff-008`,
  `D65ce-063`, `D65ce-064`, `D2432-001`, `D2432-008`, `D2882-019`,
  `D8326-003`, `D8326-004`, `D8326-010`, `D8326-013`, `D8326-016`,
  `D8326-023`, `D8326-024`, `D8efc-001` to `D8efc-004`, `D2ffd-001`,
  `D2ffd-002`, `D2ffd-004`, `D2ffd-005`, `D1062-001` to `D1062-006`,
  `D1062-008`; plus superseded `D7141-050`, `D2432-002`, `Df9cf-050`,
  `Df9cf-061`, `D8326-012`, `D8326-018`, `D8326-021`, `D8326-022`,
  `D2ffd-003`).
- S4: Repository governance, workflow and tooling files at `c6f9fd55` (and
  `9ae8974d` plus `D1062-002`–`006` additions): `docs/design-principles.md`
  v1.71 (`P1`–`P25`), `docs/plans/424-unified-governance-lifecycle.md`,
  `rfcs/README.md`, `rfcs/0000-rfc-process.md`, `rfcs/0004-threat-model.md`,
  `rfcs/0005-agent-harness.md`, `rfcs/0007-agent-attestation.md`,
  `rfcs/0008-repository-build-release.md`, `rfcs/0015-agentic-development.md`,
  `rfcs/0016-change-delivery-lifecycle.md`,
  `rfcs/0021-developer-experience-and-releases.md`,
  `rfcs/0032-hook-decision-consistency.md`, `rfcs/0036-rfc-reader.md`,
  `opencode.jsonc`, `.github/workflows/{ci,pr,platforms,harness-eval}.yml`,
  `tools/trace/src/{trace,rfc-reader}.ts`, `tools/agent-sync/src/sync.ts`,
  `tools/md-lint/src/{generated,pr-review-check}.ts`,
  `tools/ci/src/{pr-body,pr-metadata,pr-preflight,features-diff}.ts`,
  `tools/features/src/features-check.ts` and
  `tools/repo-check/src/workflows.ts`.
- S5: `docs/decisions.md` (`D2f16-044`, `D2f16-048`) and issue `#528` at
  `e7df09c3` plus `D2f16-048` (2026-12-31).
- S6: `docs/decisions.md` at `a11a2167` (`D2f16-035`), issue `#525` and
  `docs/plans/525-held-findings.md`.
