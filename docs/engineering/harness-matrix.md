<!-- Generated from agents/harnesses/ (REQ-HEN-007);
     edit the source and run npm run agents:sync. -->

# Harness matrix

The tables below come from `agents/harnesses/<harness>.json`, one file per
enrolled harness, as RFC-0017 specifies.

Pending migration under #201: `claude-code`, `cursor`, `antigravity`.

## Artifact delivery

| Artifact type | Codex CLI |
| --- | --- |
| `guides` | `advises`: Root through launch directory, with directory overrides; gap Nested guides outside the launch chain and truncated tails may be absent; control Check both markers and open each applicable guide; verified 0.178.0-alpha.5 |
| `principles` | `absent`: gap The CLI received the import literally; control Read docs/design-principles.md and verify its marker |
| `area-rules` | `absent`: gap Automatic rule delivery remains unverified; control Match paths and read the canonical rule under agents/rules |
| `hooks` | `absent`: gap Discovery of an untrusted hook gave no execution receipt; control Require a receipt and a demonstrated effect. Rely on Git checks and CI meanwhile |
| `subagents` | `advises`: CLI child launch with explicit task; gap Active skills and parent instructions may be missing. Desktop evidence covers a message exchange; control Pass the full brief. Check launch, receiver, child input and result; verified 0.178.0-alpha.5 |
| `skills` | `advises`: Skill name discovered under .agents/skills, body observed on explicit activation; gap An explicitly activated body disappeared after synthetic compaction; control Reopen the skill and check the body marker on resumption; verified 0.178.0-alpha.5 |
| `saved-prompts` | `absent`: gap Automatic reviewer prompt loading is unverified; control Pass the base revision and prompt explicitly. Check the verdict against that revision |
| `context-profiles` | `absent`: gap A compacted summary can omit required context; control Check the assigned profile and reopen missing sources |
| `permissions` | `absent`: gap CLI sandbox evidence leaves project-specific controls and desktop approvals unverified; control Keep credentials outside fixtures. Verify allowed and refused effects independently |

## Evaluation launch: Codex CLI

| Row | Value |
| --- | --- |
| When | Explicit local request; Opt-in scheduler when due (--include-codex) |
| Where | macOS arm64, offline fixture only |
| Command and flags | `codex --no-daemon exec --json --ephemeral --sandbox read-only --model <model> <prompt>` |
| Environment | set: `HOME=<temporary home>`, `CODEX_HOME=<temporary Codex home>`, `TMPDIR=<temporary directory>`, `PATH=<controlled system path>`, `LANG=en_US.UTF-8`, `SHELL=/bin/sh`, `GIT_CONFIG_NOSYSTEM=1`; unset: `All inherited variables`; LaunchAgent: Default schedule excludes Codex. Explicit local opt-in only. |
| Sign-in | None for the isolated synthetic provider on 127.0.0.1 |
| Model | `gpt-5.4` |
| Allow list | Fixed synthetic responses and named probe calls only. Read-only sandbox, loopback provider. |
| Timeouts | 12 seconds per CLI, 120 seconds per set. Stop and check the named case on timeout. |
| Output format | JSON Lines. Check the final message, turn completion, exit code and any expected child receipt and result. |
| Working directory | Disposable Git repository matching the checkout object format, with synthetic files and a private home. |
