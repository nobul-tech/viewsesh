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
       (unwrap env/command/exec/VAR=VAL; track cd/Set-Location; deny
        non-cd compound chains, redirections and subshells)
                              |
        +---------------------+---------------------+-----------------+
        |                                           |                 |
  non-mutating / --help OR                    ambiguous / $VAR   gh issue create|new|edit
  verified foreign (-R / GH_REPO / cwd)       repo target        targeting viewsesh
        |                                           |                 |
        v                                           v         +-------+--------+-----------+
   [ALLOW (0)]                                 [DENY]         |                |           |
   (ZERO log write per                         (ambiguous) create / new   edit (body)  edit (title
    D65ce-071 / D8326-015)                                    |           or forbidden  or meta)
                                                              v                |           |
                                                    check flags (601)          |   positional
                                                    accept Task|Bug|Feature    |   {<n>|<url>};
                                                    deny --body/-b/-F -/       |   deny rfi,
                                                    --attach/--web/--editor/   |   remove-*,
                                                    --template/--recover/rfi   |   self-edges
                                                              |                |           |
                                                              +-------+--------+           |
                                                                      v                    |
                                            matchCredentialPath + Win device check         |
                                            + readFileBounded (<= 262,144 B, fatal UTF-8)  |
                                                                      |                    |
                                                                      v                    |
                                            process.execPath -> issue-lint.ts --json       |
                                            (stdin buffer, GIT_*/tokens stripped, 10 s)    |
                                                                      |                    |
                                            +-------------------------+-----------+--------+
                                            |                         |           |
                                         exit 0                    exit 1|2    exit 3 / crash /
                                         (pass)               bounded summary  10 s timeout
                                            |                 (<= 7,168 B)        |
                                            v                         v           v
                                         [ALLOW]                   [DENY]    [WARN-ALLOW ->
                                                                             issues.yml]
                                            |                         |           |
                                            +-------------------------+-----------+
                                                                      v
                                  5-step inline pre-emission validator (REQ-HOK-608)
                                  (UTF-8/C0-C1-bidi, schema JSON, <= 8,192 B combined, P11, refs)
                                  fail live -> withhold + static fail-open Warn-allow
                                                                      |
                                                                      v
                                  append JSONL (0700/0600, O_NOFOLLOW) to
                                  <git-common-dir>/viewsesh/issue-preflight/
                                  issue-preflight-YYYY-MM-DD.jsonl (30d unlink, REQ-HOK-609)
```

## FIG-0042-02

Five-harness shared core, Phase A / Phase B adapters, `agents:sync` vs
`harness-hooks.ts` validation and GitHub MCP single-path deny architecture
(`REQ-HOK-605`, `606`, `607`).

```text
+----------------------------------------------------------------------------+
| Five v0.0 harness surfaces (CLI/TUI & Desktop qualified separately)        |
+---------------+---------------+---------------+---------------+------------+
| Claude Code   | Cursor 2.x    | Antigravity   | Codex         | OpenCode   |
| Bash|PS       | run_terminal  | run_command   | codex.ts      | Phase A:   |
| (harness-     | + beforeShell | + call_mcp_*  | (agents:sync; | opencode   |
|  hooks.ts)    | + cli.json    | (agents:sync; |  cred first,  | jsonc deny |
| + settings    |   Mcp deny    |  empty "" ok, |  isolated     | Phase B:   |
|   MCP deny    | (D65ce-053    |  REQ-HRN-287  |  try/catch)   | TS plugin  |
|               |  SHA-256 gap) |  JSON deny)   |               | (#431)     |
+-------+-------+-------+-------+-------+-------+-------+-------+-----+------+
        |               |               |               |             |
        +---------------+-------+-------+---------------+-------------+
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
