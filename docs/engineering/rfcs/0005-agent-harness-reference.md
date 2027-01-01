# RFC-0005 Reference: Agent harness

- Supplement to: [RFC-0005](../../../rfcs/0005-agent-harness.md)
- Normative status: Non-normative reference (requirements live exclusively in
  RFC-0005)

## REF-0005-01

**Context profiles historical snapshots.**

The historical budgets below, in characters, come from file sizes at `ce3e010`
(2026-12-10), before v1.7's own growth, counting what is fixed or
resolved and leaving room for what the delegating agent adds. With v1.7,
RFC-0005 is about 107,000 and the decision log about 57,800, so the
harness resolution is about 180,000 and the `session-commander` total
about 140,100, each still under its budget. The Budget column gives each
budget as v1.16 sets it (superseded D65ce-011 and superseded D65ce-013),
and Room is counted
against it:

| Profile | Counted | Total | Budget | Room |
| --------- | --------- | ------: | -------: | ------ |
| `session-commander` | decisions 56,265; summary cap 40,000; agentic development 37,024; RFC-0000 2,495; index 2,855 | 138,639 | 270,000 | 131,361 at `ce3e010` (102,441 at `e3a9fdb`), for the decision log's growth |
| `mission-commander` | decisions 56,265; summary cap 40,000; RFC-0000 2,495; index 2,855 | 101,615 | 450,000 | 348,385 at `ce3e010` for the largest RFC (RFC-0012, 168,730) and its brief; 51,368 at `e3a9fdb` with RFC-0008 (272,208) named |
| `rfc-writer` | decisions 56,265; summary cap 40,000; RFC-0000 2,495; template 1,189; index 2,855; its RFC, at most RFC-0012's 168,730 | 271,534 | 600,000 | 328,466 at `ce3e010` (200,179 at `e3a9fdb` for RFC-0008), for its brief and the sections it changes |
| `code-agent` | its area's specification, largest for search: RFC-0012 168,730 and research 7141-61 37,106 | 205,836 | 360,000 | 154,164 at `ce3e010` (122,775 at `e3a9fdb` for `search`), for its plan and brief |
| `code-reviewer` | agentic development D, G, H and I 13,651; methodology 17,877; `REVIEW.md` and `hard-rules.json`, estimated at 11,000 until generated | 42,528 | 180,000 | 137,472 at `ce3e010`: a 400-line diff (about 40,000) and the claimed requirements' sections; at `525377b` the review of PR #140 (39,270 plus a 181,797-character diff with context) reached 221,067 |
| `doc-reviewer` | the file under review, at most RFC-0012's 168,730 | 168,730 | 300,000 | 131,270 at `ce3e010` (27,792 at `e3a9fdb` for RFC-0008, 272,208), for linked sections |
| `researcher` | research index 19,928 | 19,928 | 225,000 | 205,072 at `ce3e010`: research 7141-71 and 7141-61 together are 119,095; 80,268 at `e3a9fdb` with both named (119,109) |

The other area resolutions are smaller, each counted as the whole RFCs
its rule's row names (an upper bound until the rules name sections):
build 159,996; harness 141,717 before v1.7 (RFC-0005, 0007, 0014);
exports 87,318 (RFC-0009, RFC-0006, RFC-0001 "Exports", the
methodology); files and logging 86,255; store 27,505 (three RFC-0002
sections and the methodology). D7141-074's set was 1,132,719: progress
42,909, decisions 56,265, principles 17,715 and the RFCs 1,015,830. At
`cad5437` (2026-12-12, v1.11), `docs/decisions.md` reached 80,545
characters, `rfcs/0008-repository-build-release.md` 264,023 and
`rfcs/0012-search.md` 235,226, raising `rfc-writer`'s budget from 320,000
to 400,000.

At `e3a9fdb` (2026-12-13), `docs/engineering/context-profiles.md` gave
three totals within 10% of their budgets: `session-commander` 167,559 of
180,000, `rfc-writer` 399,821 of 400,000 (RFC-0008) and `code-agent`
237,225 of 240,000 (`search`). Superseded D65ce-011 raises each by 50%, to
270,000,
600,000 and 360,000. The generated totals leave out the placeholder files
the delegating agent fills, and superseded D65ce-013 counts them toward
"being hit":
counted as the table above counts them, a review of RFC-0008 (272,208
characters at `e3a9fdb`) passed `doc-reviewer`'s 200,000, and
`mission-commander` (126,424 before its `{named}` RFCs) naming RFC-0008
reached 398,632 of 300,000, and `researcher` (25,623 before its `{named}`
notes) naming research 7141-71 and 7141-61 reached 144,732 of 150,000. At
`525377b`, `code-reviewer` (39,270 before its `{diff}`) reviewing PR #140,
whose diff with context is 181,797 characters, reached 221,067 of 120,000.
Superseded D65ce-013 raises those four by 50%, to 300,000, 450,000, 225,000
and 180,000, so every profile's budget has risen under superseded D65ce-011
or superseded D65ce-013.
A review of a diff as large as PR #140's still passes 180,000 by 41,067.
The largest budget, 600,000, is about 53% of D7141-074's set.

## REF-0005-02

**Always-loaded text historical snapshots.**

Measured sizes, newest first. The `729857b` figures are history, kept as
measured against the 24,000-character budget of the time.

| File | `e3a9fdb` (2026-12-13, principles v1.41) | `729857b` (2026-12-11, principles v1.36) |
| --- | ---: | ---: |
| `CLAUDE.md` | 559 | 684 |
| `AGENTS.md` | 8,527 | 8,477 |
| `docs/design-principles.md` | 14,654 | 12,970 |
| `.cursor/rules/design-principles.mdc` | 14,875 | 13,189 |
| `.agents/rules/design-principles.md` | 14,876 (14,876 bytes) | ~13,130 (estimated until generated) |
| Claude Code total | 23,740 (260 under 24,000; 12,260 under 36,000) | 22,131 (1,869 under 24,000) |
| Cursor total | 23,961 (39 under 24,000; 12,039 under 36,000) | 22,350 (1,650 under 24,000) |
| Antigravity total | 23,403 (597 under 24,000; 12,597 under 36,000) | ~21,607 (~2,393 under 24,000, estimated) |

At `e3a9fdb` every harness stood within 10% of the 24,000-character
budget, and superseded D65ce-011 raised it by 50%, to 36,000 characters.
The cost
trade-off is accepted: context files raise inference cost "by over 20% on
average" (Gloaguen et al.,
[arXiv 2602.11988](https://arxiv.org/abs/2602.11988); RFC-0005,
["Area rules"](../../../rfcs/0005-agent-harness.md#area-rules)), and the
36,000-character budget accepts up to 12,000 more always-loaded characters
in every session. Superseded D65ce-011 took the third over-budget action of
RFC-0005
"Always-loaded text" in v1.15, raising 24,000 to 36,000 (REQ-HRN-289
replacing REQ-HRN-275; RFC-0014 REQ-HRN-152 replacing RFC-0014 REQ-HRN-204).

## REF-0005-03

**Resolved historical questions.**

- When does the `test-first` hook move to `enforce`? Answered in v1.7
  (RFC-0005,
  ["Gate decisions"](../../../rfcs/0005-agent-harness.md#gate-decisions),
  REQ-HRN-263, REQ-HRN-082 superseding REQ-HRN-262, and REQ-HRN-081
  superseding REQ-HRN-264): `gates:review` makes the decision due after ten
  feature pull requests (D7141-139), with its action, owner and due date;
  `red-first` stays the guarantee either way.
- What makes room next when always-loaded text approaches 36,000
  characters? Answered by the commander (D40ff-005, D40ff-008; RFC-0005,
  ["Always-loaded text"](../../../rfcs/0005-agent-harness.md#always-loaded-text),
  REQ-HRN-289): move single-area implementation detail into governing area
  rules under `agents/rules/` (applied in principles v1.35 and held in
  v1.36 at 22,131 characters in Claude Code, 22,350 in Cursor and ~21,607
  in Antigravity at `729857b`), trim prose without removing any principle
  statement or decision citation, or record a justified budget-increase
  decision or RFI when genuinely needed. The third action raised 24,000 to
  36,000 in v1.15 (superseded D65ce-011; figures in
  [REF-0005-02](#ref-0005-02)).
- When does role-based reading replace D7141-074's every-RFC reading?
  Settled (mission 7141-81's coordinator, review after): as RFC-0005,
  ["Context profiles"](../../../rfcs/0005-agent-harness.md#context-profiles)
  ("Moving to profiles") says, once the profiles generate within budget
  and their probes pass on all three supported harnesses (D40ff-001), the
  session commander reports it and asks the commander by RFI; the
  commander's D7141-157 superseded D7141-151.
- Should the guides drop boosters and negations, as Anthropic now
  advises? Answered by the commander (D7141-125): yes; RFC-0005,
  ["Plain and positive instructions"](../../../rfcs/0005-agent-harness.md#plain-and-positive-instructions)
  and REQ-HRN-067.
- Does Claude Code resolve `@AGENTS.md` imports in nested `CLAUDE.md`
  files? Answered yes, on first access to the directory:
  [mission 7141-13](../../research/7141-13-claude-mech-mechanisms.md),
  probe A. The fallback (generated nested `CLAUDE.md` content) is not needed.
- Cursor hook events, input and subagent format: answered by
  [mission 7141-14](../../research/7141-14-cursor-mech-mechanisms.md) and
  its verifier (54 of 58 rows confirmed, 2 refuted, 2 unverifiable); see
  RFC-0005's [Hooks](../../../rfcs/0005-agent-harness.md#hooks) and
  [Doc reviewer](../../../rfcs/0005-agent-harness.md#doc-reviewer)
  sections.
- Should the generator also write agent CLI 2.x files (`.grok/rules`,
  `.grok/agents`, `.grok/hooks`)? Answered by D65ce-035 and D65ce-066:
  Cursor agent CLI 2.x is the supported Cursor development harness,
  `.cursor/cli.json` retires under REQ-HRN-172, and generated `.cursor/`
  editor files remain unevaluated; 2.x native generation and probe details
  belong to planned RFC-0019 (Phase 9,
  [RFC-0005 S5](../../../rfcs/0005-agent-harness.md#sources)).
- Should the Cursor `code-reviewer` subagent set `readonly: true`? Answered
  by `D8efc-002` and RFC-0005 `REQ-HRN-187`: every generated subagent
  carries file-write permission, so the Cursor `code-reviewer` sets
  `readonly: false` and writes only its review record; the calling session
  checks the write scope before staging (RFC-0005,
  ["Security and privacy"](../../../rfcs/0005-agent-harness.md#security-and-privacy)).

## REF-0005-07

**Motivation background: the decisions followed and the v1.6 and v1.7
questions.**

RFC-0005
[Motivation](../../../rfcs/0005-agent-harness.md#motivation)
names the decisions that founded the harness. The text below, moved here
from that section, lists the further decisions and records what v1.6 and
v1.7 answered.

The RFC also follows:

- D7141-018: guides point to the methodology.
- D7141-023: the doc reviewer is also a Cursor subagent.
- D7141-029: no record text in tracked files, findings or logs.
- D7141-033, D7141-079 and D7141-081: what the duplicate-sentence check
  skips, and the generated files the pull-request review check skips.
- D7141-035 and D7141-058: hooks in TypeScript, tested on three OSes.
- D7141-036: the names Cursor and agent CLI.
- D7141-063: lefthook and markdownlint-cli2 approved.
- D717a-002 (superseding D7141-089): `.cursor/cli.json` carries explicit
  `permissions.allow` rules in parity with `.claude/settings.json`.
- D7141-125: instructions are plain and positive.
- D40ff-001: Antigravity (App 2.0 and `agy` CLI) joins Claude Code and
  Cursor as a supported harness (amends D7141-019 and D7141-140).
- D40ff-005 and D40ff-008: always-loaded context is defined per harness,
  single-area detail moves to area rules, and every failure condition
  specifies the action when it triggers.
- D40ff-010 (amended by D717a-005 and D717a-006): `compliance-verifier.md`
  and `rfc-writer.md` join `agents/prompts/`, and repository skills under
  `agents/skills/` carry explicit `v0.0` or `v0.1` target versions with no
  unversioned deferred bucket.
- D717a-002, D717a-003 and D717a-004: PR, release, repository-administration
  (including `npm run repo:settings`) and publishing commands are explicitly
  allowed across supported harnesses while server-side protections and token
  RBAC enforce restrictions (RFC-0008 REQ-BLD-116, superseding REQ-BLD-073
  and superseding D7141-102), and Antigravity holds parity wherever
  supported harnesses are named.
- D717a-018 and D717a-019: turn-end `Stop` hooks run neither `npm run check`
  nor unit tests (removed across Claude Code, Cursor and Antigravity while
  `lefthook` `pre-push`, CI, `format-on-edit`, `corpus-guard` and
  `pre-commit` stay active), and `session-context` runs a fast (`<10 ms`)
  `SessionStart` check comparing `package-lock.json` against
  `node_modules/.package-lock.json` to flag missing or stale `node_modules/`
  with an `npm ci` status line.
- Superseded D65ce-011: each context-size budget within 10% of its cap at
  `e3a9fdb`
  rises by 50%: always-loaded text to 36,000 characters, `session-context`
  output to 15,000, and the `session-commander`, `rfc-writer` and
  `code-agent` profiles to 270,000, 600,000 and 360,000; limits a harness
  imposes stay as they are.
- Superseded D65ce-013: files a profile's placeholders resolve to count
  toward
  "being hit"; `doc-reviewer` rises to 300,000, `mission-commander` to
  450,000, `researcher` to 225,000 and `code-reviewer` to 180,000.
- D65ce-042: the code reviewer fails a requirement whose only tests
  replace its subject, every validator reports what it rejects, and a
  coverage check over default dependencies in `tools/**` lands in v0.1.
- D65ce-035 and D65ce-066: Cursor agent CLI 2.x is the supported Cursor
  development harness while 1.x `.cursor/cli.json` retires and generated
  `.cursor/` editor files remain unevaluated.
- D2882-001, D2882-008, D2882-026 and D2882-032: Codex joins the supported
  v0.0 harnesses with existing credential protections preserved, and the
  code reviewer's `followed` result covers Proposed requirements proved by
  a sibling mission.
- D2432-003 to D2432-010 and Df9cf-034 to Df9cf-062: selection precedes
  measurement for required reading with full truncation recovery, hooks
  move to single-purpose per-hook RFCs (`0024` to `0035`) under
  [RFC-0017](../../../rfcs/0017-harness-engineering.md)'s shared lifecycle,
  `hook-writer` joins `agents/` as a narrow non-reviewer exception, area
  rules migrate to `area-context` before retirement, and `tools/AGENTS.md`
  plus `tools/CLAUDE.md` return with presence and receipt checks.

v1.6 answers the commander's questions of 2026-12-09: "as/when we start
building with agents, how do we ensure that their work adhers to our
decisions, design principles, and RFCs? In particular Claude Code and
Cursor agents."; "what harness scaffolding do we need in place to ensure
the orders/decisions/design principles are in context when any agent or
subagent on the supported harnesses is running/building?"; and "For test
driven development, how is this enforced?". Research
[7141-71](../../research/7141-71-agent-harness.md) found that until
v1.6 the decisions, RFCs and methodology reached an agent only through
links it had to choose to follow, that no rule was scoped to a product
area, and that four of the seven review invariants were in no guide
(section 3). Vendors separate guidance from enforcement: "If something has
to happen every time, make it a hook, a deny rule, or a managed setting."
([Anthropic, best practices](https://code.claude.com/docs/en/best-practices.md));
"Constraints are more effective than instructions."
([Cursor](https://cursor.com/blog/self-driving-codebases)). And agents
seldom open a linked rules file of their own accord: "today's agents
almost never proactively retrieve the contribution rules." (Yang et al.,
[arXiv 2607.26819](https://arxiv.org/abs/2607.26819)).

v1.7 answers the commander's 2026-12-10 direction (`D7141-152`;
`D7141-157` later superseding `D7141-151` for role-based delegate
reading): "in this session, keep all RFCs in context of all delegates
since context still fits.  role-based reading should be documented and
defined in the RFCs as you suggest and perhaps with more thought into
it.  All of these harness artifacts, again, have to be evaluated and the
evals have to be actionable predetermined action needs to be scheduled so
that they go unused." (D7141-152; "so that they go unused" read as "so
that none goes unused", session commander, review after). D7141-074's reading
(the progress log, the decisions, the principles and every RFC) was about
1,130,000 characters on 2026-12-10, the RFCs about 1,016,000 of them. The
commander, on 2026-12-09: "right now, im asking all agents to load
decisiions/design principles/progress and all RFCs.  That consumes about
65% of a 1M context window.  I think its helpful right now where we are
doing heavy RFC work but not long term." The always-loaded text had also
passed RFC-0014's 24,000-character budget: 26,553 characters in Cursor
and 26,311 in Claude Code at `cc577b6`
([research 7141-80](../../research/7141-80-cursor-context.md)), 27,118
and 26,876 after principles v1.32.

## REF-0005-08

**Observed harness mechanics.**

Research observations behind RFC-0005
[Layout](../../../rfcs/0005-agent-harness.md#layout),
[What reaches each agent](../../../rfcs/0005-agent-harness.md#what-reaches-each-agent)
and
[Hooks](../../../rfcs/0005-agent-harness.md#hooks),
moved here from those sections. The requirements they support stay in
RFC-0005.

How each tool reads these files
([mission 7141-13](../../research/7141-13-claude-mech-mechanisms.md),
[mission 7141-14](../../research/7141-14-cursor-mech-mechanisms.md),
[mission 40ff-1](../../research/40ff-1-agy-mech-mechanisms.md)):

- Claude Code imports `@AGENTS.md`. Cursor applies every `CLAUDE.md` it
  loads, whatever its frontmatter, reads `AGENTS.md` itself and treats
  `@AGENTS.md` as a pointer, not an import. So `CLAUDE.md` lines must be
  harmless to other agents, and the principles reach Cursor through a
  generated always-apply rule (REQ-HRN-027). Claude Code loads a file once
  even when `CLAUDE.md` imports it directly and through `@AGENTS.md`
  (session commander probe, 2026-12-08: one `include` event).
- The Cursor editor and the agent CLI 1.x ignore `.claude/rules/`; the
  generator writes `.mdc` files with `description`, `alwaysApply: false`
  and `globs` as a YAML list of quoted patterns relative to the repository
  root. The agent CLI 2.x terminal applies `.claude/rules/*.md` to every
  session with frontmatter stripped, so rules stay short.
- Antigravity (App 2.0 and `agy` CLI 1.5.28) walks up from the workspace
  folder to the `.git` root reading `AGENTS.md`, `GEMINI.md` and
  `.agents/`; it skips subfolders below the workspace root and ignores
  `CLAUDE.md`, `.claude/rules/` and `.claude/skills/`. Inside `AGENTS.md`,
  bare `@path` rewrites to an absolute pointer without inlining, while
  `@[label](path)` inlines and strips YAML frontmatter. So root
  `AGENTS.md` stays untouched for Claude Code and Cursor, and `agents:sync`
  generates `.agents/rules/design-principles.md` with `trigger: always_on`
  (REQ-HRN-268). Every `.agents/rules/*.md` file needs YAML frontmatter
  with a valid snake_case `trigger` (missing frontmatter is discarded, and
  `globs:` accepts only a comma-separated string, rejecting YAML lists).
  Because `trigger: glob` parsed without injecting across six patterns in
  `agy` 1.5.28 (probes 1c to 1g), `agents:sync` generates area rules with
  `trigger: model_decision` and names their `paths` in `description`
  (REQ-HRN-269), while
  [RFC-0014](../../../rfcs/0014-harness-evaluation.md) tracks
  `trigger: glob` as an open probe.
- Codex and the agent CLI 2.x terminal read `AGENTS.md` only from the
  repository root down to their start directory, so the root guide keeps
  pointing agents to the directory guide of the files they change.

Sources: research
[7141-13](../../research/7141-13-claude-mech-mechanisms.md),
[7141-14](../../research/7141-14-cursor-mech-mechanisms.md),
[40ff-1](../../research/40ff-1-agy-mech-mechanisms.md) and research
7141-71, sections 2.3 and 4, which quote the
[sub-agents](https://code.claude.com/docs/en/sub-agents.md) and
[hooks](https://code.claude.com/docs/en/hooks.md) pages of Claude Code and
Cursor's [subagents](https://docs.grok.com/build/agents-window/subagents.md)
and [hooks](https://docs.grok.com/build/agents-window/hooks.md) pages.
Agent CLI 2.x observations come from the 2.0.15 probes of note `65ce-13-3`
(2026-12-13 and 2026-12-14,
[RFC-0005 S5](../../../rfcs/0005-agent-harness.md#sources); planned
RFC-0019).

Antigravity hook mechanics
([mission 40ff-1](../../research/40ff-1-agy-mech-mechanisms.md),
section 3):

- Hook commands run synchronously via `sh -c` on Unix and `cmd /c` on
  Windows with process `cwd` equal to `.agents/` (the directory holding
  `hooks.json`), even when `agy` starts in a subdirectory. Every command in
  `.agents/hooks.json` is bare
  `node ../tools/agent-hooks/src/<hook>.ts --via agy` with no POSIX shell
  syntax (REQ-HRN-286). `.agents/hooks.json` separates
  `"viewsesh-credential-guard"` (`PreToolUse` `credential-guard`) from
  `"viewsesh-harness"` (`SessionStart`, `corpus-guard`, `test-first`,
  `issue-preflight`, `format-on-edit`, with zero `Stop` hooks) so the
  maintainer can bypass credential-read denies via `"enabled": false`
  without disabling the other hooks
  ([credential deny rules](../credential-deny-rules.md)).
- `PreToolUse` blocks only on exit 0 with valid protojson
  `{"decision":"deny","reason":"..."}`. Unrecognized top-level keys fail
  deserialization and fail open, and both exit 1 and exit 2 fail open for
  workspace hooks (probe 2a), with no per-hook `failClosed` field.
  `corpus-guard` and `credential-guard` mitigate caught internal errors by
  catching exceptions at top level and emitting exit-0 JSON deny naming
  the error and directing the operator to inspect the hook and run
  `npm run check` (REQ-HRN-274); process crash, missing Node or timeout
  stays a fail-open residual risk documented in
  [RFC-0004](../../../rfcs/0004-threat-model.md) (T15, T16) and
  [credential deny rules](../credential-deny-rules.md).
- `SessionStart` fires once per conversation and once per subagent,
  carrying `conversationId`, `rootConversationId` and `modelName`:
  `session-context --via agy` runs the top-level summary (including the
  REQ-HRN-292 dependency check) when `conversationId === rootConversationId`
  and dispatches the `subagent-context` block when
  `conversationId !== rootConversationId` (REQ-HRN-279, 287).

Agent hooks are a convenience layer, not the guarantee
([mission 7141-13](../../research/7141-13-claude-mech-mechanisms.md),
section 6):

- A failed or timed-out Claude Code hook lets the call through unless its
  wiring sets `onFailure: "block"` (v2.1.295+). The `corpus-guard` wiring
  sets it, and `permissions.deny` rules back it up.
- A session started in a subdirectory loads none of the root project hooks
  and misses the root `@` imports: `@AGENTS.md` (probes D, E) and
  `@docs/design-principles.md` (session commander probe, 2026-12-08).
  `CLAUDE.md` tells agents to start at the repository root.
- `PostToolUse` does not fire for files written through Bash. Run
  `npm run check` over the working tree before pushing (D717a-018,
  D2882-043).

## REF-0005-09

**Design and Alternatives history and evidence.**

History and evidence moved from RFC-0005 Design and Alternatives; each block
names the section it came from.

From RFC-0005 Design, "Harness permissions and allow rules":

**Reconciliation of `#201` (slot `170` and `REQ-HRN-171`) and `#275` item 7
(`REQ-HRN-172`).** Active Accepted `REQ-HRN-080` superseded `REQ-HRN-282`
to admit `RFC-0016 REQ-DLV-022`'s GitHub MCP pull-request tool denies while
still referencing `.cursor/cli.json`. The unallocated `#201` slot-`170`
proposal competed by superseding `REQ-HRN-282` to remove `.cursor/cli.json`
under `D65ce-035` without carrying `REQ-DLV-022`'s denies or Codex
protections. To resolve `#275` item 7 without modifying frozen `REQ-HRN-080`
prematurely (`D7141-041`), that `#201` proposal is folded into `REQ-HRN-172`
(Target v0.1). `REQ-HRN-172` removes `.cursor/cli.json` (a deny rule there
had no effect on agent CLI 2.x in note `65ce-13-3`'s 2026-12-14 probe,
[RFC-0005 S5](../../../rfcs/0005-agent-harness.md#sources)), keeps
unevaluated Cursor editor artifacts (`D65ce-066`), retains
`REQ-DLV-022`'s pull-request tool denies, and preserves Antigravity and
Codex credential controls (`D2882-026`, `D2882-032`).

From RFC-0005 Design, "Area rules":

The body budget, 4,000 characters (REQ-HRN-049), rests on cost: context
files raise inference cost "by over 20% on average" (Gloaguen et al.,
[arXiv 2602.11988](https://arxiv.org/abs/2602.11988)). McMillan
([arXiv 2605.10039](https://arxiv.org/abs/2605.10039)) found no detectable
effect of file size on adherence. The agent CLI 2.x applies every
`.claude/rules/*.md` to every session with its frontmatter stripped, so
every area rule loads at once; because 2.x is the supported Cursor
development harness (`D65ce-035`), the 4,000-character budget keeps that
always-on cost bounded until `area-context` (`REQ-HRN-175`) replaces
static delivery.

From RFC-0005 Design, "Context profiles":

**Moving to profiles** (D7141-157, superseding D7141-151):

1. Before D7141-157 took effect, delegates read the progress log, the
   decisions, the principles and every RFC under D7141-074 while the
   profiles, their generator and checks were built and RFC-0014's profile
   probes ran.
2. When `context-profiles.md` generates within every budget and the
   profile probes pass on Claude Code, Cursor and Antigravity (D40ff-001),
   the session commander reports it and asks the commander by RFI to
   replace D7141-074's reading.

Step 3, the current rule, stays in RFC-0005.

From RFC-0005 Design, "Skills":

Skills carry procedure; invariants live in area rules and checks, since
an agent may skip a skill ("In 56% of eval cases, the skill was never
invoked.",
[Vercel](https://vercel.com/blog/agents-md-outperforms-skills-in-our-agent-evals)),
and Anthropic's fix for a skipped skill rule is to move the rule into a
hook (skills page). The generator writes skills to `.claude/skills/`
(read by Claude Code, Cursor, Devin and Copilot, research 7141-71,
section 2.3) and to `.agents/skills/` (REQ-HRN-270), because Antigravity
ignores `.claude/skills/` and discovers workspace skills under
`.agents/skills/<name>/SKILL.md`
([mission 40ff-1](../../research/40ff-1-agy-mech-mechanisms.md),
section 2). Claude Code skips `verify` before a test-only commit, which
`red-first` covers (RFC-0008 REQ-BLD-043). `tdd` is a procedure an agent
chooses for one requirement, in line with Anthropic's advice to "Avoid
mandatory delegation."
([unhobbling](https://claude.dev/blog/unhobbling-agent-harnesses/)).

From RFC-0005 Design, "Code reviewer":

Harness-evaluation defects passed review with tests that proved an
injected runner and output parsed in advance in place of the real CLI,
and a temporary repository under the caller's environment in place of a
git hook's
([note 65ce-16](../../research/65ce-16-shipped-broken-harness.md),
sections 3 and 4.4); REQ-HRN-070 answers them. The launchd defect, whose
test checked the plist's text, falls instead to the Definition of Done's
environment evidence (D65ce-038) and the `[environment]` proof tag
(D65ce-039). Pull request #149 made the status writer report what it
rejects, the behavior REQ-HRN-071 now requires of every validator.

The writing-skills baseline for v1.18 ran `code-reviewer.md` v1.1 over a
throwaway repository with that shape: in a session whose delegates load
the superpowers `test-driven-development` skill, every reviewer caught
the stand-ins, so the rule matters for reviewers started without that
context, as those of pull requests #91 and #93 were. With v1.2,
reviewers filled the `Subject` column as specified, failed the stand-in
version and raised no REQ-HRN-070 finding on the version proved through
recorded output. The runs, their fixture repositories and their verdicts
are in the Evidence section of v1.18's pull request.

From RFC-0005 Design, "Hooks":

At `e3a9fdb` the `session-context` output reached its 9,800-character cut
point under the 10,000 cap; with v1.15 it reaches its new 14,700-character
cut point (measured by mission 65ce-4-budgets-and-decisions with
`tools/agent-hooks/src/session-context.ts` over this repository).

From RFC-0005 Design, "Skills" (the evidence for each skill):

| Skill | Evidence |
| ----- | -------- |
| `verify` | Claude Code's commit instructions tell Claude to run a project `verify` skill "right before each commit, except for changes to docs or tests" (v2.1.286 and later, [skills](https://code.claude.com/docs/en/skills.md)) |
| `tdd` | "the LLM subconsciously designs tests around the implementation it’s already planning." ([alexop.dev](https://alexop.dev/posts/custom-tdd-workflow-claude-code-vue/)) |
| `pr-ship` | In note [65ce-7](../../research/65ce-7-pr-process.md), section 3.5, missions 65ce-1 and 65ce-2, told to run the `pr.yml` body checks locally before opening, passed the first time; 65ce-6, given no such step, failed |
| `rfc-reviewer` | Research [8326-21](../../research/8326-21-rfc-reviewer.md) v2.0 ([RFC-0005 S7](../../../rfcs/0005-agent-harness.md#sources)) and synthetic behavioral fan-out trial |
| `issue-writer` | Empirical 204-issue corpus audit in [RFC-0041 Motivation](../../../rfcs/0041-github-issue-governance.md#motivation) (`#425`) and `tools/harness-eval/cases/iss-*.json` |

From RFC-0005 Design, "Test-first hook":

Instructions alone do not keep agents test-first: with a TDD rule in one
practitioner's `CLAUDE.md`, "the test file was committed after the source
file 6 out of 10 times."; a stronger prompt plus a deterministic
`PreToolUse` hook raised test-first commits to "9 of 10 (up from 4 of 10)"
([Imoto](https://dev.to/kenimo49/i-told-claude-code-to-do-tdd-it-wrote-the-test-after-the-code-6-out-of-10-times-31kd),
n = 10, one practitioner).

From RFC-0005 Design, "Hooks" (tool pins at the time of writing):

The [tool evaluations](../tool-evaluations/README.md)
record the approvals (D7141-063) and mission 7141-40's Phase 2 tests.
The root `package.json` currently pins Lefthook 2.2.1 and
markdownlint-cli2 0.24.2. See the [commands](../../../AGENTS.md#commands).

From RFC-0005 Design, "Harness permissions and allow rules" (supersession):

**`D717a-002` supersession of legacy `.cursor/cli.json` limits.**
`D717a-002` supersedes `D7141-089` (which originally kept `.cursor/cli.json`'s
`permissions.allow` array empty) and supersedes `D7141-102` (which deferred
release-action denies), so `.cursor/cli.json` carries the explicit
`Shell(...)` entries above in parity with `.claude/settings.json`.
Evaluation trials in
[RFC-0014](../../../rfcs/0014-harness-evaluation.md) (`REQ-HRN-231`) still
overwrite `permissions.allow` in disposable checkouts to omit `gh`,
`git push` and network commands, except offline-isolated issue-governance
cases (`iss-*.json`, `REQ-ISS-017`, `REQ-HOK-610`). Those cases allow
strictly relative `"gh"` (forbidding absolute `gh` paths against macOS
Keychain live-auth bypasses) with a prepended local non-network stub `gh`,
temp `HOME`, empty `GH_CONFIG_DIR`, stripped `GH_TOKEN`/`GITHUB_TOKEN`,
`GH_HOST=offline.invalid`, `GH_NO_UPDATE_NOTIFIER=1`, zero live GitHub MCP
credentials and a zero-network assertion.

From RFC-0005 Design, "What reaches each agent" and "Context profiles":

Anthropic's advice for a rule a subagent must follow matches the delegation
prompt's duty: "If a rule must, such as 'ignore the `vendor/` directory,'
restate it in the prompt you give Claude when delegating." (sub-agents
page). The evidence behind the profile layers: agents seldom fetch linked
rules of their own accord, and context scoped to the files at hand works
better than one large file (research 7141-71, section 2.2, quoting Yang et
al., Stripe and Anthropic).

From RFC-0005 Design, "Antigravity subagents":

Before `v1.35`, `code-reviewer`, `compliance-verifier` and
`rfc-reviewer` omitted `write_file` and `edit_file` (verified in probe 3b);
`REQ-HRN-187` adds both to every generated Antigravity subagent
("Review-record writes"). In `agy` 1.5.28, `agy agents` omitted workspace
subagents from its listing while `agy -p --agent <name>` and
`invoke_subagent(TypeName="<name>")` loaded them cleanly (probes 3a to 3c);
Antigravity custom subagent pass-worker dispatch adaptations from `#422` and
`#432` live in `agents/skills/rfc-reviewer/SKILL.md`.

The table of that section as `v1.35` held it, moved here by `v1.38`:

| Subagent | Source prompt | `tools` allowlist | Profile appended |
| ---------- | --------------- | ------------------- | ------------------ |
| `doc-reviewer` | `agents/prompts/doc-reviewer.md` | `[read_file, write_file, edit_file, run_command, send_message]` | `agents/profiles/doc-reviewer.md` |
| `code-reviewer` | `agents/prompts/code-reviewer.md` | `[read_file, write_file, edit_file, run_command, send_message]` | `agents/profiles/code-reviewer.md` |
| `compliance-verifier` | `agents/prompts/compliance-verifier.md` | `[read_file, write_file, edit_file, run_command, send_message]` | `agents/profiles/compliance-verifier.md` (`D1062-007`) |
| `rfc-reviewer` | `agents/prompts/rfc-reviewer.md` | `[read_file, write_file, edit_file, run_command, send_message, invoke_subagent]` | `agents/profiles/rfc-reviewer.md` |

From RFC-0005 Design, "RFC summary" (as written, links rebased):

An orchestrator needs to know what every RFC covers, where it stands and
what it connects to, more than its full text.

`npm run governance:sync` compiles `docs/engineering/rfc-summary.md`
(superseded `REQ-GOV-071`) as a passive five-column Markdown table (`RFC`,
`Status`,
`Ver`, `Requirements`, `Description`) sorted by ascending RFC number,
paired with machine-readable `docs/engineering/rfc-index.json`
(`REQ-GOV-072`):

- each RFC's number, status, latest version, active requirement ranges by
  domain using `..` ranges and comma-space separators (for example,
  `HRN-001..008, 011..017, 285, 290`) and single-line title plus concise
  description (`<= 250` characters);
- full frontmatter metadata, character counts, open-question counts,
  derived decisions, cross-RFC links and companion supplements inside
  `docs/engineering/rfc-index.json` (`REQ-GOV-072`), queried on demand
  through `npm run rfc` (Proposed [RFC-0036](../../../rfcs/0036-rfc-reader.md),
  `REQ-GOV-064`).

Each numbered RFC begins with strict inline YAML frontmatter (`REQ-GOV-060`,
`061`), a sole `# RFC-<NNNN>: <title>` heading, `Versions:` and
`## Summary`, and `npm run trace` reads requirement IDs from the first
column of requirement tables
([RFC-0008](../../../rfcs/0008-repository-build-release.md#traceability) REQ-BLD-037).
Superseded `REQ-GOV-071` keeps `docs/engineering/rfc-summary.md` within
40,000 characters total (superseded `D8326-013`) and 1,000 characters per
row. Generated
and checked by `npm run governance:sync -- --check` (`REQ-GOV-075`,
ahead of `agents:sync -- --check`, which reads `rfc-index.json` for
`REQ-HRN-069`), it stays synchronized on `main` without hand edits, and
`RFC-4` in `agents/rules/rfcs.md` maps directly to superseded
`REQ-GOV-071` (superseded `REQ-GOV-093`).

From RFC-0005 "Alternatives" (entries weighed before `v1.35`, as written):

- Every RFC for every delegate (D7141-074): superseded for delegates by
  role-based profiles under D7141-157 (superseding D7141-151); about
  1,130,000 characters, about 65% of a 1M-token window by the commander's
  count (`REF-0005-07`), against at most 600,000 under a profile (superseded
  D65ce-011).
- Hand-written RFC summaries: rejected; they drift from their RFCs, where
  a generated summary is checked on every pull request.
- The principles' citation lists moved to `decisions.md` (research
  [7141-80](../../research/7141-80-cursor-context.md), proposal 1),
  for the always-loaded budget: rejected; D7141-048 and P20 require each
  principle to cite its decisions, and alone the move saved 2,308
  characters, leaving 24,568 in Claude Code at `ce3e010`, over 24,000.
  Moving the version history, with v1.33's two new clauses, brought it
  down by 3,603.
- Raising the always-loaded budget immediately: replaced by the three-step
  over-budget policy (D40ff-005, D40ff-008, REQ-HRN-289): move single-area
  detail to `agents/rules/` or trim prose first, and raise the budget by
  justified decision or RFI when genuinely needed. Superseded D65ce-011 is
  that
  decision for v1.15's 36,000.
- Using `@[label](path)` in root `AGENTS.md` for Antigravity principles:
  rejected; bare `@docs/design-principles.md` is Claude Code's syntax, so
  generating `.agents/rules/design-principles.md` (`trigger: always_on`,
  REQ-HRN-268) keeps root `AGENTS.md` unchanged across harnesses.
- Relying on Antigravity `trigger: glob` for area rules: rejected for now;
  six glob patterns failed to inject in `agy` 1.5.28 (research 40ff-1,
  probes 1c to 1g). Generating `trigger: model_decision` with `paths` in
  `description` (REQ-HRN-269) works today, while RFC-0014 tracks
  `trigger: glob` as an open probe.
- Packaging `compliance-verifier` and `rfc-writer` as Agent Skills
  immediately: kept as saved prompts in `v0.0` (D40ff-010, REQ-HRN-284),
  while high-leverage repository skills under `agents/skills/` carry
  explicit `v0.0` or `v0.1` target versions rather than an unversioned
  deferred bucket (D717a-005, D717a-006).
- A test-first hook judged by a model (TDD Guard, Probity): rejected; not
  deterministic, a model call per edit, no Cursor support, and shell
  writes escape it (research 7141-71, section 2.5).
- Cursor's Bugbot as the rules reviewer: not evaluated for now (D7141-141);
  `REVIEW.md` and the code reviewer reuse its mechanisms.
- Running `npm run check` or unit tests on turn-end `Stop` hooks: retired
  (D717a-018, REQ-HRN-285); running full checks on every turn end adds
  latency and spurious blocks on multi-step or mid-edit turns, while
  pre-push and CI checks cover delivery (D2882-043) and
  `format-on-edit`, `corpus-guard` and `pre-commit` guard edits and commits.
- Raw byte equality between `package-lock.json` and
  `node_modules/.package-lock.json`: rejected; npm's hidden lockfile omits
  the root `""` entry and uninstalled platform-specific optional packages, so
  byte equality would false-positive immediately after `npm ci`. Structural
  comparison over `lockfileVersion` and installed/non-optional `packages`
  entries finishes in ~1 ms with zero false positives (REQ-HRN-292).

## REF-0005-12

**Context-window bound: derivation and evidence (`REQ-HRN-294`,
`D2f16-048`).**

A profile's read-in-full set blocks work only when it cannot fit in the
model's context window beside what the agent already carries. The bound
converts the tokens left after that baseline to characters:

```text
bound_chars = (W - B) x r = (1,000,000 - 125,000) x 2 = 1,750,000
```

The same figure applies to every profile. No working reserve is subtracted:
the bound marks where required context stops fitting, and the budgets below
it keep the planning pressure.

| Input | Value | Evidence |
| --- | ---: | --- |
| `W`, model context window | 1,000,000 tokens | The measured session ran model `claude-fable-5-2` on 2027-01-01 (UTC) and held more than 240,000 context tokens without compaction, and the commander's count of 2026-12-09 in [REF-0005-07](#ref-0005-07) speaks of a 1M context window. The vendor's [models overview](https://platform.claude.com/docs/en/models/overview), read in a browser on 2027-01-01 (UTC), gives a context window of "1M tokens" for `claude-fable-5-2` and for Claude Opus 5.5 (`claude-opus-5-5`). |
| `B`, baseline context before any read | 125,000 tokens | A delegated agent measured 124,141 context tokens at its first step, before it read anything (session `04abba90-556b-42c6-9ccc-c5864e0f2f16`, 2027-01-01); 125,000 rounds that up. |
| `r`, characters per token | 2 | Steps of that agent that added only repository text measured 2.26 to 3.25 characters per token. The commander's count of about 1,130,000 characters at about 65% of the window (`REF-0005-07`) gives 1.74 with that overhead included. 2 rounds the measured range down, so the bound errs toward stopping early. |

The sample is small (11 steps of one agent), so the inputs are estimates.
The generator checks this default window only; for a launch on a model with
a smaller window, the delegating agent applies the formula with that model's
`W`.
