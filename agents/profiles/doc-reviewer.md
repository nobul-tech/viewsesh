---
profile: doc-reviewer
description: Context profile for independent review of one Markdown file for standards, single source, concision, accuracy and readability.
read-full:
  - "{file}"
search:
  - docs/decisions.md
  - rfcs/0000-rfc-process.md
  - rfcs/0015-agentic-development.md
  - docs/engineering/agentic-development.md
  - docs/methodology.md
  - AGENTS.md
  - rfcs/README.md
  - docs/engineering/research-summary.md
budget: 300000
---

# Context profile: doc-reviewer

Use this reading set when independently reviewing one Markdown file for
standards, single source, concision, accuracy and readability.

- **Always loaded and directory layer:** Rely on root guides, design principles,
  `required-context` (`subagent-context` during migration) and the directory
  `AGENTS.md` covering `{file}` (`D2432-004`).
- **Read in full:** The target `{file}` from first line to last, recovering any
  truncated segment in smaller ranges before judging or editing (`D2432-003`,
  `REQ-HRN-173`).
- **Search on demand:** Open only the sections `{file}` links to, check
  `docs/engineering/rfcs/` supplements (`D8326-004`) or `npm run rfc`
  (`D8326-005`) when reviewing RFC prose, consult
  `docs/engineering/research-summary.md` for prior research, and search
  canonical homes (`docs/decisions.md`, `rfcs/0000-rfc-process.md`,
  `rfcs/0015-agentic-development.md`, `docs/engineering/agentic-development.md`,
  `docs/methodology.md`, `AGENTS.md`, `rfcs/README.md`) by key terms to catch
  duplicates or drift.
- **Evidence and planning (`REQ-HRN-173`, `D2882-013`):** Apply identical
  standards regardless of authorship, crediting prior findings and
  distinguishing known or deferred gaps from new defects (`D2882-013`). Select
  linked targets from `{file}` before comparing volume against the
  300,000-character planning room in `docs/engineering/context-profiles.md`
  (`D2432-003`). Report any capacity shortfall for direction, and answer
  questions about inspected files from loaded context alone (`Df9cf-048`).
