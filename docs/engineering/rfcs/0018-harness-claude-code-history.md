# RFC-0018 History: Claude Code harness engineering

- Supplement to: [RFC-0018](../../../rfcs/0018-harness-claude-code.md)
- Normative status: Non-normative reference (requirements live exclusively in
  RFC-0018)

Archived `Versions:` entries (`v1.0` to `v1.2`, newest first) moved
verbatim from `RFC-0018` (`REQ-GOV-016`, `D8326-004`).

## Versions

- v1.2 (2026-12-22, mission M8326-020-lean-rfc-core-and-remaining) extracts
  the Claude Code test cases (`TC-0018-01`) into `-test-plan.md` and adds
  `## Supplements` (`REQ-GOV-017` to `019`, `D8326-010`). All 7 `REQ-HCC-*`
  rows and launch headings stay unchanged.

- v1.1 (2026-12-21, mission M6c72-001-rfc0018-claude-code for
  M8326-006-native-harnesses): recovers v1.0 from `65ce-13-rfcs` (`34f37b3e`,
  crediting Claude Code session `65ce`, `D2882-013`) and reconciles it against
  merged Phase 7 (`RFC-0005` v1.27, `RFC-0014` v1.11, `RFC-0017` v1.6 at
  `0e75f277`) and Phase 8 hook specifications (`RFC-0024` to `0035`). Updates
  `### Artifact delivery` to all ten `RFC-0017` v1.6 categories
  (`instructions` replacing `guides`, `area-rules` transition under
  `REQ-HEN-021`/`REQ-HRN-175`, `hook-writer` under `REQ-HRN-174`,
  `REQ-HRN-171`/`172` and `REQ-DLV-022` permissions, `data` and `tools`). Maps
  all twelve Phase 8 hooks with `-cc` shims (`--harness claude-code`), native
  `additionalContext` delivery for `0024`/`0025`, `RFC-0033` session capture
  for `REQ-HCC-007`, and `RFC-0013` 30-day compliance log rotation. Reconciles
  `REQ-HCC-001` to `007` with `REQ-HRN-153`, `158` to `164` and
  `201-recovery.csv` while keeping `Status: Proposed` and one remaining design
  review round (`D7141-086`, `D8326-003`, `D8326-004`).

- v1.0 (2026-12-13, mission 65ce-13-2-rfc0018): first version, on
  [RFC-0017](../../../rfcs/0017-harness-engineering.md)'s template. Records
  how Claude Code delivers each of the nine artifact types, its loading
  order, sign-in, permission model, subagent channel and attestation adapter,
  the exact launch of its evaluation runs on the maintainer's Mac and in CI,
  and its gaps with their compensating controls; adds REQ-HCC-001 to 007
  (D65ce-007, D65ce-008, D65ce-028). Mission 65ce-13-7-rfc-consistency
  aligned it with RFC-0005 v1.17 and RFC-0014 v1.9: REQ-HRN-170 for
  REQ-HRN-282, the checkout's object format (REQ-HRN-158) and the named
  isolation (REQ-HRN-159); its second pass states each failure action as
  action, owner and target version, with no deadline (D65ce-048). Its third
  pass records mission 65ce-20's launch details: the probe hook in
  `.claude/settings.local.json`, the `ccprobe` repository and real `HOME`,
  the output buffer, the fixed prompts, and the per-invocation timeout as a
  code follow-up. Its fourth pass (review round 1): RFC-0014 outcome and
  security actions in "Gaps and compensating controls" carry RFC-0014's
  deadlines and credential rotation is immediate (D65ce-055); the Explore,
  Plan and `web-fetch` row names its action and owner; the isolation of
  REQ-HRN-159 covers hooks and settings, and the user instructions that still
  load are the recorded gap; REQ-HCC-005, 006 and 007 take `[environment]`
  beside `[example]` (RFC-0000, "Proof tags"); the `live.ts` facts cite the
  code instead of a session file.
