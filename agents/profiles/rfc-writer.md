---
profile: rfc-writer
description: Context profile for authors drafting or amending RFC specifications.
read-full:
  - "{rfc}"
  - rfcs/0000-rfc-process.md
  - rfcs/TEMPLATE.md
  - rfcs/README.md
  - docs/decisions.md
  - docs/engineering/rfc-summary.md
  - "{brief}"
search:
  - docs/research/README.md
  - docs/engineering/research-summary.md
  - docs/methodology.md
  - "{named}"
budget: 600000
---

# Context profile: rfc-writer

Use this reading set when drafting a new RFC or amending an existing one so
every requirement, ID range and decision stays aligned across specifications.

- **Always loaded and area layer:** Rely on root guides, design principles,
  `required-context` (`subagent-context` during migration),
  `agents/rules/rfcs.md` and `rfcs/AGENTS.md` alongside
  `agents/prompts/rfc-writer.md`.
- **Read in full:** Target `{rfc}`, `rfcs/0000-rfc-process.md`,
  `rfcs/TEMPLATE.md`, `rfcs/README.md`, `docs/decisions.md`,
  `docs/engineering/rfc-summary.md`, `{brief}` and every section you amend in
  sibling RFCs.
- **Search on demand:** Inspect linked or linking RFCs via `{named}` and
  `npm run rfc` (`D8326-005`), read `docs/methodology.md` when touching ingest,
  storage, hashing or export rules, and check cited notes in
  `docs/research/README.md`, `docs/engineering/research-summary.md` or
  `docs/engineering/rfcs/`.
- **Lean RFC planning (`D8326-003`, `REQ-HRN-173`):** Keep the 600,000-character
  budget fixed (`D8326-003`). Place bulky non-normative diagrams, examples,
  reference tables, rollout logs and history in
  `docs/engineering/rfcs/<NNNN>-<slug>-<kind>.md` under permanent H2 IDs
  (`FIG-`, `EX-`, `REF-<NNNN>-<NN>`), retaining only the latest three
  `Versions:` entries inline (`D8326-004`). Choose reading from specification
  obligations before checking per-RFC room in
  `docs/engineering/context-profiles.md` (`D2432-003`), reload any truncated
  file in smaller ranges before editing, preserve inherited selections down any
  sub-delegation (`Df9cf-052`) and ground context answers in loaded text alone
  (`Df9cf-048`).
