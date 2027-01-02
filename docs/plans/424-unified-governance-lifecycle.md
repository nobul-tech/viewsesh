# Unified governance lifecycle plan (#424 and #425)

This execution plan coordinates the multi-session governance redesign tracked
in [#424][424] and co-designed with [#425][425] ahead of [#426][426] and
[#431][431] (`D8efc-003`, `D2ffd-001`, `D2ffd-002`, `D2ffd-004`, `D2ffd-005`,
`D1062-001`, `D1062-002`, `D1062-005`, `P25`). Canonical authority lives in
[decisions.md](../decisions.md), [design-principles.md](../design-principles.md)
and Accepted RFCs under [rfcs/](../../rfcs/README.md). Move this file to
`docs/plans/completed/` when [#424][424] closes (`REQ-PRC-100`, `D65ce-045`).

v1.5 (2027-01-02, `#477`): cites the active successors of superseded
`REQ-GOV-*` rows (`REQ-GOV-077` to `079`, `087` to `089` and `094`) in the
milestone table and proof matrix, and retitles the proof matrix for the v0.0
`#424` requirements.

v1.4 (2026-12-31, mission `M2f16-001-finish-454-audit-refs`): updates the
[#454][454] entry and the proof matrix for its pull request, which lands
`D1062-008` and `RFC-0040` v1.11 (flat tool-evaluation archive exemption;
`REQ-GOV-081` to `084` superseded by `REQ-GOV-087` to `089` and `094`), the
repo-wide citation sweep, `npm run audit:refs` in `npm run check` and the
`ci.yml` `guard` job, and `F-GOV-003` `"passing"`.

v1.3 (2026-12-29, mission `Mff61-004-decisions-principles-csv-research-plans`):
records follow-up issue [#454][454] for the deferred repo-wide legacy
`audit:refs` sweep and CI activation (keeping `F-GOV-003` `"failing"` per `P8`
while `#424` ships `check:refs`, retires all six `#357` CSV ledgers and moves
[357-rfc-consolidation.md](completed/357-rfc-consolidation.md) to
`docs/plans/completed/`) and aligns superseded requirement lineage syntax.

v1.2 (2026-12-29, mission `M1062-011-impl-424-governance-lifecycle`): expands
Stage 2 into the concrete `#424` execution plan off `main` (`9006eeee`) after
Stage 1 acceptance (`D1062-002`–`005`), adding exact file ownership, TDD
milestone sequence with `AssertionError` red-first stubs, 29-requirement proof
matrix, reviewed 42-RFC codemod safety and rollback checks, and child-mission
breakdown.

v1.1 (2026-12-28, mission `M1062-001-rfc0040-r3-and-pr`): refreshes
`D2ffd-003` references to `D1062-001` (recording `P25` upward-only citation
discipline and committed `docs/decisions.md` immutability carve-out) and notes
Stage 0 merged in `#436` (`ea587bde`).

v1.0 (2026-12-27, mission `M2ffd-004-2ffd-decisions-research-plan`): initial
execution plan grounded in `D2ffd-001` through `D2ffd-005`, promoted research
note [2ffd-1](../research/2ffd-1-rfc-frontmatter-adr-sdlc.md) and independent
audit baselines `M2ffd-002` and `M2ffd-003`.

## Open issues in scope and sequence

- [#424][424] (highest priority; v0.0; blocks `#426` and `#357`): redesign the
  unified five-entity governance lifecycle across Decisions, Principles,
  Requirements, Features and Pull Requests on top of `D8efc-001`. Ship
  Accepted `RFC-0040` v1.8 (`D1062-002`), rename `tools/trace/` to
  `tools/governance/`, migrate all 42 RFCs to strict inline YAML frontmatter,
  retire all six `docs/engineering/357-*.csv` ledgers and ship
  `check:refs`/`audit:refs` (deferring the repo-wide legacy `audit:refs` sweep
  and CI activation to [#454][454], keeping `F-GOV-003` `"failing"` per `P8`).
- [#454][454] (v0.0; follow-up to `#424`; closes with its pull request):
  `D1062-008` makes flat dated `docs/engineering/tool-evaluations/<tool>.md`
  snapshots immutable archives (`RFC-0040` `REQ-GOV-087` to `089`, `094`),
  the legacy sweep clears every blocking `audit:refs` finding across `rfcs/`,
  `docs/`, `tools/`, `packages/`, `apps/` and `fixtures/` (legacy tests
  awaiting other issues keep audited `check-refs-allow:` waivers), and
  `npm run audit:refs` runs in `npm run check` and the `ci.yml` `guard` job.
  `F-GOV-003` moves to `"passing"` with `npm run features:check` proving every
  listed requirement (`P8`).
- [#425][425] (co-designed with `#424`; v0.0; blocks `#426`): standardize
  GitHub issue authoring, lifecycle transitions and dependencies across all
  five v0.0 harnesses via one author-conditional schema (Accepted `RFC-0041`
  v1.8, `D1062-003`, and Accepted `RFC-0042` v1.4, `D1062-004`). Reconciles
  canonical `countSentences()` import (`D1062-005`) after `#424` lands.
- [#426][426] (v0.0; blocked by `#424` and `#425`; blocks `#431`): persist
  review reports across all review types under `docs/engineering/reviews/`
  governed by shared `RRR-TEMPLATE.md`, grant file-write access to all
  generated agent types across five harnesses with caller-owned commits, and
  enforce `check:review`/`audit:reviews` (`D8efc-002`, `D1062-001`).
- [#427][427] (v0.0; coordinated with `#424`): complete `RFC-0036` v1.4 cutover
  of `npm run rfc` (`TC-` permanent H2 IDs, YAML frontmatter header compaction,
  `--list`/`--query` over `docs/engineering/rfc-index.json`, `realpath` and
  non-symlink containment, `tools/governance/` relocation).
- [#357][357] (v0.0; quarantined and blocked by `#424`): original RFC
  consolidation and supersession tracking issue. Closes once `#424` completes
  lossless migration, deletes all six `357-*.csv` shadow ledgers and moves
  [357-rfc-consolidation.md](completed/357-rfc-consolidation.md) to
  `docs/plans/completed/` (`D8326-023`, `D2ffd-001`).
- [#431][431] (v0.0; attestation bootstrap merged in `#432` / `81f8b119`, root
  `opencode.jsonc` merged in `#435` / `80595d0d`; full RFC blocked by `#426`):
  author and converge `rfcs/0039-harness-opencode.md` (`REQ-HOC-*`) with
  persisted review reports right after `#426` lands, then run independent
  acceptance reviews across the 22 `Proposed` RFCs (`D8efc-003`, `D8efc-004`).

## Settled governance architecture

Six active rulings (`D2ffd-001`, `D2ffd-002`, `D2ffd-004`, `D2ffd-005`,
`D1062-001` superseding `D2ffd-003` and establishing `P25`, and `D1062-002` /
`D1062-005` accepting `RFC-0040` v1.8 and unifying `countSentences()`) lock the
implementation contract:

| Decision | Core architectural contract | Target RFCs and tools |
| --- | --- | --- |
| `D2ffd-001` | Single-arrow zero-CSV governance graph (`REQ-*` in `rfcs/*.md` -> `decisions.md`, non-RFC decisions -> `#NNN`, `features.json` adding `superseded`/`retired` -> `REQ-*`, tests -> `REQ-*`), compiled mechanically into `governance-index.json` and compact `active-decisions.md`; retire all six `357-*.csv` files (retaining `357-baseline.md` and `357-consolidation-report.md` as historical prose snapshots). | `RFC-0040`, `tools/governance/`, `RFC-0000`, `RFC-0008` (`REQ-BLD-234`, replacing `REQ-BLD-226`) |
| `D2ffd-002` | Standalone [design-principles.md](../design-principles.md) constitution free of `(D*)` citation walls well within the 24,000-byte cap (`REQ-HRN-276`); optional informal principle prose in `decisions.md`; retiring `REQ-HRN-028` (`REQ-HRN-182`) and marking Rejected `RFC-0032`. | `RFC-0040`, `RFC-0005` (`REQ-HRN-182`), Rejected `RFC-0032`, `docs/AGENTS.md` |
| `D1062-001` | Establishes `P25` (upward-only citations, plain-language new `docs/decisions.md` rows, permanent IDs only, committed decision-row immutability carve-out for superseded IDs and legacy RFIs while blocking stale citations and session RFIs on new rows); places `doc-refs.ts` in `tools/repo-check/` (`check:refs`/`audit:refs`) wired into `npm run check`, with deterministic hard failures, audited waivers, advisory-vs-strict shorthand checks and extended `D65ce-064` frozen-ID cleanup exception. | `RFC-0040`, `docs/design-principles.md` (`P25`), `tools/repo-check/src/doc-refs.ts` |
| `D2ffd-004` | Rename `tools/trace/` to `tools/governance/` (removing RFC compilation from `tools/agent-sync/`); strict zero-dep inline YAML frontmatter on `rfcs/*.md` (omitting `title:`, `decisions:`, `not_for:`, keeping `# RFC-NNNN: Title` and `## Summary`, `<= 250`-char `description`); 5-column passive `rfc-summary.md` (`<= 40 KB`) + `rfc-index.json`; update `pr-review-check.ts` and `rfc-reader.ts` (`TC-`). | `RFC-0040`, `tools/governance/`, `tools/agent-sync/`, `tools/md-lint/`, `RFC-0036` |
| `D2ffd-005` | Diff-derived five-entity PR transitions inside `npm run check` and `pr:preflight` with no new always-required PR template headings (`## Decision rollout` conditional under `REQ-DLV-065`, superseding `REQ-DLV-060`, zero merge auto-acceptance per `REQ-GOV-001`). | `RFC-0040`, `RFC-0016`, `tools/ci/src/governance-diff.ts` |
| `D1062-002`, `D1062-005` | `RFC-0040` v1.8 Accepted; canonical linear `O(n)` ReDoS-free `countSentences()` hosted in leaf `tools/governance/src/decisions.ts` (single-pass inline-code/link stripping, six abbreviations `e.g.`, `i.e.`, `etc.`, `vs.`, `incl.`, `cf.`, closing quotes/brackets), reused by `tools/repo-check/src/progress.ts` and later `#425` `issue-lint.ts`. | `RFC-0040`, `tools/governance/src/decisions.ts`, `tools/repo-check/src/progress.ts` |

## Completed stages

### Stage 0 — Governance foundation (`#436`, `#441`, `#442`)

- Recorded `D2ffd-001`–`005` (v1.74), `D1062-001` (v1.75), and `D1062-002`–`005`
  (v1.78); converted [design-principles.md](../design-principles.md) to a
  standalone `P1`–`P25` constitution; promoted
  [2ffd-1](../research/2ffd-1-rfc-frontmatter-adr-sdlc.md) and indexed it in
  [docs/research/README.md](../research/README.md).

### Stage 1 — RFC specification and acceptance (`#442` at `9006eeee`)

- Converged `RFC-0040` v1.8, `RFC-0041` v1.8 and `RFC-0042` v1.4 through
  independent `rfc-reviewer`, `compliance-verifier` and `doc-reviewer`,
  accepted under `D1062-002`–`005` (`#442`), flipped superseded `REQ-GOV-006`–
  `015` and superseded `REQ-HRN-258`–`260` markers, updated `F-GOV-001` and
  registered `F-GOV-003` (v0.0) and `F-GOV-004` (v0.1).

## Stage 2 — Concrete `#424` TDD execution plan

All `#424` work executes in one isolated git worktree off `main` (`926ff0fe`),
strictly adhering to `ci:red-first` (`REQ-BLD-043`) and `ci:test-integrity`
(`REQ-BLD-045`–`048`). Because `tools/ci/src/red-first.ts` requires every newly
added requirement-named test to fail strictly by `AssertionError` (never by
`ERR_MODULE_NOT_FOUND` or syntax error) at its first commit, every TDD batch
commits typed no-op stubs alongside failing tests (`test:`) before its
implementation commit (`feat:`), and every intentional existing-test migration
is logged line by line in PR `## Test changes`.

### Exact file map

| Area | Files created, renamed, modified or deleted |
| --- | --- |
| `tools/governance/` (renamed from `tools/trace/`) | Rename workspace `@viewsesh/trace` -> `@viewsesh/governance`; relocate canonical `macos-metadata.ts` (`REQ-BLD-235`); add `frontmatter.ts`, `decisions.ts` (canonical `countSentences()`), `features-schema.ts`, `rfcs.ts`, `governance-sync.ts`, `frontmatter-codemod.ts`, `frontmatter-manifest.json`; update `trace.ts`, `rfc-reader.ts` (`TC-`, YAML, `--list`/`--query`, `realpath`/non-symlink); add `test/{frontmatter,decisions,features-schema,governance-sync,frontmatter-codemod}.test.ts` and update `test/{macos-metadata,rfc-reader,rfc-reader-v2,rfc-pipe,trace,trace-supplements}.test.ts`. |
| `tools/repo-check/` | Add zero-dependency `src/doc-refs.ts` + `test/doc-refs.test.ts` (`check:refs`/`audit:refs`); re-export `isMacosMetadata` & `MACOS_METADATA_PATTERNS` in `src/macos-metadata.ts`; import `countSentences()` from `../../governance/src/decisions.ts` in `src/progress.ts`; update `src/progress-rotate.ts` + `test/progress-rotate.test.ts` (`REQ-PRC-133` superseding `REQ-PRC-104`); update `test/leak-check.test.ts` (`NODE_V8_COVERAGE` URL + `REQ-BLD-235`) and `test/macos-metadata.test.ts` (`REQ-BLD-235`); add `'governance:sync'`, `'check:refs'`, `'audit:refs'` to `CONTRACT_SCRIPTS` in `src/workflows.ts`. |
| `tools/features/` | Update `src/features-check.ts` + `test/features-check.test.ts` to import from `tools/governance/` and enforce four-status schema (`REQ-GOV-053`). |
| `tools/agent-sync/` | Decouple `src/sync.ts` off raw RFC header parsing and `rfc-summary.md` generation (reading `docs/engineering/rfc-index.json` for `REQ-HRN-069` & `indexedRfcs`); update `src/qualification.ts` import; update `src/codex.ts` baseline (`docs/engineering/active-decisions.md`); update `test/{sync,codex-reading,harness-matrix,macos-metadata}.test.ts`. |
| `tools/md-lint/` | Add `docs/engineering/active-decisions.md` to `GENERATED_EXACT` in `src/generated.ts`; harden `src/pr-review-check.ts` (`REQ-GOV-063` split-endpoint validation, `<mergeBase>` bot revocation, YAML frontmatter + dual base/head fence-aware H2 span checks) + `test/{pr-review-check,macos-metadata}.test.ts`. |
| `tools/ci/` | Add `src/governance-diff.ts` + `test/governance-diff.test.ts` (`REQ-GOV-090`–`092`); extend `src/pr-body.ts` `KNOWN_SECTIONS` with `'Decision rollout'` (`REQ-DLV-065`) + `test/pr-body.test.ts`; invoke `governance-diff.ts` from `src/pr-metadata.ts` (with `<mergeBase>` bot revocation) + `test/pr-metadata.test.ts`; update `src/features-diff.ts` (`REQ-GOV-053` + Git hardening) + `test/features-diff.test.ts`; update `src/pr-preflight.ts` `checkCheckout`; update `src/release.ts`, `src/progress-rotate-pr.ts`, `test/{macos-metadata,progress-rotate-pr}.test.ts`. |
| `tools/agent-hooks/` & `tools/harness-eval/` | Remove retired `REQ-HRN-028` reminder in `tools/agent-hooks/src/{format-on-edit,codex}.ts` + update `test/{format-on-edit,agy-hooks,codex-reading,codex-compact-skills}.test.ts`; refresh line-1 comment in `tools/agent-hooks/test/attest-commit-msg.test.ts`; update to `REQ-BLD-235` (superseding `REQ-BLD-184`) in `tools/harness-eval/src/eval.ts:50` and `test/macos-metadata.test.ts:1,55`. |
| Root configs & CI | Update `package.json` (`governance:sync`, `check:refs`, `audit:refs`, updated `rfc`/`trace`, `check` order), `package-lock.json`, `.gitattributes`, `.github/workflows/ci.yml` (`guard` job `governance-check` steps), `.github/workflows/harness-eval.yml` (`on.push.paths`). Leave `opencode.jsonc` untouched for `#425`. |
| RFCs, governance docs & agents | Migrate all 42 `rfcs/NNNN-*.md` to strict YAML frontmatter + update `rfcs/TEMPLATE.md`, `rfcs/README.md`, `rfcs/0004-threat-model.md` (`T14`/`T16`/`T24`/`T26`), `rfcs/0036-rfc-reader.md` (`TC-`), and active stale/RFI/CSV citations (`D1062-001` retained-ID cleanups logged in `Versions:`); backfill 16 verified `superseded_by` cells in `docs/decisions.md` (preserving all committed prose per `P25`); refresh `docs/design-principles.md` (+ `docs/design-principles-history.md`), `docs/research/README.md`, `AGENTS.md`, `docs/AGENTS.md`, `rfcs/AGENTS.md`, `agents/rules/{rfcs,build,harness}.md`, `agents/profiles/{session-commander,mission-commander,rfc-writer}.md`, `agents/prompts/{compliance-verifier,rfc-writer}.md`, `agents/codex-reading.json`; delete all six `docs/engineering/357-*.csv` files; archive `docs/plans/357-rfc-consolidation.md` to `docs/plans/completed/`; regenerate `docs/engineering/{rfc-summary.md,rfc-index.json,governance-index.json,active-decisions.md}`, `docs/traceability.md`, `.claude/`, `.cursor/`, `.agents/`, `.codex/`; update `docs/features.json` and `docs/progress.md`. |

### Ordered milestone sequence and child mission breakdown

| Order | Child Mission | Milestones & Requirements | TDD Commit Pair |
| --- | --- | --- | --- |
| 1 | `M7596-001-governance-workspace-and-core` | Rename `tools/trace/` -> `tools/governance/`, relocate `macos-metadata.ts` (`REQ-BLD-235`), build `frontmatter.ts`, `decisions.ts` (canonical `countSentences()`), `features-schema.ts`, `rfcs.ts`, `features-check.ts`, updated `trace.ts` & `rfc-reader.ts` (`REQ-GOV-051`, `053`, `060`–`062`, `064`, `070`, `REQ-RDR-006`). | `test(governance): ...` (with typed stubs) -> `feat(governance): ...` |
| 2 | `M7596-002-governance-sync-and-indexes` | Implement `governance-sync.ts` (`npm run governance:sync`, 4 outputs, `'wx'` staging, Windows retry, `finally` cleanup, rollback, `--json`, `rfcs/README.md` parity), update `generated.ts`, `.gitattributes`, `package.json`, `workflows.ts` `CONTRACT_SCRIPTS` (`REQ-GOV-052`, `072`, `074`–`076`, `REQ-GOV-077`, which supersedes `REQ-GOV-071`, and `REQ-GOV-078`, which supersedes `REQ-GOV-073`). | `test(governance): ...` (with typed stub) -> `feat(governance): ...` |
| 3 | `M7596-003-doc-refs-checker` | Implement zero-dependency `tools/repo-check/src/doc-refs.ts` (`check:refs`, `audit:refs`), all 7 shorthand rules, cross-line `RFI`, `P25` committed-row immutability, reserved range starts, case-sensitive offline links, audited waivers, `--json` (`REQ-GOV-050`, `055`, `080`, `085`, `086`, and four rows since superseded by `REQ-GOV-087` to `089` and `094`). | `test(repo-check): ...` (with typed stub) -> `feat(repo-check): ...` |
| 4 | `M7596-004-pr-gates-and-hrn028-retirement` | Harden `pr-review-check.ts` (`REQ-GOV-063`), extend `pr-body.ts` (`REQ-DLV-065`), build `governance-diff.ts` + wire into `pr-metadata.ts` (`REQ-GOV-090`–`092`), update `features-diff.ts` & `pr-preflight.ts`, retiring `REQ-HRN-028` in `format-on-edit.ts`/`codex.ts` (`REQ-HRN-182`). | `test(ci): ...` (with typed stub) -> `feat(ci): ...` |
| 5 | `M7596-005-codemod-agent-sync-and-rfcs` | Build `frontmatter-codemod.ts` + reviewed 42-RFC `frontmatter-manifest.json`, verify SHA-256 parity on disposable copy (`TST-7`), migrate all 42 `rfcs/NNNN-*.md` + `rfcs/TEMPLATE.md`, decouple `tools/agent-sync/`, regenerate indexes, wire `governance:sync -- --check` into `check` and `ci.yml` (`REQ-GOV-065`, `070`). | `test(governance): ...` (with typed stub) -> `feat(governance): ...` |
| 6 | `M7596-006-lossless-migration-csv-retirement-and-guidance` | Apply 16 `docs/decisions.md` `superseded_by` backfills, refresh `docs/design-principles.md` & `rfcs/0004-threat-model.md` (`T14`/`T16`/`T24`/`T26`) + `rfcs/0036-rfc-reader.md` (`TC-`), clean active `RFI`/stale-ID/`357-*.csv` citations, archive `357-rfc-consolidation.md` to `docs/plans/completed/`, delete all six `357-*.csv` files, complete the 5-harness guidance of superseded `REQ-GOV-093` (now `REQ-GOV-079`) + `active-decisions.md` profile cutover, track deferred repo-wide legacy `audit:refs` sweep and CI activation in [#454][454] (keeping `F-GOV-003` `"failing"` per `P8`), update `docs/features.json` & `docs/progress.md` (`REQ-GOV-050`, `053`, `055`, `079`, `080`). | `test(agent-sync): ...` -> `feat(governance): ...` |
| 7 | `M7596-007-full-verification` | Run full local verification suite, measure `context-profiles.md` headroom and latency, prove `node_modules/`-absent `doc-refs.ts` execution, gather `## Environment evidence` (`D65ce-038`). | Verification report (zero code edits) |
| 8–11 | `M7596-008` (`doc-reviewer`), `M7596-009` (`compliance-verifier`), `M7596-010` (`code-reviewer`), `M7596-011` (`rfc-reviewer`) | Run all four independent reviews in parallel against pinned HEAD SHA (base prompt for edited `compliance-verifier.md` per `REQ-PRC-009`; full `rfc-reviewer` Pass 0 + Passes 1–4 because legacy-to-YAML switch disqualifies `EXEMPT: mechanical` per `REQ-GOV-063`), fix any findings in delta commits, pass `npm run pr:preflight`, open PR, watch CI to green, pause before merge. | Review verdicts + delta fixes if needed |

### Verification and proof matrix (v0.0 `#424` requirements)

| Requirement(s) | Proof tags | Test suite file(s) and key negative controls |
| --- | --- | --- |
| `REQ-GOV-050` | `[example]` | `tools/repo-check/test/doc-refs.test.ts`, `tools/agent-sync/test/sync.test.ts` (planted `(D*)` in `P1`, stale header `D*`, 24,001-byte `.agents/rules/design-principles.md`). |
| `REQ-GOV-051` | `[property]` | `tools/governance/test/decisions.test.ts` (`REQ-GOV-051 property:` generated decision logs, duplicate IDs, 1–3 sentence `countSentences()` + 100 KB `< 100 ms` ReDoS test, cycles, chronological checks, `REQ-HRN-108` cells). |
| `REQ-GOV-052`, `072`, `074`, `076`–`078` | `[example]`, `[property]` (`072`, `078`) | `tools/governance/test/governance-sync.test.ts` (unmapped Accepted req, dangling upward link, 5-col table caps & pipe escaping, shuffled-input property tests for `rfc-index.json` & `governance-index.json` 7 stages, `active-decisions.md` 200 KiB notice & `REQ-HRN-108`, `rfcs/README.md` parity). |
| `REQ-GOV-053` | `[example]` | `tools/governance/test/features-schema.test.ts`, `tools/features/test/features-check.test.ts`, `tools/ci/test/features-diff.test.ts` (4-status schema, `supersededBy` cycles, `retiredReason` `D*`, `ci:features-diff` transitions & deletion `D*`). |
| `REQ-GOV-055` | `[example]` | `tools/repo-check/test/doc-refs.test.ts` (planted `357-*.csv` file or active non-archive link exits 1; immutable `357-baseline.md`/`357-consolidation-report.md` pass). |
| `REQ-GOV-060`, `061`, `062` | `[property]` (`060`, `061`), `[example]` (`062`) | `tools/governance/test/frontmatter.test.ts` (LF/CRLF parity, BOM, 16 KiB/256-line caps, forbidden keys/constructs, `REQ-HRN-108`, cross-RFC cycles/monotonicity/archived-RFC warnings). |
| `REQ-GOV-063` | `[example]` `[environment]` | `tools/md-lint/test/pr-review-check.test.ts` (real `git` disposable repos: frontmatter keys, format switch, dual base/head H2 smuggling, bot revocation on governance/bot-list edits, split-endpoint exit 2). |
| `REQ-GOV-064`, `REQ-RDR-006` | `[example]` `[environment]` | `tools/governance/test/rfc-reader.test.ts`, `rfc-reader-v2.test.ts` (subprocess YAML compact header, `TC-` discovery, legacy `TP-` rejection, `--list`/`--query` literal matching, symlink rejection, sanitized stderr). |
| `REQ-GOV-065` | `[example]` `[environment]` | `tools/governance/test/frontmatter-codemod.test.ts` (disposable copy of live repo `TST-7`, exact SHA-256 parity `## Summary`..EOF on all 42 RFCs, multi-ID `RFC-0021`, planted 1-byte mutation fail). |
| `REQ-GOV-070`, `REQ-BLD-235` | `[example]` `[environment]` | `tools/governance/test/governance-sync.test.ts`, `tools/governance/test/macos-metadata.test.ts`, `tools/repo-check/test/leak-check.test.ts`, `tools/repo-check/test/workflows.test.ts` (leaf DAG, `governance:sync` before `agents:sync`, `ci.yml` `guard` steps, zero `tools/trace/`). |
| `REQ-GOV-075` | `[example]` `[environment]` | `tools/governance/test/governance-sync.test.ts` (subprocess `--check`/`--json`/`--root`, input & output symlink rejection, `'wx'` staging, `finally` cleanup, mid-rename rollback, exit codes `0`/`1`/`2`/`3`). |
| `REQ-GOV-080`, `085`–`089`, `094` | `[example]`, `[property]` (`086`, `087`, `088`, `094`), `[environment]` (`080`) | `tools/repo-check/test/doc-refs.test.ts`, `doc-refs-tool-eval-archive.test.ts` (subprocess including `node_modules/`-absent check, binary count, `1 MiB`/`4 MiB` + `750 KiB` notice, reserved range starts, `P25` committed vs `+` decision rows, `D1062-008` flat tool-evaluation archive exemption with case-mismatch, nested-path and symlink fail-closed checks, wrapped `RFI`, case-sensitive links, 7 shorthand classes, waivers, `P11` sanitization & `--json`). |
| `REQ-GOV-090`–`092`, `REQ-DLV-065` | `[example]`, `[environment]` (`090`, `092`) | `tools/ci/test/governance-diff.test.ts`, `pr-body.test.ts`, `pr-metadata.test.ts`, `pr-preflight.test.ts` (real `git` disposable repos: `pr-metadata --range`, `## Decision rollout`, zero auto-acceptance including `D8efc-003` self-accept block, all 7 `REQ-GOV-092` edge cases). |
| `REQ-GOV-079`, `REQ-HRN-182` | `[example]` `[environment]` | `tools/agent-sync/test/{sync,codex-reading}.test.ts`, `tools/agent-hooks/test/{format-on-edit,agy-hooks,codex-reading,codex-compact-skills}.test.ts` (zero `357-*`, `active-decisions.md` headroom, retired `REQ-HRN-028` absent). |

### Codemod safety, parity and rollback checks

- **Reviewed manifest (`tools/governance/frontmatter-manifest.json`):** Declares
  explicit reviewed `description` (`10`–`250` UTF-16 chars, zero links/`<`/`>`),
  `target`, and `requires` (acyclic, maturity-monotonic) for every one of the
  42 numbered RFCs (`0000`–`0038`, `0040`–`0042`), while `rfc`, `status`,
  `accepted_date`/`accepted_by` (extracting RFC-specific decision IDs such as
  `D65ce-063` for `RFC-0021` with `accepted_date: "2026-12-15"`), `created`,
  `version`, `authors`, `supersedes` and `superseded_by` derive
  deterministically from existing RFC headers and `Versions:`.
- **Disposable-copy gate (`TST-7`):** Run `frontmatter-codemod.ts` in a
  temporary clone first, verify byte-exact SHA-256 parity from `## Summary` to
  EOF on all 42 RFCs, and confirm `governance:sync -- --check`,
  `trace -- --check`, and `lint:md` exit `0` before applying to the worktree.
- **Rollback (`D40ff-008`):** Before any post-`#424` YAML RFC merges to `main`,
  revert via `git revert` in a fix PR; after later YAML RFCs land, ship a
  forward-fix PR narrowing the offending check or adding an audited
  `check-refs-allow:` waiver with regression tests.

## Subsequent stages

### Stage 3 — `#425` TDD implementation and five-harness evaluations

- Executed in parallel under [#425][425] (`RFC-0041` v1.8 and
  `RFC-0042` v1.4), rebasing onto merged `#424` to replace interim
  `tools/repo-check/src/sentences.ts` with canonical
  `tools/governance/src/decisions.ts` `countSentences()` (`D1062-005`) and land
  its six narrow companion RFC amendments with unlocked `rfc-writer` headroom;
  closes `#425`.

### Stage 4 — Downstream unblocked governance and harness work

- **Execute [#426][426]:** land `docs/engineering/reviews/` (`rfcs/`,
  `compliance/`, `code/`, `docs/`), shared `RRR-TEMPLATE.md`, all-agent write
  permissions across all five `v0.0` harnesses with caller-owned commits, and
  `tools/repo-check/src/review-reports.ts` (`check:review`, `audit:reviews`).
- **Execute [#431][431] and Proposed RFC acceptance:** author and converge full
  `rfcs/0039-harness-opencode.md` (`REQ-HOC-*`) with persisted review records
  under `docs/engineering/reviews/rfcs/`, followed by independent acceptance
  reviews across the 22 `Proposed` RFCs (`D8efc-003`, `D8efc-004`).

[424]: https://github.com/nobul-tech/viewsesh/issues/424
[425]: https://github.com/nobul-tech/viewsesh/issues/425
[426]: https://github.com/nobul-tech/viewsesh/issues/426
[427]: https://github.com/nobul-tech/viewsesh/issues/427
[357]: https://github.com/nobul-tech/viewsesh/issues/357
[431]: https://github.com/nobul-tech/viewsesh/issues/431
[454]: https://github.com/nobul-tech/viewsesh/issues/454
