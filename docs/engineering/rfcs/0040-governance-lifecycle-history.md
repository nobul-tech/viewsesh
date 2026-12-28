# RFC-0040 History: Unified governance lifecycle

- Supplement to: [RFC-0040](../../../rfcs/0040-governance-lifecycle.md)
- Normative status: Non-normative reference (requirements live exclusively in
  RFC-0040)

Archived `Versions:` entries (`v1.0` to `v1.3`, newest first) moved verbatim
from `RFC-0040` (`REQ-GOV-016`, `D8326-004`).

## Versions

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
