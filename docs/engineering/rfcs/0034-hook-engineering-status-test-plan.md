# RFC-0034 Test plan: Hook — engineering-status

- Supplement to: [RFC-0034](../../../rfcs/0034-hook-engineering-status.md)
- Normative status: Non-normative reference (requirements live exclusively in
  RFC-0034)

Verification catalog for `RFC-0034` (`REQ-HOK-500` to `509`, `D8326-010`).

## TC-0034-01

Tests live in `tools/agent-hooks/test/engineering-status.test.ts` and native
conformance suites under `tools/agent-hooks/test/conformance/`, running with
temporary `HOME` directories and stripped `GIT_*` variables (`RFC-0008`).

| Case | Requirement | Layer, cases and negative controls |
| --- | --- | --- |
| TC-0034-01 | REQ-HOK-500 | Unit & env (`F-PRC-095`): fresh snapshot and exact 24h-old boundary print one milestone-count line offline on a real surface; empty open-issue set prints zero counts cleanly |
| TC-0034-02 | REQ-HOK-501 | Unit & env: missing file, unreadable permissions, invalid JSON, and 24h+1s stale snapshot each print exact age or absence plus refresh command and exit 0 without blocking startup |
| TC-0034-03 | REQ-HOK-502 | Unit & negative control: output excludes `required-context` reading lists, `docs/progress.md` bodies, and RFC-0014 evaluation metrics; injected sentinel fields in snapshot stay suppressed |
| TC-0034-04 | REQ-HOK-503 | Unit: overdue pin fixture appends one concise offline notice with count and update command; current pins or absent metadata omit the notice |
| TC-0034-05 | REQ-HOK-504 | Unit & env: network-blocked sandbox and read-only repo fixture confirm zero outbound sockets, zero `gh` spawns, and clean `git status` after run |
| TC-0034-06 | REQ-HOK-505 | Unit, integration & env: generated `-cc`/`-ag`/`-cu`/`-cd` shims match goldens; concurrent `SessionStart` dispatch with `required-context` and `dependency-check` passes in both orders on macOS, Windows, Linux |
| TC-0034-07 | REQ-HOK-506 | Conformance: native `SessionStart` fixtures across Claude Code, Cursor, Antigravity, Codex CLI, Codex Desktop cover aliases, missing/malformed stdin, duplicate suppression, and native JSON output |
| TC-0034-08 | REQ-HOK-507 | Property & env: fuzz malformed JSON, split multi-byte UTF-8, and truncated stdout mutants rejected before emission; live surface verifies complete receipt |
| TC-0034-09 | REQ-HOK-508 | Integration & env: compliance log captures required fields and strips payloads, emails, and home paths; simulated timeout reports surface and allows startup |
| TC-0034-10 | REQ-HOK-509 | Integration & env: `#202` delivery verified in v0.0; v0.1 migration verifies receipt and rollback on each surface before retiring legacy `session-context` status output |
