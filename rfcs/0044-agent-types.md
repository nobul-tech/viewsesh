---
rfc: "0044"
status: Accepted
accepted_date: "2027-01-01"
accepted_by: D2f16-049
created: "2026-12-31"
version: "1.4"
target:
  - v0.0
description: "Master agent RFC: one roster under agents/ from which agents:sync generates every agent type for five harnesses with all tools, per-harness models, no self-reads and one RFC per new type."
authors:
  - "session 2f16 (Claude Code) for the maintainer"
requires:
  - "0000"
  - "0005"
supersedes: []
superseded_by: []
---

# RFC-0044: Agent types

Versions:

- v1.4 (2027-01-01, session 2f16, `#475`) records the commander's
  acceptance (`D2f16-049`), freezing every `REQ-AGT` ID (`D7141-041`), and
  logs citation-only cleanups that keep every `REQ-AGT` ID and change no
  obligation (`D1062-001`): lineage wording for the citations of
  `REQ-HRN-179`, `183`, `271`, `281` and `REQ-ISS-016` in `REQ-AGT-001`,
  `003` and `005`, Design, `REF-0044-03` and `REF-0044-04`,
  which the RFC-0005 and RFC-0041 amendments superseded by `REQ-HRN-186` to
  `189` and `REQ-ISS-018`; `REQ-HRN-294` in place of superseded
  `REQ-HRN-254` in `REF-0044-04`; and the `REF-0044-03` sentence on how
  its rows bind, now past acceptance. Drops the `REF-0044-04` residual row
  on superseded `REQ-ISS-016`, which RFC-0041 v1.11 resolved with its
  `Superseded by` row. Archives `v1.1` in the history supplement.
- v1.3 (2027-01-01, session 2f16, `#475`) applies two rulings and Round 3
  findings `R3-RISK-01`, `02`, `06`, `07`, `R3-REC-04` and `13`:
  Antigravity definitions list a base set of eight tools plus the entry's
  `antigravityTools` (`D2f16-046`), and `rfc-writer` and `hook-writer` need
  no agent RFC (`D2f16-047`). Edits `REQ-AGT-003`, `004` and `008` in place
  (`D2f16-017`). v1.2 also widened the malformed roster without naming it:
  a `types` value that is not a list, and a `..` segment in a `prompt` or
  `profile` path.
- v1.2 (2027-01-01, session 2f16, `#475`) answers Round 2 findings
  `R1-OBJ-01`, `R1-RISK-07`, `R1-RISK-10`, `R2-COR-01` to `03`,
  `R2-RISK-01` to `06` and `R2-REC-01` to `08`: extends `REQ-AGT-010` to
  the `rfc-writer` hand-off, drops the roster's second top-level key in
  favor of records on `#544`, and edits `REQ-AGT-005`, `007` and `009` in
  place (`D2f16-017`).
- Older versions (v1.0 to v1.1): see
  [version history](../docs/engineering/rfcs/0044-agent-types-history.md#versions).

## Summary

This RFC makes one roster under `agents/` the source of every agent type
([Design](#terms-and-roster)), has `npm run agents:sync` generate each type
for Claude Code, Cursor (editor and agent CLI 2.x), Antigravity, Codex and
OpenCode, and fixes the rules all types share: all tools, a model per
harness, no self-reads and resolvable dispatch. Each new agent type gets its
own RFC from the template in [REF-0044-01][ref1].

## Motivation

`npm run agents:sync -- --check` passed while prompts dispatched `research`
and `rfc-writer` types that no generated definition provided, and while the
`hook-writer` definitions that `REQ-HRN-174` requires existed on no harness
(S2). Generated definitions also inherit their caller's model, list a partial
Antigravity tool set and, in two cases, link to the profile they already
carry (S2, S3). `D2f16-001` to `D2f16-004` rule on each gap, and `D2f16-021`
asks for this master RFC plus one RFC per new agent type, so that adding an
agent amends no shared Accepted RFC (S1). Issue `#475` tracks it, and
[REF-0044-04][ref4] says where each item of its scope lives. Detecting a
required type that the roster lacks is outside this RFC: the roster test
that [REF-0044-04][ref4] lists as an item of `#475` decides it.

## Requirements

Each failure names its owner, action and retest (`D40ff-008`). "The check"
is `npm run agents:sync -- --check`, which `npm run check` runs; "sync" is
`npm run agents:sync`. Sync stops without writing only under `REQ-AGT-001`;
every other row leaves sync running and names the command or test that
fails. [Design](#design) defines roster, malformed, definition, dispatch
reference and type span.

| ID | Requirement (EARS) | Target |
| --- | --- | --- |
| REQ-AGT-001 | Narrowing under `P19` the deferral of OpenCode agent generation to `#431` in superseded `REQ-HRN-183` and superseded `REQ-ISS-016` (now `REQ-HRN-187` and `REQ-ISS-018`), `agents/agent-types.json` shall be the one roster of generated agent types, each entry naming its type, its saved prompt and, where it has one, its context profile, and sync shall generate for every roster type one definition at each of `.claude/agents/<name>.md`, `.cursor/agents/<name>.md`, `.grok/agents/<name>.md`, `.agents/agents/<name>.md` and `.opencode/agents/<name>.md` and, where the tree holds `agents/codex.json`, at `.codex/agents/<name>.toml`; if the roster is missing or malformed, or an entry's prompt or profile file is missing, then sync and the check shall exit non-zero and write no file, naming the roster or the entry and its key or path, and if a definition on disk is missing, differs from the generated text or has no roster type, then the check shall exit non-zero naming the path, and in each case the author shall restore the source or delete the leftover definition, run sync and rerun the check (`D2f16-001`, `D40ff-008`). [example] | v0.0 |
| REQ-AGT-002 | Every dispatch reference in a Markdown file under `agents/prompts/`, `agents/profiles/`, `agents/skills/` or `agents/rules/` shall name a roster type; if a dispatch reference names any other type, then the check shall exit non-zero naming the file, line and type, and the author shall add the type under `REQ-AGT-008` or reword the instruction, run sync and rerun the check (`D2f16-001`, `D40ff-008`). [example] | v0.0 |
| REQ-AGT-003 | Narrowing under `P19` the Antigravity `tools` literal of superseded `REQ-HRN-179`, the `tools` allowlist of superseded `REQ-HRN-271` and the tool allow-list of superseded `REQ-ISS-016` (now `REQ-HRN-186`, `REQ-HRN-188` and `REQ-ISS-018`), every generated definition shall carry no `tools` key in `.claude/agents/` or `.cursor/agents/`; in `.agents/agents/`, one `tools` key whose list holds the base set of `D2f16-046`, spelled with the tool names the installed build accepts as [REF-0044-02][ref2] gives them, then the `antigravityTools` of the type's roster entry, and no other name; no `readonly`, `tools` or `disallowedTools` key in `.grok/agents/`; no `features` key in `.codex/agents/`; and no `permissions`, `permission` or `tools` key in `.opencode/agents/`; if the generated text or the file on disk breaks one of these clauses, then the check shall exit non-zero naming the file and the key, and the author shall correct the generator or the roster entry, run sync and rerun the check (`D2f16-002`, `D2f16-046`, `D40ff-008`). [example] | v0.0 |
| REQ-AGT-004 | When the session commander launches a generated definition on Antigravity under case 04 of [TC-0044-01][tc1], the launch shall end within that case's time limit with a reply, a written file, an edited line, a shell command's output file and a child agent's file; if the launch exceeds the limit, or the reply or one of those files or the edit is absent, then the qualification run shall fail naming the definition and what is missing, and the session commander shall report the definition, what is missing and the `agy` version to the commander, leave the definition unchanged until the commander rules, and then repeat the launch (`D2f16-002`, `D2f16-046`, `D40ff-008`). [example] [environment] | v0.0 |
| REQ-AGT-005 | Narrowing under `P19` the `model: inherit` that superseded `REQ-HRN-281` (now `REQ-HRN-189`) and RFC-0005 Design give Claude Code and Cursor definitions, every generated definition shall carry `model: fable` for `rfc-writer` and `rfc-reviewer` and `model: opus` for every other roster type in `.claude/agents/`, `model: inherit` in `.agents/agents/`, and no `model` key in `.cursor/agents/`, `.grok/agents/`, `.codex/agents/` or `.opencode/agents/`; if the generated text or the file on disk carries another model value, lacks a `model` key these clauses require or holds one where none belongs, then the check shall exit non-zero naming the file and the value or key, and the author shall correct the generator, run sync and rerun the check (`D2f16-004`, `D40ff-008`). [example] | v0.0 |
| REQ-AGT-006 | The `description` of every definition in `.agents/agents/` shall end with `Launch from a session on Carbon at high effort.` for `rfc-writer` and `rfc-reviewer` and with `Launch from a session on Neon at high effort.` for every other roster type; if the generated text or the file on disk lacks that ending, then the check shall exit non-zero naming the file and the missing sentence, and the author shall correct the generator, run sync and rerun the check (`D2f16-004`, `D40ff-008`). [example] | v0.0 |
| REQ-AGT-007 | The body of a generated definition shall hold no inline Markdown link that resolves ([Self-reads](#self-reads)) to the saved prompt or the profile that the definition inlines; if a body holds such a link, then the check shall exit non-zero naming each generated file that holds it, its line and the source file, and the author shall reword the source, run sync and rerun the check (`D2f16-003`, `D40ff-008`). [example] | v0.0 |
| REQ-AGT-008 | Each roster entry other than `doc-reviewer`, `code-reviewer`, `compliance-verifier`, `rfc-reviewer`, `issue-writer`, `rfc-writer` and `hook-writer` shall name its agent RFC as `rfcs/<NNNN>-agent-<name>.md`, with `<name>` equal to the entry's type, and that file shall exist; if an entry names no RFC, a path of another form or name, or a file that is absent, then the check shall exit non-zero naming the type and the path, and the author shall write that RFC from `REF-0044-01`, correct the entry and rerun the check (`D2f16-021`, `D2f16-047`, `D40ff-008`). [example] | v0.0 |
| REQ-AGT-009 | Each agent RFC that a roster entry names shall hold every `##` and `###` heading line of the skeleton fence, the first four-backtick fence under `REF-0044-01`, which `npm run governance:sync -- --check` shall read from `docs/engineering/rfcs/0044-agent-types-reference.md`; if such an agent RFC lacks a skeleton heading, then that command shall exit non-zero naming the RFC and the heading, and the author shall add the section and rerun it, and if `REF-0044-01` holds no skeleton fence, then that command shall exit non-zero naming the supplement, and the author shall restore the fence and rerun it (`D2f16-021`, `D40ff-008`). [example] | v0.0 |
| REQ-AGT-010 | `agents/prompts/rfc-reviewer.md` and `agents/skills/rfc-reviewer/SKILL.md`, whose dispatch instructions [REF-0044-04][ref4] lists, shall each hold a dispatch reference, no type span ([Dispatch references](#dispatch-references)) that names `rfc-writer` and, outside the skill's section "Antigravity pass-worker runtime notes", where `research` is an Antigravity built-in type, no type span that names `research`; if either file holds such a span or no dispatch reference, then the repository test of case 10 in [TC-0044-01][tc1] shall fail naming the file with the line and the span, or with the missing reference, and the author shall write the instruction as a dispatch reference to a roster type or reword it to name no type, and rerun the test (`D2f16-001`, `D40ff-008`). [example] | v0.0 |

## Design

### Terms and roster

- **Agent type:** a role with a saved prompt under `agents/prompts/` that a
  harness can launch by name as a subagent.
- **Roster:** `agents/agent-types.json`, shown in [REF-0044-02][ref2]: a
  JSON object whose one top-level key, `types`, is a list that holds one
  entry per type: `name`, `prompt`, an optional `profile`, an optional
  `antigravityTools` (a list of tool-name strings, [Tools](#tools)) and,
  for a new type, `rfc`. The roster replaces the `SUBAGENTS` constant of
  `tools/agent-sync/src/sync.ts`, which holds five types today (S3).
- **Malformed:** the roster (1) is not a valid JSON object, lacks `types`,
  holds another top-level key or holds a `types` value that is not a list;
  (2) holds an entry without `name` or `prompt`, a key outside those named
  above, or a value of another JSON type; (3) holds two entries with one
  `name`; or (4) holds a `name` with a character outside lower-case letters,
  digits and hyphens, or a `prompt` or `profile` path that holds a `..`
  segment or lies outside `agents/prompts/` or `agents/profiles/`. The
  diagnostic names the roster and, for kinds 2 to 4, the entry and key.
- **Definition:** the file sync writes for one type on one harness: the
  frontmatter of [REF-0044-02][ref2], then the saved prompt and, where the
  entry has one, the profile body, as the generator writes them today (S3).
- **Existing types:** `doc-reviewer`, `code-reviewer`,
  `compliance-verifier`, `rfc-reviewer` and `issue-writer`, which sync
  generates today, and `rfc-writer` and `hook-writer`, which have saved
  prompts (`D2f16-047`). They need no RFC of their own (`D2f16-021`);
  `REQ-AGT-001` to `007` apply to them as to every roster type.

Sync writes `.claude/agents/`, `.cursor/agents/`, `.agents/agents/` and
`.codex/agents/` today; this RFC adds `.grok/agents/`, which the Cursor agent
CLI 2.x reads ahead of `.claude/agents/` (S2), and `.opencode/agents/` (S6).
A tree without `agents/codex.json` gets no Codex definition; where such a
tree holds `rfcs/0023-harness-codex.md`, today's generator reports an
unreadable Codex source and sync fails (S3), an outcome Proposed RFC-0023
owns. Codex and OpenCode are absent from the maintainer's Mac, so tests
prove their generated files and no launch has been observed; issues `#216`
and `#431` own that proof.

### Dispatch references

A dispatch reference is a code span that starts with `agent:`; the rest of
the span is the type it names. Each generated definition carries its roster
name, so an agent launches the type by that name. `REQ-AGT-002`
reads every `.md` file under its four directories, skips fenced code blocks
and fails on a span that names no roster type, whatever follows the colon.
This RFC fixes the form: `D2f16-001` asks that the check name file, line and
type, and a marked span is what a check can find. The check sees this form
alone, and reviewers of `agents/` changes own other wording.
[REF-0044-04][ref4] lists the dispatch instructions of the `rfc-reviewer`
prompt and skill at `410b444a`, none in this form; `REQ-AGT-010` holds those
two files to it. A type span is a code span outside fenced code blocks
whose text equals a type's name or holds that name between double quotes,
as `TypeName: "research"` does, so a dispatch reference is no type span.
The skill's section runs from the heading line that starts
`### Antigravity pass-worker runtime notes` to the next heading line.

### Tools

`REQ-HRN-187` already removes every write restriction. `REQ-AGT-003` adds
the rest of `D2f16-002`; it looks for its keys in the YAML frontmatter of a
Markdown definition and among the top-level keys, bare or quoted, of a Codex
file. Claude Code grants every subagent tool when `tools` is omitted (S4),
Cursor subagents inherit the parent's tools (S8), a Codex role file must
define `name`, `description` and `developer_instructions` (S7) and OpenCode
agents start from an allow-all base policy (S6). On Antigravity a `tools`
list is the permitted set and a default set applies when the key is omitted
(S5); a launch probe on `agy` 1.6.6 on 2026-12-31 found a definition
without the key holding no write, edit, shell or delegation tool (S2). So
each Antigravity definition lists the eight base tools of `D2f16-046`, in
the order and spelling of [REF-0044-02][ref2], then the entry's
`antigravityTools` in roster order. `REQ-AGT-004` proves four effects on a
real launch and does not show which tool produced each. A failed first
case 04 launch holds the generator pull request from merging until the
commander rules. On any other launch, a session whose agent lacks a tool
its role needs reports the agent, the tool and the `agy` version to the
commander, as `D2f16-046` states. Role prompts keep stating what each role
changes (`REQ-HRN-187`).

### Models

A Claude Code definition names its model by alias (S4); a caller that
passes a model for one launch still overrides it. The type name decides the
value, as `D2f16-004` does, and the roster holds no model: an agent RFC
that wants another model needs a decision amending `D2f16-004` first. An
Antigravity subagent's `model` field takes `inherit`, `flash` or `pro` alone
(S5), so the definition carries `inherit`, and its `description`, which the
planner reads when it decides to delegate (S5), ends with the sentence of
`REQ-AGT-006`. A session's model is set when it starts, so the sentence
informs and does not enforce; [REF-0044-04][ref4] records that residual
risk and the retest `D2f16-004` asks for on each `agy` release.

### Self-reads

A definition inlines its saved prompt and its profile, so a link to either
sends the agent to text it holds. `REQ-AGT-007` reads inline links
`[text](target)` outside fenced code blocks: it drops any `#fragment`,
resolves the target against the directory of the source file that holds the
link, and fails when the result is the path of that definition's prompt or
profile. Reference-style links, code spans and the base-commit review rules
that read `git show <base>:<path>` (`REQ-HRN-068`, `REQ-HRN-181`,
`REQ-PRC-009`) are outside the check; [REF-0044-04][ref4] names the routes
it cannot see and their owners.

### Agent RFCs

A new agent type arrives with `rfcs/<NNNN>-agent-<name>.md`, at the next
free number under RFC-0000, written from [REF-0044-01][ref1], which
`rfc-writer`, `REQ-AGT-009` and reviewers read as the one definition of an
agent RFC's sections (`P17`). An agent RFC states what differs for its
type and cites this RFC for the shared rules; [REF-0044-01][ref1] also says
how it lands and which status a roster entry may name. A missing or
malformed roster, or an absent RFC file, gives `REQ-AGT-009` nothing to
read, so `npm run governance:sync -- --check` reports nothing under that
row; `REQ-AGT-001` and `REQ-AGT-008` fail those states.

### Relation to RFC-0005 and RFC-0041

This version changes no RFC-0005 or RFC-0041 text; its rows bind only once
this RFC is Accepted. `REQ-AGT-001`, `003` and `005` name the Accepted
rows they narrow under `P19`, as superseded `REQ-HRN-183` named its own.
[REF-0044-03][ref3] records each such row, each RFC-0005 passage the three
rows override, the rows that stay, when the RFC-0005 amendment lands and
the tests it changes.

## Alternatives

- **Do nothing:** each run keeps substituting agent types by hand, and the
  check keeps passing on a roster that misses dispatched types.
- **Rows in RFC-0005:** one place, but every new agent amends a large
  Accepted RFC; `D2f16-021` rules it out.
- **Per-harness lists of built-in types for `REQ-AGT-002`:** lets an
  instruction name a built-in, at the cost of five lists to keep current.
  Drawback of the chosen rule: shared instructions cannot dispatch a
  built-in by token. The session commander reverses it if an agent RFC
  needs a built-in type.
- **No `tools` key on Antigravity:** leaves no list to keep current, but
  on `agy` 1.6.6 a definition without the key held no write, edit, shell
  or delegation tool ([Tools](#tools)); `D2f16-046` rules it out. Drawback
  of the chosen list: a tool outside it is withheld until a roster entry
  lists it, and the list needs upkeep as Antigravity adds tools. A failed
  `REQ-AGT-004` launch, reported to the commander, is the reversal trigger.
- **The dispatch span, the link-only self-read check and `model: inherit`
  on Antigravity:** rejected options, drawbacks and reversal triggers are
  in [REF-0044-05][ref5].

## Security and privacy

Agent sources and transcripts an agent reads are untrusted text (`P10`),
and all tools widen what a misled agent can do. No definition stores data
or reaches the network by itself. Enforced controls sit outside the
definitions:

| Definitions | Control in force at `410b444a`, or residual risk |
| --- | --- |
| `.claude/agents/`, `.cursor/agents/` | Credential-read denies in the checked-in settings (`REQ-SEC-155`, `REQ-HRN-080`); their effect on the Cursor editor, the one surface that reads `.cursor/agents/`, is unobserved (`D65ce-066`) |
| `.agents/agents/` | The `credential-guard` hook (`REQ-SEC-164`) |
| `.grok/agents/` | Residual risk: the `Read(//**/<name>)` denies stay inert on the agent CLI 2.x, where built-in sensitive-file checks, `corpus-guard` and git hooks cover the declared gap (RFC-0005 "Harness permissions and allow rules"). Owner: `REQ-HRN-171` with `REQ-HCU-010` of Proposed RFC-0019. Trigger: the dual-reader probe those rows name. Whether a project `.grok/` directory changes which settings load is unobserved; `#495` records that question |
| `.codex/agents/` | Residual risk: the controls of Proposed RFC-0023 are unobserved on a launch. Owner: `#216`. Trigger: its first live qualification |
| `.opencode/agents/` | Residual risk: `opencode.jsonc` holds no credential-read deny and agents start allow-all (S6). Owner: `#431`. Trigger: the first OpenCode launch of a generated definition |

The write boundary each role prompt states (`REQ-HRN-187`) is an
instruction, not an enforced control; the calling session's check of
changed files and its ownership of commits catch a breach inside the
repository, and an agent's writes outside it and its own commit or push
stay uncovered.

Residual risk: the generated `credential-guard` matcher covers `read_file`,
`write_file`, `edit_file`, `run_command` and MCP calls (`REQ-SEC-164`, S3).
The other four base tools of `D2f16-046` are outside it, as a tool in an
entry's `antigravityTools` can be, so a listed tool of another name that
reads files, as `grep_search` may, passes unguarded. The risk is
accepted without a comparison of each launch's tools against the matcher.
Owner: `#545`, which lists the tools a launched agent reports against the
matcher and widens it. Revisit trigger: each case 04 launch, which the
session commander records on `#544` with its command, `agy` version,
session model and exit status.

## Test plan

[TC-0044-01][tc1] maps each requirement clause to its proof and negative
control. At acceptance two features are registered `failing`, each mapped
to an open Task issue (`D2f16-022`). One lists `REQ-AGT-001` to `003` and
`005` to `010` and maps to `#475`. The other lists `REQ-AGT-004`, stays
`failing` until a test named `REQ-AGT-004 environment:` runs the launch
(`REQ-BLD-201`), and maps to `#544`, which stays open after `#475` closes.

## Unresolved questions

None.

## Supplements

- [0044-agent-types-reference.md](../docs/engineering/rfcs/0044-agent-types-reference.md):
  agent RFC template (`REF-0044-01`), definition forms (`REF-0044-02`),
  relation to RFC-0005 and RFC-0041 (`REF-0044-03`), scope, rollout and
  residual risks (`REF-0044-04`) and further alternatives (`REF-0044-05`).
- [0044-agent-types-test-plan.md](../docs/engineering/rfcs/0044-agent-types-test-plan.md):
  verification cases and negative controls (`TC-0044-01`).
- [0044-agent-types-history.md](../docs/engineering/rfcs/0044-agent-types-history.md):
  archived `Versions:` entries.

## Sources

- S1: `docs/decisions.md` at `042c1157`, `D2f16-001` to `D2f16-004`,
  `D2f16-021` and `D2f16-022`, and at `3982f3f3`, `D2f16-046` and
  `D2f16-047`; the pull request for `#475` carries these rows to `main`.
- S2: `docs/plans/475-agent-sync-generation.md` at `042c1157`, "Audit
  summary" and its live probes; the same pull request carries the plan.
- S3: `tools/agent-sync/src/sync.ts` and `tools/agent-sync/src/codex.ts` at
  `410b444a`.
- S4: Create custom subagents; Anthropic, Claude Code documentation;
  <https://code.claude.com/docs/en/sub-agents.md>; undated; read 2026-12-31
  in a real browser (Chrome DevTools MCP); "Inherits every tool available to
  subagents if omitted"; its "Choose a model" section lists the aliases
  `opus` and `fable`; archive: none (v0.1 archive work in #225).
- S5: Subagents; Google, Antigravity documentation;
  <https://antigravity.google/docs/subagents.md>; undated; read 2027-01-01
  in a real browser (Chrome DevTools MCP); "the default tool set when
  `tools` is omitted"; the `description`, `tools`,
  `excludeDefaultComponents` and `model` rows of its "Frontmatter
  configuration (YAML)" table hold the planner, permitted-set, default-set
  and model-value statements; archive: none (v0.1 archive work in #225).
- S6: Permissions (the page quoted) and Agents; OpenCode documentation;
  <https://opencode.ai/docs/permissions/> and
  <https://opencode.ai/docs/agents/>; undated; read 2026-12-31 in a real
  browser (Chrome DevTools MCP); "starts with this ordered base policy";
  archive: none (v0.1 archive work in #225).
- S7: Subagents; OpenAI, Codex documentation;
  <https://developers.openai.com/codex/subagents>; undated; read 2026-12-31
  in a real browser (Chrome DevTools MCP); "Every standalone custom agent
  file must define"; archive: none (v0.1 archive work in #225).
- S8: Subagents; Cursor documentation;
  <https://docs.grok.com/build/agents-window/subagents.md>; undated; read
  2026-12-31 in a real browser (Chrome DevTools MCP); "Subagents inherit all
  tools from the parent"; archive: none (v0.1 archive work in #225).

[ref1]: ../docs/engineering/rfcs/0044-agent-types-reference.md#ref-0044-01
[ref2]: ../docs/engineering/rfcs/0044-agent-types-reference.md#ref-0044-02
[ref3]: ../docs/engineering/rfcs/0044-agent-types-reference.md#ref-0044-03
[ref4]: ../docs/engineering/rfcs/0044-agent-types-reference.md#ref-0044-04
[ref5]: ../docs/engineering/rfcs/0044-agent-types-reference.md#ref-0044-05
[tc1]: ../docs/engineering/rfcs/0044-agent-types-test-plan.md#tc-0044-01
