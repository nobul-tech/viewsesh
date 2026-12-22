# RFC-0022 Test plan: Shared API policy and budgets

- Supplement to: [RFC-0022](../../../rfcs/0022-api-policy-and-budgets.md)
- Normative status: Non-normative reference (requirements live exclusively in
  RFC-0022)

Verification cases for `RFC-0022` (`REQ-API-001` to `043`, `D8326-010`).

## TC-0022-01

Every requirement maps to failing feature `F-API-001` (proposed under `#343`)
or existing failing feature `F-DLV-070` (`#313`, `#315`, `#318`, `#319`). Rows
tagged `[environment]` require an environment test named
`<ID> environment: <where it runs>` in addition to offline unit or property
suites.

| Case | Requirement | Feature | Tier and proof | Input, expected outcome and negative control | Environment and open issue |
| --- | --- | --- | --- | --- | --- |
| TC-0022-01 | REQ-API-001 | F-API-001 | Unit (`tools/repo-check`), `[example]` | Clean product packages pass; fixture importing `api-policy` or a provider SDK inside `packages/core`, `packages/cli` or `apps/desktop` fails naming file, import and remedy | Offline; `#343` |
| TC-0022-02 | REQ-API-002 | F-API-001 | Unit + live CI/local check, `[example] [environment]` | Unapproved or disabled workload performs zero HTTP calls and prints prerequisite; enabling without verified controls fails check | GitHub Actions and local `launchd` after verification; `#343`, `#319` |
| TC-0022-03 | REQ-API-003 | F-API-001 | Unit (`tools/repo-check`) + workflow check, `[example] [environment]` | Real workflows pass; fixture adding `CLAUDE_CODE_OAUTH_TOKEN`, `CURSOR_API_KEY` or `ANTHROPIC_API_KEY` to CI fails naming file and key; local subscription runner ignores API dollar caps | Real `.github/workflows/` on GitHub Actions; `#343`, `#313` |
| TC-0022-04 | REQ-API-010 | F-API-001 | Unit (`tools/md-lint` / doc review), `[example]` | Planning table exists with date in `agentic-development.md` §K; RFC-0022 and `viewsesh-api` link to it without duplicating hard monthly caps | Offline; `#343` |
| TC-0022-05 | REQ-API-011 | F-API-001 | Unit + code review, `[example]` | Shared helper (`tools/ci/src/api-policy.ts`) operates statelessly per request; fixture writing cross-run monthly ledger state is rejected | Offline; `#343` |
| TC-0022-06 | REQ-API-012 | F-API-001 | Unit (`tools/ci/test/api-policy.test.ts`), `[example]` | Full usage response emits all token counts, model and cost; response missing `output_tokens` or cache fields marks missing value and dependent total `unknown` while keeping findings | Offline; `#343` |
| TC-0022-07 | REQ-API-013 | F-API-001 | Workflow check + live CI/local run, `[example] [environment]` | Setting `HARNESS_EVAL_CI_ENABLED=false` skips `harness-eval` without affecting `PR_API_REVIEW_ENABLED` or offline checks; fixture coupling both variables fails | GitHub Actions + local macOS `launchd`; `#343` |
| TC-0022-08 | REQ-API-020 | F-API-001 | Property (`tools/ci/test/api-policy.test.ts`), `[property]` | Generated model IDs outside the dated price table always return `skipped-unpriced` with zero transport calls, naming provider, model, priced options and action; priced models proceed | Offline; `#343` |
| TC-0022-09 | REQ-API-021 | F-API-001 | Property (`tools/ci/test/api-policy.test.ts`), `[property]` | Generated UTF-8 payloads and output allowances above cap always return `skipped-over-cap` with zero transport calls, naming estimate, cap, model and action; in-cap inputs proceed | Offline; `#343` |
| TC-0022-10 | REQ-API-022 | F-API-001 | Unit (`tools/ci/test/api-policy.test.ts`), `[example]` | Synthetic Anthropic and OpenAI 402/429/insufficient-quota and missing-auth responses return `exhausted` or `auth-unavailable`, stop affected retries, report skipped work and let an independent task in the same runner succeed | Offline; `#343` |
| TC-0022-11 | REQ-API-023 | F-API-001 | Property (`tools/ci/test/api-policy.test.ts`), `[property]` | Generated responses and errors containing synthetic bearer tokens, API keys and JWTs never appear in any emitted diagnostic string; normalized classes cover Anthropic, OpenAI and custom provider stubs | Offline; `#343` |
| TC-0022-12 | REQ-API-024 | F-API-001 | Unit + test-isolation check, `[example]` | All policy and provider unit suites pass with network disabled and injected fake transports; planted real-fetch call fails | Offline; `#343` |
| TC-0022-13 | REQ-API-030 | F-DLV-070 | Unit (`tools/ci/test/pr-api-review.test.ts`), `[example]` | Unset `PR_API_REVIEW_MODEL` selects `claude-haiku-5-5`; cap breach message names `PR_API_REVIEW_MODEL`; unpriced configured model skips without HTTP; Opus 5.5 example reproduces 18,000-token threshold | Offline; `#318`, `#343` |
| TC-0022-14 | REQ-API-031 | F-DLV-070 | Unit (`tools/repo-check`) + CI check, `[example] [environment]` | Real `pr-api-review.yml` and `.github/rulesets/main.json` pass; fixtures with bad trigger, secret, PR checkout, write permission on `authorize` or required-check entry fail naming job and fix | GitHub Actions workflow validation; `#313`, `#319` |
| TC-0022-15 | REQ-API-032 | F-DLV-070 | Feature check + live GitHub Actions run, `[example] [environment]` | Default `PR_API_REVIEW_ENABLED` stays off; promoting `F-DLV-070` without live run URL, exits, fork-skip and measured cost evidence fails; authorized runs verify end-to-end | GitHub Actions after commander opt-in; `#319` |
| TC-0022-16 | REQ-API-040 | F-API-001 | Unit (`tools/agent-sync`, `tools/repo-check`), `[example]` | Re-verified `docs/engineering/tool-evaluations/claude-api-skill.md` and `README.md` index pass; fixture placing upstream `claude-api` files in `agents/skills/` fails | Offline; `#343` |
| TC-0022-17 | REQ-API-041 | F-API-001 | Unit (`tools/agent-sync/test/sync.test.ts`), `[example]` | `agents/skills/viewsesh-api/SKILL.md` syncs cleanly to `.claude/skills/viewsesh-api/` and `.agents/skills/viewsesh-api/`; drifted copy or `claude-api` collision fails `agents:sync -- --check` | Offline; `#343` |
| TC-0022-18 | REQ-API-042 | F-API-001 | Independent doc and compliance review, `[example]` | `viewsesh-api/SKILL.md` explicitly states repository precedence over vendor skills; review fixture with conflicting default returns `needs-author` | Offline; `#343` |
| TC-0022-19 | REQ-API-043 | F-API-001 | Behavioral eval (RFC-0014), `[example] [environment]` | Baseline vs guided agent runs on synthetic unpriced-model, exhausted-funds and independent-work scenarios across supported harnesses with zero live paid calls | Real Claude Code, Cursor, Antigravity and Codex harnesses; `#343` |
