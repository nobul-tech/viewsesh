---
profile: doc-reviewer
description: Context profile for independent review of one Markdown file for standards, single source and concision.
read-full:
  - "{file}"
search:
  - docs/decisions.md
  - rfcs/0000-rfc-process.md
  - docs/engineering/agentic-development.md
  - docs/methodology.md
  - AGENTS.md
  - rfcs/README.md
budget: 200000
---

# Context profile: doc-reviewer

Use this reading set when independently reviewing one Markdown file for
standards, single source, concision, accuracy and readability.

- **Always loaded and directory layer:** Rely on root guides, design principles
  and the directory `AGENTS.md` covering `{file}`.
- **Read in full:** The target `{file}` from first line to last.
- **Search on demand:** Open only the specific sections that `{file}` links to,
  and search canonical homes (`docs/decisions.md`, `rfcs/0000-rfc-process.md`,
  `docs/engineering/agentic-development.md`, `docs/methodology.md`,
  `AGENTS.md`, `rfcs/README.md`) by key terms to catch duplicates or drift.
- **Budget (200,000 chars):** Confirm `{file}` plus inspected linked sections
  remain inside the 200,000-character allowance in
  `docs/engineering/context-profiles.md`.
