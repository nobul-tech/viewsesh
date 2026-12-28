# RFC-0030 Test plan: Hook — format-on-edit

- Supplement to: [RFC-0030](../../../rfcs/0030-hook-format-on-edit.md)
- Normative status: Non-normative reference (requirements live exclusively in
  RFC-0030)

Verification catalog for `RFC-0030` (`REQ-HOK-300` to `REQ-HOK-309`,
`D8326-010`).

## TC-0030-01

Tests live in `tools/agent-hooks/test/format-on-edit.test.ts` plus integration
and conformance suites under `tools/agent-hooks/test/` using isolated temporary
git repositories (`REQ-BLD-211`–`213`, `D7141-058`).

| Case | Requirement | Layer and cases |
| --- | --- | --- |
| TC-0030-01 | REQ-HOK-300 | Deterministic: ugly `.ts`/`.json`/`.css` formatted to exact `biome.jsonc` bytes; sibling unformatted file in same directory stays byte-identical; `docs/research/**/*.json` and non-generator `fixtures/synthetic/*` stay untouched |
| TC-0030-02 | REQ-HOK-301 | Negative control: failed tool execution (`isError: true`), deleted path, out-of-repo path, `.md` file, and `package-lock.json` exit 0 with zero disk writes and empty stdout |
| TC-0030-03 | REQ-HOK-302 | Conformance: fixture payloads across Claude Code, Cursor (`postToolUse`, `afterFileEdit`), Antigravity, and Codex exercising every `#355` top-level and nested path alias |
| TC-0030-04 | REQ-HOK-303 | Property: fuzz malformed JSON, non-object roots, non-string paths, and conflicting alias pairs; assert exit 0, zero file mutations, and sanitized diagnostic naming the defect |
| TC-0030-05 | REQ-HOK-304 | Deterministic: `format-on-edit-cc` with `cursor_version` exits 0 with empty stdout/stderr and leaves ugly file unformatted |
| TC-0030-06 | REQ-HOK-305 | Property/env: pre-emission validator catches truncated JSON and split Unicode; Antigravity `overwriteResult` preserves original `result`; live binary trial confirms receipt |
| TC-0030-07 | REQ-HOK-306 | Integration/env: missing Biome binary, syntax-error file, simulated timeout, and thrown error with planted email/home path exit 0, emit sanitized stderr and valid compliance log |
| TC-0030-08 | REQ-HOK-307 | Integration/env: generated shims (`-cc`/`-ag`/`-cu`/`-cd`) match goldens; `agents/harness-artifacts.json` resolves cleanly; suite passes on macOS, Windows 11, and Ubuntu LTS |
| TC-0030-09 | REQ-HOK-308 | Integration/env: concurrent execution of `format-on-edit` and `lint-on-edit` in both orders and overlapping spawns leaves valid formatted bytes |
| TC-0030-10 | REQ-HOK-309 | Regression/env: parity suite compares legacy `format-on-edit.ts` formatting against split `RFC-0030`+`RFC-0031` (omitting retired `REQ-HRN-028` / Rejected `RFC-0032` per `D2ffd-002` and `REQ-HRN-182`) and verifies rollback restoration on each harness |
