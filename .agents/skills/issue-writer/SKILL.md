---
name: issue-writer
target-version: v0.0
description: "Use when drafting, validating, updating or filing viewsesh GitHub issues with native metadata, anti-pattern checks and check:issue under RFC-0041 and RFC-0042."
---

# Issue authoring and filing

Canonical workflow for drafting, validating, and publishing viewsesh GitHub
issues under [RFC-0041](../../../rfcs/0041-github-issue-governance.md)
(`REQ-ISS-018`, `D2ffd-006`) and
[RFC-0042](../../../rfcs/0042-hook-issue-preflight.md), paired with
[agents/profiles/issue-writer.md](../../../agents/profiles/issue-writer.md)
(context profile) and
[agents/prompts/issue-writer.md](../../../agents/prompts/issue-writer.md)
(role duties). Read
[0041-github-issue-governance-reference.md](../../../docs/engineering/rfcs/0041-github-issue-governance-reference.md)
as the single source for `Task` layout (`REF-0041-03`), automated alerts
(`REF-0041-04`), and lint rules (`REF-0041-05`) without duplicating its tables
(`P17`).

## Tool duties

Use your file-read tool (such as `read_file` or `Read`) to inspect governing
specs, file-write and edit tools (`write_file`/`edit_file` or `Write`/`Edit`)
strictly inside your session scratch directory (`REQ-HRN-187`) to stage draft
bodies, and your shell tool (`run_command` or `Bash`) to run
`npm run check:issue`, `gh issue`, and `npm run issue:view`. Keep tracked
repository files unchanged while authoring issues and route all GitHub
mutations through single-command `gh` invocations rather than GitHub MCP
issue-write tools (`REQ-HOK-606`).

## Six-step workflow

1. **Establish permanent identifiers (`D8326-024`, `P25`).** Resolve open design
   questions in session before filing (standalone `--label rfi` issues are
   retired) and verify every `#<n>`, `RFC-NNNN`, `REQ-*`, `F-*`, `D<sid4>-<nnn>`,
   and canonical repository path you cite.
2. **Draft in scratch from `REF-0041-03`.** Write the Markdown body file in the
   session scratch directory with line 1 `Condensed:` (`1` to `3` sentences,
   target `<= 280` chars, hard cap `360` chars), a hold blockquote after
   `Condensed:` (paired with native `--blocked-by`) when labelled `quarantined`
   or `superseded`, `## Problem`, conditional `## Scope` (required for
   `--label rfc`, `--parent` child, or parent with sub-issues),
   `## Specifications and features`, `## Definition of done` (at least one
   `- [ ]` checkbox on create; cited `#<pr>` or commit SHA on any `- [x]`
   item), and trailing `Agent-Session: <full-session-id>` (see `REF-0041-04`
   and `REF-0041-05` for CLI `Bug`/`Feature` or alert bodies). State
   non-default proof bars inline (`[property]`, `[environment]`, cross-OS or
   five-harness scope, or maintainer-only checks) and omit routine `AGENTS.md`
   boilerplate criteria.
3. **Check anti-patterns and invariants (`ISS-1` to `ISS-5`).** Confirm the
   title and body omit `"No due date"` or mission footers, unapproved due-date
   lines (`D65ce-048`), banned headings (`## Implementation plan`, `## Steps`,
   `## Governance gate`, `## Open questions`, `## Status update`, and other
   headings in
   [EX-0041-03](../../../docs/engineering/rfcs/0041-github-issue-governance-examples.md#ex-0041-03)),
   session shorthand, uncaveated `Proposed`/`Superseded`/`Rejected` RFCs or
   quarantined `357-*.csv` links, prose dependency lines, and `P11` leaks
   (private emails, home paths, tokens, unmarked transcripts, or control and
   bidi characters).
4. **Validate offline with `npm run check:issue`.** Run
   `npm run check:issue --` with `--mode create`, `--type <Task|Bug|Feature>`,
   `--milestone <v0.0|v0.1|v0.2>`, `--title "<area>: <summary>"`,
   `--body-file <scratch-file>`, `--require-agent-session`, and any matching
   `--label`, `--blocked-by`, `--blocking`, `--parent`, or `--has-sub-issues`
   flags (or `--mode edit` / `--mode edit-title` with `--issue-number <n>` for
   updates) until it exits `0`, repairing every finding before touching GitHub.
5. **File via `gh issue create --body-file` with native metadata.** Run a
   single `gh issue create --body-file <scratch-file>` command carrying
   `--type`, `--milestone`, `--title`, native `--blocked-by`, `--blocking`,
   `--parent`, and managed `--label` flags. For updates, run single-target
   `gh issue edit <n> --body-file <scratch-file>` (or title/metadata-only
   `gh issue edit <n>` when the body stays unchanged) with native
   `--add-blocked-by`, `--add-blocking`, `--parent`, `--add-sub-issue`, and
   `--add-label` flags, logging scope changes in a brief follow-up comment.
6. **Verify live rendering with `npm run issue:view`.** Run
   `npm run issue:view -- <n>` (add `--json` for structured output) to confirm
   the published title, type, milestone, labels, body, and native dependency
   edges match intent.

## Completion criteria

- `npm run check:issue -- ...` exits `0` before filing or updating (using the
  scratch `--body-file` for body writes).
- `gh issue create --body-file` (or `gh issue edit`) completes cleanly with
  native metadata and dependency flags intact (gated by `issue-preflight` where
  active and `.github/workflows/issues.yml` on GitHub).
- `npm run issue:view -- <n>` confirms clean live rendering.
