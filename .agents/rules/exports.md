---
trigger: model_decision
description: "Session, HTML, Markdown, JSON, PDF, and PNG export rules across core, CLI, and desktop. (paths: packages/core/src/export/**, packages/cli/src/export/**, apps/desktop/src/export/**)"
---

<!-- Generated from agents/rules/exports.md (REQ-HRN-269);
     edit the source and run npm run agents:sync. -->

# Exports

Read `docs/methodology.md` ("Rendering and its transformations", "Markdown
export") before changing export code (D7141-018). Active v0.1 governing
specs live in `rfcs/0009-session-exports.md` (`REQ-EXP-200` to `REQ-EXP-226`,
`REQ-SEC-250` to `REQ-SEC-256`, `REQ-SEC-258` to `REQ-SEC-265`) and
`rfcs/0001-architecture.md` ("Exports"). Proposed v0.2
`rfcs/0006-exports-and-bates-numbering.md` stays outside active v0.1
requirements until accepted.

## Core orders

- Reuse the session view allow-listed renderer from stored record bytes
  with uncoloured code blocks in v0.1 (`EXP-1`, D7141-072, D7141-091).
- Write deterministic, byte-identical session, data, and index files from
  both app and CLI, bundling multi-session exports as one zip (`EXP-3`,
  D7141-068).
- Append export custody entries in one transaction while storing zero
  rendered output in the library (`EXP-2`, D7141-008, D7141-047).
- Escape every transcript-derived value, carry the strict export CSP, and
  keep export paths restricted to fixed layout names and sanitized stems
  (`EXP-4`, `EXP-6`, P10).
- Stream exports under 512 MiB into `.partial` files inside the chosen
  destination and rename atomically after custody commits (`EXP-5`).
- Attach `REQ-PRV-027` attestation wording without admissibility claims
  (D7141-038, P8).
