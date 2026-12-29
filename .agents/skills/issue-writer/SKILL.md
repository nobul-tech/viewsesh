---
name: issue-writer
target-version: v0.0
description: "Use when drafting, validating, updating or filing viewsesh GitHub issues with native metadata, anti-pattern checks and check:issue under RFC-0041 and RFC-0042."
---

# Issue authoring and filing

Canonical workflow for authoring, validating, and publishing viewsesh GitHub
issues (`REQ-ISS-016`, `D2ffd-006`), paired with
[issue-writer.md](../../../agents/profiles/issue-writer.md) (required context)
and [issue-writer.md](../../../agents/prompts/issue-writer.md) (role duties).
Read [0041-github-issue-governance-reference.md](../../../docs/engineering/rfcs/0041-github-issue-governance-reference.md)
as the single canonical source for `Task` layout (`REF-0041-03`), automated
alerts (`REF-0041-04`), and lint rules (`REF-0041-05`) rather than copying its
tables here (`P17`).

## Tool duties

Use `read_file` to inspect governing specs, `write_file` and `edit_file` to
stage draft bodies strictly inside your session scratch directory, and
`run_command` to execute `npm run check:issue`, `gh issue`, and
`npm run issue:view`. Keep tracked repository files unchanged while authoring
issues and route all GitHub mutations through single-command `gh` invocations
rather than GitHub MCP issue-write tools (`REQ-HOK-606`).

## Six-step workflow

1. **Establish permanent identifiers (`D8326-024`, `P25`).** Resolve open design
   questions in session before filing (standalone `--label rfi` issues are
   retired) and verify every `#<n>`, `RFC-NNNN`, `REQ-*`, `F-*`, `D<sid4>-<nnn>`,
   and canonical repository path you plan to cite.
2. **Draft in scratch from `REF-0041-03`.** Write the Markdown body file in the
   session scratch directory with line 1 `Condensed:` (`1` to `3` sentences,
   target `<= 280` chars, hard cap `360` chars), `## Problem`, conditional
   `## Scope` (for `--label rfc`, `--parent` child, or parent with sub-issues),
   `## Specifications and features`, `## Definition of done`, and trailing
   `Agent-Session: <full-session-id>`. State non-default proof bars inline
   (`[property]`, `[environment]`, cross-OS or five-harness scope, or
   maintainer-only checks) and omit routine `AGENTS.md` boilerplate criteria.
3. **Check anti-patterns (`ISS-1` to `ISS-5`).** Confirm the title and body
   omit `"No due date"` or mission footers, execution-plan headings
   (`## Implementation plan`, `## Steps`, `## Governance gate`), session
   shorthand, uncaveated `Proposed`/`Superseded`/`Rejected` RFCs or quarantined
   `357-*.csv` links, prose dependency lines, and any `P11` private emails,
   home paths, tokens, or control characters.
4. **Validate offline with `npm run check:issue`.** Run `npm run check:issue`
   with `--mode create`, `--type Task`, `--milestone <v0.0|v0.1|v0.2>`,
   `--title "<area>: <summary>"`, `--body-file <scratch-file>`, and
   `--require-agent-session` (or `--mode edit` / `--mode edit-title` for
   updates) until it exits `0`, repairing every finding before touching GitHub.
5. **File via `gh issue create --body-file` with native metadata.** Run a
   single `gh issue create --body-file <scratch-file>` command with `--type`,
   `--milestone`, `--title`, native `--blocked-by`, `--blocking`, `--parent`,
   and managed `--label` flags (or single-target
   `gh issue edit <n> --body-file <scratch-file>` for updates, logging scope
   changes in a brief follow-up comment).
6. **Verify live rendering with `npm run issue:view`.** Run
   `npm run issue:view -- <n>` (or `--json`) to confirm the published title,
   body, labels, milestone, and native dependency edges match intent.

## Completion criteria

- `npm run check:issue` exits `0` on the scratch `--body-file` before filing.
- `gh issue create --body-file` (or `gh issue edit --body-file`) completes
  through `issue-preflight` with native dependency flags intact.
- `npm run issue:view -- <n>` confirms clean live rendering.
