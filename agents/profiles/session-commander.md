---
profile: session-commander
description: Context profile for the top-level session leading work, routing missions and recording decisions.
read-full:
  - docs/decisions.md
  - docs/engineering/rfc-summary.md
  - docs/engineering/agentic-development.md
  - rfcs/0000-rfc-process.md
  - rfcs/README.md
search:
  - docs/progress.md
  - docs/features.json
  - docs/research/README.md
budget: 270000
---

# Context profile: session-commander

Use this reading set when leading a top-level session that routes missions,
records decisions and coordinates repository work.

- **Always loaded and hook layer:** Rely on the root guides, design principles
  and `session-context` output (failing features, latest progress entry and
  profile totals). Load each touched file's area rule and directory guide as
  you open files, including `agents/rules/rfcs.md` when editing an RFC.
- **Read in full:** `docs/decisions.md`, `docs/engineering/rfc-summary.md`,
  `docs/engineering/agentic-development.md`, `rfcs/0000-rfc-process.md` and
  `rfcs/README.md`.
- **Search on demand:** Look up individual RFC sections by requirement ID,
  earlier `docs/progress.md` entries, `docs/features.json` records and
  `docs/research/README.md` notes only when a decision or review requires them.
- **Budget (270,000 chars):** Keep full reads within the budget tracked in
  `docs/engineering/context-profiles.md` so room stays open for decision-log
  growth and active RFC review.
