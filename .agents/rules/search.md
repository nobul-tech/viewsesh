---
trigger: model_decision
description: "Offline keyword and semantic search and indexing rules for packages/core. (paths: packages/core/src/search/**, packages/core/src/index/**)"
---

<!-- Generated from agents/rules/search.md (REQ-HRN-269);
     edit the source and run npm run agents:sync. -->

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
