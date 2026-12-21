# Working in rfcs/

Read [RFC-0000](0000-rfc-process.md) and
[agents/rules/rfcs.md](../agents/rules/rfcs.md) before writing or changing an
RFC. They define the process, requirement ID ranges, template, and review
rules.

Keep RFCs concise within the `REQ-HRN-254` profile budgets (D8326-003): fill
the template's sections with requirements and design decisions, and keep only
the latest three `Versions:` entries inline. Place bulky non-normative
reference material (`diagrams`, `examples`, `reference`, `rollout`, `history`)
in `docs/engineering/rfcs/<NNNN>-<slug>-<kind>.md` with permanent H2 IDs
(`FIG-`, `EX-`, `REF-<NNNN>-<NN>`) cited from the owning RFC (D8326-004). Use
`npm run rfc` for addressable RFC reads (RFC-0036, D8326-005).
