# RFC-0018 Test plan: Claude Code harness engineering

- Supplement to: [RFC-0018](../../../rfcs/0018-harness-claude-code.md)
- Normative status: Non-normative reference (requirements live exclusively in
  RFC-0018)

Verification cases for `RFC-0018` (`REQ-HCC-001` through `REQ-HCC-007` and
the manual release gate, `D8326-010`).

## TC-0018-01

| Case | Requirement | Layer and cases |
| --- | --- | --- |
| TC-0018-01 | REQ-HCC-001 | Unit: `buildHarnessInvocation` for `claude-code` matches exact ordered `argv` for both populated (single final comma-joined `--allowedTools <list>`) and empty allow lists (ending at `--no-session-persistence`); `REQ-HRN-153` fails naming `claude-code` and `args` on any single-flag drift |
| TC-0018-02 | REQ-HCC-002 | Unit: injected local and CI environments verify full-prefix filter preservation, removal of `ACTIONS_ID_TOKEN_REQUEST_URL`, `ACTIONS_ID_TOKEN_REQUEST_TOKEN` and `CLAUDECODE`, `DISABLE_AUTOUPDATER=1`, and isolated per-process `ANTHROPIC_IDENTITY_TOKEN_FILE` without leaking credentials; `REQ-HRN-153` fails naming `claude-code` and `environment` on divergence |
| TC-0018-03 | REQ-HCC-003 | Integration (fake `claude` sleeping past injected short limit): verifies `SIGTERM` then `SIGKILL` child termination and cleanup, one `error` (`timeout`) cause with duration, continuation of remaining eligible sessions, and one `auth-or-runner-error` finding distinct from outer CI timeout |
| TC-0018-04 | REQ-HCC-004 | Integration (recorded streams): `system/api_retry` with `authentication_failed` and pre-assistant auth error each trigger one `auth-or-runner-error` naming `claude auth login` (Mac) or federation vars (CI), halt further launches, leave unexecuted cases unscored, and preserve precedence (`auth > quota > runner/timeout > probe/trial > pass`) distinct from timeout, quota and other early errors |
| TC-0018-05 | REQ-HCC-005 | Workflow check (`harness-eval.yml` sets `timeout-minutes: 180` for Claude Code live/behavioural tiers); environment: enabled GitHub runner job verifying cancellation, retained partial results separately from `REQ-HCC-003`, and repeated-overrun review escalation (`#218`) |
| TC-0018-06 | REQ-HCC-006 | Unit: temporary `.claude/settings.local.json` wires `InstructionsLoaded` hook with untracked `.mjs` script logging five fields and relative/`<outside>` paths to `.git/viewsesh-probe/instructions.jsonl`, keeping `.claude/settings.json` denies intact; property over planted home paths/addresses confirms zero leaks; `User`-only logs fail `REQ-HRN-212`; environment: real `claude` under `npm run harness:live` checking delayed delivery and separating loading from receipt and behavioural response (`REQ-HRN-162`) |
| TC-0018-07 | REQ-HCC-007 | Unit: adapter over recorded `SessionStart` and `PreToolUse` inputs plus `CLAUDE_CODE_SESSION_ID` emits `harness=claude-code/<ver>`, `model`, `effort`, `mode`, and `role=subagent` with `agent=<agent_id>` (parent vs child distinct), exiting non-zero naming missing or conflicting keys; environment: real Git `commit-msg` execution inside a Claude Code session reconciled with `RFC-0033` session capture (`#161`, `#177`) |
| TC-0018-08 | All | Manual release gate: one live run on Claude Code with this launch before each release (`RFC-0014` Test plan) |
