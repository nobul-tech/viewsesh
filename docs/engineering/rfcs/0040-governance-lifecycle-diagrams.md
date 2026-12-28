# RFC-0040 Diagrams: Unified governance lifecycle

- Supplement to: [RFC-0040](../../../rfcs/0040-governance-lifecycle.md)
- Normative status: Non-normative reference (requirements live exclusively in
  RFC-0040)

## FIG-0040-01

Single-arrow five-entity canonical graph and compiled derived indexes
(`D2ffd-001`, `D2ffd-002`, `D2ffd-004`, `D1062-001`).

```text
  [Standalone Constitution]
  docs/design-principles.md (P1..P25; zero (D*) citations in P1..P25 bodies)
          (optional prose mention only; no mandatory link check)

  [Canonical Inline Sources]                 [Compiled Derived Indexes]
                                             (npm run governance:sync)
  docs/decisions.md
    D<sid4>-<nnn>, rationale,                +--> docs/engineering/active-decisions.md
    superseded_by (all-or-nothing) --------->|    (active rows, no verbatim Source)
          ^                                  |
          | REQ-* row cites D*               +--> docs/engineering/governance-index.json
  rfcs/NNNN-*.md                             |    (bidirectional graph + 7 D2882-019 stages)
    strict inline YAML frontmatter --------->|
    + # RFC-NNNN: Title + REQ-* tables       +--> docs/engineering/rfc-index.json
          ^                                  |    (active_ranges, superseded_ids, chars, open_questions)
          | requirements[]                   |
  docs/features.json                         +--> docs/engineering/rfc-summary.md
    F-<AREA>-<NNN> (passing|failing|              (5-column passive table <= 40,000 chars)
                    superseded|retired)
          ^
          | leading REQ-* in test title
  **/test/**/*.test.ts  ---------------------> docs/traceability.md (npm run trace)
```

## FIG-0040-02

Acyclic workspace DAG (`tools/governance/` leaf exports) and diff-derived pull
request transition boundary (`D2ffd-004`, `D2ffd-005`, `D1062-001`).

```text
  tools/governance/ (@viewsesh/governance, leaf workspace — zero repo-check imports)
    |-- shared exports: frontmatter.ts, decisions.ts, features-schema.ts,
    |                   rfcs.ts, macos-metadata.ts (REQ-BLD-235), trace.ts
    |-- governance:sync [--check] [--json] -> rfc-summary.md, rfc-index.json,
    |                                         governance-index.json, active-decisions.md
    |-- trace [--check]                    -> docs/traceability.md + REQ-RDR-013 guard
    +-- rfc [--list|--query] [--json]      -> YAML compact header, TC- H2 IDs, index queries
          |
          +---> tools/agent-sync/ (reads rfc-index.json for REQ-HRN-069 & indexedRfcs)
          |       +-- agents:sync [--check] -> 4 synced trees + synced harness docs
          |           (OpenCode uses shared guides + opencode.jsonc; native gen in RFC-0039)
          |
          +---> tools/features/ (features-check.ts: 4-status schema validation)
          |
          +---> tools/repo-check/ (re-exports macos-metadata.ts; owns doc-refs.ts)
          |       |-- check:refs -- <file...> | --staged | --diff <range> [--strict] [--json]
          |       +-- audit:refs [--strict] [--json] -> npm run check + ci.yml guard job
          |
          +---> tools/ci/src/governance-diff.ts (inside ci:pr-metadata -- --range)
                + tools/md-lint/src/pr-review-check.ts
                  |-- split-endpoint validation + git merge-base + git diff --raw -z
                  |-- <mergeBase> .github/bot-authors.json (bot exemption revoked on gov edits)
                  |-- conditional ## Decision rollout via pr-body.ts KNOWN_SECTIONS
                  |-- dual base/head fence-aware H2 span + frontmatter EXEMPT: mechanical guard
                  +-- zero auto-acceptance / zero auto-supersession on merge
```
