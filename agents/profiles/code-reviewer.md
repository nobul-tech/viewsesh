---
profile: code-reviewer
description: Context profile for independent review of code and harness changes against base-commit rules, which leaves the change unchanged and writes only its own findings.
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
  - agents/risk-tiers.json
  - rfcs/0008-repository-build-release.md
budget: 180000
---

# Context profile: code-reviewer

Use this reading set when performing an independent review of a pull request
or commit range before merge. The review leaves the change unchanged and
writes only within its `REQ-HRN-183` boundary.

- **Base-commit rules:** Read `REVIEW.md`, `agents/hard-rules.json`,
  `agents/risk-tiers.json` and matching area rules from `<base>`
  (`REQ-HRN-053`, `REQ-PRC-134`). Run `<base>` copies when this profile or
  `agents/prompts/code-reviewer.md` changes (`REQ-HRN-068`, `REQ-HRN-267`).
- **Read in full:** `{diff}`, claimed requirement rows, Design sections,
  companion `-test-plan.md` (or inline `## Test plan`, `REQ-PRC-134`),
  `docs/engineering/agentic-development.md` sections D, G, H and I, and
  `docs/methodology.md` for acquisition, hashing, time, dedup or exports.
- **Search on demand:** Look up `D*` in `docs/decisions.md`, risk categories
  in `<base>` `agents/risk-tiers.json` (`REQ-PRC-006`) and
  `rfcs/0015-agentic-development.md`, `[property]` rules in
  `rfcs/0008-repository-build-release.md#Test-first gates` (`REQ-BLD-236`),
  `docs/engineering/research-summary.md`, `docs/engineering/rfcs/`
  (`D8326-004`), `rfcs/README.md`, `docs/engineering/rfc-summary.md` and
  `npm run rfc` (`D8326-005`).
- **Evidence and planning (`REQ-HRN-173`, `D2882-008`, `D2882-013`):** Apply
  equal evidence across authors (swap-author check; separate facts from
  inferences, `D2882-013`). Use `followed` for Proposed rows proved by a
  sibling mission, naming mission and gap (`D2882-008`). Select sources before
  checking the 180,000-char figure in `docs/engineering/context-profiles.md`
  (`D2432-003`). Report truncated reads and reload missing lines before
  deciding, answering context questions solely from loaded text (`Df9cf-048`).
