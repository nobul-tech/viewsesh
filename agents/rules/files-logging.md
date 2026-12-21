---
description: "Application file paths, OS exclusions, and structured product logging rules."
paths:
  - "packages/core/src/paths/**"
  - "packages/core/src/logging/**"
  - "packages/core/src/logger/**"
rfcs:
  - "rfcs/0013-application-files-and-logging.md"
  - "rfcs/0001-architecture.md#Security"
decisions: [D7141-024, D7141-029, D7141-127, D7141-128, D7141-129, D7141-130, D7141-131, D7141-132, D7141-133, D7141-134, D7141-135, D7141-146, D7141-154, D8326-002]
principles: [P4, P9, P10, P11]
read-first: []
invariants:
  - id: LOG-1
    rule: "Write product logs only inside the open library logs/ directory or the state role logs/ when no library is open, using owner-only Unix modes (REQ-SEC-020, REQ-SEC-500, REQ-SEC-501)."
    check: REQ-SEC-020
  - id: LOG-2
    rule: "Keep record content out of product logs and represent file paths exclusively as plain SHA-256 hashes of OS bytes (REQ-SEC-048, REQ-SEC-525, D7141-134)."
    check: REQ-SEC-048
  - id: LOG-3
    rule: "Route first-party logging through the core logger and restrict direct console or stdio writes to the logger and CLI output modules (REQ-LOG-030, REQ-PTH-030)."
    check: REQ-LOG-030
  - id: LOG-4
    rule: "Keep dev and test builds isolated in viewsesh-dev directories instead of default release app-data paths (REQ-STO-003, REQ-PTH-006)."
    check: REQ-STO-003
  - id: LOG-5
    rule: "Refuse libraries on network file systems and require confirmation for synced or unknown locations (REQ-SEC-512, REQ-SEC-515, D7141-132, D7141-154)."
    check: REQ-SEC-512
  - id: LOG-6
    rule: "Keep Electron crashReporter unstarted in release builds and keep temporary files out of the OS temp directory (REQ-SEC-505, REQ-SEC-509, D7141-130)."
    check: REQ-SEC-509
  - id: LOG-7
    rule: "Cap each log file at 16 MiB, prune logs older than 30 days or past 128 MiB, and log each deletion as log.pruned (REQ-LOG-020, REQ-LOG-022, REQ-LOG-023, REQ-LOG-024, D7141-129)."
    check: REQ-LOG-024
---

# Application files and logging

Governing specs: `rfcs/0013-application-files-and-logging.md` (`REQ-PTH-001`
to `REQ-PTH-037`, `REQ-LOG-001` to `REQ-LOG-041`, `REQ-SEC-500` to
`REQ-SEC-537`) and `rfcs/0001-architecture.md` ("Security").

## Core orders

- Resolve every directory role purely from platform, environment, home
  directory, and build flavour, keeping Windows under
  `%LOCALAPPDATA%\nobul\viewsesh`, Linux on XDG roles, and dev or test
  builds in `viewsesh-dev` (`LOG-4`, D7141-127, D7141-128).
- Keep all product logs in UTF-8 JSON Lines inside the library `logs/`
  directory or the `state` role `logs/`, with zero record content, plain
  SHA-256 path hashes, and strictly the seven aggregate/status attributes on
  `search.completed` (`LOG-1`, `LOG-2`, `RFC-0012 REQ-SEC-474`, `D7141-131`,
  `D7141-134`, `D8326-002`).
- Route all first-party logging through the core logger (`LOG-3`) and
  enforce the 16 MiB file cap, 128 MiB directory cap, and 30-day pruning
  with `log.pruned` records (`LOG-7`, D7141-129).
- Refuse network-filesystem libraries, require confirmation for synced or
  unknown locations, and mark derived directories for backup and indexer
  exclusion (`LOG-5`, D7141-132, D7141-133, D7141-146, D7141-154).
- Leave Electron's crash reporter unstarted in release builds, inherit
  user-profile ACLs on Windows, and keep SQLite temp files inside
  cache `work/<id>/` (`LOG-6`, D7141-130, D7141-135).
