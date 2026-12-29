---
profile: mission-commander
description: Context profile for a delegate coordinating sub-missions and briefing sub-delegates.
read-full:
  - "{brief}"
  - docs/engineering/active-decisions.md
  - docs/engineering/rfc-summary.md
  - rfcs/0000-rfc-process.md
  - rfcs/README.md
  - "{named}"
search:
  - docs/decisions.md
  - docs/progress.md
  - docs/features.json
  - docs/research/README.md
  - docs/engineering/research-summary.md
budget: 450000
---

# Context profile: mission-commander

Use this reading set when coordinating a multi-part mission and briefing
sub-delegates with governing specifications and active handoffs.

- **Always loaded and hook layer:** Start from root guides, design principles
  and `required-context` (`subagent-context` during migration) at child start
  and after compaction (`D2432-004`). Let each touched path load its area rule
  and directory guide through `area-context` (`D2432-005`).
- **Read in full:** Your `{brief}`, `docs/engineering/active-decisions.md`,
  `docs/engineering/rfc-summary.md`, `rfcs/0000-rfc-process.md`,
  `rfcs/README.md` and every RFC or reference listed in `{named}`.
- **Search on demand:** Open `docs/decisions.md` for full historical decision
  records, query sibling RFCs by requirement ID or `npm run rfc` (`D8326-005`),
  check `docs/engineering/rfcs/` supplements (`D8326-004`), and consult
  `docs/progress.md` Entry 0, `docs/plans/`, GitHub issues (`D8326-008`),
  `docs/features.json`, `docs/research/README.md` and
  `docs/engineering/research-summary.md`.
- **Planning and recursive hand-down (`REQ-HRN-173`):** Determine each child's
  obligations from mission scope, authority, dependencies and proof before
  summing `{brief}` and `{named}` against `docs/engineering/context-profiles.md`
  (`D2432-003`). Carry inherited selections, treatment, corrections and
  recovery instructions to every sub-delegate and verify receipt (`Df9cf-052`),
  keeping manifests free of checksums and byte counts (`Df9cf-047`). When a
  read truncates, report the gap and reload missing slices in smaller ranges
  before briefing or writing. Reply to context-inventory queries strictly from
  present context, flagging partial or uncertain entries (`Df9cf-048`), and
  apply equal evidence across all authors (`D2882-013`). If a child's full
  reading exceeds physical capacity, report the shortfall and request direction.
