---
profile: mission-commander
description: Context profile for a delegate coordinating sub-missions and briefing sub-delegates.
read-full:
  - "{brief}"
  - docs/decisions.md
  - docs/engineering/rfc-summary.md
  - rfcs/0000-rfc-process.md
  - rfcs/README.md
  - "{named}"
search:
  - docs/progress.md
  - docs/features.json
  - docs/research/README.md
budget: 450000
---

# Context profile: mission-commander

Use this reading set when coordinating a multi-part mission and writing briefs
that quote governing specifications for sub-delegates.

- **Always loaded and hook layer:** Start from the root guides, design
  principles and `subagent-context` paths, then let each touched path pull in
  its area rule and directory guide.
- **Read in full:** Your `{brief}`, `docs/decisions.md`,
  `docs/engineering/rfc-summary.md`, `rfcs/0000-rfc-process.md`,
  `rfcs/README.md` and every RFC or reference in `{named}`.
- **Search on demand:** Query sibling RFCs by requirement ID, `docs/progress.md`,
  `docs/features.json` and `docs/research/README.md` as questions arise.
- **Budget (450,000 chars):** Sum `{brief}` and `{named}` sizes against the
  remaining room in `docs/engineering/context-profiles.md`, moving overflow
  files to the brief's search list before launch.
