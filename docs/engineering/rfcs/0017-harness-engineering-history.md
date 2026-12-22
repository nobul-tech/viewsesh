# RFC-0017 Version history: Harness and hook engineering standards

- Supplement to: [RFC-0017](../../../rfcs/0017-harness-engineering.md)
- Normative status: Non-normative reference (requirements live exclusively in
  RFC-0017)

Earlier revision entries (`v1.0` through `v1.4`) moved out of RFC-0017 so the
RFC header retains the latest three versions.

## Versions

- v1.4 (2026-12-21, mission Mae92-005-rfc0017 for M8326-004-shared-harness)
  expands RFC-0017 across the eighteen-section harness and hook engineering
  standard: adds hook lifecycle, hook RFC template, ten artifact categories
  with `data` and `tools` subtypes, individual artifact registration in
  `agents/harness-artifacts.json` joining to
  `docs/engineering/repo-inventory.json`, seven provisional lifecycle states,
  member-level qualification by surface/build/OS/architecture, consolidated
  `tools/agent-hooks/` workspace and `-cc`/`-ag`/`-cu`/`-cd` shims, per-hook
  native I/O contract, pre-emission validation and truncation failure,
  compliance logging and native-timeout handling, verified migration and
  retirement, and the twelve hook RFC allocations (`0024`–`0035`,
  `REQ-HOK-001`–`599`); settles the Phase 7 coverage proposal separating
  fallback `checks` from supplementary `obligations` in `REQ-HEN-008` to
  `010`; adds `REQ-HEN-013` to `022` and documents `b518` isolated test cases
  (D2432-004 to 009, Df9cf-017, Df9cf-033, Df9cf-038 to 045, Df9cf-055 to
  062).

- v1.3 (2026-12-15, mission 2882-100-reading-recovery) adds the shared
  design for preserving scoped reading across transitions (D2882-030).

- v1.2 (2026-12-15, mission 2882, review after) separates artifact
  registration from operational qualification by surface (D2882-024).

- v1.1 (2026-12-15, mission 2882, review after) carries forward the
  proposed template at 34f37b3. It separates development support from
  evaluation enrollment, defines the v0.0 Codex migration and leaves the
  three earlier harness RFCs and full coverage check with
  [#201](https://github.com/nobul-tech/viewsesh/issues/201).

- v1.0 (2026-12-13, missions 65ce-13-1-rfc0017 and
  65ce-13-7-rfc-consistency): first version. Fixes the
  boundary between the shared harness RFCs (RFC-0005, 0014, 0015) and one
  engineering RFC per supported development harness, the Design headings
  every harness RFC holds, the nine artifact types, the
  `agents/harnesses/<harness>.json` schema with its mandatory
  `evaluationLaunch` and its optional `isolationGap` (RFC-0014
  REQ-HRN-159; mission 65ce-13-7), the generated
  `docs/engineering/harness-matrix.md` and the requirement-level coverage
  check (D65ce-007, D65ce-008, D65ce-028). Mission 65ce-13-7's second
  pass lets a harness RFC hold its own always-loaded budget where a
  decision sets one (D65ce-052) and has each failure action name action,
  owner and target version, with no due date (D65ce-048). Its third pass
  records RFC-0017 to 0020 joining the harness area rule. Its fourth pass
  (review round 1): "Fixed sections" keeps RFC-0014's deadlines for
  outcome and security actions (D65ce-055); REQ-HEN-010's scope reaches
  every Accepted RFC before the v0.1 release, and a `failing` feature
  counts as a declared check; REQ-HEN-006 also checks `<allow-list>`;
  Motivation cites research note 65ce-13-3 and RFC-0019.
