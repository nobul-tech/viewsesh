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
- **Read in full:** `docs/decisions.md`, `docs/engineering/rfc-summary.md`,
  `docs/engineering/agentic-development.md`, `rfcs/0000-rfc-process.md` and
  `rfcs/README.md`.
- **Search on demand:** Inspect individual RFC sections via `npm run rfc`
  (`D8326-005`), supplemental notes in `docs/engineering/rfcs/` (`D8326-004`),
  earlier `docs/progress.md` Entry 0 handoffs and history (`D8326-008`),
  `docs/features.json` records, GitHub issues, `docs/plans/`,
  `docs/research/README.md` and `docs/engineering/research-summary.md`.
- **Selection, inheritance and planning (`REQ-HRN-173`):** Select required
  reading from objectives, governing material, dependencies and proof before
  measuring volume (`D2432-003`). Pass applicable selections, treatment,
  corrections and recovery duties to every child (`Df9cf-052`), omitting
  checksums and byte counts from manifests (`Df9cf-047`). Answer questions
  about loaded context from that context alone, marking complete, partial,
  missing or uncertain sources (`Df9cf-048`). On any truncation, report the cut
  and re-read missing ranges in smaller batches before dependent work resumes.
  Use the
  [profile total](../../docs/engineering/context-profiles.md#session-commander)
  solely for planning; `Df9cf-051` temporarily allows 405,000 characters for
  this profile alone. Report any excess over that cap and request a ruling
  before altering the profile.
