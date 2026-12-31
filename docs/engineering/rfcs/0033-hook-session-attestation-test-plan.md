# RFC-0033 Test plan: Hook — session-attestation

- Supplement to: [RFC-0033](../../../rfcs/0033-hook-session-attestation.md)
- Normative status: Non-normative reference (requirements live exclusively in
  RFC-0033)

Verification catalog for `RFC-0033` (`REQ-HOK-450` to `459`, `D8326-010`).

## TC-0033-01

Tests live in `tools/agent-hooks/test/session-attestation.test.ts` and
conformance suites under `tools/agent-hooks/test/conformance/`, tracking
`#177` (`v0.0`) and a `docs/features.json` entry (planned on acceptance).

| Case | Requirement | Tier, proof and distinguishing cases |
| --- | --- | --- |
| TC-0033-01 | REQ-HOK-450 | Integration + native env: writes `<UUID>.json` to `<git-common-dir>/agent-attestation/` from a linked worktree with poisoned `GIT_DIR` stripped; omits `"auto"` model |
| TC-0033-02 | REQ-HOK-451 | Property + negative control: rejects `measure`, `child`, uppercase UUID, `../escape` and `00000000-0000-4000-8000-000000000010`; asserts zero files created and sanitized stderr pointing to `--probe` |
| TC-0033-03 | REQ-HOK-452 | Deterministic unit: `--probe` on valid UUID and rejected ID produces stdout summary while `<git-common-dir>/agent-attestation/` remains byte-identical before and after |
| TC-0033-04 | REQ-HOK-453 | Deterministic unit: read-only `agent-attestation/` directory or non-Git `cwd` exits 0 with sanitized stderr naming failed operation and `VIEWSESH_AGENT_*` recovery |
| TC-0033-05 | REQ-HOK-454 | Integration: parent start writes `<parent-UUID>.json` (`role: "session"`); child start writes `<child-UUID>.json` (`role: "subagent"`, `root_session_id: <parent-UUID>`); parent file stays unchanged |
| TC-0033-06 | REQ-HOK-455 | Property + compliance: injects emails, home paths and `ANTIGRAVITY_APP_DATA_DIR` into stdin/errors; asserts zero leakage in JSON file, stderr and compliance log |
| TC-0033-07 | REQ-HOK-456 | Integration + native env: `npm run check:leaks -- --after` passes on hook output, rejects non-UUID/test-pattern fixtures, ignores `.DS_Store`/`._*` and reports >30-day files without deletion |
| TC-0033-08 | REQ-HOK-457 | Conformance + native env: verifies Claude Code (`RFC-0018 REQ-HCC-007`), Cursor, Antigravity and Codex payloads, duplicate suppression and probe pre-emission truncation checks |
| TC-0033-09 | REQ-HOK-458 | Integration + regression: confirms hook writes only `<UUID>.json` and performs no Git commit-message edits or `#161` `commit-msg` validation |
| TC-0033-10 | REQ-HOK-459 | Integration + native env: verifies generated shims (`-cc`/`-ag`/`-cu`/`-cd`), `agents/harness-artifacts.json` entry, behavioural capture, migration parity and rollback |
