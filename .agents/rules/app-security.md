---
trigger: model_decision
description: "Electron main-process, preload, utility-process, IPC boundary, and threat-model rules. (paths: apps/desktop/src/main/**, apps/desktop/src/preload/**, apps/desktop/src/shared/**, apps/desktop/src/utility/**)"
---

<!-- Generated from agents/rules/app-security.md (REQ-HRN-269);
     edit the source and run npm run agents:sync. -->

# App security

Read `rfcs/0004-threat-model.md` (`REQ-SEC-150`, `REQ-SEC-152` to `156`,
`158` to `161`, `163` to `165`, `199`) and the governing `REQ-SEC` rows in
`rfcs/0001-architecture.md` (`REQ-SEC-001` to `049`, `400` to `401`) before
changing main-process, preload, shared IPC, or utility-process code. Check
`D7141-010`, `D7141-029`, `D7141-052`, `D7141-064`, `D7141-072`, and
`D40ff-001` (`P10`, `P11`, `P14`).

- `SEC-1` (`REQ-SEC-150`): Update the RFC-0004 threat table whenever adding or
  revising any `REQ-SEC` requirement so threat coverage stays complete.
- `SEC-2` (`REQ-SEC-001`): Keep context isolation, sandbox mode, strict `app://`
  CSP (`REQ-SEC-004`), and navigation blocking (`REQ-SEC-005`) active on every
  window.
- `SEC-3` (`REQ-SEC-002`): Restrict raw path strings to the preload drop bridge
  (`REQ-SEC-007`, `015`, `023` to `028`, `401`), enforcing sender and schema
  checks on every IPC channel and page size caps (`REQ-SEC-012`).
- `SEC-4` (`review`): Treat `apps/desktop/src/main/` and
  `apps/desktop/src/preload/` as tier-3 paths and inspect credential-denial
  boundaries against `docs/engineering/credential-deny-rules.md`.
