# RFC-0044 Reference: Agent types

- Supplement to: [RFC-0044](../../../rfcs/0044-agent-types.md)
- Normative status: Non-normative reference (requirements live exclusively in
  RFC-0044)

The agent RFC template that writers, checks and reviewers source
(`REF-0044-01`), the roster and the definition each harness receives
(`REF-0044-02`), how RFC-0044 relates to RFC-0005 and RFC-0041
(`REF-0044-03`), its scope, rollout and residual risks (`REF-0044-04`) and
further alternatives (`REF-0044-05`).

## REF-0044-01

Template for the RFC of one new agent type (`D2f16-021`), named
`rfcs/<NNNN>-agent-<name>.md`. Copy the skeleton, keep every `##` and `###`
heading line as written (`REQ-AGT-009` checks them) and follow
[rfcs/TEMPLATE.md](../../../rfcs/TEMPLATE.md) and
[RFC-0000](../../../rfcs/0000-rfc-process.md) for everything the skeleton
leaves open. This section is the one definition of an agent RFC's sections
(`P17`): prompts, skills and checks point here.

How an agent RFC lands:

- Its pull request reserves the next free block of ten `REQ-AGT` IDs above
  the range of RFC-0044 in
  [rfcs/README.md](../../../rfcs/README.md#requirement-id-ranges) and adds
  the type's roster entry, so an entry may name a Proposed agent RFC. A
  change that rejects or supersedes an agent RFC removes its entry.
- RFC-0044 lands first, then the generator change, then the agent RFCs.
  The generator change adds `rfc-writer` and `hook-writer` to the roster
  with no agent RFC (`D2f16-047`); the pass-worker type and `code-agent`
  arrive with their agent RFCs. The change that adds the pass-worker
  type's entry rewrites the instructions that [REF-0044-04](#ref-0044-04)
  lists and carries the case 10 test, committed failing first. Until that
  test passes, the feature that lists `REQ-AGT-010` stays `failing` and
  `#475`, its issue, stays open.
- The change that implements RFC-0044 points `agents/prompts/rfc-writer.md`
  at this section beside its hook RFC template pointer; that change's code
  reviewer owns a missing pointer.

````markdown
---
rfc: "NNNN"
status: Proposed
created: "YYYY-MM-DD"
version: "1.0"
target:
  - v0.0
description: "Agent type <name>: role, sources, harness differences and evaluation launch."
authors:
  - "Author"
requires:
  - "0000"
  - "0005"
  - "0044"
supersedes: []
superseded_by: []
---

# RFC-NNNN: Agent — <name>

Versions:

- v1.0 (YYYY-MM-DD, author, issue) states the first proposal and target.

## Summary

## Motivation

## Requirements

## Design

### Sources and dispatchers

### Harness differences

### Evaluation launch

## Alternatives

## Security and privacy

## Test plan

## Unresolved questions

## Supplements

## Sources
````

What each section holds:

- **Summary:** the role in two sentences and who launches it.
- **Motivation:** the instructions that dispatch the type, each by file, and
  the decision or issue that asks for it.
- **Requirements:** rows in the `REQ-AGT` block reserved for this RFC. State
  what is specific to the type: its role and write boundary, its inputs and
  outputs, the types it may launch and any row of another RFC it takes over.
  Cite RFC-0044 for the shared rules instead of restating them
  (`REQ-AGT-001` to `007`). Pair each failure with its owner, action and
  retest (`D40ff-008`).
- **Sources and dispatchers:** the roster entry, the saved prompt, profile
  and skills that define the role, where the prompt text comes from when it
  derives from research or another prompt, and each instruction that
  dispatches the type, written as a dispatch reference.
- **Harness differences:** one row per harness only where the type departs
  from [REF-0044-02](#ref-0044-02), such as nesting limits; write "none"
  otherwise. Models follow `REQ-AGT-005`.
- **Evaluation launch:** for each surface installed on the maintainer's Mac,
  the launch that shows the definition loads and the role's first action
  works, with its command, model and evidence location; name each surface
  that stays unobserved and the issue that owns it.
- **Test plan:** a pointer to `TC-<NNNN>-01` in the RFC's test-plan
  supplement, with a negative control for each failure clause
  (`REQ-GOV-029`).

## REF-0044-02

The roster, with one existing type and one new type:

```json
{
  "types": [
    {
      "name": "doc-reviewer",
      "prompt": "agents/prompts/doc-reviewer.md",
      "profile": "agents/profiles/doc-reviewer.md"
    },
    {
      "name": "researcher",
      "prompt": "agents/prompts/researcher.md",
      "profile": "agents/profiles/researcher.md",
      "antigravityTools": ["search_web"],
      "rfc": "rfcs/NNNN-agent-researcher.md"
    }
  ]
}
```

The Antigravity base set of `D2f16-046`, with the decision's name for each
tool and the evidence for the spelling:

| Listed name | Decision's name | Evidence |
| --- | --- | --- |
| `read_file` | `view_file` | `view_file` is a legacy name and `read_file` the active one (`docs/research/40ff-1-agy-mech-mechanisms.md`, "Matchers and active tool names") |
| `write_file`, `edit_file`, `run_command`, `invoke_subagent`, `send_message` | the same | Active names in that section, and names the generator writes at `410b444a` (RFC-0044 S3) |
| `grep_search` | the same | Unobserved: no repository record shows a tool of this name on the installed build, so it is written as the decision names it |
| `run_workflow` | the same | Named as a tool in that note, "Dynamic Workflows", and in Proposed RFC-0020, "Subagent channel"; absent from the note's list of active names |

A definition lists them as `read_file`, `write_file`, `edit_file`,
`grep_search`, `run_command`, `invoke_subagent`, `send_message`,
`run_workflow`. The case 04 launch of
[TC-0044-01](0044-agent-types-test-plan.md#tc-0044-01) shows whether the
installed build loads a definition that holds this list. `search_web`, the
extra tool of the example entry, is an active name in the same note.

Definition forms by harness. "Keys" describes the frontmatter keys of a
generated definition (TOML keys for Codex); rows of RFC-0044 require only
what the "Tool grant" and "Model" columns cite. The body after the keys is
the saved prompt and, where the roster entry has one, the profile. "Today"
is the generator at `410b444a` (RFC-0044 S3).

| Harness | Path | Keys after RFC-0044 | Tool grant | Model | Today |
| --- | --- | --- | --- | --- | --- |
| Claude Code | `.claude/agents/<name>.md` | `name`, `description`, `model` | no `tools` key (`REQ-AGT-003`); no `disallowedTools` key (`REQ-HRN-187`) | `fable` for `rfc-writer` and `rfc-reviewer`, `opus` otherwise (`REQ-AGT-005`) | generated with `model: inherit` |
| Cursor editor | `.cursor/agents/<name>.md` | `name`, `description`, `readonly` | no `tools` key (`REQ-AGT-003`); `readonly: false` (`REQ-HRN-187`) | no key (`REQ-AGT-005`) | generated with `model: inherit` |
| Cursor agent CLI 2.x | `.grok/agents/<name>.md` | `name`, `description` | no `readonly`, `tools` or `disallowedTools` key (`REQ-AGT-003`) | no key (`REQ-AGT-005`) | absent |
| Antigravity | `.agents/agents/<name>.md` | `name`, `description`, `model`, `tools` | `tools` lists the eight base names above, then the entry's `antigravityTools` (`REQ-AGT-003`); `description` ends with the launch sentence (`REQ-AGT-006`) | `inherit` (`REQ-AGT-005`) | generated with five or six of the base names |
| Codex | `.codex/agents/<name>.toml` | `name`, `description`, `developer_instructions` | no `features` key (`REQ-AGT-003`); no `sandbox_mode` key whose value holds `read-only` (`REQ-HRN-187`) | no key (`REQ-AGT-005`) | generated in this form |
| OpenCode | `.opencode/agents/<name>.md` | `description`, `mode: subagent` | no `permissions`, `permission` or `tools` key (`REQ-AGT-003`) | no key (`REQ-AGT-005`) | absent |

Evidence and limits:

- **Claude Code:** the aliases and the omitted-`tools` default come from the
  vendor page (RFC-0044 S4). A caller's per-launch model overrides the
  definition.
- **Cursor:** the editor reads `.cursor/agents/`; the agent CLI 2.x reads
  `.grok/agents/` ahead of `.claude/agents/` and skips `.cursor/agents/`
  (RFC-0044 S2, `grok 2.0.31`). The vendor page documents no frontmatter
  keys for `.grok/agents/`, so that form rests on the discovery probe alone.
- **Antigravity:** a definition naming a full model ID is not loaded, and
  `pro` resolves to another model family (RFC-0044 S2, `agy` 1.6.6). At
  `410b444a` the generator emits a `tools` list of five names for four
  types and six for `rfc-reviewer` (RFC-0044 S3).
- **Codex and OpenCode:** both forms come from vendor pages (RFC-0044 S6,
  S7) and from tests. Neither harness is installed on the maintainer's Mac,
  so no launch has been observed. OpenCode takes the agent name from the
  file name; its plugin and permission keys stay with `#431`.

## REF-0044-03

Relation to RFC-0005 and RFC-0041 (both Accepted). RFC-0044 edits
neither. Until RFC-0044 was Accepted, every row below bound as written.
Since its acceptance (`D2f16-049`), `REQ-AGT-001`, `003` and `005` narrow
the clauses below under `P19`, the way superseded `REQ-HRN-183` narrowed
the read-only clauses.

| Accepted text | Effect of RFC-0044 on acceptance |
| --- | --- |
| Row of superseded `REQ-HRN-179` (now `REQ-HRN-186`), Antigravity `tools` literal for `rfc-reviewer` | Narrowed by `REQ-AGT-003`: the definition lists the base set of [REF-0044-02](#ref-0044-02), which adds `write_file`, `edit_file`, `grep_search` and `run_workflow` to the literal |
| Row of superseded `REQ-HRN-271` (now `REQ-HRN-188`), "explicit `tools` allowlist of Design" | Narrowed by `REQ-AGT-003`: the three definitions list the base set, which adds `grep_search`, `invoke_subagent` and `run_workflow` to that allowlist; its `model: inherit` clause stands |
| Row of superseded `REQ-HRN-183` (now `REQ-HRN-187`), "`write_file` and `edit_file` in the `tools` allowlist of `.agents/agents/*.md`" | Unchanged: the base set holds both names |
| Row of superseded `REQ-HRN-281` (now `REQ-HRN-189`), Claude Code and Cursor frontmatter of Design, "Compliance verifier and RFC writer prompts" | Narrowed by `REQ-AGT-005` for the `model` key; the rest stands as superseded `REQ-HRN-183` left it |
| RFC-0005 Design, "Antigravity subagents" table | Narrowed by `REQ-AGT-003`; the RFC-0005 amendment rewrites it as a pointer to [REF-0044-02](#ref-0044-02) |
| RFC-0005 Design, "Antigravity subagents": the generated `issue-writer` definition "receives `write_file` and `edit_file` under `REQ-HRN-187`" | Unchanged: the base set holds both names |
| RFC-0005 "Security and privacy", rollback of `REQ-HRN-187`, steps 1 and 2: restore the read-only keys on Claude Code and Cursor, remove `write_file` and `edit_file` from the Antigravity `tools` and invert those branches of the write-permission check | The steps stand as written. On Antigravity they leave a list that lacks base names, so the requirement that supersedes `REQ-HRN-187` for the rollback also supersedes the Antigravity clause of `REQ-AGT-003` for the affected roles, after a commander decision amending `D2f16-046`. The steps name neither `.grok/agents/` nor `.opencode/agents/`, where `REQ-AGT-003` forbids the keys a read-only definition would need, so after a rollback the Cursor agent CLI 2.x, which reads `.grok/agents/` ahead of `.claude/agents/`, and OpenCode still launch a writable reviewer. Residual risk: the session commander who writes the RFC-0005 amendment owns it; the amendment is the trigger to extend the steps to both directories or record the gap there |
| RFC-0005 "Security and privacy", "Read-only pass workers" | Unchanged. `research` stays the pass-worker type where the harness offers it, which `REQ-AGT-010` keeps for Antigravity; the pass-worker agent RFC takes over the Claude Code clause |
| RFC-0005 Design, "Doc reviewer" (`.cursor/agents/doc-reviewer.md`, `model: inherit`) and "`model: inherit` in the first three" | Narrowed by `REQ-AGT-005`: `fable` or `opus` on Claude Code, no `model` key on Cursor |
| Row of superseded `REQ-HRN-183` (now `REQ-HRN-187`), "OpenCode native generation follows in `#431`", and RFC-0005 Design, "OpenCode interim" | Narrowed by `REQ-AGT-001`, which generates `.opencode/agents/`; every other clause of the row stands. The OpenCode plugin and permission keys stay with `#431` |
| RFC-0041 row of superseded `REQ-ISS-016` (now `REQ-ISS-018`), OpenCode native agent generation in the `#431` milestone and the `issue-writer` tool allow-list | Narrowed by `REQ-AGT-001` (that generation lands with RFC-0044) and by `REQ-AGT-003` (a generated `issue-writer` definition carries no tool allow-list outside Antigravity and, there, the base set, which is wider than read, scratch write and shell); its other clauses stand |
| Row `REQ-HRN-006`, a file with no source in a generated directory of Design, "Layout" | Unchanged. "Layout" names neither new directory, so `REQ-AGT-001` states the outcome for a leftover definition in the six agent directories, and the RFC-0005 amendment adds `.grok/agents/` and `.opencode/agents/` to "Layout" |
| Rows `REQ-HRN-005`, `REQ-HRN-283` | Unchanged; `REQ-AGT-001` adds the roster and the two directories |
| Row `REQ-HRN-174` (`hook-writer`) | Unchanged. The generator change adds `hook-writer` to the roster (`D2f16-047`), which generates the definitions the row requires; its launch evidence stays owed under the row |
| Rows `REQ-HRN-255`, `REQ-HRN-284` | Unchanged |

Order (RFC-0000, "Amendments"; `REQ-GOV-026`). The session commander who
records acceptance owns the RFC-0005 and RFC-0041 amendments. They land in
the pull request that changes the generator for `#475`, so text, code and
tests change together. Until that pull request merges the generator is
unchanged, and the overlaps stand recorded in the `REQ-AGT` rows and in the
table above. In the amendment, superseded `REQ-HRN-179`, superseded
`REQ-HRN-183`, superseded `REQ-HRN-271` and superseded `REQ-HRN-281` take
`Superseded by` fresh `REQ-HRN` rows (`REQ-HRN-186` to `189`) that carry their
surviving clauses and cite the `REQ-AGT` row that narrows each
(`REQ-AGT-003` for `179` and `271`, `REQ-AGT-001` for `183`, `REQ-AGT-005`
for `281`), and the amended `Versions:` entries list the narrowed clauses.
The same pull request moves every other consumer of those four IDs to the
successor IDs: the literal citations in role prompts, profiles and the
`rfc-reviewer` skill, the literal that sync and the check look for, test
fixtures, the feature entries that list an ID, the names of
requirement-named tests whose assertions stay the same, and active RFCs,
supplements and plans that cite an ID, which `git grep -n` for the four
IDs lists. The rows and supplements of RFC-0044, by then Accepted, are
among them: there the move is a citation-only cleanup that keeps each
`REQ-AGT` ID and is logged in `Versions:` (`D1062-001`).

Tests. Every requirement-named test under `tools/` that fails once the
generator meets the `REQ-AGT` rows changes in that pull request, in
whichever file it sits. At `410b444a` the tests that assert `model: inherit`
on a Claude Code or Cursor definition, or an Antigravity `tools` line or a
name in it, carry `REQ-HRN-005`, now-superseded `REQ-HRN-179`,
now-superseded `REQ-HRN-183`, now-superseded `REQ-HRN-271`, now-superseded
`REQ-HRN-281`, `REQ-HRN-283` or now-superseded `REQ-ISS-016` in their names
and sit in `sync.test.ts`, `agent-write-perms.test.ts` and
`issue-writer-sync.test.ts` under `tools/agent-sync/test/`. The rule also
reaches tests that run sync over a fixture tree and expect success: a
tree without `agents/agent-types.json` fails under `REQ-AGT-001`, and a
fixture `.gitattributes` that marks only the four trees generated today
fails `REQ-HRN-066` once the two new directories are outputs. Each such
fixture gains a roster and the two patterns. The author
lists each changed test under `## Test changes`, citing the `REQ-AGT` row
and, where one exists, the superseding row it follows (`REQ-BLD-045`,
`REQ-BLD-097`).

## REF-0044-04

Scope, rollout and residual risks of RFC-0044.

Where each scope item of `#475` lives:

| Item of `#475` | Home |
| --- | --- |
| Roster, generation on five harnesses, tools and models | `REQ-AGT-001` to `006` |
| Dispatch-target scan; replacing the `research` dispatch target | `REQ-AGT-002` and `REQ-AGT-010`; the pass-worker type gets its own agent RFC |
| Self-read checks | `REQ-AGT-007` for links in generated bodies; skills and other routes in the residual table below |
| One RFC per new type (`rfc-writer`, `hook-writer`, `researcher`, `code-agent`) | An agent RFC each for `researcher` and `code-agent` (`REQ-AGT-008`, `REQ-AGT-009`); `rfc-writer` and `hook-writer` join the roster without one (`D2f16-047`) |
| Failure-clause test of `REQ-HRN-174` | No RFC-0044 row; the generator change, which adds `hook-writer` to the roster |
| Refined `rfc-writer` instructions | No RFC-0044 row; the generator change, which adds `rfc-writer` to the roster |
| Profile-pointer clause of `REQ-HRN-255` | No RFC-0044 row, because no decision asks for the change; route 3 below |
| Requirement-scanning roster test | No RFC-0044 row; it stays an item of `#475` for its owner to keep or drop |
| Two harness review rules in `REVIEW.md`; the doc-review workflow launching `doc-reviewer` | No RFC-0044 row; the implementing change of `#475` (`#497` owns workflow parity) |
| Launch evidence per surface in pull requests | `#491` |
| An open Task issue for every failing feature | `#498` |

Dispatch instructions of the `rfc-reviewer` sources at `410b444a`, none
written as a dispatch reference (`REQ-AGT-010`):

| File and lines | Instruction | Type named |
| --- | --- | --- |
| `agents/prompts/rfc-reviewer.md` 18 | Leaves RFC edits to the writer role | `rfc-writer` |
| `agents/prompts/rfc-reviewer.md` 109 to 110, 120 | Dispatches the Pass 0 and Passes 1 to 4 workers, with a Claude Code substitute | `research`, `general-purpose` |
| `agents/skills/rfc-reviewer/SKILL.md` 35 | Names the role that edits the RFC | `rfc-writer` |
| `agents/skills/rfc-reviewer/SKILL.md` 61, 69 | Names the pass workers | `research` |
| `agents/skills/rfc-reviewer/SKILL.md` 99 to 105 | Antigravity orchestration paths | `self`, `research`, `rfc-reviewer` |
| `agents/skills/rfc-reviewer/SKILL.md` 121 to 122 | Claude Code substitute for the pass workers | `research`, `general-purpose` |

The change named under [REF-0044-01](#ref-0044-01) writes each as a
dispatch reference to a roster type or rewords it to name no type, apart
from the Antigravity paths of lines 99 to 105, which stay: `self` and
`research` are built-in types on Antigravity, as `general-purpose` is on
Claude Code, and a dispatch reference cannot name a built-in (RFC-0044,
"Alternatives").

Path lists. The change that first generates `.grok/agents/` or
`.opencode/agents/` adds the new directory, in the same pull request, to
each list that names the generated directories: `.gitattributes` (checked
by `REQ-HRN-066`); the opening paragraph, the hard rule and the
`agents:sync` command row of `AGENTS.md`, with the rule's source sentence
in `agents/hard-rules.json`; the harness paths of `REVIEW.md`; the `paths`
and the first invariant of `agents/rules/harness.md`; the `paths` of
`.github/workflows/harness-eval.yml`; `PFX_ART` in
`tools/harness-eval/src/scheduled.ts`; `GENERATED_PREFIXES` in
`tools/md-lint/src/generated.ts`; `COMPLIANCE_TRIGGER_PREFIXES` in
`tools/md-lint/src/pr-review-check.ts`; and the directory lists in
`agents/prompts/compliance-verifier.md` and `agents/prompts/rfc-writer.md`.
Its code reviewer reruns the search behind this list and owns a missed
list: `git grep -n -e '\.agents/' -e '\.codex/'` outside `docs/`, `rfcs/`,
`fixtures/`, test directories and the generated directories. The other
hits at `410b444a` are the generator itself, single files, the Antigravity
rule directory and Codex sources, and stay as they are. `#495` owns
`.grok/` targets other than agent definitions.

Residual risks, proofs still owed and retests:

| Risk or gap | Owner | Trigger | Action and record |
| --- | --- | --- | --- |
| Antigravity launch model: the `REQ-AGT-006` sentence informs the planner, and a session's model is set when it starts, so a roster type can run on another model family | The session commander who starts the session | Case 04 evidence, or a launch record, that names a session model outside the stated family | Restart on the stated family and repeat the launch; the evidence names the session model |
| Antigravity release retest (`D2f16-004`): the `model` field and the tool names a build accepts can change with `agy` | Session commander | Once the generator change has merged, a session that launches a generated Antigravity definition finds that `agy --version` differs from the version of the last passing launch recorded on `#544`. The hold of `REQ-AGT-004` takes precedence: while a failed launch awaits the commander's ruling, no launch is repeated | Repeat case 04 and the model-field probe of [TC-0044-01](0044-agent-types-test-plan.md#tc-0044-01), then record the launch on `#544` with the evidence RFC-0044 "Security and privacy" names; that section gives the tools a launch holds to `#545` |
| Self-read route 1: a skill links the prompt or profile that its same-named agent inlines (`issue-writer`, `rfc-reviewer`, `hook-writer`); the links serve sessions that follow the skill without the definition, so they stay | Session commander | A transcript spot-check that shows a generated agent reading its own prompt or profile through its skill | Reword the skill line to say the generated agent already holds the file |
| Self-read route 2: `agents/rules/rfcs.md` names `agents/prompts/rfc-writer.md` in a code span as a first read | The author of the generator change | The `rfc-writer` roster entry, which that change adds (`D2f16-047`) | That change rewords the rule line to say the generated agent already holds the file |
| Self-read route 3: `subagent-context` gives a Claude Code subagent its profile's path (`REQ-HRN-255`) | Session commander | The RFC-0005 amendment of [REF-0044-03](#ref-0044-03) | Decide there whether the clause drops the path for roster types |
| Area-rule budget: once Accepted, RFC-0044 and each Accepted agent RFC must be named in an area rule (`REQ-HRN-069`), and the `code-agent` profile had 9,329 characters of room at `410b444a` (`docs/engineering/context-profiles.md`) | The session commander who records acceptance | `npm run agents:sync` reports a `REQ-HRN-294` overflow of the `code-agent` profile when a rule names the RFC | Name the `#Requirements` section alone and move non-normative text to supplements (`D2f16-034`); `#528` made the budget a soft limit whose overflow is a tracked row (`REQ-HRN-295`) |
| Claude Code: no launch of a definition with `model: fable` or `model: opus` has been observed | Session commander | Merge of the generator change | One launch per model after merge, recorded on `#544`. Recovery: revert the generator's Claude Code model line and run sync |
| Cursor agent CLI 2.x: the `.grok/agents/` form rests on the discovery probe and, once present, hides `.claude/agents/` from the CLI | `#495` | Merge of the generator change | One launch of a generated definition, recorded on `#544`. Recovery: remove `.grok/agents/` from the generator and run sync, so the CLI reads `.claude/agents/` again |
| Cursor editor: unevaluated (`D65ce-066`), so dropping the `model` key from `.cursor/agents/` is unobserved | Session commander | The editor joins harness evaluation | Launch one definition there. Recovery: restore the key in the generator and run sync |
| Codex and OpenCode: no launch observed | `#216`, `#431` | The harness is installed on the maintainer's Mac | The launch each agent RFC names under "Evaluation launch" |
| Matcher after `#545` closes: a later `agy` release can add a file-reading tool, and no step sets that release's tools against the `credential-guard` matcher | `#546` | The next amendment of RFC-0044 | Apply the Round 3 finding there |
| Cursor agent CLI 2.x settings load: whether `.claude/settings.json`, with its hooks and denies, still loads beside a project `.grok/` directory stays unobserved until the discovery check of `#495`, which records the question, runs | `#546` | The next amendment of RFC-0044 | Apply the Round 3 finding there |
| Recovery state: each recovery above reverts behavior a `REQ-AGT` row requires, so `npm run check` fails until a superseding row and its test changes land with the revert | `#546` | The next amendment of RFC-0044 | Apply the Round 3 finding there |
| Superseded `REQ-ISS-016` (now `REQ-ISS-018`): whether the RFC-0041 amendment gives it a `Superseded by` fresh row, as the four `REQ-HRN` rows get, is unstated | `#546` | The next amendment of RFC-0044 | Apply the Round 3 finding there |

A recovery above reverts generator behavior that a `REQ-AGT` row requires.
After it, that row's requirement-named tests fail as written and the
feature that lists the row stays `failing` on its open issue until the
session commander brings a change of the row to the commander.

## REF-0044-05

Alternatives beyond those in RFC-0044, "Alternatives".

- **Dispatch span.** Not taken: detecting today's wording (a type name in a
  plain code span near a launch verb), or declaring dispatch targets as
  roster data. Wording detection guesses, and roster data cannot name the
  file and line that `D2f16-001` asks the check to name. Drawback of the
  span: an instruction written without it is invisible to the check, and
  existing instructions must be rewritten (`REQ-AGT-010`). Reversal: the
  session commander reopens the form when a review finds an unmarked
  dispatch instruction merged after acceptance.
- **Link-only self-read check.** Not taken: failing on the prompt or profile
  path in code spans and prose as well. Base-commit review rules name those
  paths in code spans on purpose (`REQ-HRN-068`, `REQ-HRN-181`,
  `REQ-PRC-009`). Drawback: a read instruction written around a code span
  passes. Reversal: the session commander widens the check when a
  transcript spot-check shows a generated agent following such an
  instruction.
- **`model: inherit` on Antigravity.** Not taken: `pro` or `flash`, which
  name neither Carbon nor Neon; `pro` resolved to another model family
  (RFC-0044 S2). Drawback: a role's model again depends on who launches it,
  which `D2f16-004` accepts for this harness. Reversal: the release retest
  of [REF-0044-04](#ref-0044-04), when a definition naming a full model ID
  loads.
