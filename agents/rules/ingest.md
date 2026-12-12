---
description: "Ingest adapters, acquisition, and hostile-input rules for packages/core."
paths:
  - "packages/core/src/adapters/**"
  - "packages/core/src/ingest/**"
rfcs:
  - "rfcs/0003-ingest-adapters.md"
  - "rfcs/0002-data-model-provenance-dedup.md#Acquisition"
  - "rfcs/0002-data-model-provenance-dedup.md#Adapter upgrades"
  - "rfcs/0002-data-model-provenance-dedup.md#Hostile input"
decisions: [D7141-005, D7141-018, D7141-025, D7141-029, D7141-043, D7141-053]
principles: [P2, P6, P9, P10, P15]
read-first: ["docs/methodology.md"]
invariants:
  - id: ING-1
    rule: "Keep source trees untouched during acquisition so original files stay unchanged (REQ-PRV-001)."
    check: REQ-PRV-001
  - id: ING-2
    rule: "Produce byte-identical records for identical input bytes at one adapter version across platforms (REQ-ING-002)."
    check: REQ-ING-002
  - id: ING-3
    rule: "Run foreign SQLite checks and queries inside a parse process holding no library handle (REQ-SEC-060)."
    check: REQ-SEC-060
  - id: ING-4
    rule: "Open source files without following symlinks and without blocking where the OS permits (REQ-SEC-063)."
    check: REQ-SEC-063
  - id: ING-5
    rule: "Preserve undecodable claimed files such as encrypted .pb inputs byte for byte (REQ-DED-009, D7141-025)."
    check: REQ-DED-009
  - id: ING-6
    rule: "Report secret-like strings on ingest without blocking or delaying commit (REQ-PRV-057, D7141-043)."
    check: REQ-PRV-057
---

# Ingest and adapters

Read `docs/methodology.md` before changing acquisition or adapter code
(D7141-018). Governing specs live in `rfcs/0003-ingest-adapters.md`
(`REQ-ING-001` to `REQ-ING-036`, `REQ-SEC-100` to `REQ-SEC-109`) and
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
