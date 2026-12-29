# RFC-0018 History: Claude Code harness engineering

- Supplement to: [RFC-0018](../../../rfcs/0018-harness-claude-code.md)
- Normative status: Non-normative reference (requirements live exclusively in
  RFC-0018)

Archived `Versions:` entries (`v1.0`, newest first) moved verbatim from
`RFC-0018` (`REQ-GOV-016`, `D8326-004`).

## Versions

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
