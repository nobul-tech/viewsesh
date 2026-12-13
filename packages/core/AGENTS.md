# Working in packages/core/

Rules for `@viewsesh/core`, building on the root [AGENTS.md](../../AGENTS.md),
[design principles](../../docs/design-principles.md), and the core area rules
in `agents/rules/` (`files-logging.md`, `provenance.md`, `store.md`,
`ingest.md`, `search.md`, `exports.md`).

## Boundaries

- Keep every module in plain Node TypeScript free of Electron imports so the
  desktop app and the CLI share one core (P5,
  [RFC-0001](../../rfcs/0001-architecture.md)).
- Keep `@viewsesh/core` offline with zero network calls, using Node built-ins
  first and adding dependencies only per root [AGENTS.md](../../AGENTS.md)
  (P4, P13).
- Confine raw `node:crypto` hash calls to the hash module (PRV-4), and open
  `viewsesh.db` and its WAL/lock files only through the `Store` module over
  SQLite connections (`index/search.db` through `SearchIndex`;
  [RFC-0002](../../rfcs/0002-data-model-provenance-dedup.md) REQ-STO-029,
  REQ-STO-049, REQ-STO-102).

## Forensic discipline and testing

- Read [docs/methodology.md](../../docs/methodology.md) in full before changing
  hashing, store, deduplication, ingest, or export code (D7141-018).
- Preserve raw source bytes verbatim without normalization or mutation so every
  stored file rebuilds byte for byte (P6, REQ-STO-011).
- Keep `viewsesh.db` evidence and custody tables append-only in v0.1
  (REQ-STO-016; `record_fts` excepted) and hash-chain every custody entry
  (REQ-PRV-021).
- Commit failing requirement-named tests before implementation (root
  [AGENTS.md](../../AGENTS.md), REQ-BLD-043) and tag each test only with
  `REQ-*` IDs it exercises (P8, P12).
- Verify cross-platform path and permission behaviour on macOS, Windows, and
  Linux (D7141-035, D7141-058,
  [RFC-0013](../../rfcs/0013-application-files-and-logging.md)).
