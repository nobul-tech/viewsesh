# RFC-NNNN: Title

- Status: Proposed
- Created: YYYY-MM-DD
- Authors:
- Supersedes:
- Superseded by:

## Summary

One paragraph: what changes and why.

## Motivation

The problem, with evidence. Link the decisions it builds on
([docs/decisions.md](../docs/decisions.md)).

## Requirements

EARS patterns and area codes: [RFC-0000](0000-rfc-process.md#requirements).

Each requirement states, where applicable: invariants, what must not happen,
edge cases, tie-breaking and error handling. Tag it `[example]` or
`[property]`, and add `[environment]` beside that tag when its subject runs
outside the test process; each tag names the kind of test that proves it
([RFC-0000, "Proof tags"](0000-rfc-process.md#proof-tags)).

| ID | Requirement (EARS) |
| --- | --- |
| REQ-AREA-001 | When ..., viewsesh shall ... [example] |

## Design

How it works. Only what a reviewer needs to judge the requirements.

## Alternatives

Options rejected, one line each with the reason.

## Security and privacy

Effects on untrusted input, stored data, provenance and network use.

## Test plan

Which test layers prove which requirements (see
[test strategy](../docs/engineering/agentic-development.md#d-test-strategy-tests-are-the-oracle)).

## Unresolved questions

Each with a suggested answer.

## Sources

End with an entry for each source cited as `(S<n>)`. Assign IDs unique
within the RFC. Use the fields for each source type and follow the quote,
permalink and public archive rules in
[RFC-0021](0021-developer-experience-and-releases.md#sources-standard).
