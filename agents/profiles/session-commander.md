---
profile: session-commander
description: Context profile for the top-level session leading work, routing missions and recording decisions.
read-full:
  - docs/engineering/active-decisions.md
  - docs/engineering/rfc-summary.md
  - docs/engineering/agentic-development.md
  - rfcs/0000-rfc-process.md
  - rfcs/README.md
search:
  - docs/decisions.md
  - docs/progress.md
  - docs/features.json
  - docs/research/README.md
  - docs/engineering/research-summary.md
budget: 405000
---

# Context profile: session-commander

Use this reading set when leading a top-level session that routes missions,
records decisions and coordinates repository work.

- **Always loaded and hook layer:** Start from root guides, design principles
  and `required-context` (`session-context` during migration) for failing
  features, latest progress and profile totals (`D2432-004`). Load each area's
  rule and directory guide via `area-context` as you open files, including
  `agents/rules/rfcs.md` for RFC edits (`D2432-005`).
- **Read in full:** `docs/engineering/active-decisions.md`,
  `docs/engineering/rfc-summary.md`, `docs/engineering/agentic-development.md`,
  `rfcs/0000-rfc-process.md` and `rfcs/README.md`.
- **Search on demand:** Consult `docs/decisions.md` for superseded rows and
  verbatim `Source` entries, inspect RFC sections via `npm run rfc`
  (`D8326-005`), `docs/engineering/rfcs/` supplements (`D8326-004`),
  `docs/progress.md` Entry 0 handoffs (`D8326-008`), `docs/features.json`,
  GitHub issues, `docs/plans/`, `docs/research/README.md` and
  `docs/engineering/research-summary.md`.
- **Selection, inheritance and planning (`REQ-HRN-173`):** Select reading from
  objectives, governing material, dependencies and proof before measuring
  volume (`D2432-003`). Pass applicable selections, treatment, corrections and
  recovery duties to every child (`Df9cf-052`), omitting checksums and byte
  counts (`Df9cf-047`). Answer context questions from loaded text alone,
  marking complete, partial, missing or uncertain sources (`Df9cf-048`). On
  truncation, report the cut and re-read missing ranges in smaller batches
  before dependent work resumes. Use the
  [profile total](../../docs/engineering/context-profiles.md#session-commander)
  solely for planning; `Df9cf-051` temporarily allows 405,000 characters here.
  Report any excess over that cap and request a ruling before altering the
  profile.
