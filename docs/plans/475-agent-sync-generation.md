# Agent generation by agents:sync plan (#475)

This plan guides the work tracked in [#475][475]: make `npm run agents:sync`
the single source of every agent definition each harness needs, with full
tool access, no self-prompt re-reads and per-harness models, specified in a
master agent RFC and one RFC per new agent type. It builds on the
write-permission and review-record work of [#426][426], now merged.
Move this file to `docs/plans/completed/` once [#475][475] closes
(`REQ-PRC-100`, `D65ce-045`).

v1.9 (2027-01-01): records the third review round of RFC-0044 v1.2 (no
blocking finding left, 22 non-blocking ones open), the tracking issues
[#544][544] and [#545][545], what the next session starts from and the
`## Test changes` line the first pull request owes.
v1.8 (2026-12-31): adds "Next steps after the RFC-0044 review" (open
review findings, failing tests by requirement, generator changes by file,
the first pull request under either answer on existing agent types) and
`D2f16-045`. Where "RFC structure" and "Design choices to settle in the
RFCs" below differ from RFC-0044, the RFC governs.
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
  Antigravity omits the `tools` field (`D2f16-045`, which replaces the
  explicit list earlier versions of this plan held), and one recorded launch
  shows what the installed build grants.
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

## Next steps after the RFC-0044 review

Status on 2027-01-01: Proposed [RFC-0044](../../rfcs/0044-agent-types.md)
(v1.2, `REQ-AGT-001` to `010`) has had three review rounds, all three
reports committed under `docs/engineering/reviews/rfcs/`. Round 3 found
every earlier finding closed, the disposition ledger complete and no
objection or correction. Its verdict block still reads `fail`, because it
raised 22 new non-blocking findings (8 risks, 14 recommendations) and the
block counts them as unresolved feedback. Nothing below starts until the
session commander rules on how the review closes.

### Finish the review

- Round 3 was the last round for non-blocking findings (`D2f16-036`), so
  the 22 cause no further full round. Each one is applied to the RFC,
  held for its next revision or sent to an issue, with a ledger row; the
  Round 3 report lists them as `R3-RISK-01` to `08` and `R3-REC-01` to
  `14`. No held file exists yet, because its rules are not on `main`.
- Three of them touch what the first pull request does and are worth
  settling before tests are written: whether a failed first Antigravity
  launch holds the generator pull request from merging (`R3-RISK-01`);
  which fixture trees and `.gitattributes` fixtures fail once the roster
  is required (`R3-RISK-06`); and which active RFC text cites the four
  `REQ-HRN` IDs the RFC-0005 amendment supersedes (`R3-RISK-07`).
- Any edit to RFC-0044 after Round 3 needs a ruling on its review: a
  verification-only check of the applied changes is the suggested form.
- Still waiting on the commander: which agent types count as existing
  under `D2f16-021` (both answers are planned below).

### What the next session starts from

- Branch `feature/M2f16-040-agent-sync`, local only, with RFC-0044 v1.2,
  its two supplements, the three review reports and the decision rows
  `D2f16-001` to `D2f16-004`, `D2f16-021`, `D2f16-022` and `D2f16-045`.
  It is replayed onto `main` before anything else (`main` has moved).
- [#544][544] is the open Task issue for the `REQ-AGT-004` feature: a
  generated Antigravity definition is qualified by a live launch, the
  result and the `agy` version are recorded there, and the launch is
  repeated on each `agy` release. It stays open after [#475][475] closes.
- [#545][545] owns the `credential-guard` matcher gap: once Antigravity
  definitions omit `tools`, a file-reading tool outside the matcher passes
  unguarded, so the issue lists a launched agent's tools against the
  matcher and widens it.
- The settings-load question for a project `.grok/` directory is not yet
  on [#495][495]; RFC-0044 has the session commander add it there before
  the first `.grok/` file is generated.
- `REQ-AGT-010` now also bars a plain `rfc-writer` type name in the
  `rfc-reviewer` prompt and skill, so that test passes only once the
  pass-worker type and `rfc-writer` have roster entries; [#475][475]
  stays open until then.
- `## Test changes` owed by the first pull request:
  `tools/governance/test/frontmatter-codemod.test.ts` raises its expected
  RFC count from 43 to 44 because RFC-0044 is new; the entry names the
  requirement that test carries. The count rises again with each agent
  RFC.

### Failing tests, by requirement

One test author writes these in `tools/agent-sync/test/` (a new file, so
the existing `sync.test.ts` assertions stay as they are), each named with
its requirement ID and failing by assertion before any generator change:

| Requirement | Test (from `TC-0044-01`) |
| --- | --- |
| `REQ-AGT-001` | Roster drives six definition paths; missing or malformed roster, missing source, differing or leftover definition each fail |
| `REQ-AGT-002` | A dispatch reference naming a type outside the roster fails, naming file, line and type |
| `REQ-AGT-003` | A restricting tool key on any path fails in generated text and on disk, the Antigravity `tools` key included |
| `REQ-AGT-005` | Claude Code model by type name; `inherit` on Antigravity; a model key elsewhere fails |
| `REQ-AGT-006` | The Antigravity description ends with the launch sentence |
| `REQ-AGT-007` | A generated body linking to its own prompt or profile fails |
| `REQ-AGT-008`, `REQ-AGT-009` | A new roster type without its agent RFC, or an agent RFC missing a template heading, fails |
| `REQ-AGT-010` | The `rfc-reviewer` prompt and skill hold a dispatch reference |

`REQ-AGT-004` is proved by one recorded Antigravity launch, not by a unit
test; its feature stays `failing`, mapped to [#544][544], until that
launch passes. The first launch runs on the generator pull request's
branch before it merges. The change
claims more than one requirement, so an independent reviewer audits the
committed tests before implementation (`REQ-PRC-134`).

### Generator changes, by file

- `agents/agent-types.json` (new): the roster.
- `tools/agent-sync/src/sync.ts`: read the roster in place of `SUBAGENTS`;
  emit `.grok/agents/` and `.opencode/agents/`; drop the Antigravity
  `tools` line; write the Claude Code model by type name and no model key
  for Cursor; add the dispatch, link, restricting-key and agent RFC checks.
- `tools/agent-sync/src/codex.ts`: no model or feature key (as today).
- `tools/governance/`: the template-heading check of `REQ-AGT-009`.
- `agents/prompts/rfc-reviewer.md`, `agents/skills/rfc-reviewer/SKILL.md`,
  `agents/prompts/issue-writer.md`: dispatch references and no links to
  inlined sources.
- Path lists that name generated trees (`REF-0044-04` lists them) gain
  `.grok/` and `.opencode/`.
- RFC-0005: the amendment that `REF-0044-03` describes, in the same pull
  request, with its changed tests listed under `## Test changes`.

### First pull request and the ones after it

The first pull request carries RFC-0044 with its supplements and review
reports, the decision rows, the failing tests, the generator changes above
applied to the five types generated today, and two `failing` features
(`D2f16-022`): one for `REQ-AGT-001` to `003` and `005` to `010` mapped to
[#475][475], and one for `REQ-AGT-004` mapped to [#544][544]. Which further
agent types it generates waits on the commander's answer to one question:
which types count as existing under `D2f16-021`. Today `rfc-writer` has a
prompt and a profile, `hook-writer` a prompt, a profile and a skill, and
`researcher` and `code-agent` a profile only; none has a generated
definition.

- **If those four count as existing:** the first pull request also adds
  them to the roster and generates them. `researcher` and `code-agent`
  need a saved prompt written first, and `REQ-AGT-008`'s name list grows to
  nine. No agent RFC is written in this work.
- **If only the five generated types count as existing:** each of the four
  arrives in its own pull request with its agent RFC from `REF-0044-01`,
  as a sub-issue of [#475][475], in the order `rfc-writer`, `researcher`,
  `hook-writer`, `code-agent`. The refined writer instructions and the
  held-findings duty (`D2f16-035`) ship with the `rfc-writer` one.

Under either answer the refined writer instructions and the held-findings
duty change `agents/prompts/rfc-writer.md` in the change that first
generates `rfc-writer`. Each sub-issue is a Task issue, and each failing
feature names the issue that tracks it. The branch is replayed onto `main`
before the first pull request opens.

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
- 2026-12-31: RFC-0044 proposed and reviewed twice (both `fail`; 33
  findings in Round 1, 20 open after Round 2, four of them blocking);
  `D2f16-045` recorded. The review continues at Round 3.
- 2027-01-01: RFC-0044 v1.2 answers Round 2; Round 3 leaves no blocking
  finding and 22 non-blocking ones, and its report is committed.
  [#544][544] and [#545][545] filed. After the v1.2 commit the
  `rfc-writer` profile has 46,942 characters of room, `rfc-reviewer`
  2,944, `code-agent` 9,329, `session-commander` 67,127 and the `rfcs`
  area 55,878.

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
[544]: https://github.com/nobul-tech/viewsesh/issues/544
[545]: https://github.com/nobul-tech/viewsesh/issues/545
[522]: https://github.com/nobul-tech/viewsesh/issues/522
[525]: https://github.com/nobul-tech/viewsesh/issues/525
[528]: https://github.com/nobul-tech/viewsesh/issues/528
[530]: https://github.com/nobul-tech/viewsesh/issues/530
[531]: https://github.com/nobul-tech/viewsesh/issues/531
[479]: https://github.com/nobul-tech/viewsesh/issues/479
[480]: https://github.com/nobul-tech/viewsesh/issues/480
[481]: https://github.com/nobul-tech/viewsesh/issues/481
