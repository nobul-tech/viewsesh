---
trigger: model_decision
description: "Provenance, hashing, custody-chain, and verification rules for packages/core. (paths: packages/core/src/provenance/**, packages/core/src/hash/**)"
---

<!-- Generated from agents/rules/provenance.md (REQ-HRN-269);
     edit the source and run npm run agents:sync. -->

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
