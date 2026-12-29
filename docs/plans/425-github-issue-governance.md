# GitHub issue governance plan (#425)

This execution plan guides the multi-session GitHub issue standardization,
shared linting, five-harness authoring and pre-flight enforcement work tracked
in [#425][425], co-designed with [#424][424] ahead of [#426][426] and
[#431][431] (`D8efc-003`, `D8efc-004`, `D2ffd-004` to `D2ffd-006`). Canonical
policy lives in [decisions.md](../decisions.md),
[design-principles.md](../design-principles.md) and Accepted RFCs under
[rfcs/](../../rfcs/README.md). Move this file to `docs/plans/completed/` once
[#425][425] closes (`REQ-PRC-100`, `D65ce-045`).

v1.4 (2026-12-28): updates `RFC-0040`, `RFC-0041` and `RFC-0042` status to
`Accepted` (`D1062-002` to `D1062-005`, `decisions.md` `v1.78`,
`design-principles.md` `v1.70`).

v1.3 (2026-12-28): reconciles citations after PR `#441` (`88ce4833`,
`D1062-001`, `P25`), replacing superseded `D2ffd-003` with `D1062-001` and
updating `decisions.md` (`v1.76`) and `design-principles.md` (`v1.69`).

v1.2 (2026-12-28): fixes the `RFC-0035` Class 1/Class 2 counts (`13` / `2`),
adds the `RFC-0021` `REQ-DOC-002` UTC-timestamp note for the `2026-12-27`
corpus snapshot, and replaces provisional delivery labels with permanent
identifiers (`#425`, `#426`, `#431`, `D8326-024`).

v1.1 (2026-12-28): embeds the complete verified `2026-12-27` empirical corpus
counts, the 15-defect `RFC-0035` compliance baseline (`VERDICT: fail`), the
core `#425` and `#431` five-harness delivery split (`#425` -> `#426` -> `#431`)
and permanent-identifier hygiene (`D8326-024`).

v1.0 (2026-12-27): initial plan capturing `D2ffd-006`, the `RFC-0035`
compliance audit baseline and the 204-issue empirical `Task` schema baseline.

## Open issues in sequence

- [#425][425] (this plan; v0.0; blocks `#426`): standardize GitHub issue
  creation, lifecycle rules and native dependency governance across all five
  v0.0 harnesses via Accepted `RFC-0041` (`D1062-003`) and `RFC-0042`
  (`D1062-004`, `D1062-005`). Auto-generate the three public web forms plus
  `config.yml`, keep templated `Task` issues CLI-only, ship the shared local
  and Actions linter, deliver core four-harness plus OpenCode baseline
  authoring and `issue-preflight` ahead of `#426`, and track OpenCode native
  plugin/agent-sync and Codex/OpenCode evaluation enrollment with `#431`.
- [#424][424] (co-designed peer; v0.0; blocks `#426` and `#357`): deliver the
  unified five-entity governance lifecycle (Accepted `RFC-0040`, `D1062-002`,
  `tools/governance/`, RFC YAML frontmatter, `check:refs`/`audit:refs`,
  retirement of all six `357-*.csv` shadow ledgers). Merged `RFC-0040` and
  coordinated RFC amendments in `#441` (`88ce4833`) and accepted under
  `D1062-002`/`D1062-005`, clearing `#425`'s narrow follow-up amendments
  (`REQ-PRC-019`).
- [#426][426] (v0.0; blocked by `#424` and `#425`; blocks `#431`): unify durable
  review storage under `docs/engineering/reviews/` with shared
  `RRR-TEMPLATE.md`, five-harness agent write permissions and
  `check:review`/`audit:reviews` (`D8efc-002`, `D1062-001`).
- [#431][431] (v0.0; attestation bootstrap in `#432`, root `opencode.jsonc` in
  `#435`; full RFC waits on `#426`): specify OpenCode V2 (`Proposed`
  `RFC-0039`, `REQ-HOC-*`), add OpenCode native agent-sync and plugin hooks
  completing `#425` five-harness parity, and enroll Codex and OpenCode in
  `tools/harness-eval/`.
- [#309][309] (v0.0): reconcile GitHub MCP pull-request mutation denies across
  harnesses; coordinates with `RFC-0041` / `RFC-0042` narrowing both
  `tools/repo-settings/src/schema.ts` and
  `tools/repo-check/src/harness-permissions.ts` for single-path `gh`
  enforcement.

## Settled decisions

| Authority | Contract carried into `#425` |
| --- | --- |
| `D8efc-003`, `D8efc-004` | Co-design `#425` with `#424` ahead of `#426` across all five v0.0 harnesses (`Claude Code`, `Cursor agent CLI 2.x`, `Antigravity`, `Codex`, `OpenCode`); audit Proposed `RFC-0035` before any reference use; codify five issue anti-patterns and natural developer prose. |
| `D2ffd-004` | Allocate `RFC-0041` (`REQ-ISS-001` to `099`) for GitHub issue governance and `RFC-0042` (`REQ-HOK-600` to `649`) for the single-purpose `P23` `issue-preflight` hook. |
| `D2ffd-005` | Enforce one author-conditional issue schema (universal public safety, title and problem; agent/maintainer fields optional for external contributors) covering `Task`, `Bug`, `Feature` and `harness_support`; track native `#425 -> #426` blocking. |
| `D2ffd-006` | Keep `Task` CLI-only off public `.github/ISSUE_TEMPLATE/`; auto-generate only the three public web forms (`Bug`, `Feature` dropping the RFC dropdown, `harness_support`) plus `config.yml` from `0041-github-issue-governance-reference.md`; retire standalone `rfi` GitHub issues; standardize `Task` (`Condensed:`, hold blockquote, `## Problem`, optional `## Scope` allowing `###`, `## Specifications and features`, `## Definition of done`, native dependency graph, `Agent-Session:`); keep body length advisory (`D40ff-011`); preserve the four-producer automated-alert carve-out; include the `#425` codebase prerequisites. |

## Verified empirical baselines

Two independent read-only audits (`2026-12-27`) ground `RFC-0041` and
`RFC-0042` and are recorded below so RFC `## Sources` cite tracked evidence
(`RFC-0021` `REQ-DOC-002`).

### Live 204-issue corpus audit (`2026-12-27`, `gh api graphql`)

Queried all `nobul-tech/viewsesh` issues on `2026-12-27` (UTC time: unknown —
not recorded in source audit log; `RFC-0021` `REQ-DOC-002`) via
`gh api graphql -H "GraphQL-Features: sub_issues,issue_types"` over
`nobul-tech/viewsesh` (`gh version 2.108.0 (2026-12-16)`):

| Metric | Observed count / value | Scope and evidence |
| --- | --- | --- |
| Total / Open / Closed issues | `204` total (`176` open, `28` closed) | Full repository snapshot (`2026-12-27`). |
| Open issues by GitHub Issue Type | `112` `Task`, `40` `Bug`, `23` `Feature`, `1` untyped (`#147`) | `#147` (`Harness evaluation status`) lacked both type and milestone. |
| Open issues by milestone | `81` `v0.0`, `81` `v0.1`, `13` `v0.2`, `1` none (`#147`) | All three milestones had `dueOn: null`. |
| Overall vs recent open-`Task` length | `843` chars median overall vs `7,626` chars median across `#399`–`#431` (`8` open `Task`s, `2026-12-21` to `2026-12-27`) | `7,626 / 843 = 9.05x` (`9.0x`) expansion; max `15,437` (`#354`), `#424` `15,310`, `#425` `15,006`. |
| `"No due date (D65ce-048)"` footers | `34/112` open `Task`s (`8/8` across `#399`–`#431`) | `0/112` ordinary open `Task`s set an illegal due date; `#254` hit was inline code only. |
| Chronological body update headings | `18/112` open `Task`s | Accumulated chronological session-update headings inside issue bodies (`#172`, `#354`, `#357`). |
| Legacy session-relative shorthand | `69/112` open `Task`s | Mission, session, phase, wave and question shorthand (`D8326-024`). |
| Uncaveated `Proposed` RFC citations | `12/112` open `Task`s | Older tasks (`#177`, `#201`, `#275`, `#354`, `#368`) lacked audit caveats. |
| Standalone `--label rfi` issues | `0/204` historical issues | Confirmed zero usage ahead of `D2ffd-006` retirement. |
| Native `--parent` sub-issues | `0/204` issues | Native dependency graph had `26` `blockedBy` and `14` `blocking` edges, with `5` prose-vs-native mismatches (`#184`, `#426` drifting within 48 hours). |
| Explicit `Out of scope` sections | `0/112` open `Task`s (`3/176` all open issues) | Motivated conditional `## Scope` on `rfc`, parent and child tasks. |
| `gh 2.108.0` non-TTY `--comments` bug | `0` bytes stdout (`gh issue view 425 --repo nobul-tech/viewsesh --comments \| wc -c`) | Reproduced `2026-12-28T04:47:35Z` on `gh 2.108.0`; motivates `npm run issue:view -- <n>`. |

### Proposed `RFC-0035` compliance audit (`2026-12-27`, `VERDICT: fail`)

Audited `rfcs/0035-hook-pr-preflight.md` (v1.1, `Proposed`, `#407` `dc0a9062`,
`#418` `e7935921`, inside `D8326-023`'s quarantined PR range) and its two
supplements (`5 of 15` authorities passed, excluded as a template per
`D8efc-003`):

- **12 verified compliant patterns (`K01`–`K12`):** (`K01`) lean RFC header,
  `<= 3` inline versions and template order; (`K02`) typed companion
  supplements with 3-line header, zero `## Sources` H2 and zero `REQ-*` tables;
  (`K03`) plain positive 80-char Markdown free of `P11` leaks; (`K04`)
  single-purpose hook delegating schema lint to one shared offline CLI; (`K05`)
  quote-aware non-executing tokenization and direct `node` `argv` invocation
  stripping `GIT_*` and GitHub tokens; (`K06`) `PreToolUse` shell hook paired
  with GitHub MCP mutation denies preserving read controls; (`K07`) 3-way exit
  routing (`0` allow, `1`/`2` deny, `3`/crash/timeout warn-and-allow to CI);
  (`K08`) isolated native reach + benign-control gating pre-enforce; (`K09`)
  order-independent concurrent `PreToolUse` tests + `REQ-HRN-025`
  `cursor_version` dedup; (`K10`) five-step pre-emission validation +
  privacy-stripped compliance logging (defined inline); (`K11`) direct
  `enforce` shipping when CI enforces the same contract (`RFC-0016` "Gates
  born in enforce"); (`K12`) complete 4-part `D40ff-008` failure clause shape.
- **15 blocking defects excluded and repaired in `RFC-0042` (`X01`–`X15`):**
  13 Class 1 original defects (`X01` missing `D40ff-008` owner/action/retest on
  10/11 rows; `X02` punted Cursor/Codex native I/O and denial schemas; `X03`
  missing Windows `PowerShell` matcher, Antigravity MCP matcher, `#309` deny
  files, compound/worktree/foreign `-R` scoping; `X04` undocumented Antigravity
  `{"decision":"allow"}` stdout and misapplied fail-closed `REQ-HRN-274`; `X05`
  omitted `D65ce-053` SHA-256 unloaded-hook gap and Git object format; `X06`
  normative dependence on unaccepted `Proposed` RFCs `0017`–`0020`/`0023`/`0027`
  and nonexistent registries; `X07` incomplete `gh` create/edit flag matrix and
  `npm run` vs `node` contradiction; `X08` impossible native-timeout
  self-warning and unspecified compliance log sink contradicting stateless
  prose; `X09` internal `v0.0` vs `v0.1` target contradiction; `X10` missing
  `--body-file` safety guards, output redaction and residual risks; `X11` zero
  inline `(S<n>)` citations and missing `gh --help` sources; `X12` colliding
  `TC-0035-01` H2/row IDs, missing `F-*` mappings, behavioral evals and diagram
  errors; `X13` phantom untracked `pr-preflight.test.ts` and misapplied
  `D2882-041`) plus 2 Class 2 post-drafting gaps (`X14` hardcoded 4-harness /
  4-shim lock omitting OpenCode; `X15` session-relative shorthand labels,
  stale `RFC-0016` v1.4 baseline, and unreviewed `#357` quarantine provenance).

## Delivery sequence and gates

### Foundation decision and plan (`D2ffd-006`, merged in `#438`)

- Recorded `D2ffd-006` in [decisions.md](../decisions.md) (v1.76), updated
  `P16` in [design-principles.md](../design-principles.md) (v1.69) and
  committed this plan ahead of `rfc-reviewer` (`#438`, `9ae8974d`,
  `D1062-001`).

### Specification, independent review and acceptance (`RFC-0041`, `RFC-0042`)

- Authored and merged `rfcs/0041-github-issue-governance.md` (`REQ-ISS-001` to
  `017`) plus
  `docs/engineering/rfcs/0041-github-issue-governance-{reference,diagrams,examples,test-plan,history}.md`,
  and `rfcs/0042-hook-issue-preflight.md` (`REQ-HOK-600` to `610`) plus
  `docs/engineering/rfcs/0042-hook-issue-preflight-{diagrams,test-plan,history}.md`;
  converged both through `rfc-reviewer` (`REQ-GOV-021` to `025`),
  `doc-reviewer` and `compliance-verifier`, and registered failing feature
  groups (`F-ISS-001` to `F-ISS-004`, `F-HOK-600` to `F-HOK-602`) in
  [docs/features.json](../features.json) (`#438`, `9ae8974d`, `P8`).
- Promoted both RFCs to `Accepted` in [rfcs/README.md](../../rfcs/README.md)
  under commander rulings `D1062-003` (`RFC-0041` v1.7, reconciled v1.8 under
  `D1062-005`) and `D1062-004` (`RFC-0042` v1.3, reconciled v1.4 under
  `D1062-005`), and registered section-sliced
  `rfcs/0041-github-issue-governance.md#Requirements` in `agents/rules/build.md`
  and `rfcs/0042-hook-issue-preflight.md#Requirements` in
  `agents/rules/harness.md` (`REQ-HRN-069`, `REQ-HRN-254`, `REQ-ISS-015(7)`).
- Remaining specification gate ahead of or atomically with `#425` code PRs:
  land coordinated narrow companion amendments to Accepted `RFC-0004`
  (`T14`–`T16`), `RFC-0005` (`REQ-HRN-080`, `172`), `RFC-0008`
  (`REQ-BLD-116`, `workflows.ts`), `RFC-0014`, `RFC-0015` (`REQ-PRC-095`,
  `101`, `102`) and `RFC-0016` (maintenance item 19) following `#424`'s
  merged RFC amendments (`#441`, `88ce4833`; `REQ-PRC-019`).

### Core prerequisites, forms, linter and four-harness baseline (`#425`)

- Deliver the `#425` codebase prerequisites (`RFC-0041` `REQ-ISS-015`): narrow
  the shared four-tool GitHub MCP allow-list in both
  `tools/repo-settings/src/schema.ts` and
  `tools/repo-check/src/harness-permissions.ts`; extend
  `tools/repo-check/src/workflows.ts` (`allowIssues`, `CONTRACT_SCRIPTS`,
  `checkIssuesWorkflow`, `checkIssueMaintenanceWorkflow`) and
  `tools/repo-check/src/test-isolation.ts` (`VIEWSESH_HOOK_LOG_DIR`); sync
  `.github/settings.json` labels (`automated`, `superseded`, `quarantined`;
  omitting `rfi`); upgrade `status.ts`, `review.ts`, `platforms.yml`
  (structured `REQ-ISS-010(3)` body, `--type Task`, `--label automated`,
  `--body-file`, node-computed ISO dates, `activeOperationalMilestone` env
  resolution and `report-failure.test.ts`, plus removing `--limit 200` on
  `status.ts` and `review.ts`) and `#147`; share unified linear `O(n)`
  `countSentences()` in leaf `tools/governance/src/decisions.ts` across
  `decisions.ts`, `issue-lint.ts` and `tools/repo-check/src/progress.ts`
  (interim `tools/repo-check/` staging if `#425` precedes `#424`;
  `D1062-005`); and ship bounded, T8-sanitized
  `npm run issue:view -- <n> [--json]`.
- Implement `.github/ISSUE_TEMPLATE/*.yml` generation from `REF-0041-02` with
  drift checks in `npm run check` and
  `tools/repo-check/test/issues-sync.test.ts`.
- Implement the shared offline issue linter (`npm run check:issue`,
  `npm run audit:issues`), split `.github/workflows/issues.yml` (`P10`,
  `REQ-BLD-053`, `REQ-SEC-160`, `161`) and dedicated weekly
  `.github/workflows/issue-maintenance.yml` (`REQ-PRC-102`).
- Ship canonical `agents/skills/issue-writer/`, `agents/prompts/issue-writer.md`
  and `agents/profiles/issue-writer.md` synced across Claude Code, Cursor 2.x,
  Antigravity and Codex, plus OpenCode `opencode.jsonc` instructions/permission
  baseline (`#431`), `ISS-1`–`ISS-5` invariants in `agents/rules/build.md`,
  `evaluateIssuePreflight` pure TypeScript core, adapters and MCP denies
  (`RFC-0042`), and `tools/harness-eval/cases/` behavioral evaluations on the
  three live harnesses currently supported by `harness-eval`.

### OpenCode plugin, agent-sync and five-harness evaluations (`#431`)

- Coordinate with `#431` (`Proposed` `RFC-0039`, landing after `#426` per
  `D8efc-004`) to add OpenCode native agent generation in
  `tools/agent-sync/src/sync.ts`, wire OpenCode V2's in-process TypeScript
  plugin to `evaluateIssuePreflight`, and enroll Codex and OpenCode in
  `tools/harness-eval/src/{eval,scheduled,status}.ts` to complete five-harness
  behavioral proof (`REQ-ISS-016`, `017`, `REQ-HOK-605`, `607`, `610`).
  Five-harness proof features remain `failing` in `docs/features.json` until
  all five harnesses pass (`P8`).

### Proof and closure (`#425`)

- Promote `F-ISS-001` to `F-ISS-004` and `F-HOK-600` to `F-HOK-602` in
  [docs/features.json](../features.json) only after all required `[example]`,
  `[property]` and `[environment]` tests pass (`P8`).
- Move this plan to `docs/plans/completed/425-github-issue-governance.md` when
  `#425` closes (`REQ-PRC-100`), unblocking `#426` once `#425`'s core
  prerequisites, linter, forms and four-harness baseline land.

[424]: https://github.com/nobul-tech/viewsesh/issues/424
[425]: https://github.com/nobul-tech/viewsesh/issues/425
[426]: https://github.com/nobul-tech/viewsesh/issues/426
[431]: https://github.com/nobul-tech/viewsesh/issues/431
[309]: https://github.com/nobul-tech/viewsesh/issues/309
