# RFC-0041 Reference: GitHub issue governance

- Supplement to: [RFC-0041](../../../rfcs/0041-github-issue-governance.md)
- Normative status: Non-normative reference (requirements live exclusively in
  RFC-0041)

Machine-readable web-form and linter schemas, internal `Task` template,
automated-alert registry and `#425` prerequisites supporting `RFC-0041`
(`REF-0041-01` to `REF-0041-05`).

## REF-0041-01

Canonical public web-form catalog (`D2ffd-005`, `D2ffd-006`).
`npm run issues:sync` reads `REF-0041-02` to generate strictly the four YAML
files below under `.github/ISSUE_TEMPLATE/`. Internal `Task` issues stay off
the public web picker (CLI-only via `gh issue create --type Task --body-file
<file>`).

| Generated path | GitHub `type` | Labels | Inputs | Public fields and notes |
| --- | --- | --- | --- | --- |
| `.github/ISSUE_TEMPLATE/bug_report.yml` | `Bug` | `["bug"]` | 8 | `P11` warning markdown + 8 inputs: `synthetic-data` (req checkbox), `version` (req), `os` (req), `harness` (opt), `steps` (req), `expected` (req), `actual` (req), `output` (opt, `render: text`). |
| `.github/ISSUE_TEMPLATE/feature_request.yml` | `Feature` | `["enhancement"]` | 4 | `P11` warning markdown + 4 inputs: `synthetic-data` (req checkbox), `problem` (req), `proposal` (req), `alternatives` (opt). Omits `"Does this need an RFC?"` dropdown (`D2ffd-006`). |
| `.github/ISSUE_TEMPLATE/harness_support.yml` | `Feature` | `["enhancement"]` | 8 | `P11` warning markdown + 8 inputs: `synthetic-data` (req checkbox), `harness` (req), `version` (req), `os` (req multi-select), `location` (req), `format` (req multi-select), `schema` (req), `docs` (opt). |
| `.github/ISSUE_TEMPLATE/config.yml` | — | — | — | `blank_issues_enabled: false` + security policy contact link (`info@nobul.tech` / GitHub private vulnerability reporting). |

## REF-0041-02

Complete machine-readable web-form schema block consumed by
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
      "body": [
        {
          "type": "markdown",
          "attributes": {
            "value": "This repository is public. Never paste real transcript content, file paths, user names, IDs or secrets here, and never attach a real session file or a screenshot of one. Show the problem with made-up data, following the [fixture rules](https://github.com/nobul-tech/viewsesh/blob/main/fixtures/synthetic/README.md).\n\nVulnerabilities go to the [security policy](https://github.com/nobul-tech/viewsesh/security/policy), not here.\n"
          }
        },
        {
          "type": "checkboxes",
          "id": "synthetic-data",
          "attributes": {
            "label": "Synthetic data only",
            "options": [
              {
                "label": "My report uses synthetic data, no real transcript content.",
                "required": true
              }
            ]
          }
        },
        {
          "type": "input",
          "id": "version",
          "attributes": {
            "label": "viewsesh version or commit",
            "placeholder": "0.1.0, or a commit SHA"
          },
          "validations": { "required": true }
        },
        {
          "type": "input",
          "id": "os",
          "attributes": {
            "label": "Operating system and version",
            "placeholder": "macOS 27.0.1 (arm64)"
          },
          "validations": { "required": true }
        },
        {
          "type": "input",
          "id": "harness",
          "attributes": {
            "label": "Harness and its version",
            "description": "The AI coding tool that wrote the sessions, if the bug concerns ingest.",
            "placeholder": "Claude Code 2.1.339"
          },
          "validations": { "required": false }
        },
        {
          "type": "textarea",
          "id": "steps",
          "attributes": {
            "label": "Steps to reproduce",
            "description": "Use synthetic input only.",
            "placeholder": "1. Create a folder with ...\n2. Drop it on the window\n3. ...\n"
          },
          "validations": { "required": true }
        },
        {
          "type": "textarea",
          "id": "expected",
          "attributes": { "label": "Expected behaviour" },
          "validations": { "required": true }
        },
        {
          "type": "textarea",
          "id": "actual",
          "attributes": { "label": "Actual behaviour" },
          "validations": { "required": true }
        },
        {
          "type": "textarea",
          "id": "output",
          "attributes": {
            "label": "Error output",
            "description": "Content-free lines only, such as error codes, counts, hashes and byte offsets. Remove any transcript text, path or name first.",
            "render": "text"
          },
          "validations": { "required": false }
        }
      ]
    },
    {
      "file": "feature_request.yml",
      "name": "Feature request",
      "description": "Suggest something viewsesh should do.",
      "type": "Feature",
      "labels": ["enhancement"],
      "body": [
        {
          "type": "markdown",
          "attributes": {
            "value": "This repository is public. Never paste real transcript content, file paths, user names, IDs or secrets here. Use made-up examples.\n"
          }
        },
        {
          "type": "checkboxes",
          "id": "synthetic-data",
          "attributes": {
            "label": "Synthetic data only",
            "options": [
              {
                "label": "My report uses synthetic data, no real transcript content.",
                "required": true
              }
            ]
          }
        },
        {
          "type": "textarea",
          "id": "problem",
          "attributes": {
            "label": "Problem",
            "description": "What you are trying to do, and what stops you today."
          },
          "validations": { "required": true }
        },
        {
          "type": "textarea",
          "id": "proposal",
          "attributes": { "label": "Proposed behaviour" },
          "validations": { "required": true }
        },
        {
          "type": "textarea",
          "id": "alternatives",
          "attributes": { "label": "Alternatives considered" },
          "validations": { "required": false }
        }
      ]
    },
    {
      "file": "harness_support.yml",
      "name": "Harness support",
      "description": "Ask viewsesh to read the sessions of another AI coding tool.",
      "type": "Feature",
      "labels": ["enhancement"],
      "body": [
        {
          "type": "markdown",
          "attributes": {
            "value": "This repository is public. Describe the format's structure; never paste a sample record, file or path from a real session. Planned harnesses are listed in [RFC-0003](https://github.com/nobul-tech/viewsesh/blob/main/rfcs/0003-ingest-adapters.md).\n"
          }
        },
        {
          "type": "checkboxes",
          "id": "synthetic-data",
          "attributes": {
            "label": "Synthetic data only",
            "options": [
              {
                "label": "My report uses synthetic data, no real transcript content.",
                "required": true
              }
            ]
          }
        },
        {
          "type": "input",
          "id": "harness",
          "attributes": { "label": "Harness name", "placeholder": "Example CLI" },
          "validations": { "required": true }
        },
        {
          "type": "input",
          "id": "version",
          "attributes": { "label": "Harness version" },
          "validations": { "required": true }
        },
        {
          "type": "dropdown",
          "id": "os",
          "attributes": {
            "label": "Operating systems you use it on",
            "multiple": true,
            "options": ["macOS", "Windows", "Linux"]
          },
          "validations": { "required": true }
        },
        {
          "type": "input",
          "id": "location",
          "attributes": {
            "label": "Where it stores sessions",
            "description": "A path pattern with placeholders, not a real path.",
            "placeholder": "~/.example/sessions/<session-id>.jsonl"
          },
          "validations": { "required": true }
        },
        {
          "type": "dropdown",
          "id": "format",
          "attributes": {
            "label": "Storage format",
            "multiple": true,
            "options": ["JSON Lines", "SQLite", "Protobuf", "Other"]
          },
          "validations": { "required": true }
        },
        {
          "type": "textarea",
          "id": "schema",
          "attributes": {
            "label": "Structure of a session",
            "description": "Record types, field names, and how a session and its records are identified. Field names only, never values from a real session."
          },
          "validations": { "required": true }
        },
        {
          "type": "textarea",
          "id": "docs",
          "attributes": {
            "label": "Public documentation",
            "description": "Links to the vendor's documentation or source code for the format."
          },
          "validations": { "required": false }
        }
      ]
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
Condensed: <1-3 crisp sentences (<= 280 chars target, 360 hard cap after "Condensed: ") ready to cite verbatim in docs/progress.md and docs/plans/. Omit trailing "Target v0.x.">

> **Status: <Quarantined | Superseded> (<D-ID>)** — Held open pending #<successor>; halt before executing work here. Closes once <exact retirement trigger>.
<!-- Include as the first non-empty block after Condensed: strictly when labelled quarantined or superseded. -->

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
`D65ce-055`). The carve-out applies strictly when all three signals match:
trusted issue author (`issue.author_association` in
`{OWNER, MEMBER, COLLABORATOR}` or `issue.user.login` in
`{github-actions[bot], viewsesh-bot[bot]}` per `REF-0041-05` `trustedBots`),
that producer's exact managed label and its exact title prefix.

| Producer path | Managed label | Title prefix | Required machine body fields |
| --- | --- | --- | --- |
| `tools/harness-eval/src/status.ts` | `harness-eval` | `"Harness "` | `Outcome:`, `Evidence:`, `Action:`, `Owner:`, `Due date: YYYY-MM-DD` (or `Status issue:` / `Open outcome and gate issues:` / `Steps (Harness review):`; exact singleton title `"Harness evaluation status"` with body `"Automated status (REQ-HRN-241)."` exempt from alert body-field and `Due date:` checks) |
| `tools/agent-gates/src/review.ts` | `automated` | `"Gate decision due: "` | `- **Count**:`, `- **Since**:`, `- **Action**:`, `- **Owner**:`, `- **Due**: YYYY-MM-DD` |
| `.github/workflows/platforms.yml` | `automated` | `"platforms: "` | `Outcome: platform-failure`, `Evidence:`, `Action:`, `Owner: session commander`, `Due date: YYYY-MM-DD` (`+7` days computed via `node`) |
| `.github/workflows/issue-maintenance.yml` (M4, `REQ-PRC-102`) | `automated` | `"Repository maintenance due"` | `Audit-Date:`, `Findings-Count:`, `Action:`, `Owner: session commander` (zero due date per `D65ce-048`) |

## REF-0041-05

Canonical `issueLintSchema` block consumed by
`tools/repo-check/src/issue-lint.ts` and `#425` codebase prerequisites
(`D1062-001`, `D2ffd-006`). Exit codes: `0` pass (advisory warnings permitted
unless `--strict`), `1` lint failure, `2` CLI usage violation, `3` internal
error. Every finding emits `Found:`, `Fix:` and `Retest:` (`D40ff-008`) and
supports `--json` (`schemaVersion: 1`).

```json
{
  "schemaVersion": 1,
  "issueSchemaCutover": 464,
  "activeOperationalMilestone": "v0.0",
  "issueTypes": ["Task", "Bug", "Feature"],
  "milestones": ["v0.0", "v0.1", "v0.2"],
  "githubDefaultLabels": [
    "bug",
    "documentation",
    "duplicate",
    "enhancement",
    "good first issue",
    "help wanted",
    "invalid",
    "question",
    "wontfix"
  ],
  "bannedLabels": ["rfi"],
  "trustedBots": ["github-actions[bot]", "viewsesh-bot[bot]"],
  "placeholderDenylist": ["TBD", "TODO", "N/A", "none", "..."],
  "taskHeadings": {
    "ordered": [
      { "heading": "## Problem", "required": true },
      { "heading": "## Scope", "required": false, "conditionalOn": ["label:rfc", "parent", "hasSubIssues"], "allowH3": true },
      { "heading": "## Specifications and features", "required": true },
      { "heading": "## Definition of done", "required": true }
    ],
    "banned": {
      "## Governance gate": "Use --label rfc and concrete criteria in ## Definition of done.",
      "## Implementation plan": "Move execution plans to docs/plans/<issue>-<slug>.md.",
      "## Steps": "Move execution sequences to docs/plans/<issue>-<slug>.md.",
      "## Suggested fix": "Keep problem and outcomes in ## Problem and ## Definition of done.",
      "## Open questions": "Resolve open questions in session before filing (D2ffd-006).",
      "## Unresolved questions": "Resolve open questions in session before filing (D2ffd-006).",
      "## Answered questions": "Fold settled answers into ## Problem or ## Scope.",
      "## Acceptance criteria": "Use ## Definition of done (D2ffd-006).",
      "## Status update": "Edit the body in place and log updates in comments.",
      "## Changelog": "Edit the body in place and log updates in comments."
    },
    "bannedHeadingPatterns": [
      "^##[ \\t]+Session[ \\t]+\\S(?:[^\\n]*\\S)?[ \\t]+update$",
      "^##[ \\t]+Update[ \\t]+\\d{4}-\\d{2}-\\d{2}\\b",
      "^##[ \\t]+Status[ \\t]+update$"
    ]
  },
  "shorthandPatterns": [
    "\\bM[0-9a-f]{4}-\\d{3}\\b",
    "\\bmission\\s+[0-9a-f]{4}-\\d+\\b",
    "\\bRFI\\s+[0-9a-f]{4}-\\d+\\b",
    "\\bSession\\s+[0-9a-f]{4}\\b",
    "\\bnote\\s+[0-9a-f]{4}-\\d+\\b",
    "\\bWave\\s+[A-Za-z0-9]+\\b"
  ],
  "dodForkPatterns": [
    "\\bTBD\\s+whether\\b",
    "\\bor\\s+record\\s+(?:\\S+\\s+){0,12}decision\\b"
  ],
  "quarantinedArtifactPattern": "(?<![A-Za-z0-9_-])357-(?:\\*|[a-z0-9-]{1,64})\\.csv\\b",
  "quarantinedArtifactCaveatPattern": "\\b(?:quarantin\\w*|audit\\w*|retir\\w*|delet\\w*|D8326-023)\\b",
  "jsonFindingKeys": ["ruleId", "severity", "line", "found", "fix", "retest", "issueNumber?"],
  "waivableRules": ["ISS-DUE-001", "ISS-ANTI-004"],
  "operationalProducers": [
    {
      "id": "harness-eval-status",
      "label": "harness-eval",
      "titlePrefix": "Harness ",
      "dueField": "Due date:",
      "exemptSingletonTitle": "Harness evaluation status"
    },
    {
      "id": "agent-gates-review",
      "label": "automated",
      "titlePrefix": "Gate decision due: ",
      "dueField": "- **Due**:"
    },
    {
      "id": "platforms-failure",
      "label": "automated",
      "titlePrefix": "platforms: ",
      "dueField": "Due date:"
    },
    {
      "id": "weekly-maintenance",
      "label": "automated",
      "titlePrefix": "Repository maintenance due",
      "dueField": null
    }
  ],
  "warnings": ["ISS-W1", "ISS-W2", "ISS-W3", "ISS-W4", "ISS-W5"]
}
```

*(Note: `"issueSchemaCutover"` is pinned to the live highest repository issue
number in the `#425` activation PR before enabling enforcement.)*

| Rule ID | Severity | Profiles | Waivable | Deterministic rule summary |
| --- | --- | --- | --- | --- |
| `ISS-UNI-001` | Hard fail (1) | 1, 2 (External, Maintainer Web) | No | Non-empty title (`<= 256` chars); passes when unchanged `--title` is omitted in offline `--mode edit` (validating any supplied `--title` change). |
| `ISS-UNI-002` | Hard fail (1) | 1 (External) | No | Non-empty problem text (`>= 15` non-placeholder chars in body). |
| `ISS-WEB-001` | Hard fail (1) | 2 (Maintainer Web) | No | Non-empty required web-form `###` sections loaded from `REF-0041-02`, selecting deterministically across all three public forms (`issue_type === "Bug"` or omitted `--type` with `### Steps to reproduce` -> `bug_report.yml`; else `### Harness name` -> `harness_support.yml`; else `feature_request.yml`). |
| `ISS-BF-001` | Hard fail (1) | 4 (CLI/Actions `Bug`/`Feature`) | No | Non-empty `## Problem` (`>= 15` non-placeholder chars) plus `## Definition of done` (`ISS-SEC-003`), or for `Bug` issues the closed reproduction set (`## Problem`, `## Steps to reproduce`, `## Expected behavior`/`## Expected behaviour`, `## Actual behavior`/`## Actual behaviour` each `>= 10` chars). |
| `ISS-CLI-001` | Hard fail (2) | Local CLI / hook | No | Deny inline `--body`/`-b`, `gh -F -`, `--web`/`-w`, `--editor`/`-e`, `--template`/`-T`, `--recover`, `--attach`; require `--body-file <file>` for body writes (`issue-lint --body-file -` reserved for hook stdin piping). |
| `ISS-META-001` | Hard fail (1) | 3, 4, 5 (Task, Bug/Feat, Alert) | No | Require `--type` in `{Task, Bug, Feature}` and `--milestone` in `{v0.0, v0.1, v0.2}` (`--mode create`/`actions`, incl. internal `issue_type === null` fallback to Profile 3; omitted unchanged flags allowed in `--mode edit`). |
| `ISS-META-002` | Hard fail (1) | 3, 4, 5 (`edit-title` too) | No | Title non-empty, `<= 100` chars, zero `ISS-P11-001` leaks, zero session shorthand, zero `/\(v\d+\.\d+\)/i` echo; Profiles 3–4 match `^[a-z][a-z0-9-]+:\s+\S`; Profile 5 matches `REF-0041-04` prefix. |
| `ISS-META-003` | Hard fail (1) | 3, 4, 5 | No | Labels from `.github/settings.json` + closed GitHub defaults; reject `--label rfi` (`D2ffd-006`) and non-producer `--label automated`. |
| `ISS-P11-001` | Hard fail (1) | All (1–5, incl. legacy title/body and checkbox edits) | No (unconditional) | Step 1 raw title + unstripped body scan (unconditional, never diff-ratcheted, never skipping fences/code spans/HTML comments): permit `\n`, `\t`, `viewseshsynthetic`, `info@nobul.tech`, `jose@nobul.tech`, `@users.noreply.github.com` and `REQ-HRN-033` RFC 2606 domains/synthetic paths; reject other emails, home paths, enumerated secret-prefix/PEM catalog, unmarked transcript envelopes, NUL/other C0 (incl. bare `\r` after CRLF->LF), C1 and all 24 `RFC-0007` `REQ-HRN-108` bidi/zero-width/line-separator code points (`U+061C`, `U+200B`–`U+200F`, `U+2028`–`U+2029`, `U+202A`–`U+202E`, `U+2060`–`U+2069`, `U+FEFF`; `D1062-005`) with zero-echo output. |
| `ISS-SYN-001` | Hard fail (1) | 3, 4, 5 | No | Step 2 implements the closed `O(N)` lexical subset (`REQ-ISS-007`): fails closed on unclosed fenced code blocks, pre-indexes leaf-block-scoped `{ offset, segmentId }` backtick runs into `O(N)` length buckets with monotonic cursors, honors §2.4 `\\`/`` \` ``/`\<` escapes outside matched code spans, and runs one single-pass left-to-right scan failing closed on unclosed HTML comments outside matched code spans while emitting aligned `commentStripped` and `codeSpanMasked` views simultaneously (`""` for single-line or `"\n".repeat(newlineCount)` for multi-line comments; zero second-pass re-scan). |
| `ISS-CND-001` | Hard fail (1) | 3, 4 | No | Line 1 starts with `Condensed:` plus a space; trimmed text after prefix has `>= 15` non-placeholder chars (`placeholderDenylist`), `1` to `3` sentences via shared `countSentences()`, `<= 360` chars. |
| `ISS-SEC-001` | Hard fail (1) | 3 (Task) | No | Closed ordered H2 allow-list outside fences (`## Problem`, optional/conditional `## Scope` permitting `###`, `## Specifications and features`, `## Definition of done`); reject banned H2s (`taskHeadings.banned` and `bannedHeadingPatterns`) with near-match hints and `###` outside `## Scope`. |
| `ISS-SEC-002` | Hard fail (1) | 3 (Task, cond.) | No | Require `## Scope` (`- **Out of scope:** >= 10` non-placeholder chars) on `--label rfc`, `--parent` child or parent with sub-issues; require hold blockquote after `Condensed:` (permitting backticks on `D*` and `#<n>`) on `quarantined`/`superseded`; require permanent anchor or `None — <reason >= 10 chars>` in `## Specifications and features`. |
| `ISS-SEC-003` | Hard fail (1) | 3 (Task) | No | `## Definition of done` holds `>= 1` `- [ ]` item (`>= 5` non-placeholder chars) on create (`>= 1` `- [ ]`/`- [x]` on edit); any `- [x]` cites `#<n>` or 7–64 hex SHA on substantive/CLI edits (advisory reminder with owner/action/retest on checkbox-only Web/Mobile toggles). |
| `ISS-OPS-001` | Hard fail (1) | 5 (Alert) | No | Validate exact `REF-0041-04` producer label, title prefix, machine body fields and producer-specific due-date grammar (zero due date on M4; exact singleton `"Harness evaluation status"` exempt from alert body-field and `Due date:` checks). |
| `ISS-DUE-001` | Hard fail (1) | 3, 4 | Yes (`D65ce-055`) | Reject line-anchored `Due:`, `Due date:`, `Target date:`, `Deadline:`, `ETA:` outside fences and inline code spans (`D65ce-048`). |
| `ISS-ANTI-001` | Hard fail (1) | 3, 4 | No | Reject standalone/trailing `"No due date"` / `\(D65ce-048\)\.?\s*$` disclaimer footers and `"Filed by mission ..."` footers outside fences and inline code spans (Anti-Pattern #1). |
| `ISS-ANTI-003` | Hard fail (1) | 3, 4, 5 (Internal only) | No | Reject unambiguous session-relative shorthand (`shorthandPatterns`) outside URLs, `docs/research/` paths and fences, preserving inline-code-span text (`D8326-024`). |
| `ISS-ANTI-004` | Hard fail (1) | 3, 4 | Yes | Flag `Proposed`, `Superseded` or `Rejected` `RFC-NNNN` citations (via `rfc-index.json` or `rfcs/README.md`, preserving inline-code-span text) lacking an adjacent status/audit keyword within 80 chars on the same line, plus `quarantinedArtifactPattern` (`357-*.csv` / `357-<name>.csv`) citations lacking both a same-line `quarantinedArtifactCaveatPattern` match and a document-level `D8326-023` hold blockquote (`D8326-023`). |
| `ISS-DEP-001` | Hard fail (1) | 3, 4 | No | Reject line-anchored prose `Blocked by:`, `Blocks:`, `Depends on:`, `Parent:`, `Sub-issues:` outside fences, CLI self-edges and contradictory `--blocked-by X --blocking X` (`P17`). |
| `ISS-UPD-001` | Hard fail (1) | 3, 4, 5 (Internal, incl. legacy) | No | Reject chronological body headings matching `bannedHeadingPatterns` and `## Changelog`. |
| `ISS-PRV-001` | Hard fail (local) / Warn (CI absent) | 3, 4 | No | Line-anchored end-of-body `Agent-Session:` matching `^[A-Za-z0-9][A-Za-z0-9._-]{15,127}$` with `!value.includes('..')`; required under `--require-agent-session` (exempting Profile 5 alerts); optional for humans in Actions pending `D7141-084`. |
| `ISS-WAV-001` | Hard fail (1) | 3, 4, 5 | No | Reject malformed `<!-- issue-lint-allow: <RULE-ID> reason="<>=5 chars>" -->` directives (extracted during Step 2's single-pass closed `O(N)` lexical scan outside fences and inline code spans) or waivers targeting rules outside `waivableRules`. |
| `ISS-GRP-001` | Hard fail (1) | `npm run audit:issues -- --network` / M4 | No | Paginated GraphQL checks (supporting `--json` with per-finding `issueNumber`): missing/invalid type or milestone, open blocked by closed, cycles, child blocked by parent, milestone inversions, closed parent with open children, non-null `milestone.dueOn`, retirable holds, stale `docs/plans/` anchors, stray `rfi` labels, `status: fail` lint comments with `updatedAt > 7 days`. |
| `ISS-W1` to `ISS-W5` | Advisory (`--strict` fail) | 3, 4 | N/A | 1:1 with `REQ-ISS-008` (each with owner, action and retest): `ISS-W1` `Condensed:` `281` to `360` chars or trailing `Target v0.x.` echo; `ISS-W2` body `> 3,000` / `> 5,000` chars (`D40ff-011`), `> 7` DoD items, or Profile 3 non-`rfc` `Task` `> 2,000` chars without `## Scope`; `ISS-W3` `>= 5` consecutive numbered items in `## Problem`/`## Scope` or raw repo line-number pins; `ISS-W4` `dodForkPatterns` in DoD; `ISS-W5` title `91` to `100` chars or prose `ship/complete/due by YYYY-MM-DD`. |

### Seven `#425` core codebase prerequisites (`REQ-ISS-015`)

1. Narrow both `tools/repo-settings/src/schema.ts` (`DENY_MCP_RE`) and
   `tools/repo-check/src/harness-permissions.ts` (`isReleaseActionDeny`,
   replacing `RELEASE_ACTION_DENY_PATTERNS`) via one shared exact-anchored
   four-tool allow-list (`create_pull_request`, `update_pull_request`,
   `create_issue`, `update_issue`, plus `Mcp(github:...)` strictly in
   `.cursor/cli.json` per `REQ-HRN-171`).
2. Update `tools/repo-check/src/workflows.ts` (`allowIssues` for `issues.yml`
   job `issue-comment` and `issue-maintenance.yml` job `issue-maintenance`,
   `CONTRACT_SCRIPTS`, `checkIssuesWorkflow` and
   `checkIssueMaintenanceWorkflow`) and wire `VIEWSESH_HOOK_LOG_DIR` into
   `tools/repo-check/src/test-isolation.ts`.
3. Add `automated`, `superseded` and `quarantined` (omitting `rfi`) to
   `.github/settings.json` and `schema.ts` `REQUIRED_LABELS`.
4. Upgrade `status.ts` (cursor pagination removing `--limit 200`,
   `-f type=Task`, typed integer `-F milestone=<num>` via REST lookup from
   `activeOperationalMilestone` and `#147` backfill), `review.ts` (cursor
   pagination, `--type Task`, `--label automated`, `--milestone` and temp
   `--body-file`) and `platforms.yml` (`--type Task`, `--label automated`,
   `--milestone`, temp `--body-file`, structured `REQ-ISS-010(3)` body with
   node-computed 7-day ISO `Due date:` and `activeOperationalMilestone` env
   resolution compatible with `report-failure.test.ts`).
5. Share the single unified linear `O(n)` `countSentences()` helper (`RFC-0040`
   `REQ-GOV-051`/`070`, `D1062-005`) canonically hosted in acyclic leaf
   `tools/governance/src/decisions.ts` across `decisions.ts`, `issue-lint.ts`
   and `tools/repo-check/src/progress.ts` (`REQ-PRC-082`; staged in
   `tools/repo-check/src/sentences.ts` and relocated on `#424` Milestone 2
   if `#425` precedes `#424`).
6. Ship plain-Node `npm run issue:view -- <n> [--json]` (`schemaVersion: 1`,
   T8 ANSI/C0/C1/bidi sanitization across body, comments and dependency titles,
   `256`-char dependency-title cap, bounded output, random-nonce untrusted-data
   fence delimiters escaping matching nonce strings inside content, and
   `REQ-PRC-097` trust banners on both issue author and every comment author).
7. Register section-sliced `rfcs/0041-github-issue-governance.md#Requirements`
   in `agents/rules/build.md` and
   `rfcs/0042-hook-issue-preflight.md#Requirements` in `agents/rules/harness.md`
   upon RFC acceptance (`REQ-HRN-069`, `REQ-HRN-254`; completed under
   `D1062-003`/`004`, with `ISS-1`–`ISS-5` rule checks added in `#425`).
