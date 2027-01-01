# GitHub issue governance plan (#425)

This execution plan guides the multi-session GitHub issue standardization,
shared linting, five-harness authoring and pre-flight enforcement work tracked
in [#425][425], co-designed with [#424][424] ahead of [#426][426] and
[#431][431] (`D8efc-003`, `D8efc-004`, `D2ffd-004` to `D2ffd-006`). Canonical
policy lives in [decisions.md](../decisions.md),
[design-principles.md](../design-principles.md) and Accepted RFCs under
[rfcs/](../../rfcs/README.md). Move this file to `docs/plans/completed/` once
[#425][425] closes (`REQ-PRC-100`, `D65ce-045`).

v1.9 (2027-01-01, `#475`): marks superseded `REQ-ISS-016` and its
successor `REQ-ISS-018`, waives the two merged-range citations and records
the merge of `#457` (`5fcdd272`).

v1.8 (2026-12-30): updates plan state for `#457` after `#460` (`25bf8672`)
merged core `#424` (leaving follow-up `#454` open) and the six companion RFC
cross-reference amendments (`RFC-0004`, `0005`, `0008`, `0014`, `0015`, `0016`)
landed on `#457` and converged through `rfc-reviewer`.

v1.7 (2026-12-30): records the rebase onto `origin/main` (`23292d06`), unifies
`countSentences()` in `tools/governance/src/decisions.ts` (`D1062-005`,
retiring interim `tools/repo-check/src/sentences.ts`), hardens `body-file.ts`
against `#462` `REQ-HRN-071` throws and untrimmed whitespace (`REQ-HOK-603`),
preserves `#462`'s `AGY_BINDINGS`, and bumps `REF-0041-05`
`issueSchemaCutover` from `450` to `464` to match live max `#464`.

v1.6 (2026-12-29): bumps `REF-0041-05` `issueSchemaCutover` to `450`, adds a
pre-merge live max issue-number re-check step after `#424` lands, and records
why `tools/repo-check/src/progress.ts` stays untouched on `#425`'s branch.

v1.5 (2026-12-29): adds the `#425` core implementation execution plan (concrete
file map, acyclic module boundaries, five-milestone TDD sequence plus
verification and review gates, `P8` proof matrix aligned with
`docs/features.json`, interim `countSentences()` rebase contract under
`D1062-005` and deferred post-`#424` six-RFC companion amendment checklist).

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
- [#424][424] (co-designed peer; v0.0; blocks `#426`): deliver the unified
  five-entity governance lifecycle (Accepted `RFC-0040`, `D1062-002`,
  `tools/governance/`, RFC YAML frontmatter, `check:refs`/`audit:refs`,
  retirement of all six `357-*.csv` shadow ledgers). Merged `RFC-0040` in
  `#441` (`88ce4833`), accepted it in `#442` (`9006eeee`), and landed core
  lifecycle tooling, the 42-RFC YAML codemod, and `#357` closure in `#460`
  (`25bf8672`), unblocking `#425`'s six-RFC companion amendments on `#457`
  (`REQ-PRC-019`; `#424` remains open pending follow-up `#454`).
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
| `D2ffd-004` | Allocate `RFC-0041` (`REQ-ISS-001` to `099`) for GitHub issue governance and `RFC-0042` (`REQ-HOK-600` to `649`) for the single-purpose `P23` `issue-preflight` hook. <!-- check-refs-allow: REQ-ISS-016 — reserved RFC-0041 ID range, not a citation of the superseded row --> |
| `D2ffd-005` | Enforce one author-conditional issue schema (universal public safety, title and problem; agent/maintainer fields optional for external contributors) covering `Task`, `Bug`, `Feature` and `harness_support`; track native `#425 -> #426` blocking. |
| `D2ffd-006` | Keep `Task` CLI-only off public `.github/ISSUE_TEMPLATE/`; auto-generate only the three public web forms (`Bug`, `Feature` dropping the RFC dropdown, `harness_support`) plus `config.yml` from `0041-github-issue-governance-reference.md`; retire standalone `rfi` GitHub issues; standardize `Task` (`Condensed:`, hold blockquote, `## Problem`, optional `## Scope` allowing `###`, `## Specifications and features`, `## Definition of done`, native dependency graph, `Agent-Session:`); keep body length advisory (`D40ff-011`); preserve the four-producer automated-alert carve-out; include the `#425` codebase prerequisites. |
| `D1062-003` to `D1062-005` | Accept `RFC-0041` (`v1.7`, reconciled `v1.8`) and `RFC-0042` (`v1.3`, reconciled `v1.4`) in `#442` (`9006eeee`); unify linear `O(n)` `countSentences()` in `tools/governance/src/decisions.ts`, align `REQ-ISS-007` and `REQ-HOK-608(1)` on all 24 `REQ-HRN-108` code points, and standardize `REQ-ISS-001` `'wx'` temp atomic replace with recovery (`D1062-005`, review after). |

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

<!-- check-refs-allow: REQ-ISS-016 — ID range of RFC-0041 as merged -->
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
  (`#442`, `9006eeee`) under commander rulings `D1062-003` (`RFC-0041` v1.7,
  reconciled v1.8 under `D1062-005`) and `D1062-004` (`RFC-0042` v1.3,
  reconciled v1.4 under `D1062-005`), and registered section-sliced
  `rfcs/0041-github-issue-governance.md#Requirements` in `agents/rules/build.md`
  and `rfcs/0042-hook-issue-preflight.md#Requirements` in
  `agents/rules/harness.md` (`REQ-HRN-069`, superseded `REQ-HRN-254`,
  `REQ-ISS-015(7)`).
- Companion RFC cross-reference amendments: applied on `#457` atop `#460`
  (`25bf8672`) across six Accepted RFCs (`RFC-0004` v1.32, `RFC-0005` v1.34,
  `RFC-0008` v1.41, `RFC-0014` v1.14, `RFC-0015` v1.16, `RFC-0016` v1.10) and
  their companion `-history.md` and `-test-plan.md` supplements with zero
  edits to frozen Accepted `REQ-*` rows (`D7141-041`), converging through
  `rfc-reviewer` (see [post-`#424` rebase and six-RFC amendments][post-424]).

### Core prerequisites, forms, linter and four-harness baseline (`#425`)

Implemented on the `#425` branch (details in
[Concrete execution plan][exec-plan]) and merged in `#457` (`5fcdd272`):

- Core `#425` prerequisites (`RFC-0041` `REQ-ISS-015`): four-tool GitHub MCP
  allow-list, `workflows.ts` and `test-isolation.ts` (`VIEWSESH_HOOK_LOG_DIR`)
  guards, `.github/settings.json` labels (`automated`, `superseded`,
  `quarantined`; omitting `rfi`), upgraded `status.ts`, `review.ts` (both
  removing `--limit 200` via cursor pagination) and `platforms.yml`
  (`REQ-ISS-010(3)` body, `--type Task`, `--label automated`, `--body-file`,
  node-computed ISO dates, `activeOperationalMilestone` resolution and
  `report-failure.test.ts`), unified linear `O(n)` `countSentences()` in
  `tools/governance/src/decisions.ts` (`D1062-005`, retiring interim
  `tools/repo-check/src/sentences.ts` after rebase onto `#424`), and
  bounded, T8-sanitized `npm run issue:view -- <n> [--json]` (live `#147`
  backfill runs post-merge with commander approval).
- Public web-form generation (`.github/ISSUE_TEMPLATE/*.yml` from
  `REF-0041-02`, `npm run issues:sync -- --check` in `npm run check`,
  `tools/repo-check/test/issues-sync.test.ts`), shared offline issue linter
  (`npm run check:issue`, `npm run audit:issues`), split
  `.github/workflows/issues.yml` (`P10`, `REQ-BLD-053`, `REQ-SEC-160`, `161`)
  and weekly `.github/workflows/issue-maintenance.yml` (`REQ-PRC-102`).
- Canonical `agents/skills/issue-writer/`, `agents/prompts/issue-writer.md`
  and `agents/profiles/issue-writer.md` synced across Claude Code, Cursor 2.x,
  Antigravity and Codex, plus OpenCode `opencode.jsonc` instructions and
  permission baseline (`#431`), `ISS-1`–`ISS-5` invariants in
  `agents/rules/build.md`, `evaluateIssuePreflight` core, adapters and MCP
  denies (`RFC-0042`), and eight offline-isolated `tools/harness-eval/cases/`
  behavioral evaluation cases targeting the three harnesses currently
  supported by `harness-eval`.

### OpenCode plugin, agent-sync and five-harness evaluations (`#431`)

- Coordinate with `#431` (`Proposed` `RFC-0039`, landing after `#426` per
  `D8efc-004`) to add OpenCode native agent generation in
  `tools/agent-sync/src/sync.ts`, wire OpenCode V2's in-process TypeScript
  plugin to `evaluateIssuePreflight`, and enroll Codex and OpenCode in
  `tools/harness-eval/src/{eval,scheduled,status}.ts` to complete five-harness
  behavioral proof (`REQ-ISS-017`, `018`, `REQ-HOK-605`, `607`, `610`).
  Five-harness proof features remain `failing` in `docs/features.json` until
  all five harnesses pass (`P8`).

### Proof and closure (`#425`)

- Promote `F-ISS-001` to `F-ISS-004` and `F-HOK-600` to `F-HOK-602` in
  [docs/features.json](../features.json) only after all required `[example]`,
  `[property]` and `[environment]` tests pass (`P8`; on the `#425` branch,
  `F-ISS-001`, `F-ISS-002` and `F-HOK-600` are promoted to `passing` while
  `F-ISS-003`, `F-ISS-004`, `F-HOK-601` and `F-HOK-602` stay `failing`).
- Move this plan to `docs/plans/completed/425-github-issue-governance.md` when
  `#425` closes (`REQ-PRC-100`), unblocking `#426` once `#425`'s core
  prerequisites, linter, forms and four-harness baseline land.

## Concrete execution plan (`#425` core implementation)

Implementation executes test-first (`test:` failing commits verified by
`AssertionError` ahead of `feat:` commits per `P12`, `RFC-0008` `REQ-BLD-043`)
inside an isolated git worktree rebased onto `origin/main` (`23292d06`, after
`#424` and `#462`).

### File map and acyclic module boundaries

- **Shared zero-dependency leaf helpers (`tools/governance/src/`,
  `tools/repo-check/src/`):**
  - `tools/governance/src/decisions.ts`: canonical unified linear `O(n)`
    `countSentences()` matching `D1062-005` with zero-content punctuation
    handling (interim `tools/repo-check/src/sentences.ts` retired; zero `yaml`
    or `tools/agent-hooks/` imports).
  - `tools/repo-check/src/p11.ts`: zero-dependency `P11` detector and redactor
    covering emails, home paths, enumerated secrets and PEM blocks, unmarked
    harness envelopes, C0/C1 controls and all 24 `RFC-0007` `REQ-HRN-108` code
    points.
  - `tools/repo-check/src/bounded-read.ts`: descriptor-guarded
    `readFileBoundedStrict`, `readStdinBoundedStrict` and extension-agnostic
    Windows reserved-device guards with fatal UTF-8 decoding.
- **Prerequisites, forms, linter, CI runner and auditor (`tools/repo-settings/`,
  `tools/repo-check/`, `tools/harness-eval/`, `tools/agent-gates/`, `.github/`):**
  - `tools/repo-settings/src/schema.ts` and
    `tools/repo-check/src/harness-permissions.ts`: canonical exact-anchored
    four-tool GitHub MCP allow-list (`create_pull_request`,
    `update_pull_request`, `create_issue`, `update_issue`, plus `Mcp(github:...)`
    in `.cursor/cli.json`) and six required labels in `.github/settings.json`
    (`rfc`, `structural`, `harness-eval`, `automated`, `superseded`,
    `quarantined`).
  - `tools/repo-check/src/test-isolation.ts`: set `VIEWSESH_HOOK_LOG_DIR`
    inside each test process's temporary home directory.
  - `tools/repo-check/src/issues-sync.ts`: single-source `.github/ISSUE_TEMPLATE/`
    generator (`bug_report.yml`, `feature_request.yml`, `harness_support.yml`,
    `config.yml`) via pinned `yaml`, atomic `'wx'` temp replace (`D1062-005`),
    `--check` drift gate and `.gitattributes` `linguist-generated=true` entry.
  - `tools/repo-check/src/issue-view.ts`: bounded, T8-sanitized, random-nonce
    GraphQL viewer with `REQ-PRC-097` author and comment trust banners.
  - `tools/repo-check/src/issue-lint.ts`: zero-`yaml` five-profile offline
    engine (`REF-0041-02`/`05`, pinning `issueSchemaCutover: 464` in
    `docs/engineering/rfcs/0041-github-issue-governance-reference.md`),
    `tools/repo-check/src/issue-ci.ts` (`ci:issue-lint` and `ci:issue-comment`,
    keeping `tools/ci/` untouched during parallel `#424` work), and
    `tools/repo-check/src/audit-issues.ts` (offline schema check plus paginated
    `--network` GraphQL and `O(V+E)` cycle auditor).
  - `.github/workflows/issues.yml`, `.github/workflows/issue-maintenance.yml`,
    `tools/repo-check/src/workflows.ts`, `tools/harness-eval/src/status.ts`,
    `tools/agent-gates/src/review.ts`, `.github/workflows/platforms.yml` and
    `tools/repo-check/test/report-failure.test.ts`.
- **Pre-flight hook, adapters, authoring bundle and evaluations
  (`tools/agent-hooks/`, `agents/`, `tools/agent-sync/`, `tools/harness-eval/`):**
  - `tools/agent-hooks/src/issue-preflight/{index,core,parse,flags,body-file,pre-emission,log}.ts`,
    `tools/agent-hooks/src/issue-preflight.ts`, `tools/agent-hooks/src/codex.ts`
    (`PreToolUse` only; `PostToolUse` stays untouched),
    `tools/repo-check/src/harness-hooks.ts`, `.claude/settings.json`,
    `.cursor/{cli,hooks}.json`, `.agents/hooks.json`, `opencode.jsonc`.
  - `agents/skills/issue-writer/SKILL.md`, `agents/prompts/issue-writer.md`,
    `agents/profiles/issue-writer.md`, `ISS-1`–`ISS-5` in `agents/rules/build.md`,
    `issue-preflight` notes in `agents/rules/harness.md`,
    `tools/agent-sync/src/sync.ts`, `tools/harness-eval/cases/*.json`,
    `package.json`, `docs/features.json` and `docs/progress.md`.
- **Companion RFC cross-reference amendments and regenerated indexes (`rfcs/`,
  `docs/engineering/`):**
  - `rfcs/0004-threat-model.md`, `rfcs/0005-agent-harness.md`,
    `rfcs/0008-repository-build-release.md`,
    `rfcs/0014-harness-evaluation.md`, `rfcs/0015-agentic-development.md`,
    and `rfcs/0016-change-delivery-lifecycle.md`, their companion
    `-history.md` and `-test-plan.md` supplements, and regenerated
    `docs/engineering/governance-index.json`,
    `docs/engineering/rfc-index.json`, `docs/engineering/rfc-summary.md`,
    `docs/engineering/context-profiles.md`,
    `docs/engineering/rule-checks.md`, `docs/traceability.md`, and
    `REVIEW.md`.
- **Branch exclusions (untouched on this branch after rebase onto `#460` and
  `#462`):** all other `rfcs/*.md` files outside the six amended RFCs above,
  `docs/decisions.md`, `tools/md-lint/`, `tools/ci/`, `tools/features/`,
  `tools/repo-check/src/progress.ts`,
  `tools/agent-hooks/src/{format-on-edit,attest/commit-msg,credential-guard,corpus-guard,test-first}.ts`
  and `agents/rules/exports.md`. Inside `tools/governance/`, only
  `tools/governance/src/decisions.ts` (and its test) changes to guard
  zero-content punctuation in unified `countSentences()`; `progress.ts` keeps
  `#424`'s canonical import (`D1062-005`, `REQ-ISS-015(5)`), and
  `tools/repo-check/src/harness-hooks.ts` preserves `#462`'s `AGY_BINDINGS`
  (`write_file`, `edit_file`).

### Implementation milestones and verification gates

Milestones 1 to 6 are committed on the `#457` (`#425`) branch; items 7 to 9
gate PR readiness and merge:

1. **Prerequisites and public web-form sync (committed):** `REQ-ISS-001`,
   `REQ-ISS-002`, `REQ-ISS-015(1)`, `(2)` (test isolation), `(3)`, `(5)`, `(6)`
   (`schema.ts`, `harness-permissions.ts`, `.github/settings.json`,
   `test-isolation.ts`, unified `countSentences()` in
   `tools/governance/src/decisions.ts`, `p11.ts`, `bounded-read.ts`,
   `issues-sync.ts`, `.github/ISSUE_TEMPLATE/*.yml`, `.gitattributes`,
   `issue-view.ts`).
2. **Shared offline issue linter, CI handler and auditor (committed):**
   `REQ-ISS-003`–`011`, `REQ-ISS-012` CLI handler, `REQ-ISS-013`, `REQ-ISS-014`
   (`issue-lint.ts`, `issue-ci.ts`, `audit-issues.ts`, `REF-0041-05`
   `issueSchemaCutover: 464`).
3. **Workflows, workflow guards and alert producers (committed):**
   `REQ-ISS-012`, `REQ-ISS-014`, `REQ-ISS-015(2)`, `(4)` (`issues.yml`,
   `issue-maintenance.yml`, `workflows.ts`, `status.ts`, `review.ts`,
   `platforms.yml`, `report-failure.test.ts`, `package.json` `check` wiring).
4. **`RFC-0042` `issue-preflight` core, adapters and MCP denies (committed):**
   `REQ-HOK-600`–`609` (`issue-preflight/*`, `issue-preflight.ts`, `codex.ts`
   `PreToolUse`, `.claude/settings.json`, `.cursor/{cli,hooks}.json`,
   `sync.ts` -> `.agents/hooks.json`, `opencode.jsonc`, `harness-hooks.ts`).
5. **`issue-writer` bundle, `ISS-1`–`ISS-5` rules, eval cases and tracking
   (committed):** now-superseded `REQ-ISS-016`, `REQ-ISS-017`, `REQ-HOK-610`
   (`agents/`, `sync.ts`, `opencode.jsonc`, `tools/harness-eval/cases/*.json`,
   `docs/features.json`, `docs/progress.md`).
6. **Six companion RFC cross-reference amendments (committed):** narrow
   cross-reference amendments across `RFC-0004`, `0005`, `0008`, `0014`, `0015`
   and `0016` plus companion `-history.md` and `-test-plan.md` supplements and
   regenerated governance indexes, converged through `rfc-reviewer` with zero
   edits to frozen Accepted `REQ-*` rows (`D7141-041`).
7. **Full verification and environment evidence:** `npm run check`, `npm test`,
   `npm run agents:sync -- --check`, `npm run features:check`,
   `npm run guard -- --range origin/main..HEAD`, `npm run lint:md`,
   `npm run lint:instructions`, `git rev-parse --show-object-format`,
   read-only `issue:view` / `audit:issues -- --network` probes, and isolated
   native hook reach checks.
8. **Independent reviews and PR preflight:** `rfc-reviewer` (converged across
   the six amended RFCs), `doc-reviewer` (every changed non-generated `.md`),
   `compliance-verifier` (governed paths and RFC code), and `code-reviewer`
   (full branch diff), followed by `npm run pr:preflight` and green GitHub CI
   before pausing for commander merge review.
9. **Pre-merge live cutover re-check (`REQ-ISS-013`):** Right before merging
   `#457` (`#425`), re-check the live maximum GitHub issue number on
   `nobul-tech/viewsesh` (accounting for both issues and pull requests in
   GitHub's shared numbering sequence). If the live maximum exceeds `464`, the
   implementer updates `REF-0041-05` `issueSchemaCutover` and its pin check in
   `tools/repo-check/test/issue-lint.test.ts`, then re-runs `npm run check` and
   `npm run lint:md` before merge (`D40ff-008`).

### Proof and feature promotion matrix (`P8`)

| Feature | Requirements | Proof suites (`[example]` / `[property]` / `[environment]`) | `#425` core PR status |
| --- | --- | --- | --- |
| `F-ISS-001` | `REQ-ISS-001`–`003` | `issues-sync.test.ts` (`REQ-ISS-002 environment:`), `issue-lint.test.ts` | Promoted to `passing` |
| `F-ISS-002` | `REQ-ISS-004`–`010` | `issue-lint.test.ts` (`REQ-ISS-005 property:`, `REQ-ISS-007 property:`), `sentences.test.ts` (`REQ-ISS-005 property:`), `p11-bounded-read.test.ts` (`REQ-ISS-007 property:`) | Promoted to `passing` |
| `F-ISS-003` | `REQ-ISS-011`–`015` | `issue-lint.test.ts` (`REQ-ISS-011 property:`, `REQ-ISS-011 environment:`), `issue-ci.test.ts`, `audit-issues.test.ts` (`REQ-ISS-014 environment:`), `issues-workflow.test.ts` (`REQ-ISS-012 environment:`, `REQ-ISS-015 environment:`), `issue-view.test.ts`, `p11-bounded-read.test.ts`, `sentences.test.ts`, `harness-permissions.test.ts`, `test-isolation.test.ts`, `report-failure.test.ts`, `repo-settings.test.ts`, `status.test.ts`, `review.test.ts` | Kept `failing` pending post-merge live `issues.yml` webhook, `repo:settings` and `#147` backfill verification |
| `F-ISS-004` | `REQ-ISS-017`–`018` | `issue-writer-sync.test.ts` (`REQ-ISS-018 environment:`), `issue-eval-cases.test.ts` (`REQ-ISS-017 environment:`) | Kept `failing` pending `#431` OpenCode native agent-sync and five-harness live eval proof |
| `F-HOK-600` | `REQ-HOK-600`–`604` | `issue-preflight-{parse,flags,fs,routing}.test.ts` (`REQ-HOK-600 environment:`, `REQ-HOK-604 environment:`), `integration/issue-preflight-timeout.test.ts` (`REQ-HOK-604 environment:`) | Promoted to `passing` |
| `F-HOK-601` | `REQ-HOK-605`–`607` | `issue-preflight-adapters.test.ts` (`REQ-HOK-605 environment:`, `REQ-HOK-606 environment:`), `issue-preflight-concurrent.test.ts` (`REQ-HOK-607 environment:`), `harness-hooks.test.ts`, `sync.test.ts` | Kept `failing` pending `#431` OpenCode V2 TS plugin and live five-harness reach qualification |
| `F-HOK-602` | `REQ-HOK-608`–`610` | `issue-preflight-logging.test.ts` (`REQ-HOK-608 property:`, `REQ-HOK-608 environment:`, `REQ-HOK-609 property:`, `REQ-HOK-609 environment:`), `issue-eval-cases.test.ts` (`REQ-HOK-610 environment:`) | Kept `failing` pending `#431` five-harness live behavioral evals |

### Post-`#424` rebase integration and six-RFC amendments

1. **Post-`#424` rebase integration (completed on `23292d06`):** Unified
   `countSentences()` in `tools/governance/src/decisions.ts` with zero-content
   punctuation handling (`D1062-005`), switched
   `tools/repo-check/src/issue-lint.ts` and
   `tools/repo-check/test/sentences.test.ts` onto
   `../../governance/src/decisions.ts`, deleted interim
   `tools/repo-check/src/sentences.ts` (preserving `#424`'s `progress.ts`
   import), hardened `tools/agent-hooks/src/issue-preflight/body-file.ts`
   against `#462` `REQ-HRN-071` throws and untrimmed whitespace
   (`REQ-HOK-603`), preserved `#462`'s `AGY_BINDINGS`, and bumped
   `REF-0041-05` `issueSchemaCutover` from `450` to `464` (re-check live max
   issue number right before merge per item 9).
2. **Six-RFC narrow companion amendments (applied on `#457`, converged through
   `rfc-reviewer`):** Applied atop `#460` (`25bf8672`) with zero edits to
   frozen Accepted `REQ-*` table rows (`D7141-041`), rolling displaced
   `Versions:` entries into companion `-history.md` files (`REQ-GOV-016`) and
   adding paired `REQ-GOV-029` negative controls in companion `-test-plan.md`
   supplements:
   - `rfcs/0004-threat-model.md` (v1.32): updated `T14`–`T16` threat rows and
     residual risks for `issues.yml`, `issue:view` and `issue-preflight`.
   - `rfcs/0005-agent-harness.md` (v1.34): reconciled `Summary`, `Layout`,
     `Harness permissions`, `Context profiles`, `Skills`, `Hooks` and
     `Antigravity` prose for the four-tool GitHub MCP policy allow-list,
     five-harness issue-mutation denies, `issue-writer` and `issue-preflight`.
   - `rfcs/0008-repository-build-release.md` (v1.41): aligned `Naming
     conventions`, `Script contract`, `workflows.ts` `allowIssues` and
     `CONTRACT_SCRIPTS` with `issues.yml` and `issue-maintenance.yml`.
   - `rfcs/0014-harness-evaluation.md` (v1.14): registered offline-isolated
     `ISS-1`–`ISS-5` behavioral cases and `#431` five-harness enrollment.
   - `rfcs/0015-agentic-development.md` (v1.16) and
     `rfcs/0016-change-delivery-lifecycle.md` (v1.10): retired standalone
     `rfi`-issue clauses (`D2ffd-006`) and reconciled M4/M6 maintenance prose
     (`issue-maintenance.yml` and `#202` coordination).
3. **Post-merge live operational follow-ups (commander approval required):**
   run `npm run repo:settings` to sync live `automated`, `superseded` and
   `quarantined` labels, backfill `#147` with `--type Task --milestone v0.0`,
   and exercise one real `issues.yml` webhook cycle.

[424]: https://github.com/nobul-tech/viewsesh/issues/424
[425]: https://github.com/nobul-tech/viewsesh/issues/425
[426]: https://github.com/nobul-tech/viewsesh/issues/426
[431]: https://github.com/nobul-tech/viewsesh/issues/431
[309]: https://github.com/nobul-tech/viewsesh/issues/309
[exec-plan]: #concrete-execution-plan-425-core-implementation
[post-424]: #post-424-rebase-integration-and-six-rfc-amendments
