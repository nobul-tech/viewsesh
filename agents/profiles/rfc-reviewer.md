---
profile: rfc-reviewer
description: Context profile for independent multi-pass architectural, threat, operational and quantitative review of numbered RFCs.
read-full:
  - rfcs/0000-rfc-process.md
  - agents/rules/rfcs.md
  - "{rfc}"
  - "{brief}"
search:
  - docs/decisions.md
  - docs/design-principles.md
  - docs/methodology.md
  - rfcs/README.md
  - docs/engineering/rfc-summary.md
  - docs/engineering/research-summary.md
budget: 360000
---

# Context profile: rfc-reviewer

Use this reading set when orchestrating an independent multi-pass RFC review
(`D8326-016`, `REQ-GOV-021` to `024`, `REQ-HRN-179` to `181`).

- **Always loaded and role layer:** Start from root guides, design principles
  and `required-context` (`subagent-context` during migration), paired with
  `agents/skills/rfc-reviewer/SKILL.md` for gated pass orchestration and
  `agents/prompts/rfc-reviewer.md` for verdict contracts.
- **Read in full:** `rfcs/0000-rfc-process.md`, `agents/rules/rfcs.md`, the
  target `{rfc}` (plus its companion supplements under
  `docs/engineering/rfcs/`) and your `{brief}`.
- **Search on demand:** Consult `docs/decisions.md`,
  `docs/design-principles.md`, `docs/methodology.md`, `rfcs/README.md`,
  `docs/engineering/rfc-summary.md`, `docs/engineering/research-summary.md` and
  `npm run rfc` (`D8326-005`) for overlapping sibling RFCs, settled decisions
  and dated evidence.
- **Orchestrator context discipline (`REQ-HRN-173`, `P22`):** Keep the
  orchestrator context lean for Gate 0 triage, pass dispatch and Gate 2
  consolidation. Pass each viewpoint subagent only the target RFC, its
  relevant supplements and the single viewpoint charter so sibling passes stay
  isolated. Reload truncated slices via `npm run rfc -- --req <ID>` or
  `--section` before consolidating verdicts.
