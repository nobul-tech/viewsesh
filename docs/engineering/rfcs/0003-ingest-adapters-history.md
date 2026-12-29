# RFC-0003 Version history: Ingest adapters

- Supplement to: [RFC-0003](../../../rfcs/0003-ingest-adapters.md)
- Normative status: Non-normative reference (requirements live exclusively in
  RFC-0003)

## Versions

- v1.7 (2026-12-13, mission 65ce-25-ingest-conformance, writer
  65ce-25-3-os-metadata-skip; by pull request, D7141-056): follows
  D65ce-036 and D65ce-037 (the commander, 2026-12-13; recorded by mission
  65ce-11 in the [decision log](../../decisions.md)). Adds REQ-ING-039
  (a `.DS_Store` or `._*` file is neither claimed nor opened, before the
  credential list and every claim rule) and REQ-ING-040 (its occurrence is
  recorded as skipped with reason `os-metadata`, since RFC-0002
  REQ-PRV-010 records every directory entry); "Claim rules" tries those
  names first, so a file the credential list also matches is skipped, not
  stored on opt-in (REQ-SEC-107, RFC-0002 REQ-PRV-033); one test-plan
  row. Table separator rows take spaced pipes (markdownlint MD060,
  D7141-049). Doc review 07b6-1-doc-review-0003: the decisions are cited
  by ID, their words kept in the decision log. Compliance review
  07b6-2-compliance: the credential-list precedence is stated, and a
  directory named `._d` is tested.
- v1.6 (2026-12-10, mission 7141-83-accept, writer 745c-8): the fixes of
  conformance review 745c-3 for acceptance. Each requirement that held
  more than one obligation keeps its first, and the others move to new IDs
  (W7 to W22): REQ-ING-021 from 002, 022 and 023 from 004, 024 from 005,
  025 and 026 from 006, 027 from 007, 028 from 008, 029 from 009, 030 from
  010, 031 from 012, 032 from 013, 033 from 014, 034 from 015, 035 from
  019, 036 from 020; REQ-SEC-103 to 105 from 100, 106 and 107 from 101,
  108 and 109 from 102. Citations of RFC-0002's split IDs name REQ-PRV-054
  and 050 (W1 to W3). REQ-ING-001 names the field catalog beside the field
  map, and "Field maps and catalogs" says what a field map is (W4);
  REQ-ING-003 says how the credential list matches paths (W5). REQ-ING-002,
  007, 009, 010 and 012 are tagged `[example]`, and a test row over
  generated inputs proves 003, 006, 008, 011 and 013 (W6). "Time" gives an
  epoch integer zone source `written` (W14); a third departure from the
  research: plain-transcript records are not marked derived (W23).
  Session commander rulings, review after: new REQ-ING-037 and 038, a
  render role and a tab width per catalogued field, which RFC-0001 reads
  (745c-10; the seven roles are the parts that RFC-0001 REQ-UI-061 and its
  Unresolved question name, in 7141-83-accept's reading, review after);
  REQ-SEC-107 leaves a credential-list entry unclaimed under a claim rule,
  on opt-in too (745c-11); REQ-ING-016 and 017 run when `viewsesh verify`
  runs (745c-12); a source role outside the six gives role `none`, with an
  `unknown-role` case per adapter that copies a source role (745c-13); a
  set whose identity row is missing, empty or not the only one has no
  identity (REQ-ING-024, 745c-14); the claim order is credential list,
  sidecar rows, preserved-file rows, then the other rows in table order,
  and `conversations/store.db` joins the near misses (745c-15). Doc review
  745c-11-docrev: wrapping, and the claim order as a numbered list.
  Re-check 745c-12 of the changed lines (in place of a design round,
  D7141-086): REQ-SEC-103 is one clause (R6) and REQ-ING-021's subject is
  the adapter (R7). The fixture cases the test plan now names, and the
  `case.json` citations of the moved parts, follow in the fixtures (R8).
- v1.5 (2026-12-09, mission 2e00-14-amend-rfc1): follows
  [RFC-0012](../../../rfcs/0012-search.md), "Changes other documents need":
  REQ-ING-001's field map gives each field its search role (`text`, `tool`,
  `harness` or `none`; RFC-0012 REQ-SRC-007, 023, 105). The ID keeps its number
  while this RFC is Proposed. Doc review 2e00-18's author items: "Field maps and
  catalogs" gives `catalog.json` each field's search role, and the REQ-ING-001
  test row checks that every field carries one.
- v1.4 (2026-12-09, doc review dcbb-4-doc-0003): the test plan names the
  Claude Code input directories `cc-<case>/`, takes `session-2x` from
  7141-20 rather than the 7141-2 builder, and links the fixture rules;
  content signatures are tried in table order; `polymorphic` and
  `cursor-cli/plain-transcript` join the rows their cases prove.
- v1.3 (2026-12-09, mission 7141-44-rfc-sync): the test plan names the
  synthetic cases of `fixtures/synthetic/` (mission 7141-41), the 63/64-line
  router boundary and the identity tie case among them; adapter versions
  are `MAJOR.MINOR.PATCH`, and a newer one adds a parse beside the old
  records (RFC-0002 v1.8, "Adapter upgrades").
- v1.2 (2026-12-08): D7141-053 settles two open questions: Codex ships in
  v0.1 on fixtures, and field maps may name fields from vendor descriptors.
- v1.1 (2026-12-08): doc-review answers: departures from the research
  stated, later adapters listed, a leading-dot rule for credential names,
  Antigravity role order, all 13 Codex kinds, Codex thread and session
  IDs.
- v1.0 (2026-12-08): first version, from research notes 7141-1, 7141-2,
  7141-3, 7141-17 and 7141-20.
