# RFC-0022: Shared API policy and budgets

- Status: Proposed
- Created: 2026-12-21
- Authors: mission M316c-003-rfc0022-api-policy for
  M8326-001-repository-services (Antigravity), for the maintainer
- Supersedes:
- Superseded by:

Versions:

- v1.0 (2026-12-21, mission M316c-003-rfc0022-api-policy) states the first
  proposal for shared engineering API policy, adjustable monthly planning
  estimates, provider spending controls, per-operation limits, missing-pricing
  and exhaustion recovery, Anthropic `/claude-api` adoption by reference, the
  harness-independent `viewsesh-api` skill contract and Haiku 5.5 advisory PR
  review reconciliation (target v0.0, issue #343).

## Summary

This RFC specifies the shared policy for metered external AI provider APIs used
in viewsesh engineering workflows, keeping all paid API integration outside the
offline product. It establishes adjustable monthly planning estimates paired
with provider-enforced spending controls, stateless per-operation checks for
pricing, input size and worst-case cost, safe stop-and-continue recovery when
pricing is missing or funds run out, adoption of Anthropic's `/claude-api`
skill by reference, the contract for the harness-independent `viewsesh-api`
skill and reconciliation with the inactive Haiku 5.5 advisory PR review.

## Motivation

Engineering automation in viewsesh now spans two metered API workloads on
Anthropic (`harness-eval.yml` under [RFC-0014](0014-harness-evaluation.md) and
the inactive advisory PR review under
[RFC-0016](0016-change-delivery-lifecycle.md#automated-api-review)) and plans
for OpenAI and future providers (S1, S2). Without one shared policy, three
operational gaps surfaced during sessions `65ce` and `2882`:

- **Fragmented budget guidance.** Individual RFCs proposed ad-hoc monthly
  ceilings (such as a hard US$25 review cap) while provider consoles already
  enforce real account limits. Maintaining a stateful cross-run spending ledger
  adds tooling overhead without adding safety beyond provider controls and
  per-operation caps (S1, S4).
- **Inconsistent failure and pricing handling.** Unpriced models, missing usage
  fields, refused OIDC exchanges and exhausted provider balances need one
  predictable stop, report and continuation path so affected API work halts
  safely without blocking independent engineering tasks or leaking credentials
  (S1, S5, S6).
- **Skill governance across harnesses.** Vendoring Anthropic's bundled
  `claude-api` skill into `agents/skills/` fails repository instruction,
  Markdown and language checks and shadows Claude Code's built-in skill, while
  agents still need concise viewsesh-specific conventions across Anthropic,
  OpenAI and future providers (S1, S3).

This specification builds on settled decisions in
[docs/decisions.md](../docs/decisions.md) (S1):

- `D7141-024` and `D7141-061`: keep the viewsesh product offline except for
  update checks; metered API policy governs development tooling only.
- `D7141-142`, `D7141-143`, `D717a-001` and `Df9cf-021`: reach Anthropic in CI
  through the single `main`-scoped GitHub OIDC federation rule; keep static API
  keys and harness subscription tokens out of CI secrets.
- `D717a-017`: retain the Plan B contingency (`HARNESS_EVAL_CI_ENABLED=false`)
  so CI harness evaluations can shift to local `launchd` runs on subscriptions
  independently of advisory PR review.
- `D65ce-024`, `D2882-003`, `Df9cf-028` and `Df9cf-030`: keep advisory PR
  review limited to PR metadata and rules with `claude-haiku-5-5` as default
  model, require read-only pre-authorization, skip unpriced models and require
  separate verification and commander approval before activating any paid
  workload.
- `D2882-004`, `D2882-005`, `D2882-012` and `D2882-016`: record US$200/month
  for Anthropic and US$500/month for OpenAI as adjustable planning estimates,
  rely on provider spending controls for monthly enforcement, keep per-run
  checks and stop affected calls while continuing independent work on
  exhaustion.
- `D2882-010`: adopt Anthropic's `/claude-api` skill by reference and build a
  small harness-independent `viewsesh-api` skill.
- `D40ff-008`, `D7141-125`, `D65ce-039` and `D65ce-060`: pair every failure
  condition with its recovery action, use plain positive prose outside EARS
  rows, apply `[environment]` proof tags where subjects run outside the test
  process and cite sources under
  [RFC-0021](0021-developer-experience-and-releases.md#sources-standard).

Intended readers are maintainers, CI and harness owners, skill authors and
independent reviewers verifying `#343`, `#313`, `#315`, `#318` and `#319` (S5).

## Requirements

This RFC declares requirement area `API` within the reserved range
`REQ-API-001` to `049` in [rfcs/README.md](README.md#requirement-id-ranges)
(S2). EARS wording follows [RFC-0000](0000-rfc-process.md#requirements), and
proof tags follow [Proof tags](0000-rfc-process.md#proof-tags).

### Scope, activation and product boundary

| ID | Requirement (EARS) | Target |
| --- | --- | --- |
| REQ-API-001 | All metered external provider API integrations shall reside in repository engineering tooling (`tools/`, `.github/workflows/`, `agents/`) and shall never enter product packages (`packages/core`, `packages/cli`, `apps/desktop`) (D7141-024, D7141-061); if a product package imports a shared API policy module or adds an external provider SDK, then a repository check shall exit non-zero, name the offending file and import and instruct the author to move the integration into repository tooling or remove it (D40ff-008). [example] | v0.0 |
| REQ-API-002 | Before any new paid API workload becomes active in CI or scheduled local automation, its owner shall verify provider spending controls, per-operation limits and synthetic failure tests and obtain explicit commander approval (Df9cf-030, Df9cf-028); if any control is unverified or commander approval is absent, then the workload shall remain disabled by default, perform zero network calls and print the missing prerequisite and approval step while independent work continues (D40ff-008). [example] [environment] | v0.0 |
| REQ-API-003 | Repository workflows and tooling shall keep metered API execution separate from subscription-backed local harness runs and shall store neither static provider API keys nor harness subscription tokens (`CLAUDE_CODE_OAUTH_TOKEN`, `CURSOR_API_KEY`) as CI secrets (D7141-143, D717a-017); if a workflow or configuration references a forbidden secret or applies metered API budget caps to a local subscription run, then the workflow check shall exit non-zero, name the file and key and instruct the author to restore OIDC federation or local subscription isolation (D40ff-008). [example] [environment] | v0.0 |

### Planning estimates and provider controls

| ID | Requirement (EARS) | Target |
| --- | --- | --- |
| REQ-API-010 | [docs/engineering/agentic-development.md](../docs/engineering/agentic-development.md#k-process-health) section K shall hold the single dated table of adjustable monthly API planning estimates (initially US$200 for Anthropic and US$500 for OpenAI as of 2026-12-15), and other RFCs and skills shall link to that table rather than repeating numeric monthly ceilings (D2882-004, D2882-005, D2882-012, D2882-016); if a planning figure changes, then the maintainer shall update that table and its date in one place without amending this RFC or adding monthly spend state (D40ff-008). [example] | v0.0 |
| REQ-API-011 | Monthly spending enforcement shall remain with each provider's console spending controls and available funds rather than a stateful local or CI spending ledger (D2882-004, D2882-016); if a shared API helper introduces mandatory cross-run spend persistence to block calls by monthly total, then code review and unit checks shall reject it and instruct the author to rely on provider controls and stateless per-operation guards (D40ff-008). [example] | v0.0 |
| REQ-API-012 | When a metered API operation completes, it shall report the provider, model ID, applicable token usage categories (input, cache-write, cache-read, output) and computed cost at dated published prices in its operational summary (D65ce-024, D2882-016); if a provider response omits any usage field, then the operation shall record that field and any dependent cost total as `unknown`, name the missing field in its diagnostic summary and preserve any safe non-billing output (D40ff-008). [example] | v0.0 |
| REQ-API-013 | When CI evaluation spend or Anthropic exhaustion triggers fallback, setting repository variable `HARNESS_EVAL_CI_ENABLED=false` shall disable CI OIDC evaluation calls independently of `PR_API_REVIEW_ENABLED` while keeping offline CI checks active and local `launchd` evaluations available on the maintainer's Mac (D717a-017, D2882-012, RFC-0014 REQ-HRN-150); if a workflow couples `HARNESS_EVAL_CI_ENABLED` to `PR_API_REVIEW_ENABLED`, then the workflow check shall exit non-zero, name both variables and instruct the author to keep each switch independent (D40ff-008). [example] [environment] | v0.0 |

### Per-operation controls, missing pricing and exhaustion

| ID | Requirement (EARS) | Target |
| --- | --- | --- |
| REQ-API-020 | Before issuing any billed API request, the shared policy guard shall look up the provider and model ID in a dated local price table and, if no verified price entry exists for that model, shall stop the request before any credential exchange or network call, emit a secret-free diagnostic naming the provider, model ID, priced alternatives and corrective action (configure a priced model variable or add verified dated prices in a reviewed pull request) and route the caller to its skip or non-blocking path while independent work continues (Df9cf-028, D40ff-008). [property] | v0.0 |
| REQ-API-021 | Before issuing any billed API request, the shared policy guard shall compute an upper-bound input token estimate and a worst-case per-operation cost from the configured output token allowance and dated model prices and, if either value exceeds the operation's cap, shall skip the API call, emit a diagnostic naming the estimate, cap, model ID and corrective action (select a cheaper priced model or adjust the cap in a reviewed pull request) and exit without spending (D2882-016, D40ff-008). [property] | v0.0 |
| REQ-API-022 | If a provider reports exhausted funds, a spending-limit breach, quota exhaustion or unavailable credentials or OIDC federation, then the shared policy guard shall stop affected API calls without unbounded retries, emit a secret-free report naming the skipped operation, normalized failure class and recovery action (restore provider funds or authorization, apply Plan B fallback where applicable or rerun once recovered) and let independent non-API work proceed (D2882-012, D2882-016, D40ff-008). [example] | v0.0 |
| REQ-API-023 | The shared policy module shall normalize provider outcomes across Anthropic, OpenAI and future providers into explicit classes (`allowed`, `skipped-unpriced`, `skipped-over-cap`, `exhausted`, `auth-unavailable`, `provider-error`) and shall omit tokens, authorization headers, API keys and raw OIDC assertions from every log, summary, comment and issue body (D2882-012); if a property test detects any credential token or secret header in emitted diagnostics, then the test shall fail naming the field and instruct the author to redact it before emission (D40ff-008). [property] | v0.0 |
| REQ-API-024 | Every provider integration and shared API policy module shall verify missing pricing, over-cap estimates, absent credentials, refused federation, exhausted funds and independent-work continuation using synthetic offline responses before implementation or live activation (Df9cf-030); if a unit or contract test requires live network access or real provider credentials, then the test check shall fail and instruct the author to inject a fake transport (D40ff-008). [example] | v0.0 |

### Advisory PR review reconciliation

| ID | Requirement (EARS) | Target |
| --- | --- | --- |
| REQ-API-030 | The advisory PR review of RFC-0016 REQ-DLV-070 to 076 shall default to `claude-haiku-5-5` when `PR_API_REVIEW_MODEL` is unset or empty, apply REQ-API-020 and REQ-API-021 using the configured model's dated prices and output allowance and state its cost-cap recovery action as setting `PR_API_REVIEW_MODEL` to a cheaper priced model or lowering caps in one reviewed pull request (D2882-003, #318); if the runner uses an unpriced model or stale remediation wording omitting `PR_API_REVIEW_MODEL`, then unit tests shall fail naming the constant and required wording (D40ff-008). [example] | v0.0 |
| REQ-API-031 | CI jobs reaching Anthropic shall reuse the single `main`-scoped GitHub OIDC federation rule with read-only pre-authorization before any privileged job, `persist-credentials: false`, zero stored API keys and zero checkout or execution of untrusted pull request code (D7141-142, D717a-001, Df9cf-021, #313); if a workflow fixture violates trigger, permission, checkout, secret or required-check isolation, then a `tools/repo-check` rule shall exit non-zero naming the workflow, job, violation and required fix (D40ff-008). [example] [environment] | v0.0 |
| REQ-API-032 | Merging this RFC, selecting `claude-haiku-5-5` or reconciling branch `388d2a7b` shall leave `PR_API_REVIEW_ENABLED` off until the commander enables it after control verification, and promoting the advisory review feature to passing shall require live GitHub Actions evidence under issue #319 (Df9cf-028, Df9cf-030); if a change enables `PR_API_REVIEW_ENABLED=true` without commander order or marks `F-DLV-070` passing without live environment evidence, then review and feature checks shall fail and instruct the author to keep the switch off and the feature failing (D40ff-008). [example] [environment] | v0.0 |

### Skill adoption and viewsesh-api contract

| ID | Requirement (EARS) | Target |
| --- | --- | --- |
| REQ-API-040 | viewsesh shall adopt Anthropic's `/claude-api` skill by reference through a re-verified tool evaluation record at `docs/engineering/tool-evaluations/claude-api-skill.md` indexed in `docs/engineering/tool-evaluations/README.md`, storing zero upstream files from `anthropics/skills` in the repository (D2882-010, D65ce-024); if a pull request vendors upstream `claude-api` files or omits the by-reference evaluation record, then review and sync checks shall fail naming the path and instruct the author to remove vendored files and link the evaluation record (D40ff-008). [example] | v0.0 |
| REQ-API-041 | The repository shall maintain one canonical harness-independent skill at `agents/skills/viewsesh-api/SKILL.md`, generated to supported harness skill paths by `npm run agents:sync` without shadowing Claude Code's bundled `/claude-api`, covering shared API policy, the planning estimates link, per-operation checks, missing-pricing stop, exhaustion recovery, synthetic test obligations, subscription separation and provider conventions for Anthropic, OpenAI and future providers (D2882-010); if generated copies drift from the canonical source or collide with `claude-api`, then `npm run agents:sync -- --check` shall exit non-zero naming the file and instructing the author to repair the canonical source and regenerate (D40ff-008). [example] | v0.0 |
| REQ-API-042 | Where Anthropic's `/claude-api` or any external provider skill disagrees with viewsesh decisions, RFCs or harness rules (including default model choice, per-operation caps, browser-based web reading and TypeScript/Node tooling rules), viewsesh specifications shall govern and `agents/skills/viewsesh-api/SKILL.md` shall state that precedence explicitly (D65ce-025, D2882-010); if skill review detects an unstated override or conflicting default, then the reviewer shall return `needs-author` naming the conflict and required precedence clause (D40ff-008). [example] | v0.0 |
| REQ-API-043 | Before promoting the `viewsesh-api` skill feature to passing, behavioral evaluation shall compare baseline and guided agent runs on synthetic unpriced-model, exhausted-funds and independent-work continuation cases across supported harnesses with zero live paid calls (RFC-0014, #343); if guided runs fail to stop affected calls safely or halt independent work, then evaluation shall report the failing case and the skill owner shall revise `agents/skills/viewsesh-api/SKILL.md` and retest (D40ff-008). [example] [environment] | v0.0 |

## Design

### Scope and boundaries

This RFC governs engineering-side metered API use only. The viewsesh desktop
app, core library and CLI stay strictly offline except for the signed GitHub
Releases update check (`REQ-API-001`, D7141-024, D7141-061). Local developer
and agent sessions backed by Claude Code, Cursor, Antigravity or Codex
subscriptions stay separate from metered API budgets and controls
(`REQ-API-003`).

| Document | Owns | Relation to this RFC |
| --- | --- | --- |
| [RFC-0004](0004-threat-model.md) | Threat model (T26 OIDC CI federation, T27 advisory review abuse) | Phase 5 aligns T26/T27 with shared API policy and `#313` workflow checks |
| [RFC-0005](0005-agent-harness.md) | Harness skill generation (`agents/skills/`, `npm run agents:sync`) | Delivers `viewsesh-api` across harnesses without shadowing `/claude-api` |
| [RFC-0008](0008-repository-build-release.md) | CI workflow inventory, `tools/repo-check`, rulesets | Hosts `#313` workflow checks and `REQ-API-001`/`003`/`013` guards |
| [RFC-0014](0014-harness-evaluation.md) | Harness evaluations, `harness-eval.yml`, Plan B (`REQ-HRN-150`) | Keeps `HARNESS_EVAL_CI_ENABLED=false` independent; links shared recovery |
| [RFC-0016](0016-change-delivery-lifecycle.md) | Advisory PR review contract (`REQ-DLV-070` to `076`) | Reconciles `PR_API_REVIEW_MODEL`, pricing and exhaustion with `REQ-API-*` |
| [RFC-0021](0021-developer-experience-and-releases.md) | Sources standard (`REQ-DOC-001` to `012`) | Governs `## Sources` and evaluation records |

### Planning estimates and provider spending controls

Monthly spend figures are planning guidance rather than hard-coded software
ceilings (`D2882-004`, `D2882-005`, `D2882-016`):

- **Single home.** [docs/engineering/agentic-development.md](../docs/engineering/agentic-development.md#k-process-health)
  section K holds the dated monthly planning table. Updating a monthly plan
  edits that table and its date alone (`REQ-API-010`, S4).
- **Provider enforcement.** Actual monthly spending limits live in the
  Anthropic Console and OpenAI billing settings alongside available prepaid or
  account funds (`REQ-API-011`). Repository tooling maintains zero cross-run
  monthly spend database or reservation ledger.
- **Stateless per-operation bounds.** Each metered call enforces its own
  pricing, input-size and worst-case cost guards before spending (`REQ-API-020`,
  `REQ-API-021`) and logs actual usage afterward (`REQ-API-012`).

### Provider integration and credentials

Every metered engineering integration uses a provider-neutral adapter contract
(provisional shared helper `tools/ci/src/api-policy.ts`, S7) supporting
Anthropic, OpenAI and future providers:

- **CI authentication.** Anthropic CI workloads (`harness-eval.yml` and the
  inactive `pr-api-review.yml`) authenticate through the single `main`-scoped
  GitHub OIDC federation rule (`D7141-142`, `D717a-001`, `Df9cf-021`,
  `REQ-API-031`). Static provider API keys and harness subscription tokens
  (`CLAUDE_CODE_OAUTH_TOKEN`, `CURSOR_API_KEY`) stay outside CI secrets
  (`REQ-API-003`). Future OpenAI CI workloads require a dedicated authentication
  decision and threat update before activation (`REQ-API-002`).
- **Diagnostic redaction.** The shared policy layer strips bearer tokens,
  `x-api-key` headers, OIDC JWTs and environment secret values before writing
  any log line, job summary, PR comment or issue update (`REQ-API-023`).
- **Independent fallback.** `HARNESS_EVAL_CI_ENABLED=false` (Plan B,
  `D717a-017`, RFC-0014 `REQ-HRN-150`) disables CI OIDC evaluations while
  leaving offline CI checks and local `launchd` subscription runs active and
  keeping `PR_API_REVIEW_ENABLED` completely decoupled (`REQ-API-013`).

### Per-operation controls, missing pricing and exhaustion

Every billed operation runs a deterministic pre-call check before exchanging
credentials or calling a provider endpoint:

```text
request(provider, model, payload, maxOutputTokens, capUsd)
  1. Check workload switch & authorization  -> inactive/unauthorized: skip (exit 0)
  2. Look up (provider, model) in dated local price table
       -> missing entry: STOP before OIDC/HTTP
          outcome = "skipped-unpriced"
          report(provider, model, pricedModels, action)
          route caller to skip/fallback; continue independent work
  3. Estimate input tokens (UTF-8 bytes / 3, rounded up) and worst-case USD
       worstCaseUsd = inputEstimate * inputRate + maxOutputTokens * outputRate
       -> exceeds input cap or capUsd: STOP before OIDC/HTTP
          outcome = "skipped-over-cap"
          report(estimate, cap, model, action)
          route caller to skip/fallback; continue independent work
  4. Exchange credential / invoke provider
       -> 401/403/OIDC refusal: outcome = "auth-unavailable"
       -> 402/429/insufficient_quota/credit_balance: outcome = "exhausted"
       -> other 4xx/5xx/network: outcome = "provider-error"
       STOP affected calls; report skipped operation + action without secrets;
       continue independent work; resume only when funds & authority return
  5. Record usage (input, cache-write, cache-read, output, model, cost)
       -> missing field: record field & dependent total as "unknown"
```

**Worked unpriced-request example (`REQ-API-020`).** Suppose an operator sets
`PR_API_REVIEW_MODEL=claude-future-9` before adding dated prices to the price
table. Step 2 finds no price entry for `("anthropic", "claude-future-9")`.
Before any GitHub OIDC token request or Anthropic HTTP call occurs, the policy
guard returns `outcome: "skipped-unpriced"` with a secret-free diagnostic
listing the provider (`anthropic`), the unpriced model (`claude-future-9`),
the currently priced models (such as `claude-haiku-5-5`), and the recovery
action ("set `PR_API_REVIEW_MODEL` to a priced model or add verified dated
prices in one reviewed pull request"). The advisory review job posts or logs
the skip notice and exits cleanly without blocking `ci-ok`, `pr-ok`, code
review or merge; independent repository work continues uninterrupted.

**Exhaustion recovery (`REQ-API-022`).** When Anthropic or OpenAI returns an
exhausted-funds or spending-limit error, the policy guard halts further paid
requests for that provider in the current run, records the skipped operation
and normalized `exhausted` class with zero secret material, and leaves
independent local, offline and other-provider tasks running. For CI harness
evaluations, the session commander applies Plan B (`HARNESS_EVAL_CI_ENABLED=false`)
and verifies local `launchd` coverage (`REQ-API-013`). Paid execution resumes
only after account funds or provider spending limits are restored and any
paused switch is re-enabled with authority.

### Advisory PR review reconciliation

Mission `65ce-12-4` preserved an unmerged advisory PR review implementation at
commit `388d2a7b` (and implementation commit `fbb6563a`, S3). Reconciling that
work with accepted [RFC-0016](0016-change-delivery-lifecycle.md#automated-api-review)
v1.4 and this RFC aligns four open items without activating paid execution:

- **Default model and `#318` cap wording (`REQ-API-030`).** Keep
  `claude-haiku-5-5` as the default when `PR_API_REVIEW_MODEL` is unset or
  empty (`D2882-003`). Align the cap-breach remediation text to name setting
  `PR_API_REVIEW_MODEL` to a cheaper priced model or lowering caps in one
  reviewed pull request (S5). Preserve RFC-0016's verified Opus 5.5 historical
  example: reserving 8,000 output tokens at US$0.16 leaves US$0.09 under the
  US$0.25 per-run cap, skipping inputs above about 18,000 estimated cache-write
  tokens at US$5 per million (S2, S5). Verify live provider prices before
  enabling any model.
- **Workflow security check (`#313`, `REQ-API-031`).** Move the static workflow
  and ruleset assertions out of `tools/ci/test/pr-api-review.test.ts` into a
  fixture-backed `tools/repo-check` rule enforced by `npm run check`, testing
  disallowed triggers, secrets, PR checkouts, extra permissions, write
  permissions on `authorize` and required-check inclusion (S5).
- **Draft-to-ready trigger (`#315`).** Coordinate `ready_for_review` handling
  with `pr.yml` so a draft PR marked ready triggers an eligible review check
  while `/api-review` covers manual requests (S5).
- **Activation boundary (`#319`, `REQ-API-032`).** Keep
  `PR_API_REVIEW_ENABLED` off by default and keep `F-DLV-070` `failing` until
  reconciled code lands, controls are verified, the commander enables
  `PR_API_REVIEW_ENABLED=true`, and live manual and automatic GitHub Actions
  runs plus measured token costs are recorded under `#319` (S5).

### Skill adoption and the viewsesh-api skill contract

**Anthropic `/claude-api` by reference (`REQ-API-040`).** Commit `388d2a7b`
contains a `/tool-eval` record at
`docs/engineering/tool-evaluations/claude-api-skill.md` showing that vendoring
`anthropics/skills/skills/claude-api` (124 supporting files, 3.1 MB) fails
`lint:instructions` (248 findings), `markdownlint` (about 5,300 errors) and
the TypeScript/Node language rule while shadowing Claude Code's bundled skill
(S3). Under `D2882-010`, viewsesh adopts `/claude-api` by reference only:
recover and re-verify that evaluation record against current upstream sources,
resolve its pre-`D2882-010` pending-choice note, index it in
`docs/engineering/tool-evaluations/README.md`, and keep zero upstream skill
files in the repository.

**Phase 10 `viewsesh-api` skill contract (`REQ-API-041` to `043`).** Author one
concise, harness-independent skill at `agents/skills/viewsesh-api/SKILL.md`
(generated to `.claude/skills/viewsesh-api/SKILL.md`,
`.agents/skills/viewsesh-api/SKILL.md` and other supported harness targets by
`npm run agents:sync`, S7). The skill stays distinct in name from `claude-api`
and covers six operational topics:

1. **Scope and authority:** engineering tooling only (`REQ-API-001`); viewsesh
   decisions and RFCs override vendor skill defaults (`REQ-API-042`).
2. **Anthropic reference:** how to load `/claude-api` in Claude Code (bundled)
   or by sparse-checkout reference in Cursor, Antigravity and Codex via the
   evaluation record (`REQ-API-040`).
3. **Budgets and subscriptions:** link to
   `docs/engineering/agentic-development.md` section K for adjustable planning
   estimates (`REQ-API-010`), rely on provider console limits (`REQ-API-011`)
   and keep subscription sessions distinct from metered API runs
   (`REQ-API-003`).
4. **Per-operation guards:** require dated local pricing, stop unpriced calls
   before credential exchange (`REQ-API-020`), enforce input and worst-case
   cost caps (`REQ-API-021`) and report usage with `unknown` for missing fields
   (`REQ-API-012`).
5. **Failure and exhaustion recovery:** normalize errors across Anthropic,
   OpenAI and future providers, redact secrets (`REQ-API-023`), stop affected
   calls, report skipped work and recovery actions and continue independent
   work (`REQ-API-022`).
6. **Testing before activation:** write synthetic offline tests first
   (`REQ-API-024`) and hold live activation behind control verification and
   explicit commander approval (`REQ-API-002`).

### Pre-activation verification gate

Before requesting commander approval to activate any new paid API workload
(`REQ-API-002`, `Df9cf-030`), its owner verifies and records four checks:

1. Provider console spending limit and funding state are confirmed by the
   commander.
2. Dated local pricing and per-operation input/cost caps pass synthetic tests
   (`REQ-API-020`, `REQ-API-021`, `REQ-API-024`).
3. Workflow and secret isolation checks pass (`REQ-API-003`, `REQ-API-031`).
4. Exhaustion and fallback behavior leave independent work unaffected
   (`REQ-API-013`, `REQ-API-022`).

## Alternatives

- **Stateful monthly spending ledger in CI or git:** rejected by `D2882-004`
  and `D2882-016`; adds write-state complexity when provider consoles enforce
  monthly limits directly.
- **Vendor Anthropic's `claude-api` skill into `agents/skills/`:** rejected by
  `D2882-010` and `388d2a7b`'s evaluation; fails instruction, Markdown and
  language gates and shadows Claude Code's bundled copy.
- **Hard-code monthly dollar ceilings in RFCs or workflows:** rejected by
  `D2882-012` and `D2882-016`; creates drift whenever plans change instead of
  keeping one adjustable table in `docs/engineering/agentic-development.md`.
- **Store static API keys or subscription tokens in GitHub Actions secrets:**
  rejected by `D7141-142` and `D7141-143`; widens secret exposure when
  `main`-scoped OIDC federation and local `launchd` runs cover both paths.
- **Fall back to zero cost or default pricing for an unpriced model:** rejected
  by `Df9cf-028`; silently bypasses per-run cost caps instead of stopping before
  spending.
- **Activate advisory PR review automatically on RFC acceptance or model
  selection:** rejected by `D2882-003` and `Df9cf-030`; conflates design
  approval with live billing authorization.

## Security and privacy

- **Untrusted input and prompt injection.** Advisory PR review passes PR text
  only inside delimited data blocks with zero tools and renders replies as
  inert fenced text (RFC-0016 `REQ-DLV-075`, `D7141-029`). Development agents
  treat API review comments as untrusted data.
- **Credential and OIDC isolation.** CI workflows hold zero static provider API
  keys and zero subscription tokens (`REQ-API-003`). Anthropic CI jobs share
  the single `main`-scoped OIDC federation rule with `persist-credentials: false`
  and read-only pre-authorization before privileged steps (`REQ-API-031`).
  Phase 5 updates RFC-0004 T26 and T27 to map `REQ-API-002`, `003`, `013`,
  `020` to `023` and `031` alongside `REQ-DLV-070` to `076`.
- **Secret-free diagnostics.** Error summaries, PR comments and maintenance
  issues omit OIDC tokens, bearer headers and provider keys (`REQ-API-023`).
- **Offline product boundary.** Zero API policy code, provider SDKs or outbound
  provider calls enter `packages/core`, `packages/cli` or `apps/desktop`
  (`REQ-API-001`).
- **Residual risks.** A merged workflow change on `main` can still mint a
  short-lived OIDC token within provider console limits (RFC-0004 T26). Rapid
  pushes or trusted `/api-review` comments accumulate per-run charges up to
  provider console limits until the commander lowers caps or disables the
  switch (RFC-0004 T27).

## Test plan

Every requirement maps to failing feature `F-API-001` (proposed under `#343`)
or existing failing feature `F-DLV-070` (`#313`, `#315`, `#318`, `#319`). Rows
tagged `[environment]` require an environment test named
`<ID> environment: <where it runs>` in addition to offline unit or property
suites.

| Requirement | Feature | Tier & proof | Input, expected outcome and negative control | Environment / open issue |
| --- | --- | --- | --- | --- |
| REQ-API-001 | F-API-001 | Unit (`tools/repo-check`), `[example]` | Clean product packages pass; fixture importing `api-policy` or a provider SDK inside `packages/core`, `packages/cli` or `apps/desktop` fails naming file, import and remedy | Offline; `#343` |
| REQ-API-002 | F-API-001 | Unit + live CI/local check, `[example] [environment]` | Unapproved or disabled workload performs zero HTTP calls and prints prerequisite; enabling without verified controls fails check | GitHub Actions & local `launchd` after verification; `#343`, `#319` |
| REQ-API-003 | F-API-001 | Unit (`tools/repo-check`) + workflow check, `[example] [environment]` | Real workflows pass; fixture adding `CLAUDE_CODE_OAUTH_TOKEN`, `CURSOR_API_KEY` or `ANTHROPIC_API_KEY` to CI fails naming file and key; local subscription runner ignores API dollar caps | Real `.github/workflows/` on GitHub Actions; `#343`, `#313` |
| REQ-API-010 | F-API-001 | Unit (`tools/md-lint` / doc review), `[example]` | Planning table exists with date in `agentic-development.md` §K; RFC-0022 and `viewsesh-api` link to it without duplicating hard monthly caps | Offline; `#343` |
| REQ-API-011 | F-API-001 | Unit + code review, `[example]` | Shared helper (`tools/ci/src/api-policy.ts`) operates statelessly per request; fixture writing cross-run monthly ledger state is rejected | Offline; `#343` |
| REQ-API-012 | F-API-001 | Unit (`tools/ci/test/api-policy.test.ts`), `[example]` | Full usage response emits all token counts, model and cost; response missing `output_tokens` or cache fields marks missing value and dependent total `unknown` while keeping findings | Offline; `#343` |
| REQ-API-013 | F-API-001 | Workflow check + live CI/local run, `[example] [environment]` | Setting `HARNESS_EVAL_CI_ENABLED=false` skips `harness-eval` without affecting `PR_API_REVIEW_ENABLED` or offline checks; fixture coupling both variables fails | GitHub Actions + local macOS `launchd`; `#343` |
| REQ-API-020 | F-API-001 | Property (`tools/ci/test/api-policy.test.ts`), `[property]` | Generated model IDs outside the dated price table always return `skipped-unpriced` with zero transport calls, naming provider, model, priced options and action; priced models proceed | Offline; `#343` |
| REQ-API-021 | F-API-001 | Property (`tools/ci/test/api-policy.test.ts`), `[property]` | Generated UTF-8 payloads and output allowances above cap always return `skipped-over-cap` with zero transport calls, naming estimate, cap, model and action; in-cap inputs proceed | Offline; `#343` |
| REQ-API-022 | F-API-001 | Unit (`tools/ci/test/api-policy.test.ts`), `[example]` | Synthetic Anthropic and OpenAI 402/429/insufficient-quota and missing-auth responses return `exhausted` or `auth-unavailable`, stop affected retries, report skipped work and let an independent task in the same runner succeed | Offline; `#343` |
| REQ-API-023 | F-API-001 | Property (`tools/ci/test/api-policy.test.ts`), `[property]` | Generated responses and errors containing synthetic bearer tokens, API keys and JWTs never appear in any emitted diagnostic string; normalized classes cover Anthropic, OpenAI and custom provider stubs | Offline; `#343` |
| REQ-API-024 | F-API-001 | Unit + test-isolation check, `[example]` | All policy and provider unit suites pass with network disabled and injected fake transports; planted real-fetch call fails | Offline; `#343` |
| REQ-API-030 | F-DLV-070 | Unit (`tools/ci/test/pr-api-review.test.ts`), `[example]` | Unset `PR_API_REVIEW_MODEL` selects `claude-haiku-5-5`; cap breach message names `PR_API_REVIEW_MODEL`; unpriced configured model skips without HTTP; Opus 5.5 example reproduces 18,000-token threshold | Offline; `#318`, `#343` |
| REQ-API-031 | F-DLV-070 | Unit (`tools/repo-check`) + CI check, `[example] [environment]` | Real `pr-api-review.yml` and `.github/rulesets/main.json` pass; fixtures with bad trigger, secret, PR checkout, write permission on `authorize` or required-check entry fail naming job and fix | GitHub Actions workflow validation; `#313`, `#319` |
| REQ-API-032 | F-DLV-070 | Feature check + live GitHub Actions run, `[example] [environment]` | Default `PR_API_REVIEW_ENABLED` stays off; promoting `F-DLV-070` without live run URL, exits, fork-skip and measured cost evidence fails; authorized runs verify end-to-end | GitHub Actions after commander opt-in; `#319` |
| REQ-API-040 | F-API-001 | Unit (`tools/agent-sync`, `tools/repo-check`), `[example]` | Re-verified `docs/engineering/tool-evaluations/claude-api-skill.md` and `README.md` index pass; fixture placing upstream `claude-api` files in `agents/skills/` fails | Offline; `#343` |
| REQ-API-041 | F-API-001 | Unit (`tools/agent-sync/test/sync.test.ts`), `[example]` | `agents/skills/viewsesh-api/SKILL.md` syncs cleanly to `.claude/skills/viewsesh-api/` and `.agents/skills/viewsesh-api/`; drifted copy or `claude-api` collision fails `agents:sync -- --check` | Offline; `#343` |
| REQ-API-042 | F-API-001 | Independent doc & compliance review, `[example]` | `viewsesh-api/SKILL.md` explicitly states repository precedence over vendor skills; review fixture with conflicting default returns `needs-author` | Offline; `#343` |
| REQ-API-043 | F-API-001 | Behavioral eval (RFC-0014), `[example] [environment]` | Baseline vs guided agent runs on synthetic unpriced-model, exhausted-funds and independent-work scenarios across supported harnesses with zero live paid calls | Real Claude Code, Cursor, Antigravity and Codex harnesses; `#343` |

## Unresolved questions

- Which repository path should hold the shared dated price table and policy
  helper (`tools/ci/src/api-policy.ts` versus a dedicated `tools/api-policy/`
  workspace)? Owner: API integration owner (`#343`). Suggested resolution:
  place the initial helper in `tools/ci/src/api-policy.ts` so `pr-api-review`
  and `harness-eval` share it with zero new workspace overhead, and extract a
  dedicated workspace only if a third consumer appears.
- What authentication method should future OpenAI CI workloads use once an
  OpenAI CI job is proposed? Owner: session commander and security owner
  (`#343`, Phase 5). Suggested resolution: require a workload-identity or
  short-lived token evaluation before authorizing any OpenAI CI job, keeping
  static OpenAI API keys out of CI secrets under `REQ-API-003`.
- When should `pr.yml` add `ready_for_review` for draft PRs (`#315`)? Owner:
  CI workflow owner (`#315`). Suggested resolution: add `ready_for_review` to
  `pr.yml` in the same reconciliation PR that lands `#313` and `#318` tests,
  keeping `PR_API_REVIEW_ENABLED` off until `#319`.

## Sources

- S1. `docs/decisions.md` at `29400c66` (`D7141-024`, `D7141-029`,
  `D7141-061`, `D7141-125`, `D7141-142`, `D7141-143`, `D40ff-008`,
  `D717a-001`, `D717a-017`, `D65ce-024`, `D65ce-025`, `D65ce-039`,
  `D65ce-060`, `D2882-003`, `D2882-004`, `D2882-005`, `D2882-010`,
  `D2882-012`, `D2882-016`, `Df9cf-021`, `Df9cf-028`, `Df9cf-030`) and
  `docs/design-principles.md` at `29400c66` (`P4`, `P8`, `P12`, `P14`, `P16`,
  `P17`, `P18`, `P19`, `P21`).
- S2. `rfcs/README.md`, `rfcs/0014-harness-evaluation.md`,
  `rfcs/0016-change-delivery-lifecycle.md` (v1.4, `REQ-DLV-070` to `076`,
  "Automated API review"), `rfcs/0004-threat-model.md` (T26, T27) and
  `rfcs/0021-developer-experience-and-releases.md` (`REQ-DOC-001` to `012`)
  at `29400c66`.
- S3. Unmerged mission `65ce-12-4` branch `origin/feature/65ce-12-4-api-pr-review`
  at `388d2a7b` (including `docs/engineering/tool-evaluations/claude-api-skill.md`)
  and `fbb6563a` (`.github/workflows/pr-api-review.yml`,
  `tools/ci/src/pr-api-review.ts`).
- S4. `docs/engineering/agentic-development.md` at `29400c66`, section K
  ("Process health", monthly API planning guidance table dated 2026-12-15).
- S5. GitHub issues inspected via `gh issue view 343`, `gh issue view 318`,
  `gh issue view 319`, `gh issue view 313` and `gh issue view 315` on
  2026-12-21 at 17:55 UTC.
- S6. `docs/plans/357-rfc-consolidation.md` at `29400c66`, Phase 3 results
  and Phase 4 scope for `#343`.
- S7. `docs/engineering/357-artifacts.csv` at `29400c66`, rows `A0877` to
  `A0915` and `A0966` to `A0967` (`#343` planned API policy, skill and test
  artifacts).
