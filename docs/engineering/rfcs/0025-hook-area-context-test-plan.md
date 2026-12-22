# RFC-0025 Test plan: Hook — area-context

- Supplement to: [RFC-0025](../../../rfcs/0025-hook-area-context.md)
- Normative status: Non-normative reference (requirements live exclusively in
  RFC-0025)

Verification catalog for `RFC-0025` (`REQ-HOK-050` to `REQ-HOK-063`,
`D8326-010`).

## TC-0025-01

Tests live under `tools/agent-hooks/test/` across deterministic, negative,
property, integration, native environment, behavioral, timeout, compliance and
regression tiers:

| Case | Requirement | Layer and cases |
| --- | --- | --- |
| TC-0025-01 | REQ-HOK-050 | Deterministic/schema: validates all 15 `<area>.{json,md}` pairs against `area-context.schema.json`; rejects missing partner file or invalid field |
| TC-0025-02 | REQ-HOK-051 | Deterministic/unit: resolves parent-qualified selectors including both `"Adapter upgrades"` headings in `RFC-0002`; fails on zero or ambiguous matches |
| TC-0025-03 | REQ-HOK-052 | Deterministic/unit: matches reads, writes, edits, multi-file patches, scoped searches and both source and destination of moves/copies; rejects symlinks and `.git` |
| TC-0025-04 | REQ-HOK-053 | Property: generated shell commands with pipes, redirections, variables and subshells extract literal paths without spawning any child process; opaque targets emit limitation notice |
| TC-0025-05 | REQ-HOK-054 | Regression/lint: delivers area `<area>.md` and ancestor `**/AGENTS.md` on first access; `npm run lint:instructions` passes on all area prose |
| TC-0025-06 | REQ-HOK-055 | Integration: binds activation to assignment, supports explicit session promotion, and restores active area IDs via `RFC-0024` post-compaction |
| TC-0025-07 | REQ-HOK-056 | Deterministic/integration: suppresses duplicate injection within same generation and revision; re-fires after compaction or area file change |
| TC-0025-08 | REQ-HOK-057 | Conformance/env: late guidance on first write allows operation under existing guards, records timing gap and assigns retest without denying or forcing retry |
| TC-0025-09 | REQ-HOK-058 | Conformance/env: native I/O across Claude Code, Antigravity (`PreInvocation` queue), Cursor and Codex CLI/Desktop; preserves original results and exit-0 error handling |
| TC-0025-10 | REQ-HOK-059 | Property/env: exact boundaries, overflow, partial JSON, missing middle/end, split Unicode and exit-0 silent-loss mutants rejected before stdout; live truncation fails |
| TC-0025-11 | REQ-HOK-060 | Integration/env: compliance logs strip payloads, emails and home paths; simulated and real timeout applies non-blocking fallback and passes retest |
| TC-0025-12 | REQ-HOK-061 | Integration/env: golden shim parity (`-cc`/`-ag`/`-cu`/`-cd`) and concurrent execution with `credential-guard`, `corpus-guard` and `test-first` in both orders across macOS, Windows 11 and Ubuntu LTS |
| TC-0025-13 | REQ-HOK-062 | Integration/env: independent baseline verifies all 82 invariants and 62 patterns; consumer migration checklist blocks retirement while any consumer stays unmigrated; rollback restores `area-rules` |
| TC-0025-14 | REQ-HOK-063 | Behavioral/env: five distinguishing cases (first access, duplicate suppression, move/copy both ends, opaque shell target, late guidance report/retest) across all four harnesses in v0.0 |
