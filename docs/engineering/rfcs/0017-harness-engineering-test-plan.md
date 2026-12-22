# RFC-0017 Test plan: Harness and hook engineering standards

- Supplement to: [RFC-0017](../../../rfcs/0017-harness-engineering.md)
- Normative status: Non-normative reference (requirements live exclusively in
  RFC-0017)

Verification cases for `RFC-0017` (`REQ-HEN-001` through `REQ-HEN-022`,
`D8326-010`).

## TC-0017-01

Unit, integration, conformance, property and environment tests in
`tools/agent-sync`, `tools/repo-check` and `tools/agent-hooks` run over
isolated fixture trees; every failure asserts the requirement ID, offending
entity and recovery action.

| Case | Requirement | Layer and cases |
| --- | --- | --- |
| TC-0017-01 | REQ-HEN-001 | Unit: missing or broken `rfc` fails naming harness; valid RFC passes |
| TC-0017-02 | REQ-HEN-002 | Review: compliance verifier on harness/hook/shared RFC PRs; Test plan while `Proposed`, `obligations` (`review`) on acceptance |
| TC-0017-03 | REQ-HEN-003 | Unit: missing/swapped heading, missing artifact subsection or launch row fails; complete RFC passes |
| TC-0017-04 | REQ-HEN-004 | Unit: missing/orphan harness file, invalid JSON or `schemaVersion: 2` fails naming file and cause |
| TC-0017-05 | REQ-HEN-005 | Unit: missing/extra category, empty cell, invalid enforcement or unknown/superseded probe fails; ten categories, gap cells and transitional `area-rules` pass |
| TC-0017-06 | REQ-HEN-006 | Unit: missing/empty launch field, missing `<model>` or `<allow-list>` (`allowListOnCommandLine: true`), non-boolean flag or mismatched `model` fails |
| TC-0017-07 | REQ-HEN-007 | Golden (`REQ-HRN-200`): matrix matches snapshot, flags harness-only risks (`Df9cf-017`), and committed drift fails `--check` |
| TC-0017-08 | REQ-HEN-008 | Unit: uncovered `Accepted` requirement in scope fails; named test, `checks` fallback or `failing` feature passes; `obligations` alone leaves coverage open; `Implemented`/`passing` lacking proof fails |
| TC-0017-09 | REQ-HEN-009 | Unit (`b518` cases): missing field, unknown kind, duplicate `checks` ID or `obligations` tuple, `Proposed` ID in either list (`b518` `REQ-HEN-002` while `RFC-0017` is `Proposed`), out-of-scope ID, stale `checks` once named test lands (`b518` `REQ-HEN-010` collision), unknown `probe` and missing `ci` job fail; `REQ-HEN-010` `release-gate` in `obligations` passes alongside unit tests and survives `checks` pruning |
| TC-0017-10 | REQ-HEN-010 | Unit: missing/duplicate `scope` RFC fails; initial `scope` includes `"0023"` with `0005`, `0007`, `0014`, `0015`, `0017`–`0020`; v0.1 release gate (`REQ-HRN-208`) stays in Test plan while `Proposed` and registers in `obligations` on acceptance (operationally unproved until v0.1) |
| TC-0017-11 | REQ-HEN-011 | Unit: adding/removing harness in `models.json` without matching RFC, file and column parity fails |
| TC-0017-12 | REQ-HEN-012 | Unit (`b518` matrix cases): empty proof, removed source, incomplete surface, gap-only replacement, stale build, unknown test, Desktop-only/CLI-only/shared gaps and deeper-check failures (`b518` Draft 0014 audit: 9 unknown names, 3 missing qualifications, 21/27 failing deeper checks) fail; complete synthetic qualification passes |
| TC-0017-13 | REQ-HEN-013 | Unit: `operational` claim without RFC, file, column or reviewed evidence fails; retirement lacking version-list decision fails |
| TC-0017-14 | REQ-HEN-014 | Unit/review: hook RFC omitting required template section or `Df9cf-055` element fails; complete RFC passes |
| TC-0017-15 | REQ-HEN-015 | Unit: invalid casing, malformed `art:<category>:<slug>`, empty `inventoryRefs`, invalid `role`, redundant `canonicalSource`/`generatedTargets`, unresolved inventory path or unmatched `artifactId` fails; valid joined registry passes |
| TC-0017-16 | REQ-HEN-016 | Unit/integration/env: generated shims (`-cc`/`-ag`/`-cu`/`-cd`) match goldens; retired suffix fails; concurrent conflicting decisions (deny + advise, both orders) pass across macOS/Windows/Linux; native binary shim invocation |
| TC-0017-17 | REQ-HEN-017 | Conformance: per-hook fixtures cover required/optional fields, aliases, malformed fields, empty responses, exit codes, duplicate suppression and exit-0 JSON deny across all five surfaces |
| TC-0017-18 | REQ-HEN-018 | Property/env: generated boundary, overflow, partial JSON, missing middle/end, split Unicode and exit-0 silent-loss mutants rejected before stdout; live trial verifies complete receipt and fails on truncation |
| TC-0017-19 | REQ-HEN-019 | Integration/env: compliance logs record required fields while stripping payloads, emails and home paths; simulated and real timeout expiry triggers failure action and passes retest |
| TC-0017-20 | REQ-HEN-020 | Integration/env: validates seven states across requirement/harness/surface/build/OS/arch, rejects shared-probe substitution and fails 93-acknowledged-vs-3-visible false receipt; real-binary surface runs |
| TC-0017-21 | REQ-HEN-021 | Integration/env: fourteen areas plus Markdown preserve selectors, invariants and credential denies; rollback restores prior route on regression; `area-rules` retirement fails with unmigrated consumers; v0.0 delivery on all four harnesses |
| TC-0017-22 | REQ-HEN-022 | Unit: twelve hook RFCs (`0024`–`0035`) and `REQ-HOK-001`–`599` match `rfcs/README.md`, collisions fail, and deferred `Stop` validator stays unallocated |
