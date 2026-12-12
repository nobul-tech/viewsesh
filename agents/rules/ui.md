---
description: "Desktop renderer, allow-listed rendering, provenance band, and WCAG 2.2 AA rules."
paths:
  - "apps/desktop/src/renderer/**"
rfcs:
  - "rfcs/0001-architecture.md#Session view"
  - "rfcs/0001-architecture.md#Content rendering (D7141-072)"
  - "rfcs/0011-user-interface.md"
decisions: [D7141-032, D7141-038, D7141-044, D7141-060, D7141-072, D7141-091]
principles: [P1, P2, P8, P10]
read-first: []
invariants:
  - id: UI-1
    rule: "Build every transcript element through the allow-listed renderer, keeping dangerouslySetInnerHTML, innerHTML, and raw HTML parsing out of renderer code (REQ-SEC-011, D7141-072)."
    check: REQ-SEC-011
  - id: UI-2
    rule: "Render every record from stored record bytes with control, bidi, and invalid-UTF-8 markers plus a raw-text toggle (REQ-UI-024, REQ-UI-026, REQ-UI-027, REQ-UI-060)."
    check: REQ-UI-024
  - id: UI-3
    rule: "Meet WCAG 2.2 AA in light, dark, and forced-colours themes with zero automated accessibility violations and full keyboard operation (REQ-UI-215, REQ-UI-235, REQ-UI-236, D7141-060)."
    check: REQ-UI-236
  - id: UI-4
    rule: "Update the provenance band in the same renderer commit as visible scroll changes and show an updating marker when out of sync (REQ-UI-106, REQ-UI-107)."
    check: REQ-UI-107
  - id: UI-5
    rule: "Keep renderer state out of web storage, IndexedDB, Cache API, and cookies (REQ-PTH-015)."
    check: REQ-PTH-015
  - id: UI-6
    rule: "Word every integrity indicator strictly about bytes since ingest without admissibility or forensic-soundness terms (REQ-UI-029, REQ-UI-104, D7141-038)."
    check: REQ-UI-104
---

# UI and accessibility

Governing specs: `rfcs/0001-architecture.md` ("Session view", "Content
rendering (D7141-072)", `REQ-UI-001` to `REQ-UI-121`) and
`rfcs/0011-user-interface.md` (`REQ-UI-200` to `REQ-UI-242`,
`REQ-SEC-350` to `REQ-SEC-353`).

## Core orders

- Render transcript text strictly through the allow-listed element
  builder so embedded HTML, links, images, and URLs stay inert text with
  uncoloured code in v0.1 (`UI-1`, D7141-072, D7141-091, P10).
- Render record content directly from stored bytes with visible markers
  for control, bidi, and invalid-UTF-8 sequences and a one-toggle raw
  text view (`UI-2`, P2).
- Keep the toggleable provenance band synchronized with every painted
  frame commit across light, dark, and export tokens (`UI-4`, D7141-032,
  D7141-044).
- Meet WCAG 2.2 AA with full keyboard reachability, at least 2 CSS px
  high-contrast focus indicators, and zero automated accessibility
  violations across themes (`UI-3`, `REQ-UI-220`, D7141-060, P1).
- Keep browser storage APIs unused in the renderer (`UI-5`) and describe
  integrity strictly in terms of bytes since ingest (`UI-6`, D7141-038).
