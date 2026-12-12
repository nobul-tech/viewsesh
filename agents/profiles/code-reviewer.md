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
  - rfcs/0015-agentic-development.md
budget: 120000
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
  tiers in `rfcs/0015-agentic-development.md`, and sibling RFC references via
  `rfcs/README.md` and `docs/engineering/rfc-summary.md`.
- **Budget (120,000 chars):** Keep `{diff}` and claimed requirement sections
  within the 120,000-character budget in `docs/engineering/context-profiles.md`.
