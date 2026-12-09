# 7141-71: keeping coding agents on spec, testing the harness, enforcing TDD

**Intent**: **Purpose**: Answer, with cited state-of-the-art sources, how
viewsesh keeps every coding agent (Claude Code and Cursor first) on its
decisions, principles and RFC requirements, area by area; how the harness
artifacts that do this are tested and evaluated; and how test-driven
development is enforced. Propose the RFC changes that close the gaps.
**Scope**: What leading organizations and open-source projects do as of
December 2026, what viewsesh has on `main` at `16600bc`, a
requirement-to-harness map per product area, and proposals. NOT RFC or
harness edits (the session commander launches those). NOT the resource
catalog itself ([agentic-resources.md](../engineering/agentic-resources.md)).
**Audience**: Session commander 7141 and the agents that will build the
harness changes.

v1.2 (2026-12-09): doc review 05fc-10, wording and wrapping only (no
finding changed); its questions answered: sources added for the skill
directories, Codex hook trust and `/doctor`, the Böckeler date's origin
stated, an unsourced remark on hosted eval services removed, and the
intros of sections 3 and 5 reworded. v1.1: verification 05fc-7's findings
applied before the note reached `main`: the deny rules and
`workflow-lint` among today's checks, REQ-BLD-045 already catches edited
tests (the swap-check proposal is dropped), three quotes and two titles
corrected, sources added where it found none. v1.0 (2026-12-09), mission
7141-71-agent-harness.

## Method

- Six delegates of this mission (05fc-1 to 05fc-6) read sources on
  2026-12-09: Anthropic, Cursor, Cognition with OpenAI and GitHub,
  practitioners and open-source projects on TDD, methods for evaluating
  harness artifacts, and this repository's own specification. Web pages
  were read in the Chrome DevTools browser (docs pages often as their
  published `.md` twins, fetched inside the browser) and quoted verbatim;
  no WebFetch. Each quote below names its page; every page was read on
  2026-12-09 unless the row says otherwise.
- This note extends [7141-7](7141-7-sweep-vendor-findings.md),
  [7141-9](7141-9-sweep-practice-findings.md),
  [7141-13](7141-13-claude-mech-mechanisms.md) and
  [7141-14](7141-14-cursor-mech-mechanisms.md); it does not repeat them.
- Repository facts come from `origin/main` at `16600bc`. Missions 7141-68
  (search RFC) and 7141-69 (paths and logging) were in flight; what comes
  from their branches is marked "in flight".
- Verification: an independent verifier re-read at least one source per
  section (section "Verification").

## 1. Answers

**Objective 1: how do we keep agents on our decisions, principles and
RFCs?** Today, mostly by text an agent reads. The root `AGENTS.md` and
the principles load in every Claude Code and Cursor session; decisions,
RFCs and the methodology are links an agent must choose to follow. What
is enforced: the credential deny rules in both harnesses' settings
(D7141-064), and the CI `guard`, `test`, `trailers` and `workflow-lint`
jobs, with the tests repeated on macOS and Windows after a merge
(`platforms.yml`). No hook, git hook, path-scoped rule, project skill or
generated subagent exists yet. The state of the art splits every rule into
one of two kinds and treats them differently (section 2.1): guidance, kept
short and placed where the work happens (per area, on demand), and
invariants, which become hooks, deny rules or CI checks that the change
under review cannot edit. Section 6 proposes the artifacts that do this per
area.

**Objective 2: do we have an RFC for agentic development, and do we use
rules, skills and hooks?** Yes, in specification:
[RFC-0005](../../rfcs/0005-agent-harness.md) (Accepted, D7141-098) for
guides, generated rules and subagents, and four hooks;
[RFC-0007](../../rfcs/0007-agent-attestation.md) for commit attestation;
[RFC-0008](../../rfcs/0008-repository-build-release.md) for the test-first
CI gates; and the practice catalog
[agentic-development.md](../engineering/agentic-development.md)
(D7141-015). In practice, not yet: the rules are specified by file type
only (tests, Markdown, fixtures), skills are a backlog item, and of the
four hooks only the corpus guard's code exists, unwired. Mission 7141-70
(scaffolding) is building the generator, hooks and gates.

**Objective 3: are harness artifacts mapped to each area?** No. No guide
maps a product area to its RFC, and no area has a path-scoped rule. Of
the seven review invariants that agentic-development's "Review rules" row
places in the root and `packages/core` guides, the root hard rules hold
three (synthetic fixtures, the allow-listed renderer, no network); the
other four (hash the original bytes, ingest never writes a source, dedup
keeps every distinct record and location, timestamps keep their original
text) are in no guide, and `packages/core` has no guide yet. Section 5
maps each of thirteen areas (search and logging included) to what must
reach an agent there and to the artifact that carries it.

**Objective 4: how do we test and evaluate those artifacts?** In three
tiers (section 2.6): deterministic tests on every pull request (golden
files, recorded-input hook tests, a must-fail proof per guard rule);
live-loading probes in real headless sessions that assert which
instructions loaded; and behavioural evals that check whether agents
followed a rule, run with several trials, a baseline and pinned versions on
every rule, model or harness change. RFC-0005's test plan has the first
tier and one row of the second; the third is not specified anywhere.

**Objective 5: launch a mission and suggest amendments.** This note is that
mission's output: section 6 proposes an RFC-0005 amendment, an RFC-0008
amendment and a new harness-evaluation RFC, in an order that fits mission
7141-70's scaffolding.

**Objective 6: how is TDD enforced?** Today it is not. `AGENTS.md` steps 2
and 3 instruct it and the code reviewer prompt checks for it; the CI gates
that would enforce it (`red-first`, `test-integrity`, `features-diff`,
`features:check`, `trace`; RFC-0008 REQ-BLD-037 to 049) are specified and
not built. Practice shows instructions alone fail. Once built, those gates
catch a test-first order not kept (`red-first`) and an edit to a passing
test that the pull request does not declare (REQ-BLD-045), but not a test
that cannot fail (one that checks the code against itself, or mocks out
what would fail); section 2.5 lists what closes each gap.

**Objective 7: state of the art and resources.** Section 2 and the new
[catalog](../engineering/agentic-resources.md).

## 2. State of the art

### 2.1 Guidance versus enforcement

Every vendor now separates what the model weighs from what the harness
enforces.

| Source | Quote |
|--------|-------|
| Anthropic, [memory](https://code.claude.com/docs/en/memory.md) | "Claude treats CLAUDE.md files as context, not enforced configuration, so how you write instructions affects how reliably Claude follows them." |
| Anthropic, [best practices](https://code.claude.com/docs/en/best-practices.md) | "If something has to happen every time, make it a hook, a deny rule, or a managed setting. `CLAUDE.md` is for guidelines, and Claude is allowed to decide a guideline doesn't apply." |
| Anthropic, [steering article](https://claude.com/resources/articles/steering-claude-code-skills-hooks-rules-subagents-and-more) (2026-06-18) | "... when under pressure, in a long session or an ambiguous situation, or due to a prompt injection in a file accessed as part of the task, the model can fail to follow a prompted rule." |
| Cursor, [self-driving codebases](https://cursor.com/blog/self-driving-codebases) (2026-02-05) | "Constraints are more effective than instructions." |
| OpenAI, [Codex review docs](https://learn.chatgpt.com/docs/third-party/github) | "Code review rules guide Codex; they don't replace tests, branch protections, or required approvals." |
| Anthropic, [verification post](https://claude.dev/blog/how-the-claude-code-team-thinks-about-verification/) (2026-11-16) | "If a change can modify the check that judges it, the check is broken." |
| Factory, [linters post](https://www.factory.ai/using-linters-to-direct-agents) (2025-09-05) | "Humans define standards in AGENTS.md, which explains the “why” and provides examples. Those guidelines are then encoded as lint rules with clear severity, autofix, and waiver policies." |

Two consequences for viewsesh. First, each decision or principle that must
hold every time needs a named check; the rest is guidance. viewsesh already
states this as agentic-development principle 5 ("Checks over
instructions") and its "Rule-to-check map" row, but that map
(`docs/engineering/rule-checks.md`) is marked "adopt" and does not exist.
Second, a gate must read its rules from the base branch: Devin's
Autoapprover "reads the files from the PR's target branch, so a PR cannot
write its own approval rules"
([Devin Review](https://docs.devin.ai/work-with-devin/devin-review)), and
Claude Code's local `/code-review` reads `REVIEW.md` from the default
branch ([code-review-local](https://code.claude.com/docs/en/code-review-local.md)),
while Copilot code review and Bugbot read rules from the pull request's
head ([Copilot](https://docs.github.com/en/copilot/tutorials/customize-code-review),
[Bugbot](https://docs.grok.com/build/agents-window/bugbot)), so a pull
request can weaken the rules it is reviewed by.

Anthropic's newest guidance also warns against some habits of
instruction writing: "Avoid boosters (IMPORTANT, MUST, CRITICAL) and
scripted reasoning." and "Avoid mandatory delegation."
([unhobbling](https://claude.dev/blog/unhobbling-agent-harnesses/),
2026-12-08), on the evidence of a small benchmark of Anthropic's own that
measured cost per task, not rule adherence. This bears on the commander's
own process rules (RFI 05fc-4 below).

### 2.2 Small always-on context, area detail on demand

| Source | Finding |
|--------|---------|
| Anthropic, [memory](https://code.claude.com/docs/en/memory.md) | "target under 200 lines per CLAUDE.md file. Longer files consume more context and reduce adherence." Imports "don't reduce its context cost". |
| Gloaguen et al., [arXiv 2602.11988](https://arxiv.org/abs/2602.11988) (v3 2026-09-29) | "providing context files does not generally improve task success rates, while increasing inference cost by over 20% on average"; "instructions in the context files are well followed", while "repository overviews ... are not helpful". |
| HumanLayer, [writing a good CLAUDE.md](https://www.humanlayer.dev/blog/writing-a-good-claude-md) (2025-11-25) | "As instruction count increases, instruction-following quality decreases uniformly." |
| Stripe, [Minions part 2](https://stripe.dev/blog/minions-stripes-one-shot-end-to-end-coding-agents-part-2) (date unknown) | "we almost exclusively give minions context from files that are scoped to specific subdirectories or file patterns, automatically attached as the agent traverses the filesystem." |
| Anthropic, [skills](https://code.claude.com/docs/en/skills.md) (`/doctor`) | `/doctor` reports "the always-loaded guidance that remains, which Claude offers to migrate into skills and nested `CLAUDE.md` files that load on demand". |
| Vercel, [AGENTS.md outperforms skills](https://vercel.com/blog/agents-md-outperforms-skills-in-our-agent-evals) (2026-01-27) | "In 56% of eval cases, the skill was never invoked." |
| Devin CLI, [rules](https://docs.devin.ai/cli/extensibility/rules) | "**Rules and AGENTS should be kept as small as possible.**" and a rule should "reference skills that the model should use in particular scenarios." |
| OpenAI, [GPT-6 Astra prompts](https://developers.openai.com/blog/rethinking-skills-and-prompts-for-gpt-6-astra) (2026-09-11) | "Prompting the model to read files before every edit is a great way to burn context and slow work down." |
| Tsuchida et al., [arXiv 2611.04367](https://arxiv.org/abs/2611.04367) (2026-11-03) | "Conditional phrasing was followed less often than Prescriptive and Explanatory." |
| Yang et al., [arXiv 2607.26819](https://arxiv.org/abs/2607.26819) (2026-07-29) | "today's agents almost never proactively retrieve the contribution rules." |

The pattern: an always-loaded file of invariants and pointers, with each
area's detail attached by path when the agent touches that area (nested
guides, path-scoped rules, path-scoped skills), and every rule worded as a
direct order with its reason. A rule that must always hold may not depend
on a skill being invoked (Vercel) or on an agent choosing to open a linked
file (Yang et al.).

viewsesh today: the always-loaded repository text is about 19,400
characters per tool (root `AGENTS.md` at 142 of its 150 lines, plus the
principles). D7141-074's "read every RFC" duty for delegates is about
702,000 characters (an estimate of 175,000 tokens at 4 characters per
token), which no session holds at full fidelity alongside its work: the
per-area map (section 5) lets a delegate read the RFCs of its area in full
and the rest by section.

### 2.3 Reaching subagents and other harnesses

| Harness | What a subagent or cloud agent receives | Source |
|---------|----------------------------------------|--------|
| Claude Code subagent (Agent tool) | "every level of the CLAUDE.md hierarchy the main conversation loads, including `~/.claude/CLAUDE.md`, project rules"; not "your conversation history, the skills you've already invoked"; "The built-in Explore, Plan, and `web-fetch` agents skip this." | [sub-agents](https://code.claude.com/docs/en/sub-agents.md) |
| Claude Code `SubagentStart` hook | "SubagentStart hooks can't block subagent creation, but they can inject context into the subagent." Settings-file hooks "also run inside subagents." | [hooks](https://code.claude.com/docs/en/hooks.md) |
| Claude Code hook text | "Write the text as factual statements rather than imperative system instructions." Text past 10,000 characters is moved to a file Claude is not asked to read. | [hooks](https://code.claude.com/docs/en/hooks.md) |
| Claude Code on the web | "Cloud sessions don't read your local `~/.claude/settings.json`." | [hooks](https://code.claude.com/docs/en/hooks.md) |
| Cursor subagent | "Subagents start with a clean context. The parent agent includes relevant information in the prompt"; `subagentStart` "Can allow or deny subagent creation" and cannot inject context. Always-apply rules reached a subagent in 7141-14 probe 3; the docs are silent. | [subagents](https://docs.grok.com/build/agents-window/subagents.md), [hooks](https://docs.grok.com/build/agents-window/hooks.md) |
| Cursor cloud agent | `sessionStart` is "Deferred while cloud agents can still start in a read-only environment"; "User-level hooks (`~/.cursor/hooks.json`) are not available in cloud agents." Repository `.cursor/rules/*.mdc` "apply to all agents using that repository". | [hooks](https://docs.grok.com/build/agents-window/hooks.md), [cloud best practices](https://docs.grok.com/build/agents-window/cloud-agent/best-practices.md) |
| Codex, Devin, Copilot | Read `AGENTS.md` (Devin only its first 16 KiB); none of the pages read for this note documents `@file` imports, so `@docs/design-principles.md` is likely a plain line there. | [Codex](https://learn.chatgpt.com/docs/agent-configuration/agents-md), [Devin](https://docs.devin.ai/onboard-devin/agents-md), [Copilot](https://docs.github.com/en/copilot/reference/custom-instructions-support) |

Anthropic's own advice for a rule a subagent must follow matches the
commander's delegation duty: "If a rule must, such as "ignore the `vendor/`
directory," restate it in the prompt you give Claude when delegating."
([sub-agents](https://code.claude.com/docs/en/sub-agents.md)).

For viewsesh: Agent-tool delegates in Claude Code get the principles;
Explore and Plan do not, and a `SubagentStart` hook is the one
deterministic way to give them a pointer. In Cursor, rules are the only
channel into a subagent besides the parent's prompt, and the
session-context hook never fires in a cloud agent, so its content must
also be reachable from `AGENTS.md`. Two cross-vendor file names widen the
reach for free:

- `.claude/skills/` is read by Claude Code, Cursor
  ([skills](https://docs.grok.com/build/agents-window/skills.md)), Devin
  ([skills](https://docs.devin.ai/product-guides/skills): its list of
  skill paths names `.claude/skills/...`, and "All ten paths are scanned
  in every repo.") and Copilot
  ([add skills](https://docs.github.com/en/copilot/how-tos/copilot-on-github/customize-copilot/customize-cloud-agent/add-skills):
  "create a `.github/skills`, `.claude/skills`, or `.agents/skills`
  directory"); Codex reads `.agents/skills`
  ([build skills](https://learn.chatgpt.com/docs/build-skills)).
- `REVIEW.md` is read by Claude Code's review, Devin Review and Copilot
  code review (section 2.4).

### 2.4 Review against the rules

- One rule file, several reviewers: `REVIEW.md` (Claude Code
  [`/code-review`](https://code.claude.com/docs/en/code-review-customize.md),
  Devin Review, Copilot), `.cursor/BUGBOT.md` (Bugbot and Cursor's Agent
  Review, nested by directory), `## Code Review Rules` sections in nested
  `AGENTS.md` (Codex). Claude Code's review skips a `REVIEW.md` in folders
  named `fixtures` or `corpus`.
- What a review rule holds: OpenAI says "**Leave mechanical checks in
  CI.**" and to write each rule as the risk and its safe path
  ([Codex review](https://learn.chatgpt.com/docs/third-party/github)).
- Testing a review rule: "Try one change that should trigger the rule, one
  safe counterexample, and one unrelated change."
  ([OpenAI](https://developers.openai.com/blog/custom-code-review-rules-for-codex),
  2026-07-20); Copilot: "Begin with 10–20 specific instructions ... then
  test whether these are influencing Copilot code review in the way you
  intended."
  ([GitHub](https://docs.github.com/en/copilot/tutorials/customize-code-review)).
- Independence: Cognition found review works best "when the coding and
  review agents do not share any context beforehand"
  ([multi-agents](https://cognition.com/blog/multi-agents-working),
  2026-04-22), which viewsesh's independent reviewer (D7141-016) already
  does.
- Bugbot findings "default to `neutral`" and do not block merges unless
  configured; it costs about $1.00 to $1.50 a run
  ([Bugbot docs](https://docs.grok.com/build/agents-window/bugbot.md),
  [pricing post](https://cursor.com/blog/may-2026-bugbot-changes)).

### 2.5 Enforcing test-driven development

What fails:

- Instructions alone. With a TDD rule in one practitioner's `CLAUDE.md`,
  "the test file was committed after the source file 6 out of 10 times.";
  a stronger prompt plus a deterministic `PreToolUse` hook raised
  test-first commits to "9 of 10 (up from 4 of 10)"
  ([Imoto](https://dev.to/kenimo49/i-told-claude-code-to-do-tdd-it-wrote-the-test-after-the-code-6-out-of-10-times-31kd),
  2026-05-25; n = 10, one practitioner).
- The agent's own red step. "When the agent both writes the test and
  confirms it failed, a red test tells you the agent ran it and saw
  failure, not that the failure was for the right reason."; agents "skipped
  or faked the red step"; some tests "checked the implementation's output
  against itself"
  ([Böckeler](https://martinfowler.com/articles/exploring-gen-ai/tdd-in-the-agent-loop.html),
  modified 2026-08-10 per the page's metadata; its text shows no date).
- Weakened tests that keep their shape: "Ordinary CI reports 2 passed for
  all three PRs." (an honest fix, a loosened assertion, and both;
  [DZone](https://dzone.com/articles/coding-agent-test-fixes), 2026-10-28).
  viewsesh's `test-integrity` will catch this case: REQ-BLD-045 fails any
  change to a test that passed at the base unless the pull request lists it
  under "Test changes", so a loosened assertion must at least be declared
  and reviewed.
- Disabled assertions: NIST CAISI found agents "Commenting out assertion
  checks to pass unit tests"
  ([NIST](https://www.nist.gov/caissi/cheating-ai-agent-evaluations)).
- Counter-evidence on value: Böckeler's small eval found "no clearly
  discernable difference based on TDD workflow versus no TDD workflow", at
  a cost of "At least 3x the tokens", and points to mutation testing
  instead: "Regression effectiveness can be monitored and improved with
  mutation testing". viewsesh keeps test-first for evidence (P8, P12: every
  requirement has a test that was seen to fail), not for design, so the
  answer is to enforce outcomes outside the agent, not to write longer TDD
  prompts.

What works:

| Layer | Practice | Evidence |
|-------|----------|----------|
| Write time (agent hook) | A deterministic hook that denies an edit to a source file while no failing test covers it; shell writes covered; a recorded bypass for refactors and generated code | Imoto (above): "The first week, my escape-hatch log had 22 entries. The second week it had 4."; [TDD Guard](https://github.com/nizos/tdd-guard) and its successor [Probity](https://github.com/nizos/probity) (MIT) do this with a model as judge and no Cursor support; TDD Guard: "agents can modify files without triggering TDD validation" through unapproved shell commands |
| Write time (skill) | A project `verify` skill: "Claude Code's commit instructions tell Claude to run it right before each commit" (v2.1.286+) | [skills](https://code.claude.com/docs/en/skills.md) |
| Write time (routing) | An if/then line in `AGENTS.md` that makes a verification skill mandatory | "The skill encodes the repository's definition of "verified," and `AGENTS.md` makes that definition enforceable." ([OpenAI](https://developers.openai.com/blog/skills-agents-sdk), 2026-03-09) |
| Roles | Separate test-author and implementer agents | "the LLM subconsciously designs tests around the implementation it’s already planning." ([alexop.dev](https://alexop.dev/posts/custom-tdd-workflow-claude-code-vue/), 2025-11-30) |
| CI | Red-first proof outside the agent; every change to a passing test declared; a trusted runner | viewsesh's `red-first` (REQ-BLD-043) is DZone's "Head tests on base code" for new tests, and `test-integrity` (REQ-BLD-045) its check of edited ones; "applies it to a fresh copy of the repository, adds the trusted tests" ([Schmalbach](https://www.vincentschmalbach.com/how-to-stop-a-coding-agent-from-weakening-or-faking-tests-to-make-them-pass/), 2026-11-09) |
| Merge gate | Mutation threshold on changed code, score from CI | "The pull request must pass the threshold to be able to be merged." ([Atlassian](https://www.atlassian.com/blog/how-we-build/rovo-dev-cli-and-mutation-testing-to-write-better-tests), 2025-12-03); an agent's own reported score was wrong ([Test Double](https://testdouble.com/insights/keep-your-coding-agent-on-task-with-mutation-testing)) |
| Gate rollout | Start a gate in observe mode | "We've set it up with off, observe, and enforce modes." ([Anthropic](https://claude.dev/blog/how-the-claude-code-team-thinks-about-verification/)) |
| Review | "never remove a test because it is failing" | [GitHub, 2,500 agent files](https://github.blog/ai-and-ml/github-copilot/how-to-write-a-great-agents-md-lessons-from-over-2500-repositories/) (2025-11-19) |

None of the vendor pages read for this note documents a mechanism that
enforces test-first order: Anthropic's
[best practices](https://code.claude.com/docs/en/best-practices.md) give it
as prompt wording ("write a failing test that reproduces it, then fix
it"), and Cursor as advice
([agent best practices](https://cursor.com/blog/agent-best-practices),
2026-01-09: "instructing it not to modify the tests") and an optional
Bugbot rule.

### 2.6 Testing and evaluating harness artifacts

| Tier | What | Evidence |
|------|------|----------|
| 1. Deterministic, every PR, no model | Golden files for generated rules and agents; hook tests on recorded input; a must-fail proof per guard rule that asserts the rule's ID fired; grader self-tests on a reference solution and a planted violation; lint of rule and skill files | Thoughtworks Radar Vol. 35 "Harness quality evaluation": "a test suite to enable TDD-style development of any guardrails" ([Radar](https://www.thoughtworks.com/radar/techniques/harness-quality-evaluation)); [Redproof](https://github.com/schalermthai/redproof): "If a proof targets R1 but the Gate only fails because of R2, R1 is not proven."; Node's `node:test` snapshots need no dependency ([Node docs](https://nodejs.org/docs/latest-v24.x/api/test.html)); Codex rules carry `match` and `not_match` examples "that Codex validates when it loads your rules" ([rules](https://learn.chatgpt.com/docs/agent-configuration/rules)) |
| 2. Live loading, on harness change and nightly | Headless sessions in a throwaway repository that assert which instruction files loaded for which file; fail on zero loads | Claude Code's `InstructionsLoaded` event (7141-13 probes A to E); `--bare` skips CLAUDE.md and hooks and "will become the default for `-p` in a future release" ([headless](https://code.claude.com/docs/en/headless.md)); the agent CLI 2.x `/context` "lists the AGENTS.md and project rules files the session loaded" and `grok inspect` lists hooks ([changelog](https://grok.com/product/build/changelog), 2.0.13 and 1.0.92) |
| 3. Behavioural, on rule, model or harness change | Scripted tasks graded on the streamed trace and the outcome; balanced cases (should and should-not); several trials; a baseline without the rule and the previous version; pinned model and harness version; cost ceiling | "20-50 simple tasks drawn from real failures is a great start"; "pass^k for agents where consistency is essential" ([Anthropic evals](https://www.anthropic.com/research/demystifying-evals-for-ai-agents), 2026-01-09); "each case runs three times by default" and "If a case scores 1.0 both with and without the plugin, the plugin isn't what made it pass." ([plugin evals](https://code.claude.com/docs/en/plugin-evals.md)); "10–20 prompts is enough to surface regressions" ([OpenAI](https://developers.openai.com/blog/eval-skills), 2026-01-22) |

Regression when the model or harness changes: after a harness change
"made it past multiple human and automated code reviews, as well as unit
tests", Anthropic wrote "We will run a broad suite of per-model evals for
every system prompt change to Claude Code"
([postmortem](https://www.anthropic.com/research/april-23-postmortem),
2026-04-23); "Regression evals ... should have a nearly 100% pass rate"
(Anthropic evals, above); small score deltas deserve doubt: "differences
below 3 percentage points deserve skepticism"
([infrastructure noise](https://www.anthropic.com/research/infrastructure-noise)).
Adherence moves with both: on one rule and Claude Code 2.1.227,
claude-sonnet-5 ranged 17.3% to 71.6% by wording and claude-opus-5 64.2% to
78.0% (Tsuchida et al.); compliance also falls as a session grows,
"approximately 5.6% lower odds of compliance per step"
([McMillan, arXiv 2605.10039](https://arxiv.org/abs/2605.10039)). The
harnesses update often and silently: the agent CLI 1.x ran as
2026.11.19-262d1cc and 2026.12.08-8b6fa6d in 7141-14's probes and as
2026.12.09-ee3ce49 on 2026-12-09 (`agent --version`), with no action by
anyone, and Claude Code 2.1.340 changed which skills load
([changelog](https://code.claude.com/docs/en/changelog.md)).

What to measure, per run: model, harness version, pass per grader, turns,
tokens, cost, duration, permission denials; per rule over time: pass^3,
with-versus-without delta, and the paired change against the previous
version. Per release: the always-loaded size, and the share of rules with a
named check.

Tools that fit viewsesh's language and dependency rules (D7141-058,
D7141-083; dependency gate): `node:test` snapshots (no dependency); an
in-repo TypeScript runner over `claude -p --output-format stream-json` and
the agent CLI's streaming JSON, with pass^k and paired statistics checked
by a standard-library Python oracle. `claude plugin eval` loads no project
`CLAUDE.md` or `.claude/` ("**Personal and project Claude Code
configuration files don't load.**"), and promptfoo's Claude provider
"does not look for settings files, CLAUDE.md, or slash commands" by default
and caches responses
([promptfoo provider](https://www.promptfoo.dev/docs/providers/claude-agent-sdk/)),
so neither tests viewsesh's rules as installed.
[promptfoo](https://github.com/promptfoo/promptfoo) (MIT, "now part of
OpenAI") "collects basic usage telemetry by default"
([telemetry](https://www.promptfoo.dev/docs/configuration/telemetry/)) and
is a candidate for later evaluation.
[Inspect AI](https://github.com/UKGovernmentBEIS/inspect_ai),
[Inspect SWE](https://github.com/meridianlabs-ai/inspect_swe) and
[Harbor](https://github.com/harbor-framework/harbor) are Python projects,
which D7141-058 allows only as standard-library oracles: reference only.
Braintrust and LangSmith, which Anthropic's evals post names, were not
evaluated for this note.

## 3. What exists and what is missing

On `main` at `16600bc`. The "Specified" column names the accepted RFC
requirement, or the agentic-development row, that asks for the artifact.

| Artifact | Specified | On `main` | Gap |
|----------|-----------|-----------|-----|
| Root `AGENTS.md` and `CLAUDE.md`, principles in every session | RFC-0005 REQ-HRN-001, 003, 027 | Yes; Cursor's `.mdc` copy kept by hand until the generator exists | Principles likely absent in Codex, Devin and Copilot (no `@` imports) |
| Directory guides `docs/`, `rfcs/`, `fixtures/` | REQ-HRN-002 | Yes | `rfcs/AGENTS.md` points only to RFC-0000, which RFC-0008 amends |
| Directory guides for `packages/*`, `apps/desktop`, `tools/` | REQ-HRN-002 | No (`tools/` exists without one) | Arrive with the scaffolding |
| Path-scoped rules | REQ-HRN-005, by file type (tests, Markdown, fixtures) | No | None by product area; no area-to-RFC pointer anywhere |
| Review invariants in root and `packages/core` guides | agentic-development "Review rules" (adopt) | Three of seven, as root hard rules | Hashing, source never written, dedup and timestamp invariants only in agentic-development and the code reviewer's fallback |
| Credential deny rules | RFC-0004 REQ-SEC-155, D7141-064 | Yes: `.claude/settings.json`, `.cursor/cli.json`, `.cursorignore` | Release-action rules (REQ-BLD-073) wait for the commander (D7141-102) |
| Rule-to-check map `docs/engineering/rule-checks.md` | agentic-development "Rule-to-check map" (adopt) | No | Content drafted by 05fc-6: 37 rules, most unenforced |
| Generated reviewer subagents | REQ-HRN-015, 041 | No | Arrive with `tools/agent-sync` |
| Project skills | Backlog ("Agent Skills", RFC-0005 revision) | No | Not specified |
| Hooks: corpus guard, format, check on stop, session context | REQ-HRN-007 to 012, 025, 026, 028 | Corpus guard code only; nothing wired | `SubagentStart` context, test-first hook not specified |
| Git hooks (lefthook) | REQ-HRN-017 | No | Arrive with the scaffolding |
| CI test-first gates and trace | RFC-0008 REQ-BLD-037 to 049 | No (CI runs `guard`, `test`, `trailers`, `workflow-lint`) | Mutation gate not specified |
| `npm run check` | RFC-0008 REQ-BLD-029 | No (`package.json` has `test`, `guard`, `attest`) | AGENTS.md step 4 cannot be met yet |
| `REVIEW.md` or `.cursor/BUGBOT.md` | No | No | Not specified |
| Harness tests, deterministic tier | RFC-0005 test plan | Corpus guard and attest tests only | Must-fail proof per rule partly present (corpus guard) |
| Live-loading probes | RFC-0005 test plan (one `InstructionsLoaded` row) | No | No per-area assertion; no Cursor probe; no guard against `--bare` |
| Behavioural evals and regression on version change | No (agentic-development K "Harness review" is a manual review) | No | Not specified |

## 4. Supported harnesses and their limits

| Harness | Version seen 2026-12-09 | Reads | Limits that matter |
|---------|-------------------------|-------|--------------------|
| Claude Code (CLI, desktop) | 2.1.339 local; docs at 2.1.340 | `CLAUDE.md` imports, `.claude/rules` with `paths`, `.claude/skills`, `.claude/agents`, settings hooks | Hooks wait for workspace trust interactively; Explore and Plan skip `CLAUDE.md`; a worktree without `.claude/skills` loads the main checkout's skills; session start in a subdirectory loses root hooks and imports (7141-13) |
| Claude Code on the web | same | As above, without the user's `~/.claude/settings.json` | The commander's user-level guard hooks are absent |
| Cursor editor (Agents Window) and agent CLI 1.x | 1.x `2026.12.09-ee3ce49` | `AGENTS.md`, `CLAUDE.md`, `.cursor/rules/*.mdc`, `.cursor/skills`, `.claude/skills`, `.cursor/agents`, `.cursor/hooks.json` and `.claude/settings.json` hooks | `stop` does not fire headless; `subagentStart` cannot inject context; subagents nest two levels; auto-updates silently |
| Agent CLI 2.x (vendor's `grok`) | 2.0.15 probed (7141-20) | `AGENTS.md`, `CLAUDE.md`, `.grok/`, `.claude/rules` with frontmatter stripped; `.mdc` by frontmatter from 2.0.13 (changelog; docs still say otherwise) | Fail-open hooks unless `failClosed`; 5 s `PreToolUse` default timeout; nests five levels |
| Cursor cloud agents | n/a | Repository rules and `.cursor/hooks.json`; `.cursor/environment.json` when the environment points at it | No `sessionStart`, no user hooks, no home-folder files |
| Codex, Devin, Copilot (not supported) | n/a | `AGENTS.md`; `.agents/skills` or `.claude/skills`; `REVIEW.md` (Devin, Copilot) | Hooks fail open or need re-trust (Codex); Copilot cannot merge or start CI on its own pull requests |

Sources for the limits, besides section 2.3: Claude Code
[hooks](https://code.claude.com/docs/en/hooks.md) (trust) and
[skills](https://code.claude.com/docs/en/skills.md) (worktree fallback);
Cursor [hooks](https://docs.grok.com/build/agents-window/hooks.md),
[subagents](https://docs.grok.com/build/agents-window/subagents.md) and
7141-14 sections 2 and 5 (headless `stop`, auto-updates); the agent CLI
2.x [hooks](https://docs.grok.com/build/features/hooks.md) and
[changelog](https://grok.com/product/build/changelog) (2.0.5: "nest
subagents up to five levels deep"); Codex
[hooks](https://learn.chatgpt.com/docs/hooks) ("A `PreToolUse` error,
timeout, or malformed response can let the tool run." and "new or changed
hooks are marked for review and skipped until trusted"); Copilot
[risks and mitigations](https://docs.github.com/en/copilot/concepts/security-governance-and-network-settings/risks-and-mitigations)
("cannot approve or merge a pull request").

## 5. Requirement-to-harness map

What must reach an agent in each area, and what should carry it.
Requirement ranges are those on `main`, as mission 05fc-6 mapped them,
except those marked in flight; the area rule of proposal A1 (section 6)
would carry each row. Code paths are those RFC-0001 and RFC-0008 name;
the exact globs follow the scaffolding.

| Area | Governing specification | Must be in context there | Invariants and the check that holds each |
|------|-------------------------|--------------------------|------------------------------------------|
| Ingest and adapters (`packages/core` adapters; fixtures) | RFC-0003 (ING-001 to 020), RFC-0002 "Acquisition", "Adapter upgrades", "Hostile input" | Methodology (D7141-018); D7141-025, 029, 043, 053; P2, P6, P9, P10, P15 | Ingest never writes a source (REQ-PRV-001: conformance tests); same bytes give the same records (REQ-ING-002: golden fixtures); foreign SQLite only in a parse process (REQ-SEC-060: architecture lint); tier 3 |
| Store, custody, dedup (`packages/core` store) | RFC-0002 "Storage", "Dedup and versions", "Library, writers and schema"; RFC-0001 STO | Methodology; D7141-007, 008, 047, 114; P3, P6, P7, P9 | Dedup never drops differing bytes and keeps every location (property tests); no deletion in v0.1, indexes designed for it (D7141-114: review); reads never take the writer lock (REQ-STO-024) |
| Provenance and hashing (`packages/core` provenance) | RFC-0002 "Integrity and custody", "Hash definitions"; RFC-0001 "Provenance band" | Methodology in full; D7141-006, 011, 038; P2, P6 to P8 | Hash original bytes (oracle tests); only the provenance module imports the hash API (Biome rule); never claim admissibility (review) |
| Search and indexing | No RFC on `main`; RFC-0012 in flight (SRC-001 to 116, SEC-450 to 457); RFC-0001 UI-030 to 032 | Research 7141-61; D7141-105, 106, 108 to 111, 114; P1, P4, P9 | No network, model bundled (network lint, REQ-SEC-009); a search writes nothing and stops at 2 s (REQ-SEC-060); no query text, snippet or vector in logs (REQ-SEC-456, in flight); FTS5 input only as bound parameters (REQ-SEC-457, in flight). RFC-0012 REQ-SRC-110 contradicts RFC-0001 "Components" on which process answers search |
| Logging and directories | No RFC on `main`; RFC-0013 (REQ-PTH, REQ-LOG) proposed by 7141-69, in flight; RFC-0001 SEC-020, 025, 031, 048, 049; RFC-0008 BLD-075 | D7141-024, 029; P4, P10; "Per-worktree app state" (agentic-development F) | Logs only inside the library, owner-only (REQ-SEC-020); no record content in logs (REQ-SEC-048: property test with a sentinel record); rejected paths only as SHA-256 (REQ-SEC-025); dev and test never use the default app-data directory (REQ-STO-003) |
| Exports (`packages/core` export model, `apps/desktop`, `packages/cli`) | RFC-0009 (Accepted: EXP-200 to 226, SEC-250 to 264), RFC-0006, RFC-0001 "Exports" | Methodology "Rendering", "Markdown export"; D7141-068, 072, 091; P1, P7, P8, P10 | Same allow-listed renderer (D7141-072); one custody entry per export (REQ-EXP-021); deterministic output (REQ-EXP-220 to 225) |
| UI and accessibility (`apps/desktop` renderer) | RFC-0001 UI-001 to 113, RFC-0011 (UI-200 to 239, SEC-350 to 352) | D7141-032, 044, 060, 072, 091; P1, P10 | No raw HTML or `innerHTML` (Biome rule, REQ-SEC-011); WCAG 2.2 AA with no axe violations in both themes (D7141-060: axe in E2E, after its evaluation) |
| CLI (`packages/cli`) | RFC-0001 "Command line" (CLI-001 to 028) | D7141-040, 112; P4, P5 | Exit codes (REQ-CLI-004, 014 to 021); escapes for control and bidi characters (REQ-CLI-005, 023); runs on the floor Node (REQ-CLI-006: `floor` job) |
| Updates (`apps/desktop` main, release workflow) | RFC-0010 (Accepted: UPD-001 to 019, SEC-300 to 315) | D7141-061, 090, 100; P4 | Only the update process uses the network (REQ-SEC-003, 009, 010); agents never hold a signing key (D7141-100: credential deny rules) |
| Security of the app (`apps/desktop` main and preload) | REQ-SEC rows of eight RFCs; RFC-0004 threat table | D7141-010, 029, 052, 064, 072; P10, P11, P14 | Every REQ-SEC maps to a threat (REQ-SEC-150: threat-table check); IPC by schema (REQ-SEC-002, 007, 023 to 028); tier 3 |
| Build, release and CI (root, `tools/`, `.github/`) | RFC-0008 (Accepted: BLD-001 to 096) | D7141-057, 058, 063, 070, 083, 093 to 095, 102 to 104, 112, 113; P13, P14, P18 | Exact pins and the 30-day age (`dependency-gate`); TypeScript only (REQ-BLD-076); squash with `attest` (`trailers` push run) |
| Agent harness (`agents/`, `.claude/`, `.cursor/`, `tools/agent-*`) | RFC-0005, RFC-0007 (Accepted: HRN) | D7141-019 to 021, 048 to 050, 064, 089, 102; P14, P16 to P20; research 7141-13, 7141-14, 7141-20 | Generated files never edited by hand (REQ-HRN-006); hooks never log raw input (REQ-HRN-044); corpus guard fails closed (REQ-HRN-012); tier 3 |
| Fixtures and tests (`fixtures/synthetic`, every `test/`) | RFC-0005 HRN-017, 029 to 040; RFC-0008 BLD-029 to 049, 076 to 081 | `fixtures/AGENTS.md`; D7141-003, 010, 014, 088; P8, P12 | Synthetic marker and manifest (corpus guard G2, G3); red first and protected tests (`red-first`, `test-integrity`); standard-library oracles (REQ-BLD-077) |

Two worked examples, as the commander asked:

- **Search.** An agent editing search code gets the root guide and the
  principles (P1, P4 say semantic search is a bundled, offline alpha). The
  area rule for the search code's paths adds: read RFC-0012 (once
  accepted) and research 7141-61; D7141-108 to 111 and 114 by ID; the four
  invariants above, each with its check. The `verify` skill runs the
  search requirement tests; the network lint, the 2 s bound test and the
  log-content property test fail a pull request that breaks them; the code
  reviewer checks the rest against the same area rule, read from `main`.
- **Logging.** Logging cuts across directories, so a path rule cannot
  catch every call site. The area rule attaches to the logging module's
  path and to `packages/*/src/**` with one line ("log only through the core
  logger; never record content, paths or emails"), and the checks carry
  the weight: a Biome restricted-import rule that allows logging only
  through the core logger, and a property test that plants a sentinel
  record, path and address and asserts none reaches a log (REQ-SEC-048,
  REQ-HRN-044's method). Until RFC-0013 exists, the rule cites the REQ-SEC
  rows above.

## 6. Proposed changes

Each proposal names its evidence (section 2) and the requirement range it
would use. Proposed requirement text is a starting point for the RFC's
author, not frozen.

### A. RFC-0005 amendment (v1.6): context per area, and enforcement

- **A1 Area rules.** One source per product area in `agents/rules/`
  (`description`, `paths`, plus `rfcs`, `decisions`, `principles`,
  `read-first` and `invariants`, each invariant naming its check or
  `unenforced`), generated like the file-type rules. Proposed
  requirements (REQ-HRN-046 and up): every path under `packages/`,
  `apps/` and `tools/` is covered by at least one area rule; every decision
  ID, requirement range and document an area rule names resolves; an area
  rule body stays under a size budget. The budget rests on cost (Gloaguen
  et al.; Anthropic's memory page), not on adherence: McMillan found no
  detectable effect of file size on adherence ("Size and conflict nulls
  are supported by affirmative-null Bayes factors"). Evidence: Stripe,
  Devin, Anthropic `/doctor`, Yang et al.
- **A2 Generated rule-to-check map.** `npm run agents:sync` writes
  `docs/engineering/rule-checks.md` from the area rules and the root hard
  rules, so the "adopt" row of agentic-development becomes true and each
  unenforced invariant is visible. Evidence: Factory, Radar "instruction
  bloat" (7141-9 #7).
- **A3 Review rules from one source.** The generator also writes a root
  `REVIEW.md` from the area invariants (read by Claude Code review, Devin
  Review and Copilot), and the code reviewer reads the area rules of the
  paths a diff touches from the base branch. A pull request that changes
  `agents/prompts/`, `agents/rules/` or `REVIEW.md` is reviewed with the
  base copy and flagged. Evidence: section 2.4, Devin Autoapprover,
  Anthropic "check that judges it".
- **A4 Subagent context.** A `subagent-context` hook (Claude Code
  `SubagentStart`) injects a short fact block: where the principles,
  decisions and area rules are, and the area of the paths in the task when
  known. Cursor cannot inject at `subagentStart`; there the always-apply
  principles rule and the saved prompts carry it, confirmed by a probe
  (C2). Evidence: section 2.3.
- **A5 Session context reaches cloud agents.** What `session-context`
  prints that an agent must know also has a pointer in `AGENTS.md`, since
  Cursor cloud agents never run `sessionStart`; hook text is phrased as
  facts and kept under 10,000 characters.
- **A6 Project skills.** `agents/skills/<name>/SKILL.md` (Agent Skills
  format), generated to `.claude/skills/`, which Claude Code, Cursor, Devin
  and Copilot read. First two: `verify` (runs `npm run check` and the
  requirement tests named in the branch; Claude Code runs a `verify` skill
  before each commit "except for changes to docs or tests", so not before
  a red test's own commit, which `red-first` covers) and `tdd` (test
  author first, implementer second, as separate delegates). Area skills
  only after an observed gap. Skills carry procedure, never an invariant:
  a skill may never be invoked (Vercel), and Anthropic's own fix for a
  skipped skill rule is to "move the rule into a hook"
  ([skills](https://code.claude.com/docs/en/skills.md)).
- **A7 Test-first hook.** A `test-first` hook (Claude Code `PreToolUse` on
  Write, Edit and Bash; Cursor `preToolUse`) denies a change to a source
  file under `packages/` or `apps/` unless the branch holds a commit since
  its merge base, or a staged change, that adds or edits a test named with
  a requirement ID in the same workspace; shell writes to those paths are
  matched by command pattern. A bypass needs a reason, which the hook logs
  to a file the PR body's "Test changes" quotes. It starts in observe mode
  (log only) and moves to enforce by a decision. Deterministic, no model
  judge, tested like the other hooks (D7141-020). Evidence: Imoto, TDD
  Guard's shell gap, Anthropic's observe mode.
- **A8 Generated files marked.** `.gitattributes` marks generated
  `.claude/`, `.cursor/` and `docs/engineering/rule-checks.md` files
  `linguist-generated`, so reviewers and diff views skip them (Bugbot docs).

### B. RFC-0008 amendment

A swap check (base tests on head code) is not proposed: REQ-BLD-045
already fails an undeclared change to a passing test, and `red-first`
runs new tests at their first commit, before the code exists.

- **B1 Mutation gate, planned.** After StrykerJS passes its tool
  evaluation (Apache-2.0, v10.1.1 of 2026-10-23, organization-maintained):
  incremental mutation runs on changed `packages/core` files, the score
  from CI, a summary command for agents, a threshold on tier-3 paths once a
  baseline exists. agentic-development section D already lists it as
  "eval".
- **B2 Reviewer rule.** The code reviewer reads every "Test changes"
  entry against its test diff and fails one that removes or weakens a
  failing test to make it pass, and checks that a test asserts the
  requirement's obligation rather than the code's own output (Böckeler's
  tautological oracle). This is a change to `agents/prompts/code-reviewer.md`
  under RFC-0005 REQ-HRN-045, which RFC-0008's gates rely on.

### C. New RFC: harness evaluation

Scope: tiers 1 to 3 of section 2.6 for every harness artifact. Its
requirement IDs need a range: suggested `REQ-HRN-200` to `249`, taken from
RFC-0005's "150 and up" in `rfcs/README.md`. Number: the next free one
after the in-flight 0012 and 0013.

- **C1 Deterministic tier** (every PR, no model calls): golden files for
  every generated artifact with `node:test` snapshots; a must-fail proof per
  guard and hook rule that asserts the rule's own ID; lint of `SKILL.md`
  frontmatter and of each deny rule's should-match and should-not-match
  examples; budgets for the always-loaded text and for hook output.
- **C2 Live-loading tier** (nightly, and on any change to a pinned harness
  version): a headless Claude Code run per area in a throwaway repository
  asserting, through `InstructionsLoaded`, that the area rule and directory
  guide loaded for a file of that area, and failing on zero events or a
  `--bare` run; the agent CLI equivalents (`/context`, `grok inspect`,
  logged hook events); one probe each for the open Cursor questions (rules
  in subagents, 2.x `.mdc` loading, `paths` in `.claude/skills/`).
- **C3 Behavioural tier** (on any change to `agents/`, the guides, a pinned
  model or harness version, and weekly): 20 to 50 balanced cases taken from
  the "Mistake to rule" log, three runs each, graded on the streamed trace
  and the outcome by code, pass^3 per rule, a without-rule baseline for new
  rules and a paired old-versus-new comparison for changed ones, pinned
  model and harness version recorded per run, a cost ceiling, results and
  transcripts kept local and read in viewsesh (D7141-029 applies: eval
  transcripts are synthetic tasks, never committed).
- **C4 Tooling**: an in-repo TypeScript runner in `tools/`, its statistics
  checked by a standard-library Python oracle (D7141-058); no new
  dependency until one passes its tool evaluation.

### Order against mission 7141-70's scaffolding

1. Now, documents only: the session commander writes the RFC-0005 and
   RFC-0008 amendments and the evaluation RFC from this note; 05fc-6's rule
   table becomes the first `rule-checks.md` content (A2) when the generator
   can write it.
2. With 7141-70's `tools/agent-sync` batch: A1, A2, A3, A8 and C1's golden
   files land in the generator's pull requests or right after them.
3. With 7141-70's hook wiring: A4, A5 and A7 (observe mode), with C1's
   must-fail proofs.
4. With 7141-70's `red-first` and `test-integrity` jobs: B2.
5. After the commander's answers on cost and credentials (RFI 05fc-2): C2,
   then C3. B1 after StrykerJS's evaluation.

## 7. Corrections to earlier notes and documents

For a later mission to apply as `Erratum` or `Since` markers
([docs/AGENTS.md](../AGENTS.md)); this mission edits none of them.

| Where | Claim | Correction (source) |
|-------|-------|---------------------|
| 7141-13 section 2 | Hook text "capped at 10,000 characters" | Overflow is moved to a file with a 2,000-character preview that Claude is not asked to read ([hooks](https://code.claude.com/docs/en/hooks.md)) |
| 7141-13 section 3 | Subagent frontmatter hooks need workspace trust | User-level agents and `--agents` definitions are exempt ([sub-agents](https://code.claude.com/docs/en/sub-agents.md)) |
| 7141-14 section 2 | Project hooks "Require the workspace to be trusted to run" | The hooks page now contradicts itself on trust; probe before relying on either ([hooks](https://docs.grok.com/build/agents-window/hooks.md)) |
| 7141-14 section 3 | Subagents "can't launch further ones" | Two levels in the Agents Window since 2.5 ([changelog 2.5](https://cursor.com/changelog/2-5), 2026-02-17), five in the agent CLI 2.x from 2.0.5 ([changelog](https://grok.com/product/build/changelog)) |
| 7141-7 V-03 | Codex review heading `## Review rules` | `## Code Review Rules` ([Codex review](https://learn.chatgpt.com/docs/third-party/github)) |
| 7141-7 C-24 | "Harness engineering" unverifiable | The page loaded on 2026-12-09 and the quotes searched for were found ([OpenAI](https://openai.com/index/harness-engineering/)) |
| agentic-development F | `.cursor/environment.json` "(file name unverified)" | Verified; read only when the cloud environment points at it ([configuration in code](https://docs.grok.com/build/agents-window/cloud-agent/configuration-in-code.md)) |
| agentic-development backlog "Readiness review" | Factory's "eight agent-readiness pillars" | Nine in Factory's current docs ([agent readiness](https://docs.factory.com/agent-readiness/overview)) |
| agentic-development I | Threat model "plan (RFC-0004)" | RFC-0004 exists (Proposed) |
| agentic-development K | Rule-to-check map "adopt" | `docs/engineering/rule-checks.md` does not exist (proposal A2) |

## 8. Questions for the commander

- **RFI 05fc-1: Write the three RFC changes?** Section 6 proposes an
  RFC-0005 amendment (A1 to A8), an RFC-0008 amendment (B1, B2) and a new
  harness-evaluation RFC (C1 to C4). Suggested answer: yes; the session
  commander has them written and accepts them under D7141-071, in the order
  above, because objective 5 asks for exactly this and each closes a gap
  section 3 lists.
- **RFI 05fc-2: Budget and credentials for behavioural evals.** Tier C3
  makes paid model calls (about 20 cases x 3 runs x 2 arms = 120 agent runs
  per full pass) and needs an API key or a signed-in harness in CI
  (D7141-017 waits on the key). Suggested answer: run C3 locally or in a
  scheduled job only on a change to `agents/`, the guides or a pinned
  version, plus weekly, under a cost ceiling set after the first measured
  pass; keep C1 and C2 free of model calls where they can be.
- **RFI 05fc-3: Test-first hook mode.** Suggested answer: observe mode
  first, enforce after ten feature pull requests show a bypass log the
  maintainer accepts, recorded as a decision; CI's `red-first` stays the
  guarantee either way.
- **RFI 05fc-4: Anthropic's "no boosters, no mandatory delegation"
  guidance versus the commander's user-scope rules.** The unhobbling post
  (2026-12-08) recommends removing IMPORTANT and MUST markers and mandatory
  delegation; the commander's rules use both, and viewsesh's hard rules use
  "never". Its evidence is cost on a toy benchmark, not adherence
  (Verification, V10). Suggested answer: change nothing now; once tier C3
  exists, run a before-and-after eval of the wording in this repository's
  own guides, and raise the user-scope question in aitools, since those
  rules govern every repository.
- **RFI 05fc-5: Other harnesses.** Codex, Devin and Copilot read
  `AGENTS.md` but probably not the imported principles. Suggested answer:
  support only Claude Code and Cursor for now, and add an emitter (for
  example `.agents/skills/`, `.github/instructions/`) when a maintainer uses
  another harness, as RFC-0005 already answers for the agent CLI 2.x.
- **RFI 05fc-6: Bugbot.** Suggested answer: no tool evaluation for now
  (hosted, paid per run, advisory by default); reuse its mechanisms through
  `REVIEW.md` and the code reviewer (A3).

## Sources

All read on 2026-12-09 in the Chrome DevTools browser, by the delegates
of this mission, unless marked. The catalog lists them by topic with what
each is good for.

- Anthropic: Claude Code docs `memory`, `skills`, `sub-agents`, `hooks`,
  `hooks-guide`, `best-practices`, `headless`, `plugin-evals`,
  `code-review-local`, `code-review-customize`, `settings`,
  `managed-settings`, `changelog` (all under
  <https://code.claude.com/docs/en/>); engineering and research posts
  "Demystifying evals for AI agents", "Effective context engineering",
  "Equipping agents ... with Agent Skills", "Effective harnesses for
  long-running agents", "An update on recent Claude Code quality reports",
  "Infrastructure noise in agentic coding evals", "A statistical approach
  to model evaluations" (2024, older); claude.dev posts "Unhobbling agent
  harnesses", "How the Claude Code team thinks about verification"; the
  claude.com article on steering Claude Code.
- Cursor (docs.grok.com/build and cursor.com): rules, skills, hooks,
  third-party hooks, subagents, cloud agent setup and configuration in
  code, Bugbot, plan mode, Agent SDK evals; blog posts "Best practices for
  coding with agents", "Building a better Bugbot", "Bugbot learned rules",
  "Towards self-driving codebases", "Dynamic context discovery", "What
  we've learned building cloud agents"; the Grok Build changelog.
- Cognition: Devin docs on `AGENTS.md`, skills, CLI rules and hooks, Devin
  Review, testing, session insights, blueprints; blog posts on
  multi-agents and on verifying agentic development.
- OpenAI: Codex docs on `AGENTS.md`, rules, hooks, skills, review; blog
  posts on harness engineering, skills for OSS maintenance, skill evals,
  review rules, prompts for GPT-6 Astra, long-horizon tasks.
- GitHub: Copilot docs on repository instructions, custom instructions
  support, code review instructions, custom agents, setup steps, risks and
  mitigations, hooks, skills; the GitHub blog post on 2,500 agent files.
- Practice and research: Böckeler on martinfowler.com (TDD in the agent
  loop; sensors for coding agents), Thoughtworks Radar Vol. 35, Imoto
  (dev.to), DZone, Schmalbach, Test Double, Atlassian, NIST CAISI, Stripe,
  Vercel, HumanLayer, Factory, alexop.dev; repositories TDD Guard, Probity,
  Superpowers, mattpocock/skills, glebis/claude-skills, StrykerJS,
  Redproof, promptfoo, Inspect AI, Inspect SWE, Harbor, wshobson/agents;
  papers arXiv 2602.11988, 2611.04367, 2605.10039, 2607.26819, 2610.35297,
  2406.12045 (2024, older).
- This repository at `16600bc`: the RFCs, `docs/decisions.md`,
  `docs/design-principles.md`, `docs/methodology.md`,
  `docs/engineering/agentic-development.md`, every `AGENTS.md`,
  `.claude/settings.json`, `.cursor/`, `package.json`, `.github/workflows/`.

## Verification (05fc-7-verify, v1.0)

v1.0 (2026-12-09), mission 05fc-7-verify: an independent check of this note
and of [agentic-resources.md](../engineering/agentic-resources.md) against
their sources. The author's working notes and the delegates' findings files
were not read. It checked the note's v1.0; claims below are quoted as they
stood then, and the note's v1.1 corrected each refuted or unsourced claim
(version line).

### Method

- Every web source below was opened in the Chrome DevTools browser on
  2026-12-09 (own page, `pageId` on every call). Claude Code, Cursor and Codex
  docs were read as their `.md` twins, and GitHub docs through
  `/api/article/body`. Quotes were matched against the rendered page text by
  script, after normalising whitespace, curly quotes and Markdown markup. The
  "Source text" column is copied from the page. WebFetch was not used.
- Repository claims were checked with `git ls-tree`, `grep` and `wc` against
  branch `docs/7141-71-agent-harness` at `a49e622`. That commit is `16600bc`
  plus this note, the catalog and a five-line change to agentic-development.
  Licences and owners of catalog projects were read with
  `gh api repos/<owner>/<repo>` and spot-checked on the repository page.
  `claude --version` gave the local Claude Code version.
- The catalog was read in the working tree, which held an uncommitted
  format-only edit by a parallel doc reviewer. No row differed from the
  commit.

Result: confirmed=93 refuted=7 unverifiable=3 (103 claims).

### Claims

| # | Section | Claim checked | Verdict | Source text or reason |
|---|---------|---------------|---------|-----------------------|
| V1 | 2.1 | Anthropic memory: CLAUDE.md is context, not enforced configuration | confirmed | "Claude treats CLAUDE.md files as context, not enforced configuration, so how you write instructions affects how reliably Claude follows them." |
| V2 | 2.1 | Best practices: hook, deny rule or managed setting quote | confirmed | Both sentences verbatim under "Enforce the rules that can't have exceptions" |
| V3 | 2.1 | Cursor, self-driving codebases, 2026-02-05 | confirmed | Dated "Feb 5, 2026"; "Constraints are more effective than instructions." |
| V4 | 2.1 | Codex review: rules don't replace tests | confirmed | "Code review rules guide Codex; they don't replace tests, branch protections, or required approvals." |
| V5 | 2.1 | Verification post, 2026-11-16, "check that judges it" | confirmed | "Published Nov 16, 2026" (Addy Osmani); "If a change can modify the check that judges it, the check is broken." |
| V6 | 2.1 | Devin Autoapprover reads the target branch | confirmed | "Autoapprover reads the files from the PR's target branch, so a PR cannot write its own approval rules" |
| V7 | 2.1 | Copilot code review reads rules from the head | confirmed | "Copilot reads repository custom instructions, agent instructions, and agent skills from the head branch (the branch with your changes), not the base branch." |
| V8 | 2.1 | Bugbot reads rules from the head | confirmed | "Bugbot reads these files from the pull request's head commit, so a pull request that changes them is reviewed with its own version." Its settings file is read from the base: "Bugbot does not read the PR head version" of `.cursor/config/bugbot.yaml` |
| V9 | 2.1 | Local `/code-review` reads `REVIEW.md` from the default branch | confirmed | "the review follows the root `REVIEW.md` from your `origin` remote's default branch, as of your last fetch. Requires Claude Code v2.1.333 or later." |
| V10 | 2.1 | Unhobbling, 2026-12-08: two quotes, "on the evidence of Anthropic's own benchmark" | confirmed | "Published Dec 08, 2026"; both quotes verbatim. Evidence: "a booster telling the agent to be extra careful on every ticket raised cost 11% per ticket"; "a mandate to delegate fact-finding to a specialist raised average cost per ticket ~55%". It measures cost on a toy support-desk benchmark, not rule adherence |
| V11 | 2.2 | Memory: under 200 lines; imports don't reduce cost | confirmed | "target under 200 lines per CLAUDE.md file. Longer files consume more context and reduce adherence."; imports "don't reduce its context cost" |
| V12 | 2.2 | Gloaguen et al.: context files "do not generally improve task success rates" | refuted (wording) | Page: "providing context files does not generally improve task success rates". The cost quote, "instructions in the context files are well followed", "are not helpful" and "[v3] Tue, 29 Sep 2026" are verbatim. Fix: quote "does not" |
| V13 | 2.2 | Vercel, 56%, 2026-01-27 | confirmed | "27 Jan 2026"; "In 56% of eval cases, the skill was never invoked." |
| V14 | 2.2 | Tsuchida et al., conditional phrasing, 2026-11-03 | confirmed | "Submitted on 3 Nov 2026"; "Conditional phrasing was followed less often than Prescriptive and Explanatory." |
| V15 | 2.2 | Yang et al., 2026-07-29 | confirmed | "Submitted on 29 Jul 2026"; "today's agents almost never proactively retrieve the contribution rules." |
| V16 | 2.3 | Subagent receives the CLAUDE.md hierarchy; not history or invoked skills; Explore, Plan, `web-fetch` skip it | confirmed | "every level of the CLAUDE.md hierarchy the main conversation loads, including `~/.claude/CLAUDE.md`, project rules, ..."; "It doesn't see your conversation history, the skills you've already invoked"; "The built-in Explore, Plan, and `web-fetch` agents skip this." |
| V17 | 2.3 | "If a rule must ... restate it in the prompt" | confirmed | Verbatim on the sub-agents page |
| V18 | 2.3 | `SubagentStart` injects, cannot block; settings hooks run in subagents | confirmed | "SubagentStart hooks can't block subagent creation, but they can inject context into the subagent."; "Hooks from settings files, managed policy settings, and plugins also run inside subagents" |
| V19 | 2.3 | Hook text as facts; over 10,000 characters moved to a file | confirmed | "Write the text as factual statements rather than imperative system instructions."; "capped at 10,000 characters"; "Claude Code doesn't ask Claude to read the file" |
| V20 | 2.3 | Cloud sessions skip `~/.claude/settings.json` | confirmed | "Cloud sessions don't read your local `~/.claude/settings.json`." |
| V21 | 2.3 | Cursor subagents: clean context; `subagentStart` allows or denies | confirmed | "Subagents start with a clean context. The parent agent includes relevant information in the prompt"; "Can allow or deny subagent creation." |
| V22 | 2.3 | Cursor cloud: `sessionStart` deferred; user hooks absent | confirmed | "Deferred while cloud agents can still start in a read-only environment."; "User-level hooks (`~/.cursor/hooks.json`) are not available in cloud agents." |
| V23 | 2.3 | Devin reads only the first 16 KiB of `AGENTS.md` | confirmed | "Devin automatically includes up to 16 KiB (16,384 bytes) from the beginning of each AGENTS[.md]" |
| V24 | 2.3, 2.4 | Copilot code review reads `REVIEW.md` | confirmed | Custom instructions support, Copilot code review: "Agent instructions (using AGENTS.md, CLAUDE.md, GEMINI.md or REVIEW.md files)." |
| V25 | 2.4 | OpenAI: "Leave mechanical checks in CI." | confirmed | Verbatim, followed by "Keep formatting, lint, and other deterministic checks out of review rules." |
| V26 | 2.4 | Copilot: begin with 10-20 instructions | confirmed | "Begin with 10–20 specific instructions that address your most common review needs, then test whether these are influencing Copilot code review in the way you intended." |
| V27 | 2.4 | Cognition, no shared context, 2026-04-22 | confirmed | "2026.04.22"; "we found this technique to work best when the coding and review agents do not share any context beforehand." |
| V28 | 2.4 | Bugbot findings default to neutral | confirmed | "requiring the status alone does not block merges on findings because findings default to `neutral`." The cost figure was not checked |
| V29 | 2.5 | Imoto: 6 of 10; 9 of 10 (up from 4 of 10); 22 then 4 bypasses; 2026-05-25 | confirmed | All three strings verbatim; dated 2026-05-25. The author's fix was "the two-part fix (prompt plus a PreToolUse hook)", not the hook alone |
| V30 | 2.5 | Böckeler: red-step, faked red, tautological tests | confirmed | All three strings verbatim |
| V31 | 2.5 | Böckeler: no discernible difference, three times the tokens | confirmed | "there was no clearly discernable difference based on TDD workflow versus no TDD workflow"; "Costs At least 3x the tokens" |
| V32 | 2.5 | Böckeler "now relies on mutation testing"; dated 2026-08 | unverifiable | The page says "Regression effectiveness can be monitored and improved with mutation testing (as I wrote about here)" and that mutation scores showed no TDD signal; it does not say she relies on it. No date is shown on the page |
| V33 | 2.5 | DZone, "2 passed for all three PRs", 2026-10-28 | confirmed | "Serhii Romanov · Oct. 28, 26"; "Ordinary CI reports 2 passed for all three PRs." |
| V34 | 2.5 | NIST CAISI: commenting out assertions | confirmed | "Commenting out assertion checks to pass unit tests" (page created November 28, 2025) |
| V35 | 2.5, A6 | `verify` skill run before each commit, v2.1.286+ | confirmed | "Claude Code's commit instructions tell Claude to run it right before each commit, except for changes to docs or tests. This requires Claude Code v2.1.286 or later." The docs-and-tests exception is not in the note |
| V36 | 2.6 | Radar "Harness quality evaluation" quote | confirmed | "Published : Nov 04, 2026", ring "Assess"; "we introduce a test suite to enable TDD-style development of any guardrails" |
| V37 | 2.6 | Redproof quote | confirmed | "If a proof targets R1 but the Gate only fails because of R2, R1 is not proven." |
| V38 | 2.6 | `--bare` will become the `-p` default | confirmed | "`--bare` is the recommended mode for scripted and SDK calls that don't need hooks, and will become the default for `-p` in a future release." |
| V39 | 2.6 | Anthropic evals: 20-50 tasks; pass^k; 2026-01-09 | confirmed | "Published Jan 9, 2026"; both quotes verbatim |
| V40 | 2.6 | Plugin evals: three runs; 1.0 with and without; project configuration does not load | confirmed | "each case runs three times by default"; the 1.0 sentence verbatim; "Personal and project Claude Code configuration files don't load." |
| V41 | 2.6 | Postmortem: "Anthropic now runs a broad suite of per-model evals" | refuted (tense) | Page: "We will run a broad suite of per-model evals for every system prompt change to Claude Code". The second quote is verbatim ("...as well as unit tests, end-to-end tests, automated verification, and dogfooding"). Fix: "Anthropic said it will run" |
| V42 | 2.6 | "Regression evals ... should have a nearly 100% pass rate" | confirmed (misattributed) | The quote is in "Demystifying evals for AI agents", not in the postmortem or infrastructure-noise pages it sits between (absent from the latter). Fix: cite Demystifying evals |
| V43 | 2.6 | Infrastructure noise: below 3 points deserve skepticism | confirmed | "leaderboard differences below 3 percentage points deserve skepticism until the eval configuration is documented and matched". The URL redirects to `/research/infrastructure-noise` |
| V44 | 2.6 | Tsuchida: sonnet-5 17.3% to 71.6%, opus-5 64.2% to 78.0%, Claude Code 2.1.227 | confirmed | HTML Table 2 "Claude Code 2.1.227"; Table 3 rows "claude-opus-5 82 78.0 77.2 64.2 70.7" and "claude-sonnet-5 81 71.6 49.4 35.6 17.3" |
| V45 | 2.6 | McMillan: 5.6% lower odds per step | confirmed | "approximately 5.6% lower odds of compliance per step (OR = 0.944) ... though the relationship is non-monotonic rather than a constant per-step effect" |
| V46 | 2.6 | Claude Code 2.1.340 changed which skills load | confirmed | Changelog "2.1.340 December 8, 2026": "Changed skills, commands, and agents from a project or plugin to not load if the frontmatter at the top of their file is over 64 KB" |
| V47 | 2.6 | Agent CLI 1.x: "three builds in two days (2026.11.19, 2026.12.08, 2026.12.09-ee3ce49)" | unverifiable | No source cited, and the three builds named span 20 days, not two |
| V48 | 2.6 | promptfoo: MIT, owned by OpenAI | confirmed | README: "Promptfoo is now part of OpenAI"; "Promptfoo remains open source and MIT licensed" |
| V49 | 2.6 | promptfoo telemetry on by default | unverifiable | No source cited; the README does not mention telemetry |
| V50 | 4 | Claude Code 2.1.339 local, docs at 2.1.340 | confirmed | `claude --version`: "2.1.339 (Claude Code)"; changelog's newest entry is 2.1.340, December 8, 2026 |
| V51 | 4 | Agent CLI 2.x hooks fail open unless `failClosed`; 5 s default timeout | confirmed | Agents Window hooks table, "Terminal UI" column: "Allows the action unless the hook sets `failClosed: true`"; "Default timeout ... 5 seconds" |
| V52 | 7 | Hook overflow goes to a file with a 2,000-character preview | confirmed | "replaces the output with the file path and a preview of up to the first 2,000 characters"; "Claude Code doesn't ask Claude to read the file" |
| V53 | 7 | User-level agents and `--agents` exempt from trust | confirmed | "Hooks from user-level subagents in `~/.claude/agents/` and from definitions you pass with `--agents` run without this step." |
| V54 | 7 | Cursor hooks page contradicts itself on trust | confirmed (both texts) | Table: Agents Window "Project hooks: Run without a separate trust step"; list: "Require the workspace to be trusted to run (for security)". They may be compatible (no hook-specific step beyond workspace trust); the advice to probe stands |
| V55 | 7 | Cursor subagents nest since 2.5 | confirmed | "Since Grok Build 2.5, subagents can launch child subagents ... a subagent launched by another subagent can't launch further ones." The date 2026-02-17 and the 2.x five levels were not checked |
| V56 | 7 | Codex heading is `## Code Review Rules` | confirmed | "add a `## Code Review Rules` section to the file closest to the code the rules govern" |
| V57 | 7 | Factory: nine pillars | confirmed | "organizes criteria into nine technical pillars"; `docs.factory.ai` now redirects to `docs.factory.com` |
| V58 | 7 | `.cursor/environment.json` read only when pointed at | confirmed | "reads the file only when its **environment.json location** ..."; "New environments start with this set to **None (skip environment.json)**" |
| V59 | 7 | RFC-0004 exists, Proposed | confirmed | `rfcs/0004-threat-model.md:3` "Status: Proposed" |
| V60 | 1 | RFC-0005 Accepted (D7141-098) | confirmed | `rfcs/0005-agent-harness.md:3` "Status: Accepted (2026-12-09, D7141-098)" |
| V61 | 1, 3 | "the only automatic checks are the CI `guard`, `test` and `trailers` jobs" | refuted | `.github/workflows/ci.yml:186` also runs `workflow-lint` (actionlint) and `platforms.yml:12-17` runs tests on `main` and nightly. Both harnesses enforce credential deny rules: `.claude/settings.json:3` and `.cursor/cli.json:4` (documented in `docs/engineering/credential-deny-rules.md`). Sections 1 and 3 never mention deny rules |
| V62 | 1, 3 | No hook, git hook, path-scoped rule, project skill or generated subagent | confirmed | `git ls-tree HEAD`: `.claude/` holds `settings.json` (no `hooks` key) and `workflows/doc-review.js`; `.cursor/` holds `cli.json` and `rules/design-principles.mdc`; no `lefthook.yml`, `.claude/rules`, `.claude/skills` or `.claude/agents` |
| V63 | 1, 3 | Rules specified by file type only | confirmed | `rfcs/0005-agent-harness.md:162-164`: "tests (`**/*.test.ts`), Markdown (`**/*.md`) and fixtures (`fixtures/**`)" |
| V64 | 1, 3 | Corpus guard code exists, unwired | confirmed | `tools/agent-hooks/src/corpus-guard.ts`; `.claude/settings.json` has no hooks |
| V65 | 1, 3 | TDD gates REQ-BLD-037 to 049 specified, not built | confirmed | `rfcs/0008-repository-build-release.md:462-482`; `ci.yml` has no `red-first`, `test-integrity`, `features-diff` or `trace` job |
| V66 | 1 | The code reviewer prompt checks for test-first | confirmed | `agents/prompts/code-reviewer.md:45` "**Tests first.** Read the test diff before the code diff" |
| V67 | 1, 3 | The review invariants are in neither the root nor the `packages/core` guide | refuted (in part) | `AGENTS.md:91-95` hard rules hold three of the seven invariants `agentic-development.md:210` lists: fixtures synthetic, the allow-listed renderer, no network calls. Absent: hashing original bytes, ingest never writes a source, dedup, timestamps. `packages/core/AGENTS.md` does not exist |
| V68 | 2.2 | Root `AGENTS.md` at 142 of its 150 lines | confirmed | `wc -l` 142; `rfcs/0005-agent-harness.md:94` (REQ-HRN-001) "at most 150 lines" |
| V69 | 2.2 | About 19,400 characters always loaded per tool | confirmed | Claude Code: `AGENTS.md` 7,859 + `design-principles.md` 10,828 + `CLAUDE.md` 705 = 19,392 bytes; Cursor: 7,859 + `.mdc` 11,070 = 18,929 |
| V70 | 2.2 | D7141-074's reading list is about 702,000 characters | confirmed | `docs/decisions.md:110` lists progress, decisions, principles and every RFC: RFCs 0000 to 0011 619,215 bytes + 30,874 + 41,328 + 10,828 = 702,245. The RFCs alone, which the note's wording names, are about 619,000 |
| V71 | 3 | `rfcs/AGENTS.md` points only to RFC-0000, which RFC-0008 amends | confirmed | `rfcs/AGENTS.md:3`; `rfcs/0008-repository-build-release.md:538` "Amendments to RFC-0000" |
| V72 | 3 | `tools/` exists without a guide | confirmed | No `tools/AGENTS.md` at HEAD; `rfcs/0005-agent-harness.md:142` lists `tools` among the directory guides |
| V73 | 3 | No `npm run check`; scripts are `test`, `guard`, `attest` | confirmed | `package.json:11-15` |
| V74 | 3 | `rule-checks.md` absent; its row says "adopt" | confirmed | `docs/engineering/agentic-development.md:251`; not in `git ls-tree HEAD docs/engineering` |
| V75 | 3 | Project skills are a backlog item | confirmed | `agentic-development.md:267` "Agent Skills ... RFC-0005 revision"; RFC-0005 never mentions skills |
| V76 | 3 | One `InstructionsLoaded` row; `SubagentStart` not specified | confirmed | `rfcs/0005-agent-harness.md:384`; no `SubagentStart` in RFC-0005 |
| V77 | 3 | Harness tests: corpus guard and attest only | confirmed | `tools/agent-hooks/test/`: two corpus-guard and two attest test files |
| V78 | 2.5, B1 | `test-integrity` counts assertions (REQ-BLD-046), so `== 1` to `>= 1` passes it | refuted | `rfcs/0008-repository-build-release.md:478` REQ-BLD-045: "If a pull request changes a test that passed at the pull request's base or at an earlier commit of the pull request, then the `test-integrity` job shall fail unless the pull request body lists the change under "Test changes"." The test plan (`:1614`) includes "an edited base test" |
| V79 | 5 | REQ-SEC-060 covers the parse process and the 2 s search stop | confirmed | `rfcs/0002-data-model-provenance-dedup.md:372`: "... run in a parse process ... A search shall stop after 2 s, report itself incomplete and write nothing to the store." |
| V80 | 5 | Requirement ranges and Accepted statuses | confirmed | ING-001 to 020 (`0003`); BLD-001 to 096 (`0008:3` Accepted, D7141-107); EXP-200 to 226, SEC-250 to 264 (`0009:3`, D7141-099); UPD-001 to 019, SEC-300 to 315 (`0010:3`, D7141-097); UI-200 to 239 (`0011`); UI-001 to 113, CLI-001 to 028 (`0001`); RFC-0007 Accepted (`0007:3`, D7141-078). RFC-0011's SEC-350 to 352 are not listed |
| V81 | 5 | Invariants carry the IDs the note gives | confirmed | REQ-SEC-048 `0001:447`, SEC-020 `0001:446`, SEC-025 `0001:409`, STO-003 `0001:206`, STO-024 `0002:272`, PRV-001 `0002:161`, ING-002 `0003:81`, HRN-012 `0005:105`, HRN-044 `0005:130`, HRN-006 `0005:99`, SEC-150 `0004:154`, CLI-006 `0001:388`, EXP-021 `0001:350`, SEC-011 `0001:424`; each says what the note says |
| V82 | 6 | StrykerJS Apache-2.0, v10.1.1 of 2026-10-23, organization | confirmed | `gh api`: organization owner, `Apache-2.0`, latest release `v10.1.1 2026-10-23T19:14:24Z` |
| V83 | 6 | HRN "150 and up" free in `rfcs/README.md` | confirmed | `rfcs/README.md:46` "`REQ-HRN-001` to `017`, `025` to `099`, `150` and up \| 0005" |
| V84 | 8 | D7141-017 waits on the API key | confirmed | `docs/decisions.md:53` "the CI review action is added once the Anthropic API key is in the repo secrets" |
| V85 | Catalog, organizations | NIST CAISI row | confirmed | Resolves to "Cheating On AI Agent Evaluations \| NIST" |
| V86 | Catalog, organizations | Factory agent readiness row | confirmed | Resolves, by redirect to `docs.factory.com/agent-readiness/overview`, to "Agent Readiness"; the link has moved |
| V87 | Catalog, instruction files | Memory row, Anthropic | confirmed | `code.claude.com/docs/en/memory.md` |
| V88 | Catalog, instruction files | Vercel row | confirmed | Vercel blog, Jude Gao, 27 Jan 2026 |
| V89 | Catalog, instruction files | Unhobbling row, Anthropic | confirmed | claude.dev blog, Lance Martin |
| V90 | Catalog, hooks | Hooks reference row | confirmed | `code.claude.com/docs/en/hooks.md` |
| V91 | Catalog, hooks | Agents Window subagents row, Cursor | confirmed | `docs.grok.com/build/agents-window/subagents` (read as `.md`) |
| V92 | Catalog, review | Devin Review row, Cognition | confirmed | "Devin Review - Devin Docs"; target-branch policy as V6 |
| V93 | Catalog, review | Codex review row, OpenAI | confirmed | "Review GitHub pull requests with Codex" |
| V94 | Catalog, review | Customize Copilot code review row, GitHub | confirmed | As V7, V26 |
| V95 | Catalog, review | Bugbot row, Cursor | confirmed | "Bugbot reviews pull requests and identifies bugs, security issues, and code quality problems." |
| V96 | Catalog, TDD | DZone row, owner Serhii Romanov | confirmed | Byline "Serhii Romanov" |
| V97 | Catalog, TDD | Imoto row | confirmed | DEV Community post as V29 |
| V98 | Catalog, evaluating | "Quantifying infrastructure noise" row | refuted (name) | Resolves by redirect to `/research/infrastructure-noise`, titled "Infrastructure noise in agentic coding evals"; the note's Sources list has the same name |
| V99 | Catalog, evaluating | April 23 postmortem row | confirmed | Redirects to `/research/april-23-postmortem`, "An update on recent Claude Code quality reports", Apr 23, 2026 |
| V100 | Catalog, evaluating | Harness quality evaluation row, Thoughtworks | confirmed | As V36 |
| V101 | Catalog, projects | Licences and owners of 13 projects | confirmed | `gh api` licences match: claude-plugins-official Apache-2.0 (org), tdd-guard MIT, probity MIT, superpowers MIT (obra = Jesse Vincent), mattpocock/skills MIT, glebis/claude-skills MIT (`tdd/` exists), stryker-js Apache-2.0, redproof Apache-2.0, promptfoo MIT, inspect_ai MIT ("created by the UK AI Security Institute"), inspect_swe MIT, harbor Apache-2.0, wshobson/agents MIT (Seth Hobson); none archived |
| V102 | Catalog, projects | cursor/plugins licence MIT | refuted (in part) | `gh api` reports no licence: the repository has no root `LICENSE`; its README ends "License MIT". Record "MIT (README; no LICENSE file)" |
| V103 | Catalog, papers | Four 2026 papers: title, authors | confirmed | arXiv 2602.11988 (Gloaguen, Mündler-Sasahara, Müller, Raychev, Vechev), 2611.04367 (Tsuchida et al.), 2605.10039 (Damon McMillan), 2607.26819 (Wenhao Yang, Runzhi He, Minghui Zhou) |

### Claims with no source

- Section 2.5: "No vendor enforces TDD in its product: Anthropic's docs
  mention it only as prompt wording, Cursor's as advice and an optional
  Bugbot rule." No page is cited for this negative claim.
- Section 2.6 has three unsourced claims:
  - the agent CLI 1.x build history (V47);
  - promptfoo's telemetry (V49);
  - "Inspect AI, Inspect SWE and Harbor are Python with third-party
    dependencies ... Braintrust and LangSmith are hosted".
- Section 4: the "Limits that matter" column cites only 7141-13, and only for
  Claude Code. Three limits have no source: "auto-updates silently"
  (Cursor), "Copilot cannot merge or start CI on its own pull requests" and
  "Hooks fail open or need re-trust (Codex)".
- Section 7: "Two levels in the Agents Window since 2.5 (2026-02-17), five in
  the agent CLI 2.x from 2.0.5" has no link (V55 confirms 2.5 only).

### Recommendations the cited evidence does not support

- **B1 (swap check).** Its stated gap does not exist (V78). REQ-BLD-045
  already fails `test-integrity` on any edit to a test that passed at the
  base, unless it is listed under "Test changes". That is the same escape
  B1 proposes. Running base tests on head code adds nothing for unchanged
  tests, because ordinary CI already runs them. DZone's real addition is
  the other direction: a bug fix's new tests run against the base code.
  REQ-BLD-043's `red-first` partly covers that. Suggest: drop B1, or restate
  it as "a bug-fix pull request's new tests fail on the base code" and cite
  REQ-BLD-045 for the changed-promise case. Objective 6's answer and
  section 2.5 should cite REQ-BLD-045.
- **Objective 1's answer and section 3** understate what is enforced today
  (V61): they leave out the credential deny rules in both harnesses and the
  `workflow-lint` job. Section 3 needs a deny-rules row. D7141-064 and
  REQ-SEC-155 specify the rules, and they are on `main` in
  `.claude/settings.json` and `.cursor/cli.json`. D7141-102 defers the
  release-action deny rules.
- **A1's size budget** cites section 2.2. But McMillan (cited in 2.6) found
  that file size had no detectable effect on adherence: "Size and conflict
  nulls are supported by affirmative-null Bayes factors (BF10 between 0.05
  and 0.10)". Context cost still supports the budget (V12, V11). The note
  should cite McMillan's null result and justify A1 by cost, not adherence.
- **A6** says Claude Code "runs a `verify` skill before each commit". The
  docs exclude "changes to docs or tests" (V35), so it never fires on
  AGENTS.md step 2's test-only commit.
- **RFI 05fc-4** rests on cost measured on a toy support-desk benchmark
  (V10), not on adherence. The suggested answer (measure before changing
  anything) fits that evidence.
