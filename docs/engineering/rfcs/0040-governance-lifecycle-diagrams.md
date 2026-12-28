# RFC-0040 Diagrams: Unified governance lifecycle

- Supplement to: [RFC-0040](../../../rfcs/0040-governance-lifecycle.md)
- Normative status: Non-normative reference (requirements live exclusively in
  RFC-0040)

## FIG-0040-01

Single-arrow five-entity canonical graph and compiled derived indexes
(`D2ffd-001`, `D2ffd-002`, `D2ffd-004`).

```text
  [Standalone Constitution]
  docs/design-principles.md (P1..P24; zero parenthetical D* citation walls)
          (optional prose mention only; no mandatory link check)

  [Canonical Inline Sources]                 [Compiled Derived Indexes]
                                             (npm run governance:sync)
  docs/decisions.md
    D<sid4>-<nnn>, rationale,                +--> docs/engineering/active-decisions.md
    superseded_by (all-or-nothing) --------->|    (active rows, no verbatim Source)
          ^                                  |
          | REQ-* row cites D*               +--> docs/engineering/governance-index.json
  rfcs/NNNN-*.md                             |    (bidirectional D*<->REQ*<->F*<->Tests)
    strict inline YAML frontmatter --------->|
    + # RFC-NNNN: Title + REQ-* tables       +--> docs/engineering/rfc-index.json
          ^                                  |    (per-domain ranges, chars, questions)
          | requirements[]                   |
  docs/features.json                         +--> docs/engineering/rfc-summary.md
    F-<AREA>-<NNN> (passing|failing|              (5-column passive table <= 40 KB)
                    superseded|retired)
          ^
          | leading REQ-* in test title
  **/test/**/*.test.ts  ---------------------> docs/traceability.md (npm run trace)
```

## FIG-0040-02

Decoupled tooling ownership and diff-derived pull request transition boundary
(`D2ffd-003`, `D2ffd-004`, `D2ffd-005`).

```text
  Canonical edits in worktree
    |
    +---> tools/governance/ (@viewsesh/governance, renamed from tools/trace/)
    |       |-- governance:sync [--check] -> rfc-summary.md, rfc-index.json,
    |       |                                governance-index.json, active-decisions.md
    |       |-- trace [--check]           -> docs/traceability.md + zero-REQ supplement guard
    |       +-- rfc                       -> YAML compact header, TC- H2 IDs, --list/--query
    |
    +---> tools/agent-sync/ (@viewsesh/agent-sync)
    |       +-- agents:sync [--check]     -> 5-harness rules/profiles/prompts/skills/hooks
    |                                        (zero RFC header parsing)
    |
    +---> tools/repo-check/src/doc-refs.ts
    |       |-- check:refs -- <file...> | --staged | --diff <range> [--strict]
    |       +-- audit:refs [--strict]     -> wired into npm run check
    |
    +---> tools/ci/src/governance-diff.ts + tools/md-lint/src/pr-review-check.ts
            |-- git diff --no-renames <base>...<head> -> five-entity transitions
            |-- conditional ## Decision rollout (only on docs/decisions.md edits)
            |-- fail-closed frontmatter guard on EXEMPT: mechanical
            +-- zero auto-acceptance / zero auto-supersession on merge
```
