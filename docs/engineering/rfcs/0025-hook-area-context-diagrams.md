# RFC-0025 diagrams

- Status: Informative diagrams for
  [RFC-0025](../../../rfcs/0025-hook-area-context.md) (`Proposed`)
- Created: 2026-12-21
- Authors: mission Mb34e-001-context-hooks for M8326-005-hook-specifications
  (Antigravity), adopting `D8326-004`

ASCII selection, lifecycle and operation-matching diagrams separated from
RFC-0025 (`FIG-0025-01` through `FIG-0025-03`).

## FIG-0025-01

Area selection example for `provenance`, showing the guidance, required
sources, principles and decisions preserved during migration from static
`area-rules` (`Df9cf-041`, `RFC-0017 REQ-HEN-021`).

```text
Area
    provenance

Applicable guidance
    Provenance and hashing

Required sources
    docs/methodology.md
    RFC-0002 applicable sections
    RFC-0001 applicable sections

Applicable principles
    P2, P6, P7, P8

Applicable decisions
    D7141-006
    D7141-011
    D7141-018
    D7141-030
    D7141-038
```

## FIG-0025-02

Area activation bound to the current assignment and restored across compaction
through `required-context` (`RFC-0024`, `Df9cf-041`).

```text
Agent accesses provenance code
               |
               v
       area-context fires
               |
               v
       Provenance activated
               |
               v
     Agent reads required sources
               |
               v
     Applicable area recorded
               |
          Compaction
               |
               v
      required-context fires
               |
               v
      Restore mandatory context
      and active area references
               |
               v
      Agent reads fresh sources
```

## FIG-0025-03

Operation matching, static shell inspection, duplicate suppression and
late-guidance decision flow (`D2432-005`, `Df9cf-041`).

```text
Native tool event (read, write, edit, patch, move/copy, search, shell)
                                 |
                                 v
            Extract target paths without shell execution
                                 |
           +---------------------+---------------------+
           |                                           |
     Opaque target?                             Resolved path(s)
           |                                    (both ends on move/copy)
           v                                           |
   Emit limitation notice                              v
   (allow operation)                      Match area globs & **/AGENTS.md
                                                       |
                                          +------------+------------+
                                          |                         |
                                      No match               Matched area(s)
                                          |                         |
                                          v                         v
                                    Native empty           Active in current
                                    allow response         generation & rev?
                                                                    |
                                                       +------------+------------+
                                                       |                         |
                                                      Yes                        No
                                                       |                         |
                                                       v                         v
                                                Suppress repeat      Can surface inject
                                                (REQ-HRN-025)        before operation?
                                                                             |
                                                                +------------+------------+
                                                                |                         |
                                                               Yes                        No
                                                                |                         |
                                                                v                         v
                                                       Inject area guidance     Allow under existing
                                                       + record active area     protections (D2432-005),
                                                                                report late gap & retest
```
