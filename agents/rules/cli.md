---
description: "Command-line interface, exit codes, stream discipline, and output escaping rules."
paths:
  - "packages/cli/**"
rfcs:
  - "rfcs/0001-architecture.md#Command line"
  - "rfcs/0013-application-files-and-logging.md#Requirements"
decisions: [D7141-040, D7141-112, D7141-118, D7141-154, D8326-002]
principles: [P4, P5, P10]
read-first: []
invariants:
  - id: CLI-1
    rule: "Return documented exit codes in the precedence order 0, 2, 3, 6, 5, 4, then 1 or 7 for every CLI command (REQ-CLI-004, REQ-CLI-014, REQ-CLI-021)."
    check: REQ-CLI-021
  - id: CLI-2
    rule: "Escape control, invisible, and bidirectional characters as REQ-UI-026 markers on terminals and JSON Unicode escapes in JSON output (REQ-CLI-005, REQ-CLI-023)."
    check: REQ-CLI-023
  - id: CLI-3
    rule: "Write command results exclusively to stdout and messages, progress, warnings, and errors exclusively to stderr (REQ-CLI-100, REQ-CLI-101)."
    check: REQ-CLI-100
  - id: CLI-4
    rule: "Keep plain-Node CLI execution compatible with the floor Node release pinned in .github/tool-pins.json (REQ-CLI-006, D7141-112)."
    check: REQ-CLI-006
  - id: CLI-5
    rule: "Refuse --raw when stdout is a terminal by exiting 2 with zero output (REQ-CLI-024, REQ-CLI-025)."
    check: REQ-CLI-024
  - id: CLI-6
    rule: "Compute identical platform directory roles as the desktop app without Electron imports (REQ-STO-004, REQ-PTH-007)."
    check: REQ-STO-004
---

# Command-line interface

Governing specs: `rfcs/0001-architecture.md` ("Command line",
`REQ-CLI-001` to `REQ-CLI-028`) and
`rfcs/0013-application-files-and-logging.md` ("Requirements",
`REQ-CLI-100` to `REQ-CLI-113`).

## Core orders

- Follow the exit-code table and precedence order
  `0, 2, 3, 6, 5, 4, then 1 or 7` across every command and keep `--help`
  exiting 0 (`CLI-1`, `REQ-CLI-011`, `REQ-CLI-028`).
- Keep stdout reserved for command results (including versioned JSON Lines
  on `--json`) and send diagnostics, progress, warnings (including
  unavailable-semantic search notices under `RFC-0012 REQ-SRC-357`,
  `D8326-002`), and errors to stderr (`CLI-3`, `REQ-CLI-003`, P5).
- Escape control, invisible, and bidirectional characters as `REQ-UI-026`
  markers on terminals and `\uXXXX` escapes in JSON, rejecting `--raw` on
  a terminal (`CLI-2`, `CLI-5`, P10).
- Resolve directory roles identically to the desktop app without Electron
  imports and run packaged commands through the fixed `viewsesh` launcher
  (`CLI-6`, `REQ-CLI-026`, D7141-040).
- Support `--quiet`, `-q`, `--debug`, and `--no-color` on every command,
  plus `--allow-synced` on commands that open a library, while staying
  compatible with the pinned floor Node version (`CLI-4`, `REQ-CLI-109`,
  `REQ-CLI-113`, D7141-112, D7141-154).
