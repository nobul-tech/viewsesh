# RFC-0041 Diagrams: GitHub issue governance

- Supplement to: [RFC-0041](../../../rfcs/0041-github-issue-governance.md)
- Normative status: Non-normative reference (requirements live exclusively in
  RFC-0041)

## FIG-0041-01

Single-source canonical schema generation and shared offline + GitHub Actions
lint architecture (`REQ-ISS-001`, `002`, `011`, `012`, `014`, `018`).

```text
+--------------------------------------------------------------------+
| docs/engineering/rfcs/0041-github-issue-governance-reference.md    |
| (REF-0041-02 full web-form JSON + REF-0041-05 issueLintSchema)     |
+---------------------+--------------------------+-------------------+
                      |                          |
       npm run issues:sync           read REF-0041-02 + REF-0041-05
    (checked in check + npm test)                |
                      v                          v
+----------------------------------+  +------------------------------+
| .github/ISSUE_TEMPLATE/          |  | tools/repo-check/            |
|   bug_report.yml     (Bug, 8)    |  |   issue-lint.ts              |
|   feature_request.yml (Feat, 4)  |  | Step 1: raw P11 (all 1-5)    |
|   harness_support.yml (Feat, 8)  |  | Step 2: fence-aware (3-5)    |
|   config.yml (blank: false)      |  | CLI + --json (typed findings)|
| (Zero Task form on public web)   |  +------+---------+------+------+
+----------------------------------+         |         |      |
                                             |         |      |
         +-----------------------------------+         |      +----------------+
         v                                             v                       v
+------------------------+  +----------------------------------+  +---------------------------+
| Local CLI & Hook       |  | .github/workflows/issues.yml     |  | Audit & Weekly M4         |
| - npm run check:issue  |  | permissions: {} + concurrency    |  | - offline audit:issues    |
| - RFC-0042 preflight   |  | Job 1 (contents:read):           |  |   in npm run check        |
|   (--body-file - stdin)|  |   $GITHUB_EVENT_PATH -> bounded  |  | - issue-maintenance.yml   |
| - agents/skills/       |  |   <= 16 KiB Job 1 outputs:       |  |   (permissions: {}, main  |
|   issue-writer         |  |   ($GITHUB_OUTPUT, !cancelled()) |  |    only, zero secrets):   |
|   #425 core (4+OC base)|  | Job 2 (env:, internal only,      |  |   --network [--json]      |
|   #431 5-harness sync  |  |   ISSUES_LINT_ENABLED):          |  |   paginated GraphQL +     |
+------------------------+  |   issues:write static template   |  |   O(V+E) cycle check      |
                            |   comment (fail -> pass update)  |  +---------------------------+
                            +----------------------------------+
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
  | + first block after         |  |   #<n> + D* comment)        |
  |   Condensed: hold banner    |  | + move plan to completed/   |
  | + native --blocked-by #<n>  |  +-----------------------------+
  +--------------+--------------+
                 |
      blocker closes (flagged by M4 / audit:issues --network)
                 v
      retire hold -> close + archive plan
```
