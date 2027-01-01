# RFC-0044 Test plan: Agent types

- Supplement to: [RFC-0044](../../../rfcs/0044-agent-types.md)
- Normative status: Non-normative reference (requirements live exclusively in
  RFC-0044)

## TC-0044-01

Verification cases for `REQ-AGT-001` to `009` (`D8326-010`). Each case
proves the one clause it names and nothing beyond it. Unit cases run
`tools/agent-sync` or `tools/governance` against a temporary fixture tree on
macOS, Windows and Linux; "the check" is `npm run agents:sync -- --check`
and "sync" is `npm run agents:sync`. Every negative control states its
input and its expected outcome (`REQ-GOV-029`). Test names start with the
requirement ID of their case.

| Case | Requirement and clause | Proof | Input | Expected outcome | Negative control |
| --- | --- | --- | --- | --- | --- |
| 01a | `REQ-AGT-001`: one definition per roster type at six paths | Unit, example | Roster with two types, prompts and one profile | Sync writes twelve files, one per type and path; the check exits `0` | Roster entry removed after sync: the check exits non-zero naming the six stale paths |
| 01b | `REQ-AGT-001`: roster missing or malformed, or a source file missing | Unit, example | (1) no roster; (2) roster that is invalid JSON; (3) entry whose prompt file is absent; (4) entry whose profile file is absent | Sync and the check each exit non-zero, write no file and name the roster or the entry and path | Same tree with the file restored: sync exits `0` and writes the definitions |
| 01c | `REQ-AGT-001`: definition missing or differing on disk | Unit, example | Synced tree, then (1) one definition deleted; (2) one byte changed in another | The check exits non-zero naming each path | Sync rerun: the check exits `0` |
| 02 | `REQ-AGT-002`: dispatch reference names a roster type | Unit, example | Prompt holding the span `agent:doc-reviewer`, a roster type | The check exits `0` | Span changed to `agent:research`, absent from the roster: the check exits non-zero naming the prompt, its line and `research` |
| 03a | `REQ-AGT-003`: key clauses for Claude Code, Cursor agent CLI, Codex and OpenCode | Unit, example | Generated text of one type on each of the four paths | No `tools` key (Claude Code); no `readonly`, `tools` or `disallowedTools` key (`.grok/agents/`); no `features` key (Codex); no `permissions`, `permission` or `tools` key (OpenCode) | One forbidden key written into each on-disk file in turn: the check exits non-zero naming that file and key |
| 03b | `REQ-AGT-003`: Antigravity `tools` equals the roster's list, which holds the six names | Unit, example | Roster list of the six names plus one more | The generated `tools` line holds exactly those seven names | (1) `edit_file` removed from the on-disk list: the check exits non-zero naming the file and `edit_file`; (2) `run_command` removed from the roster list and sync rerun: the check exits non-zero naming the generated file and `run_command` |
| 04 | `REQ-AGT-004`: reply, write, edit, shell command and subagent launch on Antigravity | Environment, on the maintainer's Mac with `agy`, in a throwaway repository, started by the session commander | One generated definition launched with a prompt that asks for the four actions | The parent receives a reply, and the written file, the edited line, the command's output file and the child's file exist | Same launch with `write_file` removed from the definition: the run fails naming the definition and the missing written file |
| 05a | `REQ-AGT-005`: Claude Code model values | Unit, example | Roster with `rfc-writer`, `rfc-reviewer` and `doc-reviewer` | `model: fable` in the first two `.claude/agents/` files and `model: opus` in the third | `model: inherit` written into `.claude/agents/doc-reviewer.md`: the check exits non-zero naming the file and `inherit` |
| 05b | `REQ-AGT-005`: `model: inherit` on Antigravity, no `model` key elsewhere | Unit, example | Generated text of one type on the other five paths | `model: inherit` in `.agents/agents/`; no `model` key in `.cursor/agents/`, `.grok/agents/`, `.codex/agents/` and `.opencode/agents/` | `model = "x"` added to the on-disk Codex file, and `model: pro` written into the Antigravity file: the check exits non-zero naming each file and value |
| 06 | `REQ-AGT-006`: launch rule stated in `agents/rules/harness.md` | Unit, example | Fixture rule file holding the statement | Sync and the check exit `0` | Statement deleted from the fixture: sync and the check exit non-zero naming the rule file and the missing statement |
| 07 | `REQ-AGT-007`: no link to the inlined prompt or profile | Unit, example | Prompt that names its own profile path in a code span beside `git show <base>:` | The check exits `0` | Prompt holding a Markdown link to its own profile: the check exits non-zero naming the generated file, its line and the prompt |
| 08 | `REQ-AGT-008`: a new type names an existing agent RFC | Unit, example | Roster with `doc-reviewer` (no RFC path) and `rfc-writer` naming a fixture `rfcs/0045-agent-rfc-writer.md` | The check exits `0` | (1) RFC path removed from the `rfc-writer` entry; (2) path kept and the file deleted: the check exits non-zero naming `rfc-writer` each time |
| 09a | `REQ-AGT-009`: agent RFC holds every skeleton heading | Unit, example | Fixture agent RFC copied from the skeleton, with the real supplement | `npm run governance:sync -- --check` exits `0` | `### Evaluation launch` deleted from the fixture RFC: the command exits non-zero naming the RFC and that heading |
| 09b | `REQ-AGT-009`: skeleton fence absent | Unit, example | Fixture supplement whose `REF-0044-01` section holds no four-backtick fence | `npm run governance:sync -- --check` exits non-zero naming the supplement | Fence restored: the command exits `0` |

Proof notes:

- **Real sources:** beside the fixture cases, one repository test per row
  runs the check over this repository, so a passing feature rests on the
  real roster, prompts and rule file.
- **Codex and OpenCode:** cases 01a, 03a and 05b prove the generated files.
  No launch is observed on either harness; `#216` and `#431` own that proof,
  and each agent RFC names it under "Evaluation launch".
- **Case 04 cost:** one token-spending launch per run. It runs before the
  feature is set to `passing` and again when `agy --version` changes
  (RFC-0044, "Models"). Its evidence (command, `agy` version, exit status)
  is recorded on `#475`.
- **Model-field probe:** a definition naming a full model ID, launched once
  beside case 04, shows whether Antigravity now loads it; a loaded
  definition is reported to the session commander as the trigger to revisit
  `REQ-AGT-005` and `REQ-AGT-006`.
