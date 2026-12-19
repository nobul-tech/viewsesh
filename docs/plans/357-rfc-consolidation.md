# RFC consolidation and supersession plan

This plan tracks the work to specify, implement and independently verify
the changes in the [19 December baseline][baseline] for [#357][357].
The [decision log](../decisions.md) records authority and adoption.
The [GitHub queue][queue] tracks scope, target versions and dependencies.
Existing gate and security deadlines remain in effect. When #357 closes,
move this plan to `docs/plans/completed/` under [REQ-PRC-100][plans].

v1.0 (2026-12-19, mission 560b-1-phase-one-baseline) covers the review
at [21dbd5fc][base] through the v0.0 governance decisions, v0.1 product
contracts and named v0.2 extensions. It preserves the scope of the
[65ce recovery](226-65ce-work-plan.md) and [Codex plan](216-codex-bootstrap.md).

## Completed baseline work

- Traced grouped approvals and later changes to their sources.
  Sessions 2882 and 2432 supplied earlier research, cross-checks,
  interrupted-work records and the original adapter replay. Check earlier
  exchanges where a handoff, issue or RFC disagrees.
- Recorded the missing rulings, retained the 324 earlier rows and checked
  P1 to P24 against every decision. The temporary profile change under
  Df9cf-051 preserves all readings. An initial generator run measured
  271,527 characters against 270,000. Including the earlier omissions
  took the combined profile to 278,015 even before the final additions.
- Compared 21 RFCs, all current and superseded requirement rows, all
  features, named tests, related source files, open PRs and recovered
  work. The [maps][baseline] record scope, missing proof, retained clauses
  and affected files. No RFC acquired Accepted status through this review.
- Corrected six obsolete references in the [feature list](../features.json)
  and linked five previously unmapped Accepted requirements. Two new
  failing groups and 22 changes from passing to failing leave 34 passing
  and 113 failing. Preserve the evidence for each tested clause while
  the rest of the feature awaits proof. The independent operational
  audit in #172 remains open.

## Next owners and acceptance criteria

### Phase 2 acceptance cases

These manual checks compare the governing text and source records at
`c53166dc` with the intended v0.0 contract. Run them again on the change.
Mission 65ce-29-A identified the conflict in [#195][195]. Its prerequisite
[#256](https://github.com/nobul-tech/viewsesh/pull/256) merged as
`20b763f1`. The [RFC process](../../rfcs/0000-rfc-process.md) is the
test subject. An implementation test needs its own result.

| Case | Expected | Observed at the base |
| --- | --- | --- |
| REQ-GOV-001, REQ-PRC-012 | After merging a proposal, require a recorded acceptance and stop design review by round two. | Fails. RFC-0000 says merging accepts it. RFC-0017 and 0023 remain Proposed. |
| REQ-GOV-002 to 004 | Apply only the latest adopted overlap. Give changed Accepted text a fresh ID. Keep an environment-only retag and list it in the version entry. | Partial. RFC-0000 v1.1 preserves the retag but limits amendments to a new RFC or a status change. |
| REQ-GOV-005 to 010 | Traverse REQ-BLD-065 and 096 to all seven direct successors. Follow D65ce-078 to Df9cf-049 without discarding #167’s history. For each path identify artifact, action, owner and proof. | Fails. The [relationship map](../engineering/357-replacements.csv) lists the successors but the [area map](../engineering/357-impact.csv) groups actions by subject. |
| REQ-GOV-011 to 015 | Reject missing survivors, a stale feature link, conflicting targets, a cycle or stale output. Give the owner a repair and retest. | Fails as a specification. RFC-0000 defines no checked replacement index. [#357][357] retains implementation and independent verification. |
| REQ-BLD-037 to 042 | Reject dangling, duplicate and out-of-range IDs. List untested Accepted rows. Fail missing tests on Implemented RFCs or passing features. | The [trace tests](../../tools/trace/test/trace.test.ts) pass. RFC-0000 still says every untested Accepted row fails. |
| REQ-BLD-138, 139 and 201 | Require proof of both kinds for a property tested in its real environment. | The [feature tests](../../tools/features/test/features-check.test.ts) reject missing kinds. They skip superseded rows, leaving stale membership to a separate check. |
| REQ-HEN-002 and 008 to 010 | Keep a release review alongside a named test and hold Proposed work outside Accepted coverage. | Conflict. The recovered checker rejected both a Proposed review and a release gate beside a test. [#273](https://github.com/nobul-tech/viewsesh/issues/273) covers enrollment before v0.1. |

### Governance and delivery, v0.0

1. The process owner reconciles [#195][195], incorporating RFC-0008’s
   amendments into RFC-0000. Preserve adopted meaning, the two-round
   design review cap, frozen Accepted IDs and the
   [exception for adding only `[environment]`][tags].
   Under #357 and Df9cf-050, specify full and partial replacement links at
   each canonical source. Populate every confirmed relationship, with
   authority, date, evidence, changed scope and retained obligations.
2. For each relationship, trace decisions to requirements, features and
   affected artifacts. Give every affected path an action to create,
   amend or remove it, an owner and remaining proof. Distinguish work
   already delivered from a change still owed. Recheck both ends and
   all successors of a split. Preserve downstream exceptions. Resolve
   ambiguities before depending on a link.
3. Keep [#357][357] open for implementation and independent proof of the
   generated index. Test lost and conflicting links, cycles, stale
   generation, false revival by later repetition, partial replacement,
   approved exceptions and missing owners. A finding names both records
   and directs the owner to repair or seek a ruling. Repeat the check
   and verify the actual downstream behavior separately.
4. The evaluation owner defines how to classify evidence and compare
   work regardless of authorship in #344. Measure cost, rework and
   effectiveness before simplifying governance. Under #172, define the
   independent auditor’s role, scope, timing and evidence before checking
   passing features where they run. Keep F-HRN-238 passing pending that
   audit (D65ce-044).
5. Under #200 and #236, reconcile RFC-0016’s proposal, incorporating the
   outstanding maintenance, environment, gate and verification clauses.
   Keep #200 waiting on #172. Check v1.4 against the adopted decisions
   before acceptance. Preserve both copies of the older RFC-0016 branch
   until transfer of the full work is verified under D2882-006.
6. Under #343, specify shared API policy, skill adoption by reference and
   spending controls. #318 covers model and estimate wording. #313 needs
   workflow and advisory-status tests, #315 needs the ready-for-review
   transition and #319 needs separately authorized live proof. Keep new
   paid execution inactive pending that approval.

### Shared harness and hook engineering

- **v0.0.** [#354][354] owns the shared architecture, both context hooks
  for all four harnesses, the dedicated writer, generation, inventory,
  native integration and independent trials. Use the approved
  [allocations](../engineering/357-baseline.md#hook-allocations). Verify
  availability before registration. #355 owns field parity and native
  effects. Confirm each sender separately, including #190’s Claude Code
  event capture. Recheck sign-in separately. The latest #151 probe
  failure concerns ingest guidance.
- **v0.0.** Under #356, restore both `tools/` guides and test presence and
  receipt. Until then, use the root guide and applicable rules. #258
  covers profile growth and #334 covers complete recovery. Keep every
  selected body even where the old budget guidance suggests trimming.
  #383 tracks missing file sizes across profile layers and a test of
  the full report against an independent snapshot (REQ-HRN-253).
  Reconcile REQ-PRC-020, REQ-HRN-245, 246 and 254 with D2432-003.
- **v0.0.** #216 requires separate Codex CLI and Desktop evidence. Recheck
  clean installations, actual event delivery, child identity, approved
  and absent controls, changed builds, worktrees and compaction. Preserve
  credential restrictions, including during the command-policy transition.
  A stored title, fixture response or parent result alone gives no
  independent proof of a child’s native behavior.
- **v0.0.** Keep RFI 2432-10 on external corpus-guard scope with #355.
  Keep RFI 2432-11 on verified foreign-repository diagnostics with #284
  and #285. Preserve the existing exclusion from decisions and logs.
  #308 tracks the threat-model alignment for permission changes.
  #283 covers ambiguous repository identity. #375 covers in-scope
  logging for allowed writes. Hold disputed test changes pending rulings.
- **v0.0.** #314 needs actual edit-mode and title handling after #347.
  #309 covers the single PR creation and edit path, #310 the native
  Antigravity probe. #316 and #317 cover remaining prompts, the PR
  template, step 6 and raw-text checks. #340 tracks a spurious review
  diagnostic. #373 supplies the missing `npm run verify` command.
  #224 adds unknown-tool reporting in v0.1.
- **v0.1.** #354 completes the other hook migrations, preserving the
  narrower v0.0 commitments. #201 completes enrollment and #273 extends
  declared coverage to all Accepted RFCs. Support in v0.0 and later
  enrollment are distinct.
  #219 retests Cursor 2.x hook discovery, #267 the exact launches, #268
  timeouts, #269 model and cost declarations and #270 credential cases.
  #271 covers probes and skipped results. #274 covers Antigravity
  user-scope isolation. #213 adds the hidden-character guard while
  preserving generated fixtures.
- **v0.2.** #354 sets formal hook budgets from measured performance.
  Respect native timeouts throughout. A post-delivery validator remains
  deferred, with no reservation or activation decision.

### Product specifications and proof

| Target | Work and dependencies |
| --- | --- |
| v0.1 | #204 owns the first runnable host, workers and bundled documents. #175’s development command needs the runnable host. #205’s end-to-end suites need the test runner from #204. #212 and #306 track renderer and bundled-document follow-ups. Keep #260’s parser cost, #261’s source ranges and #262’s shared parser distinct. #263 and #305 address ingest and queue behavior in the open host work. |
| v0.1 | #230 updates the metadata documentation. #231 covers identity choices and the line-ending fixture, #233 field paths, #234 SQLite ordering and generator cases. #252 still needs collision handling and corrective versions after Df9cf-049 settled the trigger. #378 covers adapter conformance and upgrade evidence. |
| v0.1 | #377 covers CLI reparse, handover, indexing and session verification. #380 covers selected export and handover evidence. #247 is the bounded-read issue, #248 interrupted indexing and #251 incremental indexing. #250 covers diagnostic output. #381 covers corpus, file, logging and platform evidence. |
| v0.1 | #379 covers checked model supply, publication controls, indexing and actual local search. Reconcile the conflicting warning and logging assertions before editing them. Keep product performance evidence on the reference Mac. |
| v0.1 | #299 delivered the Forge setup under #206. Verify #168’s ad hoc signing, #188’s package exclusions, #184’s metadata skips and #187’s approval-rule citations independently before releasing each link. #183 covers empty generated directories. #290 requires real packaged tests. |
| v0.1 | #208 replaces the placeholder update key under maintainer control. #214’s release checklist includes the automated accessibility gate. #327 covers candidate publication and upgrades. #307 records remaining repository and runner follow-ups. |
| v0.2 | #210 specifies desktop single-file import and existing CLI behavior. #211 covers Cursor application sources. #364 covers later adapter formats and identity changes. #368 specifies read-only stdio MCP. |
| v0.2 | #361 settles the Proposed production and page-check contract. #362 covers timestamping, #363 logged redaction and #365 derived test-change observations. #367 covers deletion, retained evidence and search consistency. |
| v0.2 | #366 covers the signed Ubuntu repository. #328 verifies separate beta and stable installations and libraries. #369 evaluates ranking and presentation changes. |

### Engineering checks and maintenance

| Target | Work and dependencies |
| --- | --- |
| v0.0 | #159 and #259 reconcile Markdown lint and the check command. #244 adds the CI leak comparison. #191 revises bootstrap smoke and #232 aligns Python in PR jobs. #330 verifies pre-push revision identity. #311 supplies complete history in CI. #374 checks individual platform cancellations. #312 tracks update network-test timing. |
| v0.0 | #329 covers prevention and attribution for real Git state. #245 isolates inherited npm paths, #246 historical runs, #249 CLI log output and #253 the two temporary exclusions. Keep ordinary checks separate from protected macOS execution. |
| v0.0 | #348 repairs trace scanning. #264 addresses merge-base attribution and #303 platform skips. #254 verifies gate dates. #376 completes evidence for attestation, settings, scanner and approval controls. #282 adds PR-push trailer checks. |
| v0.0 | #371 supplies a default trial runner. #372’s behavioral cases depend on it. Coordinate reviewer cases under #237 and queue cases under #240. #342 checks delegation and ownership. #370 fixes nested-bullet reporting and #239 extends progress validation to Next and Blocked. |
| v0.0 | #147 is the standing status issue. #130 covers evaluation review, #148 and #151 original probe failures, #322 and #325 later run failures. #166 needs live enforcement probes. #215 covers runner and status follow-ups, #218 CI trial execution. #176’s installation and heartbeat need the relevant native provisions. |
| v0.0 | #202 waits on #200 for maintenance and the offline issue snapshot. #177 waits on the PR hook work in #200 before session attestation probes and failed-write diagnostics. #220 requires reservation releases by both #200 and #201. #275’s native rulings need their own merged evidence. |
| v0.0 | #226 keeps the earlier work plan. Reconcile its older #314, #252 and #258 descriptions. #174 adds the offline source and link checks after #173. Verify that completed prerequisite before changing historical links. |
| v0.1 | #161 supplies the commit hook. #178 retags external subjects and #179 verifies feature dependencies. #221 adds missing property tests. #238 covers default dependencies. #223 addresses live probes and #189 log privacy. #217 covers smaller harness findings and #150 the old CLI-line probe. |
| v0.1 | #185 and #186 cover advisory scans and prior approvals. #291 and #292 address dependency diagnostics and validation. #207 tracks the dated hook-tool update. #382 covers mutation evaluation before implementation. |
| v0.1 | #222 concerns constant test names, #266 merge-range findings and #277 multi-ID names. #276 checks real Git-hook execution. #289 concerns conflict text in attestations. #300 covers changes to existing home files and #302 further isolation work. #235 and #272 cover check duration. |
| v0.1 | #203 depends on #201 and #202 for the maintenance role. #241 and #242 need maintenance for monthly archives and offline status. #225 adds online links and archives after #174. #227 still tracks the older minor-findings plan and its remaining review. |
| v0.2 | #243 reconsiders tracking tools. Keep GitHub issues as the queue until that decision. |

## Recovered work and dependencies

The 65ce recovery comparison covered 415 source references and 312
distinct requirement IDs. Of those IDs, 222 appear in Accepted RFCs
(including three superseded rows), 48 in merged proposals and 42 only
in the recovered sibling work. Use the original evidence before changing
a dependency or deleting any branch.

- The RFC-0018 to 0020 work at `34f37b3e` covers seven HCC, 16 HCU,
  ten HAG and nine related HRN rows. The earlier matrix at `73f83565`
  predates final RFC edits. The Cursor branch at `52d5d790` is separate.
  Keep HCU-010’s allow-control question and HAG-010’s dependency open.
  A second design round has no recorded result.
- For #275, item six has merged specification evidence in Proposed
  RFC-0017 REQ-HEN-008 and 010 through #326. Preserve its narrower
  credit. Acceptance, implementation, the other five rulings and the
  proposed HRN-172 reconciliation remain separate. #176 still needs
  launch, isolation, Git object-format and scheduling evidence.
- Check #174 and #225 against the closed issue #173. Check #275’s textual
  dependency against actual merged provisions. Keep active links until
  their particular prerequisite has evidence. The initial queue scan
  found four milestone issues without types (#290, #305, #306 and #312).
  The standing status issue #147 lacks both a type and a milestone.
- Retain the unmerged dependency, advisory review, PR hook and shipping
  work, including the untracked PR-hook test. The earlier isolation,
  preflight and shared-template slices delivered in #333, #341 and #326
  leave separate work outstanding. Preserve the previous RFC-0016 refs
  until all material, beyond a matching tree alone, is accounted for.
- The seven open PRs at the snapshot were separate work. #293 covers
  desktop folder intake (`92bef5b8`), #304 renderer ranges (`ebd39f4e`).
  #320 updates Vite, #351 Biome, #352 Playwright and axe-core, #353
  GitHub CLI and #359 npm. Refresh overlapping lock and pin files and
  verify each reviewed head before merging. These PRs are outside this
  documentation change.

## Delegation and verification

Use F-PRC-018 (REQ-PRC-018 to 020 and 023), F-PRC-009
(REQ-PRC-009 to 014 and 026) and F-PRC-095 (REQ-PRC-095 to 101).
Apply [P16, P19 and P22](../design-principles.md#agents-and-documentation)
at every level. The commander specified these steps for this consolidation.

1. Use the same selected checkpoint, decision and progress logs, seven
   skills, fifteen area rules, two session rules and two profiles in each
   assignment. Load the delegation skill first among skills. Apply user
   instructions, repository policy, aitools and Superpowers in that order.
   Keep the checkpoint as evidence. Each agent selects further sources
   for its own task.
2. Review the brief and send it once as the complete launch prompt.
   Match the task and sidebar title to its mission. Include objective,
   ownership, interfaces, applicable feature and requirement IDs, prior
   findings, evidence, failure actions and acceptance criteria. Give
   each tracked path one writer and keep production and test authors
   separate. Preserve the same duties recursively.
3. Check the intended receiver’s actual output and use of the material.
   Report each cut and recover the missing text from its source. A
   recorded response can be longer than the display. A stored title
   cannot prove sidebar rendering. Keep these limits in the handback.
4. Spot-check new progress in a small rotating sample of agent records.
   Reconcile the roster after an interruption. Check worktrees and
   outputs, resume the original owner where possible and recover missing
   selections before resuming dependent work. An interruption during
   this review affected 22 active agents. All resumed in place.
5. Verify each result independently. Check the claimed behavior against
   its subject, read back the final files and compare changes in both
   directions. Follow the [delivery steps][delivery] for checks on the
   outgoing revision, posted review and merge attestation. Record each
   PR and its outcome under F-PRC-080 (REQ-PRC-080 to 083).

Verify source quality with F-HRN-005 (REQ-HRN-013, 014 and 016),
generation with F-HRN-013 (REQ-HRN-265, 268 and 276), and trace
associations with F-BLD-037 (REQ-BLD-037 to 042). Independently test
missing proof and unresolved links. A successful command is evidence
only for the behavior it checks.

[357]: https://github.com/nobul-tech/viewsesh/issues/357
[195]: https://github.com/nobul-tech/viewsesh/issues/195
[354]: https://github.com/nobul-tech/viewsesh/issues/354
[queue]: https://github.com/nobul-tech/viewsesh/issues
[base]: https://github.com/nobul-tech/viewsesh/commit/21dbd5fcace2dd241158a8dbe2e61ba8bdf00630d4419e23d1326e051b461cd6
[baseline]: ../engineering/357-baseline.md
[plans]: ../../rfcs/0015-agentic-development.md#work-queue-progress-citations-and-plans
[tags]: ../../rfcs/0000-rfc-process.md#proof-tags
[delivery]: ../../AGENTS.md#process-for-every-task
