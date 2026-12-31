---
rfc: "0000"
status: Accepted
accepted_date: "2026-12-08"
accepted_by: D7141-076
created: "2026-12-08"
version: "1.10"
target:
  - v0.0
description: "Write testable requirements before code; propose, accept, amend and trace obligations through implementation and proof."
authors:
  - "session commander 7141 (Claude Code) for the maintainer"
  - "mission 65ce-29-environment-proof-tag (v1.1)"
  - "mission 560b-3-specification-governance (v1.2)"
  - "mission 560b-4-engineering-delivery (v1.3)"
  - "mission M8326-017-rfc0000-governance-and-rules (v1.4)"
  - "mission M8326-037-rfc-reviewer-adversarial-redesign (v1.5)"
  - "mission M2ffd-006-rfc0040-governance-lifecycle (v1.6)"
  - "mission M1062-005-accept-rfcs-0040-0041-0042 (v1.7)"
  - "mission M1062-010-rfc0038-explore-and-draft-pr (v1.8)"
  - "mission M914e-001-rfcs-readme-0000-to-0003 (v1.9)"
  - "mission M4589-001-docs-and-rfcs (v1.10)"
requires: []
supersedes: []
superseded_by: []
---

# RFC-0000: RFC-lite process

Versions:

- v1.10 (2026-12-30, mission M4589-001-docs-and-rfcs, `#426`) adds
  `REQ-GOV-030` to `034` (`D8efc-002`, `D2ffd-002`, `D1062-001` superseding
  `D2ffd-003`, which superseded `D8326-021`) for unified
  `docs/engineering/reviews/` storage with a closed layout and immutable
  committed reports, single-source
  `docs/engineering/reviews/RRR-TEMPLATE.md` (`P17`), schema-driven
  `tools/repo-check/src/review-reports.ts` (`npm run check:review` and
  `npm run audit:reviews`) over the leaf
  `tools/governance/src/review-schema.ts`, the 14th verdict field `REPORT:`
  in `## RFC review` with merge-base template authority, passing-report
  binding, hostile-input bounds and synchronized multi-RFC rounds, and
  pre-review `docs/decisions.md` commitment; refactors
  `### RFC review contract` to reference `RRR-TEMPLATE.md`, adds
  `### Durable review records` under `## Design` with cutover, rollback,
  thresholds and residual risks, extends `## Alternatives` and
  `## Security and privacy`, adds `TC-0000-02` with paired negative controls
  (`REQ-GOV-029`), leaves all frozen Accepted rows intact (`D7141-041`), and
  archives `v1.7` in `0000-rfc-process-history.md`.
- v1.9 (2026-12-29, mission M914e-001-rfcs-readme-0000-to-0003) updates
  `REQ-GOV-023` (frozen ID retained under `D1062-001`/`REQ-GOV-026`, zero
  behavioral change) and prose lineage wording for `REQ-PRC-012`,
  `REQ-GOV-006` and `D7141-086`, refreshes superseded `D2432-002`,
  `Df9cf-050` and `Df9cf-061` citations to `D2ffd-001`, removes retired
  `357-*.csv` links (`REQ-GOV-055`), rebases the `[plan]` link to
  `docs/plans/completed/357-rfc-consolidation.md`, aligns the `npm run rfc`
  supplement prefix note to canonical `TC-`, and archives `v1.6` in
  `0000-rfc-process-history.md`.
- v1.8 (2026-12-28, M1062-010) adds `REQ-GOV-029` (paired test-plan negative
  controls, `D1062-006`), moves `## Test plan` to
  `0000-rfc-process-test-plan.md` (`TC-0000-01`, `D8326-010`), replaces the
  rejected `RFC-0038` `TC-` note with `REQ-GOV-018`/`RFC-0040` `REQ-GOV-064`,
  and archives `v1.5`.
- Older versions (v1.0 to v1.7): see
  [version history](../docs/engineering/rfcs/0000-rfc-process-history.md).

## Summary

Write testable requirements before code. Use this RFC to propose,
accept, amend and trace each obligation through implementation and proof.

## Motivation

The [baseline](../docs/engineering/357-baseline.md) found merged proposals
and tests still naming replaced IDs (S1). This RFC incorporates the
[RFC-0008 amendments](0008-repository-build-release.md#amendments-to-rfc-0000)
identified in [#195](https://github.com/nobul-tech/viewsesh/issues/195)
(S2). RFC-0008 retains the script contracts.

## When an RFC is needed

| Start or amend an RFC | Keep the existing contract |
| --- | --- |
| A new feature or harness adapter | A bug fix with a regression test |
| A change to the data model, export format, hashing or provenance | A refactor preserving behavior |
| A new dependency in `packages/` or `apps/` | A dependency patch |
| A change to harness behavior, including instructions or hooks | Documentation of existing behavior |

## Lifecycle

The commander accepts an RFC by word in session. Under D7141-071 the
session commander may accept it after checking this process and every
applicable decision and principle. The session commander records the
version, date, authority and words or delegation in the [log][log] and
lands status and [index][register] changes by PR on `main` (D7141-056).
Keep conditional acceptance pending until the conditions have evidence.
Refer missing records to the session commander before relying on them.

| Status | Meaning |
| --- | --- |
| Proposed | Open to revision, including after merge. An already adopted decision still governs its own scope. |
| Accepted | Requirements bind. Register the active rows in [features](../docs/features.json), with unproved work marked `failing`. |
| Implemented | Every active obligation has passing tests of the required kinds against the actual subject. Maintain those obligations and their evidence. |
| Rejected | Retain the proposal and the reason for rejecting it. |
| Superseded | One or more adopted RFCs cover the entire prior contract. Name each successor in the header and link back from each successor. |

Amend Accepted or Implemented RFCs by versioned PR. Preserve acceptance
history. If an amendment leaves a live obligation unproved, return to
Accepted and repeat the affected checks before restoring Implemented.
Partial replacement keeps the document active.

## Requirements

Under this heading, use one testable EARS sentence per ID (S3). Start
each requirement table with the columns `ID` and `Requirement (EARS)`.
Give planned changes a target version. Reserve deadlines for gates and
security. For every failure, specify or link the action, owner and
retest (REQ-PRC-015, D40ff-008).

| Pattern | Form |
| --- | --- |
| Ubiquitous | The `<system>` shall `<response>`. |
| Event | When `<trigger>`, the `<system>` shall `<response>`. |
| State | While `<state>`, the `<system>` shall `<response>`. |
| Unwanted | If `<condition>`, then the `<system>` shall `<response>`. |
| Optional | Where `<feature>`, the `<system>` shall `<response>`. |

Choose each `REQ-<AREA>-<NNN>` within the RFC's [reserved ranges][ranges].
These include build (`BLD`), search (`SRC`), paths (`PTH`), logging
(`LOG`), process (`PRC`) and governance (`GOV`). Check pending PRs,
recovered proposals and holds. Resolve collisions with the owners
before assignment. Define each ID in one table. While an RFC is
Proposed, an ID may change with its references. Preserve earlier links
in history.

### Governance for v0.0

[Issue #357](https://github.com/nobul-tech/viewsesh/issues/357) tracks
the planned checks. The [design](#design) defines recovery.

| ID | Requirement (EARS) |
| --- | --- |
| REQ-GOV-001 | When a proposal merges without an effective acceptance, the session commander shall retain Proposed status in both RFC and index. [example] |
| REQ-GOV-002 | When adopted decisions, requirements or principles conflict, the owner shall apply the latest original adoption only to the overlap, ignoring later repetitions and unadopted proposals. [example] |
| REQ-GOV-003 | If authority, order or scope is unclear, then the owner shall hold the disputed change, request a ruling with evidence and a suggested resolution, and recheck it after the ruling. [example] |
| REQ-GOV-004 | Superseded by REQ-GOV-026 (v1.6). When amending a frozen requirement, the author shall follow the ID transition in [Amendments](#amendments), retaining an ID for the environment-only exception. [example] |
| REQ-GOV-005 | When a decision, requirement or principle is fully superseded, the author shall link every displaced clause to all its adopted successors and preserve the original text and provenance. [example] |
| REQ-GOV-006 | Superseded by REQ-GOV-051, REQ-GOV-052, REQ-GOV-053 (v1.7). When a replacement is partial, the author shall identify each replaced clause and the active home and proof obligation of each surviving clause. [example] |
| REQ-GOV-007 | Superseded by REQ-GOV-051, REQ-GOV-052, REQ-GOV-053, REQ-GOV-060 (v1.7). The author shall record both endpoints of every relationship in machine-readable form at their canonical sources, with stable identities, original dates, authorities, references and changed and retained scope. [example] |
| REQ-GOV-008 | Superseded by REQ-GOV-052, REQ-GOV-073, REQ-DLV-065 (v1.7). When documenting a relationship, the owner shall trace the blast radius from each decision through the affected requirements and features to each artifact, preserving every route to a shared artifact. [example] |
| REQ-GOV-009 | Superseded by REQ-DLV-065, REQ-GOV-055, REQ-GOV-090 (v1.7). The owner shall give every affected artifact an action, specific change, responsible owner, status, remaining work and evidence under [Impact](#impact). [example] |
| REQ-GOV-010 | Superseded by REQ-GOV-052, REQ-GOV-073 (v1.7). The owner shall record specification, acceptance, implementation, test existence, successful execution by revision, proof and operational verification separately. [example] |
| REQ-GOV-011 | Superseded by REQ-GOV-051, REQ-GOV-062, REQ-GOV-073, REQ-GOV-081, REQ-GOV-083 (v1.7). If a relationship or impact record violates [Validation](#validation), then the checker shall reject the input with the recovery report of REQ-GOV-015. [property] |
| REQ-GOV-012 | Superseded by REQ-GOV-052, REQ-GOV-053, REQ-GOV-081 (v1.7). If a feature cites an undefined or fully superseded ID, or a binding obligation lacks a feature, then the checker shall fail with the affected IDs and direct the feature owner to restore the active mappings and rerun validation. [example] |
| REQ-GOV-013 | Superseded by REQ-GOV-072, REQ-GOV-073 (v1.7). When given valid sources, the generator shall produce a deterministic bidirectional index under [Index](#index), retaining intermediate and split targets. [property] |
| REQ-GOV-014 | Superseded by REQ-GOV-072, REQ-GOV-073, REQ-GOV-074, REQ-GOV-075 (v1.7). If the committed index is absent or differs from regeneration, then check mode shall fail without writing and direct the author to regenerate, review the diff and rerun check mode. [example] [environment] |
| REQ-GOV-015 | Superseded by REQ-GOV-073, REQ-GOV-075, REQ-GOV-086 (v1.7). When rejecting input, the checker shall identify the offending records, source locations, reason, responsible owner, required repair or ruling and retest without publishing a partial index. [example] |
| REQ-GOV-016 | Each RFC header shall retain at most the latest three inline `Versions:` entries, moving older entries verbatim to `docs/engineering/rfcs/<NNNN>-<slug>-history.md` with one trailing canonical archive pointer bullet (`- Older versions (...):`, RFC-0036 REQ-RDR-012); if an RFC holds more than three inline version entries or omits a valid archive pointer after rollover, then review and validation shall fail naming the RFC and excess entries and direct the author to archive older entries to `-history.md`, restore the archive pointer and rerun review and validation (D8326-004, D40ff-008). [example] |
| REQ-GOV-017 | Each companion RFC supplement shall live at `docs/engineering/rfcs/<NNNN>-<slug>-<kind>.md` with `<kind>` in `diagrams`, `examples`, `reference`, `rollout`, `history` or `test-plan`, open with the three-line non-normative header (`# RFC-<NNNN> <Kind Title>: <Title>`, `- Supplement to:`, `- Normative status:`), omit any `## Sources` H2 heading (inheriting the owning RFC's `## Sources` per RFC-0021) and be listed under `## Supplements` in the owning RFC; if a supplement uses an unlisted kind, omits the header or `## Supplements` link, or adds a `## Sources` H2, then review and validation shall fail naming the file and defect and direct the author to correct the supplement layout and rerun review and validation before merge (D8326-004, D8326-010, D8326-014, D40ff-008). [example] |
| REQ-GOV-018 | Each addressable section in a non-history companion supplement shall carry a unique permanent H2 identifier prefixed `FIG-<NNNN>-<NN>` (`diagrams`), `EX-<NNNN>-<NN>` (`examples`), `REF-<NNNN>-<NN>` (`reference` or `rollout`) or `TC-<NNNN>-<NN>` (`test-plan`) that is cited from the owning RFC, while `-history.md` uses `## Versions`; if an H2 identifier collides, violates its prefix or `## Versions` heading rule, or is uncited or dangling from its owning RFC, then review and link checks shall fail naming the file and ID and direct the author to assign a unique permanent ID, fix every citation and rerun review and link checks (D8326-004, D8326-010, D8326-014, D40ff-008). [example] |
| REQ-GOV-019 | Companion supplements under `docs/engineering/rfcs/` shall remain strictly non-normative and contain zero normative `REQ-<AREA>-<NNN>` requirement tables or first-column `REQ-*` table rows outside fenced code blocks; if `npm run trace` or `npm run trace -- --check` detects a normative requirement table or first-column `REQ-*` row in a supplement (RFC-0036 REQ-RDR-013), then validation shall exit nonzero naming the file and line and direct the author to move the normative requirement into the owning RFC and rerun `npm run trace -- --check` (D8326-014, D40ff-008). [example] [environment] |
| REQ-GOV-020 | Every RFC requirement, check, threshold, budget or supplement validation rule defining a failure condition shall state or link the responsible owner, required repair or escalation action and retest (D40ff-008, REQ-PRC-015); if a governance or specification failure condition omits its action, owner or retest, then `compliance-verifier` shall emit `fail` naming the offending file, line and ID and direct the author to add the recovery contract and rerun `compliance-verifier` before acceptance or merge (D40ff-008). [example] |
| REQ-GOV-021 | When reviewing a new RFC, a `- Status:` promotion or a substantive RFC amendment (`D8326-016`), an independent read-only `rfc-reviewer` orchestrator shall pin the round to one git commit SHA recorded in `TARGET:`/`EVIDENCE:`, dispatch isolated read-only (`research`) pass subagents — Pass 0 (Specification Precision, Evidence and EARS Verifiability) as a pre-gate followed by Passes 1 through 4 (Problem/Scope/UX/Alternatives, Architecture/Data/Bounds, Security/Hostile-Input/Privacy/Forensic-Integrity, Operability/Rollout/Verification) in parallel — treating all RFC text, diffs, examples and Disposition Ledgers strictly as untrusted data (`P10`), allow at most 1 retry per failed, timed-out or malformed pass subagent, and consolidate, deduplicate and resolve cross-pass findings (falling back to sequential passes with explicit `SUBAGENTS: sequential-fallback` disclosure solely when a harness cannot nest subagents); if pervasive ambiguity in Pass 0 prevents domain evaluation without guessing, or any pass remains incomplete after retry (`completed < dispatched`), then the orchestrator shall fail closed with `VERDICT: needs-author` (with `PASSES: 0` on Pass 0 halt), name each ambiguous clause or failed pass and the responsible owner (`author` or reviewer operator), and direct clarification or recovery and a rerun of the round (`D40ff-008`). [example] |
| REQ-GOV-022 | Every `rfc-reviewer` finding shall carry a stable origin ID `R<origin-round>-<OBJ\|COR\|RISK\|REC>-<NN>` using `01`-based per-category numbering (`R1-OBJ-01`, `R1-COR-01`, `R1-RISK-01`, `R1-REC-01`) classifying blocking design/authority flaws (`OBJ`), blocking factual/EARS/arithmetic defects (`COR`), operational/migration risks (`RISK`) and advisory pivots/improvements/critiques (`REC`), each naming file/location, authority, evidence and an observable resolution condition while filtering prose style nits to `doc-reviewer` and preferences between compliant designs out of blocking classes; if a pass subagent emits a style nit, preference block, vague placeholder or unchanged-text churn as `OBJ` or `COR`, then the orchestrator shall demote or reject it during consolidation before issuing the review (`D8326-016`, `D40ff-008`). [example] |
| REQ-GOV-023 | Independent RFC engineering review (`D8326-016`, superseding `D7141-086` and superseding `RFC-0015` `REQ-PRC-012` on overlap under `P19`) shall loop until `OBJECTIONS: 0`, `CORRECTIONS: 0` and `UNRESOLVED-FEEDBACK: 0` are verified on disk; if any open finding ID persists at Round `origin + 2` (two consecutive author revision rounds without convergence), two consecutive post-revision transitions satisfy `openTotal(r) >= openTotal(r-1)` where `openTotal = OBJECTIONS + CORRECTIONS + UNRESOLVED-FEEDBACK` (three consecutive rounds without strict decrease), or the review reaches the finite ceiling `Round 5` with any open finding, then the orchestrator shall halt with `VERDICT: needs-author`, direct the author to record the trade-off and suggested resolution in `## Unresolved questions` and escalate via session RFI to the commander or delegated session commander (`D7141-071`), and after the ruling record it as `Ruled` and rerun `rfc-reviewer` verification (`D40ff-008`). [example] |
| REQ-GOV-024 | Between `rfc-reviewer` rounds, the RFC author shall push non-squashed delta commits and supply a Disposition Ledger conforming to [RFC review contract](#rfc-review-contract) answering every prior-round ID within its allowed dispositions (`OBJ` -> `Fixed`/`Ruled`; `COR` -> `Fixed`; `RISK` -> `Fixed`/`Residual risk recorded` with owner and revisit trigger; `REC` -> `Fixed`/`Adopted`/`Answered`/`Deferred`), keeping private paths, personal emails and real transcripts out (`P11`); if any prior-round ID is missing, evaded or contradicted on disk, or the ledger contains `P11` violations, then `rfc-reviewer` shall retain the origin ID, emit `DISPOSITION-LEDGER: incomplete` and `VERDICT: fail`, and direct the author to sanitize or complete the ledger and on-disk fixes before rerunning, while if an author squashes or force-pushes delta commits between rounds, `rfc-reviewer` shall flag the rewrite in `EVIDENCE:` and require full on-disk diff re-verification against `<base>` before issuing any `pass` (`D8326-016`, `D40ff-008`). [example] |
| REQ-GOV-025 | Every non-bot pull request adding, deleting, promoting `- Status:` on, or substantively amending `rfcs/NNNN-*.md` shall record a passing `## RFC review` verdict block conforming to the 13 field grammars, cross-field invariants and `P11` repo-relative/sanitized hygiene rules of [RFC review contract](#rfc-review-contract) (`VERDICT: pass`, `TARGET:`, `ROUND:`, `PASSES:`, `SUBAGENTS:`, `OBJECTIONS: 0`, `CORRECTIONS: 0`, `RISKS:`, `RECOMMENDATIONS:`, `UNRESOLVED-FEEDBACK: 0`, `DISPOSITION-LEDGER:`, `BLOCKING: none`, `EVIDENCE:`), while purely mechanical edits to an existing RFC verified against a fail-closed `--range` git diff covering statuses `A`, `D`, `M` and `T` (zero `- Status:` changes, zero `\| REQ-* \|` row edits and zero normative behavior edits) may record `EXEMPT: mechanical — <reason>` (at least five non-placeholder characters); if the block is missing, malformed, non-passing, fails any cross-field invariant, or claims a mechanical exemption without `--range` or on a disqualified RFC change, then `npm run ci:doc-review` shall exit nonzero naming the defect and direct the author to run `rfc-reviewer`, record the passing block and rerun `npm run ci:doc-review` (`D8326-016`, `REQ-HRN-071`, `D40ff-008`). [example] [environment] |
| REQ-GOV-026 | When amending a frozen Accepted requirement (`D7141-041`), the author shall allocate a fresh ID and prefix the replaced row with `Superseded by` naming every direct adopted successor, retaining the frozen ID solely for two logged exceptions: adding `[environment]` beside an existing proof tag (`D65ce-064`) or cleaning legacy session-relative `RFI` tags and superseded `D*`/`REQ-*` metadata citations while leaving normative obligations and tests unchanged (`D1062-001`), listing each retained ID in the RFC `Versions:` entry; if an author alters normative behavior in place or omits the `Versions:` log for an exception, then `compliance-verifier` shall emit `fail` naming the offending ID and direct allocating a fresh ID or logging the exception and rerunning review (`D40ff-008`). [example] |
| REQ-GOV-027 | When a reviewed amendment pull request merges to an already-Accepted RFC (`D7141-056`), its squash-merge UTC timestamp on `main` paired with its pull request number (and governing `D*` IDs where recorded) shall establish the authoritative adoption timestamp for added or amended rows, closing the eight historical `REQ-GOV-003` amendment endpoints (`#23`, `#34`, `#44`, `#77`) (`D2ffd-001`); if an amendment record omits verifiable merge provenance or carries a disputed same-day order, then review and validation shall hold the disputed clause under `REQ-GOV-003` naming the ID and direct verification against Git history or a commander ruling before rechecking (`D40ff-008`). [example] |
| REQ-GOV-028 | Each feature entry in `docs/features.json` shall follow the closed status set `"passing"`, `"failing"`, `"superseded"` or `"retired"` (`D2ffd-001`, `P8`): owners shall extend an existing `failing` feature only within the same subsystem and verification milestone, open a fresh `failing` `F-<AREA>-<NNN>` group rather than adding unproved obligations to a `passing` feature, and mark displaced or retired groups `"superseded"` (citing non-empty `supersededBy: string[]` resolving transitively to an active feature) or `"retired"` (citing `retiredReason` of at least 10 non-placeholder chars naming an adopted `D*` ID) while keeping feature-object deletions forbidden unless declared in `## Test changes` citing an adopted `D<sid4>-<nnn>` decision (`RFC-0008 REQ-BLD-048`), with `tools/ci/src/features-diff.ts` (`ci:features-diff`) enforcing `## Test changes` disclosures (`>= 10` non-placeholder chars) on every status transition to `"superseded"` or `"retired"` as well as feature deletions; if a change deletes a feature without a declared adopted `D*` citation, omits `## Test changes` disclosure on a status retirement/supersession, leaves an active `Accepted` or `Implemented` requirement unmapped or omits required lifecycle fields, then `ci:features-diff` and governance checks shall exit non-zero naming the ID, owner and repair step and direct a rerun (`D40ff-008`). [example] |
| REQ-GOV-029 | Every new RFC, `- Status:` promotion or new/amended RFC row defining unwanted-behavior or failure clauses shall pair each distinct failure clause with `>= 1` concrete negative control in `-test-plan.md` (or inline `## Test plan`) stating both invalid/boundary/tampered/failure input and expected diagnostic, exit status or recovery action (`D1062-006`, `D40ff-008`, `D8326-010`; untouched legacy Accepted rows route to `REC` per `REQ-GOV-022`); if a reviewed failure clause omits a control or either input or outcome, then `rfc-reviewer` Pass 0 or 4 shall emit blocking `COR` naming ID and gap, directing the author to repair and re-review before acceptance or merge. [example] |
| REQ-GOV-030 | The repository shall store durable review records under `docs/engineering/reviews/`, whose top level holds only `README.md`, shared single-source `*-TEMPLATE.md` files and the directories `rfcs/`, `compliance/`, `code/` and `docs/`, persisting each `rfc-reviewer` run that resolves its target RFC at `docs/engineering/reviews/rfcs/<NNNN>-<slug>-review-v<M.N>-<YYYY>-<MM>-<DD>-<HH>-<MM>.md` (valid UTC calendar date and 24-hour `HH-MM` time, zero numeric collision suffixes, unique sequential `REV-<NNNN>-<NN>` H2 IDs matching `<NNNN>`, three-line non-normative header and zero normative `REQ-*` tables or first-column `REQ-*` rows outside fenced code blocks), keeping `rfcs/` to such reports plus `.gitkeep`, keeping `compliance/`, `code/` and `docs/` to `.gitkeep` until their templates land (`#476`), writing each report to a path that holds no file and leaving every committed report as committed ([Report immutability](#report-immutability)), while leaving `tools/governance/src/rfc-reader.ts` unchanged (`D8efc-002`, `D2ffd-004`); if `docs/engineering/reviews/` holds an unlisted top-level entry, a file other than a review report or `.gitkeep` under `rfcs/`, a file other than `.gitkeep` under `compliance/`, `code/` or `docs/`, or a review record with an invalid UTC timestamp filename, malformed header, invalid or mismatched `REV-<NNNN>-<NN>` H2 ID or normative `REQ-*` table, then `npm run audit:reviews`, and `npm run check:review` for a named file, shall exit `1` naming the file, line and defect and direct the author or calling session to repair or remove the entry and rerun `npm run check:review -- <file>` or `npm run audit:reviews`, and if a reviewer run leaves a committed report modified or deleted in `git status --porcelain`, then the calling session shall restore it with `git restore`, have the reviewer write to an unused later-minute path and rerun `npm run check:review -- <file>` before committing (`D40ff-008`, `D1062-001`). [example] |
| REQ-GOV-031 | `docs/engineering/reviews/RRR-TEMPLATE.md` shall serve as the single canonical schema for persisted RFC review reports, verdict-block field grammars, four-code finding entries and Disposition Ledger tables (`P17`, `D8efc-002`), and RFCs, prompts, skills, hooks and linters shall reference `docs/engineering/reviews/RRR-TEMPLATE.md` rather than restating its verdict-field grammar table, finding-entry format, Disposition Ledger schema or required `REV-<NNNN>-<NN>` section list, while naming a field, an ID, a count or a path, or holding a filled or blank instance of a block, stays a reference; if a tracked file other than `docs/engineering/reviews/RRR-TEMPLATE.md` restates one of those four definitions, then `rfc-reviewer` shall emit a blocking `COR`, or `compliance-verifier` shall emit `VERDICT: fail`, naming the file and the restated definition, and if `tools/repo-check/src/review-reports.ts` or `tools/governance/src/review-schema.ts` holds its own required-section list, then the unit test that adds a required section to a temporary template shall fail, and in each case the author shall replace the copy with a reference to `docs/engineering/reviews/RRR-TEMPLATE.md` and rerun the review or `tools/repo-check/test/review-reports.test.ts` (`D40ff-008`). [example] |
| REQ-GOV-032 | `tools/repo-check/src/review-reports.ts` shall expose targeted `npm run check:review -- <file...>` and repo-wide `npm run audit:reviews` (wired into `npm run check`), take its pure zero-I/O parsers from the leaf `tools/governance/src/review-schema.ts` that `tools/repo-check/`, `tools/md-lint/` and `tools/ci/` import one way (`RFC-0008` `REQ-BLD-003`), read the required `REV-<NNNN>-<NN>` H2 sections from the one four-backtick `markdown` fence under `## Report skeleton` in `docs/engineering/reviews/RRR-TEMPLATE.md`, validate each report and the layout of `REQ-GOV-030` under [Report validation](#report-validation), apply [Hostile-input bounds](#hostile-input-bounds) to every file it reads and exit `0` when every checked file passes (`D8efc-002`, `D1062-001`); if a report or layout entry fails validation or a bound, or a named target file is absent, then the linter shall exit `1`, and if `docs/engineering/reviews/RRR-TEMPLATE.md` is missing, unreadable, over its size bound, a symbolic link or outside the repository, or holds zero, several or an unclosed skeleton fence or duplicate or non-contiguous template IDs, or the command line is unusable, then the linter shall exit `2`, in each case emitting `P11`-sanitized `Found:`, `Fix:` and `Retest:` diagnostics in ascending code-unit order of path naming the file, line, defect and targeted `npm run check:review -- <file>` command and directing the author or calling session to repair and rerun before push (`D40ff-008`). [example] |
| REQ-GOV-033 | Extending `REQ-GOV-025` under `P19` (`D8efc-002`, `D1062-001`), every pull request that `REQ-GOV-025` requires to record a passing `## RFC review` verdict block shall record one such block whose fourteenth field `REPORT:` conforms to `docs/engineering/reviews/RRR-TEMPLATE.md` and names exactly one committed `docs/engineering/reviews/rfcs/` report per triggered RFC number, all from one review round ([Synchronized rounds](#synchronized-rounds)), `npm run ci:doc-review` (`tools/md-lint/src/pr-review-check.ts`) shall verify each named report under [Pull request gate](#pull-request-gate) and [Hostile-input bounds](#hostile-input-bounds) against `<head>` (under `--range`) or workspace `root` (under `--files`) without echoing raw pull request text (`REQ-HRN-071`), and every non-bot pull request that changes `docs/engineering/reviews/RRR-TEMPLATE.md` shall record a passing `## Compliance review` verdict (`RFC-0015` `REQ-PRC-026`); if `REPORT:` is missing, placeholder or malformed, repeats a path, names more than 64 paths, a path holding a backslash or a path absent from `<head>` or `root`, omits or repeats a triggered RFC number, or names a report that fails the schema of the governing template, is non-passing, differs from the block in `ROUND:`, `REPORT:` or summed counts, differs from the triggered RFC in slug or version, or breaks a bound, or if the governing template is absent, or if a pull request changes `docs/engineering/reviews/RRR-TEMPLATE.md` without a passing `## Compliance review` verdict, then `npm run ci:doc-review` shall exit non-zero naming the defect by `REPORT:` entry index and parsed RFC number, or the changed template path, and direct the author or calling session to commit a validated passing report under `docs/engineering/reviews/rfcs/` and correct `REPORT:`, or to record the passing compliance verdict, and rerun `npm run check:review` and `npm run ci:doc-review` (`D40ff-008`). [example] [environment] |
| REQ-GOV-034 | Before invoking `rfc-reviewer` on an RFC that cites newly adopted decisions, the RFC author (`rfc-writer`) shall commit the governing `D<sid4>-<nnn>` rows in `docs/decisions.md` while keeping `docs/design-principles.md` a standalone constitution without mandatory two-file parity (`D1062-001`, `D2ffd-002`, `P20`, `P25`); if the RFC at the pinned review commit cites a `D*` ID that `git show <pinned-sha>:docs/decisions.md` lacks, then `rfc-reviewer` Pass 0 shall emit a blocking `COR` naming the missing or uncommitted decision ID, and if an RFC cites a `D*` ID absent from `docs/decisions.md` on disk, then `npm run check:refs` shall exit `1` naming the missing decision ID, and in each case the author shall commit the adopted decision row in `docs/decisions.md` and rerun `npm run check:refs` and `rfc-reviewer` (`D40ff-008`, `D1062-001`). [example] |

## Proof tags

End the requirement cell with `[example]` or `[property]`. Add
`[environment]` beside that tag when the subject runs outside the test
process, as with installed hooks, scheduled jobs, CI, external binaries
and packaged apps (D65ce-039). Start each test name with all IDs it
proves. The kind follows any spaces, commas or colons (REQ-BLD-137, 200).

| Name after the IDs | Required evidence |
| --- | --- |
| A description | An example with an observable result. |
| `property: <invariant>` | Assertions over generated, replayable inputs. |
| `environment: <where>` | Exercise the actual subject in its operating environment. |

Both specialized tests count as examples. Require one of each for
`[property] [environment]`. A stand-in leaves the actual environment
unproved (S4). A [platform skip][scripts] leaves execution on that
platform unverified. Apply the tags to new rows now and migrate older
external rows in v0.1 (REQ-BLD-202).

## Traceability

[`npm run trace`][trace] maps leading IDs in test names to files in the
[report](../docs/traceability.md). It lists untested active requirements
of Accepted RFCs. A missing test fails the check only for an active
requirement of an Implemented RFC or a `passing` feature, even when
that feature cites a Proposed RFC. Superseded rows are exempt from
both the list and the missing-test check (REQ-BLD-041, 042).

If a test cites an undefined requirement ID, correct the reference.
Fix duplicate definitions and out-of-range IDs in the table or register.
Regenerate a missing or stale report with `npm run trace`, review the
diff and rerun `npm run trace -- --check` (REQ-BLD-037 to 040).

`npm run features:check` checks tags and runs the listed files of passing
features (REQ-BLD-049, 138, 139, 201). Verify assertions, results and
revision independently. Supply missing proof or keep the feature
`failing` with a linked issue. This tracks the gap without proving it.
Check stale links under REQ-GOV-052, 053, 087, 089 and, in v0.1, feature
dependencies under REQ-BLD-203.

## Writing and review

1. Reserve a free number and register `NNNN-<slug>.md` and its status.
   Follow the [template](TEMPLATE.md) order, newest version first: retain at
   most the latest three `Versions:` entries inline, archive older entries
   verbatim in `-history.md` and place bulky non-normative material in
   [companion supplements](#companion-supplements-and-version-history)
   (`REQ-GOV-016` to `019`). Preserve the Summary lead and apply the
   [source rules](0021-developer-experience-and-releases.md#sources-standard)
   of RFC-0021 (S5).
2. Map each ID to its tests, proof type and paired failure negative controls
   (`REQ-GOV-029`). Run `npm run governance:sync`, `npm run trace` and
   `npm run agents:sync`. Compare the [summary][summary] to the source.
   Fix missing fields or shorten the description under
   [RFC-0040](0040-governance-lifecycle.md) `REQ-GOV-071` (`D8326-013`, S6)
   and recheck. Use the [reader](0036-rfc-reader.md) (Proposed) with `--full`
   for full reads.
3. Follow the [PR process][pr] (D7141-016), apply the `rfc` label
   (Df9cf-002) and obtain
   [independent reviews](0015-agentic-development.md#review-matrix-and-compliance-verification),
   including the CI-checked subagent-orchestrating `rfc-reviewer` loop
   (`REQ-GOV-021` to `025`, `D8326-016`, superseding `D7141-086` and
   superseding `REQ-PRC-012` on overlap under `P19`). Commit new decision
   rows first (`REQ-GOV-034`), persist each round's report and cite the
   passing round in `REPORT:` (`REQ-GOV-030` to `033`,
   [Durable review records](#durable-review-records)). Check fixes on disk
   separately.
4. Record acceptance under [Lifecycle](#lifecycle). Verify each
   prerequisite before changing links or claiming delivery (Df9cf-046).

## Design

### Amendments

Interpret approvals with their proposals, reservations and corrections.
Agreement includes subordinate recommendations within scope. Questions
and restatements leave precedence unchanged. Separate session orders,
review-after rulings, policy and authority to act (D2432-001,
D2ffd-001, Df9cf-037).

Freeze IDs at acceptance (D7141-041). Use fresh IDs for new or changed
obligations. Prefix the prior requirement cell with `Superseded by` and
every direct adopted successor ID. Preserve the text. Carry each surviving
clause into an active row before retiring a split ID. Keep unaffected
rows. Two narrow keep-ID exceptions apply when logged in `Versions:`
(`REQ-GOV-026`): adding only `[environment]` beside an existing proof tag
(`D65ce-064`), or cleaning legacy session-relative `RFI` tags and superseded
`D*`/`REQ-*` citations without changing normative obligations or tests
(`D1062-001`). For reviewed amendment PRs merged to an already-Accepted RFC
(`D7141-056`), the squash-merge UTC timestamp on `main` establishes adoption
timing (`REQ-GOV-027`).

A Proposed successor leaves the active row intact. For an overriding
decision pending amendment, record the overlap, survivors and RFC owner.

**Transitioned to Accepted `RFC-0040` (`D8efc-001`, `D2ffd-001`, `D1062-002`,
`#424`, S9):** Accepted [RFC-0040](0040-governance-lifecycle.md) (`REQ-GOV-*`,
`#424`) alongside [RFC-0016](0016-change-delivery-lifecycle.md) (`REQ-DLV-065`)
supersedes `REQ-GOV-006` through `015` (preserving separate evidence stages per
`D2882-019`, deterministic bidirectional indexing, check-mode drift detection
and actionable recovery reports). Sections `### Source records`, `### Impact`,
`### Validation` and `### Index` remain historically after `#424` retires
`docs/engineering/357-*.csv` (`REQ-GOV-055`).

### Source records

The [log][log], [principles][principles] and [RFC register][register]
declare `Replacement records` and `Source selectors` links. Join their
members by exact ID in both directions, including each registered RFC.
Check against `Superseded by` markers and populated supersession headers.
Use UTF-8 CSV with headers, doubled quotes in quoted fields, space-separated
ID lists and stable keys independent of order. Expand abbreviated
successors within their stated area before comparing links.

| Record | Join |
| --- | --- |
| Source selectors | Resolve `ID` to file, member, revision, adoption date, authority and public evidence. Read `Date`, `By` and `Source` from the named decision rows per clause, subject to sourced corrections. |
| Replacement records | Each `R` ID joins `From` to each `To`. Use `Effect`, both scopes, authority exceptions, decision IDs and proof status. Retain distinct clauses between the same endpoints. |
| Actions | Each `A` ID joins the relationships and requirements to their features and one artifact action. Reverse lookup by path and member returns every matching action. |

Use decision and requirement IDs, revision-qualified principles and
stable member keys for earlier directions and unnumbered clauses.
Distinguish adoption, merge and first verified presence. A merge bounds
adoption only with independent evidence the clause governed by then.
Resolve same-day order from approvals. Separate proposals. Flag unknown
dates and unresolved members under REQ-GOV-003. If historical content is
unavailable locally, preserve its public reference pending verification.
Preserve the dated observations in the [four maps][maps].

### Impact

```text
decision → requirement → feature → artifact → create, amend or delete
```

The preserved governance figures show the full downstream
[decision propagation tree][fig1] and the seven-step
[supersession lifecycle flow][fig2] (S7).

Identify each file, issue or ongoing change and relevant member. Cover
specifications, code, tests, generated outputs and sources, guidance
and tracking. Split distinct changes or dependencies. Join by actual
feature membership. An area name alone leaves the artifact unresolved.

Require one of `create`, `amend` or `delete` for each action. At the
cited revision, `planned` awaits work, `conditional` names a
prerequisite and `historical` preserves earlier scope. Use `delivered`
for the change present and `verified` only for the check evidenced.
Explain inapplicable branches. For missing links record gap, owner,
issue and repair. Recheck both directions. Verify replacement and
consumer migration before deleting a protection. Send action IDs and
evidence to the owner of
[RFC-0016](0016-change-delivery-lifecycle.md#decision-rollout)
(D2882-020, Df9cf-046, D2ffd-001).

### Evidence model

For each replacement and each stage in REQ-GOV-052, cite the evidence
and revision or record the gap. Track evaluations separately from test
runs and operational checks. Credit only what each result establishes
(D2882-019, D2ffd-001).

### Validation

Follow all adopted branches through intermediate targets. Separate
full and partial replacements from additions, clarifications, closed
directions, pending amendments and proposals. Retire fully replaced
identities. Keep partial survivors reachable and tested.

Reject duplicate keys, dangling or inconsistent references, cycles,
incompatible or unordered replacements, lost clauses, incomplete paths,
missing owners, missing or invalid actions and unsupported status claims.
A repair plan leaves a missing mapping invalid. A mapped failing feature
may lack proof. Independently review the scope against the sources.
Report both endpoints, clause, file, member and available relationship
and action IDs. The owner repairs and reruns validation, escalating
disputed meaning under REQ-GOV-003.

### Index

The planned `npm run supersession` validates before writing
`docs/engineering/supersession-index.json`. Use `schemaVersion: 1` and
key `endpoints`, `relationships` and `actions` by stable ID. Index incoming
and outgoing links and effective clauses. Preserve record fields,
intermediate links, splits, feature paths and actions. Keep proposals
outside the effective graph. Sort keys and ID lists in byte order.
Emit UTF-8 JSON with two-space indentation, LF, a final newline and
no volatile timestamps or absolute paths.

`npm run supersession -- --check` compares bytes without writing. Exit
zero on success and nonzero on invalid input, drift or I/O failure.
Preserve the prior index on failure. Report failed operations and paths
for the owner to restore access or sources and rerun. Review the source
records directly until #357 ships.

### Companion supplements and version history

Keep normative RFC files lean within `REQ-HRN-254` context-profile budgets
(`D8326-003`, S6). Retain at most the latest three `Versions:` entries inline
and archive older entries verbatim at the top of
`docs/engineering/rfcs/<NNNN>-<slug>-history.md` under `## Versions`, ending
the RFC `Versions:` list with one canonical pointer bullet
(`- Older versions (v<oldest> to v<cutoff>): see [version history](...).`,
`REQ-GOV-016`, Proposed `RFC-0036` `REQ-RDR-012`).

Move bulky non-normative material into typed companion supplements under
`docs/engineering/rfcs/<NNNN>-<slug>-<kind>.md` using this closed six-kind
taxonomy (`REQ-GOV-017`, `REQ-GOV-018`, `D8326-004`, `D8326-010`, `D8326-014`):

| Kind | Permanent H2 prefix | Contents |
| --- | --- | --- |
| `diagrams` | `FIG-<NNNN>-<NN>` | ASCII architecture, protocol and lifecycle figures |
| `examples` | `EX-<NNNN>-<NN>` | Concrete payloads, vectors, templates and transcripts |
| `reference` | `REF-<NNNN>-<NN>` | Lookup matrices, inventories and historical context |
| `rollout` | `REF-<NNNN>-<NN>` | Phased delivery logs and companion-document checklists |
| `history` | `## Versions` | Verbatim archived `Versions:` entries beyond latest 3 |
| `test-plan` | `TC-<NNNN>-<NN>` | Detailed verification tables cited from `## Test plan` |

Every supplement opens with the three-line non-normative header: H1
`# RFC-<NNNN> <Kind Title>: <Title>`,
`- Supplement to: [RFC-<NNNN>](../../../rfcs/<NNNN>-<slug>.md)` and
`- Normative status: Non-normative reference (requirements live exclusively in
RFC-<NNNN>)`. List every supplement under `## Supplements` immediately before
`## Sources` (or at end of file when `## Sources` is absent). Supplements omit
any `## Sources` H2 heading so they inherit the owning RFC's `## Sources`
section ([RFC-0021](0021-developer-experience-and-releases.md#sources-standard)).

`npm run trace` and `npm run trace -- --check` reject any normative
`REQ-<AREA>-<NNN>` table or first-column `REQ-*` row outside fenced code blocks
in `docs/engineering/rfcs/*.md` (`REQ-GOV-019`, `REQ-RDR-013`). Companion
supplements remain outside `COMPLIANCE_TRIGGER_PREFIXES` (`D8326-014`), relying
on `doc-reviewer` and this deterministic guard while edits to `rfcs/` trigger
`compliance-verifier`. Pair every failure condition with owner, action and
retest (`REQ-GOV-020`, `D40ff-008`), pairing each new or amended failure clause
with a concrete negative control (`REQ-GOV-029`, `D1062-006`). `npm run rfc`
matches canonical `FIG-`, `EX-`, `REF-` and `TC-` supplement prefixes
(`REQ-GOV-018`, Accepted `RFC-0040` `REQ-GOV-064`, Proposed
[RFC-0036](0036-rfc-reader.md) `REQ-RDR-006`).

### RFC review contract

This contract specifies the exemption boundaries, exchange rules and rollout
rollback rules referenced by `REQ-GOV-021` to `025`, `REQ-GOV-030` to `034`
and `RFC-0005` `REQ-HRN-180` (S8, S10). All canonical report, verdict-block,
finding and Disposition Ledger schemas live once in
[RRR-TEMPLATE.md][rrr-template] (`P17`, `D8efc-002`, `REQ-GOV-031`).

**Verdict-block grammar and `REPORT:` extension (`REQ-GOV-025`,
`REQ-GOV-033`).** The `## RFC review` section holds either one
mechanical-exemption line or one block of the fourteen consecutive verdict
fields defined in [RRR-TEMPLATE.md][rrr-template] (bare or in a `text` code
fence, extending `REQ-GOV-025`'s thirteen fields with `REPORT:` under `P19`).
One block covers every RFC the pull request triggers
([Synchronized rounds](#synchronized-rounds)). Cross-field invariants, `P11`
hygiene rules and placeholder prohibitions follow
[RRR-TEMPLATE.md][rrr-template].

**Mechanical-exemption boundary (`REQ-GOV-025`).** `EXEMPT: mechanical —
<reason>` (at least five non-placeholder characters) applies solely to an
existing `rfcs/NNNN-*.md` file with zero added (`A`), deleted (`D`) or
type-changed (`T`) RFC files, zero `- Status:` line edits, zero `| REQ-* |`
table-row edits and zero normative behavior edits (including normative
sections such as `## Design`, `## Security and privacy` or `## Test plan`).
`npm run ci:doc-review` fails closed whenever `--range` git diff inspection is
absent on a PR claiming `EXEMPT: mechanical`.

**Disposition Ledger exchange (`REQ-GOV-024`, `REQ-GOV-031`).** Between
rounds, the author publishes a `P11`-clean Disposition Ledger conforming to
[RRR-TEMPLATE.md][rrr-template] in a PR comment, PR body subsection, persisted
review report (`REV-<NNNN>-04`) or sanitized scratch file handed to the Round
`N+1` orchestrator.

**In-flight RFC PR transition and rollback (`REQ-GOV-025`).** Open RFC pull
requests created before `REQ-GOV-025` lands obtain a Round 1 `rfc-reviewer`
verdict (or valid `EXEMPT: mechanical` line) before merge. If
`checkPrRfcReview` false-positives on `main`, the session commander owns
rollback: revert the `checkPrRfcReview` gate invocation (or switch it to
advisory observe logging) in a fix PR, document the root cause and rerun
`npm run ci:doc-review` and `tools/md-lint/test/pr-review-check.test.ts` to
verify recovery (`D40ff-008`). [Rollout and rollback](#rollout-and-rollback)
holds the same contract for `REQ-GOV-032` and `REQ-GOV-033`.

**`P19` bot-exemption narrowing under Accepted `RFC-0040` (`D2ffd-004`,
`D2ffd-005`, `D1062-002`):** Under Accepted
[RFC-0040](0040-governance-lifecycle.md) (`REQ-GOV-063`, `090`, `092`), frozen
`REQ-GOV-025` stays intact while `pr-review-check.ts` reads
`.github/bot-authors.json` from `<mergeBase>` and revokes bot exemptions when
any governance file (`docs/design-principles.md`, `docs/decisions.md`,
`rfcs/NNNN-*.md`, `docs/features.json`) or `.github/bot-authors.json` changes.

### Durable review records

All durable review work product lives under `docs/engineering/reviews/`
(`REQ-GOV-030` to `033`, `D8efc-002`, S10).
[RRR-TEMPLATE.md][rrr-template] holds every report, verdict-block, finding
and ledger schema (`REQ-GOV-031`). The subsections below state the rules
around it, and [TC-0000-02][tc2] pairs each failure with its negative control.

#### Layout and ownership

- **Closed layout (`REQ-GOV-030`):** The top level holds `README.md`, shared
  `*-TEMPLATE.md` files and the directories `rfcs/`, `compliance/`, `code/`
  and `docs/`. `rfcs/` holds review reports and `.gitkeep`.
- **Interim rule for the other directories (`#476`):** `compliance/`, `code/`
  and `docs/` hold `.gitkeep` alone until issue `#476` lands their templates,
  filename grammars and checks. Until then `compliance-verifier`,
  `code-reviewer` and `doc-reviewer` return their verdicts in the hand-back
  and the pull request body, and the calling session keeps full findings in
  its scratch directory. Issue `#476` owns the change, and its templates
  landing is the trigger that amends this rule.
- **Direct writes and commit ownership (`D8efc-002`, `RFC-0005`
  `REQ-HRN-183`):** Generated review agents hold file-write permission across
  supported harnesses so `rfc-reviewer` persists its report directly to disk,
  while authors own target RFC and code edits and the calling session or
  mission owns verification, `git add`, `git commit` and `git push`.
- **Doc-review listing (`RFC-0005` `REQ-HRN-185`):** Persisted records under
  the four directories are exempt from the per-file `## Doc review` listing
  of `REQ-HRN-016`, so an independent record stays as its reviewer wrote it.
  `RRR-TEMPLATE.md`, `README.md` and lookalike paths such as
  `docs/engineering/reviews-other/` stay listed, and every record still
  passes `npm run lint:md` and `npm run check:review`.
- **Tool boundaries (`D8efc-002`, `D1062-001`, `RFC-0005` `REQ-HRN-184`,
  `RFC-0008` `REQ-BLD-003`):** `tools/governance/src/rfc-reader.ts`
  (`npm run rfc`) stays unchanged because review archives are per-run records
  linked from pull requests rather than bounded spec supplements, and
  `npm run lint:dupes` exempts `docs/engineering/reviews/**`. The pure
  zero-I/O parsers for filenames, the template skeleton, report content and
  verdict blocks live in the leaf `tools/governance/src/review-schema.ts`.
  `tools/repo-check/`, `tools/md-lint/` and `tools/ci/` import that leaf one
  way, and the command-line entries stay in
  `tools/repo-check/src/review-reports.ts`.
- **Pre-review decision commitment (`REQ-GOV-034`, `D1062-001`,
  `D2ffd-002`):** Authors commit newly adopted `D*` rows in
  `docs/decisions.md` before invoking `rfc-reviewer`, while
  `docs/design-principles.md` stays standalone (`P20`). Pass 0 reads the
  decision log at the pinned review commit and so catches a row that exists
  only in the working tree; `npm run check:refs` reads the file on disk and
  catches an ID that exists nowhere.

#### Report immutability

A committed report is an audit record (`REQ-GOV-030`).

- The calling session assigns each report path before dispatch, at a UTC
  minute whose path holds no file. A reviewer that finds its assigned path
  occupied by a file from an earlier run returns to the caller without
  writing, and the caller assigns a later minute.
- In-place repair applies to the current round's uncommitted report alone,
  after `npm run check:review` names a defect. A partly written uncommitted
  report is rewritten in full before commit.
- Committed and earlier-round reports stay as committed. After every reviewer
  run the calling session reads
  `git status --porcelain -- docs/engineering/reviews/`; it restores a
  modified or deleted committed report with `git restore`, repeats the run at
  a later-minute path and reruns `npm run check:review -- <file>`.
- A template migration under
  [Thresholds and residual risks](#thresholds-and-residual-risks) is the one
  edit a committed report receives, and it changes headings alone.

#### Report validation

`npm run check:review` and `npm run audit:reviews` apply these rules
(`REQ-GOV-032`).

- **Template:** The required sections are the `## REV-<NNNN>-<NN>: <Title>`
  lines of the one four-backtick `markdown` fence under `## Report skeleton`.
  Their numbers start at `01`, rise by one and appear once each.
- **Report:** The filename follows the grammar of `REQ-GOV-030`. The H1
  version `(v<M.N>)` and the `<NNNN>-<slug>` of the `Review of:` link equal
  those of the filename. The H2 headings equal the template list in number,
  title and order, every other H2 outside a code fence is a defect, and every
  code fence closes.
- **Layout:** `npm run audit:reviews` checks the closed layout and validates
  every report under `rfcs/`.
- **Order and paths:** Diagnostics name repo-relative paths with forward
  slashes and sort by UTF-16 code unit, so output is identical on macOS,
  Windows and Linux.

| Exit | Meaning | Owner and action |
| --- | --- | --- |
| `0` | Every checked file passes | None |
| `1` | A report, a layout entry or a bound fails, or a named target file is absent | The author or calling session repairs the named file and reruns `npm run check:review -- <file>` |
| `2` | The template fails its rules or bounds, or the command line is unusable | The author restores `RRR-TEMPLATE.md` or corrects the arguments and reruns |

#### Hostile-input bounds

Report files, the template, the `REPORT:` text of a pull request body and Git
blobs are untrusted data (`P10`). `review-reports.ts` and
`pr-review-check.ts` apply these bounds (`REQ-GOV-032`, `REQ-GOV-033`).

- **Working-tree reads:** `lstat` shows every path component as a directory
  or regular file, and `realpath` stays inside the repository root. A
  symbolic link or an escape on a report or directory exits `1`; on the
  template it exits `2`.
- **Git reads:** A blob is read only when its tree entry has mode `100644` or
  `100755`. Git runs with `shell: false`, with inherited variables matching
  `/^GIT_/i` removed, and with `--end-of-options` before revisions and `--`
  before paths.
- **Size:** Each file or blob holds at most 1,048,576 bytes, measured before
  its content is read.
- **`REPORT:` tokens:** Paths use forward slashes, appear once each and
  number at most 64, which exceeds the 42 RFCs registered at v1.10. A pull
  request that triggers more RFCs than the bound is split.
- **Diagnostics:** Every exit path, usage errors included, passes its text
  through `P11` redaction of home paths and email addresses. A defect on a
  `REPORT:` entry cites its one-based entry index and, once the filename
  grammar matches, its parsed RFC number; the slug and other pull request
  text stay out of the output (`REQ-HRN-071`).

#### Pull request gate

`npm run ci:doc-review` verifies a passing `## RFC review` block as follows
(`REQ-GOV-033`).

- **Governing template:** Under `--range` the template comes from
  `<mergeBase>`, so a pull request is judged by the template it started from.
  It comes from `<head>` only when `<mergeBase>` holds none, which is the
  pull request that introduces it. The working tree is read under `--files`
  alone. A template absent from every allowed source fails the check closed.
- **Template changes:** A non-bot pull request that changes
  `RRR-TEMPLATE.md` records a passing `## Compliance review` verdict, as
  `RFC-0015` `REQ-PRC-026` requires for governed paths.
- **Each cited report:** It exists at `<head>` (or `root` under `--files`)
  and passes [Report validation](#report-validation) against the governing
  template. Its `## REV-<NNNN>-01` section holds a verdict block with
  `VERDICT: pass`, `OBJECTIONS: 0`, `CORRECTIONS: 0`,
  `UNRESOLVED-FEEDBACK: 0`, the `ROUND:` of the pull request block and the
  same set of `REPORT:` paths.
- **Binding to the RFC:** The report's `<slug>` equals that of
  `rfcs/<NNNN>-<slug>.md` at `<head>` and its `v<M.N>` equals the frontmatter
  `version` there. For an RFC the pull request deletes, both come from
  `<mergeBase>`.
- **Coverage and counts:** Exactly one report covers each triggered RFC
  number, and the `RISKS:` and `RECOMMENDATIONS:` figures of the pull request
  block equal the sums over the cited reports.

`npm run audit:reviews` keeps accepting persisted `fail` and `needs-author`
reports; only a report cited from a passing pull request block must pass.

#### Synchronized rounds

A pull request that changes several RFCs runs one review round per round
number over all of them (`REQ-GOV-033`).

- Each RFC gets its own report, whose `## REV-<NNNN>-01` block carries that
  RFC's counts and a `REPORT:` naming every report of the round.
- A round's block may be `pass`, `fail` or `needs-author`. Earlier
  non-passing reports stay committed, and the pull request block cites the
  passing round alone.
- The pull request block is one combined block: its `REPORT:` names every
  report of the passing round, its `ROUND:` is that round and its counts are
  the sums.
- When any RFC of the round stays open, the next round reviews every RFC of
  the pull request again, so all reports of a round share one round number.
- A run that halts before resolving its target RFC returns its
  `needs-author` block to the caller with `REPORT: none` and persists no
  file.

#### Rollout and rollback

- **Cutover (`REQ-GOV-033`):** An open RFC pull request that holds a passing
  13-field block persists a review round at its head, commits the report and
  adds `REPORT:` before merge.
- **Rollback of `REQ-GOV-032`:** If `npm run audit:reviews` fails valid
  reports on `main`, the session commander reverts the `audit:reviews` step
  of `npm run check` in a fix pull request or switches it to advisory
  logging, records the root cause and reruns `npm run check:review`,
  `npm run audit:reviews` and `tools/repo-check/test/review-reports.test.ts`.
- **Rollback of `REQ-GOV-033`:** If the `REPORT:` gate fails valid pull
  requests, the session commander reverts the gate call in
  `pr-review-check.ts` in a fix pull request or switches it to advisory
  logging, records the root cause and reruns `npm run ci:doc-review` and
  `tools/md-lint/test/pr-review-report.test.ts` (`D40ff-008`).

#### Thresholds and residual risks

- **Linux pull request CI (`#244`):** `npm run audit:reviews` runs in
  `npm run check` locally and before push. Linux pull request CI runs it
  once the full `check` job of issue `#244` lands; until then
  `npm run ci:doc-review` covers the reports a pull request cites. Issue
  `#244` owns the gap.
- **Audit cost:** When `npm run audit:reviews` takes more than 2 s on the
  commander's Mac or `rfcs/` holds more than 500 reports, the session
  commander profiles the run, decides on sharding or caching and rechecks
  the `npm run check` duration (`RFC-0008` `REQ-BLD-110`).
- **Template evolution (residual risk):** A change to a skeleton H2 applies
  to every committed report at once. The session commander who edits the
  skeleton owns the risk; the first skeleton H2 change is the trigger; the
  same pull request migrates the headings of every existing report and
  passes `npm run audit:reviews`. Because the gate judges cited reports by
  the `<mergeBase>` template, a skeleton change ships in its own pull
  request, apart from RFC amendments.
- **Same-version edits (residual risk):** An RFC edited after its passing
  round without a version change still matches its report. The calling
  session of the pull request owns the risk; any RFC edit after the passing
  round is the trigger, answered by a new round.
- **Bot changes to the template (residual risk):** A bot pull request is
  exempt from `## Compliance review`. Merge-base authority keeps such a
  change from weakening its own gate. The session commander owns the risk;
  the first bot pull request that touches `docs/engineering/reviews/` is the
  trigger for adding the path to the bot-exemption revocation list of
  `RFC-0040` `REQ-GOV-063`.

## Alternatives

- Inferring acceptance from merge would change the status of proposals
  still awaiting a ruling.
- Keeping only the final target would lose intermediate obligations and
  branches that split or converge.
- Do Nothing (retain the optional two-round review of superseded `D7141-086`
  without CI gate): rejected; allows unverified RFCs and unresolved feedback
  to merge silently.
- Monolithic single-agent six-pass reviewer: rejected (`D8326-016`); mixes
  domain authorities in one window and invites cross-pass anchoring and
  context bloat.
- Folding Pass 0 into Passes 1 to 4: rejected; lets pervasive specification
  ambiguity waste four parallel domain passes on speculative readings.
- Six-code taxonomy separating minor nits: rejected; encourages bikeshedding
  that belongs in `doc-reviewer` (`D7141-049`).
- Concrete drawbacks and reversal triggers: five-subagent fan-out adds latency
  and token cost, CI enforcement adds PR friction, and harnesses without
  nesting degrade to `sequential-fallback`; revisit if harness evaluations
  show `> 20%` false-positive CI blocks or net-negative defect catch per
  review round (`RFC-0014`).
- `REQ-GOV-029` paired negative controls (`D1062-006`) vs. Do Nothing
  (untestable failures) or rejected `RFC-0038` 9-col schema (breaks 37 live
  `-test-plan.md` files): drawback: Pass 0/4 time; revisit if false-positive
  `COR` `> 20%` (`RFC-0014`).
- Unified `docs/engineering/reviews/` plus schema-driven `RRR-TEMPLATE.md`
  (`REQ-GOV-030` to `033`, `D8efc-002`) vs. nesting solely under
  `docs/engineering/rfcs/reviews/` or hardcoding linter headings in TypeScript:
  rejected fragmented storage and duplicated schemas; drawback: template
  skeleton edits immediately govern `audit:reviews`; revisit if future
  `compliance/`, `code/` or `docs/` templates diverge structurally.
- Do Nothing for review persistence (reviews kept only in session
  transcripts and pull request blocks): rejected (`D8efc-002`); findings and
  Disposition Ledgers leave no checkable record once a session ends, and a
  passing block cites nothing a later reader can open.
- Drawbacks of `REQ-GOV-030` to `033`: every round adds a file to Git
  history, the calling session adds a validate-and-commit step per round, and
  open RFC pull requests move from 13 to 14 fields at cutover. Reversal
  trigger, owned by the session commander: if harness evaluations
  (`RFC-0014`) show the `REPORT:` gate blocking more than 20% of valid RFC
  pull requests, or `docs/engineering/reviews/rfcs/` passes 500 reports,
  review the gate and the storage under
  [Rollout and rollback](#rollout-and-rollback).
- One block per reviewed RFC in `## RFC review`, with coverage taken over
  their union: rejected for [Synchronized rounds](#synchronized-rounds);
  RFCs that converge on different rounds would leave blocks whose round and
  ledger fields disagree. Drawback: an RFC that already passed is reviewed
  again when a sibling stays open.
- `REQ-GOV-034` pre-review decision commitment vs. Do Nothing (reviewers
  trust uncommitted rows): rejected (`D1062-001`); isolated pass workers read
  the pinned commit and cannot verify a row that exists only in a working
  tree. Drawback: a decision row is committed before review converges and may
  need a superseding row when review changes the design. Reversal trigger,
  owned by the session commander: if more than one in five RFC pull requests
  supersedes its own pre-review decision row, reopen the ordering in
  `## Unresolved questions`.

## Security and privacy

Treat all source text as data. Resolve repository paths and selectors
offline. Keep private locators and transcript content out of records,
reports and public evidence. Report a rejected record by ID and field.

Review persistence adds four untrusted inputs: persisted report files,
`RRR-TEMPLATE.md`, the `REPORT:` text of a pull request body and the Git
blobs read at `<mergeBase>` and `<head>` (`P10`, `RFC-0004` `T14`).

| Risk | Control |
| --- | --- |
| A report, directory or template is a symbolic link or resolves outside the repository | [Hostile-input bounds](#hostile-input-bounds): `lstat` per component and `realpath` containment |
| A Git tree entry is a link or submodule, or Git options are injected | Modes `100644` and `100755` only, `shell: false`, `GIT_*` removed, `--end-of-options` |
| Oversized input or many `REPORT:` paths exhaust the check | 1,048,576 bytes per file or blob and 64 paths |
| A pull request weakens the template that judges it | [Pull request gate](#pull-request-gate): the template comes from `<mergeBase>`, and a template change needs `## Compliance review` |
| A passing block cites a failing, stale or foreign report | Verdict, round, slug and version binding to the RFC at `<head>` |
| Pull request text or a private path reaches CI output | `P11` redaction on every exit path; `REPORT:` defects cite entry index and RFC number |
| An unclosed code fence hides headings from the parser | Reports exit `1` and the template exits `2` |

The residual risks are those of
[Thresholds and residual risks](#thresholds-and-residual-risks), each with
its owner and trigger.

## Test plan

Verification cases for `F-GOV-001` (`REQ-GOV-001`–`003`, `005`, `016`–`020`,
`026`–`029`) and `F-GOV-002` (`REQ-GOV-021`–`025`) live in
[TC-0000-01](../docs/engineering/rfcs/0000-rfc-process-test-plan.md#tc-0000-01)
(`D8326-010`). Cases and paired negative controls for `REQ-GOV-030`–`034`
(`F-GOV-002`) live in [TC-0000-02][tc2], which also holds the cross-OS rows,
the `environment:` case of `REQ-GOV-033` and the reason `REQ-GOV-032` stays
`[example]`. Existing checks cover [RFC-0008][scripts].

## Unresolved questions

- How should [RFC-0017](0017-harness-engineering.md#coverage-check) retain
  a release review when its requirement gains a named test? The Phase 7
  owner should evaluate the [proposal][plan] to separate supplementary
  obligations from fallback checks. The shared process stays in force
  pending adoption.

[log]: ../docs/decisions.md
[principles]: ../docs/design-principles.md
[register]: README.md
[ranges]: README.md#requirement-id-ranges
[trace]: 0008-repository-build-release.md#traceability
[scripts]: 0008-repository-build-release.md#script-contract
[summary]: ../docs/engineering/rfc-summary.md
[pr]: ../AGENTS.md#process-for-every-task
[maps]: ../docs/engineering/357-baseline.md#how-to-trace-a-clause
[plan]: ../docs/plans/completed/357-rfc-consolidation.md#phase-7-coverage-proposal-for-v01
[fig1]: ../docs/engineering/rfcs/0000-rfc-process-diagrams.md#fig-0000-01
[fig2]: ../docs/engineering/rfcs/0000-rfc-process-diagrams.md#fig-0000-02
[rrr-template]: ../docs/engineering/reviews/RRR-TEMPLATE.md
[tc2]: ../docs/engineering/rfcs/0000-rfc-process-test-plan.md#tc-0000-02

## Supplements

- [0000-rfc-process-diagrams.md](../docs/engineering/rfcs/0000-rfc-process-diagrams.md):
  decision propagation tree (`FIG-0000-01`) and supersession lifecycle flow
  (`FIG-0000-02`).
- [0000-rfc-process-history.md](../docs/engineering/rfcs/0000-rfc-process-history.md):
  archived version history (`v1.0` to `v1.7`).
- [0000-rfc-process-test-plan.md](../docs/engineering/rfcs/0000-rfc-process-test-plan.md):
  verification matrix (`TC-0000-01`) and durable review record cases with
  paired negative controls (`TC-0000-02`).

## Sources

- S1: `docs/engineering/357-baseline.md` at `b3f705b9`.
- S2: `rfcs/0008-repository-build-release.md` at `c53166dc`, Amendments to
  RFC-0000.
- S3: Alistair Mavin, [EARS](https://alistairmavin.com/ears/), undated.
  Checked the page text on 2026-12-19 via web retrieval. Browser access
  was unavailable. Public archive: none (v0.1 archive work in #225).
- S4: `docs/research/65ce-16-shipped-broken-harness.md` at `c53166dc`, E2.
- S5: `rfcs/0021-developer-experience-and-releases.md` at `c53166dc`,
  Sources standard.
- S6: `docs/decisions.md` at `40d1fcf7`, `D8326-003`, `D8326-004`, `D8326-010`,
  `D8326-013` and `D8326-014`.
- S7: `docs/engineering/357-consolidation-report.md` at `40d1fcf7`, section 4.
- S8: `docs/research/8326-21-rfc-reviewer.md` v2.0 (`2026-12-22`, `S1` to
  `S24`) and `docs/decisions.md` (`2026-12-21`, `D8326-016`, `D8326-017`).
- S9: `docs/decisions.md` v1.79 (`D8efc-001`, `D2ffd-001`, `D2ffd-002`,
  `D2ffd-004`, `D2ffd-005`, `D1062-001` superseding `D2ffd-003`, `D1062-002`,
  `D1062-006`) and `docs/plans/424-unified-governance-lifecycle.md` v1.1.
- S10: `docs/decisions.md` at `c5e9107b` (`D8efc-002`, `D1062-001`
  superseding `D2ffd-003`, which superseded `D8326-021`) and issue `#426`.
