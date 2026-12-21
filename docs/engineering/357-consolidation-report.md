# RFC consolidation report and implementation roadmap (#357)

This report is the Phase 11 (`M8326-008-independent-reconciliation`)
independent reconciliation of Phases 1 through 10 against `origin/main` at
`2efcf6b8` (PR [#408](https://github.com/nobul-tech/viewsesh/pull/408)),
closing the specification-consolidation program tracked in
[the consolidation plan](../plans/357-rfc-consolidation.md) and
[#357](https://github.com/nobul-tech/viewsesh/issues/357).

All counts, joins and preservation checks were recomputed independently from
canonical repository files rather than copied from phase summaries (D2882-013,
D2882-019).

## Executive verdicts

Per D2882-019 and P8, specification completeness, preservation, implementation
readiness and release evidence are reported as four separate verdicts.

| Verdict dimension | Result | Summary |
| --- | --- | --- |
| Specification completeness | **Complete with 2 diagram omissions & 21 Proposed RFCs** | All 38 RFCs (`0000`–`0037`) align with `rfcs/README.md`; 100% of active Accepted requirements (1,575/1,575) map to `docs/features.json`; 399 decisions have 1:1 `P20` citations in `docs/design-principles.md`. Two `2432` governance ASCII diagrams (`lines 1110–1120` and `1125–1145`) were omitted from RFC-0000 and routed for follow-up. |
| Preservation | **Verified intact** | All nine preserved `65ce` historical tips (`34f37b3e`, `73f83565`, `52d5d790`, `8fc91c46`, `039dd581`, `388d2a7b`, `03459533`, `afb2c598`, `6972b196`) and the untracked `65ce-12-5` `pr-preflight.test.ts` remain intact. All 42 `#201` proposals now record receiving revisions (`0e75f277` / `9c3f6035`). All dated `357` baseline snapshots remain untouched. |
| Implementation readiness | **Ready by wave (v0.0 -> v0.1 -> v0.2)** | Core v0.0 engineering contracts (`RFC-0000`, `0005`, `0007`, `0008`, `0014`, `0015`, `0016`, `0021`) and v0.1 product contracts (`RFC-0001`–`0004`, `0009`–`0013`) are Accepted and mapped. Twenty-one Proposed RFCs (`0006`, `0017`–`0020`, `0022`–`0037`) await commander or delegated acceptance before binding implementation. |
| Release & operational evidence | **Not yet satisfied (34 passing / 130 failing)** | 130 feature groups remain `failing`; 683 active Accepted requirements lack named tests in `docs/traceability.md`; native multi-surface qualification (`#216`, `#334`, `#342`, `#354`), `#172` operational audit, `#176` scheduled runner self-test and `#204`/`#205`/`#206` desktop proofs remain open. |

## 1. Independent audit of Phases 1 through 10

Every merged consolidation phase was audited against its actual squash commit
on `origin/main`.

| Phase | PR & squash SHA | Verified scope on `origin/main` | Open exceptions |
| --- | --- | --- | --- |
| 1 · Baseline | [#384](https://github.com/nobul-tech/viewsesh/pull/384) (`b3f705b9`) | Reconciled 386 decisions, 24 principles, 1,609 requirement rows, 34 passing / 113 failing features (22 demotions). | Dated snapshot preserved; superseded by live counts below. |
| Interlude | `c53166dc` (7 PRs) | `#293`, `#304`, `#320`, `#351`–`#353`, `#359`; named active IDs rose 926 -> 937. | `#385` mobile title-only squash incident remains open (v0.0). |
| 2 · Governance | [#388](https://github.com/nobul-tech/viewsesh/pull/388) (`275a7ba8`) | Closed `#195`; RFC-0000 v1.2 (`REQ-GOV-001`–`015`, `F-GOV-001`); 421 replacements, 585 endpoints, 1,989 actions. | `#357` `npm run supersession` checker/index open; 2 `2432` ASCII diagrams omitted (see §4). |
| 3 · Delivery | [#389](https://github.com/nobul-tech/viewsesh/pull/389) (`4c6af032`), [#390](https://github.com/nobul-tech/viewsesh/pull/390) (`29400c66`) | `D0ea4-001` accepted RFC-0016 v1.4; all 46 delivery rows mapped (34 passing / 123 failing); 426 / 591 / 2,040 maps. | `#200` implementation, `#172` operational audit, `#344` evidence/measurement open. |
| 4 · Repo & services | [#396](https://github.com/nobul-tech/viewsesh/pull/396) (`26028c4a`) | RFC-0008 v1.35 (`REQ-BLD-220`–`233`), RFC-0021 v1.4, Proposed RFC-0022 v1.0 (`REQ-API-001`–`043`), `inventoryRefs` contract, `2432` Git-isolation diagram. | RFC-0022 acceptance, `#343`/`#354`/`#386` implementation, `#319` paid activation open. |
| 5 · Product arch | [#397](https://github.com/nobul-tech/viewsesh/pull/397) (`3a14a95d`) | RFC-0001 v1.21, RFC-0002 v1.18, RFC-0003 v1.8 (`REQ-ING-041`), RFC-0004 v1.28, RFC-0013 v1.8, `methodology.md` v0.15, `D8326-001`–`005`. | RFC-0013 v1.9 reconciled in Phase 11; `#252`/`#378`/`#381` proof open. |
| 6 · Product caps | [#404](https://github.com/nobul-tech/viewsesh/pull/404) (`159d1ddf`) | Proposed RFC-0006 v1.3, RFC-0009 v1.11, RFC-0010 v1.11 (`#386`), RFC-0011 v1.9, RFC-0012 v1.21 (`D8326-002`), Proposed RFC-0037 v1.0 (`#368`), `357` maps (432 / 607 / 2,042). | RFC-0006/0037 acceptance, `#204`/`#205`/`#377`/`#379`/`#380` proof open. |
| 7 · Shared harness | [#398](https://github.com/nobul-tech/viewsesh/pull/398) (`0e75f277`) | RFC-0005 v1.27 (`REQ-HRN-171`–`178`, folding `170` into `172`), RFC-0014 v1.11 (`REQ-HRN-153`, `156`–`165`), Proposed RFC-0017 v1.6 (`REQ-HEN-001`–`022`), 11 `D8326-004` supplements. | RFC-0017 acceptance; `201-recovery.csv` backfilled with `0e75f277` in Phase 11. |
| Handoff audit | [#405](https://github.com/nobul-tech/viewsesh/pull/405) (`ae1e2e63`) | Audited 110 stale handoff items, filed `#399`–`#403`, recorded `D8326-008` retiring `.aitools/channel/handoffs/`. | `#399`–`#403` tracked in issue queue. |
| 8 · Hooks | [#407](https://github.com/nobul-tech/viewsesh/pull/407) (`dc0a9062`) | Authored Proposed RFC-0024 through RFC-0035 (`REQ-HOK-001`–`599`) + 12 diagram supplements; codified `D8326-009` pointer-only output. | Acceptance and v0.0/v0.1 migration (`#354`, `#355`); `RFI 2432-10`, `RFI 2432-11`, `#375` held under `REQ-PRC-017`. |
| 9 · Native harnesses | [#406](https://github.com/nobul-tech/viewsesh/pull/406) (`9c3f6035`) | Recovered Proposed RFC-0018 v1.1, RFC-0019 v1.1, RFC-0020 v1.1; reconciled Proposed RFC-0023 v1.9 + 4 companion docs. | All 4 RFCs Proposed; 1 design round left; `201-recovery.csv` backfilled with `9c3f6035` in Phase 11. |
| 10 · Agent artifacts | [#408](https://github.com/nobul-tech/viewsesh/pull/408) (`2efcf6b8`) | Reconciled guides (restored `#356` `tools/AGENTS.md` + `tools/CLAUDE.md`), PR template, 10 area rules, 8 profiles, 5 prompts, 5 skills (`hook-writer`, `viewsesh-api`). | Native delivery, launch and behavioral proofs open (`#316`, `#317`, `#334`, `#342`, `#354`, `#356`, `#371`, `#372`). |

## 2. Recomputed traceability joins

Independent recomputation on `origin/main` (`2efcf6b8`) plus Phase 11's six
newly recorded Session `8326` decisions (`D8326-006`, `007`, `009`–`012`):

| Metric | Phase 1 (`b3f705b9`) | Phase 3 (`4c6af032`) | Phase 11 reconciled |
| --- | ---: | ---: | ---: |
| Logged decisions (`docs/decisions.md`) | 386 | 387 | 399 |
| Principle-cited decisions (`docs/design-principles.md`) | 386 / 386 | 387 / 387 | 399 / 399 |
| RFCs indexed (`rfcs/README.md`) | 21 | 21 | 38 (17 Accepted, 21 Proposed) |
| Total requirement rows (`## Requirements`) | 1,609 | 1,624 | 1,895 |
| Active Accepted requirements | 1,475 | 1,488 | 1,575 |
| Active Proposed requirements | 92 | 94 | 269 |
| Superseded requirement rows / direct links | 42 / 47 | 42 / 47 | 51 / 56 |
| Duplicate requirement IDs across RFCs | 0 | 0 | 0 |
| Active requirements missing proof tags | 0 | 0 | 0 |
| Active Accepted requirements mapped in `features.json` | 1,475 / 1,475 | 1,488 / 1,488 | 1,575 / 1,575 |
| Active Proposed requirements mapped / awaiting acceptance | 53 / 39 | 53 / 41 | 92 / 177 |
| Feature groups (`passing` / `failing`) | 147 (34 / 113) | 157 (34 / 123) | 164 (34 / 130) |
| Undefined or superseded IDs in `features.json` | 0 | 0 | 0 |
| Absent test file paths in `features.json` | 0 | 0 | 0 |
| `docs/traceability.md` named-test (all) / untested Accepted rows | 926 / 597 | 937 / 601 | 931 / 683 |
| `357` CSV maps (replacements / endpoints / actions) | 417 / 579 / 1,989 | 426 / 591 / 2,040 | 432 / 607 / 2,042 |

Preserved special dispositions (acceptance criteria):

- `F-HRN-011` remains `passing` at the adapter boundary (`D65ce-068`); live
  `commit-msg` failure proof waits on `#161` (v0.1).
- `F-HRN-238` remains `passing` pending `#172`'s independent operational audit
  (`D65ce-044`).

## 3. Supersession, `#201` transfer and historical preservation

- **CSV link integrity (`357-replacements.csv` & `357-endpoints.csv`):** Zero
  missing `From` endpoints and zero missing `To` endpoints across all 432
  replacement records and 607 source selectors. Supporting `Decision IDs`
  citations cover 308 decisions (198 as `From`/`To` endpoints plus 110 cited
  only as supporting authority).
- **Eight undated endpoints held under `REQ-GOV-003`:** `REQ-BLD-117`,
  `REQ-HRN-054`, `REQ-HRN-055`, `REQ-HRN-056`, `REQ-HRN-254`, `REQ-HRN-256`,
  `REQ-HRN-257` and `REQ-SEC-316` retain `Adopted UTC = unknown`. Any
  precedence claim relying on those eight adoption dates stays held pending
  historical resolution under `#357`.
- **Actions without requirement IDs:** Five historical/user-limit rows in
  `357-artifacts.csv` carry no requirement ID by design; the 17 API-policy and
  inventory actions identified in Phase 2 now map to Proposed `RFC-0022`
  (`#343`, `REQ-API-001`–`043`) and `RFC-0008` v1.35 (`#354`,
  `REQ-BLD-220`–`229`).
- **`#201` recovery (`docs/engineering/201-recovery.csv`):** All 42 proposals
  are now backfilled with receiving revisions: 9 Phase 7 shared proposals ->
  `0e75f277` (with `REQ-HRN-170` folded into `REQ-HRN-172` per `#308`/`#309`
  and `REQ-HRN-202` -> `REQ-HRN-161` held pending acceptance) and 33 Phase 9
  native proposals -> `9c3f6035`. All seven `#275` rulings are reconciled in
  specification; native runtime proof remains open under `#219`, `#267`,
  `#269`–`#271`, `#273`–`#275` and `#334`.
- **Preserved `65ce` branches and worktrees:** All nine commits (`34f37b3e`,
  `73f83565`, `52d5d790`, `8fc91c46`, `039dd581`, `388d2a7b`, `03459533`,
  `afb2c598`, `6972b196`) and the untracked `65ce-12-5`
  `tools/agent-hooks/test/pr-preflight.test.ts` remain intact on disk/git.
  Branch and worktree retirement requires a separate commander authorization
  after verified transfer (`D2882-006`).

## 4. Handoff ASCII-diagram preservation audit (2432 lines 1097–1857)

Every one of the 26 fenced diagrams in `357-rfc-consolidation-handoff-2432.md`
(private 2432 checkpoint worktree, lines 1097–1857) was verified line by line
against `rfcs/`, `docs/engineering/rfcs/` and `agents/`:

- **24 of 26 diagrams preserved verbatim** in their owning RFCs or `D8326-004`
  diagram supplements:
  - Git isolation (`1151–1168`): `0008-repository-build-release-diagrams.md`
  - Reading selection (`1176–1202`): `0005-agent-harness-diagrams.md`
  - Reading lists, scopes, instructions & pre-emission (`1206–1346`, 5
    diagrams): `0024-hook-required-context-diagrams.md` (and `0017`)
  - Area guidance & access flow (`1351–1403`, 2 diagrams):
    `0025-hook-area-context-diagrams.md`
  - RFC boundaries, `RFC-0017` outline, hook template, I/O, shims, workspace &
    qualification hierarchies (`1410–1795`, 12 diagrams):
    `0017-harness-engineering-diagrams.md`, `0017`/`0018`/`0023`,
    `0026-hook-dependency-check-diagrams.md` and `agents/prompts/hook-writer.md`
  - Self-report probe & 93-ack negative control (`1800–1834`, 2 diagrams):
    `0014-harness-evaluation-diagrams.md` and
    `0024-hook-required-context-diagrams.md`
  - `PRC-103` offline status flow (`1839–1856`):
    `0034-hook-engineering-status-diagrams.md`
- **2 of 26 diagrams omitted (flagged for canonical owner):**
  - Lines `1110–1120` (**Decision propagation tree**) and lines `1125–1145`
    (**Supersession lifecycle flow**) were condensed into a single arrow line
    in `RFC-0000` line 234.
  - **Recovery action:** Owner of `RFC-0000` / `#357` creates
    `docs/engineering/rfcs/0000-rfc-process-diagrams.md` under `D8326-004`
    (`FIG-0000-01` and `FIG-0000-02`) and cites both IDs from `RFC-0000`.

## 5. Outstanding RFIs, contradictions and queue reconciliation

### Live GitHub issue queue (171 open issues)

| Milestone | Open count | Notes |
| --- | ---: | --- |
| `v0.0` | 75 | Engineering, governance, harness, hooks, CI and Codex. Includes `#357`, `#200`, `#216`, `#220`, `#334`, `#342`, `#343`, `#354`–`#356`, `#172`, `#176`, `#275`, `#385`, `#400`, `#401`. |
| `v0.1` | 82 | Product v0.1 (`#204`–`#206`, `#208`, `#214`, `#252`, `#377`–`#381`, `#386`, `#399`, `#402`, `#403`) plus harness v0.1 (`#201`, `#273`). Note: `#241` is still milestone `v0.1` on GitHub and moves to `v0.0` under `D8326-006`. |
| `v0.2` | 13 | Product v0.2 (`#210`, `#211`, `#328`, `#361`–`#369`, `#243`). |
| None | 1 | `#147` (standing harness evaluation status issue). |

### Held rulings and exceptions

| Item | Authority / issue | Target | Owner & required recovery action |
| --- | --- | --- | --- |
| 2 omitted `2432` ASCII diagrams (`1110–1120`, `1125–1145`) | `D8326-004`, `#357` | v0.0 | `#357` / `RFC-0000` owner: add `0000-rfc-process-diagrams.md` (`FIG-0000-01`/`02`) and cite from `RFC-0000`. |
| 8 undated endpoints (`REQ-BLD-117`, `HRN-054`–`056`, `254`, `256`, `257`, `SEC-316`) | `REQ-GOV-003`, `#357` | v0.0 | `#357` owner: hold precedence claims depending on these dates until historical adoption dates are verified. |
| `RFI 2432-10` (external corpus-guard write scope) | `REQ-PRC-017`, `#355`, `RFC-0028` | v0.0 | Commander ruling needed; preserve existing repo safeguards until resolved. |
| `RFI 2432-11` (verified foreign-repo diagnostic vs silence) | `REQ-PRC-017`, `D65ce-071`, `#284`, `#285`, `RFC-0029` | v0.0 | Commander ruling needed; hold disputed foreign-repo assertions and keep zero enforcement/log writes there. |
| Checked-write logging in `test-first` | `REQ-PRC-017`, `#375`, `RFC-0029` | v0.0 | Commander ruling needed; preserve existing passing `test-first` assertions until settled. |
| `#241` milestone alignment (`v0.1` -> `v0.0`) | `D8326-006`, `REQ-PRC-104` | v0.0 | Maintainer/agent: update `#241` milestone to `v0.0` and ship `progress:rotate` keeping latest 3 entries. |
| `#220` reservation release | `rfcs/README.md`, `#200`, `#201`, `#220` | v0.0 | Keep `#220` blocked until both `#200` and `#201` release their remaining ID holds. |
| Paid API activation & auditor activation | `Df9cf-030`, `#319`, `#172` | v0.0 | Keep `PR_API_REVIEW_ENABLED` off until `#319` authorization; run `#172` operational audit under separate authorization. |

## 6. Prioritized implementation roadmap

### Wave A — v0.0 Governance, acceptance and core harness (75 + `#241` issues)

1. **Accept Proposed v0.0 RFCs** (`D7141-071`): Review and accept `RFC-0017`
   (harness engineering), `RFC-0022` (API policy), `RFC-0023` (Codex),
   `RFC-0024`/`0025` (context hooks), `RFC-0026`–`0035` (remaining hook
   contracts) and `RFC-0036` (RFC reader v2, `D8326-005`), plus author
   Proposed `RFC-0038` (`REQ-TDD-001`–`049`, `D8326-012`).
2. **Ship supersession & hygiene tooling:** Implement `npm run supersession`
   and independent proof (`#357`, `F-GOV-001`), add `0000-rfc-process-diagrams.md`,
   ship `#241` `progress:rotate` (`D8326-006`) and `D8326-007`/`010`/`011`
   lean-doc and `session-context` updates.
3. **Deliver v0.0 hooks & native verification:** Implement shared hook
   architecture, `required-context` (`#334`) and `area-context` (`#354`) across
   all four harnesses, native Codex CLI/Desktop qualification (`#216`),
   `tools/` guide delivery proof (`#356`), delegation/handback trials (`#342`),
   scheduled runner self-test (`#176`), CI leak/protection parity (`#244`,
   `#329`, `#385`, `#387`), `#200` delivery code and `#172` operational audit.

### Wave B — v0.1 Product release and harness enrollment (82 issues)

1. **Core, ingest, search & CLI:** Complete `#252` (`0.1.1` adapter versions
   and `verify` ambiguity reporting per `D8326-001`), `#230`–`#234`/`#378`
   adapter conformance, `#377` missing CLI commands (`reparse`, `handover`,
   `index`, `verify --session`), `#379` bundled semantic model & local index,
   `#380` exports/handover and `#381` platform/logging proof.
2. **Desktop host, E2E & packaging:** Complete `#204` runnable host/workers,
   `#175` `npm run dev`, `#205` E2E & `REQ-UI-236` accessibility release gate
   (`D65ce-017`, `#214`), `#206`/`#168`/`#290` packaging, `#208`/`#386` signed
   update manifest verification and `#399` OpenSSF badge.
3. **Harness v0.1 migrations & coverage:** Accept `RFC-0018`–`0020` (`#201`),
   complete remaining hook migrations (`#354`), `#273` full Accepted-RFC
   coverage check, `#161` `commit-msg` hook and `#213` hidden-character guard.

### Wave C — v0.2 Extensions (13 issues)

1. **Accept & build v0.2 proposals:** Settle and accept `RFC-0006` (`#361`
   productions/Bates) and `RFC-0037` (`#368` read-only stdio MCP).
2. **Product v0.2 capabilities:** Single-file desktop import (`#210`), Cursor
   Agents/IDE sources (`#211`), offline-safe timestamping (`#362`), logged
   redaction (`#363`), deletion (`#367`), signed Ubuntu apt repo (`#366`),
   side-by-side beta (`#328`) and search fusion/presentation redesign (`#369`).
