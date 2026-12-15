<!-- Generated from agents/harnesses/ (REQ-HEN-007);
     edit the source and run npm run agents:sync. -->

# Harness matrix

The tables below come from `agents/harnesses/<harness>.json`, one file per
enrolled harness, as RFC-0017 specifies.

## Artifact delivery

| Artifact type | Alpha CLI (alpha) | Gamma IDE (gamma) | Beta Agent (beta) |
| --- | --- | --- | --- |
| `guides` | `advises`: Root AGENTS.md at session start; verified 1.4.0; probe REQ-HAL-001 | `advises`: Root AGENTS.md as an always-on rule; verified 3.0.1; probe REQ-HGA-001 | `advises`: Root AGENTS.md and CLAUDE.md; verified 2.2.0; probe REQ-HBE-001 |
| `principles` | `advises`: Generated always-on rule file; verified 1.4.0; probe REQ-HRN-210 | `advises`: Generated rule, always on; verified 3.0.1; probe REQ-HRN-210 | `advises`: Generated always-on rule file; verified 2.2.0; probe REQ-HRN-210 |
| `area-rules` | `advises`: Path-scoped rule files; verified 1.4.0; probe REQ-HRN-210 | `advises`: Rules the model picks by description; verified 3.0.1; probe REQ-HRN-210 | `advises`: All rules load at start; gap No path scoping; control Always-loaded budget check; verified 2.2.0; probe REQ-HBE-001 |
| `hooks` | `absent`: gap No hook runs; control Pre-commit and CI checks | `blocks`: hooks.json wiring; verified 3.0.1; probe REQ-HRN-210 | `blocks`: settings.json hook wiring; verified 2.2.0; probe REQ-HRN-210 |
| `subagents` | `advises`: Generated reviewer subagents; verified 1.4.0; probe REQ-HRN-210 | `absent`: gap No subagent files; control Reviewers start from saved prompts | `advises`: Generated reviewer subagents; verified 2.2.0; probe REQ-HRN-210 |
| `skills` | `advises`: Skills listed by description; verified 1.4.0; probe REQ-HRN-210 | `advises`: Skills folder read on demand; verified 3.0.1; probe REQ-HRN-210 | `advises`: Skills listed by description; verified 2.2.0; probe REQ-HRN-210 |
| `saved-prompts` | `advises`: Named in the delegation prompt; verified 1.4.0; probe REQ-HRN-210 | `advises`: Named in the delegation prompt; verified 3.0.1; probe REQ-HRN-210 | `advises`: Named in the delegation prompt; verified 2.2.0; probe REQ-HRN-210 |
| `context-profiles` | `advises`: Quoted in the delegation prompt; verified 1.4.0; probe REQ-HRN-210 | `advises`: Quoted in the delegation prompt; verified 3.0.1; probe REQ-HRN-210 | `advises`: Quoted in the delegation prompt; verified 2.2.0; probe REQ-HRN-210 |
| `permissions` | `blocks`: Deny rules in settings; verified 1.4.0; probe REQ-HRN-210 | `blocks`: settings.json deny \| allow rules; verified 3.0.1; probe REQ-HRN-210 | `blocks`: Deny rules in settings; verified 2.2.0; probe REQ-HRN-210 |

## Evaluation launch: Alpha CLI (alpha)

| Row | Value |
| --- | --- |
| When | Daily under the scheduled run; On demand |
| Where | The maintainer's Mac |
| Command and flags | `alpha -p <prompt> --model <model>` |
| Environment | set: `ALPHA_TRUST=0`, `HOME=empty run directory`; unset: `ALPHA_*`, `API_KEY`; LaunchAgent: launchd PATH only |
| Sign-in | Subscription login, checked before each run |
| Model | `alpha-small` |
| Allow list | Per-probe list in the fixture configuration |
| Timeouts | 300 seconds per session |
| Output format | stream-json |
| Working directory | Temporary repository, SHA-256 |

## Evaluation launch: Gamma IDE (gamma)

| Row | Value |
| --- | --- |
| When | Weekly |
| Where | CI job harness-gamma |
| Command and flags | `gamma run --prompt <prompt> --model <model>` |
| Environment | set: none; unset: none; LaunchAgent: None in CI |
| Sign-in | CI federation token |
| Model | `gamma-lite` |
| Allow list | Allow list file in the temporary repository |
| Timeouts | 600 seconds per run |
| Output format | json |
| Working directory | Temporary repository, SHA-1 |

## Evaluation launch: Beta Agent (beta)

| Row | Value |
| --- | --- |
| When | Daily under the scheduled run |
| Where | The maintainer's Mac |
| Command and flags | `beta --print <prompt> --model <model> --allow <allow-list>` |
| Environment | set: `BETA_HOME=run home`; unset: `BETA_*`; LaunchAgent: launchd PATH only; isolation gap: User-scope hooks still load, listed as information |
| Sign-in | Subscription login |
| Model | `beta-fast` |
| Allow list | --allow per entry |
| Timeouts | 300 seconds per session |
| Output format | stream-json |
| Working directory | Temporary repository, SHA-256 |
