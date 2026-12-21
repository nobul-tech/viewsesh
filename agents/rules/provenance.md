---
description: "Provenance, hashing, custody-chain, and verification rules for packages/core."
paths:
  - "packages/core/src/provenance/**"
  - "packages/core/src/hash/**"
rfcs:
  - "rfcs/0002-data-model-provenance-dedup.md#Integrity and custody"
  - "rfcs/0002-data-model-provenance-dedup.md#Hash definitions"
  - "rfcs/0001-architecture.md#Provenance band"
decisions: [D7141-006, D7141-011, D7141-018, D7141-030, D7141-038, D8326-001]
principles: [P2, P6, P7, P8]
read-first: ["docs/methodology.md"]
invariants:
  - id: PRV-1
    rule: "Compute each file SHA-256 over the original bytes as read before splitting lines (REQ-PRV-007)."
    check: REQ-PRV-007
  - id: PRV-2
    rule: "Roll back any file whose rebuilt bytes hash differently from the bytes as read (REQ-PRV-008)."
    check: REQ-PRV-008
  - id: PRV-3
    rule: "Chain every custody entry to the previous entry hash and match committed test vectors (REQ-PRV-021, REQ-PRV-029)."
    check: REQ-PRV-029
  - id: PRV-4
    rule: "Keep raw crypto hash API imports confined to the provenance hash module."
    check: unenforced
  - id: PRV-5
    rule: "Describe provenance and verification output strictly by bytes since ingest, leaving admissibility and forensic soundness to those who judge them (REQ-PRV-027, D7141-038)."
    check: review
---

# Provenance and hashing

Read `docs/methodology.md` in full before changing hashing, custody-chain,
or verification code (D7141-018). Governing specs live in
`rfcs/0002-data-model-provenance-dedup.md` ("Integrity and custody", "Hash
definitions") and `rfcs/0001-architecture.md` ("Provenance band").

## Core orders

- Hash every source file over the exact bytes read before line splitting
  (`PRV-1`, P6) and roll back any file whose rebuilt hash differs
  (`PRV-2`).
- Link every custody entry to the previous entry hash and keep row, root,
  and chain hashes aligned with committed test vectors and independent
  Python oracles (`PRV-3`, P7, D7141-011).
- Confine raw cryptographic hash API imports to the provenance hash module
  (`PRV-4`).
- Preserve per-line metadata and field classes so every displayed record
  traces back to its source (`REQ-PRV-018`, D7141-006, P2).
- State verification outcomes only in terms of bytes matching ingest
  hashes, reporting ambiguous `0.1.0` producer provenance (`D8326-001`) while
  omitting admissibility or forensic-soundness claims (`PRV-5`, P8, D7141-038).
