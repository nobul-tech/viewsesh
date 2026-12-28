# RFC-0041 Reference: GitHub issue governance

- Supplement to: [RFC-0041](../../../rfcs/0041-github-issue-governance.md)
- Normative status: Non-normative reference (requirements live exclusively in
  RFC-0041)

## REF-0041-01

Canonical public web-form catalog (`D2ffd-005`, `D2ffd-006`).
`npm run issues:sync` reads `REF-0041-01` and `REF-0041-02` to generate strictly
the four YAML files below under `.github/ISSUE_TEMPLATE/`. Internal `Task`
issues stay off the public web picker (CLI-only via `gh issue create --type Task
--body-file <file>`).

| Generated path | GitHub `type` | Labels | Field count | Public fields and notes |
| --- | --- | --- | --- | --- |
| `.github/ISSUE_TEMPLATE/bug_report.yml` | `Bug` | `["bug"]` | 8 | Public-repo warning markdown + 8 inputs: `synthetic-data` (req checkbox), `version` (req), `os` (req), `harness` (opt), `steps` (req), `expected` (req), `actual` (req), `output` (opt, `render: text`). |
| `.github/ISSUE_TEMPLATE/feature_request.yml` | `Feature` | `["enhancement"]` | 4 | Public-repo warning markdown + 4 inputs: `synthetic-data` (req checkbox), `problem` (req), `proposal` (req), `alternatives` (opt). Omits `"Does this need an RFC?"` dropdown (`D2ffd-006`). |
| `.github/ISSUE_TEMPLATE/harness_support.yml` | `Feature` | `["enhancement"]` | 8 | Public-repo warning markdown + 8 inputs: `synthetic-data` (req checkbox), `harness` (req), `version` (req), `os` (req multi-select), `location` (req), `format` (req multi-select), `schema` (req), `docs` (opt). |
| `.github/ISSUE_TEMPLATE/config.yml` | — | — | — | `blank_issues_enabled: false` + security policy contact link (`info@nobul.tech` / GitHub private vulnerability reporting). |

## REF-0041-02

Canonical machine-readable web-form schema block consumed by
`npm run issues:sync` (`REQ-ISS-001`, `REQ-ISS-002`). Zero agent-metadata boxes
(`Condensed:`, `Agent-Session:`, milestone, `## Specifications and features`)
appear in any public form.

```json
{
  "schemaVersion": 1,
  "generatedHeader": "# Generated from docs/engineering/rfcs/0041-github-issue-governance-reference.md; edit the source and run npm run issues:sync.",
  "config": {
    "blank_issues_enabled": false,
    "contact_links": [
      {
        "name": "Report a security vulnerability",
        "url": "https://github.com/nobul-tech/viewsesh/security/policy",
        "about": "Report privately, through GitHub private vulnerability reporting or info@nobul.tech, never in a public issue."
      }
    ]
  },
  "forms": [
    {
      "file": "bug_report.yml",
      "name": "Bug report",
      "description": "Something in viewsesh does not work as it should.",
      "type": "Bug",
      "labels": ["bug"],
      "fieldIds": ["synthetic-data", "version", "os", "harness", "steps", "expected", "actual", "output"]
    },
    {
      "file": "feature_request.yml",
      "name": "Feature request",
      "description": "Suggest something viewsesh should do.",
      "type": "Feature",
      "labels": ["enhancement"],
      "fieldIds": ["synthetic-data", "problem", "proposal", "alternatives"]
    },
    {
      "file": "harness_support.yml",
      "name": "Harness support",
      "description": "Ask viewsesh to read the sessions of another AI coding tool.",
      "type": "Feature",
      "labels": ["enhancement"],
      "fieldIds": ["synthetic-data", "harness", "version", "os", "location", "format", "schema", "docs"]
    }
  ]
}
```

## REF-0041-03

Canonical internal `Task` template (`D2ffd-006`). Agents file internal tasks via
`gh issue create --type Task --milestone <v0.0|v0.1|v0.2> --title`
`"<area>: <summary>" --body-file <file>` plus native `--blocked-by`,
`--blocking`, `--parent` and managed `--label` flags. Open design questions
resolve in session prior to filing; standalone `--label rfi` GitHub issues are
retired.

```markdown
Condensed: <1-3 crisp sentences (<= 280 chars target, 360 hard cap) ready to cite verbatim in docs/progress.md and docs/plans/. Omit trailing "Target v0.x.">

> **Status: <Quarantined | Superseded> (<D-ID>)** — Held open pending #<successor>; halt before executing work here. Closes once <exact retirement trigger>.
<!-- Include line-2 blockquote strictly when labelled quarantined or superseded. -->

## Problem

<Concise natural developer prose: what is broken, missing or unknown today and why it matters. Cite permanent IDs and canonical file or symbol paths.>

## Scope
<!-- Required for --label rfc, --parent child, or parent with sub-issues; optional on small standalone tasks. ### subheadings are permitted strictly inside ## Scope. -->

- **In scope:** <Concrete deliverables or audit surface within this milestone.>
- **Out of scope:** <Substantive excluded areas, sibling issues (#<n>), or non-goals.>
- **Constraints:** <Optional invariants, rabbit holes, or maintainer-only actions.>

## Specifications and features

- **RFCs and requirements:** `RFC-NNNN` (`REQ-*`) — mark unaccepted specs `(Proposed — audit before use)`
- **Features and decisions:** `F-*`, `D<sid4>-<nnn>`
- **Plan and coordination:** `docs/plans/<issue>-<slug>.md`, `Coordinates with: #<n> — <1-clause preview>` (or `None — <reason>` for pure housekeeping)

## Definition of done

- [ ] <Observable deliverable 1 with any non-default proof bar ([property], [environment], OS/five-harness scope, or maintainer-only) stated inline.>
- [ ] <Observable deliverable 2 (pre-checked `- [x]` items cite `#<pr>` or commit SHA).>

Agent-Session: <full-session-id>
```

## REF-0041-04

Closed four-producer automated operational alert registry (`D2ffd-006`,
`D65ce-055`). The carve-out matches strictly when all three signals match:
trusted actor (`OWNER`, `MEMBER`, `COLLABORATOR`, `github-actions[bot]` or
`viewsesh-bot`), managed operational label (`harness-eval` or `automated`) and
exact title prefix.

| Producer path | Managed label | Title prefix | Required machine body fields |
| --- | --- | --- | --- |
| `tools/harness-eval/src/status.ts` | `harness-eval` | `"Harness "` | `Outcome:`, `Evidence:`, `Action:`, `Owner:`, `Due date: YYYY-MM-DD` (or `Status issue:` / `Open outcome and gate issues:` / `Steps (Harness review):`, or singleton `Automated status (REQ-HRN-241).` for `#147`) |
| `tools/agent-gates/src/review.ts` | `automated` | `"Gate decision due: "` | `- **Count**:`, `- **Since**:`, `- **Action**:`, `- **Owner**:`, `- **Due**: YYYY-MM-DD` |
| `.github/workflows/platforms.yml` | `automated` | `"platforms: "` | `Outcome: platform-failure`, `Evidence:`, `Action:`, `Owner: session commander`, `Due date: YYYY-MM-DD` |
| Weekly M4 maintenance (`gates.yml`, `REQ-PRC-102`) | `automated` | `Repository maintenance due` | Structured queue, dependency-graph, milestone and plan hygiene report with owner and action per finding |

## REF-0041-05

Shared `issue-lint` rule catalog and `#425` codebase prerequisites (`D2ffd-003`,
`D2ffd-006`). Exit codes: `0` pass (advisory warnings permitted unless
`--strict`), `1` lint failure, `2` CLI usage violation, `3` internal error.
Every finding emits `Found:`, `Fix:` and `Retest:` (`D40ff-008`).

| Rule ID | Severity | Scope | Waivable | Deterministic rule summary |
| --- | --- | --- | --- | --- |
| `ISS-CLI-001` | Hard fail (2) | Local CLI / hook | No | Deny inline `--body`/`-b`, `-F -`, `--web`/`-w`, `--editor`/`-e`, `--template`/`-T`, `--recover`; require `--body-file <file>` for body writes. |
| `ISS-META-001` | Hard fail (1) | Task, Alert | No | Require `--type Task` and `--milestone` in `{v0.0, v0.1, v0.2}` (`milestone.dueOn === null`). |
| `ISS-META-002` | Hard fail (1) | Task, Alert | No | Title non-empty, `<= 100` chars, zero session shorthand, zero `(v0.x)` echo; Task matches `^[a-z][a-z0-9-]+:\s+\S`; Alert matches `REF-0041-04` prefix. |
| `ISS-META-003` | Hard fail (1) | Task, Alert | No | Labels from `.github/settings.json` + GitHub defaults; reject `--label rfi` (`D2ffd-006`) and non-producer `--label automated`. |
| `ISS-P11-001` | Hard fail (1) | All (incl. legacy) | Never | Reject non-allow-listed personal emails, Unix/Windows/UNC home paths, secret prefixes/PEM blocks, transcript markers and bidi/zero-width Unicode with zero-echo output. |
| `ISS-CND-001` | Hard fail (1) | Task | No | Line 1 starts with `Condensed:` plus a space, single paragraph, `>= 15` chars, `1-3` sentences via shared `countSentences()`, `<= 360` chars. |
| `ISS-SEC-001` | Hard fail (1) | Task | No | Closed ordered H2 allow-list (`## Problem`, optional/conditional `## Scope` permitting `###`, `## Specifications and features`, `## Definition of done`); reject banned H2s with near-match hints and `###` outside `## Scope`. |
| `ISS-SEC-002` | Hard fail (1) | Task (cond.) | No | Require `## Scope` (with substantive `Out of scope:`) on `--label rfc`, `--parent` child or parent with sub-issues; require line-2 hold blockquote on `quarantined`/`superseded`; require permanent anchors or `None — <reason>` in `## Specifications and features`. |
| `ISS-SEC-003` | Hard fail (1) | Task | No | `## Definition of done` holds `>= 1` `- [ ]` item (`>= 5` non-placeholder chars) on create (`>= 1` `- [ ]`/`- [x]` on edit); any `- [x]` cites `#<pr>` or SHA. |
| `ISS-OPS-001` | Hard fail (1) | Alert | No | Validate exact `REF-0041-04` machine body fields and `D65ce-055` ISO `Due date: YYYY-MM-DD` (except `#147`). |
| `ISS-DUE-001` | Hard fail (1) | Task | Yes (`D65ce-055`) | Reject line-anchored `Due:`, `Due date:`, `Target date:`, `Deadline:`, `ETA:` outside code blocks (`D65ce-048`). |
| `ISS-ANTI-001` | Hard fail (1) | Task | No | Reject `"No due date"` / `D65ce-048` disclaimer footers and `"Filed by mission ..."` footers (Anti-Pattern #1). |
| `ISS-ANTI-003` | Hard fail (1) | All | No | Reject unambiguous session-relative shorthand (`M<sid4>-<NNN>`, `mission <sid4>-<n>`, `RFI <sid4>-<n>`, `Session <sid4>`, `note <sid4>-<n>`, `Wave <X>`) outside URLs, `docs/research/` paths and fences (`D8326-024`). |
| `ISS-ANTI-004` | Hard fail (1) | Task | Yes | Flag `Proposed`, `Superseded` or `Rejected` `RFC-NNNN` citations lacking an adjacent status/audit caveat (checked offline via `rfcs/README.md`) and uncaveated `357-*.csv` citations (`D8326-023`). |
| `ISS-DEP-001` | Hard fail (1) | Task | No | Reject line-anchored prose `Blocked by:`, `Blocks:`, `Depends on:`, `Parent:`, `Sub-issues:` outside fences, CLI self-blocking and contradictory `--blocked-by X --blocking X` (`P17`). |
| `ISS-UPD-001` | Hard fail (1) | All (incl. legacy) | No | Reject chronological body headings (`## Session ... update`, `## Update YYYY-MM-DD`, `## Status update`, `## Changelog`). |
| `ISS-PRV-001` | Hard fail (local) / Warn (CI absent) | Task | No | `Agent-Session: <full-id>` (`^[A-Za-z0-9._-]{16,128}$`) required locally in `issue-preflight`; hard-fail malformed in Actions and advisory when absent for humans pending `D7141-084`. |
| `ISS-WAV-001` | Hard fail (1) | All | No | Reject malformed `<!-- issue-lint-allow: <RULE-ID> reason="<>=5 chars>" -->` directives or waivers targeting non-waivable rules. |
| `ISS-GRP-001` | Hard fail (1) | `audit:issues --network` / M4 | No | Live GraphQL checks: missing type/milestone, open blocked by closed, cycles, child blocked by parent, milestone inversions, closed parent with open children, non-null `milestone.dueOn`, retirable holds, stale plans, stray `rfi` issues, stale `> 7`-day lint comments. |
| `ISS-W1` to `ISS-W5` | Advisory (`--strict` fail) | Task | N/A | `ISS-W1`: `Condensed:` `281-360` chars or `"Target v0.x."` echo. `ISS-W2`: body `> 3,000` / `> 5,000` chars (`D40ff-011`), `> 7` DoD bullets, or non-`rfc` `> 2,000` chars without `## Scope`. `ISS-W3`: `>= 5` numbered steps in `## Problem`/`## Scope` or raw line-number pins. `ISS-W4`: standalone boilerplate DoD criteria or unresolved decision forks. `ISS-W5`: prose calendar dates, ambiguous shorthand, title `> 90` chars, or multi-milestone sprawl. |

### Five `#425` codebase prerequisites

1. Narrow `DENY_MCP_RE` in `tools/repo-settings/src/schema.ts` to allow
   single-path GitHub MCP PR and issue mutation denies (`create_pull_request`,
   `update_pull_request`, `create_issue`, `update_issue`) while rejecting
   release and administration MCP denies.
2. Add `automated`, `superseded` and `quarantined` (omitting `rfi`) to
   `.github/settings.json` and `schema.ts` `REQUIRED_LABELS`.
3. Upgrade `tools/harness-eval/src/status.ts`,
   `tools/agent-gates/src/review.ts`, `.github/workflows/platforms.yml` and
   `#147` to emit `--type Task --milestone v0.0`, managed labels and complete
   machine key-value fields.
4. Extract one shared hardened `countSentences()` helper consumed by both
   `issue-lint.ts` and `tools/repo-check/src/progress.ts`.
5. Ship plain-Node `npm run issue:view -- <n>` resolving native dependency
   titles and states, labelling comments non-authoritative and surfacing
   `REQ-PRC-097` untrusted-author warnings identically across all five
   harnesses.
