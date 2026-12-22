# RFC-0000: RFC-lite process

- Status: Accepted (2026-12-08, D7141-076)
- Created: 2026-12-08
- Authors: session commander 7141 (Claude Code) for the maintainer,
  mission 65ce-29-environment-proof-tag (v1.1), mission
  560b-3-specification-governance (v1.2), mission
  560b-4-engineering-delivery (v1.3), mission
  M8326-017-rfc0000-governance-and-rules (v1.4) and mission
  M8326-038-rfc-reviewer-cleanroom-design (v1.5)

Versions:

- v1.5 (2026-12-22, mission M8326-038-rfc-reviewer-cleanroom-design) adds
  mandatory, CI-checked multi-pass RFC design review (`REQ-GOV-021` to `024`,
  `D8326-016`): Gate 0 mechanical triage, five isolated viewpoint pass
  subagents (`PSA`, `RIT`, `TPF`, `OSL`, `QEA`) with explicit sequential
  fallback, anti-bikeshed taxonomy, convergence until zero open blockers and
  zero unaddressed feedback, and two-round deadlock escalation. Archives
  `v1.2` in `0000-rfc-process-history.md`.
- v1.4 (2026-12-22, mission M8326-017-rfc0000-governance-and-rules) codifies
  lean RFCs and companion supplements (`REQ-GOV-016` to `020`, `D8326-004`,
  `D8326-010`, `D8326-014`): latest-three inline `Versions:` with `-history.md`
  rollover, closed six-kind taxonomy under `docs/engineering/rfcs/`, permanent
  H2 IDs (`FIG-`, `EX-`, `REF-`, `TC-`), zero normative `REQ-*` tables
  (`REQ-RDR-013`) and `D40ff-008` failure actions. Preserves the two `2432`
  governance diagrams (`FIG-0000-01`, `FIG-0000-02`) and archives `v1.0` to
  `v1.1` in `0000-rfc-process-history.md`.
- v1.3 (2026-12-19, mission 560b-4-engineering-delivery) updates the
  RFC-0016 reference after acceptance (D0ea4-001).
- Older versions (v1.0 to v1.2): see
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
| REQ-GOV-004 | When amending a frozen requirement, the author shall follow the ID transition in [Amendments](#amendments), retaining an ID for the environment-only exception. [example] |
| REQ-GOV-005 | When a decision, requirement or principle is fully superseded, the author shall link every displaced clause to all its adopted successors and preserve the original text and provenance. [example] |
| REQ-GOV-006 | When a replacement is partial, the author shall identify each replaced clause and the active home and proof obligation of each surviving clause. [example] |
| REQ-GOV-007 | The author shall record both endpoints of every relationship in machine-readable form at their canonical sources, with stable identities, original dates, authorities, references and changed and retained scope. [example] |
| REQ-GOV-008 | When documenting a relationship, the owner shall trace the blast radius from each decision through the affected requirements and features to each artifact, preserving every route to a shared artifact. [example] |
| REQ-GOV-009 | The owner shall give every affected artifact an action, specific change, responsible owner, status, remaining work and evidence under [Impact](#impact). [example] |
| REQ-GOV-010 | The owner shall record specification, acceptance, implementation, test existence, successful execution by revision, proof and operational verification separately. [example] |
| REQ-GOV-011 | If a relationship or impact record violates [Validation](#validation), then the checker shall reject the input with the recovery report of REQ-GOV-015. [property] |
| REQ-GOV-012 | If a feature cites an undefined or fully superseded ID, or a binding obligation lacks a feature, then the checker shall fail with the affected IDs and direct the feature owner to restore the active mappings and rerun validation. [example] |
| REQ-GOV-013 | When given valid sources, the generator shall produce a deterministic bidirectional index under [Index](#index), retaining intermediate and split targets. [property] |
| REQ-GOV-014 | If the committed index is absent or differs from regeneration, then check mode shall fail without writing and direct the author to regenerate, review the diff and rerun check mode. [example] [environment] |
| REQ-GOV-015 | When rejecting input, the checker shall identify the offending records, source locations, reason, responsible owner, required repair or ruling and retest without publishing a partial index. [example] |
| REQ-GOV-016 | Each RFC header shall retain at most the latest three inline `Versions:` entries, moving older entries verbatim to `docs/engineering/rfcs/<NNNN>-<slug>-history.md` with one trailing canonical archive pointer bullet (`- Older versions (...):`, RFC-0036 REQ-RDR-012); if an RFC holds more than three inline version entries or omits a valid archive pointer after rollover, then review and validation shall fail naming the RFC and excess entries and direct the author to archive older entries to `-history.md`, restore the archive pointer and rerun review and validation (D8326-004, D40ff-008). [example] |
| REQ-GOV-017 | Each companion RFC supplement shall live at `docs/engineering/rfcs/<NNNN>-<slug>-<kind>.md` with `<kind>` in `diagrams`, `examples`, `reference`, `rollout`, `history` or `test-plan`, open with the three-line non-normative header (`# RFC-<NNNN> <Kind Title>: <Title>`, `- Supplement to:`, `- Normative status:`), omit any `## Sources` H2 heading (inheriting the owning RFC's `## Sources` per RFC-0021) and be listed under `## Supplements` in the owning RFC; if a supplement uses an unlisted kind, omits the header or `## Supplements` link, or adds a `## Sources` H2, then review and validation shall fail naming the file and defect and direct the author to correct the supplement layout and rerun review and validation before merge (D8326-004, D8326-010, D8326-014, D40ff-008). [example] |
| REQ-GOV-018 | Each addressable section in a non-history companion supplement shall carry a unique permanent H2 identifier prefixed `FIG-<NNNN>-<NN>` (`diagrams`), `EX-<NNNN>-<NN>` (`examples`), `REF-<NNNN>-<NN>` (`reference` or `rollout`) or `TC-<NNNN>-<NN>` (`test-plan`) that is cited from the owning RFC, while `-history.md` uses `## Versions`; if an H2 identifier collides, violates its prefix or `## Versions` heading rule, or is uncited or dangling from its owning RFC, then review and link checks shall fail naming the file and ID and direct the author to assign a unique permanent ID, fix every citation and rerun review and link checks (D8326-004, D8326-010, D8326-014, D40ff-008). [example] |
| REQ-GOV-019 | Companion supplements under `docs/engineering/rfcs/` shall remain strictly non-normative and contain zero normative `REQ-<AREA>-<NNN>` requirement tables or first-column `REQ-*` table rows outside fenced code blocks; if `npm run trace` or `npm run trace -- --check` detects a normative requirement table or first-column `REQ-*` row in a supplement (RFC-0036 REQ-RDR-013), then validation shall exit nonzero naming the file and line and direct the author to move the normative requirement into the owning RFC and rerun `npm run trace -- --check` (D8326-014, D40ff-008). [example] [environment] |
| REQ-GOV-020 | Every RFC requirement, check, threshold, budget or supplement validation rule defining a failure condition shall state or link the responsible owner, required repair or escalation action and retest (D40ff-008, REQ-PRC-015); if a governance or specification failure condition omits its action, owner or retest, then `compliance-verifier` shall emit `fail` naming the offending file, line and ID and direct the author to add the recovery contract and rerun `compliance-verifier` before acceptance or merge (D40ff-008). [example] |
| REQ-GOV-021 | Every non-bot pull request creating or amending a numbered RFC (`rfcs/NNNN-*.md`) shall undergo an independent, read-only `rfc-reviewer` review before merge (`D8326-016`, using the base commit's reviewer files when the PR also modifies them), recording a passing or mechanical-waiver verdict block under `## RFC review` (`RFC-0005` `REQ-HRN-180`); if the section or passing verdict is absent, then `npm run ci:doc-review` shall fail naming the RFC files and direct the PR author to run `agents/prompts/rfc-reviewer.md` independently, record the verdict under `## RFC review` and rerun `npm run ci:doc-review` before merge (`D40ff-008`). [example] |
| REQ-GOV-022 | For substantive numbered RFC changes, the `rfc-reviewer` orchestrator shall execute five isolated read-only viewpoint passes (`PSA`, `RIT`, `TPF`, `OSL`, `QEA`) via parallel subagent fan-out (falling back to explicit sequential isolated passes recorded as `EXECUTION: sequential-fallback (<reason>)` only where subagent nesting is unavailable) and consolidate findings with deduplication and anti-bikeshed filtering (`D8326-016`); if any pass is skipped on a substantive change without a Gate 0 structural fast-fail, then compliance review shall fail naming the omitted pass and direct the PR author to rerun all five `rfc-reviewer` passes, update `## RFC review` and rerun `compliance-verifier` and `npm run ci:doc-review` before merge (`D40ff-008`). [example] |
| REQ-GOV-023 | `rfc-reviewer` shall emit `VERDICT: pass` solely when `BLOCKING_OPEN: 0` and `FEEDBACK_UNADDRESSED: 0` hold against the updated RFC text (requiring explicit `addressed`, `declined` with rationale, or `deferred` with owner and target version per finding), and shall stop looping and emit `VERDICT: needs-author` with both positions and a suggested resolution in the report for the author or session commander to record in `## Unresolved questions` and escalate to the commander if the same `BLOCKING` dispute survives two consecutive revision rounds (for example Round 2 and Round 3) or review reaches 4 rounds total (`D8326-016`, `D7141-086`); if a PR records `VERDICT: pass` with non-zero open counts, then `npm run ci:doc-review` shall fail naming the counts and direct the PR author to resolve all open findings, rerun `rfc-reviewer` and rerun `npm run ci:doc-review` (`D40ff-008`). [example] |
| REQ-GOV-024 | Purely mechanical edits to a numbered RFC (typos, broken links, formatting or `Versions:` rollover to `-history.md` with zero requirement or design changes) may receive `VERDICT: waived` with `PASSES: mechanical-waiver (<reason>)`, `BLOCKING_OPEN: 0` and `FEEDBACK_UNADDRESSED: 0`; if a waiver omits a concrete reason or is applied to a substantive change, then `npm run ci:doc-review` or `compliance-verifier` shall fail naming the RFC and direct the PR author to run the full five-pass `rfc-reviewer` review, update `## RFC review` and rerun `npm run ci:doc-review` and `compliance-verifier` (`D8326-016`, `D40ff-008`). [example] |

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
Check stale links separately under REQ-GOV-012 and, in v0.1, feature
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
2. Map each ID to its tests and proof type. Run `npm run trace` and
   `npm run agents:sync`. Compare the [summary][summary] to the source.
   Fix missing fields or shorten the lead under
   [REQ-HRN-258 to 260](0005-agent-harness.md#rfc-summary) (`D8326-013`,
   S6) and recheck. Use the [reader](0036-rfc-reader.md) with `--full` for
   full reads.
3. Follow the [PR process][pr] (D7141-016), apply the `rfc` label
   (Df9cf-002) and obtain
   [independent reviews](0015-agentic-development.md#review-matrix-and-compliance-verification),
   including mandatory CI-checked `rfc-reviewer` review (`D8326-016`, S8,
   `REQ-GOV-021` to `024`, `REQ-PRC-133`) looping until `BLOCKING_OPEN: 0` and
   `FEEDBACK_UNADDRESSED: 0`. If the same `BLOCKING` dispute survives two
   consecutive revision rounds or review reaches 4 rounds total, stop looping
   via `VERDICT: needs-author` so the author or session commander records
   both positions and a suggested resolution in `## Unresolved questions` for a
   commander ruling (`D7141-086`, `REQ-GOV-023`). Check fixes separately.
4. Record acceptance under [Lifecycle](#lifecycle). Verify each
   prerequisite before changing links or claiming delivery (Df9cf-046).

## Design

### Amendments

Interpret approvals with their proposals, reservations and corrections.
Agreement includes subordinate recommendations within scope. Questions
and restatements leave precedence unchanged. Separate session orders,
review-after rulings, policy and authority to act (D2432-001,
D2432-002, Df9cf-037).

Freeze IDs at acceptance (D7141-041). Use fresh IDs for new or changed
obligations. Prefix the prior requirement cell with `Superseded by` and
every direct successor ID. Preserve the text. Carry each surviving
clause into an active row before retiring a split ID. Keep unaffected
rows. Adding only `[environment]` retains the ID. List each such retag
in the version entry (D65ce-064).

A Proposed successor leaves the active row intact. For an overriding
decision pending amendment, record the overlap, survivors and RFC owner.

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
| [Source selectors][endpoints] | Resolve `ID` to file, member, revision, adoption date, authority and public evidence. Read `Date`, `By` and `Source` from the named decision rows per clause, subject to sourced corrections. |
| [Replacement records][edges] | Each `R` ID joins `From` to each `To`. Use `Effect`, both scopes, authority exceptions, decision IDs and proof status. Retain distinct clauses between the same endpoints. |
| [Actions][actions] | Each `A` ID joins the relationships and requirements to their features and one artifact action. Reverse lookup by path and member returns every matching action. |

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
(D2882-020, Df9cf-046, Df9cf-050, Df9cf-061).

### Evidence model

For each replacement and each stage in REQ-GOV-010, cite the evidence
and revision or record the gap. Track evaluations separately from test
runs and operational checks. Credit only what each result establishes
(D2882-019, Df9cf-061).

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
`REQ-GOV-016`, `RFC-0036` `REQ-RDR-012`).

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
retest (`REQ-GOV-020`, `D40ff-008`). Note: [RFC-0036](0036-rfc-reader.md)
currently matches `FIG-`, `EX-`, `REF-` and `TP-` in `npm run rfc`; `TC-` is
the canonical `test-plan` prefix (`RFC-0038`) tracked for reader alignment.

## Alternatives

- Inferring acceptance from merge would change the status of proposals
  still awaiting a ruling.
- Keeping only the final target would lose intermediate obligations and
  branches that split or converge.

## Security and privacy

Treat all source text as data. Resolve repository paths and selectors
offline. Keep private locators and transcript content out of records,
reports and public evidence. Report a rejected record by ID and field.

## Test plan

Use F-GOV-001 for #357. Exercise the authoring decisions with named
examples and review cases, the graph with unit and property tests and
check mode through the actual CLI. Existing trace and feature checks
cover the narrower [RFC-0008 contract][scripts].

| Requirements | Cases and expected observations |
| --- | --- |
| REQ-GOV-001 to 003 | Review merged RFC-0017 and 0023 without an acceptance record. Both stay Proposed. Compare an authorized acceptance, a later restatement and a disputed same-day change. Only the first advances status. Hold the disputed clause for a ruling. |
| REQ-GOV-004 | Compare a changed Accepted clause, an unaffected neighbor and an environment-only retag. Require fresh IDs and a marker only for the first, and a version entry naming the retag. |
| REQ-GOV-005 to 007 | Test all three source types with full and partial replacements. Follow REQ-BLD-065 to 117, 118, 124 and 125 and REQ-BLD-096 to 120, 121 and 127. Df9cf-049 replaces D65ce-078's prerelease rationale while retaining #167's history. Later repetition cannot revive it. |
| REQ-GOV-008 to 010 | From two decisions reach a shared file through different features. Trace back to both. Create a test, amend a specification and conditionally delete an obsolete binding. Keep planned deletion and executed proof distinct. |
| REQ-GOV-011 and 012 | Generate valid graphs, then remove an endpoint, surviving clause, action or owner, create a cycle or conflict, or drop a split branch. Reject each mutation with recovery instructions. Reject a feature still citing REQ-HRN-282 after REQ-HRN-080 replaced it. |
| REQ-GOV-013 to 015 | Generate chains, splits and convergence in shuffled order and compare both directions with an independent oracle. Run the CLI on valid, missing, stale and inaccessible output. Check bytes, exits, diagnostics and preservation of prior output. |
| REQ-GOV-016 to 020 | Verify latest-3 inline `Versions:` with `-history.md` rollover (`RFC-0036` `REQ-RDR-012`), closed 6-kind supplements with 3-line headers, `## Supplements`, permanent H2 IDs (`FIG-`, `EX-`, `REF-`, `TC-`) and zero `## Sources` H2; reject excess inline versions, missing archive pointers, unlisted kinds, missing headers, `## Sources` H2 and colliding, misprefixed or dangling H2 IDs. Run `npm run trace -- --check` with a planted `REQ-*` table in a supplement (`REQ-RDR-013`) and verify rejection naming file, line and recovery action. Verify `compliance-verifier` rejects bare failure conditions lacking action, owner or retest (`D40ff-008`). |
| REQ-GOV-021 to 024 | Verify `npm run ci:doc-review` and `npm run pr:preflight` require `## RFC review` with `VERDICT: pass` (`BLOCKING_OPEN: 0`, `FEEDBACK_UNADDRESSED: 0`, `PASSES: 5/5`) or verified `VERDICT: waived` (`mechanical-waiver (<reason>)`) on non-bot PRs modifying `rfcs/NNNN-*.md`; verify missing sections, non-zero counts, omitted passes or unreasoned waivers fail with owner, action and retest, and verify two-round deadlock or 4-round escalation emits `VERDICT: needs-author` without editing repository files (`D8326-016`, `D40ff-008`). |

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
[endpoints]: ../docs/engineering/357-endpoints.csv
[edges]: ../docs/engineering/357-replacements.csv
[actions]: ../docs/engineering/357-artifacts.csv
[maps]: ../docs/engineering/357-baseline.md#how-to-trace-a-clause
[plan]: ../docs/plans/357-rfc-consolidation.md#phase-7-coverage-proposal-for-v01
[fig1]: ../docs/engineering/rfcs/0000-rfc-process-diagrams.md#fig-0000-01
[fig2]: ../docs/engineering/rfcs/0000-rfc-process-diagrams.md#fig-0000-02

## Supplements

- [0000-rfc-process-diagrams.md](../docs/engineering/rfcs/0000-rfc-process-diagrams.md):
  decision propagation tree (`FIG-0000-01`) and supersession lifecycle flow
  (`FIG-0000-02`).
- [0000-rfc-process-history.md](../docs/engineering/rfcs/0000-rfc-process-history.md):
  archived version history (`v1.0` to `v1.2`).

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
- S8: `docs/research/8326-38-rfc-reviewer-cleanroom.md` (`D8326-016`,
  clean-room multi-pass RFC reviewer design and failure-mode analysis).
