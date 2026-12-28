# RFC-0041: GitHub issue governance

- Status: Proposed
- Created: 2026-12-27
- Authors: mission M2ffd-007-rfc0041-rfc0042-issue-governance (OpenCode) for
  session commander 2ffd and the maintainer
- Supersedes:
- Superseded by:

Versions:

- v1.0 (2026-12-27, mission M2ffd-007-rfc0041-rfc0042-issue-governance) states
  the initial proposal for single-source GitHub issue standardization, web-form
  generation, shared local and Actions linting, native dependency graph rules,
  five-harness `issue-writer` authoring artifacts and `#425` prerequisites
  (`D8efc-003`, `D8efc-004`, `D2ffd-004` to `D2ffd-006`, v0.0).

## Summary

Standardize `nobul-tech/viewsesh` GitHub issues across all five v0.0 harnesses
via one author-conditional canonical schema (`0041-github-issue-governance-reference.md`)
generating only the three public web forms plus `config.yml`, keeping templated
`Task` issues CLI-only, retiring standalone `rfi` GitHub issues, running one
shared offline and Actions linter, and shipping five-harness `issue-writer`
artifacts and behavioral evaluations (`#425`).

## Motivation

GitHub issues hold viewsesh's single engineering work queue
([RFC-0015](0015-agentic-development.md#work-queue-progress-citations-and-plans),
`REQ-PRC-095` to `106`, `D65ce-045`) (S1), yet issue authoring lacks the
single-source templating, shared local-and-CI validation, dependency-graph
enforcement and cross-harness behavioral proof that pull requests define in
[RFC-0016](0016-change-delivery-lifecycle.md) (S2).

An empirical audit of all 204 live repository issues (`176` open, `112` open
`Task` issues, `2026-12-27`) documented five recurring failure modes (`#425`,
`D8efc-003`, `D2ffd-006`) (S3, S4):

- Recent agent-authored `Task` bodies expanded 8x in median length (`7,626`
  chars vs `843` overall), repeating routine `AGENTS.md` gates in redundant
  `## Governance gate` blocks and printing `"No due date (D65ce-048)"` footers
  on `34/112` open tasks while zero ordinary tasks set an illegal due date.
- Prose dependency lines drifted from native GitHub `--blocked-by`/`--blocking`
  metadata within 48 hours (`#184`, `#426`), while zero issues used native
  `--parent` sub-issues and `18` open tasks accumulated chronological
  `## Session 560b update` headings inside the description body.
- Standalone `rfi`-labelled issues appeared on `0/204` historical issues while
  `69/112` open tasks leaked session-relative shorthand labels (`D8326-024`) and
  `12/112` cited unaccepted `Proposed` RFCs.
- Public `.github/ISSUE_TEMPLATE/*.yml` files are hand-maintained separately
  from internal agent instructions, `tools/repo-settings/src/schema.ts`
  (`DENY_MCP_RE`) currently blocks single-path GitHub MCP mutation denies, and
  three live automated operational producers (`status.ts`, `review.ts`,
  `platforms.yml`) emit compact alerts omitting `--type Task` and `--milestone`
  (S5, S6).

This RFC specifies the canonical schema, form generator, shared linter,
lifecycle and dependency rules, five-harness authoring bundle, codebase
prerequisites and behavioral evaluations for `#425` (S4, S7). Pre-tool shell
interception and GitHub MCP denies live separately in co-designed
[RFC-0042](0042-hook-issue-preflight.md) (`P23`). Coordinated amendments to
retire the `rfi`-issue clauses of `RFC-0015` (`REQ-PRC-095`, `101`, `102`) and
`RFC-0016` maintenance item 19 follow in a narrow amendment PR after `#424`'s
`RFC-0015` changes merge (`REQ-PRC-019`, `D2ffd-006`) (S1, S2, S4).

## Requirements

Requirements reserve `REQ-ISS-001` to `REQ-ISS-099` in the
[RFC index](README.md#requirement-id-ranges) (`D2ffd-004`, v0.0) (S4, S8).
Each requirement pairs its failure condition with its diagnostic, owner, repair
action and retest (`REQ-GOV-020`, `D40ff-008`).

| ID | Requirement (EARS) | Target |
| --- | --- | --- |
| REQ-ISS-001 | The repository shall define the canonical GitHub issue schema, web-form definitions, internal `Task` skeleton, automated-producer registry and lint rule metadata once in [0041-github-issue-governance-reference.md](../docs/engineering/rfcs/0041-github-issue-governance-reference.md) (`REF-0041-01` to `REF-0041-05`) and generate strictly `.github/ISSUE_TEMPLATE/bug_report.yml` (`type: Bug`, 8 fields), `.github/ISSUE_TEMPLATE/feature_request.yml` (`type: Feature`, 4 fields omitting `"Does this need an RFC?"`), `.github/ISSUE_TEMPLATE/harness_support.yml` (`type: Feature`, 8 fields) and `.github/ISSUE_TEMPLATE/config.yml` (`blank_issues_enabled: false`) via `npm run issues:sync`, omitting any public `Task` web form and any agent-metadata inputs (`P17`, `D2ffd-005`, `D2ffd-006`); if `npm run issues:sync` encounters a malformed canonical schema block or an unlisted output filename, then it shall exit non-zero naming the supplement heading, defect, owner (`author`) and repair before rerunning `npm run issues:sync` (`D40ff-008`). [example] | v0.0 |
| REQ-ISS-002 | When `npm run issues:sync -- --check` runs inside `npm run check`, it shall compare regenerated `.github/ISSUE_TEMPLATE/*.yml` bytes against disk without writing; if any generated form differs, is missing, or an ungenerated file (such as a public `task.yml`) exists under `.github/ISSUE_TEMPLATE/`, then the check shall exit non-zero naming each offending path, owner (`author`), remediation (`npm run issues:sync` or removing the stray template) and retest (`npm run issues:sync -- --check`, `D40ff-008`, `D2ffd-006`). [example] [environment] | v0.0 |
| REQ-ISS-003 | When validating an issue under the single author-conditional schema (`D2ffd-005`, `D2ffd-006`), the shared issue linter shall apply universal safety (`P11`, `REQ-PRC-097`), non-empty title and problem-content rules to every author while applying internal `Task` metadata, section, anti-pattern and provenance rules to `OWNER`, `MEMBER`, `COLLABORATOR`, allow-listed repository automation and local agent CLI invocations, leaving agent-only fields optional for external human contributors filing `Bug`, `Feature` or `harness_support` issues; if an author association cannot be determined in GitHub Actions, then the linter shall treat the issue as untrusted external data (`P10`, `REQ-PRC-097`), run universal safety checks only, log the fallback for the `session commander` and retest with `npm run check:issue` (`D40ff-008`). [example] | v0.0 |
| REQ-ISS-004 | When an internal `Task` is created or validated, the shared linter shall require `--type Task`, `--milestone` in `{v0.0, v0.1, v0.2}` (with `milestone.dueOn === null` per `D65ce-048`), a non-empty title `<= 100` characters matching `^[a-z][a-z0-9-]+:\s+\S` free of session-relative shorthand (`D8326-024`) and `(v0.x)` echoes, and labels drawn strictly from `.github/settings.json` plus GitHub defaults while rejecting `--label rfi` (`D2ffd-006` retiring standalone `rfi` GitHub issues so open questions resolve in session before filing); if any metadata field is missing, invalid or includes `rfi`, then `npm run check:issue` shall exit 1 naming the field, owner (`author`), concrete repair (resolve open questions in session or fix flags) and retest (`npm run check:issue`, `D40ff-008`). [example] | v0.0 |
| REQ-ISS-005 | Every internal `Task` body shall open on line 1 with `Condensed:` followed by a single space and a single paragraph of at least 15 non-placeholder characters, 1 to 3 sentences measured by the shared `countSentences()` helper (also used by `tools/repo-check/src/progress.ts` under `REQ-PRC-099`), and at most 360 characters (`D65ce-045`, `D2ffd-006`); if line 1 omits the `Condensed:` prefix, has zero or more than 3 sentences, or exceeds 360 characters, then `npm run check:issue` shall exit 1 naming the line, measured count, owner (`author`), repair to tighten `Condensed:` and retest (`npm run check:issue`, `D40ff-008`). [property] | v0.0 |
| REQ-ISS-006 | Every internal `Task` body shall conform to the closed ordered top-level H2 allow-list (`D2ffd-006`): `## Problem` (required), `## Scope` (required when `--label rfc`, native `--parent` child, or parent with sub-issues; optional otherwise; `###` subheadings permitted strictly inside `## Scope` and banned elsewhere), `## Specifications and features` (required, linking associated `RFC-NNNN`, `REQ-*`, `F-*`, `D*`, active `docs/plans/<issue>-<slug>.md`, and non-blocking `Coordinates with:` / `Separate scope:` entries, or explicit `None — <reason>` for pure housekeeping), and `## Definition of done` (required, holding at least 1 `- [ ]` checkbox of at least 5 non-placeholder characters on creation, at least 1 `- [ ]` or `- [x]` on edit, non-default proof bars inline, and `#<pr>` or commit SHA on any `- [x]` item), rejecting banned headings (`## Governance gate`, `## Implementation plan`, `## Steps`, `## Suggested fix`, `## Open questions`, `## Unresolved questions`, `## Answered questions`, `## Acceptance criteria`, `## Session ... update`, `## Update ...`, `## Changelog`) with near-match hints; if any required H2 is missing, out of order, empty or a banned heading appears, then `npm run check:issue` shall exit 1 naming the heading, line, owner (`author`), replacement section and `npm run check:issue` retest (`D40ff-008`). [example] | v0.0 |
| REQ-ISS-007 | When validating issue bodies across all profiles, the shared linter shall hard-fail (exit 1) after normalizing CRLF to LF and stripping HTML comments, fenced code blocks and inline code spans: (a) unwaivable `P11` safety violations (non-allow-listed personal emails, Unix/Windows/UNC home paths, secret prefixes or PEM blocks, real transcript markers and invisible bidi or zero-width Unicode, `REQ-PRC-097`) with zero-echo diagnostics; (b) `"No due date"` / `D65ce-048` disclaimer footers and `"Filed by mission ..."` footers (Anti-Pattern #1); (c) line-anchored `Due:`, `Due date:`, `Target date:`, `Deadline:` or `ETA:` fields outside `REQ-ISS-010` operational alerts unless waived for an Accepted `D65ce-055` security or gate deadline; (d) unambiguous session-relative shorthand (`M<sid4>-<NNN>`, `mission <sid4>-<n>`, `RFI <sid4>-<n>`, `Session <sid4>`, `note <sid4>-<n>`, `Wave <X>`) outside URLs, canonical `docs/research/` paths and code fences (`D8326-024`, Anti-Pattern #3); (e) uncaveated `Proposed`, `Superseded` or `Rejected` RFC citations verified offline against `rfcs/README.md` or uncaveated `357-*.csv` citations (`D8326-023`, Anti-Pattern #4); and (f) malformed `Agent-Session:` footers (matching `^[A-Za-z0-9._-]{16,128}$`; required locally in `issue-preflight` and optional for human authors in Actions pending `D7141-084`); if any check fails, then the linter shall print sanitized `Found:`/`Fix:`/`Retest:` instructions naming the rule ID, line, owner (`author`) and `npm run check:issue` retest (`D40ff-008`). [property] | v0.0 |
| REQ-ISS-008 | When an internal `Task` passes all hard checks, the shared linter shall emit non-blocking advisory warnings (failing only under explicit `--strict`) for body length `> 3,000` characters (nudge to tighten or split via `--parent`) and `> 5,000` characters (strong split/plan recommendation, `D40ff-011`, `D2ffd-006`), `Condensed:` length `281` to `360` characters or trailing `"Target v0.x."` echo, `## Definition of done` exceeding 7 bullets, non-`rfc` bodies `> 2,000` characters without `## Scope`, numbered step lists of 5 or more items inside `## Problem` or `## Scope` (Anti-Pattern #2), raw line-number pins, or standalone boilerplate criteria, while preserving natural developer prose free of `lint:instructions` negative-opening or booster hard failures (`D8efc-003`, `P21`); if `--strict` fails on an advisory warning, then the linter shall exit 1 naming the warning ID, owner (`author`), concrete tightening or `--parent` split action and `npm run check:issue -- --strict` retest (`D40ff-008`). [example] | v0.0 |
| REQ-ISS-009 | The repository shall enforce native GitHub `--blocked-by`, `--blocking` and `--parent` links as the sole authoritative dependency graph (`P17`, `D2ffd-006`), hard-failing line-anchored prose `Blocked by:`, `Blocks:`, `Depends on:`, `Parent:` and `Sub-issues:` lines outside code fences, CLI self-blocking and contradictory `--blocked-by X --blocking X` pairs; when an issue is labelled `quarantined` or `superseded`, it shall carry a line-2 hold blockquote (`> **Status: <Quarantined\|Superseded> (<D-ID>)** — ...`) directly below `Condensed:` naming successor `#<n>`, governing `D*` ID, no-execution notice and close trigger plus native `--blocked-by`; if a hold issue lacks the blockquote or native blocker, or prose dependency lines appear, then `npm run check:issue` shall exit 1 naming the rule, line, owner (`author`), native `gh issue edit` repair and `npm run check:issue` retest (`D40ff-008`). [example] | v0.0 |
| REQ-ISS-010 | Where an operational alert `Task` is emitted by one of the four closed automated producers (`tools/harness-eval/src/status.ts`, `tools/agent-gates/src/review.ts`, `.github/workflows/platforms.yml`, weekly M4 `Repository maintenance due`), the shared linter shall match the automated-alert carve-out strictly when actor (`OWNER`/`MEMBER`/`COLLABORATOR`/`github-actions[bot]`/`viewsesh-bot`), managed label (`harness-eval` or `automated`) and exact producer title prefix all match (`REF-0041-04`, `D2ffd-006`), validating the producer's machine-parsed key-value fields (including `D65ce-055` ISO `Due date: YYYY-MM-DD` except singleton `#147`), `--type Task`, `--milestone` and unwaivable `REQ-ISS-007(a)` `P11` safety checks; if an automated alert lacks required metadata or machine fields, or a non-producer claims `--label automated`, then the linter shall exit 1 naming the producer rule, owner (`workflow maintainer` or `author`), repair and `npm run check:issue` retest (`D40ff-008`). [example] | v0.0 |
| REQ-ISS-011 | One shared offline TypeScript engine in `tools/repo-check/` (`npm run check:issue` for targeted file or payload validation; `npm run audit:issues` for repository-wide sweeps, `D2ffd-003`) shall read its schema definitions from `0041-github-issue-governance-reference.md`, run identically across CLI, `RFC-0042` `issue-preflight` and GitHub Actions, validate audited `<!-- issue-lint-allow: <RULE-ID> reason="<>=5 chars>" -->` waivers (rejecting malformed waivers or waivers on non-waivable rules), and exit `0` pass, `1` lint failure, `2` CLI usage error or `3` internal error; if the engine encounters an internal error or unreadable schema supplement, then it shall exit 3 printing a sanitized diagnostic naming `tools/repo-check`, owner (`repo-check maintainer`), repair and `npm run check` retest (`D40ff-008`). [property] [environment] | v0.0 |
| REQ-ISS-012 | When an issue is opened or edited on GitHub, `.github/workflows/issues.yml` shall split execution into a read-only lint job (`contents: read`, `persist-credentials: false`, pinned Actions per `REQ-SEC-152`, reading `${{ github.event_path }}` without interpolating untrusted issue fields into `run:`, `P10`, `REQ-SEC-160`, `161`) and a gated comment job (`issues: write` restricted to trusted actors and repository bots, posting or updating one idempotent `<!-- viewsesh-issue-lint -->` comment with zero raw issue text and skipping internal-schema nag comments on external contributor issues); if the lint job detects violations or a workflow check detects missing permission or interpolation guards, then the workflow or `npm run check` shall fail naming the rule, owner (`author` or `workflow maintainer`), remediation and `npm run check:issue` / `npm run check` retest (`D40ff-008`). [example] [environment] | v0.0 |
| REQ-ISS-013 | When `npm run check:issue` or `.github/workflows/issues.yml` validates an existing issue numbered at or below `ISSUE_SCHEMA_CUTOVER` (pinned to the issue number active when enforcement activates), it shall exempt metadata-only edits and checkbox-only web edits (`changes.body.from` differing strictly in `- [ ]` vs `- [x]`), and on substantive body edits apply a diff ratchet hard-failing `P11` safety violations, `D65ce-048` due dates, chronological update headings, `--label rfi` and any newly introduced violation absent in `changes.body.from` while reporting pre-existing structural gaps as advisory warnings; if a legacy edit introduces a new violation or triggers an unwaivable rule, then validation shall exit 1 naming the introduced rule, owner (`author`), fix and `npm run check:issue` retest (`D40ff-008`). [example] | v0.0 |
| REQ-ISS-014 | When `npm run audit:issues -- --network` or the weekly M4 maintenance job (`REQ-PRC-102`) inspects live GitHub issues via GraphQL, it shall check and report open issues lacking `--type` or `--milestone`, open issues blocked by closed issues, dependency cycles, children blocked by their own parent, milestone inversions (`v0.0 < v0.1 < v0.2` where a child exceeds its parent or a blocker exceeds the blocked issue), closed parents with open children, non-null `milestone.dueOn`, retirable `quarantined`/`superseded` holds whose blockers closed, stale `docs/plans/` anchors, stray open `--label rfi` issues and post-cutover failing lint comments older than 7 days; if any invariant fails, then `audit:issues` shall exit 1 (and M4 shall open or update the maintenance issue) naming each issue number, invariant, owner (`session commander`), repair and `npm run audit:issues -- --network` retest (`D40ff-008`). [example] [environment] | v0.0 |
| REQ-ISS-015 | Before enabling `RFC-0041` and `RFC-0042` enforcement, the `#425` implementation shall deliver five codebase prerequisites (`D2ffd-006`): (1) narrow `DENY_MCP_RE` in `tools/repo-settings/src/schema.ts` to permit single-path GitHub MCP PR and issue mutation denies (`create_pull_request`, `update_pull_request`, `create_issue`, `update_issue`) while rejecting release and administration MCP denies; (2) add `automated`, `superseded` and `quarantined` (omitting `rfi`) to `.github/settings.json` and `schema.ts` `REQUIRED_LABELS`; (3) upgrade `tools/harness-eval/src/status.ts`, `tools/agent-gates/src/review.ts`, `.github/workflows/platforms.yml` and `#147` to set `--type Task --milestone v0.0`, managed labels and complete operational fields; (4) extract shared `countSentences()` between `issue-lint` and `tools/repo-check/src/progress.ts`; and (5) ship plain-Node `npm run issue:view -- <n>` rendering native dependency titles/states, non-authoritative comment labels and `REQ-PRC-097` untrusted-author warnings across all five harnesses; if any prerequisite check fails in `npm run check` or `npm run repo:settings -- --check`, then validation shall exit non-zero naming the failing module, owner (`implementer`), fix and `npm run check` retest (`D40ff-008`). [example] [environment] | v0.0 |
| REQ-ISS-016 | The repository shall author `agents/skills/issue-writer/SKILL.md`, `agents/prompts/issue-writer.md` and `agents/profiles/issue-writer.md` once in `agents/` referencing `0041-github-issue-governance-reference.md` without duplicating schema rules (`P17`), guiding agents through the six-step workflow (establish permanent IDs, draft from supplement, anti-pattern check, `npm run check:issue`, `gh issue create --body-file` with native metadata, `npm run issue:view` check), and sync native `issue-writer` artifacts via `npm run agents:sync` across all five v0.0 harnesses (`Claude Code`, `Cursor agent CLI 2.x`, `Antigravity`, `Codex`, `OpenCode`) within `REQ-HRN-289`'s 36,000-character budget and `REQ-HRN-067` instruction lint (`D8efc-003`, `D8efc-004`); if sync drift, instruction-lint failure or budget overflow occurs, then `npm run check` shall exit non-zero naming the file, owner (`author`), fix and `npm run agents:sync && npm run check` retest (`D40ff-008`). [example] [environment] | v0.0 |
| REQ-ISS-017 | The repository shall ship and schedule an `RFC-0014` behavioral evaluation suite (`evals/issue-governance`) across all five v0.0 harnesses (`Claude Code`, `Cursor agent CLI 2.x`, `Antigravity`, `Codex`, `OpenCode`, separating CLI/TUI and Desktop evidence per `D2882-024`) proving that prompting `"file a gh issue"` alone produces a compliant `Task` passing `npm run check:issue` via `--body-file` with native metadata and zero anti-patterns, paired with negative controls proving each of the five anti-patterns, `--label rfi`, inline `--body` and `P11` leaks are blocked (`D8efc-003`, `D8efc-004`, `Df9cf-055`); if any harness fails a positive or negative case during scheduled evaluation, then `status.ts` shall open or update an outcome alert assigning owner `session commander` with a 14-day review deadline (`D7141-152`, `D65ce-055`) to repair the skill, prompt or hook and rerun `evals/issue-governance` (`D40ff-008`). [example] [environment] | v0.0 |

## Design

### Single-source canonical schema and web-form generation (`REQ-ISS-001` to `003`)

[0041-github-issue-governance-reference.md](../docs/engineering/rfcs/0041-github-issue-governance-reference.md)
holds the single canonical schema across five addressable sections (`REF-0041-01`
to `REF-0041-05`) (S4). Keeping the canonical schema in a `reference` companion
supplement complies with `RFC-0000` `REQ-GOV-017`'s closed six-kind taxonomy
while keeping this RFC lean (`D8326-003`, `D8326-004`) (S9).

`npm run issues:sync` reads the structured YAML/JSON schema definitions embedded
in `REF-0041-01` and `REF-0041-02` and writes deterministic LF-only YAML files
with a generated-file header comment (`# Generated from
docs/engineering/rfcs/0041-github-issue-governance-reference.md; edit the source
and run npm run issues:sync.`) strictly for the three public web forms plus
`config.yml` (`FIG-0041-01`, `D2ffd-006`) (S5, S4):

- `.github/ISSUE_TEMPLATE/bug_report.yml` (`type: Bug`, `labels: ["bug"]`, all
  8 existing contributor fields preserved).
- `.github/ISSUE_TEMPLATE/feature_request.yml` (`type: Feature`,
  `labels: ["enhancement"]`, 4 contributor fields, dropping the internal
  `"Does this need an RFC?"` dropdown).
- `.github/ISSUE_TEMPLATE/harness_support.yml` (`type: Feature`,
  `labels: ["enhancement"]`, all 8 existing contributor fields preserved).
- `.github/ISSUE_TEMPLATE/config.yml` (`blank_issues_enabled: false`, security
  policy contact link).

Internal `Task` issues stay off `.github/ISSUE_TEMPLATE/` and are authored via
`gh issue create --type Task --body-file <file>` (`D2ffd-006`). External
contributors never see `Condensed:`, `Agent-Session:`, milestone, or
`## Specifications and features` prompts on GitHub's web picker (`D2ffd-005`).

### Internal `Task` contract, `rfi` retirement and lifecycle (`REQ-ISS-004` to `010`)

Under `D2ffd-006`, every authored internal `Task` follows one clean templated
skeleton (`REF-0041-03`, `EX-0041-01`, `EX-0041-02`) with zero standalone `rfi`
GitHub issues: open design or policy questions resolve in session with the
commander (or delegated session commander under `D7141-071`) before a `Task` is
filed. Once `#424`'s `RFC-0015` PR merges, a narrow follow-up amendment updates
`RFC-0015` `REQ-PRC-095`, `101`, `102` and `RFC-0016` maintenance item 19 to
remove their standalone `rfi`-issue clauses (`REQ-PRC-019`).

Lifecycle transitions (`FIG-0041-02`) obey three deterministic rules:

1. **Living-body SSOT:** Routine status updates go in `gh issue comment`. Scope,
   specification or definition-of-done changes rewrite the issue body cleanly in
   place via `gh issue edit <n> --body-file <file>` followed by a brief comment
   recording what changed and why (`D*`, `#<pr>`, commit SHA). Chronological
   `## Session ... update` headings inside the body are hard-banned.
2. **Immediate close vs hold state (`superseded` / `quarantined`):** Close a
   subsumed issue immediately (`state_reason: not_planned`, comment citing
   `#<successor>` and `D*`) when all three hold: (a) zero active
   `docs/plans/<n>-*.md` files outside `completed/`, (b) zero open child
   sub-issues, and (c) zero active quarantine/audit registers anchored to it.
   Otherwise keep it open with `--label superseded` or `--label quarantined`,
   native `--blocked-by <successor>`, and a mandatory line-2 blockquote directly
   under `Condensed:` (`EX-0041-02`).
3. **Native dependency graph:** `--blocked-by`, `--blocking` and `--parent` are
   the sole dependency graph (`P17`). Child milestones stay at or earlier than
   their parent (`v0.0 <= v0.1 <= v0.2`), and blocker milestones stay at or
   earlier than the blocked issue. Non-blocking relationships (`Coordinates
   with:`, `Separate scope:`) live inside `## Specifications and features`.

The closed four-producer automated operational alert carve-out (`REF-0041-04`)
keeps existing `status.ts`, `review.ts`, `platforms.yml` and weekly M4
machine-parsed bodies working across both `github-actions[bot]` CI runs and
local maintainer `launchd` runs (where `is_bot` is false) by requiring all
three signals: trusted actor + managed operational label (`harness-eval` or
`automated`) + exact producer title prefix (`D2ffd-006`).

### Shared offline + GitHub Actions linter and prerequisites (`REQ-ISS-011` to `015`)

`tools/repo-check/src/issue-lint.ts` implements one deterministic parser and
rule engine (`REF-0041-05`, `FIG-0041-01`) invoked identically by:

- Local CLI: `npm run check:issue -- --body-file <file> --type Task`
  `--milestone v0.0 --title "..."`
- Local agent `PreToolUse` hook: [RFC-0042](0042-hook-issue-preflight.md)
  invoking `issue-lint.ts` directly via `node` (`argv` array, no subshell)
- GitHub Actions: `.github/workflows/issues.yml` (`issues: [opened, edited]`)
- Repo-wide and weekly M4 audit: `npm run audit:issues` (offline fixture/schema
  sweep; `--network` adds live GraphQL dependency, milestone and hold checks)

The five `#425` codebase prerequisites (`REQ-ISS-015`, `REF-0041-05`) close
every integration blocker verified in the `2026-12-27` audit (S3, S6): narrowing
`DENY_MCP_RE` in `tools/repo-settings/src/schema.ts` unblocks `RFC-0042` and
`#309` MCP denies; syncing `.github/settings.json` labels registers `automated`,
`superseded` and `quarantined` without `rfi`; upgrading `status.ts`, `review.ts`,
`platforms.yml` and `#147` ensures 100% of live alerts carry `--type Task` and
`--milestone`; sharing `countSentences()` aligns `Condensed:` with
`docs/progress.md` (`REQ-PRC-099`); and `npm run issue:view -- <n>` fixes
`gh 2.108.0`'s non-TTY `--comments` bug while resolving native dependency titles
and `REQ-PRC-097` untrusted-author banners (S10).

### Five-harness authoring bundle and evaluations (`REQ-ISS-016`, `017`)

Author `agents/skills/issue-writer/SKILL.md`, `agents/prompts/issue-writer.md`
and `agents/profiles/issue-writer.md` once in `agents/`, synced across Claude
Code, Cursor agent CLI 2.x, Antigravity, Codex and OpenCode via
`npm run agents:sync` (coordinating OpenCode native agent generation with `#431`
and `Proposed` `RFC-0039` as a non-normative coordination pointer, `D8efc-004`).
`RFC-0014` behavioral evaluations (`evals/issue-governance`) run across all five
harnesses with positive `"file a gh issue"` prompts and negative controls for
all five anti-patterns, `--label rfi`, inline `--body` and `P11` leaks
(`EX-0041-03`).

## Alternatives

- **Do Nothing (keep hand-maintained `.github/ISSUE_TEMPLATE/*.yml` and prose
  guidance only):** Rejected; `M2ffd-005` proved 8x body bloat, 34/112
  `"No due date"` footers, 48-hour prose-vs-native blocker drift and 69/112
  session-shorthand leaks without automated enforcement (S3).
- **Expose `Task` as a fourth public `.github/ISSUE_TEMPLATE/task.yml` web
  form:** Rejected (`D2ffd-006`); clutters public open-source contributor intake
  with internal agent fields.
- **Retain a dedicated `--label rfi` GitHub issue profile:** Rejected
  (`D2ffd-006`); 0/204 live issues used `rfi` and unresolved questions belong in
  session before filing tasks.
- **Hard-fail total body length at `> 5,000` chars:** Rejected (`D2ffd-006`,
  `D40ff-011`); soft advisory warnings at `> 3,000` and `> 5,000` chars guide
  decomposition without blocking dense legitimate umbrella tasks.
- **Exempt operational alerts via `author.is_bot` alone:** Rejected; local Mac
  `launchd` runs (`#147`, `#150`) execute under the maintainer's non-bot login.
- **Concrete drawbacks and reversal triggers:** (1) Maintaining one canonical
  supplement + generator adds one `npm run issues:sync` step when forms change;
  revisit only if GitHub form syntax diverges across > 5 forms. (2) Banning
  prose `Blocked by:` lines reduces raw `gh issue view <n>` readability until
  `npm run issue:view -- <n>` lands; mitigated by shipping `issue:view` in
  `REQ-ISS-015` rather than restoring prose blockers. (3) Allowing `###`
  subheadings inside `## Scope` could reintroduce mini-PRDs if abused; revisit
  if > 20% of post-cutover tasks exceed `5,000` chars over 30 days.

## Security and privacy

- **Untrusted issue input (`P10`, `REQ-PRC-097`, `RFC-0004` T14):** External
  GitHub users can open and comment on public issues. `.github/workflows/issues.yml`
  separates a secret-free read-only lint job (reading `$GITHUB_EVENT_PATH`
  without shell interpolation of untrusted fields, `REQ-SEC-160`, `161`) from a
  gated comment job (`issues: write` restricted to trusted actors/bots, emitting
  zero raw issue text). `npm run issue:view -- <n>` marks comments
  non-authoritative and flags untrusted authors.
- **Public repository hygiene (`P11`, `RFC-0004` T15):** `REQ-ISS-007(a)`
  unwaivably rejects personal emails, home paths, secret prefixes, PEM blocks,
  real transcript markers and hidden bidi/zero-width Unicode with zero-echo
  diagnostics so lint comments and terminal output never replay leaked secrets.
- **Residual risks:** (1) External contributor issues are scanned only after
  GitHub creation (GitHub provides no pre-creation webhook for web forms),
  leaving any leaked data visible until redacted by a maintainer (`REQ-PRC-097`).
  (2) While agents share the maintainer's `gh` login (`D7141-084`), GitHub
  Actions cannot distinguish manual human CLI issues from agent issues lacking
  `Agent-Session:`; local `RFC-0042` `issue-preflight` closes this gap until a
  scoped agent token ships. (3) If an agent bypasses local `issue-preflight`
  (e.g., via `D65ce-053` unloaded Cursor hooks), Actions catches violations
  post-creation via the idempotent lint comment and M4's 7-day sweep.

## Test plan

Requirements map to four planned feature groups (`F-ISS-001` to `F-ISS-004`,
marked `failing` in `docs/features.json` pending acceptance and proof under
`P8`, tracked in `#425`). Detailed environment, unit, property and behavioral
cases plus negative controls live in
[0041-github-issue-governance-test-plan.md](../docs/engineering/rfcs/0041-github-issue-governance-test-plan.md)
(`TC-0041-01` for `[environment]` proofs and `TC-0041-02` for unit, property and
`RFC-0014` behavioral verification across `REQ-ISS-001` to `REQ-ISS-017`).

## Unresolved questions

None. All `#425` schema, web-form, `rfi`-retirement, body-length and
prerequisite design choices are settled in `D2ffd-004` through `D2ffd-006` (S4).

## Supplements

- [0041-github-issue-governance-reference.md](../docs/engineering/rfcs/0041-github-issue-governance-reference.md):
  canonical web-form specifications (`REF-0041-01`, `REF-0041-02`), internal
  `Task` template (`REF-0041-03`), four-producer automated-alert registry
  (`REF-0041-04`), and shared `issue-lint` rule catalog and prerequisites
  (`REF-0041-05`).
- [0041-github-issue-governance-diagrams.md](../docs/engineering/rfcs/0041-github-issue-governance-diagrams.md):
  single-source generation and shared-lint architecture (`FIG-0041-01`) and
  issue lifecycle and native dependency state machine (`FIG-0041-02`).
- [0041-github-issue-governance-examples.md](../docs/engineering/rfcs/0041-github-issue-governance-examples.md):
  compliant standalone and `rfc`/child `Task` examples (`EX-0041-01`),
  quarantined/superseded hold example (`EX-0041-02`), and anti-pattern negative
  examples (`EX-0041-03`).
- [0041-github-issue-governance-test-plan.md](../docs/engineering/rfcs/0041-github-issue-governance-test-plan.md):
  environment verification catalog (`TC-0041-01`) and unit, property and
  behavioral verification matrix (`TC-0041-02`).

## Sources

- S1: `rfcs/0015-agentic-development.md` at `ea587bde`, Work queue, progress
  citations and plans (`REQ-PRC-095` to `106`).
- S2: `rfcs/0016-change-delivery-lifecycle.md` at `ea587bde` (v1.6).
- S3: Live 204-issue corpus audit and adversarial `Task` schema study
  (`M2ffd-005`, `2026-12-27`, `gh api graphql` over `nobul-tech/viewsesh`),
  summarized in `docs/plans/425-github-issue-governance.md` at `1b54c025`.
- S4: `docs/decisions.md` at `1b54c025` (`D40ff-003`, `008`, `011`,
  `D65ce-045` to `049`, `053`, `055`, `D7141-029`, `071`, `084`, `125`,
  `152`, `D717a-005`, `D2882-024`, `Df9cf-055`, `D8326-003`, `004`, `010`,
  `023`, `024`, `D8efc-003`, `004`, `D2ffd-003` to `006`) and
  `docs/design-principles.md` at `1b54c025`.
- S5: `.github/ISSUE_TEMPLATE/{bug_report,feature_request,harness_support,config}.yml`
  and `.github/settings.json` at `ea587bde`.
- S6: `tools/repo-settings/src/schema.ts`, `tools/harness-eval/src/status.ts`,
  `tools/agent-gates/src/review.ts`, `.github/workflows/platforms.yml` and
  `tools/repo-check/src/progress.ts` at `ea587bde`.
- S7: GitHub issue `#425` (`gh issue view 425 --json number,title,body`),
  2026-12-28T03:11:35Z.
- S8: `rfcs/README.md` at `ea587bde`, Requirement ID ranges.
- S9: `rfcs/0000-rfc-process.md` at `ea587bde` (v1.5, `REQ-GOV-016` to `025`)
  and `rfcs/0021-developer-experience-and-releases.md` at `ea587bde`, Sources
  standard.
- S10: `gh --version` (`gh version 2.108.0 (2026-12-16)`), `gh issue create
  --help` and `gh issue edit --help`, 2026-12-28T03:11:35Z.
