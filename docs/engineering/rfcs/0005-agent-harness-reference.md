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
budget as v1.16 sets it (D65ce-011, D65ce-013), and Room is counted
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
237,225 of 240,000 (`search`). D65ce-011 raises each by 50%, to 270,000,
600,000 and 360,000. The generated totals leave out the placeholder files
the delegating agent fills, and D65ce-013 counts them toward "being hit":
counted as the table above counts them, a review of RFC-0008 (272,208
characters at `e3a9fdb`) passed `doc-reviewer`'s 200,000, and
`mission-commander` (126,424 before its `{named}` RFCs) naming RFC-0008
reached 398,632 of 300,000, and `researcher` (25,623 before its `{named}`
notes) naming research 7141-71 and 7141-61 reached 144,732 of 150,000. At
`525377b`, `code-reviewer` (39,270 before its `{diff}`) reviewing PR #140,
whose diff with context is 181,797 characters, reached 221,067 of 120,000.
D65ce-013 raises those four by 50%, to 300,000, 450,000, 225,000 and
180,000, so every profile's budget has risen under D65ce-011 or D65ce-013.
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
budget, and D65ce-011 raised it by 50%, to 36,000 characters. The cost
trade-off is accepted: context files raise inference cost "by over 20% on
average" (Gloaguen et al.,
[arXiv 2602.11988](https://arxiv.org/abs/2602.11988); RFC-0005,
["Area rules"](../../../rfcs/0005-agent-harness.md#area-rules)), and the
36,000-character budget accepts up to 12,000 more always-loaded characters
in every session.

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
  36,000 in v1.15 (D65ce-011; figures in [REF-0005-02](#ref-0005-02)).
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
