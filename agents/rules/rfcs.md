---
description: RFC authoring, requirement ID ranges, versioning, and review rules.
paths:
  - "rfcs/**"
  - "docs/engineering/rfcs/**"
rfcs:
  - "rfcs/0021-developer-experience-and-releases.md#Sources standard"
  - "rfcs/0000-rfc-process.md"
  - "rfcs/0008-repository-build-release.md#Traceability"
  - "rfcs/0005-agent-harness.md#RFC summary"
decisions: ["D7141-003", "D7141-041", "D7141-056", "D7141-071", "D7141-086", "D7141-125", "D7141-151", "D40ff-008", "D65ce-039", "D65ce-060", "D65ce-061", "D65ce-062", "D65ce-063", "D65ce-064", "D2432-001", "D2432-002", "D8326-003", "D8326-004", "D8326-005", "D8326-010", "D8326-013", "D8326-014", "D8326-016"]
principles: ["P12", "P17", "P19", "P20"]
read-first:
  - "rfcs/0000-rfc-process.md"
  - "rfcs/TEMPLATE.md"
  - "rfcs/README.md"
  - "docs/engineering/rfc-summary.md"
  - "docs/decisions.md"
invariants:
  - id: RFC-1
    rule: "Give a revised Accepted requirement a new ID and start the old requirement cell with Superseded by and all direct successor IDs (D7141-041). When only adding [environment] beside the proof tag, keep the ID and list the retag in the version entry (D65ce-064)."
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
    rule: "Name the mission and changes in each new RFC version entry, retain at most the latest three inline `Versions:` entries, and archive older entries verbatim in `docs/engineering/rfcs/<NNNN>-<slug>-history.md` with one trailing archive pointer (REQ-GOV-016, D8326-004)."
    check: review
  - id: RFC-6
    rule: "Keep exact EARS wording in requirement rows and write all other new RFC prose in plain, positive phrasing (D7141-125)."
    check: review
  - id: RFC-7
    rule: "Complete independent subagent-orchestrated rfc-reviewer convergence until 0 OBJ, 0 COR and 0 unresolved feedback (with deadlock breaker escalating via Unresolved questions and session RFI) and record the passing ## RFC review verdict block or mechanical exemption (D8326-016, REQ-GOV-021 to 025; pr-ship, AGENTS.md, RFC-0016 and checkPrTemplate alignment tracked under REQ-DLV-060 after Draft PR selection D8326-017)."
    check: REQ-GOV-025
  - id: RFC-8
    rule: "Tag each requirement [example] or [property], and add [environment] beside that tag when its subject runs outside the test process (RFC-0000, Proof tags)."
    check: review
  - id: RFC-9
    rule: "Keep companion supplements under `docs/engineering/rfcs/<NNNN>-<slug>-<kind>.md` within the six closed kinds (`diagrams`, `examples`, `reference`, `rollout`, `history`, `test-plan`), listed under `## Supplements` with the three-line non-normative header, permanent H2 IDs (`FIG-`, `EX-`, `REF-`, `TC-`, or `## Versions` for `history`), zero `## Sources` H2 headings, and zero normative `REQ-*` tables (REQ-GOV-017 to 019, REQ-RDR-013, D8326-010, D8326-014)."
    check: review
---

# RFC writing

Read `rfcs/0000-rfc-process.md`, `rfcs/TEMPLATE.md`, `rfcs/README.md`,
`docs/engineering/rfc-summary.md`, `docs/decisions.md`, and
`agents/prompts/rfc-writer.md` before drafting or amending an RFC or companion
supplement. Check `D7141-003`, `041`, `056`, `071`, `086`, `125`, `151`,
`D40ff-008`, `D65ce-039`, `D65ce-064` and `D8326-016` (`P12`, `P17`, `P19`,
`P20`). Follow the sources standard in
[RFC-0021](../../rfcs/0021-developer-experience-and-releases.md#sources-standard)
(`REQ-DOC-001` to `012`, `D65ce-060` to `062`).

Use [RFC-0000](../../rfcs/0000-rfc-process.md#design) for full and partial
replacements (`D2432-001`, `D2432-002`) and
[RFC-0008](../../rfcs/0008-repository-build-release.md#traceability) for
`npm run trace` and `npm run trace -- --check` (`REQ-BLD-037` to `042`). Keep
RFCs lean within the `REQ-HRN-254` budgets (`600,000` for `rfc-writer`,
`360,000` for `code-agent`, `D8326-003`), placing bulky non-normative material
in `docs/engineering/rfcs/<NNNN>-<slug>-<kind>.md` (`D8326-004`) and using
`npm run rfc` for addressable verbatim reads
([RFC-0036](../../rfcs/0036-rfc-reader.md), `D8326-005`).

- `RFC-1` (`review`): Allocate a fresh ID for any changed Accepted requirement
  and start the old requirement cell with `Superseded by` followed by
  every direct successor ID. When the only change adds `[environment]`
  alongside `[example]` or `[property]`, retain the ID and name each retagged
  requirement in the RFC version entry (`D65ce-064`).
- `RFC-2` (`REQ-BLD-039`) and `RFC-3` (`REQ-BLD-038`): Pick unique IDs within
  the RFC's [reserved range](../../rfcs/README.md#requirement-id-ranges).
- `RFC-4` (`REQ-HRN-259`): Preserve `# RFC-<NNNN>: <title>`, `- Status:` and
  the `## Summary` lead paragraph. Keep the
  [generated summary](../../rfcs/0005-agent-harness.md#rfc-summary)
  within its entry and file limits (`REQ-HRN-260`, `D8326-013`).
- `RFC-5` (`review`): Add one version entry naming the mission and changes,
  keep at most the latest three `Versions:` entries inline, and archive older
  entries verbatim in `docs/engineering/rfcs/<NNNN>-<slug>-history.md` with
  one trailing archive pointer (`REQ-GOV-016`, `D8326-004`).
- `RFC-6` (`review`): Keep precise EARS clauses in requirement tables and write
  surrounding prose in plain, positive language (`D7141-125`), pairing every
  failure condition with its owner, action and retest (`D40ff-008`,
  `REQ-GOV-020`).
- `RFC-7` (`REQ-GOV-025`): Run the subagent-orchestrating `rfc-reviewer` loop
  until 0 `OBJ`, `COR` and unresolved feedback remain (deadlock ->
  `## Unresolved questions` + session RFI) and record the passing
  `## RFC review` block or mechanical exemption (`D8326-016`, `REQ-GOV-021` to
  `025`; `pr-ship`/`AGENTS.md`/`RFC-0016`/`checkPrTemplate` follow-up under
  `REQ-DLV-060` post-`D8326-017`).
- `RFC-8` (`review`): Tag each requirement `[example]` or `[property]`,
  adding `[environment]` beside that tag when its subject runs outside the
  test process (`D65ce-039`,
  [proof tags](../../rfcs/0000-rfc-process.md#proof-tags)).
  Prove both `[property]` and `[environment]` when both appear.
  For `passing` features, `npm run features:check` matches test names to
  tags and runs the listed files (`REQ-BLD-049`, `138`, `139`, `201`). Review
  [what the tests prove](../../rfcs/0000-rfc-process.md#traceability)
  independently.
- `RFC-9` (`review`): Store companion supplements at
  `docs/engineering/rfcs/<NNNN>-<slug>-<kind>.md` using only the six closed
  kinds (`diagrams`, `examples`, `reference`, `rollout`, `history`,
  `test-plan`), linked under `## Supplements` with the three-line non-normative
  header, permanent H2 IDs (`FIG-`, `EX-`, `REF-`, `TC-`, or `## Versions` for
  `history`), zero `## Sources` H2 headings, and zero normative `REQ-*` tables
  (`REQ-GOV-017` to `019`, `REQ-RDR-013`, `D8326-010`, `D8326-014`;
  [supplements](../../rfcs/0000-rfc-process.md#companion-supplements-and-version-history)).
