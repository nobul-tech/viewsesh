# Which viewsesh obligations still apply?

This review covers the whole repository at [21dbd5fc][base] on
19 December 2026. It reconciles the [decision log](../decisions.md),
[principles](../design-principles.md), [RFC index](../../rfcs/README.md),
[features](../features.json) and [test associations](../traceability.md).
Use the [plan](../plans/357-rfc-consolidation.md) for ownership and handoff.
The sources retain their authority. [#357][357] remains open for missing
evidence, a checked index and independent verification.

v1.1 (2026-12-19, mission 560b-3-specification-governance) adds a
[guide to the extended maps](#reading-the-extended-maps). From
[How to trace a clause](#how-to-trace-a-clause) onward, the text preserves
the review in [#384](https://github.com/nobul-tech/viewsesh/pull/384)
(`b3f705b9`), including RFC-0008’s amendments and the hook allocations
that were unregistered then.

v1.0 (2026-12-19, mission 560b-1-phase-one-baseline) covers the 21 RFCs
through [#360][360] and the feature corrections in this change.

## Reading the extended maps

[RFC-0000](../../rfcs/0000-rfc-process.md#source-records) defines the
contract. The [register](../../rfcs/README.md#requirement-id-ranges)
holds the current reservations. The four maps retain the original cells
from #384. Use the added rows and columns to trace changes in
either direction.

1. Read `Relationship IDs` in the [decision map](357-decisions.csv).
   The list covers the group. Match the individual decision against
   `Decision IDs` in [replacement records](357-replacements.csv).
   A decision can govern a change without being either endpoint.
   Check `Effect`, both scope fields and `Authority exceptions`
   alongside the earlier classification. Resolve `From` and each `To` in the
   [source selectors](357-endpoints.csv). Selectors may reference
   historical revisions or unmerged proposals. Only adopted changes
   can displace the prior meaning.
2. Find the relationship ID in the
   [artifact actions](357-artifacts.csv). Read the requirement and
   feature IDs for that action with its exact path and member. Check
   actual membership in [features](../features.json). The
   [area map](357-impact.csv) and [requirement map](357-requirements.csv)
   list related `Action IDs`. For a shared path, check every matching
   action and follow each relationship back to its sources.
3. Read the action status at `c53166dc` unless the record dates that
   status separately. In `Evidence`, resolve each file path and line
   number at `c53166dc` unless the citation explicitly ties that path to
   another revision. A historical PR in the same field leaves this
   default unchanged. For example, A1055 cites #109 and A1072 cites #140,
   but both give line numbers at `c53166dc`.
4. Check later [delivery evidence](../plans/357-rfc-consolidation.md#changes-after-the-baseline)
   before acting. If the requirement map’s `Action IDs` cell is blank,
   check `No action reason`. For any missing link, name the owner, issue
   and repair. Keep the gap open until the owner verifies the repair.

For example, R107 connects D65ce-078 to Df9cf-049. A1831 plans a successor
to RFC-0003’s REQ-ING-021 in F-ING-001. A1836 calls for a conformance test
that reopens the library to compare stored records. A1851 tracks the
proposed update to [#252][252] on library handling and corrective versions.
R214 and R215 have four and three direct signing successors respectively.
R200 and R201 trace REQ-BLD-087 through REQ-BLD-130 to REQ-BLD-194.

The [requirement map](357-requirements.csv) counts IDs with named tests
using the tests at `c53166dc` and the corrected Phase 2 feature lists.
[RFC-0000 v1.2](../../rfcs/0000-rfc-process.md#governance-for-v00) added
REQ-GOV-001 to 015 after `c53166dc`, so its two earlier counts are blank.
F-GOV-001 remains failing. The `Untested active Accepted IDs` column and
the [trace report](../traceability.md#untested-accepted-rfc-requirements)
list the same 601 IDs. Of 937 active IDs with named tests, 936 have a
test in a file their feature lists. REQ-PRV-017 still needs a test that
compares each adapter’s field catalog with the research catalog.

Of 421 relationship records, 42 mark superseded RFC rows, with 47
direct links. The [42 recovered proposals](201-recovery.csv) remain
separate. Dates of adoption remain unknown for REQ-BLD-117,
REQ-HRN-054, 055, 056, 254, 256 and 257, and REQ-SEC-316. Their selectors
identify the public evidence, RFC owner and repair under #357. Hold
precedence claims that depend on those dates.

## How to trace a clause

1. Start with a decision in [the decision map](357-decisions.csv).
   Read the original row for author, date and source. Decisions in a group
   share a destination. Check which requirements each decision governs.
2. Follow either end of a [relationship](357-replacements.csv).
   Check the changed and retained clauses. Distinguish additions,
   refinements and proposals from adopted replacements. Follow chains to
   the last applicable target, including all branches of a split.
3. Start in the other direction with a requirement in
   [the requirement map](357-requirements.csv). Its RFC owns the text.
   Look up the ID in the feature ledger and traceability table. A feature
   marked failing can include tested clauses. A named test can miss the
   clause its name cites.
4. Follow [affected files and work](357-impact.csv) by area. Verify the
   requirement, feature and file before applying an action. A retirement
   requires proof of equivalent behavior and migrated consumers. A blank
   link confers no evidence. Bring unresolved scope to the owner.

For example, D65ce-078 explains why #167 kept the original versions.
Df9cf-049 displaces only the prerelease exemption. Follow REQ-ING-021 to
F-ING-001, then REQ-STO-028 and REQ-PRV-063 to F-PRV-041. Align the adapter
and storage specifications, preserve the earlier parse and verify the
stored result in an independently reopened library. [#252][252] still
owns the treatment of older libraries and the corrective versions.

## Authority and evidence

The 324 rows at the checkpoint remain intact. The 62 additions record
earlier approvals and delegated rulings as well as decisions in this
session. All 386 decisions have a citation in P1 to P24. Dates on the new
rows are original UTC dates. Check the proposal and reply together,
including subordinate recommendations and later corrections. The date
of a restatement, recording or merge leaves the original adoption intact.

The 2882 and 2432 handoffs supplied the original comparisons, discovery
results and replay. The private review followed all 77 discussion entries
and 12 later candidates through the deciding exchanges. These were lookup
entries, including repetitions and withdrawals. The log groups surviving
clauses under the recording session. Keep private evidence local.

- The session 7141 answer to RFI 127 was given on 9 December at 23:48 UTC.
  D7141-151 and D7141-152 record 10 December. Keep both historical rows.
  D7141-157 and D2432-003 govern subsequent reading.
- D65ce-074 was held for RFC-0016 acceptance. A reserved number conveys
  no acceptance. D65ce-063 records a conditional ruling, satisfied by
  [#332](https://github.com/nobul-tech/viewsesh/pull/332) for RFC-0021.
- [RFC-0008’s amendments][amendments] govern the older statements in
  [RFC-0000][process]. Acceptance requires a recorded ruling. A changed
  Accepted obligation takes a fresh ID. Adding only `[environment]`
  preserves its ID and gets a [version entry][tags].
  [#195][195] tracks incorporating those amendments.
- Prior launch orders, the assignment of personal brief authorship in
  session 2432 and its instruction to apply an external turn checklist
  governed those sessions. Approval of a handoff, a follow-up question
  or a scoped trial did not adopt a schema or authorize new deployment.
  The temporary scanner exceptions in D2882-035 and D2882-040 expired.
- Df9cf-050 requires the full impact chain for every confirmed change.
  Record adoption, previous obligations, supersession, specification,
  implementation, tests, evaluations and operational verification
  separately. An implementation gap leaves the adopted decision in force.

## Hook allocations

Df9cf-040 approves these names and ranges for specification. They are
absent from the index at the base revision. Preserve `REQ-HEN` for common
requirements. Use `NNNN-hook-<name>.md` for each contract. Recheck live
reservations, branches and PRs before allocating. Stop the conflicting
allocation and ask the owner to resolve any collision.

| Planned RFC | Hook | REQ-HOK range | Retained scope and evidence owner |
| --- | --- | --- | --- |
| 0024 | required-context | 001–049 | Retrieve and restore the full selection for the actual receiver (#334, #342). |
| 0025 | area-context | 050–099 | Prove operation matching, first-write delivery and lifetime by assignment (#354). |
| 0026 | dependency-check | 100–149 | Keep independent bootstrap checks and verify installed pins and optional packages (#191, #354). |
| 0027 | credential-guard | 150–199 | Preserve existing protections and verify each replacement on the target surface (#216, #308). |
| 0028 | corpus-guard | 200–249 | Keep synthetic restrictions and Git and CI enforcement. Resolve external scope separately (#355). |
| 0029 | test-first | 250–299 | Retain mode, workspace, bypass and log obligations. Resolve foreign-repository diagnostics (#284, #285) separately from logging allowed writes (#375). |
| 0030 | format-on-edit | 300–349 | Check eligible successful edits and unchanged neighbors (#355). |
| 0031 | lint-on-edit | 350–399 | Check the intended file revision and preserve native results (#355). |
| 0032 | decision-consistency | 400–449 | Verify both reminder directions independently of formatting and lint (#354, #355). |
| 0033 | session-attestation | 450–499 | Check parent and child identity, write-free probes, UUIDs and failed writes (#177). Keep commit handling in #161. |
| 0034 | engineering-status | 500–549 | Read the offline issue snapshot from #202. Preserve evaluation status separately. |
| 0035 | pr-preflight | 550–599 | Check creation, unchanged and changed titles, defaults, failure handling and native reach (#309, #310, #314). |

The deferred post-delivery validator has no allocated number or range.
The earlier candidate number now belongs to the [RFC reader][reader].
The reader’s five requirements have named tests and F-RDR-001. Its
status remains Proposed. Use `--full` when history is required.

## Hook transitions

Apply D2432-003 through D2432-010 with Df9cf-032 through Df9cf-048 and
Df9cf-052 through Df9cf-062. The existing rows in RFC-0005 remain in
the source pending formal amendment. These are the eight explicit changes
in intent identified in session 2432.

| REQ-HRN | Change | Retain and verify |
| --- | --- | --- |
| 026, 287 | Replace the universal input shape with each hook’s native contract. | Check missing and malformed fields, alias conflicts, duplicate suppression (025), original results, native exits and exit-zero denials (274). |
| 056 | Permit short instructions directing fresh retrieval. | Keep plain positive wording, actual source authority and recovery access. |
| 255, 279 | Remove arbitrary child message caps and facts-only output. | Route to the actual child. Preserve profile and path information, including native limits on agent-type discovery. |
| 290, 291 | Replace the capped combined report with explicit retrieval instructions. | Retain failing features, full latest progress and profile IDs, paths and totals. Verify missing middle and end independently. |
| 292 | Move readiness out of the startup summary. | Preserve installed metadata comparison, platform exceptions, actionable repair and the independent missing-Node diagnostic. |

In a local check with `{}` as input, [session-context][startup] printed
all seven profile summaries and all 113 failing feature IDs for
`--via claude`, `--via cursor` and `--via agy`. The IDs matched the ledger.
Delivery was incomplete. Each output ended during Done, before Next and
Blocked, with the `...(truncated)` marker required by REQ-HRN-290.

Report the cut and read the newest entry in [docs/progress.md](../progress.md)
directly, from its `##` heading up to the next `##` heading or end of file.
Restore every required selection from its source before resuming affected
work. [#354][migration] covers the `required-context` replacement. Verify
receipt on each surface under [#334][recovery].

Shared capabilities remain in RFC-0005. Keep RFC-0017’s filename and
expand its proposal to cover both lifecycles and templates, registration,
classification, installation, activation, monitoring, qualification,
migration, rollback and retirement. Each harness RFC owns native mechanics.
RFC-0014 owns evaluation, RFC-0015 conduct and RFC-0016 general delivery.
Give the hook writer an explicit exception to the reviewer-only design.
Its procedure, profile, prompt and generated native role need separate
launch evidence. Activation timing remains open.

The planned matrix summarizes ten categories. Use `instructions`, `principles`,
`hooks`, `subagents`, `skills`, `saved-prompts`, `context-profiles`,
`permissions`, `data` and `tools`. Classify consumed directory and native
guides as instructions, shims as hooks, lists, messages and schemas as
data, and reusable utilities as tools. Retire the area-rules category
after migrating consumers. The seven provisional states are `pending`,
`implemented`, `verified`, `operational`, `limited`, `failed` and `retired`.
The qualification schema, logging fields, retention and audit-record location
remain open. The earlier 23-stage checklist is a test design.

- Share compatible code. Keep native registration and the common
  command distinct. Use one generated shim per hook and harness, with
  `-cc`, `-ag`, `-cu` and `-cd`. The older Cursor suffix and a mandatory
  adapter file per harness were displaced. Test concurrent effects and
  conflicting decisions. The relative-order requirement was withdrawn.
- Use location, selection, authority, provenance and treatment for files,
  queries, PRs and session records. Restore even unchanged content.
  Common instructions govern freshness, activation and failure handling.
  Keep per-item cache, persistence and failure switches out. Distinguish
  an empty session addition list from a missing required source.
- Session start, post-compaction and actual child start or independently
  verified equivalents trigger required reading. Preserve outstanding
  selections on resume. Parent delegation, pre-compaction, ordinary calls
  and revision changes alone are outside that trigger set. A revision
  change can invalidate a selection. Recover active areas on compaction.
- For #354 and #355, replace the older trigger and ordering descriptions.
  REQ-PRC-103’s milestone line now belongs to 0034. If #202’s local
  snapshot is absent, unreadable or older than a day, report age or
  absence and the refresh command, then continue startup. Read required
  documents fresh. The status cache supplies only status.
- Keep native payloads and actual receipt distinct. Test exact limits,
  overflow, partial JSON, Unicode boundaries and valid exits hiding loss.
  Match observable answers and actions to known, withheld and corrected
  material. Acknowledging 93 pages with three displayed fails delivery
  even when the recipient reports the gap accurately.

## Coverage at the review point

| Record | Before | Reconciled |
| --- | ---: | ---: |
| Decision rows | 324 | 386 |
| Principles | 24 | 24 |
| Feature records | 145 | 147 |
| Passing features | 56 | 34 |
| Failing features | 89 | 113 |
| Active Accepted requirements with a feature | 1,470 / 1,475 | 1,475 / 1,475 |
| Active Proposed requirements with a feature | 53 / 92 | 53 / 92 |
| Obsolete feature references | 6 | 0 |
| References to absent test files | 98 | 0 |
| Active requirements with a named test | 926 | 926 |

All 1,609 requirement rows remain in place. The 42 superseded rows have
47 direct links. REQ-BLD-065 has four successors and REQ-BLD-096 has
three. Follow REQ-BLD-087 via 130 to 194 and REQ-SEC-151 via 166 to 199.
The 1,567 active rows include 597 Accepted and 44 Proposed rows without
a named test. [Traceability](../traceability.md) lists untested Accepted
rows separately. The reader in #360 added five Proposed rows after #358.

### Reproduce the comparison

Use a clean checkout of the review revision and compare with the base
above. Run `npm run agents:sync -- --check`, `npm run trace -- --check`
and `npm run features:check`. For the cross-check, use the following
joins. The CSV files record this review only. Multiple IDs within a
cell are separated by spaces.

- Compare the first-column decision IDs in the log with the IDs in
  each principle body, omitting the version notice. Compare each
  principle’s citations before and after. Preserve all 343 existing
  principle-to-decision pairs. The decision map gives every decision one
  primary group. Scoped entries retain a qualification or exception.
- Read the numbered RFCs’ requirement tables, skipping fenced examples.
  Separate rows starting with `Superseded by`. Resolve each named target,
  expanding abbreviated numbers within its area. Count distinct pairs,
  including intermediate targets. In the relationship file, only rows
  labeled `RFC replacement` count toward those 47 links. The other rows
  explain decision scope, historical directions or pending changes.
- Join active IDs to `features[].requirements` in both directions. Each
  ID occurs at most once in the reconciled ledger. The requirement map
  groups by RFC and feature, so a feature spanning RFCs has several rows.
  The first count covers IDs with a named test in traceability. The second
  counts those with a test in a file the feature lists. Read the related
  decision groups and check the proof against each RFC’s test plan.
- Compare listed paths to tracked files. At the base, 66 failing groups
  named 89 distinct absent paths. The revised lists identify existing
  checks, with outstanding work in the notes and linked issues. Of 926
  active IDs found in test names, 925 have an association in a listed
  file. REQ-PRV-017’s [fixture-generator test][catalog] covers keys, leaving
  the adapter catalog check outstanding in F-STO-010.
- The impact file connects shared areas to requirements, features,
  existing paths and work to create, change or retire. Review every
  specific action against current sources before editing. A destination
  may already implement part of a change. A retired proposal is not an
  instruction to delete a current protection.

### Evidence and exceptions

The [Linux jobs][linux] and [platform jobs][platform] at the base had a
passing test title for each of the 926 linked IDs. Identical titles can
occur in separate files. The independent comparison found 164 of those
IDs still lacking a required proof kind. The title comparison establishes
neither runtime qualification nor that an assertion proves the intended
rule. The [rule map](rule-checks.md) calls 67 entries passing based on
trace associations. At the base, 51 of them cited IDs absent from passing
features. These measures answer different questions.

Two new failing groups cover environment retags and dependency checks
(F-BLD-202 and F-BLD-203, #178 and #179). F-PRC-018 drops REQ-PRC-021,
022 and 027. Their replacements 098, 100 and 101 already belong to
F-PRC-095. The following 22 groups return to failing. The feature notes
preserve partial credit and identify the missing evidence.

Count each status change once by primary reason. Eight reflect observed
discrepancies, two replace obsolete links, eight lack specified proof and
four await resolution of competing readings. The disputed cases concern
REQ-HRN-050, REQ-HRN-064, REQ-SEC-199 and REQ-BLD-194. Their status
withholds credit pending proof. It leaves the disputed wording open.

| Features | Reason to withhold passing status | Evidence or resolution |
| --- | --- | --- |
| F-HRN-014, F-HRN-262 | The old tests cite 282, 262 and 264. The current permission and date obligations have no named test. Counting under 263 survives. | REQ-HRN-080 to 082, #309, #254 |
| F-HRN-003, F-HRN-061 | Internal error reporting and the definition of a checked write remain incomplete or disputed. | REQ-HRN-012 and 064, #177, #375 |
| F-HRN-010, F-BLD-056, F-BLD-073, F-SEC-154 | Synthetic and historical successes leave recorded default-client, independent control and cross-harness evidence incomplete. | RFC-0007 and RFC-0008 test plans, #376 |
| F-HRN-058 | Tests check generation and skill presence. The `tdd` procedure still needs [RFC-0014’s trials](../../rfcs/0014-harness-evaluation.md#model-judged-requirements) for when to apply it and when to skip it. | REQ-HRN-059 and 236, #371, #372 |
| F-HRN-250 | The [profile report](context-profiles.md#session-commander) totals the session commander’s fixed readings correctly. It omits file sizes for some layers, and the test checks only part of the report. | REQ-HRN-253, #383 |
| F-HRN-046 | REQ-HRN-050 uses trace associations where a reader could infer passing execution. | #344 separates the evidence classes. |
| F-BLD-037, F-BLD-043 | Isolated positive and negative controls reproduced known trace and gate discrepancies. | #348, #222, #303 |
| F-SEC-151, F-BLD-081, F-BLD-091, F-BLD-190 | Reconcile approval scope across RFCs 0004 and 0008 and complete required pin-field and recorded-feed proof. | #186, #291, #292, #376 |
| F-ING-006, F-ING-012, F-ING-039, F-SEC-100 | Synthetic checks leave record order, numeric verification, platform filename handling and field reporting unresolved. Prior tests retain their narrower coverage. | REQ-ING-026, 016, 039, 040 and REQ-SEC-109, #234, #378 |
| F-PRC-080 | Nested PR bullets produce a diagnostic that lacks the required sentence count. | REQ-PRC-082, #370. #239 covers the Next and Blocked lists. |

Keep F-HRN-011 passing at the adapter boundary under D65ce-068 and
F-HRN-238 passing pending the independent audit under D65ce-044.
F-HEN-012 checks declarations and references. Its example alone cannot
establish independent review or deployed effects. F-HCD-020 and
F-HRN-255 cover existing examples while the replacement behavior still
needs evidence. A feature status applies to the named scope only.

The 39 active rows awaiting a feature are all Proposed. In
[RFC-0006](../../rfcs/0006-exports-and-bates-numbering.md), REQ-EXP-100
to 108 and REQ-SEC-200 and 201 await the production and page verification
decision (#361). [RFC-0016](../../rfcs/0016-change-delivery-lifecycle.md)
reserves its other 28 requirements for feature entry at acceptance (#236).
These are REQ-DLV-005 to 007, 020 to 023, 030 to 032, 040 to 044, 050
to 052, 060 to 062, 070 to 075 and 080. Existing parser, preflight and
edit-mode records stay in place.

## Product decisions to carry forward

The source tables and the [methodology](../methodology.md) remain the
reference for record bytes and verification. The following distinctions
matter when reconciling current behavior and unimplemented work.

| RFC | Evidence, unresolved choice and destination |
| --- | --- |
| 0001 | The [CLI][cli] dispatches seven of the ten commands in REQ-CLI-001. The missing commands are `reparse`, `handover` and `index`. The existing `verify` command also lacks `--session` (#377). Keep v0.1 desktop folder intake distinct from CLI file intake. Check dropped folders, fonts, rendering and packaged launchers in the running app. |
| 0002 | Preserve prior parses and newest-parse reads. Reconcile custody, handover and user-selected reparse with #252, #377, #378 and #380. Identity transitions, prior-parse selection, rerouting and deletion need explicit treatment. |
| 0003 | Keep Cursor CLI 1.x and 2.x input compatibility even as development support moves to 2.x. Confirm four identity readings (#231), exact number paths (#233), locators (#234) and OS discovery. Sidecar search and carving remain proposals. |
| 0004 | Review active threat references, including legacy REQ-HRN-272 and 273 in T15/T16. T16 already cites 080. Resolve #308 against native permission scope. Keep comment scanning and broader workflow lint open. |
| 0006 | Decide the extractor and test canonical text round trips before acceptance. Align the methodology and page checks with REQ-PRV-027. Keep v0.1 claims limited to bytes since ingest. |
| 0009 | Distinguish range output from whole sessions and the proposed production format. Check transcript order, scoped manifest content, output parity and size limits. Direct ZIP verification and whole-session PDF or PNG remain design choices. |
| 0010 | Verify each installer and fallback route. Reconcile key age and transition in REQ-UPD-017 and REQ-SEC-312 and 315. Keep portable builds on notification. Specify beta discovery, delta packages and in-app attestation separately. Staged rollouts were dropped. |
| 0011 | Check keyboard and screen-reader navigation, forced colors, reduced motion and provenance synchronization on real surfaces. REQ-UI-236 gates v0.1 (#205, #214). Custom tokens, languages and revised layouts remain open. |
| 0012 | The v0.1 semantic backend remains required. Keyword-only examples leave the default bundled path and worker integration outstanding (#379). Measure memory and concurrency on the reference Mac. Keep model revision and relevance experiments separate from pin automation. |
| 0013 | Verify mapped drives, inherited Windows permissions, sync detection, exclusion markers and crash behavior on the target platforms. Reconcile CLI flags and #250 with the log-field restrictions before widening diagnostics. |
| 0021 | Separate watch builds over the app protocol from the release and beta channels. A side-by-side beta needs independent installation and library proof (#328). The release and citation checks have their own target versions. |

### Adapter chronology

The original synthetic investigation compared #167 and #193 with their
parents. A second comparison used independent builds and reopened the
synthetic libraries. These findings concern the tested cases only.

| Change | Stored effect | Governing consequence |
| --- | --- | --- |
| #167, `8c087a1a` to `b732387c` | Cursor 1.x, Cursor 2.x and Antigravity each went from four records to five. Two locators changed and one control stayed unchanged. | Both adapters retained 0.1.0 across different stored results. Df9cf-049 requires a new version for each. |
| #193, `8f4ce509` to `90da5526` | The Cursor timestamp changed for both input generations. Other changes affected parser output alone in the controls. | Cursor 0.1.1 was justified. A parser-only change does not by itself justify a version bump. |

A version alone cannot distinguish the two historical 0.1.0 producers.
Retain the original bytes and parses. Establish corrective versions and
handling of ambiguous producers under #252 before any migration. A passing
fixture comparison or a later release leaves earlier identities unresolved.

## Engineering decisions to carry forward

| RFC | Evidence, unresolved choice and destination |
| --- | --- |
| 0000 | Replace the older merge, amendment and trace statements under #195. Keep formal supersession and unambiguous source references under #357. |
| 0005 | Update the P21 cutoffs in the harness rule and compliance prompt through P24 under #354. The 405,000-character setting is temporary compatibility for the session commander only. Align old budget-driven selection instructions with D2432-003 under #258 and #354. Keep REQ-HRN-049, 252 and 260 artifact constraints distinct from actual receiver limits. |
| 0007 | Account for the GitHub App author fallback, full trailer set and agent-session identity. Prove the future commit hook separately (#161). Reconcile trailer handling after conflict text under #289. |
| 0008 | Gate each outgoing revision locally. CI executes separate steps. Full CI and Markdown inclusion remain open (#244, #159, #259). Verify release controls, platform claims and cancellation reporting. Keep the mutation gate conditional. |
| 0014 | Reconcile startup ownership and status-refresh guidance in the session profile and root guide under #354. A scheduled invocation, a discovered case and a complete trial are different. Verify version-specific loading, default trials and outcome handling (#176, #215, #371). Keep unknown costs distinct from zero. Reconcile 1.x probes with D65ce-035. |
| 0015 | Preserve matching session trailers until any parent-ID exception is adopted. Distinguish review duties from the narrower CI triggers. Reconcile quarantine and test-integrity expectations before using an exception. |
| 0016 | The proposal still contains ordinary deadlines in REQ-DLV-052 and 060. Its own pending note and D65ce-048 and 055 exclude those deadlines. Keep gate and security deadlines. Reject the suggested hard monthly ceiling in favor of D2882-016 and Df9cf-030. |
| 0017 | Check individual members behind each category. Whether launch values are compared mechanically, review references need stable IDs or retired harnesses change status remains open. Keep the v0.1 coverage requirement distinct from registration evidence. |
| 0023 | Separate CLI and Desktop. Registration and isolated trials leave signed-in delivery, child identity, recovery and worktree transitions open. A requested setting alone does not establish the model or effort actually served. |
| 0036 | The local reader supplies compact, header and full views. Original adoption history needs the source header. The new command neither changes acceptance nor replaces mandatory full reads. |

### Conflicts awaiting specification review

Apply [REQ-PRC-017][conflicts] before changing a conflicting test. Preserve the
original assertions and obtain a ruling on the contract.

- RFI 2432-10 concerns whether REQ-HRN-007 covers external writes.
  Existing synthetic rules, repository safeguards and CI remain in
  force. #355 tracks the hook boundary review.
- RFI 2432-11 concerns silence or a sanitized warning for a verified
  foreign repository (#284, #285). D65ce-071 still excludes enforcement
  and log writes there. Unknown tools and ambiguous repository identity
  remain separate cases.
- #375 concerns a checked write in the same repository after a matching
  workspace test is found. REQ-HRN-064 and the current zero-log
  expectations in `test-first.test.ts` and `test-first-templates.test.ts`
  require reconciliation.
- #379 covers the REQ-SRC-255 warning when the semantic setting is off
  and REQ-SEC-472’s allowed aggregate fields. Compare the CLI command,
  CLI logging, core search and logging-event tests with the active rows.
  Resolve REQ-SRC-258’s write boundary for logging separately.

[linux]: https://github.com/nobul-tech/viewsesh/actions/runs/50420499319
[platform]: https://github.com/nobul-tech/viewsesh/actions/runs/50420499341
[base]: https://github.com/nobul-tech/viewsesh/commit/21dbd5fcace2dd241158a8dbe2e61ba8bdf00630d4419e23d1326e051b461cd6
[357]: https://github.com/nobul-tech/viewsesh/issues/357
[252]: https://github.com/nobul-tech/viewsesh/issues/252
[195]: https://github.com/nobul-tech/viewsesh/issues/195
[360]: https://github.com/nobul-tech/viewsesh/pull/360
[reader]: ../../rfcs/0036-rfc-reader.md
[amendments]: ../../rfcs/0008-repository-build-release.md#amendments-to-rfc-0000
[process]: ../../rfcs/0000-rfc-process.md
[tags]: ../../rfcs/0000-rfc-process.md#proof-tags
[catalog]: ../../fixtures/synthetic/generators/test/claude-code.test.ts
[cli]: ../../packages/cli/src/index.ts
[conflicts]: ../../rfcs/0015-agentic-development.md#actionable-failure-conditions-and-oracle-discipline
[startup]: ../../tools/agent-hooks/src/session-context.ts
[migration]: https://github.com/nobul-tech/viewsesh/issues/354
[recovery]: https://github.com/nobul-tech/viewsesh/issues/334
