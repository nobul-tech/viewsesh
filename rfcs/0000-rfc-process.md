---
rfc: "0000"
status: Accepted
accepted_date: "2026-12-08"
accepted_by: D7141-076
created: "2026-12-08"
version: "1.14"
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

- v1.14 (2027-01-01, session 2f16, `#525`) adds `REQ-GOV-035`
  (`D2f16-035`, `D2f16-036`): one held file per RFC queuing accepted
  `REC`, `RISK` and new non-blocking `OBS` findings whose fix is a
  text-only edit of the RFC's own files, at most 12 rows in the layout of
  the new `HELD-TEMPLATE.md`, each added row named on a `Held added:` line,
  and every pending row taken by the next pull request that changes the
  RFC, mechanical or not, which moves the rows beside the review reports,
  and one- or two-word wording fixes queued instead of their own pull
  request; extends `REQ-GOV-017`, `018`, `022`, `024`, `025`,
  `030`, `032` and `033` under `P19` without editing their rows; adds key
  resolution and number-only pairing to Held findings, the held-file
  bounds, security row, cutover and rollback, the held-queue residual risk
  and `TC-0000-03`; and archives `v1.11` in `0000-rfc-process-history.md`.
- v1.13 (2027-01-01, `#517`): non-normative supplement rewrite that edits
  no requirement row, so every ID and test stays as it was:
  `0000-rfc-process-reference.md` (`REF-0000-02`) rewrites the historical
  `### Index` in the past tense, drops the never-built
  `npm run supersession` plan and its pointer to closed `#357`, and points
  to the commands `RFC-0040` defines or extends in its place
  (`npm run governance:sync`, `npm run check:refs`, `npm run audit:refs` and
  `npm run rfc`); archives `v1.10` in `0000-rfc-process-history.md`.
- v1.12 (2027-01-01, session 2f16, `#475`) moves the three `REQ-HRN-183`
  citations in `### Durable review records` to its successor
  `REQ-HRN-187`, a citation-only cleanup that leaves every row and its
  tests unchanged (`D1062-001`).
- Older versions (v1.0 to v1.11): see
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
| REQ-GOV-030 | The repository shall store durable review records under `docs/engineering/reviews/`, whose top level holds only `README.md`, shared single-source `*-TEMPLATE.md` files and the directories `rfcs/`, `compliance/`, `code/` and `docs/`, persisting each `rfc-reviewer` run that resolves its target RFC at `docs/engineering/reviews/rfcs/<NNNN>-<slug>-review-v<M.N>-<YYYY>-<MM>-<DD>-<HH>-<MM>.md` (valid UTC calendar date and 24-hour `HH-MM` time, zero numeric collision suffixes, unique sequential `REV-<NNNN>-<NN>` H2 IDs matching `<NNNN>`, three-line non-normative header and zero normative `REQ-*` tables or first-column `REQ-*` rows outside fenced code blocks), keeping `rfcs/` to such reports plus `.gitkeep`, keeping `compliance/`, `code/` and `docs/` to `.gitkeep` until their templates land (`#476`), writing each report to a path that holds no file and leaving every committed report as committed, a template heading migration excepted ([Report immutability](#report-immutability)), while leaving `tools/governance/src/rfc-reader.ts` unchanged (`D8efc-002`, `D2ffd-004`); if `docs/engineering/reviews/` holds an unlisted top-level entry, a file other than a review report or `.gitkeep` under `rfcs/`, a file other than `.gitkeep` under `compliance/`, `code/` or `docs/`, or a review record with an invalid UTC timestamp filename, malformed header, invalid or mismatched `REV-<NNNN>-<NN>` H2 ID or normative `REQ-*` table, then `npm run audit:reviews`, and `npm run check:review` for a named file, shall exit `1` naming the file, line and defect and direct the calling session to repair a review report within [Report immutability](#report-immutability), or the author to repair or remove any other entry, and rerun `npm run check:review -- <file>` or `npm run audit:reviews`, and if a reviewer run leaves a committed report modified or deleted in `git status --porcelain`, then the calling session shall restore it with `git restore`, have the reviewer write to an unused later-minute path and rerun `npm run check:review -- <file>` before committing (`D40ff-008`, `D1062-001`). [example] |
| REQ-GOV-031 | `docs/engineering/reviews/RRR-TEMPLATE.md` shall serve as the single canonical schema for persisted RFC review reports, verdict-block field grammars, four-code finding entries and Disposition Ledger tables (`P17`, `D8efc-002`), and RFCs, prompts, skills, hooks and linters shall reference `docs/engineering/reviews/RRR-TEMPLATE.md` rather than restating its verdict-field grammar table, finding-entry format, Disposition Ledger schema or required `REV-<NNNN>-<NN>` section list, while naming a field, an ID, a count or a path, or holding a filled or blank instance of a block, stays a reference; if a tracked file other than `docs/engineering/reviews/RRR-TEMPLATE.md` restates one of those four definitions, then `rfc-reviewer` shall emit a blocking `COR`, or `compliance-verifier` shall emit `VERDICT: fail`, naming the file and the restated definition, and if `tools/repo-check/src/review-reports.ts` or `tools/governance/src/review-schema.ts` holds its own required-section list, then the unit test that adds a required section to a temporary template shall fail, and in each case the author shall replace the copy with a reference to `docs/engineering/reviews/RRR-TEMPLATE.md` and rerun the review or `tools/repo-check/test/review-reports.test.ts` (`D40ff-008`). [example] |
| REQ-GOV-032 | `tools/repo-check/src/review-reports.ts` shall expose targeted `npm run check:review -- <file...>` and repo-wide `npm run audit:reviews` (wired into `npm run check`), take its pure zero-I/O parsers from the leaf `tools/governance/src/review-schema.ts` that `tools/repo-check/`, `tools/md-lint/` and `tools/ci/` import one way ([Layout and ownership](#layout-and-ownership)), read the required `REV-<NNNN>-<NN>` H2 sections from the one four-backtick `markdown` fence under `## Report skeleton` in `docs/engineering/reviews/RRR-TEMPLATE.md`, validate each report and the layout of `REQ-GOV-030` under [Report validation](#report-validation), apply [Hostile-input bounds](#hostile-input-bounds) to every file it reads and exit `0` when every checked file passes (`D8efc-002`, `D1062-001`); if a report or layout entry fails validation or a bound, or a named target file is absent, then the linter shall exit `1`, and if `docs/engineering/reviews/RRR-TEMPLATE.md` is missing, unreadable, over its size bound, a symbolic link or outside the repository, or holds zero, several or an unclosed skeleton fence or duplicate or non-contiguous template IDs, then the linter shall exit `2`, in each case emitting `P11`-sanitized `Found:`, `Fix:` and `Retest:` diagnostics in ascending code-unit order of path naming the file, line, defect and targeted `npm run check:review -- <file>` command and directing the calling session (a report, within [Report immutability](#report-immutability)) or the author (any other file) to repair and rerun before push, and if the command line is unusable, then the linter shall exit `2` with `P11`-sanitized usage text and the caller shall correct the arguments and rerun (`D40ff-008`). [example] |
| REQ-GOV-033 | Extending `REQ-GOV-025` under `P19` (`D8efc-002`, `D1062-001`), every pull request that `REQ-GOV-025` requires to record a passing `## RFC review` verdict block shall record exactly one such block whose fourteenth field `REPORT:` conforms to `docs/engineering/reviews/RRR-TEMPLATE.md` and names exactly one committed `docs/engineering/reviews/rfcs/` report per triggered RFC number, all from one review round ([Synchronized rounds](#synchronized-rounds)), `npm run ci:doc-review` (`tools/md-lint/src/pr-review-check.ts`) shall verify each named report under [Pull request gate](#pull-request-gate) and [Hostile-input bounds](#hostile-input-bounds) against `<head>` (under `--range`) or workspace `root` (under `--files`), binding it to every triggered RFC file of its number that exists there, without echoing raw pull request text (`REQ-HRN-071`), and every non-bot pull request that changes `docs/engineering/reviews/RRR-TEMPLATE.md` shall record a passing `## Compliance review` verdict (adding that path to the governed paths of `RFC-0015` `REQ-PRC-026` under `P19`); if `## RFC review` holds more than one verdict block, or `REPORT:` is missing, placeholder or malformed, repeats a path, names more than 64 paths, a path holding a backslash or a path absent from `<head>` or `root`, omits or repeats a triggered RFC number, or names a report that fails the schema of the governing template, is non-passing, holds other than one `VERDICT:` line in its first section, differs from the block in `ROUND:`, `REPORT:` or summed counts, differs in slug or version from a triggered RFC file of its number at `<head>` or `root` (at `<mergeBase>` solely when that number has no triggered file at `<head>`), binds to an RFC file whose frontmatter holds no valid `version`, or breaks a bound, or if the governing template is absent, or if a pull request changes `docs/engineering/reviews/RRR-TEMPLATE.md` without a passing `## Compliance review` verdict, then `npm run ci:doc-review` shall exit non-zero naming the defect by `REPORT:` entry index and parsed RFC number, the repeated block, or the changed template path, and direct the calling session to commit a validated passing report under `docs/engineering/reviews/rfcs/`, correct `REPORT:` and keep exactly one block, and the author to record the passing compliance verdict, and rerun `npm run check:review` and `npm run ci:doc-review` (`D40ff-008`). [example] [environment] |
| REQ-GOV-034 | Before invoking `rfc-reviewer` on an RFC that cites newly adopted decisions, the RFC author (`rfc-writer`) shall commit the governing `D<sid4>-<nnn>` rows in `docs/decisions.md` while keeping `docs/design-principles.md` a standalone constitution without mandatory two-file parity (`D1062-001`, `D2ffd-002`, `P20`, `P25`); if the RFC at the pinned review commit cites a `D*` ID that `git show <pinned-sha>:docs/decisions.md` lacks, then `rfc-reviewer` Pass 0 shall emit a blocking `COR` naming the missing or uncommitted decision ID, and if an RFC cites a `D*` ID absent from `docs/decisions.md` on disk, then `npm run check:refs` shall exit `1` naming the missing decision ID, and in each case the author shall commit the adopted decision row in `docs/decisions.md` and rerun `npm run check:refs` and `rfc-reviewer` (`D40ff-008`, `D1062-001`). [example] |
| REQ-GOV-035 | Extending `REQ-GOV-017`, `REQ-GOV-018`, `REQ-GOV-022`, `REQ-GOV-024`, `REQ-GOV-025`, `REQ-GOV-030`, `REQ-GOV-032` and `REQ-GOV-033` under `P19` (`D2f16-035`, `D2f16-036`), an RFC may have one held file `docs/engineering/rfcs/<NNNN>-<slug>-held.md`, a supplement of kind `held` exempt from the `## Supplements` listing and H2-ID rules, in the layout of `docs/engineering/reviews/HELD-TEMPLATE.md`, present only while it holds 1 to 12 rows, each queuing one accepted `REC`, `RISK` or `OBS` finding (`OBS`: a non-blocking observation on text outside the reviewed change, ID `R<origin-round>-OBS-<NN>`, counted in no verdict field; `Held` joins the allowed dispositions of all three) whose fix is a text-only edit of that RFC's own files that adds or changes no requirement row, keyed when added to a finding of the row's own code on that RFC in a committed review report, or, with code `REC`, to a `docs/decisions.md` row whose `Decision` cell names `RFC-<NNNN>`, resolved as [Held findings](#rfc-review-contract) states, while `OBJ` and `COR` keep their blocking dispositions; a pull request that adds rows shall name each on a `Held added:` line under `## RFC review`, after a blank line and outside the verdict block; when the held file holds rows at `<mergeBase>`, a pull request that changes, renames or deletes `rfcs/<NNNN>-<slug>.md`, bots' pull requests and mechanical edits included, shall apply every one of them and move them unchanged into a new applied file `docs/engineering/reviews/rfcs/<NNNN>-<slug>-held-applied-<YYYY>-<MM>-<DD>.md` (UTC; `-<HH>-<MM>` added when that path holds a file), which `rfcs/` admits beside reports and which stays as committed, leaving in the held file only rows it names on `Held added:`; and no other pull request shall change or remove a `<mergeBase>` row or delete the held file; if a held or applied file breaks the layout, the name, the code or a cell rule that the template marks as checked, or a bound of [Hostile-input bounds](#hostile-input-bounds), or a held or applied file holds a `Location` outside its RFC's files, or a held file holds a 13th row or a repeated key, then `npm run check:review -- <file>` and `npm run audit:reviews` shall exit `1`, and if a pull request adds a row it does not name or whose key does not resolve as above, names on `Held added:` a key it does not add or writes a `Held added:` line outside the template's grammar, or changes or removes a `<mergeBase>` row other than by that move, bots' pull requests included, or if, when the held file holds rows at `<mergeBase>`, a pull request that changes, renames or deletes the RFC's file leaves one of those rows in the held file or adds no applied file holding exactly those rows, then `npm run ci:doc-review` shall exit `1`, each printing `P11`-sanitized `Found:`, `Fix:` and `Retest:` lines that cite the file and row, or a `Held added:` key, as [Hostile-input bounds](#hostile-input-bounds) states, and direct the author to move the finding to its blocking disposition or an issue, name the row, restore it, or apply and move every pending row, then rerun the command that failed; and if the governing copy of `HELD-TEMPLATE.md` (at `<mergeBase>`, at `<head>` when `<mergeBase>` has none, or in the working tree for `npm run check:review` and `npm run audit:reviews`) is absent, unreadable, a symbolic link or over its bound, or holds zero, several or an unclosed `markdown` fence under `## Held file` or `## Applied file`, then these commands shall exit `2` naming it and direct the author to restore it and rerun (`D40ff-008`). [example] [environment] |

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

Recovery from trace failures and `npm run features:check`:
[REF-0000-03][ref3].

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
   [RFC-0040](0040-governance-lifecycle.md) `REQ-GOV-077` (`D2f16-048`, S11)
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
   separately. Any pull request that amends an RFC applies and moves every
   pending held row; a one- or two-word wording fix goes into the held
   queue instead of its own pull request. Name each added row on
   `Held added:` (`REQ-GOV-035`).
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

Transition of superseded rows to Accepted `RFC-0040` and `RFC-0016` (`#424`,
S9): [REF-0000-02][ref2].

### Source records

Historical text: [REF-0000-02][ref2].

### Impact

```text
decision → requirement → feature → artifact → create, amend or delete
```

The preserved governance figures show the full downstream
[decision propagation tree][fig1] and the seven-step
[supersession lifecycle flow][fig2] (S7). Guidance: [REF-0000-03][ref3].

### Evidence model

Guidance: [REF-0000-03][ref3].

### Validation

Historical text: [REF-0000-02][ref2].

### Index

Historical text: [REF-0000-02][ref2].

### Companion supplements and version history

Version rollover, the six supplement kinds with their H2 prefixes, header
lines, listing, source inheritance and the checks on supplements
(`REQ-GOV-016` to `020`, `REQ-GOV-029`): [REF-0000-03][ref3]. The seventh
kind, `held`, follows `REQ-GOV-035` and [Held findings](#rfc-review-contract).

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
[RRR-TEMPLATE.md][rrr-template]. `Held added:` lines of `REQ-GOV-035` may
follow the block, the exemption line or `N/A` after a blank line.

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

**Ruled findings (`D2f16-023`, review after).** Until an amendment of
`REQ-GOV-023` and `REQ-GOV-024`, which the session commander owns, a finding
of any class still open two rounds after its origin, while its RFC's open
total keeps falling, is settled by a session commander ruling: the author
applies the ruled change, the ledger records `Ruled` with the `D*` ID and
the loop continues. The other halts of `REQ-GOV-023` stand.

**Held findings (`REQ-GOV-035`, `D2f16-035`, `D2f16-036`).** Accepted
non-blocking findings that a pull request leaves unapplied wait in the
RFC's held file. An `OBS` notes text outside the change under review; a
point on the change itself is a `REC` or `RISK`. The calling session of a
review, or the author of a decision that queues an item, adds and names
rows; reviewers propose rows and write none. Work needing code, tests or a
requirement row goes to an issue (`P16`). A one- or two-word wording fix
goes into the held queue instead of its own pull request. Any pull request
that amends an RFC, mechanical or not, takes every pending row, so no pull
request clears one row alone, and the applied rows move beside the review
reports; a pull request whose applied rows edit a normative section needs
a verdict block under `REQ-GOV-025`. Under `P19` the later `D2f16-036`
reads into `D2f16-035`: rows the amending pull request itself adds and
names are its non-blocking findings still open after round 3, not pending
rows, and rows added on `main` after its `<mergeBase>` wait for the next
amendment.
Keys resolve at `<head>`: a report is on the RFC when its file name carries
the RFC's number, and it holds a finding when a line of its
`REV-<NNNN>-03` section starts with `[<finding ID>]`; a decision key
resolves to its row of `docs/decisions.md`. The checks pair held files,
applied files and each `Location` with an RFC by its number and the path
form alone, never by slug, so a later rename or deletion on `main` leaves
committed rows valid. `RFC-0040` `REQ-GOV-096` exempts held files from the
superseded-ID checks of `npm run check:refs` and `npm run audit:refs`, as
those checks exempt `docs/engineering/reviews/`. A pull request that
renames or deletes an RFC amends it and takes its queue the same way; the
applied file takes the slug at `<head>`, or at `<mergeBase>` for a
deletion, and names the RFC without a link. A pull request that deletes an
RFC adds no row for it and leaves no held file, and `REQ-GOV-096` fails a
held file whose slug names no RFC. Held rows are data: the
applier checks each `Change` against its cited finding before applying it.
The `rfc-writer` prompt, the `rfc-reviewer` and `pr-ship` skills, the RFC
area rule and the pull request template carry these duties (`#525`).
Agents read a held file with `npm run rfc -- <N> --held` (`RFC-0040`
`REQ-GOV-095`) or open it directly. [HELD-TEMPLATE.md][held-template]
holds the layout, the keys and the pull request line.

**In-flight RFC PR transition and rollback (`REQ-GOV-025`).** Open RFC pull
requests created before `REQ-GOV-025` lands obtain a Round 1 `rfc-reviewer`
verdict (or valid `EXEMPT: mechanical` line) before merge. If
`checkPrRfcReview` false-positives on `main`, the session commander owns
rollback: revert the `checkPrRfcReview` gate invocation (or switch it to
advisory observe logging) in a fix PR, document the root cause and rerun
`npm run ci:doc-review` and `tools/md-lint/test/pr-review-check.test.ts` to
verify recovery (`D40ff-008`). [Rollout and rollback](#rollout-and-rollback)
holds the rollback contract for `REQ-GOV-032` and `REQ-GOV-033`.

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
  and `docs/`. `rfcs/` holds review reports, the applied held files of
  `REQ-GOV-035` (validated against [HELD-TEMPLATE.md][held-template], not
  the report schema) and `.gitkeep`.
- **Interim rule for the other directories (`#476`):** `compliance/`, `code/`
  and `docs/` hold `.gitkeep` alone until issue `#476` lands their templates,
  filename grammars and checks; the reviews
  [README.md](../docs/engineering/reviews/README.md) says where those
  verdicts and findings go until then. Issue `#476` owns the change, and its
  templates landing is the trigger that amends this rule.
- **Direct writes and commit ownership (`D8efc-002`, `RFC-0005`
  `REQ-HRN-187`):** Generated review agents hold file-write permission on
  the harnesses `REQ-HRN-187` names so `rfc-reviewer` persists its report
  directly to disk, while authors own target RFC and code edits and the
  calling session or mission owns verification, `git add`, `git commit` and
  `git push`. Under `P19`, `REQ-HRN-187` narrows the read-only property of
  the `REQ-GOV-021` orchestrator to this: it writes its assigned report path
  and no other file. Where a reviewer has no working file-write tool (OpenCode
  until `#431`, Codex until `#216` qualifies it live), the fallback of
  workflow step 2 in [RRR-TEMPLATE.md][rrr-template] applies. Issues `#431`
  and `#216` own the two gaps, and each one landing is the trigger for
  removing the fallback on its harness.
- **Doc-review listing (`RFC-0005` `REQ-HRN-185`):** Persisted records under
  the four directories are exempt from the per-file `## Doc review` listing
  of `REQ-HRN-016`. `RRR-TEMPLATE.md`, `README.md` and lookalike paths such
  as `docs/engineering/reviews-other/` stay listed, and every record still
  passes `npm run lint:md` and `npm run check:review`.
- **Tool boundaries (`D8efc-002`, `D1062-001`, `RFC-0005` `REQ-HRN-184`):**
  `tools/governance/src/rfc-reader.ts` (`npm run rfc`) changes only as
  `RFC-0040` `REQ-GOV-095` states for held files, and `npm run lint:dupes`
  exempts `docs/engineering/reviews/**` and held files. The pure zero-I/O
  parsers for filenames, the template skeleton, report content, verdict
  blocks, held rows, applied-file names and `Held added:` lines live in the
  leaf `tools/governance/src/review-schema.ts`, and
  `npm run check:review -- <file>` is the targeted retest of a held or
  applied file.
  `tools/repo-check/`, `tools/md-lint/` and `tools/ci/` import that leaf one
  way, and `tools/governance/test/review-schema.test.ts` asserts those
  relative-import edges. The command-line entries and the bounded file reader
  stay in `tools/repo-check/src/review-reports.ts`, from which
  `tools/md-lint/src/pr-review-check.ts` takes the reader.
- **Pre-review decision commitment (`REQ-GOV-034`):** Pass 0 reads the
  decision log at the pinned review commit and so catches a row that exists
  only in the working tree; `npm run check:refs` reads the file on disk and
  catches an ID that exists nowhere.

#### Report immutability

A committed report is an audit record (`REQ-GOV-030`).

- The calling session assigns each report path before dispatch, at a UTC
  minute whose path holds no file. A reviewer that finds its assigned path
  occupied by a file from an earlier run returns to the caller without
  writing, and the caller assigns a later minute.
- In-place repair applies to the current round's uncommitted reports alone.
  The calling session makes two kinds of edit and no other: a repair that
  `npm run check:review` names and that changes no finding, verdict or
  count, and the `REPORT:` line of each report of the round when a path of
  that round is reassigned, so every report names the final path set. It
  lists each edit in the report's last section; any other defect, truncated
  content included, goes back to the reviewer for a rerun at a later-minute
  path, after the calling session removes the defective uncommitted report,
  and that rerun counts against the one-rerun cap below.
- Committed and earlier-round reports stay as committed. Before staging, the
  calling session runs the write-scope check of workflow step 3 in
  [RRR-TEMPLATE.md][rrr-template]: it reverts every change, a difference
  from the dispatch record of that step (a clean tree, or the status with
  the object hash of each dirty file), other than the round's assigned
  report paths (a committed report with `git restore`),
  counts the run that made it as failed, removes that run's report and every
  report file left by a run that handed nothing back, reruns the failed run
  once at a later-minute path and reruns `npm run check:review -- <file>`.
  A second failure of either kind for one RFC in a round holds the round
  for a ruling (`REQ-GOV-003`).
- A template migration under
  [Thresholds and residual risks](#thresholds-and-residual-risks) is the one
  edit a committed report receives, and it changes headings alone.
- A pull request that tightens a rule of
  [Report validation](#report-validation) ships only a rule that every
  committed report passes. `npm run audit:reviews` inside its
  `npm run check` is the retest, and its author narrows the rule until that
  run exits `0`.

#### Report validation

`npm run check:review` and `npm run audit:reviews` apply these rules
(`REQ-GOV-032`).

- **Template:** The required sections are the `## REV-<NNNN>-<NN>: <Title>`
  lines of the one four-backtick `markdown` fence under `## Report skeleton`.
  Their numbers start at `01`, rise by one and appear once each.
- **Report:** The filename follows the grammar of `REQ-GOV-030`. The
  header, the headings, the code fences and the three kinds of line that
  keep the checked text close to the rendered text (a comment opener at any
  position, a line-opening HTML block, a setext heading) follow
  "Non-normative header and boundaries" in [RRR-TEMPLATE.md][rrr-template],
  which also defines the code fence the checker scans.
- **Layout:** `npm run audit:reviews` checks the closed layout and validates
  every report under `rfcs/`.
- **Order and paths:** Diagnostics name repo-relative paths with forward
  slashes and sort by UTF-16 code unit, so output is identical on macOS,
  Windows and Linux.

| Exit | Meaning | Owner and action |
| --- | --- | --- |
| `0` | Every checked file passes | None |
| `1` | A report, a layout entry or a bound fails, or a named target file is absent | The calling session repairs a report within [Report immutability](#report-immutability), the author any other file, and reruns `npm run check:review -- <file>` |
| `2` | The template fails its rules or bounds, or the command line is unusable (usage text in place of `Found:` lines) | The author restores `RRR-TEMPLATE.md` or `HELD-TEMPLATE.md` or corrects the arguments and reruns |
| `3` | An internal error, a read the operating system refuses included, printed as one sanitized line | The session commander records the line in an issue and reruns the command once the fault is fixed |

#### Hostile-input bounds

Report files, the template, the `REPORT:` text of a pull request body, RFC
file names and Git blobs are untrusted data (`P10`). `review-reports.ts` and
`pr-review-check.ts` apply these bounds to the reads that `REQ-GOV-032` and
`REQ-GOV-033` add: review reports, the template and the RFC file read for
version binding, and to the reads `REQ-GOV-035` adds (last bullet). Reads
that predate them, the bot-author list and the RFC diff of the mechanical
exemption, keep their own rules (`REQ-GOV-025`, `RFC-0040` `REQ-GOV-063`).

- **Working-tree reads:** `lstat` shows every path component as a directory
  or regular file, and `realpath` stays inside the repository root. A
  symbolic link or an escape on a report or directory exits `1`; on the
  template it exits `2`.
- **Git reads:** A blob is read only when its tree entry has mode `100644` or
  `100755`. Git runs with `shell: false`, with inherited variables matching
  `/^GIT_/i` removed, and with `--end-of-options` before revisions and `--`
  before paths. The tree is listed with `git ls-tree -l -z`, so Git quotes
  no name, and a triggered name that is valid UTF-8 and holds no backslash
  is matched verbatim; other names are a
  [residual risk](#thresholds-and-residual-risks).
- **Size:** Each file or blob holds at most 1,048,576 bytes, measured before
  its content is read.
- **`REPORT:` tokens:** Paths use forward slashes, appear once each and
  number at most 64, which exceeds the 43 RFCs registered at v1.10. Because
  `## RFC review` holds one block, the bound holds per pull request and the
  template loads once per run. A pull request that triggers more RFCs than
  the bound is split, and the session commander raises the bound by
  amendment when the register passes 60 RFCs.
- **Diagnostics:** Every exit path, usage errors included, passes its text
  through `P11` redaction of home paths and email addresses. A defect on a
  `REPORT:` entry cites its one-based entry index and, once the filename
  grammar matches, its parsed RFC number; the slug and other pull request
  text stay out of the output (`REQ-HRN-071`).
- **Held files (`REQ-GOV-035`):** Held files, applied files,
  `HELD-TEMPLATE.md` and their blobs at `<mergeBase>` and `<head>` take the
  working-tree, Git and size bounds above; a break exits `1`, or `2` on
  `HELD-TEMPLATE.md`. A key resolves against reports under the same bounds,
  and against `docs/decisions.md` under the working-tree and Git bounds at
  up to 4,194,304 bytes, exiting `1` on a break. A `Key`, `Location` or
  `Change` cell holds at most 200 characters after unescaping `\|`; a cell
  holding a code point of Unicode General Category `Cc`, `Cf`, `Zl` or `Zp`
  exits `1`, and `;` and path characters stay valid. A held or applied file
  defect cites the file and the one-based row number; a `Key` or
  `Location` is echoed only when it matches its grammar in
  [HELD-TEMPLATE.md][held-template] and passes these bounds, and a `Change`
  is never echoed. `## RFC review` holds at most 64 `Held added:` keys of
  at most 200 characters each; a key is echoed only when it matches the key
  grammar and passes these bounds. Any other key is cited by its one-based
  index among the section's keys, and a line outside the grammar by its
  one-based index among the section's `Held added:` lines, each with the
  RFC number when its line names one. `Held added:` lines after a blank
  line are skipped by the verdict-block and exemption parsers and form no
  ignored block; one inside a verdict block exits `1`. Under `--files`,
  which has no `<mergeBase>`, the pull request checks of `REQ-GOV-035`
  print a skip notice.

#### Pull request gate

`npm run ci:doc-review` verifies a passing `## RFC review` block as follows
(`REQ-GOV-033`). `<mergeBase>` is the commit `git merge-base <base> <head>`
prints, for either range form (`<base>..<head>` or `<base>...<head>`).

- **One block:** The section holds exactly one verdict block, bounded as
  [RRR-TEMPLATE.md][rrr-template] states: a blank line, a fence line or a
  heading ends a block. A second complete block after such a boundary,
  passing or not, fails the check. Lines after a boundary that fall short of
  the fourteen fields form no block: the check prints them as an ignored
  block and judges the complete one. `Held added:` lines are skipped
  instead, as [Hostile-input bounds](#hostile-input-bounds) states. Lines
  with no boundary between them are one block, in which a repeated field
  takes its last value and a `VERDICT:` other than `pass` stays
  ([residual risk](#thresholds-and-residual-risks)).
- **Governing template:** Under `--range` the template comes from
  `<mergeBase>`, so a pull request is judged by the template it started from.
  It comes from `<head>` only when `<mergeBase>` holds none, which is the
  pull request that introduces it. The working tree is read under `--files`
  alone. A template absent from every allowed source fails the check closed.
- **Template changes:** A non-bot pull request that changes
  `RRR-TEMPLATE.md` records a passing `## Compliance review` verdict.
  `REQ-GOV-033` adds that path to the governed paths of `RFC-0015`
  `REQ-PRC-026` under `P19`.
- **Each cited report:** It exists at `<head>` (or `root` under `--files`)
  and passes [Report validation](#report-validation) against the governing
  template. Its `## REV-<NNNN>-01` section holds exactly one line that starts
  with `VERDICT:`, lines inside code fences included, and that line opens
  the section's one fourteen-field block, with `VERDICT: pass`,
  `OBJECTIONS: 0`, `CORRECTIONS: 0`, `UNRESOLVED-FEEDBACK: 0`, the `ROUND:`
  of the pull request block and the same set of `REPORT:` paths.
- **Binding to the RFC:** Every triggered RFC file `rfcs/<NNNN>-<slug>.md`
  that exists at `<head>` (or `root`) is bound to the one report cited for
  its number: the report's `<slug>` equals the file's and its `v<M.N>` equals
  the file's frontmatter `version`. A moved RFC, or a second file under a
  reviewed number, therefore needs a report on the file as it stands at
  `<head>`. Slug and version come from `<mergeBase>` solely when the number
  has no triggered file at `<head>`, which is a deleted RFC. A bound RFC
  file whose frontmatter holds no valid `version` fails the check
  (`RFC-0040` `REQ-GOV-060`). Under `--files` there is no Git history, so a
  deleted RFC, absent from `root`, binds by slug alone; `--range`, the form
  CI runs, binds its version at `<mergeBase>`.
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
- The halts of `REQ-GOV-023` apply to each RFC by its own reports: its open
  IDs at `origin + 2` and the open totals of its own consecutive rounds. An
  open total already at `0` is converged and trips no halt. The `Round 5`
  ceiling counts the shared round number.
- An RFC that enters the pull request after Round 1 is reviewed at the
  shared round number. Its report records `DISPOSITION-LEDGER: complete` and
  states in its ledger section that the RFC has no earlier round.
- When a path of the round is reassigned, the calling session corrects the
  `REPORT:` line of every uncommitted report of that round under
  [Report immutability](#report-immutability) before commit; a report left
  with the old path set fails the gate on its `REPORT:` set.
- A run that halts before resolving its target RFC returns its
  `needs-author` block to the caller with `REPORT: none` and persists no
  file.

#### Rollout and rollback

- **Cutover (`REQ-GOV-033`):** An open RFC pull request that holds a passing
  13-field block persists a review round at its head, commits the report and
  adds `REPORT:` before merge.
- **Rollback of `REQ-GOV-032`:** If `npm run audit:reviews` fails valid
  reports on `main`, the session commander removes the `audit:reviews` step
  from `npm run check` in a fix pull request, which also relaxes the wiring
  and real-repository assertions of
  `tools/repo-check/test/review-reports.test.ts` and lists them under
  `## Test changes` (`RFC-0008` `REQ-BLD-045`), and records the root cause in
  an issue. Retest: `npm run check:review`, `npm run check` and the files
  `tools/repo-check/test/review-reports.test.ts`,
  `tools/repo-check/test/review-reports-bounds.test.ts` and
  `tools/governance/test/review-schema.test.ts`.
- **Rollback of `REQ-GOV-033`:** If the `REPORT:` gate fails valid pull
  requests, the session commander removes the gate call from
  `pr-review-check.ts` in a fix pull request, which also relaxes the gate
  assertions of `tools/md-lint/test/pr-review-gate.test.ts` and
  `tools/md-lint/test/pr-review-report.test.ts` and lists them under
  `## Test changes`, and records the root cause in an issue. Retest:
  `npm run ci:doc-review` and those two files (`D40ff-008`). The one-block
  check and the fourteen-field recognition of `tools/ci/src/pr-body.ts`
  stay in force; a false positive from either follows the
  `checkPrRfcReview` rollback of
  [RFC review contract](#rfc-review-contract), retested with
  `tools/ci/test/pr-body.test.ts` as well; issue `#501` owns the gap in
  that retest, which turns red once the gate invocation is removed.
- **Cutover and rollback of `REQ-GOV-035`:** The checks bind when the pull
  request that adds them, the one that closes `#525`, merges; until then
  the calling session of each pull request checks by hand against
  [HELD-TEMPLATE.md][held-template] each held row it adds, each applied
  file it adds, each held file it adds or changes and the move of every row
  held at `<mergeBase>`, as step 4 of `agents/skills/pr-ship/SKILL.md`
  directs. If a held check fails valid
  files or pull requests on `main`, the session commander removes that
  check's call from `review-reports.ts` or `pr-review-check.ts` in a fix
  pull request that lists the relaxed assertions of the files
  [TC-0000-03][tc3] names under `## Test changes`, records the root cause
  in an issue and reruns `npm run audit:reviews`, `npm run ci:doc-review`
  and those files.
- **Restoring enforcement:** The session commander owns the issue a rollback
  opens. The pull request that fixes its root cause restores the step or
  gate call and the relaxed assertions, and closing the issue needs both.

#### Thresholds and residual risks

- **Linux pull request CI (`#244`):** `npm run audit:reviews` runs in
  `npm run check` locally and before push. Linux pull request CI runs it
  once the full `check` job of issue `#244` lands, whose definition of done
  names that step; until then `npm run ci:doc-review` covers the reports a
  pull request cites. In that interval a Markdown file added under the four
  record directories and cited by no `REPORT:` passes Linux pull request CI
  without a `## Doc review` verdict (`RFC-0005` `REQ-HRN-185`), and the
  local and pre-push `npm run check` is its guard. Issue `#244` owns the
  gap, and its `check` job landing closes it.
- **Audit cost (residual risk):** `npm run audit:reviews` walks every entry
  under `docs/engineering/reviews/` and prints one diagnostic per defect,
  with no cap on entries. When its wall-clock time, as the median of three
  runs on the commander's Mac, passes 2 s, or `rfcs/` holds more than 500
  reports (a review point set by judgment), the session commander profiles
  the run, decides on sharding, caching or an entry cap and rechecks the
  `npm run check` duration
  (`RFC-0008` `REQ-BLD-110`).
- **Template evolution (residual risk):** A change to a skeleton H2 applies
  to every committed report at once. The session commander who edits the
  skeleton owns the risk; the first skeleton H2 change is the trigger; the
  same pull request migrates the headings of every existing report and of
  the fixture reports in tests that load the real template (listed under
  `## Test changes`) and passes `npm run audit:reviews`. Because the gate
  judges cited reports by the `<mergeBase>` template, a skeleton change
  ships in its own pull request, apart from RFC amendments.
- **Same-version edits (residual risk):** An RFC, supplement or template
  edited after its passing round without a version change still matches its
  report. The session commander who merges owns the risk and, before
  merging, runs `git log <pinned-commit>..<head>` over the triggered RFC
  files, their supplements and `RRR-TEMPLATE.md` from the pinned commit the
  cited reports record in `EVIDENCE:`; any commit it lists is the trigger,
  answered by a new round.
- **Gate code (residual risk):** The gate runs from the pull request
  checkout, so a pull request that changes the gate entry
  `tools/md-lint/src/pr-review-check.ts`, a module it imports, the
  `ci:doc-review` script entry of `package.json` or
  `.github/workflows/pr.yml` can weaken its own check. The session commander
  owns the risk; such a pull request is the trigger, and its independent
  code review (`D7141-016`) confirms the gate still rejects the negative
  controls of [TC-0000-02][tc2].
- **Reviewed revision (residual risk):** A report pins a commit that a
  rebase between rounds or the squash-merge can leave on no branch. Once
  the pull request exists, its head ref keeps the last pushed head; pins of
  rounds run before it opens, or before a rebase, may stay unresolvable. The
  session commander owns the risk; the first audit that needs to re-read a
  report against its pinned commit is the trigger for deciding on tags per
  round.
- **Rendering parity (residual risk, `#510`):** A fence opened under a
  list item or block quote stays open for the checker after a renderer has
  closed it with its container, so a comment opener on the next line hides
  a counted block from the rendered report; this route is executed. Inline
  HTML after a list marker or other text, a link title that spans lines and
  a lone carriage return are reasoned from CommonMark and unexecuted. The
  session commander owns the risk and issue `#510` the code that closes the
  fence route. Before merging, the session commander who merges checks that
  every fence opener in the first section of each cited report starts at
  column 0 outside a list item or block quote; the first report that fails
  this, or the `#476` templates reusing the parser, is the trigger for
  requiring the block in a top-level `text` fence.
- **Gate inputs (residual risk, `#510`):** Two inputs pass the gate against
  its intent ([TC-0000-02][tc2], G2 and G3). A changed RFC file whose name
  holds a backslash or bytes that are not valid UTF-8 is bound to no
  report; `npm run governance:sync -- --check` is the second guard and
  fails on two files under one RFC number (verified for a backslash name).
  Two complete blocks with no boundary between them count as one. The
  session commander owns the risk and issue `#510` the code that closes
  both. A name that holds a line feed is no triggered path, so the gate,
  the second guard and `#510` pass it by and review alone guards it. Before
  merging, the session commander who merges runs
  `git diff --name-only -z <mergeBase> <head> -- rfcs/` and reads
  `## RFC review`: a name that opens with an RFC number and falls outside
  `<NNNN>-<slug>.md` holds the merge until the file is renamed, and a
  second `VERDICT:` line holds it until one block remains.
- **Sibling reports (residual risk):** The write-scope check exempts the
  round's assigned paths, so it misses one reviewer of a synchronized round
  changing a sibling's uncommitted report; the prompt rule that a reviewer
  writes its own path alone is the guard. The session commander owns the
  risk; the first report that differs from the text its reviewer handed
  back is the trigger for a content-hash recheck before staging.
- **Reviewer profile room (residual risk):** `rfc-reviewer` reads this RFC,
  its skill and `RRR-TEMPLATE.md` in full. At v1.14 that set is about 9,100
  characters over its soft `RFC-0005` `REQ-HRN-294` budget beside the
  largest RFC, `RFC-0008`, and the overflow row of
  `docs/engineering/context-profiles.md` records the current figure
  (`D2f16-048`): the trigger has fired. The session commander owns the
  risk; the answer is moving non-normative text of this RFC or `RFC-0008`
  into supplements until `npm run agents:sync` reports no `rfc-reviewer`
  overflow, and work continues meanwhile.
- **Bot changes to the template (residual risk):** A bot pull request is
  exempt from `## Compliance review`. Merge-base authority keeps such a
  change from weakening its own gate. The session commander owns the risk;
  the first bot pull request that touches `docs/engineering/reviews/` is the
  trigger for adding the path to the bot-exemption revocation list of
  `RFC-0040` `REQ-GOV-063`.
- **Held queue integrity (residual risk, `REQ-GOV-035`):** No check proves
  that a moved row's change was made, that a row's `Change` matches its
  key's finding and adds no requirement row, who added a row, that a ledger
  entry of `Held` has its row, that two open pull requests do not move the
  same rows, or that a committed applied file stays as committed, and a
  change to `HELD-TEMPLATE.md` needs no `## Compliance review`. The reviewer
  of the amending pull request checks each moved row against the diff, and
  the calling session restores an applied file as it restores a report. The
  session commander owns the risk; the first such case found is the trigger
  for a check in `npm run ci:doc-review`.

## Alternatives

Rejected options, Do Nothing cases, drawbacks and owner-bound reversal
triggers: [REF-0000-01][ref1].

## Security and privacy

Treat all source text as data. Resolve repository paths and selectors
offline. Keep private locators and transcript content out of records,
reports and public evidence. Report a rejected record by ID and field.

Review persistence adds five untrusted inputs: persisted report files,
`RRR-TEMPLATE.md`, the `REPORT:` text of a pull request body, RFC file names
and the Git blobs of reports, the template and bound RFC files read at
`<mergeBase>` and `<head>` (`P10`, `RFC-0004` `T14`). Held files
(`REQ-GOV-035`) add held and applied files, `HELD-TEMPLATE.md`, their Git
blobs and the `Held added:` text of a pull request body.

| Risk | Control |
| --- | --- |
| A report, directory or template is a symbolic link or resolves outside the repository | [Hostile-input bounds](#hostile-input-bounds): `lstat` per component and `realpath` containment |
| A Git tree entry is a link or submodule, Git options are injected, or Git quotes an RFC file name | Modes `100644` and `100755` only, `shell: false`, `GIT_*` removed, `--end-of-options`, `ls-tree -z` with verbatim match of valid UTF-8 names that hold no backslash |
| Oversized input or many `REPORT:` paths exhaust the check | 1,048,576 bytes per file or blob and 64 paths |
| A pull request weakens the template that judges it | [Pull request gate](#pull-request-gate): the template comes from `<mergeBase>`, and a template change needs `## Compliance review` |
| A passing block cites a failing, stale or foreign report, or a moved RFC goes unreviewed | One block; verdict and round checks; slug and version binding of every triggered RFC file at `<head>`; the inputs that pass these are the gate-inputs residual risk |
| Pull request text or a private path reaches CI output | `P11` redaction on every exit path; `REPORT:` defects cite entry index and RFC number |
| An unclosed code fence hides headings from the parser | Reports exit `1` and the template exits `2` |
| Held and applied files, `HELD-TEMPLATE.md` or `Held added:` entries (`REQ-GOV-035`) carry oversize, linked or disallowed-character input, or plant an edit order behind a borrowed key | The held-file bounds of [Hostile-input bounds](#hostile-input-bounds); keys resolve to a finding on the same RFC; the template comes from `<mergeBase>`; the applier checks each row against its finding |
| A report shows one verdict rendered and another to the parser | Reports with a comment opener anywhere on a line, a line-opening HTML block or a setext heading exit `1`; the gate needs exactly one `VERDICT:` line in the first section; other routes are the rendering-parity residual risk |

The residual risks are those of
[Thresholds and residual risks](#thresholds-and-residual-risks) and the
proof gap recorded under [TC-0000-02][tc2], each with its owner and trigger.

## Test plan

Verification cases for `F-GOV-001` (`REQ-GOV-001`–`003`, `005`, `016`–`020`,
`026`–`029`) and `F-GOV-002` (`REQ-GOV-021`–`025`) live in
[TC-0000-01](../docs/engineering/rfcs/0000-rfc-process-test-plan.md#tc-0000-01)
(`D8326-010`). Cases and paired negative controls for `REQ-GOV-030`–`034`
(`F-GOV-002`) live in [TC-0000-02][tc2], which also holds the cross-OS rows,
the `environment:` case of `REQ-GOV-033` and the reason `REQ-GOV-032` stays
`[example]`. Cases and negative controls for `REQ-GOV-035` live in
[TC-0000-03][tc3]. Existing checks cover [RFC-0008][scripts].

## Unresolved questions

- How should [RFC-0017](0017-harness-engineering.md#coverage-check) retain
  a release review when its requirement gains a named test? The Phase 7
  owner should evaluate the [proposal][plan] to separate supplementary
  obligations from fallback checks. The shared process stays in force
  pending adoption.

[log]: ../docs/decisions.md
[register]: README.md
[ranges]: README.md#requirement-id-ranges
[trace]: 0008-repository-build-release.md#traceability
[scripts]: 0008-repository-build-release.md#script-contract
[summary]: ../docs/engineering/rfc-summary.md
[pr]: ../AGENTS.md#process-for-every-task
[plan]: ../docs/plans/completed/357-rfc-consolidation.md#phase-7-coverage-proposal-for-v01
[fig1]: ../docs/engineering/rfcs/0000-rfc-process-diagrams.md#fig-0000-01
[fig2]: ../docs/engineering/rfcs/0000-rfc-process-diagrams.md#fig-0000-02
[rrr-template]: ../docs/engineering/reviews/RRR-TEMPLATE.md
[ref1]: ../docs/engineering/rfcs/0000-rfc-process-reference.md#ref-0000-01
[ref2]: ../docs/engineering/rfcs/0000-rfc-process-reference.md#ref-0000-02
[ref3]: ../docs/engineering/rfcs/0000-rfc-process-reference.md#ref-0000-03
[tc2]: ../docs/engineering/rfcs/0000-rfc-process-test-plan.md#tc-0000-02
[tc3]: ../docs/engineering/rfcs/0000-rfc-process-test-plan.md#tc-0000-03
[held-template]: ../docs/engineering/reviews/HELD-TEMPLATE.md

## Supplements

- [0000-rfc-process-diagrams.md](../docs/engineering/rfcs/0000-rfc-process-diagrams.md):
  decision propagation tree (`FIG-0000-01`) and supersession lifecycle flow
  (`FIG-0000-02`).
- [0000-rfc-process-history.md](../docs/engineering/rfcs/0000-rfc-process-history.md):
  archived version history (`v1.0` to `v1.11`).
- [0000-rfc-process-test-plan.md](../docs/engineering/rfcs/0000-rfc-process-test-plan.md):
  verification matrix (`TC-0000-01`), durable review record cases with
  paired negative controls (`TC-0000-02`) and held file cases
  (`TC-0000-03`).
- [0000-rfc-process-reference.md](../docs/engineering/rfcs/0000-rfc-process-reference.md):
  alternatives (`REF-0000-01`), historical source records, validation and
  index design (`REF-0000-02`) and traceability, impact, evidence and
  supplement guidance (`REF-0000-03`).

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
- S11: `docs/decisions.md` at `755cc07b` plus `D2f16-048` (`#528`).
- S12: `docs/decisions.md` at `a11a2167` (`D2f16-032`, `D2f16-035`,
  `D2f16-036`), issue `#525` and `docs/plans/525-held-findings.md`.
