# RFC-0035 Test plan: Hook — pr-preflight

- Supplement to: [RFC-0035](../../../rfcs/0035-hook-pr-preflight.md)
- Normative status: Non-normative reference (requirements live exclusively in
  RFC-0035)

Verification catalog for `RFC-0035` (`REQ-HOK-550` to `560`, `D8326-010`).

## TC-0035-01

Unit, integration, conformance, property, and environment suites live in
`tools/agent-hooks/test/pr-preflight.test.ts` (preserving `65ce-12-5`'s
reference per `D2882-041`) and `tools/agent-hooks/test/conformance/`, running
with isolated `HOME` directories and stripped `GIT_*` variables.

| Case | Requirement | Layer, cases and negative controls |
| --- | --- | --- |
| TC-0035-01 | REQ-HOK-550 | Unit & env (`#314`): `gh pr create`, `gh pr new`, and `gh pr edit` invoke offline pre-flight with forwarded `--base`/`--head`; non-PR `gh` commands pass untouched |
| TC-0035-02 | REQ-HOK-551 | Unit: create missing `--title`, blank/whitespace title, repeated title flags, inline `--body`, stdin `-F -`, `--fill`, and missing body file each deny with repair steps; valid create allows |
| TC-0035-03 | REQ-HOK-552 | Unit: edit omitting `--title` runs `--edit` and reports `skipped: pr-title (unchanged, checked by CI)`; edit supplying invalid or valid `--title` validates via `ci:pr-title`; label-only edit allows |
| TC-0035-04 | REQ-HOK-553 | Unit & env: pre-flight exit 3, thrown crash, missing module, and timeout emit one warning naming the error and `pr.yml` fallback and allow; exit 1 and exit 2 deny |
| TC-0035-05 | REQ-HOK-554 | Integration & env (`#309`): GitHub MCP `create_pull_request` and `update_pull_request` deny on each supported harness; read and merge MCP operations succeed as benign controls |
| TC-0035-06 | REQ-HOK-555 | Env (`#310`): isolated native probe confirms Antigravity `run_command` and MCP reach on App and CLI separately; integrated trial verifies exit-0 JSON deny blocks invalid PR and allows valid control |
| TC-0035-07 | REQ-HOK-556 | Unit, integration & env: generated `-cc`/`-ag`/`-cu`/`-cd` shims match goldens; concurrent `PreToolUse` deny + allow passes in both orders across macOS, Windows, Linux |
| TC-0035-08 | REQ-HOK-557 | Conformance: native shell payloads across Claude Code, Cursor, Antigravity, Codex CLI, Codex Desktop cover missing/malformed stdin, duplicate suppression, and native allow/deny outputs |
| TC-0035-09 | REQ-HOK-558 | Property & env: malformed JSON, split multi-byte UTF-8, and truncated denial reasons rejected before stdout; live surface verifies complete denial receipt |
| TC-0035-10 | REQ-HOK-559 | Integration & env: compliance log captures required fields and strips commands, bodies, tokens, emails, and home paths; simulated timeout warns and allows |
| TC-0035-11 | REQ-HOK-560 | Integration & env: `enforce` mode active after reach proof; rollback disables hook binding cleanly while `pr.yml` continues enforcing body and title rules |
