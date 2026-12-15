---
description: RFC authoring, requirement ID ranges, versioning, and review rules.
paths:
  - "rfcs/**"
rfcs:
  - "rfcs/0021-developer-experience-and-releases.md#Sources standard"
  - "rfcs/0000-rfc-process.md"
  - "rfcs/0008-repository-build-release.md#Amendments to RFC-0000"
  - "rfcs/0005-agent-harness.md#RFC summary"
decisions: ["D7141-003", "D7141-041", "D7141-056", "D7141-071", "D7141-086", "D7141-125", "D7141-151", "D65ce-060", "D65ce-061", "D65ce-062", "D65ce-063"]
principles: ["P12", "P17", "P19", "P20"]
read-first:
  - "rfcs/0000-rfc-process.md"
  - "rfcs/TEMPLATE.md"
  - "rfcs/README.md"
  - "docs/engineering/rfc-summary.md"
  - "docs/decisions.md"
invariants:
  - id: RFC-1
    rule: "Assign a new requirement ID when revising a requirement in an Accepted RFC, starting the superseded row with Superseded by and the new ID (D7141-041)."
    check: review
  - id: RFC-2
    rule: "Allocate each new requirement ID inside the range reserved for its RFC in rfcs/README.md."
    check: REQ-BLD-039
  - id: RFC-3
    rule: "Define each requirement ID in exactly one requirement table across the repository."
    check: REQ-BLD-038
  - id: RFC-4
    rule: "Maintain the title line, Status line, and Summary first paragraph required to generate docs/engineering/rfc-summary.md."
    check: REQ-HRN-259
  - id: RFC-5
    rule: "Name the mission and changes in every new RFC version entry while keeping earlier version entries unchanged."
    check: review
  - id: RFC-6
    rule: "Keep exact EARS wording in requirement rows and write all other new RFC prose in plain, positive phrasing (D7141-125)."
    check: review
  - id: RFC-7
    rule: "Limit design review of any RFC to at most two rounds before acceptance or escalation (D7141-086)."
    check: unenforced
  - id: RFC-8
    rule: "Tag each requirement [example] or [property], and add [environment] beside that tag when its subject runs outside the test process (RFC-0000, Proof tags)."
    check: review
---

# RFC writing

Read `rfcs/0000-rfc-process.md`, `rfcs/TEMPLATE.md`, `rfcs/README.md`,
`docs/engineering/rfc-summary.md`, `docs/decisions.md`, and
`agents/prompts/rfc-writer.md` before drafting or amending an RFC. Check
`D7141-003`, `041`, `056`, `071`, `086`, `125`, and `151` (`P12`, `P17`, `P19`,
`P20`). For citations, follow the Sources standard in
`rfcs/0021-developer-experience-and-releases.md` (`REQ-DOC-001` to `012`,
`D65ce-060` to `062`).

- `RFC-1` (`review`): Allocate a fresh ID for any changed Accepted requirement
  and mark the prior row `Superseded by <new-id>`.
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
  test process (`rfcs/0000-rfc-process.md#Proof tags`); `features:check`
  then holds `passing` features to those tags (`REQ-BLD-138`, `139`, `201`).
