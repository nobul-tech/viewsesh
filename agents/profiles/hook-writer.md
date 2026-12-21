---
profile: hook-writer
description: Context profile for authoring, qualifying and maintaining cross-harness hooks, shims and compliance logging.
read-full:
  - "rfcs/0005-agent-harness.md#Hooks"
  - rfcs/0017-harness-engineering.md
  - agents/rules/harness.md
  - "{brief}"
  - "{named}"
search:
  - rfcs/0024-hook-required-context.md
  - rfcs/0025-hook-area-context.md
  - docs/decisions.md
  - rfcs/README.md
  - docs/engineering/rfc-summary.md
  - docs/engineering/research-summary.md
budget: 360000
---

# Context profile: hook-writer

Use this reading set when specifying, implementing, testing or qualifying hooks,
native shims and hook compliance logging across Claude Code, Antigravity,
Cursor agent CLI 2.x and Codex (`REQ-HRN-174`, `Df9cf-038`, `Df9cf-062`).

- **Always loaded and role layer:** Start from root guides, design principles
  and `required-context` (`subagent-context` during migration), paired with
  `agents/skills/hook-writer/SKILL.md` for procedure and
  `agents/prompts/hook-writer.md` for role duties (`REQ-HRN-174`).
- **Read in full:** `rfcs/0005-agent-harness.md#Hooks`,
  `rfcs/0017-harness-engineering.md`, `agents/rules/harness.md`, your `{brief}`
  and the specific per-hook RFCs (`rfcs/0024`–`0035`) or harness RFCs
  (`rfcs/0018`–`0020`, `0023`) listed in `{named}`.
- **Search on demand:** Consult `rfcs/0024-hook-required-context.md`,
  `rfcs/0025-hook-area-context.md`, `docs/decisions.md`, `rfcs/README.md`,
  `docs/engineering/rfc-summary.md`, `docs/engineering/research-summary.md` and
  `npm run rfc` (`D8326-005`) for event contracts, timeout thresholds and
  failure actions.
- **Qualification and planning (`REQ-HRN-173`, `P23`, `P24`):** Select every
  governing hook and surface RFC before measuring `{brief}` and `{named}`
  against the 360,000-character planning room in
  `docs/engineering/context-profiles.md` (`D2432-003`). Reload truncated specs
  or hook logs in smaller batches before editing code, carry inherited context
  duties into any helper delegate (`Df9cf-052`) and report context state from
  loaded sources alone (`Df9cf-048`). Verify native input/output payloads,
  compliance logging and timeout budgets on every target platform before
  claiming qualification (`Df9cf-038`, `D2882-013`).
