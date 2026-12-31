# RFC-0021 History: Developer experience, development builds and releases

- Supplement to:
  [RFC-0021](../../../rfcs/0021-developer-experience-and-releases.md)
- Normative status: Non-normative reference (requirements live exclusively in
  RFC-0021)

Archived `Versions:` entries (`v1.0` to `v1.5`, newest first) moved verbatim
from `RFC-0021` (`REQ-GOV-016`, `D8326-004`).

## Versions

- v1.5 (2026-12-22, mission M8326-017-rfc0000-governance-and-rules) clarifies
  in `### Sources standard` that `docs/engineering/rfcs/*-<kind>.md` companion
  supplements inherit their owning RFC's `## Sources` section and omit their
  own `## Sources` H2 (`REQ-DOC-001`, `REQ-DOC-005`, `RFC-0000` `REQ-GOV-017`,
  `D8326-004`, `D8326-014`). Archives `v1.0` to `v1.2` in
  `0021-developer-experience-and-releases-history.md` and adds
  `## Supplements`. Accepted requirement rows stay unchanged.
- v1.4 (2026-12-21, mission M8326-001-repository-services) reconciles the
  release-channel and signing cross-links with RFC-0008 v1.35 (`REQ-BLD-230`
  canonical `files`-array update manifest contract for #386), notes live
  Vite `8.3.8` (#320) alongside historical snapshot `8.3.7` (S6), and links
  Proposed RFC-0022 (#343) for engineering API policy.
- v1.3 (2026-12-19, mission 560b-4-engineering-delivery) links the
  development and release terms to Accepted RFC-0016 (D0ea4-001).
- v1.2 (2026-12-19, mission 560b-3-specification-governance) links the
  consolidated process and allocation register (#195 and #220), separates
  reservations from defined IDs and identifies pending source checks.
- v1.1 (2026-12-15, mission 2882-53-rfc21, #173) resolves RFIs 65ce-14-1
  to 8 under [D65ce-056 to D65ce-063](../../decisions.md). Aligns the
  watch entry with Forge, keeps beta data separate, drops staged rollouts
  and specifies public archives and TypeScript checks. Adds environment
  proof for REQ-DEV-001 to 007, 020, 022, 023, 024 and REQ-DOC-009, 010
  (RFC-0000 v1.1). Independent compliance passed at `ae2a2c8` after
  adding the installed-candidate proof (D65ce-063).
- v1.0 (2026-12-13, mission 65ce-14-5-write-rfc21 of mission
  65ce-14-dx-dev-environment-and-releases): first version, from
  [research 65ce-14](../../research/65ce-14-dx-and-releases.md) and the
  mission's design contract. Declares the area `DEV`, defines REQ-DEV-001
  to 007, 020 to 024 and REQ-DOC-001 to 012, and reflects D65ce-018
  (recorded by mission 65ce-11) in the release-channel design.
