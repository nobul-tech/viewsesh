# Session 65ce work plan

One list of this session's decisions, delivered work, missions and open
work, so no detail is lost across missions and sessions (D65ce-030).
Decisions live in [decisions.md](../../decisions.md); this plan points to them.
It is [issue #226](https://github.com/nobul-tech/viewsesh/issues/226) and
moves to `docs/plans/completed/` when that issue closes. The scope lock
applied to session 65ce (D65ce-072, D65ce-075, D2882-011).

v1.5 (2026-12-16, mission 2882-110-test-first) records the scanner fix
for #265 and #294.

v1.4 (2026-12-16, mission 2882-109-governance) reconciles the handoff,
merged work and remaining dependencies with the issue queue.

v1.3 (2026-12-15), session 2882: clarify the scope lock, remove private
names (D2882-009) and link the [Codex recovery plan](../216-codex-bootstrap.md).

v1.2 (2026-12-14), session 2882: move #216 to v0.0 under D2882-001.

v1.1 (2026-12-14), mission 65ce-28: open work now lives in the issue queue
(D65ce-045), so this plan cites each open item as its issue number with a
condensed form of the issue body (D65ce-046) and keeps no open item of its
own; the file takes its issue's number (RFC-0015 REQ-PRC-100). v1.0
(2026-12-13), Session Commander 65ce (session
`00401494-29b9-4f51-a7ad-c2526cd165ce`).

## Decisions this session

| IDs | Subject | Target |
| --- | ------- | ------ |
| D65ce-001 | Single-file import in v0.2; v0.1 imports folders | v0.1, v0.2 |
| D65ce-002 | Cursor in v0.1 is the agent CLI; Agents and IDE apps in v0.2 (product ingest) | v0.1, v0.2 |
| D65ce-003 | Clean up worktrees whose work is done | v0.0 |
| D65ce-004 | Bundled documents ship as stand-ins in Wave 5F-4 | v0.1 |
| D65ce-005 | F-ING-006 re-audited, back to failing | v0.1 |
| D65ce-006 | CLI single-file ingest stays in v0.1, specified in v0.2 | v0.1, v0.2 |
| D65ce-007, 008 | Per-harness engineering RFCs; two-step requirement-to-harness mapping and generated matrix | v0.1 |
| D65ce-009 | Codex development support, retargeted by D2882-001 | v0.0 (was v0.2) |
| D65ce-010 | REQ-UPD-009 test waits deterministically | v0.0 |
| D65ce-011, 013 | Context budgets being hit raised by 50%; placeholder files count | v0.0 |
| D65ce-012, 014, 015 | One standard for hidden code points: strategy B plus LRM, RLM, ALM | v0.1 |
| D65ce-016 | Progress-entry format | v0.0 |
| D65ce-017 | REQ-UI-236 gates the v0.1 release | v0.1 |
| D65ce-018 | Forge 8.0.1's dependency tree approved now (30-day exception) | v0.1 |
| D65ce-019 to 023 | RFC-0016 change-delivery lifecycle; parser and `pr:preflight`; PR hook in every harness; verdicts in the body; `pr-ship` rewrite | v0.0 |
| D65ce-024 | Limited-scope Anthropic API PR review (partly reverses D717a-001) | v0.0 |
| D65ce-025 | aitools artifacts as overridable suggestions; repo decisions and RFCs override aitools and superpowers | v0.0 |
| D65ce-026, 027 | Progress format enforced; progress-tracking research; features proved as RFC tags say | v0.0 |
| D65ce-028 | Each harness's evaluation launch specified in its engineering RFC | v0.1 |
| D65ce-029 | `test-first` gate to `enforce`; `gates.yml`; RFC-0016 specifies decision rollout and observe-to-enforce | v0.0 |
| D65ce-030 to 034 | Note 65ce-9 accepted; M1 now; worktree removal rule; spike branches and workflows deleted; local backlog cleaned | v0.0 |
| D65ce-035 | Cursor agent CLI 2.x is the development harness; 1.x unsupported (product ingest unchanged) | v0.1 |
| D65ce-036, 037 | macOS `.DS_Store` and `._*` files ignored everywhere; folder ingest records each as skipped, unopened | v0.1 |
| D65ce-038 to 044 | Note 65ce-16's prevention: environment evidence before merge, the `[environment]` tag, the runner's self-test, missions amend their docs and read the source report, untested default wiring, test isolation, the feature audit | v0.0, v0.1 |
| D65ce-045 to 050 | One issue queue cited by number and condensed form; milestones and backfill; no due dates; queue checks in maintenance; `read:project` | v0.0 |
| D65ce-051 to 053 | Attestation-leak fixes; Cursor 2.x's 48,000 budget; its SHA-256 hooks gap | v0.0, v0.1 |
| D65ce-054, 055 | An auditor, researched first; deadlines stay only for gates and security | v0.0 |
| D65ce-056 to 064 | RFC-0021: `app://` development builds, `npm run dev`, a side-by-side beta, no staged rollouts, sources rules, acceptance at v1.1; retags keep their IDs | v0.0 to v0.2 |
| D65ce-065 to 071, 073 | Session commander rulings, review after: temp-repo object format, the editor's `.cursor/` files, the 5F-5a and 5F-6 file split, F-HRN-011, REQ-SEC-199, `test-first`'s reach, partly met requirements | v0.0, v0.1 |
| D65ce-072 | Scope locked to the missions in flight; new work becomes issues | session 65ce |
| D65ce-074 | Held for RFC-0016's acceptance (#200) | v0.0 |
| D65ce-075 | Under the scope lock, bugs become issues, not fixes; missions still land their own passing PRs | session 65ce |
| D65ce-076 to 079 | Mission 65ce-25's ingest rulings: raw numbers in the parsed output, adapter version bumps, the last member of a repeated key | v0.1 |

## Delivered this session

Merged pull requests: #134, #136, #138 to #146, #149, #152 to #154, #156
to #158, #160, #163 to #165, #167, #169 to #171, #180, #182, #192 to #194, #197
to #199, #255 to #257, #281, #286 and #299.
Details: the 65ce entry of [progress.md](../../progress.md).

## Missions

The state column records the end of session 65ce. Later work appears in
the [recovery record](../216-codex-bootstrap.md) and below. The
[decision log](../../decisions.md) records the session commander's rulings
on the Windows fix, temporary exceptions and merge order (D2882-034
through D2882-042).

| Mission | Delivers | Decisions | State |
| ------- | -------- | --------- | ----- |
| 65ce-11-record-decisions-and-plan | decision rows D65ce-018 to 037, this plan, ID ranges (#153, #160) | all | done |
| 65ce-12-delivery-lifecycle-rfc | RFC-0016 and its tooling (#200, PR #255); follow-ups #236, #254 | D65ce-019 to 025, 029, 031, 034, 038, 049 | proposal merged, tooling handed off |
| 65ce-13-harness-engineering-rfcs | RFC-0017 to 0020, harness JSON and matrix (#201) | D65ce-007, 008, 028, 035, 052, 053 | handed off |
| 65ce-14-dx-dev-environment-and-releases | research note 65ce-14 and RFC-0021 (#164) | commander item 2, D65ce-056 to 063 | done |
| 65ce-15-progress-tracking-research | research note 65ce-15 (#156) | D65ce-026, 045 to 049 | done |
| 65ce-16-rca-shipped-broken-harness | research note 65ce-16 (#154) | D65ce-038 to 044 | done |
| 65ce-17-enforce-gates-now | `test-first` to `enforce` (#197), `gates.yml` (#194), progress-entry check (#198), Windows fix (#286) | D65ce-026, 029, 070, 071 | done |
| 65ce-18-features-proof-check | `features:check` proves requirements as tagged (#157) | D65ce-027 | done |
| 65ce-19, 65ce-21 | branch, workflow and leaked-file cleanup | D65ce-033, 034 | done |
| 65ce-20-harness-runner-stream-parser | the live runner parses each harness's stream (#180) | REQ-HRN-224 to 226, 235 | done |
| 65ce-22-attestation-leak-rca | research note 65ce-22 (#158) | D65ce-051 | done |
| 65ce-23-ignore-macos-metadata | macOS metadata ignored in git, npm, CI and tools (#171) | D65ce-036 | done |
| 65ce-24-wave-5f-5a-desktop-ingest | Wave 5F-5a (#204) | D65ce-001, 004, 057 | handed off with #304 and #293 open |
| 65ce-25-ingest-conformance | conformance runner and property tests; F-ING-006 and F-ING-012 passing (#165, #167, #169, #182, #193); follow-ups #230 to #235 | D65ce-005, 037, 076 to 079 | done |
| 65ce-26-attest-agy-subagent | issue #135 closed (#163) | REQ-HRN-103 | done |
| 65ce-27-wave-5f-6-forge | Forge configuration (#206, PR #299 replaced #228) | D65ce-018, 067, 069 | done |
| 65ce-28-decisions-queue-and-progress | ID ranges (#170), D65ce-038 to 073 (#199) and 075 to 079, the queue model in RFC-0015, milestones and issues #200 to #227, #239 to #243 and #252, this plan (#281) | D65ce-045 to 047 | done |
| 65ce-29-environment-proof-tag | the `[environment]` tag and its check (#256) | D65ce-039, 064 | done |
| 65ce-30-reviewer-rules | reviewer rules for stand-in tests and rejection reports (#257); follow-ups #237, #238 | D65ce-042 | done |
| 65ce-31-test-isolation | test isolation and the leak check; follow-ups #244 to #246, #253 | D65ce-043, 051 | handed off |

## Open work

Each open item is an issue, cited by its number and condensed form;
related issues share a bullet. The issue holds the detail, its milestone
and what blocks it.

### v0.0

- [#216](https://github.com/nobul-tech/viewsesh/issues/216) tracks
  independent qualification of Codex CLI and Desktop. For
  [#334](https://github.com/nobul-tech/viewsesh/issues/334), verify the
  next action after compaction on each supported harness.
- [#284](https://github.com/nobul-tech/viewsesh/issues/284) asks for a
  diagnostic when the hook skips a write to another repository.
- [#239](https://github.com/nobul-tech/viewsesh/issues/239) and
  [#240](https://github.com/nobul-tech/viewsesh/issues/240): the progress
  check requires an issue and condensed form on each Next and Blocked item
  (REQ-PRC-099), and behavioural cases cover the queue (REQ-PRC-095 to
  101).
- [#232](https://github.com/nobul-tech/viewsesh/issues/232): every PR test
  job sets up the pinned Python, recorded in RFC-0008.
- [#237](https://github.com/nobul-tech/viewsesh/issues/237): behavioural
  cases prove RFC-0005's reviewer rules REQ-HRN-070 to 073 (F-HRN-070) once
  tier 3 has a trial runner. The prompts landed in #257.
- [#244](https://github.com/nobul-tech/viewsesh/issues/244) to
  [#246](https://github.com/nobul-tech/viewsesh/issues/246) and
  [#253](https://github.com/nobul-tech/viewsesh/issues/253): test-isolation
  follow-ups: the leak check in CI, `npm_config_*` values under the real
  `HOME`, `red-first` and `test-integrity` running without the isolation
  module, and the leak check's temporary exclusions LEAK-X1 and X2 removed
  or replaced by attribution to the run (D65ce-043).
- [#329](https://github.com/nobul-tech/viewsesh/issues/329) extends Git
  protection to ordinary tests, replays and descendants across platforms.
  Session 2882 recovered isolation in #333, fixed the Windows fixture
  in #336 and added explicit macOS runs in #339 (REQ-BLD-219).
- [#249](https://github.com/nobul-tech/viewsesh/issues/249): CLI log files
  from test or agent runs collect in the maintainer's real state folder;
  tests write only to temporary directories.
- [#258](https://github.com/nobul-tech/viewsesh/issues/258),
  [#259](https://github.com/nobul-tech/viewsesh/issues/259) and
  [#264](https://github.com/nobul-tech/viewsesh/issues/264): RFC-0008 alone
  exceeds the doc-reviewer budget; `check` runs no `lint:md` though RFC-0008
  says it does; `test-integrity` flags tests a merge of `main` brought in.
- [#275](https://github.com/nobul-tech/viewsesh/issues/275) awaits the
  sibling harness RFCs in #201. Reconcile the six original rulings and
  the proposed REQ-HRN-172 before recording the decisions.
- [#200](https://github.com/nobul-tech/viewsesh/issues/200) tracks
  RFC-0016, including the PR contract, parser, preflight, PR hook,
  merging, maintenance, rollout, API review and environment evidence.
  [#236](https://github.com/nobul-tech/viewsesh/issues/236) tracks
  acceptance after v1.4 addresses D65ce-038, 048, 049 and the auditor
  question (#172). The parser and preflight landed with v1.3 in #341.
- [#314](https://github.com/nobul-tech/viewsesh/issues/314) requires
  specifying title handling before implementing the PR hook. Require a
  title for creation and support body-only edits (D2882-044).
- [#254](https://github.com/nobul-tech/viewsesh/issues/254): gate
  `decide-by` dates (RFC-0005 REQ-HRN-081 and 082): each observe-mode gate
  carries one, `agents:sync` checks it, and `gates:review` opens the
  decision issue when it arrives.
- [#202](https://github.com/nobul-tech/viewsesh/issues/202): build note
  65ce-9's M2 to M6, M10 and M11 test-first, with RFC-0015's queue checks,
  once RFC-0016's maintenance requirements merge.
- [#172](https://github.com/nobul-tech/viewsesh/issues/172): research and
  define the auditor role, then audit passing features where they run
  (D65ce-044, 054).
- [#174](https://github.com/nobul-tech/viewsesh/issues/174) adds offline
  checks for RFC-0021's sources and links after its acceptance in #332.
- [#176](https://github.com/nobul-tech/viewsesh/issues/176) and
  [#177](https://github.com/nobul-tech/viewsesh/issues/177): the scheduled
  runner's self-test, verify-install, heartbeat and fixture sentinels
  depend on the harness RFCs. The `session-context` probe mode depends
  on the PR hook.
- [#215](https://github.com/nobul-tech/viewsesh/issues/215): mission 65ce-10
  follow-ups in the harness-evaluation tools.
- [#218](https://github.com/nobul-tech/viewsesh/issues/218): the CI OIDC
  `harness-eval` job, without which F-HRN-220 stays failing.
- [#220](https://github.com/nobul-tech/viewsesh/issues/220): fold the
  mission range rows of `rfcs/README.md` back into their RFC rows once the
  missions merge.
- [#159](https://github.com/nobul-tech/viewsesh/issues/159),
  [#191](https://github.com/nobul-tech/viewsesh/issues/191) and
  [#195](https://github.com/nobul-tech/viewsesh/issues/195): `check` runs no
  `lint:md` and MD060 findings remain; bootstrap's smoke run becomes a fast
  toolchain check; RFC-0008's amendments to RFC-0000 fold into RFC-0000.
- [#130](https://github.com/nobul-tech/viewsesh/issues/130),
  [#148](https://github.com/nobul-tech/viewsesh/issues/148),
  [#151](https://github.com/nobul-tech/viewsesh/issues/151),
  [#166](https://github.com/nobul-tech/viewsesh/issues/166) and
  [#190](https://github.com/nobul-tech/viewsesh/issues/190) cover the
  harness review, earlier probe failures and live gate and event checks.
  Compare the failures with the 15 December results in
  [#147](https://github.com/nobul-tech/viewsesh/issues/147), which
  reported 17/17 live checks for Claude Code and 2/2 for Antigravity.
  The same run reported 0/1 for Cursor's line probe (#325).

### v0.1

- [#204](https://github.com/nobul-tech/viewsesh/issues/204),
  [#205](https://github.com/nobul-tech/viewsesh/issues/205) and
  [#206](https://github.com/nobul-tech/viewsesh/issues/206): Waves 5F-5a
  (folder ingest first, then workers, hosts, the E2E runner and bundled
  documents), 5F-5b (the ten E2E suites) and 5F-6 (packaging).
  Forge and fuses landed in #299. Packaged environment tests (#290) and
  workflow artifacts and release flags (#327) still need proof.
- [#175](https://github.com/nobul-tech/viewsesh/issues/175): `npm run dev`
  ships with 5F-5a's first host entry, loading watch builds through `app://`.
- [#201](https://github.com/nobul-tech/viewsesh/issues/201) covers the
  sibling RFCs 0018 to 0020, harness definitions and matrix coverage
  beyond the template and Codex column recovered in #326. The Cursor
  migration also addresses the older line probe in
  [#150](https://github.com/nobul-tech/viewsesh/issues/150).
- [#203](https://github.com/nobul-tech/viewsesh/issues/203): the
  `maintainer` profile and subagent (M7).
- [#221](https://github.com/nobul-tech/viewsesh/issues/221): property tests
  so F-HRN-004, F-HRN-006, F-CLI-100 and F-SEC-350 pass as their RFCs tag
  them.
- [#213](https://github.com/nobul-tech/viewsesh/issues/213): a corpus-guard
  rule rejects hidden code points outside the generated fixtures.
- [#214](https://github.com/nobul-tech/viewsesh/issues/214) and
  [#208](https://github.com/nobul-tech/viewsesh/issues/208): the v0.1
  release checklist, and the maintainer's update-signing key in place of the
  placeholder.
- [#207](https://github.com/nobul-tech/viewsesh/issues/207): `lefthook`
  2.2.4 once the release is 30 days old on 2026-12-26.
- [#161](https://github.com/nobul-tech/viewsesh/issues/161): a `commit-msg`
  hook computes the attestation trailers.
- [#178](https://github.com/nobul-tech/viewsesh/issues/178) and
  [#179](https://github.com/nobul-tech/viewsesh/issues/179) cover
  `[environment]` retags and feature dependencies (`dependsOn`).
- [#183](https://github.com/nobul-tech/viewsesh/issues/183),
  [#184](https://github.com/nobul-tech/viewsesh/issues/184),
  [#168](https://github.com/nobul-tech/viewsesh/issues/168) and
  [#185](https://github.com/nobul-tech/viewsesh/issues/185) to
  [#188](https://github.com/nobul-tech/viewsesh/issues/188): macOS metadata
  and Forge follow-ups: pruning, the last skips, re-signing, advisory scans,
  approval citations, superseded citations and `.ts` files under `.vite/`.
- [#189](https://github.com/nobul-tech/viewsesh/issues/189),
  [#223](https://github.com/nobul-tech/viewsesh/issues/223) and
  [#224](https://github.com/nobul-tech/viewsesh/issues/224): live-runner
  follow-ups (Windows home redaction, probe gaps, a per-invocation timeout)
  and `npm run verify`'s unknown-tool entries.
- [#212](https://github.com/nobul-tech/viewsesh/issues/212),
  [#217](https://github.com/nobul-tech/viewsesh/issues/217) and
  [#222](https://github.com/nobul-tech/viewsesh/issues/222): review
  follow-ups, smaller findings, and `red-first` missing tests named by a
  constant.
- [#219](https://github.com/nobul-tech/viewsesh/issues/219): re-test whether
  the Cursor agent CLI 2.x loads project hooks here (D65ce-053).
- [#225](https://github.com/nobul-tech/viewsesh/issues/225): RFC-0021's v0.1
  sources work (archive copies, Cited-by, the scheduled link job,
  `CITATION.cff`).
- [#227](https://github.com/nobul-tech/viewsesh/issues/227): the open minor
  findings of the RFC-0001 and RFC-0002 v1.6 design review.
- [#230](https://github.com/nobul-tech/viewsesh/issues/230),
  [#231](https://github.com/nobul-tech/viewsesh/issues/231),
  [#233](https://github.com/nobul-tech/viewsesh/issues/233) to
  [#235](https://github.com/nobul-tech/viewsesh/issues/235): mission
  65ce-25's ingest follow-ups (the OS-metadata skip in the methodology and
  RFC-0002, identity readings and a CR-only fixture, one escaped field-path
  grammar, edge cases) and `npm run check`'s 200 s against its 60 s budget.
- [#241](https://github.com/nobul-tech/viewsesh/issues/241) and
  [#242](https://github.com/nobul-tech/viewsesh/issues/242): the monthly
  progress-log roll (REQ-PRC-104) and `npm run status` (REQ-PRC-105).
- [#238](https://github.com/nobul-tech/viewsesh/issues/238): a
  default-dependency coverage check (RFC-0005 REQ-HRN-074).
- [#252](https://github.com/nobul-tech/viewsesh/issues/252): settle whether
  an adapter takes a new version for a record change before any release
  (RFC-0003 REQ-ING-021 against D65ce-077 and 078).
- [#247](https://github.com/nobul-tech/viewsesh/issues/247),
  [#248](https://github.com/nobul-tech/viewsesh/issues/248),
  [#250](https://github.com/nobul-tech/viewsesh/issues/250) and
  [#251](https://github.com/nobul-tech/viewsesh/issues/251): CLI findings:
  export reads the whole library for a few sessions, an interrupted ingest
  may leave records unindexed, logs are hard to find, and ingest indexes only
  at the end.
- [#260](https://github.com/nobul-tech/viewsesh/issues/260) to
  [#263](https://github.com/nobul-tech/viewsesh/issues/263): desktop and
  core follow-ups: a quadratic content parse on an unmatched `[`, the RFC-0001
  round-trip property test, the parser moving into `packages/core`, and
  ingest path gaps.
- [#266](https://github.com/nobul-tech/viewsesh/issues/266) and
  [#277](https://github.com/nobul-tech/viewsesh/issues/277): the corpus
  guard's `--range` reports content a merge of `origin/main` brings in, and
  `red-first` reports multi-ID test titles ending in a colon as missing.
- [#267](https://github.com/nobul-tech/viewsesh/issues/267) to
  [#274](https://github.com/nobul-tech/viewsesh/issues/274): harness and
  check follow-ups: exact launches and per-run timeouts, the
  Cursor evaluation model, Cursor `Read` deny twins, RFC-0014 v1.9's live
  probes, `check` under 60 s, the coverage check on every Accepted RFC, and
  Antigravity's user-scope files.
- [#276](https://github.com/nobul-tech/viewsesh/issues/276): an environment
  test for REQ-BLD-213 under a real git hook (D65ce-039).

### v0.2

- [#210](https://github.com/nobul-tech/viewsesh/issues/210) and
  [#211](https://github.com/nobul-tech/viewsesh/issues/211): the
  single-file import RFCs and the Cursor Agents and IDE sessions RFC.
- [#243](https://github.com/nobul-tech/viewsesh/issues/243): review the
  tracker choice (Linear, Plane, GitHub Projects or a repository-native
  tool) and record the outcome as a decision (REQ-PRC-106).

### Closed since v1.0

These v1.0 queued items are done: 8 (ingest conformance: F-ING-012 and
F-ING-006 passing by PRs #169 and #193, closing #209), 17 (`pins.yml` ran on
2026-12-13 with success), 19 (issue #135, closed by PR #163), 23 (macOS
metadata in fixtures and ingest: PRs #165 and #171) and 25 (mission
65ce-19's leftovers). Item 18 is RFC-0016's M1 (#200).

PR #286 fixed #229's Windows path comparison. PR #332 closed #173 by
accepting RFC-0021 v1.1. Session 2882 reconciled RFC writing guidance
(#196), historical rulings (#278) and P14's description of CI (#279).

For [#265](https://github.com/nobul-tech/viewsesh/issues/265) and
[#294](https://github.com/nobul-tech/viewsesh/issues/294), the test-first
hook now recognizes tests after template literals (REQ-HRN-061).
The untracked test from 65ce-12-5 remained unchanged during verification.

## Commander actions

- Decide whether to activate the advisory API review once it is ready
  for live verification (#319). Selecting Haiku in D2882-003 left
  activation open.
- Review the five `.gitignore` PRs in other nobul-tech repositories
  (D65ce-036, D2882-009).
