---
profile: code-reviewer
description: Context profile for independent read-only review of code and harness changes against base-commit rules.
read-full:
  - "{diff}"
  - REVIEW.md
  - agents/hard-rules.json
  - "docs/engineering/agentic-development.md#D. Test strategy: tests are the oracle"
  - "docs/engineering/agentic-development.md#G. Parallel agents and risk"
  - "docs/engineering/agentic-development.md#H. Review"
  - "docs/engineering/agentic-development.md#I. Security: the product and the agents that build it"
  - docs/methodology.md
search:
  - docs/decisions.md
  - rfcs/README.md
  - docs/engineering/rfc-summary.md
  - docs/engineering/research-summary.md
  - rfcs/0015-agentic-development.md
budget: 180000
---

# Context profile: code-reviewer

Use this reading set when performing an independent read-only review of a pull
request or commit range before merge.

- **Base-commit rule layer:** Read `REVIEW.md`, `agents/hard-rules.json` and
  every area rule matching touched paths from the change's base commit
  (`REQ-HRN-053`). When a change modifies `agents/prompts/code-reviewer.md` or
  this profile, run from the base commit copy (`REQ-HRN-068`, `REQ-HRN-267`).
- **Read in full:** The `{diff}`, claimed requirement rows and Design sections,
  `docs/engineering/agentic-development.md` sections D, G, H and I, and
  `docs/methodology.md` when touching acquisition, hashing, time, deduplication
  or exports.
- **Search on demand:** Look up cited `D*` IDs in `docs/decisions.md`, risk
  tiers in `rfcs/0015-agentic-development.md`, research summaries in
  `docs/engineering/research-summary.md`, supplemental references in
  `docs/engineering/rfcs/` (`D8326-004`), and sibling RFC entries via
  `rfcs/README.md`, `docs/engineering/rfc-summary.md` and `npm run rfc`
  (`D8326-005`).
- **Evidence and planning (`REQ-HRN-173`, `D2882-008`, `D2882-013`):** Apply
  one evidentiary standard to every author, verifying verdicts by swapping
  author labels and separating observed facts from inferences (`D2882-013`).
  Use `followed` for a Proposed requirement whose proof belongs to a sibling
  mission, naming the mission and remaining proof (`D2882-008`). Select all
  review sources before checking the 180,000-character planning figure in
  `docs/engineering/context-profiles.md` (`D2432-003`). Report truncated diffs
  or specs and reload missing lines in smaller calls before issuing a verdict,
  answering context questions solely from loaded evidence (`Df9cf-048`).
