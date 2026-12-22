# RFC-0000 Diagrams: RFC-lite process

- Supplement to: [RFC-0000](../../../rfcs/0000-rfc-process.md)
- Normative status: Non-normative reference (requirements live exclusively in
  RFC-0000)

Governance ASCII diagrams preserved verbatim from the session `2432`
consolidation handoff (`357-rfc-consolidation-handoff-2432.md`, private
checkpoint lines 1110–1120 and 1125–1145; audited in
[357-consolidation-report.md](../357-consolidation-report.md) section 4;
`D8326-004`, `D8326-014`).

## FIG-0000-01

Decision propagation tree illustrating downstream artifact classes traced under
[RFC-0000 Impact](../../../rfcs/0000-rfc-process.md#impact) (`REQ-GOV-008`,
`REQ-GOV-009`).

```text
Decision
  ├── Design principles
  ├── RFC requirements
  ├── Area rules
  ├── Skills and prompts
  ├── Harness implementations
  ├── Tests and evaluations
  ├── Documentation
  └── Outstanding issues
```

## FIG-0000-02

Supersession lifecycle flow separating adoption, reconciliation,
implementation, testing and operational verification under
[RFC-0000 Evidence model](../../../rfcs/0000-rfc-process.md#evidence-model)
(`REQ-GOV-005` to `REQ-GOV-010`, `Df9cf-061`).

```text
Decision established
        |
        v
Prior obligations identified
        |
        v
Supersession determined
        |
        v
Specifications reconciled
        |
        v
Implementation updated
        |
        v
Tests and evaluations completed
        |
        v
Operational verification
```
