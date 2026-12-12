---
description: "Library store, custody, deduplication, and schema rules for packages/core."
paths:
  - "packages/core/src/store/**"
  - "packages/core/src/dedup/**"
rfcs:
  - "rfcs/0002-data-model-provenance-dedup.md#Storage and records"
  - "rfcs/0002-data-model-provenance-dedup.md#Dedup and versions"
  - "rfcs/0002-data-model-provenance-dedup.md#Library, writers and schema"
  - "rfcs/0001-architecture.md#Ingest and library"
decisions: [D7141-007, D7141-008, D7141-018, D7141-047, D7141-114, D7141-116]
principles: [P3, P6, P7, P9]
read-first: ["docs/methodology.md"]
invariants:
  - id: STO-1
    rule: "Store each distinct line once by hash and rebuild every stored file byte for byte (REQ-STO-010, REQ-STO-011)."
    check: REQ-STO-011
  - id: STO-2
    rule: "Keep both records and record a same-id observation when two records share a natural key with differing bytes (REQ-DED-005)."
    check: REQ-DED-005
  - id: STO-3
    rule: "Keep stored source bytes, records, and custody entries append-only in v0.1 (REQ-STO-016)."
    check: REQ-STO-016
  - id: STO-4
    rule: "Commit library writes only while holding the writer lock while keeping reads lock-free (REQ-STO-020, REQ-STO-024)."
    check: REQ-STO-024
  - id: STO-5
    rule: "Open viewsesh.db and lock files exclusively through the Store module over SQLite connections (REQ-STO-029, REQ-STO-049)."
    check: REQ-STO-029
  - id: STO-6
    rule: "Keep rendered HTML out of the library database so views render from stored lines (REQ-EXP-024, D7141-008, D7141-047)."
    check: REQ-EXP-024
  - id: STO-7
    rule: "Design v0.1 tables and indexes so v0.2 content deletion works without breaking stored evidence (D7141-114)."
    check: review
---

# Store, custody, and dedup

Read `docs/methodology.md` before changing store, deduplication, or schema
code (D7141-018). Governing specs live in
`rfcs/0002-data-model-provenance-dedup.md` ("Storage and records", "Dedup
and versions", "Library, writers and schema") and
`rfcs/0001-architecture.md` ("Ingest and library").

## Core orders

- Deduplicate lines by hash so each distinct line is stored once and every
  stored file rebuilds byte for byte (`STO-1`, P3, P6).
- Preserve every differing byte sequence and every occurrence regardless
  of ingest order (`STO-2`, `REQ-STO-015`, `REQ-DED-011`).
- Keep `viewsesh.db` append-only in v0.1 (`STO-3`, P9) while structuring
  tables and indexes to support v0.2 deletion (`STO-7`, D7141-114).
- Acquire the writer lock for every database mutation and leave read
  operations completely lock-free (`STO-4`).
- Route every `viewsesh.db` and lock-file access through the `Store`
  module (`STO-5`) and keep rendered HTML out of the store (`STO-6`,
  D7141-047).
- Keep derived, rebuildable search indexes separate from the evidence
  database (D7141-116, P3).
