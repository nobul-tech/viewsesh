---
profile: issue-writer
description: Context profile for drafting, validating and filing viewsesh GitHub issues under RFC-0041 and RFC-0042.
read-full:
  - agents/skills/issue-writer/SKILL.md
  - docs/engineering/rfcs/0041-github-issue-governance-reference.md
  - "rfcs/0041-github-issue-governance.md#Requirements"
  - "{brief}"
search: []
budget: 360000
---

# Context profile: issue-writer

Use this compact reading set when authoring or updating viewsesh GitHub issues
across all supported harnesses (`REQ-ISS-016`, `D2ffd-006`).

- **Always loaded:** Root `AGENTS.md`, design principles (`P10`, `P11`, `P16`,
  `P17`, `P21`, `P25`), and active session context hooks.
- **Read in full:** `agents/skills/issue-writer/SKILL.md`,
  `docs/engineering/rfcs/0041-github-issue-governance-reference.md`,
  `rfcs/0041-github-issue-governance.md#Requirements`, and the mission
  `{brief}`.
- **Consult on demand:** Look up specific RFCs via `npm run rfc`, settled
  decisions in `docs/decisions.md`, or open work items via
  `npm run issue:view -- <n>` when grounding citations and native
  dependencies.
- **Budget guard (`REQ-HRN-254`):** Keep the selected reading set within the
  360,000-character planning budget, reload truncated sections in smaller
  slices before drafting, and cite only verified permanent identifiers.
