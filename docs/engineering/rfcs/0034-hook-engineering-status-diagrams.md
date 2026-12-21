# RFC-0034 diagrams

- Status: Informative diagrams for
  [RFC-0034](../../../rfcs/0034-hook-engineering-status.md) (`Proposed`)
- Created: 2026-12-21
- Authors: mission Mb34e-006-status-pr-hooks for
  M8326-005-hook-specifications (Antigravity), adopting `D8326-004`

ASCII execution and decision diagrams separated from RFC-0034 (`FIG-0034-01`
and `FIG-0034-02`).

## FIG-0034-01

Offline milestone counts flow (`RFC-0015 REQ-PRC-103` superseded by
`REQ-PRC-123`, `#202`), preserved verbatim from the private local session
`2432` handoff checkpoint (`L1839`–`L1856`, `D8326-004`).

```text
Scheduled local maintenance
             |
             v
     gh issue list --json
             |
             v
    Store local issue snapshot
             |
             v
       Session starts
             |
             v
      Read local snapshot
             |
             v
    Print counts by milestone
```

## FIG-0034-02

Snapshot freshness, missing or unreadable fallback, optional overdue pin
notice, pre-emission validation, and non-blocking startup continuation flow
(`REQ-HOK-500` to `508`).

```text
  SessionStart event + native stdin JSON
                    |
                    v
      engineering-status-<harness> shim
      (--harness <id>, raw stdin JSON)
                    |
                    v
     Resolve common Git directory (read-only)
                    |
        +-----------+-----------+
        |                       |
   Outside repo            Inside repo
        |                       |
        v                       v
  Emit {} (exit 0)    Inspect local issue snapshot
                                |
           +--------------------+--------------------+
           |                    |                    |
     Missing/unreadable    Age > 24 hours      Fresh (<= 24 h)
     or invalid JSON            |                    |
           |                    v                    v
           v            Format stale-age +     Format milestone
   Format absence/err    refresh command       open-issue counts
   + refresh command            |                    |
           +--------------------+--------------------+
                                |
                                v
              Check local pin metadata (v0.1 optional)
              Append overdue notice only if overdue
                                |
                                v
           Pre-emission validation (RFC-0017 FIG-0017-11)
           (JSON valid, UTF-8 intact, no required-doc leak)
                                |
                    +-----------+-----------+
                    |                       |
                  Valid                  Invalid
                    |                       |
                    v                       v
         Emit native JSON +         Withhold emission +
         compliance log (exit 0)    log failure (fail-open)
                    |                       |
                    +-----------+-----------+
                                |
                                v
                   Session startup continues
```
