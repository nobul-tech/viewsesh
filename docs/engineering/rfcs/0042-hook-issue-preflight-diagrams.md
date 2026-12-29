# RFC-0042 Diagrams: Hook — issue-preflight

- Supplement to: [RFC-0042](../../../rfcs/0042-hook-issue-preflight.md)
- Normative status: Non-normative reference (requirements live exclusively in
  RFC-0042)

## FIG-0042-01

Command interception, repo-scope precedence, flag routing, `readFileBounded`
safety, bounded denial formatting, five-step pre-emission validation and daily
compliance logging flow (`REQ-HOK-600` to `604`, `608`, `609`).

```text
  PreToolUse / beforeShellExecution / OpenCode plugin payload (<= 1 MiB stdin)
                              |
          normalize harness input (REQ-HOK-605; codex.ts isolated)
          empty stdin -> allow | bad/oversized JSON -> warn-allow
                              |
       quote-aware non-executing tokenizer (<= 64 KiB cmd, REQ-HOK-600)
       (unwrap env/command/exec/VAR=VAL; track literal cd/Set-Location; deny
        non-cd compound chains, redirections, subshells, <(...)/>(...))
                              |
        +---------------------+---------------------+-----------------+
        |                                           |                 |
  non-mutating / --help (bare|=true,           ambiguous / $VAR /  gh issue create|new|edit
  flag before --) OR verified foreign          conflicting -R/URL  targeting viewsesh
        |                                           |                 |
        v                                           v         +-------+--------+-----------+
   [ALLOW (0)]                                 [DENY]         |                |           |
   (ZERO log write per                         (ambiguous) create / new   edit (body)  edit (title
    D65ce-071 / D8326-015)                                    |           (1 target;   or meta)
                                                              v            deny >1)        |
                                                    check flags (601)          |   positional
                                                    accept Task|Bug|Feature    |   {<n>|<url>};
                                                    deny --body/-b/gh -F -/    |   deny rfi,
                                                    --attach/--web/--editor/   |   remove-*,
                                                    --template/--recover/rfi   |   self-edges,
                                                              |                |   repeat flags
                                                              +-------+--------+           |
                                                                      v                    |
                                            matchCredentialPath (raw+parent+join)          |
                                            + Win device stems + readFileBounded (256 KiB) |
                                                                      |                    |
                                                                      v                    |
                                            process.execPath -> issue-lint.ts --json       |
                                            (--body-file - stdin, GIT_*/tokens off, 10 s)  |
                                                                      |                    |
                                            +-------------------------+-----------+--------+
                                            |                         |           |
                                         exit 0                    exit 1|2    exit 3 / crash /
                                         (pass)             full wire payload  10 s timeout
                                            |               <= 7,168 B (Cursor    |
                                            |               user_msg <= 200 B)    |
                                            v                         v           v
                                         [ALLOW]                   [DENY]    [WARN-ALLOW ->
                                                                             issues.yml]
                                            |                         |           |
                                            +-------------------------+-----------+
                                                                      v
                                  5-step inline pre-emission validator (REQ-HOK-608)
                                  (UTF-8/LF+tab/no CR-C0-C1-24 REQ-HRN-108 bidi,
                                   schema JSON, <= 8,192 B, P11, refs+<body-file>)
                                  fail live -> withhold + static fail-open Warn-allow
                                                                      |
                                                                      v
                                  append JSONL (POSIX 0700/0600 O_NOFOLLOW; Win32 lstat+ACL)
                                  to viewsesh hook checkout <git-common-dir>/viewsesh/
                                  issue-preflight/issue-preflight-YYYY-MM-DD.jsonl
                                  (16/128 MiB overflow prune+skip, 30d unlink, REQ-HOK-609)
```

## FIG-0042-02

Five-harness shared core, `#425` core and `#431` completion adapters,
`agents:sync` vs `harness-hooks.ts` validation and GitHub MCP single-path deny
architecture (`REQ-HOK-605`, `606`, `607`).

```text
+----------------------------------------------------------------------------+
| Five v0.0 harness surfaces (CLI/TUI & Desktop qualified separately)        |
+---------------+---------------+---------------+---------------+------------+
| Claude Code   | Cursor 2.x    | Antigravity   | Codex         | OpenCode   |
| Bash|PS       | run_terminal  | run_command   | codex.ts      | #425 core: |
| (harness-     | + beforeShell | + call_mcp_*  | (agents:sync; | opencode   |
|  hooks.ts)    | + cli.json    | (agents:sync  |  cred first,  | jsonc deny |
| + settings    |   Mcp deny    |  + checkAgy;  |  isolated     | #431 full: |
|   MCP deny    | (D65ce-053    |  empty "" ok, |  try/catch)   | TS plugin  |
|               |  SHA-256 gap) |  REQ-HRN-287) |               |            |
+-------+-------+-------+-------+-------+-------+-------+-------+-----+------+
        |               |               |               |             |
        +---------------+---------------+---------------+-------------+
                                |
          +---------------------+---------------------+
          |                                           |
          v                                           v
+-----------------------------------+   +-----------------------------------+
| Shared pure TypeScript core       |   | Single-path MCP deny rules        |
| tools/agent-hooks/src/            |   | Deny: create_issue, update_issue  |
|   issue-preflight/                |   | Allow: get/list/search_issues     |
|   evaluateIssuePreflight()        |   | Prereq: narrow BOTH schema.ts AND |
| -> process.execPath issue-lint.ts |   | harness-permissions.ts (4-tool)   |
+-----------------------------------+   +-----------------------------------+
```
