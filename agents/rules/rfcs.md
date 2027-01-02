---
description: RFC authoring, requirement ID ranges, versioning, and review rules.
paths:
  - "rfcs/**"
  - "docs/engineering/rfcs/**"
rfcs:
  - "rfcs/0021-developer-experience-and-releases.md#Sources standard"
  - "rfcs/0000-rfc-process.md"
  - "rfcs/0008-repository-build-release.md#Traceability"
  - "rfcs/0040-governance-lifecycle.md#Summary"
  - "rfcs/0044-agent-types.md#Requirements"
decisions: ["D7141-003", "D7141-041", "D7141-056", "D7141-071", "D7141-125", "D7141-157", "D40ff-008", "D65ce-039", "D65ce-060", "D65ce-061", "D65ce-062", "D65ce-063", "D65ce-064", "D2432-001", "D8326-003", "D8326-004", "D8326-005", "D8326-010", "D8326-014", "D8326-016", "D8326-024", "D8efc-001", "D8efc-002", "D2ffd-001", "D2ffd-002", "D2ffd-004", "D1062-001", "D1062-002", "D1062-006", "D2f16-021", "D2f16-035", "D2f16-048", "D2f16-049"]
principles: ["P12", "P17", "P19", "P20", "P25"]
read-first:
  - "rfcs/0000-rfc-process.md"
  - "rfcs/TEMPLATE.md"
  - "rfcs/README.md"
  - "docs/engineering/rfc-summary.md"
  - "docs/engineering/active-decisions.md"
invariants:
  - id: RFC-1
    rule: "Give a revised Accepted requirement a new ID and start the old requirement cell with Superseded by and all direct successor IDs (D7141-041). Keep the ID and log the change in Versions: when only adding [environment] beside the proof tag (D65ce-064) or cleaning legacy session RFI or superseded references without altering normative behavior or tests (D1062-001)."
    check: review
  - id: RFC-2
    rule: "Allocate each new requirement ID inside the range reserved for its RFC in rfcs/README.md."
    check: REQ-BLD-039
  - id: RFC-3
    rule: "Define each requirement ID in exactly one requirement table across the repository."
    check: REQ-BLD-038
  - id: RFC-4
    rule: "Maintain strict inline YAML frontmatter (REQ-GOV-060), sole H1 title, Versions: block, and ## Summary heading compiled by npm run governance:sync into docs/engineering/rfc-summary.md and docs/engineering/rfc-index.json (REQ-GOV-077)."
    check: REQ-GOV-077
  - id: RFC-5
    rule: "Name the mission and changes in each new RFC version entry, retain at most the latest three inline `Versions:` entries, and archive older entries verbatim in `docs/engineering/rfcs/<NNNN>-<slug>-history.md` with one trailing archive pointer (REQ-GOV-016, D8326-004)."
    check: review
  - id: RFC-6
    rule: "Keep exact EARS wording in requirement rows and write all other new RFC prose in plain, positive phrasing (D7141-125)."
    check: review
  - id: RFC-7
    rule: "Commit newly adopted D* rows in docs/decisions.md before review (keeping docs/design-principles.md standalone, D2ffd-002), converge rfc-reviewer to 0 OBJ/COR/unresolved feedback persisting reports under docs/engineering/reviews/rfcs/ per RRR-TEMPLATE.md (validated via check:review and audit:reviews), and record the 14-field ## RFC review block (with REPORT:) or mechanical exemption (D8326-016, D8efc-002, D1062-001, REQ-GOV-021 to 025, 030 to 034)."
    check: REQ-GOV-025
  - id: RFC-8
    rule: "Tag each requirement [example] or [property], add [environment] for external subjects (RFC-0000, Proof tags), and pair each new or amended failure clause with a concrete negative control in -test-plan.md or inline Test plan (REQ-GOV-029)."
    check: review
  - id: RFC-9
    rule: "Keep companion supplements under `docs/engineering/rfcs/<NNNN>-<slug>-<kind>.md` within the six closed kinds (`diagrams`, `examples`, `reference`, `rollout`, `history`, `test-plan`), listed under `## Supplements` with the three-line non-normative header, permanent H2 IDs (`FIG-`, `EX-`, `REF-`, `TC-`, or `## Versions` for `history`), zero `## Sources` H2 headings, and zero normative `REQ-*` tables (REQ-GOV-017 to 019, REQ-RDR-013, D8326-010, D8326-014); per-RFC held files follow REQ-GOV-035 and HELD-TEMPLATE.md: every amendment of the RFC, mechanical or not, applies and moves every pending row, a one- or two-word wording fix goes to the held queue instead of its own pull request, and a pull request names each row it adds on a Held added: line (D2f16-035)."
    check: review
---

# RFC writing

Read `rfcs/0000-rfc-process.md`, `rfcs/TEMPLATE.md`, `rfcs/README.md`,
`docs/engineering/rfc-summary.md`, `docs/engineering/active-decisions.md` and
`agents/prompts/rfc-writer.md` first; the generated `rfc-writer` agent holds
the prompt (`P12`, `P17`, `P19`, `P20`, `P25`; `D7141-003`, `041`, `056`,
`071`, `125`, `157`, `D40ff-008`, `D65ce-039`, `064`, `D8326-016`, `024`,
`D8efc-001`, `002`, `D2ffd-001`, `002`, `004`, `D1062-001`, `002`, `006`).
Follow [RFC-0021](../../rfcs/0021-developer-experience-and-releases.md#sources-standard)
(`REQ-DOC-001`–`012`, `D65ce-060`–`062`).

Use [RFC-0000](../../rfcs/0000-rfc-process.md#design) for replacements
(`D2432-001`, `D2ffd-001`),
[RFC-0040](../../rfcs/0040-governance-lifecycle.md#requirements) for
`governance:sync`, `check:refs` and `audit:refs`,
[RRR-TEMPLATE.md](../../docs/engineering/reviews/RRR-TEMPLATE.md) with
`check:review` and `audit:reviews` (`D8efc-002`), and
[RFC-0008](../../rfcs/0008-repository-build-release.md#traceability) for
`trace` (`REQ-BLD-037`–`042`). Keep RFCs inside `REQ-HRN-294` soft budgets
(`600k` `rfc-writer`, `360k` `code-agent`, `D8326-003`, `D2f16-048`), move
bulky non-normative text to `docs/engineering/rfcs/<NNNN>-<slug>-<kind>.md`
(`D8326-004`) and slice via `npm run rfc`
([RFC-0036](../../rfcs/0036-rfc-reader.md), `D8326-005`).

- `RFC-1` (`review`): Give changed Accepted rows fresh IDs; prefix old cells
  `Superseded by` + direct successors. Retain ID (log in `Versions:`) only for
  `[environment]`-only retags (`D65ce-064`) or non-behavioral legacy
  RFI/superseded-ID cleanups (`D1062-001`).
- `RFC-2` (`REQ-BLD-039`), `RFC-3` (`REQ-BLD-038`): Pick unique IDs in the
  RFC's reserved range in `rfcs/README.md`.
- `RFC-4` (`REQ-GOV-077`): Keep strict YAML frontmatter (`REQ-GOV-060`), sole
  `# RFC-<NNNN>: <title>`, `Versions:` and `## Summary`; keep descriptions
  `<= 250` chars and tighten source text when a soft
  [summary cap](../../rfcs/0040-governance-lifecycle.md#requirements)
  overflows (`REQ-GOV-077`, `D2ffd-004`, `D2f16-048`).
- `RFC-5` (`review`): Name mission/changes in `Versions:`; keep `<= 3` inline
  entries, archiving older verbatim in `-history.md` with one pointer
  (`REQ-GOV-016`, `D8326-004`).
- `RFC-6` (`review`): Exact EARS in tables, plain positive prose outside
  (`D7141-125`), pairing failures with owner, action and retest (`D40ff-008`,
  `REQ-GOV-020`).
- `RFC-7` (`REQ-GOV-025`): Commit new `D*` rows in `docs/decisions.md`
  pre-review (`REQ-GOV-034`, standalone principles `D2ffd-002`); converge
  `rfc-reviewer` to 0 `OBJ`/`COR`/unresolved feedback (deadlock ->
  `## Unresolved questions` + RFI), persist reports in
  `docs/engineering/reviews/rfcs/` per `RRR-TEMPLATE.md` (`check:review`,
  `audit:reviews`), record 14-field `## RFC review` (`REPORT:`) or exemption
  (`D8326-016`, `D8efc-002`, `REQ-GOV-021`–`025`, `030`–`034`). Permanent IDs
  only (`P25`, `D8326-024`).
- `RFC-8` (`review`): Tag `[example]`/`[property]` + `[environment]` for
  external subjects (`D65ce-039`,
  [proof tags](../../rfcs/0000-rfc-process.md#proof-tags)) and pair new/amended
  failures with negative controls in `-test-plan.md` or inline `## Test plan`
  (`REQ-GOV-029`, `D1062-006`). `npm run features:check` validates passing
  features (`REQ-BLD-049`, `138`, `139`, `201`). Create,
  extend, supersede and retire features per `REQ-GOV-028`; promote per
  `REQ-GOV-053`.
- `RFC-9` (`review`): Keep `docs/engineering/rfcs/<NNNN>-<slug>-<kind>.md` in
  the six kinds (`diagrams`, `examples`, `reference`, `rollout`, `history`,
  `test-plan`), listed in `## Supplements` with 3-line headers, permanent H2s
  (`FIG-`, `EX-`, `REF-`, `TC-`, `## Versions`), zero `## Sources` H2 and zero
  normative `REQ-*` tables (`REQ-GOV-017`–`019`, `REQ-RDR-013`, `D8326-010`,
  `014`; [supplements](../../rfcs/0000-rfc-process.md#companion-supplements-and-version-history)).
  Any amendment applies all pending held rows; queue 1–2-word fixes
  (`REQ-GOV-035`).
