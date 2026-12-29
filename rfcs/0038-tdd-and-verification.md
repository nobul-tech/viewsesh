---
rfc: "0038"
status: Rejected
created: "2026-12-21"
version: "1.1"
target:
  - v0.0
  - v0.1
description: "Rejected TDD architecture proposal defining test-plan splits, adversarial verification stages, requirement-test provenance and evidence."
authors:
  - "mission M8326-014-rfc0038-tdd-architecture (Antigravity)"
requires:
  - "0000"
  - "0008"
  - "0015"
  - "0029"
  - "0036"
supersedes: []
superseded_by: []
---

# RFC-0038: Test-driven development and verification architecture

Versions:

- v1.1 (2026-12-28, mission M1062-010-rfc0038-explore-and-draft-pr) marks this
  proposal `Rejected` under `D1062-006` (superseding `D8326-012`) because 33 of
  36 clauses duplicate existing Accepted/Proposed specifications, conflict with
  Accepted `RFC-0040` or live `-test-plan.md` files, or are deferred non-goals
  (full crosswalk in `REF-0038-04`), retaining the historical proposal and
  supplements per `RFC-0000` "Lifecycle" while folding only `REQ-TDD-006` ->
  `RFC-0000` (`REQ-GOV-029`), `REQ-TDD-010` -> `RFC-0015` (`REQ-PRC-134`) and
  `REQ-TDD-026` -> `RFC-0008` (`REQ-BLD-236`).
- v1.0 (2026-12-21, mission M8326-014-rfc0038-tdd-architecture) proposes the
  unified TDD and verification architecture (`REQ-TDD-001` to `036`, targets
  `v0.0` and `v0.1`), codifying `D8326-010` WHAT-vs-HOW separation, the
  four-stage adversarial pipeline, bidirectional `REQ <-> Test` provenance,
  `D2882-019` seven-stage evidence separation and `D8326-015` `test-first`
  alignment (`D8326-012`, `D8326-013`, `D8326-014`).

## Summary

Unified TDD architecture: WHAT/HOW `-test-plan.md` split, four-stage
adversarial pipeline, bidirectional `REQ <-> Test` provenance, `D2882-019`
evidence, `RFC-0029` and `RFC-0036` v2.

**Rejection notice (`2026-12-28`, `D1062-006`):** This proposal is `Rejected`
because 33 of 36 clauses duplicate existing specifications, conflict with
Accepted `RFC-0040` and live `-test-plan.md` files, or represent deferred
non-goals (see
[REF-0038-04](../docs/engineering/rfcs/0038-tdd-and-verification-reference.md#ref-0038-04)).
Active folded controls live in [RFC-0000](0000-rfc-process.md) (`REQ-GOV-029`),
[RFC-0008](0008-repository-build-release.md) (`REQ-BLD-236`) and
[RFC-0015](0015-agentic-development.md) (`REQ-PRC-134`).

## Motivation

viewsesh provides per-line provenance for legal use (`P2`, `P8`). Prior sessions
established strong individual controls — EARS requirements and proof tags
([RFC-0000](0000-rfc-process.md)), `npm run trace` and `npm run features:check`
([RFC-0008](0008-repository-build-release.md)), independent review prompts
([RFC-0015](0015-agentic-development.md)), delivery gates
([RFC-0016](0016-change-delivery-lifecycle.md)), harness qualification
([RFC-0017](0017-harness-engineering.md)) and the `test-first` hook
([RFC-0029](0029-hook-test-first.md)) — yet left four recurring gaps (`S1`,
`S2`, `S3`):

1. **WHAT/HOW coupling:** Verbose `## Test plan` tables inside RFCs consumed
   228 KB across 21 RFCs (`13.9%` of the lean corpus), crowding `REQ-HRN-254`
   context budgets (`D8326-003`, `D8326-010`).
2. **Late oracle review:** Weak assertions, stub-passable oracles, missing
   negative controls and stand-in environment checks surfaced only at final PR
   review, after implementation was complete (`REQ-HRN-070`, `071`).
3. **One-way traceability:** `npm run trace` mapped `REQ-* -> file` without
   checking reverse `Test -> [REQ-*, Area, Tier, Oracle]` metadata or
   `-test-plan.md` coverage (`S4`, `S5`).
4. **Fragmented evidence rules:** Seven-stage evidence separation (`D2882-019`),
   five evidence challenges (`Df9cf-035`, `D2432-005`) and `D8326-015`
   `test-first` clarifications lacked one architectural home (`D8326-012`).

This RFC unifies those controls under IEEE 29148 requirements verifiability
(`S6`), ISO/IEC/IEEE 29119-3 test documentation (`S7`) and viewsesh principles
`P8` and `P12` ([design principles](../docs/design-principles.md)).

## Requirements

All IDs live inside the reserved range `REQ-TDD-001` to `049`
([rfcs/README.md](README.md#requirement-id-ranges)) using
[RFC-0000](0000-rfc-process.md#requirements) EARS patterns,
[proof tags](0000-rfc-process.md#proof-tags) and `D40ff-008` failure actions.

### Standards foundation and WHAT-vs-HOW separation

| ID | Requirement (EARS) | Target |
| --- | --- | --- |
| REQ-TDD-001 | Normative `REQ-<AREA>-<NNN>` requirement tables shall live exclusively in `rfcs/<NNNN>-<slug>.md`; if any file under `docs/engineering/rfcs/` defines a `REQ-*` requirement table, then the traceability check shall fail naming the file and line and direct the author to move normative rows into the owning RFC (`D8326-014`). [example] | v0.0 |
| REQ-TDD-002 | Detailed RFC verification catalogs (`## Test plan` tables mapping `TC-<NNNN>-<NN>` cases to `REQ-*`, area, tier, oracle type, fixtures and negative controls) shall live in `docs/engineering/rfcs/<NNNN>-<slug>-test-plan.md`, with the owning RFC `## Test plan` section holding a concise pointer and link (`D8326-010`); if an RFC test-plan link is broken or omits an active `REQ-*` ID, then review and validation shall fail naming the missing ID and direct restoring the mapping before merge. [example] | v0.0 |
| REQ-TDD-003 | Every companion supplement under `docs/engineering/rfcs/<NNNN>-<slug>-<kind>.md` (`<kind>` in `diagrams`, `examples`, `reference`, `rollout`, `history`, `test-plan`) shall carry the three-line non-normative header, use permanent H2 IDs (`FIG-`, `EX-`, `REF-`, `TC-`) and omit a `## Sources` H2 so it inherits its parent RFC `## Sources` (`D8326-004`, `D8326-014`); if a supplement violates the header, ID or `## Sources` rule, then validation shall fail naming the file and line and direct correcting the supplement structure. [example] | v0.0 |
| REQ-TDD-004 | Every `REQ-<AREA>-<NNN>` row shall satisfy IEEE 29148 verifiability with one EARS obligation, an observable outcome, a proof tag (`[example]` or `[property]`, plus `[environment]` when the subject runs outside the test process) and an explicit failure action (`D40ff-008`, `REQ-PRC-015`); if a row lacks a verifiable outcome, proof tag or failure action, then `compliance-verifier` shall emit `fail` naming the ID and direct completing the row before acceptance. [example] | v0.0 |
| REQ-TDD-005 | Every `-test-plan.md` test case (`TC-<NNNN>-<NN>`) shall record ISO/IEC/IEEE 29119-3 verification fields: `TC ID`, `Requirement(s)`, `Area`, `Tier`, `Proof tag`, `Oracle type`, `Fixture / Input`, `Expected observation` and `Negative control`; if a case omits a required field, then pre-implementation test review shall reject the plan naming the `TC` ID and missing field and direct adding the missing field before implementation. [example] | v0.0 |
| REQ-TDD-006 | Every requirement defining an unwanted-behavior or failure clause shall pair with at least one concrete negative control in `-test-plan.md` stating the invalid, boundary, tampered or failure input and its expected diagnostic, exit status or recovery action (`D40ff-008`, `REQ-HRN-071`); if a failure clause lacks a paired negative control, then Stage 2 review shall fail naming the requirement ID and direct adding the negative control before implementation. [example] | v0.0 |

### Four-stage independent adversarial verification pipeline

| ID | Requirement (EARS) | Target |
| --- | --- | --- |
| REQ-TDD-007 | Every requirement-implementing change shall execute four sequential, independently staffed stages — Stage 1 spec review, Stage 2 pre-implementation test authoring and adversarial test review, Stage 3 isolated implementation and Stage 4 final independent code review and automated gates; if any stage is skipped or self-reviewed by its author, then PR preflight and review shall fail naming the omitted stage and direct running it independently before merge. [example] | v0.0 |
| REQ-TDD-008 | Before Stage 2 test authoring begins, independent `doc-reviewer` and `compliance-verifier` passes (Stage 1) shall verify the governing RFC and its `-test-plan.md` for EARS precision, proof-tag accuracy, `D40ff-008` failure actions and cross-RFC consistency; if Stage 1 emits `fail` or `needs-author`, then test authoring shall halt until every blocking finding is resolved and a fresh `pass` verdict is recorded. [example] | v0.0 |
| REQ-TDD-009 | In Stage 2, a test-author agent isolated from production implementation shall author failing tests named with `REQ-<AREA>-<NNN>` matching every proof tag and `-test-plan.md` case, confirm an assertion failure on the base code (`RED`) and commit them before any production edit (`REQ-BLD-043`, `RFC-0029 REQ-HOK-251`); if a committed test passes before implementation or fails only on syntax or import errors, then Stage 2 shall fail and direct repairing the test oracle to assert the unimplemented obligation. [example] | v0.0 |
| REQ-TDD-010 | Before Stage 3 implementation begins, an independent adversarial test reviewer distinct from both the test author and implementer shall audit `-test-plan.md` and the committed failing tests for weak assertions, stub-passable oracles, missing negative controls, production-helper coupling (`REQ-BLD-098`), stand-in subjects on `[environment]` rows (`REQ-HRN-070`) and missing validator rejection assertions (`REQ-HRN-071`); if any blocking defect is found, then implementation shall halt until the test author hardens the tests and obtains a passing Stage 2 verdict. [example] | v0.0 |
| REQ-TDD-011 | In Stage 3, an implementer agent given only the governing requirement IDs, Design prose and committed failing tests shall write minimal production code until the tests pass (`GREEN`) while leaving committed test assertions intact; if implementation modifies or weakens a committed test without an approved `Test changes` entry or triggers `pr/test-integrity` (`REQ-BLD-045` to `047`), then CI and Stage 4 review shall fail naming the altered test and direct restoring it or obtaining maintainer approval. [example] | v0.0 |
| REQ-TDD-012 | If an existing test contradicts its governing RFC requirement during Stage 2 or Stage 3, then the agent shall leave the test unmodified, report `BLOCKED: <test> contradicts <REQ id>` to its caller or PR description and pause implementation of the disputed clause until a maintainer rules whether the test or the RFC changes (`REQ-PRC-017`). [example] | v0.0 |
| REQ-TDD-013 | In Stage 4, after `npm run check` passes locally, an independent `code-reviewer` shall verify the change tests-first, classify each requirement subject (`default`, `recorded`, `stand-in`, `none`), audit validator rejections (`REQ-HRN-071`), apply `D2882-013` author-swap neutrality and confirm `red-first`, `pr/test-integrity`, `npm run trace -- --check` and `npm run features:check`; if any gate or requirement fails, then merge shall remain blocked until remediated and re-verified. [example] | v0.0 |
| REQ-TDD-014 | Stages 1 through 4 shall enforce author-reviewer separation (preferring distinct harnesses where available, `P12`, `D7141-016`) and shall admit `followed` verdicts solely for `Proposed` RFC requirements whose proof is assigned to a named sibling mission (`REQ-HRN-178`, `D2882-008`); if a reviewer counts `followed` as passing proof or omits the responsible sibling mission and gap, then `compliance-verifier` shall fail naming the requirement and direct correcting the verdict. [example] | v0.0 |

### Machine-checked bidirectional provenance

| ID | Requirement (EARS) | Target |
| --- | --- | --- |
| REQ-TDD-015 | `npm run trace` shall map every active `REQ-<AREA>-<NNN>` to every test file, line, test name, proof kind (`example`, `property`, `environment`) and `-test-plan.md` `TC-*` ID that verifies it; if an active requirement of an `Implemented` RFC or `passing` feature lacks a matching test, then `npm run trace -- --check` shall fail naming the requirement and directing the author to add the test or mark the feature `failing` (`REQ-BLD-041`). [example] | v0.1 |
| REQ-TDD-016 | Every requirement test shall declare machine-readable reverse provenance naming its target `REQ-*` IDs (leading in the test name per `REQ-BLD-137` and `200`), repository area, test tier (`unit`, `integration`, `conformance`, `e2e`, `corpus`) and oracle type (`assertion`, `property-generator`, `differential-python`, `recorded-scrubbed`, `native-env`); if a test cites an undefined or superseded `REQ-*` ID or omits required reverse-provenance fields, then `npm run trace -- --check` shall fail naming the file and line and direct repairing the metadata. [property] | v0.1 |
| REQ-TDD-017 | When invoked with `--json` (or regenerating `docs/engineering/traceability-index.json`), `npm run trace` shall emit deterministic UTF-8 JSON (`schemaVersion: 1`, byte-sorted keys and ID lists, LF, final newline, zero volatile timestamps or absolute paths) containing both forward (`requirements -> tests, tcIds, features`) and reverse (`tests -> requirements, area, tier, oracleType, proofKind`) graphs; if committed output drifts from regeneration, then `--check` shall fail without writing and direct regenerating and reviewing the diff. [property] | v0.1 |
| REQ-TDD-018 | `npm run trace -- --check` shall validate that every `TC-<NNNN>-<NN>` row in `docs/engineering/rfcs/*-test-plan.md` references only defined `REQ-*` IDs owned by its parent RFC and that every active `REQ-*` in an RFC with a `-test-plan.md` appears in at least one `TC-*` row; if an orphan `TC-*` or unmapped `REQ-*` is found, then the check shall fail naming the file, ID and required repair. [property] | v0.1 |
| REQ-TDD-019 | `npm run features:check` shall verify for every `passing` feature that all listed test files exist and pass, every active requirement has matching proof-kind tests (`REQ-BLD-138`, `139`, `201`), zero listed requirements are undefined or fully superseded (`REQ-GOV-012`) and every `dependsOn` feature is also `passing` (`REQ-BLD-203`); if any condition fails, then `features:check` shall exit non-zero naming the feature, requirement and repair action. [example] | v0.1 |
| REQ-TDD-020 | Every requirement test shall obtain expected values from the RFC specification, scrubbed real-tool fixtures (naming tool version and capture command, `P15`), test-constructed inputs or stdlib-only Python 3 differential oracles run with `-I` (`REQ-BLD-077`, `078`, `098`); if a test computes expected outputs by calling production helpers from the module under test, then Stage 2 and Stage 4 reviews shall reject it as `BLOCKING` naming the coupled helper and directing an independent oracle. [example] | v0.0 |
| REQ-TDD-021 | Stage 1 through Stage 4 agents shall retrieve RFC requirements and companion `-test-plan.md` pointers via lossless `npm run rfc` v2 (`--toc`, `--section`, `--req`, `--reqs --active`, `RFC-0036`, `D8326-005`) without exceeding `REQ-HRN-254` profile budgets (`D8326-003`); if an agent encounters truncated RFC text during test authoring or review, then it shall recover the full verbatim requirement via `npm run rfc -- --req <ID>` before acting (`P22`). [example] | v0.0 |
| REQ-TDD-022 | Every automated test suite shall run under `tools/repo-check/src/test-isolation.ts` (`REQ-BLD-210` to `213`), pass `check:leaks` (`REQ-BLD-214` to `218`), protect real Git state (`REQ-BLD-219`) and record OS-specific skips exclusively through the repository platform-skip helper (`REQ-BLD-080`); if a test leaks into a watched path or skips an OS informally, then `npm run check` shall fail naming the leaked path or unrecorded skip and direct isolating the test or using the helper. [example] [environment] | v0.0 |

### Seven-stage evidence separation and operational proof

| ID | Requirement (EARS) | Target |
| --- | --- | --- |
| REQ-TDD-023 | Repository tracking artifacts (`docs/features.json`, PR bodies, review verdicts and qualification logs) shall record seven evidence stages separately — specification, acceptance, implementation, test existence, successful execution by commit SHA, proof against the actual subject and operational verification (`D2882-019`, `REQ-GOV-010`); if a record claims proof from test existence or a stand-in run alone, then `compliance-verifier` shall fail naming the conflated stages and directing accurate status reporting. [example] | v0.0 |
| REQ-TDD-024 | When a change modifies hooks, harness wiring, CI workflows, scheduled jobs, external CLI parsers or packaged apps, the author shall run the actual subject in its target environment and record command, commit SHA, OS/arch, exit status and sanitized output under `## Environment evidence` in the PR body (`D65ce-038`, `REQ-DLV-081`); if an `[environment]` requirement is verified only through a stand-in, then Stage 2 and Stage 4 reviews shall fail as `BLOCKING` (`REQ-HRN-070`). [example] [environment] | v0.0 |
| REQ-TDD-025 | Stage 2 and Stage 4 reviewers shall apply all five evidence-challenge rules (`Df9cf-035`, `D2432-005`): verify the active route when two copies share a marker, credit skill-name printing as discovery only, flag truncation when acknowledgment counts exceed visible pages and score self-reports apart from receipt, log and schedule retest on late first-write area guidance, and audit child states when a parent halts mid-flight; if a review accepts unchallenged self-reports, then `compliance-verifier` shall reject the verdict and direct re-verification. [example] | v0.0 |
| REQ-TDD-026 | Every `[property]` test (`<ID> property: <invariant>`) shall accept a deterministic seed, print the failing seed on failure and run replayable generated inputs covering boundary, malformed and randomized cases (at least 100 iterations by default); if a property test omits replayable seed reporting or runs only fixed examples, then Stage 2 and Stage 4 reviews shall reject it naming the test and directing deterministic seeded generation. [property] | v0.1 |
| REQ-TDD-027 | Every committed fixture under `fixtures/synthetic/` shall be built by its deterministic generator with current `MANIFEST.json` SHA-256 entries and designated synthetic markers (`REQ-HRN-030`, `031`), confining real local transcripts to the opt-in `npm run test:corpus` tier (`P10`, `P11`, `P15`); if `npm run guard -- --staged` detects unmarked or real-corpus content, then commit shall fail naming the path and directing removal or regeneration. [example] | v0.0 |

### `test-first` hook integration (`RFC-0029` and `D8326-015`)

| ID | Requirement (EARS) | Target |
| --- | --- | --- |
| REQ-TDD-028 | The `test-first` hook ([RFC-0029](0029-hook-test-first.md) `REQ-HOK-250` to `261`) shall enforce Stage 2 to Stage 3 ordering locally across Claude Code, Cursor, Antigravity and Codex by denying unbacked writes to `(packages\|apps\|tools)/<workspace>/src/` in `enforce` mode (`D65ce-029`) when no matching workspace `REQ-*` test exists in branch commits, index or working tree, resolving mode from `git merge-base HEAD origin/main` (`REQ-HOK-252`); on denial, the diagnostic shall name the target path, `<workspace>/test/` and `.test-first-bypass` format. [example] [environment] | v0.1 |
| REQ-TDD-029 | When `test-first` verifies via canonical `git rev-parse --git-common-dir` (plus `dev`/`ino` equality) that a write targets a foreign repository, it shall emit one sanitized warning naming the foreign-repo skip while preserving `D65ce-071` (zero enforcement decision and zero writes to any foreign `.git` directory), keeping ambiguous repository identity (`#283`) and unknown tools (`#224`) distinct (`D8326-015`, resolving `RFI 2432-11`); if a foreign-repo write triggers enforcement or writes foreign `.git` state, then hook tests shall fail naming the defect and directing repair. [example] [environment] | v0.1 |
| REQ-TDD-030 | For every checked in-scope source write (including test-backed allows, `observe` allows, `bypass` allows, `unknown-tool` allows and `enforce` denials), `test-first` shall append one privacy-limited `REQ-HRN-064` JSONL line (`time`, `branch`, `path`, `tool`, `mode`, `decision`, `bypassReason`; zero raw input, emails or home paths) to `<worktree-git-dir>/viewsesh/test-first.jsonl`, preserving an already-reached `enforce` denial alongside a sanitized stderr diagnostic if log append fails (`D8326-015`, resolving `#375`, `REQ-HOK-257`, `259`); if PII leaks into the log or a log failure suppresses a denial, then property and unit tests shall fail naming the defect. [property] | v0.1 |
| REQ-TDD-031 | Every `.test-first-bypass` entry (`<path-glob> -- <reason>`) or `observe`-mode allow on a branch shall be printed by `npm run verify` and copied into the PR body `## Test changes` section (`REQ-HRN-063`, `065`, `REQ-HOK-256`, `257`); if a PR relies on a bypass omitted from `## Test changes`, then Stage 4 review shall fail naming the omitted bypass and direct updating the PR body before merge. [example] | v0.1 |

### Governance, failure taxonomy and rollout

| ID | Requirement (EARS) | Target |
| --- | --- | --- |
| REQ-TDD-032 | This RFC shall serve as the single architectural reference for viewsesh TDD and verification (`P17`), linking rather than duplicating [RFC-0000](0000-rfc-process.md), [RFC-0008](0008-repository-build-release.md), [RFC-0015](0015-agentic-development.md), [RFC-0016](0016-change-delivery-lifecycle.md), [RFC-0017](0017-harness-engineering.md), [RFC-0029](0029-hook-test-first.md) and [RFC-0036](0036-rfc-reader.md); if a sibling document duplicates normative TDD rules instead of linking this RFC, then `doc-reviewer` and `lint:dupes` shall flag the duplication and direct replacing it with a link. [example] | v0.0 |
| REQ-TDD-033 | Every verification CLI (`npm run check`, `npm run trace -- --check`, `npm run features:check`, `npm run verify`, `npm run pr:preflight`) shall exit `0` on pass, `1` on findings, `2` on usage error and `3` on internal or I/O error, printing offending file or ID, reason, owner and remediation action without leaving partial generated artifacts on disk (`D40ff-008`); if a command exits non-zero without an actionable diagnostic or mutates an artifact on failure, then its tests shall fail naming the defect. [example] | v0.1 |
| REQ-TDD-034 | Every pull request shall pass Linux CI (`pr.yml`: `red-first`, `test-integrity`, `doc-review`; `ci.yml`: `guard`, `test`, `workflow-lint`) and local verification (`npm run check` covering `lint:instructions`, `trace -- --check`, `agents:sync -- --check`, `features:check`, `test:unit`, plus `npm run lint:md`), while post-merge and nightly macOS and Windows runs (`platforms.yml`, `D7141-095`) shall open a tracked issue on failure; if a PR skips `red-first` without an approved `Test changes` rationale, then Stage 4 review shall fail naming the unbacked commit and direct restoring test-first ordering. [example] [environment] | v0.0 |
| REQ-TDD-035 | RFCs adopting `D8326-010` shall keep `## Summary` and `## Unresolved questions` concise and telegraphic so `docs/engineering/rfc-summary.md` stays within its 40 KB limit (`REQ-HRN-260`, `D8326-013`) and context profiles remain within `REQ-HRN-254` caps (`D8326-003`); if `npm run agents:sync -- --check` reports a cap breach, then the author shall tighten summary prose or move bulky tables to companion supplements before merge. [example] | v0.0 |
| REQ-TDD-036 | This RFC shall land as `Status: Proposed` (`D7141-071`, `REQ-GOV-001`) with `F-TDD-001` through `F-TDD-004` registered as `failing` in `docs/features.json`; after commander acceptance, `v0.0` process requirements bind immediately while `v0.1` tooling requirements track implementation and proof under dedicated GitHub issues. [example] | v0.0 |

## Design

### Architectural overview and WHAT-vs-HOW separation

viewsesh separates **specification (WHAT)** from **verification design
(HOW)** across two canonical document layers (`D8326-004`, `D8326-010`,
`D8326-014`). See
[FIG-0038-01](../docs/engineering/rfcs/0038-tdd-and-verification-diagrams.md#fig-0038-01)
for the end-to-end document and gate topology and
[REF-0038-01](../docs/engineering/rfcs/0038-tdd-and-verification-reference.md#ref-0038-01)
for the IEEE 29148 / ISO/IEC/IEEE 29119-3 clause crosswalk:

- **Normative RFC (`rfcs/<NNNN>-<slug>.md`):** Holds `## Summary`, `## Motivation`,
  `## Requirements` (`REQ-<AREA>-<NNN>` EARS rows, proof tags, failure actions),
  `## Design`, `## Alternatives`, `## Security and privacy`, a concise
  `## Test plan` pointer, `## Unresolved questions`, `## Supplements` and
  `## Sources`.
- **Verification catalog (`docs/engineering/rfcs/<NNNN>-<slug>-test-plan.md`):**
  Non-normative companion holding ISO/IEC/IEEE 29119-3 `TC-<NNNN>-<NN>` tables
  mapping each `REQ-*` to area, tier, proof tag, oracle type, fixture/input,
  expected observation and negative control. Zero `REQ-*` definition tables and
  zero `## Sources` H2 appear in supplements (`D8326-014`).

### Four-stage independent adversarial verification pipeline

Every requirement-implementing change runs four isolated stages (diagrammed in
[FIG-0038-02](../docs/engineering/rfcs/0038-tdd-and-verification-diagrams.md#fig-0038-02),
role matrix and Stage 2 attack checklist in
[REF-0038-02](../docs/engineering/rfcs/0038-tdd-and-verification-reference.md#ref-0038-02)):

1. **Stage 1 — Spec review:** Independent `doc-reviewer` and
   `compliance-verifier` validate the RFC and `-test-plan.md` before test work.
2. **Stage 2 — Pre-implementation test authoring and adversarial test review:**
   An isolated test author commits failing `REQ-*` tests (`RED`). Before any
   production code is written, an independent adversarial reviewer attacks
   `-test-plan.md` and the committed tests to eliminate tautologies,
   stub-passable assertions, missing negative controls, production-helper
   coupling (`REQ-BLD-098`), stand-in `[environment]` checks (`REQ-HRN-070`)
   and untested validator rejections (`REQ-HRN-071`). See
   [EX-0038-02](../docs/engineering/rfcs/0038-tdd-and-verification-examples.md#ex-0038-02)
   for a worked Stage 2 verdict block.
3. **Stage 3 — Isolated implementation:** A separate implementer receives only
   the requirement IDs, Design prose and committed failing tests, implementing
   minimal code to reach `GREEN` under `test-first` (`RFC-0029`) and
   `pr/test-integrity`. Any test contradicting its RFC triggers an immediate
   `BLOCKED:` hold (`REQ-PRC-017`).
4. **Stage 4 — Final independent review and automated gates:** Local
   `npm run check` and Linux CI (`red-first`, `pr/test-integrity`, `trace`,
   `features:check`, `agents:sync`, `lint:md`, `test:unit`) run alongside
   independent `code-reviewer` verification (`D2882-013` author-swap check,
   `Df9cf-035` evidence challenges, `REQ-HRN-178` `followed` rules).

### Machine-checked bidirectional provenance

Bidirectional provenance closes the gap between specification and executable
proof (graph diagram in
[FIG-0038-03](../docs/engineering/rfcs/0038-tdd-and-verification-diagrams.md#fig-0038-03),
worked JSON schema and test annotation examples in
[EX-0038-01](../docs/engineering/rfcs/0038-tdd-and-verification-examples.md#ex-0038-01)
and
[EX-0038-03](../docs/engineering/rfcs/0038-tdd-and-verification-examples.md#ex-0038-03)):

- **Forward (`REQ-* -> Tests`):** Existing `npm run trace` scans `rfcs/NNNN-*.md`
  and `test/it/describe` leading IDs (`REQ-BLD-037`–`042`, `137`, `200`). `v0.1`
  adds `-test-plan.md` `TC-*` cross-checking (`REQ-TDD-018`) and deterministic
  `--json` output (`REQ-TDD-017`).
- **Reverse (`Test -> [REQ-*, Area, Tier, Oracle]`):** Each requirement test
  declares its target IDs (leading in the test name) plus area, tier (`unit`,
  `integration`, `conformance`, `e2e`, `corpus`) and oracle type (`assertion`,
  `property-generator`, `differential-python`, `recorded-scrubbed`,
  `native-env`). `npm run trace -- --check` rejects undefined or superseded IDs
  and incomplete reverse metadata (`REQ-TDD-016`).
- **Feature proof gating:** `npm run features:check` binds `docs/features.json`
  `passing` status to live test execution, `[property]`/`[environment]` proof
  tags, active-ID validity (`REQ-GOV-012`) and `dependsOn` closure
  (`REQ-BLD-203`, `REQ-TDD-019`).
- **Lossless RFC retrieval:** Agents use `npm run rfc` v2 (`RFC-0036`,
  `M8326-011`) to load targeted `--req` and `--section` slices verbatim while
  staying inside `REQ-HRN-254` budgets (`REQ-TDD-021`).

### Seven-stage evidence separation and `test-first` alignment

Evidence separation (`D2882-019`) prevents conflating specification,
acceptance, implementation, test existence, revision-pinned execution, subject
proof and operational verification (diagrammed in
[FIG-0038-04](../docs/engineering/rfcs/0038-tdd-and-verification-diagrams.md#fig-0038-04)
and tabulated in
[REF-0038-03](../docs/engineering/rfcs/0038-tdd-and-verification-reference.md#ref-0038-03)).

`D8326-015` resolves the two open `RFC-0029` holds (`RFI 2432-11` / `#284`–`#285`
and `#375`): `test-first` emits one sanitized warning on verified foreign
repositories while keeping zero enforcement and zero foreign `.git` writes
(`REQ-TDD-029`), and appends one privacy-limited `REQ-HRN-064` line per checked
in-scope write while preserving already-reached `enforce` denials on log failure
(`REQ-TDD-030`).

### Failure actions and exit-code contract

Every verification CLI follows exit codes `0` (clean), `1` (findings), `2`
(usage error) and `3` (internal/I/O error) (`REQ-TDD-033`). Failure diagnostics
name file/line or ID, cause, responsible owner and exact remediation command
(`D40ff-008`), leaving prior committed artifacts intact on failure.

## Alternatives

- Keep verbose `## Test plan` tables inside `rfcs/NNNN-*.md`: rejected
  (`D8326-010`); consumes ~228 KB of `REQ-HRN-254` context budget and mixes
  normative WHAT with verification HOW.
- Run adversarial test review only at Stage 4 (post-implementation): rejected;
  detecting weak oracles after implementation causes full rework and invites
  implementation-biased tests.
- Rely on LLM-only prose checks for `Test <-> REQ` provenance instead of
  deterministic `npm run trace -- --json`: rejected (`P8`, `P12`); offline
  deterministic tooling catches drift and broken IDs on every commit.
- Embed full RFC or test-plan text in hook injections: rejected (`D8326-009`,
  `P23`); hooks emit concise pointers and counts only.
- Reject `RFC-0038` and fold its three net-new controls (`D1062-006`,
  `REF-0038-04`) vs. Do Nothing (leave `Proposed` `RFC-0038` duplicating 16+
  Accepted rules and conflicting with `RFC-0040` and 37 live `-test-plan.md`
  files) or pruning `RFC-0038` into a standalone 3-requirement RFC (violates
  `P17` single-source ownership and wastes `REQ-HRN-254` summary/profile
  headroom): adopted rejection plus 3-clause fold; concrete drawbacks: defers
  automated `REQ-TDD-018` forward `-test-plan.md` checks and `REQ-TDD-033`
  uniform CLI-exit spec, adding manual review steps; revisit if post-`#424`
  audits find repeated unmapped `-test-plan.md` rows or divergent verification
  rules warranting a dedicated RFC.

## Security and privacy

All test inputs, synthetic fixtures and transcript samples are treated as
hostile data (`P10`). Committed fixtures stay strictly synthetic with
`MANIFEST.json` SHA-256 verification (`REQ-TDD-027`); real transcripts stay
offline in the opt-in `test:corpus` tier (`P11`, `P15`). `test-first` logs and
compliance records omit raw payloads, emails and home paths (`REQ-TDD-030`).
Verification tools run offline with zero network calls (`P4`) and stripped
`GIT_*` variables under `test-isolation.ts` (`REQ-TDD-022`).

## Test plan

Verification cases (`TC-0038-01` to `TC-0038-18`) mapping `REQ-TDD-001` through
`REQ-TDD-036` to features `F-TDD-001` through `F-TDD-004`, test tiers, oracle
types, fixtures and negative controls live in
[0038-tdd-and-verification-test-plan.md](../docs/engineering/rfcs/0038-tdd-and-verification-test-plan.md)
(`D8326-010`).

## Unresolved questions

- **Stage 2 prompt:** Owner: Harness (`v0.1`). Create
  `agents/prompts/test-reviewer.md` vs. adding `--stage 2` to
  `agents/prompts/code-reviewer.md`? Suggested: dedicated `test-reviewer.md`
  with its own `VERDICT:` block so PR preflight can check Stage 2 separately.
- **Reverse provenance:** Owner: Trace (`v0.1`). Prefer structured comment
  pragma (`// @tdd area=... tier=... oracle=...`) vs. a typed wrapper around
  `node:test`? Suggested: structured comment pragma parsed by
  `tools/trace/src/trace.ts` for incremental adoption without wrapper coupling.

## Supplements

- [Diagrams](../docs/engineering/rfcs/0038-tdd-and-verification-diagrams.md)
  (`FIG-0038-01` to `FIG-0038-04`): WHAT/HOW topology, four-stage pipeline,
  bidirectional provenance graph and seven-stage evidence ladder.
- [Examples](../docs/engineering/rfcs/0038-tdd-and-verification-examples.md)
  (`EX-0038-01` to `EX-0038-03`): bidirectional `trace --json` payload, Stage 2
  adversarial verdict block and reverse-provenance test annotations.
- [Reference](../docs/engineering/rfcs/0038-tdd-and-verification-reference.md)
  (`REF-0038-01` to `REF-0038-04`): IEEE 29148 / ISO/IEC/IEEE 29119-3 crosswalk,
  Stage 2 attack checklist, seven-stage evidence separation matrix and 36-row
  `D1062-006` rejection disposition crosswalk.
- [Test plan](../docs/engineering/rfcs/0038-tdd-and-verification-test-plan.md)
  (`TC-0038-01` to `TC-0038-18`): full verification catalog for `REQ-TDD-001`
  to `036`.

## Sources

- S1: `rfcs/0000-rfc-process.md` and `rfcs/0008-repository-build-release.md` at
  `315e94bf`, RFC lifecycle, proof tags, traceability, test isolation and
  `features:check` contracts.
- S2: `rfcs/0015-agentic-development.md`, `rfcs/0016-change-delivery-lifecycle.md`
  and `rfcs/0029-hook-test-first.md` at `315e94bf`, review rules, `REQ-PRC-017`
  disputed-test hold and `test-first` hook specification.
- S3: `docs/decisions.md` (`D2882-019`, `D65ce-038`, `039`, `D8326-003` to `012`)
  and `docs/design-principles.md` (`P8`, `P12`, `P17`, `P22`) at `315e94bf`, plus
  session 8326 decisions `D8326-013` to `015`.
- S4: `tools/trace/src/trace.ts` and `tools/features/src/features-check.ts` at
  `315e94bf`, current traceability and proof-tag enforcement implementation.
- S5: `agents/prompts/code-reviewer.md`, `agents/prompts/compliance-verifier.md`,
  `agents/prompts/doc-reviewer.md`, `agents/skills/tdd/SKILL.md` and
  `agents/skills/verify/SKILL.md` at `315e94bf`, independent review and TDD
  workflow contracts.
- S6: [ISO/IEC/IEEE 29148:2018](https://standards.ieee.org/ieee/29148/6937/),
  *Systems and software engineering — Life cycle processes — Requirements
  engineering*, IEEE/ISO — not read directly (paywalled standard; cited for
  standard requirements-verifiability terminology only); archive: none
  (paywalled standard).
- S7: [ISO/IEC/IEEE 29119-3:2021](https://www.iso.org/standard/79429.html),
  *Software and systems engineering — Software testing — Part 3: Test
  documentation*, ISO/IEC/IEEE — not read directly (paywalled standard; cited
  for standard test-plan and test-case field terminology only); archive: none
  (paywalled standard).
- S8: `docs/decisions.md` v1.79 (`D1062-006`, superseding `D8326-012`) and
  `docs/engineering/rfcs/0038-tdd-and-verification-reference.md`
  (`REF-0038-04`, 36-row disposition crosswalk and residual risks, 2026-12-28).
