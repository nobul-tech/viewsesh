---
trigger: model_decision
description: "Ingest adapters, acquisition, and hostile-input rules for packages/core. (paths: packages/core/src/adapters/**, packages/core/src/ingest/**)"
---

<!-- Generated from agents/rules/ingest.md (REQ-HRN-269);
     edit the source and run npm run agents:sync. -->

# Ingest and adapters

Read `docs/methodology.md` before changing acquisition or adapter code
(D7141-018). Governing specs live in `rfcs/0003-ingest-adapters.md`
(`REQ-ING-001` to `REQ-ING-038`, `REQ-SEC-100` to `REQ-SEC-109`) and
`rfcs/0002-data-model-provenance-dedup.md` ("Acquisition", "Adapter
upgrades", "Hostile input").

## Core orders

- Treat this area as tier-3 evidence code; keep tests independent and
  deterministic across macOS, Windows, and Linux.
- Leave every source tree unchanged during ingest and open source entries
  without following symlinks (`ING-1`, `ING-4`, P6).
- Isolate every foreign SQLite read inside a parse process that holds no
  library handle (`ING-3`, P10).
- Derive each record's primary timestamp only from that record's own bytes
  (`REQ-ING-010`) and keep adapters deterministic (`ING-2`, P2).
- Preserve unreadable or encrypted claimed files byte for byte (`ING-5`,
  D7141-025) and flag secret-like strings without blocking (`ING-6`, P9).
- Build adapter field maps from vendor field names as facts and verify
  formats against synthetic or local-only real harness output (D7141-053,
  P15).
