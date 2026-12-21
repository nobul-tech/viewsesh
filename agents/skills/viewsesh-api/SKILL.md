---
name: viewsesh-api
target-version: v0.0
description: "Use when building, testing, reviewing or operating metered external AI provider API integrations (Anthropic, OpenAI or future providers) in viewsesh engineering tooling, setting per-operation caps, handling missing pricing or exhausted funds, or coordinating Anthropic /claude-api guidance."
---

# Shared engineering API policy

Harness-independent operational guide for metered external AI provider APIs in
viewsesh engineering tooling (`D2882-010`, `D2882-012`, `D2882-016`,
`Df9cf-030`, [RFC-0022](../../../rfcs/0022-api-policy-and-budgets.md) Proposed
v1.0, issue `#343`). This skill stays distinct in name from Claude Code's
bundled `/claude-api` so `npm run agents:sync` delivers it across supported
harnesses without shadowing (`REQ-API-041`).

## Steps

1. **Enforce product boundary and precedence (`REQ-API-001`, `003`, `042`).**
   Keep all metered external API integrations inside engineering tooling
   (`tools/`, `.github/workflows/`, `agents/`) and outside the offline product
   (`packages/core`, `packages/cli`, `apps/desktop`; `D7141-024`, `D7141-061`).
   Keep local subscription-backed harness sessions separate from metered API
   controls and keep static API keys and subscription tokens
   (`CLAUDE_CODE_OAUTH_TOKEN`, `CURSOR_API_KEY`) outside CI secrets
   (`D7141-143`). Whenever Anthropic's `/claude-api` or another vendor skill
   disagrees with viewsesh decisions, RFCs or harness rules (including default
   model choice, per-operation caps, browser-based web reading or
   TypeScript/Node tooling), viewsesh specifications govern explicitly
   (`D65ce-025`, `REQ-API-042`).
2. **Use Anthropic `/claude-api` by reference (`REQ-API-040`).** Load
   Anthropic's bundled `/claude-api` skill directly in Claude Code, or consult
   upstream references via sparse checkout in Cursor, Antigravity and Codex
   following the re-verified tool evaluation record
   (`docs/engineering/tool-evaluations/claude-api-skill.md`, indexed in
   [tool-evaluations/README.md](../../../docs/engineering/tool-evaluations/README.md),
   pending `#343` recovery). Keep zero vendored `anthropics/skills` files in
   `agents/skills/`.
3. **Link planning estimates and provider controls (`REQ-API-010`, `011`,
   `013`).** Treat the dated monthly figures in
   [agentic-development.md](../../../docs/engineering/agentic-development.md#k-process-health)
   section K (initially 200 USD for Anthropic and 500 USD for OpenAI as of
   2026-12-15) as adjustable planning estimates rather than hard-coded software
   ceilings. Rely on provider console spending limits and available funds for
   monthly enforcement instead of adding a stateful cross-run spend ledger.
   Keep `HARNESS_EVAL_CI_ENABLED=false` (Plan B fallback to local `launchd`
   subscription runs; `D717a-017`) independent of `PR_API_REVIEW_ENABLED`.
4. **Apply per-operation guards and usage logging (`REQ-API-012`, `020`, `021`,
   `030`).** Before any OIDC exchange or provider HTTP call, look up
   `(provider, model)` in the dated local price table and compute upper-bound
   input tokens (`ceil(utf8Bytes / 3)`) plus worst-case cost from the output
   token allowance. Stop before spending when pricing is missing
   (`skipped-unpriced`) or when estimates exceed input or dollar caps
   (`skipped-over-cap`), emitting a secret-free diagnostic naming provider,
   model, priced options or cap, and recovery action (such as setting
   `PR_API_REVIEW_MODEL` to a cheaper priced model or adding verified dated
   prices in a reviewed pull request). Default advisory PR review to
   `claude-haiku-5-5` when `PR_API_REVIEW_MODEL` is unset (`D2882-003`). After
   a completed call, report provider, model, token categories and cost, marking
   any omitted usage field and dependent total as `unknown`.
5. **Handle exhaustion, auth errors and redaction (`REQ-API-022`, `023`,
   `031`).** Normalize outcomes across Anthropic, OpenAI and future providers
   into `allowed`, `skipped-unpriced`, `skipped-over-cap`, `exhausted`,
   `auth-unavailable` and `provider-error`. Redact bearer tokens, `x-api-key`
   headers, API keys and raw OIDC assertions from every log, summary, comment
   and issue body. On exhausted funds, quota limits or unavailable auth/OIDC,
   stop affected API calls without unbounded retries, report the skipped
   operation and recovery steps without secrets, and continue independent
   offline or other-provider work. Reach Anthropic in CI only through the
   single `main`-scoped GitHub OIDC rule with read-only pre-authorization and
   `persist-credentials: false`.
6. **Verify offline before activation (`REQ-API-002`, `024`, `032`, `043`).**
   Write synthetic offline unit and property tests with injected fake
   transports covering missing pricing, over-cap estimates, absent credentials,
   refused OIDC, exhausted funds and independent-work continuation before
   implementation or live activation. Keep `PR_API_REVIEW_ENABLED` and every
   new paid workload off by default until controls pass verification and the
   commander grants explicit approval (`Df9cf-030`). Before promoting the
   `viewsesh-api` feature to passing, run behavioral evaluations comparing
   baseline and guided runs across supported harnesses with zero live paid
   calls (`REQ-API-043`).

## Completion criteria

- Metered API code stays outside product packages, passes offline synthetic
  policy and redaction tests (`REQ-API-020` to `024`), leaves paid switches off
  pending commander approval (`REQ-API-002`, `032`) and keeps independent work
  running when pricing is missing or funds are exhausted.
