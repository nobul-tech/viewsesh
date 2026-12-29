---
description: "Offline keyword and semantic search and indexing rules for packages/core."
paths:
  - "packages/core/src/search/**"
  - "packages/core/src/index/**"
rfcs:
  - "rfcs/0012-search.md"
decisions: [D7141-105, D7141-106, D7141-108, D7141-109, D7141-110, D7141-111, D7141-114, D7141-116, D7141-117, D7141-123, D7141-126, D7141-147, D7141-148, D7141-149, D7141-150, D8326-002]
principles: [P1, P3, P4, P8, P9]
read-first: []
invariants:
  - id: SRC-1
    rule: "Run search and indexing offline using only manifest-verified bundled models and WASM runtime (REQ-SEC-009, REQ-SEC-450, REQ-SEC-464)."
    check: REQ-SEC-464
  - id: SRC-2
    rule: "Keep search queries read-only against the library and search index and stop at the 2 s bound (REQ-SRC-084, REQ-SRC-258)."
    check: REQ-SRC-084
  - id: SRC-3
    rule: "Keep query text, snippets, record text, and vectors out of product logs and settings, logging search.completed with only its seven typed aggregate and status attributes (REQ-SEC-456, REQ-SEC-474)."
    check: REQ-SEC-456
  - id: SRC-4
    rule: "Pass query-mapper output to FTS5 exclusively as one bound MATCH parameter and filter values as bound parameters (REQ-SEC-457, REQ-SEC-473)."
    check: REQ-SEC-457
  - id: SRC-5
    rule: "Open the derived search index with defensive mode on and trusted_schema off while excluding native inference addons in v0.1 (REQ-SEC-453, REQ-SEC-455)."
    check: REQ-SEC-455
  - id: SRC-6
    rule: "Open viewsesh.db read-only from search and index processes without acquiring the writer lock (REQ-SRC-111, REQ-SRC-198)."
    check: REQ-SRC-111
---

# Search and indexing

Governing spec: `rfcs/0012-search.md` (`REQ-SRC-001` to `254`,
`REQ-SRC-258` to `357`, `REQ-SEC-450` to `471`, `REQ-SEC-473` to `474`).
Search design background lives in `docs/research/7141-61-search-research.md`
(consult on demand to stay within context budgets).

## Core orders

- Run keyword and semantic search offline with the build-bundled,
  SHA-256-verified model (`granite-embedding-97m-multilingual-r2`, int8)
  and `onnxruntime-web` WASM plus `@huggingface/tokenizers` (`SRC-1`,
  D7141-106, D7141-109, D7141-110).
- Keep the evidence database read-only from search and index processes,
  hold `index/search.lock` for index writes, and support Pause, Resume,
  and Reindex (`SRC-6`, D7141-116, D7141-123, D7141-126).
- Bound every query at 2 s with read-only execution (`SRC-2`) and pass
  every FTS5 query and filter strictly as bound parameters (`SRC-4`).
- Log `search.completed` with strictly its seven typed aggregate and status
  attributes (`SRC-3`, `REQ-SEC-474`), send CLI unavailable-semantic warnings
  to standard error rather than product logs (`REQ-SRC-357`, `D8326-002`), and
  harden the search SQLite connection with defensive mode on (`SRC-5`).
- Keep `search.semantic` on by default as a modular alpha in v0.1 and
  judge performance on the commander's Mac (D7141-147, D7141-148,
  D7141-149, D7141-150).
