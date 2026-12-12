---
profile: code-agent
description: Context profile for an agent implementing or changing code within one product area.
read-full:
  - "{area}"
  - "{brief}"
search:
  - docs/decisions.md
  - docs/features.json
  - rfcs/README.md
  - docs/engineering/rfc-summary.md
budget: 240000
---

# Context profile: code-agent

Use this reading set when implementing features, tests or fixes inside one
product or tooling area.

- **Always loaded and area layer:** Rely on root guides, design principles,
  `session-context` or `subagent-context`, the directory `AGENTS.md` and the
  governing area rule in `agents/rules/`, whose `read-first` list binds code
  changes in that area.
- **Read in full:** Every specification and reference resolved from `{area}`,
  your `{brief}` and any active execution plan under `docs/plans/`.
- **Search on demand:** Look up specific decision IDs named by your area rule
  in `docs/decisions.md`, feature status in `docs/features.json` and cross-area
  requirement IDs through `rfcs/README.md` and
  `docs/engineering/rfc-summary.md`.
- **Budget (240,000 chars):** Confirm `{brief}` and any active execution plan
  fit within the per-area room in `docs/engineering/context-profiles.md`,
  moving extra references to search on demand.
