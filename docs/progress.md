# Progress log

This log records what each session finished, what comes next and what
blocks progress. [docs/AGENTS.md](AGENTS.md) defines the entry format,
order and timing.

## 2026-12-27: session ses_d51a4e27 (OpenCode, 8ffd)

Added root `opencode.jsonc` under
[#431](https://github.com/nobul-tech/viewsesh/issues/431) (`D8efc-004`) so
OpenCode V2 loads [design-principles.md](design-principles.md) and
[RFC-0000](../rfcs/0000-rfc-process.md) alongside `AGENTS.md`, shipped the
first native OpenCode pull request with `RFC-0007` v1.10 `commit-msg`
trailers, and backfilled `#434`'s squash SHA (`c295097a`).

- **Done:**
  - OpenCode project configuration (`M8ffd-003-opencode-jsonc`, part of
    [#431](https://github.com/nobul-tech/viewsesh/issues/431), squash SHA once
    merged): added root `opencode.jsonc` loading
    [design-principles.md](design-principles.md) (`D7141-048`) and
    [RFC-0000](../rfcs/0000-rfc-process.md) alongside `AGENTS.md`, verified
    live JSONC parsing on OpenCode V2 `2.6.7`, and backfilled `#434`'s squash
    SHA (`c295097a`) in Session `8efc`. Delivered as the first native OpenCode
    pull request using `RFC-0007` v1.10 (`REQ-HRN-108`, `REQ-HRN-109`)
    `commit-msg` attestation trailers.
- **Next:**
  - [#424](https://github.com/nobul-tech/viewsesh/issues/424) (highest
    priority; co-designed with `#425`; unblocks `#426` and `#357`): audit
    quarantined `#357` artifacts, specify the unified five-entity governance
    lifecycle (Decisions, Principles, Requirements, Features, Pull Requests)
    on top of `D8efc-001`, and add `npm run check:refs`.
  - [#425](https://github.com/nobul-tech/viewsesh/issues/425) (co-designed
    with `#424` prior to `#426`): review Proposed `RFC-0035`, standardize
    issue templates and linting, and deliver `issue-writer`,
    `issue-preflight`, and evaluations across all five `v0.0` harnesses
    (`D8efc-003`, `D8efc-004`).
  - [#426](https://github.com/nobul-tech/viewsesh/issues/426) (follows
    `#424`; unblocks full `RFC-0039`): store durable review reports under
    `docs/engineering/reviews/`, define shared parent templates, allow all
    five harnesses' agents to write reviews, and enforce
    `npm run check:reviews` (`D8efc-002`).
  - [#431](https://github.com/nobul-tech/viewsesh/issues/431) (bootstrap PR
    `#432` merged as `81f8b119`; root `opencode.jsonc` landing in this
    change): draft and converge `rfcs/0039-harness-opencode.md`
    (`REQ-HOC-001` and up) immediately after `#426` lands, then complete
    acceptance reviews across the 22 Proposed RFCs (`D8efc-003`, `D8efc-004`).
- **Blocked:**
  - [#426](https://github.com/nobul-tech/viewsesh/issues/426) (durable review
    records and `npm run check:reviews`) waits on `#424`'s unified
    five-entity lifecycle specification (`D8efc-003`).
  - [#357](https://github.com/nobul-tech/viewsesh/issues/357) (RFC
    consolidation) remains quarantined until `#424` completes its audit and
    retires [357-rfc-consolidation.md](plans/357-rfc-consolidation.md)
    (`D8326-023`, `D8efc-003`).
  - [#431](https://github.com/nobul-tech/viewsesh/issues/431) (full
    `RFC-0039` authoring) waits on `#426` so its review reports persist in
    `docs/engineering/reviews/rfcs/` (`D8efc-004`).
  - [#319](https://github.com/nobul-tech/viewsesh/issues/319) (paid API PR
    review proof) and
    [#343](https://github.com/nobul-tech/viewsesh/issues/343) (Proposed
    `RFC-0022` acceptance) require explicit commander approval before
    activation.

## 2026-12-25 to 2026-12-27: session 0de76712 (Antigravity, 8efc)

Recorded four governance decisions (`D8efc-001` through `D8efc-004`) expanding
`docs/decisions.md` with `rationale` and all-or-nothing `superseded_by`
columns, unifying durable review storage under `docs/engineering/reviews/`,
resequencing `#424` and `#425` ahead of `#426`, and onboarding OpenCode V2
(`opencode`) as the fifth v0.0 development harness with reserved `RFC-0039` and
`RFC-0007` v1.10 (`REQ-HRN-108`, `REQ-HRN-109`) attestation bootstrap. Fixed
the Windows `platforms.yml` regression (`#433`) in `agy-hook.ts` and
`attest-commit-msg.test.ts`.

- **Done:**
  - [#432](https://github.com/nobul-tech/viewsesh/pull/432) (`81f8b119`,
    `M8efc-001-governance-and-opencode-bootstrap`, part of `#431`): recorded
    `D8efc-001` through `D8efc-004` across [decisions.md](decisions.md)
    (v1.73, adding `rationale` and all-or-nothing `superseded_by` and marking
    `D8326-018` through `020`, `025` and `026` superseded),
    [design-principles.md](design-principles.md) (v1.66, 417/417 `P20`
    parity), [docs/AGENTS.md](AGENTS.md),
    [357-rfc-consolidation.md](plans/357-rfc-consolidation.md) (v1.13) and
    [rfcs/README.md](../rfcs/README.md) (reserving `RFC-0039`). Amended
    Accepted [RFC-0007](../rfcs/0007-agent-attestation.md) (v1.10) with
    `REQ-HRN-108` and `REQ-HRN-109`, implemented them test-first across
    `tools/agent-hooks/src/attest/` and `tools/repo-check/src/lefthook.ts`,
    and updated [features.json](features.json) (`F-HRN-007` kept `failing`
    per `P8`, plus `F-HRN-011`, `F-GOV-002` and `F-HRN-179`).
  - [#434](https://github.com/nobul-tech/viewsesh/pull/434) (`c295097a`,
    `M8efc-002-fix-windows-lefthook-path`, fixes
    [#433](https://github.com/nobul-tech/viewsesh/issues/433)): added
    `prependEnvPath` beside `cleanGitEnv` in
    `tools/agent-hooks/src/agy-hook.ts` (with a `REQ-HRN-109` unit regression
    test) and wired it into `lefthookIsolatedEnv` to scrub ambient `LEFTHOOK`
    variables case-insensitively and preserve Windows mixed-case `Path`
    without duplicate `PATH` shadowing. Switched the disposable `lefthook.yml`
    `run:` command in `tools/agent-hooks/test/attest-commit-msg.test.ts` to
    single-quoted arguments for pinned `lefthook@2.2.1` on Windows.
- **Next:**
  - [#424](https://github.com/nobul-tech/viewsesh/issues/424) (next priority;
    blocks `#426` and `#357`; co-designed with `#425`) audits quarantined
    `#357` outputs, designs the unified five-entity lifecycle (Decisions,
    Principles, Requirements, Features, Pull Requests) building on `D8efc-001`
    and ships `npm run check:refs`.
  - [#425](https://github.com/nobul-tech/viewsesh/issues/425) (co-designed
    with `#424` ahead of `#426`) audits Proposed `RFC-0035` and standardizes
    GitHub issue templates, linting, `issue-writer`, `issue-preflight` hook
    and evaluations across all five v0.0 harnesses including OpenCode
    (`D8efc-003`, `D8efc-004`).
  - [#426](https://github.com/nobul-tech/viewsesh/issues/426) (blocked by
    `#424`; blocks full `RFC-0039` in `#431`) lands unified review storage
    under `docs/engineering/reviews/` (`rfcs/`, `compliance/`, `code/`,
    `docs/`), parent templates (`RRR-TEMPLATE.md`), all-agent write access
    across five harnesses, calling-session commit ownership and
    `npm run check:reviews` (`D8efc-002`).
  - [#431](https://github.com/nobul-tech/viewsesh/issues/431) (bootstrap PR
    `#432` merged as `81f8b119`; full `RFC-0039` blocked by `#426`) drafts
    and reviews `rfcs/0039-harness-opencode.md` (`REQ-HOC-001` and up) right
    after `#426` lands, followed by independent acceptance review across the
    22 Proposed RFCs (`D8efc-003`, `D8efc-004`).
- **Blocked:**
  - [#426](https://github.com/nobul-tech/viewsesh/issues/426) (unified review
    storage and `npm run check:reviews`) awaits `#424`'s five-entity lifecycle
    redesign (`D8efc-003`).
  - [#357](https://github.com/nobul-tech/viewsesh/issues/357) (RFC supersession
    and consolidation) stays quarantined and blocked by `#424` until the audit
    retires [357-rfc-consolidation.md](plans/357-rfc-consolidation.md)
    (`D8326-023`, `D8efc-003`).
  - [#431](https://github.com/nobul-tech/viewsesh/issues/431) (OpenCode full
    `RFC-0039` drafting) awaits `#426` (`D8efc-004`).
  - [#319](https://github.com/nobul-tech/viewsesh/issues/319) (environment
    proof for paid API PR review) and
    [#343](https://github.com/nobul-tech/viewsesh/issues/343) (acceptance of
    Proposed `RFC-0022` shared API policy) await explicit commander
    authorization.

## 2026-12-21 to 2026-12-25: session efcf58c7 (Antigravity, 8326)

Phases 4 to 11 consolidated repository services, product architecture and
capabilities, shared and native harnesses, individual hook specifications,
agent-facing engineering artifacts and independent reconciliation (`315e94bf`),
followed by `RFC-0036` v2, progress rotation, SDLC context hardening, Proposed
`RFC-0038` (`40d1fcf7`), `D8326-015` hook rulings (`227a8af4`), `RFC-0000` v1.4
(`a7056f20`), corpus-wide lean-RFC refactoring (`8aa546e9`, `e7935921`), the
subagent-orchestrating CI-checked `rfc-reviewer` (`55c84fb5`), `#161` v0.0
attestation and PR-body provenance checks (`c44fed93`), three green automated
dependency merges through `e4058081` and session-close governance housekeeping.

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
  - [#409](https://github.com/nobul-tech/viewsesh/pull/409) (`315e94bf`,
    Phase 11 `M8326-008-independent-reconciliation`) audited Phases 1 to 10
    against `2efcf6b8`, backfilled
    [201-recovery.csv](engineering/201-recovery.csv) (`0e75f277`/`9c3f6035`),
    recorded `D8326-006`, `D8326-007` and `D8326-009` through `D8326-012` in
    [decisions.md](decisions.md) (v1.68) and
    [design-principles.md](design-principles.md) (v1.61), registered queued
    RFC-0038 (`REQ-TDD-001` to `049`) in `rfcs/README.md`, aligned RFC-0013
    with Phase 6 (`159d1ddf`), audited all 26 `2432` ASCII diagrams (24/26
    preserved; two RFC-0000 diagrams flagged) and published
    [357-consolidation-report.md](engineering/357-consolidation-report.md).
  - [#410](https://github.com/nobul-tech/viewsesh/pull/410) (`185f2be1`,
    mission `M8326-011-rfc0036-reader-v2`) amended Proposed
    [RFC-0036](../rfcs/0036-rfc-reader.md) (v1.1, `REQ-RDR-006` to `013`),
    implemented lossless addressable `npm run rfc` v2 in
    `tools/trace/src/rfc-reader.ts` (`--toc`, `--section`, `--req`,
    `--reqs --active`, `--range`, `--lines`, `--json`, `--root`, multi-RFC
    queries, companion supplement and permanent H2 ID discovery, resilient
    `Versions:` archive-pointer compaction) and the automated zero-`REQ-*`
    supplement table guard in `tools/trace/src/trace.ts` (`D8326-004`,
    `D8326-005`, `D8326-010`), and recorded passing feature `F-RDR-002` in
    `docs/features.json`.
  - [#411](https://github.com/nobul-tech/viewsesh/pull/411) (`9ce4f4a7`,
    mission `M8326-015-progress-rotation`) implemented automated progress
    rotation (`npm run progress:rotate`, `npm run ci:progress-rotate`,
    `.github/workflows/progress-rotate.yml`, and the bot doc-review and
    archive duplicate-sentence exemptions under `REQ-PRC-104` and
    `D8326-006`), keeping the latest three entries inline and archiving ten
    historical entries into
    [docs/progress-history/2026-12.md](progress-history/2026-12.md).
  - [#412](https://github.com/nobul-tech/viewsesh/pull/412) (`ab9c34c4`,
    mission `M8326-016-sdlc-context-hardening`) made `session-context.ts`
    pointer-only with a one-line area feature summary and sanitized diagnostics
    (`D8326-009`, `D8326-011`, `REQ-HRN-070`, `071`, `073`, `290`), generated
    `docs/engineering/research-summary.md` (`<= 8 KB`) with profile and
    `subagent-context.ts` pointers (`D8326-007`), split version histories from
    `docs/decisions.md`, `docs/research/README.md` and
    `docs/engineering/tool-evaluations/README.md`, logged `D8326-013` to `015`
    (402/402 `P20` parity), tightened `design-principles.md` and
    `rfc-summary.md` for cap headroom (`D8326-013`), and archived stale plans
    under `docs/plans/completed/`.
  - [#413](https://github.com/nobul-tech/viewsesh/pull/413) (`40d1fcf7`,
    mission `M8326-014-rfc0038-tdd-architecture`) authored Proposed
    [RFC-0038](../rfcs/0038-tdd-and-verification.md) (`REQ-TDD-001` to `036`,
    `D8326-010`, `D8326-012` to `015`) with four companion supplements
    (`diagrams`, `examples`, `reference`, `test-plan`) under
    `docs/engineering/rfcs/`, registered `0038` in `rfcs/README.md`, added
    failing feature groups `F-TDD-001` through `F-TDD-004` in
    `docs/features.json` and refreshed generated traceability and summaries.
  - [#414](https://github.com/nobul-tech/viewsesh/pull/414) (`227a8af4`,
    mission `M8326-018-phase8-hook-rulings-and-pipe-fix`) updated Proposed
    [RFC-0028](../rfcs/0028-hook-corpus-guard.md) (v1.1), Proposed
    [RFC-0029](../rfcs/0029-hook-test-first.md) (v1.1) and their companion
    diagrams ([0028](engineering/rfcs/0028-hook-corpus-guard-diagrams.md),
    [0029](engineering/rfcs/0029-hook-test-first-diagrams.md)) to codify
    `D8326-015` (closing `RFI 2432-10` for #355, `RFI 2432-11` for #284/#285
    and #375), fixed `tools/trace/src/rfc-reader.ts` test-first (`REQ-RDR-005`)
    so early stdout close raising `ENOTCONN` exits zero silently alongside
    `EPIPE`, and refreshed generated summaries.
  - [#415](https://github.com/nobul-tech/viewsesh/pull/415) (`a7056f20`,
    mission `M8326-017-rfc0000-governance-and-rules`) amended
    [RFC-0000](../rfcs/0000-rfc-process.md) (v1.4, `REQ-GOV-016` to `020`),
    preserved the two omitted `2432` governance ASCII diagrams in
    [0000-rfc-process-diagrams.md](engineering/rfcs/0000-rfc-process-diagrams.md)
    (`FIG-0000-01`, `FIG-0000-02`), archived `v1.0` to `v1.1` in
    [0000-rfc-process-history.md](engineering/rfcs/0000-rfc-process-history.md),
    superseded `REQ-HRN-261` with `REQ-HRN-293` in
    [RFC-0005](../rfcs/0005-agent-harness.md) (v1.28) and
    `tools/agent-sync/src/sync.ts` for `agents/rules/rfcs.md` `paths:`
    (`["rfcs/**", "docs/engineering/rfcs/**"]`, `RFC-5`, `RFC-9`), clarified
    supplement `## Sources` inheritance in
    [RFC-0021](../rfcs/0021-developer-experience-and-releases.md) (v1.5),
    updated the RFC template, guide, index, prompts, profile and
    `docs/features.json`, and refreshed synced outputs keeping `rfc-summary.md`
    at 35,592 characters (35,624 bytes, within the 36,000 target and
    `REQ-HRN-260`'s 40,000 cap; `D8326-004`, `D8326-010`, `D8326-013`,
    `D8326-014`).
  - [#416](https://github.com/nobul-tech/viewsesh/pull/416) (`8aa546e9`,
    mission `M8326-019-lean-rfc-heavyweights`) refactored
    [RFC-0005](../rfcs/0005-agent-harness.md) (v1.29),
    [RFC-0008](../rfcs/0008-repository-build-release.md) (v1.36),
    [RFC-0012](../rfcs/0012-search.md) (v1.22) and
    [RFC-0014](../rfcs/0014-harness-evaluation.md) (v1.12) into lean RFCs
    with 21 standardized companion supplements under `docs/engineering/rfcs/`
    (`D8326-004`, `D8326-010`, `D8326-014`, `RFC-0000` v1.4 `REQ-GOV-016` to
    `019`), removing 159,553 characters (-18.96%) across the four RFCs while
    keeping all 712 frozen `REQ-*` rows and machine-checked tables
    byte-for-byte unchanged. It extracted `## Test plan` (261 rows under
    `TC-*`), `RFC-0012` `### Scale` benchmarks, rollout checklists and closed
    questions, expanded `rfc-writer` room (24,465 to 70,159 characters) and
    `code-agent` `harness` room (33,960 to 55,537 characters), and lowered
    `rfc-summary.md` to 35,117 characters (35,149 bytes).
  - [#418](https://github.com/nobul-tech/viewsesh/pull/418) (`e7935921`,
    mission `M8326-020-lean-rfc-core-and-remaining`) refactored the remaining
    30 RFCs (`0001` to `0004`, `0006`, `0007`, `0009` to `0011`, `0013`,
    `0015` to `0027`, `0030` to `0035`, `0037`) into lean format with 77
    standardized companion supplements under `docs/engineering/rfcs/`
    (`D8326-004`, `D8326-010`, `D8326-014`), removing 306,597 characters
    (-20.32%) while keeping all 1,153 `REQ-*` rows and machine-checked tables
    intact. It expanded `code-agent` `harness` headroom (55,537 to 59,784
    characters) and lowered `rfc-summary.md` to 34,979 characters (35,011
    bytes).
  - [#420](https://github.com/nobul-tech/viewsesh/pull/420) (`55c84fb5`,
    mission `M8326-037-rfc-reviewer-adversarial-redesign`) shipped the
    subagent-orchestrating `rfc-reviewer` workflow (Pass 0 plus parallel
    Passes 1 to 4 specialist subagents, four-code taxonomy and convergence
    loop) and CI-checked `## RFC review` gate across
    [RFC-0000](../rfcs/0000-rfc-process.md) (v1.5),
    [RFC-0005](../rfcs/0005-agent-harness.md) (v1.30),
    [RFC-0015](../rfcs/0015-agentic-development.md) (v1.11), canonical
    `agents/` sources and four-harness synced outputs (`D8326-016`). Competing
    Draft PRs [#417](https://github.com/nobul-tech/viewsesh/pull/417) and
    [#419](https://github.com/nobul-tech/viewsesh/pull/419) were closed after
    commander selection.
  - [#422](https://github.com/nobul-tech/viewsesh/pull/422) (`c44fed93`,
    mission `M8326-039-attestation-pr-body-and-161`) accelerated
    [#161](https://github.com/nobul-tech/viewsesh/issues/161) to `v0.0` with
    the live `commit-msg` hook, `agy-trailers`, canonical eight-harness
    allow-list and subagent `agent != Agent-Session` distinctness, and enforced
    structured `## Requirements`, `## Tests` and `## AI assistance` provenance
    cross-checks (`D8326-018`). It also completed the first live Antigravity
    `rfc-reviewer` trial against
    [RFC-0007](../rfcs/0007-agent-attestation.md) (v1.9) and
    [RFC-0016](../rfcs/0016-change-delivery-lifecycle.md) (v1.6).
  - [#395](https://github.com/nobul-tech/viewsesh/pull/395) (`3c012d2f`,
    automated update) bumped `markdownlint-cli2` from `0.24.1` to `0.24.2` via
    `/merge` (`D7141-094`).
  - [#423](https://github.com/nobul-tech/viewsesh/pull/423) (`08022254`,
    automated update) bumped `zizmor-action` to `v0.9.2` and `zizmor` to
    `1.33.1` via `/merge` (`D7141-094`).
  - [#421](https://github.com/nobul-tech/viewsesh/pull/421) (`e4058081`,
    automated update) bumped `@tanstack/react-virtual` from `3.14.26` to
    `3.14.28` via `/merge` (`D7141-094`); Dependabot PR
    [#394](https://github.com/nobul-tech/viewsesh/pull/394) stays open while
    five CI checks fail.
  - [#428](https://github.com/nobul-tech/viewsesh/pull/428) (`40b1331b`,
    mission `M8326-040-session-close-housekeeping`) logged `D8326-019` through
    `D8326-026` in [decisions.md](decisions.md) (v1.72) and
    [design-principles.md](design-principles.md) (v1.65), codified `D8326-024`
    as `HR-10` in [AGENTS.md](../AGENTS.md) and `agents/hard-rules.json`,
    updated `F-GOV-002` and `F-HRN-179` notes in
    [features.json](features.json) and added the post-consolidation roadmap and
    quarantine notice to
    [357-rfc-consolidation.md](plans/357-rfc-consolidation.md) (v1.12). It also
    reflected filing and cross-linking `#424` through `#427` and
    `nobul-tech/aitools#268`, retiring 16 completed session `8326` worktrees
    plus one detached worktree, and embedding the session handoff in the PR
    body.
- **Next:**
  - [#426](https://github.com/nobul-tech/viewsesh/issues/426) (next priority;
    blocks `#424` and `#425`) persists every `rfc-reviewer` run under
    `docs/engineering/rfcs/reviews/` using UTC hour/minute filenames, defines
    the single-source report schema in `RRR-TEMPLATE.md`, adds
    `npm run check:reviews` in `tools/repo-check` plus `pr-review-check.ts`
    path verification, requires `rfc-writer` to commit new `D*` rows before
    review and records `#422` Antigravity pass-worker notes (`D8326-019` to
    `021`).
  - [#424](https://github.com/nobul-tech/viewsesh/issues/424) (blocked by
    `#426`; blocks `#357`; co-designed with `#425`) audits the quarantined
    `#357` CSVs and merged PRs (`#358`, `#384` to `#420`) without rewriting Git
    history, redesigns the unified lifecycle across Decisions, Principles,
    Requirements, Features and Pull Requests in reviewed RFCs and ships
    `npm run check:refs` failing nonexistent, retired or superseded IDs and
    `RFI` citations in `rfcs/*.md` (`D8326-021` to `023`, `D8326-026`).
  - [#425](https://github.com/nobul-tech/viewsesh/issues/425) (blocked by
    `#426`; co-designed with `#424`) audits Proposed `RFC-0035` before any
    reference use, then standardizes GitHub issue governance via a
    single-source template supplement generating `.github/ISSUE_TEMPLATE/*.yml`,
    one shared local and Actions linter, four-harness `issue-writer`, a
    dedicated `P23` `issue-preflight` hook RFC with GitHub MCP
    `create_issue`/`update_issue` denies and four-harness behavioral
    evaluations (`D8326-024` to `026`).
  - [#427](https://github.com/nobul-tech/viewsesh/issues/427) and
    [nobul-tech/aitools#268](https://github.com/nobul-tech/aitools/issues/268)
    can run in parallel at any time: `#427` resolves five verified
    doc/`RFC-0036` alignments and three worktree-tooling reliability fixes, and
    `nobul-tech/aitools#268` updates Antigravity `/delegate` guidance for
    `viewsesh`'s live `commit-msg` hook, `agy-trailers` and root
    `Agent-Session`.
  - [#426](https://github.com/nobul-tech/viewsesh/issues/426),
    [#424](https://github.com/nobul-tech/viewsesh/issues/424) and
    [#425](https://github.com/nobul-tech/viewsesh/issues/425) gate independent
    `rfc-reviewer` acceptance reviews across the 22 Proposed RFCs (`0006`,
    `0017` to `0020`, `0022` to `0038`), which run next before resuming the
    `v0.0`, `v0.1` and `v0.2` backlog bullets below (`D8326-026`).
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
  - [#357](https://github.com/nobul-tech/viewsesh/issues/357) is quarantined
    (`D8326-023`) and blocked by
    [#424](https://github.com/nobul-tech/viewsesh/issues/424) until the unified
    lifecycle redesign audits prior supersession outputs and retires
    [357-rfc-consolidation.md](plans/357-rfc-consolidation.md) (`F-GOV-001`
    remains `failing`).
  - [#424](https://github.com/nobul-tech/viewsesh/issues/424) and
    [#425](https://github.com/nobul-tech/viewsesh/issues/425) are blocked by
    [#426](https://github.com/nobul-tech/viewsesh/issues/426) so upcoming
    governance RFCs use persisted review reports and `npm run check:reviews`.
  - [#319](https://github.com/nobul-tech/viewsesh/issues/319) (paid API
    activation) and
    [#343](https://github.com/nobul-tech/viewsesh/issues/343) (Proposed
    RFC-0022 acceptance) await explicit commander authorization.

### Session 8326 attestation provenance correction

Per [RFC-0007](../rfcs/0007-agent-attestation.md#failure-recovery), `main`
history remains intact for pull requests `#396` through `#416` in session
`efcf58c7-372e-408d-b587-2b2a7adc8326`. Earlier commits carried stale model
slugs copied from prior commit logs before the `commit-msg` hook and
`pr:preflight` local model cross-check were accelerated under
[#161](https://github.com/nobul-tech/viewsesh/issues/161). Verified runtime
provenance on `antigravity-app/2.42.0`: pull requests `#396` through `#413`
ran on `gemini-4-neon-medium`, and pull requests `#414` through `#416` ran on
`gemini-4-neon-xhigh`.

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

## Archive

| Period | File | Entries | Date range | Sessions |
| --- | --- | --- | --- | --- |
| 2026-12 | [2026-12.md](progress-history/2026-12.md) | 11 | 2026-12-08 to 2026-12-19 | `01a28baf`, `01a286f1`, `01a2767a`, `00401494`, `27fe3bd6`, `893905db`, `64a39e81` |
