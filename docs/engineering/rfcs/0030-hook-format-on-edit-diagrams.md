# RFC-0030 diagrams

- Status: Informative diagrams for
  [RFC-0030](../../../rfcs/0030-hook-format-on-edit.md) (`Proposed`)
- Created: 2026-12-21
- Authors: mission Mb34e-004-format-lint-hooks for
  M8326-005-hook-specifications (Antigravity), adopting `D8326-004`

ASCII execution and migration figures separated from RFC-0030 (`FIG-0030-01`
and `FIG-0030-02`).

## FIG-0030-01

Target resolution, eligibility filtering and Biome formatting flow for
`format-on-edit` across all four harnesses (`REQ-HOK-300` to `306`).

```text
  Harness PostToolUse / afterFileEdit event (raw stdin JSON)
                            |
                            v
     Thin shim: format-on-edit-{cc,ag,cu,cd}.ts (--harness <id>)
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
          Check tool execution status (failed/aborted?)
             |                                      |
          [failed]                             [succeeded]
             |                                      |
             v                                      v
      Exit 0, no write              Resolve path aliases (#355):
                                    filePath / file_path / path /
                                    toolCall.args.{Path,path,file_path} /
                                    tool_input.{file_path,path} /
                                    toolInput.{file_path,path}
                                                    |
                                     +--------------+--------------+
                                     |                             |
                           [missing or conflict]           [single path]
                                     |                             |
                                     v                             v
                           Exit 0, no write              Resolve abs path
                           (stderr on conflict)          against repo root
                                                                   |
                                                    +--------------+--------------+
                                                    |                             |
                                          [outside repo, missing,         [Biome-eligible
                                           .md, or Biome-excluded]         inside repo]
                                                    |                             |
                                                    v                             v
                                            Exit 0, no write        Run pinned Biome:
                                                                    biome format --write
                                                                    --config-path=biome.jsonc
                                                                    <single-file>
                                                                                  |
                                                                   +--------------+--------------+
                                                                   |                             |
                                                             [Biome error/                  [formatted]
                                                              missing/timeout]                   |
                                                                   |                             v
                                                                   v                    Pre-emission check
                                                           Sanitized stderr             (REQ-HEN-018) ->
                                                           + compliance log             empty stdout / {}
                                                           (fail open, exit 0)          + compliance log
```

## FIG-0030-02

Decomposition of legacy monolithic `tools/agent-hooks/src/format-on-edit.ts`
into three single-purpose post-edit hooks (`D2432-006`, `P23`, `REQ-HOK-309`).

```text
  Legacy monolithic hook (retires after REQ-HEN-021 verification)
  +-------------------------------------------------------------+
  | tools/agent-hooks/src/format-on-edit.ts                     |
  |   1. Biome format --write                                   |
  |   2. Biome lint + markdownlint-cli2 diagnostics             |
  |   3. docs/decisions.md <-> docs/design-principles.md notice |
  +-------------------------------------------------------------+
                                 |
                    Phase 8 split (D2432-006, P23)
                                 |
          +----------------------+----------------------+
          |                      |                      |
          v                      v                      v
  +---------------+      +---------------+      +-----------------------+
  | RFC-0030      |      | RFC-0031      |      | RFC-0032              |
  | format-on-edit|      | lint-on-edit  |      | decision-consistency  |
  | REQ-HOK-300+  |      | REQ-HOK-350+  |      | REQ-HOK-400+          |
  +---------------+      +---------------+      +-----------------------+
  | Mutates single|      | Read-only     |      | Read-only reminder    |
  | Biome-eligible|      | Biome & .md   |      | on decisions.md /     |
  | file only     |      | diagnostics   |      | design-principles.md  |
  +---------------+      +---------------+      +-----------------------+
          |                      |                      |
          +----------------------+----------------------+
                                 |
                                 v
      Concurrent post-edit dispatch (no relative order assumed)
```
