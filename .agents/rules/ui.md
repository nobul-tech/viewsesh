---
trigger: model_decision
description: "Desktop renderer, allow-listed rendering, provenance band, and WCAG 2.2 AA rules. (paths: apps/desktop/src/renderer/**)"
---

<!-- Generated from agents/rules/ui.md (REQ-HRN-269);
     edit the source and run npm run agents:sync. -->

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
