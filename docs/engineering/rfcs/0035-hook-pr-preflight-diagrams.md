# RFC-0035 diagrams

- Status: Informative diagrams for
  [RFC-0035](../../../rfcs/0035-hook-pr-preflight.md) (`Proposed`)
- Created: 2026-12-21
- Authors: mission Mb34e-006-status-pr-hooks for
  M8326-005-hook-specifications (Antigravity), adopting `D8326-004`

ASCII decision and architecture diagrams separated from RFC-0035 (`FIG-0035-01`
and `FIG-0035-02`).

## FIG-0035-01

`gh pr create` and `gh pr edit` argument parsing, title checks (`D2882-044`),
offline pre-flight execution, and exit-code routing (`REQ-HOK-550` to `553`).

```text
  PreToolUse shell event + native stdin JSON
                      |
                      v
          pr-preflight-<harness> shim
          (--harness <id>, raw stdin JSON)
                      |
                      v
     Parse command tokens (no shell expansion)
                      |
          +-----------+-----------+
          |                       |
   Other command          gh pr create|new|edit
          |                       |
          v                       v
    Allow (exit 0)      Classify subcommand & flags
                                  |
            +---------------------+---------------------+
            |                                           |
     create / new                                     edit
            |                                           |
            v                                           v
   Require 1 nonblank --title              +------------+------------+
   and valid --body-file                   |            |            |
   (deny inline/stdin/--fill)         body + title   body only   title only
            |                              |            |            |
            v                              v            v            v
    npm run pr:preflight          pr:preflight     pr:preflight  ci:pr-title
    (--title + --body-file)       --edit (both)    --edit (skip  (--title)
            |                              |       pr-title)         |
            +--------------+---------------+------------+------------+
                           |
                           v
                 Route offline exit code
                           |
         +-----------------+-----------------+
         |                 |                 |
      exit 0          exit 1 or 2       exit 3 / crash /
         |                 |            timeout / parse err
         v                 v                 |
    Allow (native)   Deny (native JSON:      v
                     exit 0 on AG,     Warn + Allow (exit 0)
                     findings + fix)   (CI pr.yml checks)
```

## FIG-0035-02

Single-path PR enforcement architecture combining the `gh` pre-flight hook,
GitHub MCP mutation denials (`#309`), Antigravity isolated reach gating
(`#310`), and authoritative `pr.yml` CI fallback (`REQ-HOK-554`, `555`, `560`).

```text
                 Agent PR mutation attempt
                            |
             +--------------+--------------+
             |                             |
     GitHub MCP tool                  Shell tool
   (create_pull_request,          (gh pr create|edit)
    update_pull_request)                   |
             |                             v
             v                    Surface reach gate
     Harness permission           (AG requires #310
        deny (#309)                isolated probe)
             |                             |
             v                     +-------+-------+
      Blocked locally              |               |
   (read & merge allowed)       Verified        Unverified
                                   |               |
                                   v               v
                           pr-preflight hook   Record gap +
                           (REQ-HOK-550..559)  rely on CI
                                   |               |
                       +-----------+-----------+   |
                       |           |           |   |
                     Allow       Deny      Warn+Allow
                       |           |           |   |
                       v           v           |   |
                   gh submits   Author fixes   |   |
                   to GitHub    and retries    |   |
                       |                       |   |
                       +-----------+-----------+---+
                                   |
                                   v
                   GitHub Actions pr.yml (CI)
                   Authoritative body & title gate
```
