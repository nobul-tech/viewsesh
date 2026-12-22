# RFC-0005 Diagrams: Agent harness

- Supplement to: [RFC-0005](../../../rfcs/0005-agent-harness.md)
- Normative status: Non-normative reference (requirements live exclusively in
  RFC-0005)

## FIG-0005-01

Selection-before-measurement reading and recovery flow for `REQ-HRN-173`
(`D2432-003`, `Df9cf-036`, `Df9cf-047`, `Df9cf-048`, `Df9cf-052`):

```text
Mission objectives
        |
        v
Determine applicable obligations
        |
        v
Construct complete reading list
        |
        v
Measure cumulative context requirements
        |
        v
Demonstrated physical constraint?
        |
   +----+----+
   |         |
  Yes        No
   |         |
   v         v
Report     Read everything
impact     required
   |
   v
Recommend resolution
and request direction
```

## FIG-0005-02

Hook-writer canonical sources, sync targets and runtime relationship for
`REQ-HRN-174` (`Df9cf-038`, `Df9cf-062`):

```text
  Hook-writer skill
  How to perform the work
           |
  Hook-writer profile
  What context is required
           |
  Hook-writer prompt
  What the role must accomplish
           |
           v
     npm run agents:sync
           |
     +-----+-----+-----+
     |     |     |     |
    CC    AG    CU    CD
     |     |     |     |
  Native agent definitions
           |
           v
  Mission-specific assignment
           |
           v
  Running hook-writer agent
```
