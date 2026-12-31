---
profile: rfc-reviewer
description: Lean orchestrator context profile for independent, subagent-orchestrated RFC engineering review across Pass 0 and Passes 1 to 4, which writes only its own review report.
read-full:
  - "{rfc}"
  - rfcs/0000-rfc-process.md
  - agents/skills/rfc-reviewer/SKILL.md
  - docs/engineering/reviews/RRR-TEMPLATE.md
search:
  - docs/decisions.md
  - rfcs/README.md
  - docs/engineering/rfc-summary.md
  - docs/engineering/research-summary.md
  - docs/methodology.md
budget: 360000
---

# Context profile: rfc-reviewer

Use this lean reading set for the `rfc-reviewer` orchestrator (`REQ-GOV-021`,
`REQ-HRN-179`). Keep the orchestrator window focused on intake, subagent
dispatch, consolidation, anti-bikeshed filtering and Disposition Ledger audits;
pass narrow domain authorities directly to each isolated pass subagent.

- **Orchestrator full reads:** The target `{rfc}`, `rfcs/0000-rfc-process.md`,
  `agents/skills/rfc-reviewer/SKILL.md` and
  `docs/engineering/reviews/RRR-TEMPLATE.md`, plus the author's Disposition
  Ledger on Round `2+`. Write only the round's report under
  `docs/engineering/reviews/rfcs/` (`REQ-HRN-183`). When editing
  `agents/skills/rfc-reviewer/**`, `agents/profiles/rfc-reviewer.md` or
  `agents/prompts/rfc-reviewer.md`, read every file present at `<base>` via
  `git show <base>:...` (`REQ-HRN-181`).
- **Per-pass subagent slices (`P22`):** Give Pass 0 (`RFC-0000`,
  `RFC-0008#Test-first gates`), Pass 1 (`P1`/`P2`/`P5`/`P17`, `RFC-0011`),
  Pass 2 (`RFC-0001`, `RFC-0002`, `docs/methodology.md`), Pass 3 (`RFC-0004`,
  `RFC-0007`, `RFC-0013`, Proposed `RFC-0022`) and Pass 4 (`RFC-0008`,
  `RFC-0014`, `RFC-0016`, companion `-test-plan.md`) only their domain
  authorities using `npm run rfc` section scoping (`D8326-005`) for multi-RFC
  PRs or large Pass 3/Pass 4 authority sets so each pass stays isolated and
  within budget.
- **Search on demand:** Look up cited `D*` IDs in `docs/decisions.md`, sibling
  RFCs via `docs/engineering/rfc-summary.md` and `npm run rfc` (`D8326-005`),
  and prior studies via `docs/engineering/research-summary.md`.
- **Planning and recovery (`REQ-HRN-173`, `D2432-003`):** Select target and
  sibling sources before comparing volume against the 360,000-character
  orchestrator planning figure. Report truncated reads and recover missing
  ranges before issuing a verdict (`Df9cf-048`).
