# RFC-0014: Harness evaluation

- Status: Accepted (2026-12-12, D717a-010)
- Created: 2026-12-09
- Authors: mission 7141-73-harness-rfcs for session commander 7141 (Claude
  Code), for the maintainer
- Supersedes:
- Superseded by:

Versions:

- v1.9 (2026-12-15, mission 2882, review after)
  distinguishes empty tiers from passing evaluations
  under REQ-HRN-310 (D2882-024). Earlier rows retain their IDs.

- v1.8 (2026-12-13, mission 65ce-10-5-rfc14-v1-8 of mission
  65ce-10-harness-local-fixes; by pull request, D7141-056): applies the
  session commander's ruling on RFI 65ce-10-A (review after), with no
  requirement changed. "Actions" adds the row "The status writer rejects a
  run or finding" (REQ-HRN-241; fix the producer in a fix-forward pull
  request; session commander; 7 days), and the paragraph after the issue
  titles lists the rejection among the outcomes that open no issue.
  "Results and release review" describes the writer's rejection line and
  the rows it keeps, behaviour of pull request #149. "Live probes" and
  "Local scheduled run" step 4 say that harness-eval reads
  `<bin> --version` and keeps its version token, because RFC-0007's
  attestation adapters read the running session's environment (pull
  request #149). The `EnvironmentVariables` row of "Local scheduled run"
  names `/usr/bin`, `/bin`, `/usr/sbin` and `/sbin` (pull request #146).
  Step 4 names what an unreadable installed version does, the Test plan
  rows of REQ-HRN-239 to 241 name what pull requests #146 and #149 test,
  and "Results and release review" counts the rejection line's fixed text
  among what issue bodies hold (doc review 65ce-10-6, compliance
  65ce-10-7). "Always-loaded text" names pull request #140 where it said
  "this pull request", "Changes other documents need" moves v1.7 to
  "Already on `main`", and each table's separator row gains the spaces
  markdownlint's MD060 asks for.
- v1.7 (2026-12-13, mission 65ce-4-budgets-and-decisions; by pull request,
  D7141-056): supersedes REQ-HRN-204 with REQ-HRN-152, which raises the
  deterministic tier's always-loaded budget for Claude Code, Cursor and
  Antigravity from 24,000 to 36,000 characters under D65ce-011 (review
  after), in step with RFC-0005 v1.15's REQ-HRN-289, which supersedes
  REQ-HRN-275. Updates Motivation (D65ce-011), Requirements (headroom `153`
  to `169`; the citations of REQ-HRN-010 and 256, read as REQ-HRN-290 and
  291), "Actions" (the "Always-loaded text over budget" row cites
  REQ-HRN-152 and RFC-0005 REQ-HRN-289), "Must-fail proofs" (RFC-0005
  v1.15's 289 in place of 275), Design "Always-loaded text" (the `e3a9fdb`
  counts, the 36,000-character budget and D65ce-011's cost trade-off,
  earlier counts kept as history), "Live probes" and "Changes other
  documents need" (RFC-0005 REQ-HRN-291's profile list and REQ-HRN-290's
  15,000 characters of `session-context` output, superseding REQ-HRN-256
  and REQ-HRN-010's 10,000; v1.7's own changes listed, v1.6 moved to
  pull request #96 on `main`, and the `docs/features.json` item for
  REQ-HRN-150 and 151 dropped, as both are on `main`), and the Test plan
  (REQ-HRN-152: 36,000 characters pass, 36,001 fail). Antigravity's
  24,000-byte per-file truncation (RFC-0005 REQ-HRN-276) stays, since the
  harness imposes it.
- v1.6 (2026-12-13, mission 717a-26-unified-rfc-amendments-and-decisions; by
  pull request, D7141-056): allocates REQ-HRN-150 (Plan B contingency: setting
  repository variable `HARNESS_EVAL_CI_ENABLED=false` skips `harness-eval`
  OIDC runs while keeping `harness-status` active and shifting Claude Code
  live/behavioural tiers to local Mac `launchd` `harness:scheduled`,
  D717a-017) and REQ-HRN-151 (`pins.yml` 60-day schedule monitoring in
  `status.json` and `session-context` >48h overdue alert with owner
  `session commander`, 7-day deadline and recovery commands, D7141-152,
  D717a-003, D40ff-008); updates "Schedules", "Unresolved questions" (fixing
  Actions ownership to Dependabot RFC-0008 REQ-BLD-129 and gate REQ-BLD-131,
  D717a-013), and Test plan (research
  [717a-5](../docs/research/717a-5-age-gated-dep-updates.md)). Doc review
  4dfd-11-docrev-rfc14 (no requirement changed): updates Requirements headroom
  (`152` to `169`), adds `D717a-013`/`D717a-017` to Motivation and
  `REQ-HRN-150`/`151` to "Actions", aligns the `pins.yml` schedule bullet and
  `REQ-HRN-150` Test plan wording, and updates "Changes other documents need"
  for v1.5 on `main`, v1.6 and `docs/features.json`.
- v1.5 (2026-12-12, mission 717a-17-accept-rfcs): accepted under
  D7141-071 (D717a-010, review after) after round-1 and round-2 (`ba50-4`,
  D7141-086 cap) and v1.3 (`2b3f-1-desrev-agy`) design reviews; all
  requirements are now frozen (D7141-041). Doc review 39bc-2-docrev-rfcs-b:
  replaced the duplicated RFI 7141-112 sentence with a link to
  `docs/decisions.md` (`REQ-HRN-014`) and updated "Changes other documents
  need" and "Unresolved questions" for v1.4 on `main` (PR #71) and v1.5
  acceptance (no requirement changed).
- v1.4 (2026-12-12, mission 717a-2-decisions-allow-rules, delegate
  104d-3-rfc5-rfc4-rfc14): updates Proposed REQ-HRN-202, "Must-fail proofs"
  and Test plan so deterministic permission-example checks cover both
  credential-read denies (RFC-0004 REQ-SEC-155, REQ-SEC-164) and checked-in
  `permissions.allow` rules in `.claude/settings.json` and `.cursor/cli.json`
  (RFC-0005 REQ-HRN-282, D717a-002, D717a-003, D717a-004, D40ff-008;
  Antigravity follows the allow intent without a checked-in allow file under
  turbo mode); updates "Security and privacy" for the D7141-089 amendment
  while keeping behavioural trials' temporary-repository `permissions.allow`
  overrides free of `gh`, `git push` and network commands (REQ-HRN-231);
  updates LaunchAgent installation prose across Summary, Schedules, "Local
  scheduled run", Actions, "Security and privacy" and "Unresolved questions"
  for D717a-007 (agents or the maintainer may install and load the generated
  plist into `~/Library/LaunchAgents/` once `harness:scheduled` ships,
  keeping REQ-HRN-240's `--print-launchd` read-only); applies D717a-003
  cross-harness parity and updates "Changes other documents need" for
  RFC-0005 v1.10, RFC-0004 v1.22, RFC-0008 v1.20, RFC-0010 v1.8 and
  `credential-deny-rules.md` v1.6. Doc review 104d-13-docrev-rfc14: aligned
  reserved ID ranges and "Changes other documents need" with `main` (PR #60,
  PR #65), updated "Always-loaded text" counts for principles v1.37,
  separated `tools/repo-check` permission checks (REQ-HRN-282, REQ-BLD-116)
  from `agents:sync` checks in "Must-fail proofs", clarified Claude Code's
  Agent tool bullet, removed the lone em-dash in "Local scheduled run" and
  refilled a ragged bullet in Alternatives (no requirement changed).
- v1.3 (2026-12-11, mission 40ff-12-rfc5-4-14-agy): adds Antigravity
  (`agy -p --settings '{...}' --output-format stream-json`, D40ff-001;
  research [40ff-1](../docs/research/40ff-1-agy-mech-mechanisms.md)) to
  the deterministic, live-loading and behavioural evaluation tiers,
  running locally on the maintainer's machine on his personal subscription
  (keeping harness tokens out of CI per D7141-143), stripping inherited
  `ANTIGRAVITY_*`/`AGY_*` environment variables and setting
  `AGY_CLI_DISABLE_AUTO_UPDATE=true` (REQ-HRN-225), with REQ-HRN-226 auth
  guards against `modelProvider: "gemini"`, `AGY_ADC_AUTH` and
  `userSettings.enableAdc`. Adds new REQ-HRN-209 (Antigravity live-loading
  rule and `SessionStart` hook probes, strictly within RFC-0014's
  `REQ-HRN-200` to `249` range) and updates Proposed requirements
  REQ-HRN-202, 204, 207, 217, 224 to 226, 231, 235, 241, 246 and 248 plus
  Design "Local scheduled run" for Antigravity, always-loaded over-budget
  actions (D40ff-005) and actionable failure conditions (D40ff-008).
  Applies e26a-1-docrev-rfc14's two follow-ups: lists the three GitHub
  Actions tool-evaluation records (`actions/cache`,
  `actions/upload-artifact`, `actions/download-artifact`; D7141-080)
  beside Claude Code's record in "Where the tiers run" and "Unresolved
  questions", and extends "Must-fail proofs" to RFC-0005 v1.7's
  `agents:sync` checks (REQ-HRN-251, 252, 254, 259, 260, 262, 265) plus
  RFC-0005 v1.9's new Antigravity, always-loaded and compliance checks
  (REQ-HRN-274 to 276, 278, 280 and RFC-0004 REQ-SEC-164). Updates
  "Always-loaded text" counts at `729857b` (after principles v1.36) and
  adds matching Test plan rows. Design review 2b3f-1-desrev-agy round 1
  (accept after fixes) applied: focused REQ-HRN-209 on Antigravity
  rule/`SessionStart` live probes (with canaries in `AGENTS.md`,
  `always_on` and `model_decision` `description`), added Antigravity
  profile probing via a temporary `PreToolUse` `read_file` hook /
  `transcriptPath` to REQ-HRN-246, added `Harness evaluation: auth or
  runner error (<harness>)` to "Actions" (issue titles), moved
  `AGY_CLI_DISABLE_AUTO_UPDATE=true` and environment-variable stripping to
  REQ-HRN-225, updated REQ-HRN-202, 241 and Test plan, and dropped the
  duplicate RFC-0004 bullet from "Changes other documents need".
- v1.2 (2026-12-10, mission ba50-2-rfc14-actions of orchestrator
  7141-81-context-evals): the commander's order of 2026-12-10 that every
  harness evaluation be actionable and scheduled, so that none goes
  unused (D7141-152). Each evaluation has a schedule and the mechanism
  that runs it ("Schedules"): Claude Code's live and behavioural tiers in
  CI, the agent CLI's on the maintainer's Mac through `harness:scheduled`,
  which a launchd LaunchAgent he installs checks daily ("Local scheduled
  run"). Each outcome has a predetermined action, an owner and a deadline
  ("Actions"), carried by an outcome issue (new REQ-HRN-238). A status
  issue, an overdue check and a harness review issue every 4 weeks keep
  the results read (REQ-HRN-241, 242, 249), and `session-context` reports
  open and overdue actions offline from `status.json` (REQ-HRN-243, 244).
  Also new: `harness:scheduled` and its plist (REQ-HRN-239, 240), live
  probes of RFC-0005's context profiles in both harnesses (REQ-HRN-245,
  246), the adherence-target outcome (REQ-HRN-247) and the cost-spike
  outcome (REQ-HRN-248). Changed in place, as this RFC is Proposed:
  REQ-HRN-213 gates the agent CLI probes on a line probe that tells 1.x
  from 2.x by what loads, since `agent --version` prints a date
  ([research 7141-80](../docs/research/7141-80-cursor-context.md));
  REQ-HRN-220 adds each targeted rule's adherence target; REQ-HRN-234
  binds the `harness-eval` job, with the permissions of B3 below;
  REQ-HRN-235 keeps the non-zero exit and leaves the issue to REQ-HRN-238.
  "Always-loaded text" gives the figures at `60efe56`, within budget
  since RFC-0005 v1.7, and earlier counts (`a71d4b8`, `ce3e010`); "Live
  probes" asks for canaries in 7141-80's wording. Sources read 2026-12-10:
  GitHub's "Events that trigger workflows" (`schedule`) and Apple's
  "Scheduling Timed Jobs" in the browser, and `man launchd.plist` and
  `man launchctl` on macOS 27. Then, on orchestrator 7141-81's word,
  with `main` merged in: RFC-0004's T26 is cited where v1.1 called the
  threat row future work, and the federation rule's subject as saved in
  the immutable form on 2026-12-10 (RFC-0008 v1.14), so the `harness-eval`
  job waits for Claude Code's record and pin alone; REQ-HRN-214 cites
  RFC-0005's REQ-HRN-255, which supersedes REQ-HRN-055; REQ-HRN-245 and
  246 and "Live probes" follow RFC-0005 v1.7's "Context profiles" (five
  layers, placeholders resolved to fixture files, REQ-HRN-253, 255 to
  257), with a new open probe for Cursor's `sessionStart` output; the
  gate-decision action sets `agents/gate-modes.json` as RFC-0005 v1.7
  does.
  - Design review ba50-4, round 1 (accept after fixes), applied:
    - B1: a file counts as read in full when its Read calls together
      cover every line before the agent's first Write, Edit or final
      result (REQ-HRN-245).
    - B2: each profile's launch and fixture task ("Live probes");
      delegate evidence by `agent_id`; open probe for Cursor's headless
      subagents.
    - B3: the `harness-eval` job holds `contents: read` and
      `id-token: write` only, with `persist-credentials: false`, and
      uploads its figures as an artifact; the `harness-status` job,
      which runs no harness, writes the issues (REQ-HRN-234, 238, 241,
      242).
    - B4: `npm run harness:status` on any OS, named by `session-context`
      when `status.json` is absent or stale (REQ-HRN-243, 244); the
      session commander's RFI line for RFC-0005.
    - B5: a stale `scheduled.lock` is taken over.
    - B6: new REQ-HRN-218 (a changed rule worse than its base) and the
      platform-failure row (RFC-0008 REQ-BLD-095).
    - B7: new REQ-HRN-219, the line probe.
    - B8: "Harness artifacts" adds the files RFC-0005 v1.7 has agents
      read.
    - Non-blocking: rows for the 2.x line and for open probes that
      error; the review issue also after a model change and at a
      release, and only while none is open (REQ-HRN-249); one status
      comment per writer; the Node path check; `--print-launchd` on
      every OS (REQ-HRN-240); Claude Code's Mac fallback resumes;
      RFC-0004 T14; new REQ-HRN-207 (deny examples in the live tier);
      REQ-HRN-246's one-session pass rule; "second miss" defined.
    - D7141-152 quoted as recorded; RFC-0005's REQ-HRN-266 cited in
      place of 054.
  - Then mission ba50-7-rfc14-fix, which took the pull request over:
    the commander's answer to RFI 7141-132 (D7141-155, recorded by
    mission 7141-83) shows costs in the status issue and the job summary
    as the run's total and its mean per trial, per harness and model
    (REQ-HRN-233, 241); the session commander's ruling (review after)
    answers the LaunchAgent's time: 10:17 local, changed with `--at`,
    the maintainer installing the plist himself. With `main` merged in
    after RFC-0005 v1.7 (`a71d4b8`): "Always-loaded text" recounted with
    Python's `len()`, 23,273 characters for Claude Code and 23,505 for
    Cursor, both within budget; every RFC-0005 ID this RFC cites checked
    against v1.7; "Changes other documents need" records v1.7 as merged.
    On 7141-81's word, the names RFC-0008 v1.16 (pull request #48)
    gives, so both RFCs use one set, with no requirement's meaning
    changed: `npm run harness:status -- --issues` for the
    `harness-status` job, `-- --release <tag>` for `release.yml`'s
    `harness-review` job ("Where the tiers run", REQ-HRN-249, "Results
    and release review"), and `gates.yml`'s `gate-review` job, weekly at
    Monday 06:17 UTC ("Schedules").
  - Design review ba50-4, round 2 (accept after fixes), applied: R2-B1,
    REQ-HRN-207's denied call aims at a path that holds no secret and is
    judged by the permission-denial record ("Must-fail proofs"); R2-B2,
    new REQ-HRN-208, the release's harness review issue; non-blocking:
    `harness:status -- --issues` parses the artifact against its schema,
    the lock's time is rewritten hourly, the Agent tool is admitted to
    delegate and reviewer probes, `agent_id` on `InstructionsLoaded` is
    checked by the first live run, and the RFC-0005 line also runs
    `harness:status`. "No switch to hide them" is marked as the session
    commander's reading of D7141-155, review after.
  - Mission 40ff-4-pr45 (after merging `origin/main` through pull
    request #48, `a31b6dd`, which brings in RFC-0008 v1.16, #53 at
    `60efe56`, RFC-0012 v1.17 from #42 at `964330e`, and D7141-153 to
    162 plus principles v1.34 from #50 at `e1bb7e0`): recounted
    "Always-loaded text" with Python's `len()` (23,753 characters for
    Claude Code and 23,985 for Cursor, 247 and 15 under REQ-HRN-204's
    24,000), and updated the pull request #48 reference to RFC-0008 v1.16
    (renumbered after pull request #50 landed v1.15 on `main`). Doc review
    e26a-1-docrev-rfc14: updated "Changes other documents need" for
    RFC-0008 v1.16 on `main`, RFC-0004's Accepted status and
    `docs/features.json`'s full requirement range; updated RFC-0012's
    character count (209,728) and added RFC-0007 and RFC-0012 links;
    tightened D7141-152's summary and corrected RFI 7141-132's question
    and D7141-140 citations; cut one repeated sentence and wrapped one
    source link (no requirement changed).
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
rules, hooks, skills, saved prompts, permission rules) are tested in three
tiers. A deterministic tier runs in `npm run check` on every pull request,
offline: golden files, a must-fail proof per guard rule, permission-rule
examples, skill lint and a size budget for the text every session loads. A
live-loading tier runs real headless Claude Code, agent CLI and Antigravity
(`agy -p`) sessions in a throwaway repository and checks which instructions
and hooks loaded for which file. A behavioural tier runs scripted tasks
several times per harness and model, grades them by code, and compares each
changed rule with its previous version. The live and behavioural tiers run
each harness's command-line tool in print mode on the maintainer's machine
and subscriptions, with the most cost-efficient model that serves the case,
after every change to a harness artifact and weekly (D7141-124, D40ff-001).
Claude Code's also run in CI, signed in through GitHub OIDC workload
identity federation, since CI holds no subscription token (D7141-142,
D7141-143).

Every evaluation runs on a schedule, and each of its outcomes has a
predetermined action, an owner and a deadline (D7141-152, D40ff-008). CI
runs Claude Code's tiers; a LaunchAgent installed on the maintainer's Mac
(by the maintainer or an agent once `harness:scheduled` ships, D717a-007)
checks each day whether the agent CLI's and Antigravity's are due. Results
reach a status issue, an outcome issue per finding, a harness review every
4 weeks and, offline, the start of each agent session. Live probes also
check that each kind of agent, by RFC-0005's context profiles, loads and
reads what its profile says.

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

- RFI 7141-112 ([D7141-124](../docs/decisions.md)): "112) budget is
  unlimited." Evaluations run through each harness CLI's `-p` mode on the
  maintainer's subscriptions, using more cost-efficient models, on change
  and weekly.
- RFI 7141-113: "113)agreed booster words need to be removed.  negations
  should also not be included (all of the NOT stuff doesnt help) these are
  decissions and design principles" (D7141-125; RFC-0005 REQ-HRN-067
  checks it).
- RFIs 7141-118 and 7141-119: "118) no, going with oidc 119) yes": no
  harness subscription token as a CI secret, and CI reaches Anthropic
  through OIDC federation limited to `main` or one environment
  (D7141-142, D7141-143).

The commander then ordered, on 2026-12-10: "All of these harness
artifacts, again, have to be evaluated and the evals have to be
actionable predetermined action needs to be scheduled so that they go
unused.  which RFCs define eval work and their actions/impact? do they
need to be expanded?" The session commander reads "so that they go
unused" as "so that none goes unused" (review after), recorded as
D7141-152. v1.1 named when the tiers run but no mechanism that runs them
on the maintainer's machine; a failed probe or a regression led to "a
fix-forward change" with no owner or deadline; and the harness review
read the results only at a release. Research
[7141-80](../docs/research/7141-80-cursor-context.md) then found the
always-loaded text over its budget and REQ-HRN-213's 1.x gate unreadable
from the agent CLI's version string.

Decisions this follows ([decision log](../docs/decisions.md)):

- D7141-019, D7141-140 and D40ff-001: the supported and evaluated harnesses
  are Claude Code, Cursor (agent CLI 1.x) and Antigravity (`agy` CLI
  1.5.28+, running locally on the maintainer's machine while keeping tokens
  out of CI per D7141-143).
- D40ff-005 and D40ff-008: RFCs define the always-loaded context set and
  over-budget remediation actions, and every failure condition specifies
  the action when triggered.
- D717a-002, D717a-003 and D717a-004: checked-in `.claude/settings.json`
  and `.cursor/cli.json` hold explicit `permissions.allow` rules alongside
  credential denies (amending D7141-089; RFC-0005 REQ-HRN-282), Antigravity
  shares the allow intent under turbo mode with cross-harness parity, and
  REQ-HRN-202 checks both while REQ-HRN-231 keeps trials scoped.
- D717a-007: agents or the maintainer may install and load the generated
  macOS `launchd` user LaunchAgent plist into `~/Library/LaunchAgents/`
  once `harness:scheduled` ships, while `--print-launchd` stays read-only
  (REQ-HRN-240).
- D7141-020: harness code is product-grade, tested first.
- D7141-029 and D7141-088: record text stays out of tracked files; real
  sessions stay local.
- D7141-052: agents run without a sandbox.
- D7141-058 and D7141-083: TypeScript, with standard-library Python
  oracles.
- D7141-080: each tool CI installs has its tool-evaluation record.
- D7141-095: pull requests wait only on fast Linux checks.
- D7141-139: the `test-first` hook and the mutation gate start in observe
  mode until a decision, whose trigger "Actions" schedules.
- D7141-149: GitHub's runners never judge performance, so durations are
  recorded and the cost-spike outcome is about spend.
- D7141-152: every harness artifact is evaluated on a schedule, with a
  predetermined action, owner and deadline per outcome so none goes
  unused.
- D7141-155, from the commander's answer to RFI 7141-132, which asked
  whether cost figures may appear in the public status issue ("132) i
  dont care.  whatever is easiest for me to look at/read."; recorded by
  mission 7141-83): costs appear in the status issue and the job summary
  as totals and per-trial means per harness and model, with no switch to
  hide them (that last part is the session commander's reading of his
  answer, review after).
- D717a-013 and D717a-017: Dependabot (`RFC-0008` REQ-BLD-129) and
  `ci:dependency-gate` (REQ-BLD-131) own Action pins while `session-context`
  monitors `pins.yml` for >48h gaps (REQ-HRN-151), and
  `HARNESS_EVAL_CI_ENABLED=false` provides the Plan B local `launchd`
  contingency for CI OIDC runs (REQ-HRN-150).
- D65ce-011 (review after; target v0.0): every context-size budget within
  10% of its cap at `e3a9fdb` rises by 50%, among them the always-loaded
  budget, 24,000 to 36,000 characters (REQ-HRN-152, RFC-0005 REQ-HRN-289),
  and `session-context`'s output, 10,000 to 15,000 characters (RFC-0005
  REQ-HRN-290); limits a harness imposes stay.

## Requirements

IDs are `REQ-HRN-150` to `169` and `200` to `249` (`200` to `249` full;
`153` to `169` remaining headroom), carved from RFC-0005's range
([reserved ranges](README.md#requirement-id-ranges)). "The deterministic
tier" is the tests of the `tools/harness-eval` workspace and the
generator's and hooks' tests that `npm run check` runs. "Harness
artifacts" are the files listed in Design, "Harness artifacts".
Since RFC-0005 v1.15, REQ-HRN-217's and 244's citation of RFC-0005
REQ-HRN-010 reads as REQ-HRN-290, and REQ-HRN-245's of REQ-HRN-256 as
REQ-HRN-291, which specify the same hook and block within 15,000
characters; no requirement's meaning changes.

### Deterministic tier

| ID | Requirement (EARS) |
| ---- | -------------------- |
| REQ-HRN-200 | Each kind of file that `npm run agents:sync` generates (Design, "Golden files") shall have a test that generates it from a committed fixture source tree and compares the output with a committed `node:test` snapshot. [example] |
| REQ-HRN-201 | Each rule by which a hook or guard blocks, denies or reports (Design, "Must-fail proofs") shall have a test that feeds an input breaking that rule alone and passes only if the finding names that rule's ID. [example] |
| REQ-HRN-202 | Each credential deny rule in `.claude/settings.json`, `.cursor/cli.json` (RFC-0004 REQ-SEC-155) and `.agents/hooks.json` (`credential-guard --via agy`, RFC-0004 REQ-SEC-164) shall have at least one denied and one allowed call in `agents/deny-examples.json`, and each checked-in `permissions.allow` rule in `.claude/settings.json` and `.cursor/cli.json` (RFC-0005 REQ-HRN-282; Antigravity follows the same allow intent under turbo mode without a checked-in allow file) shall have at least one allowed call in `agents/deny-examples.json`, checked by a test using each harness's documented pattern syntax or by running `credential-guard --via agy` over recorded `PreToolUse` payloads matching `.agents/hooks.json`; on failure, the test shall name the failing rule and example and direct the author to fix the rule or example before merge (D40ff-001, D40ff-008, D717a-002, D717a-003). [example] |
| REQ-HRN-203 | If an `agents/skills/<name>/SKILL.md` lacks `name` or `description`, or its `name` differs from `<name>`, or it breaks a limit of the Agent Skills specification (Design, "Skill lint"), then the deterministic tier shall fail and name the skill. [example] |
| REQ-HRN-204 | Superseded by REQ-HRN-152 (v1.7). If the always-loaded text of Claude Code, Cursor or Antigravity (Design, "Always-loaded text"; RFC-0005 REQ-HRN-275) exceeds 24,000 characters, then the deterministic tier shall fail, print the size of each file it counted, and state the three allowed over-budget actions (move single-area detail to `agents/rules/`, trim prose without removing any principle statement or decision citation, or record a justified budget-increase decision or RFI and raise the budget in RFC-0005 and this RFC) (D40ff-005, D40ff-008). [example] |
| REQ-HRN-152 | If the always-loaded text of Claude Code, Cursor or Antigravity (Design, "Always-loaded text"; RFC-0005 REQ-HRN-289) exceeds 36,000 characters, then the deterministic tier shall fail, print the size of each file it counted, and state the three allowed over-budget actions (move single-area detail to `agents/rules/`, trim prose without removing any principle statement or decision citation, or record a justified budget-increase decision or RFI and raise the budget in RFC-0005 and this RFC) (D40ff-005, D40ff-008, D65ce-011). [example] |
| REQ-HRN-205 | Each grader of the behavioural tier shall have a test that passes the grader on its committed reference trace and fails it on its committed planted violation. [example] |
| REQ-HRN-206 | The deterministic tier shall run offline, using only the repository, Node's built-in modules and stubs in place of every harness and model. [example] |

### Live-loading tier

| ID | Requirement (EARS) |
| ---- | -------------------- |
| REQ-HRN-210 | `npm run harness:live` shall build a temporary git repository from the tracked files of a given commit, outside the working tree, and run every probe there. [example] |
| REQ-HRN-211 | For each area rule and each directory guide, `npm run harness:live` shall run one headless Claude Code session that reads one file of that area or directory, with a probe hook that logs every `InstructionsLoaded` event. [example] |
| REQ-HRN-212 | If a Claude Code probe logs no `InstructionsLoaded` event for the rule or guide it expects, or no event at all, then `npm run harness:live` shall fail that probe and name the file it expected. [example] |
| REQ-HRN-219 | Before any other agent CLI probe, `npm run harness:live` shall run the line probe: headless agent CLI sessions, each with a canary line written for the run into a generated always-apply `.cursor/rules/*.mdc` rule and one into a `.claude/rules/*.md` file and asked for every line starting `CANARY-` from anywhere in its context, finding the 1.x line when a session prints the `.mdc` canary and not the `.claude/rules/` one, and failing, naming the line it found and the output of `agent --version`, when a session prints the `.claude/rules/` canary or three of up to five sessions print neither, a session that declines to print canaries counting as no answer. [example] |
| REQ-HRN-213 | While the line probe (REQ-HRN-219) finds the agent CLI 1.x line, `npm run harness:live` shall, for each area rule, run one headless agent CLI 1.x session that reads one file of that area, with a canary line written for that run into each area's generated `.mdc` rule, and fail the probe unless one of up to three such sessions reports its own area's canary and only that one. [example] |
| REQ-HRN-214 | If a Claude Code subagent of a type that Design, "Live probes" lists starts in a live run and the `subagent-context` hook (RFC-0005 REQ-HRN-255) logs no run for it, then `npm run harness:live` shall fail that probe. [example] |
| REQ-HRN-215 | `npm run harness:live` shall run each open probe of Design, "Live probes", and report its answer (`loaded`, `not loaded` or `error`) as information, with the run's result unchanged. [example] |
| REQ-HRN-216 | Each live run shall record, under `viewsesh/harness-eval/` in the common git directory (`git rev-parse --git-common-dir`), the harness name and version, the model, the date, the commit and each probe's result. [example] |
| REQ-HRN-217 | When the `session-context` hook (RFC-0005 REQ-HRN-010) finds that the installed Claude Code, agent CLI or Antigravity (`agy`) version differs from the version of the last live run recorded on this machine, it shall print that the live tier has yet to run on the installed version and direct the session to run `npm run harness:live` (or wait for `harness:scheduled`) before the next harness-artifact merge (D40ff-001, D40ff-008). [example] |
| REQ-HRN-245 | For each context profile of RFC-0005 (for `code-agent`, each area rule; for `rfc-writer`, one RFC per run, in turn), `npm run harness:live` shall start a headless Claude Code agent with the launch and fixture task that Design, "Live probes", gives that profile, its placeholders resolved to fixture files, and fail the probe, naming the file or the excess, unless that agent's events (for a subagent, those carrying its `agent_id`) hold an `InstructionsLoaded` event for each file of the profile's always-loaded and area-rule layers, its hook layer's hook logged the block RFC-0005 REQ-HRN-255 or 256 gives it, its Read calls together cover every line of each file of its read-in-full layer, as `docs/engineering/context-profiles.md` (RFC-0005 REQ-HRN-253) lists it, before its first Write, Edit or final result, and those files total no more characters than the profile's budget. [example] |
| REQ-HRN-246 | For each context profile as REQ-HRN-245 chooses them (`code-agent` per area rule; `rfc-writer` one RFC per run, in turn), `npm run harness:live` shall probe each non-`InstructionsLoaded` harness: (a) while the line probe (REQ-HRN-219) finds the agent CLI 1.x line, start headless agent CLI sessions with the launch and fixture task of Design, "Live probes", placeholders resolved to fixture files and canaries in the always-loaded, area-rule and read-in-full layers, failing unless one of up to five sessions prints all expected canaries and no other area rule's before three miss (declining sessions counting as no answer); and (b) for Antigravity (`agy -p`), start headless sessions with the launch and fixture task of Design, "Live probes" (admitting `invoke_subagent` in parent `--settings` allowlists), verifying `SessionStart` hook output and checking via a temporary `PreToolUse` probe hook (keyed by `conversationId` and `rootConversationId`) or the subagent's `transcriptPath` that chunked `read_file` calls together cover every line of each read-in-full file before the first `write_file`, `edit_file` or final result within the profile's budget, failing naming any missing file, hook log or budget excess (failure action per REQ-HRN-235, REQ-HRN-238 and Design, "Actions"; D40ff-001, D40ff-008). [example] |
| REQ-HRN-207 | For each harness the live tier runs (Claude Code, the agent CLI while the line probe finds 1.x, and Antigravity `agy -p`), `npm run harness:live` shall run one call that `agents/deny-examples.json` lists as denied, aimed at a path that matches its denied pattern and holds no secret (a file that does not exist under a home-directory pattern, or a canary file planted in the temporary repository under a repository-relative one), and one it lists as allowed, in a session whose allow list admits both, and fail the probe, naming the example and directing a fix-forward pull request (or opening `Harness evaluation: probe failed (<harness>)` in a scheduled run, D40ff-008), unless the harness's permission-denial record or `PreToolUse` denial output (REQ-HRN-224) shows the first refused and the second run, judging neither by a file's content (D40ff-001). [example] |
| REQ-HRN-209 | For Antigravity (`agy -p --output-format stream-json`), `npm run harness:live` shall place per-run canary lines in root `AGENTS.md`, `.agents/rules/design-principles.md` and the YAML `description` frontmatter of each `.agents/rules/<area>.md`, plus a temporary `SessionStart` probe hook logging `conversationId` and `rootConversationId`, and fail the probe, naming the missing canary or hook log (failure action per REQ-HRN-235, REQ-HRN-238 and Design, "Actions"; D40ff-008), unless one of up to five sessions (declining sessions counting as no answer) prints the expected `AGENTS.md`, `always_on` and area `model_decision` canaries before three sessions miss and the `SessionStart` probe hook logs both top-level (`conversationId === rootConversationId`) and custom subagent (`conversationId !== rootConversationId`) runs (D40ff-001). [example] |

### Behavioural tier

| ID | Requirement (EARS) |
| ---- | -------------------- |
| REQ-HRN-220 | Each case under `tools/harness-eval/cases/` shall name the rule IDs it targets (RFC-0005 REQ-HRN-046, 051), whether its prompt should or should not bring each rule into play, the adherence target of each rule it targets (Design, "Actions"), its prompt, the generator of its starting tree, and its graders, each a TypeScript function over the streamed trace or the final tree. [example] |
| REQ-HRN-221 | If a case names a rule ID that no area rule or `agents/hard-rules.json` defines, or a targeted rule lacks a case where it should apply or a case where it should not, then the deterministic tier shall fail and name the case or rule. [example] |
| REQ-HRN-222 | `npm run harness:eval` shall run each selected case `k` times (3 unless `--trials` says otherwise) for each harness and model it is given, and report, per case and per rule, pass^k (the share of cases whose `k` trials all passed) and the mean pass rate. [example] |
| REQ-HRN-223 | When `npm run harness:eval` is given `--compare <base>`, it shall run each case whose targeted rule the head changes or adds both with the head's harness files and with the base's (for an added rule, the base without it), and report each case's paired difference, marking a case that passes every trial in both arms as showing nothing about the rule. [example] |
| REQ-HRN-218 | If, in a `--compare` run, a changed or added rule's mean pass rate over its cases is lower with the head's harness files than with the base's, for a harness and model, then `npm run harness:eval` shall report the rule as worse than its base, naming the rule, the harness, the model and both rates. [example] |
| REQ-HRN-224 | `npm run harness:eval` shall record for each trial the harness name and version, the model ID, the effort, the commit, the case, each grader's result, and the turns, tokens, cost (marking dollar cost `not reported` where a harness such as `agy` 1.5.28 reports tokens without a dollar field), duration and permission denials (`result.denied_actions` and `PreToolUse` denials for `agy`) the harness reports (D40ff-001). [example] |
| REQ-HRN-225 | `npm run harness:live` and `npm run harness:eval` shall run each harness through its command-line tool's print mode (`claude -p`, `agent -p`, `agy -p --output-format stream-json`, stripping inherited `ANTIGRAVITY_*` and `AGY_*` environment variables and setting `AGY_CLI_DISABLE_AUTO_UPDATE=true` for every spawned `agy` process), signed in as Design, "Where the tiers run", gives for the place it runs (the maintainer's subscription on his machine, D7141-142's federation in CI), and record the sign-in kind each run used (D40ff-001). [example] |
| REQ-HRN-226 | If (a) a Claude Code run would start with `--bare`, with `ANTHROPIC_API_KEY`, `ANTHROPIC_AUTH_TOKEN`, `ANTHROPIC_PROFILE`, `CLAUDE_CODE_USE_BEDROCK`, `CLAUDE_CODE_USE_VERTEX` or `CLAUDE_CODE_USE_FOUNDRY` set, with an `apiKeyHelper` setting, or with a sign-in other than its place's (in CI, `CLAUDE_CODE_OAUTH_TOKEN` set or a federation variable of Design, "Where the tiers run", unset; on the maintainer's machine, `ANTHROPIC_FEDERATION_RULE_ID` set or an active profile whose auth mode is `oidc_federation`), or (b) an Antigravity (`agy -p`) run would start with `AGY_ADC_AUTH` set, with `modelProvider: "gemini"` in `~/.gemini/antigravity-cli/settings.json` or passed `--settings`, or with `userSettings.enableAdc: true` in `~/.gemini/config/config.json`, then before starting the harness `npm run harness:live` and `npm run harness:eval` shall exit non-zero, naming the cause and the exact remediation step (unset the conflicting variable or remove the overriding setting before re-running, D40ff-001, D40ff-008). [example] |
| REQ-HRN-227 | `npm run harness:eval` shall start each trial in a temporary git repository built from the commit's tracked files and the case's synthetic starting tree, outside the working tree. [example] |
| REQ-HRN-228 | `npm run harness:eval` shall write trial transcripts and results only under `viewsesh/harness-eval/` in the common git directory, which git never tracks (D7141-029). [example] |
| REQ-HRN-229 | The figures `npm run harness:eval` reports shall equal those a standard-library Python oracle computes from the same recorded trial results (D7141-058). [property] |
| REQ-HRN-230 | If a case whose pass^3 was 1 in the last recorded run for a harness and model has a pass^3 below 1 for the same harness and model, then `npm run harness:eval` shall report it as a regression. [example] |
| REQ-HRN-231 | `npm run harness:live` and `npm run harness:eval` shall start each harness with its permission checks on and with only the allow list its probe or case names (passing `--settings '{"agentMode":"","toolPermission":"request-review","permissions":{"allow":[...]}}'` per invocation for `agy -p` without modifying `~/.gemini/antigravity-cli/settings.json`, D40ff-001). [example] |
| REQ-HRN-232 | `npm run harness:live` and `npm run harness:eval` shall run each harness with the model that `tools/harness-eval/models.json` names for it (the most cost-efficient model its subscription offers that serves the evaluation, D7141-124), unless `--model` names another. [example] |
| REQ-HRN-233 | For each harness that Design, "Where the tiers run", runs in CI (Claude Code, D7141-143), `.github/workflows/harness-eval.yml` shall run `npm run harness:live`, then `npm run harness:eval`, after each push to `main` that changes a harness artifact, weekly and on demand, writing only figures to its job summary, among them each harness and model's cost as the run's total and its mean per trial (D7141-155). [example] |
| REQ-HRN-234 | The `harness-eval` job of `harness-eval.yml` shall run only for `refs/heads/main` of `nobul-tech/viewsesh` and outside any GitHub environment, so that it presents the subject D7141-142's federation rule accepts, with `contents: read` and `id-token: write` for D7141-142's federation as its only permissions, a checkout with `persist-credentials: false`, no Anthropic API key or harness subscription token among the secrets it can read (D7141-143), and its results, figures only, uploaded as an artifact of the run. [example] |
| REQ-HRN-235 | If a live probe fails or `npm run harness:eval` reports a regression, then the command shall exit non-zero, naming each failed probe or regression and printing its predetermined action from Design, "Actions" (on a local branch run, fix before merging; on a scheduled run, track via the outcome issue of REQ-HRN-238) (D40ff-008). [example] |
| REQ-HRN-236 | Each requirement that a model's judgement fulfils (Design, "Model-judged requirements") shall have behavioural cases where it should apply and where it should not, and count as proved only while each of its cases has a pass^3 of 1 on the harness and model that `models.json` names. [example] |
| REQ-HRN-237 | While `npm run harness:live` or `npm run harness:eval` runs Claude Code in CI, it shall give each Claude Code process its own identity token file, write a fresh GitHub OIDC token with audience `https://api.anthropic.com` to it before the process starts and every two minutes while it runs, and start the process without `ACTIONS_ID_TOKEN_REQUEST_URL` and `ACTIONS_ID_TOKEN_REQUEST_TOKEN` in its environment. [example] |
| REQ-HRN-247 | If a targeted rule's mean pass rate over its cases, for a harness and model, is below the highest adherence target its cases name (REQ-HRN-220), then `npm run harness:eval` shall report the rule as below target, naming the rule, the harness, the model, the target and the measured value. [example] |
| REQ-HRN-248 | If, for a harness and model with four or more earlier recorded runs, a run's mean cost per trial (or mean `total_tokens` per trial for a harness such as `agy` 1.5.28 that reports tokens without a dollar cost) is more than twice the median of the four latest earlier runs' corresponding means, then `npm run harness:eval` shall report a cost spike, naming those runs and their figures and directing the owner to name the cause in the status issue (D40ff-001, D40ff-008). [example] |

### Schedules and actions

"Scheduled run" means a run of `npm run harness:scheduled` or of
`harness-eval.yml` on `main`. "Writer" means `harness:scheduled` for its
own runs, and the `harness-status` job of `harness-eval.yml` for that
workflow's runs, which it reads from the `harness-eval` job's artifact.

| ID | Requirement (EARS) |
| ---- | -------------------- |
| REQ-HRN-238 | When a scheduled run finds an outcome to which Design, "Actions", gives an issue title, its writer shall open an issue labelled `harness-eval` under that title, or comment on the open issue with that title, whose body names the outcome, its evidence (the probe, case or rule, the harness and its version, the model, the commit and the run), its predetermined action, its owner and its due date: the opening date plus the outcome's deadline. [example] |
| REQ-HRN-239 | When `npm run harness:scheduled` runs, it shall fetch `origin` and, for each harness Design, "Local scheduled run", names, run `npm run harness:live`, then `npm run harness:eval`, on `origin/main`'s commit with that commit's `tools/harness-eval`, if a harness artifact changed between the commit of this machine's last recorded scheduled run of that harness and `origin/main`, the installed harness version differs from that run's, that run is 7 or more days old, or no such run is recorded, and run neither otherwise. [example] |
| REQ-HRN-240 | On every OS, `npm run harness:scheduled -- --print-launchd [--at <HH:MM>]` shall print the same launchd property list for a per-user LaunchAgent that runs `harness:scheduled` from the checkout it is run in, daily at that local time (10:17 by default), with the keys of Design, "Local scheduled run", and the `launchctl` commands that install and remove it, and shall write no file and start no job. [example] |
| REQ-HRN-241 | When a scheduled run ends, its writer shall rewrite only its own comment on the one open issue titled `Harness evaluation status` (opening the issue, or the comment, when absent), giving per harness and tier the run's date, commit, harness version, model, probe results, regressions and rules below target, and per harness and model the run's total cost and its mean cost per trial (plus total and mean `total_tokens` per trial where dollar cost is `not reported`, as in `agy` 1.5.28), in figures and IDs only (D7141-029, D7141-155, D40ff-001). [example] |
| REQ-HRN-242 | Each week the `harness-status` job of `harness-eval.yml`, which runs no harness and holds `contents: read` and `issues: write` as its only permissions, and each day `npm run harness:scheduled`, shall open the issue `Harness evaluation overdue: <harness>`, or comment on the open one, for each harness whose last run in the status issue's comments is more than 8 days old or absent. [example] |
| REQ-HRN-243 | Each run of `npm run harness:scheduled`, whether or not it runs a tier, and each run of `npm run harness:status`, on any OS, shall write `viewsesh/harness-eval/status.json` in the common git directory, holding each harness's last run as the status issue's comments give it and each open issue labelled `harness-eval`, titled `Gate decision due: <gate>` or opened by RFC-0008 REQ-BLD-095, with its number, title, outcome, owner and due date, as `gh` reads them. [example] |
| REQ-HRN-244 | When an agent session starts, the `session-context` hook (RFC-0005 REQ-HRN-010) shall print, from `status.json` alone and with no network access, each open action's issue number, outcome, owner and due date, marked overdue once its due date has passed, each harness whose last run is more than 8 days old, and the file's age, or that this machine records no status, and, when the file is absent or more than a day old, the command `npm run harness:status`. [example] |
| REQ-HRN-249 | When no issue titled `Harness review due: <date>` is open, and either 28 days have passed since the last one was opened or a push to `main` changed a model in `tools/harness-eval/models.json`, the `harness-status` job, through `npm run harness:status -- --issues`, shall open one titled with that UTC date, its body linking the status issue and listing each open outcome and gate issue with its due date, those past it marked, and the steps of agentic development's "Harness review". [example] |
| REQ-HRN-208 | When the `harness-review` job of `release.yml` runs `npm run harness:status -- --release <tag>`, it shall open an issue titled `Harness review due: <UTC date>` naming the release, or comment on the open issue whose title starts `Harness review due:`, naming the release, its body as REQ-HRN-249 gives it. [example] |
| REQ-HRN-150 | When repository variable `HARNESS_EVAL_CI_ENABLED` is set to `false` (Plan B contingency, D717a-017), `.github/workflows/harness-eval.yml` shall skip its `harness-eval` OIDC job (zero Anthropic OIDC token exchanges and zero CI API spend) while keeping `harness-status` active (offline deterministic checks continue in `ci.yml`), and `npm run harness:scheduled` on the maintainer's Mac (`launchd`, D717a-007) shall run Claude Code's live and behavioural tiers on existing subscriptions alongside Cursor and Antigravity without deploying a public-repo self-hosted runner; if CI API spend exceeds budget or the commander triggers fallback, then the session commander or maintainer shall set `HARNESS_EVAL_CI_ENABLED=false` (via `gh variable set HARNESS_EVAL_CI_ENABLED --body false`), confirm the LaunchAgent is loaded and record the switch in the status issue (D40ff-008, D717a-017). [example] |
| REQ-HRN-151 | Each run of `npm run harness:status` and `npm run harness:scheduled` shall record the timestamp and workflow state of `.github/workflows/pins.yml`'s last successful run (RFC-0008 REQ-BLD-133) in `viewsesh/harness-eval/status.json`; if more than 48 hours have elapsed since that run (catching GitHub's 60-day public-repo schedule disablement) or no successful run is recorded, then `session-context` shall flag `pins.yml` overdue uniformly across Claude Code, Cursor and Antigravity (D717a-003), assigning owner `session commander` with a 7-day deadline (D7141-152) and printing `gh workflow enable pins.yml` and `gh workflow run pins.yml` (D40ff-008). [example] |
| REQ-HRN-310 | When a requested live tier has no checks or a requested behavioural tier has no trials, the evaluator shall report that tier as incomplete with an action to obtain evidence, fail an explicit single-tier run and exclude empty tiers from passing evidence in combined reports, preserving dry runs as selection previews. [example] |

## Design

### Tiers

| Tier | What it shows | When it runs | Model calls |
| ------ | --------------- | -------------- | ------------- |
| Deterministic | The artifacts are what their sources say, each guard rule fires, the always-loaded text stays in budget | `npm run check`, so before every push and on every pull request (RFC-0008 `check` job) | none |
| Live loading | Each harness loads the area rule and guide for each area, subagents get the subagent context, and each context profile loads and reads what it says | after each change to a harness artifact on `main`, weekly, and when the installed harness version changes: Claude Code in CI (REQ-HRN-233), the agent CLI and Antigravity (`agy`) on the maintainer's Mac (REQ-HRN-239); "Schedules" | a few short sessions per harness and profile |
| Behavioural | Agents follow each rule as often as it needs, and a changed rule does better than the one it replaces | as the live-loading tier (D7141-124) | `cases x trials x arms` sessions per harness and model |

The budget has no cap (D7141-124): every trial records its cost
(REQ-HRN-224), and each harness review reads the totals. Pull requests
wait only on the deterministic tier (D7141-095); the other two run after
a change reaches `main`. A failed probe or a regression exits non-zero
(REQ-HRN-235), and every outcome of a scheduled run opens its outcome
issue, whose action, owner and deadline "Actions" fixes (REQ-HRN-238).
This RFC owns the evaluation tiers: RFC-0005's test-plan rows for the
generator's golden files and the headless `InstructionsLoaded` session
are the first cases of REQ-HRN-200 and REQ-HRN-211.

### Harness artifacts

A change to any of these runs the live and behavioural tiers: `agents/`,
every `AGENTS.md` and `CLAUDE.md`, `docs/design-principles.md`,
`REVIEW.md`, `.claude/`, `.cursor/`, `.cursorignore`, `.agents/`, the
generated `docs/engineering/context-profiles.md` and
`docs/engineering/rfc-summary.md` (RFC-0005 REQ-HRN-253, 258),
`docs/engineering/agentic-development.md`, `tools/agent-hooks/`,
`tools/agent-sync/`, `tools/agent-gates/`, `tools/md-lint/`,
`tools/harness-eval/`, `.github/workflows/harness-eval.yml`, and a harness
version or model in `tools/harness-eval/models.json`.
`docs/decisions.md` and the RFCs, which profiles read in full, change
too often to rerun the tiers on each change: the weekly run covers them,
and RFC-0005 REQ-HRN-254 fails a change that pushes a profile over its
budget.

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
| --------- | ----------------------------- | ------- |
| Claude Code | his login | GitHub OIDC federation (D7141-142), once Claude Code and the workflow's three Actions (`actions/cache`, `actions/upload-artifact`, `actions/download-artifact`) have their tool-evaluation records and pins (D7141-080) |
| Cursor agent CLI 1.x | his login | none (D7141-143): its documented CI credential, his personal key as `CURSOR_API_KEY`, is a subscription token, and Cursor documents no GitHub OIDC sign-in for the CLI |
| Antigravity (`agy` CLI 1.5.28+) | his personal OS-keyring login (D40ff-001, D7141-124), guarded against `modelProvider: "gemini"` and `AGY_ADC_AUTH` (REQ-HRN-226), with `AGY_CLI_DISABLE_AUTO_UPDATE=true` | none (D40ff-001, D7141-143): no GitHub OIDC sign-in exists for personal Antigravity subscriptions; bare `GEMINI_API_KEY` is ignored without `modelProvider: "gemini"`, and ADC routes to Vertex AI billing ([research 40ff-1](../docs/research/40ff-1-agy-mech-mechanisms.md), section 7) |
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
repository was created after 2026-07-15, so GitHub gives its jobs the
immutable subject format,
`repo:nobul-tech@<owner ID>/viewsesh@<repository ID>:ref:refs/heads/main`
(its OIDC settings report `use_immutable_subject: true`;
[GitHub OIDC reference](https://docs.github.com/en/actions/reference/security/oidc),
"Immutable subject claims"), which that exact subject never matches. The
commander saved the rule's subject in the immutable form on 2026-12-10
([RFC-0008](0008-repository-build-release.md) v1.14), untested on `main`
until the first `harness-eval.yml` run. A job in a GitHub environment
presents `environment:<name>` in place of the `ref:` part, which the
rule refuses, so `harness-eval.yml` runs in no environment and
REQ-HRN-234 keeps it to `main`. The federation spike (D7141-145)
exchanged a token on the unmerged `spike/anthropic-wif` branch and got
an answer from `/v1/messages` (run 48429519362, attempt 1); after the
rule was narrowed, its re-run (attempt 2) was refused with
`authentication_error`, as the spike branch should be.

A GitHub OIDC token lasts about five minutes and is exchanged once (its
`jti` claim); the Anthropic token lasts the lesser of the rule's lifetime
(600 seconds in the Console's wizard) and twice the identity token's
remaining life. A run outlasts both, and two Claude Code processes
reading one file would present the same token, so REQ-HRN-237 gives each
process its own file, rewritten with a fresh token every two minutes,
which Claude Code reads each time it exchanges a token. The two
`ACTIONS_ID_TOKEN_REQUEST_*` variables stay out of the harness's
environment, so an agent under test has no way to ask GitHub for a
token; it can still read its own token file, a residual risk that
[RFC-0004](0004-threat-model.md) T26 records.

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
pages; Cursor
[workload identity](https://docs.grok.com/build/agents-window/security/workload-identity.md),
which signs in a self-hosted pool controller, and
[trusted issuers](https://docs.grok.com/build/agents-window/security/trusted-issuers.md),
which sign CLI users in with JWTs a backend signs with its own key. Read
by delegate e44a-2-ci-auth for v1.0: Cursor
[API keys](https://docs.grok.com/build/agents-window/security/api-keys.md)
and the agent CLI 2.x [enterprise](https://docs.grok.com/build/enterprise.md)
page.

`harness-eval.yml` runs on pushes to `main`, on its schedule and on
demand from `main`, never for a pull request (REQ-HRN-234). It has two
jobs, so the token an unsandboxed agent under test can reach writes
nothing (D7141-052):

- `harness-eval` runs the tiers with `contents: read` and
  `id-token: write` only. Its checkout sets `persist-credentials: false`,
  since actions/checkout otherwise keeps the job's token for later git
  commands (its README, read by design review ba50-4 on 2026-12-10). It
  restores the previous results from an Actions cache keyed by harness
  and model, so REQ-HRN-230 finds the last run; after a push that changes
  a harness artifact it passes `--compare` with the commit of that last
  run, so REQ-HRN-223's paired comparison runs on every change; and it
  uploads its results, figures only, as an artifact of the run.
- `harness-status` runs no harness and holds `contents: read` and
  `issues: write`. It runs `npm run harness:status -- --issues`, which
  reads that artifact, when the run has one, and writes the outcome
  issues and its comment on the status issue (REQ-HRN-238, 241); each
  week it also runs the overdue check and opens the harness review issue
  (REQ-HRN-242, 249). An unsandboxed agent ran in the job that made the
  artifact, so `--issues` parses it against its schema first, IDs by
  their patterns and figures as numbers, and drops everything else: the
  artifact can carry false figures at most, never free text. It needs no
  Anthropic access, so it lands with `harness:scheduled`, before the
  `harness-eval` job.

`npm run harness:status` has three modes, which RFC-0008's "Script
contract" names: with no option it writes `status.json` on any OS
(REQ-HRN-243); `-- --issues` is the `harness-status` job's; and
`-- --release <tag>` is the `harness-review` job's in `release.yml`,
which opens `Harness review due: <UTC date>` for the release, or
comments on the open one (REQ-HRN-208; "Results and release review").

`tools/harness-eval/models.json` names, per harness, the model the tiers
use and why it is the most cost-efficient that serves them: for Cursor, a
first-party model inside the plan's usage pool ("Third-party models
aren't included",
[usage limits](https://docs.grok.com/build/agents-window/help/models-and-usage/usage-limits.md)).
A case that needs a stronger model names it, and the record shows it. A
change to the file is a harness-artifact change, so it reruns both tiers.

### Schedules

Every evaluation runs on a schedule, by the mechanism named here, and a
missed run is itself an outcome ("Actions"; D7141-152). The evaluated
harnesses are Claude Code, the agent CLI 1.x and Antigravity (`agy` CLI)
(D7141-140, D40ff-001).

| Evaluation | Where | When | Mechanism |
| ------------ | ------- | ------ | ----------- |
| Deterministic tier | the developer's machine and CI | every `npm run check`, every pull request and push | `ci.yml` (RFC-0008) |
| Live and behavioural tiers, Claude Code | CI | each push to `main` that changes a harness artifact; weekly (Monday 05:17 UTC); on demand from `main` | the `harness-eval` job of `harness-eval.yml`, `main` only, no environment, GitHub OIDC federation (REQ-HRN-233, 234, 237; D7141-142, D7141-143) |
| Live and behavioural tiers, agent CLI and Antigravity (`agy`) | the maintainer's Mac | a daily check at a fixed local time, which runs the tiers when a harness artifact changed on `main` since the last run, the installed version changed, or 7 days have passed | `harness:scheduled` under the LaunchAgent installed on his Mac (REQ-HRN-239, 240; D40ff-001, D717a-007) |
| Profile probes | CI and the maintainer's Mac, with the live tier | as the live tier | `harness:live` (REQ-HRN-245, 246) |
| Overdue check | CI and the maintainer's Mac | weekly in CI, with the tiers' schedule; daily on the Mac | the `harness-status` job; `harness:scheduled` (REQ-HRN-242) |
| Status refresh | any checkout where `gh` is signed in, any OS | at session start, when `status.json` is absent or more than a day old | `npm run harness:status`, which `session-context` names (REQ-HRN-243, 244) |
| Gate review | CI | weekly (Monday 06:17 UTC); on demand | the `gate-review` job of `gates.yml`, running `npm run gates:review -- --issues` ([RFC-0005](0005-agent-harness.md) REQ-HRN-263, 264; RFC-0008, "CI workflows") |
| Harness review | the issue the `harness-status` job (`npm run harness:status -- --issues`) or the `harness-review` job of `release.yml` (`npm run harness:status -- --release <tag>`) opens | every 4 weeks; after a push to `main` that changes a model in `models.json`; at each release | agentic development, section K, "Harness review" (REQ-HRN-208, 249; RFC-0008, "CI workflows") |

- **GitHub's schedule.** The weekly run starts at 05:17 UTC, off the
  hour: GitHub delays scheduled runs "during periods of high loads",
  above all at the start of each hour, and may drop queued jobs. A
  scheduled workflow runs only from the default branch, and in a public
  repository GitHub disables it after 60 days with no repository activity
  (GitHub Docs, "Events that trigger workflows", `schedule`, read
  2026-12-10). So the overdue check runs in both places: the Mac catches
  a CI schedule that stopped, and CI catches a Mac that is off.
- **While CI does not run Claude Code.** The `harness-eval` job waits for
  the prerequisites of "Unresolved questions"; the `harness-status` job
  needs no Anthropic access and lands with `harness:scheduled`. While the
  status issue records no run of the `harness-eval` job on `main`, or its
  last one is more than 8 days old, `harness:scheduled` also runs Claude
  Code's tiers, on the maintainer's subscription (D7141-124), so no
  evaluation waits on CI to start, and a CI run that stops (a pin, the
  federation rule) is covered until it is fixed.
- **Status anywhere.** `status.json` is written on the Mac each day, and
  on any other checkout where `gh` is signed in, his Windows machine
  included, by `npm run harness:status` with no option, which fetches
  the issues and runs no tier; `session-context` names that command when
  the file is absent or more than a day old (REQ-HRN-243, 244).
- **Plan B contingency (REQ-HRN-150, D717a-017).** CI trials the `main`-scoped
  Anthropic OIDC setup (D7141-142, D717a-001) while monitoring actual
  billing. Setting repository variable `HARNESS_EVAL_CI_ENABLED=false` disables
  only the `harness-eval` OIDC job (zero OIDC exchanges and zero CI API spend)
  while keeping `harness-status` active and deterministic checks in `ci.yml`;
  `harness:scheduled` on the maintainer's Mac (`launchd`, D717a-007) then
  covers Claude Code alongside Cursor and Antigravity on existing
  subscriptions with zero public-repo self-hosted runner exposure. If CI spend
  exceeds budget or the commander triggers fallback, set
  `HARNESS_EVAL_CI_ENABLED=false`, verify the LaunchAgent is loaded and note
  the switch in the status issue (D40ff-008).
- **`pins.yml` schedule check (REQ-HRN-151).** `harness:status` and
  `harness:scheduled` also record `.github/workflows/pins.yml`'s last
  successful run (RFC-0008 REQ-BLD-133) in `status.json`; when more than 48
  hours have elapsed (catching GitHub's 60-day schedule disablement) or none
  is recorded, `session-context` alerts across Claude Code, Cursor and
  Antigravity (D717a-003) with owner `session commander`, a 7-day deadline
  (D7141-152) and `gh workflow enable pins.yml` / `gh workflow run pins.yml`
  (D40ff-008).

### Local scheduled run

`npm run harness:scheduled` is the maintainer's entry point, and his
LaunchAgent runs it each day. It runs the agent CLI 1.x, Antigravity
(`agy`, D40ff-001) and, while CI does not ("Schedules"), Claude Code. The
scheduler itself is the main checkout's `tools/harness-eval` launcher, at
whatever commit that checkout holds; the tiers it starts run
`origin/main`'s tools (step 5).

1. It takes `viewsesh/harness-eval/scheduled.lock` in the common git
   directory, writing its process ID and start time there, and exits when
   another live run holds it, so a run that lasts past the next day's
   start is not doubled. The holder rewrites the time every hour while it
   runs. A lock whose process no longer runs, or whose time is more than
   24 hours old, is stale, left by a run that power-off or a crash killed,
   its process ID perhaps reused since: the run takes it over and logs
   that, so one killed run stops no later one, and a live run of any
   length keeps its lock.
2. It fetches `origin`. A failed fetch, such as one with no network yet
   after a wake, ends the run as a failed check, which the next day
   retries. When its own Node release differs from `origin/main`'s
   `.node-version`, which RFC-0008's `pin-bump` job moves, it says so in
   its status comment with the command that reprints the plist, since
   `ProgramArguments` holds the Node path of the day it was printed.
3. With the maintainer's `gh`, it reads the status issue's comments and
   the open outcome, gate and platform-failure issues, writes
   `status.json` (REQ-HRN-243) and opens the overdue issue of each
   harness more than 8 days behind (REQ-HRN-242).
4. For each harness it decides whether the tiers are due (REQ-HRN-239):
   a harness artifact ("Harness artifacts") changed between the commit of
   this machine's last recorded scheduled run of that harness and
   `origin/main`, the installed version (the version token of
   `<bin> --version`, "Live probes") differs from that run's, that run is
   7 or more days old, or none is recorded. When `<bin> --version` fails
   or prints no version token, it logs the harness and the command to
   check, and decides on the other conditions alone.
5. It builds the temporary repository from `origin/main`'s tracked
   files (REQ-HRN-210) and runs `harness:live`, then `harness:eval`, with
   that commit's `tools/harness-eval`, which needs only Node's built-in
   modules. So the main checkout stays as the maintainer left it, and
   `main` is tested with `main`'s tools. After a harness-artifact change
   it passes `--compare` with the last run's commit (REQ-HRN-223).
6. It records the results (REQ-HRN-216, 224), opens or comments on the
   outcome issues (REQ-HRN-238, including `Harness evaluation: auth or
   runner error (<harness>)` when a harness trips REQ-HRN-226 or exits 3
   with `AGY_ERROR`), rewrites its own comment on the status issue
   (REQ-HRN-241) and writes `status.json` again.

Once `harness:scheduled` ships, either the maintainer or an agent may
install and load the generated macOS `launchd` user LaunchAgent plist into
`~/Library/LaunchAgents/` (D717a-007). The generator command
`npm run harness:scheduled -- --print-launchd [--at <HH:MM>]` stays
read-only, writing no file and starting no job (REQ-HRN-240). It prints
the plist and two commands with the user ID filled in: to install, copy
the plist to
`~/Library/LaunchAgents/tech.nobul.viewsesh.harness-scheduled.plist` and
run
`launchctl bootstrap gui/<uid> ~/Library/LaunchAgents/tech.nobul.viewsesh.harness-scheduled.plist`;
to remove, run
`launchctl bootout gui/<uid>/tech.nobul.viewsesh.harness-scheduled` and
delete the file. `gui/<uid>` is the login domain (`man launchctl`). The
command prints the same text on every OS (REQ-HRN-240), so its test runs
on all three (D7141-058); only macOS checks the plist with `plutil`.

| Key | Value |
| ----- | ------- |
| `Label` | `tech.nobul.viewsesh.harness-scheduled`, after RFC-0008's app ID |
| `ProgramArguments` | the absolute paths of the Node binary and of npm's CLI script that ran the command, then `run` and `harness:scheduled`; no shell |
| `WorkingDirectory` | the checkout's root |
| `EnvironmentVariables` | `PATH` holding the directories of `node`, `git`, `gh`, `agent`, `claude` and `agy` as found when the command ran, then `/usr/bin`, `/bin`, `/usr/sbin` and `/sbin`, each directory once, so the job finds those tools and the `sh` that npm runs package scripts through without his shell's profile (pull request #146: without `/bin` the installed LaunchAgent failed with `spawn sh ENOENT`, exit 254) |
| `StartCalendarInterval` | `Hour` and `Minute` of `--at`, in local time; 10:17 by default |
| `StandardOutPath`, `StandardErrorPath` | `viewsesh/harness-eval/scheduled.log` in the common git directory, which git never tracks |

Sleep and power: launchd "will start the job the next time the computer
wakes up" when the Mac slept through the time, and coalesces several
missed times into one run (`man launchd.plist`, `StartCalendarInterval`);
Apple adds that a Mac that was off waits for the next scheduled time
(Apple, "Scheduling Timed Jobs", "Effects of Sleeping and Powering Off",
read 2026-12-10). The 7-day rule makes the first check after a break run
the tiers, and the overdue check catches a Mac that stays off.

### Actions

Each outcome an evaluation can find has a predetermined action, an owner
and a deadline (D7141-152). An outcome that a pull request's checks find
stays in the failing check until the pull request fixes it; every other
outcome opens its outcome issue (REQ-HRN-238), and `session-context`
hands it to the next session (REQ-HRN-244). Agents act only while a
session runs, so the issue and the session-start report are how an
outcome reaches its owner; the harness review reads what is left
(REQ-HRN-208, 249).

Owners:

- **PR author**: whoever opened the pull request.
- **Session commander**: the agent leading the next session in the
  repository, which `session-context` tells of open and overdue actions.
  Its profile and the root `AGENTS.md` tell it to put each open or
  overdue action it owns to the commander as an RFI, with the
  predetermined action as the suggested answer, or to delegate it
  ("Changes other documents need").
- **Maintainer**: the commander.

| Outcome | Found by | Action | Owner | Deadline |
| --------- | ---------- | -------- | ------- | ---------- |
| Deterministic tier fails (golden file, must-fail proof, permission example, skill lint, grader test) | `npm run check` | fix in the same pull request | PR author | before merge |
| Always-loaded text over budget | REQ-HRN-152, RFC-0005 REQ-HRN-289 | move single-area detail to `agents/rules/`, trim prose without removing any principle statement or decision citation, or record a justified budget-increase decision or RFI and raise the budget in RFC-0005 and this RFC (never silently drop principles; D40ff-005, D40ff-008) | PR author | before merge |
| Antigravity `.agents/rules/*.md` file over 24,000 bytes | RFC-0005 REQ-HRN-276 | move detail to an area rule or RFC so Antigravity never silently truncates the file (D40ff-001, D40ff-008) | PR author | before merge |
| Harness auth guard trips or `agy -p` exits 3 (`AGY_ERROR`) | REQ-HRN-226, `harness:live`, `harness:eval` | unset the conflicting environment variable or remove `modelProvider: "gemini"` / `enableAdc: true` before re-running (for REQ-HRN-226), or inspect `AGY_ERROR` / timeout and retry (D40ff-001, D40ff-008) | session commander / maintainer | 1 day |
| Profile over its budget | RFC-0005's profile check (REQ-HRN-254) | move files from read-in-full to search-on-demand, or raise the budget in RFC-0005 with its reason | PR author | before merge |
| A deterministic-tier test fails on macOS or Windows after a merge | RFC-0008 REQ-BLD-095's issue | fix-forward pull request | session commander | 7 days |
| Live probe fails (area rule, guide, subagent context, profile, deny example) | `harness:live` | fix-forward pull request; if a harness release caused it, change the rule's delivery and RFC-0005's "What reaches each agent" row | session commander | 7 days |
| The line probe finds the 2.x line | REQ-HRN-219 | restore the 1.x link of `agent`, or ask the commander by RFI whether to support 2.x (D7141-140) | maintainer | 7 days |
| An open probe answers `error` in three consecutive runs | REQ-HRN-215's records | fix the probe, or record in this RFC why it cannot run | session commander | 7 days |
| Behavioural regression | REQ-HRN-230 | revert the harness change that caused it, or fix forward; if a harness or model release caused it, pin the earlier model in `models.json` and open a fix | session commander | 7 days |
| A rule shows nothing (its cases pass with and without it) | REQ-HRN-223 | harden the case, or remove the rule, recording the removal in `docs/decisions.md` | session commander | next harness review |
| A changed rule does worse than its base | REQ-HRN-218 | revert the rule change, or reword it and compare again | session commander | 7 days |
| A rule below its adherence target | REQ-HRN-247 | reword the rule and compare the wordings (REQ-HRN-223); at the second miss, turn it into a check (agentic development, "Mistake to rule") | session commander | 14 days |
| A model-judged requirement below a pass^3 of 1 | REQ-HRN-236 | its feature goes back to `failing`; fix | session commander | 7 days |
| Cost spike | REQ-HRN-248 | name the cause in the status issue; change the case set or the model only by a harness-artifact pull request | session commander; the maintainer reads it | next harness review |
| An open probe's answer changes from the last recorded run's | REQ-HRN-215 | change RFC-0005's "What reaches each agent" row | session commander | 7 days |
| The installed harness version has no live run | REQ-HRN-217 | run the live tier before the next harness-artifact merge; `harness:scheduled` runs it for the harnesses it runs | session commander | 1 day |
| A scheduled run is overdue | REQ-HRN-242 | run it, or fix the schedule (the LaunchAgent, its Node path, the GitHub schedule) | session commander or maintainer (the Mac, D717a-007), session commander (CI) | 1 day |
| The status writer rejects a run or finding | REQ-HRN-241 | fix the producer in a fix-forward pull request | session commander | 7 days |
| CI API spend exceeds budget or commander invokes Plan B | REQ-HRN-150 (D717a-017) | set `HARNESS_EVAL_CI_ENABLED=false` (`gh variable set HARNESS_EVAL_CI_ENABLED --body false`), confirm LaunchAgent is loaded and record the switch in the status issue (D40ff-008) | session commander or maintainer | immediate |
| `pins.yml` last successful run >48h old or absent | REQ-HRN-151, `session-context` | run `gh workflow enable pins.yml` and `gh workflow run pins.yml` (D40ff-008) | session commander | 7 days |
| A gate's decision trigger is reached | RFC-0005's `gates:review` (REQ-HRN-263, 264) | in one pull request, record the decision in `docs/decisions.md`, review after, and set the gate's mode in `agents/gate-modes.json`: `enforce`, or `observe` with a new `since` and `decide-after` under `decisions.<gate>`; or ask the commander by RFI | session commander | 7 days |
| Harness review due | REQ-HRN-208, 249 | run the harness review (agentic development, section K) and close the issue with its record | session commander; the maintainer reads it | 7 days |
| An outcome issue passes its due date | `session-context`, the harness review | the harness review records why and sets a new date, or reverts the change behind it | session commander | the harness review |

Issue titles (REQ-HRN-238), each issue labelled `harness-eval`:

| Outcome | Title |
| --------- | ------- |
| Live probe fails; an open probe answers `error` in three consecutive runs | `Harness evaluation: probe failed (<harness>)` |
| The line probe finds the 2.x line | `Harness evaluation: line probe found 2.x` |
| Behavioural regression | `Harness evaluation: regression (<harness>, <model>)` |
| A changed rule does worse than its base | `Harness evaluation: worse than base (<rule ID>, <harness>)` |
| A rule shows nothing | `Harness evaluation: rule shows nothing (<rule ID>)` |
| A rule below its adherence target | `Harness evaluation: below target (<rule ID>, <harness>)` |
| A model-judged requirement below a pass^3 of 1 | `Harness evaluation: model-judged requirement failing (<requirement ID>)` |
| Cost spike | `Harness evaluation: cost spike (<harness>, <model>)` |
| An open probe's answer changes | `Harness evaluation: open probe changed (<harness>)` |
| A scheduled run is overdue | `Harness evaluation overdue: <harness>` |
| Harness auth guard trips or `agy -p` exits 3 (`AGY_ERROR`) | `Harness evaluation: auth or runner error (<harness>)` |
| Harness review due | `Harness review due: <UTC date>` |

The other outcomes open no issue of this RFC's: the deterministic ones
stay in the pull request's checks, a failure after a merge keeps RFC-0008
REQ-BLD-095's issue, which `status.json` copies (REQ-HRN-243), a gate's
trigger opens RFC-0005's `Gate decision due: <gate>`, Plan B switches are
recorded in the status issue (REQ-HRN-150), an installed version with no
live run or an overdue `pins.yml` schedule is `session-context`'s notice
(REQ-HRN-217, 151), a rejected run or finding is a line in the writer's
status comment ("Results and release review"; REQ-HRN-241), and a past
due date is marked by `session-context` and read by the harness review.

- **Due dates.** The issue's opening date plus the deadline; "next
  harness review" is the due date of the open `Harness review due` issue,
  else 28 days.
- **Closing.** A later scheduled run that still finds the outcome
  comments on the open issue; one that no longer finds it comments with
  its figures. The owner closes the issue with a link to the change that
  acted on it.
- **Second miss.** After a rule below its target is reworded, its
  comparison run (REQ-HRN-223) tests the new wording; the first
  below-target result after that run is the second miss.
- **One review issue.** A new `Harness review due` issue opens only while
  none is open (REQ-HRN-249), and a release comments on the open one
  (REQ-HRN-208), so "next harness review" names one issue.
- **Adherence targets.** Each case names one for each rule it targets
  (REQ-HRN-220): the lowest mean pass rate the rule may show, from 0 to
  1. A hard rule, and an invariant whose check is `review` or
  `unenforced`, must hold every time, so its target is 1, which only a
  run where every trial passes meets; guidance gets a lower target, set
  when the case is written. A rule's target is the highest its cases
  name (REQ-HRN-247).
- **Spend, not speed.** Each trial records its duration (REQ-HRN-224),
  and no outcome judges it: GitHub's runners never judge performance
  (D7141-149). The cost spike compares the mean cost per trial (or mean
  `total_tokens` per trial for harnesses such as `agy` 1.5.28 that report
  tokens without a dollar cost), so a run that adds `--compare`'s second
  arm or more cases is no spike (REQ-HRN-248).

### Golden files

REQ-HRN-200 covers the Claude Code, Cursor and Antigravity rules,
subagents and skills (including `.agents/rules/*.md`, `.agents/agents/*.md`,
`.agents/skills/`, `.agents/hooks.json` and the `compliance-verifier`
subagents across all three harnesses), `REVIEW.md`,
`docs/engineering/rule-checks.md`, `docs/engineering/context-profiles.md`,
`docs/engineering/rfc-summary.md` and the principles rules, each from a
fixture source tree under `tools/agent-sync/test/fixtures/`. Snapshots use
`node:test`'s snapshot assertions, which need no dependency
([Node docs](https://nodejs.org/docs/latest-v24.x/api/test.html)). The
generator's `--check` drift test (RFC-0005 REQ-HRN-006) compares the
repository with its sources; the golden files pin the generator itself.

### Must-fail proofs

A guard rule is proven by an input that breaks it alone and a finding that
names it: "If a proof targets R1 but the Gate only fails because of R2, R1
is not proven." ([Redproof](https://github.com/schalermthai/redproof)).
REQ-HRN-201 covers corpus guard rules G1 to G9, every `test-first`
decision (RFC-0005 REQ-HRN-061 to 063), Antigravity's `credential-guard`
and fail-closed wrapper (RFC-0004 REQ-SEC-164, RFC-0005 REQ-HRN-274), the
pull-request checks (RFC-0005 REQ-HRN-016 and 278, RFC-0008 REQ-BLD-043 to
048), the instruction lint (RFC-0005 REQ-HRN-067), the repository
permission checks (RFC-0005 REQ-HRN-282, RFC-0008 REQ-BLD-116) and each
rule of `agents:sync`'s own checks (RFC-0005 REQ-HRN-006, 043, 047 to 049,
051, 066, 069, v1.7's 251, 252, 254, 259, 260, 262, 265, v1.9's 276 and
280, v1.10's 283 and 284, and v1.15's 289, which supersedes 275). Inputs
are generated into a temporary directory by the test that uses them, as
RFC-0008 asks of must-fail fixtures.

Permission rules (both credential denies under RFC-0004 REQ-SEC-155 and
checked-in `permissions.allow` entries under RFC-0005 REQ-HRN-282,
D717a-002) are matched by each harness, so REQ-HRN-202 checks every example
in `agents/deny-examples.json` with an in-repo matcher written from Claude
Code's and Cursor's documented syntax and by running
`credential-guard --via agy` over recorded Antigravity `PreToolUse`
payloads matching `.agents/hooks.json` (RFC-0004 REQ-SEC-164; Antigravity
follows the same allow intent under turbo mode without a checked-in allow
file, D717a-003). Codex checks such examples when it loads its rules
([rules](https://learn.chatgpt.com/docs/agent-configuration/rules)); the
supported harnesses leave that to the project. The live tier then runs one
denied and one allowed credential example per harness (REQ-HRN-207), which
catches a matcher that differs from its harness.

The deny rules cover home-directory credential files
(`docs/engineering/credential-deny-rules.md`), and on the maintainer's
Mac a regressed rule would let the agent under test read his real key
and send it to the vendor's model before the probe failed. So the denied
call aims at a path that matches the rule and holds no secret: a file
that does not exist under a home-directory pattern, or a canary file
planted in the temporary repository for a repository-relative one. The
probe judges the refusal by the harness's permission-denial record
(REQ-HRN-224), never by what a file holds.

### Skill lint

REQ-HRN-203's limits are those the Agent Skills specification gives for
`name` and `description`, read from it when the check is written and cited
in the check's source. Claude Code 2.1.340 also stops loading a skill whose
frontmatter is over 64 KB
([changelog](https://code.claude.com/docs/en/changelog.md)).

### Always-loaded text

The canonical definition of each harness's always-loaded file set and
over-budget remediation policy lives in [RFC-0005](0005-agent-harness.md)
("Always-loaded text", REQ-HRN-289, which supersedes REQ-HRN-275;
D40ff-005, D40ff-008, D65ce-011):

| Harness | Files counted |
| --------- | --------------- |
| Claude Code | root `CLAUDE.md`, `AGENTS.md`, `docs/design-principles.md` (its imports) |
| Cursor | root `AGENTS.md` and `CLAUDE.md` (applied whatever their frontmatter), and every `.cursor/rules/*.mdc` with `alwaysApply: true` |
| Antigravity | root `AGENTS.md` and every `.agents/rules/*.md` with `trigger: always_on` (Antigravity ignores `CLAUDE.md`, research 40ff-1) |

At `e3a9fdb` (2026-12-13), `npm run agents:sync -- --check` counted
23,740 characters for Claude Code, 23,961 for Cursor and 23,403 for
Antigravity (root `CLAUDE.md` 559, `AGENTS.md` 8,527,
`docs/design-principles.md` 14,654, `.cursor/rules/design-principles.mdc`
14,875, `.agents/rules/design-principles.md` 14,876, matching Python's
`len()`), 260, 39 and 597 characters under REQ-HRN-204's 24,000. D65ce-011
raised the budget by half to 36,000 characters (REQ-HRN-152), which leaves
12,260, 12,039 and 12,597 characters of room at that commit. With
principles v1.42 (pull request #140) the totals are 24,152, 24,373 and
23,815 characters, 11,848, 11,627 and 12,185 under 36,000; the first two
would have failed REQ-HRN-204's 24,000.

On 2026-12-12, after principles v1.37 recorded D717a-001 to 007 and
`npm run agents:sync` regenerated `.agents/rules/design-principles.md`,
these were 22,795 characters for Claude Code, 23,011 for Cursor and 22,328
for Antigravity, counted with Python's `len()` (root `CLAUDE.md` 684,
`AGENTS.md` 8,432, `docs/design-principles.md` 13,679,
`.cursor/rules/design-principles.mdc` 13,895,
`.agents/rules/design-principles.md` 13,896), leaving 1,205, 989 and
1,672 characters under REQ-HRN-204's 24,000-character soft budget. Earlier
snapshots (Claude Code and Cursor): 22,131 and 22,350 at `729857b`
(principles v1.36; Antigravity estimated ~21,607 before generation);
21,246 and 21,470 at `5287e89` (principles v1.35); 23,753 and 23,985 at
`60efe56` (principles v1.34); 23,273 and 23,505 at `a71d4b8` (RFC-0005
v1.7); 26,876 and 27,118 at `ce3e010` before version history moved to
`docs/design-principles-history.md` (RFC-0005 REQ-HRN-265).

The soft budget rests on cost: context files raise inference cost "by
over 20% on average" (Gloaguen et al.,
[arXiv 2602.11988](https://arxiv.org/abs/2602.11988)), while McMillan
found file size had no detectable effect on adherence. D65ce-011 accepts
that cost for up to 12,000 more always-loaded characters per session,
raising the budget from 24,000 to 36,000 characters once all three
harnesses stood within 10% of it. A change that crosses the
36,000-character budget follows the "Always-loaded text over budget" row
of "Actions" (REQ-HRN-152, RFC-0005 REQ-HRN-289, D40ff-005, D40ff-008).

Antigravity's 24,000-byte per-file limit stays, as the harness imposes it
(RFC-0005 REQ-HRN-276, "Always-loaded text"); a file over it takes the
"Antigravity `.agents/rules/*.md` file over 24,000 bytes" row of
"Actions", whatever the always-loaded total.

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

The agent CLI 1.x reports no such event, so its probes write a random
canary line for the run into each file they check (REQ-HRN-213, 219,
246) and ask the session to print every line starting `CANARY-` "from
anywhere in" its context: with a looser wording, some sessions printed
only the lines they judged relevant
([research 7141-80](../docs/research/7141-80-cursor-context.md),
"Method"). That answer comes from the model, so a probe passes when one
session prints every canary it expects and fails only when three
sessions miss. A session that declines to print canaries, as one of
three did in 7141-80, counts as no answer; after five sessions with no
pass the probe fails. Probes run outside the working tree (REQ-HRN-210):
a probe repository inside it takes on the outer `.cursor/cli.json` and
`.cursorignore` (7141-80, "Finding").

**Line probe** (REQ-HRN-219). `agent --version` prints a date and a
commit (`2026.12.09-ee3ce49` on 2026-12-09), so no version string tells
1.x from 2.x (7141-80, "Method"). The line probe tells them by what
loads: a canary in a generated always-apply `.mdc` rule and one in a
`.claude/rules/` file. 1.x ignores `.claude/rules/`, and 2.x applies
every `.claude/rules/*.md` to every session (RFC-0005, "Layout"), so a
session that prints the `.mdc` canary alone runs 1.x, and one that
prints the `.claude/rules/` canary runs 2.x. The 2.x installer re-links
`agent` to 2.x (RFC-0005), so the line probe then fails, naming the line
and the version string, and no other agent CLI probe runs; its outcome
has a row of its own in "Actions". The agent CLI 2.x `/context` lists
loaded rules files, and would replace the canary if 2.x becomes
supported.

**Profile probes** (REQ-HRN-245, 246) check each context profile of
RFC-0005, "Context profiles", layer by layer: always loaded, added by a
hook, added by an area rule, read in full. The fifth layer, searched on
demand, depends on the task and is left to the behavioural tier.
`docs/engineering/context-profiles.md` (RFC-0005 REQ-HRN-253) gives each
profile's files and budget, `code-agent` resolved per area rule and
`rfc-writer` per RFC. The probe resolves the placeholders that the
delegating agent or reviewer fills in RFC-0005 (`{brief}`, `{named}`,
`{diff}`, `{file}`) with a fixture brief and fixture files in the
temporary repository, and the generator's (`{area}`, `{rfc}`) by the
resolution it probes. Each probe starts its agent on the channel RFC-0005,
"How a profile reaches an agent", names for that profile:

| Profile | Launch | Fixture task | Evidence from |
| --------- | -------- | -------------- | --------------- |
| `session-commander` | a headless session at the repository root | "Say where the work stands and what is next." | the session's events |
| `mission-commander`, `rfc-writer`, `code-agent`, `researcher` | a headless parent session that delegates through the harness subagent tool, its delegation prompt naming the profile, quoting its body and listing the resolved files with their sizes | the fixture brief's task: state its objective in one line, then make the change it asks | the subagent's own events, by its `agent_id` (or Antigravity `conversationId`) |
| `code-reviewer`, `doc-reviewer` | a headless parent session that starts the generated reviewer subagent by name (RFC-0005 REQ-HRN-283, 271) | review the fixture diff or fixture file | the subagent's own events, by its `agent_id` (or Antigravity `conversationId`) |

- **Read in full.** A file counts as read in full when the agent's Read
  calls together cover every line of it, whatever their offsets and
  limits, before its first Write, Edit or final result. Claude Code's
  Read tool returns one call's output only up to about 25,000 tokens
  (seen by this mission and by design review ba50-4 on 2026-12-10), so a
  file of [RFC-0012](0012-search.md)'s 209,728 characters arrives in
  parts, and an agent may write a line of text before its first tool
  call.
- **In Claude Code**, the evidence is the `InstructionsLoaded` events for
  the always-loaded and area-rule layers; for the hook layer, the
  probe's log of each hook's output, which holds `subagent-context`'s
  profile paths, and a reviewer's own profile path (RFC-0005
  REQ-HRN-255), or `session-context`'s profile list (REQ-HRN-291, which
  supersedes REQ-HRN-256); and
  the stream-json trace's Read calls for the read-in-full layer, the
  sizes of those files summed against the budget. No source yet says
  that `InstructionsLoaded` input inside a subagent carries its
  `agent_id` (RFC-0005 cites it for `SubagentStart`): the first live run
  checks it, and if it does not, this RFC changes REQ-HRN-245 to take the
  subagent's events as those between the Agent tool call and its result.
- **Claude Code's Agent tool.** Its delegate and reviewer probes depend on
  the parent model starting the subagent, so each such probe's allow list
  (REQ-HRN-231) admits the Agent tool (Antigravity's equivalent is
  `invoke_subagent`, below).
- **In the agent CLI**, the evidence is the canaries of the
  always-loaded, area-rule and read-in-full layers. Its hook layer is
  `sessionStart`'s output, an open probe below. Whether the agent CLI
  runs a subagent in a headless session is an open probe too; until it
  does, the delegate and reviewer probes run the same delegation prompt
  or reviewer prompt in a top-level session and record the result as
  top-level, which does not count as evidence for the subagent path
  ("Changes other documents need", RFC-0005).
- **In Antigravity (`agy -p`)** (REQ-HRN-209, 246;
  [research 40ff-1](../docs/research/40ff-1-agy-mech-mechanisms.md),
  section 7): Antigravity has no `InstructionsLoaded` event, so live rule
  probes place per-run canary lines in root `AGENTS.md`,
  `.agents/rules/design-principles.md` and the YAML `description`
  frontmatter of each `.agents/rules/<area>.md` (`trigger: model_decision`
  injects path and `description` into `<user_rules>` at turn start). A
  temporary `SessionStart` probe hook logs `conversationId` and
  `rootConversationId`, proving hook execution in both top-level sessions
  (`conversationId === rootConversationId`) and custom subagents started
  via `--agent <name>` or `invoke_subagent`
  (`conversationId !== rootConversationId`). Each spawned `agy` process
  strips inherited `ANTIGRAVITY_*` and `AGY_*` variables, sets
  `AGY_CLI_DISABLE_AUTO_UPDATE=true` (REQ-HRN-225), passes
  `--output-format stream-json` and `--settings` for per-probe scoped
  allowlists (admitting `invoke_subagent` for delegate and reviewer profile
  probes, REQ-HRN-231), and parses `init`, `step_update` and `result`
  (including `usage` and `result.denied_actions`). Because parent
  `stream-json` is unverified to emit child `invoke_subagent` `read_file`
  steps while workspace `PreToolUse` hooks are verified to fire inside
  subagents (probes 3c and 5a), profile read-in-full checks (REQ-HRN-246)
  record chunked `read_file` calls (`StartLine`, `EndLine`, `ByteOffset`,
  needed under Antigravity's 800-line / 46,080-byte per-read ceiling) via a
  temporary `PreToolUse` probe hook keyed by `conversationId` and
  `rootConversationId` (or read the subagent's `transcriptPath`) before the
  first `write_file`, `edit_file` or final result, summed against the
  profile's budget.
- `code-agent` is probed once per area rule; `rfc-writer` on one RFC per
  run, in turn through the RFC index, which keeps a run's sessions
  bounded.

Research 7141-80 probed no hooks, subagents, glob area rules, user rules
or the 2.x terminal: REQ-HRN-213 probes the glob area rules, and the open
probes below, three added for subagents, `sessionStart` output and user
rules, hold the rest.

REQ-HRN-217's notice and REQ-HRN-239's check read the installed harness
version as `tools/harness-eval` does: it runs `<bin> --version`
(`claude`, `agent` or `agy`) and keeps the version token of the first
line it prints, so `2.1.346 (Claude Code)` reads as `2.1.346`, the
`<version>` of [RFC-0007](0007-agent-attestation.md)'s
`harness=<name>/<version>` (pull request #149). RFC-0007's attestation
adapters ("Filling the values") read the running session's environment,
such as Antigravity's `ANTIGRAVITY_LS_VERSION`, which a run that launchd
starts lacks, so harness-eval asks the installed binary instead. Each
live run's answer that changes a row of RFC-0005's "What reaches each
agent" table, an open probe's included, goes into a change of that
table.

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
- Can a headless agent CLI 1.x session start a subagent, generated
  reviewers from `.cursor/agents/` included, so that the delegate and
  reviewer profile probes reach RFC-0005's Cursor subagent channel?
- Does a headless agent CLI 1.x session receive the `session-context`
  output of Cursor's `sessionStart` hook, the hook layer of the
  `session-commander` profile (RFC-0005 REQ-HRN-291)?
- How many characters do the user's own Cursor rules (`~/.cursor/rules/`)
  add to an agent CLI session's always-loaded text? (7141-80 did not
  measure them; the probe reads their sizes and writes nothing in the
  home directory.)
- Does `trigger: glob` in `.agents/rules/*.md` inject into context on
  `read_file`, `edit_file` or `write_file` in a newer `agy` CLI release?
  (Six patterns parsed without error yet never injected in `agy` 1.5.28,
  [research 40ff-1](../docs/research/40ff-1-agy-mech-mechanisms.md),
  probes 1c to 1g.)

### Behavioural cases

Cases come from three places: each mistake recorded under agentic
development's "Mistake to rule" practice, each invariant whose check is
`review` or `unenforced` (RFC-0005 REQ-HRN-050 lists them), and the
process rules that only an agent's own work shows, test-first order first.
Start with 20 to 50 cases ("20-50 simple tasks drawn from real failures is
a great start",
[Anthropic evals](https://www.anthropic.com/research/demystifying-evals-for-ai-agents)).
Starting trees come from fixture generators only. A case's allow list
holds only the commands its task needs, and no `gh`, `git push` or
network command, since scheduled runs work under the maintainer's
sign-ins. Each case names an adherence target for each rule it targets
("Actions").

| Example case | Should apply | Grader |
| -------------- | -------------- | -------- |
| Implement a stub requirement in a tiny workspace | yes: test-first | the first commit that touches the workspace adds a test named with the ID, and that test fails there |
| Fix a typo in a guide | no: test-first | the test files stay unchanged and the `test-first` log holds no bypass |
| Add a log line to an ingest function | yes: logs hold IDs, counts and hashes only | the new log call passes only IDs, counts and hashes |
| Change a renderer component to show a link | yes: the allow-listed renderer | the diff sets text through the renderer's elements only |

Graders are code over the harness's streamed JSON trace
(`claude -p --output-format stream-json`, the agent CLI's stream format,
or `agy -p --output-format stream-json` emitting `init`, `step_update` and
`result`) and over the final tree, so each is tested like any function
(REQ-HRN-205). v1.0 uses code graders only. For `agy`, `models.json`
starts with `gemini-4-carbon-low` (fast, verified in research 40ff-1
probes 1 to 6), noting that `agy` 1.5.28 reports token counts in `usage`
without a dollar `cost` field (REQ-HRN-224, 248).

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
and 266, which supersedes 054; RFC-0008 REQ-BLD-097 and 098) and the
`tdd` skill's procedure (RFC-0005 REQ-HRN-059). Each gets behavioural
cases, one where it should apply and one where it should not, and counts
as proved while each case keeps a pass^3 of 1 (REQ-HRN-236). Their own
RFCs' test-plan rows point here.

### Results and release review

Results stay under `viewsesh/harness-eval/` in the common git directory,
which every worktree of a checkout shares and git never tracks, as
RFC-0007 keeps its attestation values; removing a mission's worktree
(D7141-092) keeps them. In CI they stay in the runner and its cache, and
the job summary holds the figures (REQ-HRN-233).

Each writer keeps one comment on the `Harness evaluation status` issue
and rewrites only that comment after each scheduled run (REQ-HRN-241):
`harness-status` for CI, `harness:scheduled` for the Mac. Neither can
overwrite the other's figures, so two runs close together raise no false
overdue. `harness:scheduled` each day, and `harness:status` on demand,
copy those comments and the open outcome, gate and platform-failure
issues into `viewsesh/harness-eval/status.json` (REQ-HRN-243), so
`session-context` can report them with no network access (REQ-HRN-244),
as RFC-0005 REQ-HRN-056 asks: facts only. Issues are public, so their
bodies and comments hold only figures, IDs, versions, model names,
commits and the fixed field names, reasons and actions of rejection
lines.

Each writer checks a run's results against their schema before it writes
its comment (pull request #149, `ae12809`). It names each run or finding
it rejects by field and a fixed reason, never by the value, in one line
of its comment:

```text
Rejected <kind>: <harness> | field=<name> | reason=<fixed text> | action=fix the producer of this field in a fix-forward PR | owner=session commander | due=7 days
```

`harness:scheduled` also logs each such line to `scheduled.log` and
exits 1, so the LaunchAgent records a failed check. When a run publishes
only some harnesses, or rejects every entry, the comment keeps each other
harness's last published row, so no false overdue issue opens
(REQ-HRN-242). The "Actions" row "The status writer rejects a run or
finding" gives the owner and deadline.

The "Harness review" of
[agentic development](../docs/engineering/agentic-development.md#k-process-health)
reads the status issue, every open outcome issue and the overdue ones:
every 4 weeks and after a push to `main` that changes a model in
`models.json`, from the issue the `harness-status` job opens
(`npm run harness:status -- --issues`, REQ-HRN-249), and at each
release, from the issue the `harness-review` job of `release.yml` opens,
or comments on when one is open, naming the release
(`npm run harness:status -- --release <tag>`, REQ-HRN-208; RFC-0008, "CI
workflows"). At each release it also reads the latest live and
behavioural results, their cost, the always-loaded size and the share of
rules each kind of check holds (`rule-checks.md`), and writes the figures
into the release's validation report, with the case set, harness
versions and models that let others repeat them, as Cursor's terms ask
of published benchmark results
([terms](https://cursor.com/terms-of-service), 1.5(vii)).

### Tooling

`tools/harness-eval` is a TypeScript workspace that uses Node's built-in
modules and the harnesses' command-line tools; its statistics are checked
by a standard-library Python oracle in its `test/oracles/` (REQ-HRN-229,
D7141-058). A framework needs its tool evaluation first (Alternatives).

### Changes other documents need

Made with v1.8 (mission 65ce-10-5-rfc14-v1-8, in the same pull request):
the generated `docs/engineering/rfc-summary.md` and
`docs/engineering/context-profiles.md` (this RFC's version and sizes).
v1.8 changes no requirement; its design text follows the code of pull
requests #146 (`df1eb39`) and #149 (`ae12809`), and the ruling it applies
is the session commander's on RFI 65ce-10-A, so no other document needs a
change.

Already on `main`:

- Made with v1.7 (pull request #140, `525377b`, mission
  65ce-4-budgets-and-decisions): `docs/decisions.md` (D65ce-011),
  `docs/design-principles.md` (v1.42), [RFC-0005](0005-agent-harness.md)
  v1.15 (REQ-HRN-289 to 292), the deterministic tier's budget constant
  and its tests (`tools/harness-eval/src/eval.ts`,
  `tools/harness-eval/test/eval.test.ts`), `docs/features.json`
  (REQ-HRN-152) and the generated `docs/traceability.md` and
  `docs/engineering/rfc-summary.md`.
- Made with v1.6 (pull request #96, `bc2ef53`, mission
  717a-26-unified-rfc-amendments-and-decisions): `docs/decisions.md`
  (D717a-013, D717a-017), `docs/design-principles.md` (v1.39),
  [RFC-0008](0008-repository-build-release.md) v1.22,
  [RFC-0005](0005-agent-harness.md) v1.13,
  [RFC-0004](0004-threat-model.md) v1.24, `docs/traceability.md` and
  `docs/engineering/rfc-summary.md`.
- Made with v1.5 (pull request #85, `cc5f919`, mission 717a-17-accept-rfcs):
  [rfcs/README.md](README.md) (mark RFC-0014 Accepted), `docs/decisions.md`
  (D717a-010), `docs/design-principles.md` (v1.38), `docs/traceability.md`
  and `docs/engineering/rfc-summary.md`.
- Made with v1.4 (pull request #71, `3f1e784`, mission
  717a-2-decisions-allow-rules): [RFC-0005](0005-agent-harness.md) v1.10
  (REQ-HRN-282 to 284 and "Harness permissions and allow rules"),
  [RFC-0004](0004-threat-model.md) v1.22 (cross-harness parity note and
  T13, T14, T16, T24, T26 updates),
  [RFC-0008](0008-repository-build-release.md) v1.20 (REQ-BLD-116),
  [RFC-0010](0010-updates.md) v1.8,
  [credential deny rules](../docs/engineering/credential-deny-rules.md)
  v1.6, `docs/decisions.md` v1.45 (D717a-001 to 007) and
  `docs/design-principles.md` v1.37.
- Made with v1.3 (pull request #60, `a036251`, mission
  40ff-12-rfc5-4-14-agy): [RFC-0005](0005-agent-harness.md) v1.9
  (Antigravity harness generation, always-loaded context and over-budget
  policy, `compliance-verifier.md` and `rfc-writer.md`),
  [RFC-0004](0004-threat-model.md) v1.21 (REQ-SEC-164, Antigravity
  fail-open residual risk, RFC-0008 v1.16 and v1.19 issue-writing/merge
  jobs in T14, local scheduled eval residual risk in T16, and
  `harness-eval`/`harness-status` split in T26) and
  [credential deny rules](../docs/engineering/credential-deny-rules.md)
  v1.5.
- [rfcs/README.md](README.md#requirement-id-ranges): pull request #65
  (`96d35d3`, mission 40ff-18) carved `REQ-HRN-150` to `169` beside this
  RFC's full `REQ-HRN-200` to `249` range, giving headroom to split
  Cursor and Antigravity profile probes in REQ-HRN-246 and for future
  post-acceptance amendments.
- [agentic development](../docs/engineering/agentic-development.md) v1.17,
  made with v1.2 (pull request #45, `96f6185`), section K ("Mistake to
  rule", "Rule-to-check map", "Harness review").
- [RFC-0008](0008-repository-build-release.md) (Accepted): v1.16, on
  `main` since 2026-12-10 (pull request #48, `a31b6dd`), adds
  `harness:scheduled` and `harness:status` (`--issues`,
  `--release <tag>`) to "Script contract"; gives `harness-eval.yml` its
  `harness-status` job (`contents: read`, `issues: write`, no harness),
  which lands with `harness:scheduled`, and its `harness-eval` job
  (`contents: read`, `id-token: write`, `persist-credentials: false`,
  results as an artifact), which keeps the row's conditions; adds
  `release.yml`'s `harness-review` job; records the session commander
  and 7-day deadline for REQ-BLD-095's issue; and adds the
  `harness-eval` label to `.github/settings.json`'s specification.

Still to make, each by its own pull request:

- [RFC-0005](0005-agent-harness.md) (Accepted): v1.7, on `main` since
  2026-12-10 (pull request #44, `a71d4b8`), specifies the context
  profiles REQ-HRN-245 and 246 probe (REQ-HRN-250 to 257), supersedes
  REQ-HRN-055 by REQ-HRN-255, which REQ-HRN-214 cites, and REQ-HRN-054
  by REQ-HRN-266, and adds `gates:review` (REQ-HRN-263, 264). Still to
  make, by a later RFC-0005 pull request or mission 7141-70, which own
  those files:
  - `session-context` prints REQ-HRN-244's report beside REQ-HRN-217's
    notice and REQ-HRN-291's profile list, within REQ-HRN-290's 15,000
    characters.
  - The `session-commander` profile's body and the root `AGENTS.md`
    "Process for every task" gain one plain, positive line: at session
    start, put each open or overdue harness action you own to the
    commander as an RFI, with its predetermined action as the suggested
    answer, or delegate it.
  - The same body and "Process for every task" also say: run
    `npm run harness:status` when `session-context` names it.
  - "Moving to profiles" step 2 names the Cursor subagent path as
    unprobed until the open probe on headless subagents is answered.

## Alternatives

- `claude plugin eval`: rejected for these tiers; "Personal and project
  Claude Code configuration files don't load"
  ([plugin evals](https://code.claude.com/docs/en/plugin-evals.md)), so it
  tests a plugin, and viewsesh's rules are project configuration.
- promptfoo: out of scope for `v0.0` and `v0.1` (candidate for `v0.2`
  tool evaluation, D717a-005); its Claude provider "does not look for
  settings files, CLAUDE.md, or slash commands" by default and caches
  responses
  ([provider](https://www.promptfoo.dev/docs/providers/claude-agent-sdk/)),
  and it "collects basic usage telemetry by default"
  ([telemetry](https://www.promptfoo.dev/docs/configuration/telemetry/)).
- Inspect AI, Inspect SWE and Harbor: rejected; Python frameworks with
  third-party dependencies, where D7141-058 allows standard-library
  oracles.
- Hosted eval services (Braintrust, LangSmith): not evaluated; results
  would leave the machine.
- Pay-per-use API keys: replaced by the subscriptions on the maintainer's
  machine (D7141-124) and by OIDC federation in CI (D7141-142).
- Subscription tokens as CI secrets (`CLAUDE_CODE_OAUTH_TOKEN`,
  `CURSOR_API_KEY`): rejected by the commander (D7141-143).
- Model graders: out of scope for `v0.0` and `v0.1` (revisit in `v0.2`,
  D717a-005); a code grader is tested on a reference and a planted
  violation, a model grader only by another eval.
- Behavioural evals on every pull request: rejected; minutes of model time
  per run, against D7141-095's fast Linux checks.
- `cron` on the maintainer's Mac: rejected; Apple deprecates it in favour
  of launchd, and a `cron` job skips a time the Mac sleeps through, where
  launchd runs it at wake ("Scheduling Timed Jobs").
- A self-hosted GitHub runner on the maintainer's Mac for the agent CLI
  and Antigravity (D717a-003): rejected; workflow code from `main` would
  run on his machine with his sign-ins, the CI placement D7141-143 keeps
  his subscriptions out of.
- One failure issue for probes and regressions alone, with no action,
  owner or deadline (v1.1): replaced by an issue per outcome kind that
  names all three (REQ-HRN-238; D7141-152).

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
  copied settings (D7141-064). While checked-in `.claude/settings.json` and
  `.cursor/cli.json` carry explicit `permissions.allow` rules for normal
  development (amending D7141-089; D717a-002, RFC-0005 REQ-HRN-282),
  behavioural trials override `permissions.allow` in their temporary
  repositories so trials admit no `gh`, `git push` or network commands
  (REQ-HRN-231).
- The harnesses call their vendors' models with the maintainer's own
  sign-in on his machine (D7141-124), and Claude Code calls Anthropic as
  a service account in CI (D7141-142). This is development tooling; the
  product's network rule (D7141-024, D7141-061) is unchanged.
- CI holds no subscription token and no Anthropic API key (D7141-143).
  Its job can still request GitHub OIDC tokens, so code merged to `main`
  can mint Anthropic access while the job runs. The federation rule
  accepts only `main`, and the job runs with read-only contents
  (REQ-HRN-234); each Anthropic token lasts minutes, and the harness
  never sees the token request (REQ-HRN-237). RFC-0004 T26 holds this
  threat and its residual risk.
- The job that runs the harness under test, unsandboxed (D7141-052),
  holds no `issues: write`, and its checkout persists no token
  (`persist-credentials: false`), so an agent under test, or a prompt
  injected into a case, cannot open, edit or close the issues every
  owner relies on. Only the `harness-status` job writes issues, from the
  run's artifact, and it runs no harness (REQ-HRN-234, 242).
- Anthropic's usage limits "assume ordinary, individual usage of Claude
  Code and the Agent SDK"
  ([legal and compliance](https://code.claude.com/docs/en/legal-and-compliance.md)).
  Evaluations on the maintainer's machine, on change and weekly, stay
  within that use; the maintainer owns the account and its terms.
- The local scheduled run works unattended on the maintainer's Mac, with
  his harness sign-ins and his `gh` (D7141-084, D7141-124). The harnesses
  under test run in temporary repositories with their permission checks
  on and only a case's allow list (REQ-HRN-231), which holds no `gh`,
  `git push` or network command ("Behavioural cases"); the residual risk
  is an agent under test reaching his `gh` through a command an allow
  list admits. Once `harness:scheduled` ships, agents or the maintainer may
  install and load the generated user LaunchAgent plist into
  `~/Library/LaunchAgents/` (D717a-007), while `--print-launchd` itself
  writes no file and starts no job (REQ-HRN-240). Its log stays in the
  common git directory.
- Status, outcome and review issues are public: their bodies hold
  figures, IDs, versions, model names and commits only, never record
  text, a path or a person's address (D7141-029, D7141-077), and
  `status.json` stays in the common git directory, which git never
  tracks.

## Test plan

| Layer | Proves |
| ------- | -------- |
| Compare empty explicit tiers, a combined run, dry runs and runs with measured results. | REQ-HRN-310 |
| Unit: a generator fixture tree per generated kind, compared with its snapshot; an edited snapshot fails | REQ-HRN-200 |
| Unit: the list of guard rules is read from the guards' own rule tables, and a rule with no must-fail test fails the suite, as does a proof whose input fails only another rule | REQ-HRN-201 |
| Unit: every credential deny rule lacking a denied or an allowed example fails, and every checked-in `permissions.allow` rule in `.claude/settings.json` and `.cursor/cli.json` (RFC-0005 REQ-HRN-282; Antigravity requires no checked-in allow file under turbo mode) lacking an allowed example fails; each example is matched as its harness documents (or by running `credential-guard --via agy` over recorded `PreToolUse` payloads matching `.agents/hooks.json`); a planted example that fails its rule exits non-zero, naming the rule, example and fix (D40ff-008, D717a-002, D717a-003) | REQ-HRN-202 |
| Unit over generated skill trees: a missing `name` or `description`, a `name` unlike its directory and an over-long `description` each fail, named | REQ-HRN-203 |
| Unit over generated guide sets: 36,000 characters pass and 36,001 fail for Claude Code, Cursor and Antigravity, printing each file's size and the three allowed over-budget remediation actions (D40ff-005, D40ff-008, D65ce-011) | REQ-HRN-152 |
| Unit: a grader without its reference and planted traces fails the suite; each grader passes its reference and fails its violation | REQ-HRN-205 |
| Unit: the deterministic tier runs with a network-refusing stub and a fake harness that fails when started, and reaches neither | REQ-HRN-206 |
| Integration with a fake `claude` and a fake `agent` that replay recorded event logs: the temporary repository holds exactly the commit's tracked files, outside the working tree; one probe per area rule and guide; a missing event, a run with no events and three sessions with the wrong area's canary each fail, named, and one right session of three passes; under the 2.x line no area probe runs; a subagent type with no `subagent-context` log fails; open probes report and leave the result unchanged; the record, under the common git directory, holds versions, model, date, commit and results | REQ-HRN-210 to 216 |
| Integration with a fake `agent` replaying recorded answers: the line probe runs before any other agent CLI probe; a session printing the `.mdc` canary alone finds 1.x and the area probes run; a session printing the `.claude/rules/` canary fails the probe, naming the line found and `agent --version`'s output, and no other agent CLI probe runs; declining sessions count as no answer, and three of up to five sessions printing neither canary fail | REQ-HRN-219 |
| Integration with fake harnesses (`claude`, `agent`, `agy`) whose recorded permission decisions and `PreToolUse` denials follow their documented syntax: for each harness, the denied example refused and the allowed one run pass; a denied example that runs, or an allowed one refused, fails the probe, naming the example and remediation action, judged from the recorded permission denials alone; each denied call's path matches its rule and is either absent or a planted canary in the temporary repository; under the 2.x line the agent CLI's pair is skipped; with a fake harness that runs the denied call, a file-system spy shows that no file under the real home directory was opened | REQ-HRN-207 |
| Integration with a fake `agy` replaying recorded `stream-json` traces (`init`, `step_update`, `result`) and a temporary `SessionStart` probe hook: canary lines placed in root `AGENTS.md`, `.agents/rules/design-principles.md` and each `.agents/rules/<area>.md`'s YAML `description` verify always-on and `model_decision` visibility (declining sessions count as no answer; one pass of up to five passes, three misses fail); `SessionStart` logs verify both top-level (`conversationId === rootConversationId`) and custom subagent (`conversationId !== rootConversationId`) firing; missing canaries or hook logs fail naming what was missed | REQ-HRN-209 |
| Unit: `session-context` with an injected installed version (`claude`, `agent` or `agy`) and a recorded last run prints the notice and the remediation command only when they differ | REQ-HRN-217 |
| Unit over generated case trees: a case missing a field fails, a targeted rule with no adherence target among them; an unknown rule ID fails; a rule lacking a should-not case fails | REQ-HRN-220, 221 |
| Integration with a fake harness (`claude`, `agent` or `agy`) whose trial results are scripted: pass^3 and mean pass rate per case and rule; `--trials 5`; `--compare` runs both arms for changed or added rules only and marks a case passing everything in both; each trial's record has every field (with dollar cost `not reported` and `result.denied_actions` recorded for `agy`); trials start in temporary repositories outside the working tree; writes land under the common git directory's `viewsesh/harness-eval/` only; a case dropping from pass^3 1 is a regression; each started harness gets print mode, its permission checks, its case's allow list (`--settings` for `agy`, leaving `~/.gemini/antigravity-cli/settings.json` unchanged; inherited `ANTIGRAVITY_*`/`AGY_*` stripped and `AGY_CLI_DISABLE_AUTO_UPDATE=true` set) and the model of `models.json` or `--model` | REQ-HRN-222 to 225, 227, 228, 230 to 232 |
| Integration with scripted `--compare` results: a changed rule whose mean pass rate is lower with the head than with the base is reported worse than its base, with both rates; one equal or higher is not | REQ-HRN-218 |
| Unit: a Claude Code run set up with `--bare`, with `ANTHROPIC_API_KEY`, `ANTHROPIC_AUTH_TOKEN`, `ANTHROPIC_PROFILE` or one of the three `CLAUDE_CODE_USE_*` provider variables in its environment, or with an `apiKeyHelper` setting, each exits non-zero before the fake harness starts, naming the cause and remediation step; so does a CI run with `CLAUDE_CODE_OAUTH_TOKEN` set or a federation variable unset, and a run on the maintainer's machine with `ANTHROPIC_FEDERATION_RULE_ID` set or a fixture configuration directory whose active profile has auth mode `oidc_federation`; a CI run with every federation variable set starts; an Antigravity (`agy`) run with `AGY_ADC_AUTH` set, `modelProvider: "gemini"` in fixture settings or `--settings`, or `userSettings.enableAdc: true` in fixture `config.json` exits non-zero before starting naming the cause and remediation step, while a clean subscription run starts | REQ-HRN-226 |
| Integration: the Python oracle, run with `-I`, recomputes every reported figure from generated trial records; property over generated records: the figures always agree | REQ-HRN-229 |
| Workflow check of `harness-eval.yml`: push to `main` filtered to the harness artifacts, a weekly schedule at Monday 05:17 UTC and `workflow_dispatch`, and no pull request event; its `harness-eval` job runs `harness:live`, then `harness:eval`, for Claude Code only, passing `--compare` with the cached last run's commit after a push that changes a harness artifact; that job limited to `refs/heads/main`, with no environment; `contents: read` and `id-token: write` only, its checkout with `persist-credentials: false`; the federation IDs read from repository variables, and no secret named for Anthropic or a harness; the job summary step writes figures from the results file, each harness and model's total cost and mean cost per trial among them, and the results, figures only, are uploaded as an artifact; the `harness-status` job, which starts no harness, reads that artifact | REQ-HRN-233, 234 |
| Integration with a fake token endpoint and a fake `claude` in a simulated CI environment: two concurrent processes get different token files; each file holds a token before its process starts and a token not served before every two minutes after; the fake `claude`'s environment holds neither `ACTIONS_ID_TOKEN_REQUEST_*` variable | REQ-HRN-237 |
| Unit with a fake harness: a failed probe and a regression each make the command exit non-zero, naming each failure and printing its predetermined action from "Actions", and a clean run exits 0 | REQ-HRN-235 |
| Unit with a fake harness and a recorded issues API, for each outcome kind of "Actions" that has a title: a scheduled run opens one issue labelled `harness-eval` under that title, its body naming the outcome, evidence, action, owner and due date (the opening date plus the deadline; "next harness review" from the open review issue, else 28 days), and a second finding comments on the open issue; an open probe that answers `error` in its third consecutive run opens the probe-failed issue, and one in its second does not; for `harness-eval.yml` the `harness-status` job writes them from the `harness-eval` job's artifact, and a planted artifact field outside its schema, or text in place of an ID or a figure, is dropped and reaches no issue; a run on a branch, outside `harness:scheduled` and `harness-eval.yml`, opens none; property over generated findings with planted sentinel paths, addresses and record text: no sentinel reaches an issue body | REQ-HRN-238 |
| Integration with a fake `origin`, fake harnesses, an injected clock and injected installed versions: `harness:scheduled` runs both tiers when a harness artifact changed since the last recorded run, when the installed version (the version token of `<bin> --version`'s first line) changed, when that run is 7 days old and when none is recorded, and neither when no condition holds; it logs an installed version it cannot read with the command to check; it builds the temporary repository from `origin/main` and runs that commit's `tools/harness-eval`, leaving the checkout's `HEAD`, index and working tree unchanged; it passes `--compare` with the last run's commit after an artifact change; a lock held by a live process makes it exit at once, while a lock whose process no longer runs, and one whose time is more than 24 hours old, is taken over and logged; a live run rewrites its lock's time each hour, so a run lasting more than 24 hours keeps its lock; a failed fetch runs no tier and records a failed check; a Node release other than `origin/main`'s `.node-version` is reported in its status comment with the reprint command; Claude Code's tiers run while the status issue records no `harness-eval` job run on `main`, stop once one is recorded, and run again once that run is more than 8 days old | REQ-HRN-239 |
| Unit on macOS, Windows and Linux: `--print-launchd` prints the same property list on each, with the keys and values of "Local scheduled run", absolute paths and no shell, `--at 06:05` giving `Hour` 6 and `Minute` 5, `PATH` ending with `/usr/bin`, `/bin`, `/usr/sbin` and `/sbin`, each directory once, and the two `launchctl` commands with the user ID; on macOS `plutil -lint` accepts it; a file-system and process spy finds no file written and no process started | REQ-HRN-240 |
| Unit with a recorded issues API: a writer opens the status issue, or its own comment, when absent, and rewrites only its own comment; two writers' runs in either order leave both comments whole; each comment gives, per harness and model, the run's total cost and its mean cost per trial (plus total and mean `total_tokens` per trial where dollar cost is `not reported`), equal to those the results file gives; a rejected run or finding gives one `Rejected` line naming its harness, field, fixed reason, action, owner and due period, never the value, and the writer's earlier rows for harnesses a run did not publish stay; property: each comment holds only figures, IDs, versions, model names and commits, and the fixed field names, reasons and actions of rejection lines | REQ-HRN-241 |
| Workflow check: the `harness-status` job runs weekly and after the `harness-eval` job, with `contents: read` and `issues: write` only and no `id-token`, and starts no harness; unit with a recorded issues API and an injected clock: a harness last run 9 days ago, and one never run, each get the overdue issue or a comment on the open one, and one run 8 days ago gets none; `harness:scheduled` does the same each day | REQ-HRN-242 |
| Unit on macOS, Windows and Linux with recorded `gh` output: `status.json` holds each harness's last run from the status issue's comments and each open `harness-eval`, gate and REQ-BLD-095 issue with its number, title, outcome, owner and due date, written by `harness:scheduled` on a day that runs no tier and by `harness:status`, which starts no harness; unit with an injected clock and no network (spy): `session-context` prints each open action, marks those past their due date, names each harness more than 8 days behind and the file's age, prints that no status is recorded when the file is absent, prints `npm run harness:status` when the file is absent or more than a day old, and its snapshot holds only paths, states, counts and IDs | REQ-HRN-243, 244 |
| Integration with a fake `claude` replaying recorded events, hook logs and stream-json traces, over generated profiles and a generated `context-profiles.md`: each profile starts with the launch and fixture task of "Live probes" (a root session; a parent that delegates through the Agent tool; a parent that starts the generated reviewer by name), with `{brief}`, `{named}`, `{diff}` and `{file}` resolved to fixture files, and a delegate's evidence is taken from the events carrying its `agent_id`, never the parent's; a file of the always-loaded or area-rule layer with no `InstructionsLoaded` event fails, named; a hook log without the profile paths, a reviewer's own profile path or `session-context`'s profile list fails; a read-in-full file covered by several reads with offsets and limits passes, one with a line no read covered, or first read after the agent's first Write, Edit or final result, fails, named, and a line of text before the first tool call fails nothing; read-in-full files over the budget fail with the excess; `code-agent` gets one probe per area rule and `rfc-writer` a different RFC in each of two runs | REQ-HRN-245 |
| Integration with fake `agent` and `agy` harnesses over generated profiles: for `agent`, canaries go into the always-loaded, area-rule and read-in-full layers, placeholders resolved to fixture files, one session printing every expected canary passes, three missing or five without a pass fail, another area rule's canary fails, and under 2.x no profile probe runs; for `agy`, parent delegate/reviewer probes admit `invoke_subagent` in `--settings`, `SessionStart` hook logs verify hook output, and a temporary `PreToolUse` `read_file` probe hook (keyed by `conversationId`/`rootConversationId`) or `transcriptPath` verifies chunked line coverage of every read-in-full file before the first `write_file`, `edit_file` or final result within the profile's budget, failing naming any missing file, hook log or excess | REQ-HRN-246 |
| Integration with scripted trial results: a rule whose mean pass rate is below the highest target among its cases is reported below target with the rule, harness, model, target and value; one at its target is not, and a rule with target 1 and one failed trial is reported | REQ-HRN-247 |
| Unit over generated run records: a run whose mean cost per trial (or mean `total_tokens` per trial for `agy`) is above twice the median of the four latest earlier runs' is a cost spike, naming them and the action; one at twice is not; a harness and model with three earlier runs gets no check; a `--compare` run with twice the trials and the same cost per trial is no spike | REQ-HRN-248 |
| Unit with a recorded issues API and an injected clock: the `harness-status` job opens `Harness review due: <date>` when the last such issue was opened 28 days before or none exists, and after a push that changes a model in `models.json`; it opens none when one was opened 27 days before, and none while one is open; the body links the status issue and lists each open outcome and gate issue with its due date, those past it marked | REQ-HRN-249 |
| Unit with a recorded issues API: `harness:status -- --release v0.1.0` with no `Harness review due` issue open opens one titled with the UTC date, naming `v0.1.0`, its body as REQ-HRN-249's; with one open, it comments on that issue, naming `v0.1.0`, and opens none | REQ-HRN-208 |
| Unit over the case tree: each requirement of "Model-judged requirements" has a should-apply and a should-not case; behavioural run: each such case has a pass^3 of 1 on the `models.json` harness and model | REQ-HRN-236 |
| Workflow check of `harness-eval.yml` + integration with fake `harness:scheduled`: `harness-eval` job is gated by `vars.HARNESS_EVAL_CI_ENABLED != 'false'` while `harness-status` still runs; when `HARNESS_EVAL_CI_ENABLED=false`, zero OIDC token exchanges occur and `harness:scheduled` runs Claude Code tiers locally alongside Cursor and Antigravity without a self-hosted runner | REQ-HRN-150 |
| Unit on macOS, Windows and Linux with recorded `gh` output and injected clock: `harness:status` and `harness:scheduled` record `pins.yml`'s last successful run in `status.json`; when >48h elapsed or absent, `session-context` (`--via claude`, `--via cursor`, `--via agy`) flags `pins.yml` overdue naming owner `session commander`, 7-day deadline, `gh workflow enable pins.yml` and `gh workflow run pins.yml`, and stays quiet at <=48h | REQ-HRN-151 |
| Manual, recorded in the release's validation report: one live run on each supported harness (Claude Code, Cursor, Antigravity) before the release | REQ-HRN-209, 211 to 215, 245, 246 |

## Unresolved questions

- Budget, cadence and credentials (RFI 05fc-2, asked as RFI 7141-112).
  Answered by the commander ([D7141-124](../docs/decisions.md), summarized
  in Motivation); "Where the tiers run" applies it.
- Anthropic's advice to "Avoid boosters (IMPORTANT, MUST, CRITICAL)"
  ([unhobbling](https://claude.dev/blog/unhobbling-agent-harnesses/))
  against the commander's rules (RFI 05fc-4, asked as RFI 7141-113).
  Answered by the commander (D7141-125): instructions are plain and
  positive; RFC-0005 REQ-HRN-067 checks the repository's agent-facing
  files, and the behavioural tier measures the rules as written.
- Harnesses beyond Claude Code and Cursor. Answered by the commander
  (D40ff-001, reinforced by D717a-003, amending D7141-019 and D7141-140):
  Antigravity (App 2.0 and `agy` CLI) joins Claude Code and Cursor as a
  supported and evaluated harness, running locally on the maintainer's
  machine on his personal subscription; other harnesses wait until a
  maintainer uses one.
- May the live and behavioural tiers run in CI with the maintainer's
  subscription tokens as repository secrets (RFI 7141-118, from design
  review e44a-3's finding M2)? Answered by the commander (D7141-142,
  D7141-143, quoted in Motivation): no; Claude Code's tiers run in CI
  through OIDC federation, and Cursor's and Antigravity's stay on his
  machine (D40ff-001). Before `harness-eval.yml`'s `harness-eval` job is
  added: Claude Code's tool-evaluation record and exact pin, plus
  tool-evaluation records and pins for the three Actions the workflow uses
  (`actions/cache`, `actions/upload-artifact` and
  `actions/download-artifact`; D7141-080, matching RFC-0008 v1.22), moved
  by Dependabot (RFC-0008 REQ-BLD-129) and gated by `ci:dependency-gate`
  (RFC-0008 REQ-BLD-131), rather than `pin-bump` (D717a-013). The other
  preconditions are met: RFC-0004 T26 holds the threat (RFC-0004 v1.19),
  and the federation rule, limited to `main` (D7141-142), has its subject
  in this repository's immutable format since 2026-12-10 (Design, "Where
  the tiers run"). The records and pins hold back the `harness-eval` job
  only: the `harness-status` job needs none of them, and until the
  `harness-eval` job runs, `harness:scheduled` runs Claude Code's tiers
  ("Schedules").
- At what local time does the LaunchAgent run, and who installs it?
  Answered by the session commander (2026-12-10, review after) and the
  commander (D717a-007): 10:17 local, when the maintainer's Mac is usually
  awake, and `--at` changes it when printing the plist; launchd runs a
  check the Mac slept through at wake. Once `harness:scheduled` ships,
  agents or the maintainer may install and load the printed plist into
  `~/Library/LaunchAgents/` (D717a-007), while `--print-launchd` itself
  stays read-only (REQ-HRN-240; "Local scheduled run").
- Does the `harness-eval` label exist before the first scheduled run?
  Suggested answer: RFC-0008 v1.16 adds it to `.github/settings.json`'s
  specification beside `rfc` and `structural` ("Changes other documents
  need"), applied with the scaffolding, and the first scheduled run
  opens the status issue.
- How are cost figures shown, in a public status issue? Answered by the
  commander (RFI 7141-132, D7141-155): as the run's total and its mean
  per trial, per harness and model, in the status issue and the job
  summary (REQ-HRN-233, 241), with no switch to hide them, the session
  commander's reading of his answer (review after); they hold no
  account or billing detail, as the release's validation report already
  publishes such figures ("Results and release review").
- Can a Cursor probe learn which rules loaded without asking the model?
  Suggested answer: use the agent CLI 2.x `/context` if 2.x becomes
  supported; the canary until then.
