# RFC-0017 version history

- Status: Archived version log for
  [RFC-0017](../../../rfcs/0017-harness-engineering.md) (`Proposed`)
- Created: 2026-12-21
- Authors: mission Mae92-021-d8326-004-0017 (version archive per `D8326-004`)

Earlier revision entries (`v1.0` through `v1.3`) moved out of RFC-0017 so the
RFC header retains the latest three versions.

## Archived versions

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
