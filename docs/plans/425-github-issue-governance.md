# GitHub issue governance plan (#425)

This execution plan guides the multi-session GitHub issue standardization,
shared linting, five-harness authoring and pre-flight enforcement work tracked
in [#425][425], co-designed with [#424][424] ahead of [#426][426] and
[#431][431] (`D8efc-003`, `D8efc-004`, `D2ffd-004` to `D2ffd-006`). Canonical
policy lives in [decisions.md](../decisions.md),
[design-principles.md](../design-principles.md) and Accepted RFCs under
[rfcs/](../../rfcs/README.md). Move this file to `docs/plans/completed/` once
[#425][425] closes (`REQ-PRC-100`, `D65ce-045`).

v1.0 (2026-12-27, mission `M2ffd-007-rfc0041-rfc0042-issue-governance`): initial
plan capturing `D2ffd-006`, the `RFC-0035` compliance audit baseline (`M2ffd-003`)
and the 204-issue empirical `Task` schema baseline (`M2ffd-005`).

## Open issues in sequence

- [#425][425] (this plan; v0.0; blocks `#426`): standardize GitHub issue
  creation, lifecycle rules and native dependency governance across all five
  v0.0 harnesses via `RFC-0041` and `RFC-0042`. Auto-generate the three public
  web forms plus `config.yml`, keep templated `Task` issues CLI-only, ship the
  shared local and Actions linter, deliver five-harness `issue-writer` and
  `issue-preflight`, and pass behavioral evaluations.
- [#424][424] (co-designed peer; v0.0; blocks `#426` and `#357`): deliver the
  unified five-entity governance lifecycle (`RFC-0040`, `tools/governance/`,
  RFC YAML frontmatter, `check:refs`/`audit:refs`, retirement of all six
  `357-*.csv` shadow ledgers). Coordinates `RFC-0015` amendments so `#425`
  avoids editing `rfcs/0015-agentic-development.md` concurrently (`REQ-PRC-019`).
- [#426][426] (v0.0; blocked by `#424` and `#425`; blocks `#431`): unify durable
  review storage under `docs/engineering/reviews/` with shared
  `RRR-TEMPLATE.md`, five-harness agent write permissions and
  `check:review`/`audit:reviews` (`D8efc-002`, `D2ffd-003`).
- [#431][431] (v0.0; attestation bootstrap in `#432`, root `opencode.jsonc` in
  `#435`; full RFC waits on `#426`): specify OpenCode V2 (`RFC-0039`,
  `REQ-HOC-*`) and coordinate native OpenCode plugin/permission wiring for
  `issue-preflight` (`RFC-0042`) alongside `#425`.
- [#309][309] (v0.0): reconcile GitHub MCP pull-request mutation denies across
  harnesses; coordinates with `RFC-0042`'s `DENY_MCP_RE` narrowing in
  `tools/repo-settings/src/schema.ts` for single-path `gh` enforcement.

## Settled decisions and baselines

| Authority | Contract carried into `#425` |
| --- | --- |
| `D8efc-003`, `D8efc-004` | Co-design `#425` with `#424` ahead of `#426` across all five v0.0 harnesses (`Claude Code`, `Cursor agent CLI 2.x`, `Antigravity`, `Codex`, `OpenCode`); audit Proposed `RFC-0035` before any reference use; codify five issue anti-patterns and natural developer prose. |
| `D2ffd-004` | Allocate `RFC-0041` (`REQ-ISS-001` to `099`) for GitHub issue governance and `RFC-0042` (`REQ-HOK-600` to `649`) for the single-purpose `P23` `issue-preflight` hook. |
| `D2ffd-005` | Enforce one author-conditional issue schema (universal public safety, title and problem; agent/maintainer fields optional for external contributors) covering `Task`, `Bug`, `Feature` and `harness_support`; track native `#425 -> #426` blocking. |
| `D2ffd-006` | Keep `Task` CLI-only off public `.github/ISSUE_TEMPLATE/`; auto-generate only the three public web forms (`Bug`, `Feature` dropping the RFC dropdown, `harness_support`) plus `config.yml` from `0041-github-issue-governance-reference.md`; retire standalone `rfi` GitHub issues; standardize `Task` (`Condensed:`, hold blockquote, `## Problem`, optional `## Scope` allowing `###`, `## Specifications and features`, `## Definition of done`, native dependency graph, `Agent-Session:`); keep body length advisory (`D40ff-011`); preserve the four-producer automated-alert carve-out; include five codebase prerequisites. |

Two independent read-only investigations anchor `RFC-0041` and `RFC-0042`:

1. **`RFC-0035` compliance audit (`M2ffd-003`, `VERDICT: fail`):** Verified 12
   compliant patterns safe to adapt (`K01` to `K12`) and 15 blocking defects to
   exclude and repair (`X01` to `X15`), ensuring `RFC-0042` stands strictly on
   Accepted governance plus `RFC-0041` with five-harness I/O, `D65ce-053`
   SHA-256 disclosures and complete `D40ff-008` recovery clauses.
2. **Live 204-issue corpus study (`M2ffd-005`, `2026-12-27`):** Measured all
   112 open `Task` issues (0 of 204 used `rfi`; 34 of 112 carried `"No due
   date"` footers; recent tasks expanded 8x to 7,626 median chars; prose
   blockers drifted from native GitHub dependencies within 48 hours), verified
   four live automated producers and uncovered five concrete codebase
   prerequisites.

## Delivery stages and gates

### Stage 0 — Foundation decision and plan

- Record `D2ffd-006` in [decisions.md](../decisions.md) (v1.75), update
  `P16` in [design-principles.md](../design-principles.md) (v1.68) and commit
  this plan ahead of `rfc-reviewer` (`D2ffd-003`).

### Stage 1 — Proposed RFC-0041, RFC-0042 and independent review

- Author `rfcs/0041-github-issue-governance.md` (`REQ-ISS-001` to `099`) plus
  `docs/engineering/rfcs/0041-github-issue-governance-{reference,diagrams,examples,test-plan}.md`.
- Author `rfcs/0042-hook-issue-preflight.md` (`REQ-HOK-600` to `649`) plus
  `docs/engineering/rfcs/0042-hook-issue-preflight-{diagrams,test-plan}.md`.
- Register both RFCs as `Proposed` in [rfcs/README.md](../../rfcs/README.md)
  and add failing feature groups (`F-ISS-001` to `F-ISS-004`, `F-HOK-600` to
  `F-HOK-602`) in [docs/features.json](../features.json) (`P8`).
- Converge both RFCs through subagent-orchestrating `rfc-reviewer`
  (`REQ-GOV-021` to `025`), `doc-reviewer` and `compliance-verifier`.
- Obtain commander or delegated session-commander acceptance (`D7141-071`)
  before Stage 2 code edits; follow up with a narrow `RFC-0015` amendment
  retiring the `rfi`-issue clauses of `REQ-PRC-095`, `101` and `102` (and
  `RFC-0016` maintenance item 19) once `#424`'s `RFC-0015` changes merge.

### Stage 2 — Prerequisites, form generator, shared linter and reader

- Apply the five codebase prerequisites (`D2ffd-006`): narrow `DENY_MCP_RE` in
  `tools/repo-settings/src/schema.ts`, sync `.github/settings.json` labels
  (`automated`, `superseded`, `quarantined`; omitting `rfi`), upgrade
  `status.ts`, `review.ts`, `platforms.yml` and `#147`, extract shared
  `countSentences()` with `tools/repo-check/src/progress.ts`, and ship thin
  `npm run issue:view -- <n>`.
- Implement `.github/ISSUE_TEMPLATE/*.yml` generation from
  `0041-github-issue-governance-reference.md` with drift checks in
  `npm run check`.
- Implement the shared offline issue linter (`npm run check:issue`,
  `npm run audit:issues`) and split read-only/comment GitHub Actions workflow
  `.github/workflows/issues.yml` (`P10`, `REQ-SEC-160`, `161`) plus weekly M4
  GraphQL checks (`REQ-PRC-102`).

### Stage 3 — Five-harness authoring, pre-flight hook and evaluations

- Ship canonical `agents/skills/issue-writer/`, `agents/prompts/issue-writer.md`,
  `agents/profiles/issue-writer.md` and five-harness synced native agents via
  `npm run agents:sync`.
- Implement `evaluateIssuePreflight` in `tools/agent-hooks/`, per-harness shims
  and OpenCode plugin/permission coordination (`#431`), GitHub MCP
  `create_issue`/`update_issue` denies across all five harnesses, pre-emission
  validation and privacy-stripped compliance logging (`RFC-0042`).
- Run `RFC-0014` behavioral evaluations across all five harnesses confirming
  `"file a gh issue"` yields a compliant gated issue alongside negative
  controls blocking invalid drafts and MCP bypasses.

### Stage 4 — Proof and closure

- Promote `F-ISS-*` and `F-HOK-600` to `F-HOK-602` in
  [docs/features.json](../features.json) only after all required `[example]`,
  `[property]` and `[environment]` tests pass (`P8`).
- Move this plan to `docs/plans/completed/425-github-issue-governance.md` when
  `#425` closes (`REQ-PRC-100`), unblocking `#426`.

[424]: https://github.com/nobul-tech/viewsesh/issues/424
[425]: https://github.com/nobul-tech/viewsesh/issues/425
[426]: https://github.com/nobul-tech/viewsesh/issues/426
[431]: https://github.com/nobul-tech/viewsesh/issues/431
[309]: https://github.com/nobul-tech/viewsesh/issues/309
