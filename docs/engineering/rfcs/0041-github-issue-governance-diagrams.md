# RFC-0041 Diagrams: GitHub issue governance

- Supplement to: [RFC-0041](../../../rfcs/0041-github-issue-governance.md)
- Normative status: Non-normative reference (requirements live exclusively in
  RFC-0041)

## FIG-0041-01

Single-source canonical schema generation and shared offline + GitHub Actions
lint architecture (`REQ-ISS-001`, `002`, `011`, `012`, `016`).

```text
+-------------------------------------------------------------------+
| docs/engineering/rfcs/0041-github-issue-governance-reference.md   |
| (REF-0041-01..05: single canonical schema, forms, Task, alerts)   |
+---------------------+-------------------------+-------------------+
                      |                         |
       npm run issues:sync               direct schema read
    (drift checked in check)                    |
                      v                         v
+----------------------------------+  +-----------------------------+
| .github/ISSUE_TEMPLATE/          |  | tools/repo-check/           |
|   bug_report.yml     (Bug, 8)    |  |   issue-lint.ts             |
|   feature_request.yml (Feat, 4)  |  | (one deterministic engine)  |
|   harness_support.yml (Feat, 8)  |  +------+--------+------+------+
|   config.yml (blank: false)      |         |        |      |
| (Zero Task form on public web)   |         |        |      |
+----------------------------------+         |        |      |
                                             |        |      |
         +-----------------------------------+        |      +----------------+
         v                                            v                       v
+------------------------+  +-------------------------------+  +-------------------------+
| Local CLI & Hook       |  | .github/workflows/issues.yml  |  | Audit & Weekly M4       |
| - npm run check:issue  |  | Job 1 (read-only):            |  | - npm run audit:issues  |
| - RFC-0042 preflight   |  |   contents:read, event_path   |  | - --network GraphQL     |
| - agents/skills/       |  |   author-conditional lint     |  |   dep/milestone/hold    |
|   issue-writer (5 hrn) |  | Job 2 (gated comment):        |  |   invariants            |
+------------------------+  |   issues:write, trusted only, |  +-------------------------+
                            |   zero raw issue text echoed  |
                            +-------------------------------+
```

## FIG-0041-02

Internal `Task` lifecycle, living-body SSOT, hold state and native dependency
graph transitions (`REQ-ISS-004`, `009`, `013`, `014`).

```text
   [Open question in session]
               |
   resolve with commander first
   (zero standalone --label rfi)
               v
   +-----------------------+     metadata-only or checkbox edit
   | Draft Task body file  |   +--------------------------------+
   | + npm run check:issue |   |                                |
   +-----------+-----------+   v                                |
               |        +--------------+  in-place --body-file  |
      gh issue create   | OPEN (Task)  |------------------------+
      --type Task       | native deps: |
      --milestone v0.x  | --blocked-by |  routine progress
      --body-file       | --blocking   |-------------------> [gh issue comment]
               +------->| --parent     |                     (chronological log)
                        +--+--------+--+
                           |        |
      subsumed / suspect   |        |  PR merges with "Fixes #<n>"
      AND (active plan OR  |        |  OR subsumed with 0 plans,
      open child OR audit) |        |  0 open children, 0 audits
                           v        v
  +-----------------------------+  +-----------------------------+
  | OPEN HOLD                   |  | CLOSED                      |
  | --label quarantined |       |  | completed (PR + squash SHA) |
  |   superseded                |  | OR not_planned (successor   |
  | + line-2 blockquote banner  |  |   #<n> + D* comment)        |
  | + native --blocked-by #<n>  |  | + move plan to completed/   |
  +--------------+--------------+  +-----------------------------+
                 |
      blocker closes (flagged by M4 / audit:issues --network)
                 v
      retire hold -> close + archive plan
```
