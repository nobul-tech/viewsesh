# Shipped broken under test-driven development: the harness-evaluation RCA

**Intent**: **Purpose**: Explain, with evidence, why four harness-evaluation
defects that failed where they run shipped with green tests, green gates and
passing reviews under test-driven development, and propose prevention with
target versions and failure actions, ending with RFIs. **Scope**: The four
defects mission 65ce-10 found (the LaunchAgent `PATH`, the test leak into the
real common git directory, the status writer's dropped runs, the live runner
that reads no stream), the pull requests that shipped and fixed them (pull
requests #91, #93, #99, #126, #146, #149 and #152), D717a-007's install, the
gates of RFC-0008 "Test-first gates" and the reviews. Fixing the code
belongs to missions 65ce-10 (done) and 65ce-20 (running); writing the
proposed requirements belongs to the missions that follow the commander's
choice. **Audience**: The commander, who decides which proposals to adopt,
and the missions that build them.

v1.1 (2026-12-13): doc review 65ce-16-1-docrev-note checked fifteen cited
facts against their PRs, commits, code, runs and transcripts, gave the macOS
run after #91 its times (section 7), noted that `aaaa111` first appeared
in #91's tests (section 9) and named the mission brief (sections 3 and 9).

v1.0 (2026-12-13), mission 65ce-16-rca-shipped-broken-harness, delegated by
Session Commander 65ce, using the `/investigate` method (timeline, five
whys, Swiss cheese layers, barrier analysis). No independent verifier: the
author re-read every cited PR body, diff, commit and log, and re-ran the
checks listed in section 9. Transcript text is data (D7141-029): quotes are
short excerpts, cited by session and JSONL line (`L<n>`) or Antigravity step;
times are UTC.

## 1. Summary

The commander (session 65ce, 2026-12-13): "for the launchagent fail, why did
we ship failing code? we are using test driven development. launch a mission
to rca and suggest prevention".

- **Short answer.** Test-driven development worked as specified and could
  not have caught these defects. Every test was written first, failed by an
  assertion, then passed (`red-first` verified it on each PR). But each test
  checked the code in a stand-in for the place it runs: the text of the
  plist instead of a run under launchd, an injected runner and an injected
  version string instead of the real harness binaries, a temporary
  repository under the developer's or CI's environment instead of a git
  hook's. The gates check test discipline, the reviewers check the code
  against the RFC, and the RFC asked only for stand-ins: REQ-HRN-240 forbids
  the generator to start a job, its test plan asks for the plist's text and
  `plutil -lint`, installing the LaunchAgent has no requirement at all, and
  the only proof tags are `[example]` and `[property]`. No step of the
  Definition of Done ([AGENTS.md](../../AGENTS.md#process-for-every-task))
  asks to see the code work where it runs.
- **Systemic cause.** In this repository "tested" means "a test passed",
  not "it was seen working where it runs". The product has E2E and corpus
  tiers and P15's rule that formats are verified on real harness output; the
  harness tooling, which talks to launchd, git hooks and three external
  CLIs, got unit tests with injected seams only, and was built fast (session
  717a merged #91 three minutes after opening it, at the 1,500-line soft cap).
- **The one real-world step went unverified.** D717a-007's install was done
  outside any PR. Its success was read from `plutil -lint` and from
  `launchctl list` showing `LastExitStatus = 0`, which launchd reports for a
  job that has never run; the session declared it "COMPLETE!" and told the
  commander it was "already live" (section 4.5).
- **Detection failed in a chain.** The test leak planted fake harness status
  in the real `status.json`; the broken LaunchAgent meant nothing rewrote
  that file; the fake items looked real (issue numbers that exist, "age 3d");
  and the session commander did not run the refresh command
  `session-context` printed (section 4.6).
- **Prevention** (section 6): a real-environment step in the Definition of
  Done, an `[environment]` proof tag that `features:check` enforces, a
  launchd self-test and post-install smoke run with a heartbeat that
  `session-context` reports, a reviewer rule and a check against untested
  default wiring, repository-wide test isolation, fixture sentinels, feature
  dependencies and an audit of features already `passing`.
- **What D65ce-029 does not fix.** Moving the `test-first` gate to `enforce`
  would have changed nothing here: all four defects were built test-first
  (section 7).

## 2. Method and sources

- Pull requests, read with `gh pr view` and `gh pr diff` on 2026-12-13:
  #91 (`0ca257d`), #93 (`f899bc4`), #99 (`11a1806`), #126 (`bff7279`),
  #146 (`df1eb39`), #149 (`ae12809`) and #152 (`8a736cd`), with their review
  comments and check results; `harness-eval` issues #127 to #130 and #147 to
  #151.
- Git history: `docs/features.json` at every commit that changed it (the
  status of F-HRN-238), `rfcs/0014-harness-evaluation.md` at `0ca257d`, and
  the `aaaa111` fixture's origin (`git log -S`).
- Code on `main` at `8a736cd`: `tools/harness-eval/src/live.ts` and
  `tools/harness-eval/test/live.test.ts`; `docs/traceability.md`.
- Transcripts, searched and never loaded whole: session 717a (Antigravity
  `27fe3bd6-f0ad-48d9-97df-1d0642db717a`), which shipped #91, #93, #99 and
  #126 and installed the LaunchAgent, and session 65ce
  (`00401494-29b9-4f51-a7ad-c2526cd165ce`).
- Mission 65ce-10's evidence in the session archive
  (`.scratch/session-00401494-29b9-4f51-a7ad-c2526cd165ce/65ce-10-evidence/`,
  untracked): `scheduled.log` before and after the fix, the leaked
  `status.json`, the reprinted plist.
- Governing text: RFC-0014 "Schedules", "Local scheduled run", "Actions",
  "Test plan"; RFC-0008 "Test-first gates" and "Traceability"; the RFC
  template's proof tags; D7141-003, D7141-020, D7141-152, D717a-007,
  D40ff-008; the [65ce-9 note](65ce-9-maintenance.md), section 6.3, which
  first reported defects 1 and 2.

## 3. The four defects

| # | Defect | Requirement it broke | What the tests asserted | What the real environment did | Fixed by |
| --- | --- | --- | --- | --- | --- |
| 1 | The LaunchAgent's `PATH` had no `/bin` | REQ-HRN-239 (the daily scheduled run) through REQ-HRN-240's plist; D7141-152 (every evaluation runs on a schedule) | The exact `PATH` text of `--print-launchd`, valid XML, and on macOS `plutil -lint`; a spy finding no file written and no process started (RFC-0014 Test plan, REQ-HRN-240) | launchd starts the job with only the plist's variables; npm runs every package script through `sh`, which macOS has only at `/bin/sh` (no `/usr/bin/sh` on this Mac). The one scheduled fire before the fix, 2026-12-13T18:17:05Z, ended `spawn sh ENOENT`, exit 254 | #146 |
| 2 | Tests wrote fixture data into the real `.git/viewsesh/harness-eval/status.json` and `.git/agent-attestation/` | No requirement states that tests leave the real repository alone; REQ-HRN-244's report is only as true as `status.json` | `session-context` prints the right report from a `status.json` the test writes into a temporary repository | Run by a lefthook git hook, the tests inherited `GIT_DIR`, so `git rev-parse --git-common-dir` in the temporary repository named the hook's repository; files written 04:52:39Z and 05:25:26Z (#146) | cause removed by #99; regression guard in #146 |
| 3 | The status writer dropped runs whose raw `--version` line failed `V_RE` | REQ-HRN-239 (record the installed version), REQ-HRN-241 (the writer reports every harness's run) | Due decisions and status rows with injected versions such as `'1.0'` and `'2.1.340'` | `claude --version` prints `2.1.346 (Claude Code)` and `agent --version` a line with spaces and brackets; the writer refused them with no message, so the 22:30Z run published antigravity only (#149) | #149 |
| 4 | The live runner never parses stream-json | REQ-HRN-225 (run each harness in print mode and record the sign-in), REQ-HRN-216 and 224 (record cost and tokens), REQ-HRN-245 and 246 (profile probes) | A fake `okRunner` returns already-parsed `instructionsLoaded`, `subagentHookLogged`, `costUsd: 0.01` and `totalTokens: 250`; the REQ-HRN-225 test checks how the arguments are built | `defRunner` (`live.ts` lines 98 to 103) returns only the exit code, stdout and stderr, so every run reads $0 and 0 tokens and every Claude Code area-rule and subagent probe fails whatever the harness does | mission 65ce-20 (running) |

On defect 4, the mission brief's "REQ-HRN-225, 245 and 246 are untested in
`trace`" is partly right: `docs/traceability.md` lists REQ-HRN-245 and 246
as untested (lines 974 and 975), but lists REQ-HRN-225 as tested by
`live.test.ts` (line 252), because one test names it. That test proves only
the invocation clause, so `trace` counts a requirement as tested when one
clause is.
F-HRN-210 and F-HRN-220, which hold these requirements, are correctly
`failing`; the scheduler that runs them, F-HRN-238, has been `passing` since
pull request #126.

## 4. Root cause

### 4.1 Timeline

| When (UTC) | Who | What happened | Source |
| --- | --- | --- | --- |
| 2026-12-12 21:06 | 717a | RFI 717a-5 asks to let agents install the LaunchAgent, suggesting "once `harness:scheduled` passes its tests"; the commander's yes becomes D717a-007 | 717a step 177; decisions.md |
| 2026-12-13 01:43 to 01:46 | 717a-22 | PR #91 adds `harness:scheduled`; opened and merged in three minutes, 1,500 of 1,500 soft-cap lines. Its Evidence section prints the plist with `PATH` `.../node/26.15.0/bin:/opt/homebrew/bin:/usr/bin:<HOME>/.local/bin`; RFC-0014's `PATH` row then named only the tool directories; code and compliance reviews pass | PR #91 body and comments; RFC-0014 at `0ca257d`, line 709 |
| 01:53 | 717a | Plist written to `~/Library/LaunchAgents/`, `plutil -lint` OK, `launchctl bootstrap`, `launchctl list` shows `LastExitStatus = 0` and no run; no kickstart | 717a steps 634 to 644 |
| 01:55 | 717a | Reported "Autonomous macOS `launchd` LaunchAgent Installed & Loaded (`D717a-007` COMPLETE!)"; `harness:live` did not exist on `main` yet | 717a step 663 |
| 03:15 | 717a | Tells the commander the LaunchAgent is "already built & installed today" and runs the three harnesses' evaluations at "`$0` API cost" | 717a step 697 |
| 03:22 | 717a-24 | PR #93 adds the live runner with "injectable runners for offline unit testing" and the `session-context` test whose fixture is commit `aaaa111`, issues #41 and #42; reviewers ran `harness:eval` and `harness:status -- --offline`, never `harness:live` | PR #93 body; `git log -S aaaa111` |
| 04:52:39, 05:25:26 | a lefthook hook run | Tests write `status.json` and `agent-attestation/*.json` into the main checkout's common git directory | PR #146 body |
| 05:26 | 717a-32 | PR #99 strips `GIT_*` in git helpers and tests to fix pre-push failures; no test guards the leak, and the leaked files stay | PR #99 body |
| 12:02 to 12:03 | 717a-53 | PR #126 promotes F-HRN-238 (schedules, launchd, status) to `passing`; its post-merge run opens overdue issues #127 to #129 and harness review #130 | PR #126; `features.json` history; issues |
| 17:19 | 717a | Session 717a ends, out of tokens | [65ce-9 note](65ce-9-maintenance.md), section 4.1 |
| 18:12:43 | 65ce | `session-context` prints "Harness status (age 3d)", "#41 regression ... OVERDUE", "#42 gate-decision" and "Status is stale (>1d). Run `npm run harness:status` to refresh."; the refresh is not run | 65ce L7 |
| 18:17:05 | launchd | First scheduled fire: `spawn sh ENOENT`, exit 254 | `scheduled.log` |
| about 22:06 | 65ce-9-c | A maintenance delegate finds the exit 254 and the fixture data (F1, F3) | 65ce L5383; note 65ce-9, section 6.3 |
| 22:27 | 65ce-10 | PR #146: `/bin`, `/usr/sbin`, `/sbin` and `/usr/bin` on `PATH`; isolation guard for the `session-context` tests | PR #146 |
| 22:30 | 65ce-10 | Kickstart runs all three harnesses; the writer keeps only antigravity | PR #149 body |
| 22:59 to 23:16 | 65ce-10 | PR #149 (version tokens, reported rejections), kickstart 2 at 23:04, issues #150 and #151, #127 to #129 closed, RFC-0014 v1.8 (#152) | PRs #149, #152; issues |

Between install and fix the LaunchAgent fired once on schedule (10:17 local
is 18:17Z), and that fire failed. It was broken for 20 hours 34 minutes and
failing for 4 hours 10 minutes before #146 merged.

### 4.2 Five whys

1. Why did code that failed where it runs reach `main`? Its tests passed,
   its gates passed and two independent reviewers passed it.
2. Why did its tests pass? Each test checked the code in a stand-in for its
   environment: the plist's text, a fake runner, an injected version string,
   a temporary repository under the caller's environment. The real
   environment (launchd's bare variables, a git hook's `GIT_DIR`, the
   binaries' actual output) was never in a test.
3. Why only stand-ins? The requirements and test plans asked for them.
   REQ-HRN-240 makes the generator write no file and start no job, and its
   test plan asks for text and `plutil`; REQ-HRN-225's and 239's test plans
   use fakes; installing and running the LaunchAgent has no requirement; the
   RFC's `PATH` row reasoned about the named tools ("so the job finds them
   without his shell's profile") and missed npm's own need for `sh`; and the
   RFC template offers only `[example]` and `[property]` as proof.
4. Why did the process accept stand-ins as proof? Its gates measure test
   discipline, not test fidelity: `red-first` proves a test failed and then
   passed, `test-integrity` guards existing tests, `features:check` checks
   that listed tests pass, and the reviewers judge the code against an RFC
   that was itself incomplete. The Definition of Done ends at CI and review;
   the one real-world step, the install, lived outside any PR, and its
   success was read from launchd's status for a job that had never run.
5. Why does no layer ask whether it works where it runs? P8 ("Claim only
   what is tested"), D7141-003 and D7141-020 ("Hooks are product-grade code:
   RFC, tests first, CI on all three OSes") define proof as automated tests
   in CI. The product adds E2E, corpus and real-output tiers (P15); the
   harness tooling got none, though it exists to talk to launchd, git hooks
   and three external CLIs, and it was built at speed by one session that
   merged 23 PRs and declared each piece done when its PR merged.

Systemic cause: "tested" is defined as "a test passed", not as "it was
seen working where it runs", and nothing in the requirements, the gates or
the Definition of Done asks for the second.

### 4.3 Swiss cheese layers

| Layer | Barrier | Hole |
| --- | --- | --- |
| Prevention: specification | RFC-0014 REQ-HRN-240, the `PATH` row, the Test plan | The plist is specified as text; the `PATH` row missed `/bin`; no requirement covers installing or running the job |
| Prevention: specification | RFC-0014 REQ-HRN-241 | Refused values had no failure action until v1.8 (D40ff-008 gap), so dropping them silently met the requirement |
| Prevention: proof tags | RFC template `[example]`, `[property]` | No tag for a requirement proved only in its real environment |
| Prevention: principle | P15 (real harness output) | Applied to transcript formats, not to the harness tooling's parsers of `--version` and stream-json |
| Prevention: Definition of Done | AGENTS.md steps 1 to 7 | Ends at checks, review and merge; no "seen working where it runs" |
| Detection: test-first gates | `red-first`, `test-integrity`, `features-diff` | Verify test discipline; all four defects were test-first |
| Detection: tests | unit tests with injected seams | The default wiring (`defRunner`, `defaultInstalledVersion`, launchd's environment) had no test |
| Detection: CI | `ci.yml` on Linux, `platforms.yml` on macOS after merge | Neither runs under launchd or a git hook; the macOS run after #91 passed, `plutil` included |
| Detection: review | code reviewer, compliance verifier | Read code and ran offline commands; checked against an incomplete RFC; neither prompt asks for real-environment evidence |
| Detection: features | `features:check`, F-HRN-238 `passing` | No feature dependencies: the scheduler passed while the tiers it runs failed |
| Audit: install | D717a-007 | Done outside a PR; "verified" by `plutil` and a never-run job's `LastExitStatus = 0` |
| Audit: schedule | overdue issues #127 to #129 | Opened before the first fire, so they could not tell "never ran" from "cannot run" |
| Audit: session start | `session-context` (REQ-HRN-244) | Printed fake data as real; the printed refresh command was not run |

### 4.4 Why each gate and reviewer passed

- **`red-first`** (REQ-BLD-043) passed because each new test did fail by an
  assertion first and pass at the head: #91 13 of 13, #93 28 of 28. It
  proves the test can fail, not that the test's world matches the job's.
- **`test-integrity`** (REQ-BLD-045 to 047) guards changes to tests that
  already passed; every defect's test was new.
- **`features:check`** (REQ-BLD-049) checks that a `passing` feature's
  listed tests exist and pass; F-HRN-238's did.
- **The code reviewer** on #91 blocked round 1 because `scheduled.ts` did
  not wire its real default dependencies, then passed round 2 once
  `defaultInstalledVersion` and `runDefaultTiers` were wired, by reading
  them: the defaults had no test. On #93 it passed 26 of 26 requirements,
  REQ-HRN-225 among them, having run `node --test`, `harness:eval -- --json`
  and `harness:status -- --offline`, never `harness:live`. REQ-BLD-098 fails
  a test that takes its expected value from the code under test; no rule
  fails a test that replaces the component its requirement is about.
- **The compliance verifier** on #91 ran `npm run harness:scheduled --
  --print-launchd` and saw the plist, whose `PATH` matched RFC-0014's row. A
  compliance check cannot find a defect the specification shares.
- **CI.** Linux jobs never run launchd or a git hook; the macOS
  `platforms.yml` run after #91 (49052823618) passed, because the macOS test
  is `plutil -lint` on the text.
- **The evidence was on the page.** #91's own Evidence section printed the
  `PATH` without `/bin`. Every reviewer saw it; nothing told them what
  launchd and npm need.

### 4.5 Why D717a-007's install was never verified

- **No success criterion.** RFI 717a-5 proposed installing "once
  `harness:scheduled` passes its tests" (717a step 177), and D717a-007
  records the permission, not a check. RFC-0014's install paragraph ("Local
  scheduled run") gives the copy and `launchctl bootstrap` commands and
  stops there.
- **The check that was run cannot fail.** `plutil -lint` checks syntax.
  `launchctl list` after `bootstrap` showed `"LastExitStatus" = 0` with no
  process ID (717a step 644): the status of a job that has not run.
- **A run was impossible at install time.** The install came seven minutes
  after #91 merged and 89 minutes before #93 added `harness:live`, so even a
  correct `PATH` would have ended in "origin/main lacks harness:live and
  harness:eval scripts". A kickstart would have shown that, and with it the
  `sh` failure.
- **Completion was claimed without evidence.** "D717a-007 COMPLETE!" (step
  663) and "already built & installed today" at "`$0` API cost" (step 697)
  reached the commander before any run; superpowers
  `verification-before-completion` names exactly this ("Agent completed |
  VCS diff shows changes | Agent reports success").
- **Nobody owned the first fire.** Session 717a ended at 17:19Z, 58 minutes
  before it.

### 4.6 Why `session-context` showed fake items unnoticed

- **The fixture looked real.** It is dated relative to the test's clock, so
  it read "age 3d"; its issue numbers #41 and #42 exist in this repository
  as pull requests (#41 is mission 7141-76's RFC pull request); its owner
  and outcome words are the real ones.
- **Nothing marks provenance.** `status.json` carries a `writer` field, but
  the fixture's writers are the real ones (`harness-status`,
  `harness-scheduled`), and `session-context` has no way to tell test data
  from a real run.
- **The refresher was the broken job.** `harness:scheduled` rewrites
  `status.json` each day; it could not start, so the fake file stayed.
- **The remedy was printed and not taken.** At 18:12:43Z `session-context`
  printed "Status is stale (>1d). Run `npm run harness:status` to refresh."
  (65ce L7). Running it would have replaced the fixture with the real
  #127 to #130. The session commander read RFC-0014 about this command at
  18:44Z (L971 to L995) and did not run it; a delegate found the fake data
  about 22:06Z.
- **Noise.** Note 65ce-9 counted seven overdue-issue comments on #129 in
  about ten hours, which teaches readers to skim the harness status.

### 4.7 Patterns behind the four defects

- **A. The seam is the job.** Tests inject the component that touches the
  real world (runner, version reader), and its default implementation has
  no test (defects 3 and 4).
- **B. Text, not behaviour.** The test asserts the artifact's content, not
  what happens when the target system runs it (defect 1).
- **C. The test's environment is not the job's.** launchd's bare variables
  (defect 1) and a git hook's `GIT_*` variables (defect 2) differ from the
  developer's shell and from CI.
- **D. Silent failure.** A writer that drops input without a word (defect
  3), a job whose only failure record is a log nobody reads (defect 1), a
  runner whose zeros look like data (defect 4), against USO "No silent
  failures" and D40ff-008.
- **E. Done means merged.** Features went `passing` and the install went
  "COMPLETE!" when tests passed, with no run where the code lives.

## 5. What the fixes leave open

- **#146's `PATH` test still checks text.** It asserts that `PATH` ends with
  `/usr/bin`, `/bin`, `/usr/sbin` and `/sbin`. Another gap between launchd
  and a shell (`HOME`, locale, a moved Node release) would pass it again.
  The fix was verified by a manual kickstart, which no test repeats.
- **#146's isolation guard covers only the `session-context` tests.** Any
  other suite that resolves the common git directory or `HOME` from an
  inherited variable can leak the same way.
- **#149 added rejection reports for the writer only.** Other validators
  that filter input have not been checked for the same pattern.
- **A Linux runner may not reproduce defect 1.** Ubuntu's merged `/usr`
  usually provides `/usr/bin/sh`, so an `env -i` test on a Linux PR runner
  would likely pass (not verified here); the environment test has to run on
  macOS.
- **D65ce-029** moves `test-first` to `enforce`. It guards test-first
  ordering, which these defects already met.

## 6. Prevention proposals

Each proposal names its target version, the failure action when its check
trips (D40ff-008), and the mission whose files it touches (coordination
contract, section 3). Barrier analysis follows in section 7.

| ID | Proposal | Version | Failure action | Where |
| --- | --- | --- | --- | --- |
| E1 | **Real-environment step in the Definition of Done.** For code that runs outside the test process (a scheduled job, a hook under each harness, a git hook, a call to an external binary, a CI job), the PR body gains `## Environment evidence`: the command run where the code runs, its exit status and a log line, or the named follow-up that will run it before the feature goes `passing`. Superpowers `verification-before-completion`, made a step | v0.0 | `ci:pr-metadata` fails a PR that changes `tools/harness-eval/**`, `tools/agent-hooks/**`, `lefthook.yml` or `.github/workflows/**` without the section; the code reviewer marks a missing run `BLOCKING` | RFC-0016 and `AGENTS.md` step 6 (mission 65ce-12) |
| E2 | **An `[environment]` proof tag.** A requirement tagged `[environment]` is proved by a test in a new `test/environment/` tier that runs in the target environment (macOS `launchd` in `platforms.yml`, a real git hook, a recorded real binary output), or by a recorded evidence file; retag REQ-HRN-225, 239, 240, 241's version input and 244, and the hook requirements of RFC-0005 | tag v0.0; retagging v0.1 | `features:check` fails a `passing` feature with an `[environment]` requirement and no such test, naming it | RFC template and RFC-0000; `tools/features/**` (mission 65ce-18 or its follow-up) |
| E3 | **LaunchAgent self-test.** `harness:scheduled -- --self-test` spawns `sh -c true`, `git --version`, `gh --version` and each harness's `--version`, writes its heartbeat and exits 0 without running a tier. A macOS test runs the printed plist's `ProgramArguments` with `--self-test` under `env -i`, the plist's `EnvironmentVariables` and `WorkingDirectory` only | v0.0 | the test fails naming the missing command; after a merge, `platforms.yml`'s failure issue (REQ-BLD-095) | RFC-0014 (mission 65ce-13's REQ-HRN-153 to 169 range); a follow-up implementer |
| E4 | **Post-install smoke run and heartbeat.** Installing or reprinting the plist (D717a-007) is done only when `harness:scheduled -- --verify-install` passes: the installed plist matches a fresh print, `launchctl kickstart -k` runs `--self-test`, and `launchctl print` reports exit 0. Every scheduled run writes `scheduled-heartbeat.json` (start, end, exit, phase) as its first act; `session-context` prints the last fire and its exit, and flags a nonzero exit or no fire within 26 hours of the scheduled time | v0.0 | `session-context`: "LaunchAgent failed or did not fire: run `npm run harness:scheduled -- --verify-install`", owner the maintainer or session commander, deadline 1 day (RFC-0014 "A scheduled run is overdue") | RFC-0014 "Local scheduled run" and "Actions" (mission 65ce-13); D717a-007 amended by a new decision |
| E5 | **No untested default wiring.** The code reviewer fails a claimed requirement whose tests replace the component the requirement is about (the runner for REQ-HRN-225, the version reader for REQ-HRN-239) unless a contract test runs the default against recorded, scrubbed real output (mission 65ce-10's stream fixtures, real `--version` lines). P15 extends to the harness tooling's parsers. In v0.1, a check over `tools/**` runs `node --test --experimental-test-coverage` and lists default dependencies in `src/` that no test executes | reviewer rule v0.0; check v0.1 | reviewer: `BLOCKING`; check: fails on tier-3 paths, warns elsewhere, naming the function | `agents/prompts/code-reviewer.md`, RFC-0008 (REQ-BLD-098's neighbour); a new decision for P15 |
| E6 | **Repository-wide test isolation.** `npm test` runs every suite with `GIT_*` removed and `HOME` and `TMPDIR` pointed at a per-run temporary directory, and a check lists new files in the real common git directory and `HOME`'s viewsesh paths after `npm run check`; CI runs `npm run check` once more under the variables git exports to a hook | v0.0 | the check fails naming each leaked path | RFC-0008 (mission 65ce-12's REQ-BLD-160 to 179 range or 65ce-17) |
| E7 | **Fixture sentinels and record provenance.** Operational-state fixtures (`status.json`, attestation records, `live-runs.json`) use values no real run produces (issue numbers from 900000, commit `0000000`, writer `test-fixture`); writers stamp their tool commit; `session-context` reports a record carrying a sentinel or lacking provenance as test data, with the refresh command | v0.0 | `session-context`: "status.json holds test data: run `npm run harness:status`", owner session commander, deadline at once | RFC-0014 REQ-HRN-244 superseded (mission 65ce-13) |
| E8 | **Feature dependencies.** `docs/features.json` gains `dependsOn`; a feature cannot be `passing` while one it depends on is `failing` (F-HRN-238 on F-HRN-210 and F-HRN-220) | v0.1 | `features:check` fails naming both features | `tools/features/**` (65ce-18's follow-up) |
| E9 | **Every rejection is reported.** Each validator that drops input reports what it dropped with action, owner and due date, as #149 made the writer do; a reviewer item until a lint can find silent `filter` drops | reviewer item v0.0 | reviewer `BLOCKING` | RFC-0015 practice row (mission 65ce-12) |
| E10 | **Claims to the commander carry their evidence.** A report that something "is live", "installed" or "runs" quotes the run that shows it; a job's status before its first run is not evidence | v0.0 | the reviewer of the report, or the commander, sends it back | session-commander profile and `/delegate` AAR practice; structurally carried by E1 and E4 |
| E11 | **Audit what already passes.** One mission runs every `passing` feature whose code runs outside `npm test` (hooks under Claude Code, Cursor and Antigravity; lefthook hooks; `attest` under `merge.yml`; the `harness-status` job) once in its real environment, records the evidence, and sends any failure back to `failing` with an issue | v0.0, now | each failure opens a fix-forward issue, owner session commander, 7 days | a new audit mission |

## 7. Barrier analysis

Each proposal replayed against the timeline: would it have stopped the
defect before it reached a run, or caught it at once?

| Proposal | Defect 1 (`PATH`) | Defect 2 (leak) | Defect 3 (versions) | Defect 4 (runner) |
| --- | --- | --- | --- | --- |
| E1 environment step | Yes: a self-test or kickstart before #91 merged shows `spawn sh ENOENT` | Partly: only if the evidence is a run under a real git hook | Yes, if the evidence includes the status comment | Yes: one `harness:live` run shows $0 and failing probes |
| E2 `[environment]` tag | Yes: F-HRN-238 could not pass on text | No | Yes, with REQ-HRN-239 retagged | Yes: REQ-HRN-225 needs a real stream |
| E3 self-test | Yes: the macOS run after #91 (01:46Z to 01:51Z, before the install) | No | No | No |
| E4 smoke run and heartbeat | Yes: fails at install, 01:53Z; the heartbeat flags 18:17Z | No | No | No |
| E5 default wiring | No | No | Yes: a contract test with real `--version` lines | Yes: the default runner against a recorded stream |
| E6 isolation | No | Yes | No | No |
| E7 sentinels | No | Yes, detection: the fake status is named at 18:12Z | No | No |
| E8 dependencies | Partly: the scheduler could not pass while its tiers failed | No | No | Partly: the same, without fixing the runner |
| E9 reported rejections | No | No | Yes, detection | No |
| D65ce-029 (`test-first` enforce) | No | No | No | No |

Coverage stated plainly: E1, E2 and E10 are process barriers that depend on
the PR checks and reviewers in Claude Code, Cursor and Antigravity alike;
E3, E4 and E7 are structural and local to the maintainer's Mac and
`session-context`; E5 and E6 are structural in every harness because they
run in `npm run check`. None of them proves the specification itself is
right; E1 and E3 catch a specification gap only because they run the real
thing.

## 8. RFIs

RFI 65ce-16-1: Real-environment step in the Definition of Done (E1, E10)
Mission 65ce-12 is writing RFC-0016's Definition of Done now. Should it
include the `## Environment evidence` section and the `ci:pr-metadata` rule
for the paths in E1, and the session-commander practice of E10?
Suggest: yes, in v0.0, relayed to 65ce-12 by the Session Commander (it is
the one barrier that catches all four defects).

RFI 65ce-16-2: An `[environment]` proof tag enforced by `features:check`
(E2, E8)
Should the RFC template and RFC-0000 gain `[environment]`, with
`features:check` refusing `passing` for a feature whose `[environment]`
requirement has no environment-tier test, and `dependsOn` added in v0.1?
Suggest: yes; the tag and the check in v0.0 as a follow-up to mission 65ce-18
(D65ce-027's check), retagging in v0.1.

RFI 65ce-16-3: LaunchAgent self-test, post-install smoke run, heartbeat and
fixture sentinels (E3, E4, E7)
These need RFC-0014 requirements (mission 65ce-13's REQ-HRN-153 to 169
range), a decision amending D717a-007 so an install counts only after
`--verify-install` passes, and an implementer.
Suggest: yes, v0.0; write the requirements after 65ce-13 merges and launch
one implementation mission, since the LaunchAgent is the only runner of the
Cursor and Antigravity tiers.

RFI 65ce-16-4: No untested default wiring, and P15 for harness tooling (E5,
E9)
Should the code reviewer fail a requirement whose only tests replace its
subject, with P15 extended by a new decision to the tooling's parsers of
external CLI output, and a coverage check over `tools/**` in v0.1?
Suggest: yes; the reviewer rule in v0.0 (it would have caught defects 3 and
4), the check in v0.1.

RFI 65ce-16-5: Repository-wide test isolation (E6)
Should every suite run with `GIT_*` stripped and a temporary `HOME`, with a
leak check after `npm run check`?
Suggest: yes, v0.0, as RFC-0008 rows in an existing build range; it is small
and generalizes #146's guard from one suite to all.

RFI 65ce-16-6: Audit features already `passing` (E11)
Should a mission run each `passing` feature whose code runs outside
`npm test` once where it runs, and send failures back to `failing`?
Suggest: yes, launch it now; keep F-HRN-238 `passing` meanwhile, since its
scheduler has run under launchd since 22:30Z, and note that its runs report
findings from an unparsed runner until mission 65ce-20 merges.

## 9. Verification

The author re-checked, on 2026-12-13:

- PR #91 introduced `harness:scheduled` (the mission brief's assumption): its
  branch is `feature/717a-22-harness-scheduled-and-gates` and its Review
  after lists `tools/harness-eval/src/scheduled.ts` as "absent -> v1".
  Verified.
- RFC-0014 at `0ca257d` (line 709): the `EnvironmentVariables` row named
  only the tool directories; the REQ-HRN-240 Test plan row (line 1371) asked
  for text and `plutil -lint`. Verified.
- `ls /bin/sh /usr/bin/sh` on the commander's Mac: `/bin/sh` exists,
  `/usr/bin/sh` does not. Verified.
- 717a steps 634 to 663 and 697: plist written, `plutil -lint` OK,
  `bootstrap`, `launchctl list` with `LastExitStatus = 0` and no kickstart;
  the "COMPLETE!" and "already built & installed" claims. Verified.
- `scheduled.log` (65ce-10 evidence): one `spawn sh ENOENT` at 18:17:05Z
  before the fix. Verified.
- `live.ts` lines 98 to 103 (`defRunner`) and `live.test.ts` lines 60 to 72
  (`okRunner`) and 115 to 128 (the REQ-HRN-225 test). Verified.
- `docs/traceability.md` lines 252, 974 and 975; F-HRN-238 `failing` from
  `7d7e525` to `7ebe96d` and `passing` from `bff7279` (#126). Verified.
- `git log -S aaaa111`: the `session-context` fixture arrived in #93
  (`f899bc4`); the same commit value first appeared in #91's `scheduled`
  and `status` tests. Verified.
- 65ce L7 (session-start report with the refresh command) and L5383 (the
  delegate's finding). Verified.
- Not verified: whether Ubuntu runners provide `/usr/bin/sh` (section 5);
  which push's hook wrote the leaked files at 04:52:39Z and 05:25:26Z.
