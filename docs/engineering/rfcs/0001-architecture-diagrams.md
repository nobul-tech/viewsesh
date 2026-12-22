# RFC-0001 Diagrams: Architecture

- Supplement to: [RFC-0001](../../../rfcs/0001-architecture.md)
- Normative status: Non-normative reference (requirements live exclusively in
  RFC-0001)

## FIG-0001-01

Package and process component map for RFC-0001 (Design, "Components"):

```text
packages/core      adapters, store, dedup, provenance, verify, export model,
                   the text renderer's transformations and the content
                   renderer's syntax tree (D7141-072)
                   no Electron, DOM or network imports (lint rule)
packages/cli       viewsesh CLI over core; ships the HTML export viewer;
                   never touches the network
apps/desktop
  main             windows, app:// protocol, IPC router, dialogs, path tokens,
                   request blocking, writing-job queue, CLI launcher entry
                   (--cli), update scheduler and install module (RFC-0010),
                   pending process-exit entries; opens no database file
                   outside --cli mode (REQ-STO-007)
  utility process  core: ingest, store, verify, session exports; no
                   search in the app (RFC-0012); takes the writer lock
                   per writing job and appends process-exit entries
                   (node:sqlite is synchronous)
  parse process    one per foreign SQLite source set: no library handle,
                   streams records to the utility process (RFC-0002 REQ-SEC-060)
  update process   one per update check, then ended: the only network client,
                   to GitHub only; no library handle; never in --cli mode
                   (RFC-0010, "Process")
  search process   answers every search, read-only, normal priority; a
                   query worker thread embeds queries (RFC-0012)
  index process    lowest priority: embeddings, in index worker threads,
                   and keyword helpers; reads viewsesh.db read-only;
                   writes index/search.db (RFC-0012)
  preload          typed bridge; File objects to path tokens via the main
                   process
  renderer         React 19 + TanStack Virtual; no Node, no network
```
