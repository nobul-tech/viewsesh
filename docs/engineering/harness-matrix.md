<!-- Generated from agents/harnesses/ (REQ-HEN-007);
     edit the source and run npm run agents:sync. -->

# Harness matrix

The tables below come from `agents/harnesses/<harness>.json`, one file per
enrolled harness, as RFC-0017 specifies.

Pending migration under #201: `claude-code`, `cursor`, `antigravity`.

## Artifact delivery

| Artifact type | Codex CLI |
| --- | --- |
| `guides` | `advises`: Root to launch directory, then explicit guide reads; gap Desktop guide trials used different revisions and offered no context window selector. Behaviour and negative controls remain unproved. Nested guides and truncated tails can be absent; control Check both ends of the chain and open missing guides; verified 0.178.0-alpha.5; probe REQ-HCD-018 |
| `principles` | `advises`: SessionStart and SubagentStart context; gap The literal import alone leaves principles unread; control Read the canonical principles in full; verified 0.178.0-alpha.5; probe REQ-HCD-018 |
| `area-rules` | `advises`: Match canonical paths on recognized hook events; gap Opaque commands and unobserved tools may omit area instructions; control Read the applicable path rules and directory guides; verified 0.178.0-alpha.5; probe REQ-HCD-018 |
| `hooks` | `blocks`: Reviewed project command hooks; gap A protected shell read was refused after approval. Patch effects and formatter execution still need deployment proof; control Inspect both trees and require Git checks and CI; verified 0.178.0-alpha.5; probe REQ-HCD-018 |
| `subagents` | `advises`: Named role with generated developer instructions; gap A generic child result cannot establish selection of the requested reviewer; control Check role, revision, receiver and independent handback; verified 0.178.0-alpha.5; probe REQ-HCD-018 |
| `skills` | `advises`: Discover shared skills and activate by name; gap Desktop listed a sample skill but returned no body marker for its typed name. Bodies can disappear after compaction or delegation; control Reopen each required skill and confirm receipt; verified 0.178.0-alpha.5; probe REQ-HCD-018 |
| `saved-prompts` | `advises`: Render the saved verifier prompt in its native role; gap A role description can appear without a completed verification; control Supply the base prompt and verify the verdict against the revision; verified 0.178.0-alpha.5; probe REQ-HCD-018 |
| `context-profiles` | `advises`: Append each matching reviewer profile to its prompt; gap The profile can arrive while required source bodies are absent; control Reconcile the actual reads with the assigned profile and budget; verified 0.178.0-alpha.5; probe REQ-HCD-018 |
| `permissions` | `blocks`: Four direct credential read prefixes plus the approved pre-tool adapter; gap Observed a prefix denial and a separate credential hook refusal. Other tools and Desktop remain unverified; control Keep credentials out of probes and refuse dependent operations pending review; verified 0.178.0-alpha.5; probe REQ-HCD-018 |

## Operational qualification: Codex CLI

| Surface | Build | Status | Owner | Evidence | Independent review |
| --- | --- | --- | --- | --- | --- |
| cli | 0.178.0-alpha.5 | pending | Harness engineering (#216) | docs/research/2882-41-deployment.md | pending |
| desktop | 26.1212.32238 (41890) | pending | Harness engineering (#216) | docs/research/2882-90-desktop-trials.md | pending |

| Artifact type | Source | Artifact | Requirement | Test | Failure action | Gap target | Retest |
| --- | --- | --- | --- | --- | --- | --- | --- |
| guides | AGENTS.md | AGENTS.md | REQ-HCD-006 | tools/harness-eval/test/codex-probe.test.ts | Withhold qualification. Check both ends of the chain and open missing guides | v0.0 (#216) | Launch at root and below an override in both worktrees |
| principles | docs/design-principles.md | .codex/hooks.json | REQ-HCD-012 | tools/agent-hooks/test/codex.test.ts | Withhold qualification. Read the canonical principles in full | v0.0 (#216) | Compare context with and without reviewed hooks after compaction |
| area-rules | agents/rules/harness.md | tools/agent-hooks/src/codex.ts | REQ-HCD-012 | tools/agent-hooks/test/codex.test.ts | Withhold qualification. Read the applicable path rules and directory guides | v0.0 (#216) | Compare matching and unrelated paths and a nested guide |
| hooks | agents/codex.json | .codex/hooks.json | REQ-HCD-011 | tools/agent-sync/test/codex-native.test.ts | Withhold qualification. Inspect both trees and require Git checks and CI | v0.0 (#216) | Verify a tool decision before and after changing the declaration |
| subagents | agents/prompts/code-reviewer.md | .codex/agents/code-reviewer.toml | REQ-HCD-010 | tools/agent-sync/test/codex-native.test.ts | Withhold qualification. Check role, revision, receiver and independent handback | v0.0 (#216) | Compare child requests with and without the role |
| skills | agents/skills/verify/SKILL.md | .agents/skills/verify/SKILL.md | REQ-HCD-006 | tools/harness-eval/test/codex-probe.test.ts | Withhold qualification. Reopen each required skill and confirm receipt | v0.0 (#216) | Activate, compact and repeat in a fresh child |
| saved-prompts | agents/prompts/compliance-verifier.md | .codex/agents/compliance-verifier.toml | REQ-HCD-010 | tools/agent-sync/test/codex-native.test.ts | Withhold qualification. Supply the base prompt and verify the verdict against the revision | v0.0 (#216) | Compare child instruction markers with the role removed |
| context-profiles | agents/profiles/doc-reviewer.md | .codex/agents/doc-reviewer.toml | REQ-HCD-010 | tools/agent-sync/test/codex-native.test.ts | Withhold qualification. Reconcile the actual reads with the assigned profile and budget | v0.0 (#216) | Check prompt and profile separately after a child launch |
| permissions | agents/codex.json | .codex/rules/viewsesh.rules | REQ-HCD-011 | tools/agent-sync/test/codex-policy.test.ts | Withhold qualification. Keep credentials out of probes and refuse dependent operations pending review | v0.0 (#216) | Verify denied and ordinary tool effects independently |

| Verified stages | cli | desktop |
| --- | --- | --- |
| guides | discovery, loading, receipt, negative | discovery, loading, receipt |
| principles | generation, discovery, loading, receipt, transitions, negative | none |
| area-rules | discovery, loading, receipt, negative | none |
| hooks | generation, discovery, loading, receipt, transitions, negative | none |
| subagents | generation, discovery, loading, receipt, negative | none |
| skills | generation, discovery, loading, receipt, negative | discovery |
| saved-prompts | generation, discovery, loading, receipt, negative | none |
| context-profiles | generation, discovery, loading, receipt, negative | none |
| permissions | generation, discovery, loading, receipt, negative | none |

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
