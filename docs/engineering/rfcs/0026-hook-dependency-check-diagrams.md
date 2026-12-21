# RFC-0026 diagrams

- Status: Informative diagrams for
  [RFC-0026](../../../rfcs/0026-hook-dependency-check.md) (`Proposed`)
- Created: 2026-12-21
- Authors: mission Mb34e-002-dep-cred-hooks for M8326-005-hook-specifications
  (Antigravity), adopting `D8326-004`

ASCII architecture and flow figures separated from RFC-0026 (`FIG-0026-01` and
`FIG-0026-02`).

## FIG-0026-01

Four thin generated shims (`dependency-check-cc.ts`, `dependency-check-ag.ts`,
`dependency-check-cu.ts`, and `dependency-check-cd.ts`) forwarding native
session-start payloads to the shared `dependency-check` command (`D2432-006`,
`Df9cf-042`, extending
[FIG-0017-08](0017-harness-engineering-diagrams.md#fig-0017-08)).

```text
  Claude Code SessionStart   --> dependency-check-cc.ts --+
  Antigravity SessionStart   --> dependency-check-ag.ts --+
  Cursor sessionStart        --> dependency-check-cu.ts --+
  Codex SessionStart         --> dependency-check-cd.ts --+
                                                          |
                         --harness <cc|ag|cu|cd> + stdin  v
                 tools/agent-hooks/src/dependency-check/index.ts
                                 |
                                 +-- Read context/dependencies.json
                                 +-- Inspect .node-version & tool-pins.json
                                 +-- Compare package-lock.json vs node_modules
                                 +-- Probe isolated Python oracle (-I)
                                 +-- Run RFC-0017 pre-emission validation
                                 v
                       Native startup output (exit 0)
```

## FIG-0026-02

Startup dependency readiness and bootstrap boundary flow (`#191`, `Df9cf-042`,
`REQ-HOK-100` to `REQ-HOK-105`). Missing Node stays in the independent
bootstrap scripts because no Node hook can start without a Node runtime.

```text
  Developer or agent checkout
              |
              v
     Is Node.js on PATH?
        |            |
       No           Yes
        |            |
        v            v
  Bootstrap      Harness SessionStart fires
  boundary       dependency-check-<cc|ag|cu|cd>.ts
  (outside hook)         |
  scripts/               +-- 1. Parse native JSON & resolve repo root
  bootstrap.sh           |      (suppress Claude/Cursor duplicate)
  bootstrap.ps1          |
        |                +-- 2. Compare Node & npm vs .node-version
        v                |      and .github/tool-pins.json
  Exit 1 with            |
  .node-version          +-- 3. Probe python3 -I / python -I vs
  & Node URL             |      .github/tool-pins.json (stdlib only)
                         |
                         +-- 4. Compare package-lock.json vs
                         |      node_modules/.package-lock.json
                         |      (skip "" root & absent optional: true)
                         |
                         v
              Any mismatch or missing dep?
                 |                    |
                No                   Yes
                 |                    |
                 v                    v
           Silent exit 0        Format actionable repair
           (empty stdout)       (npm ci or bootstrap script)
                                      |
                                      v
                           Pre-emission validation
                           + sanitized compliance log
                                      |
                                      v
                           Native startup notice (exit 0)
                           (fail-open on internal error)
```
