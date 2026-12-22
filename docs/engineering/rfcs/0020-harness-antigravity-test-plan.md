# RFC-0020 Test plan: Antigravity harness engineering

- Supplement to: [RFC-0020](../../../rfcs/0020-harness-antigravity.md)
- Normative status: Non-normative reference (requirements live exclusively in
  RFC-0020)

Verification cases for `RFC-0020` (`REQ-HAG-001` through `REQ-HAG-010`,
`D8326-010`).

## TC-0020-01

| Case | Requirement | Layer and cases |
| --- | --- | --- |
| TC-0020-01 | REQ-HAG-001 | Unit (`REQ-HRN-153`): `buildHarnessInvocation` builds exact ordered argv with `1` JSON allow-list transport for empty and populated lists; unexpected flags (`--mode`, `--dangerously-skip-permissions`) fail naming `antigravity` and `args`; matches `antigravity.json` |
| TC-0020-02 | REQ-HAG-002 | Integration (fake `agy`): exit 3 after print timeout and hung process stopped 60s later with 10s grace; termination and cleanup logged separately; auth and quota outcomes outrank generic exit (`REQ-HRN-164`); next session runs; scheduled run updates runner error issue |
| TC-0020-03 | REQ-HAG-003 | Integration (injected clock + fake `agy`): stops new sessions at 4 cumulative hours, retains completed work, marks remaining unscored (`incomplete`), excludes from `REQ-HRN-239` completed runs (including after later quota reset), updates runner error issue |
| TC-0020-04 | REQ-HAG-004 | Integration (fake `agy` replaying canary s3): `RESOURCE_EXHAUSTED` outranks generic exit, defers only Antigravity, retains partial results, leaves unrun cases unscored, records reset interval or daily fallback, opens `Harness evaluation: quota exhausted (antigravity)` (`REQ-HRN-160`), resumes on first daily check after reset |
| TC-0020-05 | REQ-HAG-005 | Unit (recorded streams): canary s1 `PreToolUse` exit-0 JSON denial and canary s2 `result.denied_actions` each bound to tool, call, cause and example ID; denied example fails if neither matches or if paired allowed step misses `DONE` |
| TC-0020-06 | REQ-HAG-006 | Unit + integration: typed `<action>(<target>)` and repo-relative targets pass; bare `read_file`, unknown actions and absolute paths fail; narrow parent-only `invoke_subagent` passes only for `REQ-HRN-156(b)` profile probes; missing native child marks probe `incomplete` |
| TC-0020-07 | REQ-HAG-007 | Unit (fixture `~/.gemini/`): distinguishes configured vs loaded files, records relative paths, names, sizes and aggregate counts with zero content or home paths (`REQ-HRN-044`), emits status-comment totals (`REQ-HRN-241`) |
| TC-0020-08 | REQ-HAG-008 | Integration + environment: fake `agy` exercises `loaded`, `not loaded`, `error` with unchanged run status and pre/post digest + filesystem write checks; environment: real `agy` with empty `HOME` on maintainer's Mac |
| TC-0020-09 | REQ-HAG-009 | Integration + environment: fake `agy` tests 5-session / 3-miss rule, declining sessions as no answer, missing-result sessions as misses; environment: real `agy` CLI and separate App 2.0 verification grading discovery, activation, body receipt and action |
| TC-0020-10 | REQ-HAG-010 | Integration + environment: verifies `REQ-DLV-023` shell-hook reach prerequisite first, then isolated remote-less `gh pr create` and `gh pr edit` denied/allowed controls with hook attribution (`REQ-HAG-005`); environment: real `agy` with wired `pr-preflight` on maintainer's Mac |
