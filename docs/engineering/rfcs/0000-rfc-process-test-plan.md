# RFC-0000 Test plan: RFC-lite process

- Supplement to: [RFC-0000](../../../rfcs/0000-rfc-process.md)
- Normative status: Non-normative reference (requirements live exclusively in
  RFC-0000)

Verification catalog for `F-GOV-001` (`REQ-GOV-001`–`003`, `005`, `016`–`020`,
`026`–`029`) and `F-GOV-002` (`REQ-GOV-021`–`025`); superseded
`REQ-GOV-006`–`015` are replaced by Accepted `RFC-0040` (`REQ-GOV-051`–`080`,
`085`–`090`, `094`, `F-GOV-003`, `#424`, `D1062-002`) and Accepted `RFC-0016`
`REQ-DLV-065` (`F-DLV-060`, `#316`/`#424`).

## TC-0000-01

Verification matrix covering active `RFC-0000` requirements (`D8326-010`,
`P8`).

| Cases and expected observations | Proves |
| --- | --- |
| Review merged RFC-0017 and 0023 without an acceptance record. Both stay Proposed. Compare an authorized acceptance, a later restatement and a disputed same-day change. Only the first advances status. Hold the disputed clause for a ruling. | REQ-GOV-001 to 003 |
| Positive: link a superseded decision/requirement in canonical inline sources to all adopted successors, preserving text/provenance and resisting restatement. Negative: omit a split successor or provenance and confirm failure naming the missing link and fix. | REQ-GOV-005 |
| Superseded by `RFC-0040` (`REQ-GOV-051`–`053`, `060`; `TC-0040-02`). | REQ-GOV-006 to 007 |
| Superseded by `RFC-0040` (`REQ-GOV-052`, `055`, `073`, `090`) and `RFC-0016` `REQ-DLV-065` (`TC-0040-01`/`02`, `TC-0016-01`/`02`). | REQ-GOV-008 to 010 |
| Superseded by `RFC-0040` (`REQ-GOV-051`–`053`, `062`, `072`–`075`, `081`, `083`, `086`; `TC-0040-01`/`02`). | REQ-GOV-011 to 015 |
| Verify latest-3 inline `Versions:` with `-history.md` rollover (Proposed `RFC-0036` `REQ-RDR-012`), closed 6-kind supplements with 3-line headers, `## Supplements`, permanent H2 IDs (`FIG-`, `EX-`, `REF-`, `TC-`) and zero `## Sources` H2; reject excess inline versions, missing archive pointers, unlisted kinds, missing headers, `## Sources` H2 and colliding, misprefixed or dangling H2 IDs. Run `npm run trace -- --check` with a planted `REQ-*` table in a supplement (Proposed `RFC-0036` `REQ-RDR-013`) and verify rejection naming file, line and recovery action. Verify `compliance-verifier` rejects bare failure conditions lacking action, owner or retest (`D40ff-008`). | REQ-GOV-016 to 020 |
| Exercise `rfc-reviewer` subagent fan-out (Pass 0 pre-gate + Passes 1–4 parallel specialist subagents, SHA pinning, 1-retry cap, fail-closed `completed < dispatched`) and consolidation on a synthetic flawed RFC, verifying 4-code taxonomy (`OBJ`/`COR`/`RISK`/`REC` with `01`-based `<NN>`), concrete negative controls (`REQ-GOV-021` Pass 0 pervasive-ambiguity halt with `PASSES: 0`; `REQ-GOV-022` style-nit/preference demotion out of `OBJ`/`COR`; `REQ-GOV-024` incomplete/contradicted Disposition Ledger emitting `DISPOSITION-LEDGER: incomplete` and `VERDICT: fail`), and deadlock circuit-breaker (`origin + 2`, two non-decreasing transitions, `Round 5` ceiling, post-ruling retest). Run `tools/ci/src/pr-body.ts` and `tools/md-lint/src/pr-review-check.ts` (unit + CLI `--range` in isolated temp repos with temp `HOME` and stripped `GIT_*` across Apple-silicon macOS, Windows 11 CRLF/paths and Ubuntu LTS) on passing blocks, non-passing/cross-field-contradictory blocks, malformed blocks, near-match headings, valid mechanical exemptions and invalid/missing-`--range` exemptions on `A`/`D`/`M`/`T` RFC diffs. | REQ-GOV-021 to 025 |
| Exercise frozen-ID keep-ID exceptions (`REQ-GOV-026` superseding `REQ-GOV-004`: `[environment]` retag and non-behavioral legacy `RFI`/superseded-citation refresh logged in `Versions:` vs. rejected silent behavioral edit), post-acceptance PR squash-merge UTC adoption timestamps (`REQ-GOV-027`: `#23`, `#34`, `#44`, `#77` resolution and `REQ-GOV-003` escalation on disputed order), `docs/features.json` four-status lifecycle (`REQ-GOV-028`: `passing`, `failing`, `superseded`, `retired` rejecting silent deletion, unproved additions to passing groups and missing `supersededBy`/`retiredReason` fields; `D2ffd-001`, `D1062-001`), and paired negative controls (`REQ-GOV-029`, `D1062-006`: on new RFCs, `- Status:` promotions and new or amended rows, each distinct failure clause paired with concrete invalid input and expected diagnostic/exit/recovery outcome passes Pass 0/4 before acceptance or merge while untouched legacy Accepted rows route to `REC` per `REQ-GOV-022`; negative controls: a reviewed failure clause omitting a negative control, or a half-complete control stating input without expected outcome or expected outcome without concrete input, triggers blocking `COR` naming the requirement ID and missing element). Residual risk (`D1062-006`, `REF-0038-04`): forward completeness of every active parent `REQ-*` in `-test-plan.md` stays manual (`rfc-reviewer` Pass 4) until a post-`#424` `tools/governance/` follow-up adds automated coverage checking (owner: `#424` governance tooling; revisit trigger: post-`#424` cutover or any merged RFC omitting a `-test-plan.md` row). | REQ-GOV-026 to 029 |
