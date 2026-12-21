# RFC-0027 diagrams

- Status: Informative diagrams for
  [RFC-0027](../../../rfcs/0027-hook-credential-guard.md) (`Proposed`)
- Created: 2026-12-21
- Authors: mission Mb34e-002-dep-cred-hooks for M8326-005-hook-specifications
  (Antigravity), adopting `D8326-004`

ASCII decision and layering figures separated from RFC-0027 (`FIG-0027-01` and
`FIG-0027-02`).

## FIG-0027-01

`credential-guard` pre-tool evaluation and fail-closed error pipeline
(`REQ-SEC-164`, `REQ-HRN-274`, `REQ-HOK-150` to `REQ-HOK-153`).

```text
  PreToolUse stdin JSON --> credential-guard-<cc|ag|cu|cd>.ts
                                     |
                                     v
                     +-------------------------------+
                     | Top-level try/catch wrapper   |
                     | (fail-closed on any exception |
                     |  or missing import.meta.main) |
                     +---------------+---------------+
                                     |
                                     v
                        Normalize native tool event
                                     |
            +------------------------+------------------------+
            |                        |                        |
            v                        v                        v
     File / patch tool        Shell command tool       MCP tool call
     (read_file,              (run_command, Bash)      (call_mcp_tool,
      apply_patch)                   |                  mcp_.*, mcp__*)
            |                        v                        |
            |              Shell-aware tokenize               v
            |              (quotes, escapes,           Recursive scan
            |               key=value operands;        (nested JSON strings;
            |               zero execution)             max depth 32)
            +------------------------+------------------------+
                                     |
                                     v
                      Normalize each candidate path
                      (file://, cwd, home vars, realpathSync)
                                     |
                                     v
                      Match basename, suffix & home rules
                             |                  |
                          No match            Match
                             |                  |
                             v                  v
                     Native allow         Sanitized deny reason
                     (exit 0)             (rule label only; zero
                                           raw paths/emails/secrets)
                                                |
                                                v
                                      Pre-emission validation
                                      + sanitized compliance log
                                                |
                                                v
                                      Native deny response
                                      (Antigravity: exit 0 +
                                       {"decision":"deny",...})
```

## FIG-0027-02

Cross-harness credential protection layering and maintainer bypass isolation
(`D7141-064`, `D2882-026`, `D2882-032`, `REQ-HOK-154` to `REQ-HOK-156`).

```text
  +-------------------------------------------------------------------+
  | Layer 1: Native checked-in deny and ignore controls               |
  |   Claude Code : .claude/settings.json  permissions.deny (Read)    |
  |   Cursor      : .cursor/cli.json + .cursorignore                  |
  |   Codex       : .codex/rules/viewsesh.rules (preserved during     |
  |                 D2882-032 transition until verified replacement)  |
  |   Antigravity : optional user permissions.deny (no repo file)     |
  +---------------------------------+---------------------------------+
                                    |
                                    v
  +-------------------------------------------------------------------+
  | Layer 2: Shared credential-guard hook (tools/agent-hooks/)        |
  |   credential-guard-cc.ts  (Claude Code PreToolUse)                |
  |   credential-guard-ag.ts  (Antigravity PreToolUse; primary repo   |
  |                            control in .agents/hooks.json)         |
  |   credential-guard-cu.ts  (Cursor PreToolUse)                     |
  |   credential-guard-cd.ts  (Codex PreToolUse: Bash/patch/mcp__)    |
  +---------------------------------+---------------------------------+
                                    |
                                    v
  +-------------------------------------------------------------------+
  | Layer 3: Maintainer-only session bypass (manual, unscripted)      |
  |   Claude Code : claude --setting-sources user,local               |
  |   Cursor      : agent --disable-project-configs / .cursorignore   |
  |   Antigravity : "enabled": false on "viewsesh-credential-guard"   |
  |                 block ONLY ("viewsesh-harness" stays active)      |
  |   Codex       : explicit local session override by maintainer     |
  +-------------------------------------------------------------------+
```
