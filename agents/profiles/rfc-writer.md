---
profile: rfc-writer
description: Context profile for authors drafting or amending RFC specifications.
read-full:
  - "{rfc}"
  - rfcs/0000-rfc-process.md
  - rfcs/TEMPLATE.md
  - rfcs/README.md
  - docs/engineering/active-decisions.md
  - docs/engineering/rfc-summary.md
  - "{brief}"
search:
  - docs/decisions.md
  - docs/research/README.md
  - docs/engineering/research-summary.md
  - docs/methodology.md
  - "{named}"
budget: 600000
---

# Context profile: rfc-writer

Use this reading set when drafting or amending an RFC or companion supplement
so every requirement, ID range and decision stays aligned across specifications.

- **Always loaded and area layer:** Rely on root guides, design principles,
  `required-context` (`subagent-context` during migration),
  `agents/rules/rfcs.md` and `rfcs/AGENTS.md` alongside
  `agents/prompts/rfc-writer.md`.
- **Read in full:** Target `{rfc}`, `rfcs/0000-rfc-process.md`,
  `rfcs/TEMPLATE.md`, `rfcs/README.md`, `docs/engineering/active-decisions.md`,
  `docs/engineering/rfc-summary.md`, `{brief}` and every section you amend in
  sibling RFCs.
- **Search on demand:** Consult `docs/decisions.md` for superseded history and
  verbatim sources, inspect linked RFCs via `{named}` and `npm run rfc`
  (`D8326-005`), read `docs/methodology.md` when touching ingest, storage,
  hashing or export rules, and open `docs/research/README.md`,
  `docs/engineering/research-summary.md` or `docs/engineering/rfcs/`
  supplements as needed (keeping them out of `read-full`).
- **Lean RFC planning (`D8326-003`, `REQ-HRN-173`):** Keep the 600,000-char
  budget, soft `REQ-GOV-077` and hard `REQ-HRN-276` caps via telegraphic
  tightening (`D2f16-048`). Move bulky non-normative material (`diagrams`,
  `examples`, `reference`, `rollout`, `history`, `test-plan`) to
  `docs/engineering/rfcs/<NNNN>-<slug>-<kind>.md` under `## Supplements`, with
  the three-line header, permanent H2 IDs (`FIG-`, `EX-`, `REF-`,
  `TC-<NNNN>-<NN>`, or `## Versions`), zero `## Sources` H2 and zero `REQ-*`
  tables; keep at most three `Versions:` inline (`REQ-GOV-016` to `019`,
  `REQ-RDR-013`, `D8326-004`, `D8326-010`, `D8326-014`). Select reading from
  obligations before checking per-RFC room in
  `docs/engineering/context-profiles.md` (`D2432-003`), reload truncated files
  in ranges before editing, pass inherited selections down (`Df9cf-052`) and
  ground context answers in loaded text alone (`Df9cf-048`).
