# RFC-0000: RFC-lite process

- Status: Accepted
- Created: 2026-12-08
- Authors: session commander 7141 (Claude Code), for the maintainer

## Summary

Non-trivial changes start as a short RFC: a numbered Markdown file in
`rfcs/` that states testable requirements before any code is written.

## When an RFC is needed

| Needed | Not needed |
|--------|------------|
| New feature or harness adapter | Bug fix with a regression test |
| Change to the data model, export format, hashing or provenance | Refactor with no behaviour change |
| New dependency in `packages/` or `apps/` | Documentation |
| Change to the agent harness (`agents/`, hooks) | Dependency patch updates |

## Lifecycle

| Status | Meaning |
|--------|---------|
| Proposed | Open for review in a PR |
| Accepted | Merged; requirements are binding; features added to `docs/features.json` |
| Implemented | Every requirement has a passing test |
| Rejected | Closed with the reason recorded in the RFC |
| Superseded | Replaced by the RFC named in its header |

An accepted RFC changes only through a new RFC or a status update.

## Requirements

Each requirement has an ID `REQ-<AREA>-<NNN>` and one sentence in an
[EARS](https://alistairmavin.com/ears/) pattern:

| Pattern | Form |
|---------|------|
| Ubiquitous | The `<system>` shall `<response>`. |
| Event | When `<trigger>`, the `<system>` shall `<response>`. |
| State | While `<state>`, the `<system>` shall `<response>`. |
| Unwanted | If `<condition>`, then the `<system>` shall `<response>`. |
| Optional | Where `<feature>`, the `<system>` shall `<response>`. |

Areas: `ING` ingest, `STO` store, `DED` dedup, `PRV` provenance, `EXP`
export, `UI`, `CLI`, `SEC` security, `HRN` agent harness, `DOC` docs.

While an RFC is Proposed, its IDs may change. Once it is Accepted, IDs are
never reused or renumbered: a changed requirement gets a new ID and the old
one is marked superseded. Reserved ID ranges are listed in
[README.md](README.md).

## Traceability

Test names start with the requirement ID they prove:

```ts
it('REQ-DED-001 adds nothing when identical bytes are ingested again', ...)
```

`npm run trace` writes `docs/traceability.md` and fails when an accepted
requirement has no test.

## Writing and review

1. Copy [TEMPLATE.md](TEMPLATE.md) to `NNNN-<slug>.md` with the next free
   number, and add it to [README.md](README.md).
2. Open a PR labelled `rfc`. An independent reviewer posts a verdict.
3. Merging the PR accepts the RFC (D7141-016).
