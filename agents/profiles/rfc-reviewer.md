---
profile: rfc-reviewer
description: Context profile for independent, read-only engineering and specification review of viewsesh RFCs.
read-full:
  - "{rfc}"
  - rfcs/0000-rfc-process.md
  - rfcs/README.md
  - docs/decisions.md
  - docs/engineering/rfc-summary.md
  - "{brief}"
search:
  - rfcs/TEMPLATE.md
  - docs/research/README.md
  - docs/engineering/research-summary.md
  - docs/methodology.md
  - "{named}"
budget: 600000
---

# Context profile: rfc-reviewer

Use this reading set when running an independent `rfc-reviewer` pass over a new
RFC, `Status:` promotion or substantive RFC amendment (`D8326-016`,
`REQ-GOV-016` to `020`, `REQ-HRN-179`).

- **Always loaded and role layer:** Start from root guides, design principles,
  `required-context` (`subagent-context` during migration),
  `agents/rules/rfcs.md` and `rfcs/AGENTS.md`, paired with
  `agents/skills/rfc-reviewer/SKILL.md` for procedure and
  `agents/prompts/rfc-reviewer.md` for role limits and verdict syntax.
- **Read in full:** Target `{rfc}`, `rfcs/0000-rfc-process.md`,
  `rfcs/README.md`, `docs/decisions.md`, `docs/engineering/rfc-summary.md`,
  `{brief}` and any companion `-test-plan.md` or supplement files touched by
  the change.
- **Search on demand:** Check section order against `rfcs/TEMPLATE.md`, inspect
  linked or overlapping sibling RFCs and `docs/engineering/rfcs/` supplements
  via `{named}` and `npm run rfc` (`D8326-004`, `D8326-005`), read
  `docs/methodology.md` when the RFC touches ingest, hashing, storage, time,
  deduplication or exports (`D7141-018`), and verify cited notes in
  `docs/research/README.md` or `docs/engineering/research-summary.md`.
- **Verification and planning (`REQ-HRN-173`, `P8`, `P22`):** Select all
  governing sources before measuring `{rfc}` and `{brief}` against the
  600,000-character budget in `docs/engineering/context-profiles.md`
  (`D2432-003`). Reload any truncated section in smaller ranges before issuing
  findings, verify fixes on disk before clearing blockers, apply `D2882-013`
  author-swap neutrality and base every finding on loaded evidence alone
  (`Df9cf-048`).
