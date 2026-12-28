# Unified governance lifecycle plan (#424 and #425)

This execution plan coordinates the multi-session governance redesign tracked
in [#424][424] and co-designed with [#425][425] ahead of [#426][426] and
[#431][431] (`D8efc-003`, `D2ffd-001`, `D2ffd-002`, `D2ffd-004`, `D2ffd-005`,
`D1062-001`, `P25`). Canonical authority lives in
[decisions.md](../decisions.md), [design-principles.md](../design-principles.md)
and Accepted RFCs under [rfcs/](../../rfcs/README.md). Move this file to
`docs/plans/completed/` when [#424][424] closes (`REQ-PRC-100`, `D65ce-045`).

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
  `RFC-0040`, rename `tools/trace/` to `tools/governance/`, migrate RFCs to
  strict inline YAML frontmatter, retire all six `docs/engineering/357-*.csv`
  ledgers and enforce `check:refs`/`audit:refs` in `npm run check`.
- [#425][425] (co-designed with `#424`; v0.0; blocks `#426`): standardize
  GitHub issue authoring, lifecycle transitions and dependencies across all
  five v0.0 harnesses via one author-conditional schema (`RFC-0041`). Generate
  `.github/ISSUE_TEMPLATE/*.yml`, ship one shared local and Actions issue
  linter, deliver five-harness `issue-writer` and `RFC-0042` `issue-preflight`
  with GitHub MCP mutation denies, and pass behavioral evaluations.
- [#426][426] (v0.0; blocked by `#424` and `#425`; blocks `#431`): persist
  review reports across all review types under `docs/engineering/reviews/`
  governed by shared `RRR-TEMPLATE.md`, grant file-write access to all
  generated agent types across five harnesses with caller-owned commits, and
  enforce `check:review`/`audit:reviews` (`D8efc-002`, `D1062-001`).
- [#357][357] (v0.0; quarantined and blocked by `#424`): original RFC
  consolidation and supersession tracking issue. Stays open until `#424`
  completes lossless migration, deletes all six `357-*.csv` shadow ledgers and
  moves [357-rfc-consolidation.md](357-rfc-consolidation.md) to
  `docs/plans/completed/` (`D8326-023`, `D2ffd-001`).
- [#431][431] (v0.0; attestation bootstrap merged in `#432` / `81f8b119`, root
  `opencode.jsonc` merged in `#435` / `80595d0d`; full RFC blocked by `#426`):
  author and converge `rfcs/0039-harness-opencode.md` (`REQ-HOC-*`) with
  persisted review reports right after `#426` lands, then run independent
  acceptance reviews across the 22 `Proposed` RFCs (`D8efc-003`, `D8efc-004`).

## Settled governance architecture

Five active commander rulings (`D2ffd-001`, `D2ffd-002`, `D2ffd-004`,
`D2ffd-005`, and `D1062-001` superseding `D2ffd-003`, elevating `P25` in
[decisions.md](../decisions.md)) lock the architecture ahead of RFC acceptance:

| Decision | Core architectural contract | Target RFCs and tools |
| --- | --- | --- |
| `D2ffd-001` | Single-arrow zero-CSV governance graph (`REQ-*` in `rfcs/*.md` -> `decisions.md`, non-RFC decisions -> `#NNN`, `features.json` adding `superseded`/`retired` -> `REQ-*`, tests -> `REQ-*`), compiled mechanically into `governance-index.json` and compact `active-decisions.md`; retire all six `357-*.csv` files (retaining `357-baseline.md` and `357-consolidation-report.md` as historical prose snapshots). | `RFC-0040`, `tools/governance/`, `RFC-0000`, `RFC-0008` (`REQ-BLD-234`, replacing `REQ-BLD-226`) |
| `D2ffd-002` | Standalone [design-principles.md](../design-principles.md) constitution free of `(D*)` citation walls well within the 24,000-byte cap (`REQ-HRN-276`); optional informal principle prose in `decisions.md`; retiring `REQ-HRN-028` (`REQ-HRN-182`) and marking Rejected `RFC-0032`. | `RFC-0040`, `RFC-0005` (`REQ-HRN-182`), Rejected `RFC-0032`, `docs/AGENTS.md` |
| `D1062-001` | Supersedes `D2ffd-003` and establishes `P25` (upward-only citation discipline, plain-language new `docs/decisions.md` rows omitting downward `REQ-*`/`RFC-NNNN` IDs unless targeting that RFC or requirement, permanent IDs only, committed decision-row immutability carve-out for superseded IDs and legacy RFIs while blocking stale citations and session RFIs on new decision rows); places `doc-refs.ts` and `review-reports.ts` in `tools/repo-check/` using `check:<target>` and `audit:<plural>` wired into `npm run check`, deterministic hard failures, audited waivers, advisory-vs-strict shorthand checks and extended `D65ce-064` frozen-ID cleanup exception. | `RFC-0040`, `#426`, `docs/design-principles.md` (`P25`), `tools/repo-check/` |
| `D2ffd-004` | Three cohesive RFCs (`RFC-0040`, `RFC-0041`, `RFC-0042`); rename `tools/trace/` to `tools/governance/` (removing RFC compilation from `tools/agent-sync/`); strict zero-dep inline YAML frontmatter on `rfcs/*.md` (omitting `title:`, `decisions:`, `not_for:`, keeping `# RFC-NNNN: Title` and `## Summary`, `<= 250`-char `description`); 5-column passive `rfc-summary.md` (`<= 40 KB`) + `rfc-index.json`; update `pr-review-check.ts` and `rfc-reader.ts` (`TC-`). | `RFC-0040`–`0042`, `tools/governance/`, `tools/agent-sync/`, `tools/md-lint/`, `RFC-0036` |
| `D2ffd-005` | Diff-derived five-entity PR transitions inside `npm run check` and `pr:preflight` with no new always-required PR template headings (`## Decision rollout` conditional under `REQ-DLV-065`, superseding `REQ-DLV-060`, zero merge auto-acceptance per `REQ-GOV-001`); one author-conditional GitHub issue schema covering `Task`, `Bug`, `Feature` and `harness_support`; `#425` natively blocks `#426`. | `RFC-0040`, `RFC-0041`, `RFC-0042`, `RFC-0016`, `tools/ci/` |

## Verified research and audit baselines

Three prerequisite read-only investigations at `origin/main` (`80595d0d`)
establish the empirical baseline for RFC drafting and migration:

1. **External and local architecture study (`M2ffd-001` ->
   [2ffd-1](../research/2ffd-1-rfc-frontmatter-adr-sdlc.md)):** 61 primary
   sources verified via real Chromium browser and commit-pinned `gh api`.
   Proved `docs/engineering/rfc-summary.md` is at 34,895 of 40,000 chars
   (5,105 chars headroom before adding `RFC-0039`–`0042`), confirmed omitting
   `title:` from YAML frontmatter passes `markdownlint-cli2 v0.24.2` `MD025`
   with zero config changes, rejected `gray-matter` (`eval()` / EOL `js-yaml`)
   in favor of a zero-dependency strict TypeScript subset parser, and validated
   passive routing indexes alongside single-direction traceability graphs.
2. **Quarantined `#357`, decision-log and `check:refs` forensic audit
   (`M2ffd-002`):** Audited all six `docs/engineering/357-*.csv` files (3,511
   rows, 1.42 MB), proving zero references in `AGENTS.md`/`agents/**`/`tools/**`,
   171 out-of-bounds `path:line` pointers, immediate post-quarantine drift and
   over 98% duplication of canonical inline sources. Audited the 16-PR register
   (`#358`, `#384`–`#420`, correcting three register attribution errors),
   resolved all eight undated `REQ-GOV-003` endpoints from Git merge history
   (four superseded, four active with zero live conflicts), audited all 417
   `docs/decisions.md` rows (identifying 16 unambiguous historical
   full-supersession backfills and 33 active partial-amendment chains for
   post-acceptance migration), and measured the 96-file `check:refs` baseline
   (52 active specific `RFI` lines, 17 true stale superseded `REQ-*` citations,
   stale `rfcs/0004-threat-model.md:204` `T16`, and four nonexistent planned
   `F-*` citations).
3. **Proposed `RFC-0035` compliance audit (`M2ffd-003`, `#425` gate):**
   Independently evaluated Proposed `rfcs/0035-hook-pr-preflight.md` and its
   supplements (`VERDICT: fail`, 5 of 15 authorities passed). Isolated 11
   original compliance defects (incomplete `D40ff-008` clauses, punted native
   I/O schemas, undocumented Antigravity allow payload, omitted Windows
   `PowerShell` matcher and `D65ce-053` SHA-256 gap, `RFC-0016` flag drift,
   `v0.0`/`v0.1` target conflict, false `D2882-041` untracked-test claim,
   binding dependence on `Proposed` RFCs and orphaned `RFC-0021` sources) plus
   four post-drafting governance gaps (missing OpenCode fifth harness,
   session-relative labels, `RFC-0016` v1.6 drift, unreviewed `#357`
   provenance), while extracting 12 verified compliant architectural patterns
   safe to reuse in `RFC-0042` under explicit conditions.

## Delivery stages and gates

### Stage 0 — Governance foundation (merged in `#436`; updated by `D1062-001`)

Landed `M2ffd-004-2ffd-decisions-research-plan` ahead of RFC drafting
(`D1062-001` commit-before-review):

- Recorded `D2ffd-001` through `D2ffd-005` in [decisions.md](../decisions.md)
  (v1.74, marking `D7141-050`, `D2432-002`, `Df9cf-050`, `Df9cf-061`,
  `D8326-021` and `D8326-022` superseded), then `D1062-001` (v1.75, superseding
  `D2ffd-003`).
- Converted [design-principles.md](../design-principles.md) (v1.67; v1.68 adds
  `P25`) into a standalone constitution free of `(D*)` walls, updated
  [docs/AGENTS.md](../AGENTS.md) and updated
  `tools/agent-sync/test/harness-scope.test.ts`.
- Reserved `RFC-0040`, `RFC-0041` and `RFC-0042` in
  [rfcs/README.md](../../rfcs/README.md).
- Promoted [2ffd-1](../research/2ffd-1-rfc-frontmatter-adr-sdlc.md), indexed it
  in [docs/research/README.md](../research/README.md) (v1.39), published this
  plan and rotated [docs/progress.md](../progress.md).

### Stage 1 — RFC specification, independent review and acceptance

- **Prerequisite clarification (`#425`):** confirm exact GitHub web-form field
  layout for `.github/ISSUE_TEMPLATE/*.yml` before finalizing `RFC-0041`'s
  generated template schema.
- **Draft `RFC-0040` ([0040-governance-lifecycle.md][rfc40],
  `REQ-GOV-050`–`149`; Proposed v1.7 awaiting `D7141-071` acceptance):**
  specify the five-entity graph, strict zero-dep YAML frontmatter grammar,
  `tools/governance/` ownership (`governance:sync`, `rfc`, `trace`), compact
  5-column `rfc-summary.md` and `rfc-index.json`, `governance-index.json` and
  `active-decisions.md`, `docs/features.json` `"superseded"`/`"retired"`
  statuses, `check:refs`/`audit:refs`, diff-derived PR transition rules, and
  coordinated amendments to `RFC-0000`, `RFC-0005` (`REQ-HRN-182` retiring
  `REQ-HRN-028`), `RFC-0008` (`REQ-BLD-234` superseding `REQ-BLD-226` off
  `357-replacements.csv`), `RFC-0015`, `RFC-0016` (`REQ-DLV-065` superseding
  `REQ-DLV-060`), `RFC-0030`, `RFC-0031`, `RFC-0036` (`TC-` support) and
  Rejected `RFC-0032`.
- **Draft `RFC-0041` (`0041-github-issue-governance.md`, `REQ-ISS-001`–`099`):**
  specify the single author-conditional issue schema (`Task`, `Bug`, `Feature`,
  `harness_support`), generated `.github/ISSUE_TEMPLATE/*.yml`, shared local
  and Actions issue linter, five-harness `issue-writer` skill/prompt/profile
  and five anti-patterns.
- **Draft `RFC-0042` (`0042-hook-issue-preflight.md`, `REQ-HOK-600`–`649`):**
  specify the `P23` `issue-preflight` hook across all five `v0.0` harnesses
  (native I/O, Windows `PowerShell`, SHA-256 repository caveats, GitHub MCP
  `create_issue`/`update_issue` denies, redacted diagnostics, behavioral
  evaluations), applying `M2ffd-003`'s 12 verified compliant patterns while
  excluding all 15 blocking defects from Proposed `RFC-0035`.
- **Gate (`P12`, `D8326-016`):** converge each RFC through independent
  `rfc-reviewer` to `VERDICT: pass` (`OBJECTIONS: 0`, `CORRECTIONS: 0`,
  `UNRESOLVED-FEEDBACK: 0`) and obtain acceptance (`D7141-071`) before
  migration or code implementation.

### Stage 2 — `#424` TDD implementation and lossless migration

- Rename `tools/trace/` to `tools/governance/`, implement the zero-dep strict
  YAML frontmatter parser, `npm run governance:sync` (+ `--check`), updated
  `npm run rfc` (`TC-` + `rfc-index.json`), and decoupled `tools/agent-sync/`.
- Update `tools/md-lint/src/pr-review-check.ts` (`RFC_STATUS_DIFF_RE` and
  normative frontmatter mechanical-exemption guards), `docs/features.json`
  schema validation (`"superseded"`/`"retired"`), and diff-derived PR checks in
  `tools/ci/`.
- Implement `tools/repo-check/src/doc-refs.ts` (`npm run check:refs`,
  `npm run audit:refs`) test-first with negative controls and wire it into
  `npm run check`.
- Execute deterministic tested codemod migrating all 39+ `rfcs/*.md` headers to
  strict YAML frontmatter; apply `M2ffd-002`'s audited historical backfills (16
  full supersessions and 33 partial-amendment consolidations); resolve legacy
  `RFI` tags and stale `REQ-*`/`F-*` citations (retaining frozen IDs under
  `D1062-001` where normative behavior stays unchanged); delete all six
  `docs/engineering/357-*.csv` files (retaining `357-baseline.md` and
  `357-consolidation-report.md` as historical prose snapshots); wire governance
  visibility into `AGENTS.md` and `agents/` across all five harnesses; move
  [357-rfc-consolidation.md](357-rfc-consolidation.md) to
  `docs/plans/completed/` and close `#357` and `#424`.

### Stage 3 — `#425` TDD implementation and five-harness evaluations

- Deliver the single-source issue template supplement generating
  `.github/ISSUE_TEMPLATE/*.yml`, the shared local and GitHub Actions issue
  linter, five-harness `issue-writer` skill/prompt/profile/agent, `RFC-0042`
  `issue-preflight` hook with GitHub MCP mutation denies, and five-harness
  `RFC-0014` behavioral evaluations proving compliant issue creation; close
  `#425`.

### Stage 4 — Downstream unblocked governance and harness work

- **Execute [#426][426]:** land `docs/engineering/reviews/` (`rfcs/`,
  `compliance/`, `code/`, `docs/`), shared `RRR-TEMPLATE.md`, all-agent write
  permissions across all five `v0.0` harnesses with caller-owned commits, and
  `tools/repo-check/src/review-reports.ts` (`check:review`, `audit:reviews`) on
  top of `#424`'s settled lifecycle model.
- **Execute [#431][431] and Proposed RFC acceptance:** author and converge full
  `rfcs/0039-harness-opencode.md` (`REQ-HOC-*`) with persisted review records
  under `docs/engineering/reviews/rfcs/`, followed by independent acceptance
  reviews across the 22 `Proposed` RFCs (`D8efc-003`, `D8efc-004`).

[424]: https://github.com/nobul-tech/viewsesh/issues/424
[425]: https://github.com/nobul-tech/viewsesh/issues/425
[426]: https://github.com/nobul-tech/viewsesh/issues/426
[357]: https://github.com/nobul-tech/viewsesh/issues/357
[431]: https://github.com/nobul-tech/viewsesh/issues/431
[rfc40]: ../../rfcs/0040-governance-lifecycle.md
