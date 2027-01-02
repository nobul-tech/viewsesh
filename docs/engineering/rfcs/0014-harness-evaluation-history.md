# RFC-0014 Version history: Harness evaluation

- Supplement to: [RFC-0014](../../../rfcs/0014-harness-evaluation.md)
- Normative status: Non-normative reference (requirements live exclusively in
  RFC-0014)

Archived version entries (`v1.0` through `v1.15`) for RFC-0014 under
`D8326-004`. The latest three versions (`v1.16` through `v1.18`) stay inline
in RFC-0014.

## Versions

- v1.15 (2026-12-30, `#473`; no requirement changed, `D7141-041`): cites
  `D1062-009` in place of superseded `D7141-095` and RFC-0008
  `REQ-BLD-239` in place of superseded `REQ-BLD-095` across prose and
  retained Accepted `REQ-HRN-243` (`D1062-001`, zero behavioral or ID
  changes), narrows the `### Actions` platform-failure row to the required
  Windows and Ubuntu jobs of `platforms.yml` (RFC-0008 `REQ-BLD-237`,
  `240`), and archives `v1.12` in
  [0014-harness-evaluation-history.md](0014-harness-evaluation-history.md).
- v1.14 (2026-12-30, `#425`; no requirement changed, `D7141-041`): registers
  the eight offline-isolated issue-governance behavioural cases
  (`tools/harness-eval/cases/iss-*.json`, `ISS-1` to `ISS-5`, Accepted
  [RFC-0041](../../../rfcs/0041-github-issue-governance.md) `REQ-ISS-017`
  and [RFC-0042](../../../rfcs/0042-hook-issue-preflight.md) `REQ-HOK-610`),
  records the offline-only relative `"gh"` exception across
  `### Behavioural cases` and `## Security and privacy`, documents `#425`
  offline replay/probe proof pending `#371` (`F-HRN-220`), Codex local
  synthetic probe scope
  (`#216`/`#334`), `#431` Codex and OpenCode runner enrollment (`D8efc-004`),
  and `F-HOK-601` (`REQ-HOK-607`) unverified-surface reach plus `D2882-024`
  CLI/TUI vs Desktop/App separation alongside `F-ISS-004` and `F-HOK-602`
  under `### Schedules` and `### Behavioural cases`, updates stale
  `REQ-HRN-263, 264` to `REQ-HRN-081, 263` (`D1062-001`), keeps every frozen
  `REQ-HRN-*` row intact, and archives `v1.11` in
  [0014-harness-evaluation-history.md](0014-harness-evaluation-history.md).
- v1.13 (2026-12-29, mission Mdc3a-001-rfcs-0014-0015-0016-cleanup, review
  after): applies `D1062-001`/`REQ-GOV-026` non-behavioral reference cleanup
  across active prose and retained Accepted requirements `REQ-HRN-202`,
  `REQ-HRN-217`, `REQ-HRN-244` and `REQ-HRN-245` (zero behavioral or ID
  changes); replaces legacy `RFI` citations with governing `D*` IDs, updates
  superseded `D7141-089`/`D7141-092`, `REQ-HRN-010`/`256`/`258`–`260`,
  `262`/`282` and `REQ-BLD-044` citations to active successors (adding
  `docs/engineering/active-decisions.md` and `tools/governance/` to Harness
  artifacts and `governance:sync` `REQ-GOV-060`/`071`/`075` in Must-fail
  proofs), clarifies open reserved slots `166` to `169` under `REQ-HRN-153`
  to `169`, and archives `v1.10` in
  [0014-harness-evaluation-history.md](0014-harness-evaluation-history.md).
- v1.12 (2026-12-22, mission M8326-019-lean-rfc-heavyweights, review after):
  completes the `D8326-004`, `D8326-010` and `D8326-014` lean refactor and
  companion supplements while keeping every normative requirement and
  `### Live-loading tier` verbatim; extracts `## Test plan` into
  [0014-harness-evaluation-test-plan.md](0014-harness-evaluation-test-plan.md)
  (`TC-0014-01`), moves historical always-loaded character snapshots and six
  answered questions into
  [0014-harness-evaluation-reference.md](0014-harness-evaluation-reference.md)
  (`REF-0014-02`, `REF-0014-03`), moves remaining document-change items into
  [0014-harness-evaluation-rollout.md](0014-harness-evaluation-rollout.md)
  (`REF-0014-01`), archives `v1.9` into
  [0014-harness-evaluation-history.md](0014-harness-evaluation-history.md)
  (`Versions`), standardizes all five companion supplement headers, adds
  `## Supplements` before `## Sources`, and restores the inline `RFC-0010`
  link for `rfc-summary.md` `Out:` parity.
- v1.11 (2026-12-21, mission M8326-004-shared-harness, review after):
  applies Commander Decision `D8326-004` without changing any normative
  requirement or `REQ-HRN-*` row; moves ASCII diagrams into
  [0014-harness-evaluation-diagrams.md](0014-harness-evaluation-diagrams.md),
  completed document-change checklists into
  [0014-harness-evaluation-rollout.md](0014-harness-evaluation-rollout.md)
  and archived version history (`v1.0` to `v1.8`) into
  [0014-harness-evaluation-history.md](0014-harness-evaluation-history.md),
  and updates remaining four-harness prose (`Summary`, `Harness artifacts`,
  `Schedules`, `Local scheduled run` and `Unresolved questions`) to include
  Codex and Cursor agent CLI 2.x.
- v1.10 (2026-12-21, mission Mae92-004-rfc0014 for M8326-004-shared-harness,
  review after): consolidates RFC-0014 across all four supported harnesses
  (Claude Code, Cursor agent CLI 2.x, Antigravity and Codex); updates the
  Requirements range note to include `REQ-HRN-310` while keeping `153` to
  `169` reserved for `#201` recovery (`154` and `155` retired to RFC-0019
  `HCU-014`/`015`, `153` and `156` to `165` allocated here, and `166` to
  `169` open for `#176` after prerequisites); reconciles the seven `#201`
  shared evaluation proposals (`REQ-HRN-153`, `156` to `161`) from
  `65ce-13-rfcs` (`34f37b3e`) with review-round-1 outcome deadlines
  (`D65ce-055`) and `#275` items 1 to 5; adds `REQ-HRN-162` to `165`
  (seven-stage deterministic, live and behavioural grading with the
  93-ack/3-page negative control; physical-limit enforcement replacing
  administrative reading caps; outcome, quota, timeout and auth-failure
  precedence with unavailable dollar cost distinct from zero; and
  author-neutral evaluation with author-label swap testing); preserves the
  `2432` handoff self-report probe and negative-control ASCII art; and
  documents `#176` scheduled-runner prerequisites (`D65ce-040`) and the
  Codex trial profile (`D2882-027`). Existing Accepted IDs (`REQ-HRN-152`,
  `202`, `207`, `213`, `219`, `246`) stay intact until their replacements
  are adopted (`D7141-041`).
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
  [717a-5](../../research/717a-5-age-gated-dep-updates.md)). Doc review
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
  research [40ff-1](../../research/40ff-1-agy-mech-mechanisms.md)) to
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
  ([research 7141-80](../../research/7141-80-cursor-context.md));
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
  research [7141-71](../../research/7141-71-agent-harness.md), sections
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
