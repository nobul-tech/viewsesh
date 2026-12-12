---
profile: rfc-writer
description: Context profile for authors drafting or amending RFC specifications.
read-full:
  - "{rfc}"
  - rfcs/0000-rfc-process.md
  - rfcs/TEMPLATE.md
  - rfcs/README.md
  - docs/decisions.md
  - docs/engineering/rfc-summary.md
  - "{brief}"
search:
  - docs/research/README.md
  - docs/methodology.md
  - "{named}"
budget: 400000
---

# Context profile: rfc-writer

Use this reading set when drafting a new RFC or amending an existing one so
every requirement, ID range and decision stays aligned across specifications.

- **Always loaded and area layer:** Rely on root guides, design principles,
  `subagent-context`, `agents/rules/rfcs.md` and `rfcs/AGENTS.md` alongside
  `agents/prompts/rfc-writer.md`.
- **Read in full:** Target `{rfc}`, `rfcs/0000-rfc-process.md`,
  `rfcs/TEMPLATE.md`, `rfcs/README.md`, `docs/decisions.md`,
  `docs/engineering/rfc-summary.md`, `{brief}` and any sections you amend in
  sibling RFCs.
- **Search on demand:** Inspect linked or linking RFCs via `{named}`,
  `docs/methodology.md` when touching ingest, storage, hashing or export rules,
  and cited notes in `docs/research/README.md`.
- **Budget (400,000 chars):** Verify `{brief}` and amended sibling sections fit
  within the per-RFC room in `docs/engineering/context-profiles.md`, moving
  extra references to search on demand.
