# Agentic development resources

**Intent**: **Purpose**: A maintained list of the guides, documentation,
open-source projects, papers and organizations worth reading on building
software with coding agents, each with what it is good for and when it was
last read. **Scope**: Sources about keeping agents on a project's rules,
context and instruction files, hooks, skills and subagents, review, test
integrity and evaluating agent harnesses. Findings and recommendations live
in [docs/research/](../research/README.md) (such as
[7141-71](../research/7141-71-agent-harness.md)), and tool approvals in
[tool evaluations](tool-evaluations/README.md). **Audience**: Maintainers,
contributors and coding agents who change viewsesh's agent harness.

v1.1 (2026-12-10), mission 40ff-1-agy-mech: add Google Antigravity organization
and documentation rows (Read: 2026-12-10).

v1.0 (2026-12-09), mission 7141-71-agent-harness: first version, from
sources its delegates read on that date; 34 rows re-checked by verifier
05fc-7 (see the note's
[Verification section](../research/7141-71-agent-harness.md#verification-05fc-7-verify-v10)),
and moved links updated.

## How this list is maintained

- **Who adds a row.** Any mission or contributor who has read the source,
  in a browser, on the date in "Read". A row names only what the source is
  good for; claims drawn from it belong in a research note.
- **When rows are re-checked.** At each release and each change of a
  harness's default model, together with the "Harness review" row of
  [agentic development](agentic-development.md#k-process-health). Each
  re-check updates "Read".
- **Stale rows.** A row not re-read for six months, or whose page moved or
  changed owner, is re-read or removed. A removal is listed in this file's
  version line with its reason.
- **Listing is not approval.** A project listed here is not adopted. Using
  one as a dependency still needs a tool evaluation.
- **Vendor names.** Cursor and its agent CLI keep those names here
  (D7141-036), though their docs now live under the vendor's Grok Build
  name.

## Organizations to follow

| Organization | Where | Good for | Read |
|--------------|-------|----------|------|
| Anthropic | [Claude Code docs](https://code.claude.com/docs/llms.txt), [engineering](https://www.anthropic.com/engineering), [claude.dev blog](https://claude.dev/blog/) | Claude Code mechanisms; evals; context engineering; harness design | 2026-12-09 |
| Cursor | [docs](https://docs.grok.com/build/agents-window/rules), [blog](https://cursor.com/blog/agent-best-practices), [changelog](https://grok.com/product/build/changelog) | Rules, hooks, subagents, Bugbot; agent CLI changes | 2026-12-09 |
| Google Antigravity | [docs index](https://antigravity.google/llms.txt), [changelog](https://antigravity.google/docs/changelog.md) | Antigravity App and `agy` CLI rules, skills, hooks, subagents, permissions, headless mode | 2026-12-10 |
| Cognition | [Devin docs](https://docs.devin.ai/onboard-devin/agents-md), [blog](https://cognition.com/blog/multi-agents-working) | Agent review, multi-agent lessons, agent end-to-end testing | 2026-12-09 |
| OpenAI | [Codex docs](https://learn.chatgpt.com/docs/agent-configuration/agents-md), [developer blog](https://developers.openai.com/blog/eval-skills) | `AGENTS.md`, review rules, skill evals, harness engineering | 2026-12-09 |
| GitHub | [Copilot docs](https://docs.github.com/en/copilot/reference/custom-instructions-support), [blog](https://github.blog/ai-and-ml/github-copilot/how-to-write-a-great-agents-md-lessons-from-over-2500-repositories/) | Instruction files across Copilot surfaces; cloud agent limits | 2026-12-09 |
| Thoughtworks | [Technology Radar](https://www.thoughtworks.com/radar), [Böckeler's series](https://martinfowler.com/articles/exploring-gen-ai/tdd-in-the-agent-loop.html) | Twice-yearly verdicts on agentic techniques; measured practice essays | 2026-12-09 |
| Factory | [agent readiness](https://docs.factory.com/agent-readiness/overview) | Readiness criteria for repositories agents work in | 2026-12-09 |
| Stripe | [Minions, part 2](https://stripe.dev/blog/minions-stripes-one-shot-end-to-end-coding-agents-part-2) | Path-scoped context and fixed workflow steps at scale | 2026-12-09 |
| NIST CAISI | [cheating on agent evaluations](https://www.nist.gov/caissi/cheating-ai-agent-evaluations) | Measured ways agents game tests, and counter-measures | 2026-12-09 |

## Instruction files, rules and context

| Name | Owner | Good for | Read |
|------|-------|----------|------|
| [Memory: CLAUDE.md, rules, AGENTS.md](https://code.claude.com/docs/en/memory.md) | Anthropic | Load order, path-scoped rules, size limits, `/doctor prompt-audit` | 2026-12-09 |
| [Best practices for Claude Code](https://code.claude.com/docs/en/best-practices.md) | Anthropic | Guidelines versus enforced rules; checks; unattended runs | 2026-12-09 |
| [Extend Claude Code](https://code.claude.com/docs/en/features-overview.md) | Anthropic | Which feature for which job, and its context cost | 2026-12-09 |
| [Debug your configuration](https://code.claude.com/docs/en/debug-your-config.md) | Anthropic | Checking which instructions loaded | 2026-12-09 |
| [Steering Claude Code](https://claude.com/resources/articles/steering-claude-code-skills-hooks-rules-subagents-and-more) | Anthropic | Where each kind of instruction belongs | 2026-12-09 |
| [Effective context engineering](https://www.anthropic.com/research/effective-context-engineering-for-ai-agents) | Anthropic | Small high-signal context, just-in-time retrieval | 2026-12-09 |
| [Unhobbling agent harnesses](https://claude.dev/blog/unhobbling-agent-harnesses/) | Anthropic | Harness habits to remove; audits | 2026-12-09 |
| [Rules (Agents Window)](https://docs.grok.com/build/agents-window/rules) | Cursor | `.mdc` frontmatter, team rules, precedence | 2026-12-09 |
| [AGENTS.md in the agent CLI 2.x](https://docs.grok.com/build/features/project-rules) | Cursor | Rule discovery and `grok inspect` | 2026-12-09 |
| [Dynamic context discovery](https://cursor.com/blog/dynamic-context-discovery) | Cursor | Static versus on-demand context | 2026-12-09 |
| [Rules](https://antigravity.google/docs/rules.md) | Google Antigravity | `AGENTS.md`/`GEMINI.md` walk-up, `@[label](path)` includes, `.agents/rules/*.md` triggers and token budgets | 2026-12-10 |
| [Customization discovery](https://antigravity.google/docs/customization-discovery.md) | Google Antigravity | `.agents/` layout, one-level scan depth, discovery manifests and scope precedence | 2026-12-10 |
| [Custom instructions with AGENTS.md](https://learn.chatgpt.com/docs/agent-configuration/agents-md) | OpenAI | Codex discovery order and size budget | 2026-12-09 |
| [Harness engineering](https://openai.com/index/harness-engineering/) | OpenAI | Repository as system of record; `AGENTS.md` as a map | 2026-12-09 |
| [Rethinking skills and prompts for GPT-6 Astra](https://developers.openai.com/blog/rethinking-skills-and-prompts-for-gpt-6-astra) | OpenAI | Re-auditing instructions at a model change | 2026-12-09 |
| [Devin CLI rules and AGENTS.md](https://docs.devin.ai/cli/extensibility/rules) | Cognition | Which other vendors' files Devin reads; rules that route to skills | 2026-12-09 |
| [Repository custom instructions](https://docs.github.com/en/copilot/how-tos/copilot-on-github/customize-copilot/add-custom-instructions/add-repository-instructions) | GitHub | Path-specific `applyTo` instructions | 2026-12-09 |
| [Custom instructions support](https://docs.github.com/en/copilot/reference/custom-instructions-support) | GitHub | Which Copilot surface reads which file | 2026-12-09 |
| [How to write a great agents.md](https://github.blog/ai-and-ml/github-copilot/how-to-write-a-great-agents-md-lessons-from-over-2500-repositories/) | GitHub | Patterns from 2,500 agent files | 2026-12-09 |
| [Writing a good CLAUDE.md](https://www.humanlayer.dev/blog/writing-a-good-claude-md) | HumanLayer | Keeping instruction files short | 2026-12-09 |
| [AGENTS.md outperforms skills in our agent evals](https://vercel.com/blog/agents-md-outperforms-skills-in-our-agent-evals) | Vercel | Always-loaded index versus skills, measured | 2026-12-09 |
| [Using linters to direct agents](https://www.factory.ai/using-linters-to-direct-agents) | Factory | Turning written standards into lint rules | 2026-12-09 |
| [Context engineering for coding agents](https://martinfowler.com/articles/exploring-gen-ai/context-engineering-coding-agents.html) | Böckeler, Thoughtworks | Building rules files up gradually | 2026-12-09 |

## Hooks, skills and subagents

| Name | Owner | Good for | Read |
|------|-------|----------|------|
| [Hooks reference](https://code.claude.com/docs/en/hooks.md) | Anthropic | Every event, blocking, injected context, trust | 2026-12-09 |
| [Hooks guide](https://code.claude.com/docs/en/hooks-guide.md) | Anthropic | Hook recipes; testing a hook with piped JSON | 2026-12-09 |
| [Skills](https://code.claude.com/docs/en/skills.md) | Anthropic | `paths`, invocation control, the `verify` skill, skill evaluation | 2026-12-09 |
| [Subagents](https://code.claude.com/docs/en/sub-agents.md) | Anthropic | What a subagent inherits; nesting limits | 2026-12-09 |
| [Settings](https://code.claude.com/docs/en/settings.md) and [managed settings](https://code.claude.com/docs/en/managed-settings.md) | Anthropic | Precedence; organization locks a contributor may run under | 2026-12-09 |
| [Equipping agents with Agent Skills](https://www.anthropic.com/research/equipping-agents-for-the-real-world-with-agent-skills) | Anthropic | Progressive disclosure; skills from observed gaps | 2026-12-09 |
| [Agents Window hooks](https://docs.grok.com/build/agents-window/hooks) | Cursor | Event schemas; which hooks cloud agents run | 2026-12-09 |
| [Third-party hooks](https://docs.grok.com/build/agents-window/reference/third-party-hooks) | Cursor | Claude Code hooks running in Cursor | 2026-12-09 |
| [Agent CLI 2.x hooks](https://docs.grok.com/build/features/hooks) | Cursor | Timeouts and fail-open rules | 2026-12-09 |
| [Agent skills](https://docs.grok.com/build/agents-window/skills) | Cursor | Skill paths and compatibility directories | 2026-12-09 |
| [Agents Window subagents](https://docs.grok.com/build/agents-window/subagents) | Cursor | What a subagent receives; the verifier pattern | 2026-12-09 |
| [Cloud agent setup](https://docs.grok.com/build/agents-window/cloud-agent/setup) and [configuration in code](https://docs.grok.com/build/agents-window/cloud-agent/configuration-in-code) | Cursor | `.cursor/environment.json` and its resolution order | 2026-12-09 |
| [Hooks](https://antigravity.google/docs/hooks.md) | Google Antigravity | `.agents/hooks.json` events, camelCase protojson I/O, tool matchers, `Stop` continuation | 2026-12-10 |
| [Agent skills](https://antigravity.google/docs/skills.md) | Google Antigravity | `.agents/skills/` progressive disclosure, size caps and shared customization token budget | 2026-12-10 |
| [Custom subagents](https://antigravity.google/docs/subagents.md) | Google Antigravity | `.agents/agents/*.md` frontmatter, tool allowlists, lifecycle states and nesting limit | 2026-12-10 |
| [Agent permissions](https://antigravity.google/docs/permissions.md) | Google Antigravity | `action(target)` allow/ask/deny lists, precedence, regex token matching and presets | 2026-12-10 |
| [Dynamic Workflows](https://antigravity.google/docs/dynamic-workflows.md) | Google Antigravity | Python workflow orchestration (`parallel()`, `pipeline()`, custom subagent `type_name`) | 2026-12-10 |
| [Codex hooks](https://learn.chatgpt.com/docs/hooks) | OpenAI | Trust by hash; fail-open cases | 2026-12-09 |
| [Codex rules](https://learn.chatgpt.com/docs/agent-configuration/rules) | OpenAI | Command rules with inline should-match examples | 2026-12-09 |
| [Build skills (Codex)](https://learn.chatgpt.com/docs/build-skills) | OpenAI | `.agents/skills` discovery | 2026-12-09 |
| [Using skills to accelerate OSS maintenance](https://developers.openai.com/blog/skills-agents-sdk) | OpenAI | Mandatory verification through skill triggers | 2026-12-09 |
| [Devin skills](https://docs.devin.ai/product-guides/skills) | Cognition | Cross-vendor skill directories; skill anatomy | 2026-12-09 |
| [Devin CLI hooks](https://docs.devin.ai/cli/extensibility/hooks/overview) | Cognition | Devin running Claude Code hooks | 2026-12-09 |
| [Copilot custom agents](https://docs.github.com/en/copilot/how-tos/copilot-on-github/customize-copilot/customize-cloud-agent/create-custom-agents) | GitHub | `.github/agents/*.agent.md` | 2026-12-09 |
| [Copilot hooks](https://docs.github.com/en/copilot/concepts/customizations/hooks) | GitHub | `.github/hooks/` and surface differences | 2026-12-09 |
| [Copilot agent environment](https://docs.github.com/en/copilot/how-tos/copilot-on-github/customize-copilot/customize-cloud-agent/customize-the-agent-environment) | GitHub | `copilot-setup-steps.yml` | 2026-12-09 |

## Review

| Name | Owner | Good for | Read |
|------|-------|----------|------|
| [Customize Code Review (REVIEW.md)](https://code.claude.com/docs/en/code-review-customize.md) | Anthropic | Review-only rules read from the default branch | 2026-12-09 |
| [Review locally with /code-review](https://code.claude.com/docs/en/code-review-local.md) | Anthropic | What the local reviewer reads | 2026-12-09 |
| [Our PRs doubled every 45 days](https://claude.dev/blog/our-prs-doubled-every-45-days/) | Anthropic | A reviewer eval built from incidents and reverts | 2026-12-09 |
| [Bugbot](https://docs.grok.com/build/agents-window/bugbot) | Cursor | `BUGBOT.md` loading, limits, per-rule analytics | 2026-12-09 |
| [Building a better Bugbot](https://cursor.com/blog/building-bugbot) | Cursor | Evaluating a reviewer by resolution rate | 2026-12-09 |
| [Devin Review](https://docs.devin.ai/work-with-devin/devin-review) | Cognition | Custom reviewers; approval policy read from the target branch | 2026-12-09 |
| [Review pull requests with Codex](https://learn.chatgpt.com/docs/third-party/github) | OpenAI | `## Code Review Rules` in nested `AGENTS.md` | 2026-12-09 |
| [Custom Code Review rules for Codex](https://developers.openai.com/blog/custom-code-review-rules-for-codex) | OpenAI | Writing and testing one review rule | 2026-12-09 |
| [Customize Copilot code review](https://docs.github.com/en/copilot/tutorials/customize-code-review) | GitHub | What review instructions can and cannot do | 2026-12-09 |

## Test-driven development and test integrity

| Name | Owner | Good for | Read |
|------|-------|----------|------|
| [TDD in the agent loop](https://martinfowler.com/articles/exploring-gen-ai/tdd-in-the-agent-loop.html) | Böckeler, Thoughtworks | Measured limits of TDD prompts | 2026-12-09 |
| [Sensors for coding agents](https://martinfowler.com/articles/sensors-for-coding-agents.html) | Böckeler, Thoughtworks | Mutation testing and other sensors in a session | 2026-12-09 |
| [How the Claude Code team thinks about verification](https://claude.dev/blog/how-the-claude-code-team-thinks-about-verification/) | Anthropic | Gate modes; tests an agent cannot game | 2026-12-09 |
| [Effective harnesses for long-running agents](https://www.anthropic.com/research/effective-harnesses-for-long-running-agents) | Anthropic | Feature lists and end-to-end checks | 2026-12-09 |
| [Generating tests with Cursor](https://docs.grok.com/build/agents-window/guides/test-generation) | Cursor | Tests from requirements; a "changed without tests" review rule | 2026-12-09 |
| [Verifying agentic development at scale](https://cognition.com/blog/testing-development) | Cognition | Expectations written before actions | 2026-12-09 |
| [I told Claude Code to do TDD](https://dev.to/kenimo49/i-told-claude-code-to-do-tdd-it-wrote-the-test-after-the-code-6-out-of-10-times-31kd) | Ken Imoto | A deterministic test-first hook, measured | 2026-12-09 |
| [When a coding agent fixes the test](https://dzone.com/articles/coding-agent-test-fixes) | Serhii Romanov, DZone | The swap check | 2026-12-09 |
| [Stop an agent weakening or faking tests](https://www.vincentschmalbach.com/how-to-stop-a-coding-agent-from-weakening-or-faking-tests-to-make-them-pass/) | Vincent Schmalbach | Trusted runners and test-diff review | 2026-12-09 |
| [Mutation testing with an agent](https://testdouble.com/insights/keep-your-coding-agent-on-task-with-mutation-testing) | Test Double | Running Stryker on changed files | 2026-12-09 |
| [Rovo Dev CLI and mutation testing](https://www.atlassian.com/blog/how-we-build/rovo-dev-cli-and-mutation-testing-to-write-better-tests) | Atlassian | A mutation threshold as a merge gate | 2026-12-09 |
| [Custom TDD workflow with subagents](https://alexop.dev/posts/custom-tdd-workflow-claude-code-vue/) | Alexander Opalic | Separate test-writer and implementer agents | 2026-12-09 |
| [Four practices against evaluation cheating](https://www.nist.gov/caissi/4-practices-detecting-and-preventing-evaluation-cheating) | NIST CAISI | Resetting tests before scoring; transcript review | 2026-12-09 |
| [Simon Willison, tag "tdd"](https://simonwillison.net/tags/tdd/) | Simon Willison | Red/green chapters of Agentic Engineering Patterns | 2026-12-09 |
| [Kent Beck's newsletter](https://newsletter.kentbeck.com/) | Kent Beck | Field notes on augmented coding and trust | 2026-12-09 |
| [Augmented Coding Patterns](https://lexler.github.io/augmented-coding-patterns/) | Ivett Ördög | Pattern catalog; approved fixtures | 2026-12-09 |

## Evaluating agents and harness artifacts

| Name | Owner | Good for | Read |
|------|-------|----------|------|
| [Demystifying evals for AI agents](https://www.anthropic.com/research/demystifying-evals-for-ai-agents) | Anthropic | Graders, pass^k, capability and regression suites | 2026-12-09 |
| [A statistical approach to model evals](https://www.anthropic.com/research/statistical-approach-to-model-evals) (2024) | Anthropic | Paired differences, clustered errors, power | 2026-12-09 |
| [Infrastructure noise in agentic coding evals](https://www.anthropic.com/research/infrastructure-noise) | Anthropic | How far scores move with the environment | 2026-12-09 |
| [April 23 postmortem](https://www.anthropic.com/research/april-23-postmortem) | Anthropic | How a harness change regressed, and the gates added after | 2026-12-09 |
| [Test plugins with evals](https://code.claude.com/docs/en/plugin-evals.md) | Anthropic | `claude plugin eval`: graders, baselines, CI gating | 2026-12-09 |
| [Run Claude Code programmatically](https://code.claude.com/docs/en/headless.md) | Anthropic | Headless runs, `stream-json`, the `--bare` caveat | 2026-12-09 |
| [Evaluating skills](https://agentskills.io/skill-creation/evaluating-skills) | Agent Skills | With-and-without and old-and-new baselines | 2026-12-09 |
| [Testing agent skills with evals](https://developers.openai.com/blog/eval-skills) | OpenAI | Trace-based checks and negative cases | 2026-12-09 |
| [Agent SDK evals](https://docs.grok.com/build/agents-window/agent-sdk/evals) and [hillclimbing](https://docs.grok.com/build/agents-window/agent-sdk/hillclimbing) | Cursor | Smoke and scheduled suites; one change per round | 2026-12-09 |
| [Run Cursor's agent in your evals](https://docs.grok.com/build/agents-window/evals) | Cursor | Scripted runs of Cursor's agent loop | 2026-12-09 |
| [Headless mode](https://antigravity.google/docs/cli/headless.md) | Google Antigravity | `agy -p` print mode, `stream-json` traces, `--json-schema` and headless permission behaviour | 2026-12-10 |
| [Devin session insights](https://docs.devin.ai/product-guides/session-insights) | Cognition | Judging instructions from finished sessions | 2026-12-09 |
| [Harness quality evaluation](https://www.thoughtworks.com/radar/techniques/harness-quality-evaluation) | Thoughtworks | Tests for guardrails, scheduled evals | 2026-12-09 |
| [Node.js test runner snapshots](https://nodejs.org/docs/latest-v24.x/api/test.html) | Node.js | Golden files with no dependency | 2026-12-09 |

## Open-source projects

| Project | Owner | Good for | Read | Licence |
|---------|-------|----------|------|---------|
| [anthropics/claude-plugins-official](https://github.com/anthropics/claude-plugins-official) (skill-creator) | Anthropic | Reference plugins; the skill eval loop | 2026-12-09 | Apache-2.0 |
| [cursor/plugins](https://github.com/cursor/plugins) | Cursor | Reference plugin layouts; a claim-verification skill | 2026-12-09 | MIT (README; no LICENSE file) |
| [TDD Guard](https://github.com/nizos/tdd-guard) | nizos | The first Claude Code TDD hook; its shell-bypass notes | 2026-12-09 | MIT |
| [Probity](https://github.com/nizos/probity) | nizos | Rule enforcement by hook for several harnesses (no Cursor) | 2026-12-09 | MIT |
| [Superpowers](https://github.com/obra/superpowers) | Jesse Vincent | A widely used skill set, TDD skill included | 2026-12-09 | MIT |
| [mattpocock/skills](https://github.com/mattpocock/skills) | Matt Pocock | Small composable skills; Radar Trial | 2026-12-09 | MIT |
| [glebis/claude-skills, `tdd`](https://github.com/glebis/claude-skills/tree/main/tdd) | glebis | Context-isolated test and implementation agents | 2026-12-09 | MIT |
| [StrykerJS](https://github.com/stryker-mutator/stryker-js) | Stryker Mutator | Mutation testing for TypeScript | 2026-12-09 | Apache-2.0 |
| [Redproof](https://github.com/schalermthai/redproof) | schalermthai | Must-fail proofs for guardrails | 2026-12-09 | Apache-2.0 |
| [promptfoo](https://github.com/promptfoo/promptfoo) | promptfoo (OpenAI) | Declarative evals in Node; coding-agent providers | 2026-12-09 | MIT |
| [Inspect AI](https://github.com/UKGovernmentBEIS/inspect_ai) | UK AI Security Institute | Python eval framework; epochs and standard errors | 2026-12-09 | MIT |
| [Inspect SWE](https://github.com/meridianlabs-ai/inspect_swe) | Meridian Labs | Coding agents as Inspect solvers in sandboxes | 2026-12-09 | MIT |
| [Harbor](https://github.com/harbor-framework/harbor) | Harbor framework | Containerised agent task runs | 2026-12-09 | Apache-2.0 |
| [wshobson/agents](https://github.com/wshobson/agents) | Seth Hobson | Multi-harness generation; hash-keyed score snapshots | 2026-12-09 | MIT |

## Papers

| Paper | Authors | Good for | Read |
|-------|---------|----------|------|
| [Evaluating AGENTS.md (arXiv 2602.11988)](https://arxiv.org/abs/2602.11988) | Gloaguen et al., ETH Zurich | What context files add, and cost | 2026-12-09 |
| [Do coding agents follow AGENTS.md? (arXiv 2611.04367)](https://arxiv.org/abs/2611.04367) | Tsuchida et al. | Rule wording and adherence by model | 2026-12-09 |
| [Instruction adherence in agent configuration files (arXiv 2605.10039)](https://arxiv.org/abs/2605.10039) | McMillan | Adherence falling over a session | 2026-12-09 |
| [Compliance with AI contribution rules (arXiv 2607.26819)](https://arxiv.org/abs/2607.26819) | Yang, He, Zhou | Agents not finding rule files | 2026-12-09 |
| [Testing with coding agents (arXiv 2610.35297)](https://arxiv.org/abs/2610.35297) | Milanese et al. | How agent pull requests change tests | 2026-12-09 |
| [tau-bench (arXiv 2406.12045)](https://arxiv.org/abs/2406.12045) (2024) | Sierra, Princeton | The pass^k metric | 2026-12-09 |
