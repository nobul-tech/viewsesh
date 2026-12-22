# RFC-0032 Test plan: Hook — decision-consistency

- Supplement to: [RFC-0032](../../../rfcs/0032-hook-decision-consistency.md)
- Normative status: Non-normative reference (requirements live exclusively in
  RFC-0032)

Verification catalog for `RFC-0032` (`REQ-HOK-400` to `406`, `D8326-010`).

## TC-0032-01

Tests live in `tools/agent-hooks/test/decision-consistency.test.ts` and
conformance suites under `tools/agent-hooks/test/conformance/`, tracking
feature `F-HOK-009` (planned on acceptance).

| Case | Requirement | Tier, proof and distinguishing cases |
| --- | --- | --- |
| TC-0032-01 | REQ-HOK-400 | Deterministic unit: write to `docs/decisions.md` emits principles reminder; write to `docs/design-principles.md` emits decisions reminder; `lint:instructions` passes on `instructions.md` |
| TC-0032-02 | REQ-HOK-401 | Property + unit: fuzzes `#355` aliases (`filePath`, `file_path`, `path`, `Path`), Windows `\` paths, linked worktrees and malformed JSON; asserts exact match or sanitized stderr |
| TC-0032-03 | REQ-HOK-402 | Negative control: write to unrelated `.md` (e.g., `docs/progress.md`), out-of-repo path or failed write emits empty stdout and exit 0 |
| TC-0032-04 | REQ-HOK-403 | Conformance + native env: verifies Claude Code, Cursor, Antigravity (`overwriteResult` preserving original output) and Codex contracts, duplicate suppression and pre-emission truncation rejection |
| TC-0032-05 | REQ-HOK-404 | Integration: runs `decision-consistency`, `format-on-edit` and `lint-on-edit` concurrently in both orders; asserts zero file writes and identical reminder output |
| TC-0032-06 | REQ-HOK-405 | Unit + compliance: forces internal error; asserts exit 0, empty stdout, sanitized stderr and compliance record omitting payloads, emails and home paths |
| TC-0032-07 | REQ-HOK-406 | Integration + regression + native env: verifies generated shims (`-cc`/`-ag`/`-cu`/`-cd`), `agents/harness-artifacts.json` entry, behavioural reminder follow-through, migration parity and rollback |
