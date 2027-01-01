# RFC-0040 Examples: Unified governance lifecycle

- Supplement to: [RFC-0040](../../../rfcs/0040-governance-lifecycle.md)
- Normative status: Non-normative reference (requirements live exclusively in
  RFC-0040)

## EX-0040-01

Valid post-migration RFC YAML frontmatter blocks (`Proposed`, `Accepted` and
`Superseded` preserving acceptance history) plus rejected malformed inputs
(`REQ-GOV-060`, `REQ-GOV-061`, `REQ-GOV-062`).

Valid `Proposed` RFC header (omits `title:`, `decisions:`, `not_for:`,
`accepted_date`, `accepted_by`):

```yaml
---
rfc: "0040"
status: Proposed
created: "2026-12-27"
version: "1.7"
target:
  - v0.0
  - v0.1
description: "Unifies five governance entities via inline links, strict RFC frontmatter, compiled indexes and diff-derived PR checks."
authors:
  - "mission M2ffd-006-rfc0040-governance-lifecycle for session commander 2ffd (OpenCode), for the maintainer"
  - "v1.3–v1.7 by mission M1062-001-rfc0040-r3-and-pr for session commander 1062 (Antigravity)"
requires:
  - "0000"
  - "0005"
supersedes: []
superseded_by: []
---

# RFC-0040: Unified governance lifecycle
```

Valid `Accepted` RFC header (conditionally requires matched `accepted_date`
and RFC-specific `accepted_by`; `RFC-0021` illustrates conditional acceptance
recorded in `D65ce-063` on `2026-12-14` and fulfilled `2026-12-15`, valid
under `REQ-GOV-091`'s conditional `accepted_date >= decision.date` rule;
`Superseded` RFCs retain their matched pair to preserve acceptance history):

```yaml
---
rfc: "0021"
status: Accepted
accepted_date: "2026-12-15"
accepted_by: D65ce-063
created: "2026-12-13"
version: "1.6"
target:
  - v0.0
  - v0.1
  - v0.2
description: "Developer experience, dev build flavour, release candidates and repository sources standard."
authors:
  - "mission 65ce-14 for session commander 65ce (Claude Code)"
requires:
  - "0000"
  - "0008"
supersedes: []
superseded_by: []
---

# RFC-0021: Developer experience, development builds and releases
```

Rejected frontmatter samples (each exits 1 fail-closed):

```text
1. Unknown key `title: "RFC-0040"` -> rejected (triggers MD025; omit title:)
2. Unknown key `decisions: [D2ffd-001]` -> rejected (single-arrow REQ->D only)
3. Unquoted `rfc: 0040`, `created: 2026-12-27` or `version: 1.0` -> rejected
4. `status: Accepted` missing `accepted_by` -> rejected (conditional field required)
5. `status: Proposed` with `accepted_date: "2026-12-27"` -> rejected (forbidden when Proposed)
6. `description:` with 251 chars, `[link](x.md)`, `<tag>`, `\u202e` or C1 control -> rejected
7. Single quotes `'0040'`, `#` comment, UTF-8 BOM, `&a`/`*a`/`!tag`, `|`/`>`/`{}`, nested map or tabs -> rejected
```

## EX-0040-02

Compiled derived index snapshots and JSON CLI output from
`npm run governance:sync` (`REQ-GOV-072`, `074`, `075`, `077` and `078`).

Compact 5-column passive `docs/engineering/rfc-summary.md` excerpt (historical
pre-acceptance `v1.7` snapshot; exact 372-char header + active-only
multi-domain ranges; `RFC-0040` is now Accepted under `D1062-002`):

```markdown
<!-- Generated from rfcs/ by npm run governance:sync (RFC-0040 REQ-GOV-071);
     edit the source and run npm run governance:sync. -->

# RFC summary

Query full sections with `npm run --silent rfc -- <N> --toc|--section|--req|--full`
or machine index `docs/engineering/rfc-index.json`.

| RFC | Status | Ver | Requirements | Description |
| --- | --- | --- | --- | --- |
| [0000](../../rfcs/0000-rfc-process.md) | Accepted | v1.6 | GOV-001..003, 005..028 | **RFC-lite process** — Write testable requirements before code; propose, accept, amend and trace obligations through implementation and proof. |
| [0001](../../rfcs/0001-architecture.md) | Accepted | v1.22 | CLI-001, 003..028, EXP-001..009, 011..025, SEC-001..049, 400..401, STO-001..009, 050..057, UI-001..010, 013..121 | **Architecture** — Electron desktop viewer and CLI over one offline TypeScript core. |
| [0040](../../rfcs/0040-governance-lifecycle.md) | Proposed | v1.7 | GOV-050..053, 055, 060..065, 070..076, 080..086, 090..093, 100 | **Unified governance lifecycle** — Unifies five governance entities via inline links, strict RFC frontmatter, compiled indexes and diff-derived PR checks. |
```

`docs/engineering/rfc-index.json` entry excerpt (`schemaVersion: 1`,
historical pre-acceptance `v1.7` snapshot, byte-order-sorted keys,
illustrative `chars` value):

```json
{
  "rfcs": [
    {
      "accepted_by": null,
      "accepted_date": null,
      "authors": [
        "mission M2ffd-006-rfc0040-governance-lifecycle for session commander 2ffd (OpenCode), for the maintainer",
        "v1.3–v1.7 by mission M1062-001-rfc0040-r3-and-pr for session commander 1062 (Antigravity)"
      ],
      "chars": 95654,
      "created": "2026-12-27",
      "decisions": [
        "D1062-001",
        "D2432-001",
        "D2882-019",
        "D2ffd-001",
        "D2ffd-002",
        "D2ffd-004",
        "D2ffd-005",
        "D40ff-008",
        "D65ce-063",
        "D7141-051",
        "D8326-013",
        "D8326-023",
        "D8326-024",
        "D8efc-001",
        "D8efc-003",
        "D8efc-004"
      ],
      "description": "Unifies five governance entities via inline links, strict RFC frontmatter, compiled indexes and diff-derived PR checks.",
      "file": "rfcs/0040-governance-lifecycle.md",
      "in_links": ["0000", "0005", "0008", "0015", "0016", "0036"],
      "open_questions": 0,
      "out_links": ["0000", "0005", "0008", "0015", "0016", "0032", "0036"],
      "required_by": [],
      "requirements_by_domain": {
        "GOV": {
          "active": 30,
          "active_ranges": ["050..053", "055", "060..065", "070..076", "080..086", "090..093", "100"],
          "superseded": 0,
          "superseded_ids": []
        }
      },
      "requires": ["0000", "0005"],
      "rfc": "0040",
      "status": "Proposed",
      "superseded_by": [],
      "supersedes": [],
      "supplements": [
        { "file": "docs/engineering/rfcs/0040-governance-lifecycle-diagrams.md", "kind": "diagrams", "permanentIds": ["FIG-0040-01", "FIG-0040-02"] },
        { "file": "docs/engineering/rfcs/0040-governance-lifecycle-examples.md", "kind": "examples", "permanentIds": ["EX-0040-01", "EX-0040-02", "EX-0040-03"] },
        { "file": "docs/engineering/rfcs/0040-governance-lifecycle-history.md", "kind": "history", "permanentIds": [] },
        { "file": "docs/engineering/rfcs/0040-governance-lifecycle-test-plan.md", "kind": "test-plan", "permanentIds": ["TC-0040-01", "TC-0040-02"] }
      ],
      "target": ["v0.0", "v0.1"],
      "title": "Unified governance lifecycle",
      "version": "1.7"
    }
  ],
  "schemaVersion": 1
}
```

`docs/engineering/governance-index.json` excerpt (`schemaVersion: 1`,
historical pre-acceptance `v1.7` snapshot, byte-order-sorted keys, seven
independent `D2882-019` evidence stages). The snapshot predates the
top-level `overflows` array of `REQ-GOV-078`, which is `[]` when nothing is
over its cap and otherwise holds entries such as
`{ "excess": 1, "limit": 40000, "since": "0123456789ab", "size": 40001,
"subject": "docs/engineering/rfc-summary.md" }`, or with the subject
`docs/engineering/rfc-summary.md#RFC-0008` for a row over `1,000`:

```json
{
  "decisions": {
    "D2ffd-001": {
      "active": true,
      "by": "commander",
      "date": "2026-12-27",
      "id": "D2ffd-001",
      "linked_issues": ["#357", "#424"],
      "linked_requirements": ["REQ-BLD-234", "REQ-DLV-065", "REQ-GOV-027", "REQ-GOV-028", "REQ-GOV-051", "REQ-GOV-052", "REQ-GOV-053", "REQ-GOV-055", "REQ-GOV-073", "REQ-GOV-074", "REQ-GOV-075", "REQ-GOV-093"],
      "rationale": "Independent audit of all six 357-*.csv shadow ledgers showed zero agent-workflow visibility...",
      "superseded_by": null,
      "supersedes_back": ["D2432-002", "Df9cf-050", "Df9cf-061"]
    }
  },
  "features": {
    "F-GOV-003": {
      "decisions": ["D1062-001", "D2432-001", "D2882-019", "D2ffd-001", "D2ffd-002", "D2ffd-004", "D2ffd-005", "D40ff-008", "D65ce-063", "D7141-051", "D8326-013", "D8326-023", "D8326-024", "D8efc-001", "D8efc-003", "D8efc-004"],
      "id": "F-GOV-003",
      "requirements": ["REQ-GOV-050", "REQ-GOV-051", "REQ-GOV-052", "REQ-GOV-053", "REQ-GOV-055", "REQ-GOV-060", "REQ-GOV-061", "REQ-GOV-062", "REQ-GOV-063", "REQ-GOV-064", "REQ-GOV-065", "REQ-GOV-070", "REQ-GOV-071", "REQ-GOV-072", "REQ-GOV-073", "REQ-GOV-074", "REQ-GOV-075", "REQ-GOV-076", "REQ-GOV-080", "REQ-GOV-081", "REQ-GOV-082", "REQ-GOV-083", "REQ-GOV-084", "REQ-GOV-085", "REQ-GOV-086", "REQ-GOV-090", "REQ-GOV-091", "REQ-GOV-092", "REQ-GOV-093"],
      "retiredReason": null,
      "status": "failing",
      "supersededBy": null,
      "tests": []
    }
  },
  "principles": {
    "P17": { "anchor": "agents-and-documentation", "id": "P17", "section": "Agents and documentation", "title": "Maintain one source." }
  },
  "requirements": {
    "REQ-GOV-051": {
      "active": true,
      "decisions": ["D1062-001", "D2ffd-001", "D40ff-008", "D8efc-001"],
      "evidence": {
        "acceptance": { "accepted": false, "date": null, "decision": null },
        "execution": { "verifiedBy": "unverified" },
        "implementation": { "featureIds": ["F-GOV-003"], "hasPassingFeature": false },
        "operationalVerification": { "status": "tracked", "trackingIssues": ["#424"] },
        "proof": { "tagsRequired": ["property"], "tagsSatisfied": false },
        "specification": { "line": 150, "rfc": "0040", "status": "Proposed" },
        "testExistence": { "files": [], "kinds": [] }
      },
      "features": ["F-GOV-003"],
      "id": "REQ-GOV-051",
      "proof_tags": ["property"],
      "rfc": "0040",
      "superseded_by": []
    }
  },
  "rfcs": {
    "0040": { "active_requirements": 30, "file": "rfcs/0040-governance-lifecycle.md", "rfc": "0040", "status": "Proposed", "superseded_requirements": 0, "version": "1.7" }
  },
  "schemaVersion": 1
}
```

Compact `docs/engineering/active-decisions.md` excerpt (historical
pre-acceptance `docs/decisions.md` v1.75 snapshot):

```markdown
<!-- Generated from docs/decisions.md by npm run governance:sync (RFC-0040 REQ-GOV-074);
     edit docs/decisions.md and run npm run governance:sync. -->

# Active decisions

Active decisions: 411 | Superseded decisions: 12 (full audit log and verbatim
`Source` records live in [docs/decisions.md](../decisions.md)).

| ID | Date | By | Decision | Rationale |
| --- | --- | --- | --- | --- |
| D2ffd-001 | 2026-12-27 | commander | Eliminate manual shadow supersession CSV ledgers... | Independent audit of all six `357-*.csv` shadow ledgers showed... |
```

`npm run governance:sync -- --check --json` output (`schemaVersion: 1`,
`REQ-GOV-075`; `outputs[].bytes` reports exact UTF-8 byte lengths via
`Buffer.byteLength`, using the exact measured UTF-8 byte length for
`active-decisions.md` at `docs/decisions.md` v1.75 and illustrative lengths
for `rfc-summary.md` — matching the 40-RFC 140-char projection including 12
em-dashes in `RFC-0024`–`0035` H1 titles — and the JSON indexes):

```json
{
  "command": "governance:sync",
  "diagnostics": [],
  "exitCode": 0,
  "mode": "check",
  "ok": true,
  "outputs": [
    { "bytes": 147975, "file": "docs/engineering/active-decisions.md", "status": "unchanged" },
    { "bytes": 198420, "file": "docs/engineering/governance-index.json", "status": "unchanged" },
    { "bytes": 26110, "file": "docs/engineering/rfc-index.json", "status": "unchanged" },
    { "bytes": 11872, "file": "docs/engineering/rfc-summary.md", "status": "unchanged" }
  ],
  "schemaVersion": 1,
  "warnings": []
}
```

## EX-0040-03

`check:refs`/`audit:refs` text and `--json` diagnostics, waivers, fixtures,
diff-derived pull request rollout and `rfc --query` JSON examples
(`REQ-GOV-064`, `REQ-GOV-080`, `REQ-GOV-085`–`092`, `REQ-GOV-094`).

Blocking `Found:`/`Fix:`/`Retest:` text output:

```text
Found: rfcs/0016-change-delivery-lifecycle.md:256 [superseded-req] cites superseded requirement REQ-PRC-012 (superseded by REQ-GOV-023).
Fix: RFC author replaces REQ-PRC-012 with active successor REQ-GOV-023 (or uses explicit lineage syntax).
Retest: npm run check:refs -- rfcs/0016-change-delivery-lifecycle.md

Found: rfcs/0007-agent-attestation.md:81 [rfi-citation] cites session-relative RFI 7141-82 across wrapped lines.
Fix: RFC author replaces RFI 7141-82 with its governing permanent D* or #<n> identifier (retaining RFI provenance strictly in docs/decisions.md Source).
Retest: npm run check:refs -- rfcs/0007-agent-attestation.md
```

Deterministic `check:refs --json` output (`schemaVersion: 1`):

```json
{
  "activeWaivers": [
    {
      "file": "rfcs/0005-agent-harness.md",
      "line": 1154,
      "reason": "historical transition note explaining retired reminder",
      "token": "REQ-HRN-028"
    }
  ],
  "blockingCount": 1,
  "command": "check:refs",
  "filesScanned": 2,
  "filesSkippedBinary": 0,
  "findings": [
    {
      "file": "rfcs/0007-agent-attestation.md",
      "fix": "RFC author replaces RFI 7141-82 with its governing permanent D* or #<n> identifier.",
      "found": "cites session-relative RFI 7141-82 across wrapped lines.",
      "line": 81,
      "retest": "npm run check:refs -- rfcs/0007-agent-attestation.md",
      "rule": "rfi-citation",
      "severity": "error",
      "token": "RFI 7141-82"
    }
  ],
  "schemaVersion": 1,
  "strict": false,
  "warningCount": 0
}
```

Valid and rejected remediation waivers (`REQ-GOV-085`):

```markdown
<!-- Valid Markdown waiver on waivable REQ-GOV-087/094 rule -->
<!-- check-refs-allow: REQ-HRN-028 — historical migration example explaining retired parity hook -->

<!-- Rejected: targets non-waivable REQ-GOV-088 RFI ban -->
<!-- check-refs-allow: RFI 7141-82 — keep legacy session label -->

<!-- Rejected: wildcard target -->
<!-- check-refs-allow: * — ignore everything in this section -->

<!-- Rejected: short or placeholder reason -->
<!-- check-refs-allow: D7141-050 — TBD -->
```

Positive and negative reserved-range, nonexistent-ID and tool-evaluation
archive fixtures (`REQ-GOV-087`–`089`, `REQ-GOV-094`, `D1062-008`, kept
strictly inside fenced blocks or unit test strings):

```text
Valid reserved range starts (declared in rfcs/README.md Range column and paired with range syntax, optional inline backticks):
  REQ-HOC-001 and up, `REQ-HOC-001` and up,
  `REQ-ISS-001` to `099`, `REQ-ISS-001`–`099`,
  `REQ-HOK-600` to `649`, `REQ-HOK-600`-`649`,
  REQ-UI-243 to 259, `REQ-UI-243` to `259`, REQ-HRN-170 to 199

Flagged (non-waivable exit 1 in active files and committed docs/decisions.md):
  REQ-HOC-002 (unreserved), REQ-FAKE-999 (nonexistent),
  REQ-GOV-999 (nonexistent), bare unpaired REQ-HOC-001

Immutable tool-evaluation archive exemptions (isImmutableArchive, D1062-008):
  Flat single-level ^docs/engineering/tool-evaluations/[^/]+\.md$ snapshots
  (pure path-based matching, case-sensitive .md, zero date filter; exempt from
  REQ-GOV-087/088/094 and retired 357-* links; all other offline relative links
  still checked under REQ-GOV-089):
    docs/engineering/tool-evaluations/biome.md
    docs/engineering/tool-evaluations/undated-tool.md
    docs/engineering/tool-evaluations/README-history.md
  Active non-exempt files (case-insensitive ASCII basename exclusions across
  tool-evaluations/ and research/, exact on-disk case validation
  caseSensitive: true for explicit check:refs targets, and nested subdirs):
    docs/engineering/tool-evaluations/README.md
      (nonexistent/RFI/REQ-GOV-089 links/REQ-GOV-094 shorthand enforced;
       top-of-file ^v\d+\.\d+ (YYYY-MM-DD ...) changelog paragraphs retain
       narrow REQ-GOV-087(ii) superseded-ID exemption only)
    docs/engineering/tool-evaluations/AGENTS.md
    docs/engineering/tool-evaluations/CLAUDE.md
    docs/engineering/tool-evaluations/readme.md, README.MD, agents.md, claude.md
      (fail closed on explicit target case mismatch / case-insensitive exclusion)
    docs/engineering/tool-evaluations/sub/notes.md
      (nested path outside flat ^docs/engineering/tool-evaluations/[^/]+\.md$;
       active under REQ-GOV-087/088/089/094)
```

Positive and negative session-relative shorthand fixtures (`REQ-GOV-094`, kept
strictly inside fenced blocks or unit test strings):

```text
Flagged (warn on untouched lines; exit 1 on added lines, new files or --strict):
  Option A, Option (a), Use Option (b)., Wave 4A-2, Wave 5F-5a,
  turn 45, Turn 45, session 8326 step 3, Phase 8, Phase 20, R434, A0815, TBD

Unflagged (benign prose, boundary negatives and exempt contexts):
  Phase 2 (tool-evaluation gate), step 6, Option Aword, Option (b)suffix,
  Option (b)_1, option A, Option E, Option (e), fenced blocks, inline code,
  TypeScript string literals and canonical docs/research/ paths
```

Conditional `## Decision rollout` for a zero-impact or historical-backfill
decision edit (`REQ-GOV-090`, `REQ-GOV-092`, `RFC-0016 REQ-DLV-065`):

```markdown
## Decision rollout

None — historical `superseded_by` backfill on pre-existing `docs/decisions.md`
rows per `D8efc-001`; active obligations and implementation code stay unchanged.
```

Deterministic
`npm run --silent rfc -- --query --status=Accepted --req-area=GOV --json`
output (`schemaVersion: 1`, `REQ-GOV-064`, historical pre-acceptance snapshot
before `RFC-0000` v1.7 and `D1062-002` acceptance of `RFC-0040`, emitting full
`RfcIndexEntry` objects matching `docs/engineering/rfc-index.json`):

```json
{
  "count": 1,
  "filters": { "req-area": ["GOV"], "status": ["Accepted"] },
  "mode": "query",
  "rfcs": [
    {
      "accepted_by": "D7141-076",
      "accepted_date": "2026-12-08",
      "authors": [
        "session commander 7141 (Claude Code) for the maintainer",
        "mission 65ce-29-environment-proof-tag (v1.1)",
        "mission 560b-3-specification-governance (v1.2)",
        "mission 560b-4-engineering-delivery (v1.3)",
        "mission M8326-017-rfc0000-governance-and-rules (v1.4)",
        "mission M8326-037-rfc-reviewer-adversarial-redesign (v1.5)",
        "mission M2ffd-006-rfc0040-governance-lifecycle (v1.6)"
      ],
      "chars": 46927,
      "created": "2026-12-08",
      "decisions": ["D1062-001", "D2ffd-001", "D40ff-008", "D65ce-064", "D7141-041", "D7141-056", "D7141-071", "D7141-086", "D8326-004", "D8326-010", "D8326-014", "D8326-016"],
      "description": "Write testable requirements before code; propose, accept, amend and trace obligations through implementation and proof.",
      "file": "rfcs/0000-rfc-process.md",
      "in_links": ["0005", "0008", "0010", "0012", "0013", "0015", "0016", "0017", "0018", "0019", "0020", "0021", "0022", "0023", "0026", "0027", "0028", "0029", "0032", "0034", "0035", "0038", "0040"],
      "open_questions": 1,
      "out_links": ["0005", "0008", "0015", "0016", "0017", "0021", "0036", "0040"],
      "required_by": ["0040"],
      "requirements_by_domain": {
        "GOV": {
          "active": 27,
          "active_ranges": ["001..003", "005..028"],
          "superseded": 1,
          "superseded_ids": ["REQ-GOV-004"]
        }
      },
      "requires": [],
      "rfc": "0000",
      "status": "Accepted",
      "superseded_by": [],
      "supersedes": [],
      "supplements": [
        { "file": "docs/engineering/rfcs/0000-rfc-process-diagrams.md", "kind": "diagrams", "permanentIds": ["FIG-0000-01", "FIG-0000-02"] },
        { "file": "docs/engineering/rfcs/0000-rfc-process-history.md", "kind": "history", "permanentIds": [] }
      ],
      "target": ["v0.0"],
      "title": "RFC-lite process",
      "version": "1.6"
    }
  ],
  "schemaVersion": 1
}
```
