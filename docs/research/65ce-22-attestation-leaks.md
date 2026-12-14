# Unexplained attestation files: origin, root cause and prevention

**Intent**: **Purpose**: Record where each of the seven unexplained files in
the main checkout's `.git/agent-attestation/` came from, why the writes
reached the real common git directory, whether they can recur on `main`,
how to prevent them, and the files' removal (RFI 65ce-14). **Scope**: The
seven files mission 65ce-19 kept on 2026-12-13, the code that writes to that
directory at `8a736cd`, and the transcripts and git history that date each
write. The test leak through a git hook's `GIT_DIR` (PRs #99 and #146)
belongs to [research 65ce-16](65ce-16-shipped-broken-harness.md), linked
here, not repeated; building any proposal belongs to the missions the
Session Commander assigns. **Audience**: The commander, and the agents that
build the proposals.

v1.1 (2026-12-13): doc review 65ce-22-1-docrev-note shortened the title,
cited REQ-HRN-012 for the fail-open write and marked RFC-0016 as not yet on
`main`; the author added mission 65ce-26's finding on `attest-agy.test.ts`
(issue #135) to section 5 and narrowed what P2 refuses.
v1.0 (2026-12-13), mission 65ce-22-attestation-leak-rca, delegated by
Session Commander 65ce. No independent verifier: the author matched each
file's modification time to a tool call or session in a transcript,
reproduced the probe leak in a temporary repository, and re-ran the
agent-hooks and harness-eval tests in a throwaway clone. Transcript text is
data
(D7141-029): this note cites sessions, tool calls and timestamps only.
Times are UTC; the files' local times are UTC-8.

## 1. Summary

- **Six of the seven files are manual probes by agents of session 65ce.**
  Three missions ran the `session-context` hook by hand, with made-up
  session IDs, to measure what a real session start prints. The hook
  records attestation values for every session ID it receives, in
  `<git-common-dir>/agent-attestation/<id>.json`, and every linked worktree
  shares the main checkout's common git directory. So the probes wrote into
  the real `.git`, whether they ran in the main checkout or in a worktree
  (section 3).
- **The seventh is real hook state left behind.** The `check-on-stop` hook
  wrote `50ee2b75-1917-43bb-9498-98e9a7ea1340.stop.json` for a real
  Antigravity session 55 minutes before PR #109 removed the hook. Nothing on
  `main` reads `*.stop.json` files, so it was orphaned (section 3).
- **None of the seven is a test leak.** The test suites at `8a736cd` write
  nothing into the common git directory of the repository they run in, nor
  into a git hook's `GIT_DIR` (section 5).
- **The probe leak can still happen on `main`.** `session-context` at
  `8a736cd` writes on every run, has no probe mode, and accepts any safe
  token as a session ID; a probe from a worktree reproduces the leak in a
  temporary repository (section 5).
- **Prevention** (section 6): a probe mode for the hook (P1), writing only
  harness-shaped session IDs (P2), a check of the directory's contents (P3),
  a rule for agents who run hooks by hand (P4), and state cleanup when a
  stateful hook is retired (P5). The Session Commander reserved
  REQ-HRN-300 to 309 and REQ-PRC-090 to 094 for them (RFI 65ce-22-1);
  the IDs below are proposals, not RFC rows.
- **The seven files are removed**, after byte-for-byte copies were checked by
  SHA-256 (section 7). The 368 files named by UUID are real session state;
  each matches a real transcript, and they stay.

## 2. Method

1. Listed `.git/agent-attestation/` (`git rev-parse --git-common-dir` is
   `.git`) and read the seven files.
2. Found every writer of the directory at `origin/main` (`8a736cd`) with
   `git grep`, and the removed `check-on-stop` hook with
   `git log -S lastFailureHash`.
3. Searched the Claude Code, Antigravity, Cursor and Grok transcripts of
   2026-12-13 with `jq`, for tool calls that mention each ID or run
   `session-context` in the minute of each file's modification time.
4. Checked each of the 368 UUID-named files against the transcript stores
   for a session with that ID.
5. Reproduced the probe leak in a temporary repository, and re-ran the
   agent-hooks and harness-eval tests in a throwaway clone (section 5).
   Neither run touched the real `.git`: its listing matched before and
   after each run.

## 3. The seven files

`session-context` (`tools/agent-hooks/src/session-context.ts`,
`writeAttestationFile`) writes `{conversationId, rootConversationId?,
model?}`, indented by two spaces, to
`<git-common-dir>/agent-attestation/<session ID>.json` (RFC-0007 "Filling
the values", REQ-HRN-103). The six probe files
have that shape, without a `model`, because the probes sent none.

| File | Modified (UTC) | Content | Written by | Ruling |
| ---- | -------------- | ------- | ---------- | ------ |
| `probe-before.tmp.json` | 2026-12-13 20:34:39 | `conversationId` `probe-before.tmp` | Mission 65ce-4-4-green-code: tool call at 20:34:37.130Z runs `probe-order.sh before.tmp`, which pipes `{"session_id":"probe-<arg>","cwd":"<65ce-4-followup worktree>"}` into `session-context.ts --via claude` | manual probe by an agent |
| `probe-after.tmp.json` | 2026-12-13 20:34:48 | `conversationId` `probe-after.tmp` | The same script, `after.tmp`, tool call at 20:34:47.181Z | manual probe by an agent |
| `measure.json` | 2026-12-13 20:45:23 | `conversationId` `measure` | Mission 65ce-4-budgets-and-decisions: tool call at 20:45:22.536Z runs `measure.py` against the 65ce-4-followup worktree; the script calls `session-context.ts` with `session_id` `measure` to measure REQ-HRN-010's output size | manual probe by an agent |
| `child.json` | 2026-12-13 20:45:24 | `conversationId` `child`, `rootConversationId` `root` | The same `measure.py` run: it calls `session-context.ts --via agy` with an Antigravity subagent payload (`conversationId` `child`, `rootConversationId` `root`) to measure REQ-HRN-279's output size | manual probe by an agent |
| `65ce-10-check.json` | 2026-12-13 22:34:32 | `conversationId` `65ce-10-check` | Mission 65ce-10-harness-local-fixes: tool call at 22:34:32.250Z runs `session-context-check.sh`, which pipes `{"session_id":"65ce-10-check","cwd":"<main checkout>"}` into the worktree's `session-context.ts` to read its harness status lines | manual probe by an agent |
| `65ce-10-check-2.json` | 2026-12-13 23:07:17 | `conversationId` `65ce-10-check-2` | The same mission: tool call at 23:07:17.041Z runs a second `session-context-check.sh` (`session_id` `65ce-10-check-2`, the main checkout's hook) | manual probe by an agent |
| `50ee2b75-1917-43bb-9498-98e9a7ea1340.stop.json` | 2026-12-13 06:20:37 (2026-12-12 22:20:37 local) | `lastFailureHash` (a SHA-256) | The `check-on-stop` hook (`--via agy`, `stopStateFilePath` at `8533159^`) for Antigravity session `50ee2b75-1917-43bb-9498-98e9a7ea1340`, whose transcript runs 06:01 to 06:34Z in this repository. The hook records the hash of a failing `npm run check` and deletes the file only after a passing one; PR #109 (`8533159`, 07:15Z) removed the hook | real hook state, orphaned: no code at `8a736cd` reads it |

Mission 65ce-19 recorded `child.json` as "child/root": that is its
content (`child` with root `root`), not a path; the file sits at the top
of the directory, like the others. `measure.py` had also run at 19:29Z; the
20:45Z run rewrote both files.

## 4. Root cause

### 4.1 The probe leak (six files)

Five whys:

1. **Why are probe files in the real `.git`?** `session-context` wrote
   them when agents ran it by hand with made-up session IDs.
2. **Why did a run by hand reach the real `.git`?** The hook resolves the
   directory with `git rev-parse --git-common-dir` from the payload's `cwd`
   (with inherited `GIT_*` variables removed, `cleanGitEnv`). Each probe's
   `cwd` was the main checkout or a linked worktree, and a linked
   worktree's common git directory is the main checkout's `.git`. RFC-0007
   chose that directory so a worktree made mid-session finds its session's
   file. Working in a worktree therefore gives no isolation here.
3. **Why did agents run the real hook on the real repository?** They
   needed what a real session start prints: REQ-HRN-010's and
   REQ-HRN-279's size caps (65ce-4), the section order of REQ-HRN-290
   (65ce-4-4), and the harness status lines REQ-HRN-244 reads from the real
   `status.json` (65ce-10). That output depends on the real repository's
   files, so a temporary repository would not do.
4. **Why could they not get the output without the write?** The hook's one
   entry point both builds the context and records attestation values, with
   no probe or dry-run mode. It accepts any token matching
   `^[A-Za-z0-9][A-Za-z0-9._-]{0,127}$` as a session ID, and it reports
   nothing about the write: a success prints nothing, and its `catch`
   swallows a failure (citing REQ-HRN-012's fail-open).
5. **Why did nothing catch it?** Isolation was specified for tests (strip
   `GIT_*`, temporary repositories: PRs #99 and #146) but not for agents
   who run hooks by hand. No rule tells them to, and nothing lists the
   directory's contents. Mission 65ce-19 found the files by looking.

**Root cause:** `session-context` writes shared, durable session state as a
side effect of producing its output. The repository gives agents no way to
see the output without the side effect, and nothing that would notice
writes for sessions that do not exist.

Swiss cheese layers, each of which had a hole:

| Layer | Barrier that existed | Hole |
| ----- | -------------------- | ---- |
| Prevention (design) | `safeSessionFilePath` keeps every write inside `agent-attestation/` | Any safe token is a session ID; no probe mode |
| Prevention (rules) | `AGENTS.md`: make changes in a git worktree | A worktree shares the common git directory, so it does not isolate attestation state; no rule covers running hooks by hand |
| Detection | Writes fail open (REQ-HRN-012) | Silent: no notice that a write happened for an unknown ID |
| Audit | Mission 65ce-19 listed the directory by hand | No check lists it; the directory is never pruned (368 real files in two days) |

Corrective action type (the `/investigate` hierarchy): P1 and P2 are
structural and remove the trigger; P3 is an audit layer; P4 alone would be
behavioural, the weakest. Recurrence risk without them: high. Three
missions in one afternoon probed the hook, and mission 65ce-17 has a probe
worktree.

### 4.2 The orphaned stop state (one file)

1. **Why was the file left?** `check-on-stop` kept one state file per
   session and deleted it only after a passing `npm run check`; session
   `50ee2b75`'s last check under the hook failed.
2. **Why was it never removed?** PR #109 removed the hook and its code
   but not the state files it had written. The 15 test copies that
   mission 65ce-19 removed include five more `.stop.json` files from tests
   of the same hook.
3. **Why did the PR not remove them?** No rule says that retiring a hook
   that keeps state also removes or migrates that state.

**Root cause:** retiring a stateful hook has no cleanup step. The file was
harmless (nothing reads it), but it was indistinguishable from a leak and
cost an investigation. Recurrence risk: medium, since hooks that keep
state keep being added and removed.

## 5. Can it still happen on `main`?

**The probe leak: yes, at `8a736cd`.** `writeAttestationFile` is
unchanged. Reproduction A (temporary repository, linked worktree at
`.scratch/worktrees/wt`, `session-context.ts` from `8a736cd`, clean
environment): a probe with `session_id` `probe-repro` and the worktree as
`cwd` wrote `probe-repro.json` into the main repository's
`.git/agent-attestation/`. The worktree's own git directory
(`.git/worktrees/wt`) got nothing, and the real viewsesh directory's listing
did not change.

**The test leak: no.** Reproduction B (a `git clone --no-local` of the
repository at `8a736cd` in a temporary directory, `node_modules` linked,
`HOME` and `TMPDIR` temporary, every `GIT_*` variable removed) ran
`node --test tools/agent-hooks/test/ tools/harness-eval/test/` twice. The
first run used a clean environment, the second the variables a git hook
exports (`GIT_DIR`, `GIT_WORK_TREE` and `GIT_INDEX_FILE` pointing at a
sentinel repository). Both passed 266 of 266. Neither added a file to the
clone's `.git` (outside `objects/`, `refs/` and `logs/`) or to the
sentinel's `.git`, so PRs #99 and #146 hold. These are the suites whose
fixtures mission 65ce-19 removed. Mission 65ce-26 (issue #135) confirmed
the same for `attest-agy.test.ts` on its own: before PR #99 its
`session-context` handoff test, run under a git hook's `GIT_DIR`, wrote
`00000000-0000-4000-8000-000000000010.json` into the hook repository's
common git directory; at `41de637` it writes nothing there. Its #135 PR
adds a guard test for that file, proved red against the code before #99.
That test and #146's are the existing barriers against the test leak, so
this note proposes no third. A test that runs a hook with the live
repository as `cwd` and a non-UUID fixture ID would still be refused by
P2; one with a UUID fixture ID would not, and only P3 would find its file.

**The stop-state leak: no.** `check-on-stop` is gone since PR #109; no code
at `8a736cd` writes or reads `*.stop.json`.

## 6. Prevention proposals

Each proposal names the barrier it adds, the artifact it changes, a target
version and the action when its check fails (D40ff-008). The suggested IDs
fall in the ranges the Session Commander reserved on RFI 65ce-22-1
(REQ-HRN-300 to 309 in RFC-0005, REQ-PRC-090 to 094 in RFC-0015). They are
proposals until an RFC change accepts them. The builders are the missions
that own the files under the coordination contract.

| ID | Proposal | Barrier (layer) | Artifact | Target | Failure action | Suggested IDs |
| -- | -------- | --------------- | -------- | ------ | -------------- | ------------- |
| P1 | **Probe mode.** `session-context --probe` (and the same flag on every hook that writes state) prints exactly what a real run prints and writes nothing; `measure.py`-style scripts and agents use it. A test runs the hook with `--probe` against a temporary repository and asserts its common git directory is byte-identical before and after | Structural: removes the trigger (prevention) | `tools/agent-hooks/src/session-context.ts` and its test; RFC-0005 | v0.0 | The test fails naming each file written | REQ-HRN-300 to 302 (RFC-0005) |
| P2 | **Write only harness-shaped session IDs.** `writeAttestationFile` writes only when the ID is a lowercase RFC 9562 UUID that is not an all-zero test pattern (`00000000-...`), the shape of all 368 real files. Before it lands, an RFC-0014 probe confirms the shape for each harness (this note saw UUIDs from Claude Code and Antigravity sessions; the Cursor agent CLI 2.x shape is unchecked). On any other ID it writes nothing and prints one line naming the ID and pointing to `--probe` | Structural (prevention), and detection through the notice | `session-context.ts`, its tests (fixture IDs become UUIDs); RFC-0005, RFC-0007 REQ-HRN-103's session file | v0.0 | The hook prints the notice; a test feeds `measure`, `child` and `00000000-0000-4000-8000-000000000010` and asserts no file | REQ-HRN-303 to 305 (RFC-0005) |
| P3 | **Directory check.** `npm run check` (or the maintenance pass of note 65ce-9) lists files in `<git-common-dir>/agent-attestation/` that are not `<UUID>.json`, and real files older than 30 days, naming each with the command that removes it. It extends 65ce-16's E6 (test isolation check) to this directory rather than duplicating it | Audit | `tools/repo-check/**` or the maintenance tool of RFC-0016 (mission 65ce-12, not yet on `main`); note 65ce-9's regular maintenance items | v0.0 | The check fails naming each path; owner: the session commander, at once | REQ-HRN-306 to 307 (RFC-0005), or within mission 65ce-12's RFC-0016 range |
| P4 | **Rule for running hooks by hand.** An agent that runs a repository hook by hand uses its probe mode, or runs it in a throwaway clone (`git clone --no-local`), which has its own `.git`; a linked worktree is not isolated, because it shares the common git directory. It also removes, in the same session, any state file it created | Behavioural (prevention); holds only with P1 to P3 | `agents/rules/harness.md` (HRN rule), synced to `.claude/`, `.cursor/`, `.agents/` | v0.0 | `lint:instructions` and doc review; P3 catches what the rule misses | REQ-PRC-090 to 091 (RFC-0015) |
| P5 | **Retire state with its hook.** A PR that removes a hook that writes state lists the state paths and removes or migrates them, and the PR body records it; RFC-0016's decision propagation covers it | Process (prevention) | RFC-0016 (mission 65ce-12); PR template | v0.0 | Code review fails the PR naming the state paths left | within mission 65ce-12's RFC-0016 range |

Barrier analysis, replaying the 2026-12-13 timeline with each in place:

- **P1:** each of the three missions needed only the output. With a
  documented `--probe`, the scripts would have used it and written
  nothing. P1 alone relies on agents choosing the flag, which is why P2
  backs it.
- **P2:** every probe ID (`probe-before.tmp`, `measure`, `child`,
  `65ce-10-check`) fails the UUID shape, so all six writes are refused
  even without P1. P2 does not stop a probe that sends a real-looking UUID;
  P3 catches that one only by age.
- **P3:** it would have listed the six files at the next `npm run check`
  in any worktree, the same afternoon, and `50ee2b75...stop.json` since
  2026-12-12.
- **P4:** behavioural; it would have helped only an agent that read the
  rule, so it is kept as the explanation behind P1 to P3, not as a
  barrier on its own. Until it lands, session 65ce's coordination contract
  (local session scratch, not tracked; its section 4, "Hook probes")
  carries it for that session's missions.
- **P5:** it would have removed `50ee2b75...stop.json` (and the five test
  `.stop.json` files) in PR #109.

Coverage across harnesses: P1 and P2 change one hook shared by Claude Code,
Cursor and Antigravity (`--via`), so they cover all three. P3 runs where
`npm run check` runs, on every harness and in `lefthook` `pre-push`. P4 is
synced to all three harnesses' rule files.

## 7. Removal

The script
`.scratch/session-00401494-29b9-4f51-a7ad-c2526cd165ce/65ce-22-delete-attestation-files.sh`
(local session scratch, not tracked) copied each file to
`65ce-22-attestation-evidence/` in the same directory with `cp -p`, checked
each copy's SHA-256 against the original, and only then removed the
original by its explicit path, logging each step with a UTC timestamp to
`65ce-22-attestation-delete.log`.

| File | SHA-256 | Removed (UTC) |
| ---- | ------- | ------------- |
| `child.json` | `bfdb306786a9dd2d2a0a57c1b963d1baafaafec0ca169dd666139a0a6c461ae5` | 2026-12-14 00:00:47 |
| `measure.json` | `eb6c1b646cf9fb603d4083ff6feec15110e2494f8b7f40e2139c8fcc3485a8e6` | 2026-12-14 00:00:47 |
| `probe-before.tmp.json` | `bbb599b9fdcb7fa45f2216847d3f7d4b5bb211fe1c518d0ec7e4de01643d553f` | 2026-12-14 00:00:47 |
| `probe-after.tmp.json` | `03c3b4f647d55d8ba7b81d698e7ad6ca6f2e4b7622ca8c34dfff46fe11d06e63` | 2026-12-14 00:00:47 |
| `65ce-10-check.json` | `dd324b618f2915e02727dafd466aea21dd3c9a0fc9f889b9e2a747418bad7b31` | 2026-12-14 00:00:47 |
| `65ce-10-check-2.json` | `358badbb7871c2c64a4e260b9eaefe2a34bc4323d4584ec31b6f5224a071d78d` | 2026-12-14 00:00:47 |
| `50ee2b75-1917-43bb-9498-98e9a7ea1340.stop.json` | `3a620ba1273c635be2bf701503f133683cb6339ce85678368cde63499d248d23` | 2026-12-14 00:00:47 |

No file was kept. The only file ruled real hook state,
`50ee2b75...stop.json`, belongs to a hook removed in PR #109, so no live hook
reads it. Afterwards the directory holds only `<UUID>.json` files, each
the session file of a real session.

## 8. Requests for information

- **RFI 65ce-22-1 (closed): Which requirement ID ranges do P1 to P5
  use?** The Session Commander answered on 2026-12-13 as suggested:
  REQ-HRN-300 to 309 (RFC-0005) and REQ-PRC-090 to 094 (RFC-0015). P5
  stays in mission 65ce-12's RFC-0016 range.
- **RFI 65ce-22-2: Who builds P1 to P3, and when?** `tools/agent-hooks/**`
  belongs to mission 65ce-12 on 2026-12-13, and P3 overlaps 65ce-16's E6 and
  note 65ce-9's maintenance items. Suggest: one small mission after
  65ce-12's hook PR merges builds P1 and P2 test-first, and P3 joins E6's
  check (why: P1 and P2 remove the trigger, and P3 gives one check, not
  two).

## 9. Sources

- Code at `8a736cd`: `tools/agent-hooks/src/session-context.ts`
  (`writeAttestationFile`, `runSessionContext`),
  `tools/agent-hooks/src/agy-hook.ts` (`gitCommonDir`, `cleanGitEnv`,
  `safeSessionFilePath`); at `8533159^`:
  `tools/agent-hooks/src/check-on-stop.ts` (`stopStateFilePath`,
  `writeLastFailureHash`).
- [RFC-0007](../../rfcs/0007-agent-attestation.md) "Filling the values"
  and REQ-HRN-103; [RFC-0005](../../rfcs/0005-agent-harness.md)
  REQ-HRN-010, 012, 279 and 290; RFC-0014 REQ-HRN-244.
- PRs #99, #109 (`8533159`) and #146 (`df1eb39`).
- Transcripts of session `00401494-29b9-4f51-a7ad-c2526cd165ce`: subagents
  65ce-4-4-green-code (`agent-a547a9b95ffec0e40`, tool calls at 20:34:37Z
  and 20:34:47Z), 65ce-4-budgets-and-decisions (`agent-ab8143c6947fb9b70`,
  `measure.py` written at 19:29:55Z, run at 20:45:22Z),
  65ce-10-harness-local-fixes (`agent-abc5b6cf49f842706`, 22:34:32Z and
  23:07:17Z) and 65ce-19-branch-and-workflow-cleanup
  (`agent-acee3f838bd8cb619`); Antigravity conversation
  `50ee2b75-1917-43bb-9498-98e9a7ea1340` (06:01 to 06:34Z, 2026-12-13).
- [Research 65ce-9](65ce-9-maintenance.md) F3 and M9;
  [research 65ce-16](65ce-16-shipped-broken-harness.md) defect 2, E6 and
  E7.
