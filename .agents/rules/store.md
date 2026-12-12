---
trigger: model_decision
description: "Library store, custody, deduplication, and schema rules for packages/core. (paths: packages/core/src/store/**, packages/core/src/dedup/**)"
---

<!-- Generated from agents/rules/store.md (REQ-HRN-269);
     edit the source and run npm run agents:sync. -->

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
