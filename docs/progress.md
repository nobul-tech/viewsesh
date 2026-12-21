# Progress log

This log records what each session finished, what comes next and what
blocks progress. [docs/AGENTS.md](AGENTS.md) defines the entry format,
order and timing.

## 2026-12-21: session efcf58c7 (Antigravity, 8326)

Phases 4 to 11 consolidated repository services, product architecture and
capabilities, shared and native harnesses, individual hook specifications,
agent-facing engineering artifacts and independent repository-wide
reconciliation through `2efcf6b8`.

- **Done:**
  - [#396](https://github.com/nobul-tech/viewsesh/pull/396) (`26028c4a`,
    Phase 4 `M8326-001-repository-services`) revised
    [RFC-0008](../rfcs/0008-repository-build-release.md) (v1.35)
    with `REQ-BLD-220` to `229` (repository naming, generated inventory,
    separate `--audit` envelope, `inventoryRefs` join check, `historyRefs`
    validation and missing-owner stop/routing for
    [#354](https://github.com/nobul-tech/viewsesh/issues/354)) and
    `REQ-BLD-230` (canonical [RFC-0010](../rfcs/0010-updates.md)
    `files`-array manifest contract and verified synthetic Ed25519 test
    vector for [#386](https://github.com/nobul-tech/viewsesh/issues/386)).
    Added `REQ-BLD-231` to `233` (superseding `REQ-BLD-190`, `191`, `194`
    for [#186](https://github.com/nobul-tech/viewsesh/issues/186),
    [#291](https://github.com/nobul-tech/viewsesh/issues/291) and
    [#292](https://github.com/nobul-tech/viewsesh/issues/292)), preserved
    the `2432` Git-isolation diagram and reconciled delivered pins and CI
    handoffs.
  - Revised [RFC-0021](../rfcs/0021-developer-experience-and-releases.md)
    (v1.4) for #386, Vite `8.3.8` and Proposed RFC-0022, and authored
    Proposed [RFC-0022](../rfcs/0022-api-policy-and-budgets.md) (v1.0,
    `REQ-API-001` to `043` for
    [#343](https://github.com/nobul-tech/viewsesh/issues/343)).
  - Relayed [RFC-0004](../rfcs/0004-threat-model.md) threat clauses
    (`T13`, `T16`, `T21`, `T26`, `T27`) to Phase 5, locked `inventoryRefs`
    join keys with Phase 7, updated
    [the consolidation plan](plans/357-rfc-consolidation.md) (v1.4) and
    recorded [#390](https://github.com/nobul-tech/viewsesh/pull/390)'s
    squash SHA (`29400c66`).
  - [#397](https://github.com/nobul-tech/viewsesh/pull/397) (`3a14a95d`,
    Phase 5 `M8326-002-product-architecture`) consolidated
    [RFC-0001](../rfcs/0001-architecture.md) (v1.21),
    [RFC-0002](../rfcs/0002-data-model-provenance-dedup.md) (v1.18),
    [RFC-0003](../rfcs/0003-ingest-adapters.md) (v1.8, adding `REQ-ING-041`
    superseding `REQ-ING-021` under `Df9cf-049`),
    [RFC-0004](../rfcs/0004-threat-model.md) (v1.28, integrating Phase 4's
    threat clauses), [RFC-0013](../rfcs/0013-application-files-and-logging.md)
    (v1.8) and [methodology.md](methodology.md) (v0.15). It recorded
    commander decisions `D8326-001` through `D8326-005` in
    [decisions.md](decisions.md) and
    [design-principles.md](design-principles.md) (v1.59) and updated
    [the consolidation plan](plans/357-rfc-consolidation.md) (v1.5).
  - [#398](https://github.com/nobul-tech/viewsesh/pull/398) (`0e75f277`,
    Phase 7 `M8326-004-shared-harness`) consolidated
    [RFC-0005](../rfcs/0005-agent-harness.md) (v1.27, `REQ-HRN-171` to
    `178`, folding `170` into `172`),
    [RFC-0014](../rfcs/0014-harness-evaluation.md) (v1.11, `REQ-HRN-153`
    and `156` to `165`) and Proposed
    [RFC-0017](../rfcs/0017-harness-engineering.md) (v1.6, `REQ-HEN-001`
    to `022`, settling `REQ-HEN-008` to `010` coverage and locking
    `inventoryRefs` join keys with Phase 4). It applied `D8326-004` across
    eleven typed supplemental docs under `docs/engineering/rfcs/` with
    zero profile budget bumps, added failing feature groups `F-HRN-170`,
    `F-HRN-173`, `F-HRN-153` and `F-HEN-013`, updated
    [the consolidation plan](plans/357-rfc-consolidation.md) (v1.6) and
    repaired [harness-parity.md](engineering/harness-parity.md)'s link to
    RFC-0017's `#artifact-categories` anchor.
  - [#404](https://github.com/nobul-tech/viewsesh/pull/404) (`159d1ddf`,
    Phase 6 `M8326-003-product-capabilities`) consolidated Proposed
    [RFC-0006](../rfcs/0006-exports-and-bates-numbering.md) (v1.3,
    `REQ-EXP-100` to `199`, #361),
    [RFC-0009](../rfcs/0009-session-exports.md) (v1.11, #380),
    [RFC-0010](../rfcs/0010-updates.md) (v1.11, #386 aligned with
    RFC-0008 v1.35 `EX-0008-01`),
    [RFC-0011](../rfcs/0011-user-interface.md) (v1.9) and
    [RFC-0012](../rfcs/0012-search.md) (v1.21, applying `D8326-002` with
    `REQ-SRC-357` and `REQ-SEC-474` and archiving `v1.0` to `v1.18` in
    [0012-search-history.md](engineering/rfcs/0012-search-history.md)), and
    authored Proposed [RFC-0037](../rfcs/0037-mcp-server.md) (v1.0,
    `REQ-MCP-001` to `020`, #368). It updated `rfcs/README.md`,
    `docs/features.json` (`F-SRC-090`, `F-SEC-450`, `F-MCP-001`), the `357`
    CSV maps and [the consolidation plan](plans/357-rfc-consolidation.md)
    (v1.7).
  - [#405](https://github.com/nobul-tech/viewsesh/pull/405) (`ae1e2e63`,
    mission `M8326-013-handoff-audit-and-retire`) audited all three stale
    files in `.aitools/channel/handoffs/` (110 items: 52 implemented, 39
    tracked, 11 superseded, 8 missed), filed
    [#399](https://github.com/nobul-tech/viewsesh/issues/399) through
    [#403](https://github.com/nobul-tech/viewsesh/issues/403), posted recovery
    notes on [#201](https://github.com/nobul-tech/viewsesh/issues/201) and
    [#204](https://github.com/nobul-tech/viewsesh/issues/204), archived the
    untracked local files to `.aitools/channel/handoffs-archived-2026-12-21/`
    and recorded `D8326-008` in [decisions.md](decisions.md) and
    [design-principles.md](design-principles.md) (v1.60).
  - [#406](https://github.com/nobul-tech/viewsesh/pull/406) (`9c3f6035`,
    Phase 9 `M8326-006-native-harnesses`) recovered Proposed
    [RFC-0018](../rfcs/0018-harness-claude-code.md) (v1.1, `REQ-HCC-001` to
    `007`), Proposed [RFC-0019](../rfcs/0019-harness-cursor-agent-cli.md)
    (v1.1, `REQ-HCU-001` to `016`), Proposed
    [RFC-0020](../rfcs/0020-harness-antigravity.md) (v1.1, `REQ-HAG-001` to
    `010`) and reconciled Proposed
    [RFC-0023](../rfcs/0023-harness-codex.md) (v1.9, `REQ-HCD-001` to `026`)
    with four `D8326-004` companion docs, aligning Phase 7 RFC-0017 v1.6
    categories, `0`/`1`/`many` allow-list transport, quota/timeout
    precedence, Phase 8 twelve-hook shims and
    [#275](https://github.com/nobul-tech/viewsesh/issues/275) items. It
    updated `rfcs/README.md`, generated summaries and traceability, and
    [the consolidation plan](plans/357-rfc-consolidation.md) (v1.8).
  - [#407](https://github.com/nobul-tech/viewsesh/pull/407) (`dc0a9062`,
    Phase 8 `M8326-005-hook-specifications`) authored all twelve Proposed
    individual hook RFCs ([RFC-0024](../rfcs/0024-hook-required-context.md)
    through [RFC-0035](../rfcs/0035-hook-pr-preflight.md),
    `REQ-HOK-001` to `599`) and twelve `D8326-004` diagram supplements under
    `docs/engineering/rfcs/`, codified `D8326-009` pointer-only hook output
    and preserved `RFI 2432-10`, `RFI 2432-11` and #375 under `REQ-PRC-017`.
    It registered `0024` to `0035` in `rfcs/README.md`, refreshed generated
    summaries and traceability, and updated
    [the consolidation plan](plans/357-rfc-consolidation.md) (v1.9).
  - [#408](https://github.com/nobul-tech/viewsesh/pull/408) (`2efcf6b8`,
    Phase 10 `M8326-007-agent-artifacts`) reconciled root and directory
    guides (restoring #356 `tools/AGENTS.md` and `tools/CLAUDE.md`),
    `.github/PULL_REQUEST_TEMPLATE.md` (`6972b196`, `## Environment evidence`),
    ten area rules (including Phase 5/6 deferred updates), all eight context
    profiles (adding `hook-writer.md`), all five saved prompts (adding
    `hook-writer.md` with the `2432` ASCII diagram) and all five repository
    skills (adding `hook-writer` and `viewsesh-api` for #343). It
    regenerated synced outputs via `npm run agents:sync` and updated
    [the consolidation plan](plans/357-rfc-consolidation.md) (v1.10).
  - Phase 11 (`M8326-008-independent-reconciliation`) audited Phases 1 to 10
    against `2efcf6b8`, backfilled
    [201-recovery.csv](engineering/201-recovery.csv) (`0e75f277`/`9c3f6035`),
    recorded `D8326-006`, `D8326-007` and `D8326-009` through `D8326-012` in
    [decisions.md](decisions.md) (v1.68) and
    [design-principles.md](design-principles.md) (v1.61), registered queued
    RFC-0038 (`REQ-TDD-001` to `049`) in `rfcs/README.md`, aligned RFC-0013
    with Phase 6 (`159d1ddf`), audited all 26 `2432` ASCII diagrams (24/26
    preserved; two RFC-0000 diagrams flagged) and published
    [357-consolidation-report.md](engineering/357-consolidation-report.md).
  - Mission `M8326-011-rfc0036-reader-v2` amended Proposed
    [RFC-0036](../rfcs/0036-rfc-reader.md) (v1.1, `REQ-RDR-006` to `013`),
    implemented lossless addressable `npm run rfc` v2 in
    `tools/trace/src/rfc-reader.ts` (`--toc`, `--section`, `--req`,
    `--reqs --active`, `--range`, `--lines`, `--json`, `--root`, multi-RFC
    queries, companion supplement and permanent H2 ID discovery, resilient
    `Versions:` archive-pointer compaction) and the automated zero-`REQ-*`
    supplement table guard in `tools/trace/src/trace.ts` (`D8326-004`,
    `D8326-005`, `D8326-010`), and recorded passing feature `F-RDR-002` in
    `docs/features.json`.
- **Next:**
  - [#357](https://github.com/nobul-tech/viewsesh/issues/357) tracks the
    remaining implementation and proof work after Phase 11:
    `npm run supersession` and independent verification (`F-GOV-001`), plus
    preserving the two omitted `2432` governance ASCII diagrams in an
    RFC-0000 supplement.
  - [#204](https://github.com/nobul-tech/viewsesh/issues/204),
    [#205](https://github.com/nobul-tech/viewsesh/issues/205),
    [#208](https://github.com/nobul-tech/viewsesh/issues/208),
    [#214](https://github.com/nobul-tech/viewsesh/issues/214),
    [#261](https://github.com/nobul-tech/viewsesh/issues/261),
    [#263](https://github.com/nobul-tech/viewsesh/issues/263),
    [#305](https://github.com/nobul-tech/viewsesh/issues/305),
    [#361](https://github.com/nobul-tech/viewsesh/issues/361),
    [#368](https://github.com/nobul-tech/viewsesh/issues/368),
    [#377](https://github.com/nobul-tech/viewsesh/issues/377),
    [#379](https://github.com/nobul-tech/viewsesh/issues/379),
    [#380](https://github.com/nobul-tech/viewsesh/issues/380) and
    [#386](https://github.com/nobul-tech/viewsesh/issues/386) retain
    Phase 6 acceptance (Proposed RFC-0006 and RFC-0037), implementation
    and proof gaps (`F-UI-*`, `F-CLI-001`, `F-SRC-*`, `F-SEC-450`,
    `F-EXP-*`, `F-UPD-*` and `F-MCP-001` remain `failing`).
  - [#201](https://github.com/nobul-tech/viewsesh/issues/201),
    [#273](https://github.com/nobul-tech/viewsesh/issues/273),
    [#275](https://github.com/nobul-tech/viewsesh/issues/275),
    [#334](https://github.com/nobul-tech/viewsesh/issues/334),
    [#354](https://github.com/nobul-tech/viewsesh/issues/354) and
    [#356](https://github.com/nobul-tech/viewsesh/issues/356) retain
    Phase 7 acceptance (Proposed RFC-0017), implementation and native
    proof gaps (`F-HRN-170`, `F-HRN-173`, `F-HRN-153`, `F-HEN-001` and
    `F-HEN-013` remain `failing`).
  - [#230](https://github.com/nobul-tech/viewsesh/issues/230),
    [#231](https://github.com/nobul-tech/viewsesh/issues/231),
    [#233](https://github.com/nobul-tech/viewsesh/issues/233),
    [#234](https://github.com/nobul-tech/viewsesh/issues/234),
    [#252](https://github.com/nobul-tech/viewsesh/issues/252),
    [#378](https://github.com/nobul-tech/viewsesh/issues/378) and
    [#381](https://github.com/nobul-tech/viewsesh/issues/381) retain
    Phase 5 implementation and conformance proof gaps (`F-ING-001` and
    sibling core, files and logging features remain `failing`).
  - [#343](https://github.com/nobul-tech/viewsesh/issues/343),
    [#354](https://github.com/nobul-tech/viewsesh/issues/354),
    [#386](https://github.com/nobul-tech/viewsesh/issues/386),
    [#186](https://github.com/nobul-tech/viewsesh/issues/186),
    [#291](https://github.com/nobul-tech/viewsesh/issues/291) and
    [#292](https://github.com/nobul-tech/viewsesh/issues/292) need
    separate acceptance for Proposed RFC-0022 (`F-API-001`) and
    implementation proof for `F-BLD-220`, `F-BLD-061`, `F-BLD-190` and
    `F-BLD-081` ([#319](https://github.com/nobul-tech/viewsesh/issues/319)
    paid activation remains off pending explicit authorization).
- **Blocked:**
  - [#319](https://github.com/nobul-tech/viewsesh/issues/319) (paid API
    activation) and
    [#343](https://github.com/nobul-tech/viewsesh/issues/343) (Proposed
    RFC-0022 acceptance) await explicit commander approval.

## 2026-12-19: session 01a28ba7 (Codex, 560b)

Phases 1–3 merged. See the
[phase handoff](plans/357-rfc-consolidation.md#phase-handoff),
[plans and waves](plans/357-rfc-consolidation.md#plans-and-waves) and
[29 selections and instructions](plans/357-rfc-consolidation.md#session-560b-reading-and-instructions).
If startup output cuts this entry, read it in full in `docs/progress.md`.

- **Done:**
  - [#384](https://github.com/nobul-tech/viewsesh/pull/384)
    (`b3f705b9`) established the [baseline](engineering/357-baseline.md)
    and [plan](plans/357-rfc-consolidation.md). It reconciled 386 decisions
    with 24 principles and mapped all 1,475 active Accepted requirements
    to features.
  - The baseline recorded the adapter version rule, partial replacements
    and gaps in proof. It listed 34 passing and 113 failing features,
    leaving 39 Proposed requirements unmapped pending acceptance review.
  - [#388](https://github.com/nobul-tech/viewsesh/pull/388)
    (`275a7ba8`) consolidated the
    [RFC process](../rfcs/0000-rfc-process.md) for
    [#195](https://github.com/nobul-tech/viewsesh/issues/195) and added
    the [allocation and recovery register](../rfcs/README.md).
    The [source records](../rfcs/0000-rfc-process.md#source-records)
    trace replacements to affected artifacts.
  - Verified [the source attestations](#renderer-merge-recovery) for
    session 65ce’s renderer work after a title-only squash.
  - [#389](https://github.com/nobul-tech/viewsesh/pull/389)
    (`4c6af032`) recorded acceptance of RFC-0016 v1.4
    (D0ea4-001) and revised RFC-0007 and RFC-0015. The
    [delivery plan](plans/357-rfc-consolidation.md#phase-3-results-and-ownership)
    traces the three replacements and remaining proof.
  - Reviewed the Phase 3–11 briefs against b518’s research. Phase 4
    stopped during reading when the launch narrowed to Phase 3.
    Phases 5–11 remain unlaunched.
  - All four post-merge workflows passed for #389. The ledger now has
    34 passing and 123 failing features. The nine new delivery groups
    track missing proof.
  - [#390](https://github.com/nobul-tech/viewsesh/pull/390)
    (`29400c66`) indexes the phases, waves and reading set
    in `docs/plans/357-rfc-consolidation.md`. The queue review updated
    28 issue descriptions, filled four missing issue types and cleared
    three satisfied dependencies.
- **Next:**
  - [#343](https://github.com/nobul-tech/viewsesh/issues/343) covers
    shared API policy and budgets in the reserved RFC-0022.
  - [#201](https://github.com/nobul-tech/viewsesh/issues/201) tracks
    shared and native harness enrollment. Preserve the recovered work
    and verify each ruling in
    [#275](https://github.com/nobul-tech/viewsesh/issues/275) against
    merged provisions.
  - [#204](https://github.com/nobul-tech/viewsesh/issues/204) tracks
    remaining work on desktop hosts and workers after #293.
    [#261](https://github.com/nobul-tech/viewsesh/issues/261) tracks
    the range inversion test and tool-call source ranges after #304.
  - [#172](https://github.com/nobul-tech/viewsesh/issues/172) covers
    independent auditor tooling and first checks of passing
    features in their operating environments.
  - [#200](https://github.com/nobul-tech/viewsesh/issues/200) tracks
    change delivery, including the PR hook, merge checks and maintenance.
  - [#357](https://github.com/nobul-tech/viewsesh/issues/357) needs
    repairs to missing links and a checked index. F-GOV-001 remains
    `failing` pending implementation and independent proof.
  - [#273](https://github.com/nobul-tech/viewsesh/issues/273) extends
    coverage to every Accepted RFC before v0.1.
  - [#385](https://github.com/nobul-tech/viewsesh/issues/385) tracks
    the mobile squash failure and verification of safe merge paths.
  - [#386](https://github.com/nobul-tech/viewsesh/issues/386) requires
    both release and desktop tools to verify the same signed manifest.
  - [#387](https://github.com/nobul-tech/viewsesh/issues/387) needs an
    offline test that `red-first` keeps the full job summary and skips
    the PR comment with a read-only token.
  - [#354](https://github.com/nobul-tech/viewsesh/issues/354) covers
    the repository inventory, artifact and hook migration, and both
    v0.0 context hooks.
  - [#342](https://github.com/nobul-tech/viewsesh/issues/342) tracks
    recursive ownership, receipt and handback.
  - [#252](https://github.com/nobul-tech/viewsesh/issues/252) needs
    corrective versions and a disposition for older libraries.
    [Df9cf-049](decisions.md) settled the stored-record trigger.
- **Blocked:**
  - [#176](https://github.com/nobul-tech/viewsesh/issues/176) needs
    the launch, isolation, Git object format and scheduling provisions
    of [#201](https://github.com/nobul-tech/viewsesh/issues/201) for
    its runner self-test and heartbeat.
  - [#220](https://github.com/nobul-tech/viewsesh/issues/220) folds
    mission-specific ID ranges into the owning RFC rows. It needs the
    change delivery reservations released by
    [#200](https://github.com/nobul-tech/viewsesh/issues/200) and the
    harness reservations released by
    [#201](https://github.com/nobul-tech/viewsesh/issues/201).

### Renderer merge recovery

[#304](https://github.com/nobul-tech/viewsesh/pull/304) (`9c4c7b42`)
delivered renderer source ranges and gutter markers. The mobile squash
retained only the title. In the
[trailers job](https://github.com/nobul-tech/viewsesh/actions/runs/50438338140/job/155628292016),
`attest check-commit` exited 1 on REQ-HRN-022 and REQ-BLD-111. Where
the body was lost remains unknown. History stays intact under
[RFC-0007](../rfcs/0007-agent-attestation.md#failure-recovery).

All [eight commits](https://github.com/nobul-tech/viewsesh/pull/304/commits)
use the repository agent identity. The `attest squash-body` replay
recovered three distinct attestations in session
`00401494-29b9-4f51-a7ad-c2526cd165ce`. Each recorded v1, Claude Code
2.1.346, `claude-opus-5-5`, `local`, `darwin-arm64` and `role=subagent`.

| Agent | Source commits |
| --- | --- |
| `65ce-24-10-1-test-author` | `8906f1ef` |
| `65ce-24-10-2-implementer` | `8f92c7d6` |
| `65ce-24-10-render-followups` | `1a2e1700`, `eba32bb1`, `8cf6faf8`, `1c390c89`, `ab21bb05`, `ebd39f4e` |

## 2026-12-19: session 01a28baf (Codex, 0471)

- **Done:**
  - [#360](https://github.com/nobul-tech/viewsesh/pull/360)
    (`21dbd5fc`) added the [RFC reader](../rfcs/0036-rfc-reader.md)
    and tests for compact headers, unchanged bodies and options to retrieve
    the original header or full file.
- **Next:** None.
- **Blocked:** None.

## 2026-12-18: session 01a286f1 (Codex, 2432)

- **Done:**
  - [#358](https://github.com/nobul-tech/viewsesh/pull/358) (`257a7795`)
    recorded [D2432-001 through D2432-010](decisions.md) on precedence,
    context recovery, hook design, migration and naming. It updated the
    [principles](design-principles.md) and generated rules.
  - Reviewed the 2882 handoff and restored omitted reading assignments.
  - Launched ten discovery assignments with inherited reading lists and
    separate evidence requirements. All ten agents reported completing the
    v5 reading list, but delivery of the selected text to each agent still
    needs independent verification.
- **Next:**
  - [#354](https://github.com/nobul-tech/viewsesh/issues/354) covers the
    shared hook architecture and the `required-context` and `area-context`
    hooks across all four harnesses in v0.0.
  - [#355](https://github.com/nobul-tech/viewsesh/issues/355) tracks
    inconsistent handling of file paths across hooks. Verify which path
    fields each harness sends.
  - [#357](https://github.com/nobul-tech/viewsesh/issues/357) tracks a
    checked index of full and partial replacements across decisions,
    requirements and principles.
  - [#356](https://github.com/nobul-tech/viewsesh/issues/356) covers the
    missing `tools/` guides and tests for their presence and delivery.
- **Blocked:**
  - [#334](https://github.com/nobul-tech/viewsesh/issues/334) requires
    independent evidence of recovery across compaction and delegation.
    Manual reading alone leaves that evidence outstanding.

## 2026-12-14 to 2026-12-16: session 01a2767a (Codex, 2882)

- **Done:**
  - [#323](https://github.com/nobul-tech/viewsesh/pull/323) (`b43aeb2`)
    recorded D2882-001 and carried Codex development support from v0.0
    into P16 and the generated rules.
  - [#324](https://github.com/nobul-tech/viewsesh/pull/324) (`388d046`)
    added the [Codex evaluation](engineering/tool-evaluations/codex.md),
    the [capability study](research/2882-8-codex-capabilities.md) and the
    [bootstrap plan](plans/216-codex-bootstrap.md).
  - Recorded [D2882-002 through D2882-013](decisions.md) and the
    [current API planning figures](engineering/agentic-development.md#k-process-health).
    Removed private repository names from the current log and plan.
  - Compared Git isolation checks in a
    [six-job experiment](https://github.com/nobul-tech/viewsesh/actions/runs/49424867966).
    Combined observations flagged every seeded change and every external
    write. The experiment branch stays separate from product code.
  - [#326](https://github.com/nobul-tech/viewsesh/pull/326) (`2b358c5`)
    recovered the [harness template](../rfcs/0017-harness-engineering.md)
    and matrix generator from 65ce-13. Added the proposed
    [Codex RFC](../rfcs/0023-harness-codex.md), an explicit local probe,
    opt-in scheduling and a manual attestation command.
  - A separate signed-in smoke trial on a disposable repository returned
    its root guide marker. The fixture trials use a local response source.
  - [#331](https://github.com/nobul-tech/viewsesh/pull/331) (`dae33cd`)
    traced the omission in the [RCA](research/2882-38-codex-rca.md)
    and added reviewer generation, policy and hooks. The
    [matrix](engineering/harness-matrix.md) and
    [deployment check](research/2882-41-deployment.md) separate
    CLI evidence from open Desktop proof.
  - [#332](https://github.com/nobul-tech/viewsesh/pull/332) (`f8e85e2b`)
    accepted [RFC-0021](../rfcs/0021-developer-experience-and-releases.md)
    v1.1 under D65ce-063 after independent compliance review and updated
    the companion specifications for development builds, releases
    and source citations. The six feature groups still need proof.
  - [#333](https://github.com/nobul-tech/viewsesh/pull/333) (`32ea3650`)
    recovered the test isolation and leak checks from 65ce-31 at
    `f1a5bbd`. Both formatting and lint now use temporary homes to
    keep first-run Biome cache writes out of the user profile.
  - [#336](https://github.com/nobul-tech/viewsesh/pull/336) (`6c7b18d5`)
    aligned the Windows leak test's working directory with its read grant
    so both modes reach the restricted home directory
    ([#335](https://github.com/nobul-tech/viewsesh/issues/335)).
  - [#337](https://github.com/nobul-tech/viewsesh/pull/337) (`20abfa65`)
    recorded D2882-028 on matching mission titles and D2882-029 on
    compaction fidelity. The [Desktop trials](research/2882-90-desktop-trials.md)
    distinguish guide delivery, skill discovery and body receipt.
  - [#338](https://github.com/nobul-tech/viewsesh/pull/338) (`700c128c`)
    added a [shared reading design](../rfcs/0017-harness-engineering.md#reading-recovery)
    and a [Codex reader](../rfcs/0023-harness-codex.md#loading-order).
    In the local comparison a child and a compacted session each had to
    acknowledge the material again.
  - [#339](https://github.com/nobul-tech/viewsesh/pull/339) (`d92ec227`)
    added the [macOS runner](../rfcs/0008-repository-build-release.md#protecting-git-state)
    after reproducing Git writes by tests and children in disposable
    repositories. Explicit runs now use a private checkout.
  - [#341](https://github.com/nobul-tech/viewsesh/pull/341) (`ccad3541`)
    recovered the [preflight and parser](../rfcs/0016-change-delivery-lifecycle.md#pre-flight-parser-and-hook)
    from `45d0015`. It compares local checks with decoded workflow steps.
  - [#345](https://github.com/nobul-tech/viewsesh/pull/345) (`f0ea2db5`)
    removed the unsupported context limit from two compact events,
    clearing the CLI inventory warning. The
    [CLI](research/2882-107-cli-recovery.md) applied a fresh correction
    on forced restart, while [Desktop](research/2882-108-desktop-recovery.md)
    showed manual recovery without a confirmed compaction.
  - [#346](https://github.com/nobul-tech/viewsesh/pull/346) (`a37efaa5`)
    reconciled the [65ce handoff](plans/226-65ce-work-plan.md) and
    [decisions](decisions.md) D2882-014 to 023 and 034 to 044, clarifying
    the proof-tag exception (#196), historical rulings (#278) and CI
    coverage (#279). Wave 1 covers Codex engineering and leaves desktop
    viewer work for a later session.
  - [#347](https://github.com/nobul-tech/viewsesh/pull/347) (`90fb54c3`)
    specified [PR title checks](../rfcs/0016-change-delivery-lifecycle.md#title-checks)
    for creation and edits. The proposal keeps CI responsible for
    checking the stored title on every edit.
  - [#349](https://github.com/nobul-tech/viewsesh/pull/349) (`577e1bcf`)
    fixed the test-first hook's handling of template literals
    ([#265](https://github.com/nobul-tech/viewsesh/issues/265) and
    [#294](https://github.com/nobul-tech/viewsesh/issues/294)). It finds
    requirement tests after interpolation and ignores test calls written
    as text inside a template.
  - [#350](https://github.com/nobul-tech/viewsesh/pull/350) (`24d8f6a2`)
    moved receipt preparation into the Codex pre-tool hook and restored
    selected skill bodies on compact restart.
  - Before the skill change,
    three forced [CLI trials](plans/216-codex-bootstrap.md#read-only-recovery-on-2026-12-16)
    with shortened inputs and explicit reads took the corrected action.
- **Next:**
  - [#348](https://github.com/nobul-tech/viewsesh/issues/348) tracks
    the separate trace scanner. A regular expression at the start of a
    template substitution can still reverse its test detection.
  - [#200](https://github.com/nobul-tech/viewsesh/issues/200) and
    [#236](https://github.com/nobul-tech/viewsesh/issues/236) track the
    remaining delivery lifecycle decisions and RFC-0016 acceptance.
  - [#314](https://github.com/nobul-tech/viewsesh/issues/314) tracks
    implementation and verification of edit pre-flight and the PR hook
    under D2882-044 in v0.0.
  - [#342](https://github.com/nobul-tech/viewsesh/issues/342) tracks
    delegation checks from the initial brief through verified handback.
    [#343](https://github.com/nobul-tech/viewsesh/issues/343) covers
    the shared API policy RFC and harness-independent skill.
  - [#344](https://github.com/nobul-tech/viewsesh/issues/344) covers
    planning for evidence, impartial evaluation and process metrics.
    Implementation scheduling belongs to a later session.
  - [#244](https://github.com/nobul-tech/viewsesh/issues/244) tracks
    CI leak checks. [#253](https://github.com/nobul-tech/viewsesh/issues/253)
    covers removing temporary exclusions or attributing writes.
  - [#334](https://github.com/nobul-tech/viewsesh/issues/334) tracks
    preservation of decisions, open questions and mission state through
    compaction in every supported harness. Verify full-size recovery,
    child actions and Desktop enforcement independently.
  - [#174](https://github.com/nobul-tech/viewsesh/issues/174) tracks the
    v0.0 source, quotation, research index and offline link checks.
    [#225](https://github.com/nobul-tech/viewsesh/issues/225) tracks the
    v0.1 archive, online link and citation work.
  - [#327](https://github.com/nobul-tech/viewsesh/issues/327) tracks
    automated candidate release and upgrade checks for v0.1.
    [#328](https://github.com/nobul-tech/viewsesh/issues/328) covers
    independent installations and libraries for the v0.2 beta.
  - [#216](https://github.com/nobul-tech/viewsesh/issues/216) (v0.0):
    verify deployed hook effects and child results separately on CLI and
    Desktop. The inventory check alone leaves both surfaces unqualified.
  - [#201](https://github.com/nobul-tech/viewsesh/issues/201) (v0.1):
    reconcile the shared harness template, individual RFCs and generated
    matrix with the current decisions before the remaining design review.
  - [#329](https://github.com/nobul-tech/viewsesh/issues/329) (v0.0):
    enforce Git state preservation under D2882-007, including
    the `red-first` and `test-integrity` jobs.
  - [#300](https://github.com/nobul-tech/viewsesh/issues/300) (v0.1):
    check for changes to existing home files.
- **Blocked:**
  - [#275](https://github.com/nobul-tech/viewsesh/issues/275) awaits
    the sibling RFCs in #201 before recording the harness rulings.
  - [#175](https://github.com/nobul-tech/viewsesh/issues/175) ties
    the development command to the first runnable desktop host (#204).

## 2026-12-13 to 2026-12-14: session 00401494 (session commander 65ce)

- **Done:**
  - Picked up session 717a's handoff in Claude Code and launched missions
    65ce-1 (717a-58), 65ce-2 (717a-57) and 65ce-3 (717a-56) in parallel
    under the 65ce delegation contract, which has every delegate read the
    five superpowers skills and pass the contract down.
  - RFI 65ce-1 answered as `D65ce-006`: the CLI already ingests one file
    (`viewsesh ingest <file>`) in v0.1, and the v0.2 single-file RFC work
    specifies it.
  - Filed
    [nobul-tech/aitools#251](https://github.com/nobul-tech/aitools/issues/251):
    the delegation read list requires a full read of the five superpowers
    skills, passed down recursively.
  - [#134](https://github.com/nobul-tech/viewsesh/pull/134) (`d994285`,
    65ce-1 / 717a-58): removed the quadratic `out.join('')` from
    `makeMarkerBuf` in the core export renderer, with `render-perf.test.ts`.
    Its compliance review led to
    [#135](https://github.com/nobul-tech/viewsesh/issues/135) (`v0.1`): its two
    Antigravity subagent commits carry an `agent` equal to their
    `Agent-Session`, which RFC-0007 `REQ-HRN-103` does not allow.
  - [#136](https://github.com/nobul-tech/viewsesh/pull/136) (`e3a9fdb`,
    65ce-2 / 717a-57): consolidated `features.json` and this log through
    #134, recorded `D65ce-001` to `006` (decisions v1.49, principles v1.41)
    and returned `F-ING-006` to `failing` (`D65ce-005`), leaving 43 passing
    and 73 failing of 116 features.
  - [#138](https://github.com/nobul-tech/viewsesh/pull/138) (`8ab7c6e`,
    65ce-5): the REQ-UPD-009 test awaits the install itself in place of its
    two fixed 25 ms delays (`D65ce-010`), closing
    [#137](https://github.com/nobul-tech/viewsesh/issues/137).
  - [#139](https://github.com/nobul-tech/viewsesh/pull/139) (`2c0b978`,
    65ce-6): [research note 65ce-6](research/65ce-6-hidden-characters.md)
    compares seven strategies for hidden bidirectional and zero-width code
    points (`D65ce-012`) and recommends strategy B.
  - [#140](https://github.com/nobul-tech/viewsesh/pull/140) (`525377b`,
    65ce-4): recorded `D65ce-007` to `012` (decisions v1.50, principles
    v1.42) and raised by 50% every context budget whose use was within 10%
    of its cap (`D65ce-011`): always-loaded text to 36,000 characters,
    `session-context` output to 15,000 and the `rfc-writer`, `code-agent`
    and `session-commander` profiles.
  - [#141](https://github.com/nobul-tech/viewsesh/pull/141) (`0b9b69d`,
    65ce-4 follow-up): `D65ce-013` counts placeholder files toward a budget
    being hit and raises `doc-reviewer`, `mission-commander`, `researcher` and
    `code-reviewer` by 50% (RFC-0005 v1.16). `session-context` prints failing
    features before the progress entry, so a cut at its 14,700-character
    point drops progress text (`REQ-HRN-290`).
  - [#142](https://github.com/nobul-tech/viewsesh/pull/142) (`260b584`,
    65ce-3 / 717a-56): Wave 5F-4 added the typed command table the
    application menu is built from, the string table, design tokens,
    stand-in bundled documents, the screens, the score-free search results
    view and the `App` root, each with unit tests. No feature changes
    status: `F-UI-010` stays failing until the real documents ship
    (`REQ-UI-056`, `D65ce-004`).
  - [#143](https://github.com/nobul-tech/viewsesh/pull/143) (`63098e8`,
    65ce-8): recorded `D65ce-014` and `015` (RFIs 65ce-6-1 and 6-2:
    strategy B, with the three directional marks added), `D65ce-016` (RFI
    65ce-4-6: this entry's format, stated in [docs/AGENTS.md](AGENTS.md)) and
    `D65ce-017` (RFI 65ce-3-1: REQ-UI-236 gates v0.1) in decisions v1.52 and
    principles v1.44.
  - [#144](https://github.com/nobul-tech/viewsesh/pull/144) (`d5bfefb`,
    65ce-7): [research note 65ce-7](research/65ce-7-pr-process.md) finds that
    #139 to #141 failed `pr.yml` because each opened before its body held the
    exact headings and review verdicts, and nothing had its author run the
    body checks first. It proposes one PR contract, a shared parser,
    `npm run pr:preflight` and a hook on `gh pr create` in every harness
    (RFIs 65ce-7-1 to 7).
  - [#145](https://github.com/nobul-tech/viewsesh/pull/145) (`3ef96d9`,
    65ce-9): removed six leftover worktrees from earlier sessions
    (two merged in #49 and #50, one superseded by #77, three spent spikes;
    branches kept) and added
    [research note 65ce-9](research/65ce-9-maintenance.md): why four sessions
    passed them by, the superpowers worktree skills, and a maintenance design
    with a thin `maintainer` agent type and fifteen regular maintenance items
    (RFIs 65ce-9-1 to 7).
  - [#146](https://github.com/nobul-tech/viewsesh/pull/146) (`df1eb39`,
    65ce-10): the scheduled LaunchAgent's `PATH` gains `/usr/bin`, `/bin`,
    `/usr/sbin` and `/sbin`, ending every run's `spawn sh ENOENT`
    (`REQ-HRN-240`), and a new `REQ-HRN-244` test guards the session-context
    tests against writing into a git hook's repository.
  - [#149](https://github.com/nobul-tech/viewsesh/pull/149) (`ae12809`,
    65ce-10): `harness-eval` records the installed version token
    (`parseHarnessVersion`), and the status writer reports, instead of
    dropping, each run or finding it rejects and keeps the rows of harnesses
    a run did not publish (`REQ-HRN-239`, `241`, `242`).
  - [#152](https://github.com/nobul-tech/viewsesh/pull/152) (`8a736cd`,
    65ce-10): RFC-0014 v1.8 matches #146 and #149: an Actions row for
    rejected results, the version-token read and the LaunchAgent `PATH`, with
    no requirement ID changed.
  - Issues: the scheduled run at 2026-12-13T23:04Z on `ae12809` closed
    [#127](https://github.com/nobul-tech/viewsesh/issues/127) to
    [#129](https://github.com/nobul-tech/viewsesh/issues/129) as acted on;
    [#147](https://github.com/nobul-tech/viewsesh/issues/147) holds the
    harness status;
    [#148](https://github.com/nobul-tech/viewsesh/issues/148) (Antigravity)
    and [#151](https://github.com/nobul-tech/viewsesh/issues/151) (Claude
    Code) track failed probes; and
    [#150](https://github.com/nobul-tech/viewsesh/issues/150) (line probe
    found 2.x) is answered by `D65ce-035`.
  - [#153](https://github.com/nobul-tech/viewsesh/pull/153) (`aca02cd`,
    65ce-11): reserved the requirement ID ranges of RFC-0016 to 0021 and of
    the missions amending RFC-0005, 0008, 0010, 0014 and 0015 in
    [rfcs/README.md](../rfcs/README.md), so mission 65ce-13's RFCs pass
    `trace --check`.
  - [#160](https://github.com/nobul-tech/viewsesh/pull/160) (`eb95e39`,
    65ce-11, superseding #155, whose merge commit lacked trailers): recorded
    `D65ce-018` to `037` (decisions v1.53, principles v1.45), the
    [session 65ce work plan](plans/226-65ce-work-plan.md) and the ID ranges of
    missions 65ce-22 to 65ce-27, the missions launched in the turn "Forge
    exception and RFIs".
  - Mission 65ce-19 deleted 5 remote and 76 local branches under note
    65ce-9's M1 rules (`D65ce-033`, `034`), disabled 15 spike workflows,
    removed 15 leaked attestation files and confirmed that #101's work
    landed as #102; mission 65ce-21 found the three kept local branches
    landed in #13, #35 and #77 and deleted them. Their ledgers and git
    bundles of deleted branch tips (`65ce-19-deleted-refs.*`,
    `65ce-21-deleted-refs.*`) are untracked in the session scratch
    directory.
  - The session commander removed 13 untracked `.DS_Store` files from the
    main checkout, which had failed `npm run check` before every push
    (`D65ce-036`), and filed
    [nobul-tech/aitools#252](https://github.com/nobul-tech/aitools/issues/252):
    the Cursor agent CLI 2.x skips project hooks in this SHA-256 repository
    (RFI 65ce-12).
  - [#154](https://github.com/nobul-tech/viewsesh/pull/154) (`41de637`,
    65ce-16):
    [research note 65ce-16](research/65ce-16-shipped-broken-harness.md)
    finds that four harness defects shipped under TDD because each test
    proved a stand-in rather than the place the code runs; its proposals E1
    to E11 became `D65ce-038` to `044`.
  - [#156](https://github.com/nobul-tech/viewsesh/pull/156) (`f4c58ca`,
    65ce-15): [research note 65ce-15](research/65ce-15-progress-tracking.md)
    recommends one queue of GitHub issues with a milestone per target
    version, cited by number and a condensed form in this log, plans and
    handoffs, and no tracker such as Linear before a v0.2 review
    (`D65ce-045` to `049`).
  - [#158](https://github.com/nobul-tech/viewsesh/pull/158) (`116fbef`,
    65ce-22): [research note 65ce-22](research/65ce-22-attestation-leaks.md)
    traces seven unexplained files in `.git/agent-attestation/` to hooks run
    by hand and one orphaned stop file, then deleted them; hooks run by hand
    can still write there until
    [#177](https://github.com/nobul-tech/viewsesh/issues/177).
  - [#157](https://github.com/nobul-tech/viewsesh/pull/157) (`12a00d8`,
    65ce-18): `features:check` proves each passing feature's requirements as
    their RFCs tag them, reading `property:` test names (`REQ-BLD-137` to
    `139`, `D65ce-027`); F-HRN-004, F-HRN-006, F-CLI-100 and F-SEC-350 went
    `failing`, leaving 39 passing and 77 failing of 116.
  - [#163](https://github.com/nobul-tech/viewsesh/pull/163) (`1be3817`,
    65ce-26): closed #135, whose trailers an Antigravity subagent typed by
    hand while the adapter is correct, and guarded the attest-agy tests
    against writing into a hook's repository; follow-up
    [#161](https://github.com/nobul-tech/viewsesh/issues/161) adds a
    `commit-msg` hook.
  - [#164](https://github.com/nobul-tech/viewsesh/pull/164) (`ff9b867`,
    65ce-14): [research note 65ce-14](research/65ce-14-dx-and-releases.md)
    (115 sources) and
    [RFC-0021](../rfcs/0021-developer-experience-and-releases.md), Proposed,
    define `npm run dev`, release channels and a sources standard;
    `D65ce-063` accepts RFC-0021 once a v1.1 applies `D65ce-056` to `062`
    and passes a compliance check
    ([#173](https://github.com/nobul-tech/viewsesh/issues/173)).
  - [#165](https://github.com/nobul-tech/viewsesh/pull/165) (`8c087a1`,
    65ce-25): core folder ingest skips `.DS_Store` and `._*` files unopened
    and records each as a `skipped` occurrence (`REQ-ING-039`, `040`,
    `D65ce-037`); new feature F-ING-039 is `passing`, leaving 40 passing and
    77 failing of 117.
  - [#167](https://github.com/nobul-tech/viewsesh/pull/167) (`b732387`,
    65ce-25): property tests for `REQ-ING-006`, `011`, `026` and `028`
    found and fixed two SQLite parse-worker defects; F-ING-006 stays
    failing on a raw-number path collision in the Claude Code parser.
  - [#170](https://github.com/nobul-tech/viewsesh/pull/170) (`50a2025`,
    65ce-28): reserved the requirement ID ranges of missions 65ce-28 to 31.
  - [#180](https://github.com/nobul-tech/viewsesh/pull/180) (`41c3071`,
    65ce-20): the live harness runner parses each harness's print-mode
    stream for cost, tokens, hook evidence, denials and sign-in or quota
    failures, which now become one `auth-or-runner-error` finding;
    F-HRN-210 and F-HRN-220 stay failing.
  - [#182](https://github.com/nobul-tech/viewsesh/pull/182) (`43f682d`,
    65ce-25): `pr.yml`'s `red-first` and `test-integrity` jobs set up the
    `.python-version` Python, so tests backed by the Python oracle run there.
  - [#171](https://github.com/nobul-tech/viewsesh/pull/171) (`1cef5c1`,
    65ce-23): git, npm packaging, CI and the repository's tools ignore
    `.DS_Store` and `._*` files (`D65ce-036`); F-BLD-180 is `passing` and
    F-BLD-184 stays failing until
    [#184](https://github.com/nobul-tech/viewsesh/issues/184). Mission
    65ce-23 finished.
  - [#192](https://github.com/nobul-tech/viewsesh/pull/192) (`baf1d9a`,
    session commander 65ce): brought this entry up to #180 and rewrote Next
    and Blocked as issue numbers with condensed forms.
  - [#169](https://github.com/nobul-tech/viewsesh/pull/169) (`6a9ab30`,
    65ce-25): the RFC-0003 identity conformance runner, checked against a
    standard-library Python oracle, and property tests of `REQ-ING-013`
    set F-ING-012 `passing`; they found no adapter defect.
  - [#194](https://github.com/nobul-tech/viewsesh/pull/194) (`c9106f2`,
    65ce-17): `gates.yml` makes gate decisions fall due weekly, with checks
    on the workflow (`D65ce-029`).
  - [#197](https://github.com/nobul-tech/viewsesh/pull/197) (`14099cc`,
    65ce-17): the `test-first` gate is in `enforce`, judging each write in
    the checkout that holds the file and gating the agent CLI 2.x `write`
    and `search_replace` tools (`D65ce-029`, `070`, `071`); it closed
    [#162](https://github.com/nobul-tech/viewsesh/issues/162).
  - [#199](https://github.com/nobul-tech/viewsesh/pull/199) (`8f4ce50`,
    65ce-28): recorded `D65ce-038` to `073` (decisions v1.54), cited from
    the principles (v1.46): the commander's answers to RFIs 65ce-12 and 18
    to 42, the session commander's rulings and the scope lock
    (`D65ce-072`).
  - [#193](https://github.com/nobul-tech/viewsesh/pull/193) (`90da552`,
    65ce-25): every raw JSON number gets its own path and `cursor-cli`
    moves to 0.1.1, so F-ING-006 is `passing`; with #169 that closes
    [#209](https://github.com/nobul-tech/viewsesh/issues/209).
  - [#198](https://github.com/nobul-tech/viewsesh/pull/198) (`54bb7a7`,
    65ce-17): `npm run check:progress` checks the newest entry's PR bullets in
    the `D65ce-016` format (RFC-0015 REQ-PRC-080 to 083, `D65ce-026`).
  - [#256](https://github.com/nobul-tech/viewsesh/pull/256) (`20b763f`,
    65ce-29): added the `[environment]` proof tag (`D65ce-039`), which
    `npm run features:check` enforces on every `passing` feature.
  - [#257](https://github.com/nobul-tech/viewsesh/pull/257) (`f750df3`,
    65ce-30): reviewers fail stand-in-only proofs of a requirement and
    validators that reject silently (RFC-0005 REQ-HRN-070 to 074,
    `D65ce-042`).
  - [#281](https://github.com/nobul-tech/viewsesh/pull/281) (`295573a7`)
    added the issue queue to RFC-0015 and recorded D65ce-075 to 079.
    It linked the work plan to #226 and added issue summaries.
  - [#255](https://github.com/nobul-tech/viewsesh/pull/255) (`22a4c63e`)
    proposed RFC-0016 v1.2 for change delivery and aligned RFC-0015,
    RFC-0005, RFC-0007, RFC-0008 and RFC-0004 with the proposal.
  - [#286](https://github.com/nobul-tech/viewsesh/pull/286) (`9968359f`)
    fixed #229 by recognizing short and long Windows paths to the same
    Git directory when checking writes across worktrees.
  - [#299](https://github.com/nobul-tech/viewsesh/pull/299) (`afb2c598`)
    replaced #228 with the Electron Forge 8.0.1 configuration, nine
    fuses and tests of the version-specific dependency exception.
  - Mission 65ce-28 created the milestones `v0.0`, `v0.1` and `v0.2` (no due
    dates) and backfilled the queue: issues
    [#200](https://github.com/nobul-tech/viewsesh/issues/200) to
    [#227](https://github.com/nobul-tech/viewsesh/issues/227) for the work
    plan's queued items and both plans, then
    [#239](https://github.com/nobul-tech/viewsesh/issues/239) to
    [#243](https://github.com/nobul-tech/viewsesh/issues/243) for RFC-0015's
    queue requirements, and a type and milestone on every open issue but the
    harness status issue #147 (`D65ce-047`). It filed
    [nobul-tech/aitools#256](https://github.com/nobul-tech/aitools/issues/256):
    `/handoff` cites each open item by issue number and condensed form; under
    `D65ce-075` it filed
    [#252](https://github.com/nobul-tech/viewsesh/issues/252): settle when
    an adapter takes a new version before any release (RFC-0003 REQ-ING-021).
  - Mission 65ce-25 finished; its follow-ups are
    [#230](https://github.com/nobul-tech/viewsesh/issues/230) to
    [#235](https://github.com/nobul-tech/viewsesh/issues/235), and its four
    rulings are `D65ce-076` to `079`. Features on `main` after #257: 44
    passing, 77 failing, of 121.
  - Missions filed follow-ups under `D65ce-075`:
    [#237](https://github.com/nobul-tech/viewsesh/issues/237) and
    [#238](https://github.com/nobul-tech/viewsesh/issues/238) (65ce-30's
    F-HRN-070 follow-ups), [#244](https://github.com/nobul-tech/viewsesh/issues/244)
    to [#246](https://github.com/nobul-tech/viewsesh/issues/246) and
    [#253](https://github.com/nobul-tech/viewsesh/issues/253) (65ce-31's test
    isolation), [#247](https://github.com/nobul-tech/viewsesh/issues/247) to
    [#251](https://github.com/nobul-tech/viewsesh/issues/251) (CLI ingest,
    export and logs) and [#254](https://github.com/nobul-tech/viewsesh/issues/254)
    (gate decide-by dates).
  - The commander decided `D65ce-038` to `062`, `064` and `075` on
    2026-12-14: prevention from note 65ce-16, the issue queue, no deadlines
    on release versions while gate and security deadlines stay, the answers
    to RFC-0021's questions, `[environment]` retags that keep their IDs, and,
    under the scope lock, bugs filed as issues rather than fixed while each
    mission still lands its own PR; he left `063`, RFC-0021's acceptance, to
    the session commander. #199 and mission 65ce-28's queue PR recorded them
    in [decisions.md](decisions.md).
  - The commander locked the scope to the missions in flight, so new work
    becomes issues: [#172](https://github.com/nobul-tech/viewsesh/issues/172)
    to [#179](https://github.com/nobul-tech/viewsesh/issues/179) and
    [#183](https://github.com/nobul-tech/viewsesh/issues/183) to
    [#190](https://github.com/nobul-tech/viewsesh/issues/190) here, and
    [nobul-tech/aitools#253](https://github.com/nobul-tech/aitools/issues/253)
    (machine-wide macOS metadata ignores) and
    [nobul-tech/aitools#254](https://github.com/nobul-tech/aitools/issues/254)
    (an Antigravity subagent's `Agent-Session`). Missions 65ce-11, 14, 15,
    16, 17, 18, 20, 22, 23 and 25 to 30 finished. Missions 65ce-12, 13,
    24 and 31 handed off their remaining work.
  - [#293](https://github.com/nobul-tech/viewsesh/pull/293) (`2ffb6410`)
    was open at handoff with main-process and preload support for folder
    drops and File > Add Folder. It replaced the closed #280 and #287.
  - [#304](https://github.com/nobul-tech/viewsesh/pull/304) (`9c4c7b42`)
    was open at handoff with source ranges for each renderer node and
    markers for gutter labels.
- **Next:** At handoff, the following work remained. See the
  [work plan](plans/226-65ce-work-plan.md) for later changes.
  - [#200](https://github.com/nobul-tech/viewsesh/issues/200) and
    [#236](https://github.com/nobul-tech/viewsesh/issues/236) (`v0.0`):
    mission 65ce-12's RFC-0016, pending a v1.4 that drops its due-date
    clauses and carries `D65ce-038`, `048`, `049` and #172's answer;
    maintenance (#202) follows it.
  - [#265](https://github.com/nobul-tech/viewsesh/issues/265) (`v0.0`):
    the scanner can miss requirement tests after a template literal.
  - [#239](https://github.com/nobul-tech/viewsesh/issues/239) (`v0.0`): the
    progress check also requires each Next and Blocked item to cite its
    issue with a condensed form (REQ-PRC-099).
  - [#195](https://github.com/nobul-tech/viewsesh/issues/195) (`v0.0`):
    fold RFC-0008's amendments to RFC-0000 into RFC-0000, now that mission
    65ce-29's #256 has merged.
  - [#196](https://github.com/nobul-tech/viewsesh/issues/196) (`v0.1`): the
    rfcs rule cites `D65ce-039`, now that #256 has merged.
  - [#173](https://github.com/nobul-tech/viewsesh/issues/173) (`v0.0`):
    RFC-0021 v1.1 applies `D65ce-056` to `062` and is accepted, and its
    amendments land in RFC-0008, 0010, 0001, 0004 and the RFC template.
  - [#172](https://github.com/nobul-tech/viewsesh/issues/172) (`v0.0`):
    research whether a dedicated auditor checks what the repository claims,
    document its how, when and who, then audit passing features where their
    code runs.
  - [#161](https://github.com/nobul-tech/viewsesh/issues/161) (`v0.1`): a
    `commit-msg` hook computes the attestation trailers and `check-commit`
    rejects a subagent whose `agent` equals its `Agent-Session`.
  - [#178](https://github.com/nobul-tech/viewsesh/issues/178) and
    [#179](https://github.com/nobul-tech/viewsesh/issues/179) (`v0.1`):
    retag requirements that run outside the test process with
    `[environment]`, keeping their IDs, and add `dependsOn` to
    `features.json`.
  - [#183](https://github.com/nobul-tech/viewsesh/issues/183) (`v0.1`):
    `agents:sync` prunes a generated directory that holds only macOS
    metadata files.
  - [#168](https://github.com/nobul-tech/viewsesh/issues/168) (`v0.1`):
    packaging re-signs the finished Apple silicon bundle ad hoc, so
    `codesign --verify --deep` passes.
  - [#185](https://github.com/nobul-tech/viewsesh/issues/185) and
    [#186](https://github.com/nobul-tech/viewsesh/issues/186) (`v0.1`): a
    scheduled scan checks pinned versions for known advisories, and a
    version-scoped `approvedPackages` entry must cite a decision already on
    the merge base.
  - [#189](https://github.com/nobul-tech/viewsesh/issues/189) (`v0.1`): the
    live runner's home-directory redaction covers Windows user names that
    contain a space.
  - [#184](https://github.com/nobul-tech/viewsesh/issues/184),
    [#187](https://github.com/nobul-tech/viewsesh/issues/187) and
    [#188](https://github.com/nobul-tech/viewsesh/issues/188) cover
    the remaining metadata skips, superseded citations and TypeScript
    files in packaged builds after the Forge change.
- **Blocked:** These were the conditions reported in session 65ce.
  Later probe results are in
  [#147](https://github.com/nobul-tech/viewsesh/issues/147).
  - [#151](https://github.com/nobul-tech/viewsesh/issues/151): scheduled
    Claude Code evaluations wait for the commander's `claude auth login`,
    and so does [#190](https://github.com/nobul-tech/viewsesh/issues/190):
    checking the Claude Code hook event shapes against a real binary.
  - [#148](https://github.com/nobul-tech/viewsesh/issues/148): the
    maintainer's Antigravity quota is spent until about 2026-12-17T19:26Z,
    so `agy` evaluation runs fail until then.
  - [#166](https://github.com/nobul-tech/viewsesh/issues/166): live probes
    of the `enforce` test-first gate wait for each CLI to sign in to a test
    home directory.
  - [#174](https://github.com/nobul-tech/viewsesh/issues/174) waits on
    #173: the RFC-0021 docs check for Sources, `S<n>` IDs, quotes, index
    rows and offline links.
  - [#175](https://github.com/nobul-tech/viewsesh/issues/175) waits on Wave
    5F-5a's first host entry (mission 65ce-24): `npm run dev` with watch
    builds loaded through `app://`.
  - [#176](https://github.com/nobul-tech/viewsesh/issues/176) waits on
    mission 65ce-13's RFCs: the scheduled harness runner's self-test,
    verify-install, heartbeat and fixture sentinels.
  - [#177](https://github.com/nobul-tech/viewsesh/issues/177) waits on
    mission 65ce-12's hook PR: a `session-context` probe mode and
    attestation files only for UUID session IDs.
  - Five `.gitignore` PRs in other nobul-tech repositories awaited
    the commander's review (D65ce-036, D2882-009).

## 2026-12-12 to 2026-12-13: session 27fe3bd6 (session commander 717a)

- **Done:**
  - Wave 1 to Wave 5A merged on `main` (PRs #69 to #98):
    - #69 (`579ad92`, 717a-1): `viewsesh-bot[bot]` `merge_app` entry in
      `.github/bot-authors.json`.
    - #70 (`cdb359e`, 717a-4): `tools/md-lint` (`lint:md`, `lint:dupes`,
      `lint:instructions`, `ci:doc-review`).
    - #71 (`3f1e784`, 717a-2): `D717a-001` to `007`,
      RFC-0004/0005/0008/0010/0014 amendments and checked-in harness
      `permissions.allow` rules.
    - #72 (`b8fb38b`, 717a-3): RFC-0012 v1.18 search results architecture and
      RFC-0011 v1.7 updates.
    - #73 (`d1af071`, 717a-7): cross-platform `scripts/bootstrap.sh` and
      `scripts/bootstrap.ps1` twins.
    - #74 (`c144fd0`, 717a-6): Wave 2A tooling polish (`attest` schema, `agy`
      model key, workflow hardening, `agent-sync` parity).
    - #75 (`40d4c9d`, 717a-5): 30-day age-gated dependency update research
      (RFC amendments held behind RFIs `717a-7` to `10`).
    - #76 (`cf26df8`, 717a-9): indexed Accepted RFCs in `docs/features.json`
      and updated synthetic fixtures.
    - #77 (`cad5437`, 717a-8): local macOS signing, notarization and stapling
      in RFC-0008 v1.21 (`REQ-BLD-117` to `127`), RFC-0010 v1.9 and RFC-0004
      v1.23 (`REQ-SEC-165`).
    - #78 (`8ae7489`, 717a-11): `@viewsesh/trace` (`npm run trace`) and
      `@viewsesh/features` (`npm run features:check`).
    - #79 (`dd593fa`, 717a-13): `ci:pr-metadata`, `ci:pr-size`, compliance
      PR-body gate and `attest squash-body` trailer validation.
    - #80 (`17d9b72`, 717a-12): `red-first`, `test-integrity` and
      `features-diff` PR gates (`REQ-BLD-043` to `048`).
    - #81 (`3949fae`, 717a-10): 15 area rules, 7 context profiles, v0.0
      skills (`verify`, `tdd`, `pr-ship`) and extended `tools/agent-sync`.
    - #82 (`6ff004e`, 717a-15): `tools/repo-check` threat-table, README
      platform-table and CODEOWNERS checks (`REQ-SEC-150`, `159`,
      `REQ-BLD-067`, `070`, `REQ-PRC-005`, `006`).
    - #83 (`815f0a8`, 717a-14): committed `.github/rulesets/`,
      `.github/settings.json` and `@viewsesh/repo-settings` (`REQ-BLD-056`
      to `058`, `116`).
    - #84 (`74486f9`, 717a-16): `tools/agent-hooks` `subagent-context` and
      cross-harness `session-context`, `format-on-edit` and `check-on-stop`
      hooks (`REQ-HRN-008` to `012`, `025`, `026`, `028`, `044`, `056`,
      `255`).
    - #85 (`cc5f919`, 717a-17): reconciled cross-RFC citations, cleared
      `lint:instructions` findings, accepted RFC-0011, 0012, 0014 and 0015
      under `D7141-071` (`D717a-008` to `011`, `design-principles.md` v1.38)
      and promoted six passing features in `docs/features.json`.
    - #86 (`9b0c4f1`, 717a-19): wired `.github/workflows/pr.yml` (`pr-ok`
      gate), `platforms.yml` bootstrap job, `agents/risk-tiers.json`,
      `.github/CODEOWNERS`, `check:codeowners` and `package.json` scripts.
    - #88 (`7d7e525`, 717a-21): aligned `ci:pr-metadata` with RFC-0015 v1.1,
      checked context profiles with `lint:instructions`, polished docs and
      indexed RFC-0011, 0012, 0014 and 0015 in `docs/features.json`
      (1,348/1,394 active requirements).
    - #89 (`c263e09`, 717a-18): hardened `test-first` hook across Claude
      Code, Cursor, agent CLI 2.x and Antigravity (`REQ-HRN-061` to `064`).
    - #90 (`4df6080`, 717a-20): wired Claude Code and Cursor hooks and
      validated cross-harness hook parity (`harness-hooks.test.ts`).
    - #91 (`0ca257d`, 717a-22): `agents/gate-modes.json`, `tools/agent-gates`
      (`gates:review`), `harness:scheduled`, `harness:status` and Windows
      bootstrap exit fix.
    - #92 (`7c48d20`, 717a-23): Wave 3 polish (`.gitignore`
      `.test-first-bypass`, `codeowners.ts`, `corpus-guard.ts`,
      `test-first.ts`), 100% feature coverage (1,394/1,394 active
      requirements) and `docs/traceability.md` refresh.
    - #93 (`f899bc4`, 717a-24): `harness-eval` live and behavioural runners,
      runtime wiring and deterministic `harness-eval.yml`.
    - #94 (`94fe7df`, 717a-25): Wave 5A `@viewsesh/core` foundation (paths,
      hash, SQLite store).
    - #96 (`bc2ef53`, 717a-26): `D717a-012` to `017`, `design-principles.md`
      v1.39 and unified RFC amendments (RFC-0004, 0007, 0008 and 0014: 13 new
      active requirements, 11 superseded; RFC-0001, 0005, 0012 and 0015
      alignments).
    - #97 (`d1960b8`, 717a-29): Windows path dialect and git `autocrlf` test
      fixes (Issue #95).
    - #98 (`40ca9d7`, 717a-27): `tools/build-info`, `lefthook@2.2.1`,
      `ci:release` and `release.yml`.
  - Applied live `npm run repo:settings` against `nobul-tech/viewsesh` with
    zero drift (`D717a-004`), activating the `main` and `v* tags` rulesets
    (`ci-ok`, `pr-ok` and CodeQL required on `main`) and protected `release`
    environment controls.
  - Wave 5B to Wave 5F-1 and tooling automation merged on `main` (PRs #99 to
    #121):
    - #99 (`11a1806`, 717a-32): stripped `/^GIT_/i` environment variables in
      git helpers and temp-repo tests.
    - #100 (`80d06d1`, 717a-31): RFC-0013 structured `ProductLogger` in
      `@viewsesh/core`.
    - #102 (`c11b8d8`, 717a-28): ingest router and Claude Code JSONL adapter.
    - #104 (`8ec8b56`, 717a-30): `/merge`-only `merge.yml`, `ci:merge`,
      `repo-settings` and `pr-ship` (`D717a-012`, `REQ-BLD-134` to `136`),
      `REQ-BLD-128` (`red-first.ts`), `REQ-HRN-105` (`attest squash-body`),
      `REQ-SEC-166` citation sync and `docs/features.json` 100% active
      requirement sync.
    - #105 (`e28f278`, 717a-33): host OS path semantics for default `fsOps`
      in `ProductLogger` (Windows Issue #103 fix).
    - #106 (`f5821b5`, 717a-34): Codex CLI ingest adapter.
    - #107 (`655ddbf`, 717a-36): single-source `.github/tool-pins.json`,
      `check:pins` and `ci:dependency-gate` (`REQ-SEC-166`, `REQ-BLD-081`,
      `130` to `132`).
    - #108 (`bde1fc6`, 717a-37): isolated foreign-SQLite parse worker and
      Antigravity ingest adapter.
    - #109 (`8533159`, 717a-39): `D717a-018` and `D717a-019`
      (`docs/decisions.md` v1.48, `docs/design-principles.md` v1.40),
      RFC-0005 v1.14 (`REQ-HRN-285` to `288`), removed `check-on-stop` `Stop`
      hook across Claude Code, Cursor and Antigravity, and added `<10 ms`
      `SessionStart` dependency staleness check in `session-context`.
    - #110 (`3020909`, 717a-41): Cursor CLI ingest adapter (completing all
      four v0.1 ingest adapters).
    - #111 (`dfc2235`, 717a-40): automated `ci:pin-bump`, `pins.yml` and
      daily grouped `.github/dependabot.yml` (`REQ-BLD-129`, `133`,
      `REQ-HRN-151`).
    - #113 (`d8f3305`, 717a-35): RFC-0009 session exports (Markdown, HTML,
      JSON, deterministic zip and batch custody).
    - #114 (`83794ed`, 717a-38): RFC-0012 offline keyword and semantic search
      with derived index.
    - #115 (`08955b1`, 717a-42): store persistence, deduplication wiring and
      offline `verifyLibrary` (completing `@viewsesh/core`).
    - #116 (`9f495f6`, 717a-45): first-install publisher baseline check in
      `ci:dependency-gate` and TAP title unescaping.
    - #117 (`7c499cc`, 717a-43): `@viewsesh/cli` foundation (`ingest`,
      `list`, `show`, `diagnostics`, location checks and stream escaping).
    - #118 (`1ca5fac`, 717a-48): `parseTapTitle` TAP unescaping fix in
      `ci:test-integrity`.
    - #119 (`325cba5`, 717a-47): bumped dev tooling (`@biomejs/biome` 2.6.7,
      `markdownlint-cli2` 0.24.1) and isolated `lefthook`.
    - #120 (`204698e`, 717a-46): `@viewsesh/cli` `export`, `search` and
      `verify` subcommands and removal of direct `node:sqlite` imports
      (completing all seven v0.1 CLI commands).
    - #121 (`cfd0762`, 717a-49): scaffolded `@viewsesh/desktop`
      (`apps/desktop/`), added pure `@viewsesh/core` subpath exports and
      `PRODUCT_NAME`/`APP_ID` (`REQ-BLD-075`), wired `fsevents@2.3.3: false`
      and `apps/*/test/` test globs into root `package.json`, implemented the
      Electron main-process security shell and hardened preload drop bridge,
      and promoted `F-SEC-350` to `passing` in `docs/features.json`.
  - Mission 717a-50-features-and-progress-consolidation (PR #124, `7ebe96d`):
    audited all 80 failing features in `docs/features.json` against live
    passing tests, entry points and CI workflows on `main` (`cfd0762`) under
    `P8`, promoting 7 fully proved features (`F-SEC-151`, `F-BLD-068`,
    `F-BLD-081`, `F-BLD-091`, `F-ING-006`, `F-SEC-100`, `F-CLI-100`) to
    `passing` (43 passing, 73 failing; 116 total; 684 of 1,397 active
    Accepted-RFC requirements traced to tests).
  - Wave 5F-2, Wave 5F-3 and follow-up closures merged on `main` (PRs #123,
    #125, #126, #131 to #133; 55 PRs, #69 to #133, merged through
    `5e8f179`):
    - #123 (`cf59e24`, 717a-49 follow-up): used host platform and OS paths in
      desktop security tests (`Fixes #122`).
    - #125 (`b78ec80`, 717a-54): wired harness-native blob hash verification
      (`REQ-ING-016`, `017`, `REQ-PRV-028`) into `verifyLibrary` and
      `viewsesh verify`.
    - #126 (`bff7279`, 717a-53): wired `harness-status` in `harness-eval.yml`
      (`D717a-017` Plan B) and non-blocking `harness-review` in `release.yml`,
      promoting `F-HRN-238` to `passing` (44 passing, 72 failing); live
      `harness-status` opened RFC-0014 issues `#127` to `#130` (overdue Claude
      Code, Cursor and Antigravity evaluations plus harness review due
      `2026-12-13`).
    - #131 (`6b11c80`, 717a-51): implemented Wave 5F-2 RFC-0010 isolated
      update worker, verifier, scheduler, installer, placeholder key record
      and `REQ-SEC-309` Biome lint rules (23 desktop update unit tests and 2
      `repo-check` lint-fixture tests).
    - #132 (`6c545b8`, 717a-55): registered `export.failed`,
      `search.completed` and `index.set-aside` log events in `@viewsesh/core`
      and wired CLI `ProductLogger` callbacks.
    - #133 (`5e8f179`, 717a-52): implemented Wave 5F-3 desktop renderer core
      (`render-value`, `content-ast`, `content-renderer`, `session-view`,
      `provenance-band`) with 16 unit tests.
  - Mission 717a-57-features-and-progress-consolidation-2 (shipped in
    session 65ce, entry above): audited the 72 failing features in
    `docs/features.json` on `5e8f179` under `P8`, promoted none and returned
    `F-ING-006` to `failing` (`D65ce-005`; 43 passing, 73 failing; 116
    total), recording factual notes on `F-ING-012`, the RFC-0010 update
    features, the renderer and logging.
- **Next:**
  1. Complete Wave 5F-4 desktop UI screens, accessibility and theme tokens
     (`v0.1`, in flight under `717a-56-wave5f4-desktop-ui-screens-a11y`),
     followed by Wave 5F-5a and 5F-5b (`v0.1`) live Electron IPC,
     `utilityProcess` and `configureHostResolver` wiring, startup
     `cleanupStaleUpdates` (`REQ-SEC-316`), export dialog, Playwright HTML
     checks (`F-EXP-203`, `F-EXP-212`) and E2E suites (`F-UI-*`, `F-UPD-*`,
     `F-SEC-300`, `F-SEC-304`, `F-SEC-001`).
  2. Schedule-gated `v0.1` milestones (`D7141-094`, `D717a-005`): upgrade
     `lefthook@2.2.4` on or after `2026-12-26`, and execute Wave 5F-6
     desktop packaging with Electron Forge `8.0.1` and 9 `@electron/fuses`
     on or after `2027-01-07`.
  3. Work through live RFC-0014 `harness-status` issues `#127` to `#130`
     (`v0.0`): run scheduled local Claude Code, Cursor and Antigravity
     evaluations and complete the `2026-12-13` harness review.
  4. Close remaining tooling and coverage gaps: `npm run verify` (`F-HRN-060`,
     `v0.0`), PR-range `trailers` (`F-BLD-054`, `v0.0`), `gates.yml` and
     `ci.yml` `check` job (`F-BLD-050`, `v0.0`), repository-wide `lint:dupes`
     (4 pre-existing sentences) and `lint:md` findings (`F-HRN-005`, `v0.0`),
     and remaining partially tested core, logging (`F-LOG-001`) and CLI
     requirements (`v0.1`).
- **Blocked:** only the schedule gates in Next item 2.

## 2026-12-11: session 893905db (session commander 40ff)

- **Done:**
  - Phase 1 (session 7141 handoff and Antigravity research, 2026-12-10 to
    2026-12-11): merged #53 (`60efe56`, 7141 wind-down progress log), #48
    (`a31b6dd`, RFC-0008 v1.16 gate and scheduled eval jobs), #54
    (`116bc1c`, empirical Antigravity harness research), #45 (`96f6185`,
    RFC-0014 v1.2 scheduled evals and profile probes), #47 (`23d9bdb`, CI
    pinned checksum-verified Node and tools, one-time size exception
    D40ff-007), #51 (`2525ff3`, `codeql.yml` with generator findings
    triaged), #56 (`765a3f6`, structural Biome 2.6.6 format pass), #55
    (`5287e89`, D40ff-001 to 008, `design-principles.md` v1.35 and
    `.guard-allow`), #57 (`729857b`, D40ff-009 to 011,
    `design-principles.md` v1.36, `compliance-verifier.md` and
    `rfc-writer.md` prompts) and #25 (`589619f`, strict TypeScript 7.0.2,
    `@types/node` 26.6.6, Biome lint and format, test tiers and
    Python-oracle runner).
  - Phase 2 (RFC-0015 and Antigravity, attestation and merge RFC
    amendments): merged #58 (`1225ab4`, Proposed RFC-0015 v1.0 and
    `agentic-development.md` marked non-authoritative), #59 (`55cb4e4`,
    RFC-0007 v1.4, RFC-0008 v1.19 and root `AGENTS.md` for Option B
    multi-paragraph squash parsing, `merge.yml` and `agy`) and #60
    (`a036251`, RFC-0005 v1.9, RFC-0004 v1.21, `credential-deny-rules.md`
    v1.5 and RFC-0014 v1.3 for Antigravity, over-budget actions, and the
    verifier and writer prompts).
  - Phase 3 (test-first implementation and live verification): merged #61
    (`8c572db`, Option B `attest check-commit`, `agy.ts` attestation
    adapter and `ci.yml` `trailers` `pull-requests: read`), #63
    (`e496cbe`, Antigravity `--via agy` hooks and `credential-guard`), #62
    (`0e44b6d`, `tools/agent-sync`, `.agents/` artifacts and
    `compliance-verifier.md` for `.claude/` and `.cursor/`) and #64
    (`d323eac`, curated `.github/workflows/merge.yml`, `ci:merge` and
    repo-wide REQ-SEC-160 and 161 workflow checks).
  - Live `agy` 1.5.28 end-to-end verification (6 of 6 passed):
    `credential-guard` denied `Credentials.json`; `corpus-guard` denied
    `leak.jsonl`; `always_on` `.agents/rules/design-principles.md` loaded
    P1; `session-context` wrote `.git/agent-attestation/<id>.json`
    (`conversationId`, `rootConversationId`, `model`); `check-on-stop` ran
    `npm run check` without looping; `--agent compliance-verifier` loaded
    strictly read-only.
  - Post-merge `ci`, `codeql` and `platforms` (`xcode-27`, `windows-2025`)
    workflows passed on `origin/main` at `0e44b6d` and `d323eac`, including
    pinned Python 3.15.3 checks across Linux, macOS and Windows runners.
  - Always-loaded character counts verified under the 24,000-character
    budget (REQ-HRN-275), relieving session 7141's Cursor budget crunch
    (23,985 -> 22,330; Claude Code 22,111; Antigravity 21,647).
  - Session close-out bookkeeping and follow-ups (mission
    40ff-18-progress-followups): added F-HRN-012, F-HRN-013 and F-BLD-113
    as `passing` in `docs/features.json`; aligned
    `.github/PULL_REQUEST_TEMPLATE.md`, `agents/prompts/code-reviewer.md`,
    `agents/prompts/compliance-verifier.md`, `rfcs/README.md`,
    `docs/engineering/tool-evaluations/README.md` and `.gitattributes`
    (`linguist-generated=true`); synced generated harness files with
    `npm run agents:sync`.
- **Next:**
  1. Finish `docs/7141-78-results-rfc`: bring `main` in, carry out the
     RFC-0012 v1.18 plan (REQ-SRC-327 to 354) and #50's RFC-0011 updates,
     then run round-2 design review, doc reviews, pull request and merge.
  2. Mission 7141-84 (macOS signing, D7141-156): update RFC-0008 (starting
     at REQ-BLD-116, since REQ-BLD-111 to 115 shipped in v1.19), RFC-0010,
     and RFC-0004 T13 and T21.
  3. Accept RFC-0011, 0012, 0014 and 0015 once their follow-ups land.
  4. Configure the GitHub App (`VIEWSESH_APP_ID`,
     `VIEWSESH_APP_PRIVATE_KEY` and a `"merge_app": true` entry in
     `.github/bot-authors.json`, D7141-122) to activate `merge.yml`,
     `pins.yml` and `release.yml`.
  5. Build the remaining scaffolding: `agents/rules/`, `agents/profiles/`,
     `tools/md-lint` (`lint:md`, `lint:dupes`, `lint:instructions`),
     PR-range `ci:trailers` (F-BLD-054), `ci:pr-provenance`,
     `ci:pr-metadata`, `ci:pr-size` (`agents/risk-tiers.json`) and
     `packages/core`.
  6. Complete remaining carry-over items from session 7141's queue:
     `docs/features.json` updates (replace REQ-SEC-307 with 316 and add
     accepted RFC features), spikes and dated dependency re-pins
     (D7141-094).
- **Blocked:** GitHub App creation for `merge.yml`, `pins.yml` and
  `release.yml` awaits the commander (D7141-122); local macOS still lacks
  `python3.15` (D7141-137), while Linux, macOS and Windows CI pass.

## 2026-12-10: session 64a39e81 (session commander 7141), wind-down

- **Done:**
  - Merged and checked (author `nobul-jose`): #42 (`964330e`, RFC-0012
    v1.17 with the Mac targets, RFC-0002 v1.17), #44 (`a71d4b8`, RFC-0005
    v1.7 context profiles, D7141-151 and 152), #46 (`121e6b8`, export
    memory v1.3), #49 (`495cbd7`, research 7141-79: blink-8M and the Mac
    reference numbers; every RFC-0001 target passes at 120 Hz) and #50
    (`e1bb7e0`, RFC-0001, 0002, 0003, 0004 and 0013 accepted, D7141-153
    to 162). Merged after wind-down: #52 (`7a412a4`, tool records; its
    `trailers` push check failed for missing trailers).
  - The commander reserved the npm name `viewsesh`, installed Apple's
    G2 intermediate (his Developer ID identity is valid) and keeps the
    notary key in his keychain (D7141-153).
  - On the commander's order ("lets wind down"), every mission pushed its
    work, commented each open pull request's state and stopped. Work
    continues in Cursor and the agent CLI.
- **Next** (each pull request's comment holds its remaining steps):
  1. Branch `docs/7141-78-results-rfc`: merge `main` in, apply its plan
     (RFC-0012 v1.18, REQ-SRC-327 to 354) and the RFC-0011 items from
     #50, design round 2, doc reviews, pull request, merge.
  2. #45 (RFC-0014 v1.2): merge `main` in, recount the always-loaded
     text, CI, merge.
  3. #48 (RFC-0008, gates): doc review, merge `main` in; `main` already
     holds RFC-0008 v1.15 (#50), and both #48 and #47 write v1.15, so the
     first to merge takes v1.16 and the second v1.17.
  4. #47 (CI): its code review failed on 436 changed lines on tier-3
     paths (split, or an exception from the commander) and on a prefix
     match of `./.github/actions/setup-node` in `workflows.ts`; then #51
     (CodeQL), the Biome-format structural pull request and #25.
  5. Relaunch mission 7141-84 (macOS signing, D7141-156: RFC-0008
     REQ-BLD-111 on, RFC-0010, RFC-0004 T13 and T21).
  6. Accept RFC-0011, 0012 and 0014 once their pull requests merge.
  7. The rest of the scaffolding, `docs/features.json` (replace
     REQ-SEC-307 with 316; the accepted RFCs' features) and the spikes,
     as the entry below lists.
- **Blocked:** CPython 3.15.3 waits for a uv release. The always-loaded
  text is 15 characters under REQ-HRN-204's 24,000 in Cursor (23,985), so
  the next change to the principles moves text out first.

## 2026-12-09: session 64a39e81 (session commander 7141)

- **Done:**
  - The commander confirmed the order of work (RFI 7141-35: "go"): leak
    guards and the first push, then scaffolding and RFC-0005, then spikes,
    then splitting compound requirements (m19, m30), then accepting the
    RFCs. That order replaces the "Next" list of the entry below.
  - Seven missions launched in parallel, each in its own worktree and
    branch, all told to read this log, the decisions, the principles and
    every RFC: 7141-26 (leak guards, test-first), 7141-27 (the verified
    leak check of every tracked file and every commit), 7141-28
    (`docs/research/README.md`), 7141-29 (evaluations of gitleaks,
    secretlint, lefthook, markdownlint-cli2, zizmor and actionlint),
    7141-30 (governance files), 7141-31 (evaluations of the app stack) and
    7141-32 (Node's permission model and `node:sqlite` capabilities, m12).
  - RFC-0007 gains a versions list.
  - 7141-28 merged: `docs/research/README.md` indexes the 15 research
    files; agentic-development v1.5 drops its "Research index" backlog row.
  - Decisions D7141-054 (`LICENSE` holder: "nobul-tech and viewsesh
    contributors") and D7141-055 (`info@nobul.tech` for every published
    contact); principles v1.5, RFC-0004 v1.5 (REQ-SEC-158 names both
    channels).
  - 7141-30 merged: README, LICENSE, SECURITY, CONTRIBUTING, code of
    conduct, PRIVACY, PR template, issue forms, fixtures policy. RFC-0001
    says where the library-location setting lives; RFC-0002 says what an
    export's custody data names.
  - 7141-32 merged: Node's permission model does not confine `node:sqlite`
    or native code; it stays as a seat belt for the CLI (RFC-0001
    REQ-SEC-021, threats T3, T4 and T6). All four REQ-STO-005 capabilities
    work on Node 26.3.1. The packaged `--cli` mode needs `utilityProcess`
    for its parse process.
  - Sitrep and gap analysis for the commander; 7141-33 writes RFC-0008
    (repository, build and release) and 7141-34 audits the gaps
    independently.
  - RFC acceptance does not need the push: RFC-0000 accepts by merging a
    PR, but RFC-0000 itself was accepted without one. RFI 7141-47 asked the
    commander to accept by his word (answered at turn 45: D7141-056); IDs
    freeze on acceptance (D7141-041), so RFC-0001 to 0004 wait for the m19
    and m30 splits.
  - The commander created `github.com/nobul-tech/viewsesh` (public, empty,
    created 2026-12-09T01:15Z). Secret scanning, push protection, private
    vulnerability reporting and Dependabot were off; RFI 7141-48 asked to
    turn them on before the first push (done at turn 45, below). No remote
    is configured locally yet, so no mission can push by mistake.
  - Merged: 7141-29 (eight tool evaluations), 7141-27 (the verified leak
    check: no secret, private name or corpus text in 31 commits; six
    research passages made neutral), 7141-31 (twelve app-stack evaluations;
    Electron Forge recommended), 7141-33 (RFC-0008 Proposed v1.0, 73
    requirements). Gap audit 7141-34: 36 gaps and 10 contradictions, routed
    to missions and RFIs.
  - The commander's turn-45 answers recorded as D7141-056 to 068; principles
    v1.6. GitHub settings on (D7141-075): secret scanning, push protection,
    private vulnerability reporting, Dependabot alerts and security updates,
    Discussions; wiki off. gitleaks 8.30.1 installed and its Phase 2 test
    passed; a redacted scan of every commit and branch found no leak.
  - Wave 2 launched: 7141-35 (credential deny rules, code-reviewer
    prompt), 7141-36 (RFC-0009, session exports: one or many sessions, zip,
    HTML, Markdown, JSON), 7141-37 (RFC-0010, seamless updates), 7141-38
    (RFC-0008 v1.1 with the turn-45 decisions; RFC-0007 commit
    identities). ID ranges for RFC-0009 and RFC-0010 reserved.
  - Turn 46: decisions D7141-069 (the ten app-stack tools approved),
    D7141-070 (security releases may be younger than 30 days; Electron
    45.6.2), D7141-071 (the commander delegates RFC acceptance to the
    session commander) and D7141-072 (message content renders formatted
    through a safe renderer; code and command output keep their layout);
    principles v1.7. Missions 7141-36 and 7141-38 were told.
  - Merged after turn 46's decisions: 7141-26 (the corpus guard with 65
    tests, `.gitignore`, `.gitattributes`, `.guard-allow`, the CI `guard`
    job), 7141-37 (RFC-0010), 7141-36 (RFC-0009), 7141-35 (deny rules in
    `.claude/settings.json`, `.cursor/cli.json` and `.cursorignore`; the
    code-reviewer prompt), 7141-38 (RFC-0008 v1.1, RFC-0007 v1.2, RFC-0004
    v1.6, RFC-0001 v1.7), 7141-41 (synthetic fixture generators, 64 cases),
    7141-42 (Phase 2 status in every tool record), 7141-44 (RFC-0002 v1.9,
    RFC-0003 v1.4, RFC-0005 v1.2, RFC-0010 v1.2, methodology v0.8) and
    7141-47 (the GitHub Actions record). 7141-40 ran the Phase 2 tests;
    decision audit 7141-39 gave D7141-073 to 077, and 7141-43 quoted the
    commander's words in the decision sources.
  - RFC-0007 v1.2 accepted (D7141-078), the first acceptance under
    D7141-071; D7141-079 (tool records, like research notes, skip
    `lint:dupes`) and D7141-080 (the 30-day age rule covers runtimes and
    Actions); principles v1.11.
  - A handoff (v2.0) was printed before the second compaction of
    2026-12-09; after it, the session commander re-read the rules, guides,
    principles, decisions, this log and RFCs 0000 to 0010.
  - 7141-46 merged: RFC-0008 v1.2 (REQ-BLD-087 to 093: transitive age
    checks, toolchain pins, strict fuses, merge-commit secret scans), a
    Platforms section in every tool record, Erratum and Since markers in six
    research notes; research index v1.3 (an Erratum may cite a later record)
    and tool-evaluation index v1.5. Mission 7141-49 writes the Node and
    Python records that D7141-080 requires for 7141-45's pins.
  - 7141-48 merged (39c51cb): RFC-0001 v1.8, RFC-0009 v1.2 and RFC-0004
    v1.7 (T10 names concurrent writers) in step with RFC-0002 v1.9; deny
    rules for the leading-dot Gemini token names and `state.vscdb` copies.
    The two missions' proposals followed (d4d58b7): RFC-0002 v1.10,
    RFC-0001 v1.9, RFC-0004 v1.8 (REQ-BLD-087 to 093 mapped to threats) and
    RFC-0008 v1.3. Mission 7141-50 reviews RFC-0005 and RFC-0009 for
    acceptance and doc-reviews the session commander's unreviewed edits.
  - 7141-49 merged into `main` (5e35c74): the Node and Python records. RFI
    7141-49-1 asks the commander to approve Node 26 and Python 3.15, whose
    pins fail the age or advisory rules as they stand.
  - 7141-50 merged: RFC-0005 v1.3 is "not yet" (its duplicate-sentence
    check would always fail on generated files) and RFC-0009 v1.3 "accept
    after fixes"; both got wording fixes, and the session commander's
    edits got their doc reviews. D7141-081 exempts generated files from
    `lint:dupes` and per-file review; principles v1.12. Mission 7141-51
    applies the requirement-text fixes to both RFCs before acceptance.
  - The commander's turn-48 answers recorded as D7141-082 to 092
    (principles v1.13): Node 26 and Python 3.15 approved; D7141-058's
    exceptions; GitHub through his authenticated tools; Ubuntu 26.04 and
    24.04 only, macOS on Apple silicon; two design-review rounds; merges
    whenever they make sense; a handful of real sessions for local QA; an
    empty agent CLI allow list; macOS signing (he is enrolled), one update
    key on his machine, apt in v0.2, Windows updates if the Smart App
    Control spike passes; no syntax colouring in v0.1; worktrees until the
    session ends. The repository description is set; the stray npx cache
    entry is in the Trash.
  - The commander's turn-49 answers recorded as D7141-093 to 096
    (principles v1.14): GitHub's three setup Actions approved by explicit
    exception; exact pins moved by automated pull requests, the rule held
    by RFC-0008 (no separate release-schedule RFC); pull requests gate
    only on fast Linux checks and a local `npm run check`, macOS and
    Windows after a merge or nightly, Phase 2 tests local; scope labels on
    seven decisions. Missions running: 7141-51 (RFC-0005, 0009, 0008 and
    0001 fixes, D7141-082 to 086 and 093 to 095 in RFC-0008), 7141-52
    (RFC-0010 and RFC-0004 follow D7141-084, 085 and 090) and 7141-53 (the
    held CI branch and every non-RFC document follow D7141-082 to 096).
  - 7141-52 merged: RFC-0010 v1.3 (one manifest key, REQ-SEC-315 for key
    changes, macOS automatic from the first signed build, Windows only if
    the Smart App Control spike passes, apt in v0.2) and RFC-0004 v1.9;
    then RFC-0004 v1.10 (T13's residual risk) and RFC-0010 accepted
    (D7141-097; principles v1.15).
  - 7141-53 merged, bringing 7141-45's CI with it: pull requests gate on
    Linux (Ubuntu 24.04 and 26.04); `platforms.yml` runs macOS and
    Windows after each merge and nightly and opens an issue on failure;
    Dependabot daily with a 30-day cooldown; README, AGENTS.md (with the
    hard rule that no tracked file names a person's own address),
    CONTRIBUTING, PRIVACY, SECURITY and agentic-development v1.8 follow
    D7141-082 to 096. Its code review "failed" only for lack of tests that
    arrive with the scaffolding, so it merged under D7141-087. RFC-0010's
    features joined `docs/features.json` (F-UPD-001 to 004, F-SEC-300 and
    304). 277 tests pass on `main`.
  - 7141-51 merged: RFC-0005 v1.4, RFC-0009 v1.4, RFC-0008 v1.4 (the
    Linux-only gate, `platforms.yml`, daily Dependabot, new REQ-BLD-094
    to 096, Ubuntu 26.04, D7141-083's languages), RFC-0001 v1.10 (CLI
    floor Node 24.22.3), tool-evaluation index v1.8. RFC-0005 v1.4 and
    RFC-0009 v1.5 accepted (D7141-098, 099; principles v1.16); their
    features joined `docs/features.json`. Accepted now: RFC-0000, 0005,
    0007, 0009, 0010.
  - The commander's turn-51 answer recorded as D7141-100 (principles
    v1.17): the v0.2 apt repository gets its own GPG key on his machine;
    mission 7141-54 marks RFC-0010's question answered. Turn 52:
    D7141-101 (principles v1.18): Windows 11 means the two newest feature
    updates (25H2 and 26H2 today); 7141-54 carries it into RFC-0008 and
    README.
  - 7141-54 merged: RFC-0001 v1.11 and RFC-0008 v1.5 name the floor Node
    through `.github/tool-pins.json`; a probe showed Claude Code and the
    agent CLI 1.x both deny a named GitHub MCP tool, so REQ-BLD-073 covers
    such tools; `code-reviewer.md` reports pre-scaffolding requirements
    as `followed`; RFC-0004 v1.11, RFC-0010 v1.4 (status text), the
    runtime and markdownlint records, agentic-development v1.9 and README
    follow D7141-082 to 101. Its independent doc review of the session
    commander's own edits was applied (principles v1.19, decisions v1.30,
    this entry).
  - Leak re-check of `main` at 6b47d6e: clean (gitleaks over the tracked
    tree; its two history hits are the synthetic fixture key the squash
    removes; 37 new fragment matches since run-cefea9b, all generic code,
    public text or this repository's own probe output). Turn 53: the
    commander gave the go for the first push ("55) go") and declined
    REQ-BLD-073's release-action deny rules for now ("54-1) no",
    D7141-102, principles v1.20).
  - 7141-55 merged: RFC-0008 v1.6 wording fixes (D7141-017 and 102
    applied). Its independent reviewer said "not yet", so RFC-0008 is not
    accepted yet; its requirement findings come first (Next 2).
  - First push: the final leak re-check was clean, and `main` was squashed
    to one root commit (D7141-066), the earlier history kept on the
    commander's machine. GitHub's repository uses SHA-256 object hashes,
    so on his word ("56-1) option b") the commit was recreated from the
    identical tree in a SHA-256 repository, every file compared byte for
    byte, and pushed. The working checkout at `~/repos/viewsesh` is now
    that repository; the SHA-1 one is archived at
    `~/repos/viewsesh-sha1-archive` ("do the swap now"). The first `ci`
    run (48253568293) failed in `guard`: its push range step skipped a new
    branch only when GitHub's all-zero "before" commit had 40 digits, and
    a SHA-256 repository sends 64. PR #1 skips on `github.event.created`
    instead; it passed review and CI and merged (4ca7166), and the next
    push run on `main` (48254583275) ran the range step and passed. `ci`,
    `platforms` (macOS, Windows) and Dependabot are green on `main`.
  - After the third compaction of 2026-12-09, the session commander re-read
    every RFC, the decisions, the principles and the session's record, and
    settled acceptance review 7141-55's open points: B1 and N1 (REQ-BLD-073
    names the GitHub MCP server `github` and the `gh repo edit`, `gh secret`
    and `gh variable --env release` call forms; the deny rules still wait,
    D7141-102), B2 (Windows 11 25H2 on x64 stays untested and the release
    notes say so, P8), N2 to N6 and N8. RFC-0000 itself is not edited:
    RFC-0008's amendment replaces its line on changing accepted RFCs.
    Mission 7141-58 applies them (RFC-0008 v1.7, RFC-0004 v1.12); mission
    7141-59 makes the follow-ups to the accepted RFC-0005, 0009 and 0010
    by pull request (D7141-056), REQ-HRN-042's `followed` result under a
    new ID, REQ-HRN-045, since accepted IDs are frozen (D7141-041).
  - 7141-58 merged (PR #3, rebase; RFC-0008 v1.7, RFC-0004 v1.12; `main`
    d8b2c09) and 7141-59 merged (PR #4, rebase; RFC-0005 v1.5 with
    REQ-HRN-045 superseding REQ-HRN-042, RFC-0009 v1.6, RFC-0010 v1.5,
    whose status text says REQ-BLD-073's deny rules are not in place,
    D7141-102; the MCP deny syntax in `credential-deny-rules.md`; the
    front-matter exemption in `doc-reviewer.md`; `main` 86d706a). The
    RFC-0010 follow-up is the one 7141-58's RFI 2 asked Next 1 to list,
    so that RFI is settled. PR #4 merged 44 seconds before the squash
    decision reached its mission, and stays as it is. Of its two
    follow-ups, "superseded requirements owe no test" is done by RFC-0008
    v1.8's REQ-BLD-041 and 042 in mission 7141-60's documents pull
    request; the other is Next 1.
  - The commander's decision D7141-103 (RFI 7141-82, the merge method):
    squash only (principles v1.22). Mission 7141-60 writes the documents
    pull request (RFC-0007 v1.3 with REQ-HRN-100 and 101, RFC-0008 v1.8,
    RFC-0004 v1.13, AGENTS.md, CONTRIBUTING, agentic-development), then
    the `attest` tool test-first.
  - The commander's answers: RFI 7141-83 (which GitHub identity merges,
    since `info@nobul.tech` belongs to an account other than the merging
    one) gives D7141-104: a pull request with any agent commit lands as a
    squash commit authored by the merging account, its message carrying
    the agents' attestations. D7141-104 first named the merging account's
    GitHub noreply address, but GitHub refused it as
    `gh pr merge --author-email` ("Invalid email address"), and PR #5 did
    not merge. On RFI 7141-89 (which address to use instead) he chose his
    own address for now (principles v1.24). The post-merge check now
    compares the GitHub login of the squash commit's author with the
    pushing account's (RFC-0007 REQ-HRN-101). RFI 7141-84 (turning rebase
    and merge commits off in the repository's settings once the first
    tool-built squash merge succeeds): yes. RFI 7141-85 (the `rfc` label):
    yes, the label exists. RFIs 7141-82 to 85 were asked in the session
    as RFIs 7141-57 to 60 and renumbered, those numbers being taken by
    the RFIs of turns 45 and 46.
  - PR #5 squash-merged as 83f2e02, the first squash merge: GitHub accepted
    the address the commander chose, the commit's author resolves to the
    merging account's GitHub login, and its message carries five distinct
    attestations. Rebase and merge-commit merges are now off in the
    repository's settings (RFI 7141-84). PR #6 adds the `attest` tool
    (`squash-body`, `check-commit --author-login`; REQ-HRN-023, 100 and
    101): its tests were committed red first, then the code; `ci.yml`
    gains the `trailers` push run and `features.json` F-HRN-010. Code
    review 9615-12 failed it for missing guard-branch tests, which were
    added; verification 9615-13 found 0 findings over PRs #1 to #4.
  - Mission 7141-60 done: PRs #5 (documents) and #6 (the `attest` tool)
    squash-merged as 83f2e02 and 4be661f, and the repository allows
    squash merges only. F-HRN-009 and F-HRN-010 are `passing`: every
    listed test passed on `main` at 4be661f in `ci` run 48368434523
    (Ubuntu 26.04 and 24.04) and `platforms` run 48368434429 (macOS 27,
    Windows Server 2025).
  - The commander's search request and answers recorded as D7141-105
    (semantic search with open-source BERT-class models run locally, and
    keyword search that forgives misspellings; keyword search alone if
    local semantic search is not feasible) and D7141-106 (the model is
    bundled, so search makes no network access; multilingual preferred,
    English-only acceptable; v0.1 or v0.2 waits for the research);
    principles v1.25 (P1, P4). Mission 7141-61's research merged as PR #7
    (3c72cad).
  - Mission 7141-62: RFC-0008 v1.9 accepted (D7141-107, P12) after an
    independent conformance check (9deb-3, "accept after fixes", no
    requirement changed); its 95 requirements outside F-HRN-009 form 21
    `F-BLD` features, all `failing`. `platforms` runs 48352447241 and
    48366589119 failed and opened no issue: no hosted runner took
    `test (xcode-27)`, GitHub cancelled it, and `report-failure` ran only
    after a failed job. `report-failure` now runs when a test job fails or
    is cancelled, a timeout included, unless the whole run was cancelled
    (REQ-BLD-095). RFC-0004 v1.14 maps REQ-HRN-023 in T24 and REQ-BLD-025,
    062 and 065 in T3, T12, T13 and T21; `doc-reviewer.md` states MD013's
    exception for a line with no whitespace past column 80.
  - The commander's answers to RFIs 7141-87 and 91 to 95 recorded as
    D7141-108 (semantic search ships in v0.1 as an alpha that a setting
    turns on or off, beside forgiving keyword search and "show in
    context"), D7141-109 (the bundled model,
    granite-embedding-97m-multilingual-r2, with an English-only fallback),
    D7141-110 (the `onnxruntime-web` WebAssembly runtime with
    `@huggingface/tokenizers`, the session commander's choice; review
    after), D7141-111 (the model is taken at build time, pinned and
    mirrored; the app never downloads it), D7141-112 (the Node 24 line,
    floor 24.24.0), D7141-113 (`gh` 2.106.0, which CI installs checked
    against its pinned SHA-256) and D7141-114 (tens of gigabytes in v0.1,
    hundreds later; background incremental ingest and indexing; deletion
    in v0.2, the indexes designed for it from v0.1); decisions v1.35,
    principles v1.26 (P1, P4, P9, P13).
  - Merged since: PR #10 (`6e20331`, mission 7141-62, above). PR #9
    (`e3c01b5`, mission 7141-64): Node 26.15.0, Python 3.15.3, the floor
    Node 24.24.0, and `gh` 2.106.0 pinned and checked against its SHA-256
    in `ci.yml`'s `trailers` job, with the `gh`, Node, Python and zizmor
    records. PR #13 (`346b9bd`, mission 7141-63): one obligation per
    requirement in RFC-0001 v1.12 (m19) and RFC-0002 v1.11 (m30), the
    citations that follow them, and RFC-0004 v1.15 mapping the parts.
    PR #8 (`ba5ed05`, mission 7141-66): RFC-0011 v1.3, the user
    interface, Proposed with 43 requirements after two design-review
    rounds.
  - Merged, tool records (mission 7141-70): PR #14 (`4c74527`, the CodeQL
    and attestation Actions) and PR #15 (`16600bc`, `yaml` and
    release-please), RFI 9deb-3-1; PR #17 (`4465763`, axe-core, whose
    Phase 2 test passed on macOS arm64).
  - Merged, research: PR #18 (`64f5418`, mission 7141-71) on keeping
    agents on spec, harness evaluations and test-first work, with
    `docs/engineering/agentic-resources.md`; PR #16 (`55f2a8c`, mission
    7141-69) on where viewsesh keeps its files and how it logs, which
    proposes RFC-0013 and whose nine questions are RFIs 7141-103 to 111.
    Mission 7141-73 turns research 7141-71 into RFC changes.
  - Search spike S1 (mission 7141-67) passed: `onnxruntime-web` 1.31.1
    in WebAssembly with `@huggingface/tokenizers` 0.2.0 ran the three
    candidate models on macOS, Ubuntu 24.04 and 26.04 and Windows (x64
    and arm64), under Node 24 and 26 and in Electron 45.6.2's utility
    process. At one thread, each model gave byte-identical embeddings in
    all 83 runs, and no network connection was seen on macOS or Linux. Its
    conditions: the macOS hardened runtime needs `allow-jit` on the app
    and its helper; Node 24.22.3's `--permission` does not block the
    network (Node 26's does); Electron's utility process does not enforce
    `--permission`; unzipped Linux builds need the Chromium sandbox set
    up in packaging. The session commander decided (review after, RFIs
    44f6-1 and 44f6-2) that a release smoke runs with a Developer ID
    signature on the macOS runner once signing exists, and that the
    network test covers the CLI on the floor Node.
  - Search spike S6 counted 8 of the commander's sessions locally: 2.8%
    of line bytes are text worth embedding, where the research assumed
    10 to 50%, so his whole library needs about 80,000 vectors (some
    35 MB) rather than 0.5 to 1.5 million.
  - The commander's answers, recorded in `decisions.md` v1.37 after PR #11
    added D7141-116 and 117 (see below): D7141-115 (axe-core as a
    test-only dependency, RFI 7141-96), D7141-118 (a read-only MCP server
    over stdio, specified in its own v0.2 RFC; in v0.1 the CLI's `--json`
    output is the programmatic interface, with no local HTTP API; RFI
    7141-102), D7141-119 (the CodeQL Action v4.39.3 and `actions/attest`
    v4.2.2 by explicit exception, RFI 7141-98), D7141-120 (the
    attestation Action's Phase 2 test may write to Sigstore's public log,
    RFI 7141-99), D7141-121 (`yaml` 2.9.1, tentatively, pending answers
    on its maintenance, audits and alternatives, RFI 7141-100), D7141-122
    (release-please as a CLI run by `ci:release` with a GitHub App token,
    RFI 7141-101) and D7141-123 (the semantic search backend always runs,
    and the setting decides only whether queries use semantic results,
    clarifying D7141-108).
  - Mission 7141-72: RFC-0009 v1.7 and RFC-0010 v1.6, by pull request
    (D7141-056), give 64-hex build hashes, as RFC-0008's "Build
    identity" has them, and cite the split RFC-0001 and RFC-0002 IDs by
    the parts they mean; RFC-0009's accessibility test row runs RFC-0011
    REQ-UI-236's check. Research 7141-5 v1.4 gains `Since` markers:
    RFC-0008 pins `npm@12.2.2` and CI zizmor-action v0.8.1, not the
    note's 12.2.3 and v0.9.2. Merged as PR #20 (`c9dd954`), with research
    index v1.8.
  - Merged, tool records and scaffolding (mission 7141-70): PR #21
    (`06b51bc`, the `yaml` record answers the commander's questions on
    maintenance, audits and alternatives), PR #22 (`4779b03`, the
    approvals of RFIs 7141-98 to 101 recorded and the attestation
    Action's Phase 2 test passed), PR #24 (`65e32cc`, the `@types/node`
    record) and PR #19 (`e469e23`, npm workspaces, the npm 12.2.2
    lockfile and the `repo-check` workspace checks).
  - PR #11 (`9b33cba`, mission 7141-68): RFC-0012 v1.13, search,
    Proposed, with D7141-116 and 117: one obligation per requirement
    (v1.8), always-on indexing (D7141-123), pause, resume and reindex
    (D7141-126) and concurrent indexing (v1.12, v1.13).
  - The commander's later answers, recorded in `decisions.md` v1.37 with
    the rows above: D7141-124 (behavioural evals run through each
    harness's CLI in print mode, on change and weekly, with no budget
    limit; RFI 7141-112), D7141-125 (instructions for agents are plain
    and positive, with no booster words or negated scope lines; RFIs
    7141-113 and 115), D7141-126 (pause, resume and reindex of the
    embeddings; RFI 7141-114), D7141-127 to 135 (files under
    `%LOCALAPPDATA%\nobul\viewsesh` on Windows and in the XDG base
    directories on Linux, log retention, no crash reporter, logs with no
    library, synced and network folders, backups and indexers, path
    hashes, Windows access control; RFIs 7141-103 to 111), D7141-136
    (`yaml` 2.9.1 approved; RFI 7141-116) and D7141-137 (CPython 3.15.3
    with `uv` on the commander's Mac; RFI 7141-117). Principles v1.29
    cite them all and add P21 (D7141-125); the Intent statements of
    `decisions.md` and `design-principles.md` state their scope
    positively. Merged as PR #26 (`f7587ca`, mission 7141-72).
  - Merged as PR #23 (`1ffb57e`, mission 7141-73): RFC-0005 v1.6, with
    the `lint:instructions` check (REQ-HRN-067), RFC-0008 v1.10, the new
    RFC-0014 v1.0 on harness evaluation, and
    `docs/engineering/agentic-development.md` v1.16 as plain positive
    instructions (D7141-125).
  - Mission 7141-72's guides pull request: `AGENTS.md`, `CLAUDE.md` and
    the `docs/`, `rfcs/` and `fixtures/` guides as plain positive
    instructions (D7141-125). An independent meaning check compared all
    26 rewritten rules with the decisions they cite and corrected 6 that
    had widened or narrowed. D7141-138 records the `lint:instructions`
    check behind P21, and D7141-139 to 141 record research 7141-71's
    settled RFIs: the `test-first` hook and the mutation gate start in
    observe mode, the harness artifacts target Claude Code and Cursor,
    and no hosted review bot is evaluated now (all by the session
    commander; review after); decisions v1.38, principles v1.30. Merged
    as PR #28 (`378f07e`).
  - Merged as PR #27 (`1f225e1`, mission 7141-68): RFC-0012's amendments
    to RFC-0001 to 0004, RFC-0008, RFC-0011, the methodology and
    `PRIVACY.md`, with REQ-BLD-103 for model releases; RFC-0012 v1.14
    records them as made.
  - Merged as PR #31 (`b9a86b7`, mission 7141-65): research notes on six
    spikes. The writer lock passes on Ubuntu and Windows Server as on
    macOS; a dropped folder's path resolves on every OS tested (Windows
    Server 2025, not Windows 11); no Electron process of a release build
    runs under Node's permission model; a 100,000-record session opens in
    303 to 550 ms (medians, every CPU seen) and scrolls at the display's
    frame rate; 32 Mi PDF chunks with markers crashed the export window,
    while 4 Mi chunks, each marker counted as at least 16 and each chunk
    in a new window, stayed under 1.6 GiB; Vitest runs under Electron's
    Node.
  - Merged as PR #29 (`a7070d3`, mission 7141-74): RFC-0013 v1.4,
    application files and logging, Proposed, with research note 7141-74
    on its runner spikes; its amendments to other documents and its
    RFC-0004 rows (REQ-SEC-500 to 533) follow in the mission's second
    pull request.
  - Merged as PR #33 (`6a5e3a6`, mission 7141-75), which applies PR #31's
    results: RFC-0001 v1.15 (the drop path, the rendering targets with
    new REQ-UI-114, PDF chunks of 4 Mi with a 3 GiB bound and one file
    per chunk, the permission model), RFC-0002 v1.13 (the lock measured on
    three OSes; D7141-132's refusal stated, with its check in RFC-0013),
    RFC-0008 v1.12 (Vitest under Electron, the 24.24.0 floor, Linux
    `chrome-sandbox`) and the Vitest record v1.2 (RFI 8097-4-5 answered).
    The session commander ruled, review after: RFC-0002 adds no
    network-refusal requirement, since RFC-0013's REQ-SEC-512 to 514
    hold it; the reference machine's targets are checked against the
    slowest runner CPU class seen. Three spike-fidelity reviews, five doc
    reviews and a fresh re-review checked it before the merge.
  - The commander's answers of 2026-12-09: "118) no, going with oidc
    119) yes 120) yes 121", then "121) yes 122) yes 123) no 124) yes,
    labled alpha". CI reaches Anthropic through GitHub OIDC federation,
    not a stored API key; mission 7141-76 records the decisions, D7141-142
    to 148 (Next 1). The OIDC test variables are set and
    `spike/anthropic-wif` is pushed (D7141-145).
  - The commander asked how search results are aggregated and presented.
    The deep work is v0.2's; v0.1 plans for it with its architecture,
    modularity and scaffolding (mission 7141-78, Next 1).
  - Merged as PR #36 (`cc577b6`, mission 7141-76): decisions D7141-142 to
    148 and principles v1.31, where P4, P10, P11 and P14 now state their
    rules positively (D7141-125) and D7141-138 is worded as REQ-HRN-067
    specifies the lint. Opened as PR #37: RFC-0014 v1.1, Claude Code's
    harness tiers in CI through OIDC federation (new REQ-HRN-237).
  - The commander (2026-12-09): "ive saved, done." He saved the OIDC
    federation rule with its subject narrowed to `main` (D7141-142), and a
    re-run of the spike on `spike/anthropic-wif` (run 48429519362) was
    refused with "Authentication failed", as intended. His answer to RFI
    7141-126, quoted in D7141-150, gives D7141-149 (performance is judged on
    his Mac, an Apple M5 Max with 128 GB; CI keeps the functional tests) and
    D7141-150 (blink-8M's test as a fast first pass), principles v1.32.
    Mission 7141-79 runs that test on his Mac. The reference-machine reading
    of PR #33 above (targets checked against the slowest runner CPU class)
    gives way to D7141-149. Merged as PR #38 (`498d4b5`, mission 7141-76).
  - Merged as PR #34 (`b74a039`, missions 7141-74 and 7141-77): RFC-0013's
    amendments to RFC-0001, 0002, 0004, 0008, 0010 to 0012, the
    methodology and `PRIVACY.md`, with spikes S7 and S8.
  - Merged as PR #32 (`4572906`, mission 7141-67, done): research
    7141-67, search spikes S1 to S6 and S8, S2 final, and RFC-0012 v1.16,
    which links the S1 and S6 notes.
  - Merged as PR #40 (`a1630db`, mission 7141-80): the Cursor probe note.
    The agent CLI loads the root guides and the principles rule;
    directory guides load on first read; deny rules work; the
    always-loaded text is 26,553 to 27,118 characters, over RFC-0014's
    24,000 budget.
  - Merged as PR #37 (`ce3e010`, mission 7141-76): RFC-0014 v1.1. Claude
    Code's harness tiers also run in CI, signed in through OIDC
    federation from `main` with no GitHub environment (REQ-HRN-234), with
    a token file per Claude Code process (REQ-HRN-237). Doc review a464-3
    found that this repository uses GitHub's immutable OIDC subject
    format (`repo:nobul-tech@<owner ID>/viewsesh@<repository ID>:...`),
    so the subject the commander saved matched no job on `main`; the
    session commander verified it. The commander re-saved the subject in
    the immutable form on 2026-12-10 ("subject changed"), keeping the
    `repository_owner`, `repository_owner_id` and `ref` claims and the
    audience; `main` stays untested until the first `harness-eval.yml`
    run. He deleted the spike run, whose public log showed the federation
    IDs (RFI 7141-128).
  - Mission 7141-81 launched: role profiles and actionable scheduled
    evals (D7141-151 and 152 to come).
  - Mission 7141-76's third pull request, PR #41: RFC-0001 v1.17 (the
    reference machine is the commander's Mac, D7141-149), RFC-0002 v1.15,
    RFC-0004 v1.19 (T26, a CI job that can mint Anthropic access; T19 maps
    REQ-SEC-265), RFC-0008 v1.14 (REQ-BLD-110 supersedes REQ-BLD-036;
    `harness-eval.yml` and the CI review action through federation),
    RFC-0009 v1.8 (REQ-SEC-265 supersedes REQ-SEC-257: exports on Windows
    keep the inherited ACL, the session commander's ruling on RFI
    2cd1-77-1) and RFC-0011 v1.6 (`search.semantic` on by default,
    labelled alpha, D7141-147). Merged as `af656ce`.
  - Merged as PR #43 (`60ada6c`): `.gitignore` covers `/secrets/` and
    signing-key file types.
  - Merged as PR #39 (`c728547`): research 7141-78, the v0.1 architecture
    for combining and showing search results.
  - Mission 7141-83 (acceptance of RFC-0001, 0002, 0003, 0004 and 0013):
    five fresh conformance reviews (745c-1 to 5) each said "accept after
    fixes". Every RFC still held compound requirements, now split into new
    IDs before acceptance freezes them (D7141-041). Of 25 questions on
    meaning, the session commander ruled 24 as suggested (review after)
    and sent the 25th, 745c-18, to the commander as RFI 7141-131: the
    confirmation D7141-132 asks for a library in a synced folder when the
    CLI or a source other than the app's dialog names it. Among the rulings:
    REQ-UI-105's per-frame bound becomes 96% of the frame interval, since
    the commander's Mac drives its display at 120 Hz; RFC-0003 gets a
    render role and tab width per catalogued field; RFC-0004 REQ-SEC-150
    skips superseded requirements. RFC-0003 needs no design review round
    (D7141-086 sets a cap); a re-check of its changed lines replaces one.
    The fixes are RFC-0001 v1.18, 0002 v1.16, 0003 v1.6, 0004 v1.20, 0013
    v1.6, with citation updates in RFC-0008 v1.15.
  - The commander answered RFI 7141-129: notarization uses an App Store
    Connect team API key in his login keychain, as the notarytool profile
    `viewsesh-notary` (D7141-153). He answered RFI 7141-131 with the
    reviewer's proposal for synced and unknown library locations
    (D7141-154), so RFC-0013's acceptance no longer waits. His answers to
    RFI 7141-132 and 133 give D7141-155 (how evaluation costs are shown)
    and D7141-156 (macOS builds signed, notarized and stapled on his Mac,
    no credential in GitHub secrets), each partly the session commander's
    reading, review after. His G2 intermediate certificate is installed
    and his Developer ID identity is valid: the session commander checked
    on 2026-12-10 with `security find-identity -v -p codesigning` (1 valid
    identity).
  - Merged as PR #44 (`a71d4b8`, mission 7141-81): RFC-0005 v1.7 defines
    seven context profiles, a generated and checked RFC summary, an `rfcs`
    area rule and gate decision triggers (REQ-HRN-250 to 267). D7141-151
    and 152 are recorded, and principles v1.33 moves the version history
    out of the always-loaded text, then 23,273 characters in Claude Code
    and 23,505 in Cursor against the 24,000 budget.
  - Mission 7141-79 measured RFC-0001's targets on the commander's Mac at
    120 Hz: a 100,000-record session opens in 185 ms (REQ-UI-009, 1 s),
    main-thread work per frame is 0.6 ms at p95 (REQ-UI-105), 0.17% of
    frames drop (REQ-UI-114, 1%), and the first 50 results paint in 5 to
    17 ms (REQ-UI-032, 500 ms); the model loads in 528 ms (median). The
    figures go into its research note.
  - The commander reserved the npm name `viewsesh` (2026-12-10); RFC-0008
    v1.15 closes its Unresolved question.
  - Mission 7141-83's pull request: re-check 745c-12 of the changed lines
    passed after its wording fixes, and the session commander's rulings
    745c-12-1 (a declined confirmation opens no library, REQ-SEC-537) and
    745c-11-1 (D7141-153's Source) were applied. RFC-0001 v1.18, 0002
    v1.16, 0003 v1.6, 0004 v1.20 and 0013 v1.6 are accepted (D7141-158 to
    162), with D7141-153 to 157 (D7141-157: delegates read the RFCs that
    govern their task in full and search the rest); principles v1.34;
    accepted RFC-0005 v1.8 and RFC-0009 v1.9 update their citations in
    the same pull request (D7141-056). Accepted now: RFC-0000, 0001, 0002,
    0003, 0004, 0005, 0007, 0008, 0009, 0010, 0013.
- **Next** (every open to-do in the session's record, in order):
  1. **Running:** missions 7141-70 (scaffolding), 7141-75 (RFC-0012
     from 7141-67's results, with D7141-147's `search.semantic` on by
     default, labelled alpha; PR #42, which also adds REQ-STO-101 to
     RFC-0002 and follows the new IDs of mission 7141-83), 7141-79
     (blink-8M's speed and quality on the commander's Mac, D7141-150),
     7141-81 (role profiles and scheduled evals, PR #45) and 7141-78 (the
     architecture of search results, added to RFC-0012 after 7141-75's
     pull request merges), under the commander's "90) proceed with all
     work that is not blocked. all missions are approved to download
     packages adhering to web standards and tool-eval guidance." (RFI
     7141-90).
  2. **D7141-125 remediation:** the rest of the repository's agent-facing
     files rewritten as plain positive instructions, each rule's meaning
     checked before and after: `agents/prompts/` and `agents/rules/`
     (mission 7141-70); the commander's aitools rules through an aitools
     issue (cross-repo); and the `lint:instructions` check that enforces
     it (D7141-138; RFC-0005 v1.6, REQ-HRN-067).
  3. **Acceptance:** RFC-0011 and RFC-0012 next. Still to make after
     mission 7141-83, each by pull request on the accepted RFCs
     (D7141-056): RFC-0004 T13's residual risk and accepted RFC-0010's
     macOS "Install routes" bullet follow D7141-156 (the relaunched
     7141-84, next week); RFC-0011 asks at each open of an unconfirmed
     synced or unknown location, opens no library when the user declines,
     and gains a Settings key for RFC-0013 REQ-SEC-534's confirmations,
     while its REQ-UI-202 adds RFC-0001 REQ-UI-121 and its REQ-UI-221 and
     223 cite RFC-0001 REQ-UI-120 (7141-78); RFC-0012 cites RFC-0002
     REQ-SEC-096 and 097 for the 2 s bound (PR #42); the fixtures add the
     cases RFC-0003 v1.6 names and their `case.json` files cite the split
     IDs (7141-70); RFC-0008's `release.yml` row may add RFC-0004
     REQ-SEC-162.
  4. **Split-ID citations** outside RFC-0001 and 0002, now that PR #27
     has merged RFC-0012's amendments: RFC-0003, 0006 and 0008,
     `PRIVACY.md`, agentic-development, the tool records and the fixtures
     (their `case.json` files and generators), by mission 7141-63's map.
     Accepted RFC-0009 cites Proposed RFC-0011's REQ-UI-236 (mission
     7141-72's test-row change, recorded in RFC-0011 v1.6), to be
     confirmed when RFC-0011 is accepted.
  5. **Spike-results amendments** (mission 7141-75): a second pull
     request with mission 7141-67's proposals for RFC-0012 (S2 to S5,
     S8, the scale projection, one text per inference) and two items for
     RFC-0002 and RFC-0012 (the Store's `setReadBigInts(true)`; FTS5
     merges after many small write batches); the export-memory note's
     v1.3 with the result of the whole 1 GiB alternating-invalid-byte run
     (job 148598447763), checked against RFC-0001's 3 GiB bound. The
     floor job's network test covers Node 24.24.0 itself, whose network
     connects no spike tested.
  6. **RFC-0013, application files and logging** (mission 7141-74, from
     research 7141-69 and D7141-127 to 135), with its amendments A1 to
     A5, A7 and A8 to RFC-0001, 0002, 0004, 0008, 0010 and 0011 and the
     methodology; RFC-0012's log relay and indexer markers then follow
     RFC-0013 (RFC-0012 v1.13). Then the MCP server RFC for v0.2
     (D7141-118).
  7. **Dated re-pins** (D7141-094): axe-core 4.14.1 on or after
     2026-12-16 (D7141-115); release-please on or after 2026-12-17;
     zizmor-action v0.9.2 with zizmor 1.33.1 on or after 2026-12-24;
     setup-node v7.2.0 through Dependabot on or after 2027-01-01; the
     three setup Actions when fixed releases ship.
  8. **Repository rules.** No ruleset is applied yet (RFC-0008
     "Bring-up" step 5), so `main` still takes direct and force pushes,
     though every change now reaches it by pull request. The rulesets are
     not committed yet (REQ-BLD-056); the commander applies them with
     `npm run repo:settings` once it exists, or by hand from RFC-0008's
     "Rulesets" table before then. The `main` ruleset allows squash only
     and requires linear history (RFC-0008 v1.8); rebase and merge
     commits are already off in the repository's settings (RFI 7141-84).
     Once applied, its required CodeQL check blocks every merge until
     `codeql.yml` reports (RFC-0008 "Still needed").
  9. **Scaffolding** (RFC-0005, RFC-0008; mission 7141-70, after PR #19):
     lefthook wiring; `tools/repo-check`, `tools/md-lint` (MD013 skips
     code blocks, MD024 `siblings_only`), `tools/agent-sync` and
     `tools/trace`; the fixture generators' `tsconfig` and their
     Python-oracle test moved to `test/integration/`; `ci:fetch-tool`,
     `ci:secret-scan`, `ci:workflow-lint`, `ci:release` (D7141-122) and
     `.github/tool-pins.json`; a checksum-verified Node download replacing
     setup-node (D7141-093); the automated pin job (D7141-094); a CI step
     that prints and checks the Node, SQLite and Python versions; Forge
     test A v1.1, first on macOS arm64; the packager pull request on or
     after 2027-01-07; `codeql.yml` and `release.yml`, whose Actions'
     Phase 2 tests have passed (D7141-119, 120); the `yaml` 2.9.1 pin
     (D7141-136); the arm64 runners in `platforms.yml` with the
     platform-matrix jobs, each added to `report-failure`'s `needs` and
     condition (RFI 7141-53-2); tests named with REQ-BLD-054 and 086 for
     the `trailers` checks (today two test names cite REQ-BLD-054 and
     none REQ-BLD-086).
  10. **Remaining spikes:** `printToPDF` text extraction (RFC-0006);
      Squirrel from a local feed, Smart App Control, the update HTTP
      client and the CLI launcher after a Squirrel move (RFC-0010); the
      Cursor code reviewer's `readonly` setting (RFC-0005); the D7141-063
      tools' Phase 2 tests on Windows and in an Ubuntu container (RFI
      7141-46-4, D7141-095).
  11. **The commander's own items:** the OpenSSF badge before v0.1
      (D7141-062); the one-command local sign, notarize and staple step
      for macOS releases (D7141-156); the Windows 11 desktop spikes
      (RFC-0010); the GitHub App token for release-please (D7141-122); a
      second federation rule for the CI review action, if he takes
      RFC-0008's suggested answer.
  12. **Smaller follow-ups:** verify the agent CLI and Antigravity store
      paths on Windows and Linux before release (RFC-0003).
  13. **Observations to settle in their RFCs:** the app's one utility
      process both serves reads and runs long ingest transactions
      (RFC-0002 REQ-STO-024); whether OS-made entries such as `.DS_Store`
      make a folder non-empty for REQ-UI-062; RFC-0002's "one `BEGIN
      IMMEDIATE` per entry" beside RFC-0009 REQ-SEC-259's many entries per
      transaction; Node 25 and later Linux binaries need `libatomic1`.
  14. **Session end** (D7141-092): copy each mission worktree's scratch
      out, then remove the worktrees and merged branches; the commander
      runs `aitools` to redeploy the `/delegate` skill.
- **Blocked:**
  - CPython 3.15.3 on the commander's Mac (D7141-137): `brew upgrade uv`
    changed nothing, since uv 0.13.13, the newest release, does not list
    3.15.3 yet; it waits for the next uv release.

## 2026-12-08, evening: session 64a39e81 (session commander 7141)

- **Done:**
  - Decisions D7141-049 (cosmetic Markdown fixes are made), D7141-050
    (decisions and principles check each other) and D7141-051 (IDs
    `D<sid4>-<nnn>`; 474 references renamed).
  - RFC-0003 (ingest adapters), RFC-0004 (threat model) and RFC-0006 v1.1
    (exports and Bates numbering, for v0.2) proposed and doc-reviewed; the
    threat table maps every `REQ-SEC` ID; ID ranges reserved for every
    area in [rfcs/README.md](../rfcs/README.md).
  - The 36 round-2 minor design findings triaged in
    [plans/rfc-v1.6-minor-findings.md](plans/rfc-v1.6-minor-findings.md).
  - RFC-0001 v1.6, first batch: its open findings marked high (m4 with
    m18, m8, m9, m10, m13) and m20; REQ-SEC-019 and 020 join the threat
    table.
  - RFC-0002 v1.6 and methodology v0.5, second batch: m21 (file-system
    facts in every occurrence), m22 (clock and build statements) and m31
    (line edge cases); RFC-0001 completes m8 and m13 (hosts, URLs and
    rejected paths logged as hashes; ASAR limits stated) and RFC-0004 v1.2
    follows.
  - Decisions D7141-052 (no sandbox for development agents for now; only
    one that serves every harness would be considered) and D7141-053
    (Codex in v0.1 on fixtures; vendor field names as facts), carried
    into RFC-0003 v1.2, RFC-0004 v1.3, agentic-development and the
    principles (v1.4).
  - RFC-0002 v1.6, third batch: m24 and m35 (one class for every row-form
    key, "Field classes") and m28 (REQ-SEC-067 and 068 on the library
    location); RFC-0004 v1.4 maps them (T20).
  - RFC-0001 v1.6, fourth batch: m2, m6, m11, m14 and m15 (REQ-UI-052 to
    056: default version, class marks, library path source, chrome that
    content cannot imitate, bundled documents) and m3 (REQ-UI-025:
    canonical-form label); methodology v0.6 states the confusables limit
    (m7).
  - RFC-0001 and RFC-0002 v1.6, fifth batch: m17, m23, m25, m26, m32,
    m33, m34 and m36 (test gaps, a `record.meta` bound, `same-id` counts,
    credential names, secret counts, tampered fixtures, the storage figure,
    custody time format); m12 is an open question in RFC-0001.
  - Outside this repository: aitools PRs #190 to #193 merged; issues #194
    (Cursor CLI model default) and #195 (post-compaction prompt) filed; the
    commander's Mac registered in the dotprofile; the Cursor CLI model
    restored.
- **Next:**
  1. The last v1.6 item: split the compound requirements of RFC-0001 and
     RFC-0002 into one obligation per ID (m19, m30).
  2. Spikes before acceptance: `getPathForFile` on a dropped directory,
     100k-row rendering, export memory, Node's permission model for the
     utility process and the CLI (m12); RFC-0006's PDF text extraction.
  3. Tool evaluations the RFCs name: gitleaks, a workflow linter, an SBOM
     tool, pdf.js.
  4. Scaffold the monorepo and build RFC-0005 test-first; then the RFC-0003
     fixtures, after which the isolated agent CLI 2.x install
     (`.scratch/session-7141-20ac2/`) is deleted.
  5. Regenerate `.cursor/rules/design-principles.mdc` by hand after any
     change to the principles, until `tools/agent-sync` exists.
- **Blocked:** the first push waits for leak guards, a verified leak check
  (D7141-010) and `docs/research/README.md`.

## 2026-12-08, later: session 64a39e81 (session commander 7141)

- **Done:**
  - Decisions D7141-022 to D7141-042; agentic-development v1.2 from the research
    sweep.
  - RFC-0005 updated with verified Claude Code and Cursor mechanisms;
    RFC-0007 (agent attestation) proposed.
  - RFC-0001 and RFC-0002 at v1.1 after design review round 1 (102
    findings).
  - Erratum markers in 9 research notes; `agy` CLI evaluated (7141-17).
  - Transcript retention fixed on the commander's Mac (D7141-039); aitools
    issue nobul-tech/aitools#189.
  - Mission 7141-20 verified the agent CLI 2.x store
    ([note](research/7141-20-agentcli2-format.md)).
  - D7141-043: secrets are reported, never blocking.
  - [Design principles](design-principles.md) in every agent's context
    (D7141-044 to D7141-048, REQ-HRN-027).
  - RFC-0001 and RFC-0002 at v1.5 after design review rounds 2 to 5 (7, 16,
    13 and 11 blocking findings), then doc-reviewed. Design reviews stop
    here on the commander's word ("2 rounds of reviews is fine so stop
    soon"); page-level checks of rendered exports move to RFC-0006.
- **Next:**
  1. Spikes the RFCs require before acceptance: `getPathForFile` on a
     dropped directory (gates REQ-UI-001), 100k-row rendering (REQ-UI-009
     and REQ-UI-032), export chunk size and memory (REQ-SEC-018).
  2. Round-2 minor findings (36) are not yet triaged; they go to each
     RFC's open questions or the next revision.
  3. RFC-0003 (adapters: Claude Code, Cursor agent CLI 1.x and 2.x,
     Antigravity CLI, Codex), RFC-0004, RFC-0006; then scaffold and build
     RFC-0005 test-first.
  4. Once the RFC-0003 agent CLI 2.x fixtures exist, delete the isolated
     install `.scratch/session-7141-20ac2/` (commander approved; no sign-out
     needed).
  5. Until `tools/agent-sync` exists, regenerate
     `.cursor/rules/design-principles.mdc` by hand after any change to the
     principles.
  6. Keep REQ-STO-016 as RFC-0002's no-deletion requirement, since D7141-043
     cites it.
- **Blocked:** the first push waits for leak guards, a verified leak
  check (D7141-010) and `docs/research/README.md` (practice backlog).

## 2026-12-08: session 64a39e81 (session commander 7141)

- **Done:** decisions D7141-001 to D7141-021; RFC-0000 accepted; RFC-0005 (agent
  harness) proposed; root, `docs/` and `rfcs/` agent guides; saved
  doc-reviewer prompt; methodology v0.1. Research missions 7141-1 to 7141-15
  launched (formats, stack, devops, state of the art, harness mechanisms).
- **Next:** RFC-0001 to RFC-0004 from the research; scaffold the monorepo;
  implement RFC-0005 test-first; agentic-development v1.2 from the research
  sweep.
- **Blocked:** the first push waits for leak guards and a verified leak
  check (D7141-010).
