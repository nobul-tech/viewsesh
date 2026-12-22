# RFC-0011 Rollout: User interface

- Supplement to: [RFC-0011](../../../rfcs/0011-user-interface.md)
- Normative status: Non-normative reference (requirements live exclusively in
  RFC-0011)

## REF-0011-01

Completed companion document changes for `RFC-0011`.

Made with this RFC: [rfcs/README.md](../../../rfcs/README.md) (its index row and
ranges), [RFC-0004](../../../rfcs/0004-threat-model.md) v1.16 (T2, T3 and T8 map
REQ-SEC-350 to 352) and v1.18 (T2 maps REQ-SEC-353), and
[RFC-0001](../../../rfcs/0001-architecture.md) v1.13 (its band test row enters
overscan rows with Enter, as REQ-UI-217 says).
[RFC-0009](../../../rfcs/0009-session-exports.md) v1.7 made its REQ-EXP-200 to
202 test row follow REQ-UI-236's check (mission 7141-72).
[docs/features.json](../../features.json) registers this RFC's feature groups
(`F-UI-200`, `F-UI-215`, `F-UI-225`, `F-UI-238`, `F-SEC-350`), all `failing`
at `3a14a95d` while issues #204, #205, #212, #214, #221 and #306 stay open.
