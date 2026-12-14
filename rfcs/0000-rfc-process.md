# RFC-0000: RFC-lite process

- Status: Accepted
- Created: 2026-12-08
- Authors: session commander 7141 (Claude Code), for the maintainer; v1.1
  by mission 65ce-29-environment-proof-tag

Versions:

- v1.1 (2026-12-14, mission 65ce-29-environment-proof-tag; by pull
  request, D7141-056): D65ce-039 (the commander, RFI 65ce-19: "19) yes as
  suggested, decision"; recorded by mission 65ce-28) and
  [note 65ce-16](../docs/research/65ce-16-shipped-broken-harness.md), E2.
  Adds "Proof tags": the `[example]` and `[property]` tags the template
  already named and `[environment]` beside them for a requirement whose
  subject runs outside the test process, each with the test that proves
  it and that test's name (RFC-0008 REQ-BLD-137 to 139, 200 to 202). A
  retag keeps the requirement's ID ("Requirements", "Proof tags";
  D65ce-064, recorded by mission 65ce-28). Earlier changes to this RFC are
  RFC-0008's "Amendments to RFC-0000". Doc review 65ce-29-A-docrev:
  wording only.
- v1.0 (2026-12-08): first version, accepted by the session commander
  (D7141-076).

## Summary

Non-trivial changes start as a short RFC: a numbered Markdown file in
`rfcs/` that states testable requirements before any code is written.

## When an RFC is needed

| Needed | Not needed |
| --- | --- |
| New feature or harness adapter | Bug fix with a regression test |
| Change to the data model, export format, hashing or provenance | Refactor with no behaviour change |
| New dependency in `packages/` or `apps/` | Documentation |
| Change to the agent harness (`agents/`, hooks) | Dependency patch updates |

## Lifecycle

| Status | Meaning |
| --- | --- |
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
| --- | --- |
| Ubiquitous | The `<system>` shall `<response>`. |
| Event | When `<trigger>`, the `<system>` shall `<response>`. |
| State | While `<state>`, the `<system>` shall `<response>`. |
| Unwanted | If `<condition>`, then the `<system>` shall `<response>`. |
| Optional | Where `<feature>`, the `<system>` shall `<response>`. |

Areas: `ING` ingest, `STO` store, `DED` dedup, `PRV` provenance, `EXP`
export, `UI`, `CLI`, `SEC` security, `HRN` agent harness, `DOC` docs.

While an RFC is Proposed, its IDs may change. Once it is Accepted, IDs are
never reused or renumbered: a changed requirement gets a new ID and the old
one is marked superseded, while an `[environment]` retag keeps its ID
("Proof tags"). Reserved ID ranges are listed in [README.md](README.md).

## Proof tags

Each requirement row ends with the tags that name the kind of test proving
it ([template](TEMPLATE.md#requirements)). A test states its kind after its
leading requirement IDs (RFC-0008 REQ-BLD-137, 200):

| Tag | Proved by | Test name |
| --- | --- | --- |
| `[example]` | Named example cases | `<ID> <what it checks>` |
| `[property]` | A property-based test over generated inputs | `<ID> property: <what holds>` |
| `[environment]`, beside `[example]` or `[property]` | An environment test, which runs the code where it really runs: under launchd, as the real CLI binary, in a git hook's environment or as the packaged app | `<ID> environment: <where it runs>` |

Add `[environment]` when the requirement's subject runs outside the test
process: a scheduled job, a hook under a harness, a git hook, a call to
an external binary, a CI job or the packaged app. A test that swaps that
environment for a stand-in (a plist's text, an injected runner, a
temporary repository under the caller's variables) counts as an example
test, since its stand-in can pass while the real job fails
([note 65ce-16](../docs/research/65ce-16-shipped-broken-harness.md)).
Adding `[environment]` beside an Accepted requirement's tag keeps its ID,
and the RFC's version entry lists each requirement retagged (D65ce-064,
recorded by mission 65ce-28).

A property test and an environment test each also prove `[example]`, and
a row tagged `[property]` and `[environment]` needs one test of each
kind. A feature stays `passing` only while every requirement it lists has
those tests in the files the feature lists, which `npm run features:check`
checks (RFC-0008 REQ-BLD-138, 139, 201; P8).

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
