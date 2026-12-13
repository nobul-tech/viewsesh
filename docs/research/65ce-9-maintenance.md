# Worktree, branch and PR maintenance: cleanup, root cause and design

**Intent**: **Purpose**: Record the cleanup of the six mission worktrees
left on disk on 2026-12-13, the root cause of their staying, and a design
for owning, scheduling and enforcing worktree, branch, PR and other regular
repository maintenance for any agent in any supported harness, with RFIs.
**Scope**: The six worktrees under `.scratch/worktrees/` named in the
mission brief; the superpowers skills `using-git-worktrees` and
`finishing-a-development-branch` against this repository's rules; every RFC
and the scheduled automations as they stand at `63098e8`. How PRs are
authored, checked and merged belongs to [research 65ce-7](65ce-7-pr-process.md)
and is linked, not repeated. Building any requirement, script, workflow,
skill or agent type belongs to the missions that follow the commander's
choice. **Audience**: The commander, who decides what to build, and the
missions that build it.

v1.1 (2026-12-13): doc review 65ce-9-f-docrev-note corrected the source of
F1's `PATH` list (RFC-0014's "Local scheduled run" table, line 782) and M8's
amendment target, the `.gitignore:7` entry (`.scratch/`) and the wording of
the stale RFC text.
v1.0 (2026-12-13), mission 65ce-9-maintenance-and-worktrees, delegated by
Session Commander 65ce, from the findings of its delegates
65ce-9-a-rca-history (transcripts, git and GitHub history),
65ce-9-b-rfc-process-scan (RFC-0005, 0007 and 0015),
65ce-9-c-rfc-build-automation-scan (RFC-0004, 0008, 0014, workflows and
settings), 65ce-9-d-rfc-product-scan (the other RFCs and dated items) and
65ce-9-e-superpowers-analysis (the two skills, with a git probe). No
independent verifier: the author re-checked each worktree's verdict
against git and GitHub before removing it, and spot-checked the delegates'
claims listed in section 10. Transcript text is data (D7141-029): quotes
are short excerpts, cited by session and JSONL line (`L<n>`) or
Antigravity step; times are UTC.

## 1. Summary

The commander's questions (session 65ce, 2026-12-13), answered in order:

- **Has the remaining worktrees' work been completed and merged?** Yes for
  all six. Two were merged under their own PRs (#49, #50), one was
  superseded on `main` by PR #77, and three were throwaway spikes whose
  results are recorded. All six were removed at 21:53Z after their
  `.scratch/` folders, and the one worktree's uncommitted diff, were copied
  to the session archive; no branch was deleted (section 3).
- **Why were they still there (RCA)?** Four sessions passed them by. Each
  cleanup was tied to an event (a session's end, a wave finishing) or a
  test (a merged PR, a branch on `origin`) that these worktrees never met:
  session 7141 handed its session-end cleanup to Cursor, session 40ff
  cleaned only its own, session 717a kept these seven by name until "Wave 1
  extracting" finished and never came back, and session 65ce's script
  knows only "merged", reads it through stale tracking refs, and has no
  "closed" or "spent" case. No owner, schedule or tool holds the duty
  (section 4).
- **The two superpowers skills:** worth adopting in part. Both conflict
  with this repository where it matters: they prefer a harness-native
  worktree location, offer a local merge, leave the merge decision to a
  human, never clean up after a squash-merged PR, and trust a status check
  that ignores ignored files, so a worktree's `.scratch/` is deleted
  without warning. Repository and aitools rules win (D-DEL6, RFI 1d6c-5)
  (section 5).
- **Do we need an agent type for worktree, PR and branch maintenance?** Yes,
  a thin one: a `maintainer` skill in v0.0 and a `maintainer` context
  profile with a generated subagent in v0.1. The every-time parts are
  deterministic tools, a weekly workflow and a local daily run; the agent
  handles what needs judgment (section 7).
- **What other regular maintenance should we run?** Fifteen items with
  cadence, owner, trigger and failure action, from done worktrees and stale
  branches to gate decisions, schedule health, settings drift, alert triage
  and dated triggers (section 8.2).
- **More than maintenance?** Yes: one RFC-0015 requirement (the one
  D65ce-003 promised), one `npm run maint:*` command, the missing
  `gates.yml` with a maintenance job, a `session-context` line, and fixes
  for four defects this mission found, among them a LaunchAgent that fails
  every run and test-fixture data in the real harness status file
  (sections 6.3 and 8).

## 2. Method and sources

- Git and GitHub reads on 2026-12-13 between 21:50Z and 22:30Z:
  `git worktree list`, `git log`, `git diff`, `git reflog`, `gh pr view`,
  `gh api` (repository settings, events, workflows, alerts).
- Transcripts, searched and never loaded whole: session 7141
  (`64a39e81-cc5b-4a6b-a030-ea2c80787141`, Claude Code) and its delegates,
  session 40ff (Antigravity `893905db`), session 717a (Antigravity
  `27fe3bd6`) and session 65ce (`00401494-29b9-4f51-a7ad-c2526cd165ce`).
- Records: `docs/progress.md`, `docs/decisions.md`,
  `docs/engineering/tool-evaluations/`, the 7141 and 717a handoffs and
  cleanup scripts in the main checkout's `.scratch/`.
- RFCs: every RFC, searched by keyword and by section (RFC-0015 read whole).
- The delegates' working notes stay in the session archive
  (`.scratch/session-00401494-29b9-4f51-a7ad-c2526cd165ce/`, not tracked).

## 3. The six worktrees

Each was checked against its PR or record, then removed by a script that
guards each worktree's HEAD SHA, copies `.scratch/` (never moves it), saves
uncommitted changes as a patch first, and calls `git worktree remove`.
`--force` was used only for `7141-84-macos-signing`, after its diff was
saved. The archive is
`.scratch/session-00401494-29b9-4f51-a7ad-c2526cd165ce/worktree-scratch-archive/<name>/`
in the main checkout, beside the log `65ce-9-cleanup.log`.

| Worktree (branch, HEAD) | Evidence | Verdict | Removed |
| --- | --- | --- | --- |
| `7141-79-mac-perf` (`docs/7141-79-mac-perf`, `f98f5e2`) | PR #49 merged 2026-12-10T01:18:07Z with head `f98f5e2` (squash `495cbd7`) | Merged | 21:53:03Z; `.scratch/` archived (six session folders) |
| `7141-83-accept` (`docs/7141-83-accept`, `248c97f`) | PR #50 merged 2026-12-10T01:18:20Z with head `248c97f` (squash `e1bb7e0`) | Merged | 21:53:03Z; `.scratch/` archived (fourteen session folders, `7141-83-accept-id-map.md` among them) |
| `7141-84-macos-signing` (`docs/7141-84-macos-signing`, `121e6b8`) | No commits; one uncommitted 28-line RFC-0008 "v1.15" stub. `main` carries the work as RFC-0008 v1.21 (PR #77, mission 717a-8, merged 2026-12-12T22:35:48Z, `release:sign`, REQ-BLD-118 to 127) and its own v1.15 from 7141-83; the stub's planned IDs REQ-BLD-111 to 117 collide with IDs `main` gave other requirements | Superseded on `main` | 21:53:03Z with `--force`, after saving `7141-84-macos-signing-uncommitted.patch` (3,149 bytes) and `git status`; no untracked files |
| `305f-1-attest-spike` (`spike/305f-1-attest`, `c689138`) | Run 48400269212 passed 2026-12-09; result in [attest-action.md](../engineering/tool-evaluations/attest-action.md), "Phase 2 test"; D7141-119, D7141-120 | Spike spent | 21:53:03Z; no `.scratch/` |
| `305f-1-codeql-spike` (`spike/305f-1-codeql`, `eeda062`) | Run 48383477310 passed 2026-12-09; result in [codeql-action.md](../engineering/tool-evaluations/codeql-action.md), "Phase 2 test"; D7141-119 | Spike spent | 21:53:04Z; no `.scratch/` |
| `spike-anthropic-wif` (`spike/anthropic-wif`, `bdeb249`) | D7141-145 ("never merged"); the re-run of run 48429519362 was refused as intended once the federation rule was narrowed to `main` (progress, session 7141 entry of 2026-12-09) | Spike spent | 21:53:04Z; no `.scratch/` |

What stays, by the brief's order: every branch. Local branches
`docs/7141-79-mac-perf`, `docs/7141-83-accept`,
`docs/7141-84-macos-signing` and the three `spike/*` branches remain, and
the three spike branches remain on GitHub with their workflows registered
(RFI 65ce-9-4).

## 4. Root cause

### 4.1 Timeline

| When (UTC) | Session | What happened to these worktrees | Source |
| --- | --- | --- | --- |
| 2026-12-09 19:13 to 23:20 | 7141 | The three spikes are created and run; RFI 305f-6 puts the unmerged spike branches on D7141-092's session-end list ("keep them until then") | 7141 L38017 to L38037 |
| 2026-12-09 23:34 to 2026-12-10 00:43 | 7141 | Missions 7141-79, 7141-83 and 7141-84 start in their worktrees | 7141 L47576, L50060, L51956 |
| 2026-12-09 23:50 | 7141 | The session commander plans to delete the spike branches and disable the spike workflows at session end, "I'll ask you before doing either" | 7141 L48729 |
| 2026-12-10 00:49:50 | 7141 | The commander: "lets not run any more missions" | 7141 L52417 |
| 2026-12-10 00:50:37 | 7141 | The session commander stops 7141-84 with `TaskStop` one second after its third edit; its worktree keeps the uncommitted edits ("Say 'resume 84'"); it is never relaunched | 7141 L52512 to L52513, L52695 |
| 2026-12-10 01:18 | 7141 | PRs #49 and #50 merge | GitHub |
| 2026-12-10 01:46 | 7141 | The session ends; the session-end cleanup, worktree removal bundled with the approval-gated branch and workflow deletions, goes into the Cursor handoff; the approval is never asked | handoff 7141 lines 149 to 151 |
| 2026-12-11 05:15 | 40ff | "wind down cleanup session worktrees": removes the 21 `40ff-*` worktrees only | 40ff steps 697, 703 |
| 2026-12-12 18:36 to 20:23 | 717a | RFI 717a-1, approved: prune merged worktrees once "Wave 1 finishes extracting" four 7141 worktrees, "leaving `spike/*` until their spikes close". The script keeps these seven by name and every `spike/*` branch, removes 62 worktrees, deletes 66 merged remote branches with `git push origin --delete` (the #49 and #50 branches at 20:23:19Z) and prunes | 717a steps 89, 105, 144; `cleanup-legacy.py` lines 10, 38, 109, 115 |
| 2026-12-12 21:46 to 22:35 | 717a | Wave 1 lands (PR #72, PR #77); nothing returns to the deferred list | GitHub; 717a steps 873, 1546 |
| 2026-12-13 17:19 | 717a | Out of tokens; decision 717a-C ("remove the worktrees of merged branches now") goes into the handoff | handoff 717a lines 111 to 124, 629 |
| 2026-12-13 21:37 | 65ce | The cleanup script keeps all six: "no origin branch" (#49, #50), "uncommitted changes, no origin branch" (7141-84), "no merged PR" (three spikes) | 65ce L4616, L4642, L4701 |
| 2026-12-13 21:53 | 65ce-9 | Removed by this mission | section 3 |

### 4.2 Five whys

1. Why were six done worktrees still on disk? Every cleanup run since
   2026-12-10 kept them.
2. Why did each run keep them? Each tested something these worktrees
   failed: "session end" (7141 never reached a cleanup step before it
   handed off), "this session's own" (40ff), a name list waiting on an
   event (717a), and "a merged PR whose branch is still on `origin`"
   (65ce).
3. Why those tests? D7141-092 and REQ-PRC-018 tie removal to session end,
   an event with no hook (two of four sessions ended on a token budget);
   D65ce-003's done test ("its branch merged into `origin/main`, or the
   work closed") reached the 65ce script as "merged" only, and ancestry and
   tracking refs cannot tell a squash-merged branch from an open one.
4. Why did each session write its own test? No tool, requirement or skill
   holds the cleanup: each session commander wrote a one-off script from
   its reading of the decisions, D65ce-003's superseding requirement was
   never written, and a one-off script's keep list or rule does not reach
   the next session except through a handoff.
5. Why is there no owner? Worktree, branch and PR lifecycle after merge is
   nobody's job in the RFCs (section 6): no requirement names an owner,
   cadence, trigger or failure action (D40ff-008), and no schedule runs a
   check.

Systemic cause: a maintenance duty specified as a one-time event in each
session, with no shared tool, owner or schedule, and a "done" test that
squash merges defeat.

### 4.3 Swiss cheese layers

| Layer | Barrier | Hole |
| --- | --- | --- |
| Prevention: decision | D7141-092, D65ce-003 | "Session end" has no trigger; "or the work closed" has no test |
| Prevention: requirement | RFC-0015 REQ-PRC-018 (line 194) | Still says "retaining mission worktrees until session end"; the superseding requirement D65ce-003 names does not exist |
| Prevention: skill | `/delegate` Shipping, superpowers `finishing-a-development-branch` | Neither removes a worktree after its PR is squash-merged; `/delegate` forbids deleting another agent's worktree |
| Detection: hook | none | No harness hook or `session-context` line reports done worktrees or stale branches |
| Audit: tool | one-off session scripts | Name lists, ancestry and tracking-ref tests; no "closed" or "spike spent" case |
| Audit: schedule | none | No scheduled job looks at branches, worktrees or PRs |
| Hand-off | handoffs 7141 and 717a | Carried the duty as prose; the next session re-derived it |

### 4.4 Per-worktree causes

- **7141-79 and 7141-83:** merged within minutes of session 7141's
  wind-down; deferred to a session end that was handed off; kept by name
  in 717a until Wave 1 finished; the 717a script then deleted their remote
  branches, so the 65ce script read "no origin branch" and never asked
  GitHub for the PR. The 7141 handoff also pointed the next session at
  scratch files in both (real-session derivatives in 7141-79,
  `7141-83-accept-id-map.md` in 7141-83), a reason to keep the folder, not
  the worktree.
- **7141-84:** stopped mid-edit by the session commander when the
  commander ended new missions, never resumed, redone as mission 717a-8
  (PR #77, briefed on this diff at 717a step 228), and then forgotten:
  nothing ties a superseded mission's worktree to its successor's merge.
- **The three spikes:** their purpose was spent on 2026-12-09 and recorded
  the same day, but every rule since treats "spike" as "keep": RFI 305f-6
  ("until session end"), RFI 717a-1 ("until their spikes close", already
  true) and the 65ce script ("no merged PR", which a spike never has by
  D7141-145).

## 5. The superpowers skills against this repository

Both skills read in full (`SKILL.md` only; neither has supporting files).
`subagent-driven-development` calls `using-git-worktrees` at setup and
`finishing-a-development-branch` at the end, so every run of it inherits
both. Where they conflict, the repository and aitools rules win (D-DEL6
tier 4, RFI 1d6c-5), and where a decision quotes the commander, tier 1.

### 5.1 using-git-worktrees

| Step | Skill | This repository | Verdict |
| --- | --- | --- | --- |
| Detect isolation | `$(...)` probes; do not nest worktrees | REQ-PRC-018 collision clause; standing order against `$(...)` | Agree on intent; rewrite with `git -C <path> rev-parse` |
| Consent | Ask unless a preference is declared | `AGENTS.md` "Make your changes in a git worktree" | Agree: declared, so no question |
| Native tool first | `EnterWorktree` or similar before `git worktree add` | `/delegate` Shipping and RFC-0015 Design: `git worktree add -b <branch> .scratch/worktrees/<name> origin/main` | Conflict; repository wins. Claude Code's native tools use `.claude/worktrees/` (branches `worktree-agent-<id>`), Cursor `~/.cursor/worktrees/`, Antigravity none: three places a sweep would have to know |
| Directory | Declared preference, else `.worktrees/` | `.scratch/worktrees/`, the only one of these ignored (through `.scratch/`, `.gitignore:7`) | Agree on the fallback order |
| Not ignored | Add to `.gitignore` and commit | PRs only; never commit on the main checkout | Conflict; repository wins |
| Create | `git worktree add "$path" -b "$BRANCH_NAME"` from local HEAD | Off freshly fetched `origin/main`, prefixes `feature/`, `fix/`, `docs/` | Conflict; repository wins |
| Sandbox fallback | Work in the current directory | Stop and report (REQ-PRC-018 failure action, `WRITE_BLOCKED`) | Conflict; repository wins |
| Setup | `npm install` | `npm ci` (exact pins) | Conflict; repository wins |
| Baseline | `npm test`; ask on failure | `npm run check`; report to the delegating agent | Gap in the repository; adopt with its commands |

### 5.2 finishing-a-development-branch

| Step | Skill | This repository | Verdict |
| --- | --- | --- | --- |
| Verify tests | `npm test`, stop if red | `npm run check`, REQ-PRC-014 | Agree on intent |
| Base branch | Ask | Always `main` (REQ-PRC-004) | Conflict; repository wins |
| Menu, then wait | "the integration decision is theirs" | Agents merge when it makes sense (D7141-016, D7141-087) | Conflict; tier 1 |
| Merge locally | `git checkout <base>`, `git merge`, `git branch -d` | Squash by PR only (D7141-103); never switch the main checkout's branch | Conflict, the most severe; tier 1 |
| Push and PR | Push, open the PR, keep the worktree | `AGENTS.md` steps 6 and 7; authoring is research 65ce-7's | Agree |
| After the PR merges | Nothing: cleanup "Runs for Option 1 and confirmed discards" | D65ce-003: remove once done | Gap in the skill |
| Who cleans | Only `.worktrees/` and `worktrees/`; others are "host-owned" | D65ce-003 removes done worktrees under `.scratch/worktrees/` | Conflict; as written the skill never removes a viewsesh worktree |
| Remove | `git worktree remove`, then `git worktree prune` | D65ce-003 | Agree |
| Dirty worktree | Never `--force`; check `git status --porcelain -uall` and ask | Silent | Adopt, but the check misses ignored files (finding 1 below) |
| Local branch | `-d` after a merge, `-D` only on discard | D7141-092 "merged branches removed", superseded for done work by D65ce-003, which names only the worktree | Neither works after a squash merge (finding 2); a rule is needed |
| Remote branch | Silent | `delete_branch_on_merge: true` (`.github/settings.json:8`, live) | Covered by the setting; prune tracking refs locally |
| Force-push | Only on explicit request | Never (`/delegate`) | Agree |

Two findings from 65ce-9-e's probe in a throwaway repository (git 2.54.0):

1. `git worktree remove` without `--force` removed a worktree whose only
   extra files were ignored, and deleted its `.scratch/` notes;
   `git status --porcelain -uall` lists nothing for ignored files, so the
   skill's "removal refused" branch never fires for scratch. The test-first
   log of REQ-HRN-064, kept in the worktree's git directory, goes the same
   way.
2. After a squash merge, `git branch -d <branch>` fails with "not fully
   merged". Git cannot tell that a squash-merged branch is done; only the
   PR's state and head SHA can.

Worth adopting into a repository skill: detect isolation before creating;
remove from outside the worktree by absolute path, then prune; never
`--force` without first listing `git status --porcelain -uall --ignored`
and copying out what is needed; verify the tree you integrate; keep a PR's
worktree until its work lands; confirm before discarding, listing branch,
commits and worktree; run a baseline check after creating. Not worth
adopting: native-tool placement, the consent and base-branch questions,
the integration menu, local merges, the `.gitignore` commit, the in-place
fallback, `npm install`, and "clean only `.worktrees/`".

## 6. What governs maintenance today

### 6.1 Requirements on worktrees, branches and PRs after merge

- RFC-0015 REQ-PRC-018 (line 194): a worktree and branch per editing
  mission off `origin/main`, "retaining mission worktrees until session
  end when scratch outputs are copied out before removing worktrees and
  merged branches (D7141-092)". D65ce-003 says a v0.0 requirement
  supersedes it; none exists (highest ID REQ-PRC-027), F-PRC-018 is
  `failing`, and its named test file does not exist.
- RFC-0015 REQ-PRC-027 (line 200): a handoff lists active worktrees and
  open PRs; REQ-PRC-021 (line 197): progress every prompt turn.
- RFC-0015 REQ-PRC-014: after a push, watch CI and fix; RFC-0007
  REQ-HRN-102: post-merge attestation check. Authoring and merge gates:
  research 65ce-7.
- RFC-0008 "Rulesets": "auto-delete of head branches"; "Branches and
  merging": every PR's base is `main`, no stacked PRs.
- RFC-0014 (lines 1235 to 1238): results in the common git directory
  survive removing a mission's worktree.
- Not specified anywhere: a "done" test that works with squash merges;
  removing a closed or spent worktree; local branch deletion after a squash
  merge; remote branches of closed PRs and spikes; stale-PR age or action;
  keeping `Depends on:` current; what happens to a worktree's `.scratch/`;
  an owner, cadence or failure action for any of it.

### 6.2 Scheduled and event-driven automation

| Automation | Trigger | Maintains | State at `63098e8` |
| --- | --- | --- | --- |
| `ci.yml` | PR, push | guard, tests on Ubuntu, trailers on push, workflow lint | Runs; its specified `check` job (`npm run check` in CI) is not built, so format, lint, typecheck and the repository checks run only in `lefthook` pre-push |
| `pr.yml`, `merge.yml` | PR events, `/merge` | PR gates, curated squash merge | Runs (research 65ce-7) |
| `platforms.yml` | push to `main`, nightly `17 3 * * *` | macOS and Windows tests, bootstrap; failure issue | Runs; scheduled runs start about 15 hours late; the failure issue's body lacks the action, owner and due date RFC-0008 lines 1593 to 1596 ask for |
| `codeql.yml` | PR, push, weekly Monday | code scanning | Runs; first weekly slot 2026-12-14; two open alerts with no owner |
| `harness-eval.yml` | push on harness paths, weekly | deterministic harness tier; status and overdue issues | Runs the deterministic tier only; opened #127 to #129 (due 2026-12-14) and #130; comments on every push |
| `pins.yml` | daily `23 6 * * *` | toolchain pin bumps | Never run yet (landed after its first slot) |
| Dependabot | daily | npm and Actions updates, 30-day cooldown | Runs; one PR ever (#112, closed); one low alert |
| `gates.yml` | weekly Monday 06:17 (RFC-0008, RFC-0014, RFC-0005 REQ-HRN-263, 264) | opens `Gate decision due` issues | Does not exist; `npm run gates:review` exists and reports the `test-first` decision due (25 of 10 feature PRs) |
| `harness:scheduled` LaunchAgent | daily, local | local harness tiers, overdue issues | Installed; fails every run (finding F1) |
| `session-context` hook | session start | failing features, progress, dependencies, harness status | Runs; reports nothing about worktrees, branches or PRs |
| `npm run repo:settings -- --check` | by hand | settings and ruleset drift | Clean today; never scheduled |

### 6.3 Defects found along the way

These are not worktree maintenance, but a maintenance pass would have
found them, and three are time-sensitive.

- **F1, the LaunchAgent fails every run.** `launchctl list` shows
  `tech.nobul.viewsesh.harness-scheduled` with last exit status 254, and
  its log reads `spawn sh ENOENT` (2026-12-13T18:17Z): the generated
  plist's `PATH` has no `/bin`. No local harness tier has run, and issues
  #127 to #129 fall due on 2026-12-14. RFC-0014's "Local scheduled run"
  table (line 782), whose keys REQ-HRN-240 prints, gives `PATH` only the
  directories of `node`, `git`, `gh`, `agent`, `claude` and `agy`, so it
  omits `/bin`.
- **F2, `gates.yml` is missing.** Gate decisions never come due, and the
  `test-first` decision (D7141-139) is overdue with no issue open.
- **F3, test-fixture data in the real harness status file** (incident).
  The main checkout's `.git/viewsesh/harness-eval/status.json` holds the
  fixture of `tools/agent-hooks/test/session-context.test.ts` (commit
  `aaaa111`, issues "#41" and "#42"), which `session-context` reads; how the
  test wrote to the real common git directory is not established.
- **F4, CI runs no `npm run check`**; a push with `--no-verify` or without
  `lefthook install` skips every check `ci.yml` does not repeat.
- Smaller: `platforms.yml` issue bodies lack action, owner and due date;
  overdue-issue comments on every push (#129: seven in about ten hours);
  no `Harness evaluation status` issue (REQ-HRN-241); `allow_update_branch`
  and the live ruleset key `require_extra_approval_for_unattributed_changes`
  sit outside what `repo:settings --check` compares; RFC-0008 "Bring-up"
  still calls steps 4 and 5 pending; stale "still to make" and follow-up
  text in RFC-0011 (lines 780 to 781), RFC-0012 (lines 2542 to 2546) and
  RFC-0013 (lines 1242 to 1250); `docs/plans/rfc-v1.6-minor-findings.md`
  waits on an issue "once the repository is pushed".

### 6.4 Backlog at 2026-12-13T21:58Z

| Item | Count |
| --- | --- |
| Local branches | 78: `main`, 69 with a merged PR, 2 with a closed PR (#12, #101), 6 with no PR |
| Local branches with no remote branch | 73 |
| Remote-tracking refs pointing at deleted branches | 66 |
| Remote branches besides `main` | 4: the three spikes (no PR) and `feature/717a-28-core-ingest-router-and-claude-adapter` (PR #101, closed unmerged) |
| PRs | 134: 130 merged, 4 closed, 0 open |
| Registered workflows from spike branches | 16 active: 15 `spike-*.yml` and `anthropic-wif-test.yml` |
| Session scratch archive | 64 worktree folders in session 65ce's archive alone |

## 7. Do we need an agent type?

What the work needs, by kind:

- **Every time, mechanical:** list worktrees and branches, ask GitHub for
  each branch's PR state and head SHA, copy `.scratch/` out, remove, prune,
  report remote leftovers, count stale PRs, run `gates:review`, check
  schedules and settings drift. A script and a schedule do this better
  than an agent (RFC-0005 Motivation: deterministic enforcement where a
  thing must happen every time).
- **Judgment:** whether a spike's result is recorded, whether a closed PR's
  work landed elsewhere, whether uncommitted changes are superseded (7141-84
  needed a content comparison with PR #77), which stale RFC text to fix,
  which alerts matter, and writing the RCA when a removal is refused.

So a maintenance agent type earns its place, but thin: it runs the
deterministic commands, decides only the judgment cases, and opens a PR or
an RFI for anything outward-facing. It reaches each harness the way the
existing types do:

| Piece | Claude Code | Cursor | Antigravity | Source and generator |
| --- | --- | --- | --- | --- |
| Skill `maintainer` (procedure) | `.claude/skills/maintainer/` | through `.claude/skills/` (not probed live, research 65ce-7 section 4.1) | `.agents/skills/maintainer/` | `agents/skills/maintainer/SKILL.md`, `npm run agents:sync` |
| Context profile `maintainer` | named in the delegation prompt; `subagent-context` | delegation prompt | delegation prompt; `subagent-context` (REQ-HRN-279) | `agents/profiles/maintainer.md` (REQ-HRN-250 to 254) |
| Subagent `maintainer` | `.claude/agents/maintainer.md` | `.cursor/agents/maintainer.md` | `.agents/agents/maintainer.md` | `agents/prompts/maintainer.md` plus an entry in the `SUBAGENTS` array of `tools/agent-sync/src/sync.ts` (lines 120 to 144), a requirement on the pattern of REQ-HRN-281, a row in RFC-0005's "Antigravity subagents" table and an RFC-0014 live probe |
| Matrix rows | one row in D65ce-008's harness matrix (`agents/harnesses/<harness>.json`, v0.1), declaring delivery, enforcement strength, verified version and probe per harness | | | `npm run agents:sync -- --check` fails an empty cell |

## 8. Recommended design

Boundary: how PRs are authored, checked and merged is research 65ce-7's
design (P1 to P9). Where a maintenance item touches it, the table points
there: `Depends on:` checks at merge are its P7, and the `/delegate`
reconciliation its P8.

### 8.1 Proposals

Each item names its target version (D717a-005), artifacts, governing RFC,
how it reaches each harness, and its failure action (D40ff-008).

| # | Item | Target | Artifacts | Governing RFC | Harness reach | Failure action |
| --- | --- | --- | --- | --- | --- | --- |
| M1 | The requirement D65ce-003 promised, superseding REQ-PRC-018 for done work: a mission worktree is done when its PR is merged or closed (by `gh`, with the head SHA matching the branch tip) or, for a spike or abandoned mission, when a decision or record names its result or successor; before removal, `.scratch/` (listed with `--ignored`) and the test-first log are copied to the main checkout's `.scratch/worktree-archive/<name>/`, and uncommitted changes are saved as a patch; removal uses `git worktree remove` from outside, then `git worktree prune`; the local branch is deleted with `-D` only when its tip equals the merged PR's head SHA; tracking refs are pruned with `git fetch --prune`; any worktree's owner removes its own after merge, and any agent may remove a done worktree of a finished mission (RFI 65ce-9-3) | v0.0 | `rfcs/0015-agentic-development.md` (new REQ-PRC IDs after 027; REQ-PRC-018 marked superseded; Design "Worktrees"; test plan); F-PRC-018's test | RFC-0015 | All, through `AGENTS.md` and the skill | A worktree that fails the test stays, and the sweep reports it with its reason; a failed copy or patch stops its removal |
| M2 | `npm run maint:worktrees` (`--dry-run`, `--apply`, `--json`) implementing M1 with every action logged with a UTC timestamp; `--apply` never deletes a remote branch | v0.0 | `tools/maint/` (new workspace, TypeScript, tested test-first on macOS, Windows and Linux), `package.json` | RFC-0008 script contract, RFC-0015 | Any harness; Node and `gh` only | Exits non-zero naming each worktree it could not judge or remove; writes its last result to the common git directory (`.git/viewsesh/maint/status.json`) |
| M3 | `session-context` adds one fact line from M2's last result (count of done worktrees and stale local branches, age of the last run), read from the common git directory with no network call, within REQ-HRN-290's 15,000 characters | v0.0 | `tools/agent-hooks/src/session-context.ts`; RFC-0005 requirement after REQ-HRN-292 | RFC-0005 | Claude Code `SessionStart`; Cursor and Antigravity through their session-start hooks as RFC-0005 maps them | Silent when the result is fresh and empty; an unreadable result prints one sanitized line and fails open (REQ-HRN-012) |
| M4 | `gates.yml` built as RFC-0008 specifies (weekly Monday 06:17 UTC, `gates:review --issues`), plus a `maintenance` job: remote branches with no open PR, open PRs with no activity for 7 days or whose `Depends on:` PR closed, the last scheduled success of `platforms.yml`, `codeql.yml`, `pins.yml` and `harness-eval.yml` against twice their interval, open Dependabot and code-scanning alerts, and open issues past a `Due:` date; it opens or updates one `Repository maintenance due` issue with action, owner (session commander) and due date (7 days), and deletes nothing | v0.0 | `.github/workflows/gates.yml`, `tools/maint/` | RFC-0008 "CI workflows" (and its open question on stopped schedules), RFC-0014 Schedules, RFC-0005 REQ-HRN-263, 264 | GitHub; any harness reads the issue | Job failure turns the run red and the next weekly run retries; a missing token permission comments the fix; an empty sweep closes the issue |
| M5 | The local daily run: `harness:scheduled` also runs `maint:worktrees -- --dry-run --json` and `repo:settings -- --check`, writing M2's result for M3 | v0.0 report; `--apply` on the schedule from v0.1 after a clean month (RFI 65ce-9-5) | `tools/harness-eval` scheduler, the generated plist | RFC-0014 REQ-HRN-239, 240 | The commander's Mac; results reach every harness through M3 | A failed run is in its log and REQ-HRN-242's overdue issue; settings drift prints the apply command |
| M6 | `maintainer` skill: the procedure of M1, the adopted superpowers steps (section 5), the M4 issue's checklist, the judgment cases of section 7, and the monthly doc-hygiene pass (stale follow-up text, done plans to `docs/plans/completed/`, research notes "planned for" RFCs) | v0.0 (D717a-006) | `agents/skills/maintainer/SKILL.md`, synced | RFC-0005 Skills | `.claude/skills/` (Claude Code, Cursor), `.agents/skills/` (Antigravity) | RFC-0014 evaluates the skill; a skipped step shows in M3 and M4 |
| M7 | `maintainer` context profile and generated subagent (section 7), launched by the session commander when the M4 issue opens or M3 reports work | v0.1 | `agents/profiles/maintainer.md`, `agents/prompts/maintainer.md`, `tools/agent-sync/src/sync.ts`, matrix rows | RFC-0005 (profiles, subagents), D65ce-007, D65ce-008 | Generated for all three harnesses | `agents:sync -- --check` fails an empty matrix cell; a profile over budget fails sync (REQ-HRN-254) |
| M8 | Fix F1: add `/bin` (and `/usr/sbin`, `/sbin`) to the plist `PATH`, reload it, and amend the `PATH` row of RFC-0014's "Local scheduled run" (REQ-HRN-240) | v0.0, now | the plist generator under `tools/harness-eval`, RFC-0014 | RFC-0014 | The commander's Mac | REQ-HRN-242's overdue issue; the run's exit code in M4's schedule-health check |
| M9 | Investigate F3 with `/investigate`; regenerate `status.json` with `npm run harness:status`; a test that fails when a test writes outside its temporary repository | v0.0, now | `tools/agent-hooks/test/`, `tools/harness-eval` | RFC-0014, RFC-0005 | All, through `session-context` | The new test fails naming the path written |
| M10 | Build `ci.yml`'s specified `check` job (F4), and fix the smaller defects of section 6.3: `platforms.yml` issue bodies, one overdue comment per week, the status issue, settings keys outside `--check`, stale RFC and plan text | v0.0 for `check` and the issue bodies; v0.1 for the rest | `.github/workflows/`, `tools/ci`, `tools/repo-settings`, RFC text by `rfc-writer` missions | RFC-0008, RFC-0014 | CI; any harness | Each as its RFC specifies; the `check` job is a required check through `ci-ok` |
| M11 | Every dated trigger recorded in a decision, RFC, comment or plan (for example lefthook 2.2.4 on 2026-12-26, axe-core 4.14.1 from 2026-12-16) also becomes an issue with a `Due:` line when it is recorded, so M4 sees it | v0.0 | RFC-0015 requirement; `AGENTS.md` one line or the `maintainer` skill | RFC-0015 | All | M4 lists issues past their `Due:` date |
| M12 | Cross-repo: extend research 65ce-7's aitools issue (its P8, RFI 65ce-7-7) with the worktree lifecycle: `/delegate` Shipping removes the mission's own worktree after merge with M1's steps, and "never delete another agent's worktree" yields to done-worktree removal (D65ce-003); `/scratch` names the copy-out before removal | aitools, on the commander's order | aitools `shared/skills/delegate/`, `shared/skills/scratch/` | aitools governance | Every harness (one source deployed three ways) | The aitools change carries its own tests |

Barrier replay against this session's six worktrees with M1 to M5 in
place: #49 and #50 are "merged" by PR state whatever the tracking refs say;
7141-84 is "superseded" once PR #77's mission names it as its successor
(M6's judgment case, surfaced by M3 within a day); the three spikes are
"spent" by D7141-145 and the two tool-evaluation records. Each is reported
the day after it is done and removed at the next session start. What the
design does not prevent: a worktree whose mission never records a result
or successor; M4 lists it weekly until someone decides.

### 8.2 Regular maintenance

| # | Maintenance | Cadence | Owner | Trigger and mechanism | Failure action | Target |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | Done worktrees | daily report; removal at session start | session commander (M2 `--apply`), any finished mission's owner | M5, M3 | Kept with reason in M3 and M4 | v0.0 |
| 2 | Local branches of done work and stale tracking refs | with item 1 | same | M2 (`-D` on head-SHA match; `fetch --prune`) | Kept and listed | v0.0 |
| 3 | Remote branches with no open PR (spikes, closed PRs) | weekly | session commander, deletion on the commander's order | M4 issue | Issue stays open past its due date | v0.0 |
| 4 | Stale open PRs and closed dependencies | weekly | session commander | M4 issue; merge-time `Depends on:` check is research 65ce-7's P7 | as item 3 | v0.0 |
| 5 | Gate decisions (`test-first`, mutation) | weekly | session commander, 7 days | `gates.yml` (M4) | `Gate decision due` issue | v0.0 |
| 6 | Schedule health of every scheduled workflow and the LaunchAgent | weekly | session commander | M4, M5 | Item in the maintenance issue | v0.0 |
| 7 | Settings and ruleset drift | daily local, weekly report | session commander (D717a-004) | M5 `repo:settings -- --check` | Prints the apply command; item in the issue | v0.0 |
| 8 | Dependabot and code-scanning alerts | weekly | session commander, 7 days | M4 | Item in the issue | v0.0 |
| 9 | Dated triggers | weekly | session commander | M11 issues, M4 | Item in the issue | v0.0 |
| 10 | Overdue harness actions | weekly in CI, daily on the Mac | as RFC-0014 assigns | existing REQ-HRN-242 | Overdue issue (fix its comment noise, M10) | built |
| 11 | Dependency age gates and pin bumps | daily | agents merge (D7141-094) | Dependabot, `pins.yml`; M4 checks that eligible pins got PRs | `pins.yml` overdue (REQ-HRN-151) | built; check v0.0 |
| 12 | Stale RFC, plan and research-index text | monthly | `maintainer` (M6) | skill pass, PRs | A PR per batch | v0.1 |
| 13 | Spike workflow registrations | with item 3 | commander's order | M4 issue | as item 3 | v0.0 |
| 14 | Scratch and archive growth | monthly report | commander | M2 `--json` sizes; pruning only on his order | Report only | v0.1 |
| 15 | Key and federation rule review (`viewsesh-bot` App key, Anthropic OIDC rule) | yearly | commander | M11 issue | Issue past due | v0.1 |

## 9. RFIs

- **RFI 65ce-9-1: Adopt the maintenance design?** Suggest: yes, M1 to M6,
  M8 to M11 at the versions in section 8.1, by `rfc-writer` and
  test-first missions; M7 in v0.1 with the harness matrix; M12 on your
  order, in the same aitools issue as RFI 65ce-7-7.
- **RFI 65ce-9-2: Write M1 now as the requirement D65ce-003 promised?**
  Suggest: yes, v0.0, including the squash-merge done test, the
  `--ignored` copy-out, and local branch deletion with `-D` on a head-SHA
  match (D65ce-003 names only worktrees, and `-d` always fails after a
  squash merge).
- **RFI 65ce-9-3: May any agent remove a finished mission's done worktree
  while another session is live?** Suggest: yes, once M1's test passes and
  `.scratch/` is copied out, never a worktree with uncommitted tracked
  changes unless a decision or record names its successor (D65ce-003,
  "cleanup worktrees where the work is marked done").
- **RFI 65ce-9-4: Delete the four leftover remote branches and the 16
  spike workflow registrations?** The three spike branches are spent
  (section 3); PR #101's branch needs one check that its work landed in
  another PR. Suggest: yes to the spikes and their workflows now; PR #101's
  after that check. Outward-facing, so it waits for your order.
- **RFI 65ce-9-5: Clean the local backlog now, and when may the schedule
  apply removals itself?** 73 local branches have no remote branch and 66
  tracking refs point at deleted branches. Suggest: yes, with M1's rules
  (`-D` only on a merged PR's head-SHA match, then `git fetch --prune`);
  the schedule reports only in v0.0 and applies from v0.1 after a clean
  month.
- **RFI 65ce-9-6: Fix F1 and investigate F3 now?** Issues #127 to #129
  fall due on 2026-12-14 and `session-context` may be reporting fixture
  data. Suggest: yes, one small mission each today (M8, M9).
- **RFI 65ce-9-7: Open the overdue `test-first` gate decision?** Suggest:
  yes, run `npm run gates:review -- --issues` now and decide enforce or a
  new observe window (D7141-139, D40ff-008); `gates.yml` (M4) keeps it from
  recurring.

## 10. Verification

- Before removal, each verdict was re-checked: PR #49's and #50's head SHAs
  equal the worktree HEADs (`gh pr view`); RFC-0008 on `main` holds the
  macOS signing work (`release:sign`, `viewsesh-notary`, REQ-BLD-118 to
  127, v1.21 by mission 717a-8); the two tool-evaluation records give the
  spike runs and results.
- After removal: `git worktree list` shows the main checkout and missions
  65ce-7, 65ce-8 and 65ce-9 only; `git branch --list` still shows all six
  branches.
- Spot checks of delegates' claims: `launchctl list` exit status 254 (F1);
  `aaaa111` twice in the real `status.json` (F3); `delete_branch_on_merge`
  true (`gh api`); `cleanup-legacy.py` lines 10, 38, 109 and 115 (keep
  list, `spike/*` skip, remote delete, prune); 16 registered spike
  workflows (`gh api .../actions/workflows`); no `gates.yml` in
  `.github/workflows/`.
- Not verified here: Cursor's discovery of `.claude/skills/`; whether
  Antigravity and Cursor session-start hooks can carry M3's line; how F3's
  data reached the real file; whether PR #101's work landed elsewhere.
