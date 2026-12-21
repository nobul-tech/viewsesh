# RFC-0031 diagrams

- Status: Informative diagrams for
  [RFC-0031](../../../rfcs/0031-hook-lint-on-edit.md) (`Proposed`)
- Created: 2026-12-21
- Authors: mission Mb34e-004-format-lint-hooks for
  M8326-005-hook-specifications (Antigravity), adopting `D8326-004`

ASCII dispatch and concurrency figures separated from RFC-0031 (`FIG-0031-01`
and `FIG-0031-02`).

## FIG-0031-01

Read-only lint dispatch, finding sanitization and native result-preserving
delivery flow for `lint-on-edit` (`REQ-HOK-350` to `356`).

```text
  Harness PostToolUse / afterFileEdit event (raw stdin JSON)
                            |
                            v
      Thin shim: lint-on-edit-{cc,ag,cu,cd}.ts (--harness <id>)
                            |
                            v
       Parse JSON object & check cursor_version on --harness claude
             |                                      |
      [invalid/non-obj]                     [claude + cursor_version]
             |                                      |
             v                                      v
    Sanitized stderr,                      Exit 0, empty stdout
    compliance log, exit 0                 (REQ-HRN-025 step-aside)
                            |
                            v
          Check tool execution status & resolve path aliases (#355)
             |                                      |
   [failed/missing/conflict]                 [single valid path]
             |                                      |
             v                                      v
     Exit 0 (stderr on                     Check repo bounds & file type
     malformed/conflict)                            |
                                   +----------------+----------------+
                                   |                |                |
                          [outside/missing/    [Biome-eligible]   [.md outside
                           excluded]                |             md ignores]
                                   |                v                |
                                   v         biome lint              v
                           Exit 0, empty     --max-diagnostics=20  markdownlint-cli2
                                                    |              (+ instruction-lint
                                                    |               on agent-facing .md)
                                                    +--------+-------+
                                                             |
                                                             v
                                              Sanitize paths/emails (REQ-HRN-044)
                                              & cap at 20 lines
                                                             |
                                              +--------------+--------------+
                                              |                             |
                                        [0 findings]                 [>=1 findings]
                                              |                             |
                                              v                             v
                                      Exit 0, empty stdout     Format per-harness JSON:
                                      + compliance log         - CC: hookSpecificOutput
                                                                     .additionalContext
                                                               - CU: additional_context
                                                               - AG: overwriteResult
                                                                     (orig result + notes)
                                                               - CD: additionalContext
                                                                            |
                                                                            v
                                                               Pre-emission validation
                                                               (REQ-HEN-018) -> stdout
                                                               + compliance log, exit 0
```

## FIG-0031-02

Order-independent concurrent execution of `format-on-edit` (`RFC-0030`) and
`lint-on-edit` (`RFC-0031`) on the same edit event (`D2432-006`, `REQ-HOK-358`).

```text
                  Successful file edit on src/example.ts
                                    |
                     +--------------+--------------+
                     |                             |
                     v                             v
        Case A: 0030 completes first    Case B: 0031 completes first
        ----------------------------    ----------------------------
        1. format-on-edit writes        1. lint-on-edit reads edited
           formatted bytes to disk         revision (read-only) and
           (empty stdout)                  emits sanitized lint notes
        2. lint-on-edit reads           2. format-on-edit writes
           formatted bytes (read-only)     formatted bytes to disk
           and emits lint notes            (empty stdout)
                     |                             |
                     +--------------+--------------+
                                    |
                                    v
        Invariants held in both orders and during overlap:
          - lint-on-edit writes zero bytes to the working tree
          - format-on-edit emits zero lint diagnostics or reminders
          - native tool result stays intact on every harness
          - no lockfile, ordering assumption, or shared mutable state
```
