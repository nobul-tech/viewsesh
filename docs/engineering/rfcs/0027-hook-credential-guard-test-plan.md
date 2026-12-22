# RFC-0027 Test plan: Hook — credential-guard

- Supplement to: [RFC-0027](../../../rfcs/0027-hook-credential-guard.md)
- Normative status: Non-normative reference (requirements live exclusively in
  RFC-0027)

Verification catalog for `RFC-0027` (`REQ-HOK-150` to `REQ-HOK-160`,
`D8326-010`).

## TC-0027-01

Tests live in `tools/agent-hooks/test/credential-guard.test.ts` plus
cross-harness conformance and native probe suites, creating synthetic
credential filenames only inside isolated temporary directories at run time
(preserving `P11` and synthetic-only rules).

| Case | Requirement | Layer and distinguishing proof cases |
| --- | --- | --- |
| TC-0027-01 | REQ-HOK-150 | Property: generated basenames (leading-dot, mixed case, `state.vscdb-*`, `.env.*`, `*.pem`, Gemini tokens), `.gemini/config/config.json`, home dirs/files, `file://` URIs, relative paths, Windows/Unix home vars, and symlinks to protected targets all deny naming the rule label |
| TC-0027-02 | REQ-HOK-151 | Unit: `read_file`, `apply_patch` (add/update/move), `run_command`/`Bash` (`cat`, quoted paths, `key=value`), and `call_mcp_tool`/`mcp_*` nested JSON strings deny protected targets; nesting > 32 or missing required fields deny fail-closed |
| TC-0027-03 | REQ-HOK-152 | Integration/env: malformed JSON, missing `toolCall`, injected runtime throw, and missing `import.meta.main` all return exit-0 `{"decision":"deny",...}` under `--harness agy`; verified against live `agy` workspace hook behavior |
| TC-0027-04 | REQ-HOK-153 | Property: adversarial payloads containing home paths (Unix/Windows/UNC), emails, and secret tokens remain absent from stdout, stderr, and compliance logs; error detail stays <= 200 chars |
| TC-0027-05 | REQ-HOK-154 | Unit: `agents:sync` places `credential-guard` in `"viewsesh-credential-guard"` separate from `"viewsesh-harness"`; disabling that block leaves `"viewsesh-harness"` active; zero repository scripts automate bypasses |
| TC-0027-06 | REQ-HOK-155 | Integration: `harness-permissions` and sync checks confirm native `permissions.deny` rules, uniform `permissions.allow` entries, and zero release-action denies alongside all four shims (`#308`) |
| TC-0027-07 | REQ-HOK-156 | Integration/env: `.codex/rules/viewsesh.rules` stays intact until Codex CLI and Codex Desktop both pass protected-deny, ordinary-allow, and unapproved-hook trials (`#216`) |
| TC-0027-08 | REQ-HOK-157 | Unit: ordinary controls (`ok.txt`, `rfcs/README.md`, benign shell/MCP calls, unrecognized non-MCP tools) return native allow on exit 0 with unmodified arguments |
| TC-0027-09 | REQ-HOK-158 | Conformance: native fixtures for Claude Code, Cursor 2.x, Antigravity, Codex CLI, and Codex Desktop verify field aliases, duplicate suppression (`REQ-HRN-025`), and exact native JSON/exit contracts |
| TC-0027-10 | REQ-HOK-159 | Property/env: pre-emission validation rejects partial JSON and split Unicode; concurrent `PreToolUse` execution with advisory hooks preserves denial in both execution orders on macOS, Windows 11, and Ubuntu LTS |
| TC-0027-11 | REQ-HOK-160 | Integration/env: verified surface qualification and rollback to legacy `credential-guard.ts` and `codex.ts` checks before retirement; residual-risk operator recovery verified |
