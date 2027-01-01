---
rfc: "0044"
status: Proposed
created: "2026-12-31"
version: "1.1"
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

- v1.1 (2027-01-01, session 2f16, `#475`) answers Round 1 findings
  `R1-OBJ-01`, `02`, `R1-COR-01` to `12`, `R1-RISK-01` to `10` and
  `R1-REC-01` to `09`: edits `REQ-AGT-001` to `009` in place (`D2f16-017`)
  and adds `REQ-AGT-010`, `D2f16-045`, `REF-0044-04` and `REF-0044-05`.
- v1.0 (2026-12-31, session 2f16, `#475`; `D2f16-001` to `D2f16-004`,
  `D2f16-021`) states the first proposal, target v0.0: `REQ-AGT-001` to
  `009`, the agent RFC template (`REF-0044-01`), the definition forms
  (`REF-0044-02`) and `TC-0044-01` with paired negative controls
  (`REQ-GOV-029`).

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
[REF-0044-04][ref4] says where each item of its scope lives.

## Requirements

Each failure names its owner, action and retest (`D40ff-008`). "The check"
is `npm run agents:sync -- --check`, which `npm run check` runs; "sync" is
`npm run agents:sync`. Sync stops without writing only under `REQ-AGT-001`;
every other row fails the check alone. [Design](#design) defines roster,
malformed, definition and dispatch reference.

| ID | Requirement (EARS) | Target |
| --- | --- | --- |
| REQ-AGT-001 | Narrowing under `P19` the deferral of OpenCode agent generation to `#431` in `REQ-HRN-183` and `REQ-ISS-016`, `agents/agent-types.json` shall be the one roster of generated agent types, each entry naming its type, its saved prompt and, where it has one, its context profile, and sync shall generate for every roster type one definition at each of `.claude/agents/<name>.md`, `.cursor/agents/<name>.md`, `.grok/agents/<name>.md`, `.agents/agents/<name>.md` and `.opencode/agents/<name>.md` and, where the tree holds `agents/codex.json`, at `.codex/agents/<name>.toml`; if the roster is missing or malformed, or an entry's prompt or profile file is missing, then sync and the check shall exit non-zero and write no file, naming the roster or the entry and its key or path, and if a definition on disk is missing, differs from the generated text or has no roster type, then the check shall exit non-zero naming the path, and in each case the author shall restore the source or delete the leftover definition, run sync and rerun the check (`D2f16-001`, `D40ff-008`). [example] | v0.0 |
| REQ-AGT-002 | Every dispatch reference in a Markdown file under `agents/prompts/`, `agents/profiles/`, `agents/skills/` or `agents/rules/` shall name a roster type; if a dispatch reference names any other type, then the check shall exit non-zero naming the file, line and type, and the author shall add the type under `REQ-AGT-008` or reword the instruction, run sync and rerun the check (`D2f16-001`, `D40ff-008`). [example] | v0.0 |
| REQ-AGT-003 | Narrowing `REQ-HRN-179`, `REQ-HRN-271` and the tool allow-list of `REQ-ISS-016` under `P19`, and beyond `REQ-HRN-183`, every generated definition shall carry no `tools` key in `.claude/agents/` or `.cursor/agents/`; no `readonly`, `tools` or `disallowedTools` key in `.grok/agents/`; in `.agents/agents/` a `tools` list equal to the roster's Antigravity tool list (`D2f16-045`); no `features` key in `.codex/agents/`; and no `permissions`, `permission` or `tools` key in `.opencode/agents/`; if the generated text or the file on disk breaks one of these clauses, then the check shall exit non-zero naming the file and the key or the missing or extra tool, and the author shall correct the roster or the generator, run sync and rerun the check (`D2f16-002`, `D40ff-008`). [example] | v0.0 |
| REQ-AGT-004 | When the session commander launches a generated definition on Antigravity under case 04 of [TC-0044-01][tc1], the launch shall end within that case's time limit with a reply, a written file, an edited line, a shell command's output file and a child agent's file; if the launch exceeds the limit, or the reply or one of those files or the edit is absent, then the qualification run shall fail naming the definition and what is missing, and the session commander shall correct the roster's Antigravity tool list or the generator, run sync and repeat the launch (`D2f16-002`, `D2f16-045`, `D40ff-008`). [example] [environment] | v0.0 |
| REQ-AGT-005 | Narrowing under `P19` the `model: inherit` that RFC-0005 Design gives Claude Code and Cursor definitions, every generated definition shall carry `model: fable` for `rfc-writer` and `rfc-reviewer` and `model: opus` for every other roster type in `.claude/agents/`, `model: inherit` in `.agents/agents/`, and no `model` key in `.cursor/agents/`, `.grok/agents/`, `.codex/agents/` or `.opencode/agents/`; if the generated text or the file on disk carries another model value, lacks a `model` key these clauses require or holds one where none belongs, then the check shall exit non-zero naming the file and the value or key, and the author shall correct the generator, run sync and rerun the check (`D2f16-004`, `D40ff-008`). [example] | v0.0 |
| REQ-AGT-006 | The `description` of every definition in `.agents/agents/` shall end with `Launch from a session on Carbon at high effort.` for `rfc-writer` and `rfc-reviewer` and with `Launch from a session on Neon at high effort.` for every other roster type; if the generated text or the file on disk lacks that ending, then the check shall exit non-zero naming the file and the missing sentence, and the author shall correct the generator, run sync and rerun the check (`D2f16-004`, `D40ff-008`). [example] | v0.0 |
| REQ-AGT-007 | The body of a generated definition shall hold no inline Markdown link that resolves ([Self-reads](#self-reads)) to the saved prompt or the profile that the definition inlines; if a body holds such a link, then the check shall exit non-zero naming the generated file, its line and the source file, and the author shall reword the source, run sync and rerun the check (`D2f16-003`, `D40ff-008`). [example] | v0.0 |
| REQ-AGT-008 | Each roster entry other than `doc-reviewer`, `code-reviewer`, `compliance-verifier`, `rfc-reviewer` and `issue-writer` shall name its agent RFC as `rfcs/<NNNN>-agent-<name>.md`, with `<name>` equal to the entry's type, and that file shall exist; if an entry names no RFC, a path of another form or name, or a file that is absent, then the check shall exit non-zero naming the type and the path, and the author shall write that RFC from `REF-0044-01`, correct the entry and rerun the check (`D2f16-021`, `D40ff-008`). [example] | v0.0 |
| REQ-AGT-009 | Each agent RFC that a roster entry names shall hold every `##` and `###` heading line of the skeleton fence under `REF-0044-01`, which `npm run governance:sync -- --check` shall read from `docs/engineering/rfcs/0044-agent-types-reference.md`; if such an agent RFC lacks a skeleton heading, then that command shall exit non-zero naming the RFC and the heading, and the author shall add the section and rerun it, and if `REF-0044-01` holds no skeleton fence, then that command shall exit non-zero naming the supplement, and the author shall restore the fence and rerun it (`D2f16-021`, `D40ff-008`). [example] | v0.0 |
| REQ-AGT-010 | `agents/prompts/rfc-reviewer.md` and `agents/skills/rfc-reviewer/SKILL.md`, whose dispatch instructions [REF-0044-04][ref4] lists, shall each hold a dispatch reference and no code span `research`; if either file holds that span or no dispatch reference, then the repository test of case 10 in [TC-0044-01][tc1] shall fail naming the file and the span or the missing reference, and the author shall reword the instruction and rerun the test (`D2f16-001`, `D40ff-008`). [example] | v0.0 |

## Design

### Terms and roster

- **Agent type:** a role with a saved prompt under `agents/prompts/` that a
  harness can launch by name as a subagent.
- **Roster:** `agents/agent-types.json`, shown in [REF-0044-02][ref2]. Its
  `types` list holds one entry per type: `name`, `prompt`, an optional
  `profile` and, for a new type, `rfc`. `antigravityTools` lists the
  Antigravity tool names, and `antigravityVerified` holds the `agy` version
  of the launch that last proved that list. The roster replaces the
  `SUBAGENTS` constant of `tools/agent-sync/src/sync.ts`, which holds five
  types today (S3).
- **Malformed:** the roster (1) is not valid JSON or lacks one of those
  three top-level keys; (2) holds an entry without `name` or `prompt`, a key
  outside those named above, or a value of another JSON type; (3) holds two
  entries with one `name`; or (4) holds a `name` with a character outside
  lower-case letters, digits and hyphens, or a `prompt` or `profile` path
  outside `agents/prompts/` or `agents/profiles/`. The diagnostic names the
  roster and, for kinds 2 to 4, the entry and key.
- **Definition:** the file sync writes for one type on one harness: the
  frontmatter of [REF-0044-02][ref2], then the saved prompt and, where the
  entry has one, the profile body, as the generator writes them today (S3).
- **Existing types:** `doc-reviewer`, `code-reviewer`,
  `compliance-verifier`, `rfc-reviewer` and `issue-writer`. They need no RFC
  of their own (`D2f16-021`); `REQ-AGT-001` to `007` apply to them as to
  every roster type. Whether four more names join this list is an
  [unresolved question](#unresolved-questions); its answer changes this
  bullet and the names in `REQ-AGT-008` only.

Sync writes `.claude/agents/`, `.cursor/agents/`, `.agents/agents/` and
`.codex/agents/` today; this RFC adds `.grok/agents/`, which the Cursor agent
CLI 2.x reads ahead of `.claude/agents/` (S2), and `.opencode/agents/` (S6).
A tree that holds neither `agents/codex.json` nor
`rfcs/0023-harness-codex.md` (Proposed RFC-0023) gets no Codex output, as
now (S3). Codex and OpenCode are absent from the maintainer's Mac, so tests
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
prompt and skill at `1d38431e`, none in this form; `REQ-AGT-010` holds those
two files to it.

### Tools

`REQ-HRN-183` already removes every write restriction. `REQ-AGT-003` adds
the rest of `D2f16-002`; it looks for its keys in the YAML frontmatter of a
Markdown definition and among the top-level keys, bare or quoted, of a Codex
file. Claude Code grants every subagent tool when `tools` is omitted (S4),
Cursor subagents inherit the parent's tools (S8), a Codex role file must
define `name`, `description` and `developer_instructions` (S7) and OpenCode
agents start from an allow-all base policy (S6). On Antigravity a `tools`
list is the permitted set and the default set applies only when the key is
omitted (S5); a definition without the key got no write, edit, shell or
delegation tool (S2), and an unmapped name can stop the subagent responding
(S5). So the roster's list is the set of names a recorded launch has proven,
starting with `read_file`, `write_file`, `edit_file`, `run_command`,
`send_message` and `invoke_subagent` (`D2f16-045`), and a default tool
outside it stays unavailable until a launch proves its name. `REQ-AGT-004`
proves the list as a whole on a real launch; it does not show which listed
tool produced an effect. Role prompts keep stating what each role changes
(`REQ-HRN-183`).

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
read; `REQ-AGT-001` and `REQ-AGT-008` fail those states.

### Relation to RFC-0005 and RFC-0041

This version changes no RFC-0005 or RFC-0041 text; its rows bind only once
this RFC is Accepted. `REQ-AGT-001`, `003` and `005` name the Accepted
clauses they narrow under `P19`, as `REQ-HRN-183` named its own.
[REF-0044-03][ref3] records each overlap, the rows that stay, when the
RFC-0005 amendment lands and the tests it changes.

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
- **Omitting `tools` on Antigravity:** the launch probe rules it out (S2).
- **The dispatch span, the link-only self-read check and `model: inherit`
  on Antigravity:** rejected options, drawbacks and reversal triggers are
  in [REF-0044-05][ref5].

## Security and privacy

Agent sources and transcripts an agent reads are untrusted text (`P10`),
and all tools widen what a misled agent can do. No definition stores data
or reaches the network by itself. Enforced controls sit outside the
definitions:

| Definitions | Control in force at `1d38431e`, or residual risk |
| --- | --- |
| `.claude/agents/`, `.cursor/agents/` | Credential-read denies in the checked-in settings (`REQ-SEC-155`, `REQ-HRN-080`) |
| `.agents/agents/` | The `credential-guard` hook (`REQ-SEC-164`) |
| `.grok/agents/` | Residual risk: those denies are inert on the agent CLI 2.x (RFC-0005 "Harness permissions and allow rules", `REQ-HRN-171`), and whether a project `.grok/` directory changes which settings load is unobserved. Owner: `#495`. Trigger: the first generated `.grok/` file |
| `.codex/agents/` | Residual risk: the controls of Proposed RFC-0023 are unobserved on a launch. Owner: `#216`. Trigger: its first live qualification |
| `.opencode/agents/` | Residual risk: `opencode.jsonc` holds no credential-read deny and agents start allow-all (S6). Owner: `#431`. Trigger: the first OpenCode launch of a generated definition |

The write boundary each role prompt states (`REQ-HRN-183`) is an
instruction, not an enforced control; the calling session's check of
changed files and its ownership of commits catch a breach.

Residual risk: `REQ-SEC-164` matches `read_file`, `run_command` and MCP
calls, so another Antigravity tool name that reads files would pass
unguarded. The session commander owns it. Triggers: a change that adds a
name to the roster's Antigravity tool list or changes `antigravityVerified`.
Such a change extends the RFC-0004 matcher first or shows that the tool
reads no file, and carries the launch's command, `agy` version, session
model and exit status under `## Environment evidence`; its code reviewer
confirms them before merge, and review alone enforces this (`D2f16-045`).

## Test plan

[TC-0044-01][tc1] maps each requirement clause to its proof and negative
control. At acceptance two features are registered `failing`, each mapped
to an open Task issue (`D2f16-022`). One lists `REQ-AGT-001` to `003` and
`005` to `010` and maps to `#475`. The other lists `REQ-AGT-004`, stays
`failing` until a test named `REQ-AGT-004 environment:` runs the launch
(`REQ-BLD-201`), and maps to `#475` while that issue is open and then to
the issue of the second unresolved question.

## Unresolved questions

- Do `rfc-writer`, `hook-writer`, `researcher` and `code-agent`, which
  have sources under `agents/` and no generated definition, count as
  existing agent types under `D2f16-021`? Owner: the commander, who has been
  asked. Suggested: no; existing means the five types generated on `main`.
- Which issue tracks the `REQ-AGT-004` feature and the Antigravity retest
  once `#475` closes? Owner: session commander. Suggested: a new Task issue,
  filed before acceptance and named here and in [REF-0044-04][ref4].

## Supplements

- [0044-agent-types-reference.md](../docs/engineering/rfcs/0044-agent-types-reference.md):
  agent RFC template (`REF-0044-01`), definition forms (`REF-0044-02`),
  relation to RFC-0005 and RFC-0041 (`REF-0044-03`), scope, rollout and
  residual risks (`REF-0044-04`) and further alternatives (`REF-0044-05`).
- [0044-agent-types-test-plan.md](../docs/engineering/rfcs/0044-agent-types-test-plan.md):
  verification cases and negative controls (`TC-0044-01`).

## Sources

- S1: `docs/decisions.md` at `042c1157`, `D2f16-001` to `D2f16-004`,
  `D2f16-021` and `D2f16-022`, and at `db7ec71e`, `D2f16-045`.
- S2: `docs/plans/475-agent-sync-generation.md` at `042c1157`, "Audit
  summary" and its live probes.
- S3: `tools/agent-sync/src/sync.ts` and `tools/agent-sync/src/codex.ts` at
  `042c1157`.
- S4: Create custom subagents; Anthropic, Claude Code documentation;
  <https://code.claude.com/docs/en/sub-agents.md>; undated; read 2026-12-31
  in a real browser (Chrome DevTools MCP); "Inherits every tool available to
  subagents if omitted"; its "Choose a model" section lists the aliases
  `opus` and `fable`; archive: none (v0.1 archive work in #225).
- S5: Subagents; Google, Antigravity documentation;
  <https://antigravity.google/docs/subagents.md>; undated; read 2026-12-31
  in a real browser (Chrome DevTools MCP); "Model tier used when invoked";
  the `description`, `tools` and `excludeDefaultComponents` rows of its
  "Frontmatter configuration (YAML)" table and the known issue on tool
  validation below it hold the planner, default-set and stop-responding
  statements; archive: none (v0.1 archive work in #225).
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
