# RFC-0000 History: RFC-lite process

- Supplement to: [RFC-0000](../../../rfcs/0000-rfc-process.md)
- Normative status: Non-normative reference (requirements live exclusively in
  RFC-0000)

Archived `Versions:` entries (`v1.0` to `v1.11`, newest first) moved verbatim
from `RFC-0000` (`REQ-GOV-016`, `D8326-004`).

## Versions

- v1.11 (2027-01-01, `#528`): citation-only cleanup under `D1062-001`,
  IDs kept, zero normative changes: superseded `REQ-GOV-071` becomes
  `REQ-GOV-077`, superseded `REQ-HRN-254` becomes `REQ-HRN-294` and
  superseded `D8326-013` becomes `D2f16-048` in "Writing and review" step 2
  and the reviewer profile room risk, which now reads the soft budget as an
  overflow; `0000-rfc-process-reference.md` (`REF-0000-03`) cites the
  successor rows the same way, and `0000-rfc-process-test-plan.md` drops
  superseded `REQ-GOV-071` and `073` from its `RFC-0040` range, adds their
  successors `REQ-GOV-077` and `078`, and leaves out `REQ-GOV-079`.
- v1.10 (2026-12-31, missions M4589-001-docs-and-rfcs,
  M2f16-002-finish-426-review-records and M2f16-016-finish-426-ship, `#426`)
  adds `REQ-GOV-030` to `034` (`D8efc-002`, `D2ffd-002`, `D1062-001`
  superseding `D2ffd-003`, which superseded `D8326-021`): closed
  `docs/engineering/reviews/` storage with immutable committed reports,
  single-source `RRR-TEMPLATE.md` (`P17`), `npm run check:review` and
  `npm run audit:reviews`, the 14th verdict field `REPORT:` with merge-base
  template authority, one block per pull request, binding of every
  triggered RFC file, hostile-input bounds, synchronized multi-RFC rounds,
  `RRR-TEMPLATE.md` as a governed path of `REQ-PRC-026` and pre-review
  `docs/decisions.md` commitment, with rows refined in place during review
  (`D2f16-017`, `REQ-GOV-027`); adds `### Durable review records` with its
  rollback and residual-risk subsections, the security table and
  `TC-0000-02` (`REQ-GOV-029`), points `### RFC review contract` at the
  template and records `D2f16-023` there, leaves frozen Accepted rows
  intact (`D7141-041`), moves to `0000-rfc-process-reference.md` the
  alternatives (extended there) and, unchanged apart from link targets,
  historical and guidance prose (`REF-0000-02`, `REF-0000-03`), and
  archives `v1.7` to `v1.9` in `0000-rfc-process-history.md`.
- v1.9 (2026-12-29, mission M914e-001-rfcs-readme-0000-to-0003) updates
  `REQ-GOV-023` (frozen ID retained under `D1062-001`/`REQ-GOV-026`, zero
  behavioral change) and prose lineage wording for `REQ-PRC-012`,
  `REQ-GOV-006` and `D7141-086`, refreshes superseded `D2432-002`,
  `Df9cf-050` and `Df9cf-061` citations to `D2ffd-001`, removes retired
  `357-*.csv` links (`REQ-GOV-055`), rebases the `[plan]` link to
  `docs/plans/completed/357-rfc-consolidation.md`, aligns the `npm run rfc`
  supplement prefix note to canonical `TC-`, and archives `v1.6` in
  `0000-rfc-process-history.md`.
- v1.8 (2026-12-28, M1062-010) adds `REQ-GOV-029` (paired test-plan negative
  controls, `D1062-006`), moves `## Test plan` to
  `0000-rfc-process-test-plan.md` (`TC-0000-01`, `D8326-010`), replaces the
  rejected `RFC-0038` `TC-` note with `REQ-GOV-018`/`RFC-0040` `REQ-GOV-064`,
  and archives `v1.5`.
- v1.7 (2026-12-28, M1062-005) marks `REQ-GOV-006`–`015` superseded by Accepted
  `RFC-0040` (`D1062-002`) and `RFC-0016` `REQ-DLV-065`, splits `REQ-GOV-005`
  in `## Test plan`, updates `RFC-0040` status notes, and archives `v1.4`.
- v1.6 (2026-12-27, mission M2ffd-006-rfc0040-governance-lifecycle) supersedes
  `REQ-GOV-004` with `REQ-GOV-026` extending the frozen-ID keep-ID exception
  to non-behavioral legacy `RFI` removal and superseded citation refreshes
  (`D1062-001`), adds `REQ-GOV-027` adopting squash-merge UTC timestamps for
  reviewed post-acceptance RFC amendments (`D7141-056`, `D2ffd-001`) and
  `REQ-GOV-028` codifying `docs/features.json` creation, extension and
  `"superseded"`/`"retired"` lifecycle rules (`D2ffd-001`), and records the
  `D8efc-001`/`D2ffd-001`/`D2ffd-004`/`D2ffd-005` overriding-decision
  transitions keeping `REQ-GOV-006` to `015` and `REQ-GOV-025`'s `"non-bot"`
  wording intact pending Proposed `RFC-0040` acceptance. Archives `v1.3` in
  `0000-rfc-process-history.md`.
- v1.5 (2026-12-22, mission M8326-037-rfc-reviewer-adversarial-redesign) adds
  `REQ-GOV-021` to `025` (`D8326-016`, `docs/research/8326-21-rfc-reviewer.md`
  v2.0) defining the independent, subagent-orchestrating `rfc-reviewer`
  workflow (Pass 0 pre-gate + four parallel domain specialist subagents),
  four-code taxonomy (`OBJ`, `COR`, `RISK`, `REC`) with anti-bikeshed
  guardrails, convergence loop overriding `D7141-086`/`REQ-PRC-012` with a
  deadlock circuit-breaker, Disposition Ledger and non-squashed delta rule,
  and CI-checked `## RFC review` PR gate with mechanical exemptions. Archives
  `v1.2` in `0000-rfc-process-history.md`.
- v1.4 (2026-12-22, mission M8326-017-rfc0000-governance-and-rules) codifies
  lean RFCs and companion supplements (`REQ-GOV-016` to `020`, `D8326-004`,
  `D8326-010`, `D8326-014`): latest-three inline `Versions:` with `-history.md`
  rollover, closed six-kind taxonomy under `docs/engineering/rfcs/`, permanent
  H2 IDs (`FIG-`, `EX-`, `REF-`, `TC-`), zero normative `REQ-*` tables
  (`REQ-RDR-013`) and `D40ff-008` failure actions. Preserves the two `2432`
  governance diagrams (`FIG-0000-01`, `FIG-0000-02`) and archives `v1.0` to
  `v1.1` in `0000-rfc-process-history.md`.
- v1.3 (2026-12-19, mission 560b-4-engineering-delivery) updates the
  RFC-0016 reference after acceptance (D0ea4-001).
- v1.2 (2026-12-19, mission 560b-3-specification-governance) incorporates
  the amendments from RFC-0008, 0013 and 0015 (#195). Adds the v0.0
  replacement, impact and verification contract (#357), REQ-GOV-001 to 015.
- v1.1 (2026-12-14, mission 65ce-29-environment-proof-tag; by pull
  request, D7141-056): D65ce-039 (the commander, RFI 65ce-19: "19) yes as
  suggested, decision"; recorded by mission 65ce-28) and
  [note 65ce-16](../../research/65ce-16-shipped-broken-harness.md), E2.
  Adds "Proof tags": the `[example]` and `[property]` tags the template
  already named and `[environment]` beside them for a requirement whose
  subject runs outside the test process, each with the test that proves
  it and that test's name (RFC-0008 REQ-BLD-137 to 139, 200 to 202). A
  retag keeps the requirement's ID ("Requirements", "Proof tags";
  D65ce-064, recorded by mission 65ce-28). Earlier changes to this RFC are
  RFC-0008's "Amendments to RFC-0000". Doc review 65ce-29-A-docrev:
  wording only.
- v1.0 (2026-12-08): first version, accepted by the session commander
  (D7141-076).
