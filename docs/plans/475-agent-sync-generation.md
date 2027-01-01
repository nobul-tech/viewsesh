# Agent generation by agents:sync plan (#475)

This plan guides the work tracked in [#475][475]: make `npm run agents:sync`
the single source of every agent definition each harness needs, with full
tool access, no self-prompt re-reads and per-harness models, specified in a
master agent RFC and one RFC per new agent type. It builds on the
write-permission and review-record work of [#426][426], now merged.
Move this file to `docs/plans/completed/` once [#475][475] closes
(`REQ-PRC-100`, `D65ce-045`).

v1.7 (2026-12-31): replays the work onto `main` after [#426][426] merged,
gives the master agent RFC the requirement area `REQ-AGT`, records what changed
on `main` since the audit and narrows the RFC-0005 changes.
v1.6 (2026-12-31): restructures the work around the master agent RFC
and per-agent RFCs (`D2f16-021`), adds the harness-parity
remediation items, OpenCode generation, the Antigravity launch rule and the
gated live requalification.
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

- [#426][426] (closed; merged on 2026-12-31): persisted review records under
  `docs/engineering/reviews/` and granted write permission to every
  generated agent type (`REQ-HRN-183`). This work builds on `main` and
  leaves those rows unchanged.
- [#475][475] (this plan; v0.0): the master agent RFC, the new agent RFCs and
  the generator, checks and fixes below.
- [#354][354] (v0.0): migrates the repository hooks to one responsibility
  per command across all harnesses; its build step adds the named
  `hook-writer` agent, which this work delivers under its own agent RFC.
- [#431][431] (v0.0): adds OpenCode under RFC-0039 and keeps its plugin and
  permission keys; this work generates the OpenCode agent definitions.
- [#479][479] (v0.0, blocked by #475): leave prompt version history out of
  generated agent definitions.
- [#480][480] (v0.0, blocked by #475): have CI remediation messages name the
  generated agent types.
- [#481][481] (v0.0): skip the base-commit prompt reads when the loaded
  definition already matches the base.
- [#491][491]: require launch evidence on each surface for new agent types
  and dispatches in CI. The agent RFCs name that evidence; the CI check
  stays with #491.
- [#495][495]: generate `.grok/` targets for Cursor agent CLI 2.x. This
  work generates the `.grok/agents/` copies; the other `.grok/` targets
  stay with #495.
- [#497][497]: specify and generate doc-review batch workflow parity; it
  owns the `.claude/workflows/doc-review.js` fix this plan listed before.
- [#498][498]: require an open Task issue for every failing feature and
  audit it (`D2f16-022`); the check stays with #498.
- [#522][522] and [#528][528]: move non-normative RFC-0005 text into
  supplements and make profile budget overflows tracked and non-blocking;
  both bear on the `harness` area room this work measures.
- [#525][525], [#530][530] and [#531][531]: held review findings per RFC,
  earlier reports for later review rounds, and review round caps in the RFC
  process; the RFC reviews of this work follow the decisions behind them.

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

- Antigravity (`agy` 1.6.6): a custom subagent with no `tools` field got no
  `write_file`, `edit_file`, `run_command` or delegation tool, so "all
  tools" needs an explicit, proven tool list. Its `model` field rejects full
  model IDs (a definition naming `gemini-4-carbon-high` is not loaded) and
  maps `pro` to a Helium model.
- Cursor agent CLI (`grok 2.0.31`, `grok inspect --json`, no model call): the
  CLI reads `.grok/agents/` before `.claude/agents/` and ignores
  `.cursor/agents/`, which serves only the Cursor editor and its Agents
  Window.

## Changes on main since the audit

- [#426][426] merged: every generated definition already has file-write
  permission (`REQ-HRN-183`: no `disallowedTools`, `readonly: false`,
  `write_file` and `edit_file` in each Antigravity list), so the tool work
  left is the full Antigravity list and the check for any restricting
  field. Review reports persist under `docs/engineering/reviews/rfcs/`, and
  `check:review` gates them.
- Decisions now on `main` that shape the RFC reviews: `D2f16-017` (rows
  added on an unmerged branch stay editable), `D2f16-026`, `D2f16-036`,
  `D2f16-037` and `D2f16-041` (round caps, pinned briefs, closure by
  ruling), `D2f16-034` (profile budgets are soft limits) and `D2f16-035`
  (held review findings, a duty the `rfc-writer` prompt carries).
- Research note `docs/research/2f16-23-rfc-writer-experiment/` holds the
  refined `rfc-writer` instructions the commander decided to ship with this
  work.
- The RFC-0005 requirement numbers that earlier drafts of this work
  proposed are released unused; the new rows take the `REQ-AGT` area.

## Decisions governing the work

- `D2f16-001`: generate every dispatched agent type that is ready, for all
  harnesses.
- `D2f16-002`: every generated agent gets its harness's full tool set.
- `D2f16-003`: no agent is told to re-read its own prompt or profile.
- `D2f16-004`: models per harness. Claude Code names Fable for `rfc-writer`
  and `rfc-reviewer` and Opus for the rest; Antigravity agents carry
  `model: inherit` and are launched from a session on Carbon (high) or Neon
  (high); Cursor, OpenCode and Codex name none.
- `D2f16-021`: one master agent RFC holding the harness mechanics and the
  per-agent RFC template, and one RFC per new agent type; the five existing
  types need no RFC of their own.
- `D2f16-022`: every failing feature maps to an open Task issue; the
  automated check for it is tracked in its own issue, outside this work.

## RFC structure

- **Master agent RFC** (Proposed, requirement area `REQ-AGT`; its number,
  the next free one, enters `rfcs/README.md` with the RFC file): the roster
  rules
  (one roster file under `agents/` as the source of generated types), the
  per-harness mechanics (directory, frontmatter,
  tool grant form, model field and value form for Claude Code, Cursor editor
  and agent CLI, Antigravity, Codex and OpenCode), dispatch coverage, the
  self-read rule, the `subagent-context` pointer and the generator's checks.
  Its `reference` supplement holds the per-agent RFC template, which the RFC
  checks and the `rfc-writer` source the way the issue checks source the
  RFC-0041 reference.
- **New agent RFCs**, one each from the template, numbered after the
  master agent RFC as the session commander assigns them: `rfc-writer`, `hook-writer`,
  `researcher` (the `rfc-reviewer` pass worker) and `code-agent` (test
  author and implementer). Each holds its role, dispatchers, inputs and
  outputs, per-harness table and its own test and evaluation plan.
- **RFC-0005 stays as it is wherever it can** (v1.7): `REQ-HRN-183` already
  narrowed the read-only clauses of `REQ-HRN-179`, `REQ-HRN-271` and
  `REQ-HRN-281`, so the master agent RFC supersedes an RFC-0005 row only
  where its own rows contradict one, and names each such row. `REQ-HRN-174`
  stays until the `hook-writer` agent RFC takes it over. The
  five existing types keep their role requirements in RFC-0005 (for example
  `REQ-HRN-041`, `REQ-HRN-045`, `REQ-HRN-068`, `REQ-HRN-181`), and its
  "Antigravity subagents" table and agent rows of "What reaches each agent"
  become pointers to the master agent RFC.

## Tasks and definitions of done

Each task is done only when its line below holds, with the evidence named,
and its owner's report has been checked against git.

| Task | Owner | Done when |
| --- | --- | --- |
| Decisions | mission commander | `D2f16-001` to `D2f16-004`, `D2f16-021` and `D2f16-022` committed before any review (done on this branch) |
| Rebase | mission commander | Done in v1.7: the work is replayed onto `main` after #426 merged, with the six decision rows under one version entry and the derived indexes regenerated |
| Master agent RFC | `rfc-writer` author (Fable), then `rfc-reviewer` (Fable) | The master agent RFC with its template supplement and the superseding rows; RFC-0005 rows prefixed `Superseded by` (`REQ-GOV-026`); test plan rows with negative controls (`REQ-GOV-029`); `VERDICT: pass` (verdict block); accepted under `D7141-071` before implementation |
| New agent RFCs | `rfc-writer` author (Fable), then `rfc-reviewer` (Fable), one pair per RFC | Four RFCs from the template, each `VERDICT: pass` (verdict blocks) |
| Failing tests | test author (Opus) | Requirement-named tests fail by assertion, including the requirement-scanning roster test, the dispatch-target scan, the `REQ-HRN-174` failure clause on a fixture without `hook-writer`, the self-read scan over prompts, skills and profiles, and the OpenCode outputs; changed assertions of superseded rows listed for `## Test changes`; no implementation file changed (command, exit status, commit SHA) |
| Pre-implementation review | independent `code-reviewer` (Opus) | `PRE-IMPL-VERDICT: pass` covering the eight defect checks (`REQ-PRC-134`) |
| Implementation | implementer (Opus, `code-agent` profile) | The committed tests pass unmodified; roster file, generator, prompts, profiles, skills, rules, hook, `REVIEW.md` rules, `.claude/workflows/doc-review.js` and the drift fixes change; generated outputs for all five harnesses committed (commit SHA) |
| Reviews | `compliance-verifier` and `code-reviewer` (Opus), `doc-reviewer` per changed Markdown file | Each returns a passing verdict; fixes loop until every verdict passes (verdict blocks) |
| Verify and ship | mission commander | `npm run check` (now including `audit:refs`), `npm test`, `npm run governance:sync -- --check`, `npm run trace -- --check`, `npm run lint:instructions`, `npm run lint:md` and `npm run guard -- --range origin/main..HEAD` exit 0; PR open with `Closes #475`, `Depends on:` the #426 PR and `## Environment evidence`; checks green; held before merge for the commander (PR URL, head SHA) |
| Live requalification (gated: after merge) | mission commander with an evaluation child | One token-spending run per installed harness (Claude Code, Cursor agent CLI, Antigravity on a Carbon or Neon session) launching a generated agent of each kind; command, model, exit status and cost recorded on #475 or its follow-up |

## Design choices to settle in the RFCs

- **Roster source.** `agents/agent-types.json` replaces the `SUBAGENTS`
  constant, with per-harness tool and model fields as data (`P17`).
- **Types.** `rfc-writer`, `hook-writer`, `researcher` and `code-agent` join
  the five existing types on every harness. `mission-commander` and
  `session-commander` stay profiles; built-in harness types stay as they
  are.
- **All tools.** Claude Code omits `tools` and `disallowedTools`; Cursor sets
  `readonly: false`; Codex stays as it is; OpenCode omits `permissions`.
  Antigravity lists every tool by name, each name proven by a probe on an
  Opus model before release, and the `credential-guard` matcher covers every
  read tool on that list (`REQ-SEC-164`).
- **Models (`D2f16-004`).** Claude Code names `fable` or `opus`; Antigravity
  carries `model: inherit`; Cursor, OpenCode and Codex carry no model field.
  The Cursor agent CLI reads `.claude/agents/`, so generated
  `.grok/agents/` copies without a model field take precedence there.
- **Skills.** Claude Code definitions preload their own skill through the
  `skills` frontmatter field, and the "read SKILL.md" lines go.
- **Self-reads.** Sources name the inlined sections instead of their paths;
  base-commit review reads stay (`REQ-HRN-068`, `REQ-HRN-181`,
  `REQ-PRC-009`). The check scans generated bodies, prompts, skills and
  profiles.
- **Review rules.** `REVIEW.md`'s harness area gains two rules: a change
  naming an agent type cites its roster entry, and a finding inside a
  decision's own failure clause blocks even when outside the diff.

## Progress

- 2026-12-31: audit of `tools/agent-sync/` and `agents/` done at `c5e9107`;
  [#475][475] filed.
- 2026-12-31: Antigravity and Cursor agent CLI probes run (above); #479,
  #480 and #481 filed; OpenCode permission-key evidence posted on #431.
- 2026-12-31: `D2f16-001` to `D2f16-004` committed, then `D2f16-021`,
  `D2f16-022` and the Antigravity launch rule; #475's body extended. Every
  other task in the table is open; record each task's outcome, evidence and
  decision IDs here as it finishes (`REQ-PRC-100`).
- 2026-12-31: work replayed onto `main` after #426 merged; the six decision
  rows sit under decisions v1.92. After the replay the `rfc-writer` profile
  has 48,538 characters of room, `rfc-reviewer` 2,944 and the `harness`
  area 9,329.

## Verification per harness

Native launch evidence is recorded per surface the maintainer's Mac can run
(`P18`, `P24`): Claude Code, Cursor agent CLI 2.x (`grok 2.0.31`) and
Antigravity (`agy`) are installed. Codex and OpenCode are not, so their
generated files are checked by tests only and named as unobserved in the
pull request.

[354]: https://github.com/nobul-tech/viewsesh/issues/354
[426]: https://github.com/nobul-tech/viewsesh/issues/426
[431]: https://github.com/nobul-tech/viewsesh/issues/431
[475]: https://github.com/nobul-tech/viewsesh/issues/475
[491]: https://github.com/nobul-tech/viewsesh/issues/491
[495]: https://github.com/nobul-tech/viewsesh/issues/495
[497]: https://github.com/nobul-tech/viewsesh/issues/497
[498]: https://github.com/nobul-tech/viewsesh/issues/498
[522]: https://github.com/nobul-tech/viewsesh/issues/522
[525]: https://github.com/nobul-tech/viewsesh/issues/525
[528]: https://github.com/nobul-tech/viewsesh/issues/528
[530]: https://github.com/nobul-tech/viewsesh/issues/530
[531]: https://github.com/nobul-tech/viewsesh/issues/531
[479]: https://github.com/nobul-tech/viewsesh/issues/479
[480]: https://github.com/nobul-tech/viewsesh/issues/480
[481]: https://github.com/nobul-tech/viewsesh/issues/481
