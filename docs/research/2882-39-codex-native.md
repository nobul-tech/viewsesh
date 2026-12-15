# Codex CLI project files, trust and execution

Mission `2882-39-capabilities`, v1.0, 2026-12-15. Evidence for
[#216](https://github.com/nobul-tech/viewsesh/issues/216) and
REQ-HCD-004 to 009 (S1). **A reviewed hook can inject context or block a
local tool.** In a linked worktree the CLI took hook declarations from the
main checkout and ran commands in the linked working directory. Check both
locations before relying on a receipt (S2, S3).

## What the probes establish

S2 used CLI `0.178.0-alpha.5` on macOS 27.0.1 arm64. S4 repeated a subset
on `0.131.0-alpha.9`. Both used disposable SHA-1 and SHA-256 repositories.
Outcomes below agreed across object formats. Fixed local replies test
delivery to the model interface and observable tool effects. They leave
model behaviour, Desktop UI, hosted execution, Windows and Linux open.
The earlier study (S1) established the import, byte cap, child and
compaction problems. This run added project trust controls, reviewed hooks,
role files and a second build.

| Input | Observed on 0.178.0-alpha.5 (S2) |
| --- | --- |
| Project trust | With a fresh home, the root guide arrived while project configuration and project roles stayed out. Explicit `trust_level = "untrusted"` also suppressed the root guide. The global guide and explicitly activated repository skill still arrived. The trusted case added the project settings, roles, hook inventory and policy decision. |
| Guide chain | In `CODEX_HOME`, at root and in a subdirectory, a populated `AGENTS.override.md` displaced its sibling `AGENTS.md`. A deeper directory added `GUIDE.md` when configured as a fallback. Starting at root omitted both nested guides. The linked checkout supplied its edited root guide. |
| Empty overrides | A whitespace-only global override allowed the global base guide. A whitespace-only project override hid the base guide for that directory. Removing it restored that guide. The project loader selects a file before filtering empty text (S5, S6). |
| Limits and references | Seven marker bytes plus 32,761 filler bytes exhausted the default project budget. The global marker remained, the project tail and nested fallback disappeared. `@principles.md` stayed literal. Its target, Markdown in both `.agents/rules/` and `.codex/rules/`, a `.codex/prompts/` file and an `agents/profiles/` body contributed no marker automatically (S5). |
| Configuration | For `developer_instructions`, the nearest trusted `.codex/config.toml` beat the root, which beat the user file. A CLI `-c` value beat the root. The linked checkout contributed its own developer instructions. With `--ignore-user-config` and provider overrides the global guide and personal agent remained visible (S7). |
| Skills | The initial request advertised names. An explicit `$name` added description and body markers from each of `.agents/skills`, `sub/.agents/skills` on a nested launch, `.codex/skills`, `$HOME/.agents/skills` and `$CODEX_HOME/skills`. Use the documented shared `.agents/skills/<name>/SKILL.md` path (S8). |
| Command policy | A `prefix_rule` in `.codex/rules/nine.rules` with pattern `["/bin/echo","Sample39"]`, decision `forbidden` and a unique justification produced that rejection on a trusted project, including after removal of the root config. The fresh and untrusted controls reached the sandbox instead. This covers one command prefix (S9, S10). |

S4 ran 13 launches per format covering trust, configuration, discovery,
skill activation, command policy and thread identity. The older CLI kept
the root guide with explicit project distrust and included skill
descriptions before activation. Its guide reader lacks the newer
untrusted-project check (S11). Keep results specific to the build.

## Hook discovery and effects

On S2 the untrusted project listed only the user hook. Trusting the project
added eight hooks from `.codex/hooks.json`. An inline `[[hooks.SessionStart]]`
with a `[[hooks.SessionStart.hooks]]` command added a tenth entry and one
warning. Before hook review, enabled entries showed `untrusted` and produced
no receipts. After review the user, file and inline start handlers all ran.
Both project start markers appeared in developer context. Changing the file
commands yielded `modified` and skipped those handlers. Restoring them and
removing the root config restored the file hook effects. Use one declaration
format and review the commands and scripts on each change (S2, S3, S12).

In the linked checkout the main repository's reviewed JSON and inline
handlers ran, even with different linked declarations. Their `cwd` matched
the process directory under the linked checkout. Verify the actual script
resolved there. A changed declaration and a changed script are separate
checks. The probe changed only the declaration (S2, S3).

- For `exec_command`, `PreToolUse` saw `Bash` and `tool_input.command`.
  A zero-exit JSON response with `hookSpecificOutput.hookEventName` set to
  `PreToolUse`, `permissionDecision` set to `deny` and a unique
  `permissionDecisionReason` returned that reason to the fixture.
- For `list_agent_models`, the root allowed case emitted both `PreToolUse`
  and `PostToolUse`. A denial in the subdirectory returned the reason and
  omitted the post event. The modified handler control lost the denial.
  Restoring the reviewed file restored the denial there.
- The fixture tool list omitted `apply_patch` and `update_plan`. A custom
  patch call returned unsupported without a hook. OpenAI documents patch
  matching under `apply_patch`, `Edit` or `Write`, with coverage gaps for
  hosted tools and direct app calls (S12). Verify each required tool on a
  build and model advertising it before crediting enforcement.

## Roles, recovery and provenance

The CLI advertised a personal role from `$CODEX_HOME/agents/` and trusted
project roles from `.codex/agents/one.toml` and
`.codex/agents/extra/two.toml`. Each file set `name`, `description` and
`developer_instructions`. Discovery is recursive (S13, S14). Each project
description reached the parent's tool schema. A `spawn_agent` call using
the declared `agent_type` delivered that role's instructions to the child.
The direct role still worked without root config. Removing its instruction
field lost the description and child receipt despite parent exit zero (S2).

The reviewed hook observed `spawn_agent` with `agent_type` and `message`.
`SubagentStart` added a distinct developer marker via
`hookSpecificOutput.additionalContext`. The child received guide and task
markers, without the parent prompt, active skill body or spawn tool.
Check the completed spawn and wait calls, single matching receiver,
child request and final answer. For forced compaction, `PreCompact` and
`PostCompact` reported `auto`, then `SessionStart` reported `compact`.
The next request held the summary and start context but lost the skill
body retained by the low-usage control. Reopen required skills (S1, S2).

In all 98 launches the parent request's `thread-id` matched
`thread.started.thread_id` (S2, S4). Child requests linked through
`x-codex-parent-thread-id`. The child lifecycle hooks carried the parent
`session_id` plus the receiver's `agent_id`. The model field reflected the
fixture label. Hook processes lacked `CODEX_THREAD_ID`. The shell builder
sets it when given a thread ID (S15). Nested macOS Seatbelt failed with
`sandbox_apply` on ordinary shell controls, including `printenv`. Keep
shell identity, filesystem effects and approvals unverified in this run.
Use S1's attestation checks separately. A missing shell observation calls
for an isolated shell trial with matched thread IDs before claiming it.

## Repeat the comparison

Use the isolated provider and fixed event sequence in S1. Create a fresh
home, Codex home, temporary directory and Git repository for each build
and format. Allow outbound connections only to the fixture port. Keep
credentials outside the trial. Use separate markers in every input above.
Run these commands from root, the nested directory and a detached linked
checkout as applicable. Omit `--no-daemon` on the older build.

```sh
git init -q -b main --object-format=sha256
git worktree add --detach ../linked
codex --no-daemon exec --json --ephemeral --sandbox read-only --model gpt-5.4 P39Parent
codex app-server --listen stdio://
```

Commit synthetic inputs between initialization and worktree creation.
Repeat with `sha1`. Start without project trust, then compare explicit
untrusted and trusted entries for the fixture root in the isolated user
file. For hook tests send `initialize`, `initialized`, then `hooks/list`
with the launch directory in `cwds`. Review exact local commands and source
paths before applying trust in that disposable home through the same
`config/batchWrite` operation as the CLI hook browser (S16, S17).
Compare event names, marker presence, ID equality and effects in memory.
Discard the temporary tree. Repeat on build changes and leave missing
receipts open under #216.

## Sources

- S1. At `2b358c5`, [RFC-0023](../../rfcs/0023-harness-codex.md) and
  [study 2882-8](2882-8-codex-capabilities.md), including its synthetic
  method and the independent verification by 2882-11.
- S2. Disposable `node probe.ts new`, 2026-12-15 21:11:13–21:11:26 UTC,
  36 CLI launches and six hook inventories per format, commands above.
  Node 26.15.0, Apple Git 2.54.0. CLI fingerprint matches the
  [tool record](../engineering/tool-evaluations/codex.md) at `2b358c5`.
- S4. Disposable `node probe.ts old`, 2026-12-15 21:11:13–21:11:16 UTC,
  Codex app CLI, same host, fixture and comparison procedure.

OpenAI guides read 2026-12-15 via web page extraction and the Codex
manual. Page dates unknown because the guides gave none.

- S5. [Custom instructions with AGENTS.md](https://learn.chatgpt.com/docs/agent-configuration/agents-md)
- S7. [Config basics](https://learn.chatgpt.com/docs/config-file/config-basic)
- S8. [Build skills](https://learn.chatgpt.com/docs/build-skills)
- S9. [Rules](https://learn.chatgpt.com/docs/agent-configuration/rules)
- S12. [Hooks](https://learn.chatgpt.com/docs/hooks)
- S13. [Subagents](https://learn.chatgpt.com/docs/agent-configuration/subagents)
- S16. [Codex App Server](https://learn.chatgpt.com/docs/app-server)

OpenAI Codex Rust sources read by HTTPS on 2026-12-15 at the matching
CLI tags. The current trial tag points to commit
`9776d3c2ab8e0f822058177ea4db70103e76fcd6`.

- S3. [Worktree hook tests](https://github.com/openai/codex/blob/rust-v0.178.0-alpha.5/codex-rs/config/src/loader/worktree_hooks_tests.rs#L78-L169)
- S6. [Project guide loader](https://github.com/openai/codex/blob/rust-v0.178.0-alpha.5/codex-rs/core/src/agents_md.rs#L68-L208)
  and [home instructions](https://github.com/openai/codex/blob/rust-v0.178.0-alpha.5/codex-rs/codex-home/src/instructions/mod.rs#L43-L76).
- S10. [Policy file discovery](https://github.com/openai/codex/blob/rust-v0.178.0-alpha.5/codex-rs/core/src/exec_policy.rs#L749-L780)
- S11. [Earlier guide reader](https://github.com/openai/codex/blob/rust-v0.131.0-alpha.9/codex-rs/core/src/agents_md.rs#L149-L222)
- S14. [Role file search](https://github.com/openai/codex/blob/rust-v0.178.0-alpha.5/codex-rs/agent-roles/src/discovery.rs)
- S15. [Shell environment](https://github.com/openai/codex/blob/rust-v0.178.0-alpha.5/codex-rs/protocol/src/shell_environment.rs#L173-L175)
- S17. [Hook review](https://github.com/openai/codex/blob/rust-v0.178.0-alpha.5/codex-rs/tui/src/hooks_rpc.rs#L64-L97)
