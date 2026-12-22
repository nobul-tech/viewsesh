# RFC-0024 Test plan: Hook — required-context

- Supplement to: [RFC-0024](../../../rfcs/0024-hook-required-context.md)
- Normative status: Non-normative reference (requirements live exclusively in
  RFC-0024)

Verification catalog for `RFC-0024` (`REQ-HOK-001` to `REQ-HOK-015`,
`D8326-010`).

## TC-0024-01

Tests live under `tools/agent-hooks/test/` and run across macOS, Windows 11 and
Ubuntu LTS, covering deterministic units, negative controls, property mutants,
integrations, native binary trials, behavioral evaluations, timeout
measurements, compliance logging and regression suites:

| Case | Requirement | Layer and cases |
| --- | --- | --- |
| TC-0024-01 | REQ-HOK-001 | Deterministic/unit: merges repository, empty session and child lists; recursive folder expansion; missing required manifest returns actionable pause error |
| TC-0024-02 | REQ-HOK-002 | Deterministic/unit: fires on session start, post-compaction and child start; returns empty allow on parent delegation, pre-compaction emission, ordinary calls and revision-only changes |
| TC-0024-03 | REQ-HOK-003 | Integration: verifies failing features, context profiles, role routing and full latest progress entry remain reachable without 60-line or character cutoffs |
| TC-0024-04 | REQ-HOK-004 | Deterministic/schema: validates `reading-list.schema.json` required fields and extensible selectors; rejects checksums, byte counts or per-item cache switches |
| TC-0024-05 | REQ-HOK-005 | Regression/lint: `npm run lint:instructions` passes on `instructions.md`; rejects booster words and negated openings |
| TC-0024-06 | REQ-HOK-006 | Behavioral: model reports truncated read and recovers via smaller ranges; pauses with item/consequence/recommendation on conflict or overflow |
| TC-0024-07 | REQ-HOK-007 | Regression/integration: retiring ordinary-call reading veto preserves `credential-guard`, `corpus-guard` and `test-first` denials |
| TC-0024-08 | REQ-HOK-008 | Integration: `PreCompact` writes data-only checkpoint including active `RFC-0025` areas; post-compaction restores references; read-only `.scratch` emits manual recovery |
| TC-0024-09 | REQ-HOK-009 | Conformance: native field aliases, Antigravity `rootConversationId` child detection, duplicate suppression (`REQ-HRN-025`) and malformed JSON recovery |
| TC-0024-10 | REQ-HOK-010 | Conformance/env: native JSON output on Claude Code, Antigravity `injectSteps`, Cursor `additional_context` (with `#219` gap record) and Codex CLI/Desktop `additionalContext`; exit-0 error handling |
| TC-0024-11 | REQ-HOK-011 | Property/env: exact boundaries, overflow, partial JSON, missing middle/end, split Unicode and exit-0 silent-loss mutants rejected; live truncation fails qualification |
| TC-0024-12 | REQ-HOK-012 | Integration/env: compliance log schema check stripping payloads/emails/home paths; simulated and real native timeout triggers fallback and passes retest |
| TC-0024-13 | REQ-HOK-013 | Integration/env: golden shim parity (`-cc`/`-ag`/`-cu`/`-cd`), concurrent execution with sibling hooks in both orders on macOS, Windows 11 and Ubuntu LTS |
| TC-0024-14 | REQ-HOK-014 | Behavioral/negative/env ([FIG-0024-06](0024-hook-required-context-diagrams.md#fig-0024-06)): complete fresh selection at receiver, withheld middle section, corrected post-compaction read, and 93-ack vs 3-page negative control grading all seven `Df9cf-035` stages separately |
| TC-0024-15 | REQ-HOK-015 | Integration/env: v0.0 rollout on all four harnesses, rollback restoration of legacy hooks, and non-interference with `RFC-0026`/`0033`/`0034` |
