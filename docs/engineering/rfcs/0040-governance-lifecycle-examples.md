# RFC-0040 Examples: Unified governance lifecycle

- Supplement to: [RFC-0040](../../../rfcs/0040-governance-lifecycle.md)
- Normative status: Non-normative reference (requirements live exclusively in
  RFC-0040)

## EX-0040-01

Valid post-migration RFC YAML frontmatter blocks (`Proposed` and `Accepted`)
and rejected malformed inputs (`REQ-GOV-060`, `REQ-GOV-061`, `REQ-GOV-062`).

Valid `Proposed` RFC header (omits `title:`, `decisions:`, `not_for:`,
`accepted_date`, `accepted_by`):

```yaml
---
rfc: "0040"
status: Proposed
created: "2026-12-27"
version: "1.0"
target: v0.0
description: "Unifies five governance entities via inline links, strict RFC frontmatter, compiled indexes and diff-derived PR checks."
authors:
  - "mission M2ffd-006-rfc0040-governance-lifecycle for session commander 2ffd (OpenCode)"
requires:
  - "0000"
  - "0005"
supersedes: []
superseded_by: []
---

# RFC-0040: Unified governance lifecycle
```

Valid `Accepted` RFC header (conditionally requires `accepted_date` and
`accepted_by`):

```yaml
---
rfc: "0008"
status: Accepted
accepted_date: "2026-12-09"
accepted_by: D7141-107
created: "2026-12-09"
version: "1.37"
target:
  - v0.0
  - v0.1
description: "Repository workspace layout, toolchain pins, CI checks, inventory, packaging and release publication."
authors:
  - "mission 7141-33-repo-rfc for session commander 7141 (Claude Code)"
requires:
  - "0000"
  - "0007"
supersedes: []
superseded_by: []
---

# RFC-0008: Repository, build and release
```

Rejected frontmatter samples (each exits 1 fail-closed):

```text
1. Unknown key `title: "RFC-0040"` -> rejected (triggers MD025; omit title:)
2. Unknown key `decisions: [D2ffd-001]` -> rejected (single-arrow REQ->D only)
3. Unquoted `rfc: 0040` or `version: 1.0` -> rejected (explicit quoted string required)
4. `status: Accepted` missing `accepted_by` -> rejected (conditional field required)
5. `status: Proposed` with `accepted_date: "2026-12-27"` -> rejected (forbidden when Proposed)
6. `description:` with 251 chars or `[link](x.md)` or `<tag>` -> rejected
7. YAML anchor `&a` / alias `*a` / nested map / tab indentation -> rejected
```

## EX-0040-02

Compiled derived index output snapshots from `npm run governance:sync`
(`REQ-GOV-071` to `REQ-GOV-074`).

Compact 5-column passive `docs/engineering/rfc-summary.md` excerpt:

```markdown
<!-- Generated from rfcs/ by npm run governance:sync (RFC-0040 REQ-GOV-071);
     edit the source and run npm run governance:sync. -->

# RFC summary

Query full sections with `npm run --silent rfc -- <N> --toc|--section|--req|--full`
or machine index `docs/engineering/rfc-index.json`.

| RFC | Status | Ver | Requirements | Description |
| --- | --- | --- | --- | --- |
| [0000](../../rfcs/0000-rfc-process.md) | Accepted | v1.6 | GOV-001..028 | **RFC-lite process** — Propose, accept, amend, review and trace testable requirements. |
| [0001](../../rfcs/0001-architecture.md) | Accepted | v1.22 | CLI-001..028, EXP-001..025, SEC-001..049, 400..401, STO-001..009, 050..057, UI-001..121 | **Architecture** — Electron desktop viewer and CLI over one offline TypeScript core. |
| [0040](../../rfcs/0040-governance-lifecycle.md) | Proposed | v1.0 | GOV-050..056, 060..065, 070..076, 080..086, 090..093, 100 | **Unified governance lifecycle** — Single-arrow five-entity graph, strict RFC frontmatter, compiled indexes and ref checks. |
```

`docs/engineering/rfc-index.json` entry excerpt (`schemaVersion: 1`):

```json
{
  "schemaVersion": 1,
  "rfcs": [
    {
      "rfc": "0040",
      "file": "rfcs/0040-governance-lifecycle.md",
      "title": "Unified governance lifecycle",
      "status": "Proposed",
      "accepted_date": null,
      "accepted_by": null,
      "created": "2026-12-27",
      "version": "1.0",
      "target": ["v0.0", "v0.1"],
      "description": "Unifies five governance entities via inline links, strict RFC frontmatter, compiled indexes and diff-derived PR checks.",
      "chars": 34210,
      "open_questions": 0,
      "requirements_by_domain": {
        "GOV": { "active": 32, "superseded": 0, "ranges": ["050..056", "060..065", "070..076", "080..086", "090..093", "100"] }
      },
      "decisions": ["D2882-019", "D2ffd-001", "D2ffd-002", "D2ffd-003", "D2ffd-004", "D2ffd-005", "D40ff-008", "D7141-051", "D7141-056", "D8326-013", "D8326-023", "D8326-024", "D8efc-001", "D8efc-004"],
      "requires": ["0000", "0005"],
      "required_by": [],
      "supersedes": [],
      "superseded_by": [],
      "supplements": [
        { "kind": "diagrams", "file": "docs/engineering/rfcs/0040-governance-lifecycle-diagrams.md", "permanentIds": ["FIG-0040-01", "FIG-0040-02"] },
        { "kind": "examples", "file": "docs/engineering/rfcs/0040-governance-lifecycle-examples.md", "permanentIds": ["EX-0040-01", "EX-0040-02", "EX-0040-03"] },
        { "kind": "test-plan", "file": "docs/engineering/rfcs/0040-governance-lifecycle-test-plan.md", "permanentIds": ["TC-0040-01", "TC-0040-02"] }
      ]
    }
  ]
}
```

Compact `docs/engineering/active-decisions.md` excerpt:

```markdown
<!-- Generated from docs/decisions.md by npm run governance:sync (RFC-0040 REQ-GOV-074);
     edit docs/decisions.md and run npm run governance:sync. -->

# Active decisions

Active decisions: 411 | Superseded decisions: 11 (full audit log and verbatim
`Source` records live in [docs/decisions.md](../decisions.md)).

| ID | Date | By | Decision | Rationale |
| --- | --- | --- | --- | --- |
| D2ffd-001 | 2026-12-27 | commander | Eliminate manual shadow supersession CSV ledgers... | Independent audit of all six `357-*.csv` shadow ledgers showed... |
```

## EX-0040-03

`check:refs`/`audit:refs` diagnostics, audited waivers and diff-derived pull
request transition examples (`REQ-GOV-080` to `REQ-GOV-092`).

Blocking `Found:`/`Fix:`/`Retest:` diagnostic output:

```text
Found: rfcs/0016-change-delivery-lifecycle.md:256 [superseded-req] cites superseded requirement REQ-PRC-012 (superseded by REQ-GOV-023).
Fix: RFC author replaces REQ-PRC-012 with active successor REQ-GOV-023 (or marks explicit lineage syntax).
Retest: npm run check:refs -- rfcs/0016-change-delivery-lifecycle.md

Found: rfcs/0007-agent-attestation.md:81 [rfi-citation] cites session-relative RFI 7141-82 across wrapped lines.
Fix: RFC author replaces RFI 7141-82 with its governing permanent D* or #<n> identifier (retaining RFI provenance strictly in docs/decisions.md Source).
Retest: npm run check:refs -- rfcs/0007-agent-attestation.md
```

Valid and rejected remediation waivers (`REQ-GOV-085`):

```markdown
<!-- Valid waiver (specific token, reason >= 10 non-placeholder chars) -->
<!-- check-refs-allow: REQ-HRN-028 — historical migration example explaining retired parity hook -->

<!-- Rejected: wildcard target -->
<!-- check-refs-allow: * — ignore everything in this section -->

<!-- Rejected: short or placeholder reason -->
<!-- check-refs-allow: D7141-050 — TBD -->
```

Conditional `## Decision rollout` for a zero-impact or historical-backfill
decision edit (`REQ-GOV-090`, `REQ-GOV-092`):

```markdown
## Decision rollout

None — historical `superseded_by` backfill on pre-existing `docs/decisions.md`
rows per `D8efc-001`; active obligations and implementation code stay unchanged.
```
