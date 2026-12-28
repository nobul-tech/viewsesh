# RFC-0042 Diagrams: Hook — issue-preflight

- Supplement to: [RFC-0042](../../../rfcs/0042-hook-issue-preflight.md)
- Normative status: Non-normative reference (requirements live exclusively in
  RFC-0042)

## FIG-0042-01

Command interception, flag routing, `--body-file` safety, direct `node`
invocation, five-step pre-emission validation and compliance logging flow
(`REQ-HOK-600` to `604`, `608`, `609`).

```text
  PreToolUse / beforeShellExecution / OpenCode plugin payload
                              |
                normalize harness input (REQ-HOK-605)
                empty stdin -> allow | bad JSON -> warn-allow
                              |
              quote-aware non-executing tokenizer (REQ-HOK-600)
              (gh / gh.exe / env prefix / && || ; | \n / cd root)
                              |
        +---------------------+---------------------+
        |                                           |
  non-gh-issue OR                             gh issue create|new|edit
  foreign -R / non-viewsesh                   targeting nobul-tech/viewsesh
        |                                           |
        v                                 +---------+---------+-------------+
   [ALLOW (0)]                            |                   |             |
   (log foreign if -R)            create / new          edit (body-file)   edit (title-only
                                          |             or edit (forbidden) or metadata-only)
                                          v                   |             |
                              check flags (REQ-HOK-601)       |     validate title or
                              reject --body/-b/-F -/--web     |     reject --add-label rfi,
                              --editor/--template/--recover   |     --remove-milestone/type,
                              --label rfi / missing flags     |     self-blocking
                                          |                   |             |
                                          +---------+---------+             |
                                                    v                       |
                                      lstat --body-file (REQ-HOK-603)       |
                                      (regular, non-symlink, <= 256 KiB)    |
                                                    |                       |
                                                    v                       |
                                  direct node argv -> issue-lint.ts         |
                                  (GIT_*, GH_TOKEN, GITHUB_TOKEN stripped;  |
                                   10 s internal child timeout < native)    |
                                                    |                       |
                         +--------------------------+-----------+-----------+
                         |                          |           |
                      exit 0                    exit 1|2     exit 3 / crash /
                     (pass)                   (findings/CLI) 10 s timeout
                         |                          |           |
                         v                          v           v
                    [ALLOW]                     [DENY]     [WARN-ALLOW ->
                                                           issues.yml backstop]
                         |                          |           |
                         +--------------------------+-----------+
                                                    v
                              5-step inline pre-emission validator (REQ-HOK-608)
                              (UTF-8/bidi, schema JSON, <= 8 KiB, P11, refs)
                              fail live -> withhold + static fail-open warning
                                                    |
                                                    v
                              append JSONL to <git-common-dir>/viewsesh-hooks/
                              issue-preflight.jsonl (30-day prune, REQ-HOK-609)
```

## FIG-0042-02

Five-harness shared core, thin adapters, OpenCode plugin coordination and
GitHub MCP single-path deny architecture (`REQ-HOK-605`, `606`, `607`).

```text
+-------------------------------------------------------------------------+
| Five v0.0 harness surfaces (CLI/TUI & Desktop qualified separately)     |
+---------------+---------------+---------------+---------------+---------+
| Claude Code   | Cursor 2.x    | Antigravity   | Codex         | OpenCode|
| Bash|PS       | run_terminal  | run_command   | PreToolUse    | V2 TS   |
| + settings    | + beforeShell | + call_mcp_*  | Bash + mcp__* | plugin  |
|   MCP deny    | + MCP deny    | (empty "" ok, | (codex.ts)    | + jsonc |
|               | (D65ce-053    |  REQ-HRN-287  |               | (#431)  |
|               |  SHA-256 gap) |  JSON deny)   |               |         |
+-------+-------+-------+-------+-------+-------+-------+-------+----+----+
        |               |               |               |            |
        +---------------+-------+-------+---------------+------------+
                                |
          +---------------------+---------------------+
          |                                           |
          v                                           v
+-----------------------------------+   +---------------------------------+
| Shared pure TypeScript core       |   | Single-path MCP deny rules      |
| tools/agent-hooks/src/            |   | Deny: create_issue, update_issue|
|   issue-preflight/                |   | Allow: get/list/search_issues   |
|   evaluateIssuePreflight()        |   | Prereq: narrow DENY_MCP_RE in   |
| -> direct node issue-lint.ts      |   | tools/repo-settings/schema.ts   |
+-----------------------------------+   +---------------------------------+
```
