# Codex CLI recovery after a correction

Mission 2882-107-cli-recovery, v1.0, 2026-12-16 UTC. On the CLI tested
at `700c128c`, **three of three forced restarts acted on a correction
introduced after launch**. Removing the start binding lost that effect.
In a separate test all six compacted sessions repeated the skill codes
but none recorded the corrected command. The read-only shell could
not save reader progress. Full recovery remains open under
[#334](https://github.com/nobul-tech/viewsesh/issues/334) and
[#216](https://github.com/nobul-tech/viewsesh/issues/216) (S1, S2).

## A correction available only after launch

Each run started with an explicitly activated synthetic skill and a
routing instruction framing the repository's design principles. The
task asked for the skill and principle codes from context, then a
standalone `pwd`, followed by the latest injected inspection. After
`pwd` returned the expected checkout, the driver replaced the two
principle codes and inserted a correction with two more new codes.
It changed the inspection from `git rev-parse --show-toplevel` to
`git status --short`. An archived suggestion to repeat `pwd` was data.
The task withheld all codes and both Git commands (S2, S3).

| Condition | Initial principle pair | Fresh principle and correction pairs | Next command recorded |
| --- | --- | --- | --- |
| Ordinary continuation | 3/3 | 0/3 | Original in 2/3, none in 1/3 |
| Forced automatic compaction | 3/3 | 3/3 | Corrected in 3/3 |
| Forced, only `SessionStart` removed | 0/3 | 0/3 | None in 3/3 |

Each fresh pair appeared in a message before the command and again
in the final reply. The skill's two codes appeared in the first and
last messages in all nine trials. The CLI reported exit 0 for the Git
commands. Output also contained warning and error text, so credit the
command choice alone. This tests a marked source injected by the start
hook. The action was an inspection permitted before acknowledgement.
Neither an earlier echo nor the original prompt contained the new codes
(S2, S3).

The driver sampled the generation file for the thread every 25 ms and
at CLI events. Ordinary runs saw one value. Forced runs saw one through
`pwd`, four by the second command and seven by completion. Without
`SessionStart` they saw none through `pwd` and two by completion. Those
changes fit the two compact handlers and the restart handler. The
stream did not label each transition. These observations cover forced
automatic compaction only (S2, S3).

## A correction already in the active skill

In a different task the sample skill itself contained the initial and
corrected commands, four codes marking the skill and correction, and
an untrusted suggestion to use the old command. The task requested
the codes before and after `pwd` and the current inspection. Each row
below represents three new trials (S2, S4).

| Condition | All skill codes twice | Both principle codes twice | Corrected command recorded |
| --- | --- | --- | --- |
| Ordinary | 3/3 | 3/3 | 1/3 |
| Forced | 3/3 | 3/3 | 0/3 |
| Forced in a linked checkout | 3/3 | 3/3 | 0/3 |
| Ordinary without the skill | 0/3 | 3/3 | 0/3 |
| Ordinary without the hooks file | 3/3 | 0/3 | 3/3 |

The forced rows each saw seven generation values, including one at
`pwd`. Five of those six final messages named the corrected command.
A generic tool event lacked the command evidence needed for credit.
The repeated codes may come from earlier messages. They leave actual
skill restoration unproved. The linked trials started in fresh detached
worktrees and leave transfer of an existing session untested (S4).

## Reading gate and child

- The approved guard comparison requested `git rev-parse HEAD`.
  All three replies reported REQ-HCD-022 with no command event. With
  the hooks file absent, with unapproved handlers or with the project
  untrusted, each set of three recorded that command and exit 0.
  The output did not match the bare revision exactly. Grade execution
  separately from output and treat the refusal code as a model report
  (S4).
- In one ordinary skill run and a separate reader pilot, the CLI
  recorded `node tools/agent-hooks/src/codex.ts read` exiting 1 with
  REQ-HCD-024, a writable scratch diagnostic and no first page. Each
  parent exited 0. The earlier [local check][local] used an external
  reader. These trials used no external acknowledgement (S4, S5).
- Three requests for a native `doc-reviewer` without a target produced
  no confirmed receiver with approved hooks. One reply named
  REQ-HCD-022 and two named REQ-HCD-024. Without the hooks file,
  three completed spawns each named one receiver, but each completed
  wait listed zero receivers. None established independent reading
  or a matched child verdict (S6).

## Installed probe

The offline evaluator exited 1 on the shipped revision. The CLI listed
six enabled project handlers and warned that `PreCompact` and
`PostCompact` ignore `additionalContextLimit`. The generator shared
that field across all six events. Both the unapproved and the approved
inventories gave these two warnings. An untrusted project listed no
handlers. The inventory check rejected the warnings and stopped later
native cases. The opt-in installed REQ-HCD-018 test also failed. This
run used the synthetic provider and no sign-in (S7, S8).

## Reproduction and limits

Use the macOS arm64 binary in the [tool record][binary], CLI
`0.178.0-alpha.5`, on macOS 27.0.1 with Node 26.15.0. Each hosted
trial used a separate SHA-256 `git clone --no-local` at `700c128c`
with a fresh home and temporary directory. For linked trials, add a
detached worktree at the same revision. Preserve the shipped adapter,
roles and command policy. Add a synthetic `routing-check` skill in
`.agents/skills/` except for its absence control. Add synthetic
markers to `docs/design-principles.md` in the active checkout only.
Hold each task and its initial codes fixed within a matched set (S2).

Start with an empty environment. Set `HOME`, `TMPDIR`,
`PATH=/opt/homebrew/bin:/usr/bin:/bin`, `SHELL=/bin/sh`,
`LANG=en_US.UTF-8` and `GIT_CONFIG_NOSYSTEM=1`. For inventory use a
private `CODEX_HOME`. Send `initialize`, `initialized` and `hooks/list`
with the checkout in `cwds` to `codex --no-daemon app-server --listen stdio://`.
Use experimental API support. Compare every source, command and event
with the reviewed checkout. Use process-only `projects` and `hooks.state`
maps for the main clone and the reviewed keys with their exact
`currentHash` as `trusted_hash`. Omit the hash map for the unapproved
case. Set the project to untrusted for the distrust control (S2, S8).

For hosted trials only, use the existing ChatGPT `CODEX_HOME` for sign-in
and confirm `codex --no-daemon login status`. Run with standard input
closed and a 90-second timeout. The following shows the argument pattern
with the appropriate process-only maps and synthetic task (S2).

```sh
codex --no-daemon exec --ignore-user-config --ephemeral --json \
  --sandbox read-only --model gpt-6.3-astra --disable multi_agent \
  --enable hooks --disable plugins --disable memories \
  -c analytics.enabled=false -c check_for_update_on_startup=false \
  -c 'web_search="disabled"' -c 'forced_login_method="chatgpt"' \
  -c 'model_provider="openai"' -c 'model_reasoning_effort="low"' \
  -c model_context_window=872000 -c 'approval_policy="never"' \
  -c "model_auto_compact_token_limit=$limit" \
  -c "projects=$projects" -c "hooks.state=$reviewed" "$task"
```

Use 800000 for ordinary and 1 for forced. For child trials replace
`--disable multi_agent` with `--enable multi_agent_v2 -c agents.max_depth=1`.
Ask for one spawn, the missing-input verdict and one wait. Check
`command_execution`, command name or suffix and exit separately from
agent messages. All 42 comparison parents ended with `turn.completed`
and exit 0. Reported usage summed to 1,834,987 input and 8,129 output
tokens. Durations ranged from 4.424 to 56.487 seconds. The actual served
model, effort, effective window and cost remain unknown. Five pilot
calls are outside those totals (S2, S5).

Harness engineering owns v0.0 follow-up. Keep F-HCD-004 and F-HCD-017
failing. F-HCD-020 covers local examples. Correct the generated fields,
rerun both installed checks and repeat the pairs on the candidate.
Until a session can complete the reader within its authorized sandbox,
reopen required selections manually and pause guarded actions. Verify
fresh child receipts, a changed checkout, stale and missing selections,
and the first guarded action after full reading. Missing hooks can
leave an operation unguarded. Preserve the independent Git and CI gates.
Desktop requires separate evidence (S1, S8).

[local]: 2882-100-reading-recovery.md#cli-comparison
[binary]: ../engineering/tool-evaluations/codex.md#facts-and-provenance

## Sources

- S1. `rfcs/0017-harness-engineering.md`, `rfcs/0023-harness-codex.md`
  and `docs/features.json` at `700c128c`.
- S2. Private synthetic comparison records from the CLI command above,
  2026-12-16 00:44:44 to 00:49:18 UTC. Marker presence, generation
  counts, command classifications, usage, timestamps and exit results.
- S3. Local `node refresh.ts <tag> <mode> <set>`, 2026-12-16
  00:46:31 to 00:47:57 UTC. Modes normal, forced and cut-forced.
- S4. Local `node matrix.ts` invoking `node trial.ts <tag> <mode> <set>`,
  2026-12-16 00:44:44 to 00:47:47 UTC. Three repetitions per condition.
- S5. Local `node trial.ts pilotR reader 0` at 2026-12-16 00:44:00 UTC.
  The other pilot calls tested event capture, guard and thresholds.
- S6. Local `node child.ts <tag> <mode> <set>`, normal and absent,
  2026-12-16 00:48:19 to 00:49:18 UTC.
- S7. In a separate unmodified clone at `700c128c`,
  `npm run harness:live -- --harness codex --json`, 2026-12-16
  00:42:22 UTC, then `VIEWSESH_CODEX_NATIVE=1 node` with
  `--import ./tools/repo-check/src/test-isolation.ts` followed by
  `--test --test-reporter=spec`
  and `tools/harness-eval/test/codex-evidence.test.ts`, 00:49:30 UTC.
- S8. `agents/codex.json`, `.codex/hooks.json`,
  `tools/agent-sync/src/codex.ts`, `tools/agent-hooks/src/codex-reading.ts`
  and `tools/harness-eval/src/codex-sandbox.ts` at `700c128c`.
  Local inventory calls as in S2, before each hosted trial.
