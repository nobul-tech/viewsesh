# RFC-0019 Test plan: Cursor agent CLI harness engineering

- Supplement to: [RFC-0019](../../../rfcs/0019-harness-cursor-agent-cli.md)
- Normative status: Non-normative reference (requirements live exclusively in
  RFC-0019)

Verification cases for `RFC-0019` (`REQ-HCU-001` through `REQ-HCU-016`,
`D8326-010`).

## TC-0019-01

| Case | Requirement | Layer and cases |
| --- | --- | --- |
| TC-0019-01 | REQ-HCU-001 | Unit: `buildHarnessInvocation` for `cursor` with zero, one and two allow-list entries yields exact ordered argv with repeated `--allow` pairs; adding `--trust` or another permission mode fails `REQ-HRN-153` naming `cursor` and `args` |
| TC-0019-02 | REQ-HCU-002 | Unit: injected `GROK_SESSION_ID`, `GROK_HOME`, `CURSOR_API_KEY`, `XAI_API_KEY`, `ACTIONS_ID_TOKEN_REQUEST_*` and an unrelated variable leaves only the unrelated variable plus the five set variables (`GROK_FOLDER_TRUST=0`, resolved `GROK_HOME`, fresh empty `HOME`) |
| TC-0019-03 | REQ-HCU-003 | Integration (fake `agent`): clean repo-only `inspect --json` passes and logs relative paths and sizes only; object-format error distinguishes failed from clean inventory; external `~/.claude/settings.json` or `GROK_HOME` source halts run naming source; environment: real `agent inspect --json` on Mac |
| TC-0019-04 | REQ-HCU-004 | Integration (fake `agent`): signed-in `models` line + `apiKeySource: "login"` passes and records `subscription`; signed-out, changed output or wrong `apiKeySource` emits one `auth-or-runner-error` naming `agent login` and starts zero further sessions; environment: real `agent models` and signed-in session on Mac |
| TC-0019-05 | REQ-HCU-005 | Integration (fake `agent` sleeping past injected limit): process terminated (`SIGTERM`/`SIGKILL`), probe recorded `error`/`timeout`, next eligible session runs, finding names probe and limit; distinguishes CLI inactivity/quota errors from outer timeout |
| TC-0019-06 | REQ-HCU-006 | Unit (synthetic streams): `result/success` records `inputTokens + cacheReadTokens`, `session_id`, reported model and cost `not reported` (rejecting numeric `0`); exit 0 + `permission required:` gives `refused`; missing `result/success` (even with stored session marker) gives `cli-error` and scores zero canaries |
| TC-0019-07 | REQ-HCU-007 | Integration (fake `GROK_HOME`): unchanged `config.toml`/`trusted_folders.toml` passes and removes temp `HOME` on both success and early failure; mutated `trusted_folders.toml` fails naming file with 1-day isolation response |
| TC-0019-08 | REQ-HCU-008 | Golden (`REQ-HRN-200`): fixture principles generates `.grok/rules/design-principles.md` with rewritten links and no frontmatter while preserving `.cursor/rules/`; drift fails `--check` naming file |
| TC-0019-09 | REQ-HCU-009 | Unit: injected `GROK_AGENT`, `GROK_SESSION_ID` and fixture session dir emits `harness=cursor-cli/2.0.15`, `model`, optional `effort` and child role override without letting `session` conceal a child; missing or conflicting fields exit non-zero naming keys; environment: `commit-msg` inside real 2.x session |
| TC-0019-10 | REQ-HCU-010 | Unit (`REQ-HRN-161`): declared `permissions` gap reports `Read(//**/<name>)` as information; removing gap fails rules lacking `Read(**/<name>)` twin; probe verifies protected reads fail and benign reads succeed in both Claude Code and Cursor 2.x before gap removal |
| TC-0019-11 | REQ-HCU-011 | Unit (`agents/deny-examples.json`): synthetic target matching built-in list (`probe/secrets.json`) fails naming example and pattern; target outside built-in list paired with allowed neighbor passes, with rule-removal control confirming repository-rule denial |
| TC-0019-12 | REQ-HCU-012 | Integration (fake `agent`): SHA-256 `not loaded` reports as information naming `nobul-tech/aitools#252`; `loaded` opens `Harness evaluation: gap closed (cursor)` with 7-day action; SHA-1 control separates discovery from invocation and effect; environment: real `agent inspect --json` in SHA-256 and SHA-1 temp repos |
| TC-0019-13 | REQ-HCU-013 | Integration (fake `agent`): shared description canaries in `.agents/skills/` and `.claude/skills/` pass when one of five sessions prints all before three miss; isolates routes with controls and grades activation, body receipt and action separately; environment: real `agent` under `harness:live` on Mac |
| TC-0019-14 | REQ-HCU-014 | Integration (fake `agent`): `agent --version` runs before probes and trials; `grok 2.0.15 (...)` passes; 1.x output, empty output or non-zero exit skips probes/trials and opens `Harness evaluation: unsupported agent CLI line` with 7-day action; environment: real `agent --version` on Mac |
| TC-0019-15 | REQ-HCU-015 | Integration (fake `agent`): `GROK_FOLDER_TRUST=0` without `--trust`; per-file canaries in `AGENTS.md`, `CLAUDE.md`, `.claude/rules/*.md` and `.grok/rules/design-principles.md`; requires `result/success` (`REQ-HCU-006`) so failed sessions with stored markers stay unscored; environment: real `agent` under `harness:live` on Mac |
| TC-0019-16 | REQ-HCU-016 | Unit: reports cumulative 2.x always-loaded character total (frontmatter stripped, `.cursor/rules/*.mdc` excluded) for planning without failing on 48,001 characters; fails when a physical delivery ceiling or truncation occurs, naming file, size, limit and recovery action |
