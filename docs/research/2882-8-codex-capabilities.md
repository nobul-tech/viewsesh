# Codex instruction, delegation and recovery probes

Mission `2882-8-capability-research`, v1.0, 2026-12-15. Evidence for
[#216](https://github.com/nobul-tech/viewsesh/issues/216) under D2882-001
(S1). **Read the principles explicitly, give each child a complete brief
and reload active skills after compaction.** The CLI omitted those inputs
in different runs. One failed child launch left the parent exit code at
zero (S2). These probes inform the harness RFC. Live evaluation remains open.

## Probe matrix

On macOS 27.0.1 the ChatGPT Desktop 26.1212.21740 bundle supplied Codex CLI
`0.178.0-alpha.5`. A separate Codex app 26.513.20950 reported CLI
`0.131.0-alpha.9` and received only a version check (S2). Each CLI result
below comes from the first binary with a synthetic provider. A marker in a
request shows delivery. Following the instructions requires a separate test.

| Capability | Observed in the CLI (S2) | Implication for viewsesh |
| --- | --- | --- |
| Instructions | Starting in `docs/` gave global, root, then nested override markers. The override displaced the nested `AGENTS.md`. Starting at root gave neither nested marker. The literal `@docs/design-principles.md` appeared without the target text. A marker in `.agents/rules/test.md` stayed absent. | Open linked principles, applicable area rules and guides below the launch directory. |
| Instruction limit | With a large root guide, exactly 32,768 ASCII bytes reached the request. The global marker remained. The root tail and nested override disappeared. This matches the default project cap (S4). | Check the last expected marker as well as the first. Count bytes separately from the project's character budget (S1). |
| Skills | The initial request included the repository skill name. Its description and body markers appeared only after an explicit `$test-viewsesh` mention, consistent with the default since CLI 0.176.0 (S5). | Name the required skills and verify the body was read. Implicit selection remains unknown. |
| Hooks | The app server listed the user `SessionStart` hook as enabled and untrusted in both checkouts. No run produced its receipt. OpenAI requires review of non-managed hooks (S6, S7). | Check trust and an actual receipt separately. An entry in a list gives no enforcement evidence. |
| Subagents | With `fork_context` omitted or false, `spawn_agent` completed with one receiver. The child's request lacked the spawn tool. With true, the ephemeral run reported a missing rollout, zero receivers and a failed call, then `turn.completed` and exit 0. | Inspect the completed `collab_tool_call` status and receiver count. Verify the child's own result before claiming delivery. |
| Context inheritance | Both successful child requests contained global, root and child markers. Neither carried the parent's prompt marker or activated skill body. | Put scope, sources, worktree, permissions and return criteria in each brief. |
| Compaction | A forced local summary preserved global, root and user markers and added the summary marker. The activated skill body disappeared. The low-usage control kept it. | Reopen required skills and check outstanding instructions against durable sources before resuming. |
| Permissions | Both sandbox profiles could read `AGENTS.md`. Creating a marker failed under `:read-only` (exit 1, file absent) and succeeded under `:workspace` (exit 0, file present). | Test approval behaviour separately from filesystem access (S8). |
| Worktrees | A linked checkout used its own edited root guide plus the nested override. Combining `--worktree` and `--ephemeral` failed before any request (exit 1). | For this ephemeral launch, create the worktree with Git first and run inside it. |

## Desktop evidence and open checks

In the active Desktop chat the research child received its assignment and
the repository guide. The parent returned the requested synthetic marker
(S3). This confirms two-way messaging in one session. It leaves the guide's
delivery path and the extent of inherited history unknown.

OpenAI describes app subagents (S9) and managed worktrees starting on a
detached HEAD by default (S10). A linked worktree can also pick up hooks
from its main checkout (S6). Before crediting Desktop with a control,
the harness evaluator can repeat the marker tests in a disposable project,
compare the parent and child before and after compaction, inspect both hook
sources, and verify the branch and permission controls in the app. Use a
reviewed neutral hook to check receipts on each surface. Until then, keep
trusted execution, hosted summaries, managed worktrees and approval prompts
open as gaps. The CLI did not exercise those paths.

## Reproducing the CLI observations

S2 used a new temporary Git repository, separate temporary `HOME`,
`CODEX_HOME` and `TMPDIR`, and a fresh environment with system Git config
disabled. A local Responses fixture bound to `127.0.0.1` served fixed
events. macOS Seatbelt restricted outbound connections for `exec` and
`app-server` to that port. The isolated config selected only that fixture
(`wire_api = "responses"`, model label `gpt-5.4`, updates and analytics
off). Codex reported fallback model metadata. No credentials or inference
were involved. Compare only known synthetic markers, event types, status
and counts in memory. Keep raw requests and event streams out of logs.

1. Give each guide, referenced file, rule, skill description and skill body
   a distinct marker. Put the global guide in `CODEX_HOME`, the project guide
   at root, and `AGENTS.md` and `AGENTS.override.md` in `docs/`. In the root
   guide reference the marked file with `@docs/design-principles.md`. Add
   `.agents/rules/test.md` and `.agents/skills/test-viewsesh/SKILL.md`
   (S5). In the user `hooks.json`, add a `SessionStart` command that touches
   a receipt. Leave it untrusted. Commit the project fixtures
   in the disposable repository. Change only the linked root marker after
   creating it with `git worktree add --detach ../linked`.
2. With this isolation and provider in place, run the following commands.
   Repeat the first `codex exec` from each `docs/` and with `--worktree`
   at root. For the size case, append a tail marker after 32,768 ASCII
   bytes in the original root guide. For the stdio server, send `initialize`,
   `initialized`, then `hooks/list` with both roots in `cwds` (S7).

   ```sh
   codex --no-daemon exec --json --ephemeral --sandbox read-only ZParent8
   codex --no-daemon exec --json --ephemeral --sandbox read-only '$test-viewsesh ZParent8'
   codex app-server --listen stdio://
   codex sandbox --permission-profile :read-only -- /bin/test -r AGENTS.md
   codex sandbox --permission-profile :read-only -- /usr/bin/touch read-only
   codex sandbox --permission-profile :workspace -- /bin/test -r AGENTS.md
   codex sandbox --permission-profile :workspace -- /usr/bin/touch workspace
   ```

3. Stream `response.created`, `response.output_item.added`,
   `response.output_item.done` and `response.completed` with a fixed
   message. For child tests, replace the first message with a
   `multi_agent_v1` namespace `spawn_agent` call carrying only the child
   marker as `message`. Vary `fork_context` as above. Distinguish child
   input from the parent's copy of the function call.
4. For compaction, set `model_auto_compact_token_limit = 16000` (S11).
   Start with the explicit skill, return a `list_agent_models` call and
   report 20,005 total tokens instead of the control's 37. Return a unique
   summary marker when a request has no tools. Compare the next request
   with the control's second request.

## Verification by 2882-11

An independent reviewer repeated the synthetic driver on macOS 27.0.1
with CLI `0.178.0-alpha.5` (2026-12-15 17:09 UTC). All nine CLI observations
in the matrix reproduced, including the failed child launch with exit
zero. The parent confirmed the separate Desktop message exchange (S3).

## Sources

- S1. [Decision log](../decisions.md), `docs/decisions.md` at `b43aeb2`,
  D2882-001, D65ce-008 and D65ce-011.
- S2. Local `node probe.ts`, 2026-12-15 17:04:54–17:04:55 UTC. Disposable
  driver, method and commands above, plus `sw_vers -productVersion`,
  `codex --version` in each bundle and
  `plutil -extract CFBundleShortVersionString raw` on each app's Info.plist.
- S3. Live Desktop `send_message` round trip, checked 2026-12-15 17:05 UTC
  by this mission. Send and reply marker matched (`ZHandback8`).

S4 through S11 are OpenAI guides, read 2026-12-15 via the Codex manual and
the linked web pages. Publication dates were absent.

- S4. [Custom instructions with AGENTS.md](https://learn.chatgpt.com/docs/agent-configuration/agents-md)
- S5. [Build skills](https://learn.chatgpt.com/docs/build-skills)
- S6. [Hooks](https://learn.chatgpt.com/docs/hooks)
- S7. [Codex App Server](https://learn.chatgpt.com/docs/app-server)
- S8. [Sandbox](https://learn.chatgpt.com/docs/sandboxing)
- S9. [Subagents](https://learn.chatgpt.com/docs/agent-configuration/subagents)
- S10. [Worktrees](https://learn.chatgpt.com/docs/environments/git-worktrees)
- S11. [Configuration Reference](https://learn.chatgpt.com/docs/config-file/config-reference)
