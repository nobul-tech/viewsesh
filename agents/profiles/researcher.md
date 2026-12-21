---
profile: researcher
description: Context profile for research delegates investigating technical questions, harness behaviour or external tools.
read-full:
  - "{brief}"
  - docs/engineering/research-summary.md
  - "{named}"
search:
  - docs/research/README.md
  - docs/decisions.md
  - docs/engineering/rfc-summary.md
  - rfcs/README.md
budget: 225000
---

# Context profile: researcher

Use this reading set when investigating technical questions, verifying external
tool behaviour or writing dated notes under `docs/research/`.

- **Always loaded and hook layer:** Start from root guides, design principles
  and `required-context` (`subagent-context` during migration), loading area
  rules through `area-context` only for files you inspect (`D2432-004`,
  `D2432-005`).
- **Read in full:** Your `{brief}`, `docs/engineering/research-summary.md` and
  every prior note or section listed in `{named}`.
- **Search on demand:** Query `docs/research/README.md`, related notes,
  `docs/decisions.md`, `docs/engineering/rfc-summary.md`, `rfcs/README.md`,
  `docs/engineering/rfcs/` (`D8326-004`) and `npm run rfc` (`D8326-005`) by ID
  or keyword; inspect external web pages through a real browser rather than
  search summaries.
- **Evidence and planning (`REQ-HRN-173`, `D2882-013`):** Select every source
  the question requires before checking `{brief}` and `{named}` volume against
  the 225,000-character planning room in `docs/engineering/context-profiles.md`
  (`D2432-003`). When a note or log truncates, record the cut and fetch missing
  ranges in smaller steps before drawing conclusions. Separate verified
  observations from inferences under one standard for every author
  (`D2882-013`), distinguish complete from partial or uncertain sources when
  reporting context (`Df9cf-048`) and pass inherited selections to any child
  researcher (`Df9cf-052`).
