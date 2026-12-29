---
rfc: "NNNN"
status: Proposed
created: "YYYY-MM-DD"
version: "1.0"
target:
  - v0.1
description: "One-line plain-text summary (10 to 250 chars, zero links or angle brackets)."
authors:
  - "Mission and author"
requires:
  - "0000"
supersedes: []
superseded_by: []
---

# RFC-NNNN: Title

Versions:

- v1.0 (YYYY-MM-DD, mission name) states the first proposal and target.

## Summary

Use this template for a numbered RFC. Summarize the change and its
purpose in one paragraph.

Match the number, title and status in the [index](README.md). Follow
[Lifecycle](0000-rfc-process.md#lifecycle) for status and supersession,
adding `accepted_date` and `accepted_by` upon acceptance (`REQ-GOV-060`).
Keep the YAML frontmatter and header order for the Proposed
[reader](0036-rfc-reader.md) and
[governance compiler](0040-governance-lifecycle.md#design). Add each dated
version above earlier entries, naming the mission and changes; retain at
most three inline entries and archive older ones verbatim in
`docs/engineering/rfcs/<NNNN>-<slug>-history.md` with one trailing
`- Older versions (...):` pointer (`REQ-GOV-016`, `REQ-RDR-012`;
[RFC-0000](0000-rfc-process.md#companion-supplements-and-version-history)).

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

For [amendments](0000-rfc-process.md#amendments), maintain upward inline
links (`REQ-*` to `D*`, features to `REQ-*`, tests to `REQ-*`) per
[RFC-0040](0040-governance-lifecycle.md#requirements) (`REQ-GOV-052`),
regenerate derived indexes with `npm run governance:sync`, verify
references via `npm run check:refs`, and record decision rollout effects
per [RFC-0016](0016-change-delivery-lifecycle.md#decision-rollout).

## Alternatives

Evaluate Do Nothing alongside each rejected option, state concrete
drawbacks of the chosen design, and name an owner-bound reversal trigger
for material trade-offs.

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
when `## Sources` is absent). List each companion supplement under
`docs/engineering/rfcs/<NNNN>-<slug>-<kind>.md` and its H2 IDs. See
[RFC-0000](0000-rfc-process.md#companion-supplements-and-version-history)
for the six kinds, three-line non-normative header, permanent H2 ID
prefixes, omitted `## Sources` H2 and zero normative `REQ-*` tables
(`REQ-GOV-017` to `019`, `REQ-RDR-013`).

## Sources

Replace these instructions with entries for the `(S<n>)` citations.
Use unique IDs within the file and retain them across amendments. Follow
[RFC-0021](0021-developer-experience-and-releases.md#sources-standard)
for source fields, quotation limits, permalinks, indexing, private
evidence and public archives.
