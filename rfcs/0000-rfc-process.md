# RFC-0000: RFC-lite process

- Status: Accepted (2026-12-08, D7141-076)
- Created: 2026-12-08
- Authors: session commander 7141 (Claude Code) for the maintainer,
  mission 65ce-29-environment-proof-tag (v1.1) and mission
  560b-3-specification-governance (v1.2)

Versions:

- v1.4 (2026-12-22, mission M8326-021-rfc-reviewer-skill-and-agent) codifies
  commander ruling `D8326-016` and [research 8326-21][res21]: adds
  `REQ-GOV-016` through `020` for the multi-pass `rfc-reviewer` architecture
  (Pass 0 Ambiguity and EARS Verifiability plus Passes 1 to 5 across Users,
  Developers and AI Agents), five-category structured comment taxonomy,
  zero-blocker convergence loop with deadlock circuit-breaker (superseding the
  overlap with `D7141-086` and `RFC-0015 REQ-PRC-012` under `P19`), mandatory
  author Disposition Ledger and CI-checked `## RFC review` pull-request gate.
  Earlier Accepted rows `REQ-GOV-001` to `015` stay unchanged (`D7141-041`).
- v1.3 (2026-12-19, mission 560b-4-engineering-delivery) updates the
  RFC-0016 reference after acceptance (D0ea4-001).
- v1.2 (2026-12-19, mission 560b-3-specification-governance) incorporates
  the amendments from RFC-0008, 0013 and 0015 (#195). Adds the v0.0
  replacement, impact and verification contract (#357), REQ-GOV-001 to 015.
- v1.1 (2026-12-14, mission 65ce-29-environment-proof-tag; by pull
  request, D7141-056): D65ce-039 (the commander, RFI 65ce-19: "19) yes as
  suggested, decision"; recorded by mission 65ce-28) and
  [note 65ce-16](../docs/research/65ce-16-shipped-broken-harness.md), E2.
  Adds "Proof tags": the `[example]` and `[property]` tags the template
  already named and `[environment]` beside them for a requirement whose
  subject runs outside the test process, each with the test that proves
  it and that test's name (RFC-0008 REQ-BLD-137 to 139, 200 to 202). A
  retag keeps the requirement's ID ("Requirements", "Proof tags";
  D65ce-064, recorded by mission 65ce-28). Earlier changes to this RFC are
  RFC-0008's "Amendments to RFC-0000". Doc review 65ce-29-A-docrev:
  wording only.
- v1.0 (2026-12-08): first version, accepted by the session commander
  (D7141-076).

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

Choose each `REQ-<AREA>-<NNN>` within the RFC’s [reserved ranges][ranges].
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
| REQ-GOV-016 | Independent `rfc-reviewer` reviews of viewsesh RFCs shall execute Pass 0 (Ambiguity, Measurement Boundaries and EARS Verifiability across every requirement row) followed by Passes 1 through 5 across User, Developer and AI Agent viewpoints adapted to `P1`–`P24` (Pass 1 Intent, Utility and Boundaries; Pass 2 Interfaces, Architecture and Interaction Models; Pass 3 Safety, Reliability and Execution Risk; Pass 4 Compliance, Privacy and AI Governance; Pass 5 Rollout, Versioning and Operability), leaving Markdown prose/link fixes to `doc-reviewer`, mechanical governance checks to `compliance-verifier` and diff proof to `code-reviewer` (`D8326-016`, S6); if pervasive ambiguity in Pass 0 prevents non-speculative evaluation of Passes 1 through 5, then `rfc-reviewer` shall halt with `VERDICT: needs-author` naming the ambiguous clauses and directing clarification before full review resumes (`D40ff-008`). [example] |
| REQ-GOV-017 | Every `rfc-reviewer` finding shall carry a stable `R<round>-<OBJ\|COR\|CON\|RED\|SUG\|CRT>-<NN>` ID, pass and viewpoint label, exact file/line or section locator, authority reference, evidence and observable resolution condition across five categories — blocking `Objection` and `Correction`, risk `Concern` (requiring mitigation or recorded residual risk), pivot `Redirection` (requiring adoption or documented rejection) and non-blocking `Suggestion` and `Critique` — while prohibiting blocking filings for style nits, compliant-design preferences, vague IOU objections, unverified claims or unchanged-text re-review churn (`D8326-016`, S6); if a reviewer emits an uncategorized finding or a style-only blocker, then review audit shall reject the finding and direct reclassifying or routing prose nits to `doc-reviewer` (`D40ff-008`). [example] |
| REQ-GOV-018 | Independent `rfc-reviewer` passes shall loop on every new RFC, `Status:` promotion and substantive RFC amendment until zero `Objections`, zero `Corrections` and zero `Unresolved-Feedback` items remain (superseding the overlap with `D7141-086` and `RFC-0015 REQ-PRC-012` under `P19`, `D8326-016`); if the same blocking finding ID persists across two consecutive author revision rounds without convergence, or three rounds pass without strictly reducing open blockers, then `rfc-reviewer` shall halt spinning with `VERDICT: needs-author` and direct recording the trade-off in `## Unresolved questions` with a concrete suggested resolution and raising a session RFI for a commander or delegated session-commander ruling (`D7141-071`, `D40ff-008`). [example] |
| REQ-GOV-019 | On every revision round responding to `rfc-reviewer`, the RFC author shall record a Disposition Ledger answering every `Objection`, `Correction`, `Concern`, `Redirection`, `Suggestion` and `Critique` ID as `Fixed`, `Ruled`, `Residual risk recorded`, `Adopted`, `Answered` (with written technical rationale) or `Deferred` (linked to `## Unresolved questions` or a GitHub issue) and push incremental review commits without squashing mid-review so `rfc-reviewer` verifies actual on-disk fixes before clearing blockers (`D8326-016`, S6); if any feedback ID lacks an explicit disposition or an on-disk fix disagrees with the ledger, then `rfc-reviewer` shall retain `VERDICT: fail` naming each unresolved ID and directing completion before re-review (`D40ff-008`). [example] |
| REQ-GOV-020 | When a non-bot pull request adds a new `rfcs/NNNN-*.md` file, changes its `- Status:` line or substantively amends it, the pull-request review check (`tools/md-lint/src/pr-review-check.ts` importing `tools/ci/src/pr-body.ts`) shall fail unless the pull request body contains a valid `## RFC review` verdict block recording `VERDICT: pass`, `OBJECTIONS: 0`, `CORRECTIONS: 0` and `UNRESOLVED-FEEDBACK: 0` with zero non-passing blocks, admitting an explicit `EXEMPT: mechanical — <reason>` waiver (five or more non-placeholder characters) solely for edits to an existing RFC with zero `- Status:` changes and zero `\| REQ-* \|` requirement table changes (`D8326-016`, `REQ-HRN-071`); if the section is absent, malformed, non-passing or claims mechanical exemption on a new RFC, status promotion or requirement edit, then CI shall exit non-zero naming the triggering RFC paths, any near-match heading and exact remediation without quoting raw PR text (`D40ff-008`). [example] |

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
   Keep the [template](TEMPLATE.md) order, newest version first,
   preserving earlier versions and the Summary lead. Apply the
   [source rules](0021-developer-experience-and-releases.md#sources-standard)
   of RFC-0021 (S5).
2. Map each ID to its tests and proof type. Run `npm run trace` and
   `npm run agents:sync`. Compare the [summary][summary] to the source.
   Fix missing fields or shorten the lead under
   [REQ-HRN-258 to 260](0005-agent-harness.md#rfc-summary) and recheck.
   Use the [reader](0036-rfc-reader.md) with `--full` for full reads.
3. Follow the [PR process][pr] (D7141-016), apply the `rfc` label
   (Df9cf-002) and obtain
   [independent reviews](0015-agentic-development.md#review-matrix-and-compliance-verification),
   including an independent `rfc-reviewer` loop (`REQ-GOV-016` to `020`,
   `D8326-016`) on new RFCs, `Status:` promotions and substantive amendments
   until zero `Objections`, zero `Corrections` and zero unresolved feedback
   remain (escalating persistent deadlocks via `## Unresolved questions` and a
   session RFI per `REQ-GOV-018` and `D7141-071`). Check fixes on disk
   separately before clearing blockers.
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
| REQ-GOV-005 to 007 | Test all three source types with full and partial replacements. Follow REQ-BLD-065 to 117, 118, 124 and 125 and REQ-BLD-096 to 120, 121 and 127. Df9cf-049 replaces D65ce-078’s prerelease rationale while retaining #167’s history. Later repetition cannot revive it. |
| REQ-GOV-008 to 010 | From two decisions reach a shared file through different features. Trace back to both. Create a test, amend a specification and conditionally delete an obsolete binding. Keep planned deletion and executed proof distinct. |
| REQ-GOV-011 and 012 | Generate valid graphs, then remove an endpoint, surviving clause, action or owner, create a cycle or conflict, or drop a split branch. Reject each mutation with recovery instructions. Reject a feature still citing REQ-HRN-282 after REQ-HRN-080 replaced it. |
| REQ-GOV-013 to 015 | Generate chains, splits and convergence in shuffled order and compare both directions with an independent oracle. Run the CLI on valid, missing, stale and inaccessible output. Check bytes, exits, diagnostics and preservation of prior output. |
| REQ-GOV-016 to 020 | Track under F-GOV-002 (`REQ-GOV-016` to `019`) and F-HRN-179 (`REQ-GOV-020`). Run `tools/ci/test/rfc-review-body.test.ts`, `tools/md-lint/test/rfc-review-check.test.ts` and `tools/agent-sync/test/rfc-reviewer-sync.test.ts`, plus behavioral `rfc-reviewer` pressure trials over a flawed synthetic RFC confirming Pass 0 + Passes 1–5 coverage, taxonomy precision, Disposition Ledger audit and CI rejection of missing, malformed, non-passing or improperly exempted `## RFC review` blocks. |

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
[res21]: ../docs/research/8326-21-rfc-reviewer.md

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
- S6: `docs/research/8326-21-rfc-reviewer.md` at `fc164cd8` (v1.0, 2026-12-22,
  added in this PR), synthesizing twenty real-browser RFC/ADR/IETF/AWS sources
  and `D8326-016`.
