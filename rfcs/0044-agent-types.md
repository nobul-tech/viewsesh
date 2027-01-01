---
rfc: "0044"
status: Proposed
created: "2026-12-31"
version: "1.0"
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

- v1.0 (2026-12-31, session 2f16, `#475`; `D2f16-001` to `D2f16-004`,
  `D2f16-021`) states the first proposal, target v0.0: `REQ-AGT-001` to
  `009`, the agent RFC template (`REF-0044-01`), the definition forms
  (`REF-0044-02`) and `TC-0044-01` with paired negative controls
  (`REQ-GOV-029`).

## Summary

An agent type is a named role that an agent can launch as a subagent. This
RFC makes one roster under `agents/` the source of every agent type, has
`npm run agents:sync` generate each type for Claude Code, Cursor (editor and
agent CLI 2.x), Antigravity, Codex and OpenCode, and fixes the rules all
types share: all tools, a model per harness, no self-reads and resolvable
dispatch. Each new agent type gets its own RFC from the template in
[REF-0044-01][ref1].

## Motivation

`npm run agents:sync -- --check` passed while prompts dispatched `research`
and `rfc-writer` types that no generated definition provided, and while the
`hook-writer` definitions that `REQ-HRN-174` requires existed on no harness
(S2). Generated definitions also inherit their caller's model, list a partial
Antigravity tool set and, in two cases, link to the profile they already
carry (S2, S3). `D2f16-001` to `D2f16-004` rule on each gap, and `D2f16-021`
asks for this master RFC plus one RFC per new agent type, so that adding an
agent amends no shared Accepted RFC (S1). Issue `#475` tracks it.

## Requirements

Each failure names its owner, action and retest (`D40ff-008`). "The check"
is `npm run agents:sync -- --check`; "sync" is `npm run agents:sync`.
[Design](#design) defines roster, definition and dispatch reference.

| ID | Requirement (EARS) | Target |
| --- | --- | --- |
| REQ-AGT-001 | `agents/agent-types.json` shall be the one roster of generated agent types, each entry naming its type, its saved prompt and, where it has one, its context profile, and sync shall generate for every roster type one definition at each of `.claude/agents/<name>.md`, `.cursor/agents/<name>.md`, `.grok/agents/<name>.md`, `.agents/agents/<name>.md`, `.codex/agents/<name>.toml` and `.opencode/agents/<name>.md`; if the roster is missing or malformed, or an entry's prompt or profile file is missing, then sync and the check shall exit non-zero and write no file, naming the entry and path, and if a definition on disk is missing or differs from the generated text, then the check shall exit non-zero naming the path, and in each case the author shall restore the source, run sync and rerun the check (`D2f16-001`, `D40ff-008`). [example] | v0.0 |
| REQ-AGT-002 | Every dispatch reference in a file under `agents/prompts/`, `agents/profiles/`, `agents/skills/` or `agents/rules/` shall name a roster type; if a dispatch reference names any other type, then the check shall exit non-zero naming the file, line and type, and the author shall add the type under `REQ-AGT-008` or reword the instruction, run sync and rerun the check (`D2f16-001`, `D40ff-008`). [example] | v0.0 |
| REQ-AGT-003 | Beyond `REQ-HRN-183`, every generated definition shall carry no `tools` key in `.claude/agents/`; no `readonly`, `tools` or `disallowedTools` key in `.grok/agents/`; in `.agents/agents/` a `tools` list equal to the roster's Antigravity tool list, which holds at least `read_file`, `write_file`, `edit_file`, `run_command`, `send_message` and `invoke_subagent`; no `features` key in `.codex/agents/`; and no `permissions`, `permission` or `tools` key in `.opencode/agents/`; if the generated text or the file on disk breaks one of these clauses, then the check shall exit non-zero naming the file and the key or the missing tool, and the author shall correct the roster or the generator, run sync and rerun the check (`D2f16-002`, `D40ff-008`). [example] | v0.0 |
| REQ-AGT-004 | When a generated definition is launched on Antigravity, the agent shall return a reply and complete one file write, one file edit, one shell command and one subagent launch, each observed by its effect on disk; if the agent returns no reply within the run's time limit or an effect is absent, then the qualification run shall fail naming the definition and the missing reply or effect, and the session commander shall correct the roster's Antigravity tool list, run sync and repeat the launch (`D2f16-002`, `D40ff-008`). [example] [environment] | v0.0 |
| REQ-AGT-005 | Every generated definition shall carry `model: fable` for `rfc-writer` and `rfc-reviewer` and `model: opus` for every other roster type in `.claude/agents/`, `model: inherit` in `.agents/agents/`, and no `model` key in `.cursor/agents/`, `.grok/agents/`, `.codex/agents/` or `.opencode/agents/`; if the generated text or the file on disk carries another model value or a `model` key where none belongs, then the check shall exit non-zero naming the file and the value, and the author shall correct the roster, run sync and rerun the check (`D2f16-004`, `D40ff-008`). [example] | v0.0 |
| REQ-AGT-006 | `agents/rules/harness.md` shall state that an Antigravity session launching `rfc-writer` or `rfc-reviewer` runs on a Carbon model at high effort and that one launching any other roster type runs on a Neon model at high effort; if that statement is absent, then sync and the check shall exit non-zero naming the rule file and the missing statement, and the author shall restore it and rerun the check (`D2f16-004`, `D40ff-008`). [example] | v0.0 |
| REQ-AGT-007 | The body of a generated definition shall hold no Markdown link whose target path ends in the path of the saved prompt or the profile that the definition inlines; if a body holds such a link, then the check shall exit non-zero naming the generated file, its line and the source file, and the author shall reword the source, run sync and rerun the check (`D2f16-003`, `D40ff-008`). [example] | v0.0 |
| REQ-AGT-008 | Each roster entry other than `doc-reviewer`, `code-reviewer`, `compliance-verifier`, `rfc-reviewer` and `issue-writer` shall name an existing RFC file `rfcs/<NNNN>-agent-<name>.md`; if an entry names none or names a file that is absent, then the check shall exit non-zero naming the type, and the author shall write that RFC from `REF-0044-01` and rerun the check (`D2f16-021`, `D40ff-008`). [example] | v0.0 |
| REQ-AGT-009 | Each `rfcs/<NNNN>-agent-<name>.md` shall hold every `##` and `###` heading line of the skeleton fence under `REF-0044-01`, which `npm run governance:sync -- --check` shall read from `docs/engineering/rfcs/0044-agent-types-reference.md`; if an agent RFC lacks a skeleton heading, then that command shall exit non-zero naming the RFC and the heading, and the author shall add the section and rerun it, and if `REF-0044-01` holds no skeleton fence, then that command shall exit non-zero naming the supplement, and the author shall restore the fence and rerun it (`D2f16-021`, `D40ff-008`). [example] | v0.0 |

## Design

### Terms and roster

- **Agent type:** a role with a saved prompt under `agents/prompts/` that a
  harness can launch by name as a subagent.
- **Roster:** `agents/agent-types.json`. Each entry holds the type name, its
  prompt path, an optional profile path, its Claude Code model (`fable` or
  `opus`) and, for a new type, its RFC path. One top-level list holds the
  Antigravity tool names. The roster replaces the `SUBAGENTS` constant of
  `tools/agent-sync/src/sync.ts`, which holds five types today (S3).
- **Definition:** the file sync writes for one type on one harness: the
  frontmatter of [REF-0044-02][ref2], then the saved prompt and, where the
  entry has one, the profile body, as the generator writes them today (S3).
- **Existing types:** `doc-reviewer`, `code-reviewer`,
  `compliance-verifier`, `rfc-reviewer` and `issue-writer`. They need no RFC
  of their own (`D2f16-021`); `REQ-AGT-001` to `007` apply to them as to
  every roster type.

Sync writes `.claude/agents/`, `.cursor/agents/`, `.agents/agents/` and
`.codex/agents/` today; this RFC adds `.grok/agents/`, which the Cursor agent
CLI 2.x reads ahead of `.claude/agents/` (S2), and `.opencode/agents/` (S6).
A fixture tree without `agents/codex.json` and RFC-0023 keeps skipping the
Codex output, as the generator does now (S3). Codex and OpenCode are absent
from the maintainer's Mac, so tests prove their generated files and no
launch has been observed; issues `#216` and `#431` own that proof.

### Dispatch references

A dispatch reference is a code span of the form `agent:<type>`, where
`<type>` is lower-case letters, digits and hyphens. Instructions that tell
an agent to launch, dispatch or hand work to a type write the type this way,
and `REQ-AGT-002` checks those spans. The check sees this form alone:
reviewers of `agents/` changes own other wording, and a dispatch instruction
found without the span is reworded in the change that finds it.

### Tools

`REQ-HRN-183` already removes every write restriction. `REQ-AGT-003` adds
the rest of `D2f16-002`. Claude Code grants every subagent tool when
`tools` is omitted (S4), Cursor subagents and Codex roles inherit the
parent's tools (S7, S8) and OpenCode agents start from an allow-all policy
(S6). Antigravity grants a reduced set when `tools` is omitted and can stop
responding on an unmapped tool name (S2, S5), so its list is explicit and
`REQ-AGT-004` proves it on a real launch. Role prompts keep stating what
each role changes (`REQ-HRN-183`).

### Models

A Claude Code definition names its model by alias (S4); a caller that passes
a model for one launch still overrides it. An Antigravity subagent's `model`
field takes `inherit`, `flash` or `pro` alone (S5), so the definition
carries `inherit` and the launching session supplies the model
(`REQ-AGT-006`). The session commander who runs an Antigravity launch owns
the retest `D2f16-004` asks for: when `agy --version` differs from the
version recorded with the last `REQ-AGT-004` evidence, that launch and the
model-field probe of [TC-0044-01][tc1] are repeated and recorded on `#475`.

### Self-reads

A definition inlines its saved prompt and its profile, so a link to either
sends the agent to text it holds. Base-commit review rules name those paths
in code spans and read them with `git show <base>:<path>`; they load other
text and stay (`REQ-HRN-068`, `REQ-HRN-181`, `REQ-PRC-009`). The check sees
links alone; a read instruction written around a code span is a review
finding under `D2f16-003`.

### Agent RFCs

A new agent type arrives with `rfcs/<NNNN>-agent-<name>.md`, numbered from
RFC-0045 and written from [REF-0044-01][ref1], which `rfc-writer`, the check
of `REQ-AGT-009` and reviewers read as the one definition of an agent RFC's
sections (`P17`). An agent RFC states what differs for its type and cites
this RFC for the shared rules.

### Relation to RFC-0005

This version supersedes no RFC-0005 row and changes no RFC-0005 text; its
rows bind only once this RFC is Accepted. [REF-0044-03][ref3] lists the
RFC-0005 clauses that `REQ-AGT-003` and `REQ-AGT-005` then narrow under
`P19`, as `REQ-HRN-183` narrowed them before, and the rows that stay:
`REQ-HRN-174` until the `hook-writer` agent RFC, and `REQ-HRN-183`, `255`,
`283` and `284` unchanged.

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

## Security and privacy

Agent sources and transcripts an agent reads are untrusted text (`P10`),
and all tools widen what a misled agent can do. Controls stay outside the
definitions: credential-read denies in harness settings (`REQ-HRN-080`,
`REQ-SEC-155`), the Antigravity `credential-guard` hook (`REQ-SEC-164`) and
the write boundary each role prompt states (`REQ-HRN-183`). No definition
stores data or reaches the network by itself.

Residual risk: `REQ-SEC-164` matches `read_file`, `run_command` and MCP
calls, so an Antigravity tool name beyond the six of `REQ-AGT-003` that
reads files would pass unguarded. The session commander owns it; a change
that adds a name to the roster's Antigravity tool list is the trigger, and
that change extends the RFC-0004 matcher first or shows the tool reads no
file.

## Test plan

[TC-0044-01][tc1] maps each requirement clause to its proof and negative
control. A feature listing `REQ-AGT-001` to `009` is registered `failing`
at acceptance, mapped to `#475` (`D2f16-022`).

## Unresolved questions

- Which names complete the Antigravity tool list? Owner: session commander.
  Suggested: keep the six proven names now, and add each further name only
  after a `REQ-AGT-004` launch passes with it and the residual risk above is
  met.
- Should a dispatch reference use the `agent:<type>` span? Owner: session
  commander. Suggested: yes; it is the smallest form a check can find.

## Supplements

- [0044-agent-types-reference.md](../docs/engineering/rfcs/0044-agent-types-reference.md):
  agent RFC template (`REF-0044-01`), definition forms (`REF-0044-02`) and
  relation to RFC-0005 (`REF-0044-03`).
- [0044-agent-types-test-plan.md](../docs/engineering/rfcs/0044-agent-types-test-plan.md):
  verification cases and negative controls (`TC-0044-01`).

## Sources

- S1: `docs/decisions.md` at `042c1157`, `D2f16-001` to `D2f16-004`,
  `D2f16-021` and `D2f16-022`.
- S2: `docs/plans/475-agent-sync-generation.md` at `042c1157`, "Audit
  summary" and its live probes.
- S3: `tools/agent-sync/src/sync.ts` and `tools/agent-sync/src/codex.ts` at
  `042c1157`.
- S4: Create custom subagents; Anthropic, Claude Code documentation;
  <https://code.claude.com/docs/en/sub-agents.md>; undated; read 2026-12-31
  in a real browser (Chrome DevTools MCP); "Inherits every tool available to
  subagents if omitted"; archive: none (v0.1 archive work in #225).
- S5: Subagents; Google, Antigravity documentation;
  <https://antigravity.google/docs/subagents.md>; undated; read 2026-12-31
  in a real browser (Chrome DevTools MCP); "Model tier used when invoked";
  archive: none (v0.1 archive work in #225).
- S6: Agents and Permissions; OpenCode documentation;
  <https://opencode.ai/docs/agents/> and
  <https://opencode.ai/docs/permissions/>; undated; read 2026-12-31 in a
  real browser (Chrome DevTools MCP); "starts with this ordered base
  policy"; archive: none (v0.1 archive work in #225).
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
[tc1]: ../docs/engineering/rfcs/0044-agent-types-test-plan.md#tc-0044-01
