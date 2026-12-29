# RFC consolidation and supersession plan

This plan tracks the work to specify, implement and independently verify
the changes in the [19 December baseline][baseline] for [#357][357].
The [decision log](../../decisions.md) records authority and adoption.
The [GitHub queue][queue] tracks scope, target versions and dependencies.
Existing gate and security deadlines remain in effect. When #357 closes,
move this plan to `docs/plans/completed/` under [REQ-PRC-100][plans].

v1.14 (2026-12-28, session 1062, mission M1062-010-rfc0038-explore-and-draft-pr)
updates item 4 of the
[post-consolidation roadmap](#post-consolidation-roadmap-and-quarantine-notice)
for rejected `RFC-0038` (`D1062-006`) and rejected `RFC-0032` (`D2ffd-002`),
listing the remaining Proposed RFCs (`0006`, `0017`–`0020`, `0022`–`0031`,
`0033`–`0037`).

v1.13 (2026-12-26, session 8efc, mission
M8efc-001-governance-and-opencode-bootstrap) updates the
[post-consolidation roadmap and quarantine notice](#post-consolidation-roadmap-and-quarantine-notice)
for `D8efc-001` through `D8efc-004`: records the immediate OpenCode v0.0
bootstrap PR (`Part of #431`), re-sequences [#424][424] and [#425][425] ahead
of [#426][426], moves durable review storage to `docs/engineering/reviews/`
with write permissions for all agent types and caller-owned git commits, and
queues full `RFC-0039` ([#431][431]) alongside acceptance review of the 22
Proposed RFCs after `#426`.

v1.12 (2026-12-25, session 8326, mission M8326-040-session-close-housekeeping)
adds the
[post-consolidation roadmap and quarantine notice](#post-consolidation-roadmap-and-quarantine-notice)
after tooling, lean-RFC, review, attestation and automated update merges
through `e4058081`, reflects `D8326-019` through `D8326-026` from
`docs/decisions.md`, quarantines prior `#357` supersession outputs for
independent audit under [#424][424] (`D8326-023`) and sequences governance work
ahead of accepting the 22 Proposed RFCs (`D8326-026`).

v1.11 (2026-12-21, session 8326, mission M8326-008-independent-reconciliation)
records Phase 10’s squash merge ([#408][phase10], `2efcf6b8`) and Phase 11
independent reconciliation: backfilled `docs/engineering/201-recovery.csv`
(`0e75f277` and `9c3f6035`), recorded `D8326-006`, `D8326-007` and `D8326-009`
through `D8326-012` in `docs/decisions.md` (v1.68) and
`docs/design-principles.md` (v1.61), registered queued `REQ-TDD-001`–`049`
for RFC-0038 in `rfcs/README.md`, aligned RFC-0013 v1.9 with Phase 6
(`159d1ddf`), audited all 26 `2432` ASCII diagrams (24/26 preserved; two
RFC-0000 diagrams flagged for follow-up) and published the
[final consolidation report and roadmap](../../engineering/357-consolidation-report.md).

v1.10 (2026-12-21, session 8326, mission M8326-007-agent-artifacts)
records Phase 8’s squash merge ([#407][phase8], `dc0a9062`) and Phase 10
completion: reconciled root and directory guides (restoring #356
`tools/AGENTS.md` and `tools/CLAUDE.md`), `.github/PULL_REQUEST_TEMPLATE.md`
(`6972b196`, `## Environment evidence`), ten area rules (including Phase 5
and Phase 6 deferred updates and the 11-consumer-family map), all seven
existing context profiles plus `agents/profiles/hook-writer.md`, all four
existing saved prompts plus `agents/prompts/hook-writer.md` (preserving
the `2432` hook-writer relationships ASCII diagram), and all five
repository skills (`pr-ship`, `tdd`, `verify`, `hook-writer`,
`viewsesh-api` for #343), leaving `#172` and `#203` role mandates pending
decisions and `#354`/`#356`/`#371`/`#372` native proofs open.

v1.9 (2026-12-21, session 8326, mission M8326-005-hook-specifications)
records Phase 9’s squash merge ([#406][phase9], `9c3f6035`) and Phase 8
completion: authored all twelve Proposed individual hook RFCs (`RFC-0024`
through `RFC-0035`, `REQ-HOK-001`–`599`), twelve `D8326-004` diagram
supplements under `docs/engineering/rfcs/` preserving `2432` hook ASCII
art, and `D8326-009` pointer-only hook output in `RFC-0024`, `0025` and
`0034`, keeping `RFI 2432-10` (#355), `RFI 2432-11` (#284/#285) and #375
held under `REQ-PRC-017`.

v1.8 (2026-12-21, session 8326, mission M8326-006-native-harnesses)
records Phase 9 completion: recovered Proposed RFC-0018 v1.1
(`REQ-HCC-001`–`007`), Proposed RFC-0019 v1.1 (`REQ-HCU-001`–`016`) and
Proposed RFC-0020 v1.1 (`REQ-HAG-001`–`010`), reconciled Proposed
RFC-0023 v1.9 (`REQ-HCD-001`–`026`, retaining nine transitional `####`
headings for `harness-matrix.ts` under `REQ-HEN-003` while mapping all
ten categories), and added four `D8326-004` companion docs under
`docs/engineering/rfcs/`.

v1.7 (2026-12-21, session 8326, mission M8326-003-product-capabilities)
records Phase 7’s squash merge ([#398][phase7], `0e75f277`) and Phase 6
completion (Proposed RFC-0006 v1.3, RFC-0009 v1.11, RFC-0010 v1.11 aligned
with RFC-0008 v1.35 `EX-0008-01`, RFC-0011 v1.9, RFC-0012 v1.21 with
`D8326-002` `REQ-SRC-357`/`REQ-SEC-474` and `D8326-004`
`0012-search-history.md`, Proposed RFC-0037 v1.0 for #368, CLI #377
reconciliation and the 11-item v0.2 designation roadmap).

v1.6 (2026-12-21, session 8326, mission M8326-004-shared-harness)
records Phase 5’s squash merge ([#397][phase5], `3a14a95d`) and Phase 7
completion (RFC-0005 v1.27, RFC-0014 v1.11, Proposed RFC-0017 v1.6,
eleven `D8326-004` typed supplemental docs under `docs/engineering/rfcs/`,
settled `REQ-HEN-008`–`010` coverage and converged Phase 4/Phase 7
`inventoryRefs` join keys for Phases 8–10).

v1.5 (2026-12-21, session 8326, mission M8326-002-product-architecture)
records Phase 4’s squash merge ([#396][phase4], `26028c4a`), Phase 5
completion (RFC-0001 v1.21, RFC-0002 v1.18, RFC-0003 v1.8 with
`REQ-ING-041`, RFC-0004 v1.28 integrating Phase 4’s threat clauses,
RFC-0013 v1.8 and `docs/methodology.md` v0.15), commander rulings
D8326-001 through D8326-005 and the Phase 6 evidence, logging, timestamp
(#362) and deletion (#367) interfaces.

v1.4 (2026-12-21, session 8326, mission M8326-001-repository-services)
records session 8326’s pickup on `origin/main` at `29400c66` (#390),
replaces session 560b’s 29-file reading list with `<300K`-token per-phase
reading lists (D2432-003), notes Antigravity’s reactive `send_message`
wakeup in place of 5-minute transcript polling, and records Phase 4
completion (RFC-0008 v1.35, RFC-0021 v1.4, Proposed RFC-0022 v1.0,
RFC-0004 clauses handed to Phase 5, `agents/harness-artifacts.json`
`inventoryRefs` contract locked with Phase 7 and #386 canonical manifest
contract for Phase 6).

v1.3 (2026-12-19, session 560b) adds the [phase handoff](#phase-handoff),
[reading set](#session-560b-reading-and-instructions) and
[wave references](#plans-and-waves). The dated snapshots retain their
original evidence. See [later changes](#changes-after-the-baseline).

v1.2 (2026-12-19, mission 560b-4-engineering-delivery) adds the
[delivery cases](#phase-3-acceptance-cases) for #200, #236 and #342.

v1.1 (2026-12-19, mission 560b-3-specification-governance) extends the
four maps from [#384](https://github.com/nobul-tech/viewsesh/pull/384)
(`b3f705b9`) with the [source records][records], the
[allocation register][ranges] and the Phase 7 coverage proposal.
Keep the existing observations at their cited revisions.

v1.0 (2026-12-19, mission 560b-1-phase-one-baseline) covers the review
at [21dbd5fc][base] through the v0.0 governance decisions, v0.1 product
contracts and named v0.2 extensions. It preserves the scope of the
[65ce recovery](226-65ce-work-plan.md) and
[Codex plan](../216-codex-bootstrap.md).

## Phase handoff

Phases 1–10 merged through [#408][phase10] (`2efcf6b8`), after
[#407][phase8] (`dc0a9062`), [#406][phase9] (`9c3f6035`),
[#405](https://github.com/nobul-tech/viewsesh/pull/405) (`ae1e2e63`),
[#404][phase6] (`159d1ddf`), [#398][phase7] (`0e75f277`),
[#397][phase5] (`3a14a95d`), [#396][phase4] (`26028c4a`),
[#389][phase3] (`4c6af032`) and #390 (`29400c66`). Phase 11
(`M8326-008-independent-reconciliation`) completed repository-wide
reconciliation and published the
[consolidation report and roadmap](../../engineering/357-consolidation-report.md).
The [queue][queue] holds 171 open issues (75 `v0.0`, 82 `v0.1`, 13 `v0.2` and
standing status #147); #357 remains open for `npm run supersession`
implementation and independent proof (`F-GOV-001`).

After Phase 2, Phases 3, 4, 5 and 7 can proceed independently on agreed
paths. Phase 6 needs Phase 5’s evidence contracts. Phases 8 and 9 share
Phase 7’s harness design. Phase 10 integrates Phases 3, 4 and 7–9.
Phase 11 checks all ten handbacks.

| Phase | Status and owner’s next check |
| --- | --- |
| 1 · Baseline | [#384][phase1] (`b3f705b9`) reconciled the decision log, principles, RFCs, features and inherited work. Keep the original four maps as dated evidence. |
| 2 · Governance | [#388][phase2] (`275a7ba8`) closed #195 and registered the allocations and recovery sources. #357 still needs validation, index generation and independent proof. |
| 3 · Delivery | [#389][phase3] closed #236. RFC-0016 v1.4 is Accepted under D0ea4-001. #200 owns implementation, #172 the operational audit and #344 the evidence and measurement work. |
| 4 · Repository and services | [#396][phase4] (`26028c4a`) specified RFC-0008 v1.35 (REQ-BLD-220–233 for #354, #386, #186, #291 and #292), RFC-0021 v1.4 and Proposed RFC-0022 v1.0 (REQ-API-001–043 for #343), relayed RFC-0004 clauses to Phase 5 and locked `inventoryRefs` join keys with Phase 7. Implementation, RFC-0022 acceptance and paid activation under #319 remain open. |
| 5 · Product architecture | [#397][phase5] (`3a14a95d`) consolidated RFC-0001 v1.21, RFC-0002 v1.18, RFC-0003 v1.8 (`REQ-ING-041` superseding `REQ-ING-021`), RFC-0004 v1.28 (integrating Phase 4’s `T13`, `T16`, `T21`, `T26` and `T27` clauses), RFC-0013 v1.8 and `docs/methodology.md` v0.15, and recorded D8326-001 through D8326-005. Delivered offline-first v0.2 timestamp (#362), deletion (#367) and search-logging (#379) interfaces to Phase 6; implementation and proof remain open under #230, #231, #233, #234, #252, #378 and #381. |
| 6 · Product capabilities | [#404][phase6] (`159d1ddf`) consolidated Proposed RFC-0006 v1.3 (`REQ-EXP-100`–`199`, #361), RFC-0009 v1.11 (#380), RFC-0010 v1.11 (#386 aligned with RFC-0008 v1.35 `EX-0008-01`), RFC-0011 v1.9 (crediting #142, #293 and #304 while keeping #204, #205, #212, #214, #261, #263, #305, #306 and #385 open), RFC-0012 v1.21 (`D8326-002` `REQ-SRC-357`/`REQ-SEC-474` and `D8326-004` `0012-search-history.md`, #379) and authored Proposed RFC-0037 v1.0 (`REQ-MCP-001`–`020`, #368). Reconciled all ten CLI commands (#377) and designated all eleven v0.2 product items (#210, #211, #328, #362–369) with offline and authority guardrails; RFC-0006/0037 acceptance, implementation and proof remain open. |
| 7 · Shared harness | [#398][phase7] (`0e75f277`) consolidated RFC-0005 v1.27 (`REQ-HRN-171`–`178`, folding `170` into `172`), RFC-0014 v1.11 (`REQ-HRN-153`, `156`–`165`) and Proposed RFC-0017 v1.6 (`REQ-HEN-001`–`022`, settling `HEN-008`–`010` coverage and locking `inventoryRefs` join keys with Phase 4), and applied `D8326-004` across eleven typed supplemental docs with zero profile budget bumps. Delivered hook templates, ten artifact categories, member qualification and `2432` ASCII diagrams to Phases 8–10; RFC-0017 acceptance, implementation and proof remain open under #201, #273, #275, #334, #354 and #356. |
| 8 · Hooks | [#407][phase8] (`dc0a9062`) authored all [twelve Proposed hook RFCs][hooks] (`0024`–`0035`, `REQ-HOK-001`–`599`) and twelve `D8326-004` diagram supplements preserving `2432` hook ASCII art, codified `D8326-009` pointer-only output (`0024`, `0025`, `0034`) and aligned native contracts with Phase 9. `RFI 2432-10` (#355), `RFI 2432-11` (#284, #285) and #375 stay held in Unresolved questions under `REQ-PRC-017`; acceptance, implementation and proof remain open under #177, #191, #202, #216, #308–#310, #314, #334, #342, #354 and #355. |
| 9 · Native harnesses | [#406][phase9] (`9c3f6035`) recovered Proposed RFC-0018 v1.1 (`REQ-HCC-001`–`007`), Proposed RFC-0019 v1.1 (`REQ-HCU-001`–`016`) and Proposed RFC-0020 v1.1 (`REQ-HAG-001`–`010`), and reconciled Proposed RFC-0023 v1.9 (`REQ-HCD-001`–`026`) with four `D8326-004` companion docs, aligning `0`/`1`/`many` allow-list transport (`REQ-HRN-153`), quota/timeout precedence (`REQ-HRN-160`/`164`), Phase 8 twelve-hook `-cc`/`-cu`/`-ag`/`-cd` shims and all seven #275 items. All four RFCs remain Proposed; acceptance, remaining design review round, #201, #216, #275 and #354 implementation and surface-specific proof remain open. |
| 10 · Agent guidance | [#408][phase10] (`2efcf6b8`) reconciled root and directory guides (restoring #356 `tools/AGENTS.md` + `tools/CLAUDE.md`), `.github/PULL_REQUEST_TEMPLATE.md` (`6972b196`, `## Environment evidence`), area rules (including Phase 5/6 deferred updates and 11-consumer-family map), all eight context profiles (adding `hook-writer.md`), all five saved prompts (adding `hook-writer.md` with the `2432` ASCII diagram) and all five repository skills (adding `hook-writer` and `viewsesh-api` for #343), synced via `npm run agents:sync` while keeping legacy static routes (`D2432-008`) and `#172`/`#203` role boundaries intact. Native delivery, launch and behavioral proofs remain open under #316, #317, #334, #342, #343, #354, #356, #371 and #372. |
| 11 · Independent reconciliation | `M8326-008-independent-reconciliation` audited Phases 1–10 against `2efcf6b8`, verified all joins (399 decisions = 399 principle citations, 38 RFCs, 1,895 requirement rows, 164 features with 34 passing / 130 failing and 1,575/1,575 active Accepted mapped), backfilled `201-recovery.csv` (`0e75f277`/`9c3f6035`), recorded `D8326-006`/`007`/`009`–`012`, aligned RFC-0013, audited all 26 `2432` ASCII diagrams (24/26 preserved; two RFC-0000 diagrams flagged) and published the [consolidation report and roadmap](../../engineering/357-consolidation-report.md). #357 remains open for `npm run supersession` and independent proof (`F-GOV-001`). |

Phase 6 brings the register to 432 relationships, 607 source selectors and
2,042 artifact actions (up from 430 / 603 / 2,040 after Phases 5 and 7).
All 46 delivery requirements have feature entries. The current
[ledger](../../features.json) has 34 passing and 130 failing groups,
updating `F-SRC-090` (`REQ-SRC-357` replacing `REQ-SRC-255`) and
`F-SEC-450` (`REQ-SEC-474` replacing `REQ-SEC-472`) under `D8326-002` and
adding `F-MCP-001` (`REQ-MCP-001`–`020`, #368, v0.2).
The [evidence guide][baseline] explains how to trace a decision through
requirements and features to each artifact to create, amend or delete.

## Post-consolidation roadmap and quarantine notice

Under `D8326-023`, prior `#357` supersession and governance outputs —
`docs/engineering/357-replacements.csv`, `docs/engineering/357-endpoints.csv`,
`docs/engineering/357-artifacts.csv` and associated merged pull requests `#358`
and `#384` through `#420` — are quarantined for independent audit without
rewriting Git history. Agents halt before treating those CSV maps as
authoritative and route any discrepancy to [#424][424]. Per `D8efc-003`
(superseding `D8326-025` and `D8326-026`), [#357][357] stays open and blocked
by [#424][424] until the unified lifecycle migration retires this plan to
`docs/plans/completed/`.

Post-consolidation governance proceeds in sequence (`D8efc-001` through
`D8efc-004`), using permanent identifiers across every tracked file and remote
artifact (`D8326-024`):

1. **Governance and OpenCode attestation bootstrap (`Part of` [#431][431],
   ahead of `#424`, `#425` and `#426`):** Record `D8efc-001` through
   `D8efc-004` (adding `rationale` and all-or-nothing `superseded_by` columns
   to `docs/decisions.md`), reserve `RFC-0039` (`0039-harness-opencode.md`,
   `REQ-HOC-001` and up) and amend `RFC-0007` (`v1.10`, `REQ-HRN-108` and
   `REQ-HRN-109`) plus `tools/agent-hooks/src/attest/` so OpenCode sessions
   can commit and merge immediately (`D8efc-004`).
2. **[#424][424] and [#425][425] (co-designed first; `#424` blocks `#426` and
   `#357`):** `#424` conducts the bounded audit of quarantined `#357`
   governance records plus Accepted-RFC spot-checks, redesigns the unified
   five-entity lifecycle across Decisions, Principles, Requirements, Features
   and Pull Requests in reviewed RFCs (incorporating `D8efc-001`’s `rationale`
   and all-or-nothing `superseded_by` schema) and extends `npm run check:refs`
   across `D*`/`P*`/`REQ-*`/`F-*` and `rfcs/*.md` `RFI` bans (`D8326-021`–`024`,
   `D8efc-001`, `D8efc-003`). `#425` audits Proposed `RFC-0035` before
   reference use, then standardizes GitHub issue templates, shared local and
   Actions linting, five-harness `issue-writer`, an `issue-preflight` hook RFC
   with GitHub MCP denies and five-harness behavioral evaluations (`D8326-024`,
   `D8efc-003`).
3. **[#426][426] (blocked by `#424`; blocks full `RFC-0039` in `#431`):**
   Unify durable review storage under `docs/engineering/reviews/` (`rfcs/`,
   `compliance/`, `code/`, `docs/`) with shared single-source
   `docs/engineering/reviews/RRR-TEMPLATE.md`, UTC hour/minute `rfc-reviewer`
   filenames (`REV-<NNNN>-<NN>`), `npm run check:reviews` and
   `pr-review-check.ts` path checks, write permissions for all generated agent
   types across all five harnesses with calling-session commit/push ownership,
   pre-review `D*` commits and `#422` Antigravity worker notes (`D8326-021`,
   `D8efc-002`, `D8efc-003`).
4. **Full `RFC-0039` ([#431][431]) and remaining Proposed RFCs (after `#426`):**
   Author and converge `rfcs/0039-harness-opencode.md` (`#431`) and run
   independent `rfc-reviewer` acceptance reviews on the remaining Proposed RFCs
   (`0006`, `0017`–`0020`, `0022`–`0031`, `0033`–`0037`; excluding Rejected
   `0032` and `0038`), persisting review reports under
   `docs/engineering/reviews/rfcs/`, then resume the `v0.0`, `v0.1` and `v0.2`
   implementation queue (`D8efc-003`, `D8efc-004`; `#319` and `#343` stay
   gated on explicit commander authorization).

**Parallel-independent (unblocked):** [#427][427] and
[nobul-tech/aitools#268][aitools268] run alongside the governance sequence
without blocking it: `#427` fixes the verified doc/`RFC-0036` alignments and
three worktree-tooling reliability bugs, while `nobul-tech/aitools#268` aligns
Antigravity delegation docs with `#422`’s attestation checks.

## Plans and waves

Paths start at the viewsesh repository root. Earlier plans preserve
what was known at their stated revision. Recheck current issue state and
merged provisions before treating a prerequisite as satisfied.

| Repository path | Use |
| --- | --- |
| [`docs/plans/357-rfc-consolidation.md`](#phase-handoff) | This eleven-phase program, owners, dependencies and evidence handoffs under #357. |
| [`docs/plans/216-codex-bootstrap.md`](../216-codex-bootstrap.md#wave-1-integration) | Wave 1, Codex integration and separate CLI and Desktop qualification under #216. |
| [`docs/plans/completed/226-65ce-work-plan.md`](226-65ce-work-plan.md#missions) | The #226 mission history. Wave 5F-5a (#204) owns the host, 5F-5b (#205) owns end-to-end tests and 5F-6 (#206) owns packaging. |
| [`docs/plans/completed/rfc-v1.6-minor-findings.md`](rfc-v1.6-minor-findings.md) | Earlier design findings under #227. Verify each against the live clauses. |
| [`docs/engineering/357-baseline.md`][baseline] | Entry point for the source, replacement and impact records under `docs/engineering/357-*`. |
| [`docs/engineering/201-recovery.csv`](../../engineering/201-recovery.csv) | Reviewed proposals, earlier copies, tests and receiving revisions for #201. |
| [`rfcs/README.md`][ranges] | RFC statuses, owner ranges and outstanding reservations, including #220. |
| [`docs/progress.md`](../../progress.md) | Merged work, current tasks and blockers. Read the complete top entry when startup output cuts it. |

## Session 560b reading and instructions

These 29 full-file selections apply to this session and its descendants.
The checkpoint is historical. Use current merged text for the working
revision and evaluate later decisions under [RFC-0000][rfc0].
Local paths and the private source key stay with the session commander.

| Count | Root and selections |
| ---: | --- |
| 1 | aitools `shared/skills/delegate/SKILL.md`. Start here. |
| 3 | Private 2432 checkpoint worktree. The RFC consolidation handoff v3.0, `docs/decisions.md` and `docs/progress.md`. |
| 3 | viewsesh `agents/skills/`. Read `SKILL.md` in `pr-ship`, `tdd` and `verify`. |
| 3 | superpowers `skills/`. Read `SKILL.md` in `subagent-driven-development`, `test-driven-development` and `writing-skills`. |
| 15 | viewsesh `agents/rules/`. Read `app-security.md`, `build.md`, `cli.md`, `exports.md`, `files-logging.md`, `harness.md`, `ingest.md`, `markdown.md`, `provenance.md`, `rfcs.md`, `search.md`, `store.md`, `tests.md`, `ui.md` and `updates.md`. |
| 2 | aitools `shared/rules/delegation.md` and `shared/rules/prompt-turn.md`. |
| 2 | viewsesh `agents/profiles/rfc-writer.md` and `agents/profiles/session-commander.md`. |

Each recipient chooses any additional reading. Follow
[REQ-PRC-122](../../../rfcs/0015-agentic-development.md#delegation-worktrees-progress-and-handoff)
at startup and recovery. Within the same context, reuse complete
material already present. Report each cut and reread smaller ranges
from the source before dependent work. Answer context-only questions
from existing context. Treat sizes as planning measurements.

Follow [delegation and verification](#delegation-and-verification) and
[RFC-0015’s assignment contract](../../../rfcs/0015-agentic-development.md#assignment-contract).
Include the applicable
[trailer block](../../../rfcs/0007-agent-attestation.md#trailers)
and pass the reading set and corrections to every descendant.
Each commander owns authorized delivery through review, CI, recovery
and handback. Serialize integration against the latest reviewed base.
The session commander samples new transcript entries from each active
phase commander every five minutes. Phase commanders check their teams.

From session 8326 (`origin/main` at `29400c66`, #390), per-phase reading
lists targeting `<300K` tokens (planning size under D2432-003) replace
session 560b’s 29-file bundle, and Antigravity’s reactive `send_message`
wakeup replaces 5-minute transcript polling.

[phase1]: https://github.com/nobul-tech/viewsesh/pull/384
[phase2]: https://github.com/nobul-tech/viewsesh/pull/388
[phase3]: https://github.com/nobul-tech/viewsesh/pull/389
[phase4]: https://github.com/nobul-tech/viewsesh/pull/396
[phase5]: https://github.com/nobul-tech/viewsesh/pull/397
[phase6]: https://github.com/nobul-tech/viewsesh/pull/404
[phase7]: https://github.com/nobul-tech/viewsesh/pull/398
[phase8]: https://github.com/nobul-tech/viewsesh/pull/407
[phase9]: https://github.com/nobul-tech/viewsesh/pull/406
[phase10]: https://github.com/nobul-tech/viewsesh/pull/408
[hooks]: ../../engineering/357-baseline.md#hook-allocations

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
- Corrected six obsolete references in the [feature list](../../features.json)
  and linked five previously unmapped Accepted requirements. Two new
  failing groups and 22 changes from passing to failing leave 34 passing
  and 113 failing. Preserve the evidence for each tested clause while
  the rest of the feature awaits proof. The independent operational
  audit in #172 remains open.

## Next owners and acceptance criteria

### Phase 2 acceptance cases

These cases compare the text and records at `c53166dc` with the intended
v0.0 contract. See [the Phase 2 results](#changes-after-the-baseline).
Mission 65ce-29-A identified the conflict in [#195][195]. Its prerequisite
[#256](https://github.com/nobul-tech/viewsesh/pull/256) merged as
`20b763f1`. Review the [RFC process][rfc0] separately from its
implementation tests.

| Case | Expected | Observed at the base |
| --- | --- | --- |
| REQ-GOV-001, REQ-PRC-012 | Retain Proposed status after merge until acceptance takes effect. After two design rounds, record unresolved blockers and ask the commander for a ruling. | Fails. RFC-0000 says merging accepts it. RFC-0017 and 0023 remain Proposed. |
| REQ-GOV-002 to 004 | Apply the latest adoption only to the overlap. Hold disputed clauses for a ruling. Give a changed Accepted obligation a fresh ID. Keep the ID for an environment-only retag and list it in the version entry. | Partial. RFC-0000 v1.1 preserves the retag but limits amendments to a new RFC or a status change. |
| REQ-GOV-005 to 010 | Traverse REQ-BLD-065 and 096 to all seven direct successors. Follow D65ce-078 to Df9cf-049 without discarding #167’s history. For each path identify artifact, action, owner and proof. | Fails. The relationship map (`docs/engineering/357-replacements.csv`) lists the successors but the area map (`docs/engineering/357-impact.csv`) groups actions by subject. |
| REQ-GOV-011 to 015 | Reject missing survivors, a stale feature link, conflicting targets, a cycle or stale output. Give the owner a repair and retest. | Fails as a specification. RFC-0000 defines no checked replacement index. [#357][357] retains implementation and independent verification. |
| REQ-BLD-037 to 042 | Reject dangling, duplicate and out-of-range IDs. List untested Accepted rows. Fail missing tests on Implemented RFCs or passing features. | The trace tests (`tools/trace/test/trace.test.ts`) pass. RFC-0000 still says every untested Accepted row fails. |
| REQ-BLD-138, 139 and 201 | Require proof of both kinds for a property tested in its real environment. | The [feature tests](../../../tools/features/test/features-check.test.ts) reject missing kinds. They skip superseded rows, leaving stale membership to a separate check. |
| REQ-HEN-002 and 008 to 010 | Keep a release review alongside a named test and hold Proposed work outside Accepted coverage. | The [recovered checker](#phase-7-coverage-proposal-for-v01) rejected both a review for a Proposed requirement and a release gate beside a test. [#273][273] covers enrollment before v0.1. |

### Phase 3 acceptance cases

Inspect the obligations and test plans against the following cases.
The observations refer to `275a7ba8`, before the amendments. These are
document checks. Execution and proof have separate owners.

| Case | Expected result | Gap at the base |
| --- | --- | --- |
| REQ-PRC-018, 020, 103 | Keep active worktrees, preserve the full reading selection and move only the offline counts to engineering-status. | All three rows still contain the earlier rules. RFC-0015 v1.8 explains the corrections in prose. |
| REQ-PRC-009, 013, 014, 017, 023 | An interrupted parent checks every child and the actual outputs, then restores ownership through independent review, CI, squash and any failed platform job. | The handback row addresses vague returns. It lacks the interrupted roster and missing-proof cases of #342. |
| REQ-DLV-005, 013, 015, 020 to 023, 030 | Distinguish creation, omission, blank titles and failed checks. Stop on an unmerged prerequisite. Require separate proof of native reach and denial. | #347 specifies titles. #314 still lacks edit-mode proof. #310 needs distinct Antigravity cases. |
| REQ-DLV-041, 051, 052, 060 to 062, 080 | Require verified archival, apply the two additional done tests only to classification, assign rollout by artifact and keep deadlines for gates and security. | The proposal rejects ancestry evidence outright, still requires ordinary dates and lacks the environment evidence and auditor steps in #236. |
| REQ-DLV-070 to 075 | Keep paid calls inactive without authority. Reject forks before privileged work and skip on missing prices. | The proposal omits the read-only authorization job and still suggests a hard monthly ceiling. |
| REQ-HRN-023, 102, 105 | After a clean PR with a title-only squash, compare all distinct source attestations and recover without rewriting history. | #388 restored #304’s source evidence. #385 still needs the native mobile comparison and loss-point investigation. |
| REQ-BLD-128, 210 to 219 | A read-only token preserves the report with no comment attempt. Stop an unverified protected run before tests start. | #387 needs the same-repository case. #333 covers leak detection and #339 explicit macOS runs. #244 and #329 remain open. |

### Phase 3 results and ownership

The RFCs specify tests and recovery for the document cases.

- [RFC-0015](../../../rfcs/0015-agentic-development.md#verification)
  covers assignment, verification and handback.
- [RFC-0007](../../../rfcs/0007-agent-attestation.md#confirming-the-body)
  covers squash checks and recovery.
- [RFC-0016](../../../rfcs/0016-change-delivery-lifecycle.md#definition-of-done)
  covers delivery. Track acceptance, implementation and proof separately.

Preserve the [four original maps](../../engineering/357-baseline.md#reading-the-extended-maps)
at their cited revisions. For active obligations, follow the
retired `docs/engineering/357-replacements.csv` under the
[source record rules][records].
Check the changed and retained clauses against the current
[feature list](../../features.json) and
`docs/engineering/357-artifacts.csv`.
Use `09b91754` for the three RFC-0015 successors below.

| Relationship | Original → active | What survives |
| --- | --- | --- |
| R422 | REQ-PRC-018 → REQ-PRC-121 | Dedicated worktrees, collision stops and archival. Verified completion replaces session-end waiting. |
| R423 | REQ-PRC-020 → REQ-PRC-122 | Full selections and recovery. Sizes guide planning. |
| R424 | REQ-PRC-103 → REQ-PRC-123 | The local snapshot, one-day threshold and recovery. Only the startup counts move to `engineering-status`. |

Check the `Record basis` of each requirement row
(`docs/engineering/357-requirements.csv`).
Revision `59c6d1d0` first specified REQ-PRC-124 to 132. At #384, 28 of
38 delivery rows lacked a feature. RFC-0016 v1.4 withdrew REQ-DLV-052
under D65ce-048, leaving 27. Include the nine delivery requirements
recorded at `845bfc86` (REQ-DLV-053 to 056, 063, 064, 076, 081 and
082). REQ-DLV-053 specifies a new weekly queue report. The withdrawn
due-date proposal has no successor.

Session commander 560b accepted v1.4 on 19 December 2026 at 16:11 UTC
(D0ea4-001). R425 adds the P12 citation and R426 updates P18’s
delivery status. Follow A2023 to A2040 for the affected paths.
All 46 active rows are registered. The 36 newly
mapped rows in F-DLV-005, 020, 030, 040, 050, 054, 060, 070 and 080
remain unproved. The other ten retain separate parser, preflight and
edit-mode evidence. Apply the current feature list to the dated
RFC-0016 proposal groups. Acceptance leaves rollout, the initial
operational audit and paid activation outstanding.

| 65ce-12 owner | Verified contribution | Disposition and next action |
| --- | --- | --- |
| 1, RFCs | #255 (`22a4c63e`) delivered v1.2 and sibling amendments. The local `8fc91c46` includes later compliance fixes than remote `039dd581`. | Keep both refs under D2882-006. Compare every unique change against its receiving revision before considering retirement. D0ea4-001 resolves the #236 acceptance check. |
| 2, parser | #341 (`ccad3541`) recovered `45d0015a` with corrections. #347 (`90fb54c3`) specified the title distinction. | Retain passing F-DLV-001, 003 and 010 for their tested scope. F-DLV-015 awaits the edit command and native proof under #314. #340 covers a misleading diagnostic. |
| 3, dependencies | `9501702c` and `d185d2f8` contain tests. `aed29f1c` checks the actual merged flag. | Preserve the unmerged work. Under #200 the CI owner must exercise open, closed-unmerged, missing and inaccessible prerequisites and verify no merge, then retest with a merged dependency. |
| 4, advisory review | Remote `388d2a7b` and local `03459533` retain the workflow and reporting corrections. | Keep both. #318 covers the model variable and cost example. Phase 4 owns policy under #343 and workflow checks under #313. #319 requires separate approval and live proof. |
| 5, PR hook | The worktree at `afb2c598` also holds an untracked `tools/agent-hooks/test/pr-preflight.test.ts`. | Preserve the file and order (D2882-041). #349 fixed one scanner case. #348 remains separate. Phase 8 takes the cases under #309, #310 and #314, including proof of reach before enforcement. |
| 6, shipping | `6972b196` holds the unmerged guide, skill, template and review fixes. | Preserve the branch. Phase 10 reconciles the guide and prompts under #316. #317 needs raw template and guide checks. |

The 65ce-16 investigation and #172 inform the
[audit design](../../../rfcs/0016-change-delivery-lifecycle.md#independent-audit).
The first operational pass remains open. The evaluation owner takes
the nested launch, missing proof and author-swap controls in #342 and
issue #344. A parent interruption requires roster recovery. For the separate
issue #218 case, classify cancellation of the outer CI job independently
of child timeouts. Preserve partial results and test retry and repeated
overrun escalation against the recovered HCC-005 proposal
(`34f37b3e`, RFC-0018 line 108). Keep the #201 transfer record intact.

### CI and protection handoff for v0.0

The RFC-0008 owner takes the following cases. Each requires separate
execution evidence on the affected revision.

| Requirement and issue | Setup, expected effect and recovery |
| --- | --- |
| REQ-BLD-043, 128, #387 | In an offline fake transport supply a same-repository PR and an explicitly read-only synthetic token. Assert the complete red and green summary and zero comment requests. Retain no-token, fork, authorized write, API refusal and failed summary controls. On mismatch fix capability handling and repeat. Keep `pr.yml` read-only. The earlier audit observed no external write. |
| REQ-BLD-111, #282 | Check the PR’s own commits, including a branch merge with missing trailers, separately from the actual squash and push actor. Block invalid source commits and repeat the range check. |
| REQ-BLD-210 to 218, #244 and #330 | Compare the exact outgoing revision with the local check and CI jobs. #333 (`32ea3650`) isolates test homes, strips Git variables and detects watched additions. Separate CI steps leave the full leak comparison open. Reproduce the live pre-push environment under #276. Track temporary exemptions under #253 and existing home files under #300. |
| REQ-BLD-219, #329 | Use a disposable repository and descendants to test creation, edits, deletion, directory entries and transient attempts. Require prevention and independent observation. Stop on unverified protection, name the affected paths safely, isolate the writer and retest. #339 (`d92ec227`) covers explicit macOS runs. Ordinary tests, historical replays (#246), Windows and Linux need independent proof. |

Retain the [per-item checks](../../../rfcs/README.md#rulings-awaiting-review)
for #275. The missing launch, isolation, object-format and scheduling
proofs under #176 remain separate. #220 still requires both #200 and
issue #201 to release their own reservations. Preserve each dependency link
until its particular condition has merged evidence.

### Governance and delivery, v0.0

1. [RFC-0000][rfc0] incorporates the process amendments in [#195][195].
   [Its test plan][tests] specifies the full and partial replacements,
   checked index and failure cases. The process stays Accepted.
   Adding F-GOV-001 brings the ledger to 34 passing and 114 failing.
   Keep it failing until the checker and its independent proof land
   in [#357][357].
2. The delivery owner follows the actions
   (`docs/engineering/357-artifacts.csv`) under RFC-0016
   and #200. Verify each relationship, surviving clause,
   branch and dependency before changing its status. Coordinate the exact
   action IDs with the affected owners, including shared artifacts,
   active work and generated copies. Keep verified and planned steps
   separate. Confirm rollout and retirement on the affected surface
   before closing a path.
3. The #357 implementation owner supplies the generator and offline
   comparison. Reproduce each invalid case independently, including
   stale feature links ignored by the current missing-test check.
   Before relying on the result, the Phase 11 reviewer compares the
   effective obligations with the sources and follows the paths in both
   directions. Carry unproved work in failing features and issues.
4. The evaluation owner defines how to classify evidence and compare
   work regardless of authorship in #344. Measure cost, rework and
   effectiveness before simplifying governance. Under #172, apply the
   independent auditor’s role and evidence criteria. Keep F-HRN-238
   passing pending that audit (D65ce-044).
5. Under #200, verify each remaining delivery implementation before
   claiming it. RFC-0016 v1.4 resolves the specification review under
   #236. Preserve both copies of the older RFC-0016 branch
   until transfer of the full work is verified under D2882-006.
6. Under #343, specify shared API policy, skill adoption by reference and
   spending controls. #318 covers model and estimate wording. #313 needs
   workflow and advisory-status tests, #315 needs the ready-for-review
   transition and #319 needs separately authorized live proof. Keep new
   paid execution inactive pending that approval.

### Phase 7 coverage proposal for v0.1

[RFC-0017][hen] and RFC-0023 remain Proposed. The Phase 7 owner should
review this amendment to REQ-HEN-008 to 010 under F-HEN-001. [#201][201]
covers the harness RFCs, evaluation launches and generated matrix.
[#273][273] extends coverage to every Accepted RFC before v0.1.
The [RFC process][rfc0] governs proof regardless of enrollment.

In the 65ce matrix at `73f83565`, `agents/requirement-checks.json`
declares a review of REQ-HEN-002 while its RFC is Proposed. Session b518
reproduced the rejection in an isolated copy. Simulating Accepted status
cleared that error. Adding the release gate from REQ-HEN-010’s test plan
then failed REQ-HEN-009 because a named test existed. The experiment
tested declarations. The actual release gate remains unproved.

Use `checks` for a fallback only when an active Accepted requirement in
scope lacks a named test. Retain the [existing kinds and fields][hen]
(`id`, `kind`, `ref` and `reason`). Record independently required reviews
and release gates in a separate `obligations` list keyed by ID, kind and
reference. Recheck their references and outcomes after any fallback
change. A supplementary obligation alone leaves coverage open. Keep
planned checks outside both active lists.

| Transition or case | Expected coverage result and action |
| --- | --- |
| Proposed, including REQ-HEN-002 | Keep the review in the test plan. Reject a live declaration. The owner removes it and retests without changing the actual RFC status. At acceptance, register the required review and verify coverage separately. |
| Accepted, active and in scope | A named test, a valid fallback or membership in a failing feature accounts for the row. If none applies, fail and have the author supply one in the same change. The separate feature and proof rules still apply. |
| First named test | Reject a stale fallback. Remove it and rerun the check, retaining and rechecking each independent gate. Confirm the test’s subject, tags and result separately. |
| REQ-HEN-010 with both obligations | While Proposed, plan the release review. After acceptance, allow the named unit test alongside the supplementary release gate. Reject the same pair if the gate is a fallback. A missing or failed required gate holds release until the release owner repairs and reruns it. |
| Implemented RFC or passing feature | Require passing tests of the right kinds for each active row, even for a passing feature of a Proposed RFC. Retain applicable gates. A fallback or failing feature cannot clear a missing-test failure. The owner restores proof or corrects the status and reruns both checks. |
| Partial or full replacement | Trace all active survivors, including every split target. Retire declarations only for fully displaced obligations. Reject stale references, remap each active clause and rerun. |
| Invalid input | Reject missing or repeated scope numbers, unknown or out-of-scope IDs, duplicate declarations, missing fields, unknown kinds or probes and unresolved workflow jobs, reviews or gates. Identify the entry and reason. The owner repairs the reference, list or file and repeats validation. |

The [initial scope][hen] covers 0005, 0007, 0014, 0015, 0017 to 0020 and
0023. Retain 0023 despite its omission from #273 and the older branch.
At `c53166dc`, only Codex has a harness file. The coverage file and
RFC-0018 to 0020 are absent.

1. Show pending enrollment separately. Under #201, introduce each
   missing RFC with its harness file, checks and scope entry.
2. Reject a missing file named in the effective list. The owner restores
   it or corrects the list, records any remaining gap and retests.
3. Add one RFC at a time with the checks or failing features its
   untested Accepted requirements need. At release review the session
   commander checks every Accepted and Implemented RFC against the list,
   holds v0.1 for omissions and repeats the review after restoring them.

### Shared harness and hook engineering

- **v0.0.** [#354][354] owns the shared architecture, both context hooks
  for all four harnesses, the dedicated writer, generation, inventory,
  native integration and independent trials. Use the approved
  [allocations](../../engineering/357-baseline.md#hook-allocations) in the
  [register][ranges]. Recheck availability before defining rows. #355
  owns field parity and native effects. Confirm each sender, including
  #190’s Claude Code event capture. Recheck sign-in separately. The #151
  probe at `257a7795` failed on ingest guidance.
- **v0.0.** Under #356, restore both `tools/` guides and test presence and
  receipt. Until then, use the root guide and applicable rules. #258
  covers profile growth and #334 covers complete recovery. Keep every
  selected body even where the old budget guidance suggests trimming.
  #383 tracks missing file sizes across profile layers and a test of
  the full report against an independent snapshot (REQ-HRN-253).
  Align REQ-HRN-245, 246 and 254 with D2432-003 and REQ-PRC-122,
  which replaced REQ-PRC-020 (R423).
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
| v0.0 | #226 keeps the earlier work plan. Use the updated #314, #252 and #258 scope alongside that history. #174 adds the offline source and link checks. See [dependency changes](#changes-after-the-baseline). |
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
- The initial queue scan found #174 and #225 still linked to closed #173.
  Check #275’s textual dependency against actual merged provisions.
  Keep active links until each prerequisite has evidence. The scan also
  found four milestone issues without types (#290, #305, #306 and #312).
  The standing status issue #147 lacks both a type and a milestone.
- Retain the unmerged dependency, advisory review, PR hook and shipping
  work, including the untracked PR-hook test. The earlier isolation,
  preflight and shared-template slices delivered in #333, #341 and #326
  leave separate work outstanding. Preserve the previous RFC-0016 refs
  until all material, beyond a matching tree alone, is accounted for.
- At the snapshot, seven PRs were open. #293 covered desktop folder
  intake (`92bef5b8`), #304 renderer ranges (`ebd39f4e`). #320 updated
  Vite, #351 Biome, #352 Playwright and axe-core, #353
  GitHub CLI and #359 npm. The original plan called for refreshing
  overlapping lock and pin files and verifying each reviewed head before
  merge. Those PRs were separate from the documentation change.

### Changes after the baseline

The 19 December [queue][queue] check confirmed these changes.

- [#332](https://github.com/nobul-tech/viewsesh/pull/332) closed #173,
  clearing that dependency for #174 and #225. The online checks and
  archives in #225 still depend on the offline checks in #174.
- [#389][phase3] supplied the auditor design that #200 needed.
  The first operational audit remains open under #172.
- #290 (packaged app tests) and #306 (bundled documents) now have type
  Task. #305 (ingest job ownership) and #312 (update test timing) now
  have type Bug. All four issues remain open.

All seven PRs open at `21dbd5fc` had merged by `c53166dc`.
[#293](https://github.com/nobul-tech/viewsesh/pull/293) (`2ffb6410`)
delivered folder intake. Check #263 and #305 on that code before
changing dependencies. The worker, runner and live checks remain open
under #204 and #205.
[#304](https://github.com/nobul-tech/viewsesh/pull/304) (`9c4c7b42`)
delivered renderer ranges. [#385][385] tracks its title-only squash
and v0.0 recovery. The number of active requirements with named tests rose
from 926 to 937. The feature ledger stayed unchanged between #384
and `c53166dc`.

The five pin updates reached `main` separately. Recheck the pins and
lockfile before crediting the gate evidence in #376.

| PR | Squash | Updated pin |
| --- | --- | --- |
| #320 | `9527d34e` | Vite 8.3.8 |
| #351 | `903363c7` | Biome 2.6.8 |
| #352 | `aac475ef` | Playwright 1.65.1 and axe-core 4.14.1 |
| #353 | `9029f847` | GitHub CLI 2.108.0 |
| #359 | `c53166dc` | npm 12.2.3 |

Mission 65ce-12-4’s unmerged `388d2a7b` holds the advisory workflow,
runner, named REQ-DLV-070 to 075 tests and Anthropic skill evaluation.
Preserve that work. Reconcile its opt-in switch, separate authorization
job and configurable model with RFC-0016 v1.4 under #318.
Recheck the skill against D2882-010 under #343. The tests on that branch
leave trusted execution unproved (#319).

The [extended maps](../../engineering/357-baseline.md#reading-the-extended-maps)
keep the original observations. Phase 2 checked the following changes
against those records. Each row credits only the artifacts named here.
After merge, confirm the receiving revision in the
[progress log](../../progress.md) before crediting downstream work.

| Action IDs | Phase 2 evidence | Still open |
| --- | --- | --- |
| A0110–0112, A0143–0144, A1954–1957, A1964 | RFC-0000 v1.2 specifies the acceptance, amendment and trace results above. The older homes point to it. Existing requirement rows and versions remain intact. | Behavioral proof, including the two-round escalation, belongs to #372. |
| A0114–0117, A0161, A0163–0165 | The writer, RFC rule, generated copies, register and template cover revisions, retags and source links. The environment exception in A0113 was already present. | #178 covers retagging actual external subjects. #354 retains receiver qualification. |
| A0118–0127, A0138–0139, A0148, A0154, A0158, A0162 | RFC-0000 defines precedence, impact and evidence stages. The replacement map retains all 47 direct RFC links including intermediate targets. This plan and F-GOV-001 track remaining proof. | #357 still needs the checker, rejection cases and independent proof. Hold claims that depend on the eight unknown adoption dates. |
| A0147, A0157, A1958–1963 | Regeneration keeps all active IDs, lists the untested Accepted rows and refreshes the summary, profile measurements, rule text and both principle copies. | #348 still covers a scanner defect. #383 tracks incomplete profile reports. |
| A0453, A0813, A0891, A1900 | This plan records the five pin updates, issue dependencies, unmerged advisory work and partial delivery of folder intake. | The owners still need gate evidence (#376), authorized API proof (#319) and host checks (#204, #205). |
| A1965–1974, A1977, A1979–1980 | The conduct RFC records the limited changes and remaining obligations. The research index, coverage proposal and recovery evidence identify current and earlier sources. | #200, #201 and #354 retain the formal replacements, enrollment and runtime checks. |
| A1898, A1907, A1975–1976, A1978 | Four failing groups now link the folder-intake tests, which added the first named tests for eleven IDs. F-UI-002 adds renderer examples for previously tested IDs. | #204 and #205 retain live host and end-to-end checks. All prior feature statuses remain unchanged. |

The impact review covered 35 areas. Of 22 actions without requirement
IDs, 17 await individual requirements for API policy (#343) or
inventory (#354). Five document a historical or user-specific limit.
Some Proposed rows have no feature pending acceptance. Follow the
specific owner and repair in `docs/engineering/357-artifacts.csv`. Recheck
every path, including empty cells and new work, before reporting closure.

Use the [recovered proposals][recovery] and [seven rulings][rulings]
for #201 and #275. Keep all three tips in place. Reconcile each
receiving revision with its reviewed source and earlier tests. Phase 7
owns shared obligations and Phase 9 the native ones. The extra pending
replacement of REQ-HRN-202 by 161 would change deny examples, matchers
and handling of an unsupported form. Keep the Accepted checks pending
adoption. Include that pair in Phase 11’s transfer review.

Under #361, Phase 6 should narrow the open-ended allocation in
[Proposed RFC-0006](../../../rfcs/0006-exports-and-bates-numbering.md#productions)
to REQ-EXP-100 through 199. RFC-0009 owns 200 through 299. The
[register][ranges] already separates the two. No definition overlaps.

Under #201, Phase 7 should correct
[RFC-0014’s range description](../../../rfcs/0014-harness-evaluation.md#requirements).
Include REQ-HRN-310 and keep 153 through 169 reserved for recovery.
Verify the relevant #176 prerequisites and remaining numbers before
allocating installation and heartbeat checks.

[#386](https://github.com/nobul-tech/viewsesh/issues/386) tracks the
v0.1 release tool’s `assets` map and the updater’s `files` array. Phase 4
and Phase 6 share the manifest contract. Verify the same signed bytes
through both paths before claiming compatibility.

[#387](https://github.com/nobul-tech/viewsesh/issues/387) covers an
offline v0.0 test with a read-only token on a same-repository PR.
At `c53166dc`, the [`red-first` job][red-first] passes no token to its
test step. The [CI handoff](#ci-and-protection-handoff-for-v00)
specifies the read-only case for the RFC-0008 owner (REQ-BLD-128).

## Delegation and verification

Use F-PRC-018 (REQ-PRC-019, 023 to 025, 121, 122 and 124 to 132),
F-PRC-009 (REQ-PRC-009 to 014 and 026) and F-PRC-095 (REQ-PRC-095
to 101).
Apply [P16, P19 and P22](../../design-principles.md#agents-and-documentation)
at every level. The commander specified these steps for this consolidation.

1. Pass on the [session reading set](#session-560b-reading-and-instructions).
   Resolve conflicts in order of authority, starting with the user,
   followed by the repository, aitools and superpowers. Apply adopted
   decisions to planned work even while implementation is pending.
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
4. Follow the [session monitoring instructions](#session-560b-reading-and-instructions).
   Phase commanders rotate their sample of team records.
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
[201]: https://github.com/nobul-tech/viewsesh/issues/201
[273]: https://github.com/nobul-tech/viewsesh/issues/273
[354]: https://github.com/nobul-tech/viewsesh/issues/354
[385]: https://github.com/nobul-tech/viewsesh/issues/385
[424]: https://github.com/nobul-tech/viewsesh/issues/424
[425]: https://github.com/nobul-tech/viewsesh/issues/425
[426]: https://github.com/nobul-tech/viewsesh/issues/426
[427]: https://github.com/nobul-tech/viewsesh/issues/427
[431]: https://github.com/nobul-tech/viewsesh/issues/431
[aitools268]: https://github.com/nobul-tech/aitools/issues/268
[red-first]: ../../../.github/workflows/pr.yml
[queue]: https://github.com/nobul-tech/viewsesh/issues
[base]: https://github.com/nobul-tech/viewsesh/commit/21dbd5fcace2dd241158a8dbe2e61ba8bdf00630d4419e23d1326e051b461cd6
[baseline]: ../../engineering/357-baseline.md
[plans]: ../../../rfcs/0015-agentic-development.md#work-queue-progress-citations-and-plans
[rfc0]: ../../../rfcs/0000-rfc-process.md
[records]: ../../../rfcs/0000-rfc-process.md#source-records
[tests]: ../../../rfcs/0000-rfc-process.md#test-plan
[ranges]: ../../../rfcs/README.md#requirement-id-ranges
[hen]: ../../../rfcs/0017-harness-engineering.md#coverage-check
[recovery]: ../../../rfcs/README.md#harness-recovery-for-201
[rulings]: ../../../rfcs/README.md#rulings-awaiting-review
[delivery]: ../../../AGENTS.md#process-for-every-task
