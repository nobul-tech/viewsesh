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
edge cases, tie-breaking and error handling. Tag it `[property]` (proved by
a property-based test over generated inputs) or `[example]` (proved by
named example cases), and add `[environment]` beside that tag when its
subject runs outside the test process, proved by a test that runs it where
it really runs ([proof tags](0000-rfc-process.md#proof-tags)).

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
