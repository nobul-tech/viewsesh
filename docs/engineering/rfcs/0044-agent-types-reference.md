# RFC-0044 Reference: Agent types

- Supplement to: [RFC-0044](../../../rfcs/0044-agent-types.md)
- Normative status: Non-normative reference (requirements live exclusively in
  RFC-0044)

The agent RFC template that writers, checks and reviewers source
(`REF-0044-01`), the definition each harness receives (`REF-0044-02`) and how
RFC-0044 relates to RFC-0005 (`REF-0044-03`).

## REF-0044-01

Template for the RFC of one new agent type (`D2f16-021`), named
`rfcs/<NNNN>-agent-<name>.md` and numbered from RFC-0045. Copy the skeleton,
keep every `##` and `###` heading line as written (`REQ-AGT-009` checks
them) and follow [rfcs/TEMPLATE.md](../../../rfcs/TEMPLATE.md) and
[RFC-0000](../../../rfcs/0000-rfc-process.md) for everything the skeleton
leaves open. This section is the one definition of an agent RFC's sections
(`P17`): prompts, skills and checks point here.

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
- **Requirements:** rows in the `REQ-AGT` block reserved for this RFC in
  [rfcs/README.md](../../../rfcs/README.md#requirement-id-ranges). State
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
  from [REF-0044-02](#ref-0044-02), such as nesting limits or a child's
  model; write "none" otherwise.
- **Evaluation launch:** for each surface installed on the maintainer's Mac,
  the launch that shows the definition loads and the role's first action
  works, with its command, model and evidence location; name each surface
  that stays unobserved and the issue that owns it.
- **Test plan:** a pointer to `TC-<NNNN>-01` in the RFC's test-plan
  supplement, with a negative control for each failure clause
  (`REQ-GOV-029`).

## REF-0044-02

Definition forms by harness. "Keys" are the frontmatter keys of a generated
definition (TOML keys for Codex); the body after them is the saved prompt
and, where the roster entry has one, the profile. "Today" is the generator
at `042c1157` (RFC-0044 S3).

| Harness | Path | Keys after RFC-0044 | Tool grant | Model | Today |
| --- | --- | --- | --- | --- | --- |
| Claude Code | `.claude/agents/<name>.md` | `name`, `description`, `model` | `tools` and `disallowedTools` absent | `fable` for `rfc-writer` and `rfc-reviewer`, `opus` otherwise | generated with `model: inherit` |
| Cursor editor | `.cursor/agents/<name>.md` | `name`, `description`, `readonly` | `readonly: false` | no key | generated with `model: inherit` |
| Cursor agent CLI 2.x | `.grok/agents/<name>.md` | `name`, `description` | no restricting key | no key | absent |
| Antigravity | `.agents/agents/<name>.md` | `name`, `description`, `model`, `tools` | `tools` equal to the roster's list | `inherit` | generated with five or six tool names |
| Codex | `.codex/agents/<name>.toml` | `name`, `description`, `developer_instructions` | no `features` and no `sandbox_mode` key | no key | generated in this form |
| OpenCode | `.opencode/agents/<name>.md` | `description`, `mode: subagent` | no `permissions` key | no key | absent |

Evidence and limits:

- **Claude Code:** the aliases and the omitted-`tools` default come from the
  vendor page (RFC-0044 S4). A caller's per-launch model overrides the
  definition.
- **Cursor:** the editor reads `.cursor/agents/`; the agent CLI 2.x reads
  `.grok/agents/` ahead of `.claude/agents/` and skips `.cursor/agents/`
  (RFC-0044 S2, `grok 2.0.31`). The vendor page documents no frontmatter
  keys for `.grok/agents/`, so that form rests on the discovery probe alone.
- **Antigravity:** a definition naming a full model ID is not loaded, and
  `pro` resolves to another model family (RFC-0044 S2). The six tool names
  of `REQ-AGT-003` are the ones the generator emits today.
- **Codex and OpenCode:** both forms come from vendor pages (RFC-0044 S6,
  S7) and from tests. Neither harness is installed on the maintainer's Mac,
  so no launch has been observed. OpenCode takes the agent name from the
  file name; its plugin and permission keys stay with `#431`.

## REF-0044-03

Relation to RFC-0005 (Accepted). RFC-0044 v1.0 edits no RFC-0005 text. While
RFC-0044 is Proposed, every RFC-0005 row binds as written. On acceptance,
two RFC-0044 rows narrow RFC-0005 clauses under `P19`, the way `REQ-HRN-183`
narrowed the read-only clauses; no RFC-0005 row is fully replaced, so none
takes a `Superseded by` prefix.

| RFC-0005 text | Effect of RFC-0044 on acceptance |
| --- | --- |
| Row `REQ-HRN-179`, Antigravity `tools` literal for `rfc-reviewer` | Narrowed by `REQ-AGT-003`: the list is the roster's Antigravity tool list |
| Row `REQ-HRN-271`, "explicit `tools` allowlist of Design" | Narrowed by `REQ-AGT-003`, as above; its `model: inherit` clause stands |
| Design, "Antigravity subagents" table | Becomes a pointer to [REF-0044-02](#ref-0044-02) in the RFC-0005 amendment that follows acceptance |
| Design, "`model: inherit` in the first three" for Claude Code and Cursor | Narrowed by `REQ-AGT-005` |
| Rows `REQ-HRN-005`, `REQ-HRN-283` | Unchanged; `REQ-AGT-001` adds the roster, `.grok/agents/` and `.opencode/agents/` |
| Row `REQ-HRN-183` | Unchanged; `REQ-AGT-003` adds to it |
| Row `REQ-HRN-174` (`hook-writer`) | Unchanged until the `hook-writer` agent RFC takes it over |
| Rows `REQ-HRN-255`, `REQ-HRN-284` | Unchanged |

The session commander who records acceptance owns the RFC-0005 amendment
named above and lists the narrowed clauses in its `Versions:` entry.
