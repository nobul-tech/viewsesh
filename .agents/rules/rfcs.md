---
trigger: model_decision
description: "RFC authoring, requirement ID ranges, versioning, and review rules. (paths: rfcs/**)"
---

<!-- Generated from agents/rules/rfcs.md (REQ-HRN-269);
     edit the source and run npm run agents:sync. -->

# RFC writing

Read `rfcs/0000-rfc-process.md`, `rfcs/TEMPLATE.md`, `rfcs/README.md`,
`docs/engineering/rfc-summary.md`, `docs/decisions.md`, and
`agents/prompts/rfc-writer.md` before drafting or amending an RFC. Check
`D7141-003`, `041`, `056`, `071`, `086`, `125`, `151`, `D65ce-039` and
`D65ce-064` (`P12`, `P17`, `P19`, `P20`). Follow the Sources standard in
`rfcs/0021-developer-experience-and-releases.md` (`REQ-DOC-001` to `012`,
`D65ce-060` to `062`).

- `RFC-1` (`review`): Allocate a fresh ID for any changed Accepted requirement
  and start the prior row with `Superseded by <new-id>`. When the only
  change adds `[environment]` alongside `[example]` or `[property]`, retain
  the ID and name each retagged requirement in the RFC version entry
  (`D65ce-064`).
- `RFC-2` (`REQ-BLD-039`) and `RFC-3` (`REQ-BLD-038`): Pick unique IDs within
  the range reserved for that RFC in `rfcs/README.md`.
- `RFC-4` (`REQ-HRN-259`): Preserve `# RFC-<NNNN>: <title>`, `- Status:`, and
  the `## Summary` lead paragraph so `rfc-summary.md` generates within its
  caps (`REQ-HRN-260`).
- `RFC-5` (`review`): Add one version entry naming the mission and changes,
  leaving older version entries intact.
- `RFC-6` (`review`): Keep precise EARS clauses in requirement tables and write
  surrounding prose in plain, positive language with explicit failure actions
  (`D40ff-008`).
- `RFC-7` (`unenforced`): Complete design review in at most two rounds before
  acceptance or escalation.
- `RFC-8` (`review`): Tag each requirement `[example]` or `[property]`,
  adding `[environment]` beside that tag when its subject runs outside the
  test process (`D65ce-039`, `rfcs/0000-rfc-process.md#Proof tags`).
  Prove both `[property]` and `[environment]` when both appear.
  `features:check` holds `passing` features to those tags (`REQ-BLD-138`,
  `139`, `201`).
