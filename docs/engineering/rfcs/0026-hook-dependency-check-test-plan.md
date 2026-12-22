# RFC-0026 Test plan: Hook — dependency-check

- Supplement to: [RFC-0026](../../../rfcs/0026-hook-dependency-check.md)
- Normative status: Non-normative reference (requirements live exclusively in
  RFC-0026)

Verification catalog for `RFC-0026` (`REQ-HOK-100` to `REQ-HOK-110`,
`D8326-010`).

## TC-0026-01

Tests live in `tools/agent-hooks/test/dependency-check.test.ts` plus integration
and conformance suites under `tools/agent-hooks/test/`, running in isolated
temporary repositories with temporary `HOME` directories and stripped `GIT_*`
variables.

| Case | Requirement | Layer and distinguishing proof cases |
| --- | --- | --- |
| TC-0026-01 | REQ-HOK-100 | Unit/conformance: standalone `dependency-check` shims (`-cc/-ag/-cu/-cd`) emit readiness only; post-migration `session-context` omits dependency lines |
| TC-0026-02 | REQ-HOK-101 | Integration/env: `scripts/bootstrap.sh` and `scripts/bootstrap.ps1` tested with Node absent on PATH exit 1 with `.node-version` and official Node URL (`#191`) |
| TC-0026-03 | REQ-HOK-102 | Unit/env: pinned Node/npm match stays silent; mismatched `.node-version` or `npm.version` emits expected vs observed versions and platform bootstrap command |
| TC-0026-04 | REQ-HOK-103 | Unit/env: isolated `python3 -I` / `python -I` succeeds on approved line even with poisoned `PYTHONPATH`; missing or mismatched Python emits repair warning on exit 0 |
| TC-0026-05 | REQ-HOK-104 | Property: generated lockfile trees cover missing `node_modules/`, missing/unreadable `.package-lock.json`, stale `version`/`integrity`/`resolved`/`link`, surplus installed package, ignored root `""`, and absent `optional: true` platform packages |
| TC-0026-06 | REQ-HOK-105 | Unit: clean fixture produces empty stdout and exit 0; injected internal exception fails open on exit 0 with sanitized stderr and zero home paths or emails |
| TC-0026-07 | REQ-HOK-106 | Conformance: native payloads across Claude Code, Cursor, Antigravity, Codex CLI/Desktop, empty/malformed stdin fallback, and Claude-vs-Cursor duplicate suppression |
| TC-0026-08 | REQ-HOK-107 | Property/env: pre-emission validation rejects malformed JSON, split Unicode, and truncated output; live native startup trials verify complete receipt |
| TC-0026-09 | REQ-HOK-108 | Unit: `dependencies.json` schema rejects undeclared toolchains outside Node, npm, Python 3, and `node_modules/` |
| TC-0026-10 | REQ-HOK-109 | Integration/env: compliance log fields verified without PII; concurrent startup dispatch with `required-context` and `engineering-status` leaves zero repo or Git leaks on macOS, Windows 11, and Ubuntu LTS |
| TC-0026-11 | REQ-HOK-110 | Integration/env: isolated native qualification across all five surfaces and verified rollback to `session-context.ts` before retiring `checkDepsStatus` |
