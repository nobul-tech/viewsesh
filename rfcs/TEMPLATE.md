# RFC-NNNN: Title

- Status: Proposed
- Created: YYYY-MM-DD
- Authors: Mission and author
- Supersedes:
- Superseded by:

Versions:

- v1.0 (YYYY-MM-DD, mission name) states the first proposal and target.

## Summary

Use this template for a numbered RFC. Summarize the change and its
purpose in one paragraph.

Match the number, title and status in the [index](README.md). Follow
[Lifecycle](0000-rfc-process.md#lifecycle) for status and supersession.
Keep the header order for the [reader](0036-rfc-reader.md) and
[summary generator](0005-agent-harness.md#rfc-summary). Add each dated
version above earlier entries, naming the mission and changes, while keeping
at most the latest three inline entries and archiving older entries verbatim
in `docs/engineering/rfcs/<NNNN>-<slug>-history.md` with one trailing
`- Older versions (...):` archive pointer (`REQ-GOV-016`, `REQ-RDR-012`).

## Motivation

Describe the problem, evidence, scope and intended users. Cite the
governing [decisions](../docs/decisions.md).

## Requirements

Reserve [IDs](README.md#requirement-id-ranges). Replace the example with
one testable [EARS](0000-rfc-process.md#requirements) sentence per ID.
Give each planned change a target version. State applicable invariants,
prohibited outcomes, edge cases and tie-breaking rules. For each failure,
specify the recovery action or cite its exact rule.

End each requirement with `[example]` or `[property]`. Add `[environment]`
beside it for subjects outside the test process. See
[Proof tags](0000-rfc-process.md#proof-tags).

| ID | Requirement (EARS) | Target |
| --- | --- | --- |
| REQ-AREA-001 | When a reader selects a record, the viewer shall display its source line number. [example] | v0.1 |

## Design

Describe inputs, behavior and exceptions. Identify the diagnostic,
owner and retest for each failure.

For [amendments](0000-rfc-process.md#amendments), link replaced and
surviving obligations in the
[source records](0000-rfc-process.md#source-records) and trace their
[impact](0000-rfc-process.md#impact) through features to artifacts.

## Alternatives

Give each rejected option and its reason in one line.

## Security and privacy

Identify untrusted input, stored data, provenance and network effects.
Name the controls and residual risks.

## Test plan

Map each requirement ID to a feature, test tier, proof type, input,
expected outcome and negative control. Identify the actual environment
where applicable. Link open issues for missing proof. For verbose verification
catalogs, place the detailed table in
`docs/engineering/rfcs/<NNNN>-<slug>-test-plan.md` under permanent
`TC-<NNNN>-<NN>` headings and keep a concise pointer here to preserve the
`#test-plan` anchor (`D8326-010`, `REQ-GOV-017`, `REQ-GOV-018`).

## Unresolved questions

List each question as a `-` bullet, followed by its owner and suggested
resolution. Record remaining design blockers here and follow
[Writing and review](0000-rfc-process.md#writing-and-review).

## Supplements

Optional section placed immediately before `## Sources` (or at end of file
when `## Sources` is absent). Link each non-normative companion supplement in
`docs/engineering/rfcs/<NNNN>-<slug>-<kind>.md` (`diagrams`, `examples`,
`reference`, `rollout`, `history` or `test-plan`) and its permanent H2 IDs
(`FIG-`, `EX-`, `REF-`, `TC-<NNNN>-<NN>`, or `## Versions` for `history`).
Give every supplement the three-line non-normative header, omit `## Sources`
H2 (inheriting this RFC's `## Sources`), and keep normative `REQ-*` tables
exclusively in this RFC (`REQ-GOV-017` to `019`, `REQ-RDR-013`).

## Sources

Replace these instructions with entries for the `(S<n>)` citations.
Use unique IDs within the file and retain them across amendments. Follow
[RFC-0021](0021-developer-experience-and-releases.md#sources-standard)
for source fields, quotation limits, permalinks, indexing, private
evidence and public archives.
