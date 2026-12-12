---
description: "Session, HTML, Markdown, JSON, PDF, and PNG export rules across core, CLI, and desktop."
paths:
  - "packages/core/src/export/**"
  - "packages/cli/src/export/**"
  - "apps/desktop/src/export/**"
rfcs:
  - "rfcs/0009-session-exports.md"
  - "rfcs/0006-exports-and-bates-numbering.md"
  - "rfcs/0001-architecture.md#Exports"
decisions: [D7141-008, D7141-018, D7141-038, D7141-047, D7141-068, D7141-072, D7141-091]
principles: [P1, P3, P7, P8, P10]
read-first: ["docs/methodology.md"]
invariants:
  - id: EXP-1
    rule: "Render HTML and PDF exports exclusively through the session view allow-listed content renderer from record bytes (REQ-EXP-008, REQ-EXP-014, D7141-072)."
    check: REQ-EXP-014
  - id: EXP-2
    rule: "Record every export in one custody entry listing every file hash and page count while keeping rendered output out of the library (REQ-EXP-021, REQ-EXP-211)."
    check: REQ-EXP-021
  - id: EXP-3
    rule: "Produce byte-identical session, data, and index files across app and CLI for identical inputs and custody head (REQ-EXP-220)."
    check: REQ-EXP-220
  - id: EXP-4
    rule: "Escape every transcript-derived value for its HTML, Markdown, or JSON context and enforce the export CSP (REQ-EXP-006, REQ-EXP-007, REQ-SEC-252, REQ-SEC-255)."
    check: REQ-SEC-255
  - id: EXP-5
    rule: "Write exports to .partial names inside the user-chosen destination and rename only after custody commits while streaming under 512 MiB (REQ-SEC-258, REQ-SEC-260, REQ-SEC-265)."
    check: REQ-SEC-258
  - id: EXP-6
    rule: "Build export folder, file, and zip entry names exclusively from fixed layout names and sanitized stems (REQ-SEC-250, REQ-SEC-251)."
    check: REQ-SEC-250
---

# Exports

Read `docs/methodology.md` ("Rendering and its transformations", "Markdown
export") before changing export code (D7141-018). Governing specs live in
`rfcs/0009-session-exports.md` (`REQ-EXP-200` to `REQ-EXP-226`,
`REQ-SEC-250` to `REQ-SEC-265`), `rfcs/0006-exports-and-bates-numbering.md`
(`REQ-EXP-100` to `REQ-EXP-108`, `REQ-SEC-200` to `REQ-SEC-201`), and
`rfcs/0001-architecture.md` ("Exports").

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
