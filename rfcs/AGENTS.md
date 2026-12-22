# Working in rfcs/

Read [RFC-0000](0000-rfc-process.md) and
[agents/rules/rfcs.md](../agents/rules/rfcs.md) before writing or changing an
RFC or a companion supplement under `docs/engineering/rfcs/`. They define the
process, requirement ID ranges, template, supplement taxonomy and review rules.

Keep RFCs lean within `REQ-HRN-254` profile budgets (`D8326-003`): fill the
template sections with testable EARS requirements, `D40ff-008` failure actions
and design decisions, and retain at most the latest three `Versions:` entries
inline (`REQ-GOV-016`, `REQ-GOV-020`).

Place bulky non-normative material in
`docs/engineering/rfcs/<NNNN>-<slug>-<kind>.md` using the six closed kinds
(`diagrams`, `examples`, `reference`, `rollout`, `history`, `test-plan`), the
three-line non-normative header, permanent H2 IDs (`FIG-`, `EX-`, `REF-`,
`TC-<NNNN>-<NN>` or `## Versions` for `history`), zero `## Sources` H2 and zero
normative `REQ-*` tables (`REQ-GOV-017` to `019`, `REQ-RDR-013`, `D8326-004`,
`D8326-010`, `D8326-014`). List supplements under `## Supplements` in the
owning RFC and use `npm run rfc` (`--toc`, `--section`, `--req`, `--full`) for
addressable verbatim reads (`RFC-0036`, `D8326-005`).
