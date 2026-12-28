# Progress log

This log records what each session finished, what comes next and what
blocks progress. [docs/AGENTS.md](AGENTS.md) defines the entry format,
order and timing.

## 2026-12-27: session ses_d473d344 (OpenCode, 2ffd)

Settled five governance architecture decisions (`D2ffd-001` through
`D2ffd-005`) grounded in independent research (`M2ffd-001`) and audits
(`M2ffd-002`, `M2ffd-003`), converted [design-principles.md](design-principles.md)
into a standalone constitution, reserved `RFC-0040` through `RFC-0042`,
published [plan #424](plans/424-unified-governance-lifecycle.md) and backfilled
`#435`'s squash SHA (`80595d0d`) in Session `8ffd`.

- **Done:**
  - [#436](https://github.com/nobul-tech/viewsesh/pull/436) (`ea587bde`,
    `M2ffd-004-2ffd-decisions-research-plan`, part of
    [#424](https://github.com/nobul-tech/viewsesh/issues/424) and
    [#425](https://github.com/nobul-tech/viewsesh/issues/425)): recorded
    `D2ffd-001` through `D2ffd-005` in [decisions.md](decisions.md) (v1.74),
    converted [design-principles.md](design-principles.md) (v1.67) into a
    standalone constitution, reserved `RFC-0040` through `RFC-0042` and
    promoted [2ffd-1](research/2ffd-1-rfc-frontmatter-adr-sdlc.md) plus
    [plan #424](plans/424-unified-governance-lifecycle.md).
  - `RFC-0040` specification PR (`M2ffd-006-rfc0040-governance-lifecycle`,
    converged in `M1062-001-rfc0040-r3-and-pr`, part of
    [#424](https://github.com/nobul-tech/viewsesh/issues/424), squash SHA
    once merged): authored Proposed
    [RFC-0040](../rfcs/0040-governance-lifecycle.md) v1.3 (`REQ-GOV-050`–`100`)
    and typed supplements plus coordinated amendments to Accepted `RFC-0000`,
    `0005`, `0008`, `0015` and `0016` and sibling `RFC-0030`–`0032` (`0032`
    Rejected per `D2ffd-002`) and `0036`. Registered `RFC-0040` in
    [rfcs/README.md](../rfcs/README.md) and `F-GOV-003`/`F-GOV-004` in
    [features.json](features.json) through independent `rfc-reviewer`
    convergence ahead of `D7141-071` acceptance.
  - Prerequisite read-only research and forensic audits (`M2ffd-001`,
    `M2ffd-002`, `M2ffd-003`): completed the 61-source RFC frontmatter and
    SDLC study, audited all six `357-*.csv` files, 16 `#357` PRs, eight
    `REQ-GOV-003` endpoints, 417 decision rows and the 96-file `check:refs`
    baseline, and audited Proposed `RFC-0035` (`VERDICT: fail`, 15 blocking
    defects and 12 reusable compliant patterns for `RFC-0042`).
- **Next:**
  - [#424](https://github.com/nobul-tech/viewsesh/issues/424) (highest
    priority; v0.0; blocks `#426` and `#357`): author and converge `RFC-0040`
    (`REQ-GOV-050`–`149`) plus coordinated RFC amendments, then implement
    `tools/governance/`, strict inline RFC YAML frontmatter, compact 5-column
    `rfc-summary.md`, `check:refs`/`audit:refs`, lossless migration and
    retirement of all six `357-*.csv` ledgers (`D2ffd-001`–`005`).
  - [#425](https://github.com/nobul-tech/viewsesh/issues/425) (co-designed
    with `#424`; v0.0; blocks `#426`): finalize `.github/ISSUE_TEMPLATE/*.yml`
    web-form field layout, then author and converge `RFC-0041`
    (`REQ-ISS-001`–`099`) and `RFC-0042` (`REQ-HOK-600`–`649`) to ship the
    single author-conditional issue schema, shared linter, five-harness
    `issue-writer`, `issue-preflight` hook and behavioral evaluations.
  - [#426](https://github.com/nobul-tech/viewsesh/issues/426) (v0.0; follows
    `#424` and `#425`; unblocks `#431`): persist durable review reports under
    `docs/engineering/reviews/`, define shared `RRR-TEMPLATE.md`, grant
    file-write access to all generated agent types across five harnesses with
    caller-owned commits and enforce `check:review`/`audit:reviews`
    (`D8efc-002`, `D2ffd-003`).
  - [#431](https://github.com/nobul-tech/viewsesh/issues/431) (v0.0; bootstrap
    PR `#432` merged as `81f8b119`; `opencode.jsonc` PR `#435` merged as
    `80595d0d`): draft and converge full `rfcs/0039-harness-opencode.md`
    (`REQ-HOC-*`) right after `#426` lands, then complete independent
    acceptance reviews across the 22 `Proposed` RFCs (`D8efc-003`,
    `D8efc-004`).
- **Blocked:**
  - [#426](https://github.com/nobul-tech/viewsesh/issues/426) (unified durable
    review storage and `check:review`/`audit:reviews`) is natively blocked on
    GitHub by both `#424` and `#425` pending the five-entity lifecycle and
    issue governance specifications (`D8efc-003`, `D2ffd-005`).
  - [#357](https://github.com/nobul-tech/viewsesh/issues/357) (RFC
    consolidation) remains quarantined and blocked by `#424` until migration
    deletes all six `357-*.csv` ledgers and archives
    [357-rfc-consolidation.md](plans/357-rfc-consolidation.md) (`D8326-023`,
    `D2ffd-001`).
  - [#431](https://github.com/nobul-tech/viewsesh/issues/431) (full `RFC-0039`
    OpenCode harness specification) waits on `#426` so its review records
    persist under `docs/engineering/reviews/rfcs/` (`D8efc-004`).
  - [#319](https://github.com/nobul-tech/viewsesh/issues/319) (paid API PR
    review proof) and
    [#343](https://github.com/nobul-tech/viewsesh/issues/343) (acceptance of
    Proposed `RFC-0022`) wait on explicit commander authorization before
    activation.

## 2026-12-27: session ses_d51a4e27 (OpenCode, 8ffd)

Added OpenCode V2 project configuration (`D8efc-004`) and backfilled Session
`8efc`'s latest squash SHA.

- **Done:**
  - [#435](https://github.com/nobul-tech/viewsesh/pull/435) (`80595d0d`,
    `M8ffd-003-opencode-jsonc`, part of
    [#431](https://github.com/nobul-tech/viewsesh/issues/431)): added root
    `opencode.jsonc` loading [design-principles.md](design-principles.md)
    (`D7141-048`) and [RFC-0000](../rfcs/0000-rfc-process.md) alongside
    `AGENTS.md`, verified live JSONC parsing on OpenCode V2 `2.6.7`, and
    backfilled `#434`'s squash SHA (`c295097a`) in Session `8efc`. Delivered as
    the first native OpenCode pull request using `RFC-0007` v1.10
    (`REQ-HRN-108`, `REQ-HRN-109`) `commit-msg` attestation trailers.
- **Next:**
  - [#424](https://github.com/nobul-tech/viewsesh/issues/424) (highest
    priority; co-designed with `#425`; unblocks `#426` and `#357`): audit
    quarantined `#357` artifacts, specify the unified five-entity governance
    lifecycle (Decisions, Principles, Requirements, Features, Pull Requests)
    on top of `D8efc-001`, and add `npm run check:refs`.
  - [#425](https://github.com/nobul-tech/viewsesh/issues/425) (co-designed
    with `#424` prior to `#426`): audit Proposed `RFC-0035`, standardize
    issue templates and linting, and deliver `issue-writer`,
    `issue-preflight`, and evaluations across all five `v0.0` harnesses
    (`D8efc-003`, `D8efc-004`).
  - [#426](https://github.com/nobul-tech/viewsesh/issues/426) (follows
    `#424`; unblocks full `RFC-0039`): store durable review reports under
    `docs/engineering/reviews/`, define shared templates (`RRR-TEMPLATE.md`),
    allow all five harnesses' agents to write reviews, and enforce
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
| 2026-12 | [2026-12.md](progress-history/2026-12.md) | 12 | 2026-12-08 to 2026-12-21 | `efcf58c7`, `01a28baf`, `01a286f1`, `01a2767a`, `00401494`, `27fe3bd6`, `893905db`, `64a39e81` |
