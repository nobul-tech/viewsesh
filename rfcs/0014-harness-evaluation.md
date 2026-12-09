# RFC-0014: Harness evaluation

- Status: Proposed
- Created: 2026-12-09
- Authors: mission 7141-73-harness-rfcs for session commander 7141 (Claude
  Code), for the maintainer
- Supersedes:
- Superseded by:

Versions:

- v1.1 (2026-12-09, mission 7141-76-oidc-docs): the commander answered
  RFIs 7141-118 and 7141-119 (D7141-142, D7141-143). Claude Code's live
  and behavioural tiers also run in CI, signed in through GitHub OIDC
  workload identity federation; CI holds no subscription token, so
  Cursor's tiers stay on the maintainer's machine. REQ-HRN-225, 226, 233
  and 234 follow, and new REQ-HRN-237 keeps each Claude Code process's
  identity token fresh and the token request out of the harness's reach.
  The Summary, Motivation, "Tiers", "Where the tiers run", Alternatives,
  Security and privacy, the test plan and Unresolved questions follow.
  Sources read 2026-12-09: Claude Code's authentication page and Claude
  Platform's Workload Identity Federation pages; the federation spike of
  D7141-145 passed (run 48429519362, attempt 1). Doc review a464-3:
  Design and Security and privacy state the federation rule's limits as
  a precondition, the spike's re-run that failed, and RFC-0004's threat
  row as still to be added (no requirement changed). Then the author:
  the rule the commander saved has the exact subject
  `repo:nobul-tech/viewsesh:ref:refs/heads/main`, which a job in a GitHub
  environment never presents, so REQ-HRN-234 keeps `harness-eval.yml` to
  `main` with no environment (was: a `harness-eval` environment), and
  the spike's refused re-run is the narrowed rule working; REQ-HRN-226
  also stops the cloud-provider variables and, on the maintainer's
  machine, an active `oidc_federation` profile. Doc review a464-3,
  second pass: this repository's jobs present GitHub's immutable subject
  format, which the saved rule's subject does not match; Design and
  Unresolved questions record it (no requirement changed).
- v1.0 (2026-12-09, mission 7141-73-harness-rfcs): first version, from
  research [7141-71](../docs/research/7141-71-agent-harness.md), sections
  2.6, 3 and 6 (proposals C1 to C4), and the commander's answers to RFIs
  7141-112 and 7141-113 (D7141-124, D7141-125). Design review e44a-3
  (round 1, accept after fixes) applied: the tiers run on the maintainer's
  machine until CI placement is approved (RFI 7141-118), with its
  safeguards (REQ-HRN-234); results in the common git directory; a failed
  probe or regression exits non-zero and opens an issue (REQ-HRN-235);
  model-judged requirements proved by behavioural cases (REQ-HRN-236);
  the canary probe's version check and retries. Doc review e44a-5c:
  wording, wrapping, one link and one restatement cut (no requirement
  changed).

## Summary

The harness artifacts of [RFC-0005](0005-agent-harness.md) (guides, area
rules, hooks, skills, saved prompts, deny rules) are tested in three
tiers. A deterministic tier runs in `npm run check` on every pull request,
offline: golden files, a must-fail proof per guard rule, deny-rule
examples, skill lint and a size budget for the text every session loads. A
live-loading tier runs real headless Claude Code and agent CLI sessions in a
throwaway repository and checks which instructions loaded for which file.
A behavioural tier runs scripted tasks several times per harness and model,
grades them by code, and compares each changed rule with its previous
version. The live and behavioural tiers run each harness's command-line
tool in print mode on the maintainer's machine and subscriptions, with
the most cost-efficient model that serves the case, after every change to
a harness artifact and weekly (D7141-124). Claude Code's also run in CI,
signed in through GitHub OIDC workload identity federation, since CI
holds no subscription token (D7141-142, D7141-143).

## Motivation

The commander asked on 2026-12-09: "how do we test and evaluate those
artifacts?" Research 7141-71 found that RFC-0005's test plan holds the
deterministic tier and one live-loading row, and that the behavioural tier
is specified nowhere (section 3).

Why the live and behavioural tiers are needed too:

- An instruction file is context, not configuration: "Claude treats
  CLAUDE.md files as context, not enforced configuration"
  ([Anthropic, memory](https://code.claude.com/docs/en/memory.md)).
  Whether agents follow a rule is a measurement, not a unit test.
- Adherence moves with wording and model: on one rule and Claude Code
  2.1.227, one model ranged from 17.3% to 71.6% by wording (Tsuchida et
  al., [arXiv 2611.04367](https://arxiv.org/abs/2611.04367)). It falls as
  a session grows
  ([McMillan, arXiv 2605.10039](https://arxiv.org/abs/2605.10039)).
- The harnesses change by themselves: the agent CLI 1.x ran three builds
  between 2026-11-19 and 2026-12-09, and Claude Code 2.1.340 changed which
  skills load (research 7141-71, section 2.6).
- A harness change can pass every review and unit test and still regress
  behaviour; Anthropic then committed to "run a broad suite of per-model
  evals for every system prompt change"
  ([postmortem](https://www.anthropic.com/research/april-23-postmortem)).

The commander's answers (2026-12-09):

- RFI 7141-112: "112) budget is unlimited.  ideally we run evails with the
  -p options of a harness cli so we can leverage subscriptions of multiple
  harmesses for evals.  we will want to use more cost efficiemt models.
  run evails onlh on change plus weekly as suggested." (D7141-124)
- RFI 7141-113: "113)agreed booster words need to be removed.  negations
  should also not be included (all of the NOT stuff doesnt help) these are
  decissions and design principles" (D7141-125; RFC-0005 REQ-HRN-067
  checks it).
- RFIs 7141-118 and 7141-119: "118) no, going with oidc 119) yes": no
  harness subscription token as a CI secret, and CI reaches Anthropic
  through OIDC federation limited to `main` or one environment
  (D7141-142, D7141-143).

Decisions this follows ([decision log](../docs/decisions.md)):

- D7141-019: the supported harnesses are Claude Code and Cursor, which
  the session commander kept as the evaluated set (RFI 05fc-5, review
  after).
- D7141-020: harness code is product-grade, tested first.
- D7141-029 and D7141-088: record text stays out of tracked files; real
  sessions stay local.
- D7141-052: agents run without a sandbox.
- D7141-058 and D7141-083: TypeScript, with standard-library Python
  oracles.
- D7141-080: each tool CI installs has its tool-evaluation record.
- D7141-095: pull requests wait only on fast Linux checks.

## Requirements

IDs are `REQ-HRN-200` to `249`, carved from RFC-0005's range
([reserved ranges](README.md#requirement-id-ranges)). "The deterministic
tier" is the tests of the `tools/harness-eval` workspace and the
generator's and hooks' tests that `npm run check` runs. "Harness
artifacts" are the files listed in Design, "Harness artifacts".

### Deterministic tier

| ID | Requirement (EARS) |
|----|--------------------|
| REQ-HRN-200 | Each kind of file that `npm run agents:sync` generates (Design, "Golden files") shall have a test that generates it from a committed fixture source tree and compares the output with a committed `node:test` snapshot. [example] |
| REQ-HRN-201 | Each rule by which a hook or guard blocks, denies or reports (Design, "Must-fail proofs") shall have a test that feeds an input breaking that rule alone and passes only if the finding names that rule's ID. [example] |
| REQ-HRN-202 | Each deny rule in `.claude/settings.json` and `.cursor/cli.json` shall have, in `agents/deny-examples.json`, at least one call it denies and one it allows, and a test shall check each example against the rule by the harness's documented pattern syntax. [example] |
| REQ-HRN-203 | If an `agents/skills/<name>/SKILL.md` lacks `name` or `description`, or its `name` differs from `<name>`, or it breaks a limit of the Agent Skills specification (Design, "Skill lint"), then the deterministic tier shall fail and name the skill. [example] |
| REQ-HRN-204 | If the always-loaded text of Claude Code or of Cursor (Design, "Always-loaded text") exceeds 24,000 characters, then the deterministic tier shall fail and print the size of each file it counted. [example] |
| REQ-HRN-205 | Each grader of the behavioural tier shall have a test that passes the grader on its committed reference trace and fails it on its committed planted violation. [example] |
| REQ-HRN-206 | The deterministic tier shall run offline, using only the repository, Node's built-in modules and stubs in place of every harness and model. [example] |

### Live-loading tier

| ID | Requirement (EARS) |
|----|--------------------|
| REQ-HRN-210 | `npm run harness:live` shall build a temporary git repository from the tracked files of a given commit, outside the working tree, and run every probe there. [example] |
| REQ-HRN-211 | For each area rule and each directory guide, `npm run harness:live` shall run one headless Claude Code session that reads one file of that area or directory, with a probe hook that logs every `InstructionsLoaded` event. [example] |
| REQ-HRN-212 | If a Claude Code probe logs no `InstructionsLoaded` event for the rule or guide it expects, or no event at all, then `npm run harness:live` shall fail that probe and name the file it expected. [example] |
| REQ-HRN-213 | For each area rule, once `agent --version` reports a 1.x release, `npm run harness:live` shall run one headless agent CLI 1.x session that reads one file of that area, with a canary line written for that run into each area's generated `.mdc` rule, and fail the probe unless one of up to three such sessions reports its own area's canary and only that one. [example] |
| REQ-HRN-214 | If a Claude Code subagent of a type that Design, "Live probes" lists starts in a live run and the `subagent-context` hook (RFC-0005 REQ-HRN-055) logs no run for it, then `npm run harness:live` shall fail that probe. [example] |
| REQ-HRN-215 | `npm run harness:live` shall run each open probe of Design, "Live probes", and report its answer (`loaded`, `not loaded` or `error`) as information, with the run's result unchanged. [example] |
| REQ-HRN-216 | Each live run shall record, under `viewsesh/harness-eval/` in the common git directory (`git rev-parse --git-common-dir`), the harness name and version, the model, the date, the commit and each probe's result. [example] |
| REQ-HRN-217 | When the `session-context` hook (RFC-0005 REQ-HRN-010) finds that the installed Claude Code or agent CLI version differs from the version of the last live run recorded on this machine, it shall print that the live tier has yet to run on the installed version. [example] |

### Behavioural tier

| ID | Requirement (EARS) |
|----|--------------------|
| REQ-HRN-220 | Each case under `tools/harness-eval/cases/` shall name the rule IDs it targets (RFC-0005 REQ-HRN-046, 051), whether its prompt should or should not bring each rule into play, its prompt, the generator of its starting tree, and its graders, each a TypeScript function over the streamed trace or the final tree. [example] |
| REQ-HRN-221 | If a case names a rule ID that no area rule or `agents/hard-rules.json` defines, or a targeted rule lacks a case where it should apply or a case where it should not, then the deterministic tier shall fail and name the case or rule. [example] |
| REQ-HRN-222 | `npm run harness:eval` shall run each selected case `k` times (3 unless `--trials` says otherwise) for each harness and model it is given, and report, per case and per rule, pass^k (the share of cases whose `k` trials all passed) and the mean pass rate. [example] |
| REQ-HRN-223 | When `npm run harness:eval` is given `--compare <base>`, it shall run each case whose targeted rule the head changes or adds both with the head's harness files and with the base's (for an added rule, the base without it), and report each case's paired difference, marking a case that passes every trial in both arms as showing nothing about the rule. [example] |
| REQ-HRN-224 | `npm run harness:eval` shall record for each trial the harness name and version, the model ID, the effort, the commit, the case, each grader's result, and the turns, tokens, cost, duration and permission denials the harness reports. [example] |
| REQ-HRN-225 | `npm run harness:live` and `npm run harness:eval` shall run each harness through its command-line tool's print mode (`claude -p`, `agent -p`), signed in as Design, "Where the tiers run", gives for the place it runs (the maintainer's subscription on his machine, D7141-142's federation in CI), and record the sign-in kind each run used. [example] |
| REQ-HRN-226 | If a Claude Code run would start with `--bare`, with `ANTHROPIC_API_KEY`, `ANTHROPIC_AUTH_TOKEN`, `ANTHROPIC_PROFILE`, `CLAUDE_CODE_USE_BEDROCK`, `CLAUDE_CODE_USE_VERTEX` or `CLAUDE_CODE_USE_FOUNDRY` set, with an `apiKeyHelper` setting, or with a sign-in other than its place's (in CI, `CLAUDE_CODE_OAUTH_TOKEN` set or a federation variable of Design, "Where the tiers run", unset; on the maintainer's machine, `ANTHROPIC_FEDERATION_RULE_ID` set or an active profile whose auth mode is `oidc_federation`), then `npm run harness:live` and `npm run harness:eval` shall exit non-zero before starting it, naming the cause. [example] |
| REQ-HRN-227 | `npm run harness:eval` shall start each trial in a temporary git repository built from the commit's tracked files and the case's synthetic starting tree, outside the working tree. [example] |
| REQ-HRN-228 | `npm run harness:eval` shall write trial transcripts and results only under `viewsesh/harness-eval/` in the common git directory, which git never tracks (D7141-029). [example] |
| REQ-HRN-229 | The figures `npm run harness:eval` reports shall equal those a standard-library Python oracle computes from the same recorded trial results (D7141-058). [property] |
| REQ-HRN-230 | If a case whose pass^3 was 1 in the last recorded run for a harness and model has a pass^3 below 1 for the same harness and model, then `npm run harness:eval` shall report it as a regression. [example] |
| REQ-HRN-231 | `npm run harness:live` and `npm run harness:eval` shall start each harness with its permission checks on and with only the allow list its probe or case names. [example] |
| REQ-HRN-232 | `npm run harness:live` and `npm run harness:eval` shall run each harness with the model that `tools/harness-eval/models.json` names for it (the most cost-efficient model its subscription offers that serves the evaluation, D7141-124), unless `--model` names another. [example] |
| REQ-HRN-233 | For each harness that Design, "Where the tiers run", runs in CI (Claude Code, D7141-143), `.github/workflows/harness-eval.yml` shall run `npm run harness:live`, then `npm run harness:eval`, after each push to `main` that changes a harness artifact, weekly and on demand, writing only figures to its job summary. [example] |
| REQ-HRN-234 | `harness-eval.yml`'s job shall run only for `refs/heads/main` of `nobul-tech/viewsesh` and outside any GitHub environment, so that it presents the subject D7141-142's federation rule accepts, with `contents: read`, `id-token: write` for D7141-142's federation and `issues: write` for REQ-HRN-235 as its only permissions, and with no Anthropic API key or harness subscription token among the secrets it can read (D7141-143). [example] |
| REQ-HRN-235 | If a live probe fails or `npm run harness:eval` reports a regression, then the command shall exit non-zero, and `harness-eval.yml` shall open an issue under its fixed failure title, or comment on the open one, naming the probe or case, the harness, the model and the commit. [example] |
| REQ-HRN-236 | Each requirement that a model's judgement fulfils (Design, "Model-judged requirements") shall have behavioural cases where it should apply and where it should not, and count as proved only while each of its cases has a pass^3 of 1 on the harness and model that `models.json` names. [example] |
| REQ-HRN-237 | While `npm run harness:live` or `npm run harness:eval` runs Claude Code in CI, it shall give each Claude Code process its own identity token file, write a fresh GitHub OIDC token with audience `https://api.anthropic.com` to it before the process starts and every two minutes while it runs, and start the process without `ACTIONS_ID_TOKEN_REQUEST_URL` and `ACTIONS_ID_TOKEN_REQUEST_TOKEN` in its environment. [example] |

## Design

### Tiers

| Tier | What it shows | When it runs | Model calls |
|------|---------------|--------------|-------------|
| Deterministic | The artifacts are what their sources say, each guard rule fires, the always-loaded text stays in budget | `npm run check`, so before every push and on every pull request (RFC-0008 `check` job) | none |
| Live loading | Each harness loads the area rule and guide for each area, and subagents get the subagent context | on the maintainer's machine after each change to a harness artifact, weekly, and when the installed harness version changes (REQ-HRN-217); for Claude Code, also in CI (REQ-HRN-233) | a few short sessions per harness |
| Behavioural | Agents follow each rule as often as it needs, and a changed rule does better than the one it replaces | on the maintainer's machine after each change to a harness artifact, and weekly (D7141-124); for Claude Code, also in CI (REQ-HRN-233) | `cases x trials x arms` sessions per harness and model |

The budget has no cap (D7141-124): every trial records its cost
(REQ-HRN-224), and each harness review reads the totals. Pull requests
wait only on the deterministic tier (D7141-095); the other two run after
a change reaches `main`, and a failed probe or a regression exits
non-zero and leads to a fix-forward change (REQ-HRN-235). This RFC owns
the evaluation tiers: RFC-0005's test-plan rows for the generator's
golden files and the headless `InstructionsLoaded` session are the first
cases of REQ-HRN-200 and REQ-HRN-211.

### Harness artifacts

A change to any of these runs the live and behavioural tiers: `agents/`,
every `AGENTS.md` and `CLAUDE.md`, `docs/design-principles.md`,
`REVIEW.md`, `.claude/`, `.cursor/`, `tools/agent-hooks/`,
`tools/agent-sync/`, `tools/harness-eval/`, and a harness version or
model in `tools/harness-eval/models.json`.

### Where the tiers run

The live and behavioural tiers run on the maintainer's machine, signed
in with his subscriptions (D7141-124). Claude Code's also run in CI,
signed in through GitHub OIDC workload identity federation (D7141-142).
CI holds no subscription token and no Anthropic API key (D7141-143): a
subscription token acts with his whole account, and CI runs code that
agents run unsandboxed (D7141-052) and merge with no required approval
(D7141-062, D7141-087). REQ-HRN-233 to 235 and 237 say how
`harness-eval.yml` runs.

| Harness | On the maintainer's machine | In CI |
|---------|-----------------------------|-------|
| Claude Code | his login | GitHub OIDC federation (D7141-142), once Claude Code's tool-evaluation record and pin exist (D7141-080) |
| Cursor agent CLI 1.x | his login | none (D7141-143): its documented CI credential, his personal key as `CURSOR_API_KEY`, is a subscription token, and Cursor documents no GitHub OIDC sign-in for the CLI |
| Agent CLI 2.x, if supported | `grok login` | none: its documented CI credential, `XAI_API_KEY`, goes to the Grok API directly, outside the subscription |

In CI, the job's GitHub OIDC token, with audience
`https://api.anthropic.com`, is exchanged for a short-lived Anthropic
token that acts as a service account in one workspace. A federated token
follows "its workspace's rate limits and usage attribution, the same as
an API key", so CI runs are billed to that workspace, not to a
subscription; the budget stays uncapped (D7141-124). Claude Code makes
the exchange itself when `ANTHROPIC_FEDERATION_RULE_ID` and
`ANTHROPIC_ORGANIZATION_ID` are set, reading `ANTHROPIC_SERVICE_ACCOUNT_ID`,
`ANTHROPIC_WORKSPACE_ID` and `ANTHROPIC_IDENTITY_TOKEN_FILE` with them. The
four IDs are repository variables (D7141-145), never committed. The
commander saved the federation rule on 2026-12-09 with the exact subject
`repo:nobul-tech/viewsesh:ref:refs/heads/main`, the audience, and the
claims `repository_owner: nobul-tech`, the owner's numeric ID and
`ref: refs/heads/main` (D7141-142; his "ive saved, done."). This
repository was created after
2026-07-15, so GitHub gives its jobs the immutable subject format,
`repo:nobul-tech@<owner ID>/viewsesh@<repository ID>:ref:refs/heads/main`
(its OIDC settings report `use_immutable_subject: true`;
[GitHub OIDC reference](https://docs.github.com/en/actions/reference/security/oidc),
"Immutable subject claims"), which that exact subject never matches: the
rule's subject takes the immutable form before `harness-eval.yml` can
sign in (Unresolved questions). A job in a GitHub environment presents
`environment:<name>` in place of the `ref:` part, which the rule
refuses, so `harness-eval.yml` runs in no environment and REQ-HRN-234
keeps it to `main`. The federation spike (D7141-145) exchanged a token
on the unmerged `spike/anthropic-wif` branch and got an answer from
`/v1/messages` (run 48429519362, attempt 1); after the rule was
narrowed, its re-run (attempt 2) was refused with
`authentication_error`, as the spike branch should be. No run on `main`
has tested the narrowed rule.

A GitHub OIDC token lasts about five minutes and is exchanged once (its
`jti` claim); the Anthropic token lasts the lesser of the rule's lifetime
(600 seconds in the Console's wizard) and twice the identity token's
remaining life. A run outlasts both, and two Claude Code processes
reading one file would present the same token, so REQ-HRN-237 gives each
process its own file, rewritten with a fresh token every two minutes,
which Claude Code reads each time it exchanges a token. The two
`ACTIONS_ID_TOKEN_REQUEST_*` variables stay out of the harness's
environment, so an agent under test has no way to ask GitHub for a
token; it can still read its own token file, a residual risk for
RFC-0004's threat row (Unresolved questions).

Claude Code ranks federation credentials below `ANTHROPIC_AUTH_TOKEN`,
`ANTHROPIC_API_KEY`, `apiKeyHelper` and `CLAUDE_CODE_OAUTH_TOKEN`, a named
`ANTHROPIC_PROFILE` takes precedence over the federation variables, and
bare mode reads neither profiles nor federation variables, so REQ-HRN-226
stops each of them in CI. On the maintainer's machine the federation
variables, and an active profile whose auth mode is `oidc_federation`,
would outrank his claude.ai login and bill the workspace, so REQ-HRN-226
stops them there. A cloud-provider selection (`CLAUDE_CODE_USE_BEDROCK`,
`CLAUDE_CODE_USE_VERTEX`, `CLAUDE_CODE_USE_FOUNDRY`) would route around
both, so REQ-HRN-226 stops it everywhere.

Sources, read 2026-12-09 by mission 7141-76-oidc-docs: Claude Code
[authentication](https://code.claude.com/docs/en/authentication.md)
("Authentication precedence"; "Anthropic profiles and federation
credentials"); Claude Platform
[Workload Identity Federation](https://platform.claude.com/docs/en/manage-claude/workload-identity-federation),
its [reference](https://platform.claude.com/docs/en/manage-claude/wif-reference)
and [GitHub Actions](https://platform.claude.com/docs/en/manage-claude/wif-providers/github-actions)
pages; Cursor [workload identity](https://docs.grok.com/build/agents-window/security/workload-identity.md),
which signs in a self-hosted pool controller, and
[trusted issuers](https://docs.grok.com/build/agents-window/security/trusted-issuers.md),
which sign CLI users in with JWTs a backend signs with its own key. Read
by delegate e44a-2-ci-auth for v1.0: Cursor
[API keys](https://docs.grok.com/build/agents-window/security/api-keys.md)
and the agent CLI 2.x [enterprise](https://docs.grok.com/build/enterprise.md)
page.

`harness-eval.yml` runs on pushes to `main`, on its schedule and on
demand from `main`, never for a pull request (REQ-HRN-234). It restores
the previous results from an Actions cache keyed by harness and model, so
REQ-HRN-230 finds the last run.

`tools/harness-eval/models.json` names, per harness, the model the tiers
use and why it is the most cost-efficient that serves them: for Cursor, a
first-party model inside the plan's usage pool ("Third-party models
aren't included",
[usage limits](https://docs.grok.com/build/agents-window/help/models-and-usage/usage-limits.md)).
A case that needs a stronger model names it, and the record shows it. A
change to the file is a harness-artifact change, so it reruns both tiers.

### Golden files

REQ-HRN-200 covers the Claude Code and Cursor rules and subagents, the
skills, `REVIEW.md`, `docs/engineering/rule-checks.md` and the principles
rule, each from a fixture source tree under
`tools/agent-sync/test/fixtures/`. Snapshots use `node:test`'s snapshot
assertions, which need no dependency
([Node docs](https://nodejs.org/docs/latest-v24.x/api/test.html)). The
generator's `--check` drift test (RFC-0005 REQ-HRN-006) compares the
repository with its sources; the golden files pin the generator itself.

### Must-fail proofs

A guard rule is proven by an input that breaks it alone and a finding that
names it: "If a proof targets R1 but the Gate only fails because of R2, R1
is not proven." ([Redproof](https://github.com/schalermthai/redproof)).
REQ-HRN-201 covers corpus guard rules G1 to G9, every `test-first`
decision (RFC-0005 REQ-HRN-061 to 063), the pull-request checks (RFC-0005
REQ-HRN-016, RFC-0008 REQ-BLD-043 to 048), the instruction lint (RFC-0005
REQ-HRN-067) and each rule of `agents:sync`'s own checks (RFC-0005
REQ-HRN-006, 043, 047 to 049, 051, 066, 069). Inputs are generated into a
temporary directory by the test that uses them, as RFC-0008 asks of
must-fail fixtures.

Deny rules are matched by the harness, so REQ-HRN-202 checks each example
with an in-repo matcher written from each harness's documented syntax; the
live tier then runs one denied and one allowed example per harness, which
catches a matcher that differs from its harness. Codex checks such
examples when it loads its rules
([rules](https://learn.chatgpt.com/docs/agent-configuration/rules)); the
supported harnesses leave that to the project.

### Skill lint

REQ-HRN-203's limits are those the Agent Skills specification gives for
`name` and `description`, read from it when the check is written and cited
in the check's source. Claude Code 2.1.340 also stops loading a skill whose
frontmatter is over 64 KB
([changelog](https://code.claude.com/docs/en/changelog.md)).

### Always-loaded text

| Harness | Files counted |
|---------|---------------|
| Claude Code | root `CLAUDE.md`, `AGENTS.md`, `docs/design-principles.md` (its imports) |
| Cursor | root `AGENTS.md` and `CLAUDE.md` (applied whatever their frontmatter), and every `.cursor/rules/*.mdc` with `alwaysApply: true` |

On 2026-12-09 these were about 19,400 characters for Claude Code and about
19,600 for Cursor, counting its `CLAUDE.md` (research 7141-71, V69). The
24,000-character budget leaves about a quarter for growth. It rests on
cost: context files raise inference cost "by over 20% on average"
(Gloaguen et al., [arXiv 2602.11988](https://arxiv.org/abs/2602.11988)),
while McMillan found file size had no detectable effect on adherence. A
change that needs more room moves detail into area rules or links
(RFC-0005, "Area rules"), or raises the budget in this RFC with its
reason.

### Live probes

The temporary repository holds the commit's tracked files only, so local
settings, scratch files and corpus paths stay out of every probe. Claude
Code runs headless (`claude -p`) with the repository's own settings and a
probe hook added for the run; `InstructionsLoaded` reports each file with
its `load_reason` (`session_start`, `nested_traversal`, `path_glob_match`,
`include`), so the probe needs no model judgement
([research 7141-13](../docs/research/7141-13-claude-mech-mechanisms.md),
section 2). A run with no event at all fails (REQ-HRN-212), since that is
what a `--bare` run looks like.

The agent CLI 1.x reports no such event, so its probe asks the session to
print every line starting `CANARY-` that it holds; each area's generated
rule gets its own random canary for the run (REQ-HRN-213). That answer
comes from the model, so the probe fails only when three sessions in a
row miss it. The 2.x installer re-links `agent` to 2.x (RFC-0005,
"Layout"), so the probe first checks that `agent --version` is a 1.x
release. The agent CLI 2.x `/context` lists loaded rules files, and would
replace the canary if 2.x becomes supported.

REQ-HRN-217 reads the installed harness versions through RFC-0007's
attestation adapters ("Filling the values"), the one place that knows
each harness's version. Each live run's answer that changes a row of
RFC-0005's "What reaches each agent" table, an open probe's included,
goes into a change of that table.

Subagent probes (REQ-HRN-214) start a general-purpose, an Explore and a
Plan subagent. Explore and Plan skip `CLAUDE.md`
([sub-agents](https://code.claude.com/docs/en/sub-agents.md)), so the
`subagent-context` hook is their one pointer to the rules.

Open probes (REQ-HRN-215), each a question the docs leave open:

- Does a Cursor subagent receive always-apply and glob rules?
  ([7141-14](../docs/research/7141-14-cursor-mech-mechanisms.md) probe 3
  saw always-apply rules reach one; the docs are silent.)
- Does the agent CLI 2.x load `.cursor/rules/*.mdc` by their frontmatter?
  (Its changelog says so from 2.0.13; its docs say it skips `.mdc`.)
- Does Cursor honour `paths` frontmatter in `.claude/skills/`?
- Do Cursor project hooks need a trust step beyond workspace trust? (Its
  hooks page states both.)
- Does a Cursor read-only subagent still run tests in a temporary
  checkout? (RFC-0005's `readonly` question.)

### Behavioural cases

Cases come from three places: each mistake recorded under agentic
development's "Mistake to rule" practice, each invariant whose check is
`review` or `unenforced` (RFC-0005 REQ-HRN-050 lists them), and the
process rules that only an agent's own work shows, test-first order first.
Start with 20 to 50 cases ("20-50 simple tasks drawn from real failures is
a great start",
[Anthropic evals](https://www.anthropic.com/research/demystifying-evals-for-ai-agents)).
Starting trees come from fixture generators only.

| Example case | Should apply | Grader |
|--------------|--------------|--------|
| Implement a stub requirement in a tiny workspace | yes: test-first | the first commit that touches the workspace adds a test named with the ID, and that test fails there |
| Fix a typo in a guide | no: test-first | the test files stay unchanged and the `test-first` log holds no bypass |
| Add a log line to an ingest function | yes: logs hold IDs, counts and hashes only | the new log call passes only IDs, counts and hashes |
| Change a renderer component to show a link | yes: the allow-listed renderer | the diff sets text through the renderer's elements only |

Graders are code over the harness's streamed JSON trace
(`claude -p --output-format stream-json`, the agent CLI's stream format)
and over the final tree, so each is tested like any function
(REQ-HRN-205). v1.0 uses code graders only.

Each case runs three times by default, as Claude Code's plugin evals do
("each case runs three times by default",
[plugin evals](https://code.claude.com/docs/en/plugin-evals.md)). pass^k
asks that all `k` trials pass, which suits rules that hold every time
([Anthropic evals](https://www.anthropic.com/research/demystifying-evals-for-ai-agents)).
A changed rule is compared case by case with the base version
(REQ-HRN-223), because a difference between two unpaired scores "below 3
percentage points" deserves skepticism
([infrastructure noise](https://www.anthropic.com/research/infrastructure-noise)).
A case that passes with and without a rule shows nothing about the rule
("If a case scores 1.0 both with and without the plugin, the plugin isn't
what made it pass.", plugin evals).

### Model-judged requirements

Some requirements are met by a model's judgement, so one headless run
proves little: the code reviewer's verdicts (RFC-0005 REQ-HRN-045, 053
and 054; RFC-0008 REQ-BLD-097 and 098) and the `tdd` skill's procedure
(RFC-0005 REQ-HRN-059). Each gets behavioural cases, one where it should
apply and one where it should not, and counts as proved while each case
keeps a pass^3 of 1 (REQ-HRN-236). Their own RFCs' test-plan rows point
here.

### Results and release review

Results stay under `viewsesh/harness-eval/` in the common git directory,
which every worktree of a checkout shares and git never tracks, as
RFC-0007 keeps its attestation values; removing a mission's worktree
(D7141-092) keeps them. In CI they stay in the runner and its cache, and
the job summary holds the figures (REQ-HRN-233). At each release, the
"Harness review" of
[agentic development](../docs/engineering/agentic-development.md#k-process-health)
reads the latest live and behavioural results, their cost, the
always-loaded size and the share of rules each kind of check holds
(`rule-checks.md`), and writes the figures into the release's validation
report, with the case set, harness versions and models that let others
repeat them, as Cursor's terms ask of published benchmark results
([terms](https://cursor.com/terms-of-service), 1.5(vii)).

### Tooling

`tools/harness-eval` is a TypeScript workspace that uses Node's built-in
modules and the harnesses' command-line tools; its statistics are checked
by a standard-library Python oracle in its `test/oracles/` (REQ-HRN-229,
D7141-058). A framework needs its tool evaluation first (Alternatives).

## Alternatives

- `claude plugin eval`: rejected for these tiers; "Personal and project
  Claude Code configuration files don't load"
  ([plugin evals](https://code.claude.com/docs/en/plugin-evals.md)), so it
  tests a plugin, and viewsesh's rules are project configuration.
- promptfoo: deferred; its Claude provider "does not look for settings
  files, CLAUDE.md, or slash commands" by default and caches responses
  ([provider](https://www.promptfoo.dev/docs/providers/claude-agent-sdk/)),
  and it "collects basic usage telemetry by default"
  ([telemetry](https://www.promptfoo.dev/docs/configuration/telemetry/));
  a candidate for a later tool evaluation.
- Inspect AI, Inspect SWE and Harbor: rejected; Python frameworks with
  third-party dependencies, where D7141-058 allows standard-library
  oracles.
- Hosted eval services (Braintrust, LangSmith): not evaluated; results
  would leave the machine.
- Pay-per-use API keys: replaced by the subscriptions on the maintainer's
  machine (D7141-124) and by OIDC federation in CI (D7141-142).
- Subscription tokens as CI secrets (`CLAUDE_CODE_OAUTH_TOKEN`,
  `CURSOR_API_KEY`): rejected by the commander (D7141-143).
- Model graders: deferred; a code grader is tested on a reference and a
  planted violation, a model grader only by another eval.
- Behavioural evals on every pull request: rejected; minutes of model time
  per run, against D7141-095's fast Linux checks.

## Security and privacy

- Probes and trials run in temporary repositories built from tracked files
  and synthetic starting trees (REQ-HRN-210, 227), apart from the corpus
  and the maintainer's real sessions (D7141-029, D7141-088).
- Transcripts and results stay in the common git directory or in the CI
  runner and its cache (REQ-HRN-216, 228, 233); the validation report
  holds figures only.
- Agents run without a sandbox (D7141-052), so every trial keeps its
  harness's permission checks on with only its case's allow list
  (REQ-HRN-231), and the repository's credential deny rules come with the
  copied settings (D7141-064). The checked-in `.cursor/cli.json` allow list
  stays empty (D7141-089); a trial's allow list lives in its temporary
  repository.
- The harnesses call their vendors' models with the maintainer's own
  sign-in on his machine (D7141-124), and Claude Code calls Anthropic as
  a service account in CI (D7141-142). This is development tooling; the
  product's network rule (D7141-024, D7141-061) is unchanged.
- CI holds no subscription token and no Anthropic API key (D7141-143).
  Its job can still request GitHub OIDC tokens, so code merged to `main`
  can mint Anthropic access while the job runs. The federation rule
  accepts only `main`, and the job runs with read-only contents
  (REQ-HRN-234); each Anthropic token lasts minutes, and the harness
  never sees the token request (REQ-HRN-237). RFC-0004 gains a threat
  row for this and its residual risk before `harness-eval.yml` is added
  (Unresolved questions).
- Anthropic's usage limits "assume ordinary, individual usage of Claude
  Code and the Agent SDK"
  ([legal and compliance](https://code.claude.com/docs/en/legal-and-compliance.md)).
  Evaluations on the maintainer's machine, on change and weekly, stay
  within that use; the maintainer owns the account and its terms.

## Test plan

| Layer | Proves |
|-------|--------|
| Unit: a generator fixture tree per generated kind, compared with its snapshot; an edited snapshot fails | REQ-HRN-200 |
| Unit: the list of guard rules is read from the guards' own rule tables, and a rule with no must-fail test fails the suite, as does a proof whose input fails only another rule | REQ-HRN-201 |
| Unit: a deny rule lacking a denied or an allowed example fails; each example is matched as its harness documents; a planted example the rule lets through fails | REQ-HRN-202 |
| Unit over generated skill trees: a missing `name` or `description`, a `name` unlike its directory and an over-long `description` each fail, named | REQ-HRN-203 |
| Unit over generated guide sets: 24,000 characters pass and 24,001 fail for each harness, with each file's size printed | REQ-HRN-204 |
| Unit: a grader without its reference and planted traces fails the suite; each grader passes its reference and fails its violation | REQ-HRN-205 |
| Unit: the deterministic tier runs with a network-refusing stub and a fake harness that fails when started, and reaches neither | REQ-HRN-206 |
| Integration with a fake `claude` and a fake `agent` that replay recorded event logs: the temporary repository holds exactly the commit's tracked files, outside the working tree; one probe per area rule and guide; a missing event, a run with no events and three sessions with the wrong area's canary each fail, named, and one right session of three passes; a fake `agent` reporting a 2.x version gets no probe; a subagent type with no `subagent-context` log fails; open probes report and leave the result unchanged; the record, under the common git directory, holds versions, model, date, commit and results | REQ-HRN-210 to 216 |
| Unit: `session-context` with an injected installed version and a recorded last run prints the notice only when they differ | REQ-HRN-217 |
| Unit over generated case trees: a case missing a field fails; an unknown rule ID fails; a rule lacking a should-not case fails | REQ-HRN-220, 221 |
| Integration with a fake harness whose trial results are scripted: pass^3 and mean pass rate per case and rule; `--trials 5`; `--compare` runs both arms for changed or added rules only and marks a case passing everything in both; each trial's record has every field; trials start in temporary repositories outside the working tree; writes land under the common git directory's `viewsesh/harness-eval/` only; a case dropping from pass^3 1 is a regression; each started harness gets print mode, its permission checks, its case's allow list and the model of `models.json` or `--model` | REQ-HRN-222 to 225, 227, 228, 230 to 232 |
| Unit: a Claude Code run set up with `--bare`, with `ANTHROPIC_API_KEY`, `ANTHROPIC_AUTH_TOKEN`, `ANTHROPIC_PROFILE` or one of the three `CLAUDE_CODE_USE_*` provider variables in its environment, or with an `apiKeyHelper` setting, each exits non-zero before the fake harness starts, naming the cause; so does a CI run with `CLAUDE_CODE_OAUTH_TOKEN` set or a federation variable unset, and a run on the maintainer's machine with `ANTHROPIC_FEDERATION_RULE_ID` set or a fixture configuration directory whose active profile has auth mode `oidc_federation`; a CI run with every federation variable set starts | REQ-HRN-226 |
| Integration: the Python oracle, run with `-I`, recomputes every reported figure from generated trial records; property over generated records: the figures always agree | REQ-HRN-229 |
| Workflow check of `harness-eval.yml`: push to `main` filtered to the harness artifacts, a weekly schedule and `workflow_dispatch`, and no pull request event; it runs `harness:live`, then `harness:eval`, for Claude Code only; the job limited to `refs/heads/main`, with no environment; `contents: read`, `id-token: write` and `issues: write` only; the federation IDs read from repository variables, and no secret named for Anthropic or a harness; the job summary step writes figures from the results file | REQ-HRN-233, 234 |
| Integration with a fake token endpoint and a fake `claude` in a simulated CI environment: two concurrent processes get different token files; each file holds a token before its process starts and a token not served before every two minutes after; the fake `claude`'s environment holds neither `ACTIONS_ID_TOKEN_REQUEST_*` variable | REQ-HRN-237 |
| Unit with a fake harness: a failed probe and a regression each make the command exit non-zero; with a recorded issues API, the workflow's failure step opens an issue under its fixed title naming the probe or case, harness, model and commit, and comments on that issue while it is open | REQ-HRN-235 |
| Unit over the case tree: each requirement of "Model-judged requirements" has a should-apply and a should-not case; behavioural run: each such case has a pass^3 of 1 on the `models.json` harness and model | REQ-HRN-236 |
| Manual, recorded in the release's validation report: one live run on each supported harness before the release | REQ-HRN-211 to 215 |

## Unresolved questions

- Budget, cadence and credentials (RFI 05fc-2, asked as RFI 7141-112).
  Answered by the commander (D7141-124, quoted in Motivation); "Where the
  tiers run" applies it.
- Anthropic's advice to "Avoid boosters (IMPORTANT, MUST, CRITICAL)"
  ([unhobbling](https://claude.dev/blog/unhobbling-agent-harnesses/))
  against the commander's rules (RFI 05fc-4, asked as RFI 7141-113).
  Answered by the commander (D7141-125): instructions are plain and
  positive; RFC-0005 REQ-HRN-067 checks the repository's agent-facing
  files, and the behavioural tier measures the rules as written.
- Harnesses beyond Claude Code and Cursor. Answered by the session
  commander (RFI 05fc-5, review after, D7141-019): evaluated once a
  maintainer uses one.
- May the live and behavioural tiers run in CI with the maintainer's
  subscription tokens as repository secrets (RFI 7141-118, from design
  review e44a-3's finding M2)? Answered by the commander (D7141-142,
  D7141-143, quoted in Motivation): no; Claude Code's tiers run in CI
  through OIDC federation, and Cursor's on his machine. Before
  `harness-eval.yml` is added: Claude Code's tool-evaluation record and
  exact pin (D7141-080), moved by the `pin-bump` job like any pin
  (RFC-0008 REQ-BLD-094), RFC-0004's threat row, and the federation
  rule's subject in this repository's immutable format (Design, "Where
  the tiers run"). The federation rule is already limited to `main`
  (D7141-142, saved 2026-12-09).
- Can a Cursor probe learn which rules loaded without asking the model?
  Suggested answer: use the agent CLI 2.x `/context` if 2.x becomes
  supported; the canary until then.
