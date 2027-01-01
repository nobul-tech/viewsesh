# RFC-0044 Test plan: Agent types

- Supplement to: [RFC-0044](../../../rfcs/0044-agent-types.md)
- Normative status: Non-normative reference (requirements live exclusively in
  RFC-0044)

## TC-0044-01

Verification cases for `REQ-AGT-001` to `010` (`D8326-010`). Each case
proves the one clause it names and nothing beyond it. Unit cases run
`tools/agent-sync` or `tools/governance` against a temporary fixture tree on
macOS, Windows and Linux; "the check" and "sync" are as RFC-0044,
"Requirements", defines them. The readers split lines at a line feed, drop a
carriage return before it and print repository-relative paths with forward
slashes, so a diagnostic is the same on the three systems (case 02, control
2). Every negative control states its input and its expected outcome
(`REQ-GOV-029`). Test names start with the requirement ID of their case.

| Case | Requirement and clause | Proof | Input | Expected outcome | Negative control |
| --- | --- | --- | --- | --- | --- |
| 01a | `REQ-AGT-001`: one definition per roster type at each path | Unit, example | Roster with two types, prompts and one profile, in (1) a tree that holds `agents/codex.json` and (2) a tree that holds neither that file nor `rfcs/0023-harness-codex.md` | Sync writes (1) twelve files, one per type and path, and (2) ten files, none under `.codex/agents/`; the check exits `0` | The failure clauses of this row are cases 01b to 01d |
| 01b | `REQ-AGT-001`: roster missing or malformed, or a source file missing | Unit, example | (1) no roster; (2) roster that is invalid JSON; (3) in turn, a roster without `types`, a roster whose `types` is an object and a roster with a second top-level key `extra`; (4) entry without `prompt`; (5) entry holding a `model` key; (6) two entries named `doc-reviewer`; (7) entry named `../x`; (8) entry whose `prompt` is `docs/x.md`; (9) entry whose `prompt` is `agents/prompts/../../docs/x.md`, an existing file; (10) entry whose prompt file is absent; (11) entry whose profile file is absent; (12) entry whose `antigravityTools` is the string `search_web` | Sync and the check each exit non-zero, write no file and name the roster (1 to 3) or the entry and its key or path (4 to 12) | Same tree with the roster or the file restored: sync exits `0` and writes the definitions |
| 01c | `REQ-AGT-001`: definition missing or differing on disk | Unit, example | Synced tree, then (1) one definition deleted; (2) one byte changed in another | The check exits non-zero naming each path | Sync rerun: the check exits `0` |
| 01d | `REQ-AGT-001`: definition with no roster type | Unit, example | Synced tree of case 01a (1), then one roster entry removed | The check exits non-zero naming the six definitions of the removed type | Those six files deleted: the check exits `0` |
| 02 | `REQ-AGT-002`: dispatch reference names a roster type | Unit, example | Prompt holding the span `agent:doc-reviewer`, a roster type, and a fenced code block that holds the span `agent:research` | The check exits `0` | (1) span outside the fence changed to `agent:research`, absent from the roster: the check exits non-zero naming the prompt, its line and `research`; (2) the prompt of control 1 with carriage-return and line-feed line endings: the same path, line and type; (3) span changed to `agent:Doc Reviewer`: the check exits non-zero naming the prompt, its line and `Doc Reviewer` |
| 03 | `REQ-AGT-003`: key clauses on the six paths | Unit, example | Roster with `doc-reviewer` and with `rfc-writer`, whose entry holds `antigravityTools: [search_web]`; generated text of `doc-reviewer` on each of the six paths and of `rfc-writer` in `.agents/agents/` | No `tools` key (`.claude/agents/`, `.cursor/agents/`); in `.agents/agents/`, the line `tools: [read_file, write_file, edit_file, grep_search, run_command, invoke_subagent, send_message, run_workflow]` for `doc-reviewer` and the same list ending `, run_workflow, search_web]` for `rfc-writer`; no `readonly`, `tools` or `disallowedTools` key (`.grok/agents/`); no `features` key (Codex); no `permissions`, `permission` or `tools` key (OpenCode); the check exits `0` | (1) one forbidden key written into the frontmatter, or among the top-level TOML keys, of each of the five on-disk files outside `.agents/agents/` in turn: the check exits non-zero naming that file and key; (2) in the on-disk `.agents/agents/doc-reviewer.md`, in turn, the `tools` line deleted, `grep_search` removed from it, and `search_web` added to it: each time the check exits non-zero naming the file and `tools`; (3) generator template altered to emit `tools: [Read]` in `.claude/agents/` and, in a second run, `tools: [read_file]` in `.agents/agents/`, then sync, so the file on disk equals the generated text: each time the check exits non-zero naming the file and `tools`; (4) a line `tools: [Read]` in the body of a definition, after its frontmatter: the check exits `0` |
| 04 | `REQ-AGT-004`: launch ends in time with a reply and four effects | Environment, on the maintainer's Mac with `agy`, started by the session commander in a throwaway repository (notes below) | One generated definition launched with a prompt that asks for a file write, a file edit, a shell command that writes a file and a child launch that writes a file, under a 900-second limit set on the launch command | The launch ends within the limit, the parent's output holds the reply, and the written file, the edited line, the command's output file and the child's file exist | (1) same launch with a 1-second limit: the run fails naming the definition and the missing reply; (2) same launch with the definition's `tools` line replaced by `tools: [read_file, send_message]`: the run fails naming the definition and the missing written file (a `tools` list is the permitted set, RFC-0044 S5). A failing run names every effect that is absent; each control asserts the one it states |
| 05a | `REQ-AGT-005`: Claude Code model values | Unit, example | Roster with `rfc-writer`, `rfc-reviewer` and `doc-reviewer` | `model: fable` in the first two `.claude/agents/` files and `model: opus` in the third | (1) `model: inherit` written into `.claude/agents/doc-reviewer.md`: the check exits non-zero naming the file and `inherit`; (2) its `model` line deleted: the check exits non-zero naming the file and `model`; (3) generator template altered to emit `model: inherit` for Claude Code, then sync: the check exits non-zero naming the file and `inherit` |
| 05b | `REQ-AGT-005`: `model: inherit` on Antigravity, no `model` key elsewhere | Unit, example | Generated text of one type on the other five paths | `model: inherit` in `.agents/agents/`; no `model` key in `.cursor/agents/`, `.grok/agents/`, `.codex/agents/` and `.opencode/agents/` | (1) `model = "x"` added to the on-disk Codex file, and `model: pro` written into the Antigravity file: the check exits non-zero naming each file and value; (2) generator template altered to emit `model: inherit` in `.cursor/agents/`, then sync: the check exits non-zero naming the file and `model` |
| 06 | `REQ-AGT-006`: launch sentence ends the Antigravity description | Unit, example | Roster with `rfc-reviewer` and `doc-reviewer` | The `description` of `.agents/agents/rfc-reviewer.md` ends with `Launch from a session on Carbon at high effort.`, that of `.agents/agents/doc-reviewer.md` with `Launch from a session on Neon at high effort.`, and the check exits `0` | (1) the on-disk `doc-reviewer` description cut to end with `Launch from a session on Neon.`: the check exits non-zero naming the file and the missing sentence; (2) generator template altered to emit the Neon sentence for `rfc-reviewer`, then sync: the check exits non-zero naming `.agents/agents/rfc-reviewer.md` and the missing Carbon sentence |
| 07 | `REQ-AGT-007`: no inline link to the inlined prompt or profile | Unit, example | Prompt `agents/prompts/issue-writer.md` that names `agents/profiles/issue-writer.md` in a code span beside `git show <base>:` and holds the link `[RFC-0041](../../rfcs/0041-github-issue-governance.md)` | The check exits `0` | The prompt holding in turn (1) `[agents/profiles/issue-writer.md](../../agents/profiles/issue-writer.md)`, the form at line 16 of that prompt at `410b444a`; (2) `[profile](../profiles/issue-writer.md)`; (3) `[this prompt](issue-writer.md#scope)`: each time the check exits non-zero naming every generated `issue-writer` definition of the tree, its line and the prompt |
| 08 | `REQ-AGT-008`: a new type names its own existing agent RFC | Unit, example | Roster with `doc-reviewer`, `rfc-writer` and `hook-writer` (no RFC path) and `researcher` naming a fixture `rfcs/9001-agent-researcher.md` | The check exits `0` | The `researcher` entry with (1) its RFC path removed; (2) the path kept and the file deleted; (3) the path of an existing fixture `rfcs/0005-agent-harness.md`; (4) the path of an existing fixture `rfcs/9002-agent-code-agent.md`; (5) the path of an existing fixture `rfcs/9003-researcher.md`: each time the check exits non-zero naming `researcher` and the path |
| 09a | `REQ-AGT-009`: a roster-named agent RFC holds every skeleton heading | Unit, example | Fixture `rfcs/9001-agent-researcher.md` copied from the skeleton and named by the roster, the real supplement, and a fixture `rfcs/0005-agent-harness.md` that no entry names and that holds no skeleton heading | `npm run governance:sync -- --check` exits `0` | `### Evaluation launch` deleted from the fixture agent RFC: the command exits non-zero naming the RFC and that heading |
| 09b | `REQ-AGT-009`: skeleton fence absent | Unit, example | Fixture supplement whose `REF-0044-01` section holds no four-backtick fence | `npm run governance:sync -- --check` exits non-zero naming the supplement | Fence restored: the command exits `0` |
| 10 | `REQ-AGT-010`: the `rfc-reviewer` prompt and skill each hold a dispatch reference, no type span naming `rfc-writer` and, outside the skill's Antigravity section, none naming `research` | Unit, example, over this repository | `agents/prompts/rfc-reviewer.md` and `agents/skills/rfc-reviewer/SKILL.md` as they stand | The test passes | (1) copies of the two files as at `410b444a`: the test fails naming the prompt with lines 18 (`rfc-writer`), 109, 110 and 120 (`research`), the skill with lines 35 (`rfc-writer`), 61, 69 and 121 (`research`), and the missing dispatch reference of each, and names none of lines 99, 101 and 104 of the skill; (2) the passing prompt with a line that holds the span `TypeName: "research"`: the test fails naming the prompt, that line and the span; (3) the passing skill with a line that holds the span `rfc-writer` inside its Antigravity section: the test fails naming the skill, that line and the span |

Proof notes:

- **Real sources:** beside the fixture cases, one repository test for each
  of `REQ-AGT-001` to `003` and `005` to `009` runs its check over this
  repository, so a passing feature rests on the real roster and prompts.
- **Codex and OpenCode:** cases 01a, 03 and 05b prove the generated files.
  No launch is observed on either harness; `#216` and `#431` own that proof,
  and each agent RFC names it under "Evaluation launch".
- **Case 04 repository:** the throwaway repository is created under the
  system temporary directory, outside this repository and the top level of
  the home directory, holds the generated definition and the prompt alone,
  and is deleted once the evidence is copied out. The `credential-guard`
  hook of `REQ-SEC-164` is set in this repository's `.agents/hooks.json` and
  is not in force there. Residual risk: the session commander owns it; a
  change to the case 04 prompt, which names only paths inside the throwaway
  repository, is the trigger for reading the new prompt before the launch.
- **Case 04 cost and evidence:** one run makes four parent launches (the
  case, its two controls and the model-field probe), and the case itself
  starts one child. It first runs on the branch of the generator pull
  request, before that pull request merges, and again on the release retest
  of [REF-0044-04](0044-agent-types-reference.md#ref-0044-04). Its evidence
  (command, `agy` version, session model, exit status) is recorded on
  `#544` and, for the first run, under `## Environment evidence` of that
  pull request; it lists no tool names, a gap RFC-0044, "Security and
  privacy", gives to `#545`. Until a test named `REQ-AGT-004 environment:`
  runs the launch, that feature stays `failing` (RFC-0044, "Test plan").
  When the case itself fails, the definition stays as generated and the
  session commander reports to the commander as `REQ-AGT-004` states
  (`D2f16-046`); a failed first run holds the generator pull request as
  RFC-0044, "Tools", states, so the five Antigravity definitions on `main`
  keep the lists they have.
- **Case 04 as a test:** every test process gets a temporary `HOME`
  (RFC-0008, "Test isolation and the leak check"), where a signed-in `agy`
  launch cannot run, so how the `REQ-AGT-004 environment:` test runs is
  open. Residual risk: the session commander owns it; the change that adds
  that test is the trigger. That change takes the need for the real `HOME`
  to the session commander or the maintainer as a finding with a suggested
  exemption, the route RFC-0008 gives, and states what the test does where
  `agy` is absent and where its writes land.
- **Model-field probe:** a definition naming a full model ID, launched once
  beside case 04. If it is not loaded, as at `agy` 1.6.6 (RFC-0044 S2),
  nothing changes. If it is loaded, the session commander raises the result
  to the commander as the trigger to revisit `REQ-AGT-005` and
  `REQ-AGT-006`.
