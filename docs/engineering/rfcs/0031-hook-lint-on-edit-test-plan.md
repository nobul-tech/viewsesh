# RFC-0031 Test plan: Hook — lint-on-edit

- Supplement to: [RFC-0031](../../../rfcs/0031-hook-lint-on-edit.md)
- Normative status: Non-normative reference (requirements live exclusively in
  RFC-0031)

Verification catalog for `RFC-0031` (`REQ-HOK-350` to `359`, `D8326-010`).

## TC-0031-01

Tests live in `tools/agent-hooks/test/lint-on-edit.test.ts` plus integration
and conformance suites under `tools/agent-hooks/test/` using isolated temporary
git repositories (`REQ-BLD-211`–`213`, `D7141-058`).

| Case | Requirement | Layer and cases |
| --- | ----------- | --------------- |
| TC-0031-01 | REQ-HOK-350 | Deterministic: source file with Biome lint violation returns finding without changing file bytes; `.md` file with `MD001`/`MD013`/`MD041` returns finding; agent-facing `.md` checks instruction prose; neighboring files stay unchanged |
| TC-0031-02 | REQ-HOK-351 | Negative control: failed tool execution (`isError: true`), nonexistent path, out-of-repo file, ignored `.md` under `fixtures/synthetic/*/**`, and `.txt` file exit 0 with empty stdout |
| TC-0031-03 | REQ-HOK-352 | Conformance: native payloads across Claude Code, Cursor (`postToolUse`, `afterFileEdit`), Antigravity, and Codex exercising every `#355` path and workspace alias |
| TC-0031-04 | REQ-HOK-353 | Property: fuzz invalid JSON, non-object roots, non-string path fields, and conflicting alias pairs; assert exit 0, empty stdout, zero writes, and sanitized stderr naming the defect |
| TC-0031-05 | REQ-HOK-354 | Deterministic: `lint-on-edit-cc` with `cursor_version` exits 0 with empty stdout/stderr and invokes zero linters |
| TC-0031-06 | REQ-HOK-355 | Property/env: findings capped at 20 sanitized lines; pre-emission validator catches partial JSON and split Unicode; Antigravity `overwriteResult` preserves original `result`; Claude Code, Cursor, and Codex emit exact native keys; live binary trial verifies receipt |
| TC-0031-07 | REQ-HOK-356 | Integration/env: missing Biome or `markdownlint-cli2`, crashed subprocess, timeout, and error carrying planted home path and email exit 0 with sanitized stderr and compliance log |
| TC-0031-08 | REQ-HOK-357 | Integration/env: `lint-on-edit-{cc,ag,cu,cd}.ts` shims match goldens, `art:hooks:lint-on-edit` validates in `agents/harness-artifacts.json`, and lint suites pass on macOS, Windows 11, and Ubuntu LTS |
| TC-0031-09 | REQ-HOK-358 | Integration/env: concurrent execution of `format-on-edit` (`0030`) and `lint-on-edit` (`0031`) in both orders and overlapping runs produces valid diagnostics and zero write conflicts |
| TC-0031-10 | REQ-HOK-359 | Regression/env: parity suite verifies legacy `format-on-edit.ts` lint diagnostics match `lint-on-edit` and confirms rollback restoration across all four harnesses |
