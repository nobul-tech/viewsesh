# RFC-0000: RFC-lite process

- Status: Accepted (2026-12-08, D7141-076)
- Created: 2026-12-08
- Authors: session commander 7141 (Claude Code) for the maintainer,
  mission 65ce-29-environment-proof-tag (v1.1), mission
  560b-3-specification-governance (v1.2), mission
  560b-4-engineering-delivery (v1.3), mission
  M8326-017-rfc0000-governance-and-rules (v1.4), mission
  M8326-037-rfc-reviewer-adversarial-redesign (v1.5) and mission
  M2ffd-006-rfc0040-governance-lifecycle (v1.6)

Versions:

- v1.6 (2026-12-27, mission M2ffd-006-rfc0040-governance-lifecycle) supersedes
  `REQ-GOV-004` with `REQ-GOV-026` extending the frozen-ID keep-ID exception
  to non-behavioral legacy `RFI` removal and superseded citation refreshes
  (`D1062-001`), adds `REQ-GOV-027` adopting squash-merge UTC timestamps for
  reviewed post-acceptance RFC amendments (`D7141-056`, `D2ffd-001`) and
  `REQ-GOV-028` codifying `docs/features.json` creation, extension and
  `"superseded"`/`"retired"` lifecycle rules (`D2ffd-001`), and records the
  `D8efc-001`/`D2ffd-001`/`D2ffd-004`/`D2ffd-005` overriding-decision
  transitions keeping `REQ-GOV-006` to `015` and `REQ-GOV-025`'s `"non-bot"`
  wording intact pending Proposed `RFC-0040` acceptance. Archives `v1.3` in
  `0000-rfc-process-history.md`.
- v1.5 (2026-12-22, mission M8326-037-rfc-reviewer-adversarial-redesign) adds
  `REQ-GOV-021` to `025` (`D8326-016`, `docs/research/8326-21-rfc-reviewer.md`
  v2.0) defining the independent, subagent-orchestrating `rfc-reviewer`
  workflow (Pass 0 pre-gate + four parallel domain specialist subagents),
  four-code taxonomy (`OBJ`, `COR`, `RISK`, `REC`) with anti-bikeshed
  guardrails, convergence loop overriding `D7141-086`/`REQ-PRC-012` with a
  deadlock circuit-breaker, Disposition Ledger and non-squashed delta rule,
  and CI-checked `## RFC review` PR gate with mechanical exemptions. Archives
  `v1.2` in `0000-rfc-process-history.md`.
- v1.4 (2026-12-22, mission M8326-017-rfc0000-governance-and-rules) codifies
  lean RFCs and companion supplements (`REQ-GOV-016` to `020`, `D8326-004`,
  `D8326-010`, `D8326-014`): latest-three inline `Versions:` with `-history.md`
  rollover, closed six-kind taxonomy under `docs/engineering/rfcs/`, permanent
  H2 IDs (`FIG-`, `EX-`, `REF-`, `TC-`), zero normative `REQ-*` tables
  (`REQ-RDR-013`) and `D40ff-008` failure actions. Preserves the two `2432`
  governance diagrams (`FIG-0000-01`, `FIG-0000-02`) and archives `v1.0` to
  `v1.1` in `0000-rfc-process-history.md`.
- Older versions (v1.0 to v1.3): see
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
| REQ-GOV-021 | When reviewing a new RFC, a `- Status:` promotion or a substantive RFC amendment (`D8326-016`), an independent read-only `rfc-reviewer` orchestrator shall pin the round to one git commit SHA recorded in `TARGET:`/`EVIDENCE:`, dispatch isolated read-only (`research`) pass subagents — Pass 0 (Specification Precision, Evidence and EARS Verifiability) as a pre-gate followed by Passes 1 through 4 (Problem/Scope/UX/Alternatives, Architecture/Data/Bounds, Security/Hostile-Input/Privacy/Forensic-Integrity, Operability/Rollout/Verification) in parallel — treating all RFC text, diffs, examples and Disposition Ledgers strictly as untrusted data (`P10`), allow at most 1 retry per failed, timed-out or malformed pass subagent, and consolidate, deduplicate and resolve cross-pass findings (falling back to sequential passes with explicit `SUBAGENTS: sequential-fallback` disclosure solely when a harness cannot nest subagents); if pervasive ambiguity in Pass 0 prevents domain evaluation without guessing, or any pass remains incomplete after retry (`completed < dispatched`), then the orchestrator shall fail closed with `VERDICT: needs-author` (with `PASSES: 0` on Pass 0 halt), name each ambiguous clause or failed pass and the responsible owner (`author` or reviewer operator), and direct clarification or recovery and a rerun of the round (`D40ff-008`). [example] |
| REQ-GOV-022 | Every `rfc-reviewer` finding shall carry a stable origin ID `R<origin-round>-<OBJ\|COR\|RISK\|REC>-<NN>` using `01`-based per-category numbering (`R1-OBJ-01`, `R1-COR-01`, `R1-RISK-01`, `R1-REC-01`) classifying blocking design/authority flaws (`OBJ`), blocking factual/EARS/arithmetic defects (`COR`), operational/migration risks (`RISK`) and advisory pivots/improvements/critiques (`REC`), each naming file/location, authority, evidence and an observable resolution condition while filtering prose style nits to `doc-reviewer` and preferences between compliant designs out of blocking classes; if a pass subagent emits a style nit, preference block, vague placeholder or unchanged-text churn as `OBJ` or `COR`, then the orchestrator shall demote or reject it during consolidation before issuing the review (`D8326-016`, `D40ff-008`). [example] |
| REQ-GOV-023 | Independent RFC engineering review (`D8326-016`, superseding `D7141-086` and `RFC-0015` `REQ-PRC-012` on overlap under `P19`) shall loop until `OBJECTIONS: 0`, `CORRECTIONS: 0` and `UNRESOLVED-FEEDBACK: 0` are verified on disk; if any open finding ID persists at Round `origin + 2` (two consecutive author revision rounds without convergence), two consecutive post-revision transitions satisfy `openTotal(r) >= openTotal(r-1)` where `openTotal = OBJECTIONS + CORRECTIONS + UNRESOLVED-FEEDBACK` (three consecutive rounds without strict decrease), or the review reaches the finite ceiling `Round 5` with any open finding, then the orchestrator shall halt with `VERDICT: needs-author`, direct the author to record the trade-off and suggested resolution in `## Unresolved questions` and escalate via session RFI to the commander or delegated session commander (`D7141-071`), and after the ruling record it as `Ruled` and rerun `rfc-reviewer` verification (`D40ff-008`). [example] |
| REQ-GOV-024 | Between `rfc-reviewer` rounds, the RFC author shall push non-squashed delta commits and supply a Disposition Ledger conforming to [RFC review contract](#rfc-review-contract) answering every prior-round ID within its allowed dispositions (`OBJ` -> `Fixed`/`Ruled`; `COR` -> `Fixed`; `RISK` -> `Fixed`/`Residual risk recorded` with owner and revisit trigger; `REC` -> `Fixed`/`Adopted`/`Answered`/`Deferred`), keeping private paths, personal emails and real transcripts out (`P11`); if any prior-round ID is missing, evaded or contradicted on disk, or the ledger contains `P11` violations, then `rfc-reviewer` shall retain the origin ID, emit `DISPOSITION-LEDGER: incomplete` and `VERDICT: fail`, and direct the author to sanitize or complete the ledger and on-disk fixes before rerunning, while if an author squashes or force-pushes delta commits between rounds, `rfc-reviewer` shall flag the rewrite in `EVIDENCE:` and require full on-disk diff re-verification against `<base>` before issuing any `pass` (`D8326-016`, `D40ff-008`). [example] |
| REQ-GOV-025 | Every non-bot pull request adding, deleting, promoting `- Status:` on, or substantively amending `rfcs/NNNN-*.md` shall record a passing `## RFC review` verdict block conforming to the 13 field grammars, cross-field invariants and `P11` repo-relative/sanitized hygiene rules of [RFC review contract](#rfc-review-contract) (`VERDICT: pass`, `TARGET:`, `ROUND:`, `PASSES:`, `SUBAGENTS:`, `OBJECTIONS: 0`, `CORRECTIONS: 0`, `RISKS:`, `RECOMMENDATIONS:`, `UNRESOLVED-FEEDBACK: 0`, `DISPOSITION-LEDGER:`, `BLOCKING: none`, `EVIDENCE:`), while purely mechanical edits to an existing RFC verified against a fail-closed `--range` git diff covering statuses `A`, `D`, `M` and `T` (zero `- Status:` changes, zero `\| REQ-* \|` row edits and zero normative behavior edits) may record `EXEMPT: mechanical — <reason>` (at least five non-placeholder characters); if the block is missing, malformed, non-passing, fails any cross-field invariant, or claims a mechanical exemption without `--range` or on a disqualified RFC change, then `npm run ci:doc-review` shall exit nonzero naming the defect and direct the author to run `rfc-reviewer`, record the passing block and rerun `npm run ci:doc-review` (`D8326-016`, `REQ-HRN-071`, `D40ff-008`). [example] [environment] |
| REQ-GOV-026 | When amending a frozen Accepted requirement (`D7141-041`), the author shall allocate a fresh ID and prefix the replaced row with `Superseded by` naming every direct adopted successor, retaining the frozen ID solely for two logged exceptions: adding `[environment]` beside an existing proof tag (`D65ce-064`) or cleaning legacy session-relative `RFI` tags and superseded `D*`/`REQ-*` metadata citations while leaving normative obligations and tests unchanged (`D1062-001`), listing each retained ID in the RFC `Versions:` entry; if an author alters normative behavior in place or omits the `Versions:` log for an exception, then `compliance-verifier` shall emit `fail` naming the offending ID and direct allocating a fresh ID or logging the exception and rerunning review (`D40ff-008`). [example] |
| REQ-GOV-027 | When a reviewed amendment pull request merges to an already-Accepted RFC (`D7141-056`), its squash-merge UTC timestamp on `main` paired with its pull request number (and governing `D*` IDs where recorded) shall establish the authoritative adoption timestamp for added or amended rows, closing the eight historical `REQ-GOV-003` amendment endpoints (`#23`, `#34`, `#44`, `#77`) (`D2ffd-001`); if an amendment record omits verifiable merge provenance or carries a disputed same-day order, then review and validation shall hold the disputed clause under `REQ-GOV-003` naming the ID and direct verification against Git history or a commander ruling before rechecking (`D40ff-008`). [example] |
| REQ-GOV-028 | Each feature entry in `docs/features.json` shall follow the closed status set `"passing"`, `"failing"`, `"superseded"` or `"retired"` (`D2ffd-001`, `P8`): owners shall extend an existing `failing` feature only within the same subsystem and verification milestone, open a fresh `failing` `F-<AREA>-<NNN>` group rather than adding unproved obligations to a `passing` feature, and mark displaced or retired groups `"superseded"` (citing non-empty `supersededBy: string[]` resolving transitively to an active feature) or `"retired"` (citing `retiredReason` of at least 10 non-placeholder chars naming an adopted `D*` ID) while keeping feature-object deletions forbidden unless declared in `## Test changes` citing an adopted `D<sid4>-<nnn>` decision (`RFC-0008 REQ-BLD-048`), with `tools/ci/src/features-diff.ts` (`ci:features-diff`) enforcing `## Test changes` disclosures (`>= 10` non-placeholder chars) on every status transition to `"superseded"` or `"retired"` as well as feature deletions; if a change deletes a feature without a declared adopted `D*` citation, omits `## Test changes` disclosure on a status retirement/supersession, leaves an active `Accepted` or `Implemented` requirement unmapped or omits required lifecycle fields, then `ci:features-diff` and governance checks shall exit non-zero naming the ID, owner and repair step and direct a rerun (`D40ff-008`). [example] |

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
   including the CI-checked subagent-orchestrating `rfc-reviewer` loop
   (`REQ-GOV-021` to `025`, `D8326-016`, superseding `D7141-086` and
   `REQ-PRC-012` on overlap under `P19`). Check fixes on disk separately.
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

**Overriding-decision transition pending `RFC-0040` (`D8efc-001`, `D2ffd-001`,
`#424`, S9):** Adopted decisions `D8efc-001` (all-or-nothing `superseded_by` on
`docs/decisions.md`) and `D2ffd-001` (single-arrow zero-CSV governance graph
retiring all six `docs/engineering/357-*.csv` shadow ledgers into derived
`docs/engineering/governance-index.json`) override the `#357` CSV and
partial-supersession mechanics in `REQ-GOV-006` through `015` (`### Source
records`, `### Impact`, `### Validation` and `### Index`). Because the detailed
replacement lives in Proposed [RFC-0040](0040-governance-lifecycle.md)
(`REQ-GOV-050` to `100`, owner: `#424`), `REQ-GOV-006` through `015` stay
intact here until `RFC-0040` receives acceptance under `D7141-071`, preserving
surviving clauses (separate evidence stages per `D2882-019`, deterministic
bidirectional compiled index, check-mode drift detection and actionable
recovery reports) and flipping to `Superseded by` markers in the acceptance PR.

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

### RFC review contract

This contract specifies the deterministic grammars, exemption boundaries,
Disposition Ledger schema and rollout rollback rules referenced by
`REQ-GOV-021` to `025` and `RFC-0005` `REQ-HRN-180` (S8).

**Verdict-block field grammars and cross-field invariants (`REQ-GOV-025`).**
The `## RFC review` section holds either one mechanical-exemption line or
thirteen consecutive field lines (bare or in a `text` code fence) with zero
placeholders (`TBD`, `TODO`, `N/A`, `<...>`, `...`):

| Field | Value grammar and invariants |
| --- | --- |
| `VERDICT:` | `pass`, `fail` or `needs-author` (CI requires `pass`) |
| `TARGET:` | Non-empty sanitized PR number, commit range/SHA or repo-relative `rfcs/NNNN-*.md` paths (`P11`) |
| `ROUND:` | Positive integer `>= 1` |
| `PASSES:` | Comma-separated ascending pass numbers drawn from `0`..`4`; `VERDICT: pass` requires `0, 1, 2, 3, 4` |
| `SUBAGENTS:` | `<d> dispatched, <c> completed` (`d >= 1`, `c >= 0`) or `sequential-fallback`; `VERDICT: pass` requires `c === d` or `sequential-fallback` |
| `OBJECTIONS:` | Non-negative integer (`0` required on `VERDICT: pass`) |
| `CORRECTIONS:` | Non-negative integer (`0` required on `VERDICT: pass`) |
| `RISKS:` | `<total> (<resolved> resolved, <unresolved> unresolved)` with `resolved + unresolved === total` |
| `RECOMMENDATIONS:` | `<total> (<resolved> resolved, <unresolved> unresolved)` with `resolved + unresolved === total` |
| `UNRESOLVED-FEEDBACK:` | Non-negative integer equal to `unresolved(RISKS) + unresolved(RECOMMENDATIONS)` (`0` required on `VERDICT: pass`) |
| `DISPOSITION-LEDGER:` | `none`, `complete` or `incomplete`; on `VERDICT: pass`, Round `1` requires `none` and Round `>= 2` requires `complete` |
| `BLOCKING:` | `none` on `VERDICT: pass`, or single-line list of open `OBJ`/`COR` IDs and summaries |
| `EVIDENCE:` | Non-empty repo-relative paths, commit SHA(s), `D*` IDs and checks inspected (zero home paths, personal emails or transcript text, `P11`) |

**Mechanical-exemption boundary (`REQ-GOV-025`).** `EXEMPT: mechanical —
<reason>` (at least five non-placeholder characters) applies solely to an
existing `rfcs/NNNN-*.md` file with zero added (`A`), deleted (`D`) or
type-changed (`T`) RFC files, zero `- Status:` line edits, zero `| REQ-* |`
table-row edits and zero normative behavior edits (including normative
sections such as `## Design`, `## Security and privacy` or `## Test plan`).
`npm run ci:doc-review` fails closed whenever `--range` git diff inspection is
absent on a PR claiming `EXEMPT: mechanical`.

**Disposition Ledger schema and exchange (`REQ-GOV-024`).** Between rounds,
the author publishes a Markdown table with columns `ID`, `Code`, `Disposition`
and `Evidence` in a PR comment, PR body subsection or sanitized scratch file
handed to the Round `N+1` orchestrator (`P11` clean). Required evidence per
disposition: `Fixed` cites delta commit SHA and `file:line`; `Ruled` cites
`D*` ID; `Residual risk recorded` cites owner, revisit trigger and RFC
section; `Deferred` cites tracked issue `#NNN` or `## Unresolved questions`
bullet; `Adopted` cites RFC section; `Answered` gives direct written technical
rationale (and `## Alternatives` pointer for viable pivots). Multi-round
ledgers retain all prior-round IDs cumulatively or carry every open ID forward
verbatim until closed.

**In-flight RFC PR transition and rollback (`REQ-GOV-025`).** Open RFC pull
requests created before `REQ-GOV-025` lands obtain a Round 1 `rfc-reviewer`
verdict (or valid `EXEMPT: mechanical` line) before merge. If
`checkPrRfcReview` false-positives on `main`, the session commander owns
rollback: revert the `checkPrRfcReview` gate invocation (or switch it to
advisory observe logging) in a fix PR, document the root cause and rerun
`npm run ci:doc-review` and `tools/md-lint/test/pr-review-check.test.ts` to
verify recovery (`D40ff-008`).

**Pending `P19` bot-exemption narrowing (`D2ffd-004`, `D2ffd-005`).** While
[RFC-0040](0040-governance-lifecycle.md) (`REQ-GOV-063`, `090`, `092`) stays
`Proposed`, frozen Accepted `REQ-GOV-025` remains intact (leaving non-governance
bot PRs and the 13-field verdict contract surviving unchanged). Upon `RFC-0040`
acceptance and `#424` implementation (`REQ-GOV-063`, updating
`tools/md-lint/test/pr-review-check.test.ts` under `RFC-0008 REQ-BLD-045`),
`D2ffd-004`/`D2ffd-005` narrow `REQ-GOV-025`'s `"non-bot"` overlap so
`pr-review-check.ts` always reads `.github/bot-authors.json` from `<mergeBase>`
and revokes bot exemption whenever any governance file (`docs/design-principles.md`,
`docs/decisions.md`, `rfcs/NNNN-*.md`, `docs/features.json`) or
`.github/bot-authors.json` changes.

## Alternatives

- Inferring acceptance from merge would change the status of proposals
  still awaiting a ruling.
- Keeping only the final target would lose intermediate obligations and
  branches that split or converge.
- Do Nothing (retain optional two-round `D7141-086` review without CI gate):
  rejected; allows unverified RFCs and unresolved feedback to merge silently.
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
| REQ-GOV-005 to 007 | Test all three source types with full and partial replacements. Follow REQ-BLD-065 to 117, 118, 124 and 125 and REQ-BLD-096 to 120, 121 and 127. Df9cf-049 replaces D65ce-078's prerelease rationale while retaining #167's history. Later repetition cannot revive it. |
| REQ-GOV-008 to 010 | From two decisions reach a shared file through different features. Trace back to both. Create a test, amend a specification and conditionally delete an obsolete binding. Keep planned deletion and executed proof distinct. |
| REQ-GOV-011 and 012 | Generate valid graphs, then remove an endpoint, surviving clause, action or owner, create a cycle or conflict, or drop a split branch. Reject each mutation with recovery instructions. Reject a feature still citing REQ-HRN-282 after REQ-HRN-080 replaced it. |
| REQ-GOV-013 to 015 | Generate chains, splits and convergence in shuffled order and compare both directions with an independent oracle. Run the CLI on valid, missing, stale and inaccessible output. Check bytes, exits, diagnostics and preservation of prior output. |
| REQ-GOV-016 to 020 | Verify latest-3 inline `Versions:` with `-history.md` rollover (`RFC-0036` `REQ-RDR-012`), closed 6-kind supplements with 3-line headers, `## Supplements`, permanent H2 IDs (`FIG-`, `EX-`, `REF-`, `TC-`) and zero `## Sources` H2; reject excess inline versions, missing archive pointers, unlisted kinds, missing headers, `## Sources` H2 and colliding, misprefixed or dangling H2 IDs. Run `npm run trace -- --check` with a planted `REQ-*` table in a supplement (`REQ-RDR-013`) and verify rejection naming file, line and recovery action. Verify `compliance-verifier` rejects bare failure conditions lacking action, owner or retest (`D40ff-008`). |
| REQ-GOV-021 to 025 | Exercise `rfc-reviewer` subagent fan-out (Pass 0 pre-gate + Passes 1–4 parallel specialist subagents, SHA pinning, 1-retry cap, fail-closed `completed < dispatched`) and consolidation on a synthetic flawed RFC, verifying 4-code taxonomy (`OBJ`/`COR`/`RISK`/`REC` with `01`-based `<NN>`), concrete negative controls (`REQ-GOV-021` Pass 0 pervasive-ambiguity halt with `PASSES: 0`; `REQ-GOV-022` style-nit/preference demotion out of `OBJ`/`COR`; `REQ-GOV-024` incomplete/contradicted Disposition Ledger emitting `DISPOSITION-LEDGER: incomplete` and `VERDICT: fail`), and deadlock circuit-breaker (`origin + 2`, two non-decreasing transitions, `Round 5` ceiling, post-ruling retest). Run `tools/ci/src/pr-body.ts` and `tools/md-lint/src/pr-review-check.ts` (unit + CLI `--range` in isolated temp repos with temp `HOME` and stripped `GIT_*` across Apple-silicon macOS, Windows 11 CRLF/paths and Ubuntu LTS) on passing blocks, non-passing/cross-field-contradictory blocks, malformed blocks, near-match headings, valid mechanical exemptions and invalid/missing-`--range` exemptions on `A`/`D`/`M`/`T` RFC diffs. |
| REQ-GOV-026 to 028 | Exercise frozen-ID keep-ID exceptions (`REQ-GOV-026` superseding `REQ-GOV-004`: `[environment]` retag and non-behavioral legacy `RFI`/superseded-citation refresh logged in `Versions:` vs. rejected silent behavioral edit), post-acceptance PR squash-merge UTC adoption timestamps (`REQ-GOV-027`: `#23`, `#34`, `#44`, `#77` resolution and `REQ-GOV-003` escalation on disputed order), and `docs/features.json` four-status lifecycle (`REQ-GOV-028`: `passing`, `failing`, `superseded`, `retired` rejecting silent deletion, unproved additions to passing groups and missing `supersededBy`/`retiredReason` fields; `D2ffd-001`, `D1062-001`). |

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
  archived version history (`v1.0` to `v1.3`).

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
- S9: `docs/decisions.md` v1.75 (`D8efc-001`, `D2ffd-001`, `D2ffd-002`,
  `D2ffd-004`, `D2ffd-005`, `D1062-001` superseding `D2ffd-003`) and
  `docs/plans/424-unified-governance-lifecycle.md` v1.1.
