# RFC-0012 Diagrams: Search

- Supplement to: [RFC-0012](../../../rfcs/0012-search.md)
- Normative status: Non-normative reference (requirements live exclusively in
  RFC-0012)

ASCII architecture and pipeline figures separated from
[RFC-0012](../../../rfcs/0012-search.md) (`FIG-0012-01` and `FIG-0012-02`).

## FIG-0012-01

Process boundaries and roles for search and indexing (RFC-0012 Design,
"Processes").

```text
main process     starts the search and index processes, reports
                 finished writing jobs
core utility     writing jobs (RFC-0001, RFC-0002), keyword-index merges
                 and Rebuild Keyword Index; answers no search
search process   normal priority, read-only: keyword leg, filters,
                 fusion, snippets, Context; restarted on exit
  query worker   worker thread: query embedding, binary scan, rescoring
index process    lowest priority, set by itself: vocabulary helpers,
                 batch commits; reads viewsesh.db read-only; the only
                 index/search.db writer
  index workers  worker threads: each embeds whole batches, one runtime
                 thread and one input per inference
CLI search       both legs in its own process; writes nothing
CLI index        the index process's work on one thread, and --reindex,
                 under index/search.lock; --pause, --resume and
                 --rebuild-keyword-index without that lock
```

## FIG-0012-02

Shared search-process and CLI `search` fusion pipeline (RFC-0012 Design,
"Fusion").

```text
keyword leg  -> collapse/dedup -+
                                +-> groups -> strategy -> re-rank -> window
semantic leg -> collapse/dedup -+   (T0       (method ID, (identity  (offset,
                                    first)    pure, per   in v0.1)   limit)
                                              group)                    |
  +---------------------------------------------------------------------+
  v
result model (typed, versioned, no score)
  +-> app: presentation component (RFC-0011)
  +-> CLI: plain lines, --json
```
