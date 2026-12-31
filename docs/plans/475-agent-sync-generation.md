# Agent generation by agents:sync plan (#475)

This plan guides the work tracked in [#475][475]: make `npm run agents:sync`
the single source of every agent definition each harness needs, with full
tool access, no self-prompt re-reads and per-role Claude Code models. It
builds on the write-permission and review-record work of [#426][426], which
blocks it. Move this file to `docs/plans/completed/` once [#475][475] closes
(`REQ-PRC-100`, `D65ce-045`).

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
  RFC-0039, including its generated agents and permission policies; this
  work leaves OpenCode unchanged.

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
  `model: inherit`, so a nested pass worker runs on its launcher's model.
- `agents/prompts/issue-writer.md` and `agents/prompts/rfc-reviewer.md` send
  the agent to read the profile its definition inlines; the `hook-writer`
  and `rfc-writer` sources and `agents/rules/rfcs.md` would do the same once
  those types are generated, and `subagent-context` names the inlined
  profile path (`REQ-HRN-255`).
- Related drift: the `rfc-reviewer` skill still loads the design principles
  from disk (`D1062-007`); the RFC-0005 "Antigravity subagents" table omits
  `issue-writer` and says `compliance-verifier` appends no profile, which the
  generator does; `.claude/workflows/doc-review.js` launches a generic agent
  instead of `doc-reviewer`, and its help text says `maxRounds` 2 while the
  code defaults to 3.

Accepted rows in the way: `REQ-HRN-179`, `REQ-HRN-271` and `REQ-HRN-281`
(read-only frontmatter and tool lists) and `REQ-HRN-255` (profile pointer).
Their IDs are frozen (`D7141-041`), so the amendment supersedes them with new
rows.

## Tasks and definitions of done

Each task is done only when its line below holds, with the evidence named,
and its owner's report has been checked against git.

| Task | Owner | Done when |
| --- | --- | --- |
| Rebase and decisions | mission commander | The branch sits on the #426 head; four decision rows recording the commander's directions on generation, tool access, self-reads and models are committed to `docs/decisions.md` before any review; `npm run governance:sync -- --check` exits 0 (commit SHA) |
| RFC-0005 amendment | `rfc-writer` author (Fable), then `rfc-reviewer` (Fable) | New rows for the agent roster, full tool access, Claude Code models, the self-read check, the `subagent-context` pointer and dispatch coverage, each with a test plan row and negative control (`REQ-GOV-029`); superseded rows prefixed (`REQ-GOV-026`); RFC-0005 within its context budgets (`REQ-HRN-254`); `VERDICT: pass` with zero objections, corrections and unresolved feedback (verdict block) |
| Failing tests | test author (Opus) | Requirement-named tests in `tools/agent-sync/test/` and `tools/agent-hooks/test/` fail by assertion; changed assertions of the superseded rows listed for `## Test changes`; no implementation file changed (command, exit status, commit SHA) |
| Pre-implementation review | independent `code-reviewer` (Opus) | `PRE-IMPL-VERDICT: pass` covering the eight defect checks (`REQ-PRC-134`) |
| Implementation | implementer (Opus, `code-agent` profile) | The committed tests pass unmodified; the roster source, generator, prompts, profiles, skills, rules and hook change; `npm run agents:sync`, `npm run trace` and `npm run governance:sync` output committed (commit SHA) |
| Reviews | `compliance-verifier` and `code-reviewer` (Opus), `doc-reviewer` per changed Markdown file | Each returns a passing verdict; fixes loop until both pass (verdict blocks) |
| Verify and ship | mission commander | `npm run check`, `npm test`, `npm run governance:sync -- --check`, `npm run trace -- --check`, `npm run lint:instructions`, `npm run lint:md` and `npm run guard -- --range origin/main..HEAD` exit 0; PR open with `Closes #475`, `Depends on:` the #426 PR and `## Environment evidence`; checks green; held before merge for the commander (PR URL, head SHA) |

## Progress

- 2026-12-31: audit of `tools/agent-sync/` and `agents/` done at `c5e9107`;
  [#475][475] filed. Every task above is open; record each task's outcome,
  evidence and decision IDs here as it finishes (`REQ-PRC-100`).

## Design choices to settle in the amendment

- **Roster source.** One JSON roster under `agents/` replaces the
  `SUBAGENTS` constant, so a new agent type is a source edit, not a code
  change (`P17`).
- **Types to generate.** `rfc-writer`, `hook-writer`, `researcher` (the
  `rfc-reviewer` pass worker, replacing the `research` name) and
  `code-agent` (test author and implementer), beside the five existing
  types. `mission-commander` and `session-commander` stay profiles unless the
  commander asks for them.
- **All tools.** Claude Code omits `tools` and `disallowedTools`; Cursor sets
  `readonly: false`; Codex stays as it is. Antigravity needs a probe to show
  whether omitting `tools` grants the default set; until then it lists every
  tool, and the `credential-guard` matcher must cover every read tool on that
  list (`REQ-SEC-164`).
- **Models.** Claude Code names the `fable` alias for `rfc-writer` and
  `rfc-reviewer` and `opus` for every other type; Cursor and Antigravity keep
  `model: inherit` and Codex omits the field. Cursor agent CLI 2.x may read
  `.claude/agents/`, so its handling of the aliases is probed before merge.
- **Self-reads.** Sources name the inlined sections instead of their paths;
  base-commit review reads stay (`REQ-HRN-068`, `REQ-HRN-181`,
  `REQ-PRC-009`). The check scans generated bodies for the agent's own source
  paths.

## Verification per harness

Native launch evidence is recorded per surface the maintainer's Mac can run
(`P18`, `P24`): Claude Code, Cursor agent CLI 2.x (`grok 2.0.31`) and
Antigravity (`agy`) are installed. Codex is not, so its generated files are
checked by tests only and named as unobserved in the pull request; OpenCode
is neither installed nor changed by this work.

[354]: https://github.com/nobul-tech/viewsesh/issues/354
[426]: https://github.com/nobul-tech/viewsesh/issues/426
[431]: https://github.com/nobul-tech/viewsesh/issues/431
[475]: https://github.com/nobul-tech/viewsesh/issues/475
