# RFC-0020 History: Antigravity harness engineering

- Supplement to: [RFC-0020](../../../rfcs/0020-harness-antigravity.md)
- Normative status: Non-normative reference (requirements live exclusively in
  RFC-0020)

Archived `Versions:` entries (`v1.0` to `v1.1`, newest first) moved verbatim from
`RFC-0020` (`REQ-GOV-016`, `D8326-004`).

## Versions

- v1.1 (2026-12-21, mission M6c72-003-rfc0020-antigravity for
  M8326-006-native-harnesses): recovers RFC-0020 from `65ce-13-rfcs`
  (`34f37b3e`) and reconciles it with merged Phase 7 (`RFC-0005` v1.27,
  `RFC-0014` v1.11, `RFC-0017` v1.6 at `0e75f277`), Phase 8 hook contracts
  (`RFC-0024` through `RFC-0035`), `D8326-003`/`D8326-004`, `#275` item 4 and
  all ten `REQ-HAG-001` to `010` dispositions. Updates `## Design` to
  `RFC-0017` v1.6's ten artifact categories (replacing `guides` with
  `instructions`, documenting `area-rules` transition into `data` and
  `area-context`, and adding `data` and `tools`), separates Antigravity App
  2.0 and `agy` CLI evidence, credits Dec 18 checks on `257a7795` within
  verified scope (noting the `#151` ingest-guidance probe failure), records
  withdrawal of the Antigravity SDK approach (`Df9cf-034`), adds `hook-writer`
  (`REQ-HRN-174`), aligns `REQ-HAG-002` to `004` with `REQ-HRN-160`/`164`
  outcome precedence and dedicated quota issue title, keeps `REQ-HAG-007`,
  `008` and `#310` shell reach strictly distinct, records `REQ-DLV-023` reach
  prerequisites in `REQ-HAG-010`, and moves bulky non-normative matrices and
  probe tables to
  [0020-harness-antigravity-reference.md](0020-harness-antigravity-reference.md)
  (`REF-0020-01` to `03`).

- v1.0 (2026-12-13, mission 65ce-13-4-rfc0020): first version, on
  RFC-0017's template. Records how Antigravity (App 2.0 and the `agy` CLI)
  delivers each artifact type, its exact evaluation launch under D65ce-028,
  and its gaps; adds REQ-HAG-001 to 010 for the launch's timeouts, quota
  stops, denial evidence, allow-list form, the maintainer's global
  customizations and three live probes. Facts from research
  [40ff-1](../../research/40ff-1-agy-mech-mechanisms.md) (`agy` 1.5.28)
  and three canary sessions on `agy` 1.5.30. Mission
  65ce-13-7-rfc-consistency aligned it with RFC-0005 v1.17 and RFC-0014 v1.9
  (REQ-HRN-156, 157 and 170, object format REQ-HRN-158), named its isolation
  for REQ-HRN-159 as a declared gap, recorded the SHA-256 git event watcher
  gap (D65ce-053), added outcome deadlines (D65ce-055) and tagged
  REQ-HAG-008, 009 and 010 with `[environment]`.
