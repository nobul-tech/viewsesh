# RFC-0040 History: Unified governance lifecycle

- Supplement to: [RFC-0040](../../../rfcs/0040-governance-lifecycle.md)
- Normative status: Non-normative reference (requirements live exclusively in
  RFC-0040)

Archived `Versions:` entries (`v1.0` to `v1.1`, newest first) moved verbatim
from `RFC-0040` (`REQ-GOV-016`, `D8326-004`).

## Versions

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
