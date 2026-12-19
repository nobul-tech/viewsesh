# RFC-0036: Reading RFCs without the change log

- Status: Proposed
- Created: 2026-12-19
- Authors: mission 0471-rfc-reader
- Supersedes:
- Superseded by:

Versions:

- v1.0 (2026-12-19, mission 0471-rfc-reader) specifies the local reader.

## Summary

Read an RFC with a short header and the original text from Summary onward.
Retrieve the original header or the complete file on demand.

## Motivation

RFC-0008 has 791 lines before Summary (S1). Readers working on a requirement
can save that space while keeping its wording, dependencies and proof tags.
Use the full file when the assignment requires it, including for adoption
history and precedence ([D2432-001 and D2432-003](../docs/decisions.md)).

## Requirements

| ID | Requirement (EARS) |
| --- | --- |
| REQ-RDR-001 | When given a numbered RFC, the reader shall print its title, status, populated supersession fields, latest listed version and a header recovery hint with the original Summary line number, followed by every byte from the Summary heading to EOF. [example] [environment] |
| REQ-RDR-002 | When given `--header` or `--full`, the reader shall print the exact bytes before Summary or the entire source respectively. [example] [environment] |
| REQ-RDR-003 | If the reader cannot recognize the header safely, then it shall return the entire file for the default view and report the fallback on stderr. [example] [environment] |
| REQ-RDR-004 | If arguments are invalid, a file is missing, ambiguous or unreadable, or a requested header boundary is missing, then the reader shall exit nonzero with empty stdout and recovery guidance on stderr. [example] [environment] |
| REQ-RDR-005 | When a downstream reader closes the pipe early and a write to stdout returns `EPIPE`, the reader shall exit zero without reporting the pipe error. [example] [environment] |

## Design

Run `npm run --silent rfc -- 8` from the repository root. Accept one to
four digits with an optional `RFC-` prefix and one optional mode flag.
Resolve the padded number to one regular `NNNN-*.md` in `rfcs/`.
Use `--help` for syntax. Successful reads exit zero. Treat a closed pipe
as a request to stop, so readers can pipe output to `head`.

The header ends just before the first level-two heading, which must be
exactly `## Summary`. Only `--header` requires this boundary to succeed.
Preserve line endings and the final newline state.

The default view shortens recognized headers (REQ-RDR-001). Recognize
the template fields and the Versions list, including wrapped authors,
omitted supersession fields (RFC-0000) and parenthetical introductions
(RFC-0001 and RFC-0002). Keep the title, status and populated supersession
lines verbatim. Show the first version number in the list and point to
`--header`. Unfamiliar fields, stray prose or missing structure trigger
the fallback in REQ-RDR-003.

## Alternatives

A generated synopsis helps select RFCs but loses the original wording.
Moving history to separate files would change the sources and their links.

## Security and privacy

Read local RFCs by number. Keep source files and reading receipts unchanged.

## Test plan

Run the CLI and compare each RFC's compact body with the source from
Summary onward (REQ-RDR-001). Check the header and full views against
the corresponding source bytes (REQ-RDR-002). Use temporary RFCs for
boundary cases, supersession fields, line endings, fallback (REQ-RDR-003)
and errors (REQ-RDR-004). Close a pipe during a large read and check
the exit status and stderr (REQ-RDR-005).

## Unresolved questions

None.

## Sources

- S1: `rfcs/0008-repository-build-release.md` at `257a7795`.
