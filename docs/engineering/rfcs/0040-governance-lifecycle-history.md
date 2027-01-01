# RFC-0040 History: Unified governance lifecycle

- Supplement to: [RFC-0040](../../../rfcs/0040-governance-lifecycle.md)
- Normative status: Non-normative reference (requirements live exclusively in
  RFC-0040)

Archived `Versions:` entries (`v1.0` to `v1.12`, newest first) moved verbatim
from `RFC-0040` (`REQ-GOV-016`, `D8326-004`).

## Versions

- v1.12 (2026-12-31, mission Mb6ba-001-rfc-writer-soft-budgets, `#528`,
  `D2f16-048`) supersedes `REQ-GOV-071` -> `REQ-GOV-077` (the 40,000- and
  1,000-code-unit `rfc-summary.md` caps become soft limits: reported, recorded
  and non-blocking), `REQ-GOV-073` -> `REQ-GOV-078` (an `overflows` array in
  `governance-index.json`) and `REQ-GOV-093` -> `REQ-GOV-079` (a profile over
  its budget stops failing `agents:sync -- --check`; `RFC-0005`
  `REQ-HRN-294`); updates Design ("Governance index schema", "Compact passive
  `rfc-summary.md` and redoable sizing"), `## Alternatives`, `## Test plan`,
  `## Supplements`, `## Sources`, `0040-governance-lifecycle-test-plan.md`
  (`REQ-GOV-029` negative controls) and `EX-0040-02`; applies `D1062-001`
  citation cleanups
  of superseded `D8326-013`, `REQ-GOV-071` and `REQ-GOV-093`; and archives
  `v1.9` in `0040-governance-lifecycle-history.md` (`REQ-GOV-016`).
- v1.11 (2026-12-30, mission M1187-001-rfc0040-and-d1062-008) supersedes
  `REQ-GOV-081` -> `REQ-GOV-087`, `REQ-GOV-082` -> `REQ-GOV-088`,
  `REQ-GOV-083` -> `REQ-GOV-089` and `REQ-GOV-084` -> `REQ-GOV-094`
  (`D1062-008`, `#454`, `REQ-GOV-026`) adding flat single-level
  `^docs/engineering/tool-evaluations/[^/]+\.md$` snapshots (pure path-based
  matching, case-insensitive ASCII basename exclusions `readme.md`,
  `agents.md` and `claude.md` across both `tool-evaluations/` and `research/`,
  and `caseSensitive: true` on-disk case validation for explicit `check:refs`
  targets) to `isImmutableArchive`; retains `REQ-GOV-085` as a logged
  `REQ-GOV-026`/`D1062-001` non-behavioral reference cleanup (`081`->`087`,
  `084`->`094`, `082`->`088`, `083`->`089`); pins leading-clause
  `requirements[id].superseded_by` extraction in Governance index schema;
  updates `## Requirements`, `## Design`, `## Alternatives`, `## Security and
  privacy`, `## Test plan`, `## Supplements`, `## Sources`,
  `0040-governance-lifecycle-test-plan.md` (per-row `REQ-GOV-029` negative
  controls and `REQ-BLD-236` seeding clauses),
  `0040-governance-lifecycle-examples.md`, `rfcs/README.md` and
  `docs/features.json` (`F-GOV-003`); and archives `v1.8` in
  `0040-governance-lifecycle-history.md` (`REQ-GOV-016`).
- v1.10 (2026-12-29, mission Mdc3a-002-rfcs-0036-0040-0041-cleanup) applies
  non-behavioral `check:refs` lineage-syntax cleanup on superseded `F-HRN-258`
  and `REQ-HRN-258`–`260` citations in Design and Security and privacy
  (`D1062-001`, zero normative changes), expands frontmatter `requires` with
  `0007`, `0008` and `0016`, adds `docs/engineering/rfc-index.json`
  (`REQ-GOV-072`) to the prompt-injection boundary, closes the `#424`
  pre-cutover superseded `F-HRN-258`/`RFC-4` and `active-decisions.md`
  windows, records the `#424` -> `#454` Milestone 4 `audit:refs` phase split
  (`P8`), and archives `v1.7` in `0040-governance-lifecycle-history.md`
  (`REQ-GOV-016`).
- v1.9 (2026-12-28, M1062-010) removes rejected `RFC-0038` from Rollout
  Milestone 4's active cleanup list (exempt as `Rejected` under `REQ-GOV-081`,
  `D1062-006`), replaces `F-TDD-001` with a synthetic `Proposed`-only failing
  feature fixture omitting `#<n>` in `note` in `TC-0040-02` (zero normative
  changes), and archives `v1.6` in `0040-governance-lifecycle-history.md`.
- v1.8 (2026-12-28, mission M1062-005-accept-rfcs-0040-0041-0042) records
  commander acceptance (`D1062-002`), reconciles `REQ-GOV-051`/`070`
  `countSentences()` grammar and `#425` staging under `D1062-005` (`review
  after`), tightens `## Summary` telegraphically (`D8326-013`), updates
  Rollout Milestones 1, 4 and 5 (adding `RFC-0004` `T14`/`T24` sync and
  current `#424` state), records bounded residual risks (`F-HRN-258`/`RFC-4`,
  context-profile headroom, `rfcs/README.md`/`0041-reference.md` bot scope),
  and archives `v1.5` in `0040-governance-lifecycle-history.md`
  (`REQ-GOV-016`).
- v1.7 (2026-12-28, mission M1062-001-rfc0040-r3-and-pr) resolves both Round 7
  `rfc-reviewer` findings (`R7-OBJ-01`, `R7-COR-01`) under `D1062-001`:
  broadens `REQ-GOV-081` reserved `REQ-<AREA>-<NNN>` range-start recognition to
  every exact range start declared in the `Range` column of `rfcs/README.md`
  `## Requirement ID ranges` (covering both reserved unwritten RFCs and
  unallocated reserved sub-ranges on existing RFCs such as
  `0011-user-interface-test-plan.md` and `rfcs/0005-agent-harness.md`) with
  optional inline backtick and ASCII-hyphen tolerance around range bounds,
  pairs inline reserved range-start examples with valid range syntax across
  `RFC-0040` and `0040-governance-lifecycle-test-plan.md`, moves synthetic
  nonexistent negative-control fixtures into fenced `EX-0040-03` blocks, and
  re-syncs `EX-0040-01/02/03` exact counts. Archives `v1.4` in
  `0040-governance-lifecycle-history.md`.
- v1.6 (2026-12-28, mission M1062-001-rfc0040-r3-and-pr) resolves all 7 Round 6
  `rfc-reviewer` findings (`R6-OBJ-01` to `03`, `R6-COR-01` to `04`) under
  commander ruling `D1062-001`: grandfathers committed `docs/decisions.md`
  `Decision` and `rationale` cells from `REQ-GOV-082` `RFI` failures while
  keeping newly added `+` decision rows strictly blocking (keyed by unique row
  `ID` against `HEAD`/`<mergeBase>` so permitted blank-`rationale` backfills
  stay unflagged); recognizes exact reserved `REQ-<AREA>-<NNN>` range-start
  tokens in `rfcs/README.md` `## Requirement ID ranges` paired with range
  syntax (`REQ-GOV-081`); exempts non-RFC top-of-file inline `v<M>.<N>`
  version-changelog paragraphs (excluding `docs/design-principles.md`) strictly
  from superseded/retired/Rejected failures and adds standalone `superseded` to
  automatic lineage keywords (`REQ-GOV-081`); moves `P25` plain-language
  new-decision authoring out of `[property]` `REQ-GOV-051` into Design and
  `REQ-GOV-093`; corrects committed-row immutability attribution from
  `D7141-051` to `D2432-001`/`D1062-001`/`P25`; updates `rfcs/{0000,0008,0015}`
  `## Sources` to `v1.75`/`v1.68` and `0040-examples.md`; and fixes active
  `compliance-verifier.md`, `docs/progress.md` and Milestone 4 superseded-ID
  entries (`D2ffd-003`, `D8326-021`, `D8326-022`). Archives `v1.3` in
  `0040-governance-lifecycle-history.md`.
- v1.5 (2026-12-28, mission M1062-001-rfc0040-r3-and-pr) resolves all 3 Round 5
  `rfc-reviewer` findings (`R5-OBJ-01`, `R5-OBJ-02`, `R5-OBJ-03`) under
  commander ruling `D1062-001` (superseding `D2ffd-003`) and new design
  principle `P25`: requires linear `O(n)` single-pass code/link stripping and
  negative-lookbehind patterns in `REQ-GOV-051`'s sentence counter
  (`decisions.ts` and `progress.ts`) with a `100 KB` `< 100 ms` ReDoS test;
  exempts committed `docs/decisions.md` `Decision` and `rationale` cells from
  `REQ-GOV-081` superseded/retired/Rejected failures while blocking nonexistent
  IDs, `REQ-GOV-051`/`082` defects and newly added `+` decision rows citing
  stale IDs, removing the pipe-table `check-refs-allow:` workaround; embeds
  `P25` (`P1`–`P25`, plain-language new decision rows) and `D1062-001` across
  `RFC-0040`, supplements and coordinated amendments; and adds active inbound
  `357-rfc-consolidation.md` links, remaining `REQ-GOV-093` updates and
  pre-`audit:refs` active superseded-`D*`/baseline cleanup sweeps to Milestone
  4. Archives `v1.2` in `0040-governance-lifecycle-history.md`.
- v1.4 (2026-12-28, mission M1062-001-rfc0040-r3-and-pr) resolves all 4 Round 4
  `rfc-reviewer` findings (`R4-OBJ-01`, `R4-COR-01`, `R4-REC-01`, `R4-REC-02`)
  and `D8326-024`/`D40ff-008` compliance items: adds post-acceptance
  `F-GOV-001`, `docs/design-principles.md` (`:278`, `:293`) and active sibling
  RFC/supplement/agent citation migrations ahead of `audit:refs`, requires zero
  third-party imports in `doc-refs.ts` for `ci.yml`'s `guard` job, removes
  unnumbered rollout placeholders, unmerged SHAs and session-relative mission
  labels in favor of objective preconditions and `#424` / `REQ-GOV-*` IDs,
  adds `D40ff-008` owners/actions/retests to the `750 KiB` sharding notice and
  `> 3.0 s`/`> 5.0 s` latency triggers, moves concrete `REQ-GOV-084` fixtures
  into fenced `EX-0040-03` blocks, updates `EX-0040-02` UTF-8 byte counts,
  places link definitions above `## Supplements`, adds `D65ce-063`/`D7141-029`
  to `S3`, and omits volatile minor versions in `docs/features.json`. Archives
  `v1.1` in `0040-governance-lifecycle-history.md`.
- v1.3 (2026-12-28, mission M1062-001-rfc0040-r3-and-pr) resolves all 9 Round 3
  `rfc-reviewer` findings (`R3-OBJ-01` to `04`, `R3-COR-01` to `03`,
  `R3-REC-01` to `02`): anchors `REQ-GOV-091` `Decision` acceptance and
  conditional-date predicates against all 17 live Accepted RFCs (blocking
  `D8efc-003` self-acceptance), enforces unique `ID` values across
  `docs/decisions.md` (`REQ-GOV-051`, `REQ-GOV-092(2)`), adds `(?!\w)` to
  `REQ-GOV-084`'s `Option` regex and removes raw shorthand jargon from
  `0040-test-plan.md`, aligns `#424` live test/`NODE_V8_COVERAGE`/
  `checkCheckout`/superseded-citation and `codex-reading`/`codex-compact-skills`
  migrations, pins `governance-check` as steps inside `ci.yml`'s `guard` job
  (`REQ-BLD-051`), fixes `REQ-GOV-081` lineage phrasing, adds
  `outputs[].bytes` UTF-8 units and exact `EX-0040-*` snapshots, and adds
  `RFC-0008` `REQ-BLD-055` pending `P19` notice and `features-diff.ts` Git
  hardening. Archives `v1.0` in `0040-governance-lifecycle-history.md`.
- v1.2 (2026-12-27, mission M2ffd-006-rfc0040-governance-lifecycle) closes all
  22 remaining Round 2 `rfc-reviewer` findings (`11` retained `R1-*` and `11`
  new `R2-*`): defines closed `governance-index.json` seven-stage enums and
  `governance:sync --json` / `rfc --query --json` schemas, fixes `REQ-GOV-084`
  `Option` regex and case flags, removes self-failing literal `RFI` tokens,
  places the sentence counter and single `macos-metadata.ts` predicate in leaf
  `tools/governance/`, resolves `PREFLIGHT_JOBS` (`REQ-DLV-014`) via existing
  `ci:pr-metadata`, narrows `REQ-GOV-093` profile cutover to stay within
  `REQ-HRN-254` caps, hardens dual base/head H2 mapping, split-endpoint Git
  validation, input symlinks, bot revocation (`P19`), `REQ-GOV-091`
  conditional/non-acceptance checks and `REQ-GOV-081` Rejected-RFC exemptions,
  wires `audit:refs` into `ci.yml` (`#424`), adds `active-decisions.md`
  growth triggers and `REQ-HRN-108` decision-cell hygiene, and reconciles
  `0030` supplements and `RFC-0036` (`P8`).
- v1.1 (2026-12-27, mission M2ffd-006-rfc0040-governance-lifecycle) addresses
  all 48 Round 1 `rfc-reviewer` findings (`R1-OBJ-01` to `23`, `R1-COR-01` to
  `08`, `R1-RISK-01` to `08`, `R1-REC-01` to `09`): removes duplicate rows
  `REQ-GOV-054` and `REQ-GOV-056` in favor of `RFC-0000` `REQ-GOV-027`/`028`,
  defines complete `schemaVersion: 1` schemas (`governance-index.json` with
  seven `D2882-019` stages, `rfc-index.json`, `doc-refs --json`, `rfc --list`/
  `--query`), hardens YAML 1.2.2 parsing, `pr-review-check.ts`, `realpath`
  containment, `REQ-GOV-085` closed waivers, git invocation and `P11`
  sanitization, decouples Stage 2 from `#431` OpenCode generation and splits
  Stage 2 into `PR 2A`, `PR 2B` and `PR 2C`.
- v1.0 (2026-12-27, mission M2ffd-006-rfc0040-governance-lifecycle) specifies
  the unified five-entity governance lifecycle, zero-dependency RFC YAML
  frontmatter, `tools/governance/` workspace and compiled indexes,
  `check:refs`/`audit:refs` integrity checks, and diff-derived pull request
  transitions (`D2ffd-001` to `D2ffd-005`, `D8efc-001`, `D8efc-004`, `#424`).
