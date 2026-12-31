# Agent generation by agents:sync plan (#475)

This plan guides the work tracked in [#475][475]: make `npm run agents:sync`
the single source of every agent definition each harness needs, with full
tool access, no self-prompt re-reads and per-role Claude Code models. It
builds on the write-permission and review-record work of [#426][426], which
blocks it. Move this file to `docs/plans/completed/` once [#475][475] closes
(`REQ-PRC-100`, `D65ce-045`).

v1.5 (2026-12-31): records the Antigravity model-field probe result.
v1.4 (2026-12-31): cites `D2f16-001` to `D2f16-004` in place of quoted
rulings, applies the per-harness model decision, drops the Cursor agent CLI
alias probe and records the Antigravity model-field question.
v1.3 (2026-12-31): independent doc review: OpenCode scope, model lines and
the RFC-structure choice aligned across sections.
v1.2 (2026-12-31): records the commander's rulings, the Antigravity and
Cursor agent CLI probe results, all five harnesses in scope, the open
RFC-structure choice and follow-ups #479 to #481.
v1.1 (2026-12-31): independent doc review: issue summaries condensed from
each issue body, a progress section (`REQ-PRC-100`), canonical harness names.
v1.0 (2026-12-31): initial plan from the read-only audit of
`tools/agent-sync/` and `agents/` at `c5e9107`.

## Open issues in sequence

- [#426][426] (v0.0; blocks this work): persists review records under
  `docs/engineering/reviews/` and grants write permission to every generated
  agent type, touching `tools/agent-sync/src/sync.ts` and RFC-0005. This work
  starts from its branch head and leaves its rows unchanged.
- [#475][475] (this plan; v0.0): generate every dispatched agent type on
  every harness, with all tools, no self-prompt re-reads and Claude Code
  models per role.
- [#354][354] (v0.0): migrates the repository hooks to one responsibility
  per command across all harnesses; its build step adds the named
  `hook-writer` agent, which `REQ-HRN-174` requires and this work delivers.
- [#431][431] (v0.0): adds OpenCode as the fifth v0.0 harness under
  RFC-0039, including its generated agents and permission policies. The
  Rulings put OpenCode agents in this work's scope; how their generation
  splits between #431 and this work is settled before the amendment.
- [#479][479] (v0.0, blocked by #475): leave prompt version history out of
  generated agent definitions.
- [#480][480] (v0.0, blocked by #475): have CI remediation messages name the
  generated agent types.
- [#481][481] (v0.0): skip the base-commit prompt reads when the loaded
  definition already matches the base.

## Audit summary

At `c5e9107`, `npm run agents:sync -- --check` exits 0, yet:

- The generator emits five agent types per harness (`SUBAGENTS` in
  `tools/agent-sync/src/sync.ts`). The `rfc-reviewer` prompt and skill
  dispatch `research` pass workers and hand edits to `rfc-writer`; Claude
  Code, Cursor, Codex and OpenCode offer neither type, and only Antigravity
  has a built-in `research`.
- `REQ-HRN-174` requires generated `hook-writer` definitions on four
  harnesses; none exists, and the check does not notice.
- The `tdd` skill launches a test author and an implementer with no agent
  type; the `researcher` and `code-agent` profiles have no prompt and no
  agent.
- Tool restrictions: Claude Code `disallowedTools` and Cursor
  `readonly: true` on three reviewers, and Antigravity `tools` allowlists on
  all five types. Codex roles already inherit the parent's tools.
- Every Claude Code, Cursor and Antigravity definition sets
  `model: inherit`, so each role runs on its caller's model, and a Fable
  `rfc-reviewer` would run its pass workers on Fable too.
- `agents/prompts/issue-writer.md` and `agents/prompts/rfc-reviewer.md` send
  the agent to read the profile its definition inlines; the `hook-writer`
  and `rfc-writer` sources and `agents/rules/rfcs.md` would do the same once
  those types are generated, and `subagent-context` names the inlined
  profile path (`REQ-HRN-255`).
- Related drift: the `rfc-reviewer` skill still loads the design principles
  from disk (`D1062-007`); the RFC-0005 "Antigravity subagents" table says
  `compliance-verifier` appends no profile, which the generator does, and
  names `issue-writer` only by a pointer to RFC-0041;
  `.claude/workflows/doc-review.js` launches a generic agent instead of
  `doc-reviewer`, and its help text says `maxRounds` 2 while the code
  defaults to 3.

Live probes on the maintainer's Mac (2026-12-31):

- Antigravity (`agy` 1.6.6, parent on `claude-opus-5-5-medium`): a custom
  subagent with no `tools` field got no `write_file`, `edit_file`,
  `run_command` or delegation tool; the probe's write did not happen. So
  "all tools" on Antigravity means an explicit, proven tool list.
- Cursor agent CLI (`grok 2.0.31`, `grok inspect --json`, no model call): the
  CLI reads `.grok/agents/` before `.claude/agents/` and ignores
  `.cursor/agents/`, which serves only the Cursor editor and its Agents
  Window. The signed-in alias probe was not run: `D2f16-004` specifies no
  model for Cursor, so the question no longer applies.

Accepted rows in the way: `REQ-HRN-179`, `REQ-HRN-271` and `REQ-HRN-281`
(read-only frontmatter and tool lists) and `REQ-HRN-255` (profile pointer).
Their IDs are frozen (`D7141-041`), so the amendment supersedes them with new
rows.

## Tasks and definitions of done

Each task is done only when its line below holds, with the evidence named,
and its owner's report has been checked against git.

| Task | Owner | Done when |
| --- | --- | --- |
| Rebase and decisions | mission commander | `D2f16-001` to `D2f16-004` are committed to `docs/decisions.md` before any review (done on this branch); the branch then sits on the #426 head with `npm run governance:sync -- --check` exiting 0 (commit SHA) |
| RFC amendment | `rfc-writer` author (Fable), then `rfc-reviewer` (Fable) | New rows in RFC-0005, or in per-type RFCs if the starting point below picks them, for the agent roster, full tool access, Claude Code models, the self-read check, the `subagent-context` pointer and dispatch coverage, each with a test plan row and negative control (`REQ-GOV-029`); superseded rows prefixed (`REQ-GOV-026`); RFC-0005 within its context budgets (`REQ-HRN-254`); `VERDICT: pass` with zero objections, corrections and unresolved feedback (verdict block) |
| Failing tests | test author (Opus) | Requirement-named tests in `tools/agent-sync/test/` and `tools/agent-hooks/test/` fail by assertion; changed assertions of the superseded rows listed for `## Test changes`; no implementation file changed (command, exit status, commit SHA) |
| Pre-implementation review | independent `code-reviewer` (Opus) | `PRE-IMPL-VERDICT: pass` covering the eight defect checks (`REQ-PRC-134`) |
| Implementation | implementer (Opus, `code-agent` profile) | The committed tests pass unmodified; the roster source, generator, prompts, profiles, skills, rules and hook change; `npm run agents:sync`, `npm run trace` and `npm run governance:sync` output committed (commit SHA) |
| Reviews | `compliance-verifier` and `code-reviewer` (Opus), `doc-reviewer` per changed Markdown file | Each returns a passing verdict; fixes loop until every verdict passes (verdict blocks) |
| Verify and ship | mission commander | `npm run check`, `npm test`, `npm run governance:sync -- --check`, `npm run trace -- --check`, `npm run lint:instructions`, `npm run lint:md` and `npm run guard -- --range origin/main..HEAD` exit 0; PR open with `Closes #475`, `Depends on:` the #426 PR and `## Environment evidence`; checks green; held before merge for the commander (PR URL, head SHA) |

## Rulings

The commander's directions on [#475][475] are recorded, with his words, in
[decisions.md](../decisions.md):

- `D2f16-001`: generate every dispatched agent type that is ready, for all
  harnesses. Whether each type gets its own RFC or a roster in RFC-0005
  holds them is decided from the remediation of the harness-parity
  root-cause analysis the commander ordered on 2026-12-30.
- `D2f16-002`: every generated agent gets its harness's full tool set.
- `D2f16-003`: no agent is told to re-read its own prompt or profile.
- `D2f16-004`: models per harness (Claude Code Fable and Opus, Antigravity
  Carbon and Neon at high effort, none on Cursor, OpenCode and Codex).

He also approved the probes, running Antigravity on an Opus model, and
fixing the related drift in this work with #479 and #480 as follow-ups and
the OpenCode permission-key evidence posted on #431.

## Progress

- 2026-12-31: audit of `tools/agent-sync/` and `agents/` done at `c5e9107`;
  [#475][475] filed.
- 2026-12-31: Antigravity and Cursor agent CLI probes run (above); #479,
  #480 and #481 filed; OpenCode permission-key evidence posted on #431.
- 2026-12-31: `D2f16-001` to `D2f16-004` committed. Every other task in the
  table is open; record each task's outcome, evidence and
  decision IDs here as it finishes (`REQ-PRC-100`).

## Design choices to settle in the amendment

- **Starting point.** The amendment starts from the remediation of the
  harness-parity root-cause analysis: it fixes the RFC structure (one RFC per
  agent type, or a roster with per-harness tables in RFC-0005) and any
  process change that would have caught the missing agents.
- **Roster source.** One JSON roster under `agents/` replaces the
  `SUBAGENTS` constant, so a new agent type is a source edit, not a code
  change (`P17`).
- **Types to generate.** `rfc-writer`, `hook-writer`, `researcher` (the
  `rfc-reviewer` pass worker, replacing the `research` name) and
  `code-agent` (test author and implementer), beside the five existing
  types, on every harness. `mission-commander` and `session-commander` stay
  profiles; built-in harness types stay as they are.
- **All tools.** Claude Code omits `tools` and `disallowedTools`; Cursor sets
  `readonly: false`; Codex stays as it is. Antigravity lists every tool by
  name, each name proven by one more probe on an Opus model before release,
  and the `credential-guard` matcher covers every read tool on that list
  (`REQ-SEC-164`).
- **Models (`D2f16-004`).** Claude Code names the `fable` alias for
  `rfc-writer` and `rfc-reviewer` and `opus` for every other type.
  Antigravity is to run Carbon and Neon at high effort, but a probe on
  2026-12-31 showed its subagent `model` field rejects full model IDs (a
  definition naming `gemini-4-carbon-high` is not loaded) and maps `pro` to
  a Helium model; how to express Carbon and Neon awaits the commander.
  Cursor, OpenCode and Codex definitions carry no model field. Because the
  Cursor agent CLI reads `.claude/agents/`, which carries Claude Code
  models, generated `.grok/agents/` copies without a model field take
  precedence there.
- **Skills.** Claude Code definitions preload their own skill through the
  `skills` frontmatter field, and the "read SKILL.md" lines go.
- **Self-reads.** Sources name the inlined sections instead of their paths;
  base-commit review reads stay (`REQ-HRN-068`, `REQ-HRN-181`,
  `REQ-PRC-009`). The check scans generated bodies for the agent's own source
  paths.

## Verification per harness

Native launch evidence is recorded per surface the maintainer's Mac can run
(`P18`, `P24`): Claude Code, Cursor agent CLI 2.x (`grok 2.0.31`) and
Antigravity (`agy`) are installed. Codex is not, so its generated files are
checked by tests only and named as unobserved in the pull request; the same
holds for OpenCode, which is not installed either.

[354]: https://github.com/nobul-tech/viewsesh/issues/354
[426]: https://github.com/nobul-tech/viewsesh/issues/426
[431]: https://github.com/nobul-tech/viewsesh/issues/431
[475]: https://github.com/nobul-tech/viewsesh/issues/475
[479]: https://github.com/nobul-tech/viewsesh/issues/479
[480]: https://github.com/nobul-tech/viewsesh/issues/480
[481]: https://github.com/nobul-tech/viewsesh/issues/481
