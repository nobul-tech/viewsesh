---
trigger: model_decision
description: "Application file paths, OS exclusions, and structured product logging rules. (paths: packages/core/src/paths/**, packages/core/src/logging/**, packages/core/src/logger/**)"
---

<!-- Generated from agents/rules/files-logging.md (REQ-HRN-269);
     edit the source and run npm run agents:sync. -->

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
