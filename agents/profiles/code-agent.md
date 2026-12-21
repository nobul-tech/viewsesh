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
  - docs/engineering/research-summary.md
budget: 360000
---

# Context profile: code-agent

Use this reading set when implementing features, tests or fixes inside one
product or tooling area.

- **Always loaded and area layer:** Rely on root guides, design principles,
  `required-context` (`session-context` or `subagent-context` during migration),
  the directory `AGENTS.md` and the area rule delivered by `area-context`
  (`D2432-004`, `D2432-005`), whose `read-first` list binds code changes in
  that area.
- **Read in full:** Every specification and reference resolved from `{area}`,
  your `{brief}` and any active execution plan under `docs/plans/`.
- **Search on demand:** Look up decision IDs named by your area rule in
  `docs/decisions.md`, feature status in `docs/features.json`, cross-area
  requirement IDs via `rfcs/README.md`, `docs/engineering/rfc-summary.md` and
  `npm run rfc` (`D8326-005`), prior research in
  `docs/engineering/research-summary.md` and supplemental figures or tables in
  `docs/engineering/rfcs/` (`D8326-004`). Track open items in `docs/progress.md`
  Entry 0 and GitHub issues (`D8326-008`).
- **Planning and recovery (`D8326-003`, `REQ-HRN-173`):** Keep the
  360,000-character area cap fixed (`D8326-003`). Build the required reading
  set from implementation objectives and proof needs before checking per-area
  room in `docs/engineering/context-profiles.md` (`D2432-003`). Report any
  truncated source and finish reading omitted slices before modifying code; if
  area guidance arrives late, proceed under existing protections, report the
  gap and schedule a retest (`D2432-005`). Propagate inherited context duties
  to any helper delegate (`Df9cf-052`) and answer context questions strictly
  from loaded sources (`Df9cf-048`).
