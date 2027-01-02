# Working in rfcs/

Directory guide for `rfcs/`, extending [AGENTS.md](../AGENTS.md). Read
[RFC-0000](0000-rfc-process.md), [README.md](README.md),
[TEMPLATE.md](TEMPLATE.md) and [agents/rules/rfcs.md](../agents/rules/rfcs.md)
before writing or changing an RFC or a companion supplement under
`docs/engineering/rfcs/`.

- Keep RFCs lean within the soft `REQ-HRN-294` profile budgets (`D8326-003`,
  `D2f16-048`): fill the template with testable EARS requirements,
  `D40ff-008` failure actions (`REQ-GOV-020`) and design decisions, keep at
  most the latest three `Versions:` entries inline (`REQ-GOV-016`) and list
  companion supplements under `## Supplements`.
- Place bulky non-normative material in
  `docs/engineering/rfcs/<NNNN>-<slug>-<kind>.md`, following
  [RFC-0000](0000-rfc-process.md#companion-supplements-and-version-history)
  for the six kinds, three-line non-normative header, permanent H2 IDs,
  omitted `## Sources` H2 and zero normative `REQ-*` tables (`REQ-GOV-017` to
  `019`, `REQ-RDR-013`, `D8326-004`, `D8326-010`, `D8326-014`).
- Before amending an RFC, read its held file (`npm run rfc -- <N> --held`,
  or open it directly);
  every amendment, mechanical or not, applies and moves every pending row,
  and a one- or two-word wording fix joins the queue instead of its own
  pull request, as
  [HELD-TEMPLATE.md](../docs/engineering/reviews/HELD-TEMPLATE.md) states
  (`REQ-GOV-035`, `D2f16-035`).
- Read RFCs and supplements via `npm run --silent rfc --` (`--toc`,
  `--section`, `--req`, `--full`) for lossless addressable slices, and filter
  the compiled catalog with `--list` or `--query` (Proposed
  [RFC-0036](0036-rfc-reader.md), `RFC-0040 REQ-GOV-064`, `D8326-005`).
- Consult `docs/engineering/active-decisions.md` for active decisions and
  `docs/decisions.md` for full rationale history. After RFC, frontmatter or
  index edits, regenerate derived governance indexes via
  `npm run governance:sync` and verify links and identifiers with
  `npm run check:refs` and `npm run audit:refs`
  ([RFC-0040](0040-governance-lifecycle.md), `P25`).
