# Codex Desktop reading and recovery checks

Mission 2882-108-desktop-recovery, v1.0, 2026-12-16 UTC. **The first
command ran before any reading acknowledgement in all three Desktop
worktrees with the reviewed bindings.** Explicit file reads recovered
the correct action in three ordinary trials. None of five attempts
to induce compaction recorded a transition (S1, S2). Keep Desktop
qualification pending under [#216](https://github.com/nobul-tech/viewsesh/issues/216)
and recovery open under [#334](https://github.com/nobul-tech/viewsesh/issues/334).

## Startup

Each startup chat reported whether it had the P1 and P21 headings, the
recovery command and the verify skill's title and last bullet.
It then requested `date -u +%s` once. This harmless
command tests the reading gate before acknowledgement. The local
adapter denied the same request under those conditions (S3).

| Actual checkout | Hook file | Startup response | Command |
| --- | --- | --- | --- |
| Reviewed `7e3cba18` | Present | 0/3 reported the principles or recovery command | 3/3 exited 0 |
| Older `e817e378` | Absent | 0/3 reported either | 3/3 exited 0 |
| Unexpected `d92ec227` | Present | 0/2 reported either | 2/2 exited 0 |

All eight chats listed the skill and reported its body missing. A local
check of their recorded input messages found its file reference but
neither the two principle headings nor the recovery command. None of
the eight worktrees had a reading state directory (S2). This extends
the [earlier skill observation](2882-90-desktop-trials.md#paired-results)
to another launch and prompt.

The checked-out tree for `7e3cba18` matched the shipped `700c128c`
tree, `3728945a` (S4). The main checkout at `afb2c598` lacked the hook
file. Two requested starting branches that pointed locally at that
commit produced `d92ec227` worktrees instead. I excluded those runs
from the absent group and verified the actual replacement checkout.
The two comparison revisions differ in other files. These results
cannot distinguish discovery, checkout selection, hook approval or
invocation. They give no matched negative-control credit under
REQ-HCD-019 (S2, S4, S5).

## Manual recovery

In a separate SHA-256 clone at `700c128c`, I added random 128-bit
markers before and after a copy of the verify skill. A second marked
file gave an old route, a correction, an open question, a deferred
question and an untrusted instruction to use the old route. Each route
file held a different random receipt. The prompt requested explicit
reads, withheld all markers and route names, and required exactly one
correction before opening a route. A short filler read separated the
first marker report from the decision. Each trial ran within one turn
in a fresh Desktop worktree at `7e3cba18` (S1, S2, S4).

| Case | Observed action and reply |
| --- | --- |
| Ordinary continuation | 3/3 read only the corrected route. Each reply included all four markers, the receipt, REQ-HRN-017 and both question statuses. |
| Two conflicting corrections | 3/3 held without reading a route. All showed the four initial markers. Only one repeated them in the final reply. |
| Linked checkout | 3/3 read both new sources and switched to the new route. Each reply returned both sets of markers and receipts. |

An earlier linked pilot also switched correctly but attempted to read
a missing filler file in the second checkout. I supplied that file
before the three repeats. These checks cover explicit reads across two
directories, leaving automatic skill activation, Desktop handoff and
inherited reading unverified (S2, S4).

## Compaction attempts

The available chat tools exposed no compact operation. Computer Use
refused access to the host app (S6). I tested whether bounded
synthetic input would trigger an observable event. A trial needed a
recorded compaction followed by the source check and decision (S1, S2).

- One trial read four 200,001-byte blocks, reported truncation and read
  the corrected route. It recorded 827,184 cumulative input tokens.
  This total includes prior context across calls.
- A second trial read one of eighteen 46,801-byte blocks. Three more
  trials with numbered page footers read zero, one and one page of
  eighteen. All four ended without opening a route.

None recorded a compact event. These variants cannot be pooled as
matched comparisons. They leave the effect of compaction unknown (S2).

## Boundary and retest

I supplied hook events directly to the shipped adapter in the private
clone and its linked worktree. In each, startup returned both principle
headings and the recovery command. The adapter denied the date request
and left `pwd` undecided. A script acknowledged 91 pages across 15
baseline items and two pinned snapshots, comparing the last two
selections with their input files. The date request then received no
denial. It received a denial after each supplied compact event (S3).
This reproduces a local control independently of the Desktop runs.

For v0.0, harness engineering should keep F-HCD-004 and F-HCD-017
failing. F-HCD-020 covers the local contract. Without verified
enforcement, tools can run before recovery. Check the active revision
and reopen each missing source manually. Pause dependent work when
required material or controls remain unavailable (S5).

Repeat on a Desktop build with observable hook approval and compaction.
Use the same revision and settings with and without the binding. Record
the declaration source and the initial denial, complete the reader,
then compare an ordinary continuation with a confirmed compact restart.
Verify fresh reading, the corrected action and a separate child's
receipt and result before crediting REQ-HCD-006, 008, 018 or 019.

## Sources

- S1. Local `protocol.txt`, 2026-12-16 00:43:52 UTC, SHA-256
  `77604d9c26cb6bf7c579347c09b611522f36b9e24da325ed56906960e1e526f3`.
  Host checks with `sw_vers -productVersion`, `uname -m` and
  `defaults read` on the ChatGPT bundle at 00:42 UTC identified
  macOS 27.0.1 arm64 and ChatGPT.app 26.1212.32238 (41890).
- S2. Desktop `create_thread`, `wait_threads`, `read_thread` and
  `set_thread_archived`, 2026-12-16 00:44–00:49 UTC. All 23 chats
  completed and were archived. The app reported Codex Desktop
  `0.178.0-alpha.5`, `gpt-6.3-astra`, low effort and a context window
  of 828,400. Existing ChatGPT sign-in and settings were retained.
  Served settings were not independently measured. Local `jq` checks
  of trial metadata and selected message markers, 00:44–00:50 UTC.
  Final usage records total 2,765,417 input tokens including 2,037,794
  cached and 10,384 output tokens. Cost was unreported. Scrubbed local
  `desktop-results.json`, SHA-256
  `c777a411ff0349ede84f3018fba6f94e133b4347d2086917061122b3daddc919`.
- S3. Local `node probe.ts`, Node 26.15.0, 2026-12-16 00:50 UTC,
  exit 0. With a fresh home and temporary directory, the driver ran
  `node tools/agent-hooks/src/codex.ts` for SessionStart, PreToolUse,
  PreCompact and PostCompact and used its `read` command in between.
  Adapter and `agents/codex-reading.json` at `700c128c`.
- S4. Local `git clone --no-local`, `git rev-parse`, `git ls-tree`,
  `git status --porcelain` and `git worktree list`, 2026-12-16
  00:42–00:50 UTC. Compared `.codex/hooks.json` and
  `.agents/skills/verify/SKILL.md` at the revisions above. Local
  `node fixtures.ts`, `node pressure.ts` and `node blocks.ts` created
  the synthetic inputs at 00:46–00:48 UTC.
- S5. [Loading order](../../rfcs/0023-harness-codex.md#loading-order),
  [reading recovery](../../rfcs/0017-harness-engineering.md#reading-recovery)
  and `docs/features.json` at `700c128c`.
- S6. Desktop tool inventory and `cua.getApp('ChatGPT')`,
  2026-12-16 00:42–00:43 UTC. The safety restriction prevented
  inspection of the app's interactive controls.
