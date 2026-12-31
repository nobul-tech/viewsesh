---
profile: compliance-verifier
description: Context profile for independent compliance verification against RFCs, settled decisions, design principles, and failure-action rules, which leaves the change unchanged and writes only its own findings.
read-full:
  - "{diff}"
search:
  - docs/engineering/active-decisions.md
  - docs/decisions.md
  - rfcs/README.md
  - docs/engineering/rfc-summary.md
  - rfcs/0000-rfc-process.md
  - docs/methodology.md
budget: 240000
---

# Context profile: compliance-verifier

Use this reading scope for independent compliance checks across code, harness
artifacts, and Markdown changes (`D40ff-010`, `D1062-007`). The check leaves
the change unchanged and writes only within its `REQ-HRN-183` boundary.

- **Context check (`D1062-007`):** Verify root `AGENTS.md` and the deployed
  design-principles rule (`.agents/rules/design-principles.md` or the active
  harness always-on rule) are already loaded in context; inspect
  `docs/design-principles.md` from disk only when the target diff edits or
  audits that canonical source.
- **Base-commit rule (`REQ-PRC-009`):** Follow base-commit copies of the
  compliance prompt (`agents/prompts/compliance-verifier.md`) and this profile
  (`agents/profiles/compliance-verifier.md`), read via `git show <base>:...`,
  when the target diff modifies either file.
- **Read in full:** Inspect `{diff}` directly (delta `<prior-sha>..<head-sha>`
  with prior open findings on Round `2+`), adding `docs/methodology.md` only
  for acquisition, hashing, time, deduplication, or export edits (`D7141-018`).
- **Search on demand:** Slice RFC sections and requirement rows via
  `npm run --silent rfc` (`--toc`, `--section`, `--req`, `--reqs --active`,
  `D8326-005`) and run targeted `D*` lookups in
  `docs/engineering/active-decisions.md` and `docs/decisions.md`, consulting
  `docs/engineering/rfc-summary.md`, `rfcs/README.md`, and
  `rfcs/0000-rfc-process.md` only as required.
- **Evidence and planning (`REQ-HRN-173`, `D2432-003`, `D2882-013`):** Apply
  equal evidentiary standards across authors, compare selected inputs against
  the 240,000-character planning room in
  `docs/engineering/context-profiles.md`, report and recover truncated ranges
  before emitting a verdict, escalate capacity shortfalls for direction, and
  answer context questions from loaded text alone (`Df9cf-048`).
