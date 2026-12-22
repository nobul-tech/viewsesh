# RFC-0023 Test plan: Codex harness

- Supplement to: [RFC-0023](../../../rfcs/0023-harness-codex.md)
- Normative status: Non-normative reference (requirements live exclusively in
  RFC-0023)

Verification cases for `RFC-0023` (`REQ-HCD-001` through `REQ-HCD-026`,
`D8326-010`).

## TC-0023-01

| IDs (REQ-HCD) | Evidence |
| --- | --- |
| 001, 002 | Exercise both actual dry-run commands, invalid rows, model overrides and defaults. Unit-test opt-in and all due conditions on each CI branch. |
| 003 | Regenerate and check the column across active artifact categories and `agents/harnesses/codex.json`. Remove a control or alter the launch and require a named finding. |
| 004, 005 | Run the CLI against the [synthetic procedure][study]. Check timeout and isolation failures. Replay scrubbed CLI events with missing, failed and complete handbacks. |
| 006 | Compare root, nested, linked and oversized guide cases, explicit skill use and forced compaction with a low-usage control. |
| 007 | Inspect trailers on disposable commits with observed, declared and absent values. Reject missing required fields. |
| 008 | Repeat message, hook receipt and file effect checks per surface, including a negative control for each; keep CLI and Desktop credit separate. |
| 009 | Repeat on the same build and commit. Compare case IDs, inputs, object format, marker results and gaps. Label unreported cost and exclude fixture usage from live totals. |
| 010 | Generate native reviewers (and `hook-writer` when configured under `REQ-HRN-174`) from saved prompts and profiles. Reject altered, missing and unexpected managed files, marking generated outputs and reusing shared skills. |
| 011 | Check generated bindings, `-cd` shim paths, ownership and drift. Preserve `.codex/rules/viewsesh.rules` and unrelated settings. |
| 012 | Exercise session, compact, child, nested guide and matching and unrelated path cases with synthetic sources on `additionalContext`. |
| 013 | Compare source writes before and after a requirement test and exercise the shared enforcement modes and bypass. |
| 014 | Use synthetic positive and negative corpus cases in multi-file patches and shell commands. |
| 015 | Check restricted and ordinary targets and paths with zero sensitive input in logs. |
| 016 | Supply post-edit event fixtures and compare eligible and excluded files, missing tools and failed edits. |
| 017 | Compare event, thread, child and attestation fields in disposable commits. Reject missing required identity and flag conflicting declarations. |
| 018 | Compare generated and removed artifacts in clean trusted and untrusted fixtures, including linked checkout and recovery after compaction, reporting CLI and Desktop separately. |
| 019 | Compare paired trials with unique answers on CLI and Desktop. Withhold credit on missing, mixed or empty trials. |
| 020 to 024 | Check the generated events and baseline. Drive the adapter with isolated events and the reader with synthetic snapshots. Compare complete and incomplete reads, replay, stale inputs, missing selectors, compact restarts, children and guarded tool effects until `RFC-0024`/`0025` migration retires the gate (`D2432-004`, `REQ-HEN-021`). |
| 025 and 026 | Compare selected and unselected skills after a change. Check both ends of each body, overflow recovery and continued denial before acknowledgement. |

[study]: ../../research/2882-8-codex-capabilities.md
